const {test} = require('node:test');
const assert = require('node:assert/strict');
const {vinciClientSession} = require('../app/client-session.js');

function setup(validate) {
  const items = new Map(), events = [], requests = [];
  const host = {
    localStorage: {
      getItem: key => items.get(key) ?? null,
      setItem: (key, value) => items.set(key, value),
      removeItem: key => items.delete(key)
    },
    webkit: {messageHandlers:{felyx:{postMessage:m => events.push(m)}}},
    fetch: async (url, opts) => {
      const request = JSON.parse(opts.body);
      requests.push(request);
      return {ok:true,status:200,json:async () => validate(request.token)};
    }
  };
  return {host, items, events, requests, session:vinciClientSession(host, 'felyx', 'https://example.invalid/auth')};
}

test('legacy token is validated with its own product and migrated in place', async () => {
  const {session,items,requests}=setup(()=>({ok:true,nome:'Cliente',telefone:'+55 11 0000',demo:false}));
  items.set('felyx_sessao','existing');
  const migrated=await session.recover();
  assert.deepEqual(migrated,{token:'existing',nome:'Cliente',telefone:'55110000',demo:false});
  assert.deepEqual(session.current(),migrated);
  assert.deepEqual(requests,[{acao:'sessao',token:'existing'}]);
});
test('empty or unavailable storage sends no native logout', async () => {
  const {host,session,events}=setup(()=>({ok:true}));
  assert.equal(await session.recover(), null);
  host.webkit.messageHandlers.vinciRestoreSession={postMessage:async()=>{throw Error('locked')}};
  await assert.rejects(session.recover(),/locked/);
  assert.equal(events.length,0);
});
test('service failure preserves a recoverable session, definite revocation clears it', async () => {
  let valid=null;
  const {session,items,events}=setup(()=>valid);
  items.set('felyx_sessao','existing');
  await assert.rejects(session.recover());
  assert.equal(items.get('felyx_sessao'),'existing');
  assert.deepEqual(events,[]);
  valid={ok:false,erro:'sessao'};
  assert.equal(await session.recover(),null);
  assert.equal(items.has('felyx_sessao'),false);
  assert.deepEqual(events,[{tipo:'logout',token:'existing',reason:'revoked'}]);
});
test('logout and account changes supersede earlier native replies', async () => {
  for(const concurrent of ['explicit','signin']){
    const {host,session,events}=setup(()=>({ok:true}));
    let reply;
    host.webkit.messageHandlers.vinciRestoreSession={postMessage:()=>new Promise(resolve=>{reply=resolve})};
    const restored=session.recover();
    if(concurrent==='explicit')session.clear('old','explicit');else session.save({token:'new',nome:'Outra conta'});
    reply({version:1,authenticated:true,token:'old'});
    assert.equal((await restored)?.token ?? null,concurrent==='explicit'?null:'new');
    if(concurrent==='explicit')assert.equal(await session.recover(),null);
    assert.equal(events.filter(m=>m.tipo==='login').length,0);
  }
});
test('one app never revives another app’s stored login; stale logout preserves new account', async () => {
  const {session,items,events}=setup(()=>({ok:true}));
  items.set('leda_sessao','leda');
  assert.equal(await session.recover(),null);
  session.save({token:'new'});
  assert.equal(session.clear('old','revoked'),false);
  assert.equal(session.current().token,'new');
  assert.equal(events.length,0);
});

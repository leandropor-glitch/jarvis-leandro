const assert=require('assert');require('../app/house-import.js');const H=globalThis.VinciHouseImport;
// Print da lista de cenas de qualquer app (sem estados): vira nomes de cena.
const lista=H.parseScreens([["Rotinas","Boa noite","Bom dia","Cinema","Saindo de casa","Sala","Apagar Suíte","Ar do Quarto","Festa no Mars","+"]]);
assert.deepStrictEqual(lista.aparelhos,[]);
assert.deepStrictEqual(lista.nomes,["Boa noite","Bom dia","Cinema","Saindo de casa","Sala","Apagar Suíte","Ar do Quarto","Festa no Mars"]);
const google=[
 {id:"l1",nome:"Luz Sala",ambiente:"Sala",liga_desliga:true},
 {id:"l2",nome:"Spots",ambiente:"Suíte",liga_desliga:true},
 {id:"t1",nome:"TV Sala",ambiente:"Sala",liga_desliga:true},
 {id:"a1",nome:"Ar Quarto",ambiente:"Quarto",liga_desliga:true},
 {id:"l3",nome:"Abajur",ambiente:"Quarto",liga_desliga:true},
 {id:"s1",nome:"Sensor",ambiente:"Sala",liga_desliga:false}];
const ids=c=>c.acoes.map(a=>a.id+(a.ligar?'+':'-'));
const m=H.merge({aparelhos:[],rotinas:[],nomes:lista.nomes},google);
const by=Object.fromEntries(m.cenas.map(c=>[c.nome,c]));
assert.deepStrictEqual(ids(by["Boa noite"]),["l1-","l2-","t1-","l3-"]);
assert.deepStrictEqual(ids(by["Bom dia"]),["l1+","l2+","l3+"]);
assert.deepStrictEqual(ids(by["Cinema"]),["t1+","l1-"]);
assert.deepStrictEqual(ids(by["Saindo de casa"]),["l1-","l2-","t1-","a1-","l3-"]);
assert.deepStrictEqual(ids(by["Sala"]),["l1+"]);
assert.deepStrictEqual(ids(by["Apagar Suíte"]),["l2-"]);
assert.deepStrictEqual(ids(by["Ar do Quarto"]),["a1+"]);
assert.ok(by["Festa no Mars"]);  // festa: acende as luzes
// Nada de sensor (não liga/desliga) em nenhuma cena.
assert.ok(m.cenas.every(c=>c.acoes.every(a=>a.id!=="s1")));
// Nome sem pista nenhuma: fica para o cliente corrigir, não some.
const m2=H.merge({nomes:["Modo Zen"]},google);
assert.strictEqual(m2.cenas.length,0);assert.strictEqual(m2.cenasIncompletas[0].nome,"Modo Zen");
// Cena que já existe no Google não repete.
const m3=H.merge({nomes:["Boa noite"],cenasGoogle:["Boa Noite"]},google);
assert.strictEqual(m3.cenas.length+m3.cenasIncompletas.length,0);
// Print de detalhe vale mais que o nome da lista.
const det=H.parseScreens([["Boa noite","Quando isto acontecer","Alexa vai","Luz Sala: Desligar"],["Boa noite","Cinema"]]);
const m4=H.merge(det,google);assert.deepStrictEqual(m4.cenas.map(c=>c.nome),["Boa noite","Cinema"]);assert.deepStrictEqual(ids(m4.cenas[0]),["l1-"]);
console.log("house-import-lista: all PASS");

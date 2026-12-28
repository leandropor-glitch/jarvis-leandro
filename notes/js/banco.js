// Tudo fica no aparelho (IndexedDB).
let db;
const abrir = () => db ||= new Promise((ok, no) => {
  const r = indexedDB.open('codice', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('notas', { keyPath: 'id' }); r.result.createObjectStore('arquivos'); r.result.createObjectStore('pessoas', { keyPath: 'nome' }); };
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
const op = async (loja, modo, f) => { const d = await abrir(); return new Promise((ok, no) => { const t = d.transaction(loja, modo), r = f(t.objectStore(loja)); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error); }); };
export const ler = (l, k) => op(l, 'readonly', s => s.get(k));
export const tem = (l, k) => op(l, 'readonly', s => s.count(k));
export const todos = l => op(l, 'readonly', s => s.getAll());
export const gravar = (l, v, k) => op(l, 'readwrite', s => k === undefined ? s.put(v) : s.put(v, k));
// apaga a nota e tudo o que é dela (áudio, fotos e anexos) de uma vez só: ou some tudo, ou nada
export const apagarTudo = async (id, chaves, gravacoes) => { const d = await abrir(); return new Promise((ok, no) => { const t = d.transaction(['notas', 'arquivos'], 'readwrite'), a = t.objectStore('arquivos'); t.objectStore('notas').delete(id); chaves.forEach(k => a.delete(k)); gravacoes.forEach(g => a.delete(IDBKeyRange.bound(g + ':', g + ';'))); t.oncomplete = () => ok(); t.onerror = t.onabort = () => no(t.error); }); };

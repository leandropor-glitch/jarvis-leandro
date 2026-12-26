// Tudo fica no aparelho (IndexedDB).
let db;
const abrir = () => db ||= new Promise((ok, no) => {
  const r = indexedDB.open('codice', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('notas', { keyPath: 'id' }); r.result.createObjectStore('arquivos'); r.result.createObjectStore('pessoas', { keyPath: 'nome' }); };
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
const op = async (loja, modo, f) => { const d = await abrir(); return new Promise((ok, no) => { const t = d.transaction(loja, modo), r = f(t.objectStore(loja)); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error); }); };
export const ler = (l, k) => op(l, 'readonly', s => s.get(k));
export const todos = l => op(l, 'readonly', s => s.getAll());
export const gravar = (l, v, k) => op(l, 'readwrite', s => k === undefined ? s.put(v) : s.put(v, k));

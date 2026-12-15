(() => {
  'use strict';
  const DB = 'nakano-kanji-checker', HISTORY = 'history', META = 'meta', RECENT = 'recent';
  let opening;
  function init() {
    if (opening) return opening;
    opening = new Promise((resolve,reject) => {
      if (!window.indexedDB) { reject(new Error('IndexedDB unavailable')); return; }
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        db.createObjectStore(HISTORY, {keyPath:'id'}).createIndex(RECENT,['updated','id']);
        db.createObjectStore(META);
      };
      let blocked = false;
      req.onblocked = () => { blocked = true; reject(new Error('Database blocked by another tab')); };
      req.onerror = () => reject(req.error);
      req.onsuccess = () => {
        const db = req.result;
        if (blocked) { db.close(); return; }
        const reset = () => { db.close(); opening = undefined; };
        db.onversionchange = reset;
        db.onclose = reset;
        resolve(db);
      };
    }).catch(err => { opening = undefined; throw err; });
    return opening;
  }
  async function operate(name, mode, run) {
    const db = await init();
    return new Promise((resolve,reject) => {
      const tx = db.transaction(name,mode);
      let result;
      tx.oncomplete = () => resolve(result);
      tx.onabort = () => reject(tx.error || new Error('Storage transaction aborted'));
      try {
        run(tx.objectStore(name), value => { result = value; });
      } catch (e) {
        tx.abort();
        reject(e);
      }
    });
  }
  const request = (name, mode, fn) => operate(name,mode,(s,done) => {
    fn(s).onsuccess = e => done(e.target.result);
  });
  const normalize = s => String(s).normalize('NFKC').toLocaleLowerCase('ja');
  const preview = s => [...String(s).trim().slice(0,192)].slice(0,92).join('');
  async function save(record) {
    if (!record || typeof record.id !== 'string' || !record.id ||
        !Number.isFinite(record.updated) || typeof record.text !== 'string') throw new TypeError('Invalid essay record');
    if (!record.text.trim()) return undefined;
    return request(HISTORY,'readwrite',s => s.put({...record,preview:preview(record.text)}));
  }
  async function page({before, query='', limit=20} = {}) {
    const n = Math.max(1, Math.min(200, Math.floor(Number(limit)) || 20));
    const needle = normalize(query).trim();
    const upper = before ? IDBKeyRange.upperBound(before, true) : null;
    return operate(HISTORY,'readonly',(s, done) => {
      const rows = [];
      let last;
      const req = s.index(RECENT).openCursor(upper,'prev');
      req.onsuccess = () => {
        const c = req.result;
        if (!c) { done({rows,next:null}); return; }
        const rec = c.value;
        if (!needle || normalize(rec.text).includes(needle)) {
          if (rows.length >= n) { done({rows,next:last}); return; }
          rows.push(rec);
          last = c.key;
        }
        c.continue();
      };
    });
  }
  async function together(fn){
    const db=await init();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction([HISTORY,META],'readwrite');
      tx.oncomplete=()=>resolve();
      tx.onabort=()=>reject(tx.error||new Error('Storage transaction aborted'));
      try{fn(tx.objectStore(HISTORY),tx.objectStore(META))}catch(e){tx.abort();reject(e)}
    });
  }
  const saveDraft=row=>together((h,m)=>{
    if(row.id&&row.text.trim())h.put({...row,preview:preview(row.text)});
    m.put(row,'draft');
  });
  const eraseDraft=(id,reset)=>together((h,m)=>{
    if(id)h.delete(id);else h.clear();
    if(reset)m.put(null,'draft');
  });
  window.KanjiStore = Object.freeze({
    init, save, page, saveDraft, eraseDraft,
    get: id => request(HISTORY,'readonly',s => s.get(id)),
    remove: id => request(HISTORY,'readwrite',s => s.delete(id)),
    clear: () => request(HISTORY,'readwrite',s => s.clear()),
    metaGet: key => request(META,'readonly',s => s.get(key)),
    metaSet: (key,value) => request(META,'readwrite',s => s.put(value,key))
  });
})();

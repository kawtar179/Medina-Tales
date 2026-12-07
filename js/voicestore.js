/* Real human recordings made in studio.html, saved inside this browser (IndexedDB).
   VoiceStore.get(id) -> Blob|null · put(id, blob) · del(id) · all() · exportJSON() · importJSON(text) */
(function () {
  'use strict';
  const DB = 'fez-voices', ST = 'clips'; let dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => { if (!window.indexedDB) return rej(new Error('no-indexeddb')); const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(ST); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    return dbp;
  }
  const tx = (mode, fn) => db().then(d => new Promise((res, rej) => { const t = d.transaction(ST, mode), s = t.objectStore(ST); const r = fn(s); t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error); }));
  const cache = new Map(); let ids = null;
  const VS = window.VoiceStore = {
    async list() { if (ids) return ids; try { ids = new Set(await tx('readonly', s => s.getAllKeys())); } catch (e) { ids = new Set(); } return ids; },
    async get(id) { const L = await VS.list(); if (!L.has(id)) return null; if (cache.has(id)) return cache.get(id); const b = await tx('readonly', s => s.get(id)); cache.set(id, b); return b; },
    async put(id, blob) { await tx('readwrite', s => s.put(blob, id)); cache.set(id, blob); (await VS.list()).add(id); },
    async del(id) { await tx('readwrite', s => s.delete(id)); cache.delete(id); (await VS.list()).delete(id); },
    async exportJSON() {
      const out = {}; for (const id of await VS.list()) { const b = await VS.get(id); out[id] = { type: b.type, data: await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result.split(',')[1]); f.readAsDataURL(b); }) }; }
      return JSON.stringify({ app: 'medina-tales-fez', version: 1, clips: out });
    },
    async importJSON(text) {
      const j = JSON.parse(text); let n = 0;
      for (const [id, c] of Object.entries(j.clips || {})) { const bin = atob(c.data), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); await VS.put(id, new Blob([u], { type: c.type || 'audio/webm' })); n++; }
      return n;
    }
  };
})();

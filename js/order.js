/* ==========================================================================
   Understanding what the player types at a stall, e.g.
     "Two kilos of tomatoes and a bunch of parsley, please"
     "6 eggs, olive oil" · "I'd like four loaves of bread" · "half a kilo of onions"
   parseOrder(text, shopId, SHOPS) -> { items:[{key,qty}], elsewhere:[{key,shop}], unknown:[], ambiguousOil, done }
   parseAmount("twenty-four dirhams") -> 24
   ========================================================================== */
(function (G) {
  'use strict';
  const NUM = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15,
    sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fourty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100, dozen: 12, half: .5, couple: 2 };
  function lev(a, b) { const m = a.length, n = b.length; if (Math.abs(m - n) > 2) return 9; const d = Array.from({ length: m + 1 }, (_, i) => [i]); for (let j = 1; j <= n; j++) d[0][j] = j; for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[m][n]; }
  const clean = s => String(s || '').toLowerCase().replace(/[’‘]/g, "'").replace(/\.(?!\d)/g, ' ').replace(/[^a-z0-9'.\s-]/g, ' ').replace(/-/g, ' ').replace(/\s+/g, ' ').trim();

  /* number words -> value: "twenty four" 24, "one hundred" 100, "a dozen" 12, "half a" .5 */
  function numberAt(words, i) {
    const w = words[i]; if (w === undefined) return null;
    if (/^\d+(\.\d+)?$/.test(w)) return { v: parseFloat(w), n: 1 };
    const m = w.match(/^(\d+)(kg|kilos?)$/); if (m) return { v: +m[1], n: 1 };
    if (w === 'a' || w === 'an') { const nx = words[i + 1]; if (nx === 'dozen') return { v: 12, n: 2 }; if (nx === 'hundred') return { v: 100, n: 2 }; if (nx === 'couple') return { v: 2, n: 2 }; return { v: 1, n: 1 }; }
    if (w === 'half') return { v: .5, n: words[i + 1] === 'a' || words[i + 1] === 'an' ? 2 : 1 };
    if (w === 'dozen') return { v: 12, n: 1 };
    let v = null, n = 0, k = i;
    while (k < words.length && NUM[words[k]] !== undefined && !['a', 'an', 'half', 'couple'].includes(words[k])) {
      const x = NUM[words[k]];
      if (x === 100) v = (v || 1) * 100; else if (words[k] === 'dozen') v = (v || 1) * 12; else v = (v || 0) + x;
      k++; n++;
      if (words[k] === 'and' && v >= 100 && NUM[words[k + 1]] !== undefined) { k++; n++; }
    }
    return v === null ? null : { v, n };
  }
  function parseAmounts(text) {
    const w = clean(text).replace(/dirhams?|dh|dhs|mad/g, ' ').split(' ').filter(Boolean), out = [];
    for (let i = 0; i < w.length; i++) { if (w[i] === 'a' || w[i] === 'an') { if (!['hundred', 'dozen', 'couple'].includes(w[i + 1])) continue; } const r = numberAt(w, i); if (r && r.v >= 1) { out.push(Math.round(r.v)); i += r.n - 1; } }
    return out;
  }
  function parseAmount(text) {
    const w = clean(text).replace(/dirhams?|dh|dhs|mad/g, ' ').split(' ').filter(Boolean);
    for (let i = 0; i < w.length; i++) { const r = numberAt(w, i); if (r && r.v >= 1) return Math.round(r.v); }
    return null;
  }

  function parseOrder(text, shopId, SHOPS) {
    const out = { items: [], elsewhere: [], unknown: [], ambiguousOil: false, done: false };
    const t = clean(text);
    if (/^(no|nothing|that'?s all|that is all|nothing else|no thanks?|no thank you|that'?s it|no,? that'?s all)\b/.test(t) && !/\d|kilo|bunch|bottle|loaf|loaves/.test(t)) { out.done = true; return out; }
    // every sellable word in every shop
    const index = [];
    Object.entries(SHOPS).forEach(([shop, s]) => Object.entries(s.items).forEach(([key, it]) => it.words.forEach(w => index.push({ shop, key, w, parts: w.split(' ') }))));
    index.sort((a, b) => b.parts.length - a.parts.length);
    const STOP = new Set('i i\'d id would like want need please can could have give me some of the kilo kilos kg bunch bunches bottle bottles loaf loaves piece pieces box boxes carton cartons and thank thanks you hello hi salam good morning also hmm ok okay buy get take for my mother mum mom too a an x'.split(' '));
    const words = t.replace(/\b(and|then|also|plus)\b|[,;&]/g, ' | ').split(' ').filter(Boolean);
    const add = (e, qty) => { if (e.shop === shopId) { const ex = out.items.find(x => x.key === e.key); if (ex) ex.qty += qty; else out.items.push({ key: e.key, qty }); } else if (!out.elsewhere.some(x => x.key === e.key)) out.elsewhere.push({ key: e.key, shop: e.shop }); };
    let qty = null, junk = [], i = 0;
    while (i < words.length) {
      const w = words[i];
      if (w === '|') { if (junk.length) out.unknown.push(junk.join(' ')); junk = []; qty = null; i++; continue; }
      let hit = null;
      for (const e of index) if (words.slice(i, i + e.parts.length).join(' ') === e.w && (!hit || (e.shop === shopId && hit.shop !== shopId)) && (!hit || e.parts.length >= hit.parts.length)) { hit = e; }
      if (!hit && w.length >= 4 && !STOP.has(w)) for (const e of index) if (e.parts.length === 1 && e.w.length >= 5 && lev(w, e.w) <= (e.w.length > 7 ? 2 : 1) && (!hit || (e.shop === shopId && hit.shop !== shopId))) { hit = e; }
      if (hit) {
        const it = SHOPS[hit.shop].items[hit.key];
        // "four loaves of bread": the unit word is followed by the item name -> keep the number, count once
        if ((hit.w === it.unit || hit.w === it.units || hit.w === 'loafs') && words.slice(i + 1, i + 4).some(x => it.words.includes(x) && x !== hit.w)) { i++; continue; }
        add(hit, qty === null ? 1 : qty); qty = null; junk = []; i += hit.parts.length; continue;
      }
      if (w === 'oil') { if (shopId === 'zineb') out.ambiguousOil = true; else if (!out.elsewhere.some(x => x.key === 'oil')) out.elsewhere.push({ key: 'oil', shop: 'zineb' }); qty = null; junk = []; i++; continue; }
      const r = numberAt(words, i); if (r) { qty = r.v; i += r.n; continue; }
      if (!STOP.has(w)) junk.push(w); i++;
    }
    if (junk.length) out.unknown.push(junk.join(' '));
    return out;
  }

  /* "2 kilos of tomatoes", "a bunch of parsley", "6 eggs", "4 loaves of bread" */
  function describe(key, qty, SHOPS) {
    let it = null; Object.values(SHOPS).forEach(s => { if (s.items[key]) it = s.items[key]; }); if (!it) return qty + ' ' + key;
    const q = qty === .5 ? 'half a' : qty === 1 ? (/^[aeiou]/.test(it.unit) ? 'an' : 'a') : String(qty);
    if (it.countable && it.units === it.n) return qty === 1 ? q + ' ' + it.one : q + ' ' + it.n; // 6 eggs, a cookie
    if (it.countable) return qty === 1 ? q + ' ' + it.unit + ' of ' + it.n : q + ' ' + it.units + ' of ' + it.n; // 4 loaves of bread
    return (qty === 1 || qty === .5 ? q + ' ' + it.unit : q + ' ' + it.units) + ' of ' + it.n;
  }

  const api = { parseOrder, parseAmount, parseAmounts, describe, lev };
  G.Order = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* ==========================================================================
   Medina Tales — Hanout Nejma, the star shop in Fez
   Stars ⭐ are earned at the grandparents' farm (every right answer, every fixed
   mistake) and by finishing story days in Fez. In Fez, players spend them on:
     · outfits  — change how the player looks (kept for ever, wear or take off)
     · perks    — one-use helpers: pocket money, a free memory hint, more XP
   Spending stars never lowers the farm level: the farm counts every star earned,
   the shop only remembers how many were spent.
   ========================================================================== */
(function (G) {
  'use strict';
  const OUTFITS = [
    { id: 'football', slot: 'top', icon: '⚽', name: 'Red football shirt', price: 20, who: 'all', look: { shirt: '#c62828' }, say: 'Like the Atlas Lions!' },
    { id: 'chaouen', slot: 'top', icon: '💙', name: 'Chefchaouen blue shirt', price: 15, who: 'all', look: { shirt: '#3d8fd6' }, say: 'Blue like the blue city.' },
    { id: 'djellaba', slot: 'top', icon: '🧥', name: 'Green djellaba', price: 35, who: 'm', look: { robe: '#2e6b4f', hood: true, trim: '#f2c14e' }, say: 'A real little Fassi!' },
    { id: 'kaftan', slot: 'top', icon: '👘', name: 'Purple and gold kaftan', price: 35, who: 'f', look: { robe: '#7a3f8a', trim: '#f2c14e' }, say: 'Ready for a wedding!' },
    { id: 'tarbouch', slot: 'head', icon: '🎩', name: 'Red tarbouch (Fez hat)', price: 25, who: 'all', look: { fez: true }, say: 'The hat that has the name of the city.' },
    { id: 'cap', slot: 'head', icon: '🧢', name: 'Black cap', price: 15, who: 'all', look: { cap: '#2b2b2b' }, say: 'Cool in the sun.' },
    { id: 'flowers', slot: 'head', icon: '🌸', name: 'Pink hair band', price: 10, who: 'f', look: { hairband: '#e0457b' }, say: 'Pink like the almond flowers at the farm.' },
    { id: 'babouches', slot: 'feet', icon: '🥿', name: 'Yellow babouches', price: 15, who: 'all', look: { babouche: '#f2c14e' }, say: 'Leather slippers from the souk.' },
    { id: 'bag', slot: 'bag', icon: '🎒', name: 'Orange school bag', price: 10, who: 'all', look: { backpack: '#e8742a' }, say: 'For all your English books.' }
  ];
  const PERKS = [
    { id: 'money', icon: '💰', name: 'Pocket money', price: 15, what: '+20 dirhams at the start of your next money day (Monday’s shopping or Wednesday’s trip jar).' },
    { id: 'tea', icon: '🍵', name: 'Memory mint tea', price: 10, what: 'One free memory hint on Monday: see Mama’s list without losing a memory star.' },
    { id: 'book', icon: '📒', name: 'Golden notebook', price: 20, what: '+50% XP for the whole of the next day you play in Fez.' }
  ];
  const ALL = OUTFITS.concat(PERKS), byId = id => ALL.find(x => x.id === id);
  const P = () => G.Profile;

  function rec(name, create) {
    if (!name || !P()) return null;
    let d = P().data();
    if (!d || !d.users || !d.users[name]) { if (!create) return null; d = P().user(name); }   // only a purchase creates a player record
    const u = d.users[name];
    u.shop = u.shop || {}; const s = u.shop;
    s.spent = s.spent || 0; s.owned = s.owned || []; s.wear = s.wear || {}; s.perks = s.perks || {};
    return { d, u, s };
  }
  const S = G.StarShop = {
    OUTFITS, PERKS,
    /* stars you can spend = all stars earned (farm + story) − stars already spent */
    stars(name) { const r = rec(name); return r ? Math.max(0, (r.u.pts || 0) - r.s.spent) : 0; },
    owned(name, id) { const r = rec(name); return !!r && r.s.owned.includes(id); },
    perks(name) { const r = rec(name); return r ? Object.assign({}, r.s.perks) : {}; },
    wearing(name) { const r = rec(name); return r ? Object.assign({}, r.s.wear) : {}; },
    buy(name, id) {
      const r = rec(name, true), it = byId(id); if (!r || !it) return { ok: false, why: 'unknown' };
      if (it.slot && r.s.owned.includes(id)) return { ok: false, why: 'owned' };
      if (S.stars(name) < it.price) return { ok: false, why: 'stars' };
      r.s.spent += it.price;
      if (it.slot) { r.s.owned.push(id); r.s.wear[it.slot] = id; } else r.s.perks[id] = (r.s.perks[id] || 0) + 1;
      P().save(r.d); return { ok: true };
    },
    /* wear an outfit you own, or take it off if you are already wearing it */
    toggle(name, id) {
      const r = rec(name), it = byId(id); if (!r || !it || !it.slot || !r.s.owned.includes(id)) return false;
      if (r.s.wear[it.slot] === id) delete r.s.wear[it.slot]; else r.s.wear[it.slot] = id;
      P().save(r.d); return true;
    },
    /* use one perk; false if you have none left */
    use(name, id) {
      const r = rec(name); if (!r || !(r.s.perks[id] > 0)) return false;
      r.s.perks[id]--; if (!r.s.perks[id]) delete r.s.perks[id]; P().save(r.d); return true;
    },
    /* what the player's figure should wear (outfits for the other gender stay in the wardrobe) */
    look(name, g) {
      const r = rec(name); if (!r) return {};
      const o = {}; Object.values(r.s.wear).forEach(id => { const it = byId(id); if (it && (it.who === 'all' || it.who === g)) Object.assign(o, it.look); });
      if (o.robe) o.skirt = null;
      if (o.fez || o.cap) o.hairband = null;   // a hat replaces the hair band
      return o;
    },

    /* ---------------- the shop panel (in Fez) ---------------- */
    open(ui, opts) {
      opts = opts || {};
      const name = opts.name, g = opts.g === 'f' ? 'f' : 'm';
      const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
      if (!name) { ui.toast('✏️ Type your name first, then open the star shop.'); return; }
      const draw = msg => {
        const st = S.stars(name), wear = S.wearing(name), perks = S.perks(name);
        const card = (it, kind) => {
          const own = kind === 'outfit' && S.owned(name, it.id), on = own && wear[it.slot] === it.id, n = perks[it.id] || 0;
          const btn = kind === 'outfit'
            ? (own ? `<button class="btn ${on ? 'alt' : ''}" data-wear="${it.id}">${on ? 'Take off' : 'Wear it'}</button>` : `<button class="btn gold" data-buy="${it.id}" ${st < it.price ? 'disabled' : ''}>Buy · ${it.price} ⭐</button>`)
            : `<button class="btn gold" data-buy="${it.id}" ${st < it.price ? 'disabled' : ''}>Buy · ${it.price} ⭐</button>`;
          return `<div class="sitem${on ? ' on' : ''}"><span class="sic">${it.icon}</span><div class="stx"><b>${esc(it.name)}</b><small>${esc(kind === 'outfit' ? it.say : it.what)}</small>${kind === 'perk' && n ? `<small class="have">You have ${n}</small>` : ''}${on ? '<small class="have">You are wearing it</small>' : ''}</div>${btn}</div>`;
        };
        const fits = OUTFITS.filter(it => it.who === 'all' || it.who === g);
        ui.panel(`<h2>⭐ Hanout Nejma — the star shop</h2>
          <p class="note">Earn stars at the grandparents’ farm (right answers, fixed mistakes) and by finishing days in Fez. Spend them here! Your farm level never goes down.</p>
          <p class="sstars">You have <b>${st} ⭐</b> to spend${opts.inGame ? '' : ' · ' + esc(name)}</p>
          ${msg ? `<p class="fb ${msg[0]}">${esc(msg[1])}</p>` : ''}
          <h3>👕 Outfits <small>(yours for ever)</small></h3><div class="sgrid">${fits.map(it => card(it, 'outfit')).join('')}</div>
          <h3>✨ Perks <small>(one use each)</small></h3><div class="sgrid">${PERKS.map(it => card(it, 'perk')).join('')}</div>
          ${st < 10 ? '<p class="note">🌳 Not enough stars? Go to the farm: every right answer and every mistake you fix gives you stars.</p>' : ''}`);
        document.querySelectorAll('#pcont [data-buy]').forEach(b => b.onclick = () => {
          const it = byId(b.dataset.buy), r = S.buy(name, it.id);
          if (r.ok) { opts.onChange && opts.onChange(); ui.sound && ui.sound(); draw(['good', it.slot ? `✔ ${it.name}: you are wearing it now!` : `✔ ${it.name} is ready to use.`]); }
          else draw(['bad', r.why === 'stars' ? 'Not enough stars yet — practise at the farm to earn more.' : 'You already have it.']);
        });
        document.querySelectorAll('#pcont [data-wear]').forEach(b => b.onclick = () => { S.toggle(name, b.dataset.wear); opts.onChange && opts.onChange(); draw(); });
      };
      draw();
    }
  };
  if (typeof module !== 'undefined') module.exports = S;
})(typeof window !== 'undefined' ? window : globalThis);

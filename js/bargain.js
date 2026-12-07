/* ==========================================================================
   Bargaining engine (pure logic, no graphics) — used by every seller who bargains.
   Each seller has: a first price (ask), a hidden lowest price (floor), a mood 0–100
   and a personality (how fast they come down). Your sentence changes their mood:
     polite words +, compliments +, mentioning your mother +, a real cheaper competitor −price,
     rude words −−, a bare number −, a ridiculous offer −−, every round −(patience).
   ========================================================================== */
(function (G) {
  'use strict';
  const O = G.Order || (typeof require !== 'undefined' ? require('./order.js') : null);
  const round = Math.round;

  function create(shopId, ask, cfg, ctx) {
    const floor = Math.min(ask, Math.ceil(ask * cfg.floor));
    return { shop: shopId, ask, current: ask, floor, mood: cfg.mood, step: cfg.step, rounds: 0, used: {}, locked: false, done: false, price: null, ctx: ctx || {} };
  }
  const isBareNumber = t => /^\s*(\d+|[a-z-]+(\s[a-z-]+)?)\s*(dh|dhs|dirhams?)?\s*[.!?]?\s*$/i.test(t) && O.parseAmount(t) !== null;

  /* returns { ev, price, mood, tags[] }  ev = accept | counter | insult | number | more_than | final | talk */
  function offer(s, text, W) {
    const tags = []; let d = 0;
    if (s.done) return { ev: 'accept', price: s.price, tags };
    if (W.rude.test(text)) { tags.push('rude'); d -= 20; }
    if (W.polite.test(text)) { tags.push('polite'); if ((s.used.polite = (s.used.polite || 0) + 1) <= 2) d += 8; }
    if (W.compliment.test(text) && !s.used.compliment) { tags.push('compliment'); s.used.compliment = 1; d += 12; s.current = Math.max(s.floor, s.current - 1); }
    if (W.family.test(text) && !s.used.family) { tags.push('family'); s.used.family = 1; d += 10; s.current = Math.max(s.floor, s.current - Math.max(1, round(s.ask * .05))); }
    if (W.competitor.test(text) && !s.used.competitor) {
      s.used.competitor = 1;
      if (s.ctx.knowsCompetitor) { tags.push('competitor'); d -= 5; s.current = Math.max(s.floor, s.current - Math.max(1, round(s.ask * .1))); }
      else tags.push('bluff');
    }
    const all = O.parseAmounts(text); const amount = all.length ? all[all.length - 1] : null;   // the offer is the last number said
    s.mood = Math.max(0, Math.min(100, s.mood + d));
    if (amount === null) return { ev: 'talk', price: s.current, mood: s.mood, tags };
    if (isBareNumber(text)) { s.mood = Math.max(0, s.mood - 5); tags.push('bare'); return { ev: 'number', price: s.current, mood: s.mood, tags }; }
    s.rounds++; s.mood = Math.max(0, s.mood - 6);
    if (amount > s.ask) return { ev: 'more_than', price: s.current, mood: s.mood, tags };
    if (amount >= s.current) return close(s, s.current, tags);
    if (s.locked) return { ev: 'final', price: s.current, mood: s.mood, tags };
    if (amount < s.floor * .6) { s.mood = Math.max(0, s.mood - 20); tags.push('insult'); if (s.mood <= 0) { s.locked = true; return { ev: 'final', price: s.current, mood: s.mood, tags }; } return { ev: 'insult', price: s.current, mood: s.mood, tags }; }
    if (amount >= s.floor && (s.mood >= 55 || amount >= s.current - 1)) return close(s, amount, tags);
    if (s.mood <= 0) { s.locked = true; return { ev: 'final', price: s.current, mood: s.mood, tags }; }
    const target = Math.max(amount, s.floor), k = s.step + s.mood / 300;
    let np = round(s.current - (s.current - target) * k);
    if (np >= s.current) np = s.current - 1;
    np = Math.max(s.floor, np);
    if (np <= amount && amount >= s.floor) return close(s, amount, tags);
    s.current = np; if (np === s.floor) s.locked = true;
    return { ev: s.locked ? 'final' : 'counter', price: s.current, mood: s.mood, tags };
  }
  function close(s, price, tags) { s.done = true; s.price = price; return { ev: 'accept', price, mood: s.mood, tags }; }
  /* walk away: a seller in a good mood calls you back with the lowest price */
  function walkAway(s) {
    if (!s.done && s.mood >= 30 && s.current > s.floor) { s.current = s.floor; s.locked = true; return { ev: 'callback', price: s.floor }; }
    return { ev: 'letgo', price: s.current };
  }
  function face(m) { return m >= 75 ? '😄' : m >= 55 ? '🙂' : m >= 35 ? '😐' : m >= 15 ? '😒' : '😠'; }

  const api = { create, offer, walkAway, face, isBareNumber };
  G.Bargain = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

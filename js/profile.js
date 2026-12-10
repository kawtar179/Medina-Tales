/* ==========================================================================
   Medina Tales — shared player profile
   One player for both places: the city (Fez story) and the countryside (Grandparents' farm).
   No account and no password: the player just types the name they want to be called,
   and chooses habibi (boy) or habibti (girl). Progress lives in localStorage
   "mistake-farm-v1" (the farm's format), so both places share it.
   ========================================================================== */
(function (G) {
  'use strict';
  const KEY = 'mistake-farm-v1', SESSION = 'medina-tales-session';
  const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
  const CATS = ['writing', 'listening', 'reading', 'vocabulary', 'grammar'];
  const P = G.Profile = {
    session() { try { const s = JSON.parse(ls.get(SESSION) || 'null'); return s && s.name && s.role !== 'teacher' ? s : null; } catch (e) { return null; } },
    /* the player's choice: 'm' = habibi (boy), 'f' = habibti (girl) */
    gender() { const s = P.session(); return s && s.g === 'f' ? 'f' : 'm'; },
    setSession(s) { ls.set(SESSION, JSON.stringify(s)); },
    logout() { try { localStorage.removeItem(SESSION); } catch (e) {} },
    data() { try { return JSON.parse(ls.get(KEY) || 'null'); } catch (e) { return null; } },
    save(d) { ls.set(KEY, JSON.stringify(d)); },
    /* make sure a student record exists (same shape as the farm uses) */
    user(name) {
      const d = P.data() || { v: 2, users: {} }; d.users = d.users || {};
      if (!d.users[name]) { const st = {}; CATS.forEach(c => st[c] = { a: 0, c: 0 }); d.users[name] = { pts: 0, errors: [], stats: st, last: Date.now() }; P.save(d); }
      return d;
    },
    /* the Fez story reports real answers here, so the player's progress grows in both places */
    recordCity(name, r) {
      if (!name) return; const d = P.user(name), u = d.users[name];
      CATS.forEach(c => { if (!u.stats[c]) u.stats[c] = { a: 0, c: 0 }; });
      const add = (cat, a, c) => { u.stats[cat].a += a; u.stats[cat].c += Math.min(a, c); };
      add('listening', r.priceAnswers || 0, r.priceRight || 0);
      if (r.memoryItems) add('vocabulary', r.memoryItems, r.memoryRight || 0);
      if (r.message) add('writing', 1, r.message === 'clean' ? 1 : 0);
      if (r.readingTasks) add('reading', r.readingTasks, r.readingRight || 0);
      if (r.skills) Object.entries(r.skills).forEach(([cat, v]) => { if (u.stats[cat] && v && v[0] > 0) add(cat, v[0], v[1]); });   // { listening: [asked, right], … }
      u.city = u.city || { missions: 0, xp: 0, best: 0, saved: 0, quests: 0, sandals: 0, log: [] };
      u.city.missions++; u.city.xp += r.xp || 0; u.city.best = Math.max(u.city.best, r.xp || 0); u.city.saved += r.saved || 0; u.city.quests += r.quests || 0; u.city.sandals += r.sandals || 0;
      u.city.log.push({ t: Date.now(), mission: r.mission, xp: r.xp, stars: r.stars });
      u.pts = (u.pts || 0) + Math.round((r.xp || 0) / 5);           // story XP also grows the farm a little
      u.last = Date.now(); P.save(d);
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);

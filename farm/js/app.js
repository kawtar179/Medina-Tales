/* ==========================================================================
   Mistake Farm — main application
   Data is saved in this browser (localStorage key "mistake-farm-v1"); older saves
   are upgraded automatically, nothing is lost.
   ========================================================================== */
(function () {
  'use strict';
  const K = 'mistake-farm-v1', LEVELS = [0, 30, 70, 120];
  const C = window.MF_CONTENT, WR = window.MFWriting, AU = window.MFAudio, W3 = window.MF3D;
  const Z = {
    barn: { n: 'Grammar Barn', lv: 1, e: '🐄', cat: 'grammar' },
    greenhouse: { n: 'Revision Greenhouse', lv: 1, e: '🌱' },
    orchard: { n: 'Writing Orchard', lv: 1, e: '🍊', cat: 'writing' },
    garden: { n: 'Vocabulary Garden', lv: 1, e: '🥕', cat: 'vocabulary' },
    coop: { n: 'Listening Coop', lv: 1, e: '🐔', cat: 'listening' },
    cottage: { n: 'Jedda’s Story House', lv: 1, e: '📖', cat: 'reading' },
    lake: { n: 'Stork Pond', lv: 4, e: '🦩' }
  };
  const CATS = [
    { k: 'writing', n: 'Writing', e: '✍️' }, { k: 'listening', n: 'Listening', e: '🎧' }, { k: 'reading', n: 'Reading', e: '📖' },
    { k: 'vocabulary', n: 'Vocabulary', e: '🥕' }, { k: 'grammar', n: 'Grammar', e: '📝' }
  ];
  const CAT_COLOR = { overall: '#008a17', writing: '#257de0', listening: '#f47230', reading: '#00b894', vocabulary: '#6a4ce2', grammar: '#ec4647' };
  const ISSUE_CAT = { spelling: 'Spelling', grammar: 'Grammar', missing: 'Missing word', order: 'Word order', punctuation: 'Punctuation & capitals' };

  let uid = 0, me = null, role = 'student', page = null, D = load();
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const lvl = p => LEVELS.filter(t => p >= t).length, U = () => D.users[me];
  const same = (a, b) => WR.canon(a) === WR.canon(b);

  /* ---------- data ---------- */
  function catOf(e) { return e.cat || (e.type === 'Vocabulary' ? 'vocabulary' : e.z === 'orchard' ? 'writing' : e.z === 'coop' ? 'listening' : e.z === 'cottage' ? 'reading' : 'grammar'); }
  function mk(type, prompt, correct, o) {
    const e = Object.assign({ id: 'e' + (uid++) + Math.random().toString(36).slice(2, 7), type, prompt, correct, fixed: false, tries: 0, z: 'barn', ask: 'Rewrite it correctly', t: Date.now() }, o || {});
    e.cat = e.cat || catOf(e); return e;
  }
  function emptyStats() { const s = {}; CATS.forEach(c => s[c.k] = { a: 0, c: 0 }); return s; }
  function load() {
    let d = null; try { d = JSON.parse(localStorage.getItem(K)); } catch (e) { }
    if (!d || !d.users) d = seed();
    if (!d.seeded) { const sd = seed(); Object.keys(sd.users).forEach(k => { if (!d.users[k] || (!d.users[k].pw && !(d.users[k].errors || []).length)) d.users[k] = Object.assign(sd.users[k], d.users[k] && d.users[k].city ? { city: d.users[k].city } : {}); }); d.seeded = true; }
    Object.values(d.users).forEach(u => {                     // upgrade older saves
      u.errors = u.errors || []; u.pts = u.pts || 0;
      u.errors.forEach(e => { e.cat = catOf(e); if (!e.z) e.z = 'barn'; });
      if (!u.stats) { u.stats = emptyStats(); u.errors.forEach(e => u.stats[e.cat].a++); }
      CATS.forEach(c => { if (!u.stats[c.k]) u.stats[c.k] = { a: 0, c: 0 }; });
    });
    d.v = 2; return d;
  }
  function seed() {
    const st = (w, l, r, v, g) => ({ writing: { a: w[0], c: w[1] }, listening: { a: l[0], c: l[1] }, reading: { a: r[0], c: r[1] }, vocabulary: { a: v[0], c: v[1] }, grammar: { a: g[0], c: g[1] } });
    return { v: 2, users: {
      Sara: { pw: 'demo', pts: 64, demo: true, last: Date.now() - 864e5, stats: st([8, 5], [10, 7], [9, 8], [12, 10], [15, 10]), errors: [
        mk('Present Simple', 'She go to school.', 'She goes to school.', { fixed: true, cat: 'grammar' }), mk('Present Simple', 'He play football.', 'He plays football.', { cat: 'grammar' }),
        mk('Articles', 'I have a apple.', 'I have an apple.', { z: 'orchard', cat: 'writing', fixed: true }), mk('Past Simple', 'I didn’t went there.', 'I didn’t go there.', { cat: 'grammar' }),
        mk('Listening', '🔊 Type what you hear', 'The horse is eating fresh grass.', { z: 'coop', cat: 'listening', audio: 'd4', ask: 'Listen and type the sentence' }),
        mk('Reading', 'The lost duck — Where did Leo find the duck?', 'In the vegetable garden', { z: 'cottage', cat: 'reading', opts: ['In the barn', 'Behind the greenhouse', 'In the vegetable garden'], ask: 'Choose the right answer' })] },
      Youssef: { pw: 'demo', pts: 25, demo: true, last: Date.now() - 3 * 864e5, stats: st([6, 2], [6, 3], [3, 2], [8, 7], [9, 5]), errors: [
        mk('Present Simple', 'She work here.', 'She works here.', { cat: 'grammar' }), mk('Present Simple', 'It rain today.', 'It rains today.', { cat: 'grammar', fixed: true }),
        mk('Comparatives', 'This is more better.', 'This is better.', { z: 'orchard', cat: 'writing' }), mk('Spelling', 'I recieved a leter.', 'I received a letter.', { z: 'orchard', cat: 'writing' }),
        mk('Listening', '🔊 Which word did you hear?', 'sheep', { z: 'coop', cat: 'listening', audio: 'p3', opts: ['ship', 'sheep', 'shop'], ask: 'Listen and choose' })] }
    } };
  }
  function save() { try { localStorage.setItem(K, JSON.stringify(D)); } catch (e) { } }
  function toast(t) { const e = $('#toast'); e.textContent = t; e.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => e.hidden = true, 2800); }
  function addPts(n) { U().pts += n; save(); paint(); }
  function addErr(e) { U().errors.push(e); save(); paint(); }
  function record(cat, ok) { const u = U(); if (!u) return; u.stats[cat].a++; if (ok) u.stats[cat].c++; u.last = Date.now(); save(); }

  /* ---------- login ---------- */
  $$('.seg button').forEach(b => b.onclick = () => { $$('.seg button').forEach(x => x.setAttribute('aria-checked', x === b)); role = b.dataset.role; $('#role').value = role; $('#pw').placeholder = role === 'teacher' ? 'Teacher password (any)' : 'New name? Choose a password'; });
  const go = () => {
    const n = $('#name').value.trim(), p = $('#pw').value, r = $('#role').value, m = $('#lerr');
    if (!n || !p) { m.textContent = 'Enter your name and password.'; return; }
    if (r === 'student') { const u = D.users[n]; if (u && u.pw !== p) { m.textContent = 'Wrong password for this name.'; return; } if (!u) D.users[n] = { pw: p, pts: 0, errors: [], stats: emptyStats(), last: Date.now() }; save(); }
    m.textContent = ''; window.Profile && Profile.setSession({ name: n, role: r, g: 'm' }); enterAs(n, r);
  };
  function enterAs(n, r) {
    me = n; role = r; page = null; $('#login').hidden = true;
    if (r === 'teacher') { $('#teacher').hidden = false; paintT(); }
    else { if (!D.users[n]) { D.users[n] = { pw: '', pts: 0, errors: [], stats: emptyStats(), last: Date.now() }; save(); }
      $('#farm').hidden = false; start3D(); paint(); const w = wordOfDay(); toast('👵🏽 Jedda: Ahlan, ' + n + '! Welcome to the farm. Word of the day: ' + w[0] + ' ' + w[1]); }
  }
  $('#go').onclick = go; ['#name', '#pw'].forEach(s => $(s).addEventListener('keydown', e => { if (e.key === 'Enter') go(); }));
  ['#out1', '#out2'].forEach(s => $(s).onclick = () => { if (window.Profile) { Profile.logout(); location.href = '../index.html'; return; } me = null; page = null; AU.stop(); closeM(true); W3.stop(); $('#gl').hidden = true; $('#nogl').hidden = true; ['#farm', '#teacher', '#zpage'].forEach(x => $(x).hidden = true); $('#login').hidden = false; $('#pw').value = ''; });

  /* ---------- 3D ---------- */
  let ok3 = false;
  function start3D() {
    W3.busy = () => !!page || !$('#modal').hidden; W3.paused = () => !$('#modal').hidden;
    if (!ok3) ok3 = W3.init($('#gl'), openZone);
    if (!ok3) { $('#nogl').hidden = false; return; }
    $('#gl').hidden = false; W3.start(() => (U() ? U().errors : []));
  }

  /* ---------- farm HUD ---------- */
  function paint() {
    if (!me || role !== 'student') return; const u = U(), L = lvl(u.pts), nx = LEVELS[L], pr = nx ? (u.pts - LEVELS[L - 1]) / (nx - LEVELS[L - 1]) : 1, open = u.errors.filter(e => !e.fixed);
    $('#hello').textContent = 'Welcome, ' + me + '!'; $('#xp').style.width = Math.round(pr * 100) + '%'; $('#xpbar').setAttribute('aria-valuenow', Math.round(pr * 100));
    $('#xpt').textContent = 'Farm level ' + L + (nx ? ' · ' + (nx - u.pts) + ' points to level ' + (L + 1) : ' · maximum level');
    $('#cPts').textContent = '⭐ ' + u.pts; $('#cErr').textContent = '🌱 ' + open.length + ' to fix';
    if ($('#modal').hidden && ok3) W3.poke();
    if (ok3) { W3.setLevel(L); Object.keys(Z).forEach(k => { const lock = L < Z[k].lv, n = open.filter(e => e.z === k).length; W3.setLabel(k, `<span class="ic">${lock ? '🔒' : Z[k].e}</span>${esc(Z[k].n)}${n && !lock ? `<span class="n">${n}</span>` : ''}`, lock); }); W3.showLabels(!page); }
    $('#zlist').innerHTML = Object.keys(Z).map(k => `<button class="btn alt" data-z="${k}" aria-disabled="${L < Z[k].lv}">${L < Z[k].lv ? '🔒' : Z[k].e} ${Z[k].n}</button>`).join('');
    $$('#zlist button').forEach(b => b.onclick = () => openZone(b.dataset.z)); pageUI();
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#modal').hidden) closeM(); });

  /* ---------- modal ---------- */
  let lastFocus = null, onClose = null;
  function openM(h, after) { if ($('#modal').hidden) lastFocus = document.activeElement; $('#mcont').innerHTML = h; $('#modal').hidden = false; $('#mbox').scrollTop = 0; onClose = after || null; const f = $('#mcont [autofocus]'); (f || $('#mclose')).focus(); }
  function closeM(silent) { if ($('#modal').hidden) return; AU.stop(); $('#modal').hidden = true; const cb = onClose; onClose = null; if (cb) cb(); if (!silent) { paint(); if (role === 'teacher') paintT(); if (lastFocus && lastFocus.focus) lastFocus.focus(); } }
  $('#mclose').onclick = () => closeM();
  $('#dailyBtn').onclick = () => dailyPanel();
  $('#cityBtn').onclick = () => { $('#travel').hidden = false; setTimeout(() => location.href = '../city.html', 1700); }; $('#modal').onclick = e => { if (e.target.id === 'modal') closeM(); };

  /* ---------- zones ---------- */
  function openZone(k) {
    const z = Z[k], L = lvl(U().pts);
    if (L < z.lv) { toast('🔒 Reach farm level ' + z.lv + ' to unlock the ' + z.n); return; }
    if (ok3) W3.fly(k);
    if (k === 'barn' || k === 'garden') showPage(k);
    else if (k === 'orchard') orchard(); else if (k === 'greenhouse') house(); else if (k === 'coop') coop(); else if (k === 'cottage') cottage();
    else openM(`<h2 id="mt">${z.e} ${z.n}</h2><p class="intro">Pronunciation practice is coming in the next version of the farm. You unlocked it — well done! 🎉</p>`, () => ok3 && W3.fly('home'));
  }
  function showPage(k) {
    page = k; $('#farm').hidden = true; $('#zpage').hidden = false; $('#ztitle').textContent = Z[k].e + ' ' + Z[k].n;
    $('#zhint').innerHTML = k === 'barn' ? 'Each grammar mistake plants a wheat seed. Fix it and the wheat ripens to gold.' : 'Today’s themes: <b>' + esc(C.todayThemes().join(' & ')) + '</b>. Or practise another theme: ' + C.THEMES.map(t => `<button class="btn alt sm" data-th="${esc(t)}">${esc(t)}</button>`).join(' ');
    $$('#zhint [data-th]').forEach(b => b.onclick = () => play('garden', [b.dataset.th]));
    $('#zplay').textContent = k === 'garden' ? '🥕 Today’s vocabulary' : 'Start the challenge';
    $('#zplay').onclick = () => play(k); $('#zlist2').innerHTML = ''; if (ok3) { W3.poke(); W3.showLabels(false); } pageUI(true);
  }
  $('#back').onclick = () => { page = null; $('#zpage').hidden = true; $('#farm').hidden = false; if (ok3) W3.fly('home'); paint(); };
  function pageUI(force) {
    if (!page) return; const u = U(); $('#zPts').textContent = '⭐ ' + u.pts; $('#zErr').textContent = '🌱 ' + u.errors.filter(e => !e.fixed && e.z === page).length + ' to fix';
    const b = $('#zlist2'); if (!force && b.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return; b.innerHTML = fixHTML(page); fixWire(b, () => pageUI(true));
  }

  /* ---------- fixing mistakes (greenhouse + zone pages) ---------- */
  function fixHTML(z) {
    const o = U().errors.filter(e => !e.fixed && (!z || e.z === z));
    if (!o.length) return '<p class="fb">Nothing to fix here. Play a challenge to plant new seeds. 🌾</p>';
    return o.map(e => `<div class="pl" data-id="${e.id}"><span class="em">${e.tries > 0 ? '🌱' : '🌰'}</span><div class="b"><small>${Z[e.z] ? Z[e.z].e : ''} ${esc(e.type)} · ${esc(e.ask)}</small>
      <div><b>${esc(e.prompt)}</b>${e.audio ? ` <button class="btn alt sm" data-say="${esc(e.audio)}" aria-label="Listen again">🔊 Listen</button>` : ''}</div>
      ${e.opts ? `<div class="opts" style="margin-top:8px">${e.opts.map(o => `<button type="button" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div>` : `<div class="row"><input aria-label="Your correction" autocomplete="off" spellcheck="false" placeholder="Type your correction"><button class="btn">Check</button></div>`}
      <div class="fb" aria-live="polite"></div></div></div>`).join('');
  }
  function fixWire(root, after) {
    root.querySelectorAll('[data-say]').forEach(b => b.onclick = () => { const it = C.LISTENING.find(x => x.id === b.dataset.say); if (it) AU.play(it).catch(() => toast('🔇 Sound is not available. Answer: ' + it.say)); });
    root.querySelectorAll('.pl[data-id]').forEach(p => {
      const e = U().errors.find(x => x.id === p.dataset.id), fb = p.querySelector('.fb'); if (!e) return;
      const win = msg => { e.fixed = true; const dd = daily(); dd.fixed = (dd.fixed || 0) + 1; if (dd.fixed >= 2) markDaily('fix'); save(); addPts(10); toast('🌸 Corrected! +10 ⭐' + (msg ? ' ' + msg : '')); after(); };
      const miss = (extra) => { e.tries = (e.tries || 0) + 1; save(); fb.className = 'fb bad'; fb.innerHTML = 'Not yet. 🌱 Your seed sprouted a little. ' + extra; if (page && $('#modal').hidden && ok3) W3.poke(); };
      if (e.opts) { p.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { if (same(b.dataset.o, e.correct)) win(); else { b.classList.add('no'); b.disabled = true; miss('Try another answer.'); } }); return; }
      const inp = p.querySelector('input');
      const check = () => {
        const v = inp.value; if (!v.trim()) { inp.focus(); return; }
        if (same(v, e.correct)) return win();
        if (e.cat === 'writing') { const r = WR.acceptable(v, e.correct, e.prompt); if (r.ok) return win('(A good alternative!)'); if (r.issues && r.issues.length) return miss('Still a problem: <b>' + esc(r.issues[0].title) + '</b> — ' + esc(r.issues[0].msg)); }
        miss('Hint: it starts with “' + esc(e.correct.slice(0, 3)) + '” and has ' + e.correct.split(/\s+/).length + ' word(s).');
      };
      p.querySelector('button.btn:not([data-say])').onclick = check; inp.onkeydown = ev => { if (ev.key === 'Enter') check(); };
    });
  }
  function house() {
    const u = U().errors, f = u.filter(e => e.fixed).length, o = u.length - f;
    openM(`<h2 id="mt">🌱 Revision Greenhouse</h2><p class="intro">${o ? 'Fix each mistake to ripen it — +10 ⭐ each. Close this window to watch your farm grow.' : 'Nothing to fix. Play a challenge to plant new seeds.'} <b>${f} corrected 🌸</b></p>` + fixHTML(), () => ok3 && W3.fly('home'));
    fixWire($('#mcont'), house);
  }

  /* ---------- Grammar Barn & Vocabulary Garden quiz ---------- */
  function play(k, k2) {
    if (k === 'barn') quiz('🐄 Grammar Barn', 'grammar', shuffle(C.GRAMMAR).slice(0, 5).map(g => ({ t: g[0], q: g[1], o: shuffle(g[2]), a: g[3], ask: 'Type the missing word(s)', z: 'barn' })), k);
    else vocabRound(Array.isArray(k2) ? k2 : C.todayThemes()); return;
    quiz('🥕 Vocabulary Garden', 'vocabulary', shuffle(C.VOCAB).slice(0, 5).map(v => ({ t: 'Vocabulary', q: 'Which word matches ' + v[0] + ' ?', o: shuffle(shuffle(C.VOCAB.map(x => x[1]).filter(w => w !== v[1])).slice(0, 2).concat(v[1])), a: v[1], p: v[0], z: 'garden', ask: 'Name this picture in English' })), k);
  }
  /* everyday vocabulary: picture → word, sentence gap, and "odd one out" questions from today's themes */
  function vocabRound(themes) {
    const pool = C.VOCAB_BANK.filter(v => themes.includes(v[2])); const pick = shuffle(pool).slice(0, 6);
    const distract = (v, n) => shuffle([...new Set(C.VOCAB_BANK.filter(x => x[1] !== v[1] && (x[2] === v[2] || Math.random() < .15)).map(x => x[1]))]).slice(0, n);
    const items = pick.map((v, i) => {
      const type = i % 3;
      if (type === 1) return { t: v[2], q: '✏️ ' + v[3], o: shuffle(distract(v, 2).concat(v[1])), a: v[1], p: v[3], z: 'garden', ask: 'Fill the gap: ' + v[3] };
      if (type === 2) { const other = shuffle(C.VOCAB_BANK.filter(x => x[2] !== v[2])).find(x => !pool.some(y => y[1] === x[1])); const same = shuffle(C.VOCAB_BANK.filter(x => x[2] === v[2] && x[1] !== v[1])).slice(0, 2).map(x => x[1]);
        return { t: v[2], q: '🔎 Which word is NOT about “' + v[2] + '”?', o: shuffle(same.concat(v[1] === other[1] ? 'banana' : other[1])), a: other[1], p: 'Odd one out (' + v[2] + '): ' + same.join(', ') + ', …', z: 'garden', ask: 'Which word is not about ' + v[2] + '?' }; }
      return { t: v[2], q: 'Which word matches ' + v[0] + ' ?', o: shuffle(distract(v, 2).concat(v[1])), a: v[1], p: v[0], z: 'garden', ask: 'Name this picture in English' };
    });
    quiz('🥕 Vocabulary Garden · ' + themes.join(' & '), 'vocabulary', items, 'garden');
  }
  function wordOfDay() { const t = C.todayThemes()[0]; const L = C.VOCAB_BANK.filter(v => v[2] === t); const d = new Date(); return L[(d.getDate() + d.getMonth()) % L.length]; }
  /* ---------- daily plan & streak ---------- */
  const DAILY = [['grammar', '🐄 One round in the Grammar Barn'], ['vocab', '🥕 Today’s vocabulary round'], ['listening', '🐔 A listening session in the Coop'], ['reading', '📖 One of Jedda’s stories'], ['writing', '✍️ Write 3+ sentences in the Orchard'], ['fix', '🌱 Fix 2 mistakes in the Greenhouse']];
  const today = () => new Date().toISOString().slice(0, 10);
  function daily() { const u = U(); if (!u.daily || u.daily.date !== today()) u.daily = { date: today(), done: [], fixed: 0 }; return u.daily; }
  function markDaily(task) {
    if (role !== 'student' || !me) return; const d = daily(), u = U(); if (d.done.includes(task)) return; d.done.push(task); toast('📅 Daily plan: ' + DAILY.find(x => x[0] === task)[1].slice(2) + ' ✔ (' + d.done.length + '/' + DAILY.length + ')');
    if (d.done.length === 3) { const y = new Date(Date.now() - 864e5).toISOString().slice(0, 10); u.streak = u.lastStreak === y ? (u.streak || 0) + 1 : (u.lastStreak === today() ? u.streak : 1); u.lastStreak = today(); u.pts += 5; toast('🔥 Daily streak: ' + u.streak + ' day' + (u.streak > 1 ? 's' : '') + '! +5 ⭐'); }
    save(); paint();
  }
  function dailyPanel() {
    const d = daily(), w = wordOfDay(), u = U(), th = C.todayThemes();
    openM(`<h2 id="mt">📅 Today on the farm</h2><p class="intro">Do 3 activities a day to keep your streak. 🔥 Streak: <b>${u.streak || 0} day(s)</b></p>
      <div class="pl"><span class="em">${w[0]}</span><div class="b"><small>Word of the day · ${esc(w[2])}</small><div><b style="font-size:22px">${esc(w[1])}</b></div><div>${esc(w[3].replace('___', w[1]))}</div></div></div>
      ${DAILY.map(t => `<div class="pl"><span class="em">${d.done.includes(t[0]) ? '✅' : '⬜'}</span><div class="b"><b>${esc(t[1])}</b></div></div>`).join('')}
      <p class="intro">Today’s vocabulary themes: <b>${esc(th.join(' & '))}</b></p><button class="btn" id="dgo">🥕 Start today’s vocabulary</button>`);
    $('#dgo').onclick = () => { closeM(true); vocabRound(th); };
  }
  function quiz(title, cat, items, k) {
    let i = 0, ok = 0;
    const step = () => {
      if (i >= items.length) { markDaily(cat === 'grammar' ? 'grammar' : 'vocab'); openM(`<h2 id="mt">${title}</h2><div class="result"><div class="big">${ok} / ${items.length}</div><p class="fb">${ok === items.length ? 'Perfect round! 🌟' : 'Your mistakes are now seeds in your field 🌱 — fix them to make them grow.'}</p><button class="btn" id="again" autofocus>Play again</button></div>`); $('#again').onclick = () => play(k); return; }
      const it = items[i]; openM(`<h2 id="mt">${title}</h2><span class="step">Question ${i + 1} of ${items.length}</span><p class="q">${esc(it.q)}</p><div class="opts">${it.o.map(o => `<button>${esc(o)}</button>`).join('')}</div><div class="fb" aria-live="polite"></div>`);
      $$('.opts button').forEach(b => b.onclick = () => {
        $$('.opts button').forEach(x => x.disabled = true); const good = b.textContent === it.a; b.classList.add(good ? 'ok' : 'no'); record(cat, good);
        if (good) { ok++; addPts(5); $('.fb').className = 'fb good'; $('.fb').textContent = 'Correct! +5 ⭐'; }
        else { $$('.opts button').forEach(x => { if (x.textContent === it.a) x.classList.add('ok'); }); addErr(mk(it.t, it.p || it.q, it.a, { ask: it.ask, z: it.z, cat })); $('.fb').className = 'fb bad'; $('.fb').textContent = 'Not this time — a seed 🌰 was planted in your field. Answer: ' + it.a; }
        $('#mcont').insertAdjacentHTML('beforeend', '<button class="btn" id="nx">' + (i + 1 < items.length ? 'Next →' : 'See result') + '</button>'); $('#nx').focus(); $('#nx').onclick = () => { i++; step(); };
      });
    }; step();
  }

  /* ======================================================================
     WRITING ORCHARD — free writing, checked by js/writing-checker.js
     ====================================================================== */
  let wDraft = '';
  function orchard() {
    openM(`<h2 id="mt">🍎 Writing Orchard</h2><p class="intro">Write freely in English. The checker finds spelling, grammar, missing words, word order and punctuation. Each sentence with a mistake becomes a seed to fix later in the greenhouse.</p>
      <label for="wt" class="sr">Your text</label><textarea id="wt" autofocus spellcheck="false" placeholder="Example: yesterday i go to the park with my freind. She dont like rain">${esc(wDraft)}</textarea>
      <div class="wtools"><button class="btn" id="wb">✔ Check my text</button><button class="btn alt sm" id="wclear">Clear</button><span class="count" id="wcount"></span></div><div id="wr" aria-live="polite"></div>`, () => ok3 && W3.fly('home'));
    const ta = $('#wt'), cnt = () => { const n = (ta.value.match(/[A-Za-z’']+/g) || []).length; $('#wcount').textContent = n + ' word' + (n === 1 ? '' : 's'); wDraft = ta.value; };
    ta.oninput = cnt; cnt(); $('#wclear').onclick = () => { ta.value = ''; cnt(); $('#wr').innerHTML = ''; ta.focus(); };
    $('#wb').onclick = () => runCheck(ta.value);
  }
  function runCheck(txt) {
    if (!txt.trim()) { toast('✏️ Write a sentence first.'); return; }
    const r = WR.check(txt), u = U();
    const ignored = new Set();
    // plant one seed per sentence with real mistakes; don't plant the same sentence twice
    let planted = 0, good = 0, newSent = 0;
    const seeds = r.sentences.map(S => {
      const real = S.issues.filter(x => !x.unsure);
      const already = u.errors.find(e => e.z === 'orchard' && !e.fixed && same(e.prompt, S.text)) || (u._checked || []).includes(WR.canon(S.text));
      if (!already) { newSent++; u._checked = (u._checked || []).concat(WR.canon(S.text)).slice(-200); }
      if (!real.length) { if (!already) { good++; record('writing', true); } return null; }
      if (already) return u.errors.find(e => e.z === 'orchard' && !e.fixed && same(e.prompt, S.text)) || null;
      const e = mk(ISSUE_CAT[real[0].cat] === 'Grammar' ? real[0].title : ISSUE_CAT[real[0].cat], S.text, S.corrected, { z: 'orchard', cat: 'writing', ask: 'Rewrite the sentence correctly', notes: real.map(x => x.title) });
      u.errors.push(e); record('writing', false); planted++; return e;
    });
    if (good) u.pts += 3 * good; save(); paint(); if (r.sentences.length >= 3) markDaily('writing');
    renderCheck(txt, r, ignored, seeds);
    const msg = planted ? '🌰 ' + planted + ' seed' + (planted > 1 ? 's' : '') + ' planted in the orchard' + (good ? ' · +' + 3 * good + ' ⭐ for correct sentences' : '') : good ? '🌟 No mistakes found! +' + 3 * good + ' ⭐' : newSent ? '' : 'You already checked these sentences.';
    if (msg) toast(msg);
  }
  function renderCheck(txt, r, ignored, seeds) {
    const all = r.issues.map((x, i) => Object.assign({ i }, x)).filter(x => !ignored.has(x.i));
    // highlighted text
    let h = '', pos = 0;
    all.forEach(x => {
      if (x.s < pos) return; h += esc(txt.slice(pos, x.s));
      if (x.s === x.e) h += `<span class="ins c-${x.cat}" tabindex="0" data-i="${x.i}" title="${esc(x.title)}: ${esc(x.to.trim())}" aria-label="Missing: ${esc(x.to.trim())}">+</span>`;
      else h += `<mark class="iss c-${x.cat}${x.unsure ? ' unsure' : ''}" tabindex="0" data-i="${x.i}" title="${esc(x.title)}">${esc(txt.slice(x.s, x.e))}</mark>`;
      pos = x.e;
    });
    h += esc(txt.slice(pos));
    const counts = {}; all.forEach(x => counts[x.cat] = (counts[x.cat] || 0) + 1);
    const real = all.filter(x => !x.unsure);
    const corrected = applyKept(txt, r.issues, ignored);
    const cards = all.map(x => `<div class="pl icard c-${x.cat}" id="ic${x.i}"><div class="b"><span class="pill">${esc(ISSUE_CAT[x.cat])}</span><b>${esc(x.title)}</b>
      <div class="fix">${x.unsure ? `<b>${esc(x.from)}</b>` : x.s === x.e ? `<span>…</span> <ins>${esc(x.to.trim())}</ins> <small>(missing)</small>` : `<del>${esc(x.from)}</del> → <ins>${esc(x.to.trim() || '(remove)')}</ins>`}</div>
      <div>${esc(x.msg)}</div>${x.alts && x.alts.length && !x.unsure ? `<small>Also possible: ${x.alts.map(esc).join(', ')}</small>` : ''}
      <div class="row">${x.unsure ? '' : `<button class="btn sm" data-use="${x.i}">✓ Use this</button>`}<button class="btn alt sm" data-ign="${x.i}">It’s correct — ignore</button></div></div></div>`).join('');
    $('#wr').innerHTML = (all.length ? `<div class="wlegend">${Object.keys(ISSUE_CAT).filter(k => counts[k]).map(k => `<span class="c-${k}">${ISSUE_CAT[k]} · ${counts[k]}</span>`).join('')}</div>` : '') +
      `<div class="wtext">${h}</div>` +
      (real.length ? `<div class="corr"><b>✨ Corrected version</b><p>${esc(corrected)}</p><button class="btn sun sm" id="wcopy">Put this in my text</button></div>` : `<p class="fb good">🌟 Great writing — I found no mistakes.${all.length ? ' (Check the dotted words.)' : ''}</p>`) +
      (all.length ? `<h3 style="margin:16px 0 4px">What to fix (${all.length})</h3>` + cards : '');
    const ta = $('#wt');
    $$('#wr [data-i]').forEach(m => { const go = () => { $$('#wr .on').forEach(x => x.classList.remove('on')); m.classList.add('on'); const c = $('#ic' + m.dataset.i); if (c) { c.classList.add('on'); c.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } }; m.onclick = go; m.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }; });
    $$('#wr [data-use]').forEach(b => b.onclick = () => { const x = r.issues[+b.dataset.use]; const keep = r.issues.map((_, i) => i).filter(i => i !== +b.dataset.use); keep.forEach(i => ignored.add(i)); ta.value = applyKept(txt, r.issues, ignored); keep.forEach(i => ignored.delete(i)); wDraft = ta.value; ta.dispatchEvent(new Event('input')); toast('✓ Fixed “' + (x.from || '…') + '” → “' + x.to.trim() + '”. Check again when you are ready.'); b.closest('.icard').style.opacity = .45; b.disabled = true; });
    $$('#wr [data-ign]').forEach(b => b.onclick = () => { ignored.add(+b.dataset.ign); unplantIfClean(r, ignored, seeds); renderCheck(txt, r, ignored, seeds); });
    const cp = $('#wcopy'); if (cp) cp.onclick = () => { ta.value = corrected; wDraft = corrected; ta.dispatchEvent(new Event('input')); ta.focus(); toast('✨ Corrected text copied into your text box.'); };
  }
  function applyKept(txt, issues, ignored) {
    let res = txt; issues.map((x, i) => Object.assign({ i }, x)).filter(x => !ignored.has(x.i) && !x.unsure).sort((a, b) => b.s - a.s || ((a.s === a.e) - (b.s === b.e))).forEach(x => { res = res.slice(0, x.s) + x.to + res.slice(x.e); });
    return res.replace(/ {2,}/g, ' ').replace(/ ([,.!?;:])/g, '$1');
  }
  // "It's correct — ignore": if a sentence has no mistakes left, remove its seed and count it as correct
  function unplantIfClean(r, ignored, seeds) {
    const u = U();
    r.sentences.forEach((S, si) => {
      const e = seeds[si]; if (!e || e.fixed) return;
      const left = r.issues.map((x, i) => ({ x, i })).filter(o => !ignored.has(o.i) && !o.x.unsure && o.x.s >= S.s && o.x.s <= S.e);
      if (!left.length) { u.errors = u.errors.filter(z => z !== e); u.stats.writing.c++; seeds[si] = null; save(); paint(); toast('👍 OK — that sentence counts as correct.'); }
      else { e.correct = applyKept(r.sentences[si].text, r.issues.map(x => Object.assign({}, x, { s: x.s - S.s, e: x.e - S.s })), new Set([...ignored].concat(r.issues.map((x, i) => (x.s < S.s || x.s > S.e) ? i : -1).filter(i => i >= 0)))).trim(); save(); }
    });
  }

  /* ======================================================================
     LISTENING COOP — pick what you hear · dictation · questions
     ====================================================================== */
  function playerHTML() {
    return `<div class="player"><button class="playbtn" id="lp" aria-label="Play the recording">▶</button><div class="eq" id="leq" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
      <div class="pinfo"><b id="lstate">Press ▶ to listen</b><small id="lsrc"></small></div>
      <button class="btn alt sm" id="lslow" title="Play slowly">🐢 Slow</button><button class="btn alt sm" id="lstop" title="Stop">⏹ Stop</button></div>`;
  }
  function wirePlayer(it, onPlayed) {
    let plays = 0; const st = $('#lstate'), eq = $('#leq'), pb = $('#lp');
    const srcName = () => AU.last === 'voice' ? 'Browser voice' : AU.last === 'file' ? 'Recorded audio' : '';
    const run = slow => {
      st.textContent = 'Loading…'; pb.classList.add('on'); eq.classList.add('on');
      AU.play(it, { slow, onstart: () => { st.textContent = slow ? 'Playing slowly…' : 'Playing…'; } })
        .then(r => { if (r === 'stopped') { st.textContent = 'Stopped'; } else { plays++; st.textContent = 'Played ' + plays + ' time' + (plays > 1 ? 's' : '') + ' · press ▶ to replay'; if (onPlayed) onPlayed(plays); } $('#lsrc').textContent = srcName(); })
        .catch(() => { st.textContent = '🔇 Sound could not play on this device.'; $('#lsrc').innerHTML = '<button class="btn ghost sm" id="lshow">Show the text instead</button>'; $('#lshow').onclick = () => { const t = $('#ltrans'); if (t) { t.hidden = false; } else $('.player').insertAdjacentHTML('afterend', `<div class="transcript" id="ltrans">${esc(it.say.replace(/\b([AB]): /g, '\n$1: ').trim())}</div>`); }; })
        .finally(() => { pb.classList.remove('on'); eq.classList.remove('on'); });
    };
    pb.onclick = () => run(false); $('#lslow').onclick = () => run(true); $('#lstop').onclick = () => AU.stop();
  }
  function wordDiff(ans, exp) {
    const A = WR.canon(ans).split(' ').filter(Boolean), E = WR.canon(exp).split(' ').filter(Boolean);
    const n = A.length, m = E.length, L = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = A[i] === E[j] ? 1 + L[i + 1][j + 1] : Math.max(L[i + 1][j], L[i][j + 1]);
    const out = []; let i = 0, j = 0;
    while (i < n || j < m) {
      if (i < n && j < m && A[i] === E[j]) { out.push(`<span class="w-ok">${esc(A[i])}</span>`); i++; j++; }
      else if (j < m && (i >= n || L[i][j + 1] >= L[i + 1][j])) { out.push(`<span class="w-miss" title="missing">${esc(E[j])}</span>`); j++; }
      else { out.push(`<span class="w-bad" title="not in the recording">${esc(A[i])}</span>`); i++; }
    }
    return { html: out.join(' '), right: L[0][0], total: m };
  }
  function coop() {
    const P = shuffle(C.LISTENING.filter(x => x.type === 'pick')).slice(0, 2), Dd = shuffle(C.LISTENING.filter(x => x.type === 'dictation')).slice(0, 2), Q = shuffle(C.LISTENING.filter(x => x.type === 'question')).slice(0, 2);
    const items = [P[0], Dd[0], Q[0], P[1], Dd[1], Q[1]].filter(Boolean);
    let i = 0, ok = 0;
    const title = '🐔 Listening Coop';
    const step = () => {
      AU.stop();
      if (i >= items.length) { markDaily('listening');
        openM(`<h2 id="mt">${title}</h2><div class="result"><div class="big">${ok} / ${items.length}</div><p class="fb">${ok === items.length ? 'Wonderful ears! 🌟' : 'Each listening mistake is an egg 🥚 in the coop nest. Fix it in the greenhouse and it hatches into a chick 🐥!'}</p><button class="btn" id="again" autofocus>Listen again</button></div>`, () => ok3 && W3.fly('home'));
        $('#again').onclick = coop; return;
      }
      const it = items[i];
      const head = `<h2 id="mt">${title}</h2><span class="step">Exercise ${i + 1} of ${items.length}</span>
        <div class="row" style="justify-content:flex-end;margin-top:-28px"><label for="lsnd" class="sr">Sound</label><select id="lsnd" class="sel"><option value="auto">🔈 Sound: automatic</option><option value="file">🎙 Recorded audio</option><option value="voice">🗣 Browser voice</option></select></div>`;
      let body = '';
      if (it.type === 'pick') body = `<p class="q">${it.word ? 'Which word do you hear?' : 'Which sentence do you hear?'}</p>${playerHTML()}<div class="opts">${shuffle(it.options).map(o => `<button>${esc(o)}</button>`).join('')}</div>`;
      else if (it.type === 'dictation') body = `<p class="q">Listen and type exactly what you hear.</p>${playerHTML()}<div class="row"><input id="ldict" autocomplete="off" spellcheck="false" placeholder="Type the sentence here"><button class="btn" id="lcheck">Check</button></div>`;
      else body = `<p class="q">Listen to the ${/^A:/.test(it.say) ? 'conversation' : 'message'}, then answer.</p>${playerHTML()}<p class="q" style="font-size:19px">❓ ${esc(it.q)}</p><div class="opts">${it.options.map(o => `<button>${esc(o)}</button>`).join('')}</div>`;
      openM(head + body + `<div class="fb" aria-live="polite"></div>`, () => ok3 && W3.fly('home'));
      const sel = $('#lsnd'); sel.value = AU.pref; sel.onchange = () => { AU.setPref(sel.value); toast(sel.value === 'auto' ? 'Using the best sound available.' : sel.value === 'file' ? 'Using the recorded audio.' : 'Using your browser’s English voice.'); };
      wirePlayer(it);
      const fb = $('.fb');
      const finish = (good, answerText) => {
        record('listening', good);
        if (good) { ok++; addPts(5); fb.className = 'fb good'; fb.innerHTML = 'Correct! +5 ⭐'; }
        else {
          const e = mk('Listening', it.type === 'dictation' ? '🔊 Type what you hear' : it.type === 'pick' ? (it.word ? '🔊 Which word did you hear?' : '🔊 Which sentence did you hear?') : '🔊 ' + it.q, it.type === 'question' ? it.answer : it.say,
            { z: 'coop', cat: 'listening', audio: it.id, ask: it.type === 'dictation' ? 'Listen and type the sentence' : 'Listen and choose', opts: it.type === 'dictation' ? undefined : (it.type === 'question' ? it.options : it.options) });
          addErr(e); fb.className = 'fb bad'; fb.innerHTML = 'Not this time — an egg 🥚 was laid in the coop nest.' + (answerText ? '' : '');
        }
        $('#mcont').insertAdjacentHTML('beforeend', `<div class="transcript">📝 ${it.type === 'question' ? 'Recording: ' : 'You heard: '}${esc(it.say).replace(/\b([AB]): /g, '<br><b>$1:</b> ')}</div><div class="row"><button class="btn" id="nx">${i + 1 < items.length ? 'Next →' : 'See result'}</button></div>`);
        $('#nx').focus(); $('#nx').onclick = () => { i++; step(); };
      };
      if (it.type === 'dictation') {
        const inp = $('#ldict'), chk = () => {
          if (!inp.value.trim()) { inp.focus(); return; }
          inp.disabled = true; $('#lcheck').disabled = true;
          const good = same(inp.value, it.say); const d = wordDiff(inp.value, it.say);
          if (!good) fb.insertAdjacentHTML('beforebegin', `<div class="diff">${d.html}</div><small>${d.right} of ${d.total} words right · <span class="w-ok">green</span> = right · <span class="w-miss">blue</span> = missing · <span class="w-bad">crossed out</span> = not in the recording</small>`);
          finish(good);
        };
        $('#lcheck').onclick = chk; inp.onkeydown = e => { if (e.key === 'Enter') chk(); };
      } else {
        const right = it.type === 'question' ? it.answer : it.say;
        $$('.opts button').forEach(b => b.onclick = () => {
          $$('.opts button').forEach(x => x.disabled = true); const good = same(b.textContent, right); b.classList.add(good ? 'ok' : 'no');
          if (!good) $$('.opts button').forEach(x => { if (same(x.textContent, right)) x.classList.add('ok'); });
          finish(good);
        });
      }
    };
    step();
  }

  /* ======================================================================
     STORY COTTAGE — reading
     ====================================================================== */
  function cottage() {
    const done = U().readDone || [];
    openM(`<h2 id="mt">📖 Story Cottage</h2><p class="intro">Choose a story, read it carefully, then answer the questions. Each wrong answer plants a sunflower seed by the cottage.</p>
      <div class="stories">${C.READING.map(s => `<button class="story${done.includes(s.id) ? ' done' : ''}" data-s="${s.id}"><b>${esc(s.title)}</b>${s.text.split(' ').length} words · ${s.qs.length} questions${done.includes(s.id) ? ' · ✅ read' : ''}</button>`).join('')}</div>`, () => ok3 && W3.fly('home'));
    $$('[data-s]').forEach(b => b.onclick = () => story(C.READING.find(s => s.id === b.dataset.s)));
  }
  function story(s) {
    let i = 0, ok = 0;
    const text = `<div class="ptext">${esc(s.text)}</div>`;
    const step = () => {
      if (i >= s.qs.length) {
        const u = U(); u.readDone = [...new Set((u.readDone || []).concat(s.id))]; save(); markDaily('reading');
        openM(`<h2 id="mt">📖 ${esc(s.title)}</h2><div class="result"><div class="big">${ok} / ${s.qs.length}</div><p class="fb">${ok === s.qs.length ? 'Excellent reading! 🌻' : 'Sunflower seeds 🌻 were planted by the cottage. Fix them in the greenhouse.'}</p><div class="row" style="justify-content:center"><button class="btn" id="more" autofocus>Another story</button></div></div>`, () => ok3 && W3.fly('home'));
        $('#more').onclick = cottage; return;
      }
      const [q, opts, a] = s.qs[i];
      openM(`<h2 id="mt">📖 ${esc(s.title)}</h2>${AU.hasVoice() ? '<div class="row" style="justify-content:flex-end;margin-top:-30px"><button class="btn alt sm" id="rlisten">🔊 Read it to me</button></div>' : ''}${text}<span class="step" style="margin-top:12px">Question ${i + 1} of ${s.qs.length}</span><p class="q">${esc(q)}</p><div class="opts">${opts.map(o => `<button>${esc(o)}</button>`).join('')}</div><div class="fb" aria-live="polite"></div>`, () => ok3 && W3.fly('home'));
      const rl = $('#rlisten'); if (rl) rl.onclick = () => AU.play({ say: s.text }).catch(() => toast('🔇 Sound is not available on this device.'));
      $$('.opts button').forEach(b => b.onclick = () => {
        $$('.opts button').forEach(x => x.disabled = true); const good = b.textContent === a; b.classList.add(good ? 'ok' : 'no'); record('reading', good);
        if (good) { ok++; addPts(5); $('.fb').className = 'fb good'; $('.fb').textContent = 'Correct! +5 ⭐'; }
        else { $$('.opts button').forEach(x => { if (x.textContent === a) x.classList.add('ok'); }); addErr(mk('Reading', s.title + ' — ' + q, a, { z: 'cottage', cat: 'reading', opts, ask: 'Choose the right answer' })); $('.fb').className = 'fb bad'; $('.fb').textContent = 'Not quite — a sunflower seed 🌻 was planted. Look again at the story.'; }
        $('#mcont').insertAdjacentHTML('beforeend', '<button class="btn" id="nx">' + (i + 1 < s.qs.length ? 'Next →' : 'See result') + '</button>'); $('#nx').focus(); $('#nx').onclick = () => { i++; step(); };
      });
    };
    step();
  }

  /* ======================================================================
     TEACHER DASHBOARD — progress rings from real student data
     mastery % = (answers right first time + mistakes corrected later) / all answers
     ====================================================================== */
  function skill(users, cat) {
    let a = 0, c = 0, fixed = 0, open = 0;
    users.forEach(u => {
      const keys = cat === 'overall' ? CATS.map(x => x.k) : [cat];
      keys.forEach(k => { a += u.stats[k].a; c += u.stats[k].c; });
      u.errors.forEach(e => { if (cat === 'overall' || e.cat === cat) { if (e.fixed) fixed++; else open++; } });
    });
    const right = Math.min(a, c + fixed);
    return { a, c, fixed, open, pct: a ? Math.round(right / a * 100) : null, first: a ? Math.round(c / a * 100) : null };
  }
  function ringSVG(pct, color, size, stroke, label) {
    const r = (100 - stroke) / 2, L = 2 * Math.PI * r, off = pct == null ? L : L * (1 - pct / 100);
    return `<svg viewBox="0 0 100 100" ${size ? `width="${size}" height="${size}"` : ''} role="img" aria-label="${esc(label)}"><circle class="track" cx="50" cy="50" r="${r}" fill="none" stroke-width="${stroke}" stroke="#e8efdc"/>
      <circle class="arc" cx="50" cy="50" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${L.toFixed(2)}" stroke-dashoffset="${L.toFixed(2)}" data-off="${off.toFixed(2)}" transform="rotate(-90 50 50)"/>
      ${size ? '' : pct == null ? '<text class="none" x="50" y="55" text-anchor="middle">No data</text>' : `<text class="pct" x="50" y="59" text-anchor="middle">${pct}%</text>`}</svg>`;
  }
  function paintT() {
    const all = Object.entries(D.users); const sel = $('#tsel'); const cur = sel.value || '*';
    sel.innerHTML = `<option value="*">👩‍🌾 Whole class (${all.length})</option>` + all.map(([n]) => `<option value="${esc(n)}">${esc(n)}${D.users[n].demo ? ' (demo)' : ''}</option>`).join('');
    sel.value = D.users[cur] ? cur : '*'; sel.onchange = paintT;
    const who = sel.value === '*' ? all.map(x => x[1]) : [D.users[sel.value]];
    const list = [{ k: 'overall', n: 'Overall', e: '🌳' }].concat(CATS);
    $('#trings').innerHTML = list.map(c => {
      const s = skill(who, c.k); const txt = s.pct == null ? 'No answers yet' : `${Math.min(s.a, s.c + s.fixed)} of ${s.a} answers right · ${s.fixed} fixed later`;
      return `<div class="ring${c.k === 'overall' ? ' main' : ''}" style="--c:${CAT_COLOR[c.k]}" tabindex="0" data-tip="${esc(c.n + ': ' + (s.pct == null ? 'no answers yet' : s.pct + '% mastered · ' + s.first + '% right first time · ' + s.open + ' mistake' + (s.open === 1 ? '' : 's') + ' still open'))}">
        ${ringSVG(s.pct, CAT_COLOR[c.k], 0, 12, c.n + ' ' + (s.pct == null ? 'no data' : s.pct + ' percent'))}<h3>${c.e} ${c.n}</h3><p>${txt}</p></div>`;
    }).join('');
    requestAnimationFrame(() => requestAnimationFrame(() => $$('#trings .arc, #tstud .arc').forEach(a => a.style.strokeDashoffset = a.dataset.off)));
    // open mistakes by topic
    const cnt = {}; who.forEach(u => u.errors.forEach(e => { if (!e.fixed) cnt[e.type] = (cnt[e.type] || 0) + 1; }));
    const rows = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 8), mx = rows.length ? rows[0][1] : 1;
    $('#tclass').innerHTML = rows.length ? rows.map(r => `<div class="tbar"><span class="l">${esc(r[0])}</span><div class="bar"><i style="width:${r[1] / mx * 100}%"></i></div><b>${r[1]}</b></div>`).join('') + `<p>Most frequent open mistake: <b>${esc(rows[0][0])}</b>. Consider re-explaining it. 💡</p>` : '<p>No open mistakes. 🌸</p>';
    // students table
    $('#tstud').innerHTML = '<table><tr><th>Student</th><th>Overall</th>' + CATS.map(c => `<th title="${c.n}">${c.e}</th>`).join('') + '<th>Lvl</th><th>⭐</th><th title="open / fixed">🌱 / 🌸</th><th title="Fez story missions completed · story XP">🏙</th><th title="daily streak">🔥</th><th></th></tr>' +
      all.map(([n, u]) => { const o = skill([u], 'overall'); return `<tr><td><b>${esc(n)}</b>${u.demo ? ' <small>(demo)</small>' : ''}</td><td><span class="mini">${ringSVG(o.pct, CAT_COLOR.overall, 34, 16, 'overall')}${o.pct == null ? '—' : o.pct + '%'}</span></td>` +
        CATS.map(c => { const s = skill([u], c.k); return `<td><span class="sk${s.pct == null ? ' na' : ''}" style="--c:${CAT_COLOR[c.k]}" title="${c.n}">${s.pct == null ? '—' : s.pct + '%'}</span></td>`; }).join('') +
        `<td>${lvl(u.pts)}</td><td>${u.pts}</td><td title="still open / corrected">${u.errors.filter(e => !e.fixed).length} / ${u.errors.filter(e => e.fixed).length}</td><td title="story missions · XP">${u.city ? u.city.missions + ' · ' + u.city.xp : '—'}</td><td>${u.streak || 0}</td><td><button class="btn alt sm" data-s="${esc(n)}">View</button></td></tr>`; }).join('') + '</table>';
    $$('[data-s]').forEach(b => b.onclick = () => {
      const u = D.users[b.dataset.s];
      openM(`<h2 id="mt">${esc(b.dataset.s)}’s journey</h2><p class="intro">${u.errors.filter(e => e.fixed).length} corrected 🌸 · ${u.errors.filter(e => !e.fixed).length} still growing 🌱</p>` + (u.errors.length ? u.errors.slice().reverse().map(e => `<div class="pl"><span class="em">${e.fixed ? '🌸' : '🌱'}</span><div class="b"><small>${CATS.find(c => c.k === e.cat).e} ${esc(e.type)}</small><div>${esc(e.prompt)}</div><small>Correct: ${esc(e.correct)}</small></div></div>`).join('') : '<p>No mistakes recorded yet.</p>'));
    });
    // hover tooltips on rings
    const tip = $('#tip');
    $$('#trings .ring').forEach(r => {
      const show = (x, y) => { tip.textContent = r.dataset.tip; tip.hidden = false; tip.style.left = Math.min(x + 14, innerWidth - 270) + 'px'; tip.style.top = (y + 14) + 'px'; };
      r.onmousemove = e => show(e.clientX, e.clientY); r.onmouseleave = r.onblur = () => tip.hidden = true;
      r.onfocus = () => { const b = r.getBoundingClientRect(); show(b.left, b.bottom - 10); };
    });
  }

  // for automated tests / debugging in the browser console
  window.MF = { get data() { return D; }, openZone, runCheck, paintT, skill: (n, c) => skill([D.users[n]], c), vocabRound, dailyPanel, markDaily };
  /* arriving from the hub: log in automatically */
  { const qp = new URLSearchParams(location.search), ses = window.Profile && Profile.session();
    if (qp.get('teacher') && ses && ses.role === 'teacher') enterAs(ses.name, 'teacher');
    else if (ses && ses.role === 'student') enterAs(ses.name, 'student'); }
})();

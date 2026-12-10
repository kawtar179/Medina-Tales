/* ==========================================================================
   Medina Tales: Fez — "A Week in Fez": Tuesday (School) and Wednesday (Café Yassine)
   Uses the dialogue system from game.js (window.FEZ_UI) and the data in week-data.js.
   ========================================================================== */
(function () {
  'use strict';
  const F = window.FEZ, W = window.World, SND = window.Sound, WR = window.MFWriting, O = window.Order;
  const SC = F.SCHOOL, CF = F.CAFE, C = F.CHARACTERS;
  const U = () => window.FEZ_UI;
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const line = id => ({ who: F.LINES[id][0], text: F.LINES[id][1], clips: [id], id });
  const WK = window.WEEK = {};

  /* ---------------- saved week progress + the bracelet mystery ---------------- */
  const KEY = 'fez-week';
  const store = { get() { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } }, set(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} } };
  WK.progress = () => { const d = store.get(); d.done = d.done || {}; d.clues = d.clues || []; return d; };
  WK.markDone = day => { const d = WK.progress(); d.done[day] = true; store.set(d); };
  function addClue(id) { const d = WK.progress(); if (!d.clues.includes(id)) { d.clues.push(id); store.set(d); } U().toast('🔎 New clue for the bracelet mystery!'); paintClues(); }
  function paintClues() { const b = $('#clueBtn'); if (b) { const n = WK.progress().clues.length; b.hidden = !n; $('#clueN').textContent = n; } }
  WK.cluesPanel = () => { const d = WK.progress(); U().panel(`<h2>🔎 The missing bracelet</h2><p class="note">Mama’s gold bracelet (a wedding gift from Jedda) disappeared on Monday night. Collect clues during the week.</p>
    <ul class="basket">${d.clues.map(c => `<li><span>🔎 ${esc(F.WEEK.clues[c])}</span></li>`).join('') || '<li>No clues yet.</li>'}</ul>
    <p class="note">More clues are waiting at Dar Chouafa (Thursday) and the hammam (Friday)…</p>`); };

  /* ---------------- per-day state ---------------- */
  const T = WK.T = { day: null, phase: '', done: {}, score: {}, jar: 0, intro: false, seenCafe: false };
  const S = () => U().S;

  /* =====================================================================
     START A DAY
     ===================================================================== */
  WK.ext = {};
  WK.start = async function (day) {
    const s = S(); s.day = day; T.day = day; T.done = {}; T.score = {};
    $('#hud').hidden = false; paintClues();
    if (WK.ext[day]) { ['school', 'cafe', 'chouafa', 'hammam'].forEach(k => W.setOpen(k, false)); return WK.ext[day].start(); }
    if (day === 'tue') { W.setOpen('school', true); W.setOpen('cafe', false); await tuesday(); }
    if (day === 'wed') { W.setOpen('school', false); W.setOpen('cafe', true); await wednesday(); }
  };
  WK.active = () => !!T.day && T.day !== 'mon';
  const X = () => WK.ext[T.day];
  const SCHOOL_KIDS = ['brahim', 'yassine', 'salma', 'anas'], CAFE_PEOPLE = ['larbi', 'thami', 'allal', 'jilali', 'moha', 'kamal'];
  WK.people = () => X() ? X().people() : T.day === 'tue' ? SCHOOL_KIDS : T.day === 'wed' ? CAFE_PEOPLE.concat(['yassine']) : [];

  /* which characters show a "!" */
  WK.needs = function (id) {
    if (!WK.active()) return undefined;
    if (X()) return X().needs(id);
    if (T.day === 'tue') {
      if (T.phase !== 'tasks') return id === 'mama' ? false : undefined;
      return { brahim: !T.done.dict, yassine: !T.done.homework, salma: !T.done.quiz, anas: !T.done.anas }[id] || false;
    }
    if (T.day === 'wed') {
      if (!T.intro) return id === 'larbi' || id === 'yassine';
      if (T.phase === 'end') return false;
      return { larbi: !T.done.orders || !T.done.change, thami: !T.done.ronda, allal: !T.done.letter, jilali: !T.done.football, moha: !T.done.proverbs }[id] || false;
    }
  };

  /* clicks on people */
  WK.onNpc = function (id) {
    if (!WK.active()) return false;
    const u = U(); if (u.inDlg()) return true;
    if (X()) return X().onNpc(id);
    if (T.day === 'tue') {
      if (id === 'mama') { talk('mama', 'm_t_go'); return true; }
      if (T.phase === 'walk' && SCHOOL_KIDS.includes(id)) { arriveSchool(); return true; }
      if (T.phase !== 'tasks') return SCHOOL_KIDS.includes(id) || ['hamid', 'zineb', 'driss', 'hamza', 'emma', 'abdellah'].includes(id) ? (busy(id), true) : false;
      if (id === 'brahim') { if (!T.done.dict) dictation(); else talk('brahim', 'br_later'); return true; }
      if (id === 'yassine') { if (!T.done.homework) homework(); else talk('yassine', 'y_later'); return true; }
      if (id === 'salma') { if (!T.done.quiz) quiz(); else talk('salma', 's_later'); return true; }
      if (id === 'anas') { if (!T.done.anas) anas(); else talk('anas', 'an_later'); return true; }
      busy(id); return true;
    }
    if (T.day === 'wed') {
      if (!T.intro && (id === 'larbi' || id === 'yassine')) { cafeIntro(); return true; }
      if (!T.intro && CAFE_PEOPLE.includes(id)) { talk(id, id === 'moha' ? 'mo_later' : id === 'kamal' ? 'ka_later' : 'th_later'); return true; }
      if (T.phase === 'end') { busy(id); return true; }
      if (id === 'larbi') { if (!T.done.orders) orders(); else if (!T.done.change) change(); else talk('larbi', 'l_later'); return true; }
      if (id === 'yassine') { talk('yassine', 'y_later'); return true; }
      if (id === 'thami') { if (!T.done.ronda) ronda(); else talk('thami', 'th_later'); return true; }
      if (id === 'allal') { if (!T.done.letter) letter(); else talk('allal', 'al_later'); return true; }
      if (id === 'jilali') { if (!T.done.football) football(); else talk('jilali', 'ji_later'); return true; }
      if (id === 'moha') { if (!T.done.proverbs) proverbs(); else talk('moha', 'mo_later'); return true; }
      if (id === 'kamal') { talk('kamal', 'ka_later'); return true; }
      busy(id); return true;
    }
    return false;
  };
  async function talk(id, lid) { const u = U(); u.openDlg(id); await u.say(lid); u.closeDlg(); }
  async function busy(id) { const u = U(); u.openDlg(id); await u.say({ who: id, text: T.day === 'tue' ? 'Shouldn’t you be at school? Yallah!' : 'Go and help Ba Larbi at the café, my child!', clips: [] }); u.closeDlg(); }

  WK.onZone = function (z) {
    if (!WK.active()) return false;
    if (X()) { X().onZone && X().onZone(z); return true; }
    if (T.day === 'tue' && T.phase === 'walk' && (z === 'schoolgate' || z === 'school')) arriveSchool();
    if (T.day === 'wed' && !T.seenCafe && (z === 'cafe' || z === 'cafedoor')) { T.seenCafe = true; if (!T.intro) cafeIntro(); }
    return true;
  };
  WK.onNotice = () => { if (T.day === 'tue' && T.phase === 'tasks') { if (!T.done.notice) notice(); else U().toast('You already read the notice: Chefchaouen, Saturday, 120 dh.'); } };

  /* the 📜 button: today’s tasks */
  WK.questsPanel = function () {
    if (X()) return X().questsPanel();
    const ok = k => T.done[k] ? '✅' : '⏳';
    if (T.day === 'tue') U().panel(`<h2>📜 Today at school</h2><ul class="basket">
      <li><span>✍️ Write a late note for Ustad Brahim</span><span>${ok('note')}</span></li>
      <li><span>🎧 Dictation on the wooden board — Ustad Brahim</span><span>${ok('dict')}</span></li>
      <li><span>🔴 Find the mistakes in Yassine’s homework</span><span>${ok('homework')}</span></li>
      <li><span>⚡ Quiz battle against Salma</span><span>${ok('quiz')}</span></li>
      <li><span>🧩 Help Anas put his sentences in order</span><span>${ok('anas')}</span></li>
      <li><span>📖 Read the trip notice (the board near the door)</span><span>${ok('notice')}</span></li></ul>`);
    if (T.day === 'wed') U().panel(`<h2>📜 Jobs at Café Yassine</h2><p class="note">Trip jar: <b>${S().wallet} / ${CF.goal} dh</b></p><ul class="basket">
      <li><span>🍵 Take the orders — Ba Larbi</span><span>up to ${CF.orders.length * CF.orderPay} dh · ${ok('orders')}</span></li>
      <li><span>🔢 Give the change — Ba Larbi (after the orders)</span><span>up to ${CF.changePay} dh · ${ok('change')}</span></li>
      <li><span>📺 Tell Ba Jilali what happens in the match</span><span>up to ${CF.footballPay} dh · ${ok('football')}</span></li>
      <li><span>🃏 Play ronda with Hajj Thami (in English!)</span><span>up to ${CF.rondaPay} dh · ${ok('ronda')}</span></li>
      <li><span>✉️ Write Ba Allal’s letter to his son in Canada</span><span>up to ${CF.letterPay} dh · ${ok('letter')}</span></li>
      <li><span>💬 Match Si Moha’s proverbs (terrace)</span><span>up to ${CF.proverbPay} dh · ${ok('proverbs')}</span></li></ul>`);
  };

  /* =====================================================================
     TUESDAY — SCHOOL
     ===================================================================== */
  async function tuesday() {
    const u = U(), s = S(); s.step = 'school'; s.wallet = 0; u.paintHUD();
    u.objective('Wake up — you are late!');
    await u.cine(true);
    W.place('you', -34.1, 3.6, Math.PI / 2); W.actor('you').sitting = true; W.actor('mama').act('stir', 4);
    W.setDawn(.85); W.shot([-14, 22, 22], [-26, 2, -2], .01); await sleep(80);
    W.clearShot([-29, 3, 4.5], [-33.5, 1, 2.6], 2.2); u.showTitle('Tuesday', 'a day at school'); await sleep(2400);
    u.openDlg('mama'); await u.say('m_t_late', { react: '⏰' });
    W.actor('you').sitting = false; W.act('you', 'yawn', 1.6); await W.npcWalk('you', [[-31.8, 2.6], [-30.4, -1.8]], 3); W.face('mama'); W.dialogShot('mama');
    await u.say('m_t_bracelet', { react: '💍' });
    const opts = ['No, Mama! I promise I didn’t take it.', 'Maybe Bechir took it? He sleeps on your cushions!', 'Bracelet? What bracelet?'];
    const k = await u.choose(opts, 'What do you say?'); await u.youSay(opts[k]);
    if (k === 1) { u.react('mama', '🤨'); u.toast('🔎 Interesting idea… keep your eyes open this week.'); }
    if (k === 2) u.react('mama', '😠');
    await u.say('m_t_promise'); await u.say('m_t_go', { react: '🏃' });
    u.closeDlg();
    T.phase = 'walk'; u.paintHUD();
    u.objective('Go to school: through the souk to the big blue door (north side) 🏫', [.8, -8.4]);
  }
  async function arriveSchool() {
    if (T.phase !== 'walk') return; T.phase = 'late';
    const u = U(); await u.cine(true);
    W.place('brahim', .8, -15.6, 0); W.faceTo('brahim', .8, -10);
    await W.npcWalk('you', [[.8, -12.2], [.8, -13.8]], 3); W.faceTo('you', .8, -16);
    SND.ding(); W.act('brahim', 'ring', 1.2);
    W.clearShot([3.6, 2.6, -11.6], [.8, 1.5, -15], .9); u.showTitle('The School', 'Ustad Brahim · Yassine · Salma · Anas'); await sleep(1200);
    u.openDlg('brahim'); W.dialogShot('brahim');
    await u.say('br_late', { react: '⌚' });
    await u.say('br_note', { react: '✍️' });
    $('#dlg').hidden = true;
    await lateNote();
    u.openDlg('brahim'); await u.say('br_note_ok', { react: '🙂' });
    await u.say('br_tasks');
    u.closeDlg(); await u.cine(false);
    W.npcWalk('brahim', [[.9, -22.6], [.9, -24.4]], 1.8).then(() => W.faceTo('brahim', .9, -18));
    T.phase = 'tasks'; u.paintHUD(); schoolObjective();
  }
  function schoolObjective() {
    const left = ['dict', 'homework', 'quiz', 'anas', 'notice'].filter(k => !T.done[k]).length;
    if (!left) return schoolEnd();
    U().objective(`Help your classmates and finish the lessons (${5 - left}/5 done) · 📜 shows the list`, null);
  }

  /* ---- 1. the late note ---- */
  function lateNote() {
    return new Promise(done => {
      const u = U(); let attempts = 0;
      u.panel(`<h2>✍️ A late note for Ustad Brahim</h2>
        <p class="note">Write 2–4 sentences: <b>say sorry</b>, <b>explain why</b> (use <b>because</b>) and use the <b>past tense</b> (I woke up…, I was…, I missed…).</p>
        <div class="paper"><textarea id="ln" rows="5" spellcheck="false" placeholder="Dear Ustad Brahim, I am sorry I am late because …"></textarea></div>
        <div class="row" style="margin-top:8px"><button class="btn" id="lgo">Give the note ▸</button><span class="note" id="lcount"></span></div><div id="lfb"></div>`, true);
      const ta = $('#ln'); ta.focus(); ta.oninput = () => $('#lcount').textContent = (ta.value.match(/[A-Za-z’']+/g) || []).length + ' words';
      $('#lgo').onclick = () => {
        const txt = ta.value.trim(); if (!txt) return ta.focus(); attempts++;
        const r = WR.check(txt), real = r.issues.filter(x => !x.unsure), need = [];
        const nW = (txt.match(/[A-Za-z’']+/g) || []).length;
        if (!SC.note.sorry.test(txt)) need.push('Say sorry (I’m sorry… / I apologise…).');
        if (!SC.note.because.test(txt)) need.push('Explain why with “because”.');
        if (!SC.note.past.test(txt)) need.push('Use the past tense (I woke up late, I missed the bus, I was…).');
        if (nW < SC.note.minWords) need.push('Write a little more (at least ' + SC.note.minWords + ' words).');
        if (!real.length && !need.length) { T.score.note = attempts === 1 ? 3 : 2; u.addXP(attempts === 1 ? 25 : 15, 'late note'); T.done.note = true; u.closePanel(); return done(); }
        let h = '';
        if (real.length) h += '<h3>✍️ Ustad Brahim’s red pen</h3>' + markText(txt, r) + '<ul class="ilist">' + real.map(x => `<li><b>${esc(x.title)}:</b> ${x.s === x.e ? 'add “' + esc(x.to.trim()) + '”' : '“' + esc(x.from) + '” → “' + esc(x.to.trim() || '(remove)') + '”'}</li>`).join('') + '</ul>';
        if (need.length) h += '<h3>📝 Your note needs:</h3><ul class="ilist">' + need.map(n => '<li>' + esc(n) + '</li>').join('') + '</ul>';
        if (attempts >= 2 && !need.length) h += '<p><button class="btn gold" id="lcorr">Use the corrected version</button></p>';
        $('#lfb').innerHTML = '<p class="fb bad">Ustad Brahim gives it back. Fix it and try again.</p>' + h;
        u.play(line('br_note_bad'));
        const c = $('#lcorr'); if (c) c.onclick = () => { T.score.note = 1; u.addXP(8, 'late note'); T.done.note = true; u.closePanel(); done(); };
      };
    });
  }
  function markText(txt, r) { let html = '', pos = 0; r.issues.forEach(x => { if (x.s < pos) return; html += esc(txt.slice(pos, x.s)); html += x.s === x.e ? `<span class="ins" title="${esc(x.msg)}">+</span>` : `<mark class="iss c-${x.cat}" title="${esc(x.msg)}">${esc(txt.slice(x.s, x.e))}</mark>`; pos = x.e; }); return '<div class="wtext">' + html + esc(txt.slice(pos)) + '</div>'; }

  /* ---- 2. dictation on the wooden board (lawh) ---- */
  const norm = s => s.toLowerCase().replace(/[’‘`]/g, "'").replace(/[^a-z0-9' ]+/g, ' ').trim().split(/\s+/).filter(Boolean);
  WK.wordDiff = function (target, typed) { // word-level alignment: which target words were written correctly
    const a = norm(target), b = norm(typed), n = a.length, m = b.length, D = [];
    for (let i = 0; i <= n; i++) { D[i] = []; for (let j = 0; j <= m; j++) D[i][j] = i === 0 ? j : j === 0 ? i : 0; }
    for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    const res = a.map(w => ({ w, ok: false, got: '' })); let i = n, j = m;
    while (i > 0 && j > 0) { if (D[i][j] === D[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)) { res[i - 1].ok = a[i - 1] === b[j - 1]; res[i - 1].got = b[j - 1]; i--; j--; } else if (D[i][j] === D[i - 1][j] + 1) i--; else j--; }
    return { words: res, right: res.filter(x => x.ok).length, total: n, extra: Math.max(0, m - n) };
  };
  async function dictation() {
    const u = U(); u.openDlg('brahim'); await u.say('br_dict_intro', { react: '🪵' }); u.closeDlg();
    let right = 0, total = 0;
    for (let k = 0; k < SC.dictation.length; k++) {
      const id = SC.dictation[k], L = line(id);
      const res = await new Promise(resolve => {
        u.panel(`<h2>🪵 Dictation ${k + 1} / ${SC.dictation.length}</h2><p class="note">Listen to Ustad Brahim and write the sentence on your board. Capital letters and punctuation don’t count — spelling does!</p>
          <div class="lawh"><input id="dIn" autocomplete="off" spellcheck="false" placeholder="write here with your chalk…"></div>
          <div class="row" style="margin-top:10px"><button class="btn ghost" id="dL">🔊 Listen</button><button class="btn ghost" id="dS">🐢 Slowly</button><button class="btn" id="dGo">Show Ustad Brahim ▸</button></div><div id="dFb"></div>`, true);
        const inp = $('#dIn'); inp.focus(); u.play(L);
        $('#dL').onclick = () => u.play(L); $('#dS').onclick = () => u.play(L, true);
        let checked = false;
        const go = () => {
          if (checked) return resolve(checked); if (!inp.value.trim()) return inp.focus();
          const d = WK.wordDiff(L.text, inp.value);
          $('#dFb').innerHTML = '<div class="lawh show">' + d.words.map(x => x.ok ? `<span class="ok">${esc(x.w)}</span>` : `<span class="bad" title="you wrote: ${esc(x.got || '—')}">${esc(x.w)}</span>`).join(' ') + '</div>' +
            `<p class="fb ${d.right === d.total && !d.extra ? 'good' : 'bad'}">${d.right} / ${d.total} words correct${d.extra ? ' · ' + d.extra + ' extra word(s)' : ''}</p>`;
          inp.disabled = true; $('#dGo').textContent = 'Next ▸'; checked = { right: Math.max(0, d.right - d.extra), total: d.total };
        };
        $('#dGo').onclick = go; inp.onkeydown = e => { if (e.key === 'Enter') go(); e.stopPropagation(); };
      });
      right += res.right; total += res.total;
    }
    u.closePanel();
    T.score.dict = [right, total]; T.done.dict = true;
    u.addXP(Math.round(30 * right / total), 'dictation ' + right + '/' + total);
    u.openDlg('brahim'); await u.say(right / total >= .9 ? 'br_dict_good' : 'br_dict_ok', { react: right / total >= .9 ? '🌟' : '🙂' });
    if (!T.done.notice) await u.say('br_notice', { react: '📌' });
    u.closeDlg(); schoolObjective();
  }

  /* ---- 3. Yassine’s homework: find and fix the mistakes ---- */
  async function homework() {
    const u = U(); u.openDlg('yassine'); await u.say('y_hello', { react: '🙏' }); u.closeDlg();
    const toks = F.homeworkTokens(SC.homework), nMist = toks.filter(t => t.fix).length; let fixed = 0, wrongClicks = 0, wrongFix = 0;
    await new Promise(resolve => {
      u.panel(`<h2>🔴 Yassine’s homework</h2><p class="note">Click a word (or two words) that are wrong, then choose the correction. There are <b>${nMist}</b> mistakes.</p>
        <div class="hw">${toks.map((t, i) => (i && !/^[.,!?;:]+$/.test(t.w) ? ' ' : '') + `<span class="tk" data-i="${i}">${esc(t.w)}</span>`).join('')}</div><div id="hwPick"></div><p class="note" id="hwSt">Fixed: 0 / ${nMist}</p>`, true);
      $$('.hw .tk').forEach(el => el.onclick = () => {
        const t = toks[+el.dataset.i]; if (el.classList.contains('fixed')) return;
        $$('.hw .tk').forEach(x => x.classList.remove('sel'));
        if (!t.fix) { wrongClicks++; el.classList.add('nope'); setTimeout(() => el.classList.remove('nope'), 600); $('#hwPick').innerHTML = '<p class="fb bad">“' + esc(t.w) + '” is correct. Look again!</p>'; return; }
        el.classList.add('sel');
        $('#hwPick').innerHTML = `<p class="note">“${esc(t.w)}” should be…</p><div class="choices">${shuffle(t.opts).map(o => `<button data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div>`;
        $$('#hwPick button').forEach(b => b.onclick = () => {
          if (b.dataset.o === t.fix) { el.textContent = t.fix; el.classList.remove('sel'); el.classList.add('fixed'); fixed++; SND.ding(); $('#hwPick').innerHTML = ''; $('#hwSt').textContent = 'Fixed: ' + fixed + ' / ' + nMist; if (fixed === nMist) setTimeout(resolve, 700); }
          else { wrongFix++; b.disabled = true; b.classList.add('nope'); }
        });
      });
    });
    u.closePanel();
    T.score.homework = [Math.max(0, nMist - wrongClicks - wrongFix), nMist]; T.done.homework = true;
    u.addXP(Math.max(8, 30 - 4 * (wrongClicks + wrongFix)), 'fixed Yassine’s homework');
    u.openDlg('yassine'); await u.say('y_done', { react: '🤩' }); await u.say('y_clue', { react: '🐈' }); u.closeDlg();
    addClue('yassine'); schoolObjective();
  }

  /* ---- 4. quiz battle against Salma ---- */
  async function quiz() {
    const u = U(); u.openDlg('salma'); await u.say('s_hello', { react: '😏' });
    const k = await u.choose(['Let’s go! I’m ready.', 'Wait, give me a minute…']); u.closeDlg(); if (k === 1) return;
    const qs = shuffle(SC.quiz).slice(0, SC.quizCount); let me = 0, her = 0;
    for (let i = 0; i < qs.length; i++) {
      const q = qs[i], order = shuffle(q.o.map((o, j) => j));
      const salmaRight = Math.random() < SC.salmaSkill, salmaTime = 2.5 + Math.random() * 5.5;
      const r = await new Promise(resolve => {
        u.panel(`<h2>⚡ Quiz battle · ${i + 1} / ${qs.length}</h2><div class="vs"><span>🧒🏽 You <b>${me}</b></span><span>Salma <b>${her}</b> 👧🏽</span></div>
          <div class="qbar"><i id="qT"></i></div><p class="qq">${esc(q.q)}</p><div class="choices" id="qO">${order.map(j => `<button data-j="${j}">${esc(q.o[j])}</button>`).join('')}</div><p class="note" id="qS">Salma is thinking… 🤔</p>`, true);
        const t0 = performance.now(); let over = false, salmaDone = false;
        const tick = () => { if (over) return; const e = (performance.now() - t0) / 1000; $('#qT').style.width = Math.max(0, 100 - e / SC.quizSeconds * 100) + '%';
          if (!salmaDone && e > salmaTime) { salmaDone = true; $('#qS').textContent = 'Salma has answered! ✍️'; }
          if (e >= SC.quizSeconds) { finish(-1); return; } requestAnimationFrame(tick); };
        const finish = j => { if (over) return; over = true; const ok = j === q.a; $$('#qO button').forEach(b => { b.disabled = true; if (+b.dataset.j === q.a) b.classList.add('right'); else if (+b.dataset.j === j) b.classList.add('nope'); });
          $('#qS').textContent = (j < 0 ? '⏰ Time’s up! ' : '') + 'Salma ' + (salmaRight && salmaTime < SC.quizSeconds ? 'got it right ✔' : 'got it wrong ✘'); setTimeout(() => resolve(ok), 1300); };
        $$('#qO button').forEach(b => b.onclick = () => finish(+b.dataset.j)); tick();
      });
      if (r) { me++; SND.ding(); } if (salmaRight && salmaTime < SC.quizSeconds) her++;
    }
    u.closePanel(); T.score.quiz = [me, qs.length, her]; T.done.quiz = true;
    u.addXP(me * 4 + (me > her ? 10 : 0), 'quiz battle ' + me + '–' + her);
    u.openDlg('salma'); await u.say(me > her ? 's_win' : me < her ? 's_lose' : 's_draw', { react: me > her ? '😤' : me < her ? '😎' : '🤝' }); u.closeDlg();
    schoolObjective();
  }

  /* ---- 5. Anas: put the words in order, then listen to his practice ---- */
  async function anas() {
    const u = U(); u.openDlg('anas'); await u.say('an_hello', { react: '😳' }); u.closeDlg();
    let firstTry = 0;
    for (let k = 0; k < SC.sentences.length; k++) {
      const target = F.LINES[SC.sentences[k]][1], words = target.split(' ');
      const ok = await new Promise(resolve => {
        let bag = shuffle(words.map((w, i) => ({ w, i }))); if (bag.every((x, i) => x.i === i)) bag = bag.reverse(); let built = [], tries = 0;
        const draw = () => {
          $('#tBuilt').innerHTML = built.map((x, i) => `<button class="tile on" data-b="${i}">${esc(x.w)}</button>`).join('') || '<span class="note">Click the words in the right order…</span>';
          $('#tBag').innerHTML = bag.map((x, i) => `<button class="tile" data-g="${i}">${esc(x.w)}</button>`).join('');
          $$('#tBag .tile').forEach(b => b.onclick = () => { built.push(bag.splice(+b.dataset.g, 1)[0]); draw(); });
          $$('#tBuilt .tile').forEach(b => b.onclick = () => { bag.push(built.splice(+b.dataset.b, 1)[0]); draw(); });
          $('#tGo').disabled = bag.length > 0;
        };
        u.panel(`<h2>🧩 Anas’s talk · ${k + 1} / ${SC.sentences.length}</h2><p class="note">Put the words in the right order.</p><div class="tiles built" id="tBuilt"></div><div class="tiles" id="tBag"></div>
          <div class="row" style="margin-top:10px"><button class="btn" id="tGo">Check ▸</button><button class="btn ghost" id="tClr">↺ Start again</button></div><div id="tFb"></div>`, true);
        $('#tClr').onclick = () => { bag = bag.concat(built); built = []; draw(); };
        $('#tGo').onclick = () => {
          const s = built.map(x => x.w).join(' ');
          if (s === target) { SND.ding(); resolve(tries === 0); return; }
          tries++; const bad = built.findIndex((x, i) => x.w !== words[i]);
          $('#tFb').innerHTML = '<p class="fb bad">Not quite. ' + (tries >= 2 ? 'Word ' + (bad + 1) + ' should be “' + esc(words[bad]) + '”.' : 'Who? Does what? Where / when?') + '</p>';
        };
        draw();
      });
      if (ok) firstTry++;
    }
    u.closePanel(); T.score.anas = [firstTry, SC.sentences.length]; T.done.anas = true; u.addXP(6 + firstTry * 4, 'helped Anas');
    u.openDlg('anas'); await u.say('an_thanks', { react: '🙂' });
    W.actor('anas').sitting = false;
    for (const id of SC.sentences) await u.say(id, { extra: '<p class="note">🎧 Anas practises his talk. Listen!</p>' });
    await u.say('an_done', { react: '🥳' }); W.actor('anas').sitting = true; u.closeDlg();
    schoolObjective();
  }

  /* ---- 6. reading: the trip notice ---- */
  async function notice() {
    const u = U(); let firstTry = 0, round = 0; const wrong = new Set(SC.noticeQ.map((q, i) => i));
    while (wrong.size && round < 2) {
      round++;
      const ans = await new Promise(resolve => {
        u.panel(`<h2>📖 The notice board</h2><div class="poster notice">${esc(SC.notice).replace(/\n/g, '<br>')}</div>
          <h3>Ustad Brahim’s questions</h3><ol class="nq">${SC.noticeQ.map((q, i) => `<li class="${wrong.has(i) ? '' : 'done'}"><b>${esc(q.q)}</b>${!wrong.has(i) ? ' ✔' : q.type === 'num' ? `<input data-q="${i}" inputmode="numeric" style="max-width:120px">` : '<div class="opts">' + q.o.map((o, j) => `<label><input type="radio" name="nq${i}" value="${j}" style="width:auto"> ${esc(o)}</label>`).join('') + '</div>'}</li>`).join('')}</ol>
          <button class="btn" id="nGo">Check my answers ▸</button><div id="nFb"></div>`, true);
        $('#nGo').onclick = () => { const a = {}; SC.noticeQ.forEach((q, i) => { if (!wrong.has(i)) return; if (q.type === 'num') { const v = $(`[data-q="${i}"]`).value; a[i] = O.parseAmount(v) || +v; } else { const c = $(`input[name=nq${i}]:checked`); a[i] = c ? +c.value : -1; } }); resolve(a); };
      });
      for (const i of [...wrong]) if (ans[i] === SC.noticeQ[i].a) { wrong.delete(i); if (round === 1) firstTry++; }
      if (wrong.size && round < 2) { u.toast('✘ ' + wrong.size + ' answer(s) wrong — read the notice again!'); u.play(line('br_note_bad')); }
    }
    u.closePanel(); T.score.notice = [firstTry, SC.noticeQ.length]; T.done.notice = true; u.addXP(5 + firstTry * 4, 'read the notice');
    u.toast(wrong.size ? 'Ustad Brahim shows you the right answers.' : '✔ All correct!'); u.play(line('br_notice_ok'));
    schoolObjective();
  }

  /* ---- the end of the school day ---- */
  async function schoolEnd() {
    if (T.phase === 'end') return; T.phase = 'end';
    const u = U(); u.objective('Ustad Brahim has an announcement…'); await sleep(600);
    await u.cine(true); W.setBeacon(null);
    W.place('brahim', 1, -24.4, 0); W.place('yassine', -1.6, -22.6, Math.PI); W.place('you', -.1, -22.7, Math.PI); W.place('salma', 1.7, -22.7, Math.PI); W.actor('anas').sitting = false; W.place('anas', 3.3, -22.6, Math.PI);
    W.clearShot([1, 3.3, -16.8], [1, 1.5, -23.6], 1); await sleep(900); SND.ding(); W.act('brahim', 'ring', 1.2);
    u.openDlg('brahim'); await u.say('br_trip', { react: '🚌' });
    ['yassine', 'salma', 'anas'].forEach(id => u.react(id, '😮'));
    W.faceTo('yassine', -.1, -22.7); W.faceTo('you', -1.6, -22.6);
    W.dialogShot('yassine'); await u.say('y_cafe', { react: '💡' });
    $('#dlg').hidden = true;
    await phoneFromBaba();
    W.faceTo('you', 1, -24.4); W.dialogShot('brahim'); await u.say('br_bye', { react: '👋' });
    u.closeDlg(); u.showTitle('To be continued…', 'Wednesday: Café Yassine'); await sleep(2600);
    W.actor('anas').sitting = true; W.place('anas', -4.4, -23.2, .5);
    WK.markDone('tue'); schoolResults();
  }
  function phoneFromBaba() {
    return new Promise(res => {
      const u = U();
      u.panel(`<h2>📱 A message from Baba</h2><div class="phone"><div class="top">👨🏽 <b>Baba</b></div><div id="chat"><div class="bub me">Baba! The school trip to Chefchaouen costs 120 dirhams 😬</div></div></div><p class="row"><button class="btn" id="phOk" hidden>OK! ▸</button></p>`, true);
      setTimeout(() => { $('#chat').insertAdjacentHTML('beforeend', '<div class="bub">' + esc(F.LINES.b_half[1]) + ' 💪</div>'); u.play(line('b_half')); $('#phOk').hidden = false; }, 1200);
      $('#phOk').onclick = () => { u.closePanel(); res(); };
    });
  }
  const st = n => '★'.repeat(n) + '☆'.repeat(3 - n);
  const stars = (a, b) => b ? (a / b >= .9 ? 3 : a / b >= .6 ? 2 : 1) : 1;
  function schoolResults() {
    const u = U(), s = S(), sc = T.score;
    const d = sc.dict || [0, 1], hw = sc.homework || [0, 1], qz = sc.quiz || [0, 1, 0], an = sc.anas || [0, 1], nt = sc.notice || [0, 1];
    const rows = [['✍️ Late note', sc.note || 1], ['🎧 Dictation <small>(' + d[0] + '/' + d[1] + ' words)</small>', stars(d[0], d[1])], ['🔴 Red pen', stars(hw[0], hw[1])], ['⚡ Quiz <small>(you ' + qz[0] + ' – Salma ' + qz[2] + ')</small>', qz[0] > qz[2] ? 3 : qz[0] === qz[2] ? 2 : 1], ['🧩 Sentence order', stars(an[0], an[1])], ['📖 Reading the notice', stars(nt[0], nt[1])]];
    record('A Day at School', { listening: [d[1], d[0]], vocabulary: [qz[1], qz[0]], grammar: [hw[1] + an[1], hw[0] + an[0]], reading: [nt[1], nt[0]], writing: [1, sc.note === 3 ? 1 : 0] }, rows);
    const ach = []; if (qz[0] > qz[2]) ach.push('🪟 Window seat'); if (d[0] === d[1]) ach.push('🪵 Perfect board'); if (hw[0] === hw[1]) ach.push('🔴 Eagle-eyed teacher'); if (sc.note === 3) ach.push('✍️ Best excuse in Fez');
    resultsPanel('A Day at School', 'Tuesday', rows, ach, ['I was late because…', 'Could you open the window, please?', 'went · swam · taught · caught', 'more taller → taller', 'He doesn’t like…'], 'wed', 'Wednesday: Café Yassine');
    void s;
  }

  /* =====================================================================
     WEDNESDAY — CAFÉ YASSINE
     ===================================================================== */
  async function wednesday() {
    const u = U(), s = S(); s.step = 'cafe'; s.wallet = 0; T.jar = 0; u.paintHUD();
    if (window.StarShop && StarShop.use(s.name, 'money')) setTimeout(() => { s.wallet += 20; T.jar = s.wallet; u.paintHUD(); u.toast('💰 Pocket money from the star shop: +20 dh in the trip jar!'); }, 3000);
    W.place('yassine', 20.3, 11.2, Math.PI); W.setDawn(.72);
    W.teleport(20.3, 6.2, 0);
    await u.cine(true);
    W.shot([20.3, 2.8, 2.6], [21.5, 1.9, 9.4], .01); await sleep(80);
    W.clearShot([16.5, 3.6, 3.2], [22, 1.8, 8.6], 2.4); u.showTitle('Wednesday', 'Café Yassine · after school'); await sleep(2600);
    u.openDlg(null); await u.say('m_w_intro', { extra: '<p class="note">📱 A voice message from Mama</p>', react: '📱' }); u.closeDlg();
    T.phase = 'work'; u.paintHUD();
    u.objective('Go into Café Yassine and talk to Yassine and his father', [20.3, 8.4]);
  }
  async function cafeIntro() {
    if (T.intro) return; T.intro = true;
    const u = U(); await u.cine(true);
    await W.npcWalk('you', [[20.3, 8.2], [20.3, 10.4]], 3);
    u.openDlg('yassine'); W.faceTo('you', 20.3, 12); W.dialogShot('yassine'); await u.say('y_cafe_hi', { react: '😄' });
    W.faceTo('you', 26.9, 13.2); W.dialogShot('larbi'); await u.say('l_hello', { react: '👋' }); await u.say('l_orders');
    u.closeDlg(); await u.cine(false);
    W.npcWalk('yassine', [[17.2, 13.6]], 1.6).then(() => W.faceTo('yassine', 21.4, 14.5));
    cafeObjective(); orders();
  }
  function cafeObjective() {
    const s = S(); U().paintHUD();
    if (s.wallet >= CF.goal) return cafeEnd();
    const left = ['orders', 'change', 'football', 'ronda', 'letter', 'proverbs'].filter(k => !T.done[k]);
    if (!left.length) return cafeEnd();
    U().objective(`Earn ${CF.goal} dh for the trip: ${s.wallet} dh so far · click people with “!” · 📜 jobs list`, null);
  }
  function pay(n, why) { if (n > 0) U().money(n, why); T.jar = S().wallet; }

  /* ---- job 1: orders (listening for detail) ---- */
  async function orders() {
    const u = U(); let firstTry = 0, earned = 0;
    for (let k = 0; k < CF.orders.length; k++) {
      const o = CF.orders[k], L = line(o.line); let tries = 0;
      const ok = await new Promise(resolve => {
        const tray = {};
        const draw = () => { $('#tray').innerHTML = Object.entries(CF.menu).map(([id, m]) => `<div class="mi${tray[id] ? ' on' : ''}"><b>${m.icon}</b><span>${esc(m.n)}</span><div class="pm"><button data-m="${id}" data-d="-1">−</button><i>${tray[id] || 0}</i><button data-m="${id}" data-d="1">+</button></div></div>`).join('');
          $$('#tray button').forEach(b => b.onclick = () => { const id = b.dataset.m; tray[id] = Math.max(0, (tray[id] || 0) + +b.dataset.d); if (!tray[id]) delete tray[id]; draw(); }); };
        u.panel(`<h2>🍵 Order ${k + 1} / ${CF.orders.length} · ${esc(C[o.who].name)}</h2><p class="note">🎧 Listen (no subtitles!) and put exactly what ${esc(C[o.who].name)} wants on the tray.</p>
          <div class="row"><button class="btn ghost" id="oL">🔊 Listen again</button><button class="btn ghost" id="oS">🐢 Slowly</button></div><div class="tray" id="tray"></div>
          <div class="row" style="margin-top:10px"><button class="btn" id="oGo">Serve the tray ▸</button><button class="btn ghost" id="oClr">Empty the tray</button></div><div id="oFb"></div>`, true);
        draw(); u.play(L); W.talking(o.who, true); setTimeout(() => W.talking(o.who, false), 3000);
        $('#oL').onclick = () => u.play(L); $('#oS').onclick = () => u.play(L, true); $('#oClr').onclick = () => { Object.keys(tray).forEach(x => delete tray[x]); draw(); };
        $('#oGo').onclick = () => {
          const want = o.tray, keys = new Set(Object.keys(want).concat(Object.keys(tray)));
          const good = [...keys].every(x => (want[x] || 0) === (tray[x] || 0));
          if (good) { SND.coin(); u.play(line('l_order_ok')); $('#oFb').innerHTML = '<p class="fb good">✔ Perfect! “' + esc(L.text) + '”</p>'; setTimeout(() => resolve(tries === 0), 1500); return; }
          tries++; u.play(line('l_order_bad'));
          const hint = [...keys].filter(x => (want[x] || 0) !== (tray[x] || 0)).length;
          $('#oFb').innerHTML = '<p class="fb bad">Not right — ' + hint + ' thing(s) to change. Listen again!</p>' + (tries >= 3 ? '<p class="note">Transcript: “' + esc(L.text) + '”</p>' : '');
        };
      });
      if (ok) { firstTry++; earned += CF.orderPay; } else earned += 2;
    }
    u.closePanel(); T.score.orders = [firstTry, CF.orders.length]; T.done.orders = true; pay(earned, 'orders'); u.addXP(firstTry * 6 + 4, 'served the orders');
    u.openDlg('larbi'); await u.say('l_change', { react: '🧮' }); u.closeDlg(); change();
  }

  /* ---- job 2: the change (numbers & money) ---- */
  async function change() {
    const u = U(); let firstTry = 0, wrong = 0;
    for (let k = 0; k < CF.change.length; k++) {
      const c = CF.change[k], L = line(c.line), due = F.changeDue(c); let tries = 0;
      const ok = await new Promise(resolve => {
        u.panel(`<h2>🔢 The till ${k + 1} / ${CF.change.length} · ${esc(C[c.who].name)}</h2>
          <div class="till"><div class="menu"><b>MENU</b>${Object.values(CF.menu).map(m => `<div><span>${m.icon} ${esc(m.n)}</span><span>${m.price} dh</span></div>`).join('')}</div>
          <div><p class="note">The order: <b>${Object.entries(c.items).map(([id, q]) => q + ' × ' + esc(CF.menu[id].n)).join(', ')}</b></p><p class="note">🎧 How much does ${esc(C[c.who].name)} give you?</p>
          <div class="row"><button class="btn ghost" id="cL">🔊 Listen</button></div>
          <label for="cIn">Change to give back (dirhams)</label><div class="row"><input id="cIn" inputmode="numeric" autocomplete="off" placeholder="e.g. 5"><button class="btn" id="cGo">Give ▸</button></div><div id="cFb"></div></div></div>`, true);
        u.play(L); $('#cL').onclick = () => u.play(L); const inp = $('#cIn'); inp.focus();
        const go = () => { const v = inp.value.trim(); if (!v) return; const n = /^\d+$/.test(v) ? +v : (O.parseAmount(v) || (/\b(zero|nothing|no change|none)\b/i.test(v) ? 0 : NaN));
          if (n === due) { SND.coin(); u.play(line('l_change_ok')); $('#cFb').innerHTML = '<p class="fb good">✔ ' + c.paid + ' − ' + (c.paid - due) + ' = ' + due + ' dh' + (due === 0 ? ' — no change! Hajj Thami was joking 😄' : '') + '</p>'; inp.disabled = true; setTimeout(() => resolve(tries === 0), 1500); return; }
          tries++; wrong++; u.play(line('l_change_bad')); $('#cFb').innerHTML = '<p class="fb bad">✘ Count again: what does the order cost? How much did he give?</p>' + (tries >= 2 ? '<p class="note">He said: “' + esc(L.text) + '”</p>' : ''); };
        $('#cGo').onclick = go; inp.onkeydown = e => { if (e.key === 'Enter') go(); e.stopPropagation(); };
      });
      if (ok) firstTry++;
    }
    u.closePanel(); T.score.change = [firstTry, CF.change.length]; T.done.change = true;
    pay(Math.max(4, CF.changePay - 2 * wrong), 'the till'); u.addXP(firstTry * 5, 'gave the right change');
    u.openDlg('larbi'); await u.say('l_more', { react: '👍' }); u.closeDlg(); cafeObjective();
  }

  /* ---- job 3: football commentary (listening for detail) ---- */
  async function football() {
    const u = U(); u.openDlg('jilali'); await u.say('ji_tv', { react: '📺' }); u.closeDlg();
    let firstTry = 0;
    for (let k = 0; k < CF.football.length; k++) {
      const f = CF.football[k], L = line(f.line); let tries = 0;
      W._score = k < 1 ? 'RCA 0-0 WAC' : k < 3 ? 'RCA 1-0 WAC' : 'RCA 1-1 WAC';
      const ok = await new Promise(resolve => {
        u.panel(`<h2>📺 The derby · part ${k + 1} / ${CF.football.length}</h2><div class="tvbox">📺 <i>Raja 🟢 vs 🔴 Wydad</i></div><div class="row"><button class="btn ghost" id="fL">🔊 Watch again</button><button class="btn ghost" id="fS">🐢 Slowly</button></div>
          <p class="qq">${esc(f.q)}</p>${f.type === 'score' ? '<div class="row"><input id="fIn" autocomplete="off" placeholder="e.g. 2-0"><button class="btn" id="fGo">Tell Ba Jilali ▸</button></div>' : '<div class="choices" id="fO">' + f.o.map((o, j) => `<button data-j="${j}">${esc(o)}</button>`).join('') + '</div>'}<div id="fFb"></div>`, true);
        u.play(L); $('#fL').onclick = () => u.play(L); $('#fS').onclick = () => u.play(L, true);
        const right = () => { SND.ding(); u.play(line('ji_ok')); $('#fFb').innerHTML = '<p class="fb good">✔ “' + esc(L.text) + '”</p>'; setTimeout(() => resolve(tries === 0), 1600); };
        const bad = () => { tries++; u.play(line('ji_bad')); $('#fFb').innerHTML = '<p class="fb bad">✘ Not that. Listen again!</p>'; };
        if (f.type === 'score') { const go = () => { const v = $('#fIn').value; if (!v.trim()) return; if (f.a.test(v)) right(); else bad(); }; $('#fGo').onclick = go; $('#fIn').onkeydown = e => { if (e.key === 'Enter') go(); e.stopPropagation(); }; $('#fIn').focus(); }
        else $$('#fO button').forEach(b => b.onclick = () => { if (+b.dataset.j === f.a) { b.classList.add('right'); right(); } else { b.disabled = true; b.classList.add('nope'); bad(); } });
      });
      if (ok) firstTry++;
    }
    W._score = 'FT RCA 1-1 WAC';
    u.closePanel(); T.score.football = [firstTry, CF.football.length]; T.done.football = true;
    pay(firstTry * 2, 'football commentary'); u.addXP(firstTry * 5, 'understood the match');
    cafeObjective();
  }

  /* ---- job 4: ronda with Hajj Thami (comparatives & superlatives) ---- */
  const CARDNAMES = { one: 1, ace: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, jack: 10, knave: 10, sota: 10, horse: 11, knight: 11, caballo: 11, king: 12, rey: 12, ten: 10, eleven: 11, twelve: 12 };
  WK.cardsIn = s => { const out = []; const re = /\b(\d{1,2}|one|ace|two|three|four|five|six|seven|jack|knave|sota|horse|knight|caballo|king|rey|ten|eleven|twelve)\b/gi; let m; while ((m = re.exec(s))) { const w = m[1].toLowerCase(); out.push(/\d/.test(w) ? +w : CARDNAMES[w]); } return out; };
  /* is the sentence a correct comparison of my card a and his card b? */
  WK.judgeCompare = function (s, a, b) {
    const t = s.toLowerCase(), cards = WK.cardsIn(t);
    const higher = /\b(higher|bigger|greater|stronger|better|more)\b[^.?!]*\bthan\b/.test(t), lower = /\b(lower|smaller|weaker|worse|less)\b[^.?!]*\bthan\b/.test(t), same = /\b(the same as|as (high|big|good|strong) as|equal to|the same)\b/.test(t);
    const rel = same ? 'same' : higher ? 'higher' : lower ? 'lower' : null;
    if (!rel || cards.length < 2) return 'form';
    const [x, y] = cards, subjHis = /^\s*(your|his|hajj|thami)/.test(t);
    const mine = subjHis ? y : x, his = subjHis ? x : y;
    if (mine !== a || his !== b) return 'cards';
    const truth = x > y ? 'higher' : x < y ? 'lower' : 'same';
    return truth === rel ? 'ok' : 'false';
  };
  WK.judgeSuper = (s, best) => { const t = s.toLowerCase(); if (!/\bthe\s+(highest|biggest|best|strongest|greatest)\b/.test(t)) return 'form'; return WK.cardsIn(t).includes(best) ? 'ok' : 'false'; };
  const cardHTML = (n, who) => `<div class="card"><small>${who}</small><b>${n > 7 ? ({ 10: '🤴', 11: '🐎', 12: '👑' })[n] : n}</b><span>${esc(CF.cards[n])}</span><i>${['🪙', '🏆', '⚔️', '🪵'][n % 4]}</i></div>`;
  async function ronda() {
    const u = U(); u.openDlg('thami'); await u.say('th_hello', { react: '🃏' }); u.closeDlg();
    let right = 0, total = 0;
    const rounds = CF.ronda.map(r => ({ a: r[0], b: r[1] })).concat([{ sup: [12, 3, 7] }]);
    for (let k = 0; k < rounds.length; k++) {
      const r = rounds[k]; total++; let tries = 0;
      const ok = await new Promise(resolve => {
        const sup = !!r.sup;
        u.panel(`<h2>🃏 Ronda with Hajj Thami · ${k + 1} / ${rounds.length}</h2><p class="note">${sup ? 'Last round! Three cards on the table. Which card is <b>the highest</b>? Write a full sentence.' : 'Compare <b>your</b> card with <b>his</b> card in a full sentence: “My seven is higher than your four.”'} <small>(10 = jack 🤴, 11 = horse 🐎, 12 = king 👑)</small></p>
          <div class="cards">${sup ? r.sup.map(n => cardHTML(n, 'table')).join('') : cardHTML(r.a, 'your card') + '<span class="vsx">vs</span>' + cardHTML(r.b, 'Hajj Thami')}</div>
          <div class="row"><input id="rIn" autocomplete="off" spellcheck="false" placeholder="${sup ? 'The … is the highest card.' : 'My … is higher / lower than your …'}"><button class="btn" id="rGo">Say it ▸</button></div><div id="rFb"></div>`, true);
        const inp = $('#rIn'); inp.focus();
        const go = () => { const v = inp.value.trim(); if (!v) return; const j = sup ? WK.judgeSuper(v, 12) : WK.judgeCompare(v, r.a, r.b);
          if (j === 'ok') { SND.ding(); u.play(line('th_good')); $('#rFb').innerHTML = '<p class="fb good">✔ Correct!</p>'; inp.disabled = true; setTimeout(() => resolve(tries === 0), 1300); return; }
          tries++; u.play(line(j === 'false' ? 'th_wrong' : 'th_bad'));
          $('#rFb').innerHTML = '<p class="fb bad">' + (j === 'false' ? '✘ That’s not true — look at the cards!' : j === 'cards' ? '✘ Name the two cards on the table.' : sup ? '✘ Use a superlative: “The king is <b>the highest</b> card.”' : '✘ Use a comparative: higher / lower … <b>than</b> … (or “the same as” if they are equal).') + '</p>' + (tries >= 3 ? `<p class="note">Example: ${sup ? 'The king is the highest card.' : 'My ' + CF.cards[r.a] + ' is ' + (r.a > r.b ? 'higher than' : r.a < r.b ? 'lower than' : 'the same as') + ' your ' + CF.cards[r.b] + '.'}</p>` : ''); };
        $('#rGo').onclick = go; inp.onkeydown = e => { if (e.key === 'Enter') go(); e.stopPropagation(); };
      });
      if (ok) right++;
    }
    u.closePanel(); T.score.ronda = [right, total]; T.done.ronda = true;
    u.openDlg('thami'); await u.say('th_end', { react: '😤' }); u.closeDlg();
    pay(right >= total - 1 ? CF.rondaPay : 6, 'ronda with Hajj Thami'); u.addXP(right * 4, 'comparatives at ronda');
    cafeObjective();
  }

  /* ---- job 5: Ba Allal’s letter to Montreal (writing) ---- */
  async function letter() {
    const u = U(); u.openDlg('allal'); await u.say('al_hello', { react: '🇨🇦' }); await u.say('al_details'); u.closeDlg();
    W.act('allal', 'write', 3);
    const how = await new Promise(resolve => {
      let attempts = 0;
      u.panel(`<h2>✉️ A letter to Karim in Montreal</h2><p class="note">Write as Ba Allal (“I”). Say he is fine, his <b>knee hurts when it rains</b>, the <b>café is the same as always</b>, and <b>ask when Karim will bring the baby</b> to Fez. Start with “Dear Karim,” and finish with “Love, …”.</p>
        <div class="paper"><textarea id="lt" rows="7" spellcheck="false" placeholder="Dear Karim,\n\nI am fine, but…"></textarea></div><ul class="checks" id="ltc"></ul>
        <div class="row" style="margin-top:8px"><button class="btn" id="ltGo">Read it to Ba Allal ▸</button><span class="note" id="ltn"></span></div><div id="ltFb"></div>`, true);
      const ta = $('#lt'); ta.focus();
      const live = () => { const v = ta.value; $('#ltc').innerHTML = CF.letter.checks.map(c => `<li class="${c[0].test(v) ? 'ok' : ''}">${c[0].test(v) ? '✔' : '○'} ${esc(c[1])}</li>`).join(''); $('#ltn').textContent = (v.match(/[A-Za-z’']+/g) || []).length + ' words'; };
      ta.oninput = live; live();
      $('#ltGo').onclick = () => {
        const v = ta.value.trim(); if (!v) return; attempts++;
        const miss = CF.letter.checks.filter(c => !c[0].test(v)); const nW = (v.match(/[A-Za-z’']+/g) || []).length;
        const r = WR.check(v.replace(/\n+/g, ' ')), real = r.issues.filter(x => !x.unsure);
        if (!miss.length && nW >= CF.letter.minWords && !real.length) return resolve(attempts === 1 ? 'clean' : 'fixed');
        let h = '';
        if (nW < CF.letter.minWords) h += '<p class="fb bad">A bit short: ' + nW + ' words (at least ' + CF.letter.minWords + ').</p>';
        if (miss.length) h += '<h3>📝 Still missing</h3><ul class="ilist">' + miss.map(c => '<li>' + esc(c[1]) + '</li>').join('') + '</ul>';
        if (real.length) h += '<h3>✍️ Check your English</h3>' + markText(v.replace(/\n+/g, ' '), r) + '<ul class="ilist">' + real.map(x => `<li><b>${esc(x.title)}:</b> ${x.s === x.e ? 'add “' + esc(x.to.trim()) + '”' : '“' + esc(x.from) + '” → “' + esc(x.to.trim() || '(remove)') + '”'}</li>`).join('') + '</ul>';
        if (attempts >= 2 && !miss.length && nW >= CF.letter.minWords) h += '<p><button class="btn gold" id="ltUse">Use the corrected version</button></p>';
        $('#ltFb').innerHTML = h; const b = $('#ltUse'); if (b) b.onclick = () => resolve('helped');
      };
    });
    u.closePanel(); T.score.letter = how; T.done.letter = true;
    u.openDlg('allal'); await u.say('al_thanks', { react: '🥲' }); u.closeDlg();
    pay(how === 'clean' ? CF.letterPay : how === 'fixed' ? 11 : 6, 'Ba Allal’s letter'); u.addXP(how === 'clean' ? 30 : how === 'fixed' ? 20 : 8, 'wrote a letter');
    cafeObjective();
  }

  /* ---- job 6: Si Moha’s proverbs (meaning, idioms, culture) ---- */
  async function proverbs() {
    const u = U(); u.openDlg('moha'); await u.say('mo_hello', { react: '🧠' }); u.closeDlg();
    const opts = shuffle(CF.proverbs.map(p => p.a).concat([CF.proverbExtra]));
    const firstOk = new Set(), done = new Set(); let round = 0;
    while (done.size < CF.proverbs.length) {
      round++;
      await new Promise(resolve => {
        u.panel(`<h2>💬 Si Moha’s proverbs</h2><p class="note">Listen to each Moroccan proverb and choose the English proverb with the same meaning. One English proverb is extra!</p>
          <ol class="pv">${CF.proverbs.map((p, i) => `<li class="${done.has(i) ? 'done' : ''}"><button class="mini" data-p="${i}" title="Listen">🔊</button> <i>${esc(F.LINES[p.line][1].replace(/^We say: /, ''))}</i>${done.has(i) ? ' → <b>' + esc(p.a) + '</b> ✔' : `<select data-s="${i}"><option value="">— choose —</option>${opts.map(o => `<option>${esc(o)}</option>`).join('')}</select>`}</li>`).join('')}</ol>
          <button class="btn" id="pGo">Tell Si Moha ▸</button><div id="pFb"></div>`, true);
        $$('[data-p]').forEach(b => b.onclick = () => u.play(line(CF.proverbs[+b.dataset.p].line)));
        $('#pGo').onclick = () => { let bad = 0; $$('[data-s]').forEach(sel => { const i = +sel.dataset.s; if (sel.value === CF.proverbs[i].a) { done.add(i); if (round === 1) firstOk.add(i); } else bad++; });
          if (bad) { u.play(line('mo_bad')); u.toast('✘ ' + bad + ' not right yet — think about the meaning.'); } resolve(); };
      });
    }
    u.closePanel(); T.score.proverbs = [firstOk.size, CF.proverbs.length]; T.done.proverbs = true;
    u.openDlg('moha'); await u.say('mo_ok', { react: '🧓' }); u.closeDlg();
    pay(firstOk.size * 2, 'Si Moha’s proverbs'); u.addXP(firstOk.size * 5, 'proverbs');
    cafeObjective();
  }

  /* ---- the end of the café day: tea from high above, a clue, a cliff-hanger ---- */
  async function cafeEnd() {
    if (T.phase === 'end') return; T.phase = 'end';
    const u = U(); u.objective('Sixty dirhams! 🫙'); await sleep(500);
    await u.cine(true); W.setBeacon(null);
    W.place('you', 18.3, 12.7, Math.PI); W.actor('you').sitting = true;
    W.clearShot([23.4, 2.6, 15.6], [26.6, 1.7, 13], 1); await sleep(1000);
    u.openDlg('larbi'); await u.say('l_done', { react: '🍵' }); $('#dlg').hidden = true;
    W.act('larbi', 'pour', 3.2); await sleep(500); W.pour(true, 26.3, 13.15); SND.purr && SND.purr(2.2); await sleep(2600); W.pour(false);
    u.showTitle('Bsaha!', 'mint tea poured from high, the Fez way'); await sleep(2200);
    W.actor('you').sitting = false; W.place('you', 20.1, 14.4, Math.PI / 2);
    u.openDlg('thami'); W.dialogShot('thami');
    await u.youSay('Hajj Thami… my mother lost her gold bracelet. Did you hear anything?');
    await u.say('th_clue', { react: '🐈' }); addClue('thami');
    $('#dlg').hidden = true; u.openDlg(null); await u.say('x_thursday', { extra: '<p class="note">📱 Mama calls you</p>', react: '😱' });
    u.closeDlg(); u.showTitle('To be continued…', 'Thursday: Dar Chouafa 🔮'); await sleep(2600);
    WK.markDone('wed'); cafeResults();
  }
  function cafeResults() {
    const sc = T.score, s = S(), g = (k, d) => sc[k] || d;
    const o = g('orders', [0, 4]), c = g('change', [0, 4]), f = g('football', [0, 5]), r = g('ronda', [0, 6]), p = g('proverbs', [0, 5]);
    const rows = [['🍵 Orders <small>(listening)</small>', stars(o[0], o[1])], ['🔢 Change <small>(numbers)</small>', stars(c[0], c[1])], ['📺 Football <small>(listening)</small>', stars(f[0], f[1])], ['🃏 Ronda <small>(comparatives)</small>', stars(r[0], r[1])], ['✉️ Letter <small>(writing)</small>', sc.letter === 'clean' ? 3 : sc.letter === 'fixed' ? 2 : 1], ['💬 Proverbs <small>(meaning)</small>', stars(p[0], p[1])]];
    record('Café Yassine', { listening: [o[1] + f[1], o[0] + f[0]], vocabulary: [p[1], p[0]], grammar: [r[1], r[0]], reading: [c[1], c[0]], writing: [sc.letter ? 1 : 0, sc.letter === 'clean' ? 1 : 0] }, rows);
    const ach = []; if (o[0] === o[1]) ach.push('👂 Waiter’s ears'); if (r[0] === r[1]) ach.push('🃏 Ronda champion'); if (sc.letter === 'clean') ach.push('✉️ Letter to Canada'); if (s.wallet >= 70) ach.push('💰 Hard worker');
    resultsPanel('Café Yassine', 'Wednesday', rows, ach, ['a mint tea without sugar', 'Here’s your change: …', 'higher than · the highest', 'Dear Karim, … Love,', 'No pain, no gain'], 'thu', 'Thursday: Dar Chouafa');
  }

  WK._ = { line, shuffle, markText, record: (...a) => record(...a), resultsPanel: (...a) => resultsPanel(...a), addClue, talk, busy, T, esc, sleep, st, stars, paintClues };
  /* ---------------- shared: results + saved progress ---------------- */
  function record(mission, skills, rows) {
    const u = U(), s = S();
    try { const ses = window.Profile && Profile.session(), who = (ses && ses.name) || s.name;
      const starsSum = rows.reduce((a, r) => a + r[1], 0);
      window.Profile && Profile.recordCity(who, { mission, xp: s.xp, stars: starsSum, saved: 0, quests: Object.keys(T.done).length, sandals: 0, skills });
      const d = WK.progress(); d.res = d.res || {}; d.res[T.day] = { xp: s.xp, stars: starsSum, max: rows.length * 3 }; store.set(d);
    } catch (e) {}
    void u;
  }
  function resultsPanel(title, day, rows, ach, words, next, nextLabel) {
    const u = U(), s = S();
    u.saveReview(words, []);
    u.panel(`<h2>🎉 ${esc(day)} complete: ${esc(title)}</h2><p class="note">Level A2 → B1 · ${esc(s.name)}</p>
      <div class="res">${rows.map(r => `<span>${r[0]}</span><span class="stars">${st(r[1])}</span>`).join('')}</div>
      <p><b>${s.xp} XP</b>${day === 'Wednesday' ? ' · trip jar: <b>' + s.wallet + ' dh</b>' : ''}</p>
      ${ach.length ? '<h3>Achievements</h3><div>' + ach.map(a => '<span class="tag ok">' + esc(a) + '</span>').join('') + '</div>' : ''}
      <h3>Words & phrases from today</h3><div>${words.map(w => `<span class="tag ok">✔ ${esc(w)}</span>`).join('')}</div>
      <h3>🔎 The bracelet mystery</h3><p>${WK.progress().clues.map(c => esc(F.WEEK.clues[c])).join('<br>')}</p>
      ${nextLabel ? '<h3>Next</h3><div class="soon"><div><b>' + ({ wed: '☕', thu: '🔮', fri: '♨️', sat: '🚌' }[next] || '✨') + '</b>' + esc(nextLabel) + '</div></div>' : ''}
      <div class="row" style="margin-top:14px">${next ? `<button class="btn" id="nextDay">Go to ${({ tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday' })[next]} →</button>` : ''}<button class="btn ghost" id="again">↻ Play this day again</button><button class="btn ghost" id="explore">Keep exploring Fez</button><a class="btn ghost" href="farm/index.html">🌳 Farm</a></div>`, true);
    const nb = $('#nextDay'); if (nb) nb.onclick = () => { location.href = 'city.html?day=' + next; };
    $('#again').onclick = () => { location.href = 'city.html?day=' + T.day; };
    $('#explore').onclick = () => { u.closePanel(); u.cine(false); W.actor('you').sitting = false; };
  }
})();

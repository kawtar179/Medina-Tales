/* ==========================================================================
   Medina Tales: Fez — "A Week in Fez", part 2
   Thursday: Dar Chouafa (the rituals… and the trick) · Friday: the hammam · Saturday: the roof and the bus
   ========================================================================== */
(function () {
  'use strict';
  const F = window.FEZ, W = window.World, SND = window.Sound, WR = window.MFWriting;
  const WK = window.WEEK, K = WK._, T = K.T, U = () => window.FEZ_UI, S = () => U().S;
  const CH = F.CHOUAFA, HM = F.HAMMAM, FI = F.FINALE, C = F.CHARACTERS;
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const { line, shuffle, markText, esc, sleep, stars } = K;
  const words = t => (t.match(/[A-Za-zÀ-ÿ’']+/g) || []).length;

  /* ---------------- reusable activities ---------------- */
  // multiple choice, one question at a time; returns the number right at the first try
  async function mcq(title, items, opts) {
    opts = opts || {}; const u = U(); let first = 0;
    for (let i = 0; i < items.length; i++) {
      const it = items[i]; let tries = 0;
      const ok = await new Promise(resolve => {
        const order = shuffle(it.o.map((o, j) => j));
        u.panel(`<h2>${title} · ${i + 1} / ${items.length}</h2>${opts.intro ? '<p class="note">' + opts.intro + '</p>' : ''}<p class="qq">${esc(it.q)}</p>
          <div class="choices" id="mO">${order.map(j => `<button data-j="${j}">${esc(it.o[j])}</button>`).join('')}</div><div id="mFb"></div>`, true);
        if (opts.onShow) opts.onShow(i);
        $$('#mO button').forEach(b => b.onclick = () => {
          const j = +b.dataset.j;
          if (j === it.a) { b.classList.add('right'); $$('#mO button').forEach(x => x.disabled = true); SND.ding(); if (opts.good) opts.good(i);
            $('#mFb').innerHTML = '<p class="fb good">✔ ' + esc(it.why || 'Correct!') + '</p>'; setTimeout(() => resolve(tries === 0), it.why ? 1700 : 1000); }
          else { tries++; b.disabled = true; b.classList.add('nope'); if (opts.bad) opts.bad(i); $('#mFb').innerHTML = '<p class="fb bad">✘ Not that one.' + (it.why && tries >= 2 ? ' ' + esc(it.why) : '') + '</p>'; }
        });
      });
      if (ok) first++;
      if (opts.after) await opts.after(i, ok);
    }
    u.closePanel(); return first;
  }
  // put cards in order; returns true if right at the first try
  function orderPanel(title, intro, items) {
    const u = U();
    return new Promise(resolve => {
      let bag = shuffle(items.map((t, i) => ({ t, i }))), built = [], tries = 0;
      const draw = () => { $('#oB').innerHTML = built.map((x, k) => `<button class="tile on step" data-b="${k}">${k + 1}. ${esc(x.t)}</button>`).join('') || '<span class="note">Click the steps in the right order…</span>';
        $('#oG').innerHTML = bag.map((x, k) => `<button class="tile step" data-g="${k}">${esc(x.t)}</button>`).join('');
        $$('#oG .tile').forEach(b => b.onclick = () => { built.push(bag.splice(+b.dataset.g, 1)[0]); draw(); }); $$('#oB .tile').forEach(b => b.onclick = () => { bag.push(built.splice(+b.dataset.b, 1)[0]); draw(); }); $('#oGo').disabled = bag.length > 0; };
      u.panel(`<h2>${title}</h2><p class="note">${intro}</p><div class="tiles built col" id="oB"></div><div class="tiles col" id="oG"></div><div class="row" style="margin-top:8px"><button class="btn" id="oGo">Check ▸</button><button class="btn ghost" id="oClr">↺ Start again</button></div><div id="oFb"></div>`, true);
      $('#oClr').onclick = () => { bag = bag.concat(built); built = []; draw(); };
      $('#oGo').onclick = () => { if (built.every((x, k) => x.i === k)) { SND.ding(); u.closePanel(); return resolve(tries === 0); }
        tries++; const bad = built.findIndex((x, k) => x.i !== k); $('#oFb').innerHTML = '<p class="fb bad">✘ Not yet. ' + (tries >= 2 ? 'Step ' + (bad + 1) + ' should be: “' + esc(items[bad]) + '”' : 'Look at the words first, then, after that, next, finally.') + '</p>'; };
      draw();
    });
  }
  // a short writing task checked by content rules + the writing checker; resolves 'clean' | 'fixed' | 'helped'
  function writePanel(title, intro, placeholder, rules) {
    const u = U();
    return new Promise(resolve => {
      let attempts = 0;
      u.panel(`<h2>${title}</h2><p class="note">${intro}</p><div class="paper"><textarea id="wT" rows="5" spellcheck="false" placeholder="${esc(placeholder)}"></textarea></div>
        <div class="row" style="margin-top:8px"><button class="btn" id="wGo">Done ▸</button><span class="note" id="wN"></span></div><div id="wFb"></div>`, true);
      const ta = $('#wT'); ta.focus(); ta.oninput = () => $('#wN').textContent = words(ta.value) + ' words';
      $('#wGo').onclick = () => {
        const v = ta.value.trim(); if (!v) return; attempts++;
        const need = rules(v), r = WR.check(v.replace(/\n+/g, ' ')), real = r.issues.filter(x => !x.unsure);
        if (!need.length && !real.length) { u.closePanel(); return resolve(attempts === 1 ? 'clean' : 'fixed'); }
        let h = '';
        if (need.length) h += '<h3>📝 Still needed</h3><ul class="ilist">' + need.map(n => '<li>' + esc(n) + '</li>').join('') + '</ul>';
        if (real.length) h += '<h3>✍️ Check your English</h3>' + markText(v.replace(/\n+/g, ' '), r) + '<ul class="ilist">' + real.map(x => `<li><b>${esc(x.title)}:</b> ${x.s === x.e ? 'add “' + esc(x.to.trim()) + '”' : '“' + esc(x.from) + '” → “' + esc(x.to.trim() || '(remove)') + '”'}</li>`).join('') + '</ul>';
        if (attempts >= 2 && !need.length) h += '<p><button class="btn gold" id="wUse">Use the corrected version</button></p>';
        $('#wFb').innerHTML = h; const b = $('#wUse'); if (b) b.onclick = () => { u.closePanel(); resolve('helped'); };
      };
    });
  }
  const writeStars = w => w === 'clean' ? 3 : w === 'fixed' ? 2 : 1;
  function show(ids, on) { ids.forEach(id => W.show(id, on)); }
  function busy(id) { K.busy(id); }

  /* =====================================================================
     THURSDAY — DAR CHOUAFA
     ===================================================================== */
  const THU = WK.ext.thu = {
    people: () => ['mama', 'fatna', 'mimouna'],
    needs: id => (T.phase === 'go' && id === 'fatna'),
    onNpc(id) { if (T.phase === 'go' && id === 'fatna') { goChouafa(); return true; } if (id === 'mama') { K.talk('mama', 'm_th_ok'); return true; } busy(id); return true; },
    onZone(z) { if (T.phase === 'go' && z === 'alley') goChouafa(); },
    questsPanel() { U().panel(`<h2>📜 Thursday</h2><ul class="basket"><li><span>🔮 Go to Dar Chouafa with Aunt Fatna (the blue door in the alley)</span><span>${T.phase === 'end' ? '✅' : '⏳'}</span></li></ul><p class="note">Listen carefully to Lalla Mimouna… and keep your eyes open.</p>`); },
    start: thursday
  };
  async function thursday() {
    const u = U(), s = S(); s.step = 'chouafa'; s.wallet = 0; T.phase = 'home'; u.paintHUD();
    show(['fatna', 'mimouna', 'gnawa1', 'gnawa2', 'said'], true); W.place('fatna', -24.6, -3, -1.3);
    W.act('gnawa1', 'drum', 9999); W.act('gnawa2', 'pluck', 9999);
    await u.cine(true);
    W.place('you', -28.6, -1.2, -Math.PI / 2); W.setDawn(.9);
    W.shot([-20, 16, 14], [-27, 1, -2], .01); await sleep(60); W.clearShot([-23.8, 2.6, 2.4], [-26.8, 1.4, -2.6], 2); u.showTitle('Thursday', 'Aunt Fatna has an idea…'); await sleep(2300);
    u.openDlg('fatna'); W.dialogShot('fatna'); await u.say('f_th_arrive', { react: '🔮' });
    W.faceTo('you', -31.5, -4.9); W.dialogShot('mama'); await u.say('m_th_doubt', { react: '🙄' });
    W.faceTo('you', -24.6, -3); W.dialogShot('fatna'); await u.say('f_th_plumber', { react: '😤' });
    W.faceTo('you', -31.5, -4.9); W.dialogShot('mama'); await u.say('m_th_ok');
    const o = ['I’m not scared at all!', 'Do I really have to go?', 'Can Bechir come too?']; const k = await u.choose(o, 'What do you say?'); await u.youSay(o[k]);
    u.react(k === 2 ? 'mama' : 'fatna', k === 0 ? '💪' : k === 1 ? '😅' : '🙀');
    u.closeDlg(); u.showTitle('Later that night…', 'after dinner'); await sleep(1600);
    W.setNight(true); W.place('fatna', -16.6, .3, Math.PI); W.place('you', -18.5, .2, Math.PI / 2);
    await u.cine(false); T.phase = 'go';
    u.objective('Walk with Aunt Fatna to the blue door of Dar Chouafa (in the alley) 🔮', [-15.3, -.6]);
  }
  async function goChouafa() {
    if (T.phase !== 'go') return; T.phase = 'ritual';
    const u = U(); await u.cine(true); W.setBeacon(null);
    await Promise.all([W.npcWalk('you', [[-15.9, .4]], 2.5), W.npcWalk('fatna', [[-14.6, .5]], 2)]); W.faceTo('you', -15.3, -3); W.faceTo('fatna', -15.3, -3);
    W.shot([-13.4, 2.1, 3.4], [-15.3, 2, -2], 1); await sleep(1100);
    u.openDlg('fatna'); await u.say('f_th_door', { react: '🤫' }); $('#dlg').hidden = true;
    SND.creak && SND.creak(); await sleep(500); W.setOpen('chouafa', true); SND.gnawa && SND.gnawa(true, 76); W.chFX(.15, 0);
    // into the darkness
    W.shot([-15.3, 1.7, -1.2], [-15.3, 1.5, -9], 1.2);
    const w1 = W.npcWalk('you', [[-15.3, -2.6], [-15.3, -6.2], [-13.6, -7.4]], 1.6); await sleep(900); W.npcWalk('fatna', [[-15.3, -2.6], [-15.3, -6.2], [-11.4, -7.1]], 1.4); await w1;
    W.faceTo('you', -13.3, -10.2);
    W.shot([-14.6, 1.4, -6.2], [-13.3, 1.6, -11.6], 3.2); u.showTitle('Dar Chouafa', 'Lalla Mimouna sees everything…');
    for (let i = 1; i <= 8; i++) { W.chFX(.15 + i * .05, 0); await sleep(300); }
    W.act('mimouna', 'dance', 2.6); W.chFlare(); await sleep(1500);
    u.openDlg('mimouna'); W.dialogShot('mimouna'); await u.say('mi_welcome', { react: '🔮' });
    W.chFlare(); W.act('mimouna', 'throw', 1.2); await u.say('mi_alum', { react: '✨' });
    W.faceTo('you', -11.4, -7.1); W.dialogShot('fatna'); await u.say('f_th_amazed', { react: '😱' });
    // ritual 1: the future
    W.faceTo('you', -13.3, -12.2); W.dialogShot('mimouna'); await u.say('mi_r1', { react: '💨' }); $('#dlg').hidden = true;
    T.score.future = [await mcq('🔮 The smoke speaks', CH.future, { intro: 'Choose the right future form. The smoke warms up when you are right.', good: () => W.chFlare(), bad: () => U().play(line('mi_bad')) }), CH.future.length];
    u.addXP(T.score.future[0] * 5, 'future forms'); await u.say('mi_good', { react: '🔥' });
    // ritual 2: the mirror
    await u.say('mi_r2', { react: '🪞' }); $('#dlg').hidden = true;
    W.chMirror(true); W.clearShot([-11.2, 1.9, -8.4], [-9, 1.9, -10.3], 1); await sleep(900);
    T.score.mirror = [await mirror(), CH.mirror.length]; W.chMirror(false); u.addXP(T.score.mirror[0] * 6, 'questions to the mirror');
    // ritual 3: the dance with the invisible ones
    W.dialogShot('mimouna'); await u.say('mi_r3', { react: '💃' }); $('#dlg').hidden = true;
    SND.gnawa && SND.gnawa(true, 116); W.chFX(1, .5); W.act('mimouna', 'dance', 9999); W.spin('mimouna', 1.3); W.chFlare();
    W.clearShot([-10.2, 4.2, -5.8], [-13.3, 1.4, -10.6], 1.5); await sleep(2600);
    let d = .5;
    T.score.cond = [await mcq('💃 The dance of the invisible ones', CH.conditionals, { intro: 'Finish Lalla Mimouna’s instructions (first conditional: <b>If + present, … will + verb</b>).',
      good: () => { W.chFlare(); }, bad: () => U().play(line('mi_bad')),
      after: async (i) => { U().closePanel(); d = Math.min(1, d + .12); W.chFX(1, d); await sleep(1500);
        if (i === 2) { W.chShoe(true); W.shot([-11.9, .9, -11.3], [-13, .25, -13.7], .8); U().toast('👀 Something moved under the middle curtain…'); await sleep(2400); W.clearShot([-10.2, 4.2, -5.8], [-13.3, 1.4, -10.6], .8); await sleep(900); } } }), CH.conditionals.length];
    u.addXP(T.score.cond[0] * 5, 'conditionals');
    W.spin('mimouna', 0); W.act('mimouna', 'dance', .4); W.faceTo('mimouna', -13.6, -7.4); SND.gnawa && SND.gnawa(true, 84); W.chFX(.55, 0);
    u.openDlg('mimouna'); W.dialogShot('mimouna'); await u.say('mi_r3_done', { react: '😮‍💨' });
    // ritual 4: the prophecy scroll
    await u.say('mi_r4', { react: '📜' }); $('#dlg').hidden = true;
    T.score.prophecy = [await prophecy(), CH.prophecy.length]; u.addXP(T.score.prophecy[0] * 4, 'fact or guess');
    u.toast('🤔 How does she know about Hajj Thami’s glasses? You heard that at the café on Wednesday…');
    // ritual 5: the final prophecy … and the trick
    u.openDlg('mimouna'); W.dialogShot('mimouna'); W.chFlare(); await u.say('mi_final', { react: '💰' }); $('#dlg').hidden = true;
    T.score.trick = [await mcq('🕵️ Think like a detective', CH.trick, { intro: 'Don’t be fooled! Think about what you heard and saw.' }), CH.trick.length];
    u.addXP(T.score.trick[0] * 6, 'caught the trick');
    await reveal();
  }
  async function mirror() {
    const u = U(); let first = 0;
    for (const m of CH.mirror) {
      let tries = 0;
      await new Promise(resolve => {
        u.panel(`<h2>🪞 The magic mirror</h2><p class="note">The mirror only answers <b>perfect questions</b>: question word + verb + subject … <b>?</b></p><p class="qq">${esc(m.task)}</p>
          <div class="row"><input id="qIn" autocomplete="off" spellcheck="false" placeholder="Your question…"><button class="btn" id="qGo">Ask ▸</button></div><div id="qFb"></div>`, true);
        const inp = $('#qIn'); inp.focus();
        const go = async () => { const v = inp.value.trim(); if (!v) return;
          if (m.ok.test(v)) { inp.disabled = true; $('#qGo').disabled = true; W.chMirror(true); W.chFlare(); const L = line(m.answer); $('#qFb').innerHTML = '<p class="fb good">✔ The mirror glows…</p><p class="mirror-a">“' + esc(L.text) + '”</p>'; await u.play(L); await sleep(600); if (!tries) first++; resolve(); return; }
          tries++; u.play(line('mi_mirror_no'));
          $('#qFb').innerHTML = '<p class="fb bad">✘ ' + esc(questionHint(v)) + '</p>' + (tries >= 3 ? '<p class="note">Example: ' + esc(['Where is the bracelet?', 'Who took the bracelet?', 'When did the bracelet disappear?', 'Is the thief a person?'][CH.mirror.indexOf(m)]) + '</p>' : ''); };
        $('#qGo').onclick = go; inp.onkeydown = e => { if (e.key === 'Enter') go(); e.stopPropagation(); };
      });
    }
    u.closePanel(); return first;
  }
  function questionHint(v) {
    if (!/\?\s*$/.test(v)) return 'A question needs a question mark “?” at the end.';
    if (/^\s*(where|who|when)\s+(the|it|my|her|mama)\b/i.test(v) && !/\bdid\b/i.test(v)) return 'Word order! Question word + verb + subject: “Where IS the bracelet?”, “When DID it disappear?”';
    if (/^\s*(the|it|my|her)\b/i.test(v)) return 'Start with the question word (Where / Who / When) — or with “Is…?” for a yes/no question.';
    if (/\bdid\b.*\b(disappeared|took|went)\b/i.test(v)) return 'After “did”, use the base verb: “When did it disappear?” (not “disappeared”).';
    return 'Check what the mirror wants to know, and the order: question word + verb + subject … ?';
  }
  async function prophecy() {
    const u = U(), P = CH.prophecy; let first = 0; const done = new Set(); let round = 0;
    while (done.size < P.length) {
      round++;
      const ans = await new Promise(resolve => {
        u.panel(`<h2>📜 The prophecy scroll</h2><p class="note">Some sentences are <b>facts</b> (you can check them). Some are <b>guesses</b> (nobody can check them). Choose for each sentence.</p>
          <div class="scroll">${P.map((p, i) => `<div class="pl${done.has(i) ? ' done' : ''}"><span>${esc(p[0])}</span>${done.has(i) ? '<b>' + (p[1] === 'fact' ? '✔ FACT' : '✔ GUESS') + '</b>' : `<span class="fg"><label><input type="radio" name="p${i}" value="fact" style="width:auto"> fact</label><label><input type="radio" name="p${i}" value="guess" style="width:auto"> guess</label></span>`}</div>`).join('')}</div>
          <button class="btn" id="pGo">Check ▸</button>`, true);
        $('#pGo').onclick = () => { const a = {}; P.forEach((p, i) => { const c = $(`input[name=p${i}]:checked`); if (c) a[i] = c.value; }); resolve(a); };
      });
      let bad = 0; P.forEach((p, i) => { if (done.has(i)) return; if (ans[i] === p[1]) { done.add(i); if (round === 1) first++; } else bad++; });
      if (bad) { u.toast('✘ ' + bad + ' not right yet. Can you check it? Then it’s a fact.'); u.play(line('mi_bad')); }
    }
    u.closePanel(); return first;
  }
  async function reveal() {
    const u = U();
    W.chFX(.9, .4); SND.gnawa && SND.gnawa(true, 100);
    W.npcWalk('you', [[-13.3, -12.4]], 2); await sleep(900); W.faceTo('you', -13.3, -14);
    W.shot([-11.6, 1.8, -10.6], [-13.3, 1.2, -14], .8); await sleep(900);
    for (let k = 0; k <= 20; k++) { W.chReveal(k / 20); await sleep(40); }
    W.act('said', 'duck', 1.5);
    SND.gnawa && SND.gnawa(false); W.act('gnawa1', 'drum', .1); W.act('gnawa2', 'pluck', .1);
    u.openDlg('said'); await u.say('said_caught', { react: '😱' });
    W.chFX(0, 0); W.chShoe(false); u.react('gnawa1', '😂'); u.react('gnawa2', '🤣');
    W.faceTo('you', -13.3, -10); W.place('mimouna', -14.2, -11, .6); W.dialogShot('mimouna'); await u.say('mi_caught', { react: '😅' });
    W.dialogShot('fatna'); await u.say('f_th_shock', { react: '😤' });
    W.dialogShot('mimouna'); await u.say('mi_how', { react: '🧐' }); $('#dlg').hidden = true;
    const how = await writePanel('🕵️ How did you know?', 'Explain in 2–3 sentences. Use <b>because</b> and at least two things you noticed (the café, Hajj Thami’s glasses, the shoe under the curtain, the strings, the fan…).', 'I knew because…',
      v => { const n = []; if (!CH.how.because.test(v)) n.push('Use “because”.'); const keys = new Set((v.match(CH.how.keys) || []).map(x => x.toLowerCase())); if (keys.size < CH.how.minKeys) n.push('Give at least two clues (what you heard or saw).'); if (words(v) < 12) n.push('Write a little more (12 words or more).'); return n; });
    T.score.how = how; u.addXP(how === 'clean' ? 25 : how === 'fixed' ? 15 : 6, 'explained the trick');
    u.openDlg('mimouna'); await u.say('mi_respect', { react: '🐈' }); K.addClue('mimouna');
    await u.say('mi_money', { react: '💸' }); W.dialogShot('fatna'); await u.say('f_th_bye', { react: '😒' });
    u.closeDlg(); u.showTitle('To be continued…', 'Friday: the hammam ♨️'); await sleep(2600);
    W.setNight(false); WK.markDone('thu'); T.phase = 'end';
    const sc = T.score, rows = [['🔮 Future forms <small>(will · going to)</small>', stars(sc.future[0], sc.future[1])], ['🪞 Questions for the mirror', stars(sc.mirror[0], sc.mirror[1])], ['💃 If… will… <small>(conditionals)</small>', stars(sc.cond[0], sc.cond[1])], ['📜 Fact or guess <small>(reading)</small>', stars(sc.prophecy[0], sc.prophecy[1])], ['🕵️ Catching the trick', stars(sc.trick[0], sc.trick[1])], ['✍️ Your explanation', writeStars(sc.how)]];
    K.record('Dar Chouafa', { grammar: [sc.future[1] + sc.cond[1] + sc.mirror[1], sc.future[0] + sc.cond[0] + sc.mirror[0]], reading: [sc.prophecy[1], sc.prophecy[0]], listening: [sc.trick[1], sc.trick[0]], writing: [1, sc.how === 'clean' ? 1 : 0] }, rows);
    const ach = ['🔮 Nobody fools me']; if (sc.mirror[0] === sc.mirror[1]) ach.push('🪞 Perfect questions'); if (sc.cond[0] === sc.cond[1]) ach.push('💃 Danced with the invisible ones');
    K.resultsPanel('Dar Chouafa', 'Thursday', rows, ach, ['Something is going to happen.', 'I will light it.', 'Where is the bracelet?', 'When did it disappear?', 'If you close your eyes, …will…', 'fact ≠ guess'], 'fri', 'Friday: the hammam');
  }

  /* =====================================================================
     FRIDAY — THE HAMMAM (boys with Baba, girls with Mama)
     ===================================================================== */
  const R = () => { const m = S().g !== 'f'; return { m, parent: m ? 'hbaba' : 'hmama', nb: m ? 'habdellah' : 'hzineb', kes: m ? 'bouchaib' : 'hadda', s: m ? '_m' : '_f', p: m ? 'hb_' : 'hm_', k: m ? 'bo_' : 'ha_' }; };
  const FRI = WK.ext.fri = {
    people: () => { const r = R(); return [r.parent, r.nb, r.kes]; },
    needs(id) { const r = R(); if (T.phase !== 'tasks') return false; if (id === r.kes) return !T.done.steps || !T.done.rooms || !T.done.pairs; if (id === r.parent) return !T.done.requests; return false; },
    onNpc(id) { const r = R(); if (T.phase !== 'tasks') { busy(id); return true; }
      if (id === r.kes) { if (!T.done.steps) steps(); else if (!T.done.rooms) rooms(); else if (!T.done.pairs) pairs(); else K.talk(r.kes, r.k + 'later'); return true; }
      if (id === r.parent) { if (!T.done.requests) requests(); else K.talk(r.parent, r.p + 'yes'); return true; }
      if (id === r.nb) { K.talk(r.nb, r.m ? 'hab_yes' : 'hz_yes'); return true; }
      busy(id); return true; },
    questsPanel() { const ok = k => T.done[k] ? '✅' : '⏳', r = R(); U().panel(`<h2>📜 Friday at the hammam</h2><ul class="basket">
      <li><span>🧼 The hammam steps — ${esc(C[r.kes].name)}</span><span>${ok('steps')}</span></li><li><span>🙏 Ask politely — ${r.m ? 'Baba' : 'Mama'}</span><span>${ok('requests')}</span></li>
      <li><span>🌡️ Cold, warm, hot — ${esc(C[r.kes].name)}</span><span>${ok('rooms')}</span></li><li><span>👂 Similar words in the echo — ${esc(C[r.kes].name)}</span><span>${ok('pairs')}</span></li>
      <li><span>🗣️ Listen to the gossip (after everything else)</span><span>${ok('gossip')}</span></li></ul>`); },
    start: friday
  };
  async function friday() {
    const u = U(), s = S(), r = R(); s.step = 'hammam'; s.wallet = 0; T.phase = 'intro'; u.paintHUD();
    show([r.parent, r.nb, r.kes], true); W.setOpen('hammam', true); show(r.m ? ['abdellah'] : ['zineb', 'mama'], false);
    W.actor(r.parent).sitting = false; W.place(r.parent, -12.6, .6, Math.PI); W.place('you', -15.4, .5, Math.PI / 2); W.place(r.kes, -6, 9.4, Math.PI);
    await u.cine(true); W.shot([-10, 3, 6], [-14, 1.4, 1], .01); await sleep(80);
    W.clearShot([-11.4, 2.4, -1.6], [-14, 1.5, 1.6], 2); u.showTitle('Friday', r.m ? 'the hammam — men’s hours, with Baba' : 'the hammam — women’s hours, with Mama'); await sleep(2300);
    u.openDlg(r.parent); W.faceTo('you', -12.6, .6); W.dialogShot(r.parent); await u.say(r.p + 'go', { react: '🧼' }); $('#dlg').hidden = true;
    SND.creak && SND.creak();
    const w = W.npcWalk('you', [[-14, 1.2], [-14, 5], [-11.2, 7.6]], 2); await sleep(500); await W.npcWalk(r.parent, [[-14, 1.4], [-14, 5.2], [-10.6, 8.8], [-10.6, 10.4]], 2); await w;
    W.faceTo(r.parent, -10.6, 7); W.actor(r.parent).sitting = true;
    W.clearShot([-8.4, 2.8, 5.2], [-10, 1.2, 9.6], 2.2); u.showTitle('The Hammam', 'cold · warm · hot'); await sleep(2300);
    W.npcWalk(r.kes, [[-8.2, 8], [-10.2, 7.4]], 2.2).then(() => W.faceTo(r.kes, -11.2, 7.6));
    await sleep(1800); W.faceTo('you', -10.2, 7.4);
    u.openDlg(r.kes); W.dialogShot(r.kes); await u.say(r.k + 'hello', { react: '💪' }); u.closeDlg(); await u.cine(false);
    T.phase = 'tasks'; friObjective();
  }
  function friObjective() { const left = ['steps', 'requests', 'rooms', 'pairs'].filter(k => !T.done[k]).length; if (!left) return gossip(); U().objective(`Relax and help at the hammam (${4 - left}/4) · click people with “!” · 📜 list`, null); }
  async function steps() {
    const u = U(), r = R(); u.openDlg(r.kes); await u.say(r.k + 'steps', { react: '🧽' }); u.closeDlg();
    const ok = await orderPanel('🧼 The hammam, step by step', 'Put the steps in the right order. Look at the sequence words!', r.m ? HM.steps : HM.stepsF);
    T.score.steps = ok ? 3 : 2; T.done.steps = true; u.addXP(ok ? 15 : 8, 'hammam steps');
    u.openDlg(r.kes); await u.say(r.k + 'ok', { react: '👏' }); u.closeDlg(); friObjective();
  }
  async function requests() {
    const u = U(), r = R(); u.openDlg(r.parent); await u.say(r.p + 'req', { react: '🙏' }); u.closeDlg();
    let first = 0;
    for (const q of HM.requests) {
      let tries = 0; const who = q.who[r.m ? 'm' : 'f'];
      await new Promise(resolve => {
        u.panel(`<h2>🙏 Ask politely</h2><p class="qq">${esc(q[r.m ? 'm' : 'f'])}</p><p class="note">Use <b>Could you…, please?</b> · <b>Can you…, please?</b> · <b>Would you mind …ing?</b></p>
          <div class="row"><input id="rqIn" autocomplete="off" spellcheck="false" placeholder="Could you …, please?"><button class="btn" id="rqGo">Ask ▸</button></div><div id="rqFb"></div>`, true);
        const inp = $('#rqIn'); inp.focus();
        const go = () => { const v = inp.value.trim(); if (!v) return; const polite = HM.polite.test(v) && (/\bplease\b/i.test(v) || /\bwould you mind\b|\bcould you\b|\bwould you\b/i.test(v)), topic = q.key.test(v);
          if (polite && topic && !HM.rude.test(v)) { inp.disabled = true; SND.ding(); W.act(who, 'give', 1.2); u.play(line(q.yes[r.m ? 'm' : 'f'])); $('#rqFb').innerHTML = '<p class="fb good">✔ ' + esc(F.LINES[q.yes[r.m ? 'm' : 'f']][1]) + '</p>'; setTimeout(resolve, 1500); if (!tries) first++; return; }
          tries++;
          if (HM.rude.test(v) || !HM.polite.test(v)) { u.play(line(r.m ? 'x_rude' : 'x_rude_f')); $('#rqFb').innerHTML = '<p class="fb bad">✘ Too direct! Start with “Could you…” or “Can you…” and say “please”.</p>'; }
          else $('#rqFb').innerHTML = '<p class="fb bad">✘ Polite — good! But say exactly what you need.</p>'; };
        $('#rqGo').onclick = go; inp.onkeydown = e => { if (e.key === 'Enter') go(); e.stopPropagation(); };
      });
    }
    u.closePanel(); T.score.requests = [first, HM.requests.length]; T.done.requests = true; u.addXP(first * 5, 'polite requests'); friObjective();
  }
  async function rooms() {
    const u = U(), r = R(); u.openDlg(r.kes); await u.say(r.k + 'rooms', { react: '🌡️' }); u.closeDlg();
    T.score.rooms = [await mcq('🌡️ Cold, warm, hot', HM.rooms, { intro: 'Comparatives and superlatives in the hammam.' }), HM.rooms.length]; T.done.rooms = true; u.addXP(T.score.rooms[0] * 4, 'comparatives'); friObjective();
  }
  async function pairs() {
    const u = U(), r = R(); u.openDlg(r.kes); await u.say(r.k + 'pairs', { react: '🫧' }); u.closeDlg();
    W.act(r.kes, 'scrub', 9999); let first = 0;
    for (let i = 0; i < HM.pairs.length; i++) {
      const [w, opts] = HM.pairs[i], L = line('mp_' + w + r.s); let tries = 0;
      await new Promise(resolve => {
        const o = shuffle(opts);
        u.panel(`<h2>👂 Similar words · ${i + 1} / ${HM.pairs.length}</h2><p class="note">🎧 Listen (no subtitles). Which word did you hear?</p><div class="row"><button class="btn ghost" id="pL">🔊 Again</button><button class="btn ghost" id="pS">🐢 Slowly</button></div>
          <div class="choices big2" id="pO">${o.map(x => `<button data-w="${x}">${x}</button>`).join('')}</div><div id="pFb"></div>`, true);
        u.play(L); $('#pL').onclick = () => u.play(L); $('#pS').onclick = () => u.play(L, true);
        $$('#pO button').forEach(b => b.onclick = () => { if (b.dataset.w === w) { b.classList.add('right'); SND.ding(); $('#pFb').innerHTML = '<p class="fb good">✔ “' + esc(L.text) + '”</p>'; if (!tries) first++; setTimeout(resolve, 1300); } else { tries++; b.disabled = true; b.classList.add('nope'); } });
      });
    }
    W.act(r.kes, 'scrub', .2); u.closePanel(); T.score.pairs = [first, HM.pairs.length]; T.done.pairs = true; u.addXP(first * 4, 'similar sounds'); friObjective();
  }
  async function gossip() {
    if (T.phase === 'gossip' || T.phase === 'end') return; T.phase = 'gossip';
    const u = U(), r = R(); u.objective('Shh… listen to the grown-ups talking 🗣️'); await sleep(500);
    await u.cine(true); W.place('you', -9.9, 8.4, Math.PI * .9); W.faceTo(r.nb, -10.6, 10.4); W.faceTo(r.parent, -9.2, 10.4);
    W.clearShot([-7.6, 2, 7.2], [-9.9, 1.1, 10.4], 1.4); await sleep(1500);
    u.toast('🎧 Listening in noise: the water, the echo, everybody talking… catch the important details!');
    const ids = ['g1', 'g2', 'g3', 'g4'].map(g => g + r.s);
    u.openDlg(null);
    for (const id of ids) await u.say(id, { hide: true, react: id.startsWith('g3') ? '🐈' : '' });
    u.closeDlg();
    T.score.gossip = [await mcq('🗣️ What did they say?', HM.gossipQ, { intro: 'Answer from what you heard. (You can’t replay gossip — just like in real life!)' }), HM.gossipQ.length];
    T.done.gossip = true; u.addXP(T.score.gossip[0] * 5, 'listening in noise'); K.addClue('hammam');
    u.openDlg(r.parent); W.dialogShot(r.parent); await u.say(r.p + 'end', { react: '😌' }); u.closeDlg();
    u.showTitle('To be continued…', 'Saturday: the roof 🌅'); await sleep(2600);
    WK.markDone('fri'); T.phase = 'end';
    const sc = T.score, rows = [['🧼 Steps <small>(first, then, finally)</small>', sc.steps], ['🙏 Polite requests', stars(sc.requests[0], sc.requests[1])], ['🌡️ Comparatives', stars(sc.rooms[0], sc.rooms[1])], ['👂 Similar sounds', stars(sc.pairs[0], sc.pairs[1])], ['🗣️ Listening in noise', stars(sc.gossip[0], sc.gossip[1])]];
    K.record('The Hammam', { listening: [sc.pairs[1] + sc.gossip[1], sc.pairs[0] + sc.gossip[0]], grammar: [sc.rooms[1] + sc.requests[1], sc.rooms[0] + sc.requests[0]], reading: [1, sc.steps === 3 ? 1 : 0] }, rows);
    const ach = []; if (sc.requests[0] === sc.requests[1]) ach.push('🙏 The politest in Fez'); if (sc.pairs[0] === sc.pairs[1]) ach.push('👂 Golden ears');
    K.resultsPanel('The Hammam', 'Friday', rows, ach, ['First… then… after that… finally', 'Could you pass me the bucket, please?', 'hotter · the coldest · not as hot as', 'soap / soup · ship / sheep'], 'sat', 'Saturday: the roof and the bus');
  }

  /* =====================================================================
     SATURDAY — THE ROOF, THE BRACELET, THE BUS
     ===================================================================== */
  const SAT = WK.ext.sat = {
    people: () => ['mama', 'brahim', 'yassine', 'salma', 'anas'],
    needs: () => false,
    onNpc(id) { if (id === 'mama') { K.talk('mama', 'm_sa_dawn'); return true; } busy(id); return true; },
    questsPanel() { WK.cluesPanel(); },
    start: saturday
  };
  async function saturday() {
    const u = U(), s = S(); s.step = 'roof'; s.wallet = 0; T.phase = 'who'; u.paintHUD();
    await u.cine(true); W.setDawn(.35);
    W.place('you', -28.6, -1.6, -Math.PI * .75); W.actor('mama').act('stir', 4);
    W.shot([-22, 20, 18], [-27, 1, -4], .01); await sleep(80);
    { const t0 = performance.now(); W.clearShot([-24.4, 2.8, 1.8], [-30.6, 1.3, -4.4], 3); u.showTitle('Saturday', '6:00 — the last day of the week'); let k; while ((k = (performance.now() - t0) / 3500) < 1) { W.setDawn(.35 + k * .5); await sleep(60); } }
    u.openDlg('mama'); W.dialogShot('mama'); await u.say('m_sa_dawn', { react: '⏰' }); await u.say('m_sa_who', { react: '🕵️‍♀️' }); $('#dlg').hidden = true;
    const tries = await suspects();
    const why = await writePanel('🕵️ Explain it to Mama', 'Who took the bracelet, and why do you think so? Use <b>because</b> and at least two clues from the week (🔎).', 'I think … took it because …',
      v => { const n = []; if (!FI.explain.culprit.test(v)) n.push('Say who took it.'); if (!FI.explain.because.test(v)) n.push('Use “because”.'); const keys = new Set((v.match(FI.explain.keys) || []).map(x => x.toLowerCase())); if (keys.size < FI.explain.minKeys) n.push('Give at least two clues (the roof, something shiny, Hajj Thami’s glasses, the water tank, high places…).'); return n; });
    T.score.who = [tries ? 0 : 1, 1]; T.score.why = why; u.addXP((tries ? 5 : 15) + (why === 'clean' ? 20 : 10), 'solved the mystery');
    // up on the roof
    u.openDlg('mama'); await u.say('m_sa_climb', { react: '🪜' }); $('#dlg').hidden = true;
    await W.npcWalk('you', [[-23, -4.6], [-21, -7.8]], 2.4);
    W.shot([-17.2, 12.6, -5.2], [-21, 8.8, -11.2], 1.6); await sleep(500);
    W.onRoof('you', -24, -10.4, Math.PI / 2); W.onRoof('mama', -25.6, -10.6, Math.PI / 2); await sleep(1300);
    await W.npcWalk('you', [[-21.4, -11]], 1.2); W.faceTo('you', -19.4, -12.3);
    W.shot([-17.8, 10.4, -9], [-20, 8.75, -12], 1.4); await sleep(1500);
    W.roofCat('wake'); SND.meow && SND.meow(); await sleep(900);
    u.openDlg('mama'); await u.say('m_sa_found', { react: '💍' }); W.takeBracelet(); W.act('mama', 'cheer', 2); SND.ding();
    await u.say('m_sa_story', { react: '🥹' }); $('#dlg').hidden = true;
    const story = await writePanel('📖 Tell Mama the whole story', 'Write 3–5 sentences about your week. Use the past tense and sequence words: <b>first, then, after that, finally</b> (or the days: on Tuesday…).', 'First, on Tuesday, Yassine saw… Then…',
      v => { const n = [], seq = new Set((v.match(FI.story.seq) || []).map(x => x.toLowerCase())); if (seq.size < FI.story.minSeq) n.push('Use at least two sequence words (first, then, after that, finally…).'); if (!FI.story.bracelet.test(v)) n.push('Mention the bracelet.'); if (words(v) < FI.story.minWords) n.push('Write a little more (' + FI.story.minWords + ' words or more).'); return n; });
    T.score.story = story; u.addXP(story === 'clean' ? 30 : story === 'fixed' ? 20 : 8, 'told the story');
    u.openDlg('mama'); await u.say('m_sa_proud', { react: '❤️' }); u.money(10, 'the detective’s reward'); u.closeDlg();
    await busFinale();
  }
  function suspects() {
    const u = U();
    return new Promise(resolve => {
      let tries = 0;
      const draw = () => {
        u.panel(`<h2>🕵️ Who took the bracelet?</h2><p class="note">Think about the clues you collected (🔎). Then choose.</p>
          <ul class="basket">${WK.progress().clues.map(c => '<li><span>🔎 ' + esc(F.WEEK.clues[c]) + '</span></li>').join('') || '<li>You have no clues yet — think about what you know!</li>'}</ul>
          <div class="suspects">${FI.suspects.map(x => `<button class="sus" data-s="${x.id}"><b>${x.icon}</b>${esc(x.name)}</button>`).join('')}</div><div id="sFb"></div>`, true);
        $$('.sus').forEach(b => b.onclick = () => { const x = FI.suspects.find(q => q.id === b.dataset.s);
          if (x.id === FI.culprit) { SND.ding(); u.closePanel(); return resolve(tries); }
          tries++; b.disabled = true; b.classList.add('nope'); u.play(line('m_sa_wrong')); $('#sFb').innerHTML = '<p class="fb bad">✘ ' + esc(x.why) + '</p>'; });
      };
      draw();
    });
  }
  async function busFinale() {
    const u = U();
    u.showTitle('Saturday · 6:59', 'the school gate… no, the city gate!'); await sleep(1800);
    W.place('you', 23.6, .4, -Math.PI / 2); W.actor('you').g.position.y = 0;
    [['brahim', 25.4, -1.6], ['yassine', 26.4, 1.5], ['salma', 24.6, 2], ['anas', 26.9, -.4]].forEach(q => { W.actor(q[0]).sitting = false; W.place(q[0], q[1], q[2], -Math.PI / 2); W.faceTo(q[0], 23.6, .4); });
    await W.bus(true);
    W.clearShot([19.6, 2.4, 4.4], [27, 1.7, 0], 1.2); await sleep(1400);
    u.openDlg('brahim'); W.dialogShot('brahim'); await u.say('br_sa_bus', { react: '😲' });
    W.dialogShot('yassine'); await u.say('y_sa_bus', { react: '🤔' });
    const o = ['Yes! It was Bechir — the cat!', 'It’s a long story… but yes: Bechir!']; const k = await u.choose(o, 'What do you say?'); await u.youSay(o[k]);
    await u.say('y_sa_cat', { react: '🤩' }); W.dialogShot('salma'); await u.say('s_sa_bus', { react: '🪟' }); W.dialogShot('anas'); await u.say('an_sa_bus', { react: '🙂' });
    u.closeDlg(); await u.cine(true);
    W.shot([24, 4.5, 8], [31, 1.6, 0], 1.6);
    await Promise.all(['brahim', 'yassine', 'salma', 'anas', 'you'].map((id, i) => sleep(i * 300).then(() => W.npcWalk(id, [[29.8, 0], [32, .6]], 2.2)).then(() => W.show(id, false))));
    if (W.actor('you')) W.actor('you').g.visible = false;
    await W.bus(true, true);
    u.showTitle('The End', 'of your first week in Fez'); await sleep(2800);
    if (W.actor('you')) W.actor('you').g.visible = true;
    WK.markDone('sat'); T.phase = 'end';
    const sc = T.score, rows = [['🕵️ Found the thief', sc.who[0] ? 3 : 2], ['✍️ Explained with clues', writeStars(sc.why)], ['📖 Told the whole story', writeStars(sc.story)]];
    K.record('The Roof and the Bus', { writing: [2, (sc.why === 'clean' ? 1 : 0) + (sc.story === 'clean' ? 1 : 0)], reading: [1, sc.who[0]] }, rows);
    weekResults(rows);
  }
  function weekResults(rows) {
    const u = U(), d = WK.progress(), days = F.WEEK.days;
    u.panel(`<h2>🎉 Your week in Fez</h2><p class="note">${esc(S().name)} · Level A2 → B1</p>
      <div class="res">${rows.map(r => `<span>${r[0]}</span><span class="stars">${K.st(r[1])}</span>`).join('')}</div>
      <h3>The whole week</h3><div class="weekgrid">${days.map(x => { const r = d.res && d.res[x.id]; return `<div class="${d.done[x.id] ? 'ok' : ''}"><b>${x.icon}</b><span>${esc(x.name)}</span><small>${esc(x.place)}</small><i>${d.done[x.id] ? (r ? '★ ' + r.stars + ' / ' + r.max : '✔') : '—'}</i></div>`; }).join('')}</div>
      <h3>🔎 Case closed: the bracelet</h3><p>${d.clues.map(c => esc(F.WEEK.clues[c])).join('<br>')}<br><b>The thief: Bechir, Si Abdellah’s cat. The stash: behind your water tank. 🐈💍</b></p>
      <h3>Cast</h3><p class="note credits">${['mama', 'baba', 'abdellah', 'hamid', 'driss', 'zineb', 'hamza', 'emma', 'brahim', 'yassine', 'salma', 'anas', 'larbi', 'thami', 'allal', 'moha', 'jilali', 'kamal', 'fatna', 'mimouna', 'said', 'bouchaib', 'hadda'].map(id => C[id].icon + ' ' + esc(C[id].name)).join(' · ')} · 🐈 Bechir as himself</p>
      <div class="row" style="margin-top:14px"><button class="btn" id="wkAgain">↻ Play the week again</button><a class="btn ghost" href="farm/index.html">🌳 Visit the grandparents’ farm</a><a class="btn ghost" href="index.html">🏠 Home</a></div>`, true);
    $('#wkAgain').onclick = () => { location.href = 'city.html?day=mon'; };
  }
})();

/* ==========================================================================
   Medina Tales: Fez — DEMO v2 game logic
   Reusable dialogue system (say / choose / ask) + Mission 1 with bargaining,
   a tight budget, side quests, cut-scenes and Mama's legendary sandal.
   ========================================================================== */
(function () {
  'use strict';
  const F = window.FEZ, O = window.Order, B = window.Bargain, WR = window.MFWriting, V = window.Voice, W = window.World, SND = window.Sound;
  const C = F.CHARACTERS, M1 = F.MISSION1;
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const NUMW = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  const words = n => n < 20 ? NUMW[n] : n < 100 ? TENS[Math.floor(n / 10)] + (n % 10 ? '-' + NUMW[n % 10] : '') : 'one hundred' + (n % 100 ? ' and ' + words(n % 100) : '');
  const itemOf = key => { for (const s of Object.values(F.SHOPS)) if (s.items[key]) return s.items[key]; return null; };
  const P_ = (seller) => ({ hamid: 'h', zineb: 'z', hamza: 'k', driss: 'd' }[seller]);

  /* ---------------- state ---------------- */
  const S = window.FEZ_STATE = {
    name: 'Amine', g: 'm', day: 'mon', xp: 0, step: 'start', wallet: M1.money, basket: {}, log: [],
    memStars: 3, hints: 0, subtitlesShown: false, checks: 0, payFirstTry: 0, payTotal: 0, polite: 0,
    abdellah: null, hammamOk: null, writing: null, rejected: {}, seen: {}, saved: 0, deals: 0, sandals: 0,
    quests: { emma: 'new', sign: 'new', cat: 'locked' }, earned: 0, catFollowing: null, petted: 0, knowsDriss: false, knowsHamid: false
  };
  const XPMAX = 400;
  function addXP(n, why) { if (n > 0 && S.boost) n = Math.round(n * S.boost); S.xp += n; S.log.push([why, n]); paintHUD(); if (n > 0) { toast('+' + n + ' XP · ' + why); SND.ding(); } }
  let toastT; function toast(t) { const e = $('#toast'); e.textContent = t; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => e.hidden = true, 2800); }
  function paintHUD() {
    $('#hname').textContent = S.name; $('#xpbar').style.width = Math.min(100, S.xp / XPMAX * 100) + '%'; $('#xptext').textContent = 'A2→B1 · ' + S.xp + ' XP' + (S.boost ? ' · 📒 +50%' : ''); paintStars();
    $('#wallet').textContent = S.day === 'wed' ? '🫙 ' + S.wallet + ' / ' + (F.CAFE ? F.CAFE.goal : 60) + ' dh' : S.day === 'tue' ? '🏫 school day' : S.day === 'thu' ? '🔮 Thursday' : S.day === 'fri' ? '♨️ Friday' : S.day === 'sat' ? '💰 ' + S.wallet + ' dh · Saturday' : '💰 ' + S.wallet + ' dh'; $('#basketBtn').hidden = S.day !== 'mon'; $('#bcount').textContent = Object.values(S.basket).reduce((a, b) => a + (b.qty > 0 ? 1 : 0), 0);
    $('#hintBtn').hidden = !(S.step === 'shop' || S.step === 'fix'); $('#questBtn').hidden = S.step === 'start' || S.step === 'intro';
  }
  function objective(t, beacon) { $('#objtext').textContent = t; const o = $('#obj'); o.classList.remove('flash'); void o.offsetWidth; o.classList.add('flash'); if (beacon) W.setBeacon(beacon[0], beacon[1]); else W.setBeacon(null); }
  function money(n, why) { S.wallet += n; if (n > 0) { S.earned += n; SND.coin(); toast('+' + n + ' dh · ' + why); } else SND.coin(); paintHUD(); }

  /* ---------------- floating marks over heads ---------------- */
  const heads = $('#heads'); const marks = {};
  function mark(id, html, cls) { if (!marks[id]) { marks[id] = document.createElement('div'); heads.appendChild(marks[id]); } marks[id].className = cls; marks[id].innerHTML = html; }
  function react(id, emoji) { const d = document.createElement('div'); d.className = 'react'; d.textContent = emoji; d.dataset.who = id; heads.appendChild(d); setTimeout(() => d.remove(), 1900); }
  const PEOPLE = ['mama', 'abdellah', 'hamid', 'zineb', 'hamza', 'driss', 'emma'];
  function needs(id) {
    if (window.WEEK) { const r = WEEK.needs(id); if (r !== undefined) return r; }
    if (id === 'mama') return S.step === 'intro' || ((S.step === 'shop' || S.step === 'fix') && hasBasket() && W._zone === 'home');
    if (id === 'emma') return S.quests.emma !== 'done' && (S.step === 'shop' || S.step === 'fix');
    if (id === 'abdellah') return !!S.catFollowing;
    return false;
  }
  function frame() {
    const P = W.playerPos(); let near = null, nd = 3.6;
    const who = window.WEEK && WEEK.active() ? WEEK.people().concat(['mama']) : PEOPLE;
    Object.keys(marks).forEach(id => { if (!who.includes(id)) marks[id].hidden = true; });
    who.forEach(id => {
      if (!W.actor(id) || !W.actor(id).g.visible) { if (marks[id]) marks[id].hidden = true; return; }
      const pos = W.npcPos(id); const d = Math.hypot(pos.x - P.x, pos.z - P.z); const h = W.projectHead(id);
      const need = needs(id), showName = d < 13 && !inDlg;
      if (h && (need || showName)) { mark(id, need ? (id === 'emma' ? '?' : '!') : esc(C[id].name), need ? 'hmark' : 'hname'); marks[id].style.left = h.x + 'px'; marks[id].style.top = (h.y - (need ? 4 : 0)) + 'px'; marks[id].hidden = false; }
      else if (marks[id]) marks[id].hidden = true;
      if (d < nd) { nd = d; near = id; }
    });
    $$('.react').forEach(r => { const h = W.projectHead(r.dataset.who); if (h) { r.style.left = h.x + 'px'; r.style.top = (h.y - 30) + 'px'; } });
    const pr = $('#prompt'); pr.onclick = null;
    if (!inDlg && S.step !== 'start' && $('#panel').hidden) {
      if (near) { pr.hidden = false; pr.textContent = 'Press E or click ' + C[near].name + ' to talk'; }
      else if (W.isPoster() && S.day === 'mon') { pr.hidden = false; pr.textContent = 'Press E to read the poster'; }
      else if (W.isNotice && W.isNotice()) { pr.hidden = false; pr.textContent = 'Press E (or click here) to read the notice 📌'; pr.onclick = () => window.WEEK && WEEK.onNotice(); }
      else pr.hidden = true;
    } else pr.hidden = true;
    SND.update(P, W._zone, 1 / 60);
  }
  const hasBasket = () => Object.values(S.basket).some(b => b.qty > 0);

  /* ======================================================================
     DIALOGUE SYSTEM
     ====================================================================== */
  let inDlg = false, current = null;
  function openDlg(npc) { inDlg = true; W.lock(true); $('#bars').hidden = false; if (npc) W.dialogShot(npc); }
  function closeDlg() { inDlg = false; $('#dlg').hidden = true; $('#bars').hidden = true; W.lock(false); W.follow(); V.stop(); Object.keys(C).forEach(id => W.talking(id, false)); }
  function lineOf(id) { const L = F.LINES[id]; return { who: L[0], text: L[1], clips: [id], id }; }
  /* personal lines: {name} = the player's name, {hb} / {Hb} = habibi (boy) or habibti (girl) */
  const HB = () => S.g === 'f' ? 'habibti' : 'habibi';
  const fill = t => String(t == null ? '' : t).replace(/\{name\}/g, S.name).replace(/\{hb\}/g, HB()).replace(/\{Hb\}/g, HB().charAt(0).toUpperCase() + HB().slice(1));
  function personal(line) { if (!line || typeof line !== 'object' || !/\{(name|hb|Hb)\}/.test(line.text || '')) return line; return Object.assign({}, line, { text: fill(line.text), personal: true }); }
  const youIcon = () => S.g === 'f' ? '👧🏽' : '👦🏽';
  /* ---- the star shop: stars earned at the farm, spent in Fez (js/shop.js) ---- */
  const SH = window.StarShop;
  const shopName = () => (S.started ? S.name : (($('#pname') && $('#pname').value.trim().replace(/\s+/g, ' ').slice(0, 16)) || (window.Profile && Profile.session() && Profile.session().name) || ''));
  function dress() { if (W.setLook) W.setLook(S.g, SH ? SH.look(shopName(), S.g) : null); }
  function paintStars() { const e = $('#starN'); if (e && SH) e.textContent = SH.stars(shopName()); }
  function openShop() {
    if (!SH) return; if (inDlg && S.started) { toast('💬 Finish talking first, then visit the star shop.'); return; }
    SH.open({ panel: h => panel(h), toast, sound: () => SND.coin() }, { name: shopName(), g: S.g, inGame: !!S.started, onChange: () => { dress(); paintStars(); } });
  }
  async function play(line, slow) {
    line = personal(line);
    if (!line.text || (!(line.clips && line.clips.length) && !V.hasVoice() && !line.id)) return;
    const rep = $('#drep'); rep.classList.add('on'); W.talking(line.who, true);
    try { await V.say(Object.assign({}, line, { slow })); } catch (e) { if (!$('#dextra .nosound')) $('#dextra').insertAdjacentHTML('afterbegin', '<p class="note nosound">🔇 Sound could not play here — read the subtitles.</p>'); }
    rep.classList.remove('on'); W.talking(line.who, false);
  }
  function showSpeaker(who) {
    const c = C[who] || C.you; $('#dpor').textContent = who === 'you' ? youIcon() : c.icon; $('#dpor').style.setProperty('--c', c.color); $('#dname').textContent = who === 'you' ? S.name : c.name; $('#dname').style.setProperty('--c', c.color); $('#drole').textContent = who === 'you' ? '' : (c.role || '');
    $('#dlg').hidden = false;
  }
  async function say(line, opts) {
    opts = opts || {}; if (typeof line === 'string') line = lineOf(line); line = personal(line); current = line;
    showSpeaker(line.who); $('#dextra').innerHTML = opts.extra || ''; $('#dnext').hidden = opts.wait === false;
    const shown = fill(opts.display || line.text);
    $('#dtext').innerHTML = opts.hide ? '<span class="hidden">' + esc(shown) + '</span> <small class="note">(🎧 listen — no subtitles)</small>' : esc(shown);
    $('#drep').onclick = () => play(line); $('#dslow').onclick = () => play(line, true);
    if (opts.react) react(line.who, opts.react);
    const p = play(line, opts.slow);
    if (opts.wait === false) { await p; return; }
    if (opts.wire) opts.wire();
    await new Promise(r => { $('#dnext').onclick = () => r(); });
    V.stop();
  }
  function choose(options, prompt) {
    showSpeaker('you'); $('#dtext').innerHTML = esc(prompt || 'What do you say?'); $('#dnext').hidden = true;
    $('#drep').onclick = () => current && play(current); $('#dslow').onclick = () => current && play(current, true);
    $('#dextra').innerHTML = '<div class="choices">' + options.map((o, i) => `<button data-i="${i}">${esc(o)}</button>`).join('') + '</div>';
    return new Promise(r => $$('#dextra .choices button').forEach(b => b.onclick = () => r(+b.dataset.i)));
  }
  function ask(prompt, placeholder, buttons, extraHTML) {
    showSpeaker('you'); $('#dtext').innerHTML = esc(prompt); $('#dnext').hidden = true;
    $('#drep').onclick = () => current && play(current); $('#dslow').onclick = () => current && play(current, true);
    $('#dextra').innerHTML = (extraHTML || '') + `<div class="row"><input id="din" autocomplete="off" spellcheck="false" placeholder="${esc(placeholder || '')}"><button class="btn" id="dsend">Say it ▸</button></div><div class="row" style="margin-top:6px">${(buttons || []).map((b, i) => `<button class="btn ghost" data-b="${i}">${esc(b[0])}</button>`).join('')}</div>`;
    const inp = $('#din'); setTimeout(() => inp.focus(), 50);
    return new Promise(r => {
      const send = () => { if (inp.value.trim()) r({ text: inp.value.trim() }); else inp.focus(); };
      $('#dsend').onclick = send; inp.onkeydown = e => { if (e.key === 'Enter') send(); e.stopPropagation(); };
      $$('#dextra [data-b]').forEach(b => b.onclick = () => r({ btn: buttons[+b.dataset.b][1] }));
    });
  }
  /* the player speaks too: a boy's voice for habibi, a girl's voice for habibti */
  async function youSay(text) {
    text = fill(text); showSpeaker('you'); $('#dextra').innerHTML = ''; $('#dtext').textContent = '“' + text + '”'; $('#dnext').hidden = true; W.talking('you', true);
    let spoke = false;
    if (!V.muted && V.mode !== 'clips' && V.hasVoice()) { try { const r = await Promise.race([V.say({ who: S.g === 'f' ? 'you_f' : 'you_m', text }), sleep(1200 + text.length * 120).then(() => 'late')]); spoke = r !== 'late' && r !== 'muted'; if (r === 'late') V.stop(); } catch (e) {} }
    W.talking('you', false); await sleep(spoke ? 150 : 900);
  }
  function showTitle(a, b) { const t = $('#title'); t.innerHTML = esc(a) + '<small>' + esc(b) + '</small>'; t.hidden = false; t.style.animation = 'none'; void t.offsetWidth; t.style.animation = ''; setTimeout(() => t.hidden = true, 3500); }
  async function cine(on) { $('#bars').hidden = !on; W.lock(on); inDlg = on; if (!on) { W.follow(); } }

  /* ======================================================================
     OPENING CUT-SCENE + MAMA'S LIST
     ====================================================================== */
  async function intro() {
    S.step = 'intro'; $('#hud').hidden = false; paintHUD(); objective('Wake up — Mama is calling you');
    await cine(true);
    W.place('you', -34.1, 3.6, Math.PI / 2); W.actor('you').sitting = true; W.catPlace('bechir', -34.5, 1.6, 'home', .46, Math.PI / 2); W.actor('mama').act('stir', 9);
    W.setDawn(0); W.shot([40, 34, 40], [0, 4, -30], .01); await sleep(60);
    W.shot([-4, 26, 26], [-14, 2, -12], 5.5); showTitle('Fez', 'sunrise over the old medina');
    { const t0 = performance.now(); let k = 0; while ((k = (performance.now() - t0) / 5000) < 1) { W.setDawn(k); await sleep(60); } W.setDawn(1); }
    W.clearShot([-30.2, 2.2, 3.2], [-34.2, .9, 1.6], 1.6); await sleep(1700);    // the cat on the cushions
    SND.meow(); await sleep(900);
    W.clearShot([-29.4, 2.4, -2.2], [-32, 1.3, -5.2], 1.2); await sleep(1300);   // Mama cooking
    openDlg('mama'); W.dialogShot('mama');
    await say('m_wake', { react: '☀️' });
    W.actor('you').sitting = false; W.act('you', 'yawn', 2); await sleep(400);
    await W.npcWalk('you', [[-31.8, 2.6], [-30.4, -1.8]], 2); W.face('mama'); W.dialogShot('mama');
    await say('m_cat', { react: '🐈' });
    SND.meow(); W.act('mama', 'point', 1.4);
    // Bechir runs out of the riad and disappears into the medina
    runCatAway();
    await say('m_list', { hide: true, extra: '<p class="note">🧠 Memory challenge: Mama will NOT write the list. Listen carefully — there are no subtitles. You can replay with 🔊 and 🐢 while you are at home.</p>' });
    await say('m_money', { react: '💸' }); money(0);
    if (SH && SH.use(S.name, 'money')) money(20, 'your pocket money from the star shop 💰');
    while (true) {
      const k = await choose(['I’ve got it. I will remember everything!', 'Sorry Mama, can you say the list again, please?', 'What happens if I lose the money?', 'Show me the words (subtitles) — costs 1 memory ⭐'], 'Do you remember the list?');
      if (k === 0) break;
      if (k === 1) { await say('m_again'); await say('m_list', { hide: !S.subtitlesShown }); }
      if (k === 2) { await youSay('What happens if I lose the money?'); W.act('mama', 'sandal', 1.6); await say('m_lose_q', { react: '🩴' }); }
      if (k === 3) { if (!S.subtitlesShown) { S.subtitlesShown = true; S.memStars = Math.max(1, S.memStars - 1); toast('Subtitles on · −1 memory ⭐'); } await say('m_list'); }
    }
    await youSay('I’ve got it. I will remember everything!');
    await say('m_go', { react: '😄' });
    closeDlg();
    S.step = 'shop'; paintHUD();
    objective('Go to the souk with 85 dh. Remember the list — and bargain! 🧠🤝', [-1, 0]);
    toast('Click the ground to walk · WASD / arrows also work');
  }
  function runCatAway() { W.catGo && W.catGo('bechir', -17.5, 0); setTimeout(() => { W.catPlace('bechir', 26.2, -3.6, 'souk'); }, 4500); }

  /* ---- the chatty neighbour (distraction + a second message + the cat quest) ---- */
  async function neighbour(auto) {
    if (S.catFollowing) return deliverCat();
    if (S.abdellah && !auto) { openDlg('abdellah'); await say(S.quests.cat === 'active' ? 'a_cat_quest' : 'a_later'); closeDlg(); return; }
    if (S.abdellah) return;
    openDlg('abdellah'); react('abdellah', '👋');
    await say('a_hello');
    await say('a_message');
    let k = await choose(['Of course, Si Abdellah. I’ll tell her.', 'Sorry, could you repeat the message, please?', 'Cats? Hammam? Sorry, I’m in a hurry!']);
    if (k === 1) { await youSay('Sorry, could you repeat the message, please?'); await say('a_repeat'); S.polite++; addXP(5, 'polite question'); k = await choose(['Of course, Si Abdellah. I’ll tell her.', 'OK OK, bye!']); if (k === 1) k = 2; }
    if (k === 0) { await youSay('Of course, Si Abdellah. I’ll tell her.'); await say('a_polite', { react: '😊' }); S.abdellah = 'polite'; S.polite++; addXP(5, 'kind answer'); }
    else { await youSay(k === 2 ? 'Cats? Hammam? Sorry, I’m in a hurry!' : 'OK OK, bye!'); await say('a_rude', { react: '😤' }); S.abdellah = 'rude'; }
    await say('a_cat_quest', { react: '🐈' }); S.quests.cat = 'active';
    closeDlg();
    objective(S.step === 'fix' ? 'Fix the shopping at the souk' : 'Find the sellers in the souk. Remember the list (and Si Abdellah’s message)!', [-1, 0]);
  }
  /* ---- cats: pet them, or take one to Si Abdellah ---- */
  async function onCat(id) {
    if (inDlg) return; const cats = W.cats(), c = cats[id];
    if (S.quests.cat === 'active' && !S.catFollowing && id !== 'mimi') {
      openDlg(null); SND.meow(); react(id, '🐈');
      const k = await choose(['Pick up the cat and take it to Si Abdellah', 'Pet the cat', 'Leave it'], 'A cat looks at you. Is it Bechir? (Remember the poster!)');
      closeDlg();
      if (k === 0) { S.catFollowing = id; W.catFollow(id, true); toast('🐈 The cat follows you. Take it to Si Abdellah (in the little square).'); objective('Take the cat to Si Abdellah', [-7, -2.6]); return; }
      if (k === 2) return;
    }
    SND.meow(); setTimeout(() => SND.purr(2), 500); react(id, '❤️'); S.petted++; if (S.petted === 3) addXP(5, 'cat friend');
    toast('You pet ' + (c.name === 'Bechir' ? 'a ginger cat' : 'the ' + c.name) + '. Purrrr…');
  }
  async function deliverCat() {
    const id = S.catFollowing; openDlg('abdellah');
    if (id === 'bechir') {
      await say('a_cat_thanks', { react: '😭' }); W.catFollow(id, false); W.catPlace(id, -7.6, -3.3, 'alley'); S.catFollowing = null; S.quests.cat = 'done'; money(10, 'Bechir is home'); addXP(15, 'read the poster carefully');
    } else {
      await say('a_wrongcat', { react: '🙄' }); W.catFollow(id, false); S.catFollowing = null; S.wrongCats = (S.wrongCats || 0) + 1; toast('That was not Bechir! Read the poster at the souk entrance again.');
    }
    closeDlg();
  }

  /* ======================================================================
     SHOPS: ordering, listening to prices, bargaining
     ====================================================================== */
  function priceLine(seller, n) { return { who: seller, text: 'That’s ' + words(n) + ' dirhams, please.', clips: ['p_' + seller, 'n_' + seller + '_' + n, 'd_' + seller] }; }
  async function sayPrice(seller, n, reveal, slow) { await say(priceLine(seller, n), { display: reveal ? 'That’s ' + n + ' dirhams, please.' : 'That’s ■■ dirhams, please.', slow, extra: reveal ? '' : '<p class="note">🎧 Listen for the number.</p>' }); }
  function counterLine(seller, idPrefix, n) { const L = F.LINES[idPrefix]; const w = /[.!?]$/.test(L[1]) ? cap(words(n)) : words(n); return { who: seller, text: L[1] + ' ' + w + ' dirhams.', clips: [idPrefix, 'n_' + seller + '_' + n, 'u_' + seller] }; }
  function moodHTML(st, seller) { return `<div class="mood"><span class="face">${B.face(st.mood)}</span><div class="mbar"><i style="width:${st.mood}%"></i></div><small>${esc(C[seller].name)}’s mood</small></div>`; }

  async function shop(seller) {
    const P = P_(seller), SH = F.SHOPS[seller].items;
    openDlg(seller);
    if (seller === 'driss') S.knowsDriss = true; if (seller === 'hamid') S.knowsHamid = true;
    // exchanges after Mama's check
    const back = Object.entries(S.rejected).filter(([k]) => SH[k] && S.basket[k] && S.basket[k].from === seller);
    if (back.length) {
      await say(seller === 'hamid' ? 'h_exchange' : seller === 'zineb' ? 'z_exchange' : P + '_hello');
      back.forEach(([k, q]) => { const b = S.basket[k]; const refund = Math.round(b.paid / b.qty * q); b.qty -= q; b.paid -= refund; if (b.qty <= 0) delete S.basket[k]; delete S.rejected[k]; money(refund, 'refund'); });
      toast('Returned: ' + back.map(([k, q]) => O.describe(k, q, F.SHOPS)).join(', ') + ' · money refunded');
    } else await say(P + '_hello', { react: seller === 'driss' ? '😒' : '👋' });
    // side quest offer at Lalla Zineb
    if (seller === 'zineb') {
      const opts = ['(Order something)']; if (!S.seen.zinebSlow) opts.unshift('Sorry, could you speak more slowly, please?'); if (S.quests.sign !== 'done') opts.push('Do you need any help, Lalla Zineb?');
      let k = opts.length > 1 ? await choose(opts) : 0;
      if (opts[k].startsWith('Sorry')) { S.seen.zinebSlow = true; await youSay(opts[k]); await say('z_slow', { slow: true, react: '😅' }); S.polite++; addXP(5, 'asked politely to slow down'); const o2 = ['(Order something)']; if (S.quests.sign !== 'done') o2.push('Do you need any help, Lalla Zineb?'); k = o2.length > 1 ? await choose(o2) : 0; if (o2[k].startsWith('Do')) return signQuest(); }
      else if (opts[k].startsWith('Do')) return signQuest();
    }
    if (seller === 'hamza') await say('k_chebakia', { react: '🍯' });
    const order = {}; let saidPlease = false;
    while (true) {
      const ex = seller === 'hamza' ? 'e.g. “Three cookies, please.”' : seller === 'zineb' ? 'e.g. “A kilo of sugar, please.”' : 'e.g. “Two kilos of onions, please.”';
      const r = await ask('Tell ' + C[seller].name + ' what you want (and how much).', ex, [['✔ That’s all, thank you', 'done'], ['👀 Look at the stall', 'look']]);
      if (r.btn === 'look') { await say({ who: seller, text: seller === 'driss' ? 'Read the board.' : 'Look, here is what I have today.', clips: [] }, { extra: '<div class="stallgrid">' + Object.values(SH).map(it => `<div><b>${it.icon}</b>${esc(it.n)}${seller === 'driss' ? `<br><small>${it.price} dh / ${esc(it.unit)}</small>` : '<br><small>ask the price</small>'}</div>`).join('') + '</div>' }); continue; }
      const res = r.btn === 'done' ? { done: true, items: [], elsewhere: [], unknown: [] } : O.parseOrder(r.text, seller, F.SHOPS);
      if (r.text) { await youSay(r.text); if (/\bplease\b/i.test(r.text)) saidPlease = true; }
      if (res.done) break;
      if (res.ambiguousOil) { await say('z_whichoil'); const k = await choose(['Olive oil, please.', 'Sunflower oil, please.']); res.items.push({ key: k ? 'sunfloweroil' : 'oliveoil', qty: 1 }); }
      if (res.items.length) {
        res.items.forEach(it => order[it.key] = (order[it.key] || 0) + it.qty);
        const conf = res.items.map(it => O.describe(it.key, it.qty, F.SHOPS)).join(', ');
        react(seller, '👍');
        await say({ who: seller, text: cap(conf) + '. ' + F.LINES[P + '_more'][1], clips: [P + '_more'] });
        if (res.elsewhere.length) await say(P + '_notmine');
        continue;
      }
      if (res.elsewhere.length) { await say(P + '_notmine'); continue; }
      await say(P + '_huh', { react: '🤔' });
    }
    const keys = Object.keys(order);
    if (!keys.length) { await say(P + '_thanks'); closeDlg(); return; }
    const ask0 = Math.round(keys.reduce((a, k) => a + order[k] * SH[k].price, 0));
    let price = ask0, listened = false;
    // 1. hear the price (hidden), 2. pay it or bargain
    await sayPrice(seller, ask0, false);
    const canBargain = !!F.SHOPS[seller].bargain;
    let k = await choose(canBargain ? ['Pay (type the price you heard)', 'Bargain 🤝 — try to get a better price', '🔊 Hear the price again'] : ['Pay (type the price you heard)', 'Can I have a discount, please?', '🔊 Hear the price again'], 'What do you do?');
    while (k === 2) { await sayPrice(seller, ask0, false); k = await choose(canBargain ? ['Pay (type the price you heard)', 'Bargain 🤝 — try to get a better price', '🔊 Hear the price again'] : ['Pay (type the price you heard)', 'Can I have a discount, please?', '🔊 Hear the price again'], 'What do you do?'); }
    if (k === 1 && !canBargain) { await youSay('Can I have a discount, please?'); await say('k_fixed', { react: '🙅' }); k = 0; }
    if (k === 1) {
      const deal = await bargain(seller, ask0);
      if (deal === null) { closeDlg(); return; }                // walked away
      price = deal; listened = true;
    } else {
      S.payTotal++; let miss = 0;
      while (true) {
        const r = await ask('How much do you give? Type the price you heard.', 'e.g. 15', [['🔊 Price again', 'again'], ['🐢 Slowly', 'slow']]);
        if (r.btn) { await sayPrice(seller, ask0, miss >= 2, r.btn === 'slow'); continue; }
        const n = O.parseAmount(r.text); await youSay((n || r.text) + (n ? ' dirhams.' : ''));
        if (n === ask0) break;
        miss++; react(seller, n && n > ask0 ? '😲' : '🙃');
        await say(P + '_wrongpay'); await sayPrice(seller, ask0, miss >= 2, true);
      }
      if (!miss) { S.payFirstTry++; addXP(8, 'understood the price'); }
      listened = true;
    }
    void listened;
    if (price > S.wallet) {
      await say(seller === 'zineb' ? 'z_broke' : seller === 'hamza' ? 'k_broke' : { who: seller, text: 'You only have ' + S.wallet + ' dirhams? Then come back with more money, my friend.', clips: [P + '_huh'] }, { react: '😕' });
      closeDlg(); needMoney(); return;
    }
    money(-price); keys.forEach(kk => { const b = S.basket[kk] || (S.basket[kk] = { qty: 0, paid: 0, from: seller }); b.qty += order[kk]; b.paid += Math.round(price * (order[kk] * SH[kk].price) / ask0); b.from = seller; });
    if (saidPlease) S.polite++;
    paintHUD(); await say(P + '_thanks', { react: '😊' });
    closeDlg();
    if (S.step === 'shop' || S.step === 'fix') objective(nextHint(), null);
  }
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  function remainingCost() { // what the missing items would cost at normal prices
    let c = 0; M1.list.forEach(r => { const have = S.basket[r.item] ? S.basket[r.item].qty : 0; if (have < r.qty) c += (r.qty - have) * (r.item === 'tomatoes' || r.item === 'potatoes' ? F.SHOPS.driss.items[r.item].price : itemOf(r.item).price); }); return c;
  }
  function needMoney() { objective('You don’t have enough money! Help people in the souk to earn some (📜 Quests) — or Mama’s sandal is waiting… 🩴', null); }
  function nextHint() {
    const have = M1.list.filter(r => S.basket[r.item] && S.basket[r.item].qty >= r.qty).length;
    if (S.wallet < remainingCost() && have < M1.list.length) return 'Careful: you may not have enough money for everything. Bargain — or earn money with side quests (📜).';
    if (Object.keys(S.basket).length >= 5) return 'Do you have everything? Go home and show Mama the basket.';
    return 'Keep shopping — and keep bargaining! (' + S.wallet + ' dh left)';
  }

  /* ---- the bargaining conversation ---- */
  async function bargain(seller, ask0) {
    const P = P_(seller), cfg = F.SHOPS[seller].bargain;
    const st = B.create(seller, ask0, cfg, { knowsCompetitor: seller === 'driss' ? S.knowsHamid : S.knowsDriss });
    let first = true;
    while (true) {
      const tips = `<details class="tips"><summary>💡 Useful phrases</summary><ul>
        <li>“That’s a bit expensive. Could you do <b>20</b> dirhams, please?”</li><li>“What about <b>18</b>? It’s for my mother.”</li>
        <li>“Your tomatoes look really fresh!”</li><li>“${seller === 'driss' ? 'Ba Hamid' : 'Moulay Driss'} sells them for less.” <small>(only works if it’s true!)</small></li><li>“I’m Khadija’s ${S.g === 'f' ? 'daughter' : 'son'}.”</li></ul></details>`;
      const r = await ask(first ? 'Make an offer in a full English sentence (a number alone is rude!).' : 'Your answer?', 'e.g. “Could you do 20 dirhams, please?”', [['🤝 OK, I accept your price', 'accept'], ['🚶 Walk away', 'walk']], moodHTML(st, seller) + tips);
      first = false;
      if (r.btn === 'accept') { await youSay('OK, I accept your price.'); await say(P + '_accept', { react: '🤝' }); finishDeal(st, st.current); return st.current; }
      if (r.btn === 'walk') {
        await youSay('Hmm… I think I’ll look somewhere else.'); W.act('you', 'shrug', 1.2);
        const w = B.walkAway(st);
        if (w.ev === 'callback') { await say(counterLine(seller, P + '_callback', w.price), { react: '🏃' }); const k = await choose(['OK, deal! (' + w.price + ' dh)', 'No, thank you. Goodbye.']); if (k === 0) { await youSay('OK, deal!'); await say(P + '_accept', { react: '🤝' }); finishDeal(st, w.price); return w.price; } }
        await say(P + '_letgo', { react: '👋' }); return null;
      }
      await youSay(r.text);
      const res = B.offer(st, r.text, F.BARGAIN_WORDS);
      if (res.tags.includes('rude')) react('you', '😬');
      // the seller's reaction
      if (res.tags.includes('family')) await say(P + '_family', { react: '🥹' });
      else if (res.tags.includes('competitor')) await say(P + '_competitor', { react: '😤' });
      else if (res.tags.includes('bluff')) await say({ who: seller, text: 'Really? Did you see his prices with your own eyes? I don’t think so, my friend.', clips: [P + '_huh'] }, { react: '🤨' });
      else if (res.tags.includes('compliment')) await say(P + '_compliment', { react: '😊' });
      switch (res.ev) {
        case 'accept': await say(P + '_accept', { react: '🤝' }); finishDeal(st, res.price); return res.price;
        case 'counter': await say(counterLine(seller, P + '_counter', res.price), { react: B.face(st.mood) }); break;
        case 'final': await say(counterLine(seller, P + '_final', res.price), { react: '✋' }); break;
        case 'insult': await say(P + '_insult', { react: '😡' }); break;
        case 'number': await say(P + '_number', { react: '🙄' }); break;
        case 'more_than': await say(P + '_more_than', { react: '😂' }); await sayPrice(seller, ask0, false); break;
        case 'talk': if (!res.tags.length) await say({ who: seller, text: 'So? How much do you want to pay?', clips: [P + '_more'] }); else if (st.current < ask0) await say(counterLine(seller, P + '_counter', st.current)); break;
      }
    }
  }
  function finishDeal(st, price) { const saved = st.ask - price; S.saved += saved; S.deals++; if (saved > 0) addXP(Math.min(25, 5 + saved * 2), 'bargained ' + saved + ' dh off'); if (st.mood >= 60) S.polite++; }

  /* ======================================================================
     SIDE QUESTS (earn money when you run out)
     ====================================================================== */
  async function emmaQuest() {
    if (S.quests.emma === 'done') { openDlg('emma'); await say('e_later', { react: '😊' }); closeDlg(); return; }
    openDlg('emma'); await say('e_help', { react: '🗺️' });
    const map = `<svg class="map" viewBox="0 0 320 150" role="img" aria-label="Map of the souk"><rect x="0" y="0" width="320" height="150" rx="10" fill="#f3e6cf"/>
      <rect x="10" y="20" width="300" height="90" rx="6" fill="#e3cfa8"/><text x="160" y="16" font-size="11" text-anchor="middle" fill="#6f5a48">north: stalls (Ba Hamid, babouches, Lalla Zineb, spices)</text>
      <circle cx="150" cy="70" r="10" fill="#1d7a5a"/><text x="150" y="92" font-size="10" text-anchor="middle" fill="#2b1d14">fountain</text>
      <rect x="140" y="110" width="24" height="38" fill="#e3cfa8"/><text x="152" y="146" font-size="10" text-anchor="middle" fill="#7a4325">FERRAN ↓</text>
      <circle cx="285" cy="62" r="7" fill="#c0503a"/><text x="285" y="52" font-size="10" text-anchor="middle" fill="#c0503a">Emma (you)</text><text x="300" y="80" font-size="9" fill="#1d5fa8">gate</text>
      <text x="20" y="70" font-size="10" fill="#6f5a48">← to the alley</text></svg>`;
    let errors = 0;
    for (const step of F.DIRECTIONS) {
      while (true) {
        showSpeaker('you');
        const k = await chooseWith(step.options, step.q + ' (Give Emma directions. Emma is facing the fountain.)', map);
        await youSay(step.options[k]);
        if (k === step.a) { W.act('you', 'point', 1); break; }
        errors++; await say('e_wrong', { react: '🤔' });
      }
    }
    await say('e_thanks', { react: '😃' }); money(20, 'Emma’s tip'); addXP(errors ? 10 : 20, errors ? 'gave directions' : 'perfect directions');
    await say('e_msemen_q');
    for (let tries = 0; tries < 3; tries++) {
      const r = await ask('Explain msemen to Emma in one or two sentences.', 'e.g. “It’s a …”', [], '<p class="note">Tip: what does it look like? When do people eat it? With what?</p>');
      await youSay(r.text);
      const real = WR.check(r.text).issues.filter(x => !x.unsure && x.cat !== 'punctuation');
      const ok = /\b(pancake|crepe|bread|flat|flatbread|breakfast|butter|honey|dough|fried|thin|square|layers?|tea)\b/i.test(r.text) && r.text.split(/\s+/).length >= 4;
      if (ok && !real.length) { await say('e_msemen_ok', { react: '🤤' }); addXP(15, 'explained msemen'); break; }
      if (ok && tries === 2) { await say('e_msemen_ok'); addXP(5, 'explained msemen'); break; }
      await say('e_msemen_bad', { extra: real.length ? '<p class="note">✍️ ' + real.map(x => esc(x.title) + ': “' + esc(x.from || '…') + '” → “' + esc(x.to.trim()) + '”').join(' · ') + '</p>' : '<p class="note">Say what it is (a kind of…) and when people eat it.</p>' });
    }
    closeDlg(); S.quests.emma = 'done';
    W.npcWalk('emma', [[13, 3], [12.5, 10], [12.5, 15.4]], 1.6);
    objective(nextHint());
  }
  function chooseWith(options, prompt, extra) { const p = choose(options, prompt); $('#dextra').insertAdjacentHTML('afterbegin', extra); return p; }
  async function signQuest() {
    await youSay('Do you need any help, Lalla Zineb?'); await say('z_sign_ask', { react: '🙏' }); closeDlg();
    let attempts = 0;
    panel(`<h2>🪧 Lalla Zineb’s sign</h2><p class="note">Correct the English. Keep the same information (prices, days, hours). Then press “Give it to Lalla Zineb”.</p>
      <div class="signbox">${esc(F.SIGN_TEXT).replace(/\n/g, '<br>')}</div><textarea id="sgn" rows="5" spellcheck="false">${esc(F.SIGN_TEXT)}</textarea>
      <div class="row" style="margin-top:8px"><button class="btn" id="sgo">Give it to Lalla Zineb ▸</button></div><div id="sfb"></div>`, true);
    $('#sgo').onclick = async () => {
      const t = $('#sgn').value; attempts++;
      const lower = t.toLowerCase();
      const r = WR.check(t.replace(/\n/g, ' ')); const real = r.issues.filter(x => !x.unsure && !/Capital letter/.test(x.title));
      const facts = [[/eggs?/, 'eggs'], [/\b(2|two)\b/, 'the price (2 dirhams)'], [/olive oil/, 'olive oil'], [/every day|daily|7 days/, 'every day'], [/\b8\b|eight/, 'the hours (8 to 8)'], [/welcome/, 'tourists are welcome'], [/english/, 'we speak English']];
      const lost = facts.filter(f => !f[0].test(lower)).map(f => f[1]);
      const old = ['everydays', 'more better', 'tourist is welcome', 'we speaks', '2 dirham each'].filter(x => lower.includes(x));
      if (!real.length && !lost.length && !old.length) { closePanel(); openDlg('zineb'); await say('z_sign_ok', { react: '🥰' }); closeDlg(); money(15, 'Lalla Zineb’s sign'); addXP(attempts === 1 ? 25 : 15, 'corrected the sign'); S.quests.sign = 'done'; objective(nextHint()); return; }
      $('#sfb').innerHTML = '<p class="fb bad">Lalla Zineb’s son says: not yet!</p><ul class="ilist">' + old.map(x => '<li>“' + esc(x) + '” is still wrong.</li>').join('') + real.map(x => '<li><b>' + esc(x.title) + ':</b> “' + esc(x.from || '…') + '” → “' + esc(x.to.trim() || '(remove)') + '”</li>').join('') + lost.map(x => '<li>Don’t forget: ' + esc(x) + '.</li>').join('') + '</ul>';
    };
  }
  function questsPanel() {
    const st = q => S.quests[q] === 'done' ? '✅ done' : S.quests[q] === 'locked' ? '🔒 not found yet' : '⏳ to do';
    panel(`<h2>📜 Side quests</h2><p class="note">Help people in the souk to earn money (and XP). You have <b>${S.wallet} dh</b>.</p>
      <ul class="basket"><li><span>🗺️ The lost tourist — find Emma near the blue gate</span><span>+20 dh · ${st('emma')}</span></li>
      <li><span>🪧 Lalla Zineb’s English sign — ask her if she needs help</span><span>+15 dh · ${st('sign')}</span></li>
      <li><span>🐈 Where is Bechir? — read the poster at the souk entrance</span><span>+10 dh · ${st('cat')}</span></li></ul>`);
  }

  /* ---- memory hint ---- */
  async function hint() {
    if (!(S.step === 'shop' || S.step === 'fix')) return;
    const tea = SH && SH.use(S.name, 'tea');
    if (!tea) { S.hints++; S.memStars = Math.max(1, S.memStars - 1); }
    const m = $('#memo'); m.hidden = false; let n = 4;
    const draw = () => m.innerHTML = '<span class="count">' + n + '</span>' + M1.list.map(x => '• ' + esc(x.say)).join('<br>');
    draw(); toast(tea ? '🍵 Memory mint tea: a free hint!' : '💡 Hint used · −1 memory ⭐');
    while (n > 0) { await sleep(1000); n--; draw(); }
    m.hidden = true;
  }

  /* ======================================================================
     MAMA CHECKS THE BASKET (+ the sandal)
     ====================================================================== */
  function judge() {
    const Bq = k => (S.basket[k] ? S.basket[k].qty : 0); const p = { problems: [], rejected: {} };
    if (Bq('coriander') && Bq('parsley') < 1) { p.problems.push('m_coriander'); p.rejected.coriander = Bq('coriander'); }
    if (Bq('sunfloweroil') && Bq('oliveoil') < 1) { p.problems.push('m_sunflower'); p.rejected.sunfloweroil = Bq('sunfloweroil'); }
    let missing = false, qty = false;
    M1.list.forEach(r => { const have = Bq(r.item); if (!have) { if (!(r.item === 'parsley' && Bq('coriander')) && !(r.item === 'oliveoil' && Bq('sunfloweroil'))) missing = true; } else if (have !== r.qty) { if (have < r.qty) missing = true; else { qty = true; p.rejected[r.item] = have - r.qty; } } });
    if (missing) p.problems.push('m_missing'); if (qty) p.problems.push('m_qty');
    p.extra = Object.keys(S.basket).some(k => !M1.list.some(r => r.item === k) && k !== 'coriander' && k !== 'sunfloweroil' && S.basket[k].qty > 0);
    p.missing = missing;
    return p;
  }
  async function mama() {
    if (S.step === 'intro' || S.step === 'start') return;
    openDlg('mama');
    if (S.step === 'done' || S.step === 'write') { await say(S.step === 'write' ? 'm_write' : 'm_end'); closeDlg(); if (S.step === 'write') writeToDad(); return; }
    if (!hasBasket()) { await say('m_notyet', { react: '🙄' }); closeDlg(); return; }
    await say('m_back', { react: '🧐' });
    S.checks++; const j = judge();
    // the sandal: things are missing AND there is not enough money left to buy them
    if (j.missing && S.wallet < remainingCost()) { await sandalScene(); }
    if (j.problems.length) {
      for (const p of j.problems) await say(p, { react: p === 'm_coriander' ? '🤦‍♀️' : p === 'm_sunflower' ? '😱' : '🤔' });
      if (j.extra) await say('m_extra');
      S.rejected = j.rejected; S.memStars = Math.max(1, S.memStars - 1);
      closeDlg(); S.step = 'fix'; paintHUD();
      if (S.wallet < remainingCost()) needMoney(); else objective('Mama found a problem! Go back to the souk and fix the shopping. Think: what did she really ask for?', [-1, 0]);
      return;
    }
    if (j.extra) await say('m_extra');
    await say(S.checks === 1 ? 'm_perfect' : 'm_fixed', { react: '❤️' });
    addXP(S.checks === 1 ? Math.max(15, 60 - S.hints * 10 - (S.subtitlesShown ? 10 : 0)) : 20, S.checks === 1 ? 'perfect shopping from memory' : 'shopping fixed');
    if (S.wallet >= 5) { await say('m_change', { react: '🤑' }); addXP(10 + S.wallet, 'money saved: ' + S.wallet + ' dh'); }
    await say('m_neighbour');
    const opts = M1.hammam.options; const k = await choose(opts, M1.hammam.q + ' (Si Abdellah’s message)');
    await youSay(opts[k]); S.hammamOk = k === M1.hammam.a;
    if (S.hammamOk) { await say('m_hammam_ok', { react: '😊' }); addXP(15, 'remembered the message'); } else await say('m_hammam_bad', { react: '😅' });
    S.step = 'write'; paintHUD();
    await say('m_write');
    closeDlg(); writeToDad();
  }
  async function sandalScene() {
    S.sandals++;
    await say('m_broke', { react: '😳' });
    W.act('mama', 'sandal', 1.4); await say('m_sandal', { react: '🩴' });
    $('#dlg').hidden = true;
    const m = W.npcPos('mama'), p = W.playerPos();
    W.shot([(m.x + p.x) / 2 + 1, 4.5, (m.z + p.z) / 2 + 7], [(m.x + p.x) / 2, 1.2, (m.z + p.z) / 2], .6); await sleep(700);
    W.act('mama', 'throw', 1.2); await sleep(650);
    W.act('you', 'duck', 1.6);
    await W.throwSandal([m.x, 1.8, m.z], [-27, .7, .5], 1.5);
    react('mimi', '🙀'); await sleep(900);
    W.dialogShot('mama');
    await say('m_sandal_after', { react: '😤' });
    addXP(0, 'survived the sandal'); toast('🩴 You dodged the legendary sandal! Now earn money in the souk (📜 Quests).');
  }

  /* ---- writing: a message to Dad ---- */
  function writeToDad() {
    objective('Write a message to Baba (your father)');
    const bought = Object.keys(S.basket).filter(k => S.basket[k].qty > 0);
    let attempts = 0;
    panel(`<h2>📱 Message to Baba</h2><p class="note">Tell him <b>what you bought</b> (at least 3 things) and <b>ask him to come home for lunch at one o’clock</b>. Bonus: tell him how you bargained! Write 2–4 sentences.</p>
      <div class="phone"><div class="top">👨🏽 <b>Baba</b> <small style="opacity:.8">at the shop</small></div><div id="chat"><div class="bub">Salam! Is everything OK at home? 🙂</div></div>
      <textarea id="msg" rows="3" placeholder="Hi Baba! I bought …" spellcheck="false"></textarea><div class="row" style="margin-top:8px"><button class="btn" id="msend">Send ▸</button><span class="note" id="mcount"></span></div></div><div id="mfb"></div>`, true);
    const ta = $('#msg'); ta.oninput = () => $('#mcount').textContent = (ta.value.match(/[A-Za-z’']+/g) || []).length + ' words'; ta.focus();
    $('#msend').onclick = () => {
      const txt = ta.value.trim(); if (!txt) return ta.focus();
      attempts++;
      const r = WR.check(txt); const real = r.issues.filter(x => !x.unsure);
      const low = txt.toLowerCase();
      const named = bought.filter(k => itemOf(k).words.some(w => new RegExp('\\b' + w.replace(' ', '\\s+') + '\\b').test(low)) || (k === 'bread' && /\bloa(f|ves)\b/.test(low)));
      const need = [];
      if (named.length < Math.min(3, bought.length)) need.push('Tell him what you bought — name at least 3 things (you named ' + named.length + ').');
      if (!/\b(1|one|13)\b|1 ?pm|1:00|one o.?clock/.test(low)) need.push('Say the time: one o’clock.');
      if (!/\b(come|back|home|lunch)\b/.test(low)) need.push('Ask him to come home for lunch.');
      let h = '';
      if (real.length) {
        let html = '', pos = 0; r.issues.forEach(x => { if (x.s < pos) return; html += esc(txt.slice(pos, x.s)); html += x.s === x.e ? `<span class="ins" title="${esc(x.msg)}">+</span>` : `<mark class="iss c-${x.cat}" title="${esc(x.msg)}">${esc(txt.slice(x.s, x.e))}</mark>`; pos = x.e; }); html += esc(txt.slice(pos));
        h += `<h3>✍️ Check your English first</h3><div class="wtext">${html}</div><ul class="ilist">${real.map(x => `<li><b>${esc(x.title)}:</b> ${x.s === x.e ? 'add “' + esc(x.to.trim()) + '”' : '“' + esc(x.from) + '” → “' + esc(x.to.trim() || '(remove)') + '”'} — ${esc(x.msg)}</li>`).join('')}</ul>`;
      }
      if (need.length) h += `<h3>📝 Your message needs:</h3><ul class="ilist">${need.map(n => '<li>' + esc(n) + '</li>').join('')}</ul>`;
      if (!real.length && !need.length) return sent(txt, attempts === 1 ? 'clean' : 'fixed', /bargain|discount|cheaper|saved|deal/i.test(txt));
      if (attempts >= 2 && !need.length) h += `<p><button class="btn gold" id="useCorr">Send the corrected version</button></p>`;
      $('#mfb').innerHTML = '<div class="fb bad">Not sent yet — fix it and press Send again.</div>' + h;
      const uc = $('#useCorr'); if (uc) uc.onclick = () => { ta.value = r.corrected; sent(r.corrected, 'helped'); };
    };
    async function sent(txt, how, bonus) {
      S.writing = how; $('#mfb').innerHTML = ''; $('#chat').insertAdjacentHTML('beforeend', `<div class="bub me">${esc(txt)}</div>`); ta.value = ''; ta.disabled = true; $('#msend').disabled = true;
      addXP(how === 'clean' ? 30 : how === 'fixed' ? 20 : 8, how === 'clean' ? 'perfect message' : how === 'fixed' ? 'message corrected' : 'message sent'); if (bonus && how !== 'helped') addXP(10, 'told Baba about bargaining');
      await sleep(1300); $('#chat').insertAdjacentHTML('beforeend', '<div class="bub">' + (bonus ? 'You bargained? That’s my child! 😄 ' : 'Great job! ') + 'I’ll be home at one. Please don’t eat all the bread before I arrive 🍞</div>');
      await sleep(2000); closePanel(); await ending();
    }
  }

  /* ---- ending cut-scene: family lunch ---- */
  async function ending() {
    S.step = 'done'; paintHUD(); objective('Lunch time! 🍲');
    await cine(true); W.setBeacon(null);
    W.place('you', -26.5, -3.0, Math.PI); W.place('mama', -27.9, -5.5, .8); W.actor('mama').act('stir', .1); W._tagine.visible = true;
    W.show('baba', true); W.place('baba', -17.5, 0, -Math.PI / 2);
    W.shot([-21.5, 3.2, 3.5], [-23, 1.4, -1], 1); await sleep(900);
    const walk = W.npcWalk('baba', [[-21, .4], [-24.4, -3.2]], 1.6); await walk;
    W.faceTo('baba', -26.5, -4.6); W.faceTo('you', -24.4, -3.2); W.faceTo('mama', -26.5, -4.6);
    openDlg('baba'); await say('b_home', { react: '😋' });
    W.act('you', 'wave', 1.6); await youSay(S.name === 'You' ? 'I did!' : 'I did, Baba!');
    await say('b_proud', { react: '👏' }); W.act('mama', 'cheer', 2);
    await say('m_end', { react: '🥰' });
    $('#dlg').hidden = true;
    ['you', 'mama', 'baba'].forEach(id => W.actor(id).sitting = true);
    W.place('you', -26.5, -3.2, Math.PI); W.place('mama', -26.5, -6, 0); W.place('baba', -25, -4.6, -Math.PI / 2);
    { const t0 = performance.now(); let a = 0; while ((a = (performance.now() - t0) / 5500) < 1) { const r = 5.2, an = .5 + a * Math.PI * .9; W.shot([-26.5 + Math.cos(an) * r, 2.8, -4.6 + Math.sin(an) * r], [-26.5, .8, -4.6], .05); await sleep(50); } }
    showTitle('Bsaha!', 'Enjoy your meal'); await sleep(2600);
    inDlg = false; $('#bars').hidden = true;
    results();
  }

  /* ---- results ---- */
  function results() {
    const st = n => '★'.repeat(n) + '☆'.repeat(3 - n);
    const memory = Math.max(1, S.memStars - (S.checks > 1 ? 1 : 0) + (S.checks === 1 ? 0 : 0));
    const listening = S.payTotal ? Math.max(1, Math.round(3 * S.payFirstTry / S.payTotal)) : (S.deals ? 3 : 1);
    const barg = S.saved >= 15 ? 3 : S.saved >= 6 ? 2 : 1;
    const manners = Math.min(3, 1 + (S.polite >= 3 ? 1 : 0) + (S.abdellah === 'polite' ? 1 : 0));
    const writing = S.writing === 'clean' ? 3 : S.writing === 'fixed' ? 2 : 1;
    const done = Object.values(S.quests).filter(q => q === 'done').length;
    const review = [], ok = [];
    M1.list.forEach(r => (S.checks === 1 && !S.hints ? ok : review).push(itemOf(r.item).n));
    if (S.basket.coriander || S.rejected.coriander) review.push('parsley ≠ coriander');
    (S.seen.zinebSlow ? ok : review).push('Could you speak more slowly?');
    (S.saved > 0 ? ok : review).push('Could you do … dirhams, please?');
    (S.hammamOk ? ok : review).push('three o’clock in the afternoon');
    if (S.quests.emma === 'done') ok.push('go straight on · turn left'); else review.push('giving directions');
    saveReview(ok, review);
    try { // real answers go to the shared profile (progress shared with the farm)
      const ses = window.Profile && Profile.session(), who = (ses && ses.name) || S.name;
      window.Profile && Profile.recordCity(who, { mission: M1.title, xp: S.xp, stars: memory + listening + barg + manners + writing, saved: S.saved, quests: done, sandals: S.sandals,
        priceAnswers: S.payTotal, priceRight: S.payFirstTry, memoryItems: M1.list.length, memoryRight: S.checks === 1 && !S.hints ? M1.list.length : Math.max(0, M1.list.length - 2 * (S.checks - 1) - S.hints),
        message: S.writing, readingTasks: S.quests.cat === 'done' ? 1 + (S.wrongCats || 0) : 0, readingRight: S.quests.cat === 'done' ? 1 : 0 });
    } catch (e) {}
    const ach = []; if (S.sandals) ach.push('🩴 Sandal dodger'); if (S.saved >= 15) ach.push('🤝 Master haggler'); if (S.checks === 1 && !S.hints && !S.subtitlesShown) ach.push('🧠 Grandmother’s memory'); if (S.quests.cat === 'done') ach.push('🐈 Cat detective'); if (done === 3) ach.push('🌟 Helper of the souk'); if (S.petted >= 3) ach.push('😺 Friend of cats');
    panel(`<h2>🎉 Mission complete: ${esc(M1.title)}</h2><p class="note">Level ${esc(M1.level)} · Fez, morning 1</p>
      <div class="res"><span>🧠 Memory</span><span class="stars">${st(memory)}</span><span>🎧 Listening</span><span class="stars">${st(listening)}</span><span>🤝 Bargaining <small>(saved ${S.saved} dh)</small></span><span class="stars">${st(barg)}</span><span>🙂 Politeness</span><span class="stars">${st(manners)}</span><span>✍️ Writing</span><span class="stars">${st(writing)}</span></div>
      <p><b>${S.xp} XP</b> · side quests: ${done}/3 · money earned: ${S.earned} dh · money left: ${S.wallet} dh${S.sandals ? ' · sandals dodged: ' + S.sandals : ''}</p>
      ${ach.length ? '<h3>Achievements</h3><div>' + ach.map(a => '<span class="tag ok">' + esc(a) + '</span>').join('') + '</div>' : ''}
      <h3>Words & phrases</h3><div>${ok.map(w => `<span class="tag ok">✔ ${esc(w)}</span>`).join('')}${review.map(w => `<span class="tag rev">↻ ${esc(w)}</span>`).join('')}</div>
      <p class="note">↻ = you will meet these again in later missions (spaced repetition).</p>
      <h3>Next in your week</h3><div class="soon"><div><b>🕌</b>Tuesday: School<br><small>late note, dictation, quiz battle</small></div><div><b>☕</b>Wednesday: Café Yassine<br><small>earn money for the trip</small></div><div><b>🔮</b>Thursday: Dar Chouafa<br><small>coming next</small></div></div>
      <div class="row" style="margin-top:14px"><button class="btn gold" id="nextDay">Go to Tuesday →</button><button class="btn ghost" id="again">↻ Play again</button><button class="btn ghost" id="explore">Keep exploring Fez</button></div>`, true);
    try { window.WEEK && WEEK.markDone('mon'); } catch (e) {} $('#nextDay').onclick = () => { location.href = 'city.html?day=tue'; };
    $('#again').onclick = () => { location.href = 'city.html?day=mon'; }; $('#explore').onclick = () => { closePanel(); W.actor('you').sitting = false; };
  }
  function saveReview(ok, rev) {
    try { const k = 'fez-words', d = JSON.parse(localStorage.getItem(k) || '{}'), now = Date.now();
      ok.forEach(w => { const x = d[w] || { box: 0 }; x.box = Math.min(5, x.box + 1); x.due = now + [1, 1, 3, 7, 14, 30][x.box] * 864e5; d[w] = x; });
      rev.forEach(w => { d[w] = { box: 0, due: now + 864e5, wrong: ((d[w] && d[w].wrong) || 0) + 1 }; });
      localStorage.setItem(k, JSON.stringify(d)); } catch (e) {}
  }

  /* ---------------- panels ---------------- */
  let panelModal = false;
  function panel(h, modal) { $('#pcont').innerHTML = h; $('#panel').hidden = false; panelModal = !!modal; $('#pclose').hidden = !!modal; W.lock(true); }
  function closePanel() { $('#panel').hidden = true; if (!inDlg) W.lock(false); }
  $('#pclose').onclick = closePanel; $('#panel').onclick = e => { if (e.target.id === 'panel' && !panelModal) closePanel(); };
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && !$('#panel').hidden && !panelModal) closePanel();
    if (e.key.toLowerCase() === 'e' && !inDlg && $('#panel').hidden && !/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName) && W.isPoster() && S.day === 'mon') posterPanel();
    if (e.key.toLowerCase() === 'e' && !inDlg && $('#panel').hidden && !/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName) && W.isNotice && W.isNotice() && window.WEEK) WEEK.onNotice();
  });
  function posterPanel() { panel('<h2>📜 A poster on the wall</h2><div class="poster"><b>LOST CAT!</b><br>Name: <b>BECHIR</b><br>Orange fur · <b>white paws</b><br>A <b>blue collar</b><br>Very friendly, loves sardines<br><br>Please bring him to <b>Si Abdellah</b><br>(the little square near the fountain)</div>'); if (S.quests.cat === 'locked') S.quests.cat = 'active'; }
  $('#basketBtn').onclick = () => { const ks = Object.keys(S.basket).filter(k => S.basket[k].qty > 0);
    panel(`<h2>🧺 Your basket</h2>${ks.length ? '<ul class="basket">' + ks.map(k => `<li><span>${itemOf(k).icon} ${esc(O.describe(k, S.basket[k].qty, F.SHOPS))}</span><span>${S.basket[k].paid} dh</span></li>`).join('') + '</ul>' : '<p>Empty for now.</p>'}<p><b>Money left: ${S.wallet} dh</b> (Mama gave you ${M1.money} dh${S.earned ? ', you earned ' + S.earned + ' dh' : ''}) · saved by bargaining: ${S.saved} dh</p><p class="note">This is what you bought — not Mama’s list. The list is in your memory! 🧠</p>`); };
  $('#hintBtn').onclick = hint; if ($('#shopBtn')) $('#shopBtn').onclick = openShop; if ($('#shopStart')) $('#shopStart').onclick = openShop;
  if ($('#pname')) $('#pname').addEventListener('input', () => { dress(); paintStars(); }); $('#questBtn').onclick = () => (window.WEEK && WEEK.active() ? WEEK.questsPanel() : questsPanel());
  if ($('#clueBtn')) $('#clueBtn').onclick = () => window.WEEK && WEEK.cluesPanel();
  $('#sndBtn').onclick = soundPanel;
  async function soundPanel() {
    await V.ready();
    const list = V.voices(); const nat = V.hasNatural();
    const ids = ['mama', 'abdellah', 'hamid', 'driss', 'zineb', 'hamza', 'emma', 'baba'];
    panel(`<h2>🔊 Voices & sound</h2>
      ${!list.length ? '<p class="fb bad">Your browser has no English voices, so the game uses its recorded (synthetic) voices.</p>' : nat ? '<p class="fb good">✔ Natural voices found — the characters should sound human.</p>' : '<p class="note">💡 For much more natural voices, open the game in <b>Microsoft Edge</b> (it has “Natural” voices). Even better: record real voices in the <a href="studio.html" target="_blank">🎙 Voice Studio</a>.</p>'}
      <label for="smode">Voices</label><select id="smode"><option value="auto">Automatic (best available)</option><option value="voice">Browser voices</option><option value="clips">Recorded synthetic voices</option></select>
      <p><label><input type="checkbox" id="smute" style="width:auto"> Mute voices (subtitles only)</label></p>
      <label>Speaking speed</label><input type="range" id="srate" min=".7" max="1.2" step=".05" value="${V.rateScale}">
      <label>Ambient sounds (souk, fountains, birds)</label><input type="range" id="samb" min="0" max="1" step=".05" value="${SND.volume}">
      ${list.length ? '<h3>Who speaks with which voice?</h3><div class="vgrid">' + ids.map(id => { const cur = V.voiceFor(id); return `<div><b>${C[id].icon} ${esc(C[id].name)}</b><select data-v="${id}"><option value="">Automatic${cur ? ' (' + esc(cur.name) + ')' : ''}</option>${list.map(v => `<option ${V.overrides[id] === v.name ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select><button class="mini" data-t="${id}" title="Test">▶</button></div>`; }).join('') + '</div>' : ''}
      <p><a href="studio.html" target="_blank"><button class="btn gold">🎙 Record real voices (Voice Studio)</button></a></p>`);
    $('#smode').value = V.mode; $('#smode').onchange = e => V.setMode(e.target.value); $('#smute').checked = V.muted; $('#smute').onchange = e => V.muted = e.target.checked;
    $('#srate').oninput = e => { V.rateScale = +e.target.value; try { localStorage.setItem('fez-rate', e.target.value); } catch (er) {} };
    $('#samb').oninput = e => SND.setVolume(+e.target.value);
    $$('[data-v]').forEach(s => s.onchange = () => V.choose(s.dataset.v, s.value));
    const sample = { mama: 'm_wake', abdellah: 'a_hello', hamid: 'h_hello', driss: 'd_hello', zineb: 'z_hello', hamza: 'k_hello', emma: 'e_help', baba: 'b_home' };
    $$('[data-t]').forEach(b => b.onclick = () => V.say(lineOf(sample[b.dataset.t])).then(() => toast('Played with ' + ({ human: 'a real recording', voice: 'a browser voice', clips: 'a synthetic clip' }[V.last] || 'sound'))).catch(() => toast('🔇 No sound available')));
  }

  /* ---------------- start ---------------- */
  function setGender(g) { S.g = g === 'f' ? 'f' : 'm'; $$('.seg button').forEach(x => x.setAttribute('aria-checked', x.dataset.g === S.g)); $('#hud .avatar').textContent = youIcon(); dress(); paintStars(); }
  $$('.seg button').forEach(b => b.onclick = () => setGender(b.dataset.g));
  $('#pname').onkeydown = e => { if (e.key === 'Enter') $('#begin').click(); };
  let soukSeen = false;
  const ok = W.init($('#gl'), {
    onNpc: id => { if (inDlg) return; if (window.WEEK && WEEK.onNpc(id)) return; if (S.day !== 'mon') return; if (id === 'mama') mama(); else if (id === 'abdellah') neighbour(false); else if (id === 'emma') emmaQuest(); else if (id === 'baba') return; else shop(id); },
    onCat: id => onCat(id),
    onZone: async z => { if (window.WEEK && WEEK.onZone(z)) return; if (inDlg) return;
      if (z === 'square' && (S.step === 'shop' || S.step === 'fix') && !S.abdellah) { W.walkTo(-7, -2.6, () => { W.face('abdellah'); neighbour(true); }); }
      if (z === 'souk' && !soukSeen && S.step !== 'start' && S.step !== 'intro') { soukSeen = true; muleScene(); }
      if (z === 'home' && (S.step === 'shop' || S.step === 'fix') && hasBasket()) objective('Show Mama the basket — click her or press E near her', W.npcPos('mama') && [W.npcPos('mama').x + 1.2, W.npcPos('mama').z + 1.2]); },
    onFrame: frame
  });
  async function muleScene() {
    await cine(true);
    await W.npcWalk('you', [[-1.6, -5.6]], 3.2); W.faceTo('you', 3, 0);
    W.clearShot([1.2, 2.6, 4.2], [12, 1.4, 0], .8); showTitle('The Souk', 'Ba Hamid · Moulay Driss · Lalla Zineb · the ferran');
    const run = W.muleRun([22, .3], [-16, .3], 2.4); await sleep(1800);
    openDlg(null); await say('x_balak', { react: '⚠️' }); $('#dlg').hidden = true;
    W.act('you', 'duck', 1.2); await sleep(2600);
    W.shot([-1, 4.5, 3], [-1.6, 1.2, -5.6], .9); await sleep(900);
    await say('x_shukran'); $('#dlg').hidden = true;
    await cine(false); inDlg = false; void run;
    objective(nextHint());
  }
  if (!ok) { $('#start .arch').insertAdjacentHTML('beforeend', '<p class="fb bad">Your browser cannot show 3D (WebGL). Try Chrome, Edge or Firefox, and enable hardware acceleration.</p>'); $('#begin').disabled = true; }
  $('#farmBtn').onclick = () => { V.stop(); $('#travel').hidden = false; setTimeout(() => location.href = 'farm/index.html', 1700); };
  { const ses = window.Profile && Profile.session(); if (ses && ses.name) $('#pname').value = ses.name; if (ses) setGender(ses.g); }
  /* choose the day of the week */
  let day = (new URLSearchParams(location.search).get('day') || 'mon').replace(/[^a-z]/g, '');
  if (window.FEZ.WEEK && $('#days')) {
    const prog = window.WEEK ? WEEK.progress() : { done: {} };
    if (!F.WEEK.days.some(d => d.id === day && !d.locked)) day = 'mon';
    $('#days').innerHTML = F.WEEK.days.map(d => `<button type="button" class="day${d.id === day ? ' sel' : ''}" data-d="${d.id}" ${d.locked ? 'disabled' : ''}><b>${d.icon}</b><span>${esc(d.name)}</span><small>${esc(d.place)}${prog.done[d.id] ? ' ✔' : d.locked ? ' · soon' : ''}</small></button>`).join('');
    const label = () => { $('#begin').textContent = ({ mon: 'Begin Monday morning →', tue: 'Begin Tuesday at school →', wed: 'Begin Wednesday at the café →', thu: 'Begin Thursday night at Dar Chouafa →', fri: 'Begin Friday at the hammam →', sat: 'Begin Saturday: solve the mystery →' })[day]; };
    $$('#days .day').forEach(b => b.onclick = () => { day = b.dataset.d; $$('#days .day').forEach(x => x.classList.toggle('sel', x === b)); label(); }); label();
  }
  $('#begin').onclick = () => { S.name = ($('#pname').value.trim().replace(/\s+/g, ' ') || (S.g === 'f' ? 'Salma' : 'Amine')).slice(0, 16); setGender(S.g);
    if (window.Profile) { const ses = Profile.session(); if (!ses || ses.name !== S.name || ses.g !== S.g) { Profile.user(S.name); Profile.setSession({ name: S.name, g: S.g }); } }
    S.started = true; dress();
    if (SH && SH.use(S.name, 'book')) { S.boost = 1.5; setTimeout(() => toast('📒 Golden notebook: +50% XP today!'), 2500); }
    $('#start').hidden = true; SND.start(); V.say({ who: 'mama', text: '' }).catch(() => {});
    S.day = day; if (day === 'mon') { W.setOpen && (W.setOpen('school', false), W.setOpen('cafe', false)); intro(); } else WEEK.start(day); };
  window.FEZ_UI = { S, fill, personal, openShop, dress, say, choose, ask, youSay, openDlg, closeDlg, panel, closePanel, addXP, money, objective, toast, react, showTitle, cine, chooseWith, paintHUD, play, lineOf, saveReview, inDlg: () => inDlg };
  window.FEZ_GAME = { S, shop, mama, neighbour, judge, hint, results, emmaQuest, signQuest, onCat, deliverCat, bargain, ending, muleScene, writeToDad };
})();

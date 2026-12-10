/* ==========================================================================
   Voices for the characters — best available source first:
     1. "human": real recordings made in studio.html (a real mother, a real seller…)
     2. "voice": the browser's own voices. Microsoft Edge has "Natural" voices that sound
        almost human; each character gets its own voice (see story.js → prefer), its own
        speed and pitch, and the player can change any of them in the Sound panel.
     3. "clips": the synthetic MP3s in audio/voice (always works, but robotic).
   say({ who, text, clips, id, slow }) -> Promise
   ========================================================================== */
(function () {
  'use strict';
  const V = window.Voice = {};
  const SS = window.speechSynthesis || null;
  let voices = [], ready = null, token = 0, el = null, pending = null, assigned = null;
  const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
  V.mode = LS('fez-sound') || 'auto';                     // auto | voice | clips
  V.setMode = m => { V.mode = m; LS('fez-sound', m); };
  V.muted = false; V.last = ''; V.rateScale = +(LS('fez-rate') || 1);
  V.overrides = (() => { try { return JSON.parse(LS('fez-voice-choice') || '{}'); } catch (e) { return {}; } })();

  function load() {
    if (ready) return ready;
    ready = new Promise(res => {
      if (!SS) return res([]);
      const grab = () => (voices = SS.getVoices().filter(v => /^en([-_]|$)/i.test(v.lang))).length;
      if (grab()) return res(voices);
      const done = () => { grab(); res(voices); };
      try { SS.addEventListener('voiceschanged', () => { grab(); assigned = null; }, { once: false }); SS.addEventListener('voiceschanged', done, { once: true }); } catch (e) { SS.onvoiceschanged = done; }
      setTimeout(done, 1500);
    });
    return ready;
  }
  load();
  V.ready = load;
  V.hasVoice = () => !!SS && voices.length > 0;
  V.voices = () => voices.slice();
  V.hasNatural = () => voices.some(v => /natural|neural|online/i.test(v.name));
  const FEM = /(female|\bana\b|zira|samantha|susan|karen|serena|victoria|aria|jenny|libby|sonia|hazel|emma|kate|moira|tessa|fiona|veena|neerja|maisie|ava|michelle|hollie|natasha|clara|catherine|google us english$)/i;
  const MALE = /(\bmale|david|mark|daniel|george|guy|ryan|alex|fred|arthur|oliver|thomas|rishi|christopher|eric|roger|steffan|brian|william|prabhat|davis|tony|andrew|brandon|liam|connor)/i;
  const quality = v => (/natural|neural/i.test(v.name) ? 30 : 0) + (/online/i.test(v.name) ? 6 : 0) + (/google/i.test(v.name) ? 8 : 0) + (v.localService ? 2 : 0) + (/en[-_](GB|US)/i.test(v.lang) ? 2 : 0);
  /* give each character the best voice from its wish list, avoiding the same voice for two characters */
  function assign() {
    if (assigned && assigned._n === voices.length) return assigned;
    const C = window.FEZ.CHARACTERS, used = new Set(); assigned = { _n: voices.length };
    const first = ['mama', 'hamid', 'zineb', 'abdellah', 'emma', 'hamza', 'driss', 'baba', 'aziz'];
    // every other character with a voice too (the week's people, then the player's own voice last)
    const order = first.concat(Object.keys(C).filter(k => !first.includes(k) && !/^you_/.test(k) && C[k].voice), ['you_f', 'you_m']);
    order.forEach(who => {
      const c = C[who]; if (!c || !c.voice) return;
      const ov = V.overrides[who] && voices.find(v => v.name === V.overrides[who]); if (ov) { assigned[who] = ov; used.add(ov.name); return; }
      const fem = c.voice.female, ok = v => fem ? (FEM.test(v.name) && !/\bmale\b/i.test(v.name.replace(/female/i, ''))) : (MALE.test(v.name) && !FEM.test(v.name.replace(/male/i, '')));
      let best = null, bs = -1;
      voices.forEach(v => {
        const k = c.voice.prefer.findIndex(p => v.name.toLowerCase().includes(p.toLowerCase()));
        let s = (k >= 0 ? 100 - k * 5 : 0) + quality(v) + (ok(v) ? 20 : (c.voice.kid ? -400 : -60)) - (used.has(v.name) ? (c.voice.kid ? 10 : 45) : 0);
        if (s > bs) { bs = s; best = v; }
      });
      if (best) { assigned[who] = best; used.add(best.name); }
    });
    return assigned;
  }
  V.voiceFor = who => { assign(); return assigned[who] || null; };
  V.choose = (who, name) => { if (name) V.overrides[who] = name; else delete V.overrides[who]; LS('fez-voice-choice', JSON.stringify(V.overrides)); assigned = null; };

  V.stop = function () {
    token++; try { if (SS) SS.cancel(); } catch (e) {}
    if (el) try { el.pause(); } catch (e) {}
    if (pending) { const p = pending; pending = null; p('stopped'); }
  };
  V.say = async function (line) {
    V.stop(); const my = ++token;
    if (V.muted || !line.text) return 'muted';
    await load();
    // 1. a real human recording?
    // lines with the player's name: a browser voice can say the name, a recording cannot
    const named = line.personal && V.mode !== 'clips' && V.hasVoice();
    if (line.id && window.VoiceStore && !named) { try { const b = await window.VoiceStore.get(line.id); if (b && my === token) { const r = await playURL([URL.createObjectURL(b)], line, my, true); V.last = 'human'; return r; } } catch (e) {} }
    if (my !== token) return 'stopped';
    // 2. a professional / generated recording in audio/voice-pro (listed in js/voice-pro-list.js)?
    const PRO = window.PRO_VOICES || {};
    if (!named && V.mode !== 'clips' && line.clips && line.clips.length && (line.id || line.clips.some(c => /^n_/.test(c))) && line.clips.every(c => PRO[c])) {
      try { const r = await playURL(line.clips.map(c => 'audio/voice-pro/' + PRO[c]), line, my); V.last = 'pro'; return r; } catch (e) {}
    }
    if (my !== token) return 'stopped';
    const order = V.mode === 'clips' ? ['clips'] : V.mode === 'voice' ? ['voice', 'clips'] : (V.hasVoice() ? ['voice', 'clips'] : ['clips']);
    let err = null;
    for (const how of order) {
      if (my !== token) return 'stopped';
      if (how === 'clips' && !(line.clips && line.clips.length)) continue;
      if (how === 'voice' && !V.hasVoice()) continue;
      try { const r = await (how === 'voice' ? speak(Object.assign({}, line, { words: await wordClips(line.text) }), my) : playURL(line.clips.map(c => 'audio/voice/' + c + '.mp3'), line, my)); V.last = how; return r; } catch (e) { err = e; }
    }
    throw err || new Error('no-sound');
  };
  /* recordings of single Darija words, if any: audio/voice-pro/w_<id>.mp3 (or a Voice Studio clip saved as w_<id>) */
  const wordURL = new Map();
  async function wordClips(text) {
    const DJ = window.DARIJA, out = {}; if (!DJ) return out;
    const PRO = window.PRO_VOICES || {};
    for (const id of DJ.ids(text)) {
      if (wordURL.has(id)) { if (wordURL.get(id)) out[id] = wordURL.get(id); continue; }
      let u = null;
      if (window.VoiceStore) { try { const b = await window.VoiceStore.get('w_' + id); if (b) u = URL.createObjectURL(b); } catch (e) {} }
      if (!u && PRO['w_' + id]) u = 'audio/voice-pro/' + PRO['w_' + id];
      wordURL.set(id, u); if (u) out[id] = u;
    }
    return out;
  }
  V.forgetWord = id => { const u = wordURL.get(id); if (u && u.startsWith('blob:')) URL.revokeObjectURL(u); wordURL.delete(id); };
  function playURL(list, line, my, revoke) {
    return new Promise((resolve, reject) => {
      if (!el) el = new Audio();
      const q = list.slice(); pending = resolve;
      const next = () => {
        if (my !== token) return;
        if (!q.length) { pending = null; return resolve('ended'); }
        const u = q.shift(); el.src = u; el.playbackRate = line.slow ? .8 : 1;
        try { el.preservesPitch = true; } catch (e) {}
        el.onended = () => { if (revoke) URL.revokeObjectURL(u); setTimeout(next, 50); };
        el.onerror = () => { pending = null; reject(new Error('clip-error')); };
        const p = el.play(); if (p && p.catch) p.catch(e => { if (my === token) { pending = null; reject(e); } });
      };
      next();
    });
  }
  function speak(line, my) {
    return new Promise((resolve, reject) => {
      const c = window.FEZ.CHARACTERS[line.who] || {}; const v = V.voiceFor(line.who);
      if (!v) return reject(new Error('no-voice'));
      const natural = /natural|neural/i.test(v.name);
      // Darija words: a real recording of the word if there is one, otherwise the spelling from js/darija.js
      const DJ = window.DARIJA, words = line.words || {};
      const parts = [];
      String(line.text).replace(/[“”]/g, '"').replace(/…/g, '...').split(/(?<=[.!?])\s+/).filter(Boolean).forEach(sent => {
        if (!DJ || line.raw) return parts.push(sent);
        DJ.parts(sent).forEach(p => {
          if (p.w && words[p.w.id]) return parts.push({ url: words[p.w.id] });
          const t = p.w ? (/^[A-Z]/.test(p.t) && !p.w.name ? DJ.sayOf(p.w).charAt(0).toUpperCase() + DJ.sayOf(p.w).slice(1) : DJ.sayOf(p.w)) : p.t;
          if (typeof parts[parts.length - 1] === 'string' && !/[.!?]$/.test(parts[parts.length - 1])) parts[parts.length - 1] += t; else parts.push(t);
        });
      });
      for (let k = parts.length - 1; k >= 0; k--) if (typeof parts[k] === 'string' && !/[\p{L}\p{N}]/u.test(parts[k])) parts.splice(k, 1);
      let i = 0, started = false; pending = resolve;
      const dog = setTimeout(() => { if (!started && my === token) { try { SS.cancel(); } catch (e) {} pending = null; reject(new Error('voice-silent')); } }, 3000);
      const next = () => {
        if (my !== token) return;
        if (i >= parts.length) { clearTimeout(dog); pending = null; return resolve('ended'); }
        const s = parts[i++];
        if (typeof s === 'object') {                                  // a recorded Darija word inside the sentence
          started = true; if (!el) el = new Audio(); el.src = s.url; el.playbackRate = line.slow ? .85 : 1;
          el.onended = () => setTimeout(next, 40); el.onerror = () => next(); const pp = el.play(); if (pp && pp.catch) pp.catch(() => next()); return;
        }
        const u = new SpeechSynthesisUtterance(s); V._u = u;
        u.voice = v; u.lang = v.lang;
        // natural voices already sound right: only small changes, so they stay human
        const pv = (c.voice && c.voice.pitch) || 1, rv = (c.voice && c.voice.rate) || 1;
        // the player is a child: a clearly higher voice (Microsoft Ana already is a child's voice)
        u.pitch = c.voice && c.voice.kid ? (/\bana\b/i.test(v.name) ? 1.05 : natural ? 1 + (pv - 1) * .7 : pv) : natural ? 1 + (pv - 1) * .35 : pv;
        u.rate = (natural ? 1 + (rv - 1) * .6 : rv) * (line.slow ? .72 : 1) * V.rateScale;
        const t = setTimeout(() => { if (my === token) { try { SS.cancel(); } catch (e) {} next(); } }, 3500 + s.length * 150);
        u.onstart = () => { started = true; };
        u.onend = () => { clearTimeout(t); setTimeout(next, /[.!?]$/.test(s) ? 140 : 60); };
        u.onerror = e => { clearTimeout(t); if (e.error === 'interrupted' || e.error === 'canceled') return; clearTimeout(dog); pending = null; reject(new Error('voice-error')); };
        SS.speak(u);
      };
      try { SS.cancel(); } catch (e) {}
      setTimeout(next, 80);
    });
  }
})();

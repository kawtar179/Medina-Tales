/* ==========================================================================
   Mistake Farm — sound for the Listening Coop
   Two ways to play a sentence:
     1. "voice": the browser's own English voice (Web Speech API) — natural, any text
     2. "file" : a recorded MP3 in audio/listening/<id>.mp3 — works on every device
   Mode "auto" uses a good English browser voice when there is one and falls back to
   the MP3 if the voice fails to start, freezes or is missing. If both fail, play()
   rejects and the exercise offers to show the text instead.
   Known browser problems handled here:
   - voices load late (getVoices() is empty at first)          -> wait for 'voiceschanged'
   - Chrome drops speak() right after cancel()                 -> short delay
   - Chrome garbage-collects utterances (onend never fires)    -> keep a reference
   - Chrome stops long utterances after ~15 s                  -> speak sentence by sentence
   - autoplay rules block audio without a click                -> only play from a button
   ========================================================================== */
(function () {
  'use strict';
  const A = window.MFAudio = {};
  const SS = window.speechSynthesis || null;
  const KEY = 'mistake-farm-sound';
  let voices = [], ready = null, current = null, el = null, token = 0;
  A.pref = (() => { try { return localStorage.getItem(KEY) || 'auto'; } catch (e) { return 'auto'; } })();
  A.setPref = p => { A.pref = p; try { localStorage.setItem(KEY, p); } catch (e) {} };
  A.last = '';                                   // 'voice' | 'file' — what actually played last

  function loadVoices() {
    if (ready) return ready;
    ready = new Promise(res => {
      if (!SS) return res([]);
      const grab = () => { voices = SS.getVoices().filter(v => /^en([-_]|$)/i.test(v.lang)); return voices.length; };
      if (grab()) return res(voices);
      const done = () => { grab(); res(voices); };
      try { SS.addEventListener('voiceschanged', done, { once: true }); } catch (e) { SS.onvoiceschanged = done; }
      setTimeout(done, 1500);                     // some browsers never fire the event
    });
    return ready;
  }
  loadVoices();
  function rank(v) {
    let s = 0; if (/en[-_](GB|US)/i.test(v.lang)) s += 3; if (v.localService) s += 2;
    if (/(Google|Microsoft|Samantha|Daniel|Karen|Serena|Aria|Jenny|Guy|Libby|Sonia|Natural)/i.test(v.name)) s += 4;
    if (/(espeak|robot|whisper|bad|zarvox|trinoids|bells|bubbles)/i.test(v.name)) s -= 6; return s;
  }
  A.voices = () => voices.slice().sort((a, b) => rank(b) - rank(a));
  A.hasVoice = () => !!SS && voices.length > 0;

  A.stop = function () {
    token++;
    try { if (SS) SS.cancel(); } catch (e) {}
    if (el) { try { el.pause(); el.currentTime = 0; } catch (e) {} }
    if (current) { const c = current; current = null; c.resolve('stopped'); }
  };

  /* play an exercise item {id, say}. opts: {slow:true, file:'path', onstart()} */
  A.play = async function (item, opts) {
    opts = opts || {}; A.stop(); const my = ++token;
    await loadVoices();
    const order = A.pref === 'file' ? ['file', 'voice'] : A.pref === 'voice' ? ['voice', 'file'] : (A.hasVoice() ? ['voice', 'file'] : ['file', 'voice']);
    let lastErr = null;
    for (const how of order) {
      if (my !== token) return 'stopped';
      if (how === 'file' && !item.id && !opts.file) continue;
      if (how === 'voice' && !A.hasVoice()) continue;
      try {
        const r = await (how === 'voice' ? speak(item.say, opts, my) : file(opts.file || ('audio/listening/' + item.id + '.mp3'), opts, my));
        A.last = how; return r;
      } catch (e) { lastErr = e; }
    }
    throw lastErr || new Error('no-sound');
  };

  function file(src, opts, my) {
    return new Promise((resolve, reject) => {
      if (!el) { el = new Audio(); el.preload = 'auto'; }
      el.onended = el.onerror = el.onplaying = null;
      current = { resolve };
      el.src = src; el.playbackRate = opts.slow ? .75 : 1;
      try { el.preservesPitch = true; el.mozPreservesPitch = true; el.webkitPreservesPitch = true; } catch (e) {}
      el.onplaying = () => { if (opts.onstart) opts.onstart('file'); };
      el.onended = () => { if (current) current = null; resolve('ended'); };
      el.onerror = () => { current = null; reject(new Error('file-error')); };
      const p = el.play(); if (p && p.catch) p.catch(err => { if (my === token) { current = null; reject(err); } });
    });
  }

  function speak(text, opts, my) {
    return new Promise((resolve, reject) => {
      const vs = A.voices(); if (!vs.length) return reject(new Error('no-voice'));
      const lines = String(text).replace(/[“”]/g, '"').split(/(?=\b[AB]: )/).map(s => s.trim()).filter(Boolean);
      const parts = [];
      lines.forEach(line => {
        const m = line.match(/^([AB]): (.*)$/); const who = m ? m[1] : 'A'; const body = m ? m[2] : line;
        body.split(/(?<=[.!?])\s+/).forEach(s => s && parts.push({ who, s }));
      });
      const vA = vs[0], vB = vs.find(v => v !== vA && v.lang.slice(0, 2) === 'en' && v.name.split(' ')[0] !== vA.name.split(' ')[0]) || vs[1] || vA;
      let i = 0, started = false;
      current = { resolve };
      const watchdog = setTimeout(() => { if (!started && my === token) { try { SS.cancel(); } catch (e) {} current = null; reject(new Error('voice-did-not-start')); } }, 2500);
      const next = () => {
        if (my !== token) return;
        if (i >= parts.length) { clearTimeout(watchdog); current = null; return resolve('ended'); }
        const p = parts[i++]; const u = new SpeechSynthesisUtterance(p.s);
        A._u = u;                                        // keep a reference (Chrome bug)
        u.voice = p.who === 'B' ? vB : vA; u.lang = u.voice.lang; u.rate = opts.slow ? .7 : .95; u.pitch = (p.who === 'B' && vB === vA) ? .75 : 1;
        let endTimer = setTimeout(() => { if (my === token) { try { SS.cancel(); } catch (e) {} next(); } }, 2500 + p.s.length * 140 * (opts.slow ? 1.5 : 1));
        u.onstart = () => { if (!started) { started = true; if (opts.onstart) opts.onstart('voice'); } };
        u.onend = () => { clearTimeout(endTimer); setTimeout(next, p.who && parts[i] && parts[i].who !== p.who ? 350 : 120); };
        u.onerror = (e) => { clearTimeout(endTimer); if (e.error === 'interrupted' || e.error === 'canceled') return; clearTimeout(watchdog); current = null; reject(new Error('voice-error:' + e.error)); };
        SS.speak(u);
      };
      try { SS.cancel(); } catch (e) {}
      setTimeout(next, 80);
    });
  }
})();

/* ==========================================================================
   Ambient sounds & effects, generated with the Web Audio API (no files).
   Sound.start() after a click · Sound.update(listener, places) every frame
   Sound.meow() · purr() · coin() · whoosh() · splash() · hooves(on) · ding()
   ========================================================================== */
(function () {
  'use strict';
  const S = window.Sound = { volume: (() => { try { return +(localStorage.getItem('fez-amb') || .6); } catch (e) { return .6; } })() };
  let ctx = null, master, crowd, fountain, birdsT = 0, hoofT = 0, hoofOn = false;
  function noiseBuffer(sec, brown) {
    const b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate), d = b.getChannelData(0); let last = 0;
    for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; if (brown) { last = (last + .02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w; }
    return b;
  }
  function loop(buf, filterType, freq, q) { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; const f = ctx.createBiquadFilter(); f.type = filterType; f.frequency.value = freq; f.Q.value = q || .7; const g = ctx.createGain(); g.gain.value = 0; s.connect(f); f.connect(g); g.connect(master); s.start(); return { g, f }; }
  S.start = function () {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    master = ctx.createGain(); master.gain.value = S.volume; master.connect(ctx.destination);
    crowd = loop(noiseBuffer(4, true), 'bandpass', 520, .6);       // murmur of the souk
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = .23; lg.gain.value = 160; lfo.connect(lg); lg.connect(crowd.f.frequency); lfo.start();
    fountain = loop(noiseBuffer(3, false), 'highpass', 1800, .4);  // trickling water
  };
  S.setVolume = v => { S.volume = v; try { localStorage.setItem('fez-amb', v); } catch (e) {} if (master) master.gain.value = v; };
  /* listener = {x,z}; places = { souk:[x,z], fountains:[[x,z],…] } */
  S.update = function (L, zone, dt) {
    if (!ctx) return;
    const t = ctx.currentTime;
    const soukDist = zone === 'souk' ? 0 : zone === 'bakery' ? 4 : zone === 'square' || zone === 'alley' ? 9 : 22;
    crowd.g.gain.setTargetAtTime(Math.max(0, .22 - soukDist * .009), t, .4);
    const fd = Math.min(Math.hypot(L.x + 27, L.z - .5), Math.hypot(L.x + 9, L.z + 4.6), Math.hypot(L.x - 11.5, L.z - 1.5));
    fountain.g.gain.setTargetAtTime(Math.max(0, .07 - fd * .006), t, .3);
    birdsT -= dt; if (birdsT < 0) { birdsT = 1.5 + Math.random() * 4; if (zone !== 'souk') chirp(); }
    if (hoofOn) { hoofT -= dt; if (hoofT < 0) { hoofT = .32; tick(900 + Math.random() * 200, .05, .18); } }
  };
  function env(g, t, a, peak, d) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); }
  function chirp() { const t = ctx.currentTime, n = 2 + (Math.random() * 3 | 0); for (let i = 0; i < n; i++) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; const f0 = 2600 + Math.random() * 1500, s = t + i * .13; o.frequency.setValueAtTime(f0, s); o.frequency.exponentialRampToValueAtTime(f0 * 1.4, s + .07); env(g, s, .01, .03, .09); o.connect(g); g.connect(master); o.start(s); o.stop(s + .15); } }
  function tick(freq, len, vol) { const t = ctx.currentTime, s = ctx.createBufferSource(); s.buffer = noiseBuffer(.1, false); const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 3; const g = ctx.createGain(); env(g, t, .002, vol, len); s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + .1); }
  S.meow = function () {
    if (!ctx) return; const t = ctx.currentTime, o = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = 'sawtooth'; o2.type = 'triangle'; const p = 520 + Math.random() * 180;
    [o, o2].forEach((x, i) => { x.frequency.setValueAtTime(p * (i ? 2 : 1), t); x.frequency.linearRampToValueAtTime(p * 1.35 * (i ? 2 : 1), t + .18); x.frequency.linearRampToValueAtTime(p * .8 * (i ? 2 : 1), t + .55); });
    f.type = 'bandpass'; f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(2000, t + .2); f.frequency.linearRampToValueAtTime(800, t + .55); f.Q.value = 4;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.12, t + .06); g.gain.linearRampToValueAtTime(.09, t + .35); g.gain.exponentialRampToValueAtTime(.0001, t + .62);
    o.connect(f); o2.connect(f); f.connect(g); g.connect(master); o.start(t); o2.start(t); o.stop(t + .65); o2.stop(t + .65);
  };
  S.purr = function (sec) {
    if (!ctx) return; const t = ctx.currentTime, s = ctx.createBufferSource(); s.buffer = noiseBuffer(sec || 2, true); const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 220;
    const g = ctx.createGain(), am = ctx.createOscillator(), ag = ctx.createGain(); am.frequency.value = 24; ag.gain.value = .12; am.connect(ag); ag.connect(g.gain); g.gain.value = .12;
    const out = ctx.createGain(); env(out, t, .3, 1, (sec || 2)); s.connect(f); f.connect(g); g.connect(out); out.connect(master); s.start(t); am.start(t); s.stop(t + (sec || 2) + .4); am.stop(t + (sec || 2) + .4);
  };
  S.coin = function () { if (!ctx) return; [0, .07, .15].forEach((d, i) => { const t = ctx.currentTime + d, o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = 2400 + i * 380; env(g, t, .003, .06, .25); o.connect(g); g.connect(master); o.start(t); o.stop(t + .3); }); };
  S.ding = function () { if (!ctx) return; const t = ctx.currentTime; [880, 1320].forEach((fq, i) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = fq; env(g, t + i * .09, .005, .07, .5); o.connect(g); g.connect(master); o.start(t + i * .09); o.stop(t + i * .09 + .6); }); };
  S.whoosh = function () { if (!ctx) return; const t = ctx.currentTime, s = ctx.createBufferSource(); s.buffer = noiseBuffer(1, false); const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 2; f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(2500, t + .45); f.frequency.exponentialRampToValueAtTime(600, t + .9); const g = ctx.createGain(); env(g, t, .15, .25, .75); s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + 1); };
  S.splash = function () { if (!ctx) return; const t = ctx.currentTime, s = ctx.createBufferSource(); s.buffer = noiseBuffer(1.2, false); const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(5000, t); f.frequency.exponentialRampToValueAtTime(500, t + 1); const g = ctx.createGain(); env(g, t, .01, .35, 1); s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + 1.2); };
  S.hooves = on => { hoofOn = on; };
})();

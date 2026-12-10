/* ==========================================================================
   Medina Tales: Fez — the 3D world (three.js r128, no other library)
   Layout (x = west→east, z = north→south; the camera looks from the south):
     Riad (home)  →  door  →  medina alley + little square  →  souk square
                                                        └→  bakery alley (ferran)
   Movement: click/tap the ground (A* path-finding on a 0.5 m grid) or WASD / arrows.
   ========================================================================== */
(function () {
  'use strict';
  const W = window.World = {};
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let R, SC, CAM, clock, t = 0, seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const ANIM = [], NPC = {}, MARK = {}, ZONES = [];
  let player, path = [], onArrive = null, keys = {}, inputLocked = false, beacon, shot = null, zoom = 1, camTarget;
  const col = h => new THREE.Color(h).convertSRGBToLinear();

  /* ---------------- textures (drawn in code, no image files) ---------------- */
  function canvasTex(size, draw, rep) {
    const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'); draw(x, size);
    const tx = new THREE.CanvasTexture(c); tx.encoding = THREE.sRGBEncoding; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 4; if (rep) tx.repeat.set(rep[0], rep[1]); return tx;
  }
  function noise(x, s, base, amt, n) { x.fillStyle = base; x.fillRect(0, 0, s, s); for (let i = 0; i < n; i++) { const a = rnd(); x.fillStyle = `rgba(${a > .5 ? '255,255,255' : '60,30,10'},${rnd() * amt})`; const r = 1 + rnd() * 3; x.fillRect(rnd() * s, rnd() * s, r, r); } }
  const TX = {};
  function makeTextures() {
    TX.plaster = canvasTex(256, (x, s) => { noise(x, s, '#e3bf8f', .08, 2600); x.strokeStyle = 'rgba(120,70,30,.07)'; for (let i = 0; i < 14; i++) { x.beginPath(); x.moveTo(rnd() * s, rnd() * s); x.bezierCurveTo(rnd() * s, rnd() * s, rnd() * s, rnd() * s, rnd() * s, rnd() * s); x.stroke(); } });
    TX.plaster2 = canvasTex(256, (x, s) => noise(x, s, '#d3a774', .09, 2600));
    TX.whitewash = canvasTex(256, (x, s) => noise(x, s, '#f3ead9', .06, 2000));
    TX.cobble = canvasTex(512, (x, s) => {
      x.fillStyle = '#9b8466'; x.fillRect(0, 0, s, s);
      for (let yy = 0; yy < s; yy += 28) for (let xx = -(yy % 56 ? 14 : 0); xx < s; xx += 30) {
        const w = 24 + rnd() * 6, h = 22 + rnd() * 4, g = 150 + rnd() * 40; x.fillStyle = `rgb(${g},${g * .86 | 0},${g * .7 | 0})`;
        x.beginPath(); x.roundRect ? x.roundRect(xx + 2, yy + 2, w, h, 8) : x.rect(xx + 2, yy + 2, w, h); x.fill();
      }
    }, [6, 6]);
    // eight-pointed star zellige (green, blue, white, ochre)
    TX.zellige = canvasTex(256, (x, s) => {
      x.fillStyle = '#f4efe4'; x.fillRect(0, 0, s, s);
      const star = (cx, cy, r, c) => { x.fillStyle = c; x.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, rr = i % 2 ? r * .62 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); x.fill(); };
      const q = s / 2;
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { star(i * q, j * q, q * .46, '#1d7a5a'); star(i * q, j * q, q * .26, '#f2c14e'); }
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { star(q / 2 + i * q, q / 2 + j * q, q * .3, '#1d5fa8'); star(q / 2 + i * q, q / 2 + j * q, q * .12, '#f4efe4'); }
      x.strokeStyle = 'rgba(40,40,40,.25)'; x.lineWidth = 2; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * s / 4, 0); x.lineTo(i * s / 4, s); x.moveTo(0, i * s / 4); x.lineTo(s, i * s / 4); x.stroke(); }
    }, [4, 4]);
    TX.zband = canvasTex(256, (x, s) => { x.fillStyle = '#1d7a5a'; x.fillRect(0, 0, s, s); for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? '#f4efe4' : '#1d5fa8'; x.beginPath(); const cx = i * 32 + 16, cy = j * 128 + 64; x.moveTo(cx, cy - 26); x.lineTo(cx + 14, cy); x.lineTo(cx, cy + 26); x.lineTo(cx - 14, cy); x.fill(); } x.fillStyle = '#f2c14e'; x.fillRect(0, 0, s, 10); x.fillRect(0, s - 10, s, 10); });
    TX.door = canvasTex(256, (x, s) => { x.fillStyle = '#7a4325'; x.fillRect(0, 0, s, s); x.strokeStyle = '#4e2914'; x.lineWidth = 6; for (let i = 1; i < 4; i++) { x.beginPath(); x.moveTo(i * s / 4, 0); x.lineTo(i * s / 4, s); x.stroke(); x.beginPath(); x.moveTo(0, i * s / 4); x.lineTo(s, i * s / 4); x.stroke(); } x.fillStyle = '#d9b25a'; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { x.beginPath(); x.arc(i * s / 4, j * s / 4, 7, 0, 7); x.fill(); } });
    TX.blueDoor = canvasTex(256, (x, s) => { x.fillStyle = '#1d4f9a'; x.fillRect(0, 0, s, s); x.strokeStyle = '#122f63'; x.lineWidth = 5; for (let i = 1; i < 6; i++) { x.beginPath(); x.moveTo(0, i * s / 6); x.lineTo(s, i * s / 6); x.stroke(); } x.fillStyle = '#e0c060'; for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(s * (.2 + i * .2), s * .5, 6, 0, 7); x.fill(); } });
    TX.stripes = canvasTex(128, (x, s) => { ['#c0392b', '#f4efe4', '#1d7a5a', '#f4efe4'].forEach((c, i) => { x.fillStyle = c; x.fillRect(i * s / 4, 0, s / 4, s); }); }, [2, 1]);
    TX.stripes2 = canvasTex(128, (x, s) => { ['#e8a33d', '#f4efe4', '#8a4fb0', '#f4efe4'].forEach((c, i) => { x.fillStyle = c; x.fillRect(i * s / 4, 0, s / 4, s); }); }, [2, 1]);
    TX.carpet = canvasTex(256, (x, s) => { x.fillStyle = '#9e2b25'; x.fillRect(0, 0, s, s); x.strokeStyle = '#f2c14e'; x.lineWidth = 8; x.strokeRect(14, 14, s - 28, s - 28); x.fillStyle = '#1d3f7a'; x.beginPath(); x.moveTo(s / 2, 40); x.lineTo(s - 50, s / 2); x.lineTo(s / 2, s - 40); x.lineTo(50, s / 2); x.fill(); x.fillStyle = '#f4efe4'; x.beginPath(); x.moveTo(s / 2, 90); x.lineTo(s - 100, s / 2); x.lineTo(s / 2, s - 90); x.lineTo(100, s / 2); x.fill(); });
    TX.carpet2 = canvasTex(256, (x, s) => { x.fillStyle = '#1d5f8a'; x.fillRect(0, 0, s, s); for (let i = 0; i < 6; i++) { x.fillStyle = i % 2 ? '#f2c14e' : '#c0503a'; x.fillRect(0, 20 + i * 40, s, 14); } });
    TX.carved = canvasTex(256, (x, s) => { x.fillStyle = '#f1e6d2'; x.fillRect(0, 0, s, s); x.strokeStyle = 'rgba(150,110,70,.55)'; x.lineWidth = 3; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.beginPath(); x.arc(i * 32 + 16, j * 32 + 16, 12, 0, 7); x.stroke(); x.beginPath(); x.moveTo(i * 32, j * 32 + 16); x.lineTo(i * 32 + 32, j * 32 + 16); x.stroke(); } });
    TX.sign = (text, bg, fg) => canvasTex(512, (x, s) => { x.fillStyle = bg; x.fillRect(0, 0, s, s); x.strokeStyle = '#f2c14e'; x.lineWidth = 18; x.strokeRect(12, 12, s - 24, s - 24); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; const L = text.split('\n'); L.forEach((l, i) => { x.font = (i ? '600 54px' : '800 76px') + ' Georgia, serif'; x.fillText(l, s / 2, s / 2 + (i - (L.length - 1) / 2) * 88); }); });
    TX.lawhText = canvasTex(128, (x, s) => { x.clearRect(0, 0, s, s); x.strokeStyle = 'rgba(40,30,20,.75)'; x.lineWidth = 3; for (let i = 0; i < 6; i++) { x.beginPath(); let px = 12; x.moveTo(px, 16 + i * 18); while (px < s - 14) { px += 6 + Math.random() * 8; x.lineTo(px, 16 + i * 18 + (Math.random() - .5) * 6); } x.stroke(); } });
    TX.plum = canvasTex(256, (x, s) => { noise(x, s, '#3a1838', .1, 3000); x.strokeStyle = 'rgba(0,0,0,.18)'; for (let i = 0; i < 10; i++) { x.beginPath(); x.moveTo(rnd() * s, rnd() * s); x.bezierCurveTo(rnd() * s, rnd() * s, rnd() * s, rnd() * s, rnd() * s, rnd() * s); x.stroke(); } });
    TX.zDark = canvasTex(256, (x, s) => {
      x.fillStyle = '#0e0814'; x.fillRect(0, 0, s, s);
      const star = (cx, cy, r, c) => { x.fillStyle = c; x.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, rr = i % 2 ? r * .62 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); x.fill(); };
      const q = s / 2; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { star(i * q, j * q, q * .46, '#4a1478'); star(i * q, j * q, q * .26, '#b8892f'); }
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { star(q / 2 + i * q, q / 2 + j * q, q * .3, '#1c0f3a'); star(q / 2 + i * q, q / 2 + j * q, q * .12, '#8a3ac8'); }
      x.strokeStyle = 'rgba(184,137,47,.35)'; x.lineWidth = 2; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * s / 4, 0); x.lineTo(i * s / 4, s); x.moveTo(0, i * s / 4); x.lineTo(s, i * s / 4); x.stroke(); }
    }, [4, 4]);
    TX.zbandDark = canvasTex(256, (x, s) => { x.fillStyle = '#1c0f2a'; x.fillRect(0, 0, s, s); for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? '#b8892f' : '#6a1a9a'; x.beginPath(); const cx = i * 32 + 16, cy = j * 128 + 64; x.moveTo(cx, cy - 26); x.lineTo(cx + 14, cy); x.lineTo(cx, cy + 26); x.lineTo(cx - 14, cy); x.fill(); } x.fillStyle = '#b8892f'; x.fillRect(0, 0, s, 8); x.fillRect(0, s - 8, s, 8); });
    TX.carvedDark = canvasTex(256, (x, s) => { x.fillStyle = '#2a1230'; x.fillRect(0, 0, s, s); x.strokeStyle = 'rgba(200,160,70,.45)'; x.lineWidth = 3; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.beginPath(); x.arc(i * 32 + 16, j * 32 + 16, 12, 0, 7); x.stroke(); x.beginPath(); x.moveTo(i * 32, j * 32 + 16); x.lineTo(i * 32 + 32, j * 32 + 16); x.stroke(); } });
    TX.dancer = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 200; const x = c.getContext('2d'); x.fillStyle = 'rgba(10,0,20,1)'; x.filter = 'blur(3px)';
      x.beginPath(); x.arc(64, 30, 13, 0, 7); x.fill(); x.beginPath(); x.moveTo(56, 44); x.lineTo(72, 44); x.lineTo(110, 190); x.quadraticCurveTo(64, 170, 18, 190); x.closePath(); x.fill();
      x.lineWidth = 9; x.lineCap = 'round'; x.strokeStyle = 'rgba(10,0,20,1)'; x.beginPath(); x.moveTo(58, 52); x.quadraticCurveTo(30, 30, 20, 4); x.moveTo(70, 52); x.quadraticCurveTo(100, 40, 118, 20); x.stroke(); const t = new THREE.CanvasTexture(c); return t; })();
    TX.smoke = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); for (let i = 0; i < 9; i++) { const g = x.createRadialGradient(20 + rnd() * 24, 20 + rnd() * 24, 0, 32, 32, 30); g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); } return new THREE.CanvasTexture(c); })();
    TX.tadelakt = canvasTex(256, (x, s) => { noise(x, s, '#ffffff', .05, 1500); x.strokeStyle = 'rgba(160,120,80,.08)'; x.lineWidth = 6; for (let i = 0; i < 26; i++) { x.beginPath(); const y0 = rnd() * s; x.moveTo(0, y0); x.bezierCurveTo(s * .3, y0 + rnd() * 30 - 15, s * .7, y0 + rnd() * 30 - 15, s, y0 + rnd() * 20 - 10); x.stroke(); } }, [2, 1]);
    TX.hfloor = canvasTex(128, (x, s) => { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const g = 235 - ((i + j) % 2) * 25; x.fillStyle = `rgb(${g},${g - 4},${g - 10})`; x.fillRect(i * 64, j * 64, 64, 64); } x.strokeStyle = 'rgba(90,70,50,.3)'; x.lineWidth = 2; x.strokeRect(0, 0, 64, 64); x.strokeRect(64, 64, 64, 64); });
    TX.glow = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.3, 'rgba(255,230,170,.7)'); g.addColorStop(1, 'rgba(255,200,120,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  }

  /* ---------------- helpers ---------------- */
  const MC = new Map();
  function M(c, o) { const k = (typeof c === 'string' ? c : c.uuid) + JSON.stringify(o || {}, (k2, v) => v && v.isTexture ? v.uuid : v); if (MC.has(k)) return MC.get(k); const opts = Object.assign({ roughness: .85, metalness: 0 }, o || {}); const em = opts.emissive; delete opts.emissive; const m = new THREE.MeshStandardMaterial(Object.assign(typeof c === 'string' ? { color: col(c) } : { map: c }, opts)); if (em) { m.emissive = col(em); } MC.set(k, m); return m; }
  const mesh = (g, m, x, y, z, p, cast = true) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; (p || SC).add(o); return o; };
  const box = (w, h, d, m, x, y, z, p, cast) => mesh(new THREE.BoxGeometry(w, h, d), typeof m === 'string' ? M(m) : m, x, y, z, p, cast);
  const cyl = (r1, r2, h, m, x, y, z, p, s) => mesh(new THREE.CylinderGeometry(r1, r2, h, s || 12), typeof m === 'string' ? M(m) : m, x, y, z, p);
  const sph = (r, m, x, y, z, p, d) => mesh(new THREE.SphereGeometry(r, d || 12, d ? Math.max(6, d - 4) : 10), typeof m === 'string' ? M(m) : m, x, y, z, p);
  const grp = (x, y, z, p) => { const g = new THREE.Group(); g.position.set(x || 0, y || 0, z || 0); (p || SC).add(g); return g; };
  // a wall with texture repeat set to its size
  function wall(x1, z1, x2, z2, h, tex, thick) {
    const len = Math.hypot(x2 - x1, z2 - z1), th = thick || .6; const tx = (tex || TX.plaster).clone(); tx.needsUpdate = true; tx.repeat.set(len / 6, h / 6);
    const m = new THREE.MeshStandardMaterial({ map: tx, roughness: .95 });
    const o = mesh(new THREE.BoxGeometry(len, h, th), m, (x1 + x2) / 2, h / 2, (z1 + z2) / 2); o.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
    if (h > 3) { const cap = mesh(new THREE.BoxGeometry(len + .1, .25, th + .25), M('#c99a6b'), (x1 + x2) / 2, h + .1, (z1 + z2) / 2); cap.rotation.y = o.rotation.y; o.userData.cap = cap; }
    return o;
  }
  // horseshoe arch opening (frame) facing +z, centered at x,z
  function archFrame(x, z, w, h, depth, m, rotY, p) {
    const s = new THREE.Shape(); const W2 = w / 2 + .7, H = h + 1.2; s.moveTo(-W2, 0); s.lineTo(-W2, H); s.lineTo(W2, H); s.lineTo(W2, 0); s.lineTo(w / 2, 0);
    s.lineTo(w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, 0, Math.PI, false); s.lineTo(-w / 2, 0); s.lineTo(-W2, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }); g.translate(0, 0, -depth / 2);
    const o = mesh(g, m, x, 0, z, p); o.rotation.y = rotY || 0; return o;
  }
  function archDoor(x, z, w, h, tex, rotY, p) { // the door leaf with a rounded top
    const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(-w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, Math.PI, 0, true); s.lineTo(w / 2, 0); s.lineTo(-w / 2, 0);
    const g = new THREE.ShapeGeometry(s); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + w / 2) / w, uv.getY(i) / h);
    const o = mesh(g, new THREE.MeshStandardMaterial({ map: tex, roughness: .7, side: THREE.DoubleSide }), x, 0, z, p, false); o.rotation.y = rotY || 0; return o;
  }
  function lantern(x, y, z, p, c) {
    const g = grp(x, y, z, p); cyl(.02, .02, .6, '#3b2a1a', 0, .3, 0, g, 4);
    const body = mesh(new THREE.CylinderGeometry(.22, .3, .55, 6), new THREE.MeshStandardMaterial({ color: col(c || '#ffcf6b'), emissive: col(c || '#ffb340'), emissiveIntensity: 1.1, roughness: .4 }), 0, -.1, 0, g, false);
    mesh(new THREE.ConeGeometry(.3, .3, 6), M('#5a3d22', { metalness: .4 }), 0, .3, 0, g, false);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.glow, color: col('#ffc870'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .7 })); s.scale.setScalar(2.2); s.position.y = -.1; g.add(s);
    ANIM.push(tt => { s.material.opacity = .55 + Math.sin(tt * 3 + x) * .12; g.rotation.z = Math.sin(tt * 1.2 + z) * .04; }); return body;
  }
  function plant(x, z, p) { const g = grp(x, 0, z, p); cyl(.35, .25, .6, '#b5552f', 0, .3, 0, g, 10); for (let i = 0; i < 5; i++) { const l = sph(.35, '#3f8f4a', Math.cos(i * 1.3) * .25, .85 + (i % 2) * .2, Math.sin(i * 1.3) * .25, g, 6); l.scale.y = 1.3; } return g; }
  function cat(x, z, ry) { const g = grp(x, 0, z); g.rotation.y = ry || 0; const b = sph(.32, '#e8a15a', 0, .3, 0, g, 8); b.scale.set(1.5, .9, 1); sph(.2, '#e8a15a', .45, .5, 0, g, 8); [-.08, .08].forEach(k => { const e = mesh(new THREE.ConeGeometry(.07, .16, 4), M('#e8a15a'), .5, .72, k, g); }); const tl = cyl(.04, .04, .6, '#e8a15a', -.55, .35, 0, g, 5); tl.rotation.z = 1.1; ANIM.push(tt => { tl.rotation.x = Math.sin(tt * 2) * .4; b.scale.y = .9 + Math.sin(tt * 1.5) * .03; }); }
  function sign(text, x, y, z, w, h, rotY, bg, fg) { const o = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: TX.sign(text, bg || '#7a4325', fg || '#fff6e0'), roughness: .6 }), x, y, z, null, false); o.rotation.y = rotY || 0; return o; }

  /* ---------------- characters ---------------- */
  function person(o) { const h = People.human(o); h.g = h.root; SC.add(h.root); return h; }
  function animatePerson(p, dt, tt) { p.update(dt, tt); }

  /* ---------------- walkable grid ---------------- */
  const G0 = { x: -40, z: -32, w: 150, h: 116, s: .5 }; let grid;
  const WALK = [
    ['home', -34.5, -7.6, -19.6, 7.6], ['door', -20.2, -1.3, -16.4, 1.3], ['alley', -17, -1.8, -3, 1.8], ['square', -12.5, -4.2, -5.5, 1.8],
    ['souk', -3.2, -8.2, 27.5, 8.4], ['bakery', 10.9, 8, 14.1, 17],
    ['schoolgate', -.3, -14.6, 1.9, -8], ['school', -5.2, -25.2, 7.4, -14.2], ['cafedoor', 19.4, 8, 21.2, 10.4], ['cafe', 15.9, 9.9, 25.4, 18],
    ['chdoor', -15.8, -6.6, -14.8, -1.6], ['chouafa', -16.9, -14.6, -9.2, -6.2], ['hamdoor', -14.6, 1.6, -13.4, 4.6], ['hammam', -15.4, 4.4, -4.6, 11.8]
  ];
  /* doors that open on some days (a closed door blocks its rectangle) */
  const DOORS = { school: { x1: -.6, x2: 2.2, z1: -10.4, z2: -9, closed: true }, cafe: { x1: 19, x2: 21.6, z1: 9, z2: 10.4, closed: true }, chouafa: { x1: -16.2, x2: -14.4, z1: -2.8, z2: -1.4, closed: true }, hammam: { x1: -14.8, x2: -13.2, z1: 2.6, z2: 3.9, closed: true } };
  /* walls hidden while the player is inside (so the camera can see in) */
  const FADE = { school: { zones: ['school', 'schoolgate'], list: [] }, cafe: { zones: ['cafe', 'cafedoor'], box: [14.4, 3.2, 28.8, 19.2], list: [] }, chouafa: { zones: ['chouafa', 'chdoor'], list: [] }, hammam: { zones: ['hammam', 'hamdoor'], box: [-17.5, -2.4, -3, 13], list: [] } };
  const fade = (k, o) => { FADE[k].list.push(o); if (o.userData.cap) FADE[k].list.push(o.userData.cap); return o; };
  const BLOCK = [];
  function buildGrid() {
    grid = new Uint8Array(G0.w * G0.h);
    for (let j = 0; j < G0.h; j++) for (let i = 0; i < G0.w; i++) {
      const x = G0.x + i * G0.s + G0.s / 2, z = G0.z + j * G0.s + G0.s / 2;
      let ok = WALK.some(r => x >= r[1] && x <= r[3] && z >= r[2] && z <= r[4]);
      if (ok && Object.values(DOORS).some(d => d.closed && x > d.x1 && x < d.x2 && z > d.z1 && z < d.z2)) ok = false;
      if (ok && BLOCK.some(b => b.r ? Math.hypot(x - b.x, z - b.z) < b.r : (x > b.x1 && x < b.x2 && z > b.z1 && z < b.z2))) ok = false;
      grid[j * G0.w + i] = ok ? 1 : 0;
    }
  }
  const cell = (x, z) => [Math.floor((x - G0.x) / G0.s), Math.floor((z - G0.z) / G0.s)];
  const walk = (i, j) => i >= 0 && j >= 0 && i < G0.w && j < G0.h && grid[j * G0.w + i] === 1;
  W.walkable = (x, z) => { const [i, j] = cell(x, z); return walk(i, j); };
  function nearestWalk(x, z) { const [i0, j0] = cell(x, z); for (let r = 0; r < 30; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) { if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue; if (walk(i0 + di, j0 + dj)) return [i0 + di, j0 + dj]; } return null; }
  function astar(sx, sz, tx, tz) {
    const s = nearestWalk(sx, sz), g = nearestWalk(tx, tz); if (!s || !g) return [];
    const N = G0.w * G0.h, key = (i, j) => j * G0.w + i, gS = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
    const open = [[0, s[0], s[1]]]; gS[key(s[0], s[1])] = 0; const H = (i, j) => Math.hypot(i - g[0], j - g[1]);
    let it = 0;
    while (open.length && it++ < 40000) {
      let bi = 0; for (let k = 1; k < open.length; k++) if (open[k][0] < open[bi][0]) bi = k; const [, i, j] = open.splice(bi, 1)[0]; const kk = key(i, j);
      if (closed[kk]) continue; closed[kk] = 1;
      if (i === g[0] && j === g[1]) break;
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
        if (!di && !dj) continue; const ni = i + di, nj = j + dj; if (!walk(ni, nj)) continue; if (di && dj && (!walk(i + di, j) || !walk(i, j + dj))) continue;
        const nk = key(ni, nj), c = gS[kk] + (di && dj ? 1.414 : 1); if (c < gS[nk]) { gS[nk] = c; from[nk] = kk; open.push([c + H(ni, nj), ni, nj]); }
      }
    }
    const out = []; let k = key(g[0], g[1]); if (from[k] < 0 && k !== key(s[0], s[1])) return [];
    while (k >= 0) { out.push([G0.x + (k % G0.w) * G0.s + G0.s / 2, G0.z + Math.floor(k / G0.w) * G0.s + G0.s / 2]); k = from[k]; }
    out.reverse();
    // smooth: drop points that are in straight line of sight
    const sm = [out[0]]; for (let a = 0; a < out.length - 1;) { let b = out.length - 1; while (b > a + 1 && !los(out[a], out[b])) b--; sm.push(out[b]); a = b; }
    return sm.slice(1);
  }
  function los(a, b) { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / .2); for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n; if (!W.walkable(x, z)) return false; } return true; }

  /* ---------------- build Fez ---------------- */
  function build() {
    makeTextures();
    // sky dome
    SC.add(W._sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
      uniforms: { a: { value: new THREE.Color('#4fa3e0') }, b: { value: new THREE.Color('#bfe3f5') }, c: { value: new THREE.Color('#ffe4bd') } },
      vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform vec3 a,b,c;varying vec3 p;void main(){float h=p.y;vec3 k=mix(c,b,smoothstep(-.05,.2,h));k=mix(k,a,smoothstep(.2,.75,h));gl_FragColor=vec4(k,1.);}' })));
    const hemi = new THREE.HemisphereLight(col('#cfe4ff'), col('#a87f55'), .55); SC.add(hemi); W._hemi = hemi;
    const sun = new THREE.DirectionalLight(col('#ffe2b8'), 2.6); W._sun = sun; sun.position.set(-30, 60, 35); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -50, right: 50, top: 40, bottom: -40, near: 5, far: 160 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; SC.add(sun); SC.add(sun.target); sun.target.position.set(-4, 0, 2);
    { const fill = new THREE.DirectionalLight(col('#bcd4ff'), .35); fill.position.set(40, 30, -30); SC.add(fill); }

    // ground: dusty earth + cobbles in the walkable streets
    mesh(new THREE.PlaneGeometry(300, 300).rotateX(-Math.PI / 2), M('#c9a77c', { roughness: 1 }), 0, -.02, 0, null, false);
    const cob = new THREE.MeshStandardMaterial({ map: TX.cobble, roughness: .95 });
    [['alley', -17, -2.2, -3, 2.2], ['square', -12.5, -4.8, -5.5, 2.2], ['souk', -3.2, -9, 28, 9], ['bakery', 10.6, 8.5, 14.4, 20]].forEach(r => {
      const w = r[3] - r[1], d = r[4] - r[2]; const m = cob.clone(); m.map = TX.cobble.clone(); m.map.needsUpdate = true; m.map.repeat.set(w / 4, d / 4);
      mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m, (r[1] + r[3]) / 2, 0, (r[2] + r[4]) / 2, null, false);
    });

    buildRiad(); buildAlley(); buildSouk(); buildBakery(); buildSkyline(); critters();
  }

  function buildRiad() {
    // zellige courtyard + walls
    const zt = TX.zellige.clone(); zt.needsUpdate = true; zt.repeat.set(5, 5);
    mesh(new THREE.PlaneGeometry(16, 16).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: zt, roughness: .35, metalness: .05 }), -27, .01, 0, null, false);
    wall(-36, -9, -18, -9, 8.5); wall(-36, -9, -36, 9, 8.5); wall(-18, -9, -18, -1.8, 8.5); wall(-18, 1.8, -18, 9, 8.5);
    wall(-36, 9, -18, 9, 1.6, TX.plaster2);                        // low south wall so the camera can see in
    // zellige dado band along the tall walls
    const zb = TX.zband.clone(); zb.needsUpdate = true; zb.repeat.set(8, 1);
    [[-27, -8.66, 0], [-35.66, 0, Math.PI / 2]].forEach(a => { const o = mesh(new THREE.PlaneGeometry(17.4, 1.4), new THREE.MeshStandardMaterial({ map: zb, roughness: .3 }), a[0], .75, a[1], null, false); o.rotation.y = a[2]; });
    // arcades (north + west) with horseshoe arches and carved plaster
    const carved = new THREE.MeshStandardMaterial({ map: TX.carved, roughness: .8 });
    for (let i = 0; i < 4; i++) archFrame(-32 + i * 3.6, -6.4, 2.2, 3.2, .5, carved);
    for (let i = 0; i < 3; i++) archFrame(-33.4, -2.5 + i * 3.6, 2.2, 3.2, .5, carved, Math.PI / 2);
    box(16.5, .5, .7, M('#c99a6b'), -26.8, 4.6, -6.4); box(.7, .5, 13, M('#c99a6b'), -33.4, 4.6, .3);
    // upper gallery with wooden balustrade
    box(17, .25, 3, M('#8a5a36'), -27, 4.95, -7.6); for (let i = 0; i < 26; i++) cyl(.05, .05, .8, '#6b3f22', -34.8 + i * .62, 5.45, -6.15, null, 5); box(17, .1, .1, M('#6b3f22'), -27, 5.85, -6.15);
    // fountain
    const f = grp(-27, 0, .5); const fz = TX.zellige.clone(); fz.needsUpdate = true; fz.repeat.set(2, .3);
    mesh(new THREE.CylinderGeometry(2.2, 2.3, .7, 8), new THREE.MeshStandardMaterial({ map: fz, roughness: .3 }), 0, .35, 0, f);
    const water = mesh(new THREE.CylinderGeometry(1.95, 1.95, .1, 24), new THREE.MeshStandardMaterial({ color: col('#4fb8d8'), roughness: .05, metalness: .2, transparent: true, opacity: .85, emissive: col('#0e4f66'), emissiveIntensity: .3 }), 0, .62, 0, f, false);
    cyl(.25, .35, 1.2, M('#f4efe4'), 0, 1.1, 0, f, 8); cyl(.7, .4, .2, M('#1d7a5a'), 0, 1.75, 0, f, 12);
    const drops = []; for (let i = 0; i < 10; i++) { const d = sph(.06, M('#bfefff', { emissive: '#6fd0ff' }), 0, 1.8, 0, f, 5); drops.push(d); }
    ANIM.push(tt => { drops.forEach((d, i) => { const k = ((tt * .9 + i / 10) % 1), a = i / 10 * Math.PI * 2; d.position.set(Math.cos(a) * (.3 + k * 1.2), 1.85 + k * .6 - k * k * 1.8, Math.sin(a) * (.3 + k * 1.2)); }); water.material.emissiveIntensity = .25 + Math.sin(tt * 2) * .07; });
    BLOCK.push({ x: -27, z: .5, r: 2.7 });
    // orange trees in pots
    [[-31.5, 4.5], [-22.5, -3.8]].forEach(q => { const g = grp(q[0], 0, q[1]); cyl(.6, .45, .8, '#b5552f', 0, .4, 0, g, 10); cyl(.12, .16, 1.6, '#6b4a2b', 0, 1.4, 0, g, 6); [[0, 2.6, 0, 1.1], [.6, 2.3, .3, .8], [-.5, 2.4, -.3, .8]].forEach(s => sph(s[3], '#2f7d3f', s[0], s[1], s[2], g, 8)); for (let i = 0; i < 9; i++) sph(.12, '#ff9a1f', Math.cos(i * 2.1) * .9, 2.2 + (i % 3) * .35, Math.sin(i * 2.1) * .9, g, 6); BLOCK.push({ x: q[0], z: q[1], r: 1 }); });
    // kitchen corner: tagine on a brazier, table, shelves
    const k = grp(-33.2, 0, -6.6); box(2.6, .9, 1.2, M('#8a5a36'), 0, .45, 0, k); cyl(.45, .45, .15, '#b5552f', -.6, .97, 0, k, 14); mesh(new THREE.ConeGeometry(.42, .55, 14), M('#c0503a'), -.6, 1.3, 0, k);
    cyl(.3, .3, .3, '#d9b25a', .6, 1.05, 0, k, 10); mesh(new THREE.ConeGeometry(.18, .25, 10), M('#d9b25a', { metalness: .5, roughness: .4 }), .6, 1.32, 0, k);
    const steam = []; for (let i = 0; i < 4; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.glow, color: col('#ffffff'), transparent: true, depthWrite: false, opacity: .4 })); k.add(s); steam.push(s); }
    ANIM.push(tt => steam.forEach((s, i) => { const q = (tt * .35 + i / 4) % 1; s.position.set(-.6 + Math.sin(q * 5 + i) * .15, 1.6 + q * 1.6, 0); s.scale.setScalar(.3 + q * .8); s.material.opacity = .45 * (1 - q); }));
    BLOCK.push({ x1: -35, x2: -31.4, z1: -8, z2: -5.7 });
    // cushions / seating along the west arcade (Moroccan salon)
    const sal = grp(-34.6, 0, 1.5); box(1.1, .45, 6, M('#9e2b25'), 0, .23, 0, sal); for (let i = 0; i < 4; i++) box(.3, .6, 1.2, M(i % 2 ? '#f2c14e' : '#1d5fa8'), -.4, .75, -2.2 + i * 1.5, sal);
    const rug = mesh(new THREE.PlaneGeometry(3, 4.5).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: TX.carpet, roughness: 1 }), -32.3, .02, 1.5, null, false);
    BLOCK.push({ x1: -35.5, x2: -33.8, z1: -1.7, z2: 4.7 });
    cyl(.6, .6, .5, M('#8a5a36'), -32.5, .25, 1.5, null, 16); // low tea table
    const tea = grp(-32.5, .5, 1.5); cyl(.12, .16, .25, M('#d9d9d9', { metalness: .8, roughness: .25 }), 0, .13, 0, tea, 10); [0, 1, 2].forEach(i => cyl(.05, .04, .1, M('#7fbf6a', { transparent: true, opacity: .8 }), Math.cos(i * 2) * .32, .05, Math.sin(i * 2) * .32, tea, 6));
    BLOCK.push({ x: -32.5, z: 1.5, r: .9 });
    // front door of the riad (carved wood) inside the east wall
    archFrame(-18, 0, 2.8, 3.6, .9, M('#c99a6b'), Math.PI / 2);
    lantern(-19, 3.7, -2.4); lantern(-16.6, 3.4, 2.6);
    plant(-20.2, 6.5); plant(-20.2, -6.6); plant(-23.5, 6.8);
    // bkhour (incense) smoke near the salon
    const bk = grp(-34.3, .9, -2.6); cyl(.12, .18, .25, M('#d9b25a', { metalness: .6, roughness: .3 }), 0, -.15, 0, bk, 8); const smoke = []; for (let i = 0; i < 4; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.glow, color: col('#e8e0f0'), transparent: true, depthWrite: false, opacity: .3 })); bk.add(s); smoke.push(s); }
    ANIM.push(tt => smoke.forEach((s, i) => { const q = (tt * .2 + i / 4) % 1; s.position.set(Math.sin(q * 7 + i) * .2, q * 1.8, 0); s.scale.setScalar(.2 + q * .7); s.material.opacity = .35 * (1 - q); }));
    ZONES.push({ id: 'home', x1: -35, x2: -19, z1: -8, z2: 8 });
  }

  function buildAlley() {
    // north side: tall facades with doors; south side: low walls
    fade('chouafa', wall(-18, -2.2, -16.1, -2.2, 7.5, TX.plaster2)); fade('chouafa', wall(-14.5, -2.2, -12.5, -2.2, 7.5, TX.plaster2)); fade('chouafa', box(1.6, 4.7, .6, M('#d3a774'), -15.3, 5.15, -2.2)); fade('chouafa', wall(-12.5, -5, -5.5, -5, 7.5)); fade('chouafa', wall(-12.5, -5, -12.5, -2.2, 7.5)); wall(-5.5, -5, -5.5, -2.2, 7.5); wall(-5.5, -2.2, -3, -2.2, 7.5, TX.plaster2);
    wall(-18, 2.4, -14.7, 2.4, 1.5, TX.plaster2); wall(-13.3, 2.4, -3, 2.4, 1.5, TX.plaster2);
    // overhead beams + arch over the alley (very Fez)
    [-15, -3.4].forEach(x => { const a = archFrame(x, 0, 3.6, 4.2, .8, M('#d3a774'), Math.PI / 2); if (x < -10) fade('chouafa', a); });
    for (let x = -16.5; x < -12.5; x += 1.4) fade('chouafa', box(.25, .25, 5, M('#6b3f22'), x, 6.2, 0));
    // Dar Chouwafa — locked teaser door (dark blue, lantern, brass hand)
    W._chDoor = archDoor(-15.3, -1.9, 1.6, 2.8, TX.blueDoor); lantern(-14.1, 3.1, -1.6, null, '#b090ff');
    // neighbour's wall fountain in the little square
    const wf = grp(-9, 0, -4.6); const zb = TX.zband.clone(); zb.needsUpdate = true; zb.repeat.set(1, 1);
    mesh(new THREE.BoxGeometry(2.6, 3, .3), new THREE.MeshStandardMaterial({ map: zb, roughness: .3 }), 0, 1.5, 0, wf); archFrame(0, .2, 1.6, 2.4, .25, M('#c99a6b'), 0, wf);
    box(2.4, .5, .9, M('#1d7a5a'), 0, .25, .5, wf); mesh(new THREE.BoxGeometry(2.2, .05, .7), new THREE.MeshStandardMaterial({ color: col('#4fb8d8'), roughness: .05 }), 0, .5, .5, wf, false);
    const stream = cyl(.05, .05, 1.2, M('#bfefff', { transparent: true, opacity: .7, emissive: '#6fd0ff' }), 0, 1.1, .35, wf, 6);
    ANIM.push(tt => stream.scale.x = 1 + Math.sin(tt * 20) * .2);
    BLOCK.push({ x1: -10.4, x2: -7.6, z1: -5, z2: -3.6 });
    // bench for Si Abdellah
    box(2, .45, .6, M('#8a5a36'), -6.8, .23, -4.4); BLOCK.push({ x1: -7.9, x2: -5.7, z1: -5, z2: -3.9 });
    // doors and details
    fade('chouafa', archDoor(-10.6, -4.68, 1.2, 2.4, TX.door)); fade('chouafa', archDoor(-7.2, -4.68, 1.2, 2.4, TX.door));
    lantern(-11.5, 3.6, -4.4); lantern(-6, 3.6, -4.4); lantern(-8.8, 5.4, 0);
    plant(-12, 1.6); plant(-4.2, -1.5); cat(-13.8, 1.7, .3); BLOCK.push({ x: -12, z: 1.6, r: .6 }, { x: -4.2, z: -1.5, r: .6 });
    // laundry line and a hanging carpet
    const rope = cyl(.015, .015, 7, '#ddd', -8.8, 5.2, -1.5, null, 4); rope.rotation.z = Math.PI / 2;
    ['#f2c14e', '#1d5fa8', '#c0503a', '#f4efe4'].forEach((c, i) => { const cl2 = mesh(new THREE.PlaneGeometry(.8, 1), new THREE.MeshStandardMaterial({ color: col(c), side: THREE.DoubleSide }), -11 + i * 1.5, 4.65, -1.5, null, true); ANIM.push(tt => cl2.rotation.x = Math.sin(tt * 1.5 + i) * .15); });
    ZONES.push({ id: 'square', x1: -12.5, x2: -5.5, z1: -4.6, z2: 2.2 }, { id: 'alley', x1: -17, x2: -3, z1: -2.2, z2: 2.2 });
  }

  function buildSouk() {
    // surrounding facades
    fade('school', wall(-3, -9.4, -.6, -9.4, 9, TX.plaster)); fade('school', wall(2.2, -9.4, 9.6, -9.4, 9, TX.plaster)); wall(9.6, -9.4, 28.4, -9.4, 9, TX.plaster); fade('school', box(2.8, 4.4, .8, M('#e3bf8f'), .8, 6.8, -9.4)); wall(-3, -9.4, -3, -2.2, 9); wall(-3, 2.4, -3, 9.4, 3, TX.plaster2);
    wall(-3, 9.4, 10.6, 9.4, 2.2, TX.plaster2);  wall(28.4, -9.4, 28.4, -3, 9); wall(28.4, 3, 28.4, 9.4, 9);
    // hanging carpets on the north wall
    [[11.5, TX.carpet], [26, TX.carpet2]].forEach(c => mesh(new THREE.PlaneGeometry(2.2, 3.4), new THREE.MeshStandardMaterial({ map: c[1], roughness: 1, side: THREE.DoubleSide }), c[0], 4.2, -9.05, null, false));
    // windows with mashrabiya wood
    for (let x = 5; x < 27; x += 5) { const ms = [box(1.3, 1.6, .2, M('#6b3f22'), x, 7, -9.05)]; for (let i = 0; i < 4; i++) ms.push(box(.06, 1.4, .25, M('#8a5a36'), x - .45 + i * .3, 7, -9)); if (x < 9) ms.forEach(o => fade('school', o)); }
    // stalls
    stall(6, -7, TX.stripes, 'hamid'); stall(17, -7, TX.stripes2, 'zineb');
    // spice stall (decor): colourful spice cones
    const sp = grp(24, 0, -7); box(4, .9, 1.4, M('#8a5a36'), 0, .45, 0, sp); BLOCK.push({ x1: 21.6, x2: 26.4, z1: -9.4, z2: -6 });
    ['#c0392b', '#e8a33d', '#f2c14e', '#7a4a22', '#3f8f4a', '#d9622b'].forEach((c, i) => { cyl(.32, .32, .15, M('#d9b25a'), -1.5 + i * .6, .97, 0, sp, 10); mesh(new THREE.ConeGeometry(.28, .55, 12), M(c, { roughness: 1 }), -1.5 + i * .6, 1.32, 0, sp); });
    const aw = mesh(new THREE.PlaneGeometry(4.6, 2.4), new THREE.MeshStandardMaterial({ map: TX.stripes, side: THREE.DoubleSide, roughness: 1 }), 24, 3.2, -6.6, null, true); aw.rotation.x = -1.1;
    sign('SPICES', 24, 2.1, -6.25, 1.6, .55, 0, '#7a4325');
    // school gate on the north side (Tuesday): blue door, brass bell, bilingual sign
    archFrame(.8, -9.4, 2.6, 3.4, .9, M('#f3ead9')); W._schoolDoor = archDoor(.8, -9.1, 2.4, 3.2, TX.blueDoor);
    sign('مدرسة المدينة\nSCHOOL OF THE MEDINA', .8, 5.2, -8.88, 3, 1.3, 0, '#1d5fa8', '#ffffff');
    { const bl = grp(2.6, 3.4, -8.85); box(.08, .08, .5, M('#3b2a1a'), 0, .3, 0, bl); const bell = mesh(new THREE.CylinderGeometry(.08, .2, .3, 12, 1, true), M('#c9a13a', { metalness: .8, roughness: .3, side: THREE.DoubleSide }), 0, 0, .25, bl); W._bell = bell; }
    // Bab (city gate) on the east, blue zellige like Bab Bou Jeloud
    const bab = grp(28.4, 0, 0); const bz = TX.zband.clone(); bz.needsUpdate = true; bz.repeat.set(2, 3);
    const gate = archFrame(0, 0, 4.4, 6, 1.4, new THREE.MeshStandardMaterial({ map: bz, roughness: .4 }), Math.PI / 2, bab); gate.scale.y = 1;
    sign('MORE OF FEZ\nin the full game', 29.5, 3, 0, 3, 1.4, -Math.PI / 2, '#1d5fa8', '#ffffff');
    // bakery sign at the alley mouth
    sign('FERRAN\nBakery ↓', 15.2, 2.6, 9, 1.8, 1.2, Math.PI, '#7a4325');
    // fountain + crates + baskets for life
    const ft = grp(11.5, 0, 1.5); mesh(new THREE.CylinderGeometry(1.4, 1.5, .6, 8), M('#1d7a5a'), 0, .3, 0, ft); mesh(new THREE.CylinderGeometry(1.25, 1.25, .08, 16), new THREE.MeshStandardMaterial({ color: col('#4fb8d8'), roughness: .05 }), 0, .58, 0, ft, false); cyl(.2, .3, 1.4, M('#f4efe4'), 0, .9, 0, ft, 8); BLOCK.push({ x: 11.5, z: 1.5, r: 1.8 });
    [[1.5, -2], [20, 2.5], [-1, 5]].forEach((q, i) => { const g = grp(q[0], 0, q[1]); for (let k = 0; k < 3; k++) box(.9, .5, .7, M('#a5754b'), (k % 2) * .9, .25 + Math.floor(k / 2) * .5, 0, g); BLOCK.push({ x: q[0] + .45, z: q[1], r: 1.2 }); });
    for (let x = 1; x < 27; x += 4.5) lantern(x, 5.6, -1.5 + (x % 3));
    // string of lanterns + fabric shades overhead
    for (let i = 0; i < 6; i++) { const sh = mesh(new THREE.PlaneGeometry(4, 6), new THREE.MeshStandardMaterial({ color: col(['#f4efe4', '#e8d3b0'][i % 2]), side: THREE.DoubleSide, transparent: true, opacity: .55, roughness: 1 }), 1 + i * 4.6, 7.4, -3, null, true); sh.rotation.x = -Math.PI / 2 + .1; if (i < 2) fade('school', sh); ANIM.push(tt => sh.position.y = 7.4 + Math.sin(tt + i) * .05); }
    ZONES.push({ id: 'souk', x1: -3, x2: 28, z1: -9, z2: 9 });
  }
  function stall(x, z, awTex, who) {
    const g = grp(x, 0, z);
    box(5, 1, 1.3, M('#8a5a36'), 0, .5, .3, g); box(5.2, .1, 1.5, M('#6b3f22'), 0, 1.02, .3, g);
    [-2.4, 2.4].forEach(k => { cyl(.08, .08, 3.6, '#5a3d22', k, 1.8, 1, g, 6); cyl(.08, .08, 3.6, '#5a3d22', k, 1.8, -1.6, g, 6); });
    const aw = mesh(new THREE.PlaneGeometry(5.6, 3), new THREE.MeshStandardMaterial({ map: awTex, side: THREE.DoubleSide, roughness: 1 }), 0, 3.5, -.3, g, true); aw.rotation.x = -1.2;
    const goods = who === 'hamid' ? [['#e5483d', .2], ['#b07a45', .22], ['#d8c3a5', .2], ['#f08a2c', .16], ['#3f9d45', .18], ['#5cbf5a', .18], ['#7ed37a', .15]]
      : [['#f6ecd8', .14], ['#7a8f2a', .2], ['#f2c14e', .2], ['#ffffff', .18], ['#1d7a5a', .17], ['#e8e0d0', .17]];
    goods.forEach((gd, i) => {
      const bx2 = -2.1 + i * (4.2 / (goods.length - 1)); box(.62, .2, .9, M('#b07a45'), bx2, 1.17, .3, g);
      const r = gd[1] * .5; for (let k = 0; k < 14; k++) { const lay = k < 9 ? 0 : 1, kk = lay ? k - 9 : k; sph(r, M(gd[0]), bx2 + ((kk % 3) - 1) * r * 2.1, 1.3 + r + lay * r * 1.6, .3 + (Math.floor(kk / 3) - 1) * r * 2.1, g, 8); }
    });
    if (who === 'zineb') for (let i = 0; i < 4; i++) { cyl(.1, .1, .5, M(i < 2 ? '#a5b830' : '#f2c14e', { transparent: true, opacity: .85, roughness: .2 }), -1.2 + i * .3, 1.85, -.9, g, 8); }
    if (who === 'hamid') for (let i = 0; i < 3; i++) { const b = cyl(.2, .2, .3, M('#a5754b'), -2 + i * .5, .15, 1.4, g, 10); }
    lantern(0, 2.9, .9, g);
    BLOCK.push({ x1: x - 2.8, x2: x + 2.8, z1: z - 2.4, z2: z + 1.15 });
  }
  function buildBakery() {
    wall(10.6, 9.4, 10.6, 20.6, 6, TX.plaster2); wall(14.4, 9.4, 14.4, 20.6, 2.2, TX.plaster2); wall(10.6, 20.6, 14.4, 20.6, 6);
    const ov = grp(12.5, 0, 20.3); archFrame(0, 0, 2, 2.2, .6, M('#7a5130'), 0, ov);
    const fire = mesh(new THREE.PlaneGeometry(1.8, 1.5), new THREE.MeshStandardMaterial({ color: col('#ff8a2a'), emissive: col('#ff6a00'), emissiveIntensity: 1.6 }), 0, .8, -.1, ov, false);
    const fg = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.glow, color: col('#ff8a3a'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .8 })); fg.scale.setScalar(4); fg.position.set(0, 1, .4); ov.add(fg);
    ANIM.push(tt => { fire.material.emissiveIntensity = 1.4 + Math.sin(tt * 9) * .2 + Math.sin(tt * 13) * .15; fg.material.opacity = .65 + Math.sin(tt * 7) * .12; });
    box(3.6, .9, .8, M('#8a5a36'), 12.5, .45, 17.8); BLOCK.push({ x1: 10.6, x2: 14.4, z1: 17.3, z2: 20.6 });
    for (let i = 0; i < 6; i++) { const b = sph(.26, M('#d39a4f'), 11.2 + i * .5, 1.02, 17.8, null, 10); b.scale.set(1, .45, 1); }
    for (let i = 0; i < 3; i++) box(.4, .04, .4, M('#e8c27a'), 13.1 + (i % 2) * .2, 1.0 + i * .05, 17.6);
    sign('FERRAN', 12.5, 3.6, 20.25, 1.6, .6, 0, '#7a4325');
    ZONES.push({ id: 'bakery', x1: 10.6, x2: 14.4, z1: 9.4, z2: 20 });
  }
  const NOHOUSE = [[-11, -34, 13, -9], [14.4, 9, 29.5, 20], [-19, -16.5, -8, -5], [-17, 2.5, -3, 14], [-37, -15, -17, -9]];
  function buildSkyline() {
    // dense medina houses all around, with green-tiled roofs and roof terraces
    const tileRoof = M('#1d7a5a', { roughness: .5 });
    const inWalk = (x, z, pad) => WALK.some(r => x > r[1] - pad && x < r[3] + pad && z > r[2] - pad && z < r[4] + pad);
    const houses = [];
    for (let i = 0; i < 260; i++) {
      const x = -70 + rnd() * 140, z = -60 + rnd() * 100; if (inWalk(x, z, 4.2)) continue; if (NOHOUSE.some(r => x > r[0] - 4 && x < r[2] + 4 && z > r[1] - 4 && z < r[3] + 4)) continue; if (x > -37 && x < -17 && z > -10 && z < 10) continue;
      const south = z > 10; const h = south ? 1.5 + rnd() * 1.5 : 5 + rnd() * 7 + (z < -20 ? 4 : 0);
      const w = 4 + rnd() * 4, d = 4 + rnd() * 4; houses.push([x, z, w, h, d]);
    }
    const tex = [TX.plaster, TX.plaster2, TX.whitewash];
    houses.forEach(([x, z, w, h, d], i) => {
      const t2 = tex[i % 3].clone(); t2.needsUpdate = true; t2.repeat.set(w / 5, h / 5);
      mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ map: t2, roughness: .95 }), x, h / 2, z, null, h > 3);
      if (i % 5 === 0) { const r = mesh(new THREE.ConeGeometry(Math.max(w, d) * .72, 1.4, 4), tileRoof, x, h + .7, z); r.rotation.y = Math.PI / 4; r.scale.z = d / w; }
      else {
        box(w, .3, d, M('#c99a6b'), x, h + .15, z);
        if (h > 2.5) { [[0, -d / 2, w, .18], [0, d / 2, w, .18], [-w / 2, 0, .18, d], [w / 2, 0, .18, d]].forEach(q => box(q[2], .55, q[3], M('#d9b48a'), x + q[0], h + .55, z + q[1])); }   // parapet walls
        if (i % 6 === 1) { const dm = sph(Math.min(w, d) * .22, M('#f4efe4', { roughness: .8 }), x + w * .2, h + .3, z - d * .2, null, 14); dm.scale.y = .7; }               // small white dome
        else if (i % 6 === 3) { cyl(.45, .45, .9, M('#e8e8e8', { metalness: .3, roughness: .4 }), x - w * .25, h + .75, z + d * .2, null, 12); }                                       // water tank
        else if (i % 6 === 4) { const ln = cyl(.012, .012, w * .8, '#dddddd', x, h + 1.4, z, null, 3); ln.rotation.z = Math.PI / 2; ['#f2c14e', '#1d5fa8', '#c0503a', '#f4efe4'].forEach((c2, k2) => { if (k2 * .9 < w * .7) mesh(new THREE.PlaneGeometry(.6, .8), new THREE.MeshStandardMaterial({ color: col(c2), side: THREE.DoubleSide }), x - w * .3 + k2 * .9, h + .95, z, null, false); }); }
        else if (i % 6 === 5) { [[-.25, .2], [.3, -.25]].forEach(q => { cyl(.22, .16, .35, M('#b5552f'), x + w * q[0], h + .5, z + d * q[1], null, 8); sph(.3, M('#3f8f4a'), x + w * q[0], h + .85, z + d * q[1], null, 6); }); }
      }
      if (i % 7 === 2 && h > 4) for (let k = 0; k < 2; k++) box(.6, .9, .1, M('#3b2a1a'), x - w * .25 + k * w * .5, h * .7, z + d / 2 + .02);
    });
    // minaret in the distance (respectful background landmark), green tile top
    const mn = grp(6, 0, -34); const mt = TX.plaster.clone(); mt.needsUpdate = true; mt.repeat.set(1, 4);
    mesh(new THREE.BoxGeometry(4, 24, 4), new THREE.MeshStandardMaterial({ map: mt }), 0, 12, 0, mn);
    const zb = TX.zband.clone(); zb.needsUpdate = true; zb.repeat.set(1, 1); for (let s = 0; s < 4; s++) { const p = mesh(new THREE.PlaneGeometry(4, 2.4), new THREE.MeshStandardMaterial({ map: zb }), Math.sin(s * Math.PI / 2) * 2.02, 20, Math.cos(s * Math.PI / 2) * 2.02, mn, false); p.rotation.y = s * Math.PI / 2; }
    box(4.4, .4, 4.4, M('#c99a6b'), 0, 24.2, 0, mn); box(2.2, 3, 2.2, M('#e3bf8f'), 0, 25.9, 0, mn); const rf = mesh(new THREE.ConeGeometry(1.7, 1.6, 4), tileRoof, 0, 28.2, 0, mn); rf.rotation.y = Math.PI / 4;
    [0, 1, 2].forEach(k => sph(.3 - k * .06, M('#d9b25a', { metalness: .7, roughness: .3 }), 0, 29.3 + k * .55, 0, mn, 10));
    // distant green hills
    for (let i = 0; i < 14; i++) { const h = sph(30 + rnd() * 20, M(i % 2 ? '#8fae63' : '#a7b97a', { roughness: 1 }), -140 + i * 22, -20, -150 - rnd() * 30, null, 10); h.scale.y = .5; h.castShadow = false; }
  }
  function critters() {
    // pigeons circling over the souk
    for (let i = 0; i < 6; i++) { const b = grp(); const m = M('#9aa3ad'); sph(.18, m, 0, 0, 0, b, 6).scale.set(1.6, .8, .8); const wl = mesh(new THREE.PlaneGeometry(.5, .25), new THREE.MeshStandardMaterial({ color: col('#b9c0c8'), side: THREE.DoubleSide }), 0, .05, .25, b, false), wr = wl.clone(); wr.position.z = -.25; b.add(wr); wl.rotation.x = wr.rotation.x = -Math.PI / 2;
      ANIM.push(tt => { const a = tt * .3 + i; b.position.set(12 + Math.cos(a) * (10 + i), 14 + Math.sin(tt * .7 + i) * 1.5, -2 + Math.sin(a) * (6 + i * .5)); b.rotation.y = -a; const f = Math.sin(tt * 12 + i) * .7; wl.rotation.x = -Math.PI / 2 + f; wr.rotation.x = -Math.PI / 2 - f; }); }
    // floating dust motes in the sunlight
    const N = 160, g = new THREE.BufferGeometry(), P = new Float32Array(N * 3), base = [];
    for (let i = 0; i < N; i++) { const b = [-36 + rnd() * 64, .5 + rnd() * 6, -9 + rnd() * 26, rnd() * 6]; base.push(b); P.set(b.slice(0, 3), i * 3); }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ map: TX.glow, color: col('#fff0c8'), size: .35, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .6 })); SC.add(pts);
    ANIM.push(tt => { for (let i = 0; i < N; i++) { const b = base[i]; P[i * 3] = b[0] + Math.sin(tt * .2 + b[3]) * 1.2; P[i * 3 + 1] = b[1] + Math.sin(tt * .5 + b[3] * 2) * .4; P[i * 3 + 2] = b[2] + Math.cos(tt * .2 + b[3]) * 1.2; } g.attributes.position.needsUpdate = true; });
    // townspeople walking in the souk (ambient life)
    const walkers = [
      { robe: '#6b8f9e', hood: true, taqiya: '#f4efe4', beard: '#3b2a1a', skin: '#a8714a', babouche: '#f2c14e', path: [[0, 3.2], [25, 3.4]], sp: 1.6 },
      { robe: '#d9c3a0', scarf: '#c0503a', skin: '#c48a62', babouche: '#e86a8a', basket: true, path: [[22, -3.8], [-1, -3.4]], sp: 1.4 },
      { shirt: '#e8a33d', pants: '#3b3b3b', hair: '#1a1a1a', skin: '#8a5a3c', path: [[1, 5.2], [18.5, 5]], sp: 2.1 },
      { robe: '#2f4f6f', scarf: '#f4efe4', skin: '#b07a52', babouche: '#f2c14e', path: [[19, 1], [4, -1]], sp: 1.3 },
      { robe: '#a33b2f', hood: true, skin: '#9a6440', moustache: '#2b1d14', babouche: '#d9b25a', path: [[-1.5, 1.2], [9, -4]], sp: 1.5 },
      { shirt: '#5aa06a', pants: '#30415f', hair: '#2b1d14', skin: '#c48a62', kid: true, path: [[26, -1], [14, 6]], sp: 2.6 }];
    walkers.forEach((w, i) => { const p = person(Object.assign({ x: w.path[0][0], z: w.path[0][1] }, w)); let dir = 1, wait = 0;
      ANIM.push((tt, dt) => { if (wait > 0) { wait -= dt; p.speed = 0; p.update(dt, tt); return; } const b = w.path[dir ? 1 : 0]; const dx = b[0] - p.g.position.x, dz = b[1] - p.g.position.z, d = Math.hypot(dx, dz); if (d < .3) { dir = 1 - dir; wait = 1 + (i % 3); return; }
        p.speed = w.sp; p.g.position.x += dx / d * w.sp * dt; p.g.position.z += dz / d * w.sp * dt; const ty = Math.atan2(dx, dz); let a2 = ty - p.g.rotation.y; a2 = Math.atan2(Math.sin(a2), Math.cos(a2)); p.g.rotation.y += a2 * Math.min(1, dt * 6); p.update(dt, tt); }); });
  }

  /* ---------------- NPCs ---------------- */
  const NPC_DEF = {
    mama: { x: -31.5, z: -4.9, ry: .4, robe: '#c0503a', trim: '#f2c14e', scarf: '#f4efe4', scarf2: '#d9a73a', skin: '#c48a62', apron: '#f2e3c4', babouche: '#f2c14e' },
    abdellah: { x: -6.8, z: -4.25, ry: .2, robe: '#ece6d6', trim: '#9a8a6a', hood: true, fez: true, beard: '#e8e8e8', skin: '#b07a52', stick: true, babouche: '#f2c14e', sit: true },
    hamid: { x: 6, z: -8.6, ry: 0, robe: '#5f7f4a', hood: true, taqiya: '#f4efe4', beard: '#2b1d14', skin: '#9a6440', apron: '#e9dcc0', babouche: '#d9b25a', seller: true },
    zineb: { x: 17, z: -8.6, ry: 0, robe: '#8a4fb0', trim: '#f2c14e', scarf: '#2f8a7a', skin: '#c48a62', babouche: '#e86a8a', seller: true },
    hamza: { x: 12.5, z: 19, ry: Math.PI, shirt: '#f4f4f4', pants: '#3b3b3b', chef: true, skin: '#a8714a', apron: '#e9dcc0', kid: true, seller: true },
    driss: { x: 4.5, z: 8.5, ry: Math.PI, robe: '#7a5a3a', hood: true, taqiya: '#6b2a22', beard: '#8a8a8a', skin: '#a8714a', babouche: '#d9b25a', seller: true },
    emma: { x: 23.5, z: .8, ry: -Math.PI / 2, shirt: '#4a90c8', pants: '#c9b48a', hair: '#b5532a', hairStyle: 'bun', skin: '#f0c8a8', cheek: '#f09080', backpack: '#3f6f4a', camera: true, shortSleeves: true, eyes: '#3a6aa0', shoes: '#e8e2d6' },
    brahim: { x: .9, z: -24.4, ry: 0, robe: '#f1ece0', trim: '#b9a888', glasses: true, beard: '#6a6a6a', hair: '#4a4a4a', skin: '#a8714a', babouche: '#f2c14e', ap: [.9, -22.6] },
    yassine: { x: -3.2, z: -18.2, ry: .7, shirt: '#e07a2b', pants: '#30415f', hair: '#1a1a1a', skin: '#b07a52', kid: true, cap: '#c0392b', backpack: '#2a6fd6', ap: [-2.1, -17.1] },
    salma: { x: 4.8, z: -18.4, ry: -.7, shirt: '#f4f4f4', pants: '#2f3f6f', hair: '#2b1d14', hairStyle: 'bun', skin: '#c48a62', kid: true, backpack: '#8a4fb0', shoes: '#2b2b2b', ap: [3.7, -17.3] },
    anas: { x: -4.4, z: -23.2, ry: .5, shirt: '#f4f4f4', pants: '#3b3b3b', hair: '#2b1d14', skin: '#9a6440', kid: true, glasses: true, sit: true, ap: [-3.3, -21.6] },
    larbi: { x: 26.9, z: 13.2, ry: -Math.PI / 2, shirt: '#f4f4f4', vest: '#3b2a1a', pants: '#3b3b3b', moustache: '#2b1d14', hair: '#2b1d14', skin: '#a8714a', apron: '#e9dcc0', seller: true, ap: [24.6, 13.2] },
    thami: { x: 21.4, z: 15.6, ry: Math.PI, robe: '#4a4a6a', hood: true, taqiya: '#f4efe4', beard: '#e8e8e8', skin: '#a8714a', glasses: true, babouche: '#f2c14e', sit: true, ap: [19.9, 14.6] },
    allal: { x: 17.4, z: 16.9, ry: Math.PI, robe: '#c9b48a', hood: true, taqiya: '#f4efe4', moustache: '#e8e8e8', hair: '#d8d8d8', skin: '#b07a52', babouche: '#f2c14e', sit: true, ap: [18.9, 15.9] },
    jilali: { x: 23.2, z: 12.5, ry: Math.PI, shirt: '#5a7a9a', pants: '#4a4a4a', cap: '#2b2b2b', moustache: '#3b2a1a', skin: '#9a6440', sit: true, ap: [21.7, 12.2] },
    moha: { x: 23.4, z: 7.7, ry: Math.PI, robe: '#8a5a2a', hood: true, taqiya: '#f4efe4', beard: '#cfcfcf', skin: '#a8714a', stick: true, babouche: '#d9b25a', sit: true, ap: [23.4, 5.4] },
    kamal: { x: 26.6, z: 7.7, ry: Math.PI, shirt: '#3f8f8a', pants: '#2b3a55', hair: '#1a1a1a', skin: '#b07a52', sit: true, ap: [26.6, 5.4] },
    fatna: { x: -24.5, z: -3.2, ry: -1.2, robe: '#2f7a5a', trim: '#f2c14e', scarf: '#f2c14e', scarf2: '#c0503a', skin: '#c48a62', babouche: '#f2c14e', hidden: true },
    mimouna: { x: -13.3, z: -12.2, ry: 0, robe: '#4a0f6a', trim: '#d4a017', scarf: '#14081f', scarf2: '#d4a017', skin: '#b07a52', babouche: '#d4a017', hidden: true, ap: [-13.3, -8.4] },
    said: { x: -13.1, z: -14.35, ry: 0, shirt: '#2b2b3a', pants: '#1a1a24', hair: '#1a1a1a', skin: '#a8714a', kid: true, hidden: true },
    gnawa1: { x: -16.3, z: -8.6, ry: Math.PI / 2, robe: '#f4f1ea', trim: '#c0392b', taqiya: '#c0392b', beard: '#2b1d14', skin: '#6a4028', babouche: '#f2c14e', sit: true, hidden: true },
    gnawa2: { x: -16.3, z: -11.2, ry: Math.PI / 2, robe: '#1d3f7a', trim: '#f2c14e', taqiya: '#f2c14e', moustache: '#1a1a1a', skin: '#5a3820', babouche: '#f2c14e', sit: true, hidden: true },
    bouchaib: { x: -6, z: 9.6, ry: Math.PI, robe: '#f4f1ea', trim: '#c0392b', moustache: '#2b1d14', hair: '#2b1d14', skin: '#9a6440', hidden: true, ap: [-6, 8.2] },
    hadda: { x: -6, z: 9.6, ry: Math.PI, robe: '#f4f1ea', trim: '#1d5fa8', scarf: '#e86a8a', skin: '#b07a52', hidden: true, ap: [-6, 8.2] },
    hbaba: { x: -10.6, z: 10.4, ry: Math.PI, robe: '#e8e2d6', trim: '#1d5fa8', moustache: '#2b1d14', hair: '#2b1d14', skin: '#a8714a', sit: true, hidden: true, ap: [-10.6, 8.6] },
    habdellah: { x: -9.2, z: 10.4, ry: Math.PI, robe: '#f4f1ea', trim: '#9a8a6a', beard: '#e8e8e8', skin: '#b07a52', sit: true, hidden: true, ap: [-9.2, 8.6] },
    hmama: { x: -10.6, z: 10.4, ry: Math.PI, robe: '#f4e8e0', trim: '#c0503a', scarf: '#f4f4f4', skin: '#c48a62', sit: true, hidden: true, ap: [-10.6, 8.6] },
    hzineb: { x: -9.2, z: 10.4, ry: Math.PI, robe: '#efe0f4', trim: '#8a4fb0', scarf: '#2f8a7a', skin: '#c48a62', sit: true, hidden: true, ap: [-9.2, 8.6] },
    baba: { x: -40, z: 0, ry: 0, robe: '#3d5a80', hood: true, moustache: '#2b1d14', hair: '#2b1d14', skin: '#a8714a', babouche: '#f2c14e', hidden: true }
  };
  function buildNPCs() {
    Object.entries(NPC_DEF).forEach(([id, d]) => {
      const p = person(d); p.g.rotation.y = d.ry; p.id = id; p.home = { x: d.x, z: d.z, ry: d.ry };
      if (d.sit) p.sitting = true;
      p.g.traverse(o => o.userData.npc = id); NPC[id] = p; if (d.hidden) p.g.visible = false;
      if (!d.hidden) BLOCK.push({ x: d.x, z: d.z, r: .55 });
    });
  }
  /* ---------------- cats ---------------- */
  const SEAT = .46;   // top of the salon sofa (sedari)
  const CAT_DEF = [
    { id: 'bechir', name: 'Bechir', fur: '#e8a15a', whitePaws: true, whiteChest: true, collar: '#2a6fd6', stripes: '#c97a3a', x: -34.5, z: 2.4, y: SEAT, ry: Math.PI / 2, area: 'home', bechir: true },   // on Mama's cushions, not inside the sofa
    { id: 'mimi', name: 'Mimi', fur: '#f4efe6', eyes: '#5aa0e8', tailTip: true, x: -23, z: 6, area: 'home', sleepy: true },
    { id: 'cat_orange', name: 'orange cat', fur: '#e39a52', stripes: '#c27030', x: 20, z: -4.6, area: 'souk' },
    { id: 'cat_redcollar', name: 'orange cat with a red collar', fur: '#e8a15a', whitePaws: true, collar: '#c0392b', x: 9, z: 5.2, area: 'souk' },
    { id: 'cat_grey', name: 'grey cat with a blue collar', fur: '#9aa0a6', stripes: '#6a7076', whiteChest: true, collar: '#2a6fd6', x: -14, z: 1.4, area: 'alley', sleepy: true },
    { id: 'cat_black', name: 'black cat', fur: '#262626', eyes: '#e8c33a', x: 12.4, z: 12, area: 'bakery' }
  ];
  const AREAS = { home: [-34, -6.5, -20.5, 7], souk: [-2, -5, 26, 7.5], alley: [-16.5, -1.6, -4, 1.6], bakery: [11.2, 9, 13.8, 16.5] };
  const CATS = {};
  function buildCats() {
    CAT_DEF.forEach(d => { const c = People.cat(d); SC.add(c.g); c.g.rotation.y = d.ry !== undefined ? d.ry : Math.random() * 6; if (d.y) { c.g.position.y = d.y; c.perch = true; } c.g.traverse(o => o.userData.cat = d.id); c.area = d.area; CATS[d.id] = c; });
  }
  const roam = o => { const c = CATS[o.id], A = AREAS[c.area]; for (let k = 0; k < 12; k++) { const x = A[0] + Math.random() * (A[2] - A[0]), z = A[1] + Math.random() * (A[3] - A[1]); if (W.walkable(x, z)) return { x, z }; } return null; };
  /* ---------------- the mule and Aziz ---------------- */
  let mule = null, aziz = null;
  function buildMule() { mule = People.mule(); mule.g.visible = false; SC.add(mule.g); aziz = person({ shirt: '#8a6a4a', vest: '#3b2a1a', pants: '#4a4a4a', cap: '#2b2b2b', moustache: '#1a1a1a', skin: '#9a6440', stick: true }); aziz.g.visible = false; }
  /* ---------------- extra souk life: Driss's stall, babouches, brass, olives, sacks, pots, poster ---------------- */
  function buildMore() {
    // Moulay Driss's stall (south side, facing north) + his English price board
    const g = grp(4.5, 0, 6.9); g.rotation.y = Math.PI;
    box(4.6, .9, 1.2, M('#7a5130'), 0, .45, 0, g); [['#e5483d', .1], ['#b07a45', .11], ['#d8c3a5', .1]].forEach((gd, i) => { box(1.2, .2, .9, M('#a5754b'), -1.5 + i * 1.5, 1.0, 0, g); for (let k = 0; k < 20; k++) { const lay = k < 12 ? 0 : 1, kk = lay ? k - 12 : k; sph(gd[1], M(gd[0]), -1.5 + i * 1.5 + ((kk % 4) - 1.5) * .22, 1.2 + lay * .16, (Math.floor(kk / 4) - 1) * .22, g, 8); } });
    [-2.2, 2.2].forEach(k => cyl(.07, .07, 3, '#5a3d22', k, 1.5, -.9, g, 6)); const aw = mesh(new THREE.PlaneGeometry(5, 2.2), new THREE.MeshStandardMaterial({ color: col('#c9b48a'), side: THREE.DoubleSide, roughness: 1 }), 0, 3.1, -.2, g, true); aw.rotation.x = -1.2;
    sign('MOULAY DRISS\nTomatoes 7 dh/kg\nPotatoes 6 dh/kg\nOnions 5 dh/kg\nNO BARGAINING!', 7.3, 1.7, 6.3, 1.5, 1.5, 0, '#f3ead9', '#3b2a1a');
    BLOCK.push({ x1: 1.9, x2: 7.1, z1: 6.1, z2: 9.4 }, { x: 7.3, z: 6.2, r: .4 });
    // babouche (slipper) shop: rows of colourful slippers on the north wall
    const bb = grp(11.5, 0, -9.05); box(3.6, 3, .1, M('#6b3f22'), 0, 3.2, 0, bb);
    const cols = ['#f2c14e', '#c0392b', '#1d5fa8', '#1d7a5a', '#e86a8a', '#f4efe4', '#8a4fb0', '#e8a33d'];
    for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) { const sl = sph(.13, M(cols[(r * 3 + c) % cols.length], { roughness: .5 }), -1.45 + c * .48, 2 + r * .55, .12, bb, 8); sl.scale.set(.7, .45, 1.6); sl.rotation.x = -1.2; }
    sign('BABOUCHES', 11.5, 5.15, -8.9, 2.4, .6, 0, '#1d7a5a');
    // brass lanterns hanging in a cluster near the spice stall
    for (let i = 0; i < 7; i++) lantern(19.4 + (i % 4) * .7, 4.6 + Math.floor(i / 4) * .9 + (i % 2) * .3, -7.9 + (i % 3) * .3, null, ['#ffcf6b', '#ff9a4a', '#ffd88a'][i % 3]);
    // olives & preserved lemons
    const ol = grp(17, 0, 7.4); box(3.6, .85, 1.1, M('#8a5a36'), 0, .43, 0, ol); [['#5a6a2a'], ['#2b2b22'], ['#8a8a2a'], ['#e8c33a'], ['#7a2a2a']].forEach((c2, i) => { cyl(.32, .25, .2, M('#c0503a'), -1.3 + i * .65, .95, 0, ol, 12); for (let k = 0; k < 6; k++) sph(.07, M(c2[0], { roughness: .3 }), -1.3 + i * .65 + (k % 3 - 1) * .1, 1.08, (k % 2 - .5) * .12, ol, 6); });
    sign('OLIVES', 17, 1.8, 6.8, 1.2, .5, Math.PI, '#5a6a2a'); BLOCK.push({ x1: 15, x2: 19, z1: 6.7, z2: 9.4 });
    // sacks of grain and spices, clay pots, a hand cart
    [[-1.8, -7.8, '#d9b25a'], [-.9, -8.1, '#c0392b'], [-1.4, -6.9, '#8a5a2a'], [26.8, -4.2, '#e8a33d'], [26.9, -5.2, '#f2c14e']].forEach(q => { const sk = cyl(.38, .32, .7, M('#c9b48a', { roughness: 1 }), q[0], .35, q[1], null, 12); const top = cyl(.34, .34, .06, M(q[2], { roughness: 1 }), q[0], .72, q[1], null, 12); const heap = sph(.3, M(q[2], { roughness: 1 }), q[0], .74, q[1], null, 8); heap.scale.y = .4; BLOCK.push({ x: q[0], z: q[1], r: .5 }); void sk; void top; });
    [[-2.2, 6.6], [-1.4, 7.4], [-2.3, 7.8]].forEach((q, i) => { const pt = grp(q[0], 0, q[1]); const body2 = sph(.35 + i * .05, M('#b5552f', { roughness: .8 }), 0, .4, 0, pt, 12); body2.scale.y = 1.15; cyl(.15, .2, .2, M('#b5552f'), 0, .85, 0, pt, 10); BLOCK.push({ x: q[0], z: q[1], r: .55 }); });
    // LOST CAT poster at the souk entrance
    const pst = sign('LOST CAT!\nBECHIR\norange · white paws\nBLUE collar\n→ Si Abdellah', -2.62, 2.2, -5.3, 1.3, 1.3, Math.PI / 2, '#fffaf0', '#2b1d14'); pst.userData.poster = true;
    // a low table in the riad for lunch (ending)
    const tb = grp(-26.5, 0, -4.6); cyl(.95, .95, .12, M('#7a4325'), 0, .5, 0, tb, 20); cyl(.12, .2, .45, M('#5a2f18'), 0, .22, 0, tb, 8); W._table = tb;
    const tag = grp(0, .56, 0, tb); cyl(.35, .35, .12, M('#b5552f'), 0, .06, 0, tag, 16); const lid = mesh(new THREE.ConeGeometry(.33, .45, 16), M('#c0503a'), 0, .35, 0, tag); tag.visible = false; W._tagine = tag; void lid;
    BLOCK.push({ x: -26.5, z: -4.6, r: 1.2 });
  }
  /* ---------------- the school (Tuesday): a madrasa-style courtyard ---------------- */
  function band(tex, rx, ry) { const t = tex.clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return new THREE.MeshStandardMaterial({ map: t, roughness: .5 }); }
  function innerPanel(x1, z1, x2, z2, y, h, mat, off) { // a decorative panel on the inner face of a wall (normal points to the courtyard)
    const len = Math.hypot(x2 - x1, z2 - z1), o = mesh(new THREE.PlaneGeometry(len, h), mat, (x1 + x2) / 2, y, (z1 + z2) / 2, null, false); o.rotation.y = -Math.atan2(z2 - z1, x2 - x1); o.translateZ(off || .31); return o;
  }
  function buildSchool() {
    const f = o => fade('school', o);
    // entrance corridor (bent entrance like the old madrasas)
    f(wall(-.6, -9.4, -.6, -14, 7, TX.whitewash)); f(wall(2.2, -9.4, 2.2, -14, 7, TX.whitewash));
    const zf = TX.zellige.clone(); zf.needsUpdate = true; zf.repeat.set(9, 6);
    mesh(new THREE.PlaneGeometry(18, 12).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: zf, roughness: .35 }), 1, .01, -20, null, false);
    const cf = TX.cobble.clone(); cf.needsUpdate = true; cf.repeat.set(.6, 1.2); mesh(new THREE.PlaneGeometry(2.6, 5).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: cf }), .8, .01, -11.7, null, false);
    // courtyard walls: south (hidden from inside), west, east, north with the big classroom arch
    f(wall(-8, -14, -.6, -14, 8, TX.whitewash)); f(wall(2.2, -14, 10, -14, 8, TX.whitewash));
    wall(-8, -26, -8, -14, 8, TX.whitewash); wall(10, -14, 10, -26, 8, TX.whitewash);
    wall(-8, -26, -2.1, -26, 8, TX.whitewash); wall(4.1, -26, 10, -26, 8, TX.whitewash);
    archFrame(1, -26, 4.2, 4.8, .7, M('#f1e6d2')); box(6.4, 1.9, .7, M('#f1e6d2'), 1, 7.05, -26);
    // carved plaster, zellige dado and a cedar-wood frieze on the inner faces of W, E and N walls
    const zd = band(TX.zellige, 6, .7), zb = band(TX.zband, 8, 1), cv = band(TX.carved, 6, 1), ced = M('#6b3f22', { roughness: .6 });
    [[-8, -26, -8, -14], [10, -14, 10, -26], [-8, -26, -2.2, -26], [4.2, -26, 10, -26]].forEach(q => {
      innerPanel(q[0], q[1], q[2], q[3], .75, 1.5, zd); innerPanel(q[0], q[1], q[2], q[3], 1.62, .25, zb); innerPanel(q[0], q[1], q[2], q[3], 5, 1.5, cv);
      const len = Math.hypot(q[2] - q[0], q[3] - q[1]); const fr = box(len, .45, .35, ced, (q[0] + q[2]) / 2, 6.1, (q[1] + q[3]) / 2); fr.rotation.y = -Math.atan2(q[3] - q[1], q[2] - q[0]); fr.translateZ(.4);
    });
    // green-tiled eaves on top of the walls (inside the courtyard)
    const tile = M('#1d7a5a', { roughness: .45 });
    [[1, -25.3, 18.6, 0], [-7.3, -20, 12.6, Math.PI / 2], [9.3, -20, 12.6, -Math.PI / 2]].forEach(q => { const e = box(q[2], .18, 1.6, tile, q[0], 7.75, q[1]); e.rotation.set(.45, q[3], 0, 'YXZ'); });
    // arcades (galleries) on the west and east sides
    [-5.9, 7.9].forEach((gx, k) => {
      for (let i = 0; i < 3; i++) archFrame(gx, -15.9 - i * 3.4, 2, 2.9, .5, M('#f1e6d2'), Math.PI / 2);
      box(.5, 3.1, 10.2, M('#f1e6d2'), gx, 5.65, -19.3); box(.6, .35, 10.4, ced, gx, 4.3, -19.3);
      const rf = box(2.3, .2, 10.4, M('#8a5a36'), gx + (k ? 1 : -1) * 1.1, 4.5, -19.3); void rf;
      for (let i = 0; i < 3; i++) lantern(gx + (k ? 1 : -1) * 1, 3.6, -15.9 - i * 3.4, null, '#ffd88a');
      BLOCK.push({ x1: k ? 7.6 : -8, x2: k ? 10 : -5.6, z1: -26, z2: -14 });
    });
    // gallery life: benches with wooden boards (lawh) leaning on them, a bookcase
    const lawh = (x, z, ry) => { const g = grp(x, 0, z); g.rotation.y = ry; const s = new THREE.Shape(); s.moveTo(-.28, 0); s.lineTo(-.28, .75); s.absarc(0, .75, .28, Math.PI, 0, true); s.lineTo(.28, 0); const b = mesh(new THREE.ExtrudeGeometry(s, { depth: .04, bevelEnabled: false }), M('#c9a06a', { roughness: .8 }), 0, .02, 0, g); b.rotation.x = -.25; const ch = mesh(new THREE.PlaneGeometry(.4, .5), new THREE.MeshStandardMaterial({ map: TX.lawhText, transparent: true, roughness: .9 }), 0, .55, .06, g, false); ch.rotation.x = -.25; return g; };
    [[-7, -17], [-7, -20.5], [9, -17.5], [9, -21.5]].forEach((q, i) => { box(.5, .45, 2.4, M('#8a5a36'), q[0], .23, q[1]); lawh(q[0] + (i < 2 ? .35 : -.35), q[1] - .5, i < 2 ? Math.PI / 2 : -Math.PI / 2); lawh(q[0] + (i < 2 ? .35 : -.35), q[1] + .5, i < 2 ? Math.PI / 2 : -Math.PI / 2); });
    { const bk = grp(-7.5, 0, -24.3); box(.5, 2.2, 1.6, M('#6b3f22'), 0, 1.1, 0, bk); for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) box(.3, .4, .16, M(['#c0392b', '#1d5fa8', '#f2c14e', '#1d7a5a', '#8a4fb0'][(r + i) % 5]), .05, .35 + r * .5, -.6 + i * .24, bk); }
    // Anas's bench in the courtyard
    box(1.8, .45, .5, M('#8a5a36'), -4.4, .23, -23.6); BLOCK.push({ x1: -5.4, x2: -3.4, z1: -24, z2: -22.9 });
    // central fountain: octagonal zellige basin
    const ft = grp(1, 0, -19.6); mesh(new THREE.CylinderGeometry(1.5, 1.6, .55, 8), new THREE.MeshStandardMaterial({ map: band(TX.zband, 4, 1).map, roughness: .4 }), 0, .28, 0, ft);
    mesh(new THREE.CylinderGeometry(1.35, 1.35, .06, 24), new THREE.MeshStandardMaterial({ color: col('#4fb8d8'), roughness: .05 }), 0, .52, 0, ft, false);
    cyl(.18, .25, .9, M('#f4efe4'), 0, .9, 0, ft, 10); const bowl = cyl(.5, .15, .25, M('#f4efe4'), 0, 1.4, 0, ft, 16); void bowl;
    const jet = cyl(.04, .06, .5, M('#bfefff', { transparent: true, opacity: .7, emissive: '#6fd0ff' }), 0, 1.75, 0, ft, 6); ANIM.push(tt => jet.scale.y = 1 + Math.sin(tt * 18) * .15);
    BLOCK.push({ x: 1, z: -19.6, r: 1.9 });
    plant(-4.6, -14.9); plant(6.6, -14.9); plant(-4.6, -25.2); plant(6.6, -25.2); BLOCK.push({ x: -4.6, z: -14.9, r: .6 }, { x: 6.6, z: -14.9, r: .6 }, { x: -4.6, z: -25.2, r: .6 }, { x: 6.6, z: -25.2, r: .6 });
    // the trip notice board, on an easel near the entrance (facing the camera)
    { const nb = grp(-3.6, 0, -15.3); [-.7, .7].forEach(k => box(.08, 1.9, .08, M('#5a3d22'), k, .95, 0, nb)); box(1.7, 1.15, .06, M('#b5884f'), 0, 1.45, 0, nb);
      mesh(new THREE.PlaneGeometry(1.5, 1), new THREE.MeshStandardMaterial({ map: TX.sign('TRIP!\nChefchaouen\n120 dh', '#fffaf0', '#1d5fa8'), roughness: .8 }), 0, 1.45, .04, nb, false);
      BLOCK.push({ x1: -4.5, x2: -2.7, z1: -15.6, z2: -15 }); }
    // the classroom behind the big arch: mats, low desks, boards, blackboard, chandelier
    const hall = grp(1, 0, -28.6);
    wall(-5, -31.2, 7, -31.2, 6.5, TX.whitewash); wall(-5, -26, -5, -31.2, 6.5, TX.whitewash); wall(7, -26, 7, -31.2, 6.5, TX.whitewash);
    box(12, .3, 5.6, M('#6b3f22'), 1, 6.6, -28.6);
    const cp = TX.carpet.clone(); cp.needsUpdate = true; cp.repeat.set(3, 1); mesh(new THREE.PlaneGeometry(11, 4.6).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: cp, roughness: 1 }), 0, .02, 0, hall, false);
    mesh(new THREE.PlaneGeometry(4, 1.8), new THREE.MeshStandardMaterial({ map: TX.sign('English · Tuesday\nI was · we were · they went', '#24463a', '#f4f4ec'), roughness: .9 }), 0, 2.4, -2.25, hall, false);
    for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) { const dx = -3.3 + i * 2.2, dz = -.9 + r * 1.5; box(1.4, .35, .5, M('#8a5a36'), dx, .18, dz, hall); lawh(1 + dx, -28.6 + dz - .15, Math.PI); }
    lantern(0, 4.6, 0, hall, '#ffd88a'); box(.8, .9, .6, M('#6b3f22'), 3.6, .45, -1.6, hall);
    ZONES.push({ id: 'schoolgate', x1: -.6, x2: 2.2, z1: -14, z2: -9.4 }, { id: 'school', x1: -8, x2: 10, z1: -26, z2: -14 });
  }
  W.isNotice = () => { const P2 = player.g.position; return W._zone === 'school' && Math.hypot(P2.x + 3.6, P2.z + 15.3) < 2.4; };

  /* ---------------- Café Yassine (Wednesday) ---------------- */
  function buildCafe() {
    const f = o => fade('cafe', o);
    // facade on the souk (north) side with the door, and the terrace with its striped awning
    wall(14.4, 9.4, 19.1, 9.4, 3.4, TX.whitewash); wall(21.5, 9.4, 28.4, 9.4, 3.4, TX.whitewash); box(2.6, .7, .6, M('#f3ead9'), 20.3, 3.05, 9.4);
    W._cafeDoor = archDoor(20.3, 9.15, 2.4, 2.7, TX.door);
    box(4.6, .6, .7, M('#1d7a5a'), 16.8, .3, 9.05); box(6.8, .6, .7, M('#1d7a5a'), 25, .3, 9.05);   // green tiled plinth
    for (let i = 0; i < 2; i++) { const wx = 23.6 + i * 2.8; box(1.9, 1.2, .1, M('#3b4a55', { roughness: .1, metalness: .3 }), wx, 1.75, 9.05); box(2.1, .12, .2, M('#6b3f22'), wx, 1.1, 9.05); box(.08, 1.2, .15, M('#6b3f22'), wx, 1.75, 9.02); }
    const caw = mesh(new THREE.PlaneGeometry(9, 2.4), new THREE.MeshStandardMaterial({ map: TX.stripes2, side: THREE.DoubleSide, roughness: 1 }), 25, 2.75, 8.3, null, true); caw.rotation.x = 1.15;
    // terrace tables and chairs (men sit facing the street)
    const chair = (x, z, ry, p) => { const g = grp(x, 0, z, p); g.rotation.y = ry || 0; box(.48, .06, .45, M('#c0503a'), 0, .5, 0, g); box(.48, .5, .06, M('#c0503a'), 0, .78, .2, g); [[-.2, -.18], [.2, -.18], [-.2, .18], [.2, .18]].forEach(q => cyl(.025, .025, .5, '#3b2a1a', q[0], .25, q[1], g, 4)); return g; };
    const table = (x, z, glasses) => { const g = grp(x, 0, z); cyl(.48, .48, .06, M('#d9d9d9', { metalness: .6, roughness: .3 }), 0, .78, 0, g, 18); cyl(.05, .25, .76, '#3b3b3b', 0, .38, 0, g, 8);
      for (let i = 0; i < (glasses || 0); i++) { const gl = cyl(.05, .04, .13, M('#d7f0e0', { transparent: true, opacity: .75, roughness: .1 }), -.15 + i * .2, .88, .1 - i * .1, g, 10); void gl; cyl(.043, .035, .09, M('#b07a2a', { transparent: true, opacity: .85 }), -.15 + i * .2, .86, .1 - i * .1, g, 10); } return g; };
    [[23.4, 6.9], [26.6, 6.9]].forEach(q => { table(q[0], q[1], 2); chair(q[0], q[1] + .8, Math.PI); chair(q[0] + 1, q[1] + .5, Math.PI); });
    { const tp = grp(23.4, .8, 6.8); teapot(0, 0, 0, tp, .7); }
    BLOCK.push({ x1: 22, x2: 28.4, z1: 6.2, z2: 9.4 });
    sign('CAFÉ YASSINE', 20.3, 3.05, 9.06, 2.4, .62, Math.PI, '#1d7a5a', '#fff6e0');
    // interior walls (south wall and the roof fade away when you go in)
    wall(15, 9.4, 15, 18.6, 3.4, TX.whitewash); wall(28.4, 9.4, 28.4, 18.6, 3.4, TX.whitewash); f(wall(15, 18.6, 28.4, 18.6, 3.4, TX.whitewash)); box(13.4, .25, .7, M('#c99a6b'), 21.7, 3.5, 9.4);
    const zd = band(TX.zellige, 5, .5), zb = band(TX.zband, 6, 1);
    [[15, 18.6, 15, 9.4], [28.4, 9.4, 28.4, 18.6], [28.4, 9.4, 15, 9.4]].forEach(q => { innerPanel(q[0], q[1], q[2], q[3], .6, 1.2, zd); innerPanel(q[0], q[1], q[2], q[3], 1.32, .22, zb); });
    // checkered floor
    const fl = canvasTex(128, (x, s) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#2b2b2b' : '#efe8da'; x.fillRect(i * 32, j * 32, 32, 32); } }, [7, 5]);
    mesh(new THREE.PlaneGeometry(13.4, 9.2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: fl, roughness: .35 }), 21.7, .012, 14, null, false);
    // roof: wooden beams, reed mat, a water tank and a satellite dish (all fade when inside)
    f(box(13.6, .2, 9.4, M('#7a5130'), 21.7, 3.5, 14)); for (let i = 0; i < 7; i++) f(box(.2, .2, 9.4, M('#5a3d22'), 15.6 + i * 2, 3.7, 14));
    f(cyl(.5, .5, 1, M('#e8e8e8', { metalness: .3, roughness: .4 }), 26.5, 4.1, 17)); { const d = f(mesh(new THREE.SphereGeometry(.6, 16, 8, 0, Math.PI * 2, 0, 1.1), M('#f4f4f4', { side: THREE.DoubleSide }), 17, 4.2, 17.5)); d.rotation.x = -.9; }
    // the counter: marble top, silver teapots, glasses, sugar cones, fresh mint, the big kettle
    const ct = grp(25.9, 0, 13.2); box(.8, 1.05, 5.4, M('#6b3f22'), 0, .52, 0, ct); box(.95, .08, 5.6, M('#e9e4da', { roughness: .2 }), 0, 1.08, 0, ct);
    for (let i = 0; i < 4; i++) teapot(0, 1.12, -2 + i * 1.3, ct, 1);
    for (let i = 0; i < 8; i++) cyl(.05, .04, .13, M('#d7f0e0', { transparent: true, opacity: .7, roughness: .1 }), -.25, 1.18, -2.3 + i * .32, ct, 10);
    [[.2, 2.2], [.2, 2.5]].forEach(q => mesh(new THREE.ConeGeometry(.12, .4, 12), M('#fbfbf6', { roughness: .6 }), q[0], 1.3, q[1], ct)); for (let i = 0; i < 5; i++) sph(.09, M('#3f9d45'), .25 + (i % 2) * .08, 1.18, -2.6 + i * .1, ct, 6);
    BLOCK.push({ x1: 25.4, x2: 28.4, z1: 10.2, z2: 16.2 });
    { const ket = grp(27.8, 0, 11); cyl(.35, .35, .9, M('#c9c9c9', { metalness: .85, roughness: .25 }), 0, 1.6, 0, ket, 16); cyl(.3, .35, 1.2, M('#6b3f22'), 0, .6, 0, ket, 12); const st = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.glow, color: col('#ffffff'), transparent: true, opacity: .25, depthWrite: false })); st.scale.setScalar(.9); st.position.y = 2.4; ket.add(st); ANIM.push(tt => { st.position.y = 2.3 + (tt * .6 % 1); st.material.opacity = .3 * (1 - tt * .6 % 1); }); }
    // shelves with glasses and the photo of the team, a clock
    for (let r = 0; r < 2; r++) { box(.3, .06, 4, M('#6b3f22'), 28.15, 2 + r * .7, 13.2); for (let i = 0; i < 9; i++) cyl(.05, .04, .14, M(r ? '#d7f0e0' : '#f2c14e', { transparent: true, opacity: .75, roughness: .1 }), 28.1, 2.1 + r * .7, 11.5 + i * .42, null, 8); }
    { const ph = mesh(new THREE.PlaneGeometry(1.4, .9), new THREE.MeshStandardMaterial({ map: TX.sign('RAJA ★ 1985', '#1d7a3a', '#ffffff') }), 15.32, 2.6, 13, null, false); ph.rotation.y = Math.PI / 2; const ck = mesh(new THREE.CircleGeometry(.35, 24), M('#fff8ea'), 15.32, 2.9, 15.5, null, false); ck.rotation.y = Math.PI / 2; }
    // the TV on the north wall (a tiny football match plays on it)
    { const tvc = document.createElement('canvas'); tvc.width = 128; tvc.height = 72; const tx = tvc.getContext('2d'); const tvt = new THREE.CanvasTexture(tvc); tvt.encoding = THREE.sRGBEncoding;
      box(2.2, 1.3, .2, M('#1a1a1a', { roughness: .3 }), 22.6, 2.55, 9.85); const scr = mesh(new THREE.PlaneGeometry(2, 1.12), new THREE.MeshBasicMaterial({ map: tvt }), 22.6, 2.55, 9.97, null, false); void scr;
      box(.12, .3, .5, M('#3b3b3b'), 22.6, 1.8, 9.75); let acc = 0; W._tvOn = true;
      const draw = tt => { tx.fillStyle = W._tvOn ? '#2f8f3f' : '#111'; tx.fillRect(0, 0, 128, 72); if (!W._tvOn) return; tx.strokeStyle = 'rgba(255,255,255,.7)'; tx.lineWidth = 1; tx.strokeRect(4, 4, 120, 64); tx.beginPath(); tx.moveTo(64, 4); tx.lineTo(64, 68); tx.stroke(); tx.beginPath(); tx.arc(64, 36, 9, 0, 7); tx.stroke();
        for (let i = 0; i < 10; i++) { tx.fillStyle = i < 5 ? '#4fdc6f' : '#e5483d'; tx.fillRect(20 + i * 9 + Math.sin(tt * 1.3 + i) * 12, 18 + (i * 13) % 40 + Math.cos(tt + i * 2) * 6, 3, 4); }
        tx.fillStyle = '#fff'; tx.beginPath(); tx.arc(64 + Math.sin(tt * 1.7) * 40, 36 + Math.sin(tt * 2.3) * 20, 2, 0, 7); tx.fill(); tx.fillStyle = 'rgba(0,0,0,.6)'; tx.fillRect(4, 4, 46, 10); tx.fillStyle = '#fff'; tx.font = 'bold 8px sans-serif'; tx.fillText(W._score || 'RCA 0-0 WAC', 6, 12); tvt.needsUpdate = true; };
      draw(0); ANIM.push((tt, dt) => { acc += dt; if (acc > .1) { acc = 0; draw(tt); } }); }
    // tables inside
    const t1 = table(21.4, 14.5, 2); { const cards = grp(21.4, .82, 14.5); for (let i = 0; i < 5; i++) { const c = mesh(new THREE.PlaneGeometry(.12, .18).rotateX(-Math.PI / 2), M('#fbf6ea'), -.2 + i * .1, 0, (i % 2) * .08, cards, false); c.rotation.y = i * .3; } } void t1;
    table(17.4, 15.9, 1); { const pp = mesh(new THREE.PlaneGeometry(.3, .4).rotateX(-Math.PI / 2), M('#fffdf6'), 17.3, .82, 15.8, null, false); pp.rotation.y = .3; cyl(.012, .012, .2, '#1d3f7a', 17.55, .83, 15.7, null, 4).rotation.z = Math.PI / 2; }
    table(23.2, 11.5, 1); table(18.3, 11.8, 2);
    [[21.4, 15.4, Math.PI], [21.4, 13.6, 0], [17.4, 16.8, Math.PI], [23.2, 12.4, Math.PI], [18.3, 12.7, Math.PI], [17.4, 11.8, Math.PI / 2]].forEach(q => chair(q[0], q[1], q[2]));
    BLOCK.push({ x: 21.4, z: 14.5, r: 1.05 }, { x: 17.4, z: 15.9, r: .95 }, { x: 23.2, z: 11.6, r: .85 }, { x: 18.3, z: 11.9, r: .85 }, { x: 21.4, z: 15.4, r: .5 }, { x: 17.4, z: 16.8, r: .5 }, { x: 23.2, z: 12.5, r: .5 });
    lantern(21.7, 2.9, 14, null, '#ffd88a'); lantern(17.5, 2.9, 12.5, null, '#ffd88a');
    ZONES.push({ id: 'cafedoor', x1: 19.1, x2: 21.5, z1: 8.6, z2: 9.9 }, { id: 'cafe', x1: 15, x2: 28.4, z1: 9.9, z2: 18.6 });
  }
  function teapot(x, y, z, p, s) { const g = grp(x, y, z, p); g.scale.setScalar(s || 1); const m = M('#d9d9d9', { metalness: .85, roughness: .22 }); const b = sph(.13, m, 0, .12, 0, g, 14); b.scale.y = .9; mesh(new THREE.ConeGeometry(.08, .14, 12), m, 0, .27, 0, g); sph(.025, m, 0, .35, 0, g, 6); const sp = cyl(.012, .025, .22, m, .15, .16, 0, g, 6); sp.rotation.z = -1; const h = mesh(new THREE.TorusGeometry(.07, .012, 6, 12, Math.PI), m, -.13, .16, 0, g); h.rotation.z = Math.PI / 2; return g; }
  /* open or close the school / café door for the day */
  W.setOpen = (k, open) => { DOORS[k].closed = !open; const d = { school: W._schoolDoor, cafe: W._cafeDoor, chouafa: W._chDoor, hammam: W._hamDoor }[k]; if (d) d.visible = !open; buildGrid(); };
  /* tea poured from high above the glass (Ba Larbi's show) */
  let pourS = null; W.pour = (on, x, z) => { if (!pourS) { pourS = cyl(.012, .02, 1, M('#c98a2a', { transparent: true, opacity: .85, emissive: '#6a3a00' }), 0, 0, 0, null, 6); } pourS.visible = on; if (on) pourS.position.set(x, 1.35, z); };
  /* ======================= DAR CHOUAFA (Thursday): a dark purple riad ======================= */
  const CH = W._ch = { scarves: [], candles: [], floaters: [], fx: 0, dance: 0, strings: null, lights: [] };
  function buildChouafa() {
    const f = o => fade('chouafa', o);
    const plum = TX.plum, gold = M('#b8892f', { metalness: .7, roughness: .35 });
    // the corridor from the blue door
    f(wall(-16.1, -2.2, -16.1, -5.6, 6, plum)); f(wall(-14.5, -2.2, -14.5, -5.6, 6, plum));
    lantern(-15.3, 3.4, -3.9, null, '#b070ff');
    // courtyard walls (the south side fades away when you are inside)
    f(wall(-18, -5.6, -16.1, -5.6, 7.5, plum)); f(wall(-14.5, -5.6, -8.6, -5.6, 7.5, plum));
    wall(-18, -15, -8.6, -15, 7.5, plum); wall(-17.6, -15, -17.6, -5.6, 7.5, plum); wall(-8.6, -5.6, -8.6, -15, 7.5, plum);
    // floor: black and violet zellige
    const zf = TX.zDark.clone(); zf.needsUpdate = true; zf.repeat.set(5, 5);
    mesh(new THREE.PlaneGeometry(9.4, 9.4).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: zf, roughness: .25, metalness: .2 }), -13.3, .012, -10.3, null, false);
    mesh(new THREE.PlaneGeometry(1.6, 3.6).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: zf, roughness: .3 }), -15.3, .012, -3.9, null, false);
    // dark zellige dado, gold band, carved plum plaster, cedar frieze
    const zd = band(TX.zDark, 5, .7), zb = band(TX.zbandDark, 6, 1), cv = band(TX.carvedDark, 5, 1), ced = M('#2a1426', { roughness: .5 });
    [[-18, -15, -8.6, -15], [-17.6, -5.6, -17.6, -15], [-8.6, -15, -8.6, -5.6]].forEach(q => {
      innerPanel(q[0], q[1], q[2], q[3], .75, 1.5, zd); innerPanel(q[0], q[1], q[2], q[3], 1.62, .25, zb); innerPanel(q[0], q[1], q[2], q[3], 4.6, 1.6, cv);
      const len = Math.hypot(q[2] - q[0], q[3] - q[1]); const fr = box(len, .4, .3, ced, (q[0] + q[2]) / 2, 6, (q[1] + q[3]) / 2); fr.rotation.y = -Math.atan2(q[3] - q[1], q[2] - q[0]); fr.translateZ(.4);
    });
    // the north arcade: three arches with heavy velvet curtains (someone hides behind the middle one…)
    for (let i = 0; i < 3; i++) archFrame(-15.6 + i * 2.3, -13.6, 1.5, 2.6, .45, M('#3a1a3a', { roughness: .6 }));
    box(7.2, 3.4, .45, M('#3a1a3a'), -13.3, 5.6, -13.6);
    const velvet = c => new THREE.MeshStandardMaterial({ color: col(c), roughness: .95, side: THREE.DoubleSide });
    CH.curtains = [-15.6, -13.3, -11].map((x, i) => { const cu = mesh(new THREE.PlaneGeometry(1.55, 3, 1, 8), velvet(['#3d0f4f', '#5a1670', '#3d0f4f'][i]), x, 1.5, -13.85, null, false); cu.userData.x0 = x; return cu; });
    ANIM.push(tt => CH.curtains.forEach((cu, i) => { const P2 = cu.geometry.attributes.position; for (let k = 0; k < P2.count; k++) { const y = P2.getY(k); P2.setZ(k, Math.sin(tt * (1.2 + i * .3) + y * 2) * .04 * (1.5 - y) * (1 + CH.fx)); } P2.needsUpdate = true; }));
    // behind the curtain: the backstage alcove (fan, a crate)
    box(.6, .6, .6, M('#4a3020'), -12.4, .3, -14.4);
    // a silhouette that dances on the north wall
    CH.shadow = mesh(new THREE.PlaneGeometry(2.2, 3.4), new THREE.MeshBasicMaterial({ map: TX.dancer, transparent: true, opacity: 0, depthWrite: false }), -13.3, 4.4, -14.68, null, false);
    // shelves of jars, herbs, a chameleon cage on the west wall
    for (let r = 0; r < 3; r++) { box(.4, .06, 4.2, M('#2a1426'), -17.1, 1.4 + r * .8, -10.3); for (let i = 0; i < 7; i++) { const jc = ['#5a2a7a', '#1f5a4a', '#7a2a3a', '#a08030', '#2a2a5a'][(r + i) % 5]; const j = cyl(.1, .12, .3 + (i % 3) * .08, M(jc, { transparent: true, opacity: .85, roughness: .15 }), -17.05, 1.6 + r * .8, -12.1 + i * .6, null, 8); void j; } }
    { const cg = grp(-17.05, 3.95, -8.3); box(.5, .6, .7, M('#2a1426', { wireframe: true }), 0, 0, 0, cg); const ch = sph(.08, M('#3f9d45'), 0, -.12, 0, cg, 8); ch.scale.set(2.2, .8, .9); ANIM.push(tt => ch.material.color.setHSL(.3 + Math.sin(tt * .3) * .08, .6, .35)); }
    // the magic mirror on the east wall (glows when it "answers")
    CH.mirror = mesh(new THREE.PlaneGeometry(1.4, 2.4), new THREE.MeshStandardMaterial({ color: col('#2a2238'), metalness: 1, roughness: .08, emissive: col('#6a2aa0'), emissiveIntensity: .15 }), -8.95, 1.9, -10.3, null, false); CH.mirror.rotation.y = -Math.PI / 2;
    { const fr = box(.12, 2.7, 1.7, gold, -8.92, 1.9, -10.3); void fr; }
    [[-8.95, -7.6], [-8.95, -13]].forEach(q => { const m = mesh(new THREE.CircleGeometry(.45, 24), new THREE.MeshStandardMaterial({ color: col('#3a3048'), metalness: 1, roughness: .1 }), q[0], 2.6, q[1], null, false); m.rotation.y = -Math.PI / 2; cyl(.5, .5, .05, gold, q[0] + .03, 2.6, q[1], null, 24).rotation.z = Math.PI / 2; });
    // carpets and cushions
    const rug = TX.carpet.clone(); rug.needsUpdate = true; mesh(new THREE.PlaneGeometry(4.2, 3.2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: rug, color: col('#a080c0'), roughness: 1 }), -13.3, .03, -9.9, null, false);
    [[-16.4, -7.2], [-16.4, -9.6], [-16.4, -12], [-10.6, -6.6], [-12.2, -6.6]].forEach((q, i) => { const c = box(1.1, .32, 1.1, M(['#5a1670', '#2a1426', '#7a2a5a'][i % 3], { roughness: 1 }), q[0], .16, q[1]); void c; });
    BLOCK.push({ x1: -17.4, x2: -15.8, z1: -12.8, z2: -6.6 });
    // the kanoun (brazier): glowing coals, flames, purple smoke
    const kn = grp(-13.3, 0, -10.2); cyl(.55, .35, .45, M('#6a3a22'), 0, .23, 0, kn, 14); cyl(.3, .2, .35, M('#3a2418'), 0, .62, 0, kn, 12); const bowl = cyl(.6, .45, .25, M('#4a2a1a'), 0, .9, 0, kn, 16); void bowl;
    CH.coals = []; for (let i = 0; i < 12; i++) CH.coals.push(sph(.09, M('#ff5a1a', { emissive: '#ff3a00' }), Math.cos(i * 1.7) * .3 * (i % 3) / 2, 1.05, Math.sin(i * 1.7) * .3 * (i % 3) / 2, kn, 6));
    const glowS = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.glow, color: col('#ff7a2a'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .8 })); glowS.scale.setScalar(2.4); glowS.position.y = 1.2; kn.add(glowS);
    CH.flames = []; for (let i = 0; i < 5; i++) { const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.glow, color: col(i % 2 ? '#ffb040' : '#ff5a20'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); kn.add(fl); CH.flames.push(fl); }
    CH.smoke = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.smoke, color: col(i % 3 ? '#9a6ad0' : '#d8c8f0'), transparent: true, depthWrite: false, opacity: .3 })); kn.add(s); CH.smoke.push(s); }
    CH.flare = 0; BLOCK.push({ x: -13.3, z: -10.2, r: 1 });
    ANIM.push((tt, dt) => {
      CH.flare = Math.max(0, CH.flare - dt * .6); const fx = CH.fx, fl = CH.flare;
      CH.coals.forEach((c, i) => c.material.emissiveIntensity = 1.2 + Math.sin(tt * 7 + i) * .4 + fl * 2);
      glowS.material.opacity = .6 + Math.sin(tt * 9) * .1 + fl * .4; glowS.scale.setScalar(2.4 + fl * 3); glowS.material.color.set(fl > .2 ? '#d060ff' : '#ff7a2a');
      CH.flames.forEach((s, i) => { const q = (tt * (1.6 + i * .2) + i / 5) % 1; s.position.set(Math.sin(tt * 5 + i) * .12, 1.15 + q * (.7 + fl * 1.5), Math.cos(tt * 4 + i) * .12); s.scale.setScalar((.5 + fl) * (1 - q * .7)); s.material.opacity = .9 * (1 - q); if (fl > .2) s.material.color.set(i % 2 ? '#e0a0ff' : '#a040ff'); else s.material.color.set(i % 2 ? '#ffb040' : '#ff5a20'); });
      CH.smoke.forEach((s, i) => { const q = (tt * (.12 + fx * .05) + i / 14) % 1, a = q * 6 + i; s.position.set(Math.sin(a) * (.3 + q * 1.4) * (1 + fx), 1.3 + q * (5 + fx * 2), Math.cos(a) * (.3 + q * 1.4) * (1 + fx)); s.scale.setScalar(.6 + q * 2.6); s.material.opacity = (.32 + fx * .15) * Math.sin(q * Math.PI); });
      if (CH.lights[1]) CH.lights[1].intensity = W._mood === 'chouafa' ? 2.2 + Math.sin(tt * 11) * .3 + Math.sin(tt * 7) * .2 + fl * 5 : 0;
    });
    // candles everywhere (some of them will float during the ritual)
    const candle = (x, y, z, h, float) => { const g = grp(x, y, z); cyl(.06, .06, h, M('#efe6d0'), 0, h / 2, 0, g, 8); const fm = mesh(new THREE.ConeGeometry(.035, .12, 6), new THREE.MeshBasicMaterial({ color: col('#ffd27a') }), 0, h + .07, 0, g, false); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.glow, color: col('#ffb860'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .6 })); s.scale.setScalar(.7); s.position.y = h + .1; g.add(s); const c = { g, fm, s, y0: y, x0: x, z0: z, ph: rnd() * 6, float }; CH.candles.push(c); if (float) CH.floaters.push(c); return c; };
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; candle(-13.3 + Math.cos(a) * 2.5, 0, -10.2 + Math.sin(a) * 2.1, .2 + (i % 3) * .12, i % 2 === 0); }
    for (let i = 0; i < 9; i++) candle(-17.05, 1.43 + (i % 3) * .8, -12.6 + Math.floor(i / 3) * 2.4, .18, false);
    for (let i = 0; i < 6; i++) candle(-15.6 + (i % 3) * 2.3, 0, -13.2, .5 + (i % 2) * .2, false);
    ANIM.push((tt) => CH.candles.forEach(c => { const k = .8 + Math.sin(tt * 13 + c.ph) * .12 + Math.sin(tt * 7.3 + c.ph) * .1; c.s.material.opacity = .55 * k; c.fm.scale.y = k; c.s.scale.setScalar(.6 + k * .2);
      if (c.float) { const up = CH.fx * (1.4 + Math.sin(c.ph) * .6) + CH.dance * .6; c.g.position.y = c.y0 + up + Math.sin(tt * 1.5 + c.ph) * .1 * CH.fx; const a = Math.atan2(c.z0 + 10.2, c.x0 + 13.3) + tt * .25 * CH.dance; const r = Math.hypot(c.x0 + 13.3, c.z0 + 10.2); c.g.position.x = -13.3 + Math.cos(a) * r; c.g.position.z = -10.2 + Math.sin(a) * r; } }));
    // the dancing scarves ("the invisible ones"), and the hidden strings that move them
    const scarfCols = ['#8a2be2', '#d4a017', '#b0103a', '#1a1a2e', '#ff4fd8'];
    for (let i = 0; i < 5; i++) { const sc = mesh(new THREE.PlaneGeometry(.45, 1.7, 1, 10), new THREE.MeshStandardMaterial({ color: col(scarfCols[i]), side: THREE.DoubleSide, roughness: .6, transparent: true, opacity: .92, emissive: col(scarfCols[i]), emissiveIntensity: .25 }), -13.3, -5, -10.2, null, false); sc.userData.i = i; CH.scarves.push(sc); }
    { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(5 * 6), 3)); CH.strings = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: col('#f4f4f4'), transparent: true, opacity: .85 })); CH.strings.visible = false; SC.add(CH.strings); }
    ANIM.push((tt) => { const on = CH.fx > .01;
      CH.scarves.forEach((sc, i) => { sc.visible = on; if (!on) return; const a = tt * (.7 + CH.dance * .9) + i / 5 * Math.PI * 2, r = 1.6 + Math.sin(tt * .8 + i) * .4 + CH.dance * .5;
        sc.position.set(-13.3 + Math.cos(a) * r, .4 + CH.fx * (1.3 + Math.sin(tt * 1.3 + i * 2) * .4), -10.2 + Math.sin(a) * r); sc.rotation.set(Math.sin(tt * 2 + i) * .3, -a, Math.sin(tt * 3 + i) * .2);
        const P2 = sc.geometry.attributes.position; for (let k = 0; k < P2.count; k++) { const y = P2.getY(k); P2.setZ(k, Math.sin(tt * 4 + y * 3 + i) * .18 * (.85 - y)); } P2.needsUpdate = true; });
      if (CH.strings.visible) { const A = CH.strings.geometry.attributes.position; const h = W.actor('said') ? W.actor('said').g.position : { x: -13, z: -14.3 }; CH.scarves.forEach((sc, i) => { A.setXYZ(i * 2, h.x + .2, 1.5, h.z + .3); A.setXYZ(i * 2 + 1, sc.position.x, sc.position.y + .8, sc.position.z); }); A.needsUpdate = true; }
      CH.shadow.material.opacity = CH.dance * .4; CH.shadow.position.x = -13.3 + Math.sin(tt * .9) * 2.2; CH.shadow.scale.x = Math.sin(tt * 2.3) > 0 ? 1 : -1; });
    // the guembri (bass lute) of the gnawa musician
    { const gm = grp(-15.7, .62, -11.2); gm.rotation.set(0, Math.PI / 2, -.5); box(.5, .2, .26, M('#7a4a22'), 0, 0, 0, gm); const nk = cyl(.03, .03, 1, M('#5a3a1a'), .7, 0, 0, gm, 6); nk.rotation.z = Math.PI / 2; mesh(new THREE.CircleGeometry(.1, 16), M('#e8dcc0'), 0, .101, 0, gm, false).rotation.x = -Math.PI / 2; }
    // violet motes spiralling up
    { const N = 90, g = new THREE.BufferGeometry(), P = new Float32Array(N * 3); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); const pts = new THREE.Points(g, new THREE.PointsMaterial({ map: TX.glow, color: col('#c890ff'), size: .22, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .8 })); SC.add(pts); CH.motes = pts;
      ANIM.push(tt => { pts.visible = W._mood === 'chouafa'; if (!pts.visible) return; for (let i = 0; i < N; i++) { const q = (tt * (.05 + CH.fx * .06) + i / N) % 1, a = q * 12 + i * 2.4, r = .6 + (i % 7) * .55; P[i * 3] = -13.3 + Math.cos(a) * r; P[i * 3 + 1] = q * 6.5; P[i * 3 + 2] = -10.2 + Math.sin(a) * r * .85; } g.attributes.position.needsUpdate = true; pts.material.size = .18 + CH.fx * .12; }); }
    // lights for the dark mood (off outside)
    const L1 = new THREE.PointLight(col('#9a4dff'), 0, 16, 2); L1.position.set(-13.3, 4.2, -9.5); SC.add(L1);
    const L2 = new THREE.PointLight(col('#ff7a2a'), 0, 9, 2); L2.position.set(-13.3, 1.5, -10.2); SC.add(L2); CH.lights = [L1, L2];
    // hanging lanterns with coloured glass
    [[-15.8, -7.6, '#a060ff'], [-10.8, -7.6, '#ff60c0'], [-15.8, -12.4, '#ff9040'], [-10.8, -12.4, '#7a60ff'], [-13.3, -6.9, '#c070ff']].forEach(q => lantern(q[0], 4.4, q[1], null, q[2]));
    f(sign('دار الشوافة\nDAR CHOUAFA', -16.7, 3.3, -1.88, 1.6, 1.6, 0, '#1b0f2e', '#e8c8ff'));
    ZONES.push({ id: 'chdoor', x1: -16.1, x2: -14.5, z1: -5.6, z2: -2.2 }, { id: 'chouafa', x1: -17.6, x2: -8.6, z1: -15, z2: -5.6 });
  }
  /* ritual effects: level 0 (calm) … 1 (the invisible ones dance) */
  const SPIN = {}; W.spin = (id, sp) => { const a = W.actor(id); if (!a) return; if (SPIN[id]) { ANIM.splice(ANIM.indexOf(SPIN[id]), 1); delete SPIN[id]; } if (sp) { SPIN[id] = (tt, dt) => { a.g.rotation.y += sp * dt; }; ANIM.push(SPIN[id]); } };
  W.chFX = (fx, dance) => { CH.fx = fx; CH.dance = dance || 0; if (!fx && CH.strings) CH.strings.visible = false; };
  W.chFlare = () => { CH.flare = 1; window.Sound && Sound.flare && Sound.flare(); };
  W.chMirror = on => { CH.mirror.material.emissiveIntensity = on ? 1.4 : .15; };
  W.chReveal = k => { CH.curtains[1].position.x = CH.curtains[1].userData.x0 + k * 1.25; CH.curtains[1].scale.x = 1 - k * .7; CH.strings.visible = k > .5; };
  W.chShoe = on => { if (!CH.shoe) { CH.shoe = sph(.08, M('#c0392b'), -12.85, .06, -13.72, null, 8); CH.shoe.scale.set(1, .6, 1.8); } CH.shoe.visible = on; };

  /* ======================= THE HAMMAM (Friday): cold, warm and hot rooms ======================= */
  const HM = W._hm = { steam: [] };
  function buildHammam() {
    const f = o => fade('hammam', o);
    const tad = c => { const t = TX.tadelakt.clone(); t.needsUpdate = true; return t; };
    const rooms = [{ x: -14, c: '#e8dcc8', n: 'COLD' }, { x: -10, c: '#e3b97a', n: 'WARM' }, { x: -6, c: '#d98a4a', n: 'HOT' }];
    // outer walls (south side + roof fade when you are inside)
    wall(-16, 3.4, -14.7, 3.4, 3.4, TX.whitewash); wall(-13.3, 3.4, -4, 3.4, 3.4, TX.whitewash); wall(-16, 3.4, -16, 12.6, 3.4, TX.whitewash); wall(-4, 3.4, -4, 12.6, 3.4, TX.whitewash); f(wall(-16, 12.6, -4, 12.6, 3.4, TX.whitewash));
    // partitions with doorways
    [-12, -8].forEach(x => { wall(x, 3.4, x, 7, 3.2, TX.whitewash); wall(x, 9, x, 12.6, 3.2, TX.whitewash); BLOCK.push({ x1: x - .45, x2: x + .45, z1: 3, z2: 7.2 }, { x1: x - .45, x2: x + .45, z1: 8.8, z2: 13 }); });
    rooms.forEach((r, i) => {
      // tadelakt (polished plaster) inner walls coloured by temperature, wet shiny floor
      const m = new THREE.MeshStandardMaterial({ map: tad(), color: col(r.c), roughness: .25, metalness: .05 });
      [[r.x - 1.7, 3.71, 3.4, 0], [r.x - 1.69, 8, 8.6, Math.PI / 2], [r.x + 1.69, 8, 8.6, -Math.PI / 2]].forEach(q => { const p = mesh(new THREE.PlaneGeometry(q[2], 2.9), m, q[3] ? q[0] : r.x, 1.5, q[3] ? q[1] : q[1], null, false); p.rotation.y = q[3]; });
      const fl = TX.hfloor.clone(); fl.needsUpdate = true; fl.repeat.set(2, 4); mesh(new THREE.PlaneGeometry(3.6, 8.8).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: fl, roughness: .08, metalness: .15, color: col(r.c) }), r.x, .015, 8, null, false);
      // roof slab and dome with star skylights
      f(box(4, .25, 9.2, M('#efe6d6'), r.x, 3.5, 8)); const dm = f(mesh(new THREE.SphereGeometry(1.7, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), M('#f4efe6', { roughness: .7 }), r.x, 3.6, 8.6));
      for (let s = 0; s < 7; s++) { const a = s / 7 * Math.PI * 2, st = f(mesh(new THREE.CircleGeometry(.12, 5), new THREE.MeshBasicMaterial({ color: col('#fff4c0') }), r.x + Math.cos(a) * .9, 4.85, 8.6 + Math.sin(a) * .9, null, false)); st.rotation.x = -Math.PI / 2 + .5; st.lookAt(r.x + Math.cos(a) * 3, 8, 8.6 + Math.sin(a) * 3); }
      void dm;
      // light shafts from the skylights (visible when the roof is cut away)
      for (let s = 0; s < 3; s++) { const sh = mesh(new THREE.CylinderGeometry(.12, .4, 3.4, 8, 1, true), new THREE.MeshBasicMaterial({ color: col('#fff1c8'), transparent: true, opacity: .12, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), r.x - .7 + s * .7, 1.7, 8.6 + (s - 1) * .5, null, false); sh.rotation.z = .12; HM.shafts = (HM.shafts || []).concat(sh); }
      // benches, buckets, bowls
      box(3.4, .45, .7, M('#e8e0d0', { roughness: .2 }), r.x, .23, 12.05); BLOCK.push({ x1: r.x - 1.8, x2: r.x + 1.8, z1: 11.6, z2: 12.6 });
      for (let b = 0; b < 3; b++) { const bx = r.x - 1.1 + b * 1.1, bc = ['#1a1a1a', '#1d5fa8', '#1a1a1a'][b]; const bk = cyl(.26, .2, .45, M(bc, { roughness: .4 }), bx, .23, 4.3, null, 14); void bk; cyl(.24, .24, .02, M('#9fd4e8', { roughness: .05, transparent: true, opacity: .8 }), bx, .43, 4.3, null, 14); }
      BLOCK.push({ x1: r.x - 1.6, x2: r.x + 1.6, z1: 3.8, z2: 4.7 });
      cyl(.18, .1, .1, M('#c87533', { metalness: .8, roughness: .3 }), r.x + .8, .5, 11.9, null, 12);
      // steam: more and denser towards the hot room
      for (let s = 0; s < 6 + i * 5; s++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.smoke, color: col('#ffffff'), transparent: true, depthWrite: false, opacity: 0 })); sp.userData = { x: r.x, i: s, n: 6 + i * 5, k: i }; SC.add(sp); HM.steam.push(sp); }
      sign(r.n, r.x, 2.6, 3.74, 1, .4, 0, '#1d5fa8', '#ffffff');
    });
    // the hot room: a basin of steaming water and a tap
    { const b = grp(-6, 0, 6.2); box(2.2, .7, 1, M('#d6c2a0', { roughness: .2 }), 0, .35, 0, b); mesh(new THREE.PlaneGeometry(2, .8).rotateX(-Math.PI / 2), M('#8fc8d8', { roughness: .02, transparent: true, opacity: .85 }), 0, .66, 0, b, false); box(.1, .5, .1, M('#c87533', { metalness: .8 }), .8, 1, -.4, b); BLOCK.push({ x1: -7.3, x2: -4.7, z1: 5.5, z2: 6.9 }); }
    ANIM.push((tt) => { const inside = W._mood === 'hammam'; HM.steam.forEach(sp => { const u = sp.userData, q = (tt * (.06 + u.k * .02) + u.i / u.n) % 1; sp.position.set(u.x - 1.4 + ((u.i * 37) % 28) / 10, .3 + q * 3.2, 4.6 + ((u.i * 53) % 70) / 10); sp.scale.setScalar(1 + q * 2.2 + u.k * .4); sp.material.opacity = (inside ? .16 + u.k * .06 : .02) * Math.sin(q * Math.PI); });
      (HM.shafts || []).forEach((s, i) => s.material.opacity = inside ? .1 + Math.sin(tt * .7 + i) * .04 : 0); });
    // the entrance on the alley: a carved wooden door
    archFrame(-14, 3.4, 1.3, 2.4, .7, M('#e8d8b8')); W._hamDoor = archDoor(-14, 3.12, 1.2, 2.3, TX.door);
    sign('حمام\nHAMMAM', -14, 3, 3.06, 1, .9, Math.PI, '#1d5fa8', '#ffffff');
    lantern(-15, 2.8, 2.9, null, '#ffd88a');
    ZONES.push({ id: 'hamdoor', x1: -14.7, x2: -13.3, z1: 1.9, z2: 4 }, { id: 'hammam', x1: -16, x2: -4, z1: 4, z2: 12.6 });
  }

  /* ======================= Saturday: the roof terrace behind the riad, and the bus ======================= */
  const RF = W._rf = {};
  function buildRoof() {
    const y = 8.5, g = RF.g = grp(-27, y, -11);
    box(17.6, .3, 4.2, M('#d9b48a'), 0, -.15, 0, g); [[0, -2.05, 17.6, .2], [-8.75, 0, .2, 4.2], [8.75, 0, .2, 4.2]].forEach(q => box(q[2], .7, q[3], M('#e3bf8f'), q[0], .35, q[1], g));
    const tk = grp(6.5, 0, -.6, g); cyl(.6, .6, 1.3, M('#e8e8e8', { metalness: .3, roughness: .4 }), 0, .95, 0, tk, 16); [-.4, .4].forEach(k => box(.1, .3, .9, M('#8a8a8a'), k, .15, 0, tk));
    const dish = mesh(new THREE.SphereGeometry(.55, 16, 8, 0, Math.PI * 2, 0, 1.1), M('#f4f4f4', { side: THREE.DoubleSide }), -6, .9, -1, g); dish.rotation.x = -.9;
    const ln = cyl(.01, .01, 6, '#dddddd', -1.5, 1.6, .6, g, 3); ln.rotation.z = Math.PI / 2; ['#f2c14e', '#c0503a', '#1d5fa8', '#f4efe4'].forEach((c, i) => mesh(new THREE.PlaneGeometry(.6, .8), new THREE.MeshStandardMaterial({ color: col(c), side: THREE.DoubleSide }), -3.8 + i * 1.5, 1.15, .6, g, false));
    for (let i = 0; i < 3; i++) { cyl(.25, .18, .4, M('#b5552f'), -2 + i * 1.6, .2, -1.6, g, 10); sph(.3, M('#3f8f4a'), -2 + i * 1.6, .55, -1.6, g, 6); }
    // Bechir's secret stash behind the water tank
    const st = RF.stash = grp(7.6, 0, -1.3, g);
    const spoon = cyl(.02, .02, .3, M('#d9d9d9', { metalness: .9, roughness: .2 }), 0, .03, .2, st, 6); spoon.rotation.z = Math.PI / 2;
    const sock = box(.12, .06, .35, M('#c0392b'), -.3, .03, 0, st); sock.rotation.y = .5;
    [-.06, .06].forEach(k => { const gl = mesh(new THREE.TorusGeometry(.05, .008, 6, 16), M('#1a1a1a'), .25 + k, .05, -.15, st); gl.rotation.x = Math.PI / 2; });
    const key = box(.2, .02, .05, M('#c9a13a', { metalness: .8 }), -.1, .02, -.3, st); key.rotation.y = 1;
    const br = RF.bracelet = mesh(new THREE.TorusGeometry(.1, .025, 10, 24), M('#ffcc33', { metalness: 1, roughness: .15, emissive: '#7a5a00', emissiveIntensity: .4 }), .1, .04, .05, st); br.rotation.x = Math.PI / 2;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.glow, color: col('#fff0a0'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .9 })); sp.position.set(.1, .15, .05); st.add(sp);
    ANIM.push(tt => { sp.scale.setScalar(.25 + Math.abs(Math.sin(tt * 3)) * .35); br.rotation.z = tt * .3; });
    // a cat that lives on the roof (Bechir's double, used in the finale)
    RF.cat = People.cat({ fur: '#e8a15a', whitePaws: true, whiteChest: true, collar: '#2a6fd6', stripes: '#c97a3a', bechir: true }); RF.cat.g.position.set(7.1, 0, -.9); RF.cat.g.rotation.y = -1.2; g.add(RF.cat.g); RF.cat.state = 'sleep'; RF.cat.t = 999;
    ANIM.push((tt, dt) => { if (RF.g.visible) RF.cat.update(dt, tt, { walkable: () => false, roam: () => null, player: { x: 0, z: 0 } }); });
    // a ladder in the courtyard leading up
    const ld = grp(-21, 0, -8.6); [-.3, .3].forEach(k => box(.08, 8.8, .08, M('#7a5130'), k, 4.4, 0, ld)); for (let i = 0; i < 14; i++) box(.6, .06, .06, M('#7a5130'), 0, .4 + i * .6, 0, ld); ld.rotation.x = -.08; RF.ladder = ld;
  }
  W.roofCat = act => { if (act === 'wake') { RF.cat.state = 'sit'; RF.cat.t = 999; } };
  W.onRoof = (id, x, z, ry) => { const a = W.actor(id); a.g.position.set(x, 8.5, z); if (ry !== undefined) a.g.rotation.y = ry; };
  W.takeBracelet = () => { RF.bracelet.visible = false; };
  let bus = null;
  function buildBus() {
    bus = grp(33, 0, 1.2); bus.visible = false;
    box(7, 2.4, 2.4, M('#f4f4f4', { roughness: .4 }), 0, 1.6, 0, bus); box(7.02, .7, 2.42, M('#1d5fa8'), 0, 1, 0, bus); box(6.2, .7, 2.44, M('#2a3440', { roughness: .1, metalness: .4 }), -.2, 2.25, 0, bus); box(.1, 1, 2, M('#2a3440', { roughness: .1, metalness: .4 }), 3.5, 2.1, 0, bus);
    [[-2.3, 1.2], [-2.3, -1.2], [2.3, 1.2], [2.3, -1.2]].forEach(q => { const w = cyl(.45, .45, .3, M('#1a1a1a'), q[0], .45, q[1], bus, 14); w.rotation.x = Math.PI / 2; });
    mesh(new THREE.PlaneGeometry(4, .5), new THREE.MeshBasicMaterial({ map: TX.sign('CHEFCHAOUEN', '#1d5fa8', '#ffffff') }), 0, 3.05, 1.22, bus, false);
  }
  W.bus = (show, drive) => new Promise(res => { bus.visible = show; if (!drive) return res(); const t0 = performance.now(); const f = () => { const k = (performance.now() - t0) / 4000; bus.position.x = 33 + k * k * 30; if (k < 1) requestAnimationFrame(f); else res(); }; f(); });

  /* ======================= moods: lighting for night, the chouafa and the hammam ======================= */
  W._mood = 'day';
  W.setMood = function (m) {
    if (m === W._mood) return; W._mood = m; const u = W._sky.material.uniforms;
    const P = { day: ['#4fa3e0', '#bfe3f5', '#ffe4bd', 2.6, .55, '#f0dcc0', 70, 190, .95, '#cfe4ff'], night: ['#060a20', '#141c3c', '#2a2240', .18, .22, '#121628', 25, 120, .78, '#5a6aa0'],
      chouafa: ['#07020f', '#1a0a2a', '#2a0f3a', .05, .22, '#14081f', 12, 60, 1.1, '#6a3a9a'], hammam: ['#c9b89a', '#e8dcc8', '#fff0d8', .9, .6, '#efe4d2', 8, 70, 1, '#fff0d8'] }[m];
    u.a.value.set(P[0]); u.b.value.set(P[1]); u.c.value.set(P[2]); W._sun.intensity = P[3]; W._hemi.intensity = P[4]; W._hemi.color.copy(col(P[9])); SC.fog.color.copy(col(P[5])); SC.fog.near = P[6]; SC.fog.far = P[7]; R.toneMappingExposure = P[8];
    CH.lights[0].intensity = m === 'chouafa' ? 3.2 : 0; window.Sound && Sound.mode && Sound.mode(m);
  };
  W.moodFor = z => (z === 'chouafa' || z === 'chdoor') ? 'chouafa' : (z === 'hammam' || z === 'hamdoor') ? 'hammam' : (W._night ? 'night' : 'day');
  W.setNight = on => { W._night = on; W.setMood(W.moodFor(W._zone)); };
  /* ---------------- props for cut-scenes ---------------- */
  let sandal = null; const splashes = [];
  function buildProps() {
    sandal = grp(); const sm = M('#f2c14e', { roughness: .5 }); const sole = sph(.12, sm, 0, 0, 0, sandal, 12); sole.scale.set(.75, .3, 1.9); const strap = mesh(new THREE.TorusGeometry(.08, .02, 6, 16, Math.PI), M('#c0392b'), 0, .02, .05, sandal); strap.rotation.x = -Math.PI / 2; sandal.visible = false;
  }

  /* ---------------- engine ---------------- */
  W.init = function (canvas, opts) {
    try { R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { return false; }
    R.outputEncoding = THREE.sRGBEncoding; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = .95; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
    SC = new THREE.Scene(); SC.fog = new THREE.Fog(col('#f0dcc0'), 70, 190);
    CAM = new THREE.PerspectiveCamera(40, 1, .3, 900);
    build(); buildMore(); buildSchool(); buildCafe(); buildChouafa(); buildHammam(); buildRoof(); buildBus(); buildNPCs(); buildGrid(); buildCats(); buildMule(); buildProps();
    player = person(Object.assign({ x: -25, z: 4 }, LOOK.m)); player.g.rotation.y = Math.PI; player.lookG = 'm{}';
    beacon = new THREE.Group(); const ring = mesh(new THREE.TorusGeometry(.9, .07, 8, 32).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: col('#ffd36a') }), 0, .05, 0, beacon, false);
    const beam = mesh(new THREE.CylinderGeometry(.5, .9, 6, 16, 1, true), new THREE.MeshBasicMaterial({ color: col('#ffe08a'), transparent: true, opacity: .18, side: THREE.DoubleSide, depthWrite: false }), 0, 3, 0, beacon, false);
    ANIM.push(tt => { ring.scale.setScalar(1 + Math.sin(tt * 3) * .1); beam.material.opacity = .14 + Math.sin(tt * 2) * .05; }); SC.add(beacon); beacon.visible = false;
    camTarget = new THREE.Vector3(-25, 0, 4); CAM.position.set(-25, 18, 20);
    W.opts = opts || {};
    // input
    const cv = R.domElement; let down = null;
    cv.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
    cv.addEventListener('pointerup', e => { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8) return; click(e); });
    cv.addEventListener('wheel', e => { if (inputLocked) return; zoom = cl(zoom * (e.deltaY > 0 ? 1.1 : .9), .6, 1.6); e.preventDefault(); }, { passive: false });
    cv.addEventListener('pointermove', e => { if (inputLocked) return; const h = pick(e); cv.style.cursor = h && (h.npc || h.cat) ? 'pointer' : 'default'; });
    addEventListener('keydown', e => { if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) return; keys[e.key.toLowerCase()] = true; if (e.key.toLowerCase() === 'e' && !inputLocked) talkNearest(); });
    addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);
    addEventListener('blur', () => keys = {});
    resize(); addEventListener('resize', resize);
    clock = new THREE.Clock(); loop(); return true;
  };
  function resize() { R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.setSize(innerWidth, innerHeight, false); CAM.aspect = innerWidth / innerHeight; CAM.updateProjectionMatrix(); }
  const ray = new THREE.Raycaster();
  function pick(e) {
    const rc = R.domElement.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - rc.left) / rc.width * 2 - 1, -(e.clientY - rc.top) / rc.height * 2 + 1), CAM);
    const hits = ray.intersectObjects(Object.values(NPC).filter(n => n.g.visible).map(n => n.g).concat(Object.values(CATS).map(c => c.g)), true);
    if (hits.length) { const u = hits[0].object.userData; if (u.cat) return { cat: u.cat }; return { npc: u.npc }; }
    const t2 = ray.ray.origin.y / -ray.ray.direction.y; if (t2 > 0) { const p = ray.ray.origin.clone().addScaledVector(ray.ray.direction, t2); return { x: p.x, z: p.z }; } return null;
  }
  function click(e) {
    if (inputLocked) return; const h = pick(e); if (!h) return;
    if (h.npc) return approach(h.npc);
    if (h.cat) { const c = CATS[h.cat].g.position; return W.walkTo(c.x + .9, c.z + .9, () => { player.g.rotation.y = Math.atan2(c.x - player.g.position.x, c.z - player.g.position.z); W.opts.onCat && W.opts.onCat(h.cat); }); }
    W.walkTo(h.x, h.z); showClick(h.x, h.z);
  }
  let clickFx;
  function showClick(x, z) { if (!clickFx) { clickFx = mesh(new THREE.RingGeometry(.25, .38, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .9 }), 0, .04, 0, null, false); } clickFx.position.set(x, .04, z); clickFx.material.opacity = .9; clickFx.scale.setScalar(1); }
  function approach(id) { const n = NPC[id]; const p = n.g.position; const front = new THREE.Vector3(Math.sin(n.home.ry), 0, Math.cos(n.home.ry)); let tx = p.x + front.x * 1.6, tz = p.z + front.z * 1.6;
    if (NPC_DEF[id].ap) { tx = NPC_DEF[id].ap[0]; tz = NPC_DEF[id].ap[1]; }
    if (id === 'hamid' || id === 'zineb') { tx = p.x; tz = p.z + 3.6; } if (id === 'hamza') { tx = p.x; tz = 16.5; } if (id === 'driss') { tx = p.x; tz = 5.2; }
    W.walkTo(tx, tz, () => { faceEach(id); W.opts.onNpc && W.opts.onNpc(id); }); }
  function faceEach(id) { const n = NPC[id], a = player.g.position, b = n.g.position; player.g.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); if (!NPC_DEF[id].sit && !NPC_DEF[id].seller) n.g.rotation.y = Math.atan2(a.x - b.x, a.z - b.z); }
  function talkNearest() { const p = player.g.position; let best = null, bd = 4.5; Object.entries(NPC).forEach(([id, n]) => { const d = n.g.position.distanceTo(p); if (d < bd) { bd = d; best = id; } }); if (best) approach(best); }
  W.walkTo = function (x, z, cb) { const p = player.g.position; path = astar(p.x, p.z, x, z); onArrive = cb || null; if (!path.length && cb) { onArrive = null; cb(); } };
  W.teleport = (x, z, ry) => { player.g.position.set(x, 0, z); if (ry !== undefined) player.g.rotation.y = ry; path = []; camTarget.set(x, 0, z); };
  W.playerPos = () => ({ x: player.g.position.x, z: player.g.position.z });
  W.lock = v => { inputLocked = v; if (v) { path = []; keys = {}; } };
  W.setBeacon = (x, z) => { if (x == null) { beacon.visible = false; return; } beacon.visible = true; beacon.position.set(x, 0, z); };
  W.npcPos = id => NPC[id] && NPC[id].g.position;
  W.talking = (id, on) => { if (NPC[id]) NPC[id].talking = on; if (id === 'you') player.talking = on; };
  W.zoneAt = (x, z) => { const Zs = ZONES.filter(q => x >= q.x1 && x <= q.x2 && z >= q.z1 && z <= q.z2); return Zs.length ? Zs[0].id : null; };
  W.face = faceEach;
  W.projectHead = id => { const o = id === 'you' ? player : (NPC[id] || (CATS[id] && { g: CATS[id].g, body: { scale: { x: .3 }, position: { y: 0 } } })); if (!o || !o.g.visible) return null; const v = o.g.position.clone(); v.y += 2.05 * (o.body.scale.x || 1) + o.body.position.y; v.project(CAM); if (v.z > 1) return null; return { x: (v.x * .5 + .5) * innerWidth, y: (-v.y * .5 + .5) * innerHeight }; };
  // cinematic camera: shot(posArray, lookArray, seconds) ; follow() returns to the game camera
  W.shot = (pos, look, dur) => { shot = { p0: CAM.position.clone(), l0: camTarget.clone().setY(shotLookY), p1: new THREE.Vector3(...pos), l1: new THREE.Vector3(...look), t: 0, d: REDUCED ? .01 : (dur || 1.2), hold: true }; };
  let shotLookY = 1;
  W.follow = () => { if (shot && !shot.back) { shot = { p0: CAM.position.clone(), l0: shot.l1.clone(), back: true, t: 0, d: REDUCED ? .01 : .9 }; } };
  /* is the view from cam to target clear of walls, trees and roofs? */
  const losRay = new THREE.Raycaster();
  function blockers() { if (W._blk) return W._blk; const out = []; SC.traverse(o => { if (!o.isMesh) return; let p = o, skip = false; while (p) { if (p.userData && (p.userData.npc || p.userData.cat)) { skip = true; break; } p = p.parent; } if (p === player.g) skip = true;
      const m = o.material; if (skip || (m && (m.transparent || m.isShaderMaterial)) || o.geometry.type === 'PlaneGeometry' && o.rotation.x < -1.4) return; out.push(o); }); W._blk = out; return out; }
  const shown = o => { while (o) { if (!o.visible) return false; o = o.parent; } return true; };
  const hitsShown = () => losRay.intersectObjects(blockers(), false).some(h => shown(h.object));
  function clear(cam, look) { const dir = look.clone().sub(cam), d = dir.length(); dir.normalize(); losRay.set(cam, dir); losRay.near = 0; losRay.far = d - .4; if (hitsShown()) return false;
    losRay.set(look.clone().addScaledVector(dir, -.4), dir.clone().negate()); losRay.far = d - .2; return !hitsShown(); }
  /* try the wished camera position, then nearby angles around the target */
  function clearWide(cam, L) { // the centre and four points around it (so the frame is not crowded by a tree or a wall)
    const f = L.clone().sub(cam); f.y = 0; f.normalize(); const sd = new THREE.Vector3(f.z, 0, -f.x);
    return [[0, 0, 0], [1.1, 0, 0], [-1.1, 0, 0], [0, .9, 0], [0, -.9, 0]].every(([a2, b2]) => clear(cam, L.clone().addScaledVector(sd, a2).add(new THREE.Vector3(0, b2, 0))));
  }
  W.clearShot = (pos, look, dur) => {
    const L = new THREE.Vector3(...look), P0 = new THREE.Vector3(...pos); const clear0 = clear; const clearT = (c, l) => clearWide(c, l);
    if (clearT(P0, L)) return W.shot(pos, look, dur); void clear0;
    const off = P0.clone().sub(L), r = Math.hypot(off.x, off.z), a0 = Math.atan2(off.z, off.x);
    for (const da of [.35, -.35, .7, -.7, 1.1, -1.1, 1.6, -1.6, 2.2, -2.2, Math.PI]) for (const [rk, hy] of [[1, off.y], [.75, off.y + .8], [.55, off.y + 2.2]]) {
      const c = new THREE.Vector3(L.x + Math.cos(a0 + da) * r * rk, L.y + hy, L.z + Math.sin(a0 + da) * r * rk);
      if (clearT(c, L)) return W.shot([c.x, c.y, c.z], look, dur);
    }
    return W.shot([L.x, L.y + 9, L.z + 4], look, dur);
  };
  W.dialogShot = (id) => { // over-the-shoulder: camera behind the player, looking at the speaker's face
    const n = NPC[id], a = player.g.position.clone(), b = n.g.position.clone(); const dir = b.clone().sub(a); dir.y = 0; const d = Math.max(1, dir.length()); dir.normalize();
    const side = new THREE.Vector3(dir.z, 0, -dir.x); if (side.z < 0) side.negate();
    const cam = a.clone().addScaledVector(dir, -3.1).addScaledVector(side, 2.1); cam.y = 3.4;
    const look = a.clone().addScaledVector(dir, d * .75); look.y = 1.5 + (NPC_DEF[id].sit ? -.3 : 0);
    W.clearShot([cam.x, cam.y, cam.z], [look.x, look.y, look.z], .9);
  };
  const lookTmp = new THREE.Vector3();
  function loop() {
    requestAnimationFrame(loop); const dt = Math.min(clock.getDelta(), .12); t += dt;
    // keyboard movement
    let kx = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0), kz = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0);
    const P = player.g.position; let moving = 0;
    if (!inputLocked && (kx || kz)) { path = []; onArrive = null; const l = Math.hypot(kx, kz); const sp = 6 * dt; const nx = P.x + kx / l * sp, nz = P.z + kz / l * sp;
      if (W.walkable(nx, nz)) { P.x = nx; P.z = nz; } else if (W.walkable(nx, P.z)) P.x = nx; else if (W.walkable(P.x, nz)) P.z = nz; player.g.rotation.y = Math.atan2(kx, kz); moving = 6; }
    else if (path.length) {
      const [tx, tz] = path[0]; const dx = tx - P.x, dz = tz - P.z, d = Math.hypot(dx, dz), sp = 6 * dt;
      if (d <= sp) { P.x = tx; P.z = tz; path.shift(); if (!path.length && onArrive) { const cb = onArrive; onArrive = null; setTimeout(cb, 30); } }
      else { P.x += dx / d * sp; P.z += dz / d * sp; const ty = Math.atan2(dx, dz); let dy = ty - player.g.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); player.g.rotation.y += dy * Math.min(1, dt * 12); }
      moving = 6;
    }
    player.speed += (moving - player.speed) * Math.min(1, dt * 10); animatePerson(player, dt, t, 0);
    Object.values(NPC).forEach(n => { if (!n.g.visible) return; if (!n.scripted) n.speed = 0; n.update(dt, t); const d = n.g.position.distanceTo(P);
      if (d < 5 && !n.talking && !n.scripted && !NPC_DEF[n.id].seller && !NPC_DEF[n.id].sit) { const ty = Math.atan2(P.x - n.g.position.x, P.z - n.g.position.z); let dy = ty - n.g.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); n.g.rotation.y += dy * dt * 3; }
      n.lookAt(d < 6 ? P : null); });
    const cctx = { walkable: W.walkable, roam, player: P };
    Object.values(CATS).forEach(c => { if (c.g.visible) c.update(dt, t, cctx); });
    if (mule && mule.g.visible) mule.update(dt, t);
    splashes.forEach(sp2 => { sp2.v.y -= 9.8 * dt; sp2.m.position.addScaledVector(sp2.v, dt); if (sp2.m.position.y < 0) sp2.m.visible = false; });
    if (clickFx && clickFx.material.opacity > 0) { clickFx.material.opacity -= dt * 1.5; clickFx.scale.multiplyScalar(1 + dt * 1.5); }
    if (!REDUCED) ANIM.forEach(f => f(t, dt));
    // zones
    const z = W.zoneAt(P.x, P.z);
    Object.values(FADE).forEach(F2 => { const b = F2.box, inside = F2.zones.includes(z) || !!(b && P.x > b[0] && P.x < b[2] && P.z > b[1] && P.z < b[3]); if (inside !== F2.inside) { F2.inside = inside; F2.list.forEach(o => o.visible = !inside); } });
    if (z !== W._zone) { W._zone = z; W.setMood(W.moodFor(z)); W.opts.onZone && W.opts.onZone(z); }
    // camera
    camTarget.lerp(lookTmp.set(P.x, 0, P.z), Math.min(1, dt * 5));
    const want = new THREE.Vector3(camTarget.x, 15 * zoom, camTarget.z + 14 * zoom);
    if (shot) {
      shot.t = Math.min(1, shot.t + dt / shot.d); const e = shot.t * shot.t * (3 - 2 * shot.t);
      if (shot.back) { CAM.position.lerpVectors(shot.p0, want, e); lookTmp.copy(shot.l0).lerp(new THREE.Vector3(camTarget.x, 1, camTarget.z), e); CAM.lookAt(lookTmp); if (shot.t >= 1) shot = null; }
      else { CAM.position.lerpVectors(shot.p0, shot.p1, e); lookTmp.copy(shot.l0).lerp(shot.l1, e); CAM.lookAt(lookTmp); }
    } else { CAM.position.lerp(want, Math.min(1, dt * 6)); CAM.lookAt(camTarget.x, 1, camTarget.z); }
    R.render(SC, CAM);
    if (W.opts.onFrame) W.opts.onFrame();
  }
  W.debug = () => ({ calls: R.info.render.calls, tris: R.info.render.triangles, walk: W._zone });
  /* ---------------- API for the story and cut-scenes ---------------- */
  W.actor = id => id === 'you' ? player : NPC[id];
  W.show = (id, on) => { if (NPC[id]) NPC[id].g.visible = on; };
  W.place = (id, x, z, ry) => { const a = W.actor(id); if (!a) return; a.g.position.set(x, 0, z); if (ry !== undefined) a.g.rotation.y = ry; };
  /* move a character along points; resolves when it arrives */
  W.npcWalk = (id, pts, speed) => new Promise(res => { const a = W.actor(id); a.scripted = true; const q = pts.slice(); const sp = speed || 2.4;
    const f = (tt, dt) => { if (!q.length) { a.speed = 0; a.scripted = false; ANIM.splice(ANIM.indexOf(f), 1); return res(); } const [x, z] = q[0], P2 = a.g.position, dx = x - P2.x, dz = z - P2.z, d = Math.hypot(dx, dz);
      if (d < .12) { q.shift(); return; } P2.x += dx / d * Math.min(d, sp * dt); P2.z += dz / d * Math.min(d, sp * dt); a.speed = sp; const ty = Math.atan2(dx, dz); let a2 = ty - a.g.rotation.y; a2 = Math.atan2(Math.sin(a2), Math.cos(a2)); a.g.rotation.y += a2 * Math.min(1, dt * 8); if (a === player) camTarget.lerp(P2, .05); };
    ANIM.push(f); });
  W.faceTo = (id, x, z) => { const a = W.actor(id); a.g.rotation.y = Math.atan2(x - a.g.position.x, z - a.g.position.z); };
  W.act = (id, name, dur) => { const a = W.actor(id); if (a) a.act(name, dur); };
  W.cats = () => Object.fromEntries(Object.entries(CATS).map(([k, c]) => [k, { name: c.name, x: c.g.position.x, z: c.g.position.z }]));
  W.catFollow = (id, on) => { const c = CATS[id]; if (!c) return; if (on) { c.perch = false; c.g.position.y = 0; } c.follow = on ? () => player.g.position : null; c.area = on ? c.area : 'alley'; };
  /* y > 0: the cat sits on furniture (a sofa, a cushion) and stays there until it is moved */
  W.catPlace = (id, x, z, area, y, ry) => { const c = CATS[id]; c.g.position.set(x, y || 0, z); c.perch = !!y; if (ry !== undefined) c.g.rotation.y = ry; c.follow = null; c.state = 'sit'; c.t = 3; if (area) c.area = area; };
  W.catHide = (id, h) => { CATS[id].g.visible = !h; };
  W.catGo = (id, x, z) => { const c = CATS[id]; c.perch = false; c.follow = null; c.target = { x, z }; c.state = 'walk'; c.t = 6; c.g.position.y = 0; c.run = true; };
  W.isPoster = () => { const P2 = player.g.position; return Math.hypot(P2.x + 2, P2.z + 5.3) < 3; };
  /* dawn → morning light for the opening */
  W.setDawn = k => { const u = W._sky.material.uniforms; u.a.value.set('#4fa3e0').lerp(new THREE.Color('#2b3f73'), 1 - k); u.b.value.set('#bfe3f5').lerp(new THREE.Color('#f2a66a'), 1 - k); u.c.value.set('#ffe4bd').lerp(new THREE.Color('#ff8a4a'), 1 - k);
    W._sun.intensity = .6 + 2 * k; W._sun.color.copy(col('#ffe2b8')).lerp(col('#ff9a5a'), 1 - k); W._hemi.intensity = .25 + .3 * k; SC.fog.color.copy(col('#f0dcc0')).lerp(col('#e8a07a'), 1 - k); };
  /* the mule passes through the alley: from the souk to the riad door */
  W.muleRun = (from, to, speed) => new Promise(res => { mule.g.visible = true; aziz.g.visible = true; mule.g.position.set(from[0], 0, from[1]); aziz.g.position.set(from[0] + 1.6, 0, from[1] + .2); mule.speed = 1; window.Sound && Sound.hooves(true);
    const sp = speed || 2; const f = (tt, dt) => { const P2 = mule.g.position, dx = to[0] - P2.x, dz = to[1] - P2.z, d = Math.hypot(dx, dz);
      if (d < .2) { ANIM.splice(ANIM.indexOf(f), 1); mule.g.visible = false; aziz.g.visible = false; mule.speed = 0; window.Sound && Sound.hooves(false); return res(); }
      P2.x += dx / d * sp * dt; P2.z += dz / d * sp * dt; mule.g.rotation.y = Math.atan2(dx, dz); aziz.g.position.set(P2.x - dx / d * 1.7, 0, P2.z - dz / d * 1.7 + .3); aziz.g.rotation.y = mule.g.rotation.y; aziz.speed = sp; aziz.update(dt, tt); };
    ANIM.push(f); });
  W.mulePos = () => mule.g.visible ? mule.g.position : null;
  /* Mama's flying sandal: arcs from her hand, spinning, and lands in the fountain */
  W.throwSandal = (from, to, dur) => new Promise(res => { sandal.visible = true; SC.add(sandal); const t0 = performance.now(), D = (dur || 1.6) * 1000; window.Sound && Sound.whoosh();
    const f = () => { const k = Math.min(1, (performance.now() - t0) / D); sandal.position.set(from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k + Math.sin(k * Math.PI) * 2.6, from[2] + (to[2] - from[2]) * k); sandal.rotation.set(k * 14, k * 9, 0);
      if (k < 1) requestAnimationFrame(f); else { sandal.visible = false; W.splash(to[0], to[2]); res(); } }; f(); });
  W.splash = (x, z) => { window.Sound && Sound.splash(); for (let i = 0; i < 26; i++) { const m = mesh(new THREE.SphereGeometry(.07, 6, 4), M('#bfefff', { emissive: '#6fd0ff', transparent: true, opacity: .85 }), x, .7, z, null, false); const a = Math.random() * 6.3, v = 1.5 + Math.random() * 2.5; splashes.push({ m, v: new THREE.Vector3(Math.cos(a) * v * .5, 3 + Math.random() * 3, Math.sin(a) * v * .5) }); } };
  W.player = () => player;
  /* habibi = a boy, habibti = a girl: rebuild the player's figure in the same place */
  const LOOK = {
    m: { shirt: '#1d5fa8', pants: '#2b3a55', hair: '#2b1d14', skin: '#b07a52', backpack: '#f2c14e', kid: true },
    f: { shirt: '#e0577f', skirt: '#7a3f8a', pants: '#3b2f5a', shoes: '#f4efe4', hair: '#2b1d14', hairStyle: 'long', hairband: '#f2c14e', skin: '#b07a52', backpack: '#2fa39a', cheek: '#e08a8a', kid: true }
  };
  /* extra = outfits from the star shop (js/shop.js), e.g. { fez: true, shirt: '#c62828' } */
  W.setLook = (g, extra) => {
    g = g === 'f' ? 'f' : 'm'; const key = g + JSON.stringify(extra || {}); if (!player || !SC || player.lookG === key) return;
    const o = Object.assign({}, LOOK[g], extra || {}); Object.keys(o).forEach(k => { if (o[k] === null) delete o[k]; });
    const old = player, p = person(o);
    p.g.position.copy(old.g.position); p.g.rotation.y = old.g.rotation.y; p.g.visible = old.g.visible; p.sitting = old.sitting; p.lookG = key;
    SC.remove(old.g); player = p; W._blk = null;
  };
  W._astar = astar;
})();

/* ==========================================================================
   Mistake Farm — the 3D farm (three.js r128, works offline)
   Every mistake is a seed planted somewhere on the farm:
     Grammar Barn → wheat · Vocabulary Garden → vegetables · Writing Orchard → apples
     Listening Coop → eggs that hatch into chicks · Story Cottage → sunflowers
     Revision Greenhouse → one big magic plant that grows with every correction
   ========================================================================== */
(function () {
  'use strict';
  const W = window.MF3D = {};
  const $ = s => document.querySelector(s);
  const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let R = null, CAM, SC, CTL, raf = 0, fly = null, ok = false, clk, seed = 7, time = 0;
  const ZG = {}, LB = {}, AN = {}, SL = { barn: [], garden: [], orchard: [], coop: [], cottage: [] }, ANIM = [];
  let plant = null, dec = [], gv = {}, need = true;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  /* camera views: [camera position, look-at target] */
  const VIEW = {
    home: [[-40, 42, 66], [2, 0, 4]], intro: [[-95, 80, 135], [2, 0, 4]],
    barn: [[-2, 16, 14], [14, 1, -9]], garden: [[-27, 15, 32], [-12, 0, 11]], orchard: [[-12, 14, 10], [-27, 3, -8]],
    greenhouse: [[8, 12, 34], [22, 3, 17]], coop: [[-20, 12, 33], [-30, 1, 20]], lake: [[2, 14, 52], [16, 0, 34]], cottage: [[2, 11, 2], [-10, 2, -14]]
  };

  /* ---------- materials (cached, colours in sRGB → linear) ---------- */
  const MC = new Map();
  const col = h => new THREE.Color(h).convertSRGBToLinear();
  function M(c, o) {
    const key = c + JSON.stringify(o || {});
    if (!o || !o.unique) { if (MC.has(key)) return MC.get(key); }
    const opts = Object.assign({}, o || {}); delete opts.unique; const em = opts.emissive; delete opts.emissive;
    const m = new THREE.MeshStandardMaterial(Object.assign({ color: col(c), flatShading: true, roughness: .9, metalness: 0 }, opts));
    if (em !== undefined) m.emissive = col(em);
    if (!o || !o.unique) MC.set(key, m); return m;
  }
  const U = (c, o) => M(c, Object.assign({ unique: true }, o || {}));   // a material we will recolour
  const mesh = (g, m, x, y, z, p, shadow = true) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = shadow; o.receiveShadow = true; p.add(o); return o; };
  const GC = new Map(); const geo = (k, f) => { if (!GC.has(k)) GC.set(k, f()); return GC.get(k); };
  const bx = (w, h, d, c, x, y, z, p) => mesh(geo('b' + w + h + d, () => new THREE.BoxGeometry(w, h, d)), typeof c === 'object' ? c : M(c), x, y, z, p);
  const cy = (r, h, c, x, y, z, p, s) => mesh(geo('c' + r + h + s, () => new THREE.CylinderGeometry(r, r, h, s || 10)), typeof c === 'object' ? c : M(c), x, y, z, p);
  const cn = (r, h, c, x, y, z, p, s) => mesh(geo('n' + r + h + s, () => new THREE.ConeGeometry(r, h, s || 8)), typeof c === 'object' ? c : M(c), x, y, z, p);
  const sp = (r, c, x, y, z, p, d) => mesh(geo('s' + r + (d || 1), () => new THREE.IcosahedronGeometry(r, d === undefined ? 1 : d)), typeof c === 'object' ? c : M(c), x, y, z, p);
  const grp = (p, x, y, z) => { const g = new THREE.Group(); g.position.set(x || 0, y || 0, z || 0); p.add(g); return g; };
  const zg = k => { const g = grp(SC); g.userData.zone = k; ZG[k] = g; return g; };
  function prism(pts, d, m, p, x, y, z) { const sh = new THREE.Shape(); pts.forEach((q, i) => i ? sh.lineTo(q[0], q[1]) : sh.moveTo(q[0], q[1])); const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return mesh(g, typeof m === 'object' ? m : M(m), x, y, z, p); }
  let cGr, cRd, cOr, cSt, cGo, cAm;

  /* ---------- terrain ---------- */
  function flatMask(x, z) { const dx = Math.max(0, Math.abs(x) - 50) / 26, dz = Math.max(0, z - 50, -36 - z) / 26; return cl(Math.hypot(dx, dz)); }
  function heightAt(x, z) {
    const m = flatMask(x, z); if (m <= 0) return 0;
    const n = Math.sin(x * .045) * Math.cos(z * .05) * 5 + Math.sin(x * .11 + 1.3) * Math.sin(z * .09) * 2.2 + Math.sin((x + z) * .02) * 4;
    return m * m * (7 + n + m * 10);
  }
  function terrain() {
    const g = new THREE.PlaneGeometry(420, 420, 150, 150).rotateX(-Math.PI / 2);
    const p = g.attributes.position, cols = []; const c = new THREE.Color();
    const A = col('#72cc4e'), B = col('#56b040'), C = col('#9bdc5a'), D = col('#4f9a45');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), h = heightAt(x, z); p.setY(i, h);
      const n = (Math.sin(x * .19) * Math.cos(z * .23) + Math.sin(x * .07 + z * .05)) * .5;
      c.copy(A).lerp(n > 0 ? C : B, Math.abs(n) * .8); if (h > 6) c.lerp(D, cl((h - 6) / 14) * .6);
      cols.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
    const o = new THREE.Mesh(g, m); o.receiveShadow = true; SC.add(o);
  }
  function sky() {
    const g = new THREE.SphereGeometry(500, 32, 16);
    const m = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
      uniforms: { top: { value: new THREE.Color('#5fb4ec') }, mid: { value: new THREE.Color('#a9dcf7') }, hor: { value: new THREE.Color('#ffe9c7') }, sun: { value: new THREE.Vector3(.55, .35, .3).normalize() } },
      vertexShader: 'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform vec3 top,mid,hor,sun;varying vec3 vP;void main(){float h=vP.y;vec3 c=mix(hor,mid,smoothstep(-.02,.18,h));c=mix(c,top,smoothstep(.18,.7,h));float s=max(dot(vP,sun),0.);c+=vec3(1.,.9,.7)*pow(s,40.)*.6+vec3(1.,.95,.8)*pow(s,600.)*.9;gl_FragColor=vec4(c,1.);}'
    });
    SC.add(new THREE.Mesh(g, m));
  }
  /* soft round glow sprite texture (fireflies, lanterns, sun-dust) */
  function glowTex() {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,250,210,.8)'); g.addColorStop(1, 'rgba(255,240,180,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); return t;
  }

  /* ---------- paths ---------- */
  function ribbon(pts, w, color, y) {
    const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], 0, p[1]))); const N = Math.max(8, Math.round(curve.getLength() / 1.2));
    const pos = [], cols = [], idx = []; const c1 = col(color), c2 = col('#c9ad78'); const up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i <= N; i++) {
      const t = i / N, p = curve.getPointAt(t), d = curve.getTangentAt(t), s = new THREE.Vector3().crossVectors(d, up).normalize();
      [-1, -.6, .6, 1].forEach((k, j) => { const q = p.clone().addScaledVector(s, k * w / 2); pos.push(q.x, y + heightAt(q.x, q.z), q.z); const c = (j === 0 || j === 3) ? c2 : c1; cols.push(c.r, c.g, c.b); });
      if (i < N) for (let j = 0; j < 3; j++) { const a = i * 4 + j, b = a + 4; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.setIndex(idx); g.computeVertexNormals();
    const o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); o.receiveShadow = true; SC.add(o); return curve;
  }
  const PATHS = [
    [[-1.5, -24], [-2.2, -12], [-1, 0], [-2, 12], [-1.2, 22], [-3, 30]],
    [[-42, 3], [-28, 2], [-14, 3.4], [0, 2.5], [14, 1.6], [28, 3], [42, 2.5]],
    [[-1.5, 21], [-10, 22.5], [-20, 23], [-25.5, 21.5]],     // to the coop
    [[0, 22], [6, 26], [10, 29]],                           // to the lake
    [[0, 9], [8, 11], [16, 14]],                            // to the greenhouse
    [[-2, -6], [-6, -9], [-10, -10]],                       // to the cottage
    [[-14, 3], [-18, -2], [-21, -6]],                       // into the orchard
  ];
  const nearPath = (x, z, r) => PATHS.some(pp => pp.some((p, i) => i && segDist(x, z, pp[i - 1], p) < r));
  function segDist(x, z, a, b) { const dx = b[0] - a[0], dz = b[1] - a[1], t = cl(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)); return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz); }
  const BLOCK = [[8, -8, 10, 8], [26, -10, 7, 6], [32, -12, 3, 3], [34, -3, 3, 3], [14, -17, 3, 3], [22, 17, 7, 6], [-27, -8, 9, 7], [-12, 12, 11, 9], [-31, 19, 8, 6], [16, 34, 9, 9], [-10, -14, 6, 5], [0, -25, 200, 4], [34, 30, 7, 5.5], [33.5, -2, 2.2, 2.2], [18, -16, 2, 2]];
  const blocked = (x, z, pad = 0) => BLOCK.some(b => Math.abs(x - b[0]) < b[2] + pad && Math.abs(z - b[1]) < b[3] + pad);

  /* ---------- props ---------- */
  function pine(p, x, z, s, sway) {
    const g = grp(p, x, heightAt(x, z), z); g.scale.setScalar(s); g.rotation.y = rnd() * 6;
    cy(.24, 1.5, '#7a4e33', 0, .75, 0, g, 6);
    [[1.7, 2.4, 1.5, '#2f7d3f'], [1.35, 2.2, 2.8, '#3a9148'], [.95, 1.9, 3.9, '#4fa955']].forEach(a => cn(a[0], a[1], a[3], 0, a[2], 0, g, 7));
    if (sway) ANIM.push(t => { g.rotation.z = Math.sin(t * .8 + x) * .02; });
    return g;
  }
  function roundTree(p, x, z, s, tint, sway) {
    const g = grp(p, x, heightAt(x, z), z); g.scale.setScalar(s); g.rotation.y = rnd() * 6;
    cy(.32, 2.6, '#7a4e33', 0, 1.3, 0, g, 7);
    const greens = tint === 'blossom' ? ['#f6a5c0', '#f9c3d5', '#ee8fb0'] : tint === 'autumn' ? ['#f0a23b', '#e7812e', '#f6c04f'] : ['#3f9d45', '#4fae4f', '#62bd59'];
    const crown = grp(g, 0, 0, 0);
    [[0, 4.1, 0, 2.2], [1.3, 3.5, .6, 1.5], [-1.2, 3.6, -.4, 1.6], [.2, 3.4, -1.3, 1.4], [-.3, 5.2, .3, 1.4]].forEach((q, i) => sp(q[3], greens[i % 3], q[0], q[1], q[2], crown));
    if (sway) ANIM.push(t => { crown.rotation.z = Math.sin(t * .9 + x * .3) * .025; crown.rotation.x = Math.cos(t * .7 + z * .3) * .02; });
    return { g, x, y: 4.1 * s + heightAt(x, z), z, r: 2.4 * s };
  }
  function bush(p, x, z, s, c) { const g = grp(p, x, heightAt(x, z), z); g.scale.setScalar(s); [[0, .5, 0, .8], [.6, .4, .2, .6], [-.55, .4, -.1, .65]].forEach(q => sp(q[3], c || '#4a9f47', q[0], q[1], q[2], g)); return g; }
  function rock(p, x, z, s) { const r = mesh(geo('rock', () => new THREE.DodecahedronGeometry(1, 0)), M('#a7a39a'), x, heightAt(x, z) + .2 * s, z, p); r.scale.set(s, s * .6, s * .8); r.rotation.set(rnd(), rnd() * 6, rnd()); return r; }
  function mushroom(p, x, z, s) { const g = grp(p, x, 0, z); g.scale.setScalar(s); cy(.12, .5, '#f4ead5', 0, .25, 0, g, 6); const c = sp(.38, '#e5483d', 0, .55, 0, g, 1); c.scale.y = .55; [[.15, .7, .2], [-.2, .68, .05], [.05, .72, -.22]].forEach(q => sp(.07, '#ffffff', q[0], q[1], q[2], g, 0)); return g; }
  function fence(p, x, z, w, d) {
    const c = '#9a6a45', hw = w / 2, hd = d / 2;
    [[0, -hd, w, 0], [0, hd, w, 0], [-hw, 0, 0, d], [hw, 0, 0, d]].forEach(a => {
      [.45, .85].forEach(y => bx(a[2] || .12, .1, a[3] || .12, c, x + a[0], y, z + a[1], p));
      const n = Math.round((a[2] || a[3]) / 2); for (let i = 0; i <= n; i++) { const t = i / n - .5; bx(.2, 1.05, .2, c, x + a[0] + (a[2] ? t * a[2] : 0), .52, z + a[1] + (a[3] ? t * a[3] : 0), p); }
    });
  }
  function field(p, x, z, w, d, c) {
    bx(w, .2, d, c, x, .1, z, p);
    for (let i = 0; i < Math.floor(d / 1.5); i++) bx(w - .6, .1, .35, '#7a4a28', x, .22, z - d / 2 + .9 + i * 1.5, p);
    fence(p, x, z, w + .6, d + .6);
  }
  function lantern(p, x, z) {
    const g = grp(p, x, heightAt(x, z), z); cy(.08, 2.2, '#4a3b2f', 0, 1.1, 0, g, 6); bx(.5, .1, .5, '#4a3b2f', 0, 2.25, 0, g);
    const glow = mesh(geo('lglow', () => new THREE.IcosahedronGeometry(.2, 1)), new THREE.MeshBasicMaterial({ color: col('#ffd27a') }), 0, 2.05, 0, g, false);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: W._glow, color: col('#ffcc66'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .55 })); s.scale.setScalar(2.4); s.position.y = 2.05; g.add(s);
    ANIM.push(t => { s.material.opacity = .45 + Math.sin(t * 2.3 + x) * .1; }); return glow;
  }
  function hay(p, x, z, r) { const h = cy(.75, 1.2, '#e9c46a', x, .75, z, p, 12); h.rotation.z = Math.PI / 2; h.rotation.y = r || 0; return h; }

  /* ---------- growth slots ---------- */
  function mound(g, r) { const m = sp(r, '#6b4226', 0, .1, 0, g, 1); m.scale.y = .3; return sp(.13, '#e9cf94', 0, .28, 0, g, 0); }
  function mkWheat(p, x, z) {
    const g = grp(p, x, 0, z), seed = mound(g, .6), st = grp(g), sm = U('#5fae4a'), hm = M('#e8b830'), hs = [];
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4, r = .1 + (i % 3) * .12, gx = Math.cos(a) * r, gz = Math.sin(a) * r;
      const s = new THREE.Mesh(geo('wst', () => new THREE.CylinderGeometry(.03, .05, 1.7, 5).translate(0, .85, 0)), sm); s.position.set(gx, 0, gz); s.rotation.set(gz * .4, 0, -gx * .4); s.castShadow = true; st.add(s);
      const h = new THREE.Mesh(geo('whd', () => new THREE.IcosahedronGeometry(.12, 0)), hm); h.scale.y = 2.6; h.position.set(gx * 1.15, 1.75, gz * 1.15); st.add(h); hs.push(h);
    }
    ANIM.push(t => { st.rotation.z = Math.sin(t * 1.6 + x * .7 + z) * .05; });
    return { upd(s) { seed.visible = s > 0 && s < 1.5; seed.scale.setScalar(Math.max(.001, cl(s))); st.visible = s > 1; st.scale.y = .12 + .88 * cl(s - 1); hs.forEach(h => h.visible = s > 2.05); sm.color.lerpColors(cSt, cGo, cl(s - 2)); } };
  }
  function mkVeg(p, x, z, t) {
    const g = grp(p, x, 0, z), seed = mound(g, .85), B = grp(g); let u;
    if (t === 0) { const lv = grp(B), bd = cn(.34, 1.1, '#f08a2c', 0, .15, 0, B); bd.rotation.x = Math.PI; for (let i = 0; i < 3; i++) { const l = cn(.13, 1.5, '#5fb85a', (i - 1) * .18, .75, 0, lv, 5); l.rotation.z = (i - 1) * .5; } u = (a, r) => { lv.scale.setScalar(.05 + .95 * a); bd.scale.setScalar(Math.max(.001, r)); }; }
    else if (t === 1) {
      const stem = new THREE.Mesh(geo('tst', () => new THREE.CylinderGeometry(.06, .09, 2.3, 6).translate(0, 1.15, 0)), M('#3a8a47')); stem.castShadow = true; B.add(stem);
      const ls = [.5, .95, 1.4, 1.85].map((y, i) => sp(.42, '#5fb85a', i % 2 ? .4 : -.4, y, 0, B, 0)), ts = [[-.38, 1], [.4, 1.45], [-.3, 1.85]].map(q => sp(.3, U('#9bd86a'), q[0], q[1], 0, B, 1));
      u = (a, r) => { stem.scale.y = .05 + .95 * a; ls.forEach(l => l.scale.set(Math.max(.001, a), .3 * Math.max(.001, a), .7 * Math.max(.001, a))); ts.forEach(q => { q.scale.setScalar(a > .5 ? .35 + .65 * r : .001); q.material.color.lerpColors(cGr, cRd, r); }); };
    } else if (t === 2) { [[.55, .28, '#78c45a'], [.42, .45, '#8fd16a'], [.3, .58, '#a6dc79']].forEach(q => { const l = sp(q[0], q[2], 0, q[1], 0, B); l.scale.y = .7; }); u = (a, r) => B.scale.setScalar(.05 + .95 * (a * .6 + r * .4)); }
    else { const pm = sp(.8, U('#9bd86a'), 0, .55, 0, B); pm.scale.set(1, .75, 1); cy(.08, .3, '#3a8a47', 0, 1.15, 0, B, 5); u = (a, r) => { B.scale.setScalar(.05 + .95 * (a * .5 + r * .5)); pm.material.color.lerpColors(cGr, cOr, r); }; }
    return { upd(s) { seed.visible = s > 0 && s < 1.5; seed.scale.setScalar(Math.max(.001, cl(s))); B.visible = s > 1; u(cl(s - 1), cl(s - 2)); } };
  }
  function mkApple(p, x, y, z) { const a = sp(.45, U('#9bd86a'), x, y, z, p); return { upd(s) { a.visible = s > 0; a.scale.setScalar(Math.max(.001, (1.5 * cl(s) + 1.5 * cl(s - 1) + 3 * cl(s - 2)) / 6)); a.material.color.copy(s >= 2.7 ? cOr : s >= 2 ? cAm : cGr); } }; }
  /* listening: an egg wobbles (try) and hatches into a chick (fixed) */
  function mkEgg(p, x, z) {
    const g = grp(p, x, 0, z), egg = sp(.36, U('#f6ecd8'), 0, .55, 0, g); egg.scale.y = 1.3;
    const chick = grp(g); const body = sp(.36, '#ffd84d', 0, .38, 0, chick); sp(.24, '#ffd84d', .18, .78, 0, chick); cn(.07, .18, '#f2992e', .42, .78, 0, chick, 4).rotation.z = -Math.PI / 2; sp(.04, '#2b2b2b', .3, .86, .12, chick, 0); sp(.04, '#2b2b2b', .3, .86, -.12, chick, 0);
    let st = 0; ANIM.push(t => { if (st > 1 && st < 2.9) egg.rotation.z = Math.sin(t * 9 + x) * .18 * cl(st - 1); else egg.rotation.z = 0; if (st > 2.5) { chick.position.y = Math.abs(Math.sin(t * 3 + x)) * .12; chick.rotation.y = Math.sin(t * .7 + z) * .8; } });
    return { upd(s) { st = s; egg.visible = s > 0 && s < 2.6; egg.scale.set(Math.max(.001, cl(s)), Math.max(.001, cl(s) * 1.3), Math.max(.001, cl(s))); egg.material.color.copy(s > 2 ? cAm : new THREE.Color().copy(cEgg)); chick.visible = s >= 2.6; chick.scale.setScalar(Math.max(.001, cl((s - 2.6) / .4))); void body; } };
  }
  let cEgg;
  /* reading: a sunflower in the cottage flower bed */
  function mkSunflower(p, x, z) {
    const g = grp(p, x, 0, z), seed = mound(g, .5), B = grp(g);
    const stem = new THREE.Mesh(geo('sfs', () => new THREE.CylinderGeometry(.06, .08, 2.2, 6).translate(0, 1.1, 0)), M('#3a8a47')); stem.castShadow = true; B.add(stem);
    const lf = sp(.32, '#5fb85a', .25, .8, 0, B, 0); lf.scale.set(1, .3, .6);
    const head = grp(B, 0, 2.2, .05); head.rotation.x = -.35; const petals = [];
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; const pt = sp(.2, '#ffc83d', Math.cos(a) * .4, Math.sin(a) * .4, 0, head, 0); pt.scale.set(1.2, .6, .3); pt.rotation.z = a; petals.push(pt); }
    const disc = cy(.27, .12, '#6b3e1f', 0, 0, .04, head, 10); disc.rotation.x = Math.PI / 2;
    ANIM.push(t => { head.rotation.z = Math.sin(t * 1.1 + x) * .08; });
    return { upd(s) { seed.visible = s > 0 && s < 1.5; seed.scale.setScalar(Math.max(.001, cl(s))); B.visible = s > 1; stem.scale.y = .1 + .9 * cl(s - 1); head.position.y = .2 + 2 * cl(s - 1); head.scale.setScalar(Math.max(.001, .25 + .75 * cl(s - 1.6))); petals.forEach(pt => pt.visible = s > 2.2); } };
  }
  function mkPlant(p, x, z) {
    const g = grp(p, x, 0, z); cy(.95, .9, '#d9824f', 0, .45, 0, g, 12); cy(.8, .1, '#5c3d22', 0, .92, 0, g);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(.08, .14, 4, 7).translate(0, 2, 0), M('#3a8a47')); stem.position.y = .9; stem.castShadow = true; g.add(stem);
    const ls = [], fl = [], cs = ['#f07aa8', '#ffd166', '#b9a0e8']; for (let i = 0; i < 10; i++) { ls.push(sp(.5, '#4cae4c', 0, 0, 0, g)); }
    for (let i = 0; i < 5; i++) { const f = grp(g), pt = cy(.5, .12, cs[i % 3], 0, 0, 0, f, 10); pt.rotation.x = .5; sp(.2, '#ffd23f', 0, .1, .14, f); fl.push(f); }
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: W._glow, color: col('#fff0a8'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); halo.scale.setScalar(7); g.add(halo);
    let G0 = 0; ANIM.push(t => { halo.material.opacity = cl(G0 / 8) * (.35 + Math.sin(t * 1.5) * .1); halo.position.y = 2 + Math.min(4 * (1 - Math.exp(-G0 / 6)), 4); });
    return { upd(G) {
      G0 = G; const H = Math.min(4 * (1 - Math.exp(-G / 6)), 4); stem.visible = H > .05; stem.scale.y = Math.max(H / 4, .001);
      ls.forEach((l, i) => { const s = cl(G * 1.2 - i), sd = i % 2 ? 1 : -1; l.visible = s > 0; l.scale.set(1.1 * s + .001, .28 * s + .001, .5 * s + .001); l.position.set(sd * .55 * s, 1.4 + i * (H / 10), 0); l.rotation.z = sd * .4; });
      fl.forEach((f, i) => { const o = cl(G - (2 * i + 1)); f.visible = o > 0; f.scale.setScalar(o + .001); f.position.set(i ? (i % 2 ? 1 : -1) * (.5 + i * .15) : 0, .9 + (i ? H * (.9 - .14 * i) : H) + .2, 0); });
    } };
  }

  /* ---------- build the world ---------- */
  function build() {
    W._glow = glowTex();
    sky(); terrain();
    SC.add(new THREE.HemisphereLight(col('#cfe6ff'), col('#5d8f45'), .6));
    const sun = new THREE.DirectionalLight(col('#ffeccc'), 2.5); sun.position.set(55, 75, 45); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 10, far: 240 }); sun.shadow.bias = -.0005; sun.shadow.normalBias = .02; SC.add(sun);
    const fill = new THREE.DirectionalLight(col('#c9dcff'), .35); fill.position.set(-50, 30, -40); SC.add(fill);

    // road + paths
    bx(320, .06, 6, '#9aa4a6', 0, .03, -25, SC); for (let x = -150; x < 150; x += 7) bx(3, .07, .25, '#ffffff', x, .05, -25, SC);
    PATHS.forEach((pp, i) => ribbon(pp, i < 2 ? 2.8 : 1.9, '#efd9a6', .07 + i * .003));
    for (let i = 0; i < 26; i++) { const x = -1.5 + (rnd() - .5) * 1.4, z = -20 + i * 1.8; if (Math.abs(z - 2.5) < 2) continue; const s = mesh(geo('step', () => new THREE.CylinderGeometry(.35, .4, .08, 7)), M('#d9c49a'), x + (i % 2 ? .6 : -.6), .1, z, SC, false); s.rotation.y = rnd() * 3; }

    // ---- Grammar Barn + wheat ----
    let g = zg('barn'); field(g, 8, -8, 16, 12, '#9b6a3d');
    for (let i = 0; i < 24; i++) SL.barn.push(mkWheat(g, 8 - 6.67 + (i % 6) * 2.67, -8 - 4.5 + Math.floor(i / 6) * 3));
    // Moroccan farmhouse (rammed-earth walls, flat roof with parapet, green door) + stork nest
    const B = grp(g, 26, 0, -10); const earth = M('#c98e5f'), earth2 = M('#b97b4e');
    bx(11, 5, 8, earth, 0, 2.5, 0, B); bx(11.4, .35, 8.4, earth2, 0, 5.1, 0, B);
    [[0, -4.1, 11.4, .3], [0, 4.1, 11.4, .3], [-5.6, 0, .3, 8.4], [5.6, 0, .3, 8.4]].forEach(q => bx(q[2], .7, q[3], earth2, q[0], 5.55, q[1], B));
    for (let i = 0; i < 9; i++) bx(.25, .35, .25, earth2, -4.8 + i * 1.2, 6.05, 4.1, B);                       // little crenellations
    bx(2.4, 3.4, .25, '#7a4e2c', 0, 1.7, 4.05, B); bx(2, 3, .27, '#1d7a5a', 0, 1.6, 4.08, B); sp(.08, '#e0c060', .6, 1.6, 4.25, B, 0);
    [-3.6, 3.6].forEach(xx => { bx(1.2, 1, .25, '#7a4e2c', xx, 3.1, 4.05, B); bx(.9, .7, .27, '#2b3f3a', xx, 3.1, 4.08, B); for (let k = -1; k <= 1; k++) bx(.06, .7, .3, '#3b2a1a', xx + k * .25, 3.1, 4.1, B); });
    bx(3.8, .15, 1.6, '#c9b48a', 0, 3.6, 4.9, B); [-1.7, 1.7].forEach(xx => cy(.08, 3.6, '#6b4a2b', xx, 1.8, 5.6, B, 6));   // reed canopy over the door
    // stork's nest on the roof corner, with a stork
    const snest = grp(B, 4.4, 6.2, -2.8); cy(1.1, .55, '#8a6a42', 0, .3, 0, snest, 12); for (let i = 0; i < 10; i++) { const st = cy(.04, 1.4, '#6b4a2b', Math.cos(i) * .7, .55, Math.sin(i) * .7, snest, 4); st.rotation.set(Math.random(), i, 1.3); }
    const stork = grp(snest, 0, .6, 0); const body = sp(.42, '#f4f4f0', 0, .9, 0, stork); body.scale.set(.7, .7, 1.25); const wing = sp(.36, '#1a1a1a', 0, .95, -.15, stork); wing.scale.set(.75, .45, 1.2);
    const neck = cy(.09, .8, '#f4f4f0', 0, 1.45, .35, stork, 8); neck.rotation.x = .3; sp(.15, '#f4f4f0', 0, 1.85, .5, stork); const beak = cn(.05, .6, '#e5483d', 0, 1.8, .85, stork, 8); beak.rotation.x = Math.PI / 2;
    ANIM.push(t => { stork.rotation.y = Math.sin(t * .3) * .8; beak.rotation.x = Math.PI / 2 + Math.max(0, Math.sin(t * 2.5)) * .25; });
    // clay bread oven, stone well, hay, a donkey
    const ov = grp(g, 33.5, 0, -2); const dome = sp(1.6, '#c98e5f', 0, .2, 0, ov); dome.scale.y = .9; bx(.8, .8, .4, '#3b2a1a', 0, .6, 1.4, ov);
    const well = grp(g, 18, 0, -16); cy(1.1, 1, '#b8ad9e', 0, .5, 0, well, 14); cy(.95, .05, '#2b4a5a', 0, .98, 0, well, 14); [-1, 1].forEach(k => bx(.15, 2.2, .15, '#6b4a2b', k * .9, 1.6, 0, well)); bx(2, .12, .12, '#6b4a2b', 0, 2.7, 0, well); cy(.2, .3, '#7a5130', 0, 2, 0, well, 8);
    hay(g, 19.5, -4.5, .3); hay(g, 21, -3.8, -.2); hay(g, 20.2, -4.2, 0).position.y = 2;
    if (window.People) { const dk = People.mule(); dk.g.position.set(32, 0, -7.5); dk.g.rotation.y = -1.1; dk.g.scale.setScalar(.85); g.add(dk.g); ANIM.push((t, dt) => { dk.speed = 0; dk.update(dt, t); }); }
    AN.barn = new THREE.Vector3(26, 11.5, -10);

    // ---- Revision Greenhouse + magic plant ----
    g = zg('greenhouse');
    const gm = new THREE.MeshStandardMaterial({ color: col('#e6fbf7'), transparent: true, opacity: .32, roughness: .1, metalness: .1, depthWrite: false });
    const gb = mesh(new THREE.BoxGeometry(9, 4, 6), gm, 22, 2, 16, g, false); const lm = new THREE.LineBasicMaterial({ color: col('#ffffff') });
    gb.add(new THREE.LineSegments(new THREE.EdgesGeometry(gb.geometry), lm)); const gt = prism([[-4.6, 0], [0, 2.8], [4.6, 0]], 6.2, gm, g, 22, 4, 16); gt.castShadow = false; gt.add(new THREE.LineSegments(new THREE.EdgesGeometry(gt.geometry), lm));
    bx(9.2, .3, 6.2, '#e9e2d2', 22, .15, 16, g);
    for (let i = 0; i < 6; i++) { const x = 17.8 + i * 1.5, z = 16 + (i % 2 ? 1 : -1) * 1.4; cy(.4, .5, '#d9824f', x, .45, z, g, 8); sp(.5, ['#4cae4c', '#62bd59', '#f07aa8'][i % 3], x, 1, z, g); }
    plant = mkPlant(g, 22, 22.5); AN.greenhouse = new THREE.Vector3(22, 8, 16);

    // ---- Writing Orchard ----
    g = zg('orchard'); const T = [roundTree(g, -33, -10, 1.3, null, true), roundTree(g, -26, -4, 1.1, null, true), roundTree(g, -21, -12, 1, null, true)];
    T.forEach((t, i) => { for (let k = 0; k < 3; k++) { const a = .4 + i * .9 + k * 2.1, f = .3 + k * .15; SL.orchard.push(mkApple(g, t.x + Math.cos(a) * t.r * .95 * Math.cos(f), t.y + Math.sin(f) * t.r * .95, t.z + Math.sin(a) * t.r * .95 * Math.cos(f))); } });
    const basket = grp(g, -24, 0, -8); cy(.6, .7, '#c08a4e', 0, .35, 0, basket, 10); [[-.2, .2], [.2, -.1], [0, .1]].forEach(q => sp(.22, '#e5483d', q[0], .8, q[1], basket, 0));
    const ladder = grp(g, -30.5, 0, -7.6); ladder.rotation.z = -.25; [-.35, .35].forEach(xx => bx(.1, 4, .1, '#9a6a45', xx, 2, 0, ladder)); for (let i = 0; i < 6; i++) bx(.7, .08, .08, '#9a6a45', 0, .5 + i * .6, 0, ladder);
    AN.orchard = new THREE.Vector3(-27, 11, -8);

    // ---- Vocabulary Garden ----
    g = zg('garden'); field(g, -12, 12, 18, 14, '#7a4a26');
    for (let i = 0; i < 12; i++) SL.garden.push(mkVeg(g, -12 - 6.5 + (i % 4) * 4.33, 12 - 4.5 + Math.floor(i / 4) * 4.5, i % 4));
    const sc = grp(g, -2.6, 0, 6.5); bx(.15, 2.6, .15, '#8a5a3b', 0, 1.3, 0, sc); bx(1.8, .15, .15, '#8a5a3b', 0, 1.9, 0, sc); sp(.35, '#f3d6a8', 0, 2.8, 0, sc); cn(.55, .5, '#e9c46a', 0, 3.15, 0, sc, 8); bx(.9, 1, .4, '#3a6fb8', 0, 1.8, 0, sc);
    AN.garden = new THREE.Vector3(-12, 4, 12);

    // ---- Listening Coop (eggs → chicks) ----
    g = zg('coop');
    bx(4.6, 2.8, 3.6, '#e2a35e', -32, 1.6, 18, g); bx(4.8, .3, 3.8, '#9a6a45', -32, .15, 18, g);
    prism([[-3, 0], [0, 2], [3, 0]], 4.1, '#c0503a', g, -32, 3, 18);
    bx(1.1, 1.6, .2, '#7a4a22', -32, 1.1, 19.85, g); cy(.35, .2, '#fff6e6', -32, 3.9, 20.1, g, 12).rotation.x = Math.PI / 2;
    const ramp = bx(.9, .1, 2.2, '#9a6a45', -32, .6, 20.9, g); ramp.rotation.x = .45;
    fence(g, -30, 21.8, 10, 6.4);
    const nest = grp(g, -27.5, 0, 21.5); const n = cy(1.9, .35, '#d9b46a', 0, .18, 0, nest, 14); n.scale.z = .75;
    for (let i = 0; i < 8; i++) SL.coop.push(mkEgg(nest, -1.2 + (i % 4) * .8, (i < 4 ? -.45 : .45)));
    [[-29, 23.5], [-33.5, 23], [-31, 21.2]].forEach((q, i) => {
      const h = grp(g, q[0], 0, q[1]); h.rotation.y = i * 2; sp(.55, '#ffffff', 0, .65, 0, h); sp(.33, '#ffffff', .38, 1.15, 0, h); bx(.1, .22, .3, '#e5483d', .38, 1.47, 0, h); cn(.1, .25, '#f2992e', .75, 1.12, 0, h, 4).rotation.z = -Math.PI / 2; sp(.25, '#f3f3f3', -.45, .8, 0, h, 0);
      ANIM.push(t => { const k = (t * 1.3 + i * 2.1) % 4; h.rotation.z = k < .5 ? Math.sin(k * Math.PI * 2) * .35 : 0; h.position.y = 0; });
    });
    AN.coop = new THREE.Vector3(-32, 6, 18);

    // ---- Pronunciation Lake ----
    g = zg('lake');
    cy(8, .14, '#c9b48a', 16, .05, 34, g, 32);
    const water = mesh(new THREE.CylinderGeometry(7.4, 7.4, .16, 40), new THREE.MeshStandardMaterial({ color: col('#49b2e0'), roughness: .12, metalness: .15, emissive: col('#0b3a52'), emissiveIntensity: .25, flatShading: false }), 16, .1, 34, g, false);
    const inner = mesh(new THREE.CylinderGeometry(4.6, 4.6, .17, 36), new THREE.MeshStandardMaterial({ color: col('#7fd0f0'), roughness: .1, transparent: true, opacity: .55, flatShading: false }), 15, .11, 33.5, g, false);
    ANIM.push(t => { inner.scale.setScalar(1 + Math.sin(t * .8) * .03); water.material.emissiveIntensity = .22 + Math.sin(t * 1.3) * .05; });
    [[12, 30, .7], [19, 37, .6], [11, 36, .55], [20, 31, .5]].forEach(q => { const l = cy(q[2], .05, '#4f9e4a', q[0], .2, q[1], g, 10); l.castShadow = false; sp(.18, '#f7a8c8', q[0] + .1, .32, q[1], g, 0); });
    for (let i = 0; i < 14; i++) { const a = rnd() * Math.PI * 2, r = 7.6 + rnd() * .8; const x = 16 + Math.cos(a) * r, z = 34 + Math.sin(a) * r; if (z < 30 && x < 16) continue; const h = 1 + rnd() * 1.2; cy(.05, h, '#5a8f3a', x, h / 2, z, g, 4); cy(.12, .45, '#7a5130', x, h, z, g, 6); }
    const dock = grp(g, 8.5, 0, 32); for (let i = 0; i < 5; i++) bx(1.8, .15, .6, '#a5754b', i * .7, .45, 0, dock); [0, 2.8].forEach(xx => [-.7, .7].forEach(zz => cy(.12, 1, '#7a5130', xx, .2, zz * .5, dock, 6)));
    const ducks = [[17, 33], [19, 35.5], [13.5, 35]].map((q, i) => { const d = grp(g, q[0], .2, q[1]); sp(.55, i ? '#ffffff' : '#ffd84d', 0, .3, 0, d); sp(.33, i ? '#2f8a57' : '#ffd84d', .35, .8, 0, d); cn(.12, .35, '#f2992e', .75, .8, 0, d, 4).rotation.z = -Math.PI / 2; return d; });
    ANIM.push(t => ducks.forEach((d, i) => { const a = t * .12 + i * 2.1; d.position.x = 16 + Math.cos(a) * (2.5 + i); d.position.z = 34 + Math.sin(a) * (2 + i * .8); d.rotation.y = -a - Math.PI / 2 * (i % 2 ? 1 : -1) + (i % 2 ? Math.PI : 0); d.position.y = .2 + Math.sin(t * 2 + i) * .04; }));
    AN.lake = new THREE.Vector3(16, 4, 34);

    // ---- Story Cottage (reading) ----
    g = zg('cottage'); const C = grp(g, -10, 0, -15);
    bx(7, 4, 5.4, '#e3b98a', 0, 2, 0, C); bx(7.3, .5, 5.7, '#b97b4e', 0, .25, 0, C);
    [-3.2, 3.2].forEach(xx => [-2.45, 2.45].forEach(zz => bx(.35, 4, .35, '#8a5a3b', xx, 2, zz, C)));
    prism([[-4.3, 0], [0, 3.4], [4.3, 0]], 6.6, '#c9573c', C, 0, 4, 0).rotation.y = Math.PI / 2;
    bx(1, 2.8, 1, '#a8a29a', 2, 7, -1, C); bx(1.25, .25, 1.25, '#8f8a83', 2, 8.45, -1, C);
    bx(1.3, 2.3, .2, '#7a4a22', 0, 1.15, 2.75, C); sp(.08, '#ffd166', .45, 1.2, 2.88, C, 0);
    const winM = new THREE.MeshStandardMaterial({ color: col('#ffe39a'), emissive: col('#ffcf6b'), emissiveIntensity: .55, roughness: .5 });
    [-2.1, 2.1].forEach(xx => { bx(1.3, 1.2, .2, '#8a5a3b', xx, 2.3, 2.74, C); bx(1, .9, .22, winM, xx, 2.3, 2.76, C); bx(1.4, .3, .5, '#9a6a45', xx, 1.55, 2.95, C); [-.4, 0, .4].forEach(k => sp(.17, ['#f07aa8', '#ffd166', '#b9a0e8'][Math.abs(Math.round(k * 5)) % 3], xx + k, 1.85, 2.95, C, 0)); });
    const sign = grp(C, 3.4, 0, 3.6); bx(.15, 1.6, .15, '#8a5a3b', 0, .8, 0, sign); bx(1.2, .8, .12, '#f6efe4', 0, 1.6, 0, sign); bx(.8, .5, .14, '#3a6fb8', 0, 1.6, 0, sign);
    const books = grp(C, -3.1, 0, 3.4); ['#e5483d', '#3a6fb8', '#ffc83d', '#4fae4f'].forEach((c, i) => bx(.9, .22, .7, c, 0, .12 + i * .23, 0, books).rotation.y = i * .2);
    const bed = grp(g, -10, 0, -9.6); bx(7.2, .35, 1.8, '#9a6a45', 0, .17, 0, bed); bx(6.8, .38, 1.4, '#6b4226', 0, .2, 0, bed);
    for (let i = 0; i < 6; i++) SL.cottage.push(mkSunflower(bed, -2.9 + i * 1.16, 0));
    // chimney smoke puffs
    const puffs = []; for (let i = 0; i < 5; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: W._glow, color: col('#f2f2f2'), transparent: true, depthWrite: false, opacity: .5 })); g.add(s); puffs.push(s); }
    ANIM.push(t => puffs.forEach((s, i) => { const k = ((t * .25 + i / 5) % 1); s.position.set(-8 + Math.sin(k * 6 + i) * .4 + k * 1.2, 8.8 + k * 5, -16 - k * .6); s.scale.setScalar(.8 + k * 2.6); s.material.opacity = .55 * (1 - k); }));
    AN.cottage = new THREE.Vector3(-10, 9.5, -15);

    // ---- nature: forest ring (instanced), accent trees, bushes, rocks, flowers ----
    forest();
    [[-40, -20, 'n'], [40, -18, 'n'], [40, 30, 'b'], [-40, 36, 'n'], [-6, -21, 'b'], [4, -20.5, 'r'], [40, 8, 'r'], [-41, 6, 'b'], [30, 24, 'b'], [-17, 41, 'r'], [6, 44, 'a'], [-30, 42, 'r'], [36, 42, 'a'], [-44, -10, 'a']].forEach(q => {
      if (q[2] === 'n') pine(SC, q[0], q[1], 1.15, true); else roundTree(SC, q[0], q[1], 1 + rnd() * .3, q[2] === 'b' ? 'blossom' : q[2] === 'a' ? 'autumn' : null, true);
    });
    [[-5, 7], [5, -4], [-16, 23], [9, 21], [27, 6], [-24, 6], [-36, 12], [30, -21], [-18, -19], [-3, 38], [25, 44], [-44, 28], [44, 18], [-6, -4.5], [3.5, 9]].forEach((q, i) => bush(SC, q[0], q[1], .8 + rnd() * .6, i % 4 === 0 ? '#3f8f44' : i % 4 === 1 ? '#5aa94e' : '#4a9f47'));
    for (let i = 0; i < 26; i++) { const x = (rnd() * 2 - 1) * 60, z = (rnd() * 2 - 1) * 55; if (blocked(x, z, 2) || nearPath(x, z, 2.5)) continue; rock(SC, x, z, .4 + rnd() * .8); }
    [[-36, -16], [-35.2, -15.3], [-19.5, -3], [42, -6], [-6, 40], [-5.3, 40.6], [33, 37]].forEach(q => mushroom(SC, q[0], q[1], .9 + rnd() * .6));
    [[-3.6, -12], [-3.4, 8], [-3.6, 18], [7, 4.6], [-9, 4.8], [-21, 4.4], [21, 4.6], [3.2, 27], [-14, 17.8]].forEach(q => lantern(SC, q[0], q[1]));
    meadow();

    // level decorations (unlocked as the farm grows)
    const d2 = grp(SC), d3 = grp(SC), d4 = grp(SC);
    for (let i = 0; i < 14; i++) { const x = -34 + rnd() * 68, z = -20 + rnd() * 50; if (blocked(x, z, 1) || nearPath(x, z, 1.8)) continue; bush(d2, x, z, .5, ['#f07aa8', '#ffd166', '#b9a0e8'][i % 3]); }
    for (let i = 0; i < 6; i++) roundTree(d3, -38 + i * 15, 39 + rnd() * 4, 1.1, i % 2 ? 'blossom' : null);
    for (let i = 0; i < 8; i++) { const x = -30 + i * 8, z = -18.5 + rnd() * 1.5; cy(.07, 2.4, '#3a8a47', x, 1.2, z, d4, 5); const h = cy(.55, .14, '#ffc83d', x, 2.5, z, d4, 12); h.rotation.x = 1.2; cy(.25, .16, '#6b3e1f', x, 2.52, z + .03, d4, 10).rotation.x = 1.2; }
    dec = [0, d2, d3, d4]; d2.visible = d3.visible = d4.visible = false;

    critters(); clouds(); countryside();
  }

  function forest() {
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(.24, .3, 1.6, 6), M('#7a4e33'), 260);
    const layers = [[1.7, 2.4, 1.6, '#2f7d3f'], [1.35, 2.2, 2.9, '#3a9148'], [.95, 1.9, 4, '#4fa955']].map(a => ({ a, m: new THREE.InstancedMesh(new THREE.ConeGeometry(a[0], a[1], 7), M(a[3]), 260) }));
    const blob = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.3, 1), M('#3f9d45'), 160);
    const o = new THREE.Object3D(); let n = 0, nb = 0;
    for (let i = 0; i < 520 && (n < 260 || nb < 160); i++) {
      const a = rnd() * Math.PI * 2, r = 58 + rnd() * 120, x = Math.cos(a) * r * 1.05, z = Math.sin(a) * r * .95 + 6;
      if (Math.abs(x) < 50 && z > -36 && z < 50) continue; if (Math.abs(z + 25) < 5) continue;
      const s = .9 + rnd() * 1.1, y = heightAt(x, z);
      if (rnd() < .65 && n < 260) {
        o.position.set(x, y + .8 * s, z); o.scale.setScalar(s); o.rotation.set(0, rnd() * 6, 0); o.updateMatrix(); trunk.setMatrixAt(n, o.matrix);
        layers.forEach(L => { o.position.set(x, y + L.a[2] * s, z); o.updateMatrix(); L.m.setMatrixAt(n, o.matrix); }); n++;
      } else if (nb < 160) { o.position.set(x, y + 3 * s, z); o.scale.set(s, s * 1.05, s); o.rotation.set(rnd(), rnd() * 6, 0); o.updateMatrix(); blob.setMatrixAt(nb, o.matrix); blob.setColorAt(nb, col(['#3f9d45', '#4fae4f', '#5bb85a', '#368a3e'][nb % 4])); nb++; }
    }
    trunk.count = n; layers.forEach(L => { L.m.count = n; L.m.castShadow = true; SC.add(L.m); }); blob.count = nb; blob.castShadow = true; if (blob.instanceColor) blob.instanceColor.needsUpdate = true;
    trunk.castShadow = true; SC.add(trunk); SC.add(blob);
    // round trees need trunks too
    const t2 = new THREE.InstancedMesh(new THREE.CylinderGeometry(.3, .36, 2.6, 6), M('#7a4e33'), nb); blob.updateMatrixWorld();
    const mtx = new THREE.Matrix4(), pos = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
    for (let i = 0; i < nb; i++) { blob.getMatrixAt(i, mtx); mtx.decompose(pos, q, sc); o.position.set(pos.x, pos.y - 2.6 * sc.y, pos.z); o.rotation.set(0, 0, 0); o.scale.setScalar(sc.x); o.updateMatrix(); t2.setMatrixAt(i, o.matrix); }
    t2.castShadow = true; SC.add(t2);
  }
  function meadow() {
    const tuft = new THREE.InstancedMesh(new THREE.ConeGeometry(.12, .7, 3), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true }), 2600);
    const fl = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.17, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .8, flatShading: true }), 1100);
    const o = new THREE.Object3D(); let a = 0, b = 0;
    const FC = ['#e5302a', '#e5302a', '#ffd166', '#ffffff', '#e5302a', '#b9a0e8', '#ffd166', '#ff6a3d'];   // spring: poppies, daisies, wild mustard
    for (let i = 0; i < 9000 && (a < 2600 || b < 1100); i++) {
      const x = (rnd() * 2 - 1) * 95, z = (rnd() * 2 - 1) * 85 + 5;
      if (blocked(x, z, .8) || nearPath(x, z, 1.7)) continue;
      const y = heightAt(x, z), patch = Math.sin(x * .21) * Math.cos(z * .17) + Math.sin(x * .05 - z * .08);
      if (a < 2600) { o.position.set(x, y + .3, z); o.rotation.set((rnd() - .5) * .5, rnd() * 6, (rnd() - .5) * .5); o.scale.setScalar(.7 + rnd() * .9); o.updateMatrix(); tuft.setMatrixAt(a, o.matrix); tuft.setColorAt(a, col(['#5aa94e', '#6dbb57', '#4c9a45', '#86c95f'][a % 4])); a++; }
      if (b < 1100 && patch > .6 && Math.hypot(x, z) < 80) { o.position.set(x, y + .45 + rnd() * .2, z); o.rotation.set(rnd(), rnd(), rnd()); o.scale.setScalar(.8 + rnd() * .6); o.updateMatrix(); fl.setMatrixAt(b, o.matrix); fl.setColorAt(b, col(FC[b % FC.length])); b++; }
    }
    tuft.count = a; fl.count = b; [tuft, fl].forEach(m => { m.receiveShadow = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; SC.add(m); });
  }
  function countryside() {
    // the snowy High Atlas on the horizon
    for (let i = 0; i < 11; i++) { const x = -260 + i * 52 + (rnd() - .5) * 20, z = -230 - rnd() * 40, h = 70 + rnd() * 55, r = 55 + rnd() * 30;
      const m = mesh(geo('mtn' + i, () => new THREE.ConeGeometry(r, h, 7)), M(i % 2 ? '#8f86a8' : '#9d93b3'), x, h / 2 - 4, z, SC, false); m.rotation.y = rnd() * 3;
      const cap = mesh(geo('cap' + i, () => new THREE.ConeGeometry(r * .32, h * .32, 7)), M('#ffffff', { emissive: '#dfe8ff', emissiveIntensity: .25 }), x, h - h * .16 - 4, z, SC, false); cap.rotation.y = m.rotation.y; }
    // prickly-pear cactus hedges
    const pad = M('#5f9a4f'); [[-46, -30, 0], [46, -32, 0], [-48, 20, 1], [48, 12, 1], [-20, 46, 0], [22, 47, 0]].forEach(q => { for (let k = 0; k < 6; k++) { const x = q[0] + (q[2] ? 0 : k * 2.2), z = q[1] + (q[2] ? k * 2.2 : 0); const c = grp(SC, x, heightAt(x, z), z);
      [[0, .8, 0, 0], [.5, 1.6, .1, .5], [-.5, 1.7, -.1, -.5], [.2, 2.4, 0, .2]].forEach(pp => { const pd = sp(.55, pad, pp[0], pp[1], pp[2], c, 1); pd.scale.set(1, 1.25, .28); pd.rotation.z = pp[3]; }); sp(.1, '#e5483d', .6, 2.3, .1, c, 0); } });
    // a pasture with sheep and goats
    fence(SC, 34, 30, 12, 9);
    for (let i = 0; i < 7; i++) { const goat = i > 4; const a = grp(SC, 30 + (i % 4) * 2.4, 0, 27 + Math.floor(i / 4) * 3.5); a.rotation.y = rnd() * 6;
      const wool = goat ? M('#8a6a4a') : M('#f2efe6', { roughness: 1 }); const body = sp(.55, wool, 0, .75, 0, a, goat ? 1 : 0); body.scale.set(.8, .75, 1.3);
      if (!goat) for (let k = 0; k < 5; k++) sp(.3, wool, (k % 2 - .5) * .35, .95, -.5 + k * .25, a, 0);
      const head = grp(a, 0, .9, .7); sp(.2, goat ? '#6b4a2b' : '#2b2b2b', 0, 0, .1, head); [-1, 1].forEach(k => { const e = sp(.08, goat ? '#6b4a2b' : '#2b2b2b', k * .17, .05, 0, head, 0); e.scale.set(1.6, .5, .6); }); if (goat) [-1, 1].forEach(k => { const h = cn(.04, .3, '#d9c3a0', k * .08, .25, -.05, head, 6); h.rotation.x = -.5; });
      [[-.2, .4], [.2, .4], [-.2, -.4], [.2, -.4]].forEach(l => cy(.05, .5, goat ? '#5a3d22' : '#2b2b2b', l[0], .25, l[1], a, 5));
      ANIM.push(t => { head.rotation.x = .6 + Math.sin(t * 1.2 + i) * .35; }); }
    // Jeddi and Jedda
    if (window.People) {
      const jeddi = People.human({ x: 22, z: -3.6, robe: '#8a6a4a', hood: true, taqiya: '#f4efe4', beard: '#eeeeee', skin: '#a8714a', babouche: '#f2c14e', stick: true }); jeddi.root.rotation.y = .4; SC.add(jeddi.root);
      const jedda = People.human({ x: -6.5, z: -10.6, robe: '#2f6f5f', trim: '#f2c14e', scarf: '#f4efe4', scarf2: '#c0503a', skin: '#b07a52', apron: '#f2e3c4', babouche: '#f2c14e' }); jedda.root.rotation.y = .3; SC.add(jedda.root);
      let wv = 0; ANIM.push((t, dt) => { jeddi.update(dt, t); jedda.update(dt, t); wv -= dt; if (wv < 0) { wv = 7 + rnd() * 6; (rnd() < .5 ? jeddi : jedda).act('wave', 1.6); } });
    }
    // a second stork gliding over the fields
    const fl = grp(SC); const fb = sp(.35, '#f4f4f0', 0, 0, 0, fl, 1); fb.scale.set(.6, .5, 1.4); [-1, 1].forEach(k => { const w2 = mesh(geo('swing', () => new THREE.PlaneGeometry(1.8, .5)), new THREE.MeshStandardMaterial({ color: col('#f4f4f0'), side: THREE.DoubleSide }), k * .95, 0, 0, fl, false); w2.rotation.x = -Math.PI / 2; const tip = mesh(geo('swtip', () => new THREE.PlaneGeometry(.5, .5)), new THREE.MeshStandardMaterial({ color: col('#1a1a1a'), side: THREE.DoubleSide }), k * 1.65, .01, 0, fl, false); tip.rotation.x = -Math.PI / 2; });
    ANIM.push(t => { const a = t * .08; fl.position.set(Math.cos(a) * 45, 26 + Math.sin(t * .5) * 2, Math.sin(a) * 30); fl.rotation.y = -a; fl.rotation.z = .2; });
  }
  function critters() {
    // fireflies / pollen sparkles
    const N = 140, g = new THREE.BufferGeometry(), P = new Float32Array(N * 3), base = [];
    for (let i = 0; i < N; i++) { const x = (rnd() * 2 - 1) * 48, z = (rnd() * 2 - 1) * 42 + 6, y = .8 + rnd() * 5; base.push([x, y, z, rnd() * 6]); P.set([x, y, z], i * 3); }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ map: W._glow, color: col('#fff3a6'), size: .9, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .85 })); SC.add(pts);
    ANIM.push(t => { for (let i = 0; i < N; i++) { const b = base[i]; P[i * 3] = b[0] + Math.sin(t * .3 + b[3]) * 1.5; P[i * 3 + 1] = b[1] + Math.sin(t * .8 + b[3] * 2) * .5; P[i * 3 + 2] = b[2] + Math.cos(t * .25 + b[3]) * 1.5; } g.attributes.position.needsUpdate = true; pts.material.opacity = .6 + Math.sin(t * 1.7) * .2; });
    // butterflies
    const wingG = new THREE.CircleGeometry(.45, 6);
    ['#ff8fb8', '#ffd166', '#8fd3ff', '#b9a0e8', '#ffffff', '#ff9e5e', '#ff8fb8', '#ffd166'].forEach((c, i) => {
      const b = grp(SC); const m = new THREE.MeshStandardMaterial({ color: col(c), side: THREE.DoubleSide, roughness: .6, emissive: col(c), emissiveIntensity: .15 });
      const L = new THREE.Mesh(wingG, m), Rw = new THREE.Mesh(wingG, m); const lp = grp(b), rp = grp(b); L.position.x = -.42; Rw.position.x = .42; lp.add(L); rp.add(Rw); lp.rotation.x = rp.rotation.x = -Math.PI / 2;
      const cx = [-12, 8, -26, 22, 0, -6, 28, -36][i], cz = [8, 6, 2, 26, -10, 26, 0, 10][i], ph = rnd() * 6;
      ANIM.push(t => { const a = t * .35 + ph; b.position.set(cx + Math.sin(a) * 6, 2.2 + Math.sin(a * 2.3) * .8, cz + Math.sin(a * 1.6) * 4); b.rotation.y = Math.atan2(Math.cos(a) * 6, Math.cos(a * 1.6) * 6.4); const f = Math.sin(t * 16 + ph) * .9; lp.rotation.z = f; rp.rotation.z = -f; });
    });
  }
  function clouds() {
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true, emissive: col('#ffffff'), emissiveIntensity: .35 });
    for (let i = 0; i < 9; i++) {
      const c = grp(SC, -160 + i * 40 + rnd() * 20, 48 + rnd() * 16, -70 + rnd() * 90); const s = 2.4 + rnd() * 2;
      for (let k = 0; k < 5; k++) { const p = mesh(geo('cl', () => new THREE.IcosahedronGeometry(1, 1)), m, (k - 2) * 1.6 * s * .55, (k % 2) * .5 * s, (rnd() - .5) * s, c, false); p.scale.setScalar(s * (k === 2 ? 1.3 : .8 + rnd() * .4)); }
      ANIM.push((t, dt) => { c.position.x += dt * (.6 + i * .05); if (c.position.x > 190) c.position.x = -190; });
    }
  }

  /* ---------- engine ---------- */
  W.init = function (canvas, onZone) {
    if (R) return true;
    try { if (typeof THREE === 'undefined' || !THREE.OrbitControls) throw 0; R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
    catch (e) { R = null; return false; }
    R.outputEncoding = THREE.sRGBEncoding; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = .88;
    R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
    [cGr, cRd, cOr, cSt, cGo, cAm, cEgg] = ['#9bd86a', '#e5483d', '#f2992e', '#5fae4a', '#d9a62b', '#e8b03d', '#f6ecd8'].map(col);
    SC = new THREE.Scene(); SC.fog = new THREE.Fog(col('#cfe6ee'), 170, 430);
    CAM = new THREE.PerspectiveCamera(38, 1, .5, 1200); CTL = new THREE.OrbitControls(CAM, R.domElement);
    Object.assign(CTL, { enableDamping: true, dampingFactor: .08, minDistance: 12, maxDistance: 130, maxPolarAngle: 1.25, minPolarAngle: .2, screenSpacePanning: false, rotateSpeed: .7 });
    build();
    const labels = $('#labels');
    Object.keys(AN).forEach(k => { const d = document.createElement('button'); d.type = 'button'; d.className = 'lbl3'; d.onclick = () => onZone(k); labels.appendChild(d); LB[k] = d; });
    const cv = R.domElement; let dn = null;
    cv.addEventListener('pointerdown', e => dn = [e.clientX, e.clientY]);
    cv.addEventListener('pointerup', e => { if (!dn || Math.hypot(e.clientX - dn[0], e.clientY - dn[1]) > 6 || W.busy()) return; const z = hit(e); if (z) onZone(z); });
    cv.addEventListener('pointermove', e => { if (e.buttons) return; const z = !W.busy() && hit(e); cv.style.cursor = z ? 'pointer' : 'grab'; Object.keys(LB).forEach(k => LB[k].classList.toggle('hot', k === z)); });
    ok = true; resize(); addEventListener('resize', resize); return true;
  };
  W.busy = () => false;          // set by the app: true while a window is open
  W.paused = () => false;        // growth waits while a window is open, so you see it grow when you close it
  function hit(e) { const rc = R.domElement.getBoundingClientRect(), m = new THREE.Vector2((e.clientX - rc.left) / rc.width * 2 - 1, -(e.clientY - rc.top) / rc.height * 2 + 1), ray = new THREE.Raycaster(); ray.setFromCamera(m, CAM); const h = ray.intersectObjects(Object.values(ZG), true)[0]; if (!h) return null; let o = h.object; while (o && !o.userData.zone) o = o.parent; return o ? o.userData.zone : null; }
  function resize() { if (!R) return; R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.setSize(innerWidth, innerHeight, false); CAM.aspect = innerWidth / innerHeight; CAM.updateProjectionMatrix(); }
  W.fly = function (k, dur) { if (!ok) return; const v = VIEW[k] || VIEW.home; fly = { p0: CAM.position.clone(), t0: CTL.target.clone(), p1: new THREE.Vector3(...v[0]), t1: new THREE.Vector3(...v[1]), t: 0, d: dur || 1.4 }; };
  W.start = function (getErrors) {
    W.getErrors = getErrors; clk = new THREE.Clock(); fly = null;
    CAM.position.set(...(REDUCED ? VIEW.home[0] : VIEW.intro[0])); CTL.target.set(...VIEW.home[1]); if (!REDUCED) W.fly('home', 2.6);
    gv = {}; (getErrors() || []).forEach(e => gv[e.id] = tgt(e)); need = true;
    cancelAnimationFrame(raf); loop();
  };
  W.stop = function () { cancelAnimationFrame(raf); };
  W.poke = () => { need = true; };
  W.snap = () => { (W.getErrors() || []).forEach(e => gv[e.id] = tgt(e)); need = true; };
  W.setLevel = L => { if (!ok) return; dec[1].visible = L >= 2; dec[2].visible = L >= 3; dec[3].visible = L >= 4; };
  W.setLabel = (k, html, locked) => { if (LB[k]) { LB[k].innerHTML = html; LB[k].classList.toggle('lock', !!locked); } };
  W.showLabels = on => Object.values(LB).forEach(l => l.dataset.off = on ? '' : '1');
  const tgt = e => e.fixed ? 3 : (e.tries > 0 ? 2 : 1);
  const SPD = REDUCED ? 9 : .018;
  function growth() {
    const E = W.getErrors() || []; const gs = e => gv[e.id] || 0; let G = 0;
    E.forEach(e => G += cl(gs(e) - 2));
    Object.keys(SL).forEach(k => { const L = E.filter(e => e.z === k).slice(-SL[k].length); SL[k].forEach((o, i) => o.upd(L[i] ? gs(L[i]) : 0)); });
    plant.upd(G);
  }
  function labels() {
    const w = innerWidth, h = innerHeight, v = new THREE.Vector3();
    Object.keys(LB).forEach(k => {
      const el = LB[k]; if (el.dataset.off) { el.style.display = 'none'; return; }
      v.copy(AN[k]); v.y += Math.sin(time * 1.6 + k.length) * .25; v.project(CAM);
      const vis = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1; el.style.display = vis ? 'flex' : 'none';
      if (vis) el.style.transform = `translate(${(v.x * .5 + .5) * w}px,${(-v.y * .5 + .5) * h}px) translate(-50%,-100%)`;
    });
  }
  function loop() {
    raf = requestAnimationFrame(loop); const dt = Math.min(clk.getDelta(), .05); time += dt;
    if (need && !W.paused()) {
      let go = false; (W.getErrors() || []).forEach(e => { const t = tgt(e), c = gv[e.id] || 0, d = t - c; if (Math.abs(d) > .001) { gv[e.id] = Math.abs(d) <= SPD ? t : c + Math.sign(d) * SPD; go = true; } });
      need = go; growth();
    }
    if (!REDUCED) ANIM.forEach(f => f(time, dt));
    if (fly) { fly.t = Math.min(1, fly.t + dt / fly.d); const e = fly.t * fly.t * (3 - 2 * fly.t); CAM.position.lerpVectors(fly.p0, fly.p1, e); CTL.target.lerpVectors(fly.t0, fly.t1, e); if (fly.t >= 1) fly = null; }
    CTL.target.x = cl(CTL.target.x, -44, 44); CTL.target.z = cl(CTL.target.z, -30, 44); CTL.target.y = cl(CTL.target.y, 0, 6);
    CTL.update(); labels(); R.render(SC, CAM);
  }
  W.debug = () => ({ calls: R.info.render.calls, tris: R.info.render.triangles });
})();

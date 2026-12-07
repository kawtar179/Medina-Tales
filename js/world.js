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
    if (h > 3) { const cap = mesh(new THREE.BoxGeometry(len + .1, .25, th + .25), M('#c99a6b'), (x1 + x2) / 2, h + .1, (z1 + z2) / 2); cap.rotation.y = o.rotation.y; }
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
  const G0 = { x: -40, z: -14, w: 150, h: 80, s: .5 }; let grid;
  const WALK = [
    ['home', -34.5, -7.6, -19.6, 7.6], ['door', -20.2, -1.3, -16.4, 1.3], ['alley', -17, -1.8, -3, 1.8], ['square', -12.5, -4.2, -5.5, 1.8],
    ['souk', -3.2, -8.2, 27.5, 8.4], ['bakery', 10.9, 8, 14.1, 17]
  ];
  const BLOCK = [];
  function buildGrid() {
    grid = new Uint8Array(G0.w * G0.h);
    for (let j = 0; j < G0.h; j++) for (let i = 0; i < G0.w; i++) {
      const x = G0.x + i * G0.s + G0.s / 2, z = G0.z + j * G0.s + G0.s / 2;
      let ok = WALK.some(r => x >= r[1] && x <= r[3] && z >= r[2] && z <= r[4]);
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
    wall(-18, -2.2, -12.5, -2.2, 7.5, TX.plaster2); wall(-12.5, -5, -5.5, -5, 7.5); wall(-12.5, -5, -12.5, -2.2, 7.5); wall(-5.5, -5, -5.5, -2.2, 7.5); wall(-5.5, -2.2, -3, -2.2, 7.5, TX.plaster2);
    wall(-18, 2.4, -3, 2.4, 1.5, TX.plaster2);
    // overhead beams + arch over the alley (very Fez)
    [-15, -3.4].forEach(x => { archFrame(x, 0, 3.6, 4.2, .8, M('#d3a774'), Math.PI / 2); });
    for (let x = -16.5; x < -12.5; x += 1.4) box(.25, .25, 5, M('#6b3f22'), x, 6.2, 0);
    // Dar Chouwafa — locked teaser door (dark blue, lantern, brass hand)
    archDoor(-15.3, -1.9, 1.6, 2.8, TX.blueDoor); lantern(-14.1, 3.1, -1.6, null, '#9fc4ff');
    sign('DAR CHOUWAFA\ncoming soon', -16.7, 3.3, -1.88, 1.6, 1.6, 0, '#1b2a4a', '#e8dcff');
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
    archDoor(-10.6, -4.68, 1.2, 2.4, TX.door); archDoor(-7.2, -4.68, 1.2, 2.4, TX.door);
    lantern(-11.5, 3.6, -4.4); lantern(-6, 3.6, -4.4); lantern(-8.8, 5.4, 0);
    plant(-12, 1.6); plant(-4.2, -1.5); cat(-13.8, 1.7, .3); BLOCK.push({ x: -12, z: 1.6, r: .6 }, { x: -4.2, z: -1.5, r: .6 });
    // laundry line and a hanging carpet
    const rope = cyl(.015, .015, 7, '#ddd', -8.8, 5.2, -1.5, null, 4); rope.rotation.z = Math.PI / 2;
    ['#f2c14e', '#1d5fa8', '#c0503a', '#f4efe4'].forEach((c, i) => { const cl2 = mesh(new THREE.PlaneGeometry(.8, 1), new THREE.MeshStandardMaterial({ color: col(c), side: THREE.DoubleSide }), -11 + i * 1.5, 4.65, -1.5, null, true); ANIM.push(tt => cl2.rotation.x = Math.sin(tt * 1.5 + i) * .15); });
    ZONES.push({ id: 'square', x1: -12.5, x2: -5.5, z1: -4.6, z2: 2.2 }, { id: 'alley', x1: -17, x2: -3, z1: -2.2, z2: 2.2 });
  }

  function buildSouk() {
    // surrounding facades
    wall(-3, -9.4, 28.4, -9.4, 9, TX.plaster); wall(-3, -9.4, -3, -2.2, 9); wall(-3, 2.4, -3, 9.4, 3, TX.plaster2);
    wall(-3, 9.4, 10.6, 9.4, 2.2, TX.plaster2); wall(14.4, 9.4, 28.4, 9.4, 2.2, TX.plaster2); wall(28.4, -9.4, 28.4, -3, 9); wall(28.4, 3, 28.4, 9.4, 9);
    // hanging carpets on the north wall
    [[11.5, TX.carpet], [26, TX.carpet2]].forEach(c => mesh(new THREE.PlaneGeometry(2.2, 3.4), new THREE.MeshStandardMaterial({ map: c[1], roughness: 1, side: THREE.DoubleSide }), c[0], 4.2, -9.05, null, false));
    // windows with mashrabiya wood
    for (let x = 5; x < 27; x += 5) { box(1.3, 1.6, .2, M('#6b3f22'), x, 7, -9.05); for (let i = 0; i < 4; i++) box(.06, 1.4, .25, M('#8a5a36'), x - .45 + i * .3, 7, -9); }
    // stalls
    stall(6, -7, TX.stripes, 'hamid'); stall(17, -7, TX.stripes2, 'zineb');
    // spice stall (decor): colourful spice cones
    const sp = grp(24, 0, -7); box(4, .9, 1.4, M('#8a5a36'), 0, .45, 0, sp); BLOCK.push({ x1: 21.6, x2: 26.4, z1: -9.4, z2: -6 });
    ['#c0392b', '#e8a33d', '#f2c14e', '#7a4a22', '#3f8f4a', '#d9622b'].forEach((c, i) => { cyl(.32, .32, .15, M('#d9b25a'), -1.5 + i * .6, .97, 0, sp, 10); mesh(new THREE.ConeGeometry(.28, .55, 12), M(c, { roughness: 1 }), -1.5 + i * .6, 1.32, 0, sp); });
    const aw = mesh(new THREE.PlaneGeometry(4.6, 2.4), new THREE.MeshStandardMaterial({ map: TX.stripes, side: THREE.DoubleSide, roughness: 1 }), 24, 3.2, -6.6, null, true); aw.rotation.x = -1.1;
    sign('SPICES', 24, 2.1, -6.25, 1.6, .55, 0, '#7a4325');
    // café (locked teaser) on the south-east
    const cafe = grp(24, 0, 7.6); box(7.5, .2, 3, M('#7a4325'), 0, .1, 0, cafe);
    for (let i = 0; i < 2; i++) { const tb = grp(-2 + i * 4, 0, 0, cafe); cyl(.5, .5, .08, M('#1d7a5a'), 0, .9, 0, tb, 16); cyl(.08, .1, .9, M('#3b2a1a'), 0, .45, 0, tb, 6); [-1, 1].forEach(k => { box(.5, .5, .5, M('#c0503a'), k * .9, .25, 0, tb); }); cyl(.12, .15, .25, M('#d9d9d9', { metalness: .8, roughness: .25 }), 0, 1.07, 0, tb, 10); }
    const caw = mesh(new THREE.PlaneGeometry(7.8, 2.6), new THREE.MeshStandardMaterial({ map: TX.stripes2, side: THREE.DoubleSide }), 24, 2.6, 8.4, null, true); caw.rotation.x = 1.15;
    sign('CAFÉ YASSINE\ncoming soon', 24, 1.55, 9.12, 2.2, 1.1, Math.PI, '#1d7a5a', '#fff6e0');
    BLOCK.push({ x1: 19.8, x2: 28.4, z1: 5.6, z2: 9.4 });
    // school gate (locked teaser)
    archFrame(.8, -9.4, 2.6, 3.4, .9, M('#f3ead9')); archDoor(.8, -9.1, 2.4, 3.2, TX.blueDoor);
    sign('SCHOOL\ncoming soon', .8, 4.3, -8.88, 2, 1, 0, '#1d5fa8', '#ffffff');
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
    for (let i = 0; i < 6; i++) { const sh = mesh(new THREE.PlaneGeometry(4, 6), new THREE.MeshStandardMaterial({ color: col(['#f4efe4', '#e8d3b0'][i % 2]), side: THREE.DoubleSide, transparent: true, opacity: .55, roughness: 1 }), 1 + i * 4.6, 7.4, -3, null, true); sh.rotation.x = -Math.PI / 2 + .1; ANIM.push(tt => sh.position.y = 7.4 + Math.sin(tt + i) * .05); }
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
  function buildSkyline() {
    // dense medina houses all around, with green-tiled roofs and roof terraces
    const tileRoof = M('#1d7a5a', { roughness: .5 });
    const inWalk = (x, z, pad) => WALK.some(r => x > r[1] - pad && x < r[3] + pad && z > r[2] - pad && z < r[4] + pad);
    const houses = [];
    for (let i = 0; i < 260; i++) {
      const x = -70 + rnd() * 140, z = -60 + rnd() * 100; if (inWalk(x, z, 4.2)) continue; if (x > -37 && x < -17 && z > -10 && z < 10) continue;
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
  const CAT_DEF = [
    { id: 'bechir', name: 'Bechir', fur: '#e8a15a', whitePaws: true, whiteChest: true, collar: '#2a6fd6', stripes: '#c97a3a', x: -33.4, z: 2.2, area: 'home', bechir: true },
    { id: 'mimi', name: 'Mimi', fur: '#f4efe6', eyes: '#5aa0e8', tailTip: true, x: -23, z: 6, area: 'home', sleepy: true },
    { id: 'cat_orange', name: 'orange cat', fur: '#e39a52', stripes: '#c27030', x: 20, z: -4.6, area: 'souk' },
    { id: 'cat_redcollar', name: 'orange cat with a red collar', fur: '#e8a15a', whitePaws: true, collar: '#c0392b', x: 9, z: 5.2, area: 'souk' },
    { id: 'cat_grey', name: 'grey cat with a blue collar', fur: '#9aa0a6', stripes: '#6a7076', whiteChest: true, collar: '#2a6fd6', x: -14, z: 1.4, area: 'alley', sleepy: true },
    { id: 'cat_black', name: 'black cat', fur: '#262626', eyes: '#e8c33a', x: 12.4, z: 12, area: 'bakery' }
  ];
  const AREAS = { home: [-34, -6.5, -20.5, 7], souk: [-2, -5, 26, 7.5], alley: [-16.5, -1.6, -4, 1.6], bakery: [11.2, 9, 13.8, 16.5] };
  const CATS = {};
  function buildCats() {
    CAT_DEF.forEach(d => { const c = People.cat(d); SC.add(c.g); c.g.rotation.y = Math.random() * 6; c.g.traverse(o => o.userData.cat = d.id); c.area = d.area; CATS[d.id] = c; });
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
    build(); buildMore(); buildNPCs(); buildGrid(); buildCats(); buildMule(); buildProps();
    player = person({ x: -25, z: 4, shirt: '#1d5fa8', pants: '#2b3a55', hair: '#2b1d14', skin: '#b07a52', backpack: '#f2c14e', kid: true }); player.g.rotation.y = Math.PI;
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
  W.follow = () => { if (shot) { shot = { p0: CAM.position.clone(), l0: shot.l1.clone(), back: true, t: 0, d: REDUCED ? .01 : .9 }; } };
  /* is the view from cam to target clear of walls, trees and roofs? */
  const losRay = new THREE.Raycaster();
  function blockers() { if (W._blk) return W._blk; const out = []; SC.traverse(o => { if (!o.isMesh || !o.visible) return; let p = o, skip = false; while (p) { if (p.userData && (p.userData.npc || p.userData.cat)) { skip = true; break; } p = p.parent; } if (p === player.g) skip = true;
      const m = o.material; if (skip || (m && (m.transparent || m.isShaderMaterial)) || o.geometry.type === 'PlaneGeometry' && o.rotation.x < -1.4) return; out.push(o); }); W._blk = out; return out; }
  function clear(cam, look) { const dir = look.clone().sub(cam), d = dir.length(); dir.normalize(); losRay.set(cam, dir); losRay.near = 0; losRay.far = d - .4; if (losRay.intersectObjects(blockers(), false).length) return false;
    losRay.set(look.clone().addScaledVector(dir, -.4), dir.clone().negate()); losRay.far = d - .2; return !losRay.intersectObjects(blockers(), false).length; }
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
    const z = W.zoneAt(P.x, P.z); if (z !== W._zone) { W._zone = z; W.opts.onZone && W.opts.onZone(z); }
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
  W.catFollow = (id, on) => { const c = CATS[id]; if (!c) return; c.follow = on ? () => player.g.position : null; c.area = on ? c.area : 'alley'; };
  W.catPlace = (id, x, z, area) => { const c = CATS[id]; c.g.position.set(x, 0, z); c.follow = null; c.state = 'sit'; c.t = 3; if (area) c.area = area; };
  W.catHide = (id, h) => { CATS[id].g.visible = !h; };
  W.catGo = (id, x, z) => { const c = CATS[id]; c.follow = null; c.target = { x, z }; c.state = 'walk'; c.t = 6; c.g.position.y = 0; c.run = true; };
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
  W._astar = astar;
})();

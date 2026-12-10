/* ==========================================================================
   People, cats and the mule — built from smooth shapes, animated in code.
   People.human(opts)   -> { g, update(dt,t), act(name,secs), lookAt(vec|null), talking, speed }
   People.cat(opts)     -> { g, update(dt,t,ctx) }   wanders, sits, grooms, sleeps, follows
   People.mule()        -> { g, update(dt,t) }
   ========================================================================== */
(function () {
  'use strict';
  const P = window.People = {};
  const col = h => new THREE.Color(h).convertSRGBToLinear();
  const MC = new Map();
  const M = (c, o) => { const k = c + JSON.stringify(o || {}); if (MC.has(k)) return MC.get(k); const m = new THREE.MeshStandardMaterial(Object.assign({ color: col(c), roughness: .75, metalness: 0 }, o || {})); MC.set(k, m); return m; };
  const GC = new Map(); const geo = (k, f) => { if (!GC.has(k)) GC.set(k, f()); return GC.get(k); };
  const add = (p, g, m, x, y, z, cast = true) => { const o = new THREE.Mesh(g, typeof m === 'string' ? M(m) : m); o.position.set(x || 0, y || 0, z || 0); o.castShadow = cast; o.receiveShadow = true; p.add(o); return o; };
  const grp = (p, x, y, z) => { const g = new THREE.Group(); g.position.set(x || 0, y || 0, z || 0); if (p) p.add(g); return g; };
  const sph = (r, ws = 16, hs = 12) => geo('s' + r + ws, () => new THREE.SphereGeometry(r, ws, hs));
  const cyl = (a, b, h, s = 12) => geo('c' + a + b + h + s, () => new THREE.CylinderGeometry(a, b, h, s));
  const capsule = (r, len) => geo('cap' + r + len, () => { const pts = []; for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + i / 8 * Math.PI / 2; pts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r - len / 2)); } for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; pts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r + len / 2)); } return new THREE.LatheGeometry(pts, 14).translate(0, -len / 2 - r, 0); });
  const lathe = (k, pts, s = 20) => geo(k, () => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), s));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------------------------------------------------------------- humans */
  P.human = function (o) {
    const S = o.kid ? .82 : (o.scale || 1);
    const root = grp(null, o.x || 0, 0, o.z || 0);
    const body = grp(root, 0, 0, 0); body.scale.setScalar(S);
    const skin = M(o.skin || '#b97a52', { roughness: .6 });
    const H = { root, body, speed: 0, phase: 0, talking: false, actName: null, actT: 0, actDur: 0, look: null, blinkT: 2 + Math.random() * 3, seed: Math.random() * 10 };
    // hips & legs
    const hips = grp(body, 0, .95, 0); H.hips = hips;
    const pants = o.robe ? M(o.robe) : M(o.pants || '#2b3a55', { roughness: .85 });
    const shoe = o.babouche ? M(o.babouche, { roughness: .5 }) : M(o.shoes || '#f2f2f2', { roughness: .6 });
    ['L', 'R'].forEach((side, i) => {
      const sx = i ? .1 : -.1; const thigh = grp(hips, sx, 0, 0); add(thigh, capsule(.075, .3), pants);
      const knee = grp(thigh, 0, -.44, 0); add(knee, capsule(.06, .3), pants);
      const foot = grp(knee, 0, -.44, 0);
      if (o.babouche) { const b = add(foot, sph(.07, 14, 10), shoe, 0, -.02, .06); b.scale.set(.9, .55, 1.9); add(foot, geo('btip', () => new THREE.ConeGeometry(.04, .1, 10).rotateX(Math.PI / 2)), shoe, 0, -.03, .2); }
      else { const s = add(foot, sph(.07, 14, 10), shoe, 0, -.02, .05); s.scale.set(.95, .6, 1.7); }
      H['thigh' + side] = thigh; H['knee' + side] = knee;
    });
    // spine, torso
    const spine = grp(body, 0, .95, 0); H.spine = spine;
    const shirt = M(o.robe || o.shirt || '#2f7fbf', { roughness: .8 });
    if (o.robe) {
      // djellaba / kaftan: one flowing piece from shoulders to ankles
      const robe = add(body, lathe('robe' + (o.robeShape || 0), [[.0, .07], [.33, .07], [.32, .2], [.27, .6], [.22, .95], [.2, 1.2], [.21, 1.38], [.17, 1.47], [.07, 1.53], [0, 1.53]]), M(o.robe, { roughness: .82, side: THREE.DoubleSide }));
      H.robe = robe;
      if (o.trim) { add(body, geo('rtrim', () => new THREE.TorusGeometry(.33, .012, 6, 28).rotateX(Math.PI / 2)), M(o.trim), 0, .08, 0); const front = add(body, cyl(.012, .012, 1.3, 6), M(o.trim), 0, .78, .23); front.rotation.x = -.06; }
      if (o.hood) { const hood = add(spine, geo('hood', () => new THREE.SphereGeometry(.17, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.25, .7)), M(o.robe, { side: THREE.DoubleSide }), 0, .43, -.15); hood.rotation.x = Math.PI; const tip = add(spine, geo('hoodtip', () => new THREE.ConeGeometry(.06, .2, 10)), M(o.robe), 0, .24, -.2); tip.rotation.x = Math.PI + .25; }
      if (o.belt) add(body, cyl(.225, .225, .06, 20), M(o.belt), 0, .98, 0);
    } else {
      add(spine, lathe('torso', [[0, -.05], [.17, -.05], [.19, .1], [.18, .3], [.2, .42], [.16, .5], [.06, .55], [0, .55]]), shirt);
      if (o.vest) add(spine, lathe('vest', [[.0, .12], [.195, .12], [.19, .3], [.205, .42], [.165, .5], [0, .5]]), M(o.vest, { roughness: .7 }));
      // a girl's dress: a flared skirt from the waist to the knees
      if (o.skirt) H.skirt = add(body, lathe('skirt', [[0, .52], [.27, .52], [.23, .7], [.185, .9], [.16, 1.0], [0, 1.0]], 22), M(o.skirt, { roughness: .85, side: THREE.DoubleSide }));
    }
    if (o.apron) { const a = add(o.robe ? body : spine, geo('apron' + (o.robe ? 'r' : ''), () => new THREE.CylinderGeometry(o.robe ? .245 : .2, o.robe ? .3 : .215, .62, 16, 1, true, -Math.PI * .32, Math.PI * .64)), M(o.apron, { side: THREE.DoubleSide, roughness: .9 }), 0, o.robe ? .72 : .02, o.robe ? .012 : 0); a.castShadow = false; add(o.robe ? body : spine, geo('apstr', () => new THREE.TorusGeometry(.215, .008, 4, 24)), M(o.apron), 0, o.robe ? 1.03 : .32, 0).rotation.x = Math.PI / 2; }
    if (o.backpack) { add(spine, geo('bp', () => new THREE.BoxGeometry(.3, .36, .14)), M(o.backpack), 0, .28, -.2); }
    if (o.camera) { add(spine, geo('cam', () => new THREE.BoxGeometry(.11, .07, .05)), M('#222222', { metalness: .5, roughness: .3 }), .05, .22, .2); }
    // neck & head
    add(spine, cyl(.05, .055, .1, 10), skin, 0, .58, 0);
    const head = grp(spine, 0, .72, 0); H.head = head;
    const skull = add(head, sph(.125, 20, 16), skin); skull.scale.set(.92, 1.08, .98);
    const jaw = add(head, sph(.1, 16, 12), skin, 0, -.055, .02); jaw.scale.set(.9, .75, .95);
    ['L', 'R'].forEach((s, i) => { const k = i ? 1 : -1; const e = add(head, sph(.03, 10, 8), skin, k * .118, -.005, -.005); e.scale.set(.45, 1, .8);
      add(head, sph(.021, 12, 10), M('#ffffff', { roughness: .3 }), k * .045, .015, .1, false);
      add(head, sph(.012, 10, 8), M(o.eyes || '#3b2414', { roughness: .2 }), k * .045, .015, .118, false);
      const lid = add(head, sph(.024, 12, 8), skin, k * .045, .036, .1, false); lid.scale.set(1.05, .2, 1.05); H['lid' + s] = lid;
      const brow = add(head, geo('brow', () => new THREE.BoxGeometry(.05, .009, .012)), M(o.brows || o.hair || '#2b1d14'), k * .047, .058, .108, false); brow.rotation.z = -k * .12; H['brow' + s] = brow; });
    const nose = add(head, sph(.024, 10, 8), skin, 0, -.02, .122); nose.scale.set(.85, 1.1, 1.15);
    const mouth = add(head, sph(.03, 12, 8), M('#6a2a22', { roughness: .5 }), 0, -.068, .1, false); mouth.scale.set(1.1, .18, .5); H.mouth = mouth;
    if (o.cheeks !== false) ['L', 'R'].forEach((s, i) => { const c = add(head, sph(.025, 10, 8), M(o.cheek || '#d98f7a', { transparent: true, opacity: .35 }), (i ? 1 : -1) * .072, -.035, .085, false); c.scale.z = .3; });
    // hair, scarf, hats, beards
    if (o.hair && !o.scarf) { const h = add(head, geo('hair' + (o.hairStyle || ''), () => new THREE.SphereGeometry(.132, 18, 12, 0, Math.PI * 2, 0, Math.PI * (o.hairStyle === 'long' ? .72 : .52))), M(o.hair, { roughness: .9 }), 0, .02, -.012); h.scale.set(.96, 1.1, 1.02);
      if (o.hairStyle === 'bun') add(head, sph(.055, 12, 10), M(o.hair, { roughness: .9 }), 0, .1, -.11);
      if (o.hairStyle === 'long') { const l = add(head, cyl(.1, .12, .22, 14), M(o.hair, { roughness: .9 }), 0, -.08, -.06); l.scale.z = .6; } }
    if (o.hairband && o.hair && !o.scarf) { const hb = add(head, geo('hband', () => new THREE.TorusGeometry(.142, .014, 6, 24, Math.PI)), M(o.hairband, { roughness: .5 }), 0, .03, -.01); hb.rotation.x = -.35; hb.scale.y = 1.08; }
    if (o.scarf) {
      const sc = add(head, geo('scarf', () => new THREE.SphereGeometry(.15, 20, 14, Math.PI * .75, Math.PI * 1.5, 0, Math.PI * .78)), M(o.scarf, { side: THREE.DoubleSide, roughness: .85 }), 0, .008, -.01);
      add(spine, lathe('drape', [[.065, .64], [.09, .6], [.15, .53], [.19, .47], [.0, .46]]), M(o.scarf, { roughness: .85, side: THREE.DoubleSide }));
      const band = add(head, geo('sband', () => new THREE.TorusGeometry(.128, .012, 6, 24, Math.PI)), M(o.scarf2 || o.scarf), 0, .03, .03); band.rotation.set(-.4, 0, 0);
    }
    if (o.fez) { add(head, cyl(.072, .088, .11, 18), M('#a5262b', { roughness: .6 }), 0, .14, -.005); const t = add(head, cyl(.006, .006, .14, 4), M('#1a1a1a'), .05, .17, -.03); t.rotation.z = -.6; }
    if (o.taqiya) { const c = add(head, geo('taq', () => new THREE.SphereGeometry(.132, 18, 10, 0, Math.PI * 2, 0, Math.PI * .32)), M(o.taqiya, { roughness: .8 }), 0, .03, 0); }
    if (o.chef) { add(head, cyl(.12, .11, .16, 18), M('#ffffff'), 0, .17, 0); const t = add(head, sph(.14, 16, 10), M('#ffffff'), 0, .28, 0); t.scale.y = .55; }
    if (o.cap) { add(head, geo('cap', () => new THREE.SphereGeometry(.133, 18, 10, 0, Math.PI * 2, 0, Math.PI * .45)), M(o.cap), 0, .025, 0); const v = add(head, cyl(.1, .1, .012, 18, 1), M(o.cap), 0, .055, .1); v.scale.z = .6; }
    if (o.beard) { const b = add(head, sph(.1, 16, 12), M(o.beard, { roughness: 1 }), 0, -.085, .035); b.scale.set(.95, .85, .9); add(head, geo('mst', () => new THREE.BoxGeometry(.07, .015, .02)), M(o.beard, { roughness: 1 }), 0, -.048, .118, false); mouth.position.z = .128; mouth.position.y = -.072; }
    if (o.moustache && !o.beard) add(head, geo('mst', () => new THREE.BoxGeometry(.07, .015, .02)), M(o.moustache, { roughness: 1 }), 0, -.048, .118, false);
    if (o.glasses) ['L', 'R'].forEach((s, i) => add(head, geo('gl', () => new THREE.TorusGeometry(.027, .004, 6, 16)), M('#1a1a1a'), (i ? 1 : -1) * .045, .015, .125, false));
    // arms
    ['L', 'R'].forEach((side, i) => {
      const k = i ? 1 : -1; const sh = grp(spine, k * .2, .47, 0); sh.rotation.z = k * .08;
      const sleeve = o.robe ? M(o.robe) : (o.shortSleeves ? skin : shirt);
      add(sh, capsule(.05, .22), o.robe ? M(o.robe) : shirt);
      const el = grp(sh, 0, -.31, 0); el.rotation.x = -.15;
      add(el, capsule(.042, .2), o.shortSleeves ? skin : sleeve);
      if (o.robe) { const cuff = add(el, geo('cuff', () => new THREE.CylinderGeometry(.06, .085, .14, 12, 1, true)), M(o.robe, { side: THREE.DoubleSide }), 0, -.2, 0); }
      const hand = grp(el, 0, -.3, 0); const pal = add(hand, sph(.042, 12, 10), skin); pal.scale.set(.8, 1.1, .55); add(hand, sph(.016, 8, 6), skin, k * -.03, .01, .02);
      H['sh' + side] = sh; H['el' + side] = el; H['hand' + side] = hand;
    });
    if (o.stick) { const st = add(H.handR, cyl(.015, .015, 1.25, 6), M('#6b4a2b'), 0, -.25, .05); st.rotation.x = .1; }
    if (o.basket) { const b = grp(H.handL, 0, -.12, 0); add(b, geo('bask', () => new THREE.CylinderGeometry(.16, .12, .16, 14, 1, true)), M('#c08a4e', { side: THREE.DoubleSide }), 0, -.08, 0); const hdl = add(b, geo('bhdl', () => new THREE.TorusGeometry(.13, .01, 6, 16, Math.PI)), M('#9a6a3a'), 0, 0, 0); H.basket = b; }
    if (o.sit) H.sitting = true;

    H.act = (name, dur) => { H.actName = name; H.actT = 0; H.actDur = dur || 1.2; };
    H.lookAt = v => { H.look = v; };
    H.update = function (dt, t) {
      const sp = H.speed; H.phase += dt * (sp > .1 ? sp * 2.4 : 0);
      const w = clamp(sp / 3, 0, 1), ph = H.phase;
      const sw = Math.sin(ph) * .55 * w;
      // legs
      H.thighL.rotation.x = sw; H.thighR.rotation.x = -sw;
      H.kneeL.rotation.x = Math.max(0, Math.sin(ph + Math.PI * .5)) * .9 * w; H.kneeR.rotation.x = Math.max(0, Math.sin(ph - Math.PI * .5)) * .9 * w;
      // arms swing + idle
      const breathe = Math.sin(t * 1.6 + H.seed) * .012;
      H.shL.rotation.x = -sw * .7 + breathe; H.shR.rotation.x = sw * .7 - breathe; H.elL.rotation.x = -.15 - w * .25; H.elR.rotation.x = -.15 - w * .25;
      H.shL.rotation.z = -.08 - breathe; H.shR.rotation.z = .08 + breathe;
      body.position.y = Math.abs(Math.sin(ph)) * .045 * w; H.spine.rotation.y = Math.sin(ph) * .08 * w; H.spine.scale.y = 1 + breathe * .6;
      H.spine.rotation.x = 0; H.spine.position.y = .95; hips.position.y = .95; H.spine.rotation.z = Math.sin(t * .5 + H.seed) * .015 * (1 - w);
      if (H.robe) { H.robe.rotation.x = Math.sin(ph * 2) * .02 * w; H.robe.rotation.z = Math.sin(t * .9 + H.seed) * .008; }
      // sitting
      if (H.sitting) { H.thighL.rotation.x = H.thighR.rotation.x = -1.45; H.kneeL.rotation.x = H.kneeR.rotation.x = 1.45; body.position.y = -.42; }
      // talking: mouth + gestures + nods
      if (H.talking) {
        H.mouth.scale.y = .18 + Math.abs(Math.sin(t * 13 + Math.sin(t * 4))) * .55;
        H.elR.rotation.x = -.6 - Math.sin(t * 2.3 + H.seed) * .35; H.shR.rotation.x = -.35 + Math.sin(t * 1.7) * .15; H.shR.rotation.z = .25;
        H.head.rotation.x = Math.sin(t * 2.6) * .05;
      } else { H.mouth.scale.y = .18; H.head.rotation.x *= .9; }
      // actions
      if (H.actName) {
        H.actT += dt; const k = clamp(H.actT / H.actDur, 0, 1), e = Math.sin(k * Math.PI);
        switch (H.actName) {
          case 'wave': H.shR.rotation.z = 2.6 * Math.min(1, k * 4) * (k < .9 ? 1 : 1 - (k - .9) * 10); H.elR.rotation.z = Math.sin(t * 12) * .4; H.elR.rotation.x = 0; break;
          case 'throw': { const wind = k < .55 ? k / .55 : 1; const rel = k < .55 ? 0 : (k - .55) / .45; H.shR.rotation.x = -2.8 * wind + 3.6 * rel; H.elR.rotation.x = -1.2 * wind + 1.1 * rel; H.spine.rotation.y = -.5 * wind + .9 * rel; break; }
          case 'duck': H.kneeL.rotation.x = H.kneeR.rotation.x = 1.6 * e; H.thighL.rotation.x = H.thighR.rotation.x = -1.1 * e; body.position.y = -.38 * e; H.spine.rotation.x = .5 * e; H.shL.rotation.x = H.shR.rotation.x = -2.4 * e; break;
          case 'cheer': H.shL.rotation.z = -2.7 * e; H.shR.rotation.z = 2.7 * e; body.position.y += Math.abs(Math.sin(k * Math.PI * 4)) * .12; break;
          case 'shrug': H.shL.rotation.z = -.5 * e; H.shR.rotation.z = .5 * e; H.elL.rotation.x = H.elR.rotation.x = -1.4 * e; H.head.rotation.z = .2 * e; break;
          case 'give': H.shR.rotation.x = -1.3 * e; H.elR.rotation.x = -.2; break;
          case 'point': H.shR.rotation.x = -1.5 * e; H.elR.rotation.x = -.05; H.handR.rotation.x = -.3; break;
          case 'facepalm': H.shR.rotation.x = -2.2 * e; H.elR.rotation.x = -2.2 * e; H.head.rotation.x = .25 * e; break;
          case 'yawn': H.shL.rotation.z = -2.9 * e; H.shR.rotation.z = 2.9 * e; H.mouth.scale.y = .2 + .9 * e; H.spine.rotation.x = -.15 * e; break;
          case 'stir': H.shR.rotation.x = -.8; H.elR.rotation.x = -.9 + Math.sin(t * 6) * .25; H.shR.rotation.z = .3 + Math.cos(t * 6) * .15; break;
          case 'pour': H.shR.rotation.x = -2.5 * e; H.elR.rotation.x = -.3 * e; H.shL.rotation.x = -.7 * e; H.elL.rotation.x = -.9 * e; H.spine.rotation.x = -.08 * e; break;
          case 'write': H.shR.rotation.x = -.9 * e; H.elR.rotation.x = -.9 * e + Math.sin(t * 9) * .08; H.head.rotation.x = .3 * e; break;
          case 'read': H.shL.rotation.x = H.shR.rotation.x = -1 * e; H.elL.rotation.x = H.elR.rotation.x = -1 * e; H.head.rotation.x = .25 * e; break;
          case 'ring': H.shR.rotation.z = 2.4 * e; H.elR.rotation.z = Math.sin(t * 16) * .5; break;
          case 'dance': { const e2 = Math.min(1, H.actT * 1.5, (H.actDur - H.actT) * 1.5); H.shL.rotation.z = (-2.3 + Math.sin(t * 3.1) * .5) * e2; H.shR.rotation.z = (2.3 + Math.sin(t * 3.1 + 1) * .5) * e2; H.elL.rotation.z = Math.sin(t * 6) * .6 * e2; H.elR.rotation.z = Math.sin(t * 6 + 2) * .6 * e2;
            H.spine.rotation.y = Math.sin(t * 2.4) * .5 * e2; H.spine.rotation.z = Math.sin(t * 1.6) * .18 * e2; H.head.rotation.z = Math.sin(t * 3.2) * .3 * e2; H.head.rotation.x = (.2 + Math.sin(t * 4.8) * .2) * e2; body.position.y += Math.abs(Math.sin(t * 4.8)) * .06 * e2; break; }
          case 'drum': { const e2 = Math.min(1, H.actT * 2, (H.actDur - H.actT) * 2); const c = Math.abs(Math.sin(t * 9.4)); H.shL.rotation.x = H.shR.rotation.x = -1.1 * e2; H.elL.rotation.x = H.elR.rotation.x = -.6 * e2; H.shL.rotation.z = -(.15 + c * .35) * e2; H.shR.rotation.z = (.15 + c * .35) * e2; H.head.rotation.x = Math.sin(t * 4.7) * .12 * e2; break; }
          case 'pluck': { const e2 = Math.min(1, H.actT * 2, (H.actDur - H.actT) * 2); H.shL.rotation.x = -.9 * e2; H.elL.rotation.x = -1.2 * e2; H.shR.rotation.x = -.5 * e2; H.elR.rotation.x = (-1 + Math.sin(t * 14) * .15) * e2; H.head.rotation.x = (.15 + Math.sin(t * 2.3) * .1) * e2; H.spine.rotation.y = Math.sin(t * 2.3) * .1 * e2; break; }
          case 'scrub': { const e2 = Math.min(1, H.actT * 2, (H.actDur - H.actT) * 2); H.shR.rotation.x = -1.2 * e2; H.elR.rotation.x = (-.4 + Math.sin(t * 10) * .35) * e2; H.shL.rotation.x = -.8 * e2; H.spine.rotation.x = .25 * e2; break; }
          case 'kneel': { const e2 = Math.min(1, H.actT * 2, (H.actDur - H.actT) * 2); H.kneeL.rotation.x = H.kneeR.rotation.x = 1.6 * e2; H.thighL.rotation.x = H.thighR.rotation.x = -1.1 * e2; body.position.y = -.38 * e2; H.shR.rotation.x = -1.3 * e2; break; }
          case 'sandal': H.shR.rotation.x = -2.6 * e; H.elR.rotation.x = -1.3 * e; H.head.rotation.x = -.15 * e; break;
        }
        if (H.actT >= H.actDur) H.actName = null;
      }
      // blinking + looking
      H.blinkT -= dt; const bl = H.blinkT < .12 ? 1 : 0; if (H.blinkT < 0) H.blinkT = 2.5 + Math.random() * 3.5;
      H.lidL.scale.y = H.lidR.scale.y = bl ? 1 : .2; H.lidL.position.y = H.lidR.position.y = bl ? .015 : .036;
      if (H.look) { const wp = new THREE.Vector3(); root.getWorldPosition(wp); let a = Math.atan2(H.look.x - wp.x, H.look.z - wp.z) - root.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); H.head.rotation.y += (clamp(a, -1, 1) - H.head.rotation.y) * Math.min(1, dt * 5); }
      else H.head.rotation.y *= Math.max(0, 1 - dt * 3);
    };
    return H;
  };

  /* ---------------------------------------------------------------- cats */
  P.cat = function (o) {
    const g = grp(null, o.x, 0, o.z); const s = o.size || 1; const root = grp(g); root.scale.setScalar(s);
    const fur = M(o.fur || '#e8a15a', { roughness: .95 }), white = M('#f4efe6', { roughness: .95 }), paw = o.whitePaws ? white : fur;
    const body = add(root, sph(.16, 16, 12), fur, 0, .27, 0); body.scale.set(.85, .8, 1.55);
    if (o.whiteChest) { const c = add(root, sph(.1, 12, 10), white, 0, .27, .16); c.scale.set(.8, .9, .6); }
    if (o.stripes) for (let i = 0; i < 4; i++) { const st = add(root, sph(.05, 10, 8), M(o.stripes, { roughness: 1 }), 0, .38, -.15 + i * .1); st.scale.set(1.7, .35, .5); }
    const neck = grp(root, 0, .36, .2); const head = grp(neck, 0, .06, .05); const C = { g, head, neck, body };
    const hd = add(head, sph(.1, 16, 12), fur); hd.scale.set(1.05, .92, .95);
    const muzzle = add(head, sph(.045, 10, 8), o.whiteFace ? white : fur, 0, -.025, .078); muzzle.scale.set(1.3, .8, .8);
    add(head, sph(.012, 8, 6), M('#d98a8a'), 0, -.005, .118, false);
    [-1, 1].forEach(k => { const ear = add(head, geo('cear', () => new THREE.ConeGeometry(.04, .08, 4)), fur, k * .055, .085, -.005); ear.rotation.z = -k * .25; const inner = add(head, geo('cear2', () => new THREE.ConeGeometry(.024, .05, 4)), M('#e9a6a0'), k * .055, .08, .008, false); inner.rotation.z = -k * .25;
      const eye = add(head, sph(.018, 10, 8), M(o.eyes || '#9ccf3a', { roughness: .2, emissive: o.eyes || '#9ccf3a', emissiveIntensity: .15 }), k * .04, .018, .085, false); eye.scale.z = .5;
      const pupil = add(head, sph(.009, 8, 6), M('#111111'), k * .04, .018, .094, false); pupil.scale.set(.45, 1.3, .5); C['eye' + (k > 0 ? 'R' : 'L')] = eye; });
    for (let k = -1; k <= 1; k += 2) for (let j = 0; j < 2; j++) { const w = add(head, geo('whisk', () => new THREE.CylinderGeometry(.002, .002, .12, 3)), M('#ffffff'), k * .07, -.03 + j * .012, .08, false); w.rotation.z = Math.PI / 2 + k * (j ? .15 : -.1); }
    if (o.collar) { const c = add(neck, geo('collar', () => new THREE.TorusGeometry(.065, .012, 6, 18)), M(o.collar, { roughness: .4 }), 0, .02, .02); c.rotation.x = 1.2; add(neck, sph(.014, 8, 6), M('#e0c060', { metalness: .7, roughness: .3 }), 0, -.03, .08); }
    const legs = []; [[-.07, .17], [.07, .17], [-.07, -.17], [.07, -.17]].forEach((q, i) => { const L = grp(root, q[0], .22, q[1]); add(L, capsule(.028, .14), fur); add(L, sph(.032, 10, 8), paw, 0, -.2, .01); legs.push(L); });
    const tail = []; let par = grp(root, 0, .3, -.24); for (let i = 0; i < 7; i++) { const seg = grp(par, 0, 0, -.04); const c = add(seg, cyl(.026 - i * .0022, .028 - i * .0022, .05, 8), i === 6 && o.tailTip ? white : fur, 0, 0, -.02); c.rotation.x = Math.PI / 2; add(seg, sph(.026 - i * .0022, 8, 6), i === 6 && o.tailTip ? white : fur); tail.push(seg); par = seg; }
    tail[0].rotation.x = .9;
    C.state = 'sit'; C.t = 1 + Math.random() * 4; C.target = null; C.speed = 0; C.ph = Math.random() * 6; C.id = o.id; C.name = o.name; C.follow = null;
    C.update = function (dt, t, ctx) {
      C.t -= dt;
      const pos = g.position;
      if (C.follow) { const f = C.follow(); const d = Math.hypot(f.x - pos.x, f.z - pos.z); if (d > 1.2) { C.state = 'walk'; C.target = { x: f.x, z: f.z }; } else if (C.state === 'walk') { C.state = 'sit'; } }
      else if (C.t <= 0) {
        const r = Math.random();
        if (C.state === 'sleep' && r < .6) { C.t = 4 + Math.random() * 6; }
        else if (r < .45 && ctx.roam && !C.perch) { const p = ctx.roam(o); if (p) { C.target = p; C.state = 'walk'; C.t = 12; } }
        else if (r < .65) { C.state = 'groom'; C.t = 3 + Math.random() * 3; }
        else if (r < .8 && o.sleepy) { C.state = 'sleep'; C.t = 8 + Math.random() * 8; }
        else { C.state = 'sit'; C.t = 2 + Math.random() * 4; }
      }
      let sp = 0;
      if (C.state === 'walk' && C.target) {
        const dx = C.target.x - pos.x, dz = C.target.z - pos.z, d = Math.hypot(dx, dz); const v = C.follow || C.run ? 3.5 : 1;
        if (d < .15) { C.state = 'sit'; C.t = 2 + Math.random() * 3; C.run = false; }
        else { const nx = pos.x + dx / d * v * dt, nz = pos.z + dz / d * v * dt; if (C.run || !ctx.walkable || ctx.walkable(nx, nz)) { pos.x = nx; pos.z = nz; } else { C.state = 'sit'; C.t = 1; } sp = v; const ty = Math.atan2(dx, dz); let a = ty - g.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); g.rotation.y += a * Math.min(1, dt * 6); }
      }
      C.ph += dt * sp * 7;
      legs.forEach((L, i) => L.rotation.x = sp ? Math.sin(C.ph + (i === 0 || i === 3 ? 0 : Math.PI)) * .6 : 0);
      const sit = C.state === 'sit' || C.state === 'groom', sleep = C.state === 'sleep';
      root.position.y = sleep ? -.12 : 0; body.rotation.x = sit ? -.45 : 0; body.position.y = sit ? .24 : sleep ? .2 : .27;
      legs[2].visible = legs[3].visible = !sit && !sleep; legs[0].visible = legs[1].visible = !sleep;
      neck.position.y = sit ? .44 : sleep ? .22 : .36; neck.position.z = sit ? .14 : sleep ? .22 : .2;
      head.rotation.x = C.state === 'groom' ? .5 + Math.sin(t * 7) * .15 : sleep ? .35 : 0;
      tail[0].rotation.x = sleep ? 1.5 : sit ? 1.3 : .6 + Math.sin(t * 2 + C.ph) * .2;
      tail.forEach((s2, i) => { if (i) { s2.rotation.x = sleep ? .25 : -.12 + Math.sin(t * 2.2 + i * .6 + C.ph) * .08; s2.rotation.y = sleep ? .45 : Math.sin(t * 1.6 + i * .5) * (sp ? .15 : .25); } });
      body.scale.y = .8 * (1 + Math.sin(t * (sleep ? 1.2 : 2.5)) * .02);
      if (ctx.player && !sleep) { const d = Math.hypot(ctx.player.x - pos.x, ctx.player.z - pos.z); if (d < 3.5) { let a = Math.atan2(ctx.player.x - pos.x, ctx.player.z - pos.z) - g.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); head.rotation.y += (clamp(a, -1.1, 1.1) - head.rotation.y) * Math.min(1, dt * 4); } else head.rotation.y *= .95; }
      C.eyeL.scale.y = C.eyeR.scale.y = sleep ? .1 : (Math.sin(t * .7 + C.ph) > .97 ? .15 : 1);
    };
    return C;
  };

  /* ---------------------------------------------------------------- mule */
  P.mule = function () {
    const g = grp(null); const coat = M('#7d6a5a', { roughness: .95 }), dark = M('#4a3b30', { roughness: .95 });
    const body = add(g, sph(.45, 18, 12), coat, 0, 1.05, 0); body.scale.set(.75, .72, 1.5);
    const neck = grp(g, 0, 1.2, .55); const n = add(neck, capsule(.14, .35), coat, 0, .3, 0); neck.rotation.x = .7;
    const head = grp(neck, 0, .5, .05); const h = add(head, capsule(.11, .3), coat, 0, 0, 0); h.rotation.x = -1.9; add(head, sph(.1, 12, 10), dark, 0, -.08, .33);
    [-1, 1].forEach(k => { const e = add(head, geo('mear', () => new THREE.ConeGeometry(.045, .3, 8)), coat, k * .07, .12, -.05); e.rotation.z = -k * .3; add(head, sph(.02, 8, 6), M('#111'), k * .085, .02, .18, false); });
    const legs = []; [[-.18, .45], [.18, .45], [-.18, -.45], [.18, -.45]].forEach(q => { const L = grp(g, q[0], .85, q[1]); add(L, capsule(.07, .55), coat); add(L, cyl(.07, .08, .1, 8), dark, 0, -.83, 0); legs.push(L); });
    const tail = add(g, capsule(.03, .45), dark, 0, 1.15, -.68); tail.rotation.x = .35;
    // colourful blanket + panniers full of mint and crates
    const bl = add(g, geo('mblanket', () => new THREE.BoxGeometry(.75, .06, .9)), M('#b8322a'), 0, 1.38, 0); add(g, geo('mbl2', () => new THREE.BoxGeometry(.78, .03, .92)), M('#f2c14e'), 0, 1.41, 0);
    [-1, 1].forEach(k => { const p = add(g, geo('mpan', () => new THREE.CylinderGeometry(.25, .2, .5, 12, 1, true)), M('#a5754b', { side: THREE.DoubleSide }), k * .55, 1.1, 0); for (let i = 0; i < 6; i++) add(g, sph(.08, 8, 6), M('#3f9d45'), k * .55 + (i % 3 - 1) * .1, 1.36, (Math.floor(i / 3) - .5) * .15); });
    const M2 = { g, ph: 0, speed: 0 };
    M2.update = (dt, t) => { M2.ph += dt * M2.speed * 3; legs.forEach((L, i) => L.rotation.x = Math.sin(M2.ph + (i === 0 || i === 3 ? 0 : Math.PI)) * .45 * Math.min(1, M2.speed)); body.position.y = 1.05 + Math.abs(Math.sin(M2.ph)) * .03; head.rotation.x = Math.sin(M2.ph * .5) * .1; tail.rotation.z = Math.sin(t * 2) * .2; void n; void bl; };
    return M2;
  };
})();

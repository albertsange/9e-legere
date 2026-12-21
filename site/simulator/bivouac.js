// 9e Simulator · web3d prototype: the bivouac of the open world of campaign chapter I, built in front of the player
// (owner, 3 December 2026; docs/OPEN_WORLD_IMMERSION.md §2, phase 4).
//
// K at the halt, out of a town (world.js camp()): the company forms the stacks of arms where it stands («Formez les
// faisceaux!»), breaks ranks and makes its camp beside the road: each squad of four (two files) walks to its place and
// raises its tent, row by row (the poles, then the canvas); the men of the fatigue duty (corvée) fetch wood and water,
// the fires are lit behind the tents and the soup is cooked (smoke by day, the glow of the fires at night); the cadre
// raises the officers' tent behind the fires, the right guide stands by it with the colour; the guard stands by the
// stacks and at the corners of the camp. At nightfall the men go into their tents and the night passes (W.hour runs
// to the dawn, the day changes), and the night's rest is shared out among the men (COMPANY.rest in company.js). At
// dawn they come out to the fires; on the order to march (W, 1 or 2) they strike the tents, row by row, fall in on the
// road at the open order of the pas de route, take their arms from the stacks («Aux faisceaux! — Rompez les
// faisceaux!») and march off.
//
// The men walk by the rules of drill.js (DRILL.walkCadre and DRILL.giveWay): they face the way they walk, never step
// sideways or backwards, step round one another, the tents, the stacks and the fires, and never jump. While the camp
// stands it holds the column (the interlude's own placing of the men is overridden after each frame) and the cadre;
// it gives them back at their places in the column. The view only: the web game's rules are not touched.
// The texts are in Catalan; the English is in i18n/en.json.
(() => {
  'use strict';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const TAU = Math.PI * 2;
  const IL = () => window.INTERLUDE, WS = () => window.WORLD && window.WORLD.state(), CO = () => window.COMPANY;
  const T_L = 3.6, T_W = 2.8, T_H = 2.1;                                     // the troop tent (m): long, wide, high
  const PITCH_S = 4.5, STRIKE_S = 2.6, NIGHT_S = 20, EVENING_S = 7;          // seconds of play
  const ROW_GAP = 5.6, TENT_GAP = 5.0, STACK_B = 1.6, TENT_B = 6.5;          // the layout (m from the column's line)
  const MARCH = { march: 1, route: 1, closed: 1, ordinari: 1, accelerat: 1, carrega: 1 };
  const FREE = { company: 1, jour: 1, camp: 1, ask: 1, act: 1, journal: 1 };   // orders the camp lets through (world.js answers them; act: E, the camp's work)

  // ---------- the geometry (built once, with the view's own kit) ----------
  let GEO = null;
  function geo() {
    if (GEO) return GEO;
    const K = window.V3D_KIT, { T3, piece, merge, box, cyl } = K;
    const up = new T3.Vector3(0, 1, 0), d = new T3.Vector3(), q = new T3.Quaternion();
    const rod = (r, hex, a, b, seg = 5) => {
      d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const len = d.length() || 1e-3, g = cyl(r, r, len, seg);
      q.setFromUnitVectors(up, d.normalize()); g.applyQuaternion(q); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); return piece(g, hex);
    };
    const prism = (L, W, H) => {                                              // a ridge tent: the ridge along x
      const a = [-L / 2, 0, -W / 2], b = [L / 2, 0, -W / 2], c = [L / 2, H, 0], e = [-L / 2, H, 0], f = [-L / 2, 0, W / 2], g = [L / 2, 0, W / 2];
      const t = (p, r, s) => [...p, ...r, ...s], G = new T3.BufferGeometry();
      G.setAttribute('position', new T3.Float32BufferAttribute([...t(a, e, c), ...t(a, c, b), ...t(f, g, c), ...t(f, c, e), ...t(a, f, e), ...t(b, c, g)], 3));
      G.computeVertexNormals(); return G;
    };
    const tri = (p0, p1, p2) => { const G = new T3.BufferGeometry(); G.setAttribute('position', new T3.Float32BufferAttribute([...p0, ...p1, ...p2], 3)); G.computeVertexNormals(); return G; };
    const CANVAS = '#ece4cd', CANVAS2 = '#dcd2b8', WOOD2 = '#6b4a2b', IRON = '#3b3b40';
    const stack = [];
    for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + 0.4, bx = Math.cos(a) * 0.42, bz = Math.sin(a) * 0.42;
      stack.push(rod(0.028, WOOD2, [bx, 0, bz], [bx * 0.12, 1.45, bz * 0.12]), rod(0.012, '#c9ccd2', [bx * 0.12, 1.45, bz * 0.12], [-bx * 0.1, 1.85, -bz * 0.1])); }
    const fire = [];
    for (let k = 0; k < 8; k++) { const a = k * TAU / 8; fire.push(piece(new T3.IcosahedronGeometry(0.15, 0), '#8f8a80', Math.cos(a) * 0.55, 0.08, Math.sin(a) * 0.55)); }
    fire.push(rod(0.07, '#5b3b22', [-0.4, 0.1, -0.15], [0.4, 0.18, 0.15]), rod(0.07, '#5b3b22', [-0.3, 0.12, 0.35], [0.3, 0.2, -0.35]), piece(cyl(0.38, 0.42, 0.05, 8), '#3d3530', 0, 0.03, 0));
    const wood = [];
    for (let r = 0; r < 3; r++) for (let k = 0; k < 4 - r; k++) wood.push(rod(0.11, k % 2 ? '#8b6040' : '#7a5232', [-0.7, 0.12 + r * 0.2, -0.33 + k * 0.22 + r * 0.11], [0.7, 0.12 + r * 0.2, -0.33 + k * 0.22 + r * 0.11], 6));
    const pot = new T3.IcosahedronGeometry(0.3, 1); pot.scale(1, 0.8, 1);
    const oRoof = new T3.ConeGeometry(1, 1.5, 4, 1); oRoof.rotateY(Math.PI / 4); oRoof.scale(5.0 / 2 / 0.7071, 1, 3.9 / 2 / 0.7071);
    GEO = {
      K, T3,
      poles: merge([rod(0.035, WOOD2, [T_L / 2 + 0.05, 0, 0], [T_L / 2 + 0.05, T_H + 0.25, 0]), rod(0.035, WOOD2, [-T_L / 2 - 0.05, 0, 0], [-T_L / 2 - 0.05, T_H + 0.25, 0]),
        rod(0.03, WOOD2, [-T_L / 2 - 0.05, T_H + 0.02, 0], [T_L / 2 + 0.05, T_H + 0.02, 0])]),
      canvas: window.V3D_HOUSES && V3D_HOUSES.tentGeo ? V3D_HOUSES.tentGeo(T_L, T_W, T_H, 9101) : merge([piece(prism(T_L, T_W, T_H), CANVAS), piece(box(T_L + 0.12, 0.06, 0.06), CANVAS2, 0, T_H + 0.01, 0),
        piece(tri([T_L / 2 + 0.01, 0, 0.55], [T_L / 2 + 0.01, 0, -0.55], [T_L / 2 + 0.01, 1.45, 0]), '#4a3c2c')]),
      oPoles: merge([rod(0.045, WOOD2, [0, 0, 0], [0, 3.6, 0]), rod(0.035, WOOD2, [-2.4, 0, 0], [-2.4, 1.6, 0]), rod(0.035, WOOD2, [2.4, 0, 0], [2.4, 1.6, 0])]),
      oCanvas: merge([piece(box(4.7, 1.6, 3.6), '#f3ecda', 0, 0.8, 0), piece(oRoof, CANVAS, 0, 1.6 + 0.75, 0), piece(box(4.85, 0.22, 3.75), '#b0392e', 0, 1.52, 0),
        piece(box(0.06, 1.45, 1.1), '#5a4632', 2.36, 0.73, 0)]),
      // (owner, 21 December 2026: «tendes amb el model nou, piquets d'armes amb les armes noves») the troop tent of
      // houses3d.js (V3D_HOUSES.tentGeo: sagging canvas, apse, door flaps, guy lines) and the stack of three Charlevilles of
      // country.js (K.PROPS.armsStack) when they are loaded; the old prism and rods otherwise
      stack: K.PROPS && K.PROPS.armsStack ? merge(K.PROPS.armsStack()) : merge(stack), fire: merge(fire), wood: merge(wood),
      pot: merge([rod(0.035, WOOD2, [0, 0, -0.75], [0, 1.25, -0.75]), rod(0.035, WOOD2, [0, 0, 0.75], [0, 1.25, 0.75]), rod(0.025, IRON, [0, 1.2, -0.8], [0, 1.2, 0.8]),
        rod(0.01, IRON, [0, 1.2, 0], [0, 0.7, 0]), piece(pot, '#2b2b2e', 0, 0.55, 0)]),
      flame: merge([piece(new T3.ConeGeometry(0.28, 0.75, 6), '#ff8a2a', 0, 0.45, 0), piece(new T3.ConeGeometry(0.16, 0.5, 6), '#ffd25a', 0.05, 0.42, 0.04)]),
      flameMat: new T3.MeshBasicMaterial({ vertexColors: true }),
      lights: []
    };
    return GEO;
  }
  function mesh(g, x, y, door, mat) {                                       // a mesh at web point (x, y), its local +x facing web angle door
    const Gm = geo(), m = new Gm.T3.Mesh(g, mat || Gm.K.MAT);
    m.position.set(x, Gm.K.hgt(x, y), y); m.rotation.y = -door; m.castShadow = true; m.receiveShadow = true; m.visible = false;
    window.V3D_VIEW.scene.add(m); B.meshes.push(m); return m;
  }
  function light(i) {                                                       // the fires' glow: at most two lights, made once (a new light recompiles the shaders)
    const Gm = geo(); while (Gm.lights.length <= i && Gm.lights.length < 2) { const L = new Gm.T3.PointLight('#ffa040', 0, 26, 1.5); window.V3D_VIEW.scene.add(L); Gm.lights.push(L); }
    return Gm.lights[i] || null;
  }

  let GLOW_TEX = null;
  function glowDisc(x, y, r) {                                              // an additive disc, orange at the middle, fading out
    const Gm = geo(), T3 = Gm.T3;
    if (!GLOW_TEX) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, 'rgba(255,180,100,1)'); gr.addColorStop(0.3, 'rgba(240,140,70,.45)'); gr.addColorStop(0.7, 'rgba(200,110,50,.12)'); gr.addColorStop(1, 'rgba(180,100,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
      GLOW_TEX = new T3.CanvasTexture(c); GLOW_TEX.colorSpace = T3.SRGBColorSpace; }
    const m = new T3.Mesh(new T3.PlaneGeometry(2 * r, 2 * r), new T3.MeshBasicMaterial({ map: GLOW_TEX, transparent: true, depthWrite: false, blending: T3.AdditiveBlending, opacity: 0 }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, Gm.K.hgt(x, y) + 0.08, y); m.renderOrder = 4; m.visible = false;
    window.V3D_VIEW.scene.add(m); B.meshes.push(m); return m;
  }
  // ---------- the camp ----------
  let B = null;
  const say = (pose, t, ms) => { if (IL()) IL().sayNow(pose, t, ms); };
  const sideScore = (cx, cy, f, s) => {                                     // how much of the ground on that side is taken (houses, water, woods, the map's edge)
    const g = IL().g; if (!g || !g.grid) return 0; let n = 0;
    for (let b = 2; b <= 30; b += 2) for (let a = -11; a <= 11; a += 2) {
      const x = cx + f[0] * a + s[0] * b, y = cy + f[1] * a + s[1] * b, xi = Math.floor(x), yi = Math.floor(y);
      if (xi < 0 || yi < 0 || xi >= g.W || yi >= g.H) { n += 2; continue; }
      if (g.grid[yi * g.W + xi]) n++;
    }
    return n;
  };
  const lp = (o, lx, lz, h) => ({ x: o.x + Math.cos(o.door) * lx - Math.sin(o.door) * lz, y: o.y + Math.sin(o.door) * lx + Math.cos(o.door) * lz, h: h === undefined ? o.door + Math.PI : h });
  const ringSpot = (F, k, n) => { const r = Math.max(1.7, n * 0.8 / TAU), a = F.a0 + k * TAU / n, x = F.x + Math.cos(a) * r, y = F.y + Math.sin(a) * r; return { x, y, h: Math.atan2(F.y - y, F.x - x) }; };

  function start() {
    if (B || !co || !co.members || !co.members.length || !window.V3D_KIT || !window.V3D_VIEW || !window.DRILL || !IL() || !IL().state.col) return false;
    const ST = IL().state, M = co.members, n = M.length, h = ST.hd;
    let cx = 0, cy = 0; for (const m of M) { cx += m.x; cy += m.y; } cx /= n; cy /= n;
    const f = [Math.cos(h), Math.sin(h)], L = [-f[1], f[0]], R = [f[1], -f[0]], s = sideScore(cx, cy, f, L) <= sideScore(cx, cy, f, R) ? L : R;
    const P = (a, b) => ({ x: cx + f[0] * a + s[0] * b, y: cy + f[1] * a + s[1] * b }), along = m => (m.x - cx) * f[0] + (m.y - cy) * f[1];
    const toRoad = Math.atan2(-s[1], -s[0]), away = Math.atan2(s[1], s[0]);
    B = { level, f, s, t: 0, ph: 'arms', phT: 0, musket0: level.musket, meshes: [], after: null, cooked: false, smokeT: 0, guards: [], corvee: [], said: {} };
    B.men = M.map((m, i) => ({ m, i, x: m.x, y: m.y, h: m.h, x0: m.x, y0: m.y, h0: m.h, path: [], wait: 0, job: '', tent: null, slot: 0 }));
    const byM = new Map(B.men.map(q => [q.m, q]));
    // the cadre: each officer and guide, where he stands now
    const CL = (window.V3D_CADRE && V3D_CADRE.state && V3D_CADRE.state.list) || [];
    B.cadre = CL.map(c => ({ c, x: c.x, y: c.y, h: c.h, x0: c.x, y0: c.y, h0: c.h, path: [], wait: 0, role: c.role }));
    // the stacks: one for each two files, a little to the camp's side of them
    const files = ST.files || [], nP = Math.max(1, Math.ceil(files.length / 2));
    B.stacks = [];
    for (let k = 0; k < nP; k++) {
      const fm = [].concat(files[2 * k] || [], files[2 * k + 1] || []).filter(Boolean), a = fm.length ? fm.reduce((t, m) => t + along(m), 0) / fm.length : 0, p = P(a, STACK_B);
      B.stacks.push(Object.assign(p, { mesh: mesh(geo().stack, p.x, p.y, h + k), r: 0.55 }));
    }
    // the tents: one for each two files (a squad of four), three to a row, the doors towards the road
    const nT = nP, rows = Math.ceil(nT / 3);
    B.tents = [];
    for (let k = 0; k < nT; k++) {
      const r = Math.floor(k / 3), j = k % 3, cnt = Math.min(3, nT - r * 3), p = P((j - (cnt - 1) / 2) * TENT_GAP, TENT_B + r * ROW_GAP);
      const T = Object.assign(p, { k, row: r, door: toRoad, kp: 0, men: [], poles: null, canvas: null });
      T.poles = mesh(geo().poles, p.x, p.y, toRoad); T.canvas = mesh(geo().canvas, p.x, p.y, toRoad);
      for (const m of [].concat(files[2 * k] || [], files[2 * k + 1] || [])) { const q = m && byM.get(m); if (q) { q.tent = T; q.slot = T.men.length; T.men.push(q); } }
      B.tents.push(T);
    }
    for (const q of B.men) if (!q.tent) { const T = B.tents[B.tents.length - 1]; q.tent = T; q.slot = T.men.length; T.men.push(q); }
    B.rows = rows;
    // the kitchens behind the tents, one fire for each row; the officers' tent behind them
    const fb = TENT_B + (rows - 1) * ROW_GAP + 5.5;
    B.fires = [];
    for (let r = 0; r < rows; r++) {
      const p = P((r - (rows - 1) / 2) * 8, fb);
      B.fires.push(Object.assign(p, { r, wood: 0, lit: false, k: 0, a0: away + Math.PI / 2, fire: mesh(geo().fire, p.x, p.y, 0), wood_: mesh(geo().wood, p.x + s[0] * 3.1, p.y + s[1] * 3.1, h),
        pot: mesh(geo().pot, p.x, p.y, h), flame: mesh(geo().flame, p.x, p.y, 0, geo().flameMat), corvee: [], cook: null }));
    }
    const op = P(0, fb + 6.5);
    B.off = Object.assign(op, { door: toRoad, kp: 0, poles: mesh(geo().oPoles, op.x, op.y, toRoad), canvas: mesh(geo().oCanvas, op.x, op.y, toRoad) });
    B.wood = [P(-10, fb + 9), P(10, fb + 9)];                              // where the corvée finds wood and water
    // the baggage (visual audit, 3 December 2026): the company's cart with its barrels by the officers' tent, and the
    // cantinière's stall at the end of the kitchens; they stand while the camp stands
    { const G = geo(), PR = G.K.PROPS; if (PR) {
      if (!G.cart) { G.cart = G.K.merge(PR.cart()); G.barrels = G.K.merge(PR.barrels()); G.stall = G.K.merge(PR.stall()); G.crates = G.K.merge(PR.crates()); }
      const c1 = P(-5, fb + 11), c2 = P(-2.2, fb + 12), c3 = P((rows / 2 + 0.9) * 8, fb), c4 = P((rows / 2 + 0.9) * 8 + 1.8, fb + 1.6);
      const cant = !window.WORLD || !WORLD.feat || WORLD.feat('cantiniere');   // the cantinière's stall once she is awake (world.js, piece C)
      for (const [g, q, hh] of [[G.cart, c1, toRoad + 0.5], [G.barrels, c2, toRoad], [G.stall, c3, away], [G.crates, c4, away + 0.4]]) if (cant || g !== G.stall) mesh(g, q.x, q.y, hh).visible = true; } }
    // the guard: by the stacks, at both ends of the line, and at the far corners of the camp
    const as = B.stacks.map(p => (p.x - cx) * f[0] + (p.y - cy) * f[1]), a0 = Math.min(...as) - 2.6, a1 = Math.max(...as) + 2.6, hb = Math.atan2(-f[1], -f[0]);
    B.posts = [Object.assign(P(a0, STACK_B), { h: hb }), Object.assign(P(a1, STACK_B), { h }), Object.assign(P(-13, fb + 7), { h: away }), Object.assign(P(13, fb + 7), { h: away })];
    // the men on duty: the sergeant's own choice (the company screen no longer sets guard or fatigue duty, owner 14 December 2026)
    { const T = B.tents[B.tents.length - 1]; B.guards = T.men.slice(-2); }
    B.corvee = B.tents.slice(0, 3).map(T => T.men.find(q => !B.guards.includes(q))).filter(Boolean);
    B.corvee = B.corvee.filter(q => !B.guards.includes(q));
    B.obst = [];
    for (const p of B.stacks) B.obst.push({ x: p.x, y: p.y, own: null });
    for (const F of B.fires) B.obst.push({ x: F.x, y: F.y, own: null }, { x: F.x + s[0] * 3.1 + f[0] * 0.5, y: F.y + s[1] * 3.1 + f[1] * 0.5, own: null }, { x: F.x + s[0] * 3.1 - f[0] * 0.5, y: F.y + s[1] * 3.1 - f[1] * 0.5, own: null });
    // (owner, 16 December 2026: bushes and trees drawn through the tents' canvas, «arbres i arbustos flotant») the camp's
    // ground is cleared of the scenery's vegetation while it stands (web3d.js KIT.clear): every tent, fire, stack, cart
    // and the officers' tent, with their reach
    if (window.V3D_KIT.clear) { const seen = new Set(), C = [];
      for (const m of B.meshes) { const k = Math.round(m.position.x * 2) + ',' + Math.round(m.position.z * 2); if (seen.has(k)) continue; seen.add(k); C.push([m.position.x, m.position.z, 3.4]); }   // (3.4 m: the new tent's guy lines and pegs)
      V3D_KIT.clear.add('bivouac', C); }
    say('biberon_assenyala', 'El capità ha manat formar pavellons. Acampem aquí, al costat del camí.', 4500);
    return true;
  }
  // the tents as obstacles to the men walking (only those that stand); a man's own tent is not one when he goes into it
  function tentObst(T, list) {
    if (T.kp < 0.3) return;
    for (const lx of [-1.5, -0.5, 0.5, 1.5]) for (const lz of [-0.9, 0, 0.9]) list.push(Object.assign(lp(T, lx, lz), { own: T }));
  }
  function offObst(list) { if (B.off.kp < 0.3) return; for (const lx of [-2, -1, 0, 1, 2]) for (const lz of [-1.4, 0, 1.4]) list.push(Object.assign(lp(B.off, lx, lz), { own: B.off })); }

  // ---------- the walking ----------
  function go(q, pts, wait = 0) { q.path = pts.slice(); q.wait = wait; q.stuck = 0; q.hold = 0; q.pr = null; }
  const there = q => !q.path.length && q.wait <= 0;
  function walk(q, dt, everyone, obst, home) {
    if (q.wait > 0 && !q.path.length) { q.wait -= dt; return; }
    const p = q.path[0];
    if (!p) return;
    const others = everyone.filter(o => o !== q), avoid = (q.stuck || 0) > 5 || (q.hold || 0) > 5 ? others : others.concat(obst.filter(o => !(o.own && o.own === home)));
    const x0 = q.x, y0 = q.y, near = (x, y) => others.reduce((d, o) => Math.min(d, Math.hypot(o.x - x, o.y - y)), 9), d0 = near(x0, y0);
    DRILL.walkCadre(q, p, p.h === undefined ? q.h : p.h, [], 0, DRILL.RULES.cadreWalk, dt, avoid);
    DRILL.giveWay(q, others, dt);
    const d1 = near(q.x, q.y); if (d1 < 0.3 && d1 < d0) { q.x = x0; q.y = y0; q.hold = (q.hold || 0) + dt; }       // never closer to a man than the drill allows: he waits a moment
    const dn = Math.hypot(p.x - q.x, p.y - q.y);
    if ((q.hold || 0) > 2 && dn < 0.7) { q.path.shift(); q.hold = 0; q.pr = null; return; }   // his place is taken: he stands by it
    // no nearer for a while (a man in his way, and the two of them turning to and fro): he steps round by the freer side
    if (!q.pr || dn < q.pr.d - 0.05) q.pr = { d: dn, t: 0 }; else q.pr.t += dt;
    if (q.pr.t > 1.5 && dn > 0.7) {
      const ux = (p.x - q.x) / dn, uy = (p.y - q.y) / dn, sides = [[-uy, ux], [uy, -ux]];
      const crowd = v => others.reduce((t, o) => t + Math.max(0, 1.2 - Math.hypot(o.x - q.x - v[0] * 0.9, o.y - q.y - v[1] * 0.9)), 0);
      const v = crowd(sides[0]) <= crowd(sides[1]) ? sides[0] : sides[1];
      q.path.unshift({ x: q.x + v[0] * 0.9 + ux * 0.3, y: q.y + v[1] * 0.9 + uy * 0.3 }); q.pr = null; q.hold = 0;
      return;
    }
    if (Math.hypot(p.x - q.x, p.y - q.y) < 0.16 && (q.path.length > 1 || Math.abs(wrapA((p.h === undefined ? q.h : p.h) - q.h)) < 0.05 || p.h === undefined)) q.path.shift();
  }
  const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));

  // ---------- the phases ----------
  function phase(ph) { B.ph = ph; B.phT = 0; }
  function corner(T, q) {                                                   // where a man of the squad stands to raise (or strike) its tent
    const c = [[1, 1], [-1, 1], [1, -1], [-1, -1], [0, 1], [0, -1]][q.slot % 6];
    const p = lp(T, c[0] * (T_L / 2 + 0.55), c[1] * (T_W / 2 + 0.45)); p.h = Math.atan2(T.y - p.y, T.x - p.x); return p;
  }
  const door = (T, side, k = 0) => lp(T, T_L / 2 + 0.9 + k * 0.7, side * 0.55);
  const inside = (T, q) => { const n = Math.max(1, T.men.length), w = Math.min(0.8, (T_L - 0.8) / n); return lp(T, (q.slot - (n - 1) / 2) * w, 0, T.door); };
  const fireOf = q => B.fires[Math.min(B.fires.length - 1, q.tent ? q.tent.row : 0)];
  function ringAll() {                                                      // every man not on guard to the fire of his row, in a ring
    for (const F of B.fires) {
      const qs = B.men.filter(q => fireOf(q) === F && !B.guards.includes(q));
      qs.forEach((q, k) => { const r = ringSpot(F, k, qs.length); q.ring = r; });
    }
  }
  function breakRanks() {
    say('biberon', 'Rompem files. Cada esquadra planta la seva tenda, la corvea va per llenya i aigua, i la guàrdia als seus llocs.', 6500);
    B.guards.forEach((q, k) => { q.job = 'guard'; go(q, [B.posts[k % B.posts.length]]); });
    B.corvee.forEach((q, k) => { q.job = 'corvee'; q.fire = fireOf(q); q.fire.corvee.push(q); const w = B.wood[k % 2], j = k >> 1; go(q, [{ x: w.x + B.f[0] * j * 1.3, y: w.y + B.f[1] * j * 1.3 }], 0); q.leg = 0; });
    for (const q of B.men) if (!q.job) { q.job = 'tent'; go(q, [corner(q.tent, q)]); }
    const sp = [lp(B.off, 3.2, 1.2, B.off.door + Math.PI), lp(B.off, 3.2, -1.2, B.off.door + Math.PI), lp(B.off, 3.6, 2.4, B.off.door), lp(B.off, 3.6, -2.4, B.off.door)];
    const order = { cp: 0, t: 1, gd: 2, gi: 3 };
    B.cadre.forEach((c, k) => { go(c, [sp[(order[c.role] ?? k) % 4]]); });
  }
  function step(dt) {
    B.t += dt; B.phT += dt;
    const W = WS(), all = B.men.concat(B.cadre), obst = B.obst.slice();
    for (const T of B.tents) tentObst(T, obst); offObst(obst);
    // the men and the cadre walk
    for (const q of B.men) walk(q, dt, all, obst, B.ph === 'night' || B.ph === 'dawn' ? q.tent : null);
    for (const c of B.cadre) walk(c, dt, all, obst, B.ph === 'night' || B.ph === 'dawn' ? B.off : null);
    const ph = B.ph, t = B.phT;
    if (ph === 'arms') {
      if (t >= 1.3 && level.musket !== false) { for (const p of B.stacks) p.mesh.visible = true; level.musket = false; for (const q of B.guards) q.m.armed = true; if (window.SFX && SFX.stomp) SFX.stomp(); }
      if (t >= 2.8) { phase('build'); breakRanks(); }
    } else if (ph === 'build') {
      // the corvée: to the wood or the water, a while there, then to the fire of its row with what it found
      for (const q of B.corvee) if (there(q)) {
        if (q.leg === 0) { q.leg = 1; go(q, [], 4); }
        else if (q.leg === 1) { q.leg = 2; const F = q.fire; go(q, [ringSpot(F, F.corvee.indexOf(q), F.corvee.length + 2)]); }
        else if (q.leg === 2) { q.leg = 3; q.fire.wood++; q.fire.wood_.visible = true; }
      }
      // the tents, row by row: a row is raised once the one before it stands and its squads are at their places
      for (const T of B.tents) {
        const prev = B.tents.filter(o => o.row === T.row - 1), ready = !prev.length || prev.every(o => o.kp >= 1);
        const crew = T.men.filter(q => q.job === 'tent');
        if (T.kp < 1 && ready && (crew.every(there) || t > 25)) {
          T.kp = Math.min(1, T.kp + dt / PITCH_S);
          if (T.kp >= 1) { crew.forEach((q, k) => { q.job = 'idle'; const p = door(T, k % 2 ? -1 : 1, k >> 1); p.h = T.door + (k % 2 ? Math.PI / 2 : -Math.PI / 2); go(q, [p]); });
            if (B.tents.filter(o => o.row === T.row).every(o => o.kp >= 1)) say('biberon_somriu', T.row ? 'I la segona, també.' : 'La primera fila de tendes ja és dreta.', 3000); }
        }
      }
      // the officers' tent, raised by the cadre once the first row stands
      const r0 = B.tents.filter(o => o.row === 0).every(o => o.kp >= 1);
      if (B.off.kp < 1 && r0 && (B.cadre.every(there) || t > 30)) B.off.kp = Math.min(1, B.off.kp + dt / PITCH_S);
      // the fires: lit when the wood comes (or, with no corvée for that fire, once the tents stand); the cook sees to the pot
      const tentsUp = B.tents.every(o => o.kp >= 1);
      for (const F of B.fires) {
        if (!F.lit && (F.wood > 0 || (!F.corvee.length && tentsUp))) {
          F.lit = true; F.flame.visible = true; F.fire.visible = true; F.wood_.visible = true; B.cooked = true;
          if (!B.said.fire) { B.said.fire = true; say('biberon_somriu', 'Els focs ja cremen i la sopa és a l\'olla.', 4000); }
        }
        if (!F.cook) { const T = B.tents.find(o => o.row === F.r && o.kp >= 1); const q = T && T.men.find(m => m.job === 'idle'); if (q) { F.cook = q; q.job = 'cook'; go(q, [ringSpot(F, F.corvee.length + 1, F.corvee.length + 2)]); } }
        if (F.cook && there(F.cook) && F.lit) F.pot.visible = true;
      }
      if (tentsUp && B.off.kp >= 1 && B.fires.every(F => F.lit) && B.corvee.every(q => q.leg >= 3)) {
        phase('evening'); ringAll(); for (const q of B.men) if (!B.guards.includes(q)) go(q, [q.ring]);
        say('biberon_somriu', 'El camp és fet. Sopem vora el foc i a dormir. La guàrdia vigila les armes.', 6500);
      }
    } else if (ph === 'evening') {
      if (t >= EVENING_S && (B.men.filter(q => !B.guards.includes(q)).every(there) || t > 30)) {
        phase('night');
        const hr = ((W.hour % 24) + 24) % 24; B.left = hr < 6 ? 6 - hr : 30 - hr; B.rate = B.left / NIGHT_S;
        for (const q of B.men) if (!B.guards.includes(q)) go(q, [door(q.tent, q.slot % 2 ? -1 : 1), inside(q.tent, q)]);
        for (const c of B.cadre) { if (c.role === 'gd') continue; const k = B.cadre.indexOf(c); go(c, [lp(B.off, 3.4, 0), lp(B.off, -1.4 + k * 0.9, 0, B.off.door)]); }
        say('biberon', 'Bona nit, chasseur. Fins demà.', 5000);
      }
    } else if (ph === 'night') {
      if (!B.asleep) { if (B.men.every(there) && B.cadre.every(there) || t > 15) B.asleep = true; else { view(dt); return; } }   // the night passes once the men are in the tents
      const add = Math.min(B.left, B.rate * dt); W.hour += add; B.left -= add;
      if (W.hour >= 24) { W.hour -= 24; W.day++; }
      for (const F of B.fires) F.k = 1 - (NIGHT_S - B.left / Math.max(B.rate, 1e-6)) / NIGHT_S * 0.6;
      if (B.left <= 1e-6) {
        dawnRest(); phase('dawn');
        ringAll();
        for (const q of B.men) if (!B.guards.includes(q)) go(q, [door(q.tent, q.slot % 2 ? -1 : 1), q.ring]);
        const sp = [lp(B.off, 3.2, 1.2, B.off.door + Math.PI), lp(B.off, 3.2, -1.2, B.off.door + Math.PI), lp(B.off, 3.6, 2.4, B.off.door), lp(B.off, 3.6, -2.4, B.off.door)], order = { cp: 0, t: 1, gd: 2, gi: 3 };
        B.cadre.forEach((c, k) => { if (c.role !== 'gd') go(c, [lp(B.off, 3.4, 0), sp[(order[c.role] ?? k) % 4]]); });
        const S = W.stats;
        say('biberon_somriu', S.pa > 0 ? 'Bon dia, chasseur. Els homes han descansat. Quan vulguem, aixequem el camp i marxem.' : 'Bon dia, chasseur. No hi ha pa per esmorzar. Quan vulguem, aixequem el camp i marxem.', 8000);
      }
    } else if (ph === 'dawn') {
      if (B.men.every(there) || t > 30) phase('up');
    } else if (ph === 'strike') {
      for (let r = B.rows - 1; r >= 0; r--) {
        const row = B.tents.filter(o => o.row === r), later = B.tents.filter(o => o.row > r);
        for (const T of row) {
          const crew = T.men.filter(q => q.job === 'strike');
          if (T.kp > 0 && later.every(o => o.kp <= 0) && (crew.every(there) || t > 25)) {
            T.kp = Math.max(0, T.kp - dt / STRIKE_S);
            if (T.kp <= 0) for (const q of crew) { q.job = 'fall'; go(q, [{ x: q.x0, y: q.y0, h: q.h0 }]); }
          }
        }
      }
      if (B.off.kp > 0 && (B.cadre.every(there) || t > 20)) B.off.kp = Math.max(0, B.off.kp - dt / STRIKE_S);
      if (B.off.kp <= 0) for (const c of B.cadre) if (!c.back) { c.back = true; go(c, [{ x: c.x0, y: c.y0, h: c.h0 }]); }
      if (B.tents.every(o => o.kp <= 0) && B.off.kp <= 0 && B.men.every(there) && B.cadre.every(there)) {
        phase('fallin'); say('biberon_assenyala', 'Armes recollides. La companyia ja és formada.', 4000);
      }
    } else if (ph === 'fallin') {
      if (t >= 1.2 && level.musket === false) { level.musket = B.musket0; for (const q of B.men) delete q.m.armed; for (const p of B.stacks) p.mesh.visible = false; if (window.SFX && SFX.stomp) SFX.stomp(); }
      if (t >= 2.4) { finish(); return; }
    }
    view(dt);
  }
  function dawnRest() {
    const W = WS(), S = W.stats, C = CO();
    if (C) { const Wm = C.men(); C.rest({ cooked: B.cooked, guards: B.guards.map(q => Wm[q.i]).filter(Boolean), corvee: B.corvee.map(q => Wm[q.i]).filter(Boolean) }); }
    else { S.fat = 15; S.mor = clamp(S.mor + 2, 0, 100); }
    if (S.pa > 0) S.pa--; else S.mor = clamp(S.mor - 6, 0, 100);
    window.WORLD.save();
  }
  function strike(k) {
    if (B.ph === 'night') { say('biberon', 'Els homes dormen, chasseur. Marxarem a l\'alba.', 3500); return; }
    if (B.ph === 'strike' || B.ph === 'fallin') { B.after = k; return; }
    B.after = k;
    fallInPlaces();
    say('biberon_assenyala', B.tents.some(o => o.kp > 0) ? 'Toca desmuntar les tendes. Aixequem el camp.' : 'Toca formar. Aixequem el camp.', 4000);
    for (const F of B.fires) {                                               // the fires are put out: a last puff of smoke
      if (F.lit && typeof FX !== 'undefined') for (let j = 0; j < 6; j++) FX.push({ k: 'smoke', x: F.x + (Math.random() - 0.5) * 0.6, y: F.y + (Math.random() - 0.5) * 0.6, vx: 0, vy: 0, r0: 0.3, t: -j * 0.15, life: 3.5 });
      F.lit = false; F.flame.visible = false; F.pot.visible = false;
    }
    for (const q of B.men) {
      if (q.tent && q.tent.kp > 0) { q.job = 'strike'; go(q, Math.hypot(q.x - q.tent.x, q.y - q.tent.y) < 2 ? [door(q.tent, q.slot % 2 ? -1 : 1), corner(q.tent, q)] : [corner(q.tent, q)]); }
      else { q.job = 'fall'; go(q, [{ x: q.x0, y: q.y0, h: q.h0 }]); }
    }
    for (const c of B.cadre) { c.back = false; if (B.off.kp <= 0) { c.back = true; go(c, [{ x: c.x0, y: c.y0, h: c.h0 }]); } else go(c, [lp(B.off, 3.2, (B.cadre.indexOf(c) - 1.5) * 1.1, B.off.door + Math.PI)]); }
    phase('strike');
  }
  // The places the men fall in at: the column at the open order of the pas de route (EdP 62), its head where it
  // stood; the trail is lengthened behind the tail if the column needs more road. The interlude's own placing gives
  // the places (INTERLUDE.placeOpen), so the column marches off from them without a step out of place.
  function fallInPlaces() {
    const ST = IL().state, c = ST.col, T = ST.trail, R = DRILL.RULES.road, n = c.s.length;
    const c0 = T.cum[0], need = (n - 1) * R.openGap + 4, L = Math.max(0, need - (c.s[0] - c0));
    if (L > 0) { const a = T.pts[0], b = T.pts[Math.min(T.pts.length - 1, 3)], dl = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; T.pts.unshift([a[0] + (a[0] - b[0]) / dl * L, a[1] + (a[1] - b[1]) / dl * L]); }
    const shift = L - c0;
    T.cum = [0]; for (let i = 1; i < T.pts.length; i++) T.cum.push(T.cum[i - 1] + Math.hypot(T.pts[i][0] - T.pts[i - 1][0], T.pts[i][1] - T.pts[i - 1][1]));
    T.len = T.cum[T.cum.length - 1];
    c.gap = R.openGap; c.wide = R.openWide;
    for (let i = 0; i < n; i++) c.s[i] = (i ? c.s[0] : c.s[0] + shift) - i * R.openGap;
    IL().placeOpen(c);
    for (const q of B.men) { q.x0 = q.m.x; q.y0 = q.m.y; q.h0 = q.m.h; q.m.x = q.x; q.m.y = q.y; q.m.h = q.h; }
  }
  // the camp's look, every frame: the tents rising or coming down, the fires, their smoke and glow
  function view(dt) {
    const nk = level.nightK || 0;
    const tent = (T) => { const k = T.kp, p = clamp(k / 0.35, 0, 1), c = clamp((k - 0.35) / 0.65, 0, 1);
      T.poles.visible = k > 0; T.poles.scale.set(1, Math.max(0.02, p), 1);
      T.canvas.visible = c > 0; T.canvas.scale.set(1, Math.max(0.03, c), 0.6 + 0.4 * c); };
    for (const T of B.tents) tent(T); tent(B.off);
    B.smokeT -= dt;
    B.fires.forEach((F, i) => {
      if (F.lit) { F.fire.visible = true; const fl = (F.k || 1) * (0.88 + 0.14 * Math.sin(B.t * 11 + i) + 0.06 * Math.sin(B.t * 27 + i * 2)); F.flame.scale.set(fl, fl * (1 + 0.1 * Math.sin(B.t * 17 + i)), fl); }
      if (!F.glow) F.glow = glowDisc(F.x, F.y, 6 + 2 * (F.k || 1));       // a warm pool of light on the ground round each fire (visual audit, 3 December 2026)
      F.glow.visible = !!F.lit; F.glow.material.opacity = F.lit ? (0.03 + 0.3 * nk) * (0.9 + 0.1 * Math.sin(B.t * 9 + i * 3)) : 0;
      const L = light(i); if (L) { L.position.set(F.x, geo().K.hgt(F.x, F.y) + 1.1, F.y); L.intensity = F.lit ? (3 + 22 * nk) * (F.k || 1) * (0.9 + 0.1 * Math.sin(B.t * 13 + i)) : 0; }
      if (F.lit && B.smokeT <= 0 && typeof FX !== 'undefined') FX.push({ k: 'smoke', x: F.x + (Math.random() - 0.5) * 0.3, y: F.y + (Math.random() - 0.5) * 0.3, vx: 0, vy: 0, r0: 0.05, t: 0, life: 1.8 + Math.random() * 0.6 });
    });
    if (B.smokeT <= 0) B.smokeT = 1.1;
  }
  // the camp is gone: the column takes its men back where they stood, the cadre too
  function cleanup() {
    if (!B) return;
    for (const m of B.meshes) { m.visible = false; if (m.parent) m.parent.remove(m); }
    if (window.V3D_KIT && V3D_KIT.clear) V3D_KIT.clear.remove('bivouac');      // the vegetation comes back with the camp struck
    if (GEO) for (const L of GEO.lights) L.intensity = 0;
    if (level === B.level && level.musket === false) level.musket = B.musket0; for (const q of B.men) delete q.m.armed;
    B = null;
  }
  function finish() {
    const after = B.after;
    for (const q of B.men) { q.m.x = q.x0; q.m.y = q.y0; q.m.h = q.h0; }
    for (const c of B.cadre) { c.c.x = c.x0; c.c.y = c.y0; c.c.h = c.h0; }
    cleanup();
    if (window.WORLD) window.WORLD.save();
    if (after && IL()) IL().order(after);                                     // the order that struck the camp: the column marches
  }
  // after every frame of the company (the interlude places the column, cadre.js the cadre): the camp puts them where they are
  const _uc = updateCo;
  updateCo = function (dt) {
    const t0 = B && IL() ? IL().state.t : 0, r = _uc.apply(this, arguments);
    if (B) {
      if (level !== B.level || screen !== 'game') cleanup();
      else if (IL().state.t !== t0) {
        step(dt);
        if (B) {
          for (const q of B.men) { q.m.x = q.x; q.m.y = q.y; q.m.h = q.h; }
          for (const c of B.cadre) { c.c.x = c.x; c.c.y = c.y; c.c.h = c.h; }
        }
      }
    }
    return r;
  };
  const _sl = startLevel;
  startLevel = function () { cleanup(); return _sl.apply(this, arguments); };

  // the orders while the camp stands (world.js asks first): the march strikes it; the rest waits
  function order(k) {
    if (!B) return false;
    if (MARCH[k]) { strike(k); return true; }
    if (FREE[k]) return false;
    if (B.ph === 'night') say('biberon', 'Els homes dormen, chasseur. Marxarem a l\'alba.', 3500);
    else { say('biberon', 'Som acampats, chasseur.', 3500); const h = '<b>E</b>: feines del camp · <b>W</b>: aixecar el camp i marxar.'; if (window.WORLD && WORLD.toast) WORLD.toast(typeof i18nTr === 'function' ? i18nTr(h) : h, 3500); }
    return true;
  }

  window.BIVOUAC = { start, order, active: () => !!B, get state() { return B; }, strike: k => B && strike(k || 'march') };
})();

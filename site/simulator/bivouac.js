// 9e Simulator · web3d prototype: the bivouac of the open world of campaign chapter I, built in front of the player
// (owner, 3 December 2026; docs/OPEN_WORLD_IMMERSION.md §2, phase 4).
//
// K at the halt, out of a town (world.js camp()): the company piles its arms where it stands («Formez les faisceaux!»),
// breaks ranks and makes its camp quickly, on the ground that suits it (owner, 27 December 2026): beside the road; in a
// wood, where the men first fell the trees in the way (the stumps stay while the camp stands); or, from a narrow or a
// taken place (a street, a rampart, a bridge), on the nearest level ground, or not at all if there is none. The squads'
// tents and the officers' tent, the fires with the kitchen, and the workshops (sewing, shoemaking, armoury, infirmary),
// the drill ground and the cart each have a place of their own. The camp then works (camp.js) until the order to sleep
// (K): the night passes (W.hour runs to the dawn, the day changes) and its rest is shared out among the men
// (COMPANY.rest in company.js). On the order to march (W) they strike the tents, fall in on the road at the open order
// of the pas de route, take their arms («Aux faisceaux! — Rompez les faisceaux!») and march off.
//
// While the camp works (owner, 27 December 2026: «el jugador ho pot veure mentre ho fan») camp.js gives each man a task and a
// place (q.task, q.act, q.seat); he walks there, sits or kneels down (q.down: 0 standing … 1 down), and works until he is
// sent elsewhere. The free men sit round the fires; a fatigue party leaves by B.exit, out of sight (q.out), and comes back.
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
  const PITCH_S = 4, STRIKE_S = 2.6, NIGHT_S = 20;                          // seconds of the camp's own time
  const FAST = { arms: 1.6, fell: 2.4, build: 2.6, strike: 3 };             // (owner, 27 December 2026: «ha de ser una animació ràpida») the camp's time runs faster while it is made and struck
  const ROW_GAP = 5.4, TENT_GAP = 5.0;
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
    const pot = new T3.LatheGeometry([[0, 0.31], [0.16, 0.33], [0.26, 0.42], [0.3, 0.54], [0.27, 0.67], [0.245, 0.715], [0.275, 0.735], [0.27, 0.75], [0.225, 0.72], [0.235, 0.66]].map(p => new T3.Vector2(p[0], p[1])), 12);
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
      stool: merge([piece(cyl(0.19, 0.21, 0.4, 9), '#6d5138', 0, 0.2, 0), piece(cyl(0.18, 0.18, 0.02, 9), '#cdae7f', 0, 0.408, 0)]),
      stump: merge([piece(cyl(0.34, 0.46, 0.5, 10), '#6d5138', 0, 0.2, 0), piece(cyl(0.32, 0.32, 0.03, 10), '#cdae7f', 0, 0.455, 0), piece(cyl(0.17, 0.17, 0.034, 9), '#b08b5c', 0, 0.457, 0)]),
      stack: K.PROPS && K.PROPS.armsStack ? merge(K.PROPS.armsStack()) : merge(stack), fire: merge(fire), wood: merge(wood),
      pot: merge([rod(0.035, WOOD2, [0, 0, -0.75], [0, 1.25, -0.75]), rod(0.035, WOOD2, [0, 0, 0.75], [0, 1.25, 0.75]), rod(0.025, IRON, [0, 1.2, -0.8], [0, 1.2, 0.8]),
        rod(0.01, IRON, [0, 1.2, 0], [0, 0.98, 0]), ...[-1, 1].map(k => rod(0.009, IRON, [0, 0.98, 0], [0, 0.73, k * 0.26])), piece(pot, '#2b2b2e', 0, 0, 0),
        piece(cyl(0.235, 0.235, 0.012, 12), '#a8793c', 0, 0.67, 0), ...[[0.08, 0.05, '#c9a04e'], [-0.1, 0.02, '#6f8a3c'], [0.02, -0.12, '#d8b98a'], [-0.03, 0.12, '#7f9a48'], [0.13, -0.06, '#c9a04e']].map(([x, z, c]) => piece(cyl(0.032, 0.026, 0.02, 6), c, x, 0.678, z))]),   // open, with the soup in it (27 December 2026)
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
  // (owner, 27 December 2026: «organitzar-lo bé amb les coses que s'hi poden fer… comprovar què passa si està a una
  // muralla o a un poble o enmig d'un camí») The plan of the camp, from its front to the rear, a along and b deep (m): the
  // stacks of arms with the drum at their left and the drill ground before them; the square with the kitchens' fires in
  // the middle and the workshops on both sides; the tents in rows; the cantinière and the cart at the ends; the officers' tent.
  // Each thing: { k, a, b, r (the ground it takes), opt (it may be left out) }.
  const FRONT = 1.6, SQ_B = 8.5, TENT_B = 15.8;
  function layout(nT, stacks) {
    const per = nT <= 6 ? 3 : 4, rows = Math.ceil(nT / per), F = Math.min(3, rows), A = F * 3.5 + 5, E = Math.max(A, (per - 1) / 2 * TENT_GAP + 5), L = [];
    const put = (k, a, b, r, opt) => { const o = { k, a, b, r, opt }; L.push(o); return o; };
    for (let k = 0; k < stacks; k++) put('stack', (k - (stacks - 1) / 2) * 2.1, FRONT, 0.7);
    put('ins', -(stacks - 1) / 2 * 2.1 - 2.4, FRONT, 0.5);
    for (let r = 0; r < F; r++) { put('fire', (r - (F - 1) / 2) * 7, SQ_B, 2.1); put('wood', (r - (F - 1) / 2) * 7, SQ_B + 3.2, 0.8); }
    put('cus', -A, SQ_B - 2.6, 1.3); put('sab', -A, SQ_B + 2.6, 1.3); put('arm', A, SQ_B - 2.6, 1.3); put('cur', A, SQ_B + 2.6, 1.3);
    for (let k = 0; k < nT; k++) { const r = Math.floor(k / per), n = Math.min(per, nT - r * per); Object.assign(put('tent', (k % per - (n - 1) / 2) * TENT_GAP, TENT_B + r * ROW_GAP, 2.3), { row: r }); }
    put('stall', E + 0.6, TENT_B, 1.6, true); put('crates', E + 0.4, TENT_B + 2.6, 0.8, true); put('cart', -E - 0.6, TENT_B + 0.4, 1.9, true); put('barrels', -E - 0.2, TENT_B + 3.4, 0.8, true);
    const ob = TENT_B + rows * ROW_GAP + 0.9; put('off', 0, ob, 3.2);
    return { L, rows, F, A, E, depth: ob + 3 };
  }
  // The ground round the column, a metre a cell: 0 free, 1 wood (its trees are felled), 2 a road, 3 what nobody camps on (water,
  // houses, walls, a fortress' works, hedges, beasts, people, ground another scene has taken), with the distance to the nearest 2 or 3.
  const RAD = 78;
  function ground(cx, cy) {
    const g = IL().g, N = RAD * 2, ox = Math.floor(cx) - RAD, oy = Math.floor(cy) - RAD, C = new Uint8Array(N * N), D = new Float32Array(N * N).fill(99), CL = V3D_KIT.clear, FP = (g.D && g.D._fortPlans) || [];
    const forts = FP.filter(p => { const q = p.spec || p; return q.x === undefined || Math.hypot(q.x - cx, q.y - cy) < (q.r || 200) * 1.6 + RAD * 1.5; });
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = ox + i, y = oy + j; let v = 3;
      if (x > 1 && y > 1 && x < g.W - 2 && y < g.H - 2) { const c = g.grid ? g.grid[y * g.W + x] : 0; v = c === 4 ? 1 : c ? 3 : 0;
        if (v < 2 && forts.some(p => { const z = V3D_FORT.zone(p, x + 0.5, y + 0.5); return z && z !== 5; })) v = 3;
        if (v < 2 && CL && CL.at(x + 0.5, y + 0.5)) v = 3; }
      C[j * N + i] = v;
    }
    const disc = (x, y, r, v) => { for (let j = Math.floor(y - r - oy); j <= y + r - oy; j++) for (let i = Math.floor(x - r - ox); i <= x + r - ox; i++) if (i >= 0 && j >= 0 && i < N && j < N && Math.hypot(ox + i + 0.5 - x, oy + j + 0.5 - y) <= r && C[j * N + i] < v) C[j * N + i] = v; };
    for (const r of g.roads || []) for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i];
      if (Math.min(a[0], b[0]) > cx + RAD + 5 || Math.max(a[0], b[0]) < cx - RAD - 5 || Math.min(a[1], b[1]) > cy + RAD + 5 || Math.max(a[1], b[1]) < cy - RAD - 5) continue;
      const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.5)); for (let k = 0; k <= n; k++) disc(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, 2.6, 2); }
    const folk = [].concat(level.civils || [], window.QUESTS && QUESTS.actors ? QUESTS.actors() || [] : []);
    for (const p of folk) { const x = p.x ?? p[0], y = p.y ?? p[1]; if (Math.abs(x - cx) < RAD && Math.abs(y - cy) < RAD) disc(x, y, 2.2, 3); }
    for (let k = 0; k < C.length; k++) if (C[k] > 1) D[k] = 0;                // the distance to it, in two sweeps
    const q = Math.SQRT2; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i; if (i) D[k] = Math.min(D[k], D[k - 1] + 1); if (j) { D[k] = Math.min(D[k], D[k - N] + 1); if (i) D[k] = Math.min(D[k], D[k - N - 1] + q); if (i < N - 1) D[k] = Math.min(D[k], D[k - N + 1] + q); } }
    for (let j = N - 1; j >= 0; j--) for (let i = N - 1; i >= 0; i--) { const k = j * N + i; if (i < N - 1) D[k] = Math.min(D[k], D[k + 1] + 1); if (j < N - 1) { D[k] = Math.min(D[k], D[k + N] + 1); if (i) D[k] = Math.min(D[k], D[k + N - 1] + q); if (i < N - 1) D[k] = Math.min(D[k], D[k + N + 1] + q); } }
    const at = (x, y) => { const i = Math.floor(x) - ox, j = Math.floor(y) - oy; return i < 0 || j < 0 || i >= N || j >= N ? -1 : j * N + i; };
    return { code: (x, y) => { const k = at(x, y); return k < 0 ? 3 : C[k]; }, dist: (x, y) => { const k = at(x, y); return k < 0 ? 0 : D[k]; } };
  }
  const flat = (x, y, r) => { const H = window.V3D_KIT.hgt; let lo = 1e9, hi = -1e9; for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const h = H(x + a * r, y + b * r); lo = Math.min(lo, h); hi = Math.max(hi, h); } return hi - lo < 0.35 + r * 0.42; };
  // The best place for the plan near the column (at most 57 m from it): level, off the roads, whole, reached on foot without
  // crossing a hedge, a wall or water. null where there is none (a street, a rampart, a bridge between walls, a gorge).
  function site(M, h, LY) {
    let cx = 0, cy = 0; for (const m of M) { cx += m.x; cy += m.y; } cx /= M.length; cy /= M.length;
    const G = ground(cx, cy), W2 = LY.E + 2.4, from = [M[0], M[M.length >> 1], M[M.length - 1]], cand = [];
    const reach = (x, y) => from.every(m => { const d = Math.hypot(x - m.x, y - m.y), n = Math.ceil(d); for (let k = 2; k < n; k++) if (G.code(m.x + (x - m.x) * k / n, m.y + (y - m.y) * k / n) === 3) return false; return true; });
    for (let r = 3; r <= 57; r += 6) for (let i = 0, n = r < 10 ? 12 : 18; i < n; i++) {
      const an = h + i / n * TAU, x = cx + Math.cos(an) * r, y = cy + Math.sin(an) * r; if (G.code(x, y) === 3 || !reach(x, y)) continue;
      for (let t = 0; t < 16; t++) { const hd = h + t / 16 * TAU, f = [Math.cos(hd), Math.sin(hd)];
        for (const sg of [1, -1]) { const s = [-f[1] * sg, f[0] * sg], P = (a, b) => [x + f[0] * a + s[0] * b, y + f[1] * a + s[1] * b];
          let q = r * 0.2 + (1 - Math.abs(Math.cos(hd - h))) * 1.5 + ((cx - x) * s[0] + (cy - y) * s[1] > 1 ? 4 : 0), bad = 0;
          for (let b = 1; b <= LY.depth && bad < 12; b += 2) for (let a = -W2; a <= W2; a += 2) { const v = G.code(...P(a, b)); if (v === 3) { bad++; q += 2.5; } else if (v === 2) { bad += 0.5; q += 1.5; } else if (v === 1) q += 0.012; }
          if (bad >= 12) continue;
          for (let a = 6; a <= 36; a += 3) if (G.code(...P(a, -2.7)) === 3) q += 0.5;   // the target practice, and the drill before the stacks
          for (let a = -4; a <= 4; a += 2) for (let b = -10; b <= -2; b += 2) if (G.code(...P(a, b)) === 3) q += 0.4;
          for (const o of LY.L) { const p = P(o.a, o.b); if (G.dist(p[0], p[1]) <= o.r) q += o.opt ? 0.6 : 3; }
          cand.push({ q, x, y, f, s, P }); } }
    }
    cand.sort((a, b) => a.q - b.q);
    for (const c of cand.slice(0, 60)) {                                      // each thing on its spot, or on the nearest free one
      const at = []; let ok = true;
      const fits = (x, y, o) => G.dist(x, y) > o.r && flat(x, y, o.r) && at.every(q => Math.hypot(q.x - x, q.y - y) >= Math.min(q.r + o.r, Math.hypot(q.o.a - o.a, q.o.b - o.b)) - 0.05);
      for (const o of LY.L) {
        let got = null; for (let r = 0; r <= 6 && !got; r += 1) for (let k = 0; k < (r ? 12 : 1) && !got; k++) { const p = c.P(o.a + Math.cos(k / 12 * TAU) * r, o.b + Math.sin(k / 12 * TAU) * r); if (fits(p[0], p[1], o)) got = p; }
        if (got) at.push({ o, k: o.k, x: got[0], y: got[1], r: o.r }); else if (!o.opt) { ok = false; break; }
      }
      if (ok) return Object.assign(c, { at, G });
    }
    return null;
  }
  const lp = (o, lx, lz, h) => ({ x: o.x + Math.cos(o.door) * lx - Math.sin(o.door) * lz, y: o.y + Math.sin(o.door) * lx + Math.cos(o.door) * lz, h: h === undefined ? o.door + Math.PI : h });
  const ringSpot = (F, k, n) => { const r = Math.max(1.7, n * 0.8 / TAU), a = F.a0 + k * TAU / n, x = F.x + Math.cos(a) * r, y = F.y + Math.sin(a) * r; return { x, y, h: Math.atan2(F.y - y, F.x - x) }; };

  // why the company cannot camp here: 'room' inside a fortress or on its works, and where the plan does not fit anywhere
  // near; '' when it can
  const inWorks = (x, y) => { const g = IL().g, FP = (g.D && g.D._fortPlans) || []; return !!window.V3D_FORT && FP.some(p => { const z = V3D_FORT.zone(p, x, y); return z && z !== 1; }); };
  let PLAN = null;
  function survey() {
    PLAN = null; const M = co.members;
    const files = IL().state.files || [], nP = Math.max(1, Math.ceil(files.length / 2)), LY = layout(nP, nP), t = M[0];
    if (inWorks(t.x, t.y)) return 'room';
    left(true); const S = site(M, IL().state.hd, LY); if (!S) return 'room';
    PLAN = { S, LY, n: M.length }; return '';
  }
  // The nearest point of a road with room for the camp beside it, reached on foot, for a company in a street or a fortress
  // (world.js, camp()): [x, y], or null.
  function nearest() {
    const g = IL().g, t = co.members[0], nP = Math.max(1, Math.ceil((IL().state.files || []).length / 2)), LY = layout(nP, nP), C = [];
    for (const r of g.roads || []) for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 20));
      for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n, d = Math.hypot(x - t.x, y - t.y); if (d > 45 && d < 700) C.push([d, x, y, Math.atan2(b[1] - a[1], b[0] - a[0])]); } }
    C.sort((p, q) => p[0] - q[0]); const no = []; let n = 0;
    for (const [, x, y, h] of C) {
      if (no.some(q => Math.hypot(q[0] - x, q[1] - y) < 38) || inWorks(x, y)) continue; no.push([x, y]); if (++n > 24) break;
      const S = site([-24, -12, 0].map(k => ({ x: x + Math.cos(h) * k, y: y + Math.sin(h) * k })), h, LY); if (!S || Math.hypot(S.x - x, S.y - y) > 40) continue;
      const R = window.WORLD && WORLD.waypoint.route([t.x, t.y], [x, y]); if (R && !R.blind) return [x, y];
    }
    return null;
  }
  function start() {
    if (B || !co || !co.members || !co.members.length || !window.V3D_KIT || !window.V3D_VIEW || !window.DRILL || !IL() || !IL().state.col) return false;
    const why = survey(); if (why) return why;
    const ST = IL().state, M = co.members, h = ST.hd, { S, LY } = PLAN, { f, s } = S, K = V3D_KIT, all = k => S.at.filter(o => o.k === k), one = k => all(k)[0];
    const P = (a, b) => { const p = S.P(a, b); return { x: p[0], y: p[1] }; }, hf = Math.atan2(f[1], f[0]);
    const toRoad = Math.atan2(-s[1], -s[0]), away = Math.atan2(s[1], s[0]);
    B = { level, f, s, c0: { x: S.x, y: S.y }, t: 0, ph: 'arms', phT: 0, musket0: level.musket, meshes: [], rise: [], stumps: [], after: null, cooked: false, smokeT: 0, guards: [], corvee: [], said: {} };
    B.men = M.map((m, i) => ({ m, i, x: m.x, y: m.y, h: m.h, x0: m.x, y0: m.y, h0: m.h, path: [], wait: 0, job: '', tent: null, slot: 0 }));
    const byM = new Map(B.men.map(q => [q.m, q]));
    // the cadre: each officer and guide, where he stands now
    const CL = (window.V3D_CADRE && V3D_CADRE.state && V3D_CADRE.state.list) || [];
    B.cadre = CL.map(c => ({ c, x: c.x, y: c.y, h: c.h, x0: c.x, y0: c.y, h0: c.h, path: [], wait: 0, role: c.role }));
    // the stacks: one for each two files, on the front of the camp
    const files = ST.files || [];
    B.stacks = all('stack').map((p, k) => Object.assign(p, { mesh: mesh(geo().stack, p.x, p.y, hf + k) }));
    // the tents: one for each two files (a squad of four), the doors towards the square
    B.tents = all('tent').map((p, k) => { const T = Object.assign(p, { k, row: p.o.row, door: toRoad, kp: 0, men: [] });
      T.poles = mesh(geo().poles, p.x, p.y, toRoad); T.canvas = mesh(geo().canvas, p.x, p.y, toRoad);
      for (const m of [].concat(files[2 * k] || [], files[2 * k + 1] || [])) { const q = m && byM.get(m); if (q) { q.tent = T; q.slot = T.men.length; T.men.push(q); } }
      return T; });
    for (const q of B.men) if (!q.tent) { const T = B.tents[B.tents.length - 1]; q.tent = T; q.slot = T.men.length; T.men.push(q); }
    B.rows = LY.rows;
    // the kitchens in the middle of the square, each with its woodpile
    const piles = all('wood');
    B.fires = all('fire').map((p, r) => { const w = piles[r]; return Object.assign(p, { r, wood: 0, lit: false, k: 0, a0: away + Math.PI / 2, pile: w, fire: mesh(geo().fire, p.x, p.y, 0), wood_: mesh(geo().wood, w.x, w.y, hf),
      pot: mesh(geo().pot, p.x, p.y, hf), flame: mesh(geo().flame, p.x, p.y, 0, geo().flameMat), corvee: [], cook: null }); });
    const op = one('off'); B.off = Object.assign(op, { door: toRoad, kp: 0, poles: mesh(geo().oPoles, op.x, op.y, toRoad), canvas: mesh(geo().oCanvas, op.x, op.y, toRoad) });
    // the baggage (visual audit, 3 December 2026): the company's cart with its barrels at one end of the tents, the
    // cantinière's stall at the other once she is awake (world.js, piece C)
    { const G = geo(), PR = K.PROPS; if (PR) {
      if (!G.cart) { G.cart = K.merge(PR.cart()); G.barrels = K.merge(PR.barrels()); G.stall = K.merge(PR.stall()); G.crates = K.merge(PR.crates()); }
      const cant = !window.WORLD || !WORLD.feat || WORLD.feat('cantiniere');
      for (const [k, d, hh] of [['cart', 9, away + 0.25], ['barrels', 10, toRoad], ['stall', 11, toRoad], ['crates', 12, away + 0.4]]) { const q = one(k); if (q && (cant || k !== 'stall')) B.rise.push({ m: mesh(G[k], q.x, q.y, hh), at: d, x: q.x, y: q.y }); } } }
    // the workshops on both sides of the square (camp.js): the tailors, the cobblers, the armourers and the infirmary, each a
    // table with its things, the men behind it; B.shops: { k, x, y, door }
    B.shops = [];
    if (window.CAMP3D) for (const k of ['cus', 'sab', 'arm', 'cur']) { const p = one(k), sg = -Math.sign(p.o.a), S1 = { k, x: p.x, y: p.y, door: Math.atan2(sg * f[1], sg * f[0]), up: 0 }; S1.m = mesh(CAMP3D.bench(k), p.x, p.y, S1.door); B.shops.push(S1); }
    { const p = one('ins'); B.drill = p; if (window.CAMP3D) B.rise.push({ m: mesh(CAMP3D.bench('ins'), p.x, p.y, hf), at: 3, x: p.x, y: p.y }); }
    // the guard: at both ends of the stacks, and at the far corners of the camp
    const hb = Math.atan2(-f[1], -f[0]), e = (B.stacks.length - 1) / 2 * 2.1 + 2.6;
    B.posts = [Object.assign(P(-e - 1.6, FRONT), { h: hb }), Object.assign(P(e, FRONT), { h: hf }), Object.assign(P(-LY.E - 2, LY.depth - 2), { h: away }), Object.assign(P(LY.E + 2, LY.depth - 2), { h: away })];
    // the men on duty: the sergeant's own choice (the company screen no longer sets guard or fatigue duty, owner 14 December 2026)
    { const T = B.tents.flatMap(t => t.men), idle = T.filter(q => !(window.CAMP3D && CAMP3D.jobOf(q.i))); B.guards = (idle.length > 1 ? idle : T).slice(-2); }   // (the men of a task left half done go back to it)
    B.corvee = B.tents.slice(0, 3).map(T => T.men.find(q => !B.guards.includes(q))).filter(Boolean);
    // one man of each full squad to a workshop, to set up its table
    { const free = B.tents.map(T => T.men.filter(q => !B.guards.includes(q) && !B.corvee.includes(q))).filter(L => L.length > 1).map(L => L[L.length - 1]); B.shops.forEach((S1, k) => { S1.man = free[k] || null; }); }
    B.obst = B.shops.flatMap(S1 => [-0.8, 0, 0.8].map(z => Object.assign(lp(S1, 0, z), { own: null })));
    for (const p of B.stacks.concat(B.fires, S.at.filter(o => /cart|stall|barrels|crates|ins/.test(o.k)))) B.obst.push({ x: p.x, y: p.y, own: null });
    for (const F of B.fires) B.obst.push({ x: F.pile.x + f[0] * 0.5, y: F.pile.y + f[1] * 0.5, own: null }, { x: F.pile.x - f[0] * 0.5, y: F.pile.y - f[1] * 0.5, own: null });
    // (owner, 16 December 2026: bushes and trees drawn through the tents' canvas, «arbres i arbustos flotant») the camp's
    // ground is cleared of the scenery's vegetation while it stands (web3d.js KIT.clear): every thing with its reach and the
    // square; what stood there is felled in sight first (KIT.clear.fell, owner 27 December 2026)
    const C = S.at.map(o => [o.x, o.y, Math.max(o.r + 0.6, 1.6)]); for (let a = -LY.A; a <= LY.A; a += 3.4) for (let b = 0; b <= TENT_B; b += 3.4) { const p = P(a, b); C.push([p.x, p.y, 2]); }
    B.fell = K.clear.fell ? K.clear.fell(C) : null; K.clear.add('bivouac', C); B.claim = C;
    if (B.fell) {
      const T = B.fell.list, mid = P(0, LY.depth / 2); B.trees = T.filter(t => t.h > 2.4);
      for (const t of T) { const b = (t.x - S.x) * s[0] + (t.z - S.y) * s[1]; t.dir = Math.atan2(t.z - mid.y, t.x - mid.x) + (Math.random() - 0.5) * 0.7; t.at = t.h > 2.4 ? 1.5 + clamp(b / LY.depth, 0, 1) * 5 + Math.random() * 1.2 : clamp(b / LY.depth, 0, 1) * 5; t.t = -1; }
      // a man to each of the nearest trees; it falls away from him once he is there
      const free = B.men.filter(q => !B.guards.includes(q)), near = B.trees.slice().sort((a, b) => a.at - b.at).slice(0, Math.min(12, free.length));
      for (const t of near) { let q = null; for (const o of free) if (!o.cut && (!q || Math.hypot(o.x - t.x, o.y - t.z) < Math.hypot(q.x - t.x, q.y - t.z))) q = o; if (!q) break; q.cut = t; t.man = q; }
      // the stumps that are left stand clear of the camp's things
      const far = t => S.at.every(o => Math.hypot(o.x - t.x, o.y - t.z) > o.r + 1) && Math.abs((t.x - S.x) * f[0] + (t.z - S.y) * f[1]) > 5;
      for (const t of B.trees) if (far(t) && B.stumps.length < 14) { const m = mesh(geo().stump, t.x, t.z, t.dir); const k = clamp(t.h / 8, 0.5, 1.1); m.scale.set(k, k, k); t.stump = m; B.stumps.push(m); B.obst.push({ x: t.x, y: t.z, own: null }); }
    }
    const wood = B.trees && B.trees.length > 3;
    // where the corvée finds its wood: by the felled trees, or beyond the ends of the camp
    { const T = (B.trees || []).filter(t => t.h > 3).sort((a, b) => Math.hypot(a.x - B.fires[0].x, a.z - B.fires[0].y) - Math.hypot(b.x - B.fires[0].x, b.z - B.fires[0].y)); B.wood = T.length > 6 ? [T[3], T[6]].map(t => ({ x: t.x, y: t.z })) : [P(-LY.E - 1.5, SQ_B), P(LY.E + 1.5, SQ_B)]; }
    // where the fatigue parties leave the camp and come back: the longest free way out, at most 46 m; and where they unload
    { let X = null; for (const sg of [-1, 1]) for (const b of [SQ_B, 1, -3, TENT_B + 4]) for (const t of [0, 0.35, -0.35, 0.8, -0.8]) {
        const p = P(sg * (LY.E + 1), b), a = Math.atan2(f[1] * sg, f[0] * sg) + t; let d = 0; while (d < 46 && S.G.code(p.x + Math.cos(a) * (d + 1), p.y + Math.sin(a) * (d + 1)) < 3) d++;
        const n = d - Math.abs(t) * 4 - (b === SQ_B ? 0 : 1); if (!X || n > X.n) X = { n, x0: p.x, y0: p.y, x1: p.x + Math.cos(a) * d, y1: p.y + Math.sin(a) * d, h: a }; } B.exit = X; }
    { const p = one('cart') || op, d = one('cart') ? 2.4 : 5; B.store = { x: p.x - s[0] * d, y: p.y - s[1] * d }; }
    B.stools = new Map(); B.wt = 0;
    B.dist = Math.hypot(S.x - M[0].x, S.y - M[0].y);
    say('biberon_assenyala', wood ? 'Formeu pavellons! Acampem al bosc: fem lloc entre els arbres.' : B.dist > 26 ? 'Formeu pavellons! Acamparem allà, en terreny pla i fora del pas.' : 'Formeu pavellons! Acampem aquí, a la vora del camí.', 4000);
    return true;
  }
  // the tents as obstacles to the men walking (only those that stand); a man's own tent is not one when he goes into it
  function tentObst(T, list) {
    if (T.kp < 0.3) return;
    for (const lx of [-1.5, -0.5, 0.5, 1.5]) for (const lz of [-0.9, 0, 0.9]) list.push(Object.assign(lp(T, lx, lz), { own: T }));
  }
  function offObst(list) { if (B.off.kp < 0.3) return; for (const lx of [-2, -1, 0, 1, 2]) for (const lz of [-1.4, 0, 1.4]) list.push(Object.assign(lp(B.off, lx, lz), { own: B.off })); }

  // ---------- the walking ----------
  function go(q, pts, wait = 0) { if (q.inside) { pts = [door(q.tent, q.slot % 2 ? -1 : 1)].concat(pts); q.inside = false; } q.path = pts.slice(); q.wait = wait; q.stuck = 0; q.hold = 0; q.pr = null; }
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

  // a thing set up: it rises from the ground in half a second (view())
  function grow(m) { m.visible = true; m.userData.g = 0; m.scale.y = 0.03; }
  function dust(x, y, n, r) { if (typeof FX !== 'undefined') for (let j = 0; j < Math.ceil(n / 3); j++) FX.push({ k: 'dust', x: x + (Math.random() - 0.5) * r * 2, y: y + (Math.random() - 0.5) * r * 2, t: 0, life: 0.6 + Math.random() * 0.4 }); }
  // the trees and bushes of the ground taken: a tree leans, falls and is limbed and carried off; a bush is pulled out
  function felling(dt, go_) {
    const L = B.fell.list; let live = false, noise = false;
    for (const q of L) {
      if (q.t >= 4) continue; live = true;
      if (q.t < 0) { if (go_ && q.man && there(q.man)) q.ct = (q.ct || 0) + dt;   // a few strokes of the axe before it falls
        if (go_ && B.ph === 'fell' && (q.man ? q.ct > 3.4 || B.phT > 13 : B.phT > q.at) || (go_ && B.ph === 'build')) { q.t = 0; if (q.stump) q.stump.visible = true; } else continue; }
      q.t += dt;
      if (q.h > 2.4) { const k = clamp(q.t / 1.6, 0, 1), g = clamp((q.t - 2.5) / 1.3, 0, 1); q.set(1.5 * k * k - (k >= 1 ? 0.05 * Math.max(0, Math.sin((q.t - 1.6) * 9)) * clamp(2.2 - q.t, 0, 1) : 0), q.dir, Math.max(0.001, 1 - g));
        if (k >= 1 && !q.down) { q.down = noise = true; dust(q.x + Math.cos(q.dir) * q.h * 0.55, q.z + Math.sin(q.dir) * q.h * 0.55, 3, 1.2); } }
      else { const g = clamp(q.t / 0.9, 0, 1); q.set(0.5 * g, q.dir, Math.max(0.001, 1 - g)); if (g >= 1) q.t = 9; }
    }
    if (noise && window.SFX && SFX.stomp && B.t - (B.boom || -9) > 0.5) { B.boom = B.t; SFX.stomp(); }
    if (live) B.fell.flush(); else { B.fell.dispose(); B.fell = null; }
  }

  // ---------- the phases ----------
  function phase(ph) { B.ph = ph; B.phT = 0; }
  function corner(T, q) {                                                   // where a man of the squad stands to raise (or strike) its tent
    const c = [[1, 1], [-1, 1], [1, -1], [-1, -1], [0, 1], [0, -1]][q.slot % 6];
    const p = lp(T, c[0] * (T_L / 2 + 0.55), c[1] * (T_W / 2 + 0.45)); p.h = Math.atan2(T.y - p.y, T.x - p.x); return p;
  }
  const door = (T, side, k = 0) => lp(T, T_L / 2 + 0.9 + k * 0.7, side * 0.55);
  const inside = (T, q) => { const n = Math.max(1, T.men.length), w = Math.min(0.8, (T_L - 0.8) / n); return lp(T, (q.slot - (n - 1) / 2) * w, 0, T.door); };
  const fireOf = q => B.fires[(q.tent ? q.tent.k : 0) % B.fires.length];
  function ringAll() {                                                      // every man not on guard has his place at the fire of his row, in a ring
    for (const F of B.fires) {
      const qs = B.men.filter(q => fireOf(q) === F && !B.guards.includes(q)); F.n = Math.max(3, qs.length); F.r0 = Math.max(1.7, F.n * 0.8 / TAU);
      qs.forEach((q, k) => { q.ring = ringSpot(F, k, F.n); });
    }
  }
  // every man to his place of the evening or the morning: the fires; those with a task go on to it (camp.js placeAll)
  function toPlaces() {
    ringAll();
    for (const q of B.men) if (!B.guards.includes(q)) { q.act = 'rest'; go(q, [q.ring]); }
    if (window.CAMP3D) CAMP3D.placeAll();
  }
  // a log to sit on, at the workshops, once a man works there
  function stool(p) { const k = Math.round(p.x * 5) + ',' + Math.round(p.y * 5); let m = B.stools.get(k); if (!m) { m = mesh(geo().stool, p.x, p.y, 0); B.stools.set(k, m); } if (!m.visible) grow(m); }
  const LOW = { sew: 'sit', cobble: 'sit', clean: 'sit', patient: 'sit', peel: 'ground', rest: 'ground', tend: 'kneel' };   // how he gets down to it (workclips.js)
  // sitting down and standing up take a moment: nobody walks before he is on his feet
  function lowTick(q, dt) {
    const low = open() && !q.drill && there(q) ? LOW[q.act] : null;
    if (low && (!q.low || q.low === low)) { q.low = low; q.down = Math.min(1, (q.down || 0) + dt / 0.9); }
    else if (q.down > 0) { q.down = Math.max(0, q.down - dt / 0.8); if (!q.down) q.low = null; } else q.low = null;
  }
  function breakRanks() {
    say('biberon', 'Rompeu files! Cada esquadra, la seva tenda; la corvea, llenya i aigua, i els oficis, a parar els tallers.', 5500);
    B.guards.forEach((q, k) => { q.job = 'guard'; go(q, [B.posts[k % B.posts.length]]); });
    B.corvee.forEach((q, k) => { q.job = 'corvee'; q.fire = B.fires[k % B.fires.length]; q.fire.corvee.push(q); const w = B.wood[k % 2], j = k >> 1; go(q, [{ x: w.x + B.f[0] * j * 1.3, y: w.y + B.f[1] * j * 1.3 }], 0); q.leg = 0; });
    for (const S of B.shops) if (S.man) { S.man.job = 'shop'; const p = lp(S, -0.95, 0); go(S.man, [{ x: p.x, y: p.y, h: S.door }]); }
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
    if (B.men.some(q => q.out)) for (let i = all.length - 1; i >= 0; i--) if (all[i].out) all.splice(i, 1);
    for (const q of B.men) { if (q.out) continue; lowTick(q, dt); if (q.down > 0 && q.path.length) continue; walk(q, dt, all, obst, B.ph === 'night' || B.ph === 'dawn' ? q.tent : null); }
    for (const c of B.cadre) walk(c, dt, all, obst, B.ph === 'night' || B.ph === 'dawn' ? B.off : null);
    const ph = B.ph, t = B.phT;
    if (B.fell) felling(dt, ph !== 'arms');
    if (ph === 'arms') {
      if (t >= 1.1 && level.musket !== false) { for (const p of B.stacks) { p.mesh.visible = true; p.up = 0; } level.musket = false; for (const q of B.guards) q.m.armed = true; if (window.SFX && SFX.stomp) SFX.stomp(); }
      if (t >= 2.2) { if (B.trees && B.trees.length) { phase('fell'); for (const q of B.men) if (q.cut) { const c = q.cut, d = c.dir + Math.PI; go(q, [{ x: c.x + Math.cos(d) * 1.2, y: c.z + Math.sin(d) * 1.2, h: c.dir }]); } } else { phase('build'); breakRanks(); } }
    } else if (ph === 'fell') {                                                // the wood gives way: each tree falls away from the man at its foot, the others from the front to the rear
      if (B.trees.every(q => q.t >= 1.2)) { phase('build'); breakRanks(); }
    } else if (ph === 'build') {
      // the corvée: to the wood or the water, a while there, then to the fire of its row with what it found
      for (const q of B.corvee) if (there(q)) {
        if (q.leg === 0) { q.leg = 1; go(q, [], 1.5); }
        else if (q.leg === 1) { q.leg = 2; const F = q.fire; go(q, [ringSpot(F, F.corvee.indexOf(q), F.corvee.length + 2)]); }
        else if (q.leg === 2) { q.leg = 3; q.fire.wood++; grow(q.fire.wood_); }
      }
      // the tents: each is raised as soon as two of its squad are at its corners
      for (const T of B.tents) {
        const crew = T.men.filter(q => q.job === 'tent');
        if (T.kp < 1 && (crew.filter(there).length >= Math.min(2, crew.length) || t > 11)) {
          T.kp = Math.min(1, T.kp + dt / PITCH_S);
          if (T.kp >= 1) { dust(T.x, T.y, 5, 1.6); crew.forEach((q, k) => { q.job = 'idle'; const p = door(T, k % 2 ? -1 : 1, k >> 1); p.h = T.door + (k % 2 ? Math.PI / 2 : -Math.PI / 2); go(q, [p]); }); }
        }
      }
      // the workshops: each table once its man is there; the drum, the cart and the cantinière one after another
      for (const S of B.shops) if (!S.on && ((S.man && there(S.man)) || t > (S.man ? 18 : 8))) { S.on = true; grow(S.m); if (S.man) S.man.job = 'idle'; }
      for (const R of B.rise) if (!R.on && t > R.at) { R.on = true; grow(R.m); dust(R.x, R.y, 2, 0.8); }
      // the officers' tent, raised by the cadre
      if (B.off.kp < 1 && (B.cadre.filter(there).length >= Math.min(2, B.cadre.length) || t > 11)) { B.off.kp = Math.min(1, B.off.kp + dt / PITCH_S); if (B.off.kp >= 1) dust(B.off.x, B.off.y, 6, 2.2); }
      // the fires: lit when the wood comes (or, with no corvée for that fire, once the tents stand); the cook sees to the pot
      const tentsUp = B.tents.every(o => o.kp >= 1);
      for (const F of B.fires) {
        if (t > 2 && !F.fire.visible) grow(F.fire);
        if (!F.lit && (F.wood > 0 || t > 22 || (!F.corvee.length && tentsUp))) { F.lit = true; F.flame.visible = true; if (!F.wood_.visible) grow(F.wood_); B.cooked = true; }
        if (!F.cook) { const q = B.men.find(m => m.job === 'idle' && fireOf(m) === F && !B.shops.some(S => S.man === m)); if (q) { F.cook = q; q.job = 'cook'; go(q, [ringSpot(F, F.corvee.length + 1, F.corvee.length + 2)]); } }
        if (F.lit && !F.pot.visible && ((F.cook && there(F.cook)) || t > 24)) grow(F.pot);
      }
      if (tentsUp && B.off.kp >= 1 && B.fires.every(F => F.lit) && B.shops.every(S => S.on) && B.rise.every(R => R.on)) {
        for (const F of B.fires) if (!F.pot.visible) grow(F.pot);
        phase('evening'); toPlaces();
        const tip = window.FIRSTCAMP ? FIRSTCAMP.tip() : null;                // the first camp's lesson speaks instead ('' ), or a trade not told yet (firstcamp.js)
        if (tip) say('biberon_assenyala', tip, 6500);
        else if (tip === null) say('biberon_assenyala', 'El camp és fet. Ara, a la feina: cuina, costura, sabates i instrucció. I després, a dormir.', 6500);
        if (window.CAMP3D) CAMP3D.ready();
      }
    } else if ((ph === 'evening' || ph === 'up') && B.sleep) {                 // (owner, 26 December 2026: the camp is the centre of everything) the evening lasts until the order to sleep (camp.js, or K)
      {
        phase('night'); B.sleep = false; B.asleep = false;
        const hr = ((W.hour % 24) + 24) % 24; B.left = hr < 6 ? 6 - hr : 30 - hr; B.rate = B.left / NIGHT_S;
        for (const q of B.men) if (!B.guards.includes(q)) { q.act = ''; go(q, [door(q.tent, q.slot % 2 ? -1 : 1), inside(q.tent, q)]); q.inside = true; }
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
        toPlaces();
        const sp = [lp(B.off, 3.2, 1.2, B.off.door + Math.PI), lp(B.off, 3.2, -1.2, B.off.door + Math.PI), lp(B.off, 3.6, 2.4, B.off.door), lp(B.off, 3.6, -2.4, B.off.door)], order = { cp: 0, t: 1, gd: 2, gi: 3 };
        B.cadre.forEach((c, k) => { if (c.role !== 'gd') go(c, [lp(B.off, 3.4, 0), sp[(order[c.role] ?? k) % 4]]); });
        const S = W.stats;
        say('biberon_somriu', S.pa > 0 ? 'Bon dia, chasseur. Els homes han descansat. Quan vulguem, aixequem el camp i marxem.' : 'Bon dia, chasseur. No hi ha pa per esmorzar. Quan vulguem, aixequem el camp i marxem.', 8000);
      }
    } else if (ph === 'dawn') {
      if (B.men.every(there) || t > 30) phase('up');
    } else if (ph === 'strike') {
      for (let r = B.rows - 1; r >= 0; r--) {
        const row = B.tents.filter(o => o.row === r);
        for (const T of row) {
          const crew = T.men.filter(q => q.job === 'strike');
          if (T.kp > 0 && (crew.every(there) || t > 25)) {
            T.kp = Math.max(0, T.kp - dt / STRIKE_S);
            if (T.kp <= 0) for (const q of crew) { q.job = 'fall'; go(q, [{ x: q.x0, y: q.y0, h: q.h0 }]); }
          }
        }
      }
      for (const m of B.shops.map(S => S.m).concat(B.rise.map(R => R.m), [...B.stools.values()])) if (m.visible && t > 1 + (B.shops.length ? 0.35 : 0) * (m.id % 7)) { m.userData.g = undefined; m.scale.y = Math.max(0.03, m.scale.y - dt * 1.6); if (m.scale.y <= 0.03) m.visible = false; }   // the tables, the cart and the stall are packed
      if (B.off.kp > 0 && (B.cadre.every(there) || t > 20)) B.off.kp = Math.max(0, B.off.kp - dt / STRIKE_S);
      if (B.off.kp <= 0) for (const c of B.cadre) if (!c.back) { c.back = true; go(c, [{ x: c.x0, y: c.y0, h: c.h0 }]); }
      if (B.tents.every(o => o.kp <= 0) && B.off.kp <= 0 && B.men.every(there) && B.cadre.every(there)) {
        phase('fallin'); say('biberon_assenyala', 'Armes recollides. La companyia ja és formada.', 4000);
      }
    } else if (ph === 'fallin') {
      if (t >= 1.2 && level.musket === false) { level.musket = B.musket0; for (const q of B.men) delete q.m.armed; for (const p of B.stacks) p.mesh.visible = false; for (const S of B.shops) S.m.visible = false; for (const R of B.rise) R.m.visible = false; for (const m of B.stools.values()) m.visible = false; if (window.SFX && SFX.stomp) SFX.stomp(); }
      if (t >= 2.4) { finish(); return; }
    }
    view(dt);
  }
  function dawnRest() {
    const W = WS(), S = W.stats, C = CO();
    if (C) { const Wm = C.men(); C.rest({ cooked: B.cooked, guards: B.guards.map(q => Wm[q.i]).filter(Boolean), corvee: B.corvee.map(q => Wm[q.i]).filter(Boolean) }); }
    else { S.fat = 15; S.mor = clamp(S.mor + 2, 0, 100); }
    if (S.pa > 0) S.pa--; else S.mor = clamp(S.mor - 6, 0, 100);
    if (window.CAMP3D) CAMP3D.slept();
    window.WORLD.save();
  }
  function strike(k) {
    if (B.ph === 'night' || B.sleep) { say('biberon', 'Els homes dormen, chasseur. Marxarem a l\'alba.', 3500); return; }
    if (B.ph === 'strike' || B.ph === 'fallin') { B.after = k; return; }
    if (B.ph === 'build' || B.ph === 'fell' || B.ph === 'arms') { /* nobody has a task yet */ } else if (window.CAMP3D && CAMP3D.hold(k)) { B.wait = CAMP3D.jobs().some(J => J.p && J.ph === 'back') ? k : null; return; }
    B.wait = null;
    B.after = k;
    fallInPlaces(); if (window.CAMP3D) CAMP3D.stopDrill();
    say('biberon_assenyala', B.tents.some(o => o.kp > 0) ? 'Toca desmuntar les tendes. Aixequem el camp.' : 'Toca formar. Aixequem el camp.', 4000);
    for (const F of B.fires) {                                               // the fires are put out: a last puff of smoke
      if (F.lit && typeof FX !== 'undefined') for (let j = 0; j < 6; j++) FX.push({ k: 'smoke', x: F.x + (Math.random() - 0.5) * 0.6, y: F.y + (Math.random() - 0.5) * 0.6, vx: 0, vy: 0, h: 0.4, r0: 0.2, g: 0.7, up: 2.4, t: -j * 0.15, life: 3.5 });
      F.lit = false; F.flame.visible = false; F.pot.visible = false;
    }
    for (const q of B.men) {
      q.act = ''; q.task = 0; q.seat = null; q.pat = 0; q.load = false;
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
    for (const m of B.meshes) if (m.visible && m.userData.g < 1) { const g = m.userData.g = Math.min(1, m.userData.g + dt / 1.2), u = 1 - (1 - g) * (1 - g); m.scale.y = Math.max(0.03, u * (1 + 0.12 * Math.sin(u * Math.PI))); }
    B.smokeT -= dt;
    B.fires.forEach((F, i) => {
      if (F.lit) { const fl = (F.k || 1) * (0.88 + 0.14 * Math.sin(B.t * 11 + i) + 0.06 * Math.sin(B.t * 27 + i * 2)); F.flame.scale.set(fl, fl * (1 + 0.1 * Math.sin(B.t * 17 + i)), fl); }
      if (!F.glow) F.glow = glowDisc(F.x, F.y, 6 + 2 * (F.k || 1));       // a warm pool of light on the ground round each fire (visual audit, 3 December 2026)
      F.glow.visible = !!F.lit; F.glow.material.opacity = F.lit ? (0.03 + 0.3 * nk) * (0.9 + 0.1 * Math.sin(B.t * 9 + i * 3)) : 0;
      const L = light(i); if (L) { L.position.set(F.x, geo().K.hgt(F.x, F.y) + 1.1, F.y); L.intensity = F.lit ? (3 + 22 * nk) * (F.k || 1) * (0.9 + 0.1 * Math.sin(B.t * 13 + i)) : 0; }
      if (F.lit && B.smokeT <= 0 && typeof FX !== 'undefined') FX.push({ k: 'smoke', x: F.x + (Math.random() - 0.5) * 0.3, y: F.y + (Math.random() - 0.5) * 0.3, vx: 0, vy: 0, h: 0.7, r0: 0.08, g: 0.42, up: 3.2, t: 0, life: 3 + Math.random() * 1.2 });
    });
    if (B.smokeT <= 0) B.smokeT = 0.55;
  }
  // The camp is gone: the column takes its men back where they stood, the cadre too. The clearing stays as it was left (the
  // stumps, the cold hearths) until the company is well away: no tree grows back in sight.
  let LEFT = null;
  function left(now) {
    if (!LEFT) return; const m = co && co.members && co.members[0];
    if (!now && LEFT.level === level && m && Math.hypot(m.x - LEFT.x, m.y - LEFT.y) < 130) return;
    for (const q of LEFT.meshes) if (q.parent) q.parent.remove(q); LEFT = null; if (!B && window.V3D_KIT && V3D_KIT.clear) V3D_KIT.clear.remove('bivouac');
  }
  function cleanup(keep) {
    if (!B) return;
    const stay = keep ? new Set(B.stumps.filter(m => m.visible).concat(B.fires.map(F => F.fire).filter(m => m.visible))) : new Set();
    if (B.fell) B.fell.dispose();
    for (const m of B.meshes) if (!stay.has(m)) { m.visible = false; if (m.parent) m.parent.remove(m); }
    if (GEO) for (const L of GEO.lights) L.intensity = 0;
    if (level === B.level && level.musket === false) level.musket = B.musket0; for (const q of B.men) { for (const k of ['armed', 'act', 'wt', 'dn', 'low', 'load', 'away']) delete q.m[k]; }
    const c = B.c0, l = B.level; B = null;
    if (keep) LEFT = { x: c.x, y: c.y, level: l, meshes: [...stay] }; else if (window.V3D_KIT && V3D_KIT.clear) V3D_KIT.clear.remove('bivouac');
  }
  function finish() {
    const after = B.after;
    for (const q of B.men) { q.m.x = q.x0; q.m.y = q.y0; q.m.h = q.h0; }
    for (const c of B.cadre) { c.c.x = c.x0; c.c.y = c.y0; c.c.h = c.h0; }
    cleanup(true);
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
        const F = FAST[B.ph] || (window.CAMP3D && open() ? CAMP3D.body() : 1), n = Math.ceil(F); B.wt += dt * F; for (let i = 0; i < n && B; i++) step(dt * F / n);
        if (B && B.wait && !CAMP3D.jobs().some(J => J.p)) { const k = B.wait; B.wait = null; strike(k); }
        if (B) {
          for (const q of B.men) { q.m.x = q.x; q.m.y = q.y; q.m.h = q.h; const m = q.m; m.away = !!q.out; m.wt = B.wt; m.dn = q.down || 0; m.low = q.low; m.load = q.load || false; m.act = B.ph === 'fell' && q.cut && q.cut.t < 0 && there(q) ? 'chop' : q.act && !q.drill && there(q) && open() ? q.act : ''; }
          for (const c of B.cadre) { c.c.x = c.x; c.c.y = c.y; c.c.h = c.h; }
        }
      }
    }
    if (LEFT && !B) left();
    return r;
  };
  const _sl = startLevel;
  startLevel = function () { cleanup(); left(true); return _sl.apply(this, arguments); };

  // the orders while the camp stands (world.js asks first): the march strikes it; the rest waits
  function order(k) {
    if (!B) return false;
    if (MARCH[k]) { strike(k); return true; }
    if (k === 'fast' && open()) { CAMP3D.cycle(); return true; }              // T: the camp's clock, ×1, ×4, ×16
    if (FREE[k]) return false;
    if (B.ph === 'night') say('biberon', 'Els homes dormen, chasseur. Marxarem a l\'alba.', 3500);
    else { say('biberon', 'Som acampats, chasseur.', 3500); const h = '<b>E</b>: el campament · <b>T</b>: la velocitat · <b>K</b>: a dormir · <b>W</b>: aixecar el camp i marxar.'; if (window.WORLD && WORLD.toast) WORLD.toast(typeof i18nTr === 'function' ? i18nTr(h) : h, 3500); }
    return true;
  }

  // the order to sleep: the evening's work is over (camp.js, or K). false when the camp is not ready for it
  function sleep() {
    if (!B || (B.ph !== 'evening' && B.ph !== 'up') || B.sleep) return false;
    if (window.CAMP3D && CAMP3D.hold('sleep')) return true;
    if (window.CAMP3D) CAMP3D.stopDrill(); B.sleep = true; return true;
  }
  // the camp stands and the men are awake: its workshops are open
  const open = () => !!B && (B.ph === 'evening' || B.ph === 'dawn' || B.ph === 'up') && !B.sleep;
  window.BIVOUAC = { survey, nearest, go, there, toPlaces, stool, sleep, open, lp, start, order, active: () => !!B, get state() { return B; }, strike: k => B && strike(k || 'march') };
})();

// 9e Simulator · web3d prototype: the houses (window.V3D_HOUSES).
// Every building of a level or of the open world (items with _k 'building': house, barn, church, ruin) is built here
// from its footprint (w, h, rot: the game's rules and collisions use it, so it is kept), its region (V3D_BIOMES) and a
// seed taken from its position, so that a house always looks the same. View only: nothing here changes a rule.
//
// What a house is made of (references: ~/Personal/9e/generations/9e_ref-house-*.jpg, the Walloon stone farm, the Flemish brick
// row, the Meuse village and the thatched cottages; how to build them: .claude/skills/lowpoly-houses/SKILL.md):
// - walls of rubble stone (every stone a low four-sided pyramid on the mortar, so each catches the low sun on its own),
//   brick in courses, whitewash with patches of stone where it has fallen off, timber framing over plaster, or boards
//   (barns); dressed quoins, lintels, sills and jambs in a lighter stone; windows recessed behind their surrounds,
//   with frames, glazing bars and shutters; plank, stable and panelled doors with a step;
// - roofs: gable, half-hipped, hipped, stepped and bell gables (Flanders), covered with slates, flat tiles, pantiles
//   or thatch, each course laid as its own row with a raised lower edge; ridge and hip caps, dormers, chimneys of
//   stone or brick; lean-tos, outside stairs, barns with cart doors, ruins with broken tops.
// Two levels of detail: the full house (2 000 to 9 000 triangles) near the view, and a plain massing (about 150
// triangles) far away. On the open world the full houses are built a few per frame as the view comes near (tick).
// One flat-shaded, vertex-coloured, non-indexed geometry per house and level (the game's MAT material).
(function () {
  'use strict';

  // ---------- 1. Seeded random numbers ----------
  function rng(seed) {                                                       // mulberry32
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function seedOf(o) {                                                       // from the footprint: the same house, the same look
    let s = 2166136261;
    for (const v of [Math.round(o.x * 10), Math.round(o.y * 10), Math.round((o.w || 8) * 100), Math.round((o.h || 5) * 100)]) {
      s ^= v & 0xffff; s = Math.imul(s, 16777619); s ^= (v >>> 16) & 0xffff; s = Math.imul(s, 16777619);
    }
    return s >>> 0;
  }
  const pickW = (r, table) => {                                              // [[value, weight], ...]
    let t = 0; for (const e of table) t += e[1];
    let u = r() * t; for (const e of table) if ((u -= e[1]) <= 0) return e[0];
    return table[table.length - 1][0];
  };
  const pick = (r, a) => a[Math.floor(r() * a.length) % a.length];
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  // ---------- 2. Colours (linear, as vertex colours are) ----------
  const CC = new Map();
  function lin(hex) { let c = CC.get(hex); if (!c) { const k = new THREE.Color(hex); c = [k.r, k.g, k.b]; CC.set(hex, c); } return c; }
  const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
  const mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  function vary(c, r, amt) {                                                 // value ± amt, a little warmer or cooler
    const k = 1 + (r() * 2 - 1) * amt, h = (r() * 2 - 1) * amt * 0.5;
    return [c[0] * k * (1 + h), c[1] * k, c[2] * k * (1 - h)];
  }

  // ---------- 3. Palettes and the regions' mix ----------
  // Desaturated on purpose: the game's post pass warms and saturates (docs: the roads skill, colour).
  // villages v4 (the concept art, ~/Personal/9e/generations/9e_concept-village_*.jpg): pale stone in big, low-relief blocks whose
  // joints are only a little darker than the stone, so that a wall reads as one light mass with a texture; slate
  // blue-grey and cool, tiles terracotta. The game's warm grade still warms them.
  const STONE = {
    ardennes: { s: ['#a3a198', '#aca79c', '#99968e', '#b3ab9b', '#a09a90', '#aaa194', '#8f8e8a'], m: '#8b877e' },   // grey-brown schist and sandstone
    valley: { s: ['#c6bfae', '#bbb4a3', '#d0c7b3', '#b2ad9f', '#c5b89c', '#bcb4a4', '#a9a497'], m: '#a39b8b' },     // Meuse limestone, blue-grey to yellowish
    bocage: { s: ['#bba98d', '#b09e83', '#c6b497', '#a8977c', '#bca88b', '#cbbb9c'], m: '#9d917c' },                // brown sandstone
    brabant: { s: ['#d0c6ad', '#c6bba1', '#d6cbb2', '#bdb299', '#dad0b8'], m: '#a99f8a' },                         // pale Gobertange
    flanders: { s: ['#c2b8a6', '#b6ad9d', '#cbc0ab'], m: '#9f978a' },
    marsh: { s: ['#bab09f', '#ada494', '#c4b9a6'], m: '#999082' }
  };
  STONE.default = STONE.bocage;
  const BRICK = { b: ['#9a4e3a', '#a3573f', '#904836', '#a85f46', '#8a4636', '#9e5844', '#a24f3b'], m: '#b9ad9a' };
  const WHITE = ['#efe8d8', '#ece3cf', '#f1ebdc', '#e8dfca'];
  const COVER = {
    slate: ['#4d5a6d', '#566478', '#475366', '#5c6a7d', '#515e72', '#64718a'],   // blue-grey: the warm sun and grade turn a neutral grey brown
    tile: ['#925c4b', '#9a6653', '#88553f', '#946454', '#9b5f4d'],
    pantile: ['#98634f', '#a06d58', '#8e5d4c', '#966a55'],
    thatch: ['#9c8763', '#a89470', '#8e7a58', '#a08a62']
  };
  const TIMBER = ['#5b4632', '#4f3d2c', '#634d37'];
  const PLASTER = ['#e6dcc3', '#e9e0ca', '#e1d6bb'];
  const SHUT = ['#4f6e4a', '#6b4a2b', '#4a6470', '#7a3b2e', '#5d5a4c', '#6e5a40'];
  const DOOR = ['#5b3a22', '#4e5e4a', '#5a4632', '#6b3b2a', '#45545e'];
  const GLASS = '#26323a', QUOIN = { ardennes: '#b8b2a4', valley: '#d3cbb7', bocage: '#cdbfa3', brabant: '#d8cfba', flanders: '#c9c2b2', marsh: '#c9c2b2', default: '#cdbfa3' };
  const BLUESTONE = '#6c7176', TAR = '#4a463f';
  const SHOP = ['#3f4a3c', '#5b3a2a', '#2f3d48', '#6b5a3a', '#4a3a30', '#5a4a52'];          // shopfronts' paint
  const CANVAS = [['#d9cfb8', '#8a3a30'], ['#d9cfb8', '#3e5a48'], ['#cfc4a8', '#5a5040'], ['#d6ccb4', '#d6ccb4']];   // awnings' stripes

  // the region decides the mix (owner's references; docs/MAP_SCENERY.md for the regions themselves)
  const MIX = {
    ardennes: { wall: [['rubble', 7], ['white', 3]], upper: 0.12, cover: [['slate', 8.5], ['thatch', 1.5]], shape: [['gable', 6], ['half', 2.5], ['hip', 1.5]],
      thatchShape: [['gable', 5], ['half', 5]], storeys: [[1, 2], [1.5, 5], [2, 3]], lean: 0.35, stair: 0.15, shutters: 0.5, dormer: 0.7 },
    valley: { wall: [['rubble', 6], ['white', 3], ['brick', 1]], upper: 0.4, cover: [['slate', 6], ['tile', 4]], shape: [['gable', 5], ['half', 3.5], ['hip', 1.5]],
      thatchShape: [['half', 1]], storeys: [[1, 1.5], [1.5, 3.5], [2, 5]], lean: 0.3, stair: 0.35, shutters: 0.6, dormer: 0.6 },
    flanders: { wall: [['brick', 7], ['white', 3]], upper: 0, cover: [['pantile', 7.5], ['thatch', 2.5]], shape: [['gable', 4], ['step', 3.5], ['bell', 2.5]],
      thatchShape: [['hip', 6], ['half', 4]], storeys: [[1, 3], [1.5, 4], [2, 3]], lean: 0.25, stair: 0, shutters: 0.35, dormer: 0.5 },
    marsh: { wall: [['white', 6], ['brick', 4]], upper: 0, cover: [['thatch', 6.5], ['pantile', 3.5]], shape: [['gable', 7], ['half', 3]],
      thatchShape: [['hip', 6], ['half', 4]], storeys: [[1, 7], [1.5, 3]], lean: 0.4, stair: 0, shutters: 0.3, dormer: 0.3 },
    bocage: { wall: [['white', 5.5], ['rubble', 2.5], ['timber', 2]], upper: 0.25, cover: [['thatch', 4.5], ['tile', 4], ['slate', 1.5]], shape: [['gable', 6], ['half', 4]],
      thatchShape: [['gable', 4], ['half', 6]], storeys: [[1, 4], [1.5, 4.5], [2, 1.5]], lean: 0.45, stair: 0.15, shutters: 0.45, dormer: 0.5 },
    brabant: { wall: [['white', 4.5], ['brick', 3.5], ['timber', 2]], upper: 0.25, cover: [['tile', 6], ['thatch', 3], ['slate', 1]], shape: [['half', 4.5], ['gable', 4], ['hip', 1.5]],
      thatchShape: [['half', 6], ['hip', 4]], storeys: [[1, 3], [1.5, 4], [2, 3]], lean: 0.35, stair: 0.1, shutters: 0.5, dormer: 0.55 }
  };
  MIX.default = { wall: [['white', 4.5], ['rubble', 3], ['brick', 2.5]], upper: 0.15, cover: [['tile', 5], ['thatch', 3], ['slate', 2]], shape: [['gable', 6], ['half', 4]],
    thatchShape: [['half', 6], ['hip', 4]], storeys: [[1, 3], [1.5, 4], [2, 3]], lean: 0.35, stair: 0.1, shutters: 0.5, dormer: 0.5 };

  // ---------- 4. The geometry accumulator ----------
  // Triangles with one colour per vertex; 'want' is the outward direction: the winding is flipped to face it, so no
  // piece is ever culled by a wrong winding. The ground-contact shade (ao) darkens the walls towards the ground.
  function Acc(ao) { this.p = []; this.c = []; this.ao = ao !== false; }
  Acc.prototype.tri = function (a, b, c, col, want) {
    if (want) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      if (nx * want[0] + ny * want[1] + nz * want[2] < 0) { const t = b; b = c; c = t; }
    }
    const P = this.p, C = this.c;
    P.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    const E = this.eave;                                                     // villages v4: the walls darker under the eaves
    for (const v of [a, b, c]) { let k = this.ao ? 0.7 + 0.3 * sstep(-0.4, 1.3, v[1]) : 1; if (E) k *= 1 - 0.17 * sstep(E - 1.3, E, v[1]) * (1 - 0.5 * sstep(E, E + 1, v[1])); C.push(col[0] * k, col[1] * k, col[2] * k); }
  };
  Acc.prototype.quad = function (a, b, c, d, col, want) { this.tri(a, b, c, col, want); this.tri(a, c, d, col, want); };
  Acc.prototype.geometry = function () {
    const P = new Float32Array(this.p), C = new Float32Array(this.c), N = new Float32Array(P.length);
    for (let i = 0; i < P.length; i += 9) {
      const ux = P[i + 3] - P[i], uy = P[i + 4] - P[i + 1], uz = P[i + 5] - P[i + 2], vx = P[i + 6] - P[i], vy = P[i + 7] - P[i + 1], vz = P[i + 8] - P[i + 2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      for (let j = 0; j < 9; j += 3) { N[i + j] = nx; N[i + j + 1] = ny; N[i + j + 2] = nz; }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    g.computeBoundingSphere(); g.userData.triangles = P.length / 9;
    return g;
  };
  // a box in the house's frame (x0..x1, y0..y1, z0..z1); no bottom face unless asked
  function boxL(A, x0, x1, y0, y1, z0, z1, col, bottom) {
    const p = (x, y, z) => [x, y, z];
    A.quad(p(x0, y1, z0), p(x1, y1, z0), p(x1, y1, z1), p(x0, y1, z1), col, [0, 1, 0]);
    A.quad(p(x0, y0, z1), p(x1, y0, z1), p(x1, y1, z1), p(x0, y1, z1), col, [0, 0, 1]);
    A.quad(p(x0, y0, z0), p(x1, y0, z0), p(x1, y1, z0), p(x0, y1, z0), col, [0, 0, -1]);
    A.quad(p(x1, y0, z0), p(x1, y0, z1), p(x1, y1, z1), p(x1, y1, z0), col, [1, 0, 0]);
    A.quad(p(x0, y0, z0), p(x0, y0, z1), p(x0, y1, z1), p(x0, y1, z0), col, [-1, 0, 0]);
    if (bottom) A.quad(p(x0, y0, z0), p(x1, y0, z0), p(x1, y0, z1), p(x0, y0, z1), col, [0, -1, 0]);
  }
  // a prism along a segment, its upper half rounded (ridge and hip caps, rolls)
  function capAlong(A, p0, p1, r, col, sides, full, drop) {
    const ax = p1[0] - p0[0], ay = p1[1] - p0[1], az = p1[2] - p0[2], al = Math.hypot(ax, ay, az) || 1;
    const a = [ax / al, ay / al, az / al];
    let h = [a[2], 0, -a[0]]; const hl = Math.hypot(h[0], h[2]) || 1; h = [h[0] / hl, 0, h[2] / hl];
    const u = [h[1] * a[2] - h[2] * a[1], h[2] * a[0] - h[0] * a[2], h[0] * a[1] - h[1] * a[0]];
    if (u[1] < 0) { u[0] = -u[0]; u[1] = -u[1]; u[2] = -u[2]; }
    const n = sides || 4, ring = [], dr = drop || 0.15, a0 = full ? 0 : -dr, a1 = full ? Math.PI * 2 : Math.PI + dr;   // drop: how far the sides come down (to meet the slopes)
    for (let i = 0; i <= n; i++) { const t = lerp(a0, a1, i / n); ring.push([h[0] * Math.cos(t) + u[0] * Math.sin(t), h[1] * Math.cos(t) + u[1] * Math.sin(t), h[2] * Math.cos(t) + u[2] * Math.sin(t)]); }
    const P = (p, d) => [p[0] + d[0] * r, p[1] + d[1] * r, p[2] + d[2] * r];
    for (let i = 0; i < n; i++) {
      const d0 = ring[i], d1 = ring[i + 1], m = [(d0[0] + d1[0]) / 2, (d0[1] + d1[1]) / 2, (d0[2] + d1[2]) / 2];
      A.quad(P(p0, d0), P(p1, d0), P(p1, d1), P(p0, d1), col, m);
    }
    for (const [p, w] of [[p0, [-a[0], -a[1], -a[2]]], [p1, a]]) for (let i = 0; i < n; i++) A.tri(p, P(p, ring[i]), P(p, ring[i + 1]), col, w);
  }

  // ---------- 5. Faces: a wall plane with its own (u, v, d) frame ----------
  // u along the wall (right as seen from outside), v up (local y), d out of the wall.
  function face(ox, oz, ux, uz, w) { return { ox, oz, ux, uz, nx: -uz, nz: ux, w }; }   // outward normal = U x up = (-uz, ux)
  const FP = (F, u, v, d) => [F.ox + F.ux * u + F.nx * d, v, F.oz + F.uz * u + F.nz * d];
  function fquad(A, F, u0, v0, u1, v1, d, col) { A.quad(FP(F, u0, v0, d), FP(F, u1, v0, d), FP(F, u1, v1, d), FP(F, u0, v1, d), col, [F.nx, 0, F.nz]); }
  function fbox(A, F, u0, v0, u1, v1, d0, d1, col, bottom) {          // a block standing out of the wall from d0 to d1
    const N = [F.nx, 0, F.nz], U = [F.ux, 0, F.uz];
    A.quad(FP(F, u0, v0, d1), FP(F, u1, v0, d1), FP(F, u1, v1, d1), FP(F, u0, v1, d1), col, N);
    A.quad(FP(F, u0, v1, d0), FP(F, u1, v1, d0), FP(F, u1, v1, d1), FP(F, u0, v1, d1), col, [0, 1, 0]);
    A.quad(FP(F, u0, v0, d0), FP(F, u0, v1, d0), FP(F, u0, v1, d1), FP(F, u0, v0, d1), col, [-U[0], 0, -U[2]]);
    A.quad(FP(F, u1, v0, d0), FP(F, u1, v1, d0), FP(F, u1, v1, d1), FP(F, u1, v0, d1), col, U);
    if (bottom) A.quad(FP(F, u0, v0, d0), FP(F, u1, v0, d0), FP(F, u1, v0, d1), FP(F, u0, v0, d1), col, [0, -1, 0]);
  }
  function fbeam(A, F, ua, va, ub, vb, wd, d0, d1, col) {                // a beam in the wall plane between two points
    const du = ub - ua, dv = vb - va, l = Math.hypot(du, dv) || 1, pu = -dv / l * wd / 2, pv = du / l * wd / 2;
    const c = [[ua - pu, va - pv], [ub - pu, vb - pv], [ub + pu, vb + pv], [ua + pu, va + pv]];
    A.quad(FP(F, c[0][0], c[0][1], d1), FP(F, c[1][0], c[1][1], d1), FP(F, c[2][0], c[2][1], d1), FP(F, c[3][0], c[3][1], d1), col, [F.nx, 0, F.nz]);
    for (let i = 0; i < 4; i++) { const a = c[i], b = c[(i + 1) % 4], mu = (a[0] + b[0]) / 2 - (ua + ub) / 2, mv = (a[1] + b[1]) / 2 - (va + vb) / 2;
      A.quad(FP(F, a[0], a[1], d0), FP(F, b[0], b[1], d0), FP(F, b[0], b[1], d1), FP(F, a[0], a[1], d1), col, [F.ux * mu, mv, F.uz * mu]); }
  }
  // one rubble stone: four jittered corners on the mortar, a flat face standing out, tilted a little, and four
  // bevels round it (ten triangles): the face takes the light as a whole, the bevels draw its outline
  function stone(A, F, u0, v0, u1, v1, d, col, r, soft) {
    const w = u1 - u0, h = v1 - v0, j = Math.min(w, h) * (soft ? 0.12 : 0.2), b = Math.min(w, h) * (soft ? 0.08 + r() * 0.06 : 0.16 + r() * 0.1);
    const c = [[u0 + r() * j, v0 + r() * j], [u1 - r() * j, v0 + r() * j], [u1 - r() * j, v1 - r() * j], [u0 + r() * j, v1 - r() * j]];
    const mu = (u0 + u1) / 2, mv = (v0 + v1) / 2, N = [F.nx, 0, F.nz], tu = (r() - 0.5) * d * (soft ? 0.35 : 0.6), tv = (r() - 0.25) * d * (soft ? 0.45 : 0.7);
    const q = c.map(([u, v]) => FP(F, u, v, 0.003));
    const f = c.map(([u, v]) => { const iu = u + Math.sign(mu - u) * b, iv = v + Math.sign(mv - v) * b * 0.8;
      return FP(F, iu, iv, d + (iu - mu) / w * tu + (iv - mv) / h * tv); });
    A.quad(f[0], f[1], f[2], f[3], col, N);
    const e = mul(col, soft ? 0.9 : 0.86);
    for (let i = 0; i < 4; i++) { const k = (i + 1) % 4; A.quad(q[i], q[k], f[k], f[i], i === 2 ? mul(col, 1.04) : e, N); }
  }
  // free stretches of a course [v0, v1] between u0 and u1, round the holes
  function freeSpans(u0, u1, v0, v1, holes) {
    let spans = [[u0, u1]];
    for (const h of holes) {
      if (h.v1 <= v0 || h.v0 >= v1) continue;
      const out = [];
      for (const [a, b] of spans) { if (h.u1 <= a || h.u0 >= b) { out.push([a, b]); continue; } if (h.u0 > a) out.push([a, h.u0]); if (h.u1 < b) out.push([h.u1, b]); }
      spans = out;
    }
    return spans.filter(([a, b]) => b - a > 0.08);
  }
  // fill a wall with courses of stones or bricks. topAt(u): the highest v there (gables, broken ruins); mask(u, v):
  // where the stones show (whitewash fallen off)
  function courses(A, F, r, o) {
    const { u0, u1, v0, v1, holes = [], topAt, mask } = o;
    let v = v0, row = 0;
    const gu = o.gap, gv = o.gapv;
    while (v < v1 - 0.05) {
      const foot = o.base && row === 0 && v0 < 0;                                // a footing course of big stones (houses v3)
      const ch = o.kind === 'brick' ? o.ch[0] : foot ? lerp(0.58, 0.72, r()) : lerp(o.ch[0], o.ch[1], r());
      const cv0 = v, cv1 = Math.min(v1, v + ch);
      for (const [a, b] of freeSpans(u0, u1, cv0, cv1, holes)) {
        let u = a;
        if (o.kind === 'brick') { const L = o.len[0], off = (row % 2) * L / 2; u = a - ((a - u0 + off) % L + L) % L; }   // bonded: every other course offset by half a brick
        else u = a - r() * 0.15;
        while (u < b - 0.02) {
          const L = o.kind === 'brick' ? o.len[0] : foot ? lerp(0.55, 1.1, r()) : lerp(o.len[0], o.len[1], r());
          let s0 = Math.max(a, u) + gu / 2, s1 = Math.min(b, u + L) - gu / 2;
          u += L;
          if (s1 - s0 < 0.07) continue;
          let t0 = cv0 + gv / 2, t1 = cv1 - gv / 2;
          if (o.kind !== 'brick') { const sh = (cv1 - cv0) * (o.tight ? 0.1 : 0.22); t0 += r() * sh; t1 -= r() * sh; }
          if (topAt) { const tp = Math.min(topAt(s0), topAt(s1)) - gv / 2; if (tp < t1) t1 = tp; }
          if (t1 - t0 < 0.06) continue;
          if (mask && !mask((s0 + s1) / 2, (t0 + t1) / 2)) continue;
          const col = vary(lin(o.pal[Math.floor(r() * o.pal.length)]), r, o.vary || 0.07);
          if (o.kind === 'brick') {
            const d = o.d[0] + r() * (o.d[1] - o.d[0]);
            A.quad(FP(F, s0, t0, d + r() * 0.008), FP(F, s1, t0, d + r() * 0.008), FP(F, s1, t1, d), FP(F, s0, t1, d), col, [F.nx, 0, F.nz]);
          } else if (!foot && t1 - t0 > 0.24 && s1 - s0 < (o.soft ? 0.95 : 0.62) && r() < (o.soft ? 0.35 : 0.3)) {   // two small stones stacked: the courses do not run through
            const tm = lerp(t0, t1, 0.4 + r() * 0.2), sm = lerp(s0, s1, 0.35 + r() * 0.3);
            stone(A, F, s0, t0, s1, tm - gv / 2, lerp(o.d[0], o.d[1], r()), col, r, o.soft);
            const c2 = vary(lin(o.pal[Math.floor(r() * o.pal.length)]), r, o.vary || 0.07);
            if (o.soft && sm - s0 > 0.16 && s1 - sm > 0.16) {                             // and the upper one split in two (no hole beside it)
              stone(A, F, s0, tm + gv / 2, sm - gu / 2, t1, lerp(o.d[0], o.d[1], r()), c2, r, true);
              stone(A, F, sm + gu / 2, tm + gv / 2, s1, t1, lerp(o.d[0], o.d[1], r()), vary(c2, r, 0.05), r, true);
            } else stone(A, F, o.soft ? s0 : sm, tm + gv / 2, s1, t1, lerp(o.d[0], o.d[1], r()), c2, r, o.soft);
          } else stone(A, F, s0, t0, s1, t1, lerp(o.d[0], o.d[1], r()), col, r, o.soft);
        }
      }
      v = cv1; row++;
    }
  }

  // ---------- 6. The plan: what this house is (cheap, cached; both levels of detail use it) ----------
  const PLANS = new Map();
  let LV = null;
  function townNear(x, y) {
    const pl = (LV && LV.places) || (window.WALK_OPEN && WALK_OPEN.mon1 && WALK_OPEN.mon1.places) || [];
    for (const p of pl) if (p.k === 'town' && Math.hypot(p.x - x, p.y - y) < (p.r || 25) + 10) return true;
    return false;
  }
  function plan(o, kind, region, Lx, Lz, ctx) {
    const seed = seedOf(o), key = seed + ':' + kind;
    if (PLANS.has(key)) return PLANS.get(key);
    const r = rng(seed), reg = MIX[region] ? region : 'default', M = MIX[reg];
    const town = LV && LV.world ? townNear(o.x, o.y) : false;
    const P = { kind, Lx, Lz, region: reg, seed, town, openings: [[], [], [], []] };
    P.stone = STONE[reg] || STONE.default;
    P.quoin = QUOIN[reg] || QUOIN.default;
    let X = Lx / 2, Z = Lz / 2, cx = 0, cz = 0;
    if (kind === 'ruin') {
      Object.assign(P, { wall: 'rubble', upper: 'rubble', storeys: 1, top: 2.4, body: { cx, cz, X, Z }, cover: null });
      PLANS.set(key, P); return P;
    }
    const barn = kind === 'barn', big = kind === 'church';
    if (kind === 'church') { churchPlan(P, r, ctx); PLANS.set(key, P); return P; }   // villages v4: a real church
    if (ctx) { townPlan(P, r, ctx); PLANS.set(key, P); return P; }            // a house of a terrace (link())
    // walls
    let wall = barn ? pickW(r, reg === 'flanders' || reg === 'marsh' || reg === 'brabant' ? [['boards', 5], ['brick', 3], ['white', 1]] : reg === 'ardennes' || reg === 'valley' ? [['rubble', 6], ['boards', 4]] : [['boards', 5], ['rubble', 3], ['timber', 2]])
      : pickW(r, M.wall);
    let storeys = barn ? 1 : pickW(r, M.storeys);
    if (town && !barn) storeys = Math.max(storeys, r() < 0.6 ? 2 : 1.5);
    if (big) storeys = 2;
    if (Lz < 4.2 && storeys > 1.5 && !town) storeys = 1.5;
    if (Lx * Lz < 22 && !town) storeys = Math.min(storeys, 1.5);
    let upper = wall;
    if (storeys === 2 && wall === 'rubble' && r() < M.upper) upper = 'timber';
    if (wall === 'timber') { if (storeys === 2 && !barn) wall = reg === 'bocage' || reg === 'brabant' ? (r() < 0.5 ? 'white' : 'rubble') : 'rubble'; upper = 'timber'; }
    // roof
    let cover = barn ? pickW(r, reg === 'ardennes' ? [['slate', 7], ['thatch', 3]] : reg === 'valley' ? [['slate', 5], ['tile', 5]] : [['thatch', 5], ['tile', 3], ['pantile', reg === 'flanders' || reg === 'marsh' ? 4 : 0]]) : pickW(r, M.cover);
    if (town && cover === 'thatch') cover = reg === 'flanders' || reg === 'marsh' ? 'pantile' : reg === 'ardennes' ? 'slate' : 'tile';
    if (town && (cover === 'pantile' || cover === 'tile') && r() < 0.35) cover = 'slate';        // towns: a slate roof among the tiles (reference: the town street)
    let shape = pickW(r, cover === 'thatch' ? M.thatchShape : M.shape);
    if ((shape === 'step' || shape === 'bell') && (wall !== 'brick' || barn)) shape = 'gable';
    if (barn && r() < 0.5 && shape === 'gable') shape = 'half';
    if (shape === 'hip' && (barn || Lx / Lz < 1.45)) shape = cover === 'thatch' || barn ? 'half' : 'gable';   // no pyramid on a squarish house or a barn (houses v3)
    const pitch = cover === 'thatch' ? 52 : cover === 'slate' ? 50 + r() * 4 : cover === 'pantile' ? 44 : 47 + r() * 3;   // villages v4: steeper, as in the concept art
    // lean-to at one gable end, outside stairs along the front: both inside the footprint
    let lean = null, stair = null;
    if (!barn && !big && Lx >= 6.8 && storeys <= 1.5 && r() < M.lean) {
      const lw = clamp(Lx * 0.26, 1.7, 2.4), side = r() < 0.5 ? -1 : 1;
      lean = { side, w: lw, mat: pickW(r, [['boards', 5], [wall === 'brick' ? 'brick' : 'rubble', 5]]) };
      X = (Lx - lw) / 2; cx = -side * lw / 2;
    }
    if (!barn && storeys === 2 && Lz >= 4.4 && Lx >= 6.2 && !lean && r() < M.stair) {
      stair = { dir: r() < 0.5 ? -1 : 1 };
      Z = (Lz - 1.0) / 2; cz = -0.5;
    }
    const top = barn ? 3.7 + r() * 0.6 : storeys === 1 ? 2.55 + r() * 0.3 : storeys === 1.5 ? 3.35 + r() * 0.25 : 4.85 + r() * 0.35;
    const rh = Z * Math.tan(pitch * Math.PI / 180) * (barn ? 1.12 : 1);
    const k = rh / Z;
    const ov = cover === 'thatch' ? 0.5 : 0.44;
    const parapet = shape === 'step' || shape === 'bell';
    const hk = shape === 'half' ? 0.5 + r() * 0.12 : shape === 'hip' ? 0 : 1;
    const ys = top + rh * hk;
    P.body = { cx, cz, X, Z };
    Object.assign(P, { wall, upper, storeys, cover, shape, pitch, top, rh, k, ov, ovg: parapet ? -0.18 : (cover === 'thatch' ? 0.45 : 0.38), ys, k2: shape === 'half' ? k * 1.15 : k, parapet, lean, stair, barn, big });
    P.split = storeys === 2 ? 2.55 : top;                                    // where the upper storey's material starts
    if (barn && wall === 'boards') { P.wall = reg === 'flanders' || reg === 'marsh' ? 'brick' : 'rubble'; P.upper = 'boards'; P.split = 0.75; }   // boards on a masonry plinth
    // colours of this house
    P.coverPal = COVER[cover];
    P.coverBase = lin(pick(r, COVER[cover]));
    P.white = pick(r, WHITE);
    P.frame = wall === 'brick' || wall === 'white' || town ? (r() < 0.75 ? '#e6e0d0' : '#5d4a36') : pick(r, ['#5d4a36', '#6b5640', '#e6e0d0']);
    P.shutter = !barn && r() < M.shutters ? pick(r, SHUT) : null;
    P.door = pick(r, DOOR);
    P.timber = pick(r, TIMBER);
    P.plaster = pick(r, PLASTER);
    P.tar = (reg === 'flanders' || reg === 'marsh') && wall !== 'rubble' && r() < 0.7;
    // openings, per face: 0 front (+z), 1 back (-z), 2 right gable (+x), 3 left gable (-x)
    const W = 2 * X, floors = storeys === 2 ? [0, 2.55] : [0];
    if (barn) {
      const cw = Math.min(3.0, W * 0.38), chh = Math.min(3.0, top - 0.35);
      P.openings[0].push({ t: 'cart', uc: (r() - 0.5) * Math.max(0, W - cw - 2) * 0.6, vb: 0, w: cw, h: chh });
      const sd = W / 2 - 0.9; if (sd > cw / 2 + 0.8) P.openings[0].push({ t: 'door', uc: (r() < 0.5 ? -1 : 1) * sd, vb: 0, w: 0.9, h: 1.85 });
      if (r() < 0.6) P.openings[1].push({ t: 'cart', uc: 0, vb: 0, w: cw * 0.9, h: chh * 0.9 });
      for (const f of [2, 3]) if (r() < 0.7) P.openings[f].push({ t: 'vent', uc: 0, vb: top + 0.3, w: 0.5, h: 0.6 });
    } else {
      const nb = Math.max(1, Math.round((W - 0.4) / 2.05)), bay = W / nb;
      const doorBay = nb === 1 ? 0 : nb === 2 ? (r() < 0.5 ? 0 : 1) : Math.floor(nb / 2) + (r() < 0.3 ? -1 : 0);
      const small = storeys === 1 && !town, ww = small ? 0.68 : town ? 0.82 : 0.76, wh = small ? 0.86 : storeys === 2 ? 1.2 : 1.0;
      for (let i = 0; i < nb; i++) {
        const uc = -X + bay * (i + 0.5) + (nb > 1 ? (r() - 0.5) * 0.12 : 0);
        if (i === doorBay) {
          const dt = pickW(r, wall === 'brick' && town ? [['panel', 6], ['plank', 2]] : [['plank', 5], ['stable', 3], ['panel', 1]]);
          P.openings[0].push({ t: 'door', st: dt, uc: nb === 1 ? uc - 0.15 * X : uc, vb: 0, w: 0.95, h: 1.95, fan: town && wall === 'brick' });
        } else P.openings[0].push({ t: 'win', uc, vb: 0.92, w: ww, h: wh });
        if (storeys === 2 && !(stair && i === (stair.dir > 0 ? nb - 1 : 0))) P.openings[0].push({ t: 'win', uc, vb: 2.55 + 0.75, w: ww, h: wh * 0.95 });
        if (r() < 0.55 || nb === 1) P.openings[1].push({ t: 'win', uc: -uc, vb: 0.95, w: ww * 0.92, h: wh * 0.9 });
        if (storeys === 2 && r() < 0.6) P.openings[1].push({ t: 'win', uc: -uc, vb: 2.55 + 0.75, w: ww * 0.92, h: wh * 0.9 });
      }
      if (r() < 0.35 && nb > 1) { const o2 = P.openings[1].find(q => q.vb < 1.5); if (o2) { o2.t = 'door'; o2.st = 'plank'; o2.vb = 0; o2.w = 0.85; o2.h = 1.85; } }
      for (const f of [2, 3]) {
        if (lean && (f === 2 ? 1 : -1) === lean.side) continue;
        if (2 * Z >= 4 && r() < 0.55) P.openings[f].push({ t: 'win', uc: (r() - 0.5) * 0.6, vb: 0.95, w: ww * 0.9, h: wh * 0.85 });
        if (storeys === 2 && r() < 0.7) P.openings[f].push({ t: 'win', uc: 0, vb: 3.3, w: ww * 0.85, h: wh * 0.8 });
        if (rh > 1.6 && r() < 0.7) P.openings[f].push({ t: 'attic', uc: 0, vb: top + Math.min(0.45, rh * 0.25), w: 0.5, h: 0.55 });
      }
      if (stair) {                                                           // the door at the head of the stairs
        const sx = stair.dir * (X - 0.75);
        P.openings[0] = P.openings[0].filter(q => Math.abs(q.uc - sx) > 1.1 || q.vb < 2);
        P.openings[0].push({ t: 'door', st: 'plank', uc: sx, vb: 2.55, w: 0.9, h: 1.9 });
        stair.x1 = sx - stair.dir * 0.5;                                     // the landing ends under the door
        stair.top = 2.55;
      }
    }
    // dormers (slate, tiles), one per two bays
    P.dormers = [];
    if (!barn && cover !== 'thatch' && !parapet && (storeys === 1.5 || storeys === 2 && r() < 0.35) && r() < M.dormer + 0.2) {
      const n = W >= 6.5 ? 2 : 1;
      for (let i = 0; i < n; i++) P.dormers.push({ x: cx + (n === 1 ? (r() - 0.5) * W * 0.2 : (i === 0 ? -1 : 1) * W * 0.22), w: 0.95 });
      if (r() < 0.4) P.dormersBack = true;
    }
    // the chimney: on the ridge near one gable, of stone or brick
    const xr = ridgeEnd(P);
    const cside = lean ? -lean.side : (r() < 0.5 ? -1 : 1);
    const cxp = barn ? null : cx + cside * Math.max(0, Math.min(xr - 0.5, X - 0.6));
    P.chimney = barn ? null : { x: cxp, z: cz + (cover === 'thatch' ? 0 : (r() - 0.5) * 0.3), w: 0.78, d: 0.95, h1: top + rh + 0.95 + r() * 0.45,   // villages v4: big chimneys, as in the concept art
      mat: wall === 'brick' || cover === 'thatch' || cover === 'pantile' ? 'brick' : 'stone' };
    P.ridge = top + rh;
    P.xr = xr;
    const env = gableEnv(P);                                                 // nothing may stand out of a gable's top
    for (const f of [2, 3]) P.openings[f] = P.openings[f].filter(q => q.vb + q.h + 0.35 < Math.min(env(q.uc - q.w / 2), env(q.uc + q.w / 2)));
    if (stair) {                                                             // nothing on the ground floor behind the stairs
      const a = Math.min(stair.dir * (X - 0.1), stair.dir * (X - 4.1)) - 0.5, b = Math.max(stair.dir * (X - 0.1), stair.dir * (X - 4.1)) + 0.5;
      const had = P.openings[0].some(q => q.t === 'door' && q.vb < 1);
      P.openings[0] = P.openings[0].filter(q => q.vb > 2 || q.uc + q.w / 2 < a || q.uc - q.w / 2 > b);
      if (had && !P.openings[0].some(q => q.t === 'door' && q.vb < 1)) P.openings[0].push({ t: 'door', st: 'plank', uc: -stair.dir * (X - 0.9), vb: 0, w: 0.95, h: 1.95 });
    }
    PLANS.set(key, P);
    return P;
  }
  function ridgeEnd(P) {                                                     // half length of the ridge, from the body's centre
    const { X, Z } = P.body;
    if (P.shape === 'hip') return Math.max(0.2, X - Z);
    if (P.shape === 'half') { const yc = P.ys - P.k2 * P.ovg; return Math.max(0.3, X + P.ovg - (P.top + P.rh - yc) / P.k2); }
    return X + P.ovg;
  }

  // ---------- 6b. A terraced town house (houses v3) ----------
  // link() found its party walls (a neighbour within 0.6 m along most of a face) and its street front (the free face
  // with the most open ground before it). Narrow and tall, turned to the street (reference: 9e_ref-town-street): a gable
  // front (stepped, bell or plain) when the street meets its short side, an eaves front with a cornice and dormers when
  // it meets its long side; a taller ground floor (a shop in some), string courses at the floors, dressed window
  // surrounds, a door up two steps. The party walls grow by half the gap to the neighbour, and the eaves and verges
  // stop at them, so a row reads as one continuous terrace whose roofs meet without clipping.
  const TOWN = {
    flanders: { wall: [['brick', 7], ['white', 3]], cover: [['pantile', 3.5], ['slate', 3], ['tile', 3.5]], gshape: [['step', 4], ['bell', 2], ['gable', 3]] },
    brabant: { wall: [['brick', 5], ['white', 4], ['rubble', 1]], cover: [['tile', 5], ['slate', 4], ['pantile', 1]], gshape: [['step', 3], ['bell', 1], ['gable', 5]] },
    valley: { wall: [['rubble', 4], ['white', 3], ['brick', 3]], cover: [['slate', 8], ['tile', 2]], gshape: [['gable', 7], ['step', 1.5]] },
    ardennes: { wall: [['rubble', 6], ['white', 3], ['brick', 1]], cover: [['slate', 9], ['tile', 1]], gshape: [['gable', 8], ['step', 1]] },
    bocage: { wall: [['white', 4], ['brick', 3], ['rubble', 3]], cover: [['tile', 5], ['slate', 5]], gshape: [['gable', 6], ['step', 2], ['bell', 1]] }
  };
  TOWN.marsh = TOWN.flanders; TOWN.default = TOWN.bocage;
  function townPlan(P, r, ctx) {
    const T = TOWN[P.region] || TOWN.default, { party, gap, street: s } = ctx;
    let X = P.Lx / 2, Z = P.Lz / 2, cx = 0, cz = 0;
    const ext = (f) => party[f] ? clamp((gap[f] - 0.02) / 2, 0, 0.15) : 0;   // the party wall closes half the slit
    { const e0 = ext(0), e1 = ext(1), e2 = ext(2), e3 = ext(3); Z += (e0 + e1) / 2; cz += (e0 - e1) / 2; X += (e2 + e3) / 2; cx += (e2 - e3) / 2; }
    const gableFront = s >= 2;
    const wall = pickW(r, T.wall);
    const nFull = pickW(r, gableFront ? [[2, 5], [3, 3]] : [[2, 5], [3, 3]]), attic = r() < (gableFront ? 0.3 : 0.55);
    const g0 = 2.95 + r() * 0.25, fh = 2.6 + r() * 0.2, floors = [0];
    for (let i = 1; i < nFull; i++) floors.push(g0 + fh * (i - 1));
    const top = g0 + fh * (nFull - 1) + (attic ? 0.95 : 0.3);
    const cover = pickW(r, T.cover);
    let shape = gableFront || party[2] || party[3] ? pickW(r, T.gshape) : 'gable';
    if (shape === 'bell' && !gableFront) shape = 'step';
    if ((shape === 'step' || shape === 'bell') && wall === 'rubble') shape = 'gable';
    const pitch = gableFront ? 50 + r() * 6 : cover === 'slate' ? 46 + r() * 6 : 44 + r() * 4;
    const rh = Z * Math.tan(pitch * Math.PI / 180), k = rh / Z, parapet = shape === 'step' || shape === 'bell';
    const ovg = parapet ? -0.18 : party[2] || party[3] ? 0.02 : 0.24;
    P.body = { cx, cz, X, Z };
    Object.assign(P, { wall, upper: wall, storeys: nFull + (attic ? 0.5 : 0), cover, shape, pitch, top, rh, k, ov: 0.3, ovS: { 1: party[0] ? 0 : 0.3, '-1': party[1] ? 0 : 0.3 },
      ovg, ys: top + rh, k2: k, parapet, lean: null, stair: null, barn: false, big: false, town: true, terrace: true, party, street: s, split: top, floors });
    P.coverPal = COVER[cover]; P.coverBase = lin(pick(r, COVER[cover]));
    P.white = pick(r, WHITE);
    P.frame = r() < 0.8 ? '#e6e0d0' : '#5d4a36';
    P.shutter = r() < (P.region === 'flanders' || P.region === 'marsh' ? 0.25 : 0.45) ? pick(r, SHUT) : null;
    P.door = pick(r, DOOR); P.timber = pick(r, TIMBER); P.plaster = pick(r, PLASTER);
    P.tar = false;
    P.dress = wall === 'brick' ? (r() < 0.6 ? 'frame' : 'brick') : wall === 'white' ? (r() < 0.5 ? 'frame' : 'plain') : 'stone';   // the window surrounds
    P.bands = floors.slice(1).map(y => y - 0.04);                               // string courses at the floors
    if (attic) P.bands.push(top - 0.95 + 0.1);
    P.cornice = !gableFront;
    P.shopC = pick(r, SHOP);
    // the street front
    const W = s < 2 ? 2 * X : 2 * Z, nb = gableFront ? (W < 5.5 ? 2 : 3) : clamp(Math.round(W / 2.0), 2, 5), bay = W / nb;
    const uOf = (i) => -W / 2 + bay * (i + 0.5), ww = clamp(bay * 0.46, 0.78, 0.98), wh = 1.45;
    const doorBay = gableFront ? (r() < 0.5 ? 0 : nb - 1) : nb % 2 ? (nb - 1) / 2 : nb / 2 - (r() < 0.5 ? 1 : 0);
    const O = P.openings[s];
    O.push({ t: 'door', st: wall === 'rubble' && r() < 0.5 ? 'plank' : 'panel', uc: uOf(doorBay), vb: 0.3, w: 1.0, h: 2.2, fan: r() < 0.5, steps: true });
    const lo = doorBay > (nb - 1) / 2 ? 0 : doorBay + 1, hi = doorBay > (nb - 1) / 2 ? doorBay - 1 : nb - 1;
    const shop = W >= 4.4 && hi >= lo && r() < 0.4;
    if (shop) O.push({ t: 'shop', uc: (uOf(lo) + uOf(hi)) / 2, vb: 0.4, w: (hi - lo + 1) * bay - 0.5, h: 2.05, awn: r() < 0.45 ? pick(r, CANVAS) : null });
    for (let i = 0; i < nb; i++) {
      if (i !== doorBay && !(shop && i >= lo && i <= hi)) O.push({ t: 'win', uc: uOf(i), vb: 0.95, w: ww, h: 1.4 });
      for (let f = 1; f < nFull; f++) O.push({ t: 'win', uc: uOf(i), vb: floors[f] + 0.8, w: ww, h: f === nFull - 1 ? wh * 0.92 : wh });
    }
    if (gableFront) {                                                           // the gable's own windows, and a hoist door or an oculus
      const ya = top + 0.3;
      if (nb >= 3 || W > 5) for (const sg of [-1, 1]) O.push({ t: 'win', uc: sg * W * 0.2, vb: ya, w: 0.72, h: 1.1 }); else O.push({ t: 'win', uc: 0, vb: ya, w: 0.75, h: 1.15 });
      O.push(r() < 0.5 ? { t: 'oculus', uc: 0, vb: ya + 1.75, w: 0.56, h: 0.56 } : { t: 'win', uc: 0, vb: ya + 1.65, w: 0.6, h: 0.9 });
    }
    // the back: fewer windows, a door to the yard
    const sb = s ^ 1, Ob = P.openings[sb];
    for (let i = 0; i < nb; i++) {
      if (i === nb - 1 - doorBay) Ob.push({ t: 'door', st: 'plank', uc: -uOf(i), vb: 0, w: 0.9, h: 1.95 });
      else if (r() < 0.7) Ob.push({ t: 'win', uc: -uOf(i), vb: 0.95, w: ww * 0.9, h: 1.2 });
      for (let f = 1; f < nFull; f++) if (r() < 0.65) Ob.push({ t: 'win', uc: -uOf(i), vb: floors[f] + 0.8, w: ww * 0.9, h: 1.25 });
    }
    if (gableFront) Ob.push({ t: 'win', uc: 0, vb: top + 0.3, w: 0.7, h: 1.0 });
    // an end of the row: windows on its free side
    for (let f = 0; f < 4; f++) {
      if (f === s || f === sb || party[f]) continue;
      const Wf = f < 2 ? 2 * X : 2 * Z, n = Math.max(1, Math.round((Wf - 1.5) / 2.6));
      for (let i = 0; i < n; i++) for (let fl = 0; fl < nFull; fl++) if (r() < 0.55) P.openings[f].push({ t: 'win', uc: -Wf / 2 + Wf * (i + 0.5) / n, vb: floors[fl] + (fl ? 0.8 : 0.95), w: 0.8, h: 1.3 });
      if (f >= 2) P.openings[f].push({ t: 'attic', uc: 0, vb: top + 0.4, w: 0.55, h: 0.65 });
    }
    // dormers on the street slope of an eaves front (slate and tiles)
    P.dormers = [];
    if (!gableFront && !parapet && cover !== 'pantile' && (attic || r() < 0.5)) {
      const n = Math.max(1, Math.round(nb / 2));
      for (let i = 0; i < n; i++) P.dormers.push({ x: cx + (s === 0 ? 1 : -1) * (-W / 2 + W * (i + 0.5) / n), w: 0.95 });
      P.dormerSz = s === 0 ? 1 : -1;
    }
    P.ridge = top + rh;
    P.xr = ridgeEnd(P);
    // the chimney: on a party gable (eaves fronts), on the ridge towards the back (gable fronts)
    const side = gableFront ? (s === 2 ? -1 : 1) : party[2] && !party[3] ? 1 : party[3] && !party[2] ? -1 : (r() < 0.5 ? -1 : 1);
    P.chimney = { x: cx + side * Math.max(0, X - (parapet ? 0.7 : gableFront ? 1.2 : 0.4)), z: cz, w: 0.62, d: gableFront ? 0.62 : 0.9, h1: top + rh + 0.7 + r() * 0.4, mat: wall === 'rubble' && cover === 'slate' ? 'stone' : 'brick' };
    const env = gableEnv(P);
    for (const f of [2, 3]) P.openings[f] = P.openings[f].filter(q => q.vb + q.h + 0.3 < Math.min(env(q.uc - q.w / 2 - 0.1), env(q.uc + q.w / 2 + 0.1)));
  }

  // ---------- 7. Building a house ----------
  // the gable's top edge: the wall under the roof, or the parapet's outline (stepped or bell gable)
  function gableEnv(P) {
    const { Z } = P.body, top = P.top, rh = P.rh;
    if (P.shape === 'step') {
      const n = Math.max(3, Math.round(rh / 0.6)), run = (Z - 0.3) / (n + 0.5), rise = rh / (n + 0.5);
      return (u) => { const a = Math.abs(u); if (a > Z) return top; const i = Math.min(n, Math.floor((Z - a) / run)); return top + 0.3 + (i + 1) * rise; };
    }
    if (P.shape === 'bell') {
      const nw = Math.min(0.85, Z * 0.36), H = top + rh + 0.55;
      return (u) => { const a = Math.abs(u); if (a <= nw) return H + nw * 0.55 * Math.sqrt(Math.max(0, 1 - (a / nw) ** 2)); const t = clamp((Z - a) / (Z - nw), 0, 1); return top + 0.35 + (H - 0.35 - top) * (t * t * (3 - 2 * t)); };
    }
    const ys = P.shape === 'half' ? P.ys : P.shape === 'hip' ? top : top + rh;
    return (u) => Math.min(top + rh * (1 - Math.abs(u) / Z), ys);
  }
  // the gable polygon (u, v) from the plinth to its top edge
  function gablePoly(P, vb) {
    const { Z } = P.body, env = gableEnv(P), pts = [[-Z, vb], [Z, vb]];
    const n = P.parapet ? 64 : 0;
    if (P.shape === 'step') {                                               // exact steps
      const top = P.top, rh = P.rh, ns = Math.max(3, Math.round(rh / 0.6)), run = (Z - 0.3) / (ns + 0.5), rise = rh / (ns + 0.5);
      const right = [[Z, top + 0.3 + rise]];
      for (let i = 1; i <= ns; i++) { const u = Z - i * run; right.push([u, top + 0.3 + i * rise], [u, top + 0.3 + (i + 1) * rise]); }
      for (const p of right) pts.push(p);
      for (let i = right.length - 1; i >= 0; i--) pts.push([-right[i][0], right[i][1]]);
      return pts;
    }
    if (n) { for (let i = 0; i <= n; i++) { const u = Z - 2 * Z * i / n; pts.push([u, env(u)]); } return pts; }
    if (P.shape === 'half') { const zs = Z * (1 - (P.ys - P.top) / P.rh); pts.push([Z, P.top], [zs, P.ys], [-zs, P.ys], [-Z, P.top]); return pts; }
    if (P.shape === 'hip') { pts.push([Z, P.top], [-Z, P.top]); return pts; }
    pts.push([Z, P.top], [0, P.top + P.rh], [-Z, P.top]); return pts;
  }
  // a flat polygon on a face; rects: rectangular holes [u0, u1, v0, v1] (the recessed openings, villages v4)
  function polyFace(A, F, poly, d, col, rects, back) {                    // back: the face looks into the house (a parapet's inner side)
    const hs = (rects || []).map((h) => Array.isArray(h[0]) ? h.slice().reverse() : [[h[0], h[2]], [h[0], h[3]], [h[1], h[3]], [h[1], h[2]]]);
    const all = poly.concat(...hs);
    const tris = THREE.ShapeUtils.triangulateShape(poly.map(p => new THREE.Vector2(p[0], p[1])), hs.map(h => h.map(p => new THREE.Vector2(p[0], p[1]))));
    for (const t of tris) A.tri(FP(F, all[t[0]][0], all[t[0]][1], d), FP(F, all[t[1]][0], all[t[1]][1], d), FP(F, all[t[2]][0], all[t[2]][1], d), col, back ? [-F.nx, 0, -F.nz] : [F.nx, 0, F.nz]);
  }
  // a rectangle less the holes that overlap it, as rectangles (wash cells, timber panels, boards round the recesses)
  function rectLess(u0, u1, v0, v1, holes) {
    const cut = [v0, v1];
    for (const h of holes) if (h.u1 > u0 && h.u0 < u1 && h.v1 > v0 && h.v0 < v1) { if (h.v0 > v0) cut.push(h.v0); if (h.v1 < v1) cut.push(h.v1); }
    cut.sort((a, b) => a - b);
    const out = [];
    for (let i = 0; i + 1 < cut.length; i++) { const a = cut[i], b = cut[i + 1]; if (b - a < 0.01) continue;
      let spans = [[u0, u1]];
      for (const h of holes) { if (h.v1 <= a + 1e-4 || h.v0 >= b - 1e-4) continue; const o = []; for (const [p, q] of spans) { if (h.u1 <= p || h.u0 >= q) { o.push([p, q]); continue; } if (h.u0 > p) o.push([p, h.u0]); if (h.u1 < q) o.push([h.u1, q]); } spans = o; }
      for (const [p, q] of spans) if (q - p > 0.01) out.push([p, q, a, b]); }
    return out;
  }

  function faces(P) {
    const { cx, cz, X, Z } = P.body;
    return [face(cx, cz + Z, 1, 0, 2 * X), face(cx, cz - Z, -1, 0, 2 * X), face(cx + X, cz, 0, -1, 2 * Z), face(cx - X, cz, 0, 1, 2 * Z)];
  }

  // windows and doors: the glazing sits on the wall, the frame and the surround stand out round it (the recess)
  function opening(A, F, P, q, mat, r, holes) {
    const { uc, vb, w, h } = q, u0 = uc - w / 2, u1 = uc + w / 2, v1 = vb + h;
    const frame = lin(P.frame), st = lin(P.quoin), dark = lin(GLASS);
    const sur = P.dress && q.t !== 'attic' && mat === P.wall ? P.dress : mat === 'rubble' ? 'stone' : mat === 'brick' ? 'brick' : mat === 'timber' || mat === 'boards' ? 'wood' : 'plain';
    if (q.t === 'shop') { shopfront(A, F, P, q, r, holes); return; }
    if (q.arch) { archOpening(A, F, P, q, mat, r, holes); return; }
    if (q.t === 'oculus') {                                                   // a round window in the gable: an octagon in a stone ring
      const R0 = w / 2, cv = vb + h / 2, ring = [], sc = vary(lin(P.wall === 'white' ? P.white : P.quoin), r, 0.04);
      for (let i = 0; i <= 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2; ring.push([uc + Math.cos(a) * R0, cv + Math.sin(a) * R0]); }
      for (let i = 0; i < 8; i++) A.tri(FP(F, uc, cv, 0.006), FP(F, ring[i][0], ring[i][1], 0.006), FP(F, ring[i + 1][0], ring[i + 1][1], 0.006), dark, [F.nx, 0, F.nz]);
      for (let i = 0; i < 8; i++) fbeam(A, F, ring[i][0], ring[i][1], ring[i + 1][0], ring[i + 1][1], 0.16, 0, 0.08, sc);
      fbox(A, F, uc - 0.02, vb + 0.04, uc + 0.02, vb + h - 0.04, 0, 0.03, frame); fbox(A, F, uc - R0 + 0.04, cv - 0.02, uc + R0 - 0.04, cv + 0.02, 0, 0.03, frame);
      holes.push({ u0: uc - R0 - 0.1, u1: uc + R0 + 0.1, v0: vb - 0.1, v1: vb + h + 0.1 });
      return;
    }
    let m = 0.06, mt = 0.08;
    // villages v4: a recessed opening (q.rec, its depth) sits back in the thickness of the wall, with its four reveals;
    // the wall's core has a hole there (buildGeometry), the surround stays on the face
    const z = q.rec ? -q.rec : 0;
    if (q.rec) {
      const vt = q.t === 'door' && q.fan ? v1 + 0.44 : v1, rc = mat === 'brick' ? mul(lin(BRICK.b[0]), 0.9) : mat === 'white' ? mul(lin(P.white), 0.86) : mat === 'timber' ? mul(lin(P.plaster), 0.86) : mat === 'boards' ? lin('#5f4c38') : mixc(lin(P.stone.m), lin(P.stone.s[0]), 0.5);
      const fu0 = u0 - (q.t === 'door' ? 0.07 : 0.055), fu1 = u1 + (q.t === 'door' ? 0.07 : 0.055);
      fquad(A, F, fu0, vb, fu1, vt, z - 0.004, mul(rc, 0.5));                                          // the back of the recess
      A.quad(FP(F, fu0, vb, z), FP(F, fu0, vt, z), FP(F, fu0, vt, 0.002), FP(F, fu0, vb, 0.002), mul(rc, 0.92), [F.ux, 0, F.uz]);
      A.quad(FP(F, fu1, vb, z), FP(F, fu1, vt, z), FP(F, fu1, vt, 0.002), FP(F, fu1, vb, 0.002), mul(rc, 0.92), [-F.ux, 0, -F.uz]);
      A.quad(FP(F, fu0, vt, z), FP(F, fu1, vt, z), FP(F, fu1, vt, 0.002), FP(F, fu0, vt, 0.002), mul(rc, 0.7), [0, -1, 0]);
      if (vb > 0.05) A.quad(FP(F, fu0, vb, z), FP(F, fu1, vb, z), FP(F, fu1, vb, 0.002), FP(F, fu0, vb, 0.002), mul(rc, 1.12), [0, 1, 0]);
    }
    if (q.t === 'win' || q.t === 'attic') {
      fquad(A, F, u0, vb, u1, v1, z + 0.006, dark);
      fquad(A, F, u0 + 0.04, lerp(vb, v1, 0.55), u1 - 0.04, v1 - 0.04, z + 0.008, mixc(dark, [0.5, 0.56, 0.6], 0.25));   // the sky in the upper panes
      const fw = 0.055;
      fbox(A, F, u0 - fw, vb, u0, v1, z, z + 0.05, frame); fbox(A, F, u1, vb, u1 + fw, v1, z, z + 0.05, frame);
      fbox(A, F, u0, v1 - fw, u1, v1, z, z + 0.05, frame); fbox(A, F, u0, vb, u1, vb + fw, z, z + 0.05, frame);
      if (q.t === 'win') {
        fbox(A, F, uc - 0.02, vb, uc + 0.02, v1, z, z + 0.03, frame);
        const nh = h > 1.05 ? 3 : 2; for (let i = 1; i < nh; i++) { const v = lerp(vb, v1, i / nh); fbox(A, F, u0, v - 0.018, u1, v + 0.018, z, z + 0.03, frame); }
      } else fbox(A, F, u0, (vb + v1) / 2 - 0.018, u1, (vb + v1) / 2 + 0.018, z, z + 0.03, frame);
    } else if (q.t === 'door') {
      const dc = lin(P.door);
      fquad(A, F, u0, vb, u1, v1, z + 0.004, mul(dc, 0.45));
      const np = Math.max(3, Math.round(w / 0.22)), pw = w / np;
      if (q.st === 'panel') {
        fquad(A, F, u0, vb, u1, v1, z + 0.02, dc);
        for (const [a, b] of [[0.12, 0.45], [0.55, 0.9]]) for (const s of [0, 1]) fbox(A, F, lerp(u0, u1, 0.1 + s * 0.45), lerp(vb, v1, a), lerp(u0, u1, 0.45 + s * 0.45), lerp(vb, v1, b), z + 0.02, z + 0.045, mul(dc, 1.12));
      } else for (let i = 0; i < np; i++) fquad(A, F, u0 + i * pw + 0.008, vb, u0 + (i + 1) * pw - 0.008, v1, z + 0.02, vary(dc, r, 0.08));
      if (q.st === 'stable') fbox(A, F, u0, lerp(vb, v1, 0.52), u1, lerp(vb, v1, 0.52) + 0.05, z + 0.02, z + 0.05, mul(dc, 0.8));
      if (q.st !== 'panel') for (const t of [0.2, 0.8]) fbox(A, F, u0 + 0.04, lerp(vb, v1, t), u1 - 0.12, lerp(vb, v1, t) + 0.05, z + 0.02, z + 0.04, lin('#2e2a26'));   // iron straps
      if (q.fan) { fquad(A, F, u0, v1 + 0.06, u1, v1 + 0.38, z + 0.006, dark); fbox(A, F, u0, v1, u1, v1 + 0.06, z, z + 0.05, frame); mt = 0.4; }
      fbox(A, F, u0 - 0.07, vb, u0, v1, z, z + 0.06, frame); fbox(A, F, u1, vb, u1 + 0.07, v1, z, z + 0.06, frame); fbox(A, F, u0 - 0.07, v1, u1 + 0.07, v1 + 0.07, z, z + 0.06, frame);
      if (q.steps) {                                                        // two steps up to a town door
        const sc = vary(lin(mat === 'brick' || P.region === 'valley' || P.region === 'ardennes' ? BLUESTONE : P.quoin), r, 0.05);
        fbox(A, F, u0 - 0.3, -0.3, u1 + 0.3, vb * 0.5, 0, 0.72, sc, false); fbox(A, F, u0 - 0.18, vb * 0.5, u1 + 0.18, vb, 0, 0.4, mul(sc, 1.06), false);
      } else if (vb < 0.1) fbox(A, F, u0 - 0.2, -0.3, u1 + 0.2, 0.1, 0, 0.42, vary(lin(mat === 'brick' ? BLUESTONE : P.quoin), r, 0.05), false);   // the step
    } else if (q.t === 'cart') {
      const wc = lin(P.timber), bd = vary(lin('#6a5238'), r, 0.06);
      fquad(A, F, u0, vb, u1, v1, 0.004, mul(bd, 0.4));
      const np = Math.max(6, Math.round(w / 0.26)), pw = w / np;
      for (let i = 0; i < np; i++) fquad(A, F, u0 + i * pw + 0.01, vb, u0 + (i + 1) * pw - 0.01, v1, 0.025, vary(bd, r, 0.1));
      for (const s of [0, 1]) { const a = lerp(u0, u1, s * 0.5), b = lerp(u0, u1, s * 0.5 + 0.5);
        fbox(A, F, a + 0.05, vb + 0.25, b - 0.05, vb + 0.38, 0.025, 0.06, wc); fbox(A, F, a + 0.05, v1 - 0.45, b - 0.05, v1 - 0.32, 0.025, 0.06, wc);
        fbeam(A, F, a + 0.15, vb + 0.38, b - 0.15, v1 - 0.45, 0.12, 0.025, 0.06, wc); }
      fbox(A, F, u0 - 0.04, vb + h / 2 - 0.02, u0 + 0.02, vb + h / 2 + 0.02, 0, 0.07, wc);
      fbox(A, F, u0 - 0.2, v1, u1 + 0.2, v1 + 0.28, 0, 0.14, sur === 'stone' && P.upper !== 'boards' ? vary(st, r, 0.05) : wc);   // the beam or stone over it
      holes.push({ u0: u0 - 0.24, u1: u1 + 0.24, v0: vb - 0.4, v1: v1 + 0.32 });
      return;
    } else if (q.t === 'vent') {
      for (let i = 0; i < 3; i++) fquad(A, F, uc - 0.04 + (i - 1) * 0.16, vb, uc + 0.04 + (i - 1) * 0.16, v1, 0.006, dark);
      holes.push({ u0: u0 - 0.05, u1: u1 + 0.05, v0: vb - 0.05, v1: v1 + 0.05 });
      return;
    }
    // the surround
    if (sur === 'stone') {
      const sc = () => vary(st, r, 0.05);
      fbox(A, F, u0 - 0.22, v1 + (q.fan ? 0.38 : 0), u1 + 0.22, v1 + (q.fan ? 0.38 : 0) + 0.24, 0, 0.1, sc());                        // lintel
      if (q.t !== 'door') fbox(A, F, u0 - 0.12, vb - 0.1, u1 + 0.12, vb, 0, 0.13, sc(), true);                                          // sill
      for (const s of [-1, 1]) { let v = vb, i = 0; const e = s < 0 ? u0 - 0.055 : u1 + 0.055;                                              // jambs
        while (v < v1 + (q.fan ? 0.38 : 0) - 0.05) { const bh = Math.min(lerp(0.28, 0.4, r()), v1 + (q.fan ? 0.38 : 0) - v), bw = i % 2 ? 0.2 : 0.3;
          fbox(A, F, s < 0 ? e - bw : e, v + 0.01, s < 0 ? e : e + bw, v + bh - 0.01, 0, 0.085, sc()); v += bh; i++; } }
      m = 0.4; mt = 0.27 + (q.fan ? 0.38 : 0);
    } else if (sur === 'brick') {
      const bc = mul(lin(pick(r, BRICK.b)), 0.82);                         // a flat arch of bricks on edge, a bluestone sill
      fbox(A, F, u0 - 0.14, v1 + (q.fan ? 0.38 : 0), u1 + 0.14, v1 + (q.fan ? 0.38 : 0) + 0.2, 0, 0.03, bc);
      const nv = Math.max(4, Math.round((w + 0.28) / 0.11));
      for (let i = 1; i < nv; i++) { const u = u0 - 0.14 + (w + 0.28) * i / nv; fbox(A, F, u - 0.008, v1 + (q.fan ? 0.38 : 0), u + 0.008, v1 + (q.fan ? 0.38 : 0) + 0.2, 0.03, 0.035, lin(BRICK.m)); }
      if (q.t !== 'door') fbox(A, F, u0 - 0.08, vb - 0.08, u1 + 0.08, vb, 0, 0.12, lin(BLUESTONE), true);
      m = 0.16; mt = 0.22 + (q.fan ? 0.38 : 0);
    } else if (sur === 'frame') {                                              // a dressed stone frame: jambs, a lintel with its keystone, a sill
      const sc = vary(lin(P.wall === 'white' ? '#d8d2c2' : P.quoin), r, 0.03), tp = v1 + (q.fan ? 0.38 : 0);
      fbox(A, F, u0 - 0.13, vb - 0.02, u0 - 0.055, tp, 0, 0.06, sc); fbox(A, F, u1 + 0.055, vb - 0.02, u1 + 0.13, tp, 0, 0.06, sc);
      fbox(A, F, u0 - 0.17, tp, u1 + 0.17, tp + 0.19, 0, 0.08, mul(sc, 1.03));
      fbox(A, F, uc - 0.09, tp - 0.05, uc + 0.09, tp + 0.27, 0, 0.11, mul(sc, 1.06));
      if (q.t !== 'door') fbox(A, F, u0 - 0.17, vb - 0.1, u1 + 0.17, vb, 0, 0.13, mul(sc, 0.97), true);
      m = 0.18; mt = 0.3 + (q.fan ? 0.38 : 0);
    } else if (sur === 'plain') {
      const pc = mul(lin(P.white), 0.9), tp = v1 + (q.fan ? 0.38 : 0);
      fbox(A, F, u0 - 0.15, vb - 0.06, u0 - 0.055, tp + 0.14, 0, 0.025, pc); fbox(A, F, u1 + 0.055, vb - 0.06, u1 + 0.15, tp + 0.14, 0, 0.025, pc);
      fbox(A, F, u0 - 0.055, tp + 0.055, u1 + 0.055, tp + 0.14, 0, 0.025, pc);
      if (q.t !== 'door') fbox(A, F, u0 - 0.1, vb - 0.08, u1 + 0.1, vb, 0, 0.11, vary(lin(P.quoin), r, 0.04), true);
      m = 0.16; mt = 0.15;
    } else { if (q.t !== 'door') fbox(A, F, u0 - 0.08, vb - 0.07, u1 + 0.08, vb, 0, 0.1, lin(P.timber), true); m = 0.08; mt = 0.08; }
    let hu0 = u0 - m, hu1 = u1 + m;
    if (P.shutter && q.t === 'win' && h > 0.8 && !(F.w < 3.6 && q.vb > 2)) {                          // shutters, open
      const sc = vary(lin(P.shutter), r, 0.05), sw = w / 2 + 0.02;
      for (const s of [-1, 1]) { const a = s < 0 ? u0 - m - sw : u1 + m, b = a + sw;
        fbox(A, F, a, vb - 0.02, b, v1 + 0.02, 0.06, 0.1, sc);
        for (const t of [0.18, 0.82]) fbox(A, F, a + 0.03, lerp(vb, v1, t) - 0.03, b - 0.03, lerp(vb, v1, t) + 0.03, 0.1, 0.12, mul(sc, 0.82)); }
      hu0 -= sw; hu1 += sw;
    }
    holes.push({ u0: hu0, u1: hu1, v0: vb - (q.t === 'door' ? 0.35 : 0.14), v1: v1 + mt });
  }

  // a shopfront on a town house's ground floor: pilasters, a stall riser, the glazing in small panes, a painted fascia
  // and its cornice; now and then a striped awning
  function shopfront(A, F, P, q, r, holes) {
    const { uc, vb, w, h } = q, u0 = uc - w / 2, u1 = uc + w / 2, v1 = vb + h, pc = vary(lin(P.shopC), r, 0.04), dark = lin(GLASS);
    fquad(A, F, u0, vb, u1, v1, 0.006, dark);
    fquad(A, F, u0 + 0.05, lerp(vb, v1, 0.5), u1 - 0.05, v1 - 0.05, 0.008, mixc(dark, [0.5, 0.56, 0.6], 0.22));
    fbox(A, F, u0 - 0.08, -0.3, u1 + 0.08, vb, 0, 0.14, pc, false);                                          // stall riser
    fbox(A, F, u0 - 0.04, vb - 0.06, u1 + 0.04, vb, 0, 0.2, mul(pc, 1.1), true);                            // its sill
    const n = Math.max(2, Math.round(w / 0.55));
    for (let i = 1; i < n; i++) { const u = lerp(u0, u1, i / n); fbox(A, F, u - 0.03, vb, u + 0.03, v1, 0, 0.07, pc); }
    for (const t of [0.42, 0.74]) fbox(A, F, u0, lerp(vb, v1, t) - 0.025, u1, lerp(vb, v1, t) + 0.025, 0, 0.05, pc);
    for (const s of [-1, 1]) { const a = s < 0 ? u0 - 0.2 : u1, b = s < 0 ? u0 : u1 + 0.2; fbox(A, F, a, -0.3, b, v1 + 0.1, 0, 0.13, mul(pc, 0.92)); }   // pilasters
    fbox(A, F, u0 - 0.24, v1, u1 + 0.24, v1 + 0.42, 0, 0.15, vary(pc, r, 0.03));                          // the fascia
    fbox(A, F, u0 - 0.3, v1 + 0.42, u1 + 0.3, v1 + 0.5, 0, 0.24, mul(pc, 0.8), true);                       // its cornice
    if (q.awn) {                                                               // a striped awning, out over the street
      const ns = Math.max(4, Math.round((w + 0.4) / 0.32)), ya = v1 + 0.38, yb = v1 - 0.25, d1 = 1.15;
      for (let i = 0; i < ns; i++) { const a = lerp(u0 - 0.2, u1 + 0.2, i / ns), b = lerp(u0 - 0.2, u1 + 0.2, (i + 1) / ns), c = lin(q.awn[i % 2]);
        A.quad(FP(F, a, ya, 0.2), FP(F, b, ya, 0.2), FP(F, b, yb, d1), FP(F, a, yb, d1), c, [F.nx * 0.5, 1, F.nz * 0.5]);
        A.quad(FP(F, a, yb, d1), FP(F, b, yb, d1), FP(F, b, yb - 0.22, d1 + 0.02), FP(F, a, yb - 0.22, d1 + 0.02), mul(c, 0.9), [F.nx, 0, F.nz]); }
    }
    holes.push({ u0: u0 - 0.26, u1: u1 + 0.26, v0: -0.4, v1: v1 + 0.52 });
  }

  // a wall face: core, then its material in the band [va, vb]
  function wallBand(A, F, P, mat, u0, u1, va, vb, holes, r, topAt, isGable) {
    if (mat === 'rubble') {
      courses(A, F, r, { kind: 'rubble', u0, u1, v0: va, v1: vb, holes, topAt, pal: P.stone.s, ch: [0.3, 0.52], len: [0.42, 1.05], gap: 0.03, gapv: 0.028, d: [0.03, 0.06], vary: 0.06, base: true, tight: true, soft: true });
    } else if (mat === 'brick') {
      courses(A, F, r, { kind: 'brick', u0, u1, v0: va, v1: vb, holes, topAt, pal: BRICK.b, ch: [0.14], len: [0.36], gap: 0.022, gapv: 0.022, d: [0.008, 0.016], vary: 0.05 });
    } else if (mat === 'white') {
      // the wash in big cells of slightly different white, then stone where it has fallen off (two or three patches)
      const wc = lin(P.white), cw = 1.1;
      for (let u = u0; u < u1 - 0.01; u += cw) for (let v = va; v < vb - 0.01; v += cw) {
        const a = u, b = Math.min(u1, u + cw), c = v, d = Math.min(vb, v + cw);
        if (topAt) { const t = Math.min(topAt(a), topAt(b)); if (t < d) continue; }
        const cc = vary(wc, r, 0.025);
        for (const [p0, p1, q0, q1] of rectLess(a, b, c, d, holes)) fquad(A, F, p0, q0, p1, q1, 0.004, cc);
      }
      const patches = [];
      const np = P.terrace ? 0 : Math.floor(r() * 2.6);
      const vmax = Math.min(vb, P.top) - 0.5;                                   // never above the eaves (hip ends, gables)
      if (vmax > va + 0.3) for (let i = 0; i < np; i++) patches.push([lerp(u0 + 0.5, u1 - 0.5, r()), r() < 0.7 ? lerp(va + 0.3, Math.min(vmax, va + 0.9), r()) : lerp(va + 0.3, vmax, r()), 0.22 + r() * 0.3]);
      if (!P.tar) for (const [pu, pv, pr] of patches) {                        // the mortar under the fallen wash
        const ring = []; for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; ring.push(FP(F, clamp(pu + Math.cos(a) * pr * 1.25 * (0.85 + r() * 0.3), u0, u1), clamp(pv + Math.sin(a) * pr * (0.85 + r() * 0.3), Math.max(va, -0.2), Math.min(vb, P.top)), 0.005)); }
        const cen = FP(F, pu, pv, 0.005), mc = mul(lin(P.stone.m), 1.25);
        for (let i = 0; i < 9; i++) A.tri(cen, ring[i], ring[(i + 1) % 9], mc, [F.nx, 0, F.nz]);
      }
      if (!P.tar) courses(A, F, r, { kind: 'rubble', u0, u1, v0: va, v1: vb, holes, topAt, pal: P.stone.s, ch: [0.2, 0.32], len: [0.26, 0.6], gap: 0.04, gapv: 0.035, d: [0.02, 0.05],
        mask: (u, v) => patches.some(([pu, pv, pr]) => (u - pu) ** 2 / (pr * 1.3) ** 2 + (v - pv) ** 2 / pr ** 2 < 1) });
    } else if (mat === 'timber') {
      timberBand(A, F, P, u0, u1, va, vb, holes, r, topAt, isGable);
    } else if (mat === 'boards') {
      const bc = lin(pick(r, ['#6f604c', '#665847', '#77654e', '#5f5444', '#6e5a44'])), bw = 0.27;   // weathered oak, greyer than paint
      for (let u = u0; u < u1 - 0.01; u += bw) {
        const a = u, b = Math.min(u1, u + bw); let t = vb;
        if (topAt) t = Math.min(topAt(a), topAt(b));
        if (t <= va + 0.05) continue;
        const free = freeSpans(a, b, va, t, holes); if (!free.length) { /* behind a door */ }
        // split round the holes vertically
        let segs = [[va, t]];
        for (const h of holes) if (h.u0 < b && h.u1 > a) { const out = []; for (const [p, q] of segs) { if (h.v1 <= p || h.v0 >= q) { out.push([p, q]); continue; } if (h.v0 > p) out.push([p, h.v0]); if (h.v1 < q) out.push([h.v1, q]); } segs = out; }
        const col = vary(bc, r, 0.09);
        for (const [p, q] of segs) if (q - p > 0.05) { fquad(A, F, a + 0.012, p, b - 0.012, q, 0.02, col); fbox(A, F, b - 0.03, p, b + 0.03, q, 0.02, 0.045, mul(col, 0.9)); }
      }
    }
  }
  function timberBand(A, F, P, u0, u1, va, vb, holes, r, topAt, isGable) {
    const tc = lin(P.timber), pc = lin(P.plaster), bw = 0.16;
    const T = (u) => topAt ? Math.min(vb, topAt(u)) : vb;
    // posts: the corners, the sides of the openings, and none further apart than 1.3 m
    const xs = [u0 + bw / 2, u1 - bw / 2];
    for (const h of holes) if (h.v1 > va && h.v0 < vb) { xs.push(h.u0 - bw / 2 + 0.06, h.u1 + bw / 2 - 0.06); }
    xs.sort((a, b) => a - b);
    const posts = [];
    for (let i = 0; i < xs.length; i++) {
      if (posts.length && xs[i] - posts[posts.length - 1] < 0.35) continue;
      if (posts.length) { const a = posts[posts.length - 1], n = Math.floor((xs[i] - a) / 1.3); for (let k = 1; k <= n; k++) posts.push(a + (xs[i] - a) * k / (n + 1)); }
      posts.push(xs[i]);
    }
    const inHole = (u, v) => holes.some(h => u > h.u0 && u < h.u1 && v > h.v0 && v < h.v1);
    const vm = lerp(va, Math.min(vb, va + 2.4), 0.45);
    // plaster panels with a slightly different tone each
    for (let i = 0; i + 1 < posts.length; i++) {
      const a = posts[i] + bw / 2, b = posts[i + 1] - bw / 2; if (b - a < 0.05) continue;
      for (const [c, d] of [[va + bw, vm - bw / 2], [vm + bw / 2, vb]]) {
        const tp = Math.min(T(a), T(b)); const dd = Math.min(d, tp); if (dd - c < 0.05) continue;
        const cc = vary(pc, r, 0.03);
        for (const [p0, p1, q0, q1] of rectLess(a, b, c, dd, holes)) fquad(A, F, p0, q0, p1, q1, 0.004, cc);
      }
    }
    for (const [p0, p1, q0, q1] of rectLess(u0, u1, va, va + bw, holes)) fquad(A, F, p0, q0, p1, q1, 0.004, pc);
    for (const p of posts) { const tp = T(p); if (tp - va < 0.2) continue; if (!holes.some(h => p > h.u0 + 0.1 && p < h.u1 - 0.1 && h.v1 > va && h.v0 < tp)) fbox(A, F, p - bw / 2, va, p + bw / 2, tp, 0, 0.05, vary(tc, r, 0.05)); }
    fbox(A, F, u0, va, u1, va + bw, 0, 0.055, vary(tc, r, 0.04));                              // sill beam
    if (!isGable) fbox(A, F, u0, vb - bw, u1, vb, 0, 0.055, vary(tc, r, 0.04));                  // wall plate
    for (let i = 0; i + 1 < posts.length; i++) {                                                // rails, not across the openings
      const a = posts[i] + bw / 2, b = posts[i + 1] - bw / 2; if (b - a < 0.1) continue;
      if (vm > Math.min(T(a), T(b)) - 0.1) continue;
      if (inHole((a + b) / 2, vm)) continue;
      fbox(A, F, a, vm - bw / 2, b, vm + bw / 2, 0, 0.045, vary(tc, r, 0.05));
    }
    // braces in the end bays
    for (const s of [0, 1]) {
      if (posts.length < 3) break;
      const pa = s ? posts[posts.length - 1] : posts[0], pb = s ? posts[posts.length - 2] : posts[1];
      const a = pa + (s ? -1 : 1) * bw / 2, b = pb - (s ? -1 : 1) * bw / 2; if (Math.abs(b - a) < 0.5) continue;
      if (inHole((a + b) / 2, (va + vm) / 2) || inHole((a + b) / 2, (vm + vb) / 2)) continue;
      const tp = Math.min(T(a), T(b)); if (tp - va < 1) continue;
      fbeam(A, F, a, va + bw, b, Math.min(vm, tp) - bw / 2, 0.14, 0, 0.045, vary(tc, r, 0.05));
    }
    if (isGable) {                                                          // the gable's own frame: a collar and a king post
      const vc = vb + 0.0; void vc;
    }
  }

  function quoins(A, P, r, holesF, vTop) {
    const { cx, cz, X, Z } = P.body, col = lin(P.quoin);
    let v = 0, i = 0;
    while (v < vTop - 0.15) {
      const h = Math.min(vTop - v, 0.27 + r() * 0.06), la = i % 2 ? 0.48 : 0.28, lb = i % 2 ? 0.28 : 0.48;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        if (P.party && (P.party[sz > 0 ? 0 : 1] || P.party[sx > 0 ? 2 : 3])) continue;   // no quoin against a neighbour
        const ex = cx + sx * X, ez = cz + sz * Z, c = vary(col, r, 0.06), pr = 0.055;
        boxL(A, sx > 0 ? ex - la : ex - pr, sx > 0 ? ex + pr : ex + la, v + 0.012, v + h - 0.012, sz > 0 ? ez - lb : ez - pr, sz > 0 ? ez + pr : ez + lb, c);
        // the holes on the two faces this block covers
        const fz = sz > 0 ? 0 : 1, fx = sx > 0 ? 2 : 3;
        const uz = sz > 0 ? sx * X : -sx * X;                                // u of the corner on the long face
        holesF[fz].push({ u0: uz > 0 ? uz - la - 0.03 : uz - 0.01, u1: uz > 0 ? uz + 0.01 : uz + la + 0.03, v0: v, v1: v + h });
        const ux = sx > 0 ? -sz * Z : sz * Z;                                // u of the corner on the gable face
        holesF[fx].push({ u0: ux > 0 ? ux - lb - 0.03 : ux - 0.01, u1: ux > 0 ? ux + 0.01 : ux + lb + 0.03, v0: v, v1: v + h });
      }
      v += h; i++;
    }
  }

  // ---------- 8. Roofs ----------
  // Every slope is a plane (eave point E, along-axis Al, up-slope axis S, normal Nn) with a half width that narrows
  // along a hip. Courses are laid on it from the eave up; the deck under them closes it; caps cover ridge and hips.
  function slopes(P) {
    const { cx, cz, X, Z } = P.body, top = P.top, rh = P.rh, k = P.k, ov = P.ov, out = [];
    const ridgeY = top + rh, xr = P.xr;
    const half = P.shape === 'half', hip = P.shape === 'hip';
    // end slopes start at y_c (the end eave), at x = X + oe
    const oe = hip ? ov : P.ovg, k2 = hip ? k : P.k2, ys = hip ? top : P.ys, yc = ys - k2 * oe;
    for (const sz of [1, -1]) {
      const ov = P.ovS ? P.ovS[sz] : P.ov;                                     // a terrace's eaves stop at a party wall
      const E = [cx, top - k * ov, cz + sz * (Z + ov)], T = Math.hypot(Z + ov, rh + k * ov);
      const S = [0, (rh + k * ov) / T, -sz * (Z + ov) / T], Nn = [0, (Z + ov) / T, sz * (rh + k * ov) / T];
      const xe = X + P.ovg;
      let hw;
      if (hip || half) {
        const tc = clamp((yc - (top - k * ov)) / (rh + k * ov), 0, 1) * T, x0 = hip ? X + ov : xe;
        hw = (t) => t <= tc ? x0 : lerp(x0, xr, (t - tc) / Math.max(0.01, T - tc));
      } else hw = () => xe;
      const tcs = hip || half ? clamp((yc - (top - k * ov)) / (rh + k * ov), 0, 1) * T : 0;
      out.push({ E, Al: [sz, 0, 0], S, Nn, T, hw, tc: tcs, side: true, sz, verge: !(hip || half) && !P.parapet, cx, cz });
    }
    if (hip || half) for (const sx of [1, -1]) {
      const E = [cx + sx * (X + oe), yc, cz], dx = (X + oe) - xr, dy = ridgeY - yc, T = Math.hypot(dx, dy);
      const S = [-sx * dx / T, dy / T, 0], Nn = [sx * dy / T, dx / T, 0];
      const w0 = (Z + ov) - (yc - (top - k * ov)) / k;
      out.push({ E, Al: [0, 0, -sx], S, Nn, T, hw: (t) => w0 * (1 - t / T), side: false, sx, cx, cz });
    }
    return out;
  }
  const SP = (sl, s, t, d) => [sl.E[0] + sl.Al[0] * s + sl.S[0] * t + sl.Nn[0] * d, sl.E[1] + sl.Al[1] * s + sl.S[1] * t + sl.Nn[1] * d, sl.E[2] + sl.Al[2] * s + sl.S[2] * t + sl.Nn[2] * d];

  function roof(A, P, r, lod) {
    const SL = slopes(P), cover = P.cover, base = P.coverBase, th = cover === 'thatch' ? 0.34 : 0.05;
    const EB = cover === 'thatch' ? 0.1 : 0.17, ET = cover === 'thatch' ? th : 0.1;      // the roof's edge, below and above the deck
    const under = mul(lin(P.timber), 0.85);
    const dormerHoles = [];
    for (const sl of SL) {
      // the deck: from the eave to the ridge, in pieces where the half width changes
      const ts = [0];
      if (sl.side && sl.tc > 0.01) ts.push(sl.tc);
      ts.push(sl.T);
      const topD = lod ? th : (cover === 'thatch' ? 0 : 0);
      for (let i = 0; i + 1 < ts.length; i++) {
        const a = ts[i], b = ts[i + 1], wa = sl.hw(a), wb = sl.hw(b);
        A.quad(SP(sl, -wa, a, topD), SP(sl, wa, a, topD), SP(sl, wb, b, topD), SP(sl, -wb, b, topD), lod ? base : mul(base, 0.7), sl.Nn);
        A.quad(SP(sl, -wa, a, -EB), SP(sl, wa, a, -EB), SP(sl, wb, b, -EB), SP(sl, -wb, b, -EB), under, [-sl.Nn[0], -sl.Nn[1], -sl.Nn[2]]);
        if (sl.verge) for (const s of [-1, 1]) A.quad(SP(sl, s * wa, a, -EB), SP(sl, s * wb, b, -EB), SP(sl, s * wb, b, ET), SP(sl, s * wa, a, ET), lod ? mul(base, 0.85) : mul(base, cover === 'thatch' ? 0.85 : 0.62), [sl.Al[0] * s, 0, sl.Al[2] * s]);
      }
      const w0 = sl.hw(0);                                                     // the eave's edge: a thick slab (villages v4)
      A.quad(SP(sl, -w0, 0, -EB), SP(sl, w0, 0, -EB), SP(sl, w0, 0, ET), SP(sl, -w0, 0, ET), lod ? mul(base, 0.8) : mul(base, cover === 'thatch' ? 0.8 : 0.6), [-sl.S[0], -sl.S[1], -sl.S[2]]);
      if (lod) continue;
      // the dormers' places on this slope (no courses under them)
      const holes = [];
      if (sl.side && P.dormers.length && (sl.sz === (P.dormerSz || 1) || P.dormersBack)) for (const dm of P.dormers) {
        const s = (dm.x - P.body.cx) * sl.Al[0], t0 = dormerT0(P, sl);
        if (SP(sl, 0, t0, 0)[1] + 1.05 + 0.42 + 0.25 > P.top + P.rh) continue;   // no dormer that would rise through the ridge (houses v3)
        holes.push({ s0: s - dm.w / 2 - 0.12, s1: s + dm.w / 2 + 0.12, t0, t1: t0 + 1.9 }); dormerHoles.push({ sl, dm });
      }
      if (cover === 'thatch') thatch(A, P, sl, r);
      else tiles(A, P, sl, r, holes);
    }
    // ridge and hips
    const { cx, cz } = P.body, ry = P.top + P.rh, xr = P.xr, cc = cover === 'thatch' ? mul(base, 0.72) : cover === 'slate' ? mul(base, 0.85) : mul(base, 0.92);
    const capR = cover === 'thatch' ? 0.24 : 0.17, lift = cover === 'thatch' ? 0.3 : 0.05;
    capAlong(A, [cx - xr - (P.shape === 'gable' || P.parapet ? 0.02 : 0), ry + lift - (lod ? 0.05 : 0), cz], [cx + xr, ry + lift - (lod ? 0.05 : 0), cz], lod ? capR * 0.8 : capR, cc, lod ? 2 : 4, false, cover === 'thatch' ? 0.15 : Math.atan(P.k) + 0.12);   // its sides down to the slopes: no sky between (houses v3)
    if (P.shape === 'hip' || P.shape === 'half') for (const sl of SL) if (sl.side) for (const s of [-1, 1]) {
      const tc = hipStart(P, sl), w = sl.hw(tc);
      capAlong(A, SP(sl, s * w, tc, th + (cover === 'thatch' ? -0.12 : 0.03)), SP(sl, s * sl.hw(sl.T - 0.12), sl.T - 0.12, th + (cover === 'thatch' ? -0.12 : 0.03)), cover === 'thatch' ? 0.24 : 0.12, cover === 'thatch' ? mul(base, 1.02) : mul(cc, 0.85), lod ? 2 : 4, false, cover === 'thatch' ? 0.15 : 0.55);
    }
    if (!lod) for (const { sl, dm } of dormerHoles) dormer(A, P, sl, dm, r);
  }
  function hipStart(P, sl) { return sl.tc || 0; }
  function dormerT0(P, sl) { return sl.T * 0.3; }

  function tiles(A, P, sl, r, holes) {
    const cover = P.cover, pal = P.coverPal;
    const ch = cover === 'slate' ? 0.37 : cover === 'pantile' ? 0.36 : 0.32;           // villages v4: bigger, chunkier courses
    const ovl = 0.07, lift = cover === 'slate' ? 0.06 : cover === 'pantile' ? 0.05 : 0.05;
    const base = P.coverBase;
    const moss = cover !== 'slate' ? lin('#7d7a4e') : null;
    let row = 0;
    for (let t0 = 0; t0 < sl.T - 0.06; t0 += ch, row++) {
      const t1 = Math.min(sl.T, t0 + ch + ovl), tm = Math.min(sl.T, t0 + ch * 0.5), w = Math.min(sl.hw(t0), sl.hw(Math.min(sl.T, t0 + ch)));
      if (w < 0.08) continue;
      const hs = holes.filter(h => h.t1 > t0 && h.t0 < t1);
      let spans = [[-w, w]];
      for (const h of hs) { const out = []; for (const [a, b] of spans) { if (h.s1 <= a || h.s0 >= b) { out.push([a, b]); continue; } if (h.s0 > a) out.push([a, h.s0]); if (h.s1 < b) out.push([h.s1, b]); } spans = out; }
      if (cover === 'pantile') {
        const pw = 0.42;
        for (const [a, b] of spans) {
          const n = Math.max(1, Math.round((b - a) / (pw / 2)));
          const pts = []; for (let i = 0; i <= n; i++) { const s = a + (b - a) * i / n; pts.push([s, i % 2 ? 0.075 : 0.012]); }
          for (let i = 0; i < n; i++) {
            const [s0, d0] = pts[i], [s1, d1] = pts[i + 1], col = vary(i % 4 < 2 ? base : mul(base, 0.92), r, 0.06);
            const c2 = moss && r() < 0.05 && t0 < sl.T * 0.4 ? mixc(col, moss, 0.4) : col;
            A.quad(SP(sl, s0, t0, d0 + lift), SP(sl, s1, t0, d1 + lift), SP(sl, s1, t1, d1 * 0.6), SP(sl, s0, t1, d0 * 0.6), c2, sl.Nn);
            A.quad(SP(sl, s0, t0, 0), SP(sl, s1, t0, 0), SP(sl, s1, t0, d1 + lift), SP(sl, s0, t0, d0 + lift), mul(c2, 0.62), [-sl.S[0], -sl.S[1], -sl.S[2]]);
          }
        }
        continue;
      }
      for (const [a, b] of spans) {
        let s = a - (row % 2) * (cover === 'slate' ? 0.17 : 0.15) - r() * 0.05;
        while (s < b - 0.02) {
          const L = cover === 'slate' ? lerp(0.4, 0.64, r()) : lerp(0.34, 0.42, r());
          const s0 = Math.max(a, s) + 0.012, s1 = Math.min(b, s + L) - 0.012; s += L;
          if (s1 - s0 < 0.05) continue;
          let col = vary(lin(pick(r, pal)), r, cover === 'slate' ? 0.08 : 0.07);
          if (r() < 0.08) col = mul(col, r() < 0.5 ? 0.86 : 1.12);                        // now and then a darker or a paler one
          if (moss && r() < 0.06 && t0 < sl.T * 0.5) col = mixc(col, moss, 0.35);
          const g = 0.93 + 0.1 * (t0 / sl.T);                                             // weathered darker towards the eave
          col = mul(col, g);
          const la = lift + (r() - 0.5) * 0.03, lb = lift + (r() - 0.5) * 0.03;           // each corner a little up or down: chunky facets
          const ta = t1 + (r() - 0.5) * 0.04;
          A.quad(SP(sl, s0, t0, la), SP(sl, s1, t0, lb), SP(sl, s1, ta, 0.006), SP(sl, s0, ta, 0.006), col, sl.Nn);
          A.quad(SP(sl, s0, t0, 0), SP(sl, s1, t0, 0), SP(sl, s1, t0, lb), SP(sl, s0, t0, la), mul(col, 0.55), [-sl.S[0], -sl.S[1], -sl.S[2]]);
        }
      }
    }
  }
  function thatch(A, P, sl, r) {
    // a thick, lumpy layer: a grid on the slope moved by a smooth field, its straw combed down the slope (a tone per
    // column), laid in three bands that step back a little; a rolled edge at the eave and the verges; the saddle at
    // the ridge with a scalloped lower edge (Flemish thatch)
    const base = P.coverBase, th = 0.34, cs = 0.42;
    const nt = Math.max(3, Math.ceil(sl.T / cs));
    const ph = [r() * 9, r() * 9, r() * 9, r() * 9];
    const bump = (s, t) => 0.04 * Math.sin(s * 3.1 + ph[0] + Math.sin(t * 2.3 + ph[1])) + 0.025 * Math.sin(s * 7.3 + t * 1.7 + ph[2]);
    const band = (t) => (t > sl.T * 0.36 ? -0.045 : 0) + (t > sl.T * 0.68 ? -0.045 : 0);
    const comb = (s) => 1 + 0.07 * Math.sin(s * 5.3 + ph[3]) + 0.05 * Math.sin(s * 13.1 + ph[0]);
    const D = (s, t) => th + bump(s, t) + band(t);
    for (let j = 0; j < nt; j++) {
      const ta = sl.T * j / nt, tb = sl.T * (j + 1) / nt, wa = sl.hw(ta), wb = sl.hw(tb);
      const ns = Math.max(2, Math.ceil(2 * Math.max(wa, wb) / cs));
      const g = 1 - 0.14 * (1 - j / nt);                                     // older, greyer straw low on the roof
      for (let i = 0; i < ns; i++) {
        const fa0 = -1 + 2 * i / ns, fa1 = -1 + 2 * (i + 1) / ns;
        const p = (f, t, w) => { const s = f * w; return SP(sl, s, t, D(s, t)); };
        const sm = (fa0 + fa1) / 2 * (wa + wb) / 2, c = mul(vary(base, r, 0.035), g * comb(sm));
        A.tri(p(fa0, ta, wa), p(fa1, ta, wa), p(fa1, tb, wb), c, sl.Nn);
        A.tri(p(fa0, ta, wa), p(fa1, tb, wb), p(fa0, tb, wb), mul(c, 0.97), sl.Nn);
      }
    }
    for (const tt of [sl.T * 0.36, sl.T * 0.68]) { const w = sl.hw(tt), n = Math.max(2, Math.ceil(2 * w / cs));     // the band steps
      for (let i = 0; i < n; i++) { const s0 = -w + 2 * w * i / n, s1 = -w + 2 * w * (i + 1) / n;
        A.quad(SP(sl, s0, tt, D(s0, tt)), SP(sl, s1, tt, D(s1, tt)), SP(sl, s1, tt, D(s1, tt - 0.01)), SP(sl, s0, tt, D(s0, tt - 0.01)), mul(base, 0.72), [-sl.S[0], -sl.S[1], -sl.S[2]]); } }
    const roll = mul(base, 0.86), w0 = sl.hw(0);                                // the rolled eave and verges
    capAlong(A, SP(sl, -w0, 0.05, th * 0.45), SP(sl, w0, 0.05, th * 0.45), 0.2, roll, 5, true);
    if (sl.verge) for (const sg of [-1, 1]) capAlong(A, SP(sl, sg * w0, 0, th * 0.5), SP(sl, sg * sl.hw(sl.T), sl.T, th * 0.5), 0.17, roll, 5, true);
    if (sl.side) {                                                              // the saddle
      const sad = mul(base, 0.74), xr = P.xr, n = Math.max(3, Math.round(2 * xr / 0.5)), t0 = sl.T - 0.5;
      for (let i = 0; i < n; i++) { const s0 = -xr + 2 * xr * i / n, s1 = -xr + 2 * xr * (i + 1) / n, d = th + 0.04;
        A.quad(SP(sl, s0, t0, d), SP(sl, s1, t0, d), SP(sl, s1, sl.T + 0.05, d), SP(sl, s0, sl.T + 0.05, d), vary(sad, r, 0.04), sl.Nn);
        A.tri(SP(sl, s0, t0, d), SP(sl, s1, t0, d), SP(sl, (s0 + s1) / 2, t0 - 0.2, d - 0.02), mul(sad, 0.95), sl.Nn); }
    }
  }
  function dormer(A, P, sl, dm, r) {
    // a small gabled box standing on the slope, its window in front
    const t0 = dormerT0(P, sl), sz = sl.sz, cz = P.body.cz, top = P.top, k = P.k;
    const fp = SP(sl, 0, t0, 0), zf = fp[2], yb = fp[1];                    // the front's foot on the slope
    const hh = 1.05, w = dm.w, x0 = dm.x - w / 2, x1 = dm.x + w / 2, yt = yb + hh, zb = cz + sz * Math.max(0.05, (P.body.Z) * (1 - (yt - top) / P.rh)) - sz * 0.0;
    const F = face(dm.x, zf, sz > 0 ? 1 : -1, 0, w);
    const wc = P.wall === 'brick' ? lin(pick(r, BRICK.b)) : P.cover === 'slate' ? mul(P.coverBase, 1.1) : mul(lin(P.timber), 1.15);
    fquad(A, F, -w / 2, yb - 0.15, w / 2, yt, 0, wc);
    opening(A, F, P, { t: 'attic', uc: 0, vb: yb + 0.12, w: 0.6, h: 0.72 }, 'timber', r, []);
    fbox(A, F, -w / 2 - 0.04, yb - 0.15, -w / 2 + 0.06, yt, 0, 0.04, lin(P.timber)); fbox(A, F, w / 2 - 0.06, yb - 0.15, w / 2 + 0.04, yt, 0, 0.04, lin(P.timber));
    for (const sx of [-1, 1]) {                                                // the cheeks
      const xx = sx < 0 ? x0 : x1;
      A.tri([xx, yb - 0.15, zf], [xx, yt, zf], [xx, yt, zb], mul(wc, 0.9), [sx, 0, 0]);
    }
    // its roof: two small slopes from the front to the main roof
    const rr = 0.42, ov = 0.12, ridge = yt + rr, zfront = zf + sz * ov, c = mul(P.coverBase, 0.95);
    for (const sx of [-1, 1]) {
      const xe = sx < 0 ? x0 - ov : x1 + ov;
      A.quad([xe, yt - 0.05, zfront], [dm.x, ridge, zfront], [dm.x, ridge, zb], [xe, yt - 0.05, zb], c, [sx * rr, w / 2, 0]);
      A.quad([xe, yt - 0.05, zfront], [dm.x, ridge, zfront], [dm.x, ridge - 0.06, zfront], [xe, yt - 0.11, zfront], mul(c, 0.7), [0, 0, sz]);
    }
    A.tri([x0, yt, zf], [x1, yt, zf], [dm.x, ridge - 0.02, zf], wc, [0, 0, sz]);
    capAlong(A, [dm.x, ridge + 0.02, zfront], [dm.x, ridge + 0.02, zb], 0.06, mul(c, 0.85), 3);
  }

  function chimney(A, P, r, lod) {
    const C = P.chimney; if (!C) return;
    const { x, z, w, d, h1 } = C, y0 = P.top + P.rh * 0.3;
    const brick = C.mat === 'brick', col = brick ? lin(pick(r, BRICK.b)) : lin(P.stone.m);
    boxL(A, x - w / 2, x + w / 2, y0, h1, z - d / 2, z + d / 2, lod ? (brick ? col : mul(lin(P.stone.s[0]), 1)) : col);
    boxL(A, x - w / 2 - 0.09, x + w / 2 + 0.09, h1, h1 + 0.16, z - d / 2 - 0.09, z + d / 2 + 0.09, mul(brick ? col : lin(P.quoin), 0.95));
    if (lod) return;
    boxL(A, x - w / 2 - 0.05, x + w / 2 + 0.05, h1 - 0.3, h1 - 0.2, z - d / 2 - 0.05, z + d / 2 + 0.05, mul(brick ? col : lin(P.quoin), 0.9));   // a band under the cap
    boxL(A, x - w / 2 + 0.12, x + w / 2 - 0.12, h1 + 0.16, h1 + 0.2, z - d / 2 + 0.12, z + d / 2 - 0.12, lin('#2a2622'));                         // the flue's dark mouth
    const F = [face(x, z + d / 2, 1, 0, w), face(x, z - d / 2, -1, 0, w), face(x + w / 2, z, 0, -1, d), face(x - w / 2, z, 0, 1, d)];
    const ry = P.top + P.rh;
    for (const f of F) {
      const half = f.w / 2;
      if (brick) courses(A, f, r, { kind: 'brick', u0: -half, u1: half, v0: ry - 0.6, v1: h1, pal: BRICK.b, ch: [0.16], len: [0.36], gap: 0.025, gapv: 0.025, d: [0.008, 0.014] });
      else courses(A, f, r, { kind: 'rubble', u0: -half, u1: half, v0: ry - 0.6, v1: h1 - 0.3, pal: P.stone.s, ch: [0.24, 0.34], len: [0.3, 0.55], gap: 0.03, gapv: 0.028, d: [0.025, 0.045], soft: true });
    }
    if (!brick && r() < 0.5) { const px = x + (r() - 0.5) * w * 0.3; capAlong(A, [px, h1 + 0.16, z], [px, h1 + 0.46, z], 0.11, lin('#9a5a3e'), 6, true); }   // a clay pot
    if (brick && r() < 0.6) for (const s of [-1, 1]) if (r() < 0.7) { const px = x + s * w * 0.2; capAlong(A, [px, h1 + 0.16, z], [px, h1 + 0.46, z], 0.1, lin('#a0573c'), 6, true); }
  }

  function leanTo(A, P, r, lod) {
    const L = P.lean; if (!L) return;
    const { X: XB, cx: cxB, Z } = P.body, x0 = L.side < 0 ? cxB - XB - L.w : cxB + XB, x1 = L.side < 0 ? cxB - XB : cxB + XB + L.w;
    const hLow = 2.0, hHigh = Math.min(P.top - 0.1, 2.0 + L.w * 0.5), z0 = P.body.cz - Z + 0.15, z1 = P.body.cz + Z - 0.15;
    const out = L.side < 0 ? x0 : x1, inn = L.side < 0 ? x1 : x0;
    const wallC = L.mat === 'boards' ? lin('#75593e') : L.mat === 'brick' ? lin(BRICK.m) : lin(P.stone.m);
    // walls as faces: front (z1), back (z0), outer end
    const Ff = face((x0 + x1) / 2, z1, 1, 0, x1 - x0), Fb = face((x0 + x1) / 2, z0, -1, 0, x1 - x0), Fo = face(out, (z0 + z1) / 2, 0, L.side < 0 ? 1 : -1, z1 - z0);
    const hAt = (xx) => lerp(hLow, hHigh, Math.abs(xx - out) / (x1 - x0));
    for (const [F, isF] of [[Ff, 1], [Fb, 0]]) {
      const topAt = (u) => hAt(F.ox + F.ux * u);
      const poly = [[-F.w / 2, -1.2], [F.w / 2, -1.2], [F.w / 2, topAt(F.w / 2)], [-F.w / 2, topAt(-F.w / 2)]];
      polyFace(A, F, poly, 0, wallC);
      if (!lod) {
        const holes = [];
        if (isF) opening(A, F, P, { t: 'door', st: 'plank', uc: 0, vb: 0, w: Math.min(0.9, L.w - 0.5), h: 1.75 }, L.mat, r, holes);
        wallBand(A, F, P, L.mat, -F.w / 2, F.w / 2, -0.2, Math.max(hLow, hHigh), holes, r, topAt, false);
      }
    }
    fquad(A, Fo, -Fo.w / 2, -1.2, Fo.w / 2, hLow, 0, wallC);
    if (!lod) wallBand(A, Fo, P, L.mat, -Fo.w / 2, Fo.w / 2, -0.2, hLow, [], r, null, false);
    // the roof: one slope from the main wall down to the outer wall
    const c = P.cover === 'thatch' ? P.coverBase : mul(P.coverBase, 0.95), ov = 0.25, yo = hLow - 0.12, yi = hHigh + 0.08, xo = out + (L.side < 0 ? -ov : ov);
    const slopeK = (yi - yo) / Math.abs(inn - out), ye = yo - slopeK * ov;
    const zz0 = z0 - 0.2, zz1 = z1 + 0.2;
    A.quad([xo, ye, zz0], [xo, ye, zz1], [inn, yi, zz1], [inn, yi, zz0], c, [L.side * slopeK, 1, 0]);
    A.quad([xo, ye - 0.08, zz0], [xo, ye - 0.08, zz1], [xo, ye, zz1], [xo, ye, zz0], mul(c, 0.7), [L.side, 0, 0]);
    if (!lod && P.cover !== 'thatch') {                                      // courses on it
      const n = Math.max(2, Math.round(Math.abs(inn - xo) / 0.3));
      for (let i = 0; i < n; i++) { const fa = i / n, fb = (i + 1) / n, xa = lerp(xo, inn, fa), xb = lerp(xo, inn, Math.min(1, fb + 0.1)), ya = lerp(ye, yi, fa), yb = lerp(ye, yi, Math.min(1, fb + 0.1));
        for (let zq = zz0; zq < zz1 - 0.05; zq += 0.38) { const z2 = Math.min(zz1, zq + 0.38) - 0.01, col = vary(lin(pick(r, P.coverPal)), r, 0.07);
          A.quad([xa, ya + 0.035, zq + 0.01], [xa, ya + 0.035, z2], [xb, yb + 0.005, z2], [xb, yb + 0.005, zq + 0.01], col, [L.side * slopeK, 1, 0]); } }
    }
  }

  function stair(A, P, r, lod) {
    const S = P.stair; if (!S) return;
    const { cx, cz, X, Z } = P.body, zf = cz + Z, zo = zf + 0.95, dir = S.dir;
    const col = lin(P.quoin), n = 12, rise = S.top / n, run = 0.27;
    const xLand1 = cx + dir * (X - 0.1), xLand0 = xLand1 - dir * 1.0;
    // the landing on a masonry block
    boxL(A, Math.min(xLand0, xLand1), Math.max(xLand0, xLand1), -0.5, S.top, zf, zo, lod ? col : vary(lin(P.stone.m), r, 0.03));
    boxL(A, Math.min(xLand0, xLand1) - 0.03, Math.max(xLand0, xLand1) + 0.03, S.top - 0.08, S.top + 0.02, zf, zo + 0.05, mul(col, 0.95));
    for (let i = 0; i < n - 1; i++) {
      const xa = xLand0 - dir * (n - 1 - i) * run, xb = xa + dir * run, h = rise * (i + 1);
      boxL(A, Math.min(xa, xb), Math.max(xa, xb), -0.5, h, zf + 0.05, zo, lod ? col : vary(col, r, 0.05));
    }
    if (lod) return;
    // a stone face on the stair's side, and an iron rail
    const Fs = face((xLand1 + xLand0 - dir * (n - 1) * run) / 2, zo, 1, 0, 1);
    void Fs;
    const rail = lin('#2f2d2a'), xs = xLand0 - dir * (n - 1) * run;
    for (let i = 0; i <= 4; i++) { const xx = lerp(xs, xLand1, i / 4), hh = Math.min(S.top, rise * ((xx - xs) * dir / run + 1)); boxL(A, xx - 0.02, xx + 0.02, hh, hh + 0.9, zo - 0.06, zo - 0.02, rail); }
    capAlong(A, [xs, rise + 0.9, zo - 0.04], [xLand0, S.top + 0.9, zo - 0.04], 0.025, rail, 3, true);
    capAlong(A, [xLand0, S.top + 0.9, zo - 0.04], [xLand1, S.top + 0.9, zo - 0.04], 0.025, rail, 3, true);
  }

  function ruin(A, P, r) {
    // broken walls of rubble, 0.35 m thick, tops ragged; a heap of fallen stones inside; a charred beam
    const { X, Z } = P.body, th = 0.35, F = faces(P), mort = mixc(lin(P.stone.m), lin(P.stone.s[0]), 0.5);
    // the broken top: flat stretches that drop or rise in steps of a course or two, the corners standing longest
    const prof = F.map((f) => { const n = Math.max(3, Math.round(f.w / 0.7)), pts = []; let h = lerp(1.6, 2.8, r());
      for (let i = 0; i <= n; i++) { if (r() < 0.55) h = clamp(h + (r() < 0.55 ? -1 : 1) * lerp(0.3, 0.8, r()), 0.35, 2.9); pts.push(i === 0 || i === n ? Math.max(h, 2.2 + r() * 0.6) : h); }
      return { n, pts }; });
    for (let fi = 0; fi < 4; fi++) {
      const f = F[fi], { n, pts } = prof[fi], hw = f.w / 2, step = f.w / n;
      const topAt = (u) => pts[Math.min(n, Math.max(0, Math.round((u + hw) / step)))];
      for (let i = 0; i <= n; i++) {
        const ua = Math.max(-hw, -hw + step * (i - 0.5)), ub = Math.min(hw, -hw + step * (i + 0.5)), h = pts[i];
        A.quad(FP(f, ua, -1.2, 0), FP(f, ub, -1.2, 0), FP(f, ub, h, 0), FP(f, ua, h, 0), mort, [f.nx, 0, f.nz]);
        A.quad(FP(f, ua, -1.2, -th), FP(f, ub, -1.2, -th), FP(f, ub, h, -th), FP(f, ua, h, -th), mul(mort, 1.05), [-f.nx, 0, -f.nz]);
        A.quad(FP(f, ua, h, 0), FP(f, ub, h, 0), FP(f, ub, h, -th), FP(f, ua, h, -th), mul(mort, 1.1), [0, 1, 0]);
        if (i < n && pts[i + 1] !== h) { const lo = Math.min(h, pts[i + 1]), hi = Math.max(h, pts[i + 1]), sg = pts[i + 1] > h ? -1 : 1;   // the broken end
          A.quad(FP(f, ub, lo, 0), FP(f, ub, hi, 0), FP(f, ub, hi, -th), FP(f, ub, lo, -th), mul(mort, 0.95), [f.ux * sg, 0, f.uz * sg]); }
      }
      courses(A, f, r, { kind: 'rubble', u0: -hw, u1: hw, v0: -0.2, v1: 3, topAt, pal: P.stone.s, ch: [0.24, 0.4], len: [0.32, 0.8], gap: 0.05, gapv: 0.045, d: [0.04, 0.08], vary: 0.09 });
    }
    for (let i = 0; i < 26; i++) {                                         // fallen stones
      const x = (r() - 0.5) * (2 * X - 1), z = (r() - 0.5) * (2 * Z - 1), s = 0.15 + r() * 0.25, y = 0.05 + r() * 0.25, c = vary(lin(pick(r, P.stone.s)), r, 0.08);
      const top = [x + (r() - 0.5) * s * 0.5, y + s * 0.8, z + (r() - 0.5) * s * 0.5], ring = [];
      for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 + r(); ring.push([x + Math.cos(a) * s, y, z + Math.sin(a) * s]); }
      for (let k = 0; k < 5; k++) A.tri(ring[k], ring[(k + 1) % 5], top, c, [ring[k][0] - x, 0.5, ring[k][2] - z]);
    }
    const bc = lin('#3a2f26');
    capAlong(A, [-X * 0.6, 0.1, -Z * 0.3], [X * 0.4, 1.6, Z * 0.2], 0.09, bc, 4, true);
  }

  // the whole house at one level of detail (0 full, 1 far)
  function buildGeometry(P, lod, G) {                                        // G: the ground round the house (grounds())
    const A = new Acc(), r = rng(P.seed ^ 0x5bd1e995);
    if (P.kind === 'ruin') { if (lod) { const F = faces(P); for (const f of F) fquad(A, f, -f.w / 2, -1.2, f.w / 2, 1.4, 0, lin(P.stone.m)); return A.geometry(); } ruin(A, P, r); return A.geometry(); }
    if (P.church) { church(A, P, r, lod); return A.geometry(); }
    body(A, P, r, lod);
    if (G && G.lvl && P.kind !== 'ruin') { const n0 = A.p.length; grounds(A, P, G.lvl, G.ok);
      if (G.dy) for (let i = n0; i < A.p.length; i += 3) A.p[i + 1] += G.dy(A.p[i], A.p[i + 2]); }   // the garden follows the slope of its ground (no bed buried, no wall in the air)
    return A.geometry();
  }
  // a house's body (walls, openings, roof, chimney, lean-to, stairs) into the accumulator A
  function body(A, P, r, lod) {
    const F = faces(P), vb = -1.2, holesF = [[], [], [], []];
    A.eave = P.top;
    const mats = [P.wall, P.upper];
    const avg = (m) => m === 'rubble' ? mixc(lin(P.stone.m), lin(P.stone.s[0]), 0.6) : m === 'brick' ? lin(BRICK.b[0]) : m === 'timber' ? mixc(lin(P.plaster), lin(P.timber), 0.3) : m === 'boards' ? lin('#75593e') : lin(P.white);
    const core = (m) => m === 'rubble' ? lin(P.stone.m) : m === 'brick' ? lin(BRICK.m) : m === 'timber' ? lin(P.plaster) : m === 'boards' ? mul(lin('#75593e'), 0.5) : lin(P.white);
    // the wall cores (the mortar, the wash): long faces up to the eave, gables up to their top edge
    const PW = P.party || [false, false, false, false];
    // villages v4: the windows and doors that sit back in the wall (q.rec, their depth) and the holes they make in the
    // cores; only on the full house, and only where an opening lies wholly inside one core part
    const two = P.split < P.top || mats[1] !== mats[0], REC = [[], [], [], []];
    for (let fi = 0; fi < 4; fi++) for (const q of P.openings[fi]) {
      q.rec = 0;
      if (lod || PW[fi] || !(q.t === 'win' || q.t === 'attic' || q.t === 'door')) continue;
      const hw = F[fi].w / 2, ex = q.t === 'door' ? 0.07 : 0.055, a = q.uc - q.w / 2 - ex, b = q.uc + q.w / 2 + ex, c = q.vb, e = q.vb + q.h + (q.t === 'door' && q.fan ? 0.44 : 0);
      if (a < -hw + 0.12 || b > hw - 0.12) continue;
      if (two && c < P.split - 0.01 && e > P.split + 0.01) continue;
      if (fi >= 2) { const env = gableEnv(P); if (e > Math.min(env(a), env(b)) - 0.15) continue; } else if (e > P.top - 0.06) continue;
      q.rec = q.rec0 || (q.t === 'door' ? 0.16 : 0.2); const hp = q.arch ? archPoly(q.uc, q.vb, q.w + 2 * ex, q.h + ex) : null; if (hp) hp.box = [a, b, c, e];
      REC[fi].push(hp || [a, b, c, e]);
    }
    const bx = (h) => h.box || h;
    const lo = (fi) => REC[fi].filter(h => !two || bx(h)[3] <= P.split + 0.01), hi = (fi) => REC[fi].filter(h => two && bx(h)[2] >= P.split - 0.01);
    const rectP = (a, b, c, e) => [[a, c], [b, c], [b, e], [a, e]];
    for (let fi = 0; fi < 4; fi++) {
      const f = F[fi];
      if (PW[fi]) {                                                         // a party wall: one flat tone, no masonry
        const pc = mul(mixc(avg(mats[0]), core(mats[0]), 0.2), 0.9);
        if (fi < 2) fquad(A, f, -f.w / 2, vb, f.w / 2, P.top, 0, pc); else polyFace(A, f, gablePoly(P, vb), 0, pc);
      } else if (fi < 2) {
        if (P.split < P.top) { polyFace(A, f, rectP(-f.w / 2, f.w / 2, vb, P.split), 0, lod ? avg(mats[0]) : core(mats[0]), lo(fi)); polyFace(A, f, rectP(-f.w / 2, f.w / 2, P.split, P.top), 0, lod ? avg(mats[1]) : core(mats[1]), hi(fi)); }
        else polyFace(A, f, rectP(-f.w / 2, f.w / 2, vb, P.top), 0, lod ? avg(mats[0]) : core(mats[0]), lo(fi));
      } else {
        const poly = gablePoly(P, vb);
        if (two) {
          polyFace(A, f, rectP(-f.w / 2, f.w / 2, vb, P.split), 0, lod ? avg(mats[0]) : core(mats[0]), lo(fi));
          const up = gablePoly(P, P.split); polyFace(A, f, up, 0, lod ? avg(mats[1]) : core(mats[1]), hi(fi));
        } else polyFace(A, f, poly, 0, lod ? avg(mats[0]) : core(mats[0]), lo(fi));
      }
      if (fi >= 2 && P.parapet) {                                           // the parapet's back and its top edge
          const top = gablePoly(P, P.top - 0.3);
          polyFace(A, f, top, -0.34, mul(avg(mats[0]), lod ? 1 : 0.85), null, true);
          for (let i = 2; i < top.length - 1; i++) { const a = top[i], b = top[i + 1];
            A.quad(FP(f, a[0], a[1], 0.05), FP(f, b[0], b[1], 0.05), FP(f, b[0], b[1], -0.36), FP(f, a[0], a[1], -0.36), lod ? lin(P.quoin) : vary(lin(P.quoin), r, 0.04), [f.ux * (b[1] - a[1]), -(b[0] - a[0]), f.uz * (b[1] - a[1])]); }
          if (!lod) parapetCoping(A, f, P, top, r);
      }
    }
    // a dark plinth band (tarred) or a stone plinth on the washed and brick walls
    if (P.wall !== 'rubble') for (const f of F) if (!PW[F.indexOf(f)]) fbox(A, f, -f.w / 2 - (P.tar ? 0.03 : 0.05), vb, f.w / 2 + (P.tar ? 0.03 : 0.05), P.tar ? 0.36 : 0.38, 0, P.tar ? 0.03 : 0.05, P.tar ? lin(TAR) : lin(P.stone.s[0]));
    if (lod) {
      for (let fi = 0; fi < 4; fi++) for (const q of P.openings[fi]) {
        const f = F[fi], c = q.t === 'door' || q.t === 'cart' ? mul(lin(P.door), 0.7) : lin(GLASS);
        fquad(A, f, q.uc - q.w / 2, q.vb, q.uc + q.w / 2, q.vb + q.h, 0.02, c);
        if (P.shutter && q.t === 'win') { fquad(A, f, q.uc - q.w - 0.08, q.vb, q.uc - q.w / 2 - 0.08, q.vb + q.h, 0.02, lin(P.shutter)); fquad(A, f, q.uc + q.w / 2 + 0.08, q.vb, q.uc + q.w + 0.08, q.vb + q.h, 0.02, lin(P.shutter)); }
      }
      A.eave = null; roof(A, P, r, 1); chimney(A, P, r, 1); leanTo(A, P, r, 1); stair(A, P, r, 1); if (P.civic) civic(A, P, 1);
      return;
    }
    // quoins on stone and washed walls
    const qTop = P.wall === P.upper ? P.top : P.split;
    if ((P.wall === 'rubble' || P.wall === 'white' && P.region !== 'flanders' && P.region !== 'marsh' && !P.terrace) && !P.barn) quoins(A, P, r, holesF, qTop);
    else if (P.wall === 'rubble' && P.barn) quoins(A, P, r, holesF, qTop);
    // string courses at the floors and a cornice under the eaves of the street front (terraces)
    if (P.bands) {
      const bc = P.wall === 'white' ? mul(lin(P.white), 0.86) : lin(P.quoin);
      for (let fi = 0; fi < 4; fi++) { if (PW[fi]) continue; const f = F[fi];
        for (const y of P.bands) { fbox(A, f, -f.w / 2 - 0.03, y - 0.07, f.w / 2 + 0.03, y + 0.09, 0, 0.09, vary(bc, r, 0.03), true); fbox(A, f, -f.w / 2 - 0.03, y + 0.09, f.w / 2 + 0.03, y + 0.13, 0, 0.05, mul(bc, 0.92)); holesF[fi].push({ u0: -f.w, u1: f.w, v0: y - 0.07, v1: y + 0.13 }); } }
      if (P.cornice) { const f = F[P.street], cc = P.wall === 'brick' && r() < 0.5 ? lin(P.quoin) : mul(lin(P.white), 0.9);
        fbox(A, f, -f.w / 2 - 0.02, P.top - 0.42, f.w / 2 + 0.02, P.top - 0.26, 0, 0.1, cc, true);
        fbox(A, f, -f.w / 2 - 0.02, P.top - 0.26, f.w / 2 + 0.02, P.top - 0.1, 0, 0.18, mul(cc, 0.95), true);
        fbox(A, f, -f.w / 2 - 0.02, P.top - 0.1, f.w / 2 + 0.02, P.top + 0.04, 0, 0.28, mul(cc, 1.03), true);
        holesF[P.street].push({ u0: -f.w, u1: f.w, v0: P.top - 0.42, v1: P.top + 0.1 }); }
    }
    // openings
    for (let fi = 0; fi < 4; fi++) for (const q of P.openings[fi]) {
      const m = P.upper === 'boards' ? 'boards' : q.vb >= P.split - 0.01 && q.t !== 'attic' ? P.upper : q.t === 'attic' ? (P.split < P.top ? P.upper : P.wall) : P.wall;
      opening(A, F[fi], P, q, m, r, holesF[fi]);
    }
    // the wall's material, storey by storey; the gables up to their top edge
    for (let fi = 0; fi < 4; fi++) {
      const f = F[fi], hw = f.w / 2, gable = fi >= 2;
      const env = gable ? gableEnv(P) : null;
      if (PW[fi]) {                                                         // a party wall: masonry only where it rises above its neighbour
        const ph = P.partyH ? P.partyH[fi] : 0, vT = gable ? P.top + P.rh + 1 : P.top;
        if (ph > 0.5 && ph < vT - 0.4) wallBand(A, f, P, P.wall, -hw, hw, ph, vT, [], r, gable ? (u) => env(u) - (P.parapet ? 0.06 : 0.02) : null, gable);
        continue;
      }
      const topAt = gable ? (u) => env(u) - (P.parapet ? 0.06 : 0.02) : null;
      const vTop = gable ? P.top + P.rh + 1 : P.top;
      if (P.split < P.top || P.upper !== P.wall) {
        wallBand(A, f, P, P.wall, -hw, hw, -0.25, P.split, holesF[fi], r, null, false);
        wallBand(A, f, P, P.upper, -hw, hw, P.split, vTop, holesF[fi], r, topAt, gable);
      } else wallBand(A, f, P, P.wall, -hw, hw, -0.25, vTop, holesF[fi], r, topAt, gable);
      if (P.wall === 'white' && P.upper === 'white' && !P.parapet && gable) void 0;
    }
    // a band of dressed stone or a beam where the stone storey meets the frame
    if (P.upper !== P.wall) for (const f of F) if (!PW[F.indexOf(f)]) fbox(A, f, -f.w / 2 - 0.02, P.split - 0.05, f.w / 2 + 0.02, P.split + 0.06, 0, 0.07, lin(P.upper === 'timber' || P.upper === 'boards' ? P.timber : P.quoin));
    A.eave = null;
    roof(A, P, r, 0);
    chimney(A, P, r, 0);
    leanTo(A, P, r, 0);
    stair(A, P, r, 0);
    if (P.civic) civic(A, P, 0);
    for (const C of P.chimneys || []) chimney(A, Object.assign({}, P, { chimney: C }), r, 0);   // a great house has more than one
    if (P.extra) P.extra(A, r, P, { lin, mul, vary, face, fbox, courses, boxL, capAlong, fquad, polyFace });
  }
  function parapetCoping(A, f, P, top, r) {
    // a coping stone on every tread and riser of a stepped gable; a band along the bell's outline
    const col = lin(P.quoin);
    for (let i = 2; i < top.length - 1; i++) {
      const a = top[i], b = top[i + 1];
      if (Math.abs(a[1] - b[1]) < 1e-6 && Math.abs(a[0] - b[0]) > 0.05) {      // a tread
        const u0 = Math.min(a[0], b[0]) - 0.05, u1 = Math.max(a[0], b[0]) + 0.05;
        fbox(A, f, u0, a[1], u1, a[1] + 0.09, -0.4, 0.07, vary(col, r, 0.05));
      } else if (P.shape === 'bell') fbeam(A, f, a[0], a[1], b[0], b[1], 0.12, 0.0, 0.06, vary(col, r, 0.03));
    }
    if (P.shape === 'bell') {                                                   // volutes at the shoulders
      for (const s of [-1, 1]) { const u = s * (P.body.Z - 0.15), v = P.top + 0.45;
        capAlong(A, [f.ox + f.ux * u + f.nx * 0.08, v, f.oz + f.uz * u + f.nz * 0.08], [f.ox + f.ux * u - f.nx * 0.3, v, f.oz + f.uz * u - f.nz * 0.3], 0.2, vary(col, r, 0.03), 6, true); }
    }
  }

  // ---------- 8a. The ground round a house (villages v4) ----------
  // View only, near the view only (the full mesh), never on a road, a street, a square, a post, a stop or another house
  // (ok(lx, lz, m): the shared free-ground test of link()). Its own random sequence, so the house's look is unchanged.
  // lvl 1 (Mitjana): the garden behind (walls or a paling, the kitchen-garden beds, a hen-house or a shed) and the
  // woodpile at a gable (logs only, no roof: it reads from above); lvl 2 (Alta, HD): also the leaves of the beds, the water butt, washing on a line, a well, a bench
  // by the door, barrels, and now and then a smithy's forge under a lean-to.
  const GR = { earth: '#4b3e31', earth2: '#554636', leaf: ['#5f7d34', '#6f8c3a', '#4f6e2e', '#7d9442'], plank: ['#66594a', '#71614f', '#5a4f43'],
    pale: '#7d6c58', straw: '#b9a066', iron: '#3b3a3a', cloth: ['#efe9dc', '#d9d0bc', '#c5cfd8', '#e2d4b4'] };
  function grounds(A, P, lvl, ok) {
    const r = rng(P.seed ^ 0x2c1b3c6d), X = P.Lx / 2, Z = P.Lz / 2;
    const back = P.terrace ? (P.street === 0 ? -1 : P.street === 1 ? 1 : 0) : -1;
    const pick = (a) => a[Math.floor(r() * a.length) % a.length];
    const line = (pts, m) => pts.every(([x, z]) => ok(x, z, m));
    // 1. the garden behind the house
    let gd = null;
    if (back) {
      const x0 = -X - (P.terrace ? 0 : 0.3), x1 = X + (P.terrace ? 0 : 0.3);
      for (const D of [6.5, 5.5, 4.5, 3.6, 2.8]) {
        const zf = back * (Z + D), pts = [];
        for (let x = x0; x <= x1 + 0.01; x += 0.8) pts.push([x, zf]);
        for (let k = 0.5; k <= D; k += 0.8) pts.push([x0, back * (Z + k)], [x1, back * (Z + k)]);
        if (line(pts, 0.25)) { gd = { x0, x1, za: back * (Z + 0.25), zb: zf, D }; break; }
      }
    }
    if (gd) garden(A, P, r, lvl, gd, back, pick);
    // 2. the woodpile against a gable (or a smithy's lean-to), a bench by the door, barrels
    const gab = r() < 0.5 ? 1 : -1;
    for (const sg of [gab, -gab]) {
      if (P.terrace && P.party && P.party[sg > 0 ? 2 : 3]) continue;
      const smithy = lvl > 1 && !P.terrace && !P.barn && r() < 0.07;
      const w = smithy ? 3.2 : 1.1, zc = (r() - 0.5) * Math.max(0, P.Lz - 3.4);
      const pts = []; for (let z = zc - (smithy ? 1.8 : 1.0); z <= zc + (smithy ? 1.8 : 1.0); z += 0.6) pts.push([sg * (X + w), z], [sg * (X + 0.4), z]);
      if (!line(pts, 0.2)) continue;
      if (smithy) forge(A, P, r, sg, zc); else woodpile(A, r, sg * (X + 0.05), sg, zc, Math.min(2.4, P.Lz - 1));
      break;
    }
    if (lvl > 1) {
      const fz = -back || 1, door = (P.openings[fz > 0 ? 0 : 1] || []).find(q => q.t === 'door' && q.vb < 0.5);
      if (door && !P.terrace) {
        const bu = door.uc + (door.uc > 0 ? -1.4 : 1.4), bx = fz > 0 ? bu : -bu;
        if (line([[bx - 0.8, fz * (Z + 0.6)], [bx + 0.8, fz * (Z + 0.6)]], 0.15)) bench(A, r, bx, fz * (Z + 0.45), fz);
      }
      if (r() < 0.35) { const sx = (r() < 0.5 ? -1 : 1) * (X - 0.6), z = fz * (Z + 0.5); if (ok(sx, z, 0.4)) { barrelL(A, r, sx, z, 0); if (r() < 0.6) barrelL(A, r, sx + (sx > 0 ? -0.66 : 0.66), z + fz * 0.08, 0); } }
    }
  }
  function garden(A, P, r, lvl, g, back, pick) {
    const { x0, x1, za, zb } = g, zlo = Math.min(za, zb), zhi = Math.max(za, zb), wallK = P.region === 'flanders' || P.region === 'marsh' ? 0.25 : 0.7;
    const stoneW = r() < wallK, sc = P.stone, gate = (r() - 0.5) * (x1 - x0 - 2.4);
    // the enclosure: three runs (the far side has the gate), a low dry-stone wall with a coping or a paling of pales
    const runs = [[[x0, zb], [gate - 0.55, zb]], [[gate + 0.55, zb], [x1, zb]], [[x0, za], [x0, zb]], [[x1, za], [x1, zb]]];
    for (const [[ax, az], [bx, bz]] of runs) {
      const L = Math.hypot(bx - ax, bz - az); if (L < 0.3) continue;
      const ux = (bx - ax) / L, uz = (bz - az) / L;
      if (stoneW) {
        const F = face((ax + bx) / 2, (az + bz) / 2, ux, uz, L), Fb = face((ax + bx) / 2 - F.nx * 0.34, (az + bz) / 2 - F.nz * 0.34, -ux, -uz, L);
        for (const f of [F, Fb]) { fquad(A, f, -L / 2, -0.5, L / 2, 0.68, 0, lin(sc.m));
          if (lvl > 1) courses(A, f, r, { kind: 'rubble', u0: -L / 2, u1: L / 2, v0: -0.2, v1: 0.68, pal: sc.s, ch: [0.2, 0.3], len: [0.28, 0.6], gap: 0.03, gapv: 0.03, d: [0.02, 0.04], vary: 0.07, soft: true }); }
        const c = vary(lin(sc.s[0]), r, 0.05), nx = F.nx, nz = F.nz;
        const q = (u, d) => [F.ox + F.ux * u + nx * d, 0.8, F.oz + F.uz * u + nz * d];
        A.quad(q(-L / 2, 0.05), q(L / 2, 0.05), q(L / 2, -0.39), q(-L / 2, -0.39), c, [0, 1, 0]);
        for (const d of [0.05, -0.39]) { const a = q(-L / 2, d), b = q(L / 2, d); A.quad([a[0], 0.68, a[2]], [b[0], 0.68, b[2]], b, a, mul(c, 0.86), [nx * Math.sign(d + 0.1), 0, nz * Math.sign(d + 0.1)]); }
        for (const e of [-1, 1]) { const Fe = face(F.ox + F.ux * e * L / 2 - nx * 0.17, F.oz + F.uz * e * L / 2 - nz * 0.17, -nz * e, nx * e, 0.34); fquad(A, Fe, -0.17, -0.5, 0.17, 0.8, 0, lin(sc.m)); }
      } else {
        const pc = lin(GR.pale), n = Math.max(1, Math.round(L / 1.6));
        for (let i = 0; i <= n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n; boxL(A, x - 0.06, x + 0.06, -0.3, 1.05, z - 0.06, z + 0.06, mul(pc, 0.8)); }
        for (const y of [0.35, 0.8]) { const nx = -uz * 0.03, nz = ux * 0.03;
          A.quad([ax + nx, y, az + nz], [bx + nx, y, bz + nz], [bx + nx, y + 0.08, bz + nz], [ax + nx, y + 0.08, az + nz], mul(pc, 0.9), [-uz, 0, ux]);
          A.quad([ax - nx, y, az - nz], [bx - nx, y, bz - nz], [bx - nx, y + 0.08, bz - nz], [ax - nx, y + 0.08, az - nz], mul(pc, 0.9), [uz, 0, -ux]); }
        if (lvl > 1) for (let u = 0.1; u < L - 0.05; u += 0.17) { const x = ax + ux * u, z = az + uz * u, h = 0.95 + (r() - 0.5) * 0.08;
          A.quad([x - ux * 0.05, 0, z - uz * 0.05], [x + ux * 0.05, 0, z + uz * 0.05], [x + ux * 0.05, h, z + uz * 0.05], [x - ux * 0.05, h, z - uz * 0.05], vary(pc, r, 0.08), [-uz, 0, ux]);
          A.quad([x - ux * 0.05, 0, z - uz * 0.05], [x + ux * 0.05, 0, z + uz * 0.05], [x + ux * 0.05, h, z + uz * 0.05], [x - ux * 0.05, h, z - uz * 0.05], vary(pc, r, 0.08), [uz, 0, -ux]); }
      }
    }
    // the corner things: a hen-house or a shed, and the water butt
    const cs = r() < 0.5 ? 1 : -1, hx = cs > 0 ? x1 - 0.5 : x0 + 0.5, zf = zb - back * 0.55;
    let bedX0 = x0 + 0.5, bedX1 = x1 - 0.5;
    const kind = r();
    if (kind < 0.45 && g.D >= 3.6) { henhouse(A, r, hx - cs * 0.75, zf - back * 0.6, back); if (cs > 0) bedX1 -= 1.9; else bedX0 += 1.9; }
    else if (kind < 0.8 && g.D >= 4.5) { shed(A, P, r, hx - cs * 1.05, zf - back * 0.9, back); if (cs > 0) bedX1 -= 2.5; else bedX0 += 2.5; }
    if (lvl > 1 && r() < 0.6) barrelL(A, r, (cs > 0 ? x0 : x1) - cs * -0.45, za + back * 0.45, 0);
    // the kitchen-garden beds: rows of dark earth across the garden, a path down the middle
    const bz0 = za + back * 1.1, bz1 = zb - back * (kind < 0.8 ? 0.6 : 0.6), mid = gate;
    const n = Math.max(1, Math.floor(Math.abs(bz1 - bz0) / 0.85));
    for (let i = 0; i < n; i++) {
      const z = bz0 + (bz1 - bz0) * (i + 0.5) / n;
      for (const [u0, u1] of [[bedX0, mid - 0.45], [mid + 0.45, bedX1]]) {
        if (u1 - u0 < 0.6) continue;
        boxL(A, u0, u1, -0.2, 0.09, z - 0.3, z + 0.3, vary(lin(i % 2 ? GR.earth : GR.earth2), r, 0.05));
        const crop = r();
        if (lvl > 1 && crop < 0.75) for (let x = u0 + 0.22; x < u1 - 0.1; x += 0.36 + r() * 0.08) {
          const hh = crop < 0.3 ? 0.18 : crop < 0.55 ? 0.3 : 0.12, c = vary(lin(pick(GR.leaf)), r, 0.08), w = 0.13 + r() * 0.05;
          A.tri([x - w, 0.09, z - w * 0.5], [x + w, 0.09, z - w * 0.4], [x + (r() - 0.5) * 0.06, 0.09 + hh, z], c, [0, 0.4, -1]);
          A.tri([x - w, 0.09, z + w * 0.5], [x + w, 0.09, z + w * 0.4], [x + (r() - 0.5) * 0.06, 0.09 + hh, z], c, [0, 0.4, 1]);
          A.tri([x - w, 0.09, z - w * 0.5], [x - w, 0.09, z + w * 0.5], [x, 0.09 + hh, z], mul(c, 0.85), [-1, 0.4, 0]);
          A.tri([x + w, 0.09, z - w * 0.4], [x + w, 0.09, z + w * 0.4], [x, 0.09 + hh, z], mul(c, 0.9), [1, 0.4, 0]);
        } else if (crop < 0.75) boxL(A, u0 + 0.1, u1 - 0.1, 0.09, 0.2, z - 0.12, z + 0.12, vary(lin(GR.leaf[1]), r, 0.06));
      }
    }
    // washing on a line, or a well
    if (lvl > 1) {
      const w = r();
      if (w < 0.3 && x1 - x0 > 5) { const z = (za + zb) / 2, xa = x0 + 1, xb = Math.min(x1 - 1, xa + 4.5), cl = lin('#d8d2c2');
        for (const x of [xa, xb]) boxL(A, x - 0.04, x + 0.04, -0.2, 1.9, z - 0.04, z + 0.04, lin('#5a4330'));
        A.quad([xa, 1.84, z - 0.01], [xb, 1.84, z - 0.01], [xb, 1.86, z + 0.01], [xa, 1.86, z + 0.01], cl, [0, 1, 0]);
        for (let x = xa + 0.4; x < xb - 0.5; x += 0.7 + r() * 0.3) { const h = 0.5 + r() * 0.35, c = vary(lin(pick(GR.cloth)), r, 0.04);
          for (const dz of [-0.012, 0.012]) A.quad([x, 1.85 - h, z + dz], [x + 0.55, 1.85 - h, z + dz], [x + 0.55, 1.85, z + dz], [x, 1.85, z + dz], c, [0, 0, Math.sign(dz)]); }
      } else if (w < 0.42) well(A, P, r, (x0 + x1) / 2 + (x1 - x0) * 0.25 * (r() < 0.5 ? -1 : 1), (za + zb) / 2);
    }
  }
  function slab(A, a, b, c, d, th, col) {                                    // a sloping board (a shed roof) th thick
    A.quad(a, b, c, d, col, [0, 1, 0]);
    const dn = (p) => [p[0], p[1] - th, p[2]];
    for (const [p, q] of [[a, b], [b, c], [c, d], [d, a]]) { const mx = (p[0] + q[0]) / 2 - (a[0] + c[0]) / 2, mz = (p[2] + q[2]) / 2 - (a[2] + c[2]) / 2; A.quad(p, q, dn(q), dn(p), mul(col, 0.8), [mx, 0, mz]); }
    A.quad(dn(a), dn(b), dn(c), dn(d), mul(col, 0.6), [0, -1, 0]);
  }
  function henhouse(A, r, x, z, back) {                                      // a small plank coop on legs, a ramp, a mono-pitch roof
    const c = vary(lin(GR.plank[0]), r, 0.06), w = 0.7, d = 0.5;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) boxL(A, x + sx * (w - 0.08) - 0.04, x + sx * (w - 0.08) + 0.04, -0.2, 0.4, z + sz * (d - 0.08) - 0.04, z + sz * (d - 0.08) + 0.04, mul(c, 0.8));
    boxL(A, x - w, x + w, 0.4, 1.15, z - d, z + d, c, true);
    const f = -back;                                                         // the door and ramp face the house
    boxL(A, x - 0.14, x + 0.14, 0.45, 0.75, z + f * d - 0.01, z + f * d + 0.01, lin('#2a2420'));
    A.quad([x - 0.12, 0.45, z + f * d], [x + 0.12, 0.45, z + f * d], [x + 0.12, 0, z + f * (d + 0.6)], [x - 0.12, 0, z + f * (d + 0.6)], mul(c, 0.9), [0, 1, f]);
    slab(A, [x - w - 0.15, 1.45, z - f * (d + 0.15)], [x + w + 0.15, 1.45, z - f * (d + 0.15)], [x + w + 0.15, 1.1, z + f * (d + 0.15)], [x - w - 0.15, 1.1, z + f * (d + 0.15)], 0.06, vary(lin(GR.plank[2]), r, 0.06));
    boxL(A, x - w, x + w, 1.15, 1.4, z - d, z - d + 0.02, c); boxL(A, x - w, x + w, 1.15, 1.4, z + d - 0.02, z + d, c);
  }
  function shed(A, P, r, x, z, back) {                                       // a tool shed of planks with a pantile or slate lean roof
    const c = vary(lin(pick3(GR.plank, r)), r, 0.05), w = 1.0, d = 0.8, f = -back;
    boxL(A, x - w, x + w, -0.2, 1.8, z - d, z + d, c);
    for (let u = -w + 0.2; u < w; u += 0.22) boxL(A, x + u - 0.01, x + u + 0.01, 0, 1.8, z + f * d, z + f * (d + 0.015), mul(c, 0.75));
    boxL(A, x - 0.35, x + 0.35, 0, 1.55, z + f * (d + 0.01), z + f * (d + 0.03), vary(lin('#4b3624'), r, 0.05));
    const rc = vary(lin(P.cover === 'slate' ? '#4d5a6d' : P.cover === 'thatch' ? GR.straw : '#8c5a44'), r, 0.06);
    slab(A, [x - w - 0.2, 2.25, z - f * (d + 0.2)], [x + w + 0.2, 2.25, z - f * (d + 0.2)], [x + w + 0.2, 1.75, z + f * (d + 0.3)], [x - w - 0.2, 1.75, z + f * (d + 0.3)], 0.08, rc);
    for (const sx of [-1, 1]) A.tri([x + sx * w, 1.8, z - f * d], [x + sx * w, 2.2, z - f * d], [x + sx * w, 1.8, z + f * d], c, [sx, 0, 0]);
    boxL(A, x - w, x + w, 1.8, 2.2, z - f * d - 0.01, z - f * d + 0.01, c);
  }
  const pick3 = (a, r) => a[Math.floor(r() * a.length) % a.length];
  function woodpile(A, r, x, sg, zc, len) {                                  // split logs stacked against the gable wall, a little roof of planks
    const d = 0.75, cEnd = lin('#b39572'), cBark = lin('#594a3c'), xi = x, xo = x + sg * d;
    for (let row = 0; row < 5; row++) { const y = 0.12 + row * 0.23, n = Math.floor(len / 0.24);
      for (let k = 0; k < n; k++) { const z = zc - len / 2 + 0.12 + k * 0.24 + (row % 2) * 0.1, rr = 0.1 + r() * 0.025; if (z > zc + len / 2 - 0.1) continue;
        const ce = vary(cEnd, r, 0.1);
        capAlong(A, [xi, y, z], [xo + sg * (r() - 0.5) * 0.08, y, z], rr, vary(cBark, r, 0.08), 5, true, 0);
        A.tri([xo, y - rr * 0.7, z - rr * 0.7], [xo, y - rr * 0.7, z + rr * 0.7], [xo, y + rr * 0.8, z], ce, [sg, 0, 0]); } }
  }
  function bench(A, r, x, z, f) {                                            // a plank bench against the front wall
    const c = vary(lin('#6b5a48'), r, 0.06);
    boxL(A, x - 0.8, x + 0.8, 0.42, 0.48, z - 0.17, z + 0.17, c);
    for (const sx of [-0.65, 0.65]) boxL(A, x + sx - 0.05, x + sx + 0.05, -0.2, 0.42, z - 0.14, z + 0.14, mul(c, 0.8));
  }
  function barrelL(A, r, x, z, y) {                                          // a cask: eight staves, two iron hoops
    const c = vary(lin('#6c5238'), r, 0.06), ir = lin(GR.iron), n = 8;
    for (let i = 0; i < n; i++) { const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2, P = (a, rr, h) => [x + Math.cos(a) * rr, y + h, z + Math.sin(a) * rr], m = [Math.cos((a0 + a1) / 2), 0, Math.sin((a0 + a1) / 2)];
      A.quad(P(a0, 0.27, 0), P(a1, 0.27, 0), P(a1, 0.31, 0.43), P(a0, 0.31, 0.43), c, [m[0], -0.1, m[2]]);
      A.quad(P(a0, 0.31, 0.43), P(a1, 0.31, 0.43), P(a1, 0.27, 0.86), P(a0, 0.27, 0.86), c, [m[0], 0.1, m[2]]);
      for (const h of [0.2, 0.66]) A.quad(P(a0, 0.305, h), P(a1, 0.305, h), P(a1, 0.31, h + 0.05), P(a0, 0.31, h + 0.05), ir, m);
      A.tri([x, y + 0.84, z], P(a0, 0.27, 0.84), P(a1, 0.27, 0.84), mul(c, 1.15), [0, 1, 0]); }
  }
  function well(A, P, r, x, z) {                                             // a round stone well, two posts, a windlass and a small roof
    const sc = P.stone, n = 10, R = 0.75;
    for (let i = 0; i < n; i++) { const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2, c = vary(lin(sc.s[i % sc.s.length]), r, 0.06), Q = (a, rr, h) => [x + Math.cos(a) * rr, h, z + Math.sin(a) * rr], m = [Math.cos((a0 + a1) / 2), 0, Math.sin((a0 + a1) / 2)];
      A.quad(Q(a0, R, -0.3), Q(a1, R, -0.3), Q(a1, R, 0.8), Q(a0, R, 0.8), c, m);
      A.quad(Q(a0, R - 0.22, 0.8), Q(a1, R - 0.22, 0.8), Q(a1, R - 0.22, 0.2), Q(a0, R - 0.22, 0.2), mul(c, 0.55), [-m[0], 0, -m[2]]);
      A.quad(Q(a0, R + 0.04, 0.8), Q(a1, R + 0.04, 0.8), Q(a1, R - 0.24, 0.8), Q(a0, R - 0.24, 0.8), mul(c, 1.05), [0, 1, 0]); }
    A.quad([x - 0.6, 0.25, z - 0.6], [x + 0.6, 0.25, z - 0.6], [x + 0.6, 0.25, z + 0.6], [x - 0.6, 0.25, z + 0.6], lin('#1d2226'), [0, 1, 0]);
    const wc = vary(lin('#5d4430'), r, 0.05);
    for (const s of [-1, 1]) boxL(A, x + s * 0.85 - 0.07, x + s * 0.85 + 0.07, 0, 2.1, z - 0.07, z + 0.07, wc);
    capAlong(A, [x - 0.85, 1.55, z], [x + 0.85, 1.55, z], 0.09, mul(wc, 1.1), 6, true, 0);
    const rc = vary(lin(P.cover === 'slate' ? '#4d5a6d' : '#9a4f34'), r, 0.05);
    slab(A, [x - 1.05, 2.1, z - 0.9], [x + 1.05, 2.1, z - 0.9], [x + 1.05, 2.55, z], [x - 1.05, 2.55, z], 0.05, rc);
    slab(A, [x - 1.05, 2.55, z], [x + 1.05, 2.55, z], [x + 1.05, 2.1, z + 0.9], [x - 1.05, 2.1, z + 0.9], 0.05, rc);
  }
  function forge(A, P, r, sg, zc) {                                          // a smithy: an open lean-to at a gable, the hearth, its hood, the anvil
    const X = P.Lx / 2, xo = sg * (X + 2.9), xi = sg * X, wc = vary(lin('#5a4330'), r, 0.05), L = 1.7;
    for (const z of [zc - L, zc + L]) boxL(A, xo - 0.09, xo + 0.09, -0.2, 2.2, z - 0.09, z + 0.09, wc);
    capAlong(A, [xo, 2.2, zc - L - 0.2], [xo, 2.2, zc + L + 0.2], 0.1, wc, 4, true, 0);
    const rc = vary(lin(P.cover === 'slate' ? '#4d5a6d' : P.cover === 'thatch' ? '#6f6250' : '#9a4f34'), r, 0.05);
    slab(A, [xi, 3.0, zc - L - 0.3], [xi, 3.0, zc + L + 0.3], [xo + sg * 0.35, 2.3, zc + L + 0.3], [xo + sg * 0.35, 2.3, zc - L - 0.3], 0.08, rc);
    // the hearth: a brick block against the wall, the hood above, a dull glow
    const bc = vary(lin('#8a4e36'), r, 0.06), h0 = Math.min(xi, xi + sg * 1.2), h1 = Math.max(xi, xi + sg * 1.2);
    boxL(A, h0, h1, -0.2, 0.85, zc - 0.7 - 0.6, zc - 0.7 + 0.6, bc);
    A.quad([h0 + 0.15, 0.86, zc - 1.15], [h1 - 0.15, 0.86, zc - 1.15], [h1 - 0.15, 0.86, zc - 0.25], [h0 + 0.15, 0.86, zc - 0.25], [1.6, 0.55, 0.16], [0, 1, 0]);
    const k0 = Math.min(xi, xi + sg * 0.9), k1 = Math.max(xi, xi + sg * 0.9);
    A.quad([sg > 0 ? k1 : k0, 1.7, zc - 1.2], [sg > 0 ? k1 : k0, 1.7, zc - 0.2], [xi + sg * 0.3, 2.8, zc - 0.45], [xi + sg * 0.3, 2.8, zc - 0.95], mul(bc, 0.85), [sg, 0.4, 0]);
    for (const s of [-1, 1]) A.tri([sg > 0 ? k1 : k0, 1.7, zc - 0.7 + s * 0.5], [xi, 1.7, zc - 0.7 + s * 0.5], [xi + sg * 0.3, 2.8, zc - 0.7 + s * 0.25], mul(bc, 0.75), [0, 0, s]);
    // the anvil on its block, a tub of water, a wheel against the post
    const ax = xi + sg * 1.9, az = zc + 0.4;
    boxL(A, ax - 0.25, ax + 0.25, -0.2, 0.55, az - 0.25, az + 0.25, vary(lin('#6b4a30'), r, 0.05));
    boxL(A, ax - 0.12, ax + 0.12, 0.55, 0.72, az - 0.3, az + 0.3, lin(GR.iron)); boxL(A, ax - 0.16, ax + 0.16, 0.72, 0.85, az - 0.38, az + 0.3, lin('#45464a'));
    barrelL(A, r, xi + sg * 1.6, zc + 1.3, -0.35);
    const wz = zc + L - 0.25; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; boxL(A, xo - sg * 0.18 - 0.03, xo - sg * 0.18 + 0.03, 0.62 + Math.sin(a) * 0.55 - 0.03, 0.62 + Math.sin(a) * 0.55 + 0.03, wz + Math.cos(a) * 0.55 - 0.08, wz + Math.cos(a) * 0.55 + 0.08, wc);
      boxL(A, xo - sg * 0.18 - 0.02, xo - sg * 0.18 + 0.02, 0.62 + Math.sin(a) * 0.27 - 0.02, 0.62 + Math.sin(a) * 0.27 + 0.02, wz + Math.cos(a) * 0.27 - 0.02, wz + Math.cos(a) * 0.27 + 0.02, wc); }
  }

  // ---------- 8c. The post mill (villages v4; country.js builds it and turns the sails) ----------
  // The frame is country.js's windmill(): the body on its post round y 3.3..6.4, the sails' hub at (1.45, 5.6, 0) turning
  // about x. millParts() gives { body, sails } geometries in that frame: brick piers and a trestle, a weatherboarded
  // buck whose boards overlap, a curved roof, the door, the ladder and the tail pole at the back, and four common sails
  // (a stock, the lattice of bars and hemlaths, the cloth spread on two of them and reefed on the others).
  let MILL = null;
  function millParts() {                                                     // fresh copies: a level's change disposes them
    if (MILL) return { body: MILL.body.clone(), sails: MILL.sails.clone() };
    const A = new Acc(), r = rng(9091), pier = ['#8f877a', '#9a9283', '#868071', '#948b7c'], wood = ['#5d5248', '#655a4f', '#564b42', '#6b5f53'];
    const beam = (a, b, w, c) => capAlong(A, a, b, w, c, 4, true, 0);
    for (const [sx, sz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {           // the piers and the quarterbars
      boxL(A, sx * 1.7 - 0.32, sx * 1.7 + 0.32, -0.4, 0.75, sz * 1.7 - 0.32, sz * 1.7 + 0.32, vary(lin(pier[(sx + 1) + (sz + 1) / 2 | 0]), r, 0.05));
      beam([sx * 1.7, 0.85, sz * 1.7], [0, 2.5, 0], 0.13, vary(lin('#4c443c'), r, 0.05));
    }
    for (const s of [-1, 1]) { beam([-1.7, 0.82, s * 1.7], [1.7, 0.82, s * 1.7], 0.14, lin('#4a4139')); beam([s * 1.7, 0.82, -1.7], [s * 1.7, 0.82, 1.7], 0.14, lin('#4a4139')); }
    beam([0, 0.5, 0], [0, 3.4, 0], 0.26, lin('#4f463d'));
    // the buck: overlapping weatherboards on the sides and the back, upright boards on the breast
    const x0 = -1.3, x1 = 1.3, y0 = 3.3, y1 = 6.4, z0 = -1.1, z1 = 1.1;
    for (let y = y0; y < y1 - 0.01; y += 0.24) {
      const c = vary(lin(wood[Math.floor(r() * 4)]), r, 0.04), t = y + 0.26;
      for (const s of [-1, 1]) A.quad([x0, y, s * (z1 + 0.05)], [x1, y, s * (z1 + 0.05)], [x1, t, s * z1], [x0, t, s * z1], c, [0, 0.25, s]);
      A.quad([x0 - 0.05, y, z0], [x0 - 0.05, y, z1], [x0, t, z1], [x0, t, z0], mul(c, 0.95), [-1, 0.25, 0]);
    }
    for (let z = z0; z < z1 - 0.01; z += 0.22) A.quad([x1 + 0.02, y0, z], [x1 + 0.02, y0, z + 0.22], [x1 + 0.02, y1, z + 0.22], [x1 + 0.02, y1, z], vary(lin(wood[1]), r, 0.06), [1, 0, 0]);
    A.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], lin('#3f3127'), [0, -1, 0]);
    for (const [y, z] of [[y0, z0], [y0, z1], [y1, z0], [y1, z1]]) beam([x0 - 0.06, y, z], [x1 + 0.06, y, z], 0.08, lin('#40382f'));
    boxL(A, x0 - 0.08, x0 - 0.03, 4.0, 5.3, -0.42, 0.42, lin('#2f2620'));                                       // the door
    // the roof: a curved cap along x, three facets a side, a little out over the breast
    const prof = [[1.25, 0], [1.05, 0.48], [0.62, 0.86], [0, 1.02]], rc = ['#3e3935', '#45403b', '#38332f'];
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const a = prof[i], b = prof[i + 1], c = vary(lin(rc[i]), r, 0.04);
      A.quad([x0 - 0.2, y1 + a[1], s * a[0]], [x1 + 0.35, y1 + a[1], s * a[0]], [x1 + 0.35, y1 + b[1], s * b[0]], [x0 - 0.2, y1 + b[1], s * b[0]], c, [0, b[1] - a[1] + 0.6, s * (a[0] - b[0] + 0.3)]); }
    for (const [x, w] of [[x0 - 0.2, -1], [x1 + 0.35, 1]]) for (let i = 0; i < 3; i++) { const a = prof[i], b = prof[i + 1];
      for (const s of [-1, 1]) A.tri([x, y1, 0], [x, y1 + a[1], s * a[0]], [x, y1 + b[1], s * b[0]], lin(w > 0 ? '#5d5248' : '#4f463d'), [w, 0, 0]); }
    for (const s of [-1, 1]) A.tri([x0 - 0.2, y1, s * 1.25], [x1 + 0.35, y1, s * 1.25], [x0 - 0.2, y1, 0], lin('#3a302a'), [0, -1, 0]);
    // the ladder and the tail pole at the back
    for (const s of [-1, 1]) beam([x0, y0 + 0.1, s * 0.45], [-3.7, 0.1, s * 0.5], 0.06, lin('#4c443c'));
    for (let k = 1; k < 10; k++) { const t = k / 10, x = lerp(x0, -3.7, t), y = lerp(y0 + 0.1, 0.1, t); boxL(A, x - 0.05, x + 0.05, y - 0.03, y + 0.03, -0.45, 0.45, lin('#5a5046')); }
    beam([x0, y0 + 0.45, 0], [-4.6, 0.55, 0], 0.1, lin('#463e35'));
    const body = A.geometry();
    // the sails (the hub at the origin, in the y-z plane, turning about x)
    const S = new Acc(false), cloth = lin('#e4dccb'), lat = lin('#5c5248'), stock = lin('#4d443b');
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + 0.3, R = [0, Math.cos(a), Math.sin(a)], Tn = [0, -Math.sin(a), Math.cos(a)];
      const P = (rr, tt, x) => [x || 0, R[1] * rr + Tn[1] * tt, R[2] * rr + Tn[2] * tt];
      capAlong(S, P(0, 0, 0.15), P(6.2, 0, 0.15), 0.09, stock, 4, true, 0);
      for (const tt of [-0.15, 1.15]) { const a0 = P(0.9, tt, 0.12), b0 = P(6.1, tt, 0.12); capAlong(S, a0, b0, 0.03, lat, 4, true, 0); }
      for (let rr = 1.0; rr <= 6.05; rr += 0.42) capAlong(S, P(rr, -0.25, 0.12), P(rr, 1.2, 0.12), 0.025, lat, 4, true, 0);
      const spread = i % 2 === 0 ? 6.0 : 2.4;                               // two sails spread, two reefed near the hub
      for (const w of [1, -1]) S.quad(P(1.0, -0.1, 0.06), P(spread, -0.1, 0.06), P(spread, 1.1, 0.06), P(1.0, 1.1, 0.06), mul(cloth, w > 0 ? 1 : 0.82), [w, 0, 0]);
    }
    capAlong(S, [-0.4, 0, 0], [0.4, 0, 0], 0.26, lin('#40382f'), 8, true, 0);
    MILL = { body, sails: S.geometry() };
    return millParts();
  }

  // ---------- 8d. The houses that serve a town (villages v4) ----------
  // link() names, by each square, the house that is the town hall (a cupola with a clock and a bell on its ridge) and the
  // inn (an iron bracket with a painted sign over the street, a trough and a bench before it). The footprint and the
  // house's own look are kept: these are added to it. Their own random sequence.
  function disc(A, c, n, u, R, col, k) {                                     // a flat k-gon centred on c, facing n, u along it
    const v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
    for (let i = 0; i < k; i++) { const a0 = i / k * Math.PI * 2, a1 = (i + 1) / k * Math.PI * 2, P = (a) => [c[0] + (u[0] * Math.cos(a) + v[0] * Math.sin(a)) * R, c[1] + (u[1] * Math.cos(a) + v[1] * Math.sin(a)) * R, c[2] + (u[2] * Math.cos(a) + v[2] * Math.sin(a)) * R];
      A.tri(c, P(a0), P(a1), col, n); }
  }
  function civic(A, P, lod) {
    const r = rng(P.seed ^ 0x6a09e667), F = faces(P), fi = P.terrace ? P.street : 0, f = F[fi];
    if (P.civic === 'hall' && P.ridge && !(P.terrace && P.street >= 2)) {
      const { cx, cz } = P.body, y0 = P.ridge - 0.5, h = 1.5, w = 0.7, wc = lin('#e8e0cc'), dk = lin('#2b2622'), sl = vary(lin(COVER.slate[1]), r, 0.03);
      boxL(A, cx - w - 0.1, cx + w + 0.1, y0 - 0.6, y0 + 0.25, cz - w - 0.1, cz + w + 0.1, mul(wc, 0.92));                 // the base astride the ridge
      for (const [x, z] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) boxL(A, cx + x * w - 0.13, cx + x * w + 0.13, y0 + 0.25, y0 + h, cz + z * w - 0.13, cz + z * w + 0.13, wc);
      boxL(A, cx - w + 0.13, cx + w - 0.13, y0 + 0.25, y0 + h - 0.2, cz - w + 0.13, cz + w - 0.13, dk);                  // the open stage, dark within
      boxL(A, cx - w - 0.16, cx + w + 0.16, y0 + h, y0 + h + 0.16, cz - w - 0.16, cz + w + 0.16, mul(wc, 0.9));
      if (!lod) { for (const sz of [-1, 1]) { const zc = cz + sz * (w + 0.01);                                       // the clock on both long sides, the bell within
        boxL(A, cx - 0.06, cx + 0.06, y0 + 0.4, y0 + 1.0, cz - 0.06, cz + 0.06, lin('#8a6a3a'));
        disc(A, [cx, y0 + 0.85, zc + sz * 0.02], [0, 0, sz], [1, 0, 0], 0.34, lin('#f2ede0'), 12);
        A.quad([cx - 0.02, y0 + 0.85, zc + sz * 0.03], [cx + 0.02, y0 + 0.85, zc + sz * 0.03], [cx + 0.02, y0 + 1.1, zc + sz * 0.03], [cx - 0.02, y0 + 1.1, zc + sz * 0.03], dk, [0, 0, sz]);
        A.quad([cx, y0 + 0.83, zc + sz * 0.03], [cx + 0.18, y0 + 0.83, zc + sz * 0.03], [cx + 0.18, y0 + 0.87, zc + sz * 0.03], [cx, y0 + 0.87, zc + sz * 0.03], dk, [0, 0, sz]); } }
      // a bell-cast pyramid of slate, a ball, the vane
      const yb = y0 + h + 0.16, yt = yb + 1.5, B = w + 0.3, m = w * 0.45;
      for (const [ux, uz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const vx = -uz, vz = ux;
        const a = [cx + ux * B + vx * B, yb, cz + uz * B + vz * B], b = [cx + ux * B - vx * B, yb, cz + uz * B - vz * B];
        const c2 = [cx + ux * m - vx * m, yb + 0.55, cz + uz * m - vz * m], d2 = [cx + ux * m + vx * m, yb + 0.55, cz + uz * m + vz * m];
        A.quad(a, b, c2, d2, sl, [ux, 0.6, uz]); A.tri(d2, c2, [cx, yt, cz], mul(sl, 1.05), [ux, 0.4, uz]); }
      capAlong(A, [cx, yt - 0.05, cz], [cx, yt + 0.85, cz], 0.025, lin('#2a2a2c'), 4, true, 0);
      boxL(A, cx - 0.09, cx + 0.09, yt + 0.05, yt + 0.23, cz - 0.09, cz + 0.09, lin('#b38a3c'));
      if (!lod) A.quad([cx, yt + 0.6, cz], [cx + 0.45, yt + 0.62, cz], [cx + 0.45, yt + 0.78, cz], [cx, yt + 0.8, cz], lin('#2a2a2c'), [0, 0, 1]);
    }
    if (P.civic === 'inn') {
      const door = (P.openings[fi] || []).find(q => (q.t === 'door' || q.t === 'cart') && q.vb < 0.6);
      const u = clamp(door ? door.uc + (door.uc > 0 ? -1.05 : 1.05) : 0, -f.w / 2 + 0.7, f.w / 2 - 0.7), v = Math.min(P.top - 0.5, (P.split || P.top) + 0.6, 3.6);
      const ir = lin('#2c2b2a');
      fbox(A, f, u - 0.04, v - 0.04, u + 0.04, v + 0.04, 0, 1.15, ir);                                               // the arm, a stay below it
      fbeam(A, f, u, v - 0.6, u, v, 0.05, 0, 0.06, ir);
      const st = [FP(f, u, v - 0.55, 0.03), FP(f, u, v - 0.02, 0.62)]; capAlong(A, st[0], st[1], 0.02, ir, 4, true, 0);
      const bc = vary(lin(['#3f5a3a', '#6b3a2e', '#2f4660', '#6a5232'][Math.floor(r() * 4)]), r, 0.05);
      fbox(A, f, u - 0.03, v - 0.82, u + 0.03, v - 0.12, 0.35, 1.05, bc);                                              // the board, its border, its emblem
      if (!lod) { for (const sg of [-1, 1]) fbox(A, f, u + sg * 0.035 - 0.005, v - 0.68, u + sg * 0.035 + 0.005, v - 0.26, 0.5, 0.9, lin(['#c9a24a', '#e8e0cc', '#b8413a'][Math.floor(r() * 3)]));
        for (const d of [0.45, 0.95]) fbeam(A, f, u, v - 0.12, u, v, 0.02, d - 0.01, d + 0.01, ir); }
    }
  }

  // ---------- 8b. Churches (villages v4) ----------
  // The web game's church is a 4 x 9 m (or 5 x 10 m) footprint; the church is drawn inside it, as a village church of the
  // Meuse and of Flanders (reference: the concept art): a west tower of stone (brick in Flanders and the marsh) with its
  // belfry, clock and a slate broach spire with a bell-cast skirt, a cross and a cock; the nave with tall arched windows,
  // quoins and a steep slate roof; a half-octagon apse at the other end; a small gabled porch before the tower door.
  // The tower stands at the end nearer a road (link(): ctx.ts). In the open world, a churchyard round it: a low stone
  // wall with its coping and a gate before the door, graves (headstones, crosses, mounds), drawn only where the ground
  // is free of roads, houses, squares and the like (link()).
  function archPoly(uc, vb, w, h, n) {                                       // a round-headed opening: its outline (u, v)
    const R = w / 2, vs = vb + h - R, pts = [[uc - R, vb], [uc + R, vb]];
    n = n || 6; for (let i = 0; i <= n; i++) { const a = Math.PI * i / n; pts.push([uc + R * Math.cos(a), vs + R * Math.sin(a)]); }
    return pts;
  }
  function archOpening(A, F, P, q, mat, r, holes) {
    const { uc, vb, w, h } = q, R = w / 2, vs = vb + h - R, z = q.rec ? -q.rec : 0, dark = lin(GLASS), frame = lin(q.t === 'door' ? '#3c2c20' : '#4a4038');
    const st = lin(P.quoin), N = [F.nx, 0, F.nz];
    if (q.rec) {                                                               // the recess and its reveals along the outline
      const poly = archPoly(uc, vb, w + 0.11, h + 0.055), rc = mat === 'brick' ? mul(lin(BRICK.b[0]), 0.88) : mixc(lin(P.stone.m), lin(P.stone.s[0]), 0.5);
      polyFace(A, F, poly, z - 0.004, mul(rc, 0.45));
      const cu = uc, cv = vb + h * 0.5;
      for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; if (i === 0 && vb < 0.05) continue;
        const mu = (a[0] + b[0]) / 2, mv = (a[1] + b[1]) / 2, nu = cu - mu, nv = cv - mv;
        A.quad(FP(F, a[0], a[1], z), FP(F, b[0], b[1], z), FP(F, b[0], b[1], 0.002), FP(F, a[0], a[1], 0.002), mul(rc, nv > 0.2 ? 1.1 : nv < -0.2 ? 0.7 : 0.9), [F.ux * nu, nv, F.uz * nu]); }
    }
    const inner = archPoly(uc, vb, w, h);
    if (q.t === 'door') {                                                      // planks up to the arch, iron straps
      polyFace(A, F, inner, z + 0.004, mul(lin(P.door), 0.45));
      const dc = lin(P.door), np = Math.max(4, Math.round(w / 0.2)), pw = w / np;
      for (let i = 0; i < np; i++) { const a = uc - R + i * pw + 0.01, b = a + pw - 0.02, top = (u) => vs + Math.sqrt(Math.max(0, R * R - (u - uc) ** 2));
        const col = vary(dc, r, 0.07); A.quad(FP(F, a, vb, z + 0.02), FP(F, b, vb, z + 0.02), FP(F, b, top(b), z + 0.02), FP(F, a, top(a), z + 0.02), col, N); }
      for (const t of [0.22, 0.62]) fbox(A, F, uc - R + 0.06, vb + h * t, uc + R - 0.06, vb + h * t + 0.06, z + 0.02, z + 0.045, lin('#2e2a26'));
    } else if (q.louvre) {                                                     // a belfry opening: dark, with louvre boards
      polyFace(A, F, inner, z + 0.004, mul(dark, 0.7));
      for (let v = vb + 0.12; v < vs; v += 0.2) A.quad(FP(F, uc - R, v, z + 0.02), FP(F, uc + R, v, z + 0.02), FP(F, uc + R, v + 0.1, z + 0.12), FP(F, uc - R, v + 0.1, z + 0.12), lin('#43392f'), [F.nx, 1, F.nz]);
    } else {                                                                   // leaded glass: a mullion and bars
      polyFace(A, F, inner, z + 0.006, dark);
      polyFace(A, F, archPoly(uc, vs - 0.3, w * 0.7, 0.3 + R * 0.7), z + 0.008, mixc(dark, [0.45, 0.5, 0.55], 0.25));
      fbox(A, F, uc - 0.025, vb, uc + 0.025, vb + h - 0.02, z, z + 0.035, frame);
      for (let v = vb + 0.45; v < vs; v += 0.45) fbox(A, F, uc - R, v - 0.015, uc + R, v + 0.015, z, z + 0.03, frame);
    }
    for (let i = 2; i + 1 < inner.length; i++) fbeam(A, F, inner[i][0], inner[i][1], inner[i + 1][0], inner[i + 1][1], 0.06, z, z + 0.05, frame);
    // the surround: voussoirs round the arch with a keystone, jambs of long and short blocks, a sill
    const sc = () => vary(st, r, 0.05), nv = 7, R1 = R + 0.06, R2 = R + 0.32;
    for (let i = 0; i < nv; i++) { const a0 = Math.PI * i / nv, a1 = Math.PI * (i + 1) / nv, am = (a0 + a1) / 2, rr = (R1 + R2) / 2 + (i === 3 ? 0.04 : 0);
      fbeam(A, F, uc + rr * Math.cos(a0 + 0.02), vs + rr * Math.sin(a0 + 0.02), uc + rr * Math.cos(a1 - 0.02), vs + rr * Math.sin(a1 - 0.02), (R2 - R1) + (i === 3 ? 0.08 : 0), 0, i === 3 ? 0.12 : 0.09, i === 3 ? mul(st, 1.05) : sc()); void am; }
    for (const sg of [-1, 1]) { let v = vb, i = 0; const e = uc + sg * (R + 0.06);
      while (v < vs - 0.05) { const bh = Math.min(0.36, vs - v), bw = i % 2 ? 0.2 : 0.3; fbox(A, F, sg < 0 ? e - bw : e, v + 0.01, sg < 0 ? e : e + bw, v + bh - 0.01, 0, 0.085, sc()); v += bh; i++; } }
    if (q.t !== 'door') fbox(A, F, uc - R - 0.14, vb - 0.12, uc + R + 0.14, vb, 0, 0.14, sc(), true);
    holes.push({ u0: uc - R - 0.4, u1: uc + R + 0.4, v0: vb - (q.t === 'door' ? 0.3 : 0.14), v1: vb + h + 0.32 });
  }

  function churchPlan(P, r, ctx) {
    const reg = P.region, Lx = P.Lx, Lz = P.Lz, ts = (ctx && ctx.ts) || 1, brick = reg === 'flanders' || reg === 'marsh';
    const T = clamp(Lz * 0.74, 2.8, 3.7), Zn = Lz / 2 - 0.15, Ra = Math.min(1.5, Zn - 0.3);
    const xT0 = ts * (Lx / 2 - T), xA = -ts * (Lx / 2 - Ra);
    const top = 5.2 + r() * 0.6, pitch = 52 + r() * 3, rh = Zn * Math.tan(pitch * Math.PI / 180), k = rh / Zn;
    const wall = brick ? 'brick' : 'rubble';
    Object.assign(P, { church: true, ts, wall, upper: wall, cover: 'slate', storeys: 1, barn: false, big: true, top, rh, k, shape: 'gable', parapet: false, dormers: [], chimney: null, lean: null, stair: null });
    P.coverPal = COVER.slate; P.coverBase = lin(pick(r, COVER.slate));
    P.white = pick(r, WHITE); P.door = pick(r, ['#5b3a22', '#4e3426', '#3f4a3c']); P.timber = pick(r, TIMBER); P.plaster = pick(r, PLASTER); P.frame = '#5d4a36'; P.shutter = null; P.tar = false;
    P.tower = { T, cx: ts * (Lx / 2 - T / 2), H: 11.2 + r() * 2.6, S: 8.5 + r() * 3.5, clock: r() < 0.75 };
    P.apse = { x: xA, R: Ra, top: top - 0.55, dir: -ts };
    const x0 = xA, x1 = xT0 + ts * 0.3, Ln = Math.abs(x1 - x0);
    const N = { kind: 'house', region: reg, seed: P.seed ^ 0x9e37, Lx: Ln, Lz, stone: P.stone, quoin: P.quoin, openings: [[], [], [], []], body: { cx: (x0 + x1) / 2, cz: 0, X: Ln / 2, Z: Zn },
      wall, upper: wall, storeys: 1, cover: 'slate', shape: 'gable', pitch, top, rh, k, ov: 0.26, ovg: 0.22, ys: top + rh, k2: k, parapet: false, lean: null, stair: null, barn: false, big: true,
      split: top, dormers: [], chimney: null, coverPal: P.coverPal, coverBase: P.coverBase, white: P.white, frame: P.frame, shutter: null, door: P.door, timber: P.timber, plaster: P.plaster, tar: false, nave: true };
    const nwin = Math.max(1, Math.round((Ln - 0.6) / 2.2));
    for (const f of [0, 1]) for (let i = 0; i < nwin; i++) { const u = -Ln / 2 + 0.3 + (Ln - 0.6) * (i + 0.5) / nwin; N.openings[f].push({ t: 'win', arch: true, uc: f === 0 ? u : -u, vb: 1.75, w: 0.86, h: Math.min(2.7, top - 2.3) }); }
    if (Ln > 3.2 && r() < 0.6) { const f = r() < 0.5 ? 0 : 1; const o = N.openings[f][0]; if (o) Object.assign(o, { t: 'door', vb: 0, w: 0.95, h: 2.2, rec0: 0.18 }); }   // a side door
    N.openings[ts > 0 ? 3 : 2].push({ t: 'oculus', uc: 0, vb: top + 0.45, w: 0.62, h: 0.62 });
    N.ridge = top + rh; N.xr = ridgeEnd(N);
    P.nave = N; P.ridge = N.ridge; P.xr = N.xr; P.body = { cx: N.body.cx, cz: 0, X: Ln / 2, Z: Zn };
    P.yard = (ctx && ctx.yard) || null;
  }
  // a slope object (as slopes() makes) for a triangle or a trapezium: eave midpoint E, along-axis Al, apex point Q (the
  // half width runs from w0 at the eave to w1 at Q)
  function slopeTo(E, Al, Q, w0, w1, out) {
    const S0 = [Q[0] - E[0], Q[1] - E[1], Q[2] - E[2]], T = Math.hypot(...S0), S = S0.map(v => v / T);
    let Nn = [S[1] * Al[2] - S[2] * Al[1], S[2] * Al[0] - S[0] * Al[2], S[0] * Al[1] - S[1] * Al[0]];
    if (Nn[0] * out[0] + Nn[1] * out[1] + Nn[2] * out[2] < 0) Nn = Nn.map(v => -v);
    const l = Math.hypot(...Nn); Nn = Nn.map(v => v / l);
    return { E, Al, S, Nn, T, hw: (t) => lerp(w0, w1, clamp(t / T, 0, 1)), side: false };
  }
  function church(A, P, r, lod) {
    A.eave = P.top; body(A, P.nave, r, lod);
    apse(A, P, r, lod);
    tower(A, P, r, lod);
    if (!lod && P.yard) churchyard(A, P, r);
  }
  function apse(A, P, r, lod) {
    const N = P.nave, { x: xa, R, top, dir } = P.apse, n = 4, pts = [];
    for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + Math.PI * i / n; pts.push([xa + dir * R * Math.cos(a), R * Math.sin(a)]); }
    const core = N.wall === 'brick' ? lin(BRICK.m) : lin(N.stone.m), avg = N.wall === 'brick' ? lin(BRICK.b[0]) : mixc(lin(N.stone.m), lin(N.stone.s[0]), 0.6);
    A.eave = top;
    for (let i = 0; i < n; i++) {
      const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], L = Math.hypot(x1 - x0, z1 - z0);
      let ux = (x1 - x0) / L, uz = (z1 - z0) / L, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
      if (-uz * (mx - xa) + ux * mz < 0) { ux = -ux; uz = -uz; }
      const F = face(mx, mz, ux, uz, L), holes = [];
      const win = !lod && (i === 1 || i === 2) ? [{ t: 'win', arch: true, uc: 0, vb: 1.8, w: 0.5, h: Math.min(1.9, top - 2.4), rec: 0.16 }] : [];
      polyFace(A, F, [[-L / 2 - 0.02, -1.2], [L / 2 + 0.02, -1.2], [L / 2 + 0.02, top], [-L / 2 - 0.02, top]], 0, lod ? avg : core, win.map(q => archPoly(q.uc, q.vb, q.w + 0.11, q.h + 0.055)));
      if (lod) continue;
      for (const q of win) opening(A, F, N, q, N.wall, r, holes);
      wallBand(A, F, N, N.wall, -L / 2, L / 2, -0.25, top, holes, r, null, false);
    }
    A.eave = null;
    // the roof: a half cone of slates from the eave ring to the apex on the nave's gable
    const ov = 0.28, kk = Math.tan(50 * Math.PI / 180), apex = [xa, top + R * kk * 0.92, 0], eY = top - ov * kk * 0.92, ring = pts.map(([x, z]) => { const dx = x - xa, dz = z, l = Math.hypot(dx, dz) || 1; return [xa + dx / l * (R + ov), eY, dz / l * (R + ov)]; });
    ring[0][0] = xa; ring[n][0] = xa;
    const base = N.coverBase, under = mul(lin(N.timber), 0.8);
    for (let i = 0; i < n; i++) {
      const a = ring[i], b = ring[i + 1], E = [(a[0] + b[0]) / 2, eY, (a[2] + b[2]) / 2], L = Math.hypot(b[0] - a[0], b[2] - a[2]), Al = [(b[0] - a[0]) / L, 0, (b[2] - a[2]) / L];
      const out = [E[0] - xa, 0.5, E[2]];
      A.tri(a, b, apex, lod ? base : mul(base, 0.7), out);
      A.tri([a[0], a[1] - 0.15, a[2]], [b[0], b[1] - 0.15, b[2]], [apex[0], apex[1] - 0.15, apex[2]], under, [-out[0], -1, -out[2]]);
      A.quad([a[0], a[1] - 0.15, a[2]], [b[0], b[1] - 0.15, b[2]], [b[0], b[1] + 0.08, b[2]], [a[0], a[1] + 0.08, a[2]], mul(base, 0.6), [out[0], 0, out[2]]);
      if (lod) continue;
      const sl = slopeTo(E, Al, apex, L / 2, 0, out);
      tiles(A, N, sl, r, []);
      if (i > 0) capAlong(A, [a[0], a[1] + 0.06, a[2]], [apex[0], apex[1] + 0.04, apex[2]], 0.1, mul(base, 0.8), 4, false, 0.6);
    }
  }
  function tower(A, P, r, lod) {
    const W = P.tower, T = W.T, cx = W.cx, H = W.H, hw = T / 2, ts = P.ts, N = P.nave, brick = N.wall === 'brick';
    const F = [face(cx, hw, 1, 0, T), face(cx, -hw, -1, 0, T), face(cx + hw, 0, 0, -1, T), face(cx - hw, 0, 0, 1, T)];
    const outer = ts > 0 ? 2 : 3, core = brick ? lin(BRICK.m) : lin(N.stone.m), avg = brick ? lin(BRICK.b[0]) : mixc(lin(N.stone.m), lin(N.stone.s[0]), 0.6);
    const ops = [[], [], [], []], vb0 = H - 3.0;
    for (let fi = 0; fi < 4; fi++) {
      if (T >= 3.1) for (const s of [-1, 1]) ops[fi].push({ t: 'win', arch: true, louvre: true, uc: s * 0.5, vb: vb0, w: 0.56, h: 1.85, rec: 0.3 });
      else ops[fi].push({ t: 'win', arch: true, louvre: true, uc: 0, vb: vb0, w: 0.8, h: 1.95, rec: 0.3 });
      if (fi === outer) { ops[fi].push({ t: 'door', arch: true, uc: 0, vb: 0, w: 1.2, h: 2.7, rec: 0.22 }); ops[fi].push({ t: 'win', arch: true, uc: 0, vb: 4.3, w: 0.55, h: 1.3, rec: 0.18 }); }
      else if (fi < 2) ops[fi].push({ t: 'win', arch: true, uc: 0, vb: 5.0, w: 0.3, h: 1.0, rec: 0.14 });
    }
    A.eave = H;
    for (let fi = 0; fi < 4; fi++) {
      const f = F[fi], back = fi === (ts > 0 ? 3 : 2);
      polyFace(A, f, [[-hw, -1.2], [hw, -1.2], [hw, H], [-hw, H]], 0, lod ? avg : core, lod ? [] : ops[fi].map(q => archPoly(q.uc, q.vb, q.w + 0.11, q.h + 0.055)));
      if (lod) { for (const q of ops[fi]) if (q.louvre || q.t === 'door') polyFace(A, f, archPoly(q.uc, q.vb, q.w, q.h), 0.02, q.t === 'door' ? mul(lin(P.door), 0.6) : lin(GLASS)); continue; }
      const holes = [];
      for (const q of ops[fi]) opening(A, f, N, q, N.wall, r, holes);
      if (W.clock && (fi === outer || fi < 2 && fi === 0)) {               // a clock face under the belfry
        const cv = vb0 - 0.85, cu = 0, R0 = 0.55, ring = [];
        for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI * 2; ring.push([cu + Math.cos(a) * R0, cv + Math.sin(a) * R0]); }
        for (let i = 0; i < 12; i++) A.tri(FP(f, cu, cv, 0.1), FP(f, ring[i][0], ring[i][1], 0.1), FP(f, ring[i + 1][0], ring[i + 1][1], 0.1), lin('#e8e2d2'), [f.nx, 0, f.nz]);
        for (let i = 0; i < 12; i++) fbeam(A, f, ring[i][0], ring[i][1], ring[i + 1][0], ring[i + 1][1], 0.12, 0, 0.12, lin('#3a3632'));
        fbeam(A, f, cu, cv, cu + 0.32, cv + 0.12, 0.05, 0.1, 0.13, lin('#2a2622')); fbeam(A, f, cu, cv, cu - 0.08, cv + 0.42, 0.05, 0.1, 0.13, lin('#2a2622'));
        holes.push({ u0: cu - R0 - 0.1, u1: cu + R0 + 0.1, v0: cv - R0 - 0.1, v1: cv + R0 + 0.1 });
      }
      for (const y of [4.0, vb0 - 0.35]) { fbox(A, f, -hw - 0.04, y, hw + 0.04, y + 0.18, 0, 0.1, vary(lin(N.quoin), r, 0.03), true); holes.push({ u0: -hw, u1: hw, v0: y, v1: y + 0.18 }); }
      fbox(A, f, -hw - 0.1, H - 0.3, hw + 0.1, H, 0, 0.16, vary(lin(N.quoin), r, 0.03), true);                    // the cornice
      holes.push({ u0: -hw, u1: hw, v0: H - 0.3, v1: H + 0.1 });
      if (!brick) { let v = 0, i = 0; while (v < H - 0.35) { const bh = Math.min(H - 0.3 - v, 0.34 + r() * 0.06); for (const sg of [-1, 1]) { const la = (i + (sg > 0 ? 1 : 0)) % 2 ? 0.5 : 0.3, e = sg * hw;
            fbox(A, f, sg < 0 ? e : e - la, v + 0.012, sg < 0 ? e + la : e, v + bh - 0.012, 0, 0.06, vary(lin(N.quoin), r, 0.05)); holes.push({ u0: sg < 0 ? e - 0.01 : e - la - 0.03, u1: sg < 0 ? e + la + 0.03 : e + 0.01, v0: v, v1: v + bh }); } v += bh; i++; } }
      wallBand(A, f, N, N.wall, -hw, hw, back ? N.top + N.rh - 0.4 : -0.25, H - 0.3, holes, r, null, false);
      if (back) wallBand(A, f, N, N.wall, -hw, hw, -0.25, N.top + N.rh - 0.4, holes.concat([{ u0: -N.body.Z - 0.35, u1: N.body.Z + 0.35, v0: -1, v1: N.top + N.rh }]), r, null, false);
    }
    A.eave = null;
    // the porch before the door: a gabled front with a round arch, its two side walls, a small slate roof
    if (!lod) {
      const fo = F[outer], pd = 0.9, pw = 2.0, ph = 2.75, sc = lin(N.quoin), rr = 0.85, y0 = ph;
      const Ff = face(fo.ox + fo.nx * pd, fo.oz + fo.nz * pd, fo.ux, fo.uz, pw), wc = brick ? lin(BRICK.b[1]) : vary(lin(N.stone.s[0]), r, 0.03);
      polyFace(A, Ff, [[-pw / 2, -0.3], [pw / 2, -0.3], [pw / 2, y0], [0, y0 + rr * 0.92], [-pw / 2, y0]], 0, wc, [archPoly(0, 0, 1.15, 2.3)]);
      for (const sg of [-1, 1]) {                                            // the side walls and the arch's thickness
        const Fs = face(fo.ox + fo.ux * sg * pw / 2 + fo.nx * pd / 2, fo.oz + fo.uz * sg * pw / 2 + fo.nz * pd / 2, -fo.nz * sg, fo.nx * sg, pd);
        fquad(A, Fs, -pd / 2, -0.3, pd / 2, y0, 0, mul(wc, 0.95));
      }
      const ap = archPoly(0, 0, 1.15, 2.3);
      for (let i = 1; i < ap.length; i++) { const a = ap[i], b = ap[(i + 1) % ap.length]; if (i === ap.length - 1) break;
        A.quad(FP(fo, a[0], a[1], pd), FP(fo, b[0], b[1], pd), FP(fo, b[0], b[1], pd - 0.3), FP(fo, a[0], a[1], pd - 0.3), mul(wc, 0.8), [-fo.ux * a[0], -(a[1] - 1.7), -fo.uz * a[0]]); }
      for (let i = 2; i + 1 < ap.length; i++) fbeam(A, Ff, ap[i][0] * 1.18, ap[i][1] * 1.02 + 0.02, ap[i + 1][0] * 1.18, ap[i + 1][1] * 1.02 + 0.02, 0.2, 0, 0.07, vary(sc, r, 0.05));
      const c = mul(N.coverBase, 0.95);
      for (const sg of [-1, 1]) A.quad(FP(fo, sg * (pw / 2 + 0.22), y0 - 0.12, pd + 0.18), FP(fo, 0, y0 + rr, pd + 0.18), FP(fo, 0, y0 + rr, 0), FP(fo, sg * (pw / 2 + 0.22), y0 - 0.12, 0), c, [fo.ux * sg, 1, fo.uz * sg]);
      fbox(A, fo, -1.15, -0.3, 1.15, 0.12, 0, pd + 0.45, vary(lin(BLUESTONE), r, 0.04));                      // the step
    }
    // the spire: a bell-cast skirt, then a square broach spire of slates to the cross
    const base = N.coverBase, y0 = H - 0.05, w0 = hw + 0.32, y1 = H + 1.0, w1 = hw - 0.12, apex = [cx, H + W.S, 0];
    const dirs = [[0, 1], [0, -1], [1, 0], [-1, 0]];
    for (const [dx, dz] of dirs) {
      const out = [dx, 0.4, dz], Al = [dz, 0, -dx];
      const E0 = [cx + dx * w0, y0, dz * w0], E1 = [cx + dx * w1, y1, dz * w1];
      const corners = (E, w) => [[E[0] - Al[0] * w, E[1], E[2] - Al[2] * w], [E[0] + Al[0] * w, E[1], E[2] + Al[2] * w]];
      const [a0, b0] = corners(E0, w0), [a1, b1] = corners(E1, w1);
      A.quad(a0, b0, b1, a1, lod ? base : mul(base, 0.7), out); A.tri(a1, b1, apex, lod ? base : mul(base, 0.7), out);
      A.quad([a0[0], a0[1] - 0.14, a0[2]], [b0[0], b0[1] - 0.14, b0[2]], [b0[0], b0[1] + 0.06, b0[2]], [a0[0], a0[1] + 0.06, a0[2]], mul(base, 0.6), [dx, 0, dz]);
      if (lod) continue;
      tiles(A, N, slopeTo(E0, Al, E1, w0, w1, out), r, []);
      tiles(A, N, slopeTo(E1, Al, apex, w1, 0.02, out), r, []);
      capAlong(A, [b0[0], b0[1] + 0.06, b0[2]], [b1[0], b1[1] + 0.06, b1[2]], 0.09, mul(base, 0.75), 3, false, 0.6);
      capAlong(A, [b1[0], b1[1] + 0.06, b1[2]], [apex[0], apex[1], apex[2]], 0.09, mul(base, 0.75), 3, false, 0.6);
    }
    // the cross and the cock
    const iron = lin('#3a3630'), gold = lin('#b8913e'), yt = H + W.S;
    boxL(A, cx - 0.05, cx + 0.05, yt - 0.1, yt + 1.4, -0.05, 0.05, iron);
    boxL(A, cx - 0.04, cx + 0.04, yt + 0.85, yt + 0.93, -0.38, 0.38, iron);
    if (!lod) { boxL(A, cx - 0.22, cx + 0.2, yt + 1.4, yt + 1.62, -0.03, 0.03, gold); boxL(A, cx + 0.12, cx + 0.22, yt + 1.6, yt + 1.75, -0.03, 0.03, gold); capAlong(A, [cx, yt - 0.08, 0], [cx, yt + 0.1, 0], 0.11, gold, 6, true); }
  }
  function churchyard(A, P, r) {
    const Y = P.yard, sc = P.stone, wallH = 0.85, th = 0.4, ts = P.ts, gate = [ts * (P.Lx / 2) + ts * 0.5, 0];
    const cop = lin(P.quoin);
    // the wall: four runs; the run before the tower door has a gate of 1.6 m
    const runs = [[[Y.x0, Y.z1], [Y.x1, Y.z1]], [[Y.x1, Y.z0], [Y.x0, Y.z0]], [[Y.x1, Y.z1], [Y.x1, Y.z0]], [[Y.x0, Y.z0], [Y.x0, Y.z1]]];
    for (let i = 0; i < 4; i++) {
      if (Y.skip && Y.skip[i]) continue;
      const [[ax, az], [bx, bz]] = runs[i], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
      const segs = [];
      if ((i === 2 && ts > 0) || (i === 3 && ts < 0)) { const m = L / 2; segs.push([0, m - 0.8], [m + 0.8, L]); } else segs.push([0, L]);
      for (const [s0, s1] of segs) {
        if (s1 - s0 < 0.3) continue;
        const F0 = face(ax + ux * (s0 + s1) / 2, az + uz * (s0 + s1) / 2, ux, uz, s1 - s0), hw0 = (s1 - s0) / 2;
        const Fb = face(F0.ox - F0.nx * th, F0.oz - F0.nz * th, -ux, -uz, s1 - s0);
        fquad(A, F0, -hw0, -0.6, hw0, wallH, 0, lin(sc.m)); fquad(A, Fb, -hw0, -0.6, hw0, wallH, 0, lin(sc.m));
        courses(A, F0, r, { kind: 'rubble', u0: -hw0, u1: hw0, v0: -0.3, v1: wallH, pal: sc.s, ch: [0.22, 0.34], len: [0.3, 0.7], gap: 0.03, gapv: 0.03, d: [0.02, 0.045], vary: 0.07, soft: true });
        courses(A, Fb, r, { kind: 'rubble', u0: -hw0, u1: hw0, v0: -0.3, v1: wallH, pal: sc.s, ch: [0.22, 0.34], len: [0.3, 0.7], gap: 0.03, gapv: 0.03, d: [0.02, 0.045], vary: 0.07, soft: true });
        // the coping and the run's ends
        const p0 = [ax + ux * s0, az + uz * s0], p1 = [ax + ux * s1, az + uz * s1], nx = F0.nx, nz = F0.nz;
        const c = [[p0[0] + nx * 0.06, p0[1] + nz * 0.06], [p1[0] + nx * 0.06, p1[1] + nz * 0.06], [p1[0] - nx * (th + 0.06), p1[1] - nz * (th + 0.06)], [p0[0] - nx * (th + 0.06), p0[1] - nz * (th + 0.06)]];
        A.quad([c[0][0], wallH + 0.12, c[0][1]], [c[1][0], wallH + 0.12, c[1][1]], [c[2][0], wallH + 0.12, c[2][1]], [c[3][0], wallH + 0.12, c[3][1]], vary(cop, r, 0.03), [0, 1, 0]);
        for (const [p, q] of [[c[0], c[1]], [c[2], c[3]]]) A.quad([p[0], wallH, p[1]], [q[0], wallH, q[1]], [q[0], wallH + 0.12, q[1]], [p[0], wallH + 0.12, p[1]], mul(cop, 0.85), [p[0] === c[0][0] && p[1] === c[0][1] ? nx : -nx, 0, p[0] === c[0][0] && p[1] === c[0][1] ? nz : -nz]);
        for (const [e, sg] of [[p0, -1], [p1, 1]]) { const Fe = face(e[0] - nx * th / 2, e[1] - nz * th / 2, -nz * sg, nx * sg, th); fquad(A, Fe, -th / 2, -0.6, th / 2, wallH, 0, lin(sc.m)); }
      }
    }
    // the gate piers
    for (const s of [-1, 1]) { const gx = ts > 0 ? Y.x1 : Y.x0, gz = s * 0.85 + (Y.z0 + Y.z1) / 2; boxL(A, gx - 0.22 - (ts > 0 ? 0.2 : -0.2) * 0, gx + 0.22, -0.5, 1.35, gz - 0.22, gz + 0.22, vary(cop, r, 0.04)); boxL(A, gx - 0.28, gx + 0.28, 1.35, 1.48, gz - 0.28, gz + 0.28, mul(cop, 0.95)); }
    void gate;
    // graves, in rows on the free sides of the church (not on the path from the gate to the door)
    const free = (x, z, m) => !(Math.abs(x - P.body.cx) < P.Lx / 2 + m && Math.abs(z) < P.Lz / 2 + m) && x > Y.x0 + 0.6 && x < Y.x1 - 0.6 && z > Y.z0 + 0.6 && z < Y.z1 - 0.6 && !(Math.abs(z) < 1.2 && ts * x > P.Lx / 2 - 0.5);
    const stoneC = lin(sc.s[0]);
    for (let gx = Y.x0 + 1.0; gx < Y.x1 - 0.8; gx += 1.25) for (let gz = Y.z0 + 0.9; gz < Y.z1 - 0.6; gz += 1.9) {
      const x = gx + (r() - 0.5) * 0.3, z = gz + (r() - 0.5) * 0.25;
      if (!free(x, z, 0.5) || r() < 0.3 || (Y.bad || []).some(([bx, bz]) => Math.abs(bx - x) < 0.9 && Math.abs(bz - z) < 0.9)) continue;
      const kind = r(), tilt = (r() - 0.5) * 0.12, c = vary(kind < 0.45 ? stoneC : kind < 0.75 ? lin('#5d4a36') : lin('#3d3a36'), r, 0.06);
      if (kind < 0.45) {                                                    // a headstone with a rounded top, a slab before it
        boxL(A, x - 0.05, x + 0.05, -0.3, 0.6, z - 0.26, z + 0.26, c); capAlong(A, [x - 0.05, 0.6, z], [x + 0.05, 0.6, z], 0.26, c, 5, false, 0);
        boxL(A, x + 0.08, x + 1.0, -0.3, 0.06 + tilt * 0.3, z - 0.28, z + 0.28, vary(lin('#7c7a68'), r, 0.06));
      } else {                                                              // a wooden or an iron cross on a mound of earth
        boxL(A, x - 0.04, x + 0.04, -0.3, 0.95, z - 0.035, z + 0.035, c); boxL(A, x - 0.04, x + 0.04, 0.58, 0.66, z - 0.24, z + 0.24, c);
        boxL(A, x + 0.06, x + 0.95, -0.3, 0.1, z - 0.26, z + 0.26, vary(lin('#6b5a3e'), r, 0.06));
      }
    }
  }

  // ---------- 9. Public: make, stream, nest ----------
  const live = [];                                                          // every house made since the last begin()
  let MATR = null, NEAR = 190, budgetMs = 5, lastScan = 0, queue = [], linked = false, STATS = { made: 0, full: 0, msFar: 0, msFull: 0, trisFull: 0, trisFar: 0 };
  function begin(mat, L) { MATR = mat; LV = L || null; live.length = 0; NESTG = null; queue = []; lastScan = 0; linked = false; FREE = OCC = null; STATS = { made: 0, full: 0, msFar: 0, msFull: 0, trisFull: 0, trisFar: 0 }; PLANS.clear(); }
  // the house's object: a group with its far mesh at once; the full mesh is added by stream() or full()
  function make(o, kind, region, Lx, Lz, opts) {
    const t0 = performance.now();
    const P = plan(o, kind || 'house', region, Lx, Lz);
    const g = new THREE.Group(), far = new THREE.Mesh(buildGeometry(P, 1), (opts && opts.mat) || MATR);
    far.castShadow = far.receiveShadow = true;
    g.add(far);
    g.userData.house = { P, far, full: null, o, kind: kind || 'house', region, Lx, Lz };
    if (P.chimney) g.userData.chimL = [P.chimney.x, P.chimney.z, P.chimney.h1 + 0.15];
    live.push(g); STATS.made++; STATS.trisFar += far.geometry.userData.triangles; STATS.msFar += performance.now() - t0;
    return g;
  }
  // the ground round the houses by the quality (Configuració → Gràfics): Baixa none, Mitjana the gardens and woodpiles,
  // Alta and HD everything (grounds()); read from the existing settings, so no new setting is needed
  function groundLvl() { const V = window.V3D_GFX; if (!V || !V.get) return 2; return !V.get('stones') ? 0 : V.get('grass') ? 2 : 1; }
  function full(g, on) {
    const H = g.userData.house; if (!H) return;
    if (on && !H.full) {
      const t0 = performance.now();
      const lvl = H.lvl = groundLvl();
      const ry = g.rotation.y, c = Math.cos(ry), sn = Math.sin(ry), px = g.position.x, pz = g.position.z;
      const G = FREE && lvl && H.kind !== 'church' ? { lvl, ok: (lx, lz, mm) => FREE(px + lx * c + lz * sn, pz - lx * sn + lz * c, mm, g),
        dy: window.V3D_KIT ? (lx, lz) => clamp(V3D_KIT.hgt(px + lx * c + lz * sn, pz - lx * sn + lz * c) - g.position.y, -1, 1) : null } : null;
      const m = new THREE.Mesh(buildGeometry(H.P, 0, G), H.far.material); m.castShadow = m.receiveShadow = true;
      g.add(m); H.full = m; H.far.visible = false; if (window.V3D_PERF) V3D_PERF.shadowProxy(m, H.far); STATS.full++; STATS.builds = (STATS.builds || 0) + 1; if (H.P.terrace) STATS.buildsTown = (STATS.buildsTown || 0) + 1; STATS.trisFull += m.geometry.userData.triangles; STATS.msFull += performance.now() - t0;
    } else if (!on && H.full) {
      if (window.V3D_PERF) V3D_PERF.shadowProxy(H.full, null);            // (perf3d.js: the far mesh cast the full house's shadow)
      g.remove(H.full); H.full.geometry.dispose(); STATS.trisFull -= H.full.geometry.userData.triangles; H.full = null; H.far.visible = true; STATS.full--;
    }
  }
  // the terraces (houses v3): once every house of the level is made, find each house's party walls (a neighbour within
  // 0.6 m along most of a face) and its street front (the free face with the most open ground before it), plan those
  // houses again as terraced town houses and rebuild their far meshes. The footprints are the items' own (x, y, w, h,
  // rot), so the transform is the one web3d.js gives the house: rotation.y = -rot - (w >= h ? 0 : pi / 2).
  function link(opts) {
    const t0 = performance.now();
    linked = true;
    // the roads (the level's road items, or opts.roads: [[x, y], ...][]) in 16 m cells: a house's street front is the
    // free face nearest a road; with no road near (the rue du rempart, the blocks' insides), the face with the most
    // open ground before it, turned away from the town's middle when that is even
    let roads = opts && opts.roads;
    if (!roads) { roads = []; const walk = (it) => { if (!it) return; if (Array.isArray(it)) { it.forEach(walk); return; } if (it._k === 'road' && it._a && Array.isArray(it._a[0])) roads.push(it._a[0]); if (it.items) it.items.forEach(walk); };
      walk(LV && LV.scene && LV.scene.items); }
    const RG = new Map(), RC = 16;
    for (const L of roads) for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i];
      for (let gx = Math.floor((Math.min(a[0], b[0]) - 12) / RC); gx <= Math.floor((Math.max(a[0], b[0]) + 12) / RC); gx++) for (let gy = Math.floor((Math.min(a[1], b[1]) - 12) / RC); gy <= Math.floor((Math.max(a[1], b[1]) + 12) / RC); gy++) {
        const k = gx * 4096 + gy; if (!RG.has(k)) RG.set(k, []); RG.get(k).push([a, b]); } }
    const roadD = (x, y) => { let d = 99; for (const [a, b] of RG.get(Math.floor(x / RC) * 4096 + Math.floor(y / RC)) || []) { const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1, t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / l2, 0, 1); d = Math.min(d, Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t)); } return d; };
    const forts = (opts && opts.forts) || (window.WALK_OPEN && WALK_OPEN[(LV && LV.walk) || 'mon1'] && WALK_OPEN[(LV && LV.walk) || 'mon1']._fortPlans) || [];
    const inFort = (x, y) => !!window.V3D_FORT && forts.some(p => { try { return V3D_FORT.zone(p, x, y) === 5; } catch (e) { return false; } });   // inside a fortress town
    const places = (opts && opts.places) || (LV && LV.places) || (window.WALK_OPEN && WALK_OPEN.mon1 && WALK_OPEN.mon1.places) || [];
    const T = live.map(g => { const H = g.userData.house, o = H.o, rot = o.rot || 0, w = o.w || 8, h = o.h || 5;
      return { g, H, o, e: [Math.cos(rot), Math.sin(rot)], hw: w / 2, hh: h / 2, rad: Math.hypot(w, h) / 2, th: -rot - (w >= h ? 0 : Math.PI / 2) }; });
    const cell = 12, grid = new Map(), K = (i, j) => i * 100003 + j;
    for (const t of T) { const k = K(Math.floor(t.o.x / cell), Math.floor(t.o.y / cell)); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(t); }
    const inside = (t, x, y, m) => { const dx = x - t.o.x, dy = y - t.o.y, u = dx * t.e[0] + dy * t.e[1], v = -dx * t.e[1] + dy * t.e[0]; return Math.abs(u) <= t.hw + m && Math.abs(v) <= t.hh + m; };
    let n = 0;
    FREE = freeGround(T, grid, cell, inside, roads, inFort, forts);
    // (owner, 16 December 2026) the ground the houses take, for web3d.js KIT.clear: no tree or bush of the scenery is
    // drawn through a roof or a wall, whatever builder placed it
    OCC = (x, y, m = 0) => { const i0 = Math.floor(x / cell), j0 = Math.floor(y / cell); for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) for (const t of grid.get(K(i, j)) || []) if (inside(t, x, y, m)) return true; return false; };
    if (window.V3D_KIT && V3D_KIT.clear) V3D_KIT.clear.add('houses', (x, y) => OCC(x, y, 0.6));
    for (const t of T) if (t.H.kind === 'church') linkChurch(t, roadD);
    for (const t of T) {
      const H = t.H; if (H.kind === 'barn' || H.kind === 'ruin' || H.kind === 'church') continue;
      const nb = [], i0 = Math.floor(t.o.x / cell), j0 = Math.floor(t.o.y / cell);
      for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) for (const u of grid.get(K(i, j)) || []) if (u !== t && Math.hypot(u.o.x - t.o.x, u.o.y - t.o.y) < t.rad + u.rad + 0.7) nb.push(u);
      if (!nb.length) continue;
      const c = Math.cos(t.th), sn = Math.sin(t.th), Lx = H.Lx, Lz = H.Lz;
      const at = (f, a, d) => { const lx = f === 0 ? a * Lx / 2 : f === 1 ? a * Lx / 2 : f === 2 ? Lx / 2 + d : -Lx / 2 - d, lz = f === 0 ? Lz / 2 + d : f === 1 ? -Lz / 2 - d : a * Lz / 2;
        return [t.o.x + lx * c + lz * sn, t.o.y - lx * sn + lz * c]; };
      const hitU = (p, m) => nb.find(u => inside(u, p[0], p[1], m)), hit = (p, m) => !!hitU(p, m);
      const party = [false, false, false, false], gap = [0, 0, 0, 0], open = [0, 0, 0, 0], nbF = [null, null, null, null];
      for (let f = 0; f < 4; f++) {
        let cov = 0, g = 9;
        for (const a of [-0.8, -0.5, -0.2, 0.2, 0.5, 0.8]) for (let d = 0.01; d <= 0.62; d += 0.02) { const u = hitU(at(f, a, d), 0); if (u) { cov++; g = Math.min(g, d); nbF[f] = nbF[f] || u; break; } }
        party[f] = cov >= 3; gap[f] = party[f] ? g : 0;
        for (const a of [-0.6, 0, 0.6]) for (const d of [1.5, 3, 4.5]) if (!hit(at(f, a, d), 0.2)) open[f]++;
      }
      if (!party.some(Boolean) && !inFort(t.o.x, t.o.y)) {                   // a house of a fortress town is a town house, terraced or not
        // a free house or barn whose back is nearer a road than its front is turned round (half a turn: the same footprint)
        const p0 = at(0, 0, 1), p1 = at(1, 0, 1), d0 = roadD(p0[0], p0[1]), d1 = roadD(p1[0], p1[1]);
        if (d1 < 14 && d1 < d0 - 1 && !H.flip) {
          H.flip = H.P.flip = true; t.g.rotation.y += Math.PI;
          const C = H.P.chimney; if (C && t.g.userData.chim) { const a = t.g.rotation.y, ca = Math.cos(a), sa = Math.sin(a); t.g.userData.chim = [H.o.x + C.x * ca + C.z * sa, H.o.y - C.x * sa + C.z * ca, C.h1 + 0.15]; }
          STATS.turned = (STATS.turned || 0) + 1;
        }
        continue;
      }
      let street = -1, rbest = 9;
      for (let f = 0; f < 4; f++) if (!party[f]) { const p = at(f, 0, 1.0), d = roadD(p[0], p[1]); if (d < rbest - 1.5) { rbest = d; street = f; } }
      if (street < 0) {
        let tc = null, td = 1e9; for (const q of places) if (q.k === 'town') { const d = Math.hypot(q.x - t.o.x, q.y - t.o.y); if (d < td) { td = d; tc = q; } }
        let best = -1e9;
        for (let f = 0; f < 4; f++) if (!party[f]) { const p = at(f, 0, 1.0), m = at(f, 0, 0), away = tc ? ((p[0] - m[0]) * (t.o.x - tc.x) + (p[1] - m[1]) * (t.o.y - tc.y)) / (Math.hypot(t.o.x - tc.x, t.o.y - tc.y) || 1) : 0;
          const sc = open[f] + 0.6 * away + (f < 2 ? 0.05 : 0); if (sc > best) { best = sc; street = f; } }
      }
      if (street < 0) continue;
      PLANS.delete(H.P.seed + ':' + H.kind);
      H.P = plan(H.o, H.kind, H.region, Lx, Lz, { party, gap, street });
      if (H.full) full(t.g, false);
      t.g.remove(H.far); STATS.trisFar -= H.far.geometry.userData.triangles; H.far.geometry.dispose();
      const far = new THREE.Mesh(buildGeometry(H.P, 1), H.far.material); far.castShadow = far.receiveShadow = true;
      t.g.add(far); H.far = far; STATS.trisFar += far.geometry.userData.triangles;
      t.nbF = nbF; t.linked = true;
      const C = H.P.chimney;
      if (C) { t.g.userData.chimL = [C.x, C.z, C.h1 + 0.15]; if (t.g.userData.chim) t.g.userData.chim = [H.o.x + C.x * c + C.z * sn, H.o.y - C.x * sn + C.z * c, C.h1 + 0.15]; }
      n++;
    }
    // how high each party wall is hidden by its neighbour (its eaves): the masonry is drawn above that only
    for (const t of T) if (t.linked) t.H.P.partyH = t.nbF.map((u, f) => t.H.P.party[f] && u ? Math.max(0, u.H.P.top - 0.1) : 0);
    STATS.terraced = n;
    civicLink(T, roadD);
    STATS.msLink = performance.now() - t0;
    lastScan = 0;
  }
  // ---------- 9b. Free ground near the houses (villages v4) ----------
  // What the view may put on the ground round the houses (churchyards, gardens, the street's things): never on a road
  // or a street (with its verge), in a river, across a fence, a hedge or a wall line, in another house, on a square,
  // a post, a stop, a sign or a prop of the level, in a camp, by a mill, or on a fortress's works. free(x, y, m, self).
  let FREE = null, OCC = null;
  function segGrid(lines, C) {                                               // [[pts, hw]] in C m cells
    const G = new Map();
    for (const [L, hw] of lines) for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i], pad = hw + 4;
      for (let gx = Math.floor((Math.min(a[0], b[0]) - pad) / C); gx <= Math.floor((Math.max(a[0], b[0]) + pad) / C); gx++) for (let gy = Math.floor((Math.min(a[1], b[1]) - pad) / C); gy <= Math.floor((Math.max(a[1], b[1]) + pad) / C); gy++) {
        const k = gx * 8192 + gy; if (!G.has(k)) G.set(k, []); G.get(k).push([a, b, hw]); } }
    return (x, y, m) => { for (const [a, b, hw] of G.get(Math.floor(x / C) * 8192 + Math.floor(y / C)) || []) { const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1, t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / l2, 0, 1); if (Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t) < hw + m) return true; } return false; };
  }
  const arr = (Q) => (Array.isArray(Q) ? Q : Q && typeof Q === 'object' ? Object.values(Q) : []).flatMap(q => Array.isArray(q) && q.length && typeof q[0] === 'object' ? q : [q]);
  function freeGround(T, grid, cell, inside, roads, inFort, forts) {
    const W = window.WALK_OPEN && LV && LV.world ? WALK_OPEN[LV.walk || 'mon1'] : null, items = [];
    const walk = (it) => { if (!it) return; if (Array.isArray(it)) { it.forEach(walk); return; } if (it._k && it._a) items.push(it); if (it.items) it.items.forEach(walk); };
    walk(LV && LV.scene && LV.scene.items);
    const lines = roads.map(L => [L, 3.4]);
    for (const it of items) if ((it._k === 'fence' || it._k === 'hedge' || it._k === 'wall') && Array.isArray(it._a[0]) && Array.isArray(it._a[0][0])) lines.push([it._a[0], 0.9]);
    if (W) { for (const s of arr(W.streets)) lines.push([s.pts, 5.1]); for (const s of arr(W.narrows)) lines.push([s.pts, (s.hw || 6) - 1]);
      for (const w of arr(W.waters)) if (!w.sea && w.pts) lines.push([w.pts, (w.width || 4) / 2 + 2]);
      for (const id in (W.townStreets || {})) { const S = W.townStreets[id]; for (const L of (Array.isArray(S) ? S : S && S.lines || [])) if (Array.isArray(L) && Array.isArray(L[0])) lines.push([L, 3]); } }
    const seg = segGrid(lines, 16), pts = [];
    if (W) {
      for (const q of arr(W.squares)) pts.push([q.x, q.y, q.r + 1.2]);
      for (const q of arr(W.props)) pts.push([q[1], q[2], 1.9]);
      for (const q of arr(W.posts)) pts.push([q.x, q.y, 10]);
      for (const q of arr(W.pois)) pts.push([q.x, q.y, 5]);
      for (const q of arr(W.signs)) pts.push([q.x, q.y, 1.6]);
      for (const q of arr(W.camps)) pts.push([q.x, q.y, 28]);
      for (const q of arr(W.mills)) if (q && q.x != null) pts.push([q.x, q.y, 7]);
      for (const [k, m] of [['lavoirs', 4], ['shops', 2.5]]) { const Q = W[k]; for (const q of Array.isArray(Q) ? Q : Q ? Object.values(Q) : []) if (q && q.x != null) pts.push([q.x, q.y, m]); }
    }
    const PG = new Map(); for (const p of pts) for (let gx = Math.floor((p[0] - p[2]) / 16); gx <= Math.floor((p[0] + p[2]) / 16); gx++) for (let gy = Math.floor((p[1] - p[2]) / 16); gy <= Math.floor((p[1] + p[2]) / 16); gy++) { const k = gx * 8192 + gy; if (!PG.has(k)) PG.set(k, []); PG.get(k).push(p); }
    const hasForts = forts && forts.length && window.V3D_FORT;
    // outside the open world a ploughed field may begin behind a house: no garden wall across its furrows
    const FL = LV && !LV.world ? items.filter(it => it._k === 'field' && Array.isArray(it._a[0]) && (it._a[1] || {}).kind !== 'meadow').map(it => it._a[0]) : [];
    const inPoly = (P, x, y) => { let q = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) q = !q; return q; };
    return (x, y, m = 0, self) => {
      if (seg(x, y, m)) return false;
      for (const P of FL) if (inPoly(P, x, y)) return false;
      for (const p of PG.get(Math.floor(x / 16) * 8192 + Math.floor(y / 16)) || []) if (Math.hypot(x - p[0], y - p[1]) < p[2] + m) return false;
      const i0 = Math.floor(x / cell), j0 = Math.floor(y / cell);
      for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) for (const u of grid.get(i * 100003 + j) || []) if (u !== self && u.g !== self && inside(u, x, y, 0.4 + m)) return false;
      if (hasForts) for (const p of forts) { try { const z = V3D_FORT.zone(p, x, y); if (z && z !== 5) return false; } catch (e) { /* no plan */ } }
      return true;
    };
  }
  // the town hall and the inn by each square, an inn in each village without one (8d); the mill houses for the water
  function civicLink(T, roadD) {
    const W = window.WALK_OPEN && LV && LV.world ? WALK_OPEN[LV.walk || 'mon1'] : null; if (!W) return;
    const used = new Set(), ok = (t) => t.H.kind === 'house' && !used.has(t) && !(t.H.P.terrace && t.H.P.street >= 2);
    const rebuild = (t) => { const H = t.H; if (H.full) full(t.g, false); t.g.remove(H.far); STATS.trisFar -= H.far.geometry.userData.triangles; H.far.geometry.dispose();
      const far = new THREE.Mesh(buildGeometry(H.P, 1), H.far.material); far.castShadow = far.receiveShadow = true; t.g.add(far); H.far = far; STATS.trisFar += far.geometry.userData.triangles; };
    const near = (x, y, R) => T.filter(t => ok(t) && Math.hypot(t.o.x - x, t.o.y - y) < R).sort((a, b) => Math.hypot(a.o.x - x, a.o.y - y) - Math.hypot(b.o.x - x, b.o.y - y));
    const front = (t) => { const f = t.H.P.terrace ? t.H.P.street : 0, s = f === 1 ? -1 : 1, c = Math.cos(t.th), sn = Math.sin(t.th), lz = s * (t.H.Lz / 2 + 2); return [t.o.x + lz * sn, t.o.y + lz * c]; };
    STATS.halls = STATS.inns = 0;
    for (const q of arr(W.squares)) {
      const C = near(q.x, q.y, q.r + 18);
      const hall = C.find(t => t.H.Lx >= 7 && (t.H.P.storeys || 2) >= 1.5);
      if (hall) { hall.H.P.civic = 'hall'; used.add(hall); rebuild(hall); STATS.halls++; }
      const inn = C.find(t => ok(t)); if (inn) { inn.H.P.civic = 'inn'; used.add(inn); rebuild(inn); STATS.inns++; }
    }
    for (const pl of arr(W.places)) {
      if (pl.x == null || arr(W.squares).some(q => Math.hypot(q.x - pl.x, q.y - pl.y) < 90)) continue;
      const inn = near(pl.x, pl.y, 70).find(t => { const p = front(t); return roadD(p[0], p[1]) < 6; });
      if (inn) { inn.H.P.civic = 'inn'; used.add(inn); rebuild(inn); STATS.inns++; }
    }
    // the water mills of water3d.js (V3D_WATER.spots.mills: the mill house's place on the bank, by its race and wheel):
    // a house of the level within 9 m of the place is the mill house (no house is added); otherwise the mill house is
    // built there, when its ground is free of roads, squares and houses, and stamped into the walk grid like a house
    // (INTERLUDE.g.grid, code 3, 1.2 m round it, as genOpen does), so nobody walks through it
    MILLS = [];
    const WS = window.V3D_WATER && V3D_WATER.spots && V3D_WATER.spots.mills;
    if (WS && WS.length) { for (const sp of WS) millSpot(T, sp, roadD); return; }
    for (const m of arr(W.mills)) {
      if (!m || m.k !== 'water' || m.x == null) continue;
      let best = null, bd = 16;
      for (const t of T) { if (t.H.kind === 'church') continue; const d = Math.hypot(t.o.x - m.x, t.o.y - m.y) - t.rad * 0.5; if (d < bd) { bd = d; best = t; } }
      if (!best) { MILLS.push({ mill: { x: m.x, y: m.y, h: m.h || 0 }, house: null }); continue; }
      const c = Math.cos(best.th), sn = Math.sin(best.th), Lx = best.H.Lx, Lz = best.H.Lz, Wp = (lx, lz) => [best.o.x + lx * c + lz * sn, best.o.y - lx * sn + lz * c];
      const walls = [[0, Lz / 2, Lx], [0, -Lz / 2, Lx], [Lx / 2, 0, Lz], [-Lx / 2, 0, Lz]].map(([lx, lz, len]) => { const p = Wp(lx, lz), o = Wp(0, 0), L = Math.hypot(p[0] - o[0], p[1] - o[1]) || 1;
        return { x: p[0], y: p[1], nx: (p[0] - o[0]) / L, ny: (p[1] - o[1]) / L, len }; });
      const wall = walls.sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y))[0];
      best.H.P.millHouse = true;
      MILLS.push({ mill: { x: m.x, y: m.y, h: m.h || 0 }, house: { x: best.o.x, y: best.o.y, w: best.o.w, h: best.o.h, rot: best.o.rot || 0 }, wall, gap: Math.max(0, (m.x - wall.x) * wall.nx + (m.y - wall.y) * wall.ny) });
    }
  }
  let MILLS = [];
  function millSpot(T, sp, roadD) {
    const near = T.filter(t => t.H.kind !== 'church' && Math.hypot(t.o.x - sp.x, t.o.y - sp.y) < 9).sort((a, b) => Math.hypot(a.o.x - sp.x, a.o.y - sp.y) - Math.hypot(b.o.x - sp.x, b.o.y - sp.y))[0];
    const out = { mill: sp.m ? { x: sp.m.x, y: sp.m.y, h: sp.m.h || 0 } : null, spot: { x: sp.x, y: sp.y, rot: sp.rot, w: sp.w, d: sp.d }, house: null, added: false };
    if (near) { near.H.P.millHouse = true; out.house = { x: near.o.x, y: near.o.y, w: near.o.w, h: near.o.h, rot: near.o.rot || 0 }; MILLS.push(out); return; }
    const o = { x: sp.x, y: sp.y, w: sp.w || 8, h: sp.d || 6.5, rot: sp.rot || 0 }, c = Math.cos(o.rot), sn = Math.sin(o.rot);
    const pts = []; for (const u of [-1, -0.5, 0, 0.5, 1]) for (const v of [-1, 0, 1]) pts.push([o.x + c * u * (o.w / 2 + 0.5) - sn * v * (o.h / 2 + 0.5), o.y + sn * u * (o.w / 2 + 0.5) + c * v * (o.h / 2 + 0.5)]);
    const W = window.WALK_OPEN && LV && LV.world ? WALK_OPEN[LV.walk || 'mon1'] : null;
    const clear = pts.every(([x, y]) => roadD(x, y) > 3.6 && !arr(W && W.squares).some(q => Math.hypot(q.x - x, q.y - y) < q.r + 1) && !T.some(t => Math.hypot(t.o.x - x, t.o.y - y) < t.rad + 1.2 && Math.abs((x - t.o.x) * t.e[0] + (y - t.o.y) * t.e[1]) < t.hw + 1.2 && Math.abs(-(x - t.o.x) * t.e[1] + (y - t.o.y) * t.e[0]) < t.hh + 1.2));
    if (!clear || !T.length) { MILLS.push(out); return; }
    const ref = T.slice().sort((a, b) => Math.hypot(a.o.x - o.x, a.o.y - o.y) - Math.hypot(b.o.x - o.x, b.o.y - o.y))[0], parent = ref.g.parent;
    const along = o.w >= o.h, g = make(o, 'house', ref.H.region, along ? o.w : o.h, along ? o.h : o.w);
    g.position.set(o.x, window.V3D_KIT ? V3D_KIT.hgt(o.x, o.y) : ref.g.position.y, o.y); g.rotation.y = -o.rot - (along ? 0 : Math.PI / 2);
    g.userData.house.P.millHouse = true; if (parent) parent.add(g);
    const IG = window.INTERLUDE && INTERLUDE.g;                               // the walk grid, as genOpen's rect(x, y, w, h, rot, 1.2, 3)
    if (IG && IG.grid && IG.W) { const m = 1.2, e = Math.hypot(o.w, o.h) / 2 + m;
      for (let y = Math.max(0, Math.floor(o.y - e)); y <= Math.min(IG.H - 1, Math.ceil(o.y + e)); y++) for (let x = Math.max(0, Math.floor(o.x - e)); x <= Math.min(IG.W - 1, Math.ceil(o.x + e)); x++) {
        const u = (x + 0.5 - o.x) * c + (y + 0.5 - o.y) * sn, v = -(x + 0.5 - o.x) * sn + (y + 0.5 - o.y) * c;
        if (Math.abs(u) < o.w / 2 + m && Math.abs(v) < o.h / 2 + m && !IG.grid[y * IG.W + x]) IG.grid[y * IG.W + x] = 3; } }
    out.house = { x: o.x, y: o.y, w: o.w, h: o.h, rot: o.rot }; out.added = true; STATS.millHouses = (STATS.millHouses || 0) + 1; MILLS.push(out);
  }
  // a church's tower end (the gable nearer a road) and its churchyard (each side of the wall as far out as the ground is
  // free, 3.4 m at most; a side that cannot stand at 1.6 m is left open)
  function linkChurch(t, roadD) {
    const H = t.H, c = Math.cos(t.th), sn = Math.sin(t.th), Lx = H.Lx, Lz = H.Lz;
    const Wp = (lx, lz) => [t.o.x + lx * c + lz * sn, t.o.y - lx * sn + lz * c];
    const pE = Wp(Lx / 2 + 1, 0), pW = Wp(-Lx / 2 - 1, 0), ts = roadD(pW[0], pW[1]) < roadD(pE[0], pE[1]) - 0.5 ? -1 : 1;
    const ok = (lx, lz) => { const p = Wp(lx, lz); return FREE(p[0], p[1], 0.3, t); };
    const ext = [0, 0, 0, 0], skip = [false, false, false, false];               // +x, -x, +z, -z
    for (let side = 0; side < 4; side++) {
      let got = 0;
      for (const m of [3.4, 2.8, 2.2, 1.6]) {
        let fine = true;
        if (side < 2) { const x = (side ? -1 : 1) * (Lx / 2 + m); for (let z = -Lz / 2 - 3.4; z <= Lz / 2 + 3.4; z += 0.9) if (!ok(x, z)) { fine = false; break; } }
        else { const z = (side === 2 ? 1 : -1) * (Lz / 2 + m); for (let x = -Lx / 2 - 3.4; x <= Lx / 2 + 3.4; x += 0.9) if (!ok(x, z)) { fine = false; break; } }
        if (fine) { got = m; break; }
      }
      ext[side] = got || 0.9; skip[side] = !got;
    }
    let yard = null;
    if (skip.filter(Boolean).length <= 1) {
      yard = { x1: Lx / 2 + ext[0], x0: -Lx / 2 - ext[1], z1: Lz / 2 + ext[2], z0: -Lz / 2 - ext[3], skip: [skip[2], skip[3], skip[0], skip[1]], bad: [] };
      for (let x = yard.x0 + 0.5; x < yard.x1; x += 1) for (let z = yard.z0 + 0.5; z < yard.z1; z += 1) if (!ok(x, z)) yard.bad.push([x, z]);
    }
    PLANS.delete(H.P.seed + ':' + H.kind);
    H.P = plan(H.o, H.kind, H.region, Lx, Lz, { ts, yard });
    if (H.full) full(t.g, false);
    t.g.remove(H.far); STATS.trisFar -= H.far.geometry.userData.triangles; H.far.geometry.dispose();
    const far = new THREE.Mesh(buildGeometry(H.P, 1), H.far.material); far.castShadow = far.receiveShadow = true;
    t.g.add(far); H.far = far; STATS.trisFar += far.geometry.userData.triangles;
    STATS.churches = (STATS.churches || 0) + 1; if (yard) STATS.yards = (STATS.yards || 0) + 1;
  }
  function all(on) { for (const g of live) full(g, on); }
  // once a frame on a large map: full houses within NEAR of the view's centre, built a few at a time
  function tick(x, z) {
    if (!linked) link();
    const now = performance.now();
    if (now - lastScan > 400) {
      lastScan = now; queue = []; const lvlNow = groundLvl(), NR = lvlNow ? NEAR : NEAR * 0.72;   // Baixa: the full houses a little nearer (v4 houses cost more triangles)
      for (const g of live) {
        const d = Math.hypot(g.position.x - x, g.position.z - z), H = g.userData.house;
        if (H.full && H.lvl !== lvlNow && d < NR) { full(g, false); queue.push([d, g]); }  // the quality changed
        else if (d < NR && !H.full) queue.push([d, g]); else if (d > NR + 60 && H.full) full(g, false);
      }
      queue.sort((a, b) => a[0] - b[0]);
    }
    const t0 = performance.now();
    while (queue.length && performance.now() - t0 < budgetMs) full(queue.shift()[1], true);
  }
  // Where a stork's nest sits on the ridge (wildlife.js), checked by eye on the v4 roofs (14 December 2026). The plan
  // read is the house's current one (after link(): a terraced town house is planned again, so link() runs first). The
  // nest stands on the ridge cap (its top: ridge + lift + radius, as roof() draws it), at least 0.95 m inside the ridge's
  // end (the nest's twigs reach 0.62 m: nothing hangs over a gable, a hip or a parapet), on the half of the ridge away
  // from the chimney and clear of it and of a town hall's cupola; a roof with no such place has no nest (null). The
  // result is in world terms: x, y (the map's plane), base (the height of the nest's underside), yaw (the ridge's
  // direction); e, h and x0 are the same place in the house's own terms.
  let NESTG = null;                                                          // the houses by their seed (o may be a copy of the item)
  function nest(o) {
    if (!linked && live.length) link();
    if (!NESTG || NESTG.n !== live.length) { NESTG = new Map(); NESTG.n = live.length; for (const q of live) if (q.userData.house) NESTG.set(seedOf(q.userData.house.o), q); }
    const g = NESTG.get(seedOf(o));
    const H = g && g.userData.house, P = H && H.P;
    if (!P || !P.cover || !P.ridge || P.kind === 'ruin' || P.kind === 'church') return null;
    const { cx, cz } = P.body, end = P.xr - 0.95;
    if (end < 0) return null;
    const C = P.chimney, sg = C ? (C.x >= cx ? -1 : 1) : (seedOf(o) % 2 ? 1 : -1);
    let lx = cx + sg * Math.min(P.Lx * 0.3, end);
    if (C && Math.abs(lx - C.x) < C.w / 2 + 0.85) return null;                 // a short ridge (a hip): the chimney takes it
    if (P.civic === 'hall' && Math.abs(lx - cx) < 1.4) return null;            // the cupola astride the middle of the ridge
    const cover = P.cover, lift = cover === 'thatch' ? 0.3 : 0.05, capR = cover === 'thatch' ? 0.24 : 0.17;
    const h = P.ridge + lift + capR - 0.08;                                    // sunk a little into the cap, not into the roof
    const a = g.rotation.y, c = Math.cos(a), sn = Math.sin(a);
    return { x: g.position.x + lx * c + cz * sn, y: g.position.z - lx * sn + cz * c, base: g.position.y + h, yaw: a,
      e: lx - cx, h, x0: cx, z0: cz, cover };
  }

  // ---------- The camp's troop tent (owner, 15 December 2026: «as detailed as the houses») ----------
  // A ridge tent of the 1790s, built as the houses are (one flat-shaded vertex-coloured geometry, the Acc): khaki
  // canvas in panels about 0.55 m wide, each its own tone, sewn with raised seams; the roof sags between the poles and
  // from the eave to the ridge, the walls bulge a little; a rounded ridge, a valance along the eaves, the canvas soiled
  // and earth-stained at its foot, stake loops; the rounded apse at the back (the web's tent: the body 1.39 W long, the
  // apse 0.43 W); at the front the door with its two flaps folded back and tied, the dark inside with its straw and a
  // pack; the uprights, the ridge pole, its iron spike and finial; guy lines with their wooden runners to notched pegs;
  // the trodden earth round it. L is the whole length (the apse included), the door at +x. About 2 000 triangles.
  const TENT_CANVAS = ['#cec3a6', '#c7bc9e', '#d3c9ae', '#c1b697', '#cbbfa0'], TENT = new Map();
  function tentGeo(L, W, H, seed) {
    const key = [L, W, H, seed].map(v => v.toFixed(2)).join(':'); if (TENT.has(key)) return TENT.get(key).clone();
    const A = new Acc(), r = rng(seed >>> 0), La = L * 0.236, xa = -L / 2 + La, xf = L / 2, hw = 0.3, hz = W / 2, Lb = xf - xa;
    const NS = Math.max(4, Math.round(Lb / 0.55)), NT = 4, sag = 0.06 + r() * 0.03;
    const pan = []; for (let i = 0; i < NS + 4; i++) pan.push(vary(lin(TENT_CANVAS[Math.floor(r() * TENT_CANVAS.length)]), r, 0.04));
    const soil = lin('#8c7c5d'), soil2 = lin('#a49373'), dark = lin('#2f271d'), inner = lin('#5b4d39'), straw = lin('#a8904f'), wood = lin('#5a4630'), wood2 = lin('#6b5438'), rope = lin('#8d826b'), iron = lin('#3a3a3c');
    const rn = (h) => ((Math.sin(h * 12.9898) * 43758.5453) % 1 + 1) % 1;                // a fixed wrinkle per vertex
    // the roof: each side a grid (s along the body, t from the eave to the ridge), sagging inwards
    const roofP = (sg, s, t) => {
      const x = lerp(xa, xf, s), y = lerp(hw, H, t), z = sg * hz * (1 - t), nl = Math.hypot(hz, H - hw), ny = hz / nl, nz = sg * (H - hw) / nl;
      const d = sag * Math.sin(Math.PI * s) * Math.sin(Math.PI * Math.min(1, t * 1.15)) + 0.012 * (rn(sg * 7 + s * 31 + t * 17) - 0.5) * (t > 0 && t < 1 && s > 0 && s < 1 ? 1 : 0);
      return [x, y - ny * d, z - nz * d];
    };
    for (const sg of [-1, 1]) {
      for (let i = 0; i < NS; i++) for (let j = 0; j < NT; j++) {
        const c = mul(pan[i + (sg > 0 ? 2 : 0)], (0.9 + 0.1 * j / NT) * (1 + 0.025 * (rn(i * 3 + j * 7 + sg) - 0.5)));
        A.quad(roofP(sg, i / NS, j / NT), roofP(sg, (i + 1) / NS, j / NT), roofP(sg, (i + 1) / NS, (j + 1) / NT), roofP(sg, i / NS, (j + 1) / NT), c, [0, 0.6, sg]);
      }
      // the seams between the panels, raised a little, from the eave to the ridge
      for (let i = 1; i < NS; i++) for (let j = 0; j < NT; j++) capAlong(A, roofP(sg, i / NS, j / NT), roofP(sg, i / NS, (j + 1) / NT), 0.014, mul(pan[i], 0.86), 3, false, 0.5);
      // the valance along the eave, hanging a hand's breadth outside the wall
      for (let i = 0; i < NS; i++) { const a = roofP(sg, i / NS, 0), b = roofP(sg, (i + 1) / NS, 0), o = sg * 0.05;
        A.quad([a[0], a[1] + 0.01, a[2] + o], [b[0], b[1] + 0.01, b[2] + o], [b[0], b[1] - 0.12, b[2] + o * 1.4], [a[0], a[1] - 0.12, a[2] + o * 1.4], mul(pan[i + 1], 0.93), [0, -0.2, sg]); }
      // the wall: two courses of canvas bulging a little, the soiled foot, the stake loops
      const wallP = (s, v) => { const x = lerp(xa, xf, s), b = 0.025 * Math.sin(Math.PI * s) * Math.sin(Math.PI * v / hw); return [x, v, sg * (hz + b)]; };
      for (let i = 0; i < NS; i++) {
        A.quad(wallP(i / NS, 0.1), wallP((i + 1) / NS, 0.1), wallP((i + 1) / NS, hw), wallP(i / NS, hw), mul(pan[i + 1], 0.88), [0, 0, sg]);
        A.quad(wallP(i / NS, 0), wallP((i + 1) / NS, 0), wallP((i + 1) / NS, 0.1), wallP(i / NS, 0.1), vary(r() < 0.5 ? soil : soil2, r, 0.05), [0, 0, sg]);
      }
      for (let x = xa + 0.25; x < xf - 0.1; x += 0.5) boxL(A, x - 0.02, x + 0.02, -0.05, 0.09, sg * (hz + 0.05) - 0.02, sg * (hz + 0.05) + 0.02, wood);
    }
    capAlong(A, [xa - 0.04, H + 0.005, 0], [xf + 0.04, H + 0.005, 0], 0.045, mul(pan[0], 0.9), 5, false, 0.45);   // the rounded ridge
    // the apse: a half cone from the ridge's end round the back, in courses that sag, its wall and soiled foot below
    const NA = 8, apseE = (k) => { const a = -Math.PI / 2 + Math.PI * k / NA; return [xa - Math.cos(a) * La, hw, Math.sin(a) * hz]; };
    const apseP = (k, t) => { const e = apseE(k), ap = [xa, H, 0], p = [lerp(e[0], ap[0], t), lerp(e[1], ap[1], t), lerp(e[2], ap[2], t)];
      const d = sag * 0.6 * Math.sin(Math.PI * t) * (k > 0 && k < NA ? 1 : 0.3), dx = p[0] - xa, dz = p[2], dl = Math.hypot(dx, dz) || 1; return [p[0] - dx / dl * d, p[1] - d * 0.6, p[2] - dz / dl * d]; };
    for (let k = 0; k < NA; k++) {
      for (let j = 0; j < NT; j++) { const c = mul(pan[NS + (k % 3)], 0.86 + 0.1 * j / NT); A.quad(apseP(k, j / NT), apseP(k + 1, j / NT), apseP(k + 1, (j + 1) / NT), apseP(k, (j + 1) / NT), c, [-1, 0.6, 0]); }
      const e0 = apseE(k), e1 = apseE(k + 1);
      A.quad([e0[0], 0.1, e0[2]], [e1[0], 0.1, e1[2]], [e1[0], hw, e1[2]], [e0[0], hw, e0[2]], mul(pan[NS + 1], 0.85), [e0[0] + e1[0] - 2 * xa, 0, e0[2] + e1[2]]);
      A.quad([e0[0], 0, e0[2]], [e1[0], 0, e1[2]], [e1[0], 0.1, e1[2]], [e0[0], 0.1, e0[2]], vary(soil, r, 0.06), [e0[0] + e1[0] - 2 * xa, 0, e0[2] + e1[2]]);
      if (k % 2 === 0) capAlong(A, apseP(k, 0), apseP(k, 1), 0.013, mul(pan[NS], 0.84), 3, false, 0.5);
    }
    // the front: the gable round the door, in canvas; the door dark, with the straw floor, the inside walls and a pack
    const yd = H * 0.84, zd = hz * 0.44, F = [xf, 0, 0], g = (y, z) => [xf, y, z];
    for (const sg of [-1, 1]) {
      A.quad(g(0.1, sg * hz), g(0.1, sg * zd * 1.05), g(yd * 0.55, sg * zd * 0.55), g(hw, sg * hz), pan[NS + 2], [1, 0, 0]);
      A.quad(g(0, sg * hz), g(0, sg * zd * 1.1), g(0.1, sg * zd * 1.05), g(0.1, sg * hz), vary(soil, r, 0.05), [1, 0, 0]);
      A.tri(g(hw, sg * hz), g(yd * 0.55, sg * zd * 0.55), g(H, 0), mul(pan[NS + 2], 0.97), [1, 0, 0]);
      A.tri(g(yd * 0.55, sg * zd * 0.55), g(yd, 0), g(H, 0), mul(pan[NS + 3], 0.95), [1, 0, 0]);
    }
    void F;
    const xi = xf - 0.04;
    A.quad([xi, 0.01, -zd], [xi, 0.01, zd], [xi - Lb * 0.75, 0.01, zd * 1.3], [xi - Lb * 0.75, 0.01, -zd * 1.3], straw, [0, 1, 0]);
    for (const sg of [-1, 1]) A.tri([xi, 0, sg * zd * 1.05], [xi - Lb * 0.75, 0, sg * zd * 1.6], [xi - Lb * 0.6, yd * 0.8, 0], inner, [0, 0, -sg]);
    A.quad([xi - Lb * 0.75, 0, -hz], [xi - Lb * 0.75, 0, hz], [xi - Lb * 0.75, H * 0.95, 0], [xi - Lb * 0.75, H * 0.95, 0], dark, [1, 0, 0]);
    boxL(A, xi - 0.75, xi - 0.42, 0.01, 0.3, zd * 0.1, zd * 0.75, vary(lin('#6e5a3c'), r, 0.05));                          // a pack inside
    capAlong(A, [xi - 0.75, 0.33, zd * 0.1], [xi - 0.42, 0.33, zd * 0.1], 0.06, lin('#3e4a58'), 6, true, 0);
    // the flaps, folded back against the gable in three pleats each, and their ties
    for (const sg of [-1, 1]) {
      const top = [xf, yd, 0], b0 = [xf, 0.02, sg * zd * 1.1];
      const pl = [[xf + 0.1, 0.25, sg * (zd + 0.18)], [xf + 0.04, 0.42, sg * (zd + 0.36)], [xf + 0.12, 0.3, sg * (zd + 0.55)], [xf + 0.05, 0.12, sg * (zd + 0.7)]];
      let prev = b0;
      pl.forEach((q, i) => { A.tri(top, prev, q, mul(pan[(i + 2) % pan.length], i % 2 ? 0.86 : 1.0), [1, 0.2, sg]); prev = q; });
      A.tri(top, prev, [xf + 0.02, yd * 0.6, sg * (zd + 0.62)], mul(pan[3], 0.92), [1, 0.2, sg]);
      capAlong(A, [xf + 0.06, 0.5, sg * (zd + 0.05)], [xf + 0.06, 0.52, sg * (zd + 0.62)], 0.012, rope, 3, true, 0);
    }
    // the uprights, the ridge pole, its iron spike and the finial
    capAlong(A, [xf - 0.06, 0, 0], [xf - 0.06, H + 0.3, 0], 0.033, wood, 6, true, 0);
    capAlong(A, [xa, 0, 0], [xa, H + 0.2, 0], 0.033, wood, 6, true, 0);
    capAlong(A, [xa - 0.1, H + 0.04, 0], [xf + 0.08, H + 0.04, 0], 0.025, wood2, 5, true, 0);
    capAlong(A, [xf - 0.06, H + 0.3, 0], [xf - 0.06, H + 0.44, 0], 0.012, iron, 4, true, 0);
    boxL(A, xf - 0.1, xf - 0.02, H + 0.26, H + 0.33, -0.04, 0.04, wood2);
    // the guy lines to their pegs: one ahead from the front upright, three a side from the eaves, each with its runner
    const peg = (x, z, a) => { boxL(A, x - 0.03, x + 0.03, -0.1, 0.2, z - 0.03, z + 0.03, vary(wood, r, 0.06)); boxL(A, x - 0.045, x + 0.045, 0.14, 0.18, z - 0.02, z + 0.04, wood2); void a; };
    const line = (a, b) => { capAlong(A, a, b, 0.007, rope, 3, true, 0); const t = 0.72, p = [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
      boxL(A, p[0] - 0.03, p[0] + 0.03, p[1] - 0.025, p[1] + 0.025, p[2] - 0.03, p[2] + 0.03, wood2); };
    line([xf - 0.06, H + 0.22, 0], [xf + 1.35, 0.06, 0]); peg(xf + 1.35, 0);
    line([xa, H + 0.14, 0], [-L / 2 - 1.0, 0.06, 0]); peg(-L / 2 - 1.0, 0);
    for (const sg of [-1, 1]) for (const s of [0.04, 0.5, 0.96]) { const x = lerp(xa, xf, s), zp = sg * (hz + 0.85 + r() * 0.1); line([x, hw + 0.01, sg * hz], [x, 0.06, zp]); peg(x, zp); }
    // the trodden earth round it (a ragged ring, just above the ground)
    const ring = []; for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, rr = 1 + 0.32 * (r() - 0.5); ring.push([Math.cos(a) * (L / 2 + 0.45) * rr, 0.012, Math.sin(a) * (hz + 0.5) * rr]); }
    for (let k = 0; k < 16; k++) A.tri([0, 0.012, 0], ring[k], ring[(k + 1) % 16], vary(lin(k % 3 ? '#ad9d7c' : '#a59475'), r, 0.04), [0, 1, 0]);
    const G = A.geometry(); TENT.set(key, G); return G.clone();
  }

  // ---------- A dry-stone wall (owner, 15 December 2026: the lessons' walls as good as the houses') ----------
  // One straight run, L long, along local x (centred), th thick, h high: rubble courses on both faces and the ends, a
  // footing of bigger stones, the core in mortar tone, and a coping of rough stones set on edge along the top, each
  // leaning a little. The stones of the region (STONE), as the houses' walls and the gardens' walls.
  const DRY = new Map();
  function drystoneGeo(L, o) {
    o = o || {}; const th = o.th || 0.52, h = o.h || 0.95, reg = STONE[o.region] ? o.region : 'ardennes', seed = (o.seed || 1) >>> 0;
    const key = [L.toFixed(2), th, h, reg, seed].join(':'); if (DRY.has(key)) return DRY.get(key).clone();
    const A = new Acc(), r = rng(seed), sc = STONE[reg], core = lin(sc.m), hl = L / 2;
    const Ff = face(0, th / 2, 1, 0, L), Fb = face(0, -th / 2, -1, 0, L), Fe1 = face(hl, 0, 0, -1, th), Fe0 = face(-hl, 0, 0, 1, th);
    const O = { kind: 'rubble', pal: sc.s, ch: [0.19, 0.32], len: [0.28, 0.66], gap: 0.03, gapv: 0.03, d: [0.025, 0.055], vary: 0.08, soft: true, base: true };
    for (const F of [Ff, Fb]) { fquad(A, F, -hl, -0.3, hl, h, 0, core); courses(A, F, r, Object.assign({ u0: -hl, u1: hl, v0: -0.25, v1: h }, O)); }
    for (const F of [Fe0, Fe1]) { fquad(A, F, -th / 2, -0.3, th / 2, h, 0, core); courses(A, F, r, Object.assign({ u0: -th / 2, u1: th / 2, v0: -0.25, v1: h }, O, { base: false, len: [0.2, 0.36] })); }
    A.quad([-hl, h, -th / 2], [hl, h, -th / 2], [hl, h, th / 2], [-hl, h, th / 2], mul(core, 0.9), [0, 1, 0]);
    // the coping: rough stones on edge, packed along the top
    for (let x = -hl + 0.02; x < hl - 0.05;) {
      const w = 0.1 + r() * 0.1, x1 = Math.min(hl - 0.02, x + w), ch = 0.17 + r() * 0.1, lean = (r() - 0.5) * 0.05, c = vary(lin(sc.s[Math.floor(r() * sc.s.length)]), r, 0.08), zz = th / 2 + 0.03 + r() * 0.03;
      const p = (xx, y, z) => [xx + lean * (y - h) * 3, y, z];
      A.quad(p(x, h - 0.02, zz), p(x1, h - 0.02, zz), p(x1, h + ch, zz - 0.04), p(x, h + ch, zz - 0.04), c, [0, 0.2, 1]);
      A.quad(p(x1, h - 0.02, -zz), p(x, h - 0.02, -zz), p(x, h + ch, -zz + 0.04), p(x1, h + ch, -zz + 0.04), mul(c, 0.96), [0, 0.2, -1]);
      A.quad(p(x, h + ch, zz - 0.04), p(x1, h + ch, zz - 0.04), p(x1, h + ch, -zz + 0.04), p(x, h + ch, -zz + 0.04), mul(c, 1.05), [0, 1, 0]);
      A.quad(p(x, h - 0.02, -zz), p(x, h - 0.02, zz), p(x, h + ch, zz - 0.04), p(x, h + ch, -zz + 0.04), mul(c, 0.86), [-1, 0, 0]);
      A.quad(p(x1, h - 0.02, zz), p(x1, h - 0.02, -zz), p(x1, h + ch, -zz + 0.04), p(x1, h + ch, zz - 0.04), mul(c, 0.86), [1, 0, 0]);
      x = x1 + 0.015 + r() * 0.02;
    }
    const G = A.geometry(); DRY.set(key, G); return G.clone();
  }

  // ---------- A building of its own (review of the 3D elements, 23 December 2026) ----------
  // The plan written by hand instead of drawn from the region's mix: the governor's house, a powder magazine, a chapel, a
  // toll-keeper's hut (buildings3d.js). spec: X, Z (half sizes; the ridge along x, the front +z), top (the eaves), pitch or
  // rh, wall, cover, shape, openings [front, back, +x, -x], dormers, chimneys, bands, cornice; the rest has defaults.
  function custom(spec) {
    const reg = STONE[spec.region] ? spec.region : 'valley', r = rng((spec.seed || 1) >>> 0), { X, Z, top } = spec, cover = spec.cover || 'slate', wall = spec.wall || 'rubble';
    const rh = spec.rh || Z * Math.tan((spec.pitch || 50) * Math.PI / 180), k = rh / Z, shape = spec.shape || 'gable', hk = shape === 'half' ? 0.55 : shape === 'hip' ? 0 : 1;
    const P = Object.assign({ kind: 'house', region: reg, seed: 1, town: false, Lx: 2 * X, Lz: 2 * Z, stone: STONE[reg], quoin: QUOIN[reg], wall, upper: wall, storeys: 1, cover, shape, pitch: 50, rh, k,
      ov: 0.4, ovg: 0.3, ys: top + rh * hk, k2: shape === 'half' ? k * 1.15 : k, parapet: false, lean: null, stair: null, barn: false, big: false, split: top, coverPal: COVER[cover], coverBase: lin(pick(r, COVER[cover])),
      white: WHITE[0], frame: '#e6e0d0', shutter: null, door: '#5b3a22', timber: TIMBER[0], plaster: PLASTER[0], tar: false, dormers: [], chimney: null, street: 0 }, spec, { body: { cx: 0, cz: 0, X, Z } });
    P.openings = [0, 1, 2, 3].map(i => ((spec.openings || [])[i] || []).map(q => Object.assign({}, q)));
    P.ridge = top + rh; P.xr = ridgeEnd(P); return buildGeometry(P, 0);
  }

  window.V3D_HOUSES = { custom, tentGeo, drystoneGeo, begin, make, full, all, link, tick, nest, plan, millParts, mills: () => MILLS.map(m => Object.assign({}, m)), free: (x, y, m, self) => FREE ? FREE(x, y, m, self) : true, occupied: (x, y, m) => OCC ? OCC(x, y, m) : false, buildGeometry, rng, seedOf, MIX, get stats() { return Object.assign({ live: live.length, queue: queue.length }, STATS); }, set near(v) { NEAR = v; }, set budget(v) { budgetMs = v; } };
})();

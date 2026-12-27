// 9e Simulator · web3d prototype: the stages of the errands (owner, 26 December 2026).
// An errand's step of kind 'game' is played here: a squad of a few men led by a corporal, or Captain Le Jay alone, leaves
// the company and does a piece of work that asks something of the player. The company waits; the camera follows the
// leader (V3D_PARTY). Nothing of the drill, the campaign or the ranking is touched.
//
// window.STAGE = { play(def, ctx, done), on(), figs(), site(at, len, wid), dress(id, kind, at) / undress(id), key(k), state }
//   def: { g: the game, who: 'squad' | 'jay', n: men, h: hours it takes, fat, … the game's own fields }
//   ctx: { at: [x, y], t: the errand's title }     done(ok, result): called when the party is back
// The games:
//   haul    a cart (or a bell) sunk in the mud: ropes round the trees that hold, and pull in time
//   carry   loads to bring under cover before the rain
//   build   posts and beams: measure the gap in paces, choose the timber in feet, nail it
//   herd    beasts to drive back into the pen
//   track   the right trail among several, by what is known of the quarry
//   stalk   come near a beast against the wind, and one shot
//   sneak   past the sentries, unseen; look, count, come back
//   search  clues to find and a conclusion to draw, outdoors or in a room (def.room); also to deliver a thing in hand
//   fight   a skirmish: cover, volleys, the time to reload and the bayonet
// Everything walks: nobody slides, turns back in a jump or walks through another (docs/EDP_ORDERS.md §5).
// The texts are in Catalan; the English is in i18n/en.json.
(() => {
  'use strict';
  const tr = s => (typeof i18nTr === 'function' ? i18nTr(s) : s);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2, rnd = Math.random;
  const wrap = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
  const WD = () => window.WORLD, IL = () => window.INTERLUDE, W = () => WD().state(), K = () => window.V3D_KIT;
  const say = (t, ms = 5000) => IL() && IL().sayNow('biberon_assenyala', t, ms);
  const seeded = str => { let h = 2166136261; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619); let a = h >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const shuffle = (L, r = rnd) => { L = L.slice(); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };
  let S = null, el = null, marks = null, veil = null, busy = false;
  const G = {};                                                              // the games
  const keys = {};

  // ---------- the ground ----------
  const WALL = { 1: 1, 2: 1, 3: 1, 5: 1, 7: 1 };
  const code = (x, y) => { const g = IL() && IL().g; if (!g || !g.grid) return 0; if (x < 1 || y < 1 || x > g.W - 1 || y > g.H - 1) return 1; return g.grid[Math.floor(y) * g.W + Math.floor(x)]; };
  function open(x, y, r = 0.35) {
    if (S && S.room) { const R = S.room; if (x < R.x0 + r || x > R.x1 - r || y < R.y0 + r || y > R.y1 - r) return false; for (const b of R.box) if (x > b[0] - r && x < b[2] + r && y > b[1] - r && y < b[3] + r) return false; }
    else if (WALL[code(x, y)]) return false;
    if (S) { for (const c of S.block) if (Math.hypot(c.x - x, c.y - y) < c.r + r) return false; if (S.wall && S.wall(x, y)) return false; }
    return true;
  }
  // the site of a stage near a point: an open strip, len metres long (from f = -8) and wid across, with its own axes
  const SITES = new Map();
  function site(at, len = 24, wid = 14) {
    const id = [Math.round(at[0]), Math.round(at[1]), len, wid].join(); let R = SITES.get(id); if (R) return R;
    let best = null;
    const look = (x, y, pen) => { for (let i = 0; i < 16; i++) { const h = i / 16 * TAU, c = Math.cos(h), s = Math.sin(h); let ok = 0, n = 0;
      for (let f = -8; f <= len; f += 2) for (let v = -wid / 2; v <= wid / 2; v += 2) { n++; const g = code(x + f * c - v * s, y + f * s + v * c); if (!g) ok++; else if (g === 4) ok += 0.6; }
      const q = ok / n - pen; if (!best || q > best.q) best = { q, x, y, h }; } };
    for (let r = 0; r <= 90 && !(best && best.q > 0.97 - r * 0.001); r += 9) for (let k = 0; k < (r ? 10 : 1); k++) { const a = k / 10 * TAU + r; look(at[0] + Math.cos(a) * r, at[1] + Math.sin(a) * r, r * 0.0012); }
    const c = Math.cos(best.h), s = Math.sin(best.h);
    R = { x: best.x, y: best.y, h: best.h, q: best.q, L: (f, v) => [best.x + f * c - v * s, best.y + f * s + v * c], F: (x, y) => [(x - best.x) * c + (y - best.y) * s, -(x - best.x) * s + (y - best.y) * c] };
    SITES.set(id, R); return R;
  }
  // the nearest open ground to a point
  function near(x, y, r = 0.6) { if (open(x, y, r)) return [x, y]; for (let q = 0.7; q < 9; q += 0.7) for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, u = x + Math.cos(a) * q, v = y + Math.sin(a) * q; if (open(u, v, r)) return [u, v]; } return [x, y]; }
  const at = (f, v, r) => near(...S.site.L(f, v), r);

  // ---------- the things ----------
  const GEO = {};
  const MK = {
    box: (w, h, d, c, x, y, z, a, b, e) => K().piece(K().box(w, h, d), c, x, y, z, a, b, e),
    cyl: (a, b, h, c, x, y, z, n = 9, r1 = 0, r2 = 0, r3 = 0) => K().piece(K().cyl(a, b, h, n), c, x, y, z, r1, r2, r3)
  };
  const { box, cyl } = MK, WOOD = '#7d5c3a', WOOD2 = '#5f4329', PALE = '#a98758', IRON = '#33302e', STONE = '#8f897c';
  const leafy = (kind, seed, h) => { const g = window.LPK.geometry(window.V3D_TREES.make(kind, seed, 0).parts, { seed }); g.computeBoundingBox(); const k = h / g.boundingBox.max.y; g.scale(k, k, k); return g; };
  const MAKE = {                                                             // each a list of pieces, or one geometry
    cart: () => { const B = window.V3D_BEASTS.wagon({ T3: K().T3, merge: K().merge }); GEO.wheelA = B.wheel(0.62); GEO.wheelB = B.wheel(0.55); return B.body; },
    bell: () => { const { T3 } = K(), P = [[0.02, 1.02], [0.2, 1.0], [0.3, 0.86], [0.35, 0.55], [0.45, 0.25], [0.62, 0.06], [0.64, 0], [0.56, 0], [0.4, 0.28], [0.3, 0.6]].map(p => new T3.Vector2(...p)), g = new T3.LatheGeometry(P, 14);
      return [K().piece(g, '#8c6f35', 0, 0.42, 0), cyl(0.09, 0.09, 0.2, '#8c6f35', 0, 1.5, 0), box(2.6, 0.16, 0.18, WOOD2, 0.1, 0.12, 0.5), box(2.6, 0.16, 0.18, WOOD2, 0.1, 0.12, -0.5), ...[-0.7, 0, 0.7].map(x => box(0.2, 0.12, 1.3, WOOD, x, 0.26, 0)), box(0.12, 0.12, 1.2, IRON, 1.35, 0.2, 0)]; },
    oak: () => leafy('oak', 6, 9.5), beech: () => leafy('beech', 41, 10), birch: () => leafy('birch', 51, 6.2), shrub: () => leafy('shrub', 93, 1.75),
    dead: () => [cyl(0.1, 0.2, 3.4, '#8a8074', 0, 1.7, 0, 7, 0, 0, 0.06), cyl(0.03, 0.08, 1.5, '#8a8074', 0.45, 2.7, 0.1, 6, 0.2, 0, -0.9), cyl(0.03, 0.07, 1.3, '#7b7166', -0.35, 3.1, -0.1, 6, -0.3, 0, 0.8), cyl(0.02, 0.05, 0.9, '#8a8074', 0.1, 3.7, 0.2, 5, 0.6, 0, 0)],
    stump: () => [cyl(0.42, 0.55, 0.7, '#6d5138', 0, 0.33, 0, 11), cyl(0.38, 0.38, 0.03, '#c9a878', 0, 0.69, 0, 11), cyl(0.2, 0.2, 0.034, '#b08b5c', 0, 0.692, 0, 9), ...[0.4, 1.9, 3.5, 5].map(a => cyl(0.06, 0.17, 0.75, '#5f4630', Math.cos(a) * 0.55, 0.1, Math.sin(a) * 0.55, 6, Math.sin(a) * 1.15, 0, -Math.cos(a) * 1.15))],
    rock: () => { const g = new (K().T3.DodecahedronGeometry)(1, 0), p = g.attributes.position, r = seeded('rock'), m = new Map(); for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(2)).join(); if (!m.has(k)) m.set(k, 0.85 + r() * 0.35); const q = m.get(k); p.setXYZ(i, p.getX(i) * q * 1.25, p.getY(i) * q * 0.8 + 0.35, p.getZ(i) * q); } g.computeVertexNormals(); return [K().piece(g, STONE, 0, 0, 0)]; },
    hay: () => [0, 1, 2, 3, 4].map(i => { const a = i / 5 * TAU; return cyl(0.1, 0.2, 1.25, i % 2 ? '#cbb163' : '#b99d50', Math.cos(a) * 0.24, 0.6, Math.sin(a) * 0.24, 7, Math.sin(a) * -0.24, 0, Math.cos(a) * 0.24); }).concat([cyl(0.33, 0.2, 0.3, '#d8c27c', 0, 1.24, 0, 9), cyl(0.24, 0.24, 0.07, '#8f7638', 0, 0.86, 0, 9)]),
    hayload: () => [cyl(0.2, 0.2, 0.9, '#c7ad60', 0, 0, 0, 8, Math.PI / 2), cyl(0.215, 0.215, 0.07, '#8f7638', 0, 0, 0, 8, Math.PI / 2)],
    sack: () => { const g = new (K().T3.SphereGeometry)(0.3, 8, 6); g.scale(1, 1.25, 0.8); return [K().piece(g, '#c7b58d', 0, 0.36, 0), cyl(0.05, 0.12, 0.14, '#b3a077', 0, 0.76, 0, 7), cyl(0.07, 0.07, 0.04, '#6d5a38', 0, 0.71, 0, 7)]; },
    barrel: () => [cyl(0.27, 0.22, 0.4, WOOD, 0, 0.6, 0, 12), cyl(0.22, 0.27, 0.4, WOOD, 0, 0.2, 0, 12), ...[0.07, 0.3, 0.5, 0.73].map(y => cyl(y > 0.2 && y < 0.6 ? 0.275 : 0.24, y > 0.2 && y < 0.6 ? 0.275 : 0.24, 0.05, IRON, 0, y, 0, 12)), cyl(0.2, 0.2, 0.02, PALE, 0, 0.8, 0, 12)],
    crate: () => [box(0.7, 0.45, 0.5, PALE, 0, 0.24, 0), ...[-0.32, 0.32].map(x => box(0.06, 0.48, 0.53, WOOD2, x, 0.24, 0)), box(0.72, 0.05, 0.52, WOOD, 0, 0.47, 0)],
    table: () => [box(1.7, 0.06, 0.75, WOOD, 0, 0.76, 0), box(1.5, 0.08, 0.55, WOOD2, 0, 0.69, 0), ...[[-0.74, 0.3], [0.74, 0.3], [-0.74, -0.3], [0.74, -0.3]].map(([x, z]) => box(0.08, 0.72, 0.08, WOOD2, x, 0.36, z)), box(1.44, 0.05, 0.05, WOOD2, 0, 0.16, 0)],
    bench: () => [box(1.5, 0.05, 0.28, WOOD, 0, 0.45, 0), ...[-0.6, 0.6].map(x => box(0.06, 0.44, 0.26, WOOD2, x, 0.22, 0))],
    chair: () => [box(0.42, 0.04, 0.42, WOOD, 0, 0.45, 0), ...[[-0.18, 0.18], [0.18, 0.18], [-0.18, -0.18], [0.18, -0.18]].map(([x, z]) => box(0.04, x < 0 ? 0.95 : 0.45, 0.04, WOOD2, x, x < 0 ? 0.475 : 0.225, z)), ...[0.62, 0.78, 0.92].map(y => box(0.03, 0.05, 0.36, WOOD, -0.18, y, 0))],
    desk: () => [box(1.35, 0.05, 0.7, WOOD, 0, 0.78, 0), box(0.4, 0.7, 0.62, WOOD2, 0.42, 0.4, 0), box(0.02, 0.18, 0.5, PALE, 0.63, 0.62, 0), box(0.02, 0.18, 0.5, PALE, 0.63, 0.38, 0), ...[[-0.6, 0.28], [-0.6, -0.28]].map(([x, z]) => box(0.06, 0.76, 0.06, WOOD2, x, 0.38, z)), box(0.34, 0.02, 0.26, '#efe6cf', -0.12, 0.815, 0.05, 0, 0.3), box(0.3, 0.06, 0.22, '#6d2f28', 0.3, 0.835, -0.1, 0, -0.2), cyl(0.03, 0.04, 0.06, '#22262e', -0.4, 0.835, -0.18, 8), cyl(0.004, 0.012, 0.26, '#f2ede0', -0.4, 0.95, -0.16, 5, 0.3, 0, 0.3)],
    chest: () => [box(0.95, 0.42, 0.5, WOOD2, 0, 0.21, 0), cyl(0.25, 0.25, 0.95, WOOD, 0, 0.42, 0, 12, 0, 0, Math.PI / 2), ...[-0.38, 0, 0.38].map(x => cyl(0.262, 0.262, 0.05, IRON, x, 0.42, 0, 12, 0, 0, Math.PI / 2)), box(0.1, 0.14, 0.03, '#b08b3a', 0, 0.4, 0.26)],
    shelf: () => [box(1.5, 2, 0.05, WOOD2, 0, 1, -0.16), ...[-0.73, 0.73].map(x => box(0.05, 2, 0.36, WOOD2, x, 1, 0)), ...[0.35, 0.85, 1.35, 1.85].map(y => box(1.46, 0.04, 0.34, WOOD, 0, y, 0)), ...[0, 1, 2].flatMap(r => [0, 1, 2, 3, 4].map(i => (i + r) % 3 ? cyl(0.07, 0.085, 0.2, ['#b9834f', '#d8cfb4', '#5b6f78', '#7a4a35'][(i * 2 + r) % 4], -0.55 + i * 0.27, 0.47 + r * 0.5, 0.02, 9) : box(0.16, 0.26, 0.2, ['#7a352c', '#33485c', '#5a5b34'][(i + r) % 3], -0.55 + i * 0.27, 0.5 + r * 0.5, 0)))],
    hearth: () => [box(1.9, 1.15, 0.5, STONE, 0, 0.58, 0), box(1.1, 0.8, 0.12, '#1c1815', 0, 0.44, 0.22), box(2.1, 0.12, 0.62, WOOD2, 0, 1.2, 0.03), box(1.5, 1.8, 0.4, '#b9ae98', 0, 2.1, -0.04), cyl(0.05, 0.06, 0.7, '#4a3524', -0.1, 0.12, 0.3, 7, 0, 0.3, Math.PI / 2), cyl(0.05, 0.05, 0.6, '#5a402b', 0.1, 0.2, 0.3, 7, 0, -0.4, Math.PI / 2), ...[0, 1, 2].map(i => K().piece(new (K().T3.ConeGeometry)(0.09, 0.32 - i * 0.05, 6), i ? '#f0a03a' : '#f7cf5a', -0.16 + i * 0.16, 0.36, 0.3)), cyl(0.05, 0.05, 0.14, '#b9834f', 0.7, 1.33, 0, 8), cyl(0.07, 0.05, 0.1, '#7d7f80', -0.7, 1.31, 0, 8)],
    bed: () => [box(1.95, 0.12, 0.9, WOOD2, 0, 0.3, 0), box(1.85, 0.16, 0.82, '#e9e1cd', 0, 0.44, 0), box(1.2, 0.08, 0.88, '#7c8a92', 0.32, 0.53, 0), box(0.34, 0.12, 0.6, '#f4efe2', -0.72, 0.57, 0), box(0.06, 0.85, 0.92, WOOD, -0.98, 0.42, 0), box(0.06, 0.55, 0.92, WOOD, 0.98, 0.28, 0)],
    press: () => [...[-0.42, 0.42].map(x => box(0.16, 1.95, 0.2, WOOD2, x, 0.98, 0)), box(1.05, 0.2, 0.26, WOOD, 0, 1.92, 0), box(1.05, 0.18, 0.26, WOOD, 0, 1.3, 0), cyl(0.06, 0.06, 0.5, IRON, 0, 1.25, 0, 9), box(0.55, 0.1, 0.42, WOOD, 0, 0.98, 0), box(0.68, 0.12, 1.7, WOOD, 0, 0.76, 0.32), box(0.5, 0.03, 0.5, '#efe6cf', 0, 0.84, 0.75), cyl(0.02, 0.025, 0.8, IRON, 0.32, 1.12, 0, 6, 0, 0, Math.PI / 2 - 0.2), ...[[-0.28, 1.05], [0.28, 1.05]].map(([x, z]) => box(0.08, 0.72, 0.08, WOOD2, x, 0.36, z))],
    scales: () => [box(0.7, 0.05, 0.4, WOOD2, 0, 0.8, 0), cyl(0.02, 0.03, 0.8, IRON, 0, 1.2, 0, 7), box(0.9, 0.03, 0.03, IRON, 0, 1.58, 0), ...[-0.42, 0.42].flatMap(x => [cyl(0.15, 0.1, 0.05, '#b08b3a', x, 1.12, 0, 12), cyl(0.005, 0.005, 0.44, IRON, x, 1.36, 0, 4)]), ...[-0.3, 0.3].map(x => box(0.06, 0.8, 0.3, WOOD2, x, 0.4, 0))],
    millstone: () => [cyl(0.75, 0.75, 0.24, '#9a968a', 0, 0.72, 0, 16), cyl(0.7, 0.7, 0.22, '#aaa69a', 0, 0.95, 0, 16), cyl(0.12, 0.12, 0.05, IRON, 0, 1.07, 0, 9), cyl(0.85, 0.85, 0.6, WOOD, 0, 0.3, 0, 14), box(0.5, 0.35, 0.5, WOOD2, 0, 1.5, 0), ...[[-0.24, 0.24], [0.24, 0.24], [-0.24, -0.24], [0.24, -0.24]].map(([x, z]) => box(0.05, 0.45, 0.05, WOOD2, x, 1.25, z))],
    papers: () => [0, 1, 2, 3].map(i => box(0.24, 0.012, 0.17, i % 2 ? '#efe6cf' : '#e2d6b6', (i - 1.5) * 0.16, 0.02 + i * 0.008, (i % 2) * 0.12, 0, i * 0.7)),
    rag: () => [box(0.34, 0.02, 0.2, '#7f3a30', 0, 0.03, 0, 0, 0.5), box(0.16, 0.02, 0.24, '#93463a', 0.15, 0.045, 0.06, 0.1, -0.4)],
    ash: () => [cyl(0.5, 0.55, 0.05, '#4b4642', 0, 0.02, 0, 10), ...[0.4, 2.2, 4].map(a => cyl(0.05, 0.06, 0.6, '#2b2522', Math.cos(a) * 0.2, 0.09, Math.sin(a) * 0.2, 6, Math.PI / 2, a, 0)), ...[0, 1, 2, 3, 4, 5, 6].map(i => box(0.16, 0.12, 0.13, STONE, Math.cos(i * 0.9) * 0.58, 0.06, Math.sin(i * 0.9) * 0.58, 0, i))],
    hole: () => [cyl(0.55, 0.62, 0.05, '#4a3826', 0, 0.02, 0, 11), cyl(0.4, 0.4, 0.06, '#33261a', 0, 0.025, 0, 11), ...[0, 1, 2, 3].map(i => cyl(0.02, 0.25, 0.2, '#6b5236', Math.cos(i * 0.7 + 0.4) * 0.72, 0.1, Math.sin(i * 0.7 + 0.4) * 0.72, 7))],
    herb: () => [0, 1, 2, 3, 4, 5].map(i => cyl(0.004, 0.02, 0.34, i % 2 ? '#8ea57c' : '#6f8a5d', Math.cos(i) * 0.09, 0.16, Math.sin(i) * 0.09, 4, Math.sin(i) * 0.4, 0, -Math.cos(i) * 0.4)).concat([0, 1, 2, 3].map(i => box(0.05, 0.03, 0.05, '#b7a6cf', Math.cos(i * 1.6) * 0.15, 0.34, Math.sin(i * 1.6) * 0.15))),
    herb2: () => [0, 1, 2, 3, 4].map(i => cyl(0.006, 0.02, 0.42, '#557a3c', Math.cos(i * 1.3) * 0.07, 0.2, Math.sin(i * 1.3) * 0.07, 4, Math.sin(i) * 0.25, 0, -Math.cos(i) * 0.25)).concat([0, 1, 2].map(i => cyl(0.06, 0.05, 0.03, '#e8e4d2', Math.cos(i * 2) * 0.12, 0.42, Math.sin(i * 2) * 0.12, 8))),
    cep: () => [[0, 0, 1], [0.17, 0.08, 0.7], [-0.13, 0.12, 0.6]].flatMap(([x, z, s]) => [cyl(0.045 * s, 0.065 * s, 0.13 * s, '#e6d9bd', x, 0.065 * s, z, 8), cyl(0.03 * s, 0.11 * s, 0.075 * s, '#7a4a2a', x, 0.16 * s, z, 9)]),
    fly: () => [[0, 0, 1], [0.16, -0.08, 0.75]].flatMap(([x, z, s]) => [cyl(0.025 * s, 0.04 * s, 0.17 * s, '#f2ede0', x, 0.085 * s, z, 7), cyl(0.02 * s, 0.12 * s, 0.07 * s, '#b52f22', x, 0.2 * s, z, 9), ...[0, 1, 2].map(i => box(0.022, 0.012, 0.022, '#fff', x + Math.cos(i * 2.1) * 0.06 * s, 0.215 * s, z + Math.sin(i * 2.1) * 0.06 * s))]),
    pale: () => [[0, 0, 1], [-0.15, 0.07, 0.8]].flatMap(([x, z, s]) => [cyl(0.022 * s, 0.03 * s, 0.19 * s, '#f4f1e4', x, 0.095 * s, z, 7), cyl(0.02 * s, 0.1 * s, 0.05 * s, '#c8cfa4', x, 0.21 * s, z, 9), cyl(0.05 * s, 0.05 * s, 0.03 * s, '#efeadb', x, 0.012, z, 7)]),
    log: () => [cyl(0.13, 0.15, 1.5, '#6d5138', 0, 0.14, 0, 8, 0, 0, Math.PI / 2), cyl(0.12, 0.12, 0.02, '#c9a878', -0.755, 0.14, 0, 8, 0, 0, Math.PI / 2), cyl(0.12, 0.12, 0.02, '#c9a878', 0.755, 0.14, 0, 8, 0, 0, Math.PI / 2)],
    post: () => [cyl(0.055, 0.07, 1.45, WOOD2, 0, 0.72, 0, 7), cyl(0.01, 0.055, 0.1, PALE, 0, 1.49, 0, 7)],
    tall: () => [cyl(0.09, 0.11, 2.3, WOOD2, 0, 1.15, 0, 8), box(0.3, 0.12, 0.3, WOOD, 0, 2.28, 0)],
    trestle: () => [box(0.16, 0.16, 1.5, WOOD2, 0, 0.8, 0), ...[-0.6, 0.6].map(z => cyl(0.06, 0.08, 0.95, WOOD2, 0, 0.4, z * 1.1, 7, z * 0.35)), box(0.08, 0.1, 1.2, WOOD, 0, 0.35, 0)],
    stake: () => [cyl(0.045, 0.06, 1.2, WOOD2, 0, 0.6, 0, 6), cyl(0.005, 0.045, 0.12, PALE, 0, 1.26, 0, 6)],
    wattle: () => [0.3, 0.55, 0.8, 1.02].map((y, i) => cyl(0.028, 0.032, 1.5, i % 2 ? WOOD : PALE, 0, y, i % 2 ? 0.04 : -0.04, 5, 0, 0, Math.PI / 2)),
    flag: () => [cyl(0.025, 0.03, 1.7, PALE, 0, 0.85, 0, 6), box(0.42, 0.26, 0.015, '#c24a34', 0.22, 1.52, 0)],
    trap: () => [cyl(0.3, 0.3, 0.03, IRON, 0, 0.04, 0, 14), ...Array.from({ length: 12 }, (_, i) => K().piece(new (K().T3.ConeGeometry)(0.025, 0.12, 4), '#57524e', Math.cos(i / 12 * TAU) * 0.27, 0.1, Math.sin(i / 12 * TAU) * 0.27)), box(0.5, 0.03, 0.04, IRON, 0.5, 0.03, 0)],
    tent: () => window.V3D_HOUSES.tentGeo(3.4, 2.5, 1.9, 9101), horse: () => K().merge(window.V3D_BEASTS.horse({ T3: K().T3, merge: K().merge })),
    boundary: () => [box(0.32, 0.7, 0.22, '#a39d8f', 0, 0.33, 0, 0.05, 0.2, 0.06), box(0.16, 0.14, 0.02, '#6f695d', 0.02, 0.48, 0.12, 0.05, 0.2, 0.06)]
  };
  function geo(k) { if (GEO[k]) return GEO[k]; const g = MAKE[k](); return GEO[k] = Array.isArray(g) ? K().merge(g) : g; }
  // a thing on the ground (x, y); into: where it is kept until taken away
  function prop(k, x, y, o = {}, into = S.props) {
    const { T3, MAT, hgt } = K(), m = new T3.Mesh(typeof k === 'string' ? geo(k) : k, o.mat || MAT); m.name = 'stage-' + (typeof k === 'string' ? k : 'x');
    m.position.set(x, hgt(x, y) + (o.dy || 0), y); m.rotation.y = -(o.h || 0); if (o.sc) m.scale.setScalar(o.sc); m.castShadow = o.cast !== false; m.receiveShadow = true;
    window.V3D_VIEW.scene.add(m); into.push(m); return m;
  }
  const put = (m, x, y, h, dy = 0) => { m.position.set(x, K().hgt(x, y) + dy, y); if (h !== undefined) m.rotation.y = -h; };
  const drop = L => { for (const m of L) { m.parent && m.parent.remove(m); if (m._own) m.geometry.dispose(); } L.length = 0; };
  // a flat mark lying on the ground: rings of points draped on it (mud, a print, a sentry's sight)
  let FLAT = null, SIGHT = null;
  function drape(pts, colour, lift = 0.035, o = {}) {                         // pts: the outline, round its middle
    const { T3, hgt } = K(), g = new T3.BufferGeometry(), n = pts.length, cx = pts.reduce((s, p) => s + p[0], 0) / n, cy = pts.reduce((s, p) => s + p[1], 0) / n, P = [], C = [], N = [], c = new T3.Color(colour), R = o.rings || 1;
    const v = (i, k) => { const p = pts[i % n], x = cx + (p[0] - cx) * k, y = cy + (p[1] - cy) * k; P.push(x, hgt(x, y) + lift, y); C.push(c.r, c.g, c.b); N.push(0, 1, 0); };
    for (let r = 0; r < R; r++) for (let i = 0; i < n; i++) { const a = r / R, b = (r + 1) / R; v(i, a); v(i + 1, b); v(i, b); if (r) { v(i, a); v(i + 1, a); v(i + 1, b); } }
    g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(C, 3));
    if (!FLAT) { FLAT = K().MAT.clone(); FLAT.side = T3.DoubleSide; }
    const m = new T3.Mesh(g, o.mat || FLAT); m._own = true; m.receiveShadow = true; m.name = 'stage-flat'; window.V3D_VIEW.scene.add(m); (o.into || S.props).push(m); return m;
  }
  const blob = (x, y, r, k, seed = 1) => Array.from({ length: k }, (_, i) => { const a = i / k * TAU, q = r * (0.82 + 0.18 * Math.sin(a * 3 + seed) + 0.1 * Math.sin(a * 5 + seed * 2)); return [x + Math.cos(a) * q, y + Math.sin(a) * q]; });

  // ---------- what stands there before the stage begins (the stuck cart by its carter), and its ground ----------
  const SCENES = new Map();
  function dress(id, def, atP) {
    if (SCENES.has(id) || !K() || !window.V3D_VIEW || !G[def.g].dress) return; const L = []; SCENES.set(id, L);
    G[def.g].dress(site(atP, ...(G[def.g].size || [])), def, L); L.clear = 'stage:' + id;
  }
  function undress(id) { const L = SCENES.get(id); if (!L) return; SCENES.delete(id); K().clear.remove(L.clear || 'stage:' + id); drop(L); }

  // ---------- the people ----------
  const names = n => { const M = (WD().men ? WD().men() : []).filter(m => !(m.w > W().day)); return shuffle(M.slice(3)).slice(0, n).map(m => ({ n: m.n, m })); };
  function fig(uni, x, y, h, o = {}) { const q = Object.assign({ uni, x, y, h }, o); S.figs.push(q); return q; }
  const gone = q => { const i = S.figs.indexOf(q); if (i >= 0) S.figs.splice(i, 1); };
  // a man walks to a point: he turns to it, then steps; → what is left
  function walk(q, x, y, sp, dt, soft) {
    const d = Math.hypot(x - q.x, y - q.y); q.v = 0; if (d < 0.05) return 0;
    const e = wrap(Math.atan2(y - q.y, x - q.x) - q.h); q.h += clamp(e, -dt * 7, dt * 7); if (Math.abs(e) > 1) return d;
    const st = Math.min(d, sp * dt * Math.cos(e)), nx = q.x + (d < 0.4 ? (x - q.x) / d : Math.cos(q.h)) * st, ny = q.y + (d < 0.4 ? (y - q.y) / d : Math.sin(q.h)) * st;
    if (soft || open(nx, ny, 0.2)) { q.x = nx; q.y = ny; } else if (open(nx, q.y, 0.2)) q.x = nx; else if (open(q.x, ny, 0.2)) q.y = ny; else if (d > 1) { q.x = nx; q.y = ny; }
    q.v = st / Math.max(dt, 1e-3); return d - st;
  }
  const turn = (q, h, dt) => { q.h += clamp(wrap(h - q.h), -dt * 5, dt * 5); };
  const trail = s => { const T = S.tr, C = S.cum; s = Math.max(C[0], s); let i = C.length - 1; while (i > 0 && C[i - 1] > s) i--; if (i <= 0) return T[0]; const k = clamp((s - C[i - 1]) / Math.max(1e-6, C[i] - C[i - 1]), 0, 1); return [T[i - 1][0] + (T[i][0] - T[i - 1][0]) * k, T[i - 1][1] + (T[i][1] - T[i - 1][1]) * k]; };

  // ---------- play ----------
  function fade(go) {
    busy = true; if (!veil) { veil = document.createElement('div'); veil.id = 'stVeil'; document.body.appendChild(veil); }
    veil.classList.add('on'); setTimeout(() => { try { go(); } catch (e) { console.warn('stages:', e); if (S) clean(); } setTimeout(() => { veil.classList.remove('on'); busy = false; }, 120); }, 330);
  }
  function play(def, ctx, done) { if (S || busy || !G[def.g] || !WD().inWorld()) return false; fade(() => begin(def, ctx, done, 0)); return true; }
  function begin(def, ctx, done, again) {
    const g = G[def.g], c = CO_();
    S = { def, ctx, done, again, g, t: 0, P: [], figs: [], men: [], props: [], block: [], room: null, site: site(ctx.at, ...(g.size || [])), tr: [], cum: [], hit: [], beat: null, note: '', noteT: 0, lock: false, yaw: 0, near: null, go: null };
    for (const m of c.members) m.away = true; for (const q of cadre()) q.away = true;       // the company waits on the road
    if (ctx.id) undress(ctx.id);
    document.body.classList.add('party3');
    el = document.createElement('div'); el.id = 'stage3'; document.body.appendChild(el); el.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) press(b.dataset.k); });
    marks = document.createElement('div'); marks.id = 'stMarks'; document.body.appendChild(marks); marks.addEventListener('click', e => { const b = e.target.closest('i[data-p]'); if (b && S) { S.go = S.P[+b.dataset.p] || null; } });
    const st = g.start ? g.start(S) : [-5, 0], [x, y] = at(st[0], st[1]), h = S.site.h;
    const jay = def.who === 'jay';
    S.lead = fig(jay ? 'of' : 'fr', x, y, h, jay ? { ex: { sabre: true } } : { pose: g.bare ? null : 'volonte', ex: g.bare ? { bare: true } : undefined }); S.yaw = h;
    for (let i = 0; i < 40; i++) { S.tr.push([x - Math.cos(h) * (40 - i) * 0.25, y - Math.sin(h) * (40 - i) * 0.25]); S.cum.push(-(40 - i) * 0.25); } S.tr.push([x, y]); S.cum.push(0);
    if (!jay) { const L = names(def.n || 7); L.forEach((n, i) => { const p = trail(-1.1 * (i + 1)); S.men.push(fig('fr', p[0], p[1], h, { pose: g.bare ? null : 'volonte', ex: g.bare ? { bare: true } : undefined, name: n.n, m: n.m })); }); }
    window.V3D_PARTY = { on: true, cam: null };
    g.init(S); if (S.room) { S.lead.x = S.room.door[0]; S.lead.y = S.room.door[1]; S.lead.h = S.yaw = -Math.PI / 2; } camera(1); hud();
    if (S.intro !== false) note(tr(def.intro || g.intro), 9000);
  }
  const CO_ = () => (typeof co !== 'undefined' ? co : { members: [] }), cadre = () => (window.V3D_CADRE && V3D_CADRE.state.list) || [];
  function clean() {
    if (!S) return; const s = S; if (s.g.off) s.g.off(s); drop(s.props); K().clear.remove('stage'); K().room(null);
    for (const m of CO_().members) delete m.away; for (const q of cadre()) delete q.away;
    S = null; window.V3D_PARTY = null; document.body.classList.remove('party3'); if (el) el.remove(); if (marks) marks.remove(); el = marks = null; for (const k in keys) keys[k] = false;
  }
  function end(ok, text, res) { if (S.over) return; S.over = { ok, text, res }; S.beat = null; S.lock = true; S.note = ''; window.SFX && (ok ? SFX.ding && SFX.ding() : SFX.click && SFX.click()); }
  function leave(retry) {
    const s = S, o = s.over || { ok: false };
    fade(() => {
      clean(); const w = W(); w.hour += (s.def.h || 1) * (o.ok ? 1 : 0.4); if (w.hour >= 24) { w.hour -= 24; w.day++; }
      w.stats.fat = clamp(w.stats.fat + (s.def.fat || 3) * (o.ok ? 1 : 0.5), 0, 100); if (window.COMPANY) COMPANY.sync(); WD().save();
      if (retry) begin(s.def, s.ctx, s.done, s.again + 1); else s.done && s.done(!!o.ok, o.res);
    });
  }
  function note(t, ms = 4500) { if (S) { S.note = t; S.noteT = ms / 1000; } }
  const point = (x, y, label, ico, act, o = {}) => { const p = Object.assign({ x, y, label, ico, act, r: 1.9, see: 40 }, o); S.P.push(p); return p; };

  // ---------- the beat: the men heave, hammer or lift together ----------
  function beat(o) { S.beat = Object.assign({ t: 0, span: 1.5, w: 0.2, lo: 0.55, n: 0 }, o); }
  function strike() {
    const b = S.beat; if (!b || b.hit) return; const u = b.t / b.span, ok = u >= b.lo && u <= b.lo + b.w; b.hit = 0.45; b.ok = ok; b.n++;
    window.SFX && (ok ? SFX.stomp && SFX.stomp() : SFX.click && SFX.click()); b.on(ok);
  }
  function beatTick(dt) { const b = S.beat; if (!b) return; if (b.hit) { b.hit -= dt; if (b.hit <= 0) { b.hit = 0; b.t = 0; b.lo = 0.4 + rnd() * 0.38; } return; } b.t += dt; if (b.t > b.span) b.t = 0; }

  // ---------- the questions ----------
  function ask(q, ops, on) { S.q = { q, ops, on }; S.qh = '<div class="op">' + ops.map((o, i) => '<button data-k="' + (i + 1) + '"><b>' + (i + 1) + '</b>' + o + '</button>').join('') + '</div>'; }

  // ---------- the keys ----------
  function press(k) {
    if (!S || busy) return;
    if (S.over) { if (k === ' ' || k === 'enter' || k === 'e' || k === 'ok') leave(!S.over.ok); else if (k === 'escape' || k === 'x') { if (!S.over.ok) leave(false); } return; }
    if (k === 'escape' || k === 'x') { if (S.q && S.q.free) { S.q = null; return; } S.over = { ok: false }; leave(false); return; }
    if (S.q) { const i = +k - 1; if (S.q.ops[i] !== undefined) { const q = S.q; S.q = null; q.on(i); window.SFX && SFX.click && SFX.click(); } return; }
    if (S.g.key && S.g.key(S, k)) return;
    if ((k === ' ' || k === 'enter') && S.beat) { strike(); return; }
    if ((k === 'e' || k === ' ' || k === 'enter') && S.near && !S.lock) { window.SFX && SFX.click && SFX.click(); const p = S.near; S.go = null; p.act(p); }
  }
  const MOVE = { w: 'f', arrowup: 'f', s: 'b', arrowdown: 'b', a: 'l', arrowleft: 'l', d: 'r', arrowright: 'r', shift: 'run' };
  window.KEYGATE && KEYGATE.push((e, down) => {
    const k = (e.key || '').toLowerCase(), m = MOVE[k]; if (!down) { if (m) keys[m] = false; return false; }
    if (!S && !busy || (window.DLG && DLG.on()) || e.metaKey || e.ctrlKey || e.altKey || /^F\d+$/.test(e.key)) return false;
    if (S && m) { keys[m] = true; S.go = null; } else if (S && !e.repeat) press(k); return true;
  });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  // the mouse: a drag turns the view, a click on the ground sends the leader there
  let md = null;
  addEventListener('pointerdown', e => { if (S && e.target && e.target.tagName === 'CANVAS') { md = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }; e.stopPropagation(); } }, true);
  addEventListener('pointermove', e => { if (!md || !S) return; if (!S.room) { S.yaw += (e.clientX - md.x) * 0.005; S.held = 1.5; } md.x = e.clientX; md.y = e.clientY; }, true);
  addEventListener('pointerup', e => { if (!md || !S) { md = null; return; } const q = md; md = null; if (Math.hypot(e.clientX - q.x0, e.clientY - q.y0) > 6 || S.over || S.lock || S.q) return; const p = window.PATHF && PATHF.groundAt(e.clientX, e.clientY); if (p) S.go = { x: p[0], y: p[1], ground: true }; }, true);

  // ---------- each step ----------
  function lead(dt) {
    const q = S.lead; if (S.lock || S.over || S.q) { q.v = 0; return; }
    let ix = (keys.r ? 1 : 0) - (keys.l ? 1 : 0), iy = (keys.f ? 1 : 0) - (keys.b ? 1 : 0), run = keys.run, want = null;
    if (ix || iy) want = S.yaw + Math.atan2(ix, iy);
    else if (S.go) { const d = Math.hypot(S.go.x - q.x, S.go.y - q.y); if (d < (S.go.ground ? 0.3 : S.go.r - 0.35)) { const p = S.go; S.go = null; if (p.act && (!p.vis || p.vis())) { S.near = p; press('e'); } q.v = 0; return; } want = Math.atan2(S.go.y - q.y, S.go.x - q.x); run = d > 9 && !S.slow; }
    if (want === null) { q.v = 0; return; }
    if (S.go && !open(q.x + Math.cos(want) * 0.5, q.y + Math.sin(want) * 0.5)) { S.side = S.side || (rnd() < 0.5 ? 1 : -1); const T0 = want; out: for (const m of [S.side, -S.side]) for (const a of [0.5, 0.9, 1.3, 1.7, 2.1]) if (open(q.x + Math.cos(T0 + a * m) * 0.5, q.y + Math.sin(T0 + a * m) * 0.5)) { want = T0 + a * m; S.side = m; break out; } } else S.side = S.side && rnd() < 0.96 ? S.side : 0;   // round what stands in the way
    const e = wrap(want - q.h); q.h += clamp(e, -dt * 8, dt * 8);
    const sp = (S.load ? 1.5 : run && !S.load ? 3.2 : S.slow || 1.9) * Math.max(0, Math.cos(e)), dx = Math.cos(want) * sp * dt, dy = Math.sin(want) * sp * dt; let x = q.x, y = q.y;
    if (open(x + dx, y + dy)) { x += dx; y += dy; } else if (open(x + dx, y)) x += dx; else if (open(x, y + dy)) y += dy; else if (S.go) { S.stuck = (S.stuck || 0) + dt; if (S.stuck > 0.5) { S.stuck = 0; S.go = null; } }
    q.v = Math.hypot(x - q.x, y - q.y) / Math.max(dt, 1e-3); q.x = x; q.y = y; q.run = run;
    const T = S.tr, l = T[T.length - 1], d = Math.hypot(x - l[0], y - l[1]); if (d > 0.12) { T.push([x, y]); S.cum.push(S.cum[S.cum.length - 1] + d); if (T.length > 700) { T.splice(0, 200); S.cum.splice(0, 200); } }
    if (!S.room) { const e2 = wrap(q.h - S.yaw); S.held = Math.max(0, (S.held || 0) - dt); if (!S.held && Math.abs(e2) < 2.3) S.yaw += e2 * dt * 0.85; }
  }
  function follow(dt) {
    const end_ = S.cum[S.cum.length - 1]; let i = 0;
    for (const q of S.men) {
      if (q.down) continue; i++;
      if (q.goal) { const d = walk(q, q.goal.x, q.goal.y, q.goal.sp || 2.6, dt, true); q.there = d < 0.15; if (q.there && q.goal.h !== undefined) turn(q, q.goal.h, dt); }
      else { const p = trail(end_ - 1.15 * i), d = Math.hypot(p[0] - q.x, p[1] - q.y); if (d > 0.12) walk(q, p[0], p[1], d > 1.6 ? 3.6 : Math.max(1.2, S.lead.v || 1.6), dt, true); else q.v = 0; }
      if (!q.goal && DRILL.giveWay) DRILL.giveWay(q, S.men.filter(o => o !== q && !o.down).concat([S.lead]), dt);
      if (q.load) put(q.load, q.x, q.y, q.h, q.load.dy);
    }
  }
  // how far behind the leader the camera may stand: never inside a house or under its eaves (it comes nearer and higher)
  function back(q, u, v, d) { for (let r = 1; r <= d + 1.6; r += 0.4) for (const w of [0, -1.1, 1.1]) if (code(q.x - u * r - v * w, q.y - v * r + u * w) === 3) return Math.max(1.8, Math.min(d, r - 1.6)); return d; }
  function camera(k = 0.12) {
    let c; if (S.room) { const R = S.room; c = { px: (R.x0 + R.x1) / 2 + (S.lead.x - (R.x0 + R.x1) / 2) * 0.25, pz: R.y1 + 6.6, ph: 0, ax: (R.x0 + R.x1) / 2 + (S.lead.x - (R.x0 + R.x1) / 2) * 0.35, az: (R.y0 + R.y1) / 2 + 0.4, ah: 0.7, fov: 40, fogN: 60, fogF: 400 }; }
    else { const q = S.lead, D = S.camD || [6.4, 3.3, 3], u = Math.cos(S.yaw), v = Math.sin(S.yaw), b = back(q, u, v, D[0]); c = { px: q.x - u * b, pz: q.y - v * b, ph: D[1] + (D[0] - b) * 0.45, ax: q.x + u * D[2] * b / D[0], az: q.y + v * D[2] * b / D[0], ah: 1.15, fov: 47, fogN: 70, fogF: 380 }; if (S.look) Object.assign(c, S.look); 
      c.ph += Math.max(0, K().hgt(q.x, q.y) - K().hgt(c.px, c.pz)); }
    const C = V3D_PARTY.cam; if (C && k < 1) for (const i in c) if (typeof C[i] === 'number') c[i] = C[i] + (c[i] - C[i]) * k; if (S.room) c.ph = S.room.h + 6.1 - K().hgt(c.px, c.pz); V3D_PARTY.cam = c;
  }
  function tick(dt) {
    if (!WD().inWorld()) { clean(); return; }
    S.t += dt; if (S.noteT > 0 && (S.noteT -= dt) <= 0) S.note = '';
    lead(dt); follow(dt); if (!S.over) { beatTick(dt); S.g.tick && S.g.tick(S, dt); }
    let b = null; if (!S.lock && !S.over && !S.q) for (const p of S.P) { if (p.vis && !p.vis()) continue; const d = Math.hypot(p.x - S.lead.x, p.y - S.lead.y); if (d < p.r && (!b || d < b.d)) b = { p, d }; } S.near = b && b.p;
    camera(1 - Math.exp(-dt * 6)); hud(); icons();
  }
  const _uc = updateCo; updateCo = function (dt) { const r = _uc.apply(this, arguments); if (S) tick(Math.min(dt, 0.1)); return r; };

  // ---------- the panel and the marks ----------
  const kb = k => '<kbd>' + k + '</kbd>', btn = (k, t, m) => '<button data-k="' + k + '"' + (m ? ' class="m"' : '') + '>' + t + '</button>';
  const pips = (n, k, bad = 0) => '<div class="pips">' + Array.from({ length: n }, (_, i) => '<i class="' + (i < k ? 'y' : i >= n - bad ? 'n' : '') + '"></i>').join('') + '</div>';
  const bar = (v, red) => '<div class="beat th"><u style="left:0;width:' + clamp(v * 100, 0, 100).toFixed(0) + '%' + (red ? ';background:var(--gred)' : '') + '"></u></div>';
  function hud() {
    if (!el) return; const g = S.g; let h = '<small>' + tr(S.ctx.t || '') + '</small>';
    if (S.over) {
      const o = S.over; h += '<div class="cmd">' + (o.ok ? tr('Fet!') : tr('No ha pogut ser')) + '</div><div>' + (o.text || '') + '</div><div class="go">' + (o.ok ? btn('ok', tr('Tornar a la companyia') + ' (' + tr('Espai') + ')', 1) : btn('ok', tr('Tornar-hi') + ' (' + tr('Espai') + ')', 1) + btn('escape', tr('Deixar-ho') + ' (Esc)')) + '</div>';
    } else {
      h += '<div class="ob">' + g.hud(S) + '</div>';
      if (S.note) h += '<div class="nt">' + S.note + '</div>';
      if (S.q) h += '<div class="qq">' + S.q.q + '</div>' + S.qh;
      else if (S.beat) h += '<div class="beat"><u style="left:' + S.beat.lo * 100 + '%;width:' + S.beat.w * 100 + '%"></u><b></b></div><div class="go">' + btn(' ', tr(S.beat.word || 'Ara!') + ' (' + tr('Espai') + ')', 1) + (S.beat.out ? btn('e', S.beat.out + ' (E)') : '') + '</div>';
      else if (S.near) h += '<div class="go">' + btn('e', kb('E') + ' ' + (typeof S.near.label === 'function' ? S.near.label() : S.near.label), 1) + (g.extra ? g.extra(S) : '') + '</div>';
      else if (g.extra) h += '<div class="go">' + g.extra(S) + '</div>';
      h += '<div class="hk">' + kb('W') + kb('A') + kb('S') + kb('D') + ' ' + tr('caminar') + (S.room || S.slow ? '' : ' · ' + kb('⇧') + ' ' + tr('de pressa')) + ' · ' + tr('o clica on vols anar') + ' · <a data-k="escape">' + kb('Esc') + ' ' + tr('plegar') + '</a></div>';
    }
    if (el._h !== h) { el._h = h; el.innerHTML = h; }
    if (S.beat) { const b = el.querySelector('.beat b'); if (b) { b.style.left = S.beat.t / S.beat.span * 100 + '%'; b.style.background = S.beat.hit ? (S.beat.ok ? 'var(--gload)' : 'var(--gred)') : ''; } }
  }
  function icons() {
    if (!marks) return; const { T3, hgt } = K(), V = V3D_VIEW.cam3, r = K().viewRect(), v = new T3.Vector3(); let h = '';
    if (!S.over && !S.q) S.P.forEach((p, i) => {
      if ((p.vis && !p.vis()) || !p.ico || Math.hypot(p.x - S.lead.x, p.y - S.lead.y) > p.see) return;
      v.set(p.x, hgt(p.x, p.y) + (p.z || 1.3), p.y).project(V); if (v.z > 1 || Math.abs(v.x) > 1.02 || Math.abs(v.y) > 1.02) return;
      h += '<i data-p="' + i + '" class="' + (S.near === p ? 'on' : '') + '" style="transform:translate(' + ((v.x + 1) / 2 * r.width).toFixed(0) + 'px,' + ((1 - v.y) / 2 * r.height).toFixed(0) + 'px) translate(-50%,-100%)">' + (window.PICTO ? PICTO.svg(p.ico, S.near === p ? 34 : 26) : '') + (p.tag ? '<small>' + p.tag + '</small>' : '') + '</i>';
    });
    for (const q of S.figs) if (q.tag) { v.set(q.x, hgt(q.x, q.y) + 2.15, q.y).project(V); if (v.z < 1) h += '<i style="transform:translate(' + ((v.x + 1) / 2 * r.width).toFixed(0) + 'px,' + ((1 - v.y) / 2 * r.height).toFixed(0) + 'px) translate(-50%,-100%)"><small>' + q.tag + '</small></i>'; }
    if (marks._h !== h) { marks._h = h; marks.innerHTML = h; }
  }
  const css = document.createElement('style'); css.textContent = `
    #stVeil{position:fixed;inset:0;background:#0b0a08;opacity:0;pointer-events:none;transition:opacity .3s;z-index:70} #stVeil.on{opacity:1}
    #stMarks{position:fixed;inset:0;pointer-events:none;z-index:5;overflow:hidden} #stMarks i{position:absolute;left:0;top:0;font-style:normal;line-height:0;display:flex;flex-direction:column;align-items:center;pointer-events:auto;cursor:pointer;filter:drop-shadow(0 2px 4px rgba(0,0,0,.55))} #stMarks i.on{filter:drop-shadow(0 0 9px rgba(255,230,160,.95));z-index:2}
    #stMarks small{font:700 12px/1.2 var(--glab,sans-serif);color:#fff;text-shadow:0 1px 3px #000,0 0 2px #000;margin-top:3px;white-space:nowrap}
    #stage3{position:fixed;left:50%;bottom:26px;transform:translateX(-50%);width:min(720px,calc(100vw - 32px));z-index:60;padding:13px 22px 11px;text-align:center;font:500 16px/1.4 var(--glab);box-sizing:border-box}
    #stage3 small{display:block;font:700 12px var(--glab);letter-spacing:.1em;text-transform:uppercase;color:var(--gtm)} #stage3 .cmd{font:italic 600 27px/1.15 var(--ghead);color:var(--ga);margin:4px 0 6px} #stage3 .ob{margin:3px 0 4px;font-weight:650}
    #stage3 .nt{margin:6px 0;padding:8px 12px;border-radius:9px;background:var(--gc);border:1px solid var(--gce);font-size:15.5px} #stage3 .qq{font:italic 600 20px/1.25 var(--ghead);margin:7px 0}
    #stage3 .beat{position:relative;height:24px;border-radius:12px;background:var(--gtrack,rgba(128,128,128,.3));overflow:hidden;margin:6px 0} #stage3 .beat.th{height:9px} #stage3 .beat u{position:absolute;top:0;bottom:0;background:var(--gload);opacity:.75} #stage3 .beat b{position:absolute;top:-2px;bottom:-2px;width:5px;margin-left:-2.5px;border-radius:3px;background:var(--gt)}
    #stage3 .pips{display:flex;gap:6px;justify-content:center;margin:6px 0} #stage3 .pips i{width:12px;height:12px;border-radius:50%;border:1px solid var(--gce);background:var(--gtrack,transparent)} #stage3 .pips i.y{background:var(--gload)} #stage3 .pips i.n{background:var(--gred)}
    #stage3 .op{display:grid;grid-template-columns:1fr 1fr;gap:8px} #stage3 button{margin:0;width:auto;padding:9px 14px;border-radius:10px;border:1px solid var(--gce);background:var(--gc);color:var(--gt);font:600 15px var(--glab);cursor:pointer;text-transform:none;letter-spacing:0} #stage3 button:hover{background:var(--gch);border-color:var(--ga)} #stage3 .op button b{color:var(--ga);margin-right:8px}
    #stage3 .go{display:flex;gap:10px;justify-content:center;margin-top:7px;flex-wrap:wrap} #stage3 .go button.m{background:var(--ga);color:var(--gai);border-color:var(--ga)} #stage3 .hk{margin-top:8px;font-size:12.5px;color:var(--gtm)} #stage3 .hk a{cursor:pointer;color:inherit;text-decoration:none} #stage3 kbd{display:inline-block;min-width:15px;padding:1px 5px;margin-right:2px;border-radius:5px;border:1px solid var(--gce);background:var(--gc);font:700 11.5px var(--glab);color:var(--gt)} #stage3 button.m kbd{background:rgba(255,255,255,.25);color:inherit;border-color:rgba(0,0,0,.25)}
  `; document.head.appendChild(css);

  // ==================================================== the games ====================================================
  const L2 = (f, v) => S.site.L(f, v), F2 = (x, y) => S.site.F(x, y);
  const PACE = 0.7;                                                          // a pace on the ground: two feet of 0.35 m, as the drill's own pace
  let ROPE = null;
  function cord(a, b, into = S.props) {                                      // a rope (or a beam) between two points [x, height, y]
    const { T3, MAT } = K(); if (!ROPE) ROPE = K().merge([cyl(0.02, 0.02, 1, '#a58c5a', 0, 0.5, 0, 6)]);
    const m = new T3.Mesh(ROPE, MAT); m.name = 'stage-rope'; m.castShadow = true; window.V3D_VIEW.scene.add(m); into.push(m); return cordTo(m, a, b);
  }
  function cordTo(m, a, b) { const { T3 } = K(), A = new T3.Vector3(...a), B = new T3.Vector3(...b), d = B.sub(A), l = d.length(); m.position.copy(A); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(new T3.Vector3(0, 1, 0), d.normalize()); return m; }
  const claim = (R, len, wid, id = 'stage') => { const c = []; for (let f = -4; f <= len; f += 4) for (let v = -wid / 2 + 2; v <= wid / 2 - 1; v += 4) { const p = R.L(f, v); c.push([p[0], p[1], 3.2]); } K().clear.add(id, c); };

  // ---------- haul: the ropes ----------
  const TREES = [['oak', 15, -7, 0.62, 'ferm'], ['beech', 19.5, 4.6, 0.58, 'ferm'], ['birch', 11.5, 4.2, 0.4, 'feble'], ['stump', 19, -1.4, 0.75, 'ferm'], ['dead', 2.2, -5.2, 0.4, 'feble']];
  const WHAT = { oak: 'un roure gruixut', beech: 'un faig de bona soca', birch: 'un bedoll prim', stump: 'una soca ben arrelada', dead: 'un tronc mort' };
  function haulDress(R, def, L) {
    claim(R, 24, 18, L === S?.props ? 'stage' : undefined); const [x, y] = R.L(6, 0), h = R.h, o = {};
    o.mud = drape(blob(x, y, 2.6, 22, 3), '#4b3a27', 0.03, { rings: 3, into: L }); o.mud2 = drape(blob(x + 0.3, y - 0.4, 1.5, 16, 5), '#372a1c', 0.05, { rings: 2, into: L });
    o.cart = prop(def.what === 'bell' ? 'bell' : 'cart', x, y, { h, dy: -0.2 }, L); o.wheels = [];
    if (def.what !== 'bell') for (const [a, r] of [[-0.95, 'wheelA'], [1, 'wheelB']]) for (const z of [-0.66, 0.66]) { const m = prop(GEO[r], x, y, {}, L); m._a = a; m._z = z; m._r = r === 'wheelA' ? 0.62 : 0.55; o.wheels.push(m); }
    const b = R.L(11, 0.2); o.rock = prop('rock', b[0], b[1], { h: 0.6, sc: 0.95 }, L);
    o.trees = TREES.map(([k, f, v, r, s]) => { const p = R.L(f, v); return { k, x: p[0], y: p[1], r, s, m: prop(k, p[0], p[1], { h: f }, L) }; });
    for (const v of [-5, 5]) { const p = R.L(17, v); prop('flag', p[0], p[1], { h }, L); }
    o.x = x; o.y = y; o.h = h; o.roll = 0; o.dy = -0.2; cartAt(o); return o;
  }
  function cartAt(o) {
    put(o.cart, o.x, o.y, o.h, o.dy); o.cart.rotation.z = o.lean || 0; const c = Math.cos(o.h), s = Math.sin(o.h);
    for (const w of o.wheels) { w.position.set(o.x + c * w._a - s * w._z, K().hgt(o.x, o.y) + o.dy + w._r, o.y + s * w._a + c * w._z); w.rotation.set(0, -o.h, 0); w.rotateZ(-o.roll / w._r); }
  }
  G.haul = {
    bare: 1,                                                                 // the muskets are stacked by the road
    size: [26, 18], intro: 'Busqueu un arbre que aguanti i passeu-hi la corda: el carro anirà cap on estireu. Compte amb la roca!',
    dress: (R, def, L) => haulDress(R, def, L), start: () => [0.5, 2.6],
    init(S) {
      S.o = haulDress(S.site, S.def, S.props); S.ropes = 3; S.o.lean = 0.08; S.o.t = null; cartAt(S.o); const [bx, by] = L2(11, 0.2); S.block.push({ x: bx, y: by, r: 1.15 }, S.cartB = { x: S.o.x, y: S.o.y, r: 1.5 });
      for (const t of S.o.trees) { S.block.push(t); point(t.x, t.y, () => tr('Lligar la corda a {T}').replace('{T}', tr(WHAT[t.k])), 'rope', () => G.haul.tie(t), { r: 2.3, z: 2, vis: () => !t.broken }); }
    },
    front: o => [o.x + Math.cos(o.h) * 1.7, o.y + Math.sin(o.h) * 1.7],
    tie(t) {
      const o = S.o, [fx, fy] = this.front(o), d = Math.hypot(t.x - fx, t.y - fy), a = wrap(Math.atan2(t.y - fy, t.x - fx) - o.h);
      if (d > 13) return note(tr('La corda no hi arriba: fa tretze metres i n\'hi ha {N}.').replace('{N}', Math.round(d)));
      if (d < 2.4) return note(tr('El carro ja hi és a tocar: des d\'aquí no estirareu res.'));
      if (Math.abs(a) > 1.35) return note(tr('Des d\'aquí el carro aniria de costat o enrere: les rodes no giren tant.'));
      o.t = t; o.miss = 0; o.pull = 0; S.lock = true; const u = Math.atan2(fy - t.y, fx - t.x) + (a > 0 ? -0.75 : 0.75), ux = Math.cos(u), uy = Math.sin(u); o.u = [ux, uy];
      S.men.forEach((q, i) => { q.goal = { x: t.x + ux * (1.7 + i * 0.95), y: t.y + uy * (1.7 + i * 0.95), h: u + Math.PI }; });
      S.lead.h = Math.atan2(fy - S.lead.y, fx - S.lead.x);
      o.r1 = cord([fx, 0, fy], [t.x, 1, t.y]); o.r2 = cord([t.x, 0, t.y], [t.x + ux, 1, t.y + uy]); this.ropes(o);
      beat({ span: 1.5, w: 0.2, lo: 0.5, word: 'Estireu!', out: tr('Deslligar'), on: ok => this.heave(ok) });
    },
    ropes(o) { const { hgt } = K(), [fx, fy] = this.front(o), t = o.t, hh = t.k === 'stump' ? 0.45 : 0.95, n = S.men.length, e = 2 + n * 0.95, th = hgt(t.x, t.y) + hh; cordTo(o.r1, [fx, hgt(fx, fy) + 0.6 + o.dy, fy], [t.x, th, t.y]); cordTo(o.r2, [t.x, th, t.y], [t.x + o.u[0] * e, hgt(t.x + o.u[0] * e, t.y + o.u[1] * e) + 0.95, t.y + o.u[1] * e]); },
    untie() { const o = S.o; o.t = null; S.beat = null; S.lock = false; for (const r of [o.r1, o.r2]) { const i = S.props.indexOf(r); if (i >= 0) S.props.splice(i, 1); r.parent && r.parent.remove(r); } for (const q of S.men) q.goal = null; },
    snap(why) { this.untie(); S.ropes--; window.SFX && SFX.hit && SFX.hit(); if (S.ropes <= 0) end(false, tr('No us queda cap corda sencera. Caldrà tornar-hi amb més cura.')); else note(why, 7000); },
    heave(ok) {
      const o = S.o, t = o.t; if (!t) return;
      if (!ok) { o.miss++; note(tr('Cadascú ha estirat pel seu compte. Tots alhora!'), 2500); if (o.miss >= 4) this.snap(tr('De tantes estrebades, la corda s\'ha trencat.')); return; }
      if (t.s === 'feble' && ++o.pull >= 2) { t.broken = true; o.fell = { m: t.m, a: 0 }; S.block = S.block.filter(b => b !== t); return this.snap(tr('L\'arbre no ha aguantat i s\'ha endut la corda! Cal una soca més gruixuda.')); }
      o.go = 1.05;
    },
    key(S, k) { if (S.beat && k === 'e') { this.untie(); return true; } },
    tick(S, dt) {
      const o = S.o; if (o.fell && o.fell.a < 1.45) { o.fell.a += dt * (0.4 + o.fell.a * 2); o.fell.m.rotation.z = o.fell.a; }
      if (!(o.go > 0) || !o.t) return;
      const st = Math.min(o.go, dt * 1.5), [fx, fy] = this.front(o), a = wrap(Math.atan2(o.t.y - fy, o.t.x - fx) - o.h); o.go -= st;
      const nh = o.h + clamp(a, -1, 1) * st * 0.42, nx = o.x + Math.cos(nh) * st, ny = o.y + Math.sin(nh) * st, [rx, ry] = L2(11, 0.2), qx = nx + Math.cos(nh) * 1.1, qy = ny + Math.sin(nh) * 1.1;
      if (Math.hypot(qx - rx, qy - ry) < 1.75 && Math.hypot(qx - rx, qy - ry) < Math.hypot(fx - rx, fy - ry)) { o.go = 0; o.h += (Math.sign(F2(o.x, o.y)[1] - 0.2) || Math.sign(a) || 1) * 0.1; this.untie(); note(tr('La roca us barra el pas. Deslligueu i estireu des d\'un altre costat.')); cartAt(o); return; }
      o.x = nx; o.y = ny; o.h = nh; o.roll += st; const m = Math.hypot(o.x - L2(6, 0)[0], o.y - L2(6, 0)[1]); o.dy = -0.2 * clamp(1 - m / 2.6, 0, 1); o.lean = 0.08 * clamp(1 - m / 2.6, 0, 1); S.cartB.x = o.x; S.cartB.y = o.y; cartAt(o); this.ropes(o);
      if (F2(o.x, o.y)[0] > 15.1) { this.untie(); return end(true, tr(S.def.win || 'El carro torna a ser a terra ferma, i sencer.')); }
      const [gx, gy] = this.front(o); if (Math.hypot(o.t.x - gx, o.t.y - gy) < 2.2) { o.go = 0; this.untie(); note(tr('Ja sou a tocar de l\'arbre. Busqueu-ne un altre més endavant.')); }
    },
    hud: S => tr('Porteu-lo fins a les banderoles.') + ' ' + tr('Cordes: {N}').replace('{N}', S.ropes) + (S.o.t ? '' : '<br><span style="font-weight:500">' + tr('Camineu fins a un arbre i lligueu-hi la corda.') + '</span>')
  };

  // ---------- carry: before the rain ----------
  const LOADS = { hay: { m: 1, p: 'hay', l: 'hayload', dy: 1.5, n: 'garbes' }, sack: { m: 1, p: 'sack', l: 'sack', dy: 1.3, n: 'sacs' }, barrel: { m: 2, p: 'barrel', l: 'barrel', dy: 0.75, n: 'barrils' }, wood: { m: 1, p: 'log', l: 'log', dy: 1.45, n: 'troncs' }, table: { m: 2, p: 'table', l: 'table', dy: 0.55, n: 'taules' } };
  G.carry = {
    bare: 1,
    size: [30, 20], intro: 'Hi ha núvols de pluja. Penseu bé per quin ordre ho recolliu, i sense càrrega aneu de pressa.', start: () => [2, 2.5],
    init(S) {
      const A = S.A = LOADS[S.def.what || 'hay'], hs = S.def.heaps || [[9, -7, 4], [13, 5, 3], [21, -4, 5], [25, 6, 6]], cap = S.cap = Math.floor(S.men.length / A.m); claim(S.site, 28, 18); S.got = 0; S.all = 0; S.load = 0; let T = 0;
      const [sx, sy] = L2(-1, 0); S.st = { x: sx, y: sy }; S.block.push({ x: sx, y: sy, r: 1.3 }); S.stock = [];
      if (S.def.to !== 'open') { const t = prop('tent', sx, sy, { h: S.site.h + Math.PI / 2 }); t.name = 'stage-tent'; } else prop('crate', sx, sy, { h: S.site.h });
      point(sx, sy, () => tr('Deixar-ho aquí'), 'home', () => this.drop(), { r: 3, z: 2.4, vis: () => S.load > 0, tag: tr('Magatzem') });
      for (const [f, v, n] of hs) {
        const [x, y] = at(f, v, 0.8), H = { x, y, n, L: [] }; S.all += n; T += Math.ceil(n / cap) * Math.hypot(f + 1, v) * (1 / 3 + 1 / 1.5);
        for (let i = 0; i < n; i++) { const a = i * 2.4, r = 0.3 + 0.42 * Math.sqrt(i); H.L.push(prop(A.p, x + Math.cos(a) * r, y + Math.sin(a) * r, { h: a })); }
        S.block.push(H.b = { x, y, r: 0.6 }); H.p = point(x, y, () => tr('Carregar'), 'pickup', () => this.take(H), { r: 2.6, z: 1.6, vis: () => H.n > 0 && S.load < cap, tag: n + '' });
      }
      S.left = S.span = T * (S.def.slack || 1.3) + 14;
    },
    take(H) {
      const n = Math.min(H.n, S.cap - S.load); const F = S.men.filter(q => !q.load && !q.pair);
      for (let i = 0; i < n; i++) { const a = F[i * S.A.m], b = S.A.m > 1 && F[i * 2 + 1]; a.load = prop(S.A.l, a.x, a.y, { h: a.h, dy: S.A.dy }); a.load.dy = S.A.dy; if (b) b.pair = a; H.n--; const m = H.L.pop(); drop([m]); S.props.splice(S.props.indexOf(m), 1); }
      S.load += n; H.p.tag = H.n + ''; if (!H.n) S.block.splice(S.block.indexOf(H.b), 1);
      if (S.load === S.cap) note(tr('Tothom va carregat. Cap al magatzem!'), 2500);
    },
    drop() { for (const q of S.men) { if (q.load) { const i = S.props.indexOf(q.load); if (i >= 0) S.props.splice(i, 1); drop([q.load]); q.load = null; } q.pair = null; } S.got += S.load; S.load = 0; if (S.got >= S.all) end(true, tr(S.def.win || 'Tot és a cobert, i encara no ha caigut ni una gota.')); },
    tick(S, dt) { S.left -= dt; if (S.left <= 0) end(false, tr(S.def.lose || 'La pluja us ha enxampat amb la feina a mitges.')); },
    hud: S => tr('A cobert: {A} de {B}').replace('{A}', S.got).replace('{B}', S.all) + ' · ' + tr('Mans lliures: {N}').replace('{N}', S.cap - S.load) + bar(S.left / S.span, S.left < 20) + '<span style="font-weight:500">' + tr(S.def.clock || 'La pluja arriba d\'aquí a {T}').replace('{T}', Math.max(0, Math.ceil(S.left)) + ' s') + '</span>'
  };

  // ---------- build: paces and feet ----------
  const FEET = [6, 8, 10, 12];
  G.build = {
    bare: 1,
    size: [24, 14], intro: 'Mesureu cada tram a passes, d\'un pal a l\'altre. Un pas fa dos peus: trieu la fusta que hi va justa.', start: () => [1, 3.4],
    init(S) {
      claim(S.site, 22, 12); const kd = S.kd = S.def.kind || 'fence', tall = kd === 'roof', r = seeded(S.site.x + ':' + S.again); S.wood = {}; S.posts = []; S.gaps = []; S.hold = null; S.spare = S.def.spare ?? 2;
      const G4 = shuffle([3, 4, 5, 6], r).slice(0, S.def.gaps || 4); let f = 1.5;
      const post = f => { const [x, y] = L2(f, 0), i = S.posts.length; prop(tall ? 'tall' : kd === 'bridge' ? 'trestle' : 'post', x, y, { h: S.site.h }); S.posts.push({ x, y }); S.block.push({ x, y, r: kd === 'bridge' ? 0.3 : 0.18 }); point(x, y, () => tr('Començar a comptar des d\'aquí'), null, () => { S.from = S.posts[i]; note(tr('Un, dos… Camineu dret fins al pal del costat.'), 3500); }, { r: 1.25 }); };
      post(f); G4.forEach((n, i) => { const a = f; f += n * PACE; post(f); const [x, y] = L2((a + f) / 2, 0), q = { a, b: f, n, x, y, i, done: false }; S.gaps.push(q); q.p = point(x, y, () => tr('Posar-hi la fusta de {N} peus').replace('{N}', S.hold), 'build', () => this.place(q), { r: 1.5, vis: () => !q.done && !!S.hold, tag: tr('Tram {N}').replace('{N}', i + 1) }); });
      S.mid = f / 2; for (const n of G4) S.wood[n * 2] = (S.wood[n * 2] || 0) + 1; for (let i = 0; i < S.spare; i++) { const k = FEET[(i * 2 + 1) % 4]; S.wood[k] = (S.wood[k] || 0) + 1; }
      const [px, py] = at(S.mid, 6, 1); S.pile = { x: px, y: py }; S.block.push({ x: px, y: py, r: 0.9 }); S.logs = []; this.pile();
      point(px, py, () => S.hold ? tr('Deixar la fusta') : tr('Triar una fusta'), 'pickup', () => this.choose(), { r: 2.5, tag: tr('Fusta') });
      if (kd === 'bridge') { const a = L2(0, 0), b = L2(f + 1.5, 0), n = 14, P = []; for (let i = 0; i <= n; i++) P.push(S.site.L(1.5 + (f - 1.5) * i / n, -0.9 - Math.sin(i * 1.7) * 0.2 - 0.4)); for (let i = n; i >= 0; i--) P.push(S.site.L(1.5 + (f - 1.5) * i / n, 0.9 + Math.sin(i * 1.3) * 0.2 + 0.4)); drape(P, '#54676a', 0.03, { rings: 2 }); }
    },
    pile() { drop(S.logs.splice(0).map(m => { S.props.splice(S.props.indexOf(m), 1); return m; })); let i = 0; for (const k of FEET) for (let n = 0; n < (S.wood[k] || 0); n++, i++) { const m = this.beam(k); put(m, S.pile.x - Math.sin(S.site.h) * (i % 4 - 1.5) * 0.24, S.pile.y + Math.cos(S.site.h) * (i % 4 - 1.5) * 0.24, S.site.h, 0.09 + Math.floor(i / 4) * 0.17); S.logs.push(m); } },
    beam(k) { const m = prop(K().merge([box(k * PACE / 2, 0.14, 0.16, PALE, 0, 0, 0), box(0.012, 0.12, 0.14, '#d9bf90', k * PACE / 4, 0, 0), box(0.012, 0.12, 0.14, '#d9bf90', -k * PACE / 4, 0, 0)]), 0, 0); m._own = true; return m; },
    choose() {
      if (S.hold) { S.wood[S.hold]++; this.unload(); this.pile(); return; }
      const O = FEET.filter(k => S.wood[k] > 0); if (!O.length) return end(false, tr('S\'ha acabat la fusta i encara hi ha trams oberts.'));
      ask(tr('Quina fusta agafeu?'), O.map(k => tr('{N} peus').replace('{N}', k) + ' <small style="display:inline;letter-spacing:0;text-transform:none">(' + tr('en queden {N}').replace('{N}', S.wood[k]) + ')</small>'), i => { S.hold = O[i]; S.wood[S.hold]--; this.pile(); const q = S.men[0]; q.load = this.beam(S.hold); q.load.dy = 1.48; q.load.name = 'stage-beam'; }); S.q.free = true;
    },
    unload() { const q = S.men[0], i = S.props.indexOf(q.load); if (i >= 0) S.props.splice(i, 1); drop([q.load]); q.load = null; S.hold = null; },
    place(q) {
      const k = S.hold, w = q.n * 2;
      if (k < w) { S.wood[k]++; this.unload(); this.pile(); S.bad = (S.bad || 0) + 1; return note(tr('Curta! No arriba als dos pals. Torneu-la a la pila i mesureu millor.')); }
      if (k > w) note(tr('Llarga: l\'heu haguda de serrar, i el tros que sobra ja no servirà.'), 6000);
      this.unload(); q.done = true; S.lock = true; const hh = S.kd === 'roof' ? [2.4] : S.kd === 'bridge' ? [0.95] : [0.55, 1.1], M = [];
      for (const h of hh) for (const z of S.kd === 'fence' ? [0.1] : [-0.45, -0.15, 0.15, 0.45]) { const m = this.beam(w), [x, y] = L2((q.a + q.b) / 2, z), a = K().hgt(...L2(q.a, z)), b = K().hgt(...L2(q.b, z)); m.position.set(x, (a + b) / 2 + h, y); m.rotation.set(0, -S.site.h, 0); m.rotateZ(Math.atan2(b - a, q.b - q.a)); M.push(m); }
      S.men.forEach((m, i) => { if (i < 2) { const [x, y] = L2(i ? q.b - 0.3 : q.a + 0.3, 0.75); m.goal = { x, y, h: S.site.h - Math.PI / 2 }; } });
      let n = 0; S.nail = [0, 3]; beat({ span: 1.25, w: 0.2, lo: 0.5, word: 'Cop!', on: ok => { if (!ok) return note(tr('El clau s\'ha torçat. Un altre!'), 1800); S.nail[0] = ++n; if (n >= 3) { S.beat = null; S.nail = null; S.lock = false; S.men.forEach(m => m.goal = null); if (S.gaps.every(g => g.done)) end(true, tr(S.def.win || 'Ferm com una paret. Bona feina de fusters!')); else if (!Object.values(S.wood).some(v => v > 0)) end(false, tr('S\'ha acabat la fusta i encara hi ha trams oberts.')); } } });
    },
    tick(S) { if (S.from) { const d = Math.hypot(S.lead.x - S.from.x, S.lead.y - S.from.y); S.cnt = Math.round(d / PACE); } },
    hud: S => tr('Trams fets: {A} de {B}').replace('{A}', S.gaps.filter(g => g.done).length).replace('{B}', S.gaps.length) + (S.hold ? ' · ' + tr('Porteu una fusta de {N} peus').replace('{N}', S.hold) : '') + (S.from && !S.hold ? '<div class="cmd">' + tr('{N} passes').replace('{N}', S.cnt || 0) + '</div>' : '') + (S.nail ? pips(3, S.nail[0]) : '')
  };

  // ---------- herd: back into the pen ----------
  const AN = () => window.WILDLIFE._an();
  function beast(k, x, y, h, o = {}) { const a = Object.assign({ k, x, y, h, st: 'idle', wait: 0, ph: 0, z: 0, sc: 1, gr: 0, fl: 0, look: 0, id: 990000 + Math.floor(rnd() * 9000), tint: '#ffffff', hunted: true, x0: x, y0: y }, o); AN().push(a); (S.beasts || (S.beasts = [])).push(a); return a; }
  const unbeast = s => { for (const a of s.beasts || []) { a.hunted = false; a.st = 'gone'; const i = AN().indexOf(a); if (i >= 0) AN().splice(i, 1); } };
  G.herd = {
    bare: 1,
    size: [30, 20], intro: 'Aneu-hi per darrere, a poc a poc: fugen de vosaltres. Desplegueu els homes per tancar-los el pas.', start: () => [-6, 0], off: unbeast,
    init(S) {
      claim(S.site, 28, 18); const F = S.fen = [[19, -3.2, 26, -3.2], [26, -3.2, 26, 3.2], [26, 3.2, 19, 3.2], [19, -3.2, 19, -2.1], [19, 3.2, 19, 2.1], [19, -2.1, 15, -6], [19, 2.1, 15, 6]];
      for (const [a, b, c, d] of F) { const n = Math.max(1, Math.round(Math.hypot(c - a, d - b) / 1.5)); for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, [x, y] = L2(a + (c - a) * k, b + (d - b) * k); prop('wattle', x, y, { h: S.site.h + Math.atan2(d - b, c - a) }); } for (let i = 0; i <= n; i++) { const [x, y] = L2(a + (c - a) * i / n, b + (d - b) * i / n); prop('stake', x, y); } }
      const hit = (f, v, r) => { for (const [a, b, c, d] of F) { const L = (c - a) ** 2 + (d - b) ** 2, k = clamp(((f - a) * (c - a) + (v - b) * (d - b)) / L, 0, 1); if (Math.hypot(a + (c - a) * k - f, b + (d - b) * k - v) < r) return true; } return false; }; S.fhit = hit; S.wall = (x, y) => { const p = F2(x, y); return hit(p[0], p[1], 0.35); };
      const n = S.n = S.def.beasts || 5; S.in = 0; for (let i = 0; i < n; i++) { const [x, y] = at(4 + (i * 3.7) % 8, -6 + (i * 5.3) % 12, 0.5); beast(S.def.beast || 'pig', x, y, rnd() * TAU, { ph: rnd() }); }
    },
    key(S, k) { if (k === ' ') { S.wide = !S.wide; if (!S.wide) S.men.forEach(q => q.goal = null); return true; } },
    extra: S => btn(' ', S.wide ? tr('En filera') + ' (' + tr('Espai') + ')' : tr('Desplegar-se') + ' (' + tr('Espai') + ')', 1),
    tick(S, dt) {
      if (S.wide) { const q = S.lead, n = S.men.length; S.men.forEach((m, i) => { const s = (i % 2 ? 1 : -1) * (1 + (i >> 1)) * 1.9, x = q.x - Math.sin(q.h) * s, y = q.y + Math.cos(q.h) * s; m.goal = open(x, y, 0.25) ? { x, y, h: q.h, sp: 2.9 } : { x: m.x, y: m.y, h: q.h }; }); }
      const P = [S.lead, ...S.men]; let inn = 0; const B = S.beasts;
      for (const a of B) {
        const [f, v] = F2(a.x, a.y), home = f > 19.3 && Math.abs(v) < 3; if (home) inn++;
        let ax = 0, ay = 0, fear = 0; for (const p of P) { const dx = a.x - p.x, dy = a.y - p.y, d = Math.hypot(dx, dy) || 1, R = p.run ? 6.2 : 4.2; if (d < R) { const k = (1 - d / R) * (p.run ? 1.7 : 1); ax += dx / d * k; ay += dy / d * k; fear = Math.max(fear, k); } }
        for (const b of B) if (b !== a) { const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1; if (d < 0.9) { ax -= dx / d * (0.9 - d) * 2; ay -= dy / d * (0.9 - d) * 2; } else if (d < 8 && fear > 0) { ax += dx / d * 0.09; ay += dy / d * 0.09; } }
        if (fear > 0 && f > 12 && f < 19.5) { const [gx, gy] = L2(21, 0), d = Math.hypot(gx - a.x, gy - a.y); ax += (gx - a.x) / d * 0.3; ay += (gy - a.y) / d * 0.3; }                 // once between the wings the gate draws them
        const u = Math.cos(S.site.h), w = Math.sin(S.site.h); if (f < -4) { ax += u; ay += w; } if (f > 27) { ax -= u; ay -= w; } if (v < -8) { ax -= w; ay += u; } if (v > 8) { ax += w; ay -= u; }
        const m = Math.hypot(ax, ay); a.mv = 0; if (m < 0.12) { a.st = 'idle'; continue; }
        const h = Math.atan2(ay, ax), sp = clamp(0.8 + fear * 2.6, 0.6, 3.1); a.h += clamp(wrap(h - a.h), -dt * 6, dt * 6); let x = a.x + Math.cos(a.h) * sp * dt, y = a.y + Math.sin(a.h) * sp * dt;
        const ok = (x, y) => { const p = F2(x, y); return !S.fhit(p[0], p[1], 0.3) && !WALL[code(x, y)]; }; if (!ok(x, y)) { if (ok(x, a.y)) y = a.y; else if (ok(a.x, y)) x = a.x; else { a.h += dt * 9; x = a.x; y = a.y; } }
        a.x = x; a.y = y; a.x0 = x; a.y0 = y; a.mv = sp > 1.6 ? 2 : 1; a.ph = (a.ph + dt * sp * 0.9) % 1;
      }
      S.in = inn; if (inn === S.n) end(true, tr(S.def.win || 'Tots a dins, i la porta tancada.'));
    },
    hud: S => tr(S.def.obj || 'Feu entrar el bestiar a la cleda.') + ' ' + tr('A dins: {A} de {B}').replace('{A}', S.in).replace('{B}', S.n)
  };

  // ---------- track: whose trail is it ----------
  // each quarry: how its prints lie (s stride, w width, l length of the foot, k kind) and what a close look tells
  const PRINTS = {
    kid: { n: 'un nen descalç', s: 0.42, w: 0.12, l: 0.15, k: 'foot', t: 'Peus petits i descalços, amb passes curtes que van d\'aquí cap allà.' },
    old: { n: 'un vell amb bastó', s: 0.4, w: 0.13, l: 0.27, k: 'foot', stick: 1, t: 'Sabates gastades, passes curtes, i al costat dret un foradet rodó cada dues passes.' },
    hurt: { n: 'un ferit que coixeja', s: 0.55, w: 0.16, l: 0.28, k: 'foot', limp: 1, t: 'Una petja és fonda i l\'altra s\'arrossega. Qui sigui, coixeja.' },
    soldier: { n: 'un soldat', s: 0.7, w: 0.14, l: 0.29, k: 'foot', nails: 1, t: 'Sabata de regiment, amb la marca dels claus i la passa llarga i igual.' },
    peasant: { n: 'un pagès', s: 0.66, w: 0.17, l: 0.32, k: 'clog', t: 'Una sola ampla i llisa: són esclops de fusta.' },
    laden: { n: 'algú molt carregat', s: 0.5, w: 0.24, l: 0.29, k: 'foot', t: 'Petges fondes i separades: anava carregat com un ruc.' },
    deer: { n: 'un cérvol', s: 0.75, w: 0.1, l: 0.13, k: 'cloven', t: 'Dues ungles estretes i punxegudes, una passa llarga i neta.' },
    boar: { n: 'un senglar', s: 0.5, w: 0.13, l: 0.13, k: 'boar', t: 'Ungles amples i rodones, amb dues marques més petites al darrere.' },
    wolf: { n: 'un llop', s: 0.6, w: 0.05, l: 0.12, k: 'paw', t: 'Quatre dits i ungles, totes en una sola ratlla dreta, l\'una darrere l\'altra.' },
    fox: { n: 'una guineu', s: 0.42, w: 0.03, l: 0.07, k: 'paw', t: 'Petges petites, amb ungles, en una ratlla fina com un fil.' },
    dog: { n: 'un gos', s: 0.45, w: 0.16, l: 0.09, k: 'paw', t: 'Quatre dits i ungles, però va fent tombs i s\'atura a cada mata.' },
    horse: { n: 'un cavall', s: 0.8, w: 0.2, l: 0.16, k: 'shoe', t: 'Ferradures ben clavades. Un cavall al pas.' }
  };
  function printTrail(k, A, B) {                                            // prints from A to B, a little bent
    const P = PRINTS[k], d = Math.hypot(B[0] - A[0], B[1] - A[1]), h = Math.atan2(B[1] - A[1], B[0] - A[0]), n = Math.floor(d / P.s), nx = -Math.sin(h), ny = Math.cos(h), col = '#33281b';
    for (let i = 1; i < n; i++) {
      const u = i / n, wob = Math.sin(u * Math.PI) * 0.7 + (k === 'dog' || k === 'kid' ? Math.sin(i * 0.8) * 0.3 : 0), side = i % 2 ? 1 : -1, x = A[0] + (B[0] - A[0]) * u + nx * (wob + side * P.w), y = A[1] + (B[1] - A[1]) * u + ny * (wob + side * P.w);
      const oval = (a, l, w, len, c = col) => drape(Array.from({ length: 9 }, (_, j) => { const t = j / 9 * TAU, p = Math.cos(t) * len / 2 + a, q = Math.sin(t) * w / 2 + l; return [x + Math.cos(h) * p + nx * q, y + Math.sin(h) * p + ny * q]; }), c, 0.03);
      if (P.k === 'foot') { oval(P.l * 0.2, 0, P.l * 0.42, P.l * 0.65); oval(-P.l * 0.32, 0, P.l * 0.32, P.l * 0.34); if (P.limp && side > 0) oval(-P.l * 0.9, 0, 0.07, P.l * 1.1, '#4a3b29'); if (P.stick && side > 0) oval(0.1, 0.26, 0.06, 0.06, '#1f170e'); }
      else if (P.k === 'clog') oval(0, 0, P.l * 0.42, P.l);
      else if (P.k === 'cloven' || P.k === 'boar') { const w = P.k === 'boar' ? 0.06 : 0.035; oval(0, w * 0.7, w, P.l); oval(0, -w * 0.7, w, P.l); if (P.k === 'boar') { oval(-P.l * 0.8, 0.055, 0.03, 0.04); oval(-P.l * 0.8, -0.055, 0.03, 0.04); } }
      else if (P.k === 'paw') { oval(-0.02, 0, 0.08, 0.06); for (const q of [-0.045, -0.015, 0.015, 0.045]) oval(0.055 - Math.abs(q) * 0.4, q, 0.024, 0.036); }
      else { oval(0, 0.05, 0.035, P.l); oval(0, -0.05, 0.035, P.l); oval(P.l * 0.42, 0, 0.1, 0.045); }
    }
  }
  G.track = {
    size: [40, 18], intro: 'Mireu bé les petjades abans de triar: només un dels rastres és el bo.', start: () => [-4, 0],
    init(S) {
      claim(S.site, 38, 16); S.nodes = S.def.steps || 4; S.err = 0; S.i = -1; S.trail = []; S.lookd = 0; this.node(0);
      if (S.def.find) { const e = this.endAt(); S.E = fig(S.def.find.uni || 'cvl', e[0], e[1], S.site.h + 2.4, { pose: S.def.find.pose || null, civ: (S.def.quarry === 'old' ? 'vell ' : '') + (S.def.near || ''), ex: S.def.find.sc ? { sc: S.def.find.sc } : null }); }
    },
    endAt: () => at(S.nodes * 8.5 + 1.5, 0, 0.5),
    node(i) {
      S.i = i; S.P = S.P.filter(p => !p.tr); const q = S.def.quarry, pool = shuffle((S.def.other || Object.keys(PRINTS)).filter(k => k !== q && PRINTS[k])).slice(0, i ? 2 : 1), L = shuffle([q, ...pool]), A = L2(i * 8.5 + 0.4, 0);
      if (i >= S.nodes) return this.found();
      const vs = L.length === 3 ? [-5.2, 0, 5.2] : [-3.6, 3.6]; L.forEach((k, j) => {
        const last = i === S.nodes - 1, B = k === q ? L2((i + 1) * 8.5 - (last ? 0 : 0.6), 0) : L2(i * 8.5 + 8, vs[j] * 1.5), M = L2(i * 8.5 + 3.4, vs[j] * 0.8); printTrail(k, A, M); printTrail(k, M, B);
        point(M[0], M[1], () => tr('Mirar aquestes petjades'), 'search', () => { note(tr(PRINTS[k].t), 30000); ask(tr('Seguim aquest rastre?'), [tr('Seguir-lo'), tr('Mirar-ne d\'altres')], a => { if (!a) this.go(k === q, k); }); S.q.free = true; }, { tr: 1, r: 1.7, z: 0.9 });
      });
    },
    go(ok, k) {
      if (ok) { S.lock = true; S.note = ''; const e = L2((S.i + 1) * 8.5 - 0.6, 0); S.auto = { x: e[0], y: e[1] }; return; }
      S.err++; window.SFX && SFX.click && SFX.click(); if (S.err >= 3) return end(false, tr('Heu seguit massa rastres falsos i es fa tard.')); note(tr('Una bona estona seguint-lo, i era {N}. Torneu enrere!').replace('{N}', tr(PRINTS[k].n)), 6500);
    },
    tick(S, dt) {
      if (!S.auto) return; const q = S.lead, d = Math.hypot(S.auto.x - q.x, S.auto.y - q.y); S.autoT = (S.autoT || 0) + dt;
      const x0 = q.x, y0 = q.y; walk(q, S.auto.x, S.auto.y, 2.2, dt, true); const m = Math.hypot(q.x - x0, q.y - y0), l = S.tr[S.tr.length - 1]; if (Math.hypot(q.x - l[0], q.y - l[1]) > 0.12) { S.cum.push(S.cum[S.cum.length - 1] + Math.hypot(q.x - l[0], q.y - l[1])); S.tr.push([q.x, q.y]); } S.yaw += wrap(q.h - S.yaw) * dt;
      if (d < 0.6 || S.autoT > 9) { S.auto = null; S.autoT = 0; S.lock = false; this.node(S.i + 1); if (S.i < S.nodes) note(tr('Sí, és per aquí. Però el rastre es torna a creuar amb d\'altres.')); }
    },
    found() {
      const D = S.def, e = this.endAt(); S.yaw += 0.5; S.held = 30;                                     // the view a little aside, so the men do not hide who is found
      if (D.trap) { S.trap = prop('trap', e[0] + 0.25, e[1], { h: 0.4 }); }
      point(e[0], e[1], () => tr(D.found || 'Acostar-s\'hi'), D.trap ? 'build' : 'talk', () => {
        if (!D.trap) return end(true, tr(D.win || 'Ja l\'heu trobat.')); let n = 0; S.lock = true; S.nail = [0, 4]; note(tr('Dos homes per banda: premeu les molles alhora!'), 4000);
        beat({ span: 1.3, w: 0.18, lo: 0.5, word: 'Premeu!', on: ok => { n = Math.max(0, n + (ok ? 1 : -1)); S.nail[0] = n; if (n >= 4) { S.beat = null; end(true, tr(D.win || 'El parany s\'ha obert.')); } } });
      }, { r: 2.4, z: 1.9 });
      note(tr(D.near || 'Allà! Hi ha algú.'), 6000);
    },
    hud: S => tr('El rastre que busqueu: {N}.').replace('{N}', tr(S.def.who2 || PRINTS[S.def.quarry].n)) + (S.i >= S.nodes ? '' : ' ' + tr('Errors: {A} de 3').replace('{A}', S.err)) + pips(S.nodes, Math.max(0, S.i)) + (S.nail ? pips(4, S.nail[0]) : '')
  };

  // ---------- stalk: against the wind ----------
  const BEAST = { deer: ['red', 1, 'el cérvol'], roe: ['roe', 1, 'el cabirol'], boar: ['boar', 1.1, 'el senglar'], wolf: ['fox', 1.8, 'el llop'], fox: ['fox', 1, 'la guineu'] };
  G.stalk = {
    size: [44, 24], intro: 'Aneu-hi de cara al vent i de mata en mata. Quan alci el cap, quiets!', start: () => [-6, 0], off: unbeast,
    init(S) {
      claim(S.site, 42, 22); S.B = BEAST[S.def.beast || 'deer']; S.al = 0; S.esc = 0; S.wind = S.site.h + Math.PI + (rnd() - 0.5) * 1.6; S.slow = 1.5; S.spots = [[26, -5], [34, 6], [30, 0], [22, 7]]; S.men.forEach((q, i) => { const p = at(-7, (i - S.men.length / 2) * 1.2); q.goal = { x: p[0], y: p[1], h: S.site.h }; });
      for (const [f, v] of [[2, -3], [6, 4], [9, -6], [12, 1], [15, 7], [17, -4], [20, 2], [24, -8], [26, 5], [29, -3]]) { const [x, y] = L2(f, v); prop('shrub', x, y, { h: f, dy: -0.18, sc: 0.9 + (f % 3) * 0.1 }); (S.bush || (S.bush = [])).push([x, y]); }
      const [x, y] = at(...S.spots[0]); S.b = beast(S.B[0], x, y, rnd() * TAU, { sc: S.B[1], tint: S.def.beast === 'wolf' ? '#8f8a86' : '#ffffff' }); S.up = 0; S.upT = 5; S.shots = 1;
    },
    dist: () => Math.hypot(S.b.x - S.lead.x, S.b.y - S.lead.y),
    windTo() { const a = Math.atan2(S.b.y - S.lead.y, S.b.x - S.lead.x); return Math.cos(wrap(S.wind - a)); },                 // 1: the wind carries our scent to the beast
    key(S, k) {
      if (k === ' ' && !S.beat && !S.flee) {
        const d = this.dist(); if (d > 15) { note(tr('Massa lluny: {N} passes. A més de vint no l\'encertareu.').replace('{N}', Math.round(d / PACE)), 3000); return true; }
        S.lock = true; S.lead.pose = 'joue'; S.lead.h = Math.atan2(S.b.y - S.lead.y, S.b.x - S.lead.x); const lv = window.CAMP3D ? CAMP3D.lvl('tir') : 1;
        beat({ span: 1.1, w: clamp(0.36 - d * 0.017 + lv * 0.02, 0.1, 0.36), lo: 0.4, word: 'Foc!', out: tr('Abaixar l\'arma'), on: ok => this.shoot(ok) }); return true;
      }
      if (S.beat && k === 'e') { S.beat = null; S.lock = false; S.lead.pose = 'volonte'; return true; }
    },
    shoot(ok) {
      const q = S.lead; S.beat = null; FX.push({ k: 'shot', x: q.x + Math.cos(q.h) * 1.2, y: q.y + Math.sin(q.h) * 1.2, a: q.h, t: 0 }); window.SFX && SFX.shot && SFX.shot(0);
      if (ok) { S.b.st = 'dead'; S.won = 1.8; } else { S.lock = false; q.pose = 'volonte'; this.bolt(tr('Fallat!')); }
    },
    bolt(why) {
      if (S.flee) return; S.esc++; S.flee = 3.2; S.al = 0; S.fh = Math.atan2(S.b.y - S.lead.y, S.b.x - S.lead.x); if (S.beat) { S.beat = null; S.lock = false; S.lead.pose = 'volonte'; }
      if (S.esc >= 3) return end(false, tr('Se us ha escapat massa vegades. Avui ja no tornarà.')); note(why + ' ' + tr('Ha fugit cap endavant. Torneu-hi, que no és lluny.'), 6000);
    },
    tick(S, dt) {
      const b = S.b, q = S.lead; b.mv = 0;
      if (S.won) { S.won -= dt; if (S.won <= 0) { S.won = 0; end(true, tr(S.def.win || 'Un sol tret, i a terra. Avui hi haurà carn a l\'olla.')); } return; }
      if (S.flee > 0) { S.flee -= dt; const sp = 7; const p = S.spots[S.esc % 4], g = L2(p[0], p[1]), h = Math.atan2(g[1] - b.y, g[0] - b.x), d = Math.hypot(g[0] - b.x, g[1] - b.y); if (d > 0.6) { b.h += clamp(wrap(h - b.h), -dt * 8, dt * 8); b.x += Math.cos(b.h) * sp * dt; b.y += Math.sin(b.h) * sp * dt; b.x0 = b.x; b.y0 = b.y; b.mv = 2; b.ph = (b.ph + dt * 2.2) % 1; } if (S.flee <= 0) { S.flee = 0; S.upT = 4; S.up = 0; } return; }
      S.upT -= dt; if (S.upT <= 0) { S.up = S.up ? 0 : 1; S.upT = S.up ? 2.2 + rnd() * 1.4 : 4 + rnd() * 4; } b.gr = S.up ? 0 : 3; b.look = S.up;
      const d = this.dist(), w = this.windTo(), hid = S.bush.some(p => Math.hypot(p[0] - q.x, p[1] - q.y) < 1.5), v = q.v || 0; S.hid = hid;
      let k = 0; if (d < 30) { k = v > 2.4 ? 0.55 : v > 0.2 ? (S.up ? 0.6 : 0.085) : S.up && !hid ? 0.05 : -0.16; if (k > 0) k *= clamp(1.75 - d / 22, 0.35, 1.7) * (hid ? 0.45 : 1); if (w > 0.35 && d < 24) k += 0.13 * w; if (S.beat) k = Math.max(k, 0.09); }
      else k = -0.2; S.al = clamp(S.al + k * dt, 0, 1); if (S.al >= 1) this.bolt(w > 0.35 ? tr('Us ha flairat!') : tr('Us ha vist!'));
    },
    hud(S) { const w = this.windTo(), d = this.dist(); return tr('La peça: {N}. Acosteu-vos-hi i dispareu.').replace('{N}', tr(S.B[2])) + ' ' + tr('{N} passes').replace('{N}', Math.round(d / PACE)) + '<br><span style="font-weight:500">' + tr('Vent') + ': ' + (w > 0.35 ? '<b style="color:var(--gredt)">' + tr('li porta la vostra olor') + '</b>' : w < -0.35 ? tr('de cara, bo') : tr('de costat')) + ' · ' + (S.up ? '<b style="color:var(--gredt)">' + tr('Ha alçat el cap: quiets!') + '</b>' : tr('Pastura')) + (S.hid ? ' · ' + tr('amagats') : '') + '</span>' + bar(S.al, S.al > 0.6); },
    extra(S) { return S.beat ? '' : btn(' ', tr('Apuntar') + ' (' + tr('Espai') + ')', S.b && this.dist() < 15); }
  };

  // ---------- sneak: past the sentries ----------
  G.sneak = {
    size: [38, 20], intro: 'No us han de veure. De mata en mata, i quan el sentinella us doni l\'esquena.', start: () => [-6, 0],
    init(S) {
      const D = S.def; claim(S.site, 36, 18); S.see = 0; S.slow = 1.7; S.sen = []; S.bush = []; const uni = D.uni || 'au';
      for (const [f, v] of [[-1, 2], [3, -4], [5, 3], [9, -1], [11, 6], [13, -6], [16, 2], [18.5, -3], [22, 5], [23, -1], [26, -6], [27.5, 2.5]]) { const [x, y] = L2(f, v); prop('shrub', x, y, { h: f * 2, dy: -0.18, sc: 1 + (f % 2) * 0.08 }); S.bush.push([x, y]); }
      const P = [[[7, -6], [7, 6]], [[14.5, 6], [14.5, -5]], [[21, -7], [21, 6]]].slice(0, D.sentries || 3);
      for (const [a, b] of P) { const A = at(...a), B = at(...b), q = fig(uni, A[0], A[1], 0, { pose: 'portez' }); S.sen.push({ q, A, B, to: B, w: 0 }); }
      const still = at(27, -2.5), q = fig(uni, still[0], still[1], S.site.h, { pose: 'repose' }); S.sen.push({ q, turn: 1, w: 3, h0: S.site.h + Math.PI });
      if (D.goal === 'count') {
        const r = rnd, n = S.n = 4 + Math.floor(r() * 5), t = S.nt = 2 + Math.floor(r() * 3); for (let i = 0; i < t; i++) { const [x, y] = L2(35.5 + (i % 2) * 2.2, -6 + i * 4); prop('tent', x, y, { h: S.site.h + 0.2 * i }); } for (let i = 0; i < n; i++) { const [x, y] = L2(32.6 + (i % 2) * 1.5, -5.6 + i * 1.5); prop('horse', x, y, { h: S.site.h + 1.4 + (i % 3) * 0.25 }); }
        for (let i = 0; i < 4; i++) { const [x, y] = L2(34.6, -4 + i * 3.1); fig(uni, x, y, S.site.h + Math.PI + i, { pose: i % 2 ? 'repose' : null }); }
      } else if (D.house !== false) { const [x, y] = L2(33, 0); prop('tent', x, y, { h: S.site.h + Math.PI }); }
      const g = at(D.goal === 'count' ? 28.8 : 30.5, D.goal === 'count' ? 3 : 0, 0.5); point(g[0], g[1], () => tr(D.act || (D.goal === 'count' ? 'Mirar el campament' : 'Entrar')), D.goal === 'count' ? 'eye' : 'goal', () => this.there(), { r: 1.8, z: 1.8 });
      S.camD = [7.4, 5.2, 3.6];
    },
    there() {
      if (S.def.goal !== 'count') return end(true, tr(S.def.win || 'Hi heu arribat, i ningú no ha donat la veu d\'alarma.'));
      S.look = (() => { const e = S.lead, c = L2(34, 0); return { px: e.x - Math.cos(S.site.h) * 1.5, pz: e.y - Math.sin(S.site.h) * 1.5, ph: 3.1, ax: c[0], az: c[1], ah: 0.8, fov: 60 }; })();
      const w = clamp(S.n + (rnd() < 0.5 ? 1 : -1), 3, 9), w2 = S.n + (w > S.n ? 2 : -2) , O = [[S.n, S.nt], [w, S.nt], [S.n, S.nt + 1], [Math.max(2, w2), S.nt + 1]]; const sh = shuffle(O); S.calm = true;
      ask(tr('Què hi compteu?'), sh.map(o => tr('{A} cavalls i {B} tendes').replace('{A}', o[0]).replace('{B}', o[1])), i => { S.look = null; if (sh[i] === O[0]) end(true, tr('Heu tornat amb el número just, i sense que us veiessin.'), { n: S.n }); else end(false, tr('No quadra: n\'hi havia {A} i {B}. Un informe equivocat és pitjor que cap informe.').replace('{A}', S.n).replace('{B}', S.nt)); });
    },
    tick(S, dt) {
      if (S.over) return; const q = S.lead, hid = S.hid = S.bush.some(p => Math.hypot(p[0] - q.x, p[1] - q.y) < 1.3) && !(q.v > 2.4); let seen = 0;
      const All = [q, ...S.men];
      for (const s of S.sen) {
        const g = s.q; if (s.turn) { s.w -= dt; if (s.w <= 0) { s.w = 3.4; s.s = ((s.s || 0) + 1) % 4; } turn(g, s.h0 + [0, 0.9, 0, -0.9][s.s || 0], dt * 0.3); }
        else if (s.w > 0) { s.w -= dt; g.v = 0; if (s.w < 1.2) turn(g, Math.atan2(s.to[1] - g.y, s.to[0] - g.x), dt * 0.4); }
        else if (walk(g, s.to[0], s.to[1], 1.15, dt, true) < 0.2) { s.to = s.to === s.B ? s.A : s.B; s.w = 2.8; }
        for (const m of All) { const d = Math.hypot(m.x - g.x, m.y - g.y), a = Math.abs(wrap(Math.atan2(m.y - g.y, m.x - g.x) - g.h)), R = hid && m === q ? 2 : 8.5; if (m !== q && hid) continue; if ((d < R && a < 0.52) || d < 1.3) seen = Math.max(seen, 1.7 - d / 8.5); if (m === q && q.v > 2.4 && d < 6) seen = Math.max(seen, 0.6); }
      }
      S.sg = (S.sg || 0) - dt; if (S.sg <= 0) { S.sg = 0.09; this.cones(); }
      if (S.calm) return; S.see = clamp(S.see + (seen > 0 ? seen * 0.85 : -0.45) * dt, 0, 1); if (S.see >= 1) { for (const s of S.sen) s.q.pose = 'joue'; window.SFX && SFX.cry && SFX.cry(); end(false, tr(S.def.lose || '«Halt! Wer da?» Us han vist i heu hagut de fugir corrents.')); }
    },
    cones() {
      const { T3 } = K(); if (!SIGHT) SIGHT = new T3.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.32, depthWrite: false, side: T3.DoubleSide }); if (S.cn) for (const m of S.cn) { S.props.splice(S.props.indexOf(m), 1); drop([m]); }
      S.cn = S.sen.map(({ q }) => { const O = [[q.x, q.y]]; for (let i = 0; i <= 8; i++) { const a = q.h - 0.52 + i * 0.13; O.push([q.x + Math.cos(a) * 8.5, q.y + Math.sin(a) * 8.5]); } const m = drape(O, S.see > 0.02 ? '#d8452c' : '#e8c15a', 0.09, { rings: 4, mat: SIGHT }); m.castShadow = m.receiveShadow = false; return m; });
    },
    hud: S => tr(S.def.obj || (S.def.goal === 'count' ? 'Arribeu fins on es vegi el campament i compteu-hi cavalls i tendes.' : 'Passeu entre els sentinelles.')) + (S.hid ? ' <span style="font-weight:500">' + tr('Esteu amagats.') + '</span>' : '') + bar(S.see, true)
  };

  // ---------- search: clues, outdoors or in a room ----------
  // a room: [w, d], the things in it [what, x, y, heading, the ground it takes w, d]; clue places are named by their place in the list
  const ROOMS = {
    inn: { s: [8.6, 6], f: [['hearth', 0, -2.65, 0, 2, 0.6], ['table', -2.4, -0.6, 0, 1.8, 0.8], ['bench', -2.4, 0.25, 0, 0, 0], ['table', 2.2, -0.9, 0, 1.8, 0.8], ['bench', 2.2, -1.65, 0, 0, 0], ['barrel', -3.8, -2.4, 0, 0.6, 0.6], ['barrel', -3.2, -2.55, 0, 0.6, 0.6], ['shelf', 3.1, -2.75, 0, 1.5, 0.4], ['chest', 3.7, 0.9, Math.PI / 2, 0.5, 1]] },
    mill: { s: [8, 6], f: [['millstone', -1.8, -1.2, 0, 1.8, 1.8], ['scales', 1.4, -2.2, 0, 0.8, 0.5], ['sack', 3.1, -2.4, 0, 0.6, 0.6], ['sack', 2.5, -2.55, 1, 0.6, 0.6], ['sack', 3.4, -1.8, 2, 0.6, 0.6], ['sack', -3.5, -2.4, 0, 0.6, 0.6], ['chest', 3.4, 0.8, Math.PI / 2, 0.5, 1], ['desk', -3.1, 1.3, 0, 1.3, 0.7], ['crate', 0.6, -2.55, 0, 0.7, 0.5]] },
    print: { s: [8, 6], f: [['press', -2.2, -1.9, 0, 1, 1.9], ['press', 0, -1.9, 0, 1, 1.9], ['shelf', 2.8, -2.75, 0, 1.5, 0.4], ['desk', 2.7, -0.3, 0, 1.4, 0.7], ['chest', -3.5, 1.2, -Math.PI / 2, 0.5, 1], ['crate', 3.4, 1.7, 0.3, 0.7, 0.5], ['table', -1.2, 1.2, 0, 1.7, 0.8]] },
    ward: { s: [9, 6], f: [['bed', -3.2, -1.9, Math.PI / 2, 1, 2], ['bed', -1.4, -1.9, Math.PI / 2, 1, 2], ['bed', 0.4, -1.9, Math.PI / 2, 1, 2], ['bed', 2.2, -1.9, Math.PI / 2, 1, 2], ['shelf', 3.7, -2.75, 0, 1.5, 0.4], ['table', 3.2, 0.6, 0, 1.7, 0.8], ['chest', -3.9, 1.3, -Math.PI / 2, 0.5, 1]] },
    farm: { s: [7.6, 5.6], f: [['hearth', -1.6, -2.45, 0, 2, 0.6], ['table', 0.6, -0.2, 0, 1.8, 0.8], ['bench', 0.6, 0.6, 0, 0, 0], ['chair', -0.7, -0.2, Math.PI, 0.4, 0.4], ['bed', 2.8, -2, 0, 2, 0.9], ['chest', 3.2, 0.5, Math.PI / 2, 0.5, 1], ['shelf', -3.55, -0.4, -Math.PI / 2, 0.4, 1.5], ['sack', 0.8, -2.4, 0, 0.6, 0.6]] },
    priest: { s: [7.6, 5.6], f: [['desk', -2, -1.6, 0, 1.4, 0.7], ['chair', -2, -2.3, Math.PI / 2, 0, 0], ['shelf', 0.3, -2.55, 0, 1.5, 0.4], ['hearth', 2.4, -2.45, 0, 2, 0.6], ['table', 1.9, 0.3, 0, 1.8, 0.8], ['chair', 0.7, 0.3, 0, 0.4, 0.4], ['chest', -3.3, 0.8, -Math.PI / 2, 0.5, 1]] }
  };
  function roomMake(k) {
    const R = ROOMS[k], [w, d] = R.s, cx = S.ctx.at[0], cy = S.ctx.at[1], h = K().hgt(cx, cy) + 60, r = S.room = { x0: cx - w / 2, x1: cx + w / 2, y0: cy - d / 2, y1: cy + d / 2, h, box: [], door: [cx + w / 2 - 1.1, cy + d / 2 - 0.6], c: [cx, cy] };
    K().room({ x0: cx - w / 2 - 0.3, x1: cx + w / 2 + 0.3, y0: cy - d / 2 - 0.3, y1: cy + d / 2 + 0.3, h }); const P = [], b = MK.box, WAL = '#d9cfb8', H = 2.7, wall = (ln, x, z, ry, win) => { const S_ = (a, wd, y, ht, c = WAL, t = 0.16) => { const u = Math.cos(ry), v = -Math.sin(ry); P.push(b(wd, ht, t, c, x + u * a, y, z + v * a, 0, ry)); };
      const O = win || []; let a = -ln / 2; for (const o of O) { S_((a + o - 0.45) / 2, o - 0.45 - a, H / 2, H); S_(o, 0.9, 0.5, 1); S_(o, 0.9, 2.4, 0.6); S_(o, 0.86, 1.55, 1.06, '#bcd3da', 0.03); S_(o, 0.05, 1.55, 1.06, WOOD2, 0.09); S_(o, 0.9, 1.55, 0.05, WOOD2, 0.09); S_(o, 1.06, 0.99, 0.07, WOOD, 0.24); S_(o, 1.06, 2.12, 0.09, WOOD2, 0.2); a = o + 0.45; } S_((a + ln / 2) / 2, ln / 2 - a, H / 2, H);
      S_(0, ln, 0.35, 0.7, '#9c8a69', 0.18); S_(0, ln, 0.72, 0.05, WOOD2, 0.2); S_(0, ln, 0.06, 0.12, WOOD2, 0.21); S_(0, ln, H - 0.06, 0.14, WOOD2, 0.2); for (let i = 0; i <= Math.round(ln / 2.1); i++) S_(-ln / 2 + i * ln / Math.round(ln / 2.1), 0.13, H / 2, H, WOOD2, 0.2); };
    P.push(b(80, 0.1, 80, '#171412', 0, -0.35, 0), b(w + 0.4, 0.3, d + 0.4, WOOD2, 0, -0.16, 0)); for (let i = 0, n = Math.round(d / 0.28); i < n; i++) { const z = -d / 2 + (i + 0.5) * d / n, c = [WOOD, '#86643f', '#765536', '#8b6a45'][(i * 7) % 4], s = ((i * 37) % 10) / 10 * w * 0.5 - w * 0.25; P.push(b(w / 2 + s - 0.01, 0.04, d / n - 0.012, c, -w / 2 + (w / 2 + s) / 2, 0, z), b(w / 2 - s - 0.01, 0.04, d / n - 0.012, c, w / 2 - (w / 2 - s) / 2, 0, z)); }
    wall(w, 0, -d / 2 - 0.08, 0, k === 'inn' || k === 'farm' ? [-w / 2 + 2.6 > -1.3 ? 1.5 : -2.4] : [-w / 2 + 1.7]); wall(d, -w / 2 - 0.08, 0, Math.PI / 2, [0.8]); wall(d, w / 2 + 0.08, 0, Math.PI / 2, [0]);
    for (const z of [-d / 3, 0, d / 3]) void z; P.push(b(0.95, 0.05, 0.55, '#7a4a35', w / 2 - 1.1, 0.03, d / 2 - 0.35)); const m = K().merge(P), q = prop(m, cx, cy, { cast: true }); q._own = true;
    for (const [n, x, y, a, bw, bd] of R.f) { prop(n, cx + x, cy + y, { h: a }); if (bw) r.box.push([cx + x - bw / 2, cy + y - bd / 2, cx + x + bw / 2, cy + y + bd / 2]); }
    return r;
  }
  G.search = {
    size: [26, 18], intro: 'Mireu-ho tot abans de decidir res.', start: () => [-3, 0],
    init(S) {
      const D = S.def; S.see = []; S.bad = 0; let put_;
      if (D.room) { const r = roomMake(D.room); put_ = (x, y) => [r.c[0] + x, r.c[1] + y]; } else { claim(S.site, 24, 16); put_ = (f, v) => at(f, v, 0.5); }
      S.need = D.need || (D.clues || []).length; S.got = 0;
      if (D.pick) {                                                          // gather the good ones, told apart from the bad by looking
        const L = shuffle([...Array(D.pick.n + 1).fill(0), ...Array(D.pick.badn || 5).fill(1)]), spots = shuffle([[2, -5], [4, 3], [6, -1], [8, 6], [9, -6], [11, 1], [13, -3], [14, 5], [17, -5], [18, 1], [20, 4], [21, -3], [6, 6.5], [16, 7]]); S.need = D.pick.n;
        for (const [f, v] of [[5, -4], [10, 4], [15, 0], [19, -6]]) { const [x, y] = L2(f, v); prop(D.pick.tree || 'log', x, y, { h: f, sc: 1 }); S.block.push({ x, y, r: 0.45 }); }
        L.forEach((bad, i) => { const [x, y] = put_(...spots[i]), K_ = bad ? D.pick.bad[i % D.pick.bad.length] : D.pick.good[i % D.pick.good.length], m = prop(K_[0], x, y, { h: i, sc: 1.5 }); const p = point(x, y, () => tr('Mirar-ho de prop'), 'search', () => { ask(tr(K_[1]), [tr('Collir-ho'), tr('Deixar-ho')], a => { if (a) return; p.off = true; m.visible = false; if (!bad) { S.got++; if (S.got >= S.need) end(true, tr(D.win || 'El cistell és ple, i tot és bo.')); } else { S.bad++; if (S.bad >= 2) end(false, tr(D.lose || 'Heu barrejat els bons amb els dolents: s\'ha de llençar tot el cistell.')); else note(tr(D.pick.no || 'Alto, aquest no! Per sort l\'heu vist a temps. Un altre com aquest i ho haureu de llençar tot.'), 6000); } }); S.q.free = true; }, { r: 1.5, z: 0.7, vis: () => !p.off, see: 9 }); });
        return;
      }
      (D.clues || []).forEach((c, i) => { const [x, y] = put_(c.f, c.v); if (c.k) prop(c.k, x, y, { h: c.h || i, dy: c.dy || 0, sc: c.sc }); const p = point(x, y, () => tr(c.l || 'Mirar-ho'), 'search', () => { if (!p.seen) { p.seen = true; if (!c.no) S.got++; p.ico = 'eye'; } note(tr(c.t), 14000); if (c.end) return end(true, tr(D.win || c.t)); if (S.got >= S.need && !S.done && D.ask) { S.done = true; } }, { r: D.room ? 1.5 : 1.9, z: c.z || 1.2, see: D.room ? 40 : c.far ? 40 : 11 }); });
      (D.people || []).forEach((c, i) => { const [x, y] = put_(c.f, c.v), q = fig(c.uni || 'cvl', x, y, c.h ?? Math.PI / 2, { pose: c.pose || null, civ: c.n || '', ex: c.sc ? { sc: c.sc } : null }); S.block.push({ x, y, r: 0.35 }); point(x, y, () => D.give ? tr('Donar-l\'hi') : tr('Parlar-hi'), 'talk', () => { q.h = Math.atan2(S.lead.y - y, S.lead.x - x); if (D.give) { ask('<span>«' + tr(c.t) + '»</span>', [tr(D.give), tr('Preguntar a un altre')], a => { if (a) return; if (c.ok) end(true, tr(D.win)); else end(false, tr(D.lose || 'No era qui havia de ser. Ara caldrà recuperar-ho.')); }); S.q.free = true; } else { if (!c.seen) { c.seen = true; if (!c.no) S.got++; } note('«' + tr(c.t) + '»', 14000); } }, { r: 1.7, z: 2.1, tag: c.n ? tr(c.n) : '' }); });
      for (const p of (D.people || [])) p.seen = false; S.need = Math.min(S.need + (D.give ? 0 : (D.people || []).filter(c => !c.no).length), 99);
    },
    key(S, k) { if (k === 'q' && S.def.ask && S.got >= S.need && !S.q) { this.ask(); return true; } },
    extra: S => S.def.ask && S.got >= S.need ? btn('q', kb('Q') + ' ' + tr('Treure\'n l\'aigua clara'), !S.near) : '',
    ask() { const A = S.def.ask, I = shuffle(A.ops.map((_, i) => i)); ask(tr(A.q), I.map(i => tr(A.ops[i])), j => { const i = I[j]; if (i === (A.ok || 0)) end(true, tr(S.def.win || 'Tot lliga.'), { i }); else { S.bad++; if (S.bad >= 2) end(false, tr(A.bad2 || 'Dues acusacions falses ja són massa. Caldrà tornar-hi un altre dia amb el cap fred.')); else note(tr(A.bad || 'Això no lliga amb el que heu vist. Torneu-ho a mirar.'), 7000); } }); S.q.free = true; },
    hud: S => tr(S.def.obj || 'Busqueu indicis.') + (S.def.give ? '' : pips(S.need, Math.min(S.got, S.need)))
  };

  // ---------- fight: the skirmish ----------
  G.fight = {
    size: [38, 22], intro: 'Darrere d\'una roca o d\'un tronc us tocaran menys. Per carregar, quiets. I quan ells tinguin l\'arma buida, a la baioneta!', start: () => [-5, 0],
    init(S) {
      const D = S.def; claim(S.site, 36, 20); S.cov = []; S.foe = []; S.camD = [7.6, 4.3, 5]; S.still = 0; S.balls = [];
      for (const [k, f, v] of [['rock', 1, -4], ['log', 3, 3], ['rock', 8, 1], ['log', 11, -6], ['rock', 13, 6], ['log', 17, -1], ['rock', 21, -6], ['rock', 22, 3], ['log', 26, -2], ['rock', 28, 6], ['log', 29, -7]]) { const [x, y] = L2(f, v); prop(k, x, y, { h: S.site.h + Math.PI / 2, sc: k === 'log' ? 1.5 : 0.9 }); S.cov.push({ x, y, f, v }); if (k === 'rock') S.block.push({ x, y, r: 0.95 }); }
      const n = D.foes || 7, C = S.cov.filter(c => c.f > 20); for (let i = 0; i < n; i++) { const c = C[i % C.length], [x, y] = L2(c.f + 1.5, c.v + ((i / C.length | 0) - 0.5) * 1.3), q = fig(D.uni || 'cvb', x, y, S.site.h + Math.PI, { pose: 'portez', foe: 1, r: 3 + rnd() * 6, c }); S.foe.push(q); }
      S.n0 = S.men.length + 1; S.crew = [S.lead, ...S.men]; const L = window.CAMP3D ? { c: CAMP3D.lvl('car'), t: CAMP3D.lvl('tir'), b: CAMP3D.lvl('esc') } : { c: 1, t: 1, b: 1 }; S.lv = L; S.load_ = (typeof TUNE !== 'undefined' && TUNE.mosquet ? TUNE.mosquet.carrega : 18) * (1 - 0.06 * (L.c - 1)) * 0.62; for (const q of S.crew) q.r = 0;
      S.lead.pose = 'portez';
    },
    up: () => S.foe.filter(q => !(q.dead >= 0) && !q.out), own: () => S.crew.filter(q => !(q.dead >= 0)),
    covered(q, from) { for (const c of S.cov) { const d = Math.hypot(c.x - q.x, c.y - q.y); if (d < 1.9) { const a = Math.atan2(c.y - q.y, c.x - q.x), b = Math.atan2(from.y - q.y, from.x - q.x); if (Math.abs(wrap(a - b)) < 0.95) return true; } } return false; },
    key(S, k) { if (k === ' ') { this.volley(); return true; } if (k === 'f') { this.charge(); return true; } },
    volley() {
      if (S.ch || S.over) return; const E = this.up(), M = this.own().filter(q => q.r <= 0); if (!M.length) return note(tr('Les armes són buides! Quiets, i a carregar.'), 2200); if (S.still < 0.5) return note(tr('Primer atureu-vos i formeu.'), 2000);
      S.shotT = 0; M.forEach((q, i) => { q.pose = 'joue'; q.aim = 0.65 + rnd() * 0.12; });
    },
    fire(q, T, own) {
      const t = T.length && T.reduce((b, e) => { const d = Math.hypot(e.x - q.x, e.y - q.y) + rnd() * 5; return !b || d < b.d ? { e, d } : b; }, null); if (!t) return; const e = t.e, d = Math.hypot(e.x - q.x, e.y - q.y), h = Math.atan2(e.y - q.y, e.x - q.x);
      FX.push({ k: 'shot', x: q.x + Math.cos(h) * 1.2, y: q.y + Math.sin(h) * 1.2, a: h, t: 0 }); window.SFX && SFX.shot && SFX.shot(0);
      let p = clamp(0.62 - d * 0.016, 0.1, 0.55) * (this.covered(e, q) ? 0.38 : 1); p *= own ? 1.15 + 0.09 * (S.lv.t - 1) : 0.36; if (rnd() < p) this.hit(e);
    },
    hit(e) { e.dead = 0; e.goal = null; e.down = true; e.v = 0; window.SFX && SFX.hit && SFX.hit(); if (!e.foe && e !== S.lead && e.name) note(tr('{N} ha caigut ferit!').replace('{N}', e.name), 3000); if (e === S.lead) { const m = S.men.find(q => !(q.dead >= 0)); if (m) { const { x, y, h } = m; S.men.splice(S.men.indexOf(m), 1); S.men.push(e); m.goal = null; S.lead = m; S.tr = []; S.cum = []; for (let i = 0; i < 20; i++) { S.tr.push([x - Math.cos(h) * (20 - i) * 0.3, y - Math.sin(h) * (20 - i) * 0.3]); S.cum.push(i * 0.3); } } } },
    charge() {
      const E = this.up(); if (S.ch || !E.length) return; const c = E.reduce((s, q) => [s[0] + q.x / E.length, s[1] + q.y / E.length], [0, 0]), d = Math.hypot(c[0] - S.lead.x, c[1] - S.lead.y); if (d > 17) return note(tr('Massa lluny per carregar: arribaríeu sense alè.'), 2500);
      S.ch = 12; S.lock = true; for (const q of this.own()) q.pose = 'croise'; window.SFX && SFX.cry && SFX.cry();
    },
    tick(S, dt) {
      for (const q of [...S.crew, ...S.foe]) if (q.dead >= 0) q.dead += dt; if (S.over) return;
      const E = this.up(), M = this.own(), moving = (S.lead.v || 0) > 0.2; S.still = moving ? 0 : S.still + dt; if (!E.length) return this.won();
      const c = E.reduce((s, q) => [s[0] + q.x / E.length, s[1] + q.y / E.length], [0, 0]), face = Math.atan2(c[1] - S.lead.y, c[0] - S.lead.x);
      if (S.ch) {
        S.ch -= dt; for (const q of M) { const t = E.reduce((b, e) => { const d = Math.hypot(e.x - q.x, e.y - q.y) + (e.by && e.by !== q ? 3 : 0); return !b || d < b.d ? { e, d } : b; }, null); if (!t || t.e.out) continue; t.e.by = q; if (q !== S.lead) q.goal = null; const d = Math.hypot(t.e.x - q.x, t.e.y - q.y); if (d > 1.25) { const g = { x: t.e.x - Math.cos(q.h) * 0.9, y: t.e.y - Math.sin(q.h) * 0.9, sp: 3.6 }; if (q === S.lead) walk(q, g.x, g.y, 3.6, dt, true); else q.goal = g; } else if (rnd() < dt * 2.2) { if (t.e.r > 1 || rnd() < 0.55 + S.lv.b * 0.06) { if (rnd() < 0.45) this.hit(t.e); else { t.e.out = true; } } else this.hit(q); } }
        if (S.ch <= 0 || !this.up().length) { S.ch = 0; S.lock = false; for (const q of M) { q.pose = 'portez'; q.goal = null; } }
      } else {
        const O = M.filter(q => q !== S.lead), form = S.still > 0.35; O.forEach((q, i) => { if (!form) { q.goal = null; return; } const s = (i % 2 ? 1 : -1) * (1 + (i >> 1)) * 0.95, x = S.lead.x - Math.sin(face) * s, y = S.lead.y + Math.cos(face) * s; q.goal = open(x, y, 0.2) ? { x, y, h: face, sp: 2.9 } : { x: x - Math.cos(face) * 1.6, y: y - Math.sin(face) * 1.6, h: face, sp: 2.9 }; }); if (form) turn(S.lead, face, dt);
        for (const q of M) { if (q.aim > 0) { q.aim -= dt; if (q.aim <= 0) { this.fire(q, E, true); q.r = S.load_ * (0.85 + rnd() * 0.3); } continue; } if (q.r > 0) { const ok = (q.v || 0) < 0.2; q.pose = ok ? 'charge' : 'portez'; if (ok) q.r -= dt; q.ld = clamp(1 - q.r / S.load_, 0, 1); } else { q.pose = 'portez'; q.ld = 1; } }
      }
      for (const q of E) {
        const t = M.reduce((b, e) => { const d = Math.hypot(e.x - q.x, e.y - q.y); return !b || d < b.d ? { e, d } : b; }, null); if (!t) break; turn(q, Math.atan2(t.e.y - q.y, t.e.x - q.x), dt); q.v = 0;
        if (q.aim > 0) { q.aim -= dt; if (q.aim <= 0) { this.fire(q, M, false); q.r = 13 + rnd() * 7; } } else if (q.r > 0) { q.r -= dt; q.pose = 'charge'; q.ld = clamp(1 - q.r / 16, 0, 1); } else if (t.d < 27) { q.pose = 'joue'; q.aim = 0.9 + rnd() * 1.6; } else q.pose = 'portez';
      }
      for (const q of S.foe) if (q.out) { q.pose = null; walk(q, q.x + Math.cos(S.site.h) * 6, q.y + Math.sin(S.site.h) * 6, 3.4, dt, true); if (F2(q.x, q.y)[0] > 40) gone(q); }
      if (this.up().length <= Math.floor(S.foe.length * 0.3)) return this.won(); if (this.own().length <= S.n0 / 2) { this.toll(); end(false, tr(S.def.lose || 'Massa homes a terra. El caporal ha manat recular fins a la companyia.')); }
    },
    toll() { const w = W(), L = S.crew.filter(q => q.dead >= 0 && q.m), n = L.length; for (const q of L) { q.m.w = w.day + 2 + Math.floor(rnd() * 4); q.m.cd = 'ferit'; } S.hurt = n; return n; },
    won() { for (const q of S.foe) if (!(q.dead >= 0)) q.out = true; const n = this.toll(); end(true, tr(S.def.win || 'Han fugit bosc endins i han deixat el botí.') + ' ' + (n ? tr('Ferits: {N}.').replace('{N}', n) : tr('I cap ferit!')), { hurt: n }); },
    extra: S => btn(' ', tr('Foc!') + ' (' + tr('Espai') + ')', S.crew.some(q => !(q.dead >= 0) && q.r <= 0)) + btn('f', tr('A la baioneta!') + ' (F)'),
    hud(S) { const M = this.own(), E = this.up(), e = E.filter(q => q.r <= 0).length; return tr('Escamot: {A}').replace('{A}', M.length) + ' · ' + tr('Armes a punt: {N}').replace('{N}', M.filter(q => q.r <= 0).length) + ' · ' + tr('Ells: {A}, {B} amb l\'arma carregada').replace('{A}', E.length).replace('{B}', e) + (this.covered(S.lead, E[0] || S.lead) ? '<br><span style="font-weight:500">' + tr('Esteu a cobert.') + '</span>' : ''); }
  };

  window.STAGE = { play, on: () => !!S || busy, figs: () => S && S.figs, site, dress, undress, scenes: SCENES, key: press, get state() { return S; }, games: G, prints: PRINTS, rooms: ROOMS, _keys: keys, _tick: tick };
})();

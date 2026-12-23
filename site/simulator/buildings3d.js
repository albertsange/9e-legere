// buildings3d.js: the buildings of their own of the low-poly game (review of the 3D elements, 23 December 2026).
//
// The depot's church, governor's house and powder magazine, the chapel of Longwy-Bas, and the wayside chapel and the toll
// hut of the roads were plain boxes under a plain prism beside houses with laid stones, recessed windows and slates. Here
// each is a plan written by hand for the houses' own builder (houses3d.js: custom), with what makes it itself added on top:
// a bell-cote, buttresses, a flight of steps. Same names, origin, front (+x) and footprint as the old props, so the marks of
// the walk grids and the places of the data still hold. country.js and roads3d.js keep their boxes for a missing builder.
(() => {
  'use strict';
  const K = window.V3D_KIT, H = window.V3D_HOUSES; if (!K || !K.PROPS || !H || !H.custom) return;
  const win = (uc, vb, w, h, o) => Object.assign({ t: 'win', uc, vb, w, h }, o), arch = (uc, vb, w, h, o) => win(uc, vb, w, h, Object.assign({ arch: true }, o));
  // a bell-cote on a gable at +x: two stone piers, the bell between them on its beam, a little stone roof and an iron cross
  const cote = (x, y, w, h) => (A, r, P, T) => {
    const q = T.lin(P.quoin), d = 0.27, v = () => T.vary(q, r, 0.05), pw = w * 0.23, tall = (y0, y1, z0, z1) => { const n = Math.max(2, Math.round((y1 - y0) / 0.3)); for (let i = 0; i < n; i++) { const e = i % 2 ? 0.015 : 0; T.boxL(A, x - d - e, x + d + e, y0 + (y1 - y0) * i / n, y0 + (y1 - y0) * (i + 1) / n - 0.012, z0 - e, z1 + e, v()); } };
    tall(y - 0.75, y, -w / 2, w / 2); T.boxL(A, x - d - 0.06, x + d + 0.06, y, y + 0.09, -w / 2 - 0.06, w / 2 + 0.06, v());
    for (const s of [-1, 1]) tall(y + 0.09, y + h, s < 0 ? -w / 2 : w / 2 - pw, s < 0 ? -w / 2 + pw : w / 2);
    T.boxL(A, x - d - 0.05, x + d + 0.05, y + h, y + h + 0.13, -w / 2 - 0.05, w / 2 + 0.05, v());
    const yb = y + h + 0.13, rh = w * 0.5, e = w / 2 + 0.1, D = d + 0.1, sl = P.coverPal.map(T.lin), n = 3;
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, z0 = s * e * (1 - a), z1 = s * e * (1 - b), y0 = yb + rh * a + 0.035, y1 = yb + rh * b + 0.01;
      A.quad([x - D, y0, z0], [x + D, y0, z0], [x + D, y1, z1], [x - D, y1, z1], T.vary(sl[Math.floor(r() * sl.length)], r, 0.06), [0, 1, s]); A.quad([x - D, y0 - 0.04, z0], [x + D, y0 - 0.04, z0], [x + D, y0, z0], [x - D, y0, z0], T.mul(sl[0], 0.8), [0, 0, s]); }
    for (const s of [-1, 1]) A.tri([x + s * (D - 0.05), yb, -e + 0.06], [x + s * (D - 0.05), yb, e - 0.06], [x + s * (D - 0.05), yb + rh, 0], v(), [s, 0, 0]);
    const ir = T.lin('#33343a'), bz = T.lin('#8a6f3c'), yt = y + h - 0.06, R = (w / 2 - pw) * 0.72, B = [[0.45, 0], [0.62, -0.06], [0.68, -0.24], [1, -0.42]].map(([a, b]) => [a * R, yt - 0.06 + b * h * 0.95]);
    T.boxL(A, x - 0.05, x + 0.05, yt - 0.06, yt + 0.02, -w / 2 + pw, w / 2 - pw, T.lin(P.timber));
    for (let i = 0; i < 3; i++) for (let j = 0; j < 8; j++) { const a = j / 8 * 6.2832, b = (j + 1) / 8 * 6.2832, p = (k, t) => [x + Math.cos(t) * B[k][0], B[k][1], Math.sin(t) * B[k][0]]; A.quad(p(i + 1, a), p(i + 1, b), p(i, b), p(i, a), T.mul(bz, 0.9 + 0.15 * (j % 2)), [Math.cos((a + b) / 2), 0.2, Math.sin((a + b) / 2)]); }
    const yc = yb + rh; T.boxL(A, x - 0.025, x + 0.025, yc, yc + w * 0.72, -0.025, 0.025, ir); T.boxL(A, x - 0.022, x + 0.022, yc + w * 0.42, yc + w * 0.48, -w * 0.18, w * 0.18, ir);
  };
  const steps = (F, uc, w, n, d) => (A, r, P, T) => { for (let i = 0; i < n; i++) T.boxL(A, uc - w / 2 - i * d * 0.5, uc + w / 2 + i * d * 0.5, -0.4, 0.15 * (n - i), F, F + d * (i + 1), T.vary(T.lin(P.quoin), r, 0.05)); };

  const B = {
    // Longwy's governor's house: seven bays of limestone under a hipped roof with its dormers, the middle bay with the door
    govHouse() {
      const X = 7, Z = 4.5, n = 7, b = 2 * X / n, front = [], back = [];
      for (let i = 0; i < n; i++) { const u = -X + b * (i + 0.5), mid = i === 3; if (mid) front.push({ t: 'door', st: 'panel', uc: u, vb: 0.45, w: 1.25, h: 2.45, fan: true }); else front.push(win(u, 1.15, 0.95, 1.85)); front.push(win(u, 4.75, 0.95, 1.8)); back.push(win(u, 4.75, 0.9, 1.7)); if (i % 2) back.push(win(u, 1.2, 0.9, 1.7)); }
      const side = [win(-2, 1.15, 0.9, 1.8), win(2, 1.15, 0.9, 1.8), win(-2, 4.75, 0.9, 1.75), win(2, 4.75, 0.9, 1.75)];
      return [H.custom({ region: 'valley', seed: 914, X, Z, top: 7.7, rh: 4.1, wall: 'white', white: '#e9dfc6', cover: 'slate', shape: 'hip', ov: 0.45, dress: 'stone', bands: [4.05, 7.3], shutter: '#6d7f86', door: '#3f4e45', openings: [front, back, side, side],
        dormers: [-3.1, 0, 3.1].map(x => ({ x, w: 1.1 })), dormersBack: true, chimneys: [-2.6, 2.6].map(x => ({ x: x * 1.02, z: 0, w: 0.85, d: 1.3, h1: 13.1, mat: 'stone' })), extra: steps(Z, 0, 2.3, 3, 0.34) }).rotateY(Math.PI / 2)];
    },
    // the powder magazine: thick rubble, buttresses, narrow vents and a roof of stone slabs, one barred door
    magazine() {
      const X = 5, Z = 3.5;
      const butt = (A, r, P, T) => { for (const s of [1, -1]) for (const u of [-4.2, -1.75, 1.75, 4.2]) { const w = 0.95, d = 0.95, h = 2.75, z0 = s * Z, z1 = s * (Z + d), c = P.stone.s, O = { kind: 'rubble', pal: c, ch: [0.26, 0.42], len: [0.36, 0.7], gap: 0.03, gapv: 0.03, d: [0.02, 0.05], vary: 0.06, soft: true };
        T.boxL(A, u - w / 2, u + w / 2, -0.8, h, Math.min(z0, z1), Math.max(z0, z1), T.lin(P.stone.m));
        const fs = [[T.face(u, z1, s, 0, w), w], [T.face(u + w / 2, s * (Z + d / 2), 0, -1, d), d], [T.face(u - w / 2, s * (Z + d / 2), 0, 1, d), d]]; for (const [f, l] of fs) T.courses(A, f, r, Object.assign({ u0: -l / 2, u1: l / 2, v0: -0.2, v1: h }, O));
        const q = T.vary(T.lin(P.quoin), r, 0.05), a = u - w / 2 - 0.07, b = u + w / 2 + 0.07, zo = s * (Z + d + 0.09), zi = s * (Z - 0.02), yh = h + 0.85; A.quad([a, h + 0.05, zo], [b, h + 0.05, zo], [b, yh, zi], [a, yh, zi], q, [0, 1, s]); A.quad([a, h - 0.07, zo], [b, h - 0.07, zo], [b, h + 0.05, zo], [a, h + 0.05, zo], T.mul(q, 0.92), [0, 0, s]);
        for (const [x, n] of [[a, -1], [b, 1]]) A.quad([x, h - 0.07, zo], [x, h - 0.07, zi], [x, yh, zi], [x, h + 0.05, zo], T.mul(q, 0.9), [n, 0, 0]); } };
      const v = u => ({ t: 'vent', uc: u, vb: 2.6, w: 0.42, h: 0.6 });
      return [H.custom({ region: 'valley', seed: 377, X, Z, top: 4.1, rh: 3.2, ov: 0.3, cover: 'slate', coverPal: ['#a19a88', '#aca592', '#958f7f', '#b3ac99', '#9b9483'], coverBase: [0.36, 0.33, 0.27], door: '#4a3a2a', extra: butt,
        openings: [[{ t: 'door', st: 'plank', uc: 0, vb: 0, w: 1.35, h: 2.3 }, v(-3), v(3)], [v(-3), v(3), v(0)], [{ t: 'vent', uc: 0, vb: 4.6, w: 0.5, h: 0.7 }], [{ t: 'vent', uc: 0, vb: 4.6, w: 0.5, h: 0.7 }]] }).rotateY(Math.PI / 2)];
    },
    // the chapel of Longwy-Bas: rubble with dressed corners, round-headed windows, the bell in its cote over the door
    chapel() {
      const X = 4, Z = 2.5, side = [arch(-2.1, 1.7, 0.72, 1.9), arch(0.25, 1.7, 0.72, 1.9), arch(2.5, 1.7, 0.72, 1.9)];
      const cr = cote(X - 0.35, 5.0 + 3.1 - 0.05, 1.35, 1.15), st = (A, r, P, T) => { for (let i = 0; i < 2; i++) T.boxL(A, X, X + 0.36 * (i + 1), -0.4, 0.15 * (2 - i), -0.95 - i * 0.2, 0.95 + i * 0.2, T.vary(T.lin(P.quoin), r, 0.05)); };
      return [H.custom({ region: 'valley', seed: 252, X, Z, top: 5.0, rh: 3.1, ov: 0.3, ovg: 0.16, door: '#4b3426', frame: '#5d4a36', openings: [side, side, [{ t: 'door', arch: true, uc: 0, vb: 0.3, w: 1.2, h: 2.4, rec0: 0.2 }, { t: 'oculus', uc: 0, vb: 3.9, w: 0.8, h: 0.8 }], []], extra: (A, r, P, T) => { cr(A, r, P, T); st(A, r, P, T); } })];
    },
    // Saint-Dagobert, the church of the depot's place: the villages' church (nave, apse, belfry and spire) half as big again
    church() {
      const k = 1.5, P = H.plan({ x: 3107, y: 911, w: 18.7, h: 7.2, seed: 1683 }, 'church', 'valley', 18.7, 7.2);
      return [H.buildGeometry(Object.assign({}, P, { yard: null }), 0).scale(k, k, k).translate(-2.1, 0, 0)];
    },
    // the wayside chapel of the lanes and the toll-keeper's hut
    wayChapel() {
      const X = 1.8, Z = 1.5, ct = cote(X - 0.28, 2.7 + 1.65, 0.86, 0.72);
      return [H.custom({ region: 'ardennes', seed: 71, X, Z, top: 2.6, rh: 1.75, ov: 0.22, ovg: 0.12, door: '#4b3426', openings: [[arch(0, 1.0, 0.42, 0.95)], [arch(0, 1.0, 0.42, 0.95)], [{ t: 'door', arch: true, uc: 0, vb: 0.12, w: 0.92, h: 1.95 }], []],
        extra: (A, r, P, T) => { ct(A, r, P, T); T.boxL(A, X, X + 0.5, -0.4, 0.12, -0.75, 0.75, T.lin(P.quoin)); } })];
    },
    tollHut() {
      return [H.custom({ region: 'valley', seed: 98, X: 1.2, Z: 1.1, top: 2.3, rh: 1.2, ov: 0.28, ovg: 0.2, wall: 'rubble', cover: 'tile', door: '#4e5e4a', frame: '#5d4a36', openings: [[{ t: 'door', st: 'plank', uc: -0.42, vb: 0, w: 0.74, h: 1.85 }, win(0.52, 1.05, 0.46, 0.7)], [], [win(0, 1.0, 0.5, 0.7)], []],
        chimney: { x: -0.75, z: 0, w: 0.5, d: 0.55, h1: 4.05, mat: 'brick' } }).rotateY(Math.PI / 2)];
    }
  };
  const made = new Map(), old = {};
  for (const k of Object.keys(B)) { old[k] = K.PROPS[k]; K.PROPS[k] = () => { let g = made.get(k); if (!g) { try { g = B[k](); } catch (e) { console.warn('buildings3d: ' + k, e); g = old[k](); } made.set(k, g); } return g.map(x => x.clone()); }; }
  window.V3D_BUILDINGS = { names: Object.keys(B) };
})();

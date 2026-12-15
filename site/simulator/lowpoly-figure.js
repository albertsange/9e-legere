// lowpoly-figure.js: data-driven builder of low-poly soldiers for the web3d game (December 2026).
//
// A classic script that exposes window.LPF; it needs window.LPK (lowpoly-kit.js) and the global THREE.
// LPF.build(spec, lod) returns the figure's rigid pieces as flat-shaded, vertex-coloured BufferGeometries that follow
// the rig contract of web3d.js (putMan, armTo), so the game's walk cycle, the six musket positions and the fall keep
// working when the pieces replace bodyGeo / legGeo / shinGeo / armGeo / musketGeo:
//
//   frame: metres, +X forward (the way the man faces), +Y up, +Z to his right; feet on y = 0.
//   body   in the body frame (origin on the ground between the feet): torso, head, headgear, belts, pack, sidearm.
//   leg    the thigh, origin at the hip joint (the game puts it at (0, 0.86, +-0.115)), hanging along -Y; knee at -0.44.
//   shin   the shin and the foot, origin at the knee; the sole at -0.42 (so 0.86 from hip to sole).
//   arm    origin at the shoulder (the game: (0, 1.42, +-0.23)), hanging along -Y; middle of the hand at -0.64.
//   musket along +Y, the butt at the origin (as musketGeo).
//
// A spec describes one soldier type: proportions, colours and the pieces of the uniform. A new regiment or nation is
// a new spec, not new code (see LPF.SPECS and docs/LOWPOLY_FIGURE.md). lod: 'hero' (close-ups, about 2 500
// triangles with the musket) or 'crowd' (the game's camera, about 700). LPF.stats(pieces) counts the triangles.
(function () {
  'use strict';
  const K = window.LPK, V = K.V, THREE = window.THREE;
  const HIP = 0.86, KNEE = 0.44, SHOULDER_Y = 1.42, SHOULDER_Z = 0.23, ARM_L = 0.64;
  let HERO = true;   // the level of detail being built (set by build)

  // ---------- placement helpers ----------
  // Map a part from its local frame (local +Y along `dir`, local +X towards `front`) to `pos`.
  function orient(P, pos, dir, front) {
    const Y = V.norm(dir), f = front || [1, 0, 0];
    let X = V.sub(f, V.mul(Y, V.dot(f, Y))); if (V.len(X) < 1e-4) X = V.perp(Y); X = V.norm(X);
    const Z = V.cross(X, Y);
    return K.deform(P, (v) => V.add(pos, V.add(V.add(V.mul(X, v[0]), V.mul(Y, v[1])), V.mul(Z, v[2]))));
  }
  // A bevelled box of size w (x) h (y) d (z), centred at pos, rotated by Euler angles (x, y, z) in radians.
  function box(w, h, d, col, pos, rot, bevel) {
    // a plain box (12 triangles, not 44) for the crowd level, small details and bevels too thin to catch the light
    if (!HERO || Math.max(w, h, d) < 0.08 || (bevel !== undefined && bevel < 0.005)) return cube(w, h, d, col, pos, rot);
    const P = K.paint(K.bevelBox(w, h, d, bevel === undefined ? Math.min(w, h, d) * 0.2 : bevel), col);
    if (rot) { if (rot[0]) K.rotateAxis(P, [1, 0, 0], rot[0]); if (rot[2]) K.rotateAxis(P, [0, 0, 1], rot[2]); if (rot[1]) K.rotateY(P, rot[1]); }
    return K.translate(P, pos || [0, 0, 0]);
  }
  // A plain box (12 triangles) for the crowd level of detail.
  function cube(w, h, d, col, pos, rot) {
    const P = K.part(), c = K.C(col);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) K.vert(P, sx * w / 2, sy * h / 2, sz * d / 2, c);
    const q = (a, b, e, f) => P.t.push(a, b, e, a, e, f);
    q(0, 1, 3, 2); q(4, 6, 7, 5); q(0, 4, 5, 1); q(2, 3, 7, 6); q(0, 2, 6, 4); q(1, 5, 7, 3);
    K.orientConvex(P, [0, 0, 0]);
    if (rot) { if (rot[0]) K.rotateAxis(P, [1, 0, 0], rot[0]); if (rot[2]) K.rotateAxis(P, [0, 0, 1], rot[2]); if (rot[1]) K.rotateY(P, rot[1]); }
    return K.translate(P, pos || [0, 0, 0]);
  }
  // A button or stud: a flat four-sided pyramid (4 triangles) looking along +X from pos.
  function stud(r, col, pos) {
    const P = K.part(), c = K.C(col);
    K.vert(P, 0, r, 0, c); K.vert(P, 0, 0, r, c); K.vert(P, 0, -r, 0, c); K.vert(P, 0, 0, -r, c); K.vert(P, r * 0.7, 0, 0, c);
    P.t.push(0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4);
    K.orientConvex(P, [-0.01, 0, 0]);
    return K.translate(P, pos);
  }
  // A thin shell (coat tails, turnbacks, visors, helmet plates): rows of points, quads between rows, both faces, so a
  // flared, curved sheet replaces a box. rows: [[p0, p1, ...], ...], every row the same length.
  function shell(rows, col) {
    const P = K.part(), c = K.C(col), n = rows[0].length;
    for (const r of rows) for (const q of r) K.vert(P, q[0], q[1], q[2], c);
    for (let i = 0; i < rows.length - 1; i++) for (let k = 0; k < n - 1; k++) { const a = i * n + k, b = a + 1, d = a + n, e = d + 1; P.t.push(a, d, e, a, e, b, a, e, d, a, b, e); }
    return P;
  }
  // An irregular flat blotch (calfskin patches): a fan of 7 jittered rim points in the plane facing x (or z).
  function blot(R, w, h, col, pos, n) {
    const P = K.part(), c = K.C(col); K.vert(P, 0, 0, 0, c);
    for (let i = 0; i < 7; i++) { const a = 2 * Math.PI * i / 7, k = R.range(0.65, 1.15); K.vert(P, 0, Math.sin(a) * h * k, Math.cos(a) * w * k, c); }
    for (let i = 0; i < 7; i++) { const a = 1 + i, b = 1 + (i + 1) % 7; P.t.push(0, a, b, 0, b, a); }
    if (n === 'z') K.rotateY(P, Math.PI / 2);
    return K.translate(P, pos);
  }
  // A vertical tube of elliptic section: rings = [[y, halfWidthZ, halfDepthX, dx]], sides, colour (or [c0, c1]).
  function lathe(rings, sides, col, caps) {
    const path = rings.map((r) => [r[3] || 0, r[0], 0]);
    const P = K.tube(path, rings.map((r) => [r[1], r[2]]), sides, { up: [1, 0, 0], capStart: caps !== 'top' && caps !== 'none', capEnd: caps !== 'bottom' && caps !== 'none',
      col: Array.isArray(col) ? col[0] : col, colEnd: Array.isArray(col) ? col[1] : null });
    return P;
  }
  // A strap of width w and thickness t from a to b; `out` is the direction its face looks to.
  function strap(a, b, w, t, col, out) {
    const d = V.sub(b, a), L = V.len(d), P = K.paint(K.bevelBox(t, L, w, Math.min(t, w) * 0.3), col);
    return orient(P, V.lerp(a, b, 0.5), d, out || [1, 0, 0]);
  }
  // A tapering cone/tube from a to b (radii r0, r1), for plumes, cords, tassels and fringes.
  function rod(a, b, r0, r1, sides, col, colEnd, cap) {
    return K.tube([a, V.lerp(a, b, 0.5), b], (t) => r0 + (r1 - r0) * t, sides, { capStart: true, capEnd: cap || true, col, colEnd });
  }

  // ---------- the torso ----------
  // Rings of the coat from the waist to the neck: [y, half width (z), half depth (x), forward shift]. Close to
  // web3d.js COAT (0.42 wide at the waist, 0.46 at the chest, 0.26 to 0.29 deep), with a fuller chest and narrower waist
  // so the silhouette reads as a man and not a barrel.
  const TORSO = [[0.82, 0.19, 0.132, 0], [0.95, 0.182, 0.125, 0.004], [1.12, 0.215, 0.14, 0.014], [1.3, 0.243, 0.152, 0.016], [1.42, 0.235, 0.138, 0.004], [1.49, 0.2, 0.115, -0.004], [1.53, 0.12, 0.09, -0.006]];
  // x of the torso's front (side +1) or back (-1) surface at height y, near the middle (z = 0).
  function torsoX(y, side) {
    if (BASE) return baseSurf(y, 0, side || 1);
    const s = side || 1; let i = 0; while (i < TORSO.length - 2 && TORSO[i + 1][0] < y) i++;
    const a = TORSO[i], b = TORSO[i + 1], t = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0])));
    return (a[3] + (b[3] - a[3]) * t) + s * (a[2] + (b[2] - a[2]) * t);
  }
  // x of the torso's surface at height y and across at z, on the front (side +1) or the back (-1): the section is an ellipse.
  function torsoXZ(y, z, side) { if (BASE) { const h = baseSurf(y, z, side || 1); if (h !== null) return h; } const s = side || 1, c = (torsoX(y, 1) + torsoX(y, -1)) / 2, d = (torsoX(y, 1) - torsoX(y, -1)) / 2, w = torsoW(y);
    return c + s * d * Math.sqrt(Math.max(0.05, 1 - (z / (w * 1.02)) * (z / (w * 1.02)))); }
  function torsoW(y) { let i = 0; while (i < TORSO.length - 2 && TORSO[i + 1][0] < y) i++; const a = TORSO[i], b = TORSO[i + 1], t = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0]))); return a[1] + (b[1] - a[1]) * t; }

  // ---------- the base body (lowpoly-body.js, a CC0 base mesh cut into the rig's pieces) ----------
  // BASE is the level's pieces of window.LPB while a figure is built on the base body (null: the lathe body).
  // Uniform colours are painted on the body's triangles by zone (the bone a triangle follows, its height and side),
  // so the coat, cuffs, waistcoat, gaiters and shoes cost no triangles; layers that must stand off the body (collar,
  // skirt, tails, lapels, piping, belts) are fitted to measured sections of it.
  let BASE = null, BTORSO = null, BHEAD = null, BHTRI = null;
  const bj = (x, i) => window.LPB.joints[x.j[i]];
  const bv = (x, i) => [x.p[3 * i], x.p[3 * i + 1], x.p[3 * i + 2]];
  function triZone(x, k) {   // the dominant bone of a triangle: the most frequent of its three vertices'
    const a = bj(x, x.t[k]), b = bj(x, x.t[k + 1]), c = bj(x, x.t[k + 2]);
    return a === b || a === c ? a : b === c ? b : a;
  }
  // An unshared part of a base piece, each triangle painted by col(zone, centroid, normal); null drops the triangle.
  function basePart(x, col) {
    const P = K.part();
    for (let k = 0; k < x.t.length; k += 3) {
      const A = bv(x, x.t[k]), B = bv(x, x.t[k + 1]), Cc = bv(x, x.t[k + 2]), m = V.mul(V.add(V.add(A, B), Cc), 1 / 3), n = V.norm(V.cross(V.sub(B, A), V.sub(Cc, A)));
      const c = col(triZone(x, k), m, n); if (c === null) continue;
      const cc = K.C(c), i = K.vert(P, ...A, cc); K.vert(P, ...B, cc); K.vert(P, ...Cc, cc); P.t.push(i, i + 1, i + 2);
    }
    return P;
  }
  // x of the base torso's surface crossed by the line (y, z) along X: the front (side +1) or the back (-1).
  function baseSurf(y, z, side, tris) {
    let best = null;
    for (const [A, B, Cc] of tris || BTORSO) {
      const d = (B[1] - A[1]) * (Cc[2] - A[2]) - (Cc[1] - A[1]) * (B[2] - A[2]); if (Math.abs(d) < 1e-12) continue;
      const u = ((y - A[1]) * (Cc[2] - A[2]) - (Cc[1] - A[1]) * (z - A[2])) / d, v = ((B[1] - A[1]) * (z - A[2]) - (y - A[1]) * (B[2] - A[2])) / d;
      if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
      const x = A[0] + u * (B[0] - A[0]) + v * (Cc[0] - A[0]);
      if (best === null || (side > 0 ? x > best : x < best)) best = x;
    }
    return best;
  }
  // The section of a piece near height y (vertices within dy whose bone matches re): [y, half width, half depth, shift].
  function ring(x, y, re, pad, dy) {
    let x0 = 1e9, x1 = -1e9, z1 = 0;
    for (let i = 0; i < x.p.length / 3; i++) { const v = bv(x, i); if (Math.abs(v[1] - y) > (dy || 0.03) || (re && !re.test(bj(x, i)))) continue; x0 = Math.min(x0, v[0]); x1 = Math.max(x1, v[0]); z1 = Math.max(z1, Math.abs(v[2])); }
    if (x1 < x0) return null;
    return [y, z1 + (pad || 0), (x1 - x0) / 2 + (pad || 0), (x1 + x0) / 2];
  }
  function setBase(lod) {
    const L = window.LPB; BASE = L ? L[lod] : null; if (!BASE) return;
    const x = BASE.body; BTORSO = [];
    BHTRI = [];
    for (let k = 0; k < x.t.length; k += 3) { const tr = [bv(x, x.t[k]), bv(x, x.t[k + 1]), bv(x, x.t[k + 2])], z = triZone(x, k); if (z === 'Head') BHTRI.push(tr); else if (!/neck|upperarm/.test(z)) BTORSO.push(tr); }
    let y0 = 9, y1 = -9, x0 = 9, x1 = -9, z1 = 0;
    for (let i = 0; i < x.p.length / 3; i++) if (bj(x, i) === 'Head') { const v = bv(x, i); y0 = Math.min(y0, v[1]); y1 = Math.max(y1, v[1]); x0 = Math.min(x0, v[0]); x1 = Math.max(x1, v[0]); z1 = Math.max(z1, Math.abs(v[2])); }
    BHEAD = { chin: y0, top: y1, back: x0, front: x1, half: z1, cx: (x0 + x1) / 2 - 0.015 };
    BHEAD.neck = ring(x, y0 + 0.01, /neck|Head/, 0, 0.03);
    const H = y1 - y0; Object.assign(BHEAD, { eye: y0 + 0.5 * H, brow: y0 + 0.72 * H, k: z1 / 0.117 });
  }
  // The body piece on the base: the torso painted as the coat (waistcoat in the opening, trousers below the waist),
  // the head and neck as skin with the hair painted at the back, the face's few features cast onto the head.
  function baseTorso(S, hero) {
    const C = S.coat, W = S.waistcoat, lp = C.lapels && hero, hd = BHEAD, H = hd.top - hd.chin;
    const wy0 = C.lapels ? 0.9 : 0.95, wy1 = 1.5, ww = (y) => { const t = (y - wy0) / (wy1 - wy0); return C.lapels ? (lp ? 0.1 + 0.03 * t : 0.05 + 0.02 * t) : 0.12 - 0.02 * t; };
    const parts = [basePart(BASE.body, (z, m, n) => {
      if (z === 'Head') return S.hair && ((m[0] < hd.cx - 0.02 && m[1] > hd.chin + 0.3 * H) || m[1] > hd.top - 0.06) ? S.hair : S.skin;
      if (z === 'neck_01') return S.skin;
      if (m[1] < 0.84) return S.trousers.color;
      return K.mix(C.color, '#000000', 0.12 * Math.max(0, 1 - (m[1] - 0.84) / 0.5));
    })];
    if (W) {   // the waistcoat: a clean panel just off the coat (under the lapels and the belts), not paint on large facets
      const P = K.part(), c = K.C(W), nr = hero ? 5 : 3, cols = hero ? [-1, -0.5, 0, 0.5, 1] : [-1, 0, 1];
      for (let i = 0; i <= nr; i++) { const y = wy0 + (wy1 - 0.03 - wy0) * i / nr, w = ww(y); for (const f of cols) K.vert(P, torsoXZ(y, f * w) + 0.017, y, f * w, c); }
      const nc = cols.length; for (let i = 0; i < nr; i++) for (let k = 0; k < nc - 1; k++) { const a = i * nc + k, b = a + 1, d = a + nc, e = d + 1; P.t.push(a, d, e, a, e, b); }
      fixFront(P); parts.push(P);
      if (S.waistcoatButtons && hero) for (let i = 0; i < 4; i++) { const y = 1.0 + i * 0.075; parts.push(stud(0.011, S.waistcoatButtons, [torsoX(y) + 0.024, y, 0])); }
    }
    if (hero) {   // eyes and brows cast onto the face; a moustache under the nose
      const at = (y, z, d) => { const x = baseSurf(y, z, 1, BHTRI); return x === null ? null : [x + (d || 0), y, z]; };
      for (const s of [-1, 1]) {
        const e = at(hd.eye, s * 0.045, -0.004); if (e) parts.push(stud(0.014, '#2a2420', e));
        const b = at(hd.eye + 0.035, s * 0.047, 0.002); if (b) parts.push(cube(0.012, 0.011, 0.045, S.hair || '#3a2a1e', b, [-s * 0.12, 0, 0]));
      }
      if (S.face && S.face.moustache) { const m0 = at(hd.eye - 0.085, 0, 0.004); if (m0) parts.push(K.tube([[m0[0] - 0.018, m0[1] - 0.006, -0.05], m0, [m0[0] - 0.018, m0[1] - 0.006, 0.05]], () => [0.013, 0.01], 4, { capStart: true, capEnd: true, col: S.face.moustache, up: [0, 1, 0] })); }
      if (S.face && S.face.sideHair && S.hair) for (const s of [-1, 1]) parts.push(K.paint(K.translate(K.scale(K.icosphere(0), [0.04, 0.035, 0.03]), [hd.cx - 0.01, hd.eye, s * (hd.half + 0.005)]), S.hair));
    }
    return parts;
  }

  // A faceted head of few planes: a squashed icosphere pushed into a jaw, brow and cheekbones, a wedge nose, dark
  // eye slits and brows; optional moustache and side hair. Slightly larger than life (x 1.1) to read at a distance.
  // The head is drawn HEAD_SCALE x life size (stylised, as in the concept); its centre rises so the chin stays on the collar.
  const HEAD_SCALE = 1.5;
  function headY(S) { return 1.6 + 0.128 * (S.headScale || HEAD_SCALE); }
  function head(S, hero) {
    // A lofted head, not a sphere: rings from the chin to the crown give a jaw, cheekbones, a brow and a sloping
    // forehead as large facets; a wedge nose, ears as flat studs, dark eye studs and brows. Larger than life (HS).
    const sk = S.skin, cy = headY(S), HS = S.headScale || HEAD_SCALE;
    // [y, half width, half depth, forward shift] before scaling by HS, y from the head's centre
    const R = [[-0.128, 0.03, 0.03, 0.035], [-0.1, 0.066, 0.064, 0.02], [-0.05, 0.088, 0.09, 0.006], [0.0, 0.096, 0.098, 0.0],
      [0.05, 0.095, 0.1, -0.006], [0.095, 0.08, 0.088, -0.014], [0.126, 0.04, 0.048, -0.02]];
    const P = lathe((hero ? R : [R[0], R[2], R[4], R[6]]).map(([y, w, d, dx]) => [cy + y * HS, w * HS, d * HS, 0.005 + dx * HS]), hero ? 10 : 5, sk);
    const parts = [P];
    const u = HS / 1.22, front = 0.098 * 1.22, f0 = parts.length;   // features are placed for the 1.22 head, then scaled by u
    if (hero) {
      parts.push(K.tube([[front - 0.006, cy + 0.03, 0], [front + 0.022, cy - 0.022, 0]], (t) => [0.02 * (1 - 0.3 * t), 0.014], [[1, 0], [0, 1], [-1, 0], [0, -1]], { capStart: true, capEnd: true, col: K.mix(sk, '#c07050', 0.12), up: [1, 0, 0] }));   // the nose, a wedge
      for (const s of [-1, 1]) {
        parts.push(stud(0.013, '#2a2420', [front - 0.012, cy + 0.016, s * 0.042]));                                   // eyes
        parts.push(cube(0.012, 0.01, 0.042, S.hair || '#3a2a1e', [front - 0.002, cy + 0.045, s * 0.044], [s * 0.18, 0, 0]));   // brows
        const ear = stud(0.03, K.mix(sk, '#b06048', 0.1), [0, 0, 0]); K.rotateY(ear, -s * Math.PI / 2); K.scale(ear, [0.7, 1.3, 1]);
        parts.push(K.translate(ear, [-0.004, cy + 0.0, s * 0.096 * 1.22]));                                              // ears
      }
      parts.push(cube(0.008, 0.008, 0.045, '#9a5a4a', [front - 0.02, cy - 0.06, 0]));                                    // mouth
    }   // the crowd level has no face details: at 30 to 60 pixels they do not read
    if (S.face && S.face.moustache && hero) parts.push(K.tube([[front - 0.01, cy - 0.038, -0.045], [front + 0.006, cy - 0.032, 0], [front - 0.01, cy - 0.038, 0.045]], () => [0.012, 0.009], 4, { capStart: true, capEnd: true, col: S.face.moustache, up: [0, 1, 0] }));
    for (let i = f0; i < parts.length; i++) K.deform(parts[i], (v) => [v[0] * u, cy + (v[1] - cy) * u, v[2] * u]);
    if (S.hair) {   // hair at the back and sides, under the headgear
      // a cap of hair a little larger than the skull, cut flat in front of the ears so it never fights with the face
      const hr = K.scale(K.icosphere(hero ? 1 : 0), [0.148 * HS / 1.22, 0.158 * HS / 1.22, 0.13 * HS / 1.22]);
      K.deform(hr, (v) => [Math.min(v[0], -0.02 * HS / 1.22), Math.max(v[1], -0.1 * HS / 1.22), v[2]]);   // down to the nape
      parts.push(K.paint(K.translate(hr, [-0.006, cy + 0.01, 0]), S.hair));
      if (S.face && S.face.sideHair && hero) for (const s of [-1, 1]) parts.push(K.paint(K.translate(K.scale(K.icosphere(0), [0.035, 0.03, 0.03]), [0.0, cy - 0.005, s * 0.13 * HS / 1.22]), S.hair));   // a rolled side curl over the ear
    }
    // neck
    parts.push(lathe([[1.5, 0.058, 0.058], [cy - 0.1 * HS, 0.054, 0.054]], hero ? 6 : 5, sk, 'none'));
    return parts;
  }

  // ---------- headgear ----------
  function headgear(H, hero) {
    const parts = [], y0 = 1.805, sides = hero ? 9 : 6, HS = 1.12;
    if (H.type === 'shako') {
      const h = (H.height || 0.23) * HS, rb = (H.rBottom || 0.108) * HS, rt = (H.rTop || 0.128) * HS;
      parts.push(lathe([[y0, rb, rb * 1.02], [y0 + h, rt, rt * 1.02]], sides, H.color));   // flaring evenly to the top
      if (hero) parts.push(lathe([[y0 + h - 0.001, rt * 1.01, rt * 1.03], [y0 + h + 0.012, rt * 0.98, rt]], sides, H.top || H.color, 'top'));   // the top's leather band
      if (H.band) parts.push(lathe([[y0 + h - 0.03, rt * 0.99 + 0.004, rt * 1.01 + 0.004], [y0 + h, rt + 0.004, rt * 1.02 + 0.004]], sides, H.band, 'none'));
      // the peak, tilted down at the front
      { const vr = [], N = hero ? 6 : 3; for (const [rr, yy] of [[rb * 1.01, y0 + 0.012], [rb + 0.065, y0 - 0.03]]) { const row = []; for (let k = 0; k <= N; k++) { const a = -0.85 + 1.7 * k / N; row.push([Math.cos(a) * rr, yy, Math.sin(a) * rr * 1.02]); } vr.push(row); }
        parts.push(shell(vr, H.peak || '#141414')); }   // the visor: a curved shell, tilted down
      if (H.chinscales && hero) for (const s of [-1, 1]) parts.push(strap([0.02, y0 + 0.02, s * rb], [0.06, 1.6, s * 0.085], 0.022, 0.006, H.chinscales, [0, 0, s]));
      if (H.plate) {   // brass lozenge (or other shape) on the front
        const pl = box(0.008, 0.075, 0.075, H.plate.color, [0, 0, 0], [Math.PI / 4, 0, 0], 0.003);
        K.translate(pl, [(rb + rt) / 2 + 0.008, y0 + h * 0.42, 0]); parts.push(pl);
      }
      if (H.cockade) {   // the tricolour cockade on the top front, under the plume
        const cs = hero ? H.cockade : [H.cockade[0]], cx = rt + 0.006, cyk = y0 + h - 0.035;
        cs.forEach((c, i) => parts.push(K.rotateAxis(K.translate(lathe([[0, 0.028 - i * 0.009, 0.028 - i * 0.009], [0.006, 0.028 - i * 0.009, 0.028 - i * 0.009]], hero ? 7 : 5, c, hero ? 'top' : 'top'), [0, 0, 0]), [0, 0, 1], -Math.PI / 2, [0, 0, 0])));
        for (let i = parts.length - cs.length; i < parts.length; i++) K.translate(parts[i], [cx + (i - parts.length + cs.length) * 0.003, cyk, 0]);
      }
      if (H.cords && hero) {   // white cords: two festoons across the front, a plait round to the right, two flounders
        const cc = H.cords, r = (rb + rt) / 2 + 0.01;
        for (const [ya, yb, sag] of [[y0 + h * 0.45, y0 + h * 0.45, 0.06]]) {
          const pts = []; for (let i = 0; i <= 6; i++) { const a = -1.1 + 2.2 * i / 6, yy = ya - sag * Math.sin(Math.PI * i / 6); pts.push([Math.cos(a) * r, yy, Math.sin(a) * r]); }
          parts.push(K.tube(pts, 0.011, 4, { col: cc }));
        }
        for (const s of [-1, 1]) {   // the cords' ends hang down both sides of the shako, each with a flounder (a tassel)
          const a = s * 1.1, b = s * 1.55, top = [Math.cos(a) * r, y0 + h * 0.45, Math.sin(a) * r], end = [Math.cos(b) * (r + 0.015), y0 - 0.075, Math.sin(b) * (r + 0.015)];   // behind the ears, not on the cheeks
          parts.push(K.tube([top, V.add(V.lerp(top, end, 0.5), [0, -0.01, 0]), end], 0.006, 4, { col: cc }));
          parts.push(rod(V.add(end, [0, 0.005, 0]), V.add(end, [0, -0.045, 0]), 0.008, 0.017, 6, cc, cc, 'point'));   // a small tassel at the jaw
        }
      }   // the crowd level has no cords: a bar across the front reads as a pin
      if (H.plume) {   // plume on the front of the top, coloured in bands from the bottom
        const pl = H.plume, base = [rt * 0.7, y0 + h, 0], L = pl.length || 0.24, cols = pl.colors, n = cols.length;
        for (let i = 0; i < n; i++) {
          const t0 = (pl.split ? (i === 0 ? 0 : pl.split[i - 1]) : i / n), t1 = pl.split ? (pl.split[i] || 1) : (i + 1) / n;
          const a = V.add(base, [0.01 * t0, L * t0, 0]), b = V.add(base, [0.01 * t1, L * t1, 0]);
          const r = (t) => (pl.radius || 0.05) * (hero ? 1 : 1.3) * (t < 0.15 ? 0.45 + 3.6 * t : t < 0.35 ? 1 : 1 - 0.9 * (t - 0.35));   // a carrot: full low down, tapering to a small top
          parts.push(K.tube(hero ? [a, V.lerp(a, b, 0.5), b] : [a, b], (t) => r(t0 + (t1 - t0) * t), hero ? 8 : 4, { capStart: true, capEnd: i === n - 1 ? 'point' : true, pointLen: 0.3, col: cols[i] }));
        }
        if (hero) parts.push(K.translate(lathe([[0, 0.012, 0.012], [0.03, 0.016, 0.016]], 5, pl.socket || '#d8c9a0'), [rt * 0.7, y0 + h, 0]));
      }
    } else if (H.type === 'helmet') {   // a crested leather helmet (Austrian 1798 pattern): a skull, a front plate, a crest
      // the skull is sized to the (enlarged) head, like the shako: it must cover the head down to the brow
      const sk = K.paint(K.scale(K.icosphere(hero ? 1 : 0), [0.152, 0.165, 0.142]), H.color);
      K.deform(sk, (v) => (v[1] < -0.01 ? [v[0], -0.01 + (v[1] + 0.01) * 0.15, v[2]] : v));
      parts.push(K.translate(sk, [-0.008, y0 - 0.005, 0]));
      parts.push(box(0.1, 0.012, 0.22, H.peak || H.color, [0.15, y0 - 0.02, 0], [0, 0, -0.2], 0.004));
      if (H.plate) {   // the front plate: a brass shell curving round the front of the skull, wider than tall, the skull shows above
        const rows = [], N = hero ? 6 : 3;
        for (const [yy, k] of [[y0 - 0.012, 1.04], [y0 + 0.035, 1.035], [y0 + 0.07, 0.97]]) { const row = []; for (let i = 0; i <= N; i++) { const a = -0.95 + 1.9 * i / N; row.push([-0.008 + Math.cos(a) * 0.152 * k, yy, Math.sin(a) * 0.142 * k]); } rows.push(row); }
        parts.push(shell(hero ? rows : [rows[0], rows[2]], H.plate.color));
      }
      if (H.crest) {   // a wool crest from the front of the comb to the back
        const pts = []; for (let i = 0; i <= 6; i++) { const a = -0.25 + 2.9 * i / 6; pts.push([Math.cos(a) * 0.125, y0 + 0.02 + Math.sin(a) * 0.2, 0]); }
        parts.push(K.tube(pts, (t) => [0.03, 0.06 * (0.7 + 0.5 * Math.sin(Math.PI * t))], hero ? 6 : 4, { capStart: true, capEnd: true, col: H.crest, up: [0, 0, 1] }));
        if (H.comb) parts.push(K.tube(pts.map((p) => [p[0] * 1.04, p[1] - 0.005, 0]), () => [0.036, 0.03], 4, { col: H.comb, up: [0, 0, 1] }));   // the black comb under the wool shows each side
      }
      if (H.plume) parts.push(rod([-0.02, y0 + 0.1, 0.12], [-0.02, y0 + 0.24, 0.13], 0.02, 0.028, hero ? 6 : 4, H.plume.colors[0], H.plume.colors[1] || H.plume.colors[0], 'point'));
    } else if (H.type === 'bicorne') {
      parts.push(K.paint(K.translate(K.scale(K.icosphere(0), [0.11, 0.06, 0.1]), [0, y0 + 0.03, 0]), H.color));
      parts.push(box(0.05, 0.14, 0.42, H.color, [0, y0 + 0.08, 0], [0, 0, 0], 0.02));
      if (H.cockade) parts.push(box(0.012, 0.05, 0.05, H.cockade[0], [0.03, y0 + 0.12, 0.12], null, 0.004));
      if (H.plume) parts.push(rod([0, y0 + 0.14, 0], [0.01, y0 + 0.3, 0], 0.02, 0.03, 5, H.plume.colors[0], H.plume.colors[1], 'point'));
    }
    return parts;
  }

  // ---------- the body piece ----------
  function body(S, hero) {
    const C = S.coat, parts = [], sides = hero ? 10 : 6;
    // torso: the coat, its colour a little darker at the waist
    if (BASE) parts.push(...baseTorso(S, hero));
    else parts.push(lathe(hero ? TORSO : TORSO.filter((r, i) => i !== 1 && i !== 4), sides, [K.mix(C.color, '#000000', 0.12), C.color]));
    // shoulders: two short horizontal tubes so the arm pieces meet a round shoulder
    if (!BASE) for (const s of [-1, 1]) parts.push(K.tube([[0, SHOULDER_Y + 0.07, s * 0.08], [0, SHOULDER_Y + 0.02, s * 0.235]], () => [0.072, 0.082], hero ? 6 : 4, { capEnd: true, col: C.color }));   // sloping from the neck
    // the coat's front: the waistcoat in the opening, the lapels either side, piping and buttons
    const fx = (y) => torsoX(y) + 0.004;
    if (S.waistcoat && !BASE) {
      // without the lapels (crowd level) the opening is drawn narrower, so the white belts still read as an X on the blue
      const lp = C.lapels && hero, y0 = C.lapels ? 0.98 : 0.95, y1 = 1.47, w0 = C.lapels ? (lp ? 0.075 : 0.035) : 0.12, w1 = C.lapels ? (lp ? 0.12 : 0.06) : 0.1;
      parts.push(panel(fx, y0, y1, w0, w1, S.waistcoat, hero ? 3 : 2));
      if (C.cutaway) parts.push(panel((y) => torsoX(y) + 0.006, 0.82, y0 + 0.01, C.cutaway, 0.02, S.waistcoat, 1));   // the coat cut away below the waist
      if (S.waistcoatButtons && hero) for (let i = 0; i < 4; i++) { const y = 1.06 + i * 0.09; parts.push(stud(0.01, S.waistcoatButtons, [fx(y) + 0.003, y, 0])); }
    }
    if (C.lapels && hero) for (const s of [-1, 1]) {   // pointed lapels, from the collar down to the waist, with piping on the inner edge
      const pts = [[1.47, 0.06, 0.15], [1.3, 0.05, 0.17], [1.12, 0.035, 0.13], [0.99, 0.02, 0.07]];
      parts.push(lapel(fx, pts, s, C.lapels, BASE ? null : C.piping, hero));   // on the base body: plain lapels (their piped edge averaged into white wedges under the belts)
      if (C.buttons && hero) for (let i = 0; i < 6; i++) { const y = 1.4 - i * 0.075; parts.push(stud(0.01, C.buttons, [torsoXZ(y, 0.13 - i * 0.012) + 0.014, y, s * (0.13 - i * 0.012)])); }
    } else if (C.buttonRow && !C.lapels) {
      for (let i = 0; i < (hero ? 7 : 0); i++) { const y = 1.42 - i * 0.075; parts.push(stud(0.01, C.buttonRow, [fx(y) + 0.004, y, 0.0])); }
      if (C.facingFront) parts.push(panel(fx, 1.3, 1.47, 0.05, 0.08, C.facingFront, 2));
    }
    // collar: a standing band, open at the front
    if (BASE) {   // fitted round the base neck, from the shoulders to under the jaw
      const nk = BHEAD.neck, cy0 = BHEAD.chin - 0.045, cy1 = BHEAD.chin + 0.025;   // hugs the neck: one radius, no lip under the jaw
      parts.push(lathe([[cy0, nk[1] + 0.014, nk[2] + 0.014, nk[3]], [cy1, nk[1] + 0.012, nk[2] + 0.012, nk[3]]], hero ? 10 : 6, C.collar, 'none'));
      if (C.collarPiping && hero) parts.push(lathe([[cy1, nk[1] + 0.014, nk[2] + 0.014, nk[3]], [cy1 + 0.01, nk[1] + 0.01, nk[2] + 0.01, nk[3]]], 10, C.collarPiping, 'none'));
    } else {
        parts.push(lathe([[1.5, 0.11, 0.1, -0.004], [1.585, 0.098, 0.088, -0.004]], hero ? 10 : 6, C.collar, 'none'));
    if (C.collarPiping && hero) parts.push(lathe([[1.585, 0.1, 0.09, -0.004], [1.595, 0.096, 0.086, -0.004]], 10, C.collarPiping, 'none'));
    }
    // tails behind, short (light infantry) or long, with turnbacks
    if (C.tails) {
      // two tails hanging from the waist outside the skirt (x behind the skirt's back at -0.145), each with a
      // turnback of the facing colour on its outer half and a badge low on it
      const sk = BASE ? ring(BASE.body, 0.86, null, 0.02, 0.04) : null;
      const L = C.tails === 'long' ? 0.42 : 0.3, tx = sk ? sk[3] - sk[2] - 0.012 : -0.165, ty = 0.86 - L / 2;
      // each tail is a curved shell flaring out and back as it falls; the turnback a narrower shell just behind it
      const tail = (y, z0, z1, off) => { const fl = (0.86 - y) / L; return [z0, (z0 + z1) / 2, z1].map((z) => [tx + 0.012 - 0.03 * fl - off - 0.03 * (z / 0.14) ** 2, y, z * (1 + 0.25 * fl)]); };
      const ys = hero ? [0.87, 0.86 - L * 0.5, 0.86 - L] : [0.87, 0.86 - L];
      for (const s of [-1, 1]) {
        parts.push(shell(ys.map((y) => tail(y, s * 0.008, s * 0.14, 0)), C.color));
        const w = C.turnbackWidth || 0.04;
        if (C.turnbacks) parts.push(shell(ys.map((y) => tail(y, s * (0.138 - w), s * 0.138, 0.006)), C.turnbacks));
        if (C.tailBadge && hero) parts.push(K.translate(K.rotateY(stud(0.022, C.tailBadge, [0, 0, 0]), Math.PI), [tx - 0.03, 0.86 - L * 0.8, s * 0.135 * 1.2 - s * w / 2]));
      }
      // the coat's skirt round the hips (it covers the joint between the torso and the thighs)
      if (sk) parts.push(lathe([[0.72, sk[1] + 0.03, sk[2] + 0.012, sk[3]], [0.87, sk[1], sk[2], sk[3]]], sides, C.color, 'none'));
      else parts.push(lathe([[0.72, 0.205, 0.145], [0.84, 0.2, 0.137]], sides, C.color, 'none'));
    }
    // epaulettes: a strap, a crescent and a fringe
    if (C.epaulettes) for (const s of [-1, 1]) parts.push(...epaulette(C.epaulettes, s, hero));
    else if (C.shoulderStraps) for (const s of [-1, 1]) parts.push(box(0.05, 0.012, 0.13, C.shoulderStraps, [0, SHOULDER_Y + 0.105, s * 0.16], [0.25 * s, 0, 0], 0.004));
    // belts: two crossbelts over the shoulders, or one; a waist belt
    if (S.belts) {
      const B = S.belts, w = B.width || 0.055;
      for (const s of (B.cross ? [-1, 1] : [B.side || 1])) {
        // from the top of the shoulder over the chest to the opposite hip, and the same behind
        for (const side of [1, -1]) {
          const pts = [], nb = hero ? (BASE ? 6 : 4) : 2, off = BASE ? 0.034 : 0.02; for (let i = 0; i <= nb; i++) { const t = i / nb, y = 1.48 - 0.53 * t, z = s * (0.15 - 0.35 * t ** 0.7); pts.push([torsoXZ(y, z, side) + side * off, y, z]); }
          pts[0] = [side * 0.07, 1.505, s * 0.15];
          if (BASE) for (let i = 1; i < pts.length - 1; i++) for (let a = 0; a < i; a++) for (let b = i + 1; b < pts.length; b++) {   // a strap lies over the chest's outer envelope, never into its hollows
            const u = (i - a) / (b - a), x = pts[a][0] + u * (pts[b][0] - pts[a][0]); if (side * x > side * pts[i][0]) pts[i][0] = x; }
          parts.push(K.tube(pts, () => [w / 2, 0.009], [[1, -1], [1, 1], [-1, 1], [-1, -1]], { up: [side, 0, 0], col: B.color }));
        }
      }
      if (B.plate && hero) parts.push(box(0.01, 0.05, 0.065, B.plate, BASE ? [torsoX(1.31) + 0.045, 1.31, 0] : [fx(1.22) + 0.01, 1.22, 0], null, 0.003));   // on the crossing
    }
    // cartridge box behind on the right hip, sabre-briquet and bayonet on the left
    if (S.cartridgeBox) {
      const cb = S.cartridgeBox;
      parts.push(box(0.1, 0.17, 0.3, cb.color, [torsoX(0.92, -1) - 0.055, 0.92, 0.13], [0, -0.25, 0], 0.014));   // behind, on his right buttock, below the pack
      if (cb.badge && hero) parts.push(box(0.006, 0.04, 0.04, cb.badge, [torsoX(0.92, -1) - 0.107, 0.93, 0.115], [0, -0.25, 0], 0.002));
    }
    if (S.sidearm) parts.push(...sidearm(S.sidearm, hero));
    if (S.pack) parts.push(...pack(S.pack, hero));
    if (!BASE) parts.push(...head(S, hero));
    if (S.headgear && BASE) {   // the headgear sized to the base head and set on its brow
      const k = BHEAD.k * 1.04, brow = BHEAD.brow, cx = BHEAD.cx;
      const ky = S.headgear.type === 'shako' ? k * 0.76 : k;   // the base head is smaller than the lathe head: a lower shako keeps the concept's proportion
      for (const P of headgear(S.headgear, hero)) parts.push(K.deform(P, (v) => [cx + v[0] * k, brow + (v[1] - 1.805) * ky, v[2] * k]));
    } else if (S.headgear) {   // the headgear is drawn for the 1.22 head (brow at 1.805), then scaled and lifted to the actual head
      const k = (S.headScale || HEAD_SCALE) / 1.22, brow = headY(S) + 0.074 * (S.headScale || HEAD_SCALE);
      for (const P of headgear(S.headgear, hero)) parts.push(K.deform(P, (v) => [v[0] * k, brow + (v[1] - 1.805) * k, v[2] * k]));
    }
    return parts;
  }
  // A panel lying on the coat's front from y0 to y1, w0 / w1 half-widths: rows of quads following the chest.
  function panel(fx, y0, y1, w0, w1, col, rows) {
    const P = K.part(), c = K.C(col), n = rows;
    for (let i = 0; i <= n; i++) { const y = y0 + (y1 - y0) * i / n, w = w0 + (w1 - w0) * i / n; for (const z of [-w, 0, w]) K.vert(P, torsoXZ(y, z) + 0.003, y, z, c); }
    for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { const a = i * 3 + k, b = a + 1, d = a + 3, e = a + 4; P.t.push(a, d, e, a, e, b); }
    fixFront(P);
    return P;
  }
  function fixFront(P) { for (let k = 0; k < P.t.length; k += 3) { const a = [P.p[3 * P.t[k]], P.p[3 * P.t[k] + 1], P.p[3 * P.t[k] + 2]], b = [P.p[3 * P.t[k + 1]], P.p[3 * P.t[k + 1] + 1], P.p[3 * P.t[k + 1] + 2]], c = [P.p[3 * P.t[k + 2]], P.p[3 * P.t[k + 2] + 1], P.p[3 * P.t[k + 2] + 2]];
    if (V.cross(V.sub(b, a), V.sub(c, a))[0] < 0) { const t = P.t[k + 1]; P.t[k + 1] = P.t[k + 2]; P.t[k + 2] = t; } } }
  // A lapel on side s: a slab from the opening (inner z) to its outer point, given as [y, inner z, outer z].
  function lapel(fx, pts, s, col, piping, hero) {
    const P = K.part(), c = K.C(col), pc = piping ? K.C(piping) : c, t = 0.012;
    const rows = pts.map(([y, zi, zo]) => [K.vert(P, torsoXZ(y, zi) + t, y, s * zi, pc), K.vert(P, torsoXZ(y, zo) + t, y, s * zo, c), K.vert(P, torsoXZ(y, zo) - 0.004, y, s * (zo + 0.006), c)]);
    for (let i = 0; i < rows.length - 1; i++) { const [a, b, e] = rows[i], [d, f, g] = rows[i + 1]; P.t.push(a, d, f, a, f, b, b, f, g, b, g, e); }
    fixFront(P);
    const parts = [P];
    if (piping && hero && !BASE) parts.push(K.tube(pts.map(([y, zi]) => [torsoXZ(y, zi) + t + 0.003, y, s * zi]), 0.006, 3, { col: piping }));   // on the base body the lapel's inner edge carries the piping colour only (fewer white lines under the belts)
    return combine(parts);
  }
  function combine(list) { return K.combine(list); }
  function epaulette(E, s, hero) {
    // a domed pad on the shoulder, a crescent at its outer end and a fringe hanging over the top of the sleeve
    const out = [], ico = (r, c, pos) => K.paint(K.translate(K.scale(K.icosphere(0), r), pos), c);
    if (!hero) { out.push(ico([0.07, 0.035, 0.1], E.fringe || E.color, [0, SHOULDER_Y + 0.1, s * 0.2])); return out; }   // one oversized pad, in the colour that carries
    out.push(ico([0.065, 0.045, 0.11], E.color, [0, SHOULDER_Y + 0.105, s * 0.18]));
    out.push(ico([0.07, 0.028, 0.035], E.crescent || E.color, [0, SHOULDER_Y + 0.135, s * 0.25]));
    if (E.fringe) out.push(K.translate(lathe([[0.0, 0.075, 0.085], [-0.09, 0.1, 0.112]], hero ? 8 : 5, [E.fringe, K.mix(E.fringe, '#000000', 0.2)], 'none'), [0, SHOULDER_Y + 0.095, s * 0.265]));
    return out;
  }
  function sidearm(A, hero) {
    const out = [], hip = [-0.02, 0.93, -0.25], tilt = A.tilt || 0.45, len = A.length || 0.62;
    const dir = V.norm([-Math.sin(tilt), -Math.cos(tilt), -0.12]);
    if (A.type === 'briquet' || A.type === 'sabre') {
      // the scabbard, curved backwards a little (a briquet or sabre blade), wider front to back than across
      const bend = A.curve === undefined ? 0.05 : A.curve, sp = [0, 1, 2, 3].map((i) => { const t = i / 3; return V.add(V.add(hip, V.mul(dir, len * t)), [-bend * Math.sin(Math.PI * t * 0.9), 0, 0]); });
      out.push(K.tube(sp, (t) => [0.03 - 0.008 * t, 0.016 - 0.004 * t], hero ? 6 : 4, { capStart: true, capEnd: true, col: A.scabbard || '#1b1b1b', up: [1, 0, 0] }));
      if (A.chape && hero) out.push(orient(lathe([[0, 0.018, 0.032], [0.06, 0.016, 0.028]], 6, A.chape), V.add(sp[3], [0, 0, 0]), V.mul(dir, -1)));
      const grip = V.add(hip, V.mul(dir, -0.12));
      if (hero) out.push(orient(lathe([[0, 0.016, 0.016], [0.11, 0.015, 0.015]], 6, A.hilt || '#b08a3a'), hip, V.mul(dir, -1)));
      out.push(box(0.03, 0.03, 0.1, A.hilt || '#b08a3a', V.add(hip, V.mul(dir, -0.005)), [0, 0, tilt], 0.006));   // the guard
      if (A.knot && hero) {   // sword knot: a strap down from the hilt and a tassel
        const k0 = V.add(grip, [0.01, 0, -0.02]), k1 = V.add(k0, [0.04, -0.14, -0.015]);
        out.push(rod(k0, k1, 0.006, 0.006, 3, A.knot.strap || A.knot.color, A.knot.strap || A.knot.color));
        out.push(rod(k1, V.add(k1, [0.0, -0.075, 0]), 0.012, 0.026, hero ? 6 : 4, A.knot.color, A.knot.tip || A.knot.color));
      }
    }
    if (A.frog && hero) out.push(box(0.012, 0.1, 0.06, A.frog, V.add(hip, [0.03, -0.03, -0.012]), [0, 0, tilt], 0.003));
    return out;
  }
  function pack(Pk, hero) {
    const out = [], bx = torsoX(1.22, -1);
    out.push(box(0.24, 0.37, 0.5, Pk.color, [bx - 0.12, 1.19, 0], [0, 0, -0.04], 0.06));   // wide, with a deep bevel so it bows
    if (Pk.hide && hero) {   // calfskin: white patches on the brown flap (seeded, so every pack differs a little)
      const R = K.rng(Pk.hideSeed || 7);
      for (const [qy, qz] of [[1.28, -0.1], [1.3, 0.11], [1.1, 0.08], [1.08, -0.12], [1.19, 0.0]].slice(0, Pk.hidePatches || 4))   // separate blotches, never crossing
        out.push(blot(R, R.range(0.085, 0.115), R.range(0.07, 0.095), Pk.hide, [bx - 0.243 + (qy - 1.19) * 0.04, qy + R.range(-0.02, 0.02), qz * 1.2 + R.range(-0.02, 0.02)]));
      for (const s of [-1, 1]) out.push(blot(R, 0.06, 0.06, Pk.hide, [bx - 0.12, 1.22 + s * 0.04, s * 0.253], 'z'));   // a blotch on each side face
    } else if (Pk.hide) out.push(cube(0.006, 0.12, 0.2, K.mix(Pk.color, Pk.hide, 0.45), [bx - 0.213, 1.2, 0], [0, 0, -0.04]));
    if (Pk.roll) {   // the rolled greatcoat on top, its ends showing the spiral
      const r = K.tube([[bx - 0.12, 1.46, -0.28], [bx - 0.12, 1.435, 0], [bx - 0.12, 1.46, 0.28]], (t) => [0.07 + 0.012 * Math.sin(Math.PI * t), 0.068 + 0.01 * Math.sin(Math.PI * t)], hero ? 8 : 5, { capStart: true, capEnd: true, col: Pk.roll });
      out.push(r);
      if (Pk.rollStraps && hero) for (const z of [-0.13, 0.13]) out.push(K.tube([[bx - 0.12, 1.442, z - 0.015], [bx - 0.12, 1.442, z + 0.015]], () => [0.086, 0.083], 8, { col: Pk.rollStraps }));   // two straps round the sagging roll
    }
    if (Pk.straps && hero) for (const s of [-1, 1]) out.push(cube(0.01, 0.36, 0.035, Pk.straps, [bx - 0.214, 1.2, s * 0.11], [0, 0, -0.04]));   // two straps down the flap
    return out;
  }

  // ---------- limbs ----------
  function leg(S, hero) {
    const T = S.trousers;
    if (BASE) return [basePart(BASE.leg, () => T.color)];
    return [lathe([[0.02, 0.104, 0.11], [-0.2, 0.09, 0.096], [-0.36, 0.074, 0.076], [-KNEE - 0.03, 0.066, 0.07]], hero ? 8 : 5, T.color, 'none')]   // ends hidden by the skirt and the gaiter;
  }
  function shin(S, hero) {
    const G = S.gaiters || { color: S.trousers.color }, out = [];
    const top = G.height || 0.03;
    if (BASE) {   // the base shin painted: the gaiter up to just under the knee, the trousers above it, the shoe
      const gt = 0.025, x = BASE.shin, notch = (m) => G.notch && hero && m[0] > 0 && Math.abs(m[2]) < 0.02 && m[1] > gt - 0.05;   // the gaiter up to the knee
      out.push(basePart(x, (z, m) => (m[1] > gt || notch(m) ? S.trousers.color : G.color)));
      out.push(...shoe(S, hero));
      const r = ring(x, gt, /calf/, 0.006, 0.07);
      if (r) out.push(lathe([[gt - 0.06, r[1] + 0.004, r[2] + 0.004, r[3]], [gt, r[1] + 0.022, r[2] + 0.022, r[3]]], hero ? 6 : 5, G.color, 'none'));   // the gaiter's top flares a little: it reads as a boot
      if (G.piping && hero && r) out.push(lathe([[gt - 0.016, r[1] + 0.028, r[2] + 0.028, r[3]], [gt + 0.004, r[1] + 0.026, r[2] + 0.026, r[3]]], 8, G.piping, 'none'));
      if (G.notch && hero && r) out.push(K.translate(K.rotateAxis(cube(0.01, 0.06, 0.06, S.trousers.color, [0, 0, 0]), [1, 0, 0], Math.PI / 4), [r[3] + r[2] + 0.024, gt - 0.012, 0]));   // the heart-shaped notch
      if (G.tassel && hero && r) { const tc = G.tassel, fx0 = r[3] + r[2]; out.push(rod([fx0 + 0.004, gt - 0.01, 0], [fx0 + 0.014, gt - 0.11, 0], 0.014, 0.034, 6, tc, tc, 'point'));   // a tassel the size of a thumb
        if (G.tasselTop) out.push(cube(0.026, 0.022, 0.026, G.tasselTop, [fx0, gt + 0.002, 0])); }
      return out;
    }
    out.push(lathe([[0.03, 0.074, 0.078], [-0.12, 0.072, 0.08, 0.005], [-0.3, 0.06, 0.062], [-0.39, 0.058, 0.06]], hero ? 8 : 5, G.color, 'none'));   // ends hidden by the thigh and the shoe
    if (G.notch && hero) out.push(box(0.01, 0.06, 0.03, S.trousers.color, [0.082, -0.0, 0], null, 0.003));   // the heart-shaped notch at the front
    if (G.piping && hero) out.push(lathe([[top - 0.004, 0.077, 0.081], [top + 0.006, 0.077, 0.081]], 8, G.piping, 'none'));
    if (G.tassel && hero) { const tc = G.tassel; out.push(rod([0.083, 0.02, 0], [0.09, -0.06, 0], 0.01, 0.024, 6, tc, tc, 'point'));
      if (G.tasselTop) out.push(cube(0.026, 0.022, 0.026, G.tasselTop, [0.085, 0.022, 0])); }
    out.push(...shoe(S, hero));
    return out;
  }
  function shoe(S, hero) {   // the shoe: a wedge (crowd) or a loft heel to toe (hero), longer to the front
    if (!hero) return [cube(0.3, 0.085, 0.12, S.shoes || '#1b1a19', [0.055, -0.38, 0])];
    const sh = lathe([[-0.09, 0.05, 0.04], [-0.02, 0.062, 0.046], [0.12, 0.06, 0.036, 0.006], [0.2, 0.026, 0.016, 0.012]], 6, S.shoes || '#1b1a19');   // tapering to the toe
    K.rotateAxis(sh, [0, 0, 1], -Math.PI / 2); return [K.translate(sh, [0, -0.375, 0])];
  }
  function arm(S, hero) {
    const C = S.coat, out = [];
    if (BASE) {   // the base arm painted: the sleeve, the cuff (pointed: rising on the front), the hand; a piping ring
      const cf = C.cuffs || {}, x = BASE.arm, cy = -0.47, rise = (xx) => (cf.pointed ? 0.07 * Math.max(0, xx / 0.05) ** 2 : 0);
      out.push(basePart(x, (z, m) => (/hand|index|middle|ring|pinky|thumb/.test(z) ? S.skin : m[1] < cy + rise(m[0]) ? cf.color || C.color : C.color)));
      const r = ring(x, cy, /lowerarm/, 0.004, 0.06);
      if (cf.piping && hero && r) { const pts = []; for (let i = 0; i <= 6; i++) { const a = 2 * Math.PI * i / 6, xx = r[3] + Math.cos(a) * r[2], zz = Math.sin(a) * r[1]; pts.push([xx, cy + rise(xx), zz]); } out.push(K.tube(pts, 0.006, 3, { col: cf.piping })); }
      if (cf.flap && hero && r) for (const z of [-r[1], r[1]]) out.push(box(0.035, 0.075, 0.012, cf.flap, [r[3], cy - 0.04, z], null, 0.004));
      out.push(...mittHand(S, hero));
      return out;
    }
    out.push(lathe([[0.03, 0.078, 0.08], [-0.14, 0.074, 0.076], [-0.3, 0.06, 0.063], [-0.46, 0.054, 0.056]], hero ? 8 : 5, C.color, 'none'));   // ends hidden by the shoulder and the cuff
    const cf = C.cuffs || {};
    // the cuff; a pointed cuff (light infantry) rises to a point on the front of the forearm
    const rise = (x) => (cf.pointed ? 0.07 * Math.max(0, x / 0.064) ** 2 : 0);
    const cuff = lathe([[-0.535, 0.062, 0.064], [-0.45, 0.062, 0.064]], hero ? 8 : 5, cf.color || C.color, 'none');
    out.push(K.deform(cuff, (v) => (v[1] > -0.46 ? [v[0], v[1] + rise(v[0]), v[2]] : v)));
    if (cf.piping && hero) {
      const pts = []; for (let i = 0; i <= 12; i++) { const a = 2 * Math.PI * i / 12, x = Math.cos(a) * 0.066, z = Math.sin(a) * 0.064; pts.push([x, -0.448 + rise(x), z]); }
      out.push(K.tube(pts, 0.006, 3, { col: cf.piping }));
    }
    if (cf.flap && hero) for (const z of [-0.066, 0.066]) out.push(box(0.035, 0.075, 0.012, cf.flap, [0.0, -0.49, z], null, 0.004));
    out.push(...mittHand(S, hero));
    return out;
  }
  // the hand: a mitten of a few planes, a little larger than life, and a thumb
  function mittHand(S, hero) {
    const mitt = [[-0.555, 0.04, 0.034], [-0.6, 0.05, 0.04, 0.006], [-0.65, 0.047, 0.037, 0.012], [-0.695, 0.028, 0.024, 0.014]], out = [];
    out.push(lathe(hero ? mitt : [mitt[0], mitt[2], mitt[3]], hero ? 6 : 4, S.skin, 'bottom'));   // a mitt, tapering to the fingers
    if (hero) out.push(box(0.025, 0.045, 0.025, S.skin, [0.03, -ARM_L + 0.04, -0.045], [0.3, 0, 0], 0.006));   // thumb
    return out;
  }
  function musket(M, hero) {
    const out = [], wood = M.wood || '#6b4424', iron = M.iron || '#8f979f';
    // the stock: butt, wrist and fore-stock as one profiled tube along +Y
    const prof = hero ? K.rectProfile(1, 1, 0.25) : [[1, -1], [1, 1], [-1, 1], [-1, -1]];
    const sp = [[0, 0, 0], [0.01, 0.16, 0], [0.0, 0.33, 0], [0.0, 0.5, 0], [0.005, 1.25, 0]], sr = [[0.022, 0.07], [0.02, 0.055], [0.018, 0.028], [0.019, 0.026], [0.016, 0.02]], keep = hero ? [0, 1, 2, 3, 4] : [0, 2, 4];
    out.push(K.tube(keep.map((i) => sp[i]), keep.map((i) => sr[i]), prof, { capStart: true, capEnd: true, col: K.mix(wood, '#000000', 0.15), colEnd: wood, up: [1, 0, 0] }));
    out.push(K.tube([[0.02, 0.42, 0], [0.02, 1.42, 0]], 0.011, hero ? 6 : 3, { capStart: hero, capEnd: true, col: iron }));   // barrel
    if (hero) for (const y of [0.75, 1.0, 1.23]) out.push(K.tube([[0.015, y, 0], [0.015, y + 0.025, 0]], () => [0.024, 0.03], 6, { col: M.bands || iron }));
    out.push(box(0.03, 0.06, 0.028, iron, [0.025, 0.45, 0.02], null, 0.006));   // lock
    if (M.bayonet) out.push(K.tube([[0.04, 1.38, 0], [0.042, 1.72, 0]], (t) => 0.008 * (1 - 0.8 * t), 3, { capStart: true, capEnd: 'point', col: M.bayonet }));
    if (M.sling && hero) out.push(K.tube([[-0.025, 0.25, 0], [-0.06, 0.7, 0], [-0.03, 1.12, 0]], () => [0.004, 0.016], [[1, -1], [1, 1], [-1, 1], [-1, -1]], { col: M.sling, up: [1, 0, 0] }));
    return out;
  }

  // ---------- build ----------
  // Shade a piece: darker low down (grime, ambient occlusion under the coat), so the flat facets keep some depth.
  function finish(parts, opts) {
    const P = K.combine(parts.filter(Boolean));
    if (opts && opts.ground !== undefined) K.bakeAO(P, { ground: opts.ground, groundReach: 0.35, strength: 0.4, spheres: opts.spheres || [] });
    return K.geometry(P, { facet: 0.025, seed: 3 });
  }
  // Ambient occlusion baked into the creases: under the headgear's brim, the armpits, under the chin, the crotch.
  const CREASES = [{ c: [0.02, 1.87, 0], r: 0.12 }, { c: [0, 1.3, 0.26], r: 0.06 }, { c: [0, 1.3, -0.26], r: 0.06 }, { c: [0.1, 1.6, 0], r: 0.045 }, { c: [0, 0.72, 0], r: 0.08 }];
  function build(spec, lod, opts) {
    const hero = lod !== 'crowd', S = spec; HERO = hero;
    BASE = null; if (!(opts && opts.base === false) && spec.base !== false) setBase(hero ? 'hero' : 'crowd');
    const g = {
      body: finish(body(S, hero), { ground: 0, spheres: BASE ? [{ c: [BHEAD.cx - 0.02, BHEAD.brow + 0.1, 0], r: 0.1 }, CREASES[1], CREASES[2], { c: [BHEAD.front - 0.05, BHEAD.chin - 0.01, 0], r: 0.035 }, CREASES[4]] : CREASES }),
      leg: finish(leg(S, hero)),
      shin: finish(shin(S, hero), { ground: -0.42 }),
      arm: finish(arm(S, hero)),
      musket: S.musket ? finish(musket(S.musket, hero)) : null,
    };
    HERO = true; BASE = null;
    g.triangles = stats(g);
    return g;
  }
  // Triangles of one whole figure: body + 2 legs + 2 shins + 2 arms + musket.
  function stats(g) { const t = (x) => (x ? x.userData.triangles : 0); return { body: t(g.body), leg: t(g.leg), shin: t(g.shin), arm: t(g.arm), musket: t(g.musket), figure: t(g.body) + 2 * (t(g.leg) + t(g.shin) + t(g.arm)) + t(g.musket) }; }

  // Assemble a standing figure (for lookdev and previews) as a THREE.Group with the rig's pivots.
  // pose: 'attention' (arms down, musket at the order), 'shoulder' (musket on the left shoulder).
  function assemble(g, mat, pose) {
    const G = new THREE.Group(), add = (geo, p, r) => { if (!geo) return null; const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; if (p) m.position.set(...p); if (r) m.rotation.set(...r); G.add(m); return m; };
    add(g.body);
    for (const s of [-1, 1]) {
      const th = add(g.leg, [0, HIP, s * 0.115], pose === 'rest' ? [-s * 0.05, s * (s > 0 ? 0.3 : 0.15), 0] : null);
      const sh = new THREE.Mesh(g.shin, mat); sh.castShadow = sh.receiveShadow = true; sh.position.set(0, -KNEE, 0); th.add(sh);
    }
    if (pose === 'shoulder') {
      add(g.arm, [0, SHOULDER_Y, SHOULDER_Z], [0.12, 0, 0.05]);                     // right arm hanging
      add(g.arm, [0, SHOULDER_Y, -SHOULDER_Z], [-0.25, 0, 1.15]);                    // left arm bent up to hold the butt
      add(g.musket, [0.16, 0.92, -0.3], [-0.12, 0, -0.16]);
    } else if (pose === 'rest') {   // at ease: feet apart and turned out, the free arm relaxed away from the body
      add(g.arm, [0, SHOULDER_Y, SHOULDER_Z], [-0.13, 0, 0.16]);
      add(g.arm, [0, SHOULDER_Y, -SHOULDER_Z], [0.12, 0, 0.1]);
      add(g.musket, [0.085, 0.0, 0.315], [0, 0, 0.0]);
    } else {
      add(g.arm, [0, SHOULDER_Y, SHOULDER_Z], [-0.13, 0, 0.16]);                    // right hand on the musket, at the order
      add(g.arm, [0, SHOULDER_Y, -SHOULDER_Z], [0.07, 0, 0.02]);
      add(g.musket, [0.085, 0.0, 0.315], [0, 0, 0.0]);
    }
    return G;
  }

  // ---------- specs ----------
  const SPECS = {
    // Chasseur of the 9e régiment d'infanterie légère, 1809, after the owner's reference sheet
    // (~/Personal/9e/generations/refs/9e_chasseur-final4-padded.png) and web3d.js CH (the colours the game already uses).
    chasseur9e: {
      name: '9e légère, chasseur (1809)', skin: '#e8b994', hair: '#4a3324', face: {},
      headgear: { type: 'shako', color: '#17171b', top: '#141416', band: '#202024', peak: '#121214', height: 0.17, rBottom: 0.106, rTop: 0.124,
        plate: { shape: 'lozenge', color: '#c9a23a' }, cockade: ['#1f3f9a', '#f2f2f2', '#c2262d'], cords: '#eef0f2',
        plume: { colors: ['#2f8a3a', '#2f8a3a', '#d0262d'], split: [0.45, 0.8, 1], length: 0.25, radius: 0.058 } },
      coat: { color: '#1f2f6b', collar: '#c2262d', collarPiping: '#f1efe8', lapels: '#1f2f6b', piping: '#f1efe8', buttons: '#e3e5e8',
        cuffs: { color: '#1f2f6b', piping: '#f1efe8', pointed: true }, tails: 'short', turnbacks: '#f1efe8', tailBadge: '#2f8a3a',   // pointed blue cuffs as on the sheet (the web game draws them red)
        epaulettes: { color: '#2f8a3a', crescent: '#c2262d', fringe: '#2f8a3a' } },
      waistcoat: '#fbfaf5', waistcoatButtons: '#e6e7ea',
      trousers: { color: '#1f2f6b' },
      gaiters: { color: '#1c1c1f', piping: '#f1efe8', notch: true, tassel: '#2f8a3a', tasselTop: '#c2262d' }, shoes: '#18181a',
      belts: { color: '#ebe4d2', cross: true, width: 0.06 },   // buff, a little warmer than the waistcoat so the X reads on it
      cartridgeBox: { color: '#17171a', badge: '#c9a23a' },
      sidearm: { type: 'briquet', scabbard: '#1b1b1b', chape: '#b08a3a', hilt: '#b8913c', length: 0.6, tilt: 0.5, knot: { color: '#2f8a3a', strap: '#2f8a3a', tip: '#c2262d' }, frog: '#f4f1e6' },
      pack: { color: '#7a4a2a', hide: '#ece8de', hidePatches: 5, roll: '#8d8f96', rollStraps: '#f4f1e6', straps: '#f4f1e6' },   // white calfskin with brown blotches, as on the sheet
      musket: { wood: '#6b4424', iron: '#9aa2ab', bands: '#9aa2ab', bayonet: '#dfe4ea', sling: '#f4f1e6' },
    },
    // Austrian German line fusilier, 1809, after ~/Personal/9e/generations/refs/9e_austrian-* and web3d.js UNIFORM.au (the
    // colours the game already uses for the Austrians). Written as a spec only: no code was added for it.
    austrianFusilier: {
      name: 'Austrian line fusilier (1809)', skin: '#e2b08c', hair: '#8a8580', face: { moustache: '#3a2a1e', sideHair: true },
      headgear: { type: 'helmet', color: '#1b1a18', peak: '#141312', plate: { color: '#c9a23a' }, crest: '#1b1a18', comb: '#e3bf3a' },   // black wool crest over yellow (UNIFORM.au: plume yellow and black),
      coat: { color: '#efeee6', collar: '#8fb6d8', buttonRow: '#e3e5e8', cuffs: { color: '#8fb6d8' }, tails: 'short', turnbacks: '#8fb6d8', turnbackWidth: 0.07,
        shoulderStraps: '#efeee6' },
      trousers: { color: '#e9e7de' },
      gaiters: { color: '#1c1b1a' }, shoes: '#18181a',
      belts: { color: '#e4e0d2', cross: true, width: 0.065 },
      cartridgeBox: { color: '#1c1a18' },
      sidearm: { type: 'sabre', scabbard: '#1b1b1b', chape: '#b08a3a', hilt: '#b8913c', length: 0.72, tilt: 0.35, frog: '#e4e0d2' },
      pack: { color: '#7a4a2a', hide: '#ece8de', hidePatches: 5, hideSeed: 11, roll: '#8d8f96', rollStraps: '#e4e0d2', straps: '#e4e0d2' },
      musket: { wood: '#6b4424', iron: '#9aa2ab', bands: '#c9a23a', bayonet: '#dfe4ea', sling: '#e4e0d2' },
    },
  };

  window.LPF = { version: '0.1.0', build, assemble, stats, SPECS, rig: { HIP, KNEE, SHOULDER_Y, SHOULDER_Z, ARM_L, hipZ: 0.115, shinLen: 0.42 }, torsoX };
})();

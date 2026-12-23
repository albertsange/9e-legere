// 9e Simulator · web3d prototype: the forms of the trees (view only, 23 December 2026).
// Owner, 23 December 2026: «no m'agraden els arbres, els vull més detallats, ara són boles amb punxes, vull formes més
// orgàniques, però mantenint el low poly». No tree is a stack of balls any more. A broad-leaved tree grows a skeleton (a
// flared trunk, limbs that bend up and out, twigs) towards points spread through the crown's own outline, and carries at
// each twig's end a mass of leaves; all the masses are one field, melted together and roughened by noise, and that field
// is meshed as one continuous, faceted surface (surface nets), with its hollows, its overhangs and the limbs seen through
// the gaps. Weeping willows and birches hang strands of leaves; the spruce wears tiers of drooping boughs.
//   V3D_TREES.make(kind, seed, q) -> { parts, leaves }   q: 0 near, 1 the shadow's shape, 2 far
// Every level of detail samples the same field, coarser, so that a tree keeps its outline when it changes over.
// flora.js (kitTrees, hedgeClump) turns the parts into geometries; the parts are lowpoly-kit.js's {p, t, c}.
(() => {
  'use strict';
  const L = window.LPK; if (!L) return;
  const V = L.V, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

  // ---------- a mass of leaves: a field of soft ellipsoids, meshed by surface nets ----------
  // B: [{ c, r, sy }] (sy: height against width); o: { cell, k (how far the masses melt), amp and freq (the noise) }
  function mass(B, seed, o = {}) {
    const h = o.cell || 0.36, k = o.k || 0.16, amp = o.amp === undefined ? 0.17 : o.amp, fr = o.freq || 1.5, n1 = L.noise3(L.hashSeed(seed, 501)), n2 = L.noise3(L.hashSeed(seed, 502));
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (const b of B) { const e = [b.r, b.r * (b.sy || 0.8), b.r]; for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], b.c[a] - e[a] - amp - h * 2); hi[a] = Math.max(hi[a], b.c[a] + e[a] + amp + h * 2); } }
    const N = [0, 1, 2].map(a => Math.ceil((hi[a] - lo[a]) / h) + 1), id = (x, y, z) => x + N[0] * (y + N[1] * z), F = new Float32Array(N[0] * N[1] * N[2]).fill(9), W = new Int16Array(F.length);
    B.forEach((b, bi) => {
      const sy = b.sy || 0.8, e = [b.r + 0.6, b.r * sy + 0.6, b.r + 0.6], i0 = [], i1 = [];
      for (let a = 0; a < 3; a++) { i0[a] = Math.max(0, Math.floor((b.c[a] - e[a] - lo[a]) / h)); i1[a] = Math.min(N[a] - 1, Math.ceil((b.c[a] + e[a] - lo[a]) / h)); }
      for (let z = i0[2]; z <= i1[2]; z++) for (let y = i0[1]; y <= i1[1]; y++) for (let x = i0[0]; x <= i1[0]; x++) {
        const dy0 = lo[1] + y * h - b.c[1], dy = dy0 / (dy0 < 0 ? sy * 0.72 : sy), d = Math.hypot(lo[0] + x * h - b.c[0], dy, lo[2] + z * h - b.c[2]) - b.r, i = id(x, y, z), f = F[i];   // flatter underneath
        if (d < f) W[i] = bi;
        const q = clamp(0.5 + 0.5 * (f - d) / k); F[i] = f * (1 - q) + d * q - k * q * (1 - q);
      }
    });
    if (amp) for (let z = 0; z < N[2]; z++) for (let y = 0; y < N[1]; y++) for (let x = 0; x < N[0]; x++) { const i = id(x, y, z); if (F[i] > 1) continue;
      const X = lo[0] + x * h, Y = lo[1] + y * h, Z = lo[2] + z * h; F[i] += amp * (n1(X * fr, Y * fr, Z * fr) + 0.55 * n2(X * fr * 2.3, Y * fr * 2.3, Z * fr * 2.3)); }
    const P = L.part(), at = new Int32Array(F.length).fill(-1), own = [];
    const C8 = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    const jr = L.rng(L.hashSeed(seed, 503));
    for (let z = 0; z < N[2] - 1; z++) for (let y = 0; y < N[1] - 1; y++) for (let x = 0; x < N[0] - 1; x++) {
      const v = C8.map(c => F[id(x + c[0], y + c[1], z + c[2])]); let s = 0; for (const f of v) if (f < 0) s++; if (!s || s === 8) continue;
      let a = 0, b = 0, c = 0, m = 0; for (const [p, q] of E) if ((v[p] < 0) !== (v[q] < 0)) { const t = v[p] / (v[p] - v[q]); a += C8[p][0] + (C8[q][0] - C8[p][0]) * t; b += C8[p][1] + (C8[q][1] - C8[p][1]) * t; c += C8[p][2] + (C8[q][2] - C8[p][2]) * t; m++; }
      const J = o.jit === undefined ? 0.34 : o.jit;                               // off the grid, so that no row of the lattice is seen
      at[id(x, y, z)] = L.vert(P, lo[0] + (x + a / m + (jr() - 0.5) * J) * h, lo[1] + (y + b / m + (jr() - 0.5) * J) * h, lo[2] + (z + c / m + (jr() - 0.5) * J) * h); own.push(W[id(x, y, z)]);
    }
    const quad = (a, b, c, d, fl) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; const s = jr() < 0.5; const t = s ? [a, b, c, a, c, d] : [b, c, d, b, d, a]; for (let i = 0; i < 6; i += 3) fl ? P.t.push(t[i], t[i + 2], t[i + 1]) : P.t.push(t[i], t[i + 1], t[i + 2]); };
    for (let z = 1; z < N[2] - 1; z++) for (let y = 1; y < N[1] - 1; y++) for (let x = 1; x < N[0] - 1; x++) {
      const f = F[id(x, y, z)] < 0;
      if (f !== F[id(x + 1, y, z)] < 0) quad(at[id(x, y - 1, z - 1)], at[id(x, y, z - 1)], at[id(x, y, z)], at[id(x, y - 1, z)], !f);
      if (f !== F[id(x, y + 1, z)] < 0) quad(at[id(x - 1, y, z - 1)], at[id(x - 1, y, z)], at[id(x, y, z)], at[id(x, y, z - 1)], !f);
      if (f !== F[id(x, y, z + 1)] < 0) quad(at[id(x - 1, y - 1, z)], at[id(x, y - 1, z)], at[id(x, y, z)], at[id(x - 1, y, z)], !f);
    }
    P.own = own; return P;
  }
  // The colour of the leaves: lit warm on top, cool and dark underneath and in the hollows towards the bole; each mass
  // its own green. env: the crown's centre and half sizes.
  function dye(P, pal, env, seed) {
    const C = pal.map(h => L.C(h)), n = norms(P), R = L.rng(L.hashSeed(seed, 510)), hue = Array.from({ length: 80 }, () => R.range(-1, 1)), c = L.C('#000000').clone();
    for (let i = 0; i < P.p.length / 3; i++) {
      const x = P.p[3 * i] - env.c[0], y = P.p[3 * i + 1] - env.c[1], z = P.p[3 * i + 2] - env.c[2], out = Math.hypot(x / env.r[0], y / env.r[1], z / env.r[2]), up = n[3 * i + 1], q = hue[(P.own ? P.own[i] : 0) % 80];
      const t = clamp(0.36 + up * 0.42 + y / env.r[1] * 0.2 + q * 0.09);
      c.copy(C[0]).lerp(C[1], clamp(t * 2)).lerp(C[2], clamp(t * 2 - 1) * 0.8).multiplyScalar((0.62 + 0.4 * clamp((out - 0.35) / 0.55)) * (1 + q * 0.07));
      P.c[3 * i] = c.r; P.c[3 * i + 1] = c.g; P.c[3 * i + 2] = c.b;
    }
    return P;
  }
  // Leaves on the skin of a mass: folded leaves (two faces) that lie along the surface and droop over its edge, each a
  // little lighter or darker than what it covers, so that the skin reads as foliage and its outline is broken softly.
  function leafage(P, count, size, pal, env, seed) {
    const n = norms(P), R = L.rng(L.hashSeed(seed, 530)), Q = L.part(), N = P.t.length / 3, C = pal.map(h => L.C(h)), c = C[0].clone(), g = i => [P.p[3 * i], P.p[3 * i + 1], P.p[3 * i + 2]];
    for (let j = 0, k = 0; j < count * 6 && k < count; j++) {
      const t = 3 * Math.floor(R() * N), i = P.t[t], a = g(i), b = g(P.t[t + 1]), d = g(P.t[t + 2]), p = V.mul(V.add(a, V.add(b, d)), 1 / 3), u = [n[3 * i], n[3 * i + 1], n[3 * i + 2]];
      const o = Math.hypot((p[0] - env.c[0]) / env.r[0], (p[1] - env.c[1]) / env.r[1], (p[2] - env.c[2]) / env.r[2]); if (o < 0.62 || u[1] < -0.45) continue; k++;
      let f = V.add(V.mul(V.sub(V.mul([0, -1, 0], 1), V.mul(u, -u[1])), 0.75), V.mul(V.norm([R.range(-1, 1), R.range(-0.4, 0.4), R.range(-1, 1)]), 0.55)); f = V.norm(V.sub(f, V.mul(u, V.dot(f, u) - 0.16)));
      const s = V.norm(V.cross(u, f)), l = size * R.range(0.8, 1.3), w = l * R.range(0.34, 0.46), q0 = V.add(p, V.mul(u, 0.03)), tip = V.add(V.add(q0, V.mul(f, l)), V.mul(u, 0.05)), mid = V.add(q0, V.add(V.mul(f, l * 0.45), V.mul(u, l * 0.2)));
      const y = clamp(0.4 + u[1] * 0.4 + (p[1] - env.c[1]) / env.r[1] * 0.2), v = R.range(0.84, 1.16); c.copy(C[0]).lerp(C[1], clamp(y * 2)).lerp(C[2], clamp(y * 2 - 1)).multiplyScalar(v * (0.74 + 0.28 * clamp((o - 0.5) / 0.4)));
      const c2 = c.clone().multiplyScalar(0.88), A = [q0, V.add(mid, V.mul(s, w)), tip, V.sub(mid, V.mul(s, w))].map((z, i) => L.vert(Q, ...z, i === 0 ? c2 : c)); Q.t.push(A[0], A[2], A[1], A[0], A[3], A[2]);
    }
    return Q;
  }
  function norms(P) {
    const n = new Float32Array(P.p.length), g = i => [P.p[3 * i], P.p[3 * i + 1], P.p[3 * i + 2]];
    for (let k = 0; k < P.t.length; k += 3) { const I = [P.t[k], P.t[k + 1], P.t[k + 2]], [a, b, c] = I.map(g), f = V.cross(V.sub(b, a), V.sub(c, a)); for (const i of I) for (let j = 0; j < 3; j++) n[3 * i + j] += f[j]; }
    for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; }
    return n;
  }
  // a limb that leaves its parent sideways and bends up to its end
  function limb(a, b, r0, r1, sides, bark, seed, sag = 0.18) {
    const d = V.sub(b, a), l = V.len(d), R = L.rng(seed), w = l * 0.09, m1 = V.add(V.lerp(a, b, 0.36), [R.range(-w, w), -l * sag * 0.8, R.range(-w, w)]), m2 = V.add(V.lerp(a, b, 0.7), [R.range(-w, w), -l * sag * 0.6, R.range(-w, w)]);
    return { P: L.tube([a, m1, m2, b], [r0, r0 * 0.74 + r1 * 0.26, r0 * 0.42 + r1 * 0.58, r1], sides, { capEnd: true, col: bark[0], colEnd: bark[1], seed, wobble: 0.1 }), mid: [m1, m2], r: [r0 * 0.7, r0 * 0.45 + r1 * 0.5] };
  }

  // ---------- the broad-leaved tree ----------
  // o: H (height), rx (the crown's half width), y0 (where the crown begins, of H), bole (radius), limbs, tips, tr (the
  // size of a leaf mass), sy (its height against its width), top (the crown's shape: < 1 pointed, > 1 broad above),
  // low (how far down the masses go round the sides, -1 to 1), gap (the share of masses left out), leaf, bark
  function broad(o, seed, q) {
    const R = L.rng(seed), H = o.H * R.range(0.95, 1.05), yb = H * o.y0, cy = (H + yb) / 2, ry = (H - yb) / 2, rx = o.rx, a0 = R.range(0, 6.28), wood = [], B = [];
    const lean = [Math.cos(a0) * 0.05 * H * (o.lean || 0.5), 0, Math.sin(a0) * 0.05 * H * (o.lean || 0.5)], fy = yb + ry * (o.fork || 0.35), S = q ? 4 : 7;
    const spine = t => [lean[0] * Math.sin(t * 2.4), t * fy, lean[2] * Math.sin(t * 2.4)];
    const T = L.tube([[0, -0.2, 0], [0, H * 0.03, 0], spine(0.22), spine(0.6), spine(1)], [o.bole * 1.75, o.bole * 1.28, o.bole, o.bole * 0.82, o.bole * 0.6], S, { capEnd: true, col: o.bark[0], colEnd: o.bark[1], seed, wobble: q ? 0 : 0.14 });
    if (!q) { const lob = R.int(3, 5), ph = R.range(0, 6.28); L.deform(T, v => { if (v[1] > 0.4) return v; const f = 1 + 0.32 * (0.4 - Math.max(0, v[1])) / 0.4 * Math.max(0, Math.cos(Math.atan2(v[2], v[0]) * lob + ph)); return [v[0] * f, v[1], v[2] * f]; }); }   // its roots
    if (o.marks && !q) birchMarks(T, R, spine, o.bole);
    wood.push(T);
    const top = spine(1), arms = [];
    for (let i = 0; i < o.limbs; i++) {                                           // the limbs, round the bole and up it
      const a = a0 + i * 2.39996 + R.range(-0.3, 0.3), t = 0.55 + 0.45 * (i + 0.5) / o.limbs, el = -0.15 + 0.75 * i / o.limbs, s = spine(t), prof = Math.sqrt(1 - el * el);
      const e = [s[0] + Math.cos(a) * rx * 0.52 * prof, Math.max(s[1] + 0.4, cy + ry * el), s[2] + Math.sin(a) * rx * 0.52 * prof], A = limb(V.sub(s, [0, 0.1, 0]), e, o.bole * 0.5, o.bole * 0.12, q ? 3 : 5, o.bark, L.hashSeed(seed, 20 + i));
      if (q < 2) wood.push(A.P); arms.push(e, A.mid[1]);
    }
    arms.push(top);
    const n = o.tips, lo = o.low === undefined ? -0.62 : o.low, ph = R.range(0, 6.28);
    for (let i = 0; i < n; i++) {                                                 // the masses of leaves, on the crown's outline
      const y = lo + (0.97 - lo) * (i + 0.5) / n, a = ph + i * 2.39996 + R.range(-0.32, 0.32), w = Math.pow(Math.max(0.05, 1 - y * y), 0.5) * (y > 0 ? 1 - (1 - (o.top || 1)) * y : 1), k = 0.78 * R.range(0.82, 1.1);
      const lack = R() < (o.gap || 0) && y < 0.6, r = o.tr * R.range(0.78, 1.2) * (1 - 0.18 * Math.max(0, y)), c = [top[0] * 0.8 + Math.cos(a) * rx * w * k, cy + y * ry * 0.82, top[2] * 0.8 + Math.sin(a) * rx * w * k];
      const side = [R(), R(), R(), R(), R(), R()]; if (lack) continue;
      B.push({ c, r, sy: (o.sy || 0.78) * R.range(0.88, 1.12) });
      for (let j = 0; j < (q ? 1 : 2); j++) { const b = a + (j ? 1 : -1) * (0.8 + side[j]); B.push({ c: V.add(c, [Math.cos(b) * r * 0.72, (side[j + 2] - 0.62) * r * 0.9, Math.sin(b) * r * 0.72]), r: r * (0.5 + side[j + 4] * 0.22), sy: (o.sy || 0.78) }); }   // two lesser ones by it
      if (!q) { let m = arms[0], md = 1e9; for (const A of arms) { const d = V.len(V.sub(A, c)) + (A[1] > c[1] ? 0.8 : 0); if (d < md) { md = d; m = A; } } if (y < 0.55) wood.push(limb(m, V.add(c, [0, -r * 0.1, 0]), o.bole * 0.2, o.bole * 0.07, 3, [o.bark[1], o.bark[1]], L.hashSeed(seed, 60 + i), 0.1).P); }
    }
    if (!o.marks) B.push({ c: [top[0] * 0.8, cy + ry * 0.42, top[2] * 0.8], r: rx * 0.44, sy: Math.min(0.95, ry / rx * 0.8) });   // the crown's top closes over its heart (the game's camera looks down on it)
    if (!o.marks && q < 2) B.push({ c: [top[0] * 0.8, cy + ry * 0.1, top[2] * 0.8], r: rx * 0.5, sy: Math.min(1.2, ry / rx * 0.85) });   // and its heart: no crown is a ring one can see through
    if (!o.marks) {                                                             // the hollow the spiral of masses leaves in the middle, seen from above as a dark hole in every crown (23 December 2026): uneven masses a little under the outline fill it
      const RL = L.rng(L.hashSeed(seed, 77)), a1 = RL.range(0, 6.28), pt = (d, a, u) => [top[0] * 0.8 + Math.cos(a) * d * rx, cy + ry * u, top[2] * 0.8 + Math.sin(a) * d * rx];
      B.push({ c: pt(0.06, a1, 0.62), r: o.tr * 0.95, sy: 0.8 });
      for (let i = 0; i < 6; i++) B.push({ c: pt(RL.range(0.27, 0.38), a1 + (i + RL.range(-0.2, 0.2)) * 1.047, RL.range(0.38, 0.56)), r: Math.max(o.tr * 0.8, rx * 0.26) * RL.range(0.9, 1.12), sy: 0.85 });
    }
    for (let i = 0; i < (o.core || 0); i++) { const a = R.range(0, 6.28), d = R.range(0.1, 0.35) * rx; B.push({ c: [top[0] + Math.cos(a) * d, cy + ry * R.range(-0.05, 0.6), top[2] + Math.sin(a) * d], r: rx * R.range(0.3, 0.4), sy: 0.9 }); }
    if (q === 2) {                                                                // far off: the masses swell and a heart fills the crown, down to the bole, so that the coarse mesh neither tears nor floats
      for (const b of B) b.r *= o.marks ? 1.55 : 1.16;
      B.push({ c: [top[0] * 0.8, cy + ry * 0.08, top[2] * 0.8], r: rx * 0.6, sy: Math.min(1.5, ry / rx * 1.05) }, { c: [top[0] * 0.9, (fy + cy) / 2 - ry * 0.12, top[2] * 0.9], r: rx * 0.34, sy: 1.2 });
    }
    const env = { c: [top[0] * 0.8, cy, top[2] * 0.8], r: [rx, ry, rx] };
    const Lv = mass(B, seed, { cell: (o.cell || 0.5) * [1, 1.6, 3.0][q], amp: [o.amp === undefined ? 0.2 : o.amp, 0.14, 0.05][q], k: [0.14, 0.2, 0.4][q], freq: o.freq || 1.5 });
    dye(Lv, o.leaf, env, seed); if (!q) L.append(Lv, leafage(Lv, o.lv === undefined ? 190 : o.lv, o.ls || 0.46, o.leaf, env, seed));
    const W = L.combine(wood); L.bakeAO(W, { spheres: B.filter((b, i) => i % 3 === 0).map(b => ({ c: b.c, r: b.r * 0.8 })), ground: 0, groundReach: 0.5, strength: 0.5, min: 0.45 });
    return { parts: [W, Lv], wood: W, leaves: Lv, B, env, R, top };
  }
  function birchMarks(T, R, spine, r) {                                           // the dark bands of a birch's bark
    for (let i = 0; i < 7; i++) { const t = 0.12 + i * 0.12 + R.range(-0.03, 0.03), p = spine(t), a = R.range(0, 6.28), P = L.tube([[p[0], p[1], p[2]], [p[0], p[1] + 0.06, p[2]]], [r * 1.12 * (1 - t * 0.25), r * 1.12 * (1 - t * 0.25)], 7, { col: '#4a453f', colEnd: '#4a453f' });
      P.t.length = 18; L.rotateAxis(P, [0, 1, 0], a, p); L.append(T, P); }
  }
  // ---------- hanging strands: a thread bends out and falls, with leaves on either side of it ----------
  function strands(list, pal, seed, o = {}) {
    const P = L.part(), R = L.rng(L.hashSeed(seed, 520)), C = pal.map(h => L.C(h)), c = L.C('#000000').clone();
    for (const s of list) {
      const n = s.n || 7, a = s.a, ca = Math.cos(a), sa = Math.sin(a), hue = R.range(0.86, 1.12);
      for (let i = 0; i < n; i++) {
        const t = (i + 0.3) / n, y = s.p[1] - s.len * t, r = s.out * Math.sin(Math.min(1, t * 1.6) * 1.5708), x = s.p[0] + ca * r, z = s.p[2] + sa * r;
        const w = (o.w || 0.17) * R.range(0.8, 1.2) * (1 - t * 0.35), l = s.len / n * R.range(1.35, 1.8), b = a + 1.5708 + (i % 2 ? 0.75 : -0.75) + R.range(-0.3, 0.3), dx = Math.cos(b), dz = Math.sin(b), sd = i % 2 ? 1 : -1;
        c.copy(C[0]).lerp(C[1], clamp(1.25 - t * 0.9)).lerp(C[2], clamp(0.75 - t * 1.1)).multiplyScalar(hue * R.range(0.9, 1.1)); const c2 = c.clone().multiplyScalar(0.82);
        const v = [[x, y, z], [x + dx * w * sd + dx * w, y - l * 0.42, z + dz * w * sd + dz * w], [x + dx * w * sd * 0.7, y - l, z + dz * w * sd * 0.7], [x + dx * w * sd - dx * w, y - l * 0.38, z + dz * w * sd - dz * w]];   // a folded leaf: two faces, seen from either side
        const f = v.map((q, j) => L.vert(P, q[0] + (j % 2 ? ca * 0.05 : 0), q[1], q[2] + (j % 2 ? sa * 0.05 : 0), j === 2 ? c2 : c));
        P.t.push(f[0], f[1], f[2], f[0], f[2], f[3], f[0], f[2], f[1], f[0], f[3], f[2]);
      }
    }
    return P;
  }

  // ---------- the kinds ----------
  const OAK = ['#36502a', '#5a7c36', '#93a84f'], BARK = ['#5d4a3c', '#806b58'];
  const K = {
    oak: { H: 6.4, rx: 3.3, y0: 0.26, bole: 0.36, limbs: 6, tips: 21, tr: 0.92, sy: 0.72, low: -0.7, gap: 0.14, core: 1, lean: 1.1, fork: 0.42, top: 1.1, leaf: OAK, bark: BARK },
    umbrella: { H: 7.4, rx: 2.9, y0: 0.2, bole: 0.3, limbs: 6, tips: 23, tr: 0.88, sy: 0.85, low: -0.85, gap: 0.05, core: 2, lean: 0.4, fork: 0.5, top: 0.85, leaf: ['#3b552b', '#62863a', '#9ab056'], bark: BARK },   // the lime of the fields
    beech: { H: 9.2, rx: 3.6, y0: 0.27, bole: 0.34, limbs: 7, tips: 27, tr: 1.12, sy: 0.7, low: -0.8, gap: 0.05, core: 3, lean: 0.3, fork: 0.55, leaf: ['#3f5a30', '#5f7f42', '#8fa75e'], bark: ['#77736a', '#9c978c'], cell: 0.58, lv: 230, ls: 0.5 },
    walnut: { H: 6.2, rx: 3.8, y0: 0.24, bole: 0.34, limbs: 6, tips: 20, tr: 1.05, sy: 0.7, low: -0.55, gap: 0.12, core: 1, lean: 0.9, top: 1.15, leaf: ['#44592c', '#64803b', '#93a553'], bark: ['#665a50', '#8d8071'], cell: 0.54 },
    alder: { H: 7.4, rx: 2.0, y0: 0.18, bole: 0.2, limbs: 6, tips: 20, tr: 0.72, sy: 0.8, low: -0.9, gap: 0.08, core: 2, lean: 0.5, fork: 0.9, top: 0.55, leaf: ['#35482f', '#4f663b', '#76894f'], bark: ['#4a453f', '#69625a'], cell: 0.44, lv: 150, ls: 0.38 },
    apple: { H: 4.0, rx: 2.3, y0: 0.3, bole: 0.2, limbs: 5, tips: 15, tr: 0.66, sy: 0.74, low: -0.6, gap: 0.12, core: 1, lean: 1.6, leaf: ['#4a6336', '#6b874a', '#9db265'], bark: ['#5a4a3e', '#7a6656'], cell: 0.39, lv: 120, ls: 0.34 },
    birch: { H: 7.8, rx: 1.75, y0: 0.3, bole: 0.13, limbs: 6, tips: 13, tr: 0.5, sy: 0.9, low: -0.5, gap: 0.1, lean: 1.2, fork: 0.95, top: 0.6, leaf: ['#6d8745', '#93ad5a', '#c0cf80'], bark: ['#dedbd1', '#c4c0b5'], marks: true, cell: 0.42, lv: 80, ls: 0.3 }
  };
  const FORM = {};
  for (const k of Object.keys(K)) FORM[k] = (s, q) => broad(K[k], s, q);
  FORM.apple = (s, q) => {
    const t = broad(K.apple, s, q); if (q) return t;
    const R = L.rng(s + 7), n = norms(t.leaves), fr = [], N = t.leaves.p.length / 3, on = v => t.B.some(b => Math.hypot(v[0] - b.c[0], (v[1] - b.c[1]) / (b.sy || 1), v[2] - b.c[2]) < b.r * 1.08);
    for (let j = 0; j < 160 && fr.length < 22; j++) { const i = R.int(0, N - 1); if (n[3 * i + 1] > 0.75 || !on(t.leaves.p.slice(3 * i, 3 * i + 3))) continue; const P = L.icosphere(0); L.scale(P, 0.1); L.translate(P, [0, 1, 2].map(a => t.leaves.p[3 * i + a] + n[3 * i + a] * 0.05)); L.paint(P, R() < 0.7 ? '#b9432e' : '#c99a3a'); fr.push(P); }
    return Object.assign(t, { parts: [t.wood, L.combine([t.leaves, ...fr])] });
  };
  FORM.birch = (s, q) => {                                                       // airy: small masses, and strands that hang from them
    const t = broad(K.birch, s, q); if (q === 2) return t;
    const R = L.rng(s + 11), list = []; t.B.forEach((b, i) => { if (i % 3 === 2 && q) return; const a = Math.atan2(b.c[2] - t.top[2], b.c[0] - t.top[0]) + R.range(-0.6, 0.6); for (let j = 0; j < 2; j++) list.push({ p: [b.c[0] + Math.cos(a + j) * b.r * 0.75, b.c[1] - b.r * 0.1, b.c[2] + Math.sin(a + j) * b.r * 0.75], a: a + j, out: R.range(0.1, 0.3), len: R.range(0.7, 1.5), n: 5 }); });
    const lv = L.combine([t.leaves, strands(list, K.birch.leaf, s, { w: 0.12 })]); return Object.assign(t, { leaves: lv, parts: [t.wood, lv] });
  };
  FORM.weeping = (s, q) => {
    const o = { H: 7.0, rx: 2.3, y0: 0.5, bole: 0.4, limbs: 5, tips: 12, tr: 0.75, sy: 0.6, low: 0.0, lean: 1, fork: 0.3, core: 2, lv: 0, leaf: ['#4c5f33', '#74874a', '#a0af64'], bark: ['#55493e', '#77695a'], cell: 0.6 };
    const t = broad(o, s, q), R = L.rng(s + 13);
    if (q === 2) { const B = []; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + R.range(-0.2, 0.2); B.push({ c: [t.top[0] + Math.cos(a) * 2.5, 3.0 + R.range(-0.4, 0.4), t.top[2] + Math.sin(a) * 2.5], r: 0.95, sy: 2.5 }); } B.push({ c: [t.top[0], 4.9, t.top[2]], r: 2.2, sy: 0.8 });
      const c = dye(mass(B, s + 1, { cell: 1.25, amp: 0.05, k: 0.4 }), o.leaf, { c: [0, 3.6, 0], r: [2.6, 3.4, 2.6] }, s), lv = L.combine([t.leaves, c]); return Object.assign(t, { leaves: lv, parts: [t.wood, lv] }); }
    const list = [], n = q ? 40 : 96;
    for (let i = 0; i < n; i++) { const a = i * 2.39996 + R.range(-0.2, 0.2), r = 2.45 * Math.sqrt(R.range(0.02, 1.05)), y = 7.0 - 0.27 * r * r + R.range(-0.25, 0.25); list.push({ p: [t.top[0] + Math.cos(a) * r, y, t.top[2] + Math.sin(a) * r], a, out: R.range(0.25, 0.8), len: r < 1.5 ? R.range(1.2, 2.2) : Math.max(1, y - R.range(0.5, 1.9)), n: q ? 4 : r < 1.5 ? 4 : 8 }); }
    const lv = L.combine([t.leaves, strands(list, o.leaf, s, { w: q ? 0.34 : 0.2 })]); return Object.assign(t, { leaves: lv, parts: [t.wood, lv] });
  };
  FORM.poplar = (s, q) => {                                                      // the Lombardy poplar: a flame of upright masses close to the bole
    const R = L.rng(s), H = 12 * R.range(0.95, 1.04), bend = [R.range(-0.3, 0.3), R.range(-0.3, 0.3)], ax = t => [bend[0] * t * t, H * t, bend[1] * t * t], bark = ['#5f5446', '#7d7262'], B = [], leaf = ['#4c6236', '#758f4a', '#aabb6c'];
    const W = [L.tube([[0, -0.2, 0], [0, 0.35, 0], ax(0.3), ax(0.8)], [0.4, 0.24, 0.17, 0.05], q ? 4 : 6, { capEnd: true, col: bark[0], colEnd: bark[1], seed: s, wobble: q ? 0 : 0.1 })], n = 34;
    for (let i = 0; i < n; i++) { const t = i / (n - 1), y = 0.17 + 0.74 * t, w = 1.2 * Math.pow(Math.sin(Math.PI * Math.pow(0.1 + 0.86 * t, 0.72)), 0.8), a = i * 2.39996 + R.range(-0.4, 0.4), c = ax(y); B.push({ c: [c[0] + Math.cos(a) * w * 0.62, c[1], c[2] + Math.sin(a) * w * 0.62], r: 0.4 * (0.55 + w * 0.5) * R.range(0.85, 1.2), sy: R.range(2.3, 3.4) }); }
    if (!q) for (let i = 0; i < 5; i++) { const a = i * 1.26 + R.range(-0.2, 0.2), c = ax(0.1 + i * 0.015); W.push(limb(c, [Math.cos(a) * 0.45, H * 0.24, Math.sin(a) * 0.45], 0.08, 0.04, 3, bark, s + i, -0.05).P); }
    const Lv = dye(mass(B, s, { cell: [0.36, 0.62, 0.9][q], amp: [0.13, 0.08, 0.02][q], k: [0.1, 0.2, 0.4][q], freq: 1.6 }), leaf, { c: [0, H * 0.55, 0], r: [1.05, H * 0.45, 1.05] }, s), T = L.combine(W);
    if (!q) L.append(Lv, leafage(Lv, 130, 0.42, leaf, { c: [0, H * 0.55, 0], r: [0.7, H * 0.45, 0.7] }, s));
    return { parts: [T, Lv], leaves: Lv };
  };
  FORM.willow = (s, q) => {                                                      // the pollard: a knotted bole and a mop of young shoots springing from its head
    const R = L.rng(s), H = R.range(2.0, 2.5), ln = [R.range(-0.2, 0.2), R.range(-0.2, 0.2)], bark = ['#5c5145', '#786b5a'], leaf = ['#4a5c3f', '#70835a', '#9aa87c'], B = [];
    const W = [L.tube([[0, -0.2, 0], [ln[0] * 0.2, 0.4, ln[1] * 0.2], [ln[0] * 0.7, H * 0.7, ln[1] * 0.7], [ln[0], H, ln[1]]], [0.56, 0.4, 0.36, 0.56], q ? 5 : 8, { capEnd: true, col: bark[0], colEnd: bark[1], seed: s, wobble: q ? 0 : 0.3 })];
    for (let i = 0; i < 17; i++) { const el = 0.12 + 0.85 * (i + 0.5) / 17, a = i * 2.39996 + R.range(-0.3, 0.3), h = Math.sqrt(1 - el * el), l = R.range(1.35, 1.95), d = [Math.cos(a) * h, el * 1.05, Math.sin(a) * h], c = [ln[0] + d[0] * l * 0.85, H + d[1] * l, ln[1] + d[2] * l * 0.85];
      B.push({ c, r: 0.46 * R.range(0.85, 1.2), sy: 1.25 }, { c: [ln[0] + d[0] * l * 0.45, H + d[1] * l * 0.6, ln[1] + d[2] * l * 0.45], r: 0.4, sy: 1.1 }); if (!q) W.push(limb([ln[0] + d[0] * 0.3, H - 0.05, ln[1] + d[2] * 0.3], c, 0.07, 0.03, 3, bark, s + i, 0.08).P); }
    const Lv = dye(mass(B, s, { cell: [0.42, 0.62, 0.95][q], amp: [0.16, 0.1, 0.03][q], k: 0.14 }), leaf, { c: [ln[0], H + 1.0, ln[1]], r: [1.9, 1.6, 1.9] }, s);
    if (!q) L.append(Lv, leafage(Lv, 120, 0.42, leaf, { c: [ln[0], H + 1.0, ln[1]], r: [1.7, 1.5, 1.7] }, s));
    return { parts: [L.combine(W), Lv], leaves: Lv };
  };
  FORM.pine = (s, q) => {                                                        // the spruce: whorls of boughs, each a drooping, folded frond
    const R = L.rng(s), H = 7.8 * R.range(0.95, 1.05), C = ['#30452f', '#486241', '#7a8f5c'].map(h => L.C(h)), bark = ['#5a4638', '#7a6350'], P = L.part(), c = C[0].clone(), n = [11, 7, 5][q], bx = R.range(-0.12, 0.12), bz = R.range(-0.12, 0.12);
    const W = [L.tube([[0, -0.2, 0], [0, 0.3, 0], [bx, H * 0.55, bz], [0, H * 0.93, 0]], [0.32, 0.2, 0.12, 0.03], q ? 4 : 6, { capEnd: true, col: bark[0], colEnd: bark[1], seed: s, wobble: 0.08 })];
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), y = H * (0.15 + 0.79 * Math.pow(t, 0.92)), r = 1.95 * Math.pow(1 - t, 0.85) + 0.24, m = Math.round((q === 2 ? 5 : 9) - t * (q === 2 ? 1 : 4)), a0 = R.range(0, 6.28);
      for (let j = 0; j < m; j++) {
        const a = a0 + (j + R.range(-0.22, 0.22)) / m * 6.2832, l = r * R.range(0.82, 1.14), w = r * 6.2832 / m * [0.42, 0.55, 0.62][q], ca = Math.cos(a), sa = Math.sin(a), dr = l * R.range(0.3, 0.48) * (q === 2 ? 1.5 : 1), g = R.range(0.86, 1.14);
        const pt = (d, off, dy) => [ca * d - sa * off, y + dy, sa * d + ca * off], tc = (k, f) => c.copy(C[0]).lerp(C[1], clamp(k * 1.6)).lerp(C[2], clamp(k - 0.55) * 0.9).multiplyScalar(g * f * (0.86 + t * 0.2)).clone();
        const v = [L.vert(P, ...pt(0, 0, H * [0.055, 0.075, 0.13][q]), tc(0.1, 0.85)), L.vert(P, ...pt(l * 0.55, 0, -dr * 0.3), tc(0.75, 1)), L.vert(P, ...pt(l, 0, -dr), tc(1, 1.06)), L.vert(P, ...pt(l * 0.58, w, -dr * 0.95), tc(0.5, 0.95)), L.vert(P, ...pt(l * 0.58, -w, -dr * 0.95), tc(0.5, 0.95)), L.vert(P, ...pt(l * 0.1, 0, -dr * 0.62), tc(0, 0.7))];
        P.t.push(v[0], v[3], v[1], v[1], v[3], v[2], v[0], v[1], v[4], v[1], v[2], v[4]); if (q < 2) P.t.push(v[5], v[2], v[3], v[5], v[4], v[2]);   // (far off, without its underside)
      }
    }
    const tip = L.tube([[0, H * 0.9, 0], [0, H * 0.94, 0]], [0.16, 0.1], 4, { capEnd: 'point', pointLen: 5, col: '#486241', colEnd: '#7a8f5c' }); L.append(P, tip);
    return { parts: [L.combine(W), P], leaves: P };
  };
  FORM.shrub = (s, q) => {
    const R = L.rng(s), B = [], leaf = ['#334a2b', '#4f6d3c', '#7d9857']; for (let i = 0; i < 9; i++) { const a = i * 2.39996, d = i ? R.range(0.3, 0.72) : 0, r = R.range(0.28, 0.42); B.push({ c: [Math.cos(a) * d, 0.34 + (0.95 - d) * R.range(0.6, 1.1), Math.sin(a) * d], r, sy: 0.9 }); }
    const Lv = dye(mass(B, s, { cell: [0.26, 0.4, 0.6][q], amp: 0.11, k: 0.12, freq: 2.4 }), leaf, { c: [0, 0.5, 0], r: [0.95, 0.75, 0.95] }, s); if (!q) L.append(Lv, leafage(Lv, 60, 0.26, leaf, { c: [0, 0.5, 0], r: [0.8, 0.7, 0.8] }, s)); return { parts: [Lv], leaves: Lv };
  };
  // a stretch of hedge (white, tinted per instance): a run of uneven masses, 1 m tall, that joins its neighbours
  function hedge(q = 0) {
    const R = L.rng(140), B = [], env = { c: [0, 0.5, 0], r: [0.75, 0.5, 0.5] }, W = ['#858585', '#d2d2d2', '#ffffff'];
    for (let i = 0; i < 12; i++) B.push({ c: [-0.66 + (i % 6) * 0.265 + R.range(-0.08, 0.08), i < 6 ? 0.3 : 0.68 + R.range(-0.1, 0.1), R.range(-0.16, 0.16)], r: i < 6 ? 0.36 : R.range(0.24, 0.32), sy: 0.95 });
    const P = dye(mass(B, 141, { cell: q ? 0.32 : 0.34, amp: 0.09, k: 0.12, freq: 2.6 }), W, env, 141);
    if (!q) L.append(P, leafage(P, 34, 0.27, W, env, 141)); return P;
  }
  // a clump of leaves for whatever is not a tree (a bramble, a clipped crown, a vine, a pollard's shoots): masses B melted
  // into one, dyed pal (three greens, dark to light), at the cell's detail, with n folded leaves on its skin
  function clump(B, seed, pal, o = {}) {
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const b of B) for (let a = 0; a < 3; a++) { const r = b.r * (a === 1 ? b.sy || 0.8 : 1); lo[a] = Math.min(lo[a], b.c[a] - r); hi[a] = Math.max(hi[a], b.c[a] + r); }
    const env = { c: lo.map((v, a) => (v + hi[a]) / 2), r: lo.map((v, a) => (hi[a] - v) / 2) }, P = dye(mass(B, seed, o), pal, env, seed);
    if (o.leaves) L.append(P, leafage(P, o.leaves, o.size || 0.2, pal, { c: env.c, r: env.r.map(v => v * 0.85) }, seed)); return P;
  }
  const SEEDS = { oak: [2, 3, 6, 8, 11, 14], umbrella: [4, 7, 9], pine: [5, 12, 21], willow: [31, 33], alder: [35, 37], beech: [41, 43], birch: [51, 53], walnut: [45, 47], poplar: [61, 63, 67], weeping: [71, 73], apple: [81, 83, 85], shrub: [91, 93, 95, 97] };
  window.V3D_TREES = { SEEDS, make: (k, s, q = 0) => FORM[k](s, q), mass, dye, hedge, clump, has: k => !!FORM[k] };
})();

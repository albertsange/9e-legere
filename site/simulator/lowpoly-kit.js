// lowpoly-kit.js: procedural low-poly modelling toolkit for the web3d game (December 2026).
//
// A classic script that exposes window.LPK. It needs the global THREE (three.js 0.160 or 0.180, WebGL or WebGPU
// builds alike: only THREE.BufferGeometry, THREE.Float32BufferAttribute and THREE.Color are used, no shaders).
//
// The aim is the look of a low-poly animated feature film without model files: every prop is built from a few
// tapered, bent and slightly irregular pieces, flat-shaded, with its colours and ambient occlusion baked into the
// vertex colours. Every builder takes a seed, so the same seed always gives the same prop.
//
// Working representation: a "part" is an indexed mesh { p: [x,y,z,...], t: [i,j,k,...], c: [r,g,b,...] } in linear
// colour. Vertices are shared inside a part, so jitter moves them coherently (no cracks). LPK.geometry(parts) expands
// the parts into one non-indexed BufferGeometry with a flat colour per facet (the average of its three vertices,
// optionally varied a little per facet), flat normals and a "color" attribute: use it with a material that has
// vertexColors: true and flatShading: true.
//
// Typical triangle counts (stated by LPK.stats): oak 1 100 to 1 600, umbrella tree 900 to 1 300, fence span of
// 2.2 m with two rails 90 to 130, post 30 to 40, plank 40 to 60, rock 80 to 320.
(function () {
  'use strict';
  const THREE = window.THREE;

  // ---------- seeded randomness ----------
  // mulberry32: a small, fast 32-bit generator; rng() is uniform in [0, 1).
  function rng(seed) {
    let a = (seed >>> 0) || 0x9e3779b9;
    const f = function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    f.range = (lo, hi) => lo + (hi - lo) * f();
    f.int = (lo, hi) => lo + Math.floor(f() * (hi - lo + 1));
    f.pick = (arr) => arr[Math.floor(f() * arr.length)];
    f.sign = () => (f() < 0.5 ? -1 : 1);
    f.gauss = () => (f() + f() + f() - 1.5) / 1.5;   // roughly normal in [-1, 1]
    return f;
  }
  // A stable sub-seed, so one prop can derive independent streams for its pieces.
  function hashSeed(seed, k) { let h = (seed ^ Math.imul(k + 1, 0x85ebca6b)) >>> 0; h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return (h ^ (h >>> 16)) >>> 0; }

  // Smooth 3D value noise in [-1, 1], seeded; used for coherent vertex jitter and bark irregularity.
  function noise3(seed) {
    const perm = new Uint8Array(512), r = rng(seed), vals = new Float32Array(256);
    for (let i = 0; i < 256; i++) { perm[i] = i; vals[i] = r() * 2 - 1; }
    for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = perm[i]; perm[i] = perm[j]; perm[j] = t; }
    for (let i = 0; i < 256; i++) perm[i + 256] = perm[i];
    const v = (x, y, z) => vals[perm[(x & 255) + perm[(y & 255) + perm[z & 255]]]];
    const s = (t) => t * t * (3 - 2 * t);
    return function (x, y, z) {
      const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = s(x - xi), yf = s(y - yi), zf = s(z - zi);
      const l = (a, b, t) => a + (b - a) * t;
      return l(l(l(v(xi, yi, zi), v(xi + 1, yi, zi), xf), l(v(xi, yi + 1, zi), v(xi + 1, yi + 1, zi), xf), yf),
               l(l(v(xi, yi, zi + 1), v(xi + 1, yi, zi + 1), xf), l(v(xi, yi + 1, zi + 1), v(xi + 1, yi + 1, zi + 1), xf), yf), zf);
    };
  }

  // ---------- small vector helpers (plain arrays, to stay light) ----------
  const V = {
    add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    len: (a) => Math.hypot(a[0], a[1], a[2]),
    norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
    lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
    // Rotate v about the unit axis k by angle a (Rodrigues).
    rot: (v, k, a) => { const c = Math.cos(a), s = Math.sin(a), d = V.dot(k, v), x = V.cross(k, v);
      return [v[0] * c + x[0] * s + k[0] * d * (1 - c), v[1] * c + x[1] * s + k[1] * d * (1 - c), v[2] * c + x[2] * s + k[2] * d * (1 - c)]; },
    // Any unit vector perpendicular to n.
    perp: (n) => V.norm(Math.abs(n[1]) < 0.9 ? V.cross(n, [0, 1, 0]) : V.cross(n, [1, 0, 0])),
  };

  // ---------- colours ----------
  // Colours are THREE.Color (linear) or anything THREE.Color accepts (hex strings in sRGB).
  function C(c) { return c instanceof THREE.Color ? c : new THREE.Color(c); }
  function mix(a, b, t) { return C(a).clone().lerp(C(b), Math.max(0, Math.min(1, t))); }

  // ---------- parts ----------
  function part() { return { p: [], t: [], c: [] }; }
  function vert(P, x, y, z, col) { P.p.push(x, y, z); const c = col || WHITE; P.c.push(c.r, c.g, c.b); return P.p.length / 3 - 1; }
  const WHITE = new THREE.Color(1, 1, 1);
  function vcount(P) { return P.p.length / 3; }
  function getV(P, i) { return [P.p[3 * i], P.p[3 * i + 1], P.p[3 * i + 2]]; }
  function setV(P, i, v) { P.p[3 * i] = v[0]; P.p[3 * i + 1] = v[1]; P.p[3 * i + 2] = v[2]; }
  // Paint every vertex of a part one colour.
  function paint(P, col) { const c = C(col); for (let i = 0; i < P.c.length; i += 3) { P.c[i] = c.r; P.c[i + 1] = c.g; P.c[i + 2] = c.b; } return P; }
  // Apply fn(vertex [x,y,z], index) -> new vertex to every vertex.
  function deform(P, fn) { for (let i = 0, n = vcount(P); i < n; i++) setV(P, i, fn(getV(P, i), i)); return P; }
  function translate(P, d) { return deform(P, (v) => V.add(v, d)); }
  function scale(P, s) { const k = Array.isArray(s) ? s : [s, s, s]; return deform(P, (v) => [v[0] * k[0], v[1] * k[1], v[2] * k[2]]); }
  function rotateY(P, a) { const c = Math.cos(a), s = Math.sin(a); return deform(P, (v) => [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]); }
  function rotateAxis(P, axis, a, pivot) { const k = V.norm(axis), o = pivot || [0, 0, 0]; return deform(P, (v) => V.add(V.rot(V.sub(v, o), k, a), o)); }
  // Append part B to part A (A grows; B is unchanged).
  function append(A, B) { const off = vcount(A); for (const x of B.p) A.p.push(x); for (const x of B.c) A.c.push(x); for (const i of B.t) A.t.push(i + off); return A; }
  function combine(parts) { const A = part(); for (const P of parts) if (P) append(A, P); return A; }
  function clonePart(P) { return { p: P.p.slice(), t: P.t.slice(), c: P.c.slice() }; }

  // Coherent jitter: moves every vertex by a smooth noise field, so neighbouring vertices move alike and shared
  // vertices never split. amount in metres, freq in cycles per metre; axes lets a caller damp one axis (e.g. y).
  function jitter(P, amount, seed, freq, axes) {
    const n1 = noise3(hashSeed(seed, 1)), n2 = noise3(hashSeed(seed, 2)), n3 = noise3(hashSeed(seed, 3)), f = freq || 1.3, ax = axes || [1, 1, 1];
    return deform(P, (v) => [v[0] + amount * ax[0] * n1(v[0] * f, v[1] * f, v[2] * f),
                             v[1] + amount * ax[1] * n2(v[0] * f + 17.1, v[1] * f, v[2] * f),
                             v[2] + amount * ax[2] * n3(v[0] * f, v[1] * f + 31.7, v[2] * f)]);
  }

  // Orient every triangle of a convex part outwards (from centre o). Lets the convex builders list faces in any order.
  function orientConvex(P, o) {
    const c = o || centroid(P);
    for (let k = 0; k < P.t.length; k += 3) {
      const a = getV(P, P.t[k]), b = getV(P, P.t[k + 1]), d = getV(P, P.t[k + 2]);
      const n = V.cross(V.sub(b, a), V.sub(d, a)), m = V.mul(V.add(V.add(a, b), d), 1 / 3);
      if (V.dot(n, V.sub(m, c)) < 0) { const t = P.t[k + 1]; P.t[k + 1] = P.t[k + 2]; P.t[k + 2] = t; }
    }
    return P;
  }
  function centroid(P) { const n = vcount(P); let x = 0, y = 0, z = 0; for (let i = 0; i < n; i++) { x += P.p[3 * i]; y += P.p[3 * i + 1]; z += P.p[3 * i + 2]; } return [x / n, y / n, z / n]; }
  function bounds(P) { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.p.length; i++) { const a = i % 3; lo[a] = Math.min(lo[a], P.p[i]); hi[a] = Math.max(hi[a], P.p[i]); } return { lo, hi }; }

  // ---------- primitives ----------
  // A box with chamfered edges: 6 faces, 12 edge chamfers and 8 corner triangles (44 triangles). b is the chamfer.
  function bevelBox(w, h, d, b, col) {
    const P = part(), hw = w / 2, hh = h / 2, hd = d / 2, bb = Math.min(b, hw * 0.9, hh * 0.9, hd * 0.9), c = col ? C(col) : null;
    const idx = {};   // corner key -> { x, y, z } vertex indices
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
      idx[sx + ',' + sy + ',' + sz] = {
        x: vert(P, sx * hw, sy * (hh - bb), sz * (hd - bb), c),
        y: vert(P, sx * (hw - bb), sy * hh, sz * (hd - bb), c),
        z: vert(P, sx * (hw - bb), sy * (hh - bb), sz * hd, c),
      };
    }
    const K = (sx, sy, sz) => idx[sx + ',' + sy + ',' + sz];
    const quad = (a, b2, c2, d2) => P.t.push(a, b2, c2, a, c2, d2);
    for (const s of [-1, 1]) {   // the six faces
      quad(K(s, -1, -1).x, K(s, 1, -1).x, K(s, 1, 1).x, K(s, -1, 1).x);
      quad(K(-1, s, -1).y, K(1, s, -1).y, K(1, s, 1).y, K(-1, s, 1).y);
      quad(K(-1, -1, s).z, K(1, -1, s).z, K(1, 1, s).z, K(-1, 1, s).z);
    }
    for (const s of [-1, 1]) for (const t of [-1, 1]) {   // the twelve chamfers
      quad(K(s, t, -1).x, K(s, t, 1).x, K(s, t, 1).y, K(s, t, -1).y);   // along z
      quad(K(s, -1, t).x, K(s, 1, t).x, K(s, 1, t).z, K(s, -1, t).z);   // along y
      quad(K(-1, s, t).y, K(1, s, t).y, K(1, s, t).z, K(-1, s, t).z);   // along x
    }
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) { const k = K(sx, sy, sz); P.t.push(k.x, k.y, k.z); }
    return orientConvex(P, [0, 0, 0]);
  }

  // Icosphere of the given subdivision (0: 20 triangles, 1: 80, 2: 320), radius 1, shared vertices.
  function icosphere(detail) {
    const t = (1 + Math.sqrt(5)) / 2, P = part();
    const base = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]];
    for (const v of base) { const n = V.norm(v); vert(P, n[0], n[1], n[2]); }
    let F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
      [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    for (let d = 0; d < (detail || 0); d++) {
      const cache = new Map(), mid = (a, b) => { const k = a < b ? a + '_' + b : b + '_' + a; if (cache.has(k)) return cache.get(k);
        const m = V.norm(V.lerp(getV(P, a), getV(P, b), 0.5)), i = vert(P, m[0], m[1], m[2]); cache.set(k, i); return i; };
      const G = [];
      for (const [a, b, c] of F) { const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a); G.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]); }
      F = G;
    }
    for (const f of F) P.t.push(f[0], f[1], f[2]);
    return orientConvex(P, [0, 0, 0]);
  }

  // ---------- tubes ----------
  // Cross-section profiles (unit size, counter-clockwise). A profile is an array of [u, v]; u runs along the frame's
  // binormal, v along its normal. n-gon: a round log or trunk; rect: a sawn plank with chamfered corners.
  function ngon(n, r, irregular) {
    const out = [], R = irregular ? rng(irregular) : null;
    for (let i = 0; i < n; i++) { const a = (i + (R ? R.range(-0.18, 0.18) : 0)) / n * Math.PI * 2, rr = (r || 1) * (R ? R.range(0.86, 1.1) : 1); out.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
    return out;
  }
  function rectProfile(w, h, chamfer) {
    const a = w / 2, b = h / 2, c = Math.min(chamfer || 0, a * 0.8, b * 0.8);
    if (c <= 0) return [[a, -b], [a, b], [-a, b], [-a, -b]];
    return [[a, -b + c], [a, b - c], [a - c, b], [-a + c, b], [-a, b - c], [-a, -b + c], [-a + c, -b], [a - c, -b]];
  }

  // Sample a smooth curve through the control points (Catmull-Rom, centripetal enough for our gentle bends).
  function curve(ctrl, n) {
    const out = [], m = ctrl.length - 1;
    for (let i = 0; i <= n; i++) {
      const s = i / n * m, k = Math.min(m - 1, Math.floor(s)), t = s - k;
      const p0 = ctrl[Math.max(0, k - 1)], p1 = ctrl[k], p2 = ctrl[k + 1], p3 = ctrl[Math.min(m, k + 2)];
      const t2 = t * t, t3 = t2 * t;
      out.push([0, 1, 2].map((a) => 0.5 * ((2 * p1[a]) + (-p0[a] + p2[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t2 + (-p0[a] + 3 * p1[a] - 3 * p2[a] + p3[a]) * t3)));
    }
    return out;
  }

  // tube(path, radii, sides, opts): a tapered, bent tube along a polyline.
  //  path: array of [x,y,z] (at least 2). radii: a number, an array (one per point) or a function (t in 0..1) -> r;
  //   a radius may be [ru, rv] for an elliptic or flattened section.
  //  sides: number of sides (3 to 12) or a profile array (see ngon / rectProfile).
  //  opts: { capStart, capEnd (true / 'point' / false), up: [x,y,z] initial normal hint, twist (radians over the length),
  //          col / colEnd (gradient along the tube), seed + wobble (per-vertex radius noise, 0..0.3) }.
  // Frames are parallel-transported, so bends never twist the section. Triangles: 2 * sides * (rings - 1) + caps.
  function tube(path, radii, sides, opts) {
    const o = opts || {}, P = part(), n = path.length;
    const prof = Array.isArray(sides) ? sides : ngon(sides || 6, 1);
    const S = prof.length, rad = (i) => { const t = i / (n - 1); const r = typeof radii === 'function' ? radii(t) : Array.isArray(radii) ? radii[i] : radii; return Array.isArray(r) ? r : [r, r]; };
    const nz = o.wobble ? noise3(hashSeed(o.seed || 1, 7)) : null;
    // tangents
    const T = path.map((p, i) => V.norm(V.sub(path[Math.min(n - 1, i + 1)], path[Math.max(0, i - 1)])));
    let N = o.up ? V.norm(V.sub(o.up, V.mul(T[0], V.dot(o.up, T[0])))) : V.perp(T[0]);
    if (!isFinite(N[0]) || V.len(N) < 0.5) N = V.perp(T[0]);
    const rings = [];
    for (let i = 0; i < n; i++) {
      if (i > 0) {   // parallel transport of the normal
        const a = T[i - 1], b = T[i], ax = V.cross(a, b), s = V.len(ax);
        if (s > 1e-6) N = V.norm(V.rot(N, V.norm(ax), Math.atan2(s, V.dot(a, b))));
      }
      const tw = (o.twist || 0) * i / (n - 1), Bn = V.cross(T[i], N), Nn = N;
      const Nt = V.add(V.mul(Nn, Math.cos(tw)), V.mul(Bn, Math.sin(tw))), Bt = V.cross(T[i], Nt);
      const [ru, rv] = rad(i), col = o.col ? (o.colEnd ? mix(o.col, o.colEnd, i / (n - 1)) : C(o.col)) : null, ring = [];
      for (let k = 0; k < S; k++) {
        let u = prof[k][0] * ru, v = prof[k][1] * rv;
        if (nz) { const w = 1 + o.wobble * nz(path[i][0] * 3 + k * 1.7, path[i][1] * 3, path[i][2] * 3 + k); u *= w; v *= w; }
        const q = V.add(path[i], V.add(V.mul(Bt, u), V.mul(Nt, v)));
        ring.push(vert(P, q[0], q[1], q[2], col));
      }
      rings.push(ring);
    }
    for (let i = 0; i < n - 1; i++) {
      const ref = V.lerp(path[i], path[i + 1], 0.5), from = P.t.length;
      for (let k = 0; k < S; k++) {
        const a = rings[i][k], b = rings[i][(k + 1) % S], c = rings[i + 1][(k + 1) % S], d = rings[i + 1][k];
        P.t.push(a, b, c, a, c, d);
      }
      faceAway(P, from, ref);
    }
    const cap = (ring, centre, dir, mode, endIdx) => {
      if (!mode) return;
      const rr = Math.max(...rad(endIdx));
      const tip = mode === 'point' ? V.add(centre, V.mul(dir, (o.pointLen || 0.5) * rr)) : centre;
      const ci = vert(P, tip[0], tip[1], tip[2], o.capCol ? C(o.capCol) : (o.colEnd && endIdx > 0 ? C(o.colEnd) : o.col ? C(o.col) : null));
      const from = P.t.length;
      for (let k = 0; k < S; k++) P.t.push(ring[k], ring[(k + 1) % S], ci);
      faceAway(P, from, V.sub(centre, V.mul(dir, rr)));
    };
    cap(rings[0], path[0], V.mul(T[0], -1), o.capStart, 0);
    cap(rings[n - 1], path[n - 1], T[n - 1], o.capEnd, n - 1);
    return P;
  }
  // Flip the triangles from index `from` on that face towards the reference point `ref` (inside the solid).
  function faceAway(P, from, ref) {
    for (let k = from; k < P.t.length; k += 3) {
      const a = getV(P, P.t[k]), b = getV(P, P.t[k + 1]), c = getV(P, P.t[k + 2]), n = V.cross(V.sub(b, a), V.sub(c, a));
      const m = V.mul(V.add(V.add(a, b), c), 1 / 3);
      if (V.dot(n, V.sub(m, ref)) < 0) { const t = P.t[k + 1]; P.t[k + 1] = P.t[k + 2]; P.t[k + 2] = t; }
    }
  }

  // ---------- colour helpers ----------
  // Vertical gradient: colour c0 at y <= y0, c1 at y >= y1 (smoothstep between).
  function gradient(P, c0, c1, y0, y1, axis) {
    const a = C(c0), b = C(c1), ax = axis === undefined ? 1 : axis;
    for (let i = 0, n = vcount(P); i < n; i++) {
      let t = (P.p[3 * i + ax] - y0) / (y1 - y0); t = Math.max(0, Math.min(1, t)); t = t * t * (3 - 2 * t);
      P.c[3 * i] = a.r + (b.r - a.r) * t; P.c[3 * i + 1] = a.g + (b.g - a.g) * t; P.c[3 * i + 2] = a.b + (b.b - a.b) * t;
    }
    return P;
  }
  // Multiply the existing vertex colours by a factor from fn(vertex, index) (1 = unchanged).
  function shade(P, fn) { for (let i = 0, n = vcount(P); i < n; i++) { const k = fn(getV(P, i), i); P.c[3 * i] *= k; P.c[3 * i + 1] *= k; P.c[3 * i + 2] *= k; } return P; }
  // Tint toward a colour by fn(vertex) in 0..1.
  function tint(P, col, fn) { const c = C(col); for (let i = 0, n = vcount(P); i < n; i++) { const k = fn(getV(P, i), i); if (k <= 0) continue;
    P.c[3 * i] += (c.r - P.c[3 * i]) * k; P.c[3 * i + 1] += (c.g - P.c[3 * i + 1]) * k; P.c[3 * i + 2] += (c.b - P.c[3 * i + 2]) * k; } return P; }

  // Baked ambient occlusion from cheap proxies, written into the vertex colours.
  //  opts.spheres: [{ c: [x,y,z], r }]: occluders (crown blobs, a rock); each darkens points inside or just under it.
  //  opts.ground: y of the ground (contact shadow within opts.groundReach metres, default 0.6).
  //  opts.strength: 0..1 (default 0.55); opts.min: the darkest factor (default 0.35).
  // Per-vertex normals are estimated from the part's own faces, so sides facing away from an occluder stay lit.
  function bakeAO(P, opts) {
    const o = opts || {}, S = o.spheres || [], st = o.strength === undefined ? 0.55 : o.strength, mn = o.min === undefined ? 0.35 : o.min;
    const nrm = vertexNormals(P), reach = o.groundReach || 0.6;
    for (let i = 0, n = vcount(P); i < n; i++) {
      const v = getV(P, i), nv = [nrm[3 * i], nrm[3 * i + 1], nrm[3 * i + 2]];
      let occ = 0;
      for (const s of S) {
        const d = V.sub(s.c, v), dist = V.len(d), r = s.r;
        if (dist < 1e-6) { occ += 1; continue; }
        // analytic sphere occlusion (cosine-weighted, as in Quilez's sphere AO): (n . d) * r^2 / dist^3, clamped
        const ndl = V.dot(nv, d) / dist, solid = (r * r) / (dist * dist);
        occ += Math.max(0, Math.min(1, ndl * solid * 1.2 + (dist < r ? 0.35 * (1 - dist / r) : 0)));
      }
      if (o.ground !== undefined) { const h = v[1] - o.ground; if (h < reach) occ += (1 - Math.max(0, h) / reach) * 0.6 * (0.6 + 0.4 * Math.max(0, -nv[1] * 0.5 + 0.5)); }
      const k = Math.max(mn, 1 - st * Math.min(1, occ));
      P.c[3 * i] *= k; P.c[3 * i + 1] *= k; P.c[3 * i + 2] *= k;
    }
    return P;
  }
  function vertexNormals(P) {
    const n = new Float32Array(P.p.length);
    for (let k = 0; k < P.t.length; k += 3) {
      const ia = P.t[k], ib = P.t[k + 1], ic = P.t[k + 2], a = getV(P, ia), b = getV(P, ib), c = getV(P, ic), f = V.cross(V.sub(b, a), V.sub(c, a));
      for (const i of [ia, ib, ic]) { n[3 * i] += f[0]; n[3 * i + 1] += f[1]; n[3 * i + 2] += f[2]; }
    }
    for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; }
    return n;
  }

  // ---------- output ----------
  // geometry(parts, opts): one non-indexed THREE.BufferGeometry with position, normal (flat) and color.
  //  opts.facet: per-facet brightness variation (0..0.15, default 0.04), opts.seed for it;
  //  opts.smoothColor: keep per-vertex colours inside a facet (default false: one flat colour per facet).
  function geometry(parts, opts) {
    const o = opts || {}, list = Array.isArray(parts) ? parts : [parts], R = rng(o.seed || 5), fv = o.facet === undefined ? 0.04 : o.facet;
    let tri = 0; for (const P of list) if (P) tri += P.t.length / 3;
    const pos = new Float32Array(tri * 9), nor = new Float32Array(tri * 9), col = new Float32Array(tri * 9);
    let w = 0;
    for (const P of list) {
      if (!P) continue;
      for (let k = 0; k < P.t.length; k += 3) {
        const ids = [P.t[k], P.t[k + 1], P.t[k + 2]], a = getV(P, ids[0]), b = getV(P, ids[1]), c = getV(P, ids[2]);
        const f = V.norm(V.cross(V.sub(b, a), V.sub(c, a))), jit = 1 + (R() * 2 - 1) * fv;
        let cr = 0, cg = 0, cb = 0;
        for (const i of ids) { cr += P.c[3 * i]; cg += P.c[3 * i + 1]; cb += P.c[3 * i + 2]; }
        for (let j = 0; j < 3; j++) {
          const i = ids[j], q = w + j * 3;
          pos[q] = P.p[3 * i]; pos[q + 1] = P.p[3 * i + 1]; pos[q + 2] = P.p[3 * i + 2];
          nor[q] = f[0]; nor[q + 1] = f[1]; nor[q + 2] = f[2];
          if (o.smoothColor) { col[q] = P.c[3 * i] * jit; col[q + 1] = P.c[3 * i + 1] * jit; col[q + 2] = P.c[3 * i + 2] * jit; }
          else { col[q] = cr / 3 * jit; col[q + 1] = cg / 3 * jit; col[q + 2] = cb / 3 * jit; }
        }
        w += 9;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeBoundingSphere(); g.computeBoundingBox();
    g.userData.triangles = tri;
    return g;
  }
  // merge(geometries): one geometry from several LPK geometries (all non-indexed with the same attributes).
  function merge(geos) {
    const names = ['position', 'normal', 'color'], out = new THREE.BufferGeometry();
    for (const nm of names) {
      let len = 0; for (const g of geos) len += g.getAttribute(nm).array.length;
      const arr = new Float32Array(len); let o = 0;
      for (const g of geos) { arr.set(g.getAttribute(nm).array, o); o += g.getAttribute(nm).array.length; }
      out.setAttribute(nm, new THREE.Float32BufferAttribute(arr, 3));
    }
    out.computeBoundingSphere(); out.computeBoundingBox();
    out.userData.triangles = out.getAttribute('position').count / 3;
    return out;
  }
  function stats(x) { const parts = Array.isArray(x) ? x : [x]; let t = 0; for (const p of parts) t += p.userData ? p.userData.triangles : p.t.length / 3; return { triangles: t }; }

  // ---------- props ----------
  // plank(len, width, thick, opts): a sawn board along +x, centred, slightly bent, twisted and tapered; ends cut a
  // little out of square. opts: { seed, bend (m, default 0.02), twist (rad, 0.04), taper (0.1), col, chamfer, segs (3) }.
  function plank(len, width, thick, opts) {
    const o = opts || {}, R = rng(o.seed || 1), segs = o.segs || 3, bend = (o.bend === undefined ? 0.02 : o.bend) * R.range(0.4, 1) * R.sign();
    const sag = -R.range(0.3, 1) * (o.sag === undefined ? 0.015 : o.sag), path = [];   // boards droop under their own weight
    for (let i = 0; i <= segs; i++) { const t = i / segs, s = Math.sin(Math.PI * t); path.push([(t - 0.5) * len, sag * s, bend * s]); }
    const tp = (o.taper === undefined ? 0.1 : o.taper) * R.range(-1, 1);
    const P = tube(path, (t) => [1 + tp * (t - 0.5), 1 - tp * 0.5 * (t - 0.5)], rectProfile(width, thick, o.chamfer === undefined ? Math.min(width, thick) * 0.18 : o.chamfer),
      { up: [0, 0, 1], twist: (o.twist === undefined ? 0.04 : o.twist) * R.range(-1, 1), capStart: true, capEnd: true, col: o.col || '#8a6a4c', colEnd: o.colEnd });
    // out-of-square end cuts: shear the end rings along x by their v coordinate
    const cutA = R.range(-1, 1) * width * 0.25, cutB = R.range(-1, 1) * width * 0.25;
    deform(P, (v) => { const t = v[0] / len + 0.5; if (t < 0.02) return [v[0] + cutA * v[1] / width, v[1], v[2]]; if (t > 0.98) return [v[0] + cutB * v[1] / width, v[1], v[2]]; return v; });
    return P;
  }

  // post(h, r, opts): a hewn post standing on y = 0, leaning a little, of irregular section, thicker at the foot,
  // with a slanted or pointed top. opts: { seed, sides (5..7, default 6), lean (rad, 0.05), top: 'slant'|'point'|'flat', col }.
  function post(h, r, opts) {
    const o = opts || {}, R = rng(o.seed || 1), sides = o.sides || R.int(5, 6), lean = (o.lean === undefined ? 0.05 : o.lean) * R.range(0.2, 1);
    const la = R.range(0, Math.PI * 2), dir = [Math.cos(la) * Math.sin(lean), Math.cos(lean), Math.sin(la) * Math.sin(lean)];
    const bow = R.range(-1, 1) * h * 0.02, ts = [0, 0.3, 0.6, 0.93, 1], n = ts.length - 1, path = [];
    for (const t of ts) { const p = V.mul(dir, h * t); path.push(V.add(p, [bow * Math.sin(Math.PI * t), 0, -bow * 0.5 * Math.sin(Math.PI * t)])); }
    path[0] = V.add(path[0], [0, -0.08, 0]);   // sink the foot into the ground
    const prof = ngon(sides, 1, hashSeed(o.seed || 1, 3));
    const top = o.top || R.pick(['slant', 'slant', 'flat', 'point']);
    const P = tube(path, (t) => r * (t >= 0.999 ? 0.8 : 1.1 - 0.15 * t), prof, { capStart: false, capEnd: top === 'point' ? 'point' : true, pointLen: 1.6, col: o.col || '#7a5a40', colEnd: o.colEnd, seed: o.seed, wobble: 0.08 });
    if (top === 'slant') { const s = R.range(o.slant ? o.slant[0] : 0.5, o.slant ? o.slant[1] : 1.0), a = R.range(0, Math.PI * 2), ca = Math.cos(a), sa = Math.sin(a);
      deform(P, (v) => (v[1] > h * 0.9 ? [v[0], v[1] + s * ((v[0] - path[n][0]) * ca + (v[2] - path[n][2]) * sa), v[2]] : v)); }
    return P;
  }

  // rail(a, b, r, opts): a split or round rail from point a to point b, sagging a little, of uneven section.
  function rail(a, b, r, opts) {
    const o = opts || {}, R = rng(o.seed || 1), n = o.segs || 3, path = [], sag = (o.sag === undefined ? 0.03 : o.sag) * R.range(0.3, 1);
    const side = V.norm(V.cross(V.sub(b, a), [0, 1, 0])), wob = R.range(-1, 1) * 0.025;
    for (let i = 0; i <= n; i++) { const t = i / n, s = Math.sin(Math.PI * t); path.push(V.add(V.lerp(a, b, t), V.add([0, -sag * s, 0], V.mul(side, wob * s)))); }
    const prof = o.profile || (o.split ? [[1, -0.2], [0.75, 0.6], [0, 0.9], [-0.8, 0.55], [-1, -0.2], [0, -0.45]] : ngon(o.sides || 5, 1, hashSeed(o.seed || 1, 9)));
    const ru = r * R.range(0.95, 1.2), rv = r * R.range(0.75, 1.0), tp = R.range(-0.15, 0.15);
    return tube(path, (t) => [ru * (1 + tp * (t - 0.5)), rv * (1 + tp * (t - 0.5))], prof, { up: [0, 1, 0], capStart: true, capEnd: true, col: o.col || '#8a6c50', colEnd: o.colEnd, twist: R.range(-0.2, 0.2) });
  }

  // fence(opts): a rustic post-and-rail fence along a polyline on y = 0.
  //  opts: { points: [[x,z],...] (default a 6.6 m straight run), seed, spacing (2.2), height (1.15), rails (2 or 3),
  //          postR (0.075), railR (0.055), style: 'split' | 'plank' | 'log', broken (0..1 chance of a fallen rail),
  //          ground: (x, z) -> y (optional height function), palette: [colours] }.
  // Returns a part; LPK.geometry(part) makes the mesh. About 45 triangles per rail and 35 per post.
  function fence(opts) {
    const o = opts || {}, seed = o.seed || 1, R = rng(seed), pts = o.points || [[-3.3, 0], [3.3, 0]], sp = o.spacing || 2.7;
    const H = o.height || 1.2, nr = o.rails || 2, style = o.style || 'plank', gy = o.ground || (() => 0);
    const pal = (o.palette || ['#67645f', '#6c6863', '#625f5b', '#6f6a64']).map(C);
    const wood = () => R.pick(pal).clone().multiplyScalar(R.range(0.92, 1.08));
    const parts = [], postsAt = [];
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(d / sp));
      for (let k = i === 1 ? 0 : 1; k <= n; k++) {
        const t = k / n + (k > 0 && k < n ? R.range(-0.06, 0.06) : 0);
        postsAt.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }
    const tops = [];
    postsAt.forEach(([x, z], i) => {
      const h = H * R.range(0.95, 1.06), r = (o.postR || 0.1) * R.range(0.88, 1.12), s = hashSeed(seed, 100 + i), c = wood();
      const P = post(h, r, { seed: s, sides: R.int(4, 5), lean: 0.09, col: c.clone().multiplyScalar(0.95), colEnd: c.clone().multiplyScalar(1.02), top: 'slant', slant: [0, 0.1] });
      translate(P, [x, gy(x, z), z]); parts.push(P); tops.push(h);
      if (o.pairs !== 0 && i > 0 && i < postsAt.length - 1 && R() < (o.pairs || 0.15)) {   // a second, thinner post beside it, as at the fence's mended joints
        const a = R.range(0, 6.28), Q = post(h * R.range(0.85, 0.97), r * 0.75, { seed: s + 1, sides: 4, lean: 0.07, col: c.clone().multiplyScalar(0.85), colEnd: c, top: 'slant', slant: [0, 0.1] });
        translate(Q, [x + Math.cos(a) * r * 1.9, gy(x, z), z + Math.sin(a) * r * 1.9]); parts.push(Q);
      }
    });
    // rails: fixed to the near face of the posts; each span has its own heights and its own wood
    let lastFallen = -9;
    const ys = nr === 3 ? [0.28, 0.5, 0.72] : [0.4, 0.72];
    for (let i = 1; i < postsAt.length; i++) {
      let fallen = i - lastFallen < 2;   // at most one fallen rail per span, never in two neighbouring spans
      const p0 = postsAt[i - 1], p1 = postsAt[i], dx = p1[0] - p0[0], dz = p1[1] - p0[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
      const nx = -uz, nz = ux, off = (o.postR || 0.1) * 0.95 + 0.05;
      for (let j = 0; j < nr; j++) {
        if (!fallen && R() < (o.broken === undefined ? 0.07 : o.broken)) {
          fallen = true; lastFallen = i;   // a rail fallen at one end
          // it lies in the grass in front of the fence, clear of the rails still in place
          const e = R() < 0.5, hi = (e ? gy(p0[0], p0[1]) : gy(p1[0], p1[1])) + 0.16, lo = 0.05, out = off + 0.35;   // lying in the grass, one end propped on a stone
          const a = [p0[0] + nx * (e ? out + 0.2 : out) + ux * (e ? 0.15 : 0.3), e ? hi : lo, p0[1] + nz * (e ? out + 0.2 : out) + uz * (e ? 0.15 : 0.3)];
          const b = [p1[0] + nx * (e ? out : out + 0.2) - ux * (e ? 0.3 : 0.15), e ? lo : hi, p1[1] + nz * (e ? out : out + 0.2) - uz * (e ? 0.3 : 0.15)];
          parts.push(railPiece(a, b, j)); continue;
        }
        const h0 = gy(p0[0], p0[1]) + ys[j] * H + R.range(-0.03, 0.03), h1 = gy(p1[0], p1[1]) + ys[j] * H + R.range(-0.03, 0.03);
        const over0 = R.range(0.02, 0.08), over1 = R.range(0.02, 0.08);
        const a = [p0[0] + nx * off - ux * over0, h0, p0[1] + nz * off - uz * over0], b = [p1[0] + nx * off + ux * over1, h1, p1[1] + nz * off + uz * over1];
        parts.push(railPiece(a, b, j));
      }
    }
    function railPiece(a, b, j) {
      const s = hashSeed(seed, 500 + parts.length), c = wood(), rr = (o.railR || 0.055) * R.range(0.85, 1.2);
      if (style === 'plank') {
        const L = V.len(V.sub(b, a)), P = plank(L, rr * 1.5, rr * 0.95, { seed: s, col: c, colEnd: c.clone().multiplyScalar(R.range(0.85, 1.05)), bend: 0.04, sag: 0.05 + 0.03 * R(), segs: 2 });
        // the plank lies along +x on edge (width vertical): aim it from a to b
        const d = V.sub(b, a), yaw = Math.atan2(-d[2], d[0]), pitch = Math.atan2(d[1], Math.hypot(d[0], d[2]));
        rotateAxis(P, [0, 0, 1], pitch); rotateY(P, yaw); translate(P, V.lerp(a, b, 0.5));
        return P;
      }
      return rail(a, b, rr, { seed: s, split: style === 'split', col: c, colEnd: c.clone().multiplyScalar(R.range(0.85, 1.05)) });
    }
    const F = combine(parts);
    // weathering: darker and greener near the ground, a little lighter on top
    tint(F, '#5b5a3c', (v) => Math.max(0, 1 - (v[1] - gy(v[0], v[2])) / 0.35) * 0.45);
    tint(F, '#a09382', (v) => (v[1] - gy(v[0], v[2]) > H * 0.97 ? 0.35 : 0));   // the sawn post tops catch the light
    bakeAO(F, { ground: 0, groundReach: 0.5, strength: 0.4 });
    return F;
  }

  // rock(opts): an asymmetric faceted rock sitting on y = 0. opts: { seed, size (0.6), detail (0 or 1), flat (0..1),
  //  col, col2 (top), moss (0..1) }. A deformed icosphere with a few planar cuts so it reads as broken stone.
  function rock(opts) {
    const o = opts || {}, R = rng(o.seed || 1), s = o.size || 0.6, P = icosphere(o.detail === undefined ? 1 : o.detail);
    const sx = R.range(0.8, 1.35), sy = R.range(0.5, 0.85) * (1 - (o.flat || 0) * 0.4), sz = R.range(0.75, 1.2);
    scale(P, [s * sx, s * sy, s * sz]);
    jitter(P, s * 0.22, hashSeed(o.seed || 1, 4), 1.2 / s);
    // planar cuts: project vertices beyond a random plane onto it (broken faces)
    for (let k = 0; k < (o.cuts === undefined ? 3 : o.cuts); k++) {
      const nrm = V.norm([R.range(-1, 1), R.range(-0.3, 1), R.range(-1, 1)]), d = s * R.range(0.45, 0.75);
      deform(P, (v) => { const e = V.dot(v, nrm) - d * Math.max(sx, sz) * 0.9; return e > 0 ? V.sub(v, V.mul(nrm, e)) : v; });
    }
    const b = bounds(P); translate(P, [0, -b.lo[1] - s * 0.12, 0]);
    deform(P, (v) => (v[1] < 0 ? [v[0], v[1] * 0.3, v[2]] : v));   // flatten the buried base
    const hi = bounds(P).hi[1];
    gradient(P, o.col || '#8d8a82', o.col2 || '#b9b4a6', 0, hi);
    if (o.moss) tint(P, '#6f8a45', (v) => Math.max(0, (v[1] / hi - 0.55) * 2) * o.moss);
    bakeAO(P, { ground: 0, groundReach: s * 0.5, strength: 0.45 });
    return P;
  }

  // ---------- trees ----------
  // crownBlob(c, r, opts): one faceted clump of foliage: a squashed, jittered icosphere (80 triangles at detail 1),
  // with its top lit warm, its underside cool and dark.
  function crownBlob(c, r, opts) {
    const o = opts || {}, R = rng(o.seed || 1), P = icosphere(o.detail === undefined ? 1 : o.detail);
    const sq = o.squash === undefined ? 0.82 : o.squash;
    scale(P, [r * R.range(0.95, 1.1), r * sq * R.range(0.92, 1.08), r * R.range(0.95, 1.1)]);
    jitter(P, r * (o.lumpy === undefined ? 0.13 : o.lumpy), hashSeed(o.seed || 1, 11), 1.1 / r);
    if (o.flatBottom) deform(P, (v) => (v[1] < -r * sq * o.flatBottom ? [v[0] * 0.92, -r * sq * o.flatBottom + (v[1] + r * sq * o.flatBottom) * 0.25, v[2] * 0.92] : v));
    rotateY(P, R.range(0, Math.PI * 2));
    translate(P, c);
    return P;
  }

  // A twig moved to a nearby pad: keep the old twig and add a thin one from its tip to under the new pad.
  function extendTwig(W, t, c, r) {
    const end = [c[0], c[1] - r * 0.2, c[2]], mid = V.add(V.lerp(t.p, end, 0.5), [0, 0.08, 0]);
    return combine([W, tube([t.p, mid, end], [0.045, 0.035, 0.025], 4, { capEnd: true, col: '#7d5a49' })]);
  }

  // padBlob(c, r, h, opts): a foliage pad as in the concept trees: a wide, chunky slab with a flat underside and a
  // low domed top, built as a short vertical tube of 6 to 8 irregular sides (about 60 triangles, big planar facets).
  function padBlob(c, r, h, opts) {
    const o = opts || {}, R = rng(o.seed || 1), sides = o.sides || R.int(6, 8), prof = ngon(sides, 1, hashSeed(o.seed || 1, 5));
    // three rings (a bevelled underside, the widest girth, the shoulder) and a low dome: about 42 triangles
    const y0 = c[1] - h * 0.4, path = [[c[0], y0, c[2]], [c[0], y0 + h * 0.3, c[2]], [c[0], y0 + h * 0.78, c[2]]];
    const k = [R.range(0.72, 0.82), 1, R.range(0.72, 0.84)];
    const P = tube(path, k.map((x) => x * r), prof, { capStart: true, capEnd: 'point', pointLen: h * 0.22 / (k[2] * r), up: [1, 0, 0] });
    // tilt the pad a little and shift its top off-centre, so pads never look stamped
    const tx = R.range(-0.12, 0.12), tz = R.range(-0.12, 0.12), off = [R.range(-0.15, 0.15) * r, 0, R.range(-0.15, 0.15) * r];
    deform(P, (v) => { const u = (v[1] - y0) / h; return [v[0] + off[0] * u + (v[1] - c[1]) * tx, v[1] + (v[0] - c[0]) * tx * 0.5 + (v[2] - c[2]) * tz * 0.5, v[2] + off[2] * u + (v[1] - c[1]) * tz]; });
    jitter(P, r * (o.lumpy === undefined ? 0.06 : o.lumpy), hashSeed(o.seed || 1, 12), 1.2 / r, [1, 0.6, 1]);
    rotateAxis(P, [0, 1, 0], R.range(0, 6.28), c);
    return P;
  }

  // branchTree(opts): a broad-leaved tree: a flared, bent trunk that forks into limbs and twigs (recursive, with
  // taper, gnarl and upward tendency), carrying clustered, faceted crown blobs at the branch ends.
  //  opts: { seed, height (6 m), spread (crown radius, 2.6 m), style: 'oak' | 'umbrella', levels (3), forks (2..3),
  //          trunkR (0.22), lean (rad, 0.12), gnarl (0..1, 0.5), blobs (crown clumps, auto), leaf: [dark, mid, light],
  //          bark: [dark, light], detail (blob subdivision, 1), sides (trunk sides, 7) }.
  // Returns { parts: [wood, leaves], wood, leaves, blobs: [{c, r}], tips }.
  function branchTree(opts) {
    const o = opts || {}, seed = o.seed || 1, R = rng(seed), gn = noise3(hashSeed(seed, 21));
    const style = o.style || 'oak', H = o.height || 6, spread = o.spread || (style === 'umbrella' ? 3.0 : 3.3);
    const levels = o.levels || 3, gnarl = o.gnarl === undefined ? 0.5 : o.gnarl, trunkR = o.trunkR || 0.36 * H / 6;
    const leaf = (o.leaf || ['#66744f', '#77845a', '#99a074']).map(C);
    const bark = (o.bark || ['#6a5446', '#8f7a6a']).map(C);
    const wood = [], tips = [];
    let forkC = [0, 0, 0];   // the trunk's fork: limbs reach outwards from it
    const lean = (o.lean === undefined ? 0.06 : o.lean) * R.range(0.3, 1), la = R.range(0, Math.PI * 2);
    const leanDir = [Math.cos(la), 0, Math.sin(la)];

    // grow one branch: returns its end point, end direction and end radius
    function branch(start, dir, len, r0, r1, level, sides) {
      const segs = level === 0 ? 6 : level === 1 ? 4 : 3, path = [start], radii = [];
      let p = start, d = dir;
      for (let i = 1; i <= segs; i++) {
        // gnarl: a smooth wander of the direction; upward tendency grows with the level (phototropism),
        // umbrella limbs instead spread outwards and flatten
        const w = gnarl * (level === 0 ? 0.22 : 0.6);
        const q = [gn(p[0] * 0.9 + level * 7, p[1] * 0.9, p[2] * 0.9), gn(p[0] * 0.9, p[1] * 0.9 + 13, p[2] * 0.9) * 0.4, gn(p[0] * 0.9, p[1] * 0.9, p[2] * 0.9 + 29)];
        d = V.norm(V.add(d, V.mul(q, w)));
        if (level > 0) {   // limbs reach outwards, away from the trunk, so their pads spread round the crown
          const h = [p[0] - forkC[0], 0, p[2] - forkC[2]], hl = Math.hypot(h[0], h[2]);
          if (hl > 1e-3) d = V.norm(V.add(d, V.mul(h, (o.reach === undefined ? 0.3 : o.reach) / hl)));
        }
        if (style === 'umbrella' && level > 0) d = V.norm(V.add(d, [0, 0.12 * (level === 1 ? -0.3 : 0.6), 0]));
        else d = V.norm(V.add(d, [0, level === 0 ? 0.16 : 0.04 + 0.03 * level, 0]));
        if (style === 'oak' && level > 0) {   // keep the limbs open: at least about 30 degrees off the vertical
          const hz = Math.hypot(d[0], d[2]), mh = level === 1 ? 0.55 : 0.45;
          if (hz < mh) { const h = hz > 1e-3 ? [d[0] / hz, 0, d[2] / hz] : V.norm([p[0] + 1e-3, 0, p[2]]); d = V.norm([h[0] * mh, Math.sqrt(1 - mh * mh) * Math.sign(d[1] || 1), h[2] * mh]); }
        }
        p = V.add(p, V.mul(d, len / segs));
        path.push(p);
      }
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        let r = r0 + (r1 - r0) * Math.pow(t, 0.8);
        if (level === 0 && t < 0.15) r *= 1 + 0.45 * Math.pow(1 - t / 0.15, 2);   // root flare
        radii.push(r);
      }
      if (level === 0) path[0] = V.add(path[0], [0, -0.15, 0]);
      const col0 = level === 0 ? bark[0] : mix(bark[0], bark[1], 0.4 + 0.2 * level), col1 = mix(bark[0], bark[1], Math.min(1, 0.55 + 0.25 * level));
      const P = tube(path, radii, Math.max(4, sides), { capEnd: true, col: col0, colEnd: col1, seed: hashSeed(seed, 300 + wood.length), wobble: level === 0 ? 0.12 : 0.06 });
      if (level === 0) {   // root buttresses: push the lowest ring outwards in lobes
        const lob = R.int(3, 5), ph = R.range(0, 6.28);
        deform(P, (v) => { if (v[1] > 0.35) return v; const a = Math.atan2(v[2] - start[2], v[0] - start[0]), k = (0.35 - Math.max(0, v[1])) / 0.35;
          const f = 1 + 0.25 * k * Math.max(0, Math.cos(a * lob + ph)); return [start[0] + (v[0] - start[0]) * f, v[1], start[2] + (v[2] - start[2]) * f]; });
      }
      wood.push(P);
      return { end: p, dir: d, r: r1, path };
    }

    function grow(start, dir, len, r0, level) {
      const last = level >= levels - 1;
      const r1 = last ? Math.max(0.03, r0 * 0.4) : r0 * (level === 0 ? 0.66 : 0.68);
      const sides = level === 0 ? (o.sides || 7) : level === 1 ? 5 : 4;
      const b = branch(start, dir, len, r0, r1, level, sides);
      if (level === 0) forkC = b.end;
      if (last) { tips.push({ p: b.end, dir: b.dir, level, wi: wood.length - 1 }); return; }
      // children: one dominant leader (oak) and 1..3 side limbs, spread round the parent with the golden angle
      const kids = level === 0 ? (o.forks || R.int(3, 4)) : 3, axis = b.dir, ref = V.perp(axis);
      let phase = R.range(0, Math.PI * 2);
      for (let k = 0; k < kids; k++) {
        phase += 2.39996 + R.range(-0.3, 0.3);
        const spreadA = style === 'umbrella' ? R.range(0.75, 1.05) : (k === 0 && level === 0 ? R.range(0.25, 0.45) : R.range(0.55, 0.95));
        let d = V.rot(axis, V.norm(V.rot(ref, axis, phase)), spreadA);
        if (style === 'umbrella') d = V.norm(V.add(d, [0, -0.1, 0]));
        const childLen = len * (level === 0 ? (style === 'umbrella' ? R.range(0.7, 0.9) : R.range(0.5, 0.65)) : R.range(0.45, 0.6)) * (k === 0 ? 1.08 : 1);
        const share = k === 0 ? 0.9 : R.range(0.72, 0.85);
        // the child starts a little below the parent's end, so the joint is buried in the parent
        const at = level === 0 && k > 0 && style === 'oak' ? b.path[Math.max(2, b.path.length - 2 - R.int(0, 1))] : V.sub(b.end, V.mul(b.dir, r1 * 0.8));
        grow(at, d, childLen, r1 * share * (k === 0 ? 1 : 0.92), level + 1);
      }
    }

    const trunkLen = H * (style === 'umbrella' ? 0.55 : 0.5) * R.range(0.92, 1.08);
    const trunkDir = V.norm(V.add([0, 1, 0], V.mul(leanDir, Math.sin(lean))));
    grow([0, 0, 0], trunkDir, trunkLen, trunkR, 0);

    // ---- crown: clumps round the tips, merged when they crowd, plus inner fillers so the canopy reads as one mass
    const blobs = [];
    const cTop = Math.max(...tips.map((t) => t.p[1]));
    const centre = tips.reduce((a, t) => V.add(a, V.mul(t.p, 1 / tips.length)), [0, 0, 0]);
    const baseR = o.padR || (style === 'umbrella' ? spread * 0.42 : H * 0.25);
    for (const t of tips) {
      const r = baseR * R.range(0.8, 1.1) * (style === 'umbrella' ? 1 : 0.92 - 0.18 * Math.max(-1, Math.min(1, (t.p[1] - centre[1]) / 1.5)));   // smaller towards the top
      const c = V.add(t.p, [0, r * (style === 'umbrella' ? 0.15 : 0.22), 0]);
      // keep clumps from piling into each other: skip one that sits deep inside an existing clump
      // a twig whose pad would sit inside another pad is removed with it, so no bare tip sticks out of the crown
      const clash = (cc, rr) => blobs.some((b) => Math.hypot(b.c[0] - cc[0], (b.c[1] - cc[1]) * 1.6, b.c[2] - cc[2]) < (b.r + rr) * 0.42) || (style === 'oak' && cc[1] - rr * 0.35 < Math.max(H * 0.42, forkC[1]));
      if (!clash(c, r)) { blobs.push({ c, r, wi: t.wi }); continue; }
      // crowded: try a smaller pad a little further out along the twig, a tier lower or higher
      const hd = Math.hypot(t.dir[0], t.dir[2]) > 1e-3 ? V.norm([t.dir[0], 0, t.dir[2]]) : [1, 0, 0], r2 = r * 0.72;
      const alt = [V.add(t.p, [hd[0] * r * 0.55, -r * 0.35, hd[2] * r * 0.55]), V.add(t.p, [hd[0] * r * 0.4, r * 0.55, hd[2] * r * 0.4])].find((cc) => !clash(cc, r2));
      if (alt) { wood[t.wi] = extendTwig(wood[t.wi], t, alt, r2); blobs.push({ c: alt, r: r2, wi: t.wi }); } else wood[t.wi] = null;
    }
    if (!blobs.length) { const t = tips.reduce((a, b) => (b.p[1] > a.p[1] ? b : a)); blobs.push({ c: V.add(t.p, [0, baseR * 0.2, 0]), r: baseR }); }
    // fillers: one at the top and one or two near the middle of the crown
    if (style === 'oak' && blobs.length < 6) blobs.push({ c: V.add(centre, [R.range(-0.3, 0.3), baseR * 0.8, R.range(-0.3, 0.3)]), r: baseR * 1.0 });
    // limit to a sensible number of clumps (largest first)
    const maxB = o.blobs || 7;
    blobs.sort((a, b) => b.r - a.r); for (const b of blobs.slice(maxB)) if (b.wi !== undefined) wood[b.wi] = null; blobs.length = Math.min(blobs.length, maxB);

    // balance: when the crown's centre sits well off the root (lean plus gnarl), bend the tree back above the
    // fork's mid-height, so the crown stays over its trunk as in the concept trees
    if (style === 'oak' && blobs.length) {
      let cx = 0, cz = 0, wsum = 0; for (const bl of blobs) { const w = bl.r * bl.r; cx += bl.c[0] * w; cz += bl.c[2] * w; wsum += w; }
      cx /= wsum; cz /= wsum;
      const off = Math.hypot(cx, cz), keep = baseR * 0.45;
      if (off > keep) {
        const k = (off - keep) / off, y0 = trunkLen * 0.2, y1 = trunkLen * 1.1;
        const bend = (v) => { let t = (v[1] - y0) / (y1 - y0); t = Math.max(0, Math.min(1, t)); t = t * t * (3 - 2 * t); return [v[0] - cx * k * t, v[1], v[2] - cz * k * t]; };
        for (const W0 of wood) if (W0) deform(W0, bend);
        for (const bl of blobs) bl.c = bend(bl.c);
      }
    }
    const leaves = [], padT = o.padThickness || R.range(0.5, 0.85);   // pad height / radius: slabs to chunky pads
    blobs.forEach((b, i) => {
      const P = o.crown === 'round' ? crownBlob(b.c, b.r, { seed: hashSeed(seed, 700 + i), detail: o.detail === undefined ? 1 : o.detail, squash: 0.7, lumpy: 0.1, flatBottom: 0.3 })
        : padBlob(b.c, b.r, b.r * (style === 'umbrella' ? R.range(0.45, 0.55) : padT * R.range(0.9, 1.1)), { seed: hashSeed(seed, 700 + i) });
      // colour: each clump its own green; light from above (warm yellow-green), dark below and inside
      const hue = R.range(-0.05, 0.05), base = leaf[1].clone(); base.offsetHSL(hue * 0.3, R.range(-0.05, 0.05), R.range(-0.03, 0.03));
      const lo = b.c[1] - b.r, hi = b.c[1] + b.r * 0.9;
      gradient(P, leaf[0], base, b.c[1] - b.r * 0.35, b.c[1] + b.r * 0.15);
      shade(P, (v) => (v[1] < b.c[1] - b.r * 0.2 ? 1.25 : 1));   // undersides: soft olive shadow, not a black band
      tint(P, leaf[2], (v) => Math.max(0, (v[1] - b.c[1]) / (hi - b.c[1])) * 0.5);
      leaves.push(P);
    });
    const L = combine(leaves), W = combine(wood);
    // ambient occlusion: the crown darkens itself inside (other clumps) and darkens the wood under it
    const occ = blobs.map((b) => ({ c: b.c, r: b.r * 0.85 }));
    bakeAO(L, { spheres: occ.map((s) => ({ c: s.c, r: s.r * 0.5 })), strength: 0.22, min: 0.76 });
    const cc = blobs.reduce((a, b) => V.add(a, V.mul(b.c, 1 / blobs.length)), [0, 0, 0]);
    shade(L, (v) => 0.8 + 0.2 * Math.min(1, Math.hypot(v[0] - cc[0], v[2] - cc[2]) / (spread * 0.9)));
    bakeAO(W, { spheres: occ, ground: 0, groundReach: 0.5, strength: 0.6, min: 0.4 });
    return { parts: [W, L], wood: W, leaves: L, blobs, tips };
  }

  window.LPK = {
    version: '0.1.0',
    rng, hashSeed, noise3, V, C, mix,
    part, vert, paint, deform, translate, scale, rotateY, rotateAxis, append, combine, clonePart, jitter, orientConvex, centroid, bounds,
    bevelBox, icosphere, ngon, rectProfile, curve, tube,
    gradient, shade, tint, bakeAO,
    geometry, merge, stats,
    plank, post, rail, fence, rock, crownBlob, padBlob, branchTree,
  };
})();

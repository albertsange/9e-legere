// 9e Simulator · web3d: the Charleville musket (owner, 18 December 2026: «podem fer un model del charleville que no
// sembli un pal? fes-lo tu, no el tripo»).
//
// A classic script that exposes window.V3D_MUSKET. charleville(T, opts) returns the infantry musket of 1777 (the
// "Charleville" of the Revolution's armies) as one flat-shaded, vertex-coloured BufferGeometry, built from
// procedural pieces (no model or texture file): the walnut stock with the drop of the butt, its heel and toe, the
// comb and the wrist; the iron butt plate; the barrel, octagonal at the breech; the lock (plate, cock, pan and
// frizzen) on the right side and the side plate on the left; the trigger guard and the trigger; the three bands, the
// upper one double with the front sight; the ramrod under the barrel; the white sling from the trigger guard to the
// middle band; and the socket bayonet, fixed, its triangular blade on the right of the muzzle.
//
// Measures are those of the game's former musket, so the hands' places along it (web3d.js POSE) are unchanged: the
// butt at 0, the trigger at 0.37 m (the origin of the chasseur's Musket bone), the muzzle at 1.52 m, the point of the
// bayonet at 1.86 m.
//
// The musket is built in its own frame: Y along the musket from the butt to the muzzle, Z the top of the barrel (the
// cock and the sight), X its right side (the lock). opts.top gives the output direction of the top ([x, y, z],
// perpendicular to Y); the right side follows as Y × top, so the frame stays a rotation. The game's figures use
// top = -X (web3d.js: the musket aimed along +X at Joue has its barrel up); the Musket bone uses top = +Z.
// opts.lod: 0 near (about 790 triangles), 1 middle (about 320), 2 far (about 56). opts.bayonet: false leaves the
// bayonet off (the muskets in a rack).
(() => {
  'use strict';
  const C = {
    butt: '#5c3a1e', stock: '#6b4424', fore: '#74492a', iron: '#9aa2ab', dark: '#5f656c', bright: '#dfe4ea', sling: '#f1eee4', bore: '#26282b'
  };

  function charleville(T, opts = {}) {
    const lod = opts.lod || 0, bayo = opts.bayonet !== false, top = new T.Vector3(...(opts.top || [0, 0, 1])).normalize();
    const along = new T.Vector3(0, 1, 0), right = new T.Vector3().crossVectors(along, top);
    const P = [], K = [];                                       // positions and colours (non-indexed: flat faces)
    const col = (hex) => new T.Color(hex);
    // one triangle, wound so that its normal points away from `o` (a point inside the piece)
    function tri(a, b, c, hex, o) {
      const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const n = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
      const m = [(a[0] + b[0] + c[0]) / 3 - o[0], (a[1] + b[1] + c[1]) / 3 - o[1], (a[2] + b[2] + c[2]) / 3 - o[2]];
      if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0) { const t = b; b = c; c = t; }
      const k = col(hex);
      P.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) K.push(k.r, k.g, k.b);
    }
    const centre = (R) => R.reduce((s, p) => [s[0] + p[0] / R.length, s[1] + p[1] / R.length, s[2] + p[2] / R.length], [0, 0, 0]);
    // a tube through rings of equal point count; cols: one colour per segment (or one for all); caps at the ends
    function loft(R, cols, caps = [true, true]) {
      const cs = R.map(centre);
      for (let k = 0; k < R.length - 1; k++) {
        const A = R[k], B = R[k + 1], n = A.length, hex = Array.isArray(cols) ? cols[k] : cols;
        const o = [(cs[k][0] + cs[k + 1][0]) / 2, (cs[k][1] + cs[k + 1][1]) / 2, (cs[k][2] + cs[k + 1][2]) / 2];
        for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(A[i], B[i], B[j], hex, o); tri(A[i], B[j], A[j], hex, o); }
      }
      const capCol = (k) => Array.isArray(cols) ? cols[Math.min(k, cols.length - 1)] : cols;
      for (const [on, k, d] of [[caps[0], 0, 1], [caps[1], R.length - 1, -1]]) {
        if (!on) continue;
        const r = R[k], c = cs[k], o = [c[0] + (cs[k + d][0] - c[0]) * 0.5, c[1] + (cs[k + d][1] - c[1]) * 0.5, c[2] + (cs[k + d][2] - c[2]) * 0.5];
        const hex = typeof on === 'string' ? on : capCol(k);
        for (let i = 0; i < r.length; i++) tri(c, r[i], r[(i + 1) % r.length], hex, o);
      }
    }
    // a ring at y: an n-gon of radii rx (right), rz (top) about (x, z)
    const ngon = (y, n, rx, rz, x = 0, z = 0, a0 = Math.PI / n) => Array.from({ length: n }, (_, i) => { const a = a0 + i * 2 * Math.PI / n; return [x + Math.cos(a) * rx, y, z + Math.sin(a) * rz]; });
    // a box between two points p, q (in the musket's frame), dx thick across (X), dw wide in the plane of Y and Z
    function bar(p, q, dx, dw, hex) {
      const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], L = Math.hypot(d[1], d[2]) || 1, w = [0, -d[2] / L * dw / 2, d[1] / L * dw / 2];
      const ring = (c) => [[c[0] - dx / 2, c[1] - w[1], c[2] - w[2]], [c[0] + dx / 2, c[1] - w[1], c[2] - w[2]], [c[0] + dx / 2, c[1] + w[1], c[2] + w[2]], [c[0] - dx / 2, c[1] + w[1], c[2] + w[2]]];
      loft([ring(p), ring(q)], hex);
    }
    const blk = (x, y, z, dx, dy, dz, hex) => loft([[[x - dx / 2, y - dy / 2, z - dz / 2], [x + dx / 2, y - dy / 2, z - dz / 2], [x + dx / 2, y - dy / 2, z + dz / 2], [x - dx / 2, y - dy / 2, z + dz / 2]],
      [[x - dx / 2, y + dy / 2, z - dz / 2], [x + dx / 2, y + dy / 2, z - dz / 2], [x + dx / 2, y + dy / 2, z + dz / 2], [x - dx / 2, y + dy / 2, z + dz / 2]]], hex);

    // ---- the stock: [y along, top of the wood, bottom, half width]; the barrel's axis is z = 0 ----
    const STOCK = [
      [0.0, -0.034, -0.163, 0.021],   // butt plate: heel (top) and toe (bottom)
      [0.012, -0.033, -0.161, 0.022],
      [0.13, -0.03, -0.138, 0.022],
      [0.24, -0.028, -0.096, 0.019],  // the end of the comb
      [0.31, -0.02, -0.066, 0.016],   // the wrist
      [0.36, 0.004, -0.058, 0.019],   // the lock's seat: the wood rises to the barrel's middle
      [0.54, 0.004, -0.05, 0.019],
      [0.6, 0.0, -0.036, 0.016],
      [1.0, 0.0, -0.031, 0.0145],
      [1.43, 0.0, -0.027, 0.0135]     // the fore-end stops under the upper band
    ];
    const stockAt = (y) => { for (let k = 0; k < STOCK.length - 1; k++) { const A = STOCK[k], B = STOCK[k + 1]; if (y <= B[0]) { const t = (y - A[0]) / (B[0] - A[0]); return A.map((v, i) => v + (B[i] - v) * t); } } return STOCK[STOCK.length - 1]; };
    // the section: eight sides, the top and bottom flats narrower than the sides
    const sect = ([y, zt, zb, w], s = 1) => { const h = zt - zb, e = Math.min(0.3 * h, 0.012); w *= s;
      return [[-0.6 * w, y, zt], [0.6 * w, y, zt], [w, y, zt - e], [w, y, zb + e], [0.6 * w, y, zb], [-0.6 * w, y, zb], [-w, y, zb + e], [-w, y, zt - e]]; };
    const sect4 = ([y, zt, zb, w]) => [[-w, y, zt], [w, y, zt], [w, y, zb], [-w, y, zb]];

    if (lod === 2) {                                            // far: the stock in three pieces, the barrel and the bayonet
      const S = [STOCK[0], STOCK[3], STOCK[5], STOCK[9]];
      loft(S.map(sect4), [C.butt, C.stock, C.fore]);
      loft([ngon(0.5, 3, 0.011, 0.011, 0, 0.004), ngon(1.52, 3, 0.009, 0.009, 0, 0.004)], C.iron);
      if (bayo) loft([ngon(1.5, 3, 0.006, 0.006, 0.024, 0), ngon(1.86, 3, 0.001, 0.001, 0.026, 0)], C.bright);
      return finish(T, P, K, along, right, top);
    }

    const rows = lod === 0 ? STOCK : [STOCK[0], STOCK[2], STOCK[3], STOCK[4], STOCK[5], STOCK[6], STOCK[7], STOCK[9]];
    const scol = rows.slice(0, -1).map((r) => r[0] < 0.011 ? C.iron : r[0] < 0.3 ? C.butt : r[0] < 0.59 ? C.stock : C.fore);
    loft(rows.map((r) => (lod === 0 ? sect : sect4)(r)), scol);
    if (lod === 0) {                                            // the cheek rest on the left of the butt (a low swelling)
      loft([[0.06, -0.045, -0.115, 0.0], [0.12, -0.042, -0.118, 0.007], [0.2, -0.042, -0.105, 0.006], [0.25, -0.04, -0.092, 0.0]].map(([y, zt, zb, d]) => {
        const w = stockAt(y)[3]; return [[-w + 0.001, y, zt], [-w - d, y, zt - 0.008], [-w - d, y, zb + 0.008], [-w + 0.001, y, zb]]; }), C.butt);
    }

    // ---- the barrel: octagonal at the breech, then round; the bore at the muzzle ----
    const nb = lod === 0 ? 8 : 5, rb = (y) => 0.0118 - 0.0024 * (y - 0.36) / 1.16;
    if (lod === 0) {
      loft([ngon(0.36, 8, 0.0128, 0.0128), ngon(0.6, 8, 0.0123, 0.0123), ngon(0.62, 8, 0.0118, 0.0118, 0, 0, 0)], C.iron, [true, false]);
      loft([ngon(0.62, 8, 0.0118, 0.0118, 0, 0, 0), ngon(1.52, 8, rb(1.52), rb(1.52), 0, 0, 0)], C.iron, [false, C.bore]);
    } else loft([ngon(0.36, nb, 0.012, 0.012), ngon(1.52, nb, rb(1.52), rb(1.52))], C.iron, [true, C.bore]);
    if (lod === 0) blk(0, 0.37, 0.0, 0.006, 0.05, 0.03, C.iron);   // the breech tang, over the wrist

    // ---- the bands: a ring round the barrel and the fore-end ----
    const band = (y0, y1, hex) => {
      const s = stockAt((y0 + y1) / 2), zt = rb(y0) + 0.003, zb = Math.min(s[2], -0.0375) - 0.003, w = s[3] + 0.002, e = 0.009;
      const r = (y) => lod === 0 ? [[-0.55 * w, y, zt], [0.55 * w, y, zt], [w, y, zt - e], [w, y, zb + e], [0.55 * w, y, zb], [-0.55 * w, y, zb], [-w, y, zb + e], [-w, y, zt - e]]
        : [[-w, y, zt], [w, y, zt], [w, y, zb], [-w, y, zb]];
      loft([r(y0), r(y1)], hex);
    };
    band(0.82, 0.842, C.iron); band(1.07, 1.092, C.iron); band(1.355, 1.425, C.iron);
    if (lod === 0) blk(0, 1.392, rb(1.39) + 0.0055, 0.003, 0.012, 0.006, C.iron);   // the front sight on the upper band

    // ---- the ramrod, in its channel under the barrel, its tulip head at the muzzle ----
    if (lod === 0) {
      loft([ngon(0.62, 5, 0.0042, 0.0042, 0, -0.0335), ngon(1.495, 5, 0.0045, 0.0045, 0, -0.0335)], C.iron, [true, false]);
      loft([ngon(1.495, 5, 0.0045, 0.0045, 0, -0.0335), ngon(1.505, 5, 0.0065, 0.0065, 0, -0.0335), ngon(1.515, 5, 0.006, 0.006, 0, -0.0335)], C.iron, [false, true]);
    } else bar([0, 0.62, -0.0335], [0, 1.51, -0.0335], 0.008, 0.008, C.iron);

    // ---- the lock on the right: the plate, the cock (its neck, jaws and flint), the pan and the frizzen ----
    const xr = 0.0195;
    blk(xr + 0.002, 0.465, -0.018, 0.004, 0.155, 0.03, C.iron);
    if (lod === 0) {
      bar([xr + 0.006, 0.425, -0.012], [xr + 0.006, 0.41, 0.012], 0.007, 0.011, C.dark);       // the cock's body
      bar([xr + 0.006, 0.41, 0.012], [xr + 0.006, 0.43, 0.036], 0.007, 0.009, C.dark);        // its neck
      blk(xr + 0.006, 0.437, 0.04, 0.008, 0.02, 0.008, C.dark); blk(xr + 0.006, 0.437, 0.03, 0.008, 0.016, 0.005, C.dark);   // the jaws
      blk(xr + 0.006, 0.45, 0.034, 0.006, 0.012, 0.006, '#c8b892');                            // the flint
      blk(xr + 0.006, 0.47, 0.006, 0.012, 0.022, 0.006, C.iron);                               // the pan
      bar([xr + 0.006, 0.47, 0.008], [xr + 0.006, 0.474, 0.042], 0.009, 0.007, C.iron);        // the frizzen
      blk(-0.0195 - 0.0015, 0.46, -0.02, 0.003, 0.1, 0.012, C.iron);                           // the side plate on the left
    } else bar([xr + 0.005, 0.425, -0.01], [xr + 0.005, 0.425, 0.03], 0.008, 0.012, C.dark);

    // ---- the trigger guard and the trigger under the wrist ----
    const G = lod === 0 ? [[0.3, -0.058], [0.325, -0.086], [0.4, -0.089], [0.435, -0.07], [0.48, -0.053]] : [[0.3, -0.058], [0.33, -0.088], [0.42, -0.08], [0.48, -0.053]];
    for (let i = 0; i < G.length - 1; i++) bar([0, G[i][0], G[i][1]], [0, G[i + 1][0], G[i + 1][1]], 0.008, 0.005, C.iron);
    if (lod === 0) { bar([0, 0.29, -0.062], [0, 0.49, -0.054], 0.012, 0.004, C.iron); bar([0, 0.372, -0.058], [0, 0.364, -0.078], 0.004, 0.006, C.iron); }   // the guard's plate, the trigger
    else bar([0, 0.372, -0.058], [0, 0.364, -0.078], 0.004, 0.006, C.iron);

    // ---- the sling, from the trigger guard's front to the middle band, hanging a little ----
    const S = lod === 0 ? [[0.465, -0.062], [0.62, -0.083], [0.8, -0.085], [0.96, -0.07], [1.08, -0.046]] : [[0.465, -0.062], [0.77, -0.088], [1.08, -0.046]];
    for (let i = 0; i < S.length - 1; i++) bar([0, S[i][0], S[i][1]], [0, S[i + 1][0], S[i + 1][1]], 0.004, 0.022, C.sling);

    // ---- the socket bayonet: the socket round the muzzle, the elbow, the triangular blade on the right ----
    if (bayo) {
      const so = lod === 0 ? 8 : 5;
      loft([ngon(1.44, so, 0.0142, 0.0142), ngon(1.528, so, 0.0132, 0.0132)], C.bright, [true, false]);
      bar([0.01, 1.505, 0.0], [0.027, 1.518, 0.0], 0.007, 0.012, C.bright);                    // the elbow
      const bl = (y, s) => [[0.0225 + 0.003 * (1 - s), y, 0.008 * s], [0.0225 + 0.003 * (1 - s), y, -0.008 * s], [0.0225 + 0.014 * s + 0.003 * (1 - s), y, 0]];
      if (lod === 0) loft([bl(1.515, 1), bl(1.6, 0.82), bl(1.76, 0.42), bl(1.86, 0.02)], C.bright);
      else loft([bl(1.515, 1), bl(1.86, 0.02)], C.bright);
    }
    return finish(T, P, K, along, right, top);
  }

  // into the output frame: the musket's X (right), Y (along) and Z (top) to `right`, `along`, `top` (a rotation)
  function finish(T, P, K, along, right, top) {
    const M = new T.Matrix4().makeBasis(right, along, top), g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(K, 3));
    g.applyMatrix4(M); g.computeVertexNormals(); g.computeBoundingSphere();
    g.userData.triangles = P.length / 9;
    return g;
  }

  window.V3D_MUSKET = { charleville, colours: C };
})();

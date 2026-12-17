// 9e Simulator · web3d prototype: the shapes of the trees and of the small plants (view only, 3 December 2026).
// Item 6 of the owner's list of visual improvements (the look of an animated film: low poly, well lit, light), in
// the style of the low-poly kit (lowpoly-kit.js, docs/LOWPOLY_KIT.md; owner, 3 December 2026):
// - Trees (kitTrees): the kit's oaks and umbrella trees (branchTree) and a conifer built from the kit's parts, a few
//   seeded variants of each, and their far shapes, so that the woods can be large (web3d.js, section 8: layoutTrees).
// - The small plants by the kind of ground (web3d.js, buildClutter): tall grass, ferns, cow parsley, foxgloves,
//   toadstools, and the kit's rocks (plain and mossy).
// - farTrees: the far shapes for Arbres «Simples» (the single crown and cone of before).
// Shapes only: vertex-coloured, flat-shaded geometries for the instanced meshes of web3d.js (no texture files).
(() => {
  'use strict';
  const K = window.V3D_KIT; if (!K) return;
  const { T3, piece, merge } = K;
  const col = (h) => new T3.Color(h);

  // One shade a face, from the height of its centre between y0 and y1: from a cool, darker shade underneath (lo) to a
  // warm, lighter one on top (hi), as the films light their foliage; faces turned down are darker still.
  const LO = [0.62, 0.68, 0.78], HI = [1.14, 1.1, 0.9];
  function shade(g, y0, y1, lo, hi, under = 0.84) {
    const P = g.attributes.position.array, C = g.attributes.color.array, N = g.attributes.normal ? g.attributes.normal.array : null;
    for (let f = 0; f < P.length; f += 9) {
      const cy = (P[f + 1] + P[f + 4] + P[f + 7]) / 3, k = Math.max(0, Math.min(1, (cy - y0) / (y1 - y0)));
      const ny = N ? (N[f + 1] + N[f + 4] + N[f + 7]) / 3 : 0, d = ny < -0.35 ? under : 1;
      for (let v = 0; v < 3; v++) for (let c = 0; c < 3; c++) C[f + v * 3 + c] *= (LO[c] * lo + (HI[c] * hi - LO[c] * lo) * k) * d;
    }
    return g;
  }
  const rnd = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
  // ---------- far trees of the simple kind (a crown of 20 faces and a trunk of 8; a pine of three open tiers, 15) ----------
  // The far broad tree is drawn with the crown's own matrix (centre and size of the crown), so its trunk hangs under
  // it in crown units, long enough to reach the ground under any crown. Its colour is multiplied by the crown's
  // green, so the trunk takes a colour that comes out brown under the usual greens (`greens`).
  function farTrees(greens) {
    const avg = new T3.Color(0, 0, 0); for (const h of greens) avg.add(col(h)); avg.multiplyScalar(1 / greens.length);
    const bark = col('#6e4c31'), tr = '#' + new T3.Color(Math.min(1, bark.r / avg.r), Math.min(1, bark.g / avg.g), Math.min(1, bark.b / avg.b)).getHexString();
    const crown = piece(new T3.IcosahedronGeometry(1, 0), '#ffffff', 0, 0, 0, 0.3, 0.2, 0);
    shade(crown, -0.9, 0.9, 1, 1);
    const trunk = piece(new T3.CylinderGeometry(0.08, 0.11, 2.4, 4, 1, true), tr, 0, -1.75, 0);
    const broad = merge([crown, trunk]);
    const pine = merge([[1, 1.3, 0.65], [0.72, 1.1, 1.45], [0.42, 0.9, 2.1]].map(([r, h, y], i) => piece(new T3.ConeGeometry(r, h, 5, 1, true), '#ffffff', 0, y, 0, 0, i * 0.6, 0)));
    shade(pine, 0, 2.6, 1.02, 0.98);
    broad.computeBoundingSphere(); pine.computeBoundingSphere();
    return { broad, pine };
  }

  // ---------- the trees of the low-poly kit (lowpoly-kit.js, owner 3 December 2026: "the new style of the toolkit") ----------
  // Near trees are the kit's own: branchTree's oaks (a flared, bent trunk forking into limbs, wide faceted pads in
  // tiers) and umbrella trees, and a conifer made from the kit's parts in the same manner (a bent tube trunk, four
  // jittered tiers of seven irregular sides, the kit's colour gradients and baked occlusion). Each kind is built as a
  // few seeded variants, one geometry each (wood and leaves together, colours baked into the vertices), drawn as
  // instances. Far trees are the same trees reduced: the trunk as one tube of four sides and the three largest pads of
  // five sides (about 100 triangles), the conifer's tiers of five sides without the trunk.
  const OAK_R = ['#596b42', '#738652', '#a5aa66'];   // the round oaks of the open world: a little warmer on top (concept art)
  const SAGE = ['#66744f', '#77845a', '#99a074'], PINE = ['#4c5f47', '#5b6e52', '#82916a'], BARK = ['#6a5446', '#8f7a6a'];
  function leafColour(L, P, c, r, pal, R) {
    const base = L.C(pal[1]).clone(); base.offsetHSL(R.range(-0.015, 0.015), R.range(-0.05, 0.05), R.range(-0.03, 0.03));
    L.gradient(P, pal[0], base, c[1] - r * 0.35, c[1] + r * 0.15);
    L.shade(P, (v) => (v[1] < c[1] - r * 0.2 ? 1.25 : 1));
    L.tint(P, pal[2], (v) => Math.max(0, (v[1] - c[1]) / (r * 0.9)) * 0.5);
  }
  function conifer(L, seed, H, far) {
    const R = L.rng(seed), sides = far ? 5 : 7, parts = [], cs = [];
    const trunk = far ? null : L.tube([[0, -0.15, 0], [R.range(-0.08, 0.08), H * 0.35, R.range(-0.08, 0.08)], [0, H * 0.8, 0]], [0.24, 0.15, 0.05], 5, { capEnd: true, col: BARK[0], colEnd: BARK[1], seed, wobble: 0.1 });
    for (let i = 0; i < 4; i++) {
      if (far && i === 3) break;
      const t = i / 3, r = (1.85 - 1.15 * t) * R.range(0.9, 1.08), y0 = H * (0.2 + 0.18 * i), h = r * R.range(0.95, 1.1);
      const P = L.tube([[0, y0, 0], [0, y0 + h * 0.16, 0]], [r * 0.8, r], L.ngon(sides, 1, L.hashSeed(seed, 30 + i)), { capStart: true, capEnd: 'point', pointLen: h * 0.84 / r, up: [1, 0, 0] });
      if (!far) L.jitter(P, r * 0.06, L.hashSeed(seed, 40 + i), 1.2 / r, [1, 0.5, 1]);
      L.rotateY(P, R.range(0, 6.28));
      leafColour(L, P, [0, y0 + h * 0.3, 0], h * 0.8, PINE, R);
      parts.push(P); cs.push({ c: [0, y0 + h * 0.3, 0], r: r * 0.5 });
    }
    const Lv = L.combine(parts);
    L.bakeAO(Lv, { spheres: cs, strength: 0.2, min: 0.76 });
    if (trunk) L.bakeAO(trunk, { spheres: cs, ground: 0, groundReach: 0.5, strength: 0.5, min: 0.45 });
    return { parts: trunk ? [trunk, Lv] : [Lv], leaves: Lv };
  }
  // A Lombardy poplar (the rows along the high roads, roads3d.js; owner's references of 6 December 2026): a straight
  // trunk inside a tall, narrow spindle of foliage of seven irregular sides in three stacked lobes, a little bent.
  const POPLAR = ['#5d6f43', '#6f8250', '#97a46c'];
  function poplar(L, seed, H, far) {
    const R = L.rng(seed), sides = far ? 5 : 7, bend = [R.range(-0.25, 0.25), 0, R.range(-0.25, 0.25)];
    const trunk = far ? null : L.tube([[0, -0.15, 0], [0, H * 0.3, 0], [bend[0] * 0.5, H * 0.75, bend[2] * 0.5]], [0.2, 0.13, 0.05], 5, { capEnd: true, col: BARK[0], colEnd: BARK[1], seed, wobble: 0.08 });
    const y0 = H * 0.16, path = [], rad = [], K = [0.55, 0.95, 1, 0.9, 0.72, 0.42];
    for (let i = 0; i < K.length; i++) { const t = i / (K.length - 1); path.push([bend[0] * t * t, y0 + (H - y0) * 0.86 * t, bend[2] * t * t]); rad.push(K[i] * 0.95 * R.range(0.92, 1.08)); }
    const P = L.tube(path, rad, L.ngon(sides, 1, L.hashSeed(seed, 31)), { capStart: true, capEnd: 'point', pointLen: 1.5 / rad[rad.length - 1], up: [1, 0, 0] });
    if (!far) L.jitter(P, 0.1, L.hashSeed(seed, 41), 0.8, [1, 0.35, 1]);
    L.rotateY(P, R.range(0, 6.28));
    leafColour(L, P, [0, H * 0.55, 0], H * 0.45, POPLAR, R);
    const cs = [{ c: [0, H * 0.4, 0], r: 0.6 }, { c: [0, H * 0.7, 0], r: 0.5 }];
    L.bakeAO(P, { spheres: cs, strength: 0.18, min: 0.78 });
    if (trunk) L.bakeAO(trunk, { spheres: cs, ground: 0, groundReach: 0.5, strength: 0.5, min: 0.45 });
    return { parts: trunk ? [trunk, P] : [P], leaves: P };
  }
  // The trees of the regions (biome.js; built only for the open world, extra): pollarded willows (a short thick trunk
  // under a round silvery crown) and alders (narrow and dark) in the marsh and by the water, tall beeches with a grey
  // bark in the Ardennes, and walnut trees (broad and low) standing alone in the fields of Brabant. hk: the height
  // against the oak's (web3d.js scales each tree to the web's tree).
  const EXTRA = {
    willow: { seeds: [31, 33], o: { style: 'umbrella', height: 4.4, spread: 2.7, trunkR: 0.46, gnarl: 0.95, leaf: ['#6c7a63', '#84927a', '#aab49c'], bark: ['#5f5446', '#7d7262'] }, hk: 0.78, own: pollard },   // the pollards (round crowns: pollard())
    alder: { seeds: [35, 37], o: { style: 'oak', height: 7.0, spread: 2.2, gnarl: 0.3, leaf: ['#4c5f40', '#5c7049', '#7b8c5d'], bark: ['#4f4a44', '#6c665e'] }, hk: 1.12 },
    beech: { seeds: [41, 43], o: { style: 'oak', height: 8.6, spread: 3.6, gnarl: 0.25, trunkR: 0.34, blobs: 9, padR: 1.7, leaf: ['#587440', '#6a874c', '#93a866'], bark: ['#7d7a72', '#a39f95'] }, hk: 1.42 },
    birch: { seeds: [51, 53], o: { style: 'oak', height: 7.6, spread: 1.7, gnarl: 0.2, trunkR: 0.17, leaf: ['#7f9a4e', '#93ad5a', '#b6c878'], bark: ['#d9d6cc', '#b9b5aa'] }, hk: 1.05 },   // the woods' edges and clearings (visual audit, 3 December 2026)
    walnut: { seeds: [45, 47], o: { style: 'umbrella', height: 6.0, spread: 3.9, gnarl: 0.6, leaf: ['#687848', '#7a8a52', '#9fa96e'], bark: ['#5e5248', '#857868'] }, hk: 1.0 }
  };
  // ---------- the open world's trees after the concept art (vegetation v4, 9 December 2026) ----------
  // The concept pictures (docs/ART_DIRECTION_V4.md) draw every broad-leaved tree as a cluster of round, faceted balls of
  // foliage (the kit's crownBlob, an icosphere of 80 faces, lit warm on top and cool beneath) on a bent trunk and limbs.
  // In the open world (extra) the oaks, umbrella trees, beeches, alders, birches and walnuts take these round crowns, and
  // new kinds join them: the weeping willow of the banks, the pollard willow of the drains, the apple tree of the
  // orchards and a low shrub for the undergrowth of the woods (hazel and holly). Far shapes: the three largest balls at
  // 20 faces and a trunk of four sides.
  const ROUND = { crown: 'round', detail: 1 };
  // the pollard willow: a short, thick, knotted bole cut at 2 to 2.6 m, its head a round, silvery mop of young shoots
  function pollard(L, seed, far) {
    const R = L.rng(seed), H = R.range(2.0, 2.6), lean = [R.range(-0.18, 0.18), 0, R.range(-0.18, 0.18)];
    const trunk = L.tube([[0, -0.15, 0], [lean[0] * 0.5, H * 0.5, lean[2] * 0.5], [lean[0], H, lean[2]]], [0.44, 0.34, 0.5], far ? 4 : 7,
      { capEnd: true, col: '#5c5145', colEnd: '#786b5a', seed, wobble: far ? 0 : 0.28 });
    const pal = ['#6b7a5e', '#8a9878', '#b3bca0'], blobs = far ? [[0, 1.0, 0, 1.45]] : [[0, 1.05, 0, 1.3], [0.55, 0.8, 0.3, 0.9], [-0.5, 0.85, -0.25, 0.95], [0.1, 1.55, -0.1, 0.85]];
    const parts = blobs.map(([x, y, z, r], i) => { const P = L.crownBlob([lean[0] + x, H + y, lean[2] + z], r, { seed: L.hashSeed(seed, 50 + i), detail: far ? 0 : 1, squash: 0.95, lumpy: 0.16 });
      leafColour(L, P, [lean[0] + x, H + y, lean[2] + z], r, pal, R); return P; });
    const Lv = L.combine(parts), cs = blobs.map(([x, y, z, r]) => ({ c: [lean[0] + x, H + y, lean[2] + z], r: r * 0.6 }));
    L.bakeAO(Lv, { spheres: cs, strength: 0.2, min: 0.78 }); L.bakeAO(trunk, { spheres: cs, ground: 0, groundReach: 0.5, strength: 0.45, min: 0.5 });
    return { parts: [trunk, Lv], leaves: Lv, blobs: blobs.map(([x, y, z, r]) => ({ c: [x, H + y, z], r })) };
  }
  // the weeping willow (the river concept): a stout trunk forking into three limbs, a domed top of round balls, and a
  // curtain of long hanging sprays all round it down to a metre off the ground, yellow-green
  const WEEP = ['#6c7a45', '#8d9b57', '#b9c47c'];
  function weeping(L, seed, far) {
    const R = L.rng(seed), H = 7.2 * R.range(0.92, 1.08), parts = [], cs = [];
    const la = R.range(0, 6.28), top = [Math.cos(la) * 0.35, H * 0.46, Math.sin(la) * 0.35];
    const wood = [L.tube([[0, -0.15, 0], [top[0] * 0.4, H * 0.25, top[2] * 0.4], top], [0.5, 0.36, 0.3], far ? 4 : 7, { capEnd: true, col: '#55493e', colEnd: '#6f6152', seed, wobble: far ? 0 : 0.14 })];
    const tops = [];
    for (let k = 0; k < 3; k++) {
      const a = la + k * 2.1 + R.range(-0.3, 0.3), e = [top[0] + Math.cos(a) * 1.5, H * 0.78, top[2] + Math.sin(a) * 1.5]; tops.push(e);
      if (!far) wood.push(L.tube([top, [top[0] + Math.cos(a) * 0.7, H * 0.64, top[2] + Math.sin(a) * 0.7], e], [0.24, 0.17, 0.1], 5, { capEnd: true, col: '#5f5246', colEnd: '#77695a', seed: L.hashSeed(seed, 9 + k) }));
    }
    const balls = far ? [[top[0], H * 0.84, top[2], 2.3]] : tops.map(e => [e[0] * 0.7, e[1] + 0.25, e[2] * 0.7, 1.75]).concat([[top[0], H * 0.93, top[2], 1.6]]);
    for (const [x, y, z, r] of balls) { const P = L.crownBlob([x, y, z], r, { seed: L.hashSeed(seed, parts.length + 60), detail: far ? 0 : 1, squash: 0.62, lumpy: 0.12 }); leafColour(L, P, [x, y, z], r, WEEP, R); parts.push(P); cs.push({ c: [x, y, z], r: r * 0.6 }); }
    const n = far ? 7 : 14, rim = 2.5;
    for (let i = 0; i < n; i++) {                                          // the hanging sprays, in two rings
      const a = i / n * 6.28 + R.range(-0.15, 0.15), rr = rim * R.range(0.85, 1.12) * (i % 2 ? 0.82 : 1), y0 = H * R.range(0.74, 0.84), y1 = R.range(0.7, 1.6);
      const x0 = top[0] * 0.6 + Math.cos(a) * rr, z0 = top[2] * 0.6 + Math.sin(a) * rr, out = R.range(0.25, 0.55);
      const P = L.tube([[x0, y0, z0], [x0 + Math.cos(a) * out, (y0 + y1) * 0.55, z0 + Math.sin(a) * out], [x0 + Math.cos(a) * out * 1.25, y1, z0 + Math.sin(a) * out * 1.25]],
        [0.62, 0.5, 0.2], far ? 4 : 5, { capStart: true, capEnd: 'point', pointLen: 1.2, seed: L.hashSeed(seed, 80 + i) });
      L.rotateAxis(P, [0, 1, 0], R.range(0, 1), [x0, y0, z0]);
      L.gradient(P, WEEP[0], WEEP[1], y1, y0); L.tint(P, WEEP[2], (v) => Math.max(0, (v[1] - y1) / (y0 - y1) - 0.55) * 0.9);
      parts.push(P);
    }
    const Lv = L.combine(parts), W = L.combine(wood);
    L.bakeAO(Lv, { spheres: cs, strength: 0.18, min: 0.78 }); L.bakeAO(W, { spheres: cs, ground: 0, groundReach: 0.5, strength: 0.5, min: 0.45 });
    return { parts: [W, Lv], leaves: Lv, blobs: balls.map(([x, y, z, r]) => ({ c: [x, y, z], r })) };
  }
  // the apple tree of the orchards: low, gnarled and broad, a round crown of a few balls and red apples on it
  function apple(L, seed) {
    const t = L.branchTree({ seed, style: 'umbrella', height: 3.9, spread: 2.3, trunkR: 0.2, gnarl: 0.95, blobs: 5, leaf: ['#55703f', '#6b874a', '#97ad62'], bark: ['#5a4a3e', '#7a6656'], crown: 'round', detail: 1 });
    const R = L.rng(seed + 7), fruit = [];
    for (const b of t.blobs) for (let k = 0; k < 3; k++) {
      const a = R.range(0, 6.28), e = R.range(-0.2, 0.6), c = [b.c[0] + Math.cos(a) * Math.cos(e) * b.r * 0.98, b.c[1] + Math.sin(e) * b.r * 0.7, b.c[2] + Math.sin(a) * Math.cos(e) * b.r * 0.98];
      const P = L.icosphere(0); L.scale(P, 0.11); L.translate(P, c); L.paint(P, R() < 0.7 ? '#b9432e' : '#c99a3a'); fruit.push(P);
    }
    return { parts: [t.wood, L.combine([t.leaves, ...fruit])], leaves: t.leaves, blobs: t.blobs };
  }
  // a shrub of the undergrowth (hazel, holly): three or four low balls on the ground, no trunk, a darker green
  const UNDER = ['#3c5533', '#4d6a3d', '#6f8b50'];
  function shrub(L, seed) {
    const R = L.rng(seed), parts = [], cs = [], n = R.int(3, 4);
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.28 + R.range(-0.4, 0.4), d = i ? R.range(0.35, 0.6) : 0, r = (i ? R.range(0.45, 0.62) : R.range(0.65, 0.8)), c = [Math.cos(a) * d, r * 0.72 + (i ? 0 : 0.15), Math.sin(a) * d];
      const P = L.crownBlob(c, r, { seed: L.hashSeed(seed, 20 + i), detail: 0, squash: 0.85, lumpy: 0.12 });
      leafColour(L, P, c, r, UNDER, R); parts.push(P); cs.push({ c, r: r * 0.6 });
    }
    const Lv = L.combine(parts); L.bakeAO(Lv, { spheres: cs, ground: 0, groundReach: 0.4, strength: 0.3, min: 0.7 });
    return { parts: [Lv], leaves: Lv, blobs: cs };
  }
  // the far shape of a round-crowned tree: its three largest balls at 20 faces and a trunk of four sides
  function farRound(L, t, seed, pal) {
    const R = L.rng(seed), b = t.blobs.slice().sort((a, c) => c.r - a.r).slice(0, 3), top = Math.min(...b.map(q => q.c[1] - q.r * 0.3));
    const trunk = L.tube([[0, -0.15, 0], [0, top, 0]], [0.3, 0.16], 4, { capEnd: true, col: BARK[0], colEnd: BARK[1] });
    const balls = b.map((q, i) => { const P = L.crownBlob(q.c, q.r * 1.06, { seed: L.hashSeed(seed, i), detail: 0, squash: 0.74, lumpy: 0.08 }); leafColour(L, P, q.c, q.r, pal, R); return P; });
    return L.geometry([trunk, L.combine(balls)], { seed });
  }

  // The variants of a kind differ in their green as well as in their shape (reviewer of the depot, 17 December 2026: «every
  // tree is the same yellow-olive»): each variant's foliage is turned a little in hue (up to 8 degrees, towards blue-green
  // or towards yellow), made darker or lighter (up to 15 per cent) and more or less saturated, so that a wood shows darker
  // and lighter crowns side by side. The kinds keep their own palettes; the mean is a little darker and cooler than before.
  // Only the foliage (a green vertex: green above red and blue) is changed; the bark is kept. Built once: no cost a frame.
  const VARC = [[0.006, 0.94, 1.0], [0.022, 0.83, 1.06], [-0.018, 1.08, 0.94], [0.012, 0.9, 1.04], [-0.008, 1.02, 1.08], [0.02, 0.8, 0.98]];
  function recolour(geo, kind, i) {
    const C = geo.attributes && geo.attributes.color; if (!C) return;
    const n = kind.length, [dh, dv, ds] = VARC[(i + n * 3) % VARC.length], A = C.array, c = new T3.Color(), hsl = {};
    for (let v = 0; v < A.length; v += 3) {
      if (!(A[v + 1] > A[v] * 1.02 && A[v + 1] > A[v + 2])) continue;
      c.setRGB(A[v], A[v + 1], A[v + 2]).getHSL(hsl);
      c.setHSL((hsl.h + dh + 1) % 1, Math.min(1, hsl.s * ds), Math.min(1, hsl.l * dv));
      A[v] = c.r; A[v + 1] = c.g; A[v + 2] = c.b;
    }
    C.needsUpdate = true;
  }
  // a fuller crown (third round of the depot: «ball stacks», «an umbrella pine»): the kit's oak carries its clumps only
  // above 42 per cent of its height, at its twigs' ends, so a crown read as a layer of balls on a long bare fork. Three
  // clumps are added: one large inside (it fills the gaps between the balls: 20 faces, mostly hidden) and two lower on
  // the crown's sides, so that the crown is a dome coming down round the bole. About 180 triangles more a tree.
  function fuller(L, t, pal) {
    const B = t.blobs; if (!B || !B.length) return t;
    const R = L.rng(B.length * 31 + 7); let cx = 0, cy = 0, cz = 0, w = 0, lo = 1e9, rx = 0;
    for (const b of B) { const q = b.r * b.r; cx += b.c[0] * q; cy += b.c[1] * q; cz += b.c[2] * q; w += q; lo = Math.min(lo, b.c[1] - b.r * 0.5); }
    cx /= w; cy /= w; cz /= w; for (const b of B) rx = Math.max(rx, Math.hypot(b.c[0] - cx, b.c[2] - cz) + b.r * 0.6);
    const add = [[cx, cy - 0.1, cz, rx * 0.72, 0]], a0 = R.range(0, 6.28);
    for (let k = 0; k < 2; k++) { const a = a0 + k * 3.14 + R.range(-0.4, 0.4); add.push([cx + Math.cos(a) * rx * 0.48, Math.max(lo + 0.2, cy - rx * 0.32), cz + Math.sin(a) * rx * 0.48, rx * 0.5, 1]); }
    const P = add.map(([x, y, z, r, d], i) => { const Q = L.crownBlob([x, y, z], r, { seed: L.hashSeed(B.length, 90 + i), detail: d, squash: 0.78, lumpy: 0.1, flatBottom: 0.3 }); leafColour(L, Q, [x, y, z], r, pal, R); return Q; });
    const leaves = L.combine([t.leaves, ...P]), blobs = B.concat(add.map(([x, y, z, r]) => ({ c: [x, y, z], r })));
    return Object.assign({}, t, { leaves, parts: [t.wood, leaves], blobs });
  }
  function kitTrees(extra) {
    const L = window.LPK; if (!L) return null;
    const out = [], far = {};
    const fit = (k, i, built, geo) => {                            // the crown's bounds, for the trees that hide our men
      recolour(geo, k, i);
      const b = L.bounds(built.leaves), rx = Math.max(Math.abs(b.lo[0]), b.hi[0], Math.abs(b.lo[2]), b.hi[2]);
      out.push({ key: k + i, kind: k, geo, cy: (b.lo[1] + b.hi[1]) / 2, ry: (b.hi[1] - b.lo[1]) / 2, rx, low: b.lo[1] });
    };
    const OAK = [2, 3, 6, 8, 11, 14], UMB = [4, 7, 9], PIN = [5, 12, 21];
    const RD = extra ? ROUND : {}, OPAL = extra ? OAK_R : SAGE;              // the open world: round crowns (above)
    // the open world and the depot (extra; reviewer of the depot, third round: «ball stacks», «an umbrella pine»): the oak's
    // crown of nine smaller clumps that run together into one mass instead of six or seven large balls, and the lone
    // trees of the fields (kind 'umbrella', 30 per cent of the broad-leaved trees outside the woods) no longer a flat
    // parasol on a long bare fork, which reads as a Mediterranean pine: a lime of the Lorraine fields, a short bole under
    // a tall rounded crown of ten clumps
    const XO = extra ? { blobs: 9 } : {}, XU = extra ? { style: 'oak', height: 7.2, spread: 3.0, gnarl: 0.35, reach: 0.22, blobs: 9, padR: 1.6 } : {};
    const XF = extra ? t => fuller(L, t, OPAL) : t => t;
    OAK.forEach((s, i) => { const t = XF(L.branchTree(Object.assign({ seed: s, style: 'oak', height: 6.2, leaf: OPAL }, RD, XO))); fit('oak', i, t, L.geometry(t.parts, { seed: s })); if (!i) far.oak = t; });
    UMB.forEach((s, i) => { const t = XF(L.branchTree(Object.assign({ seed: s, style: 'umbrella', height: 6.4, leaf: OPAL }, RD, XU))); fit('umbrella', i, t, L.geometry(t.parts, { seed: s })); if (!i) far.umbrella = t; });
    PIN.forEach((s, i) => { const t = conifer(L, s, 7.5); fit('pine', i, t, L.geometry(t.parts, { seed: s })); });
    const xfar = {};
    if (extra) for (const [k, E] of Object.entries(EXTRA)) E.seeds.forEach((s, i) => { const t = E.own ? E.own(L, s) : (k === 'birch' ? (x => x) : (x => fuller(L, x, E.o.leaf)))(L.branchTree(Object.assign({ seed: s }, E.o, ROUND))); fit(k, i, t, L.geometry(t.parts, { seed: s })); out[out.length - 1].hk = E.hk; if (!i) xfar[k] = [t, s, E.o.leaf, E.own]; });
    if (extra) [61, 63, 67].forEach((s, i) => { const t = poplar(L, s, 12); fit('poplar', i, t, L.geometry(t.parts, { seed: s })); out[out.length - 1].hk = 2.0; });   // the high roads' rows
    // the new kinds of the open world (vegetation v4): weeping willows, apple trees and the undergrowth's shrubs
    if (extra) {
      [71, 73].forEach((s, i) => { const t = weeping(L, s); fit('weeping', i, t, L.geometry(t.parts, { seed: s })); out[out.length - 1].hk = 1.22; });
      [81, 83, 85].forEach((s, i) => { const t = apple(L, s); fit('apple', i, t, L.geometry(t.parts, { seed: s })); out[out.length - 1].hk = 0.62; });
      [91, 93, 95, 97].forEach((s, i) => { const t = shrub(L, s); fit('shrub', i, t, L.geometry(t.parts, { seed: s, facet: 0.08 })); out[out.length - 1].hk = 0.42; });
    }
    // far shapes: the first variant of each kind, reduced
    const farOf = (t, seed, pal = SAGE) => {
      const R = L.rng(seed), b = t.blobs.slice().sort((a, c) => c.r - a.r).slice(0, 3), top = Math.min(...b.map(q => q.c[1] - q.r * 0.3));
      const trunk = L.tube([[0, -0.15, 0], [0, top, 0]], [0.3, 0.16], 4, { capEnd: true, col: BARK[0], colEnd: BARK[1] });
      const pads = b.map((q, i) => { const P = L.padBlob(q.c, q.r, q.r * 0.68, { seed: L.hashSeed(seed, i), sides: 5 }); leafColour(L, P, q.c, q.r, pal, R); return P; });
      return L.geometry([trunk, L.combine(pads)], { seed });
    };
    const fo = extra ? (t, s, pal = OAK_R) => farRound(L, t, s, pal) : farOf;
    const fg = { oak: fo(far.oak, 2), umbrella: fo(far.umbrella, 4), pine: L.geometry(conifer(L, 5, 7.5, true).parts, { seed: 5 }) };
    for (const [k, [t, s, pal, own]] of Object.entries(xfar)) fg[k] = own ? L.geometry(own(L, s, true).parts, { seed: s }) : fo(t, s, pal);
    if (extra) {
      fg.poplar = L.geometry(poplar(L, 61, 12, true).parts, { seed: 61 });
      fg.weeping = L.geometry(weeping(L, 71, true).parts, { seed: 71 });
      fg.apple = farRound(L, apple(L, 81), 81, ['#55703f', '#6b874a', '#97ad62']);
      fg.shrub = L.geometry(shrub(L, 91).parts, { seed: 91 });              // (the shrubs are not drawn far off: web3d.js, layoutTrees)
    }
    return { variants: out, far: fg };
  }

  // ---------- small plants ----------
  // two-sided blades (both windings: the plants are drawn without back-face culling of their own)
  function blades(n, hMin, hMax, lean, w, base, tip, seed) {
    const R = rnd(seed), P = [], C = [], b = col(base), t = col(tip);
    for (let k = 0; k < n; k++) {
      const a = k / n * 6.28 + R() * 0.8, ca = Math.cos(a), sa = Math.sin(a), h = hMin + (hMax - hMin) * R(), l = lean * (0.6 + R() * 0.6), r0 = 0.02 + R() * 0.04;
      const v = [[r0 * ca - w * sa, 0, r0 * sa + w * ca], [r0 * ca + w * sa, 0, r0 * sa - w * ca], [(r0 + l) * ca, h, (r0 + l) * sa]];
      for (const tri of [[0, 1, 2], [1, 0, 2]]) for (const i of tri) { P.push(...v[i]); const c = i === 2 ? t : b; C.push(c.r, c.g, c.b); }
    }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
    return g;
  }
  // a fern: five fronds, each an arching strip of three segments, lighter at the tips
  function fern() {
    const P = [], C = [], b = col('#3f7a2e'), t = col('#7fb14c');
    for (let k = 0; k < 6; k++) {
      const a = k / 6 * 6.28 + 0.3, ca = Math.cos(a), sa = Math.sin(a), pts = [[0, 0], [0.18, 0.22], [0.36, 0.3], [0.52, 0.22]], ws = [0.02, 0.07, 0.06, 0.0];
      for (let s = 0; s < 3; s++) {
        const [r0, y0] = pts[s], [r1, y1] = pts[s + 1], w0 = ws[s], w1 = ws[s + 1];
        const q = [[r0 * ca - w0 * sa, y0, r0 * sa + w0 * ca], [r0 * ca + w0 * sa, y0, r0 * sa - w0 * ca], [r1 * ca + w1 * sa, y1, r1 * sa - w1 * ca], [r1 * ca - w1 * sa, y1, r1 * sa + w1 * ca]];
        const c0 = b.clone().lerp(t, s / 3), c1 = b.clone().lerp(t, (s + 1) / 3), cs = [c0, c0, c1, c1];
        for (const tri of [[0, 1, 2], [0, 2, 3], [1, 0, 2], [2, 0, 3]]) for (const i of tri) { P.push(...q[i]); C.push(cs[i].r, cs[i].g, cs[i].b); }
      }
    }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
    return g;
  }
  function plants() {
    const box = (w, h, d) => new T3.BoxGeometry(w, h, d);
    // cow parsley (verges): a stem and two flat white umbels
    const umbel = merge([piece(box(0.02, 0.62, 0.02), '#6a9440', 0, 0.31, 0), piece(new T3.CylinderGeometry(0.1, 0.05, 0.03, 6), '#f3f0e2', 0, 0.63, 0),
      piece(box(0.015, 0.25, 0.015), '#6a9440', 0.05, 0.4, 0, 0, 0, -0.5), piece(new T3.CylinderGeometry(0.07, 0.035, 0.025, 6), '#eeeadb', 0.12, 0.52, 0)]);
    // foxglove (wood edges and banks): a stem with a spike of bells, pink to purple
    const spike = merge([piece(box(0.025, 0.5, 0.025), '#557f36', 0, 0.25, 0), piece(new T3.ConeGeometry(0.07, 0.34, 6), '#c95a9d', 0, 0.62, 0),
      piece(new T3.ConeGeometry(0.035, 0.1, 5), '#e6a3c8', 0, 0.82, 0), piece(box(0.14, 0.015, 0.05), '#557f36', 0.06, 0.06, 0, 0, 0, 0.3)]);
    // toadstools (woods): a pale stem and a red cap
    const toad = merge([piece(new T3.CylinderGeometry(0.025, 0.03, 0.1, 5), '#efe6cf', 0, 0.05, 0), piece(new T3.ConeGeometry(0.075, 0.06, 6), '#c8402c', 0, 0.12, 0),
      piece(new T3.CylinderGeometry(0.075, 0.075, 0.012, 6), '#efe6cf', 0, 0.09, 0)]);
    // the kit's rocks (one of 20 broken faces, 1 m across, sitting on y = 0): grey, and mossy for the woods
    const Lk = window.LPK, rock = (o) => Lk ? Lk.geometry(Lk.rock(Object.assign({ size: 0.5, detail: 0 }, o)), { seed: o.seed }) : merge([piece(new T3.IcosahedronGeometry(0.5, 0), '#9a968c')]);
    return {
      tall: blades(7, 0.32, 0.55, 0.14, 0.035, '#5a8a33', '#c2d67a', 17),                     // tall grass of the verges and banks
      // the woods (visual audit, 3 December 2026): a low bush of a few faceted clumps for the edges and the
      // undergrowth, and a fallen log with moss on its back and a stump at one end
      bush: merge([piece(new T3.IcosahedronGeometry(0.55, 0), '#4f7a38', 0, 0.38, 0), piece(new T3.IcosahedronGeometry(0.42, 0), '#5f8a42', 0.45, 0.3, 0.12),
        piece(new T3.IcosahedronGeometry(0.38, 0), '#456c31', -0.36, 0.28, -0.2), piece(new T3.IcosahedronGeometry(0.3, 0), '#6b9548', 0.1, 0.62, -0.1)]),
      log: merge([piece(new T3.CylinderGeometry(0.2, 0.24, 2.6, 7), '#6a4b33', 0, 0.2, 0, 0, 0, Math.PI / 2), piece(new T3.BoxGeometry(1.7, 0.06, 0.24), '#6f8f45', -0.2, 0.42, 0),
        piece(new T3.CylinderGeometry(0.205, 0.205, 0.02, 7), '#c9a274', 1.3, 0.2, 0, 0, 0, Math.PI / 2), piece(new T3.CylinderGeometry(0.06, 0.08, 0.5, 5), '#5c412c', 0.5, 0.35, 0.18, 0.6, 0, 0)]),
      // a clump of corn stalks with their ears (the open world's fields, visual audit, 3 December 2026), white: tinted per crop.
      // Light (the depot's patchwork, 17 December 2026: some 4 000 clumps in view): each stalk two crossed blades, each ear
      // a three-sided open cone, 35 triangles a clump (120 with boxes before)
      stalks: (() => { const P = [], Cc = [], st = col('#e4dcc0');
        for (const [x, z, h] of [[-0.08, 0.02, 0.86], [0.06, -0.05, 0.8], [0.01, 0.08, 0.92], [0.1, 0.06, 0.74], [-0.04, -0.09, 0.78]])
          for (const [dx, dz] of [[0.012, 0], [0, 0.012]]) for (const w of [1, -1]) { const v = [[x - dx * w, 0, z - dz * w], [x + dx * w, 0, z + dz * w], [x, h, z]]; for (const q of v) { P.push(...q); Cc.push(st.r, st.g, st.b); } }
        const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(Cc, 3)); g.computeVertexNormals();
        const ears = [[-0.08, 0.02, 0.86], [0.06, -0.05, 0.8], [0.01, 0.08, 0.92], [0.1, 0.06, 0.74], [-0.04, -0.09, 0.78]].map(([x, z, h]) => piece(new T3.ConeGeometry(0.035, 0.17, 3, 1, true), '#ffffff', x, h + 0.06, z));
        return merge([g, ...ears]); })(),
      fern: fern(), umbel, spike, toad, rock: rock({ seed: 3 }), moss: rock({ seed: 7, moss: 1, col2: '#a9a796' })
    };
  }

  // ---------- the open world's hedges and banks (vegetation v4, 9 December 2026) ----------
  // a hedge clump: two or three faceted balls (20 faces each) side by side along x, foot at y = 0, 1 m high, white
  // (tinted per instance), its top lit warm and its underside cool as the trees'
  function hedgeClump() {
    const L = window.LPK; if (!L) return merge([piece(new T3.IcosahedronGeometry(0.6, 0), '#ffffff', 0, 0.5, 0)]);
    const P = [[0, 0.5, 0, 0.55], [0.42, 0.42, 0.1, 0.42], [-0.4, 0.45, -0.08, 0.45]].map(([x, y, z, r], i) => {
      const b = L.crownBlob([x, y, z], r, { seed: 140 + i, detail: 0, squash: 1.0, lumpy: 0.1 }); L.paint(b, '#ffffff');
      L.shade(b, (v) => 0.72 + 0.42 * Math.max(0, Math.min(1, v[1] / 0.95)));
      return b; });
    return L.geometry([L.combine(P)], { seed: 141, facet: 0.08 });
  }
  // the plants of the banks and the forest floor, for forest3d.js (instanced, tinted per instance where white):
  // reed: a clump of a dozen tall blades and three bulrush heads (1.2 to 1.9 m); iris: sword leaves and two yellow flags;
  // sedge: a low arching tussock; gravel: a flat, faceted shingle patch with a few pebbles (1 m across); root: a root
  // running out of a bank and down across a way (2.3 m along x, from y = 0.35 to the ground); bigFern: the wood fern,
  // larger; log: a fallen trunk with moss and a broken stub; split: a split log for a footbridge (1 m along x, flat top)
  function bankPlants() {
    const L = window.LPK, out = {}, R = rnd(431);
    const strip = (P, C, a, b, w, c0, c1) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[2]) || 1, nx = -d[2] / l * w, nz = d[0] / l * w;
      const q = [[a[0] - nx, a[1], a[2] - nz], [a[0] + nx, a[1], a[2] + nz], b]; for (const tri of [[0, 1, 2], [1, 0, 2]]) for (const i of tri) { P.push(...q[i]); const c = i === 2 ? c1 : c0; C.push(c.r, c.g, c.b); } };
    const geo = (P, C) => { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g; };
    { const P = [], C = [], b = col('#4e6e2c'), t = col('#8fa452');                // reeds and bulrushes: a green clump, straw tips here and there
      for (let i = 0; i < 14; i++) { const a = R() * 6.28, d = R() * 0.45, h = 1.0 + R() * 0.9, lx = (R() - 0.5) * 0.6, x = Math.cos(a) * d, z = Math.sin(a) * d;
        strip(P, C, [x, 0, z], [x + lx, h, z + (R() - 0.5) * 0.6], 0.075, i % 3 ? b : col('#5d7a32'), i % 5 ? t : col('#c2b97e')); }
      const g = geo(P, C), heads = [];
      for (let i = 0; i < 2; i++) { const a = R() * 6.28, d = R() * 0.3, h = 1.25 + R() * 0.5; heads.push(piece(new T3.CylinderGeometry(0.05, 0.05, 0.24, 4, 1, true), '#7a5134', Math.cos(a) * d, h, Math.sin(a) * d)); }   // bulrush heads (open tubes: 8 triangles each)
      out.reed = merge([g.toNonIndexed ? g : g, ...heads].map(x => x.index ? x.toNonIndexed() : x)); }
    { const P = [], C = [], b = col('#4f7a3a'), t = col('#8fb25a');                // flag iris
      for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + R() * 0.3, h = 0.55 + R() * 0.35, x = Math.cos(a) * 0.08, z = Math.sin(a) * 0.08; strip(P, C, [x, 0, z], [x + Math.cos(a) * 0.18, h, z + Math.sin(a) * 0.18], 0.045, b, t); }
      out.iris = merge([geo(P, C), piece(new T3.ConeGeometry(0.07, 0.12, 5), '#e8c33a', 0.12, 0.7, 0.05, Math.PI, 0, 0), piece(new T3.ConeGeometry(0.06, 0.1, 5), '#f0cf48', -0.1, 0.62, -0.06, Math.PI, 0, 0)]); }
    { const P = [], C = [], b = col('#ffffff'), t = col('#d8dcc0');                // sedge tussock (tinted)
      for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28 + R() * 0.3, h = 0.32 + R() * 0.25, r = 0.35 + R() * 0.2; strip(P, C, [0, 0, 0], [Math.cos(a) * r, h, Math.sin(a) * r], 0.04, b, t); }
      out.sedge = geo(P, C); }
    if (L) {
      const G = L.part(), n = 9;                                                 // gravel: a low, irregular disc and pebbles
      const ring = []; for (let i = 0; i < n; i++) { const a = i / n * 6.28, r = 0.5 * (0.75 + R() * 0.35); ring.push(L.vert(G, Math.cos(a) * r, 0.02 + R() * 0.02, Math.sin(a) * r)); }
      const c0 = L.vert(G, 0, 0.05, 0); for (let i = 0; i < n; i++) G.t.push(c0, ring[(i + 1) % n], ring[i]);
      L.paint(G, '#b6ad98'); L.shade(G, (v) => 0.92 + v[1] * 2);
      const pb = []; for (let i = 0; i < 6; i++) { const p = L.icosphere(0); L.scale(p, [0.06 + R() * 0.06, 0.04 + R() * 0.03, 0.05 + R() * 0.05]); L.translate(p, [(R() - 0.5) * 0.7, 0.03, (R() - 0.5) * 0.7]); L.paint(p, R() < 0.5 ? '#9c968a' : '#c4bca8'); pb.push(p); }
      out.gravel = L.geometry([G, L.combine(pb)], { seed: 433, facet: 0.1 });
      const root = L.tube([[0, 0.35, 0], [0.5, 0.3, 0.06], [1.2, 0.1, -0.05], [2.3, 0.03, 0.08]], [0.1, 0.08, 0.05, 0.02], 4, { capEnd: true, col: '#5b4130', colEnd: '#6e5038', seed: 435, wobble: 0.15 });
      const twig = L.tube([[0.7, 0.24, 0.03], [1.0, 0.12, 0.35], [1.4, 0.03, 0.5]], [0.04, 0.03, 0.015], 4, { capEnd: true, col: '#5b4130', colEnd: '#6e5038' });
      out.root = L.geometry([root, twig], { seed: 435 });
      const split = L.tube([[-0.5, 0, 0], [0.5, 0, 0]], [0.21, 0.21], L.ngon(7, 1, 437), { capStart: true, capEnd: true, col: '#6e5038', up: [0, 1, 0] });
      L.deform(split, (v) => [v[0], Math.min(v[1], 0.08), v[2]]); L.shade(split, (v) => (v[1] > 0.07 ? 1.35 : 1));   // the flat, paler top of a split log
      out.split = L.geometry([split], { seed: 437, facet: 0.06 });
      const stake = L.tube([[0, -0.3, 0], [0, 0.55, 0]], [0.07, 0.06], 5, { capEnd: 'point', pointLen: 0.6, col: '#5f4532', colEnd: '#73563e' });
      out.stake = L.geometry([stake], { seed: 439 });
    }
    const pl = plants(); out.fern = pl.fern; out.log = pl.log; out.moss = pl.moss; out.bush = pl.bush;
    return out;
  }

  // ---------- the light plants of the depot's country (forest3d.js depotPlants, 17 December 2026) ----------
  // Small things seen from the camera's height by the thousand: each is a few dozen triangles (the wild plants of
  // wildlife.js, 270 to 400 triangles each, cost 400 000 triangles a frame in the depot). White or grey where it is tinted
  // per instance. tuft: a clump of tall grass or sedge (0.4 to 0.8 m; 16 triangles); flower: a clump of stems with flat
  // heads (white heads, tinted to the flower's colour; 16 triangles); mound: a low faceted mound for brambles, nettles and
  // wild roses (20 triangles); frond: bracken, five arching fronds (40 triangles); mole: a molehill of bare earth.
  function meadowPlants() {
    const R = rnd(733), geo = (P, C) => { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g; };
    const tuft = blades(8, 0.38, 0.8, 0.16, 0.04, '#8a8a8a', '#ffffff', 29);
    const P = [], C = [], stem = [0.62, 0.72, 0.55], head = [1, 1, 1];
    for (let k = 0; k < 4; k++) {                                              // the flower: four stems, each with a flat head of three petals
      const a = k / 4 * 6.28 + R() * 0.7, d = 0.05 + R() * 0.12, x = Math.cos(a) * d, z = Math.sin(a) * d, h = 0.22 + R() * 0.2, w = 0.012;
      for (const tri of [[[x - w, 0, z], [x + w, 0, z], [x, h, z]], [[x + w, 0, z], [x - w, 0, z], [x, h, z]]]) for (const v of tri) { P.push(...v); C.push(...stem); }
      const r = 0.05 + R() * 0.03, b = R() * 6.28;
      for (const s of [1, -1]) { const q = [0, 1, 2].map(j => [x + Math.cos(b + j * 2.09) * r, h + 0.01, z + Math.sin(b + j * 2.09) * r]); for (const v of (s > 0 ? q : [q[0], q[2], q[1]])) { P.push(...v); C.push(...head); } }
    }
    const flower = geo(P, C);
    const m = new T3.IcosahedronGeometry(0.5, 0).toNonIndexed(), mp = m.attributes.position.array, mc = [];
    for (let i = 0; i < mp.length; i += 3) { const y = mp[i + 1]; mp[i] *= 1 + (R() - 0.5) * 0.25; mp[i + 1] = Math.max(-0.05, y * 0.75 + 0.3); mp[i + 2] *= 1 + (R() - 0.5) * 0.25; const l = 0.7 + 0.45 * Math.max(0, Math.min(1, mp[i + 1] / 0.7)); mc.push(l, l, l); }
    m.setAttribute('color', new T3.Float32BufferAttribute(mc, 3)); m.computeVertexNormals();
    // (third round: the flat fronds caught the sun as pale paper; each half of a frond now falls away from a raised midrib,
    // two facets in two tones, and the frond is darker: 80 triangles)
    const F = [], FC = [], fb = [0.42, 0.42, 0.42], fm = [0.8, 0.8, 0.8], fe = [0.62, 0.62, 0.62];
    for (let k = 0; k < 5; k++) {                                              // bracken: five fronds of two segments, arching out
      const a = k / 5 * 6.28 + R() * 0.5, ca = Math.cos(a), sa = Math.sin(a), pts = [[0, 0], [0.3, 0.5], [0.62, 0.4]], ws = [0.02, 0.12, 0.01];
      const P3 = (r, y, w, dy) => [r * ca - w * sa, y + dy, r * sa + w * ca];
      for (let s = 0; s < 2; s++) { const [r0, y0] = pts[s], [r1, y1] = pts[s + 1], w0 = ws[s], w1 = ws[s + 1];
        const m0 = P3(r0, y0, 0, 0), m1 = P3(r1, y1, 0, 0);
        for (const sd of [1, -1]) { const e0 = P3(r0, y0, w0 * sd, -w0 * 0.55), e1 = P3(r1, y1, w1 * sd, -w1 * 0.55), cm = s ? fm : fb, ce = s ? fe : fb;
          const T = sd > 0 ? [[m0, e0, e1], [m0, e1, m1]] : [[e0, m0, m1], [e0, m1, e1]], TC = sd > 0 ? [[cm, ce, fe], [cm, fe, fm]] : [[ce, cm, fm], [ce, fm, fe]];
          T.forEach((t, j) => { for (const o of [[0, 1, 2], [0, 2, 1]]) for (const i of o) { F.push(...t[i]); FC.push(...TC[j][i]); } }); } }
    }
    const frond = geo(F, FC);
    const mole = merge([piece(new T3.ConeGeometry(0.32, 0.16, 7, 1), '#6b5640', 0, 0.06, 0), piece(new T3.IcosahedronGeometry(0.06, 0), '#5e4b37', 0.22, 0.02, 0.1)]);
    return { tuft, flower, mound: m, frond, mole };
  }

  K.flora = { farTrees, kitTrees, plants, shade, hedgeClump, bankPlants, meadowPlants };
})();

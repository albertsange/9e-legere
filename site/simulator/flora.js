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
  // The trees of the regions (biome.js; built only for the open world, extra): pollarded willows (a short thick trunk
  // under a round silvery crown) and alders (narrow and dark) in the marsh and by the water, tall beeches with a grey
  // bark in the Ardennes, and walnut trees (broad and low) standing alone in the fields of Brabant. hk: the height
  // against the oak's (web3d.js scales each tree to the web's tree).
  const EXTRA = {
    willow: { seeds: [31, 33], o: { style: 'umbrella', height: 4.4, spread: 2.7, trunkR: 0.46, gnarl: 0.95, leaf: ['#6c7a63', '#84927a', '#aab49c'], bark: ['#5f5446', '#7d7262'] }, hk: 0.78 },
    alder: { seeds: [35, 37], o: { style: 'oak', height: 7.0, spread: 2.2, gnarl: 0.3, leaf: ['#4c5f40', '#5c7049', '#7b8c5d'], bark: ['#4f4a44', '#6c665e'] }, hk: 1.12 },
    beech: { seeds: [41, 43], o: { style: 'oak', height: 8.6, spread: 3.6, gnarl: 0.25, trunkR: 0.34, leaf: ['#587440', '#6a874c', '#93a866'], bark: ['#7d7a72', '#a39f95'] }, hk: 1.42 },
    birch: { seeds: [51, 53], o: { style: 'oak', height: 7.6, spread: 1.7, gnarl: 0.2, trunkR: 0.17, leaf: ['#7f9a4e', '#93ad5a', '#b6c878'], bark: ['#d9d6cc', '#b9b5aa'] }, hk: 1.05 },   // the woods' edges and clearings (visual audit, 3 December 2026)
    walnut: { seeds: [45, 47], o: { style: 'umbrella', height: 6.0, spread: 3.9, gnarl: 0.6, leaf: ['#687848', '#7a8a52', '#9fa96e'], bark: ['#5e5248', '#857868'] }, hk: 1.0 }
  };
  function kitTrees(extra) {
    const L = window.LPK; if (!L) return null;
    const out = [], far = {};
    const fit = (k, i, built, geo) => {                            // the crown's bounds, for the trees that hide our men
      const b = L.bounds(built.leaves), rx = Math.max(Math.abs(b.lo[0]), b.hi[0], Math.abs(b.lo[2]), b.hi[2]);
      out.push({ key: k + i, kind: k, geo, cy: (b.lo[1] + b.hi[1]) / 2, ry: (b.hi[1] - b.lo[1]) / 2, rx, low: b.lo[1] });
    };
    const OAK = [2, 3, 6, 8, 11, 14], UMB = [4, 7, 9], PIN = [5, 12, 21];
    OAK.forEach((s, i) => { const t = L.branchTree({ seed: s, style: 'oak', height: 6.2, leaf: SAGE }); fit('oak', i, t, L.geometry(t.parts, { seed: s })); if (!i) far.oak = t; });
    UMB.forEach((s, i) => { const t = L.branchTree({ seed: s, style: 'umbrella', height: 6.4, leaf: SAGE }); fit('umbrella', i, t, L.geometry(t.parts, { seed: s })); if (!i) far.umbrella = t; });
    PIN.forEach((s, i) => { const t = conifer(L, s, 7.5); fit('pine', i, t, L.geometry(t.parts, { seed: s })); });
    const xfar = {};
    if (extra) for (const [k, E] of Object.entries(EXTRA)) E.seeds.forEach((s, i) => { const t = L.branchTree(Object.assign({ seed: s }, E.o)); fit(k, i, t, L.geometry(t.parts, { seed: s })); out[out.length - 1].hk = E.hk; if (!i) xfar[k] = [t, s, E.o.leaf]; });
    // far shapes: the first variant of each kind, reduced
    const farOf = (t, seed, pal = SAGE) => {
      const R = L.rng(seed), b = t.blobs.slice().sort((a, c) => c.r - a.r).slice(0, 3), top = Math.min(...b.map(q => q.c[1] - q.r * 0.3));
      const trunk = L.tube([[0, -0.15, 0], [0, top, 0]], [0.3, 0.16], 4, { capEnd: true, col: BARK[0], colEnd: BARK[1] });
      const pads = b.map((q, i) => { const P = L.padBlob(q.c, q.r, q.r * 0.68, { seed: L.hashSeed(seed, i), sides: 5 }); leafColour(L, P, q.c, q.r, pal, R); return P; });
      return L.geometry([trunk, L.combine(pads)], { seed });
    };
    const fg = { oak: farOf(far.oak, 2), umbrella: farOf(far.umbrella, 4), pine: L.geometry(conifer(L, 5, 7.5, true).parts, { seed: 5 }) };
    for (const [k, [t, s, pal]] of Object.entries(xfar)) fg[k] = farOf(t, s, pal);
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
      // a clump of corn stalks with their ears (the open world's fields, visual audit, 3 December 2026), white: tinted per crop
      stalks: merge([[-0.08, 0.02, 0.86], [0.06, -0.05, 0.8], [0.01, 0.08, 0.92], [0.1, 0.06, 0.74], [-0.04, -0.09, 0.78]].flatMap(([x, z, h]) => [
        piece(box(0.018, h, 0.018), '#e4dcc0', x, h / 2, z), piece(box(0.045, 0.13, 0.045), '#ffffff', x, h + 0.04, z)])),
      fern: fern(), umbel, spike, toad, rock: rock({ seed: 3 }), moss: rock({ seed: 7, moss: 1, col2: '#a9a796' })
    };
  }

  K.flora = { farTrees, kitTrees, plants, shade };
})();

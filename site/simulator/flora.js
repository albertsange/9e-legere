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

  // ---------- the trees (trees3d.js, 23 December 2026: grown forms, no balls) ----------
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
  // hk: the height of a kind against the oak's (web3d.js scales each tree to the web's tree)
  const HK = { willow: 0.78, alder: 1.12, beech: 1.42, birch: 1.05, walnut: 1, poplar: 2, weeping: 1.22, apple: 0.62, shrub: 0.42 };
  // Every tree of the game: for each kind its seeded variants (geo), the same variants plainer (shade: what casts their
  // shadow; the undergrowth and «Plantes: Simple» are drawn with these too) and the far shape of the kind.
  // rich: true (Alta, HD: every leaf close by), false (the plain shapes) or 'low' (Arbres «Simples»: the plain shapes, one a kind)
  function kitTrees(rich = true) {
    const low = rich === 'low'; if (low) rich = false;
    const T = window.V3D_TREES, L = window.LPK; if (!T || !L) return null;
    const out = [], far = {};
    for (const [k, S] of Object.entries(T.SEEDS)) {
      (low ? S.slice(0, 1) : S).forEach((s, i) => {
        const plain = T.make(k, s, 1), near = rich ? T.make(k, s, 0) : plain, geo = L.geometry(near.parts, { seed: s }), shadow = rich ? L.geometry(plain.parts, { seed: s }) : geo; recolour(geo, k, i); if (shadow !== geo) recolour(shadow, k, i);
        const b = L.bounds(near.leaves), rx = Math.max(Math.abs(b.lo[0]), b.hi[0], Math.abs(b.lo[2]), b.hi[2]);                                   // the crown's bounds, for the trees that hide our men
        out.push({ key: k + i, kind: k, geo, shadow, cy: (b.lo[1] + b.hi[1]) / 2, ry: (b.hi[1] - b.lo[1]) / 2, rx, low: b.lo[1], hk: HK[k] });
      });
      if (k !== 'shrub') { far[k] = L.geometry(T.make(k, S[0], 2).parts, { seed: S[0] }); recolour(far[k], k, 0); } else far[k] = L.geometry(T.make(k, S[0], 1).parts, { seed: S[0] });   // (the shrubs are not drawn far off: web3d.js, layoutTrees)
    }
    return { variants: out, far };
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
  // the wild bush of the woods' edges: the undergrowth's shrub (trees3d.js)
  function wildBush() { const g = window.LPK.geometry(window.V3D_TREES.make('shrub', 95, 1).parts, { seed: 95 }); return g.index ? g.toNonIndexed() : g; }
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
      bush: wildBush(),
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
  // a stretch of hedge (trees3d.js) along x, foot at y = 0, 1 m high, white
  // (tinted per instance), its top lit warm and its underside cool as the trees'
  function hedgeClump(rich = true) { return window.LPK.geometry([window.V3D_TREES.hedge(rich ? 0 : 1)], { seed: 141, facet: 0.08 }); }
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

// 9e Simulator · web3d prototype: the vegetation of the open world, after the concept art (view only, 9 December 2026).
//
// Round v4 of the art direction (docs/ART_DIRECTION_V4.md; .claude/skills/lowpoly-vegetation/SKILL.md). The shapes are
// flora.js's; this file places them in the open world (level.world) and nowhere else. Nothing here touches the web game:
// the men walk only through DRILL on the data's ways (campaign/c1-world.js), and everything drawn here stands off them.
//
// window.V3D_FOREST.trees(L, items, { rich }) gives web3d.js more trees for its instanced tree meshes (their LOD, their
// streaming, the see-through crowns over our men and the trunks the men step round come with them), each marked `own`
// so that it draws its own random numbers:
//   - the undergrowth of every wood: low shrubs (hazel, holly; `under`, not drawn far off) and young trees between the
//     tall ones, so that a wood reads as one mass of mixed sizes and not as a grid of lone trees;
//   - hedgerow trees standing in the hedges, every 10 to 30 m;
//   - weeping willows, pollards and alders along the rivers and the larger brooks;
//   - an orchard or two of apple trees outside each town.
// window.V3D_FOREST.dress(L, items, root, { trees, flora }) adds the meshes, cut into squares of 768 m (a Group each, so
// that web3d.js's streamTick hides those beyond the drawing distance and the view culls those out of sight):
//   - the forest tracks (data `forest: true`): a sunken way between two earth banks topped with moss, roots running out
//     of the banks and across the way, big ferns and mossy stones on the banks, fallen logs beside it;
//   - the log footbridges where a way crosses a forest brook (data `footbridge: true`);
//   - a low earth bank under every hedge;
//   - along every river and brook: reed beds in runs, sedge tussocks, flag irises and shingle at the water's edge, never
//     on a bridge, a ford or a way.
// Levels (Configuració → Gràfics): Arbres «Simples» (Baixa) gets only the footbridges; «Detallats» (Mitjana) the trees,
// the track banks, the logs, the hedge banks and the reeds; Plantes «Rica» (Alta, HD) adds the denser undergrowth, the
// roots, the ferns, the stones, the irises, the sedge and the shingle.
(() => {
  'use strict';
  const K = window.V3D_KIT; if (!K) return;
  const T3 = K.T3, TAU = Math.PI * 2, CH = 768;
  const segD = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], q = dx * dx + dy * dy, k = q ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / q)) : 0; return Math.hypot(x - a[0] - k * dx, y - a[1] - k * dy); };
  const inPoly = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const bbox = (P) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of P) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } return [x0, y0, x1, y1]; };
  const ptsOf = (l) => l.map(p => Array.isArray(p) ? p : [p.x, p.y]);
  // The nearest of many lines (each [points, half width]) through a grid of 16 m cells: d(x, y) is the distance to the
  // nearest line's edge, exact within 24 m of a line (1e9 farther).
  function lineGrid(lines) {
    const C = 16, E = 24, m = new Map();
    for (const [pts, off] of lines) for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], e = off + E;
      for (let cy = Math.floor((Math.min(a[1], b[1]) - e) / C); cy <= Math.floor((Math.max(a[1], b[1]) + e) / C); cy++)
        for (let cx = Math.floor((Math.min(a[0], b[0]) - e) / C); cx <= Math.floor((Math.max(a[0], b[0]) + e) / C); cx++) {
          const k = cx * 65536 + cy; let L = m.get(k); if (!L) m.set(k, L = []); L.push([a, b, off]);
        }
    }
    return (x, y) => { const L = m.get(Math.floor(x / C) * 65536 + Math.floor(y / C)); let d = 1e9; if (L) for (const [a, b, off] of L) d = Math.min(d, segD(x, y, a, b) - off); return d; };
  }
  // polygons (fields, ponds) and boxes (houses) that nothing of ours may stand in, through a grid of 64 m cells
  function blockGrid(items) {
    const C = 64, m = new Map(), add = (bb, test) => { for (let cy = Math.floor(bb[1] / C); cy <= Math.floor(bb[3] / C); cy++) for (let cx = Math.floor(bb[0] / C); cx <= Math.floor(bb[2] / C); cx++) {
      const k = cx * 65536 + cy; let L = m.get(k); if (!L) m.set(k, L = []); L.push([bb, test]); } };
    for (const it of items) {
      if ((it._k === 'field' && (it._a[1] || {}).kind !== 'meadow') || it._k === 'pond') { const P = it._a[0]; if (P && P.length > 2) add(bbox(P), (x, y) => inPoly(x, y, P)); }
      else if (it._k === 'building' && it._a[0] && it._a[0].x != null) { const b = it._a[0], r = Math.max(b.w || 8, b.h || 8) / 2 + 5; add([b.x - r, b.y - r, b.x + r, b.y + r], () => true); }
    }
    return (x, y) => { const L = m.get(Math.floor(x / C) * 65536 + Math.floor(y / C)); return !!L && L.some(([bb, t]) => x > bb[0] && x < bb[2] && y > bb[1] && y < bb[3] && t(x, y)); };
  }
  // the context of a level's open world: its ways, waters, blocks, woods and the walks' own ground
  function context(L, items) {
    const WD = window.WALK_OPEN && WALK_OPEN[L.walk || 'mon1'];
    const roads = items.filter(it => it._k === 'road').map(it => window.MapKit ? MapKit.smooth(it._a[0]) : it._a[0]);
    const waters = items.filter(it => it._k === 'river' && it.line).map(it => ({ l: ptsOf(it.line), w: it.width || 3 }));
    const WB = WD ? (WD.blocks || []).map(b => b.box) : [], places = (WD && WD.places) || [];
    const crossings = items.filter(it => it._k === 'bridge' || it._k === 'ford').map(it => { const [x, y, ang, o = {}] = it._a; return [x, y, ang, it._k === 'bridge' ? ((o.span || 10) + 3) / 2 + 4 : (o.n || 6) * (o.step || 0.85) / 2 + 3, it._k === 'bridge' ? (o.width || 3.5) / 2 + 4 : 4.5]; });
    return {
      D: WD, roads, waters, places, roadD: lineGrid(roads.map(l => [l, 0])), wetD: lineGrid(waters.map(w => [w.l, w.w / 2])), blocked: blockGrid(items),
      inWalk: (x, y, m = 4) => WB.some(b => x > b[0] - m && x < b[2] + m && y > b[1] - m && y < b[3] + m),
      town: (x, y, m = 10) => places.some(p => p.k === 'town' && Math.hypot(p.x - x, p.y - y) < (p.r || 30) + m),
      crossing: (x, y) => crossings.some(([cx, cy, a, hu, hv]) => { const dx = x - cx, dy = y - cy, c = Math.cos(a), s = Math.sin(a); return Math.abs(dx * c + dy * s) < hu && Math.abs(-dx * s + dy * c) < hv; }),
      woods: items.filter(it => it._k === 'wood' && it.poly && it.trees)
    };
  }

  // ---------- the foot on the drawn ground (23 December 2026) ----------
  // The ground is drawn in facets of 2.3 m (4.6 m in the far tiles): on a convex rim they lie below hgt(), and on a slope
  // their corners are moved a little sideways. sink() is how far a foot set at hgt() may stand above what is drawn; a
  // buried foot is not seen, a floating one is.
  function sink(x, y) {
    const H = K.hgt, h = H(x, y); let c = 0, sl = 0;
    for (const e of [1.15, 2.3, 4.6]) { const a = H(x - e, y), b = H(x + e, y), d = H(x, y - e), f = H(x, y + e);
      c = Math.max(c, (h - Math.min((a + b) / 2, (d + f) / 2)) * (e > 4 ? 0.7 : 1)); if (e < 3) sl = Math.max(sl, Math.hypot(b - a, f - d) / (2 * e)); }
    return Math.max(0, c) + (sl > 0.15 ? Math.min(0.45, 0.5 * sl) : 0);
  }

  // ---------- the trees ----------
  function trees(L, items, o) {
    if (!L || !L.world) return [];
    const t0 = performance.now(), C = context(L, items), R = K.seeded(1907), out = [], n0 = { under: 0, young: 0, hedge: 0, bank: 0, apple: 0 };
    const own = (t) => { t.own = true; out.push(t); };
    // 1. the undergrowth: in every wood, one plant per 16 m² (26 m² with Plantes «Simple»), off the trunks, the ways
    // (3.8 m from a way's middle: the forest tracks keep their corridor) and the water
    const done = [];
    for (const it of C.woods) {
      const P = it.poly, [x0, y0, x1, y1] = bbox(P), con = it.trees.length && it.trees[0].k === 'con';
      let area = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) area += (P[j][0] + P[i][0]) * (P[j][1] - P[i][1]); area = Math.abs(area / 2);
      const cell = new Map(); for (const t of it.trees) { const k = Math.floor(t.x / 2) * 65536 + Math.floor(t.y / 2); (cell.get(k) || cell.set(k, []).get(k)).push(t); }
      const trunk = (x, y) => { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) for (const t of cell.get((Math.floor(x / 2) + i) * 65536 + Math.floor(y / 2) + j) || []) if (Math.hypot(t.x - x, t.y - y) < 1.3) return true; return false; };
      // (23 December 2026) the great forests are several woods run into one another: a plant that falls in an earlier wood
      // is counted and left out, so that the ground they share is planted once; outside the walks, where their crowns
      // close over it, a large wood takes one per 24 m²
      const great = L.walk !== 'dep0' && area > 4000 && !C.inWalk((x0 + x1) / 2, (y0 + y1) / 2, 0), before = L.walk === 'dep0' ? [] : done.filter(w => w.b[0] < x1 && w.b[2] > x0 && w.b[1] < y1 && w.b[3] > y0);
      done.push({ P, b: [x0, y0, x1, y1] });
      const n = Math.round(area / (o.rich ? great ? 24 : 16 : great ? 34 : 26));
      for (let k = 0, tries = 0; k < n && tries < n * 4; tries++) {
        const x = x0 + R() * (x1 - x0), y = y0 + R() * (y1 - y0);
        if (!inPoly(x, y, P) || trunk(x, y) || C.roadD(x, y) < 3.8 || C.wetD(x, y) < 1.6 || sink(x, y) > 0.14) continue;
        k++; if (before.some(w => inPoly(x, y, w.P))) continue;
        if (R() < (con ? 0.12 : 0.22)) { own({ x, y, r: 0.95 + R() * 0.35, k: con ? 'con' : 'broad', w: 1, young: true }); n0.young++; }
        else { own({ x, y, r: 0.7 + R() * 0.45, k: 'broad', w: 1, sp: 'shrub', under: true }); n0.under++; }
      }
    }
    // 1b. the great spruce woods (owner, 23 December 2026: larger forests): the web's 4.2 m between trunks leaves a wood of
    // narrow conifers bare from above, so the large ones outside the walks take as many again between them: spruces of
    // every height, with a beech or a birch here and there. Its own numbers, so that nothing else moves.
    const RS = K.seeded(1951); n0.spruce = 0;
    for (const it of C.woods) {
      const P = it.poly; if (L.walk === 'dep0' || !it.trees.length || it.trees[0].k !== 'con') continue;
      const [x0, y0, x1, y1] = bbox(P); if ((x1 - x0) * (y1 - y0) < 5000 || C.inWalk((x0 + x1) / 2, (y0 + y1) / 2, 0)) continue;
      const cell = new Map(), key = (x, y) => Math.floor(x / 3) * 65536 + Math.floor(y / 3), addT = (x, y) => { const k = key(x, y); (cell.get(k) || cell.set(k, []).get(k)).push([x, y]); };
      for (const t of it.trees) addT(t.x, t.y);
      const near = (x, y, r) => { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) for (const q of cell.get(key(x + i * 3, y + j * 3)) || []) if (Math.hypot(q[0] - x, q[1] - y) < r) return true; return false; };
      for (let gy = y0; gy < y1; gy += 3.6) for (let gx = x0; gx < x1; gx += 3.6) {
        const x = gx + RS() * 3.6, y = gy + RS() * 3.6, u = RS(), v = RS();
        if (!inPoly(x, y, P) || near(x, y, 1.9) || C.roadD(x, y) < 4.8 || C.wetD(x, y) < 2.6 || C.inWalk(x, y) || C.blocked(x, y) || sink(x, y) > 0.14) continue;
        addT(x, y); n0.spruce++;
        if (u < 0.1) own({ x, y, r: 1.0 + v * 0.35, k: 'broad', w: 1, sp: v < 0.5 ? 'birch' : 'beech' }); else own({ x, y, r: 0.95 + v * 0.5, k: 'con', w: 1 });
      }
    }
    // 2. the hedgerow trees: oaks (and now and then an alder or a beech) standing in the hedges, 10 to 30 m apart
    for (const it of items) if (it._k === 'hedge') {
      const line = window.MapKit ? MapKit.smooth(it._a[0]) : it._a[0];
      let s = 4 + R() * 12, acc = 0;
      for (let i = 1; i < line.length; i++) {
        const a = line[i - 1], b = line[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
        while (s <= acc + d) {
          const k = (s - acc) / d, x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k; s += 10 + R() * 20;
          if (R() < 0.35 || C.roadD(x, y) < 6 || C.wetD(x, y) < 4 || C.inWalk(x, y) || C.town(x, y, 0)) continue;
          const u = R(); own({ x, y, r: 1.0 + R() * 0.35, k: 'broad', sp: u < 0.12 ? 'alder' : u < 0.22 ? 'beech' : 'oak', hedge: true }); n0.hedge++;
        }
        acc += d;
      }
    }
    // 3. the banks: weeping willows (most), pollards and alders, alone or in twos, now on one bank, now on the other
    for (const W of C.waters) {
      if (W.w < 2.4) continue;
      const l = W.l; let s = R() * 20, acc = 0;
      for (let i = 1; i < l.length; i++) {
        const a = l[i - 1], b = l[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d;
        while (s <= acc + d) {
          const k = (s - acc) / d, cx = a[0] + (b[0] - a[0]) * k, cy = a[1] + (b[1] - a[1]) * k, side = R() < 0.5 ? -1 : 1; s += 24 + R() * 30;
          if (R() < 0.4) continue;
          for (let j = R() < 0.35 ? 2 : 1; j > 0; j--) {
            const off = W.w / 2 + 4.2 + R() * 3, x = cx + side * nx * off + (R() - 0.5) * 4, y = cy + side * ny * off + (R() - 0.5) * 4;
            if (C.roadD(x, y) < 8 || C.wetD(x, y) < 3.4 || C.blocked(x, y) || C.inWalk(x, y) || C.town(x, y, 4) || C.crossing(x, y)) continue;
            const u = R(); own({ x, y, r: 1.0 + R() * 0.3, k: 'broad', sp: u < 0.6 ? 'weeping' : u < 0.82 ? 'willow' : 'alder', bank: true }); n0.bank++;
          }
        }
        acc += d;
      }
    }
    // 4. the orchards: outside each town, one or two squares of apple trees in rows 6.5 m apart, where the ground is free
    for (const p of C.places) if (p.k === 'town') {
      let made = 0;
      for (let tr = 0; tr < 10 && made < 2; tr++) {
        const a = R() * TAU, d = (p.r || 30) + 28 + R() * 30, cx = p.x + Math.cos(a) * d, cy = p.y + Math.sin(a) * d, h = R() * Math.PI, c = Math.cos(h), s = Math.sin(h);
        const nu = 3 + Math.floor(R() * 3), nv = 3 + Math.floor(R() * 2), pts = [];
        for (let u = 0; u < nu; u++) for (let v = 0; v < nv; v++) { const du = (u - (nu - 1) / 2) * 6.5, dv = (v - (nv - 1) / 2) * 6.5; pts.push([cx + c * du - s * dv + (R() - 0.5) * 0.8, cy + s * du + c * dv + (R() - 0.5) * 0.8]); }
        if (!pts.every(([x, y]) => C.roadD(x, y) > 7 && C.wetD(x, y) > 6 && !C.blocked(x, y) && !C.inWalk(x, y, 8) && !C.town(x, y, 4) && !C.woods.some(w => inPoly(x, y, w.poly)))) continue;
        if (out.some(t => t.orchard && Math.hypot(t.x - cx, t.y - cy) < 40)) continue;
        for (const [x, y] of pts) { own({ x, y, r: 1.15 + R() * 0.2, k: 'broad', sp: 'apple', orchard: true }); n0.apple++; }
        made++;
      }
    }
    // 5. the depot of Longwy (lessons3d.js country(), 17 December 2026): the trees of its parcels and of the place d'armes
    // (apple trees, lime trees), and a mantle at the edge of every wood: shrubs, young trees and birches, so that a wood
    // does not end as a wall of equal round trees
    if (L.walk === 'dep0' && C.D) {
      n0.depot = 0;
      // the woods of mixed kinds and sizes: oaks with beeches, birches, alders and walnuts, some tall, some young
      const hq = (x, y, k) => { const v = Math.sin(x * 12.9898 + y * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };
      for (const it of C.woods) for (const t of it.trees) { if (t.k === 'con' || t._dep) continue; t._dep = 1; const u = hq(t.x, t.y, 1);
        t.sp = u < 0.4 ? null : u < 0.62 ? 'beech' : u < 0.76 ? 'birch' : u < 0.88 ? 'alder' : u < 0.93 ? 'walnut' : 'umbrella'; if (!t.sp) delete t.sp;
        t.r = (t.r || 1.2) * (0.7 + hq(t.x, t.y, 2) * 0.7); }
      // each tree its own green (reviewer, 17 December 2026): a multiplier of the crown's colour, lighter or darker by up
      // to 15 per cent and warmer or cooler (some 8 degrees of hue); read by web3d.js where it sets t.col (t.tint)
      const tint = t => { const v = 0.85 + hq(t.x, t.y, 3) * 0.3, w = (hq(t.x, t.y, 4) - 0.5) * 0.16; t.tint = [v * (1 + w), v * (1 + w * 0.15), v * (1 - w * 1.4)]; };
      for (const it of C.woods) for (const t of it.trees) if (!t.tint) tint(t);
      for (const t of C.D._extraTrees || []) { own({ x: t.x, y: t.y, r: t.r || 1.1, k: 'broad', sp: t.sp, depot: true }); n0.depot++; }
      const RL = window.LESSONS3D ? LESSONS3D.PLACES.map((p, i) => LESSONS3D.rectOf(i, 2)).filter(Boolean) : [];
      const GD = C.D._grid, code = (x, y) => { if (!GD) return 0; const xi = Math.floor(x), yi = Math.floor(y); return xi < 0 || yi < 0 || xi >= GD.w || yi >= GD.h ? 1 : GD.g[yi * GD.w + xi]; };
      const okM = (x, y) => { const c = code(x, y); return (c === 0 || c === 4 || c === 7) && C.roadD(x, y) > 4.5 && C.wetD(x, y) > 2.5 && !C.blocked(x, y) && !RL.some(r => x > r[0] && x < r[2] && y > r[1] && y < r[3]) && !C.town(x, y, 0); };
      if (!window.V3D_GFX || V3D_GFX.get('trees') !== 'simple') for (const it of C.woods) {   // the mantle: not in Baixa
        const P = it.poly; let acc = R() * 3;
        for (let i = 0; i < P.length; i++) {
          const a = P[i], b = P[(i + 1) % P.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / d, ny = -(b[0] - a[0]) / d;
          const sgn = inPoly((a[0] + b[0]) / 2 + nx * 2, (a[1] + b[1]) / 2 + ny * 2, P) ? -1 : 1;   // the outward side
          for (; acc < d; acc += 2.6 + R() * 2.2) {
            const k = acc / d, off = -1.5 + R() * 5, x = a[0] + (b[0] - a[0]) * k + nx * sgn * off, y = a[1] + (b[1] - a[1]) * k + ny * sgn * off;
            if (!okM(x, y)) continue;
            const u = R();
            if (u < 0.5) own({ x, y, r: 0.75 + R() * 0.5, k: 'broad', w: 1, sp: 'shrub', under: true });
            else if (u < 0.72) own({ x, y, r: 0.8 + R() * 0.25, k: 'broad', w: 1, sp: R() < 0.5 ? 'birch' : 'alder', young: true });
            else if (u < 0.84) own({ x, y, r: 1.0 + R() * 0.25, k: 'broad', w: 1, sp: 'birch' });
            else continue;
            n0.depot++;
          }
          acc -= d;
        }
      }
    }
    // the depot: no trunk in a wall or a fence of the patchwork (lessons3d.js country(): D._lines, 1 a hedge, 2 a wall, 3 a fence)
    if (L.walk === 'dep0' && C.D && C.D._lines) { const NL = C.D._lines.near; for (let k = out.length - 1; k >= 0; k--) if (NL(out[k].x, out[k].y, out[k].under ? 1.0 : 1.4, true)) out.splice(k, 1); }
    if (L.walk === 'dep0') for (const t of out) if (!t.tint) { const hq = (x, y, k) => { const v = Math.sin(x * 12.9898 + y * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };
      const v = 0.85 + hq(t.x, t.y, 3) * 0.3, w = (hq(t.x, t.y, 4) - 0.5) * 0.16; t.tint = [v * (1 + w), v * (1 + w * 0.15), v * (1 - w * 1.4)]; }
    STATS.trees = Object.assign({ ms: Math.round(performance.now() - t0), total: out.length }, n0);
    return out;
  }

  // ---------- the meshes ----------
  // A square of the map holds its instances per kind and its strips (vertex-coloured, flat-shaded triangles).
  function squares(root, mats, CH = 768) {
    const S = new Map(), M4 = new T3.Matrix4(), Q = new T3.Quaternion(), E = new T3.Euler(), V = new T3.Vector3(), Sc = new T3.Vector3(), Cl = new T3.Color();
    const sq = (x, y) => { const k = Math.floor(x / CH) * 65536 + Math.floor(y / CH); let q = S.get(k); if (!q) S.set(k, q = { inst: new Map(), P: [], C: [] }); return q; };
    return {
      put(kind, x, y, z, ry, sx, sy, sz, c, rx = 0, rz = 0) {
        const q = sq(x, y); let L = q.inst.get(kind); if (!L) q.inst.set(kind, L = []);
        L.push(M4.compose(V.set(x, z, y), Q.setFromEuler(E.set(rx, ry, rz)), Sc.set(sx, sy, sz)).clone(), c ? Cl.set(c).clone() : null);
      },
      tri(x, y, a, b, c, col) { const q = sq(x, y); q.P.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) q.C.push(col.r, col.g, col.b); },
      build(G) {
        const geos = Object.assign({}, G); for (const k of Object.keys(G)) geos[k + 'W'] = G[k];   // the same shapes in a river channel
        let n = 0, tri = 0;
        for (const q of S.values()) {
          const g = new T3.Group(); g.name = 'forest3d';
          for (const [kind, L] of q.inst) {
            const geo = geos[kind]; if (!geo) continue;
            const m = new T3.InstancedMesh(geo, mats[kind] || (kind.startsWith('w_') && mats.dbl) || mats.base, L.length / 2);
            for (let i = 0; i < L.length; i += 2) { m.setMatrixAt(i / 2, L[i]); if (L[i + 1]) m.setColorAt(i / 2, L[i + 1]); }
            m.name = 'forest3d-' + kind; m.castShadow = kind === 'log' || kind.startsWith('split'); m.receiveShadow = true; m.computeBoundingSphere(); m.computeBoundingBox(); g.add(m); n++;
            if (kind.endsWith('W') && window.V3D_WATER) m.renderOrder = V3D_WATER.ORDER;   // in a sunk river channel (water3d.js): drawn before its depth mask
            tri += geo.attributes.position.count / 3 * L.length / 2;
          }
          if (q.P.length) {
            const geo = new T3.BufferGeometry(); geo.setAttribute('position', new T3.Float32BufferAttribute(q.P, 3)); geo.setAttribute('color', new T3.Float32BufferAttribute(q.C, 3)); geo.computeVertexNormals();
            const m = new T3.Mesh(geo, mats.strip); m.receiveShadow = true; m.castShadow = true; g.add(m); n++; tri += q.P.length / 9;
          }
          if (g.children.length) root.add(g);
        }
        return { meshes: n, triangles: Math.round(tri) };
      }
    };
  }
  // the smoothed line of a data way, as the men walk it (DRILL.roadPath) and resampled every `step` metres
  function resample(pts, step) {
    const out = [pts[0]]; let acc = 0;
    for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]); let s = step - acc;
      while (s <= d) { out.push([a[0] + (b[0] - a[0]) * s / d, a[1] + (b[1] - a[1]) * s / d]); s += step; } acc = (acc + d) % step; }
    return out;
  }
  const chaikin = (P, n = 3) => { let Q = P; for (let k = 0; k < n; k++) { const N = [Q[0]]; for (let i = 0; i < Q.length - 1; i++) { const [a, b] = [Q[i], Q[i + 1]]; N.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } N.push(Q[Q.length - 1]); Q = N; } return Q; };
  const segX = (a, b, c, d) => { const r = [b[0] - a[0], b[1] - a[1]], q = [d[0] - c[0], d[1] - c[1]], den = r[0] * q[1] - r[1] * q[0]; if (Math.abs(den) < 1e-9) return null;
    const t = ((c[0] - a[0]) * q[1] - (c[1] - a[1]) * q[0]) / den, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den; return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [a[0] + r[0] * t, a[1] + r[1] * t, Math.atan2(r[1], r[0])] : null; };

  // the log footbridges of a level's open world: [x, y, the way's heading, the brook's width] where a way (as the men
  // walk it) crosses a water marked footbridge (smoothed as genOpen smooths it); country.js sinks the water and clears
  // the bank stones and reeds under them
  function footbridges(L) {
    const D = L && L.world && window.WALK_OPEN && WALK_OPEN[L.walk || 'mon1']; if (!D) return [];
    if (D._footbridges) return D._footbridges;
    const out = [];
    for (const W of (D.waters || []).filter(w => w.footbridge)) { const B = chaikin(W.pts);
      for (const r of D.roads || []) { const Q = window.DRILL ? DRILL.roadPath(r.pts).pts : r.pts;
        for (let i = 1; i < Q.length; i++) for (let j = 1; j < B.length; j++) { const X = segX(Q[i - 1], Q[i], B[j - 1], B[j]); if (X) out.push([X[0], X[1], X[2], W.width]); } } }
    return (D._footbridges = out);
  }

  function dress(L, items, root, o) {
    if (!L || !L.world || !K.flora || !K.flora.bankPlants) return;
    const t0 = performance.now(), hgt = K.hgt, seat = (x, y) => K.hgt(x, y) - 0.05 - sink(x, y), rich = o.trees !== 'simple', full = rich && o.flora === 'rich';
    const C = context(L, items), D = C.D || {}, R = K.seeded(1931), PL = K.flora.bankPlants();
    const base = new T3.MeshLambertMaterial({ vertexColors: true, flatShading: true }), strip = new T3.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: T3.DoubleSide });
    const SQ = squares(root, { base, strip }), cnt = { tracks: 0, footbridges: 0, hedgeBanks: 0, reeds: 0 };
    const col = (h) => new T3.Color(h), _c = new T3.Color();
    const forest = (D.roads || []).filter(r => r.forest).map(r => window.DRILL ? DRILL.roadPath(r.pts).pts : r.pts);
    const inWood = (x, y) => C.woods.some(w => inPoly(x, y, w.poly));
    // ---- the log footbridges: where any way crosses a forest brook ----
    const WA = window.V3D_WATER, inCh = (x, y) => !!(WA && WA.inChannel(x, y));
    for (const [x, y, h, w] of footbridges(L)) {
      const len = w + 3.4, c = Math.cos(h), s = Math.sin(h), g = (u, v) => [x + c * u - s * v, y + s * u + c * v];
      for (const v of [-0.44, 0, 0.44]) {                                       // three split logs along the way
        const [px, py] = g(0, v + (R() - 0.5) * 0.04), z = Math.min(hgt(...g(-len / 2, v)), hgt(...g(len / 2, v)), hgt(px, py)) + 0.04;
        SQ.put(WA ? 'splitW' : 'split', px, py, z, -h + (R() - 0.5) * 0.03, len, 1, 1.05, _c.setRGB(0.92 + R() * 0.12, 0.92 + R() * 0.1, 0.9 + R() * 0.1));
      }
      for (const u of [-len / 2 + 0.35, len / 2 - 0.35]) {                     // a cross log under each end, and its stakes
        const [px, py] = g(u, 0); SQ.put(WA ? 'splitW' : 'split', px, py, hgt(px, py) - 0.13, -h + Math.PI / 2, 1.9, 0.9, 0.9, _c.setRGB(0.85, 0.85, 0.82));
        for (const v of [-0.95, 0.95]) { const [sx, sy] = g(u, v); SQ.put(WA ? 'stakeW' : 'stake', sx, sy, hgt(sx, sy), R() * TAU, 1, 0.8 + R() * 0.35, 1, null, (R() - 0.5) * 0.15, (R() - 0.5) * 0.15); }
      }
      cnt.footbridges++;
    }
    // ---- the forest tracks: the sunken way ----
    // Each side, a bank from 1.55 m off the way's middle up to its crest (0.5 to 1.0 m at 2.6 m) and down behind it
    // (to 4.2 m): earth on its face, moss and leaf litter on its top; only where the way runs in a wood (fading in and
    // out over 12 m) and never over a crossing. The men walk within about a metre of the middle.
    const PROF = [[1.45, 0], [1.9, 0.32], [2.35, 0.78], [2.75, 1], [3.4, 0.7], [4.25, 0]];
    // (23 December 2026) the bank's own height at a distance off the middle, less what its facets may lack: the ferns and
    // the moss stood at eight tenths of the crest wherever they grew, up to half a metre over the foot of the bank
    const profAt = off => { for (let j = 1; j < PROF.length; j++) if (off <= PROF[j][0]) { const a = PROF[j - 1], b = PROF[j]; return a[1] + (b[1] - a[1]) * Math.max(0, (off - a[0]) / (b[0] - a[0])); } return 0; };
    const bankAt = (off, h) => Math.max(0, Math.min(profAt(off - 0.25), profAt(off), profAt(off + 0.25)) * h - 0.06);
    const EARTH = [col('#54432f'), col('#5c4a35'), col('#4f4a32'), col('#53683a'), col('#4b6034')];
    if (rich) for (const line of forest) {
      const P = resample(line, 1.6), n = P.length; if (n < 4) continue;
      const wk = P.map(([x, y]) => (inWood(x, y) ? 1 : 0)), fade = wk.map((_, i) => { let s = 0, c = 0; for (let j = Math.max(0, i - 7); j <= Math.min(n - 1, i + 7); j++) { s += wk[j]; c++; } return s / c; });
      const nr = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; });
      for (const side of [-1, 1]) {
        const hk = P.map(([x, y], i) => fade[i] * (0.55 + 0.25 * (Math.sin(i * 0.37 + side * 1.7) + 1) * 0.5 + 0.2 * Math.sin(i * 0.11 + side)) * (C.crossing(x, y) || C.wetD(x, y) < 2 ? 0 : 1));
        const vx = (i, j) => { const [x, y] = P[i], [nx, ny] = nr[i], off = PROF[j][0] * side + Math.sin(i * 0.23 + j) * 0.12, px = x + nx * off, py = y + ny * off; return [px, hgt(px, py) + PROF[j][1] * hk[i] + (j ? 0.03 : 0.0), py]; };
        for (let i = 1; i < n; i++) {
          if (hk[i] < 0.05 && hk[i - 1] < 0.05) continue;
          for (let j = 1; j < PROF.length; j++) {
            const a = vx(i - 1, j - 1), b = vx(i - 1, j), c = vx(i, j), d = vx(i, j - 1), top = j >= 3;
            const c0 = (top ? EARTH[3 + ((i + j) % 2)] : EARTH[(i * 3 + j) % 3]).clone().multiplyScalar(0.92 + ((i * 7 + j * 3) % 5) * 0.035);
            const up = (p, q, r) => ((q[0] - p[0]) * (r[2] - p[2]) - (q[2] - p[2]) * (r[0] - p[0])) < 0;   // counter-clockwise seen from above
            const T1 = up(a, b, c) ? [a, b, c] : [a, c, b], T2 = up(a, c, d) ? [a, c, d] : [a, d, c];
            SQ.tri(P[i][0], P[i][1], ...T1, c0); SQ.tri(P[i][0], P[i][1], ...T2, c0.clone().multiplyScalar(0.96));
          }
        }
        // roots out of the banks and across the way; big ferns and mossy stones on the banks; fallen logs behind them
        for (let i = 2; i < n - 2; i++) {
          if (hk[i] < 0.3) continue;
          const [x, y] = P[i], [nx, ny] = nr[i], ang = Math.atan2(-ny * side, -nx * side);   // +x of a root points into the way
          if (full && R() < 0.2) { const off = 2.2 + R() * 0.3, px = x + nx * off * side, py = y + ny * off * side; SQ.put('root', px, py, hgt(px, py) + 0.03, -(ang + (R() - 0.5) * 0.7), 0.8 + R() * 0.35, 0.9 + R() * 0.3, 0.8 + R() * 0.4, _c.setRGB(1, 1, 1)); }
          if (full && R() < 0.55) { const off = 2.3 + R() * 1.6, px = x + nx * off * side, py = y + ny * off * side, s = 1.3 + R() * 0.9; SQ.put('fern', px, py, seat(px, py) + bankAt(off, hk[i]), R() * TAU, s, s * (0.8 + R() * 0.4), s, _c.setRGB(0.8 + R() * 0.25, 0.85 + R() * 0.2, 0.7 + R() * 0.2)); }
          if (full && R() < 0.06) { const off = 2.9 + R() * 0.8, px = x + nx * off * side, py = y + ny * off * side, s = 0.7 + R() * 0.6; SQ.put('moss', px, py, seat(px, py) + bankAt(off, hk[i]), R() * TAU, s * 1.3, s, s, _c.setRGB(0.95, 0.95, 0.95)); }
          if (R() < 0.035) { const off = 4.6 + R() * 1.2, px = x + nx * off * side, py = y + ny * off * side, s = 0.9 + R() * 0.5; SQ.put('log', px, py, seat(px, py), -ang + Math.PI / 2 + (R() - 0.5) * 1.1, s, s, s, _c.setRGB(0.95, 0.92, 0.9)); }
        }
      }
      cnt.tracks++;
    }
    // ---- the hedge banks: a low bank of earth and grass under every hedge (0.25 to 0.45 m, 1.4 m each side) ----
    if (rich) for (const it of items) if (it._k === 'hedge') {
      const line = window.MapKit ? MapKit.smooth(it._a[0]) : it._a[0], P = resample(line, 2), n = P.length; if (n < 2) continue;
      const nr = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; });
      const HP = [[-1.45, 0], [-0.8, 0.7], [0, 1], [0.8, 0.7], [1.45, 0]], G = [col('#5d7a3c'), col('#687f40'), col('#5f6c3c')];
      const vx = (i, j) => { const [x, y] = P[i], h = 0.25 + 0.1 * (Math.sin(x * 0.21 + y * 0.17) + 1) * (i === 0 || i === n - 1 ? 0.3 : 1), px = x + nr[i][0] * HP[j][0], py = y + nr[i][1] * HP[j][0]; return [px, hgt(px, py) + HP[j][1] * h - 0.02, py]; };
      for (let i = 1; i < n; i++) for (let j = 1; j < HP.length; j++) {
        const a = vx(i - 1, j - 1), b = vx(i - 1, j), c = vx(i, j), d = vx(i, j - 1), c0 = G[(j === 2 || j === 3) ? ((i % 3) ? 0 : 1) : (i % 4 ? 1 : 2)].clone().multiplyScalar(0.94 + (i % 3) * 0.04);
        const up = (p, q, r) => ((q[0] - p[0]) * (r[2] - p[2]) - (q[2] - p[2]) * (r[0] - p[0])) < 0;
        SQ.tri(P[i][0], P[i][1], ...(up(a, b, c) ? [a, b, c] : [a, c, b]), c0); SQ.tri(P[i][0], P[i][1], ...(up(a, c, d) ? [a, c, d] : [a, d, c]), c0);
      }
      cnt.hedgeBanks++;
    }
    // ---- the banks of the waters: reed beds in runs, sedge, irises and shingle at the edge ----
    if (rich) for (const W of C.waters) {
      const l = resample(W.l, 1.1), n = l.length, ph = R() * 100;
      for (let i = 1; i < n - 1; i++) {
        const [x, y] = l[i], a = l[i - 1], b = l[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
        // the bend's inside (shingle there) from the turn of the line
        const c2 = i > 2 && i < n - 3 ? (l[i + 2][0] - l[i][0]) * (l[i][1] - l[i - 2][1]) - (l[i + 2][1] - l[i][1]) * (l[i][0] - l[i - 2][0]) : 0;
        for (const side of [-1, 1]) {
          const run = Math.sin(i * 0.09 + ph + side * 2.1) + 0.6 * Math.sin(i * 0.031 + side + ph * 0.3);   // reeds grow in runs along a bank
          const e = W.w / 2, edge = (o) => [x + nx * side * (e + o), y + ny * side * (e + o)];
          const [ex, ey] = edge(0.3); if (C.crossing(ex, ey) || C.roadD(ex, ey) < 3.5 || C.town(ex, ey, -6)) continue;
          if (run > (W.w < 2.4 ? 0.8 : 0.35) && R() < (full ? 0.95 : 0.6)) for (let k = 1; k > 0; k--) {   // a brook: shorter runs, single clumps
            const [px, py] = edge(-0.5 + R() * 1.9), s = 0.95 + R() * 0.5; if (C.roadD(px, py) < 3) continue;
            const wet = inCh(px, py); SQ.put(wet ? 'reedW' : 'reed', px, py, wet ? WA.level(px, py) - 0.05 : hgt(px, py) - 0.05, R() * TAU, s, s * (0.85 + R() * 0.35), s, _c.setRGB(0.9 + R() * 0.2, 0.9 + R() * 0.15, 0.85 + R() * 0.15)); cnt.reeds++;
          }
          if (!full) continue;
          if (R() < 0.16) { const [px, py] = edge(0.9 + R() * 1.6), s = 0.9 + R() * 0.5; if (!inCh(px, py)) SQ.put('sedge', px, py, hgt(px, py) - 0.02, R() * TAU, s, s, s, _c.setRGB(0.42 + R() * 0.08, 0.55 + R() * 0.08, 0.27 + R() * 0.06)); }
          if (run < 0.2 && R() < 0.05) { const [px, py] = edge(0.2 + R() * 0.8), s = 0.9 + R() * 0.4, wet = inCh(px, py); SQ.put(wet ? 'irisW' : 'iris', px, py, wet ? WA.level(px, py) - 0.03 : hgt(px, py) - 0.03, R() * TAU, s, s, s, null); }
          if (W.w >= 2.4 && side * c2 > 0.6 && R() < 0.35) { const [px, py] = edge(-0.25 + R() * 0.5), s = 1.3 + R() * 1.4, wet = inCh(px, py); SQ.put(wet ? 'gravelW' : 'gravel', px, py, wet ? WA.level(px, py) + 0.02 : hgt(px, py) + 0.03, Math.atan2(ny, nx) + (R() - 0.5) * 0.6, s * 1.6, 1, s, _c.setRGB(0.95 + R() * 0.1, 0.95 + R() * 0.08, 0.92 + R() * 0.08)); }
        }
      }
    }
    if (rich && L.walk === 'dep0') try { depotPlants(L, items, root, C, full); } catch (e) { console.warn('forest3d: depot plants', e); }
    const st = SQ.build({ split: PL.split, stake: PL.stake, root: PL.root, fern: PL.fern, moss: PL.moss, log: PL.log, reed: PL.reed, sedge: PL.sedge, iris: PL.iris, gravel: PL.gravel });
    STATS.dress = Object.assign({ ms: Math.round(performance.now() - t0) }, cnt, st);
  }

  // ---------- the depot's small plants (lessons3d.js country(), owner 17 December 2026: «falten plantetes») ----------
  // Placed once with the world. Along every hedge, wall and fence a band of tall grass and sedge with brambles, nettles,
  // thistles and cow parsley; at the edge of every wood bracken, brambles and tall grass (the wood's skirt); at the
  // margins of the crops poppies and cornflowers; over the meadows wild flowers in drifts of one kind (some 20 m across,
  // with bare gaps between), clumps of tall grass where the grass is patchy, and lines of molehills in the pastures. The
  // drill grounds of the lessons take only their drifts of flowers (ankle high): nothing there stands in the men's way.
  // Never on a road, the water, a crop, a house or the fortress' works. Mitjana: the edges, sparser; Alta (Plantes
  // «Rica»): denser, and the meadows. Cost (reviewer, 17 December 2026): the plants are flora.js's light shapes (16 to 40
  // triangles), one instanced mesh per kind in cells of 128 m, and a cell is drawn only within 160 m of the
  // camera (120 m in Mitjana): its own distance on the frame's stream (V3D_PERF), under the world's own culling.
  function depotPlants(L, items, root, C, full) {
    const MP = K.flora.meadowPlants && K.flora.meadowPlants(); if (!MP) return;
    const t0 = performance.now(), R = K.seeded(1949), hgt = K.hgt, D = C.D, GD = D._grid, CELL = 128, NEAR = full ? 160 : 120;
    const code = (x, y) => { if (!GD) return 0; const xi = Math.floor(x), yi = Math.floor(y); return xi < 0 || yi < 0 || xi >= GD.w || yi >= GD.h ? 1 : GD.g[yi * GD.w + xi]; };
    const RL = window.LESSONS3D ? LESSONS3D.PLACES.map((p, i) => LESSONS3D.rectOf(i, 1)).filter(Boolean) : [];
    const inLes = (x, y) => RL.some(r => x > r[0] && x < r[2] && y > r[1] && y < r[3]);
    const works = window.V3D_FORT ? (x, y) => V3D_FORT.covers(x, y, L) : () => false;
    const ok = (x, y, road = 2.4) => { const c = code(x, y); return (c === 0 || c === 4 || c === 5 || c === 7) && C.roadD(x, y) > road && C.wetD(x, y) > 1.6 && !C.blocked(x, y) && !C.crossing(x, y) && !inLes(x, y) && !C.town(x, y, -4) && !works(x, y); };
    const crops = items.filter(it => it._k === 'field' && (it._a[1] || {}).kind === 'arable' && it._a[0].length < 9).map(it => it._a[0]);
    const pastures = items.filter(it => it._k === 'field' && (it._a[1] || {}).kind === 'meadow' && it._a[0].length < 9).map(it => it._a[0]);
    const inCrop = (x, y) => crops.some(P => inPoly(x, y, P));
    const cells = new Map(), cnt = {}, _c = new T3.Color(), M4 = new T3.Matrix4(), Q = new T3.Quaternion(), E = new T3.Euler(), V = new T3.Vector3(), S = new T3.Vector3();
    const put = (k, x, y, s, sy, c) => {
      const key = Math.floor(x / CELL) + ',' + Math.floor(y / CELL); let q = cells.get(key);
      if (!q) cells.set(key, q = { x: (Math.floor(x / CELL) + 0.5) * CELL, z: (Math.floor(y / CELL) + 0.5) * CELL, by: {} });
      (q.by[k] || (q.by[k] = [])).push(M4.compose(V.set(x, hgt(x, y) - 0.03, y), Q.setFromEuler(E.set(0, R() * TAU, 0)), S.set(s, s * sy, s)).clone(), c.clone());
      cnt[k] = (cnt[k] || 0) + 1;
    };
    // the tints (the shapes are white or grey where they take them)
    const T = {
      tall: () => _c.setRGB(0.56 + R() * 0.12, 0.66 + R() * 0.1, 0.32 + R() * 0.08), dry: () => _c.setRGB(0.8 + R() * 0.08, 0.74 + R() * 0.06, 0.45 + R() * 0.06),
      sedge: () => _c.setRGB(0.42 + R() * 0.06, 0.55 + R() * 0.06, 0.34 + R() * 0.05), bramble: () => _c.setRGB(0.3 + R() * 0.05, 0.42 + R() * 0.06, 0.24 + R() * 0.04),
      nettle: () => _c.setRGB(0.4 + R() * 0.05, 0.54 + R() * 0.05, 0.28 + R() * 0.04), bracken: () => R() < 0.12 ? _c.setRGB(0.6, 0.42, 0.24, T3.SRGBColorSpace) : _c.setRGB(0.4 + R() * 0.07, 0.56 + R() * 0.07, 0.25 + R() * 0.05, T3.SRGBColorSpace)   // (third round: an sRGB tint; read as linear, the fronds were pale as paper)
    };
    const FL = { poppy: [1, 0.24, 0.16], cornfl: [0.38, 0.52, 1], daisy: [1, 1, 0.94], butter: [1, 0.86, 0.22], clover: [0.92, 0.58, 0.78], thistle: [0.72, 0.42, 0.78], parsley: [0.96, 0.95, 0.88], fox: [0.88, 0.42, 0.7] };
    const flower = (k, x, y, s = 1, sy = 1) => { const f = FL[k], v = 0.9 + R() * 0.15; put('flower', x, y, s * (0.8 + R() * 0.4), sy * (0.85 + R() * 0.3), _c.setRGB(f[0] * v, f[1] * v, f[2] * v)); };
    const walk = (P, step, closed, f) => { let acc = R() * step; const n = closed ? P.length : P.length - 1;
      for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % P.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d;
        for (; acc < d; acc += step * (0.7 + R() * 0.6)) f(a[0] + (b[0] - a[0]) * acc / d, a[1] + (b[1] - a[1]) * acc / d, nx, ny); acc -= d; } };
    const k1 = full ? 1 : 1.7;
    // 1. the feet of the hedges, walls and fences: a band of tall grass and sedge, with brambles, nettles and thistles
    for (const it of items) if (it._k === 'hedge' || it._k === 'wall' || it._k === 'fence') {
      const P = it._k === 'hedge' && window.MapKit ? MapKit.smooth(it._a[0]) : it._a[0], hedge = it._k === 'hedge';
      walk(P, 1.15 * k1, false, (x, y, nx, ny) => {
        const sd = R() < 0.5 ? -1 : 1, off = (hedge ? 1.15 : it._k === 'wall' ? 0.6 : 0.3) + R() * 0.55, px = x + nx * sd * off, py = y + ny * sd * off;
        if (!ok(px, py) || inCrop(px, py) && R() < 0.5) return; const u = R();
        if (u < 0.5) put('tuft', px, py, 0.8 + R() * 0.45, 1, (R() < 0.3 ? T.sedge : R() < 0.2 ? T.dry : T.tall)());
        else if (u < (hedge ? 0.68 : 0.58)) put('mound', px, py, 0.75 + R() * 0.6, 0.8 + R() * 0.5, (R() < 0.6 ? T.bramble : T.nettle)());
        else if (u < 0.68) flower('thistle', px, py, 1, 1.8);
        else if (u < 0.75) flower('parsley', px, py, 1.1, 1.7);
        else if (u < 0.8 && hedge) put('frond', px, py, 0.9 + R() * 0.4, 1, T.bracken());
      });
    }
    // 2. the edges of the woods: their skirt of bracken, brambles and tall grass (a little into the wood and out of it)
    for (const w of C.woods) walk(w.poly, 1.0 * k1, true, (x, y, nx, ny) => {
      const sd = inPoly(x + nx * 2, y + ny * 2, w.poly) ? -1 : 1, off = -2.5 + R() * 5.5, px = x + nx * sd * off, py = y + ny * sd * off;
      if (!ok(px, py, 3)) return; const u = R();
      if (u < 0.38) put('frond', px, py, 1.0 + R() * 0.6, 0.9 + R() * 0.4, T.bracken());
      else if (u < 0.6) put('mound', px, py, 0.9 + R() * 0.7, 0.8 + R() * 0.5, T.bramble());
      else if (u < 0.88) put('tuft', px, py, 0.85 + R() * 0.4, 1, T.tall());
      else if (u < 0.93) flower('fox', px, py, 1, 2.2);
    });
    // 3. the margins of the crops: poppies or cornflowers, one kind along a side, and tall grass
    for (const P of crops) walk(P, 1.1 * k1, true, (x, y, nx, ny) => {
      if (R() > 0.75) return; const sd = inPoly(x + nx, y + ny, P) ? -1 : 1, off = 0.3 + R() * 0.7, px = x + nx * sd * off, py = y + ny * sd * off;
      if (!ok(px, py)) return; const kind = Math.floor(x / 9 + y / 7) % 3 ? 'poppy' : 'cornfl';
      if (R() < 0.6) flower(kind, px, py); else put('tuft', px, py, 0.7 + R() * 0.3, 1, T.tall());
    });
    // 4. the meadows: wild flowers in drifts of one kind, the drifts some 20 m across with bare gaps between (V3D_FIELDS.patch
    // at a third of its scale); clumps of tall grass where the grass is patchy; lines of molehills in the pastures
    const PT = window.V3D_FIELDS && V3D_FIELDS.patch;
    if (PT) {
      const KINDS = ['daisy', 'butter', 'clover', 'daisy', 'butter', 'poppy', 'cornfl'], n = Math.round(D.w * D.h / (full ? 40 : 80));
      for (let i = 0; i < n; i++) {
        const x = 6 + R() * (D.w - 12), y = 6 + R() * (D.h - 12), dr = PT(x * 0.3, y * 0.3, 5);
        if (dr < 0.5 || R() > (dr - 0.5) * 2.2) continue;
        const les = inLes(x, y);
        if (les ? code(x, y) !== 0 || C.roadD(x, y) < 2 || C.town(x, y, 0) : (code(x, y) !== 0 || !ok(x, y, 3) || inCrop(x, y))) continue;
        const kind = KINDS[Math.floor(PT(x * 0.11, y * 0.11, 9) * 6.99)];
        for (let j = 2 + Math.floor(R() * 4); j > 0; j--) { const px = x + (R() - 0.5) * 2.2, py = y + (R() - 0.5) * 2.2; if (code(px, py) === 0) flower(kind, px, py, les ? 0.85 : 1, les ? 0.7 : 1); }
      }
      if (full) for (let i = 0, m = Math.round(D.w * D.h / 160); i < m; i++) {
        const x = 6 + R() * (D.w - 12), y = 6 + R() * (D.h - 12), pk = PT(x, y, 7);
        if (R() > pk * 0.9 || code(x, y) !== 0 || !ok(x, y, 3) || inCrop(x, y)) continue;
        for (let j = 1 + Math.round(R() * 3 * pk); j > 0; j--) { const px = x + (R() - 0.5) * 2.4, py = y + (R() - 0.5) * 2.4; if (ok(px, py, 3) && !inCrop(px, py)) put('tuft', px, py, 0.7 + R() * 0.5, 0.9, (R() < 0.25 ? T.dry : T.tall)()); }
      }
      // (third round: «the meadows read flat at eye level») ankle-high grass in groups of three to eight, thicker where the
      // grass is patchy, everywhere on the grass, the lessons' grounds too (ankle-high: nothing there stands in the way)
      for (let i = 0, m = Math.round(D.w * D.h / (full ? 90 : 200)); i < m; i++) {
        const x = 6 + R() * (D.w - 12), y = 6 + R() * (D.h - 12), pk = PT(x * 0.7, y * 0.7, 11);
        if (R() > 0.25 + pk * 0.75 || code(x, y) !== 0 || inCrop(x, y) || C.roadD(x, y) < 2.5 || C.town(x, y, 0) || works(x, y) || C.wetD(x, y) < 1.6) continue;
        for (let j = 3 + Math.floor(R() * 6); j > 0; j--) { const px = x + (R() - 0.5) * 3, py = y + (R() - 0.5) * 3; if (code(px, py) === 0) put('tuft', px, py, 0.55 + R() * 0.3, 0.42 + R() * 0.15, (R() < 0.2 ? T.dry : R() < 0.5 ? T.sedge : T.tall)()); }
      }
      for (const P of pastures) if (R() < 0.6) {                               // molehills: a wandering line of four to nine
        let x = P.reduce((s, p) => s + p[0], 0) / P.length + (R() - 0.5) * 6, y = P.reduce((s, p) => s + p[1], 0) / P.length + (R() - 0.5) * 6, h = R() * TAU;
        for (let j = 4 + Math.floor(R() * 6); j > 0; j--) { h += (R() - 0.5) * 1.2; x += Math.cos(h) * (1.4 + R()); y += Math.sin(h) * (1.4 + R()); if (inPoly(x, y, P) && ok(x, y)) put('mole', x, y, 0.8 + R() * 0.5, 0.8 + R() * 0.5, _c.setRGB(0.9 + R() * 0.15, 0.9 + R() * 0.1, 0.9 + R() * 0.1)); }
      }
    }
    // the meshes: a cell of 128 m holds one instanced mesh per kind (its capacity rounded: V3D_PERF.capacity)
    const mat = new T3.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: T3.DoubleSide });
    const top = new T3.Group(), inner = new T3.Group(); top.name = 'forest3d-plants'; top.add(inner); root.add(top);
    const cap = n => window.V3D_PERF ? V3D_PERF.capacity(n) : n;
    let meshes = 0, tris = 0;
    for (const q of cells.values()) {
      const g = new T3.Group(); g.userData.at = [q.x, q.z];
      for (const k in q.by) {
        const L2 = q.by[k], n = L2.length / 2, m = new T3.InstancedMesh(MP[k], mat, cap(n));
        for (let i = 0; i < n; i++) { m.setMatrixAt(i, L2[i * 2]); m.setColorAt(i, L2[i * 2 + 1]); }
        m.count = n; m.name = 'forest3d-plants-' + k; m.receiveShadow = true; m.computeBoundingSphere(); g.add(m); meshes++; tris += n * MP[k].attributes.position.count / 3;
      }
      inner.add(g);
    }
    // each cell drawn only near the camera (small plants are seen by their distance from the eye; the world's root is
    // shifted for a lesson, so the cell's centre is taken in the scene); a rebuilt world registers its own, and the
    // stream ends when its world is gone
    if (window.V3D_PERF) V3D_PERF.stream.add('depot-plants', (x, z) => {
      const W = top.parent; if (!W || !W.parent) { V3D_PERF.stream.remove('depot-plants'); return; }
      const cam = window.V3D_VIEW && V3D_VIEW.cam3, lim = NEAR + CELL * 0.71;
      const cx = cam ? cam.position.x - W.position.x : x, cz = cam ? cam.position.z - W.position.z : z;
      for (const g of inner.children) g.visible = Math.hypot(g.userData.at[0] - cx, g.userData.at[1] - cz) < lim;
    }, 0);
    STATS.depot = Object.assign({ ms: Math.round(performance.now() - t0), meshes, triangles: Math.round(tris), cells: cells.size }, cnt);
  }

  const STATS = {};
  window.V3D_FOREST = { trees, dress, footbridges, sink, stats: STATS };
})();

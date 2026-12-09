// 9e Simulator · web3d prototype: the regions of the country (biomes), view only.
//
// Phase 2 of docs/OPEN_WORLD_IMMERSION.md (3 December 2026): in the open world (campaign/c1-world.js, level.biomes)
// each region has its own ground colour, its own trees, plants and beasts, blended softly at the borders:
//   marsh     the Flemish polders and the marsh of Dunkerque and Hondschoote: pollarded willows and alders, reeds and
//             bulrushes, dark still pools, olive and ochre grass, morning mist, herons and ducks;
//   flanders  the farmland of Flanders and the Lys (the ground of before);
//   bocage    Hainaut and the Avesnois: deep green meadows, hedges and oaks;
//   brabant   the open fields of Brabant: a warmer, yellower green, poppies and cornflowers, lone walnut trees, crows;
//   valley    the valleys of the Sambre and the Meuse: a fresh green, alders by the water;
//   ardennes  the forest: tall beeches and oaks, spruce on the heights, ferns, moss and rocks, a dark floor, deer.
// The weights are computed once per level on a grid of 8 m (the centres of each region, a gentle warp so that the
// borders wander, the valleys as bands along the rivers, the marsh polygons), and read by web3d.js (the ground, the
// trees, the plants, the mist and the beasts) and country.js. Nothing here touches the web game.
//
// window.V3D_BIOME(x, y) gives the name of the region at a point of the map (web metres): one of the names above. On
// a level that is not the open world it gives 'marsh' inside a marsh field, otherwise the walk's region
// ('flanders', 'bocage', 'brabant', 'valley' or 'ardennes') or 'country' (the levels of the web game).
(() => {
  const NAMES = ['flanders', 'marsh', 'bocage', 'brabant', 'valley', 'ardennes'], N = NAMES.length, IDX = {};
  NAMES.forEach((n, i) => { IDX[n] = i; });
  // the ground's base colour per region (the clean grass of paintGround, '#86b052' for flanders); all keep green
  // above red and well above blue, so that the ground still reads as grass (the tufts test it: web3d.js, buildClutter)
  const GROUND = [[134, 176, 82], [132, 146, 70], [104, 160, 70], [160, 178, 82], [118, 176, 92], [84, 128, 64]];
  // the trees' tint per region (multiplies the kit's colours) and the tufts' tint
  const TREE = [[1, 1, 1], [0.96, 0.98, 0.94], [0.95, 0.98, 0.93], [1.03, 1.02, 0.96], [0.98, 1.01, 0.98], [0.84, 0.88, 0.86]];
  const TUFT = [[1, 1, 1], [1.08, 0.97, 0.72], [0.92, 1, 0.9], [1.07, 1.03, 0.82], [0.97, 1.02, 0.95], [0.84, 0.9, 0.86]];
  const REGION = { 'Flandes marítim': 'flanders', 'La vall del Lys': 'flanders', 'Avesnois': 'bocage', 'Ardenes': 'ardennes', 'Entre-Sambre-et-Meuse': 'valley', 'Brabant': 'brabant' };
  const STEP = 8;
  let cur = null;

  const inside = (pts, x, y) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const segD = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a[0] - dx * k, y - a[1] - dy * k); };
  const lineD = (x, y, pts, closed) => { let d = 1e9; for (let i = 1; i < pts.length; i++) d = Math.min(d, segD(x, y, pts[i - 1], pts[i])); if (closed && pts.length > 2) d = Math.min(d, segD(x, y, pts[pts.length - 1], pts[0])); return d; };

  // the weights of the regions at a point (sum 1)
  function weigh(B, marsh, x, y, out) {
    const wx = x + 70 * Math.sin(y * 0.0093 + 0.7) + 32 * Math.sin((x + y) * 0.021), wy = y + 70 * Math.sin(x * 0.0087 + 2.1) + 32 * Math.sin((x - y) * 0.019);
    out.fill(0); out[0] = 0.02;
    for (let i = 0; i < N; i++) for (const [cx, cy, r] of B.anchors[NAMES[i]] || []) { const d2 = (wx - cx) * (wx - cx) + (wy - cy) * (wy - cy); if (d2 < 9 * r * r) out[i] += Math.exp(-d2 / (r * r)); }
    for (const V of B.valleys || []) { const d = lineD(wx * 0.4 + x * 0.6, wy * 0.4 + y * 0.6, V.pts); if (d < 3 * V.hw) out[IDX.valley] += 2.4 * Math.exp(-(d / V.hw) * (d / V.hw)); }
    for (const P of marsh) { const d = inside(P, x, y) ? 0 : lineD(x, y, P, true); if (d < 80) out[IDX.marsh] += 6 * (1 - d / 80) * (1 - d / 80); }
    let s = 0; for (let i = 0; i < N; i++) s += out[i]; for (let i = 0; i < N; i++) out[i] /= s;
    return out;
  }

  function set(L, items, pad) {
    const marsh = [];
    for (const it of items || []) if (it._k === 'field' && (it._a[1] || {}).kind === 'marsh') marsh.push(it._a[0]);
    if (!L || !L.biomes) { cur = { L, marsh, region: REGION[L && L.region] || 'country' }; return; }
    const x0 = -pad, y0 = -pad, nx = Math.ceil((L.w + 2 * pad) / STEP) + 1, ny = Math.ceil((L.h + 2 * pad) / STEP) + 1;
    const W = new Float32Array(nx * ny * N), best = new Uint8Array(nx * ny), w = new Float32Array(N);
    const cv = document.createElement('canvas'); cv.width = nx; cv.height = ny;
    const g = cv.getContext('2d'), img = g.createImageData(nx, ny), D = img.data;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      weigh(L.biomes, marsh, x0 + i * STEP, y0 + j * STEP, w);
      const k = j * nx + i; let b = 0, r = 0, gg = 0, bb = 0;
      for (let n = 0; n < N; n++) { W[k * N + n] = w[n]; if (w[n] > w[b]) b = n; r += GROUND[n][0] * w[n]; gg += GROUND[n][1] * w[n]; bb += GROUND[n][2] * w[n]; }
      best[k] = b; D[k * 4] = r; D[k * 4 + 1] = gg; D[k * 4 + 2] = bb; D[k * 4 + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    cur = { L, marsh, x0, y0, nx, ny, W, best, cv };
  }
  const cell = (x, y) => { const i = Math.max(0, Math.min(cur.nx - 1, Math.round((x - cur.x0) / STEP))), j = Math.max(0, Math.min(cur.ny - 1, Math.round((y - cur.y0) / STEP))); return j * cur.nx + i; };
  // the region's index at a point; with u (0..1) a draw by the weights, so that the borders mix
  function at(x, y, u) {
    if (!cur || !cur.W) return 0;
    const k = cell(x, y); if (u === undefined) return cur.best[k];
    let s = 0; for (let n = 0; n < N; n++) { s += cur.W[k * N + n]; if (u < s) return n; } return cur.best[k];
  }
  const weight = (x, y, name) => cur && cur.W ? cur.W[cell(x, y) * N + IDX[name]] : 0;

  // the ground colour of the regions, painted under everything else (paintGround, before the fields)
  function paint(g, rc) {
    if (!cur || !cur.cv) return false;
    g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(cur.cv, cur.x0 - STEP / 2, cur.y0 - STEP / 2, cur.nx * STEP, cur.ny * STEP); g.restore();
    return true;
  }

  // Deeper woods (phase 2, item 2): in the Ardennes, a road runs through forest. View-only trees in bands beside the
  // roads where the Ardennes weigh most, clear of the road, the water, the houses and the fields, 4 to 5 m apart.
  function forest(L, items, R) {
    if (!cur || !cur.W) return [];
    const out = [], roads = [], waters = [], blocks = [];
    for (const it of items) {
      if (it._k === 'road') roads.push(window.MapKit ? MapKit.smooth(it._a[0]) : it._a[0]);
      else if (it._k === 'river' && it.line) waters.push([it.line.map(p => Array.isArray(p) ? p : [p.x, p.y]), (it.width || 4) / 2 + 6]);
      else if ((it._k === 'field' && (it._a[1] || {}).kind !== 'meadow') || it._k === 'pond') blocks.push(it._a[0]);   // not the meadows: the whole map is one
      else if (it._k === 'building' && it._a[0]) blocks.push([[it._a[0].x - 14, it._a[0].y - 14], [it._a[0].x + 14, it._a[0].y - 14], [it._a[0].x + 14, it._a[0].y + 14], [it._a[0].x - 14, it._a[0].y + 14]]);
    }
    const bb = blocks.map(p => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of p) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } return [x0, y0, x1, y1, p]; });
    const box = (l, m) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of l) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } return [x0 - m, y0 - m, x1 + m, y1 + m, l]; };
    const rb = roads.map(l => box(l, 8)), wb = waters.map(([l, m]) => box(l, m).concat([m]));
    const nearRoad = (x, y, d) => rb.some(b => x > b[0] && x < b[2] && y > b[1] && y < b[3] && lineD(x, y, b[4]) < d);
    const nearWater = (x, y, k) => wb.some(b => x > b[0] && x < b[2] && y > b[1] && y < b[3] && lineD(x, y, b[4]) < b[5] + k);
    const inBlock = (x, y) => bb.some(b => x > b[0] && x < b[2] && y > b[1] && y < b[3] && inside(b[4], x, y));
    // not in the walks' own ground (their camps, tents and fields: trees stood among the tents, audit of 3 December 2026)
    const WD_ = L.world && window.WALK_OPEN && WALK_OPEN[L.walk || 'mon1'], WB = WD_ ? (WD_.blocks || []).map(b => b.box) : [];
    const inWalk = (x, y) => WB.some(b => x > b[0] - 4 && x < b[2] + 4 && y > b[1] - 4 && y < b[3] + 4);
    const ok = (x, y) => x > 2 && y > 2 && x < L.w - 2 && y < L.h - 2 && weight(x, y, 'ardennes') > 0.55 && !inWalk(x, y)
      && !nearRoad(x, y, 6.5) && !nearWater(x, y, 0) && !inBlock(x, y)
      && !(L.places || []).some(p => Math.hypot(p.x - x, p.y - y) < (p.r || 20));
    for (const line of roads) for (let i = 1; i < line.length; i++) {
      const a = line[i - 1], b = line[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / (d || 1), ny = (b[0] - a[0]) / (d || 1);
      for (let s = 0; s < d; s += 4.6) for (const side of [-1, 1]) for (let o = 8; o < 26; o += 4.4) {
        if (R() < 0.18) continue;
        const k = s / d, x = a[0] + (b[0] - a[0]) * k + side * nx * (o + (R() - 0.5) * 2.2) + (R() - 0.5) * 1.6, y = a[1] + (b[1] - a[1]) * k + side * ny * (o + (R() - 0.5) * 2.2) + (R() - 0.5) * 1.6;
        if (ok(x, y)) out.push({ x, y, r: 1.1 + R() * 0.4, k: weight(x, y, 'valley') < 0.1 && R() < 0.22 ? 'con' : 'broad', w: 1, wood: true });
      }
    }
    // the polders: rows of pollard willows and alders along the drains, wherever the marsh weighs most (outside the
    // swamps themselves, which have their own dead willows: country.js)
    const okM = (x, y) => x > 2 && y > 2 && x < L.w - 2 && y < L.h - 2 && weight(x, y, 'marsh') > 0.6
      && !nearRoad(x, y, 5) && !nearWater(x, y, -3) && !inBlock(x, y);
    for (let n = 0, tries = 0; n < 70 && tries < 4000; tries++) {
      const x = cur.x0 + R() * cur.nx * STEP, y = cur.y0 + R() * cur.ny * STEP; if (weight(x, y, 'marsh') < 0.6) continue; n++;
      const a = R() * Math.PI, k = 4 + Math.floor(R() * 6), sp = 5.5 + R() * 2;
      for (let i = 0; i < k; i++) { const tx = x + Math.cos(a) * i * sp + (R() - 0.5) * 1.2, ty = y + Math.sin(a) * i * sp + (R() - 0.5) * 1.2;
        if (okM(tx, ty)) out.push({ x: tx, y: ty, r: 1 + R() * 0.3, k: 'broad', sp: R() < 0.8 ? 'willow' : 'alder' }); }
    }
    // the banks (visual audit, 3 December 2026): alders and willows in clumps along the rivers, now on one bank, now on
    // the other, off the roads, the bridges, the houses and the fields
    const okB = (x, y) => x > 2 && y > 2 && x < L.w - 2 && y < L.h - 2 && !nearRoad(x, y, 9) && !nearWater(x, y, -5.2) && !inBlock(x, y)
      && !(L.places || []).some(p => Math.hypot(p.x - x, p.y - y) < (p.r || 20) * 0.8);
    for (const [line, m] of waters) for (let i = 1; i < line.length; i++) {
      const a = line[i - 1], b = line[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / (d || 1), ny = (b[0] - a[0]) / (d || 1), bank = m - 6;
      for (let s = R() * 9; s < d; s += 7 + R() * 9) {
        if (R() < 0.45) continue;
        const side = R() < 0.5 ? -1 : 1, k = s / d, cx = a[0] + (b[0] - a[0]) * k, cy = a[1] + (b[1] - a[1]) * k;
        for (let j = 1 + Math.floor(R() * 3); j > 0; j--) {
          const o = bank + 2.2 + R() * 4.5, x = cx + side * nx * o + (R() - 0.5) * 3, y = cy + side * ny * o + (R() - 0.5) * 3;
          if (okB(x, y)) out.push({ x, y, r: 0.9 + R() * 0.35, k: 'broad', sp: R() < 0.55 ? 'alder' : 'willow' });
        }
      }
    }
    return out;
  }
  // points of a region (for the mist, the beasts): n draws on the map where the region weighs more than wmin
  function sample(name, n, R, wmin = 0.6) {
    const pts = []; if (!cur || !cur.W) return pts;
    for (let t = 0; t < n * 40 && pts.length < n; t++) { const x = cur.x0 + R() * cur.nx * STEP, y = cur.y0 + R() * cur.ny * STEP; if (weight(x, y, name) > wmin) pts.push([x, y]); }
    return pts;
  }

  function name(x, y) {
    if (!cur) return 'country';
    if (cur.W) return NAMES[at(x, y)];
    if (cur.marsh.some(p => inside(p, x, y))) return 'marsh';
    return cur.region;
  }
  // the region at a point straight from a level's data (before the level is drawn: interlude.js lays out its fields by it)
  const _w = new Float32Array(N);
  function regionOf(B, marshPolys, x, y) { weigh(B, marshPolys || [], x, y, _w); let b = 0; for (let n = 1; n < N; n++) if (_w[n] > _w[b]) b = n; return NAMES[b]; }
  // the region drawn by the weights (u, 0..1): near a border the two regions' fields, hedges and trees mix in patches
  // (the transitions of the concept pictures, 3 December 2026: "a band where the two biomes live side by side")
  function mixOf(B, marshPolys, x, y, u) { weigh(B, marshPolys || [], x, y, _w); let s = 0; for (let n = 0; n < N; n++) { s += _w[n]; if (u < s) return NAMES[n]; } return NAMES[0]; }
  const weightsOf = (B, marshPolys, x, y) => Array.from(weigh(B, marshPolys || [], x, y, _w));
  window.V3D_BIOMES = { NAMES, IDX, GROUND, TREE, TUFT, set, at, weight, paint, forest, sample, name, regionOf, mixOf, weightsOf, active: () => !!(cur && cur.W) };
  window.V3D_BIOME = name;
})();

// 9e Simulator · web3d prototype: wildlife, more plants and hunting in the open world (night of 4 December 2026).
// docs/OPEN_WORLD_NEXT_LEVEL.md §9 and §10 (owner: "vull que hi hagi mes coses a tot arreu, mes plantes, mes animals mes
// tot"; "els soldats han de poder caçar per recuperar coses, aconseguir recursos com roba per anar al sastre").
//
// - Animals (procedural low poly, in the manner of country.js's farm beasts): roe and red deer at the edges of the woods,
//   hares in the fields, foxes, wild boar in the Ardennes, ducks on the water, herons at the banks, crows on the fields,
//   storks in the wet meadows of Flanders and the marsh (and on their nests on the roofs), pigs and goats round the
//   farms, dogs in the villages. Each species is one instanced mesh (the body), with one shared instanced mesh for every
//   quadruped's legs (they swing as the beast walks or runs) and one for the birds' wings (they beat in flight). They
//   live only near the company: a pool of at most MAXN, spawned in a ring round the head by region (V3D_BIOMES.name),
//   ground (the walk's grid: water, woods, hedges, houses), field and hour, and recycled once far behind. The wild ones
//   flee from the column (birds fly off); the farm ones graze and look; dogs come to see the soldiers.
// - Plants (own scatter, in square chunks of CH metres round the head, built a few per frame): brambles, wild roses and
//   nettles along the hedges; bracken and bushes at the edges of the woods; reed beds on the banks; poppies, cornflowers
//   and thistles at the margins of the crop fields; thistles in the meadows; fruit trees in the orchards (the 3D view
//   drew their ground only); a stork's nest on some roofs of Flanders and of the marsh.
// - Hunting: game near the column shows the hunting mark (PICTO 'hunt'); Halte and E, «Enviar caçadors»: two chasseurs
//   leave the column, stalk the beast, shoot (the musket's sound and smoke), and by a chance of the beast's and the men's
//   state bring back the yield (ITEMS: venison, deerhide, hare, pelts, tusk, feathers). A shot near a village lowers the
//   morale a little. The hunting grounds (WILDLIFE.grounds) can be revealed by the tavern's rumours (shops.js).
// - Calls (14 December 2026): the beasts near the column call now and then, by species and hour, and the wild ones give
//   an alarm call when they flee; positional, through the sound effects' volume and switch (see «the calls» below).
// View and world layer only: nothing here changes the web game's rules or drill.js. The hunters are figures of their own
// (level.civils, as people.js does); the company's members are not moved.
//
// window.WILDLIFE = { hunt(spotOrAnimal), near(x, y, r), grounds, reveal(ground), stats() }
(() => {
  'use strict';
  const tr = s => (typeof i18nTr === 'function' ? i18nTr(s) : s);
  const WD = () => window.WORLD, IL = () => window.INTERLUDE, D = () => window.WALK_OPEN && window.WALK_OPEN.mon1;
  const KIT = () => window.V3D_KIT, VIEW = () => window.V3D_VIEW, PIC = () => window.PICTO;
  const TAU = Math.PI * 2, wrapA = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const hashN = (a, b) => { let h = (a * 73856093) ^ (b * 19349663); h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) || 1; };
  const rng = seed => { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; };
  const RND = rng(Date.now() & 0xffff);
  // the web game's globals (index.html: lexical, not properties of window)
  const LV = () => (typeof level !== 'undefined' ? level : null), CO = () => (typeof co !== 'undefined' ? co : null);
  const hour = () => (WD() && WD().tod ? WD().tod() : 12);
  const inWorld = () => !!(WD() && WD().inWorld && WD().inWorld() && document.body.classList.contains('wrld'));

  // ---------- the country: the walk's grid and an index of its items ----------
  // grid codes (interlude.js): 0 free, 1 the edge, 2 water, 3 houses, 4 woods, 5 hedges and fences, 7 beasts
  const gridAt = (x, y) => { const g = IL() && IL().g; if (!g || !g.grid) return 0; const xi = Math.floor(x), yi = Math.floor(y); if (xi < 0 || yi < 0 || xi >= g.W || yi >= g.H) return 1; return g.grid[yi * g.W + xi]; };
  const nearCode = (x, y, code, r) => { for (let k = 0; k < 8; k++) { const a = k * TAU / 8, c = Math.cos(a), s = Math.sin(a); if (gridAt(x + c * r * 0.5, y + s * r * 0.5) === code || gridAt(x + c * r, y + s * r) === code) return true; } return false; };
  const segD = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], k = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(x - a[0] - dx * k, y - a[1] - dy * k); };
  const inPoly = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const bbox = P => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of P) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } return [x0, y0, x1, y1]; };
  const CELL = 64;
  let IX = null;
  function index() {
    if (IX) return IX;
    const L = LV(), items = (L && L.scene && L.scene.items) || [], cells = new Map(), all = [];
    const put = (o, b) => { o.bb = b; all.push(o);
      for (let cy = Math.floor(b[1] / CELL); cy <= Math.floor(b[3] / CELL); cy++) for (let cx = Math.floor(b[0] / CELL); cx <= Math.floor(b[2] / CELL); cx++) { const k = cx * 4096 + cy; let a = cells.get(k); if (!a) cells.set(k, a = []); a.push(o); } };
    for (const it of items) {
      const a = it._a, k = it._k;
      if (k === 'field') { const b = bbox(a[0]); if (b[2] - b[0] > 700) continue; put({ t: 'field', P: a[0], kind: (a[1] || {}).kind, crop: (a[1] || {}).crop }, b); }
      else if (k === 'hedge' || k === 'fence') { const b = bbox(a[0]); put({ t: 'hedge', P: a[0], fence: k === 'fence' }, [b[0] - 3, b[1] - 3, b[2] + 3, b[3] + 3]); }
      else if (k === 'wood') { const b = bbox(a[0]); put({ t: 'wood', P: a[0], area: (b[2] - b[0]) * (b[3] - b[1]) }, [b[0] - 4, b[1] - 4, b[2] + 4, b[3] + 4]); }
      else if (k === 'river') { const w = (a[1] && a[1].width) || 3, b = bbox(a[0]); put({ t: 'river', P: a[0], w }, [b[0] - w - 3, b[1] - w - 3, b[2] + w + 3, b[3] + w + 3]); }
      else if (k === 'pond') { const b = bbox(a[0]); put({ t: 'pond', P: a[0] }, [b[0] - 3, b[1] - 3, b[2] + 3, b[3] + 3]); }
      else if (k === 'road') { const hw = (a[1] && a[1].kind === 'main') ? 3.6 : 2.8; const b = bbox(a[0]); put({ t: 'road', P: window.MapKit ? MapKit.smooth(a[0]) : a[0], hw }, [b[0] - 6, b[1] - 6, b[2] + 6, b[3] + 6]); }
      else if (k === 'building') { const o = a[0]; if (!o || o.poly || o.kind === 'tent' || o.x == null) continue; const r = Math.max(o.w || 8, o.h || 5) / 2 + 1; put({ t: 'house', x: o.x, y: o.y, w: o.w || 8, h: o.h || 5, rot: o.rot || 0, kind: o.kind || 'house' }, [o.x - r, o.y - r, o.x + r, o.y + r]); }
    }
    const towns = ((D() && D().places) || []).filter(p => p.k === 'town');
    return IX = { cells, all, towns };
  }
  function query(x0, y0, x1, y1) {
    const I = index(), out = new Set();
    for (let cy = Math.floor(y0 / CELL); cy <= Math.floor(y1 / CELL); cy++) for (let cx = Math.floor(x0 / CELL); cx <= Math.floor(x1 / CELL); cx++) { const a = I.cells.get(cx * 4096 + cy); if (a) for (const o of a) if (o.bb[0] <= x1 && o.bb[2] >= x0 && o.bb[1] <= y1 && o.bb[3] >= y0) out.add(o); }
    return out;
  }
  const lineD = (P, x, y) => { let d = 1e9; for (let i = 1; i < P.length; i++) d = Math.min(d, segD(x, y, P[i - 1], P[i])); return d; };
  const roadClear = (x, y, m = 0.8) => { for (const o of query(x - 1, y - 1, x + 1, y + 1)) if (o.t === 'road' && lineD(o.P, x, y) < o.hw + m) return false; return true; };
  const townAt = (x, y, m = 6) => { for (const p of index().towns) if (Math.hypot(p.x - x, p.y - y) < p.r + m) return p; return null; };
  const nearTown = (x, y, r) => { let best = null; for (const p of index().towns) { const d = Math.hypot(p.x - x, p.y - y) - p.r; if (d < r && (!best || d < best.d)) best = { p, d }; } return best; };
  // what the ground is at a point, for the spawning of the beasts
  function place(x, y) {
    const g = gridAt(x, y), reg = window.V3D_BIOMES && V3D_BIOMES.active() ? V3D_BIOMES.name(x, y) : 'bocage';
    let field = null, house = null, road = false;
    for (const o of query(x - 15, y - 15, x + 15, y + 15)) {
      if (o.t === 'field' && !field && inPoly(o.P, x, y)) field = o;
      else if (o.t === 'house') { const d = Math.hypot(o.x - x, o.y - y) - Math.max(o.w, o.h) / 2; if (d < 13 && (!house || d < house.d)) house = { o, d }; }
      else if (o.t === 'road' && !road && lineD(o.P, x, y) < o.hw + 1.5) road = true;
    }
    return { x, y, g, reg, field, house, road, town: townAt(x, y), wood: g === 4 || nearCode(x, y, 4, 7), water: g !== 2 && nearCode(x, y, 2, 4) };
  }

  // ---------- geometry helpers (the kit's pieces: vertex-coloured, flat-shaded) ----------
  let G = null;                    // the built meshes and geometries (once, at the first entry into the world)
  function rod(T3, piece, cyl, r, hex, a, b, seg = 4) {
    const d = new T3.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length() || 1e-3, g = cyl(r, r * 0.8, len, seg);
    g.applyQuaternion(new T3.Quaternion().setFromUnitVectors(new T3.Vector3(0, 1, 0), d.normalize())); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    return piece(g, hex);
  }

  // ---------- the species ----------
  // Local +x is the front, y up, standing on y = 0. legs: the hips [x, z] of a quadruped (drawn by the shared leg mesh,
  // hip height hip, length len, width lw, colour lc); wing: the span of a bird's wing in flight and its colour.
  // game: [chance, yields]; flee: the distance at which it runs from the column (moving; 0.6 of it when halted).
  const SP = {
    roe: { name: 'Cabirol', game: [0.5, [['venison', 2], ['deerhide', 1]]], flee: 26, walk: 0.8, run: 7.5, cap: 5, grp: [1, 3], h: 1.4, stalk: 24,
      reg: { ardennes: 1.2, bocage: 1, valley: 1, flanders: 0.5, brabant: 0.5, marsh: 0.15 }, legs: [[0.33, 0.1], [0.33, -0.1], [-0.33, 0.1], [-0.33, -0.1]], hip: 0.66, len: 0.66, lw: 0.055, lc: '#7a5232' },
    red: { name: 'Cérvol', game: [0.35, [['venison', 4], ['deerhide', 1]]], flee: 32, walk: 0.9, run: 8, cap: 3, grp: [1, 3], h: 2.1, stalk: 26,
      reg: { ardennes: 1, valley: 0.35, bocage: 0.15 }, legs: [[0.46, 0.14], [0.46, -0.14], [-0.46, 0.14], [-0.46, -0.14]], hip: 0.92, len: 0.92, lw: 0.075, lc: '#5e3f27' },
    boar: { name: 'Senglar', game: [0.35, [['venison', 3], ['tusk', 1]]], flee: 18, walk: 0.7, run: 5.5, cap: 5, grp: [1, 4], h: 1.1, stalk: 18, night: 1.6,
      reg: { ardennes: 1.3, valley: 0.4, bocage: 0.2 }, legs: [[0.33, 0.13], [0.33, -0.13], [-0.33, 0.13], [-0.33, -0.13]], hip: 0.42, len: 0.42, lw: 0.085, lc: '#2a221c' },
    hare: { name: 'Llebre', game: [0.55, [['hare', 1], ['pelts', 1]]], flee: 15, walk: 0.6, run: 8.5, cap: 5, grp: [1, 1], h: 0.7, stalk: 14, hop: 1,
      reg: { brabant: 1.3, flanders: 1, bocage: 0.7, valley: 0.6, ardennes: 0.25, marsh: 0.3 } },
    fox: { name: 'Guineu', flee: 22, walk: 0.9, run: 6.5, cap: 2, grp: [1, 1], h: 0.8, night: 1.8,
      reg: { bocage: 0.5, ardennes: 0.4, valley: 0.4, flanders: 0.3, brabant: 0.3, marsh: 0.2 }, legs: [[0.2, 0.06], [0.2, -0.06], [-0.2, 0.06], [-0.2, -0.06]], hip: 0.3, len: 0.3, lw: 0.045, lc: '#2e241f' },
    duck: { name: 'Ànecs', game: [0.6, [['feathers', 2]]], flee: 10, walk: 0.35, run: 6, cap: 10, grp: [2, 5], h: 0.6, stalk: 16, bird: 1, water: 1, wing: [0.36, '#7d6e5c'], flap: 18, alt: 5,
      reg: { marsh: 1.6, valley: 1, flanders: 1, bocage: 0.6, brabant: 0.4, ardennes: 0.3 } },
    heron: { name: 'Bernat pescaire', flee: 24, walk: 0.3, run: 5, cap: 2, grp: [1, 1], h: 1.6, bird: 1, day: 1, wing: [0.85, '#8e959c'], flap: 5, alt: 9,
      reg: { marsh: 1.2, valley: 0.8, flanders: 0.6, bocage: 0.3 } },
    crow: { name: 'Corbs', flee: 13, walk: 0.5, run: 7, cap: 12, grp: [3, 6], h: 0.5, bird: 1, day: 1, wing: [0.32, '#1c1c22'], flap: 13, alt: 9,
      reg: { brabant: 1.6, flanders: 1, bocage: 0.7, valley: 0.6, marsh: 0.5, ardennes: 0.3 } },
    stork: { name: 'Cigonya', flee: 16, walk: 0.35, run: 5, cap: 3, grp: [1, 2], h: 1.6, bird: 1, day: 1, wing: [0.95, '#f2f0ea'], flap: 4, alt: 10,
      reg: { marsh: 1.3, flanders: 1, brabant: 0.2 } },
    pig: { name: 'Porc', walk: 0.4, cap: 5, grp: [1, 3], h: 1.0, farm: 1,
      reg: { bocage: 1, ardennes: 1, valley: 1, flanders: 0.8, brabant: 0.7, marsh: 0.5 }, legs: [[0.28, 0.14], [0.28, -0.14], [-0.28, 0.14], [-0.28, -0.14]], hip: 0.32, len: 0.32, lw: 0.08, lc: '#c98f80' },
    goat: { name: 'Cabra', walk: 0.5, cap: 5, grp: [2, 3], h: 1.2, farm: 1,
      reg: { ardennes: 1.3, valley: 1, bocage: 0.8, flanders: 0.3, brabant: 0.3, marsh: 0.2 }, legs: [[0.25, 0.09], [0.25, -0.09], [-0.25, 0.09], [-0.25, -0.09]], hip: 0.5, len: 0.5, lw: 0.05, lc: '#d6cfbf' },
    dog: { name: 'Gos', walk: 1.1, run: 3.2, cap: 4, grp: [1, 1], h: 0.9, dog: 1,
      reg: { flanders: 1, bocage: 1, brabant: 1, valley: 1, ardennes: 1, marsh: 1 }, legs: [[0.2, 0.07], [0.2, -0.07], [-0.2, 0.07], [-0.2, -0.07]], hip: 0.36, len: 0.36, lw: 0.05, lc: '#ffffff' }
  };
  const KINDS = Object.keys(SP), MAXN = 44;
  // what Biberon says when the hunters go out (%1, %2: their names) and when they miss
  const GO = { roe: 'En %1 i en %2 surten de la fila darrere el cabirol, a poc a poc i contra el vent. Silenci a les files!',
    red: 'En %1 i en %2 surten de la fila darrere el cérvol, a poc a poc i contra el vent. Silenci a les files!',
    boar: 'En %1 i en %2 van cap al senglar. Compte, que si el fereixes et carrega.',
    hare: 'En %1 i en %2 van a buscar la llebre. Corre més que un hússar: a veure si l\'enganxen.',
    duck: 'En %1 i en %2 s\'arrosseguen pels joncs cap als ànecs. Silenci a les files!' };
  const MISS = { roe: 'Fallat! El cabirol ha saltat la bardissa i ja és lluny. Els homes tornen.', red: 'Fallat! El cérvol ja és dins del bosc. Els homes tornen.',
    boar: 'Fallat! El senglar ha arrencat a córrer entre les mates. Millor així: els homes tornen sencers.', hare: 'Fallat! La llebre ja és a l\'altra punta del camp. Els homes tornen.',
    duck: 'Fallat! Els ànecs han alçat el vol tots alhora. Els homes tornen.' };

  function bodies(T3, piece, merge, box, cyl) {
    const ico = (r, sx = 1, sy = 1, sz = 1) => { const g = new T3.IcosahedronGeometry(r, 0); g.scale(sx, sy, sz); return g; };
    const cone = (r, h, s = 5) => new T3.ConeGeometry(r, h, s);
    const R = (...a) => rod(T3, piece, cyl, ...a);
    const fw = (g) => { g.rotateZ(-Math.PI / 2); return g; };                      // a cone pointing to +x
    const bw = (g) => { g.rotateZ(Math.PI / 2); return g; };                       // a cone pointing to -x
    const deer = (s, c, rump, belly, ant) => {
      const p = [piece(box(0.9 * s, 0.36 * s, 0.3 * s), c, 0, 0.8 * s, 0), piece(ico(0.21 * s, 1.1, 1, 0.8), c, 0.34 * s, 0.82 * s, 0), piece(box(0.7 * s, 0.07 * s, 0.24 * s), belly, 0, 0.63 * s, 0),
        piece(box(0.09 * s, 0.26 * s, 0.25 * s), rump, -0.45 * s, 0.82 * s, 0), R(0.075 * s, c, [0.36 * s, 0.86 * s, 0], [0.56 * s, 1.16 * s, 0], 5),
        piece(box(0.28 * s, 0.15 * s, 0.14 * s), c, 0.64 * s, 1.17 * s, 0, 0, 0, -0.35), piece(box(0.06 * s, 0.07 * s, 0.08 * s), '#2a2420', 0.79 * s, 1.11 * s, 0),
        piece(box(0.04 * s, 0.15 * s, 0.08 * s), c, 0.56 * s, 1.3 * s, 0.08 * s, 0.4, 0, 0.3), piece(box(0.04 * s, 0.15 * s, 0.08 * s), c, 0.56 * s, 1.3 * s, -0.08 * s, -0.4, 0, 0.3),
        piece(box(0.06 * s, 0.1 * s, 0.06 * s), c, -0.47 * s, 0.94 * s, 0)];
      if (ant) for (const z of [1, -1]) {
        const b = [0.6 * s, 1.27 * s, 0.05 * s * z], t = [0.52 * s, 1.27 * s + ant * s, 0.2 * s * z];
        p.push(R(0.018 * s, '#d9ccb0', b, t, 3), R(0.014 * s, '#d9ccb0', [b[0] * 0.5 + t[0] * 0.5, b[1] * 0.5 + t[1] * 0.5, b[2] * 0.5 + t[2] * 0.5], [0.7 * s, b[1] * 0.4 + t[1] * 0.6, 0.15 * s * z], 3));
        if (ant > 0.4) p.push(R(0.013 * s, '#d9ccb0', [t[0] * 0.8 + b[0] * 0.2, t[1] * 0.8 + b[1] * 0.2, t[2]], [0.62 * s, t[1] + 0.08 * s, 0.32 * s * z], 3), R(0.012 * s, '#d9ccb0', t, [0.4 * s, t[1] + 0.12 * s, 0.26 * s * z], 3));
      }
      return merge(p);
    };
    const B = {
      roe: deer(1, '#9b6a3f', '#efe6d6', '#c9a27a', 0.22),
      red: deer(1.38, '#7b5131', '#d9c39a', '#a98a62', 0.62),
      boar: merge([piece(box(0.85, 0.46, 0.4), '#3d322a', -0.05, 0.62, 0), piece(ico(0.3, 1.2, 1.05, 0.85), '#352b24', 0.22, 0.68, 0), piece(box(0.75, 0.1, 0.1), '#241d18', 0.02, 0.9, 0),
        piece(fw(cone(0.2, 0.46, 5)), '#3d322a', 0.56, 0.55, 0), piece(cyl(0.075, 0.075, 0.05, 6), '#6b5a50', 0.8, 0.52, 0, 0, 0, Math.PI / 2),
        R(0.014, '#efe8d8', [0.72, 0.5, 0.07], [0.78, 0.6, 0.11], 3), R(0.014, '#efe8d8', [0.72, 0.5, -0.07], [0.78, 0.6, -0.11], 3),
        piece(box(0.04, 0.1, 0.08), '#241d18', 0.42, 0.78, 0.1, 0.4, 0, 0.3), piece(box(0.04, 0.1, 0.08), '#241d18', 0.42, 0.78, -0.1, -0.4, 0, 0.3), R(0.015, '#241d18', [-0.47, 0.72, 0], [-0.55, 0.52, 0], 3)]),
      hare: merge([piece(ico(0.18, 1.45, 1, 0.9), '#a08260', 0, 0.21, 0), piece(ico(0.13, 1.1, 1, 1), '#94775a', -0.12, 0.17, 0.07), piece(ico(0.13, 1.1, 1, 1), '#94775a', -0.12, 0.17, -0.07),
        piece(ico(0.09, 1.35, 1, 0.9), '#a08260', 0.21, 0.31, 0), piece(box(0.03, 0.22, 0.05), '#8a6c4c', 0.14, 0.47, 0.04, 0.15, 0, 0.4), piece(box(0.03, 0.22, 0.05), '#8a6c4c', 0.14, 0.47, -0.04, -0.15, 0, 0.4),
        piece(ico(0.05), '#f2eee4', -0.27, 0.25, 0), piece(box(0.035, 0.13, 0.035), '#94775a', 0.13, 0.06, 0.05), piece(box(0.035, 0.13, 0.035), '#94775a', 0.13, 0.06, -0.05),
        piece(box(0.2, 0.05, 0.05), '#94775a', -0.08, 0.03, 0.09), piece(box(0.2, 0.05, 0.05), '#94775a', -0.08, 0.03, -0.09)]),
      fox: merge([piece(box(0.55, 0.2, 0.18), '#c4642b', 0, 0.39, 0), piece(box(0.12, 0.15, 0.15), '#efe8dc', 0.24, 0.35, 0), piece(box(0.17, 0.15, 0.15), '#c4642b', 0.35, 0.48, 0),
        piece(fw(cone(0.055, 0.17, 4)), '#c4642b', 0.5, 0.45, 0), piece(box(0.03, 0.03, 0.03), '#1d1714', 0.585, 0.45, 0),
        piece(cone(0.045, 0.11, 3), '#3a2a22', 0.33, 0.6, 0.05), piece(cone(0.045, 0.11, 3), '#3a2a22', 0.33, 0.6, -0.05),
        piece(bw(cone(0.09, 0.5, 5)), '#c4642b', -0.5, 0.36, 0, 0, 0, 0.25), piece(ico(0.06), '#f2eee4', -0.75, 0.29, 0)]),
      duck: merge([piece(ico(0.16, 1.6, 0.75, 1), '#8a7a66', 0, 0.1, 0), piece(cone(0.06, 0.14, 4), '#4a4038', -0.26, 0.16, 0, 0, 0, 1.2), piece(box(0.22, 0.05, 0.2), '#6a5c4c', -0.02, 0.18, 0),
        R(0.035, '#f0ece0', [0.15, 0.17, 0], [0.18, 0.21, 0], 5), piece(ico(0.075, 1.2, 1, 0.9), '#2f6b3a', 0.2, 0.27, 0), piece(box(0.09, 0.025, 0.055), '#d9a032', 0.3, 0.255, 0)]),
      heron: merge([piece(ico(0.2, 1.5, 0.85, 0.8), '#9aa0a6', 0, 0.86, 0, 0, 0, 0.35), piece(box(0.3, 0.06, 0.2), '#5d636a', -0.08, 0.95, 0, 0, 0, 0.3),
        R(0.035, '#d2d5d8', [0.2, 0.95, 0], [0.24, 1.18, 0], 4), R(0.03, '#d2d5d8', [0.24, 1.18, 0], [0.31, 1.3, 0], 4), piece(ico(0.06, 1.3, 1, 0.9), '#e6e8ea', 0.33, 1.32, 0),
        piece(fw(cone(0.022, 0.22, 4)), '#d9b040', 0.47, 1.31, 0), piece(box(0.12, 0.015, 0.015), '#222', 0.25, 1.36, 0, 0, 0, -0.3),
        R(0.012, '#8c7a52', [0, 0.72, 0.05], [0, 0, 0.06], 3), R(0.012, '#8c7a52', [0, 0.72, -0.05], [0, 0, -0.06], 3)]),
      crow: merge([piece(ico(0.1, 1.8, 0.9, 0.9), '#1c1c22', 0, 0.16, 0), piece(ico(0.065), '#22222a', 0.15, 0.22, 0), piece(fw(cone(0.025, 0.08, 4)), '#2a2a2e', 0.23, 0.21, 0),
        piece(box(0.14, 0.02, 0.07), '#18181c', -0.2, 0.17, 0, 0, 0, 0.15), R(0.008, '#2a2a2e', [0, 0.1, 0.03], [0, 0, 0.03], 3), R(0.008, '#2a2a2e', [0, 0.1, -0.03], [0, 0, -0.03], 3)]),
      stork: merge([piece(ico(0.22, 1.6, 0.85, 0.85), '#f2f0ea', 0, 0.96, 0), piece(box(0.42, 0.14, 0.05), '#1d1d20', -0.14, 0.95, 0.15), piece(box(0.42, 0.14, 0.05), '#1d1d20', -0.14, 0.95, -0.15),
        R(0.04, '#f2f0ea', [0.25, 1.02, 0], [0.32, 1.3, 0], 4), piece(ico(0.07), '#f2f0ea', 0.33, 1.33, 0), piece(fw(cone(0.03, 0.28, 4)), '#d2452e', 0.5, 1.29, 0, 0, 0, -0.25),
        R(0.014, '#d2452e', [0, 0.82, 0.06], [0, 0, 0.07], 3), R(0.014, '#d2452e', [0, 0.82, -0.06], [0, 0, -0.07], 3)]),
      pig: merge([piece(box(0.8, 0.44, 0.44), '#e2ab9b', 0, 0.53, 0), piece(ico(0.27, 1.25, 0.95, 0.95), '#e2ab9b', -0.25, 0.55, 0), piece(box(0.28, 0.3, 0.32), '#e2ab9b', 0.5, 0.55, 0),
        piece(cyl(0.09, 0.09, 0.08, 6), '#d48f80', 0.67, 0.5, 0, 0, 0, Math.PI / 2), piece(box(0.03, 0.13, 0.11), '#d89c8c', 0.55, 0.72, 0.1, 0.5, 0, -0.5), piece(box(0.03, 0.13, 0.11), '#d89c8c', 0.55, 0.72, -0.1, -0.5, 0, -0.5),
        piece(new T3.TorusGeometry(0.04, 0.012, 3, 6), '#d48f80', -0.52, 0.66, 0)]),
      goat: merge([piece(box(0.7, 0.34, 0.28), '#e9e4d8', 0, 0.68, 0), R(0.06, '#e9e4d8', [0.3, 0.75, 0], [0.42, 0.95, 0], 5), piece(box(0.24, 0.15, 0.13), '#e9e4d8', 0.48, 0.97, 0, 0, 0, -0.5),
        R(0.018, '#8a7a62', [0.43, 1.05, 0.04], [0.32, 1.2, 0.06], 3), R(0.018, '#8a7a62', [0.43, 1.05, -0.04], [0.32, 1.2, -0.06], 3), piece(box(0.04, 0.12, 0.04), '#cfc6b4', 0.55, 0.85, 0),
        piece(box(0.04, 0.05, 0.1), '#e9e4d8', 0.4, 1.02, 0.09), piece(box(0.04, 0.05, 0.1), '#e9e4d8', 0.4, 1.02, -0.09), R(0.02, '#e9e4d8', [-0.35, 0.8, 0], [-0.4, 0.9, 0], 3)]),
      dog: merge([piece(box(0.55, 0.22, 0.2), '#ffffff', 0, 0.48, 0), piece(box(0.2, 0.19, 0.17), '#ffffff', 0.34, 0.63, 0), piece(box(0.13, 0.09, 0.1), '#ffffff', 0.47, 0.59, 0),
        piece(box(0.03, 0.03, 0.03), '#1a1612', 0.54, 0.62, 0), piece(box(0.04, 0.12, 0.07), '#ffffff', 0.31, 0.66, 0.1, 0.3, 0, 0), piece(box(0.04, 0.12, 0.07), '#ffffff', 0.31, 0.66, -0.1, -0.3, 0, 0),
        R(0.025, '#ffffff', [-0.27, 0.55, 0], [-0.38, 0.75, 0], 3)])
    };
    return B;
  }

  // ---------- the plants ----------
  function plantGeos(T3, piece, merge, box, cyl) {
    const ico = (r, sx = 1, sy = 1, sz = 1) => { const g = new T3.IcosahedronGeometry(r, 0); g.scale(sx, sy, sz); return g; };
    const R = (...a) => rod(T3, piece, cyl, ...a);
    const r = rng(907);
    const stems = (n, hMin, hMax, spread, base, head, hr, hs = 0.8) => {     // a cluster of thin stems with a round flower head each
      const p = [];
      for (let i = 0; i < n; i++) { const a = r() * TAU, d = r() * spread, h = hMin + r() * (hMax - hMin), x = Math.cos(a) * d, z = Math.sin(a) * d, lx = x + (r() - 0.5) * 0.08, lz = z + (r() - 0.5) * 0.08;
        p.push(R(0.008, base, [x, 0, z], [lx, h, lz], 3), piece(ico(hr, 1, hs, 1), head, lx, h, lz)); }
      return p;
    };
    const leaves = (n, rad, col, h = 0.06) => { const p = []; for (let i = 0; i < n; i++) { const a = i / n * TAU + r(); p.push(piece(box(rad, 0.015, 0.06), col, Math.cos(a) * rad * 0.45, h, Math.sin(a) * rad * 0.45, 0, -a, 0.25)); } return p; };
    const bramble = [piece(ico(0.45, 1.3, 0.75, 1), '#3f5f2c', 0, 0.36, 0), piece(ico(0.36, 1.1, 0.8, 1), '#4a6b33', 0.45, 0.3, 0.15), piece(ico(0.32, 1, 0.8, 1.1), '#36542a', -0.42, 0.27, -0.12)];
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + r() * 0.5, c = Math.cos(a), s = Math.sin(a); bramble.push(R(0.014, '#6b3a3a', [c * 0.2, 0.3, s * 0.2], [c * 0.6, 0.72, s * 0.6], 3), R(0.012, '#6b3a3a', [c * 0.6, 0.72, s * 0.6], [c * 0.95, 0.25, s * 0.95], 3)); }
    for (let i = 0; i < 10; i++) { const a = r() * TAU, d = 0.25 + r() * 0.45; bramble.push(piece(ico(0.035), r() < 0.6 ? '#2a1a2e' : '#8e2a32', Math.cos(a) * d, 0.35 + r() * 0.35, Math.sin(a) * d)); }
    const rose = [piece(ico(0.42, 1.2, 0.9, 1), '#4f7a38', 0, 0.45, 0), piece(ico(0.3, 1, 0.9, 1), '#5a8540', 0.35, 0.6, 0.1)];
    for (let i = 0; i < 11; i++) { const a = r() * TAU, d = 0.25 + r() * 0.3, y = 0.3 + r() * 0.55; rose.push(piece(new T3.CylinderGeometry(0.06, 0.06, 0.02, 5), r() < 0.7 ? '#eca2b8' : '#f6e8ec', Math.cos(a) * d * 1.15, y, Math.sin(a) * d, r() - 0.5, 0, r() - 0.5), piece(box(0.025, 0.025, 0.025), '#f0d040', Math.cos(a) * d * 1.15, y + 0.015, Math.sin(a) * d)); }
    const shrub = [R(0.06, '#5e4a3a', [0, 0, 0], [0.05, 0.6, 0], 4), piece(ico(0.55, 1, 0.85, 1), '#5f8a3e', 0, 0.95, 0), piece(ico(0.42, 1, 0.9, 1), '#6f9a48', 0.35, 1.2, 0.1), piece(ico(0.4, 1, 0.85, 1), '#527a35', -0.3, 0.8, -0.2)];
    const reeds = [];
    for (let i = 0; i < 14; i++) { const a = r() * TAU, d = r() * 0.45, h = 1.2 + r() * 0.8, x = Math.cos(a) * d, z = Math.sin(a) * d, lx = x + (r() - 0.5) * 0.25, lz = z + (r() - 0.5) * 0.25;
      reeds.push(R(0.016, i % 3 ? '#7f9450' : '#a3a463', [x, 0, z], [lx, h, lz], 3)); if (i % 4 === 0) reeds.push(piece(new T3.CylinderGeometry(0.03, 0.03, 0.2, 5), '#5a3a22', lx, h - 0.12, lz)); }
    for (let i = 0; i < 6; i++) { const a = r() * TAU; reeds.push(piece(box(0.03, 0.9 + r() * 0.4, 0.07), '#8aa05a', Math.cos(a) * 0.3, 0.5, Math.sin(a) * 0.3, (r() - 0.5) * 0.4, a, (r() - 0.5) * 0.4)); }
    const bracken = [];
    for (let k = 0; k < 7; k++) { const a = k / 7 * TAU + r() * 0.5, c = Math.cos(a), s = Math.sin(a), L = 0.6 + r() * 0.3;
      bracken.push(R(0.012, '#6f6a2e', [0, 0, 0], [c * L * 0.35, 0.55 + r() * 0.2, s * L * 0.35], 3));
      const g = box(L, 0.02, 0.32); g.translate(L / 2, 0, 0); bracken.push(piece(g, k % 2 ? '#6f8f3a' : '#7f9c40', c * L * 0.3, 0.6, s * L * 0.3, 0, -a, -0.35)); }
    const thistle = [...leaves(6, 0.36, '#5f7f52', 0.05)];
    for (let i = 0; i < 3; i++) { const x = (r() - 0.5) * 0.22, z = (r() - 0.5) * 0.22, h = 0.55 + r() * 0.3; thistle.push(R(0.015, '#6a8a58', [x, 0, z], [x, h, z], 3), piece(box(0.22, 0.012, 0.05), '#6a8a58', x, h * 0.5, z, 0, r() * 3, 0.3),
      piece(ico(0.05, 1, 0.8, 1), '#6a8a58', x, h, z), piece(new T3.CylinderGeometry(0.045, 0.02, 0.06, 6), '#9a4fb0', x, h + 0.05, z)); }
    const nettle = [];
    for (let i = 0; i < 8; i++) { const x = (r() - 0.5) * 0.5, z = (r() - 0.5) * 0.5, h = 0.5 + r() * 0.35; nettle.push(R(0.012, '#4a6e34', [x, 0, z], [x, h, z], 3));
      for (let k = 1; k <= 3; k++) nettle.push(piece(box(0.12, 0.012, 0.07), '#3e6a2e', x, h * k / 3.4, z, 0, r() * 3, 0.35)); }
    const poppies = [...leaves(4, 0.24, '#6a9440'), ...stems(8, 0.38, 0.62, 0.3, '#6a9440', '#d8322a', 0.05, 0.6)];
    const cornfl = [...leaves(4, 0.2, '#7a9a5a'), ...stems(7, 0.35, 0.55, 0.28, '#7a9a5a', '#3f6fd8', 0.04, 0.8)];
    const daisies = [...stems(9, 0.12, 0.28, 0.3, '#6a9440', '#f4f2e8', 0.035, 0.5)];
    const fruit = (fc) => { const p = [R(0.12, '#6a5040', [0, 0, 0], [0.06, 1.3, 0.02], 5), R(0.06, '#6a5040', [0.06, 1.2, 0], [0.6, 1.9, 0.2], 4), R(0.06, '#6a5040', [0.06, 1.2, 0], [-0.5, 1.85, -0.25], 4),
      piece(ico(1.05, 1.15, 0.8, 1.1), '#6f8f3e', 0, 2.35, 0), piece(ico(0.75, 1, 0.85, 1), '#7c9c46', 0.6, 2.1, 0.35), piece(ico(0.7, 1, 0.85, 1), '#62833a', -0.55, 2.05, -0.3), piece(ico(0.6, 1, 0.8, 1), '#86a64e', 0.1, 2.85, 0.1)];
      const q = rng(fc === '#c8402c' ? 3 : 5);
      for (let i = 0; i < 16; i++) { const a = q() * TAU, d = 0.7 + q() * 0.45, y = 1.9 + q() * 0.9; p.push(piece(ico(0.06), fc, Math.cos(a) * d * 1.1, y, Math.sin(a) * d)); }
      return p; };
    const nest = [piece(new T3.CylinderGeometry(0.55, 0.45, 0.28, 8), '#6b5030', 0, 0.14, 0), piece(new T3.CylinderGeometry(0.4, 0.4, 0.03, 8), '#4a3820', 0, 0.28, 0)];
    nest.push(piece(new T3.CylinderGeometry(0.45, 0.06, 0.42, 8), '#6b5030', 0, -0.21, 0));   // the twigs packed down astride the ridge: the slopes cut it, so no gap shows under the nest
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; nest.push(R(0.02, '#7a6040', [Math.cos(a) * 0.5, 0.25, Math.sin(a) * 0.5], [Math.cos(a + 0.9) * 0.62, 0.12, Math.sin(a + 0.9) * 0.62], 3)); }
    return { bramble, rose, shrub, reeds, bracken, thistle, nettle, poppies, cornfl, daisies, apple: fruit('#c8402c'), pear: fruit('#cdb848'), nest };
  }
  const PL_CAP = { bramble: 1400, rose: 700, shrub: 900, reeds: 2400, bracken: 1800, thistle: 1400, nettle: 900, poppies: 2400, cornfl: 1600, daisies: 1400, apple: 500, pear: 500, nest: 60, stork: 60 };
  const PL_SHADOW = { shrub: 1, apple: 1, pear: 1, nest: 1, stork: 1 };

  function build() {
    if (G) return G;
    const K = KIT(), V = VIEW(); if (!K || !V || !V.scene) return null;
    const { T3, piece, merge, box, cyl, MAT } = K;
    const root = new T3.Group(); root.name = 'wildlife'; V.scene.add(root);
    const inst = (geo, n, mat, shadow, colour) => { const m = new T3.InstancedMesh(geo, mat, n); m.instanceMatrix.setUsage(T3.DynamicDrawUsage); m.count = 0; m.frustumCulled = false; m.castShadow = !!shadow; m.receiveShadow = true;
      if (colour) { m.setColorAt(0, new T3.Color(1, 1, 1)); } root.add(m); return m; };
    const B = bodies(T3, piece, merge, box, cyl), body = {};
    for (const k of KINDS) body[k] = inst(B[k], SP[k].cap * 2 + 6, MAT, true, true);
    const WMAT = MAT.clone(); WMAT.side = T3.DoubleSide;
    const legs = inst(piece(box(1, 1, 1), '#ffffff', 0, -0.5, 0), 4 * MAXN + 16, MAT, true, true);
    const wg = merge([piece(box(0.55, 0.02, 0.55), '#ffffff', 0.02, 0, 0.27), piece(box(0.38, 0.02, 0.5), '#ffffff', -0.05, 0, 0.75), piece(box(0.18, 0.02, 0.2), '#d8d8d8', -0.12, 0, 1.02)]);
    const wings = inst(wg, 2 * MAXN + 8, WMAT, true, true);
    const PG = plantGeos(T3, piece, merge, box, cyl), plants = {};
    const PMAT = MAT.clone(); PMAT.side = T3.DoubleSide;
    for (const k in PG) { plants[k] = inst(merge(PG[k]), PL_CAP[k], PMAT, PL_SHADOW[k]); plants[k].name = 'wild-plant-' + k; }   // (named for tools/float-audit.js)
    plants.stork = inst(B.stork, PL_CAP.stork, MAT, true);
    return G = { T3, root, body, legs, wings, plants, M: new T3.Matrix4(), M2: new T3.Matrix4(), Q: new T3.Quaternion(), E: new T3.Euler(0, 0, 0, 'YZX'), V: new T3.Vector3(), S: new T3.Vector3(), C: new T3.Color(), hgt: K.hgt };
  }

  // ---------- the hunting grounds (WILDLIFE.grounds; shops.js's rumours may reveal one) ----------
  let GROUNDS = null;
  const deOf = n => (/^[aeiouàèéíòóúAEIOUÀÈÉÍÒÓÚhH]/.test(n) ? 'd\'' : 'de ') + n;
  // a hunting ground's name in the current language: the Catalan elides "de" ("El bosc d'Avesnes"); the others
  // take the dictionary's "El bosc {T}" with the town's own translated name
  const gName = g => (typeof I18N !== 'undefined' && I18N.lang !== 'ca') ? tr(g.nk + ' {T}').replace('{T}', tr(g.tn)) : g.nk + ' ' + deOf(tr(g.tn));
  function grounds() {
    if (GROUNDS) return GROUNDS;
    const I = index(); if (!I.all.length) return [];
    const reg = (x, y) => (window.V3D_BIOMES && V3D_BIOMES.active() ? V3D_BIOMES.name(x, y) : 'bocage');
    const town = (x, y) => { let b = null; for (const p of I.towns) { const d = Math.hypot(p.x - x, p.y - y); if (!b || d < b.d) b = { p, d }; } return b ? b.p.name : ''; };
    const cand = [];
    for (const o of I.all) if (o.t === 'wood' && o.area > 900) {
      let cx = 0, cy = 0; for (const [x, y] of o.P) { cx += x; cy += y; } cx /= o.P.length; cy /= o.P.length;
      const rg = reg(cx, cy); if (rg === 'marsh') continue;
      const kind = rg === 'ardennes' ? (hashN(cx | 0, cy | 0) % 2 ? 'boar' : 'red') : 'roe';
      cand.push({ x: cx, y: cy, r: Math.sqrt(o.area) * 0.55 + 20, kind, s: o.area, nk: 'El bosc', tn: town(cx, cy) });
    }
    for (const P of (D() && D().marsh) || []) { const b = bbox(P), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2; cand.push({ x: cx, y: cy, r: Math.max(b[2] - b[0], b[3] - b[1]) / 2 + 20, kind: 'duck', s: 4e4, nk: 'Els aiguamolls', tn: town(cx, cy) }); }
    for (const o of I.all) if (o.t === 'field' && o.kind === 'arable') { const b = o.bb, cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, rg = reg(cx, cy);
      if ((rg === 'brabant' || rg === 'flanders') && hashN(cx | 0, cy | 0) % 9 === 0) cand.push({ x: cx, y: cy, r: 60, kind: 'hare', s: 1500, nk: 'Els camps', tn: town(cx, cy) }); }
    cand.sort((a, b) => b.s - a.s);
    const out = [];
    for (const c of cand) { if (out.length >= 16) break; if (out.some(o => Math.hypot(o.x - c.x, o.y - c.y) < 220)) continue; out.push({ id: 'g' + out.length, x: Math.round(c.x), y: Math.round(c.y), r: Math.round(c.r), kind: c.kind, nk: c.nk, tn: c.tn, get name() { return gName(this); } }); }
    return GROUNDS = out;
  }
  const WS = () => { const W = WD().state(); if (!W.wild) W.wild = { seen: {} }; return W.wild; };
  const groundAt = (x, y) => grounds().find(g => Math.hypot(g.x - x, g.y - y) < g.r + 40) || null;

  // ---------- the animals ----------
  let AN = [], spawnT = 0, first = true, T = 0;
  const count = k => { let n = 0; for (const a of AN) if (a.k === k) n++; return n; };
  function weight(k, f, hr) {
    const S = SP[k], night = hr >= 21 || hr < 5, dusk = (hr >= 5 && hr < 8) || (hr >= 18 && hr < 21);
    let w = (S.reg && S.reg[f.reg]) || 0; if (!w) return 0;
    if (night) { if (S.day) return 0; w *= S.night ? S.night * 0.6 : (S.farm || S.dog ? 0.4 : 0.35); } else if (dusk && S.night) w *= 1.4;
    const town = !!f.town;
    if (S.dog) return town && f.g === 0 && !f.house ? w * 1.2 : (f.house && f.house.d < 9 && f.g === 0 ? w * 0.25 : 0);
    if (S.farm) return f.house && f.house.d > 2 && f.g === 0 && !f.road && (!town || k === 'pig') ? w * (town ? 0.5 : 1) : 0;
    if (town || f.house && f.house.d < 12) return 0;
    if (S.water) return f.g === 2 && !f.road ? w : 0;
    if (f.g !== 0 && !(f.g === 4 && (k === 'boar' || k === 'red' || k === 'roe'))) return 0;
    if (f.road && k !== 'crow') return 0;
    const fk = f.field && f.field.kind;
    switch (k) {
      case 'roe': case 'red': return f.wood ? w : 0;
      case 'boar': return f.wood || f.g === 4 ? w : 0;
      case 'hare': return !f.wood && (fk === 'arable' || fk === 'meadow') ? w : 0;
      case 'fox': return (f.wood || fk === 'meadow') ? w : 0;
      case 'heron': return f.water ? w : 0;
      case 'crow': return fk === 'arable' || fk === 'meadow' ? w * (fk === 'arable' ? 1 : 0.5) : 0;
      case 'stork': return (fk === 'meadow' || fk === 'marsh' || f.water) && !f.wood ? w : 0;
    }
    return 0;
  }
  const passable = (a, x, y) => { const g = gridAt(x, y); if (SP[a.k].water) return g === 2; if (g === 1 || g === 2 || g === 3) return false; if (SP[a.k].farm || SP[a.k].dog) return g !== 4; return true; };
  function spawnAt(x, y, k, f) {
    const S = SP[k], n = S.grp[0] + Math.floor(RND() * (S.grp[1] - S.grp[0] + 1));
    for (let i = 0; i < n && AN.length < MAXN && count(k) < S.cap + (f.boost ? 3 : 0); i++) {
      const ax = x + (i ? (RND() - 0.5) * (S.bird ? 6 : 8) : 0), ay = y + (i ? (RND() - 0.5) * (S.bird ? 6 : 8) : 0);
      const a = { k, x: ax, y: ay, x0: ax, y0: ay, h: RND() * TAU, st: 'idle', wait: RND() * 5, ph: RND() * TAU, z: 0, sc: 0.9 + RND() * 0.2, gr: RND() * 9, fl: 0, look: 0, id: ++uid };
      if (!passable(a, ax, ay)) continue;
      if (k === 'boar' && i > 0 && RND() < 0.6) a.sc = 0.5 + RND() * 0.1;                  // a sow with her young
      if (k === 'red' && i > 0) a.sc *= 0.85;                                                // hinds
      a.tint = tintOf(k);
      AN.push(a);
    }
  }
  let uid = 0;
  const TINTS = { pig: ['#ffffff', '#ffffff', '#ffffff', '#8a6a60', '#5a4a44'], goat: ['#ffffff', '#ffffff', '#9c7a58', '#5a4a3e', '#c8b8a0'], dog: ['#c8a070', '#5a4434', '#2a2420', '#e8e0d0', '#a87850', '#8a8078'],
    roe: ['#ffffff', '#f0e8e0'], red: ['#ffffff', '#e8e0d8'], boar: ['#ffffff', '#c8c0b8'], duck: ['#ffffff', '#e8dcc8'], crow: ['#ffffff'], heron: ['#ffffff'], stork: ['#ffffff'], hare: ['#ffffff', '#e8dcc8'], fox: ['#ffffff', '#e8d0c0'] };
  const tintOf = k => { const L = TINTS[k] || ['#ffffff']; return L[Math.floor(RND() * L.length)]; };

  const inView = (x, y) => { const V = VIEW(), K = KIT(); if (!V || !V.cam3 || !G) return false; const v = G.V2v || (G.V2v = new K.T3.Vector3()); v.set(x, K.hgt(x, y) + 1, y).project(V.cam3); return v.z < 1 && Math.abs(v.x) < 1.15 && Math.abs(v.y) < 1.15; };
  function spawnTick(dt, h) {
    spawnT -= dt; if (spawnT > 0) return; spawnT = first ? 0 : 0.35;
    const hr = hour(), gr = groundAt(h[0], h[1]);
    // recycle what is far behind, or has flown off
    AN = AN.filter(a => a.hunted || Math.hypot(a.x - h[0], a.y - h[1]) < 200 && a.st !== 'gone');
    const tries = first ? 300 : 7;
    for (let t = 0; t < tries && AN.length < MAXN; t++) {
      let x, y;
      if (gr && RND() < 0.45) { const a = RND() * TAU, d = Math.sqrt(RND()) * gr.r; x = gr.x + Math.cos(a) * d; y = gr.y + Math.sin(a) * d; if (Math.hypot(x - h[0], y - h[1]) < (first ? 20 : 45)) continue; }
      else { const a = RND() * TAU, d = (first ? 22 : 32) + RND() * (first ? 125 : 118); x = h[0] + Math.cos(a) * d; y = h[1] + Math.sin(a) * d; }
      if (!first && inView(x, y)) continue;                                       // nothing appears before the player's eyes
      const f = place(x, y); if (f.g === 1) continue;
      if (gr && Math.hypot(x - gr.x, y - gr.y) < gr.r + 30) f.boost = gr.kind;
      let tot = 0; const ws = [];
      for (const k of KINDS) { if (count(k) >= SP[k].cap + (f.boost === k ? 3 : 0)) continue; let w = weight(k, f, hr); if (f.boost === k) w *= 4; if (w > 0) { ws.push([k, w]); tot += w; } }
      // most samples find nothing; the chance keeps the density even (about one beast per 1500 m² of good ground)
      if (!tot || RND() > Math.min(1, tot * 0.35)) continue;
      let u = RND() * tot; for (const [k, w] of ws) { u -= w; if (u <= 0) { spawnAt(x, y, k, f); break; } }
    }
    first = false;
  }

  // the threats: the column's head and centre, and the hunters (to every beast but the one they stalk)
  function threats() {
    const out = [], W = WD(), h = W.head(), c = IL() && IL().state && IL().state.col, moving = !!(c && c.mode !== 'halt' && c.v > 0);
    out.push([h[0], h[1], moving ? 1 : 0.6]);
    const K = KIT(); if (K && K.watch) out.push([K.watch.x, K.watch.y, moving ? 1 : 0.6]);
    if (HUNT) for (const m of HUNT.men) out.push([m.x, m.y, 0.8, 1]);
    return out;
  }
  function stepTo(a, tx, ty, sp, dt, turnR) {
    const dx = tx - a.x, dy = ty - a.y, d = Math.hypot(dx, dy); if (d < 0.05) return d;
    const want = Math.atan2(dy, dx), turn = wrapA(want - a.h);
    a.h += clamp(turn, -dt * turnR, dt * turnR);                                   // it turns before it walks: nothing walks sideways
    if (Math.abs(turn) > 0.6) return d;
    const st = Math.min(d, sp * dt), nx = a.x + Math.cos(a.h) * st, ny = a.y + Math.sin(a.h) * st;
    if (!SP[a.k].bird || a.z < 0.5) { if (!passable(a, nx, ny)) { a.blk = (a.blk || 0) + dt; if (a.blk > 0.6) { a.blk = 0; a.tx = null; } return d; } }
    a.x = nx; a.y = ny; a.ph += st / (SP[a.k].bird ? 0.12 : 0.5 * (SP[a.k].hip || 0.4) * a.sc) * 1.0;
    return d - st;
  }
  function animalTick(dt) {
    const TH = threats(), hr = hour();
    for (const a of AN) {
      const S = SP[a.k];
      a.mv = 0;
      if (a.st === 'dead') { a.fl = Math.min(1, a.fl + dt * 3); continue; }
      if (a.st === 'fly') {                                                          // birds: rise and fly off, then are recycled
        a.z = Math.min(S.alt, a.z + dt * 3); const sp = S.run; a.x += Math.cos(a.h) * sp * dt; a.y += Math.sin(a.h) * sp * dt; a.ph += dt * S.flap; a.fly = (a.fly || 0) + sp * dt;
        if (a.fly > 110) a.st = 'gone'; continue;
      }
      // the nearest threat
      let th = null;
      for (const q of TH) { if (q[3] && a.hunted) continue; const d = Math.hypot(q[0] - a.x, q[1] - a.y); if (!th || d / q[2] < th.d / th.q[2]) th = { q, d }; }
      const fleeR = S.flee ? S.flee * th.q[2] * (hr >= 21 || hr < 5 ? 0.8 : 1) : 0;
      if (S.flee && !a.hunted && th.d < fleeR && a.st !== 'flee') {
        alarmCall(a);
        if (S.bird) { a.st = 'fly'; a.h = Math.atan2(a.y - th.q[1], a.x - th.q[0]) + (RND() - 0.5) * 0.8; a.z = Math.max(a.z, 0.05); a.fly = 0; continue; }
        a.st = 'flee'; const ang = Math.atan2(a.y - th.q[1], a.x - th.q[0]) + (RND() - 0.5) * 0.7, L = 45 + RND() * 30;
        a.tx = a.x + Math.cos(ang) * L; a.ty = a.y + Math.sin(ang) * L; a.ft = 9; a.zig = 0;
      }
      if (a.st === 'flee') {
        a.ft -= dt; if (S.hop) { a.zig -= dt; if (a.zig < 0) { a.zig = 0.5 + RND() * 0.6; a.h += (RND() - 0.5) * 1.2; } }   // the hare zigzags
        const left = stepTo(a, a.tx, a.ty, S.run, dt, 7); a.mv = 2;
        if (a.tx === null || left < 0.5 || a.ft < 0) { a.st = 'idle'; a.x0 = a.x; a.y0 = a.y; a.wait = 2 + RND() * 4; a.tx = null; }
        continue;
      }
      // the dogs come to see the soldiers, and go home when they have passed
      if (S.dog && th.d < 28 && !th.q[3]) {
        a.look = Math.min(1, a.look + dt);
        if (th.d > 6) { stepTo(a, th.q[0], th.q[1], S.run, dt, 5); a.mv = 2; }
        else a.h += clamp(wrapA(Math.atan2(th.q[1] - a.y, th.q[0] - a.x) - a.h), -dt * 3, dt * 3);
        continue;
      }
      // the farm beasts and the calm wild ones look at the column when it passes near
      const look = !S.bird && th.d < (S.flee ? fleeR * 1.6 : 22) && !th.q[3];
      a.look = clamp(a.look + (look ? dt * 1.5 : -dt), 0, 1);
      if (look && a.wait > 0) { a.wait = Math.max(a.wait, 1.5); a.h += clamp(wrapA(Math.atan2(th.q[1] - a.y, th.q[0] - a.x) - a.h), -dt * 1.2, dt * 1.2); a.gr += dt; continue; }
      if (a.hunted) { a.gr += dt; continue; }
      if (a.wait > 0) { a.wait -= dt; a.gr += dt; continue; }
      if (a.tx == null) { const ang = RND() * TAU, d = RND() * (S.farm ? 5 : S.bird ? 3 : 7); a.tx = a.x0 + Math.cos(ang) * d; a.ty = a.y0 + Math.sin(ang) * d; if (!passable(a, a.tx, a.ty)) { a.tx = null; a.wait = 1; continue; } }
      const left = stepTo(a, a.tx, a.ty, S.walk, dt, 2.2); a.mv = 1;
      if (a.tx === null || left < 0.08) { a.tx = null; a.wait = 2 + RND() * (S.bird ? 3 : 8); }
    }
  }

  // ---------- drawing the animals ----------
  function draw() {
    const g = G; if (!g) return;
    const { M, M2, Q, E, V, S, C, hgt } = g;
    for (const k of KINDS) g.body[k].count = 0;
    let nl = 0, nw = 0;
    for (const a of AN) {
      const Sp = SP[a.k], mesh = g.body[a.k]; if (mesh.count >= mesh.instanceMatrix.count) continue;
      const run = a.mv === 2, walk = a.mv === 1, gy = hgt(a.x, a.y);
      let bob = 0, pitch = 0, roll = 0;
      if (Sp.hop && a.mv) { const s = Math.abs(Math.sin(a.ph * 0.5)); bob = s * (run ? 0.35 : 0.08); pitch = Math.cos(a.ph * 0.5) * (run ? 0.25 : 0.1); }
      else if (Sp.bird) { if (a.st === 'fly') { bob = a.z + Math.sin(a.ph * 0.5) * 0.08; pitch = Math.min(0.25, a.z * 0.05); } else if (Sp.water) bob = Math.sin(T * 1.7 + a.id) * 0.02 - 0.02; else if (walk) bob = Math.abs(Math.sin(a.ph)) * 0.02; }
      else if (run) { bob = Math.abs(Math.sin(a.ph)) * 0.09 * a.sc; pitch = Math.sin(a.ph) * 0.08; }
      else if (walk) bob = Math.abs(Math.sin(a.ph)) * 0.025 * a.sc;
      if (!a.mv && a.st === 'idle' && !a.look && !Sp.dog) pitch = -Math.max(0, Math.sin(a.gr * (Sp.bird ? 3 : 0.6))) * (Sp.bird ? 0.5 : 0.18);   // grazing, pecking
      if (a.st === 'dead') { roll = a.fl * 1.45; bob = a.fl * (Sp.hip || 0.3) * 0.25 * a.sc - (Sp.hip ? 0 : 0); }
      E.set(roll, -a.h, pitch); Q.setFromEuler(E);
      M.compose(V.set(a.x, gy + bob, a.y), Q, S.set(a.sc, a.sc, a.sc));
      mesh.setMatrixAt(mesh.count, M); mesh.setColorAt(mesh.count++, C.set(a.tint));
      if (Sp.legs) {                                                                  // the legs swing in diagonal pairs
        const amp = run ? 0.75 : walk ? 0.38 : 0, sw = Math.sin(a.ph) * amp;
        const lc = Sp.dog ? C.set(a.tint) : C.set(Sp.lc);
        for (let i = 0; i < 4; i++) {
          const [hx, hz] = Sp.legs[i], s = a.st === 'dead' ? 0.3 : (i === 0 || i === 3 ? sw : -sw);
          M2.compose(V.set(hx, Sp.hip, hz), Q.setFromEuler(E.set(0, 0, s)), S.set(Sp.lw, Sp.len, Sp.lw));
          g.legs.setMatrixAt(nl, M2.premultiply(M)); g.legs.setColorAt(nl++, lc);
        }
      }
      if (Sp.wing && a.st === 'fly') {                                               // the wings beat in flight
        const f = Math.sin(a.ph * 2) * (a.k === 'stork' || a.k === 'heron' ? 0.55 : 0.85), y = a.k === 'heron' || a.k === 'stork' ? 0.95 : a.k === 'duck' ? 0.16 : 0.17;
        C.set(Sp.wing[1]);
        for (const sd of [1, -1]) {
          M2.compose(V.set(0, y, 0.06 * sd), Q.setFromEuler(E.set(-f * sd, 0, 0)), S.set(Sp.wing[0], 1, Sp.wing[0] * sd));
          g.wings.setMatrixAt(nw, M2.premultiply(M)); g.wings.setColorAt(nw++, C);
        }
      }
    }
    for (const k of KINDS) { const m = g.body[k]; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    g.legs.count = nl; g.legs.instanceMatrix.needsUpdate = true; if (g.legs.instanceColor) g.legs.instanceColor.needsUpdate = true;
    g.wings.count = nw; g.wings.instanceMatrix.needsUpdate = true; if (g.wings.instanceColor) g.wings.instanceColor.needsUpdate = true;
  }

  // ---------- the plants: chunks of CH metres round the head ----------
  const CH = 40, CR = 3;                       // a square of 7 x 7 chunks (280 m) round the head
  let CHUNKS = new Map(), want = [], cKey = null, dirty = false;
  function genChunk(ci, cj) {
    const x0 = ci * CH, y0 = cj * CH, x1 = x0 + CH, y1 = y0 + CH, r = rng(hashN(ci + 7919, cj + 104729)), out = {};
    const g = G, M = g.M, Q = g.Q, V = g.V, S = g.S, hgt = g.hgt;
    const inC = (x, y) => x >= x0 && x < x1 && y >= y0 && y < y1;
    const CL = window.V3D_KIT && V3D_KIT.clear;
    const add = (k, x, y, s, yaw, dy = 0) => { if (CL && CL.at && k !== 'nest' && k !== 'stork' && CL.at(x, y, 1.2)) return; (out[k] || (out[k] = [])).push(M.compose(V.set(x, hgt(x, y) + dy, y), Q.setFromAxisAngle(V2.set(0, 1, 0), yaw), S.set(s, s, s)).clone()); };
    const reg = (x, y) => (window.V3D_BIOMES && V3D_BIOMES.active() ? V3D_BIOMES.name(x, y) : 'bocage');
    const okLand = (x, y) => { const c = gridAt(x, y); return (c === 0 || c === 5 || c === 4) && roadClear(x, y) && !townAt(x, y, 2); };
    // walk a line every `step` metres; f(x, y, nx, ny) at each point inside this chunk (n: the line's unit normal)
    const walkLine = (P, step, f, closed) => {
      const n = P.length, segs = closed ? n : n - 1; let carry = r() * step;
      for (let i = 0; i < segs; i++) { const a = P[i], b = P[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.01) continue; const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
        let t = carry; while (t < L) { const x = a[0] + ux * t, y = a[1] + uy * t; if (x > x0 - 4 && x < x1 + 4 && y > y0 - 4 && y < y1 + 4) f(x, y, -uy, ux); t += step; } carry = t - L; }
    };
    for (const o of query(x0, y0, x1, y1)) {
      if (o.t === 'hedge') {                                                         // brambles, wild roses and nettles along the hedges
        walkLine(o.P, o.fence ? 5 : 2.6, (x, y, nx, ny) => {
          if (r() > (o.fence ? 0.4 : 0.6)) return; const sd = r() < 0.5 ? -1 : 1, off = 1.0 + r() * 0.6, px = x + nx * off * sd, py = y + ny * off * sd;
          if (!inC(px, py) || !okLand(px, py) || gridAt(px, py) === 5 && r() < 0.5) return;
          const rg = reg(px, py), u = r(), rose = rg === 'bocage' || rg === 'flanders' ? 0.32 : 0.18;
          add(u < 0.48 ? 'bramble' : u < 0.48 + rose ? 'rose' : 'nettle', px, py, 0.75 + r() * 0.5, r() * TAU);
        });
      } else if (o.t === 'wood') {                                                   // bracken and bushes at the edges of the woods
        walkLine(o.P, 3.5, (x, y, nx, ny) => {
          if (r() > 0.65) return; const rg = reg(x, y), sd = inPoly(o.P, x + nx * 2, y + ny * 2) ? -1 : 1, off = (r() < 0.6 ? 1 + r() * 3 : -(1 + r() * 5)), px = x + nx * off * sd, py = y + ny * off * sd;
          if (!inC(px, py) || !okLand(px, py)) return;
          const u = r(), br = rg === 'ardennes' ? 0.6 : rg === 'brabant' || rg === 'marsh' ? 0.2 : 0.42;
          add(u < br ? 'bracken' : u < br + 0.3 ? 'shrub' : 'bramble', px, py, 0.8 + r() * 0.6, r() * TAU);
        }, true);
      } else if (o.t === 'river' || o.t === 'pond') {                                // reed beds on the banks
        walkLine(o.P, 2.4, (x, y, nx, ny) => {
          const rg = reg(x, y), p = rg === 'marsh' ? 0.75 : rg === 'valley' || rg === 'flanders' ? 0.5 : 0.35; if (r() > p) return;
          const sd = r() < 0.5 ? -1 : 1, off = o.t === 'river' ? o.w / 2 + 0.1 + r() * 1.2 : (inPoly(o.P, x + nx, y + ny) ? -1 : 1) * sd * (r() * 1.6 - 0.4), px = x + nx * off * (o.t === 'river' ? sd : 1), py = y + ny * off * (o.t === 'river' ? sd : 1);
          if (!inC(px, py) || !roadClear(px, py, 2) || townAt(px, py, -4)) return; const c = gridAt(px, py); if (c === 3 || c === 1) return;
          add('reeds', px, py, 0.8 + r() * 0.5, r() * TAU, c === 2 ? -0.15 : 0);
        }, o.t === 'pond');
      } else if (o.t === 'field') {
        const rg = reg(o.bb[0] / 2 + o.bb[2] / 2, o.bb[1] / 2 + o.bb[3] / 2);
        if (o.kind === 'arable') {                                                   // poppies, cornflowers and thistles at the margins of the crops
          const pp = rg === 'brabant' ? 0.36 : rg === 'flanders' ? 0.3 : 0.2, cf = rg === 'brabant' ? 0.22 : 0.14;
          walkLine(o.P, 1.9, (x, y, nx, ny) => {
            const u = r(); if (u > pp + cf + 0.08) return; const sd = inPoly(o.P, x + nx * 0.8, y + ny * 0.8) ? 1 : -1, off = 0.5 + r() * 0.9, px = x + nx * off * sd, py = y + ny * off * sd;
            if (!inC(px, py) || !okLand(px, py)) return;
            add(u < pp ? 'poppies' : u < pp + cf ? 'cornfl' : 'thistle', px, py, 0.8 + r() * 0.5, r() * TAU);
          }, true);
        } else if (o.kind === 'meadow' || o.kind === 'marsh') {                     // thistles and daisies in the meadows
          const n = Math.round(CH * CH / (o.kind === 'marsh' ? 120 : 60));
          for (let i = 0; i < n; i++) { const px = x0 + r() * CH, py = y0 + r() * CH; if (!inPoly(o.P, px, py) || !okLand(px, py)) continue; const u = r();
            add(u < 0.35 ? 'thistle' : u < 0.8 ? 'daisies' : o.kind === 'marsh' ? 'reeds' : 'nettle', px, py, 0.7 + r() * 0.5, r() * TAU); }
        } else if (o.kind === 'orchard') {                                           // the orchards' fruit trees, in rows
          const b = o.bb, sp = 5.2, pear = hashN(b[0] | 0, b[1] | 0) % 3 === 0;
          for (let y = Math.ceil(Math.max(b[1], y0) / sp) * sp; y < Math.min(b[3], y1); y += sp) for (let x = Math.ceil(Math.max(b[0], x0) / sp) * sp; x < Math.min(b[2], x1); x += sp) {
            const px = x + (r() - 0.5) * 1.2, py = y + (r() - 0.5) * 1.2; if (!inC(px, py) || !inPoly(o.P, px, py) || r() < 0.1) continue;
            if (!roadClear(px, py, 2.5) || gridAt(px, py) === 3) continue;
            add(pear && r() < 0.7 ? 'pear' : 'apple', px, py, 0.85 + r() * 0.3, r() * TAU);
          }
        }
      } else if (o.t === 'house' && inC(o.x, o.y) && o.kind !== 'church' && o.kind !== 'ruin') {   // a stork's nest on some roofs of Flanders and of the marsh
        const rg = reg(o.x, o.y); if ((rg !== 'flanders' && rg !== 'marsh') || hashN(o.x * 10 | 0, o.y * 10 | 0) % 100 > 26) continue;
        // houses3d.js says where on the ridge (world x, y and the height of the nest's underside), or that this roof
        // has no room for one (a short hipped ridge with its chimney, a cupola): then no nest
        const NS = window.V3D_HOUSES && V3D_HOUSES.nest ? V3D_HOUSES.nest(o) : null, yaw = r() * TAU, ys = r() * TAU;   // (drawn either way: the chunk's other plants keep their places)
        if (!NS || NS.base == null) continue;
        const dy = NS.base - hgt(NS.x, NS.y);
        add('nest', NS.x, NS.y, 1, yaw, dy);
        add('stork', NS.x, NS.y, 1, ys, dy + 0.27);                              // standing on the nest's floor (0.28 m up)
      }
    }
    // open ground: a few bushes and wild flowers
    for (let i = 0; i < 14; i++) { const px = x0 + r() * CH, py = y0 + r() * CH; if (gridAt(px, py) !== 0 || !roadClear(px, py, 2) || townAt(px, py, 4)) continue; const u = r();
      if (u < 0.28) add('shrub', px, py, 0.6 + r() * 0.6, r() * TAU); else if (u < 0.55) add('daisies', px, py, 0.8 + r() * 0.4, r() * TAU); else if (u < 0.7) add('thistle', px, py, 0.7 + r() * 0.4, r() * TAU); }
    const res = {}; for (const k in out) { const A = new Float32Array(out[k].length * 16); out[k].forEach((m, i) => A.set(m.elements, i * 16)); res[k] = A; }
    return res;
  }
  let V2 = null;
  let plantGen = -1;
  function plantTick(h) {
    // (owner, 16 December 2026: «arbustos flotants» at the camp of the 9e) the chunks take their heights from hgt() when
    // they are made: made before the world (and its relief, terrain.js) was built they stood up to 6 m above the drawn
    // ground. So none is made before a world is built, and every chunk is made again after each new world.
    const CL = window.V3D_KIT && V3D_KIT.clear;
    if (CL && 'gen' in CL) { if (!CL.gen) return; const v = CL.gen + ':' + CL.ver; if (v !== plantGen) { plantGen = v; CHUNKS.clear(); cKey = null; } }   // and after each change of the claimed ground (a camp pitched)
    const ci = Math.floor(h[0] / CH), cj = Math.floor(h[1] / CH), key = ci + ',' + cj;
    if (key !== cKey) { cKey = key; want = []; for (let j = -CR; j <= CR; j++) for (let i = -CR; i <= CR; i++) want.push([ci + i, cj + j, i * i + j * j]); want.sort((a, b) => a[2] - b[2]); dirty = true; }
    let built = 0; const t0 = performance.now();
    for (const [i, j] of want) { const k = i + ',' + j; if (CHUNKS.has(k)) continue; if (built >= 3 || performance.now() - t0 > 6) break; CHUNKS.set(k, genChunk(i, j)); built++; dirty = true; }
    if (!dirty) return;
    dirty = false;
    const keep = new Set(want.map(([i, j]) => i + ',' + j));
    for (const k of [...CHUNKS.keys()]) if (!keep.has(k) && CHUNKS.size > 90) CHUNKS.delete(k);
    for (const kind in G.plants) {
      const m = G.plants[kind], A = m.instanceMatrix.array, cap = m.instanceMatrix.count; let n = 0;
      for (const k of keep) { const c = CHUNKS.get(k); const a = c && c[kind]; if (!a) continue; const q = Math.min(a.length / 16, cap - n); if (q <= 0) break; A.set(q * 16 === a.length ? a : a.subarray(0, q * 16), n * 16); n += q; }
      m.count = n; m.instanceMatrix.needsUpdate = true;
    }
  }

  // ---------- hunting ----------
  let HUNT = null;
  const say = (t, ms = 6000) => { const I = IL(); if (I && I.sayNow) I.sayNow('biberon', t, ms); };
  const isGame = a => a && SP[a.k].game && a.st === 'idle' && !a.hunted;
  function nearGame(x, y, r) { let best = null; for (const a of AN) if (isGame(a)) { const d = Math.hypot(a.x - x, a.y - y); if (d < r && (!best || d < best.d)) best = { a, d }; } return best; }
  function menNames() {
    const W = WD().state(), L = (WD().men ? WD().men() : []).filter((m, i) => i >= 2 && !(m.w > W.day));
    const pick = () => { const i = Math.floor(RND() * L.length); const m = L.splice(i, 1)[0]; return m ? m.n.split(' ').pop() : 'Lefon'; };
    return [pick(), pick()];
  }
  function hunt(o) {
    if (HUNT) { say(tr('Els caçadors encara són fora. Esperem que tornin.'), 4000); return false; }
    let a = o && (o.a || (SP[o.k] && o));
    if (!a && o && o.kind) { const g = nearGame(o.x, o.y, (o.r || 60) + 30); a = g && g.a; }
    if (!a || !isGame(a)) return false;
    const c = CO(), mem = (c && c.members || []).filter(m => m.alive !== false); if (!mem.length) return false;
    // they step out from the file nearest the beast
    let best = null; for (const m of mem) { const d = Math.hypot(m.x - a.x, m.y - a.y); if (!best || d < best.d) best = { m, d }; }
    const ang = Math.atan2(a.y - best.m.y, a.x - best.m.x), nm = menNames();
    const men = [0, 1].map(i => { const px = best.m.x + Math.cos(ang) * 1.4 - Math.sin(ang) * (i ? 1 : -1) * 0.9, py = best.m.y + Math.sin(ang) * 1.4 + Math.cos(ang) * (i ? 1 : -1) * 0.9;
      return { uni: 'fr', x: px, y: py, h: ang, name: nm[i], on: true }; });
    { const L = LV(); if (L && Array.isArray(L.civils)) for (const m of men) L.civils.push(m); }
    a.hunted = true; a.st = 'idle'; a.tx = null;
    HUNT = { a, men, ph: 'out', t: 0 };
    say(tr(GO[a.k]).replace('%1', nm[0]).replace('%2', nm[1]), 6500);
    window.SFX && SFX.click && SFX.click();
    return true;
  }
  const dropMen = () => { const C = LV() && LV().civils; if (C && HUNT) for (const m of HUNT.men) { const i = C.indexOf(m); if (i >= 0) C.splice(i, 1); } };
  // a hunter's step: he turns before he walks (a soldier faces the way he walks); round water, houses and the map's edge
  // by a detour of a few metres to the freer side
  const manFree = (x, y) => { const c = gridAt(x, y); return c !== 1 && c !== 2 && c !== 3; };
  function manStep(m, tx, ty, sp, dt) {
    const x0 = m.x, y0 = m.y, d = manStep_(m, tx, ty, sp, dt);
    m.still = Math.hypot(m.x - x0, m.y - y0) > 1e-3 ? 0 : (m.still || 0) + dt;     // how long he has not moved (blocked)
    return d;
  }
  function manStep_(m, tx, ty, sp, dt) {
    const d0 = Math.hypot(tx - m.x, ty - m.y); if (d0 < 0.3) { m.det = null; return d0; }
    if (m.det) { m.detT -= dt; if (m.detT < 0 || Math.hypot(m.det[0] - m.x, m.det[1] - m.y) < 0.4) m.det = null; }
    const gx = m.det ? m.det[0] : tx, gy = m.det ? m.det[1] : ty;
    const turn = wrapA(Math.atan2(gy - m.y, gx - m.x) - m.h);
    m.h += clamp(turn, -dt * 4, dt * 4); if (Math.abs(turn) > 0.5) return d0;
    const st = Math.min(Math.hypot(gx - m.x, gy - m.y), sp * dt), nx = m.x + Math.cos(m.h) * st, ny = m.y + Math.sin(m.h) * st;
    if (!manFree(nx, ny)) {
      if (!m.det) for (const a of [1.1, -1.1, 1.9, -1.9, 2.6, -2.6]) { const px = m.x + Math.cos(m.h + a) * 4, py = m.y + Math.sin(m.h + a) * 4; if (manFree(px, py) && manFree(m.x + Math.cos(m.h + a) * 2, m.y + Math.sin(m.h + a) * 2)) { m.det = [px, py]; m.detT = 4; break; } }
      else m.det = null;
      return d0;
    }
    m.x = nx; m.y = ny; return Math.hypot(tx - m.x, ty - m.y);
  }
  function huntTick(dt) {
    const H = HUNT; if (!H) return; H.t += dt;
    const a = H.a, Sp = SP[a.k], c = CO(), mem = (c && c.members || []).filter(m => m.alive !== false);
    if (H.ph === 'out') {
      // the stalking places: Sp.stalk metres short of the beast, on the side they come from, side by side (set again
      // only if the beast moves)
      if (!H.sp || Math.hypot(a.x - H.ax, a.y - H.ay) > 3) {
        const m0 = H.men[0], ang = Math.atan2(a.y - m0.y, a.x - m0.x), st = Math.min(Sp.stalk, Math.max(6, Math.hypot(a.x - m0.x, a.y - m0.y) - 2));
        H.ax = a.x; H.ay = a.y; H.sp = [0, 1].map(i => [a.x - Math.cos(ang) * st - Math.sin(ang) * (i ? 1 : -1) * 1.3, a.y - Math.sin(ang) * st + Math.cos(ang) * (i ? 1 : -1) * 1.3]);
      }
      let all = true;
      H.men.forEach((m, i) => { const d = manStep(m, H.sp[i][0], H.sp[i][1], 1.9, dt); if (d > 1 && !(m.still > 2.5 && d < 12)) all = false; });
      if (a.st === 'gone' || a.st === 'fly' || a.st === 'flee') { H.ph = 'back'; a.hunted = false; say(tr('La bèstia els ha sentit i ha fugit. Els homes tornen amb les mans buides.'), 5000); return; }
      if (all || H.t > 45) { H.ph = 'aim'; H.t = 0; }
    } else if (H.ph === 'aim') {
      for (const m of H.men) m.h += clamp(wrapA(Math.atan2(a.y - m.y, a.x - m.x) - m.h), -dt * 3, dt * 3);
      if (H.t > 1.8) {
        H.ph = 'shot'; H.t = 0;
        const sh = H.men[0], ang = Math.atan2(a.y - sh.y, a.x - sh.x);
        try { if (typeof SFX !== 'undefined' && SFX.shot) SFX.shot(0); if (typeof FX !== 'undefined') FX.push({ k: 'shot', x: sh.x + Math.cos(ang) * 1.25, y: sh.y + Math.sin(ang) * 1.25, a: ang, t: 0 }); } catch (e) {}
        const S = WD().state().stats, hr = hour(), A = window.COMPANY && COMPANY.agg ? COMPANY.agg() : null, fat = A ? A.fat : S.fat;
        const p = Sp.game[0] * (1 - clamp(fat, 0, 100) / 250) * (hr >= 21 || hr < 5 ? 0.55 : 1) * (Math.hypot(a.x - sh.x, a.y - sh.y) > Sp.stalk + 8 ? 0.6 : 1);
        H.ok = RND() < p;
        // a shot near a village: the people do not like it (a lord's game, before; now the nation's, but still theirs)
        const nt = nearTown(a.x, a.y, 160);
        if (nt) { S.mor = clamp(S.mor - 2, 0, 100); setTimeout(() => WD().toast(tr('Trets a prop de') + ' <b>' + tr(nt.p.name) + '</b>: ' + tr('la gent del poble no ho veu bé. Moral −2.'), 5000), 1800); }
        if (H.ok) { a.st = 'dead'; a.fl = 0; say(tr(a.k === 'duck' ? 'Bon tret! Un ànec cau a l\'aigua; els altres han fugit.' : 'Tret net! Avui hi haurà carn a l\'olla de la companyia.'), 5000);
          if (a.k === 'duck') for (const b of AN) if (b !== a && b.k === 'duck' && Math.hypot(b.x - a.x, b.y - a.y) < 30) { b.st = 'fly'; b.h = RND() * TAU; b.fly = 0; } }
        else { a.hunted = false; a.st = 'idle'; a.wait = 0;
          if (Sp.bird) { a.st = 'fly'; a.h = ang + (RND() - 0.5); a.fly = 0; } else { a.st = 'flee'; const fa = ang + (RND() - 0.5) * 0.8; a.tx = a.x + Math.cos(fa) * 70; a.ty = a.y + Math.sin(fa) * 70; a.ft = 10; a.zig = 0; }
          say(tr(MISS[a.k]), 5000); }
        WD().save();
      }
    } else if (H.ph === 'shot') {
      if (H.t < 1.2) return;
      if (!H.ok) { H.ph = 'back'; return; }
      let one = false; H.men.forEach((m, i) => { const d = manStep(m, a.x + (i ? 0.8 : -0.8), a.y + (i ? 0.6 : -0.6), 2.2, dt); if (d < 1.4 || m.still > 2 && d < 10) one = true; });
      if (one || H.t > 30) {
        let k = 0; for (const [id, n] of Sp.game[1]) { if (window.ITEMS) { ITEMS.add(id, n); setTimeout(() => ITEMS.toast(id, n, tr('Caça')), 600 * k++); } }
        window.SFX && SFX.ding && SFX.ding();
        a.st = 'gone'; a.hunted = false; H.ph = 'back'; H.t = 0; WD().save();
      }
    } else if (H.ph === 'back') {
      if (!mem.length) { dropMen(); HUNT = null; return; }
      let best = null; for (const m of mem) { const d = Math.hypot(m.x - H.men[0].x, m.y - H.men[0].y); if (!best || d < best.d) best = { m, d }; }
      let home = true; H.men.forEach(m => { const d = manStep(m, best.m.x, best.m.y, 2.8, dt); if (d > 1.6 && !(m.still > 3 && d < 12)) home = false; });
      if (home || H.t > 90 || best.d > 220) { dropMen(); if (a.hunted) a.hunted = false; HUNT = null; }
    }
  }

  // ---------- the spot provider for world.js ----------
  const kName = a => tr(SP[a.k].name);
  WD() && WD().spot({
    feat: 'hunting',
    // asleep (world.js, piece C): once the things by the road are awake, the first game near the column, spotted by Lefon
    wake(t) { if (!WD().feat('items')) return null; const g = nearGame(t[0], t[1], 45); return g ? { names: ['hunting'], beast: SP[g.a.k].name } : null; },
    near(t) { if (HUNT) return null; const g = nearGame(t[0], t[1], 45); return g ? { x: g.a.x, y: g.a.y, d: g.d + 6, k: 'hunt', a: g.a } : null; },
    act(o) { hunt(o); },
    hint(o) { return '<b>' + kName(o.a) + '</b>, ' + Math.round(o.d - 6) + ' m: ' + tr('fes <b>Halte</b> i prem <b>E</b>: «Enviar caçadors».'); },
    icons(t) {
      const out = [], seen = [];                                                    // one mark per group (a flock of ducks, a sow and her young)
      for (const a of AN) if ((isGame(a) || HUNT && HUNT.a === a && a.st !== 'gone') && Math.abs(a.x - t[0]) < 70 && Math.abs(a.y - t[1]) < 70) {
        if (seen.some(b => b.k === a.k && Math.hypot(b.x - a.x, b.y - a.y) < 9)) continue; seen.push(a);
        out.push([a.x, a.y, SP[a.k].h * a.sc + 0.4, 'hunt', HUNT && HUNT.a === a ? '' : kName(a)]);
      }
      return out;
    },
    clicks(t) { const out = []; for (const a of AN) if (isGame(a) && Math.hypot(a.x - t[0], a.y - t[1]) < 90) out.push({ x: a.x, y: a.y, name: kName(a), h: SP[a.k].h * a.sc }); return out; },
    map(ico, seenAt) { const S = WS().seen; for (const g of grounds()) if (S[g.id]) ico(g.x, g.y, 'hunt', null, 16, tr(g.name)); },
    compass(t) {
      const S = WS().seen, out = [], P = PIC();
      for (const g of grounds()) if (S[g.id]) { const d = Math.hypot(g.x - t[0], g.y - t[1]); if (d < 500 && d > g.r) out.push(['p', P ? P.svg('hunt', 16) : '◆', Math.atan2(g.y - t[1], g.x - t[0]), d]); }
      return out;
    }
  });

  // ---------- the hooks ----------
  // ---------- the calls (14 December 2026) ----------
  // Every beast near the column calls now and then, and the wild ones give an alarm call when they flee or fly off.
  // Positional: a gain by the distance from the column's head (fall), a stereo pan by the camera's right, and a lowpass
  // that dulls a far call. Day and night: the day birds (day:) are silent at night, the fox calls only at dusk and at
  // night, the boar more at night (night:), the farm beasts little at night. Light: at most CALL_MAX voices at once (2 on
  // a preset without shadows, the lowest), a per-species pause, one look at the pool every 0.25 s. Sound: everything
  // goes through the sound effects' master gain (SFX.graph(), index.html), so the switch and the volume of Configuració →
  // Àudio and «?mute=1» apply; with the sound off nothing is built. The duck, the heron and the dog use the ambience's
  // files in audio/amb/ when they are there; every other call (and those three without their file) is synthesised.
  // rate: the mean seconds between one beast's calls when the column is near (0: no idle call); g: its level;
  // alarm: the chance of an alarm call when it flees (a group calls once: the species pause).
  const CALL = {
    roe:   { rate: 140, g: 0.55, alarm: 0.8 },  red: { rate: 160, g: 0.7, alarm: 0.7 },  boar: { rate: 45, g: 0.6, alarm: 0.9 },
    hare:  { rate: 0, g: 0, alarm: 0 },          fox: { rate: 90, g: 0.5, alarm: 0.4 },  duck: { rate: 40, g: 0.5, alarm: 1, file: 'duck' },
    heron: { rate: 110, g: 0.55, alarm: 0.9, file: 'heron' }, crow: { rate: 30, g: 0.45, alarm: 1 }, stork: { rate: 70, g: 0.5, alarm: 0.5 },
    pig:   { rate: 35, g: 0.5, alarm: 0 },       goat: { rate: 45, g: 0.5, alarm: 0 },   dog: { rate: 14, g: 0.55, alarm: 0, file: 'dog' }
  };
  const CALL_MAX = 3, CALL_NEAR = 22, CALL_FAR = 95;
  const CS = { t: 0, A: null, until: [], pause: {}, files: {}, log: { idle: 0, alarm: 0, file: 0, synth: 0, capped: 0, by: {} } };
  function cgraph() {                                                              // the calls' bus on the master gain (null while the sound is off)
    if (typeof SFX === 'undefined' || !SFX.graph) return null;
    const g = SFX.graph(); if (!g) return null;
    if (CS.A && CS.A.ac === g.ac) return CS.A;
    const bus = g.ac.createGain(); bus.gain.value = 0.6; bus.connect(g.master);
    return (CS.A = { ac: g.ac, noise: g.noise, bus });
  }
  function cfile(id) {                                                             // a file of audio/amb/, fetched once (null until it is there)
    const F = CS.files[id]; if (F) return F.buf || null;
    const E = CS.files[id] = { buf: null }, ac = CS.A.ac;
    (async () => { for (const ext of ['.ogg', '.mp3']) { try { const r = await fetch('audio/amb/' + id + ext); if (!r.ok) return; E.buf = await ac.decodeAudioData(await r.arrayBuffer()); return; } catch (e) { /* the .mp3, or nothing */ } } })();
    return null;
  }
  // the synthesis: a burst of filtered noise and a tone with a glide (each node into `o`, the call's outlet)
  const rr = (a, b) => a + RND() * (b - a);
  function cnz(o, t, dur, f, q, gain, at = 0.003) {
    const ac = CS.A.ac, s = ac.createBufferSource(); s.buffer = CS.A.noise;
    const fl = ac.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = q;
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + at); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(o); s.start(t, RND(), dur + 0.05);
  }
  function ctn(o, t, f0, f1, dur, gain, type = 'sawtooth', bp = 0, q = 1.5, vib = 0, vibF = 8, at = 0.008) {
    const ac = CS.A.ac, s = ac.createOscillator(); s.type = type; s.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) s.frequency.exponentialRampToValueAtTime(f1, t + dur);
    if (vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = vibF; lg.gain.value = f0 * vib; l.connect(lg); lg.connect(s.frequency); l.start(t); l.stop(t + dur + 0.05); }
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + at); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let last = s; if (bp) { const fl = ac.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = bp; fl.Q.value = q; s.connect(fl); last = fl; }
    last.connect(g); g.connect(o); s.start(t); s.stop(t + dur + 0.05);
  }
  // each returns its length in seconds; alarm: the call of a beast that flees
  const VOICE = {
    roe(o, t, al) { const n = al ? 2 + (RND() * 3 | 0) : 1 + (RND() * 2 | 0); for (let i = 0; i < n; i++) { const s = t + i * rr(0.7, 1.1), f = rr(330, 400); ctn(o, s, f, f * 0.6, 0.2, 0.22, 'sawtooth', 850, 1.2); cnz(o, s, 0.16, 1200, 0.9, 0.12); } return n; },
    red(o, t, al) {
      if (al) { const f = rr(240, 280); ctn(o, t, f, f * 0.65, 0.24, 0.25, 'sawtooth', 650, 1.2); cnz(o, t, 0.2, 900, 0.9, 0.12); return 0.4; }
      const n = 2 + (RND() * 2 | 0); for (let i = 0; i < n; i++) { const s = t + i * 1.3, f = rr(95, 115); ctn(o, s, f, f * 0.85, 1.05, 0.26, 'sawtooth', 420, 1.0, 0.06, 11, 0.12); cnz(o, s, 1, 500, 0.8, 0.06, 0.1); } return n * 1.3; },
    boar(o, t, al) {
      if (al) { cnz(o, t, 0.3, 700, 1, 0.3, 0.01); const f = rr(380, 460); ctn(o, t + 0.25, f, f * 1.3, 0.35, 0.16, 'sawtooth', 1300, 2); return 0.7; }
      const n = 3 + (RND() * 4 | 0); let s = t; for (let i = 0; i < n; i++) { const f = rr(85, 120); ctn(o, s, f, f * 0.8, 0.13, 0.3, 'sawtooth', 330, 1.3); cnz(o, s, 0.1, 260, 1, 0.12); s += rr(0.18, 0.35); } return s - t; },
    fox(o, t, al) { const n = al ? 1 : 2 + (RND() * 2 | 0); for (let i = 0; i < n; i++) { const s = t + i * rr(0.5, 0.8), f = rr(620, 760); ctn(o, s, f, f * 0.7, 0.28, 0.2, 'sawtooth', 1300, 1.6, 0.05, 30); cnz(o, s, 0.25, 1800, 1, 0.07); } return n * 0.8; },
    duck(o, t, al) { const n = (al ? 5 : 3) + (RND() * 3 | 0), f = rr(260, 320); for (let i = 0; i < n; i++) ctn(o, t + i * (al ? 0.15 : 0.22), f, f * 0.78, 0.14, 0.2 * (1 - i * 0.08), 'sawtooth', 1100, 2.5, 0, 8, 0.006); if (al) for (let i = 0; i < 10; i++) cnz(o, t + 0.1 + i * 0.07, 0.05, 900, 0.7, 0.08); return n * 0.22; },
    heron(o, t) { ctn(o, t, 400, 240, 0.5, 0.26, 'sawtooth', 900, 1.2, 0.12, 55, 0.01); return 0.6; },
    crow(o, t, al) { const n = (al ? 3 : 2) + (RND() * 2 | 0); for (let i = 0; i < n; i++) { const s = t + i * rr(0.4, 0.55), f = rr(560, 680); ctn(o, s, f, f * 0.85, 0.3, 0.2, 'sawtooth', 1250, 2, 0.04, 40); cnz(o, s, 0.28, 1600, 1.2, 0.08, 0.01); } return n * 0.5; },
    stork(o, t, al) { if (al) { for (let i = 0; i < 6; i++) cnz(o, t + i * 0.12, 0.09, 700, 0.6, 0.12, 0.03); return 0.8; }   // the wings' whoosh: a stork is mute
      const n = 14 + (RND() * 10 | 0); let s = t, d = 0.07; for (let i = 0; i < n; i++) { cnz(o, s, 0.02, rr(1300, 1700), 4, 0.3, 0.001); s += d; d *= 0.985; } return s - t; },   // the bill's clatter
    pig(o, t) { const n = 1 + (RND() * 3 | 0); let s = t; for (let i = 0; i < n; i++) { const f = rr(130, 170); ctn(o, s, f, f * 0.75, 0.2, 0.26, 'sawtooth', 520, 1.4); cnz(o, s, 0.16, 400, 1, 0.1); s += rr(0.25, 0.45); } return s - t; },
    goat(o, t) { const f = rr(330, 420); ctn(o, t, f, f * 0.95, 0.65, 0.2, 'sawtooth', 1000, 1.5, 0.1, 9, 0.04); return 0.7; },
    dog(o, t) { const n = 2 + (RND() * 2 | 0), f = rr(320, 480); for (let i = 0; i < n; i++) { const s = t + i * rr(0.28, 0.4); ctn(o, s, f, f * 0.7, 0.15, 0.26, 'sawtooth', 750, 1.5, 0, 8, 0.006); cnz(o, s, 0.12, 900, 1, 0.12); } return n * 0.4; }
  };
  const nightAt = hr => hr >= 21 || hr < 5;
  // how often a beast calls at this hour (0: silent)
  function callRate(a, S, C, hr) {
    if (!C.rate) return 0;
    const night = nightAt(hr), dusk = hr >= 19 || hr < 6;
    if (S.day && night) return 0;
    if (a.k === 'fox') return dusk ? 1 : 0;
    if (a.k === 'red') return dusk ? 1.5 : 0.4;                                    // the stags roar at dusk and at night
    if (S.farm) return night ? 0.25 : 1;
    if (S.night) return night ? S.night : 1;
    if (a.k === 'duck') return night ? 0.4 : 1;
    if (a.k === 'dog') return a.look > 0.2 ? 3 : 0.5;                              // the dogs bark at the soldiers who pass
    return 1;
  }
  const cbusy = now => { CS.until = CS.until.filter(u => u > now); return CS.until.length; };
  const cmax = () => { const V = window.V3D_GFX; return V && V.get && V.get('shadows') === 'off' ? 2 : CALL_MAX; };
  function callOne(a, h, alarm) {
    const C = CALL[a.k], A = cgraph(); if (!A || !C || !C.g) return false;
    const now = A.ac.currentTime, d = Math.hypot(a.x - h[0], a.y - h[1]);
    const g = d >= CALL_FAR ? 0 : C.g / (1 + (d / CALL_NEAR) * (d / CALL_NEAR)) * (1 - d / CALL_FAR);
    if (g < 0.02) return false;
    if (cbusy(now) >= cmax()) { CS.log.capped++; return false; }
    if (now < (CS.pause[a.k] || 0)) return false;
    // the outlet: a lowpass that dulls a far call, the gain, the pan by the camera's right
    const ac = A.ac, o = ac.createGain(); o.gain.value = g;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 9000 / (1 + d / 25); lp.Q.value = 0.5;
    o.connect(lp);
    let pan = 0; const cam = VIEW() && VIEW().cam3;
    if (cam) { const e = cam.matrixWorld.elements; pan = clamp(((a.x - h[0]) * e[0] + (a.y - h[1]) * e[2]) / (d + 6), -0.85, 0.85); }
    if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; lp.connect(p); p.connect(A.bus); } else lp.connect(A.bus);
    const t = now + 0.03, buf = C.file && !alarm ? cfile(C.file) : null;
    let len;
    if (buf) { const s = ac.createBufferSource(); s.buffer = buf; s.playbackRate.value = rr(0.94, 1.06); s.connect(o); s.start(t); len = buf.duration; CS.log.file++; }
    else { len = VOICE[a.k](o, t, alarm); CS.log.synth++; }
    CS.until.push(now + len + 0.1); CS.pause[a.k] = now + len + (alarm ? 1.5 : 3 + RND() * 4);
    CS.log[alarm ? 'alarm' : 'idle']++; CS.log.by[a.k] = (CS.log.by[a.k] || 0) + 1;
    return true;
  }
  // an alarm: when a wild beast starts to flee or to fly off (animalTick)
  function alarmCall(a) { const C = CALL[a.k], h = WD().head(); if (C && C.alarm && RND() < C.alarm) callOne(a, h, true); }
  function callTick(dt, h) {
    CS.t -= dt; if (CS.t > 0) return; CS.t = 0.25;
    if (!cgraph()) return;
    const hr = hour();
    for (const a of AN) {
      if (a.st === 'dead' || a.st === 'gone' || a.st === 'fly' || a.st === 'flee') continue;
      const S = SP[a.k], C = CALL[a.k], d = Math.hypot(a.x - h[0], a.y - h[1]);
      if (!C || d > CALL_FAR * 0.8) continue;
      const k = callRate(a, S, C, hr); if (!k) continue;
      if (RND() < 0.25 * k / C.rate && callOne(a, h, false)) break;               // one new call a look at most
    }
  }

  function clear() {
    if (HUNT) dropMen(); HUNT = null; AN = []; first = true; spawnT = 0; CHUNKS = new Map(); cKey = null; want = []; IX = null; GROUNDS = null;
    if (G) { for (const k in G.plants) G.plants[k].count = 0; for (const k of KINDS) G.body[k].count = 0; G.legs.count = G.wings.count = 0; }
  }
  const H = window.WORLD_HOOKS;
  if (H) {
    const r0 = H.reset; H.reset = function () { r0.apply(this, arguments); clear(); };
    const t0 = H.tick; H.tick = function (dt, h) {
      t0.apply(this, arguments);
      if (!WD().inWorld() || (WD().cardOn && WD().cardOn())) return;
      if (window.WILDLIFE_OFF) { if (G) G.root.visible = false; return; }
      if (!G) { const b0 = performance.now(); if (!build()) return; PERF.build = +(performance.now() - b0).toFixed(1); }
      if (!V2) V2 = new G.T3.Vector3();
      dt = Math.min(dt, 0.1); T += dt;
      const t1 = performance.now();
      spawnTick(dt, h); animalTick(dt); huntTick(dt); draw(); plantTick(h); callTick(dt, h);
      const dt1 = performance.now() - t1; PERF.n++; PERF.ms += dt1; PERF.max = Math.max(PERF.max || 0, dt1);
    };
  }
  const PERF = { n: 0, ms: 0, build: 0 };
  // the layer shows only in the open world
  (function vis() { requestAnimationFrame(vis); if (G) G.root.visible = inWorld() && !window.WILDLIFE_OFF; })();

  window.WILDLIFE = {
    hunt,
    near: (x, y, r) => AN.filter(a => a.st !== 'gone' && Math.hypot(a.x - x, a.y - y) < r).map(a => ({ k: a.k, name: SP[a.k].name, x: a.x, y: a.y, game: !!SP[a.k].game, a })),
    get grounds() { return grounds(); },
    reveal(g) { if (!g || !g.id) return false; const S = WS().seen, was = !!S[g.id]; S[g.id] = 1; WD().save(); return !was; },
    stats: () => { const c = { _n: PERF.n, _card: !!(WD().cardOn && WD().cardOn()), _men: HUNT ? HUNT.men.map(m => Math.round(m.x) + ',' + Math.round(m.y)).join(' ') : '' }; for (const a of AN) c[a.k] = (c[a.k] || 0) + 1; const p = {}; if (G) for (const k in G.plants) p[k] = G.plants[k].count; return { animals: AN.length, kinds: c, plants: p, chunks: CHUNKS.size, ms: PERF.n ? +(PERF.ms / PERF.n).toFixed(3) : 0, build: PERF.build, max: +(PERF.max || 0).toFixed(1), hunt: HUNT ? HUNT.ph : null, calls: Object.assign({}, CS.log, { by: Object.assign({}, CS.log.by) }) }; },
    // for the checks: one of each kind standing in a row (x, y: the first; h: the row's direction)
    _lineup(x, y, h = 0) { AN = []; KINDS.forEach((k, i) => { const a = { k, x: x + Math.cos(h) * i * 2.2, y: y + Math.sin(h) * i * 2.2, h: h + Math.PI / 2, st: 'idle', wait: 1e9, ph: 0, z: 0, sc: 1, gr: 0, fl: 0, look: 0, id: ++uid, tint: (TINTS[k] || ['#fff'])[1] || '#fff', hunted: true }; a.x0 = a.x; a.y0 = a.y; AN.push(a); }); spawnT = 1e9; },
    SP, _an: () => AN, _ix: () => index(), _gen: (i, j) => genChunk(i, j)
  };
})();

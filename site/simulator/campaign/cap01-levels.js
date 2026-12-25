// 9e Simulator · web3d prototype: campaign 1, levels 6 to 10 (December 2026, batch 5 of the campaign). The level
// sheets are in docs/campanya-9e/cap01.md (from T.E. Crowdy, Incomparable): Wervicq (6), Dourlers (7), the Amalgame
// near Bouillon (8), the redoubts of Thuin (9, with «Files en arrière», files.js) and the bridge of Châtelet (10, in the
// rain). Each level is built like the web game's campaign levels (index.html, buildCampaign1..5) and added to CAMP.
//
// Owner, 3 December 2026: the levels are open, not step chains. Each gives objectives that can be reached by several
// routes and in several orders; the maps are not corridors; the enemy is larger and acts (it fires, holds houses and
// hedges, counter-attacks and sends reinforcements from several sides); Biberon gives clues, not arrows.
//
// Every regiment moves only through drill.js (DRILL.march, DRILL.turnTo, via sMarch below) or the web's AI (aiTickAll),
// which uses it. The level's own changing state lives in co.lv (plain data): the checkpoint (snapRestore) clones `co`,
// so the state goes back with the regiments to the moment of the checkpoint. Texts are in Catalan; the English is in
// i18n/en.json.
(() => {
  'use strict';
  const UNL = ['gir', 'mov', 'pace', 'parfile', 'bataille', 'align', 'obl', 'conv', 'tournez', 'ligne', 'form', 'repos', 'musket', 'skirm', 'carre'];
  const intro = (title, tag, lines, rules) => ({ title, pose: 'serios', hl: [], unlock: UNL, tag, intro: true, btn: 'Endavant', text: lines.concat([rules]), done: () => TUT.intro });
  const step = (title, mini) => ({ title, pose: 'assenyala', hl: [], unlock: UNL, mini, resetStep: () => 1, done: () => false });

  // flags of the new units for the unit card: the Prince of Orange's (orange, white, blue) and a plain tricolour
  const flagImg = cols => { const c = document.createElement('canvas'); c.width = 112; c.height = 112; const g = c.getContext('2d');
    cols.forEach((col, i) => { g.fillStyle = col; if (cols.vert) g.fillRect(i * 112 / cols.length, 0, 112 / cols.length + 1, 112); else g.fillRect(0, i * 112 / cols.length, 112, 112 / cols.length + 1); });
    return c.toDataURL(); };
  FLAGS.nld = flagImg(['#e07a1f', '#f4f1e6', '#1f3a78']);
  FLAGS.frl = flagImg(Object.assign(['#1f3a78', '#f4f1e6', '#c2262d'], { vert: true }));

  // ---- shared by the levels ----
  // An AI regiment (enemy, or ally with ALLY.push), with the fields the web's campaign levels give them.
  const unit = (d, extra) => { const u = Object.assign(buildEnemy(Object.assign({ shoots: true, ai: true, hold: 26, off: 0 }, d)), { reload: 10 + Math.random() * 8, supp: 0, state: '' }, extra || {}); u.n0 = u.men.length; return u; };
  // A regiment that holds its ground (a house, a barricade, a hedge, a redoubt) and fires at whatever comes within the
  // AI's musket range (TUNE.ia.abast, 42 m). With a smaller hold a standing regiment never reaches its halt and never
  // fires: the Dutch of level 6 before 3 December 2026. An ambush is a holder with a short hold: it fires only at close range.
  const HOLDR = 40;
  const holder = (d, extra) => unit(Object.assign({ hold: HOLDR }, d), Object.assign({ stay: true, reload: 3 + Math.random() * 5 }, extra || {}));
  const gone = u => !u || u.routed || u.state === 'retreat' || enAlive(u) === 0;
  const standing = u => !gone(u);
  // A scripted regiment (skipped by the AI) marches by the drill; it first closes its files when it has lost men, as the
  // AI does (aiClose), or DRILL.march would wait for the closing for ever.
  const sMarch = (u, x, y, dt, stopAt) => { const live = u.men.filter(v => v.alive); if (live.length) aiClose(u, live, dt); return DRILL.march(u, x, y, 'advance', dt, stopAt); };
  // Is anyone (our company, any other regiment) standing within `look` m ahead of the front of u? A scripted regiment
  // then halts and waits: nobody passes through another (owner, 1 December 2026).
  function blockedAhead(u, look) {
    const f = { x: Math.cos(u.h), y: Math.sin(u.h) }, r = { x: -f.y, y: f.x }; let lo = 1e9, hi = -1e9, fr = -1e9;
    for (const v of u.men) if (v.alive) { const a = (v.x - u.cx) * f.x + (v.y - u.cy) * f.y, l = (v.x - u.cx) * r.x + (v.y - u.cy) * r.y; lo = Math.min(lo, l); hi = Math.max(hi, l); fr = Math.max(fr, a); }
    const hit = m => { const a = (m.x - u.cx) * f.x + (m.y - u.cy) * f.y - fr, l = (m.x - u.cx) * r.x + (m.y - u.cy) * r.y; return a > 0.1 && a < look && l > lo - 0.7 && l < hi + 0.7; };
    if (co.members.some(hit)) return 'co';
    for (const o of [...ENEMY, ...ALLY]) if (o !== u && !o.routed && o.men) for (const v of o.men) if (v.alive && hit(v)) return o;
    return null;
  }
  // Regiments arriving by a way (u.way: [[x, y], …]): they march by the drill, in step and in order, without firing, and
  // halt while the way ahead is taken; at the end of the way (or once fired on hard) they are left to the AI.
  function release(u) {
    delete u.way;
    if (ENEMY.includes(u)) { u.ai = true; u.shoots = true; u.ph = 'move'; u.gap = 0; } else { u.script = false; u.ph = 'move'; }
    if (u.afterWay) Object.assign(u, u.afterWay);
  }
  function wayTick(dt) {
    for (const u of [...ENEMY, ...ALLY]) if (u.way && !u.routed && enAlive(u) > 0) {
      if (u.wait > 0) { u.wait -= dt; continue; }
      if (ENEMY.includes(u) && enAlive(u) < u.n0 * 0.75) { release(u); continue; }           // under fire: it turns and fights
      const p = u.way[0]; if (!p) { release(u); continue; }
      if (blockedAhead(u, 2.2)) { u.blk = (u.blk || 0) + dt; if (u.blk > 8 && ENEMY.includes(u)) release(u); continue; }
      u.blk = 0;
      if (sMarch(u, p[0], p[1], dt, 0.8) <= 1.2) u.way.shift();
    }
  }
  const atEdge = (u, W, H) => u.cx > W - 1.5 || u.cx < 1.5 || u.cy < 1.5 || u.cy > H - 1.5;
  function sweep(W, H) {                                                // regiments that went off the map
    for (const e of ENEMY) if (e.ai && !e.routed && e.state === 'retreat' && atEdge(e, W, H)) { for (const m of e.men) m.alive = false; e.routed = true; }
  }
  function lowAllies(dt) {                                              // the last men of a beaten ally
    for (const a of ALLY) if (!a.script) { const n = enAlive(a); if (n > 0 && n <= 3) { a.lowT = (a.lowT || 0) + dt; if (a.lowT > 6) for (const v of a.men) if (v.alive) { v.alive = false; addCorpse(v.x, v.y, a.h, true, v.rank); } } else a.lowT = 0; }
  }
  const inRect = (p, r) => p.x > r.x0 && p.x < r.x1 && p.y > r.y0 && p.y < r.y1;
  const halted = () => co.state === 'parat';
  const facing = h => Math.abs(wrapA(co.members[0].h - h)) < 0.35;
  const enemyIn = (test) => ENEMY.some(e => !e.gun && standing(e) && test({ x: e.cx, y: e.cy }));
  // Biberon's clues: once each (co.lv.clue), never an arrow
  function clue(key, text, ms, who) {
    const S = co.lv; if (!S || (S.clue || (S.clue = {}))[key]) return; S.clue[key] = 1;
    reac(who === 'louis' ? 'louis' : who || 'biberon', (who === 'louis' ? '<b>Louis:</b> ' : who === 'cap' ? '<b>Capità Le Jay:</b> ' : '<b>Biberon:</b> ') + text, ms || 6500);
  }
  const tick0 = () => screen === 'game' && !paused && !tutOpen() && !co.lost && TUT.step >= 1 && co.lv;
  const ok = b => b ? '✓' : '·';
  // 3D port (owner, 4 December 2026): in the 3D view the marks are drawn plainly by web3d.js (MARK3D), in its colours
  const MK = () => window.V3D && window.MARK3D, mkKind = col => col === GREEN ? 'goal' : col === RED ? 'danger' : 'go';
  function ring(ctx, M, x, y, r, col, dash) {
    if (MK()) return MK().ring(ctx, M, x, y, r, mkKind(col));
    ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = Math.max(1.5, 0.18 * M); if (dash) ctx.setLineDash([0.8 * M, 0.6 * M]);
    ctx.beginPath(); ctx.arc(x * M, y * M, r * M, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }
  function box(ctx, M, z, col) {
    if (MK()) return MK().box(ctx, M, z, mkKind(col), { on: true });
    ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = Math.max(1.5, 0.16 * M); ctx.setLineDash([0.8 * M, 0.6 * M]);
    ctx.strokeRect(z.x0 * M, z.y0 * M, (z.x1 - z.x0) * M, (z.y1 - z.y0) * M); ctx.restore();
  }
  const RED = 'rgba(178,34,34,.6)', GOLD = 'rgba(199,154,43,.75)', GREEN = 'rgba(46,139,61,.85)';
  const edgeWoods = (A, W, H, seed) => { const wd = (p, k, s) => A.wood(p, { kind: k, spacing: 2.6, seed: s });
    return [wd([[-36, -36], [W + 36, -36], [W + 36, -2], [-36, -2]], 'mixed', seed), wd([[-36, H + 2], [W + 36, H + 2], [W + 36, H + 36], [-36, H + 36]], 'broad', seed + 1),
      wd([[-36, -2], [-2, -2], [-2, H + 2], [-36, H + 2]], 'mixed', seed + 2), wd([[W + 2, -2], [W + 36, -2], [W + 36, H + 2], [W + 2, H + 2]], 'broad', seed + 3)]; };
  // a row of houses along a street (x0 to x1 at centre line y, depth d), with gaps; each house is an obstacle and blocks the view
  function houses(A, sc, obs, walls, R, y, d, x0, x1, gaps, msg) {
    for (let x = x0; x < x1 - 3;) {
      const w = Math.min(5.5 + R() * 3, x1 - x); const g = (gaps || []).find(([a, b]) => x + w > a && x < b);
      if (g) { x = g[1]; continue; }
      const cx = x + w / 2; sc.push(A.building({ x: cx, y, w, h: d, rot: 0, kind: R() < 0.08 ? 'barn' : 'house' }));
      const r = { x0: cx - w / 2 + 0.15, y0: y - d / 2 + 0.15, x1: cx + w / 2 - 0.15, y1: y + d / 2 - 0.15 }; obs.push(Object.assign({ msg }, r)); walls.push(r);
      x += w + 0.35;
    }
  }
  // the walls of a box (the redoubts' and the field works' parapets): obstacles that do not hide the men behind them
  function hedgeLine(sc, cover, A, pts, seed, gateAt) {             // a hedge with its cover points, and a gate where asked (gateAt: fraction along)
    sc.push(A.hedge(pts, { spacing: 2, seed }));
    for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.2);
      for (let k = 0; k <= n; k++) { const t = k / n; if (gateAt !== undefined && Math.abs(t - gateAt) * Math.hypot(b[0] - a[0], b[1] - a[1]) < 2.6) continue; cover.push({ x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, r: 0.9, hedge: true }); } }
  }
  const segD = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (p.y - a[1]) * dy) / L2)); return Math.hypot(p.x - a[0] - dx * t, p.y - a[1] - dy * t); };
  // a detection bar (levels 9): how near the patrols are to seeing the company
  function detBar(d) {
    let el = document.getElementById('detBar9');
    if (!el) {
      const css = document.createElement('style'); css.textContent = '#detBar9{position:fixed;left:50%;top:70px;transform:translateX(-50%);z-index:26;display:none;min-width:230px;background:var(--sheet,#fff);border:1px solid var(--line,#999);border-radius:6px;padding:6px 10px 8px;font-family:var(--label,sans-serif);text-align:center;font-size:.85rem}#detBar9 .tr{height:7px;background:rgba(0,0,0,.12);border-radius:4px;margin-top:5px;overflow:hidden}#detBar9 i{display:block;height:100%}';
      document.head.appendChild(css); el = document.createElement('div'); el.id = 'detBar9'; el.innerHTML = '<b></b><div class="tr"><i></i></div>'; document.body.appendChild(el);
    }
    if (d <= 0.001 || screen !== 'game') { el.style.display = 'none'; return; }
    const col = d < 0.4 ? '#d4b030' : d < 0.75 ? '#e07b24' : '#c0261b';
    el.style.display = 'block'; el.querySelector('b').textContent = d < 0.4 ? 'Una patrulla mira cap aquí…' : d < 0.75 ? 'La patrulla ha vist moviment!' : 'Estan a punt de donar l\'alarma!';
    el.querySelector('b').style.color = col; const f = el.querySelector('i'); f.style.width = Math.min(100, d * 100) + '%'; f.style.background = col;
  }

  // ---- level 6's organic town ----
  // A point in a polygon ([[x, y], …]).
  const inPolyL = (p, P) => { let o = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > p.y) !== (yj > p.y) && p.x < (xj - xi) * (p.y - yi) / (yj - yi) + xi) o = !o; } return o; };
  // The street face of a block side: its north (s = 0) or south (s = 1) edge, a little askew (b.tn, b.ts).
  const edgeY = (b, s, x) => (s ? b.y1 : b.y0) + (x - (b.x0 + b.x1) / 2) * Math.tan(s ? b.ts : b.tn);
  // A row of houses along one street face of a block (owner, 3 December 2026: an organic town): each house has its own
  // width and depth, stands a little back from the street or not, and is turned a little off the street's line. The
  // obstacle and the wall that hides the view are the house's axis-aligned bounding box (the turns are small).
  function townRow(A, sc, obs, walls, R, row, msg) {
    for (let x = row.x0; x < row.x1 - 3;) {
      let w = Math.min(4.6 + R() * 3.8, row.x1 - x); if (row.x1 - x - w < 3) w = row.x1 - x;            // no scrap of a plot left at the end
      const g = (row.gaps || []).find(([a, b]) => x + w > a && x < b);
      if (g) { if (g[0] - x < 3.5) { x = g[1]; continue; } w = g[0] - x; }                                // a house ends at a carriage way
      const cx = x + w / 2, sb = R() < 0.4 ? 0.3 + R() * 1.1 : R() * 0.25, D = row.depth(cx);
      const d = row.full ? Math.max(3, D - sb - R() * 0.7) : D * (0.72 + R() * 0.28), rot = row.t + (R() - 0.5) * 0.18;
      if (row.full && d > 8.5 && R() < 0.6) {                                   // two houses back to back, each on its street
        const d1 = 4.2 + R() * (d - 8.2), d2 = d - d1 - 0.3, r2 = row.t2 + (R() - 0.5) * 0.18, w2 = w - R() * 1.2;
        solidHouse(A, sc, obs, walls, cx, row.edge(cx) + sb + d1 / 2, w, d1, rot, R() < 0.08 ? 'barn' : 'house', msg);
        solidHouse(A, sc, obs, walls, cx + (R() - 0.5) * (w - w2), row.edge(cx) + sb + d1 + 0.3 + d2 / 2, w2, d2, r2, 'house', msg);
      } else solidHouse(A, sc, obs, walls, cx, row.edge(cx) + row.side * (sb + d / 2), w, d, rot, R() < 0.08 ? 'barn' : 'house', msg);
      x += w + 0.25 + (R() < 0.12 ? 1.1 : R() * 0.35);
    }
  }
  // One house: drawn turned by rot; its obstacle and view-blocking wall are its axis-aligned bounding box.
  function solidHouse(A, sc, obs, walls, x, y, w, h, rot, kind, msg) {
    sc.push(A.building({ x, y, w, h, rot, kind }));
    const hw = (w * Math.abs(Math.cos(rot)) + h * Math.abs(Math.sin(rot))) / 2, hh = (w * Math.abs(Math.sin(rot)) + h * Math.abs(Math.cos(rot))) / 2;
    const r = { x0: x - hw + 0.15, y0: y - hh + 0.15, x1: x + hw - 0.15, y1: y + hh - 0.15 }; obs.push(Object.assign({ msg }, r)); walls.push(r);
  }
  // A block of the organic town: a shallow block is one row of houses from street to street; a deep one keeps a yard
  // between its two rows, open at its ends; `pass` (x) opens a carriage way through both rows.
  function townBlock(A, sc, obs, walls, R, b, msg) {
    const gaps = b.pass !== undefined ? [[b.pass - 3.2, b.pass + 3.2]] : [], N = x => edgeY(b, 0, x), S = x => edgeY(b, 1, x);
    if (b.y1 - b.y0 < 12.5) { townRow(A, sc, obs, walls, R, { x0: b.x0, x1: b.x1, edge: N, side: 1, t: b.tn, t2: b.ts, depth: x => S(x) - N(x), full: true, gaps }, msg); return; }
    const dd = Math.min(6.2, (b.y1 - b.y0) / 2 - 1);
    townRow(A, sc, obs, walls, R, { x0: b.x0, x1: b.x1, edge: N, side: 1, t: b.tn, depth: () => dd, gaps }, msg);
    townRow(A, sc, obs, walls, R, { x0: b.x0, x1: b.x1, edge: S, side: -1, t: b.ts, depth: () => dd, gaps }, msg);
    for (let i = 0; i < 2; i++) { const x = b.x0 + 3 + R() * (b.x1 - b.x0 - 6), y = (b.y0 + b.y1) / 2; if (b.pass === undefined || Math.abs(x - b.pass) > 4.5) sc.push(A.tree(x, y, { kind: 'broad', r: 0.8, seed: Math.round(x * 7 + y) })); }
    if (b.y1 - b.y0 > 17 && b.x1 - b.x0 > 12) {                                // a shed in the yard, set at its own angle
      const x = b.x0 + 4 + R() * (b.x1 - b.x0 - 8), y = (b.y0 + b.y1) / 2 + (R() - 0.5) * 1.5;
      if (b.pass === undefined || Math.abs(x - b.pass) > 6) solidHouse(A, sc, obs, walls, x, y, 3 + R() * 1.5, 2.4 + R(), (R() - 0.5) * 0.6, 'barn', msg);
    }
  }

  // ======================================================================================================
  // Level 6 · Els carrers de Wervicq (13 September 1793, morning). The town is a knot of crooked streets, yards and
  // carriage ways; the Dutch hold a barricade, the corners, the church and the square, and fire from the windows. The
  // company goes in alone; once it holds the square the 2nd company and Hédouville's battalion come up from the west, and
  // the Austrians come to help the Dutch over the Lys bridge, down the Menin road and along the river.
  //
  // Owner, 3 December 2026: the Austrians come only once the square is ours; the company is alone until then; the town
  // is organic (askew blocks, houses of every size, turned and set back, crooked streets, an irregular square); each
  // street's windows fall silent once that street's garrison is gone; the Dutch fire on sight (u.track) and, attacked
  // from behind or the flank before they have seen the company, cannot fire for a few seconds while they face about.
  function buildCampaign6() {
    const A = MapKit.A, W = 190, H = 104, sc = [], obs = [], walls = [], cover = [], R = MapKit.rng(66);
    const MSG = 'Has topat amb una casa: torna-ho a provar';
    const SQ = { x0: 98.8, x1: 127.5, y0: 29.2, y1: 65.2 }, RIV = 160, BY = 50;
    // the square: an irregular plaza, with a house in its north-east and south-west corners
    const PLZ = [[100.5, 30.5], [108, 29.2], [117, 30.2], [120.5, 30.8], [120.8, 37.2], [126.4, 38], [127.5, 46], [126, 55], [127, 63], [118, 65.2], [107.5, 64.6], [107, 57.8], [100.4, 57.2], [98.8, 44]];
    const inSq = p => inPolyL(p, PLZ);
    sc.push(A.field([[-36, -36], [W + 36, -36], [W + 36, H + 36], [-36, H + 36]], { kind: 'meadow' }));
    sc.push(A.field([[0, 2], [30, 2], [30, 24], [0, 24]], { kind: 'arable', seed: 3 }), A.field([[0, 74], [30, 74], [30, 100], [0, 100]], { kind: 'arable', seed: 4 }), A.field([[36, 90], [98, 90], [98, 102], [36, 102]], { kind: 'arable', seed: 5 }));
    sc.push(A.hedge([[0, 24.5], [30, 24.5]], { seed: 2 }), A.hedge([[0, 73.5], [30, 73.5]], { seed: 3 }), A.fence([[36, 89.5], [98, 89.5]]));
    // the blocks: three columns of blocks whose cross streets do not meet straight; each block is then pushed a little
    // out of true (its sides moved and turned), so that no street runs straight
    const B0 = [
      { x0: 34, x1: 48, y0: 8, y1: 24 }, { x0: 34, x1: 48, y0: 31, y1: 46, pass: 41 }, { x0: 34, x1: 48, y0: 53, y1: 65 }, { x0: 34, x1: 48, y0: 72, y1: 86 },
      { x0: 56, x1: 70, y0: 8, y1: 26 }, { x0: 56, x1: 70, y0: 33, y1: 42.5 }, { x0: 56, x1: 70, y0: 49.5, y1: 60, pass: 63 }, { x0: 56, x1: 70, y0: 67, y1: 86 },
      { x0: 78, x1: 93, y0: 8, y1: 25 }, { x0: 78, x1: 93, y0: 32, y1: 46, pass: 86 }, { x0: 78, x1: 93, y0: 53, y1: 65 }, { x0: 78, x1: 93, y0: 72, y1: 86, pass: 85 },
      { x0: 100, x1: 108, y0: 8, y1: 26 }, { x0: 100.5, x1: 126, y0: 70, y1: 86, pass: 113 },
      { x0: 130, x1: 150, y0: 14, y1: 44 }, { x0: 130, x1: 150, y0: 56, y1: 88, pass: 140 }];
    const J = a => (R() - 0.5) * 2 * a;
    const BLOCKS = B0.map(b => Object.assign({}, b, { tn: J(0.07), ts: J(0.07) })), COLS = [[0, 1, 2, 3], [4, 5, 6, 7], [8, 9, 10, 11]].map(c => c.map(i => BLOCKS[i]));
    for (const col of COLS) {                                                 // the streets between the rows: moved and turned, both sides alike
      col[0].y0 += J(1); col[3].y1 += J(1);
      for (let r = 0; r < 3; r++) { const dy = J(1.1), dw = J(0.35), t = J(0.09); col[r].y1 += dy - dw; col[r].ts = t; col[r + 1].y0 += dy + dw; col[r + 1].tn = t; }
    }
    for (let r = 0; r < 4; r++) {                                             // the lanes between the columns, likewise
      COLS[0][r].x0 += J(1.2); COLS[2][r].x1 += J(0.8);
      for (let c = 0; c < 2; c++) { const dx = J(1.2), dw = J(0.3); COLS[c][r].x1 += dx - dw; COLS[c + 1][r].x0 += dx + dw; }
    }
    for (const b of BLOCKS.slice(12)) { b.x0 += J(0.6); b.x1 += J(0.6); b.y0 += J(0.6); b.y1 += J(0.6); }
    // the streets follow the blocks: the Grand-rue and the two lanes run east between the rows, the side lanes north and
    // south between the columns, and all of them bend and jog with the houses
    const ewLane = (r, head, tail) => { const p = head.slice(); for (const col of COLS) { const a = col[r], b = col[r + 1]; for (const x of [Math.max(a.x0, b.x0) + 1.5, Math.min(a.x1, b.x1) - 1.5]) p.push([x, (edgeY(a, 1, x) + edgeY(b, 0, x)) / 2]); } return p.concat(tail); };
    const nsLane = xOf => { const p = []; for (let r = 0; r < 4; r++) { const a = COLS[0][r]; p.push([xOf(r), (a.y0 + a.y1) / 2]); } return [[p[0][0], 6]].concat(p, [[p[3][0], 88]]); };
    sc.push(A.road(ewLane(1, [[0, 50], [30, 49.5]], [[100, 50]]), { kind: 'main' }), A.road(ewLane(0, [[10, 26], [30, 27]], [[100, 29]]), { kind: 'lane' }),
      A.road(ewLane(2, [[8, 76], [30, 69]], [[100, 68]]), { kind: 'lane' }), A.road([[112, -30], [112.4, 14], [111.6, 31]], { kind: 'main' }),
      A.road(nsLane(r => (COLS[0][r].x1 + COLS[1][r].x0) / 2), { kind: 'lane' }), A.road(nsLane(r => (COLS[1][r].x1 + COLS[2][r].x0) / 2), { kind: 'lane' }),
      A.road(nsLane(r => COLS[2][r].x1 + 3.6), { kind: 'lane' }), A.road([[113, 64], [113, 94], [140, 96]], { kind: 'lane' }));
    sc.push(A.plaza((SQ.x0 + SQ.x1) / 2, (SQ.y0 + SQ.y1) / 2, SQ.x1 - SQ.x0, SQ.y1 - SQ.y0, { poly: PLZ }));
    sc.push(A.road([[127, BY], [RIV - 8, BY]], { kind: 'main' }), A.road([[RIV + 8, BY], [W + 30, BY]], { kind: 'main' }), A.road([[RIV + 2, 96], [RIV + 6, 60]], { kind: 'track' }));
    sc.push(A.river([[RIV, -36], [RIV + 1, 30], [RIV - 0.5, 70], [RIV + 1, H + 36]], { width: 9 }), A.bridge(RIV, BY, 0, { span: 14, width: 7, label: 'Pont del Lys' }));
    for (const b of BLOCKS) townBlock(A, sc, obs, walls, R, b, MSG);
    const solid = (x, y, w, h, rot, kind) => solidHouse(A, sc, obs, walls, x, y, w, h, rot, kind, MSG);
    solid(121, 10 + 7, 10, 14, 0, 'church');
    solid(124.3, 33.6, 6, 7.2, 0.05, 'house'); solid(103.4, 61.1, 6.2, 6.4, -0.06, 'house');          // the square's corner houses
    sc.push(A.wall([[114, 25.5], [127, 25.5], [127, 8]]));
    // the barricades: carts and furniture across a street, a man's width left open at one end (they follow the blocks)
    const bA = COLS[0][1], bB = COLS[0][2], cA = COLS[2][2], cB = COLS[2][3];
    const lane = (c, r) => (COLS[c][r].x1 + COLS[c + 1][r].x0) / 2, xb1 = lane(0, 1) - 2, xb2 = lane(1, 3) + 2;
    const BAR = [{ x0: xb1 - 0.5, x1: xb1 + 0.5, y0: edgeY(bA, 1, xb1) - 0.4, y1: edgeY(bB, 0, xb1) - 2.4 }, { x0: xb2 - 0.5, x1: xb2 + 0.5, y0: edgeY(cA, 1, cA.x0) + 0.4, y1: edgeY(cB, 0, cB.x0) - 2.4 }];
    for (const r of BAR) { obs.push(Object.assign({ msg: 'Has topat amb una barricada: torna-ho a provar' }, r)); sc.push(A.wall([[(r.x0 + r.x1) / 2, r.y0], [(r.x0 + r.x1) / 2 + 0.3, (r.y0 + r.y1) / 2], [(r.x0 + r.x1) / 2, r.y1]])); }
    for (let y = 4; y < H - 2; y += 7) if (Math.abs(y - BY) > 6) { const x = RIV - 8 + (R() - 0.5); sc.push(A.tree(x, y, { kind: 'mixed', r: 0.9, seed: y })); cover.push({ x, y, r: 1 }); }   // poplars on the bank
    sc.push(...edgeWoods(A, W, H, 81));
    sc.push(A.label('Wervicq', 66, 4, { kind: 'town', scale: 0.7 }), A.label('Grand-rue', 62, (edgeY(COLS[1][1], 1, 62) + edgeY(COLS[1][2], 0, 62)) / 2 - 0.4, { kind: 'abbr', scale: 0.6 }), A.label('Camí de Menin', 112, 3, { kind: 'abbr', scale: 0.6 }),
      A.label('Plaça', 113, 40, { kind: 'place', scale: 0.55 }), A.label('El Lys', RIV + 1, 84, { kind: 'water', scale: 0.6 }), A.label('Messines', 8, 8, { kind: 'place', scale: 0.5 }));
    const mudK = () => { const c = unitCentre(); return Math.abs(c.x - RIV) < 5 && Math.abs(c.y - BY) > 3.6 ? 0.25 : 1; };
    // the Prince of Orange's Dutch: a barricade, two corners, the church and a battalion in the square; men at the windows.
    // u.track: they fire on sight (index.html, aiUnitTick); u.acc: hurried fire from street corners and doorways, at a
    // little over half the usual accuracy (owner, 3 December 2026: they destroyed the company before it could reach them).
    const NL = (gk, name, x, y, nf, h, extra) => holder({ name, flag: 'nld', uni: 'nl', cx: x, cy: y, h, nFiles: nf }, Object.assign({ dutch: true, gk, track: true, acc: 0.55, reload: 0.5 + Math.random() * 2 }, extra || {}));
    const GAR = [{ k: 'bar', x: xb1 + 3.5, y: (BAR[0].y0 + BAR[0].y1) / 2 + 0.6 }, { k: 'men', x: (COLS[1][0].x1 + COLS[2][0].x0) / 2 + 2, y: (edgeY(COLS[2][0], 1, COLS[2][0].x0) + edgeY(COLS[2][1], 0, COLS[2][1].x0)) / 2 },
      { k: 'sud', x: (cA.x1 + 100) / 2 + 0.5, y: (edgeY(cA, 1, cA.x1) + edgeY(cB, 0, cB.x1)) / 2 }, { k: 'esg', x: 112, y: 32.5 }];
    // the windows over the streets, each with the garrison of its street (the nearest one); those round the square and
    // beyond it are the square battalion's, those of the church the church's
    const WIN = BLOCKS.flatMap(b => { const x1 = b.x0 + 2 + R() * (b.x1 - b.x0 - 4), x2 = b.x0 + 2 + R() * (b.x1 - b.x0 - 4); return [[x1, edgeY(b, 0, x1) - 0.6], [x2, edgeY(b, 1, x2) + 0.6]]; })
      .filter(([, y]) => y > 9 && y < 88 && R() < 0.55).map(([x, y]) => ({ x, y }))
      .concat([{ x: 118.5, y: 24.6, g: 'esg' }, { x: 123.5, y: 24.6, g: 'esg' }, { x: 120.9, y: 33.4, g: 'pla' }, { x: 106.6, y: 60.5, g: 'pla' }]);
    for (const w of WIN) if (!w.g) {
      if (w.x > 98.5) { w.g = 'pla'; continue; }                                    // east of the last lane: round the square
      let best = null, bd = 1e9; for (const g of GAR) { const d = Math.hypot(g.x - w.x, g.y - w.y); if (d < bd) { bd = d; best = g.k; } } w.g = best;
    }
    const dutch = () => ENEMY.filter(e => e.dutch), dutchLeft = () => dutch().filter(standing).length, garrison = k => ENEMY.find(e => e.dutch && e.gk === k);
    const AUS = [{ k: 'E', at: 16, name: '1r batalló austríac (pel pont)', nf: 12, x: W - 4, y: BY, way: [[RIV + 10, BY], [RIV - 10, BY], [138, BY]] },
      { k: 'N', at: 61, name: '2n batalló austríac (pel camí de Menin)', nf: 8, x: 112, y: 2, h: Math.PI / 2, way: [[112, 14], [112, 34]] },
      { k: 'S', at: 111, name: '3r batalló austríac (per la riba)', nf: 6, x: RIV - 6, y: H - 3, h: -Math.PI / 2, way: [[RIV - 10, 94], [113, 94], [113, 72]] }];
    const ausUnits = () => ENEMY.filter(e => e.aus), ausDone = () => co.lv.waves >= AUS.length && ausUnits().every(gone);
    // A Dutch group that has not seen the company yet: seen in front (±60°), it fires on sight; attacked from behind or
    // the flank (seen there, or fired on), it is surprised: it stands out of the AI and cannot fire while it faces about
    // by the drill (DRILL.turnTo) for a few seconds, then fights.
    function watch(e, c, dt) {
      const n = enAlive(e), want = Math.atan2(c.y - e.cy, c.x - e.cx);
      if (e.surp != null) {
        e.surp -= dt; const faced = DRILL.turnTo(e, want, dt) && !e.about;
        if (e.surp <= 0 && faced) { e.surp = null; e.ai = true; e.shoots = true; e.ph = 'move'; e.gap = 0; }
        e.nSeen = n; return;
      }
      if (e.seen) return;
      const hit = n < (e.nSeen ?? n); e.nSeen = n;
      const vis = Math.hypot(c.x - e.cx, c.y - e.cy) <= TUNE.ia.abast && !losBlocked(e.cx, e.cy, c.x, c.y);
      if (!vis && !hit) return;
      e.seen = true;
      if (Math.abs(wrapA(want - e.h)) > Math.PI / 3) { e.surp = 3.5 + Math.random() * 1.5; e.ai = false; e.shoots = false; e.ph = 'move'; clue('surp', 'Els hem agafat per l\'esquena! Mentre es giren, no poden tirar.', 4000, 'louis'); }
    }
    const steps = [
      intro('Els carrers de Wervicq', 'Wervicq · 13 de setembre de 1793 · matí',
        ['«Ahir vam prendre Messines. Avui toca Wervicq, i els holandesos són a cada finestra.»',
          '«Wervicq és un garbuix de carrerons, patis i portals. Hi ha més d\'un camí per arribar a la plaça.»',
          '«Entrem sols. La 2a companyia i el batalló d\'Hédouville vindran quan la plaça sigui nostra.»',
          '«I vigileu el pont del Lys: els austríacs vindran a ajudar els holandesos.»'],
        'Fes fora els <b>holandesos</b> de la vila, pren la <b>plaça</b> i rebutja els <b>austríacs</b> que vindran a ajudar-los. L\'ordre i el camí els tries tu. Estàs <b>sol</b> fins que prenguis la plaça; després arribaran reforços. Les cases tapen la vista i no es poden travessar. Des de les finestres de cada carrer et dispararan mentre els holandesos d\'aquell carrer aguantin.'),
      step('Wervicq', () => { const S = co.lv; if (!S) return ''; return 'Holandesos que resisteixen: <b>' + dutchLeft() + '</b> · Plaça: <b>' + (S.sq ? 'nostra' : Math.floor(S.sqT) + ' / 20 s') + '</b> · Austríacs: <b>' + (S.waves ? ausUnits().filter(standing).length + ' en lluita' : 'encara no') + '</b>'; })
    ];
    return {
      w: W, h: H, pad: 36, freeStab: true, localStab: true, start: { x: 10, y: 50 }, obstacles: obs, scene: MapKit.scene(sc), zone: null, musket: true, skirm: true, driftScale: 0.5, goalHeading: 0,
      cover, walls, mudK, minMen: 8, allyGuns: true,
      enemies: [],
      tutorial: { steps, figs: [], startAtencio: true, resetStep: () => 1 },
      over(ctx, M, mini) {
        if (mini) return;
        if (MK()) { MK().poly(ctx, M, PLZ, co.lv && co.lv.sq ? 'goal' : 'go', { on: !!(co.lv && co.lv.sq) }); if (co.lv && co.lv.sqT > 0 && !co.lv.sq) MK().ring(ctx, M, 113, 47, 9, 'go', { on: false, prog: co.lv.sqT / 20 }); return; }
        ctx.save(); ctx.strokeStyle = co.lv && co.lv.sq ? GREEN : GOLD; ctx.lineWidth = Math.max(1.5, 0.16 * M); ctx.setLineDash([0.8 * M, 0.6 * M]);
        ctx.beginPath(); PLZ.forEach(([x, y], i) => i ? ctx.lineTo(x * M, y * M) : ctx.moveTo(x * M, y * M)); ctx.closePath(); ctx.stroke(); ctx.restore();
        if (co.lv && co.lv.sqT > 0 && !co.lv.sq) { ctx.save(); ctx.strokeStyle = GREEN; ctx.lineWidth = Math.max(2, 0.45 * M); ctx.beginPath(); ctx.arc(113 * M, 47 * M, 9 * M, -Math.PI / 2, -Math.PI / 2 + Math.min(1, co.lv.sqT / 20) * Math.PI * 2); ctx.stroke(); ctx.restore(); }
      },
      onReset() {
        co.lv = { t: 0, sqT: 0, sq: false, waves: 0, tw: -1, rf: false, win: WIN.map(() => ({ t: 3 + Math.random() * 5, off: false })), done: false, clue: {} };
        const g = k => GAR.find(q => q.k === k);
        ENEMY.push(NL('bar', 'Holandesos de la barricada', g('bar').x, g('bar').y, 6, Math.PI, { picket: true, noRetreat: true }), NL('men', 'Holandesos de la cantonada nord', g('men').x, g('men').y, 6, Math.PI, { picket: true, noRetreat: true }),
          NL('sud', 'Holandesos de la cantonada sud', g('sud').x, g('sud').y, 6, Math.PI, { picket: true, noRetreat: true }), NL('esg', 'Holandesos de l\'església', g('esg').x, g('esg').y, 6, Math.PI / 2 + 0.6, { picket: true, noRetreat: true }),
          NL('pla', 'Batalló holandès de la plaça', 114, 50, 12, Math.PI));
      },
      tick(dt) {
        if (!tick0()) return;
        const S = co.lv; S.t += dt;
        const c = unitCentre();
        for (const e of dutch()) if (standing(e)) watch(e, c, dt);
        // the windows: while the garrison of their street stands, a shot every 5 to 9 s at our company in sight within
        // 26 m, which seldom hits, and less the farther it is (owner, 3 December 2026: 15 % at the window to 5 % at 26 m;
        // it was 35 %); a
        // window we come up to (5 m) is cleared, and all of a street's windows fall silent once its garrison is gone
        WIN.forEach((w, i) => {
          const s = S.win[i]; if (s.off) return;
          if (Math.hypot(c.x - w.x, c.y - w.y) < 5) { s.off = true; reac('aprova', '<b>Louis:</b> Hem fet fora els de la finestra!', 3000); return; }
          if (gone(garrison(w.g))) { s.off = true; clue('wq', 'Aquell carrer ja és net. Des de les finestres ja no tiren.', 4000, 'louis'); return; }
          s.t -= dt; if (s.t > 0) return; s.t = 5 + Math.random() * 4;
          const d = Math.hypot(c.x - w.x, c.y - w.y); if (d > 26 || losBlocked(w.x, w.y, c.x, c.y)) return;
          FX.push({ k: 'shot', x: w.x, y: w.y, a: Math.atan2(c.y - w.y, c.x - w.x), t: 0 }); FX.push({ k: 'smoke', x: w.x, y: w.y, t: 0, life: 3, r0: 0.4 }); SFX.shot(0);
          if (Math.random() < 0.15 - 0.004 * d && co.members.length > 1) killOwn(co.members[Math.floor(Math.random() * co.members.length)]);
          clue('win', 'Mentre els holandesos d\'aquest carrer aguantin, ens tiraran des de les finestres. Hem de fer-los fora, o arribar fins a sota la finestra.');
          if (totalMen() < 8 && !co.lost) { co.lost = true; setTimeout(() => deathRetry('La unitat ha quedat destrossada: torna-ho a provar'), TUNE.mort.destrossadaMs); }
        });
        // the square: ours once we have stood in it 20 s with no enemy in it
        if (!S.sq) { if (inSq(c) && !enemyIn(inSq)) S.sqT += dt; if (S.sqT >= 20) { S.sq = true; reac('aprova', '<b>Capità Le Jay:</b> La plaça és nostra! Ara, compte amb els austríacs.', 5500); } }
        // once the square is ours, and only then: the reinforcements come in from the west, and the Austrians come, the
        // first column over the bridge, the others from other sides
        if (S.tw < 0 && S.sq) {
          S.tw = 0;
          ALLY.push(unit({ name: '2a companyia del 9e', flag: '9e', cx: 4, cy: 27, h: 0, nFiles: 8, hold: 26 }, { noRetreat: true, script: true, way: [[30, 27]], afterWay: { last: { x: 112, y: 40 } } }));
          ALLY.push(unit({ name: 'Batalló de línia de la divisió Hédouville', flag: 'frl', uni: 'ln', cx: 4, cy: 82, h: 0, nFiles: 12, hold: 30 }, { noRetreat: true, script: true, way: [[26, 82], [30, 70]], afterWay: { last: { x: 110, y: 58 } } }));
        }
        if (S.tw >= 0) S.tw += dt;
        if (S.tw >= 5.5 && !S.rf) { S.rf = true; reac('aprova', '<b>Capità Le Jay:</b> Ja vénen els reforços: la 2a companyia i el batalló d\'Hédouville entren a la vila per l\'oest. Aguanteu la plaça!', 5500); }
        if (S.tw >= 11) clue('aus', 'Escolta… tambors a l\'altra banda del Lys. No són dels nostres.', 5000);
        while (S.waves < AUS.length && S.tw >= AUS[S.waves].at) {
          const a = AUS[S.waves++];
          ENEMY.push(unit({ name: a.name, flag: 'aut', cx: a.x, cy: a.y, h: a.h ?? Math.PI, nFiles: a.nf, hold: 28 }, { aus: true, ai: false, shoots: false, way: a.way.map(p => p.slice()), last: { x: 113, y: 47 } }));
          reac('alerta', a.k === 'E' ? '<b>Louis:</b> Els austríacs passen el pont del Lys!' : a.k === 'N' ? '<b>Louis:</b> Més austríacs, pel camí de Menin, al nord de la plaça!' : '<b>Louis:</b> Una columna austríaca puja per la riba del Lys, pel sud!', 5500);
        }
        if (!S.done && dutchLeft() === 0 && S.sq && ausDone()) { S.done = true; reac('aprova', '<b>Capità Le Jay:</b> Wervicq és nostra, de cap a cap! <b>Vive la République!</b>', 6000); }
        if (S.t > 40 && dutchLeft() === dutch().length) clue('ways', 'Si la Grand-rue és tancada, hi ha patis i portals per passar entre les cases. I els holandesos de les cantonades no poden vigilar per tot arreu.');
        if (S.t > 20 && Math.hypot(c.x - 53, c.y - 48) < 14) clue('bar', 'Una barricada. Si l\'ataquem de cara, ens costarà molts homes. Potser pel carreró del nord…');
        for (const e of ENEMY) if (e.dutch && e.state === 'retreat' && e.cx > SQ.x1 + 8 && !e.routed) { for (const m of e.men) m.alive = false; e.routed = true; }   // the Dutch who flee over the bridge
        wayTick(dt); sweep(W, H); aiTickAll(dt); lowAllies(dt);
      },
      win: () => !!(co.lv && co.lv.done),
      objectives: [
        { t: 'Fer fora els holandesos de la vila (5 grups)', ok: () => !!co.lv && dutch().length > 0 && dutchLeft() === 0 },
        { t: 'Prendre la plaça (20 s sense enemics)', ok: () => !!(co.lv && co.lv.sq) },
        { t: 'Rebutjar els tres batallons austríacs', ok: () => !!co.lv && ausDone() },
        { t: 'Mantenir la unitat amb almenys 8 homes', ok: () => totalMen() >= 8 }
      ],
      goalText: 'Pren Wervicq: fes fora els holandesos dels carrers i de les finestres, pren la plaça i rebutja els batallons austríacs que vindran pel pont, pel camí de Menin i per la riba. El camí i l\'ordre els tries tu.',
      endText: 'Molt bé, chasseurs: heu pres Wervicq carrer per carrer, heu guanyat la plaça i heu rebutjat els austríacs per tres bandes. Wervicq és de la República.'
    };
  }

  // ======================================================================================================
  // Level 7 · Les bardisses de Dourlers (15 October 1793, dawn fog). The bocage hides Austrian skirmishers in its hedges;
  // the Marquais has three fords; on Mont Dourlers two battalions and a battery. Silence the battery by whatever way you
  // choose; then the Austrian reserves come and the company must recross the brook in order.
  function buildCampaign7() {
    const A = MapKit.A, W = 210, H = 120, sc = [], obs = [], walls = [], cover = [], R = MapKit.rng(77), RY = 62;
    const BX = y => 98 + 3 * Math.sin(y * 0.05), FORDS = [20, RY, 102];
    sc.push(A.field([[-36, -36], [W + 36, -36], [W + 36, H + 36], [-36, H + 36]], { kind: 'meadow' }));
    sc.push(A.road([[0, RY], [60, RY - 1], [BX(RY), RY], [150, RY + 1], [W + 30, RY]], { kind: 'main' }), A.road([[150, RY + 1], [168, 40], [176, 6]], { kind: 'lane' }), A.road([[20, 112], [60, 96], [BX(102), 102], [140, 98]], { kind: 'track' }));
    // the bocage: a crooked lattice of pastures closed by high hedges, with gates; the hedges hide whoever stands behind
    // them (they are cover), and crossing one away from a gate is slow
    const HEDGES = [];
    const lattice = (xs, ys, seed) => {
      const Rn = MapKit.rng(seed), P = xs.map(x => ys.map(y => [x + (Rn() - 0.5) * 9, y + (Rn() - 0.5) * 9]));
      const edge = (a, b, k) => { if (Rn() < 0.22) return; if (Math.abs((a[1] + b[1]) / 2 - RY) < 7 && Math.abs(a[1] - b[1]) < 6) return;
        const pts = Math.abs(a[1] - RY) < 5 || Math.abs(b[1] - RY) < 5 ? null : [a, b]; if (!pts) return;
        if ((a[1] - RY) * (b[1] - RY) < 0) { const t = (RY - a[1]) / (b[1] - a[1]), x = a[0] + (b[0] - a[0]) * t; HEDGES.push([a, [x, RY - 4 * Math.sign(RY - a[1])]], [[x, RY + 4 * Math.sign(b[1] - RY)], b]); return; }
        HEDGES.push([a, b, k]); };
      for (let i = 0; i < xs.length; i++) for (let j = 0; j < ys.length; j++) { if (i + 1 < xs.length) edge(P[i][j], P[i + 1][j], 0); if (j + 1 < ys.length) edge(P[i][j], P[i][j + 1], 1); }
    };
    lattice([22, 44, 66, 86], [6, 26, 46, 80, 100, 118], 7); lattice([112, 132, 152], [8, 30, 50, 78, 96, 116], 8);
    HEDGES.forEach(([a, b], i) => { const g = 0.2 + R() * 0.6; hedgeLine(sc, cover, A, [a, b], 10 + i, g); HEDGES[i].gate = [a[0] + (b[0] - a[0]) * g, a[1] + (b[1] - a[1]) * g]; });
    for (let i = 0, n = 0; n < 30 && i < 600; i++) {                                                   // apple trees in the pastures
      const x = 24 + R() * 130, y = 6 + R() * 108; if (Math.abs(y - RY) < 8 || Math.abs(x - BX(y)) < 6 || HEDGES.some(([a, b]) => segD({ x, y }, a, b) < 3)) continue;
      sc.push(A.tree(x, y, { kind: 'broad', r: 0.8 + R() * 0.3, seed: i })); cover.push({ x, y, r: 1 }); n++;
    }
    sc.push(A.river([[BX(-36), -36], [BX(20), 20], [BX(55), 55], [BX(90), 90], [BX(H + 36), H + 36]], { width: 4 }));
    for (const y of FORDS) sc.push(A.ford(BX(y), y, 0, { n: 6, seed: y }));
    // Mont Dourlers: the hill, the barricaded village and the battery
    const HILL = { x: 186, y: RY, r: 28, h: 5 };
    for (const [x, y, w, h] of [[188, 40, 6, 5], [194, 48, 5, 6], [190, 76, 6, 5], [196, 84, 5, 5], [199, 60, 5, 6], [184, 30, 5, 5]]) { sc.push(A.building({ x, y, w, h })); const r = { x0: x - w / 2, y0: y - h / 2, x1: x + w / 2, y1: y + h / 2 }; obs.push(Object.assign({ msg: 'Has topat amb una casa de Dourlers: torna-ho a provar' }, r)); walls.push(r); }
    sc.push(A.fence([[168, 40], [166, 52]]), A.fence([[166, 72], [168, 84]]));
    sc.push(...edgeWoods(A, W, H, 91));
    sc.push(A.label('Mont Dourlers', 188, 22, { kind: 'town', scale: 0.6 }), A.label('El Marquais', BX(112) + 4, 112, { kind: 'water', scale: 0.55 }), A.label('Camí d\'Avesnes a Maubeuge', 40, RY - 1.8, { kind: 'abbr', scale: 0.55 }));
    const HZ = HEDGES.map(([a, b]) => [a, b]);
    const mudK = () => { const c = unitCentre();
      if (Math.abs(c.x - BX(c.y)) <= 2.6) return FORDS.some(y => Math.abs(c.y - y) < 4) ? 0.75 : 0.35;
      return HEDGES.some(h => segD(c, h[0], h[1]) < 1.2 && Math.hypot(c.x - h.gate[0], c.y - h.gate[1]) > 3) ? 0.4 : 1; };
    // the skirmishers in the hedges: an ambush fires only within 22 m, and falls back towards the hill when hurt
    const PICKETS = [];
    for (const h of HEDGES.filter(([a, b]) => Math.abs(b[0] - a[0]) < Math.abs(b[1] - a[1]) && (a[0] + b[0]) / 2 > 50 && (a[0] + b[0]) / 2 < 160).sort((p, q) => (p[0][1] * 7 + p[0][0] * 3) % 11 - (q[0][1] * 7 + q[0][0] * 3) % 11)) {
      const x = (h[0][0] + h[1][0]) / 2 + 1.8, y = (h[0][1] + h[1][1]) / 2;
      if (PICKETS.length < 6 && Math.abs(y - RY) > 6 && PICKETS.every(([px, py]) => Math.hypot(px - x, py - y) > 24)) PICKETS.push([x, y, Math.PI]);
    }
    const guns = () => GUNS.filter(g => g.crewUnit), gunsDown = () => guns().length > 0 && guns().every(g => g.down);
    const steps = [
      intro('Les bardisses de Dourlers', 'Dourlers · 15 d\'octubre de 1793 · trenc d\'alba, boira',
        ['«Amb aquesta boira no veureu ni l\'home del costat. Però ells tampoc no ens veuran.»',
          '«Les bardisses són plenes de tiradors austríacs. Els sentireu abans de veure\'ls.»',
          '«Allà dalt, a Mont Dourlers, hi ha una bateria que destrossa la divisió. L\'hem de fer callar.»'],
        'Fes callar la <b>bateria</b> de Mont Dourlers (els dos canons). El Marquais té <b>tres guals</b> i les bardisses tenen <b>portells</b>: el camí el tries tu. Darrere de cada bardissa hi pot haver un emboscat. Quan arribin les <b>reserves austríaques</b>, torna a passar el rierol i forma la <b>línia</b> a l\'altra banda.'),
      step('Dourlers', () => { const S = co.lv; if (!S) return ''; return 'Canons en silenci: <b>' + guns().filter(g => g.down).length + ' / ' + guns().length + '</b> · Tiradors a les bardisses: <b>' + ENEMY.filter(e => e.amb && standing(e)).length + '</b>' + (S.res ? ' · <b>Reserves austríaques!</b> Torna a l\'altra banda del Marquais.' : ''); })
    ];
    return {
      w: W, h: H, pad: 36, freeStab: true, localStab: true, start: { x: 10, y: RY }, obstacles: obs, scene: MapKit.scene(sc), zone: null, musket: true, skirm: true, driftScale: 0.5, goalHeading: 0,
      cover, walls, mudK, minMen: 8, fogR: 46, mounds: [HILL],
      // owner, 4 December 2026 («no entenc de quins canons em parla»): the two guns, hidden in the fog, on the minimap
      miniMarks: () => guns().filter(g => !g.down).map(g => ({ x: g.x, y: g.y, t: 'Canó', k: 'dest' })),
      guns: [46, 78].map((y, i) => ({ x: 182, y, h: Math.PI, name: 'Canó austríac ' + (i + 1), crew: 5, adv: true, half: true, range: 64, vis: 50, cone: 1.2, can: 25, rt: 26, rot: 0.3 })),
      enemies: [],
      tutorial: { steps, figs: [], startAtencio: true, resetStep: () => 1 },
      over(ctx, M, mini) {
        if (mini || !co.lv) return;
        if (MK()) for (const g of guns()) if (!g.down) MK().ring(ctx, M, g.x, g.y, 4, 'danger');   // the guns to silence
        if (MK() && co.lv.res && !co.lv.back) { const L = []; for (let y = 6; y <= H - 6; y += 3) L.push([BX(y) - 6, y]); MK().line(ctx, M, L, 'go'); }
        else if (co.lv.res && !co.lv.back) { ctx.save(); ctx.strokeStyle = GOLD; ctx.setLineDash([0.8 * M, 0.6 * M]); ctx.lineWidth = Math.max(1.5, 0.16 * M); ctx.beginPath(); for (let y = 6; y <= H - 6; y += 3) { const x = (BX(y) - 6) * M; y === 6 ? ctx.moveTo(x, y * M) : ctx.lineTo(x, y * M); } ctx.stroke(); ctx.restore(); }
      },
      onReset() {
        co.lv = { t: 0, crossed: false, sally: false, res: false, back: false, clue: {} };
        for (const [x, y, h] of PICKETS) ENEMY.push(holder({ name: 'Tiradors austríacs', flag: 'aut', cx: x, cy: y, h, nFiles: 5 }, { hold: 22, picket: true, amb: true }));
        ENEMY.push(holder({ name: '1r batalló austríac (Dourlers)', flag: 'aut', cx: 170, cy: 54, h: Math.PI, nFiles: 14 }, { noRetreat: true }),
          holder({ name: '2n batalló austríac (Dourlers)', flag: 'aut', cx: 170, cy: 72, h: Math.PI, nFiles: 14 }, { noRetreat: true }));
        for (const [nm, y] of [['Divisió Balland (1r batalló)', 40], ['Divisió Balland (2n batalló)', 86]]) ALLY.push(unit({ name: nm, flag: 'frl', uni: 'ln', cx: 6, cy: y, h: 0, nFiles: 12, hold: 34 }, { noRetreat: true, stay: true, last: { x: 170, y: y < RY ? 54 : 72 } }));
      },
      tick(dt) {
        if (!tick0()) return;
        const S = co.lv; S.t += dt;
        const c = unitCentre();
        if (S.t > 20) for (const a of ALLY) if (a.stay && a.state !== 'retreat' && !a.home) { a.stay = false; if (!S.go) { S.go = true; reac('assenyala', '<b>Capità Le Jay:</b> La divisió avança pel camí. Nosaltres passarem per on puguem, però aquells canons han de callar!', 6000); } }
        if (S.t < 50 && Math.floor((S.t - dt) / 3.2) !== Math.floor(S.t / 3.2)) { const x = 166 + Math.random() * 24, y = 36 + Math.random() * 50; FX.push({ k: 'smoke', x, y, t: 0, life: 5, r0: 1.4 }); FX.push({ k: 'shot', x, y, a: 0, t: 0, big: true }); SFX.cannon(); }   // our guns on Dourlers, as the fog lifts
        if (!S.crossed && c.x > BX(c.y) + 4) {                                                        // over the brook: a half-battalion sallies against our flank
          S.crossed = true;
          const north = c.y < RY;
          ENEMY.push(unit({ name: 'Mig batalló austríac (sortida)', flag: 'aut', cx: 176, cy: north ? 14 : 108, h: Math.PI, nFiles: 10, hold: 26 }, { ai: false, shoots: false, way: [[150, north ? 18 : 104], [c.x + 20, c.y + (north ? -14 : 14)]], afterWay: { onlyPlayer: true } }));
          clue('sally', 'Compte amb el flanc. Ara que hem passat el rierol, els del turó baixaran a buscar-nos.', 6000);
        }
        if (ENEMY.some(e => e.amb && e.volleys === 0 && e.ph === 'fire')) clue('amb', 'Són darrere les bardisses! Si entrem per un portell del costat, no ens veuran venir.', 6000);
        if (S.t > 60 && !S.crossed) clue('fords', 'El gual del camí és el més fàcil, però també el més vigilat. N\'hi ha un altre al nord i un altre al sud.', 6500);
        // the reserves: Balland falls back, and so must we. Owner, 4 December 2026: they come only once the guns are silent
        // (they used to come after 6 minutes too, and the level could then no longer be won)
        if (!S.res && gunsDown()) {
          S.res = true;
          for (const [y, i] of [[20, 0], [100, 1]]) ENEMY.push(unit({ name: 'Reserva austríaca ' + (i + 1), flag: 'aut', cx: W - 4, cy: y, h: Math.PI, nFiles: 14, hold: 26 }, { reload: 4, last: { x: 110, y: RY } }));
          for (const a of ALLY) { a.state = 'retreat'; a.awayH = Math.PI; }
          reac('alerta', gunsDown() ? '<b>Capità Le Jay:</b> Els canons callen, però arriben les reserves austríaques! Retirada, chasseurs: passarem el rierol en ordre!' : '<b>Capità Le Jay:</b> Arriben les reserves austríaques! Retirada, chasseurs: passarem el rierol en ordre!', 7000);
        }
        if (S.res && !S.back && gunsDown() && c.x < BX(c.y) - 6 && halted() && !co.open && formationName() === 'línia') { S.back = true; reac('aprova', '<b>Capità Le Jay:</b> Ben fet: la bateria calla i hem tornat a passar el rierol sense desfer-nos.', 6000); }
        if (S.res && !gunsDown() && c.x < BX(c.y) - 6) clue('nogun', 'Si no fem callar els canons, la divisió no tornarà a atacar. Encara hi som a temps.', 6000, 'cap');
        for (const a of ALLY) if (a.state === 'retreat' && a.cx < 8) { a.state = ''; a.stay = true; a.home = true; a.h = 0; }
        for (const e of ENEMY) if (e.amb && !e.routed && e.state !== 'retreat' && enAlive(e) <= e.n0 * 0.6) { e.state = 'retreat'; e.awayH = 0; }   // hurt skirmishers fall back towards the hill
        wayTick(dt); sweep(W, H); aiTickAll(dt); lowAllies(dt);
      },
      win: () => !!(co.lv && co.lv.back),
      objectives: [
        { t: 'Fer callar la bateria de Mont Dourlers (2 canons)', ok: () => gunsDown() },
        { t: 'Tornar a passar el Marquais amb ordre i formar la línia', ok: () => !!(co.lv && co.lv.back) },
        { t: 'Fer fora els tiradors de les bardisses (opcional)', ok: () => ENEMY.some(e => e.amb) && ENEMY.filter(e => e.amb).every(gone) },
        { t: 'Mantenir la unitat amb almenys 8 homes', ok: () => totalMen() >= 8 }
      ],
      goalText: 'A trenc d\'alba, amb boira, creua el bocage i el Marquais pel camí que vulguis, fes callar els dos canons de Mont Dourlers i, quan arribin les reserves austríaques, torna a passar el rierol sense desfer-te.',
      endText: 'Ben fet, chasseurs: entre la boira i les bardisses heu fet callar la bateria de Mont Dourlers i heu tornat a passar el Marquais en ordre. Demà, Jourdan atacarà per Wattignies.'
    };
  }

  // ======================================================================================================
  // Level 8 · L'Amalgama (5 March 1794, morning, near Bouillon). The march-past before Representative Gillet among the
  // other battalions of the new demi-brigade, who are parading too: a column crosses the parade ground, a battalion of
  // volunteers falls into disorder and cuts across, the battalion behind presses on. Keep the step at the drum (the pas
  // ordinaire), the dressing and the line in front of the stand: a judge marks you. Then reach your place in the line of
  // the oath before it is read, and ground arms.
  function buildCampaign8() {
    const A = MapKit.A, W = 220, H = 130, sc = [], R = MapKit.rng(88), NORTH = -Math.PI / 2;
    const LANE = { x0: 60, x1: 150, y0: 55, y1: 69 }, LY = 62, OY = 96, SLOT = { x: 118, y: OY }, T_OATH = 390, IDEAL = (LANE.x1 - LANE.x0) / (STEP * PACES.ordinari.cad / 60) * 0.85;
    sc.push(A.field([[-36, -36], [W + 36, -36], [W + 36, H + 36], [-36, H + 36]], { kind: 'meadow' }));
    sc.push(A.road([[0, 120], [60, 118], [140, 119], [W + 30, 117]], { kind: 'track' }), A.road([[170, 119], [186, 70], [194, 14]], { kind: 'lane' }));
    const RED_H = { x: 34, y: 20, r: 15, h: 2.6 }, ROCK = { x: 196, y: 10, r: 16, h: 9 };
    sc.push(A.label('Redoute de la Liberté', RED_H.x, RED_H.y + 17, { kind: 'place', scale: 0.5 }), A.label('Castell de Bouillon', ROCK.x - 2, 30, { kind: 'place', scale: 0.5 }),
      A.label('Tribuna del representant Gillet', 110, 30, { kind: 'abbr', scale: 0.55 }), A.label('Camp des Montagnards', 30, 126, { kind: 'abbr', scale: 0.55 }), A.label('Arbre de la Llibertat', 156, 108, { kind: 'abbr', scale: 0.5 }));
    sc.push(A.building({ x: 195, y: 8, w: 13, h: 6 }), A.building({ x: 201, y: 13, w: 5, h: 5 }), A.tree(156, 104, { kind: 'broad', r: 1.7, seed: 4 }));
    sc.push(A.fence([[96, 46], [124, 46]]), A.fence([[96, 46], [96, 40]]), A.fence([[124, 46], [124, 40]]));
    for (let i = 0; i < 18; i++) { const x = 4 + R() * 212, y = 3 + R() * 18; if (Math.hypot(x - RED_H.x, y - RED_H.y) < 17 || Math.hypot(x - ROCK.x, y - ROCK.y) < 17 || (x > 54 && x < 166)) continue; sc.push(A.tree(x, y, { kind: 'mixed', r: 1 + R() * 0.4, seed: 30 + i })); }
    sc.push(...edgeWoods(A, W, H, 101));
    const civils = [{ x: 110, y: 42, h: Math.PI / 2, uni: 'cvl' }, { x: 106.5, y: 42.5, h: Math.PI / 2, uni: 'of' }, { x: 113.5, y: 42.5, h: Math.PI / 2, uni: 'of' }]
      .concat([100, 103, 117, 120].map(x => ({ x, y: 44, h: Math.PI / 2, uni: 'vb' })), [{ x: 154, y: 50, h: Math.PI / 2, uni: 'of' }]);   // the last: the judge at the end of the lane
    // the line of the oath (y = OY, facing the stand): the battalions that have marched past already, and the places left
    // for the 28e, for us and for the Éclaireurs
    const SLOTS = [70, 78, 86, 94, 102, 110, 118, 126, 134, 142], OURS = 118, S28 = 102, SEC = 134;
    const P = k => ALLY.find(a => a.par === k);
    const mark = S => Math.max(0, Math.min(100, Math.round(Math.min(100, 100 * S.good / IDEAL) - S.pen - S.bad * 0.6)));
    const steps = [
      intro('L\'Amalgama', 'Prop de Bouillon · 5 de març de 1794 · matí',
        ['«Avui no hi ha batalla, chasseurs. Però el representant Gillet ens mira, i un jutge puntuarà la desfilada.»',
          '«Desfilarem davant la tribuna amb els altres batallons. Alguns ens creuaran el camí, i els voluntaris encara no saben marcar el pas.»',
          '«Pas ordinari, al ritme del tambor, i la línia ben alineada. Després, cadascú al seu lloc per al jurament, abans que comenci.»'],
        'Passa per davant de la <b>tribuna</b> seguint el <b>camí de la desfilada</b>, en línia, al <b>pas ordinari</b> i ben <b>alineat</b>: el jutge et puntua. Altres batallons també desfilen, i n\'hi ha que creuen el camp: no hi topis ni els barris el pas. Després porta la companyia al seu <b>lloc del jurament</b> (de cara a la tribuna) abans que comenci, i fes <b>Reposez</b>.'),
      step('L\'Amalgama', () => { const S = co.lv; if (!S) return ''; const left = Math.max(0, T_OATH - S.t), mm = Math.floor(left / 60), ss = Math.floor(left % 60);
        return 'Nota del jutge: <b>' + (S.inLane || S.passed ? mark(S) : '—') + '</b> / 100 · Jurament ' + (S.oath > 0 ? '<b>ara</b>' : 'en <b>' + mm + ':' + String(ss).padStart(2, '0') + '</b>') + (S.inLane && S.why ? ' · <i>' + S.why + '</i>' : ''); })
    ];
    return {
      judge: () => co.lv ? mark(co.lv) : 0,                                  // the score: his mark takes the part of the enemies (index.html, scoreCalc)
      w: W, h: H, pad: 36, start: { x: 24, y: 112 }, obstacles: [], scene: MapKit.scene(sc), zone: null, musket: true, skirm: true, driftScale: 1.6, goalHeading: 0,
      advanced: true, warnDisorder: true, mounds: [RED_H, ROCK], civils, minMen: 1,
      tutorial: { steps, figs: [], startAtencio: true, resetStep: () => 1 },
      over(ctx, M, mini) {
        if (mini || !co.lv) return;
        ctx.save(); ctx.strokeStyle = 'rgba(31,58,120,.35)'; ctx.setLineDash([0.5 * M, 0.9 * M]); ctx.lineWidth = Math.max(1, 0.1 * M);
        if (MK()) { ctx.strokeStyle = 'rgba(232,182,52,.85)'; ctx.setLineDash([1.2 * M, 0.8 * M]); ctx.lineWidth = Math.max(2, 0.22 * M); }   // 3D port: the lane, plainly
        for (const y of [LANE.y0, LANE.y1]) { ctx.beginPath(); ctx.moveTo(LANE.x0 * M, y * M); ctx.lineTo(LANE.x1 * M, y * M); ctx.stroke(); }
        ctx.restore();
        if (!co.lv.inSlot) ring(ctx, M, SLOT.x, SLOT.y, 3.5, GOLD, true);
      },
      onReset() {
        co.lv = { t: 0, good: 0, bad: 0, pen: 0, inLane: false, passed: false, why: '', hitT: 0, blockT: 0, cross: false, vol: false, inSlot: false, oath: 0, armsDown: false, done: false, failed: false, clue: {} };
        co.members.forEach(m => { if ((m.file * 5 + m.rank * 3) % 3 === 0) m.uni = 'vb'; });             // the volunteers mixed into our company
        for (const x of SLOTS) if (x !== OURS && x !== S28 && x !== SEC) ALLY.push(unit({ name: x < S28 ? '28e bataillon de chasseurs' : '9e bataillon de chasseurs', flag: '9e', uni: 'al', cx: x, cy: OY, h: NORTH, nFiles: 6 }, { script: true, noRetreat: true, ai: false }));
        // the 28e marches past ahead of us, the Éclaireurs behind us; each to its place in the line of the oath
        const lane = (x) => [[LANE.x0 - 4, LY], [LANE.x1 + 6, LY], [LANE.x1 + 10, 80], [x, 80], [x, OY]];   // from the end of the lane, along the front of the line, and into the place from the front
        ALLY.push(unit({ name: '28e bataillon de chasseurs (desfila davant)', flag: '9e', uni: 'al', cx: 40, cy: LY, h: 0, nFiles: 10 }, { script: true, ai: false, noRetreat: true, par: 'p28', way: lane(S28), wait: 0, face: NORTH }));
        ALLY.push(unit({ name: 'Éclaireurs de la Meuse (desfilen darrere)', flag: 'frl', uni: 'vb', cx: 6, cy: 100, h: 0, nFiles: 10 }, { script: true, ai: false, noRetreat: true, par: 'pec', way: [[30, 90], [44, LY + 2]].concat(lane(SEC)), wait: 40, face: NORTH }));
      },
      tick(dt) {
        if (screen !== 'game' || paused || tutOpen() || TUT.step < 1 || !co.lv) return;
        const S = co.lv; S.t += dt;
        const c = unitCentre();
        // the column that crosses the parade ground (north to south), and the volunteers who fall into disorder and cut across
        if (!S.cross && S.t > 55) { S.cross = true; ALLY.push(unit({ name: 'Batalló de línia (creua el camp)', flag: 'frl', uni: 'ln', cx: 60, cy: 4, h: Math.PI / 2, nFiles: 8 }, { script: true, ai: false, noRetreat: true, par: 'pcx', way: [[60, 126]] })); clue('cross', 'Compte: una columna creua el camp de nord a sud. Si hi topem davant la tribuna, el jutge ho apuntarà.', 6000, 'louis'); }
        const p28 = P('p28'); if (!S.vol && p28 && (p28.cy > 72 || !p28.way) && (c.x > 80 && inRect(c, LANE) || S.t > 230)) { S.vol = true; ALLY.push(unit({ name: 'Volontaires de la Meuse (desordenats)', flag: 'frl', uni: 'vb', cx: 146, cy: 4, h: Math.PI / 2, nFiles: 9 }, { script: true, ai: false, noRetreat: true, par: 'pvol', dis: true, way: [[146, 90], [W + 4, 92]] })); reac('alerta', '<b>Louis:</b> Mireu aquells voluntaris! Han perdut el pas i ens tallen el camí!', 5000); }
        for (const a of ALLY) if (a.dis && a.way) aiDis(a, 0.5);
        // the parade battalions march by the drill and halt while the way ahead is taken; at the end they face the stand
        for (const a of ALLY) if (a.par) {
          if (!a.way) { if (a.face !== undefined) DRILL.turnTo(a, a.face, dt); if (a.par === 'pcx' || a.par === 'pvol') { a.routed = a.cy > H - 2 || a.cx > W - 2; } continue; }
          if (a.wait > 0) { a.wait -= dt; continue; }
          const p = a.way[0]; if (!p) { delete a.way; continue; }
          const blk = blockedAhead(a, 2.6);
          if (blk) { if (blk === 'co') S.blockT += dt; continue; }
          if (sMarch(a, p[0], p[1], dt, 0.8) <= 1.2) a.way.shift();
        }
        // the judge: in front of the stand, in line, at the pas ordinaire, facing along the lane and dressed (with this level's
        // drift, 1.6 as in the web game, a line that set off dressed keeps an RMS of about 0.10; a jostle pushes it past 0.15)
        S.inLane = inRect(c, LANE);
        if (S.inLane) {
          S.passed = S.passed || c.x > LANE.x1 - 6;
          const marching = co.state === 'marxa', line = formationName() === 'línia', pace = co.pace === 'ordinari', head = facing(0), rms = disorderRms();
          if (marching && line && pace && head && rms <= 0.12) { S.good += dt; S.why = ''; }
          else { S.why = !marching ? 'aturat al camí de la desfilada' : !line ? 'fora de línia' : !pace ? 'fora del pas del tambor (pas ordinari)' : !head ? 'fora del camí de la desfilada' : rms > 0.15 ? 'la línia es desalinea' : ''; if (S.why) S.bad += dt; }
          if (S.why === 'la línia es desalinea') clue('dress', 'La línia es desfà! Feu un <b>Alignement</b> abans que el jutge ho vegi.', 5000, 'cap');
        }
        // into another battalion: the judge notes it, and the men are jostled out of their places
        S.hitT = Math.max(0, S.hitT - dt);
        const near = ALLY.some(a => !a.routed && a.men.some(v => v.alive && co.members.some(m => Math.hypot(m.x - v.x, m.y - v.y) < 0.9)));
        if (near) { for (const m of co.members) { m.qx = (m.qx || 0) + (Math.random() - 0.5) * 0.04; m.qy = (m.qy || 0) + (Math.random() - 0.5) * 0.04; }
          if (S.hitT <= 0) { S.hitT = 4; S.pen += 6; reac('decebut', '<b>Louis:</b> Ens hem ficat dins d\'un altre batalló! El jutge ho ha vist.', 4000); } }
        if (S.blockT > 6) { S.blockT = 0; S.pen += 4; reac('louis', '<b>Louis:</b> Fem esperar el batalló del darrere! Hem d\'avançar o fer-los lloc.', 4000); }
        // the oath: in our place, halted, in line and facing the stand when it is read
        S.inSlot = Math.hypot(c.x - SLOT.x, c.y - SLOT.y) < 3.5 && halted() && formationName() === 'línia' && facing(NORTH);
        const ready = S.inSlot && ['p28', 'pec'].every(k => { const a = P(k); return a && !a.way; });
        if (S.oath === 0 && (S.t >= T_OATH || ready)) {
          if (!S.inSlot) { if (!S.failed) { S.failed = true; deathRetry('Has arribat tard al jurament: torna-ho a provar'); } return; }
          if (!S.passed) { if (!S.failed) { S.failed = true; deathRetry('No has desfilat davant la tribuna: torna-ho a provar'); } return; }
          S.oath = 0.001; reac('serios', '<b>Capità Le Jay:</b> Silenci! El representant Gillet llegeix el jurament: llibertat, igualtat o la mort!', 6000);
        }
        if (S.oath > 0 && !S.done) {
          const was = S.oath; S.oath += dt;
          if (was < 6 && S.oath >= 6) { SFX.cry(20, 0.15); reac('assenyala', '<b>Capità Le Jay:</b> Ho jurem! I ara, armes a terra: <b>Reposez</b>.', 6000); }
          if (S.oath >= 6 && co.arm === 'repose') {
            const n = mark(S); for (const a of ALLY) a.rest = true;
            if (n < 50) { if (!S.failed) { S.failed = true; deathRetry('El jutge només t\'ha donat ' + n + ' punts de 100: torna-ho a provar'); } return; }
            S.armsDown = true; S.done = true; level.endText = 'Molt bé, chasseurs: el jutge ens ha donat ' + n + ' punts de 100. Des d\'avui, casaques verdes i blaves, som tots la 9e demi-brigade légère.';
            reac('aprova', '<b>Capità Le Jay:</b> ' + n + ' punts! Bona desfilada, chasseurs. <b>Vive la République!</b>', 6500);
          }
        }
        if (S.t > T_OATH - 90 && !S.passed) clue('late', 'Aviat llegiran el jurament, i encara no hem desfilat. Afanyem-nos!', 5000);
        if (S.passed && !S.inSlot) clue('slot', 'El nostre lloc és al mig de la línia del jurament, entre el 28e i els Éclaireurs, de cara a la tribuna.', 6000);
      },
      win: () => !!(co.lv && co.lv.done),
      objectives: [
        { t: 'Desfilar davant la tribuna en línia, al pas del tambor i ben alineat', ok: () => !!(co.lv && co.lv.passed) },
        { t: 'Arribar al teu lloc del jurament abans que comenci', ok: () => !!(co.lv && (co.lv.oath > 0)) },
        { t: 'Jurar i deixar les armes a terra (Reposez)', ok: () => !!(co.lv && co.lv.armsDown) },
        { t: 'Treure com a mínim 50 punts del jutge', ok: () => !!(co.lv && co.lv.passed && mark(co.lv) >= 50) }
      ],
      goalText: 'Desfila davant del representant Gillet entre els altres batallons, al pas del tambor i sense perdre l\'alineació, esquiva les columnes que creuen i els voluntaris desordenats, i arriba al teu lloc del jurament abans que comenci.',
      endText: 'Molt bé, chasseurs: ni un home fora de lloc. Des d\'avui, casaques verdes i blaves, som tots la 9e demi-brigade légère.'
    };
  }

  // ======================================================================================================
  // Level 9 · Les redoutes de Thuin (10 May 1794, 3 a.m. to dawn). Three ways through the wood (the narrow path, for
  // «Files en arrière», the north ride and the south ride by the Sambre), Austrian patrols in the dark, and three earth
  // redoubts: choose the one to storm. Silence until the assault: a shot, or a patrol that sees you, wakes the garrisons,
  // unmasks the guns and brings the reserve from Thuin. Marceau's columns storm the others once the assault begins.
  function buildCampaign9() {
    const A = MapKit.A, W = 200, H = 90, sc = [], obs = [], walls = [], cover = [], R = MapKit.rng(99), PY = 45;
    const MSG = 'Has topat amb els arbres: per aquí el bosc és massa espès';
    const X0 = 18, WX = 108, PC = PY + 1, HW = 2.6;
    sc.push(A.field([[-36, -36], [W + 36, -36], [W + 36, H + 36], [-36, H + 36]], { kind: 'meadow' }));
    // the wood, and the ways through it: open rectangles cut out of it
    const OPEN = [{ x0: X0, x1: 40, y0: 36, y1: 56 }, { x0: 40, x1: 80, y0: PC - HW, y1: PC + HW }, { x0: 80, x1: WX, y0: 36, y1: 56 },       // the narrow path
      { x0: X0, x1: 66, y0: 16, y1: 26 }, { x0: 58, x1: WX, y0: 8, y1: 18 }, { x0: 58, x1: 66, y0: 8, y1: 26 },                                  // the north ride, with its bend
      { x0: X0, x1: WX, y0: 70, y1: 80 }];                                                                                                        // the south ride
    const ys = [...new Set([-40, H + 40, ...OPEN.flatMap(o => [o.y0, o.y1])])].sort((a, b) => a - b), WOOD = [];
    for (let i = 0; i + 1 < ys.length; i++) {
      const y0 = ys[i], y1 = ys[i + 1], ym = (y0 + y1) / 2, iv = OPEN.filter(o => o.y0 <= ym && o.y1 >= ym).map(o => [o.x0, o.x1]).sort((a, b) => a[0] - b[0]);
      let x = X0; for (const [a, b] of iv) { if (a > x) WOOD.push({ x0: x, x1: a, y0, y1 }); x = Math.max(x, b); } if (x < WX) WOOD.push({ x0: x, x1: WX, y0, y1 });
    }
    WOOD.forEach((r, i) => { const w = A.wood([[r.x0, r.y0], [r.x1, r.y0], [r.x1, r.y1], [r.x0, r.y1]], { kind: i % 2 ? 'broad' : 'mixed', spacing: 2.4, seed: 41 + i }); sc.push(w); cover.push(...w.trees); obs.push(Object.assign({ msg: MSG }, { x0: r.x0 + 0.4, x1: r.x1 - 0.4, y0: r.y0 + 0.4, y1: r.y1 - 0.4 })); });
    sc.push(A.road([[0, PY], [X0 + 16, PY], [40, PC], [80, PC], [86, PY], [150, PY], [W + 30, PY - 1]], { kind: 'track' }), A.road([[0, 21], [62, 21], [62, 13], [WX + 10, 13]], { kind: 'lane' }), A.road([[0, 75], [WX + 20, 75], [150, 70]], { kind: 'lane' }));
    sc.push(A.river([[110, H + 6], [150, H - 2], [W + 36, H - 5]], { width: 9 }), A.label('El Sambre', 170, H - 9, { kind: 'water', scale: 0.55 }));
    // the redoubts on the bare slope, and Thuin on its spur
    const RED = [{ x: 156, y: 20, k: 'N' }, { x: 164, y: PY, k: 'C' }, { x: 156, y: 70, k: 'S' }];
    for (const [x, y, w, h, k] of [[190, 30, 5, 5], [195, 38, 5, 6], [194, 52, 6, 5], [189, 60, 5, 5], [196, 66, 4, 5], [192, 45, 3.5, 6, 'church']]) {
      sc.push(A.building({ x, y, w, h, kind: k || 'house' })); const r = { x0: x - w / 2, y0: y - h / 2, x1: x + w / 2, y1: y + h / 2 }; obs.push(Object.assign({ msg: 'Has topat amb una casa de Thuin: torna-ho a provar' }, r)); walls.push(r);
    }
    sc.push(...edgeWoods(A, W, H, 111));
    sc.push(A.label('Bosc de Thuin', 40, 4, { kind: 'place', scale: 0.55 }), A.label('Thuin', 190, 20, { kind: 'town', scale: 0.7 }), A.label('Reductes', 150, 6, { kind: 'place', scale: 0.5 }));
    const TZ = { x: 184, y: PY, r: 7 };
    // the patrols: a line of jägers walking between two points, by the drill; they see within a cone in the dark
    const PATS = [{ name: 'Patrulla austríaca de l\'avançada', a: [132, 16], b: [132, 68], nf: 5 }, { name: 'Patrulla austríaca del camí del nord', a: [70, 13], b: [104, 13], nf: 3 },
      { name: 'Patrulla austríaca del Sambre', a: [114, 78], b: [146, 82], nf: 4 }];
    const SEE = { r: 18, near: 8, half: 1.0, fill: 4.5 };
    const RNAME = { N: 'del nord', C: 'del mig', S: 'del sud' };                 // the redoubts as the men call them (never the id)
    const pats = () => ENEMY.filter(e => e.pat !== undefined), reds = () => ENEMY.filter(e => e.red), fallen = () => reds().filter(gone);
    const steps = [
      intro('Els reductes de Thuin', 'Thuin · 10 de maig de 1794 · 3 de la matinada',
        ['«Ni un llum ni un tret, chasseurs. Creuarem el bosc a les fosques i caurem sobre un reducte abans que se n\'adonin.»',
          '«Hi ha tres camins pel bosc i tres reductes. Nosaltres n\'atacarem un. Quan les columnes de Marceau ens sentin atacar, atacaran els altres.»',
          '«On el camí s\'estreny, farem passar unes quantes fileres enrere. I al reducte, a la baioneta.»'],
        'Arriba als <b>reductes</b> sense que et descobreixin les <b>patrulles</b> i sense disparar: un tret o una patrulla que et vegi desperta la guarnició, destapa els canons i fa venir la reserva de Thuin. Tria quin reducte assaltes i pren-lo a la <b>baioneta</b>; després entra a <b>Thuin</b>. Pel <b>camí estret</b> del mig, prova <b>4 files de gauche en arrière – Marche</b> i, en sortir, <b>Files de gauche en ligne – Marche</b>.'),
      step('Thuin', () => { const S = co.lv; if (!S) return ''; return (S.alarm ? '<b>Alarma!</b> La guarnició és desperta. ' : 'Silenci: <b>cap tret</b> fins a l\'assalt. ') + 'Reductes presos: <b>' + fallen().length + ' / 3</b>' + (S.mine ? ' (el teu ✓)' : '') + (fallen().length >= 2 ? ' · Entra a <b>Thuin</b>.' : ''); })
    ];
    return {
      w: W, h: H, pad: 36, freeStab: true, localStab: true, start: { x: 6, y: PY }, obstacles: obs, scene: MapKit.scene(sc), zone: null, musket: true, skirm: true, driftScale: 0.5, goalHeading: 0,
      cover, walls, minMen: 8, night: true, fogR: 42, fea: true, mounds: RED.map(r => ({ x: r.x, y: r.y, r: 7, h: 1.6 })),
      feaHl: () => !co.fea && unitCentre().x > 22 && unitCentre().x < 40 && Math.abs(unitCentre().y - PY) < 10 ? 'b4' : co.fea && unitCentre().x > 82 ? 'l' : null,
      guns: RED.map((r, i) => ({ x: r.x + 2.5, y: r.y, h: Math.PI, name: 'Canó lleuger austríac ' + (i + 1), crew: 4, adv: true, half: true, range: 60, vis: 40, cone: 1.0, can: 14, rt: 18, rot: 0.3 })),
      tutorial: { steps, figs: [], startAtencio: true, resetStep: () => 1 },
      learn: { id: 'EP-61', name: 'Files en arrière', text: 'Fes-la servir quan el camí s\'estreny: les fileres de l\'extrem passen darrere el flanc i, quan torna a haver-hi lloc, tornen a la línia.' },
      over(ctx, M, mini) {
        if (mini || !co.lv) return;
        ctx.save(); ctx.strokeStyle = '#5a4128'; ctx.lineWidth = Math.max(1, 0.14 * M); ctx.lineCap = 'round';
        for (const r of RED) { ctx.beginPath(); for (let a = Math.PI * 0.45; a <= Math.PI * 1.55; a += 0.12) { const x = r.x + Math.cos(a) * 5.5, y = r.y + Math.sin(a) * 5.5; ctx.moveTo(x * M, y * M); ctx.lineTo((x + Math.cos(a) * 0.9) * M, (y + Math.sin(a) * 0.9) * M); } ctx.stroke(); }
        ctx.restore();
        if (fallen().length >= 2 && !co.lv.done) ring(ctx, M, TZ.x, TZ.y, TZ.r, GOLD, true);
        for (const e of pats()) if (!e.alertP && standing(e)) {                                     // the patrols' cone, faint: what they can see in the dark
          if (MK()) { MK().cone(ctx, M, e.cx, e.cy, SEE.r, e.h, SEE.half, co.lv.det || 0); continue; }
          ctx.save(); ctx.fillStyle = 'rgba(212,176,48,.10)'; ctx.beginPath(); ctx.moveTo(e.cx * M, e.cy * M); ctx.arc(e.cx * M, e.cy * M, SEE.r * M, e.h - SEE.half, e.h + SEE.half); ctx.closePath(); ctx.fill(); ctx.restore();
        }
      },
      onReset() {
        co.lv = { t: 0, det: 0, alarm: false, assault: false, out: false, mine: null, shot0: co.lastShot || 0, done: false, clue: {}, usedFea: false };
        PATS.forEach((p, i) => ENEMY.push(unit({ name: p.name, flag: 'aut', cx: p.a[0], cy: p.a[1], h: Math.atan2(p.b[1] - p.a[1], p.b[0] - p.a[0]), nFiles: p.nf, hold: 26, picket: true }, { pat: i, ai: false, shoots: false, leg: 1, rest: 0 })));
        RED.forEach((r, i) => ENEMY.push(holder({ name: 'Guarnició del reducte ' + RNAME[r.k], flag: 'aut', cx: r.x - 1.5, cy: r.y, h: Math.PI, nFiles: 8 }, { red: r.k, hold: 9, noRetreat: true, picket: true })));
      },
      tick(dt) {
        if (!tick0()) { detBar(0); return; }
        const S = co.lv; S.t += dt;
        const c = unitCentre();
        if (co.fea) S.usedFea = true;
        const alarm = (why) => {
          if (S.alarm) return; S.alarm = true; detBar(0); if (why !== 'assault') S.alarmBefore = true;
          for (const e of reds()) { e.hold = HOLDR; e.ph = 'move'; }
          for (const e of pats()) if (standing(e)) { e.ai = true; e.shoots = true; e.ph = 'move'; e.alertP = true; e.stay = false; e.hold = 26; }
          const tgt = RED.slice().sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y))[0];
          ENEMY.push(unit({ name: 'Reserva austríaca de Thuin', flag: 'aut', cx: 186, cy: tgt.y < PY ? 34 : 58, h: Math.PI, nFiles: 12, hold: 30 }, { ai: false, shoots: false, way: [[tgt.x + 10, tgt.y]], noRetreat: true }));
          reac('alerta', why === 'shot' ? '<b>Louis:</b> Algú ha disparat! Ara tota la línia austríaca és desperta!' : why === 'seen' ? '<b>Louis:</b> La patrulla ens ha vist! Donen l\'alarma als reductes!' : '<b>Capità Le Jay:</b> A l\'assalt! Ja no cal fer silenci: a la baioneta!', 5500);
          if (why !== 'assault') clue('alarm', 'Ara ja ens esperen. Si n\'agafem un pel costat, potser encara el prendrem.', 6000);
        };
        // silence: a shot before the assault wakes them
        if (!S.alarm && !S.assault && (co.lastShot || 0) > S.shot0) alarm('shot');
        // the patrols walk their beat by the drill; each sees our men within its cone, nearer and quicker in the open
        let see = 0;
        for (const e of pats()) {
          if (!standing(e) || e.ai) continue;
          if (e.rest > 0) { e.rest -= dt; } else { const p = PATS[e.pat], tg = e.leg ? p.b : p.a; if (sMarch(e, tg[0], tg[1], dt, 0.6) <= 0.8) { e.leg = 1 - e.leg; e.rest = 8; } }
          if (S.alarm) continue;
          let n = 0, dmin = 1e9;
          for (const m of co.members) { const d = Math.hypot(m.x - e.cx, m.y - e.cy); if (d < SEE.r && Math.abs(wrapA(Math.atan2(m.y - e.cy, m.x - e.cx) - e.h)) < SEE.half && !losBlocked(e.cx, e.cy, m.x, m.y)) { n++; dmin = Math.min(dmin, d); } }
          if (n >= Math.max(2, co.members.length * 0.15)) see = Math.max(see, dmin < SEE.near ? 9 : (1.7 - dmin / SEE.r) * (co.state === 'marxa' && co.pace !== 'ordinari' ? 1.6 : 1));
          if (enAlive(e) < e.n0 && enAlive(e) > 0) alarm('seen');                              // a patrol hurt but not wiped out runs to the redoubts
        }
        if (!S.alarm) { S.det = see > 0 ? S.det + dt / SEE.fill * see : Math.max(0, S.det - dt / SEE.fill * 1.5); detBar(S.det); if (S.det >= 1) alarm('seen'); }
        // masked guns: they hold their fire until the alarm
        if (!S.alarm) for (const g of GUNS) if (g.adv) g.reload = Math.max(g.reload, 3);
        // the assault: within 16 m of a redoubt the company storms it, and Marceau's columns come out of the wood beside us
        const near = RED.find(r => Math.hypot(c.x - r.x, c.y - r.y) < 16);
        if (near && !S.assault) { S.assault = true; alarm('assault'); }
        if ((S.assault || S.alarm) && !S.out) {
          S.out = true;
          const others = RED.filter(r => r !== near);
          ALLY.push(unit({ name: 'Companyia del 9e (Marceau)', flag: '9e', cx: WX + 2, cy: 13, h: 0, nFiles: 8, hold: 22 }, { noRetreat: true, last: { x: (others[0] || RED[0]).x, y: (others[0] || RED[0]).y } }));
          ALLY.push(unit({ name: 'Batalló de la divisió Marceau', flag: 'frl', uni: 'ln', cx: WX + 2, cy: 75, h: 0, nFiles: 12, hold: 22 }, { noRetreat: true, last: { x: (others[1] || RED[2]).x, y: (others[1] || RED[2]).y } }));
          reac('assenyala', '<b>Louis:</b> Les columnes de Marceau surten del bosc al nostre costat!', 4500);
        }
        for (const e of reds()) if (gone(e) && !e.fallenSeen) { e.fallenSeen = true; const r = RED.find(q => q.k === e.red);
          if (!S.mine && Math.hypot(c.x - r.x, c.y - r.y) < 14) { S.mine = r.k; reac('aprova', '<b>Capità Le Jay:</b> El reducte ' + RNAME[r.k] + ' és nostre! Els altres els ataca Marceau.', 5000); }
          else reac('aprova', '<b>Louis:</b> Ha caigut un altre reducte. En queden <b>' + (3 - fallen().length) + '</b>.', 4000); }
        if (!S.mine) { const r = RED.find(q => fallen().some(e => e.red === q.k) && Math.hypot(c.x - q.x, c.y - q.y) < 8); if (r && !enemyIn(p => Math.hypot(p.x - r.x, p.y - r.y) < 12)) { S.mine = r.k; reac('aprova', '<b>Capità Le Jay:</b> Ens hem fet forts al reducte ' + RNAME[r.k] + '. Ara, cap a Thuin!', 5000); } }   // fallen before we got there: we hold it
        if (!S.done && S.mine && fallen().length >= 2 && Math.hypot(c.x - TZ.x, c.y - TZ.y) < TZ.r && halted()) { S.done = true; reac('aprova', '<b>Capità Le Jay:</b> Thuin és nostra, chasseurs! Marceau estarà content.', 5500); }
        if (S.t > 30 && c.x < 40) clue('ways', 'Hi ha tres camins. El del mig és curt però estret. El del nord fa marrada. El del sud surt al prat del Sambre, ben a la vista.', 6500);
        if (!S.alarm && S.det > 0.3) clue('det', 'Compte, que ens poden veure. Al pas ordinari fem menys soroll.', 4500);
        wayTick(dt); sweep(W, H); aiTickAll(dt); lowAllies(dt);
      },
      win: () => !!(co.lv && co.lv.done),
      objectives: [
        { t: 'Arribar als reductes sense donar l\'alarma (opcional)', ok: () => !!(co.lv && co.lv.assault && !co.lv.alarmBefore) },
        { t: 'Prendre un reducte a la baioneta (el que triïs)', ok: () => !!(co.lv && co.lv.mine) },
        { t: 'Que caiguin com a mínim dos reductes', ok: () => fallen().length >= 2 },
        { t: 'Entrar a Thuin', ok: () => !!(co.lv && co.lv.done) },
        { t: 'Mantenir la unitat amb almenys 8 homes', ok: () => totalMen() >= 8 }
      ],
      goalText: 'Creua el bosc de nit pel camí que triïs sense que et vegin les patrulles i sense disparar, assalta a la baioneta el reducte que vulguis, deixa que Marceau faci la resta i entra a Thuin.',
      endText: 'Molt bé, chasseurs: heu passat el bosc a les fosques, heu pres el vostre reducte a la baioneta i Thuin és de la República.'
    };
  }

  // ======================================================================================================
  // Level 10 · El pont de Châtelet (22 May 1794, afternoon, heavy rain). Hold the bridgehead while the army's wagons go
  // over: the Austrians come by the Charleroi road, the northern track and the marsh, and some columns make for the
  // fords above and below the bridge to cut it. The wagons only move while the bridge is safe. Then back over the
  // bridge, the carabiniers first. Rain: wet powder (misfires on both sides) and mud.
  function buildCampaign10() {
    const A = MapKit.A, W = 190, H = 104, sc = [], obs = [], walls = [], cover = [], R = MapKit.rng(110), RX = 70, BY = 52, NW = 14;
    const MSG = 'Has topat amb una casa de Châtelet: torna-ho a provar';
    const BACK = { x0: 30, x1: 54, y0: 44, y1: 60 }, FN = { x: RX, y: 14 }, FS = { x: RX, y: 90 }, BE = { x: RX + 12, y: BY }, BW = { x: RX - 12, y: BY };
    sc.push(A.field([[-36, -36], [W + 36, -36], [W + 36, H + 36], [-36, H + 36]], { kind: 'meadow' }));
    sc.push(A.field([[RX + 10, 74], [150, 76], [150, H + 4], [RX + 10, H + 4]], { kind: 'marsh', seed: 7 }), A.pond([[100, 86], [116, 84], [120, 92], [104, 95]]), A.pond([[128, 82], [138, 83], [136, 90], [126, 89]]));
    sc.push(A.road([[-30, BY], [BW.x, BY]], { kind: 'main' }), A.road([[BE.x, BY], [130, BY + 1], [W + 30, BY]], { kind: 'main' }), A.road([[BE.x, BY], [98, 30], [122, -36]], { kind: 'track' }), A.road([[BE.x + 2, BY + 2], [110, 70], [168, H + 30]], { kind: 'track' }));
    sc.push(A.river([[RX, -36], [RX + 1, 30], [RX - 1, 70], [RX, H + 36]], { width: 14, water: true }), A.bridge(RX, BY, 0, { span: 24, width: 7, label: 'Pont de Châtelet' }), A.ford(FN.x, FN.y, 0, { n: 9, seed: 3 }), A.ford(FS.x, FS.y, 0, { n: 9, seed: 4 }));
    houses(A, sc, obs, walls, R, BY - 9.5, 7, 6, RX - 10); houses(A, sc, obs, walls, R, BY + 9.5, 7, 6, RX - 10);
    houses(A, sc, obs, walls, R, 26, 7, 10, RX - 14, [[30, 40]]); houses(A, sc, obs, walls, R, 78, 7, 10, RX - 14, [[24, 34]]);
    for (let i = 0; i < 16; i++) { const x = RX + 14 + R() * 96, y = 6 + R() * 20; if (Math.abs(y - (30 + (x - 98) * -2.4)) < 4) continue; sc.push(A.tree(x, y, { kind: 'broad', r: 1.1, seed: i })); cover.push({ x, y, r: 1.2 }); }
    for (let i = 0; i < 8; i++) { const x = 92 + R() * 50, y = 62 + R() * 10; sc.push(A.tree(x, y, { kind: 'mixed', r: 1, seed: 40 + i })); cover.push({ x, y, r: 1.1 }); }
    sc.push(...edgeWoods(A, W, H, 121));
    sc.push(A.label('Châtelet', 34, 18, { kind: 'town', scale: 0.7 }), A.label('El Sambre', RX + 1, 70, { kind: 'water', scale: 0.6 }), A.label('Cap a Charleroi', 156, BY + 3, { kind: 'abbr', scale: 0.55 }),
      A.label('Gual del nord', RX + 9, FN.y - 4, { kind: 'abbr', scale: 0.5 }), A.label('Gual del sud', RX + 9, FS.y + 5, { kind: 'abbr', scale: 0.5 }));
    const mudK = () => { const c = unitCentre(); if (Math.abs(c.x - RX) >= 7) return 0.8; if (Math.abs(c.y - BY) <= 3.6) return 0.8; return [FN, FS].some(f => Math.abs(c.y - f.y) < 4) ? 0.4 : 0.12; };
    // the army over the bridge behind us: men and drivers in a stream down the Charleroi road and over to Châtelet
    const PATH = DRILL.roadPath([[150, BY + 1], [BE.x, BY], [BW.x, BY], [20, BY]]);
    const civils = [];
    // the waves: [time, name, files, start, way (null: straight to the AI), flank]
    const WAVES = [[8, 'Columna austríaca (Charleroi)', 10, [W - 4, BY], null], [40, 'Jàgers austríacs', 6, [118, 2], null, { jager: true }], [55, 'Columna austríaca (camí del nord)', 10, [124, 2], null],
      [85, 'Columna austríaca cap al gual del sud', 10, [166, H - 2], [[120, 96], [FS.x + 9, FS.y], [FS.x - 9, FS.y], [BW.x - 4, BY + 12]], 'S'], [120, 'Columna austríaca (Charleroi)', 12, [W - 4, BY + 4], null],
      [150, 'Columna austríaca cap al gual del nord', 10, [124, 2], [[104, 10], [FN.x + 9, FN.y], [FN.x - 9, FN.y], [BW.x - 4, BY - 12]], 'N'], [185, 'Columna austríaca (els aiguamolls)', 10, [166, H - 2], null],
      [215, 'Columna austríaca (Charleroi)', 14, [W - 4, BY], null]];
    const SHOUT = { 'Columna austríaca (Charleroi)': 'Una columna austríaca per la carretera de Charleroi!', 'Jàgers austríacs': 'Jàgers austríacs al bosc del nord!',
      'Columna austríaca (camí del nord)': 'Una columna austríaca pel camí del nord!', 'Columna austríaca (els aiguamolls)': 'Una columna austríaca pels aiguamolls!' };
    const threat = () => ENEMY.some(e => !e.gun && standing(e) && (e.cx < RX - 2 || Math.hypot(e.cx - BE.x, e.cy - BE.y) < 22));
    const car = () => ALLY.find(a => a.carab);
    const steps = [
      intro('El pont de Châtelet', 'Châtelet · 22 de maig de 1794 · tarda, pluja',
        ['«Tot l\'exèrcit ha de passar per aquest pont, chasseurs, i els austríacs ens trepitgen els talons.»',
          '«Amb aquesta pluja, la meitat dels trets fallaran. Deixeu-los acostar abans de tirar.»',
          '«I no mireu només endavant. El Sambre té guals: si els austríacs el passen, ens tallen el pont per l\'esquena.»'],
        'Els <b>carros</b> només passen mentre el <b>pont</b> és lliure: cap austríac a menys de 22 m del cap de pont ni a l\'altra banda del Sambre. Els austríacs vindran per la carretera, pel camí del nord i pels aiguamolls, i alguns aniran als <b>guals</b>. Amb la pluja, <b>la meitat dels trets fallen</b> (també els seus) i el fang t\'alenteix. Quan passi l\'últim carro, deixa passar els carabiniers i creua el pont fins a <b>Châtelet</b>.'),
      step('El pont', () => { const S = co.lv; if (!S) return ''; return S.phase === 0 ? 'Carros que han de passar: <b>' + S.wag + ' / ' + NW + '</b> · El pont: <b>' + (threat() ? 'amenaçat! Els carros s\'aturen' : 'lliure') + '</b>' : !S.carOver ? 'Els <b>carabiniers</b> passen el pont. Cobreix-los.' : 'Creua el <b>pont</b> i atura\'t a <b>Châtelet</b>.'; })
    ];
    return {
      w: W, h: H, pad: 36, freeStab: true, localStab: true, start: { x: 98, y: 46 }, obstacles: obs, scene: MapKit.scene(sc), zone: null, musket: true, skirm: true, driftScale: 0.5, goalHeading: 0,
      cover, walls, mudK, minMen: 6, rain: true, misfire: 0.5, civils,
      guns: [24, 80].map((y, i) => ({ x: 176, y, h: Math.PI, name: 'Canó austríac ' + (i + 1), crew: 4, adv: true, half: true, range: 75, vis: 60, cone: 1.0, can: 25, rt: 18, rot: 0.3 })),
      tutorial: { steps, figs: [], startAtencio: true, resetStep: () => 1 },
      over(ctx, M, mini) {
        if (mini || !co.lv) return;
        if (co.lv.phase === 0) ring(ctx, M, BE.x, BE.y, 22, threat() ? RED : GOLD, true);
        if (co.lv.carOver && !co.lv.done) box(ctx, M, BACK, GOLD);
      },
      onReset() {
        co.lv = { t: 0, wag: NW, wt: 0, wave: 0, phase: 0, carOver: false, done: false, stream: [], warnT: -99, clue: {} };
        civils.length = 0;
        ALLY.push(holder({ name: 'Carabiniers del 3r batalló (capità Poix)', flag: '9e', cx: 100, cy: 62, h: 0, nFiles: 8 }, { carab: true, noRetreat: true }));
        ALLY.push(holder({ name: 'Piquet del 9e al gual del nord', flag: '9e', cx: RX - 10, cy: FN.y, h: 0, nFiles: 5 }, { noRetreat: true }));
      },
      tick(dt) {
        if (!tick0()) return;
        const S = co.lv; S.t += dt;
        const c = unitCentre();
        while (S.wave < WAVES.length && S.t >= WAVES[S.wave][0] && S.phase === 0) {
          const [, name, nf, p, way, extra] = WAVES[S.wave++], o = typeof extra === 'object' ? extra : {};
          const u = unit(Object.assign({ name, flag: 'aut', cx: p[0], cy: p[1], h: Math.atan2(BY - p[1], BE.x - p[0]), nFiles: nf, hold: 34 }, o.jager ? { jager: true, picket: true } : {}), { reload: 5, last: { x: BE.x + 8, y: BY } });
          if (way) Object.assign(u, { ai: false, shoots: false, way: way.map(q => q.slice()), flank: extra });
          ENEMY.push(u);
          reac('alerta', way ? '<b>Louis:</b> Una columna austríaca va cap al <b>gual del ' + (extra === 'N' ? 'nord' : 'sud') + '</b>! Si passen el riu, ens tallen el pont!' : '<b>Louis:</b> ' + (SHOUT[name] || name + '!'), 5000);
          if (way) clue('ford' + extra, 'Si passen el gual, ens agafaran el pont per l\'esquena. Els hem d\'aturar abans que arribin a l\'aigua.', 6000);
        }
        if (S.phase === 0) {
          if (!threat()) { S.wt += dt; if (S.wt >= 10) { S.wt = 0; S.wag--; if (S.wag <= 0) {
            S.phase = 1; const a = car(); if (a) { a.script = true; a.stay = false; a.way = [[BE.x + 2, BY + 0.5], [BW.x - 2, BY], [20, BY + 0.5]]; a.afterWay = { stay: true }; }
            ENEMY.push(unit({ name: 'Avantguarda austríaca (persecució)', flag: 'aut', cx: W - 4, cy: BY, h: Math.PI, nFiles: 12, hold: 30 }, { reload: 4, last: { x: BE.x, y: BY } }));
            reac('assenyala', '<b>Capità Le Jay:</b> L\'últim carro ha passat! Carabiniers, pont enllà! Nosaltres els cobrim.', 6500); } } }
          else if (S.t - S.warnT > 14) { S.warnT = S.t; reac('louis', '<b>Louis:</b> Els austríacs tenen el pont a tret: els carros s\'han aturat!', 4000); }
        }
        // the stream of men and wagons over the bridge (while wagons are left and the bridge is safe)
        const moving = S.phase === 0 && !threat();
        if (moving && (!S.stream.length || S.stream[S.stream.length - 1].s > 3)) S.stream.push({ s: 0, uni: Math.random() < 0.3 ? 'cvb' : 'ln' });
        for (const o of S.stream) o.s += 1.3 * dt * (moving || S.phase > 0 ? 1 : 0);
        S.stream = S.stream.filter(o => o.s < PATH.len);
        civils.length = 0; for (const o of S.stream) { const p = DRILL.roadAt(PATH, o.s); civils.push({ ref: o, x: p.x, y: p.y, h: p.h, uni: o.uni }); }
        const a = car();                                                                          // the carabiniers fall back over the bridge, by the drill (wayTick)
        if (S.phase === 1 && a && !S.carOver && (!a.way || a.way.length <= 1 || enAlive(a) === 0)) { S.carOver = true; reac('assenyala', '<b>Capità Le Jay:</b> Els carabiniers ja són a l\'altra banda. Ara nosaltres: pont enllà!', 6000); }
        if (!S.done && S.carOver && inRect(c, BACK) && halted()) { S.done = true; reac('aprova', '<b>Capità Le Jay:</b> Tothom és a l\'altra banda del Sambre. Ben fet, chasseurs.', 6000); }
        if (S.t > 70 && S.phase === 0 && c.x > BE.x + 40) clue('far', 'Ens allunyem massa del pont, chasseur. L\'hem de guardar perquè cap austríac no s\'hi acosti.', 5000);
        // the flanking columns: once over a ford they are left to the AI to make for the bridge from behind
        for (const e of ENEMY) if (e.flank && e.ai && !e.atBridge) { e.atBridge = true; e.last = { x: BW.x, y: BY }; }
        wayTick(dt); sweep(W, H); aiTickAll(dt); lowAllies(dt);
      },
      win: () => !!(co.lv && co.lv.done),
      objectives: [
        { t: 'Fer passar tots els carros (el pont lliure)', ok: () => !!(co.lv && co.lv.phase >= 1) },
        { t: 'Vigilar els guals: que cap austríac no passi el Sambre', ok: () => !!co.lv && !ENEMY.some(e => !e.gun && standing(e) && e.cx < RX - 2) },
        { t: 'Replegar-se pel pont després dels carabiniers', ok: () => !!(co.lv && co.lv.done) },
        { t: 'Mantenir la unitat amb almenys 6 homes', ok: () => totalMen() >= 6 }
      ],
      goalText: 'Sota la pluja, defensa el cap de pont de Châtelet de les columnes austríaques que vénen per tres bandes i vigila els guals perquè cap no et talli el pont; quan passi l\'últim carro, replega\'t pel pont darrere dels carabiniers del capità Poix.',
      endText: 'Ben fet, chasseurs: sota la pluja i amb la pólvora mullada, heu guardat el pont i els guals fins a l\'últim carro. L\'exèrcit és a l\'altra banda del Sambre.'
    };
  }

  // ---- the levels in the campaign ----
  const L = [
    { id: 'c1n6', n: 6, title: 'Els carrers de Wervicq', desc: 'Wervicq, 13 de setembre de 1793. Pren la vila carrer per carrer: fes fora els holandesos de les barricades i de les finestres, pren la plaça i rebutja els austríacs que vénen per tres bandes.', build: campFull(buildCampaign6) },
    { id: 'c1n7', n: 7, title: 'Les bardisses de Dourlers', desc: 'Dourlers, 15 d\'octubre de 1793, amb boira. Creua el bocage i el Marquais pel camí que vulguis, entre tiradors emboscats, fes callar la bateria de Mont Dourlers i torna a passar el rierol sense desfer-te.', build: campFull(buildCampaign7) },
    { id: 'c1n8', n: 8, title: 'L\'Amalgama', desc: 'Prop de Bouillon, 5 de març de 1794. Desfila davant del representant Gillet entre els altres batallons, al pas del tambor i ben alineat, i arriba al teu lloc abans del jurament.', build: campFull(buildCampaign8) },
    { id: 'c1n9', n: 9, title: 'Els reductes de Thuin', desc: 'Thuin, 10 de maig de 1794, 3 de la matinada. Creua el bosc de nit sense que et vegin les patrulles, tria quin reducte assaltes a la baioneta i entra a Thuin.', build: campFull(buildCampaign9) },
    { id: 'c1n10', n: 10, title: 'El pont de Châtelet', desc: 'Châtelet, 22 de maig de 1794, sota la pluja. Guarda el pont i els guals del Sambre fins que passi l\'últim carro i replega\'t pel pont.', build: campFull(buildCampaign10) }
  ];
  for (const l of L) if (!CAMP_BY_ID[l.id]) { CAMP.push(l); CAMP_BY_ID[l.id] = l; }
})();

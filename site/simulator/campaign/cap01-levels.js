// 9e Simulator · web3d prototype: campaign 1, levels 6 to 10 (December 2026, batch 5 of the campaign). The level
// sheets are in docs/campanya-9e/cap01.md (from T.E. Crowdy, Incomparable): Wervicq (6), Dourlers (7), the Amalgame
// near Bouillon (8), the redoubts of Thuin (9, with «Files en arrière», files.js) and the bridge of Châtelet (10, in the
// rain). Each level is built like the web game's campaign levels (index.html, buildCampaign1..5) and added to CAMP.
// Every regiment moves only through drill.js (DRILL.march, DRILL.turnTo) or the web's AI (aiTickAll), which uses it.
// Texts are in Catalan; the English is in i18n/en.json.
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

  // an AI regiment (enemy, or ally with ALLY.push), with the fields the web's campaign levels give them
  const unit = (d, extra) => { const u = Object.assign(buildEnemy(Object.assign({ shoots: true, ai: true, hold: 26, off: 0 }, d)), { reload: 10 + Math.random() * 8, supp: 0, state: '' }, extra || {}); u.n0 = u.men.length; return u; };
  const gone = u => !u || u.routed || u.state === 'retreat' || enAlive(u) === 0;
  // A scripted regiment (skipped by the AI) marches by the drill; it first closes its files when it has lost men, as the
  // AI does (aiClose), or DRILL.march would wait for the closing for ever.
  const sMarch = (u, x, y, dt, stopAt) => { const live = u.men.filter(v => v.alive); if (live.length) aiClose(u, live, dt); return DRILL.march(u, x, y, 'advance', dt, stopAt); };
  const atEdge = (u, W, H) => u.cx > W - 1.5 || u.cx < 1.5 || u.cy < 1.5 || u.cy > H - 1.5;
  function sweep(W, H) {                                                // regiments that went off the map, and the last men of a beaten ally
    for (const e of ENEMY) if (e.ai && !e.routed && e.state === 'retreat' && atEdge(e, W, H)) { for (const m of e.men) m.alive = false; e.routed = true; }
  }
  function lowAllies(dt) {
    for (const a of ALLY) if (!a.script) { const n = enAlive(a); if (n > 0 && n <= 3) { a.lowT = (a.lowT || 0) + dt; if (a.lowT > 6) for (const v of a.men) if (v.alive) { v.alive = false; addCorpse(v.x, v.y, a.h, true, v.rank); } } else a.lowT = 0; }
  }
  const inRect = (p, r) => p.x > r.x0 && p.x < r.x1 && p.y > r.y0 && p.y < r.y1;
  const halted = () => co.state === 'parat';
  const facing = h => Math.abs(wrapA(co.members[0].h - h)) < 0.35;
  function ring(ctx, M, x, y, r, col, dash) {
    ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = Math.max(1.5, 0.18 * M); if (dash) ctx.setLineDash([0.8 * M, 0.6 * M]);
    ctx.beginPath(); ctx.arc(x * M, y * M, r * M, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }
  function box(ctx, M, z, col) {
    ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = Math.max(1.5, 0.16 * M); ctx.setLineDash([0.8 * M, 0.6 * M]);
    ctx.strokeRect(z.x0 * M, z.y0 * M, (z.x1 - z.x0) * M, (z.y1 - z.y0) * M); ctx.restore();
  }
  const RED = 'rgba(178,34,34,.85)', GOLD = 'rgba(199,154,43,.9)';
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

  // ======================================================================================================
  // Level 6 · Els carrers de Wervicq (13 September 1793, morning): street fighting against the Dutch, then hold the
  // square against two Austrian battalions coming over the Lys bridge.
  function buildCampaign6() {
    const A = MapKit.A, W = 180, H = 96, sc = [], obs = [], walls = [], cover = [], R = MapKit.rng(66);
    const MSG = 'Has topat amb una casa: torna-ho a provar';
    const SQ = { x0: 101, x1: 127, y0: 20, y1: 66 }, RIV = 150, BY = 43, YA = 52, YB = 32;
    sc.push(A.field([[-36, -36], [W + 36, -36], [W + 36, H + 36], [-36, H + 36]], { kind: 'meadow' }));
    sc.push(A.field([[0, 4], [30, 4], [30, 26], [0, 26]], { kind: 'arable', seed: 3 }), A.field([[0, 64], [30, 64], [30, 92], [0, 92]], { kind: 'arable', seed: 4 }), A.field([[34, 72], [96, 72], [96, 92], [34, 92]], { kind: 'arable', seed: 5 }));
    sc.push(A.hedge([[0, 26.5], [30, 26.5]], { seed: 2 }), A.hedge([[0, 63.5], [30, 63.5]], { seed: 3 }), A.fence([[34, 71.5], [96, 71.5]]));
    sc.push(A.road([[0, YA], [36, YA], [SQ.x0, YA]], { kind: 'main' }), A.road([[18, YB], [SQ.x0, YB]], { kind: 'lane' }), A.road([[66, YB], [66, YA]], { kind: 'lane' }));
    sc.push(A.plaza((SQ.x0 + SQ.x1) / 2, (SQ.y0 + SQ.y1) / 2, SQ.x1 - SQ.x0, SQ.y1 - SQ.y0, { chamfer: 3 }));
    sc.push(A.road([[SQ.x1, BY], [RIV - 8, BY]], { kind: 'main' }), A.road([[RIV + 8, BY], [W + 30, BY]], { kind: 'main' }));
    sc.push(A.river([[RIV, -36], [RIV + 1, 30], [RIV - 0.5, 60], [RIV, H + 36]], { width: 9 }), A.bridge(RIV, BY, 0, { span: 14, width: 7, label: 'Pont del Lys' }));
    // the town: two parallel streets to the square, a cross alley, the church north of the square
    houses(A, sc, obs, walls, R, 24.4, 5.6, 34, 99);                                              // north of the rue de Menin
    houses(A, sc, obs, walls, R, 39.4, 5, 34, 99, [[63.5, 68.5]]);                               // the middle block, two rows back to back
    houses(A, sc, obs, walls, R, 44.6, 5, 34, 99, [[63.5, 68.5]]);
    houses(A, sc, obs, walls, R, 59.7, 6, 34, 99);                                                // south of the Grand-rue
    houses(A, sc, obs, walls, R, 69.5, 6, SQ.x0, SQ.x1);                                         // south of the square
    houses(A, sc, obs, walls, R, 16.5, 6, SQ.x0, SQ.x1 - 10);
    { const r = { x0: SQ.x1 - 9, y0: 10.5, x1: SQ.x1 - 1, y1: 17 }; sc.push(A.building({ x: (r.x0 + r.x1) / 2, y: (r.y0 + r.y1) / 2, w: r.x1 - r.x0, h: r.y1 - r.y0, kind: 'church' })); obs.push(Object.assign({ msg: MSG }, r)); walls.push(r); }
    for (let y = 4; y < H - 2; y += 7) if (Math.abs(y - BY) > 6) { const x = RIV - 8 + (R() - 0.5); sc.push(A.tree(x, y, { kind: 'mixed', r: 0.9, seed: y })); cover.push({ x, y, r: 1 }); }   // poplars on the bank
    const woods = edgeWoods(A, W, H, 81); sc.push(...woods);
    sc.push(A.label('Wervicq', 66, 9, { kind: 'town', scale: 0.7 }), A.label('Grand-rue', 50, YA + 0.2, { kind: 'abbr', scale: 0.6 }), A.label('Rue de Menin', 50, YB + 0.2, { kind: 'abbr', scale: 0.6 }),
      A.label('Plaça', 114, 30, { kind: 'place', scale: 0.55 }), A.label('El Lys', RIV + 1, 80, { kind: 'water', scale: 0.6 }), A.label('Messines', 8, 8, { kind: 'place', scale: 0.5 }));
    const mudK = () => { const c = unitCentre(); return Math.abs(c.x - RIV) < 5 && Math.abs(c.y - BY) > 3.6 ? 0.25 : 1; };
    // the Prince of Orange's Dutch: two detachments in the streets and one in the square; men at the windows over the streets
    const NL = (name, x, y, nf, extra) => Object.assign({ name, flag: 'nld', uni: 'nl', cx: x, cy: y, h: Math.PI, nFiles: nf, shoots: true, ai: true, hold: 20, off: 0, picket: true, stay: true }, extra || {});
    const WIN = [[58, YA - 4.6, 'A'], [76, YA + 4.7, 'A'], [91, YA - 4.6, 'A'], [55, YB + 4.6, 'B'], [74, YB - 4.6, 'B'], [92, YB + 4.6, 'B']].map(([x, y, s]) => ({ x, y, s, t: 4 + Math.random() * 4 }));
    const st = { t: 0, inTown: false, aus: 0, hold: 0, done: false, warnW: false, ausList: [] };
    const dutch = () => ENEMY.filter(e => e.dutch), streetUnit = s => ENEMY.find(e => e.street === s);
    const cleared = () => dutch().length > 0 && dutch().every(gone);
    const holdOk = () => st.hold >= 60 || (st.ausList.length === 2 && st.ausList.every(gone));
    const steps = [
      intro('Els carrers de Wervicq', 'Wervicq · 13 de setembre de 1793 · matí',
        ['«Ahir vam prendre Messines. Avui toca Wervicq, i els holandesos són a cada finestra.»',
          '«Als carrers, compte amb les finestres: avança de casa en casa i no et quedis mai al descobert.»',
          '«Arriba a la plaça i aguanta-la. Els austríacs vindran pel pont.»'],
        'Entra a la vila per la <b>Grand-rue</b>. Als dos carrers que porten a la <b>plaça</b> hi ha holandesos, i des de les <b>finestres</b> et disparen mentre els del carrer aguantin. Les cases tapen la visual i no s\'hi pot passar: tria bé entre la <b>línia</b>, la <b>columna</b> i els <b>tiradors</b>. Quan arribis a la plaça, aguanta-la <b>un minut</b> contra el contraatac austríac.'),
      step('Fins a la plaça', () => !st.inTown ? 'Entra a la vila per la <b>Grand-rue</b>.' : !cleared() ? 'Grups holandesos que resisteixen: <b>' + dutch().filter(e => !gone(e)).length + ' / 3</b>. Neteja els carrers fins a la <b>plaça</b>.'
        : !st.aus ? 'Els carrers són nets: entra a la <b>plaça</b>.' : 'Aguanta la <b>plaça</b>: <b>' + Math.floor(Math.min(60, st.hold)) + ' / 60 s</b>.')
    ];
    return {
      _st: st, w: W, h: H, pad: 36, freeStab: true, localStab: true, start: { x: 12, y: YA }, obstacles: obs, scene: MapKit.scene(sc), zone: null, musket: true, skirm: true, driftScale: 0.5, goalHeading: 0,
      cover, walls, mudK, minMen: 8, allyGuns: true,
      enemies: [NL('Holandesos de la Grand-rue', 84, YA, 5, { street: 'A', dutch: true }), NL('Holandesos del carrer de Menin', 88, YB, 5, { street: 'B', dutch: true }), NL('Holandesos de la plaça', 112, 44, 6, { dutch: true, hold: 24 })],
      tutorial: { steps, figs: [], startAtencio: true, resetStep: () => 1 },
      over(ctx, M, mini) {
        if (mini) return;
        box(ctx, M, SQ, st.done ? 'rgba(46,139,61,.85)' : RED);
        if (st.aus && st.hold > 0 && !st.done) { ctx.save(); ctx.strokeStyle = 'rgba(46,139,61,.9)'; ctx.lineWidth = Math.max(2, 0.45 * M); ctx.beginPath(); ctx.arc(114 * M, 43 * M, 9 * M, -Math.PI / 2, -Math.PI / 2 + Math.min(1, st.hold / 60) * Math.PI * 2); ctx.stroke(); ctx.restore(); }
      },
      onReset() {
        Object.assign(st, { t: 0, inTown: false, aus: 0, hold: 0, done: false, warnW: false, ausList: [] });
        for (const w of WIN) w.t = 4 + Math.random() * 4;
        for (const e of ENEMY) { e.n0 = e.men.length; e.reload = 6 + Math.random() * 6; e.last = { x: 40, y: e.cy }; }
        ALLY.push(unit({ name: '2a companyia del 9e', flag: '9e', cx: 6, cy: YB, h: 0, nFiles: 8, hold: 22 }, { noRetreat: true, last: { x: 88, y: YB } }));
        ALLY.push(unit({ name: 'Batalló de línia de la divisió Hédouville', flag: 'frl', uni: 'ln', cx: 4, cy: 78, h: 0, nFiles: 10, hold: 30 }, { noRetreat: true, stay: true, last: { x: 114, y: 52 } }));
      },
      tick(dt) {
        if (screen !== 'game' || paused || tutOpen() || co.lost || TUT.step < 1) return;
        st.t += dt;
        const c = unitCentre();
        if (!st.inTown && c.x > 36 && Math.abs(c.y - YA) < 6) st.inTown = true;
        // the windows: while their street's detachment holds, a shot every few seconds at a company in that street
        for (const w of WIN) {
          const u = streetUnit(w.s); if (gone(u)) continue;
          w.t -= dt; if (w.t > 0) continue; w.t = 5 + Math.random() * 4;
          const sy = w.s === 'A' ? YA : YB;
          if (Math.abs(c.y - sy) > 6 || Math.hypot(c.x - w.x, c.y - w.y) > 26 || c.x < 34) continue;
          FX.push({ k: 'shot', x: w.x, y: w.y, a: Math.atan2(c.y - w.y, c.x - w.x), t: 0 }); FX.push({ k: 'smoke', x: w.x, y: w.y, t: 0, life: 3, r0: 0.4 }); SFX.shot(0);
          if (Math.random() < 0.45 && co.members.length > 1) { const m = co.members[Math.floor(Math.random() * co.members.length)]; killOwn(m); }
          if (!st.warnW) { st.warnW = true; reac('alerta', '<b>Louis:</b> Compte, a les finestres! Mentre aguantin els del carrer, no pararan de disparar!', 5000); }
        }
        if (!st.aus && (cleared() || (c.x > SQ.x0 + 2 && c.y > SQ.y0 && c.y < SQ.y1))) {          // the counter-attack over the bridge
          st.aus = 1;
          reac('alerta', '<b>Capità Le Jay:</b> Els austríacs passen el pont! Aguanteu la plaça!', 6000);
          for (const [i, y] of [[0, BY], [1, BY + 12]]) {
            const e = unit({ name: (i ? '2n' : '1r') + ' batalló austríac', flag: 'aut', cx: W - 4, cy: y, h: Math.PI, nFiles: 8, hold: 24 }, { ai: false, shoots: false, onlyPlayer: true, wait: i * 9, way: [[RIV + 8, BY], [SQ.x1 + 6, i ? BY + 8 : BY - 6]] });
            ENEMY.push(e); st.ausList.push(e);
          }
          const a = ALLY.find(q => q.stay); if (a) { a.stay = false; a.plaza = { x: 110, y: 56 }; }
        }
        for (const e of st.ausList) if (!e.ai && !e.routed) {                                     // over the bridge in column of route, then they fight as the AI
          if (e.wait > 0) { e.wait -= dt; continue; }
          const p = e.way[0]; if (!p) { e.ai = true; e.shoots = true; e.ph = 'move'; continue; }
          if (sMarch(e, p[0], p[1], dt, 0.8) <= 1.2) e.way.shift();
        }
        if (st.aus && inRect(c, SQ)) st.hold += dt;
        if (!st.done && st.aus && holdOk()) { st.done = true; reac('aprova', '<b>Capità Le Jay:</b> La plaça és nostra i la línia ja és al pont! <b>Vive la République!</b>', 6000); }
        sweep(W, H);
        for (const e of ENEMY) if (e.dutch && e.state === 'retreat' && e.cx > SQ.x1 + 4 && !e.routed) { for (const m of e.men) m.alive = false; e.routed = true; }   // the Dutch who flee over the bridge
        aiTickAll(dt); lowAllies(dt);
      },
      win: () => st.done,
      objectives: [
        { t: 'Entrar a la vila pel carrer principal', ok: () => st.inTown },
        { t: 'Netejar els dos carrers fins a la plaça (3 grups holandesos)', ok: () => cleared() },
        { t: 'Aguantar la plaça contra el contraatac austríac (60 s)', ok: () => st.done },
        { t: 'Mantenir la unitat amb almenys 8 homes', ok: () => totalMen() >= 8 }
      ],
      goalText: 'Entra a Wervicq per la Grand-rue, fes fora els holandesos dels dos carrers i de les finestres, arriba a la plaça i aguanta-la un minut contra els dos batallons austríacs que passen el pont.',
      endText: 'Molt bé, chasseur: has netejat els carrers casa per casa, has pres la plaça i l\'has aguantada contra els austríacs. Wervicq és de la República.'
    };
  }

  // ======================================================================================================
  // Level 7 · Les bardisses de Dourlers (15 October 1793, before dawn): skirmishers in the hedges at dawn, the guns,
  // across the Marquais with Balland's division, a firefight against Mont Dourlers, and back over the brook in order.
  function buildCampaign7() {
    const A = MapKit.A, W = 200, H = 110, sc = [], obs = [], walls = [], cover = [], R = MapKit.rng(77), RY = 55;
    const BX = y => 100 + 2 * Math.sin(y * 0.06), FORDS = [35, RY, 78];
    sc.push(A.field([[-36, -36], [W + 36, -36], [W + 36, H + 36], [-36, H + 36]], { kind: 'meadow' }));
    sc.push(A.road([[0, RY], [60, RY - 0.5], [BX(RY), RY], [150, RY + 0.5], [W + 30, RY]], { kind: 'main' }));
    // the bocage: pastures closed by high hedges, apple trees, and the hedges along the road where the skirmishers wait
    const hedge = (pts, seed) => { sc.push(A.hedge(pts, { spacing: 2, seed })); for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.2); for (let k = 0; k <= n; k++) cover.push({ x: a[0] + (b[0] - a[0]) * k / n, y: a[1] + (b[1] - a[1]) * k / n, r: 0.9 }); } };
    hedge([[22, RY - 5.5], [84, RY - 5.5]], 3); hedge([[22, RY + 5.5], [84, RY + 5.5]], 4);
    hedge([[22, 8], [22, RY - 10]], 5); hedge([[22, RY + 10], [22, 102]], 6); hedge([[56, 12], [56, RY - 10]], 7); hedge([[56, RY + 10], [56, 98]], 8);
    hedge([[22, 28], [84, 30]], 9); hedge([[22, 82], [84, 80]], 10); hedge([[114, 20], [150, 22]], 11); hedge([[114, 90], [150, 88]], 12);
    for (let i = 0, n = 0; n < 34 && i < 600; i++) {                                                   // apple trees in the pastures
      const x = 24 + R() * 128, y = 6 + R() * 98; if (Math.abs(y - RY) < 9 || Math.abs(x - BX(y)) < 5) continue;
      sc.push(A.tree(x, y, { kind: 'broad', r: 0.8 + R() * 0.3, seed: i })); cover.push({ x, y, r: 1 }); n++;
    }
    sc.push(A.river([[BX(-36), -36], [BX(20), 20], [BX(55), 55], [BX(90), 90], [BX(H + 36), H + 36]], { width: 4 }));
    for (const y of FORDS) sc.push(A.ford(BX(y), y, 0, { n: 6, seed: y }));
    // Mont Dourlers: the hill, the barricaded village and the battery
    const HILL = { x: 182, y: RY, r: 26, h: 5 };
    for (const [x, y, w, h] of [[184, 38, 6, 5], [190, 46, 5, 6], [186, 64, 6, 5], [192, 72, 5, 5], [195, 56, 5, 6]]) { sc.push(A.building({ x, y, w, h })); const r = { x0: x - w / 2, y0: y - h / 2, x1: x + w / 2, y1: y + h / 2 }; obs.push(Object.assign({ msg: 'Has topat amb una casa de Dourlers: torna-ho a provar' }, r)); walls.push(r); }
    sc.push(A.fence([[170, 34], [168, 46]]), A.fence([[168, 64], [170, 76]]));
    sc.push(...edgeWoods(A, W, H, 91));
    sc.push(A.label('Mont Dourlers', 184, 28, { kind: 'town', scale: 0.6 }), A.label('El Marquais', BX(96) + 4, 96, { kind: 'water', scale: 0.55 }), A.label('Camí d\'Avesnes a Maubeuge', 40, RY - 1.6, { kind: 'abbr', scale: 0.55 }));
    const mudK = () => { const c = unitCentre(); if (Math.abs(c.x - BX(c.y)) > 2.6) return 1; return FORDS.some(y => Math.abs(c.y - y) < 4) ? 0.75 : 0.35; };
    const st = { t: 0, ph: 0, sk: 0, bomb: 0, crossed: false, vol: 0, t3: 0, res: false, back: false };
    const AUS = (name, y, extra) => Object.assign({ name, flag: 'aut', cx: 165, cy: y, h: Math.PI, nFiles: 8, shoots: true, ai: true, hold: 40, off: 0, stay: true, noRetreat: true }, extra || {});
    const steps = [
      intro('Les bardisses de Dourlers', 'Dourlers · 15 d\'octubre de 1793 · abans de l\'alba',
        ['«Encara és fosc, chasseur. Desplega\'t en tiradors a les bardisses del camí i que no et vegin.»',
          '«Quan callin els nostres canons, passarem el rierol i anirem a buscar Dourlers.»',
          '«Allà, foc de peloton, i no paris. Si ens fan recular, el rierol es passa amb ordre.»'],
        'Avança pel camí i, entre les <b>bardisses</b>, <b>obre files en tiradors</b> i atura\'t. Després del canoneig, passa el <b>Marquais</b> (pels <b>guals</b> vas més de pressa) i fes <b>quatre descàrregues</b> contra Dourlers. Quan arribin les reserves austríaques, torna a passar el rierol i <b>forma la línia</b> a l\'altra banda.'),
      step('Dourlers', () => st.ph === 0 ? 'Entre les bardisses del camí, <b>obre files en tiradors</b> i atura\'t.' : st.ph === 1 ? 'Els nostres canons bombardegen Dourlers. Espera.'
        : st.ph === 2 ? 'Avança amb la divisió i passa el <b>Marquais</b>.' : st.ph === 3 ? 'Descàrregues contra Dourlers: <b>' + st.vol + ' / 4</b>. Des de 45 o 50 m, els seus mosquets encara no t\'arriben.'
        : 'Retirada! Torna a passar el <b>Marquais</b> i forma la <b>línia</b>, aturada.')
    ];
    return {
      _st: st, w: W, h: H, pad: 36, freeStab: true, localStab: true, start: { x: 10, y: RY }, obstacles: obs, scene: MapKit.scene(sc), zone: null, musket: true, skirm: true, driftScale: 0.5, goalHeading: 0,
      cover, walls, mudK, minMen: 8, fogR: 70, mounds: [HILL],
      guns: [44, 66].map((y, i) => ({ x: 180, y, h: Math.PI, name: 'Canó austríac ' + (i + 1), crew: 5, adv: true, half: true, range: 62, vis: 60, cone: 1.0, can: 25, rt: 34, rot: 0.3 })),
      enemies: [AUS('1r batalló austríac (Dourlers)', 50), AUS('2n batalló austríac (Dourlers)', 60)],
      tutorial: { steps, figs: [], startAtencio: true, resetStep: () => 1 },
      onVolley() { if (st.ph === 3 && co.volley && co.volley.ok) st.vol++; },
      over(ctx, M, mini) {
        if (mini) return;
        if (st.ph === 0) box(ctx, M, { x0: 30, x1: 82, y0: RY - 5, y1: RY + 5 }, GOLD);
        if (st.ph === 4 && !st.back) box(ctx, M, { x0: 60, x1: 92, y0: 30, y1: 80 }, RED);
      },
      onReset() {
        Object.assign(st, { t: 0, ph: 0, sk: 0, bomb: 0, crossed: false, vol: 0, t3: 0, res: false, back: false });
        for (const e of ENEMY.filter(e => e.ai)) { e.n0 = e.men.length; e.reload = 8 + Math.random() * 8; e.last = { x: 110, y: e.cy }; }
        for (const [nm, y] of [['Divisió Balland (1r batalló)', 34], ['Divisió Balland (2n batalló)', 78]]) ALLY.push(unit({ name: nm, flag: 'frl', uni: 'ln', cx: 6, cy: y, h: 0, nFiles: 12, hold: 36 }, { noRetreat: true, stay: true, last: { x: 165, y } }));
      },
      tick(dt) {
        if (screen !== 'game' || paused || tutOpen() || co.lost || TUT.step < 1) return;
        st.t += dt;
        const c = unitCentre();
        if (st.ph === 0) {
          st.sk = co.open && halted() && c.x > 30 && c.x < 82 && Math.abs(c.y - RY) < 5 ? st.sk + dt : 0;
          if (st.sk >= 3) { st.ph = 1; st.bomb = 0; reac('assenyala', '<b>Capità Le Jay:</b> Bé, chasseur, ningú no t\'ha vist. Escolta: els nostres canons obren foc.', 6000); }
        } else if (st.ph === 1) {                                                                // the French guns fire on Dourlers (the shot falls there)
          const was = st.bomb; st.bomb += dt;
          if (Math.floor(was / 1.6) !== Math.floor(st.bomb / 1.6)) { const x = 168 + Math.random() * 22, y = 36 + Math.random() * 38; FX.push({ k: 'smoke', x, y, t: 0, life: 5, r0: 1.4 }); FX.push({ k: 'shot', x, y, a: 0, t: 0, big: true }); SFX.cannon(); }
          if (st.bomb > 16) { st.ph = 2; for (const a of ALLY) a.stay = false; reac('assenyala', '<b>Capità Le Jay:</b> Els canons callen. Endavant amb la divisió! Passeu el Marquais!', 6000); }
        } else if (st.ph === 2) {
          if (c.x > BX(c.y) + 4) { st.ph = 3; st.crossed = true; reac('assenyala', '<b>Capità Le Jay:</b> Som a l\'altra banda! Foc de peloton contra Dourlers, i no pareu!', 5500); }
        } else if (st.ph === 3) {
          st.t3 += dt;
          if (st.vol >= 4 || st.t3 > 150) {                                                      // the Austrian reserves: Balland's division falls back
            st.ph = 4; st.res = true;
            for (const [y, i] of [[24, 0], [86, 1]]) ENEMY.push(unit({ name: 'Reserva austríaca ' + (i + 1), flag: 'aut', cx: W - 4, cy: y, h: Math.PI, nFiles: 10, hold: 26 }, { reload: 4, last: { x: 110, y: RY } }));
            for (const a of ALLY) { a.state = 'retreat'; a.awayH = Math.PI; }
            reac('alerta', '<b>Capità Le Jay:</b> Arriben les reserves! Retirada, chasseur: el rierol es passa amb ordre!', 7000);
          }
        } else if (st.ph === 4 && !st.back) {
          if (c.x < BX(c.y) - 8 && halted() && !co.open && formationName() === 'línia') { st.back = true; reac('aprova', '<b>Capità Le Jay:</b> Ben fet: hem reculat, però sense desfer-nos. Demà serà un altre dia.', 6000); }
        }
        for (const a of ALLY) if (a.state === 'retreat' && a.cx < 8) { a.state = ''; a.stay = true; a.h = 0; }
        sweep(W, H); aiTickAll(dt); lowAllies(dt);
      },
      win: () => st.back,
      objectives: [
        { t: 'A trenc d\'alba, desplegar en tiradors a les bardisses del camí', ok: () => st.ph >= 1 },
        { t: 'Passar el Marquais amb la divisió Balland', ok: () => st.crossed },
        { t: 'Obrir foc contra Dourlers (4 descàrregues)', ok: () => st.res },
        { t: 'Tornar a passar el rierol amb ordre i formar la línia', ok: () => st.back },
        { t: 'Mantenir la unitat amb almenys 8 homes', ok: () => totalMen() >= 8 }
      ],
      goalText: 'Espera l\'alba en tiradors a les bardisses, passa el Marquais amb la divisió Balland després del canoneig, fes quatre descàrregues contra Mont Dourlers i, quan arribin les reserves austríaques, torna a passar el rierol sense desfer-te.',
      endText: 'Ben fet, chasseur: Dourlers no ha caigut, però has tornat a passar el Marquais en ordre i la companyia sencera. Demà, Jourdan atacarà per Wattignies.'
    };
  }

  // ======================================================================================================
  // Level 8 · L'Amalgama (5 March 1794, morning, near Bouillon): no battle. Form the line in your place of a front of
  // 27 companies, the two flank battalions wheel into a three-sided square, the oath and arms grounded, then the
  // march past before Representative Gillet. The new volunteers in your company lose their dressing more.
  function buildCampaign8() {
    const A = MapKit.A, W = 200, H = 110, sc = [], R = MapKit.rng(88), LY = 78, SP = 6.6, X0 = 100 - 13 * SP;
    const NORTH = -Math.PI / 2, ZF = { x0: 94, x1: 106, y0: 74, y1: 82 }, D1 = { x0: 120, x1: 132, y0: 52, y1: 64 };
    sc.push(A.field([[-36, -36], [W + 36, -36], [W + 36, H + 36], [-36, H + 36]], { kind: 'meadow' }));
    sc.push(A.road([[0, 100], [60, 98], [140, 99], [W + 30, 97]], { kind: 'track' }), A.road([[150, 99], [168, 60], [175, 14]], { kind: 'lane' }));
    const RED_H = { x: 34, y: 20, r: 15, h: 2.6 }, ROCK = { x: 176, y: 10, r: 16, h: 9 };
    sc.push(A.label('Redoute de la Liberté', RED_H.x, RED_H.y + 17, { kind: 'place', scale: 0.5 }), A.label('Castell de Bouillon', ROCK.x - 2, 30, { kind: 'place', scale: 0.5 }),
      A.label('Arbre de la Llibertat', 100, 27, { kind: 'abbr', scale: 0.55 }), A.label('Camp des Montagnards', 30, 104, { kind: 'abbr', scale: 0.55 }));
    sc.push(A.building({ x: 175, y: 8, w: 13, h: 6 }), A.building({ x: 181, y: 13, w: 5, h: 5 }), A.tree(100, 32, { kind: 'broad', r: 1.7, seed: 4 }));
    for (let i = 0; i < 18; i++) { const x = 4 + R() * 192, y = 3 + R() * 18; if (Math.hypot(x - RED_H.x, y - RED_H.y) < 17 || Math.hypot(x - ROCK.x, y - ROCK.y) < 17 || (x > 54 && x < 146)) continue; sc.push(A.tree(x, y, { kind: 'mixed', r: 1 + R() * 0.4, seed: 30 + i })); }
    sc.push(...edgeWoods(A, W, H, 101));
    // the front of 27 companies: the 28e chasseurs (left), the 9e (centre, with ours in the middle), the Éclaireurs de la Meuse (right)
    const slotX = i => X0 + i * SP, sideY = j => LY - 6 - j * 6.2;
    const civils = [{ x: 100, y: 38, h: Math.PI / 2, uni: 'cvl' }, { x: 96.5, y: 38.5, h: Math.PI / 2, uni: 'of' }, { x: 103.5, y: 38.5, h: Math.PI / 2, uni: 'of' }]
      .concat([92, 95, 105, 108].map(x => ({ x, y: 42, h: Math.PI / 2, uni: 'vb' })));
    const st = { t: 0, ph: 0, formed: false, wheel: 0, oath: 0, armsDown: false, passed: false, bad: 0, done: false, x0: 0 };
    const flankUnits = () => ALLY.filter(a => a.side);
    const inPlace = a => a.arrived && Math.abs(wrapA(a.h - a.th)) < 0.05;
    const steps = [
      intro('L\'Amalgama', 'Prop de Bouillon · 5 de març de 1794 · matí',
        ['«Mira\'ls bé, chasseur: aquests voluntaris de casaca blava ara són dels nostres.»',
          '«Tenen coratge, però no saben marcar el pas. Avui t\'has de fixar en cada fila.»',
          '«Forma la línia, jura amb tots i desfila sense perdre l\'alineació.»'],
        'Avui no hi ha batalla: es puntua la <b>precisió</b>. Porta la companyia al teu <b>lloc del front</b>, al mig de la línia, i forma-hi la línia aturada i <b>de cara al nord</b>. Quan els batallons dels flancs hagin fet la conversió, fes <b>Reposez</b> (armes a terra) per al jurament. Després <b>desfila</b> davant les autoritats fins al punt d\'arribada, a l\'est. Els voluntaris nous es <b>desalineen</b> més: corregeix-los amb l\'<b>Alignement</b>.'),
      step('L\'Amalgama', () => st.ph === 0 ? 'Forma la <b>línia</b> al teu lloc del front, aturada i <b>de cara al nord</b>, ben alineada.' : st.ph === 1 ? 'Els batallons dels flancs fan la conversió i formen el quadre.'
        : st.ph === 2 ? (st.oath < 2 ? 'El representant Gillet llegeix el jurament.' : 'Fes <b>Reposez</b>: armes a terra.') : st.ph === 3 ? 'Ara la <b>desfilada</b>: torna a portar l\'arma, marxa cap a l\'<b>est</b> davant les autoritats i atura\'t al <b>punt d\'arribada</b>, en línia i ben alineat.'
        : 'Molt bé.')
    ];
    return {
      _st: st, w: W, h: H, pad: 36, start: { x: 70, y: 98 }, obstacles: [], scene: MapKit.scene(sc), zone: null, musket: true, skirm: true, driftScale: 1.6, goalHeading: 0,
      advanced: true, warnDisorder: true, mounds: [RED_H, ROCK], civils, minMen: 1,
      tutorial: { steps, figs: [], startAtencio: true, resetStep: () => 1 },
      over(ctx, M, mini) {
        if (mini) return;
        if (st.ph === 0) box(ctx, M, ZF, GOLD);
        if (st.ph === 3 && !st.done) { box(ctx, M, D1, GOLD); ctx.save(); ctx.strokeStyle = 'rgba(31,58,120,.5)'; ctx.setLineDash([0.5 * M, 0.9 * M]); ctx.lineWidth = Math.max(1, 0.1 * M); ctx.beginPath(); ctx.moveTo(96 * M, 58 * M); ctx.lineTo(120 * M, 58 * M); ctx.stroke(); ctx.restore(); }
      },
      onReset() {
        Object.assign(st, { t: 0, ph: 0, formed: false, wheel: 0, oath: 0, armsDown: false, passed: false, bad: 0, done: false });
        co.members.forEach(m => { if ((m.file * 5 + m.rank * 3) % 3 === 0) m.uni = 'vb'; });             // the volunteers mixed into our company
        for (let i = 0; i < 27; i++) {
          if (i === 13) continue;                                                                 // our own place
          const bat = i < 9 ? 0 : i < 18 ? 1 : 2, nm = bat === 0 ? (i === 4 ? 'Chasseurs de la Mort (28e)' : '28e bataillon de chasseurs') : bat === 1 ? '9e bataillon de chasseurs' : 'Éclaireurs de la Meuse';
          const u = unit({ name: nm, flag: bat === 2 ? 'frl' : '9e', uni: bat === 2 ? 'vb' : 'al', cx: slotX(i), cy: LY, h: NORTH, nFiles: 6 }, { script: true, noRetreat: true, ai: false });
          if (bat === 0) { u.side = 1; const j = 8 - i; u.tx = slotX(8) - 4; u.ty = sideY(j); u.th = 0; }
          if (bat === 2) { u.side = 2; const j = i - 18; u.tx = slotX(18) + 4; u.ty = sideY(j); u.th = Math.PI; }
          ALLY.push(u);
        }
      },
      tick(dt) {
        if (screen !== 'game' || paused || tutOpen() || TUT.step < 1) return;
        st.t += dt;
        if (st.ph <= 1 && st.t > 8) for (const a of flankUnits()) { if (!a.arrived && sMarch(a, a.tx, a.ty, dt, 0.6) <= 0.8) a.arrived = true; if (a.arrived) DRILL.turnTo(a, a.th, dt); }   // from the start the flanks march to the sides of the square (ordinary pace); once in its place a company only wheels
        const c = unitCentre();
        if (st.ph === 0) {
          if (inRect(c, ZF) && halted() && formationName() === 'línia' && facing(NORTH) && disorderRms() <= 0.04) {
            st.ph = 1; st.formed = true; reac('aprova', '<b>Capità Le Jay:</b> Al teu lloc, i ben alineat. Ara mira: els flancs fan la conversió.', 5500);
          }
        } else if (st.ph === 1) {
          st.wheel += dt;
          if (flankUnits().every(inPlace) || st.wheel > 90) { st.ph = 2; st.oath = 0; }
        } else if (st.ph === 2) {
          const was = st.oath; st.oath += dt;
          if (was === 0) reac('serios', '<b>Capità Le Jay:</b> El representant Gillet llegeix el jurament: llibertat i igualtat, o la mort!', 6000);
          if (was < 6 && st.oath >= 6) { SFX.cry(20, 0.15); reac('assenyala', '<b>Capità Le Jay:</b> Ho jurem! I ara, armes a terra: <b>Reposez</b>.', 6000); }
          if (st.oath >= 6 && co.arm === 'repose') {
            st.armsDown = true; st.ph = 3; for (const a of ALLY) a.rest = true;
            reac('aprova', '<b>Capità Le Jay:</b> Abraça els teus nous companys, chasseur. Després, la desfilada davant les autoritats.', 6500);
          }
        } else if (st.ph === 3 && !st.done) {
          if (co.state === 'marxa' && c.x > 80 && c.x < 132) { if (Math.abs(c.y - 58) < 9 && facing(0)) { if (!st.x0) st.x0 = c.x; if (c.x - st.x0 > 14) st.passed = true; } if (disorderRms() > 0.06) st.bad += dt; }
          if (inRect(c, D1) && halted() && formationName() === 'línia' && facing(0) && disorderRms() <= 0.03) {
            if (!st.passed) { if (!st.warnP) { st.warnP = true; reac('louis', '<b>Louis:</b> Primer cal desfilar de cap a cap davant les autoritats, marxant cap a l\'est.', 5000); } }
            else { st.done = true; reac('aprova', '<b>Capità Le Jay:</b> Una desfilada digna de la 9e demi-brigade. <b>Vive la République!</b>', 6500); }
          }
        }
      },
      win: () => st.done,
      objectives: [
        { t: 'Formar la línia al teu lloc del front, de cara al nord', ok: () => st.formed },
        { t: 'Esperar que els flancs formin el quadre de batalló', ok: () => st.ph >= 2 },
        { t: 'Jurar i deixar les armes a terra (Reposez)', ok: () => st.armsDown },
        { t: 'Desfilar davant les autoritats sense perdre l\'alineació', ok: () => st.done }
      ],
      goalText: 'Forma la línia al teu lloc del front de la nova mitja brigada, espera que els flancs formin el quadre, jura i deixa les armes a terra, i desfila davant del representant Gillet sense perdre l\'alineació.',
      endText: 'Molt bé, chasseur: casaques verdes i casaques blaves en una sola línia, i ni una fila fora de lloc. Avui neix la 9e demi-brigade légère.'
    };
  }

  // ======================================================================================================
  // Level 9 · Les redoutes de Thuin (10 May 1794, 3 a.m. to dawn): through the wood at night, the narrow path (Files en
  // arrière, files.js), the outposts, three earth redoubts taken at the bayonet, and into Thuin.
  function buildCampaign9() {
    const A = MapKit.A, W = 200, H = 90, sc = [], obs = [], walls = [], cover = [], R = MapKit.rng(99), PY = 45;
    const MSG = 'Has topat amb els arbres: el camí és massa estret per a tota la línia';
    const N0 = 40, N1 = 80, WX = 108, HW = 2.6, PC = PY + 1;                                         // the narrow stretch (x), the end of the wood, the half width and the centre of the narrow path
    sc.push(A.field([[-36, -36], [W + 36, -36], [W + 36, H + 36], [-36, H + 36]], { kind: 'meadow' }));
    sc.push(A.road([[0, PY], [N0 - 6, PY], [N0, PC], [N1, PC], [N1 + 6, PY], [WX, PY], [150, PY], [W + 30, PY - 1]], { kind: 'track' }));
    const wd = (p, k, s) => A.wood(p, { kind: k, spacing: 2.4, seed: s });
    const woods = [wd([[-36, -36], [WX, -36], [WX, PY - 8], [N1, PY - 8], [N1, PC - HW - 0.4], [N0, PC - HW - 0.4], [N0, PY - 8], [-36, PY - 8]], 'mixed', 41),
      wd([[-36, PY + 8], [N0, PY + 8], [N0, PC + HW + 0.4], [N1, PC + HW + 0.4], [N1, PY + 8], [WX, PY + 8], [WX, H + 36], [-36, H + 36]], 'broad', 42)];
    sc.push(...woods); cover.push(...woods.flatMap(w => w.trees));
    obs.push({ x0: N0, x1: N1, y0: -40, y1: PC - HW, msg: MSG }, { x0: N0, x1: N1, y0: PC + HW, y1: H + 40, msg: MSG });
    sc.push(A.river([[110, H + 6], [150, H - 2], [W + 36, H - 5]], { width: 9 }), A.label('El Sambre', 170, H - 9, { kind: 'water', scale: 0.55 }));
    // the redoubts on the bare slope, and Thuin on its spur
    const RED = [{ x: 158, y: 22 }, { x: 164, y: PY }, { x: 158, y: 68 }];
    for (const [x, y, w, h, k] of [[190, 30, 5, 5], [195, 38, 5, 6], [194, 52, 6, 5], [189, 60, 5, 5], [196, 66, 4, 5], [192, 45, 3.5, 6, 'church']]) {
      sc.push(A.building({ x, y, w, h, kind: k || 'house' })); const r = { x0: x - w / 2, y0: y - h / 2, x1: x + w / 2, y1: y + h / 2 }; obs.push(Object.assign({ msg: 'Has topat amb una casa de Thuin: torna-ho a provar' }, r)); walls.push(r);
    }
    sc.push(...edgeWoods(A, W, H, 111));
    sc.push(A.label('Bosc de Thuin', 30, 20, { kind: 'place', scale: 0.55 }), A.label('Thuin', 190, 20, { kind: 'town', scale: 0.7 }), A.label('Redoutes', 152, 8, { kind: 'place', scale: 0.5 }));
    const TZ = { x: 182, y: PY, r: 6 };
    const st = { t: 0, through: false, usedFea: false, lineOut: false, out: false, posts: [], reds: [], taken: 0, done: false, warnN: false };
    const postsDone = () => st.posts.length > 0 && st.posts.every(p => gone(p) || p.routed);
    const takenN = () => st.reds.filter(u => enAlive(u) === 0).length;
    const steps = [
      intro('Les redoutes de Thuin', 'Thuin · 10 de maig de 1794 · 3 de la matinada',
        ['«Ni un llum, chasseur. Creuem el bosc a les fosques i sortim davant de Thuin amb l\'alba.»',
          '«El camí s\'estreny: algunes files enrere, i que tornin a la línia en sortir.»',
          '«A les redoutes no hi ha temps per carregar. Baioneta, i amunt.»'],
        'Avui aprens una ordre nova de l\'Escola de peloton: <b>files en arrière</b>. Marxant en línia, prem <b>4 files de gauche en arrière – Marche</b>: les quatre files de l\'esquerra marquen el pas, i quan la resta les ha passat es col·loquen en columna darrere el flanc. Així la línia cap pel <b>camí estret</b>. En sortir del bosc, prem <b>Files de gauche en ligne – Marche</b> i tornen al seu lloc. Després fes recular les <b>avançades</b>, pren les <b>tres redoutes a la baioneta</b> i entra a <b>Thuin</b>.'),
      step('Thuin', () => !st.through ? (co.fea ? 'Bé: passa el <b>camí estret</b> amb el front reduït.' : 'Marxant en línia, abans del camí estret, prem <b>4 files de gauche en arrière – Marche</b>.')
        : !st.lineOut ? 'Ja ets fora del bosc: prem <b>Files de gauche en ligne – Marche</b> per tornar a la línia.' : !postsDone() ? 'Fes recular les <b>avançades</b> austríaques.'
        : takenN() < 3 ? 'Redoutes preses: <b>' + takenN() + ' / 3</b>. A la <b>baioneta</b>: Croisez la baïonnette i a la càrrega!' : 'Entra a <b>Thuin</b> i atura\'t a la vila.')
    ];
    return {
      _st: st, w: W, h: H, pad: 36, freeStab: true, localStab: true, start: { x: 8, y: PY }, obstacles: obs, scene: MapKit.scene(sc), zone: null, musket: true, skirm: true, driftScale: 0.5, goalHeading: 0,
      cover, walls, minMen: 8, night: true, fogR: 42, fea: true, mounds: RED.map(r => ({ x: r.x, y: r.y, r: 7, h: 1.6 })),
      feaHl: () => !st.through && !co.fea && unitCentre().x > 22 ? 'b4' : st.through && co.fea ? 'l' : null,
      guns: RED.map((r, i) => ({ x: r.x + 2.5, y: r.y, h: Math.PI, name: 'Canó lleuger austríac ' + (i + 1), crew: 4, adv: true, half: true, range: 60, vis: 40, cone: 1.0, can: 14, rt: 18, rot: 0.3 })),
      tutorial: { steps, figs: [], startAtencio: true, resetStep: () => 1 },
      learn: { id: 'EP-61', name: 'Files en arrière', text: 'Fes-la servir quan el camí s\'estreny: les files de l\'extrem passen darrere el flanc i, quan torna a haver-hi lloc, tornen a la línia.' },
      over(ctx, M, mini) {
        if (mini) return;
        ctx.save(); ctx.strokeStyle = '#5a4128'; ctx.lineWidth = Math.max(1, 0.14 * M); ctx.lineCap = 'round';
        for (const r of RED) { ctx.beginPath(); for (let a = Math.PI * 0.45; a <= Math.PI * 1.55; a += 0.12) { const x = r.x + Math.cos(a) * 5.5, y = r.y + Math.sin(a) * 5.5; ctx.moveTo(x * M, y * M); ctx.lineTo((x + Math.cos(a) * 0.9) * M, (y + Math.sin(a) * 0.9) * M); } ctx.stroke(); }
        ctx.restore();
        if (postsDone() && takenN() >= 3 && !st.done) ring(ctx, M, TZ.x, TZ.y, TZ.r, RED, true);
      },
      onReset() {
        Object.assign(st, { t: 0, through: false, usedFea: false, lineOut: false, out: false, posts: [], reds: [], done: false, warnN: false });
        for (const [y, i] of [[37, 0], [55, 1]]) { const u = unit({ name: 'Avançada austríaca ' + (i + 1), flag: 'aut', cx: 126 + i * 3, cy: y, h: Math.PI, nFiles: 5, hold: 18, picket: true }, { stay: true, last: { x: 100, y } }); ENEMY.push(u); st.posts.push(u); }
        RED.forEach((r, i) => { const u = unit({ name: 'Piquet de la redoute ' + (i + 1), flag: 'aut', cx: r.x - 1.5, cy: r.y, h: Math.PI, nFiles: 4, hold: 30, picket: true }, { stay: true, noRetreat: true }); ENEMY.push(u); st.reds.push(u); });
      },
      tick(dt) {
        if (screen !== 'game' || paused || tutOpen() || co.lost || TUT.step < 1) return;
        st.t += dt;
        const c = unitCentre();
        if (co.fea) st.usedFea = true;
        if (!st.through && c.x > N1 + 2) { st.through = true; reac('aprova', '<b>Capità Le Jay:</b> Som fora del bosc. Ara, les files a la línia!', 5000); }
        if (st.through && !st.lineOut && !co.fea && formationName() === 'línia') st.lineOut = true;
        if (!st.out && c.x > WX - 4) {                                                            // Marceau's other columns come out of the wood beside us
          st.out = true;
          ALLY.push(unit({ name: 'Companyia del 9e', flag: '9e', cx: WX + 1, cy: 18, h: 0, nFiles: 8, hold: 24 }, { noRetreat: true, last: { x: 150, y: 22 } }));
          ALLY.push(unit({ name: 'Batalló de la divisió Marceau', flag: 'frl', uni: 'ln', cx: WX + 1, cy: 74, h: 0, nFiles: 10, hold: 28 }, { noRetreat: true, last: { x: 150, y: 68 } }));
          reac('assenyala', '<b>Louis:</b> Les altres columnes surten del bosc al nostre costat!', 4500);
        }
        for (const p of st.posts) if (p.state === 'retreat' && p.cx > 150 && !p.routed) { for (const m of p.men) m.alive = false; p.routed = true; }   // they reach the redoubts
        if (postsDone() && !st.warnN) { st.warnN = true; reac('assenyala', '<b>Capità Le Jay:</b> Les avançades fugen cap a les redoutes. Els nostres canons no hi fan res: baioneta!', 6000); }
        const k = takenN(); if (k !== st.taken) { st.taken = k; reac('aprova', k < 3 ? '<b>Louis:</b> Una redoute és nostra! Queden: <b>' + (3 - k) + '</b>.' : '<b>Capità Le Jay:</b> Les tres redoutes són nostres! Marceau en dirà «mètodes revolucionaris». A Thuin!', 5000); }
        if (!st.done && k >= 3 && Math.hypot(c.x - TZ.x, c.y - TZ.y) < TZ.r && halted()) { st.done = true; reac('aprova', '<b>Capità Le Jay:</b> Thuin és nostra, chasseur!', 5000); }
        sweep(W, H); aiTickAll(dt); lowAllies(dt);
      },
      win: () => st.done,
      objectives: [
        { t: 'Passar el camí estret del bosc (files en arrière)', ok: () => st.through },
        { t: 'Tornar les files a la línia en sortir del bosc', ok: () => st.lineOut },
        { t: 'Fer recular les avançades fins a les redoutes', ok: () => postsDone() },
        { t: 'Prendre les tres redoutes a la baioneta', ok: () => takenN() >= 3 },
        { t: 'Entrar a Thuin', ok: () => st.done }
      ],
      goalText: 'Creua el bosc de nit, passa el camí estret amb files en arrière i torna-les a la línia, fes recular les avançades, pren les tres redoutes a la baioneta i entra a Thuin.',
      endText: 'Molt bé, chasseur: has passat el bosc a les fosques, has pres les redoutes a la baioneta i Thuin és de la República.'
    };
  }

  // ======================================================================================================
  // Level 10 · El pont de Châtelet (22 May 1794, afternoon, heavy rain): hold the bridgehead with the carabiniers
  // until the last wagon is over, then back across the bridge, the carabiniers first. Rain: wet powder (misfires on
  // both sides) and mud.
  function buildCampaign10() {
    const A = MapKit.A, W = 180, H = 100, sc = [], obs = [], walls = [], cover = [], R = MapKit.rng(110), RX = 70, BY = 50, NW = 12;
    const MSG = 'Has topat amb una casa de Châtelet: torna-ho a provar';
    const HEAD = { x0: 80, x1: 114, y0: 26, y1: 74 }, BACK = { x0: 34, x1: 54, y0: 44, y1: 56 };
    sc.push(A.field([[-36, -36], [W + 36, -36], [W + 36, H + 36], [-36, H + 36]], { kind: 'meadow' }));
    sc.push(A.field([[RX + 10, 76], [150, 78], [150, H + 4], [RX + 10, H + 4]], { kind: 'marsh', seed: 7 }), A.pond([[96, 84], [112, 82], [116, 90], [100, 93]]), A.pond([[124, 80], [134, 81], [132, 88], [122, 87]]));
    sc.push(A.road([[-30, BY], [RX - 12, BY]], { kind: 'main' }), A.road([[RX + 12, BY], [130, BY + 1], [W + 30, BY]], { kind: 'main' }), A.road([[RX + 12, BY], [96, 30], [118, -36]], { kind: 'track' }));
    sc.push(A.river([[RX, -36], [RX + 1, 30], [RX - 1, 70], [RX, H + 36]], { width: 14, water: true }), A.bridge(RX, BY, 0, { span: 24, width: 7, label: 'Pont de Châtelet' }));
    houses(A, sc, obs, walls, R, BY - 9.5, 7, 6, RX - 10); houses(A, sc, obs, walls, R, BY + 9.5, 7, 6, RX - 10);
    houses(A, sc, obs, walls, R, 24, 7, 10, RX - 12, [[30, 40]]); houses(A, sc, obs, walls, R, 76, 7, 10, RX - 12, [[24, 34]]);
    for (let i = 0; i < 14; i++) { const x = RX + 14 + R() * 90, y = 6 + R() * 18; sc.push(A.tree(x, y, { kind: 'broad', r: 1.1, seed: i })); cover.push({ x, y, r: 1.2 }); }
    sc.push(...edgeWoods(A, W, H, 121));
    sc.push(A.label('Châtelet', 34, 18, { kind: 'town', scale: 0.7 }), A.label('El Sambre', RX + 1, 88, { kind: 'water', scale: 0.6 }), A.label('Cap a Charleroi', 150, BY + 3, { kind: 'abbr', scale: 0.55 }), A.label('Cap de pont', 97, 24, { kind: 'place', scale: 0.5 }));
    const mudK = () => { const c = unitCentre(); return Math.abs(c.x - RX) < 7 && Math.abs(c.y - BY) > 3.6 ? 0.12 : 0.8; };
    // the army over the bridge behind us: men and drivers in a stream down the Charleroi track and over to Châtelet
    const PATH = DRILL.roadPath([[118, -2], [96, 30], [RX + 12, BY], [RX - 12, BY], [20, BY]]);
    const civils = [];
    const st = { t: 0, wag: NW, wt: 0, waves: 0, phase: 0, carOver: false, done: false, warnOut: 0, stream: [] };
    const car = () => ALLY.find(a => a.carab);
    const steps = [
      intro('El pont de Châtelet', 'Châtelet · 22 de maig de 1794 · tarda, pluja',
        ['«Tot l\'exèrcit ha de passar per aquest pont, chasseur, i els austríacs ens segueixen.»',
          '«Amb aquesta pluja, la meitat dels trets fallaran. Tapa la cassoleta i espera\'ls a bon tret.»',
          '«Aguanta fins que passi l\'últim carro. Llavors, pont enllà, secció per secció.»'],
        'Aguanta el <b>cap de pont</b> (el rectangle) amb els <b>carabiniers</b> mentre passa l\'exèrcit: la columna només avança si hi ets. Amb la pluja, <b>la meitat dels trets fallen</b> (també els seus) i el fang t\'alenteix: dispara de prop. Quan passi l\'<b>últim carro</b>, deixa passar primer els carabiniers i després creua el <b>pont</b> i atura\'t a <b>Châtelet</b>.'),
      step('El pont', () => st.phase === 0 ? 'Carros que han de passar: <b>' + st.wag + ' / ' + NW + '</b>. Aguanta el <b>cap de pont</b>.' : !st.carOver ? 'Els <b>carabiniers</b> passen el pont. Cobreix-los.' : 'Ara tu: creua el <b>pont</b> i atura\'t a <b>Châtelet</b>.')
    ];
    const wave = (list) => { for (const [y, nf] of list) ENEMY.push(unit({ name: 'Columna austríaca', flag: 'aut', cx: W - 4, cy: y, h: Math.PI, nFiles: nf, hold: 36 }, { reload: 6, last: { x: 96, y: BY } })); };
    return {
      _st: st, w: W, h: H, pad: 36, freeStab: true, localStab: true, start: { x: 96, y: 44 }, obstacles: obs, scene: MapKit.scene(sc), zone: null, musket: true, skirm: true, driftScale: 0.5, goalHeading: 0,
      cover, walls, mudK, minMen: 6, rain: true, misfire: 0.5, civils,
      guns: [22, 78].map((y, i) => ({ x: 168, y, h: Math.PI, name: 'Canó austríac ' + (i + 1), crew: 4, adv: true, half: true, range: 75, vis: 60, cone: 1.0, can: 25, rt: 16, rot: 0.3 })),
      tutorial: { steps, figs: [], startAtencio: true, resetStep: () => 1 },
      over(ctx, M, mini) {
        if (mini) return;
        if (st.phase === 0) box(ctx, M, HEAD, GOLD);
        if (st.carOver && !st.done) box(ctx, M, BACK, RED);
      },
      onReset() {
        Object.assign(st, { t: 0, wag: NW, wt: 0, waves: 0, phase: 0, carOver: false, done: false, warnOut: 0, stream: [] });
        civils.length = 0;
        ALLY.push(unit({ name: 'Carabiniers del 3r batalló (capità Poix)', flag: '9e', cx: 98, cy: 62, h: 0, nFiles: 8, hold: 30 }, { carab: true, noRetreat: true, stay: true }));
      },
      tick(dt) {
        if (screen !== 'game' || paused || tutOpen() || co.lost || TUT.step < 1) return;
        st.t += dt;
        const c = unitCentre(), held = inRect(c, HEAD);
        if (st.waves === 0 && st.t > 10) { st.waves = 1; wave([[BY, 8]]); reac('alerta', '<b>Louis:</b> Els austríacs! Una columna per la carretera de Charleroi!', 5000); }
        if (st.waves === 1 && st.t > 70) { st.waves = 2; wave([[30, 8]]); }
        if (st.waves === 2 && st.t > 140) { st.waves = 3; wave([[64, 8]]); reac('alerta', '<b>Capità Le Jay:</b> Una altra columna! Aguanteu, que ja queden pocs carros!', 5000); }
        if (st.phase === 0) {
          if (held) { st.wt += dt; if (st.wt >= 13) { st.wt = 0; st.wag--; if (st.wag <= 0) { st.phase = 1; const a = car(); if (a) { a.script = true; a.way = [[RX + 14, BY + 0.5], [RX - 14, BY], [20, BY + 0.5]]; } reac('assenyala', '<b>Capità Le Jay:</b> L\'últim carro ha passat! Carabiniers, pont enllà! Nosaltres els cobrim.', 6500); } } }
          else if (st.t - st.warnOut > 12) { st.warnOut = st.t; reac('louis', '<b>Louis:</b> Si deixem el cap de pont, la columna s\'atura!', 4000); }
        }
        // the stream of men over the bridge (while wagons are left)
        if (st.phase === 0 && held && (!st.stream.length || st.stream[st.stream.length - 1].s > 3)) { const o = { s: 0, uni: Math.random() < 0.3 ? 'cvb' : 'ln' }; st.stream.push(o); }
        for (const o of st.stream) o.s += 1.3 * dt * (held || st.phase > 0 ? 1 : 0);
        st.stream = st.stream.filter(o => o.s < PATH.len);
        civils.length = 0; for (const o of st.stream) { const p = DRILL.roadAt(PATH, o.s); civils.push({ ref: o, x: p.x, y: p.y, h: p.h, uni: o.uni }); }
        const a = car();
        if (a && a.script && a.way) {                                                             // the carabiniers fall back over the bridge, by the drill
          const p = a.way[0]; if (p) { if (sMarch(a, p[0], p[1], dt, 0.6) <= 1) a.way.shift(); }
          if (!st.carOver && a.way.length <= 1) { st.carOver = true; reac('assenyala', '<b>Capità Le Jay:</b> Els carabiniers ja són a l\'altra banda. Ara nosaltres: pont enllà!', 6000); }
        }
        if (!st.done && st.carOver && inRect(c, BACK) && halted()) { st.done = true; reac('aprova', '<b>Capità Le Jay:</b> Tothom és a l\'altra banda del Sambre. Ben fet, chasseur.', 6000); }
        sweep(W, H); aiTickAll(dt); lowAllies(dt);
      },
      win: () => st.done,
      objectives: [
        { t: 'Aguantar el cap de pont fins que passi l\'últim carro', ok: () => st.phase >= 1 },
        { t: 'Replegar-se pel pont després dels carabiniers', ok: () => st.done },
        { t: 'Mantenir la unitat amb almenys 6 homes', ok: () => totalMen() >= 6 }
      ],
      goalText: 'Aguanta el cap de pont de Châtelet sota la pluja fins que passi l\'últim carro de l\'exèrcit, i després replega\'t pel pont darrere dels carabiniers del capità Poix.',
      endText: 'Ben fet, chasseur: sota la pluja i amb la pólvora mullada, el 9e ha aguantat el pont fins a l\'últim carro. L\'exèrcit és a l\'altra banda del Sambre.'
    };
  }

  // ---- the levels in the campaign ----
  const L = [
    { id: 'c1n6', n: 6, title: 'Els carrers de Wervicq', desc: 'Wervicq, 13 de setembre de 1793. Neteja de holandesos dos carrers i les seves finestres, pren la plaça i aguanta-la un minut contra dos batallons austríacs que passen el pont del Lys.', build: campFull(buildCampaign6) },
    { id: 'c1n7', n: 7, title: 'Les bardisses de Dourlers', desc: 'Dourlers, 15 d\'octubre de 1793, abans de l\'alba. Espera en tiradors a les bardisses, passa el Marquais amb la divisió Balland, fes foc contra Mont Dourlers i torna a passar el rierol sense desfer-te.', build: campFull(buildCampaign7) },
    { id: 'c1n8', n: 8, title: 'L\'Amalgama', desc: 'Prop de Bouillon, 5 de març de 1794. Forma la línia al teu lloc d\'un front de 27 companyies, jura amb tots i desfila davant del representant Gillet sense perdre l\'alineació.', build: campFull(buildCampaign8) },
    { id: 'c1n9', n: 9, title: 'Les redoutes de Thuin', desc: 'Thuin, 10 de maig de 1794, 3 de la matinada. Creua el bosc de nit amb files en arrière, fes recular les avançades, pren tres redoutes a la baioneta i entra a Thuin.', build: campFull(buildCampaign9) },
    { id: 'c1n10', n: 10, title: 'El pont de Châtelet', desc: 'Châtelet, 22 de maig de 1794, sota la pluja. Aguanta el cap de pont amb els carabiniers fins que passi l\'últim carro i replega\'t pel pont.', build: campFull(buildCampaign10) }
  ];
  for (const l of L) if (!CAMP_BY_ID[l.id]) { CAMP.push(l); CAMP_BY_ID[l.id] = l; }
})();

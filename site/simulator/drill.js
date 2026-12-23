// 9e Simulator · web3d: the drill every regiment obeys (owner, 1 December 2026).
//
// PERMANENT RULE (owner): every regiment on the map, enemy or ally, is organised and moves by the École du peloton
// the owner gave (100e de ligne, «EdP» sheets, docs/EDP_ORDERS.md), with the same rules as the player's company:
//   - it marches only at the three paces of the manual: ordinaire 76, accéléré 100, de charge 120 steps a minute of
//     0.65 m (EdP 34). The pace for each purpose is set once, in RULES.pace, never in a level;
//   - it never spins about its centre: a turn of more than a quarter is a demi-tour à droite, each man turning where
//     he stands (as long as ours, 2 × TURN_T; the rear rank becomes the front, EdP 25 and 35), and a smaller one is
//     a conversion on the wing towards which it turns, the outer wing at most at the pas accéléré (EdP 53);
//   - it reloads as fast as ours: the volley waits for the slowest man, each man taking TUNE.mosquet.carrega
//     ± varia (EdP 21: the charge à volonté, about three shots a minute);
//   - it has its cadre (EdP 02): the captain on the right of the front rank, the right guide (sergeant), with the fanion if
//     French, behind him on the right of the rear rank, and behind the rear rank, two paces off, the file-closers: the
//     lieutenant behind the centre and the left guide behind the left file. When it fires, the right guide steps back
//     onto the file-closers' line and the captain goes two paces behind them, behind the centre (EdP 23); while it
//     loads, the captain and the right guide face the left, along the company (EdP 21).
//   - it carries its colour (owner, 2 December 2026) behind the centre, on the file-closers' line (colourParty): the
//     French with two sergeants and a fanion with the right guide, the British and Austrians with the sergeant with the
//     spontoon and the lieutenant beside it, and no fanion.
//
// A new level never moves a regiment by hand: it calls DRILL.march (go somewhere at a purpose's pace), DRILL.turnTo
// (face somewhere), DRILL.reload (time to reload) and DRILL.speed (m/s of a purpose). The web game's AI
// (aiUnitTick, updateEnemies, aiMergeStep) already goes through them. Units that are not drilled foot are left out on
// purpose: the light horse (its own rules), gun crews, and broken men fleeing (routEnemy: they no longer keep order).
(() => {
  'use strict';
  const RULES = {
    // pace of each purpose (keys of PACES): what our own company would use for the same thing
    pace: {
      advance: 'ordinari',      // closing with the enemy or moving to a place, in line (En avant – marche, EdP 31)
      column: 'ordinari',       // a column on the road (pas de route, 76 to 90, EdP 62)
      reinforce: 'accelerat',   // a reserve hurrying to join a regiment that has lost half its men (pas accéléré, EdP 34)
      retreat: 'ordinari',      // a beaten regiment going back in order, after its demi-tour (par le troisième rang, EdP 35)
      charge: 'carrega'         // the bayonet charge only (pas de charge 120, EdP 34)
    },
    fileCloser: 2 * 0.65,       // m: the file-closers walk two paces behind the rear rank (EdP 31)
    cadreWalk: 1.4,             // m/s at least, as the company's cadre (cadre.js)
    cadreRun: 1.75,             // m/s at most, when he hurries after his place
    cadreGap: 0.32,             // m: he steps aside from a man closer than this
    aboutMargin: 0.15,          // rad: a regiment faces about only when its aim is this much more than a quarter behind; nearer, it wheels
    aboutRest: 4,               // s after a demi-tour during which a second one needs aboutAgain beyond the quarter (the demi-tour moves the
    aboutAgain: 0.6,            // centre to the new front rank, so an aim square to the flank would otherwise fall behind each time: level 2)
    cadreJump: 40,              // m: farther than this (a checkpoint, a new level), the cadre is put in place at once; nearer, he walks
    colourGap: 0.7,             // m: the colour's sergeants (and the British lieutenant) beside the colour-bearer
    minMen: 4,                  // a unit with fewer men left has no cadre drawn
    // The march on the road (EdP 62, owner 2 December 2026), only in the walking interludes between levels, never in a
    // battle: the company goes by files, two men abreast, each file turning where the file ahead turned.
    //   Pas de route – MARCHE: the files open to about three paces, the step goes from 76 to 90 a minute;
    //   L'arme – À VOLONTÉ: each man carries his musket as he likes; Serrez vos rangs – MARCHE: the files close up
    //   again (at most at the pas accéléré for those behind) and the step is the ordinaire; Halte. Marquez le pas is
    //   never an order: a file that has caught up with its distance simply waits. Since 17 December 2026 (owner) the
    //   files and the pace are two orders: the files open (Pas de route) or closed (Serrez vos rangs), and at either
    //   the pace the player orders (ordinaire, accéléré, charge); the step is the pace's (interlude.js).
    road: {
      closedGap: 0.65,          // m between files, closed (one pace)
      openGap: 3 * 0.65,        // m between files at the pas de route (about three paces, EdP 62)
      closedWide: 0.55,         // m between the two men of a file, closed
      openWide: 0.8,            // and at the pas de route
      catchUp: 100,             // a file behind its distance closes at most at the pas accéléré
      gapRate: 0.35             // m/s: how fast the wanted distance between files opens or closes
    }
  };
  const speed = purpose => STEP * PACES[RULES.pace[purpose] || 'ordinari'].cad / 60;
  const ABOUT_T = 2 * TURN_T;   // s: a demi-tour takes two quarter turns, as ours

  // Time until the next volley is loaded: each man loads in carrega ± varia/2 and the volley waits for the slowest.
  function reload(u) {
    const T = TUNE.mosquet, n = Math.max(1, u && u.men ? u.men.filter(v => v.alive).length : 20);
    let t = 0; for (let i = 0; i < n; i++) t = Math.max(t, T.carrega * (1 + (Math.random() - 0.5) * T.varia));
    return t * (u && u.inv > 0 && window.COMBAT ? COMBAT.RULES.invLoad : 1);   // combat.js: the rear rank ahead loads slower, theirs as ours
  }

  // After a demi-tour the men keep their places, but the order of u.men (which the web's aiLayout reads as rank and
  // file) must follow where they now stand: the front rank first, each rank from its right file to its left.
  function relayout(u) {
    const c = Math.cos(u.h), s = Math.sin(u.h), live = u.men.filter(v => v.alive), dead = u.men.filter(v => !v.alive);
    const nf = Math.max(1, Math.min(live.length, u.nf || Math.ceil(live.length / 2)));
    const F = v => (v.x - u.cx) * c + (v.y - u.cy) * s, L = v => -(v.x - u.cx) * s + (v.y - u.cy) * c;
    live.sort((a, b) => F(b) - F(a));
    const ranks = []; for (let i = 0; i < live.length; i += nf) ranks.push(live.slice(i, i + nf).sort((a, b) => L(b) - L(a)));
    u.men = [].concat(...ranks, dead);
    if (ranks.length) { const a0 = ranks[0].reduce((t, v) => t + F(v), 0) / ranks[0].length; u.cx += c * a0; u.cy += s * a0; }   // the unit's centre is on its front rank, as in aiLayout
    ranks.forEach((r, k) => { for (const v of r) v.rank = Math.min(k, 1); });
  }

  // Face `want`: a demi-tour when it is more than a quarter away, otherwise a conversion on the wing at most `rate`
  // rad/s (default: the outer wing at the pas accéléré). Returns true once the unit faces it.
  const turnTo = (u, want, dt, rate) => aiAboutOrWheel(u, want, rate ?? aiWheelRate(u), dt);

  // Go towards (tx, ty) at the pace of `purpose`: turn first (demi-tour or conversion), then march straight on; the
  // unit does not step while it faces more than TUNE.ia.tolMarxa away. Returns the distance left.
  function march(u, tx, ty, purpose, dt, stopAt = 0) {
    const dx = tx - u.cx, dy = ty - u.cy, d = Math.hypot(dx, dy);
    if (d <= stopAt + 1e-6) return Math.min(d, stopAt);                         // arrived; rounding left it a hair short, and who waited for stopAt waited for ever (22 December 2026)
    if (u.closing) return d;                                                     // it closes its files first, standing
    const want = Math.atan2(dy, dx);
    turnTo(u, want, dt);
    if (!u.about && aiReady(u, 0) && Math.abs(wrapA(want - u.h)) < TUNE.ia.tolMarxa) { const sp = Math.min(speed(purpose) * dt, d - stopAt); aiMove(u, Math.cos(u.h) * sp, Math.sin(u.h) * sp); }
    return d;
  }

  // ---- how an officer or a sergeant walks to his place (ours in cadre.js, every other regiment's below) ----
  // He goes round the company, never through it (EdP 23 and 25: by the flank, or through the captain's gap): the
  // company is a box in its own frame, and he walks by its corners when the straight way would cross it. Farther than
  // WALK.side he faces the way he walks (turning first); then he faces hT.
  function route(c, p, men, h, pad) {
    if (!men.length) return p;
    const f = { x: Math.cos(h), y: Math.sin(h) }, r = { x: -f.y, y: f.x }, A = q => ({ a: q.x * f.x + q.y * f.y, l: q.x * r.x + q.y * r.y }), W = q => ({ x: f.x * q.a + r.x * q.l, y: f.y * q.a + r.y * q.l });
    let a0 = Infinity, a1 = -Infinity, l0 = Infinity, l1 = -Infinity;
    for (const v of men) { const q = A(v); a0 = Math.min(a0, q.a); a1 = Math.max(a1, q.a); l0 = Math.min(l0, q.l); l1 = Math.max(l1, q.l); }
    a0 -= pad; a1 += pad; l0 -= pad; l1 += pad;
    const inside = q => q.a > a0 && q.a < a1 && q.l > l0 && q.l < l1;
    const hit = (P, Q) => {                                                      // does the segment cross the box (Liang–Barsky)?
      let t0 = 0, t1 = 1; const da = Q.a - P.a, dl = Q.l - P.l;
      for (const [p, q] of [[-da, P.a - a0], [da, a1 - P.a], [-dl, P.l - l0], [dl, l1 - P.l]]) {
        if (Math.abs(p) < 1e-12) { if (q <= 0) return false; continue; }
        const t = q / p; if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; }
      }
      return t1 - t0 > 1e-6;
    };
    const S = A(c), G = A(p);
    if (inside(S) || inside(G) || !hit(S, G)) return p;
    const e = 0.05, N = [S, { a: a0 - e, l: l0 - e }, { a: a0 - e, l: l1 + e }, { a: a1 + e, l: l0 - e }, { a: a1 + e, l: l1 + e }, G];
    const dist = N.map(() => Infinity), prev = N.map(() => -1), done = N.map(() => false); dist[0] = 0;
    for (let k = 0; k < N.length; k++) {
      let u = -1; for (let i = 0; i < N.length; i++) if (!done[i] && (u < 0 || dist[i] < dist[u])) u = i;
      if (u < 0 || dist[u] === Infinity) break; done[u] = true;
      for (let v = 0; v < N.length; v++) if (!done[v] && !hit(N[u], N[v])) { const w = dist[u] + Math.hypot(N[v].a - N[u].a, N[v].l - N[u].l); if (w < dist[v]) { dist[v] = w; prev[v] = u; } }
    }
    let v = N.length - 1; if (prev[v] < 0) return p;
    while (prev[v] > 0) v = prev[v];
    return W(N[v]);
  }
  // Is the way ahead (look m along angle a) clear of the men? A man within `half` of the line blocks it.
  function clearWay(c, a, men, look, half) {
    const ux = Math.cos(a), uy = Math.sin(a);
    for (const m of men) { const rx = m.x - c.x, ry = m.y - c.y, t = rx * ux + ry * uy; if (t > 0.02 && t < look && Math.abs(-rx * uy + ry * ux) < half) return false; }
    return true;
  }
  // One frame of an officer or sergeant going to his place p and then facing hT. He always faces the way he walks
  // (turning first, keeping pace with the company as well), steps round any man in his way, by the free side, or waits;
  // only within ARRIVE of his place, standing, does he face hT.
  const ARRIVE = 0.15, TURN = 6;
  function walkCadre(c, p, hT, men, h, speed, dt, avoid) {          // avoid: every man he must not walk into (default: men, his unit)
    const x0 = c.x, y0 = c.y, placed = c.h === undefined;
    walkCadreStep(c, p, hT, men, h, speed, dt, avoid);
    // whatever moved him, he faces the way he moved: he turns to it, and does not step on while he faces more than
    // 53° away from it (so he never walks sideways or backwards)
    const mx = c.x - x0, my = c.y - y0, md = Math.hypot(mx, my);
    if (!placed && md < 1 && md / Math.max(dt, 1e-3) > 0.3) {                      // (not when he is first put in place)
      const dir = Math.atan2(my, mx), e0 = wrapA(dir - c.h); c.h += Math.sign(e0) * Math.min(Math.abs(e0), TURN * dt);
      const k = WALK.ahead(wrapA(dir - c.h)); if (k < 1) { c.x = x0 + mx * k; c.y = y0 + my * k; }
    }
  }
  function walkCadreStep(c, p, hT, men, h, speed, dt, avoid) {
    const rem = Math.hypot(p.x - c.x, p.y - c.y), face = to => { const e = wrapA(to - c.h); c.h += Math.sign(e) * Math.min(Math.abs(e), TURN * dt); };
    const vt = c.pt ? Math.hypot(p.x - c.pt.x, p.y - c.pt.y) / Math.max(dt, 1e-3) : 0, pt = c.pt; c.pt = { x: p.x, y: p.y };
    if (c.h === undefined || rem > RULES.cadreJump) { c.x = p.x; c.y = p.y; c.h = hT; c.moving = false; return; }
    if (rem <= ARRIVE) {                                                            // on his place: keeps pace with it, or stands and faces hT
      if (vt > 0.05 && pt) face(Math.atan2(p.y - pt.y, p.x - pt.x)); else face(hT);
      if (rem > 1e-9) { const s = Math.min(rem, Math.min(RULES.cadreRun, Math.max(speed, vt * 1.2)) * dt); c.x += (p.x - c.x) / rem * s; c.y += (p.y - c.y) / rem * s; }   // no hop onto the place
      c.moving = vt > 0.05; return;
    }
    const wp = route(c, p, men, h, 0.35), a0 = Math.atan2(wp.y - c.y, wp.x - c.x), d = Math.hypot(wp.x - c.x, wp.y - c.y);
    const look = Math.min(0.9, rem), half = 0.4, sd = c.dev || 1;
    let a = null;
    for (const o of [0, 0.5, -0.5, 1.0, -1.0, 1.5, -1.5]) { const k = a0 + o * sd; if (clearWay(c, k, avoid || men, look, half)) { a = k; if (o) c.dev = Math.sign(o * sd); break; } }
    if (a === null) {                                                             // hemmed in: he waits, then slips through a gap between two files (EdP 25: through the captain's gap)
      c.stuck = (c.stuck || 0) + dt;
      if (c.stuck > 0.6) for (const o of [0, 0.5, -0.5, 1.0, -1.0, 1.5, -1.5, 2.0, -2.0, 2.6, -2.6]) { const k = a0 + o * sd; if (clearWay(c, k, avoid || men, Math.min(0.5, rem), 0.2)) { a = k; break; } }
      if (a === null) { c.moving = false; return; }
    } else c.stuck = 0;
    face(a);
    const s = Math.min(speed * dt * WALK.ahead(wrapA(a - c.h)), d);
    c.x += Math.cos(a) * s; c.y += Math.sin(a) * s; c.moving = s > 1e-4;
  }
  // A man walking into him: he steps aside. He turns to the way he steps and steps only as far as he faces it (he is
  // never pushed sideways or backwards, owner, 3 December 2026); only a man closer than 0.25 m moves him at once, so
  // nobody walks through him.
  function giveWay(c, men, dt = 1 / 30) {
    const x0 = c.x, y0 = c.y;
    for (const m of men) { const dx = c.x - m.x, dy = c.y - m.y, d = Math.hypot(dx, dy); if (d < RULES.cadreGap && d > 1e-6) { c.x = m.x + dx / d * RULES.cadreGap; c.y = m.y + dy / d * RULES.cadreGap; } }
    const mx = c.x - x0, my = c.y - y0; if (Math.hypot(mx, my) < 1e-6 || c.h === undefined) return;
    const dir = Math.atan2(my, mx), e = wrapA(dir - c.h); c.h += Math.sign(e) * Math.min(Math.abs(e), TURN * dt);
    const k = WALK.ahead(wrapA(dir - c.h)); c.x = x0 + mx * k; c.y = y0 + my * k;
    for (const m of men) { const dx = c.x - m.x, dy = c.y - m.y, d = Math.hypot(dx, dy); if (d < 0.25 && d > 1e-6) { c.x = m.x + dx / d * 0.25; c.y = m.y + dy / d * 0.25; } }
  }

  // ---- the cadre of every other regiment (view only: it neither fires nor falls, as the company's) ----
  const CAD = new WeakMap();
  const firing = u => u.ai ? (u.ph === 'aim' || u.ph === 'fire') : u.cstate === 'volley' ? true : !!(u.shoots && u.alert && u.aimT > 0);
  const loading = u => u.ai ? (u.ph === 'load' && u.reload > 0) : !!(u.shoots && u.alert && u.reload > 0);
  function places(u) {
    const live = u.men.filter(v => v.alive && !v.fl); if (live.length < RULES.minMen) return null;
    const h = u.h, f = { x: Math.cos(h), y: Math.sin(h) }, r = { x: -f.y, y: f.x };
    let fmin = Infinity, fmax = -Infinity, lmin = Infinity, lmax = -Infinity;
    // while it closes its files the cadre takes its places on the line as it will stand, not on the men still walking
    const pts = u.closing ? aiLayout(u).filter((_, i) => u.men[i] && u.men[i].alive) : live;
    for (const v of pts) { const a = (v.x - u.cx) * f.x + (v.y - u.cy) * f.y, l = (v.x - u.cx) * r.x + (v.y - u.cy) * r.y;
      fmin = Math.min(fmin, a); fmax = Math.max(fmax, a); lmin = Math.min(lmin, l); lmax = Math.max(lmax, l); }
    const P = (a, l) => ({ x: u.cx + f.x * a + r.x * l, y: u.cy + f.y * a + r.y * l }), back = fmin - RULES.fileCloser, mid = (lmin + lmax) / 2;
    const fire = firing(u), load = loading(u) && !fire, left = h - Math.PI / 2;
    return {
      cp: { ...(fire ? P(back - RULES.fileCloser, mid) : P(fmax, lmax + FRONT)), h: load ? left : h },
      gd: { ...(fire ? P(back, lmax) : P(fmin, lmax + FRONT)), h: load ? left : h },
      ...colourParty(u, P, back, mid, h),
      gi: { ...P(back, lmin), h }
    };
  }
  // The colour (owner, 2 December 2026): every regiment carries its colour behind the centre, on the file-closers' line.
  //   - French: the small fanion stays with the right guide; behind the centre the porte-drapeau (cl) with the colour,
  //     smaller and fringed with gold, between two sergeants (s1 on his right, s2 on his left); the lieutenant moves
  //     beside them.
  //   - British and Austrians: no fanion; behind the centre the ensign (cl) with the large colour, the sergeant with
  //     the spontoon (pk) on his right and the lieutenant, as ever a file-closer, on his left.
  // Light troops (jägers) and pickets carry no colour.
  function nation(u) {
    if (ALLY.includes(u)) return 'fr';
    if (u.flag === 'b33' || u.flag === 'b14') return 'gb';
    if (u.flag === 'hlg' || /hann?over/i.test(u.name || '')) return 'hn';   // the Hanoverians: the British party, their own colour
    return 'au';
  }
  function colourParty(u, P, back, mid, h) {
    if (u.jager || u.picket) return { t: { ...P(back, mid - FRONT * 0.5), h } };
    const w = RULES.colourGap;
    if (nation(u) === 'fr') return { cl: { ...P(back, mid), h }, s1: { ...P(back, mid + w), h }, s2: { ...P(back, mid - w), h }, t: { ...P(back, mid - 2.2 * w), h } };
    return { cl: { ...P(back, mid), h }, pk: { ...P(back, mid + w), h }, t: { ...P(back, mid - w), h } };
  }
  function cadreOf(u, dt) {
    const p = places(u); if (!p) { CAD.delete(u); return null; }
    let st = CAD.get(u);
    if (!st) { st = {}; for (const k in p) st[k] = { role: k, x: p[k].x, y: p[k].y, h: p[k].h }; CAD.set(u, st); }
    const live = u.men.filter(v => v.alive && !v.fl), sp = Math.max(RULES.cadreWalk, speed('reinforce') * 1.4);
    for (const k in p) { walkCadre(st[k], p[k], p[k].h, live, u.h, sp, dt); giveWay(st[k], live, dt); }
    return st;
  }
  // The units that carry a cadre: drilled foot of both sides that still stands.
  function drilled(crewUnits) {
    const out = [];
    for (const u of [...ENEMY, ...ALLY]) if (!u.cav && !u.routed && !u.gun && !(crewUnits && crewUnits.has(u)) && u.men && u.men.length) out.push(u);
    return out;
  }

  // ---- the walks' quick march (×3, interlude.js) ----
  // On a walk the player may let the time run three times as fast: the column then takes three steps of dt in a
  // frame. The company's officers and sergeants live in the same time (cadre.js): their frame lasts time() × dt, at
  // their own paces and turning rate (never a faster pace in the walk's own time), so they keep their places beside the
  // column instead of falling behind it. The walk sets the factor on every tick; it is 1 everywhere else.
  let timeK = 1;
  function time(k) { if (k !== undefined) timeK = k > 1 ? k : 1; return timeK; }

  // ---- the column on the road (RULES.road): col = { s: [arc length of each file], v, gap, wide, mode, t, hold } ----
  // mode: 'halt', 'route' (pas de route: files open) or 'closed' (files closed); at either the column marches at
  // col.pace: the ordinaire, the accéléré or the charge (owner, 17 December 2026: the files and the pace are apart). The head file walks at the mode's cadence; every other file walks to its
  // distance behind the file ahead, never backwards and never faster than the pas accéléré (or, when the head itself
  // goes faster, a little faster than the head). The men are placed on the road at their file's arc length, facing
  // along it, the two of a file side by side: so each file turns exactly where the one ahead turned.
  function roadCad(col) {
    return PACES[col.pace || 'ordinari'].cad;
  }
  function roadStep(col, path, dt) {
    const R = RULES.road, n = col.s.length;
    col.t = col.mode === 'route' && !col.hold ? (col.t || 0) + dt : 0;
    const cad = roadCad(col);
    col.v = col.mode === 'halt' || col.hold ? 0 : STEP * cad / 60;   // hold: the head marks time (never an order), the files keep opening or closing
    const gapT = col.mode === 'route' ? R.openGap : R.closedGap, wideT = col.mode === 'route' ? R.openWide : R.closedWide;
    if (col.mode !== 'halt') {               // the files open or close only on the march
      col.gap += Math.sign(gapT - col.gap) * Math.min(Math.abs(gapT - col.gap), R.gapRate * dt);
      col.wide += Math.sign(wideT - col.wide) * Math.min(Math.abs(wideT - col.wide), R.gapRate * 0.5 * dt);
    }
    const vMax = STEP * Math.max(R.catchUp, col.mode === 'halt' ? 0 : cad + 12) / 60;
    col.s[0] = Math.min(path.len, col.s[0] + col.v * dt);
    for (let i = 1; i < n; i++) {
      const want = col.s[i - 1] - col.gap, d = want - col.s[i];
      if (d > 0) col.s[i] += Math.min(d, (col.mode === 'halt' ? vMax : Math.max(col.v, Math.min(vMax, col.v + d))) * dt);
    }
  }
  // Point and heading of the road at arc length s (path: { pts: [[x, y]...], cum: [arc length at each point], len }).
  function roadAt(path, s) {
    const P = path.pts, C = path.cum; s = Math.max(0, Math.min(path.len, s));
    let i = 1; while (i < P.length - 1 && C[i] < s) i++;
    const a = P[i - 1], b = P[i], L = C[i] - C[i - 1] || 1, k = (s - C[i - 1]) / L;
    return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, h: Math.atan2(b[1] - a[1], b[0] - a[0]) };
  }
  function roadPath(pts) {                   // a smooth road through the points, with its arc lengths
    const sm = typeof MapKit !== 'undefined' && MapKit.smooth ? MapKit.smooth(pts, 12) : pts, cum = [0];
    for (let i = 1; i < sm.length; i++) cum.push(cum[i - 1] + Math.hypot(sm[i][0] - sm[i - 1][0], sm[i][1] - sm[i - 1][1]));
    return { pts: sm, cum, len: cum[cum.length - 1] };
  }
  // Puts the men of each file on the road: files = [[right man, left man], ...] from the head.
  function roadPlace(col, path, files) {
    files.forEach((f, i) => {
      const p = roadAt(path, col.s[i]), q = roadAt(path, col.s[i] + 0.6), h = Math.atan2(q.y - p.y, q.x - p.x) || p.h, rx = -Math.sin(h), ry = Math.cos(h);
      f.forEach((m, j) => { if (!m) return; const o = (j === 0 ? 1 : -1) * col.wide / 2; m.x = p.x + rx * o; m.y = p.y + ry * o; m.h = h; });
    });
  }

  window.DRILL = { RULES, nation, speed, reload, relayout, turnTo, march, cadreOf, drilled, walkCadre, giveWay, route, clearWay, ABOUT_T, roadStep, roadCad, roadAt, roadPath, roadPlace, time };
})();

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
//   - it has its cadre (EdP 02): the captain on the right of the front rank, the right guide (sergeant) with the fanion
//     behind him on the right of the rear rank, and behind the rear rank, two paces off, the file-closers: the
//     lieutenant behind the centre and the left guide behind the left file. When it fires, the right guide steps back
//     onto the file-closers' line and the captain goes two paces behind them, behind the centre (EdP 23); while it
//     loads, the captain and the right guide face the left, along the company (EdP 21).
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
    cadreJump: 6,               // m: farther than this, the cadre is put in place at once
    minMen: 4                   // a unit with fewer men left has no cadre drawn
  };
  const speed = purpose => STEP * PACES[RULES.pace[purpose] || 'ordinari'].cad / 60;
  const ABOUT_T = 2 * TURN_T;   // s: a demi-tour takes two quarter turns, as ours

  // Time until the next volley is loaded: each man loads in carrega ± varia/2 and the volley waits for the slowest.
  function reload(u) {
    const T = TUNE.mosquet, n = Math.max(1, u && u.men ? u.men.filter(v => v.alive).length : 20);
    let t = 0; for (let i = 0; i < n; i++) t = Math.max(t, T.carrega * (1 + (Math.random() - 0.5) * T.varia));
    return t;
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
    if (d <= stopAt) return d;
    const want = Math.atan2(dy, dx);
    turnTo(u, want, dt);
    if (!u.about && Math.abs(wrapA(want - u.h)) < TUNE.ia.tolMarxa) { const sp = Math.min(speed(purpose) * dt, d - stopAt); aiMove(u, Math.cos(u.h) * sp, Math.sin(u.h) * sp); }
    return d;
  }

  // ---- the cadre of every other regiment (view only: it neither fires nor falls, as the company's) ----
  const CAD = new WeakMap();
  const firing = u => u.ai ? (u.ph === 'aim' || u.ph === 'fire') : u.cstate === 'volley' ? true : !!(u.shoots && u.alert && u.aimT > 0);
  const loading = u => u.ai ? (u.ph === 'load' && u.reload > 0) : !!(u.shoots && u.alert && u.reload > 0);
  function places(u) {
    const live = u.men.filter(v => v.alive && !v.fl); if (live.length < RULES.minMen) return null;
    const h = u.h, f = { x: Math.cos(h), y: Math.sin(h) }, r = { x: -f.y, y: f.x };
    let fmin = Infinity, fmax = -Infinity, lmin = Infinity, lmax = -Infinity;
    for (const v of live) { const a = (v.x - u.cx) * f.x + (v.y - u.cy) * f.y, l = (v.x - u.cx) * r.x + (v.y - u.cy) * r.y;
      fmin = Math.min(fmin, a); fmax = Math.max(fmax, a); lmin = Math.min(lmin, l); lmax = Math.max(lmax, l); }
    const P = (a, l) => ({ x: u.cx + f.x * a + r.x * l, y: u.cy + f.y * a + r.y * l }), back = fmin - RULES.fileCloser, mid = (lmin + lmax) / 2;
    const fire = firing(u), load = loading(u) && !fire, left = h - Math.PI / 2;
    return {
      cp: { ...(fire ? P(back - RULES.fileCloser, mid) : P(fmax, lmax + FRONT)), h: load ? left : h },
      gd: { ...(fire ? P(back, lmax) : P(fmin, lmax + FRONT)), h: load ? left : h },
      t: { ...P(back, mid - FRONT * 0.5), h },
      gi: { ...P(back, lmin), h }
    };
  }
  function cadreOf(u, dt) {
    const p = places(u); if (!p) { CAD.delete(u); return null; }
    let st = CAD.get(u);
    if (!st) { st = {}; for (const k in p) st[k] = { role: k, x: p[k].x, y: p[k].y, h: p[k].h }; CAD.set(u, st); }
    const step = Math.max(RULES.cadreWalk, speed('reinforce') * 1.4) * dt;
    for (const k in p) {
      const c = st[k], dx = p[k].x - c.x, dy = p[k].y - c.y, d = Math.hypot(dx, dy);
      if (d > RULES.cadreJump || d <= step || !(d > 1e-9)) { c.x = p[k].x; c.y = p[k].y; } else { c.x += dx / d * step; c.y += dy / d * step; }
      c.h = p[k].h; c.moving = d > 0.05;
    }
    return st;
  }
  // The units that carry a cadre: drilled foot of both sides that still stands.
  function drilled(crewUnits) {
    const out = [];
    for (const u of [...ENEMY, ...ALLY]) if (!u.cav && !u.routed && !u.gun && !(crewUnits && crewUnits.has(u)) && u.men && u.men.length) out.push(u);
    return out;
  }

  window.DRILL = { RULES, speed, reload, relayout, turnTo, march, cadreOf, drilled, ABOUT_T };
})();

// 9e Simulator 3D — the way round what stands in the column's way (owner, 15 December 2026).
//
// «si li dic que vagi del punt A al punt B es xoca amb coses random i no les esquiva i he de tocar jo el teclat»: the
// waypoint's route of the open walks (world.js, depot.js) was the road graph, or a straight line when the goal was near
// or had no road to it, and nothing looked at what stood on it. PATHF.find looks for the way on the open walk's own
// grid (interlude.js, genOpen: 1 m cells, non-zero where water, houses, walls, thick woods, hedges, people or beasts
// stop the column), in cells of CELL metres that are free only when nothing stands within the column's half-width and
// a margin of their centre. It is an A* in eight directions, a little dearer off the roads so that the column keeps to
// them where they go the same way, inside a window round the two ends that grows when no way is found in it. The way is
// then pulled straight wherever the free cells allow, so that the head (which turns only as it walks, interlude.js
// TURN_R) does not zigzag. PATHF.repair keeps a route of the road graph and replaces only its legs that cross
// something with a way found round it.
(() => {
  'use strict';
  const CELL = 1;                  // m: a cell of the search (the grid's own, so that a narrow bridge or gate stays open)
  const OFF_ROAD = 1.6;            // the cost of a metre off the roads, against 1 on them
  const ROAD_W = 3;                // m each side of a road's middle that count as the road
  const MAX_POP = 400000;          // cells taken from the open list before a search gives up
  const MAX_BOX = 1500000;         // cells at most in a search's window (a long march keeps to the road graph instead)
  const CACHE = new WeakMap();     // grid → { cw, ch, clear: { [clearance]: Uint8Array }, road: Uint8Array }

  function state(g) {
    let s = CACHE.get(g.grid);
    if (!s) { s = { cw: Math.ceil(g.W / CELL), ch: Math.ceil(g.H / CELL), clear: {}, road: null }; CACHE.set(g.grid, s); }
    return s;
  }
  // 1 = free, 2 = blocked (0 = not looked at yet): a cell is free when no 1 m cell of the grid within r of its centre is
  // marked. r is the clearance (the column's half-width and a margin) plus half the cell's diagonal.
  function clearOf(g, s, clr) {
    const k = clr.toFixed(2); if (!s.clear[k]) s.clear[k] = new Uint8Array(s.cw * s.ch);
    const C = s.clear[k], r = clr + CELL * 0.71, r2 = r * r;
    return (cx, cy) => {
      if (cx < 0 || cy < 0 || cx >= s.cw || cy >= s.ch) return false;
      const i = cy * s.cw + cx; if (C[i]) return C[i] === 1;
      const x0 = (cx + 0.5) * CELL, y0 = (cy + 0.5) * CELL; let ok = true;
      for (let y = Math.max(0, Math.floor(y0 - r)); ok && y <= Math.min(g.H - 1, Math.floor(y0 + r)); y++)
        for (let x = Math.max(0, Math.floor(x0 - r)); x <= Math.min(g.W - 1, Math.floor(x0 + r)); x++) {
          const dx = x + 0.5 - x0, dy = y + 0.5 - y0; if (dx * dx + dy * dy > r2) continue;
          if (g.grid[y * g.W + x]) { ok = false; break; }
        }
      if (x0 - r < 0 || y0 - r < 0 || x0 + r > g.W || y0 + r > g.H) ok = false;      // the world's edge
      C[i] = ok ? 1 : 2; return ok;
    };
  }
  function roadOf(g, s) {
    if (s.road) return s.road;
    const R = s.road = new Uint8Array(s.cw * s.ch), rr = ROAD_W / CELL;
    for (const r of g.roads || []) {
      const P = r.pts || []; for (let i = 1; i < P.length; i++) {
        const a = P[i - 1], b = P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L));
        for (let k = 0; k <= n; k++) {
          const x = (a[0] + (b[0] - a[0]) * k / n) / CELL, y = (a[1] + (b[1] - a[1]) * k / n) / CELL;
          for (let cy = Math.floor(y - rr); cy <= Math.floor(y + rr); cy++) for (let cx = Math.floor(x - rr); cx <= Math.floor(x + rr); cx++)
            if (cx >= 0 && cy >= 0 && cx < s.cw && cy < s.ch) R[cy * s.cw + cx] = 1;
        }
      }
    }
    return R;
  }
  // Is the straight line a–b (metres) clear of every blocked cell?
  function sight(s, free, a, b) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / (CELL * 0.5)));
    for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n; if (!free(Math.floor(x / CELL), Math.floor(y / CELL))) return false; }
    return true;
  }
  // The nearest free cell to a point (the head may stand close to a hedge, the goal on a house's door).
  function nearestFree(s, free, x, y, reach) {
    const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL); if (free(cx, cy)) return [cx, cy];
    for (let r = 1; r <= reach; r++) { let best = null, bd = 1e9;
      for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r || !free(cx + i, cy + j)) continue; const d = i * i + j * j; if (d < bd) { bd = d; best = [cx + i, cy + j]; } }
      if (best) return best; }
    return null;
  }
  function search(g, s, free, road, a, b, box) {
    const [x0, y0, x1, y1] = box, w = x1 - x0 + 1, h = y1 - y0 + 1, N = w * h;
    const cost = new Float32Array(N).fill(Infinity), from = new Int32Array(N).fill(-1), done = new Uint8Array(N);
    const id = (x, y) => (y - y0) * w + (x - x0), H = [], F = [];
    const heur = (x, y) => { const dx = Math.abs(x - b[0]), dy = Math.abs(y - b[1]); return (Math.max(dx, dy) + 0.414 * Math.min(dx, dy)) * CELL * 1.15; };
    const push = (f, i) => { H.push(i); F.push(f); let k = H.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (F[p] <= F[k]) break; [F[p], F[k]] = [F[k], F[p]]; [H[p], H[k]] = [H[k], H[p]]; k = p; } };
    const pop = () => { const top = H[0], lh = H.pop(), lf = F.pop(); if (H.length) { H[0] = lh; F[0] = lf; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < H.length && F[l] < F[m]) m = l; if (r < H.length && F[r] < F[m]) m = r; if (m === k) break; [F[m], F[k]] = [F[k], F[m]]; [H[m], H[k]] = [H[k], H[m]]; k = m; } } return top; };
    const ia = id(a[0], a[1]), ib = id(b[0], b[1]); cost[ia] = 0; push(heur(a[0], a[1]), ia);
    const D8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
    let pops = 0;
    while (H.length && pops++ < MAX_POP) {
      const u = pop(); if (done[u]) continue; done[u] = 1; if (u === ib) break;
      const ux = u % w + x0, uy = (u / w | 0) + y0;
      for (const [dx, dy, dl] of D8) {
        const vx = ux + dx, vy = uy + dy; if (vx < x0 || vy < y0 || vx > x1 || vy > y1) continue;
        const v = id(vx, vy); if (done[v] || !free(vx, vy)) continue;
        if (dx && dy && (!free(ux + dx, uy) || !free(ux, uy + dy))) continue;           // no cutting a corner
        const c = cost[u] + dl * CELL * (road[vy * s.cw + vx] ? 1 : OFF_ROAD);
        if (c < cost[v]) { cost[v] = c; from[v] = u; push(c + heur(vx, vy), v); }
      }
    }
    if (!done[ib]) return null;
    const out = []; for (let u = ib; u >= 0; u = from[u]) out.push([(u % w + x0 + 0.5) * CELL, ((u / w | 0) + y0 + 0.5) * CELL]);
    return out.reverse();
  }
  // Pulls the way straight: from each kept point, the farthest later point in sight.
  function pull(s, free, P) {
    if (P.length < 3) return P;
    const out = [P[0]]; let i = 0;
    while (i < P.length - 1) { let j = P.length - 1; while (j > i + 1 && !sight(s, free, P[i], P[j])) j--; out.push(P[j]); i = j; }
    return out;
  }
  // The way from `from` to `to` ([x, y] in metres) round what stands on the grid, or null. opt.clear: the clearance (m).
  function find(g, from, to, opt = {}) {
    if (!g || !g.grid || !g.W) return null;
    const s = state(g), road = roadOf(g, s);
    for (const clr of opt.clear != null ? [opt.clear] : [1.0, 0.5]) {
      const free = clearOf(g, s, clr);
      if (sight(s, free, from, to)) return [from.slice(), to.slice()];
      const a = nearestFree(s, free, from[0], from[1], 6), b = nearestFree(s, free, to[0], to[1], 20); if (!a || !b) continue;
      const span = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const pads = opt.local ? [Math.max(12, span * 0.3), Math.max(30, span * 0.8)] : [Math.max(20, span * 0.3), Math.max(60, span * 0.8), Math.max(150, span * 1.5), Math.max(400, span * 3)];
      for (const pad of pads) {
        const box = [Math.max(0, Math.min(a[0], b[0]) - pad | 0), Math.max(0, Math.min(a[1], b[1]) - pad | 0), Math.min(s.cw - 1, Math.max(a[0], b[0]) + pad | 0), Math.min(s.ch - 1, Math.max(a[1], b[1]) + pad | 0)];
        if ((box[2] - box[0] + 1) * (box[3] - box[1] + 1) > MAX_BOX) break;
        const P = search(g, s, free, road, a, b, box);
        if (P) { P[0] = from.slice(); P.push(to.slice()); return pull(s, free, P); }
      }
    }
    return null;
  }
  // Is the line a–b open on the grid itself, for a column `half` metres each side of it? (the roads' own legs: a road
  // goes through gates and over bridges narrower than the search's cells allow, but nobody may stand on it)
  function open(g, a, b, half) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 0.5)), nx = -(b[1] - a[1]) / (L || 1), ny = (b[0] - a[0]) / (L || 1);
    for (let k = 0; k <= n; k++) for (const o of [0, -half, half]) {
      const x = Math.floor(a[0] + (b[0] - a[0]) * k / n + nx * o), y = Math.floor(a[1] + (b[1] - a[1]) * k / n + ny * o);
      if (x < 0 || y < 0 || x >= g.W || y >= g.H || g.grid[y * g.W + x]) return false;
    }
    return true;
  }
  // A route (a list of points, the road graph's) whose legs that cross something are replaced by a way round it, found
  // near the leg; a leg with no way round is kept (the head steps round what it can as it walks).
  function repair(g, R, opt = {}) {
    if (!g || !g.grid || !R || R.length < 2) return R;
    const out = [R[0].slice()];
    for (let i = 1; i < R.length; i++) {
      const a = out[out.length - 1], b = R[i];
      if (open(g, a, b, 0.6)) { out.push(b.slice()); continue; }
      // round it: from the last open point before the leg to the first open point after it
      let j = i; while (j < R.length - 1 && j < i + 6 && !open(g, R[j], R[j + 1], 0.6)) j++;
      const P = find(g, a, R[j], Object.assign({ local: true }, opt));
      if (P) { out.push(...P.slice(1)); i = j; } else out.push(b.slice());
    }
    return out;
  }
  // Is the leg a–b clear (for the checks)?
  function clearLine(g, a, b, clr = 0.5) { const s = state(g); return sight(s, clearOf(g, s, clr), a, b); }

  // ---- the head following a waypoint's route (world.js and depot.js, WORLD_HOOKS.steer / DEPOT_HOOKS.steer) ----
  // WP: { R (the route), i, x, y, walk, mine, t0, stuck, tries, abouts, about, aboutAt }. io: { col (the column), code
  // (what stops the head now, interlude.js ST.code), noWay (no free turn), order(k), openAbout(), head(), route(from),
  // arriveR, arrive(), stuckSay() }. Returns the turn the head wants (−1…1), or null when the player steers.
  // Everything runs in the game's own time (one call a step), so a quick march (×3) or a slow frame changes nothing.
  const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
  const segU = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1]; return ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1); };
  const segDist = (p, a, b) => { const u = Math.max(0, Math.min(1, segU(p, a, b))); return Math.hypot(p[0] - a[0] - (b[0] - a[0]) * u, p[1] - a[1] - (b[1] - a[1]) * u); };
  function follow(WP, hd, h, io) {
    const c = io.col, now = performance.now();
    // a demi-tour under way (Halte, Demi-tour, En avant): the column halts, stands, faces about, and goes on from its
    // new head (the last file) by a way found again from there
    if (WP.about) {
      WP.mine = true;
      if (c.mode !== 'halt') { io.order('halt'); return null; }
      if (c.v > 0.02) return null;
      io.openAbout(); const nh = io.head().slice(); WP.aboutAt = nh;
      // the same way on (a new one only when the old was blocked: two ways found in turn would send it to and fro), from
      // the leg nearest the new head
      if (WP.about === 'reroute') { WP.R = io.route(nh); WP.i = 0; }
      else { let bi = 0, bd = 1e9; for (let k = 0; k < WP.R.length - 1; k++) { const d = segDist(nh, WP.R[k], WP.R[k + 1]); if (d < bd) { bd = d; bi = k; } } WP.i = bi; }
      WP.about = false; WP.stuck = 0; WP.mine = false; WP.t0 = now; io.order('march'); return 0;
    }
    if (c.mode === 'halt') { if (WP.mine || now - (WP.t0 || 0) < 3000) return null; WP.walk = false; return null; }   // the player halted: the column is his again
    const R = WP.R, dGoal = Math.hypot(WP.x - h[0], WP.y - h[1]), offGoal = Math.abs(wrapA(Math.atan2(WP.y - h[1], WP.x - h[0]) - hd));
    // arrived; or so near that the goal lies beside or behind the head (it could only be reached by circling round it)
    if (dGoal < io.arriveR || (dGoal < 16 && offGoal > 1.2)) { io.arrive(); return 0; }
    // the head's place on the route: the nearest of the next legs, never one behind; then past a corner gone by
    let bi = WP.i, bd = segDist(h, R[WP.i], R[WP.i + 1]);
    for (let k = WP.i + 1; k < Math.min(R.length - 1, WP.i + 8); k++) { const d = segDist(h, R[k], R[k + 1]); if (d < bd - 0.5) { bd = d; bi = k; } }
    WP.i = bi;
    while (WP.i < R.length - 2) {
      const b = R[WP.i + 1], db = Math.hypot(b[0] - h[0], b[1] - h[1]), off = Math.abs(wrapA(Math.atan2(b[1] - h[1], b[0] - h[0]) - hd));
      if (segU(h, R[WP.i], b) > 1 || db < 5 || (db < 10 && off > 1.4)) WP.i++; else break;
    }
    const aim = look => {
      let left = look, k = WP.i + 1;
      const a = R[WP.i], b = R[k], u = Math.max(0, Math.min(1, segU(h, a, b)));
      let x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u;
      while (left > 0 && k < R.length) { const dd = Math.hypot(R[k][0] - x, R[k][1] - y); if (dd >= left) { x += (R[k][0] - x) * left / dd; y += (R[k][1] - y) * left / dd; left = 0; } else { left -= dd; x = R[k][0]; y = R[k][1]; k++; } }
      return [x, y];
    };
    // the way lies behind the column: Halte, Demi-tour, En avant (a column of files does not wheel about on itself);
    // at most twice on a march, and not again before the head has gone 25 m from where it last faced about
    const far = !WP.aboutAt || Math.hypot(h[0] - WP.aboutAt[0], h[1] - WP.aboutAt[1]) > 25;
    if (dGoal > 18 && (WP.abouts || 0) < 2 && far) {
      const q = aim(14);
      if (Math.abs(wrapA(Math.atan2(q[1] - h[1], q[0] - h[0]) - hd)) > 2.3) { WP.abouts = (WP.abouts || 0) + 1; WP.about = true; WP.mine = true; io.order('halt'); return null; }
    }
    // blocked with no free turn (the head steps round what it can: interlude.js, freeTurn): another way from where the
    // head stands; if every turn ahead is blocked, a demi-tour; at last, the column stops and gives itself back
    if (c.v < 0.05 && io.code) {
      if (dGoal < 25) { io.arrive(); return 0; }                 // as near as the way lets it come (a hedge, a wall round the place)
      WP.stuck = (WP.stuck || 0) + 1 / 60;
      if (WP.stuck > 1.5 && (WP.tries || 0) < 4) {
        WP.tries = (WP.tries || 0) + 1; WP.stuck = 0;
        if (io.noWay && WP.tries >= 2 && (WP.abouts || 0) < 3) { WP.abouts = (WP.abouts || 0) + 1; WP.about = 'reroute'; WP.mine = true; io.order('halt'); return null; }
        WP.R = io.route(h); WP.i = 0;
      } else if (WP.stuck > 4) { WP.walk = false; WP.mine = true; io.order('halt'); io.stuckSay(); return null; }
    } else WP.stuck = 0;
    const [x, y] = aim(6);
    return Math.max(-1, Math.min(1, wrapA(Math.atan2(y - h[1], x - h[0]) - hd) * 2.2));
  }

  // ---- the ground under the mouse, and a click on it (owner, 15 December 2026; docs/CONTROLS_AUDIT.md D1) ----
  // The point [x, y] (game metres) of the 3D view's ground under the screen point (cx, cy), or null: the camera's ray
  // through that point, walked in steps of a metre (finer near the camera) until it goes under the relief
  // (V3D_KIT.hgt), then bisected.
  function groundAt(cx, cy) {
    const cv = document.getElementById('c3d'), V = window.V3D_VIEW, K = window.V3D_KIT; if (!cv || !V || !V.cam3 || !K) return null;
    const r = cv.getBoundingClientRect(), nx = (cx - r.left) / r.width * 2 - 1, ny = 1 - (cy - r.top) / r.height * 2;
    const a = new K.T3.Vector3(nx, ny, -1).unproject(V.cam3), b = new K.T3.Vector3(nx, ny, 1).unproject(V.cam3), d = b.sub(a).normalize();
    const under = t => a.y + d.y * t < K.hgt(a.x + d.x * t, a.z + d.z * t);
    if (under(0)) return null;
    let t0 = 0, t1 = -1;
    for (let t = 0.5; t < 1500; t += Math.max(0.5, t * 0.01)) { if (under(t)) { t1 = t; break; } t0 = t; }
    if (t1 < 0) return null;
    for (let k = 0; k < 18; k++) { const m = (t0 + t1) / 2; if (under(m)) t1 = m; else t0 = m; }
    return [a.x + d.x * t1, a.z + d.z * t1];
  }
  // Watches the 3D view for a plain click on the ground (left: on(x, y); right, without a drag: off()). A drag (the
  // camera's pan, or the right button's tilt) or a long press is not a click. ok() says whether the view is the walk's
  // and free (no card, map or dialog open); thing(cx, cy) says whether a thing or a mark is there (those keep their own
  // click).
  function groundClicks(ok, thing, on, off) {
    let dn = null;
    addEventListener('pointerdown', e => { dn = (e.button === 0 || e.button === 2) && e.target && e.target.tagName === 'CANVAS' && ok() ? { b: e.button, x: e.clientX, y: e.clientY, t: performance.now() } : null; }, true);
    addEventListener('pointerup', e => {
      const q = dn; dn = null;
      if (!q || e.button !== q.b || Math.hypot(e.clientX - q.x, e.clientY - q.y) > 6 || performance.now() - q.t > 500 || !ok()) return;
      if (q.b === 2) { off(); return; }
      if (thing(e.clientX, e.clientY)) return;
      const p = groundAt(e.clientX, e.clientY); if (p) on(p[0], p[1]);
    }, true);
  }
  window.PATHF = { find, repair, clearLine, open, follow, groundAt, groundClicks, CELL };
})();

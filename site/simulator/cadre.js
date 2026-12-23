// 9e Simulator · web3d prototype: the company's cadre (owner 2026-11-26, docs/PORT_AUDIT.md §24, overrides the web)
// Captain Le Jay on the right of the front rank and the right guide sergeant (with the fanion) behind him on the
// right of the rear rank, in every level; from tutorial 5 on (and in the campaign) sergent-major Louis acting as the
// lieutenant, the file-closer behind the centre, and the left guide (a sergeant) behind the left file (EdP 02, owner
// 2026-12-01: the cadre follows the École du peloton in full). Where the level has the web's own captain (the last lesson) that captain
// is the web's, and the cadre has none. They are kept apart from co.members, so the web's drill, order, energy and
// fighting rules are unchanged: they walk to their places, do not fire, tire or fall. Places from the École du
// peloton sheets the owner gave (100e de ligne): a port of DrillSim.build_cadre .. update_cadre.
(() => {
  'use strict';
  const GUIDE_WALK = 1.4, GUIDE_RUN = 1.75,   // m/s: his own walk, and at most when he must keep up with the company
        LIEUTENANT_FROM = 2, LIEUTENANT_BACK = 1.3, GUIDE_JUMP = 6;
  const C = { list: [], fire: false, front: false, mark: null, h: 0, ahead: null, cpMark: null };
  const V = (x, y) => ({ x, y });
  const dot = (a, b) => a.x * b.x + a.y * b.y;
  const fileMen = f => co.members.filter(m => m.file === f);
  const centre = men => { let x = 0, y = 0; for (const m of men) { x += m.x; y += m.y; } const n = Math.max(1, men.length); return V(x / n, y / n); };
  const nFiles = () => co.members.reduce((n, m) => Math.max(n, m.file + 1), 1);
  const levelN = () => typeof curLevel === 'string' ? 100 : (LEVELS[curLevel] ? LEVELS[curLevel].n : 0);

  function build() {
    C.fire = false; C.front = false; C.mark = null; C.ahead = null; C.cpMark = null;
    C.h = co.members.length ? co.members[0].h : 0;
    C.list = [];
    if (!level) return;
    for (const role of ['cp', 'gd', 't', 'gi']) {
      if ((role === 't' || role === 'gi') && levelN() < LIEUTENANT_FROM) continue;
      if (role === 'cp' && level.captain) continue;
      const c = { role, x: 0, y: 0, h: undefined };
      const p = place(c); if (p) { c.x = p.x; c.y = p.y; }
      C.list.push(c);
    }
  }
  const facing = () => co.state === 'auto' || !co.members.length ? C.h : co.members[0].h;
  const R = c => c.duty || c.role;                // the place he takes: his own, or (in a section apart) the one he plays there
  function place(c) {
    if (!co.members.length) return null;
    if (co.open) return skirmishPlace(c);
    return R(c) === 'cp' ? captainPlace() : R(c) === 'gd' ? guidePlace() : lieutenantPlace(c);   // 't' and 'gi' are file-closers
  }
  // Skirmish order (owner 2026-11-26; not in the sheets): two paces behind the chain's rearmost rank; the guide behind
  // the right file, the lieutenant behind the centre, the captain two paces behind the lieutenant.
  function skirmishPlace(c) {
    const h = facing(), fwd = V(Math.cos(h), Math.sin(h)), right = V(-Math.sin(h), Math.cos(h));
    let back = Infinity; for (const m of co.members) back = Math.min(back, dot(m, fwd));
    const f0 = fileMen(0), fl = fileMen(nFiles() - 1), lat = R(c) === 'gd' && f0.length ? dot(centre(f0), right) : R(c) === 'gi' && fl.length ? dot(centre(fl), right) : dot(centre(co.members), right);
    const k = R(c) === 'cp' ? 2 : 1, b = back - k * LIEUTENANT_BACK;   // the left guide behind the left file
    return V(fwd.x * b + right.x * lat, fwd.y * b + right.y * lat);
  }
  // The company's right as the men stand, and whether they stand in a column (by the flank, Par file, Contremarche).
  function rightSide() {
    const f0 = fileMen(0), h = co.state === 'auto' || !f0.length ? facing() : f0[0].h;
    const fwd = V(Math.cos(h), Math.sin(h)); let side = V(-Math.sin(h), Math.cos(h));
    const f1 = fileMen(1);
    if (f0.length && f1.length) { const a = centre(f0), b = centre(f1), d = V(a.x - b.x, a.y - b.y), l = Math.hypot(d.x, d.y); if (l > 1e-6) side = V(d.x / l, d.y / l); }
    return { side, fwd, column: Math.abs(dot(side, fwd)) > 0.7 };
  }
  function guidePlace() {
    if (C.mark) return C.mark;
    const { side, fwd, column } = rightSide(), f0 = fileMen(0); if (!f0.length) return null;
    const front = f0.reduce((a, m) => m.rank < a.rank ? m : a, f0[0]);
    if (column || C.front) return V(front.x + side.x * FRONT, front.y + side.y * FRONT);
    const rear = f0.reduce((a, m) => dot(m, fwd) < dot(a, fwd) ? m : a, f0[0]);
    let p = V(rear.x, rear.y);
    if (f0.length === 1) p = V(p.x - fwd.x * RANK_GAP, p.y - fwd.y * RANK_GAP);
    p = V(p.x + side.x * FRONT, p.y + side.y * FRONT);
    if (C.fire) p = V(p.x - fwd.x * LIEUTENANT_BACK, p.y - fwd.y * LIEUTENANT_BACK);
    return p;
  }
  function captainPlace() {
    if (C.cpMark) return C.cpMark.p;
    const { side, fwd, column } = rightSide(), ranks = co.members.reduce((n, m) => Math.max(n, m.rank + 1), 1);
    if (C.fire) { const back = (ranks - 1) * RANK_GAP * 0.5 + 2 * LIEUTENANT_BACK, h = facing(), c = centre(co.members); return V(c.x - Math.cos(h) * back, c.y - Math.sin(h) * back); }
    if (C.ahead) { const f = C.ahead, r = V(-f.y, f.x); let u = -Infinity; for (const m of co.members) u = Math.max(u, dot(m, f)); const l = dot(centre(co.members), r), a = u + LIEUTENANT_BACK; return V(f.x * a + r.x * l, f.y * a + r.y * l); }
    if (column) {
      const rightLeads = dot(side, fwd) > 0, lead = fileMen(rightLeads ? 0 : nFiles() - 1); if (!lead.length) return null;
      const head = lead.reduce((a, m) => m.rank < a.rank ? m : a, lead[0]), hf = V(Math.cos(head.h), Math.sin(head.h));
      let o = rightLeads ? V(hf.y, -hf.x) : V(-hf.y, hf.x);
      const back = lead.find(m => m.rank > head.rank);
      if (back) { const d = V(head.x - back.x, head.y - back.y), l = Math.hypot(d.x, d.y); if (l > 1e-6) o = V(d.x / l, d.y / l); }
      let p = V(head.x + o.x * FRONT, head.y + o.y * FRONT);
      if (!rightLeads) p = V(p.x + hf.x * FRONT, p.y + hf.y * FRONT);
      return p;
    }
    const f0 = fileMen(0); if (!f0.length) return null;
    const front = f0.reduce((a, m) => dot(m, fwd) > dot(a, fwd) ? m : a, f0[0]);
    return V(front.x + side.x * FRONT, front.y + side.y * FRONT);
  }
  function lieutenantPlace(c) {
    const { column } = rightSide(), ranks = co.members.reduce((n, m) => Math.max(n, m.rank + 1), 1), back = (ranks - 1) * RANK_GAP * 0.5 + LIEUTENANT_BACK;
    if (column && R(c) === 'gi') {                       // by the left flank the left guide leads the front rank (EdP 41)
      const { side, fwd } = rightSide(), leftLeads = dot(side, fwd) < 0, lead = fileMen(leftLeads ? nFiles() - 1 : 0);
      if (leftLeads && lead.length) { const head = lead.reduce((a, m) => m.rank < a.rank ? m : a, lead[0]); return V(head.x + Math.cos(head.h) * FRONT, head.y + Math.sin(head.h) * FRONT); }
    }
    if (column) {
      let mid = fileMen(R(c) === 'gi' ? nFiles() - 1 : Math.floor(nFiles() / 2)); if (!mid.length) mid = co.members;
      const cm = centre(mid), perp = V(-Math.sin(mid[0].h), Math.cos(mid[0].h));
      let sg = Math.sign((c.x - cm.x) * perp.x + (c.y - cm.y) * perp.y); if (!sg) sg = 1;
      return V(cm.x + perp.x * sg * back, cm.y + perp.y * sg * back);
    }
    const h = facing(), fl = R(c) === 'gi' ? fileMen(nFiles() - 1) : [], cc = centre(fl.length ? fl : co.members);   // the left guide behind the left file (EdP 02)
    return V(cc.x - Math.cos(h) * back, cc.y - Math.sin(h) * back);
  }
  // Owner 2026-12-02 (EdP 02): when the company splits into its two sections (SQ, the Première escouade), each takes
  // its own cadre. The 1st section (ours, the right half) keeps the captain and the right guide with the fanion; the
  // 2nd (the left half) is led by the lieutenant (Louis), standing as its chief on the right of its front rank, with
  // the left guide as its guide behind him. Each section's cadre keeps its own state (C for ours, C2 for the 2nd).
  const KEYS = ['fire', 'front', 'mark', 'ahead', 'cpMark', 'h'], C2 = { fire: false, front: false, mark: null, ahead: null, cpMark: null, h: 0 };
  function withFlags(F, f) { const sv = {}; for (const k of KEYS) { sv[k] = C[k]; C[k] = F[k]; } try { return f(); } finally { for (const k of KEYS) { F[k] = C[k]; C[k] = sv[k]; } } }
  const section2 = () => typeof SQ !== 'undefined' && SQ && SQ.mode !== 'regroup' && SQ.G && SQ.G.members && SQ.G.members.length >= 2 ? SQ.G : null;   // regrouping, they go back to their places at once, before the files close in
  function update(dt) {
    if (!co || !co.members || SWAPPED) return;                // the 2nd section's own updateCo (withCo) is not ours
    if (level && level.interlude) dt *= DRILL.time();         // a walk at ×3: his frame is three of the walk's (drill.js)
    const G = section2(), ours = co.members;
    for (const c of C.list) {
      if (G && (c.role === 't' || c.role === 'gi')) { c.duty = c.role === 't' ? 'cp' : 'gd'; withCo(G, () => withFlags(C2, () => { prep(); step(c, dt, ours); })); c.duty = null; }
      else { prep(); step(c, dt, G && G.members); }
    }
  }
  function prep() {
    if (co.arm === 'apprete' || co.arm === 'joue') C.fire = true; else if (co.arm !== 'charge') C.fire = false;
    if (C.mark && co.state !== 'auto') C.mark = null;
    if (C.cpMark && co.state !== 'auto') C.cpMark = null;
    if (co.state === 'parat') { C.front = false; C.ahead = null; }
    if (co.state !== 'auto' && co.members.length) C.h = co.members[0].h;
  }
  function step(c, dt, others) {                    // others: the other section's men, whom he must not walk into either
    const avoid = others ? co.members.concat(others) : co.members;
    {
      if (co.state === 'gir' && c.hold) { DRILL.walkCadre(c, c.hold, c.h, co.members, facing(), GUIDE_WALK, dt, avoid); return; }   // while the men turn where they stand, he waits
      let p = place(c); if (!p) return;
      // In skirmish order the chain's rear changes with every bound: he stands until his place is well away, walks to it, and
      // stands again; following each small change he slid (owner, 23 December 2026)
      if (co.open) {
        const k = c.sk || (c.sk = { p, go: true }), far = Math.hypot(p.x - k.p.x, p.y - k.p.y);
        if (k.go || far > 1.3) { k.p = p; k.go = Math.hypot(p.x - c.x, p.y - c.y) > 0.3 || co.state === 'auto' && far > 0.01; }
        p = k.p;
      } else c.sk = null;
      c.hold = p;
      let hT = facing();
      if (R(c) === 'cp' && C.cpMark) hT = C.cpMark.h;
      else if (R(c) === 'cp' && C.ahead) hT += Math.PI;                          // ahead of the new front he faces the platoon (EdP 45a)
      if ((R(c) === 'gd' || (R(c) === 'cp' && !C.cpMark && !C.ahead)) && co.arm === 'charge' && !C.fire) hT -= Math.PI / 2;   // the captain and the guide face along the company while it loads (EdP 21)
      // owner 2026-12-01: he walks facing the way and round the company, never through it (drill.js)
      DRILL.walkCadre(c, p, hT, co.members, facing(), co.state === 'marxa' || co.state === 'conv' ? Math.min(GUIDE_RUN, Math.max(GUIDE_WALK, curSpeed() * 1.25)) : GUIDE_WALK, dt, avoid);
      DRILL.giveWay(c, avoid, dt);
    }
  }

  // ---- hooks into the web functions (the simulation itself is untouched) ----
  const _reset = reset;
  reset = function () { const r = _reset.apply(this, arguments); build(); return r; };
  const _updateCo = updateCo;
  updateCo = function (dt) { const r = _updateCo.apply(this, arguments); update(dt); return r; };
  // Sur la droite par file en bataille: the guide marks the right of the new front, the captain beside him (EdP 44a)
  const _sld = surLaDroite;
  surLaDroite = function (dir) {
    const was = co.state; let pre = null;
    if (co.members.length) {
      const h = co.members[0].h, fx = Math.cos(h), fy = Math.sin(h), hs = h + dir * Math.PI / 2, sx = Math.cos(hs), sy = Math.sin(hs);
      const U = m => m.x * fx + m.y * fy, Vv = m => m.x * sx + m.y * sy, W = (u, v) => V(u * fx + v * sx, u * fy + v * sy);
      const vs = co.members.map(Vv), vmid = (Math.max(...vs) + Math.min(...vs)) / 2, mov = co.members.filter(m => Vv(m) < vmid).sort((p, q) => U(q) - U(p));
      if (mov.length) { const ut0 = U(mov[0]) + 3 * STEP, g0 = W(ut0 - FRONT, Vv(mov[0]) + 4 * STEP), c0 = W(ut0 - 2 * FRONT, Vv(mov[0]) + 4 * STEP); pre = { lead: mov[0], g0, c0 }; }
    }
    const r = _sld.apply(this, arguments);
    if (pre && !SWAPPED && was !== 'auto' && co.state === 'auto' && pre.lead.file === 0) { C.mark = pre.g0; C.cpMark = { p: pre.c0, h: Math.atan2(pre.g0.y - pre.c0.y, pre.g0.x - pre.c0.x) }; }
    return r;
  };
  // Par peloton en ligne: the guide keeps the right of the front rank, the captain leads the new front (EdP 45a)
  const _ppl = parPelotonEnLigne;
  parPelotonEnLigne = function () {
    const r = _ppl.apply(this, arguments);
    if (!SWAPPED && co.conv && co.conv.kind === 'ligne') {
      const it = co.conv.items.find(i => i.locked), g = co.conv.g, l = Math.hypot(g.fx, g.fy) || 1;
      C.front = !!it && it.m.file === 0; C.ahead = V(g.fx / l, g.fy / l);
    }
    return r;
  };

  const WEB_CP = new WeakMap();
  // For the view: each cadre member with his uniform, musket carriage and props.
  window.V3D_CADRE = {
    list() {
      const out = [];   // a cadre not yet moved has no heading of his own: he faces the company's way (drawn with none, he was not drawn at all)
      for (const c of C.list) out.push({ ref: c, x: c.x, y: c.y, h: Number.isFinite(c.h) ? c.h : C.h, uni: c.role === 'cp' ? 'of' : 'sg', role: c.role,
        pose: c.role === 'cp' ? null : 'sergeant', sabre: c.role === 'cp', fanion: c.role === 'gd' });   // the left guide (gi) is a sergeant like the right guide
      if (level && level.captain && co.members.length) {          // the last lesson: the web's captain, drawn with the same figure
        const k = level.captain, cc = centre(co.members), toCo = Math.atan2(cc.y - k.y, cc.x - k.x);
        // owner 2026-12-01: walking, he faces the way he walks; standing, the company (the web moves him; the view turns him)
        let w = WEB_CP.get(k); if (!w) { w = { x: k.x, y: k.y, h: toCo, t: performance.now() }; WEB_CP.set(k, w); }
        const now = performance.now(), dt = Math.min(0.1, (now - w.t) / 1000) || 0.016, dx = k.x - w.x, dy = k.y - w.y, v = Math.hypot(dx, dy) / dt;
        const want = v > 0.3 ? Math.atan2(dy, dx) : toCo, e = wrapA(want - w.h); w.h += Math.sign(e) * Math.min(Math.abs(e), 6 * dt); w.x = k.x; w.y = k.y; w.t = now;
        out.push({ ref: k, x: k.x, y: k.y, h: w.h, uni: 'of', role: 'cp', sabre: true, webCaptain: true, near: k.near });
      }
      return out;
    },
    state: C
  };
})();

// 9e Simulator · web3d prototype: «X files de droite (gauche) en arrière» and «… en ligne» (École du peloton, Lesson 6,
// Article 1, sheets EdP 61a and 61b), for the player's company. Taught in campaign 1 level 9 (Thuin), where the path
// through the wood narrows; a level offers it with `level.fea: true` (a small panel of three orders).
//
// En arrière (EdP 61a): marching in line, the X files of the side named mark time while the rest march on. Once the
// rear rank has passed them, the withdrawn men fall in, nearest file first, in column behind the flank: the front-rank
// men behind the last file still in line, the rear-rank men behind the one before it, a pace apart, inclining the
// outer shoulder (here: facing the way they walk). More files can be sent back the same way, from the same side,
// down to two files in front.
// En ligne (EdP 61b): the withdrawn files come back quickly to their places in the line (at the pas de charge, the
// rear-rank men a moment after the front-rank men, so nobody crosses), and the line marches on.
// The view and the web game's rules are unchanged: this only moves the withdrawn men, after updateCo.
(() => {
  'use strict';
  const GAP = 0.65;                                   // the distance between two men in the column (one pace)
  const TURN = 7;                                     // rad/s: a man turns to face the way he walks
  const CLEAR = 0.3, WAIT = 1.5;                      // m: no nearer to another man while walking; s: the longest he waits for the way
  const vAcc = () => STEP * PACES.accelerat.cad / 60, vCh = () => STEP * PACES.carrega.cad / 60;
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const F = () => co && co.fea;

  // the files still in line, and the two at the end on the side named (the last and the one before it)
  function frame(fe) {
    const inLine = co.members.filter(m => !m.fea);
    const files = [...new Set(inLine.map(m => m.file))].sort((a, b) => a - b);
    if (files.length < 2) return null;
    const f0 = fe.side < 0 ? files[files.length - 1] : files[0], f1 = fe.side < 0 ? files[files.length - 2] : files[1];
    const man = (f, r) => inLine.find(m => m.file === f && m.rank === r) || inLine.find(m => m.file === f);
    const A = man(f0, 1), B = man(f1, 1), A0 = man(f0, 0), h = (A0 || A).h;
    return { A, B, A0, f0, files, h, fx: Math.cos(h), fy: Math.sin(h), rx: -Math.sin(h), ry: Math.cos(h) };
  }
  // where a withdrawn man stands: in column behind the last file (front rank) or the one before it (rear rank)
  function slot(Fr, m) {
    const o = m.fea, P = o.rank0 ? Fr.A : Fr.B, k = o.k + 1;
    if (o.ph === 'ret') {                              // en ligne: his own place, counted from the last file in line
      const l = (o.file - Fr.f0) * FRONT, rf = o.rank0 ? RANK_GAP : 0, base = Fr.A.rank === 1 ? Fr.A : { x: Fr.A.x - Fr.fx * RANK_GAP, y: Fr.A.y - Fr.fy * RANK_GAP };
      return { x: base.x - Fr.rx * l + Fr.fx * rf, y: base.y - Fr.ry * l + Fr.fy * rf };
    }
    return { x: P.x - Fr.fx * GAP * k, y: P.y - Fr.fy * GAP * k };
  }

  function back(n, side) {                            // «n files de droite (side +1) / gauche (−1) en arrière – Marche»
    if (!co || co.open || co.sq) return 'No es pot fer en tiradors ni en ralliement.';
    const fe = co.fea || { side, list: [] };
    if (fe.side !== side) return 'Ja hi ha fileres enrere per l\'altre costat.';
    const inLine = co.members.filter(m => !m.fea), files = [...new Set(inLine.map(m => m.file))].sort((a, b) => a - b);
    if (files.length - n < 2) return 'Han de quedar almenys dues fileres en línia.';
    const pick = side < 0 ? files.slice(-n) : files.slice(0, n).reverse();       // nearest file to the line first (the first place in the column)
    const k0 = fe.list.filter(m => m.fea.rank0).length;
    pick.forEach((f, i) => {
      for (const m of inLine.filter(q => q.file === f)) {
        m.gd = null;
        m.fea = { ph: 'mark', rank0: m.rank === 0, k: k0 + i, file: f, wait: 0 };
        fe.list.push(m);
      }
    });
    co.fea = fe;
    say(n + (n === 1 ? ' file de ' : ' files de ') + (side < 0 ? 'gauche' : 'droite') + ' en arrière – Marche!');
    return true;
  }
  function line() {                                   // «Files de droite (gauche) en ligne – Marche»: all of them
    const fe = F(); if (!fe || !fe.list.length) return 'No hi ha cap filera enrere.';
    for (const m of fe.list) { m.fea.ph = 'ret'; m.fea.wait = m.fea.rank0 ? 0 : 0.9; }
    say('Files de ' + (fe.side < 0 ? 'gauche' : 'droite') + ' en ligne – Marche!');
    return true;
  }

  // Move the withdrawn men; the rest of the company has already moved (updateCo).
  function step(dt, saved) {
    const fe = F(); if (!fe) return;
    fe.list = fe.list.filter(m => co.members.includes(m));
    if (!fe.list.length) { co.fea = null; return; }
    const Fr = frame(fe); if (!Fr) { for (const m of fe.list) delete m.fea; co.fea = null; return; }
    const marching = co.state === 'marxa', vLine = marching ? curSpeed() : 0;
    for (const m of fe.list) {
      const o = m.fea, s = saved.get(m);
      if (s) { m.x = s.x; m.y = s.y; m.h = s.h; }       // undo the plain march of updateCo: these men follow their own rule
      m.gd = null;
      if (o.ph === 'mark') {                           // marking time until the slot (behind the passing line) reaches him
        const T = slot(Fr, m), ahead = (T.x - m.x) * Fr.fx + (T.y - m.y) * Fr.fy;
        if (ahead >= -0.02 || !marching) { o.ph = 'go'; if (o.rank0) o.wait = 0.8; }   // the rear-rank man steps off first, so the two of a file do not cross
        else { m.h += Math.max(-TURN * dt, Math.min(TURN * dt, wrap(Fr.h - m.h))); continue; }
      }
      if (o.wait > 0) { o.wait -= dt; m.x += Fr.fx * vLine * dt; m.y += Fr.fy * vLine * dt; continue; }   // waits in the column, keeping step
      const T = slot(Fr, m), dx = T.x - m.x, dy = T.y - m.y, d = Math.hypot(dx, dy);
      const v = o.ph === 'ret' ? vCh() : vAcc();
      if (d < 0.03 + vLine * dt) {                     // in his place: he keeps it and faces the front
        m.x = T.x; m.y = T.y; m.h += Math.max(-TURN * dt, Math.min(TURN * dt, wrap(Fr.h - m.h)));
        if (o.ph === 'go') o.ph = 'col';
        else if (o.ph === 'ret' && Math.abs(wrap(Fr.h - m.h)) < 0.05) { m.h = Fr.h; delete m.fea; m.fea = undefined; }
        continue;
      }
      const want = Math.atan2(dy, dx), diff = wrap(want - m.h);
      m.h += Math.max(-TURN * dt, Math.min(TURN * dt, diff));
      const k = Math.max(0, Math.cos(wrap(want - m.h))), sp = Math.min(d, v * dt * k);
      const nx = m.x + Math.cos(want) * sp, ny = m.y + Math.sin(want) * sp;
      // he waits (at most WAIT s) while his next step would take him into another man
      const into = co.members.some(q => q !== m && Math.hypot(nx - q.x, ny - q.y) < CLEAR && Math.hypot(nx - q.x, ny - q.y) < Math.hypot(m.x - q.x, m.y - q.y));
      if (into && (o.blk = (o.blk || 0) + dt) < WAIT) continue;
      if (!into) o.blk = 0;
      m.x = nx; m.y = ny;
    }
    fe.list = fe.list.filter(m => m.fea);
    if (!fe.list.length) co.fea = null;
  }

  const _up = updateCo;
  updateCo = function (dt) {
    const fe = co && co.fea;
    if (!fe) return _up.apply(this, arguments);
    const saved = new Map(fe.list.map(m => [m, { x: m.x, y: m.y, h: m.h }]));
    const r = _up.apply(this, arguments);
    if (co && co.fea) step(dt, saved);
    return r;
  };
  const _fn = formationName;                         // the withdrawn men do not count for the shape of the line
  formationName = function () {
    if (!co || !co.fea) return _fn.apply(this, arguments);
    const all = co.members; co.members = all.filter(m => !m.fea);
    try { return _fn.apply(this, arguments); } finally { co.members = all; }
  };
  const _reset = reset;
  reset = function () { const r = _reset.apply(this, arguments); if (co) co.fea = null; return r; };

  // ---- the panel (only in a level with level.fea) ----
  const css = document.createElement('style');
  css.textContent = `
    #feaP{position:fixed;left:max(14px,1.5vw);top:50%;transform:translateY(-50%);z-index:30;display:none;flex-direction:column;gap:6px;
      background:var(--sheet,#fbfaf6);border:1px solid var(--line,#999);border-radius:6px;padding:.55rem;box-shadow:0 4px 14px rgba(10,15,40,.18);max-width:15rem;}
    body.feaOn #feaP{display:flex;}
    #feaP small{font-size:.72rem;letter-spacing:.08em;text-transform:uppercase;color:var(--muted,#666);}
    #feaP button{font:inherit;font-size:.86rem;text-align:left;padding:.45rem .7rem;border-radius:5px;border:1px solid var(--line,#999);background:var(--sheet,#fbfaf6);color:var(--ink,#222);cursor:pointer;}
    #feaP button:hover:not(:disabled){background:var(--quote-bg,#eef);}
    #feaP button:disabled{opacity:.45;cursor:default;}
    #feaP .hl{outline:3px solid var(--or,#d4a72c);outline-offset:1px;}`;
  document.head.appendChild(css);
  const P = document.createElement('div'); P.id = 'feaP';
  P.innerHTML = '<small>École du peloton · 6a lliçó</small>' +
    '<button type="button" data-o="b2">2 files de gauche en arrière – Marche</button>' +
    '<button type="button" data-o="b4">4 files de gauche en arrière – Marche</button>' +
    '<button type="button" data-o="l">Files de gauche en ligne – Marche</button>';
  document.body.appendChild(P);
  const msg = r => { if (r !== true && typeof showMsg === 'function') showMsg(r, 2500); };
  P.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || screen !== 'game' || paused) return;
    const o = b.dataset.o; msg(o === 'l' ? line() : back(o === 'b2' ? 2 : 4, -1));
  });
  function sync() {
    const on = !!(level && level.fea && screen === 'game');
    document.body.classList.toggle('feaOn', on);
    if (!on) return;
    const fe = co && co.fea, inLine = co ? co.members.filter(m => !m.fea) : [], nf = new Set(inLine.map(m => m.file)).size;
    P.querySelector('[data-o="b2"]').disabled = nf - 2 < 2;
    P.querySelector('[data-o="b4"]').disabled = nf - 4 < 2;
    P.querySelector('[data-o="l"]').disabled = !fe || !fe.list.some(m => m.fea && m.fea.ph !== 'ret');
    const hl = level.feaHl ? level.feaHl() : null;
    for (const b of P.querySelectorAll('button')) b.classList.toggle('hl', b.dataset.o === hl);
  }
  setInterval(sync, 200);

  window.FEA = { back, line, withdrawn: () => (co && co.fea ? co.fea.list.length : 0), returning: () => !!(co && co.fea && co.fea.list.some(m => m.fea.ph === 'ret')) };
})();

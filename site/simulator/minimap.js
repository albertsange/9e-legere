// minimap.js: the minimap of the low-poly game (owner, 2 December 2026).
//
// It replaces the web's minimap (the whole paper map squeezed into the round box, always north up), which the owner
// found hard to read: the enemy hardly showed, it did not turn with the camera and it could not be moved.
// - It is centred on the point the camera looks at and turns with the camera, so what is up on the screen is up on
//   the minimap; the compass ring's N and its red mark point to the map's north.
// - The ground is the 3D view's own painted ground, with the woods, hedges and houses (web3d.js, V3D_MINI).
// - Every man is a dot: ours dark blue edged white, the allies light blue, the enemy red edged dark; the guns are
//   drawn as a barrel and a wheel. A unit beyond the rim is shown as an arrow on the rim in its colour. In fog only
//   the enemies the 3D view draws (within level.fogR of the company) are shown.
// - The view's footprint on the ground is drawn as a light trapezoid; the level's zone, if any, as a dashed gold box.
// - Drag on the minimap to move the camera, click to go to a point, the wheel zooms the minimap, double click centres
//   the camera on the company again.
(() => {
  const st = document.createElement('style');
  st.textContent = '#mapctl #mini{position:absolute!important;left:0!important;top:0!important;transform:none!important;width:100%!important;height:100%!important;cursor:grab;touch-action:none}' +
    '#mapctl #mini.dragging{cursor:grabbing}';
  document.head.appendChild(st);

  let R = 100, dpr = 1, spanUser = 60, spanWorld = 110, drag = null;
  const viewCentre = () => ({ x: (cam.x + canvas.width / 2) / M, y: (cam.y + canvas.height / 2) / M });
  let span = 70;
  let edgeB = null, edgeC = '#9fb46e';
  function edgeCol(B) {                                                       // the mean colour of the painted ground's rim
    if (!B || !B.cv || B === edgeB) return edgeC;
    edgeB = B;
    try {
      const g = B.cv.getContext('2d'), W = B.cv.width, H = B.cv.height, n = 24; let r = 0, gg = 0, b = 0, m = 0;
      for (let i = 0; i < n; i++) for (const [x, y] of [[i * W / n, 2], [i * W / n, H - 3], [2, i * H / n], [W - 3, i * H / n]]) { const d = g.getImageData(Math.floor(x), Math.floor(y), 1, 1).data; r += d[0]; gg += d[1]; b += d[2]; m++; }
      edgeC = 'rgb(' + Math.round(r / m) + ',' + Math.round(gg / m) + ',' + Math.round(b / m) + ')';
    } catch (e) { edgeC = '#9fb46e'; }
    return edgeC;
  }
  // minimap pixel (relative to the box) -> map metres, with the transform of the last frame
  const toMap = (px, py) => {
    const c = viewCentre(), k = R / span, dx = (px - R) / k, dy = (py - R) / k, co = Math.cos(rot), si = Math.sin(rot);
    return { x: c.x + dx * co + dy * si, y: c.y - dx * si + dy * co };
  };
  const goTo = (wx, wy) => { follow = false; INPUT.dragged = true; cam.x = wx * M - canvas.width / 2; cam.y = wy * M - canvas.height / 2; clampCam(); };

  function hook() {
    if (!mini || mini._mm3) return;
    mini._mm3 = true;
    mini.addEventListener('pointerdown', e => {
      e.stopImmediatePropagation();
      const r = mini.getBoundingClientRect();
      drag = { x: e.clientX, y: e.clientY, c: viewCentre(), moved: false, r };
      mini.setPointerCapture(e.pointerId);
    }, true);
    mini.addEventListener('pointermove', e => {
      if (!drag) return;
      e.stopImmediatePropagation();
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 4) return;
      drag.moved = true; mini.classList.add('dragging');
      const k = R / span, co = Math.cos(rot), si = Math.sin(rot), mx = dx / k, my = dy / k;
      goTo(drag.c.x - (mx * co + my * si), drag.c.y - (-mx * si + my * co));
    }, true);
    const up = e => {
      if (!drag) return;
      e.stopImmediatePropagation();
      if (!drag.moved) { const p = toMap(e.clientX - drag.r.left, e.clientY - drag.r.top); goTo(p.x, p.y); }
      drag = null; mini.classList.remove('dragging');
    };
    mini.addEventListener('pointerup', up, true);
    mini.addEventListener('pointercancel', up, true);
    mini.addEventListener('dblclick', e => { e.preventDefault(); centreCam(); });
    mini.addEventListener('wheel', e => {
      e.preventDefault(); e.stopPropagation();
      const dy = e.deltaY * (e.deltaMode === 1 ? 33 : 1);
      spanUser = Math.max(25, Math.min(Math.min(240, Math.max(MAP_W, MAP_H) * 0.75), spanUser * Math.exp(dy * 0.0012)));
      if (level && level.world) spanWorld = Math.max(40, Math.min(420, spanWorld * Math.exp(dy * 0.0012)));
    }, { passive: false });
  }

  miniGo = function () {};                                // the web's click handler: replaced by the drag above
  buildMini = function () {
    if (!mini) return;
    const box = mini.parentElement;
    R = (box.clientWidth || 200) / 2; dpr = Math.min(2, window.devicePixelRatio || 1);
    mini.width = mini.height = Math.round(2 * R * dpr);
    miniBase = true;
    hook();
  };

  const C_OURS = ['#1f3a78', '#ffffff'], C_ALLY = ['#4f7fd6', '#ffffff'], C_EN = ['#d8322a', '#3a1210'];
  function unitMen(men) { return men.filter(m => m.alive !== false && !m.gone); }
  function centreOf(L) { let x = 0, y = 0; for (const m of L) { x += m.x; y += m.y; } return { x: x / L.length, y: y / L.length }; }

  // The open world's minimap (owner, 3 December 2026: "el mapa es segueix veient molt petit"): the painted ground of the
  // country between the walks is plain, so the minimap draws the world's own features over it, as a map: the marshes,
  // the woods, the rivers, the roads and streets, the hedges and the houses, culled to the minimap's square.
  function worldLayer(c, v, span, k) {
    const D = window.WALK_OPEN && WALK_OPEN[level.walk || 'mon1']; if (!D) return;
    const x0 = v.x - span * 1.5, x1 = v.x + span * 1.5, y0 = v.y - span * 1.5, y1 = v.y + span * 1.5;
    const inBox = P => { for (const p of P) if (p[0] > x0 && p[0] < x1 && p[1] > y0 && p[1] < y1) return true; return false; };
    const line = (P) => { c.beginPath(); P.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); };
    c.lineJoin = c.lineCap = 'round';
    c.fillStyle = 'rgba(104,112,62,.78)';
    for (const P of D.marsh || []) if (inBox(P) || true) { line(P); c.closePath(); c.fill(); }
    c.fillStyle = 'rgba(58,92,42,.82)';
    for (const [x, y, rx, ry] of D.woods || []) if (x + rx > x0 && x - rx < x1 && y + ry > y0 && y - ry < y1) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); }
    for (const w of D.waters || []) {
      if (w.sea) continue; let P = w.pts;
      if (w.sine) { const S = w.sine; P = []; for (let y = Math.max(-60, y0); y <= Math.min(D.h + 60, y1); y += 4) P.push([S.x + S.amp * Math.sin(y / S.per + S.ph), y]); }
      if (!P || !P.length || !inBox(P)) continue;
      line(P); c.strokeStyle = '#4f8fa8'; c.lineWidth = Math.max((w.width || 4) + 1.5, 3 / k); c.stroke();
      c.strokeStyle = '#7cb6cb'; c.lineWidth = Math.max((w.width || 4) - 0.5, 1.6 / k); c.stroke();
    }
    c.strokeStyle = 'rgba(40,70,30,.9)'; c.lineWidth = Math.max(1.4, 1.4 / k);
    for (const P of D.hedges || []) if (inBox(P)) { line(P); c.stroke(); }
    const roads = (window.INTERLUDE && INTERLUDE.g && INTERLUDE.g.roads) || D.roads || [];
    for (const pass of [0, 1]) for (const r of roads) {
      if (!r.pts || !inBox(r.pts)) continue;
      const main = r.kind === 'main', wd = main ? 4.6 : 3;
      line(r.pts); c.strokeStyle = pass ? (main ? '#ecd8a4' : '#dcc794') : 'rgba(90,64,30,.65)'; c.lineWidth = Math.max(pass ? wd : wd + 1.6, (pass ? 2.2 : 3.4) / k); c.stroke();
    }
    for (const S of D.streets || []) if (inBox(S.pts)) { line(S.pts); c.strokeStyle = '#cbb48a'; c.lineWidth = Math.max(5, 2.4 / k); c.stroke(); }
    c.fillStyle = '#a4563c'; c.strokeStyle = 'rgba(60,30,20,.8)'; c.lineWidth = 0.4;
    for (const h of D.houses || []) {
      const [x, y, w, d, kind, rot] = h; if (x < x0 || x > x1 || y < y0 || y > y1) continue;
      c.save(); c.translate(x, y); c.rotate(rot || 0); c.fillStyle = kind === 'church' ? '#7d7f86' : '#a4563c'; c.fillRect(-w / 2, -d / 2, w, d); c.strokeRect(-w / 2, -d / 2, w, d); c.restore();
    }
  }

  // (19 December 2026: twenty times a second, not every frame: the open world's features are drawn again each time, and a
  // map that moves at a walk's pace looks the same; a drag on the minimap still redraws at once)
  let miniT = 0;
  drawMini = function () {
    if (!mini || !miniBase || !level || !co || !co.members.length) return;
    { const t = performance.now(); if (t - miniT < 50 && !drag) return; miniT = t; }
    const c = mini.getContext('2d'), W2 = 2 * R;
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W2, W2);
    const v = viewCentre();
    // the view's footprint on the ground (far corners cut back to keep it on the minimap)
    const MAXD = 320, foot = [[0, 0], [canvas.width, 0], [canvas.width, canvas.height], [0, canvas.height]].map(([qx, qy]) => {
      const w = toWorldPx(qx, qy); let x = w.x / M, y = w.y / M; const d = Math.hypot(x - v.x, y - v.y);
      if (d > MAXD) { x = v.x + (x - v.x) * MAXD / d; y = v.y + (y - v.y) * MAXD / d; }
      return [x, y];
    });
    // the reach is that of the view from above at this zoom, whatever the tilt: a low camera sees far along the ground,
    // and following its footprint shrank the field on the minimap (owner, 4 December 2026)
    const ext = Math.hypot(canvas.width, canvas.height) / 2 / M;
    // an open map (the walks, the world) keeps the close view the player chose (wheel on the minimap): the camera's height does not lift it (owner, 3 December 2026)
    span = level.open ? Math.min(level.world ? spanWorld : spanUser, level.world ? 420 : 160) : Math.max(spanUser, Math.min(ext * 1.08, 260));
    const k = R / span;
    c.save(); c.translate(R, R); c.rotate(rot); c.scale(k, k); c.translate(-v.x, -v.y);
    const B = window.V3D_MINI;
    c.fillStyle = edgeCol(B); c.fillRect(v.x - span * 1.5, v.y - span * 1.5, span * 3, span * 3);   // beyond the painted ground: its own mean colour, so no margin shows
    if (B && B.L === level) c.drawImage(B.cv, -(B.px ?? B.pad), -(B.py ?? B.pad), B.cv.width / B.ppm, B.cv.height / B.ppm);   // (a lesson at its place: px, py, lessons3d.js)
    if (level.world) worldLayer(c, v, span, k);                               // the open world: its roads, rivers, woods and towns, drawn as a map
    const nk = level.night ? 1 : level.nightK || 0;
    if (nk > 0.02) { c.fillStyle = 'rgba(8,16,44,' + (0.45 * nk).toFixed(3) + ')'; c.fillRect(v.x - span * 1.5, v.y - span * 1.5, span * 3, span * 3); }
    c.lineWidth = 1.2 / k; c.strokeStyle = 'rgba(70,55,30,.55)'; c.setLineDash([5 / k, 4 / k]);
    if (!level.open) c.strokeRect(0, 0, MAP_W, MAP_H);                         // an open map (the walks) has no drawn bounds: the country goes on
    const z = level.zone;
    if (z) { c.strokeStyle = '#c9a227'; c.lineWidth = 2 / k; c.strokeRect(z.x0, z.y0, z.x1 - z.x0, z.y1 - z.y0); c.fillStyle = 'rgba(201,162,39,.16)'; c.fillRect(z.x0, z.y0, z.x1 - z.x0, z.y1 - z.y0); }
    c.setLineDash([]);
    c.beginPath(); foot.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath();
    c.fillStyle = 'rgba(255,255,255,.16)'; c.fill(); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1.5 / k; c.stroke();

    // the units: one dot a man, edge first then fill, and a short mark the way the unit faces
    const rings = [];
    const dotR = Math.max(0.45, 1.5 / k), edgeW = 1.3 / k;
    const unit = (men, h, col) => {
      const L = unitMen(men); if (!L.length) return;
      const ce = centreOf(L), off = Math.hypot(ce.x - v.x, ce.y - v.y);
      if (off > span * 0.93) { rings.push([ce.x, ce.y, col[0], col[1]]); return; }
      c.fillStyle = col[1]; for (const m of L) { c.beginPath(); c.arc(m.x, m.y, dotR + edgeW, 0, 7); c.fill(); }
      c.fillStyle = col[0]; for (const m of L) { c.beginPath(); c.arc(m.x, m.y, dotR, 0, 7); c.fill(); }
      if (h != null) {
        let fr = -Infinity; for (const m of L) fr = Math.max(fr, (m.x - ce.x) * Math.cos(h) + (m.y - ce.y) * Math.sin(h));
        const x0 = ce.x + Math.cos(h) * (fr + dotR), y0 = ce.y + Math.sin(h) * (fr + dotR), l = 5 / k;
        c.lineCap = 'round'; c.strokeStyle = col[1]; c.lineWidth = 3.4 / k; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + Math.cos(h) * l, y0 + Math.sin(h) * l); c.stroke();
        c.strokeStyle = col[0]; c.lineWidth = 1.8 / k; c.stroke(); c.lineCap = 'butt';
      }
    };
    const fogR = level.fogR, fc = fogR ? unitCentre() : null;
    for (const e of ENEMY) {
      if (e.gun) continue;
      const men = fc ? e.men.filter(m => Math.hypot(m.x - fc.x, m.y - fc.y) <= fogR) : e.men;
      unit(men, e.cav && e.cstate === 'circle' ? null : e.h, C_EN);
    }
    for (const g of GUNS) {
      if (fc && Math.hypot(g.x - fc.x, g.y - fc.y) > fogR) continue;
      if (Math.hypot(g.x - v.x, g.y - v.y) > span * 0.93) { rings.push([g.x, g.y, C_EN[0], C_EN[1]]); continue; }
      c.save(); c.translate(g.x, g.y); c.rotate(g.h); c.scale(1 / k, 1 / k);
      c.fillStyle = g.down ? '#8f8a80' : C_EN[0]; c.strokeStyle = C_EN[1]; c.lineWidth = 1.2;
      c.beginPath(); c.rect(-2, -1.8, 11, 3.6); c.fill(); c.stroke();
      c.beginPath(); c.arc(-1, 0, 3.4, 0, 7); c.fill(); c.stroke();
      c.restore();
    }
    const wg = level.wagon && level.wagon();                                    // campaign 1 level 3: the ammunition wagon
    if (wg) { c.save(); c.translate(wg.x, wg.y); c.fillStyle = '#7a5a34'; c.strokeStyle = '#fff'; c.lineWidth = 1.2 / k; c.fillRect(-1.7, -0.9, 5.6, 1.8); c.strokeRect(-1.7, -0.9, 5.6, 1.8); c.restore(); }
    for (const a of ALLY) if (!a.script) unit(a.men, a.h, C_ALLY);
    if (typeof SQ !== 'undefined' && SQ && SQ.G && SQ.G.members) unit(SQ.G.members, SQ.G.members[0] && SQ.G.members[0].h, C_OURS);
    unit(co.members, co.members[0].h, C_OURS);
    // a walk's places, stops and destination (level.miniMarks: [{ x, y, t, k: 'town' | 'place' | 'poi' | 'seen' | 'dest' }]),
    // written upright whatever the turn of the minimap; a mark beyond the rim goes on the rim
    for (const q of (level.miniMarks && level.miniMarks()) || []) {
      const dx = q.x - v.x, dy = q.y - v.y, d = Math.hypot(dx, dy), out = d > span * 0.9;
      if (out && q.k !== 'dest' && q.k !== 'poi' && !q.rim) continue;
      if (out && q.k === 'poi' && d > span * 3) continue;                     // far stops stay off the rim
      const kk = out ? span * 0.86 / d : 1, x = v.x + dx * kk, y = v.y + dy * kk;
      c.save(); c.translate(x, y); c.rotate(-rot); c.scale(1 / k, 1 / k);
      if (q.k === 'dest') { c.fillStyle = '#c9473a'; c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 2.6 : 6.2; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); c.stroke(); }
      else if (q.k === 'poi' || q.k === 'seen') { c.fillStyle = q.k === 'poi' ? '#e3b03c' : 'rgba(150,140,120,.9)'; c.strokeStyle = '#3a2a10'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, -5); c.lineTo(4.5, 0); c.lineTo(0, 5); c.lineTo(-4.5, 0); c.closePath(); c.fill(); c.stroke(); }
      else if (q.ico && window.PICTO) PICTO.draw(c, q.ico, 0, 0, q.px || 15, q.o);          // a drawn icon (icons.js): the open world's errands, the waypoint
      else if (q.k === 'done' || q.k === 'lock') { if (window.PICTO) PICTO.draw(c, q.k === 'done' ? 'won' : 'mission', 0, 0, 13, q.k === 'lock' ? { dim: true } : undefined); }
      else if (q.k === 'view' || q.k === 'viewq') { c.fillStyle = q.k === 'view' ? '#1f3a78' : 'rgba(250,244,226,.95)'; c.strokeStyle = q.k === 'view' ? '#fff' : '#3a2a10'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, -6); c.lineTo(4.5, 3.5); c.lineTo(-4.5, 3.5); c.closePath(); c.fill(); c.stroke();
        if (q.k === 'viewq') { c.fillStyle = '#3a2a10'; c.font = '700 7px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', 0, 0.8); } }
      else if (q.k === 'shop') { c.fillStyle = '#e8d9b0'; c.strokeStyle = '#5b3a14'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, -5.5); c.lineTo(5.5, 4); c.lineTo(-5.5, 4); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.moveTo(0, -5.5); c.lineTo(0, 4); c.stroke(); }
      if (!out && q.t) {
        c.font = (q.k === 'town' || q.k === 'dest' ? '700 11px ' : q.k === 'place' ? 'italic 600 10px ' : '600 9.5px ') + '"Alegreya", Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        const ty = q.k === 'town' || q.k === 'place' ? 0 : -11;
        c.lineWidth = 3; c.strokeStyle = 'rgba(250,244,226,.9)'; c.strokeText(q.t, 0, ty); c.fillStyle = q.k === 'dest' ? '#8a2a20' : '#2e3318'; c.fillText(q.t, 0, ty);
      }
      c.restore();
    }
    c.restore();

    // the units beyond the rim: an arrow on the rim pointing at them
    for (const [x, y, f, s] of rings) {
      const dx = x - v.x, dy = y - v.y, co_ = Math.cos(rot), si = Math.sin(rot);
      const sx = dx * co_ - dy * si, sy = dx * si + dy * co_, a = Math.atan2(sy, sx), rr = R - 9;
      c.save(); c.translate(R + Math.cos(a) * rr, R + Math.sin(a) * rr); c.rotate(a);
      c.beginPath(); c.moveTo(6, 0); c.lineTo(-4, -5); c.lineTo(-4, 5); c.closePath();
      c.fillStyle = f; c.strokeStyle = s; c.lineWidth = 1.4; c.fill(); c.stroke(); c.restore();
    }
    // a soft shade at the rim, so the edge of the round box reads
    const gr = c.createRadialGradient(R, R, R * 0.78, R, R, R);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.22)');
    c.fillStyle = gr; c.fillRect(0, 0, W2, W2);
  };
  if (typeof level !== 'undefined' && level && mini) buildMini();
})();

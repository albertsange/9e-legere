// 9e Simulator · web3d prototype: the campaign screen (owner, 2 December 2026: the old map mixed the whole campaign on
// one line that looped back on itself). Three parts, top to bottom:
// - the timeline of the 20 chapters, 1792 to 1815, left to right; chapters without levels yet are grey, with their
//   title and dates (docs/campanya-9e/README.md §7);
// - the map of the selected chapter's theatre (an old paper map drawn with MapKit), with the march in its real order
//   and numbered stops; a chapter without a map yet shows its title, dates and levels;
// - the date ribbon of the theatre's levels; a stop or a date opens the level's card.
// The levels come from window.CAMP_LEVELS (campaign/capNN.js); the playable ones from the web game's CAMP.
(() => {
  'use strict';
  const tr = s => (typeof i18nTr === 'function' ? i18nTr(s) : s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const CHAPTERS = [
    ['I', 'Els Chasseurs des Cévennes', '1792–1793', 1, 7, 1], ['II', 'La mitja brigada de Marceau', '1794–1795', 8, 16, 1],
    ['III', 'Del Rin a París', '1797–1799', 17, 19], ['IV', 'L\'Exèrcit de Reserva', '1800', 20, 26], ['V', 'Marengo', '14 de juny de 1800', 27, 30],
    ['VI', 'L\'Incomparable', '1801–1805', 31, 33], ['VII', 'El Danubi', '1805', 34, 38], ['VIII', 'Prússia', '1806', 39, 41],
    ['IX', 'L\'àliga trencada', '1807', 42, 47], ['X', 'Friedland', '14 de juny de 1807', 48, 49], ['XI', 'Bailén', '1808', 50, 52],
    ['XII', 'Amb Victor a Espanya', '1808–1809', 53, 57], ['XIII', 'El turó de Talavera', '1809', 58, 61], ['XIV', 'El 4t batalló al Danubi', '1809', 62, 65],
    ['XV', 'El bloqueig de Cadis', '1810–1811', 66, 73], ['XVI', 'Badajoz', '1812', 74, 78], ['XVII', 'Alemanya', '1813', 79, 84],
    ['XVIII', 'Els Pirineus', '1813–1814', 85, 89], ['XIX', 'La caiguda', '1814', 90, 91], ['XX', 'Els Cent Dies', '1815', 92, 100]
  ].map(([r, t, y, a, b, map]) => ({ r, t, y, a, b, map: map ? 1 : 0 }));
  // Theatre 1: Flanders and the Ardennes (1792-1794), levels 1 to 10. Projection: 150 x 96 map units.
  const TH1 = { lon0: 2.2, lat1: 51.25, kx: 37.5, ky: 58.3, W: 150, H: 96, from: 1, to: 10, title: 'Flandes i les Ardenes', years: '1792 – 1794' };
  const P = (lon, lat, T = TH1) => [(lon - T.lon0) * T.kx, (T.lat1 - lat) * T.ky];
  const S = { ch: 0, scene: null, lang: null, sel: null };

  function theatre1() {
    const A = MapKit.A, L = pts => pts.map(q => P(q[0], q[1])), sc = [], R = MapKit.rng(41);
    sc.push(A.field([[-5, -5], [160, -5], [160, 105], [-5, 105]], { kind: 'meadow' }));
    sc.push(A.pond(L([[2.1, 51.3], [3.5, 51.3], [3.35, 51.27], [3.05, 51.24], [2.75, 51.15], [2.5, 51.08], [2.33, 51.05], [2.1, 51.03]])));
    const river = (pts, w, seed) => sc.push(A.river(L(pts), { width: w, water: true, arrow: false, seed }));
    river([[4.75, 49.55], [4.83, 49.8], [4.82, 50.14], [4.87, 50.3], [4.87, 50.46], [5.2, 50.5], [5.57, 50.63], [5.7, 50.9], [5.75, 51.3]], 1.5, 11);   // the Meuse
    river([[3.73, 50.1], [3.97, 50.28], [4.2, 50.33], [4.29, 50.34], [4.44, 50.41], [4.52, 50.4], [4.7, 50.43], [4.87, 50.46]], 1.0, 12);             // the Sambre
    river([[3.24, 50.12], [3.52, 50.36], [3.39, 50.61], [3.5, 50.85], [3.72, 51.05], [4.1, 51.2], [4.3, 51.3]], 1.1, 13);                             // the Scheldt
    river([[2.4, 50.6], [2.8, 50.7], [3.04, 50.77], [3.26, 50.83], [3.5, 50.95], [3.72, 51.05]], 0.9, 14);                                           // the Lys
    river([[4.6, 50.6], [4.62, 50.72], [4.7, 50.88], [4.48, 51.03], [4.3, 51.2]], 0.7, 15);                                                         // the Dyle
    river([[5.2, 50.6], [5.05, 50.72], [5.0, 50.85], [5.05, 51.0]], 0.6, 16);                                                                       // the Gete
    river([[5.6, 49.7], [5.3, 49.76], [5.07, 49.79], [4.88, 49.82]], 0.7, 17);                                                                      // the Semois
    const wood = (pts, kind, seed) => sc.push(A.wood(L(pts), { kind, spacing: 3.4, seed }));
    wood([[4.6, 49.6], [6.2, 49.6], [6.2, 50.25], [5.6, 50.35], [5.2, 50.1], [4.95, 50.05], [4.6, 49.95]], 'mixed', 61);                              // the Ardennes
    wood([[3.62, 50.2], [3.8, 50.18], [3.82, 50.28], [3.66, 50.3]], 'broad', 62);                                                                    // the forest of Mormal
    wood([[4.2, 50.06], [4.45, 50.04], [4.5, 50.16], [4.25, 50.17]], 'broad', 63);
    wood([[4.35, 50.7], [4.48, 50.72], [4.48, 50.8], [4.36, 50.79]], 'broad', 64);                                                                   // the forest of Soignes
    const farm = (lon, lat, k) => { const [x, y] = P(lon, lat), w = 3.4, h = 2.2; return A.field([[x - w, y - h], [x + w * 0.8, y - h * 1.1], [x + w, y + h * 0.7], [x - w * 0.9, y + h]], { kind: k || 'arable', seed: Math.floor(R() * 90) }); };
    [[2.7, 50.92], [3.7, 50.55], [4.6, 50.6], [5.4, 50.45], [3.2, 50.3], [3.9, 50.9]].forEach(f => sc.push(farm(f[0], f[1])));
    [[2.8, 51.0, 'marsh'], [3.1, 50.95, 'meadow'], [4.2, 50.95, 'meadow'], [5.8, 50.45, 'meadow'], [3.5, 50.15, 'orchard']].forEach(f => sc.push(farm(f[0], f[1], f[2])));
    const town = (name, lon, lat, big) => {
      const [x, y] = P(lon, lat), r = MapKit.rng(Math.floor(lon * 17 + lat * 5)), n = big ? 5 : 2;
      for (let k = 0; k < n; k++) { const a = r() * 6.28, d = big ? 0.4 + r() * 2 : r() * 1; sc.push(A.building({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d * 0.8, w: 0.8 + r() * 0.7, h: 0.6 + r() * 0.5, rot: (r() - 0.5) * 0.6, kind: 'house' })); }
      if (big) sc.push(A.building({ x, y: y - 0.2, w: 0.7, h: 1.4, kind: 'church' }));
      sc.push(A.label(tr(name), x + (big ? 7.5 : 6), y + 0.5, { kind: 'place', scale: big ? 1.05 : 0.85 }));
    };
    [['Dunkerque', 2.38, 51.03, 1], ['Lille', 3.06, 50.63, 1], ['Ypres', 2.88, 50.85], ['Tournai', 3.39, 50.61], ['Valenciennes', 3.52, 50.36, 1], ['Cambrai', 3.24, 50.18],
      ['Maubeuge', 3.97, 50.28], ['Mons', 3.95, 50.45, 1], ['Charleroi', 4.44, 50.41], ['Namur', 4.87, 50.46, 1], ['Bruxelles', 4.35, 50.85, 1], ['Gand', 3.72, 51.05, 1],
      ['Liège', 5.57, 50.63, 1], ['Givet', 4.82, 50.14], ['Sedan', 4.94, 49.7], ['Malines', 4.48, 51.03], ['Courtrai', 3.26, 50.83]].forEach(t => town(t[0], t[1], t[2], t[3]));
    sc.push(A.label(tr('Mar del Nord'), 20, 3.2, { kind: 'place', scale: 1.5 }), A.label(tr('Les Ardenes'), 120, 82, { kind: 'place', scale: 1.6 }),
      A.label(tr('Flandes'), 32, 22, { kind: 'place', scale: 1.4 }), A.label(tr('Brabant'), 88, 20, { kind: 'place', scale: 1.4 }), A.label(tr('Mosa'), 98, 66, { kind: 'place', scale: 0.95 }),
      A.label(tr('Sambre'), 66, 53, { kind: 'place', scale: 0.85 }), A.label(tr('Escalda'), 49, 42, { kind: 'place', scale: 0.85 }), A.label(tr('Lys'), 19, 35, { kind: 'place', scale: 0.85 }));
    return MapKit.scene(sc);
  }

  const lvls = () => { const o = window.CAMP_LEVELS || {}; return Object.keys(o).map(Number).sort((a, b) => a - b).map(n => Object.assign({ n }, o[n])); };
  const stat = L => { const has = typeof CAMP_BY_ID !== 'undefined' && !!CAMP_BY_ID[L.id], done = !!CAMP_PROG[L.id], open = has && campOpen(L.id); return { has, done, open }; };

  function drawMap(cv) {
    const T = TH1, dpr = Math.min(2, devicePixelRatio || 1), cw = Math.max(300, Math.min(1000, (cv.parentNode.clientWidth || 900) - 22, innerHeight * 0.58 * T.W / T.H));
    cv.width = cw * dpr; cv.height = cw * T.H / T.W * dpr; cv.style.width = cw + 'px'; cv.style.height = (cw * T.H / T.W) + 'px';
    const ctx = cv.getContext('2d'), M = cv.width / T.W; ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = MapKit.COLORS.PAPER_OUT; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, T.W * M, T.H * M); ctx.clip();
    if (!S.scene || S.lang !== (window.I18N && I18N.lang)) { S.scene = theatre1(); S.lang = window.I18N && I18N.lang; }
    S.scene.draw(ctx, M);
    const ls = lvls().filter(L => L.n >= T.from && L.n <= T.to), stops = [];
    for (const L of ls) { const p = P(L.lon, L.lat), q = stops.find(s => Math.hypot(s.x - p[0], s.y - p[1]) < 0.5); if (q) q.ls.push(L); else stops.push({ x: p[0], y: p[1], ls: [L] }); }
    // the march: the stops in order, each leg a gentle curve; done legs red, the rest grey
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let i = 1; i < stops.length; i++) {
      const a = stops[i - 1], b = stops[i], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, dx = b.x - a.x, dy = b.y - a.y, bend = 0.18 * (i % 2 ? 1 : -1);
      const cx = mx - dy * bend, cy = my + dx * bend, done = a.ls.every(L => stat(L).done);
      const leg = () => { ctx.beginPath(); ctx.moveTo(a.x * M, a.y * M); ctx.quadraticCurveTo(cx * M, cy * M, b.x * M, b.y * M); ctx.stroke(); };
      ctx.setLineDash([Math.max(8, 1.6 * M), Math.max(6, 1.1 * M)]);
      ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = Math.max(5, 0.95 * M); leg();
      ctx.strokeStyle = done ? '#b3261e' : '#8d8676'; ctx.lineWidth = Math.max(3, 0.5 * M); leg();
      const t = 0.55, ax = (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * cx + t * t * b.x, ay = (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * cy + t * t * b.y;   // an arrowhead along the leg
      const tx = 2 * (1 - t) * (cx - a.x) + 2 * t * (b.x - cx), ty = 2 * (1 - t) * (cy - a.y) + 2 * t * (b.y - cy), ang = Math.atan2(ty, tx);
      ctx.setLineDash([]); ctx.fillStyle = done ? '#b3261e' : '#8d8676'; ctx.beginPath();
      ctx.moveTo(ax * M + Math.cos(ang) * 1.3 * M, ay * M + Math.sin(ang) * 1.3 * M); ctx.lineTo(ax * M + Math.cos(ang + 2.5) * 1.1 * M, ay * M + Math.sin(ang + 2.5) * 1.1 * M); ctx.lineTo(ax * M + Math.cos(ang - 2.5) * 1.1 * M, ay * M + Math.sin(ang - 2.5) * 1.1 * M); ctx.fill();
    }
    ctx.setLineDash([]);
    const now = ls.find(L => { const s = stat(L); return s.open && !s.done; }), pulse = 1;
    cv._stops = stops.map(s => {
      const sts = s.ls.map(stat), done = sts.every(q => q.done), open = sts.some(q => q.open), live = s.ls.includes(now);
      const r = Math.max(13, 2.1 * M) * (s.ls.length > 1 ? 1.25 : 1), x = s.x * M, y = s.y * M, col = done ? '#2e7d32' : open ? '#b3261e' : '#8d8676';
      if (live) { ctx.strokeStyle = 'rgba(179,38,30,.35)'; ctx.lineWidth = Math.max(2, 0.4 * M); ctx.beginPath(); ctx.arc(x, y, r * 1.6 * pulse, 0, Math.PI * 2); ctx.stroke(); }
      ctx.fillStyle = '#fff'; ctx.strokeStyle = col; ctx.lineWidth = Math.max(2, 0.3 * M); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = col; ctx.font = '700 ' + Math.round(r * (s.ls.length > 1 ? 0.85 : 1.15)) + 'px "Alegreya Sans SC", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(done ? '✓' : s.ls.map(L => L.n).join('·'), x, y + r * 0.04);
      return { ls: s.ls, x: x / dpr, y: y / dpr, r: r / dpr };
    });
    ctx.restore();
    ctx.fillStyle = 'rgba(251,250,246,.86)'; ctx.fillRect(cv.width - 250 * dpr, 8 * dpr, 242 * dpr, 46 * dpr);           // the cartouche
    ctx.fillStyle = '#1f3a78'; ctx.textAlign = 'right'; ctx.textBaseline = 'top'; ctx.font = (17 * dpr) + 'px "Alegreya SC", Georgia, serif';
    ctx.fillText(tr(T.title), cv.width - 16 * dpr, 13 * dpr); ctx.font = (13 * dpr) + 'px "Alegreya Sans SC", sans-serif'; ctx.fillStyle = '#6b604c'; ctx.fillText(T.years, cv.width - 16 * dpr, 34 * dpr);
  }

  // Nivells (owner, 4 December 2026, docs/STORY_MODE.md): the levels alone, so no walk to them.
  const levelsMode = () => !!(window.STORY && STORY.mode === 'levels');

  function closeCard() { const c = document.getElementById('campCard'); if (c) c.remove(); }
  function card(L, host, at) {
    closeCard();
    const s = stat(L), sc = s.done ? CAMP_PROG[L.id].score : 0, C = typeof CAMP_BY_ID !== 'undefined' && CAMP_BY_ID[L.id];
    const el = document.createElement('div'); el.id = 'campCard';
    const state = s.done ? '<b>' + tr('Completat ✓') + '</b> · ' + tr('millor puntuació') + ' ' + sc + ' / 1000' : s.open ? tr('Disponible') : s.has ? tr('Bloquejat: completa el nivell anterior') : tr('Properament');
    const img = window.CAMP_IMG && CAMP_IMG[L.id];
    el.innerHTML = '<button class="x" aria-label="' + tr('Tancar') + '">✕</button><div class="im">' + (img ? '<img alt="" src="' + img + '">' : '<i>' + L.n + '</i>') + '</div><div class="bd">'
      + '<h4>' + L.n + '. ' + esc(tr(L.t)) + '</h4><div class="dt">' + esc(tr(L.p)) + ' · ' + esc(tr(L.d)) + ' · ' + esc(tr(L.h)) + ' · ' + L.men + ' ' + tr('homes') + '</div>'
      + (C && C.desc ? '<p>' + esc(tr(C.desc)) + '</p>' : '') + '<div class="st">' + state + '</div><div class="bt">'
      + (s.open && window.CAMP_WALK && CAMP_WALK[L.id] && !levelsMode() ? '<button class="btn-sec wk" style="font-size:.95rem;padding:.45rem 1rem">' + tr('Caminar-hi amb Biberon') + '</button>' : '')
      + (s.open ? '<button class="btn-main" style="font-size:1rem;padding:.45rem 1.3rem">' + tr(s.done ? 'Tornar a jugar' : 'Jugar') + '</button>' : '') + '</div></div>';
    el.querySelector('.x').onclick = closeCard; const pb = el.querySelector('.btn-main'); if (pb) pb.onclick = () => { closeCard(); startLevel(L.id); };
    const wk = el.querySelector('.wk'); if (wk) wk.onclick = () => { closeCard(); startLevel(CAMP_WALK[L.id]); };
    el.onclick = e => e.stopPropagation(); host.appendChild(el);
    const hw = host.clientWidth, hh = host.clientHeight, cw = el.offsetWidth, ch = el.offsetHeight;
    if (at) { el.style.left = Math.max(8, Math.min(hw - cw - 8, at.x + 24 - (at.x + 24 + cw > hw - 8 ? cw + 48 : 0))) + 'px'; el.style.top = Math.max(8, Math.min(hh - ch - 8, at.y - ch / 2)) + 'px'; }
    else { el.style.left = Math.max(8, (hw - cw) / 2) + 'px'; el.style.top = '8px'; }
  }

  const CSS = `
    #campBody{width:min(1060px,100%);box-sizing:border-box;padding-bottom:1.2rem}
    .cTime{display:flex;gap:6px;overflow-x:auto;padding:.6rem .7rem .7rem;scrollbar-width:thin}
    .cTime button{flex:0 0 118px;display:flex;flex-direction:column;align-items:flex-start;gap:.1rem;padding:.45rem .55rem .5rem;border:1px solid var(--line,#cfc7b2);
      border-top:4px solid var(--chasseur,#2f6b3a);border-radius:6px;background:var(--sheet,#fbfaf6);font:inherit;color:inherit;text-align:left;cursor:pointer}
    .cTime button.grey{border-top-color:var(--line,#b9b2a0);opacity:.5}
    .cTime button.sel{outline:2px solid var(--bleu,#1f3a78);outline-offset:1px}
    .cTime .r{font-family:var(--label,inherit);font-size:.74rem;letter-spacing:.1em;opacity:.75}
    .cTime .t{font-size:.92rem;line-height:1.2;min-height:2.2em}
    .cTime .y{font-size:.78rem;opacity:.75}
    .cMap{position:relative;padding:0 .7rem}
    .cMap canvas{position:static;left:auto;top:auto;cursor:default;display:block;margin:0 auto;border:1px solid var(--line,#cfc7b2);border-radius:6px;max-width:100%}
    .cCap{min-height:1.5rem;padding:.35rem .9rem;font-size:.95rem}
    .cRib{display:flex;gap:4px;overflow-x:auto;padding:.2rem .7rem .4rem}
    .cRib button{flex:1 0 92px;padding:.4rem .45rem;border:0;border-bottom:3px solid #b9b2a0;background:none;font:inherit;color:inherit;text-align:left;cursor:pointer;border-radius:4px 4px 0 0}
    .cRib button:hover{background:rgba(31,58,120,.07)}
    .cRib button.open{border-bottom-color:#b3261e} .cRib button.done{border-bottom-color:#2e7d32} .cRib button.soon{opacity:.55}
    .cRib b{display:block;font-size:.95rem;color:var(--ecarlate,#b3261e)} .cRib button.done b{color:#2e7d32} .cRib button.soon b{color:#8d8676}
    .cRib span{display:block;font-size:.8rem;line-height:1.2} .cRib small{display:block;font-size:.72rem;opacity:.7}
    .cSoon{margin:.6rem .7rem;padding:1.4rem 1.2rem;border:1px dashed #b9b2a0;border-radius:8px;color:#8d8676;text-align:center}
    .cSoon h3{font-family:var(--display,Georgia,serif);font-weight:400;font-size:1.6rem;margin:.2rem 0}
    #campCard{position:absolute;z-index:5;width:330px;max-width:calc(100% - 16px);background:var(--sheet,#fbfaf6);border:1px solid var(--line,#cfc7b2);border-top:4px solid var(--chasseur,#2f6b3a);
      border-radius:8px;box-shadow:0 8px 28px rgba(20,24,40,.35);overflow:hidden}
    #campCard .im{height:120px;background:linear-gradient(135deg,#e8dcb9,#d9cba2);display:flex;align-items:center;justify-content:center;font-size:2.4rem;color:#8d7a52}
    #campCard .im img{width:100%;height:100%;object-fit:cover}
    #campCard .bd{padding:.7rem .9rem .8rem} #campCard h4{margin:0 0 .2rem;font-size:1.1rem} #campCard .dt{font-size:.82rem;opacity:.75}
    #campCard p{margin:.45rem 0;font-size:.92rem;line-height:1.4} #campCard .st{font-size:.85rem;margin:.4rem 0} #campCard .st b{color:#2e7d32}
    #campCard .bt{display:flex;gap:.5rem;flex-wrap:wrap;justify-content:flex-end}
    #campCard .x{position:absolute;right:6px;top:6px;border:0;color:#2a2118;background:rgba(255,255,255,.85);border-radius:50%;width:26px;height:26px;cursor:pointer}`;

  function render() {
    if (!document.getElementById('campCss2')) { const st = document.createElement('style'); st.id = 'campCss2'; st.textContent = CSS; document.head.appendChild(st); }
    const body = document.getElementById('campBody'); body.innerHTML = ''; closeCard();
    const tl = document.createElement('div'); tl.className = 'cTime';
    CHAPTERS.forEach((c, i) => {
      const b = document.createElement('button'); b.className = (c.map ? '' : 'grey') + (i === S.ch ? ' sel' : '');
      b.innerHTML = '<span class="r">' + tr('Capítol') + ' ' + c.r + '</span><span class="t">' + esc(tr(c.t)) + '</span><span class="y">' + esc(tr(c.y)) + '</span>';
      b.onclick = () => { S.ch = i; render(); };
      tl.appendChild(b);
    });
    body.appendChild(tl);
    const c = CHAPTERS[S.ch];
    if (!c.map) {
      const d = document.createElement('div'); d.className = 'cSoon';
      d.innerHTML = '<small>' + tr('Capítol') + ' ' + c.r + ' · ' + esc(tr(c.y)) + '</small><h3>' + esc(tr(c.t)) + '</h3><p>' + tr('Nivells') + ' ' + c.a + '–' + c.b + ' · ' + tr('Properament') + '</p>';
      body.appendChild(d);
      requestAnimationFrame(() => { const s = tl.querySelector('.sel'); if (s) s.scrollIntoView({ block: 'nearest', inline: 'center' }); });
      return;
    }
    const wrap = document.createElement('div'); wrap.className = 'cMap'; wrap.innerHTML = '<canvas></canvas>'; body.appendChild(wrap);
    const cap = document.createElement('div'); cap.className = 'cCap'; cap.textContent = tr('Passa el ratolí per sobre d\'una etapa del mapa.'); body.appendChild(cap);
    const rib = document.createElement('div'); rib.className = 'cRib'; body.appendChild(rib);
    const cv = wrap.querySelector('canvas');
    for (const L of lvls().filter(L => L.n >= TH1.from && L.n <= TH1.to)) {
      const s = stat(L), b = document.createElement('button');
      b.className = s.done ? 'done' : s.open ? 'open' : s.has ? '' : 'soon';
      b.innerHTML = '<b>' + L.n + '</b><span>' + esc(tr(L.t)) + '</span><small>' + esc(tr(L.d)) + '</small>';
      b.onclick = e => { e.stopPropagation(); const q = (cv._stops || []).find(z => z.ls.includes(L)); card(L, wrap, q ? { x: q.x + cv.offsetLeft, y: q.y + cv.offsetTop } : null); };
      rib.appendChild(b);
    }
    const draw = () => drawMap(cv); setTimeout(draw, 0);
    const hit = e => { const rc = cv.getBoundingClientRect(), x = e.clientX - rc.left, y = e.clientY - rc.top; return (cv._stops || []).find(q => Math.hypot(q.x - x, q.y - y) <= q.r + 6); };
    cv.onmousemove = e => {
      const q = hit(e); cv.style.cursor = q ? 'pointer' : 'default';
      cap.innerHTML = q ? q.ls.map(L => '<b>' + L.n + '. ' + esc(tr(L.t)) + '</b> · ' + esc(tr(L.d))).join(' &nbsp;|&nbsp; ') : esc(tr('Passa el ratolí per sobre d\'una etapa del mapa.'));
    };
    cv.onclick = e => {
      e.stopPropagation(); const q = hit(e); if (!q) { closeCard(); return; }
      const L = q.ls.find(z => { const s = stat(z); return s.open && !s.done; }) || q.ls[q.ls.length - 1];
      card(L, wrap, { x: q.x + cv.offsetLeft, y: q.y + cv.offsetTop });
    };
  }
  window.renderCampList = render; window.campCardClose = closeCard;
  window.CAMP_CHAPTERS = CHAPTERS;
})();

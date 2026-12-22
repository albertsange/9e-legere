// 9e Simulator · web3d prototype: the rules of fire and of the front (owner, 22 December 2026).
//
// The owner: «la proximitat en les descàrregues no sembla afectar massa i hauria de ser determinant»; «si es fa un
// demi-tour, ha de ser més difícil disparar o directament algunes ordres no es poden fer». Every number of these rules
// is here, in COMBAT.RULES; index.html calls them from its volleys (ours, the enemy's and the allies': the same rules
// for every regiment), drill.js from its reload, and the tutorial explains them (lessons 3 and 4).
//
// 1. Distance decides (reach). Three zones, painted on the ground while aiming: red to 15 m, amber to 30 m, green to 50 m.
// 2. The front (side, front). The corporals and the best shots stand in the first rank. After a demi-tour the second
//    rank leads: half the hits, a slower loading, and no bayonet, no oblique fire and no skirmishers until the first
//    rank leads again (another demi-tour; to face the other way for good, a contremarche).
// 3. Flank and rear (incidence). A line taken from the side or from behind loses more men and more heart.
// 4. The shock (shock, breaks). A close volley pins the enemy for longer; a heavy one at close range, or from the
//    flank or the rear, breaks him at once.
// 5. The first volley, loaded with care before the action, is the best one.
// 6. Aim (aimK). A moment to steady the muskets after Joue; held too long, the arms tire.
// 7. Order and energy (ownK, disK). A ragged or tired line shoots worse.
// The player reads all of it on the panel that opens while the muskets are up (#fire3), before he orders Feu.
(() => {
  const RULES = {
    curve: [[0, 0.74], [10, 0.72], [15, 0.58], [20, 0.45], [30, 0.27], [40, 0.15], [50, 0.06]],   // the chance to hit, by metres
    zones: [{ to: 15, k: 'mortal', t: 'mortal', col: '#d8402c' }, { to: 30, k: 'fort', t: 'eficaç', col: '#e0a02c' }, { to: 50, k: 'feble', t: 'poc eficaç', col: '#5da24a' }],
    invFire: 0.5, invLoad: 1.4,           // the rear rank ahead: hits and loading time
    flank: 0.9, rear: 2.2,                // rad off the front of the men fired at: from here a flank, from here the rear
    flankK: 1.4, rearK: 1.5,              // hits, and × the shock
    flankShield: 0.97, flankRank: 1,      // a line taken from the side: × for each man nearer the muskets (from the front the men behind the first two are covered: TUNE.mosquet.escut), and the same for both ranks
    shock: { mortal: 1.7, fort: 1, feble: 0.5 },   // × TUNE.mosquet.supDescarrega
    breakAt: 0.3,                         // a volley at close range, or on the flank or rear, that takes this part of a regiment breaks it
    first: 1.25,                          // the first volley of an action
    steady: 1.2, steadyMin: 0.7,          // s to steady the aim after Joue, and the hits at once
    tire: 8, tireFor: 6, tireMin: 0.75,   // s until the arms tire, s more until they are spent, and the hits then
    order: 0.6, energy: 0.75,             // hits with the order, or the energy, at nothing
    aiSettle: 25,                         // s after which the men of a regiment that turned about have taken their posts again
    see: 60                               // m: an enemy nearer than this counts for the indicator
  };
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const live = u => u.men.filter(v => v.alive);
  const mid = L => { let x = 0, y = 0; for (const m of L) { x += m.x; y += m.y; } return { x: x / L.length, y: y / L.length }; };

  function reach(u) { const C = RULES.curve; for (let i = 1; i < C.length; i++) if (u <= C[i][0]) { const [a, p] = C[i - 1], [b, q] = C[i]; return p + (q - p) * cl((u - a) / (b - a), 0, 1); } return C[C.length - 1][1]; }
  const zone = u => RULES.zones.find(z => u <= z.to) || RULES.zones[2];
  // where the shot comes from, as seen by the men who receive it (a: the shot's direction, h: their front)
  function incidence(a, h) { const d = Math.abs(wrapA(a + Math.PI - h)); return d > RULES.rear ? 'rear' : d > RULES.flank ? 'flank' : 'front'; }
  const incK = i => i === 'rear' ? RULES.rearK : i === 'flank' ? RULES.flankK : 1;

  // ---------- the front ----------
  // 'ok': the first rank leads · 'inv': the second does · 'file': by the flank · null: no front to speak of
  function side() {
    if (typeof co === 'undefined' || !co || !co.members || co.members.length < 4 || co.sq || co.open || co.sk) return null;
    if (co.state === 'gir' || co.state === 'auto' || co.state === 'conv') return co._side || null;
    let r = null;
    if (formationName() === 'columna') r = 'file';
    else {
      const h = co.members[0].h, c = Math.cos(h), s = Math.sin(h), at = [0, 0], n = [0, 0];
      for (const m of co.members) { at[m.rank] += m.x * c + m.y * s; n[m.rank]++; }
      r = !n[0] || !n[1] ? 'ok' : at[0] / n[0] - at[1] / n[1] < -0.15 ? 'inv' : 'ok';
    }
    return (co._side = r);
  }
  const inv = () => side() === 'inv';
  // the nearest enemy in sight, and where he stands off our front
  function foe() {
    const c = unitCentre(), h = co.members[0].h; let b = null;
    for (const e of ENEMY) { if (e.routed || e.state === 'retreat' || e.hidden) continue; const L = live(e); if (!L.length) continue;
      const p = mid(L), d = Math.hypot(p.x - c.x, p.y - c.y); if (d > RULES.see || (b && d >= b.d) || losBlocked(c.x, c.y, p.x, p.y)) continue;
      b = { d, a: wrapA(Math.atan2(p.y - c.y, p.x - c.x) - h) }; }
    return b;
  }
  // what the indicator says: { s: 'ok' | 'warn' | 'bad' | 'off', t, why }
  function front() {
    const s = side(), f = ENEMY.length ? foe() : null, off = f ? Math.abs(f.a) : 0;
    if (!s) return { s: 'off', t: '—', why: '', side: s, foe: f };
    if (s === 'file') return { s: f ? 'bad' : 'off', t: f ? 'en fila: no pot disparar' : 'en fila', why: 'Ordena Front! per tornar a la línia.', side: s, foe: f };
    if (s === 'inv') return { s: 'bad', t: 'al revés', why: 'El segon rengle és al davant. Demi-tour per desfer-ho; per mirar enrere, Contremarche.', side: s, foe: f };
    if (f && off > RULES.rear) return { s: 'bad', t: 'enemic al darrere', why: 'Contremarche: el primer rengle passa a mirar enrere.', side: s, foe: f };
    if (f && off > RULES.flank) return { s: 'warn', t: f.a > 0 ? 'enemic a la dreta' : 'enemic a l\'esquerra', why: 'Gira la línia cap a ell: Par peloton.', side: s, foe: f };
    return { s: 'ok', t: f ? 'de cara a l\'enemic' : 'primer rengle al davant', why: 'Els caporals i els millors tiradors són al davant.', side: s, foe: f };
  }

  // ---------- what the hits are multiplied by ----------
  function aimK() {
    if (co.arm !== 'joue') return 1; const t = co.aimT || 0;
    if (t < RULES.steady) return RULES.steadyMin + (1 - RULES.steadyMin) * t / RULES.steady;
    return t > RULES.tire ? 1 - (1 - RULES.tireMin) * cl((t - RULES.tire) / RULES.tireFor, 0, 1) : 1;
  }
  // our volley: the list the panel shows, and its product
  function own(aimed) {
    const L = [];
    if (inv()) L.push({ k: 'inv', t: 'Front al revés', f: RULES.invFire });
    if (!co.nVol) L.push({ k: 'first', t: 'Primera descàrrega', f: RULES.first });
    const o = RULES.order + (1 - RULES.order) * cl(orderPct() / 90, 0, 1); if (o < 0.97) L.push({ k: 'order', t: 'Desordre', f: o });
    if (level && level.advanced) { const e = RULES.energy + (1 - RULES.energy) * cl(co.cansament / 50, 0, 1); if (e < 0.97) L.push({ k: 'energy', t: 'Cansament', f: e }); }
    if (!aimed) { const a = aimK(); if (a < 0.98) L.push({ k: 'aim', t: (co.aimT || 0) < RULES.steady ? 'Encara apunten' : 'Braços cansats', f: a }); }
    return L;
  }
  const ownK = aimed => own(aimed).reduce((p, q) => p * q.f, 1);
  // a regiment moved by the game: the same rules
  const unitK = u => (u.inv > 0 ? RULES.invFire : 1) * (u.nVol ? 1 : RULES.first) * (1 - (1 - RULES.order) * cl(u.dis || 0, 0, 1));
  function fired(u) { u.nVol = (u.nVol || 0) + 1; }

  // ---------- the shock of a volley ----------
  function shock(u, inc) { return TUNE.mosquet.supDescarrega * RULES.shock[zone(u).k] * incK(inc); }
  const breaks = (dead, of, u, inc) => of > 0 && dead / of >= RULES.breakAt && (zone(u).k === 'mortal' || inc !== 'front');

  // ---------- the orders the rear rank cannot carry out ----------
  const WHY = 'el front és al revés: Demi-tour, o Contremarche per mirar enrere';
  const NEED = { 'MD-10': () => true, 'FI-02': sd => !!sd, 'SK-01': () => true, 'SK-02': () => true };
  for (const o of ORDERS) if (NEED[o.id]) { const a = o.avail; o.avail = function (arg) { return NEED[o.id](arg) && inv() ? WHY : a.call(this, arg); }; }

  // ---------- each step of the game ----------
  let told = 0;
  function tick(dt) {
    co.aimT = co.arm === 'joue' ? (co.aimT || 0) + dt : 0;
    for (const L of [ENEMY, ALLY]) for (const u of L) if (u.inv > 0) u.inv = Math.max(0, u.inv - dt);
    if (!ENEMY.length || !armMode() || level.tutFront) return;
    // Louis warns once each time the line stands the wrong way round with the enemy near
    if (inv() && co.state === 'parat' && foe()) { if (!told) { told = 1; reac('louis', '<b>Louis:</b> El segon rengle és al davant! Els caporals són al darrere: <b>Demi-tour</b>, o <b>Contremarche</b>.', 5500); } } else if (side() === 'ok') told = 0;
  }

  // ---------- the zones on the ground, while aiming ----------
  function drawStrip(S) {
    const Z = RULES.zones, W = r => (S.hw + r * S.tg) * M, dim = inv() ? 0.55 : 1;
    ctx.save(); ctx.translate(S.ox * M, S.oy * M); ctx.rotate(S.a);
    const g = ctx.createLinearGradient(0, 0, S.R * M, 0), C = (c, a) => 'rgba(' + c + ',' + (a * dim).toFixed(2) + ')';
    g.addColorStop(0, C('205,32,22', 0.62)); g.addColorStop(0.27, C('214,54,30', 0.55)); g.addColorStop(0.36, C('226,132,36', 0.48)); g.addColorStop(0.52, C('226,176,52', 0.42)); g.addColorStop(0.68, C('122,170,70', 0.36)); g.addColorStop(1, C('70,150,70', 0.28));
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -W(0)); ctx.lineTo(S.R * M, -W(S.R)); ctx.lineTo(S.R * M, W(S.R)); ctx.lineTo(0, W(0)); ctx.closePath(); ctx.fill();
    ctx.font = '700 ' + Math.max(10, 1.15 * M) + 'px sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    let r0 = 0;
    for (const z of Z) {
      ctx.strokeStyle = z.col; ctx.lineWidth = Math.max(1.5, 0.16 * M);
      ctx.beginPath(); ctx.moveTo(z.to * M, -W(z.to)); ctx.lineTo(z.to * M, W(z.to)); ctx.moveTo(r0 * M, -W(r0)); ctx.lineTo(z.to * M, -W(z.to)); ctx.moveTo(r0 * M, W(r0)); ctx.lineTo(z.to * M, W(z.to)); ctx.stroke();
      r0 = z.to;
    }
    ctx.restore();
  }

  // ---------- the panel while the muskets are up ----------
  // Who is in the strip, how far, in which zone, and how many men should fall
  function forecast() {
    const S = fireStrip(), nSh = co.members.length / 20 * ownK(), out = { n: 0, of: 0, exp: 0, u: 0, inc: 'front' };
    for (const e of ENEMY) { const L = live(e); if (!L.length || e.routed) continue; const inc = incidence(S.a, e.h), P = hitProbs(S, L, nSh, inc); if (!P.length) continue;
      out.exp += P.reduce((s, q) => s + q.p, 0); out.u += P.reduce((s, q) => s + q.m._u, 0); out.n += P.length; out.of += L.length; if (inc !== 'front') out.inc = inc; }
    if (out.n) out.u /= out.n;
    return out;
  }
  const css = document.createElement('style');
  css.textContent = `
    #ucFrRow b{width:auto!important;flex:1;text-align:left!important;font:600 14px var(--glab)!important;display:flex;align-items:center;gap:8px;color:var(--gt)!important}
    #ucFrRow svg{flex:none} #ucFrRow[data-s="ok"] b{color:#7fc59a!important} #ucFrRow[data-s="warn"] b{color:#e6b84c!important} #ucFrRow[data-s="bad"] b{color:#ff8d7c!important} #ucFrRow[data-s="off"] b{color:var(--gtm)!important}
    [data-theme="light"] #ucFrRow[data-s="ok"] b{color:#1f7044!important} [data-theme="light"] #ucFrRow[data-s="warn"] b{color:#8a5d00!important} [data-theme="light"] #ucFrRow[data-s="bad"] b{color:#b3261e!important}
    #fire3{position:fixed;left:20px;width:300px;box-sizing:border-box;z-index:6;display:none;padding:12px 18px;border-radius:14px;background:var(--gf);-webkit-backdrop-filter:blur(10px) saturate(1.15);backdrop-filter:blur(10px) saturate(1.15);border:1px solid var(--ge);box-shadow:var(--gsh);color:var(--gt);font:600 14px/1.35 var(--glab);pointer-events:none}
    #fire3 .h{display:flex;justify-content:space-between;align-items:baseline;font:italic 600 20px/1.1 var(--ghead);color:var(--ga)} #fire3 .h small{font:600 13px var(--glab);color:var(--gt);font-variant-numeric:tabular-nums}
    #fire3 .z{position:relative;display:flex;gap:2px;margin:10px 0 4px;height:8px} #fire3 .z i{height:100%;border-radius:2px;opacity:.9} #fire3 .z u{position:absolute;top:-4px;width:3px;height:16px;border-radius:2px;background:var(--gt);box-shadow:0 0 0 1px rgba(0,0,0,.45);transform:translateX(-50%)}
    #fire3 .l{display:flex;justify-content:space-between;font:600 12px var(--glab);color:var(--gtm)}
    #fire3 .e{margin:8px 0 2px;font-size:15px} #fire3 .f{display:flex;justify-content:space-between;color:var(--gtm);font-size:13px} #fire3 .f.up b{color:#7fc59a} #fire3 .f.dn b{color:#ff8d7c} [data-theme="light"] #fire3 .f.up b{color:#1f7044} [data-theme="light"] #fire3 .f.dn b{color:#b3261e}`;
  document.head.appendChild(css);
  const el = document.createElement('div'); el.id = 'fire3'; document.body.appendChild(el);
  const T_ = s => typeof i18nTr === 'function' ? i18nTr(s) : s;
  const pct = f => (f >= 1 ? '+' : '−') + Math.abs(Math.round((f - 1) * 100)) + ' %';
  let last = '';
  function panel() {
    const up = typeof co !== 'undefined' && co && screen === 'game' && !paused && level && armMode() && co.loaded && (co.arm === 'joue' || co.arm === 'apprete') && !co.open && co.members.length && !document.body.classList.contains('hud3off');
    if (!up) { if (last) { last = ''; el.style.display = 'none'; } return; }
    const F = forecast(), z = zone(F.u), L = own(co.arm !== 'joue');
    if (F.n && F.inc !== 'front') L.unshift({ t: F.inc === 'rear' ? 'Els agafem per l\'esquena' : 'Els agafem de flanc', f: incK(F.inc) });
    const H = Math.max(F.exp > 0.3 ? 1 : 0, Math.round(F.exp));
    const h = '<div class="h"><span>' + T_('Descàrrega') + '</span><small>' + (F.n ? Math.round(F.u) + ' m · <span style="color:' + z.col + '">' + T_(z.t) + '</span>' : '') + '</small></div>' +
      '<div class="z">' + RULES.zones.map((q, i) => '<i style="flex:' + (q.to - (i ? RULES.zones[i - 1].to : 0)) + ';background:' + q.col + '"></i>').join('') + (F.n ? '<u style="left:' + cl(F.u / 50 * 100, 0, 100).toFixed(0) + '%"></u>' : '') + '</div>' +
      '<div class="l"><span>0 m</span><span>50 m</span></div>' +
      '<div class="e">' + (F.n ? T_('Homes que poden caure:') + ' <b>' + H + '</b>' : ENEMY.some(e => !e.routed && live(e).length) ? T_('Cap enemic a tret dins de la zona pintada.') : T_('Com més a prop, més mortal.')) + '</div>' +
      L.map(q => '<div class="f ' + (q.f >= 1 ? 'up' : 'dn') + '"><span>' + T_(q.t) + '</span><b>' + pct(q.f) + '</b></div>').join('');
    if (h !== last) { last = h; el.innerHTML = h; }
    const u = document.getElementById('ucard'), r = u && u.getBoundingClientRect();
    el.style.top = (r ? r.bottom + 10 : 200) + 'px'; el.style.display = 'block';
  }
  // the row «Front» of the unit card: the two ranks seen from above, the first in gold, and the arrow of the march
  const glyph = s => { const up = s !== 'inv', a = up ? '#e3c172' : '#8f98a8', b = up ? '#8f98a8' : '#e3c172', D = (y, c) => [3, 8, 13, 18, 23].map(x => '<circle cx="' + x + '" cy="' + y + '" r="1.9" fill="' + c + '"/>').join('');
    if (s === 'file') return '<svg width="26" height="22" viewBox="0 0 26 22">' + [4, 9, 14, 19].map(y => '<circle cx="10.5" cy="' + y + '" r="1.8" fill="#e3c172"/><circle cx="15.5" cy="' + y + '" r="1.8" fill="#8f98a8"/>').join('') + '</svg>';
    return '<svg width="26" height="22" viewBox="0 0 26 22"><path d="M13 1l3.4 4.4H9.6z" fill="currentColor"/>' + D(11, a) + D(17.5, b) + '</svg>'; };
  let rowH = '';
  function row() {
    const r = document.getElementById('ucFrRow'); if (!r) return;
    const show = !!(level && !level.world && !level.walk && !level.interlude && co && co.members && co.members.length >= 4) && !!side(); r.style.display = show ? '' : 'none'; if (!show) return;
    const f = front(), h = glyph(f.side) + '<span>' + T_(f.t) + '</span>';
    if (rowH !== h + f.s || !r.lastElementChild.innerHTML) { rowH = h + f.s; r.dataset.s = f.s; r.lastElementChild.innerHTML = h; r.title = T_(f.why); }
  }
  setInterval(() => { try { row(); panel(); } catch (e) { if (!panel.err) { panel.err = 1; console.error('combat', e); } } }, 150);

  window.COMBAT = { RULES, reach, zone, incidence, incK, side, inv, foe, front, own, ownK, unitK, fired, shock, breaks, tick, drawStrip, forecast, aimK };
})();

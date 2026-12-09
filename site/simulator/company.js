// 9e Simulator · web3d prototype: the company as people, in the open world of campaign chapter I (owner, 3 December
// 2026; docs/OPEN_WORLD_IMMERSION.md §2, phase 4).
//
// Each man of the company has his own kit and state, kept in the world's save (localStorage «9e_world_v1», W.men):
//   sh shoes, ct coat, mu musket (0 worn out … 100 new), fl flints in his pouch, hp health, fa fatigue, mo morale
//   (0 … 100), du duty ('' none, 'garde' guard, 'corvee' fatigue duty), cp corporal, wr how fast he wears his shoes;
//   and, as before, n his name, v his campaigns, w the day he leaves the hospital.
// The company's numbers of the world's HUD (W.stats fat, mor, sab, ped) are now the aggregates of the men present
// (not in the hospital): the mean fatigue, morale and shoes, and every flint of the company (the men's and the
// magasin's). Whatever else changes W.stats (the march in world.js, the cantinière, the shops of the towns through
// WORLD.buy) is noticed here and shared out among the men: more fatigue weighs most on worn shoes, the wear of the
// march on the men who wear their shoes fastest, new shoes «for everyone» give every man a new pair, more flints go
// to the magasin. W.stats.pa (the bread) stays the company's own.
//
// The company stock («magasin», W.mag): spare shoes, flints and coats, and the bread (W.stats.pa). Purchases feed it
// through COMPANY.stock.add(kind, n) (kind: 'shoes', 'flints', 'coats', 'bread'); see prototypes/web3d/README.md.
//
// The company screen (P) lists every man with his kit and state: give him new shoes, a flint or a coat from the
// magasin, send him to the surgeon, set him on guard or fatigue duty, make him a corporal. Biberon tells when a man's
// shoes are worn out, when a man is ill or when the flints run out; the screen is where the player acts on it.
// The texts are in Catalan; the English is in i18n/en.json.
(() => {
  'use strict';
  const tr = s => (typeof i18nTr === 'function' ? i18nTr(s) : s);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const WS = () => window.WORLD && window.WORLD.state();
  const IL = () => window.INTERLUDE;
  const inWorld = () => !!(window.level && level.walk === 'mon1' && screen === 'game');
  const MAX_CPL = 2, MAX_GUARD = 4, MAX_CORVEE = 6;
  const KEYS = ['fat', 'mor', 'sab', 'ped'];

  // ---------- the men and the magasin, migrated from older saves ----------
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0) / 4294967296; };
  function men() {
    const W = WS(); if (!W) return [];
    const M = window.WORLD.men ? window.WORLD.men() : W.men || [];
    if (W.menV !== 2) migrate(W, M);
    return M;
  }
  function migrate(W, M) {
    const S = W.stats;
    let left = Math.max(0, Math.round(S.ped));
    M.forEach((m, i) => {
      const r = k => hash(m.n + k) * 2 - 1;                                  // a fixed spread for each man
      if (m.sh == null) m.sh = clamp(Math.round(S.sab + r('sh') * 15), 5, 100);
      if (m.ct == null) m.ct = clamp(Math.round(72 + r('ct') * 15), 20, 100);
      if (m.mu == null) m.mu = clamp(Math.round(82 + r('mu') * 12), 30, 100);
      if (m.hp == null) m.hp = m.w > W.day ? 50 : clamp(Math.round(90 + r('hp') * 8), 40, 100);
      if (m.fa == null) m.fa = clamp(Math.round(S.fat + r('fa') * 8), 0, 100);
      if (m.mo == null) m.mo = clamp(Math.round(S.mor + r('mo') * 10), 0, 100);
      if (m.du == null) m.du = '';
      if (m.cp == null) m.cp = i === 8;                                       // Nicolas Bonnet, «m'han fet caporal» (his letter home)
      if (m.wr == null) m.wr = +(0.8 + hash(m.n + 'wr') * 0.4).toFixed(2);
      if (m.fl == null) m.fl = 0;
    });
    for (let round = 0; round < 2; round++) for (const m of M) if (left > 0 && m.fl < 2) { m.fl++; left--; }
    W.mag = Object.assign({ shoes: 4, flints: 0, coats: 0 }, W.mag || {});
    W.mag.flints += left;
    W.menV = 2; W._agg = null;
  }
  const mag = () => { const W = WS(); if (!W.mag) W.mag = { shoes: 4, flints: 0, coats: 0 }; return W.mag; };
  const present = m => !(m.w > WS().day);

  // ---------- the aggregates ----------
  function agg() {
    const W = WS(), M = men(), P = M.filter(present), n = Math.max(1, P.length), mean = k => P.reduce((t, m) => t + m[k], 0) / n;
    return { fat: mean('fa'), mor: mean('mo'), sab: mean('sh'), ped: M.reduce((t, m) => t + m.fl, 0) + mag().flints, pa: W.stats.pa,
      n: M.length, present: P.length, hospital: M.length - P.length, sick: P.filter(m => m.hp < 45).length / n,
      badShoes: P.filter(m => m.sh < 25).length / n, musket: mean('mu') };
  }
  // Shares out among the men what changed W.stats since the last sync, then writes the aggregates back.
  function sync() {
    const W = WS(); if (!W) return; const M = men(), S = W.stats, P = M.filter(present);
    let A = W._agg;
    if (A && P.length) {
      const d = {}; for (const k of KEYS) d[k] = S[k] - A[k];
      if (Math.abs(d.fat) > 1e-9) {
        if (d.fat > 0) { const w = P.map(m => (1 + (100 - m.sh) / 200) * (m.hp < 45 ? 1.2 : 1)), mw = w.reduce((a, b) => a + b, 0) / w.length; P.forEach((m, i) => { m.fa = clamp(m.fa + d.fat * w[i] / mw, 0, 100); }); }
        else for (const m of P) m.fa = clamp(m.fa + d.fat * (m.du === 'garde' ? 0.8 : 1), 0, 100);
      }
      if (Math.abs(d.mor) > 1e-9) for (const m of P) m.mo = clamp(m.mo + d.mor, 0, 100);
      if (Math.abs(d.sab) > 1e-9) {
        if (d.sab > 0 && S.sab >= 99.5) for (const m of P) m.sh = 100;          // «new shoes for everyone»
        else if (d.sab > 0) for (const m of P) m.sh = clamp(m.sh + d.sab, 0, 100);
        else { const mw = P.reduce((t, m) => t + m.wr, 0) / P.length; for (const m of P) m.sh = clamp(m.sh + d.sab * m.wr / mw, 0, 100); }
      }
      if (Math.abs(d.ped) > 1e-9) {
        const G = mag();
        if (d.ped > 0) G.flints += Math.round(d.ped);
        else { let k = Math.round(-d.ped); const t = Math.min(k, G.flints); G.flints -= t; k -= t;
          while (k > 0) { const m = M.reduce((a, b) => b.fl > a.fl ? b : a, M[0]); if (!m || m.fl <= 0) break; m.fl--; k--; } }
      }
    }
    A = agg();
    for (const k of KEYS) S[k] = A[k];
    W._agg = { fat: S.fat, mor: S.mor, sab: S.sab, ped: S.ped };
  }

  // ---------- the magasin ----------
  const stock = {
    get(k) { return k === 'bread' ? WS().stats.pa : mag()[k] || 0; },
    add(k, n = 1) {
      if (k === 'bread') WS().stats.pa = Math.max(0, WS().stats.pa + n);
      else { const G = mag(); G[k] = Math.max(0, (G[k] || 0) + n); }
      sync(); window.WORLD.save(); render(); return stock.get(k);
    },
    take(k, n = 1) { if (stock.get(k) < n) return false; stock.add(k, -n); return true; }
  };

  // ---------- the orders for one man ----------
  function say(t, ms = 5000) { if (IL()) IL().sayNow('biberon', t, ms); }
  const ACT = {
    shoes(i) { const m = men()[i]; if (!m || !stock.take('shoes')) return; m.sh = 100; m.mo = clamp(m.mo + 4, 0, 100); },
    flint(i) { const m = men()[i]; if (!m || mag().flints < 1) return; mag().flints--; m.fl++; },
    coat(i) { const m = men()[i]; if (!m || !stock.take('coats')) return; m.ct = 100; m.mo = clamp(m.mo + 3, 0, 100); },
    surgeon(i) {                                                              // to the hospital of the army: back in a few days, cured
      const m = men()[i], W = WS(); if (!m || !present(m)) return;
      m.w = W.day + (m.hp < 30 ? 4 : m.hp < 60 ? 3 : 2); m.du = ''; m.hosp = 1;
    },
    duty(i, d) {
      const M = men(), m = M[i]; if (!m || !present(m)) return;
      if (m.du === d) { m.du = ''; return; }
      const max = d === 'garde' ? MAX_GUARD : MAX_CORVEE;
      if (d && M.filter(q => q.du === d).length >= max) { say(d === 'garde' ? 'Ja hi ha prou homes de guàrdia, chasseur.' : 'Ja hi ha prou homes de corvea, chasseur.', 4000); return; }
      m.du = d;
    },
    cpl(i) {
      const M = men(), m = M[i]; if (!m || i === 0) return;
      if (m.cp) { m.cp = false; m.mo = clamp(m.mo - 10, 0, 100); return; }
      if (M.filter(q => q.cp).length >= MAX_CPL) { say('La companyia ja té els seus dos caporals. Per fer-ne un altre, cal desfer-ne un.', 5000); return; }
      if (!present(m)) return;
      m.cp = true; m.mo = clamp(m.mo + 12, 0, 100); for (const q of M) if (q !== m) q.mo = clamp(q.mo + 1, 0, 100);
    },
    allShoes() { for (const m of men().filter(present).sort((a, b) => a.sh - b.sh)) { if (m.sh >= 30 || !stock.take('shoes')) break; m.sh = 100; m.mo = clamp(m.mo + 4, 0, 100); } },
    allFlints() { for (const m of men().filter(present)) if (m.fl < 1 && mag().flints > 0) { mag().flints--; m.fl++; } }
  };

  // ---------- the passing of time: health, the hospital, the night's rest, the campaigns ----------
  let lastDay = null, lastHon = null, warnT = 0;
  const said = {};
  function tick(dt) {
    const W = WS(); if (!W) return;
    const M = men(), S = W.stats;
    if (lastDay === null) { lastDay = W.day; lastHon = W.honours.length; }
    if (W.day !== lastDay) {                                                  // a new day (or months after a mission)
      for (const m of M) if (m.hosp && present(m)) { m.hosp = 0; m.hp = Math.max(m.hp, 88); m.fa = Math.min(m.fa, 20); }
      for (const m of M) if (!present(m)) m.hosp = 1;
      lastDay = W.day;
    }
    if (W.honours.length !== lastHon) {                                        // a battle was won: its wear on the kit
      for (const m of M) if (present(m)) { const r = hash(m.n + W.honours.length); m.mu = clamp(m.mu - 8 - r * 12, 0, 100); m.ct = clamp(m.ct - 5 - r * 8, 0, 100); if (r > 0.6 && m.fl > 0) m.fl--; }
      for (const m of M) if (!present(m)) { m.hosp = 1; m.hp = Math.min(m.hp, 55); }
      lastHon = W.honours.length;
    }
    for (const m of M) if (present(m)) {
      if (m.fa > 90) m.hp -= 0.03 * dt; if (S.pa <= 0) m.hp -= 0.01 * dt; else if (m.fa < 40) m.hp += 0.004 * dt;
      if (m.ct < 25 && (window.level && level.rain)) m.hp -= 0.01 * dt;       // a worn coat in the rain
      m.hp = clamp(m.hp, 0, 100);
    }
    sync();
    // Biberon tells, now and then, what the company screen can mend
    warnT -= dt;
    if (warnT <= 0 && inWorld() && IL() && IL().state.t >= IL().state.busy && (!window.WORLD.feat || window.WORLD.feat('company'))) {   // the company screen awake (world.js, piece C)
      warnT = 25;
      const P = M.filter(present), t = IL().state.t, ok = k => !said[k] || t - said[k] > 240;
      const shoe = P.filter(m => m.sh < 20).sort((a, b) => a.sh - b.sh)[0], sick = P.filter(m => m.hp < 40)[0];
      if (shoe && ok('sh')) { said.sh = t; say(tr('Les sabates d\'en') + ' ' + short(shoe) + ' ' + tr('estan rebentades.') + ' ' + (stock.get('shoes') ? tr('Al magatzem n\'hi ha') + ' ' + stock.get('shoes') + ': ' + tr('dona-li\'n un parell a la companyia (P).') : tr('El magatzem no en té: la cantinera o les botigues de les viles en venen.')), 8000); }
      else if (sick && ok('hp')) { said.hp = t; say(tr('No es troba bé:') + ' ' + short(sick) + '. ' + tr('Envia\'l al cirurgià des de la companyia (P), o descansem.'), 8000); }
      else if (P.some(m => m.fl < 1) && ok('fl')) { said.fl = t; say(mag().flints ? 'Hi ha homes sense pedra de recanvi. Al magatzem en tenim: companyia (P).' : 'Hi ha homes sense pedra de recanvi, i el magatzem és buit.', 7000); }
    }
  }
  const short = m => m.n.replace(/ \(.*\)$/, '').replace(/, dit /, ' «').replace(/(«[^»]+)$/, '$1»');
  // A night's rest (bivouac.js, or a billet in a town): each man rests by his duty and his shelter.
  function rest(o) {
    const M = men(), W = WS();
    for (const m of M) {
      if (!present(m)) continue;
      const g = m.du === 'garde' || (o.guards && o.guards.includes(m)), c = m.du === 'corvee' || (o.corvee && o.corvee.includes(m));
      const to = o.town ? 0 : g ? 35 : c ? 22 : 12;
      m.fa = clamp(Math.min(m.fa, to + (100 - m.sh) * 0.05), 0, 100);
      m.mo = clamp(m.mo + (o.town ? 6 : 2) + (o.cooked ? 3 : 0) - (g ? 1 : 0), 0, 100);
      m.hp = clamp(m.hp + (o.cooked || o.town ? 5 : 1) - (m.ct < 30 && !o.town ? 3 : 0), 0, 100);
      if (!o.town) m.mu = clamp(m.mu + 2, 0, 100);                             // the evening's cleaning of the arms
    }
    W._agg = null; sync();
  }

  // ---------- the company screen (P) ----------
  const css = document.createElement('style');
  css.textContent = `
    #coPanel{position:fixed;inset:0;z-index:97;display:none;align-items:flex-start;justify-content:center;background:rgba(14,20,40,.5);overflow:auto;padding:24px 0}
    #coPanel.show{display:flex}
    #coPanel .cc{background:#fbf7ec;color:#2a2620;border:1px solid var(--line,#999);border-top:4px solid var(--chasseur,#2f6b3a);border-radius:4px;padding:20px 26px 18px;
      width:min(1520px,calc(100vw - 32px));box-sizing:border-box;box-shadow:0 18px 50px rgba(0,0,0,.35);margin:auto}
    #coPanel small.k{font:700 12px var(--glab,sans-serif);letter-spacing:.1em;text-transform:uppercase;color:var(--muted,#776)}
    #coPanel h3{font-family:var(--display,Georgia,serif);font-weight:400;font-size:2.1rem;line-height:1.05;color:var(--bleu,#1f3a78);margin:.2rem 0 .7rem}
    #coPanel .top{display:flex;gap:14px;flex-wrap:wrap;margin-bottom:12px}
    #coPanel .box{flex:1 1 300px;background:#efe6cc;border:1px solid #cdbb8d;border-radius:4px;padding:10px 14px;font:600 15px/1.6 var(--glab,sans-serif);color:#3a2a10}
    #coPanel .box b{font-size:1.15rem;color:#5b3a14} #coPanel .box .h{font:700 12px var(--glab,sans-serif);letter-spacing:.08em;text-transform:uppercase;color:#7b5a2a;display:block;margin-bottom:2px}
    #coPanel .box button{width:auto;padding:.28rem .8rem;font-size:.9rem;margin:4px 6px 0 0}
    #coPanel .ex{margin-bottom:10px} #coPanel .ex .eff{font:600 13.5px/1.5 var(--glab,sans-serif);color:#5b4a2a;background:#efe6cc;border:1px solid #cdbb8d;border-radius:4px;padding:8px 10px;margin:.2rem 0 .6rem}
    #coPanel .ex .hon{display:flex;flex-wrap:wrap;gap:6px;margin:.2rem 0 .6rem} #coPanel .ex .hon span{background:#2f6b3a;color:#f3e7c8;font:700 11px var(--glab,sans-serif);letter-spacing:.06em;text-transform:uppercase;padding:4px 8px;border-radius:3px}
    #coPanel table{width:100%;border-collapse:collapse;font:500 15px/1.25 var(--glab,sans-serif)}
    #coPanel th{font:700 11.5px var(--glab,sans-serif);letter-spacing:.07em;text-transform:uppercase;color:#7b6a48;text-align:left;padding:6px 6px;border-bottom:2px solid #cdbb8d;position:sticky;top:0;background:#fbf7ec}
    #coPanel td{padding:5px 5px;border-bottom:1px solid rgba(0,0,0,.08);vertical-align:middle}
    #coPanel tr.away td{opacity:.55} #coPanel tr.away td.nm,#coPanel tr.away td.st{opacity:1}
    #coPanel td.nm{font:600 16px var(--display,Georgia,serif);white-space:nowrap} #coPanel td.nm em{font:700 11px var(--glab,sans-serif);font-style:normal;letter-spacing:.06em;text-transform:uppercase;color:#2f6b3a;margin-left:6px}
    #coPanel td.st{font-size:13.5px;color:#5b4a2a;white-space:nowrap} #coPanel td.st.bad{color:#b3261e;font-weight:700}
    #coPanel .bar{display:inline-block;width:44px;height:8px;border-radius:4px;background:rgba(0,0,0,.12);overflow:hidden;vertical-align:middle;margin-right:6px}
    #coPanel .bar i{display:block;height:100%;border-radius:4px} #coPanel td.v{white-space:nowrap;font-size:13.5px;color:#3a2a10} #coPanel td.v.bad{color:#b3261e;font-weight:700}
    #coPanel .seg{display:inline-flex;border:1px solid #cdbb8d;border-radius:5px;overflow:hidden}
    #coPanel .seg button{width:auto;border:0;border-radius:0;background:transparent;color:#5b4a2a;padding:.28rem .55rem;font:600 13px var(--glab,sans-serif);cursor:pointer;margin:0}
    #coPanel .seg button.on{background:#2f6b3a;color:#f3e7c8}
    #coPanel .acts{white-space:nowrap} #coPanel .acts button{width:auto;padding:.26rem .46rem;font:600 13px var(--glab,sans-serif);margin:0 4px 0 0}
    #coPanel .acts button[disabled]{opacity:.35;cursor:default}
    #coPanel .row{display:flex;gap:.7rem;justify-content:space-between;align-items:center;flex-wrap:wrap;margin-top:12px}
    #coPanel .row small{font:600 13px var(--glab,sans-serif);color:#7b6a48} #coPanel .row button{width:auto;padding:.5rem 1.3rem;font-size:1rem}`;
  document.head.appendChild(css);
  const panel = document.createElement('div'); panel.id = 'coPanel'; panel.innerHTML = '<div class="cc"></div>';
  document.body.appendChild(panel);
  let extra = '';
  const isOpen = () => panel.classList.contains('show');
  function open(ex) {
    if (isOpen()) { close(); return; }
    extra = ex || ''; sync(); panel.classList.add('show'); render(); paused = true;
    if (window.SFX && SFX.click) SFX.click();
  }
  function close() { if (!isOpen()) return; panel.classList.remove('show'); paused = false; window.WORLD.save(); }
  const col = v => v >= 60 ? '#5c9a4b' : v >= 30 ? '#c9a227' : '#b3261e';
  const bar = (v, inv) => { const q = inv ? 100 - v : v; return '<span class="bar"><i style="width:' + clamp(v, 0, 100).toFixed(0) + '%;background:' + col(q) + '"></i></span>' + Math.round(v); };
  function render() {
    if (!isOpen()) return;
    const W = WS(), M = men(), A = agg(), G = mag(), nCpl = M.filter(m => m.cp).length;
    const rows = M.map((m, i) => {
      const here = present(m), stripes = m.v >= 6 ? ' ❮❮' : m.v >= 3 ? ' ❮' : '';
      const rank = i === 0 ? tr('sergent') : m.cp ? tr('caporal') : '';
      const st = !here ? tr('a l\'hospital') + ' · ' + (m.w - W.day) + ' ' + tr('dies') : m.hp < 45 ? tr('malalt') : m.fa > 80 ? tr('esgotat') : m.du === 'garde' ? tr('de guàrdia') : m.du === 'corvee' ? tr('de corvea') : tr('present');
      const dis = c => c ? ' disabled' : '';
      return '<tr class="' + (here ? '' : 'away') + '"><td class="nm">' + short(m) + '<span title="' + tr('galons d\'antiguitat') + '">' + stripes + '</span>' + (rank ? '<em>' + rank + '</em>' : '') + '</td>' +
        '<td class="st' + (here && m.hp < 45 ? ' bad' : '') + '">' + st + '</td>' +
        '<td class="v' + (m.sh < 25 ? ' bad' : '') + '">' + bar(m.sh) + '</td><td class="v">' + bar(m.ct) + '</td><td class="v' + (m.mu < 30 ? ' bad' : '') + '">' + bar(m.mu) + '</td>' +
        '<td class="v' + (m.fl < 1 ? ' bad' : '') + '">' + m.fl + '</td><td class="v' + (m.hp < 45 ? ' bad' : '') + '">' + bar(m.hp) + '</td><td class="v">' + bar(m.fa, true) + '</td><td class="v">' + bar(m.mo) + '</td>' +
        '<td><span class="seg">' + [['', '—'], ['garde', tr('Guàrdia')], ['corvee', tr('Corvea')]].map(([d, l]) => '<button type="button" data-c="duty" data-i="' + i + '" data-d="' + d + '" class="' + (m.du === d ? 'on' : '') + '"' + dis(!here) + '>' + l + '</button>').join('') + '</span></td>' +
        '<td class="acts"><button class="btn-sec" type="button" data-c="shoes" data-i="' + i + '"' + dis(!here || !G.shoes || m.sh >= 95) + ' title="' + tr('Un parell nou del magatzem') + '">' + tr('Sabates') + '</button>' +
        '<button class="btn-sec" type="button" data-c="flint" data-i="' + i + '"' + dis(!here || !G.flints) + '>' + tr('Pedra') + '</button>' +
        '<button class="btn-sec" type="button" data-c="coat" data-i="' + i + '"' + dis(!here || !G.coats || m.ct >= 95) + '>' + tr('Capot') + '</button>' +
        '<button class="btn-sec" type="button" data-c="surgeon" data-i="' + i + '"' + dis(!here) + '>' + tr('Cirurgià') + '</button>' +
        (i ? '<button class="btn-sec" type="button" data-c="cpl" data-i="' + i + '"' + dis(!m.cp && (!here || nCpl >= MAX_CPL)) + '>' + tr(m.cp ? 'Desfer caporal' : 'Caporal') + '</button>' : '') + '</td></tr>';
    }).join('');
    const worn = M.filter(m => present(m) && m.sh < 30).length;
    panel.querySelector('.cc').innerHTML =
      '<small class="k">' + tr('La companyia') + ' · ' + tr('dia') + ' ' + (W.day + 1) + '</small><h3>' + tr('La companyia del capità Le Jay') + '</h3>' +
      '<div class="top"><div class="box"><span class="h">' + tr('Magatzem de la companyia') + '</span>' + tr('Sabates') + ' <b>' + G.shoes + '</b> · ' + tr('Pedres') + ' <b>' + G.flints + '</b> · ' + tr('Capots') + ' <b>' + G.coats + '</b> · ' + tr('Pa') + ' <b>' + W.stats.pa + '</b> · ' + tr('Sous') + ' <b>' + W.stats.sous + '</b><br>' +
        '<button class="btn-sec" type="button" data-c="allShoes"' + (G.shoes && worn ? '' : ' disabled') + '>' + tr('Sabates a qui les té rebentades') + ' (' + worn + ')</button>' +
        '<button class="btn-sec" type="button" data-c="allFlints"' + (G.flints && M.some(m => present(m) && m.fl < 1) ? '' : ' disabled') + '>' + tr('Una pedra a qui no en té') + '</button></div>' +
        '<div class="box"><span class="h">' + tr('La companyia') + '</span>' + tr('Presents') + ' <b>' + A.present + '</b> / ' + A.n + ' · ' + tr('a l\'hospital') + ' <b>' + A.hospital + '</b> · ' + tr('malalts') + ' <b>' + Math.round(A.sick * A.present) + '</b><br>' +
        tr('Fatiga') + ' <b>' + Math.round(A.fat) + '</b> · ' + tr('Moral') + ' <b>' + Math.round(A.mor) + '</b> · ' + tr('Sabates') + ' <b>' + Math.round(A.sab) + '</b> · ' + tr('Pedres') + ' <b>' + Math.round(A.ped) + '</b></div></div>' +
      (extra ? '<div class="ex">' + extra + '</div>' : '') +
      '<table><tr><th>' + tr('Home') + '</th><th>' + tr('Estat') + '</th><th>' + tr('Sabates') + '</th><th>' + tr('Capot') + '</th><th>' + tr('Fusell') + '</th><th>' + tr('Pedres') + '</th><th>' + tr('Salut') + '</th><th>' + tr('Fatiga') + '</th><th>' + tr('Moral') + '</th><th>' + tr('Servei') + '</th><th>' + tr('Ordres') + '</th></tr>' + rows + '</table>' +
      '<div class="row"><small>' + tr('Guàrdia: vigila el camp de nit (descansa menys). Corvea: porta llenya i aigua al bivac. Al cirurgià: uns dies a l\'hospital, i torna curat.') + '</small><button class="btn-main" type="button" data-c="close">' + tr('Tancar') + ' (P)</button></div>';
  }
  panel.addEventListener('click', e => {
    const b = e.target.closest('[data-c]'); if (!b) { if (e.target === panel) close(); return; }
    if (b.disabled) return;
    const c = b.dataset.c, i = +b.dataset.i;
    if (c === 'close') { close(); return; }
    if (c === 'duty') ACT.duty(i, b.dataset.d); else if (ACT[c]) ACT[c](i);
    if (window.SFX && SFX.click) SFX.click();
    sync(); window.WORLD.save(); render();
  });
  addEventListener('keydown', e => {                                         // Esc closes it (P closes it through world.js)
    if (!isOpen()) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); }
  }, true);
  const _show = showScreen;
  showScreen = function (name) { if (name !== 'game') { panel.classList.remove('show'); } return _show.apply(this, arguments); };

  window.COMPANY = { men, agg, sync, tick, rest, stock, open, close, isOpen, act: ACT, present, short, render };
})();

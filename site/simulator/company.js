// 9e Simulator · web3d prototype: the company as people, in the open world of campaign chapter I (owner, 3 December
// 2026; docs/OPEN_WORLD_IMMERSION.md §2, phase 4; reworked 14 December 2026 at the owner's request: no guard or
// fatigue duty, a portrait and a record for each man, his kit piece by piece and conditions with real effects).
//
// Each man of the company has his own record, kit and state, kept in the world's save (localStorage «9e_world_v1», W.men):
//   the kit, 0 worn out … 100 new: sk shako, hb habit, ar waistcoat, ca breeches, po gaiters, sh shoes, ct greatcoat,
//   mx knapsack, mu musket; fl the flints in his pouch; hp health, fa fatigue, mo morale (0 … 100); cd his condition
//   ('' sound, 'refredat' a cold, 'febre' a fever, 'peus' sore feet, 'ferit' wounded) and cdd its days; cp corporal;
//   wr how fast he wears his shoes; and, as before, n his name, v his campaigns, w the day he leaves the hospital.
//   His age, home town and former trade (BIO) are fixed by his place in the roll.
// What the kit does: worn shoes tire a man more and give him sore feet; worn gaiters let the mud into the shoes, which
// then wear faster; a worn greatcoat lets the cold of the night and the rain in (a cold, then a fever); a worn knapsack
// weighs on the march; ragged clothes (shako, habit, waistcoat, breeches) lower his morale every day; a worn musket or
// no flint misfires in the missions (agg().mis, read by world.js). A sore-footed man tires faster; a cold or a fever
// eats his health until it passes or the surgeon sees him.
// The company's numbers of the world's HUD (W.stats fat, mor, sab, ped) are the aggregates of the men present (not in
// the hospital): the mean fatigue, morale and shoes, and every flint of the company (the men's and the magasin's).
// Whatever else changes W.stats (the march in world.js, the cantinière, the shops through WORLD.buy) is noticed here
// and shared out among the men; the wear of the march falls on the whole kit, most on the shoes and gaiters.
//
// The company stock («magasin», W.mag): spare shoes, flints and coats, and the bread (W.stats.pa); new gaiters come
// from the store of items.js. Repairs are paid in sous, man by man and piece by piece, in the «Adobar» tab of the
// tailor, the cobbler and the armourer (shops.js, through COMPANY.mend).
//
// The company screen (P): the roll at the left (portrait, name, condition, the worst of his kit); the chosen man at
// the right: his portrait and record, his health, fatigue and morale, a drawing of the soldier whose pieces take the
// colour of their state, and each piece with what can be done for it. The portraits are img/men/<surname>.webp
// (Louis, Biberon and Lefon too, framed from their talk portraits in img/av/lp); all face right, with the shako
// at one size and place and one grey ground (tools/men-portraits.py); without one, the drawn bust of journal.js.
// The texts are in Catalan; the English is in i18n/en.json.
(() => {
  'use strict';
  const tr = s => (typeof i18nTr === 'function' ? i18nTr(s) : s);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const WS = () => window.WORLD && window.WORLD.state();
  const IL = () => window.INTERLUDE;
  const inWorld = () => !!(window.level && level.walk === 'mon1' && screen === 'game');
  const MAX_CPL = 2;
  const KEYS = ['fat', 'mor', 'sab', 'ped'];

  // ---------- the record of each man (by his place in the roll of world.js MEN): age, home town, former trade ----------
  const BIO = [[34, 'Charleville', 'armer'], [24, 'Marsella', 'mosso de cuina'], [22, 'Reims', 'aprenent de fuster'], [24, 'Sedan', 'teixidor de llana'],
    [30, 'Mézières', 'ferrer'], [19, 'Givet', 'barquer del Mosa'], [35, 'Couvin', 'carboner'], [22, 'Charleville', 'clavetaire'], [28, 'Rocroi', 'pagès'],
    [25, 'Avesnes', 'pastor'], [40, 'Dinant', 'calderer'], [21, 'Namur', 'adober'], [27, 'Bouillon', 'forner'], [20, 'Philippeville', 'mosso de pagès'],
    [33, 'Maubeuge', 'picapedrer'], [24, 'Lille', 'teixidor'], [29, 'Rethel', 'sabater'], [18, 'Revin', 'aprenent de paleta'], [31, 'Bordeus', 'mariner'],
    [37, 'Vouziers', 'mestre d\'escola']];
  const AV = { 0: 'img/men/louis.webp', 1: 'img/men/biberon.webp', 2: 'img/men/lefon.webp' };
  const slug = n => n.replace(/ \(.*\)$/, '').split(' ').pop().normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const photo = (m, i) => AV[i] || 'img/men/' + slug(m.n) + '.webp';

  // ---------- the kit: the pieces, who mends them and the price of a full mend (in sous, scaled by the wear) ----------
  const PIECES = [
    { k: 'sk', n: 'Shako', g: 'm', t: 'tailor', p: 4, d: 'Baixa la moral.' },
    { k: 'hb', n: 'Habit', g: 'm', t: 'tailor', p: 6, d: 'Baixa la moral.' },
    { k: 'ar', n: 'Armilla', g: 'f', t: 'tailor', p: 3, d: 'Baixa la moral.' },
    { k: 'ca', n: 'Calces', g: 'fp', t: 'tailor', p: 3, d: 'Baixen la moral.' },
    { k: 'po', n: 'Polaines', g: 'fp', t: 'tailor', p: 2, d: 'El fang entra a les sabates i les gasta més de pressa.', give: 'gaiters' },
    { k: 'sh', n: 'Sabates', g: 'fp', t: 'cobbler', p: 4, d: 'Cansen més i fan nafres als peus.', give: 'shoes' },
    { k: 'ct', n: 'Capot', g: 'm', t: 'tailor', p: 6, d: 'Deixa passar el fred i la pluja, i porta refredats i febres.', give: 'coats' },
    { k: 'mx', n: 'Motxilla', g: 'f', t: 'cobbler', p: 3, d: 'Pesa i cansa a la marxa.' },
    { k: 'mu', n: 'Fusell', g: 'm', t: 'armourer', p: 6, d: 'Falla més trets a les missions.' }
  ];
  const PK = Object.fromEntries(PIECES.map(q => [q.k, q]));
  const TRADE = { tailor: 'el sastre', cobbler: 'el sabater', armourer: 'l\'armer' };
  const mendCost = (m, k) => Math.max(1, Math.round((100 - m[k]) / 100 * PK[k].p));
  const MENDTO = 85;                                                         // a mend makes a piece good, not new
  const COND = { '': ['Sa', ''], refredat: ['Refredat', 'Perd salut cada dia. Amb un bon capot i un sostre, se li passa.'], febre: ['Febre', 'Perd molta salut cada dia. Necessita el cirurgià.'],
    peus: ['Peus nafrats', 'Es cansa molt més marxant. Amb unes bones sabates es curen.'], ferit: ['Ferit', 'És a l\'hospital. El cirurgià d\'una vila el pot curar abans.'] };

  // ---------- the men and the magasin, migrated from older saves ----------
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0) / 4294967296; };
  function men() {
    const W = WS(); if (!W) return [];
    const M = window.WORLD.men ? window.WORLD.men() : W.men || [];
    if (W.menV !== 3) migrate(W, M);
    if (W.ofV !== 1 || M.some(m => !m.of)) apprentice(W, M);
    return M;
  }

  // ---------- the trades (owner, 27 December 2026: «els nivells tindria sentit que anessin per soldat») ----------
  // Each man has his own skill at each work of the camp (m.of, in hours worked at it) and at each exercise of the drill (in
  // points): what he did before the war gives him his start, and he learns by working (camp.js).
  const HOURS_L = [0, 6, 18, 40, 80], DRILL_L = [0, 3, 8, 16, 28], EXER = { car: 1, tir: 1, esc: 1 };
  const START = { 0: { arm: 4 }, 1: { cuina: 3 }, 2: { cur: 3, par: 2 }, 3: { cus: 3 }, 4: { arm: 3 }, 5: { par: 2 }, 6: { par: 3 }, 7: { sab: 2, arm: 2 }, 8: { cuina: 2, par: 2 }, 9: { cus: 2, cuina: 2 },
    10: { arm: 2, cuina: 2 }, 11: { sab: 3 }, 12: { cuina: 3 }, 13: { par: 2 }, 14: { par: 2 }, 15: { cus: 3 }, 16: { sab: 4 }, 17: { par: 2 }, 18: { cus: 2 }, 19: { cur: 2, esc: 2 } };
  const steps = k => EXER[k] ? DRILL_L : HOURS_L;
  const skill = (m, k) => steps(k).filter(v => ((m.of && m.of[k]) || 0) >= v).length;
  // a man gains n (hours or points) in k; true when he reaches the next level
  function teach(m, k, n) { const a = skill(m, k); m.of[k] = +((m.of[k] || 0) + n).toFixed(3); return skill(m, k) > a; }
  function apprentice(W, M) {
    M.forEach((m, i) => { if (m.of) return; m.of = {}; const b = START[i] || {}; for (const k in b) m.of[k] = steps(k)[b[k] - 1];
      for (const k of ['cus', 'sab', 'arm', 'cuina', 'par']) if (!m.of[k]) m.of[k] = Math.round(hash(m.n + 'of' + k) * 4); });
    const O = W.ofV === 1 ? null : W.craft;                                   // what the company knew before each man had his own (26 December 2026)
    if (O) { for (const k of ['cus', 'sab', 'arm', 'cuina']) { const l = DRILL_L.filter(v => (O[k] || 0) >= v).length; if (l > 1) for (const m of M.slice().sort((a, b) => b.of[k] - a.of[k]).slice(0, 2)) m.of[k] = Math.max(m.of[k], HOURS_L[l - 1]); }
      for (const k in EXER) if (O[k]) for (const m of M) m.of[k] = Math.max(m.of[k] || 0, O[k]); delete W.craft; }
    W.ofV = 1;
  }
  function migrate(W, M) {
    const S = W.stats;
    let left = W.menV === 2 ? 0 : Math.max(0, Math.round(S.ped));
    M.forEach((m, i) => {
      const r = k => hash(m.n + k) * 2 - 1;                                  // a fixed spread for each man
      if (m.sh == null) m.sh = clamp(Math.round(S.sab + r('sh') * 15), 5, 100);
      if (m.ct == null) m.ct = clamp(Math.round(72 + r('ct') * 15), 20, 100);
      if (m.mu == null) m.mu = clamp(Math.round(82 + r('mu') * 12), 30, 100);
      for (const k of ['sk', 'hb', 'ar', 'ca']) if (m[k] == null) m[k] = clamp(Math.round(74 + r(k) * 16), 30, 100);
      if (m.po == null) m.po = clamp(Math.round(m.sh + 8 + r('po') * 12), 10, 100);
      if (m.mx == null) m.mx = clamp(Math.round(78 + r('mx') * 14), 30, 100);
      if (m.hp == null) m.hp = m.w > W.day ? 50 : clamp(Math.round(90 + r('hp') * 8), 40, 100);
      if (m.fa == null) m.fa = clamp(Math.round(S.fat + r('fa') * 8), 0, 100);
      if (m.mo == null) m.mo = clamp(Math.round(S.mor + r('mo') * 10), 0, 100);
      if (m.cp == null) m.cp = i === 8;                                       // Nicolas Bonnet, «m'han fet caporal» (his letter home)
      if (m.wr == null) m.wr = +(0.8 + hash(m.n + 'wr') * 0.4).toFixed(2);
      if (m.fl == null) m.fl = 0;
      if (m.cd == null) { m.cd = m.w > W.day ? 'ferit' : ''; m.cdd = 0; }
      delete m.du;                                                            // the guard and the fatigue duty are gone (owner, 14 December 2026)
    });
    for (let round = 0; round < 2; round++) for (const m of M) if (left > 0 && m.fl < 2) { m.fl++; left--; }
    W.mag = Object.assign({ shoes: 4, flints: 0, coats: 0 }, W.mag || {});
    W.mag.flints += left;
    W.menV = 3; W._agg = null;
  }
  const mag = () => { const W = WS(); if (!W.mag) W.mag = { shoes: 4, flints: 0, coats: 0 }; return W.mag; };
  const present = m => !(m.w > WS().day);
  const rags = m => (m.sk + m.hb + m.ar + m.ca) / 4;
  const worst = m => PIECES.reduce((a, q) => m[q.k] < m[a.k] ? q : a, PIECES[0]);

  // ---------- the aggregates ----------
  function agg() {
    const W = WS(), M = men(), P = M.filter(present), n = Math.max(1, P.length), mean = k => P.reduce((t, m) => t + m[k], 0) / n;
    const bad = P.filter(m => m.mu < 30 || m.fl < 1).length / n;
    return { fat: mean('fa'), mor: mean('mo'), sab: mean('sh'), ped: M.reduce((t, m) => t + m.fl, 0) + mag().flints, pa: W.stats.pa,
      n: M.length, present: P.length, hospital: M.length - P.length, sick: P.filter(m => m.hp < 45 || m.cd === 'febre').length / n,
      badShoes: P.filter(m => m.sh < 25).length / n, musket: mean('mu'), mis: Math.min(0.2, bad * 0.35 + (100 - mean('mu')) / 100 * 0.08) };
  }
  // Shares out among the men what changed W.stats since the last sync, then writes the aggregates back.
  function sync() {
    const W = WS(); if (!W) return; const M = men(), S = W.stats, P = M.filter(present);
    let A = W._agg;
    if (A && P.length) {
      const d = {}; for (const k of KEYS) d[k] = S[k] - A[k];
      if (Math.abs(d.fat) > 1e-9) {
        if (d.fat > 0) {                                                      // the march tires most the badly shod, the sore-footed, the ill and the heavy-laden
          const w = P.map(m => (1 + (100 - m.sh) / 200 + (100 - m.mx) / 400) * (m.cd === 'peus' ? 1.35 : 1) * (m.hp < 45 || m.cd === 'febre' ? 1.2 : 1)), mw = w.reduce((a, b) => a + b, 0) / w.length;
          P.forEach((m, i) => { m.fa = clamp(m.fa + d.fat * w[i] / mw, 0, 100); });
        } else for (const m of P) m.fa = clamp(m.fa + d.fat, 0, 100);
      }
      if (Math.abs(d.mor) > 1e-9) for (const m of P) m.mo = clamp(m.mo + d.mor, 0, 100);
      if (Math.abs(d.sab) > 1e-9) {
        if (d.sab > 0 && S.sab >= 99.5) for (const m of P) m.sh = 100;          // «new shoes for everyone»
        else if (d.sab > 0) for (const m of P) m.sh = clamp(m.sh + d.sab, 0, 100);
        else {                                                                // the wear of the march: the shoes (faster without gaiters), and a little of all the kit
          const mw = P.reduce((t, m) => t + m.wr, 0) / P.length;
          for (const m of P) {
            const w = -d.sab * m.wr / mw;
            m.sh = clamp(m.sh - w * (1 + (100 - m.po) / 150), 0, 100); m.po = clamp(m.po - w * 0.6, 0, 100); m.ca = clamp(m.ca - w * 0.25, 0, 100);
            m.hb = clamp(m.hb - w * 0.12, 0, 100); m.ar = clamp(m.ar - w * 0.1, 0, 100); m.mx = clamp(m.mx - w * 0.15, 0, 100);
            m.sk = clamp(m.sk - w * 0.08, 0, 100); m.ct = clamp(m.ct - w * 0.1, 0, 100);
          }
        }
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
  const IT = () => window.ITEMS;
  const spare = k => k === 'gaiters' ? (IT() && IT().count ? IT().count('gaiters') : 0) : stock.get(k);
  const takeSpare = k => k === 'gaiters' ? !!(IT() && IT().take && IT().take('gaiters')) : stock.take(k);

  // ---------- the orders for one man ----------
  // Biberon's line; what the player can press goes under it as an interface hint (world.js's quiet line), never in his mouth
  function say(t, ms = 5000, hint) { if (IL()) IL().sayNow('biberon', t, ms); if (hint && window.WORLD && WORLD.toast) WORLD.toast(tr(hint), ms); }
  const ACT = {
    give(i, k) {                                                              // a new piece from the magasin (shoes, greatcoat, gaiters)
      const m = men()[i], q = PK[k]; if (!m || !q || !q.give || !present(m) || !takeSpare(q.give)) return;
      m[k] = 100; m.mo = clamp(m.mo + 4, 0, 100);
    },
    shoes(i) { ACT.give(i, 'sh'); }, coat(i) { ACT.give(i, 'ct'); },
    flint(i) { const m = men()[i]; if (!m || mag().flints < 1) return; mag().flints--; m.fl++; },
    surgeon(i) {                                                              // to the hospital of the army: back in a few days, cured
      const m = men()[i], W = WS(); if (!m || !present(m)) return;
      m.w = W.day + (m.cd === 'febre' || m.hp < 30 ? 4 : m.hp < 60 ? 3 : 2); m.hosp = 1;
    },
    cpl(i) {
      const M = men(), m = M[i]; if (!m || i === 0) return;
      if (m.cp) { m.cp = false; m.mo = clamp(m.mo - 10, 0, 100); return; }
      if (M.filter(q => q.cp).length >= MAX_CPL) { say('Ja tenim dos caporals. Per fer-ne un altre, primer cal treure els galons a un dels dos.', 5000); return; }
      if (!present(m)) return;
      m.cp = true; m.mo = clamp(m.mo + 12, 0, 100); for (const q of M) if (q !== m) q.mo = clamp(q.mo + 1, 0, 100);
    },
    allShoes() { for (const m of men().filter(present).sort((a, b) => a.sh - b.sh)) { if (m.sh >= 30 || !stock.take('shoes')) break; m.sh = 100; m.mo = clamp(m.mo + 4, 0, 100); } },
    allFlints() { for (const m of men().filter(present)) if (m.fl < 1 && mag().flints > 0) { mag().flints--; m.fl++; } }
  };
  // The mends of the shops (shops.js «Adobar»): one piece of one man, or a whole trade's pieces for everyone.
  function mend(i, k) { const m = men()[i]; if (!m || !PK[k]) return false; m[k] = Math.max(m[k], MENDTO); m.mo = clamp(m.mo + 1, 0, 100); sync(); window.WORLD.save(); return true; }
  function mendAll(keys, by) { for (const m of men().filter(present)) for (const k of keys) m[k] = clamp(m[k] + by, 0, Math.max(m[k], MENDTO)); sync(); window.WORLD.save(); }
  // What a trade could mend in the company: [{ i, m, k, price }], the worst first.
  function needs(trade) {
    const L = [];
    men().forEach((m, i) => { if (present(m)) for (const q of PIECES) if (q.t === trade && m[q.k] < 70) L.push({ i, m, k: q.k, n: q.n, v: m[q.k], price: mendCost(m, q.k) }); });
    return L.sort((a, b) => a.v - b.v);
  }
  // The surgeon of a town treats the conditions of the men present (shops.js).
  function treat(kinds) { let n = 0; for (const m of men().filter(present)) if (kinds.includes(m.cd)) { m.cd = ''; m.cdd = 0; m.hp = clamp(m.hp + 15, 0, 100); n++; } sync(); window.WORLD.save(); return n; }
  const ill = kinds => men().filter(m => present(m) && kinds.includes(m.cd)).length;

  // ---------- the passing of time: health, conditions, the hospital, the night's rest, the campaigns ----------
  let lastDay = null, lastHon = null, warnT = 0;
  const said = {};
  const rnd = (m, s) => hash(m.n + s + WS().day);
  function newDay(M) {
    for (const m of M) {
      if (!present(m)) continue;
      const r = rnd(m, 'cd');
      if (rags(m) < 35) m.mo = clamp(m.mo - 3, 0, 100);                    // in rags
      m.cdd = (m.cdd || 0) + 1;
      if (m.cd === 'refredat') { m.hp = clamp(m.hp - 3, 0, 100); if (m.ct < 30 && r < 0.18) { m.cd = 'febre'; m.cdd = 0; } else if (m.cdd >= 3 && r > 0.4) { m.cd = ''; m.cdd = 0; } }
      else if (m.cd === 'febre') { m.hp = clamp(m.hp - 6, 0, 100); if (m.cdd >= 4 && r < 0.3) { m.cd = 'refredat'; m.cdd = 0; } }
      else if (m.cd === 'peus') { if (m.sh >= 50 && m.cdd >= 2) { m.cd = ''; m.cdd = 0; } }
      else if (m.cd === '' && m.sh < 20 && r < 0.3) { m.cd = 'peus'; m.cdd = 0; }
    }
  }
  function tick(dt) {
    const W = WS(); if (!W) return;
    const M = men(), S = W.stats;
    if (lastDay === null) { lastDay = W.day; lastHon = W.honours.length; }
    if (W.day !== lastDay) {                                                  // a new day (or months after a mission)
      for (const m of M) if (m.hosp && present(m)) { m.hosp = 0; m.hp = Math.max(m.hp, 88); m.fa = Math.min(m.fa, 20); m.cd = ''; m.cdd = 0; }
      for (const m of M) if (!present(m)) m.hosp = 1;
      newDay(M);
      lastDay = W.day;
    }
    if (W.honours.length !== lastHon) {                                        // a battle was won: its wear on the kit
      for (const m of M) if (present(m)) { const r = hash(m.n + W.honours.length); m.mu = clamp(m.mu - 8 - r * 12, 0, 100); m.ct = clamp(m.ct - 5 - r * 8, 0, 100);
        m.hb = clamp(m.hb - 4 - r * 8, 0, 100); m.ca = clamp(m.ca - 3 - r * 6, 0, 100); m.sk = clamp(m.sk - 2 - r * 6, 0, 100); if (r > 0.6 && m.fl > 0) m.fl--; }
      for (const m of M) if (!present(m)) { m.hosp = 1; m.hp = Math.min(m.hp, 55); m.cd = 'ferit'; m.cdd = 0; }
      lastHon = W.honours.length;
    }
    for (const m of M) if (present(m)) {
      if (m.fa > 90) m.hp -= 0.03 * dt; if (S.pa <= 0) m.hp -= 0.01 * dt; else if (m.fa < 40 && !m.cd) m.hp += 0.004 * dt;
      if (window.level && level.rain && m.ct < 30) { m.hp -= 0.01 * dt; if (!m.cd && hash(m.n + Math.floor((IL() ? IL().state.t : 0) / 60)) < 0.0005 * dt) { m.cd = 'refredat'; m.cdd = 0; } }
      m.hp = clamp(m.hp, 0, 100);
    }
    sync();
    // Biberon tells, now and then, what the company screen can mend
    warnT -= dt;
    if (warnT <= 0 && inWorld() && IL() && IL().state.t >= IL().state.busy && (!window.WORLD.feat || window.WORLD.feat('company'))) {   // the company screen awake (world.js, piece C)
      warnT = 25;
      const P = M.filter(present), t = IL().state.t, ok = k => !said[k] || t - said[k] > 240;
      const shoe = P.filter(m => m.sh < 20).sort((a, b) => a.sh - b.sh)[0], sick = P.filter(m => m.hp < 40 || m.cd === 'febre')[0];
      if (shoe && ok('sh')) { said.sh = t; say(tr('Les sabates d\'en {man} estan rebentades.').replace('{man}', short(shoe)) + ' ' + (stock.get('shoes') ? tr('Al magatzem en tenim {n}: li\'n podem donar un parell.').replace('{n}', stock.get('shoes')) : tr('Al magatzem no en queden: la cantinera i les botigues de les viles en venen.')), 8000, stock.get('shoes') ? 'Dona-li sabates des de la Companyia (P).' : null); }
      else if (sick && ok('hp')) { said.hp = t; say(tr('En {man} no es troba bé. L\'hauríem d\'enviar al cirurgià, o deixar-lo descansar.').replace('{man}', short(sick)), 8000, 'Envia\'l al cirurgià des de la Companyia (P).'); }
      else if (P.some(m => m.fl < 1) && ok('fl')) { said.fl = t; say(mag().flints ? 'Hi ha homes sense pedra. Al magatzem en tenim.' : 'Hi ha homes sense pedra, i al magatzem no en queda cap.', 7000, mag().flints ? 'Dona\'ls pedres des de la Companyia (P).' : null); }
      else if (P.some(m => rags(m) < 35) && ok('rg')) { said.rg = t; say('Alguns homes van esparracats i estan de mal humor. El sastre d\'una vila els pot adobar la roba.', 7000); }
    }
  }
  // «Terry, dit Biberon» → Terry «Biberon» (English: Terry “Biberon”)
  const short = m => { const n = m.n.replace(/ \(.*\)$/, ''), k = n.indexOf(', dit '), en = typeof I18N !== 'undefined' && I18N.lang && I18N.lang !== 'ca';
    return k < 0 ? n : n.slice(0, k) + (en ? ' “' : ' «') + n.slice(k + 6) + (en ? '”' : '»'); };
  // A night's rest (bivouac.js): the sentries (bivouac.js picks them) rest less; a worn
  // greatcoat in the open gives a cold.
  function rest(o) {
    const M = men(), W = WS(), wet = !!(window.level && level.rain);
    for (const m of M) {
      if (!present(m)) continue;
      const g = o.guards && o.guards.includes(m), c = o.corvee && o.corvee.includes(m);
      const to = g ? 35 : c ? 22 : 12;
      m.fa = clamp(Math.min(m.fa, to + (100 - m.sh) * 0.05 + (m.cd === 'peus' ? 10 : 0)), 0, 100);
      m.mo = clamp(m.mo + 2 + (o.cooked ? 3 : 0) - (g ? 1 : 0), 0, 100);
      m.hp = clamp(m.hp + (o.cooked ? 5 : 1) - (m.ct < 30 ? 3 : 0), 0, 100);
      m.mu = clamp(m.mu + 2, 0, 100);                             // the evening's cleaning of the arms
      const r = rnd(m, 'nt');
      if (!m.cd && m.ct < 35 && r < (wet ? 0.35 : 0.18) * (1 - m.ct / 50)) { m.cd = 'refredat'; m.cdd = 0; }
    }
    W._agg = null; sync();
  }

  // ---------- the company screen (P) ----------
  const css = document.createElement('style');
  css.textContent = `
    #coPanel{position:fixed;inset:0;z-index:97;display:none;align-items:flex-start;justify-content:center;background:rgba(14,20,40,.5);overflow:auto;padding:24px 0}
    #coPanel.show{display:flex}
    #coPanel .cc{background:#fbf7ec;color:#2a2620;border:1px solid var(--line,#999);border-top:4px solid var(--chasseur,#2f6b3a);border-radius:4px;padding:20px 26px 18px;
      width:min(1440px,calc(100vw - 32px));box-sizing:border-box;box-shadow:0 18px 50px rgba(0,0,0,.35);margin:auto}
    #coPanel small.k{font:700 12px var(--glab,sans-serif);letter-spacing:.1em;text-transform:uppercase;color:var(--muted,#776)}
    #coPanel h3{font-family:var(--display,Georgia,serif);font-weight:400;font-size:2.1rem;line-height:1.05;color:var(--bleu,#1f3a78);margin:.2rem 0 .7rem}
    #coPanel .top{display:flex;gap:14px;flex-wrap:wrap;margin-bottom:12px}
    #coPanel .box{flex:1 1 300px;background:#efe6cc;border:1px solid #cdbb8d;border-radius:4px;padding:10px 14px;font:600 15px/1.6 var(--glab,sans-serif);color:#3a2a10}
    #coPanel .box b{font-size:1.15rem;color:#5b3a14} #coPanel .box .h{font:700 12px var(--glab,sans-serif);letter-spacing:.08em;text-transform:uppercase;color:#7b5a2a;display:block;margin-bottom:2px}
    #coPanel .box button{width:auto;padding:.28rem .8rem;font-size:.9rem;margin:4px 6px 0 0}
    #coPanel .ex{margin-bottom:10px} #coPanel .ex .eff{font:600 13.5px/1.5 var(--glab,sans-serif);color:#5b4a2a;background:#efe6cc;border:1px solid #cdbb8d;border-radius:4px;padding:8px 10px;margin:.2rem 0 .6rem}
    #coPanel .ex .hon{display:flex;flex-wrap:wrap;gap:6px;margin:.2rem 0 .6rem} #coPanel .ex .hon span{background:#2f6b3a;color:#f3e7c8;font:700 11px var(--glab,sans-serif);letter-spacing:.06em;text-transform:uppercase;padding:4px 8px;border-radius:3px}
    #coPanel .body{display:grid;grid-template-columns:minmax(330px,400px) 1fr;gap:16px;align-items:start}
    #coPanel .roll{max-height:calc(100vh - 290px);min-height:300px;overflow:auto;border:1px solid var(--gce,#cdbb8d);border-radius:12px;background:var(--gc,#efe6cc)}
    #coPanel .mr{display:grid;grid-template-columns:46px 1fr auto;gap:10px;align-items:center;padding:6px 10px;border-bottom:1px solid var(--grule,rgba(0,0,0,.08));cursor:pointer}
    #coPanel .mr:hover{background:var(--gch,rgba(0,0,0,.05))} #coPanel .mr.on{background:var(--gch,rgba(47,107,58,.15));box-shadow:inset 4px 0 0 var(--ga,#2f6b3a)}
    #coPanel .mr.away{opacity:.6}
    #coPanel .ph{width:46px;height:46px;border-radius:50%;overflow:hidden;background:#9aa3a8;border:1px solid var(--gce,#cdbb8d);flex:none}
    #coPanel .ph img,#coPanel .ph svg{width:100%;height:100%;object-fit:cover;object-position:50% 20%;display:block}
    #coPanel .mr .nm{font:600 15.5px/1.15 var(--ghead,Georgia,serif);color:var(--gt,#2a2620)} #coPanel .mr .nm em{font:700 10.5px var(--glab,sans-serif);font-style:normal;letter-spacing:.06em;text-transform:uppercase;color:var(--chasseur,#2f6b3a);margin-left:6px}
    #coPanel .mr .sub{font:600 12px var(--glab,sans-serif);color:var(--gtm,#776);margin-top:2px}
    #coPanel .mr .sub.bad{color:var(--gredt,#b3261e)}
    #coPanel .dots{display:flex;gap:3px} #coPanel .dots i{width:9px;height:9px;border-radius:50%;display:block}
    #coPanel .card2{border:1px solid var(--gce,#cdbb8d);border-radius:14px;background:var(--gc,#efe6cc);padding:14px 18px}
    #coPanel .who{display:grid;grid-template-columns:150px 1fr;gap:16px;align-items:start}
    #coPanel .who .big{width:150px;height:150px;border-radius:14px;overflow:hidden;background:#9aa3a8;border:1px solid var(--gce,#cdbb8d)}
    #coPanel .who .big img,#coPanel .who .big svg{width:100%;height:100%;object-fit:cover;object-position:50% 25%;display:block}
    #coPanel .who h4{font:italic 600 28px/1.05 var(--ghead,Georgia,serif);color:var(--ga,#1f3a78);margin:0 0 4px} #coPanel .who h4 em{font:700 12px var(--glab,sans-serif);font-style:normal;letter-spacing:.08em;text-transform:uppercase;color:var(--chasseur,#2f6b3a);margin-left:8px;vertical-align:middle}
    #coPanel .who .bio{font:600 14px/1.5 var(--glab,sans-serif);color:var(--gtm,#5b4a2a)}
    #coPanel .cond{display:inline-block;margin:8px 0 4px;padding:4px 10px;border-radius:8px;font:700 13px var(--glab,sans-serif);background:rgba(92,154,75,.2);color:var(--gt,#2a2620)}
    #coPanel .cond.bad{background:rgba(179,38,30,.22)} #coPanel .cond small{font-weight:600;margin-left:6px;color:var(--gtm,#5b4a2a)}
    #coPanel .stats3{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:6px;font:700 12px var(--glab,sans-serif);letter-spacing:.06em;text-transform:uppercase;color:var(--gtm,#776)}
    #coPanel .stats3 b{display:block;font:700 18px var(--glab,sans-serif);color:var(--gt,#2a2620);letter-spacing:0;text-transform:none}
    #coPanel .bar{display:block;height:8px;border-radius:4px;background:var(--gtrack,rgba(0,0,0,.12));overflow:hidden;margin-top:3px}
    #coPanel .bar i{display:block;height:100%;border-radius:4px}
    #coPanel .kit{display:grid;grid-template-columns:200px 1fr;gap:18px;margin-top:14px;align-items:start}
    #coPanel .kit svg.fig{width:200px;height:auto;display:block} #coPanel .kit svg.fig [data-p]{cursor:pointer} #coPanel .kit svg.fig [data-p]:hover{filter:brightness(1.18)}
    #coPanel .pl{display:flex;flex-direction:column;gap:4px}
    #coPanel .pr{display:grid;grid-template-columns:92px 120px 1fr;gap:10px;align-items:center;padding:5px 8px;border-radius:8px;font:600 14px var(--glab,sans-serif);color:var(--gt,#2a2620);cursor:pointer}
    #coPanel .pr:hover{background:var(--gch,rgba(0,0,0,.05))} #coPanel .pr.on{background:var(--gch,rgba(47,107,58,.15))}
    #coPanel .pr .st{font-size:12.5px;color:var(--gtm,#5b4a2a)} #coPanel .pr .st.bad{color:var(--gredt,#b3261e);font-weight:700}
    #coPanel .pd{margin-top:10px;padding:10px 12px;border-radius:10px;border:1px solid var(--gce,#cdbb8d);font:600 13.5px/1.5 var(--glab,sans-serif);color:var(--gt,#3a2a10)}
    #coPanel .pd button,#coPanel .orders button{width:auto;padding:.3rem .8rem;font:600 13.5px var(--glab,sans-serif);margin:6px 6px 0 0}
    #coPanel .pd button[disabled],#coPanel .orders button[disabled]{opacity:.35;cursor:default}
    #coPanel .orders{margin-top:10px}
    #coPanel .of{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:10px;font:600 13px var(--glab,sans-serif);color:var(--gt,#2a2620)} #coPanel .of>span:first-child{font:700 12px var(--glab,sans-serif);letter-spacing:.06em;text-transform:uppercase;color:var(--gtm,#776);margin-right:4px}
    #coPanel .row{display:flex;gap:.7rem;justify-content:space-between;align-items:center;flex-wrap:wrap;margin-top:12px}
    #coPanel .row small{font:600 13px var(--glab,sans-serif);color:#7b6a48} #coPanel .row button{width:auto;padding:.5rem 1.3rem;font-size:1rem}`;
  document.head.appendChild(css);
  const panel = document.createElement('div'); panel.id = 'coPanel'; panel.innerHTML = '<div class="cc"></div>';
  document.body.appendChild(panel);
  let extra = '', sel = 3, selP = 'sh';
  const isOpen = () => panel.classList.contains('show');
  function open(ex) {
    if (isOpen()) { close(); return; }
    extra = ex || ''; sync(); panel.classList.add('show'); render();               // menus do not pause (owner, 21 Dec 2026)
    if (window.SFX && SFX.click) SFX.click();
  }
  function close() { if (!isOpen()) return; panel.classList.remove('show'); window.WORLD.save(); }
  const col = v => v >= 60 ? '#5c9a4b' : v >= 30 ? '#c9a227' : '#b3261e';
  const bar = (v, inv) => '<span class="bar"><i style="width:' + clamp(v, 0, 100).toFixed(0) + '%;background:' + col(inv ? 100 - v : v) + '"></i></span>';
  // the state of a piece, in the piece's gender and number (good, used, worn, falling apart / in rags)
  const WORDS = { m: ['bo', 'usat', 'gastat', 'fet malbé', 'esparracat'], f: ['bona', 'usada', 'gastada', 'feta malbé', 'esparracada'], fp: ['bones', 'usades', 'gastades', 'fetes malbé', 'esparracades'] };
  const word = (k, v) => { const w = WORDS[(PK[k] && PK[k].g) || 'm']; return tr(v >= 80 ? w[0] : v >= 60 ? w[1] : v >= 30 ? w[2] : k === 'sh' ? 'rebentades' : k === 'mu' || k === 'mx' ? w[3] : w[4]); };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const fallback = (m, i) => window.JOURNAL && JOURNAL.portrait ? JOURNAL.portrait('soldier', 0, i) : '';
  const pic = (m, i) => '<img src="' + photo(m, i) + '" alt="" onerror="this.outerHTML=this.dataset.f" data-f="' + esc(fallback(m, i)) + '">';
  // the soldier, front view: the owner's approved line drawing of the designed chasseur (16 December 2026), split into
  // the kit's pieces by tools/kit-line.py. Each piece's area is filled with the colour of its state under the drawing's
  // lines; it lightens under the pointer, and the chosen piece is ringed in gold.
  let KIT = null;
  fetch('img/kit/chasseur.json').then(r => r.json()).then(j => { KIT = j; if (isOpen()) render(); }).catch(() => {});
  function figure(m) {
    if (!KIT) return '<svg class="fig" viewBox="0 0 400 784"></svg>';
    const W = KIT.w, H = KIT.h, K = ['mx', 'ct', 'ca', 'po', 'sh', 'hb', 'ar', 'sk', 'mu'];
    return '<svg class="fig" viewBox="0 0 ' + W + ' ' + (H + 40) + '">' +
      K.map(k => '<path data-p="' + k + '" d="' + KIT.pieces[k] + '" fill="' + col(m[k]) + '"><title>' + tr(PK[k].n) + ' · ' + Math.round(m[k]) + '</title></path>').join('') +
      '<image href="img/kit/chasseur-line.webp" width="' + W + '" height="' + H + '" pointer-events="none"/>' +
      (KIT.pieces[selP] ? '<path d="' + KIT.pieces[selP] + '" fill="none" stroke="#f3d36b" stroke-width="6" stroke-linejoin="round" pointer-events="none"/>' : '') +
      '<text x="14" y="' + (H + 30) + '" font-size="24" font-weight="700" fill="currentColor">' + tr('pedres') + ' ' + m.fl + '</text></svg>';
  }
  function render() {
    if (!isOpen()) return;
    const W = WS(), M = men(), A = agg(), G = mag(), nCpl = M.filter(m => m.cp).length;
    sel = clamp(sel, 0, M.length - 1);
    const roll = M.map((m, i) => {
      const here = present(m), rank = i === 0 ? tr('sergent-major') : m.cp ? tr('caporal') : '', w = worst(m), stripes = m.v >= 6 ? ' ❮❮' : m.v >= 3 ? ' ❮' : '';
      const st = !here ? tr('a l\'hospital') + ' · ' + (m.w - W.day) + ' ' + tr('dies') : m.cd ? tr(COND[m.cd][0]) : m.fa > 80 ? tr('esgotat') : m[w.k] < 30 ? tr(w.n) + ' ' + word(w.k, m[w.k]) : tr('a punt');
      const bad = !here || m.cd || m.fa > 80 || m[w.k] < 30;
      return '<div class="mr' + (i === sel ? ' on' : '') + (here ? '' : ' away') + '" data-c="sel" data-i="' + i + '"><div class="ph">' + pic(m, i) + '</div>' +
        '<div><div class="nm">' + esc(short(m)) + '<span title="' + tr('galons d\'antiguitat') + '">' + stripes + '</span>' + (rank ? '<em>' + rank + '</em>' : '') + '</div><div class="sub' + (bad ? ' bad' : '') + '">' + st + '</div></div>' +
        '<div class="dots" title="' + tr('Salut · Fatiga · Moral') + '"><i style="background:' + col(m.hp) + '"></i><i style="background:' + col(100 - m.fa) + '"></i><i style="background:' + col(m.mo) + '"></i></div></div>';
    }).join('');
    const m = M[sel], here = present(m), b = BIO[sel] || [25, '', ''], rank = sel === 0 ? tr('sergent-major') : m.cp ? tr('caporal') : '';
    const q = PK[selP] || { k: 'fl', n: 'Pedres' }, c = COND[m.cd || ''];
    const plist = PIECES.map(p => '<div class="pr' + (p.k === selP ? ' on' : '') + '" data-c="piece" data-p="' + p.k + '"><span>' + tr(p.n) + '</span>' + bar(m[p.k]) +
      '<span class="st' + (m[p.k] < 30 ? ' bad' : '') + '">' + word(p.k, m[p.k]) + ' · ' + Math.round(m[p.k]) + '</span></div>').join('') +
      '<div class="pr' + (selP === 'fl' ? ' on' : '') + '" data-c="piece" data-p="fl"><span>' + tr('Pedres') + '</span><span>' + m.fl + '</span><span class="st' + (m.fl < 1 ? ' bad' : '') + '">' + (m.fl < 1 ? tr('sense pedra: el fusell no dispara') : tr('a la cartutxera')) + '</span></div>';
    const sp = q.give ? spare(q.give) : 0;
    const detail = q.k === 'fl'
      ? '<b>' + tr('Pedres') + '</b>: ' + m.fl + '. ' + tr('Cada home en porta una o dues. Sense pedra, el fusell no dispara. L\'armer en ven.') +
        '<br><button class="btn-sec" type="button" data-c="flint"' + (here && G.flints ? '' : ' disabled') + '>' + tr('Una pedra del magatzem') + ' (' + G.flints + ')</button>'
      : '<b>' + tr(q.n) + '</b>: ' + word(q.k, m[q.k]) + ' (' + Math.round(m[q.k]) + '). ' + (m[q.k] < 60 ? tr(q.d) + ' ' : '') +
        (m[q.k] < MENDTO ? tr('Ho adoba') + ' ' + tr(TRADE[q.t]) + ' ' + tr('d\'una vila') + ': ' + mendCost(m, q.k) + ' sous.' : tr('En bon estat.')) +
        (q.give ? '<br><button class="btn-sec" type="button" data-c="give" data-p="' + q.k + '"' + (here && sp && m[q.k] < 95 ? '' : ' disabled') + '>' + tr('Una peça nova del magatzem') + ' (' + sp + ')</button>' : '');
    const card = '<div class="card2"><div class="who"><div class="big">' + pic(m, sel) + '</div><div>' +
      '<h4>' + esc(short(m)) + (rank ? '<em>' + rank + '</em>' : '') + '</h4>' +
      '<div class="bio">' + b[0] + ' ' + tr('anys') + ' · ' + tr('nascut a') + ' ' + tr(b[1]) + ' · ' + tr('abans') + ' ' + tr(b[2]) + ' · ' + m.v + ' ' + tr(m.v === 1 ? 'campanya' : 'campanyes') + '</div>' +
      '<div class="cond' + (m.cd || !here ? ' bad' : '') + '">' + (!here ? tr('A l\'hospital') + ' · ' + tr('torna d\'aquí a') + ' ' + (m.w - W.day) + ' ' + tr('dies') : tr(c[0])) + (c[1] && here ? '<small>' + tr(c[1]) + '</small>' : '') + '</div>' +
      '<div class="stats3"><div>' + tr('Salut') + '<b>' + Math.round(m.hp) + '</b>' + bar(m.hp) + '</div><div>' + tr('Fatiga') + '<b>' + Math.round(m.fa) + '</b>' + bar(m.fa, true) + '</div><div>' + tr('Moral') + '<b>' + Math.round(m.mo) + '</b>' + bar(m.mo) + '</div></div>' +
      (window.CAMP3D ? '<div class="of"><span>' + tr('Oficis') + '</span>' + CAMP3D.badges(m) + '</div>' : '') +
      '<div class="orders"><button class="btn-sec" type="button" data-c="surgeon"' + (here ? '' : ' disabled') + '>' + tr('Al cirurgià de l\'exèrcit') + '</button>' +
      (sel ? '<button class="btn-sec" type="button" data-c="cpl"' + (!m.cp && (!here || nCpl >= MAX_CPL) ? ' disabled' : '') + '>' + tr(m.cp ? 'Treure-li els galons' : 'Fer-lo caporal') + '</button>' : '') + '</div></div></div>' +
      '<div class="kit">' + figure(m) + '<div><div class="pl">' + plist + '</div><div class="pd">' + detail + '</div></div></div></div>';
    const worn = M.filter(q2 => present(q2) && q2.sh < 30).length;
    panel.querySelector('.cc').innerHTML =
      '<small class="k">' + tr('La companyia') + ' · ' + tr('dia') + ' ' + (W.day + 1) + '</small><h3>' + tr('La companyia del capità Le Jay') + '</h3>' +
      '<div class="top"><div class="box"><span class="h">' + tr('Magatzem de la companyia') + '</span>' + tr('Sabates') + ' <b>' + G.shoes + '</b> · ' + tr('Polaines') + ' <b>' + spare('gaiters') + '</b> · ' + tr('Capots') + ' <b>' + G.coats + '</b> · ' + tr('Pedres') + ' <b>' + G.flints + '</b> · ' + tr('Pa') + ' <b>' + W.stats.pa + '</b> · ' + tr('Sous') + ' <b>' + W.stats.sous + '</b><br>' +
        '<button class="btn-sec" type="button" data-c="allShoes"' + (G.shoes && worn ? '' : ' disabled') + '>' + tr('Sabates a qui les té rebentades') + ' (' + worn + ')</button>' +
        '<button class="btn-sec" type="button" data-c="allFlints"' + (G.flints && M.some(q2 => present(q2) && q2.fl < 1) ? '' : ' disabled') + '>' + tr('Una pedra a qui no en té') + '</button></div>' +
        '<div class="box"><span class="h">' + tr('La companyia') + '</span>' + tr('Presents') + ' <b>' + A.present + '</b> / ' + A.n + ' · ' + tr('a l\'hospital') + ' <b>' + A.hospital + '</b> · ' + tr('malalts') + ' <b>' + Math.round(A.sick * A.present) + '</b><br>' +
        tr('Fatiga') + ' <b>' + Math.round(A.fat) + '</b> · ' + tr('Moral') + ' <b>' + Math.round(A.mor) + '</b> · ' + tr('Sabates') + ' <b>' + Math.round(A.sab) + '</b> · ' + tr('Trets fallits') + ' <b>' + Math.round(A.mis * 100) + ' %</b></div></div>' +
      (extra ? '<div class="ex">' + extra + '</div>' : '') +
      '<div class="body"><div class="roll">' + roll + '</div>' + card + '</div>' +
      '<div class="row"><small>' + tr('Tria un home i una peça de l\'equip. Les peces noves surten del magatzem. Per adobar-les, cal pagar el sastre, el sabater o l\'armer d\'una vila (pestanya Adobar). Si envies un home al cirurgià de l\'exèrcit, torna curat al cap d\'uns dies.') + '</small><button class="btn-main" type="button" data-c="close">' + tr('Tancar') + ' (P)</button></div>';
  }
  panel.addEventListener('click', e => {
    const b = e.target.closest('[data-c],[data-p]'); if (!b) { if (e.target === panel) close(); return; }
    if (b.disabled) return;
    const c = b.dataset.c;
    if (c === 'close') { close(); return; }
    if (c === 'sel') { sel = +b.dataset.i; render(); return; }
    if (!c || c === 'piece') { selP = b.dataset.p; render(); return; }
    if (c === 'give') ACT.give(sel, b.dataset.p); else if (c === 'allShoes' || c === 'allFlints') ACT[c](); else if (ACT[c]) ACT[c](sel);
    if (window.SFX && SFX.click) SFX.click();
    sync(); window.WORLD.save(); render();
  });
  addEventListener('keydown', e => {                                         // Esc closes it (P closes it through world.js); ↑ ↓ choose the man
    if (!isOpen()) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); e.stopImmediatePropagation(); sel = clamp(sel + (e.key === 'ArrowUp' ? -1 : 1), 0, men().length - 1); render(); }
  }, true);
  const _show = showScreen;
  showScreen = function (name) { if (name !== 'game') { panel.classList.remove('show'); } return _show.apply(this, arguments); };

  window.COMPANY = { men, agg, sync, tick, rest, stock, open, close, isOpen, act: ACT, present, short, render, mend, mendAll, needs, treat, ill, PIECES, photo, BIO, skill, teach, steps };
})();

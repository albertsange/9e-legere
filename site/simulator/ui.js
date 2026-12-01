// 9e Simulator · web3d prototype: the order interface with the layout of the 3D port's glass interface (owner
// 2026-11-25, docs/OWNER_RULES.md) and the web game's paper look (owner 2026-11-30).
// Top left the unit card; top right the level and its objectives (the web's own panel); bottom left the rose, which
// shows only what the unit's state allows, with a key for each place; bottom centre the board with every other order
// at once (split buttons: left part à gauche, right part à droite, the middle the centre); the reason line over the
// board; bottom right the round minimap with the compass as its gold ring and Centrar above it.
// Every button goes through the web's own order path (fire, the preventive and executive voices, the tutorial locks
// and highlights, the orders' avail rules): the interface changes, the game does not.
(() => {
  'use strict';
  const O = id => ORDER_BY_ID[id];
  const PACE_KEYS = ['ordinari', 'accelerat', 'carrega'];
  const css = `
  #c{background:transparent}
  #controls{position:fixed!important;left:0;right:0;top:0;bottom:0;height:auto!important;background:none!important;border:0!important;box-shadow:none!important;pointer-events:none;display:block!important;padding:0!important}
  #controls>*{pointer-events:auto}
  #controls::before,#controls::after{display:none!important}
  #unit{display:none!important}
  #compass{display:none!important}
  .p3{background:var(--sheet);border:1px solid var(--line);border-radius:10px;box-shadow:0 6px 18px rgba(27,34,51,.18),0 1px 0 rgba(255,255,255,.6) inset;color:var(--ink);font-family:var(--body)}
  .p3 h4{margin:0 0 6px;font:600 12px/1 var(--label);letter-spacing:.08em;color:var(--bleu);text-transform:uppercase;display:flex;justify-content:space-between;border-bottom:1px solid var(--line);padding-bottom:5px}
  #ucard{position:fixed!important;left:14px;top:14px;width:auto;min-width:220px;padding:10px 12px!important;margin:0!important;z-index:6;background:var(--sheet)!important;border:1px solid var(--line)!important;border-top:3px solid var(--bleu)!important;border-radius:10px!important;box-shadow:0 6px 18px rgba(27,34,51,.18)!important}
  #rose3{position:fixed;left:16px;bottom:16px;width:236px;height:236px;border-radius:50%;z-index:6;user-select:none}
  #rose3 .disc{position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle at 50% 45%,#fffdf6 0,var(--sheet) 55%,#efe9da 100%);border:1px solid var(--line);box-shadow:0 6px 18px rgba(27,34,51,.22)}
  #rose3 .disc::after{content:"";position:absolute;inset:14px;border-radius:50%;border:1px dashed rgba(27,34,51,.16)}
  #rose3 .rimTxt{position:absolute;left:0;right:0;top:-2px;text-align:center;font:600 10px var(--label);letter-spacing:.1em;color:var(--muted)}
  .chip3{position:absolute;width:66px;height:52px;margin:-26px 0 0 -33px;border-radius:12px;border:1px solid var(--line);background:#fff;color:var(--ink);font:600 10.5px/1.05 var(--label);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;cursor:pointer;padding:2px;box-shadow:0 1px 2px rgba(27,34,51,.12)}
  .chip3 svg{width:20px;height:20px}
  .chip3 kbd,.bt3 kbd,.ctr3 kbd{position:absolute;top:2px;right:4px;font:600 9px var(--label);color:var(--muted)}
  .chip3:hover:not(:disabled),.bt3:hover:not(:disabled){border-color:var(--bleu);background:#f3f5fb}
  .chip3:disabled,.bt3:disabled,.seg3:disabled{opacity:.36;cursor:default}
  .chip3.sel,.bt3.sel,.seg3.sel{background:var(--chasseur);color:#fff;border-color:var(--chasseur)}
  .hl3{animation:hl3 1.1s ease-in-out infinite;border-color:var(--chasseur)!important}
  @keyframes hl3{0%,100%{box-shadow:0 0 0 0 rgba(47,107,70,.0)}50%{box-shadow:0 0 0 4px rgba(47,107,70,.45)}}
  .ctr3{position:absolute;left:50%;top:50%;width:78px;height:78px;margin:-39px 0 0 -39px;border-radius:50%;border:2px solid var(--line);background:#fff;font:700 12px/1.05 var(--label);letter-spacing:.06em;color:var(--ink);cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px}
  .ctr3.halte{border-color:var(--ecarlate);color:var(--ecarlate);background:#fff7f6;font-size:14px}
  .ctr3.garde{border-color:#c79a2b;color:#7a5d14;background:#fffaf0}
  .ctr3:disabled{opacity:.4;cursor:default}
  .pace3{position:absolute;width:62px;height:26px;margin:-13px 0 0 -31px;border-radius:13px;border:1px solid var(--line);background:#fff;font:600 10px var(--label);color:var(--muted);cursor:pointer;display:none}
  #rose3:hover .pace3.on,.pace3.cur.on{display:block}
  .pace3.cur{color:#fff;background:var(--bleu);border-color:var(--bleu)}
  #board3{position:fixed;left:50%;transform:translateX(-50%) scale(var(--bs,1));transform-origin:50% 100%;bottom:16px;display:flex;gap:12px;z-index:6;padding:8px 10px;align-items:flex-start}
  #board3 .grp+.grp{border-left:1px solid var(--line);padding-left:12px}
  #board3 .grp{display:flex;flex-direction:column;gap:5px}
  #board3 .row{display:flex;gap:5px}
  .bt3,.sp3{position:relative;height:30px;width:104px;border-radius:7px;border:1px solid var(--line);background:#fff;color:var(--ink);font:600 10.5px/1 var(--label);letter-spacing:.02em;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:4px;padding:0 5px;white-space:nowrap}
  .sp3.wide{width:213px}
  .bt3 svg,.seg3 svg{width:14px;height:14px;flex:none}
  .sp3{padding:0;overflow:hidden;cursor:default}
  .sp3 .lab{position:absolute;left:0;right:0;top:3px;text-align:center;font:600 9px var(--label);color:var(--muted);pointer-events:none}
  .seg3{flex:1;height:100%;border:0;border-left:1px solid var(--line);background:transparent;cursor:pointer;font:600 9px var(--label);color:var(--ink);padding:9px 2px 0;display:flex;align-items:center;justify-content:center}
  .seg3:first-of-type{border-left:0}
  .seg3:hover:not(:disabled){background:#f3f5fb}
  .bt3.feu{color:#fff;background:var(--ecarlate);border-color:var(--ecarlate);font-size:13px}
  .bt3.feu:disabled{background:#fff;color:var(--ecarlate)}
  #reason3{position:fixed;left:50%;transform:translateX(-50%);z-index:6;padding:5px 12px;font:italic 13px var(--body);color:var(--ink);max-width:70vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:none}
  #reason3 b{font-style:normal;color:var(--bleu)}
  #reason3 i{color:var(--ecarlate)}
  #mapctl{position:fixed!important;right:18px;bottom:18px;left:auto!important;top:auto!important;width:214px!important;height:214px!important;z-index:6;padding:0!important;background:none!important;border:0!important;box-shadow:none!important}
  #mapctl .mmbox{position:absolute!important;inset:0;width:214px!important;height:214px!important;border-radius:50%!important;overflow:hidden;border:0!important;box-shadow:0 6px 18px rgba(27,34,51,.25)!important;background:var(--sheet)!important}
  #mini{position:absolute!important;left:50%!important;top:50%!important;transform:translate(-50%,-50%);width:300px!important;height:auto!important}
  #mapctl .mmb{display:none!important}
  #ring3{position:absolute;inset:-7px;border-radius:50%;pointer-events:none}
  #ring3.hl3{box-shadow:0 0 0 4px rgba(47,107,70,.5)}
  #ring3 svg{width:100%;height:100%}
  #ringHit3{position:absolute;inset:-9px;border-radius:50%;cursor:pointer;-webkit-mask:radial-gradient(circle,transparent 105px,#000 106px);mask:radial-gradient(circle,transparent 105px,#000 106px)}
  #ctrBtn3{position:fixed;right:70px;bottom:244px;z-index:6;height:30px;padding:0 12px;border-radius:15px;border:1px solid var(--bleu);background:var(--bleu);color:#fff;font:600 11px var(--label);letter-spacing:.06em;cursor:pointer;display:flex;align-items:center;gap:6px}
  #ctrBtn3 kbd{font:600 9px var(--label);opacity:.75}
  #sndBtn3{position:fixed;right:20px;bottom:244px;z-index:6;width:30px;height:30px;border-radius:50%;border:1px solid var(--line);background:var(--sheet);cursor:pointer;display:flex;align-items:center;justify-content:center;color:var(--ink)}
  #sndBtn3 svg{width:16px;height:16px}
  #fireBox{bottom:auto!important;top:auto!important}
  #reac{left:268px!important;bottom:22px!important;top:auto!important;right:auto!important;max-width:420px}
  #keys3{position:fixed;inset:0;z-index:40;background:rgba(27,34,51,.35);display:none;align-items:center;justify-content:center}
  #keys3 .p3{padding:16px 20px;max-width:520px;font-size:14px}
  #keys3 dl{display:grid;grid-template-columns:auto 1fr;gap:4px 14px;margin:0}
  #keys3 dt{font:600 12px var(--label);color:var(--bleu)}
  body.hud3off #rose3,body.hud3off #board3,body.hud3off #reason3,body.hud3off #ucard,body.hud3off #mapctl,body.hud3off #ctrBtn3,body.hud3off #sndBtn3,body.hud3off #goal{display:none!important}
  body.map3off #mapctl,body.map3off #ctrBtn3,body.map3off #sndBtn3{display:none!important}

  #rose3 .chip3,#rose3 .ctr3,#rose3 .pace3,#board3 .bt3,#board3 .seg3{background:#fff!important;color:var(--ink)!important;box-shadow:0 1px 2px rgba(27,34,51,.12)!important;text-transform:none}
  #board3 .seg3{background:transparent!important;box-shadow:none!important}
  #rose3 .chip3,#board3 .bt3{border:1px solid var(--line)!important}
  #rose3 .chip3:hover:not(:disabled),#board3 .bt3:hover:not(:disabled),#board3 .seg3:hover:not(:disabled),#rose3 .ctr3:hover:not(:disabled){background:#eef1f8!important;border-color:var(--bleu)!important}
  #rose3 .sel,#board3 .sel{background:var(--chasseur)!important;color:#fff!important}
  #rose3 .ctr3.halte{background:#fff7f6!important;color:var(--ecarlate)!important;border:2px solid var(--ecarlate)!important}
  #rose3 .ctr3.garde{background:#fffaf0!important;color:#7a5d14!important;border:2px solid #c79a2b!important}
  #rose3 .ctr3.repos{border:2px solid var(--line)!important}
  #rose3 .pace3.cur{background:var(--bleu)!important;color:#fff!important}
  #board3 .bt3.feu:not(:disabled){background:var(--ecarlate)!important;color:#fff!important;border-color:var(--ecarlate)!important}
  #board3 .bt3.feu{color:var(--ecarlate)!important}
  #rose3 button:disabled,#board3 button:disabled{opacity:.36!important}
  #rose3 .chip3{width:62px;height:48px;margin:-24px 0 0 -31px}

  /* the web game's own "#controls button" rule (index.html) outranks the classes above; these restate the glass
     interface's type, padding, radius and display so the labels stay inside their buttons */
  #controls .chip3,#controls .bt3,#controls .seg3,#controls .ctr3,#controls .pace3,#controls #ctrBtn3,#controls #sndBtn3{justify-content:center;letter-spacing:0}
  #controls .chip3{font:600 10px/1.05 var(--label);padding:2px;gap:2px;border-radius:12px;display:flex;white-space:normal;text-align:center}
  #controls .bt3{font:600 10.5px/1.05 var(--label);letter-spacing:.02em;padding:0 5px;gap:4px;border-radius:7px;display:flex;white-space:normal;text-align:center}
  #controls .bt3.feu{font-size:13px}
  #controls .seg3{font:600 9px var(--label);padding:9px 2px 0;gap:0;border-radius:0}
  #controls .ctr3{font:700 12px/1.05 var(--label);letter-spacing:.06em;padding:2px;gap:2px;border-radius:50%;display:flex;white-space:normal;text-align:center}
  #controls .ctr3.halte{font-size:14px}
  #controls .pace3{font:600 10px var(--label);padding:0;border-radius:13px;display:none}
  #controls #rose3:hover .pace3.on,#controls .pace3.cur.on{display:flex}
  #controls #ctrBtn3{font:600 11px var(--label);letter-spacing:.06em;padding:0 12px;gap:6px;border-radius:15px}
  #controls #sndBtn3{padding:0;border-radius:50%;display:flex}
    `;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  // the 3D view takes the whole window: the interface floats over it
  viewH = () => window.innerHeight;

  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
  const controls = document.getElementById('controls');
  const rose = el('div'); rose.id = 'rose3'; rose.appendChild(el('div', 'disc')); controls.appendChild(rose);
  const board = el('div', 'p3'); board.id = 'board3'; controls.appendChild(board);
  const reason = el('div', 'p3'); reason.id = 'reason3'; controls.appendChild(reason);
  const keys = el('div'); keys.id = 'keys3'; document.body.appendChild(keys);
  keys.innerHTML = '<div class="p3"><h4>Tecles</h4><dl>' + [
    ['Q W E', 'la fila de dalt de la rosa (oblics, Par peloton, En avant / Recte)'], ['A D', 'els costats de la rosa (Flanc, Conversion, Par file)'],
    ['S X', 'la part de baix de la rosa (En arrière, Demi-tour, Tournez)'], ['Espai', 'Halte'], ['G · R', 'Garde à vous · Repos'],
    ['1 2 3', 'pas ordinaire · accéléré · de charge'], ['F', 'la cadena de foc: Apprêtez, Joue, Feu! (o Avancez! / Reculez!)'],
    ['V', 'Centrar la càmera a la unitat'], ['M', 'minimapa'], ['H', 'amagar la interfície'], ['← →', 'girar el mapa'],
    ['↑ ↓ · botó dret', 'inclinar la càmera'], ['Roda', 'zoom'], ['?', 'aquesta llista'], ['Esc', 'menú']
  ].map(([k, t]) => '<dt>' + k + '</dt><dd>' + t + '</dd>').join('') + '</dl></div>';
  keys.onclick = () => { keys.style.display = 'none'; };

  // ---- state of an order (the web's renderUnitControls rules) ----
  const vis = o => !!o && (!o.k || tutUnlocked(o.k)) && (!o.lvl || !!(level && level[o.lvl]));
  const cmdsOf = (o, arg) => arg !== undefined && arg !== null && o.cmdsS ? o.cmdsS[String(arg)] : o.cmds;
  let LOCK = false, HL = [];
  function state(o, arg) {
    const a = o.avail(arg), ok = a === true, sel = !!(o.selected && o.selected(arg));
    return { ok, sel, why: ok ? '' : a, dis: !ok || !!pendingCmd || LOCK, hl: ok && (cmdsOf(o, arg) || []).some(c => HL.includes(c)) };
  }
  function press(o, arg) {
    if (!o) return;
    if (o === HALTE) { if (tutLocked() || (pendingCmd && pendingCmd.o === HALTE)) return; pendingCmd = null; fire(HALTE); return; }
    if (o.pk) return skPickOpen(o, arg);
    if (o.pick) return rlPickOpen();
    fire(o, arg);
  }
  const why = (o, arg, s) => '<b>' + orderTitle(o, arg) + '</b>' + (s.ok ? '' : ' — <i>' + s.why + '</i>');
  function hover(btn, fn) { btn.addEventListener('mouseenter', () => { reason.innerHTML = fn(); reason.style.display = 'block'; }); btn.addEventListener('mouseleave', () => { reason.style.display = 'none'; }); }
  const ITEMS = [];          // every live button: {b, o, arg}
  function bind(b, o, arg) { ITEMS.push({ b, o, arg }); b.onclick = () => press(o, arg); hover(b, () => why(o, arg, state(o, arg))); return b; }

  // ---- the rose: what the unit's state allows now (OrderPanel._rose_layout) ----
  const CHIP_R = 84;
  function roseLayout() {
    const chips = []; let centre;
    const halte = { kind: 'halte', o: HALTE, cap: co.haltReq ? 'Halte…' : 'Halte', key: 'Espai', icon: 'halt' };
    if (co.state === 'marxa') {
      centre = halte;
      if (co.mode !== 'enrere') {
        chips.push({ key: 'Q', o: O('MA-07'), arg: -1, cap: 'Oblique', icon: 'obLeft', a: -45 }, { key: 'E', o: O('MA-07'), arg: 1, cap: 'Oblique', icon: 'obRight', a: 45 });
        if (co.mode === 'oblic') chips.push({ key: 'W', o: O('MA-01'), cap: 'Recte', icon: 'forward', a: 0 });
        else if (formationName() === 'columna') chips.push({ key: 'A', o: O('CD-01'), arg: -1, cap: 'Par file', icon: 'snakeL', a: 270 }, { key: 'D', o: O('CD-01'), arg: 1, cap: 'Par file', icon: 'snakeR', a: 90 });
        else chips.push({ key: 'A', o: O('WH-02'), arg: -1, cap: 'Conversion', icon: 'wheelL', a: 270 }, { key: 'D', o: O('WH-02'), arg: 1, cap: 'Conversion', icon: 'wheelR', a: 90 },
          { key: 'S', o: O('WH-03'), arg: -1, cap: 'Tournez', icon: 'left', a: 225 }, { key: 'X', o: O('WH-03'), arg: 1, cap: 'Tournez', icon: 'right', a: 135 });
      }
    } else if (co.state === 'conv') {
      centre = halte; chips.push({ key: 'W', o: O('MA-01'), cap: 'Avant', icon: 'forward', a: 0 });
    } else {
      chips.push({ key: 'W', o: O('MA-01'), cap: 'Avant', icon: 'forward', a: 0 }, { key: 'D', o: O('FD-04'), arg: 1, cap: 'Flanc', icon: 'right', a: 90 },
        { key: 'X', o: O('FD-05'), cap: 'Demi-tour', icon: 'uturn', a: 157 }, { key: 'S', o: O('MA-02'), cap: 'Arrière', icon: 'back', a: 203 },
        { key: 'A', o: O('FD-04'), arg: -1, cap: 'Flanc', icon: 'left', a: 270 });
      if (formationName() !== 'columna') chips.push({ key: 'Q', o: O('WH-01'), arg: -1, cap: 'Par peloton', icon: 'wheelL', a: -45 }, { key: 'E', o: O('WH-01'), arg: 1, cap: 'Par peloton', icon: 'wheelR', a: 45 });
      centre = co.atencio ? { kind: 'repos', o: O('FD-03'), cap: 'Repos', key: 'R', icon: 'rest' } : { kind: 'garde', o: O('FD-02'), cap: 'Garde à vous', key: 'G', icon: 'attention' };
    }
    return { chips: chips.filter(c => vis(c.o)), centre: centre && (centre.o === HALTE ? (vis(HALTE) || !HALTE.k ? centre : null) : vis(centre.o) ? centre : null), rim: co.state === 'marxa' && co.mode !== 'enrere' && vis(O('MA-04')) };
  }
  let roseSig = '', ROSE = { chips: [], centre: null };
  function buildRose(L) {
    for (const n of [...rose.querySelectorAll('.chip3,.ctr3,.pace3')]) n.remove();
    for (let i = ITEMS.length - 1; i >= 0; i--) if (ITEMS[i].rose) ITEMS.splice(i, 1);
    const cx = 118, cy = 118;
    for (const c of L.chips) {
      const a = c.a * Math.PI / 180, b = el('button', 'chip3', (ICONS[c.icon] || '') + '<span>' + c.cap + '</span><kbd>' + c.key + '</kbd>');
      b.style.left = (cx + Math.sin(a) * CHIP_R) + 'px'; b.style.top = (cy - Math.cos(a) * CHIP_R) + 'px';
      rose.appendChild(b); bind(b, c.o, c.arg); ITEMS[ITEMS.length - 1].rose = true; c.b = b;
    }
    if (L.centre) {
      const c = L.centre, b = el('button', 'ctr3 ' + c.kind, (ICONS[c.icon] || '') + '<span>' + c.cap + '</span><kbd>' + c.key + '</kbd>');
      rose.appendChild(b); bind(b, c.o, undefined); ITEMS[ITEMS.length - 1].rose = true; c.b = b;
    }
    if (L.rim) {                                            // the pace as the rose's rim: the current pace shows, all three on hover
      const pc = O('MA-04'), opts = pc.options || PACE_KEYS.map(k => [k, k]);
      opts.forEach(([v, lab], i) => {
        const a = (-30 + i * 30) * Math.PI / 180 + Math.PI, b = el('button', 'pace3 on', lab + ' <kbd>' + (PACE_KEYS.indexOf(v) + 1) + '</kbd>');
        b.style.left = (cx + Math.sin(a) * 128) + 'px'; b.style.top = (cy - Math.cos(a) * 128) + 'px'; b.dataset.pace = v;
        rose.appendChild(b); bind(b, pc, v); ITEMS[ITEMS.length - 1].rose = true;
      });
    }
    ROSE = L;
  }

  // ---- the board: every other order at once (OrderPanel._board_defs) ----
  const B = (id, arg, cap, icon) => ({ t: 'b', id, arg, cap, icon });
  const SP = (cap, icon, parts) => ({ t: 'sp', cap, icon, parts });
  const GROUPS = [
    { id: 'form', name: 'Formacions', rows: [[B('CD-05', undefined, 'En bataille', 'batR'), B('CD-06', undefined, 'Contremarche', 'counter')], [B('WH-04', undefined, 'En ligne', 'ligne'), B('SR-01', undefined, 'Serrez rangs', 'align')],
      [SP('Alignement', 'align', [['CD-03', -1], ['CD-03', 1]])], [B('SK-09', undefined, 'Ralliement', 'drum'), B('SK-10', undefined, 'Formez le peloton', 'move')]] },
    { id: 'arm', name: 'Mosquet', rows: [[B('MD-01', undefined, 'Portez', 'musket'), B('MD-02', undefined, 'Reposez', 'rest')], [B('LS-01', undefined, 'Chargez', 'load'), B('MD-10', undefined, 'Croisez', 'bayonet')],
      [B('FI-01', undefined, 'Apprêtez', 'aim'), SP('Joue', 'aim', [['FI-02', -1], ['FI-02', undefined], ['FI-02', 1]])], [B('FI-03', undefined, 'Redressez', 'back'), { t: 'feu', id: 'FI-04', cap: 'Feu!', key: 'F' }]] },
    { id: 'tir', name: 'Tiradors', rows: [[SP('En tirailleurs', 'skirm', [['SK-01', -1], ['SK-02', undefined], ['SK-01', 1]]), B('SK-07', undefined, 'Feu en avançant', 'forward')],
      [SP('Serrez les files', 'align', [['SK-04', -1], ['SK-05', undefined], ['SK-04', 1]]), B('SK-06', undefined, 'Feu en place', 'aim')],
      [SP('Serrez', 'align', [['SK-11', -1], ['SK-11', 1]]), B('SK-08', undefined, 'Feu en reculant', 'back')], [{ t: 'go', cap: 'Avancez!', key: 'F' }, B('SK-RL', undefined, 'Roulement', 'drum'), B('SK-RC', undefined, 'Chien', 'rest')]] }
  ];
  const SEGL = { '-1': '◂ g.', '1': 'd. ▸', 'undefined': 'centre' };
  let boardSig = '', goBtn = null;
  function buildBoard() {
    board.innerHTML = ''; for (let i = ITEMS.length - 1; i >= 0; i--) if (ITEMS[i].board) ITEMS.splice(i, 1);
    goBtn = null;
    for (const g of GROUPS) {
      const rows = g.rows.map(r => r.filter(it => it.t === 'go' ? !!(level && level.skirm) : it.t === 'sp' ? it.parts.some(([id]) => vis(O(id))) : vis(O(it.id)))).filter(r => r.length);
      if (!rows.length) continue;
      const grp = el('div', 'grp'); grp.appendChild(el('h4', '', '<span>' + g.name + '</span>'));
      for (const r of rows) {
        const row = el('div', 'row');
        for (const it of r) {
          if (it.t === 'sp') {
            const sp = el('div', 'sp3' + (r.length === 1 ? ' wide' : ''), '<span class="lab">' + it.cap + '</span>');
            for (const [id, arg] of it.parts) { if (!vis(O(id))) continue; const s = el('button', 'seg3', SEGL[String(arg)]); sp.appendChild(s); bind(s, O(id), arg); ITEMS[ITEMS.length - 1].board = true; }
            row.appendChild(sp);
          } else if (it.t === 'go') {
            const b = el('button', 'bt3', '<span>Avancez!</span><kbd>F</kbd>'); b.onclick = () => skGo(); row.appendChild(b); goBtn = b;
            hover(b, () => '<b>Avancez! / Reculez!</b> — els rengles salten endavant o enrere (Feu en avançant o en reculant)');
          } else {
            const o = O(it.id), b = el('button', 'bt3' + (it.t === 'feu' ? ' feu' : ''), (it.icon && ICONS[it.icon] ? ICONS[it.icon] : '') + '<span>' + it.cap + '</span>' + (it.key ? '<kbd>' + it.key + '</kbd>' : ''));
            row.appendChild(b); bind(b, o, it.arg); ITEMS[ITEMS.length - 1].board = true;
          }
        }
        grp.appendChild(row);
      }
      board.appendChild(grp);
    }
    board.style.display = board.children.length ? 'flex' : 'none';
  }

  // ---- the round minimap with the compass ring, Centrar above it ----
  const mapctl = document.getElementById('mapctl');
  const ring = el('div'); ring.id = 'ring3';
  ring.innerHTML = '<svg viewBox="0 0 228 228"><circle cx="114" cy="114" r="109" fill="none" stroke="#c79a2b" stroke-width="7"/><circle cx="114" cy="114" r="105" fill="none" stroke="#7a5d14" stroke-width="1"/>' +
    '<g id="ringN3"><path d="M114 0 L121 13 L107 13 Z" fill="#b3261e"/><text x="114" y="27" text-anchor="middle" font-family="Georgia,serif" font-size="11" font-weight="700" fill="#7a5d14">N</text></g></svg>';
  const ringHit = el('div'); ringHit.id = 'ringHit3'; ringHit.title = 'Brúixola: el nord a dalt';
  ringHit.onclick = () => { rotGoal = 0; INPUT.compass = true; };
  mapctl.appendChild(ring); mapctl.appendChild(ringHit);
  const ctr = el('button', '', (ICONS.center || '') + '<span>Centrar</span><kbd>V</kbd>'); ctr.id = 'ctrBtn3'; ctr.onclick = () => centreCam(); controls.appendChild(ctr);
  const snd = el('button', '', ICONS.sound || '♪'); snd.id = 'sndBtn3'; snd.title = 'So';
  snd.onclick = () => { const b = mapctl.querySelector('.mmb.snd, .mmb[data-cmd="so"], .mmb[data-cmd="sound"]'); if (b) b.click(); };
  controls.appendChild(snd);

  // ---- keys by place on the rose (OrderPanel key handling) ----
  const KEY_ORDER = { q: ['MA-07', -1], w: ['MA-01'], e: ['MA-07', 1], a: ['FD-04', -1], d: ['FD-04', 1], s: ['MA-02'], x: ['FD-05'] };
  function chain() {                                       // F: the fire chain (Apprêtez, Joue, Feu!) or Avancez! / Reculez!
    if (tutLocked()) return;
    if (co.sk && !co.sk.end) { skGo(); return; }
    if (!(level && level.musket)) return;
    press(O(co.arm === 'joue' ? 'FI-04' : co.arm === 'apprete' ? 'FI-02' : 'FI-01'));
  }
  window.addEventListener('keydown', e => {
    if (screen !== 'game' || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (e.key === '?') { keys.style.display = keys.style.display === 'flex' ? 'none' : 'flex'; e.preventDefault(); return; }
    if (tutOpen()) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    let used = true;
    if (e.code === 'Space') { if (e.repeat) return; if (!HALTE.k || tutUnlocked(HALTE.k)) press(HALTE); }
    else if (k === 'f') chain();
    else if (k === 'g') press(O('FD-02'));
    else if (k === 'r') press(O('FD-03'));
    else if (k === '1' || k === '2' || k === '3') press(O('MA-04'), PACE_KEYS[+k - 1]);
    else if (k === 'v') centreCam();
    else if (k === 'm') document.body.classList.toggle('map3off');
    else if (k === 'h') document.body.classList.toggle('hud3off');
    else if (KEY_ORDER[k]) {
      const c = ROSE.chips.find(c => c.key.toLowerCase() === k);
      if (c) press(c.o, c.arg); else { const [id, arg] = KEY_ORDER[k]; press(O(id), arg); }
    } else used = false;
    if (used) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);

  // ---- every frame ----
  const _ruc = renderUnitControls;
  renderUnitControls = function () {
    const r = _ruc.apply(this, arguments);
    if (screen !== 'game' || !level) return r;
    LOCK = tutLocked(); HL = tutOn() && !LOCK ? tutHL() : [];
    const L = roseLayout(), sig = [L.chips.map(c => c.o.id + c.arg).join(','), L.centre && L.centre.kind + L.centre.cap, L.rim].join('|');
    if (sig !== roseSig) { roseSig = sig; buildRose(L); } else { ROSE.chips = L.chips; }
    const bsig = [curLevel, GROUPS.map(g => g.rows.flat().map(it => it.t === 'sp' ? it.parts.map(([id]) => vis(O(id)) ? 1 : 0).join('') : it.t === 'go' ? (level.skirm ? 1 : 0) : vis(O(it.id)) ? 1 : 0).join('')).join('/')].join('|');
    if (bsig !== boardSig) { boardSig = bsig; buildBoard(); }
    for (const it of ITEMS) {
      const s = state(it.o, it.arg);
      it.b.disabled = s.dis; it.b.classList.toggle('sel', s.sel); it.b.classList.toggle('hl3', s.hl);
      if (it.b.classList.contains('pace3')) it.b.classList.toggle('cur', co.pace === it.b.dataset.pace);
    }
    if (goBtn) {
      const sk = co.sk, mv = !!sk && !sk.end && (sk.mode === 'avant' || sk.mode === 'arriere');
      goBtn.disabled = !mv || !!sk.go || co.state === 'auto' || LOCK || !!pendingCmd;
      goBtn.querySelector('span').textContent = sk && sk.mode === 'arriere' ? 'Reculez!' : 'Avancez!';
    }
    ctr.classList.toggle('hl3', HL.includes('centrar')); ring.classList.toggle('hl3', HL.includes('compass'));
    const n = document.getElementById('ringN3'); if (n) n.setAttribute('transform', 'rotate(' + (rot * 180 / Math.PI).toFixed(1) + ' 114 114)');
    const room = window.innerWidth - 2 * 262, bw = board.offsetWidth || 1, sc = Math.min(1, room / bw); board.style.setProperty('--bs', sc.toFixed(3));
    reason.style.bottom = (16 + board.offsetHeight * sc + 8) + 'px';
    const fb = document.getElementById('fireBox'); if (fb) fb.style.bottom = (16 + board.offsetHeight * sc + 44) + 'px';
    return r;
  };
  // rebuild the board when a level starts (its orders depend on the level)
  const _sl = startLevel;
  startLevel = function () { roseSig = ''; boardSig = ''; const r = _sl.apply(this, arguments); setTimeout(() => { resizeCanvas(); lastKey = ''; }, 0); return r; };
  window.addEventListener('resize', () => resizeCanvas());
})();

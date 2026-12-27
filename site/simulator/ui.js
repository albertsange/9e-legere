// 9e Simulator · web3d prototype: the order interface of the 3D port (scripts/ui/order_panel.gd and glass.gd,
// owner 2026-11-25, docs/OWNER_RULES.md «The glass interface»), drawn in HTML over the 3D view (owner 2026-12-01:
// "igual que la del joc nou"), with a dark theme (the port's glass) and a light one, chosen in Configuració → Gràfics.
// Top left the unit card; top right the level and its objectives (the web's own panel); bottom left the rose, which
// shows only what the unit's state allows, with a key for each place and the pace as its rim; bottom centre the
// board with every other order at once (split buttons: left part à gauche, right part à droite, the middle the
// centre); the reason line over the board says what the order under the mouse does and why it cannot be given,
// else whether the muskets are loaded (it replaces the web's fire box); bottom right the round minimap with the
// compass as its gold ring and Centrar above it. The paces picker and the Roulement picker open over the reason line.
// Every order goes through the web's own order path (fire, the preventive and executive voices, the tutorial locks
// and highlights, the orders' avail rules): the interface changes, the game does not.
(() => {
  'use strict';
  const O = id => ORDER_BY_ID[id];
  const PACE_KEYS = ['ordinari', 'accelerat', 'carrega'];

  // ---- theme (Configuració → Gràfics → Tema) ----
  const THEME_KEY = 'web3d.theme';
  const getTheme = () => { try { return localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark'; } catch (e) { return 'dark'; } };
  function setTheme(t) {
    document.documentElement.dataset.theme = t;
    try { localStorage.setItem(THEME_KEY, t); } catch (e) { /* private window */ }
    if (typeof loadTheme === 'function') loadTheme();
    for (const b of document.querySelectorAll('#gfx3 [data-theme]')) b.classList.toggle('on', b.dataset.theme === t);
  }
  document.documentElement.dataset.theme = getTheme();

  const fonts = document.createElement('link'); fonts.rel = 'stylesheet';
  fonts.href = 'https://fonts.googleapis.com/css2?family=Barlow+Semi+Condensed:wght@500;600;700&family=Cormorant+Garamond:ital,wght@0,600;1,600&display=swap';
  document.head.appendChild(fonts);

  const css = `
  :root[data-theme="light"]{--paper:#f5f4ef;--sheet:#fbfaf6;--ink:#1b2233;--muted:#5a6275;--line:#d9d8cf;--bleu:#1f3a78;--ecarlate:#b3261e;--chasseur:#2f6b46;--quote-bg:#eceef2;--on-bleu:#ffffff;
    --terrain:#9aae7c;--terrain-grid:rgba(27,34,51,.10);--u-front:#1f3a78;--u-rear:#7f93c9;--tick:#fbfaf6;color-scheme:light}
  :root[data-theme="dark"]{--paper:#12161f;--sheet:#181d29;--ink:#e6e4dc;--muted:#a3a8b5;--line:#2e3545;--bleu:#8fa8e6;--ecarlate:#e2756c;--chasseur:#7fbf95;--quote-bg:#1f2534;--on-bleu:#12161f;
    --terrain:#3b4a35;--terrain-grid:rgba(230,228,220,.08);--u-front:#8fa8e6;--u-rear:#4a5f94;--tick:#12161f;color-scheme:dark}
  :root{--glab:"Barlow Semi Condensed","Avenir Next Condensed","Arial Narrow",sans-serif;--ghead:"Cormorant Garamond","Hoefler Text",Georgia,serif;
    --ggold:#e3c172;--gink:#1b2030}
  :root[data-theme="dark"]{--gf:rgba(14,19,32,.72);--ge:rgba(227,193,114,.55);--grule:rgba(227,193,114,.25);--gt:#f4f1e8;--gtm:#a9b0bf;--ga:#e3c172;--gai:#1b2030;
    --gred:#c9473a;--gredh:#de5546;--gredt:#ff9d8f;--gsel:#4f8a5e;--gload:#93c47d;--gc:rgba(255,255,255,.07);--gch:rgba(227,193,114,.20);--gce:rgba(255,255,255,.15);
    --got:rgba(244,241,232,.36);--gob:rgba(255,255,255,.02);--goe:rgba(255,255,255,.07);--gsh:0 8px 28px rgba(0,0,0,.32);--gtrack:rgba(255,255,255,.12)}
  :root[data-theme="light"]{--gf:rgba(251,250,246,.80);--ge:rgba(31,58,120,.38);--grule:rgba(31,58,120,.18);--gt:#1b2233;--gtm:#5a6275;--ga:#1f3a78;--gai:#ffffff;
    --gred:#b3261e;--gredh:#c8322a;--gredt:#b3261e;--gsel:#2f6b46;--gload:#2e7d32;--gc:rgba(255,255,255,.72);--gch:rgba(31,58,120,.12);--gce:rgba(27,34,51,.16);
    --got:rgba(27,34,51,.34);--gob:rgba(255,255,255,.28);--goe:rgba(27,34,51,.09);--gsh:0 8px 24px rgba(27,34,51,.18);--gtrack:rgba(27,34,51,.12)}

  #c{background:transparent}
  #controls{position:fixed!important;left:0;right:0;top:0;bottom:0;height:auto!important;background:none!important;border:0!important;box-shadow:none!important;pointer-events:none;display:block!important;padding:0!important}
  #controls>*{pointer-events:auto}
  #controls::before,#controls::after{display:none!important}
  #unit,#compass,#fireBox,#skBox{display:none!important}
  #g3{position:absolute;inset:0;pointer-events:none!important;font-family:var(--glab);color:var(--gt)}
  #g3 .g3,.g3p{pointer-events:auto;background:var(--gf);-webkit-backdrop-filter:blur(10px) saturate(1.15);backdrop-filter:blur(10px) saturate(1.15);
    border:1px solid var(--ge);box-shadow:var(--gsh);color:var(--gt);font-family:var(--glab)}
  #g3 svg.i{display:block;flex:none}
  .cap3{text-transform:uppercase;font-weight:700;letter-spacing:.05em;white-space:nowrap}

  /* the unit card (the web's own, in the glass) */
  #ucard{position:fixed!important;left:20px;top:20px;width:300px;box-sizing:border-box;padding:12px 18px 12px!important;margin:0!important;z-index:6;gap:4px!important;
    background:var(--gf)!important;-webkit-backdrop-filter:blur(10px) saturate(1.15);backdrop-filter:blur(10px) saturate(1.15);border:1px solid var(--ge)!important;border-radius:14px!important;box-shadow:var(--gsh)!important;color:var(--gt)}
  #ucard #ucTitle{display:flex;align-items:baseline;justify-content:space-between;margin:0 0 4px;border:0;padding:0;text-transform:none;letter-spacing:0}
  #ucard #ucTitle .h{font:italic 600 20px/1.1 var(--ghead);color:var(--ga)}
  #ucard #ucTitle small{font:600 11px var(--glab);letter-spacing:.09em;text-transform:uppercase;color:var(--gtm)}
  #ucard .ucbody{display:block!important}
  #ucard #ucGlyph{display:none!important}
  #ucard dl{grid-template-columns:74px 1fr!important;gap:1px 0!important;line-height:20px!important}
  #ucard dt{font:600 14px var(--glab)!important;color:var(--gtm)!important;letter-spacing:0!important}
  #ucard dd{font:600 15px var(--glab)!important;color:var(--gt)!important;letter-spacing:0!important}
  #ucard .ucord{display:flex;align-items:center;gap:0;margin-top:4px;font:600 13px var(--glab);color:var(--gtm)}
  #ucard .ucord>span{width:74px;flex:none;font:600 13px var(--glab);letter-spacing:0}
  #ucard .ucord .bar{flex:1;height:6px;border-radius:3px;background:var(--gtrack)!important;overflow:hidden;border:0!important}
  #ucard .ucord .bar i{display:block;height:100%;border-radius:3px}
  #ucard .ucord b{width:44px;text-align:right;font:600 13px var(--glab);color:var(--gtm)}

  /* the level and its objectives (the web's own panel, in the glass) */
  #goal{top:20px!important;right:20px!important;min-width:300px;max-width:360px;padding:14px 20px 14px!important;border:1px solid var(--ge)!important;border-radius:14px!important;
    background:var(--gf)!important;-webkit-backdrop-filter:blur(10px) saturate(1.15);backdrop-filter:blur(10px) saturate(1.15);box-shadow:var(--gsh)!important;font-family:var(--glab)!important;color:var(--gt)}
  #goal .gh b{font:italic 600 22px/1.1 var(--ghead)!important;color:var(--ga)!important;text-transform:none!important;letter-spacing:0!important}
  #goalCnt{font:600 12px var(--glab)!important;color:var(--gtm)!important;letter-spacing:.08em}
  #goal .mbtn{font:700 12px var(--glab)!important;letter-spacing:.08em!important;text-transform:uppercase;color:var(--gt)!important;background:var(--gc)!important;border:1px solid var(--gce)!important;border-radius:8px!important;padding:4px 10px!important}
  #goal .mbtn:hover{background:var(--gch)!important;border-color:var(--ga)!important}
  #goal .gbar{background:var(--gtrack)!important} #goal .gbar i{background:var(--gsel)!important}
  #objList li{color:var(--gt)!important;font:600 15px/1.25 var(--glab)!important;letter-spacing:.01em}
  #objList li i{border-color:var(--gtm)!important;background:transparent!important;border-radius:3px!important}
  #objList li.cur i{border-color:var(--gred)!important} #objList li.cur{font-weight:700!important}
  #objList li.ok{color:var(--gtm)!important} #objList li.ok i{background:var(--gsel)!important;border-color:var(--gsel)!important}
  #objList li.ok span{text-decoration-color:var(--gtm)!important}
  #goalText{color:var(--gtm)!important;font-family:var(--glab)!important}

  /* the tutorial line, Le Jay's and Louis's words */
  #tmini{top:20px!important;background:var(--gf)!important;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border:1px solid var(--ge)!important;border-left:4px solid var(--gred)!important;border-radius:12px!important;
    color:var(--gt)!important;font-family:var(--glab)!important;font-size:15px!important;box-shadow:var(--gsh)!important;max-width:min(560px,46vw)!important}
  #tmini:has(.t:empty){display:none!important} #tmini b{color:var(--ga)}
  #reac{left:20px!important;bottom:276px!important}
  body.hasSq #reac{bottom:336px!important}
  #reac .t{background:var(--gf)!important;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border:1px solid var(--ge)!important;border-radius:12px!important;color:var(--gt)!important;box-shadow:var(--gsh)!important}
  #reac .t b{color:var(--ga)}

  /* the rose */
  #rose3{position:absolute;left:20px;bottom:20px;width:244px;height:244px;border-radius:50%;user-select:none;-webkit-user-select:none}
  #rose3>svg.bg{position:absolute;inset:0;width:244px;height:244px;pointer-events:none}
  #rose3 .rim3{display:none;cursor:pointer}
  #rose3:hover .rim3,#rose3 .rim3.sel{display:inline}
  #rose3 .rim3 path{fill:rgba(12,17,28,.6);stroke:var(--ge);stroke-width:1}
  :root[data-theme="light"] #rose3 .rim3 path{fill:rgba(255,255,255,.85)}
  #rose3 .rim3:hover path{fill:var(--gch)}
  #rose3 .rim3.sel path{fill:var(--ga);stroke:var(--ga)}
  #rose3 .rim3 text{font:700 9px var(--glab);letter-spacing:.7px;text-transform:uppercase;fill:var(--gt)}
  #rose3 .rim3.sel text{fill:var(--gai)}
  #rose3 .rim3.off{opacity:.45;cursor:default}
  #rose3 .rim3.hl3{display:inline}
  #rose3 .rim3.hl3 path{stroke:var(--gred);stroke-width:3;animation:rimhl3 1.3s ease-in-out infinite}
  #rose3 .rim3.hl3 text{fill:#fff}
  @keyframes rimhl3{0%,100%{fill:rgba(201,71,58,.95)}50%{fill:rgba(201,71,58,.35)}}
  #rose3 svg.rimsvg{position:absolute;inset:0;width:244px;height:244px;pointer-events:none;overflow:visible}
  #rose3 svg.rimsvg .rim3{pointer-events:auto}
  .k3{position:absolute;width:56px;height:56px;margin:-28px 0 0 -28px;border-radius:50%;box-sizing:border-box;border:1px solid var(--gce);background:var(--gc);color:var(--gt);
    display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;cursor:pointer;padding-top:3px}
  .k3 svg.i{width:24px;height:24px}
  .k3 .l{font-size:9.5px;line-height:1;max-width:52px;text-align:center;white-space:normal}
  .k3 kbd{position:absolute;left:38px;top:4px;font:700 10px var(--glab);color:var(--gtm)}
  .k3.ctr{width:78px;height:78px;margin:-39px 0 0 -39px;gap:2px;padding-top:0}
  .k3.ctr svg.i{width:26px;height:26px}
  .k3.ctr .l{font-size:12px;max-width:70px;letter-spacing:.06em}
  .k3.ctr kbd{position:static;font-size:9px;letter-spacing:.05em;font-weight:600}
  .k3:hover:not(.off){background:var(--gch);border-color:var(--ga)}
  .k3.on,.k3.sel{background:var(--gsel)!important;border-color:var(--gsel)!important;color:#fff} .k3.on kbd,.k3.sel kbd{color:rgba(255,255,255,.75)}
  .k3.halte{background:rgba(201,71,58,.85);border-color:rgba(255,191,179,.5);color:#fff} .k3.halte kbd{color:rgba(255,255,255,.75)}
  .k3.halte:hover:not(.off){background:var(--gredh);border-color:rgba(255,191,179,.6)}
  .k3.halte.off{background:rgba(201,71,58,.25);border-color:rgba(255,191,179,.15);color:rgba(255,255,255,.45)}
  .k3.garde{background:rgba(227,193,114,.88);border-color:var(--ggold);color:var(--gink)} .k3.garde kbd{color:rgba(27,32,48,.7)}
  .k3.garde:hover{background:#ecd08f}
  .k3.off:not(.halte){background:var(--gob);border-color:var(--goe);color:var(--got);cursor:default} .k3.off kbd{opacity:.4}

  /* the board */
  #board3{position:absolute;bottom:20px;left:0;display:flex;padding:12px 16px;border-radius:14px;transform-origin:0 100%;box-sizing:border-box}
  body.showhl #controls{z-index:96!important;pointer-events:none} body.showhl #rose3,body.showhl #mapctl{filter:brightness(.6)} body.showhl #board3 .hl3,body.showhl #board3 .c3.sp:has(.hl3){opacity:1!important;filter:none!important}   /* a card explains these buttons: the board stands over the dimmed screen */
  #board3 .grp{position:relative;display:flex;flex-direction:column;gap:6px;flex:none}
  #board3 .grp+.grp{margin-left:18px}
  #board3 .grp+.grp::before{content:"";position:absolute;left:-9px;top:2px;bottom:-2px;border-left:1px solid var(--grule)}
  #board3 .gh{display:flex;align-items:baseline;justify-content:space-between;height:26px;margin-bottom:2px}
  #board3 .gh b{font:italic 600 18px/1 var(--ghead);color:var(--ga)}
  #board3 .gh small{font:700 10px var(--glab);letter-spacing:.08em;text-transform:uppercase;color:var(--gtm)}
  #board3 .gh small.ld{color:var(--gload)}
  #board3 .row{display:flex;gap:6px;height:30px}
  .c3{position:relative;height:30px;border-radius:8px;box-sizing:border-box;border:1px solid var(--gce);background:var(--gc);color:var(--gt);display:flex;align-items:center;
    padding:0 9px;gap:7px;cursor:pointer;min-width:0;flex:none}
  .c3.ni{justify-content:center}
  .c3 svg.i{width:19px;height:19px}
  .c3 .l{font-size:12px;letter-spacing:.05em;overflow:hidden;text-overflow:clip}
  .c3 kbd{position:absolute;right:8px;top:9px;font:700 10px var(--glab);color:var(--gtm)}
  .c3.hide{visibility:hidden}
  .c3:hover:not(.off){background:var(--gch);border-color:var(--ga)}
  .c3.sel{background:var(--gsel);border-color:var(--gsel);color:#fff}
  .c3.off{background:var(--gob);border-color:var(--goe);color:var(--got);cursor:default}
  .c3.feu{justify-content:center;background:rgba(201,71,58,.85);border-color:rgba(255,191,179,.45);color:#fff} .c3.feu .l{font-size:14px;letter-spacing:.14em}
  .c3.feu kbd{color:rgba(255,255,255,.7)} .c3.feu:hover:not(.off){background:var(--gredh)}
  .c3.feu.off{background:rgba(201,71,58,.22);border-color:rgba(255,191,179,.15);color:rgba(255,255,255,.45)}
  :root[data-theme="light"] .c3.feu.off{color:rgba(179,38,30,.55);background:rgba(201,71,58,.10)}
  .c3.go{background:rgba(227,193,114,.16);border-color:var(--ge)} .c3.go:hover:not(.off){background:rgba(227,193,114,.30)}
  .c3.go.off{background:var(--gob);border-color:var(--goe)}
  .c3.sp{padding:0;cursor:default;overflow:hidden}
  .c3.sp .pt{position:relative;height:100%;display:flex;align-items:center;cursor:pointer;color:var(--gtm);font:700 16px var(--glab)}
  .c3.sp .pt+.pt{border-left:1px solid var(--goe)}
  .c3.sp .pt.lft{justify-content:flex-start;padding-left:8px} .c3.sp .pt.rgt{justify-content:flex-end;padding-right:8px}
  .c3.sp .pt.mid::after{content:"";position:absolute;left:50%;bottom:3px;width:3px;height:3px;margin-left:-1.5px;border-radius:50%;background:currentColor}
  .c3.sp .pt:hover:not(.off){background:var(--gch);color:var(--ga)}
  .c3.sp .pt.sel{background:var(--gsel);color:#fff}
  .c3.sp .pt.off{color:var(--got);cursor:default;opacity:.6}
  .c3.sp .sl{position:absolute;left:0;right:0;top:0;bottom:0;display:flex;align-items:center;justify-content:center;gap:6px;pointer-events:none;padding:0 20px}
  .c3.sp .sl svg.i{width:18px;height:18px}
  .c3.sp.off{background:var(--gob);border-color:var(--goe);color:var(--got)}
  .hl3{position:relative}
  .hl3::after{content:"";position:absolute;inset:-2px;border-radius:inherit;border:2px solid var(--gred);pointer-events:none;animation:hl3 1.3s ease-out infinite}
  .c3.sp .pt.hl3::after{inset:0;width:auto;height:auto;margin:0;background:rgba(201,71,58,.16);border-radius:6px}   /* the middle part's own mark is a dot of 3 px: it takes the whole part */
  body.showhl #board3 .hl3{color:#fff;background:rgba(201,71,58,.22)} body.showhl #board3 .c3.sp:has(.hl3){color:#fff}
  @keyframes hl3{0%{box-shadow:0 0 0 0 rgba(201,71,58,.6)}100%{box-shadow:0 0 0 8px rgba(201,71,58,0)}}

  /* the reason line */
  #reason3{position:absolute;height:32px;box-sizing:border-box;border-radius:16px;display:none;align-items:center;justify-content:center;padding:0 18px;white-space:nowrap;overflow:hidden;
    font:600 15px var(--glab);pointer-events:none!important}
  #reason3 .a{color:var(--ga);font-weight:700} #reason3 .m{color:var(--gtm)} #reason3 .r{color:var(--gredt)} #reason3 .ld{color:var(--gload);font-weight:700}
  #reason3 .gl{overflow:hidden;text-overflow:ellipsis;min-width:0}

  /* the round minimap, Centrar */
  #mapctl{position:fixed!important;right:20px;bottom:20px;left:auto!important;top:auto!important;width:232px!important;height:232px!important;z-index:6;padding:0!important;background:none!important;border:0!important;box-shadow:none!important}
  #mapctl .mmbox{position:absolute!important;inset:16px;width:200px!important;height:200px!important;border-radius:50%!important;overflow:hidden;border:0!important;box-shadow:var(--gsh)!important;background:#cbbd96!important}
  #mini{position:absolute!important;left:50%!important;top:50%!important;transform:translate(-50%,-50%);width:280px!important;height:auto!important}
  #mapctl .mmb{display:none!important}
  #ring3{position:absolute;inset:0;pointer-events:none}
  #ring3 svg{width:100%;height:100%;overflow:visible}
  #ring3.hl3::after{border-radius:50%;inset:2px}
  #ringHit3{position:absolute;inset:0;border-radius:50%;cursor:pointer;-webkit-mask:radial-gradient(circle,transparent 99px,#000 100px);mask:radial-gradient(circle,transparent 99px,#000 100px)}
  #ctrBtn3{position:absolute;right:20px;bottom:260px;height:28px;width:124px;box-sizing:border-box;border-radius:14px;display:flex;align-items:center;gap:7px;padding:0 12px 0 10px;cursor:pointer}
  #ctrBtn3 svg.i{width:16px;height:16px}
  #ctrBtn3 .l{font-size:12px;letter-spacing:.07em;flex:1}
  #ctrBtn3 kbd{font:700 11px var(--glab);color:var(--gtm)}
  #ctrBtn3:hover{background:var(--gch)}
  /* the voice mode (owner 2026-12-03): the web's Veu button, beside Centrar */
  #micBtn3{position:absolute;right:152px;bottom:260px;height:28px;box-sizing:border-box;border-radius:14px;display:flex;align-items:center;gap:6px;padding:0 12px 0 10px;cursor:pointer}
  #micBtn3 svg{width:16px;height:16px} #micBtn3 .l{font-size:12px;letter-spacing:.07em}
  #micBtn3:hover{background:var(--gch)}
  #micBtn3.on{background:var(--gred);border-color:var(--gred);color:#fff} #micBtn3.on .l{color:#fff}
  #vpill{background:var(--gf)!important;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border:1px solid var(--ge)!important;box-shadow:var(--gsh)!important;
    color:var(--gtm)!important;font-family:var(--glab)!important;z-index:8!important}
  #vpill b,#vpill i{color:var(--gt)!important} #vpill .no{color:var(--gredt)!important} #vpill.wait{border-color:var(--gred)!important} #vpill .dot{background:var(--gred)!important}
  #micBtn3.on::before{content:"";width:7px;height:7px;border-radius:50%;background:#fff;animation:pulse 1.3s ease-in-out infinite}

  /* the pickers (the web's own: paces, Roulement, squads) */
  #controls #skPick,#controls #rlPick{position:absolute!important;right:auto!important;top:auto!important;transform:translateX(-50%);border-radius:14px!important;
    background:var(--gf)!important;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border:1px solid var(--ge)!important;box-shadow:var(--gsh)!important;font-family:var(--glab)!important;padding:8px 10px 8px 16px!important;gap:10px!important;z-index:91}
  #controls #skPick .t,#controls #rlPick .t{color:var(--ga)!important;font:700 14px var(--glab)!important;max-width:none!important}
  #controls #skPick output{color:var(--gt)!important;font:700 17px var(--glab)!important;min-width:84px}
  #controls #skPick button,#controls #rlPick button{font:700 15px var(--glab)!important;height:36px!important;border-radius:8px!important;border:1px solid var(--gce)!important;background:var(--gc)!important;color:var(--gt)!important;padding:0 14px!important;box-shadow:none!important}
  #controls #skPick .m,#controls #skPick .pl{width:36px!important;padding:0!important;font-size:20px!important}
  #controls #skPick button:hover:not(:disabled),#controls #rlPick button:hover{background:var(--gch)!important;border-color:var(--ga)!important;color:var(--gt)!important}
  #controls #skPick .ok{background:rgba(227,193,114,.88)!important;border-color:var(--ggold)!important;color:var(--gink)!important}
  #controls #skPick .ok:hover{background:#ecd08f!important;color:var(--gink)!important}
  #controls #rlPick button.a{background:rgba(201,71,58,.85)!important;border-color:rgba(255,191,179,.45)!important;color:#fff!important}
  #controls #skPick button:disabled{opacity:.4}
  #controls #skPick .x,#controls #rlPick .x{background:transparent!important;border-color:transparent!important;color:var(--gtm)!important;width:36px;padding:0!important;font-size:18px!important}
  #controls #sqBox{position:absolute!important;left:20px!important;bottom:276px!important;top:auto!important}
  #controls #sqBox button.main{background:var(--gf)!important;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border:1px solid var(--ge)!important;color:var(--gt)!important;font:700 15px var(--glab)!important;border-radius:10px!important;box-shadow:var(--gsh)!important}
  #controls #sqBox button.main:hover:not(:disabled){background:var(--gch)!important}
  #controls #sqPick{background:var(--gf)!important;border:1px solid var(--ge)!important;border-radius:12px!important;font-family:var(--glab)!important}
  #controls #sqPick .t{color:var(--ga)!important}
  #controls #sqPick button{background:var(--gc)!important;border:1px solid var(--gce)!important;color:var(--gt)!important;border-radius:8px!important;font-family:var(--glab)!important}

  /* the list of keys (?) */
  #keys3,#keys3w{position:fixed;inset:0;z-index:40;background:rgba(10,14,24,.35);display:none;align-items:center;justify-content:center}
  #keys3 .g3p,#keys3w .g3p{padding:18px 22px;max-width:540px;border-radius:14px;font-size:15px}
  #keys3 h4,#keys3w h4{margin:0 0 10px;font:italic 600 22px var(--ghead);color:var(--ga)}
  #keys3 dl,#keys3w dl{display:grid;grid-template-columns:auto 1fr;gap:5px 16px;margin:0}
  #keys3 dt,#keys3w dt{font:700 13px var(--glab);letter-spacing:.06em;color:var(--ga)} #keys3 dd,#keys3w dd{margin:0}

  :root[data-theme="dark"] body.cine #screenTitle{background:linear-gradient(90deg,rgba(18,22,31,.6),rgba(18,22,31,0) 48%)!important}

  body.hud3off #g3,body.hud3off #ucard,body.hud3off #mapctl,body.hud3off #goal{display:none!important}
  body.map3off #mapctl,body.map3off #ctrBtn3,body.map3off #micBtn3{display:none!important}
  `;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  // the 3D view takes the whole window: the interface floats over it
  viewH = () => window.innerHeight;

  // ---- icons: the port's drill diagrams (Glass._body), 32 x 32 ----
  const f2 = v => (+v).toFixed(2);
  function ranks(x, y, w, rot) {
    let s = '';
    for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) s += '<circle cx="' + f2(x + (i - 2) * w / 4) + '" cy="' + f2(y + r * 3.6) + '" r="1.45" fill="currentColor" stroke="none"/>';
    return rot ? '<g transform="rotate(' + rot + ' ' + x + ' ' + (y + 1.8) + ')">' + s + '</g>' : s;
  }
  const dot = (x, y) => '<circle cx="' + x + '" cy="' + y + '" r="1.4" fill="currentColor" stroke="none"/>';
  const P = (d, e) => '<path d="' + d + '" ' + (e || '') + '/>';
  const DASH = 'stroke-dasharray="2.4 2"';
  const BODY = {
    fwd: () => ranks(16, 22, 14) + P('M16 19V5M12 9L16 5L20 9'),
    back: () => ranks(16, 8, 14) + P('M16 13V27', DASH) + P('M12 23L16 27L20 23'),
    oblL: () => ranks(18, 22, 12) + P('M17 19L6 7M6 12.5L6 7L11.5 7.5'),
    oblR: () => ranks(14, 22, 12) + P('M15 19L26 7M20.5 7.5L26 7L26 12.5'),
    flL: () => ranks(20, 14, 12, 90) + P('M15 16H4M8 12L4 16L8 20'),
    flR: () => ranks(12, 14, 12, 90) + P('M17 16H28M24 12L28 16L24 20'),
    uturn: () => ranks(16, 24, 14) + P('M11 20V11a5 5 0 0 1 10 0v8M17.5 15.5L21 19.5L24.5 15.5'),
    halt: () => P('M11 9v14M21 9v14', 'stroke-width="3.4"'),
    wheelR: () => ranks(16, 24, 14) + P('M9 21A13 13 0 0 1 24 9M20 6L24 9L20.5 12.5') + '<circle cx="9" cy="24" r="2.4"/>',
    wheelL: () => ranks(16, 24, 14) + P('M23 21A13 13 0 0 0 8 9M12 6L8 9L11.5 12.5') + '<circle cx="23" cy="24" r="2.4"/>',
    tournL: () => ranks(16, 25, 12) + P('M16 21V15A9 9 0 0 0 7 6M11 4.5L7 6L8.5 10'),
    fileL: () => dot(23, 25) + dot(23, 20) + dot(19, 25) + dot(19, 20) + P('M21 16V10a4 4 0 0 0-4-4H6M10 2.5L6 6L10 9.5'),
    tourn: () => ranks(16, 25, 12) + P('M16 21V15A9 9 0 0 1 25 6M21 4.5L25 6L23.5 10'),
    file: () => dot(9, 25) + dot(9, 20) + dot(13, 25) + dot(13, 20) + P('M11 16V10a4 4 0 0 1 4-4h11M22 2.5L26 6L22 9.5'),
    bataille: () => P('M6 26V10', 'stroke-dasharray="1.6 2.4"') + P('M6 10h20M22 6L26 10L22 14') + ranks(18, 16, 14),
    ligne: () => P('M8 27V14', 'stroke-dasharray="1.6 2.4"') + ranks(18, 10, 14) + P('M8 14l6-3'),
    align: () => ranks(16, 15, 18) + P('M4 23H28', 'stroke-dasharray="2 2"'),
    counter: () => ranks(16, 8, 14) + P('M9 13v6a4 4 0 0 0 4 4h6a4 4 0 0 0 4-4v-4M19.5 18.5L23 15L26.5 18.5'),
    serrez: () => P('M5 16h7M9 13L12 16L9 19M27 16h-7M23 13L20 16L23 19') + ranks(16, 13, 8),
    portez: () => P('M19 4l-4 22', 'stroke-width="2.2"') + P('M14 26l3 1', 'stroke-width="3"'),
    reposez: () => P('M17 4v22', 'stroke-width="2.2"') + P('M8 28h16', 'stroke-dasharray="2 2"'),
    chargez: () => P('M11 28L21 6', 'stroke-width="2.2"') + P('M24 2l-5 11', 'stroke-width="1.2"'),
    croisez: () => P('M4 20L24 13', 'stroke-width="2.2"') + P('M24 13l5-1.7', 'stroke-width="1"'),
    appret: () => P('M8 26L22 8', 'stroke-width="2.2"'),
    redressez: () => P('M8 26L22 8', 'stroke-width="2.2"') + P('M5 13a8 8 0 0 1 8-8M10 3.5L13 5L11 8'),
    joue: () => P('M4 16h20', 'stroke-width="2.2"') + '<circle cx="7" cy="12" r="2.2"/>',
    tirail: () => dot(5, 22) + dot(12, 18) + dot(20, 18) + dot(27, 22) + P('M16 26V8', 'stroke-dasharray="2 2"') + P('M12.5 11.5L16 8L19.5 11.5'),
    skserrez: () => dot(4, 18) + dot(28, 18) + P('M8 18h5M10.5 15.5L13 18L10.5 20.5M24 18h-5M21.5 15.5L19 18L21.5 20.5') + ranks(16, 14, 6),
    skline: () => ranks(16, 15, 16) + P('M16 27v-6M13.5 23.5L16 21L18.5 23.5M16 5v6M13.5 8.5L16 11L18.5 8.5'),
    skfwd: () => dot(8, 24) + dot(16, 24) + dot(24, 24) + P('M8 20V9M5 12L8 9L11 12M24 20V9M21 12L24 9L27 12M16 9l3-3'),
    skplace: () => dot(8, 20) + dot(16, 20) + dot(24, 20) + P('M16 15V6M12 9l4-4 4 4', 'stroke-width="1.2"'),
    skback: () => dot(8, 10) + dot(16, 10) + dot(24, 10) + P('M8 14v11M5 22L8 25L11 22M24 14v11M21 22L24 25L27 22'),
    go: () => P('M10 24V8M7 11L10 8L13 11M22 24V8M19 11L22 8L25 11'),
    garde: () => '<circle cx="16" cy="6" r="2.6"/>' + P('M16 9v10M12 27l4-8 4 8M11 12h10'),
    repos: () => '<circle cx="16" cy="6" r="2.6"/>' + P('M16 9v10M10 27l6-8 6 8M12 13l4-2 4 3'),
    centre: () => '<circle cx="16" cy="16" r="6"/>' + P('M16 3v6M16 23v6M3 16h6M23 16h6'),
    // the walking interludes (interlude.js): the column on the road, the arms on the march, the rest, the song, Biberon
    route: () => dot(12, 27) + dot(20, 27) + dot(12, 19) + dot(20, 19) + dot(12, 11) + dot(20, 11) + P('M26 24V6M23 9L26 6L29 9'),
    rclose: () => dot(12, 26) + dot(20, 26) + dot(12, 21) + dot(20, 21) + dot(12, 16) + dot(20, 16) + P('M16 4v8M13 9l3 3 3-3'),
    bras: () => P('M13 27L17 5', 'stroke-width="2.2"') + P('M8 17h12', 'stroke-width="2.6"'),
    epaule: () => P('M10 27L24 6', 'stroke-width="2.2"') + P('M8 26l4 2', 'stroke-width="3"'),
    volonte: () => P('M8 26L22 8', 'stroke-width="2.2"') + P('M18 27L26 9', 'stroke-width="1.4" stroke-dasharray="2 2"'),
    rest: () => P('M6 26h20') + P('M11 26V12M21 26V12', 'stroke-width="2"') + '<circle cx="16" cy="10" r="3"/>' + P('M13 18h6'),
    sing: () => P('M12 24V7l12-3v17') + '<circle cx="9" cy="24" r="3"/><circle cx="21" cy="21" r="3"/>',
    ask: () => P('M5 7h22v14H14l-6 5v-5H5z') + P('M13 11a3 3 0 1 1 3 3v2') + '<circle cx="16" cy="18.6" r=".6"/>',
    skip: () => P('M7 8l9 8-9 8M17 8l9 8-9 8')
  };
  const icon = n => BODY[n] ? '<svg class="i" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + BODY[n]() + '</svg>' : '';

  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  // a label that does not fit its button gets a smaller size (down to 8.5 px), never spills out of it
  function fit(lab) {
    const box = lab.parentNode; if (!box || !box.clientWidth) return;
    let fs = parseFloat(getComputedStyle(lab).fontSize);
    for (let i = 0; i < 12 && fs > 8.5 && (lab.scrollWidth > lab.clientWidth + 0.5 || lab.scrollHeight > lab.clientHeight + 1); i++) { fs -= 0.5; lab.style.fontSize = fs + 'px'; }
  }

  window.UI3 = { icon, fit };                              // for the walking interludes' board (interlude.js)

  const controls = document.getElementById('controls');
  const g3 = el('div'); g3.id = 'g3'; controls.appendChild(g3);
  const rose = el('div', 'g3'); rose.id = 'rose3'; g3.appendChild(rose);
  const board = el('div', 'g3'); board.id = 'board3'; g3.appendChild(board);
  const reason = el('div', 'g3'); reason.id = 'reason3'; g3.appendChild(reason);
  const keys = el('div'); keys.id = 'keys3'; document.body.appendChild(keys);
  keys.innerHTML = '<div class="g3p"><h4>Tecles</h4><dl>' + [
    ['Q W E', 'la fila de dalt de la rosa (oblics, Par peloton, En avant / Recte)'], ['A D', 'els costats de la rosa (Flanc, Conversion, Par file)'],
    ['S X', 'la part de baix de la rosa (En arrière, Demi-tour, Tournez)'], ['Espai', 'Halte'], ['G · R', 'Garde à vous · Repos'],
    ['1 2 3', 'pas ordinaire · accéléré · de charge'], ['F', 'la cadena de foc: Apprêtez, Joue, Feu! (o Avancez! / Reculez!)'],
    ['V', 'centrar la càmera a la unitat'], ['M', 'minimapa'], ['H', 'amagar la interfície'], ['← →', 'girar el mapa'],
    ['↑ ↓ · botó dret', 'inclinar la càmera'], ['Roda', 'zoom'], ['?', 'aquesta llista'], ['Esc', 'menú']
  ].map(([k, t]) => '<dt>' + k + '</dt><dd>' + t + '</dd>').join('') + '</dl></div>';
  keys.onclick = () => { keys.style.display = 'none'; };
  // the keys of the walks and the open world (interlude.js, world.js, journal.js): ? shows these there, not the battles'
  const keysW = el('div'); keysW.id = 'keys3w'; keysW.className = keys.className; document.body.appendChild(keysW);
  keysW.onclick = () => { keysW.style.display = 'none'; };
  function keysWalk() {
    const tr = t => (typeof i18nTr === 'function' ? i18nTr(t) : t);
    const world = !!(level && level.world), rows = [
      ['W', 'En avant, amb les files i al pas que has triat'], ['Q', 'files obertes (pas de route) o serrades'], ['1 · 2 · 3', 'pas ordinaire · accéléré · de charge'],
      ['A D', 'mantenir-les premudes: gira el cap de la fila'], ['Espai', 'Halte'], ['X · R', 'Demi-tour · Repos (amb la companyia aturada)'],
      ['4 5 6 7', 'Portez armes · Au bras · Épaule droite · À volonté'], ['T', 'marxa ràpida ×3'], ['C · B', 'cantar · preguntar a Biberon']
    ].concat(world ? [
      ['E', 'parlar, comprar o pujar a un mirador, si en tens a prop'], ['M', 'el mapa: clica un lloc per anar-hi'], ['Clic', 'al terra: la companyia hi marxa · en una cosa o una marca: anar-hi i fer-ho'], ['Clic dret', 'treure la fita'],
      ['J · L', 'històries d\'en Biberon · diari'], ['P · I · O', 'companyia · magatzem · troballes'], ['K', 'acampar'], ['N', 'saltar al tros següent de la història d\'en Biberon']
    ] : [['M', 'històries d\'en Biberon'], ['N', 'saltar el camí']]).concat([
      ['V · H', 'centrar la càmera · amagar la interfície'], ['← → · ↑ ↓', 'girar el mapa · inclinar la càmera'], ['Roda', 'zoom'], ['?', 'aquesta llista'], ['Esc', 'menú']]);
    keysW.innerHTML = '<div class="g3p"><h4>' + tr('Tecles de la marxa') + '</h4><dl>' + rows.map(([k, t]) => '<dt>' + k + '</dt><dd>' + tr(t) + '</dd>').join('') + '</dl></div>';
  }

  // ---- state of an order (the web's renderUnitControls rules) ----
  const vis = o => !!o && (!o.k || tutUnlocked(o.k)) && (!o.lvl || !!(level && level[o.lvl]));
  const cmdsOf = (o, arg) => arg !== undefined && arg !== null && o.cmdsS ? o.cmdsS[String(arg)] : o.cmds;
  let LOCK = false, HL = [];
  function state(o, arg) {
    const a = o.avail(arg), ok = a === true && !pendingCmd && !LOCK, sel = !!(o.selected && o.selected(arg));
    return { ok, sel, why: a === true ? '' : a, hl: ok && (cmdsOf(o, arg) || []).some(c => HL.includes(c)) };
  }
  function press(o, arg) {
    if (!o) return;
    if (o === HALTE) { if (tutLocked() || (pendingCmd && pendingCmd.o === HALTE)) return; pendingCmd = null; fire(HALTE); return; }
    if (o.pk) return skPickOpen(o, arg);
    if (o.pick) return rlPickOpen();
    fire(o, arg);
  }
  // a click on an order that cannot be given now: the reason line says why (OrderPanel._say_why)
  let FLASH = '', flashT = 0;
  function click(o, arg) {
    if (LOCK) return;
    const s = state(o, arg);
    if (!s.ok) { if (s.why) { FLASH = orderTitle(o, arg) + ' — ' + s.why; flashT = performance.now() + 2600; } return; }
    press(o, arg);
  }
  let HOV = null;                                          // what is under the mouse: {o, arg, key} | {go: true} | {pace}
  function hover(node, h) { node.addEventListener('mouseenter', () => { HOV = h; }); node.addEventListener('mouseleave', () => { if (HOV === h) HOV = null; }); }
  const ITEMS = [];                                        // every live order control: {b, o, arg, where}
  function bind(b, o, arg, where, key) { ITEMS.push({ b, o, arg, where }); b.onclick = e => { e.stopPropagation(); click(o, arg); }; hover(b, { o, arg, key }); return b; }

  // ---- the rose: what the unit's state allows now (OrderPanel._rose_layout) ----
  const ROSE_R = 122, CHIP_AT = 78, RIM_A = 106, RIM_B = 121;
  const PACES = [['ordinari', 'Ordin.', -34, -12], ['accelerat', 'Accél.', -11, 11], ['carrega', 'Charge', 12, 34]];
  const PACE_GL = { ordinari: '76 passos per minut', accelerat: '100 passos per minut', carrega: '120 passos per minut' };
  const dir = a => [Math.sin(a * Math.PI / 180), -Math.cos(a * Math.PI / 180)];
  const at = (a, r) => { const d = dir(a); return [ROSE_R + d[0] * r, ROSE_R + d[1] * r]; };
  {
    let s = '<svg class="bg" viewBox="0 0 244 244"><circle cx="122" cy="122" r="112" fill="none" style="stroke:var(--grule)" stroke-width="1"/>';
    for (let i = 0; i < 16; i++) { const p = at(i * 22.5, ROSE_R - 11), q = at(i * 22.5, ROSE_R - 4); s += '<line x1="' + f2(p[0]) + '" y1="' + f2(p[1]) + '" x2="' + f2(q[0]) + '" y2="' + f2(q[1]) + '" style="stroke:var(--ge)" stroke-width="1"/>'; }
    rose.innerHTML = s + '</svg>';
  }
  function roseLayout() {
    const chips = []; let centre;
    const halte = { kind: 'halte', o: HALTE, cap: co.haltReq ? 'Halte…' : 'Halte', key: 'Espai', icon: 'halt' };
    if (co.state === 'marxa') {
      centre = halte;
      if (co.mode !== 'enrere') {
        chips.push({ key: 'Q', o: O('MA-07'), arg: -1, cap: 'Oblique', icon: 'oblL', a: -45, on: co.mode === 'oblic' && co.obSide === -1 },
          { key: 'E', o: O('MA-07'), arg: 1, cap: 'Oblique', icon: 'oblR', a: 45, on: co.mode === 'oblic' && co.obSide === 1 });
        if (co.mode === 'oblic') chips.push({ key: 'W', o: O('MA-01'), cap: 'Recte', icon: 'fwd', a: 0 });
        else if (formationName() === 'columna') chips.push({ key: 'A', o: O('CD-01'), arg: -1, cap: 'Par file', icon: 'fileL', a: 270 }, { key: 'D', o: O('CD-01'), arg: 1, cap: 'Par file', icon: 'file', a: 90 });
        else chips.push({ key: 'A', o: O('WH-02'), arg: -1, cap: 'Conversion', icon: 'wheelL', a: 270 }, { key: 'D', o: O('WH-02'), arg: 1, cap: 'Conversion', icon: 'wheelR', a: 90 },
          { key: 'S', o: O('WH-03'), arg: -1, cap: 'Tournez', icon: 'tournL', a: 225 }, { key: 'X', o: O('WH-03'), arg: 1, cap: 'Tournez', icon: 'tourn', a: 135 });
      }
    } else if (co.state === 'conv') {
      centre = halte; chips.push({ key: 'W', o: O('MA-01'), cap: 'Avant', icon: 'fwd', a: 0 });
    } else {
      chips.push({ key: 'W', o: O('MA-01'), cap: 'Avant', icon: 'fwd', a: 0 }, { key: 'D', o: O('FD-04'), arg: 1, cap: 'Flanc', icon: 'flR', a: 90 },
        { key: 'X', o: O('FD-05'), cap: 'Demi-tour', icon: 'uturn', a: 157 }, { key: 'S', o: O('MA-02'), cap: 'Arrière', icon: 'back', a: 203 },
        { key: 'A', o: O('FD-04'), arg: -1, cap: 'Flanc', icon: 'flL', a: 270 });
      if (formationName() !== 'columna') chips.push({ key: 'Q', o: O('WH-01'), arg: -1, cap: 'Par peloton', icon: 'wheelL', a: -45 }, { key: 'E', o: O('WH-01'), arg: 1, cap: 'Par peloton', icon: 'wheelR', a: 45 });
      centre = co.atencio ? { kind: 'repos', o: O('FD-03'), cap: 'Repos', key: 'R', icon: 'repos' } : { kind: 'garde', o: O('FD-02'), cap: 'Garde à vous', key: 'G', icon: 'garde' };
    }
    return { chips: chips.filter(c => vis(c.o)), centre: centre && (centre.o === HALTE ? (vis(HALTE) || !HALTE.k ? centre : null) : vis(centre.o) ? centre : null), rim: co.state === 'marxa' && co.mode !== 'enrere' && vis(O('MA-04')) };
  }
  let roseSig = '', ROSE = { chips: [], centre: null }, RIM = [];
  function buildRose(L) {
    for (const n of [...rose.querySelectorAll('.k3,.rimsvg')]) n.remove();
    for (let i = ITEMS.length - 1; i >= 0; i--) if (ITEMS[i].where === 'rose') ITEMS.splice(i, 1);
    RIM = [];
    for (const c of L.chips) {
      const p = at(c.a, CHIP_AT), b = el('div', 'k3', icon(c.icon) + '<span class="l cap3">' + esc(c.cap) + '</span><kbd>' + c.key + '</kbd>');
      b.style.left = f2(p[0]) + 'px'; b.style.top = f2(p[1]) + 'px'; b.dataset.on = c.on ? 1 : '';
      rose.appendChild(b); bind(b, c.o, c.arg, 'rose', c.key); c.b = b;
    }
    if (L.centre) {
      const c = L.centre, b = el('div', 'k3 ctr ' + c.kind, icon(c.icon) + '<span class="l cap3">' + esc(c.cap) + '</span><kbd>' + c.key + '</kbd>');
      b.style.left = ROSE_R + 'px'; b.style.top = ROSE_R + 'px';
      rose.appendChild(b); bind(b, c.o, undefined, 'rose', c.key); c.b = b;
    }
    if (L.rim) {                                            // the pace as the rose's rim: the current pace shows, all three on hover
      const pc = O('MA-04'); let s = '<svg class="rimsvg" viewBox="0 0 244 244">';
      PACES.forEach(([v, lab, a0, a1]) => {
        const o0 = at(a0, RIM_B), o1 = at(a1, RIM_B), i1 = at(a1, RIM_A), i0 = at(a0, RIM_A), mid = (a0 + a1) / 2, m = at(mid, (RIM_A + RIM_B) / 2);
        s += '<g class="rim3" data-pace="' + v + '"><path d="M' + f2(o0[0]) + ' ' + f2(o0[1]) + 'A' + RIM_B + ' ' + RIM_B + ' 0 0 1 ' + f2(o1[0]) + ' ' + f2(o1[1]) + 'L' + f2(i1[0]) + ' ' + f2(i1[1]) +
          'A' + RIM_A + ' ' + RIM_A + ' 0 0 0 ' + f2(i0[0]) + ' ' + f2(i0[1]) + 'Z"/><text text-anchor="middle" transform="translate(' + f2(m[0]) + ' ' + f2(m[1]) + ') rotate(' + mid + ')" y="3.2">' + lab + '</text></g>';
      });
      const svg = el('div', '', s + '</svg>').firstChild; rose.appendChild(svg);
      for (const g of svg.querySelectorAll('.rim3')) {
        const v = g.dataset.pace, k = PACE_KEYS.indexOf(v) + 1;
        g.addEventListener('click', e => { e.stopPropagation(); click(pc, v); });
        hover(g, { o: pc, arg: v, key: String(k), pace: v });
        RIM.push({ g, v }); ITEMS.push({ b: g, o: pc, arg: v, where: 'rose', svg: true });
      }
    }
    for (const l of rose.querySelectorAll('.k3 .l')) fit(l);
    ROSE = L;
  }

  // ---- the board: every other order at once (OrderPanel._board_defs) ----
  const B = (id, arg, cap, ic, fr) => ({ t: 'b', items: [[id, arg]], cap, icon: ic, fr: fr || 1 });
  const SP = (cap, ic, parts) => ({ t: 'sp', cap, icon: ic, items: parts, fr: 1 });
  const GROUPS = [
    { id: 'form', name: 'Formacions', w: 236, rows: [[B('CD-05', undefined, 'En bataille', 'bataille'), B('CD-06', undefined, 'Contremarche', '')], [B('WH-04', undefined, 'En ligne', 'ligne'), B('SR-01', undefined, 'Serrez rangs', 'serrez')],
      [SP('Alignement', 'align', [['CD-03', -1], ['CD-03', 1]])], [B('SK-09', undefined, 'Ralliement', ''), B('SK-10', undefined, 'Formez le peloton', '')]] },
    { id: 'arm', name: 'Mosquet', w: 236, rows: [[B('MD-01', undefined, 'Portez', 'portez'), B('MD-02', undefined, 'Reposez', 'reposez')], [B('LS-01', undefined, 'Chargez', 'chargez'), B('MD-10', undefined, 'Croisez', 'croisez')],
      [B('FI-01', undefined, 'Apprêtez', 'appret'), SP('Joue', 'joue', [['FI-02', -1], ['FI-02', undefined], ['FI-02', 1]])], [B('FI-03', undefined, 'Redressez', 'redressez'), { t: 'feu', items: [['FI-04']], cap: 'Feu!', key: 'F', fr: 1.25 }]] },
    { id: 'tir', name: 'Tiradors', w: 312, rows: [[SP('En tirailleurs', 'tirail', [['SK-01', -1], ['SK-02', undefined], ['SK-01', 1]]), B('SK-07', undefined, 'Feu en avançant', 'skfwd')],
      [SP('Serrez les files', 'skserrez', [['SK-04', -1], ['SK-05', undefined], ['SK-04', 1]]), B('SK-06', undefined, 'Feu en place', 'skplace')],
      [Object.assign(SP('Serrez', 'skline', [['SK-11', -1], ['SK-11', 1]]), { ud: true }), B('SK-08', undefined, 'Feu en reculant', 'skback')], [{ t: 'go', items: [], cap: 'Avancez!', key: 'F', fr: 1 }, B('SK-RL', undefined, 'Roulement', '', 0.5), B('SK-RC', undefined, 'Chien', '', 0.5)]] }
  ];
  const cellVis = it => it.t === 'go' ? !!(level && level.skirm) && tutUnlocked('skirm') : it.items.some(([id]) => vis(O(id)));
  let boardSig = '', goBtn = null, armSmall = null, tirSmall = null, BW = 0, BH = 0;
  function buildBoard() {
    board.innerHTML = ''; for (let i = ITEMS.length - 1; i >= 0; i--) if (ITEMS[i].where === 'board') ITEMS.splice(i, 1);
    goBtn = armSmall = tirSmall = null;
    const tir = GROUPS[2].rows.flat().some(cellVis);
    for (const g of GROUPS) {
      if (!g.rows.flat().some(cellVis)) continue;
      const w = g.id === 'arm' && tir ? 220 : g.w, grp = el('div', 'grp'); grp.style.width = w + 'px';
      const gh = el('div', 'gh', '<b>' + g.name + '</b><small></small>'); grp.appendChild(gh);
      if (g.id === 'arm') armSmall = gh.querySelector('small'); else if (g.id === 'tir') tirSmall = gh.querySelector('small');
      for (const r of g.rows) {
        const row = el('div', 'row'), tot = r.reduce((s, it) => s + it.fr, 0), avail = w - 6 * (r.length - 1);
        for (const it of r) {
          const cw = Math.round(avail * it.fr / tot);
          let c;
          if (it.t === 'sp') {
            c = el('div', 'c3 sp');
            const fr = it.items.length === 3 ? [1, 1.4, 1] : [1, 1];
            it.items.forEach(([id, arg], i) => {
              const pt = el('div', 'pt ' + (i === 0 ? 'lft' : i === it.items.length - 1 ? 'rgt' : 'mid'), it.ud ? (i === 0 ? '↓' : '↑') : i === 0 ? '‹' : i === it.items.length - 1 ? '›' : '');
              pt.style.flex = fr[i] + ' 1 0'; c.appendChild(pt);
              bind(pt, O(id), arg, 'board', '');
            });
            c.appendChild(el('span', 'sl', icon(it.icon) + '<span class="l cap3">' + esc(it.cap) + '</span>'));
          } else if (it.t === 'go') {
            c = el('div', 'c3 go', icon('go') + '<span class="l cap3">Avancez!</span><kbd>F</kbd>'); goBtn = c;
            c.onclick = e => { e.stopPropagation(); if (!c.classList.contains('off')) skGo(); };
            hover(c, { go: true });
          } else {
            const [id, arg] = it.items[0];
            c = el('div', 'c3' + (it.t === 'feu' ? ' feu' : '') + (it.icon ? '' : ' ni'), (it.icon ? icon(it.icon) : '') + '<span class="l cap3">' + esc(it.cap) + '</span>' + (it.key ? '<kbd>' + it.key + '</kbd>' : ''));
            bind(c, O(id), arg, 'board', it.key || '');
          }
          c.style.width = cw + 'px';
          if (it.key) c.querySelector('.l').style.paddingRight = '10px';
          if (!cellVis(it)) c.classList.add('hide');
          row.appendChild(c);
        }
        grp.appendChild(row);
      }
      board.appendChild(grp);
    }
    board.style.display = board.children.length ? 'flex' : 'none';
    for (const l of board.querySelectorAll('.l')) fit(l);
    BW = board.offsetWidth; BH = board.offsetHeight;
  }

  // ---- the round minimap with the compass ring, Centrar above it ----
  const mapctl = document.getElementById('mapctl');
  const ring = el('div'); ring.id = 'ring3';
  {
    let s = '<svg viewBox="0 0 232 232"><circle cx="116" cy="116" r="100" fill="none" style="stroke:var(--ggold);stroke-opacity:.7" stroke-width="1.2"/>';
    for (let i = 0; i < 24; i++) {
      const a = i * 15 * Math.PI / 180, r1 = 104, r2 = i % 6 === 0 ? 112 : 108;
      s += '<line x1="' + f2(116 + Math.sin(a) * r1) + '" y1="' + f2(116 - Math.cos(a) * r1) + '" x2="' + f2(116 + Math.sin(a) * r2) + '" y2="' + f2(116 - Math.cos(a) * r2) + '" style="stroke:var(--ggold);stroke-opacity:.7" stroke-width="1"/>';
    }
    s += '<g id="ringV3"><text x="116" y="13" text-anchor="middle" font-family="Barlow Semi Condensed,Avenir Next Condensed,sans-serif" font-weight="700" font-size="11" style="fill:var(--ggold)">N</text>';
    s += '<path d="M116 -6 L121 3 L111 3 Z" fill="#c9473a"/></g></svg>';   // the N and its mark turn with the map (minimap.js)
    ring.innerHTML = s;
  }
  const ringHit = el('div'); ringHit.id = 'ringHit3'; ringHit.title = 'Brúixola: el nord a dalt';
  ringHit.onclick = () => { rotGoal = 0; INPUT.compass = true; };
  mapctl.appendChild(ring); mapctl.appendChild(ringHit);
  const ctr = el('div', 'g3', icon('centre') + '<span class="l cap3">Centrar</span><kbd>V</kbd>'); ctr.id = 'ctrBtn3'; ctr.title = 'Centrar la càmera i seguir la unitat (V)';
  ctr.onclick = () => centreCam(); g3.appendChild(ctr);
  const mic = el('div', 'g3', ICONS.mic + '<span class="l cap3">Veu</span>'); mic.id = 'micBtn3'; mic.title = 'Activar el mode de veu (cridar les ordres)';
  mic.onclick = e => { e.stopPropagation(); voiceToggle(); }; g3.appendChild(mic);   // updVoicePill marks it .on; tutUpdate highlights it (hlMic)

  // ---- the theme is chosen in Configuració → Gràfics (config.js) ----
  window.UI3 = Object.assign(window.UI3 || {}, { getTheme, setTheme });
  setTheme(getTheme());

  // ---- keys by place on the rose (OrderPanel key handling) ----
  const KEY_ORDER = { q: ['MA-07', -1], w: ['MA-01'], e: ['MA-07', 1], a: ['FD-04', -1], d: ['FD-04', 1], s: ['MA-02'], x: ['FD-05'] };
  function chain() {                                       // F: the fire chain (Apprêtez, Joue, Feu!) or Avancez! / Reculez!
    if (tutLocked()) return;
    if (co.sk && !co.sk.end) { skGo(); return; }
    if (!(level && level.musket)) return;
    press(O(co.arm === 'joue' ? 'FI-04' : co.arm === 'apprete' ? 'FI-02' : 'FI-01'));
  }
  const pickOpen = id => { const p = document.getElementById(id); return p && p.classList.contains('open') ? p : null; };
  window.addEventListener('keydown', e => {
    if (screen !== 'game' || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (e.key === '?') {
      const box = level && level.interlude ? keysW : keys; if (box === keysW && keysW.style.display !== 'flex') keysWalk();
      box.style.display = box.style.display === 'flex' ? 'none' : 'flex'; e.preventDefault(); return;
    }
    if (tutOpen()) return;
    if (level && level.interlude) {                        // a walking interlude has its own keys (interlude.js); only Centrar and the interface here
      const k = e.key.toLowerCase();
      if (k === 'v') centreCam(); else if (k === 'h') document.body.classList.toggle('hud3off'); else return;
      e.preventDefault(); e.stopImmediatePropagation(); return;
    }
    const sp = pickOpen('skPick');                         // the paces picker: Enter runs, Esc closes, − / + change
    if (sp && (e.key === 'Enter' || e.key === 'Escape' || e.key === '-' || e.key === '+')) {
      sp.querySelector(e.key === 'Enter' ? '.ok' : e.key === 'Escape' ? '.x' : e.key === '-' ? '.m' : '.pl').click();
      e.preventDefault(); e.stopImmediatePropagation(); return;
    }
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    let used = true;
    if (e.code === 'Space' && VOICE.on && VOICE.opt.mode === 'ptt') return;   // the voice's push to talk (index.html) keeps the space bar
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

  // ---- the reason line (OrderPanel._reason_parts) ----
  function goWhy() {
    const sk = co.sk, mv = !!sk && !sk.end && (sk.mode === 'avant' || sk.mode === 'arriere');
    if (!mv) return 'només amb Feu en avançant o Feu en reculant';
    if (sk.go) return 'esperant que els homes acabin de carregar';
    if (co.state === 'auto' || sk.stage === 'retire') return 'ara no es pot: la unitat es retira o maniobra';
    return null;
  }
  function describe(o, arg, key, gloss) {
    const a = o.avail(arg);
    return '<span class="a">' + esc(orderTitle(o, arg)) + '</span>' + (key ? '<span class="m">&nbsp; [' + esc(key) + ']</span>' : '') +
      (gloss || o.gl ? '<span class="gl">&nbsp; · &nbsp;' + esc(gloss || o.gl) + '</span>' : '') + (a === true ? '' : '<span class="r">&nbsp; — &nbsp;' + esc(a) + '</span>');
  }
  function reasonHTML() {
    if (performance.now() < flashT) return '<span class="r" style="font-weight:700">' + esc(FLASH) + '</span>';
    const h = HOV;
    if (h && h.go) {
      const back = !!co.sk && co.sk.mode === 'arriere', w = goWhy();
      return '<span class="a">' + (back ? 'Reculez!' : 'Avancez!') + '</span><span class="m">&nbsp; [F]</span><span class="gl">&nbsp; · &nbsp;el rengle que toca salta ' + (back ? SKCFG.ret : SKCFG.adv) + ' passos</span>' +
        (w ? '<span class="r">&nbsp; — &nbsp;' + esc(w) + '</span>' : '');
    }
    if (h && h.o) return describe(h.o, h.arg, h.key, h.pace ? PACE_GL[h.pace] : '');
    if (armMode()) return co.loaded ? '<span class="ld">●&nbsp; Carregats</span><span class="m">&nbsp; · &nbsp;F: Apprêtez, Joue, Feu!</span>'
      : '<span class="m" style="font-weight:700">Sense carregar</span><span class="m">&nbsp; · &nbsp;Mosquet → Chargez</span>';
    return '';
  }
  let reasonLast = null;

  // ---- every frame ----
  const _ruc = renderUnitControls;
  renderUnitControls = function () {
    const r = _ruc.apply(this, arguments);
    if (screen !== 'game' || !level) return r;
    LOCK = tutLocked(); HL = tutOn() && !LOCK ? tutHL() : [];
    const ST = LOCK && level.tutorial ? level.tutorial.steps[TUT.step] : null, SHOW = (ST && ST.show) || [], shown = c => SHOW.includes(c); document.body.classList.toggle('showhl', SHOW.length > 0);   // while a card explains some buttons, those buttons pulse (owner, 23 December 2026)
    const L = roseLayout(), sig = [L.chips.map(c => c.o.id + c.arg).join(','), L.centre && L.centre.kind + L.centre.cap, L.rim].join('|');
    if (sig !== roseSig) { roseSig = sig; buildRose(L); } else { ROSE.chips = L.chips; L.chips.forEach((c, i) => { const b = rose.querySelectorAll('.k3:not(.ctr)')[i]; if (b) b.dataset.on = c.on ? 1 : ''; }); }
    const bsig = [curLevel, GROUPS.map(g => g.rows.flat().map(it => cellVis(it) ? 1 : 0).join('')).join('/')].join('|');
    if (bsig !== boardSig) { boardSig = bsig; buildBoard(); }
    for (const it of ITEMS) {
      const s = state(it.o, it.arg), cl = it.b.classList;
      cl.toggle('off', !s.ok); cl.toggle('sel', s.sel); cl.toggle('hl3', s.hl || SHOW.length > 0 && (cmdsOf(it.o, it.arg) || []).some(shown));
      if (it.svg) continue;
    }
    for (const b of rose.querySelectorAll('.k3:not(.ctr)')) b.classList.toggle('on', !!b.dataset.on);
    for (const sp of board.querySelectorAll('.c3.sp')) sp.classList.toggle('off', ![...sp.querySelectorAll('.pt')].some(p => !p.classList.contains('off')));
    for (const { g, v } of RIM) { g.classList.toggle('sel', co.pace === v); g.classList.toggle('hl3', co.pace !== v && HL.includes('p_' + v)); }   // the tutorial points at a pace: that rim piece shows and pulses
    if (goBtn) {
      const w = goWhy(); goBtn.classList.toggle('off', !!w || LOCK || !!pendingCmd);
      goBtn.classList.toggle('hl3', shown('avancez') || !w && !LOCK && (HL.includes('avancez') || HL.includes('reculez')));
      goBtn.querySelector('.l').textContent = co.sk && co.sk.mode === 'arriere' ? 'Reculez!' : 'Avancez!';
    }
    { const pk = document.getElementById('skPick'), ok = pk && pk.querySelector('.ok'); if (ok) ok.classList.toggle('hl3', HL.some(c => /^sk/.test(c))); }   // the steps chosen: Executar
    if (armSmall) { const m = armMode(); armSmall.textContent = m ? (co.loaded ? '● carregats' : 'sense carregar') : ''; armSmall.classList.toggle('ld', m && !!co.loaded); }
    if (tirSmall) tirSmall.textContent = SKCFG.adv + ' passos per salt';
    ctr.classList.toggle('hl3', HL.includes('centrar')); ring.classList.toggle('hl3', HL.includes('compass'));
    const v = document.getElementById('ringV3'); if (v) v.setAttribute('transform', 'rotate(' + (rot * 180 / Math.PI).toFixed(1) + ' 116 116)');
    // the unit card's title, as in the port
    const t = document.getElementById('ucTitle');
    if (t && !t.querySelector('.h')) t.innerHTML = '<span class="h">La unitat</span><small>' + co.members.length + ' homes</small>';
    // layout: the board between the rose and the map, scaled down when the window is narrow; the reason line and the pickers over it
    const vw = window.innerWidth, left = 20 + 244 + 16, right = vw - 20 - 232 - 16, room = Math.max(200, right - left);
    const sc = BW ? Math.min(1, room / BW) : 1, bx = left + Math.max(0, (room - BW * sc) / 2), cx = bx + BW * sc / 2;
    board.style.left = bx.toFixed(0) + 'px'; board.style.transform = 'scale(' + sc.toFixed(3) + ')';
    const top = 20 + BH * sc + 8, html = reasonHTML();
    if (html !== reasonLast) { reasonLast = html; reason.innerHTML = html; }
    reason.style.display = html ? 'flex' : 'none';
    const rw = Math.min(Math.max(BW * sc, 520), room);
    reason.style.width = rw + 'px'; reason.style.left = Math.max(20, Math.min(vw - 20 - rw, cx - rw / 2)).toFixed(0) + 'px'; reason.style.bottom = top + 'px';
    for (const id of ['skPick', 'rlPick']) { const p = document.getElementById(id); if (p) { p.style.left = cx.toFixed(0) + 'px'; p.style.bottom = (top + 32 + 8) + 'px'; } }
    { const vp = document.getElementById('vpill'); if (vp) { vp.style.left = cx.toFixed(0) + 'px'; vp.style.bottom = (top + 32 + 8) + 'px'; } }   // the voice line, over the reason line
    return r;
  };
  // rebuild the board when a level starts (its orders depend on the level)
  const _sl = startLevel;
  startLevel = function () { roseSig = ''; boardSig = ''; HOV = null; const r = _sl.apply(this, arguments); setTimeout(() => { resizeCanvas(); lastKey = ''; }, 0); return r; };
  window.addEventListener('resize', () => { resizeCanvas(); boardSig = ''; });
  document.fonts && document.fonts.ready.then(() => { boardSig = ''; roseSig = ''; });
})();

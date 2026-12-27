// 9e Simulator · web3d prototype: the open world's interface (owner, 3 December 2026: "un menu amb icones com a la resta de
// jocs", in the glass of the battle interface, light and dark, round-cornered).
//
// - The menu: a column of glass icon buttons on the right of the screen, each with its key: the map (M), the diary of
//   orders and errands (L), the company (P), the stores (I), the finds (O), the camp (K) and the thing at hand (E, lit
//   only when there is one). A dot on a button says that something there wants a look.
// - The book: one glass window with tabs (Diari, Companyia, Magatzem, Troballes). Companyia is company.js's screen of
//   the men; the others are drawn here. The diary explains the three kinds of thing the world asks of the player:
//   the orders (★, the campaign's missions, one after the other), the errands (❗, favours the country people ask,
//   optional, rewarded in bread, morale or pay) and the finds (◆ ✉ ? ✪, things to discover on the way). Each order and
//   errand shows its steps, the current one marked, and «Seguir» points the compass, the minimap and the map at it.
// - The talk box: conversations as in other games, at the bottom of the screen: the portrait and the name of the one who
//   speaks, the words line by line (E, Space or a click goes on), and at the end the answers, numbered (keys 1–5).
//   people.js and shops.js speak through it (window.DLG).
// - Errands register here (window.JOURNAL.quest) with their steps; the diary and the trackers read them.
// The world's rules (world.js, company.js) are not changed. The texts are in Catalan; the English is in i18n/en.json.
(() => {
  'use strict';
  const tr = s => (typeof i18nTr === 'function' ? i18nTr(s) : s);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const WD = () => window.WORLD, IL = () => window.INTERLUDE;
  const inWorld = () => !!(WD() && WD().inWorld());
  const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

  // ---------- the icons (32 × 32, stroked, as ui.js) ----------
  const P = (d, x = '') => '<path d="' + d + '" ' + x + '/>';
  const ICON = {
    map: () => P('M4 8l8-3 8 3 8-3v19l-8 3-8-3-8 3z') + P('M12 5v19M20 8v19'),
    diary: () => P('M7 4h16a2 2 0 0 1 2 2v22H9a2 2 0 0 1-2-2z') + P('M7 24a2 2 0 0 1 2-2h16') + P('M12 9h8M12 13h8M12 17h5') + P('M20 4v7l2-1.5 2 1.5V4', 'fill="currentColor" stroke="none"'),
    company: () => '<circle cx="16" cy="9" r="3.4"/><circle cx="7.5" cy="12" r="2.6"/><circle cx="24.5" cy="12" r="2.6"/>' + P('M10 26v-3a6 6 0 0 1 12 0v3M2.5 25v-2a5 5 0 0 1 7-4.6M29.5 25v-2a5 5 0 0 0-7-4.6'),
    stores: () => P('M9 11h14l2 16H7z') + P('M12 11V8a4 4 0 0 1 8 0v3') + P('M11 17h10'),
    finds: () => P('M16 3l3.6 7.6 8.4 1.1-6.1 5.8 1.5 8.3L16 21.8 8.6 25.8l1.5-8.3L4 11.7l8.4-1.1z'),
    stories: () => P('M16 8c-3-2-7-2.5-11-2v19c4-.5 8 0 11 2 3-2 7-2.5 11-2V6c-4-.5-8 0-11 2z') + P('M16 8v19') + P('M9 12h4M9 16h4M19 12h4M19 16h4'),
    camp: () => P('M3 27h26M16 6L5 27M16 6l11 21M16 6v21M12.5 27L16 19l3.5 8'),
    act: () => P('M16 4v14') + '<circle cx="16" cy="24" r="1.8" fill="currentColor"/>' + '<circle cx="16" cy="16" r="13"/>',
    order: () => P('M16 3l3.6 7.6 8.4 1.1-6.1 5.8 1.5 8.3L16 21.8 8.6 25.8l1.5-8.3L4 11.7l8.4-1.1z', 'fill="currentColor" stroke="none"'),
    errand: () => P('M16 5v13') + '<circle cx="16" cy="25" r="1.9" fill="currentColor"/>',
    track: () => '<circle cx="16" cy="16" r="10"/><circle cx="16" cy="16" r="3" fill="currentColor"/>' + P('M16 2v6M16 24v6M2 16h6M24 16h6'),
    close: () => P('M8 8l16 16M24 8L8 24')
  };
  const icon = n => '<svg class="i" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + (ICON[n] ? ICON[n]() : '') + '</svg>';

  // ---------- the portraits of the country people (only low-poly pictures; owner, 16 December 2026: no drawing anywhere) ----------
  // the low-poly portraits of the country people (img/people, owner 14 December 2026): two or three faces per kind and sex
  const FACES = { farmer: { m: ['farmer-m1', 'farmer-m2'], f: ['farmer-f1', 'farmer-f2'] }, walker: { m: ['walker-m1', 'walker-m2', 'walker-m3'], f: ['walker-f1', 'walker-f2', 'walker-f3'] },
    washer: { m: ['walker-m1'], f: ['washer-f1', 'washer-f2'] }, priest: { m: ['priest-m1', 'priest-m2'], f: ['walker-f2'] }, child: { m: ['child-m1'], f: ['child-f1'] },
    refugee: { m: ['refugee-m1'], f: ['refugee-f1'] }, keeper: { m: ['keeper-m1', 'keeper-m2'], f: ['keeper-f1', 'keeper-f2'] }, carter: { m: ['carter-m1', 'carter-m2'], f: ['walker-f1'] } };
  // the shopkeepers by trade (shops.js passes 'shop:<kind>')
  const SHOPFACE = { armourer: 'keeper-m2', cobbler: 'keeper-m2', tailor: 'walker-m1', baker: 'keeper-m1', tavern: 'keeper-m1', surgeon: 'walker-m3', cantiniere: 'keeper-m1' };
  const face = file => '<img src="img/people/' + file + '.webp" alt="" style="width:100%;height:100%;object-fit:cover;object-position:50% 22%;display:block">';
  const face2 = src => '<img src="' + src + '" alt="" style="width:100%;height:100%;object-fit:cover;object-position:50% 22%;display:block">';
  function portrait(role, f, seed = 0) {
    if (role.startsWith('shop:')) { const k = role.slice(5); if (f) return face(k === 'tavern' || k === 'baker' || k === 'cantiniere' ? 'keeper-f1' : 'keeper-f2'); return face(SHOPFACE[k] || 'keeper-m1'); }
    const L = FACES[role] && FACES[role][f ? 'f' : 'm'];
    if (L) return face(L[Math.abs(seed | 0) % L.length]);
    if (role === 'soldier') return face2('img/av/lp/' + ['lefon', 'biberon', 'louis'][Math.abs(seed | 0) % 3] + '.webp');
    const W = FACES.walker[f ? 'f' : 'm']; return face(W[Math.abs(seed | 0) % W.length]);
  }
  const BIBERON = { name: 'Biberon', role: 'chasseur del 9e', img: 'img/av/lp/biberon.webp' };

  // ---------- the style ----------
  const css = document.createElement('style');
  css.textContent = `
    /* the world's cards and the company screen, in the glass (they were paper-coloured web cards) */
    #wCard{background:rgba(6,10,20,.34)!important}
    #wCard .card:not(.paper),#coPanel .cc,#jPanel .jc{background:var(--gf)!important;-webkit-backdrop-filter:blur(16px) saturate(1.15);backdrop-filter:blur(16px) saturate(1.15);
      border:1px solid var(--ge)!important;border-radius:18px!important;box-shadow:var(--gsh),0 24px 60px rgba(0,0,0,.25)!important;color:var(--gt)!important;font-family:var(--glab)}
    #wCard .card.paper{border-radius:16px!important;border-top-width:1px!important;box-shadow:0 24px 60px rgba(0,0,0,.35)!important}
    #wCard .card:not(.paper) h3,#coPanel h3,#jPanel h3{font:italic 600 32px/1.05 var(--ghead)!important;color:var(--ga)!important;letter-spacing:0}
    #wCard .card:not(.paper) p{color:var(--gt)!important;font:500 17px/1.5 var(--glab)}
    #wCard .card:not(.paper) small.k,#coPanel small.k,#jPanel small.k{color:var(--gtm)!important;font:700 11.5px var(--glab);letter-spacing:.1em;text-transform:uppercase}
    #wCard .card:not(.paper) .eff,#coPanel .box,#coPanel .ex .eff{background:var(--gc)!important;border:1px solid var(--gce)!important;color:var(--gt)!important;border-radius:12px!important}
    #coPanel .box b,#coPanel .box .h{color:var(--ga)!important} #wCard .card:not(.paper) .shop em{color:var(--gtm)!important}
    #wCard .card:not(.paper) td{border-color:var(--grule)!important} #wCard .card:not(.paper) td.r{color:var(--gtm)!important}
    #coPanel{background:rgba(6,10,20,.34)!important;align-items:center!important}
    #coPanel .cc{width:min(1440px,calc(100vw - 48px))!important;padding:18px 26px 18px!important;max-height:calc(100vh - 48px);overflow:auto}
    #coPanel th{color:var(--gtm)!important;border-bottom:1px solid var(--grule)!important;background:var(--sheet)!important}
    #coPanel td{border-bottom:1px solid var(--grule)!important;color:var(--gt)} #coPanel td.nm{font:600 17px var(--ghead)!important;color:var(--gt)!important}
    #coPanel td.st,#coPanel td.v{color:var(--gt)!important} #coPanel td.st.bad,#coPanel td.v.bad{color:var(--gredt)!important}
    #coPanel td.nm em{color:var(--chasseur)!important} #coPanel .bar{background:var(--gtrack)!important}
    #coPanel .seg{border:1px solid var(--gce)!important;border-radius:9px!important} #coPanel .seg button{color:var(--gt)!important}
    #coPanel .seg button.on{background:var(--gsel)!important;color:#fff!important} #coPanel .row small{color:var(--gtm)!important}
    #coPanel .ex .hon span,#wCard .hon span{background:var(--gsel)!important;color:#fff!important;border-radius:8px!important}
    #wCard .card:not(.paper) button,#coPanel button,#jPanel button,#wDlg button{font:700 13px var(--glab)!important;letter-spacing:.05em;text-transform:uppercase;border-radius:10px!important;
      background:var(--gc)!important;border:1px solid var(--gce)!important;color:var(--gt)!important;box-shadow:none!important;cursor:pointer;width:auto}
    #wCard .card:not(.paper) button:hover:not([disabled]),#coPanel button:hover:not([disabled]),#jPanel button:hover:not([disabled]){background:var(--gch)!important;border-color:var(--ga)!important}
    #wCard .card:not(.paper) button.btn-main,#coPanel button.btn-main,#jPanel button.btn-main{background:var(--ga)!important;color:var(--gai)!important;border-color:var(--ga)!important}
    #wCard .card:not(.paper) button[disabled],#coPanel button[disabled],#jPanel button[disabled]{opacity:.35;cursor:default}
    #coPanel .acts button{padding:.28rem .5rem!important;font-size:12px!important}

    /* the menu */
    body.wrld #mapctl{width:292px!important;height:292px!important} body.wrld #mapctl .mmbox{width:260px!important;height:260px!important} body.wrld #ctrBtn3,body.wrld #micBtn3{bottom:320px!important}
    /* short windows (a 14-inch MacBook, owner 16 December 2026): the menu's buttons shrink to fit above Centrar; below 860 px
       of height Centrar and Veu move to the minimap's left so the menu never covers them */
    @media (max-height:860px){body.wrld #ctrBtn3{bottom:268px!important;right:300px!important} body.wrld #micBtn3{bottom:232px!important;right:300px!important}}
    #wMenu{position:fixed;right:20px;top:128px;z-index:6;display:none;flex-direction:column;gap:8px;padding:8px;border-radius:18px}
    body.wrld #wMenu{display:flex} body.hud3off #wMenu{display:none}
    #wMenu{--wmb:clamp(34px,calc((100vh - 584px) / 8),54px)}
    #wMenu button{position:relative;width:var(--wmb);height:var(--wmb);border-radius:14px;border:1px solid var(--gce);background:var(--gc);color:var(--gt);display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;margin:0;transition:background .15s,border-color .15s,transform .1s}
    #wMenu button:hover{background:var(--gch);border-color:var(--ga)} #wMenu button:active{transform:scale(.95)}
    #wMenu button svg.i{width:calc(var(--wmb) * .5);height:calc(var(--wmb) * .5)}
    #wMenu button kbd{position:absolute;right:4px;bottom:3px;font:700 10px var(--glab);color:var(--gtm);border:0;background:none;padding:0}
    #wMenu button .tip{position:absolute;right:calc(var(--wmb) + 12px);top:50%;transform:translateY(-50%);white-space:nowrap;padding:6px 11px;border-radius:9px;background:var(--gf);border:1px solid var(--ge);
      -webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);font:700 12.5px var(--glab);letter-spacing:.05em;text-transform:uppercase;color:var(--gt);opacity:0;pointer-events:none;transition:opacity .15s;box-shadow:var(--gsh)}
    #wMenu button:hover .tip{opacity:1}
    #wMenu button .tip small{display:block;font:600 11.5px var(--glab);text-transform:none;letter-spacing:0;color:var(--gtm);margin-top:2px}
    #wMenu button.dot::after{content:'';position:absolute;right:5px;top:5px;width:9px;height:9px;border-radius:50%;background:var(--gred);box-shadow:0 0 0 2px var(--gf)}
    #wMenu button.off{opacity:.38} #wMenu button.lit{border-color:var(--ga);background:var(--gch);color:var(--ga);animation:wmlit 1.4s ease-in-out infinite}
    @keyframes wmlit{50%{box-shadow:0 0 0 4px rgba(227,193,114,.18)}}
    #wMenu hr{border:0;border-top:1px solid var(--grule);margin:2px 6px}
    #wMenu button.zz{display:none} #wMenu button.nw{border-color:var(--ga);color:var(--ga);animation:wmnew 1.1s ease-in-out infinite}
    @keyframes wmnew{50%{box-shadow:0 0 0 6px rgba(227,193,114,.28);transform:scale(1.06)}}
    #wWake{position:fixed;left:50%;top:132px;transform:translate(-50%,-12px);z-index:42;display:flex;flex-direction:column;gap:8px;padding:12px 18px 14px;border-radius:16px;opacity:0;pointer-events:none;transition:opacity .4s,transform .4s;min-width:300px}
    #wWake.on{opacity:1;transform:translate(-50%,0)}
    #wWake>b{font:700 11.5px var(--glab);letter-spacing:.12em;text-transform:uppercase;color:var(--gtm);text-align:center}
    #wWake .r{display:flex;flex-wrap:wrap;justify-content:center;gap:8px 16px}
    #wWake .f{display:flex;align-items:center;gap:9px} #wWake .f .ic{width:36px;height:36px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:var(--gc);border:1px solid var(--ge);color:var(--ga)}
    #wWake .f .ic svg.i{width:20px;height:20px} #wWake .f span{font:italic 600 19px/1.1 var(--ghead);color:var(--ga)} #wWake .f small{display:block;font:700 11px var(--glab);letter-spacing:.06em;color:var(--gtm);font-style:normal}

    /* the book */
    #jPanel{position:fixed;inset:0;z-index:97;display:none;align-items:center;justify-content:center;background:rgba(6,10,20,.34)}
    #jPanel.show{display:flex}
    #jPanel .jc{width:min(1180px,calc(100vw - 48px));height:min(760px,calc(100vh - 48px));box-sizing:border-box;padding:18px 26px 20px;display:flex;flex-direction:column;overflow:hidden}
    .qtabs{display:flex;align-items:center;gap:6px;margin:0 0 14px;padding-bottom:12px;border-bottom:1px solid var(--grule)}
    .qtabs button.qt{display:flex;align-items:center;gap:8px;padding:8px 14px!important;border-radius:11px!important;background:transparent!important;border:1px solid transparent!important}
    .qtabs button.qt svg.i{width:20px;height:20px} .qtabs button.qt kbd{font:700 10.5px var(--glab);color:var(--gtm);border:1px solid var(--gce);border-radius:5px;padding:0 4px}
    .qtabs button.qt.on{background:var(--gch)!important;border-color:var(--ga)!important;color:var(--ga)!important}
    .qtabs .sp{flex:1} .qtabs .day{font:600 13px var(--glab);color:var(--gtm);margin-right:8px}
    .qtabs button.qx{width:38px;height:38px;padding:0!important;display:flex;align-items:center;justify-content:center} .qtabs button.qx svg.i{width:18px;height:18px}
    #jPanel .jb{flex:1;min-height:0;display:flex;gap:18px}
    #jPanel .jl{width:340px;flex:none;overflow:auto;padding-right:6px}
    #jPanel .jr{flex:1;overflow:auto;padding:4px 6px 4px 18px;border-left:1px solid var(--grule)}
    #jPanel .sec{font:700 11.5px var(--glab);letter-spacing:.1em;text-transform:uppercase;color:var(--gtm);margin:14px 0 6px}
    #jPanel .sec:first-child{margin-top:0}
    #jPanel .it{display:flex;align-items:flex-start;gap:10px;width:100%;text-align:left;padding:10px 12px!important;margin:0 0 6px;text-transform:none!important;letter-spacing:0!important;font:600 15px/1.25 var(--glab)!important}
    #jPanel .it svg.i{width:20px;height:20px;flex:none;margin-top:1px} #jPanel .it.order svg.i{color:#e2685a} #jPanel .it.errand svg.i{color:var(--ga)}
    #jPanel .it small{display:block;font:500 12.5px var(--glab);color:var(--gtm);margin-top:2px}
    #jPanel .it.on{background:var(--gch)!important;border-color:var(--ga)!important} #jPanel .it.done{opacity:.6}
    #jPanel .it .tk{margin-left:auto;color:var(--ga)} #jPanel .it .tk svg.i{width:16px;height:16px}
    #jPanel .kind{display:inline-block;font:700 11px var(--glab);letter-spacing:.08em;text-transform:uppercase;padding:3px 8px;border-radius:7px;background:var(--gc);border:1px solid var(--gce);color:var(--gtm);margin-right:6px}
    #jPanel .kind.order{color:#e2685a;border-color:rgba(226,104,90,.45)} #jPanel .kind.errand{color:var(--ga);border-color:var(--ge)}
    #jPanel .who{font:600 14px var(--glab);color:var(--gtm);margin:4px 0 12px}
    #jPanel .txt{font:500 16.5px/1.55 var(--glab);color:var(--gt);margin:0 0 14px}
    #jPanel .quote{font:italic 600 18px/1.45 var(--ghead);color:var(--gt);border-left:3px solid var(--ge);padding:2px 0 2px 14px;margin:0 0 14px}
    #jPanel ol.steps{list-style:none;margin:0 0 14px;padding:0;counter-reset:st}
    #jPanel ol.steps li{counter-increment:st;position:relative;padding:8px 10px 8px 42px;margin:0 0 4px;border-radius:10px;font:500 15.5px/1.4 var(--glab);color:var(--gtm)}
    #jPanel ol.steps li::before{content:counter(st);position:absolute;left:10px;top:7px;width:22px;height:22px;border-radius:50%;border:1px solid var(--gce);font:700 12px/22px var(--glab);text-align:center}
    #jPanel ol.steps li.ok{text-decoration:line-through;opacity:.6} #jPanel ol.steps li.ok::before{content:'✓';background:var(--gsel);border-color:var(--gsel);color:#fff}
    #jPanel ol.steps li.now{background:var(--gc);border:1px solid var(--ge);color:var(--gt);font-weight:600} #jPanel ol.steps li.now::before{background:var(--ga);color:var(--gai);border-color:var(--ga)}
    #jPanel .rw{font:600 14.5px var(--glab);color:var(--gt);padding:10px 12px;border-radius:10px;background:var(--gc);border:1px solid var(--gce);margin:0 0 14px}
    #jPanel .rw b{color:var(--ga)}
    #jPanel .legend{display:grid;grid-template-columns:28px 1fr;gap:8px 10px;font:500 14.5px/1.45 var(--glab);color:var(--gt);margin:0 0 16px;padding:12px 14px;border-radius:12px;background:var(--gc);border:1px solid var(--gce)}
    #jPanel .legend span:nth-child(odd){font-size:19px;text-align:center} #jPanel .legend b{color:var(--ga)}
    #jPanel .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px}
    #jPanel .tile{padding:14px 16px;border-radius:14px;background:var(--gc);border:1px solid var(--gce)}
    #jPanel .tile .h{display:flex;align-items:center;gap:8px;font:700 12px var(--glab);letter-spacing:.08em;text-transform:uppercase;color:var(--gtm)}
    #jPanel .tile .n{font:600 30px/1.1 var(--ghead);color:var(--ga);margin:6px 0 4px} #jPanel .tile .n small{font:600 15px var(--glab);color:var(--gtm)}
    #jPanel .tile p{font:500 14px/1.45 var(--glab);color:var(--gt);margin:0}
    #jPanel .tile .bar{height:7px;border-radius:4px;background:var(--gtrack);overflow:hidden;margin:6px 0 8px} #jPanel .tile .bar i{display:block;height:100%;border-radius:4px}
    #jPanel .tile button{margin-top:10px;padding:.35rem .8rem!important}
    #jPanel .hon{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px} #jPanel .hon span{background:var(--gsel);color:#fff;font:700 11px var(--glab);letter-spacing:.06em;text-transform:uppercase;padding:4px 9px;border-radius:8px}
    #jPanel button svg.i{display:inline-block;vertical-align:-4px;width:18px;height:18px;margin-right:4px} .qtabs button.qt svg.i{margin:0}
    #jPanel .empty{font:italic 600 17px var(--ghead);color:var(--gtm);margin:30px 0}

    /* the talk box */
    #wDlg{position:fixed;left:50%;bottom:28px;transform:translate(-50%,16px);z-index:96;width:min(820px,calc(100vw - 40px));box-sizing:border-box;display:none;gap:18px;padding:18px 22px 16px 18px;border-radius:18px;opacity:0;transition:opacity .2s,transform .2s}
    #wDlg.show{display:flex} body.dlgon #intl3,body.dlgon #ask3{visibility:hidden!important} #wDlg.in{opacity:1;transform:translate(-50%,0)}
    #wDlg .pt{width:96px;height:96px;flex:none;border-radius:50%;overflow:hidden;border:2px solid var(--ge);box-shadow:var(--gsh);background:var(--gc)}
    #wDlg .pt img,#wDlg .pt svg{width:100%;height:100%;display:block;object-fit:cover}
    #wDlg .bd{flex:1;min-width:0;display:flex;flex-direction:column}
    #wDlg .nm{display:flex;align-items:baseline;gap:10px;margin:2px 0 6px} #wDlg .nm b{font:italic 600 24px/1 var(--ghead);color:var(--ga)}
    #wDlg .nm small{font:700 11.5px var(--glab);letter-spacing:.09em;text-transform:uppercase;color:var(--gtm)}
    #wDlg .tx{font:500 18px/1.5 var(--glab);color:var(--gt);min-height:54px;margin:0}
    #wDlg .tx i{color:var(--gtm)}
    #wDlg .ch{display:flex;flex-direction:column;gap:6px;margin-top:12px}
    #wDlg .ch button{display:flex;align-items:center;gap:12px;text-align:left;padding:9px 12px!important;text-transform:none!important;letter-spacing:0!important;font:600 16px var(--glab)!important}
    #wDlg .ch button:hover,#wDlg .ch button.hi{background:var(--gch)!important;border-color:var(--ga)!important}
    #wDlg .ch button kbd{flex:none;width:22px;height:22px;border-radius:6px;border:1px solid var(--gce);font:700 12px/22px var(--glab);text-align:center;color:var(--ga)}
    #wDlg .ch button.em{color:var(--ga)!important} #wDlg .ch button.dim{color:var(--gtm)!important}
    #wDlg .nx{align-self:flex-end;font:700 12px var(--glab);letter-spacing:.08em;text-transform:uppercase;color:var(--gtm);margin-top:6px;animation:dnx 1.2s ease-in-out infinite}
    #wDlg .nx kbd{border:1px solid var(--gce);border-radius:5px;padding:0 5px;margin-right:4px;color:var(--ga)}
    @keyframes dnx{50%{opacity:.45}}

    /* a new entry in the diary */
    #wNote{position:fixed;left:50%;top:84px;transform:translate(-50%,-12px);z-index:41;display:flex;align-items:center;gap:12px;padding:10px 18px 10px 12px;border-radius:14px;opacity:0;pointer-events:none;transition:opacity .35s,transform .35s}
    #wNote.on{opacity:1;transform:translate(-50%,0)}
    #wNote .ic{width:38px;height:38px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:var(--ga);color:var(--gai)} #wNote .ic svg.i{width:20px;height:20px}
    #wNote b{display:block;font:700 11.5px var(--glab);letter-spacing:.1em;text-transform:uppercase;color:var(--gtm)} #wNote span{font:italic 600 21px var(--ghead);color:var(--ga)}
    #wNote small{display:block;font:600 12px var(--glab);color:var(--gtm)}`;
  document.head.appendChild(css);

  const mk = (tag, id, cls, html) => { const e = document.createElement(tag); if (id) e.id = id; if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const menu = mk('div', 'wMenu', 'g3'), book = mk('div', 'jPanel', '', '<div class="jc"></div>'), dlg = mk('div', 'wDlg', 'g3p'), note = mk('div', 'wNote', 'g3p'), wnote = mk('div', 'wWake', 'g3p');
  (document.getElementById('g3') || document.body).appendChild(menu);
  document.body.append(book, dlg, note, wnote);
  // the awakening of the world (world.js, piece C of docs/STORY_MODE.md): what each button and tab needs awake
  const NEED = { company: 'company', stores: 'stores', finds: 'letters', camp: 'camp' };
  const awake = m => !NEED[m] || !WD() || !WD().feat || WD().feat(NEED[m]);

  // ---------- the errands and the order: what the diary shows ----------
  // quest: { id, title, kind: 'errand', giver() → 'name, role', place, text, quote, steps: [text…], step() → -1 not given |
  //   index of the current step | steps.length when done, target() → [x, y] | null, reward }
  const QUESTS = [];
  const W = () => WD().state();
  const tracked = () => W().track || 'order';
  function questList() {
    const out = [], o = WD().orderInfo && WD().orderInfo();
    if (o) {
      const t = WD().head(), dst = WD().dest(), dd = dst ? Math.round(Math.hypot(dst.x - t[0], dst.y - t[1]) / 10) * 10 : 0;
      out.push({ id: 'order', kind: 'order', title: o.t, place: o.p, who: o.sig, quote: o.txt,
        text: tr('Ordres de l\'exèrcit. Són les missions de la campanya, una darrere l\'altra: quan guanyes aquesta, arriba la següent.'),
        steps: [tr('Llegir l\'ordre del dia (la porta el correu).'), tr('Marxar fins a') + ' ' + tr(o.p) + ' (★ ' + tr('a la brúixola') + (dst ? ', ' + dd + ' m' : '') + ').', tr('Fer Halte (Espai) davant de la guàrdia i començar la missió') + ' ' + o.n + '.'],
        cur: dst && dd < 60 ? 2 : 1, target: () => { const d = WD().dest(); return d ? [d.x, d.y] : null; }, reward: tr('La campanya avança. Els homes sumen una campanya més, la companyia cobra sous i el fanió guanya un honor.') });
    }
    for (const q of QUESTS) { const s = q.step(); if (s < 0) continue; out.push(Object.assign({ kind: 'errand', cur: s }, q, { who: q.giver ? q.giver() : '', place: typeof q.place === 'function' ? q.place() : q.place })); }
    return out;
  }
  const qDone = q => q.cur >= q.steps.length;

  // ---------- the notes (a new errand, a step done) ----------
  let noteT = 0;
  function notify(head, title, sub, ic = 'errand') {
    note.innerHTML = '<div class="ic">' + icon(ic) + '</div><div><b>' + esc(head) + '</b><span>' + esc(title) + '</span>' + (sub ? '<small>' + sub + '</small>' : '') + '</div>';
    note.classList.add('on'); clearTimeout(noteT); noteT = setTimeout(() => note.classList.remove('on'), 5200);
    if (window.SFX && SFX.chime) SFX.chime();
    W().diaryNew = true; WD().save(); menuSync(true);
  }

  // ---------- the menu ----------
  const ITEMS = [
    ['map', 'Mapa', 'M', 'El mapa del país, amb la boira on encara no hem estat'],
    ['diary', 'Diari', 'L', 'Ordres i encàrrecs, amb els passos'],
    ['company', 'Companyia', 'P', 'Els vint homes: salut, fatiga, roba i sabates'],
    ['stores', 'Magatzem', 'I', 'Pa, sabates, pedres, sous i l\'estat de la companyia'],
    ['finds', 'Troballes', 'O', 'Històries, cartes, miradors i trofeus'],
    ['stories', 'Històries', 'J', 'Les històries d\'en Biberon que has sentit pel camí'],
    null,
    ['camp', 'Acampar', 'K', 'Plantar les tendes i passar la nit'],
    ['act', 'Acció', 'E', 'Parlar, comprar o pujar a un mirador, si n\'hi ha un a prop']
  ];
  menu.innerHTML = ITEMS.map(it => it ? '<button type="button" data-m="' + it[0] + '">' + icon(it[0]) + '<kbd>' + it[2] + '</kbd><span class="tip">' + tr(it[1]) + ' (' + it[2] + ')<small>' + tr(it[3]) + '</small></span></button>' : '<hr>').join('');
  menu.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) { b.classList.remove('nw'); run(b.dataset.m); } });
  function run(m) {
    if (!inWorld()) return;
    if (DLG.on() || !awake(m)) return;
    if (m === 'map') { closeBook(); WD().mapOpen(); return; }
    if (m === 'camp' || m === 'act') { closeBook(); IL().order(m === 'camp' ? 'camp' : 'act'); return; }
    if (m === 'stories') { closeBook(); IL().order('jour'); return; }   // the journal of chapters (interlude.js), as J
    openBook(m);
  }
  let menuT = 0;
  function menuSync(force) {
    if (!force && performance.now() - menuT < 400) return; menuT = performance.now();
    if (!inWorld()) return;
    const set = (m, cls, on) => { const b = menu.querySelector('[data-m="' + m + '"]'); if (b) b.classList.toggle(cls, !!on); };
    const S = W().stats, A = window.COMPANY ? COMPANY.agg() : null;
    set('diary', 'dot', W().diaryNew);
    set('stores', 'dot', S.pa < 2 || (A ? A.sab < 30 : S.sab < 30) || S.ped < 6);
    set('company', 'dot', A && (A.sick > 0.15 || A.badShoes > 0.25));
    const near = WD().near && WD().near();
    set('act', 'lit', !!near); set('act', 'off', !near);
    for (const m in NEED) set(m, 'zz', !awake(m));
  }
  let miniW = 0;                                                              // the larger minimap of the open world: rebuild it at its size
  (function loop() {
    requestAnimationFrame(loop); if (!inWorld()) return; menuSync(false);
    const bx = document.querySelector('#mapctl .mmbox'), w = bx ? bx.clientWidth : 0;
    if (w && w !== miniW && typeof buildMini === 'function') { miniW = w; buildMini(); }
  })();

  // ---------- the book ----------
  let tab = 'diary', sel = null;
  const TABS = [['diary', 'Diari', 'L'], ['company', 'Companyia', 'P'], ['stores', 'Magatzem', 'I'], ['finds', 'Troballes', 'O']];
  const tabsHtml = on => '<div class="qtabs">' + TABS.filter(([k]) => awake(k)).map(([k, l, key]) => '<button type="button" class="qt' + (k === on ? ' on' : '') + '" data-q="' + k + '">' + icon(k) + tr(l) + ' <kbd>' + key + '</kbd></button>').join('') +
    '<span class="sp"></span><span class="day">' + tr('Dia') + ' ' + (W().day + 1) + ' · ' + clock() + '</span><button type="button" class="qx" data-q="x" title="' + tr('Tancar') + ' (Esc)">' + icon('close') + '</button></div>';
  const clock = () => { const h = ((W().hour % 24) + 24) % 24; return String(Math.floor(h)).padStart(2, '0') + ':' + String(Math.floor((h % 1) * 60)).padStart(2, '0'); };
  const bookOn = () => book.classList.contains('show') || (window.COMPANY && COMPANY.isOpen());
  function openBook(t) {
    if (DLG.on()) return;
    if (WD().cardOn && WD().cardOn()) WD().closeCard();
    tab = t || tab; if (!awake(tab)) tab = 'diary';
    if (tab === 'company') { book.classList.remove('show'); if (!COMPANY.isOpen()) IL().order('company'); return; }
    if (window.COMPANY && COMPANY.isOpen()) COMPANY.close();
    if (tab === 'diary') { W().diaryNew = false; WD().save(); menuSync(true); }
    book.classList.add('show'); render();               // menus do not pause (owner, 21 Dec 2026)
    if (window.SFX && SFX.click) SFX.click();
  }
  function closeBook() { if (book.classList.contains('show')) { book.classList.remove('show'); WD().save(); } if (window.COMPANY && COMPANY.isOpen()) COMPANY.close(); }
  book.addEventListener('click', e => {
    const q = e.target.closest('[data-q]'); if (q) { if (q.dataset.q === 'x') closeBook(); else openBook(q.dataset.q); return; }
    if (tab === 'stores' && window.ITEMS && window.ITEMS.click(e)) { render(); return; }
    const s = e.target.closest('[data-sel]'); if (s) { sel = s.dataset.sel; render(); return; }
    const t = e.target.closest('[data-track]'); if (t) { W().track = t.dataset.track; WD().save(); render(); if (window.SFX && SFX.click) SFX.click(); return; }
    const g = e.target.closest('[data-give]'); if (g) { const A = window.COMPANY && COMPANY.act; if (A && A[g.dataset.give]) { A[g.dataset.give](); COMPANY.sync(); WD().save(); render(); } return; }
    const j = e.target.closest('[data-jour]'); if (j) { closeBook(); IL().jourOpen(); return; }
    if (e.target === book) closeBook();
  });
  // the tabs on company.js's screen too (it redraws itself on every click)
  const coPanel = document.getElementById('coPanel');
  if (coPanel) {
    const addTabs = () => { const cc = coPanel.querySelector('.cc'); if (cc && !cc.querySelector('.qtabs')) cc.insertAdjacentHTML('afterbegin', tabsHtml('company')); };
    new MutationObserver(addTabs).observe(coPanel, { childList: true, subtree: true });
    coPanel.addEventListener('click', e => { const q = e.target.closest('[data-q]'); if (!q) return; e.stopPropagation(); if (q.dataset.q === 'x') COMPANY.close(); else openBook(q.dataset.q); }, true);
  }

  function render() {
    const c = book.querySelector('.jc');
    let body = '';
    if (tab === 'diary') body = diaryHtml(); else if (tab === 'stores') body = window.ITEMS ? window.ITEMS.html() : storesHtml(); else body = findsHtml();
    c.innerHTML = tabsHtml(tab) + body;
  }
  function diaryHtml() {
    const L = questList(), open = L.filter(q => !qDone(q)), done = L.filter(qDone);
    if (!sel || !L.find(q => q.id === sel)) sel = (open[0] || L[0] || {}).id || null;
    const row = q => '<button type="button" class="it ' + q.kind + (q.id === sel ? ' on' : '') + (qDone(q) ? ' done' : '') + '" data-sel="' + q.id + '">' + icon(q.kind) +
      '<span>' + esc(tr(q.title)) + '<small>' + esc(qDone(q) ? tr('Fet') : tr(q.place || '')) + '</small></span>' + (tracked() === q.id && !qDone(q) ? '<span class="tk" title="' + tr('Seguint') + '">' + icon('track') + '</span>' : '') + '</button>';
    const errOpen = open.filter(q => q.kind === 'errand'), hidden = QUESTS.filter(q => q.step() < 0).length;
    const fE = !WD().feat || WD().feat('errands'), fF = !WD().feat || WD().feat('letters');
    let left = '<div class="sec">' + tr('Ordre del dia') + '</div>' + (open.filter(q => q.kind === 'order').map(row).join('') || '<div class="empty" style="margin:6px 0 10px;font-size:15px">' + tr('Cap ordre ara mateix.') + '</div>') + (!fE ? '' :
      // the errands: the service tasks first, then the people's errands by region (quests.js gives q.mil and q.region)
      (errOpen.some(q => q.mil) ? '<div class="sec">' + tr('Encàrrecs de servei') + '</div>' + errOpen.filter(q => q.mil).map(row).join('') : '') +
      '<div class="sec">' + tr('Encàrrecs') + '</div>' + (errOpen.filter(q => !q.mil).length ? [...new Set(errOpen.filter(q => !q.mil).map(q => q.region || ''))].map(rg => (rg ? '<div class="rg" style="font:700 10.5px var(--glab);letter-spacing:.1em;text-transform:uppercase;color:var(--gtm);margin:8px 0 2px">' + esc(tr(rg)) + '</div>' : '') + errOpen.filter(q => !q.mil && (q.region || '') === rg).map(row).join('')).join('') : '<div class="empty" style="margin:6px 0 10px;font-size:15px">' + tr('Cap encàrrec acceptat.') + '</div>') +
      (hidden ? '<div class="it" style="cursor:default;opacity:.75">' + icon('errand') + '<span>' + hidden + ' ' + tr('encàrrecs per descobrir') + '<small>' + tr('Parla amb la gent dels pobles: qui té un problema porta ❗ sobre el cap.') + '</small></span></div>' : '')) +
      (done.length ? '<div class="sec">' + tr('Fets') + '</div>' + done.map(row).join('') : '');
    const q = L.find(x => x.id === sel);
    let right = '<div class="legend"><span>★</span><span><b>' + tr('Ordres') + '</b> — ' + tr('les missions de la campanya. Són obligatòries i van una darrere l\'altra: marxa fins a l\'estrella vermella i fes Halte davant de la guàrdia.') + '</span>' +
      (fE ? '<span>❗</span><span><b>' + tr('Encàrrecs') + '</b> — ' + tr('favors que demana la gent dels pobles. No són obligatoris: parla-hi (E) per acceptar-los. Es paguen amb pa, moral o sous.') + '</span>' : '') +
      (fF ? '<span>◆</span><span><b>' + tr('Troballes') + '</b> — ' + tr('coses per descobrir pel camí: històries d\'en Biberon, cartes dels homes, miradors i trofeus. Són a la pestanya Troballes (O).') + '</span>' : '') + '</div>';
    if (q) {
      right += '<span class="kind ' + q.kind + '">' + (q.kind === 'order' ? '★ ' + tr('Ordre') : '❗ ' + tr('Encàrrec · opcional')) + '</span>' +
        '<h3 style="margin:10px 0 2px">' + esc(tr(q.title)) + '</h3><div class="who">' + esc(tr(q.who || '')) + (q.place ? ' · ' + esc(tr(q.place)) : '') + '</div>' +
        (q.quote ? '<div class="quote">' + esc(tr(q.quote)) + '</div>' : '') + (q.text ? '<p class="txt">' + esc(tr(q.text)) + '</p>' : '') +
        '<div class="sec">' + tr('Passos') + '</div><ol class="steps">' + q.steps.map((s, i) => '<li class="' + (i < q.cur ? 'ok' : i === q.cur ? 'now' : '') + '">' + esc(tr(s)) + '</li>').join('') + '</ol>' +
        (q.reward ? '<div class="rw">' + tr('Recompensa') + ': <b>' + esc(tr(q.reward)) + '</b></div>' : '') +
        (!qDone(q) ? (tracked() === q.id ? '<button type="button" disabled>' + icon('track') + ' ' + tr('Seguint a la brúixola i al mapa') + '</button>' : '<button type="button" class="btn-main" data-track="' + q.id + '">' + tr('Seguir a la brúixola i al mapa') + '</button>') : '');
    }
    return '<div class="jb"><div class="jl">' + left + '</div><div class="jr">' + right + '</div></div>';
  }
  const barH = (v, mx, c) => '<div class="bar"><i style="width:' + clamp(v / mx * 100, 0, 100).toFixed(0) + '%;background:' + c + '"></i></div>';
  function storesHtml() {
    const S = W().stats, A = window.COMPANY ? COMPANY.agg() : { fat: S.fat, mor: S.mor, sab: S.sab, ped: S.ped }, G = W().mag || { shoes: 0, flints: 0, coats: 0 };
    const SH = window.SHOPS, t = WD().head(), near = k => { const s = SH && SH.nearestShop(k, t); return s ? tr(s.name) + ', ' + SH.way(t, s.x, s.y) : tr('la cantinera del camp'); };
    const M = window.COMPANY ? COMPANY.men().filter(COMPANY.present) : [], worn = M.filter(m => m.sh < 30).length, noFl = M.filter(m => m.fl < 1).length;
    const tile = (h, n, mx, c, p, extra = '') => '<div class="tile"><div class="h">' + tr(h) + '</div><div class="n">' + n + (mx ? ' <small>/ ' + mx + '</small>' : '') + '</div>' + (mx ? barH(parseFloat(n), mx, c) : '') + '<p>' + p + '</p>' + extra + '</div>';
    return '<div style="overflow:auto;flex:1"><div class="sec">' + tr('L\'estat de la companyia') + '</div><div class="grid">' +
      tile('Fatiga', Math.round(A.fat), 100, '#d0743c', tr('Puja quan es marxa, sobretot al pas accéléré i al de charge. Baixa quan fas Halte, i sobretot quan acampes (K). Uns homes cansats marxen i carreguen més a poc a poc a les missions.')) +
      tile('Moral', Math.round(A.mor), 100, '#5c9a4b', tr('Puja amb les victòries, els encàrrecs, el tabac i l\'aiguardent. Amb la moral alta les files aguanten millor.')) +
      tile('Pa', S.pa, 12, '#c9a227', tr('Racions de la companyia. Se\'n menja una cada dia. Sense pa, la moral i la salut cauen.') + '<br>' + tr('El forner més a prop') + ': ' + near('baker')) +
      tile('Sabates', Math.round(A.sab), 100, '#8a6a48', tr('Es gasten marxant. Amb les sabates rebentades els homes es cansen abans.') + '<br>' + tr('El sabater més a prop') + ': ' + near('cobbler')) +
      tile('Pedres de foguer', Math.round(A.ped), 60, '#8b8f96', tr('Sense pedra el fusell no dispara. Cada home en porta una o dues.') + '<br>' + tr('L\'armer més a prop') + ': ' + near('armourer')) +
      tile('Sous', S.sous, 0, '', tr('Els diners de la companyia: es guanyen amb les victòries, els encàrrecs i venent els botons de l\'enemic a la cantinera.')) +
      '</div><div class="sec" style="margin-top:18px">' + tr('Magatzem de la companyia') + '</div><div class="grid">' +
      tile('Sabates de recanvi', G.shoes, 0, '', worn ? worn + ' ' + tr('homes les porten rebentades.') : tr('Ningú no les porta rebentades.'), '<button type="button" data-give="allShoes"' + (G.shoes && worn ? '' : ' disabled') + '>' + tr('Donar-les a qui les necessita') + '</button>') +
      tile('Pedres de recanvi', G.flints, 0, '', noFl ? noFl + ' ' + tr('homes no en tenen cap.') : tr('Tothom en té.'), '<button type="button" data-give="allFlints"' + (G.flints && noFl ? '' : ' disabled') + '>' + tr('Una pedra a qui no en té') + '</button>') +
      tile('Capots de recanvi', G.coats, 0, '', tr('Un capot nou abriga de nit i aixeca la moral. Es dona home per home, a la pestanya Companyia.')) +
      '</div></div>';
  }
  function findsHtml() {
    const W_ = W(), T = WD().things(), D = window.WALK_OPEN && WALK_OPEN.mon1;
    const nh = Object.keys(W_.found).filter(k => W_.found[k]).length, rch = id => !WD().reached || WD().reached(id), nst = D ? Object.keys(D.chapters || {}).filter(rch).filter(id => W_.found[id]).length : nh, tot = D ? Object.keys(D.chapters || {}).filter(rch).length : nh;   // only the stories of the campaign so far
    const nl = Object.keys(W_.items).filter(k => k[0] === 'L').length, LT = T.letters.length, nv = Object.keys(W_.views).length, na = Object.keys(W_.items).filter(k => k[0] !== 'L').length;
    const tile = (h, ch, n, mx, p, ex = '') => '<div class="tile"><div class="h"><span style="font-size:18px">' + ch + '</span>' + tr(h) + '</div><div class="n">' + n + (mx ? ' <small>/ ' + mx + '</small>' : '') + '</div>' + (mx ? barH(n, mx, 'var(--ga)') : '') + '<p>' + p + '</p>' + ex + '</div>';
    return '<div style="overflow:auto;flex:1"><div class="grid">' +
      tile('Històries d\'en Biberon', '◆', nst, tot, tr('Als llocs marcats amb ◆, en Biberon explica què hi va passar. Passa-hi a prop i la història queda aquí.'), '<button type="button" data-jour="1">' + tr('Llegir-les') + ' (J)</button>') +
      tile('Cartes dels homes', '✉', nl, LT, tr('Cartes que els homes de la companyia han perdut pels camins. Passa a prop d\'un ✉ i la recolliran.')) +
      tile('Miradors', '?', nv, T.views.length, tr('Molins i campanars. Fes Halte al peu i prem E per pujar-hi. El voltant queda dibuixat al mapa (M), i des d\'allà hi pots anar directament.')) +
      tile('Trofeus', '✪', Object.keys(W_.trophies).length, 10, tr('Després de cada victòria, al camp de batalla queda alguna cosa de l\'enemic per recollir.')) +
      tile('Assignats', '✦', na, T.money.length, tr('Bitllets perduts pel camí. Compten com a sous.')) +
      '<div class="tile"><div class="h">' + tr('Honors del fanió') + '</div><div class="hon">' + (W_.honours.length ? W_.honours.map(h => '<span>' + esc(tr(h)) + '</span>').join('') : '<em style="font:italic 600 16px var(--ghead);color:var(--gtm)">' + tr('Cap encara. Cada victòria s\'hi brodarà.') + '</em>') + '</div></div>' +
      '</div></div>';
  }

  // ---------- the talk box ----------
  // DLG.run(script): script = { who: { k: { name, role, img | svg } }, start, nodes: { id: { who, t, go, ch: [{ t, go, cls }], on() } } }
  // A node shows its words; with choices it waits for one, else E goes on to `go` ('end' closes). `on` runs when the
  // node opens and may return another node's id. A key in the words is written [N] (shown in gold); hl: what the words
  // speak of, ringed in red meanwhile (POINT, below). A choice's `go` may be a function, run when chosen, returning an id.
  const DLG = (() => {
    let S = null, node = null, full = '', shown = 0, typeT = 0, hi = -1;
    dlg.innerHTML = '<div class="pt"></div><div class="bd"><div class="nm"><b></b><small></small></div><p class="tx"></p><div class="ch"></div><div class="nx"><kbd>E</kbd>' + tr('continuar') + '</div></div>';
    const $ = s => dlg.querySelector(s);
    function run(script) {
      if (book.classList.contains('show') || (window.COMPANY && COMPANY.isOpen())) closeBook();
      S = script; paused = true; dlg.classList.add('show'); document.body.classList.add('dlgon'); requestAnimationFrame(() => dlg.classList.add('in'));
      if (window.SFX && SFX.click) SFX.click();
      go(script.start || Object.keys(script.nodes)[0]);
    }
    function go(id) {
      if (typeof id === 'function') id = id();
      if (!id || id === 'end' || !S.nodes[id]) { close(); return; }
      let n = S.nodes[id];
      if (n.on) { const r = n.on(); if (r && r !== id) { go(r); return; } }
      node = n; const w = S.who[n.who] || {};
      $('.pt').innerHTML = w.img ? '<img src="' + w.img + '" alt="">' : (w.svg || '');
      $('.nm b').textContent = tr(w.name || ''); $('.nm small').textContent = tr(w.role || '');
      full = tr(typeof n.t === 'function' ? n.t() : n.t || ''); shown = 0; hi = -1;
      if (window.LEJAY) { if (/Le Jay$/.test(w.name || '')) LEJAY.line(n.vo || (typeof n.t === 'string' ? n.t : ''), true); else LEJAY.unline(); }   // his recorded lines aloud (lejay.js); vo: the Catalan of a text put together
      POINT.set('dlg', n.hl);                                              // the buttons it speaks of, ringed in red while it is read
      $('.ch').innerHTML = ''; $('.nx').style.display = 'none';
      clearInterval(typeT); typeT = setInterval(type, 22); type();
    }
    function type() {
      shown = Math.min(full.length, shown + 2);
      const cut = full.lastIndexOf('[', shown - 1), end = full.indexOf(']', cut); if (cut >= 0 && end >= shown && end - cut < 11) shown = end + 1;   // a key, [N], comes whole
      const html = t => POINT.keys(t.replace(/\*(.+?)\*/g, '<i>$1</i>'));
      $('.tx').innerHTML = html(full.slice(0, shown));
      if (shown >= full.length) { clearInterval(typeT); $('.tx').innerHTML = html(full); showChoices(); }
    }
    function showChoices() {
      const ch = (node.ch || []).filter(c => !c.if || c.if());
      if (ch.length) { $('.ch').innerHTML = ch.map((c, i) => '<button type="button" class="' + (c.cls || '') + '" data-i="' + i + '"><kbd>' + (i + 1) + '</kbd><span>' + esc(tr(typeof c.t === 'function' ? c.t() : c.t)) + '</span></button>').join(''); node._ch = ch; $('.nx').style.display = 'none'; }
      else { node._ch = null; $('.nx').style.display = ''; }
    }
    function pick(i) { const c = node && node._ch && node._ch[i]; if (!c) return; if (window.SFX && SFX.click) SFX.click(); go(c.go); }
    function next() {
      if (!S) return;
      if (shown < full.length) { shown = full.length; type(); return; }
      if (node._ch) return;
      go(node.go || 'end');
    }
    function close() { clearInterval(typeT); if (window.LEJAY) LEJAY.unline(); POINT.set('dlg', null); dlg.classList.remove('in'); dlg.classList.remove('show'); document.body.classList.remove('dlgon'); const f = S && S.done; S = null; node = null; paused = false; if (f) f(); }
    dlg.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) pick(+b.dataset.i); else next(); });
    function key(e, k) {
      if (!S) return false;
      if (/^[1-9]$/.test(k)) pick(+k - 1);
      else if (k === 'e' || k === ' ' || k === 'enter') { if (node && node._ch && hi >= 0) pick(hi); else next(); }
      else if (k === 'arrowdown' || k === 'arrowup') { const n = node && node._ch ? node._ch.length : 0; if (n) { hi = (hi + (k === 'arrowdown' ? 1 : n - 1) + (hi < 0 ? (k === 'arrowdown' ? 0 : 1) : 0)) % n; [...dlg.querySelectorAll('.ch button')].forEach((b, i) => b.classList.toggle('hi', i === hi)); } }
      else if (k === 'escape') { if (node && node._ch) pick(node._ch.length - 1); else close(); }
      e.preventDefault(); e.stopImmediatePropagation(); return true;
    }
    return { run, close, key, on: () => !!S, portrait, BIBERON };
  })();

  // ---------- the keys (world.js asks here first) ----------
  function key(e, k) {
    if (DLG.on()) return DLG.key(e, k);
    if (book.classList.contains('show')) {
      if (k === 'escape' || (k === 'l' && tab === 'diary') || (k === 'i' && tab === 'stores') || (k === 'o' && tab === 'finds')) closeBook();
      else if (k === 'l') openBook('diary'); else if (k === 'i' && awake('stores')) openBook('stores'); else if (k === 'o' && awake('finds')) openBook('finds'); else if (k === 'p' && awake('company')) openBook('company');
      else if (k === 'm') { closeBook(); WD().mapOpen(); }
      e.preventDefault(); e.stopImmediatePropagation(); return true;
    }
    if (window.COMPANY && COMPANY.isOpen() && (k === 'l' || (k === 'i' && awake('stores')) || (k === 'o' && awake('finds')))) { openBook({ l: 'diary', i: 'stores', o: 'finds' }[k]); e.preventDefault(); e.stopImmediatePropagation(); return true; }
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return false;
    if (WD().cardOn && WD().cardOn()) return false;
    if (window.COMPANY && COMPANY.isOpen()) return false;
    if (k === 'l' || (k === 'i' && awake('stores')) || (k === 'o' && awake('finds'))) { openBook({ l: 'diary', i: 'stores', o: 'finds' }[k]); e.preventDefault(); e.stopImmediatePropagation(); return true; }
    return false;
  }
  const _show = showScreen;
  showScreen = function (name) { if (name !== 'game') { book.classList.remove('show'); if (DLG.on()) DLG.close(); } return _show.apply(this, arguments); };

  window.DLG = DLG;
  // ---------- the awakening's notice (world.js): the new keys and buttons, and their buttons pulse for a while ----------
  // L: [[drawn kind (icons.js) or a menu icon of this file, label, key or place]]
  let wnT = 0;
  function wakeNote(L) {
    if (!L || !L.length) return;
    const ic = k => ICON[k] ? icon(k) : window.PICTO && PICTO.KINDS.includes(k) ? PICTO.svg(k, 30) : icon('finds');
    wnote.innerHTML = '<b>' + tr('Novetats') + '</b><div class="r">' + L.map(([k, l, w]) => '<div class="f"><div class="ic">' + ic(k) + '</div><div><span>' + esc(tr(l)) + '</span><small>' + esc(tr(w)) + '</small></div></div>').join('') + '</div>';
    wnote.classList.add('on'); clearTimeout(wnT); wnT = setTimeout(() => wnote.classList.remove('on'), 7500);
    if (window.SFX && SFX.chime) SFX.chime();
    menuSync(true);
    for (const [k] of L) { const b = menu.querySelector('[data-m="' + k + '"]'); if (b) { b.classList.add('nw'); setTimeout(() => b.classList.remove('nw'), 25000); } }
  }
  window.JOURNAL = { wakeNote, quest: q => { QUESTS.push(q); }, notify, tracked, key, open: openBook, close: closeBook, isOpen: bookOn, list: questList, menuSync, portrait, icon };
})();

// ---------- pointing at things (owner, 23 December 2026: «hauria d'assenyalar els botons de què parla, en vermell, com el
// tutorial») ----------
// POINT.set(owner, list): a pulsing red ring, as the tutorial's .hl3 (ui.js), round each thing on the list while it is
// on the screen: a selector (its first visible element), { g: [x, y] } (the mark over the 3D view at that ground point)
// or { m: [x, y] } (that point of the open map). The talk box points with the `hl` of its node, the guided first day
// (below) with the `hl` of its step. The rings lie over every window and take no clicks.
(() => {
  'use strict';
  const css = document.createElement('style');
  css.textContent = `
    #wPoint{position:fixed;inset:0;z-index:125;pointer-events:none;overflow:hidden}
    #wPoint i{position:absolute;left:0;top:0;box-sizing:border-box;border:2.5px solid var(--gred,#c9473a);animation:wpoint 1.3s ease-out infinite}
    @keyframes wpoint{0%{box-shadow:0 0 0 0 rgba(201,71,58,.65)}100%{box-shadow:0 0 0 10px rgba(201,71,58,0)}}
    .kn{white-space:nowrap} .ky{display:inline-block;padding:0 7px;margin:0 1px;border-radius:6px;font:700 .9em/1.45 var(--glab);font-style:normal;background:var(--ggold,#e3c172);color:#1b2030;white-space:nowrap}`;
  document.head.appendChild(css);
  const box = document.createElement('div'); box.id = 'wPoint'; document.body.appendChild(box);
  const L = {}, rings = [];
  const vis = r => r.width > 2 && r.height > 2 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth;
  function rectOf(q) {
    if (typeof q === 'string') {
      for (const e of document.querySelectorAll(q)) { const r = e.getBoundingClientRect(); if (vis(r) && getComputedStyle(e).visibility !== 'hidden') return { r, br: getComputedStyle(e).borderRadius }; }
      return null;
    }
    if (q.g) {
      let best = null;
      for (const e of document.querySelectorAll('#wIcons i[data-gx]')) { const d = Math.hypot(+e.dataset.gx - q.g[0], +e.dataset.gy - q.g[1]); if (d < 4 && (!best || d < best.d)) best = { d, e }; }
      if (!best) return null;
      const r = (best.e.querySelector('svg,.th') || best.e).getBoundingClientRect(); return vis(r) ? { r, br: '50%' } : null;
    }
    if (q.m && window.WORLD && WORLD.mapOn()) {
      const c = document.querySelector('#wMap canvas').getBoundingClientRect(), M = WORLD.waypoint.mv, x = c.left + c.width / 2 + (q.m[0] - M.x) * M.s, y = c.top + c.height / 2 + (q.m[1] - M.y) * M.s;
      return { r: { left: x - 17, top: y - 17, width: 34, height: 34 }, br: '50%' };
    }
    return null;
  }
  function frame() {
    const all = Object.values(L).flat();
    if (!all.length) { for (const e of rings) e.style.display = 'none'; return; }
    requestAnimationFrame(frame);
    const R = all.map(rectOf).filter(Boolean);
    while (rings.length < R.length) { const e = document.createElement('i'); box.appendChild(e); rings.push(e); }
    rings.forEach((e, k) => {
      const q = R[k]; if (!q) { e.style.display = 'none'; return; }
      e.style.display = ''; e.style.width = q.r.width + 8 + 'px'; e.style.height = q.r.height + 8 + 'px'; e.style.borderRadius = q.br === '0px' ? '10px' : q.br;
      e.style.transform = 'translate(' + (q.r.left - 4) + 'px,' + (q.r.top - 4) + 'px)';
    });
  }
  function set(owner, list) {
    const was = Object.keys(L).length; if (list && list.length) L[owner] = list; else delete L[owner];
    if (!was && Object.keys(L).length) requestAnimationFrame(frame);
  }
  // the keys in a text, [N], in the gold of the orders
  const keys = html => String(html).replace(/\[([^\[\]<>]{1,9})\]([.,:;)]?)/g, '<span class="kn"><span class="ky">$1</span>$2</span>');
  window.POINT = { set, keys };
})();

// ---------- the guided first day of the open world (owner, 23 December 2026; docs/STORY_MODE.md, «The guided first day») ----------
// «m'agradaria que fessis una llista de coses que s'han d'explicar i conèixer del món obert i fes una mini missió que sigui
// la primera del món obert… sense embolics»: on the short road from the start to Sautour, Captain Le Jay shows the open world
// one thing at a time. Each step waits until the player has really done it and rings in red the button, the place or the
// line it speaks of. While it lasts FIRST.on() is true and everything else is silent (the finds, Biberon's episodes, the
// chance announcements, the other stories): world.js, podcast.js, interlude.js, items.js, stories.js ask it. The state is
// in the world's save (W.first = { step, item, met, done }), so it goes on after a reload; «Saltar» ends it at any moment.
// Only a new campaign gets it (world.js, reset): a save that is already on the road never does.
(() => {
  'use strict';
  const tr = s => (typeof i18nTr === 'function' ? i18nTr(s) : s);
  const WD = () => window.WORLD, IL = () => window.INTERLUDE, ST = () => IL().state, D = () => window.WALK_OPEN && WALK_OPEN.mon1;
  const S = () => WD().state().first;
  const on = () => !!(WD() && WD().inWorld() && S() && !S().done);
  const col = () => ST().col || {}, halted = () => col().mode === 'halt' && !(col().v > 0.02);
  const head = () => WD().head(), dist = p => { const t = head(); return Math.hypot(p.x - t[0], p.y - t[1]); };
  const menuB = m => '#wMenu [data-m="' + m + '"]', ord = k => '#intl3 [data-o="' + k + '"]';
  const shown = sel => { const e = document.querySelector(sel); return !!e && e.classList.contains('show'); };
  const book = t => shown('#jPanel') && !!document.querySelector('#jPanel .qtabs .qt.on[data-q="' + t + '"]');
  const cross = () => D().pois.find(q => q.id === 'int1:abril');
  const town = () => D().places.find(p => p.id === 'int1:sautour');
  const tower = () => WD().things().views.filter(v => v.what === 'church').sort((a, b) => Math.hypot(a.x - town().x, a.y - town().y) - Math.hypot(b.x - town().x, b.y - town().y))[0];
  const mother = () => window.QUESTS && QUESTS.actors().find(A => A.q && A.q.id === 'nen' && A.key === 'g');
  const seen = p => [...document.querySelectorAll('#wIcons i[data-gx]')].some(e => Math.hypot(+e.dataset.gx - p.x, +e.dataset.gy - p.y) < 4);   // its mark is on the screen
  // the company has marched past it: how to turn back
  const passed = p => { if (!p) return ''; const d = dist(p); near = Math.min(near, d); return d > near + 12 ? ' ' + tr('L\'hem passat de llarg: fes Halte i prem [X], demi-tour.') : ''; };
  const m10 = d => Math.max(10, Math.round(d / 10) * 10);
  const LJ = { name: 'Le Jay', role: 'capità de la companyia', img: 'img/av/lp/lejay.webp' }, LEFON = { name: 'Lefon', role: 'chasseur del 9e', img: 'img/av/lp/lefon.webp' };
  let aside = false, near = 1e9, entered = null, t0 = 0, okT = 0, mark = null, turned = 0, clicked = {}, onEnd = null;
  const age = () => (performance.now() - t0) / 1000;

  // a step: g (its lesson: the number on the panel), who, t (the words; [K] a key), goal (the line of the Objectives panel),
  // hl() (what to point at), enter(), ok() (done), next (a «Continuar» button: something only to look at), and need() with
  // from: when need() no longer holds (the window was closed), the lesson starts again at `from`
  const STEPS = [
    { id: 'hello', g: 0, goal: 'Escolta el capità Le Jay.' },
    { id: 'march', g: 1, t: 'Comencem pel més senzill: marxar. Prem [W] i la companyia es posa en marxa pel camí.', goal: 'Posa la companyia en marxa: W.', hl: () => [ord('march')],
      enter() { mark = head().slice(); }, ok: () => Math.hypot(head()[0] - mark[0], head()[1] - mark[1]) > 5 },
    { id: 'turn', g: 2, t: 'Bé. La companyia segueix el camí sola, però pots girar quan vulguis: mantén premuda [A] per anar a l\'esquerra o [D] per anar a la dreta.', goal: 'Gira la companyia: mantén premuda A o D mentre marxa.',
      hl: () => halted() ? [ord('march')] : [], enter() { turned = ST().byHand || 0; }, ok: () => (ST().byHand || 0) - turned > 0.5 },
    { id: 'halt', g: 3, t: 'I ara, atura\'ls. [Espai] és Halte, igual que al dipòsit.', goal: 'Atura la companyia: Espai.', hl: () => [ord('halt')], ok: () => halted() && age() > 1 },
    { id: 'order', g: 4, t: 'Mira, el correu! Porta l\'ordre del batalló. Llegeix-la amb calma.', goal: 'Llegeix l\'ordre del dia.', hl: () => ['#wCard .btn-main'],
      enter() { if (WD().state().seenOrder !== WD().active()) setTimeout(() => { if (on() && entered === 'order' && !WD().cardOn()) WD().orderCard(); }, 2600); }, ok: () => WD().state().seenOrder === WD().active() && !WD().cardOn() },
    { id: 'goals', g: 5, t: 'Tenim ordres: presentar-nos a la guàrdia de Philippeville. Aquí dalt hi ha escrit sempre què has de fer ara. Si mai et perds, mira aquí primer.', goal: 'Aquí llegiràs sempre què has de fer ara.', hl: () => ['#goal'], next: true },
    { id: 'compass', g: 5, t: 'I aquesta és la brúixola. L\'estrella vermella és el lloc de l\'ordre; el llibre daurat, una història d\'en Biberon.', goal: 'Mira la brúixola: l\'estrella vermella és el lloc de l\'ordre.', hl: () => ['#open3 .cmp'], next: true },
    { id: 'diary', g: 6, t: 'Les ordres queden escrites al diari. Obre\'l: prem [L].', goal: 'Obre el diari: L.', hl: () => [menuB('diary')], ok: () => book('diary') },
    { id: 'steps', g: 6, from: 'diary', need: () => book('diary'), t: 'Aquí hi ha cada missió i els seus passos, un per un. El que toca ara està marcat: clica\'l.', goal: 'Al diari, clica el pas marcat de l\'ordre.', hl: () => ['#jPanel ol.steps li.now'], enter() { clicked.step = 0; }, ok: () => clicked.step },
    { id: 'diaryx', g: 6, t: 'Això mateix: marxar fins a la guàrdia i fer Halte al davant. Ja pots tancar el diari amb [L].', goal: 'Tanca el diari: L.', hl: () => ['#jPanel .qx'], ok: () => !shown('#jPanel') },
    { id: 'map', g: 7, t: 'Per saber on som, el mapa. Obre\'l: prem [M].', goal: 'Obre el mapa: M.', hl: () => [menuB('map')], ok: () => WD().mapOn() },
    { id: 'mapgo', g: 7, from: 'map', need: () => WD().mapOn() || walking(), t: 'La fletxa blava som nosaltres. Clica el llibre daurat de la creu, i després «Caminar-hi»: la companyia hi anirà sola.', goal: 'Al mapa, clica el llibre daurat i tria «Caminar-hi».',
      enter() { setTimeout(() => { if (WD().mapOn()) { const c = cross(), t = head(); WD().mapCentre((c.x + t[0]) / 2 - 20, (c.y + t[1]) / 2, 3); } }, 60); },
      hl: () => shown2('#wMap .mmenu') ? ['#wMap .mmenu [data-mm="walk"]'] : [{ m: [cross().x, cross().y] }], ok: walking },
    { id: 'biberon', g: 8, t: 'Mentre marxem, en Biberon ens explicarà històries. Escolta\'l: ara ens saluda. Si mai el vols fer callar, prem [N].', goal: 'Escolta en Biberon, o fes-lo callar amb N.',
      hl: () => ['#pod3 .k'], quiet: () => !(typeof SFX !== 'undefined' && SFX.S && SFX.S.on), ok: () => { const P = window.PODCAST && PODCAST.state(); return !P || (P.welcomed && !P.v && !P.x && age() > 3); } },
    { id: 'cross', g: 9, t: () => tr('Anem fins a la creu, el llibre daurat ◆. Hi ha històries que només s\'aprenen passant pel lloc on van passar.') + (halted() && age() > 6 ? ' ' + tr('Per seguir, prem [W].') : ''), goal: () => tr('Marxa fins a la creu del camí (◆), a {D} m.').replace('{D}', m10(dist(cross()))),
      hl: () => [{ g: [cross().x, cross().y] }].concat(halted() ? [ord('march')] : []), ok: () => !!WD().state().found[cross().id] },
    { id: 'stories', g: 9, t: 'Una història nova! En Biberon te l\'explicarà pel camí, i també la pots llegir. Obre les històries: prem [J].', goal: 'Obre les històries d\'en Biberon: J.', hl: () => [menuB('stories')], ok: () => shown('#jour3') || shown('#chap3') },
    { id: 'story', g: 9, from: 'stories', need: () => shown('#jour3') || shown('#chap3'), t: 'Cada història queda aquí quan la trobes. Clica la de la creu per llegir-la.', goal: 'Clica la història que has trobat.', hl: () => ['#jour3 .c3[data-c="int1:abril"]'], ok: () => shown('#chap3') },
    { id: 'storyx', g: 9, t: 'Llegeix-la amb calma. Quan acabis, tanca-la i tornem al camí.', goal: 'Llegeix la història i tanca-la.', hl: () => shown('#chap3') ? ['#chap3 button.btn-main'] : ['#jour3 .jx'], ok: () => !shown('#chap3') && !shown('#jour3') },
    { id: 'find', g: 10, who: LEFON, t: 'Ei, mireu allà davant, a la vora del camí! Bolets. Si hi passem per sobre, els recollim sense aturar-nos.', goal: 'Marxa fins als bolets i passa-hi per sobre.',
      enter() { near = 1e9; WD().awaken('items', 'stores'); layFind(); }, hl: () => (S().item ? [{ g: S().item }] : []).concat(halted() ? [ord('march')] : []), ok: () => !!S().got, tick() { if (!S().item) return; const d = Math.hypot(S().item[0] - head()[0], S().item[1] - head()[1]); near = Math.min(near, d); if (d > 75 || d > near + 14) { near = 1e9; layFind(true); } } },
    { id: 'stores', g: 10, t: 'Tot el que trobem va al magatzem de la companyia. Obre\'l: prem [I].', goal: 'Obre el magatzem: I.', hl: () => [menuB('stores')], ok: () => book('stores') },
    { id: 'thing', g: 10, from: 'stores', need: () => book('stores'), t: 'Clica els bolets: aquí veuràs què és cada cosa i per a què serveix.', goal: 'Al magatzem, clica els bolets.', hl: () => ['#jPanel [data-it="mushrooms"]'], enter() { clicked.item = 0; }, ok: () => clicked.item },
    { id: 'storesx', g: 10, t: 'Guardem-los: aquest vespre, al campament, en farem una truita. I el que no ens calgui, ho vendrem a les botigues de les viles. Tanca el magatzem amb [I].', goal: 'Tanca el magatzem: I.', hl: () => ['#jPanel .qx'], ok: () => !shown('#jPanel') },
    { id: 'tower', g: 11, t: () => tr('Allà davant tenim Sautour i el seu campanar. Clica\'l quan el vegis, o marxa-hi, fes Halte al peu i prem [E]. Des de dalt es veu tot el país.') + passed(tower()), goal: () => tr('Puja al campanar de Sautour, a {D} m: fes Halte al peu i prem E.').replace('{D}', m10(dist(tower()))),
      enter() { near = 1e9; WD().awaken('views', 'travel'); }, hl: () => (seen(tower()) ? [{ g: [tower().x, tower().y] }] : dist(tower()) > near + 12 ? [ord(halted() ? 'about' : 'halt')] : halted() ? [ord('march')] : ['#open3 .cmp']).concat(dist(tower()) < 16 ? [menuB('act')] : []), ok: () => !!WD().state().views[tower().id] && !WD().climbing() },
    { id: 'people', g: 12, t: () => tr('Tot el que hem vist des de dalt ja és al mapa. I ara, la gent: una dona del poble ens fa senyals. Clica-la, o acosta-t\'hi, fes Halte i prem [E].') + passed(mother()), goal: () => { const A = mother(); return tr('Parla amb la Jeanne Martin, la bugadera de Sautour, a {D} m: fes Halte al seu costat i prem E.').replace('{D}', A ? m10(dist(A)) : '?'); },
      enter() { near = 1e9; WD().awaken('errands'); }, hl: () => { const A = mother(); return A && A.vis ? (seen(A) ? [{ g: [A.x, A.y] }] : dist(A) > near + 12 ? [ord(halted() ? 'about' : 'halt')] : halted() ? [ord('march')] : ['#open3 .cmp']).concat(Math.hypot(A.x - head()[0], A.y - head()[1]) < 10 ? [menuB('act')] : []) : []; },
      away: () => { const A = mother(); return !(A && A.vis); }, ok: () => !!S().met && !DLG.on() },
    { id: 'errand', g: 12, enter() { if (S().met && !S().eggs && window.ITEMS) { S().eggs = 1; ITEMS.add('eggs', 1); WD().save(); WD().toast('+1 ' + tr('Ous'), 4000); } },
      t: () => (S().met ? tr('La Jeanne ens ha donat una dotzena d\'ous per al sopar.') + ' ' : '') + tr('Els favors no són ordres: els fem si volem, i la gent ens ho agraeix amb pa o amb sous. Els que acceptis queden al diari, [L], amb els seus passos.'), goal: 'Els encàrrecs acceptats són al diari (L).', hl: () => [menuB('diary')], next: true },
    { id: 'fast', g: 13, t: 'Philippeville encara és lluny. Quan el camí és llarg, [T] fa passar el temps més de pressa mentre marxem; per tornar al pas normal, [T] un altre cop.', goal: 'Posa la marxa ràpida: T.', hl: () => [ord('fast')], ok: () => !!ST().fast },
    { id: 'bye', g: 13, goal: 'Escolta el capità Le Jay.' }
  ];
  const LAST = 13;
  const shown2 = sel => { const e = document.querySelector(sel); return !!e && e.classList.contains('on'); };
  function walking() { const W = WD().waypoint.state, c = cross(); return !!(W.on && W.walk && Math.hypot(W.x - c.x, W.y - c.y) < 12) || !!WD().state().found[c.id]; }
  const at = id => STEPS.find(s => s.id === id) || STEPS[0];
  const now = () => at(S().step);

  // the find of Lefon's step: laid on the road to Sautour, some thirty metres ahead of the head (items.js)
  function layFind(again) {
    if (!window.ITEMS || !ITEMS.lay) { S().got = 1; return; }
    if (!S().item || again) {
      const P = D().post, to = dist(town()) < 45 ? [P[0], P[1]] : [town().x, town().y], R = WD().waypoint.route(head(), to) || []; let left = 30, p = null;
      for (let i = 1; i < R.length && !p; i++) { const a = R[i - 1], b = R[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L >= left) p = [a[0] + (b[0] - a[0]) * left / L, a[1] + (b[1] - a[1]) * left / L]; else left -= L; }
      if (!p) p = R.length ? R[R.length - 1].slice() : [town().x, town().y];
      S().item = [+p[0].toFixed(1), +p[1].toFixed(1)]; WD().save();
    }
    ITEMS.lay({ id: 'mushrooms', n: 2, x: S().item[0], y: S().item[1], got() { if (S()) { S().got = 1; WD().save(); } } });
  }

  // ---------- the panel ----------
  const css = document.createElement('style');
  css.textContent = `
    #wFirst{position:fixed;left:50%;top:calc(max(14px,env(safe-area-inset-top,0px)) + 112px);transform:translateX(-50%);z-index:120;display:none;gap:14px;align-items:flex-start;width:min(600px,calc(100vw - 40px));box-sizing:border-box;padding:12px 16px 12px 14px;border-radius:16px}
    #wFirst.on{display:flex} #wFirst.low{top:auto;bottom:18px;width:min(720px,calc(100vw - 40px))}
    #wFirst{pointer-events:none} #wFirst button{pointer-events:auto}
    /* when what it points at in the country lies under it, it steps aside to the left, below the cards */
    #wFirst.aside:not(.low){left:20px;top:var(--faside,304px);transform:none;width:330px} #wFirst.aside:not(.low) .pt{width:46px;height:46px} #wFirst.aside:not(.low) .ft{flex-wrap:wrap}
    #wFirst .pt{width:62px;height:62px;flex:none;border-radius:50%;overflow:hidden;border:2px solid var(--ge);background:var(--gc)} #wFirst .pt img{width:100%;height:100%;object-fit:cover;object-position:50% 22%;display:block}
    #wFirst .bd{flex:1;min-width:0} #wFirst .nm{display:flex;align-items:baseline;gap:9px} #wFirst .nm b{font:italic 600 20px/1 var(--ghead);color:var(--ga)}
    #wFirst .nm small{font:700 11px var(--glab);letter-spacing:.09em;text-transform:uppercase;color:var(--gtm)}
    #wFirst p{margin:5px 0 0;font:500 16.5px/1.45 var(--glab);color:var(--gt)}
    #wFirst .ft{display:flex;align-items:center;gap:10px;margin-top:9px} #wFirst .bar{flex:1;height:4px;border-radius:2px;background:var(--gtrack,rgba(127,127,127,.25));overflow:hidden} #wFirst .bar i{display:block;height:100%;background:var(--ga);transition:width .4s}
    #wFirst button{width:auto;margin:0;font:700 12px var(--glab);letter-spacing:.05em;text-transform:uppercase;border-radius:10px;padding:7px 13px;background:var(--gc);border:1px solid var(--gce);color:var(--gtm);cursor:pointer;box-shadow:none}
    #wFirst button:hover{background:var(--gch);border-color:var(--ga)} #wFirst button.go{background:var(--ga);border-color:var(--ga);color:var(--gai)}
    #wFirst.in{animation:wfirst .35s ease-out} @keyframes wfirst{from{opacity:.2}}
    /* a quiet line goes under the panel; a window leaves the foot of the screen to it */
    body.firston #tmini{display:none!important}
    body.first1:not(.first1low) #note3{top:calc(var(--fbot,250px) + 10px)}
    body.first1low #jPanel,body.first1low #jour3,body.first1low #chap3{align-items:flex-start!important}
    body.first1low #intl3{visibility:hidden}
    body.first1low #wCard:has(>.campw){align-items:flex-start!important} body.first1low #wCard>.card.campw{margin-top:16px;height:calc(100vh - 176px)!important}
    body.first1low #jPanel .jc,body.first1low #jour3 .card,body.first1low #chap3 .card{margin-top:16px;max-height:calc(100vh - 190px)!important}`;
  document.head.appendChild(css);
  const el = document.createElement('div'); el.id = 'wFirst'; el.className = 'g3p';
  el.innerHTML = '<div class="pt"><img alt=""></div><div class="bd"><div class="nm"><b></b><small></small></div><p></p><div class="ft"><div class="bar"><i></i></div><button type="button" class="go"></button><button type="button" class="sk"></button></div></div>';
  document.body.appendChild(el);
  const $ = q => el.querySelector(q);
  // another course may borrow the panel while this one is over (firstcamp.js): { title, last, go, skip, skipT }
  let guest = null;
  $('.go').onclick = () => { if (guest) guest.go(); else if (on()) go(); };
  $('.sk').onclick = () => { if (guest) guest.skip(); else if (on()) finish(true); };
  let drawn = '';
  function draw(s) {
    const w = s.who || LJ, t = POINT.keys(tr(typeof s.t === 'function' ? s.t() : s.t)), cont = !!(s.next || (s.quiet && s.quiet()) || (s.away && s.away() && age() > 6));
    const k = s.id + t + cont + (typeof I18N !== 'undefined' ? I18N.lang : ''); if (k === drawn) return;
    const fresh = !drawn.startsWith(s.id + t.slice(0, 20)); drawn = k;
    $('img').src = w.img; $('.nm b').textContent = tr(w.name); $('.nm small').textContent = tr(guest ? guest.title : 'El primer dia') + ' · ' + s.g + ' / ' + (guest ? guest.last : LAST);
    $('p').innerHTML = t; $('.bar i').style.width = Math.round((s.g - 1) / (guest ? guest.last : LAST) * 100) + '%';
    $('.go').textContent = tr('Continuar'); $('.go').style.display = cont ? '' : 'none'; $('.sk').textContent = tr(guest ? guest.skipT : 'Saltar el primer dia');
    if (fresh) { el.classList.remove('in'); void el.offsetWidth; el.classList.add('in'); }
  }
  function hide() { el.classList.remove('on'); document.body.classList.remove('first1', 'first1low'); drawn = ''; POINT.set('first', null); }

  // ---------- the course ----------
  function go(id) {
    const i = STEPS.indexOf(now()), n = id ? at(id) : STEPS[i + 1]; if (!n) return finish();
    if (!id && n.g !== now().g && now().g && window.SFX && SFX.ding) SFX.ding();
    S().step = n.id; okT = 0; WD().save();
  }
  function finish(skipped) {
    const F = S(); if (!F || F.done) return; F.done = true; hide(); entered = null; WD().save();
    if (window.ITEMS && ITEMS.lay) ITEMS.lay(null);
    const f = onEnd; onEnd = null;
    if (skipped && WD().state().seenOrder !== WD().active()) (f || WD().orderCard)();
  }
  function enter(fresh, then) {
    if (fresh && !S()) { WD().state().first = { step: 'hello' }; WD().save(); }
    if (!on()) return false;
    if (WD().active() !== 'c1n1') { finish(); return false; }
    onEnd = then; entered = null; return true;
  }
  const talk = (L, ch, done) => {                                           // Le Jay's talk in the talk box: [text, hl]; ch: the answers after the last line
    const nodes = {}; L.forEach(([t, hl], i) => { nodes['f' + i] = { who: 'b', t, hl, go: i < L.length - 1 ? 'f' + (i + 1) : 'end' }; });
    if (ch) { const n = nodes['f' + (L.length - 1)]; delete n.go; n.ch = ch; }
    DLG.run({ who: { b: LJ }, start: 'f0', nodes, done });
  };
  const OPEN = {
    hello() {
      let skip = false;
      talk([['Bon dia, chasseurs. De Longwy hem vingut fins a Givet, i d\'allà fins a aquest camí. Això ja no és el dipòsit: som de campanya.'],
        ['Philippeville és aquí a prop, cap a l\'oest, i tenim tot el dia. Avui anirem amb calma i t\'ensenyaré com es viu pels camins, una cosa cada vegada.']],
        [{ t: '«A les ordres, mon capitaine.»', go: 'end', cls: 'em' }, { t: '«Ja sé com va, mon capitaine.» (saltar el primer dia)', go: () => { skip = true; return 'end'; }, cls: 'dim' }],
        () => { if (skip) finish(true); else if (on() && S().step === 'hello') go(); });
    },
    bye() {
      talk([['Ja saps el que cal per viure pels camins, chasseur. La resta l\'anirem trobant: botigues a les viles de mercat, caça als boscos i, quan caigui la tarda, el campament. Quan arribi cada cosa, te l\'explicaré.'],
        ['Ara, a Philippeville. La guàrdia ens espera a l\'estrella vermella. En marxa!', ['#open3 .cmp']]], null, () => { if (on()) finish(); });
    }
  };
  function loop() {
    document.body.classList.toggle('firston', on());
    if (!on() || screen !== 'game' || (window.V3D_LOADSCR && V3D_LOADSCR.on())) { if (el.classList.contains('on') && !guest) hide(); return; }
    if (WD().active() !== 'c1n1') { finish(); return; }
    if (!onEnd && !entered && !ready) return;
    const s = now();
    if (entered !== s.id) {
      if (OPEN[s.id]) { if (paused || DLG.on() || WD().cardOn() || WD().climbing()) return; entered = s.id; hide(); OPEN[s.id](); return; }
      entered = s.id; t0 = performance.now(); okT = 0; aside = false; if (s.enter) s.enter();
    }
    if (OPEN[s.id]) return;
    const card = document.getElementById('wCard'), busy = DLG.on() || WD().climbing() || (card && card.classList.contains('show'));
    if (busy) { el.classList.remove('on'); document.body.classList.remove('first1', 'first1low'); drawn = ''; POINT.set('first', DLG.on() || WD().climbing() ? null : s.hl()); return; }
    if (s.need && !s.need() && age() > 0.7) { go(s.from); return; }
    if (s.tick) s.tick();
    if (s.ok && age() > 0.4 && s.ok()) { if (!okT) okT = performance.now(); if (performance.now() - okT > 350) { go(); return; } } else okT = 0;
    const low = WD().mapOn() || shown('#jPanel') || shown('#jour3') || shown('#chap3');
    draw(s); el.classList.add('on'); el.classList.toggle('low', low);
    document.body.classList.add('first1'); document.body.classList.toggle('first1low', low);
    if (!low) document.body.style.setProperty('--fbot', aside ? '122px' : Math.round(el.getBoundingClientRect().bottom) + 'px');
    const H = s.hl ? s.hl() : null;
    if (!low && !aside && H) {
      const P = el.getBoundingClientRect(), under = H.some(q => q.g && [...document.querySelectorAll('#wIcons i[data-gx]')].some(e => { if (Math.hypot(+e.dataset.gx - q.g[0], +e.dataset.gy - q.g[1]) > 4) return false; const r = e.getBoundingClientRect(); return r.right > P.left - 6 && r.left < P.right + 6 && r.bottom > P.top - 6 && r.top < P.bottom + 6; }));
      if (under) { const h = document.getElementById('wHud'); document.body.style.setProperty('--faside', Math.round((h ? h.getBoundingClientRect().bottom : 294) + 10) + 'px'); aside = true; }
    }
    el.classList.toggle('aside', aside);
    POINT.set('first', H);
    const gt = document.getElementById('goalText'), g = FIRST.goal(); if (gt && g && gt._f !== g) { gt._f = g; gt.textContent = g; }   // a window stops the world, not the line of the Objectives
  }
  let ready = false;
  { const H = window.WORLD_HOOKS, r0 = H.reset; H.reset = function () { ready = false; entered = null; r0.apply(this, arguments); setTimeout(() => { ready = true; }, 1500); }; }
  setInterval(loop, 120);
  // what a step waits for: the marked step of the diary, a thing of the store
  addEventListener('keydown', e => { if (e.key === 'Enter' && el.classList.contains('on') && $('.go').style.display !== 'none') { $('.go').click(); e.preventDefault(); } }, true);
  document.addEventListener('click', e => { if (!on() || !e.target.closest) return; if (e.target.closest('#jPanel ol.steps li.now')) clicked.step = 1; if (e.target.closest('#jPanel [data-it="mushrooms"]')) clicked.item = 1; }, true);

  const panel = {
    show(G, s, low) { guest = G; draw(s); el.classList.add('on'); el.classList.remove('aside'); el.classList.toggle('low', low); document.body.classList.add('first1'); document.body.classList.toggle('first1low', low);
      if (!low) document.body.style.setProperty('--fbot', Math.round(el.getBoundingClientRect().bottom) + 'px'); POINT.set('first', s.hl ? s.hl() : null); },
    hide() { if (guest) { hide(); guest = null; } }
  };
  window.FIRST = { on, panel, enter, finish: () => finish(true), steps: STEPS, step: () => (on() ? S().step : null), goal: () => { const g = now().goal; return typeof g === 'function' ? g() : g ? tr(g) : null; },
    voice: () => on() && S().step === 'biberon',                            // podcast.js: Biberon may speak now (his greeting only)
    poi: id => on() && S().step === 'cross' && id === 'int1:abril',         // interlude.js: the one story that can be found now
    met: A => { if (on() && A && A.q && A.q.id === 'nen') { S().met = 1; WD().save(); } } };   // quests.js: the talk with Jeanne Martin was opened
})();

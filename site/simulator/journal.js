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

  // ---------- the portraits of the country people (no picture files: a bust drawn by role) ----------
  const ROLE_LOOK = {
    farmer: ['#8b6a3e', 'hat'], walker: ['#5d6f8c', 'cap'], washer: ['#7d8f9a', 'scarf'], priest: ['#2e2e36', 'priest'], child: ['#a3794d', 'none'],
    refugee: ['#6d6255', 'scarf'], keeper: ['#7a5a3a', 'cap'], carter: ['#6b5232', 'hat'], soldier: ['#2a3f73', 'shako']
  };
  // the low-poly portraits of the country people (img/people, owner 14 December 2026): two or three faces per kind and sex
  const FACES = { farmer: { m: ['farmer-m1', 'farmer-m2'], f: ['farmer-f1', 'farmer-f2'] }, walker: { m: ['walker-m1', 'walker-m2', 'walker-m3'], f: ['walker-f1', 'walker-f2', 'walker-f3'] },
    washer: { m: ['walker-m1'], f: ['washer-f1', 'washer-f2'] }, priest: { m: ['priest-m1', 'priest-m2'], f: ['walker-f2'] }, child: { m: ['child-m1'], f: ['child-f1'] },
    refugee: { m: ['refugee-m1'], f: ['refugee-f1'] }, keeper: { m: ['keeper-m1', 'keeper-m2'], f: ['keeper-f1', 'keeper-f2'] }, carter: { m: ['carter-m1', 'carter-m2'], f: ['walker-f1'] } };
  // the shopkeepers by trade (shops.js passes 'shop:<kind>')
  const SHOPFACE = { armourer: 'keeper-m2', cobbler: 'keeper-m2', tailor: 'walker-m1', baker: 'keeper-m1', tavern: 'keeper-m1', surgeon: 'walker-m3', cantiniere: 'keeper-m1' };
  const face = file => '<img src="img/people/' + file + '.webp" alt="" style="width:100%;height:100%;object-fit:cover;object-position:50% 22%;display:block">';
  function portrait(role, f, seed = 0) {
    if (role.startsWith('shop:')) { const k = role.slice(5); if (f) return face(k === 'tavern' || k === 'baker' || k === 'cantiniere' ? 'keeper-f1' : 'keeper-f2'); return face(SHOPFACE[k] || 'keeper-m1'); }
    const L = FACES[role] && FACES[role][f ? 'f' : 'm'];
    if (L) return face(L[Math.abs(seed | 0) % L.length]);
    return drawn(role, f, seed);
  }
  function drawn(role, f, seed = 0) {
    const [bg, hat0] = ROLE_LOOK[role] || ROLE_LOOK.walker, hat = f && hat0 === 'cap' ? 'scarf' : hat0;
    const skin = ['#e9c4a0', '#dcb08a', '#f0d0b0', '#c99b76'][seed % 4], coat = f ? ['#8c3b3b', '#4f6b8a', '#6b7a3a', '#7a5a8a'][seed % 4] : ['#4a4a52', '#5a4632', '#3f5468', '#5d5a3a'][seed % 4];
    let h = '<svg viewBox="0 0 80 80"><rect width="80" height="80" fill="' + bg + '"/><circle cx="40" cy="40" r="40" fill="rgba(255,255,255,.08)"/>';
    h += '<path d="M10 80c2-17 14-25 30-25s28 8 30 25z" fill="' + coat + '"/>';
    if (role === 'priest') h += '<path d="M36 56h8v6h-8z" fill="#fff"/>';
    h += '<ellipse cx="40" cy="38" rx="13" ry="15" fill="' + skin + '"/>';
    if (hat === 'hat') h += '<ellipse cx="40" cy="26" rx="22" ry="5" fill="#c9a45a"/><path d="M28 26c0-9 24-9 24 0z" fill="#d8b56a"/>';
    else if (hat === 'cap') h += '<path d="M26 31c0-12 28-12 28 0c-6-3-22-3-28 0z" fill="#3a3a44"/>';
    else if (hat === 'scarf') h += '<path d="M25 40c-2-18 32-18 30 0c-2-9-26-9-30 0z" fill="#e8e2d0"/><path d="M27 33l-4 13M53 33l4 13" stroke="#e8e2d0" stroke-width="4"/>';
    else if (hat === 'priest') h += '<path d="M26 30c0-11 28-11 28 0z" fill="#1a1a20"/><ellipse cx="40" cy="30" rx="18" ry="3" fill="#1a1a20"/>';
    else if (hat === 'shako') h += '<path d="M29 30V12h22v18z" fill="#1d2433"/><path d="M29 30h22" stroke="#c9a45a" stroke-width="2"/>';
    else h += '<path d="M27 34c0-13 26-13 26 0c-4-6-22-6-26 0z" fill="#6b4a2a"/>';
    h += '<circle cx="35" cy="39" r="1.6" fill="#2a2018"/><circle cx="45" cy="39" r="1.6" fill="#2a2018"/><path d="M36 46q4 2.5 8 0" stroke="#7a4a3a" stroke-width="1.4" fill="none"/>';
    return h + '</svg>';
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
        text: tr('Una ordre de l\'exèrcit: és la història de la campanya. Les missions van una darrere l\'altra; quan guanyes aquesta, arriba la següent.'),
        steps: [tr('Llegir l\'ordre del dia (la porta el correu).'), tr('Marxar fins a') + ' ' + tr(o.p) + ' (★ ' + tr('a la brúixola') + (dst ? ', ' + dd + ' m' : '') + ').', tr('Fer Halte (Espai) davant de la guàrdia i començar la missió') + ' ' + o.n + '.'],
        cur: dst && dd < 60 ? 2 : 1, target: () => { const d = WD().dest(); return d ? [d.x, d.y] : null; }, reward: tr('La campanya avança, la companyia guanya una campanya més, sous i un honor per al fanió.') });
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
    ['map', 'Mapa', 'M', 'El mapa del país i la boira on encara no has estat'],
    ['diary', 'Diari', 'L', 'Ordres i encàrrecs, amb els passos'],
    ['company', 'Companyia', 'P', 'Els vint homes: sabates, salut, fatiga, guàrdies'],
    ['stores', 'Magatzem', 'I', 'Pa, sabates, pedres, sous i l\'estat de la companyia'],
    ['finds', 'Troballes', 'O', 'Històries, cartes, miradors i trofeus'],
    ['stories', 'Històries', 'J', 'Els capítols d\'en Biberon trobats pel camí'],
    null,
    ['camp', 'Acampar', 'K', 'Plantar el bivac per passar la nit'],
    ['act', 'Acció', 'E', 'Parlar, comprar o pujar al que tens a prop']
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
    if (tab === 'company') { book.classList.remove('show'); paused = false; if (!COMPANY.isOpen()) IL().order('company'); return; }
    if (window.COMPANY && COMPANY.isOpen()) COMPANY.close();
    if (tab === 'diary') { W().diaryNew = false; WD().save(); menuSync(true); }
    book.classList.add('show'); paused = true; render();
    if (window.SFX && SFX.click) SFX.click();
  }
  function closeBook() { if (book.classList.contains('show')) { book.classList.remove('show'); paused = false; WD().save(); } if (window.COMPANY && COMPANY.isOpen()) COMPANY.close(); }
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
      (fE ? '<span>❗</span><span><b>' + tr('Encàrrecs') + '</b> — ' + tr('favors que et demana la gent dels pobles. Són opcionals: els acceptes parlant-hi (E) i et donen pa, moral o sous.') + '</span>' : '') +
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
      tile('Fatiga', Math.round(A.fat), 100, '#d0743c', tr('Puja quan es marxa, sobretot a pas ràpid. Baixa en fer alto i, del tot, en acampar (K). Una companyia cansada té menys energia a les missions.')) +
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
    const nh = Object.keys(W_.found).filter(k => W_.found[k]).length, tot = D ? D.pois.length + Object.keys(D.chapters || {}).length : nh;
    const nl = Object.keys(W_.items).filter(k => k[0] === 'L').length, LT = T.letters.length, nv = Object.keys(W_.views).length, na = Object.keys(W_.items).filter(k => k[0] !== 'L').length;
    const tile = (h, ch, n, mx, p, ex = '') => '<div class="tile"><div class="h"><span style="font-size:18px">' + ch + '</span>' + tr(h) + '</div><div class="n">' + n + (mx ? ' <small>/ ' + mx + '</small>' : '') + '</div>' + (mx ? barH(n, mx, 'var(--ga)') : '') + '<p>' + p + '</p>' + ex + '</div>';
    return '<div style="overflow:auto;flex:1"><div class="grid">' +
      tile('Històries d\'en Biberon', '◆', nh, tot, tr('Als llocs marcats amb ◆, en Biberon explica què hi va passar. Passa-hi a prop i es desa aquí.'), '<button type="button" data-jour="1">' + tr('Llegir-les') + ' (J)</button>') +
      tile('Cartes dels homes', '✉', nl, LT, tr('Cartes que els homes de la companyia han perdut pels camins. Passa a prop d\'un ✉ i la recullen.')) +
      tile('Miradors', '?', nv, T.views.length, tr('Molins i campanars. Fes Halte al peu d\'un i prem E per pujar-hi: es dibuixa el mapa del voltant i després hi pots viatjar des del mapa.')) +
      tile('Trofeus', '✪', Object.keys(W_.trophies).length, 10, tr('Després de cada victòria, al camp de batalla queda alguna cosa de l\'enemic per recollir.')) +
      tile('Assignats', '✦', na, T.money.length, tr('Bitllets que algú ha perdut pel camí. Valen sous a la cantinera.')) +
      '<div class="tile"><div class="h">' + tr('Honors del fanió') + '</div><div class="hon">' + (W_.honours.length ? W_.honours.map(h => '<span>' + esc(tr(h)) + '</span>').join('') : '<em style="font:italic 600 16px var(--ghead);color:var(--gtm)">' + tr('Cap encara. Cada victòria s\'hi brodarà.') + '</em>') + '</div></div>' +
      '</div></div>';
  }

  // ---------- the talk box ----------
  // DLG.run(script): script = { who: { k: { name, role, img | svg } }, start, nodes: { id: { who, t, go, ch: [{ t, go, cls }], on() } } }
  // A node shows its words; with choices it waits for one, else E goes on to `go` ('end' closes). `on` runs when the
  // node opens and may return another node's id. A choice's `go` may be a function, run when chosen, returning an id.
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
      $('.ch').innerHTML = ''; $('.nx').style.display = 'none';
      clearInterval(typeT); typeT = setInterval(type, 22); type();
    }
    function type() {
      shown = Math.min(full.length, shown + 2);
      $('.tx').innerHTML = full.slice(0, shown).replace(/\*(.+?)\*/g, '<i>$1</i>');
      if (shown >= full.length) { clearInterval(typeT); $('.tx').innerHTML = full.replace(/\*(.+?)\*/g, '<i>$1</i>'); showChoices(); }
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
    function close() { clearInterval(typeT); dlg.classList.remove('in'); dlg.classList.remove('show'); document.body.classList.remove('dlgon'); const f = S && S.done; S = null; node = null; paused = false; if (f) f(); }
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
    wnote.innerHTML = '<b>' + tr('Nou al teu abast') + '</b><div class="r">' + L.map(([k, l, w]) => '<div class="f"><div class="ic">' + ic(k) + '</div><div><span>' + esc(tr(l)) + '</span><small>' + esc(tr(w)) + '</small></div></div>').join('') + '</div>';
    wnote.classList.add('on'); clearTimeout(wnT); wnT = setTimeout(() => wnote.classList.remove('on'), 7500);
    if (window.SFX && SFX.chime) SFX.chime();
    menuSync(true);
    for (const [k] of L) { const b = menu.querySelector('[data-m="' + k + '"]'); if (b) { b.classList.add('nw'); setTimeout(() => b.classList.remove('nw'), 25000); } }
  }
  window.JOURNAL = { wakeNote, quest: q => { QUESTS.push(q); }, notify, tracked, key, open: openBook, close: closeBook, isOpen: bookOn, list: questList, menuSync, portrait, icon };
})();

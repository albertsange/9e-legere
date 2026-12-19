// 9e Simulator · web3d prototype: one glass skin for every window of the game (owner, 16 December 2026: "that the popups
// be in the semi-translucent style, that the snackbars, the toasts, EVERYTHING have the style of the order bar; ALL
// CONSISTENT").
//
// The order bar (ui.js) set the look: a translucent panel over the 3D view (var(--gf), a blur behind it, a thin gold edge
// var(--ge) in the dark theme and a blue one in the light theme, 14 px corners, a soft shadow), titles in Cormorant
// Garamond italic in the accent colour, labels and text in Barlow Semi Condensed, buttons as the bar's keys (var(--gc),
// var(--gce), the accent on hover) and the main button filled with the accent. The web game's windows, and the 3D port's
// own older ones, were drawn as paper cards (var(--sheet), a coloured top edge, small corners). This file is loaded last,
// so that it covers every window, whoever made it:
//   - SURF: the windows themselves (dialogs, cards, popups, toasts, notices, tooltips) take the glass surface.
//   - Inside them, the web's colour and type tokens (--sheet, --paper, --ink, --muted, --line, --bleu, --display,
//     --label, --body ...) are set to the glass ones, so the rules each window already has follow the glass without
//     being written again.
//   - The buttons (.btn-main, .btn-sec) and the inner boxes take the bar's keys and boxes.
// It changes no rule of the game, only how the windows look, in both themes (Configuració → Gràfics → Tema).
(() => {
  'use strict';
  // the windows (the first group are full-size dialogs, the second the small notices and toasts)
  const SURF = [
    'body.cine #titleCard', '#acct .card', '#acct .say', '#bug3 .card', '#cfg3 .dlg', '#tut .card', '#endmsg .card', '#news .card', '#vload .card',
    '#vtest .card', '#intlEnd .card', '#dCard .card', '#wCard .card', '#chap3 .card', '#jour3 .card', '#campCard', '#coPanel .cc',
    '#jPanel .jc', '#side .pn', '.screen .lvl', '.screen .lblk', '.screen .podium .pl', '.pop', '#feaP', '#detBar', '#wMap .mtip', '#wMap .mmenu', '#wMap .lg', '#storyCard', '#story .pick',
    '#priv3', '#gcrash', '#msg', '#info', '#unitTip', '#wHov', '#wToast', '#note3', '#wNote', '#wWake', '#open3 .toast', '#pod3 .b', '#perf3'
  ];
  const TOAST = ['#priv3', '#gcrash', '#msg', '#info', '#unitTip', '#wHov', '#wToast', '#note3', '#wNote', '#wWake', '#open3 .toast', '#pod3 .b', '#storyCard', '#wMap .mtip', '#detBar', '#wMap .lg', '#perf3'];
  const R = s => s.split(',').map(x => ':root ' + x.trim()).join(',');      // ':root' lifts each rule over the windows' own
  const all = SURF.join(','), small = TOAST.join(',');
  const inAll = sub => SURF.map(s => ':root ' + s + ' ' + sub).join(',');

  const css = `
  /* the glass surface */
  ${R(all)}{background:var(--gf)!important;-webkit-backdrop-filter:blur(10px) saturate(1.15)!important;backdrop-filter:blur(10px) saturate(1.15)!important;
    border:1px solid var(--ge)!important;border-radius:14px!important;box-shadow:var(--gsh)!important;color:var(--gt)!important}
  ${R(small)}{border-radius:12px!important}
  :root #acct .say::after,:root #acct .say:after{display:none!important}
  :root #wHov{font:700 12.5px var(--glab)!important}
  /* the regiment's crest is drawn in the web's blue: in the dark glass it is drawn in the light text colour */
  :root[data-theme="dark"] body.cine #titleCard>img{filter:brightness(0) invert(.93) sepia(.25)}

  /* the levels, chapters and ranking screens: a veil over the 3D view instead of the web's paper page */
  :root .screen:not(#screenTitle){background:rgba(8,12,22,.5)!important;-webkit-backdrop-filter:blur(8px)!important;backdrop-filter:blur(8px)!important}
  /* the play interface of the scene behind is not shown through the veil */
  :root body:has(.screen.show:not(#screenTitle)) #g3,:root body:has(.screen.show:not(#screenTitle)) #controls{visibility:hidden}
  :root .screen:not(#screenTitle) .lvl-head h2,:root .screen:not(#screenTitle) h2{font-family:var(--ghead)!important;font-style:italic;font-weight:600!important;color:var(--ga)!important;text-shadow:0 2px 12px rgba(0,0,0,.35)}
  :root .screen .lvl .img,:root .screen .lblk .im{border-radius:13px 13px 0 0!important;border:0!important;background:var(--gc)!important}
  :root .screen .lblk .im{border-radius:13px 0 0 13px!important}
  :root .screen .rtab th,:root .screen .rtab td{border-color:var(--grule)!important}
  :root .screen .rtab tr.me,:root .screen .rtab tr.row:hover{background:var(--gch)!important}
  :root .screen .lblk:hover,:root .screen .lvl:hover{border-color:var(--ga)!important}

  /* the web's tokens, inside the glass, are the glass's */
  :root .screen:not(#screenTitle),${R(all)},:root #wCard .card.paper{--sheet:var(--gc);--paper:var(--gc);--quote-bg:var(--gc);--ink:var(--gt);--muted:var(--gtm);--line:var(--grule);
    --bleu:var(--ga);--on-bleu:var(--gai);--ecarlate:var(--gredt);--chasseur:var(--gload);--vert:var(--gload);
    --display:var(--ghead);--label:var(--glab);--body:var(--glab);font-family:var(--glab)}

  /* titles, kickers and text, as in the order bar's windows */
  ${inAll('h2')},${inAll('h3')},${inAll('h4')},:root #wCard .card.paper h3{font-family:var(--ghead)!important;font-style:italic!important;font-weight:600!important;color:var(--ga)!important;letter-spacing:0!important;text-transform:none!important}
  :root .screen:not(#screenTitle) p,:root .screen:not(#screenTitle) td,:root .screen:not(#screenTitle) th{color:var(--gt)}
  :root .screen:not(#screenTitle) .btn-sec{background:var(--gf)!important;color:var(--gt)!important;border:1px solid var(--ge)!important;border-radius:8px!important;font-family:var(--glab)!important;font-weight:700;letter-spacing:.06em;text-transform:uppercase;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
  :root .screen:not(#screenTitle) .btn-main{background:var(--ga)!important;color:var(--gai)!important;border-radius:8px!important;font-family:var(--glab)!important;font-weight:700}
  :root .screen:not(#screenTitle) .btn-sec:hover{background:var(--gch)!important;border-color:var(--ga)!important}
  ${inAll('p')},${inAll('li')},${inAll('td')},${inAll('label')}{color:var(--gt)}
  ${inAll('small.k')},${inAll('.k')},${inAll('.eyebrow')}{color:var(--gtm)!important;font-family:var(--glab)!important;font-weight:700;letter-spacing:.1em;text-transform:uppercase}
  ${inAll('a')}{color:var(--ga)}

  /* the buttons are the bar's keys */
  ${inAll('.btn-sec')},${inAll('button.sec')},:root #priv3 button,:root #gcrash button,${inAll('.btn-main.alt')}{background:var(--gc)!important;color:var(--gt)!important;border:1px solid var(--gce)!important;
    border-radius:8px!important;font-family:var(--glab)!important;font-weight:700;letter-spacing:.06em;text-transform:uppercase}
  ${inAll('.btn-sec:hover:not(:disabled)')},:root #priv3 button:hover,:root #gcrash button:hover,${inAll('.btn-main.alt:hover:not(:disabled)')}{background:var(--gch)!important;border-color:var(--ga)!important}
  ${inAll('.btn-main:not(.alt)')}{background:var(--ga)!important;color:var(--gai)!important;border:1px solid var(--ga)!important;border-radius:8px!important;
    font-family:var(--glab)!important;font-weight:700;letter-spacing:.08em}
  ${inAll('.btn-main:not(.alt):hover:not(:disabled)')}{filter:brightness(1.08)}
  ${inAll('button:disabled')}{opacity:.4;cursor:default}
  ${inAll('input')},${inAll('select')},${inAll('textarea')}{background:var(--gc)!important;color:var(--gt)!important;border:1px solid var(--gce)!important;border-radius:8px!important}
  ${inAll('input:focus')},${inAll('select:focus')},${inAll('textarea:focus')}{outline:none;border-color:var(--ga)!important}

  /* the buttons that stand alone over the view or the map are glass keys */
  :root #ctx .skip,:root #story .skip,:root #wMap>.btn-main.x{background:var(--gf)!important;-webkit-backdrop-filter:blur(10px)!important;backdrop-filter:blur(10px)!important;color:var(--gt)!important;
    border:1px solid var(--ge)!important;border-radius:10px!important;box-shadow:var(--gsh)!important;font-family:var(--glab)!important;font-weight:700}
  :root #ctx .skip:hover,:root #story .skip:hover,:root #wMap>.btn-main.x:hover{background:var(--gch)!important;border-color:var(--ga)!important}

  /* the boxes inside a window are the bar's boxes */
  :root #endLearn,:root #endBib,:root #tut .figs figure,:root #campCard .im,:root #coPanel .box,:root #coPanel .ex .eff,:root #wCard .card .eff{background:var(--gc)!important;
    border:1px solid var(--gce)!important;border-radius:12px!important;color:var(--gt)!important}
  :root #campCard .im{border:0!important;border-radius:0!important}
  :root #campCard{overflow:hidden}

  /* the shop (shops.js) was a wooden counter with shelves, a hanging sign and paper cards: now the glass, its keys and boxes */
  :root #wCard>.card.shopw:not(.paper){background:var(--gf)!important;-webkit-backdrop-filter:blur(10px) saturate(1.15)!important;backdrop-filter:blur(10px) saturate(1.15)!important;
    border:1px solid var(--ge)!important;border-radius:14px!important;box-shadow:var(--gsh)!important}
  :root #wCard>.card.shopw .shw{background:none!important;border:0!important;color:var(--gt)!important}
  :root #wCard>.card.shopw .shw .sl{background:var(--gob)!important;border-right:1px solid var(--grule)!important;box-shadow:none!important}
  :root #wCard>.card.shopw .shw .por{border:2px solid var(--ge)!important;box-shadow:var(--gsh)!important}
  :root #wCard>.card.shopw .shw small.k{color:var(--gtm)!important}
  :root #wCard>.card.shopw:not(.paper) .shw h3{color:var(--ga)!important}
  :root #wCard>.card.shopw .shw .hi{background:var(--gc)!important;color:var(--gt)!important;border:1px solid var(--gce);box-shadow:none!important}
  :root #wCard>.card.shopw .shw .hi::before{display:none}
  :root #wCard>.card.shopw .shw .nt{background:var(--gc)!important;color:var(--gt)!important;border:1px solid var(--gce)!important;border-left:3px solid var(--gload)!important;box-shadow:none!important}
  :root #wCard>.card.shopw .shw .nt.bad{border-left-color:var(--gred)!important}
  :root #wCard>.card.shopw .shw .pu{background:var(--gc)!important;border:1px solid var(--gce)!important;color:var(--gt)!important}
  :root #wCard>.card.shopw .shw .pu b{color:var(--ga)!important} :root #wCard>.card.shopw .shw .pu .co{color:var(--gtm)!important}
  :root #wCard>.card.shopw .shw .sbye{background:var(--gc)!important;color:var(--gt)!important;border:1px solid var(--gce)!important;border-radius:8px!important;box-shadow:none!important;text-transform:uppercase;letter-spacing:.06em}
  :root #wCard>.card.shopw .shw .sbye:hover{background:var(--gch)!important;border-color:var(--ga)!important}
  :root #wCard>.card.shopw .shw .sign{background:var(--gc)!important;border:1px solid var(--ge)!important;box-shadow:none!important;color:var(--ga)!important;text-shadow:none!important}
  :root #wCard>.card.shopw .shw .sign::before,:root #wCard>.card.shopw .shw .sign::after{display:none}
  :root #wCard>.card.shopw .shw .sign svg{filter:none}
  :root #wCard>.card.shopw .shw .tabs{border-bottom:1px solid var(--grule)!important}
  :root #wCard>.card.shopw .shw .tabs button{background:transparent!important;color:var(--gtm)!important;border:1px solid transparent!important;border-bottom:0!important}
  :root #wCard>.card.shopw .shw .tabs button.on{background:var(--gc)!important;color:var(--ga)!important;border-color:var(--gce)!important}
  :root #wCard>.card.shopw .shw .tabs button:hover:not(.on){background:var(--gch)!important;color:var(--gt)!important}
  :root #wCard>.card.shopw .shw .sh{background:none!important;box-shadow:none!important}
  :root #wCard>.card.shopw .shw .grid{background:none!important}
  :root #wCard>.card.shopw .shw .sc,:root #wCard>.card.shopw .shw .mi,:root #wCard>.card.shopw .shw .rc,:root #wCard>.card.shopw .shw .rumh,:root #wCard>.card.shopw .shw .rm,
  :root #wCard>.card.shopw .shw .pn,:root #wCard>.card.shopw .shw .why{background:var(--gc)!important;color:var(--gt)!important;border:1px solid var(--gce)!important;border-radius:12px!important;box-shadow:none!important;transform:none!important}
  :root #wCard>.card.shopw .shw .sc:hover{outline-color:var(--ga)!important;box-shadow:var(--gsh)!important}
  :root #wCard>.card.shopw .shw .pn::before{display:none}
  :root #wCard>.card.shopw .shw .board{background:none!important;box-shadow:none!important}
  :root #wCard>.card.shopw .shw .sc .nm,:root #wCard>.card.shopw .shw .rc .nm,:root #wCard>.card.shopw .shw .rc .th b,:root #wCard>.card.shopw .shw .rm .mk,:root #wCard>.card.shopw .shw .kinds span{color:var(--gt)!important}
  :root #wCard>.card.shopw .shw .rc h4,:root #wCard>.card.shopw .shw .pn h5,:root #wCard>.card.shopw .shw .why b,:root #wCard>.card.shopw .shw .rm .mk b{color:var(--ga)!important}
  :root #wCard>.card.shopw .shw .sc .ds,:root #wCard>.card.shopw .shw .sc .hv,:root #wCard>.card.shopw .shw .rc p,:root #wCard>.card.shopw .shw .rc .th em,:root #wCard>.card.shopw .shw .rc .ar,
  :root #wCard>.card.shopw .shw .rm q,:root #wCard>.card.shopw .shw .rm small,:root #wCard>.card.shopw .shw .pn .rw,:root #wCard>.card.shopw .shw .empty{color:var(--gtm)!important}
  :root #wCard>.card.shopw .shw .rumh p{color:var(--gt)!important}
  :root #wCard>.card.shopw .shw .rc .th{background:var(--gob)!important;border:1px solid var(--goe)}
  :root #wCard>.card.shopw .shw .rc .coin{background:var(--gch)!important;color:var(--ga)!important}
  :root #wCard>.card.shopw .shw .sc .svc{background:var(--gch)!important;color:var(--ga)!important}
  :root #wCard>.card.shopw .shw .tag{background:var(--ga)!important;color:var(--gai)!important;box-shadow:none!important}
  :root #wCard>.card.shopw .shw .tag.gain{background:var(--gload)!important}
  :root #wCard>.card.shopw .shw .tag::before{background:var(--gai)!important;opacity:.5}
  :root #wCard>.card.shopw .shw .mi .mb{background:var(--gtrack)!important}
  :root #wCard>.card.shopw .shw .sb{background:var(--ga)!important;color:var(--gai)!important;border:1px solid var(--ga)!important;box-shadow:none!important;text-transform:uppercase;letter-spacing:.06em}
  :root #wCard>.card.shopw .shw .sb:hover:not(:disabled){filter:brightness(1.08)}
  :root #wCard>.card.shopw .shw .sb.s2{background:var(--gc)!important;color:var(--gt)!important;border-color:var(--gce)!important}
  :root #wCard>.card.shopw .shw .sb.s2:hover:not(:disabled){background:var(--gch)!important;border-color:var(--ga)!important;filter:none}
  :root #wCard>.card.shopw .shw .sb:disabled{background:var(--gc)!important;color:var(--gtm)!important;border-color:var(--gce)!important;opacity:.6!important}

  /* the dimming behind a dialog: one light veil for all, so the world shows through the glass */
  :root #endmsg,:root #tut,:root #vtest,:root #vload,:root #news,:root #coPanel,:root #dCard,:root #wCard,:root #jPanel,:root #chap3,:root #jour3,:root #intlEnd{background:rgba(8,12,22,.30)!important}
  :root #cfg3 .bk,:root #side .bk{background:rgba(8,12,22,.30)!important}

  /* the settings' tabs and segmented choices */
  :root #cfg3 .tabs{border-color:var(--gce)!important}
  /* the panel under the tabs is the bar's box joined to the chosen tab, not a second glass window inside the first */
  :root #cfg3 .pop{background:var(--gc)!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;box-shadow:none!important;
    border:1px solid var(--gce)!important;border-top:0!important;border-radius:0 0 12px 12px!important;padding:16px 20px 18px!important}
  :root #cfg3 .tabs button{color:var(--gtm)!important;background:transparent!important;border-color:transparent!important;font-family:var(--glab)!important;font-weight:700}
  :root #cfg3 .tabs button[aria-selected="true"]{color:var(--ga)!important;background:var(--gc)!important;border-color:var(--gce)!important;border-bottom-color:transparent!important}
  :root #cfg3 .seg button{background:var(--gc)!important;color:var(--gt)!important;border-color:var(--gce)!important}
  :root #cfg3 .seg button.on,:root #cfg3 .seg button[aria-pressed="true"]{background:var(--ga)!important;color:var(--gai)!important;border-color:var(--ga)!important}
  `;
  const el = document.createElement('style'); el.id = 'glass3';
  el.textContent = css;
  // last in the head, and again whenever a window adds its own style later (some build theirs on first use)
  const last = () => { if (document.head.lastElementChild !== el) document.head.appendChild(el); };
  last();
  if (window.GLASS3) window.GLASS3.disconnect();                          // when the skin is loaded again (a test), one keeper only
  window.GLASS3 = new MutationObserver(last); window.GLASS3.observe(document.head, { childList: true });
})();

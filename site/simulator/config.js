// 9e Simulator · web3d prototype: the Configuració dialog (owner 2026-12-01). Every setting of the game in one dialog
// with a tab for each aspect: Àudio (all sounds, the music and its volume, the effects' volume, the drum, the troops'
// movement), Gràfics (the theme and the 3D view's options: outline, light, shadows, resolution, the film effects), Veu (the web's voice options) and Idioma. It opens from the side menu (Menú →
// Configuració) and from the title screen. The web's own settings panel (built by buildMapControls into #sideSet) is
// moved into the dialog whole, so its handlers and its sync code (syncVoiceOpts reads «.pop .vopts») keep working;
// only the music switch, the two volume sliders and the theme row are new.
(() => {
  'use strict';
  const pop = document.querySelector('#sideSet .pop');
  if (!pop) return;
  const TABS = [['compte', 'Compte'], ['audio', 'Àudio'], ['gfx', 'Gràfics'], ['veu', 'Veu'], ['idioma', 'Idioma'], ['priv', 'Privacitat'], ['credits', 'Crèdits']];
  const TAB_KEY = 'web3d.cfgTab';

  const css = `
  #cfg3{position:fixed;inset:0;z-index:200;display:none;align-items:center;justify-content:center}
  #cfg3.open{display:flex}
  #cfg3 .bk{position:absolute;inset:0;background:rgba(20,30,60,.38)}
  #cfg3 .dlg{position:relative;width:min(700px,calc(100vw - 32px));height:min(660px,calc(100vh - 32px));display:flex;flex-direction:column;box-sizing:border-box;
    background:var(--sheet);color:var(--ink);border:1px solid var(--line);border-top:4px solid var(--bleu);border-radius:6px;box-shadow:0 18px 48px -12px rgba(20,30,60,.55);
    font-family:var(--label);padding:16px 20px 14px}
  #cfg3 .hd{display:flex;align-items:center;justify-content:space-between}
  #cfg3 h3{font-family:var(--display);font-weight:400;font-size:1.7rem;color:var(--bleu);margin:0}
  #cfg3 .x{border:0;background:transparent;font-size:20px;color:var(--muted);cursor:pointer;padding:2px 8px}
  #cfg3 .tabs{display:flex;gap:2px;margin:10px 0 0;border-bottom:1px solid var(--line);overflow-x:auto}
  #cfg3 .tabs button{border:1px solid transparent;border-bottom:0;background:transparent;color:var(--muted);font:600 14px var(--label);letter-spacing:.04em;
    padding:7px 10px 8px;cursor:pointer;border-radius:5px 5px 0 0;margin-bottom:-1px;white-space:nowrap}
  #cfg3 .tabs button:hover{color:var(--bleu)}
  #cfg3 .tabs button[aria-selected="true"]{color:var(--bleu);background:var(--sheet);border-color:var(--line);border-bottom:1px solid var(--sheet)}
  #cfg3 .pop{display:flex!important;flex-direction:column;gap:10px;position:static;border:0;box-shadow:none;background:transparent;max-height:none;overflow-y:auto;
    padding:16px 20px 18px;flex:1;min-height:0;font-size:15px;color:var(--ink)}
  #cfg3 .pop>[data-tab]{display:none}
  #cfg3[data-tab="audio"] .pop>[data-tab="audio"],#cfg3[data-tab="gfx"] .pop>[data-tab="gfx"],
  #cfg3[data-tab="veu"] .pop>[data-tab="veu"],#cfg3[data-tab="idioma"] .pop>[data-tab="idioma"],#cfg3[data-tab="priv"] .pop>[data-tab="priv"],#cfg3[data-tab="credits"] .pop>[data-tab="credits"],#cfg3[data-tab="compte"] .pop>[data-tab="compte"]{display:flex}
  #cfg3 .pop>.priv3{flex-direction:column;gap:3px;font-size:14px;line-height:1.45}
  #btnCred3{border:0;background:transparent;color:var(--muted);font:600 13px var(--label);letter-spacing:.06em;text-decoration:underline;cursor:pointer;margin-top:.6rem}
  #cfg3 .pop>.priv3 p{margin:0 0 6px;font-family:var(--body);font-size:15px}
  #priv3{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:150;width:min(560px,calc(100vw - 24px));box-sizing:border-box;
    display:flex;align-items:center;gap:12px;padding:10px 14px;background:var(--sheet);color:var(--ink);border:1px solid var(--line);
    border-left:4px solid var(--bleu);border-radius:6px;box-shadow:0 10px 30px -10px rgba(20,30,60,.5);font:14px/1.4 var(--label)}
  #priv3 p{margin:0;flex:1;font-family:var(--body);font-size:15px}
  #priv3 button{flex:none;border:1px solid var(--bleu);border-radius:3px;padding:4px 12px;font:600 13px var(--label);cursor:pointer;background:var(--sheet);color:var(--bleu)}
  #priv3 button.ok{background:var(--bleu);color:var(--on-bleu)}
  #cfg3 .pop>.gver{display:block;margin-top:auto;border-top:1px dashed var(--line);padding-top:8px;font-size:12px;color:var(--muted)}
  #cfg3 .pop label{display:flex;gap:10px;align-items:center;cursor:pointer;white-space:normal}
  #cfg3 .pop input{accent-color:var(--bleu)}
  #cfg3 .pop .vopts{border-top:0;margin-top:0;padding-top:0;flex-direction:column;gap:8px}
  #cfg3 .pop .vopts .ph{display:none}
  #cfg3 .pop .vopts small{max-width:none}
  #cfg3 .pop .vopts .vb button{padding:3px 10px;font-size:13px;background:var(--sheet);color:var(--bleu);border:1px solid var(--bleu);border-radius:3px;cursor:pointer}
  #cfg3 .pop .vopts .vb button:hover{background:var(--quote-bg)!important}
  #cfg3 .pop .glang{margin-top:0;gap:6px}
  #cfg3 .pop .glang .gmute{display:none}
  #cfg3 .sec3{font-weight:700;color:var(--chasseur);text-transform:uppercase;letter-spacing:.08em;font-size:12px;border-bottom:1px solid var(--line);padding-bottom:3px;margin-top:4px}
  #cfg3 .vol3{display:flex;align-items:center;gap:12px;padding-left:28px}
  #cfg3 .vol3 span{flex:none;width:118px}
  #cfg3 .vol3 input{flex:1;min-width:0}
  #cfg3 .vol3 output{flex:none;width:42px;text-align:right;font-variant-numeric:tabular-nums;color:var(--muted)}
  #cfg3 .dim{opacity:.45}
  #cfg3 .row3{display:flex;align-items:center;justify-content:space-between;gap:10px}
  #cfg3 .seg{display:inline-flex;border:1px solid var(--line);border-radius:6px;overflow:hidden}
  #cfg3 .seg button{border:0;background:var(--sheet);color:var(--bleu);font:600 14px var(--label);padding:6px 14px;cursor:pointer}
  #cfg3 .seg button+button{border-left:1px solid var(--line)}
  #cfg3 .seg button.on{background:var(--bleu);color:var(--on-bleu)}
  #side .sec,#sideSet{display:none!important}
  `;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  // ---- the dialog ----
  const root = document.createElement('div'); root.id = 'cfg3';
  root.innerHTML = '<div class="bk"></div><div class="dlg" role="dialog" aria-modal="true" aria-labelledby="cfg3h">' +
    '<div class="hd"><h3 id="cfg3h">Configuració</h3><button type="button" class="x" title="Tancar" aria-label="Tancar">✕</button></div>' +
    '<div class="tabs" role="tablist">' + TABS.map(([k, l]) => '<button type="button" role="tab" data-t="' + k + '">' + l + '</button>').join('') + '</div></div>';
  document.body.appendChild(root);
  const dlg = root.querySelector('.dlg');
  dlg.appendChild(pop);

  // the web's panel, sorted into the tabs
  const [cbOn, cbDrum, cbMove] = [...pop.children].filter(n => n.tagName === 'LABEL');
  for (const n of [cbOn, cbDrum, cbMove]) if (n) n.dataset.tab = 'audio';
  const vopts = pop.querySelector('.vopts'); if (vopts) vopts.dataset.tab = 'veu';
  const glang = pop.querySelector('.glang'); if (glang) glang.dataset.tab = 'idioma';

  const mk = (html, tab, cls) => { const d = document.createElement('div'); d.innerHTML = html; const n = d.firstElementChild; n.dataset.tab = tab; if (cls) n.classList.add(cls); return n; };
  const sec = (t, tab) => mk('<div class="sec3">' + t + '</div>', tab);
  const slider = (label, tip) => mk('<label class="vol3" title="' + tip + '"><span>' + label + '</span><input type="range" min="0" max="100" step="5"><output></output></label>', 'audio');

  // Àudio: all sounds · the music · the effects
  const cbMusic = mk('<label title="La música del joc: menús, nivells, marxa, combat i campament"><input type="checkbox"><span>Música</span></label>', 'audio');
  const volMusic = slider('Volum', 'Volum de la música');
  const volSfx = slider('Volum', 'Volum dels efectes: trets, passos, tambor, ordres');
  const at = cbOn ? cbOn.nextSibling : pop.firstChild;
  for (const n of [sec('Música', 'audio'), cbMusic, volMusic, sec('Efectes', 'audio'), volSfx]) pop.insertBefore(n, at);
  if (cbDrum) pop.insertBefore(cbDrum, at); if (cbMove) pop.insertBefore(cbMove, at);
  if (cbOn) cbOn.querySelector('span').textContent = 'So';

  // Gràfics: the theme
  const gfx = mk('<div class="row3" id="gfx3"><span>Tema</span><span class="seg"><button type="button" data-theme="dark">Fosc</button><button type="button" data-theme="light">Clar</button></span></div>', 'gfx');
  pop.insertBefore(gfx, vopts || at);
  for (const b of gfx.querySelectorAll('button')) b.onclick = () => window.UI3 && UI3.setTheme(b.dataset.theme);
  if (window.UI3) UI3.setTheme(UI3.getTheme());

  // Gràfics: full screen (owner, 4 December 2026: «cada vegada que tinc un menú obert i apreto Esc, se'm treu la pantalla
  // completa»). The browser's own full screen always ends on Esc; the game's own, where the browser allows it (Chrome,
  // Edge), locks the Esc key (Keyboard Lock): Esc then closes the menus as usual, and holding it down leaves full screen.
  // On the live site the game runs in a frame of the home page (same origin), and the browser takes the Esc lock only
  // from the top page: the lock is therefore asked of the top window's keyboard when it can be reached.
  const KB = () => { try { if (window.top !== window && window.top.navigator.keyboard) return window.top.navigator.keyboard; } catch (e) { /* another origin */ } return navigator.keyboard; };
  const unlock = () => { const k = KB(); if (k && k.unlock) k.unlock(); };
  const FS = {
    on: () => !!document.fullscreenElement,
    async set(v) {
      try {
        if (!v) { unlock(); if (document.fullscreenElement) await document.exitFullscreen(); return; }
        if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
        const k = KB(); if (k && k.lock) await k.lock(['Escape']);
      } catch (e) { /* the browser refused: nothing changes */ }
    }
  };
  window.FS3 = FS;
  const fsRow = mk('<div class="row3" id="fs3"><span>Pantalla completa</span><span class="seg"><button type="button" data-fs="1">Activat</button><button type="button" data-fs="0">Desactivat</button></span></div>', 'gfx');
  pop.insertBefore(fsRow, gfx.nextSibling);
  const fsSync = () => { for (const b of fsRow.querySelectorAll('button')) b.classList.toggle('on', (b.dataset.fs === '1') === FS.on()); };
  for (const b of fsRow.querySelectorAll('button')) b.onclick = () => FS.set(b.dataset.fs === '1');
  document.addEventListener('fullscreenchange', () => { if (!FS.on()) unlock(); fsSync(); });
  fsSync();

  // Gràfics: the 3D view's own options (web3d.js, V3D_GFX). A quality preset at the top sets them all at once (the
  // light is a matter of taste, not of speed, so the presets leave it); below, each one on its own, in three groups.
  const G = window.V3D_GFX;
  const YN = [[true, 'Activat'], [false, 'Desactivat']];
  const PRESETS = G ? G.PRESETS : [];                                       // web3d.js keeps them (the automatic quality uses them too)
  const GROUPS = [
    ['Pantalla', [['res', 'Resolució', 'Alta: el doble de detall en pantalles Retina. Normal: molt més lleugera', [['high', 'Alta'], ['normal', 'Normal']]],
      ['dynres', 'Resolució dinàmica', 'Si el joc va lent, dibuixa menys punts fins que torna a anar fluid', YN],
      ['autoq', 'Ajust automàtic', 'Si el joc va lent, baixa la qualitat un graó; si va sobrat, la torna a pujar', YN],
      ['shadows', 'Ombres', 'Nítides: ben definides i fins lluny. Suaus i Simples: més lleugeres', [['csm', 'Nítides'], ['soft', 'Suaus'], ['simple', 'Simples'], ['off', 'Desactivat']]],
      ['men', 'Soldats', 'Detallats: soldats amb més detall i animats. Simples: figures senzilles, més lleugeres', [['model', 'Detallats'], ['simple', 'Simples']]],
      ['outline', 'Contorn', 'Una línia al voltant dels homes, els arbres i les cases. Prim: només a prop. Marcat: més gruixuda', [['soft', 'Prim'], [true, 'Marcat'], [false, 'Desactivat']]],
      ['light', 'Llum', 'Daurada: llum càlida de tarda. Neutra: llum blanca', [['gold', 'Daurada'], ['neutral', 'Neutra']]],
      ['palette', 'Colors', 'Naturals: colors suaus de sàlvia, ocre i maó. Vius: colors més forts', [['soft', 'Naturals'], ['vivid', 'Vius']]],
      ['air', 'Llunyania', 'Una boirina fa que el que és lluny es vegi més pàl·lid i blavós', YN]]],
    ['Cinema', [['ao', 'Ombra als racons', 'Enfosqueix una mica els racons, els peus de les parets i els espais entre les cases. Simple: més lleugera', [[true, 'Alta'], ['low', 'Simple'], [false, 'Desactivat']]],
      ['bloom', 'Resplendor', 'Un halo suau al voltant de la llum més forta', YN],
      ['grade', 'Color de cinema', 'Colors una mica més càlids i les vores de la imatge més fosques, com en una pel·lícula', YN],
      ['dof', 'Desenfocament', 'A les escenes de cinema, el fons i el primer pla es veuen desenfocats', YN]]],
    ['Escenari', [['terrain', 'Textura del terra', 'Herba, fang i camins pintats sobre el terreny, amb relleu o sense', [['relief', 'Relleu'], ['flat', 'Simple'], ['off', 'Desactivat']]],
       ['grass', 'Herba i flors', 'Mates d\'herba i flors pel camp', YN], ['stones', 'Pedres i roques', 'Pedres i roques escampades pel camp', YN], ['birds', 'Ocells', 'Estols d\'ocells que volen per sobre del mapa', YN],
      ['sky', 'Cel', 'Núvols que passen a poc a poc, segons l\'hora i el temps que faci', YN], ['reflect', 'Reflexos', 'L\'aigua reflecteix el cel i les ribes, amb una vora suau', YN],
      ['trees', 'Arbres', 'Detallats: roures, pins i pins pinyers, amb boscos grans al voltant. Simples: arbres d\'una sola capçada', [['rich', 'Detallats'], ['simple', 'Simples']]],
      ['far', 'Distància de visió', 'Fins on es dibuixen els arbres i les cases al món obert: Lluny (430 m) o A prop (260 m, més lleuger)', [['far', 'Lluny'], ['near', 'A prop']]],
      ['treeLod', 'Detall dels arbres', 'A quina distància els arbres es dibuixen més senzills: Lluny (95 m) o A prop (55 m, més lleuger)', [['far', 'Lluny'], ['near', 'A prop']]],
      ['river', 'Rius', 'Detallats: rius entre ribes, amb platges de grava, illots, ponts de pedra, molins i barques. Simples: només una cinta d\'aigua', [['rich', 'Detallats'], ['simple', 'Simples']]],
      ['flora', 'Plantes', 'Rica: falgueres, bolets, herba alta i flors del bosc segons el terreny. Simple: només mates d\'herba i flors', [['rich', 'Rica'], ['plain', 'Simple']]],
      ['ground', 'Detall del terreny', 'Ric: terra en facetes petites, turons a l\'horitzó, roques, vinyes, horts i garbes. Mitjà: el mateix sense els detalls dels camps. Simple: terra llis. Els turons de les Ardenes hi són sempre', [['rich', 'Ric'], ['fine', 'Mitjà'], ['plain', 'Simple']]]]],   // v4 ground (terrain.js)
    ['Animació', [['wind', 'Vent', 'Els arbres, els matolls, l\'herba i les flors es mouen amb el vent', YN], ['water', 'Aigua', 'Reflexos que es mouen pel riu i els estanys', YN]]]];
  if (G) {
    let at3 = gfx.nextSibling;
    const add = n => { pop.insertBefore(n, at3); return n; };
    const seg = (opts, cls) => '<span class="seg' + (cls ? ' ' + cls : '') + '">' + opts.map(([v, l], i) => '<button type="button" data-i="' + i + '">' + l + '</button>').join('') + '</span>';
    const marks = [];
    add(sec('Qualitat', 'gfx'));
    const pre = add(mk('<div class="row3" title="Tria-ho tot d\'un cop; després pots canviar cada opció"><span class="pq" style="color:var(--muted);font-style:italic"></span>' + seg(PRESETS.map(([l], i) => [i, l])) + '</div>', 'gfx'));
    const markPre = () => {
      const now = G.all(), hit = PRESETS.findIndex(([, o]) => Object.keys(o).every(k => now[k] === o[k]));
      for (const b of pre.querySelectorAll('button')) b.classList.toggle('on', +b.dataset.i === hit);
      pre.querySelector('.pq').textContent = hit < 0 ? 'Personalitzada' : '';            // none of the four: the options were changed one by one
    };
    const markAll = () => { for (const m of marks) m(); markPre(); };
    for (const b of pre.querySelectorAll('button')) b.onclick = () => { G.setAll(PRESETS[+b.dataset.i][1]); markAll(); };
    for (const [title, rows] of GROUPS) {
      add(sec(title, 'gfx'));
      for (const [k, t, tip, opts] of rows) {
        const row = add(mk('<div class="row3" title="' + tip + '"><span>' + t + '</span>' + seg(opts) + '</div>', 'gfx'));
        marks.push(() => { for (const b of row.querySelectorAll('button')) b.classList.toggle('on', G.get(k) === opts[+b.dataset.i][0]); });
        for (const b of row.querySelectorAll('button')) b.onclick = () => { G.set(k, opts[+b.dataset.i][0]); markAll(); };
      }
    }
    // the performance meter (perfmeter.js): fps, the longest frame and the hitches, with a report to copy
    if (window.PERFMETER) {
      const row = add(mk('<div class="row3" title="Mostra a baix els fotogrames per segon i les estrebades, amb un informe per copiar"><span>Mesurador</span>' + seg(YN) + '</div>', 'gfx'));
      const m = () => { for (const b of row.querySelectorAll('button')) b.classList.toggle('on', PERFMETER.on() === YN[+b.dataset.i][0]); };
      marks.push(m);
      for (const b of row.querySelectorAll('button')) b.onclick = () => { PERFMETER.set(YN[+b.dataset.i][0]); m(); };
    }
    markAll();
    G.onChange = markAll;                                                     // the automatic quality changed the settings
  }

  if (glang) pop.insertBefore(mk('<div class="sec3">Idioma del joc</div>', 'idioma'), glang);

  // ---- the audio controls ----
  const pct = v => Math.round(v * 100);
  function setRange(row, v) { row.querySelector('input').value = pct(v); row.querySelector('output').textContent = pct(v) + '%'; }
  function refresh() {
    const S = SFX.S, on = !!S.on;
    cbMusic.querySelector('input').checked = S.music !== false;
    setRange(volMusic, S.musicVol); setRange(volSfx, S.sfxVol);
    cbMusic.classList.toggle('dim', !on); volMusic.classList.toggle('dim', !on || S.music === false);
    for (const n of [volSfx, cbDrum, cbMove]) if (n) n.classList.toggle('dim', !on);
  }
  cbMusic.querySelector('input').onchange = e => { SFX.S.music = e.target.checked; SFX.save(); MUSIC.sync(); refresh(); };
  volMusic.querySelector('input').oninput = e => { MUSIC.setVol(e.target.value / 100); refresh(); };
  volSfx.querySelector('input').oninput = e => { SFX.setVol(e.target.value / 100); refresh(); };
  volSfx.querySelector('input').onchange = () => { if (SFX.S.on) SFX.click(); };          // a click to hear the new level
  if (cbOn) cbOn.querySelector('input').addEventListener('change', refresh);
  const _su = soundUi;                                       // the mute buttons (title screen) change SFX.S.on as well
  soundUi = function () { const r = _su.apply(this, arguments); refresh(); return r; };

  // ---- Privacitat (owner, 2026-12-16, before the public beta): what the game keeps and what it sends ----
  // Each title and paragraph is one plain text node, so the English of i18n/en.json replaces it whole.
  const PRIV = [
    ['Què es desa en aquest navegador', "El progrés, les opcions i, si fas servir la veu, les teves plantilles de veu es desen en aquest navegador; el progrés i la veu apresa, també al teu compte. No hi ha cookies de publicitat ni de seguiment, ni cap eina d'analítica."],
    ['El compte', "Per jugar cal un compte del joc. El joc hi desa tota la partida i envia les teves puntuacions al rànquing, on els altres jugadors veuen el teu nom de guerre. Els comptes del joc són a part dels de la web del 9e; el correu només serveix per entrar i recuperar la contrasenya."],
    ['La veu', "El micròfon només s'obre quan actives el mode de veu. Amb el motor local, l'àudio no surt del navegador. Amb el motor de Google, el navegador envia l'àudio al servei de Google."],
    ['Dades de veu compartides', "Per defecte no s'envia res. Si actives Compartir dades anònimes (Configuració → Veu), el joc envia el text que sent i què n'entén, el nivell i un identificador de sessió aleatori, mai l'àudio, i afegeix les pronunciacions apreses al diccionari comú."],
    ['Altres serveis', "El joc baixa les fonts de Google Fonts, les biblioteques de jsDelivr, i les traduccions i el model de veu de Supabase o de GitHub. Com passa amb qualsevol web, aquests servidors veuen la teva adreça IP."],
    ['Esborrar les dades', "Configuració → Veu → Oblidar esborra la veu apresa. Per esborrar-ho tot d'aquest navegador, esborra les dades del lloc a la configuració del navegador. Per esborrar el teu compte amb la partida i les puntuacions: Configuració → Compte → Esborrar el compte."]
  ];
  {
    const box = document.createElement('div'); box.className = 'priv3'; box.dataset.tab = 'priv';
    for (const [t, x] of PRIV) {
      const h = document.createElement('div'); h.className = 'sec3'; h.textContent = t; box.appendChild(h);
      const q = document.createElement('p'); q.textContent = x; box.appendChild(q);
    }
    pop.insertBefore(box, pop.querySelector(':scope > .gver'));
  }

  // ---- Crèdits (owner, 2026-12-16, before the public beta): who made the game and what it is made of ----
  // The origins and licences are documented in README.md («Credits»); the owner confirmed the music, the pictures and the name.
  const CREDITS = [
    ['El joc', "Disseny i desenvolupament: Albert Sangenís, amb el 9e Régiment d'Infanterie Légère. Programat amb l'ajuda de Claude (Anthropic)."],
    ['La música', "La cançó del 9e Régiment d'Infanterie Légère, arranjada per a quartet de corda, sona als menús i al campament. Les altres peces (nivells, món obert, marxa, combat, cinemàtiques, victòria i derrota), a la manera dels quartets de finals del segle XVIII, s'han generat amb IA (Suno) sota la direcció de l'autor."],
    ['Fonts', "La campanya es basa en «Incomparable: Napoleon's 9th Light Infantry Regiment», de T. E. Crowdy (Osprey, 2012). La instrucció és la de l'École du peloton del Reglament de 1791, segons les làmines de l'Asociación de Recreación Histórica «Batalla de Vitoria 1813». El fanion, segons la làmina de Kennedy i Chantelat. Els ciutadans s'inspiren en la fira de Lille de François Watteau (1785)."],
    ['La veu d\'en Biberon', "És la veu de Terry Crowdy, recreada amb el seu consentiment amb ElevenLabs."],
    ['Imatges, figures i sons', "Retrats, imatges de càrrega i objectes generats amb IA (Nano Banana i Gemini) sota la direcció de l'autor. Soldats i ciutadans modelats amb Tripo, sobre un esquelet de Mixamo. Cos base de les figures: Universal Base Characters de Quaternius (CC0). Textures del terra: Poly Haven (CC0). Sons d'ambient generats amb ElevenLabs; els efectes del joc es creen dins del navegador."],
    ['Programari', "three.js (llicència MIT). vosk-browser i Vosk (Apache 2.0). Model de reconeixement de veu en francès vosk-model-small-fr-pguyot-0.3, de Paul Guyot (CC BY-NC-SA 4.0). Tipus de lletra IM Fell French Canon SC, Pinyon Script, Alegreya i Alegreya Sans SC (SIL Open Font License), servides per Google Fonts."]
  ];
  {
    const box = document.createElement('div'); box.className = 'priv3'; box.dataset.tab = 'credits';
    for (const [t, x] of CREDITS) {
      const h = document.createElement('div'); h.className = 'sec3'; h.textContent = t; box.appendChild(h);
      const q = document.createElement('p'); q.textContent = x; box.appendChild(q);
    }
    pop.insertBefore(box, pop.querySelector(':scope > .gver'));
  }

  // ---- tabs, open and close ----
  function setTab(t) {
    if (!TABS.some(([k]) => k === t)) t = 'audio';
    root.dataset.tab = t;
    for (const b of root.querySelectorAll('.tabs button')) b.setAttribute('aria-selected', b.dataset.t === t ? 'true' : 'false');
    try { localStorage.setItem(TAB_KEY, t); } catch (e) { /* private window */ }
  }
  for (const b of root.querySelectorAll('.tabs button')) b.onclick = () => setTab(b.dataset.t);
  let last = 'audio'; try { last = localStorage.getItem(TAB_KEY) || 'audio'; } catch (e) { /* private window */ }
  setTab(last);
  const isOpen = () => root.classList.contains('open');
  function open(tab) { if (tab) setTab(tab); refresh(); if (window.TESTER) TESTER.refresh(); if (typeof syncVoiceOpts === 'function') syncVoiceOpts(); root.classList.add('open'); root.querySelector('.tabs [aria-selected="true"]').focus(); }
  function close() { root.classList.remove('open'); }
  root.querySelector('.bk').onclick = close;
  root.querySelector('.x').onclick = close;
  window.addEventListener('keydown', e => {
    if (!isOpen()) return;
    if (e.key === 'Escape') close();
    else if (e.target && /INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName) && (e.key === ' ' || e.key === 'Enter')) return;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      if (e.target && e.target.type === 'range') return;
      const i = TABS.findIndex(([k]) => k === root.dataset.tab), n = TABS[(i + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length][0];
      setTab(n); root.querySelector('.tabs [aria-selected="true"]').focus();
    } else return;
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);
  window.CFG3 = { open, close, isOpen };

  // The first visit: a short notice at the bottom, until the player closes it (localStorage «9ePrivacy»).
  const PRIV_KEY = '9ePrivacy', PRIV_V = '1';
  let seen = false; try { seen = localStorage.getItem(PRIV_KEY) === PRIV_V; } catch (e) { /* private window */ }
  if (!seen) {
    const n = document.createElement('div'); n.id = 'priv3'; n.setAttribute('role', 'region'); n.setAttribute('aria-label', 'Privacitat');
    const t = document.createElement('p');
    t.textContent = "El joc desa el teu progrés en aquest navegador i no fa servir cookies de seguiment. La veu només s'activa si tu la tries.";
    const more = document.createElement('button'); more.type = 'button'; more.textContent = 'Més informació';
    const ok = document.createElement('button'); ok.type = 'button'; ok.className = 'ok'; ok.textContent = "D'acord";
    const done = () => { n.remove(); try { localStorage.setItem(PRIV_KEY, PRIV_V); } catch (e) { /* private window */ } };
    more.onclick = () => { done(); open('priv'); };
    ok.onclick = done;
    n.append(t, more, ok); document.body.appendChild(n);
  }

  // ---- where it opens: the side menu and the title screen ----
  const pn = document.querySelector('#side .pn');
  if (pn) {
    const b = document.createElement('button'); b.className = 'sb'; b.id = 'sideCfg3'; b.innerHTML = '<span>⚙</span>Configuració';
    b.onclick = () => open();
    pn.insertBefore(b, pn.querySelector('.sec') || null);
  }
  const card = document.getElementById('titleCard') || document.getElementById('screenTitle');
  if (card) {
    const b = document.createElement('button'); b.className = 'btn-main alt'; b.id = 'btnCfg3';
    b.innerHTML = 'Configuració<small>So, música, gràfics, veu i idioma</small>';
    b.onclick = () => open();
    card.insertBefore(b, document.getElementById('verTitle'));
    const c = document.createElement('button'); c.type = 'button'; c.id = 'btnCred3'; c.textContent = 'Crèdits';
    c.onclick = () => open('credits');
    card.insertBefore(c, document.getElementById('verTitle'));
  }
})();

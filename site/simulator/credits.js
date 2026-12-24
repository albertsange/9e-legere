// 9e Simulator · web3d prototype: the opening credits (owner, 22 December 2026: «quan s'obri el joc, abans d'entrar al
// menu, com a crèdits inicials … 9e Légère presents (amb el logo), based on the original work by Terry Crowdy …
// Incomparable (el llibre), 9e Simulator»).
//
// Four cards on black, as at the start of a film, between the start-up check (bootGame in index.html, which calls
// CREDITS.play) and the title screen: the group and its badge, the author («a Game by Caporal Toilette», owner, 23
// December 2026), the book, the game's name; about 13 s in all. The music starts with the game's name (owner, 24
// December 2026), or with the title screen when they are skipped before it. They come after the check, so a reload for a new version never shows them twice. A click or any key skips them. They are in
// English in both languages, as the owner wrote them. Not shown when the address opens a level (any «#…»), with
// «?nocredits», or when the 3D view could not start (fail.js).
(() => {
  'use strict';
  const CARDS = [['credit1', 3200], ['creditA', 2900], ['credit2', 3800], ['credit3', 2800]], FADE = 700, OUT = 1100;   // each card's time on screen, its fades included (ms)
  const css = document.createElement('style');
  css.textContent = `
    #credits{position:fixed;inset:0;z-index:400;background:#07080b;color:#f4eedf;opacity:0;transition:opacity .5s ease;cursor:default;
      text-align:center;font-family:"Barlow Semi Condensed","Avenir Next Condensed","Arial Narrow",sans-serif;user-select:none;-webkit-user-select:none;}
    #credits.on{opacity:1;} #credits.out{opacity:0;pointer-events:none;transition:opacity ${OUT}ms ease;}
    #credits .creditCard{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0 6vw;
      box-sizing:border-box;opacity:0;transform:scale(.985);transition:opacity ${FADE}ms ease,transform 4.5s ease-out;}
    #credits .creditCard.on{opacity:1;transform:scale(1.015);}
    #credits img{width:clamp(130px,24vh,220px);height:auto;margin-bottom:3.2vh;}
    #credits b{display:block;font:italic 600 clamp(2.2rem,5vw,3.8rem)/1.1 "Cormorant Garamond","Hoefler Text",Georgia,serif;}
    #credits b sup{font-size:.55em;}
    #credits .credit3 b{font-size:clamp(3rem,8vw,6rem);color:#e3c172;}
    #credits small{display:block;font-size:clamp(.9rem,1.5vw,1.15rem);font-weight:600;letter-spacing:.26em;text-transform:uppercase;color:#e3c172;}
    #credits .credit1 small{margin-top:1.4vh;} #credits .creditA small{margin-bottom:1.6vh;} #credits .credit2 small{line-height:1.7;margin-bottom:2.4vh;}
    #credits i{display:block;margin-top:1.2vh;font:italic 600 clamp(1.05rem,1.9vw,1.45rem)/1.3 "Cormorant Garamond","Hoefler Text",Georgia,serif;color:#d9d2bf;}
    @media (prefers-reduced-motion:reduce){#credits .creditCard,#credits .creditCard.on{transform:none;}}`;
  document.head.appendChild(css);
  const el = document.createElement('div'); el.id = 'credits'; el.setAttribute('data-noi18n', '');
  el.innerHTML = '<div class="creditCard credit1"><img src="img/logo-white.png" alt=""><b>9<sup>e</sup> Légère</b><small>presents</small></div>' +
    '<div class="creditCard creditA"><small>a Game by</small><b>Caporal Toilette</b></div>' +
    '<div class="creditCard credit2"><small>Based on the original work<br>by T. E. Crowdy</small><b>Incomparable</b><i>Napoleon’s 9th Light Infantry Regiment</i></div>' +
    '<div class="creditCard credit3"><b>9<sup>e</sup> Simulator</b></div>';

  let skipped = false, wake = null;
  const skip = e => { if (e.type === 'keydown' && (e.metaKey || e.ctrlKey || e.altKey)) return; e.stopPropagation(); e.preventDefault(); skipped = true; if (wake) wake(); };
  const wait = ms => skipped ? Promise.resolve() : new Promise(r => { const t = setTimeout(r, ms); wake = () => { clearTimeout(t); r(); }; });
  const pause = ms => new Promise(r => setTimeout(r, ms));
  const inTitle = () => typeof screen !== 'undefined' && screen === 'title';      // a level started meanwhile (a test) ends them

  // the game's name is on screen (its card, or the title screen when the credits are skipped): the music starts
  const named = () => { if (CREDITS.named) return; CREDITS.named = true; if (typeof MUSIC === 'object') MUSIC.sync(); };

  // Resolves when the start-up check may go: the picture is black and the title screen is about to appear under it.
  async function play() {
    if (location.hash.length > 1 || /[?&]nocredits\b/.test(location.search) || document.getElementById('gfail') || !inTitle()) return;
    CREDITS.on = true;
    if (typeof MUSIC === 'object') MUSIC.ready();                                   // the song is loaded by the time the name shows
    document.body.appendChild(el); void el.offsetWidth; el.classList.add('on');
    // on document, in the capture phase: the game does not see the key, and the music (index.html, MUSIC) still wakes with it
    document.addEventListener('pointerdown', skip, true); document.addEventListener('keydown', skip, true);
    await wait(550);
    for (const [c, ms] of CARDS) {
      if (skipped || !inTitle()) break;
      const card = el.querySelector('.' + c);
      card.classList.add('on'); if (c === 'credit3') named();
      await wait(ms - FADE);
      card.classList.remove('on'); await wait(FADE);
    }
    named();
    el.classList.add('out');
    pause(OUT + 50).then(() => { CREDITS.on = false; el.remove(); if (typeof MUSIC === 'object') MUSIC.sync(); document.removeEventListener('pointerdown', skip, true); document.removeEventListener('keydown', skip, true); });
  }
  window.CREDITS = { play, on: false, named: false };
})();

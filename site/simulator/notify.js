// 9e Simulator · web3d prototype: the quiet notifications of the open world (owner, 15 December 2026).
//
// While Biberon's podcast tells its episodes, the rest of what happens on the road (a history of his found, a letter or
// an egg picked up, the name of a place, a fingerpost, the men tired or hungry, the night) is told by one small line
// under the compass: one at a time, a few seconds each, no sound, nothing to close. NOTE(html, { ms, now }) queues a
// line (a line already showing or waiting is not repeated); now: true shows it at once, for the answer to something
// the player just did. world.js's toast and the open world's banners, fingerposts and ◆ histories come here.
(function () {
  'use strict';
  const css = document.createElement('style');
  css.textContent = `
    #note3{position:fixed;left:50%;top:128px;transform:translate(-50%,-6px);z-index:41;pointer-events:none;opacity:0;
      transition:opacity .4s,transform .4s;max-width:min(560px,80vw);padding:7px 15px;border-radius:11px;
      font:600 14px/1.35 var(--glab);color:var(--ga);text-align:center}
    #note3.on{opacity:1;transform:translate(-50%,0)} #note3 b{color:var(--ggold,#e3c172)}
    #note3 small{display:block;font-weight:500;opacity:.75;font-size:12px}
    #note3 .who{font-variant:small-caps;letter-spacing:.06em;color:var(--ggold,#e3c172);margin-right:4px}
    #note3 .rows div{display:inline-block;margin:0 7px} #note3 .rows em{font-style:normal;opacity:.7;margin-left:4px}
    #note3 .rows .ar{margin-right:3px}
    @media (max-height:760px){#note3{font-size:13px}}`;
  document.head.appendChild(css);
  const el = document.createElement('div'); el.id = 'note3'; el.className = 'g3p';
  document.body.appendChild(el);

  const Q = []; let cur = null, t = 0;
  function show(html, ms) {
    cur = html; el.innerHTML = html; el.classList.add('on');
    clearTimeout(t); t = setTimeout(() => { el.classList.remove('on'); cur = null; t = setTimeout(nextUp, 450); }, ms);
  }
  function nextUp() { if (!cur && Q.length) { const [h, ms] = Q.shift(); show(h, ms); } }
  function NOTE(html, o = {}) {
    if (!html) return;
    const ms = o.ms || 3600;
    if (o.now) { Q.length = 0; show(html, ms); return; }
    if (cur === html || Q.some(q => q[0] === html)) return;
    Q.push([html, Math.min(ms, 6000)]); if (Q.length > 4) Q.shift();
    if (!cur) nextUp();
  }
  NOTE.clear = () => { Q.length = 0; clearTimeout(t); el.classList.remove('on'); cur = null; };
  window.NOTE = NOTE;
})();

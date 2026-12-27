// 9e Simulator · web3d prototype: the open world's drawn icons (owner, 4 December 2026: "els emoticonos del mapa i del
// joc no poden ser emojis, han de ser dibuixos especifics").
//
// One library of small drawings on a 24-unit grid, each in a round badge of its kind's colour with a light ring, so that
// it reads on the map's paper, on the minimap and over the 3D ground alike. Used by the map (world.js), the minimap
// (minimap.js), the marks over the view and the compass (world.js), the diary and the shops (journal.js, shops.js),
// people.js and items.js.
//   PICTO.svg(kind, px, { q, dim, ring }) → an <svg> string (q: a question mark, for a place not yet known; dim: greyed)
//   PICTO.img(kind, opts) → a cached Image of the same drawing, for the canvases (ready once PICTO.ready resolves)
//   PICTO.draw(g, kind, x, y, px, opts) → draws it centred on a 2D canvas (nothing until the image is ready)
//   PICTO.emo(html) → the same text with the old symbols (★ ❗ ◆ ✉ 👁 …) replaced by inline icons
//   PICTO.NAME[kind] → what it stands for (Catalan; the English is in i18n/en.json)
(() => {
  'use strict';
  const star = (cx, cy, R, r) => { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r : R; d += (i ? 'L' : 'M') + (cx + Math.cos(a) * q).toFixed(2) + ' ' + (cy + Math.sin(a) * q).toFixed(2); } return d + 'Z'; };
  // glyphs: [path, mode] — 'f' light fill with a fine dark edge, 's' light stroke (width in the third place), 'd' dark fill,
  // 'r' red fill, 'k' dark stroke
  const G = {
    order: [[star(12, 12.3, 8.6, 3.7), 'f']],
    mission: [['M5 19.5Q11 13 18.5 4', 's', 2.1], ['M19 19.5Q13 13 5.5 4', 's', 2.1], ['M3.5 16.5l4.5 4.5M20.5 16.5l-4.5 4.5', 's', 2.2]],
    won: [['M12 20.5C6 19 3.8 13 5.6 6.5', 's', 1.8], ['M12 20.5C18 19 20.2 13 18.4 6.5', 's', 1.8],
      ['M5.8 9.5c-2-.6-3-2.2-2.8-3.8 1.8.1 3 1.3 2.8 3.8zM5.6 13.5c-2.1-.2-3.4-1.6-3.5-3.2 1.8-.2 3.2.9 3.5 3.2zM7.4 17.3c-2.1.3-3.7-.8-4.1-2.4 1.7-.5 3.4.4 4.1 2.4z', 'f'],
      ['M18.2 9.5c2-.6 3-2.2 2.8-3.8-1.8.1-3 1.3-2.8 3.8zM18.4 13.5c2.1-.2 3.4-1.6 3.5-3.2-1.8-.2-3.2.9-3.5 3.2zM16.6 17.3c2.1.3 3.7-.8 4.1-2.4-1.7-.5-3.4.4-4.1 2.4z', 'f']],
    errand: [['M4.5 4.5h15a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2h-8l-4.5 3.8v-3.8h-2.5a2 2 0 0 1-2-2V6.5a2 2 0 0 1 2-2z', 'f'], ['M10.8 6.8h2.4l-.4 5.6h-1.6z', 'd'], ['M12 15.6a1.3 1.3 0 1 1 0-.01z', 'd']],
    talk: [['M4.5 4.5h15a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2h-8l-4.5 3.8v-3.8h-2.5a2 2 0 0 1-2-2V6.5a2 2 0 0 1 2-2z', 'f'], ['M8 11a1.2 1.2 0 1 1 0-.01zM12 11a1.2 1.2 0 1 1 0-.01zM16 11a1.2 1.2 0 1 1 0-.01z', 'd']],
    story: [['M2.5 6.2q4.8-1.8 9.5 1v12.5q-4.7-2.6-9.5-1z', 'f'], ['M21.5 6.2q-4.8-1.8-9.5 1v12.5q4.7-2.6 9.5-1z', 'f'], ['M4.5 9.5q2.8-.6 5.5.6M4.5 12.3q2.8-.6 5.5.6M14 10.1q2.7-1.2 5.5-.6M14 12.9q2.7-1.2 5.5-.6', 'k', 0.7]],
    letter: [['M3 6.5h18v12H3z', 'f'], ['M3 6.5l9 7 9-7', 'k', 1], ['M12 15.6a2.2 2.2 0 1 1 0-.01z', 'r']],
    assignat: [['M2.5 7h19v10.5h-19z', 'f'], ['M4.5 9h15v6.5h-15z', 'k', 0.7], ['M8 12.2a2 2 0 1 1 0-.01z', 'r'], ['M12 10.8h6M12 12.4h5M12 14h6', 'k', 0.8]],
    trophy: [['M6 2.8v18.5', 's', 1.8], ['M6.8 4h12.5v9H6.8z', 'f'], ['M7.5 4.6l11 7.8M18.5 4.6l-11 7.8', 'k', 1.3], ['M6 2.6a1.2 1.2 0 1 1 0-.01z', 'f']],
    mill: [['M10 21l1-8.5h2l1 8.5z', 'f'], ['M12 11.2L5 4.8l1.5-1.4z M12 11.2l6.6-6.8 1.4 1.5z M12 11.2l6.6 6.4-1.4 1.5z M12 11.2l-6.8 6.6-1.5-1.4z', 'f'], ['M12 12.4a1.3 1.3 0 1 1 0-.01z', 'd']],
    tower: [['M8 21V10l4-6.5 4 6.5v11z', 'f'], ['M11 13h2v3h-2z', 'd'], ['M12 1.6v2.6M10.9 2.5h2.2', 'k', 0.9]],
    cantiniere: [['M2.5 19.5L11 5l8.5 14.5z', 'f'], ['M11 19.5L9 13.5h4z', 'd'], ['M11 5V2.5l3 1-3 1', 'k', 0.9], ['M17 14.5h4.5v5H17z', 'f'], ['M17 16.2h4.5M17 17.9h4.5', 'k', 0.6]],
    camp: [['M2.5 19.5L12 4.5l9.5 15z', 'f'], ['M12 19.5l-2.4-6.5h4.8z', 'd'], ['M12 4.5v-2.2', 'k', 1.1]],
    cobbler: [['M3.5 16.5c0-3.2 1.6-6.4 3.6-7.6l2.2 2.9c2.2 1 5.3 1.1 8.6 2.1 2 .6 2.6 2.5 2.6 3.6v1.2H3.5z', 'f'], ['M3.5 18.5h17.4', 'k', 1.4], ['M7.1 8.9l1-3.4h2.4', 'k', 1]],
    baker: [['M2.8 15.6c0-5.2 4.2-8.4 9.2-8.4s9.2 3.2 9.2 8.4c0 1.8-1.4 2.9-3 2.9H5.8c-1.6 0-3-1.1-3-2.9z', 'f'], ['M7.5 9.6l1.6 3.4M11.3 8.4l1.2 3.6M15.2 9l.9 3.6', 'k', 1.1]],
    tailor: [['M7 17.5a2.6 2.6 0 1 1 0-.01zM17 17.5a2.6 2.6 0 1 1 0-.01z', 's', 1.6], ['M8.6 15.6L16.4 3.5M15.4 15.6L7.6 3.5', 's', 1.9]],
    armourer: [['M3.5 11.5h12.5c0 2.2 2 3.2 4.5 3.2v1.3h-6l1.1 3.8H7.2l1.1-3.8c-2.6 0-4.8-2-4.8-4.5z', 'f'], ['M13.6 2.6l4.8 4.8-1.6 1.6-4.8-4.8z', 'f'], ['M15.2 5.8l-6 6', 's', 1.8]],
    tavern: [['M5 7.5h10.5v11.5a1.5 1.5 0 0 1-1.5 1.5H6.5A1.5 1.5 0 0 1 5 19z', 'f'], ['M15.5 9.6h1.9a2.2 2.2 0 0 1 2.2 2.2v2.4a2.2 2.2 0 0 1-2.2 2.2h-1.9', 's', 1.7],
      ['M4.4 8.2c-.6-2.4 1.4-4 3.2-3.2.8-1.6 3.4-1.8 4.4-.2 1.6-.8 3.8.4 3.4 3.4z', 'f'], ['M8 11v7M11.5 11v7', 'k', 0.8]],
    surgeon: [['M9.2 3.5h5.6v5.7h5.7v5.6h-5.7v5.7H9.2v-5.7H3.5V9.2h5.7z', 'f']],
    hunt: [['M12 21v-6.2', 's', 2], ['M12 15C8.8 13.6 6.4 10.4 6.2 4M6.8 9.2L3.4 7.4M6.4 6.4l-3-.9M12 15c3.2-1.4 5.6-4.6 5.8-11M17.2 9.2l3.4-1.8M17.6 6.4l3-.9', 's', 1.7], ['M12 15.4a2.4 2.4 0 1 1 0-.01z', 'f']],
    pickup: [['M8.2 8.4c-3.6 3-4 11.6 3.8 11.6s7.4-8.6 3.8-11.6z', 'f'], ['M8.6 8.2h6.8l1.2-3.2c-3.2.9-6 .9-9.2 0z', 'f'], ['M8.4 8.6h7.2', 'k', 1.3]],
    town: [['M2.8 20.5V12l4.4-4.2 4.4 4.2v8.5z', 'f'], ['M11 20.5V9.6l5.1-5.1 5.1 5.1v10.9z', 'f'], ['M6 15h2.4v2.8H6zM14.9 12.5h2.4v3h-2.4z', 'd']],
    waypoint: [['M12 21.5c-4.2-5-7-8.2-7-12.2a7 7 0 0 1 14 0c0 4-2.8 7.2-7 12.2z', 'f'], ['M12 9.3a2.6 2.6 0 1 1 0-.01z', 'd']],
    company: [['M12 3l7 17-7-4.5L5 20z', 'f']],
    shop: [['M3 9.5l1.6-5h14.8l1.6 5z', 'f'], ['M4.5 10.5h15v10h-15z', 'f'], ['M9.5 20.5v-6h5v6', 'k', 1]],
    cow: [['M6 7.5c-2.2 0-3.4-1.6-3.4-3 1.6 0 2.8.6 3.4 1.6M18 7.5c2.2 0 3.4-1.6 3.4-3-1.6 0-2.8.6-3.4 1.6', 's', 1.4], ['M6.5 7h11c.8 3 .4 6-1 8.2v2.5a3 3 0 0 1-3 3h-3a3 3 0 0 1-3-3v-2.5c-1.4-2.2-1.8-5.2-1-8.2z', 'f'], ['M10 18a.9.9 0 1 1 0-.01zM14 18a.9.9 0 1 1 0-.01z', 'd']],
    // the camp (camp.js) and the small parties (stages.js), 26 December 2026
    drill: [['M4 8.5c0-2 3.6-3.4 8-3.4s8 1.4 8 3.4v8.5c0 2-3.6 3.5-8 3.5s-8-1.5-8-3.5z', 'f'], ['M4 8.5c0 2 3.6 3.4 8 3.4s8-1.4 8-3.4', 'k', 1], ['M5.4 11l3 8.6 3.6-7.7 3.6 7.7 3-8.6', 'k', 0.9], ['M5.5 2.5l5 5M18.5 2.5l-5 5', 's', 1.5]],
    kitchen: [['M4 9h16c0 6-2.6 9.5-8 9.5S4 15 4 9z', 'f'], ['M3 9h18', 's', 1.8], ['M7 9C7 2.6 17 2.6 17 9', 's', 1.4], ['M8.5 22l1.5-2.4M12 22v-2.4M15.5 22L14 19.6', 's', 1.6]],
    search: [['M10 16.8a6.8 6.8 0 1 1 .01 0z', 'f'], ['M10 14.2a4.2 4.2 0 1 1 .01 0z', 'k', 1.2], ['M15.2 15.2l6 6', 's', 2.8]],
    rope: [['M11 19.5a8 8 0 1 1 .01 0z', 's', 2], ['M11 15.6a4.1 4.1 0 1 1 .01 0z', 's', 1.9], ['M17 17l4.5 4.5', 's', 2.1]],
    door: [['M5.5 21.5V3h13v18.5z', 'f'], ['M8.5 21.5V6h7v15.5', 'k', 1], ['M13.8 14a.9.9 0 1 1 .01 0z', 'd'], ['M3 21.5h18', 's', 1.4]],
    eye: [['M2 12q10-10 20 0q-10 10-20 0z', 'f'], ['M12 15.4a3.4 3.4 0 1 1 .01 0z', 'd']],
    build: [['M5 20.5L14 9.5', 's', 2.6], ['M9.6 4.4l9.4 7.4-2.6 3.3-9.4-7.4z', 'f']],
    goal: [['M6 21.5V3', 's', 1.9], ['M7 3.8h12.5l-3.2 4.2 3.2 4.2H7z', 'f']],
    item: [['M4 8.5l8-4 8 4v8l-8 4-8-4z', 'f'], ['M4 8.5l8 4 8-4M12 12.5v8', 'k', 0.9]]
  };
  const COL = {
    order: '#b3261e', mission: '#6f6046', won: '#2f6b3a', errand: '#c4620f', talk: '#4a6b8a', story: '#a77a1c', letter: '#3f5f80', assignat: '#62508a',
    trophy: '#7a2e2e', mill: '#2f6b5a', tower: '#2f6b5a', cantiniere: '#6b4a2b', camp: '#556b2f', cobbler: '#2e4a6b', baker: '#9a6420', tailor: '#7a2e46',
    armourer: '#3b3b44', tavern: '#2f5a2e', surgeon: '#a8322c', hunt: '#6b5232', pickup: '#8a6a3a', town: '#5b3a14', waypoint: '#1f5fa8', company: '#1f3a78',
    shop: '#6b4a2b', cow: '#8a6a3a', drill: '#1f3a78', kitchen: '#9a4a20', search: '#4a6b8a', rope: '#7a5a2a', door: '#5b3a14', eye: '#a8322c', build: '#6b5232', goal: '#2f6b3a', item: '#6b5a3a'
  };
  const NAME = {
    order: 'L\'ordre del dia', mission: 'Propera missió', won: 'Missió acabada', errand: 'Un encàrrec', talk: 'Algú amb qui parlar', story: 'Una història d\'en Biberon',
    letter: 'Una carta', assignat: 'Un assignat', trophy: 'Un trofeu', mill: 'Un mirador (molí)', tower: 'Un mirador (campanar)', cantiniere: 'La cantinera', camp: 'Un camp',
    cobbler: 'El sabater', baker: 'El forner', tailor: 'El sastre', armourer: 'L\'armer', tavern: 'La taverna', surgeon: 'El cirurgià', hunt: 'Caça', pickup: 'Una cosa per recollir',
    town: 'Una vila', waypoint: 'La fita', company: 'La companyia', shop: 'Una botiga', cow: 'Una bèstia', drill: 'La instrucció', kitchen: 'La cuina', search: 'Una pista', rope: 'Un punt per a la corda', door: 'Una porta', eye: 'Un sentinella', build: 'Una feina', goal: 'El punt d\'arribada', item: 'Un objecte'
  };
  const LIGHT = '#fbf4e2', DARK = 'rgba(25,18,8,.55)';
  function body(kind, o = {}) {
    const g = G[kind] || G.item, col = o.dim ? '#8a8378' : (o.col || COL[kind] || '#555');
    let s = '<circle cx="12" cy="12" r="11.2" fill="' + col + '" stroke="' + (o.ring || '#f3e7c8') + '" stroke-width="1.3"/>';
    s += '<g transform="translate(12 12) scale(.78) translate(-12 -12)"' + (o.dim ? ' opacity=".75"' : '') + '>';
    for (const [d, m, w] of g) {
      if (m === 'f') s += '<path d="' + d + '" fill="' + LIGHT + '" stroke="' + DARK + '" stroke-width=".7" stroke-linejoin="round"/>';
      else if (m === 's') s += '<path d="' + d + '" fill="none" stroke="' + LIGHT + '" stroke-width="' + (w || 1.8) + '" stroke-linecap="round" stroke-linejoin="round"/>';
      else if (m === 'd') s += '<path d="' + d + '" fill="' + col + '"/>';
      else if (m === 'r') s += '<path d="' + d + '" fill="#b3261e"/>';
      else if (m === 'k') s += '<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="' + (w || 1) + '" stroke-linecap="round" stroke-linejoin="round"/>';
    }
    s += '</g>';
    if (o.q) s += '<circle cx="19.5" cy="4.5" r="4.3" fill="#f3e7c8" stroke="' + col + '" stroke-width="1"/><text x="19.5" y="6.6" font-size="6.4" font-weight="700" text-anchor="middle" fill="' + col + '" font-family="Georgia,serif">?</text>';
    if (o.ok) s += '<circle cx="19.5" cy="4.5" r="4.3" fill="#2f6b3a" stroke="#f3e7c8" stroke-width="1"/><path d="M17.4 4.6l1.5 1.5 2.7-3" fill="none" stroke="#fbf4e2" stroke-width="1.3" stroke-linecap="round"/>';
    return s;
  }
  const svg = (kind, px = 24, o = {}) => '<svg class="ico ico-' + kind + '" viewBox="-1 -1 26 26" width="' + px + '" height="' + px + '" aria-hidden="true">' + body(kind, o) + '</svg>';
  const cache = {}, waits = [];
  function img(kind, o = {}) {
    const k = kind + (o.q ? 'q' : '') + (o.ok ? 'k' : '') + (o.dim ? 'd' : '') + (o.col || '');
    if (cache[k]) return cache[k];
    const im = new Image(); im.decoding = 'sync';
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 26 26" width="96" height="96">' + body(kind, o) + '</svg>');
    waits.push(new Promise(r => { im.onload = r; im.onerror = r; }));
    return (cache[k] = im);
  }
  for (const k in G) { img(k); img(k, { q: true }); img(k, { dim: true }); }
  const ready = Promise.all(waits);
  function draw(g, kind, x, y, px, o) { const im = img(kind, o); if (im.complete && im.naturalWidth) g.drawImage(im, x - px / 2, y - px / 2, px, px); }
  // the old symbols, as they stood in texts
  const EMO = { '★': 'order', '⚔': 'mission', '✓': null, '❗': 'errand', '◆': 'story', '✉': 'letter', '✦': 'assignat', '✪': 'trophy', '👁': 'mill', '⛺': 'cantiniere',
    '👞': 'cobbler', '🍞': 'baker', '🧵': 'tailor', '⚒': 'armourer', '🍺': 'tavern', '⚕': 'surgeon', '▲': 'company' };
  const RX = new RegExp('(' + Object.keys(EMO).filter(k => EMO[k]).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')\\uFE0F?', 'g');
  const emo = html => String(html).replace(RX, (m, c) => '<span class="icoi">' + svg(EMO[c], 18) + '</span>');
  const css = document.createElement('style');
  css.textContent = '.icoi{display:inline-block;vertical-align:-4px;line-height:0;margin:0 1px} .icoi svg{filter:drop-shadow(0 1px 1px rgba(0,0,0,.3))} svg.ico{overflow:visible}';
  document.head.appendChild(css);
  // Every old symbol still written as text anywhere in the page (Biberon's lines, the cards, the diary, the shops, the
  // compass) is replaced in place by its drawn icon, so that no emoji is ever shown, whichever module wrote the text.
  const SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, svg: 1, text: 1 };
  function sweep(root) {
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => { RX.lastIndex = 0; return n.parentNode && !SKIP[n.parentNode.nodeName] && RX.test(n.data) ? 1 : 3; } });
    const L = []; for (let n; (n = tw.nextNode());) L.push(n);
    for (const n of L) {
      // (owner, 16 December 2026) translated whole first: split round the icon, its two halves matched no key and stayed Catalan
      const tx = typeof i18nTr === 'function' ? i18nTr(n.data) : n.data;
      RX.lastIndex = 0; const sp = document.createElement('span'); sp.innerHTML = emo(tx.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])));
      const f = document.createDocumentFragment(); while (sp.firstChild) f.appendChild(sp.firstChild); n.parentNode.replaceChild(f, n);
    }
  }
  const mo = new MutationObserver(R => { for (const r of R) { if (r.type === 'characterData') { if (r.target.parentNode) sweep(r.target.parentNode); } else for (const n of r.addedNodes) if (n.nodeType === 1) sweep(n); else if (n.nodeType === 3 && n.parentNode) sweep(n.parentNode); } });
  const start = () => { sweep(document.body); mo.observe(document.body, { childList: true, subtree: true, characterData: true }); };
  if (document.body) start(); else addEventListener('DOMContentLoaded', start);
  // a kind from an old symbol or a kind name ('?' = a viewpoint not yet climbed)
  const kindOf = ch => ch === '?' ? 'mill' : EMO[ch] || (G[ch] ? ch : null);
  window.PICTO = { svg, img, draw, emo, ready, NAME, COL, KINDS: Object.keys(G), EMO, kindOf, sweep };
})();

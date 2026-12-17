// 9e Simulator · web3d prototype: the history maps of Biberon's chapters on the walks (owner, 2 December 2026: "that
// there be maps if needed, so that you understand it well").
//
// HISTMAP.svg(spec) draws a small map of the Low Countries frontier in 1792 as an SVG string, in the paper style of the
// campaign map: the coast, the rivers (Scheldt, Lys, Sambre, Meuse, Yser, Semois), the frontier of 1792 (approximate, with the
// French salients of Philippeville and Givet), the towns, and the chapter's own marks: arrows (marches, retreats),
// crosses (defeats), a "we are here" mark and labels. The projection is equirectangular, scaled by cos(latitude).
// spec: { ext: [lon0, lon1, lat0, lat1], towns: [name], here: name, arrows: [[from, to, colour, label, dashed]],
//   crosses: [name], notes: [[lon, lat, text, size]], front: true }. A town or an arrow end may be a name of the
//   gazetteer below or a [lon, lat] pair. The texts are Catalan; tr() translates them.
(() => {
  const T = {
    Lille: [3.06, 50.63], Tournai: [3.39, 50.61], Valenciennes: [3.52, 50.36], Mons: [3.95, 50.45], 'Quiévrain': [3.68, 50.40],
    Maubeuge: [3.97, 50.28], Philippeville: [4.54, 50.19], Givet: [4.82, 50.14], Namur: [4.87, 50.47], 'Brussel·les': [4.35, 50.85],
    Lieja: [5.57, 50.63], Charleroi: [4.44, 50.41], Dunkerque: [2.38, 51.03], Sedan: [4.94, 49.70], 'Mézières': [4.72, 49.77],
    Baisieux: [3.24, 50.60], Mariembourg: [4.52, 50.09], Florennes: [4.60, 50.25], Hemptinne: [4.57, 50.21], Dinant: [4.91, 50.26],
    Walcourt: [4.43, 50.25], Gant: [3.72, 51.05], Anvers: [4.40, 51.22], Cambrai: [3.24, 50.18], Maastricht: [5.69, 50.85],
    Valmy: [4.77, 49.08], Jemappes: [3.89, 50.45], Tirlemont: [4.94, 50.81], Longwy: [5.76, 49.52], Verdun: [5.38, 49.16], Reims: [4.03, 49.26],
    Breda: [4.78, 51.59], Aldenhoven: [6.28, 50.90], Neerwinden: [5.04, 50.76], Lovaina: [4.70, 50.88], Boutersem: [4.83, 50.84], Malines: [4.48, 51.03],
    Fresnes: [3.58, 50.43], Cassel: [2.49, 50.80], Poperinghe: [2.73, 50.86], 'Oost-Cappel': [2.59, 50.93], 'Rexpoëde': [2.54, 50.94], Hondschoote: [2.58, 50.98],
    Bergues: [2.43, 50.97], Furnes: [2.66, 51.07], Killem: [2.56, 50.96], Nieuport: [2.75, 51.13], Ypres: [2.89, 50.85], Menin: [3.12, 50.80], Wervicq: [3.04, 50.78],
    Comines: [3.00, 50.77], Messines: [2.90, 50.76], Courtrai: [3.27, 50.83], Linselles: [3.08, 50.74], Avesnes: [3.93, 50.12], 'Saint-Aubin': [3.92, 50.15],
    Dourlers: [3.93, 50.21], Wattignies: [4.03, 50.20], Berlaimont: [3.81, 50.20], Beaumont: [4.24, 50.24], Bouillon: [5.07, 49.79], Thuin: [4.29, 50.34],
    "Fontaine-l'Évêque": [4.32, 50.41], 'Châtelet': [4.52, 50.40]
  };
  const RIVERS = [
    [[4.94, 49.55], [4.94, 49.70], [4.72, 49.77], [4.70, 49.99], [4.82, 50.14], [4.91, 50.26], [4.87, 50.47], [5.24, 50.52], [5.57, 50.63], [5.69, 50.85], [5.85, 51.1], [5.9, 51.4]],   // Meuse
    [[3.75, 50.05], [3.97, 50.28], [4.29, 50.34], [4.44, 50.41], [4.87, 50.47]],                                                                                                    // Sambre
    [[3.24, 50.0], [3.24, 50.18], [3.52, 50.36], [3.59, 50.45], [3.39, 50.61], [3.60, 50.85], [3.72, 51.05], [4.0, 51.2], [4.40, 51.22], [4.3, 51.4]],                              // Scheldt
    [[2.2, 50.6], [2.40, 50.64], [2.88, 50.69], [3.27, 50.83], [3.72, 51.05]],                                                                                                       // Lys
    [[2.33, 50.80], [2.45, 50.86], [2.55, 50.90], [2.62, 50.92], [2.75, 50.97], [2.86, 51.03], [2.80, 51.10], [2.75, 51.13]],   // Yser
    [[5.6, 49.68], [5.3, 49.72], [5.1, 49.78], [4.95, 49.80], [4.85, 49.83], [4.73, 49.88]]                                     // Semois
  ];
  const COAST = [[2.0, 50.98], [2.38, 51.04], [2.92, 51.23], [3.2, 51.36], [3.5, 51.4], [3.6, 51.5]];
  const FRONT = [[2.55, 51.09], [2.62, 50.9], [2.75, 50.78], [2.9, 50.69], [3.1, 50.72], [3.25, 50.6], [3.3, 50.55], [3.45, 50.5], [3.6, 50.47], [3.68, 50.40],
    [3.9, 50.36], [4.0, 50.33], [4.2, 50.25], [4.35, 50.12], [4.42, 50.21], [4.6, 50.23], [4.62, 50.15], [4.55, 50.06], [4.7, 50.05], [4.78, 50.17],
    [4.88, 50.15], [4.85, 50.02], [4.95, 49.9], [5.1, 49.8], [5.2, 49.7], [5.5, 49.6], [5.9, 49.5]];
  const tr_ = s => (typeof tr === 'function' ? tr(s) : s);
  const SHOW = { Lovaina: 'Louvain', Gant: 'Gand', 'Brussel·les': 'Bruxelles', Lieja: 'Liège' };                  // display only: the gazetteer keys above are ids (the period French form is shown)
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const at = p => (typeof p === 'string' ? T[p] : p);

  function svg(sp) {
    const [lo0, lo1, la0, la1] = sp.ext || [2.3, 6.0, 49.6, 51.3], kx = Math.cos(((la0 + la1) / 2) * Math.PI / 180);
    const VW = 560, VH = Math.round(VW * (la1 - la0) / ((lo1 - lo0) * kx)), fs = VW / 560;
    const X = lo => (lo - lo0) / (lo1 - lo0) * VW, Y = la => (la1 - la) / (la1 - la0) * VH;
    const P = pts => pts.map(([a, b], i) => (i ? 'L' : 'M') + X(a).toFixed(1) + ' ' + Y(b).toFixed(1)).join('');
    const out = ['<svg class="hmap" viewBox="0 0 ' + VW + ' ' + VH + '" xmlns="http://www.w3.org/2000/svg">',
      '<defs><marker id="hmA" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker>',
      '<clipPath id="hmC"><rect width="' + VW + '" height="' + VH + '"/></clipPath></defs>',
      '<rect width="' + VW + '" height="' + VH + '" fill="#efe6cc"/><g clip-path="url(#hmC)">'];
    // the sea beyond the coast
    out.push('<path d="' + P(COAST) + 'L' + X(3.6) + ' -20L' + X(2.0) + ' -20Z" fill="#bcd0d2"/>', '<path d="' + P(COAST) + '" fill="none" stroke="#6b8a8f" stroke-width="1.6"/>');
    for (const r of RIVERS) out.push('<path d="' + P(r) + '" fill="none" stroke="#7fa3b0" stroke-width="' + (2.2 * fs).toFixed(1) + '" stroke-linejoin="round"/>');
    if (sp.front !== false) out.push('<path d="' + P(FRONT) + '" fill="none" stroke="#8a3d2a" stroke-width="2" stroke-dasharray="7 4 2 4" opacity=".8"/>');
    for (const [lo, la, t, s = 13, c = '#7b6a48'] of sp.notes || []) out.push('<text x="' + X(lo).toFixed(1) + '" y="' + Y(la).toFixed(1) + '" font-size="' + s + '" fill="' + c + '" text-anchor="middle" font-style="italic" letter-spacing="2">' + esc(tr_(t)) + '</text>');
    for (const [a, b, c = '#1f3a78', label, dashed] of sp.arrows || []) {
      const p = at(a), q = at(b); if (!p || !q) continue;
      const x0 = X(p[0]), y0 = Y(p[1]), x1 = X(q[0]), y1 = Y(q[1]), mx = (x0 + x1) / 2 - (y1 - y0) * 0.12, my = (y0 + y1) / 2 + (x1 - x0) * 0.12, L = Math.hypot(x1 - x0, y1 - y0), k = Math.min(1, 9 / L);
      out.push('<path d="M' + (x0 + (x1 - x0) * k).toFixed(1) + ' ' + (y0 + (y1 - y0) * k).toFixed(1) + 'Q' + mx.toFixed(1) + ' ' + my.toFixed(1) + ' ' + (x1 - (x1 - x0) * k).toFixed(1) + ' ' + (y1 - (y1 - y0) * k).toFixed(1) +
        '" fill="none" stroke="' + c + '" stroke-width="3.2" stroke-linecap="round"' + (dashed ? ' stroke-dasharray="6 5"' : '') + ' marker-end="url(#hmA)"/>');
      const lx = mx - (y1 - y0) / L * 13, ly = my + (x1 - x0) / L * 13;            // the label beyond the bulge of the curve
      if (label) out.push('<text x="' + lx.toFixed(1) + '" y="' + (ly + 4).toFixed(1) + '" font-size="13" font-weight="700" fill="' + c + '" text-anchor="middle" paint-order="stroke" stroke="#efe6cc" stroke-width="3">' + esc(tr_(label)) + '</text>');
    }
    for (const n of sp.crosses || []) { const p = at(n); if (!p) continue; const x = X(p[0]), y = Y(p[1]);
      out.push('<path d="M' + (x - 7) + ' ' + (y - 7) + 'L' + (x + 7) + ' ' + (y + 7) + 'M' + (x + 7) + ' ' + (y - 7) + 'L' + (x - 7) + ' ' + (y + 7) + '" stroke="#b3261e" stroke-width="3.4" stroke-linecap="round"/>'); }
    for (const n of sp.towns || []) {
      const p = T[n]; if (!p) continue; const x = X(p[0]), y = Y(p[1]), here = n === sp.here, right = p[0] < (lo0 + lo1) / 2 + (lo1 - lo0) * 0.3;
      out.push('<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (here ? 5.5 : 3.6) + '" fill="' + (here ? '#c9473a' : '#2e2a22') + '" stroke="#efe6cc" stroke-width="1.5"/>',
        '<text x="' + (x + (right ? 7 : -7)).toFixed(1) + '" y="' + (y + 4).toFixed(1) + '" font-size="' + (here ? 15 : 13) + '" font-weight="' + (here ? 700 : 500) + '" fill="' + (here ? '#8a2a20' : '#2e2a22') +
        '" text-anchor="' + (right ? 'start' : 'end') + '" paint-order="stroke" stroke="#efe6cc" stroke-width="3">' + esc(tr_(SHOW[n] || n)) + '</text>');
      if (here) out.push('<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="11" fill="none" stroke="#c9473a" stroke-width="2"/>');
    }
    out.push('</g><rect x=".5" y=".5" width="' + (VW - 1) + '" height="' + (VH - 1) + '" fill="none" stroke="#7b6a48"/>');
    if (sp.front !== false) out.push('<g font-size="11" fill="#5b4a2a"><path d="M10 ' + (VH - 14) + 'h22" stroke="#8a3d2a" stroke-width="2" stroke-dasharray="7 4 2 4"/><text x="38" y="' + (VH - 10) + '">' + esc(tr_('frontera de 1792 (aproximada)')) + '</text></g>');
    out.push('</svg>');
    return out.join('');
  }
  window.HISTMAP = { svg, towns: T };
})();

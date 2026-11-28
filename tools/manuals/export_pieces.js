// Exports the gaiter pattern pieces (example measurements, no seam allowance) for the guide's drawings.
global.window = {};
require('../../site/gaiters.js');
const G = window.GaiterPattern, N = 100;
const base = { hGar: 460, cGar: 360, hCalf: 340, cCalf: 390, hAnk: 120, cAnk: 240, hBot: 40, cBot: 330, nBtn: 10, btnD: 13.5, lap: 10, fh: 40, ul: 12, fu: 34, spDrop: 30, facD: 60, strapW: 20, sa: 0 };
const out = {};
for (const hun of [true, false]) {
  const m = Object.assign({}, base, { hun, rise: hun ? 30 : 0, drop: hun ? 20 : 0, nd: hun ? 22 : 0, nw: hun ? 50 : 0 });
  const R = G.build(m), P = R.pcs.map(p => p.P), A = P[0], B = P[1], L = A.length;
  out[hun ? 'hun' : 'plain'] = {
    hTop: m.hTop,
    pieces: R.pcs.map(p => ({ id: p.name.charAt(0), P: p.P, mk: p.mk })),
    edges: {
      A: { bottom: A.slice(0, 5), back: A.slice(4, 5 + N + 1), top: A.slice(5 + N, 5 + 2 * N + 2), closure: [A[L - 1], A[0]] },
      B: { bottom: B.slice(0, 2), back: B.slice(1, 2 + N + 1), top: B.slice(2 + N + 1, 2 + 2 * N + 3), closure: [B[B.length - 1], B[0]] }
    }
  };
}
require('fs').writeFileSync(__dirname + '/pieces.json', JSON.stringify(out));
console.log(Object.keys(out), out.hun.pieces.map(p => p.id).join(''));

// The depot of Longwy and its ten lessons, one world (lessons3d.js): an overhead capture of each lesson's place, and the
// floating check (tools/float-audit.js) round each of them, at the players' quality. Run after any change to what the
// depot or its lessons place:
//   HASH='#depot' node tools/probe/probe.mjs <port> <scratch>/depot tools/probe/s-depot.mjs
// It prints FAIL lines and exits non-zero when anything floats or pokes through.
export default async ({ ev, cap, sleep }) => {
  await sleep(2000);
  const q = await ev(`(() => { localStorage.setItem('9eGuest', '1'); const g = JSON.parse(localStorage.getItem('web3d.gfx') || '{}'); if (g.terrain === 'relief' && g.flora === 'rich' && g.grass) return 'ok';
    Object.assign(g, { terrain: 'relief', ground: 'rich', trees: 'rich', treeLod: 'far', flora: 'rich', grass: true, stones: true, autoq: false }); localStorage.setItem('web3d.gfx', JSON.stringify(g)); location.reload(); return 'reloaded'; })()`);
  console.log('quality', q);
  await sleep(16000);
  console.log('level', await ev(`String(window.level && level.walk)`));
  const load = await ev(`new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'tools/float-audit.js?v=' + Date.now(); s.onload = () => ok(1); s.onerror = ko; document.head.appendChild(s); })`);
  if (load !== 1) { console.log('FAIL could not load tools/float-audit.js', load); process.exitCode = 1; return; }
  const P = JSON.parse(await ev(`JSON.stringify(LESSONS3D.PLACES.map((p, i) => { const o = LESSONS3D.built(i); return [p.ox + o.w / 2, p.oy + o.h / 2, Math.max(o.w, o.h)]; }))`));
  let bad = 0;
  for (let i = 0; i < P.length; i++) {
    const [x, z, s] = P[i], hgt = Math.max(55, s * 0.95);
    await ev(`(window.dismiss && dismiss(), document.querySelectorAll('.show').forEach(e => { if (e.id !== 'g3') e.classList.remove('show'); }),
      (document.getElementById('acct') || document.body).classList.remove('open'), window.V3D_BENCH = { on: true, cam: { fov: 45, px: ${x}, pz: ${z + hgt * 0.75}, ph: ${hgt}, ax: ${x}, az: ${z}, ah: 0, fogN: 600, fogF: 1400 } }, 1)`);
    await sleep(5000);
    await cap('lesson' + (i + 1));
    const r = await ev(`JSON.stringify((() => { const f = FLOAT_AUDIT({ x: ${x}, z: ${z}, r: ${Math.round(s * 0.7 + 10)} }), o = OVERLAP_AUDIT({ x: ${x}, z: ${z}, r: ${Math.round(s * 0.7 + 10)} });
      const fl = f.meshes.filter(m => m.float > 0 && (!/wildlife/.test(m.name) || /wild-plant-(?!nest|stork)/.test(m.name))).map(m => [m.name, m.float, m.worst[0]]);
      const ov = Object.entries(o.by || {}).filter(([k]) => !/ 24v | 72v /.test(k)).map(([k, v]) => [k, v.n, v.at]);
      return { fl, ov }; })())`);
    let R; try { R = JSON.parse(r); } catch (e) { console.log('FAIL audit', i + 1, r); bad++; continue; }
    console.log('lesson', i + 1, 'floating', R.fl.length, 'inside', R.ov.length);
    for (const f of R.fl) { console.log('FAIL floating', JSON.stringify(f)); bad++; }
    for (const o of R.ov) { if (o[1] >= 5) { console.log('FAIL inside', JSON.stringify(o)); bad++; } else console.log('warn inside', JSON.stringify(o)); }
  }
  console.log(bad ? 'FAILED ' + bad : 'OK no floating, nothing through a roof or a tent');
  if (bad) process.exitCode = 1;
};

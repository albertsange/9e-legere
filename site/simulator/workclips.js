// 9e Simulator · web3d prototype: the men at work in the camp (owner, 27 December 2026: «has de fer animacions amb les
// noves skills»). The clips of the trades are made here, on the soldier's own skeleton, from a description of the
// position: the seat, the back, the head, the feet and the hands, the limbs brought to their places by two-bone
// kinematics. Nothing is downloaded. crowd.js bakes them beside the drill clips; web3d.js (skPut) plays them.
//
//   w_table   standing at the trestle table, cutting          w_sew     on the stool, the needle in the cloth on his knees
//   w_cobble  on the stool, the hammer on a sole              w_clean   on the stool, a rag along the musket on his knees
//   w_stir    standing at the pot with the ladle              w_peel    sat on the ground, the knife round a potato
//   w_tend    kneeling, winding a bandage                     w_patient on the stool, his arm held out
//   w_rest    sat on the ground by the fire                  w_chop    the axe at the foot of a tree
//   w_cargo   standing with a load on the arms                walk_cargo  the walk of base.glb with that load
//   in_sit, in_ground, in_kneel: from standing down to each of those; played backwards to rise.
//
// The positions were first written for the men of 2 December and are fitted here to the skeleton of models/lp (fit).
// Units are the model's own (1 = 0.85 m): the man stands at the origin facing +Z, his left is +X. A man who sits goes
// down BEHIND his feet, so the stool stands at SEAT_BACK metres behind the place where he walks to.
export const SEAT_BACK = 0.29;
const TAU = Math.PI * 2, S = Math.sin, C = Math.cos, FPS = 15;
const mix = (a, b, k) => typeof a === 'number' ? a + (b - a) * k : Array.isArray(a) ? a.map((v, i) => mix(v, b[i], k)) : Object.fromEntries(Object.keys(a).map(n => [n, mix(a[n], b[n], k)]));
const ease = k => k * k * (3 - 2 * k), bump = (p, a, b) => p < a || p > b ? 0 : S((p - a) / (b - a) * Math.PI);
// hip [x, y, z] · hp pitch of the hips · sp bend of the back · st its turn · nk, ny the head's nod and turn · feet: p the
// ankle, d the toes, k the knee's side · hands: p the wrist, e the elbow's side, d the fingers, t the thumb, c the fist
const STAND = { hip: [0, 0.9, -0.1], hp: 0, sp: 0, st: 0, nk: 0, ny: 0,
  LF: { p: [0.12, 0.13, 0], d: [0.15, -0.55, 0.9], k: [0.2, 0, 1] }, RF: { p: [-0.12, 0.13, 0], d: [-0.15, -0.55, 0.9], k: [-0.2, 0, 1] },
  LH: { p: [0.27, 0.77, 0.05], e: [0.3, 0, -1], d: [0, -1, 0.15], t: [-0.2, 0, 1], c: 0.2 }, RH: { p: [-0.27, 0.77, 0.05], e: [-0.3, 0, -1], d: [0, -1, 0.15], t: [0.2, 0, 1], c: 0.2 } };
const pose = (base, o) => { const r = { ...base, ...o }; for (const k of ['LF', 'RF', 'LH', 'RH']) r[k] = { ...base[k], ...(o[k] || {}) }; return r; };
const SIT = pose(STAND, { hip: [0, 0.585, -0.44], hp: 0.08, sp: 0.22, nk: 0.12,
  LF: { p: [0.17, 0.13, 0.0], k: [0.35, 1, 0.6] }, RF: { p: [-0.17, 0.13, 0.0], k: [-0.35, 1, 0.6] },
  LH: { p: [0.17, 0.68, -0.05], e: [1, -0.3, -0.3], d: [-0.35, -0.3, 0.9], t: [-1, 0.2, -0.2], c: 0.3 }, RH: { p: [-0.17, 0.68, -0.05], e: [-1, -0.3, -0.3], d: [0.35, -0.3, 0.9], t: [1, 0.2, -0.2], c: 0.3 } });
const GROUND = pose(STAND, { hip: [0, 0.2, -0.44], hp: -0.12, sp: 0.5, nk: 0.05,
  LF: { p: [0.17, 0.13, 0.02], k: [0.35, 1, 0.1] }, RF: { p: [-0.17, 0.13, 0.02], k: [-0.35, 1, 0.1] },
  LH: { p: [0.2, 0.47, -0.06], e: [1, -0.5, -0.2], d: [-0.45, -0.45, 0.7], t: [-0.8, 0.4, 0], c: 0.3 }, RH: { p: [-0.2, 0.47, -0.06], e: [-1, -0.5, -0.2], d: [0.45, -0.45, 0.7], t: [0.8, 0.4, 0], c: 0.3 } });
const KNEEL = pose(STAND, { hip: [0, 0.47, -0.12], hp: 0.1, sp: 0.2, nk: 0.15,
  LF: { p: [0.13, 0.13, 0.24], d: [0.1, -0.55, 0.9], k: [0.15, 0.6, 1] }, RF: { p: [-0.12, 0.13, -0.46], d: [0, -0.95, 0.3], k: [-0.1, -1, 0.7] },
  LH: { p: [0.16, 0.72, 0.28], e: [1, -0.6, -0.3], d: [-0.4, 0, 0.9], t: [-0.3, 1, 0], c: 0.4 }, RH: { p: [-0.16, 0.72, 0.28], e: [-1, -0.6, -0.3], d: [0.4, 0, 0.9], t: [0.3, 1, 0], c: 0.4 } });
const LOWS = { sit: SIT, ground: GROUND, kneel: KNEEL };
const LOAD = { sp: -0.06, LH: { p: [0.2, 0.9, 0.24], e: [0.6, -0.6, -1], d: [-0.25, 0.12, 0.95], t: [1, 0.25, 0.1], c: 0.35 }, RH: { p: [-0.2, 0.9, 0.24], e: [-0.6, -0.6, -1], d: [0.25, 0.12, 0.95], t: [-1, 0.25, 0.1], c: 0.35 } };
const unit = a => { const l = Math.hypot(...a); return a.map(v => v / l); };
// u = 1 the axe is up, 0 it is in the wood: the haft's foot G and way D, the hands on it (palms on the haft, l low, r high)
const AXE = u => { const D = unit(mix([0.06, -0.12, 1], [-0.55, 0.7, -0.42], u)), G = mix([0.03, 0.93, 0.3], [-0.06, 1.12, 0.33], u), s = unit(mix([-0.2, -0.9, -0.1], [0.3, -0.2, 0.75], u)), k = s[0] * D[0] + s[1] * D[1] + s[2] * D[2], f = unit(s.map((v, i) => v - k * D[i]));
  return { D, G, f, l: G.map((v, i) => v + 0.05 * D[i] - 0.075 * f[i]), r: G.map((v, i) => v + 0.27 * D[i] - 0.075 * f[i]) }; };
// each trade: [seconds, position it starts from, p => the position at 0 … 1 of its round]
export const WORKS = {
  table: [3.2, STAND, p => { const a = S(p * TAU), cut = Math.abs(S(p * TAU * 3)) * bump(p, 0.02, 0.62), go = ease(Math.min(1, p / 0.62)) - (p > 0.62 ? ease((p - 0.62) / 0.38) : 0);
    return pose(STAND, { hip: [0, 0.875, -0.1], hp: 0.24, sp: 0.42, nk: 0.2, st: 0.05 * a, ny: 0.12 - 0.22 * go,
      LH: { p: [0.16, 1.04, 0.52], e: [1, -0.2, -0.5], d: [-0.35, -0.12, 0.93], t: [-0.9, 0.1, -0.3], c: 0.05 },
      RH: { p: [-0.02 - 0.18 * go, 1.06, 0.44 + 0.07 * go], e: [-1, -0.1, -0.6], d: [0.12, -0.15, 0.98], t: [0.55, 0.8, 0.1], c: 0.5 + 0.35 * cut } }); }],
  sew: [2.6, SIT, p => { const out = ease(Math.min(1, p / 0.42)) * (1 - ease(Math.max(0, Math.min(1, (p - 0.55) / 0.33)))), dip = bump(p, 0.86, 1);
    return pose(SIT, { sp: 0.36, nk: 0.36 - 0.1 * out, ny: 0.04 - 0.16 * out, st: -0.07 * out,
      LH: { p: [0.11, 0.8, 0.0], e: [1, -0.7, -0.2], d: [-0.75, 0.05, 0.6], t: [-0.35, 0.9, -0.1], c: 0.55 },
      RH: { p: [-0.09 - 0.2 * out, 0.83 + 0.2 * out - 0.02 * dip, 0.0 + 0.05 * out], e: [-1, -0.5 + 0.3 * out, -0.3], d: [0.8 - 0.35 * out, -0.1 + 0.25 * out, 0.55], t: [0.3, 0.85, 0.1], c: 0.75 } }); }],
  cobble: [1.5, SIT, p => { const h = p < 0.5 ? ease(p / 0.5) : 1 - Math.pow((p - 0.5) / 0.32, 2), up = Math.max(0, p < 0.82 ? h : bump(p, 0.82, 1) * 0.12);
    return pose(SIT, { sp: 0.34, nk: 0.36, ny: 0.1, st: 0.04 * up,
      LH: { p: [0.13, 0.76, -0.02], e: [1, -0.6, -0.2], d: [-0.55, 0, 0.8], t: [-0.6, 0.75, -0.2], c: 0.6 },
      RH: { p: [-0.13 - 0.05 * up, 0.9 + 0.13 * up, -0.05 - 0.04 * up], e: [-1, -0.45, -0.3], d: [0.4, -0.7 + 1.1 * up, 0.5 + 0.2 * up], t: [0.65 - 0.4 * up, 0.12 + 0.85 * up, 0.72 - 0.9 * up], c: 1.1 } }); }],
  clean: [1.8, SIT, p => { const a = (1 - C(p * TAU)) / 2;
    return pose(SIT, { sp: 0.3, nk: 0.3, ny: -0.08 - 0.12 * a, st: -0.06 * a,
      LH: { p: [0.2, 0.79, -0.13], e: [1, -0.6, -0.3], d: [-0.35, -0.3, 0.85], t: [-0.5, 0.75, 0.3], c: 0.95 },
      RH: { p: [-0.05 - 0.18 * a, 0.85 + 0.055 * a, 0.02 + 0.21 * a], e: [-1, -0.4, -0.4], d: [0.45, -0.35, 0.82], t: [0.7, 0.5, -0.2], c: 0.7 } }); }],
  stir: [2.8, STAND, p => { const x = C(p * TAU), z = S(p * TAU);
    return pose(STAND, { hip: [0.02 * x, 0.875, -0.14 + 0.012 * z], hp: 0.1, sp: 0.2, nk: 0.28, st: -0.05 * x,
      LF: { p: [0.13, 0.13, 0.1] }, RF: { p: [-0.13, 0.13, -0.09], d: [-0.35, -0.55, 0.85] },
      LH: { p: [0.2, 0.86, 0.14], e: [1, -0.2, -0.8], d: [-0.5, -0.8, 0.4], t: [-0.3, 0.3, 1], c: 0.3 },
      RH: { p: [-0.1 + 0.06 * x, 1.06 + 0.012 * z, 0.3 + 0.05 * z], e: [-1, -0.25, -0.4], d: [0.55, -0.1, 0.8], t: [0.08 + 0.12 * x, 0.6, -0.72 + 0.08 * z], c: 1.1 } }); }],
  peel: [2.2, GROUND, p => { const a = (1 - C(p * TAU)) / 2;
    return pose(GROUND, { sp: 0.56, nk: 0.34,
      LH: { p: [0.12, 0.5, -0.07 + 0.01 * a], e: [1, -0.7, -0.1], d: [-0.6, 0.1 + 0.15 * a, 0.75], t: [-0.4, 0.85, 0.1], c: 0.8 },
      RH: { p: [-0.12, 0.51 + 0.02 * a, 0.0 - 0.07 * a], e: [-1, -0.7, -0.1], d: [0.85, 0.05, 0.45 - 0.3 * a], t: [0.1, 0.9, -0.2], c: 0.95 } }); }],
  tend: [2.0, KNEEL, p => { const x = C(p * TAU), z = S(p * TAU);
    return pose(KNEEL, { sp: 0.26, nk: 0.24, st: 0.05 * x,
      LH: { p: [0.14, 0.76, 0.36], e: [1, -0.6, -0.3], d: [-0.35, 0, 0.9], t: [-0.2, 1, 0], c: 0.6 },
      RH: { p: [-0.1 + 0.05 * x, 0.8 + 0.075 * z, 0.35 + 0.05 * x], e: [-1, -0.5, -0.3], d: [0.55, -0.25 * z, 0.8], t: [0.25, 0.95, 0.1], c: 0.8 } }); }],
  patient: [5, SIT, p => { const b = S(p * TAU);
    return pose(SIT, { sp: 0.12 + 0.02 * b, nk: 0.2, ny: 0.32 + 0.06 * S(p * TAU * 2),
      LH: { p: [0.17, 0.68, -0.05] },
      RH: { p: [-0.12, 0.82, 0.18], e: [-0.7, -1, 0], d: [0.05, -0.05, 1], t: [0.4, 0.9, 0], c: 0.15 } }); }],
  // the axe: G the lower hand, D the way of the haft; up over the right shoulder, down into the trunk, a pause, back up
  chop: [1.7, STAND, p => { const u = p < 0.45 ? ease(p / 0.45) : p < 0.58 ? 1 - Math.pow((p - 0.45) / 0.13, 2) : 0, A = AXE(u);
    return pose(STAND, { hip: [0, 0.86, -0.1 + 0.07 * (1 - u)], hp: 0.04 + 0.2 * (1 - u), sp: 0.02 + 0.32 * (1 - u), nk: 0.1, st: -0.4 * u + 0.12 * (1 - u), ny: 0.32 * u,
      LF: { p: [0.17, 0.13, 0.16] }, RF: { p: [-0.17, 0.13, -0.14], d: [-0.45, -0.55, 0.8], k: [-0.4, 0, 1] },
      LH: { p: A.l, e: [1, -0.6, -0.2], d: A.f, t: A.D, c: 1.15 }, RH: { p: A.r, e: [-1, -0.5, -0.3], d: A.f, t: A.D, c: 1.15 } }); }],
  cargo: [2, STAND, () => pose(STAND, LOAD)],
  rest: [8, GROUND, p => { const b = S(p * TAU * 2), l = ease(bump(p, 0.2, 0.7)) - ease(bump(p, 0.75, 1)) * 0.6;
    return pose(GROUND, { sp: 0.42 + 0.02 * b, nk: 0.08 - 0.05 * l, ny: 0.5 * l, st: 0.08 * l }); }]
};

export function workClips(T, root, mixer, bones, base) {
  const V = (...a) => new T.Vector3(...a), Q = () => new T.Quaternion(), B = Object.fromEntries(bones.map(b => [b.name.replace(/^mixamorig:?/, ''), b])), X = V(1, 0, 0), Y = V(0, 1, 0);
  const from = base.idle; if (!from || !B.LeftHand || !B.LeftFingers) return [];
  const act = mixer.clipAction(from); act.play(); mixer.setTime(0);
  const held = bones.map(b => [b.position.clone(), b.quaternion.clone(), b.scale.clone()]); act.stop(); mixer.uncacheClip(from);
  const reset = () => { bones.forEach((b, i) => { b.position.copy(held[i][0]); b.quaternion.copy(held[i][1]); b.scale.copy(held[i][2]); }); root.updateMatrixWorld(true); };
  const at = b => b.getWorldPosition(V()), wq = b => b.getWorldQuaternion(Q());
  const setQ = (b, q) => { b.quaternion.copy(wq(b.parent).invert().multiply(q)); b.updateWorldMatrix(false, true); };
  const turn = (b, axis, a) => { if (a) setQ(b, Q().setFromAxisAngle(axis, a).multiply(wq(b))); };
  const point = (b, to, dir) => setQ(b, Q().setFromUnitVectors(at(to).sub(at(b)).normalize(), dir).multiply(wq(b)));
  const limb = (u, k, e, target, pole) => {                                    // two bones to a target, the joint on the side of the pole
    const H = at(u), a = H.distanceTo(at(k)), b = at(k).distanceTo(at(e)), d = target.clone().sub(H), m = Math.max(Math.abs(a - b) * 1.02, Math.min((a + b) * 0.998, d.length())); d.normalize();
    const p = V(...pole); p.addScaledVector(d, -p.dot(d)).normalize(); const c = Math.max(-1, Math.min(1, (a * a + m * m - b * b) / (2 * a * m)));
    point(u, k, d.clone().multiplyScalar(c).addScaledVector(p, Math.sqrt(1 - c * c))); point(k, e, H.addScaledVector(d, m).sub(at(k)).normalize());
  };
  const frame = (y, z) => { const Yv = V(...y).normalize(), Zv = V(...z); Zv.addScaledVector(Yv, -Zv.dot(Yv)).normalize(); return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(Yv.clone().cross(Zv), Yv, Zv)); };
  const was = bones.map(b => [b.position.clone(), b.quaternion.clone(), b.scale.clone()]);
  root.updateMatrixWorld(true); const RH = {}; for (const s of ['Left', 'Right']) RH[s] = frame(at(B[s + 'Fingers']).sub(at(B[s + 'Hand'])).toArray(), at(B[s + 'Thumb']).sub(at(B[s + 'Hand'])).toArray()).invert();   // the hand at rest: the fingers along +Y, the thumb along +Z (its bones stand square to the man)
  reset(); const spine = Math.atan2(at(B.Head).z - at(B.LeftUpLeg).z, at(B.Head).y - at(B.Hips).y);
  // fit: the hips' own place over the hip joints, the longer legs, the lower ankle, the feet a little farther apart
  const fit = { hip: ([x, y, z]) => [x, y - 0.01 + 0.04 * Math.max(0, Math.min(1, (y - 0.6) / 0.3)), z + 0.1], foot: ([x, y, z]) => [x + 0.015 * Math.sign(x), y - 0.035, z - 0.02] };
  const arms = (s, H) => {
    const hand = B[s + 'Hand'], sg = s === 'Left' ? -1 : 1, q = frame(H.d, H.t);
    limb(B[s + 'Arm'], B[s + 'ForeArm'], hand, V(...H.p), H.e); setQ(hand, q.clone().multiply(RH[s])); const z = V(0, 0, 1).applyQuaternion(q);
    miss = Math.max(miss, at(hand).distanceTo(V(...H.p))); if (H.c) for (const f of ['Fingers', 'Fingers2']) turn(B[s + f], z, sg * H.c * 1.2);
  };
  let miss = 0; const hy = at(B.Hips).y;
  const put = (o) => {
    reset(); const w = V(...fit.hip(o.hip)); B.Hips.position.copy(B.Hips.parent.worldToLocal(w)); B.Hips.updateWorldMatrix(false, true); turn(B.Hips, X, o.hp - spine);
    for (const b of ['Spine', 'Spine1', 'Spine2']) { turn(B[b], X, o.sp / 3); turn(B[b], Y, o.st / 3); }
    turn(B.Neck, X, o.nk / 2); turn(B.Head, X, o.nk / 2); turn(B.Neck, Y, o.ny / 2); turn(B.Head, Y, o.ny / 2);
    for (const [s, F, H] of [['Left', o.LF, o.LH], ['Right', o.RF, o.RH]]) {
      limb(B[s + 'UpLeg'], B[s + 'Leg'], B[s + 'Foot'], V(...fit.foot(F.p)), F.k); point(B[s + 'Foot'], B[s + 'ToeBase'], V(...F.d).normalize()); arms(s, H);
    }
  };
  const clip = (name, dur, fn, set = put) => { miss = 0;
    const n = Math.max(2, Math.round(dur * FPS) + 1), times = [], P = bones.map(() => []), R = bones.map(() => []), last = [];
    for (let i = 0; i < n; i++) { const p = i / (n - 1); times.push(p * dur); set(fn(p), p);
      bones.forEach((b, j) => { const q = b.quaternion; if (last[j] && last[j].dot(q) < 0) q.set(-q.x, -q.y, -q.z, -q.w); last[j] = q.clone(); P[j].push(...b.position.toArray()); R[j].push(...q.toArray()); }); }
    REACH[name] = miss; return new T.AnimationClip(name, dur, bones.flatMap((b, j) => [new T.QuaternionKeyframeTrack(b.name + '.quaternion', times, R[j]), new T.VectorKeyframeTrack(b.name + '.position', times, P[j]), new T.VectorKeyframeTrack(b.name + '.scale', [0], held[j][2].toArray())]));
  };
  const out = []; for (const [k, [dur, , fn]] of Object.entries(WORKS)) out.push(clip('w_' + k, dur, fn));
  // down: the back leans forward to keep the balance, the seat goes back and down
  for (const [k, L] of Object.entries(LOWS)) out.push(clip('in_' + k, 0.9, p => { const e = ease(p), r = mix(STAND, L, e); r.sp += 0.35 * bump(p, 0, 1); r.LF.p[1] += 0; return r; }));
  // the walk with a load: the legs and the back of the walk, the arms round the load
  if (base.walk) { const w = mixer.clipAction(base.walk); w.play(); const n = Math.round(base.walk.duration * FPS), K = [];
    for (let i = 0; i <= n; i++) { mixer.setTime(Math.min(base.walk.duration - 1e-4, i / n * base.walk.duration)); K.push(bones.map(b => [b.position.clone(), b.quaternion.clone()])); }
    w.stop(); mixer.uncacheClip(base.walk);
    out.push(clip('walk_cargo', base.walk.duration, p => p, (_, p) => { const k = K[Math.min(n, Math.round(p * n))]; bones.forEach((b, i) => { b.position.copy(k[i][0]); b.quaternion.copy(k[i][1]); b.scale.copy(held[i][2]); }); root.updateMatrixWorld(true); const y = at(B.Hips).y - hy; for (const [s, H] of [['Left', LOAD.LH], ['Right', LOAD.RH]]) arms(s, { ...H, p: [H.p[0], H.p[1] + y, H.p[2]] }); })); }
  bones.forEach((b, i) => { b.position.copy(was[i][0]); b.quaternion.copy(was[i][1]); b.scale.copy(was[i][2]); }); root.updateMatrixWorld(true); return out;
}
export const REACH = {};                                                   // how far each clip leaves a hand from the place it is asked for (a check, in the model's units)

// What each man has in his hands: [bone, geometry in metres, true when it is authored in the bone's own frame]. The
// others are authored in the position itself, at the start of its clip (metres, the man at the origin facing +Z), and
// carried by the bone (crowd.js inPose). kit: piece, merge, box, cyl of web3d.js; musket: the Charleville (musket3d.js).
export function workProps(T, kit, musket) {
  const { piece, merge, box, cyl } = kit, U = 0.85, L = {}, WOOD = '#8a6238', IRON = '#8d929a', BLUE = '#27407c', RED = '#a8322c', LINEN = '#efe9da';
  const add = (act, bone, parts, own) => (L[act] = L[act] || []).push([bone, merge(parts), !!own]);
  const P = (g, c, x, y, z, rx, ry, rz) => piece(g, c, x * U, y * U, z * U, rx, ry, rz);      // places in the model's units, sizes in metres
  const rod = (r0, r1, c, a, b, n = 7) => { const A = new T.Vector3(...a).multiplyScalar(U), D = new T.Vector3(...b).multiplyScalar(U).sub(A), g = cyl(r1, r0, D.length(), n);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), D.clone().normalize())); A.addScaledVector(D, 0.5); return piece(g, c, A.x, A.y, A.z); };
  // the shears, open on the cloth
  add('table', 'RightHand', [rod(0.011, 0.004, IRON, [-0.02, 1.0, 0.58], [0.05, 0.96, 0.82]), rod(0.011, 0.004, IRON, [0.04, 1.0, 0.58], [0.0, 0.965, 0.82]), P(new T.TorusGeometry(0.026, 0.008, 5, 9), '#4a4d53', -0.03, 1.01, 0.54, 1.3), P(new T.TorusGeometry(0.026, 0.008, 5, 9), '#4a4d53', 0.045, 1.01, 0.54, 1.3)]);
  // the habit on his knees, a fold of it in the left hand; the needle and its thread
  // cloth: a sheet with folds, seen from both sides; at(u, v) gives the place (model's units), hue(u, v) the colour
  const cloth = (n, m, at, hue) => { const out = [], tri = {}; const put = (a, b, c, h) => { const T0 = tri[h] = tri[h] || []; for (const [x, y, z] of [a, b, c, a, c, b]) T0.push(x * U, y * U, z * U); };
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const u = i / n, v = j / m, a = at(u, v), b = at(u + 1 / n, v), c = at(u + 1 / n, v + 1 / m), d = at(u, v + 1 / m), h = hue(u + 0.5 / n, v + 0.5 / m); put(a, b, c, h); put(a, c, d, h); }
    for (const [h, A] of Object.entries(tri)) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(A, 3)); g.computeVertexNormals(); out.push(piece(g, h, 0, 0, 0)); } return out; };
  const blob = (c, x, y, z, r, sx, sy, sz, seed = 1) => { const g = new T.IcosahedronGeometry(r, 1), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const q = 1 + 0.22 * S(a.getX(i) * 160 * seed + a.getY(i) * 210 + a.getZ(i) * 130); a.setXYZ(i, a.getX(i) * q * sx, a.getY(i) * q * sy, a.getZ(i) * q * sz); } g.computeVertexNormals(); return P(g, c, x, y, z); };
  const lap = (u, v) => { const x = (u - 0.5) * (0.5 + 0.08 * v), th = Math.abs(Math.abs(x) - 0.12), e = 0.45 + 0.05 * S(u * 9), over = v < e ? v / e : 1, drop = v > e ? (v - e) / (1 - e) : 0;
    return [x + 0.012 * S(v * 11 + u * 5), 0.735 - 0.05 * Math.min(1, th * 9) - 0.02 * over - (0.27 + 0.03 * S(u * 13)) * drop, -0.2 + 0.3 * over + 0.035 * Math.sqrt(drop) + 0.02 * drop * S(u * 25)]; };
  add('sew', 'Hips', cloth(14, 12, lap, (u, v) => v > 0.92 ? RED : u > 0.62 && u < 0.78 && v > 0.3 ? LINEN : BLUE));
  add('sew', 'LeftHand', cloth(6, 5, (u, v) => { const w = 1 - Math.abs(u - 0.5) * 0.7; return [0.0 + (u - 0.4) * 0.2, 0.735 + 0.125 * v * w + 0.008 * S(u * 9), 0.06 + 0.02 * S(v * 3 + u * 6) - 0.035 * v]; }, (u, v) => v > 0.8 ? RED : BLUE));
  add('sew', 'RightHand', [rod(0.0032, 0.0016, '#e6e9ee', [0.03, 0.825, 0.07], [0.09, 0.82, 0.12], 5), rod(0.002, 0.002, LINEN, [0.03, 0.825, 0.07], [0.0, 0.72, 0.09], 4)]);
  // a shoe, its sole upward, and the hammer
  { const out = (k) => { const a = k * TAU, x = C(a), z = S(a); return [x * 0.158 * (x > 0 ? 1 : 0.95), z * (0.05 - 0.014 * Math.max(0, 1 - Math.abs(x + 0.15) * 2.6))]; };   // the sole's outline, waisted
    const ring = (y, w) => Array.from({ length: 14 }, (_, i) => { const [x, z] = out(i / 14); return [x * w, y, z * w]; });
    const loft = (R, hues, cap) => R.slice(1).flatMap((r, i) => { const A = []; for (let k = 0; k < 14; k++) { const a = R[i][k], b = R[i][(k + 1) % 14], c = r[(k + 1) % 14], d = r[k]; for (const q of [a, b, c, a, c, d]) A.push(...q.map(v => v * U)); if (cap && i === R.length - 2) for (const q of [d, c, [0, r[0][1], 0]]) A.push(...q.map(v => v * U)); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(A, 3)); g.computeVertexNormals(); return [piece(g, hues[i], 0, 0, 0)]; });
    const up = ring(-0.075, 0.55).map(([x, y, z]) => [x * 0.8 - 0.05, y, z]), sh = merge([...loft([up, ring(-0.03, 0.94), ring(-0.004, 1)], ['#2a211a', '#332820']), ...loft([ring(-0.004, 1.03), ring(0.02, 1.03), ring(0.021, 1)], ['#6d4526', '#a8713f'], true), P(cyl(0.036, 0.036, 0.024, 10), '#7d5230', -0.108, 0.034, 0)]);
    sh.rotateY(Math.PI - 0.35); sh.translate(0.055 * U, 0.835 * U, 0.075 * U); (L.cobble = L.cobble || []).push(['LeftHand', sh, false]); }
  add('cobble', 'RightHand', [rod(0.012, 0.012, WOOD, [-0.17, 0.81, -0.06], [0.05, 0.88, 0.12]), rod(0.02, 0.02, '#55585e', [0.055, 0.85, 0.12], [0.035, 0.925, 0.115]), rod(0.02, 0.007, '#55585e', [0.035, 0.925, 0.115], [0.022, 0.97, 0.11])]);
  // the musket across his knees, the rag
  if (musket) { const g = musket.clone(), y = new T.Vector3(-0.62, 0.2, 0.76).normalize(), z = new T.Vector3(0, 1, 0); z.addScaledVector(y, -z.dot(y)).normalize();   // +Y the muzzle, +Z the top of the barrel
    g.applyMatrix4(new T.Matrix4().makeBasis(y.clone().cross(z), y, z).setPosition(0.44 * U, 0.655 * U, -0.36 * U)); (L.clean = L.clean || []).push(['Hips', g, false]); }
  add('clean', 'RightHand', [blob(LINEN, 0.02, 0.815, 0.115, 0.05, 1.1, 0.7, 0.9), blob('#dcd4c0', 0.0, 0.76, 0.12, 0.034, 0.8, 1.2, 0.7, 2)]);
  // the axe of the men who fell the trees: the haft through both hands
  { const { D, G, f } = AXE(0), at = (k, o = 0) => G.map((v, i) => v + k * D[i] + o * f[i]);
    add('chop', 'RightHand', [rod(0.014, 0.013, WOOD, at(-0.08), at(0.82)), rod(0.034, 0.026, '#55585e', at(0.76, -0.055), at(0.76, 0.04), 6), rod(0.028, 0.05, '#c4c8ce', at(0.76, 0.04), at(0.76, 0.15), 4)]); }
  // the ladle in the pot
  add('stir', 'RightHand', [rod(0.012, 0.014, WOOD, [0.02, 1.14, 0.27], [-0.07, 0.8, 0.95]), P(new T.IcosahedronGeometry(0.045, 1), '#7a5432', -0.075, 0.785, 0.97)]);
  // the potato and the knife, the basket between his feet
  add('peel', 'LeftHand', [P(new T.IcosahedronGeometry(0.042, 1), '#c9a866', 0.03, 0.525, 0.01)]);
  add('peel', 'RightHand', [rod(0.012, 0.012, '#5a3d26', [-0.07, 0.535, 0.09], [-0.03, 0.56, 0.02]), rod(0.009, 0.003, '#c4c8ce', [-0.03, 0.56, 0.02], [0.02, 0.585, -0.06], 4)]);
  add('peel', 'Hips', [P(cyl(0.15, 0.11, 0.15, 11), '#a98350', 0, 0.09, 0.27), ...[[0.05, 0.02], [-0.05, 0.03], [0, -0.06], [0.01, 0.07], [0, 0.01]].map(([x, z], i) => P(new T.IcosahedronGeometry(0.045, 1), i % 2 ? '#c9a866' : '#b8935a', x, 0.185 + (i === 4 ? 0.04 : 0), 0.27 + z))]);
  // the roll of linen and its strip; the bandaged arm of the sick man
  add('tend', 'RightHand', [P(cyl(0.03, 0.03, 0.075, 9), LINEN, 0.0, 0.8, 0.45, 0, 0, 1.3)]);
  add('tend', 'LeftHand', [P(box(0.13, 0.004, 0.06), LINEN, 0.06, 0.79, 0.47, 0, 0.2, 0.05)]);
  add('patient', 'RightForeArm', [piece(cyl(0.062, 0.07, 0.11, 9), LINEN, 0, 0.1, 0), piece(cyl(0.067, 0.067, 0.02, 9), '#d8cfb8', 0, 0.12, 0)], true);
  // what a party brings back: a faggot of wood, or a sack (walk_cargo)
  const F = []; for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.028 * Math.sqrt(i) + 0.004; F.push(rod(0.026, 0.02, i % 2 ? '#7a5232' : '#8b6040', [-0.52 + (i % 3) * 0.05, 0.98 + S(a) * r * 1.4, 0.31 + C(a) * r * 1.4], [0.5 - (i % 4) * 0.04, 0.99 + S(a + 0.4) * r * 1.4, 0.31 + C(a + 0.4) * r * 1.4], 6)); }
  for (const x of [-0.26, 0.26]) F.push(P(cyl(0.1, 0.1, 0.018, 9), '#c9b487', x, 0.985, 0.31, 0, 0, Math.PI / 2)); add('wood', 'Spine1', F);
  const K = new T.IcosahedronGeometry(0.17, 2); K.scale(1.25, 0.95, 0.85); add('sack', 'Spine1', [P(K, '#b9a37a', 0, 1.0, 0.33), P(cyl(0.05, 0.075, 0.07, 8), '#a8926a', 0.0, 1.2, 0.33), P(cyl(0.052, 0.052, 0.018, 8), '#7a5432', 0.0, 1.17, 0.33)]);
  return L;
}

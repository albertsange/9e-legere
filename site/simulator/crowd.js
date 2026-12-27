// 9e Simulator · web3d: skinned crowds on the GPU.
// Each man (models/lp/: three LODs on one skeleton with the Musket and Ramrod bones, and one set of drill and camp-life
// clips in base.glb) is drawn for hundreds of men in a few draw calls. At load, every clip is
// sampled at BAKE_FPS and the skinning matrices of every bone are written into one float texture (one row of
// 4 x bones texels per frame). Each man is one instance with his place, his heading, his scale and the texture row of
// his current frame; the vertex shader reads the four bone matrices of each vertex from that row. The simulation
// only chooses clip and time per man (frameOf); nothing is computed per bone on the CPU.
const BAKE_FPS = 30;

// extra: the url of a file of clips only (an armature retargeted onto the same skeleton, such as models/austrian-life.glb,
// the gunners' idle and walk without a musket); its clips are baked with the model's own.
// The sleeves the automatic weights tied to the shoulder (23 December 2026): on some models a few vertices of the forearm
// follow the Shoulder bone, and the sleeve was drawn out behind the elbow in a spike. Past the first third of the upper
// arm the shoulder's share goes to the arm, and past the elbow to the forearm. Returns the vertices it changed.
function mendSleeves(T, skinned) {
  const { bones, boneInverses } = skinned[0].skeleton, at = {}, id = {};
  bones.forEach((b, i) => { const n = b.name.replace(/^mixamorig:?/, ''); id[n] = i; at[n] = new T.Vector3().setFromMatrixPosition(boneInverses[i].clone().invert()); });
  let n = 0; const p = new T.Vector3(), d = new T.Vector3();
  for (const s of ['Left', 'Right']) { const sh = id[s + 'Shoulder'], ar = id[s + 'Arm'], fo = id[s + 'ForeArm']; if (sh === undefined || ar === undefined || fo === undefined) continue;
    const A = at[s + 'Arm'], L = d.copy(at[s + 'ForeArm']).sub(A).lengthSq();
    for (const { geometry: { attributes: { position: P, skinIndex: J, skinWeight: W } } } of skinned) for (let i = 0; i < P.count; i++) {
      let k = -1, arm = 0; for (let c = 0; c < 4; c++) { const j = J.getComponent(i, c), w = W.getComponent(i, c); if (!w) continue; if (j === sh) k = c; else if (bones[j].name.includes(s) && /Arm|Hand/.test(bones[j].name)) arm += w; }
      if (k < 0 || arm < 0.05) continue;
      const t = p.fromBufferAttribute(P, i).sub(A).dot(d) / L; if (t < 0.4) continue;
      const to = t > 0.95 ? fo : ar, w = W.getComponent(i, k); let q = -1; for (let c = 0; c < 4; c++) if (c !== k && J.getComponent(i, c) === to && W.getComponent(i, c)) q = c;
      if (q < 0) J.setComponent(i, k, to); else { W.setComponent(i, q, W.getComponent(i, q) + w); W.setComponent(i, k, 0); } n++;
    } }
  return n;
}
// The walk's hips (24 December 2026): in the drill clips of the march the hips sank up to 14 cm at the end of every step,
// since they came down to what the rear leg could still reach, and sprang back up in one frame as the feet changed: every
// man jerked at each step, the chasseur the most. The hips now follow one smooth line, a shallow rise over the standing
// foot; both legs are bent again to the feet's own places, and a rear foot too far behind rises on its toes, as in a
// real step. Returns, for a walking clip, the function that corrects the skeleton at frame f; null when it needs nothing.
function smoothWalk(T, root, bones, sample, frames) {
  const B = {}; for (const b of bones) B[b.name.replace(/^mixamorig:?/, '')] = b;
  if (!B.Hips || !B.LeftFoot || !B.RightToeBase) return null;
  const V = () => new T.Vector3(), Q = () => new T.Quaternion(), n = frames - 1, y = [], at = b => b.getWorldPosition(V());
  for (let f = 0; f < n; f++) { sample(f); y.push(at(B.Hips).y); }
  const top = Math.max(...y), low = top * 0.94; if (y.every((v, i) => Math.abs(v - y[(i + 1) % n]) < 0.012 * top)) return null;
  const G = [-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6].map(k => [k, Math.exp(-k * k / 12.5)]), sum = G.reduce((a, g) => a + g[1], 0);
  const line = y.map((_, i) => G.reduce((a, [k, w]) => a + Math.max(low, y[(i + k + n) % n]) * w, 0) / sum);
  const setQ = (b, q) => { b.quaternion.copy(b.parent.getWorldQuaternion(Q()).invert().multiply(q)); b.updateWorldMatrix(false, true); };
  const point = (b, to, dir) => { const d = at(to).sub(at(b)).normalize(); setQ(b, Q().setFromUnitVectors(d, dir).multiply(b.getWorldQuaternion(Q()))); };
  const loose = bones.filter(b => b !== B.Hips && !bones.includes(b.parent));                        // bones outside the hips (a musket of its own)
  const up = (b, dy) => { const w = at(b); w.y += dy; b.position.copy(b.parent.worldToLocal(w)); b.updateWorldMatrix(false, true); };
  return f => {
    f %= n; const L = ['Left', 'Right'].map(s => { const u = B[s + 'UpLeg'], k = B[s + 'Leg'], t = B[s + 'Foot'], o = B[s + 'ToeBase'];
      return { u, k, t, o, knee: at(k), hip: at(u), ank: at(t), toe: at(o), qt: t.getWorldQuaternion(Q()), qo: o.getWorldQuaternion(Q()) }; });
    const dy = line[f] - at(B.Hips).y; up(B.Hips, dy); for (const b of loose) up(b, dy);
    for (const l of L) {
      const H = at(l.u), a = l.hip.distanceTo(l.knee), b = l.knee.distanceTo(l.ank), max = (a + b) * 0.9992, r = l.ank.clone().sub(l.toe), side = V().set(1, 0, 0), A = l.ank.clone(), q = Q(); let th = 0;
      while (A.distanceTo(H) > max && th < 1.3) { th += 0.02; q.setFromAxisAngle(side, th); A.copy(r).applyQuaternion(q).add(l.toe); }   // up on the toes, turning about them
      const d = A.clone().sub(H), m = Math.min(max, d.length()); d.normalize();
      const pole = l.knee.clone().sub(l.hip); pole.addScaledVector(d, -pole.dot(d)); pole.z += 0.004 * a; pole.addScaledVector(d, -pole.dot(d)).normalize();   // the knee keeps its side; a straight leg bends forward
      const c = Math.max(-1, Math.min(1, (a * a + m * m - b * b) / (2 * a * m))), K = d.clone().multiplyScalar(c).addScaledVector(pole, Math.sqrt(1 - c * c));
      point(l.u, l.k, K); point(l.k, l.t, H.clone().addScaledVector(d, m).sub(at(l.k)).normalize());
      setQ(l.t, q.multiply(l.qt)); setQ(l.o, l.qo);
    }
  };
}
// The stride of the men of models/lp: their steps were drawn 65 cm long for a man one unit to the metre, and the game draws
// them at SKIN_K. The feet go k times as far (sideways too, for the oblique), so that a planted foot stays where it is on the
// ground (in a skirt or a cassock, drawn with a short step, a little farther), and the body comes down the little that the leading leg needs. Returns the corrector of frame f, as smoothWalk.
function stride(T, bones, sample, frames, k) {
  const B = Object.fromEntries(bones.map(b => [b.name, b])), V = () => new T.Vector3(), Q = () => new T.Quaternion(), at = b => b.getWorldPosition(V());
  const setQ = (b, q) => { b.quaternion.copy(b.parent.getWorldQuaternion(Q()).invert().multiply(q)); b.updateWorldMatrix(false, true); };
  const point = (b, to, dir) => { const d = at(to).sub(at(b)).normalize(); setQ(b, Q().setFromUnitVectors(d, dir).multiply(b.getWorldQuaternion(Q()))); };
  const legs = () => [['Left', 1], ['Right', -1]].map(([s, sd]) => { const u = B[s + 'UpLeg'], n = B[s + 'Leg'], t = B[s + 'Foot'], o = B[s + 'ToeBase'], ank = at(t), toe = at(o), x = (ank.x - sd * 0.11) * (k - 1), z = ank.z * (k - 1);
    ank.x += x; ank.z += z; toe.x += x; toe.z += z; const hip = at(u), knee = at(n); return { u, n, t, o, hip, knee, ank, toe, a: hip.distanceTo(knee), b: knee.distanceTo(at(t)), qt: t.getWorldQuaternion(Q()), qo: o.getWorldQuaternion(Q()) }; });
  let drop = 0;
  for (let f = 0; f < frames; f++) { sample(f); for (const l of legs()) if (l.ank.z > 0) { const m = (l.a + l.b) * 0.997, h = Math.hypot(l.ank.x - l.hip.x, l.ank.z - l.hip.z); drop = Math.max(drop, l.hip.y - l.ank.y - Math.sqrt(m * m - h * h)); } }
  const own = [B.Root, ...['Left', 'Right'].flatMap(q => ['UpLeg', 'Leg', 'Foot', 'ToeBase'].map(n => B[q + n]))];
  return () => {
    const was = own.map(b => [b.position.clone(), b.quaternion.clone()]);
    const L = legs(), w = at(B.Root); w.y -= drop; B.Root.position.copy(B.Root.parent.worldToLocal(w)); B.Root.updateWorldMatrix(false, true);
    for (const l of L) {
      const H = at(l.u), max = (l.a + l.b) * 0.9992, r = l.ank.clone().sub(l.toe), side = V().set(1, 0, 0), A = l.ank.clone(), q = Q(); let th = 0;
      while (A.distanceTo(H) > max && th < 1.3) { th += 0.02; q.setFromAxisAngle(side, th); A.copy(r).applyQuaternion(q).add(l.toe); }   // a rear foot too far behind rises on its toes
      const d = A.sub(H), m = Math.min(max, d.length()); d.normalize();
      const pole = l.knee.clone().sub(l.hip); pole.addScaledVector(d, -pole.dot(d)); pole.z += 0.004 * l.a; pole.addScaledVector(d, -pole.dot(d)).normalize();
      const c = Math.max(-1, Math.min(1, (l.a * l.a + m * m - l.b * l.b) / (2 * l.a * m)));
      point(l.u, l.n, d.clone().multiplyScalar(c).addScaledVector(pole, Math.sqrt(1 - c * c))); point(l.n, l.t, H.clone().addScaledVector(d, m).sub(at(l.n)).normalize());
      setQ(l.t, q.multiply(l.qt)); setQ(l.o, l.qo);
    }
    return () => own.forEach((b, i) => { b.position.copy(was[i][0]); b.quaternion.copy(was[i][1]); });   // (the mixer writes a bone again only when its value changes)
  };
}
// Every clip sampled at BAKE_FPS into the float texture (see the head of this file). k = 0: the old drill
// clips, whose hips are smoothed in the walks (smoothWalk); k > 0: the men of models/lp, whose strides are lengthened (stride).
function bake(T, root, mixer, mesh, animations, k = 0) {
  const skel = mesh.skeleton, bones = skel.bones, NB = bones.length;
  const clips = {}; let rows = 0;
  for (const c of animations) { const n = Math.max(1, Math.round(c.duration * BAKE_FPS) + 1); clips[c.name] = { start: rows, frames: n, dur: c.duration, clip: c }; rows += n; }
  // texture: W = 4 * NB texels wide, rows wrapped into bands so the height stays under 4096
  const W0 = 4 * NB, BANDS = Math.ceil(rows / 4096), H = Math.ceil(rows / BANDS), W = W0 * BANDS;
  const data = new Float32Array(W * H * 4), m = new T.Matrix4();
  for (const [name, c] of Object.entries(clips)) {
    mixer.stopAllAction(); const act = mixer.clipAction(c.clip); act.play();
    const sample = f => { mixer.setTime(Math.min(c.dur - 1e-4, f / BAKE_FPS)); root.updateMatrixWorld(true); };   // (never the very end: the mixer goes back to the first frame there, and a held position, Joue, sprang back to Apprêtez)
    const walk = /^(march|oblique|apprete_walk|croise_walk|walk(_|$))/.test(name) ? k ? stride(T, bones, sample, c.frames, /^walk_[frv]$/.test(name) ? k * 1.2 : k) : smoothWalk(T, root, bones, sample, c.frames) : null;
    for (let f = 0; f < c.frames; f++) {
      sample(f); const undo = walk && walk(f);
      const r = c.start + f, band = Math.floor(r / H), y = r % H;
      for (let b = 0; b < NB; b++) {
        m.multiplyMatrices(bones[b].matrixWorld, skel.boneInverses[b]);
        // armature space: undo the skinned mesh's own world matrix (bind matrix)
        m.premultiply(mesh.bindMatrixInverse).multiply(mesh.bindMatrix);
        const e = m.elements, o = ((y * W) + band * W0 + b * 4) * 4;
        for (let i = 0; i < 16; i++) data[o + i] = e[i];               // four texels = the matrix's four columns
      }
      if (undo) undo();
    }
    act.stop(); mixer.uncacheClip(c.clip);
  }
  const tex = new T.DataTexture(data, W, H, T.RGBAFormat, T.FloatType);
  tex.needsUpdate = true;
  return { clips, tex, data, NB, H, W, W0, rows };
}
export async function loadCrowd(T, url, extra) {
  const { GLTFLoader } = await import('https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/loaders/GLTFLoader.js');
  const gltf = await new GLTFLoader().loadAsync(url);
  if (extra) { const x = await new GLTFLoader().loadAsync(extra); for (const c of x.animations) if (!gltf.animations.some(a => a.name === c.name)) gltf.animations.push(c); }
  const skinned = [];
  gltf.scene.traverse(o => { if (o.isSkinnedMesh) skinned.push(o); });
  skinned.sort((a, b) => b.geometry.index.count - a.geometry.index.count);   // LOD0 first
  const skel = skinned[0].skeleton, bones = skel.bones, NB = bones.length, mended = mendSleeves(T, skinned);
  const mixer = new T.AnimationMixer(gltf.scene);
  // Croisez on the march (owner, 4 December 2026: «han de poder caminar amb la baioneta fixada»): croise_m is the upper
  // body of Croisez, authored to be laid over the legs of the moving clips (author_drill.py); here the two are merged
  // into one clip, croise_walk: the hips and legs of march, everything above from croise_m.
  { const A = Object.fromEntries(gltf.animations.map(c => [c.name, c])), mc = A.march, cm = A.croise_m;
    if (mc && cm) { const low = t => /(Hips|Leg|Foot|Toe)[^.]*\./.test(t.name);
      gltf.animations.push(new T.AnimationClip('croise_walk', mc.duration, mc.tracks.filter(low).concat(cm.tracks.filter(t => !low(t))))); } }
  // Apprêtez on the move (16 December 2026): skirmishers advance and fall back at Apprêtez (the web's armOf in skirmish
  // order) and slid on their feet. apprete_walk: the hips and legs of march, everything above held at the last frame of
  // apprete (the clip itself is the movement from Portez to Apprêtez).
  { const A = Object.fromEntries(gltf.animations.map(c => [c.name, c])), mc = A.march, ap = A.apprete;
    if (mc && ap) { const low = t => /(Hips|Leg|Foot|Toe)[^.]*\./.test(t.name);
      const held = ap.tracks.filter(t => !low(t)).map(t => { const n = t.getValueSize(); return new t.constructor(t.name, [0], t.values.slice(t.values.length - n)); });
      gltf.animations.push(new T.AnimationClip('apprete_walk', mc.duration, mc.tracks.filter(low).concat(held))); } }
  // In the saddle (22 December 2026): the riders' one position, made from the sergeant's carriage (the officer: his garde), so
  // the sabre stays in the closed right hand; the thighs over the horse, the shins down its sides, the left hand at the reins.
  { const A = Object.fromEntries(gltf.animations.map(c => [c.name, c])), base = A.sergent || (skel.bones.some(b => b.name === 'Sabre') && A.garde);
    if (base) gltf.animations.push(rideClip(T, gltf.scene, mixer, bones, base)); }
  const { clips, tex, data, NB: _nb, H, W, W0, rows } = bake(T, gltf.scene, mixer, skinned[0], gltf.animations);
  const boneIndex = Object.fromEntries(bones.map((b, i) => [b.name, i]));
  const bind = skinned[0].bindMatrix.clone();
  const boneInverses = skel.boneInverses.map(m => m.clone());
  return { mended, clips, tex, data, NB, H, W, W0, rows, boneIndex, boneInverses, mus: boneIndex.Musket === undefined ? null : boneInverses[boneIndex.Musket].clone().invert(), lods: skinned.map(s => s.geometry), material: skinned[0].material, bind, BAKE_FPS };
}

// ---------- The low-poly men of December 2026 (models/lp, made in Blender; tools/blender/pack_lowpoly.py) ----------
// Every figure stands on one skeleton in one rest pose. base.glb holds the skeleton and all the clips, baked once for
// everybody; a figure's file holds its three details (body_0..2 and, apart, the musket gun_0..2), its texture and the few
// clips of its own (then it has a texture of rows of its own). loadBase gives the function that loads a figure: the same
// object as loadCrowd's (clips, tex, lods, material...), with guns (the musket's details) and mus (the frame of the game's
// arms in the rest pose: the origin 0.37 m up the musket from the butt, +Y to the muzzle, +Z the top of the barrel).
// work: the clips of the camp's trades (workclips.js), baked once with the others.
export async function loadBase(T, dir, ver, metre, work) {
  const { GLTFLoader } = await import('https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/loaders/GLTFLoader.js');
  const L = new GLTFLoader(), g = await L.loadAsync(dir + 'chasseur.glb' + ver), b = await L.loadAsync(dir + 'base.glb' + ver);
  let mesh = null; g.scene.traverse(o => { if (o.isSkinnedMesh && !mesh) mesh = o; });
  const bones = mesh.skeleton.bones, mixer = new T.AnimationMixer(g.scene);
  const more = (list) => {                                                 // the clips the game makes itself (see loadCrowd): Apprêtez on the move, in the saddle
    const A = Object.fromEntries(list.map(c => [c.name, c])), low = t => /(Root|Hips|Leg|Foot|Toe)[^.]*\./.test(t.name), out = [...list];
    const held = A.apprete.tracks.filter(t => !low(t)).map(t => { const n = t.getValueSize(); return new t.constructor(t.name, [0], t.values.slice(t.values.length - n)); });
    out.push(new T.AnimationClip('apprete_walk', A.march.duration, A.march.tracks.filter(low).concat(held)));
    out.push(rideClip(T, g.scene, mixer, bones, A.sergent)); return out;
  };
  const set = (list) => { const B = bake(T, g.scene, mixer, mesh, more(list), 1 / metre); for (const [n, o] of [['joue2', 'joue'], ['charge2', 'charge'], ['croise2', 'croise'], ['epaule', 'volonte'], ['march_epaule', 'march_volonte']]) B.clips[n] = B.clips[o]; return B; };   // (one motion for both ranks; L'arme sur l'épaule droite is this À volonté: the musket on the right shoulder, the hand at the butt)
  const all = set(work ? b.animations.concat(work(T, g.scene, mixer, bones, Object.fromEntries(b.animations.map(c => [c.name, c])))) : b.animations), boneIndex = Object.fromEntries(bones.map((q, i) => [q.name, i])), boneInverses = mesh.skeleton.boneInverses.map(m => m.clone());
  const at = new T.Vector3().setFromMatrixPosition(boneInverses[boneIndex.Musket].clone().invert()), mus = new T.Matrix4().makeTranslation(at.x, at.y + 0.37 / metre, at.z);
  const common = { boneIndex, boneInverses, mus, bind: mesh.bindMatrix.clone(), BAKE_FPS, lp: true };
  const read = (gl) => { const o = { lods: [], guns: [] }; gl.scene.traverse(q => { if (!q.isSkinnedMesh) return; const [k, l] = q.name.split('_'); o[k === 'gun' ? 'guns' : 'lods'][+l] = q.geometry; o.material = q.material; }); return o; };
  const load = async (name) => { const gl = name === 'chasseur' ? g : await L.loadAsync(dir + name + '.glb' + ver), own = gl.animations, has = new Set(own.map(c => c.name));
    return { ...common, ...(own.length ? set(b.animations.filter(c => !has.has(c.name)).concat(own)) : all), ...read(gl) }; };
  // the closed right hand in the sergeant's hold, in the frame of mus and in metres, and the height of that frame's origin
  const C = { ...common, ...all }, m = boneMatrix(T, C, 'RightHand', 'sergent', 0, true), B = boneMatrix(T, C, 'Musket', 'sergent', 0, true), p = new T.Vector3();
  for (const n of ['RightFingers', 'RightFingers2', 'RightThumb']) p.add(new T.Vector3().setFromMatrixPosition(boneMatrix(T, C, n, 'sergent', 0, true).multiply(boneInverses[boneIndex[n]].clone().invert())));
  const F = B.clone().multiply(mus), fist = p.divideScalar(3).applyMatrix4(F.clone().invert()).multiplyScalar(metre), high = new T.Vector3().setFromMatrixPosition(F).y * metre;
  return { load, fist, high };
}

// The man faces +Z, his left is +X; each limb's bone is turned the short way until it points along its direction.
const RIDE = [['LeftUpLeg', 'LeftLeg', [0.70, -0.30, 0.65]], ['LeftLeg', 'LeftFoot', [0.34, -0.93, -0.12]], ['LeftFoot', 'LeftToeBase', [0.22, -0.30, 0.93]],
  ['RightUpLeg', 'RightLeg', [-0.70, -0.30, 0.65]], ['RightLeg', 'RightFoot', [-0.34, -0.93, -0.12]], ['RightFoot', 'RightToeBase', [-0.22, -0.30, 0.93]],
  ['LeftArm', 'LeftForeArm', [0.30, -0.90, 0.32]], ['LeftForeArm', 'LeftHand', [-0.42, 0.02, 0.91]]];
function rideClip(T, root, mixer, bones, base) {
  const act = mixer.clipAction(base); act.play(); mixer.setTime(0);
  const B = Object.fromEntries(bones.map(b => [b.name.replace('mixamorig', ''), b])), a = new T.Vector3(), c = new T.Vector3(), q = new T.Quaternion(), w = new T.Quaternion(), pw = new T.Quaternion();
  const held = bones.map(b => [b.position.clone(), b.quaternion.clone(), b.scale.clone()]);
  act.stop(); mixer.uncacheClip(base); bones.forEach((b, i) => { b.position.copy(held[i][0]); b.quaternion.copy(held[i][1]); b.scale.copy(held[i][2]); });
  for (const [n, to, d] of RIDE) {
    root.updateMatrixWorld(true); B[n].getWorldPosition(a); B[to].getWorldPosition(c); c.sub(a).normalize();
    q.setFromUnitVectors(c, a.set(...d).normalize()); B[n].getWorldQuaternion(w); B[n].parent.getWorldQuaternion(pw);
    B[n].quaternion.copy(pw.invert().multiply(q.multiply(w)));
  }
  const tr = []; for (const b of bones) tr.push(new T.QuaternionKeyframeTrack(b.name + '.quaternion', [0], b.quaternion.toArray()), new T.VectorKeyframeTrack(b.name + '.position', [0], b.position.toArray()), new T.VectorKeyframeTrack(b.name + '.scale', [0], b.scale.toArray()));
  return new T.AnimationClip('ride', 0, tr);
}

// The skinning matrix of one bone in a clip at time t (armature space, as the shader reads it), for the game's own
// pieces that follow a man's hands without being skinned (the fanion on the sergeant's musket).
export function boneMatrix(T, C, bone, clip, t, loop, out = new T.Matrix4()) {
  const c = C.clips[clip] || C.clips.garde, b = C.boneIndex[bone];
  let f = Math.round(t * C.BAKE_FPS); f = loop ? ((f % c.frames) + c.frames) % c.frames : Math.max(0, Math.min(c.frames - 1, f));
  const r = c.start + f, band = Math.floor(r / C.H), y = r % C.H, W = C.W;
  const o = ((y * W) + band * C.W0 + b * 4) * 4;
  return out.fromArray(C.data, o);
}

// One instanced layer (a LOD of the chasseur, or a prop rigid on one bone): geometry with skinIndex/skinWeight;
// per instance: aPlace (x, y, z, heading), aRow (texture row, scale).
// atlas (the country people, 15 December 2026): material.map holds `atlas` versions of the texture side by side (the
// same figure in other clothes); each instance picks its column (put's variant), carried in aRow.y as variant * 4 + scale.
export function crowdLayer(T, C, geo, material, max, atlas = 0) {
  const { smoothstep, clamp, dot, mix, vec3, positionView, Fn, attribute, instancedBufferAttribute, textureLoad, ivec2, int, float, vec2, vec4, mat4, mat3, positionLocal, normalLocal, sin, cos, floor, mod, texture, uv } = T.TSL;
  const g = new T.InstancedBufferGeometry();
  for (const k of ['position', 'normal', 'uv', 'color', 'skinIndex', 'skinWeight']) if (geo.attributes[k]) g.setAttribute(k, geo.attributes[k]);
  g.setIndex(geo.index);
  const place = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); place.setUsage(T.DynamicDrawUsage);
  const row = new T.InstancedBufferAttribute(new Float32Array(max * 2), 2); row.setUsage(T.DynamicDrawUsage);
  g.instanceCount = 0;
  const mat = new T.MeshStandardNodeMaterial(), flat = !geo.attributes.normal;
  if (flat) mat.flatShading = true;                                       // the men of models/lp: one normal per facet, from the screen
  if (material.map && !atlas) mat.map = material.map;
  if (material.two) mat.side = T.DoubleSide;                              // aprons and skirts are seen from inside too
  if (geo.attributes.color) mat.vertexColors = true;
  mat.color.set(material.map ? 0xffffff : material.color); mat.roughness = 0.85; mat.metalness = 0;
  const aPlace = instancedBufferAttribute(place), aRow = instancedBufferAttribute(row);
  const bindM = C.bind;
  const boneMat = (idx, r) => {
    const band = floor(r.div(C.H)), y = int(mod(r, C.H)), x0 = int(band.mul(C.W0)).add(int(idx).mul(4));
    return mat4(textureLoad(C.tex, ivec2(x0, y)), textureLoad(C.tex, ivec2(x0.add(1), y)), textureLoad(C.tex, ivec2(x0.add(2), y)), textureLoad(C.tex, ivec2(x0.add(3), y)));
  };
  mat.positionNode = Fn(() => {
    const si = attribute('skinIndex', 'vec4'), sw = attribute('skinWeight', 'vec4'), r = aRow.x;
    const M = boneMat(si.x, r).mul(sw.x).add(boneMat(si.y, r).mul(sw.y)).add(boneMat(si.z, r).mul(sw.z)).add(boneMat(si.w, r).mul(sw.w));
    const p = M.mul(vec4(positionLocal, 1)).xyz, n = flat ? null : M.mul(vec4(normalLocal, 0)).xyz;
    // glTF armature: Y up, the man faces +Z; heading h turns him about Y; scale from aRow.y
    const h = aPlace.w, c = cos(h), s = sin(h), k = atlas ? aRow.y.sub(floor(aRow.y.div(4)).mul(4)) : aRow.y;
    const q = p.mul(k);
    const out = vec4(q.x.mul(c).add(q.z.mul(s)), q.y, q.z.mul(c).sub(q.x.mul(s)), 1).xyz.add(aPlace.xyz);
    if (!flat) normalLocal.assign(vec4(n.x.mul(c).add(n.z.mul(s)), n.y, n.z.mul(c).sub(n.x.mul(s)), 0).xyz.normalize());
    return out;
  })();
  // The uniform's colour (23 December 2026): exact close by; from the game's camera a true indigo is almost black and
  // reads brown under the warm light, so with the distance the blues are lifted and every colour gains some strength.
  if (material.map) {
    const t = texture(material.map, atlas ? vec2(uv().x.add(floor(aRow.y.div(4))).div(atlas), uv().y) : uv()).rgb, far = smoothstep(12, 34, positionView.z.negate());
    const blue = clamp(t.z.sub(t.x).div(t.z.add(0.004)).mul(3.4).sub(1.15), 0, 1), l = dot(t, vec3(0.3, 0.59, 0.11));
    const c = mix(vec3(l), t, 1.3).max(0).mul(mix(0.6, 1.08, smoothstep(0.012, 0.07, l))), b = t.mul(vec3(1.5, 2.1, 2.9)).add(vec3(0.0, 0.004, 0.016));
    mat.colorNode = mix(t, mix(c, b, blue.mul(float(1).sub(smoothstep(0.1, 0.35, l)))), far);
  }
  const mesh = new T.Mesh(g, mat);
  mesh.frustumCulled = false; mesh.castShadow = true; mesh.receiveShadow = true;
  let n = 0;
  return {
    mesh, max,
    begin() { n = 0; },
    // x, y, z in world metres; h: heading (radians about Y); clip name and time (s); k: scale (metres per model unit)
    put(x, y, z, h, clip, t, k, loop = true, variant = 0) {
      if (n >= max) return;
      const c = C.clips[clip] || C.clips.garde;
      let f = Math.round(t * C.BAKE_FPS); f = loop ? ((f % c.frames) + c.frames) % c.frames : Math.max(0, Math.min(c.frames - 1, f));
      place.array.set([x, y, z, h], n * 4); row.array[n * 2] = c.start + f; row.array[n * 2 + 1] = atlas ? k + 4 * variant : k; n++;
    },
    end() { g.instanceCount = n; place.needsUpdate = true; row.needsUpdate = true; place.clearUpdateRanges(); row.clearUpdateRanges(); place.addUpdateRange(0, n * 4); row.addUpdateRange(0, n * 2); }
  };
}

// A thing in a man's hands or on his knees, authored in the position itself (the first frame of a clip: metres, the man at
// the origin facing +Z) and carried by a bone from there (the camp's tools, workclips.js).
export function inPose(T, C, geo, bone, clip, unitsPerMetre) {
  const g = geo.clone().scale(unitsPerMetre, unitsPerMetre, unitsPerMetre), B = C.boneInverses[C.boneIndex[bone]];
  g.applyMatrix4(boneMatrix(T, C, bone, clip, 0, false).clone().invert()); g.applyMatrix4(B);       // armature space of the pose -> the bone's frame
  return onBone(T, C, g, bone, 1);
}

// A rigid prop (the musket) on one bone: geo is in metres in the prop's own frame (the bone's frame: for the Musket
// bone, origin at the trigger, +Y to the muzzle, +Z the top of the barrel); unitsPerMetre converts it to armature units.
export function onBone(T, C, geo, bone, unitsPerMetre) {
  const g = geo.clone().scale(unitsPerMetre, unitsPerMetre, unitsPerMetre);
  g.applyMatrix4(bone === 'Musket' && C.mus || C.boneInverses[C.boneIndex[bone]].clone().invert());   // bone frame -> armature (bind) space
  const n = g.attributes.position.count, bi = C.boneIndex[bone];
  g.setAttribute('skinIndex', new T.Uint16BufferAttribute(new Uint16Array(n * 4).fill(0).map((v, i) => i % 4 ? 0 : bi), 4));
  g.setAttribute('skinWeight', new T.Float32BufferAttribute(new Float32Array(n * 4).map((v, i) => i % 4 ? 0 : 1), 4));
  if (!g.index) g.setIndex([...Array(n).keys()]);
  return g;
}

// 9e Simulator · web3d: other uniforms on a modelled man (18 December 2026).
// The Hungarian fusilier and the Austrian gunner wear the Austrian fusilier's model (models/austrian.glb) with textures
// of their own: the Austrian's texture painted again by Tripo (tools/tripo/tripo_texture.py: texture_model on the
// Austrian's Tripo mesh, which keeps its UVs) from guide pictures recoloured by Flux Kontext from the model at rest
// (tools/skins-project.html). The textures are drawn side by side in one atlas, so one layer of instances draws all
// three uniforms (crowd.js crowdLayer's atlas, the instance's variant picking the column).
// (An earlier version repainted the texture texel by texel from rules on the body's points: it left jagged belts and
// stains, because the Tripo texture is cut into hundreds of pieces with no order. See git history before 18 December.)

// The atlas: column 0 the model's own texture, then one column per picture (each the size of the model's texture).
export function atlasOf(T, C, images) {
  const img = C.material.map.image, TW = img.width, TH = img.height, N = images.length + 1;
  const at = document.createElement('canvas'); at.width = TW * N; at.height = TH; const ax = at.getContext('2d');
  ax.drawImage(img, 0, 0);
  images.forEach((im, k) => ax.drawImage(im, (k + 1) * TW, 0, TW, TH));
  const tex = new T.CanvasTexture(at); tex.flipY = false; tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
  return { tex, N, canvas: at };
}

// The Austrian model's uniforms: the fusilier (column 0); the Hungarian (1: owner's guide of 18 December 2026, white
// coat, red facings, light blue trousers with the yellow knots above the black gaiters); the gunner (2: wolf brown coat,
// red facings and crest, the fusilier's belts, knapsack and gaiters; no musket, web3d.js skPut)
export const AUSTRIAN_VARIANTS = { au: 0, hu: 1, ga: 2 };
export async function austrianAtlas(T, C, base = './models/') {
  const load = async (f) => { const im = new Image(); im.src = base + f; await im.decode(); return im; };
  return atlasOf(T, C, await Promise.all([load('austrian-hungarian.jpg'), load('austrian-gunner.jpg')]));
}

// Repainted without Tripo (22 December 2026, tools/blender/repaint_men.py): the Dutch infantry on the volunteer of 1792
// (volunteer-dutch.jpg) and the Austrian light horse on the Austrian (austrian-horse.jpg).
export async function skinTexture(T, url) {
  const t = await new T.TextureLoader().loadAsync(url); t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
// The light horseman carries no knapsack (his cloak is rolled on the saddle): the knapsack and the greatcoat are part of
// the Austrian's one mesh, so their points are pressed flat onto the coat's back and follow the chest.
export function riderGeo(T, C, geo) {
  const g = geo.clone(), P = g.attributes.position.clone(), J = g.attributes.skinIndex.clone(), W = g.attributes.skinWeight.clone();
  const arm = new Set(Object.entries(C.boneIndex).filter(([n]) => /Arm|Hand/.test(n)).map(e => e[1])), s2 = C.boneIndex.mixamorigSpine2, s1 = C.boneIndex.mixamorigSpine1;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    if (y < 1.1 || y > 1.63 || z > (y < 1.16 ? -0.085 : -0.063) || arm.has(J.getX(i))) continue;
    const y1 = Math.min(y, 1.36);
    P.setXYZ(i, x * (y > 1.36 ? 0.5 : 0.7), y1, -0.045);
    J.setXYZW(i, y1 > 1.18 ? s2 : s1, 0, 0, 0); W.setXYZW(i, 1, 0, 0, 0);
  }
  g.setAttribute('position', P); g.setAttribute('skinIndex', J); g.setAttribute('skinWeight', W); g.computeVertexNormals();
  return g;
}

// The officers of the other regiments (23 December 2026, docs/MODELS_PENDING.md): Captain Le Jay's figure
// (models/officer.glb: no knapsack, gorget, sabre, boots) in a uniform repainted by tools/blender/repaint_men.py, with
// the volunteer's cocked hat in place of his shako. The shako is pressed into a skull cap under the hat; the hat is cut
// from the volunteer's mesh and follows the officer's head. One texture holds both: the body on the left, the hat on
// the right.
const HAT_FROM = 1.715, HAT_K = 0.9, HAT_DY = -0.2;
export function cadreGeo(T, O, V, lod) {
  const a = O.lods[Math.min(lod, O.lods.length - 1)], b = V.lods[Math.min(lod, V.lods.length - 1)];
  const P = [], N = [], U = [], J = [], W = [], I = [], head = O.boneIndex.mixamorigHead ?? O.boneIndex.Head;
  const pa = a.attributes, pb = b.attributes, skull = 1.6, vh = new Set([V.boneIndex.mixamorigHead ?? V.boneIndex.Head, V.boneIndex.mixamorigHeadTop_End].filter(q => q !== undefined));
  for (let i = 0; i < pa.position.count; i++) {
    let x = pa.position.getX(i), y = pa.position.getY(i), z = pa.position.getZ(i);
    if (y > skull) { const r = Math.hypot(x, z - 0.045), k = Math.min(1, 0.105 / (r || 1)); x *= k; z = 0.045 + (z - 0.045) * k; y = skull + Math.min(0.06, (y - skull) * 0.25); }
    P.push(x, y, z); N.push(pa.normal.getX(i), pa.normal.getY(i), pa.normal.getZ(i)); U.push(pa.uv.getX(i) * 0.5, pa.uv.getY(i));
    J.push(pa.skinIndex.getX(i), pa.skinIndex.getY(i), pa.skinIndex.getZ(i), pa.skinIndex.getW(i)); W.push(pa.skinWeight.getX(i), pa.skinWeight.getY(i), pa.skinWeight.getZ(i), pa.skinWeight.getW(i));
  }
  const peak = i => pa.position.getY(i) > 1.565 && pa.position.getZ(i) > 0.205;                       // (and its peak: the hat's brim covers the brow)
  const tassel = i => { const x = pa.position.getX(i), y = pa.position.getY(i); return x < -0.13 && y > 1.47 && y < 1.72; };   // the shako's cord by the cheek: left out
  for (let i = 0; i < a.index.count; i += 3) { const t = [0, 1, 2].map(q => a.index.getX(i + q)); if (!t.some(tassel) && !t.some(peak)) I.push(...t); }
  const at = new Map(), put = (i) => { if (at.has(i)) return at.get(i); const k = P.length / 3; at.set(i, k);
    P.push(pb.position.getX(i) * HAT_K, HAT_FROM + (pb.position.getY(i) - HAT_FROM) * HAT_K + HAT_DY, 0.012 + pb.position.getZ(i) * HAT_K); N.push(pb.normal.getX(i), pb.normal.getY(i), pb.normal.getZ(i));
    U.push(0.5 + pb.uv.getX(i) * 0.5, pb.uv.getY(i)); J.push(head, 0, 0, 0); W.push(1, 0, 0, 0); return k; };
  for (let i = 0; i < b.index.count; i += 3) { const t = [0, 1, 2].map(q => b.index.getX(i + q)); if (t.every(q => pb.position.getY(q) > HAT_FROM && vh.has(pb.skinIndex.getX(q))) && !t.every(q => pb.position.getY(q) < 1.82 && Math.hypot(pb.position.getX(q), pb.position.getZ(q) - 0.04) < 0.17)) I.push(...t.map(put)); }
  const g = new T.BufferGeometry(), F = (n, v, s) => g.setAttribute(n, new T.Float32BufferAttribute(v, s));
  F('position', P, 3); F('normal', N, 3); F('uv', U, 2); F('skinWeight', W, 4); g.setAttribute('skinIndex', new T.Uint16BufferAttribute(J, 4)); g.setIndex(I);
  return g;
}
// Each officer: [the body's picture, the hat's picture (null: the volunteer's own)]
export const CADRE = { br: ['officer-british', 'hat-british'], ln: ['officer-line', null], au: ['officer-austrian', 'hat-austrian'], hu: ['officer-hungarian', 'hat-austrian'],
  jg: ['officer-jager', 'hat-jager'], nl: ['officer-dutch', 'volunteer-dutch'] };
export async function cadreTexture(T, V, k, ver = '', base = './models/') {
  const load = async f => { const im = new Image(); im.src = base + f + '.jpg' + ver; await im.decode(); return im; }, [b, h] = CADRE[k];
  const [B, H] = await Promise.all([load(b), h ? load(h) : V.material.map.image]);
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const g = c.getContext('2d'); g.drawImage(B, 0, 0, 1024, 1024); g.drawImage(H, 1024, 0, 1024, 1024);
  const t = new T.CanvasTexture(c); t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}

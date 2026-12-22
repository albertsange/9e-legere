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

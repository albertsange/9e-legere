// 9e Simulator · web3d prototype: loader of the 3D view.
// Recent three.js ships ES modules only. This module imports the WebGPU build of three.js (pinned below), creates and
// initialises the renderer (WebGPU where the browser has it, otherwise three's own WebGL2 backend), exposes them as
// window.THREE (with THREE.TSL, the node shading language) and window.V3D_R3, and then loads the classic view
// scripts in their former order, so that the rest of the game is unchanged. The web game in index.html runs before
// this module; its 2D drawing is replaced only once web3d.js has loaded, as before.
// Hidden test switches: «?webgl» in the address forces the WebGL2 backend; «?no3d» (local copy only) shows the no-3D message.
//
// Loading on demand (3 December 2026, docs/WEB3D_PERFORMANCE.md): the minified build of three.js is used (the same
// code, a third of the download; pinned in the import map of index.html), every script is requested with «?v=» and the game's version (so that the service
// worker and the browser keep it until the next version), and the open walks' country data and the history maps
// (WALK_PACK) are not loaded at the start: they are fetched when a walk is started, and in the background once a
// campaign level has been opened, so that the walk that follows starts at once.
const VIEW = ['perf3d.js', 'musket3d.js', 'beasts3d.js', 'web3d.js', 'country.js', 'lowpoly-kit.js', 'trees3d.js', 'houses3d.js', 'flora.js', 'biome.js', 'terrain.js', 'forest3d.js', 'roads3d.js', 'props3d.js', 'buildings3d.js', 'water3d.js', 'fortify3d.js', 'ui.js', 'minimap.js', 'campaign/cap01.js', 'campaign/cap01-levels.js', 'campaign/cap01-walks.js',
  'cinema.js', 'context.js', 'pathfind.js', 'interlude.js', 'icons.js', 'world.js', 'depot.js', 'lessons3d.js', 'loading.js', 'company.js', 'items.js', 'bivouac.js', 'camp.js', 'shops.js', 'journal.js', 'firstcamp.js', 'people.js', 'stages.js', 'errands.js', 'quests.js', 'stories.js', 'podcast.js', 'notify.js', 'wildlife.js', 'ambience.js', 'files.js', 'perfmeter.js', 'config.js', 'tester.js', 'login.js', 'story.js', 'lejay.js', 'opening.js', 'bench.js', 'glass.js'];
const WALK_PACK = ['campaign/c0-depot.js', 'campaign/cap01-int1.js', 'campaign/cap01-open.js', 'campaign/c1-world.js', 'campaign/c1-life.js', 'histmap.js'];   // c1-world.js builds the open world from the walks
// the keys of what holds the play for a while (the camp's drill, camp.js; a small party on foot, stages.js): asked before
// every listener of the view scripts, which are added after this one
window.KEYGATE = [];
for (const ev of ['keydown', 'keyup']) addEventListener(ev, e => { for (const f of window.KEYGATE) if (f(e, ev === 'keydown')) { e.preventDefault(); e.stopImmediatePropagation(); return; } }, true);
const VER = typeof GAME_VERSION === 'string' ? '?v=' + GAME_VERSION : '';
// three.js is pinned in the import map of index.html (r180), so that boot3d.js and the add-ons share one copy.
// The add-ons (2026-12-03): ambient occlusion (GTAO), bloom and depth of field (TSL post-processing nodes) and the
// cascaded shadow maps. They are optional: if they cannot load, those effects are simply not offered.
const ADDONS = { ao: 'three/addons/tsl/display/GTAONode.js', bloom: 'three/addons/tsl/display/BloomNode.js',
  dof: 'three/addons/tsl/display/DepthOfFieldNode.js', csm: 'three/addons/csm/CSMShadowNode.js' };

// Before the public beta (owner, 2026-12-16): if three.js cannot be downloaded, or the browser has neither WebGPU nor
// WebGL2, fail.js shows the player why and what to try, and the view scripts are not loaded (they all need the 3D view).
let T3 = null;
try { T3 = await import('three/webgpu'); } catch (e) { if (window.GAME_FAIL) GAME_FAIL.show('load', e); }
if (T3) try {
  const T = T3;
  const forceWebGL = /[?&]webgl\b/.test(location.search);
  if (window.DEV_HOST && /[?&]no3d\b/.test(location.search)) throw new Error('no3d test switch');
  const R = new T.WebGPURenderer({ antialias: true, powerPreference: 'high-performance', forceWebGL });
  await R.init();
  window.THREE = T;
  window.V3D_R3 = R;
  window.V3D_ADDONS = {};
  await Promise.all(Object.entries(ADDONS).map(([k, u]) => import(u).then(m => { window.V3D_ADDONS[k] = m; },
    e => console.warn('web3d: add-on ' + k + ' could not load (' + (e && e.message) + ')'))));
  window.V3D_BACKEND = R.backend && R.backend.isWebGPUBackend ? 'webgpu' : 'webgl2';
  console.info('web3d: three.js r' + T.REVISION + ', ' + window.V3D_BACKEND + ' backend');
  if (window.V3D_BACKEND === 'webgl2') {
    // three r180 passes the matrices of an instanced mesh of up to 1000 instances as one uniform block, but WebGL2 on
    // some systems (macOS) allows only 16 KB (256 matrices) per block: there, meshes of 257 to 1000 instances take
    // the matrices as instanced attributes instead, as three does above 1000.
    const IN = Object.getPrototypeOf(T.InstancedMeshNode.prototype), setup = IN.setup;
    const { instancedBufferAttribute, instancedDynamicBufferAttribute, mat4 } = T.TSL;
    IN.setup = function (builder) {
      const M = this.instanceMatrix;
      if (this.instanceMatrixNode === null && M.count * 64 > 16384 && M.count <= 1000) {
        const buf = new T.InstancedInterleavedBuffer(M.array, 16, 1), fn = M.usage === T.DynamicDrawUsage ? instancedDynamicBufferAttribute : instancedBufferAttribute;
        this.buffer = buf;
        this.instanceMatrixNode = mat4(fn(buf, 'vec4', 16, 0), fn(buf, 'vec4', 16, 4), fn(buf, 'vec4', 16, 8), fn(buf, 'vec4', 16, 12));
      }
      return setup.call(this, builder);
    };
  }
} catch (e) {
  console.warn('web3d: three.js could not start (' + (e && e.message) + ').');
  if (window.GAME_FAIL) GAME_FAIL.show('no3d', e);
}
if (!window.V3D_R3) await new Promise(() => {});   // no 3D view: the message of fail.js stays and nothing else is loaded

const src = s => new Promise(res => {
  const el = document.createElement('script');
  el.src = s + VER; el.async = false; el.onload = res; el.onerror = () => { console.error('web3d: could not load ' + s); res(); };
  document.body.appendChild(el);
});
window.WALK_OPEN = window.WALK_OPEN || {};   // filled by WALK_PACK; interlude.js keeps a reference to this object
// asked for all at once and run in this order (async = false): one after another, each file waited for the one before
// it to arrive, some five seconds on the published site after every new version (owner, 24 December 2026)
const srcAll = L => Promise.all(L.map(src));
await srcAll(VIEW);

// The walk pack, loaded once. A walk (a campaign stop whose id is a route of WALK_ROUTES) waits for it before it is
// built; any other level starts at once, as before.
let walkPack = null;
const loadWalkPack = () => walkPack || (walkPack = srcAll(WALK_PACK));
const isWalk = id => typeof id === 'string' && (window.WALK_ROUTES || []).some(R => R.id === id);
const idle = f => window.requestIdleCallback ? requestIdleCallback(f, { timeout: 3000 }) : setTimeout(f, 1500);
if (typeof startLevel === 'function') {
  const _start = startLevel;
  startLevel = function (i) {
    // the open world's loading screen (loading.js); none from a lesson of the depot back to it (one world, lessons3d.js)
    const back = i === 'dep0' && typeof level !== 'undefined' && level && level.at && level.at.walk === 'dep0';
    if ((i === 'mon1' || i === 'dep0') && !back && window.V3D_LOADSCR) V3D_LOADSCR.show(i);
    if (isWalk(i) && !window.HISTMAP) { const a = arguments, me = this; loadWalkPack().then(() => _start.apply(me, a)); return; }
    if (typeof i === 'string') idle(loadWalkPack);
    return _start.apply(this, arguments);
  };
}
window.V3D_LOAD = { walkPack: loadWalkPack };
// The portraits of the dialogs are files since 3 December 2026: fetched in the background once the game is up, so
// that a dialog never opens with an empty portrait.
idle(() => { if (typeof AV === 'object') for (const k in AV) { const im = new Image(); im.src = AV[k]; } });
window.dispatchEvent(new Event('v3d-ready'));

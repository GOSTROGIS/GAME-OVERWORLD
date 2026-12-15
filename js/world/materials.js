// PBR materials for the walkable world, fed by the texture funnel
// (see surfaces.js for the catalogue and interface).
//
// Progressive enhancement is the contract: every material starts
// life untextured — flat fallback colour x light vertex tint, the
// look the world shipped with — and each map is attached only when
// it has actually loaded. A 404, a dead funnel, no network: the
// material simply never upgrades and the world still renders.
// Nothing here blocks boot except the index.json fetch, which is
// time-boxed and optional.
//
// UV convention (builders.js bakes it): uv is in fallback tiles —
// metres / SURFACES[name].tiling. When index.json reports a
// different tilingMetres, texture.repeat carries the correction
// (fallback / actual), so baked geometry never needs rebaking.
// Terrain is the exception: its uv is raw world metres and the
// splat shader divides by the live tiling uniforms.
//
// Shared materials only: one per surface (+variant), cached here.
// Chunk geometry buckets by surface and shares them; there are no
// per-building materials to leak or recompile.

import * as THREE from 'three';
import { TEX_BASE, SURFACES, parseTextureIndex } from './surfaces.js?v=15';

const tiling = {};                 // live tilingMetres per surface
for (const [name, s] of Object.entries(SURFACES)) tiling[name] = s.tiling;
let indexLoaded = false;
let anisotropy = 8;
let lightMaps = false; // phone tier: diffuse+normal only, no rough/ao payload
let initPromise = null;

const texCache = new Map();        // key -> {status, tex, waiters[]}
const matCache = new Map();        // key -> MeshStandardMaterial
const loader = typeof document !== 'undefined' ? new THREE.TextureLoader() : null;
if (loader) loader.setCrossOrigin('anonymous');

export const tilingOf = name => tiling[name] ?? SURFACES[name]?.tiling ?? 4;
export const fallbackTiling = name => SURFACES[name].tiling;

export function textureStatus() {
  const loaded = [], failed = [], pending = [];
  for (const [key, e] of texCache)
    (e.status === 'loaded' ? loaded : e.status === 'failed' ? failed : pending).push(key);
  return { indexLoaded, loaded, failed, pending, tiling: { ...tiling } };
}

export function setAnisotropy(n) {
  anisotropy = Math.max(1, Math.min(8, n || 1));
  for (const e of texCache.values()) if (e.tex) e.tex.anisotropy = anisotropy;
}

// Fetch index.json (time-boxed, never rejects) and fold tilingMetres
// into live state: texture repeats and terrain uniforms update in
// place, whenever the answer arrives.
export function initTextures({ anisotropy: aniso, light = false } = {}) {
  if (aniso) setAnisotropy(aniso);
  if (light) lightMaps = true;
  if (initPromise) return initPromise;
  initPromise = (async () => {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 3000);
      const res = await fetch(TEX_BASE + 'index.json?v=2', { signal: ctrl.signal });
      clearTimeout(timer);
      if (!res.ok) return textureStatus();
      const found = parseTextureIndex(await res.json());
      for (const [name, t] of Object.entries(found)) tiling[name] = t;
      indexLoaded = true;
      for (const e of texCache.values()) applyRepeat(e);
      syncTerrainUniforms();
    } catch { /* funnel unreachable: fallback tiling stands */ }
    return textureStatus();
  })();
  return initPromise;
}

// repeat carries fallback/actual so baked fallback-tile UVs land at
// the funnel's real tile size. Entries remember which surface's
// tiling they scale by (accents borrow maps but keep own scale).
function applyRepeat(entry) {
  if (!entry.tex || entry.repeatMode !== 'tile') return;
  const r = fallbackTiling(entry.scaleSurface) / tilingOf(entry.scaleSurface);
  entry.tex.repeat.set(r, r);
}

// Load one map; onReady(tex) fires only on success. Failures are
// remembered so a dead funnel is asked once per map, not per chunk.
function loadMap(surface, map, scaleSurface, onReady, repeatMode = 'tile') {
  const key = `${surface}_${map}@${scaleSurface}`;
  let entry = texCache.get(key);
  if (entry) {
    if (entry.status === 'loaded') onReady(entry.tex);
    else if (entry.status === 'pending') entry.waiters.push(onReady);
    return;
  }
  entry = { status: 'pending', tex: null, waiters: [onReady], scaleSurface, repeatMode };
  texCache.set(key, entry);
  if (!loader) { entry.status = 'failed'; entry.waiters = []; return; }
  const tex = loader.load(TEX_BASE + `tex/${surface}_${map}.webp?v=2`,
    () => {
      entry.status = 'loaded';
      tex.needsUpdate = true;
      for (const w of entry.waiters) w(tex);
      entry.waiters = [];
    },
    undefined,
    () => { entry.status = 'failed'; entry.waiters = []; });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = map === 'diff' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  tex.channel = 0; // aoMap would otherwise look for a second UV set
  entry.tex = tex;
  applyRepeat(entry);
}

// One shared MeshStandardMaterial per surface. Vertex colours are
// light tints (builders bake them); material.color is the flat
// fallback tone and goes white the moment the diffuse lands, so
// textured and untextured buildings sit at the same brightness.
// AO is loaded only for close-up surfaces (walls, roofs, timber):
// on roads/terrain it is payload spent where nobody can see it.
export function surfaceMaterial(name, { vertexColors = true, ao = true } = {}) {
  const key = `${name}|${vertexColors ? 'vc' : 'flat'}|${ao ? 'ao' : 'noao'}`;
  if (matCache.has(key)) return matCache.get(key);
  const surf = SURFACES[name];
  const mat = new THREE.MeshStandardMaterial({
    color: surf.fallback,
    roughness: surf.rough,
    metalness: surf.metal ?? 0,
    vertexColors,
    envMapIntensity: surf.env ?? 0.45,
    // grime patches sit a hair off the wall; polygon offset keeps
    // them from z-fighting without floating visibly.
    ...(name === 'grime_mold_decal'
      ? { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }
      : {}),
    ...(surf.emissive ? { emissive: surf.emissive, emissiveIntensity: 0.0 } : {}),
  });
  matCache.set(key, mat);
  const base = surf.base ?? name;
  const maps = surf.maps ?? ['diff', 'nor', 'rough', 'ao'];
  if (maps.includes('diff')) loadMap(surf.diffBase ? base : name, 'diff', name, tex => {
    mat.map = tex; mat.color.set(0xffffff); mat.needsUpdate = true;
  });
  if (maps.includes('nor')) loadMap(base, 'nor', name, tex => {
    mat.normalMap = tex;
    const ns = name === 'roof_shingle' || name === 'thatch'
      || name === 'broken_roof' ? 1.45 : 0.85;
    mat.normalScale.set(ns, ns); mat.needsUpdate = true;
  });
  if (!lightMaps && maps.includes('rough')) loadMap(base, 'rough', name, tex => {
    mat.roughnessMap = tex; mat.roughness = 1; mat.needsUpdate = true;
  });
  if (!lightMaps && ao && maps.includes('ao')) loadMap(base, 'ao', name, tex => {
    // 0.5, not 0.9: strong AO crushed shadow-side walls to black
    mat.aoMap = tex; mat.aoMapIntensity = 0.5; mat.needsUpdate = true;
  });
  if (maps.includes('emis')) loadMap(name, 'emis', name, tex => {
    mat.emissiveMap = tex;
    mat.emissive.set(surf.emissive ?? 0xffffff);
    mat.emissiveIntensity = 1.6; mat.needsUpdate = true;
  });
  return mat;
}

// Prop variant: GLB UVs from the assets funnel are already
// box-projected at the surface's real tiling, so maps load with
// repeat 1 (repeatMode 'free') instead of the fallback correction
// baked-geometry UVs need. No vertex colours on props.
export function propSurfaceMaterial(name) {
  const key = `prop|${name}`;
  if (matCache.has(key)) return matCache.get(key);
  const surf = SURFACES[name] ?? SURFACES.rust_metal;
  const mat = new THREE.MeshStandardMaterial({
    color: surf.fallback, roughness: surf.rough,
    metalness: surf.metal ?? 0, envMapIntensity: 0.4,
    ...(surf.emissive ? { emissive: surf.emissive, emissiveIntensity: 0 } : {}),
  });
  matCache.set(key, mat);
  const base = surf.base ?? name;
  const maps = surf.maps ?? ['diff', 'nor', 'rough', 'ao'];
  const scale = 'prop:' + name;
  if (maps.includes('diff')) loadMap(name, 'diff', scale, tex => {
    mat.map = tex; mat.color.set(0xffffff); mat.needsUpdate = true;
  }, 'free');
  if (maps.includes('nor')) loadMap(base, 'nor', scale, tex => {
    mat.normalMap = tex; mat.needsUpdate = true;
  }, 'free');
  if (!lightMaps && maps.includes('rough')) loadMap(base, 'rough', scale, tex => {
    mat.roughnessMap = tex; mat.roughness = 1; mat.needsUpdate = true;
  }, 'free');
  if (maps.includes('emis')) loadMap(name, 'emis', scale, tex => {
    mat.emissiveMap = tex; mat.emissiveIntensity = 1.6; mat.needsUpdate = true;
  }, 'free');
  return mat;
}

// Shared wind clock: canopy, tufts, ferns and bushes sway on
// one uniform, advanced by flickerGlow each frame. Displacement
// grows with local height so trunks stay planted and crowns move.
export const swayTime = { value: 0 };
export function addSway(mat, amp) {
  mat.onBeforeCompile = sh => {
    sh.uniforms.uSwayTime = swayTime;
    sh.vertexShader = 'uniform float uSwayTime;\n' + sh.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       #ifdef USE_INSTANCING
         transformed.x += sin(uSwayTime * 1.35 + instanceMatrix[3][0] * 0.30
           + instanceMatrix[3][2] * 0.23) * ${amp.toFixed(3)}
           * max(position.y, 0.0);
         transformed.z += cos(uSwayTime * 1.05 + instanceMatrix[3][0] * 0.19)
           * ${(amp * 0.6).toFixed(3)} * max(position.y, 0.0);
       #endif`);
  };
  mat.customProgramCacheKey = () => 'sway' + amp;
  return mat;
}

// Canopy: no foliage texture in the funnel, and a dirt/forest-floor
// map on a cone reads as dirt. Faceted standard material over the
// instanced territory colour, swaying in the noxious wind.
export function canopyMaterial() {
  if (!matCache.has('canopy')) matCache.set('canopy', addSway(
    new THREE.MeshStandardMaterial({
      color: 0xffffff, roughness: 1, flatShading: true, envMapIntensity: 0.35 }),
    0.045));
  return matCache.get('canopy');
}

export function lanternMaterial() {
  if (!matCache.has('lantern')) matCache.set('lantern',
    new THREE.MeshBasicMaterial({ color: 0xffc46b }));
  return matCache.get('lantern');
}

// Banner/ribbon cloth: vertex-coloured, double-sided, matte.
export function clothMaterial() {
  if (!matCache.has('cloth')) matCache.set('cloth',
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1,
      vertexColors: true, side: THREE.DoubleSide, envMapIntensity: 0.25 }));
  return matCache.get('cloth');
}

// Shared glow materials the ambient system flickers/pulses in
// place (one material each, so a whole street breathes together
// at zero per-object cost): lit windows, rushlights, ember vents,
// signal beacons, bell-wire insulators.
const GLOW = {
  window: 0xffb85c, rushlight: 0xffd98a, ember: 0xff6a2a,
  signal: 0xb48ce8, bell: 0xffe2a0, darkGlass: 0x14181c,
  blood: 0xff2a1a, sigil: 0x9a4dff,
};
export function glowMaterial(kind) {
  const key = 'glow|' + kind;
  // Unlit, double-sided, untonemapped: emissive marks (sigils,
  // red glow in roof gaps, lit openings) must read at full
  // saturation from any street angle. ACES + front-side culling
  // audited as absent — matte, washed, or culled entirely.
  if (!matCache.has(key)) matCache.set(key,
    new THREE.MeshBasicMaterial({ color: GLOW[kind] ?? 0xffffff,
      side: THREE.DoubleSide, toneMapped: false }));
  return matCache.get(key);
}

// Noxious air: one colour for sky and fog so distance melts
// into the same sickly green the sky shows. Exp2 density
// 0.0060: 60 m ~12%, 100 m ~30%, 150 m ~56%, 200 m ~76% —
// the distant street visibly drowns, the opening street
// (<45 m, <7%) stays legible. 0.0048 still audited as clear
// because no distant layer sat in frame; fog banks in
// builders.js buildOpeningFrame now guarantee one.
// Soft radial disc for billboard sprites (smoke/fog). Points
// smoke audited absent on the device GPU (specks only) and
// shader fog planes read as rectangles, so both are sprites
// now: metre-sized, frustumCulled off, depthWrite off.
let _softDisc = null;
export function softDiscTexture() {
  if (_softDisc) return _softDisc;
  const N = 128;
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = c.height = N;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(N/2, N/2, 0, N/2, N/2, N/2);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.45, 'rgba(255,255,255,0.72)');
    grad.addColorStop(0.78, 'rgba(255,255,255,0.28)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad; g.fillRect(0, 0, N, N);
    _softDisc = new THREE.CanvasTexture(c);
  } else {
    const data = new Uint8Array(N * N * 4);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const d = Math.hypot(x - N/2, y - N/2) / (N/2);
      const a = Math.max(0, 1 - d);
      const i = (y * N + x) * 4;
      data[i] = data[i+1] = data[i+2] = 255;
      data[i+3] = Math.round(255 * a * a * (3 - 2 * a));
    }
    _softDisc = new THREE.DataTexture(data, N, N);
    _softDisc.needsUpdate = true;
  }
  return _softDisc;
}

// Locked sickly pale dusk — NO day cycle, ever. Sky audited
// near-black by 25 s; grade is reasserted every frame in
// main.js so nothing can drift it to night. Pale enough that
// near-black smoke/horns silhouette hard against it.
export const NOXIOUS_AIR = { color: 0xb2cc98, density: 0.0060 };
export const fogFactorAt = d =>
  1 - Math.exp(-((NOXIOUS_AIR.density * d) ** 2));
export function flickerGlow(t) {
  swayTime.value = t;
  const set = (kind, f) => {
    const m = matCache.get('glow|' + kind);
    if (m) m.color.setHex(GLOW[kind]).multiplyScalar(f);
  };
  set('window', 0.92 + 0.08 * Math.sin(t * 7.3) * Math.sin(t * 3.1));
  set('rushlight', 0.88 + 0.16 * Math.sin(t * 11.0 + Math.sin(t * 5.7) * 2));
  set('ember', 0.75 + 0.45 * (0.5 + 0.5 * Math.sin(t * 2.4)));
  set('signal', 0.35 + 1.15 * Math.pow(0.5 + 0.5 * Math.sin(t * 1.6), 6));
  set('bell', 0.85 + 0.25 * Math.sin(t * 0.9));
  set('blood', 0.7 + 0.5 * (0.5 + 0.5 * Math.sin(t * 1.7 + 2.0)));
  set('sigil', 0.5 + 0.9 * Math.pow(0.5 + 0.5 * Math.sin(t * 0.8), 3));
  const lamp = matCache.get('lantern');
  if (lamp) lamp.color.setHex(0xffc46b)
    .multiplyScalar(0.9 + 0.14 * Math.sin(t * 9.1 + Math.sin(t * 4.3)));
}

// ---- Water: standard material, scrolling borrowed normal ----
// No water map in the funnel; cliff_rock's normal at a 26 m tile,
// scrolled slowly and kept faint, gives sun glint and movement.
// Its own texture instance (repeatMode 'free') so scrolling never
// disturbs the cliff material. UVs are baked metres/26.
let waterTex = null;
export function waterMaterial() {
  if (matCache.has('water')) return matCache.get('water');
  const mat = new THREE.MeshStandardMaterial({
    color: 0x14382e, transparent: true, opacity: 0.9,
    roughness: 0.08, metalness: 0.05, envMapIntensity: 1.1,
  });
  matCache.set('water', mat);
  loadMap('cliff_rock', 'nor', 'water', tex => {
    waterTex = tex;
    mat.normalMap = tex; mat.normalScale.set(0.22, 0.22); mat.needsUpdate = true;
  }, 'free');
  return mat;
}
export function updateWater(tSeconds) {
  if (waterTex) waterTex.offset.set(tSeconds * 0.006, tSeconds * 0.0045);
}

// ---- Terrain: splat-blended standard material ----
// One material for near + far terrain. Per-vertex aSplat weights
// (grass / forest_floor / rock / snow, from height+slope+patch in
// builders) blend four diffuse maps in the fragment shader; shore
// sand blends by height; grass + cliff normals perturb the result;
// aTint carries territory/shore colour; vertex colour is the full
// fallback albedo for any layer whose map has not loaded. Two
// octaves of procedural value noise break tile repetition at
// macro scale. Cost: 5 diffuse + 2 normal samples on terrain
// pixels — the ground is the frame, so that is where the budget
// goes; everything else is a plain standard material.
let terrainMat = null;
let terrainUniforms = null;
const blankTex = () => {
  const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  t.needsUpdate = true;
  return t;
};
const flatNormalTex = () => {
  const t = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1);
  t.needsUpdate = true;
  return t;
};

function syncTerrainUniforms() {
  if (!terrainUniforms) return;
  terrainUniforms.uTiling.value.set(
    tilingOf('grass'), tilingOf('forest_floor'), tilingOf('rock'), tilingOf('snow'));
  terrainUniforms.uSandTiling.value = tilingOf('sand');
  terrainUniforms.uCliffTiling.value = tilingOf('cliff_rock');
}

export function terrainMaterial(waterLevel) {
  if (terrainMat) return terrainMat;
  const uniforms = {
    uGrassDiff: { value: blankTex() }, uForestDiff: { value: blankTex() },
    uRockDiff: { value: blankTex() }, uSnowDiff: { value: blankTex() },
    uSandDiff: { value: blankTex() },
    uCliffDiff: { value: blankTex() }, uHasCliffDiff: { value: 0 },
    uGrassNor: { value: flatNormalTex() }, uCliffNor: { value: flatNormalTex() },
    uHasDiff: { value: new THREE.Vector4(0, 0, 0, 0) }, // grass forest rock snow
    uHasSand: { value: 0 },
    uHasNor: { value: new THREE.Vector2(0, 0) },          // grass cliff
    uTiling: { value: new THREE.Vector4() },
    uSandTiling: { value: tilingOf('sand') },
    uCliffTiling: { value: tilingOf('cliff_rock') },
    uWaterLevel: { value: waterLevel },
  };
  terrainUniforms = uniforms;
  syncTerrainUniforms();

  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 1, metalness: 0, vertexColors: true,
    envMapIntensity: 0.25,
  });
  mat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = `
      attribute vec4 aSplat;
      attribute vec3 aTint;
      varying vec4 vSplat;
      varying vec3 vTint;
      varying vec2 vGroundUv;
      varying float vGroundH;
    ` + shader.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
      vSplat = aSplat;
      vTint = aTint;
      vGroundUv = uv;
      vGroundH = position.y;
    `);
    shader.fragmentShader = `
      uniform sampler2D uGrassDiff, uForestDiff, uRockDiff, uSnowDiff, uSandDiff, uCliffDiff;
      uniform float uHasCliffDiff;
      uniform sampler2D uGrassNor, uCliffNor;
      uniform vec4 uHasDiff;
      uniform float uHasSand;
      uniform vec2 uHasNor;
      uniform vec4 uTiling;
      uniform float uSandTiling;
      uniform float uCliffTiling;
      uniform float uWaterLevel;
      varying vec4 vSplat;
      varying vec3 vTint;
      varying vec2 vGroundUv;
      varying float vGroundH;
      vec2 hmRot(vec2 p, float a) {
        float c = cos(a), s = sin(a);
        return mat2(c, s, -s, c) * p;
      }
      float hmHash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float hmNoise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hmHash(i), hmHash(i + vec2(1, 0)), u.x),
                   mix(hmHash(i + vec2(0, 1)), hmHash(i + vec2(1, 1)), u.x), u.y);
      }
      // Worley cell id hash: jittered feature point per cell,
      // nearest cell wins. The hash jumps at cell borders, so
      // patch edges stay crisp at any distance — smooth value
      // noise always feathers, which is what the hill audit
      // kept catching.
      float hmCellHash(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        float best = 8.0; vec2 bestCell = i;
        for (int y = -1; y <= 1; y++)
        for (int x = -1; x <= 1; x++) {
          vec2 c = i + vec2(float(x), float(y));
          vec2 pt = c + vec2(hmHash(c), hmHash(c + 19.19));
          float d = dot(pt - (i + f), pt - (i + f));
          if (d < best) { best = d; bestCell = c; }
        }
        return hmHash(bestCell + 7.31);
      }
    ` + shader.fragmentShader
      .replace('#include <map_fragment>', `
        vec4 hmW = vSplat;
        // Fragment patchiness: splat weights are per-vertex on a
        // 25 m grid and every map mips to its mean at hill
        // distance, so a 0.58 rock weight rendered as one smooth
        // grey-brown wash. Push the rock weight to extremes with
        // hill-scale noise so the slope breaks into rock patches
        // and grass/forest patches with real value separation.
        // Hard-edged patchwork, diagnosed on the Cairnmarket
        // heightfield (east hill, slope > 0.10 rad): the old
        // drive (vSplat.z + patch) was saturated — median rock
        // weight 0.70, and above 0.30 rad slope rock weight ~1.0
        // with 97-99% of samples over threshold, so the whole
        // upper hill was one rock wash and patch noise (median
        // gradient 0.007/m, ~7 m feathered boundaries) could
        // never break through. Worse, grass/forest weights are
        // exactly 0 where rock saturates, so breakthrough had
        // nothing to show. Fix: centre the drive on the
        // threshold so patch noise decides mid-slope, sharpen
        // patch contrast at smaller scales (median boundary
        // ~1.7 m), and redistribute the non-rock share to
        // grass/forest explicitly. Computed coverage after:
        // rock 51% / grass 45% over the hill; by slope band
        // rock 18% / 42% / 69% / 73% — grass breaks through
        // even on the steep face, rock still owns it.
        // Mask source changed (hill audit): smooth value noise
        // feathers at every scale, so patch boundaries come
        // from thresholding a high-frequency texture — cliff
        // diffuse luminance (mean 0.447, p10 0.33 / p90 0.57
        // measured on the funnel file) sampled on a ~19 m tile
        // with negative mip bias so distance does not average
        // it back to a wash — combined with worley cells
        // (~16 m, second octave ~7 m) whose hash jumps at cell
        // borders. Hard step, no smoothstep: edges are one
        // pixel at any range. Simulated on the Cairnmarket
        // heightfield (slope > 0.10 rad, mask resampled):
        // rock coverage ~50% of the hill.
        float hmCliffLum = dot(texture2D(uCliffDiff,
            hmRot(vGroundUv, 0.35) / 19.0, -1.5).rgb,
            vec3(0.2126, 0.7152, 0.0722));
        float hmLumN = clamp((hmCliffLum - 0.447) * 2.2 + 0.5, 0.0, 1.0);
        float hmMask = 0.46 * hmCellHash(vGroundUv / 16.0)
                     + 0.16 * hmCellHash(vGroundUv / 7.0 + 31.7)
                     + 0.38 * mix(0.5, hmLumN, uHasCliffDiff);
        float hmPatch = hmMask;
        float hmRockDrive = 0.475 + (vSplat.z - 0.60) * 0.50
                      + (hmMask - 0.5) * 1.25
                      * smoothstep(0.03, 0.20, vSplat.z);
        hmW.z = step(0.455, hmRockDrive)
              * (1.0 - vSplat.w * 0.85);
        float hmVeg = max(0.0, 1.0 - hmW.z - hmW.w);
        float hmForestShare = (vSplat.x + vSplat.y > 0.01)
            ? vSplat.y / (vSplat.x + vSplat.y) : 0.4;
        hmW.x = hmVeg * (1.0 - hmForestShare);
        hmW.y = hmVeg * hmForestShare;
        // Sharpen the blend: a linear mix of mip means reads
        // smooth olive-tan, not stone. A power curve lets the
        // dominant layer actually dominate.
        hmW = pow(hmW, vec4(3.0));
        hmW /= max(hmW.x + hmW.y + hmW.z + hmW.w, 1e-5);
        float hmSandW = (1.0 - smoothstep(uWaterLevel + 0.3, uWaterLevel + 3.2, vGroundH))
                      * (1.0 - hmW.z);
        hmW *= 1.0 - hmSandW;
        // Rock value breakup: strong macro noise plus elevation
        // strata banding, and the rock sample itself darkened and
        // desaturated toward grey so it separates from olive grass
        // instead of blending into it.
        // Quantized to steps: the smooth macro gradient was
        // itself the feathered wash inside the rock.
        float hmRockMacroRaw = hmNoise(vGroundUv / 23.0) * 0.55
                             + hmNoise(vGroundUv / 7.0) * 0.45;
        float hmRockMacro = 0.45 + 1.05 * mix(hmRockMacroRaw,
            floor(hmRockMacroRaw * 4.0) / 4.0 + 0.125, 0.75);
        // Strata: crisp step bands, phase-warped hard and masked
        // by patch noise so they break up instead of reading as
        // smooth contour lines wrapping the hill.
        float hmBand = step(0.0, sin(vGroundH * 0.85
            + hmNoise(vGroundUv / 17.0) * 7.0
            + hmNoise(vGroundUv / 5.0) * 2.0));
        float hmStrata = mix(1.0, 0.74 + 0.26 * hmBand,
            smoothstep(0.35, 0.65, hmNoise(vGroundUv / 29.0)));
        // Rock tiling halved so surface detail reads at hill
        // distance; second rotated octave breaks repetition.
        vec3 hmRockTex = texture2D(uRockDiff, hmRot(vGroundUv, -0.5) / (uTiling.z * 0.45)).rgb
                       * (0.72 + 0.55 * texture2D(uRockDiff, hmRot(vGroundUv, 0.9) / (uTiling.z * 0.16)).g);
        float hmRockLum = dot(hmRockTex, vec3(0.2126, 0.7152, 0.0722));
        vec3 hmRockCol = mix(hmRockTex, vec3(hmRockLum), 0.6)
                       * vec3(0.60, 0.59, 0.58) * hmRockMacro * hmStrata;
        vec3 hmFallback = vColor; // full flat-palette albedo
        // Dead ground, majority blighted near town. Evidence:
        // grass diffuse mean is saturated green (96,109,48);
        // the old 0.62 desat then multiplied by territory vTint
        // (hue-normalised, green-boosting) put the saturation
        // straight back, and the dead colour vec3(0.30,...) in
        // linear space was brighter than the grass itself.
        // Now: near-full desat, no territory tint on grass, dead
        // threshold low so blight is the majority, dead colour
        // dark in linear terms. Sickly green-violet cast overall.
        vec3 hmGrassTex = texture2D(uGrassDiff, vGroundUv / uTiling.x).rgb;
        float hmGrassLum = dot(hmGrassTex, vec3(0.2126, 0.7152, 0.0722));
        vec3 hmGrassCol = mix(hmGrassTex, vec3(hmGrassLum), 0.95)
                        * vec3(0.36, 0.42, 0.32);
        float hmDeadN = hmNoise(vGroundUv / 13.0) * 0.6
                      + hmNoise(vGroundUv / 4.5) * 0.4;
        float hmDead = step(0.28, hmDeadN);
        hmGrassCol = mix(hmGrassCol, vec3(0.050, 0.042, 0.028)
          * (0.7 + 0.7 * hmNoise(vGroundUv / 3.0)), hmDead * 0.94);
        // Poisoned sheen patches: violet-green iridescence where
        // the blight noise runs highest.
        float hmPoison = step(0.72, hmNoise(vGroundUv / 9.0 + 47.0));
        hmGrassCol = mix(hmGrassCol, vec3(0.035, 0.075, 0.045),
                         hmPoison * 0.55);
        vec3 hmForestTex = texture2D(uForestDiff, hmRot(vGroundUv, 0.7) / uTiling.y).rgb;
        float hmForestLum = dot(hmForestTex, vec3(0.2126, 0.7152, 0.0722));
        vec3 hmForestCol = mix(hmForestTex, vec3(hmForestLum), 0.90)
                         * vec3(0.34, 0.40, 0.31);
        hmForestCol = mix(hmForestCol, vec3(0.040, 0.036, 0.026),
                          hmDead * 0.9);
        vec3 hmAlbedo =
            hmW.x * mix(hmFallback * vec3(0.36, 0.40, 0.30), hmGrassCol, uHasDiff.x)
          + hmW.y * mix(hmFallback * vec3(0.34, 0.38, 0.30), hmForestCol, uHasDiff.y)
          + hmW.z * mix(hmFallback * vec3(0.55, 0.54, 0.53) * hmRockMacro * hmStrata,
                        hmRockCol * mix(vTint, vec3(1.03, 1.0, 0.97), 0.8), uHasDiff.z)
          + hmW.w * mix(hmFallback, texture2D(uSnowDiff,   vGroundUv / uTiling.w).rgb * mix(vTint, vec3(1.02), 0.85), uHasDiff.w)
          + hmSandW * mix(hmFallback, texture2D(uSandDiff,  vGroundUv / uSandTiling).rgb * vTint, uHasSand);
        float hmMacro = 0.90 + 0.20 * (hmNoise(vGroundUv / 23.0) * 0.65
                                     + hmNoise(vGroundUv / 5.7) * 0.35);
        diffuseColor.rgb = hmAlbedo * hmMacro;
      `)
      .replace('#include <color_fragment>', '')
      .replace('#include <roughnessmap_fragment>', `
        float roughnessFactor = clamp(
            vSplat.x * 0.98 + vSplat.y * 1.0 + vSplat.z * 0.9 + vSplat.w * 0.55,
            0.05, 1.0);
      `)
      .replace('#include <normal_fragment_maps>', `
        if (uHasNor.x + uHasNor.y > 0.5) {
          vec3 hmNmG = texture2D(uGrassNor, vGroundUv / uTiling.x).xyz * 2.0 - 1.0;
          vec3 hmNmC = texture2D(uCliffNor, hmRot(vGroundUv, -0.5) / (uCliffTiling * 0.45)).xyz * 2.0 - 1.0;
          hmNmC.xy = hmRot(hmNmC.xy, 0.5);
          float hmRockShare = clamp(hmW.z * 1.4, 0.0, 1.0);
          vec3 hmNm = normalize(mix(
            mix(vec3(0.0, 0.0, 1.0), hmNmG, uHasNor.x),
            mix(vec3(0.0, 0.0, 1.0), hmNmC, uHasNor.y),
            hmRockShare));
          vec3 hmGeo = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
          vec3 hmFrame = vec3(hmGeo.x, -hmGeo.z, hmGeo.y);
          float hmStr = (0.8 + 1.35 * hmRockShare) * (1.0 - vSplat.w * 0.7);
          vec3 hmBlend = normalize(vec3(
            hmFrame.x + hmNm.x * hmStr,
            hmFrame.y + hmNm.y * hmStr,
            hmFrame.z * max(hmNm.z, 0.15)));
          vec3 hmWorld = vec3(hmBlend.x, hmBlend.z, -hmBlend.y);
          normal = normalize((viewMatrix * vec4(hmWorld, 0.0)).xyz);
        }
      `);
  };
  mat.customProgramCacheKey = () => 'hm-terrain';
  terrainMat = mat;

  const diff = (name, uniform, flag, idx) =>
    loadMap(name, 'diff', 'terrain', tex => {
      uniforms[uniform].value = tex;
      if (idx === null) uniforms[flag].value = 1;
      else uniforms[flag].value.setComponent(idx, 1);
    }, 'free');
  diff('grass', 'uGrassDiff', 'uHasDiff', 0);
  diff('forest_floor', 'uForestDiff', 'uHasDiff', 1);
  diff('rock', 'uRockDiff', 'uHasDiff', 2);
  diff('snow', 'uSnowDiff', 'uHasDiff', 3);
  diff('sand', 'uSandDiff', 'uHasSand', null);
  loadMap('grass', 'nor', 'terrain', tex => {
    uniforms.uGrassNor.value = tex; uniforms.uHasNor.value.x = 1;
  }, 'free');
  loadMap('cliff_rock', 'nor', 'terrain', tex => {
    uniforms.uCliffNor.value = tex; uniforms.uHasNor.value.y = 1;
  }, 'free');
  // Cliff diffuse doubles as the rock-patch mask source.
  loadMap('cliff_rock', 'diff', 'terrain', tex => {
    uniforms.uCliffDiff.value = tex; uniforms.uHasCliffDiff.value = 1;
  }, 'free');
  return mat;
}

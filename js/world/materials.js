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
import { TEX_BASE, SURFACES, parseTextureIndex } from './surfaces.js?v=5';

const tiling = {};                 // live tilingMetres per surface
for (const [name, s] of Object.entries(SURFACES)) tiling[name] = s.tiling;
let indexLoaded = false;
let anisotropy = 8;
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
export function initTextures({ anisotropy: aniso } = {}) {
  if (aniso) setAnisotropy(aniso);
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
    envMapIntensity: 0.45,
  });
  matCache.set(key, mat);
  const base = surf.base ?? name;
  loadMap(name, 'diff', name, tex => {
    mat.map = tex; mat.color.set(0xffffff); mat.needsUpdate = true;
  });
  loadMap(base, 'nor', name, tex => {
    mat.normalMap = tex;
    const ns = name === 'roof_shingle' || name === 'thatch' ? 1.45 : 0.85;
    mat.normalScale.set(ns, ns); mat.needsUpdate = true;
  });
  loadMap(base, 'rough', name, tex => {
    mat.roughnessMap = tex; mat.roughness = 1; mat.needsUpdate = true;
  });
  if (ao) loadMap(base, 'ao', name, tex => {
    // 0.5, not 0.9: strong AO crushed shadow-side walls to black
    mat.aoMap = tex; mat.aoMapIntensity = 0.5; mat.needsUpdate = true;
  });
  return mat;
}

// Canopy: no foliage texture in the funnel, and a dirt/forest-floor
// map on a cone reads as dirt. Faceted standard material over the
// instanced territory colour is the honest cheap upgrade.
export function canopyMaterial() {
  if (!matCache.has('canopy')) matCache.set('canopy', new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 1, flatShading: true, envMapIntensity: 0.35 }));
  return matCache.get('canopy');
}

export function lanternMaterial() {
  if (!matCache.has('lantern')) matCache.set('lantern',
    new THREE.MeshBasicMaterial({ color: 0xffc46b }));
  return matCache.get('lantern');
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
    color: 0x1a4d63, transparent: true, opacity: 0.86,
    roughness: 0.14, metalness: 0, envMapIntensity: 0.7,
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
      uniform sampler2D uGrassDiff, uForestDiff, uRockDiff, uSnowDiff, uSandDiff;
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
    ` + shader.fragmentShader
      .replace('#include <map_fragment>', `
        vec4 hmW = vSplat;
        // Fragment patchiness: splat weights are per-vertex on a
        // 25 m grid and every map mips to its mean at hill
        // distance, so a 0.58 rock weight rendered as one smooth
        // grey-brown wash. Push the rock weight to extremes with
        // hill-scale noise so the slope breaks into rock patches
        // and grass/forest patches with real value separation.
        // Hard-edged patchwork: high-frequency octaves drive a
        // narrow-band threshold, so the slope is discrete dark
        // rock patches interspersed with grass — boundaries a
        // metre or two wide, not a blurred gradient wash.
        float hmPatch = hmNoise(vGroundUv / 40.0) * 0.50
                      + hmNoise(vGroundUv / 15.0) * 0.32
                      + hmNoise(vGroundUv / 6.0) * 0.18;
        float hmRockDrive = vSplat.z + (hmPatch - 0.5) * 1.7
                      * smoothstep(0.05, 0.30, vSplat.z);
        hmW.z = smoothstep(0.40, 0.48, hmRockDrive);
        hmW.x *= 1.0 - hmW.z;
        hmW.y *= 1.0 - hmW.z;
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
        float hmRockMacro = 0.45 + 1.05 * (hmNoise(vGroundUv / 23.0) * 0.55
                                         + hmNoise(vGroundUv / 7.0) * 0.45);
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
        vec3 hmAlbedo =
            hmW.x * mix(hmFallback, texture2D(uGrassDiff,  vGroundUv / uTiling.x).rgb * vTint, uHasDiff.x)
          + hmW.y * mix(hmFallback, texture2D(uForestDiff, hmRot(vGroundUv, 0.7) / uTiling.y).rgb * vTint, uHasDiff.y)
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
  return mat;
}

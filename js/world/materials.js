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
import { TEX_BASE, SURFACES, parseTextureIndex } from './surfaces.js?v=48';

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


// Anti-tiling for every building and prop surface: a second sample
// of the same map, rotated and rescaled, blended in over world-space
// noise, plus a slow brightness drift. A wall can no longer show the
// same brick tile repeating in a grid (the PS2 look).
export function antiTile(mat, key = '') {
  mat.onBeforeCompile = sh => {
    sh.vertexShader = 'varying vec3 vAtWorld;\n' + sh.vertexShader.replace(
      '#include <project_vertex>', `#include <project_vertex>
      vec4 atW = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        atW = instanceMatrix * atW;
      #endif
      vAtWorld = (modelMatrix * atW).xyz;`);
    sh.fragmentShader = `varying vec3 vAtWorld;
      float atH(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float atN(vec2 p) {
        vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(atH(i), atH(i + vec2(1, 0)), u.x), mix(atH(i + vec2(0, 1)), atH(i + vec2(1, 1)), u.x), u.y);
      }
    ` + sh.fragmentShader.replace('#include <map_fragment>', `
      #ifdef USE_MAP
        vec4 at1 = texture2D(map, vMapUv);
        vec2 atUv2 = mat2(0.80, -0.60, 0.60, 0.80) * vMapUv * 0.73 + vec2(0.37, 0.61);
        vec4 at2 = texture2D(map, atUv2);
        float atL1 = dot(at1.rgb, vec3(0.333)), atL2 = dot(at2.rgb, vec3(0.333));
        at2.rgb *= atL1 / max(atL2, 0.02) * 0.35 + 0.65;   // keep value, swap pattern
        // third sample, other rotation and scale: three patterns
        // interleaved by world noise read as one irregular surface
        vec2 atUv3 = mat2(-0.42, 0.91, -0.91, -0.42) * vMapUv * 1.31 + vec2(0.13, 0.29);
        vec4 at3 = texture2D(map, atUv3);
        at3.rgb *= atL1 / max(dot(at3.rgb, vec3(0.333)), 0.02) * 0.35 + 0.65;
        vec2 atP = vAtWorld.xz * 0.17 + vAtWorld.y * 0.13;
        float atW = smoothstep(0.30, 0.70, atN(atP));
        float atW3 = smoothstep(0.38, 0.72, atN(atP * 1.7 + 11.3));
        vec4 sampledDiffuseColor = mix(mix(at1, at2, atW), at3, atW3 * 0.8);
        sampledDiffuseColor.rgb *= 0.78 + 0.44 * atN(vAtWorld.xz * 0.031 + vAtWorld.y * 0.017 + 5.0);
        // Weathering: rain streaks, long in y and thin across, with a
        // damp green-black stain pooled in the darkest runs.
        float atAlong = dot(vAtWorld.xz, vec2(0.7071)) + vAtWorld.x * 0.3;
        float atSt = atN(vec2(atAlong * 2.4, vAtWorld.y * 0.085))
                   * 0.7 + atN(vec2(atAlong * 6.1, vAtWorld.y * 0.21)) * 0.3;
        // Rot pass (Dec 2026): the streaks run wider and darker, so
        // every wall reads as soaked and failing, not merely aged.
        float atStreak = smoothstep(0.44, 0.84, atSt);
        sampledDiffuseColor.rgb *= 1.0 - atStreak * 0.42;
        sampledDiffuseColor.rgb = mix(sampledDiffuseColor.rgb,
          sampledDiffuseColor.rgb * vec3(0.58, 0.66, 0.48), atStreak * 0.6);
        // Moss and lichen on whatever faces the sky (roof slopes,
        // ledges, cap stones), found from screen derivatives.
        vec3 atNrm = normalize(cross(dFdx(vAtWorld), dFdy(vAtWorld)));
        float atUp = smoothstep(0.45, 0.8, abs(atNrm.y));
        float atMossN = atN(vAtWorld.xz * 0.55) * 0.6 + atN(vAtWorld.xz * 2.3 + 3.1) * 0.4;
        float atMoss = atUp * smoothstep(0.52, 0.78, atMossN);
        sampledDiffuseColor.rgb = mix(sampledDiffuseColor.rgb,
          sampledDiffuseColor.rgb * vec3(0.52, 0.66, 0.34), atMoss * 0.7);
        float atLichen = atUp * smoothstep(0.80, 0.90, atN(vAtWorld.xz * 6.0 + 9.0));
        sampledDiffuseColor.rgb = mix(sampledDiffuseColor.rgb,
          vec3(0.62, 0.60, 0.44) * dot(sampledDiffuseColor.rgb, vec3(0.6)) * 1.8, atLichen * 0.5);
        // Rot blooms on upright faces: broad black-green blotches where
        // the damp has got into render, brick and timber, and a dulling
        // of colour everywhere the rot has reached.
        float atSide = 1.0 - atUp;
        float atBloomN = atN(vAtWorld.xz * 0.21 + vAtWorld.y * 0.19 + 21.0) * 0.65
                       + atN(vAtWorld.xz * 0.9 + vAtWorld.y * 0.7 + 4.0) * 0.35;
        float atBloom = atSide * smoothstep(0.5, 0.74, atBloomN);
        sampledDiffuseColor.rgb = mix(sampledDiffuseColor.rgb,
          sampledDiffuseColor.rgb * vec3(0.34, 0.38, 0.28), atBloom * 0.75);
        float atGrey = dot(sampledDiffuseColor.rgb, vec3(0.299, 0.587, 0.114));
        sampledDiffuseColor.rgb = mix(sampledDiffuseColor.rgb, vec3(atGrey), atSide * 0.22);
        // Floor: streak, bloom and damp stack multiplicatively, and on
        // dark timber they drove whole walls to black. Lift anything
        // below the floor back up in a dull rot green, so a rotten wall
        // reads as sodden wood and never as a hole in the picture.
        float atLum = dot(sampledDiffuseColor.rgb, vec3(0.299, 0.587, 0.114));
        sampledDiffuseColor.rgb += max(0.0, 0.11 - atLum) * vec3(0.92, 1.0, 0.82);
        diffuseColor *= sampledDiffuseColor;
      #endif`);
  };
  mat.customProgramCacheKey = () => 'antitile-rot2' + key;
  return mat;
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
    ...(surf.emissive ? { emissive: surf.emissive, emissiveIntensity: surf.glow ?? 0.0 } : {}),
  });
  if (name !== 'grime_mold_decal') antiTile(mat, name);
  matCache.set(key, mat);
  const base = surf.base ?? name;
  const maps = surf.maps ?? ['diff', 'nor', 'rough', 'ao'];
  if (maps.includes('diff')) loadMap(surf.diffBase ? base : name, 'diff', name, tex => {
    // Near-black maps (obsidian, blackened iron, kiln brick) average
    // 2-3% linear albedo, below what PBR can light: lift them so a wall
    // in them keeps its form under the grade instead of going flat.
    mat.map = tex; mat.color.setScalar(surf.lift ?? 1); mat.needsUpdate = true;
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
  antiTile(mat, 'prop:' + name);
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
      color: 0xffffff, roughness: 0.95, vertexColors: true, envMapIntensity: 0.35 }),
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
  blood: 0xff2a1a, sigil: 0x9a4dff, pale: 0xa6d8ec,
  cyan: 0x2ad8e8, fuchsia: 0xff2a8a,
};
// HDR gain: with the half-float pipeline (post.js) light sources
// sit above white so they bloom. Dark glass stays dark.
export const GLOW_HDR = { window: 1.35, rushlight: 2.0, ember: 2.6, signal: 2.0,
  bell: 1.8, blood: 0.55, sigil: 2.4, pale: 1.7, cyan: 1.9, fuchsia: 1.9 };
export function glowMaterial(kind) {
  const key = 'glow|' + kind;
  // Unlit, double-sided, untonemapped: emissive marks (sigils,
  // red glow in roof gaps, lit openings) must read at full
  // saturation from any street angle. ACES + front-side culling
  // audited as absent — matte, washed, or culled entirely.
  if (!matCache.has(key)) matCache.set(key,
    new THREE.MeshBasicMaterial({ color: new THREE.Color(GLOW[kind] ?? 0xffffff)
      .multiplyScalar(GLOW_HDR[kind] ?? 1), side: THREE.DoubleSide, toneMapped: false }));
  return matCache.get(key);
}

// Window panes (Dec 2026): a lit window was one flat emissive
// quad, which read as a coloured slab up close. The pane
// variant draws the cross mullion, a frame lip, grime that
// gathers toward the edges, and light that pools low the way
// a hearth or a lamp on a sill lights a room. Opening UVs run
// 0..0.5 by 0..0.7 (builders.js), normalised here.
export function glowPaneMaterial(kind) {
  const key = 'glow|' + kind + '|pane';
  if (!matCache.has(key)) {
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(GLOW[kind] ?? 0xffffff)
      .multiplyScalar(GLOW_HDR[kind] ?? 1), side: THREE.DoubleSide, toneMapped: false });
    m.defines = { USE_UV: '' };
    const dark = kind === 'darkGlass' ? '1.0' : '0.0';
    m.onBeforeCompile = sh => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        {
          vec2 pp = clamp(vUv / vec2(0.5, 0.7), 0.0, 1.0);
          float bx = 1.0 - smoothstep(0.022, 0.04, abs(pp.x - 0.5));
          float by = 1.0 - smoothstep(0.018, 0.034, abs(pp.y - 0.56));
          float lip = 1.0 - smoothstep(0.0, 0.05, min(min(pp.x, 1.0 - pp.x), min(pp.y, 1.0 - pp.y)));
          float bars = max(max(bx, by), lip);
          float edge = smoothstep(0.0, 0.22, min(min(pp.x, 1.0 - pp.x), min(pp.y, 1.0 - pp.y)));
          float streak = sin(pp.x * 31.0 + pp.y * 7.0) * sin(pp.x * 13.0 - pp.y * 23.0);
          float grime = (0.5 + 0.5 * edge) * (0.9 + 0.1 * streak);
          if (${dark} > 0.5) {
            float sheen = smoothstep(0.08, 0.0, abs(pp.x + pp.y * 0.6 - 0.75)) * 0.06;
            diffuseColor.rgb = diffuseColor.rgb * grime + vec3(0.7, 0.8, 0.7) * sheen;
          } else {
            float pool = mix(1.25, 0.38, smoothstep(0.0, 0.95, pp.y));
            float side = 0.72 + 0.28 * sin(pp.x * 3.14159);
            diffuseColor.rgb *= pool * side * grime;
          }
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.025, 0.02, 0.016), bars * 0.94);
        }`);
    };
    m.customProgramCacheKey = () => 'pane-' + dark;
    matCache.set(key, m);
  }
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
// Wire spans: 1-px lines alias into dotted streaks at range, so they
// fade out between 45 and 120 m, about where their poles stop reading.
export function wireMaterial(color, opacity = 0.9) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity } },
    vertexShader: `varying float vD;
      void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vD = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uColor; uniform float uOpacity; varying float vD;
      void main() { gl_FragColor = vec4(uColor, uOpacity * (1.0 - smoothstep(45.0, 120.0, vD))); }`,
  });
}

// Air (Dec 2026): plain exponential, not exp2. The old exp2 0.0060
// was 76% opaque at 200 m and read as an opaque wall of haze. Now
// 200 m ~12%, 500 m ~28%, 1 km ~48%, 4 km ~93%: distant hills and
// towns keep their silhouettes, and the air still closes before the
// edge of the world.
export const NOXIOUS_AIR = { color: 0xb2cc98, density: 0.00065 };
// Every built-in material shares this curve (scene.fog is FogExp2,
// its chunk is swapped for the exponential form here, once).
if (THREE.ShaderChunk && THREE.ShaderChunk.fog_fragment) {
  THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
    #ifdef FOG_EXP2
      float fogFactor = 1.0 - exp( - fogDensity * vFogDepth );
    #else
      float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
    #endif
    gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
  #endif`;
}

// Soft particles for mist, wisps and embers. Each point is an
// analytic gaussian (no texture, so no banding rings), sized in
// metres, fading in from a near distance so nothing pops against the
// lens, and mixed into the noxious air by the same exp2 fog. Per-point
// colour and size come from attributes (aColor, aSize, aAlpha).
// additive: glowing things (wisps, embers) add light and feed bloom.
export function softPointsMaterial({ additive = false, nearFade = 4,
                                     opacity = 1, hdr = 1, core = 0 } = {}) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: {
      uOpacity: { value: opacity }, uNearFade: { value: nearFade },
      uHdr: { value: hdr }, uCore: { value: core },
      uFogColor: { value: new THREE.Color(NOXIOUS_AIR.color) },
      uFogDensity: { value: NOXIOUS_AIR.density },
      uScale: { value: 600 },
    },
    vertexShader: /* glsl */`
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aAlpha;
      uniform float uScale, uNearFade;
      varying vec3 vColor;
      varying float vAlpha, vDist;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vDist = -mv.z;
        vColor = aColor;
        vAlpha = aAlpha * smoothstep(uNearFade * 0.4, uNearFade, vDist);
        gl_PointSize = clamp(aSize * uScale / max(vDist, 0.1), 0.0, 512.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      uniform float uOpacity, uHdr, uCore, uFogDensity;
      uniform vec3 uFogColor;
      varying vec3 vColor;
      varying float vAlpha, vDist;
      void main() {
        vec2 q = gl_PointCoord * 2.0 - 1.0;
        float r2 = dot(q, q);
        if (r2 > 1.0) discard;
        float a = exp(-r2 * 4.0) - 0.0183;          // gaussian, zero at rim
        a += uCore * exp(-r2 * 40.0);                 // bright heart
        a *= vAlpha * uOpacity;
        float fog = 1.0 - exp(-uFogDensity * max(vDist, 0.0));
        vec3 c = vColor * uHdr;
        c = mix(c, uFogColor, fog);
        a *= 1.0 - fog * 0.85;
        gl_FragColor = vec4(c, a);
      }`,
  });
}
// Point size uniform tracks the viewport so points stay metre-sized.
export function syncPointScale(mat, renderer, camera) {
  const h = renderer.getDrawingBufferSize(new THREE.Vector2()).y;
  mat.uniforms.uScale.value = h / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
}
export const fogFactorAt = d => 1 - Math.exp(-NOXIOUS_AIR.density * d);
export function flickerGlow(t) {
  swayTime.value = t;
  const set = (kind, f) => {
    for (const k of ['glow|' + kind, 'glow|' + kind + '|pane']) {
      const m = matCache.get(k);
      if (m) m.color.setHex(GLOW[kind]).multiplyScalar(f * (GLOW_HDR[kind] ?? 1));
    }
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
    .multiplyScalar(2.0 * (0.9 + 0.14 * Math.sin(t * 9.1 + Math.sin(t * 4.3))));
}

// ---- Water: standard material, scrolling borrowed normal ----
// No water map in the funnel; cliff_rock's normal at a 26 m tile,
// scrolled slowly and kept faint, gives sun glint and movement.
// Its own texture instance (repeatMode 'free') so scrolling never
// disturbs the cliff material. UVs are baked metres/26.
// ---- Water (Dec 2026): a real surface, not a tinted plane ----
// Layered wind waves give the normal, the sky dome (sky.js colours)
// is reflected with Schlick fresnel, the sun leaves an HDR glint
// that blooms, and the true depth under each pixel (terrain height
// texture baked from the ground truth) drives murk colour, shoreline
// foam and alpha. Alpha reaches zero at the waterline, so banks
// blend into the water instead of ending in a cut edge.
export const WATER = Object.freeze({
  shallow: 0x4a5a3c, deep: 0x0c1c18, foam: 0xd6dfc4,
  horizon: 0xb2cc98, zenith: 0x5d6e57, sunColor: 0xfff0c8,
});
let waterMat = null;
const waterUniforms = {
  uTime: { value: 0 },
  uHeight: { value: null }, uHasHeight: { value: 0 },
  uHBounds: { value: new THREE.Vector4(0, 0, 1, 1) },   // x0, y0(north), x1, y1
  uWaterLevel: { value: 0 }, uHRes: { value: 2 },
  uSunDir: { value: new THREE.Vector3(-0.5 / 0.862, 0.62 / 0.862, -0.33 / 0.862) },
  uShallow: { value: new THREE.Color(WATER.shallow) },
  uDeep: { value: new THREE.Color(WATER.deep) },
  uFoam: { value: new THREE.Color(WATER.foam) },
  uHorizon: { value: new THREE.Color(WATER.horizon) },
  uZenith: { value: new THREE.Color(WATER.zenith) },
  uSunColor: { value: new THREE.Color(WATER.sunColor) },
  uFogColor: { value: new THREE.Color(NOXIOUS_AIR.color) },
  uFogDensity: { value: NOXIOUS_AIR.density },
};
export function waterMaterial() {
  if (waterMat) return waterMat;
  waterMat = makeWater({ ...waterUniforms, uLevelOff: { value: 0 } });
  (waterMat.userData ??= {}).surface = 'water';
  return waterMat;
}
// A pond standing above the river: the same water, its surface
// levelOff metres above the river table, so the baked depth is
// read against its own level. Uniforms other than the level are
// shared objects, so time and sun move every pond with the river.
export function pondMaterial(levelOff) {
  const m = makeWater({ ...waterUniforms, uLevelOff: { value: levelOff } });
  (m.userData ??= {}).surface = 'water';
  return m;
}
function makeWater(uniforms) {
  return new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    vertexShader: /* glsl */`
      varying vec3 vW;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */`
      uniform float uTime, uHasHeight, uWaterLevel, uFogDensity, uLevelOff;
      uniform sampler2D uHeight;
      uniform vec4 uHBounds;
      uniform vec3 uSunDir, uShallow, uDeep, uFoam, uHorizon, uZenith, uSunColor, uFogColor;
      varying vec3 vW;
      float h21(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
      float vn(vec2 p) { vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(h21(i), h21(i + vec2(1, 0)), u.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), u.x), u.y); }
      uniform float uHRes;
      // Manual bilinear over a nearest-filtered float texture (float
      // linear filtering is not guaranteed on every GPU).
      float groundRel(vec2 uv) {
        vec2 g = uv * (uHRes - 1.0);
        vec2 i = floor(g), f = g - i;
        float px = 1.0 / uHRes;
        vec2 c = (i + 0.5) * px;
        float a = texture2D(uHeight, c).r, b = texture2D(uHeight, c + vec2(px, 0.0)).r;
        float d = texture2D(uHeight, c + vec2(0.0, px)).r, e = texture2D(uHeight, c + vec2(px, px)).r;
        return mix(mix(a, b, f.x), mix(d, e, f.x), f.y);
      }
      // height field of the surface: four directional swells + ripple noise
      float surf(vec2 p) {
        float t = uTime;
        float h = 0.0;
        h += sin(dot(p, vec2(0.31, 0.12)) + t * 0.9) * 0.060;
        h += sin(dot(p, vec2(-0.18, 0.37)) + t * 1.3) * 0.045;
        h += sin(dot(p, vec2(0.71, -0.52)) + t * 2.1) * 0.022;
        h += sin(dot(p, vec2(-0.93, -0.81)) + t * 2.9) * 0.012;
        h += (vn(p * 1.7 + vec2(t * 0.35, t * 0.21)) - 0.5) * 0.05;
        h += (vn(p * 4.3 - vec2(t * 0.6, -t * 0.4)) - 0.5) * 0.02;
        return h;
      }
      void main() {
        vec2 p = vW.xz;
        float e = 0.08;
        float hx = surf(p + vec2(e, 0.0)) - surf(p - vec2(e, 0.0));
        float hz = surf(p + vec2(0.0, e)) - surf(p - vec2(0.0, e));
        vec3 n = normalize(vec3(-hx / (2.0 * e), 1.0, -hz / (2.0 * e)));
        vec3 toCam = cameraPosition - vW;
        float dist = length(toCam);
        vec3 V = toCam / dist;
        // calm the normal with distance so far water does not shimmer
        n = normalize(mix(n, vec3(0.0, 1.0, 0.0), smoothstep(40.0, 260.0, dist)));
        float ndv = max(dot(n, V), 0.0);
        float fres = 0.02 + 0.98 * pow(1.0 - ndv, 5.0);
        vec3 R = reflect(-V, n);
        vec3 sky = mix(uHorizon, uZenith, smoothstep(0.02, 0.7, max(R.y, 0.0)));
        float spec = pow(max(dot(R, normalize(uSunDir)), 0.0), 260.0) * 6.0
                   + pow(max(dot(R, normalize(uSunDir)), 0.0), 18.0) * 0.12;
        // depth under this pixel, world y-north = -z
        float depth = 3.0;
        if (uHasHeight > 0.5) {
          vec2 uv = vec2((p.x - uHBounds.x) / (uHBounds.z - uHBounds.x),
                         (-p.y - uHBounds.y) / (uHBounds.w - uHBounds.y));
          depth = all(greaterThanEqual(uv, vec2(0.0))) && all(lessThanEqual(uv, vec2(1.0)))
            ? uLevelOff - groundRel(uv) : -1.0;   // outside the baked square: dry
        }
        // Meander the waterline: terrain triangles are flat, so the
        // raw shore is a straight cut. Noise shifts the shallows only.
        float shoreN = vn(p * 0.35) * 0.6 + vn(p * 1.3 + 7.0) * 0.4;
        depth += (shoreN - 0.5) * 0.9 * (1.0 - smoothstep(0.0, 2.5, depth));
        depth = max(depth, 0.0);
        float murk = 1.0 - exp(-depth * 0.45);
        vec3 body = mix(uShallow, uDeep, murk);
        body *= 0.75 + 0.25 * max(dot(n, normalize(uSunDir)), 0.0);
        vec3 col = mix(body, sky, fres * 0.85) + uSunColor * spec;
        // shoreline foam: broken, drifting, strongest in the first 0.5 m
        float fn = vn(p * 2.2 + vec2(uTime * 0.25, -uTime * 0.18)) * 0.6
                 + vn(p * 6.0 - vec2(uTime * 0.5, uTime * 0.3)) * 0.4;
        float foam = (1.0 - smoothstep(0.0, 0.55 + fn * 0.5, depth)) * smoothstep(0.35, 0.7, fn);
        col = mix(col, uFoam, foam * 0.8);
        float alpha = mix(0.0, 0.93, smoothstep(0.0, 0.35, depth));
        alpha = max(alpha, foam * 0.85 * smoothstep(0.0, 0.08, depth));
        alpha = max(alpha, fres * 0.6 * smoothstep(0.0, 0.2, depth));
        float fog = 1.0 - exp(-uFogDensity * dist);
        col = mix(col, uFogColor, fog);
        gl_FragColor = vec4(col, alpha);
      }`,
  });
}
// Bake the ground under the play square into a float texture so the
// water shader knows its depth everywhere.
export function setWaterGround(heightAt, bounds, waterLevel, n = 513) {
  const data = new Float32Array(n * n);
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const x = bounds.x0 + (bounds.x1 - bounds.x0) * c / (n - 1);
    const y = bounds.y0 + (bounds.y1 - bounds.y0) * r / (n - 1);
    data[r * n + c] = heightAt(x, y) - waterLevel;   // relative, metres
  }
  const tex = new THREE.DataTexture(data, n, n, THREE.RedFormat, THREE.FloatType);
  tex.magFilter = tex.minFilter = THREE.NearestFilter;
  waterUniforms.uHRes.value = n;
  tex.needsUpdate = true;
  waterUniforms.uHeight.value = tex;
  waterUniforms.uHasHeight.value = 1;
  waterUniforms.uHBounds.value.set(bounds.x0, bounds.y0, bounds.x1, bounds.y1);
  waterUniforms.uWaterLevel.value = waterLevel;
  return tex;
}
export function updateWater(tSeconds, sunDir) {
  waterUniforms.uTime.value = tSeconds;
  if (sunDir) waterUniforms.uSunDir.value.copy(sunDir);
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
        // Blended edges (Dec 2026): smooth noise, not Worley cell
        // hashes. Cell hashes jump at borders and rendered as jagged
        // one-pixel steps the player called rough. Structure now comes
        // from the texture-luminance height blend below.
        float hmMask = 0.46 * hmNoise(vGroundUv / 16.0)
                     + 0.16 * hmNoise(vGroundUv / 7.0 + 31.7)
                     + 0.38 * mix(0.5, hmLumN, uHasCliffDiff);
        float hmPatch = hmMask;
        float hmRockDrive = 0.475 + (vSplat.z - 0.60) * 0.50
                      + (hmMask - 0.5) * 1.25
                      * smoothstep(0.03, 0.20, vSplat.z);
        // Height blend: rock wins where its texture is high (bright
        // stone) and loses in its cracks, so the edge follows real
        // detail. Width never drops below ~1.5 px (fwidth), so it
        // cannot alias into stair steps at range.
        float hmRockH = hmRockDrive + (hmCliffLum - 0.447) * 0.22 * uHasCliffDiff;
        float hmEdge = max(0.028, fwidth(hmRockH) * 1.5);
        hmW.z = smoothstep(0.455 - hmEdge, 0.455 + hmEdge, hmRockH)
              * (1.0 - vSplat.w * 0.85);
        float hmVeg = max(0.0, 1.0 - hmW.z - hmW.w);
        float hmForestShare = (vSplat.x + vSplat.y > 0.01)
            ? vSplat.y / (vSplat.x + vSplat.y) : 0.4;
        hmW.x = hmVeg * (1.0 - hmForestShare);
        hmW.y = hmVeg * hmForestShare;
        // Sharpen the blend: a linear mix of mip means reads
        // smooth olive-tan, not stone. A power curve lets the
        // dominant layer actually dominate.
        hmW = pow(hmW, vec4(2.2));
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
        float hmRockMacro = 0.55 + 0.85 * hmRockMacroRaw;
        // Strata: crisp step bands, phase-warped hard and masked
        // by patch noise so they break up instead of reading as
        // smooth contour lines wrapping the hill.
        float hmBand = smoothstep(-0.45, 0.45, sin(vGroundH * 0.85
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
        float hmDeadD = hmDeadN + (hmGrassLum - 0.38) * 0.25;
        float hmDeadE = max(0.045, fwidth(hmDeadD) * 1.5);
        float hmDead = smoothstep(0.28 - hmDeadE, 0.28 + hmDeadE, hmDeadD);
        hmGrassCol = mix(hmGrassCol, vec3(0.050, 0.042, 0.028)
          * (0.7 + 0.7 * hmNoise(vGroundUv / 3.0)), hmDead * 0.94);
        // Poisoned sheen patches: violet-green iridescence where
        // the blight noise runs highest.
        float hmPoison = smoothstep(0.66, 0.80, hmNoise(vGroundUv / 9.0 + 47.0));
        hmGrassCol = mix(hmGrassCol, vec3(0.035, 0.075, 0.045),
                         hmPoison * 0.55);
        // The far ground carries what the growth ring shows up close
        // (detail.js / flora.js): straw drifts and ash-grey bald
        // ground at field scale, and a fine light speckle where the
        // tussock tips would catch the light. Distance shows it, so
        // a hill a kilometre off reads overgrown and dying, not mown.
        float hmStrawN = hmNoise(vGroundUv / 58.0 + 13.0) * 0.65 + hmNoise(vGroundUv / 17.0 + 5.0) * 0.35;
        float hmStraw = smoothstep(0.42, 0.72, hmStrawN);
        float hmAsh = smoothstep(0.70, 0.88, hmNoise(vGroundUv / 41.0 + 71.0));
        hmGrassCol = mix(hmGrassCol, vec3(0.120, 0.102, 0.064) * (0.8 + 0.4 * hmNoise(vGroundUv / 2.2)), hmStraw * 0.7);
        hmGrassCol = mix(hmGrassCol, vec3(0.085, 0.083, 0.078), hmAsh * 0.6);
        float hmTips = smoothstep(0.55, 0.9, hmNoise(vGroundUv / 0.9 + 3.0));
        hmGrassCol *= 1.0 + hmTips * 0.35 * (1.0 - hmDead * 0.6);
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
      // Far ridges at grazing angles produced NaN (rendered as black
      // dashes over the hills, and bloom spread them to a black
      // frame). At that range fog owns the pixel anyway.
      .replace('#include <fog_fragment>', `#include <fog_fragment>
        if (any(isnan(gl_FragColor.rgb)) || any(isinf(gl_FragColor.rgb))) {
          #ifdef USE_FOG
            gl_FragColor.rgb = fogColor;
          #else
            gl_FragColor.rgb = vec3(0.4);
          #endif
        }`)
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

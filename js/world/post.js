// Image pipeline: everything between the scene and the screen.
//
//   RenderPass   linear HDR into a 4x MSAA half-float target, so
//                geometry edges are resolved before anything else
//   Bloom        only what is brighter than white (lava, embers,
//                lit windows, braziers) blooms, the sickly sky does not
//   OutputPass   ACES tone map + sRGB, driven by the renderer
//   Grade        display-space contrast S-curve, gamma, saturation,
//                vignette and a 1/255 blue-noise dither that kills
//                sky and fog banding
//   SMAA         second AA pass for alpha-cut foliage and thin rails
//
// Phones keep MSAA and the grade, and skip bloom and SMAA.

import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

// The grade, pinned by tools/test-post.mjs. Contrast pivots on
// mid-grey so the pale sky stays pale while shadows deepen. Gamma
// below 1 lifts the mids the ACES curve flattens.
export const GRADE = Object.freeze({
  contrast: 1.3,
  gamma: 0.88,
  saturation: 1.12,
  // Vibrance lifts the dull mid colours (rust, brick, moss, ember)
  // more than the already saturated ones, and leaves the pale sky
  // alone: the sky is locked pale and sickly.
  vibrance: 0.3,
  lift: -0.012,      // blacks sit just under zero, then clamp
  vignette: 0.36,
  // Split tone, the house's demonic undertone: the deepest shadows
  // bruise violet, the low mids go toward old blood. Highlights and
  // the sky are untouched.
  shadowTint: [0.34, 0.16, 0.42],
  bloodTint: [0.56, 0.13, 0.10],
  splitTone: 0.075,
  bloom: { strength: 0.55, radius: 0.42, threshold: 0.92 },
});

export const GradeShader = {
  name: 'HollowGrade',
  uniforms: {
    tDiffuse: { value: null },
    uContrast: { value: GRADE.contrast },
    uGamma: { value: GRADE.gamma },
    uSaturation: { value: GRADE.saturation },
    uLift: { value: GRADE.lift },
    uVibrance: { value: GRADE.vibrance },
    uShadowTint: { value: new THREE.Vector3(...GRADE.shadowTint) },
    uBloodTint: { value: new THREE.Vector3(...GRADE.bloodTint) },
    uSplit: { value: GRADE.splitTone },
    uVignette: { value: GRADE.vignette },
    uFrame: { value: 0 },
    uRes: { value: new THREE.Vector2(1, 1) },
  },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform float uContrast, uGamma, uSaturation, uLift, uVignette, uFrame, uVibrance, uSplit;
    uniform vec3 uShadowTint, uBloodTint;
    uniform vec2 uRes;
    varying vec2 vUv;
    // Interleaved gradient noise: blue-noise-like, no texture.
    float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      // Smooth S-curve around 0.5: contrast without clipping.
      c = clamp((c - 0.5) * uContrast + 0.5 + uLift, 0.0, 1.0);
      c = mix(c, c * c * (3.0 - 2.0 * c), (uContrast - 1.0) * 0.6);
      c = pow(c, vec3(uGamma));
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l), c, uSaturation);
      // vibrance: dull colours gain most, the bright pale sky none
      float sat = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
      float skyW = smoothstep(0.62, 0.86, l);
      c = mix(vec3(l), c, 1.0 + uVibrance * (1.0 - clamp(sat * 2.5, 0.0, 1.0)) * (1.0 - skyW));
      // split tone toward bruise and blood, hue only, value kept
      vec3 lumaW = vec3(0.2126, 0.7152, 0.0722);
      float deep = 1.0 - smoothstep(0.02, 0.2, l);
      float low = smoothstep(0.1, 0.22, l) * (1.0 - smoothstep(0.26, 0.48, l));
      c += uSplit * deep * (uShadowTint - dot(uShadowTint, lumaW));
      c += uSplit * low * (uBloodTint - dot(uBloodTint, lumaW));
      vec2 q = vUv - 0.5;
      q.x *= uRes.x / uRes.y;
      c *= 1.0 - uVignette * smoothstep(0.35, 1.05, length(q) * 1.25);
      c += (ign(gl_FragCoord.xy + uFrame * 5.588238) - 0.5) / 255.0;
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    }`,
};

// Bloom spreads one bad pixel across the whole frame (a single NaN
// went to full black in testing). This pass zeroes NaN/Inf and clamps
// fireflies before anything blurs.
export const SanitizeShader = {
  name: 'HollowSanitize',
  uniforms: { tDiffuse: { value: null } },
  vertexShader: GradeShader.vertexShader,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    varying vec2 vUv;
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      bvec3 bad = bvec3(isnan(c.r) || isinf(c.r), isnan(c.g) || isinf(c.g), isnan(c.b) || isinf(c.b));
      if (any(bad)) c.rgb = vec3(0.0);
      gl_FragColor = vec4(clamp(c.rgb, 0.0, 32.0), 1.0);
    }`,
};

export function createPost(renderer, scene, camera, { touch = false } = {}) {
  // ?fx=low: weak GPUs keep the grade and drop MSAA, bloom and SMAA.
  const low = typeof location !== 'undefined'
    && new URLSearchParams(location.search).get('fx') === 'low';
  touch = touch || low;
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  const target = new THREE.WebGLRenderTarget(size.x, size.y, {
    type: THREE.HalfFloatType,
    samples: renderer.capabilities.isWebGL2 && !low ? 4 : 0,
  });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  let bloom = null;
  if (!touch) {
    composer.addPass(new ShaderPass(SanitizeShader));
    const b = GRADE.bloom;
    bloom = new UnrealBloomPass(new THREE.Vector2(size.x / 2, size.y / 2),
      b.strength, b.radius, b.threshold);
    composer.addPass(bloom);
  }
  composer.addPass(new OutputPass());
  const grade = new ShaderPass(GradeShader);
  grade.uniforms.uRes.value.copy(size);
  composer.addPass(grade);
  let smaa = null;
  if (!touch) {
    smaa = new SMAAPass(size.x, size.y);
    composer.addPass(smaa);
  }
  let frame = 0;
  return {
    composer, grade, bloom, smaa,
    render(dt) {
      grade.uniforms.uFrame.value = (frame = (frame + 1) % 64);
      composer.render(dt);
    },
    setSize(w, h) {
      composer.setSize(w, h);
      const s = renderer.getDrawingBufferSize(new THREE.Vector2());
      grade.uniforms.uRes.value.copy(s);
    },
  };
}

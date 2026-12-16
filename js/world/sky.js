// Sky dome: the locked pale sickly air at the horizon (identical
// to the fog colour, so distance still melts into the sky with no
// seam), deepening to a bruised green-violet overhead, a dulled sun
// glow, and two layers of slow cloud. Analytic gradients plus a
// 1/255 dither in the grade pass, so no texture can band into rings.

import * as THREE from 'three';
import { NOXIOUS_AIR } from './materials.js?v=27';

export const SKY = Object.freeze({
  horizon: NOXIOUS_AIR.color,   // locked, equals fog
  zenith: 0x5d6e57,             // bruised, still in the sickly family
  cloudLit: 0xc9d8ae,
  cloudShade: 0x6f7a62,
  sunGlow: 0xe8efc4,
  radius: 18000,
});

export function buildSky() {
  const uniforms = {
    uHorizon: { value: new THREE.Color(SKY.horizon) },
    uZenith: { value: new THREE.Color(SKY.zenith) },
    uCloudLit: { value: new THREE.Color(SKY.cloudLit) },
    uCloudShade: { value: new THREE.Color(SKY.cloudShade) },
    uSunGlow: { value: new THREE.Color(SKY.sunGlow) },
    uSunDir: { value: new THREE.Vector3(-0.5, 0.62, -0.33).normalize() },
    uTime: { value: 0 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthWrite: false, depthTest: true, fog: false,
    vertexShader: /* glsl */`
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position = p.xyww; // pinned to the far plane
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uHorizon, uZenith, uCloudLit, uCloudShade, uSunGlow, uSunDir;
      uniform float uTime;
      varying vec3 vDir;
      float h21(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
      float vn(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(h21(i), h21(i + vec2(1, 0)), u.x),
                   mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), u.x), u.y);
      }
      float fbm(vec2 p) {
        float a = 0.5, s = 0.0;
        for (int i = 0; i < 5; i++) { s += a * vn(p); p = p * 2.03 + 17.1; a *= 0.5; }
        return s;
      }
      void main() {
        vec3 d = normalize(vDir);
        float up = max(d.y, 0.0);
        // Long, eased gradient: the lower third is pure horizon air.
        vec3 col = mix(uHorizon, uZenith, smoothstep(0.04, 0.85, pow(up, 0.65)));
        // Dulled sun: wide soft bloom, small hot core, no disc edge.
        float sd = max(dot(d, uSunDir), 0.0);
        col += uSunGlow * (pow(sd, 6.0) * 0.18 + pow(sd, 90.0) * 0.35);
        // Clouds on a virtual plane, two drifting layers.
        if (d.y > 0.0) {
          vec2 uv = d.xz / (d.y + 0.12);
          float t = uTime;
          float c1 = fbm(uv * 1.3 + vec2(t * 0.006, t * 0.002));
          float c2 = fbm(uv * 3.1 - vec2(t * 0.011, -t * 0.004) + 9.0);
          float cov = smoothstep(0.46, 0.78, c1 * 0.72 + c2 * 0.38);
          float shade = smoothstep(0.35, 0.9, c2);
          vec3 cloud = mix(uCloudShade, uCloudLit, shade + pow(sd, 4.0) * 0.4);
          // Fade clouds out toward the horizon so the fog seam holds.
          float fade = smoothstep(0.03, 0.28, d.y);
          col = mix(col, cloud, cov * fade * 0.78);
        }
        // Below the horizon the dome is pure air (never seen through
        // terrain, but fly mode can look down past an edge).
        if (d.y < 0.0) col = uHorizon;
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(SKY.radius, 48, 24), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  mesh.userData.surface = 'sky';
  return {
    mesh, uniforms,
    update(t, camera, sunDir) {
      uniforms.uTime.value = t;
      mesh.position.copy(camera.position);
      if (sunDir) uniforms.uSunDir.value.copy(sunDir).normalize();
    },
  };
}

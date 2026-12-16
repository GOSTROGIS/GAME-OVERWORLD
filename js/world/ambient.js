// Ambient life: the things that make a stretch of empty country feel
// inhabited. Nothing here is a character (Codex owns those): wisps,
// small animals, slag runnels and their embers.
//
// Everything streams in 40 m cells around the player, so the world is
// alive wherever you walk, not only on the spawn street. Each cell's
// contents come from its own hash, so the same field always holds the
// same hares and the same pool the same frogs.
//
// Ground rules (same contract as the clash gate in clash.js):
//   - every ground creature is seated on the drawn ground every frame
//   - creatures are pushed out of every collider (ColliderField.resolve)
//   - land creatures never step below the water line, fish never leave it
//     except for a jump that starts and ends in water
//   - wisps hover 0.6-2.6 m over the ground under them, never in the sky

import * as THREE from 'three';
import { softPointsMaterial } from './materials.js?v=33';
import { pointInPolygon } from './collision.js';

export const AMBIENT = Object.freeze({
  cell: 40,
  radius: 170,                 // cells within this of the player are live
  wispMax: 110,
  critterMax: 64,
  wispHover: [0.6, 2.6],
  palette: [
    [0.30, 1.00, 0.85],        // teal
    [0.72, 0.42, 1.00],        // violet
    [1.00, 0.84, 0.42],        // pale gold
    [0.62, 1.00, 0.34],        // sickly green
    [1.00, 0.44, 0.62],        // rose
  ],
});

const fract = v => v - Math.floor(v);
export const cellHash = (cx, cy, k) => fract(Math.sin(cx * 127.1 + cy * 311.7 + k * 74.7) * 43758.5453);

// What lives in one cell. Pure, so it is testable headless.
// env: { heightAt, waterLevel, nearColliders(x, y, r) -> colliders[] }
export function planCell(cx, cy, env) {
  const C = AMBIENT.cell, out = { wisps: [], critters: [] };
  const x0 = cx * C, y0 = cy * C;
  const h = cellHash(cx, cy, 1);
  const mx = x0 + C / 2, my = y0 + C / 2;
  const ground = env.heightAt(mx, my);
  const wet = ground - env.waterLevel;
  const near = env.nearColliders(mx, my, 26);
  const trees = near.filter(c => c.tag === 'tree').length;
  const walls = near.filter(c => c.tag !== 'tree' && c.tag !== 'piece').length;
  // Wisps favour water edges, woods and quiet ruins.
  let wispP = 0.16 + Math.min(0.3, trees * 0.03) + (wet > -1 && wet < 4 ? 0.28 : 0)
            + (walls > 0 && walls < 4 ? 0.08 : 0);
  if (h < wispP) {
    const n = 1 + Math.floor(cellHash(cx, cy, 2) * 3);
    for (let i = 0; i < n; i++) {
      out.wisps.push({
        ax: x0 + cellHash(cx, cy, 10 + i) * C, ay: y0 + cellHash(cx, cy, 20 + i) * C,
        colour: Math.floor(cellHash(cx, cy, 30 + i) * AMBIENT.palette.length),
        phase: cellHash(cx, cy, 40 + i) * 100, speed: 0.4 + cellHash(cx, cy, 50 + i) * 0.7,
        range: 3 + cellHash(cx, cy, 60 + i) * 7,
      });
    }
  }
  const pick = (k, list) => list[Math.floor(cellHash(cx, cy, k) * list.length) % list.length];
  const spot = k => [x0 + 4 + cellHash(cx, cy, k) * (C - 8), y0 + 4 + cellHash(cx, cy, k + 1) * (C - 8)];
  const r = cellHash(cx, cy, 3);
  if (wet < -1.6) {
    // open water: fish
    if (r < 0.55) out.critters.push({ kind: 'fish', p: spot(70) });
  } else if (wet < 0.7) {
    if (r < 0.6) out.critters.push({ kind: 'frog', p: spot(72) });
  } else if (walls >= 2) {
    if (r < 0.55) out.critters.push({ kind: 'crow', p: spot(74) });
    if (cellHash(cx, cy, 4) < 0.45) out.critters.push({ kind: 'rat', p: spot(76) });
  } else if (trees < 6) {
    if (r < 0.45) out.critters.push({ kind: 'hare', p: spot(78) });
    if (cellHash(cx, cy, 5) < 0.2) out.critters.push({ kind: 'crow', p: spot(80) });
  } else if (r < 0.25) {
    out.critters.push({ kind: pick(82, ['hare', 'crow']), p: spot(84) });
  }
  return out;
}

// Downhill trace for a slag runnel: steepest descent with a little
// meander, stopping at water, at any wall (except the source piece for
// the first steps) or at max length. Pure, so it is testable.
export function traceRunnel(x, y, env, { length = 34, step = 1.4, seed = 1 } = {}) {
  const pts = [[x, y]];
  let dirX = 0, dirY = 0, travelled = 0;
  for (let i = 0; travelled < length && i < 200; i++) {
    const e = 2;
    let gx = env.heightAt(x + e, y) - env.heightAt(x - e, y);
    let gy = env.heightAt(x, y + e) - env.heightAt(x, y - e);
    let gl = Math.hypot(gx, gy);
    if (gl < 0.02) { gx = Math.cos(seed); gy = Math.sin(seed); gl = 1; }
    const wob = Math.sin(i * 0.7 + seed * 3) * 0.45;
    let dx = -gx / gl, dy = -gy / gl;
    [dx, dy] = [dx * Math.cos(wob) - dy * Math.sin(wob), dx * Math.sin(wob) + dy * Math.cos(wob)];
    dirX = dirX * 0.55 + dx * 0.45; dirY = dirY * 0.55 + dy * 0.45;
    const dl = Math.hypot(dirX, dirY) || 1;
    const nx = x + dirX / dl * step, ny = y + dirY / dl * step;
    if (env.heightAt(nx, ny) < env.waterLevel + 0.15) break;
    if (i > 3 && env.nearColliders(nx, ny, 1.2)
      .some(c => c.tag !== 'tree' && pointInPolygon(nx, ny, c.poly))) break;
    x = nx; y = ny; travelled += step;
    pts.push([x, y]);
  }
  return pts;
}

// ---------------------------------------------------------------- lava
export function lavaMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    uniforms: { uTime: { value: 0 },
      uFogColor: { value: new THREE.Color(0xb2cc98) }, uFogDensity: { value: 0.00065 } },
    vertexShader: /* glsl */`
      varying vec2 vUv; varying float vDist;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vDist = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      uniform float uTime, uFogDensity;
      uniform vec3 uFogColor;
      varying vec2 vUv; varying float vDist;
      float h21(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
      float vn(vec2 p) { vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(h21(i), h21(i + vec2(1, 0)), u.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), u.x), u.y); }
      float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * vn(p); p *= 2.1; a *= 0.5; } return s; }
      void main() {
        float t = uTime;
        float across = vUv.y;                     // -1 .. 1
        float edge = 1.0 - abs(across);
        vec2 q = vec2(vUv.x * 0.55 - t * 0.32, across * 1.3);
        float warp = fbm(q * 1.3);
        float cells = fbm(vec2(vUv.x * 1.1 - t * 0.22, across * 2.4) + warp * 1.6);
        float crust = smoothstep(0.44, 0.56, cells);
        crust = max(crust, 1.0 - smoothstep(0.12, 0.55, edge));   // cooled banks
        float pulse = 0.82 + 0.18 * sin(t * 1.7 + vUv.x * 0.9);
        vec3 hot = mix(vec3(5.5, 1.15, 0.12), vec3(7.5, 3.2, 0.6), smoothstep(0.55, 0.9, edge * (1.0 - cells)));
        vec3 crustCol = vec3(0.055, 0.032, 0.026) * (0.7 + 0.6 * vn(q * 6.0))
                      + vec3(0.9, 0.2, 0.03) * 0.05 * (1.0 - crust);
        vec3 col = mix(hot * pulse, crustCol, crust);
        // ragged, blended margin: no straight ribbon edge
        float alpha = smoothstep(0.0, 0.28 + warp * 0.35, edge);
        float fog = 1.0 - exp(-uFogDensity * max(vDist, 0.0));
        col = mix(col, uFogColor, fog);
        gl_FragColor = vec4(col, alpha);
      }`,
  });
}

function runnelMesh(pts, heightAt, w0, mat) {
  const pos = [], uv = [], idx = [];
  let along = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x, y] = pts[i];
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1];
    const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
    if (i > 0) along += Math.hypot(x - pts[i - 1][0], y - pts[i - 1][1]);
    const f = i / Math.max(1, pts.length - 1);
    const w = w0 * (1 - 0.55 * f) * (0.85 + 0.3 * Math.sin(i * 1.3));
    for (const side of [-1, 1]) {
      const sx = x - ty * w * side, sy = y + tx * w * side;
      pos.push(sx, heightAt(sx, sy) + 0.05, -sy);
      uv.push(along, side);
    }
    if (i > 0) {
      const v = i * 2;
      idx.push(v - 2, v - 1, v, v - 1, v + 1, v);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat);
  m.userData.surface = 'lava';
  m.renderOrder = 2;
  return m;
}

// ---------------------------------------------------------- creatures
// Small smooth bodies from ellipsoids, merged per species, vertex
// coloured. Only whole-body transforms animate (hops, pecks, glides),
// plus crow wings which flap on their own instanced mesh.
function ellipsoid(rx, ry, rz, x, y, z, rgb, seg = 10) {
  const g = new THREE.SphereGeometry(1, seg, Math.max(6, seg - 3));
  g.scale(rx, ry, rz); g.translate(x, y, z);
  const n = g.attributes.position.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const shade = 0.75 + 0.25 * (g.attributes.position.getY(i) - y + ry) / (2 * ry);
    col[i * 3] = rgb[0] * shade; col[i * 3 + 1] = rgb[1] * shade; col[i * 3 + 2] = rgb[2] * shade;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g.index ? g.toNonIndexed() : g;
}
function merge(parts) {
  let n = 0; for (const p of parts) n += p.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
  let o = 0;
  for (const p of parts) {
    pos.set(p.attributes.position.array, o); nor.set(p.attributes.normal.array, o);
    col.set(p.attributes.color.array, o); o += p.attributes.position.array.length;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
function speciesGeometry() {
  const fur = [0.42, 0.34, 0.26], belly = [0.62, 0.55, 0.45], dark = [0.05, 0.05, 0.06];
  const rat = [0.25, 0.22, 0.2], frog = [0.26, 0.36, 0.16], fish = [0.42, 0.46, 0.42];
  return {
    hare: merge([
      ellipsoid(0.13, 0.12, 0.2, 0, 0.17, 0, fur),
      ellipsoid(0.09, 0.08, 0.1, 0, 0.27, 0.17, fur),
      ellipsoid(0.025, 0.09, 0.015, -0.035, 0.39, 0.13, fur, 6),
      ellipsoid(0.025, 0.09, 0.015, 0.035, 0.39, 0.13, fur, 6),
      ellipsoid(0.05, 0.05, 0.05, 0, 0.2, -0.2, belly, 6),
    ]),
    crow: merge([
      ellipsoid(0.07, 0.07, 0.15, 0, 0.16, 0, dark),
      ellipsoid(0.055, 0.055, 0.06, 0, 0.24, 0.12, dark),
      ellipsoid(0.012, 0.012, 0.05, 0, 0.235, 0.19, [0.12, 0.11, 0.1], 5),
      ellipsoid(0.05, 0.012, 0.11, 0, 0.15, -0.17, dark, 6),
      ellipsoid(0.012, 0.07, 0.012, -0.03, 0.06, 0, [0.2, 0.18, 0.15], 4),
      ellipsoid(0.012, 0.07, 0.012, 0.03, 0.06, 0, [0.2, 0.18, 0.15], 4),
    ]),
    wing: merge([ellipsoid(0.2, 0.012, 0.08, 0.2, 0, 0, dark, 8)]),
    rat: merge([
      ellipsoid(0.06, 0.05, 0.11, 0, 0.055, 0, rat),
      ellipsoid(0.04, 0.035, 0.05, 0, 0.065, 0.11, rat),
      ellipsoid(0.008, 0.008, 0.14, 0, 0.03, -0.22, [0.4, 0.3, 0.3], 4),
    ]),
    frog: merge([
      ellipsoid(0.06, 0.035, 0.07, 0, 0.04, 0, frog),
      ellipsoid(0.02, 0.02, 0.02, -0.03, 0.07, 0.05, [0.7, 0.65, 0.2], 5),
      ellipsoid(0.02, 0.02, 0.02, 0.03, 0.07, 0.05, [0.7, 0.65, 0.2], 5),
    ]),
    fish: merge([
      ellipsoid(0.05, 0.06, 0.2, 0, 0, 0, fish),
      ellipsoid(0.008, 0.06, 0.06, 0, 0, -0.22, fish, 5),
    ]),
  };
}

export function buildAmbient(ctx, { colliders, sources = [], touch = false } = {}) {
  const group = new THREE.Group();
  group.name = 'ambient';
  const env = {
    heightAt: ctx.heightAt, waterLevel: ctx.waterLevel,
    nearColliders: (x, y, r) => colliders ? colliders.near(x, y, r) : [],
  };
  const pointMaterials = [];
  const counts = { wisps: 0, critters: 0, runnels: 0, embers: 0 };

  // ---- slag runnels from kiln and furnace pieces ----
  const lavaMat = lavaMaterial();
  const runnels = [];
  // Breathing vents (the Pit): no slag, only sparks rising off the
  // grate, so they join the ember emitters as single points.
  const vents = sources.filter(s => s.vent).slice(0, touch ? 3 : 6);
  sources.filter(s => !s.vent).slice(0, touch ? 3 : 6).forEach((s, i) => {
    const a = s.seed ?? i * 2.3;
    const sx = s.x + Math.cos(a) * (s.r + 1.2), sy = s.y + Math.sin(a) * (s.r + 1.2);
    const pts = traceRunnel(sx, sy, env, { length: 22 + (i % 3) * 9, seed: a });
    if (pts.length < 5) return;
    group.add(runnelMesh(pts, ctx.heightAt, 1.5 + (i % 2) * 0.7, lavaMat));
    runnels.push(pts);
  });
  counts.runnels = runnels.length;
  const emitters = [...runnels.map(pts => ({ pts, lift: 0.1 })),
    ...vents.map(v => ({ pts: [[v.x, v.y]], lift: v.lift ?? 0.7, spread: 1.6 }))];
  if (vents.length) {
    const v = vents[0], l = new THREE.PointLight(0xff3a1c, 10, 16, 2);
    l.position.set(v.x, ctx.heightAt(v.x, v.y) + 1.4, -v.y);
    l.userData.surface = 'glow:vent';
    group.add(l);
  }
  const lights = runnels.slice(0, 2).map(pts => {
    const [x, y] = pts[Math.floor(pts.length / 3)];
    const l = new THREE.PointLight(0xff5a1c, 14, 20, 2);
    l.position.set(x, ctx.heightAt(x, y) + 1.2, -y);
    l.userData.surface = 'glow:lava';
    group.add(l);
    return l;
  });

  // ---- embers off the runnels ----
  const EMB = emitters.length ? (touch ? 60 : 140) : 0;
  const emb = { pos: new Float32Array(EMB * 3), col: new Float32Array(EMB * 3),
    size: new Float32Array(EMB), alpha: new Float32Array(EMB), life: new Float32Array(EMB),
    src: [], vel: new Float32Array(EMB * 3) };
  let embPoints = null;
  if (EMB) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(emb.pos, 3));
    g.setAttribute('aColor', new THREE.BufferAttribute(emb.col, 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(emb.size, 1));
    g.setAttribute('aAlpha', new THREE.BufferAttribute(emb.alpha, 1));
    const m = softPointsMaterial({ additive: true, nearFade: 1.5, hdr: 4, core: 1.2 });
    pointMaterials.push(m);
    embPoints = new THREE.Points(g, m);
    embPoints.frustumCulled = false;
    embPoints.userData.surface = 'embers';
    group.add(embPoints);
    for (let i = 0; i < EMB; i++) emb.life[i] = -Math.random() * 3;
  }
  counts.embers = EMB;
  const respawnEmber = i => {
    const e = emitters[i % emitters.length], pts = e.pts, sp = e.spread ?? 0.8;
    const [x, y] = pts[Math.floor(Math.random() * pts.length)];
    emb.pos.set([x + (Math.random() - 0.5) * sp, ctx.heightAt(x, y) + e.lift, -(y + (Math.random() - 0.5) * sp)], i * 3);
    emb.vel.set([(Math.random() - 0.5) * 0.4, 0.8 + Math.random() * 1.4, (Math.random() - 0.5) * 0.4], i * 3);
    emb.col.set([1, 0.45 + Math.random() * 0.3, 0.1], i * 3);
    emb.size[i] = 0.05 + Math.random() * 0.06;
    emb.life[i] = 1.6 + Math.random() * 2.2;
  };

  // ---- wisps: core, halo and a three-point tail each ----
  const WMAX = touch ? 60 : AMBIENT.wispMax, PER = 5;
  const wp = { pos: new Float32Array(WMAX * PER * 3), col: new Float32Array(WMAX * PER * 3),
    size: new Float32Array(WMAX * PER), alpha: new Float32Array(WMAX * PER) };
  const wg = new THREE.BufferGeometry();
  wg.setAttribute('position', new THREE.BufferAttribute(wp.pos, 3));
  wg.setAttribute('aColor', new THREE.BufferAttribute(wp.col, 3));
  wg.setAttribute('aSize', new THREE.BufferAttribute(wp.size, 1));
  wg.setAttribute('aAlpha', new THREE.BufferAttribute(wp.alpha, 1));
  const wispMat = softPointsMaterial({ additive: true, nearFade: 1.2, hdr: 3.2, core: 1.5 });
  pointMaterials.push(wispMat);
  const wispPoints = new THREE.Points(wg, wispMat);
  wispPoints.frustumCulled = false;
  wispPoints.userData.surface = 'wisps';
  group.add(wispPoints);

  // ---- creatures ----
  const geo = speciesGeometry();
  const bodyMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, envMapIntensity: 0.3 });
  // wings are mirrored by a negative scale, so both faces must draw
  const wingMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide });
  const fishMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.3 });
  const CMAX = touch ? 36 : AMBIENT.critterMax;
  const mesh = {};
  for (const k of ['hare', 'crow', 'rat', 'frog', 'fish', 'wing']) {
    const n = k === 'wing' ? CMAX * 2 : CMAX;
    const im = new THREE.InstancedMesh(geo[k], k === 'fish' ? fishMat : k === 'wing' ? wingMat : bodyMat, n);
    im.count = 0; im.frustumCulled = false; im.castShadow = k !== 'wing';
    im.userData.surface = 'critter:' + k;
    group.add(im);
    mesh[k] = im;
  }
  // ripple rings on water (fish, diving frogs)
  const rings = [];
  for (let i = 0; i < 10; i++) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 32),
      new THREE.MeshBasicMaterial({ color: 0xd8e4c8, transparent: true, opacity: 0, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.visible = false; m.userData.surface = 'ripple';
    group.add(m); rings.push({ m, t: 1 });
  }
  const ripple = (x, y) => {
    const r = rings.find(q => q.t >= 1) || rings[0];
    r.t = 0; r.m.position.set(x, ctx.waterLevel + 0.03, -y); r.m.visible = true;
  };

  // ---- cell streaming ----
  const live = new Map();   // key -> { wisps:[], critters:[] }
  const C = AMBIENT.cell;
  let lastCell = null;
  const stream = (px, py) => {
    const pcx = Math.floor(px / C), pcy = Math.floor(py / C);
    const key0 = pcx + ',' + pcy;
    if (key0 === lastCell) return;
    lastCell = key0;
    const R = Math.ceil(AMBIENT.radius / C);
    const want = new Set();
    for (let dx = -R; dx <= R; dx++) for (let dy = -R; dy <= R; dy++) {
      const cx = pcx + dx, cy = pcy + dy;
      if (Math.hypot((cx + 0.5) * C - px, (cy + 0.5) * C - py) > AMBIENT.radius) continue;
      const k = cx + ',' + cy;
      want.add(k);
      if (!live.has(k)) {
        const plan = planCell(cx, cy, env);
        live.set(k, {
          wisps: plan.wisps.map(w => ({ ...w, x: w.ax, y: w.ay, h: 1.5, trail: [] })),
          critters: plan.critters.map((c, i) => ({ ...c, x: c.p[0], y: c.p[1],
            heading: cellHash(cx, cy, 90 + i) * 6.28, state: 'idle',
            timer: cellHash(cx, cy, 95 + i) * 4, vh: 0, h: 0, gone: false, seed: cellHash(cx, cy, 99 + i) * 9 })),
        });
      }
    }
    for (const k of [...live.keys()]) if (!want.has(k)) live.delete(k);
  };

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(),
        v = new THREE.Vector3(), s3 = new THREE.Vector3();
  const seat = (x, y) => ctx.heightAt(x, y);
  const pushOut = (c, r) => {
    if (!colliders) return;
    const [nx, ny] = colliders.resolve(c.x, c.y, r);
    c.x = nx; c.y = ny;
  };
  const dry = (x, y) => ctx.heightAt(x, y) > ctx.waterLevel + 0.08;

  function updateCritter(c, dt, t, player) {
    const dxp = c.x - player.x, dyp = c.y - player.y, dp = Math.hypot(dxp, dyp);
    c.timer -= dt;
    const away = Math.atan2(dxp, dyp);
    const move = (speed, heading) => {
      const nx = c.x + Math.sin(heading) * speed * dt, ny = c.y + Math.cos(heading) * speed * dt;
      const ok = c.kind === 'fish' ? !dry(nx, ny) && ctx.heightAt(nx, ny) < ctx.waterLevel - 0.8
        : c.kind === 'frog' && c.state === 'dive' ? true : dry(nx, ny);
      if (ok) {
        c.x = nx; c.y = ny;
      } else c.heading += Math.PI * (0.5 + Math.random() * 0.5);
    };
    switch (c.kind) {
      case 'hare': {
        if (dp < 14 && c.state !== 'flee') { c.state = 'flee'; c.timer = 3 + Math.random() * 2; c.heading = away + (Math.random() - 0.5) * 0.8; }
        if (c.state === 'flee') {
          c.hop = (c.hop || 0) + dt * 5.5;
          move(7.5, c.heading);
          c.h = Math.abs(Math.sin(c.hop * Math.PI)) * 0.45;
          if (c.timer < 0) { c.state = 'idle'; c.timer = 2 + Math.random() * 4; c.h = 0; }
        } else {
          if (c.timer < 0) { c.state = 'hop'; c.timer = 0.6; c.heading += (Math.random() - 0.5) * 2; }
          if (c.state === 'hop') { c.hop = (c.hop || 0) + dt * 3; move(1.4, c.heading);
            c.h = Math.abs(Math.sin(c.hop * Math.PI)) * 0.18;
            if (c.timer < 0) { c.state = 'idle'; c.timer = 1.5 + Math.random() * 5; c.h = 0; } }
        }
        pushOut(c, 0.3);
        break;
      }
      case 'rat': {
        if (c.timer < 0) { c.state = c.state === 'run' ? 'idle' : 'run';
          c.timer = c.state === 'run' ? 0.8 + Math.random() * 1.5 : 1 + Math.random() * 3;
          c.heading += (Math.random() - 0.5) * 2.5; }
        if (dp < 5) { c.state = 'run'; c.heading = away; c.timer = 1; }
        if (c.state === 'run') move(dp < 5 ? 4.2 : 2.2, c.heading);
        pushOut(c, 0.15);
        c.h = 0;
        break;
      }
      case 'frog': {
        if (dp < 4 && !c.gone) {   // dive: hop toward water, ring, vanish
          c.state = 'dive'; c.heading = away; c.timer = 0.5;
        }
        if (c.state === 'dive') {
          move(2.5, c.heading); c.h = Math.sin((0.5 - c.timer) / 0.5 * Math.PI) * 0.2;
          if (c.timer < 0) { c.gone = true; c.state = 'gone'; ripple(c.x, c.y); }
        } else if (c.timer < 0 && !c.gone) { c.timer = 3 + Math.random() * 6; c.heading += (Math.random() - 0.5) * 2; }
        break;
      }
      case 'crow': {
        if (c.state === 'fly') {
          c.vh += dt * 3.5; c.h += dt * (5 + c.vh); move(9, c.heading);
          if (c.h > 30) c.gone = true;   // out of sight over the roofs, not parked in the sky
        } else {
          if (dp < 7) { c.state = 'fly'; c.heading = away + (Math.random() - 0.5); c.vh = 0; }
          else if (c.timer < 0) { c.state = c.state === 'peck' ? 'walk' : 'peck';
            c.timer = 0.8 + Math.random() * 2; c.heading += (Math.random() - 0.5) * 1.5; }
          if (c.state === 'walk') move(0.6, c.heading);
          pushOut(c, 0.15);
          c.h = 0;
        }
        break;
      }
      case 'fish': {
        if (c.state !== 'jump') {
          move(0.9, c.heading + Math.sin(t * 0.3 + c.seed) * 0.5);
          if (c.timer < 0) { c.state = 'jump'; c.jt = 0; c.timer = 0; ripple(c.x, c.y); }
        } else {
          c.jt += dt / 0.9;
          move(2.2, c.heading);
          c.h = Math.sin(Math.min(1, c.jt) * Math.PI) * 0.9;
          if (c.jt >= 1) { c.state = 'swim'; c.timer = 4 + Math.random() * 9; c.h = 0; ripple(c.x, c.y); }
        }
        break;
      }
    }
  }

  function writeCritter(c, idx, wingIdx, t) {
    const im = mesh[c.kind];
    let y;
    if (c.kind === 'fish') {
      if (c.state !== 'jump') return idx;   // under the surface, unseen
      y = ctx.waterLevel - 0.1 + c.h;
      e.set(-Math.cos(Math.min(1, c.jt) * Math.PI) * 0.9, -c.heading + Math.PI, 0, 'YXZ');
    } else {
      y = seat(c.x, c.y) + (c.h || 0);
      const peck = c.kind === 'crow' && c.state === 'peck' ? Math.max(0, Math.sin(t * 9 + c.seed)) * 0.5 : 0;
      e.set(peck, -c.heading + Math.PI, 0, 'YXZ');
    }
    q.setFromEuler(e);
    v.set(c.x, y, -c.y);
    const sc = c.kind === 'crow' ? 1.25 : 1;
    s3.set(sc, sc, sc);
    m4.compose(v, q, s3);
    im.setMatrixAt(idx[c.kind]++, m4);
    if (c.kind === 'crow') {
      const flying = c.state === 'fly';
      const flap = flying ? Math.sin(t * 22 + c.seed) * 0.9 : 0;
      for (const side of [-1, 1]) {
        e.set(0, -c.heading + Math.PI, side * (flying ? flap : 1.35), 'YXZ'); q.setFromEuler(e);
        v.set(c.x, y + 0.19 * sc, -c.y);
        s3.set(side * sc * (flying ? 1 : 0.5), sc, sc);
        m4.compose(v, q, s3);
        mesh.wing.setMatrixAt(wingIdx.n++, m4);
      }
    }
    return idx;
  }

  function update(dt, t, player) {
    stream(player.x, player.y);
    lavaMat.uniforms.uTime.value = t;
    lights.forEach((l, i) => { l.intensity = 12 + 4 * Math.sin(t * 3.1 + i) * Math.sin(t * 1.3); });
    // embers
    for (let i = 0; i < EMB; i++) {
      emb.life[i] -= dt;
      if (emb.life[i] <= 0) { respawnEmber(i); continue; }
      const j = i * 3;
      emb.vel[j] += Math.sin(t * 2 + i) * dt * 0.6;
      emb.pos[j] += emb.vel[j] * dt; emb.pos[j + 1] += emb.vel[j + 1] * dt; emb.pos[j + 2] += emb.vel[j + 2] * dt;
      emb.vel[j + 1] *= 1 - dt * 0.35;
      emb.alpha[i] = Math.min(1, emb.life[i] * 0.8) * (0.6 + 0.4 * Math.sin(t * 17 + i));
    }
    if (embPoints) for (const a of ['position', 'aColor', 'aSize', 'aAlpha'])
      embPoints.geometry.getAttribute(a).needsUpdate = true;

    // wisps
    let wi = 0;
    const idx = { hare: 0, crow: 0, rat: 0, frog: 0, fish: 0 }, wingIdx = { n: 0 };
    let nc = 0;
    for (const cell of live.values()) {
      for (const w of cell.wisps) {
        if (wi >= WMAX) break;
        const tt = t * w.speed + w.phase;
        let tx = w.ax + Math.sin(tt * 0.37) * w.range + Math.sin(tt * 1.1) * 1.2;
        let ty = w.ay + Math.cos(tt * 0.29) * w.range + Math.cos(tt * 0.9) * 1.2;
        const dp = Math.hypot(w.x - player.x, w.y - player.y);
        if (dp < 12 && dp > 3.5) { tx += (player.x - w.x) * 0.35; ty += (player.y - w.y) * 0.35; } // curious
        if (dp < 3.5) { tx = w.x + (w.x - player.x) * 2; ty = w.y + (w.y - player.y) * 2; }        // shy
        w.x += (tx - w.x) * Math.min(1, dt * 1.2);
        w.y += (ty - w.y) * Math.min(1, dt * 1.2);
        if (colliders) { const [rx, ry] = colliders.resolve(w.x, w.y, 0.4); w.x = rx; w.y = ry; }
        const g = Math.max(seat(w.x, w.y), ctx.waterLevel);
        const [h0, h1] = AMBIENT.wispHover;
        const th = g + h0 + (h1 - h0) * (0.5 + 0.5 * Math.sin(tt * 0.8));
        w.h += (th - w.h) * Math.min(1, dt * 2);
        if (Math.abs(w.h - th) > 4) w.h = th;                     // never left hanging after a cliff
        w.trail.unshift([w.x, w.h, w.y]);
        if (w.trail.length > 18) w.trail.length = 18;
        const col = AMBIENT.palette[w.colour];
        const pulse = 0.65 + 0.35 * Math.sin(t * 2.3 + w.phase);
        const fade = 1 - Math.min(1, Math.max(0, (dp - AMBIENT.radius + 40) / 40));
        const emit = (k, p, size, alpha) => {
          const o = wi * PER + k;
          wp.pos[o * 3] = p[0]; wp.pos[o * 3 + 1] = p[1]; wp.pos[o * 3 + 2] = -p[2];
          wp.col[o * 3] = col[0]; wp.col[o * 3 + 1] = col[1]; wp.col[o * 3 + 2] = col[2];
          wp.size[o] = size; wp.alpha[o] = alpha * fade;
        };
        emit(0, w.trail[0], 0.16, pulse);                 // core
        emit(1, w.trail[0], 0.9, 0.22 * pulse);           // halo
        for (let k = 0; k < 3; k++) {
          const tp = w.trail[Math.min(w.trail.length - 1, 4 + k * 5)];
          emit(2 + k, tp, 0.1 - k * 0.02, (0.45 - k * 0.12) * pulse);
        }
        wi++;
      }
      for (const c of cell.critters) {
        if (c.gone || nc >= CMAX) continue;
        updateCritter(c, dt, t, player);
        if (c.gone) continue;
        writeCritter(c, idx, wingIdx, t);
        nc++;
      }
    }
    for (let i = wi * PER; i < WMAX * PER; i++) wp.alpha[i] = 0;
    for (const a of ['position', 'aColor', 'aSize', 'aAlpha']) wg.getAttribute(a).needsUpdate = true;
    for (const k of Object.keys(idx)) { mesh[k].count = idx[k]; mesh[k].instanceMatrix.needsUpdate = true; }
    mesh.wing.count = wingIdx.n; mesh.wing.instanceMatrix.needsUpdate = true;
    counts.wisps = wi; counts.critters = nc;
    for (const r of rings) {
      if (r.t >= 1) { r.m.visible = false; continue; }
      r.t += dt / 1.6;
      const sc = 0.2 + r.t * 1.6;
      r.m.scale.set(sc, sc, sc);
      r.m.material.opacity = 0.5 * (1 - r.t);
    }
  }

  return { group, update, counts, pointMaterials,
    debug: { live, critters: () => [...live.values()].flatMap(c => c.critters) } };
}

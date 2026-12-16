// Wayside: points of interest in the empty country between towns.
// Bethesda rule of thumb: something worth walking to every couple of
// hundred metres. Camps, cairn shrines, wrecked carts and watchfires
// stream in 120 m cells around the player, about one in five open
// cells. Each one is settled on the ground and must pass the same
// clash gate as the faction quarters (clash.js), so nothing lands in
// a wall, in water or hanging off a slope.
//
// Built from rounded parts (many-sided cylinders, ellipsoid stones,
// draped cloth): no boxes, no 90-degree corners.

import * as THREE from 'three';
import { surfaceMaterial, glowMaterial } from './materials.js?v=26';
import { settle, checkPlacements, footprint } from './clash.js?v=1';

export const WAYSIDE = Object.freeze({
  cell: 120, radius: 480, chance: 0.36,
  kinds: ['camp', 'shrine', 'wreck', 'watchfire'],
  size: { camp: [7, 7], shrine: [3, 3], wreck: [6, 4], watchfire: [3, 3] },
});
const fract = v => v - Math.floor(v);
const ch = (cx, cy, k) => fract(Math.sin(cx * 91.7 + cy * 247.3 + k * 33.1) * 43758.5453);

// Pure plan for one cell (testable headless). env: heightAt,
// waterLevel, nearColliders(x, y, r).
export function planWayside(cx, cy, env, attempt = 0) {
  if (ch(cx, cy, 1) > WAYSIDE.chance) return null;
  const C = WAYSIDE.cell, a = attempt * 17;
  const x = cx * C + 20 + ch(cx, cy, 2 + a) * (C - 40), y = cy * C + 20 + ch(cx, cy, 3 + a) * (C - 40);
  const walls = env.nearColliders(x, y, 30).filter(c => c.tag !== 'tree' && c.tag !== 'piece');
  if (walls.length > 1) return null;                       // country, not town
  if (env.heightAt(x, y) < env.waterLevel + 0.5) return null;
  const kind = WAYSIDE.kinds[Math.floor(ch(cx, cy, 4) * WAYSIDE.kinds.length)];
  const [w, d] = WAYSIDE.size[kind];
  return { id: `wayside:${kind}:${cx},${cy}`, kind, x, y, w, d, yaw: ch(cx, cy, 5) * Math.PI * 2 };
}

// ---- parts ----
const cyl = (r0, r1, h, seg = 14) => new THREE.CylinderGeometry(r0, r1, h, seg, 1);
const stone = (rx, ry, rz) => { const g = new THREE.SphereGeometry(1, 12, 8); g.scale(rx, ry, rz); return g; };
function part(geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

function buildKind(kind, seed) {
  const g = new THREE.Group();
  const wood = surfaceMaterial('rotting_wood', { vertexColors: false });
  const bark = surfaceMaterial('dead_bark', { vertexColors: false });
  const rock = surfaceMaterial('moss_stone', { vertexColors: false });
  const iron = surfaceMaterial('heavy_rust', { vertexColors: false });
  const cloth = new THREE.MeshStandardMaterial({ color: 0x6b5a40, roughness: 1, envMapIntensity: 0.3 });
  const ember = glowMaterial('ember'), flame = glowMaterial('rushlight');
  const r = k => fract(Math.sin(seed * 12.9 + k * 78.2) * 43758.5);
  if (kind === 'camp') {
    for (let i = 0; i < 8; i++) {                      // fire ring
      const a = i / 8 * Math.PI * 2;
      g.add(part(stone(0.22 + r(i) * 0.08, 0.14, 0.18), rock, Math.cos(a) * 0.75, 0.08, Math.sin(a) * 0.75, 0, a));
    }
    g.add(part(new THREE.CircleGeometry(0.55, 20), ember, 0, 0.04, 0, -Math.PI / 2));
    for (let i = 0; i < 3; i++) g.add(part(cyl(0.06, 0.08, 1.0, 8), bark, Math.cos(i * 2.1) * 0.2, 0.25, Math.sin(i * 2.1) * 0.2, 0.9, i * 2.1, 0));
    for (let i = 0; i < 3; i++) {                      // log seats
      const a = 0.6 + i * 2.0 + r(10 + i) * 0.5;
      g.add(part(cyl(0.2, 0.22, 1.7, 14), bark, Math.cos(a) * 2.2, 0.2, Math.sin(a) * 2.2, 0, -a, Math.PI / 2));
    }
    const roll = stone(0.32, 0.14, 0.9);                // bedroll
    g.add(part(roll, cloth, -2.4, 0.12, 1.6, 0, 0.4, 0));
    // lean-to: two poles and a sagging cloth
    g.add(part(cyl(0.04, 0.05, 2.2, 8), wood, 1.8, 1.0, -2.2, 0, 0, 0.35));
    g.add(part(cyl(0.04, 0.05, 2.2, 8), wood, 3.4, 1.0, -2.2, 0, 0, 0.35));
    const sheet = new THREE.PlaneGeometry(1.9, 2.3, 8, 8);
    const sp = sheet.attributes.position;
    for (let i = 0; i < sp.count; i++) sp.setZ(i, Math.sin((sp.getX(i) / 1.9 + 0.5) * Math.PI) * 0.18);
    sheet.computeVertexNormals();
    const cl = part(sheet, new THREE.MeshStandardMaterial({ color: 0x5a4e3a, roughness: 1, side: THREE.DoubleSide }),
      2.6, 0.95, -1.5, -1.0, 0, 0);
    g.add(cl);
  } else if (kind === 'shrine') {
    let y = 0;
    [[0.6, 0.3], [0.45, 0.26], [0.33, 0.22], [0.22, 0.18]].forEach(([rr, hh], i) => {
      g.add(part(stone(rr, hh, rr * 0.85), rock, (r(i) - 0.5) * 0.1, y + hh * 0.8, (r(i + 4) - 0.5) * 0.1, 0, r(i + 8) * 3));
      y += hh * 1.45;
    });
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + 0.4;
      const cx = Math.cos(a) * 0.85, cz = Math.sin(a) * 0.85;
      g.add(part(cyl(0.035, 0.04, 0.16 + r(20 + i) * 0.1, 10), new THREE.MeshStandardMaterial({ color: 0xc8bc9a, roughness: 0.7 }), cx, 0.1, cz));
      g.add(part(new THREE.ConeGeometry(0.025, 0.08, 8), flame, cx, 0.26 + r(20 + i) * 0.05, cz));
    }
    const strip = new THREE.PlaneGeometry(0.18, 0.9, 1, 6);
    g.add(part(strip, new THREE.MeshStandardMaterial({ color: 0x7a2e24, roughness: 1, side: THREE.DoubleSide }), 0.15, y - 0.2, 0.2, 0.2, 0.5, 0.15));
  } else if (kind === 'wreck') {
    const bed = new THREE.CylinderGeometry(0.75, 0.75, 2.6, 16, 1, false, 0, Math.PI);  // a rounded cart bed, split open
    g.add(part(bed, wood, 0, 0.55, 0, 0, 0, Math.PI / 2 + 0.25));
    g.add(part(new THREE.TorusGeometry(0.55, 0.07, 8, 20), wood, 1.0, 0.6, 0.75, 0, 0, 0.2));        // leaning wheel
    g.add(part(new THREE.TorusGeometry(0.55, 0.07, 8, 20), wood, -1.6, 0.07, -0.9, -Math.PI / 2, 0, 0)); // fallen wheel
    g.add(part(cyl(0.06, 0.06, 2.4, 10), wood, -0.4, 0.1, 1.3, 0, 0.6, Math.PI / 2));                 // snapped shaft
    for (let i = 0; i < 4; i++)
      g.add(part(stone(0.3, 0.22, 0.38), cloth, -1.2 + r(30 + i) * 2.2, 0.2, -1.0 + r(34 + i) * 0.6, 0, r(38 + i) * 3, 0.2));
  } else if (kind === 'watchfire') {
    for (let i = 0; i < 3; i++)
      g.add(part(cyl(0.05, 0.07, 3.0, 10), iron, Math.cos(i * 2.094) * 0.45, 1.4, Math.sin(i * 2.094) * 0.45,
        Math.sin(i * 2.094) * 0.3, 0, -Math.cos(i * 2.094) * 0.3));
    g.add(part(cyl(0.55, 0.32, 0.45, 18), iron, 0, 2.85, 0));
    g.add(part(new THREE.CircleGeometry(0.5, 20), ember, 0, 3.08, 0, -Math.PI / 2));
    for (let i = 0; i < 5; i++) g.add(part(stone(0.25, 0.16, 0.22), rock, Math.cos(i * 1.3) * 1.1, 0.1, Math.sin(i * 1.3) * 1.1));
  }
  return g;
}

export function buildWayside(ctx, { colliders } = {}) {
  const group = new THREE.Group();
  group.name = 'wayside';
  const env = { heightAt: ctx.heightAt, waterLevel: ctx.waterLevel,
    nearColliders: (x, y, r) => colliders ? colliders.near(x, y, r) : [] };
  const live = new Map();       // key -> group | null (rejected)
  const decided = new Map();    // key -> placement | null, remembered for the session
  const report = [];
  let last = null;
  const counts = { live: 0, rejected: 0 };

  function update(player) {
    const C = WAYSIDE.cell, pcx = Math.floor(player.x / C), pcy = Math.floor(player.y / C);
    const key0 = pcx + ',' + pcy;
    if (key0 === last) return;
    last = key0;
    const R = Math.ceil(WAYSIDE.radius / C), want = new Set();
    for (let dx = -R; dx <= R; dx++) for (let dy = -R; dy <= R; dy++) {
      const cx = pcx + dx, cy = pcy + dy, k = cx + ',' + cy;
      if (Math.hypot((cx + 0.5) * C - player.x, (cy + 0.5) * C - player.y) > WAYSIDE.radius) continue;
      want.add(k);
      if (live.has(k)) continue;
      if (!decided.has(k)) {
        // Up to six spots per cell, first one that passes the gate.
        let placed = null, lastViolations = [];
        for (let attempt = 0; attempt < 6 && !placed; attempt++) {
          const plan = planWayside(cx, cy, env, attempt);
          if (!plan) { if (attempt === 0 && ch(cx, cy, 1) > WAYSIDE.chance) break; continue; }
          const s = settle(plan, ctx.heightAt);
          const gate = checkPlacements([s], { colliders, waterLevel: ctx.waterLevel });
          if (gate.passed.length) {
            placed = s;
            if (colliders && (plan.kind === 'wreck' || plan.kind === 'watchfire')) {
              const i = colliders.add(footprint({ ...s, w: s.w * 0.6, d: s.d * 0.6 }), 1.5, s.base);
              if (i >= 0) colliders.colliders[i].tag = 'piece';
            }
          } else lastViolations = gate.violations;
        }
        if (!placed && lastViolations.length) { report.push(...lastViolations); counts.rejected++; }
        decided.set(k, placed);
      }
      const p = decided.get(k);
      if (!p) { live.set(k, null); continue; }
      const obj = buildKind(p.kind, cx * 7 + cy * 13);
      obj.position.set(p.x, p.base, -p.y);
      obj.rotation.y = -p.yaw;
      obj.userData.surface = 'wayside:' + p.kind;
      // Seat every part on the ground under it, not on the site's
      // lowest corner (on a slope that buried the uphill half).
      obj.updateMatrixWorld(true);
      const wpos = new THREE.Vector3();
      for (const c of obj.children) {
        c.getWorldPosition(wpos);
        c.position.y += ctx.heightAt(wpos.x, -wpos.z) - p.base;
      }
      group.add(obj);
      live.set(k, obj);
    }
    for (const [k, obj] of live) if (!want.has(k)) {
      if (obj) { group.remove(obj); obj.traverse(o => o.geometry && o.geometry.dispose()); }
      live.delete(k);
    }
    counts.live = [...live.values()].filter(Boolean).length;
  }
  return { group, update, counts, report };
}

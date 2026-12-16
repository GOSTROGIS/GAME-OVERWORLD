// Asset props from the HOLLOW-MARCH-ASSETS funnel, placed at
// trade doors and instanced per model. Lean by design: a curated
// catalogue of small reskinned GLBs (bytes from the funnel
// manifest), loaded lazily after boot, one InstancedMesh per
// model part, culled by distance in main.js. If the funnel is
// unreachable the town simply has no props — nothing blocks.
//
// GLB materials carry extras.surface naming a textures-funnel
// surface; those are swapped for propSurfaceMaterial (maps at
// repeat 1, matching the box-projected UVs). Unmapped materials
// keep their reskinned base colour.

import * as THREE from 'three';
import { hash2, SURFACES } from './surfaces.js?v=51';
import { propSurfaceMaterial } from './materials.js?v=33';

export const ASSETS_BASE = 'https://gostrogis.github.io/HOLLOW-MARCH-ASSETS/';

// slug -> manifest bytes. Curated for street scale and payload:
// benches, kegs, pallets, drums, pipe and cable at the works,
// bollards and lamps at civic doors, split-rail at stables.
export const PROP_CATALOG = {
  'bench-slat': 13464, 'bench-stone': 2012, 'bollard-fluted': 17796,
  'keg-stack': 45092, 'pallet': 18352, 'drum-205': 40956,
  'pipe-stack-600': 40772, 'cable-drum': 23592, 'glulam-beam': 10528,
  'dumpster-6yd': 33948, 'light-acorn-4-5m': 36940,
  'fence-splitrail': 15900, 'retwall-timber': 4956,
  'concrete-pipe-1800': 13248, 'muck-skip-rail': 57160,
};

const TRADE_PROPS = {
  inn: ['keg-stack', 'bench-slat'], tavern: ['keg-stack', 'bench-slat', 'drum-205'],
  eatery: ['bench-slat', 'keg-stack'], bakery: ['pallet', 'bench-slat'],
  market: ['pallet', 'keg-stack', 'bench-stone', 'bollard-fluted'],
  smith: ['pipe-stack-600', 'cable-drum', 'drum-205', 'muck-skip-rail'],
  wainwright: ['glulam-beam', 'cable-drum', 'pallet'],
  healer: ['bench-slat'], apothecary: ['bench-stone'],
  stable: ['fence-splitrail', 'pallet'], mill: ['cable-drum', 'pallet', 'glulam-beam'],
  warehouse: ['pallet', 'drum-205', 'dumpster-6yd'],
  temple: ['bench-stone', 'light-acorn-4-5m'], mourner: ['bench-stone'],
  scribe: ['bench-slat'], guildhall: ['bollard-fluted', 'bench-stone', 'light-acorn-4-5m'],
  bathhouse: ['bench-slat', 'drum-205'], theatre: ['bollard-fluted', 'bench-stone'],
  civic: ['bollard-fluted', 'light-acorn-4-5m'], historic: ['bench-stone'],
  other: ['bench-slat', 'drum-205'],
};

// Deterministic placement plan: props beside trade doors in the
// town core, thinned so a street does not become a warehouse.
export function planProps({ spawns = [], centre = [0, 0], radius = 850,
                            cap = 120, yaw = null } = {}) {
  const placements = [];
  // Opening street cluster, guaranteed in the first frame
  // (spawn audit found one prop in the cone): kegs, pallets,
  // drums, benches, a lamp, split-rail along the way ahead.
  if (yaw !== null) {
    const fwd = [Math.sin(yaw), Math.cos(yaw)];
    const rgt = [Math.cos(yaw), -Math.sin(yaw)];
    const cluster = [
      ['keg-stack', 12, -4.8], ['pallet', 16, 4.6], ['drum-205', 19, -5.0],
      ['bench-slat', 22, 4.4], ['light-acorn-4-5m', 25, -4.6],
      ['keg-stack', 28, 5.0], ['fence-splitrail', 32, -5.4],
      ['dumpster-6yd', 36, 5.6], ['pipe-stack-600', 40, -5.8],
      ['bench-stone', 13, 5.2],
    ];
    cluster.forEach(([slug, d, lat], i) => placements.push({
      slug, trade: 'opening',
      x: centre[0] + fwd[0] * d + rgt[0] * lat,
      y: centre[1] + fwd[1] * d + rgt[1] * lat,
      ry: hash2(centre[0] + i, centre[1], 157) * Math.PI * 2,
      scale: 1,
    }));
  }
  const perSlug = {};
  const trades = spawns
    .filter(s => (s.kind === 'trade' || s.kind === 'civic')
      && Math.hypot(s.p[0] - centre[0], s.p[1] - centre[1]) <= radius)
    .sort((a, b) => Math.hypot(a.p[0] - centre[0], a.p[1] - centre[1])
                  - Math.hypot(b.p[0] - centre[0], b.p[1] - centre[1]));
  for (const s of trades) {
    if (placements.length >= cap) break;
    const set = TRADE_PROPS[s.trade] || TRADE_PROPS.other;
    const count = hash2(s.p[0], s.p[1], 151) < 0.45 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const slug = set[Math.floor(hash2(s.p[0] + i * 7, s.p[1], 152) * set.length) % set.length];
      if ((perSlug[slug] = (perSlug[slug] || 0) + 1) > 22) continue;
      const a = hash2(s.p[0], s.p[1] + i * 3, 153) * Math.PI * 2;
      const d = 2.4 + hash2(s.p[0] + i, s.p[1], 154) * 2.4;
      placements.push({
        slug, trade: s.trade,
        x: s.p[0] + Math.cos(a) * d, y: s.p[1] + Math.sin(a) * d,
        ry: hash2(s.p[0], s.p[1], 155 + i) * Math.PI * 2,
        scale: 0.9 + hash2(s.p[0] + i, s.p[1] + i, 156) * 0.25,
      });
    }
  }
  // A few heavy pieces where the under-roads surface: concrete
  // pipe lengths and timber retaining at the town edge.
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2 + 0.4;
    placements.push({
      slug: i % 2 ? 'concrete-pipe-1800' : 'retwall-timber', trade: 'works',
      x: centre[0] + Math.cos(a) * (180 + i * 37),
      y: centre[1] + Math.sin(a) * (180 + i * 37),
      ry: a + 1.2, scale: 1,
    });
  }
  return placements;
}

export async function loadProps(placements, { heightAt, waterLevel }) {
  const group = new THREE.Group();
  const status = { loaded: [], failed: [], placements: placements.length };
  let GLTFLoader;
  try {
    ({ GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'));
  } catch {
    status.failed.push('loader');
    return { group, status };
  }
  const loader = new GLTFLoader();
  const bySlug = new Map();
  for (const p of placements) {
    if (!bySlug.has(p.slug)) bySlug.set(p.slug, []);
    bySlug.get(p.slug).push(p);
  }
  const m = new THREE.Matrix4(), pm = new THREE.Matrix4(),
        q = new THREE.Quaternion(), e = new THREE.Euler(),
        v = new THREE.Vector3(), s = new THREE.Vector3();
  await Promise.all([...bySlug.entries()].map(async ([slug, list]) => {
    try {
      const gltf = await loader.loadAsync(ASSETS_BASE + 'models/' + slug + '.glb');
      gltf.scene.updateMatrixWorld(true);
      const centre = [list.reduce((a, p) => a + p.x, 0) / list.length,
                      list.reduce((a, p) => a + p.y, 0) / list.length];
      gltf.scene.traverse(obj => {
        if (!obj.isMesh) return;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        const mapped = mats.map(mat => {
          const surface = mat.userData?.surface
            || (mat.name || '').split(':')[0];
          return SURFACES[surface] ? propSurfaceMaterial(surface) : mat;
        });
        const inst = new THREE.InstancedMesh(obj.geometry,
          Array.isArray(obj.material) ? mapped : mapped[0], list.length);
        list.forEach((p, i) => {
          e.set(0, p.ry, 0); q.setFromEuler(e);
          // settled base from the clash gate when present (gravity: lowest
          // ground under the footprint), else the old centre sample
          v.set(p.x, Number.isFinite(p.base) ? p.base : Math.max(heightAt(p.x, p.y), waterLevel + 0.1), -p.y);
          s.set(p.scale, p.scale, p.scale);
          pm.compose(v, q, s);
          m.multiplyMatrices(pm, obj.matrixWorld);
          inst.setMatrixAt(i, m);
        });
        inst.castShadow = true;
        inst.receiveShadow = true;
        inst.frustumCulled = false;
        inst.userData.centre = centre;
        inst.userData.slug = slug;
        group.add(inst);
      });
      status.loaded.push(slug);
    } catch {
      status.failed.push(slug);
    }
  }));
  return { group, status };
}

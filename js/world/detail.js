// Detail density: every square metre near the player dressed —
// stones laid in clusters and edges, debris, twigs, cracks,
// puddles, dead tufts, moss, leaf litter; forest undergrowth
// (ferns, bushes, saplings, logs, stumps, mushrooms, light
// shafts, falling leaves); street polish (curb stones, stepping
// stones, fences, signposts, drains, door clutter).
//
// One instanced mesh per kind, fixed capacities, deterministic
// per-cell scatter in rings around the player: full dressing
// inside 64 m, larger pieces to 160 m. Rebuilds are staged and
// time-sliced (a few ms per frame) as the player moves, so a
// phone never eats a whole ring in one frame. Placement is
// context-aware: nothing inside buildings or water, pebbles and
// cracks on the roadway, tufts at the edges, undergrowth where
// the trees stand, fences and curbs along real road segments.

import * as THREE from 'three';
import { surfaceMaterial, softDiscTexture, addSway as sway } from './materials.js?v=28';
import { hash2, patchNoise } from './surfaces.js?v=24';
import { roundedBox, softCylinder, welded } from './shapes.js?v=1';
import { sedgeGeometry, swardGeometry, fireweedGeometry, dockGeometry, thistleGeometry,
  brambleGeometry, bonecapGeometry } from './flora.js?v=4';
import { pointInPolygon } from './collision.js';

const NEAR_R = 64, MID_R = 160, CELL = 4, MID_CELL = 8;
const ROAD_HALF = { motorway: 4.5, trunk: 4, primary: 3.5, secondary: 3,
  tertiary: 2.75, residential: 2.5, unclassified: 2, living_street: 2,
  track: 1.3, path: 0.85 };

// kind -> [geometry factory, material factory, capacity]
function jittered(geo0, amt, seed) {
  // Weld first: every corner moves as one, so the rock stays closed
  // and shades smooth instead of splitting into flat gem facets.
  const geo = welded(geo0);
  const p = geo.getAttribute('position');
  if (!p) return geo;
  for (let i = 0; i < p.count; i++) {
    const x = p.array[i * 3], y = p.array[i * 3 + 1], z = p.array[i * 3 + 2];
    const h = hash2(Math.round(x * 97) + seed, Math.round(z * 89) - seed, 7);
    const s = 1 + (h - 0.5) * amt;
    p.array[i * 3] = x * s; p.array[i * 3 + 2] = z * (2 - s);
    p.array[i * 3 + 1] = y * (1 + (hash2(Math.round(x * 83) - seed, Math.round(y * 79) + seed, 8) - 0.5) * amt * 0.6);
  }
  geo.computeVertexNormals();
  return geo;
}
const std = (color, opts = {}) => new THREE.MeshStandardMaterial({
  color, roughness: 1, flatShading: false, envMapIntensity: 0.3, ...opts });
// Growth is lit from both sides the same way (its normals lean up),
// so a blade seen from behind is not a black sliver: the double-side
// normal flip is taken out, the shared wind sway kept.
const floraMat = (amp, rough = 0.88) => {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true,
    roughness: rough, side: THREE.DoubleSide, envMapIntensity: 0.3 });
  if (amp) sway(m, amp);
  const swayCompile = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    if (amp) swayCompile(sh, r);
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\n  normal *= faceDirection;\n#endif');
  };
  m.customProgramCacheKey = () => 'flora' + amp;
  return m;
};
const flatDisc = () => {
  const g = new THREE.CircleGeometry(0.5, 9);
  g.rotateX(-Math.PI / 2);
  return g;
};
// Footprint radius per unit scale of the solid kinds (KINDS geometry).
// Flat decals and grass are absent: they follow the ground at their centre.
const FOOTPRINT = { pebble: 0.1, stone: 0.34, boulder: 1.0, log: 0.5, stump: 0.38,
  bush: 0.55, clutter: 0.35 };
const KINDS = {
  pebble: [() => jittered(new THREE.IcosahedronGeometry(0.10, 1), 0.5, 11),
    () => surfaceMaterial('ruined_stone', { vertexColors: false, ao: false }), 7200],
  stone: [() => jittered(new THREE.IcosahedronGeometry(0.34, 2), 0.45, 23),
    () => surfaceMaterial('ruined_stone', { vertexColors: false, ao: false }), 1000],
  boulder: [() => jittered(new THREE.IcosahedronGeometry(1, 2), 0.42, 37),
    () => surfaceMaterial('moss_stone', { vertexColors: false, ao: false }), 300],
  twig: [() => new THREE.CylinderGeometry(0.016, 0.03, 1, 4).rotateZ(Math.PI / 2),
    () => surfaceMaterial('dead_bark', { vertexColors: false, ao: false }), 1700],
  tuft: [() => new THREE.ConeGeometry(0.20, 0.55, 5).translate(0, 0.24, 0),
    () => sway(std(0xffffff), 0.10), 5600],
  fern: [() => new THREE.ConeGeometry(0.42, 0.6, 6).translate(0, 0.26, 0),
    () => sway(std(0xffffff), 0.07), 1800],
  bush: [() => jittered(new THREE.IcosahedronGeometry(0.55, 2), 0.4, 41)
      .scale(1, 0.72, 1).translate(0, 0.34, 0),
    () => sway(std(0xffffff), 0.035), 1500],
  sapTrunk: [() => new THREE.CylinderGeometry(0.05, 0.09, 1.6, 5).translate(0, 0.8, 0),
    () => surfaceMaterial('bark', { vertexColors: false, ao: false }), 560],
  sapCanopy: [() => new THREE.ConeGeometry(0.75, 2.6, 6).translate(0, 2.6, 0),
    () => sway(std(0xffffff), 0.05), 560],
  log: [() => softCylinder(0.24, 0.19, 1, 12, 0.05)
      .rotateZ(Math.PI / 2).translate(0, 0.17, 0),
    () => surfaceMaterial('rotting_wood', { vertexColors: false, ao: false }), 360],
  stump: [() => softCylinder(0.38, 0.30, 0.55, 14, 0.06).translate(0, 0.26, 0),
    () => surfaceMaterial('dead_bark', { vertexColors: false, ao: false }), 360],
  mushroom: [() => new THREE.ConeGeometry(0.11, 0.16, 6).translate(0, 0.13, 0),
    () => std(0xffffff, { roughness: 0.7 }), 760],
  litter: [flatDisc, () => std(0xffffff, { polygonOffset: true,
    polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), 2600],
  moss: [flatDisc, () => std(0xffffff, { polygonOffset: true,
    polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), 1900],
  puddle: [flatDisc, () => std(0x1c2b24, { roughness: 0.06, metalness: 0.05,
    envMapIntensity: 1.25, polygonOffset: true,
    polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 460],
  crack: [() => new THREE.PlaneGeometry(1, 0.07).rotateX(-Math.PI / 2),
    () => std(0x14100c, { polygonOffset: true,
      polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 950],
  curb: [() => roundedBox(0.85, 0.20, 0.30, 0.04).translate(0, 0.08, 0),
    () => surfaceMaterial('worn_stone', { vertexColors: false, ao: false }), 1700],
  stepping: [() => softCylinder(0.5, 0.42, 0.13, 14, 0.04),
    () => surfaceMaterial('worn_stone', { vertexColors: false, ao: false }), 760],
  fencePost: [() => roundedBox(0.11, 1.05, 0.11, 0.025).translate(0, 0.5, 0),
    () => surfaceMaterial('rotting_wood', { vertexColors: false, ao: false }), 950],
  fenceRail: [() => roundedBox(1, 0.09, 0.05, 0.015),
    () => surfaceMaterial('rotting_wood', { vertexColors: false, ao: false }), 950],
  signPost: [() => softCylinder(0.07, 0.05, 2.3, 10, 0.015).translate(0, 1.15, 0),
    () => surfaceMaterial('timber_beam', { vertexColors: false, ao: false }), 130],
  signBoard: [() => roundedBox(0.95, 0.26, 0.05, 0.018),
    () => surfaceMaterial('timber_planks', { vertexColors: false, ao: false }), 260],
  drain: [() => roundedBox(0.8, 0.06, 0.5, 0.02),
    () => std(0x10131a, { roughness: 0.55, metalness: 0.45 }), 320],
  clutter: [() => softCylinder(0.34, 0.30, 0.85, 16, 0.05).translate(0, 0.42, 0),
    () => surfaceMaterial('rotting_wood', { vertexColors: false, ao: false }), 560],
  // Ground growth (flora.js): colour baked in the vertices, tinted
  // per instance, double-sided, swaying with the shared wind.
  sedge: [() => sedgeGeometry(3), () => floraMat(0.09), 15000],
  sward: [() => swardGeometry(5), () => floraMat(0.12), 30000],
  fireweed: [() => fireweedGeometry(false, 7), () => floraMat(0.05), 1400],
  fireweedDead: [() => fireweedGeometry(true, 9), () => floraMat(0.05), 1400],
  dock: [() => dockGeometry(11), () => floraMat(0.04), 1000],
  thistle: [() => thistleGeometry(17), () => floraMat(0.05), 1200],
  bramble: [() => brambleGeometry(23), () => floraMat(0.015), 520],
  bonecap: [() => bonecapGeometry(29), () => floraMat(0, 0.6), 1100],
  ashDisc: [flatDisc, () => std(0xffffff, { polygonOffset: true,
    polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), 700],
  shaft: [() => new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0),
    () => new THREE.MeshBasicMaterial({ map: softDiscTexture(),
      color: 0xd8e8b0, transparent: true, opacity: 0.075,
      blending: THREE.AdditiveBlending, depthWrite: false,
      side: THREE.DoubleSide, fog: false }), 48],
};

// Deterministic per-cell RNG (mulberry32 over a hashed seed).
function rng(cx, cy, salt) {
  let a = (Math.imul(cx, 374761393) + Math.imul(cy, 668265263)
    + Math.imul(salt, 974634211)) >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Restraint pass (2026-12-15 review: "way too intense and messy").
// Kinds that read as toys or paper at street distance are off;
// the rest are thinned so the ground reads as one surface with a
// few deliberate things on it. 1 = as authored, 0 = never placed.
const CALM = {
  tuft: 0, fern: 0, sapTrunk: 0, sapCanopy: 0, mushroom: 0,
  litter: 0, moss: 0, stepping: 0, shaft: 0,
  pebble: 0, stone: 0, boulder: 0, curb: 0, twig: 0, crack: 0,
  puddle: 0, bush: 0, log: 0.4, stump: 0.4, clutter: 0.35,
  signPost: 0.5, signBoard: 0.5, drain: 0.6,
};

export function buildDetail(ctx, sections, { touch = false, colliders = null } = {}) {
  const group = new THREE.Group();
  const density = touch ? 0.72 : 1;
  const meshes = {};
  for (const [kind, [geoFn, matFn, cap]] of Object.entries(KINDS)) {
    const mesh = new THREE.InstancedMesh(geoFn(), matFn(),
      Math.ceil(cap * density));
    mesh.count = 0;
    mesh.frustumCulled = false;
    mesh.receiveShadow = kind !== 'shaft';
    mesh.castShadow = ['boulder', 'bush', 'log', 'stump', 'fencePost',
      'signPost', 'clutter', 'sapCanopy', 'fireweed', 'fireweedDead', 'dock',
      'thistle', 'bramble'].includes(kind);
    if (kind === 'shaft') mesh.renderOrder = 5;
    mesh.userData.kind = kind;
    meshes[kind] = mesh;
    group.add(mesh);
  }

  // ---- spatial indexes over the baked sections ----
  const grid = (cell) => new Map();
  const put = (map, cell, x, y, v) => {
    const k = Math.floor(x / cell) + ',' + Math.floor(y / cell);
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(v);
  };
  const buildingGrid = grid(), roadGrid = grid(), treeGrid = grid(),
        spawnGrid = grid();
  const indexBuilding = b => {
    if (!b.p || b.p.length < 3) return;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const [x, y] of b.p) {
      x0 = Math.min(x0, x); x1 = Math.max(x1, x);
      y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    const rec = { p: b.p, x0: x0 - 0.5, y0: y0 - 0.5, x1: x1 + 0.5, y1: y1 + 0.5 };
    for (let gx = Math.floor(rec.x0 / 32); gx <= Math.floor(rec.x1 / 32); gx++)
      for (let gy = Math.floor(rec.y0 / 32); gy <= Math.floor(rec.y1 / 32); gy++)
        put(buildingGrid, 32, gx * 32, gy * 32, rec);
  };
  let segId = 0;
  const indexRoad = road => {
    const half = ROAD_HALF[road.c] ?? 2;
    for (let i = 0; i + 1 < road.p.length; i++) {
      const a = road.p[i], b = road.p[i + 1];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len < 1) continue;
      const rec = { a, b, len, half, c: road.c, id: segId++,
        ux: (b[0] - a[0]) / len, uy: (b[1] - a[1]) / len };
      const x0 = Math.min(a[0], b[0]) - 9, x1 = Math.max(a[0], b[0]) + 9;
      const y0 = Math.min(a[1], b[1]) - 9, y1 = Math.max(a[1], b[1]) + 9;
      for (let gx = Math.floor(x0 / 32); gx <= Math.floor(x1 / 32); gx++)
        for (let gy = Math.floor(y0 / 32); gy <= Math.floor(y1 / 32); gy++)
          put(roadGrid, 32, gx * 32, gy * 32, rec);
    }
  };
  const indexAll = (buildings, roads) => {
    (buildings || []).forEach(indexBuilding);
    (roads || []).forEach(indexRoad);
  };
  indexAll(sections[1], sections[2]);
  for (const t of sections[11] || []) put(treeGrid, 16, t.p[0], t.p[1], t);
  for (const s of sections[10] || []) put(spawnGrid, 32, s.p[0], s.p[1], s);

  const cellList = (map, cell, x, y) =>
    map.get(Math.floor(x / cell) + ',' + Math.floor(y / cell)) || [];
  function inBuilding(x, y) {
    for (const b of cellList(buildingGrid, 32, x, y)) {
      if (x < b.x0 || x > b.x1 || y < b.y0 || y > b.y1) continue;
      let inside = false;
      const p = b.p;
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
        const [xi, yi] = p[i], [xj, yj] = p[j];
        if ((yi > y) !== (yj > y)
          && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
      }
      if (inside) return true;
    }
    return false;
  }
  function roadAt(x, y) {
    let best = null;
    for (const s of cellList(roadGrid, 32, x, y)) {
      const t = Math.max(0, Math.min(s.len,
        (x - s.a[0]) * s.ux + (y - s.a[1]) * s.uy));
      const dx = x - (s.a[0] + s.ux * t), dy = y - (s.a[1] + s.uy * t);
      const d = Math.hypot(dx, dy);
      if (!best || d < best.d) best = { d, half: s.half, c: s.c };
    }
    return best;
  }
  function treesNear(x, y, r) {
    let n = 0, nearest = null, nd = 1e9;
    const c = Math.floor(r / 16) + 1;
    const gx = Math.floor(x / 16), gy = Math.floor(y / 16);
    for (let i = gx - c; i <= gx + c; i++)
      for (let j = gy - c; j <= gy + c; j++)
        for (const t of treeGrid.get(i + ',' + j) || []) {
          const d = Math.hypot(t.p[0] - x, t.p[1] - y);
          if (d < r) { n++; if (d < nd) { nd = d; nearest = t; } }
        }
    return { n, nearest, nd };
  }

  // ---- placement planning ----
  const C = {
    stone: [0.62, 0.60, 0.55], mossStone: [0.45, 0.52, 0.40],
    tuftDead: [0.42, 0.38, 0.22], tuftLive: [0.24, 0.36, 0.18],
    fern: [0.16, 0.32, 0.16], bush: [0.20, 0.30, 0.16],
    bushDead: [0.36, 0.30, 0.20], litter: [0.30, 0.22, 0.13],
    litterPale: [0.45, 0.36, 0.20], moss: [0.22, 0.38, 0.20],
    mushroom: [0.72, 0.62, 0.48], mushroomRed: [0.55, 0.20, 0.14],
    wood: [0.55, 0.48, 0.40],
  };
  const vary = (base, r, amt = 0.25) => {
    const m = 1 + (r() - 0.5) * 2 * amt;
    return [base[0] * m, base[1] * m, base[2] * m];
  };

  function planCell(lists, cx, cy, cellSize, band) {
    const r = rng(cx, cy, band === 0 ? 31 : 47);
    const x0 = cx * cellSize, y0 = cy * cellSize;
    const px = x0 + cellSize / 2, py = y0 + cellSize / 2;
    const hC = ctx.heightAt(px, py);
    if (hC < ctx.waterLevel - 0.6) return; // open water: nothing
    const slope = Math.hypot(
      ctx.heightAt(px + 3, py) - ctx.heightAt(px - 3, py),
      ctx.heightAt(px, py + 3) - ctx.heightAt(px, py - 3)) / 6;
    const trees = treesNear(px, py, 15);
    const forest = trees.n >= 3, edge = trees.n >= 1;
    const patch = patchNoise(px, py);
    const push = (kind, x, y, o = {}) => {
      let h = ctx.heightAt(x, y);
      // Gravity: a solid piece rests on the lowest ground under its
      // footprint, so on a slope its downhill side touches the earth
      // instead of hanging in the air (the uphill side sinks in, as a
      // real stone or log beds into a bank).
      const foot = FOOTPRINT[kind];
      if (foot) {
        const rad = foot * Math.max(o.sx ?? o.s ?? 1, o.sz ?? o.s ?? 1) * 0.85;
        for (let i = 0; i < 6; i++) {
          const a = i / 6 * Math.PI * 2;
          h = Math.min(h, ctx.heightAt(x + Math.cos(a) * rad, y + Math.sin(a) * rad));
        }
      }
      if (h < ctx.waterLevel - 0.35 && kind !== 'pebble') return;
      lists[kind].push({ x, y, h: h + (o.lift ?? 0), yaw: o.yaw ?? r() * 6.283,
        sx: o.sx ?? o.s ?? 1, sy: o.sy ?? o.s ?? 1, sz: o.sz ?? o.s ?? 1,
        tx: o.tx ?? 0, tz: o.tz ?? 0, col: o.col || null });
    };
    const at = () => [x0 + r() * cellSize, y0 + r() * cellSize];
    const clear = (x, y) => !inBuilding(x, y);
    const n = (base) => Math.max(0, Math.round(base * density
      * (band === 0 ? 1 : 0.55) * (0.6 + r() * 0.8)));

    // Pebble clusters: laid stones gather, they do not sprinkle
    // uniformly. One or two cluster hearts per cell.
    const clusters = band === 0 ? 2 : 1;
    for (let k = 0; k < clusters; k++) {
      const [ccx, ccy] = at();
      if (!clear(ccx, ccy)) continue;
      const cnt = n(band === 0 ? 3 : 2.4);
      for (let i = 0; i < cnt; i++) {
        const a = r() * 6.283, d = Math.pow(r(), 1.6) * cellSize * 0.55;
        const x = ccx + Math.cos(a) * d, y = ccy + Math.sin(a) * d;
        if (!clear(x, y)) continue;
        const s = 0.5 + Math.pow(r(), 2) * 2.2;
        push('pebble', x, y, { s, sy: s * (0.45 + r() * 0.4),
          col: vary(r() < 0.3 ? C.mossStone : C.stone, r) });
      }
    }
    // Context at cell centre decides the dressing mix; individual
    // pieces re-check building/road so edges stay honest.
    const road = roadAt(px, py);
    const onRoad = road && road.d < road.half;
    const roadEdge = road && road.d < road.half + 2.6;
    const shore = hC < ctx.waterLevel + 0.8;

    if (band === 0) {
      // Ground skin: litter, moss, cracks, puddles — no bare m².
      for (let i = 0, c = n(forest ? 4 : 2.4); i < c; i++) {
        const [x, y] = at(); if (!clear(x, y)) continue;
        push('litter', x, y, { lift: 0.03 + r() * 0.03,
          sx: 1.2 + r() * 2.6, sz: 1 + r() * 2.2,
          col: vary(r() < 0.4 ? C.litterPale : C.litter, r, 0.35) });
      }
      for (let i = 0, c = n(forest || shore ? 3 : 1.6); i < c; i++) {
        const [x, y] = at(); if (!clear(x, y)) continue;
        push('moss', x, y, { lift: 0.035 + r() * 0.03,
          sx: 0.9 + r() * 2.0, sz: 0.8 + r() * 1.7, col: vary(C.moss, r, 0.4) });
      }
      if (slope < 0.35 && r() < (onRoad ? 0.34 : 0.16)) {
        const [x, y] = at();
        if (clear(x, y)) push('puddle', x, y, { lift: 0.045,
          sx: 1.4 + r() * 3.2, sz: 1 + r() * 2.4 });
      }
      for (let i = 0, c = n(onRoad ? 1.6 : 0.8); i < c; i++) {
        const [x, y] = at(); if (!clear(x, y)) continue;
        push('crack', x, y, { lift: 0.05, sx: 0.7 + r() * 2.2, sz: 1 });
      }
      // Tufts: dead-heavy, live where the patch noise is kind.
      if (!onRoad) for (let i = 0, c = n(forest ? 4 : 5.5); i < c; i++) {
        const [x, y] = at(); if (!clear(x, y)) continue;
        const rd = roadAt(x, y);
        if (rd && rd.d < rd.half - 0.2) continue;
        const live = patch > 0.45 && r() < 0.55;
        const s = 0.7 + r() * 1.5;
        push('tuft', x, y, { s, sy: s * (0.8 + r() * 0.9),
          col: vary(live ? C.tuftLive : C.tuftDead, r, 0.35) });
      }
      for (let i = 0, c = n(1.6); i < c; i++) {
        const [x, y] = at(); if (!clear(x, y)) continue;
        push('twig', x, y, { lift: 0.05, sx: 0.5 + r() * 1.3,
          col: vary(C.wood, r) });
      }
      if (r() < 0.42) { // a laid stone or two
        const [x, y] = at();
        if (clear(x, y)) { const s = 0.6 + r() * 1.5;
          push('stone', x, y, { s, sy: s * (0.55 + r() * 0.5),
            col: vary(r() < 0.4 ? C.mossStone : C.stone, r) }); }
      }
      if (r() < 0.05 + slope * 0.22) { // boulder, likelier on slopes
        const [x, y] = at();
        if (clear(x, y) && !onRoad) { const s = 0.5 + r() * 1.3;
          push('boulder', x, y, { s, sy: s * (0.6 + r() * 0.6),
            lift: -0.15 * s, col: vary(C.mossStone, r) }); }
      }
    } else {
      // Mid ring: bigger silhouettes only.
      for (let i = 0, c = n(3); i < c; i++) {
        const [x, y] = at(); if (!clear(x, y) || onRoad) continue;
        const s = 1.6 + r() * 2.2;
        push('tuft', x, y, { s, col: vary(C.tuftDead, r, 0.35) });
      }
      if (r() < 0.3) { const [x, y] = at();
        if (clear(x, y)) push('stone', x, y, { s: 1.2 + r() * 2,
          col: vary(C.stone, r) }); }
      if (r() < 0.10 + slope * 0.25) { const [x, y] = at();
        if (clear(x, y)) push('boulder', x, y, { s: 0.8 + r() * 1.8,
          lift: -0.2, col: vary(C.mossStone, r) }); }
    }

    // Growth and death (flora.js). Whose ground this is decides what
    // grows: burn-colonising fireweed round the kilns, blood-dock,
    // thistle and black bramble in the Pit, frost-bleached sedge and
    // pale fungus by the Vigil, sickly sedge and dock round the
    // hospice. Open country gets a mix, and now and then a withered
    // ring: a disc of ash-dead grass edged with bonecaps.
    if (!onRoad && slope < 0.8 && !shore) growth(lists, r, band, px, py, cellSize, x0, y0, patch, forest, edge, push);

    // Forest undergrowth: layered, alive, rotting.
    if (edge) {
      const ferns = n(band === 0 ? (forest ? 6 : 3) : 2);
      for (let i = 0; i < ferns; i++) {
        const [x, y] = at(); if (!clear(x, y)) continue;
        const s = 0.7 + r() * 1.4;
        push('fern', x, y, { s, col: vary(C.fern, r, 0.4) });
      }
      for (let i = 0, c = n(forest ? 2.4 : 1.6); i < c; i++) {
        const [x, y] = at(); if (!clear(x, y)) continue;
        const s = 0.7 + r() * 1.6;
        push('bush', x, y, { s, sy: s * (0.75 + r() * 0.6),
          col: vary(r() < 0.3 ? C.bushDead : C.bush, r, 0.35) });
      }
      if (r() < (forest ? 0.5 : 0.34)) { // sapling at the edge light
        const [x, y] = at();
        if (clear(x, y)) {
          const s = 0.6 + r() * 1.1, yaw = r() * 6.283;
          push('sapTrunk', x, y, { s, yaw, col: vary(C.wood, r) });
          push('sapCanopy', x, y, { s, yaw,
            col: vary(r() < 0.25 ? C.bushDead : C.bush, r, 0.35) });
        }
      }
      if (band === 0 && r() < 0.30) { // fallen log
        const [x, y] = at();
        if (clear(x, y)) push('log', x, y, { sx: 2.2 + r() * 3.4,
          sy: 0.8 + r() * 0.9, sz: 0.8 + r() * 0.9,
          col: vary(C.wood, r, 0.3) });
      }
      if (band === 0 && r() < 0.26) { // stump, mushrooms at its foot
        const [x, y] = at();
        if (clear(x, y)) {
          push('stump', x, y, { s: 0.8 + r() * 1.1, col: vary(C.wood, r) });
          for (let i = 0, c = n(4); i < c; i++) {
            const a = r() * 6.283, d = 0.4 + r() * 0.9;
            push('mushroom', x + Math.cos(a) * d, y + Math.sin(a) * d,
              { s: 0.7 + r() * 1.6,
                col: vary(r() < 0.3 ? C.mushroomRed : C.mushroom, r, 0.3) });
          }
        }
      }
      if (band === 0 && forest && r() < 0.4) { // light shaft
        const t = trees.nearest;
        if (t) push('shaft', t.p[0] + (r() - 0.5) * 6, t.p[1] + (r() - 0.5) * 6,
          { lift: 0.4, sx: 2 + r() * 3, sy: 11 + r() * 7, sz: 1,
            tx: 0.42, yaw: r() * 6.283 });
      }
    } else if (band === 0 && r() < 0.16) {
      // Lone bush in open country — hedgerow remnant.
      const [x, y] = at();
      if (clear(x, y)) push('bush', x, y, { s: 0.9 + r() * 1.4,
        col: vary(C.bushDead, r, 0.35) });
    }
    // Door clutter near trade spawns.
    if (band === 0) for (const s of cellList(spawnGrid, 32, px, py)) {
      if (Math.hypot(s.p[0] - px, s.p[1] - py) > 14) continue;
      if (hash2(cx, cy, 61) < 0.5) continue;
      const a = r() * 6.283, d = 2.5 + r() * 5;
      const x = s.p[0] + Math.cos(a) * d, y = s.p[1] + Math.sin(a) * d;
      if (clear(x, y)) push('clutter', x, y, { s: 0.8 + r() * 0.7,
        col: vary(C.wood, r, 0.35) });
    }
    void roadEdge;
  }

  // Street polish along real segments inside the near ring.
  function planStreets(lists, cx0, cy0) {
    const seen = new Set();
    const R = NEAR_R + 12;
    for (let gx = Math.floor((cx0 - R) / 32); gx <= Math.floor((cx0 + R) / 32); gx++)
      for (let gy = Math.floor((cy0 - R) / 32); gy <= Math.floor((cy0 + R) / 32); gy++)
        for (const s of roadGrid.get(gx + ',' + gy) || []) {
          if (seen.has(s.id)) continue;
          seen.add(s.id);
          const mx = (s.a[0] + s.b[0]) / 2, my = (s.a[1] + s.b[1]) / 2;
          if (Math.hypot(mx - cx0, my - cy0) > R + s.len / 2) continue;
          const r = rng(Math.round(s.a[0]), Math.round(s.a[1]), 71);
          const nx = -s.uy, ny = s.ux;
          const yaw = Math.atan2(s.uy, s.ux);
          const putAt = (kind, t, lat, o = {}) => {
            const x = s.a[0] + s.ux * t + nx * lat;
            const y = s.a[1] + s.uy * t + ny * lat;
            if (Math.hypot(x - cx0, y - cy0) > NEAR_R + 6) return false;
            if (inBuilding(x, y)) return false;
            const h = ctx.heightAt(x, y);
            if (h < ctx.waterLevel + 0.1) return false;
            lists[kind].push({ x, y, h: h + (o.lift ?? 0),
              yaw: o.yaw ?? yaw, sx: o.sx ?? o.s ?? 1,
              sy: o.sy ?? o.s ?? 1, sz: o.sz ?? o.s ?? 1,
              tx: o.tx ?? 0, tz: o.tz ?? 0, col: o.col || null });
            return true;
          };
          const paved = s.c !== 'track' && s.c !== 'path';
          // Curb stones: laid edge, gaps where ruin took them.
          if (paved) for (const side of [-1, 1])
            for (let t = 1; t < s.len; t += 2.3) {
              if (hash2(Math.round(s.a[0] + s.ux * t), side * 13, 73) < 0.28)
                continue;
              putAt('curb', t, side * (s.half + 0.35),
                { s: 0.85 + r() * 0.4, yaw: yaw + (r() - 0.5) * 0.14,
                  tz: (r() - 0.5) * 0.12, col: vary(C.stone, r, 0.3) });
            }
          // Stepping stones across the mud.
          if (hash2(s.id, 7, 79) < 0.75)
            for (let t = 6 + r() * 8; t < s.len; t += 13 + r() * 9)
              for (let k = -1; k <= 1; k++)
                putAt('stepping', t + (r() - 0.5) * 0.8,
                  k * s.half * 0.62 + (r() - 0.5) * 0.5,
                  { lift: 0.10, s: 0.8 + r() * 0.7,
                    col: vary(C.stone, r, 0.3) });
          // Drains at the gutter line.
          if (paved) for (let t = 9; t < s.len; t += 17 + r() * 8)
            putAt('drain', t, (r() < 0.5 ? -1 : 1) * (s.half + 0.15),
              { lift: 0.09 });
          // Fence run on one side, leaning, rails sagging between
          // posts — gardens and yards behind it, ruin in front.
          if (s.c === 'residential' || s.c === 'living_street'
              || s.c === 'track' || s.c === 'unclassified') {
            if (hash2(s.id, 11, 83) < 0.42) {
              const side = hash2(s.id, 12, 84) < 0.5 ? -1 : 1;
              const lat = side * (s.half + 1.5);
              let prev = null;
              for (let t = 0.5; t < s.len; t += 2.4) {
                if (hash2(Math.round(t * 3), s.id, 85) < 0.12) { prev = null; continue; }
                putAt('fencePost', t, lat, { yaw: yaw + (r() - 0.5) * 0.3,
                  tx: (r() - 0.5) * 0.16, tz: (r() - 0.5) * 0.16,
                  col: vary(C.wood, r, 0.35) });
                if (prev !== null)
                  for (const lift of [0.38, 0.78])
                    putAt('fenceRail', (t + prev) / 2, lat,
                      { lift, sx: t - prev, yaw,
                        tz: (r() - 0.5) * 0.05, col: vary(C.wood, r, 0.35) });
                prev = t;
              }
            }
          }
          // Signposts where roads meet the eye: ends and
          // intervals along long segments.
          for (let t = 4 + hash2(s.id, 18, 90) * 30; t < s.len; t += 52) {
            if (hash2(s.id, Math.round(t), 89) >= 0.42) continue;
            const lat = (hash2(s.id, 19, 91) < 0.5 ? -1 : 1) * (s.half + 0.9);
            if (!putAt('signPost', t, lat, { col: vary(C.wood, r) })) continue;
            const x = s.a[0] + s.ux * t + nx * lat;
            const y = s.a[1] + s.uy * t + ny * lat;
            const h = ctx.heightAt(x, y);
            for (let k = 0; k < 2; k++)
              lists.signBoard.push({ x, y, h: h + 1.95 - k * 0.42,
                yaw: yaw + (k ? 1.2 : 0.25) + (r() - 0.5) * 0.4,
                sx: 1, sy: 1, sz: 1, tx: 0, tz: (r() - 0.5) * 0.18,
                col: vary(C.wood, r, 0.3) });
          }
        }
  }

  // ---- growth ----
  const SEDGE = {
    // instance tints over the baked blade colours (base dark, tip light)
    country: [[0.62, 0.60, 0.52], [0.54, 0.56, 0.44], [0.70, 0.64, 0.54]],
    cinder_compact: [[0.56, 0.54, 0.50], [0.66, 0.62, 0.56], [0.46, 0.44, 0.40]],
    ninth_hour: [[0.46, 0.34, 0.30], [0.38, 0.30, 0.30], [0.54, 0.40, 0.32]],
    cinder_vigil: [[0.78, 0.80, 0.80], [0.70, 0.74, 0.76], [0.84, 0.84, 0.82]],
    brass_ward: [[0.64, 0.66, 0.42], [0.58, 0.62, 0.38], [0.70, 0.66, 0.46]],
  };
  const MIX = {           // chance per near cell: fireweed, dock, thistle, bramble, bonecap
    country: [0.10, 0.06, 0.08, 0.04, 0.03],
    cinder_compact: [0.30, 0.04, 0.05, 0.03, 0.02],
    ninth_hour: [0.04, 0.20, 0.14, 0.14, 0.04],
    cinder_vigil: [0.08, 0.03, 0.06, 0.03, 0.12],
    brass_ward: [0.06, 0.12, 0.05, 0.03, 0.08],
  };
  const mul2 = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
  const blocked = (x, y) => {
    if (inBuilding(x, y)) return true;
    const rd = roadAt(x, y);
    if (rd && rd.d < rd.half + 0.4) return true;
    if (colliders) for (const c of colliders.near(x, y, 1.2))
      if (c.tag !== 'tree' && pointInPolygon(x, y, c.poly)) return true;
    return false;
  };
  function growth(lists, r, band, px, py, cs, x0, y0, patch, forest, edge, push) {
    const zone = (ctx.factionAt && ctx.factionAt(px, py)) || 'country';
    const tints = SEDGE[zone] || SEDGE.country, mix = MIX[zone] || MIX.country;
    const at = () => [x0 + r() * cs, y0 + r() * cs];
    const tint = (base, amt = 0.18) => {
      const m = 1 + (r() - 0.5) * 2 * amt;
      return [base[0] * m, base[1] * m, base[2] * m];
    };
    // sedge: drifts, thick where the patch noise says the ground is
    // kind, thin and scattered where it is not
    const sedgeN = Math.round((band === 0 ? 8 + patch * 10 : 3 + patch * 4)
      * density * (forest ? 0.4 : 1) * (0.7 + r() * 0.6));
    // grass grows in drifts: most tussocks gather round a few hearts,
    // the rest stray between them
    const hearts = [at(), at()];
    for (let i = 0; i < sedgeN; i++) {
      let x, y;
      if (r() < 0.7) {
        const [hx, hy] = hearts[i & 1], a = r() * 6.283, d = Math.pow(r(), 0.7) * cs * 0.45;
        x = hx + Math.cos(a) * d; y = hy + Math.sin(a) * d;
      } else [x, y] = at();
      if (blocked(x, y)) continue;
      const s = (band === 0 ? 0.7 : 1.0) + r() * 0.5;
      push('sedge', x, y, { s, sy: s * (0.6 + r() * 0.5),
        col: tint(tints[Math.floor(r() * tints.length)]) });
    }
    // sward: the turf itself, a carpet over the near ground with bald,
    // ash-killed patches where the noise runs low
    if (band === 0) {
      const swN = Math.round((patch < 0.18 ? 6 : 22 + patch * 26) * density * (forest ? 0.3 : 1));
      for (let i = 0; i < swN; i++) {
        const [x, y] = at(); if (blocked(x, y)) continue;
        const s = 0.8 + r() * 0.7;
        push('sward', x, y, { s, sy: s * (0.7 + r() * 0.6),
          col: tint(mul2(tints[Math.floor(r() * tints.length)], 0.92)) });
      }
    }
    const [pFire, pDock, pThistle, pBramble, pCap] = mix;
    const scale = band === 0 ? 1 : 0.5;
    if (!forest && r() < pFire * scale) {     // a stand, not a single stalk
      const [cx, cy] = at(), dead = zone === 'cinder_vigil' || r() < 0.35;
      for (let i = 0, c = 3 + Math.floor(r() * 6); i < c; i++) {
        const x = cx + (r() - 0.5) * 3, y = cy + (r() - 0.5) * 3;
        if (blocked(x, y)) continue;
        const s = 0.8 + r() * 0.5;
        push(dead || r() < 0.2 ? 'fireweedDead' : 'fireweed', x, y, { s, col: tint([1, 1, 1], 0.12) });
      }
    }
    if (r() < pDock * scale) {
      const [x, y] = at();
      if (!blocked(x, y)) push('dock', x, y, { s: 0.8 + r() * 0.6, col: tint([1, 1, 1], 0.15) });
    }
    if (r() < pThistle * scale) {
      const [cx, cy] = at();
      for (let i = 0, c = 1 + Math.floor(r() * 4); i < c; i++) {
        const x = cx + (r() - 0.5) * 2.4, y = cy + (r() - 0.5) * 2.4;
        if (!blocked(x, y)) push('thistle', x, y, { s: 0.8 + r() * 0.5, col: tint([1, 1, 1], 0.15) });
      }
    }
    if (band === 0 && r() < pBramble * (edge ? 2 : 1)) {
      const [x, y] = at();
      if (!blocked(x, y)) push('bramble', x, y, { s: 0.8 + r() * 0.7, col: tint([1, 1, 1], 0.1) });
    }
    if (band === 0 && r() < pCap) {
      const [x, y] = at();
      if (!blocked(x, y)) push('bonecap', x, y, { s: 0.9 + r() * 0.8, col: tint([1, 1, 1], 0.08) });
    }
    // A withered ring: grass dead in a circle, fungus round its rim.
    if (band === 0 && !forest && r() < (zone === 'country' ? 0.012 : 0.02)) {
      const [cx, cy] = at(), rad = 1.4 + r() * 1.6;
      if (!blocked(cx, cy)) {
        push('ashDisc', cx, cy, { lift: 0.04, sx: rad * 2.1, sz: rad * 2.1, col: [0.16, 0.15, 0.14] });
        const k = Math.round(rad * 6);
        for (let i = 0; i < k; i++) {
          const a = i / k * Math.PI * 2 + r() * 0.2, d = rad * (0.95 + r() * 0.12);
          const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
          if (!blocked(x, y)) push('bonecap', x, y, { s: 0.6 + r() * 0.5, col: tint([1, 1, 1], 0.06) });
        }
        for (let i = 0; i < 5; i++) {
          const a = r() * Math.PI * 2, d = r() * rad * 0.8;
          push('sedge', cx + Math.cos(a) * d, cy + Math.sin(a) * d,
            { s: 0.7 + r() * 0.5, sy: 0.5, col: [0.30, 0.28, 0.26] });
        }
      }
    }
  }

  // ---- commit staged lists into instanced meshes ----
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(),
        _e = new THREE.Euler(), _v = new THREE.Vector3(),
        _s = new THREE.Vector3(), _c = new THREE.Color();
  const counts = {};
  function commit(lists) {
    let total = 0;
    for (const [kind, mesh] of Object.entries(meshes)) {
      const list = lists[kind] || [];
      const cap = mesh.instanceMatrix.count
        ?? KINDS[kind][2];
      const n = Math.min(list.length,
        Math.ceil(KINDS[kind][2] * density * (CALM[kind] ?? 1)));
      void cap;
      for (let i = 0; i < n; i++) {
        const p = list[i];
        _e.set(p.tx, p.yaw, p.tz); _q.setFromEuler(_e);
        _v.set(p.x, p.h, -p.y);
        _s.set(p.sx, p.sy, p.sz);
        _m.compose(_v, _q, _s);
        mesh.setMatrixAt(i, _m);
        if (p.col) { _c.setRGB(p.col[0], p.col[1], p.col[2]); mesh.setColorAt(i, _c); }
        else mesh.setColorAt(i, _c.setRGB(1, 1, 1));
      }
      mesh.count = n;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      counts[kind] = n;
      total += n;
    }
    counts.total = total;
    return total;
  }
  const emptyLists = () => Object.fromEntries(
    Object.keys(KINDS).map(k => [k, []]));

  // Staged rebuild: cell queue drained a few ms per frame.
  let job = null, centre = null;
  function startJob(px, py) {
    const cells = [];
    const c0 = Math.floor((px - NEAR_R) / CELL), c1 = Math.floor((px + NEAR_R) / CELL);
    const r0 = Math.floor((py - NEAR_R) / CELL), r1 = Math.floor((py + NEAR_R) / CELL);
    for (let cx = c0; cx <= c1; cx++) for (let cy = r0; cy <= r1; cy++) {
      const mx = (cx + 0.5) * CELL, my = (cy + 0.5) * CELL;
      if (Math.hypot(mx - px, my - py) < NEAR_R + CELL) cells.push([cx, cy, CELL, 0]);
    }
    const m0 = Math.floor((px - MID_R) / MID_CELL), m1 = Math.floor((px + MID_R) / MID_CELL);
    const n0 = Math.floor((py - MID_R) / MID_CELL), n1 = Math.floor((py + MID_R) / MID_CELL);
    for (let cx = m0; cx <= m1; cx++) for (let cy = n0; cy <= n1; cy++) {
      const mx = (cx + 0.5) * MID_CELL, my = (cy + 0.5) * MID_CELL;
      const d = Math.hypot(mx - px, my - py);
      if (d >= NEAR_R - MID_CELL && d < MID_R) cells.push([cx, cy, MID_CELL, 1]);
    }
    // Nearest cells first so the ground underfoot dresses first.
    cells.sort((a, b) =>
      Math.hypot((a[0] + 0.5) * a[2] - px, (a[1] + 0.5) * a[2] - py)
      - Math.hypot((b[0] + 0.5) * b[2] - px, (b[1] + 0.5) * b[2] - py));
    job = { cells, i: 0, lists: emptyLists(), px, py, streets: false };
    centre = [px, py];
  }
  function drainJob(budgetMs, partial = false) {
    if (!job) return true;
    const t0 = performance.now();
    while (job.i < job.cells.length) {
      const [cx, cy, size, band] = job.cells[job.i++];
      planCell(job.lists, cx, cy, size, band);
      if ((job.i & 31) === 0 && performance.now() - t0 > budgetMs) {
        // Nearest cells dress first; commit what exists so the
        // ground underfoot is never bare while the ring fills.
        if (partial) commit(job.lists);
        return false;
      }
    }
    if (!job.streets) { planStreets(job.lists, job.px, job.py); job.streets = true; }
    commit(job.lists);
    job = null;
    return true;
  }

  // Falling leaves: removed (Dec 2026). A cloud up to 18 m high
  // wrapped around the player, trees or not, read as dark specks
  // floating in the sky over every town. Wisps and small creatures
  // (ambient.js) carry the motion now.
  const LEAVES = 0;
  const leafPos = new Float32Array(LEAVES * 3);
  const leafSeed = new Float32Array(LEAVES * 2);
  const lr = rng(5, 9, 97);
  for (let i = 0; i < LEAVES; i++) {
    leafPos.set([(lr() - 0.5) * 90, lr() * 18, (lr() - 0.5) * 90], i * 3);
    leafSeed.set([lr() * 10, 0.35 + lr() * 0.8], i * 2);
  }
  const leafGeo = new THREE.BufferGeometry();
  leafGeo.setAttribute('position', new THREE.Float32BufferAttribute(leafPos, 3));
  const leaves = new THREE.Points(leafGeo, new THREE.PointsMaterial({
    color: 0x6a5a30, size: 0.16, sizeAttenuation: true,
    map: softDiscTexture(), transparent: true, opacity: 0.85,
    alphaTest: 0.01, depthWrite: false }));
  leaves.frustumCulled = false;

  let lastPlan = null;
  return {
    group, counts,
    get plan() { return lastPlan; },
    // Synchronous full build at spawn: opening frame dressed.
    buildAt(px, py) {
      startJob(px, py);
      const lists = job.lists;
      // ~70 ms of nearest-first dressing before first frame;
      // the rest of the ring fills in time-sliced via update.
      if (drainJob(70, true)) lastPlan = lists;
      return counts;
    },
    addData(pack) { indexAll(pack.buildings, pack.roads); centre = null; },
    update(dt, t, player) {
      if (!centre || Math.hypot(player.x - centre[0], player.y - centre[1]) > 11)
        startJob(player.x, player.y);
      if (job) { const lists = job.lists; if (drainJob(4, true)) lastPlan = lists; }
      // Leaves fall and wrap around the player.
      const gy = Math.max(ctx.heightAt(player.x, player.y), ctx.waterLevel);
      leaves.position.set(player.x, gy, -player.y);
      for (let i = 0; i < LEAVES; i++) {
        const j = i * 3, ph = leafSeed[i * 2], fall = leafSeed[i * 2 + 1];
        leafPos[j + 1] -= dt * fall;
        leafPos[j] += Math.sin(t * 1.4 + ph) * dt * 0.9 + dt * 0.55;
        leafPos[j + 2] += Math.cos(t * 1.1 + ph) * dt * 0.7;
        if (leafPos[j + 1] < 0.1) leafPos[j + 1] = 14 + (ph % 5);
        if (leafPos[j] > 45) leafPos[j] -= 90;
        if (leafPos[j] < -45) leafPos[j] += 90;
        if (leafPos[j + 2] > 45) leafPos[j + 2] -= 90;
        if (leafPos[j + 2] < -45) leafPos[j + 2] += 90;
      }
      leafGeo.getAttribute('position').needsUpdate = true;
    },
  };
}

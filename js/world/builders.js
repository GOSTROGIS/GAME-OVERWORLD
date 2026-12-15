// Scene systems that turn format-4 sections into renderable chunk
// geometry. One builder per system; each takes the features bucketed
// into one 500 m chunk and returns a THREE object (or null).
// True scale throughout: 1 unit = 1 metre, east +X, up +Y, south +Z
// (skeleton y-north maps to -Z). No map exaggeration — this is the
// walkable world, not the atlas.
//
// Materials come from materials.js (shared PBR surfaces, vertex-
// colour fallback until textures land). Geometry is bucketed by
// surface within the chunk, so a chunk of houses is a handful of
// draw calls, never one material per building. UVs are baked in
// fallback tiles (metres / surfaces.js tiling); see materials.js
// for how index.json tiling corrections ride on texture.repeat.
// Vertex colours are light tints over the diffuse maps, except
// terrain, where colour is the full fallback albedo and aTint is
// the multiplier (the splat shader mixes per layer).

import * as THREE from 'three';
import earcut from 'earcut';
import {
  surfaceMaterial, terrainMaterial, waterMaterial, canopyMaterial,
  lanternMaterial, fallbackTiling,
} from './materials.js?v=7';
import {
  pickWallSurface, pickRoofSurface, roadSurface, splatWeights,
  patchNoise, tintFromLinear, wrapUv, smoothstep, roofPlan,
} from './surfaces.js?v=5';

export const CHUNK = 500;
export const chunkKey = (x, y) => Math.floor(x / CHUNK) + ',' + Math.floor(y / CHUNK);
export function bucket(features, xy) {
  const map = new Map();
  for (const f of features) {
    const [x, y] = xy(f);
    const k = chunkKey(x, y);
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(f);
  }
  return map;
}

// Back-compat handle; everything resolves to the shared cache.
export const MATERIALS = {
  get water() { return waterMaterial(); },
  get trunk() { return surfaceMaterial('bark', { vertexColors: false }); },
  get canopy() { return canopyMaterial(); },
  get pole() { return surfaceMaterial('timber_beam', { vertexColors: false }); },
  get lantern() { return lanternMaterial(); },
};

function geometry(pos, col, uv, idx, extra = {}) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  for (const [name, attr] of Object.entries(extra))
    g.setAttribute(name, new THREE.Float32BufferAttribute(attr.data, attr.size));
  if (idx) g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Per-surface geometry buckets for one chunk system.
class Buckets {
  constructor() { this.map = new Map(); }
  get(surface) {
    if (!this.map.has(surface))
      this.map.set(surface, { pos: [], col: [], uv: [], idx: [], vi: 0 });
    return this.map.get(surface);
  }
  build({ ao = true, castShadow = false, receiveShadow = false } = {}) {
    if (!this.map.size) return null;
    const group = new THREE.Group();
    for (const [surface, b] of this.map) {
      if (!b.vi) continue;
      const mesh = new THREE.Mesh(
        geometry(b.pos, b.col, b.uv, b.idx),
        surfaceMaterial(surface, { ao }));
      mesh.castShadow = castShadow;
      mesh.receiveShadow = receiveShadow;
      mesh.frustumCulled = false;
      group.add(mesh);
    }
    return group.children.length ? group : null;
  }
}

const tintOf = (color, strength) => tintFromLinear(color.r, color.g, color.b, strength);

// ---- Terrain: near LOD (play bounds) + far LOD (whole region) ----
// Planar world-metre UVs; aSplat weights from height/slope/patch;
// aTint from territory + shore. Colour keeps the original flat
// palette so the untextured fallback is the world as it was.
export function buildTerrain(ctx, bounds, n, drop = 0) {
  const { heightAt, territory } = ctx;
  const pos = [], col = [], uv = [], splat = [], tint = [], idx = [];
  const cLow = new THREE.Color(0x5c6644), cForest = new THREE.Color(0x33482e),
        cRock = new THREE.Color(0x6e6257), cSnow = new THREE.Color(0xe6e0d2),
        cShore = new THREE.Color(0x9a8663), cBed = new THREE.Color(0x3d4a42);
  const tmp = new THREE.Color(), ground = new THREE.Color();
  const spacing = (bounds.x1 - bounds.x0) / (n - 1);
  const gradD = Math.min(40, Math.max(6, spacing * 0.5));
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const x = bounds.x0 + (bounds.x1 - bounds.x0) * c / (n - 1);
    const y = bounds.y1 - (bounds.y1 - bounds.y0) * r / (n - 1);
    const h = heightAt(x, y);
    pos.push(x, h - drop, -y);
    uv.push(x, y);
    if (h < ctx.waterLevel + 0.4) tmp.copy(cBed).lerp(cShore, 0.35);
    else if (h < ctx.waterLevel + 3) tmp.copy(cShore).lerp(cLow, (h - ctx.waterLevel) / 3);
    else if (h < 470) tmp.copy(cLow).lerp(cForest, Math.min(1, (h - 320) / 150));
    else if (h < 820) tmp.copy(cForest).lerp(cRock, (h - 470) / 350);
    else tmp.copy(cRock).lerp(cSnow, Math.min(1, (h - 820) / 260));
    // slope from the heightfield gradient
    const gx = (heightAt(x + gradD, y) - heightAt(x - gradD, y)) / (2 * gradD);
    const gy = (heightAt(x, y + gradD) - heightAt(x, y - gradD)) / (2 * gradD);
    const slope = Math.atan(Math.hypot(gx, gy));
    const w = splatWeights(h, slope, ctx.waterLevel, patchNoise(x, y));
    territory.groundAt(x, y, ground);
    // Territory hue must not wash the rock layer olive: where
    // rock dominates the fallback colour stays stone-grey.
    tmp.lerp(ground, (h < ctx.waterLevel + 1 ? 0.12 : 0.42) * (1 - w[2] * 0.85));
    col.push(tmp.r, tmp.g, tmp.b);
    splat.push(w[0], w[1], w[2], w[3]);
    // tint: territory hue, sand at the shore, dark bed, bright snow
    let [tr, tg, tb] = tintOf(ground, 0.38);
    const shore = 1 - smoothstep(ctx.waterLevel + 0.3, ctx.waterLevel + 3.2, h);
    tr += (1.08 - tr) * shore * 0.7; tg += (0.94 - tg) * shore * 0.7;
    tb += (0.72 - tb) * shore * 0.7;
    if (h < ctx.waterLevel) { const d = 0.45; tr *= d; tg *= d * 1.1; tb *= d; }
    const snowT = w[3] * 0.6;
    tr += (1.04 - tr) * snowT; tg += (1.04 - tg) * snowT; tb += (1.02 - tb) * snowT;
    tint.push(tr, tg, tb);
  }
  for (let r = 0; r < n - 1; r++) for (let c = 0; c < n - 1; c++) {
    const a = r * n + c, b = a + 1, d = a + n, e = d + 1;
    idx.push(a, d, b, b, d, e);
  }
  const mesh = new THREE.Mesh(
    geometry(pos, col, uv, idx, {
      aSplat: { data: splat, size: 4 },
      aTint: { data: tint, size: 3 },
    }),
    terrainMaterial(ctx.waterLevel));
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}

// ---- Buildings (section 1): extruded footprints, pitched roofs ----
// Walls bucket by surface (hash pick + faction accent), roofs by
// roof surface. Wall UV: u = perimeter distance, v = height above
// ground, both in fallback tiles. Pitched roofs (surfaces.js
// roofPlan): ridge along the footprint's long axis, eaves
// overhang, gable ends in the wall surface; roof UV u runs along
// the ridge and v down the slope, both in fallback tiles, so
// shingle/thatch/tin rows read at true scale from the street.
// Flat caps only for large industrial footprints, planar UV.
export function buildBuildings(ctx, buildings) {
  if (!buildings.length) return null;
  const buckets = new Buckets();
  const wallTones = [0x8a6a4a, 0x9a7a56, 0x7a5c40, 0xa8895e, 0x86755c]
    .map(h => new THREE.Color(h));
  buildings.forEach((b, bi) => {
    // Footprint winding in the baked data is mixed (OSM ways arrive
    // both ways). Normalise to CCW in (x, y-north): wall quads then
    // face outward and roof triangles face up under z = -y. Without
    // this, CW buildings show inward walls and CCW roofs shade as
    // flat black slabs (normal pointing at the ground).
    let pts = b.p; if (pts.length < 3) return;
    let signed = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      signed += p[0] * q[1] - q[0] * p[1];
    }
    if (signed < 0) pts = [...pts].reverse();
    const base = b.ground - 0.6, top = b.ground + b.height;
    const skin = ctx.territory.dominantAt(b.cx, b.cy);
    const roofHex = skin.roof[bi % skin.roof.length];
    let area2 = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      area2 += p[0] * q[1] - q[0] * p[1];
    }
    const area = Math.abs(area2) / 2;
    const wallSurface = pickWallSurface({
      cx: b.cx, cy: b.cy, area, height: b.height, motif: skin.motif });
    const roofSurface = pickRoofSurface({ cx: b.cx, cy: b.cy, area, roofHex });
    // Darken + desaturate the roof tint: the shingle diffuse is a
    // warm weathered tan and the warm skin tint over it read
    // straw-brown at street distance. Shingle goes dark grey-brown,
    // thatch keeps some warmth but drops in value.
    const roofTint = (() => {
      const t = tintOf(new THREE.Color(roofHex), 0.45);
      const lum = 0.2126 * t[0] + 0.7152 * t[1] + 0.0722 * t[2];
      const desat = roofSurface === 'roof_shingle' ? 0.55
        : roofSurface === 'thatch' ? 0.25 : 0;
      const dark = roofSurface === 'roof_shingle' ? 0.58
        : roofSurface === 'thatch' ? 0.78 : 1;
      return t.map(c => (c + (lum - c) * desat) * dark);
    })();
    const wallTone = wallTones[bi % wallTones.length].clone()
      .lerp(new THREE.Color(skin.ground), 0.18);
    // Light tint only: at 0.5 strength the tint multiplied the
    // diffuse down toward black on shadow sides.
    const wallTint = tintOf(wallTone, 0.36);

    const rb = buckets.get(roofSurface);
    const roofTile = fallbackTiling(roofSurface);
    const wb = buckets.get(wallSurface);
    const wallTile = fallbackTiling(wallSurface);
    const plan = roofPlan(pts, { area, height: b.height });
    // Eave sits below the data height (which reads as ridge-ish
    // total), ridge above it: the house keeps its stature and
    // gains a roof instead of growing a second storey of pitch.
    let eave = top, rise = 0;
    if (!plan.flat) {
      rise = plan.rise * (roofSurface === 'thatch' ? 1.15
        : roofSurface === 'roof_tin' ? 0.82 : 1);
      eave = top - Math.min(rise * 0.45, b.height * 0.28);
    }
    const quad = (bucket, corners, uvs, tint) => {
      // corners: 4 x [x, yUp, zNorth]; own vertices per quad so
      // computeVertexNormals gives flat facets, sharp ridge/eaves
      corners.forEach((c, ci) => {
        bucket.pos.push(c[0], c[1], -c[2]);
        const t = Array.isArray(tint[0]) ? tint[ci] : tint;
        bucket.col.push(t[0], t[1], t[2]);
      });
      // Tin corrugations/seams run down-slope: the source map's
      // ridges run along texture rows, so swap roof UVs for tin
      // (u along ridge becomes texture v, slope becomes texture u).
      const swap = bucket === rb && roofSurface === 'roof_tin';
      for (const t of uvs) bucket.uv.push(swap ? t[1] : t[0], swap ? t[0] : t[1]);
      bucket.idx.push(bucket.vi, bucket.vi + 1, bucket.vi + 2,
                      bucket.vi, bucket.vi + 2, bucket.vi + 3);
      bucket.vi += 4;
    };

    if (plan.flat) {
      // flat cap, textured (industrial spans)
      const roofStart = rb.vi;
      pts.forEach(p => {
        rb.pos.push(p[0], top, -p[1]);
        rb.col.push(roofTint[0], roofTint[1], roofTint[2]);
        if (roofSurface === 'roof_tin') rb.uv.push(p[1] / roofTile, p[0] / roofTile);
        else rb.uv.push(p[0] / roofTile, p[1] / roofTile);
      });
      rb.vi += pts.length;
      const flatPts = []; pts.forEach(p => flatPts.push(p[0], p[1]));
      const tris = earcut(flatPts);
      for (let t = 0; t < tris.length; t += 3)
        rb.idx.push(roofStart + tris[t], roofStart + tris[t + 1],
                    roofStart + tris[t + 2]);
    } else {
      const { ux, uy, vx, vy, aMin, aMax, bMin, bMax } = plan;
      const bMid = (bMin + bMax) / 2, over = 0.5;
      const pt = (a, b, yUp) => [ux * a + vx * b, yUp, uy * a + vy * b];
      const slopeLen = Math.hypot(plan.width / 2 + over, rise);
      const fasciaTint = roofTint.map(c => c * 0.55);
      const segs = Math.max(1, Math.ceil((plan.length + 2 * over) / 6));
      // Course rows baked into vertex tint: the slope is split
      // into shingle/thatch courses, each row's lower lip dark
      // (0.38x) rising to full tint at its head. Texture course
      // shadows alone mip away by 30 m; a value band every
      // ~0.5 m survives to 50 m+ and reads in flat light too.
      const courseLen = roofSurface === 'thatch' ? 0.73
        : roofSurface === 'roof_tin' ? 0 : 0.47;
      const rows = courseLen ? Math.max(2, Math.round(slopeLen / courseLen)) : 1;
      const lipTint = roofTint.map(c => c * 0.38);
      for (const side of [-1, 1]) {
        const bEave = side < 0 ? bMin - over : bMax + over;
        for (let s = 0; s < segs; s++) {
          const a0 = aMin - over + (plan.length + 2 * over) * s / segs;
          const a1 = aMin - over + (plan.length + 2 * over) * (s + 1) / segs;
          const u0 = wrapUv(a0 / roofTile, 64), u1 = u0 + (a1 - a0) / roofTile;
          const vEave = slopeLen / roofTile;
          // Winding: CCW seen from outside/above under z = -north.
          // side -1 slope faces -v, side +1 faces +v; the corner
          // order flips with the side so normals point out/up.
          for (let row = 0; row < rows; row++) {
            const f0 = row / rows, f1 = (row + 1) / rows; // 0 ridge, 1 eave
            const at = (a, f) => pt(a, bMid + (bEave - bMid) * f,
                                     eave + rise * (1 - f));
            const hi0 = at(a0, f0), hi1 = at(a1, f0);
            const lo0 = at(a0, f1), lo1 = at(a1, f1);
            const vHi = vEave * f0, vLo = vEave * f1;
            if (side < 0)
              quad(rb, [lo0, lo1, hi1, hi0],
                   [[u0, vLo], [u1, vLo], [u1, vHi], [u0, vHi]],
                   [lipTint, lipTint, roofTint, roofTint]);
            else
              quad(rb, [lo1, lo0, hi0, hi1],
                   [[u1, vLo], [u0, vLo], [u0, vHi], [u1, vHi]],
                   [lipTint, lipTint, roofTint, roofTint]);
          }
          const eave0 = pt(a0, bEave, eave), eave1 = pt(a1, bEave, eave);
          // fascia: the eave's thickness, read from street level
          const drop = 0.22;
          const f0 = pt(a0, bEave, eave - drop), f1 = pt(a1, bEave, eave - drop);
          if (side < 0)
            quad(rb, [f0, f1, eave1, eave0],
                 [[u0, vEave + drop / roofTile], [u1, vEave + drop / roofTile],
                  [u1, vEave], [u0, vEave]], fasciaTint);
          else
            quad(rb, [f1, f0, eave0, eave1],
                 [[u1, vEave + drop / roofTile], [u0, vEave + drop / roofTile],
                  [u0, vEave], [u1, vEave]], fasciaTint);
        }
      }
      // gable ends in the wall surface, at the footprint ends
      for (const end of [aMin, aMax]) {
        const c0 = pt(end, bMin, eave), c1 = pt(end, bMax, eave);
        const apex = pt(end, bMid, eave + rise);
        const order = end === aMin ? [c1, c0, apex] : [c0, c1, apex];
        for (const c of order) {
          wb.pos.push(c[0], c[1], -c[2]);
          wb.col.push(wallTint[0], wallTint[1], wallTint[2]);
        }
        const gu = b => b / wallTile, gv = y => (y - b.ground) / wallTile;
        const guvs = end === aMin
          ? [[gu(bMax), gv(eave)], [gu(bMin), gv(eave)], [gu(bMid), gv(eave + rise)]]
          : [[gu(bMin), gv(eave)], [gu(bMax), gv(eave)], [gu(bMid), gv(eave + rise)]];
        for (const t of guvs) wb.uv.push(t[0], t[1]);
        wb.idx.push(wb.vi, wb.vi + 1, wb.vi + 2);
        wb.vi += 3;
      }
    }

    // walls, walking the perimeter so texture runs unbroken round
    let perimeter = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      const edge = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const gb = Math.min(base, ctx.heightAt(p[0], p[1]) - 0.4);
      wb.pos.push(p[0], gb, -p[1], q[0], gb, -q[1], q[0], eave, -q[1], p[0], eave, -p[1]);
      const shade = 0.93 + 0.07 * ((i * 37 + bi) % 5) / 4;
      for (let k = 0; k < 4; k++)
        wb.col.push(wallTint[0] * shade, wallTint[1] * shade, wallTint[2] * shade);
      const u0 = wrapUv(perimeter / wallTile, 64);
      const u1 = u0 + edge / wallTile;
      const v0 = (gb - b.ground) / wallTile, v1 = (eave - b.ground) / wallTile;
      wb.uv.push(u0, v0, u1, v0, u1, v1, u0, v1);
      wb.idx.push(wb.vi, wb.vi + 1, wb.vi + 2, wb.vi, wb.vi + 2, wb.vi + 3);
      wb.vi += 4;
      perimeter += edge;
    }
  });
  return buckets.build({ castShadow: true, receiveShadow: true });
}

// ---- Roads (section 2): draped ribbons by class ----
// Surface by class; uv u across the width, v along the length in
// fallback tiles, wrapped per-quad at 64 tiles so kilometre roads
// keep small UVs with no seam.
const ROAD = {
  motorway: [9, 0x6e6257], trunk: [8, 0x77685a], primary: [7, 0x84735c],
  secondary: [6, 0x8a7a5e], tertiary: [5.5, 0x8f7f62], residential: [5, 0x97855f],
  unclassified: [4, 0x9a8763], living_street: [4, 0xa08a64],
  track: [2.6, 0xa89068], path: [1.7, 0xb09a70],
};
export function buildRoads(ctx, roads) {
  if (!roads.length) return null;
  const buckets = new Buckets();
  for (const road of roads) {
    const [width, hex] = ROAD[road.c] || ROAD.unclassified;
    const surface = roadSurface(road.c);
    const tile = fallbackTiling(surface);
    const tint = tintOf(new THREE.Color(hex), 0.45);
    const b = buckets.get(surface);
    const half = width / 2, pts = road.p;
    let along = 0;
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
      const len = Math.hypot(bx - ax, by - ay);
      if (len < 0.5) continue;
      const steps = Math.max(1, Math.ceil(len / 18));
      const nx = -(by - ay) / len * half, ny = (bx - ax) / len * half;
      for (let s = 0; s < steps; s++) {
        const t0 = s / steps, t1 = (s + 1) / steps;
        const x0 = ax + (bx - ax) * t0, y0 = ay + (by - ay) * t0;
        const x1 = ax + (bx - ax) * t1, y1 = ay + (by - ay) * t1;
        const h0 = Math.max(ctx.heightAt(x0, y0), ctx.waterLevel - 0.2) + 0.14;
        const h1 = Math.max(ctx.heightAt(x1, y1), ctx.waterLevel - 0.2) + 0.14;
        b.pos.push(x0 + nx, h0, -(y0 + ny), x0 - nx, h0, -(y0 - ny),
                   x1 - nx, h1, -(y1 - ny), x1 + nx, h1, -(y1 + ny));
        for (let k = 0; k < 4; k++) b.col.push(tint[0], tint[1], tint[2]);
        const v0 = wrapUv(along / tile, 64);
        const v1 = v0 + (len / steps) / tile;
        b.uv.push(-half / tile, v0, half / tile, v0, half / tile, v1, -half / tile, v1);
        b.idx.push(b.vi, b.vi + 1, b.vi + 2, b.vi, b.vi + 2, b.vi + 3);
        b.vi += 4;
        along += len / steps;
      }
    }
  }
  return buckets.build({ ao: false, receiveShadow: true });
}

// ---- Water (sections 4 + 9): surfaces at the river level ----
// Planar UV in 26 m tiles for the scrolling normal (materials.js).
export function buildWater(ctx, polygons, lines) {
  const pos = [], uv = [], idx = [];
  let vi = 0;
  const y = ctx.waterLevel;
  for (let poly of polygons) {
    if (poly.length < 3) continue;
    // Same mixed winding as buildings: normalise CCW so the
    // surface faces up under z = -y instead of shading black.
    let signed = 0;
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length];
      signed += p[0] * q[1] - q[0] * p[1];
    }
    if (signed < 0) poly = [...poly].reverse();
    const flat = []; poly.forEach(p => flat.push(p[0], p[1]));
    const tris = earcut(flat);
    poly.forEach(p => { pos.push(p[0], y, -p[1]); uv.push(p[0] / 26, p[1] / 26); });
    for (let t = 0; t < tris.length; t += 3)
      idx.push(vi + tris[t], vi + tris[t + 1], vi + tris[t + 2]);
    vi += poly.length;
  }
  for (const line of lines) {
    for (let i = 0; i + 1 < line.length; i++) {
      const [ax, ay] = line[i], [bx, by] = line[i + 1];
      const len = Math.hypot(bx - ax, by - ay);
      if (len < 2) continue;
      const nx = -(by - ay) / len * 7, ny = (bx - ax) / len * 7;
      const h = Math.min(y, Math.max(ctx.heightAt(ax, ay), ctx.heightAt(bx, by)) - 0.6);
      pos.push(ax + nx, h, -(ay + ny), ax - nx, h, -(ay - ny),
               bx - nx, h, -(by - ny), bx + nx, h, -(by + ny));
      uv.push(ax / 26, ay / 26, ax / 26, ay / 26, bx / 26, by / 26, bx / 26, by / 26);
      idx.push(vi, vi + 1, vi + 2, vi, vi + 2, vi + 3); vi += 4;
    }
  }
  if (!vi) return null;
  const mesh = new THREE.Mesh(geometry(pos, null, uv, idx), waterMaterial());
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}

// ---- Forest (section 11 records): instanced trunk + canopy ----
// Trunk UV scaled from the cylinder's 0..1 to bark tiles
// (circumference x height in metres / tiling).
function scaleUv(geo, su, sv) {
  const attr = geo.getAttribute('uv');
  if (!attr) return geo;
  for (let i = 0; i < attr.count; i++) {
    attr.array[i * 2] *= su;
    attr.array[i * 2 + 1] *= sv;
  }
  attr.needsUpdate = true;
  return geo;
}
const trunkGeo = scaleUv(new THREE.CylinderGeometry(0.14, 0.22, 2.4, 5),
  (2 * Math.PI * 0.18) / fallbackTiling('bark'), 2.4 / fallbackTiling('bark'));
trunkGeo.translate(0, 1.2, 0);
const canopyGeo = new THREE.ConeGeometry(1.9, 7.5, 6);
canopyGeo.translate(0, 5.6, 0);
export function buildForest(ctx, trees) {
  if (!trees.length) return null;
  const group = new THREE.Group();
  const trunks = new THREE.InstancedMesh(trunkGeo,
    surfaceMaterial('bark', { vertexColors: false }), trees.length);
  const canopies = new THREE.InstancedMesh(canopyGeo, canopyMaterial(), trees.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(),
        e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
  trees.forEach((t, i) => {
    const sc = t.h / 10;
    e.set(0, (i * 2.399) % (Math.PI * 2), 0); q.setFromEuler(e);
    v.set(t.p[0], t.ground - 0.3, -t.p[1]); s.set(sc, sc, sc);
    m.compose(v, q, s);
    trunks.setMatrixAt(i, m); canopies.setMatrixAt(i, m);
    canopies.setColorAt(i, ctx.territory.treeAt(t.p[0], t.p[1], new THREE.Color())
      .multiplyScalar(0.85 + (i % 7) * 0.05));
  });
  if (canopies.instanceColor) canopies.instanceColor.needsUpdate = true;
  canopies.castShadow = true;
  trunks.frustumCulled = canopies.frustumCulled = false;
  group.add(trunks, canopies);
  return group;
}

// ---- Utilities (sections 6 + 7): the old networks, in-world ----
// power/telecom ride on poles; water/sewer/gas run as ground channels.
const UTIL_STYLE = {
  power: [0xe8b13c, 8.5], telecom: [0xb48ce8, 11], water: [0x3f9fd8, 0.35],
  sewer: [0x7a9a4d, 0.3], gas: [0xd95f33, 0.4], other: [0x9a8f7a, 0.35],
};
export function buildUtilities(ctx, lines, points) {
  const group = new THREE.Group();
  const byType = {};
  for (const l of lines) (byType[l.t] ??= []).push(l);
  for (const [t, list] of Object.entries(byType)) {
    const [color, lift] = UTIL_STYLE[t] || UTIL_STYLE.other;
    const pos = [];
    for (const l of list) for (let i = 0; i + 1 < l.p.length; i++) {
      const a = l.p[i], b = l.p[i + 1];
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 900) continue;
      for (const p of [a, b])
        pos.push(p[0], Math.max(ctx.heightAt(p[0], p[1]), ctx.waterLevel) + lift, -p[1]);
    }
    if (!pos.length) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const seg = new THREE.LineSegments(g, new THREE.LineBasicMaterial({
      color, transparent: true, opacity: lift > 2 ? 0.85 : 0.5 }));
    seg.frustumCulled = false;
    group.add(seg);
  }
  const beam = surfaceMaterial('timber_beam', { vertexColors: false });
  const poles = points.filter(p => p.t === 'power');
  if (poles.length) {
    const geo = scaleUv(new THREE.CylinderGeometry(0.16, 0.2, 9, 5),
      (2 * Math.PI * 0.18) / fallbackTiling('timber_beam'),
      9 / fallbackTiling('timber_beam'));
    geo.translate(0, 4.5, 0);
    const mesh = new THREE.InstancedMesh(geo, beam, poles.length);
    const m = new THREE.Matrix4();
    poles.forEach((p, i) => {
      m.makeTranslation(p.p[0],
        Math.max(ctx.heightAt(p.p[0], p.p[1]), ctx.waterLevel), -p.p[1]);
      mesh.setMatrixAt(i, m);
    });
    mesh.castShadow = true; mesh.frustumCulled = false;
    group.add(mesh);
  }
  const masts = points.filter(p => p.t === 'telecom');
  if (masts.length) {
    const geo = scaleUv(new THREE.CylinderGeometry(0.3, 1.4, 26, 6),
      (2 * Math.PI * 0.85) / fallbackTiling('timber_beam'),
      26 / fallbackTiling('timber_beam'));
    geo.translate(0, 13, 0);
    const mesh = new THREE.InstancedMesh(geo, beam, masts.length);
    const m = new THREE.Matrix4();
    masts.forEach((p, i) => {
      m.makeTranslation(p.p[0],
        Math.max(ctx.heightAt(p.p[0], p.p[1]), ctx.waterLevel), -p.p[1]);
      mesh.setMatrixAt(i, m);
    });
    mesh.frustumCulled = false;
    group.add(mesh);
  }
  return group.children.length ? group : null;
}

// ---- Trades (section 10): a lit lantern post at every spawn hook ----
export function buildLanterns(ctx, spawns) {
  const trades = spawns.filter(s => s.kind === 'trade' || s.kind === 'civic');
  if (!trades.length) return null;
  const group = new THREE.Group();
  const postGeo = scaleUv(new THREE.CylinderGeometry(0.07, 0.09, 2.6, 5),
    (2 * Math.PI * 0.08) / fallbackTiling('timber_beam'),
    2.6 / fallbackTiling('timber_beam'));
  postGeo.translate(0, 1.3, 0);
  const lampGeo = new THREE.OctahedronGeometry(0.24);
  lampGeo.translate(0, 2.75, 0);
  const posts = new THREE.InstancedMesh(postGeo,
    surfaceMaterial('timber_beam', { vertexColors: false }), trades.length);
  const lamps = new THREE.InstancedMesh(lampGeo, lanternMaterial(), trades.length);
  const m = new THREE.Matrix4();
  trades.forEach((s, i) => {
    const g = Math.max(ctx.heightAt(s.p[0], s.p[1]), ctx.waterLevel + 0.2);
    s.ground = g;
    m.makeTranslation(s.p[0], g, -s.p[1]);
    posts.setMatrixAt(i, m); lamps.setMatrixAt(i, m);
  });
  posts.frustumCulled = lamps.frustumCulled = false;
  group.add(posts, lamps);
  return group;
}

// ---- Layers (section 5): typed ground lines, faint ----
const LAYER_STYLE = {
  civic: 0xf4f1de, historic: 0xbc6c25, recreation: 0x74c69d,
  cemetery: 0x8d99ae, transport: 0xc0c8d0, landuse: 0x606c38,
  agriculture: 0xdda15e, hydro: 0x4cc9f0,
};
export function buildLayers(ctx, lines) {
  if (!lines.length) return null;
  const group = new THREE.Group();
  const byType = {};
  for (const l of lines) (byType[l.t] ??= []).push(l);
  for (const [t, list] of Object.entries(byType)) {
    const pos = [];
    for (const l of list) for (let i = 0; i + 1 < l.p.length; i++) {
      const a = l.p[i], b = l.p[i + 1];
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 700) continue;
      for (const p of [a, b])
        pos.push(p[0], Math.max(ctx.heightAt(p[0], p[1]), ctx.waterLevel) + 0.3, -p[1]);
    }
    if (!pos.length) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const seg = new THREE.LineSegments(g, new THREE.LineBasicMaterial({
      color: LAYER_STYLE[t] || 0x9a8f7a, transparent: true, opacity: 0.4 }));
    seg.frustumCulled = false;
    group.add(seg);
  }
  return group.children.length ? group : null;
}

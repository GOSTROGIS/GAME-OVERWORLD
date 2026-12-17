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
import { pointInPolygon } from './collision.js';
import { roundedBox, softCylinder, lantern, lathe, merge } from './shapes.js?v=1';
import {
  surfaceMaterial, terrainMaterial, waterMaterial, canopyMaterial,
  lanternMaterial, fallbackTiling, glowMaterial, glowPaneMaterial, clothMaterial,
  softDiscTexture, wireMaterial,
} from './materials.js?v=33';
import {
  pickWallSurface, pickRoofSurface, roadSurface, splatWeights,
  patchNoise, tintFromLinear, wrapUv, smoothstep, roofPlan,
  decayProfile, hash2, kitForMotif, openingDecay, FACTION_STYLE,
} from './surfaces.js?v=53';

export const CHUNK = 500;
// Gravity for loose debris: rest on the LOWEST ground under the
// chunk's radius (not its centre), seated a hair below grade, so a
// lump on a slope never shows daylight under its downhill side.
export function restHeight(ctx, x, y, r) {
  let lo = ctx.heightAt(x, y);
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2;
    lo = Math.min(lo, ctx.heightAt(x + Math.cos(a) * r * 0.85, y + Math.sin(a) * r * 0.85));
  }
  return Math.max(lo, ctx.waterLevel + 0.1) - 0.06;
}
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
    for (const [key, b] of this.map) {
      if (!b.vi) continue;
      const surface = key.split('#')[0];
      const material = surface.startsWith('glow:')
        ? (key.endsWith('#pane') ? glowPaneMaterial(surface.slice(5)) : glowMaterial(surface.slice(5)))
        : surface === 'cloth' ? clothMaterial()
        : surfaceMaterial(surface, { ao });
      const mesh = new THREE.Mesh(
        geometry(b.pos, b.col, b.uv, b.idx), material);
      mesh.userData.surface = key;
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
export function buildTerrain(ctx, bounds, n, drop = 0, hole = null) {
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
    // Far country under the walkable square: its coarse samples
    // cut across ridges above the finer near mesh and showed as a
    // dark strip along every crest. Inside the near square (inset
    // two far cells) the far mesh is sunk well out of sight.
    const sunk = hole && x > hole.x0 + 2 * spacing && x < hole.x1 - 2 * spacing
      && y > hole.y0 + 2 * spacing && y < hole.y1 - 2 * spacing ? 120 : 0;
    pos.push(x, h - drop - sunk, -y);
    uv.push(x, y);
    if (h < ctx.waterLevel + 0.4) tmp.copy(cBed).lerp(cShore, 0.35);
    else if (h < ctx.waterLevel + 3) tmp.copy(cShore).lerp(cLow, (h - ctx.waterLevel) / 3);
    else if (h < ctx.waterLevel + 150) tmp.copy(cLow).lerp(cForest, Math.min(1, (h - ctx.waterLevel) / 150));
    else if (h < ctx.waterLevel + 500) tmp.copy(cForest).lerp(cRock, (h - ctx.waterLevel - 150) / 350);
    else tmp.copy(cRock).lerp(cSnow, Math.min(1, (h - ctx.waterLevel - 500) / 260));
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
    // Ash worked into the low ground: grey, desaturated patches
    // where the patch noise runs high near the town flat.
    const ash = smoothstep(0.58, 0.85, patchNoise(x + 900, y - 400))
      * (1 - smoothstep(ctx.waterLevel + 110, ctx.waterLevel + 300, h)) * smoothstep(ctx.waterLevel + 1, ctx.waterLevel + 8, h);
    if (ash > 0) {
      const grey = (tr + tg + tb) / 3;
      tr += (grey * 0.82 - tr) * ash; tg += (grey * 0.80 - tg) * ash;
      tb += (grey * 0.78 - tb) * ash;
      tmp.lerp(new THREE.Color(0x5e594f), ash * 0.55);
    }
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
// Walls bucket by surface (hash pick + faction accent + decay),
// roofs by roof surface. Wall UV: u = perimeter distance, v =
// height above ground, both in fallback tiles. Pitched roofs
// (surfaces.js roofPlan): ridge along the footprint's long axis,
// eaves overhang, gable ends in the wall surface; roof UV u runs
// along the ridge and v down the slope, both in fallback tiles, so
// shingle/thatch/tin rows read at true scale from the street.
// Flat caps only for large industrial footprints, planar UV.
//
// Ruin is geometry, not just texture (decayProfile): ragged wall
// tops, jittered corners, a lean, sagging ridges, holed roof
// courses over a dark underlay, collapsed ends dropped toward the
// eave, grime patches on lower walls, boarded and lit openings,
// rubble and debris at the foot, chimneys, lean-tos, banners and
// cairns for per-building variation. No two houses on a street
// decay the same way, and none of it is per-building materials —
// everything still buckets by surface inside the chunk.
export function buildBuildings(ctx, buildings) {
  if (!buildings.length) return null;
  const forcedDecay = openingDecay(buildings, ctx.spawn, 3,
    ctx.frame?.hero?.key || null);
  const buckets = new Buckets();
  const glowLights = []; // red light spilling from forced roof gaps
  const wallTones = [0x8a6a4a, 0x9a7a56, 0x7a5c40, 0xa8895e, 0x86755c]
    .map(h => new THREE.Color(h));
  // Faction roof furniture, placed per building and drawn once per
  // kind as instanced soft geometry after the loop: [kind, x, yUp,
  // yNorth, yaw]. Every piece is seated on masonry or a roof that
  // still bears weight, never in the air.
  const orn = [];

  // One quad into a bucket. Corners [x, yUp, yNorth]; own vertices
  // per quad so computeVertexNormals gives flat facets.
  const quad = (bucket, corners, uvs, tint) => {
    corners.forEach((c, ci) => {
      bucket.pos.push(c[0], c[1], -c[2]);
      const t = Array.isArray(tint[0]) ? tint[ci] : tint;
      bucket.col.push(t[0], t[1], t[2]);
    });
    for (const t of uvs) bucket.uv.push(t[0], t[1]);
    bucket.idx.push(bucket.vi, bucket.vi + 1, bucket.vi + 2,
                    bucket.vi, bucket.vi + 2, bucket.vi + 3);
    bucket.vi += 4;
  };
  // Both windings: for small added parts whose facing varies.
  const quad2 = (bucket, c, uvs, tint) => {
    quad(bucket, c, uvs, tint);
    quad(bucket, [c[1], c[0], c[3], c[2]], [uvs[1], uvs[0], uvs[3], uvs[2]], tint);
  };
  const tri = (bucket, corners, uvs, tint) => {
    corners.forEach((c, ci) => {
      bucket.pos.push(c[0], c[1], -c[2]);
      const t = Array.isArray(tint[0]) ? tint[ci] : tint;
      bucket.col.push(t[0], t[1], t[2]);
    });
    for (const t of uvs) bucket.uv.push(t[0], t[1]);
    bucket.idx.push(bucket.vi, bucket.vi + 1, bucket.vi + 2);
    bucket.vi += 3;
  };
  // Rubble: weathered rounded stones, not pyramids. A seven-point
  // base ring, a shoulder ring pulled in and up, and a low crown,
  // every point jittered so no two stones share a silhouette.
  const chunk = (bucket, cx, cy, ground, r, h, rot, tint, tile) => {
    const N = 7;
    const ring = (k, rad, y) => [...Array(N)].map((_, i) => {
      const a = rot + i * Math.PI * 2 / N + (hash2(cx + i, cy + k, 71) - 0.5) * 0.5;
      const rr = rad * (0.72 + hash2(cx + k, cy + i, 72) * 0.5);
      return [cx + Math.cos(a) * rr, y + (hash2(cx + i * 3, cy + k, 73) - 0.5) * h * 0.15, cy + Math.sin(a) * rr];
    });
    const base = ring(0, r, ground);
    const shoulder = ring(1, r * 0.78, ground + h * 0.55);
    const crown = ring(2, r * 0.38, ground + h * 0.9);
    const apex = [cx + (hash2(cx, cy, 74) - 0.5) * r * 0.3, ground + h,
                  cy + (hash2(cx, cy, 75) - 0.5) * r * 0.3];
    const uvOf = p => [p[0] / tile, (p[1] - ground) / tile + p[2] / tile];
    const dark = tint.map(c => c * 0.62), mid = tint.map(c => c * 0.84);
    const band = (lo, hi, tl, th) => {
      for (let i = 0; i < N; i++) {
        const j = (i + 1) % N;
        tri(bucket, [lo[i], lo[j], hi[j]], [uvOf(lo[i]), uvOf(lo[j]), uvOf(hi[j])], [tl, tl, th]);
        tri(bucket, [lo[i], hi[j], hi[i]], [uvOf(lo[i]), uvOf(hi[j]), uvOf(hi[i])], [tl, th, th]);
      }
    };
    band(base, shoulder, dark, mid);
    band(shoulder, crown, mid, tint);
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      tri(bucket, [crown[i], crown[j], apex], [uvOf(crown[i]), uvOf(crown[j]), uvOf(apex)], [tint, tint, tint]);
    }
  };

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
    const faction = ctx.factionAt ? ctx.factionAt(b.cx, b.cy) : null;
    const style = faction ? FACTION_STYLE[faction] : null;
    const kit = kitForMotif(skin.motif);
    const decay = forcedDecay.get(b.cx + ',' + b.cy) || decayProfile(b.cx, b.cy);
    const roofHex = skin.roof[Math.floor(hash2(b.cx, b.cy, 44) * skin.roof.length)
      % skin.roof.length];
    let area2 = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      area2 += p[0] * q[1] - q[0] * p[1];
    }
    const area = Math.abs(area2) / 2;
    const wallSurface = pickWallSurface({
      cx: b.cx, cy: b.cy, area, height: b.height, motif: skin.motif, decay, faction });
    const roofSurface = pickRoofSurface({ cx: b.cx, cy: b.cy, area, roofHex, decay });
    // Darken + desaturate the roof tint: the shingle diffuse is a
    // warm weathered tan and the warm skin tint over it read
    // straw-brown at street distance. Shingle goes dark grey-brown,
    // thatch keeps some warmth but drops in value, broken roofs go
    // darker still and greyer — ash over everything.
    const roofTint = (() => {
      const t = tintOf(new THREE.Color(roofHex), 0.45);
      const lum = 0.2126 * t[0] + 0.7152 * t[1] + 0.0722 * t[2];
      const desat = roofSurface === 'roof_shingle' ? 0.55
        : roofSurface === 'thatch' ? 0.25
        : roofSurface === 'broken_roof' ? 0.65 : 0;
      const dark = roofSurface === 'roof_shingle' ? 0.58
        : roofSurface === 'thatch' ? 0.78
        : roofSurface === 'broken_roof' ? 0.5 : 1;
      const vary = 0.82 + hash2(b.cx, b.cy, 45) * 0.36;
      const base = t.map(c => (c + (lum - c) * desat) * dark * vary);
      // Rot pass: iron rusts, shingle and thatch go to moss and black
      // rot, more the further the house has gone.
      const rot = roofSurface === 'roof_tin' ? [0.52, 0.30, 0.19]
        : roofSurface === 'broken_roof' ? null : [0.24, 0.29, 0.18];
      if (!rot) return base;
      const k = roofSurface === 'roof_tin' ? 0.35 + decay.level * 0.45 : 0.15 + decay.level * 0.4;
      return base.map((c, i) => c + (rot[i] - c) * k);
    })();
    const lipTint0 = roofTint.map(c => c * 0.62);
    const wallTone = wallTones[Math.floor(hash2(b.cx, b.cy, 46) * wallTones.length)
      % wallTones.length].clone().lerp(new THREE.Color(skin.ground), 0.18);
    // Light tint only: at 0.5 strength the tint multiplied the
    // diffuse down toward black on shadow sides. Decay greys it.
    const wallTint = tintOf(wallTone, 0.36).map((c, i, a) => {
      const grey = (a[0] + a[1] + a[2]) / 3;
      // Rot pass: walls are damp through, darker and greener as they
      // go, pale render and bone stone most of all (it showed clean).
      const pale = ['salt_white_stone', 'plaster', 'linen_plaster', 'dilapidated_plaster'].includes(wallSurface);
      const damp = [0.62, 0.66, 0.54][i];
      const k = (pale ? 0.32 : 0.2) + decay.level * (pale ? 0.3 : 0.26);
      return (c + (grey - c) * (0.18 + decay.level * 0.45)) * (1 + (damp - 1) * k)
        * (0.88 + hash2(b.cx, b.cy, 47) * 0.24);
    });
    const accentTint = tintOf(new THREE.Color(skin.accent), 0.75);
    const veilTint = [0.16, 0.15, 0.17]; // mourning black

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
    // Ragged wall top + lean + corner jitter, per footprint point.
    const leanA = hash2(b.cx, b.cy, 58) * Math.PI * 2;
    const leanX = Math.cos(leanA) * decay.lean, leanY = Math.sin(leanA) * decay.lean;
    const topAt = pts.map((p, i) => {
      const r = hash2(p[0], p[1], 59);
      const drop = decay.wallState === 'collapsed'
        ? (r < 0.55 ? b.height * (0.30 + r * 0.75) : b.height * r * 0.20)
        : decay.wallState === 'ruined' ? b.height * r * 0.16
        : decay.wallState === 'weathered' ? b.height * r * 0.06 : b.height * r * 0.01;
      // A standing pitched roof bears on its walls: no ragged drop
      // under it, or the roof floats over a gap (audited). Only a
      // collapsed roof lets the walls under it break down.
      // Dec 17 2026: every pitched roof, sound or fallen, bears on full
      // walls; only collapsed walls go ragged (and carry no roof).
      const roofHolds = !plan.flat && decay.wallState !== 'collapsed';
      return {
        x: p[0] + leanX + (hash2(p[0], p[1], 60) - 0.5) * decay.jitter,
        y: p[1] + leanY + (hash2(p[0], p[1], 61) - 0.5) * decay.jitter,
        h: roofHolds ? eave + 0.05 : Math.max(b.ground + 1.6, eave - drop),
      };
    });
    const roofQuad = (corners, uvs, tint) => {
      // Tin corrugations/seams run down-slope: the source map's
      // ridges run along texture rows, so swap roof UVs for tin.
      const swap = roofSurface === 'roof_tin';
      quad(rb, corners,
           swap ? uvs.map(t => [t[1], t[0]]) : uvs, tint);
    };

    if (plan.flat) {
      // flat cap, textured (industrial spans), edges eaten down
      const roofStart = rb.vi;
      pts.forEach((p, i) => {
        rb.pos.push(topAt[i].x, topAt[i].h, -topAt[i].y);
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
      // Height of the drawn cap at a plan point (barycentric over the
      // same earcut triangles), or null off the cap. Anything set on
      // the roof stands on this, never on a guessed level.
      const capAt = (x, y) => {
        for (let t = 0; t < tris.length; t += 3) {
          const A = pts[tris[t]], B = pts[tris[t + 1]], C = pts[tris[t + 2]];
          const d = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1]);
          if (Math.abs(d) < 1e-9) continue;
          const l1 = ((B[1] - C[1]) * (x - C[0]) + (C[0] - B[0]) * (y - C[1])) / d;
          const l2 = ((C[1] - A[1]) * (x - C[0]) + (A[0] - C[0]) * (y - C[1])) / d;
          const l3 = 1 - l1 - l2;
          if (l1 < -1e-6 || l2 < -1e-6 || l3 < -1e-6) continue;
          return l1 * topAt[tris[t]].h + l2 * topAt[tris[t + 1]].h + l3 * topAt[tris[t + 2]].h;
        }
        return null;
      };
      // rooftop clutter: vent boxes and pipe stubs in kit metal, only
      // on a cap that still bears weight, wholly over the cap, resting
      // on its lowest point under the piece
      const clutter = decay.roofState !== 'collapsed' && hash2(b.cx, b.cy, 62) < 0.6
        ? 1 + Math.floor(hash2(b.cx, b.cy, 63) * 3) : 0;
      const cb = buckets.get(kit === 'rusty-ferrous' ? 'riveted_plate'
        : kit === 'demonic-cyberpunk' ? 'blackened_metal' : 'rust_streak_iron');
      for (let i = 0; i < clutter; i++) {
        const px = b.cx + (hash2(b.cx + i, b.cy, 64) - 0.5) * Math.sqrt(area) * 0.7;
        const py = b.cy + (hash2(b.cx, b.cy + i, 65) - 0.5) * Math.sqrt(area) * 0.7;
        const w = 0.7 + hash2(px, py, 66) * 1.3, hh = 0.6 + hash2(px, py, 67) * 1.1;
        let seat = capAt(px, py);
        for (let k = 0; k < 6 && seat !== null; k++) {
          const a = k / 6 * Math.PI * 2, hk = capAt(px + Math.cos(a) * w, py + Math.sin(a) * w);
          seat = hk === null ? null : Math.min(seat, hk);
        }
        if (seat === null) continue;
        chunk(cb, px, py, seat - 0.06, w, hh, hash2(px, py, 68) * 3,
              [0.62, 0.58, 0.55], fallbackTiling('rust_streak_iron'));
      }
      // Faction furniture on a flat cap that bears weight: a round
      // kiln stack with its mouth alight, or a brass ventilator.
      if (style && decay.roofState !== 'collapsed'
          && (style.roof === 'kiln_stack' || style.roof === 'brass_cupola')) {
        const r = style.roof === 'kiln_stack' ? 0.6 : 0.65;
        const fx = b.cx + (hash2(b.cx, b.cy, 170) - 0.5) * Math.sqrt(area) * 0.3;
        const fy = b.cy + (hash2(b.cx, b.cy, 171) - 0.5) * Math.sqrt(area) * 0.3;
        let seat = capAt(fx, fy);
        for (let k = 0; k < 8 && seat !== null; k++) {
          const a = k / 8 * Math.PI * 2, hk = capAt(fx + Math.cos(a) * r, fy + Math.sin(a) * r);
          seat = hk === null ? null : Math.min(seat, hk);
        }
        if (seat !== null) {
          if (style.roof === 'kiln_stack') {
            orn.push(['kiln_stack', fx, seat - 0.15, fy, 0]);
            orn.push(['ember_mouth', fx, seat - 0.15 + 3.4, fy, 0]);
          } else orn.push(['cupola', fx, seat - 0.12, fy, 0]);
        }
      }
      // Sawtooth north-light roofs on big halls (Dec 2026): rows of
      // glazed uprights under sloped tin. The way real mills roof a
      // wide span, and it breaks the box silhouette.
      const capLo = Math.min(...topAt.map(t => t.h)), capHi = Math.max(...topAt.map(t => t.h));
      if (plan.ux !== undefined && area > 380 && plan.rect > 0.78
          && decay.roofState !== 'collapsed' && capHi - capLo < 0.12) {
        const P = (a, bb, h) => [plan.ux * a + plan.vx * bb, h, plan.uy * a + plan.vy * bb];
        const roofY = capHi - 0.02;
        const toothW = 5.5, toothH = 2.0;
        const tinB = buckets.get('roof_tin#saw'), glassD = buckets.get('glow:darkGlass'),
              glassL = buckets.get('glow:window'), frameB = buckets.get('rust_metal#saw');
        const tinTint = roofTint.map(c => c * 0.9);
        const a0 = plan.aMin + 0.6, a1 = plan.aMax - 0.6;
        for (let b0 = plan.bMin + 0.6; b0 + toothW <= plan.bMax - 0.3; b0 += toothW) {
          const b1 = b0 + toothW;
          const sagT = decay.level * 0.25;
          // sloped tin from the top of the glazing down to the next valley
          quad(tinB, [P(a0, b1, roofY), P(a1, b1, roofY), P(a1, b0, roofY + toothH - sagT), P(a0, b0, roofY + toothH - sagT)],
            [[a0 / 3, 0], [a1 / 3, 0], [a1 / 3, toothW / 3], [a0 / 3, toothW / 3]], tinTint);
          // glazed upright, in panes; a few lit, many dark or broken
          const panes = Math.max(2, Math.round((a1 - a0) / 1.6));
          for (let k = 0; k < panes; k++) {
            const pa = a0 + (a1 - a0) * k / panes, pb = a0 + (a1 - a0) * (k + 1) / panes;
            const r = hash2(pa + b0, b.cy, 155);
            const gb = r < 0.12 ? glassL : glassD;
            const g = [P(pa + 0.1, b0 - 0.01, roofY + 0.2), P(pb - 0.1, b0 - 0.01, roofY + 0.2),
                       P(pb - 0.1, b0 - 0.01, roofY + toothH - sagT - 0.15), P(pa + 0.1, b0 - 0.01, roofY + toothH - sagT - 0.15)];
            quad(gb, g, [[0, 0], [1, 0], [1, 1], [0, 1]], [1, 1, 1]);
            quad(gb, [g[1], g[0], g[3], g[2]], [[0, 0], [1, 0], [1, 1], [0, 1]], [1, 1, 1]);
            // mullion
            const m0 = P(pb - 0.1, b0 - 0.03, roofY), m1 = P(pb + 0.1, b0 - 0.03, roofY);
            const m2 = P(pb + 0.1, b0 - 0.03, roofY + toothH - sagT), m3 = P(pb - 0.1, b0 - 0.03, roofY + toothH - sagT);
            quad(frameB, [m0, m1, m2, m3], [[0, 0], [0.1, 0], [0.1, 1], [0, 1]], [0.3, 0.26, 0.22]);
            quad(frameB, [m1, m0, m3, m2], [[0, 0], [0.1, 0], [0.1, 1], [0, 1]], [0.3, 0.26, 0.22]);
          }
          // triangular cheeks closing each tooth at both ends
          for (const aE of [a0, a1]) {
            const tri3 = [P(aE, b0, roofY), P(aE, b1, roofY), P(aE, b0, roofY + toothH - sagT)];
            tri(frameB, tri3, [[0, 0], [1, 0], [0, 0.5]], [0.34, 0.3, 0.26]);
            tri(frameB, [tri3[1], tri3[0], tri3[2]], [[1, 0], [0, 0], [0, 0.5]], [0.34, 0.3, 0.26]);
          }
        }
      }
    } else if (decay.wallState !== 'collapsed') {
      // Fitted gable (Dec 2026 roof pass). An L, a notched or a skewed
      // footprint used to get the gable of its bounding box: the slopes
      // hung over yards with no wall under them, gable triangles stood
      // in the air and the walls stopped short of the roof. Here the roof
      // is the footprint itself, cut along the ridge line and lifted
      // onto the two slope planes, so it sits exactly on the wall tops
      // all the way round. Every footprint wall is then carried up to
      // the roof line, which closes the gables whatever their shape.
      const { ux, uy, vx, vy } = plan;
      const ab = (x, y) => [x * ux + y * uy, x * vx + y * vy];
      // the wall-top ring, in plan, as the walls actually stand; the
      // ridge is set from it so a leaning or jittered house keeps its
      // ridge over its own walls
      const ring = topAt.map(t => [t.x, t.y]);
      const ringB = ring.map(p => ab(...p)[1]), ringA = ring.map(p => ab(...p)[0]);
      const bMin = Math.min(...ringB), bMax = Math.max(...ringB);
      const aLo = Math.min(...ringA), aHi = Math.max(...ringA);
      const bMid = (bMin + bMax) / 2, half = Math.max(0.5, (bMax - bMin) / 2);
      const over = roofSurface === 'thatch' ? 0.45 : 0.32;
      const slopeH = bb => eave + rise * (1 - Math.abs(bb - bMid) / half);
      const fallen = decay.roofState === 'collapsed';
      // roof outline: the ring pushed out by the overhang (mitred)
      const nR = ring.length;
      const outline = ring.map((p, i) => {
        const a = ring[(i - 1 + nR) % nR], c = ring[(i + 1) % nR];
        const e1 = [p[0] - a[0], p[1] - a[1]], e2 = [c[0] - p[0], c[1] - p[1]];
        const l1 = Math.hypot(...e1) || 1, l2 = Math.hypot(...e2) || 1;
        const n1 = [e1[1] / l1, -e1[0] / l1], n2 = [e2[1] / l2, -e2[0] / l2];
        let mx = n1[0] + n2[0], my = n1[1] + n2[1];
        const ml = Math.hypot(mx, my) || 1; mx /= ml; my /= ml;
        const k = Math.min(2.2, 1 / Math.max(0.45, mx * n2[0] + my * n2[1]));
        return [p[0] + mx * over * k, p[1] + my * over * k];
      });
      // clip a ring to one side of the ridge line (b <= bMid or b >= bMid)
      const clipHalf = (poly, sgn) => {
        const out = [];
        for (let i = 0; i < poly.length; i++) {
          const P = poly[i], Q = poly[(i + 1) % poly.length];
          const bp = ab(...P)[1] - bMid, bq = ab(...Q)[1] - bMid;
          const inP = bp * sgn <= 1e-9, inQ = bq * sgn <= 1e-9;
          if (inP) out.push(P);
          if (inP !== inQ) {
            const t = bp / (bp - bq);
            out.push([P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t]);
          }
        }
        return out;
      };
      const roofTileV = roofTile;
      const ridgeSegs = [];
      for (const sgn of [-1, 1]) {
        if (fallen) break;
        const poly = clipHalf(outline, sgn);
        if (poly.length < 3) continue;
        const flat2 = []; poly.forEach(p => flat2.push(p[0], p[1]));
        const tris = earcut(flat2);
        const v0 = rb.vi;
        for (const p of poly) {
          const [aa, bb] = ab(...p);
          const h = slopeH(bb);
          rb.pos.push(p[0], h, -p[1]);
          // course banding: darker toward the eave, so the slope reads
          const f = Math.min(1, Math.abs(bb - bMid) / half);
          const t = roofTint.map((c, i) => c + (lipTint0[i] - c) * f * 0.55);
          rb.col.push(t[0], t[1], t[2]);
          const v = Math.abs(bb - bMid) * Math.hypot(half, rise) / half / roofTileV;
          if (roofSurface === 'roof_tin') rb.uv.push(v, aa / roofTileV);
          else rb.uv.push(aa / roofTileV, v);
        }
        rb.vi += poly.length;
        // earcut follows the ring's winding; the slope must face up
        for (let t = 0; t < tris.length; t += 3) {
          const A = poly[tris[t]], B = poly[tris[t + 1]], C = poly[tris[t + 2]];
          const cr = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
          if (cr >= 0) rb.idx.push(v0 + tris[t], v0 + tris[t + 1], v0 + tris[t + 2]);
          else rb.idx.push(v0 + tris[t], v0 + tris[t + 2], v0 + tris[t + 1]);
        }
        // the clip edges that lie on the ridge line are ridge runs
        if (sgn < 0) for (let i = 0; i < poly.length; i++) {
          const P = poly[i], Q = poly[(i + 1) % poly.length];
          if (Math.abs(ab(...P)[1] - bMid) < 1e-6 && Math.abs(ab(...Q)[1] - bMid) < 1e-6
              && Math.hypot(Q[0] - P[0], Q[1] - P[1]) > 0.3) ridgeSegs.push([P, Q]);
        }
      }
      // fascia: the roof's edge, a dark band hung under the outline
      const fasRaw = roofTint.map(c => c * 0.55);
      const fasLum = 0.2126 * fasRaw[0] + 0.7152 * fasRaw[1] + 0.0722 * fasRaw[2];
      const fasT = fasRaw.map(c => c + Math.max(0, 0.34 - fasLum));
      for (let i = 0; i < outline.length && !fallen; i++) {
        const P = outline[i], Q = outline[(i + 1) % outline.length];
        const hP = slopeH(ab(...P)[1]), hQ = slopeH(ab(...Q)[1]);
        const L = Math.hypot(Q[0] - P[0], Q[1] - P[1]);
        quad(rb, [[P[0], hP - 0.2, P[1]], [Q[0], hQ - 0.2, Q[1]], [Q[0], hQ, Q[1]], [P[0], hP, P[1]]],
             [[0, 0], [L / roofTileV, 0], [L / roofTileV, 0.06], [0, 0.06]], fasT);
      }
      // barge boards along each gable rake of the outline, standing
      // just proud of it, so a gable end has an edge and a shadow line
      if (!fallen) {
        const bargeB = buckets.get('timber_beam#barge');
        const bargeTint = roofTint.map(c => c * 0.7);
        for (let i = 0; i < outline.length; i++) {
          const P = outline[i], Q = outline[(i + 1) % outline.length];
          const bP = ab(...P)[1], bQ = ab(...Q)[1];
          if ((bP - bMid) * (bQ - bMid) >= 0) continue;
          const t = (bMid - bP) / (bQ - bP);
          const M = [P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t];
          const L0 = Math.hypot(Q[0] - P[0], Q[1] - P[1]) || 1;
          const nx = (Q[1] - P[1]) / L0 * 0.07, ny = -(Q[0] - P[0]) / L0 * 0.07;
          for (const [A, B] of [[P, M], [M, Q]]) {
            const hA = slopeH(ab(...A)[1]), hB = slopeH(ab(...B)[1]);
            const face = [[A[0] + nx, hA - 0.26, A[1] + ny], [B[0] + nx, hB - 0.26, B[1] + ny],
                          [B[0] + nx, hB + 0.06, B[1] + ny], [A[0] + nx, hA + 0.06, A[1] + ny]];
            const L = Math.hypot(B[0] - A[0], hB - hA, B[1] - A[1]);
            const buv = [[0, 0], [L / 2, 0], [L / 2, 0.15], [0, 0.15]];
            quad(bargeB, face, buv, bargeTint);
            quad(bargeB, [face[1], face[0], face[3], face[2]], [buv[1], buv[0], buv[3], buv[2]], bargeTint);
          }
        }
      }
      // a fallen roof opens onto a charred, near-black upper floor at
      // the wall plate, so the shell reads as gutted, not hollow paper
      if (fallen) {
        const charB = buckets.get('timber_beam#underlay');
        const flatR = []; ring.forEach(q => flatR.push(q[0], q[1]));
        const tris = earcut(flatR);
        const y = eave - 0.3, ct = [0.05, 0.042, 0.036];
        for (let k = 0; k < tris.length; k += 3) {
          const A = ring[tris[k]], B = ring[tris[k + 1]], C = ring[tris[k + 2]];
          const corners = [[A[0], y, A[1]], [B[0], y, B[1]], [C[0], y, C[1]], [C[0], y, C[1]]];
          const uv = [[A[0] / 2, A[1] / 2], [B[0] / 2, B[1] / 2], [C[0] / 2, C[1] / 2], [C[0] / 2, C[1] / 2]];
          quad(charB, corners, uv, ct);
          quad(charB, [corners[1], corners[0], corners[2], corners[3]], [uv[1], uv[0], uv[2], uv[3]], ct);
        }
      }
      // walls carried up to the roof line: on an eave side the strip is
      // nil, on a gable side it is the gable, whatever its shape
      for (let i = 0; i < nR; i++) {
        const P = ring[i], Q = ring[(i + 1) % nR];
        const bP = ab(...P)[1], bQ = ab(...Q)[1];
        const pieces = [];
        if ((bP - bMid) * (bQ - bMid) < 0) {
          const t = (bMid - bP) / (bQ - bP);
          const M = [P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t];
          pieces.push([P, M], [M, Q]);
        } else pieces.push([P, Q]);
        for (const [A, B] of pieces) {
          const hA = slopeH(ab(...A)[1]), hB = slopeH(ab(...B)[1]);
          if (hA - eave < 0.05 && hB - eave < 0.05) continue;
          const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
          if (L < 0.05) continue;
          const y0 = eave + 0.05;
          quad(wb, [[A[0], y0 - 0.1, A[1]], [B[0], y0 - 0.1, B[1]], [B[0], hB, B[1]], [A[0], hA, A[1]]],
               [[0, (y0 - b.ground) / wallTile], [L / wallTile, (y0 - b.ground) / wallTile],
                [L / wallTile, (hB - b.ground) / wallTile], [0, (hA - b.ground) / wallTile]], wallTint);
        }
      }
      // A fallen roof: the covering is gone, the frame stands on the
      // walls. Ridge beam, a plate on each eave wall, rafters every
      // 0.9 m from ridge to plate on both slopes, some missing and some
      // snapped, all on the planes the roof had, so nothing floats.
      if (fallen) {
        const rb2 = buckets.get('rotting_wood#rafter');
        const rt = [0.30, 0.24, 0.18];
        const W = (a, bb, y) => [ux * a + vx * bb, y, uy * a + vy * bb];
        const beam = (A, B, side, w2, dep, tint) => {
          const sx = side[0] * w2, sz = side[2] * w2;
          const L0 = [A[0] - sx, A[1], A[2] - sz], L1 = [A[0] + sx, A[1], A[2] + sz];
          const H1 = [B[0] + sx, B[1], B[2] + sz], H0 = [B[0] - sx, B[1], B[2] - sz];
          const dn = q => [q[0], q[1] - dep, q[2]];
          const len = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]);
          const ruv = [[0, 0], [0.1, 0], [0.1, len / 2], [0, len / 2]];
          const rs = tint.map(c => c * 0.66);
          for (const f of [[L0, L1, H1, H0], [dn(L0), L0, H0, dn(H0)], [L1, dn(L1), dn(H1), H1]]) {
            const t = f[0] === L0 ? tint : rs;
            quad(rb2, f, ruv, t);
            quad(rb2, [f[1], f[0], f[3], f[2]], ruv, t);
          }
        };
        const along = [vx, 0, vy], across = [ux, 0, uy];
        const ridgeY = eave + rise;
        // positions are plan [x, height, y]; quad() flips y to scene z
        const toW = q => q;
        beam(toW(W(aLo, bMid, ridgeY)), toW(W(aHi, bMid, ridgeY)), along, 0.12, 0.22, rt);
        for (const bE of [bMin, bMax]) {
          const bIn = bE + (bMid - bE) * 0.04;
          beam(toW(W(aLo, bIn, eave + 0.12)), toW(W(aHi, bIn, eave + 0.12)), along, 0.1, 0.18, rt);
          for (let ra = aLo + 0.45; ra < aHi - 0.2; ra += 0.9) {
            const r = hash2(ra * 5, b.cy + bE, 138);
            if (r < 0.28) continue;                       // gone
            const hi = toW(W(ra, bMid, ridgeY));
            let lo = toW(W(ra, bIn, eave + 0.12));
            if (r < 0.45) {                               // snapped, hangs from the ridge
              const m = toW(W(ra, (bMid + bIn) / 2, (ridgeY + eave) / 2));
              lo = [m[0], m[1] - 0.9, m[2]];
            }
            beam(lo, hi, across, 0.08, 0.16, rt);
          }
        }
      }
      // ridge cap along each ridge run
      if (roofSurface !== 'thatch' && !fallen) {
        const capB = buckets.get(roofSurface === 'roof_tin' ? 'rust_metal#ridge' : 'roof_shingle#ridge');
        const capTint = roofTint.map(c => c * 0.62);
        const rc = roofSurface === 'roof_tin' ? 0.12 : 0.17;
        for (const [P, Q] of ridgeSegs) {
          const arc = k => { const t = Math.PI * k / 5; return [Math.cos(t) * rc, Math.sin(t) * rc * 0.85]; };
          for (let k = 0; k < 5; k++) {
            const [b0, y0] = arc(k), [b1, y1] = arc(k + 1);
            const off = (pp, bb, yy) => [pp[0] + vx * bb, eave + rise + yy, pp[1] + vy * bb];
            quad(capB, [off(P, b0, y0), off(Q, b0, y0), off(Q, b1, y1), off(P, b1, y1)],
              [[0, k * 0.2], [1, k * 0.2], [1, k * 0.2 + 0.2], [0, k * 0.2 + 0.2]],
              capTint.map(c => c * (0.85 + 0.3 * Math.sin(Math.PI * (k + 0.5) / 5))));
          }
        }
      }
      // faction charms on the longest ridge run, and on the tallest gable
      const roofSoundF = decay.roofState === 'sound' || decay.roofState === 'weathered';
      const longRidge = ridgeSegs.reduce((m, r) => {
        const l = Math.hypot(r[1][0] - r[0][0], r[1][1] - r[0][1]);
        return !m || l > m.l ? { r, l } : m;
      }, null);
      if (style?.ridge && roofSoundF && longRidge && longRidge.l > 4) {
        const [P, Q] = longRidge.r;
        for (const k of style.ridge)
          orn.push([k, (P[0] + Q[0]) / 2, eave + rise - 0.04, (P[1] + Q[1]) / 2, Math.atan2(-ux, uy)]);
      }
      if (style?.gable && decay.roofState !== 'collapsed' && decay.wallState !== 'collapsed'
          && decay.wallState !== 'ruined' && eave - b.ground > 3.8) {
        let bestG = null;
        for (let i = 0; i < nR; i++) {
          const P = ring[i], Q = ring[(i + 1) % nR];
          const bP = ab(...P)[1], bQ = ab(...Q)[1];
          if ((bP - bMid) * (bQ - bMid) >= 0) continue;
          const L = Math.hypot(Q[0] - P[0], Q[1] - P[1]);
          if (!bestG || L > bestG.L) bestG = { P, Q, L };
        }
        if (bestG) {
          const { P, Q, L } = bestG;
          const t = (bMid - ab(...P)[1]) / (ab(...Q)[1] - ab(...P)[1]);
          const nx = (Q[1] - P[1]) / L, ny = -(Q[0] - P[0]) / L;
          const cx = P[0] + (Q[0] - P[0]) * t + nx * 0.5, cy = P[1] + (Q[1] - P[1]) * t + ny * 0.5;
          const yaw = Math.atan2(-nx, ny);
          for (const k of style.gable) orn.push([k, cx, eave - 1.05, cy, yaw]);
        }
      }
    } else {
      const { ux, uy, vx, vy, aMin, aMax, bMin, bMax } = plan;
      const bMid = (bMin + bMax) / 2, over = 0.5;
      // Full lean, the same the wall tops take: at 0.7 the roof slid
      // off a leaning house by a third of its lean and left a gap.
      const pt = (a, b, yUp) => [ux * a + vx * b + leanX, yUp,
                                  uy * a + vy * b + leanY];
      const slopeLen = Math.hypot(plan.width / 2 + over, rise);
      // Fascia sometimes wears the faction accent (penny gold trim
      // in Cairnmarket, brass/rivet or obsidian in kit country).
      // Floored: the fascia faces sideways, gets only fill light, and
      // at roofTint x 0.55 a rotten roof's fascia read as a black band
      // across the whole eave.
      const fasciaRaw = hash2(b.cx, b.cy, 69) < 0.3
        ? accentTint.map(c => c * 0.8) : roofTint.map(c => c * 0.55);
      const fasciaLum = 0.2126 * fasciaRaw[0] + 0.7152 * fasciaRaw[1] + 0.0722 * fasciaRaw[2];
      const fasciaTint = fasciaRaw.map(c => c + Math.max(0, 0.34 - fasciaLum));
      const segs = Math.max(2, Math.ceil((plan.length + 2 * over) / 4));
      // Course rows baked into vertex tint: the slope is split
      // into shingle/thatch courses, each row's lower lip dark
      // (0.38x) rising to full tint at its head. Texture course
      // shadows alone mip away by 30 m; a value band every
      // ~0.5 m survives to 50 m+ and reads in flat light too.
      const courseLen = roofSurface === 'thatch' ? 0.73
        : roofSurface === 'roof_tin' ? 0 : 0.47;
      const rows = courseLen ? Math.max(2, Math.round(slopeLen / courseLen)) : 1;
      const lipTint = roofTint.map(c => c * 0.38);
      const under = decay.roofState !== 'sound'
        ? buckets.get('timber_beam#underlay') : null;
      // Deliberate missing sections, not confetti holes: audit
      // read small course-block holes + brown underlay as
      // clipping over an intact roof. Each ruined roof loses
      // 1-3 large rectangular sections (whole segment(s) x most
      // of the slope) exposing near-black interior 0.55 m below
      // the slope plane and bare rafters spanning the gap.
      // Collapsed roofs also cave: one segment range drops
      // toward the eave as a fallen slope, fascia gone there.
      // Forced opening buildings: every missing section on the
      // slope facing spawn, most of the slope gone. A hole on
      // the far slope is invisible from the street — that is
      // exactly how ruined roofs audited as intact.
      const facingSide = decay.forced && ctx.spawn
        ? ((vx * ctx.spawn.x + vy * ctx.spawn.y) >= bMid ? 1 : -1) : 0;
      const patchCount = decay.forced ? 3
        : decay.roofState === 'collapsed' ? 3
        : decay.roofState === 'ruined' ? 2
        : decay.roofState === 'weathered'
          ? (hash2(b.cx, b.cy, 130) < 0.65 ? 1 : 0) : 0;
      const patches = [];
      for (let pi = 0; pi < patchCount; pi++) {
        const pSide = decay.forced ? facingSide
          : hash2(b.cx + pi * 7, b.cy, 131) < 0.5 ? -1 : 1;
        const segSpan = decay.forced
          ? Math.max(2, Math.ceil(segs * 0.55))
          : decay.roofState === 'collapsed'
            ? 1 + Math.floor(hash2(b.cx, b.cy + pi, 132) * 2) : 1;
        const s0 = decay.forced
          ? Math.min(Math.max(0, segs - segSpan), pi)
          : Math.floor(hash2(b.cx + pi, b.cy + pi * 3, 133)
            * Math.max(1, segs - segSpan + 1));
        const rFrac = decay.forced ? 0.92
          : 0.45 + hash2(b.cx, b.cy + pi * 5, 134) * 0.55;
        const r0 = decay.forced ? 0
          : Math.floor(hash2(b.cx + pi * 11, b.cy, 135)
            * Math.max(1, rows * (1 - rFrac)));
        patches.push({ side: pSide, s0, s1: s0 + segSpan - 1,
                       r0, r1: Math.min(rows - 1, r0 + Math.ceil(rows * rFrac)) });
      }
      const inPatch = (side, s, row) => patches.some(p =>
        p.side === side && s >= p.s0 && s <= p.s1
        && row >= p.r0 && row <= p.r1);
      const cave = decay.roofState === 'collapsed' ? {
        side: decay.forced ? facingSide
          : hash2(b.cx, b.cy, 136) < 0.5 ? -1 : 1,
        s0: Math.floor(hash2(b.cx, b.cy, 137) * Math.max(1, segs - 1)),
      } : null;
      if (cave) cave.s1 = Math.min(segs - 1, cave.s0 + 1);
      for (const side of [-1, 1]) {
        const bEave = side < 0 ? bMin - over : bMax + over;
        for (let s = 0; s < segs; s++) {
          const a0 = aMin - over + (plan.length + 2 * over) * s / segs;
          const a1 = aMin - over + (plan.length + 2 * over) * (s + 1) / segs;
          const u0 = wrapUv(a0 / roofTile, 64), u1 = u0 + (a1 - a0) / roofTile;
          const vEave = slopeLen / roofTile;
          // Sag: ridge dips mid-span; collapsed end drops away
          // past its break point. Both vary along the ridge, so
          // the roofline is never a straight ruled line.
          const dropAt = a => {
            const f = (a - aMin) / Math.max(1, plan.length);
            let d = decay.sag * Math.sin(Math.PI * Math.min(1, Math.max(0, f)));
            // Roof pass: no slumped end. The folded half-roof read as a
            // torn sheet, not a collapse; damage is shown by the missing
            // sections and their bare rafters instead.
            return d;
          };
          const caved = cave && cave.side === side
            && s >= cave.s0 && s <= cave.s1;
          const at = (a, f) => pt(a, bMid + (bEave - bMid) * f,
            // The walls carry the eave: sag bows the ridge and fades to
            // nothing at the plate, so the eave never sinks into a wall.
            eave + rise * (1 - f) - dropAt(a) * (1 - f)
            - (caved ? 0.35 * f * f : 0)
            // jitter fades to zero at the ridge (f = 0): both slopes
            // share one ridge line instead of splitting open
            + (hash2(a * 3, side * 7 + f * 13, 70) - 0.5) * decay.jitter * 0.22 * f);
          // Charred interior ONLY under missing/caved sections.
          // A full-slope underlay tinted dull red audited as
          // flat red ribbons clipping through walls: the plane
          // showed under every eave overhang. Near-black brown,
          // never red — red lives deeper, as emissive glow.
          const segMissing = caved || patches.some(p =>
            p.side === side && s >= p.s0 && s <= p.s1);
          if (under && segMissing) {
            const c = [at(a0, 1), at(a1, 1), at(a1, 0), at(a0, 0)]
              .map(p => [p[0], p[1] - 0.55, p[2]]);
            const uv = [[u0, vEave], [u1, vEave], [u1, 0], [u0, 0]];
            const underTint = [0.05, 0.042, 0.036];
            if (side < 0) quad(under, c, uv, underTint);
            else quad(under, [c[1], c[0], c[3], c[2]],
                      [uv[1], uv[0], uv[3], uv[2]], underTint);
            // No emissive glow in roof gaps (Dec 2026): red planes
            // read as neon slashes. A broken roof opens onto dark.
          }
          // Rafters spanning each missing section: bare timbers
          // ridge-to-eave across the gap, some snapped short.
          for (const p of patches) {
            if (p.side !== side || s < p.s0 || s > p.s1) continue;
            const rb2 = buckets.get('rotting_wood#rafter');
            const fTop = p.r0 / rows, fBot = (p.r1 + 1) / rows;
            // A timber: top face and both cheeks, so it has thickness
            // from every street angle. side = horizontal unit across it.
            const beam = (A, B, side, w2, dep, tint) => {
              const sx = side[0] * w2, sz = side[2] * w2;
              const L0 = [A[0] - sx, A[1] - 0.04, A[2] - sz], L1 = [A[0] + sx, A[1] - 0.04, A[2] + sz];
              const H1 = [B[0] + sx, B[1] - 0.04, B[2] + sz], H0 = [B[0] - sx, B[1] - 0.04, B[2] - sz];
              const dn = q => [q[0], q[1] - dep, q[2]];
              const len = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]);
              const ruv = [[0, 0], [0.1, 0], [0.1, len / 2], [0, len / 2]];
              const rs = tint.map(c => c * 0.66);
              for (const f of [[L0, L1, H1, H0], [dn(L0), L0, H0, dn(H0)], [L1, dn(L1), dn(H1), H1]]) {
                const t = f[0] === L0 && f[1] === L1 ? tint : rs;
                quad(rb2, f, ruv, t);
                quad(rb2, [f[1], f[0], f[3], f[2]], ruv, t);
              }
            };
            const rt = [0.30, 0.24, 0.18];
            // The frame the rafters hang from: a purlin (or the ridge
            // beam) along the top of the gap and a plate along its foot,
            // so every timber is carried at both ends. Without them the
            // rafters stood in the air like a comb of spines.
            const across = [vx, 0, vy];
            beam(at(a0, fTop), at(a1, fTop), across, 0.11, 0.2, rt);
            beam(at(a0, fBot), at(a1, fBot), across, 0.1, 0.18, rt);
            for (let ra = a0 + 0.45; ra < a1; ra += 0.9) {
              const snapped = hash2(ra * 5, b.cy + side, 138) < 0.3;
              const hi = at(ra, fTop);
              let lo = at(ra, fBot);
              // A snapped rafter keeps its top joint and its broken end
              // hangs down into the room under its own weight.
              if (snapped) {
                const mid = at(ra, fTop + (fBot - fTop) * 0.5);
                lo = [mid[0], mid[1] - 0.9, mid[2]];
              }
              beam(lo, hi, [ux, 0, uy], 0.08, 0.16, rt);
            }
          }
          for (let row = 0; row < rows; row++) {
            if (inPatch(side, s, row)) continue;
            const f0 = row / rows, f1 = (row + 1) / rows; // 0 ridge, 1 eave
            const hi0 = at(a0, f0), hi1 = at(a1, f0);
            const lo0 = at(a0, f1), lo1 = at(a1, f1);
            const vHi = vEave * f0, vLo = vEave * f1;
            if (side < 0)
              roofQuad([lo0, lo1, hi1, hi0],
                   [[u0, vLo], [u1, vLo], [u1, vHi], [u0, vHi]],
                   [lipTint, lipTint, roofTint, roofTint]);
            else
              roofQuad([lo1, lo0, hi0, hi1],
                   [[u1, vLo], [u0, vLo], [u0, vHi], [u1, vHi]],
                   [lipTint, lipTint, roofTint, roofTint]);
          }
          const eave0 = pt(a0, bEave, eave);
          const eave1 = pt(a1, bEave, eave);
          // fascia: the eave's thickness, read from street level;
          // collapsed spans lose it in patches
          if (caved || inPatch(side, s, rows - 1)) continue;
          if (decay.roofState === 'collapsed'
              && hash2(b.cx + s, b.cy, 77) < 0.4) continue;
          const drop = 0.22;
          const f0 = [eave0[0], eave0[1] - drop, eave0[2]];
          const f1 = [eave1[0], eave1[1] - drop, eave1[2]];
          if (side < 0)
            roofQuad([f0, f1, eave1, eave0],
                 [[u0, vEave + drop / roofTile], [u1, vEave + drop / roofTile],
                  [u1, vEave], [u0, vEave]], fasciaTint);
          else
            roofQuad([f1, f0, eave0, eave1],
                 [[u1, vEave + drop / roofTile], [u0, vEave + drop / roofTile],
                  [u0, vEave], [u1, vEave]], fasciaTint);
        }
      }
      // ---- roof detail layers (Dec 2026) ----
      const ridgeDrop = a => {
        const f = (a - aMin) / Math.max(1, plan.length);
        let d = decay.sag * Math.sin(Math.PI * Math.min(1, Math.max(0, f)));
        return d;
      };
      const ridgeHole = sIdx => (cave && sIdx >= cave.s0 && sIdx <= cave.s1)
        || patches.some(p => p.r0 === 0 && sIdx >= p.s0 && sIdx <= p.s1);
      // Faction furniture on a pitched roof.
      const roofSound = decay.roofState === 'sound' || decay.roofState === 'weathered';
      if (style?.roof === 'brass_cupola' && roofSound) {
        // a brass ventilator astride the ridge, seated into the cap
        const aMid = (aMin + aMax) / 2;
        const sI = Math.floor((aMid - (aMin - over)) / (plan.length + 2 * over) * segs);
        if (!ridgeHole(sI) && plan.length > 5) {
          const c = pt(aMid, bMid, eave + rise - ridgeDrop(aMid) - 0.22);
          orn.push(['cupola', c[0], c[1], c[2], 0]);
        }
      }
      if (style?.roof === 'inverted_halo' && decay.roofState !== 'collapsed'
          && decay.wallState !== 'collapsed' && decay.wallState !== 'ruined'
          && eave - b.ground > 3.8) {
        // an inverted iron halo hung on the gable wall by a bracket
        for (const [aEnd, sgn] of [[aMin, -1], [aMax, 1]]) {
          if (hash2(aEnd, b.cy, 172) > 0.7) continue;
          const c = pt(aEnd + sgn * 0.5, bMid, eave - 1.05);
          const yaw = Math.atan2(-sgn * ux, sgn * uy); // local +z points at the wall
          orn.push(['halo_iron', c[0], c[1], c[2], yaw]);
          orn.push(['halo_glow', c[0], c[1], c[2], yaw]);
        }
      }
      // Any faction's own charms (Dec 2026, every region): style.ridge
      // names ornament kinds seated astride the ridge at mid-span,
      // style.gable kinds hung on the gable walls the way the halo is.
      if (style?.ridge && roofSound && plan.length > 5) {
        const aMid = (aMin + aMax) / 2;
        const sI = Math.floor((aMid - (aMin - over)) / (plan.length + 2 * over) * segs);
        if (!ridgeHole(sI)) {
          const c = pt(aMid, bMid, eave + rise - ridgeDrop(aMid) - 0.04);
          for (const k of style.ridge) orn.push([k, c[0], c[1], c[2], Math.atan2(-ux, uy)]);
        }
      }
      if (style?.gable && decay.roofState !== 'collapsed'
          && decay.wallState !== 'collapsed' && decay.wallState !== 'ruined'
          && eave - b.ground > 3.8) {
        for (const [aEnd, sgn] of [[aMin, -1], [aMax, 1]]) {
          if (hash2(aEnd, b.cy, 173) > 0.7) continue;
          const c = pt(aEnd + sgn * 0.5, bMid, eave - 1.05);
          const yaw = Math.atan2(-sgn * ux, sgn * uy);
          for (const k of style.gable) orn.push([k, c[0], c[1], c[2], yaw]);
        }
      }
      // Ridge cap: a rounded run of capping tiles, five facets of a
      // half-round, darker than the field. Broken where the ridge is.
      if (roofSurface !== 'thatch') {
        const capB = buckets.get(roofSurface === 'roof_tin' ? 'rust_metal#ridge' : 'roof_shingle#ridge');
        const capTint = roofTint.map(c => c * 0.62);
        const rc = roofSurface === 'roof_tin' ? 0.12 : 0.17;
        for (let sI = 0; sI < segs; sI++) {
          if (ridgeHole(sI)) continue;
          const a0 = aMin - over + (plan.length + 2 * over) * sI / segs;
          const a1 = aMin - over + (plan.length + 2 * over) * (sI + 1) / segs;
          const arc = k => { const t = Math.PI * k / 5; return [Math.cos(t) * rc, Math.sin(t) * rc * 0.85]; };
          for (let k = 0; k < 5; k++) {
            const [b0, y0] = arc(k), [b1, y1] = arc(k + 1);
            const P = (a, bb, yy) => pt(a, bMid + bb, eave + rise - ridgeDrop(a) + yy);
            quad(capB, [P(a0, b0, y0), P(a1, b0, y0), P(a1, b1, y1), P(a0, b1, y1)],
              [[a0 / 0.6, k * 0.2], [a1 / 0.6, k * 0.2], [a1 / 0.6, k * 0.2 + 0.2], [a0 / 0.6, k * 0.2 + 0.2]],
              capTint.map(c => c * (0.85 + 0.3 * Math.sin(Math.PI * (k + 0.5) / 5))));
          }
        }
      }
      // Barge boards: thick timber along both rakes of each gable,
      // standing proud of the wall, so a gable end has an edge and a
      // shadow line instead of a paper-thin triangle.
      const bargeB = buckets.get('timber_beam#barge');
      const bargeTint = roofTint.map(c => c * 0.7);
      // Only where the slope beside the board is still there: on a
      // collapsed or holed end the board stood alone in the air.
      const roofHoldsHere = decay.roofState === 'sound' || decay.roofState === 'weathered';
      for (const end of (roofHoldsHere ? [aMin - over * 0.6, aMax + over * 0.6] : [])) {
        const out = end < (aMin + aMax) / 2 ? -1 : 1;
        const sEnd = out < 0 ? 0 : segs - 1;
        for (const sideB of [-1, 1]) {
          if (patches.some(p => p.side === sideB && sEnd >= p.s0 && sEnd <= p.s1)) continue;
          const bE = sideB < 0 ? bMin - over : bMax + over;
          const yTop = eave + rise - ridgeDrop(end), yLow = eave;
          const lo = pt(end, bE, yLow), hi = pt(end, bMid, yTop);
          const t = 0.07 * out, dpt = 0.26;
          const face = [[lo[0] + ux * t, lo[1] - dpt, lo[2] + uy * t], [hi[0] + ux * t, hi[1] - dpt, hi[2] + uy * t],
                        [hi[0] + ux * t, hi[1] + 0.06, hi[2] + uy * t], [lo[0] + ux * t, lo[1] + 0.06, lo[2] + uy * t]];
          const L = Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]);
          const buv = [[0, 0], [L / 2, 0], [L / 2, 0.15], [0, 0.15]];
          quad(bargeB, face, buv, bargeTint);
          quad(bargeB, [face[1], face[0], face[3], face[2]], [buv[1], buv[0], buv[3], buv[2]], bargeTint);
        }
      }
      // Gutters on roofs that still hold: a half-round iron trough
      // under the fascia, sagging between brackets, sometimes torn
      // loose at one end and hanging.
      if (decay.roofState === 'sound' || decay.roofState === 'weathered') {
        const gutB = buckets.get('rust_metal#gutter');
        const gutTint = [0.34, 0.28, 0.24];
        for (const sideG of [-1, 1]) {
          if (hash2(b.cx + sideG, b.cy, 151) < 0.35) continue;
          const bE = sideG < 0 ? bMin - over - 0.06 : bMax + over + 0.06;
          const torn = hash2(b.cx, b.cy + sideG, 152) < 0.25;
          const n = Math.max(2, Math.ceil((plan.length + over) / 2));
          for (let i = 0; i < n; i++) {
            const fa = i / n, fb = (i + 1) / n;
            const A0 = aMin - over * 0.5 + (plan.length + over) * fa, A1 = aMin - over * 0.5 + (plan.length + over) * fb;
            const y = f => eave - 0.3
              - Math.sin(Math.PI * ((f * n) % 1)) * 0.05 - (torn ? Math.max(0, f - 0.6) * 1.8 : 0);
            for (let k = 0; k < 3; k++) {
              const t0 = Math.PI * k / 3, t1 = Math.PI * (k + 1) / 3, r = 0.09;
              const P = (a, f, t) => pt(a, bE + sideG * (Math.cos(t) * r), y(f) - Math.sin(t) * r);
              const gq = [P(A0, fa, t0), P(A1, fb, t0), P(A1, fb, t1), P(A0, fa, t1)];
              quad(gutB, gq, [[0, 0], [1, 0], [1, 0.1], [0, 0.1]], gutTint);
              quad(gutB, [gq[1], gq[0], gq[3], gq[2]], [[1, 0], [0, 0], [0, 0.1], [1, 0.1]], gutTint);
            }
          }
        }
      }
      // gable ends in the wall surface, at the footprint ends;
      // the collapsed end's gable is bitten down
      for (const end of [aMin, aMax]) {
        const endF = end === aMin ? 0 : 1;
        const bitten = decay.roofState === 'collapsed'
          && ((decay.breakSide > 0 && endF > decay.breakAt)
              || (decay.breakSide < 0 && endF < decay.breakAt));
        // The apex is the slope's own ridge height at this end, so the
        // gable closes on the roof with no slot between them.
        const apexH = eave + rise - ridgeDrop(end) - (bitten ? 0 : 0);
        const c0 = pt(end, bMin, eave), c1 = pt(end, bMax, eave);
        const apex = pt(end, bMid, apexH);
        const order = end === aMin ? [c1, c0, apex] : [c0, c1, apex];
        const gu = bb => bb / wallTile, gv = y => (y - b.ground) / wallTile;
        const guvs = end === aMin
          ? [[gu(bMax), gv(eave)], [gu(bMin), gv(eave)], [gu(bMid), gv(apexH)]]
          : [[gu(bMin), gv(eave)], [gu(bMax), gv(eave)], [gu(bMid), gv(apexH)]];
        tri(wb, order, guvs, wallTint);
      }
      // Chimney: a masonry stack built up from the foundation at
      // the gable end that still stands (gravity: it carries its
      // own weight to the ground, so a collapsed roof can never
      // leave it hanging in the air). Sometimes snapped short.
      const chimP = style?.roof === 'kiln_stack' ? 0.85 : style?.roof === 'clay_cap' ? 0.7 : 0.5;
      if (hash2(b.cx, b.cy, 78) < chimP) {
        const breakLeft = decay.roofState === 'collapsed' && decay.breakSide < 0;
        const breakRight = decay.roofState === 'collapsed' && decay.breakSide > 0;
        const useMin = breakRight ? true : breakLeft ? false : hash2(b.cx, b.cy, 79) < 0.5;
        const w2 = 0.34;
        const aC = useMin ? aMin + w2 + 0.05 : aMax - w2 - 0.05;
        const snapped = hash2(b.cx, b.cy, 80) < decay.level * 0.5;
        const ridgeAtEnd = eave + rise - ridgeDrop(useMin ? aMin : aMax);
        const cTop = snapped ? eave + rise * 0.55 : ridgeAtEnd + 1.15;
        const cBase = b.ground - 0.3; // seated below grade
        const cb = buckets.get(decay.level > 0.55 ? 'ruined_stone#chimney' : 'brick#chimney');
        const corners = [[-w2, -w2], [w2, -w2], [w2, w2], [-w2, w2]]
          .map(([da, db]) => pt(aC + da, bMid + db, 0));
        const vTop = (cTop - cBase) / 3;
        for (let i = 0; i < 4; i++) {
          const p0 = corners[i], p1 = corners[(i + 1) % 4];
          quad(cb,
            [[p0[0], cBase, p0[2]], [p1[0], cBase, p1[2]],
             [p1[0], cTop, p1[2]], [p0[0], cTop, p0[2]]],
            [[0, 0], [0.3, 0], [0.3, vTop], [0, vTop]],
            wallTint.map(c => c * 0.8));
        }
        quad(cb, corners.map(p => [p[0], cTop, p[2]]),
             [[0, 0], [0.3, 0], [0.3, 0.3], [0, 0.3]],
             [0.2, 0.18, 0.16]);
        const ccx = (corners[0][0] + corners[2][0]) / 2, ccz = (corners[0][2] + corners[2][2]) / 2;
        if (style?.roof === 'kiln_stack') {
          // iron hoops binding the stack, and a mouth still alight
          orn.push(['stack_band', ccx, cTop - 0.35, ccz, 0]);
          orn.push(['stack_band', ccx, eave + 0.3, ccz, 0]);
          if (!snapped) orn.push(['ember_mouth', ccx, cTop + 0.005, ccz, 0]);
        } else if (style?.roof === 'clay_cap' && !snapped) {
          orn.push(['clay_cap', ccx, cTop - 0.02, ccz, 0]);
        }
        if (ctx.placements) ctx.placements.push({ kind: 'chimney', x: (corners[0][0] + corners[2][0]) / 2,
          y: (corners[0][2] + corners[2][2]) / 2, base: cBase, top: cTop, support: b.ground, attached: true });
      }
    }

    let perimeter = 0;
    let longest = null;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      const edge = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (!longest || edge > longest.edge) longest = { i, edge, p, q };
    }
    // Horned ridge finials removed (Dec 2026): read as weird spikes
    // on every roofline. Ridge caps and barge boards carry the
    // silhouette now.
    // Occult sigil scratched glowing on some walls (violet for
    // demonic kits, ember-red elsewhere): a small diamond mark.
    // Restraint pass: one mark in ~25 buildings, never forced onto
    // the spawn street. A sigil is a find, not wallpaper.
    if (longest && hash2(b.cx, b.cy, 143) < 0.04) {
      // Forced: sigil on the wall facing spawn, large enough
      // to read across the street.
      let sigilEdge = longest;
      if (decay.forced && ctx.spawn) {
        let bestScore = -2;
        for (let i2 = 0; i2 < pts.length; i2++) {
          const p2 = pts[i2], q2 = pts[(i2 + 1) % pts.length];
          const e2 = Math.hypot(q2[0] - p2[0], q2[1] - p2[1]);
          if (e2 < 3) continue;
          const nx2 = (q2[1] - p2[1]) / e2, ny2 = -(q2[0] - p2[0]) / e2;
          const mx = (p2[0] + q2[0]) / 2, my = (p2[1] + q2[1]) / 2;
          const dl = Math.hypot(ctx.spawn.x - mx, ctx.spawn.y - my) || 1;
          const score = (nx2 * (ctx.spawn.x - mx) + ny2 * (ctx.spawn.y - my)) / dl;
          if (score > bestScore) { bestScore = score; sigilEdge = { p: p2, q: q2, edge: e2 }; }
        }
      }
      const { p, q, edge } = sigilEdge;
      const nx = (q[1] - p[1]) / edge, ny = -(q[0] - p[0]) / edge;
      const f = 0.3 + hash2(b.cx, b.cy, 144) * 0.4;
      const bx = p[0] + (q[0] - p[0]) * f, by = p[1] + (q[1] - p[1]) * f;
      // Metres across, not centimetres: a 1.24 m diamond at
      // street distance audited as no sigil at all. Forced
      // walls carry a 2.3 m ring — char backing, emissive
      // diamond, char heart, emissive cross — layered off
      // the wall so no layer z-fights or clips the texture.
      const cy = b.ground + (decay.forced ? 3.0 : 2.0);
      const r = decay.forced ? 1.15 : 0.5;
      const sb = buckets.get(kit === 'demonic-cyberpunk' ? 'glow:sigil' : 'glow:blood');
      const charB = buckets.get('timber_beam#underlay');
      const dx = (q[0] - p[0]) / edge, dy = (q[1] - p[1]) / edge;
      const ptS = (along, up, off) =>
        [bx + dx * along + nx * off, up, by + dy * along + ny * off];
      const diamond = (bucket, rr, off, tint) =>
        quad(bucket, [ptS(0, cy - rr, off), ptS(rr, cy, off),
                      ptS(0, cy + rr, off), ptS(-rr, cy, off)],
             [[0, 0], [1, 0], [1, 1], [0, 1]], tint);
      diamond(charB, r * 1.18, 0.10, [0.05, 0.042, 0.036]);
      diamond(sb, r, 0.15, [1, 1, 1]);
      diamond(charB, r * 0.62, 0.20, [0.05, 0.042, 0.036]);
      const bw = r * 0.09;
      quad(sb, [ptS(-r * 0.72, cy - bw, 0.25), ptS(r * 0.72, cy - bw, 0.25),
                ptS(r * 0.72, cy + bw, 0.25), ptS(-r * 0.72, cy + bw, 0.25)],
           [[0, 0], [1, 0], [1, 1], [0, 1]], [1, 1, 1]);
      quad(sb, [ptS(-bw, cy - r * 0.72, 0.25), ptS(bw, cy - r * 0.72, 0.25),
                ptS(bw, cy + r * 0.72, 0.25), ptS(-bw, cy + r * 0.72, 0.25)],
           [[0, 0], [1, 0], [1, 1], [0, 1]], [1, 1, 1]);
    }

    // Walls, walking the perimeter so texture runs unbroken round.
    // Segmented (~4.5 m) with a grime-darkened lower band, ragged
    // tops, openings, grime patches, banners and lean-tos hung on
    // the longest edge.
    // Withered geometry (Dec 2026): no wall meets its neighbour in a
    // clean 90-degree arris. Each corner is worn back into a chamfer
    // of uneven width, and every wall bows: a third row of vertices
    // at mid-height is pushed out (or sucked in) by an amount that
    // grows with decay and goes to zero at the corners, so adjacent
    // walls still meet. Displacement depends only on the edge and the
    // fraction along it, so segment seams stay closed.
    const nE = pts.length;
    const edgeLen = i => { const p = pts[i], q = pts[(i + 1) % nE];
      return Math.hypot(q[0] - p[0], q[1] - p[1]); };
    const chamfer = pts.map((p, i) => {
      const e0 = edgeLen((i - 1 + nE) % nE), e1 = edgeLen(i);
      if (Math.min(e0, e1) < 2.2) return 0;
      return Math.min(0.42, Math.min(e0, e1) * 0.09)
        * (0.45 + hash2(p[0], p[1], 171) * (0.7 + decay.level * 0.8));
    });
    const bow = pts.map((p, i) => (hash2(p[0] + 3.1, p[1], 172) - 0.32)
      * (0.07 + decay.level * 0.30) * Math.min(1, edgeLen(i) / 6));
    // Point on wall i at fraction f (0..1 of the chamfer-trimmed edge).
    const wallAt = (i, f) => {
      const p = pts[i], q = pts[(i + 1) % nE];
      const tp = topAt[i], tq = topAt[(i + 1) % nE];
      const e = edgeLen(i);
      const fa = e > 0 ? chamfer[i] / e : 0, fb = e > 0 ? 1 - chamfer[(i + 1) % nE] / e : 1;
      const g = fa + (fb - fa) * f;
      return {
        x: p[0] + (q[0] - p[0]) * g, y: p[1] + (q[1] - p[1]) * g,
        tx: tp.x + (tq.x - tp.x) * g, ty: tp.y + (tq.y - tp.y) * g,
        th: tp.h + (tq.h - tp.h) * g, g,
      };
    };
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      const edge = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (edge < 0.4) { perimeter += edge; continue; }
      const gb = Math.min(base, ctx.heightAt(p[0], p[1]) - 0.4,
                          ctx.heightAt(q[0], q[1]) - 0.4);
      const nx = (q[1] - p[1]) / edge, ny = -(q[0] - p[0]) / edge; // outward
      // Worn corner at the start of this wall: a narrow face joining
      // the previous wall's end to this one's start, lighter where
      // weather and shoulders have rubbed it.
      if (chamfer[i] > 0) {
        const prev = (i - 1 + nE) % nE;
        const a0 = wallAt(prev, 1), a1 = wallAt(i, 0);
        const cgb = Math.min(base, ctx.heightAt(a0.x, a0.y) - 0.4);
        const cu0 = wrapUv(perimeter / wallTile, 64), cu1 = cu0 + chamfer[i] * 1.4 / wallTile;
        const bandC = Math.min(cgb + 1.15, (a0.th + a1.th) / 2 - 0.3);
        const wear = wallTint.map(c => c * 1.06);
        quad(wb, [[a0.x, cgb, a0.y], [a1.x, cgb, a1.y], [a1.tx, bandC, a1.ty], [a0.tx, bandC, a0.ty]],
          [[cu0, 0], [cu1, 0], [cu1, (bandC - b.ground) / wallTile], [cu0, (bandC - b.ground) / wallTile]],
          wallTint.map(c => c * 0.6));
        quad(wb, [[a0.tx, bandC, a0.ty], [a1.tx, bandC, a1.ty],
                  [a1.tx, a1.th - 0.08, a1.ty], [a0.tx, a0.th - 0.08, a0.ty]],
          [[cu0, (bandC - b.ground) / wallTile], [cu1, (bandC - b.ground) / wallTile],
           [cu1, (a1.th - b.ground) / wallTile], [cu0, (a0.th - b.ground) / wallTile]], wear);
      }
      const segsW = Math.max(1, Math.ceil(edge / 4.5));
      for (let s = 0; s < segsW; s++) {
        const f0 = s / segsW, f1 = (s + 1) / segsW;
        const w0 = wallAt(i, f0), w1 = wallAt(i, f1);
        const x0 = w0.x, y0 = w0.y, x1 = w1.x, y1 = w1.y;
        const tx0 = w0.tx, ty0 = w0.ty, tx1 = w1.tx, ty1 = w1.ty;
        const sagDip = decay.level * 0.22 * Math.sin(Math.PI * (f0 + f1) / 2);
        const th0 = w0.th - sagDip;
        const th1 = w1.th - sagDip;
        const shade = 0.84 + hash2(b.cx + i * 13 + s, b.cy, 81) * 0.24;
        const u0 = wrapUv((perimeter + chamfer[i] + (edge - chamfer[i]
          - chamfer[(i + 1) % nE]) * f0) / wallTile, 64);
        const u1 = u0 + Math.hypot(x1 - x0, y1 - y0) / wallTile;
        const bandY = Math.min(gb + 1.15, (th0 + th1) / 2 - 0.3);
        // mid row, bowed out along the wall normal
        const b0 = bow[i] * Math.sin(Math.PI * f0), b1 = bow[i] * Math.sin(Math.PI * f1);
        const mid0 = bandY + (th0 - bandY) * 0.55, mid1 = bandY + (th1 - bandY) * 0.55;
        const mx0 = x0 + (tx0 - x0) * 0.55 + nx * b0, my0 = y0 + (ty0 - y0) * 0.55 + ny * b0;
        const mx1 = x1 + (tx1 - x1) * 0.55 + nx * b1, my1 = y1 + (ty1 - y1) * 0.55 + ny * b1;
        const vB = (bandY - b.ground) / wallTile;
        // lower band: grime, ash drift, damp — always darker
        quad(wb,
          [[x0, gb, y0], [x1, gb, y1],
           [tx1, bandY, ty1], [tx0, bandY, ty0]],
          [[u0, (gb - b.ground) / wallTile], [u1, (gb - b.ground) / wallTile],
           [u1, vB], [u0, vB]],
          wallTint.map(c => c * shade * 0.58));
        const tMid = wallTint.map(c => c * shade * 0.95);
        quad(wb,
          [[tx0, bandY, ty0], [tx1, bandY, ty1], [mx1, mid1, my1], [mx0, mid0, my0]],
          [[u0, vB], [u1, vB], [u1, (mid1 - b.ground) / wallTile], [u0, (mid0 - b.ground) / wallTile]],
          [wallTint.map(c => c * shade * 0.9), wallTint.map(c => c * shade * 0.9), tMid, tMid]);
        quad(wb,
          [[mx0, mid0, my0], [mx1, mid1, my1], [tx1, th1, ty1], [tx0, th0, ty0]],
          [[u0, (mid0 - b.ground) / wallTile], [u1, (mid1 - b.ground) / wallTile],
           [u1, (th1 - b.ground) / wallTile], [u0, (th0 - b.ground) / wallTile]],
          [tMid, tMid, wallTint.map(c => c * shade), wallTint.map(c => c * shade)]);
        if (plan.flat && th0 > gb + 3) {
          // Coping: a projecting cap along the wall top, so a flat
          // roofline has a lip and a shadow line instead of a box edge.
          const copB = buckets.get('worn_stone#coping');
          const o = 0.16, ch = 0.32;
          const c0 = [tx0 + nx * o, th0 - ch, ty0 + ny * o], c1 = [tx1 + nx * o, th1 - ch, ty1 + ny * o];
          const c2 = [tx1 + nx * o, th1 + 0.08, ty1 + ny * o], c3 = [tx0 + nx * o, th0 + 0.08, ty0 + ny * o];
          const i2 = [tx1 - nx * 0.05, th1 + 0.08, ty1 - ny * 0.05], i3 = [tx0 - nx * 0.05, th0 + 0.08, ty0 - ny * 0.05];
          const copT = wallTint.map(c => c * 0.78);
          quad2(copB, [c0, c1, c2, c3], [[u0, 0], [u1, 0], [u1, 0.12], [u0, 0.12]], copT);
          quad2(copB, [c3, c2, i2, i3], [[u0, 0], [u1, 0], [u1, 0.08], [u0, 0.08]], copT.map(c => c * 1.1));
          quad2(copB, [[tx0, th0 - ch, ty0], [tx1, th1 - ch, ty1], c1, c0], [[u0, 0], [u1, 0], [u1, 0.06], [u0, 0.06]], copT.map(c => c * 0.5));
        }
        if (plan.flat && s > 0 && th0 > gb + 5) {
          // Tapered buttress at every bay line: deep at the foot,
          // thin under the coping.
          const btB = buckets.get(wallSurface + '#buttress');
          const hw = 0.32, d0 = 0.62, d1 = 0.14, topB = th0 - 0.45;
          const dx = (x1 - x0), dy = (y1 - y0), dl = Math.hypot(dx, dy) || 1;
          const ex = dx / dl * hw, ey = dy / dl * hw;
          const L0 = [x0 - ex, gb, y0 - ey], R0 = [x0 + ex, gb, y0 + ey];
          const L1 = [tx0 - ex, topB, ty0 - ey], R1 = [tx0 + ex, topB, ty0 + ey];
          const out = (p, d) => [p[0] + nx * d, p[1], p[2] + ny * d];
          const bT = wallTint.map(c => c * shade * 0.92);
          const vT = (topB - b.ground) / wallTile;
          quad2(btB, [out(L0, d0), out(R0, d0), out(R1, d1), out(L1, d1)], [[0, 0], [0.2, 0], [0.2, vT], [0, vT]], bT);
          quad2(btB, [L0, out(L0, d0), out(L1, d1), L1], [[0, 0], [0.2, 0], [0.2, vT], [0, vT]], bT.map(c => c * 0.8));
          quad2(btB, [out(R0, d0), R0, R1, out(R1, d1)], [[0, 0], [0.2, 0], [0.2, vT], [0, vT]], bT.map(c => c * 0.8));
          quad2(btB, [out(L1, d1), out(R1, d1), R1, L1], [[0, 0], [0.2, 0], [0.2, 0.05], [0, 0.05]], bT.map(c => c * 1.1));
        }
        // grime/mould patch climbing from the foot or under eave
        // rot runs down from the eave too: a dark wet band under the
        // gutter line, streaked as it drains (rot pass)
        if (hash2(b.cx + i * 3 + s * 5, b.cy, 86) < 0.35 + decay.level * 0.6) {
          const gb3 = buckets.get('grime_mold_decal');
          const eTop = Math.min(th0, th1) - 0.08;
          // kept to a band under the gutter: a deeper drop read as a black
          // slab over the whole upper storey (opaque decal, dark texture)
          const drop = 0.6 + hash2(x1, y1, 87) * (0.6 + decay.level * 0.8);
          const eBot = Math.max(gb + 0.5, eTop - drop);
          if (eTop - eBot > 0.5)
            quad(gb3,
              [[x0 + nx * 0.035, eBot, y0 + ny * 0.035], [x1 + nx * 0.035, eBot, y1 + ny * 0.035],
               [x1 + nx * 0.035, eTop, y1 + ny * 0.035], [x0 + nx * 0.035, eTop, y0 + ny * 0.035]],
              [[0, 0.9], [Math.hypot(x1 - x0, y1 - y0) / 2.4, 0.9],
               [Math.hypot(x1 - x0, y1 - y0) / 2.4, 0.9 + (eTop - eBot) / 1.6], [0, 0.9 + (eTop - eBot) / 1.6]],
              [0.74, 0.77, 0.66]);
        }
        if (hash2(b.cx + i * 7 + s * 3, b.cy, 82) < 0.5 + decay.level * 0.5) {
          const gb2 = buckets.get('grime_mold_decal');
          const gh = 0.9 + hash2(x0, y0, 83) * (1.2 + decay.level * 1.8);
          const inset = 0.12 + hash2(x0, y0, 84) * 0.25;
          const gx0 = x0 + (x1 - x0) * inset + nx * 0.04;
          const gy0 = y0 + (y1 - y0) * inset + ny * 0.04;
          const gx1 = x0 + (x1 - x0) * (1 - inset) + nx * 0.04;
          const gy1 = y0 + (y1 - y0) * (1 - inset) + ny * 0.04;
          const topY = Math.min(gb + gh, Math.min(th0, th1) - 0.15);
          if (topY > gb + 0.4)
            quad(gb2,
              [[gx0, gb + 0.05, gy0], [gx1, gb + 0.05, gy1],
               [gx1, topY, gy1], [gx0, topY, gy0]],
              [[0, 0], [1.4, 0], [1.4, gh / 1.6], [0, gh / 1.6]],
              [0.55, 0.58, 0.48]);
        }
      }
      // openings: door on the longest edge, windows in rows;
      // lit, dark, or boarded by decay
      const rowsW = b.height > 8.5 ? 2 : 1;
      const cols = Math.min(4, Math.floor(edge / 4.2));
      for (let cix = 0; cix < cols; cix++) {
        const f = (cix + 0.5) / cols;
        const cxp = p[0] + (q[0] - p[0]) * f, cyp = p[1] + (q[1] - p[1]) * f;
        const dx = (q[0] - p[0]) / edge, dy = (q[1] - p[1]) / edge;
        const wallTopHere = topAt[i].h + (topAt[(i + 1) % nE].h - topAt[i].h) * f;
        for (let r = 0; r < rowsW; r++) {
          const isDoor = r === 0 && i === longest.i && cix === Math.floor(cols / 2)
            && hash2(b.cx, b.cy, 85) < 0.85;
          const sill = b.ground + (isDoor ? 0.05 : 1.35 + r * 2.9);
          const oh = isDoor ? 2.15 : 1.25, ow = isDoor ? 1.05 : 0.92;
          if (sill + oh > wallTopHere - 0.25) continue;
          if (!isDoor && hash2(cxp, cyp + r, 86) < 0.22) continue; // blank stretch
          const off = 0.05;
          const corner = (along, up, o) => [cxp + dx * along + nx * o, up,
                                             cyp + dy * along + ny * o];
          const frame = buckets.get(decay.level > 0.5 ? 'rotting_wood#frame' : 'timber_beam#frame');
          quad(frame,
            [corner(-ow / 2 - 0.09, sill - 0.09, off), corner(ow / 2 + 0.09, sill - 0.09, off),
             corner(ow / 2 + 0.09, sill + oh + 0.09, off), corner(-ow / 2 - 0.09, sill + oh + 0.09, off)],
            [[0, 0], [0.6, 0], [0.6, 0.8], [0, 0.8]], wallTint.map(c => c * 0.55));
          const roll = hash2(cxp * 3, cyp + r * 7, 87);
          const boardedP = 0.14 + decay.level * 0.45;
          const litP = decay.wallState === 'collapsed' ? 0.02 : 0.20;
          const inner = isDoor ? buckets.get('rotting_wood#door')
            : roll < boardedP ? buckets.get('rotting_wood#boarded')
            : roll < boardedP + litP * 0.35 ? buckets.get('glow:blood#pane')
            : roll < boardedP + litP ? buckets.get('glow:window#pane')
            : buckets.get('glow:darkGlass#pane');
          quad(inner,
            [corner(-ow / 2, sill, off + 0.015), corner(ow / 2, sill, off + 0.015),
             corner(ow / 2, sill + oh, off + 0.015), corner(-ow / 2, sill + oh, off + 0.015)],
            [[0, 0], [0.5, 0], [0.5, 0.7], [0, 0.7]],
            isDoor || roll < boardedP ? wallTint.map(c => c * 0.7) : [1, 1, 1]);
          // door step + threshold wear
          if (isDoor) {
            const sb = buckets.get('ash_dirt#step');
            quad(sb,
              [corner(-0.8, b.ground + 0.06, 0.05), corner(0.8, b.ground + 0.06, 0.05),
               corner(0.8, b.ground + 0.02, 1.0), corner(-0.8, b.ground + 0.02, 1.0)],
              [[0, 0], [0.7, 0], [0.7, 0.4], [0, 0.4]], [0.8, 0.78, 0.74]);
          }
        }
      }
      perimeter += edge;
    }

    // Banner / mourning veil on the longest edge: faction accent
    // over veil black in Cairnmarket, kit colours elsewhere.
    if (longest && longest.edge > 6 && hash2(b.cx, b.cy, 88) < 0.42) {
      const { p, q, edge } = longest;
      const nx = (q[1] - p[1]) / edge, ny = -(q[0] - p[0]) / edge;
      const dx = (q[0] - p[0]) / edge, dy = (q[1] - p[1]) / edge;
      const f = 0.22 + hash2(b.cx, b.cy, 89) * 0.5;
      const cxp = p[0] + (q[0] - p[0]) * f, cyp = p[1] + (q[1] - p[1]) * f;
      const topY = Math.min(eave - 0.35, b.ground + b.height - 0.6);
      const bw = 0.95, bh = 1.7;
      const cloth = buckets.get('cloth');
      const corner = (along, up, o) => [cxp + dx * along + nx * o, up,
                                         cyp + dy * along + ny * o];
      const upper = kit === 'demonic-cyberpunk' ? [0.24, 0.14, 0.38]
        : kit === 'rusty-ferrous' ? [0.5, 0.3, 0.18]
        : accentTint.map(c => c * 0.85);
      quad(cloth,
        [corner(-bw / 2, topY - bh * 0.45, 0.34), corner(bw / 2, topY - bh * 0.45, 0.34),
         corner(bw / 2, topY, 0.16), corner(-bw / 2, topY, 0.16)],
        [[0, 0], [1, 0], [1, 1], [0, 1]], upper);
      quad(cloth,
        [corner(-bw / 2, topY - bh, 0.46), corner(bw / 2, topY - bh, 0.46),
         corner(bw / 2, topY - bh * 0.45, 0.34), corner(-bw / 2, topY - bh * 0.45, 0.34)],
        [[0, 0], [1, 0], [1, 1], [0, 1]],
        kit === 'cairn-penny' ? veilTint : upper.map(c => c * 0.55));
      // hanging pole
      const pole = buckets.get('timber_beam#bannerpole');
      quad(pole,
        [corner(-bw / 2 - 0.25, topY + 0.02, 0.16), corner(bw / 2 + 0.25, topY + 0.02, 0.16),
         corner(bw / 2 + 0.25, topY + 0.12, 0.16), corner(-bw / 2 - 0.25, topY + 0.12, 0.16)],
        [[0, 0], [1, 0], [1, 0.1], [0, 0.1]], wallTint.map(c => c * 0.6));
    }
    // Lean-to against the longest edge on some houses
    if (longest && longest.edge > 7 && hash2(b.cx, b.cy, 90) < 0.26
        && decay.wallState !== 'collapsed') {
      const { p, q, edge } = longest;
      const nx = (q[1] - p[1]) / edge, ny = -(q[0] - p[0]) / edge;
      const f0 = 0.15 + hash2(b.cx, b.cy, 91) * 0.3, f1 = f0 + 0.38;
      const ax = p[0] + (q[0] - p[0]) * f0, ay = p[1] + (q[1] - p[1]) * f0;
      const bx2 = p[0] + (q[0] - p[0]) * f1, by2 = p[1] + (q[1] - p[1]) * f1;
      const hi = b.ground + Math.min(3.1, b.height * 0.55);
      const lo = b.ground + 2.15;
      const lb = buckets.get(decay.level > 0.45 ? 'broken_roof#leanto' : 'rotting_wood#leanto');
      quad(lb,
        [[ax + nx * 2.3, lo, ay + ny * 2.3], [bx2 + nx * 2.3, lo, by2 + ny * 2.3],
         [bx2 + nx * 0.1, hi, by2 + ny * 0.1], [ax + nx * 0.1, hi, ay + ny * 0.1]],
        [[0, 0], [2, 0], [2, 0.8], [0, 0.8]], roofTint.map(c => c * 1.15));
      // Two posts carry the low edge to the ground (it hung in the air).
      const pb = buckets.get('rotting_wood#debris');
      for (const [px0, py0] of [[ax + nx * 2.15, ay + ny * 2.15], [bx2 + nx * 2.15, by2 + ny * 2.15]]) {
        const g0 = restHeight(ctx, px0, py0, 0.12);
        const s0 = 0.08, ex = (q[0] - p[0]) / edge * s0, ey = (q[1] - p[1]) / edge * s0;
        const c4 = [[px0 - ex - nx * s0, py0 - ey - ny * s0], [px0 + ex - nx * s0, py0 + ey - ny * s0],
                    [px0 + ex + nx * s0, py0 + ey + ny * s0], [px0 - ex + nx * s0, py0 - ey + ny * s0]];
        for (let k = 0; k < 4; k++) {
          const A = c4[k], B = c4[(k + 1) % 4];
          quad(pb, [[A[0], g0, A[1]], [B[0], g0, B[1]], [B[0], lo + 0.02, B[1]], [A[0], lo + 0.02, A[1]]],
            [[0, 0], [0.12, 0], [0.12, (lo - g0) / 2], [0, (lo - g0) / 2]], [0.5, 0.42, 0.34]);
        }
      }
    }
    // Cairn at a corner: stacked stones, the Penny Mourners' mark
    if (kit === 'cairn-penny' && hash2(b.cx, b.cy, 92) < 0.34) {
      const p = pts[Math.floor(hash2(b.cx, b.cy, 93) * pts.length) % pts.length];
      const dirx = p[0] - b.cx, diry = p[1] - b.cy;
      const dl = Math.hypot(dirx, diry) || 1;
      const cxp = p[0] + dirx / dl * 1.3, cyp = p[1] + diry / dl * 1.3;
      const g = Math.max(ctx.heightAt(cxp, cyp), ctx.waterLevel + 0.2);
      const cb = buckets.get('ruined_stone#cairn');
      let y = g;
      for (let i = 0; i < 4; i++) {
        const r = 0.55 - i * 0.11, h = 0.34 - i * 0.05;
        chunk(cb, cxp, cyp, y, r, h, hash2(cxp, cyp + i, 94) * 3,
              [0.95, 0.92, 0.88], fallbackTiling('ruined_stone'));
        y += h * 0.82;
      }
      // a penny-gold ribbon tied at the top stone
      const cloth = buckets.get('cloth');
      quad(cloth,
        [[cxp - 0.05, y - 0.42, cyp], [cxp + 0.09, y - 0.42, cyp],
         [cxp + 0.09, y + 0.05, cyp], [cxp - 0.05, y + 0.05, cyp]],
        [[0, 0], [1, 0], [1, 1], [0, 1]], accentTint);
    }
    // Rubble + debris at the foot, scaled by decay
    // Restraint pass: rubble reads as a heap at the wall foot, not a
    // field of lumps across the street.
    const rubbleN = decay.roofState === 'collapsed' ? 12
      : decay.roofState === 'ruined' ? 7 : decay.roofState === 'weathered' ? 3 : 1;
    for (let i = 0; i < rubbleN; i++) {
      const p = pts[Math.floor(hash2(b.cx + i, b.cy, 95) * pts.length) % pts.length];
      const dirx = p[0] - b.cx, diry = p[1] - b.cy;
      const dl = Math.hypot(dirx, diry) || 1;
      const dist = 0.6 + hash2(b.cx, b.cy + i, 96) * 2.6;
      const cxp = p[0] + dirx / dl * dist + (hash2(cxpSeed(b, i), i, 97) - 0.5) * 2;
      const cyp = p[1] + diry / dl * dist + (hash2(i, cypSeed(b, i), 98) - 0.5) * 2;
      const kind = hash2(cxp, cyp, 99);
      const surf = kind < 0.55 ? 'ruined_stone#rubble'
        : kind < 0.8 ? 'rotting_wood#debris' : 'ash_dirt#rubble';
      const r = 0.42 + hash2(cxp, cyp, 100) * (decay.roofState === 'collapsed' ? 1.5 : 0.95);
      const g = restHeight(ctx, cxp, cyp, r);
      chunk(buckets.get(surf), cxp, cyp, g, r, r * (0.45 + hash2(cxp, cyp, 101) * 0.5),
            hash2(cxp, cyp, 102) * 6.28,
            wallTint.map(c => c * (0.75 + hash2(cxp, cyp, 103) * 0.4)),
            fallbackTiling(surf.split('#')[0]));
    }
    function cxpSeed(bb, i) { return bb.cx + i * 3.7; }
    function cypSeed(bb, i) { return bb.cy - i * 2.9; }
  });
  const group = buckets.build({ castShadow: true, receiveShadow: true });
  if (group && orn.length) group.add(buildOrnaments(orn));
  // Red light spilling from the nearest forced roof gaps onto
  // walls and street — emissive quads alone don't light the
  // ruin around them. Three lights, opening chunk only.
  if (group && glowLights.length) {
    glowLights.sort((a, b2) => a.d - b2.d);
    for (const gl of glowLights.slice(0, 3)) {
      const light = new THREE.PointLight(0xff2a14, 42, 26, 2);
      light.position.set(gl.x, gl.y, gl.z);
      light.userData.surface = 'glow:gaplight';
      group.add(light);
    }
  }
  return group;
}

// Faction roof furniture as instanced soft geometry, one mesh per
// kind. Pieces are authored base-at-origin; yaw turns local +z.
const ORNAMENT_KINDS = {
  ember_mouth: () => [softCylinder(0.25, 0.25, 0.05, 20, 0.02), glowMaterial('ember')],
  stack_band: () => {
    const g = new THREE.TorusGeometry(0.47, 0.05, 8, 28); g.rotateX(Math.PI / 2);
    return [g, surfaceMaterial('heavy_rust', { vertexColors: false })];
  },
  kiln_stack: () => {
    const g = softCylinder(0.58, 0.42, 3.4, 20, 0.06); g.translate(0, 1.7, 0);
    const lip = new THREE.TorusGeometry(0.44, 0.07, 8, 24); lip.rotateX(Math.PI / 2); lip.translate(0, 3.38, 0);
    return [scaleUv(merge([g, lip]), 1 / fallbackTiling('kiln_black_brick'), 1 / fallbackTiling('kiln_black_brick')),
      surfaceMaterial('kiln_black_brick', { vertexColors: false })];
  },
  clay_cap: () => [lathe([[0, 0.44], [0.16, 0.41], [0.32, 0.3], [0.44, 0.12], [0.47, 0.02],
    [0.47, -0.04], [0, -0.04]], 18), surfaceMaterial('ruined_stone', { vertexColors: false })],
  cupola: () => [lathe([[0, 2.0], [0.035, 1.98], [0.05, 1.78], [0.15, 1.7], [0.4, 1.46],
    [0.5, 1.3], [0.5, 1.22], [0.42, 1.18], [0.42, 0.62], [0.56, 0.54], [0.56, 0.4],
    [0.64, 0.3], [0.64, 0], [0, 0]], 22), surfaceMaterial('tarnished_brass', { vertexColors: false })],
  halo_iron: () => {
    const ring = new THREE.TorusGeometry(0.82, 0.065, 10, 40);
    const spike = new THREE.ConeGeometry(0.09, 0.7, 12); spike.rotateX(Math.PI); spike.translate(0, -1.15, 0);
    const arm = softCylinder(0.045, 0.045, 0.55, 10, 0.015); arm.rotateX(Math.PI / 2); arm.translate(0, 0.82, 0.27);
    const strap = softCylinder(0.04, 0.04, 0.55, 10, 0.015); strap.rotateX(Math.PI / 2); strap.translate(0, -0.82, 0.27);
    return [merge([ring, spike, arm, strap]), surfaceMaterial('blackened_metal', { vertexColors: false })];
  },
  halo_glow: () => [new THREE.TorusGeometry(0.68, 0.025, 8, 40), glowMaterial('ember')],
  // Princes of the Living Dark: pale ribs arched over the ridge, the
  // roof a body the house lives inside, and a folded wing on the
  // gable with one cold eye between the folds.
  rib_crest: () => {
    const ribs = [-0.42, 0, 0.42].map(z => {
      const t = new THREE.TorusGeometry(0.6, 0.055, 8, 28, Math.PI + 1.2);
      t.rotateZ(-0.6); t.translate(0, 0, z); return t;
    });
    const spine = softCylinder(0.07, 0.07, 1.04, 10, 0.02); spine.rotateX(Math.PI / 2); spine.translate(0, 0.6, 0);
    return [merge([...ribs, spine]), surfaceMaterial('salt_white_stone', { vertexColors: false })];
  },
  wing_fold: () => {
    const wing = s => {
      const g = roundedBox(0.86, 1.4, 0.07, 0.03); g.translate(s * 0.4, -0.1, 0);
      g.rotateY(-s * 0.55); g.translate(0, 0, 0.18); return g;
    };
    const spar = softCylinder(0.05, 0.05, 1.3, 10, 0.015); spar.rotateZ(Math.PI / 2); spar.translate(0, 0.62, 0.22);
    const arm = roundedBox(0.12, 0.12, 0.55, 0.03); arm.translate(0, 0.62, 0.3);
    return [merge([wing(1), wing(-1), spar, arm]), surfaceMaterial('demonic_obsidian', { vertexColors: false })];
  },
  wing_eye: () => [new THREE.TorusGeometry(0.13, 0.035, 8, 24), glowMaterial('pale')],
  // Saints of the Last Bed: an iron finial on the ridge holding one
  // fever pearl, and a washed shroud hung from the gable to dry.
  pearl_finial: () => {
    const g = lathe([[0, 1.05], [0.05, 1.0], [0.07, 0.78], [0.2, 0.7], [0.2, 0.62],
      [0.06, 0.58], [0.06, 0.12], [0.16, 0.06], [0.16, 0], [0, 0]], 16);
    return [g, surfaceMaterial('rust_streak_iron', { vertexColors: false })];
  },
  pearl_glow: () => { const s = new THREE.SphereGeometry(0.13, 16, 10); s.translate(0, 0.83, 0); return [s, glowMaterial('pale')]; },
  shroud_drape: () => {
    const arm = roundedBox(0.08, 0.08, 0.6, 0.02); arm.translate(0, 0.6, 0.27);
    const rod = softCylinder(0.03, 0.03, 1.1, 8, 0.01); rod.rotateZ(Math.PI / 2); rod.translate(0, 0.6, 0);
    const cloth = roundedBox(0.95, 1.5, 0.03, 0.012); cloth.translate(0, -0.17, 0);
    return [merge([arm, rod, cloth]), surfaceMaterial('linen_plaster', { vertexColors: false })];
  },
  // Sisters of the Drowned Parish: a bound sheaf of reed laid astride
  // the ridge against the wind, and a small ferry bell on the gable
  // with a cold light inside it for whoever comes in by water.
  reed_sheaf: () => {
    const sheaf = softCylinder(0.16, 0.2, 1.3, 10, 0.05); sheaf.rotateX(Math.PI / 2); sheaf.translate(0, 0.12, 0);
    const ties = [-0.4, 0.4].map(z => { const t = new THREE.TorusGeometry(0.19, 0.03, 6, 16); t.translate(0, 0.12, z); return t; });
    return [merge([sheaf, ...ties]), surfaceMaterial('thatch', { vertexColors: false })];
  },
  ferry_bell: () => {
    const bell = lathe([[0, 0.02], [0.08, 0.02], [0.13, -0.08], [0.15, -0.26], [0.21, -0.38], [0, -0.38]], 16);
    bell.translate(0, 0.55, 0.1);
    const arm = roundedBox(0.07, 0.07, 0.6, 0.02); arm.translate(0, 0.6, 0.27);
    return [merge([bell, arm]), surfaceMaterial('heavy_rust', { vertexColors: false })];
  },
  ferry_glow: () => { const s = new THREE.SphereGeometry(0.06, 10, 8); s.translate(0, 0.22, 0.1); return [s, glowMaterial('pale')]; },
  // Drowned Pilots: a pilot's lamp mast on the ridge, burning cold for
  // a ship only the dead can bring in, and a tally of fare tags nailed
  // to the gable.
  pilot_mast: () => {
    const mast = softCylinder(0.04, 0.05, 1.3, 8, 0.01); mast.translate(0, 0.65, 0);
    const yard = softCylinder(0.025, 0.025, 0.6, 8, 0.01); yard.rotateZ(Math.PI / 2); yard.translate(0, 1.05, 0);
    const cage = new THREE.TorusGeometry(0.11, 0.02, 6, 14); cage.translate(0, 1.32, 0);
    return [merge([mast, yard, cage]), surfaceMaterial('heavy_rust', { vertexColors: false })];
  },
  pilot_glow: () => { const s = new THREE.SphereGeometry(0.08, 10, 8); s.translate(0, 1.32, 0); return [s, glowMaterial('pale')]; },
  tag_board: () => {
    const board = roundedBox(0.8, 0.6, 0.05, 0.015); board.translate(0, 0, 0.5);
    const tags = [];
    for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) {
      const t = roundedBox(0.1, 0.14, 0.02, 0.005); t.translate(-0.27 + c * 0.18, 0.12 - r * 0.24, 0.46); tags.push(t);
    }
    return [merge([board, ...tags]), surfaceMaterial('rust_streak_iron', { vertexColors: false })];
  },
  // Abbey of the Last Clause: an iron open book on the ridge, and on
  // the gable a pair of shutters closed over the binding sentence.
  clause_book: () => {
    const leaf = s => { const g = roundedBox(0.42, 0.04, 0.55, 0.01); g.rotateZ(s * 0.5); g.translate(s * 0.18, 0.12, 0); return g; };
    const spine = softCylinder(0.035, 0.035, 0.58, 8, 0.01); spine.rotateX(Math.PI / 2); spine.translate(0, 0.02, 0);
    const stem = softCylinder(0.03, 0.04, 0.2, 8, 0.01); stem.translate(0, -0.08, 0);
    return [merge([leaf(1), leaf(-1), spine, stem]), surfaceMaterial('rust_streak_iron', { vertexColors: false })];
  },
  clause_shutter: () => {
    const shutter = s => { const g = roundedBox(0.36, 0.7, 0.04, 0.01); g.translate(s * 0.19, 0, 0.5); return g; };
    const arm = roundedBox(0.06, 0.06, 0.5, 0.015); arm.translate(0, 0.38, 0.27);
    return [merge([shutter(1), shutter(-1), arm]), surfaceMaterial('gold_trim_wood', { vertexColors: false })];
  },
  // Keepers of the White Wells: a tin ration cup staked on the ridge,
  // and a pouch of white stones hung at the gable to buy back a thirst.
  ration_cup: () => {
    const stake = softCylinder(0.02, 0.025, 0.4, 6, 0.008); stake.translate(0, 0.2, 0);
    const cup = lathe([[0, 0.4], [0.09, 0.4], [0.1, 0.52], [0.11, 0.6], [0.0, 0.6]], 12);
    return [merge([stake, cup]), surfaceMaterial('tarnished_brass', { vertexColors: false })];
  },
  stone_pouch: () => {
    const arm = roundedBox(0.06, 0.06, 0.55, 0.015); arm.translate(0, 0.45, 0.28);
    const cord = softCylinder(0.012, 0.012, 0.35, 6, 0.004); cord.translate(0, 0.28, 0);
    const bag = new THREE.SphereGeometry(0.16, 12, 8); bag.scale(1, 1.25, 1); bag.translate(0, -0.05, 0);
    return [merge([arm, cord, bag]), surfaceMaterial('linen_plaster', { vertexColors: false })];
  },
  // Rime Lanterns: an iron vane on the ridge that points along the
  // lantern line, and a blue-ice lantern hung from the gable.
  line_vane: () => {
    const rod = softCylinder(0.025, 0.03, 0.9, 6, 0.008); rod.translate(0, 0.45, 0);
    const arrow = roundedBox(0.9, 0.05, 0.03, 0.01); arrow.translate(0, 0.82, 0);
    const tail = roundedBox(0.2, 0.22, 0.02, 0.005); tail.translate(-0.4, 0.82, 0);
    const head = new THREE.ConeGeometry(0.07, 0.18, 8); head.rotateZ(-Math.PI / 2); head.translate(0.5, 0.82, 0);
    return [merge([rod, arrow, tail, head]), surfaceMaterial('heavy_rust', { vertexColors: false })];
  },
  ice_lantern: () => {
    const arm = roundedBox(0.06, 0.06, 0.55, 0.015); arm.translate(0, 0.42, 0.27);
    const hook = softCylinder(0.015, 0.015, 0.22, 6, 0.005); hook.translate(0, 0.3, 0);
    const cage = roundedBox(0.26, 0.36, 0.26, 0.02); cage.translate(0, 0.02, 0);
    return [merge([arm, hook, cage]), surfaceMaterial('rust_streak_iron', { vertexColors: false })];
  },
  ice_glow: () => { const g = roundedBox(0.2, 0.3, 0.28, 0.02); g.translate(0, 0.02, 0); return [g, glowMaterial('pale')]; },
  // Rushlight Post: a tin smoke hood on the ridge where read messages
  // burn off, and a post slot with a lit rushlight on the gable.
  smoke_hood: () => {
    const pipe = softCylinder(0.09, 0.1, 0.55, 10, 0.02); pipe.translate(0, 0.27, 0);
    const hood = new THREE.ConeGeometry(0.22, 0.2, 12); hood.translate(0, 0.66, 0);
    return [merge([pipe, hood]), surfaceMaterial('tarnished_brass', { vertexColors: false })];
  },
  post_slot: () => {
    const plate = roundedBox(0.5, 0.36, 0.06, 0.012); plate.translate(0, 0, 0.5);
    const shelf = roundedBox(0.4, 0.04, 0.2, 0.01); shelf.translate(0, -0.2, 0.4);
    return [merge([plate, shelf]), surfaceMaterial('rust_streak_iron', { vertexColors: false })];
  },
  post_wick: () => { const w = softCylinder(0.02, 0.02, 0.16, 6, 0.005); w.translate(0, -0.1, 0.4); return [w, glowMaterial('ember')]; },
  // Chain Divers: a short run of chain links hung from the ridge, and a
  // small riveted anchor plate on the gable.
  chain_drop: () => {
    const links = [];
    for (let k = 0; k < 4; k++) {
      const l = new THREE.TorusGeometry(0.07, 0.022, 5, 10);
      if (k % 2) l.rotateY(Math.PI / 2);
      l.translate(0, 0.08 - k * 0.11, 0);
      links.push(l);
    }
    return [merge(links), surfaceMaterial('heavy_rust', { vertexColors: false })];
  },
  anchor_plate: () => {
    const plate = roundedBox(0.42, 0.42, 0.05, 0.02); plate.translate(0, 0, 0.5);
    const shank = roundedBox(0.05, 0.3, 0.05, 0.01); shank.translate(0, 0, 0.54);
    const arms = roundedBox(0.26, 0.05, 0.05, 0.01); arms.translate(0, -0.12, 0.54);
    return [merge([plate, shank, arms]), surfaceMaterial('rust_streak_iron', { vertexColors: false })];
  },
  // Penny Mourners: a little stacked cairn on the ridge for the dead who
  // passed under it, and a big brass penny nailed to the gable.
  cairn_stack: () => {
    const a = roundedBox(0.26, 0.12, 0.2, 0.03); a.translate(0, 0.06, 0);
    const b = roundedBox(0.18, 0.1, 0.15, 0.03); b.rotateY(0.4); b.translate(0, 0.17, 0);
    const c = roundedBox(0.11, 0.09, 0.1, 0.025); c.translate(0, 0.265, 0);
    return [merge([a, b, c]), surfaceMaterial('ruined_stone', { vertexColors: false })];
  },
  penny_disc: () => {
    const d = softCylinder(0.2, 0.2, 0.04, 18, 0.01); d.rotateX(Math.PI / 2); d.translate(0, 0, 0.5);
    return [d, surfaceMaterial('tarnished_brass', { vertexColors: false })];
  },
  // Bitter Guard: a cone of tested salt in a brass dish on the ridge, and
  // a pair of crossed tasting spoons on the gable.
  salt_cone: () => {
    const dish = softCylinder(0.16, 0.12, 0.05, 14, 0.01); dish.translate(0, 0.025, 0);
    return [dish, surfaceMaterial('tarnished_brass', { vertexColors: false })];
  },
  salt_heap: () => {
    const c = new THREE.ConeGeometry(0.12, 0.16, 12); c.translate(0, 0.13, 0);
    return [c, surfaceMaterial('salt_white_stone', { vertexColors: false })];
  },
  tasting_spoons: () => {
    const a = roundedBox(0.05, 0.42, 0.03, 0.012); a.rotateZ(0.6); a.translate(0, 0, 0.5);
    const b = roundedBox(0.05, 0.42, 0.03, 0.012); b.rotateZ(-0.6); b.translate(0, 0, 0.52);
    return [merge([a, b]), surfaceMaterial('tarnished_brass', { vertexColors: false })];
  },
  // Glass Witnesses: a small salt-framed pane on the ridge, its face
  // glaring pale, and an oath mirror on the gable.
  salt_pane: () => {
    const f = roundedBox(0.34, 0.44, 0.06, 0.015); f.translate(0, 0.24, 0);
    return [f, surfaceMaterial('salt_white_stone', { vertexColors: false })];
  },
  salt_pane_glow: () => { const g = new THREE.PlaneGeometry(0.26, 0.34); g.translate(0, 0.24, 0.035); return [g, glowMaterial('pale')]; },
  oath_mirror: () => {
    const f = softCylinder(0.22, 0.22, 0.05, 16, 0.01); f.rotateX(Math.PI / 2); f.translate(0, 0, 0.5);
    return [f, surfaceMaterial('salt_white_stone', { vertexColors: false })];
  },
  oath_mirror_glow: () => { const g = new THREE.CircleGeometry(0.17, 16); g.translate(0, 0, 0.53); return [g, glowMaterial('pale')]; },
  // Black Signal: a black horn mast on the ridge, and the two ribbons,
  // cyan and fuchsia, hung down the gable.
  signal_horn: () => {
    const m = softCylinder(0.03, 0.035, 0.6, 8, 0.01); m.translate(0, 0.3, 0);
    const h = new THREE.ConeGeometry(0.09, 0.2, 10); h.rotateZ(Math.PI / 2); h.translate(0.08, 0.56, 0);
    return [merge([m, h]), surfaceMaterial('blackened_metal', { vertexColors: false })];
  },
  ribbon_cyan: () => { const g = new THREE.PlaneGeometry(0.06, 0.8); g.translate(-0.08, -0.35, 0.5); return [g, glowMaterial('cyan')]; },
  ribbon_fuchsia: () => { const g = new THREE.PlaneGeometry(0.06, 0.8); g.translate(0.08, -0.35, 0.5); return [g, glowMaterial('fuchsia')]; },
  // Blind Caravan: a hollow gourd hung from the ridge on a short cord, and
  // a pair of smoked lenses nailed to the gable.
  ridge_gourd: () => {
    const cord = softCylinder(0.012, 0.012, 0.22, 6, 0.004); cord.translate(0, -0.05, 0);
    const g = new THREE.SphereGeometry(0.1, 12, 9); g.scale(1, 1.2, 1); g.translate(0, -0.26, 0);
    return [merge([cord, g]), surfaceMaterial('mud', { vertexColors: false })];
  },
  smoked_lenses: () => {
    const a = softCylinder(0.09, 0.09, 0.03, 14, 0.008); a.rotateX(Math.PI / 2); a.translate(-0.11, 0, 0.5);
    const b = softCylinder(0.09, 0.09, 0.03, 14, 0.008); b.rotateX(Math.PI / 2); b.translate(0.11, 0, 0.5);
    const bridge = roundedBox(0.1, 0.02, 0.02, 0.005); bridge.translate(0, 0.02, 0.5);
    return [merge([a, b, bridge]), surfaceMaterial('blackened_metal', { vertexColors: false })];
  },
  // Synod of the First Light: an incomplete brass halo stands on each
  // ridge, its gap turned to the sky, and each gable holds a disc of
  // smoked glass with a thin slit of kept dawn behind it.
  halo_arc: () => {
    const r = new THREE.TorusGeometry(0.24, 0.024, 6, 22, Math.PI * 1.55);
    r.rotateZ(Math.PI * 0.5 + Math.PI * 0.225); r.translate(0, 0.36, 0);
    const s = softCylinder(0.02, 0.025, 0.14, 6, 0.005); s.translate(0, 0.07, 0);
    return [merge([r, s]), surfaceMaterial('tarnished_brass', { vertexColors: false })];
  },
  smoked_pane: () => {
    const f = softCylinder(0.2, 0.2, 0.05, 18, 0.01); f.rotateX(Math.PI / 2); f.translate(0, 0, 0.5);
    return [f, surfaceMaterial('tarnished_brass', { vertexColors: false })];
  },
  smoked_pane_glass: () => { const g = new THREE.CircleGeometry(0.16, 18); g.translate(0, 0, 0.528); return [g, glowMaterial('darkGlass')]; },
  dawn_slit: () => { const g = new THREE.PlaneGeometry(0.03, 0.24); g.translate(0, 0, 0.532); return [g, glowMaterial('bell')]; },
  // Assize of Weights: a brass balance stands on each ridge, and a stack
  // of standard ounces sits on a bracket under each gable.
  balance_beam: () => {
    const post = softCylinder(0.02, 0.026, 0.42, 6, 0.005); post.translate(0, 0.21, 0);
    const beam = roundedBox(0.52, 0.025, 0.025, 0.006); beam.translate(0, 0.42, 0);
    const a = softCylinder(0.08, 0.06, 0.03, 12, 0.006); a.translate(-0.25, 0.3, 0);
    const b = softCylinder(0.08, 0.06, 0.03, 12, 0.006); b.translate(0.25, 0.3, 0);
    const ca = softCylinder(0.006, 0.006, 0.12, 4, 0.002); ca.translate(-0.25, 0.36, 0);
    const cb = softCylinder(0.006, 0.006, 0.12, 4, 0.002); cb.translate(0.25, 0.36, 0);
    return [merge([post, beam, a, b, ca, cb]), surfaceMaterial('tarnished_brass', { vertexColors: false })];
  },
  brass_ounces: () => {
    const shelf = roundedBox(0.36, 0.03, 0.12, 0.006); shelf.translate(0, -0.2, 0.52);
    const w = [[0.07, 0.08, -0.1], [0.055, 0.065, 0.02], [0.04, 0.05, 0.12]].map(([r, h, x]) => {
      const c = softCylinder(r, r, h, 12, 0.008); c.translate(x, -0.185 + h / 2, 0.52); return c;
    });
    return [merge([shelf, ...w]), surfaceMaterial('tarnished_brass', { vertexColors: false })];
  },
  // Lock Brethren: a short singing pipe stands on each ridge, its bell
  // mouth turned out, and a sluice wheel is bolted to each gable.
  ridge_pipe: () => {
    const p = softCylinder(0.045, 0.05, 0.5, 8, 0.008); p.translate(0, 0.25, 0);
    const m = new THREE.ConeGeometry(0.12, 0.18, 12, 1, true); m.rotateX(Math.PI); m.translate(0, 0.56, 0);
    return [merge([p, m]), surfaceMaterial('rust_streak_iron', { vertexColors: false })];
  },
  gate_wheel: () => {
    const r = new THREE.TorusGeometry(0.2, 0.022, 6, 18); r.translate(0, 0, 0.52);
    const parts = [r];
    for (let k = 0; k < 3; k++) {
      const sp = roundedBox(0.4, 0.025, 0.025, 0.006); sp.rotateZ(k * Math.PI / 3); sp.translate(0, 0, 0.52); parts.push(sp);
    }
    const hub = softCylinder(0.05, 0.05, 0.08, 10, 0.01); hub.rotateX(Math.PI / 2); hub.translate(0, 0, 0.5); parts.push(hub);
    return [merge(parts), surfaceMaterial('rust_streak_iron', { vertexColors: false })];
  },
  // Exiles of Noon: a slanted brass gnomon blade on each ridge, and a
  // small dial face, hour ticks round its rim, on each gable.
  gnomon_blade: () => {
    const b = roundedBox(0.04, 0.5, 0.36, 0.008); b.rotateX(-0.6); b.translate(0, 0.22, 0);
    const foot = roundedBox(0.12, 0.05, 0.3, 0.01); foot.translate(0, 0.02, 0);
    return [merge([b, foot]), surfaceMaterial('tarnished_brass', { vertexColors: false })];
  },
  dial_face: () => {
    const d = softCylinder(0.22, 0.22, 0.04, 20, 0.008); d.rotateX(Math.PI / 2); d.translate(0, 0, 0.5);
    const parts = [d];
    for (let k = 0; k < 12; k++) {
      const a = k * Math.PI / 6, t = roundedBox(0.02, 0.06, 0.02, 0.004);
      t.rotateZ(a); t.translate(Math.sin(a) * 0.17, Math.cos(a) * 0.17, 0.525); parts.push(t);
    }
    return [merge(parts), surfaceMaterial('tarnished_brass', { vertexColors: false })];
  },
  // Tide Mothers: a birth cord hangs from each ridge with its knot near
  // the end, and a peg on each gable holds the second knot kept for
  // anyone the sea sends back.
  cord_knot: () => {
    const c = softCylinder(0.014, 0.014, 0.5, 6, 0.004); c.translate(0, -0.2, 0);
    const k = new THREE.SphereGeometry(0.05, 8, 6); k.translate(0, -0.34, 0);
    return [merge([c, k]), surfaceMaterial('linen_plaster', { vertexColors: false })];
  },
  second_knot: () => {
    const peg = softCylinder(0.02, 0.02, 0.16, 6, 0.004); peg.rotateX(Math.PI / 2); peg.translate(0, 0, 0.56);
    const a = softCylinder(0.012, 0.012, 0.36, 6, 0.004); a.translate(-0.03, -0.17, 0.62);
    const b = softCylinder(0.012, 0.012, 0.26, 6, 0.004); b.translate(0.03, -0.12, 0.62);
    const ka = new THREE.SphereGeometry(0.045, 8, 6); ka.translate(-0.03, -0.3, 0.62);
    const kb = new THREE.SphereGeometry(0.045, 8, 6); kb.translate(0.03, -0.22, 0.62);
    return [merge([peg, a, b, ka, kb]), surfaceMaterial('linen_plaster', { vertexColors: false })];
  },
  // Unwritten Roads: a survey stake with a short chalk-white pennant on
  // each ridge, and a chalked survey cross on each gable.
  survey_flag: () => {
    const pole = softCylinder(0.018, 0.022, 0.7, 6, 0.004); pole.translate(0, 0.35, 0);
    const f = roundedBox(0.26, 0.14, 0.012, 0.003); f.translate(0.14, 0.6, 0);
    return [merge([pole, f]), surfaceMaterial('linen_plaster', { vertexColors: false })];
  },
  chalk_mark: () => {
    const a = roundedBox(0.4, 0.05, 0.02, 0.006); a.rotateZ(0.785); a.translate(0, 0, 0.51);
    const b = roundedBox(0.4, 0.05, 0.02, 0.006); b.rotateZ(-0.785); b.translate(0, 0, 0.51);
    const r = new THREE.TorusGeometry(0.2, 0.018, 5, 18); r.translate(0, 0, 0.51);
    return [merge([a, b, r]), surfaceMaterial('salt_white_stone', { vertexColors: false })];
  },
  // Widows of the Ninth Mile: a big iron night key hung from each ridge,
  // and an empty cup set on a bracket on each gable for the guest who
  // never arrived.
  key_iron: () => {
    const shank = roundedBox(0.03, 0.34, 0.03, 0.006); shank.translate(0, -0.25, 0);
    const bow = new THREE.TorusGeometry(0.06, 0.016, 5, 12); bow.translate(0, -0.04, 0);
    const bit = roundedBox(0.08, 0.06, 0.03, 0.006); bit.translate(0.05, -0.39, 0);
    return [merge([shank, bow, bit]), surfaceMaterial('blackened_metal', { vertexColors: false })];
  },
  inn_cup: () => {
    const br = roundedBox(0.2, 0.03, 0.14, 0.006); br.translate(0, -0.12, 0.55);
    const cup = softCylinder(0.05, 0.04, 0.09, 10, 0.006); cup.translate(0, -0.06, 0.56);
    return [merge([br, cup]), surfaceMaterial('tarnished_brass', { vertexColors: false })];
  },
  // Pelt Court: a disc of red sealing wax pressed with a hind's hoof
  // stands on each ridge, and a coil of hearing rope hangs on each gable.
  hoof_seal: () => {
    const post = softCylinder(0.02, 0.025, 0.24, 6, 0.004); post.translate(0, 0.12, 0);
    const d = softCylinder(0.15, 0.15, 0.04, 16, 0.01); d.rotateX(Math.PI / 2); d.translate(0, 0.38, 0);
    return [merge([post, d]), surfaceMaterial('ember_brick', { vertexColors: false })];
  },
  hearing_rope: () => {
    const a = new THREE.TorusGeometry(0.16, 0.03, 6, 16); a.translate(0, -0.1, 0.55);
    const b = new THREE.TorusGeometry(0.13, 0.03, 6, 16); b.translate(0.02, -0.14, 0.58);
    const peg = softCylinder(0.02, 0.02, 0.12, 6, 0.004); peg.rotateX(Math.PI / 2); peg.translate(0, 0.04, 0.54);
    return [merge([a, b, peg]), surfaceMaterial('cable_bundle', { vertexColors: false })];
  },
  // Grave Tithe: an unsent letter, folded and sealed, nailed to a stake
  // on each ridge, and a plain ring hung on a hook on each gable.
  sealed_letter: () => {
    const st = softCylinder(0.016, 0.02, 0.34, 6, 0.004); st.translate(0, 0.17, 0);
    const l = roundedBox(0.22, 0.15, 0.015, 0.003); l.rotateZ(0.12); l.translate(0, 0.32, 0.02);
    return [merge([st, l]), surfaceMaterial('linen_plaster', { vertexColors: false })];
  },
  ring_hook: () => {
    const hook = roundedBox(0.03, 0.03, 0.12, 0.005); hook.translate(0, 0, 0.55);
    const r = new THREE.TorusGeometry(0.06, 0.012, 6, 16); r.translate(0, -0.07, 0.6);
    return [merge([hook, r]), surfaceMaterial('tarnished_brass', { vertexColors: false })];
  },
  // The Afterward: a small stove cowl on each ridge, and a slate of chalk
  // tallies from the supper count on each gable.
  stove_cowl: () => {
    const p = softCylinder(0.07, 0.08, 0.36, 8, 0.008); p.translate(0, 0.18, 0);
    const c = new THREE.ConeGeometry(0.14, 0.12, 10); c.translate(0, 0.44, 0);
    return [merge([p, c]), surfaceMaterial('blackened_metal', { vertexColors: false })];
  },
  tally_slate: () => {
    const sl = roundedBox(0.32, 0.22, 0.03, 0.005); sl.translate(0, 0, 0.53);
    return [sl, surfaceMaterial('kiln_black_brick', { vertexColors: false })];
  },
  tally_marks: () => {
    const parts = [];
    for (let k = 0; k < 5; k++) {
      const m = roundedBox(0.014, 0.14, 0.01, 0.002);
      if (k === 4) { m.rotateZ(1.1); m.translate(-0.05, 0, 0.55); } else m.translate(-0.1 + k * 0.035, 0, 0.55);
      parts.push(m);
    }
    return [merge(parts), surfaceMaterial('salt_white_stone', { vertexColors: false })];
  },
  // The Roll: a sheaf vane on each ridge, a loaf board pressed with a
  // palm on each gable where the hearth was counted.
  flour_vane: () => {
    const p = softCylinder(0.02, 0.02, 0.3, 6, 0.004); p.translate(0, 0.15, 0);
    const s = new THREE.ConeGeometry(0.08, 0.2, 8); s.rotateZ(Math.PI); s.translate(0, 0.38, 0);
    return [merge([p, s]), surfaceMaterial('thatch', { vertexColors: false })];
  },
  loaf_board: () => {
    const b = softCylinder(0.16, 0.16, 0.03, 16, 0.005); b.rotateX(Math.PI / 2); b.translate(0, 0, 0.53);
    return [b, surfaceMaterial('ember_brick', { vertexColors: false })];
  },
  palm_print: () => {
    const parts = [];
    const palm = roundedBox(0.08, 0.09, 0.01, 0.002); palm.translate(0, -0.02, 0.55); parts.push(palm);
    for (let k = 0; k < 4; k++) { const f = roundedBox(0.016, 0.06, 0.01, 0.002); f.translate(-0.03 + k * 0.02, 0.05, 0.55); parts.push(f); }
    return [merge(parts), surfaceMaterial('kiln_black_brick', { vertexColors: false })];
  },
  // The Wardens: a small bell on each ridge, a rope coil on each gable.
  ridge_bell: () => {
    const p = softCylinder(0.02, 0.02, 0.22, 6, 0.004); p.translate(0, 0.11, 0);
    const b = new THREE.ConeGeometry(0.09, 0.14, 12, 1, true); b.translate(0, 0.27, 0);
    return [merge([p, b]), surfaceMaterial('tarnished_brass', { vertexColors: false })];
  },
  rope_coil: () => {
    const r = new THREE.TorusGeometry(0.1, 0.025, 6, 16); r.translate(0, 0, 0.55);
    return [r, surfaceMaterial('thatch', { vertexColors: false })];
  },
  // The Common League: twin lamps on each ridge, a glove plate on each gable.
  twin_lamp: () => {
    const parts = [];
    const bar = roundedBox(0.3, 0.02, 0.03, 0.004); bar.translate(0, 0.2, 0); parts.push(bar);
    const p = softCylinder(0.02, 0.02, 0.2, 6, 0.004); p.translate(0, 0.1, 0); parts.push(p);
    for (const x of [-0.12, 0.12]) { const l = roundedBox(0.06, 0.08, 0.06, 0.006); l.translate(x, 0.25, 0); parts.push(l); }
    return [merge(parts), surfaceMaterial('ember_seam', { vertexColors: false })];
  },
  glove_plate: () => {
    const parts = [];
    const pl = roundedBox(0.26, 0.2, 0.02, 0.004); pl.translate(0, 0, 0.53); parts.push(pl);
    const g = roundedBox(0.07, 0.11, 0.02, 0.006); g.translate(-0.05, 0, 0.55); parts.push(g);
    const h = roundedBox(0.07, 0.11, 0.02, 0.006); h.translate(0.05, 0, 0.55); parts.push(h);
    return [merge(parts), surfaceMaterial('mud', { vertexColors: false })];
  },
  // The Choir Beneath the Roots: a listening bowl on each ridge, a
  // fringe of hanging roots under each gable.
  ridge_bowl: () => {
    const p = softCylinder(0.02, 0.02, 0.2, 6, 0.004); p.translate(0, 0.1, 0);
    const b = new THREE.SphereGeometry(0.11, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); b.translate(0, 0.3, 0);
    return [merge([p, b]), surfaceMaterial('tarnished_brass', { vertexColors: false })];
  },
  gable_roots: () => {
    const parts = [];
    for (let k = 0; k < 6; k++) {
      const len = 0.18 + ((k * 7) % 5) * 0.05;
      const r = softCylinder(0.008, 0.012, len, 5, 0.002); r.translate(-0.15 + k * 0.06, -len / 2, 0.54); parts.push(r);
    }
    return [merge(parts), surfaceMaterial('rotting_wood', { vertexColors: false })];
  },
  // The Porters of the Ember Gate: an ash basket on each ridge, a
  // story notch-board on each gable (one notch for every story paid).
  ridge_basket: () => {
    const b = softCylinder(0.1, 0.08, 0.12, 10, 0.006); b.translate(0, 0.08, 0);
    return [b, surfaceMaterial('thatch', { vertexColors: false })];
  },
  notch_board: () => {
    const parts = [];
    const bd = roundedBox(0.3, 0.12, 0.02, 0.004); bd.translate(0, 0, 0.53); parts.push(bd);
    for (let k = 0; k < 6; k++) { const n = roundedBox(0.012, 0.08, 0.012, 0.002); n.translate(-0.12 + k * 0.048, 0, 0.545); parts.push(n); }
    return [merge(parts), surfaceMaterial('kiln_black_brick', { vertexColors: false })];
  },
};
function buildOrnaments(orn) {
  const g = new THREE.Group();
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(),
        v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  for (const kind of Object.keys(ORNAMENT_KINDS)) {
    const list = orn.filter(o => o[0] === kind);
    if (!list.length) continue;
    const [geo, mat] = ORNAMENT_KINDS[kind]();
    const mesh = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach(([, x, y, z, yaw], i) => {
      e.set(0, yaw, 0); q.setFromEuler(e); v.set(x, y, -z); // z is plan north
      mesh.setMatrixAt(i, m.compose(v, q, one));
    });
    mesh.castShadow = !kind.includes('glow') && kind !== 'ember_mouth';
    mesh.frustumCulled = false;
    mesh.userData.surface = 'ornament:' + kind;
    g.add(mesh);
  }
  return g;
}

// ---- Far building impostors (dense LOD) ----
// Beyond detail range a city chunk is dark massing only: extruded
// walls + flat cap, two shared surfaces, no decay geometry. Fog
// (NOXIOUS_AIR) has eaten most of it by then; this is the skyline
// silhouette through the murk and from fly height, at a fraction
// of the vertex cost of buildBuildings.
export function buildImpostors(ctx, buildings) {
  if (!buildings.length) return null;
  const buckets = new Buckets();
  const wall = buckets.get('spalling_concrete');
  const roof = buckets.get('broken_roof');
  const quad = (bucket, corners, tint) => {
    corners.forEach(c => {
      bucket.pos.push(c[0], c[1], -c[2]);
      bucket.col.push(tint[0], tint[1], tint[2]);
      bucket.uv.push(c[0] / 6, c[1] / 6);
    });
    bucket.idx.push(bucket.vi, bucket.vi + 1, bucket.vi + 2,
                    bucket.vi, bucket.vi + 2, bucket.vi + 3);
    bucket.vi += 4;
  };
  for (const b of buildings) {
    let pts = b.p; if (pts.length < 3) continue;
    let signed = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      signed += p[0] * q[1] - q[0] * p[1];
    }
    if (signed < 0) pts = [...pts].reverse();
    const base = b.ground - 0.6, top = b.ground + b.height;
    const shade = 0.32 + hash2(b.cx, b.cy, 91) * 0.22;
    const tint = [shade, shade * 0.97, shade * 0.92];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      quad(wall, [[p[0], base, p[1]], [q[0], base, q[1]],
                  [q[0], top, q[1]], [p[0], top, p[1]]], tint);
    }
    // Flat cap fan around the centroid (footprints are near-convex
    // at impostor distance; earcut cost is not worth it here).
    const rt = tint.map(c => c * 0.55);
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      roof.pos.push(b.cx, top, -b.cy, p[0], top, -p[1], q[0], top, -q[1]);
      for (let j = 0; j < 3; j++) {
        roof.col.push(rt[0], rt[1], rt[2]);
        roof.uv.push(0, 0);
      }
      roof.idx.push(roof.vi, roof.vi + 1, roof.vi + 2);
      roof.vi += 3;
    }
  }
  return buckets.build({ ao: false });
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
    // Dark wet mud, decisively: diffuse means measured pale
    // (mud 118,98,72; ash 93,92,88) and tintOf() normalises
    // brightness to ~1, so streets rendered pale clean strips.
    // Explicit dark multipliers instead — no normalisation.
    const dark = surface === 'cobble' || surface === 'worn_stone' ? 0.38 : 0.23;
    const tint = [dark, dark * 0.92, dark * 0.82];
    const ashTint = [0.22, 0.21, 0.20];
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
        // Ash drifted over the street in patches; edges ragged by
        // per-step hash so the drift never bands cleanly.
        const ashy = hash2(x0, y0, 111) < 0.30;
        const b = buckets.get(ashy ? 'ash_dirt' : surface);
        const segTint = ashy ? ashTint : tint;
        const segTile = ashy ? fallbackTiling('ash_dirt') : tile;
        const v0 = wrapUv(along / segTile, 64);
        const v1 = v0 + (len / steps) / segTile;
        // Ruts baked into vertex tint across a subdivided
        // ribbon — NO separate glossy strip geometry (audited
        // as wet rectangular slabs with hard edges). Two dark
        // wheel tracks + poisoned centre sheen, matte surface.
        const CROSS = [-1, -0.72, -0.52, -0.34, -0.14, 0.14,
                       0.34, 0.52, 0.72, 1];
        const rutMul = f => {
          const track = Math.exp(-(((Math.abs(f) - 0.43) / 0.16) ** 2));
          const centre = Math.exp(-((f / 0.30) ** 2));
          return 1 - 0.55 * track - 0.18 * centre;
        };
        for (let ci = 0; ci + 1 < CROSS.length; ci++) {
          const f0 = CROSS[ci], f1 = CROSS[ci + 1];
          b.pos.push(x0 + nx * f0, h0, -(y0 + ny * f0),
                     x0 + nx * f1, h0, -(y0 + ny * f1),
                     x1 + nx * f1, h1, -(y1 + ny * f1),
                     x1 + nx * f0, h1, -(y1 + ny * f0));
          for (const f of [f0, f1, f1, f0]) {
            const m = rutMul(f);
            b.col.push(segTint[0] * m, segTint[1] * m,
                       segTint[2] * (m + 0.06 * (1 - m)));
          }
          b.uv.push(f0 * half / segTile, v0, f1 * half / segTile, v0,
                    f1 * half / segTile, v1, f0 * half / segTile, v1);
          b.idx.push(b.vi, b.vi + 1, b.vi + 2, b.vi, b.vi + 2, b.vi + 3);
          b.vi += 4;
        }
        // Debris in the mud: fallen stone and timber chunks in
        // the roadway, frequent enough that no street reads swept.
        if (hash2(x0, y0, 112) < 0.15) { // restrained: some streets read swept
          const db = buckets.get(hash2(x0, y0, 113) < 0.6
            ? 'ruined_stone#rubble' : 'rotting_wood#debris');
          const off = (hash2(x0, y0, 114) - 0.5) * width * 0.8;
          const cxp = (x0 + x1) / 2 + nx / half * off;
          const cyp = (y0 + y1) / 2 + ny / half * off;
          const r = 0.35 + hash2(cxp, cyp, 115) * 0.85;
          const g = restHeight(ctx, cxp, cyp, r); // was +0.1 over the centre: floated
          const tileD = fallbackTiling('ruined_stone');
          const apex = [cxp, g + r * 0.55, cyp];
          for (let i = 0; i < 3; i++) {
            const a1 = i * 2.094 + hash2(cxp, cyp, 116) * 6.28;
            const a2 = a1 + 2.094;
            const p1 = [cxp + Math.cos(a1) * r, g, cyp + Math.sin(a1) * r];
            const p2 = [cxp + Math.cos(a2) * r, g, cyp + Math.sin(a2) * r];
            for (const p of [p1, p2, apex]) {
              db.pos.push(p[0], p[1], -p[2]);
              db.col.push(ashTint[0], ashTint[1], ashTint[2]);
              db.uv.push(p[0] / tileD, p[2] / tileD);
            }
            db.idx.push(db.vi, db.vi + 1, db.vi + 2);
            db.vi += 3;
          }
        }
        along += len / steps;
      }
    }
  }
  return buckets.build({ ao: false, receiveShadow: true });
}


// ---- Opening street: guaranteed dark mud + blighted apron ----
// Spawn audits: foreground bright orange dirt, green grass, no
// ruts — the player stood on terrain beside the road ribbon and
// the carried lamp washed it amber. The opening street is laid
// explicitly along spawn facing: blighted ash apron under the
// first frame, dark rutted mud ribbon through it, debris in the
// roadway. Every region spawn gets the same first frame.
export function buildSpawnStreet(ctx) {
  if (!ctx.spawn) return null;
  const buckets = new Buckets();
  const { x: sx, y: sy, yaw = 0 } = ctx.spawn;
  const fx = Math.sin(yaw), fy = Math.cos(yaw);
  const rx = Math.cos(yaw), ry = -Math.sin(yaw);
  const at = (d, lat, lift) => {
    const x = sx + fx * d + rx * lat, y = sy + fy * d + ry * lat;
    return [x, Math.max(ctx.heightAt(x, y), ctx.waterLevel - 0.2) + lift, y];
  };
  const quad = (bucket, corners, uvs, tint) => {
    corners.forEach((c, i) => {
      bucket.pos.push(c[0], c[1], -c[2]);
      const t = Array.isArray(tint[0]) ? tint[i] : tint;
      bucket.col.push(t[0], t[1], t[2]);
    });
    for (const t of uvs) bucket.uv.push(t[0], t[1]);
    bucket.idx.push(bucket.vi, bucket.vi + 1, bucket.vi + 2,
                    bucket.vi, bucket.vi + 2, bucket.vi + 3);
    bucket.vi += 4;
  };
  // Blighted apron: draped grid, ragged radius, ash-dark with
  // poison-green variation. Covers the green/bright foreground.
  const apron = buckets.get('ash_dirt#apron');
  const aTile = fallbackTiling('ash_dirt');
  const CELL = 2.5, EXT = 64;
  // Smooth value noise at corners: flat per-cell tint audited
  // as hard-edged rectangular strips. Corner tints interpolate
  // across every quad; the rim feathers to terrain tone.
  const smooth = (x, y, seed) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const h = (i, j) => hash2(i, j, seed);
    return h(xi, yi) * (1 - u) * (1 - v) + h(xi + 1, yi) * u * (1 - v)
         + h(xi, yi + 1) * (1 - u) * v + h(xi + 1, yi + 1) * u * v;
  };
  const apronTint = (d, lat) => {
    const cd = d - 14, dist = Math.hypot(cd, lat);
    const ang = Math.atan2(lat, cd);
    const rag = 40 + smooth(Math.cos(ang) * 3 + 9, Math.sin(ang) * 3, 171) * 18;
    const feather = Math.max(0, Math.min(1, (rag - dist) / 14));
    const v = 0.17 + smooth(d / 9, lat / 9, 172) * 0.16;
    const poison = smooth(d / 13 + 40, lat / 13, 173);
    const base = poison < 0.35 ? [v * 0.72, v * 1.08, v * 0.78]
                               : [v, v * 0.95, v * 0.86];
    const terrain = [0.30, 0.32, 0.24];
    return base.map((c, i) => terrain[i] + (c - terrain[i]) * feather);
  };
  for (let d = -20; d < EXT; d += CELL) for (let lat = -EXT; lat < EXT; lat += CELL) {
    const cd = d + CELL / 2 - 14, cl = lat + CELL / 2;
    const dist = Math.hypot(cd, cl);
    const ang = Math.atan2(cl, cd);
    const rag = 40 + smooth(Math.cos(ang) * 3 + 9, Math.sin(ang) * 3, 171) * 18;
    if (dist > rag + 6) continue;
    const lift = 0.03 + 0.05 * Math.max(0, Math.min(1, (rag - dist) / 14));
    const corners = [[d, lat], [d, lat + CELL], [d + CELL, lat + CELL], [d + CELL, lat]];
    const c = corners.map(([cd2, cl2]) => at(cd2, cl2, lift));
    quad(apron, c, c.map(p => [p[0] / aTile, p[2] / aTile]),
         corners.map(([cd2, cl2]) => apronTint(cd2, cl2)));
  }
  // Mud ribbon through the apron, ruts + puddles + debris.
  const mud = buckets.get('mud#spawnstreet');
  const mTile = fallbackTiling('mud');
  const edgeLat = (d, sign) => sign * (3.4
    + (smooth(d / 11, sign * 7, 181) - 0.5) * 1.7);
  const mudTint = (d, lat) => {
    const v = 0.16 + smooth(d / 7, lat / 7, 182) * 0.13;
    return [v * 1.05, v * 0.94, v * 0.82];
  };
  for (let d = -16; d < 84; d += 4) {
    const v0 = wrapUv(d / mTile, 64), v1 = v0 + 4 / mTile;
    // Cross-subdivided mud ribbon; wheel ruts + poisoned
    // centre baked into vertex tint. No glossy strip/disc
    // geometry — audited as hard-edged wet slabs.
    const CROSS = [-1, -0.7, -0.48, -0.3, -0.12, 0.12, 0.3,
                   0.48, 0.7, 1];
    const latAt = (dd, f) => f < 0
      ? edgeLat(dd, -1) * -f : edgeLat(dd, 1) * f;
    const tintAt = (dd, f) => {
      const base = mudTint(dd, latAt(dd, f));
      const track = Math.exp(-(((Math.abs(f) - 0.40) / 0.15) ** 2));
      const centre = Math.exp(-((f / 0.28) ** 2));
      const m = 1 - 0.58 * track - 0.15 * centre;
      return [base[0] * m, base[1] * (m + 0.10 * centre),
              base[2] * (m + 0.08 * centre)];
    };
    for (let ci = 0; ci + 1 < CROSS.length; ci++) {
      const f0 = CROSS[ci], f1 = CROSS[ci + 1];
      const corners = [[d, f0], [d, f1], [d + 4, f1], [d + 4, f0]];
      quad(mud, corners.map(([cd2, f]) => at(cd2, latAt(cd2, f), 0.13)),
           corners.map(([cd2, f], i) =>
             [f * 3.4 / mTile, i < 2 ? v0 : v1]),
           corners.map(([cd2, f]) => tintAt(cd2, f)));
    }
    if (hash2(d, 9, 177) < 0.25) { // debris in the roadway (restrained)
      const lat = (hash2(d, 10, 178) - 0.5) * 5.4;
      const r = 0.4 + hash2(d, 12, 180) * 0.8;
      const c0 = at(d + 2, lat, 0);
      const c = [c0[0], restHeight(ctx, c0[0], c0[2], r), c0[2]]; // was +0.16: floated
      const db = buckets.get(hash2(d, 11, 179) < 0.6
        ? 'ruined_stone#rubble' : 'rotting_wood#debris');
      chunkLike(db, c, r, hash2(d, 13, 181) * 6.28);
    }
  }
  function chunkLike(bucket, c, r, rot) {
    const tile = fallbackTiling('ruined_stone');
    const apex = [c[0], c[1] + r * 0.6, c[2]];
    for (let i = 0; i < 3; i++) {
      const a1 = rot + i * 2.094, a2 = a1 + 2.094;
      const p1 = [c[0] + Math.cos(a1) * r, c[1], c[2] + Math.sin(a1) * r];
      const p2 = [c[0] + Math.cos(a2) * r, c[1], c[2] + Math.sin(a2) * r];
      for (const p of [p1, p2, apex]) {
        bucket.pos.push(p[0], p[1], -p[2]);
        bucket.col.push(0.42, 0.40, 0.37);
        bucket.uv.push(p[0] / tile, p[2] / tile);
      }
      bucket.idx.push(bucket.vi, bucket.vi + 1, bucket.vi + 2);
      bucket.vi += 3;
    }
  }
  return buckets.build({ ao: false, receiveShadow: true });
}

// ---- Opening frame hero: sigil, glow, horns, fog banks ----
// Placement composed in surfaces.js openingFrame (most central
// facing wall, clear sightline, portrait projections pinned by
// tests). This builder only renders it: a 3-4 m emissive ring
// sigil on the hero wall, a red glow opening beside it spilling
// light on the street, curved tapered horn tubes silhouetted
// on a ridge, and sickly fog-bank planes across the distant
// street so there is a distant layer for the fog to melt.
export function buildOpeningFrame(ctx) {
  const frame = ctx.frame;
  if (!frame || !ctx.spawn) return null;
  const group = new THREE.Group();
  const buckets = new Buckets();
  const quad = (bucket, corners, tint) => {
    corners.forEach(c => {
      bucket.pos.push(c[0], c[1], -c[2]);
      bucket.col.push(tint[0], tint[1], tint[2]);
      bucket.uv.push(0, 0);
    });
    bucket.idx.push(bucket.vi, bucket.vi + 1, bucket.vi + 2,
                    bucket.vi, bucket.vi + 2, bucket.vi + 3);
    bucket.vi += 4;
  };
  const tri = (bucket, corners, tint) => {
    corners.forEach(c => {
      bucket.pos.push(c[0], c[1], -c[2]);
      bucket.col.push(tint[0], tint[1], tint[2]);
      bucket.uv.push(0, 0);
    });
    bucket.idx.push(bucket.vi, bucket.vi + 1, bucket.vi + 2);
    bucket.vi += 3;
  };
  // Restraint pass: no staged sigil/horns on the opening wall. The
  // region's faction landmark (quarters.js) is the opening hero now.
  const hero = ctx.openingHero === true ? frame.hero : null;
  if (hero) {
    const { sigil, glow, horns } = hero;
    const charB = buckets.get('timber_beam#underlay');
    const blood = buckets.get('glow:blood#herosigil');
    const charTint = [0.05, 0.042, 0.036];
    // Wall-plane point: along dir, up, out along normal.
    const wp = (centre, along, up, out) => [
      centre.x + centre.dir[0] * along + centre.normal[0] * out,
      centre.h + up,
      centre.y + centre.dir[1] * along + centre.normal[1] * out];
    // Char disc backing so the ring reads against any wall.
    const R = sigil.radius;
    const SEG = 28;
    for (let i = 0; i < SEG; i++) {
      const a1 = i / SEG * Math.PI * 2, a2 = (i + 1) / SEG * Math.PI * 2;
      tri(charB, [wp(sigil, 0, 0, 0.02),
                  wp(sigil, Math.cos(a1) * R * 1.22, Math.sin(a1) * R * 1.22, 0.02),
                  wp(sigil, Math.cos(a2) * R * 1.22, Math.sin(a2) * R * 1.22, 0.02)],
          charTint);
      // Emissive ring band.
      quad(blood, [
        wp(sigil, Math.cos(a1) * R * 0.82, Math.sin(a1) * R * 0.82, 0.10),
        wp(sigil, Math.cos(a2) * R * 0.82, Math.sin(a2) * R * 0.82, 0.10),
        wp(sigil, Math.cos(a2) * R, Math.sin(a2) * R, 0.10),
        wp(sigil, Math.cos(a1) * R, Math.sin(a1) * R, 0.10)], [1, 1, 1]);
    }
    // Diamond + cross inside the ring.
    quad(blood, [wp(sigil, 0, -R * 0.58, 0.12), wp(sigil, R * 0.58, 0, 0.12),
                 wp(sigil, 0, R * 0.58, 0.12), wp(sigil, -R * 0.58, 0, 0.12)],
         [1, 1, 1]);
    tri(charB, [wp(sigil, 0, -R * 0.34, 0.16), wp(sigil, R * 0.34, 0, 0.16),
                wp(sigil, 0, R * 0.34, 0.16)], charTint);
    tri(charB, [wp(sigil, 0, -R * 0.34, 0.16), wp(sigil, 0, R * 0.34, 0.16),
                wp(sigil, -R * 0.34, 0, 0.16)], charTint);
    const bw = R * 0.10;
    quad(blood, [wp(sigil, -R * 0.5, -bw, 0.20), wp(sigil, R * 0.5, -bw, 0.20),
                 wp(sigil, R * 0.5, bw, 0.20), wp(sigil, -R * 0.5, bw, 0.20)],
         [1, 1, 1]);
    quad(blood, [wp(sigil, -bw, -R * 0.5, 0.20), wp(sigil, bw, -R * 0.5, 0.20),
                 wp(sigil, bw, R * 0.5, 0.20), wp(sigil, -bw, R * 0.5, 0.20)],
         [1, 1, 1]);
    // Red glow arch beside the sigil: a true arched doorway
    // silhouette (the old rectangle audited as a banner, no
    // arch read). Char frame, emissive arch, dark inset,
    // bright core — layered so it reads as an opening with
    // fire deep inside, light spilling onto wall and street.
    const archFan = (bucket, halfW, bottom, spring, out, tint) => {
      const outline = [[-halfW, bottom], [halfW, bottom],
                       [halfW, spring]];
      const ARC = 10;
      for (let i = 1; i < ARC; i++) {
        const a = i / ARC * Math.PI;
        outline.push([Math.cos(a) * halfW, spring + Math.sin(a) * halfW]);
      }
      outline.push([-halfW, spring]);
      const centre = wp(glow, 0, (bottom + spring) / 2, out);
      for (let i = 0; i < outline.length; i++) {
        const p = outline[i], q = outline[(i + 1) % outline.length];
        tri(bucket, [centre, wp(glow, p[0], p[1], out),
                     wp(glow, q[0], q[1], out)], tint);
      }
    };
    archFan(charB, 1.72, -1.92, 0.78, 0.04, charTint);
    archFan(blood, 1.44, -1.72, 0.74, 0.12, [1, 1, 1]);
    archFan(charB, 1.02, -1.72, 0.62, 0.18, charTint);
    archFan(blood, 0.68, -1.72, 0.52, 0.24, [1, 1, 1]);
    // Curved horns: tapered tubes arcing out and up from the
    // ridge, tips curling in — a silhouette, not crossed sticks.
    const hornB = buckets.get('dead_bark#herohorn');
    const hornTint = [0.07, 0.065, 0.065];
    // Mount: charred post sunk into the ridge + crossbar the
    // horns grow from — audited as a floating V without it.
    {
      const post = (along, up0, up1, half) => {
        const c = [horns.x + horns.axis[0] * along,
                   horns.y + horns.axis[1] * along];
        const px = horns.side[0] * half, py = horns.side[1] * half;
        quad(hornB, [
          [c[0] - px, horns.h + up0, c[1] - py],
          [c[0] + px, horns.h + up0, c[1] + py],
          [c[0] + px, horns.h + up1, c[1] + py],
          [c[0] - px, horns.h + up1, c[1] - py]], hornTint);
        quad(hornB, [
          [c[0] - horns.axis[0] * half, horns.h + up0,
           c[1] - horns.axis[1] * half],
          [c[0] + horns.axis[0] * half, horns.h + up0,
           c[1] + horns.axis[1] * half],
          [c[0] + horns.axis[0] * half, horns.h + up1,
           c[1] + horns.axis[1] * half],
          [c[0] - horns.axis[0] * half, horns.h + up1,
           c[1] - horns.axis[1] * half]], hornTint);
      };
      post(0, -2.2, 0.55, 0.30); // post into the roof
      // crossbar along side axis at horn base height
      const cb = (sign, up) => [
        horns.x + horns.side[0] * sign * 1.15,
        horns.h + up,
        horns.y + horns.side[1] * sign * 1.15];
      quad(hornB, [cb(-1, -0.18), cb(1, -0.18), cb(1, 0.30), cb(-1, 0.30)],
           hornTint);
    }
    for (const sign of [-1, 1]) {
      const STEPS = 9, SIDES = 6;
      const rings = [];
      for (let i = 0; i <= STEPS; i++) {
        const t = i / STEPS;
        const lat = sign * (0.22 + (horns.span / 2 - 0.22)
          * Math.sin(t * Math.PI * 0.60));
        const up = horns.rise * Math.pow(t, 1.55);
        const bow = Math.sin(t * Math.PI) * 0.35;
        const cxp = horns.x + horns.side[0] * lat + horns.axis[0] * bow;
        const cyp = horns.y + horns.side[1] * lat + horns.axis[1] * bow;
        const ch = horns.h + up;
        const r = 0.34 * (1 - t) + 0.05;
        const ring = [];
        for (let j = 0; j < SIDES; j++) {
          const a = j / SIDES * Math.PI * 2;
          // Ring basis: ridge axis + up (tangent is mostly
          // side/up, so this stays near-perpendicular).
          ring.push([
            cxp + horns.axis[0] * Math.cos(a) * r,
            ch + Math.sin(a) * r,
            cyp + horns.axis[1] * Math.cos(a) * r]);
        }
        rings.push(ring);
      }
      for (let i = 0; i < STEPS; i++)
        for (let j = 0; j < SIDES; j++) {
          const j2 = (j + 1) % SIDES;
          quad(hornB, [rings[i][j], rings[i][j2],
                       rings[i + 1][j2], rings[i + 1][j]], hornTint);
        }
    }
    const built = buckets.build({ ao: false });
    if (built) group.add(built);
    // Red spill: one light in the glow opening, one low over
    // the street in front of the sigil wall.
    const spill = new THREE.PointLight(0xff2a14, 65, 34, 2);
    spill.position.set(glow.x + glow.normal[0] * 1.4, glow.h + 0.6,
                       -(glow.y + glow.normal[1] * 1.4));
    spill.userData.surface = 'glow:herolight';
    const street = new THREE.PointLight(0xff3418, 40, 30, 2);
    street.position.set(sigil.x + sigil.normal[0] * 6.5,
                        hero.ground + 1.2,
                        -(sigil.y + sigil.normal[1] * 6.5));
    street.userData.surface = 'glow:herolight';
    group.add(spill, street);
  }
  // Brazier in the open street under the hero plume, so the
  // smoke has a visible source where it rises (life.js draws
  // the column; openingFrame picked the spot beside the hero
  // with a ray-checked clear column).
  if (frame.smoke) {
    const sx = frame.smoke.x, sy = frame.smoke.y;
    const sg = Math.max(ctx.heightAt(sx, sy), frame.spawnGround);
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.85, 0.62, 1.25, 9),
      new THREE.MeshStandardMaterial({ color: 0x1c1713,
                                       roughness: 0.95 }));
    barrel.position.set(sx, sg + 0.62, -sy);
    barrel.userData.surface = 'brazier';
    const coals = new THREE.Mesh(
      new THREE.CircleGeometry(0.78, 12),
      new THREE.MeshBasicMaterial({ color: 0xff3a12,
                                    toneMapped: false }));
    coals.rotation.x = -Math.PI / 2;
    coals.position.set(sx, sg + 1.28, -sy);
    coals.userData.surface = 'glow:brazier';
    const fire = new THREE.PointLight(0xff4218, 30, 22, 2);
    fire.position.set(sx, sg + 2.0, -sy);
    fire.userData.surface = 'glow:brazierlight';
    group.add(barrel, coals, fire);
  }
  // Fog banks across the distant street: clusters of large
  // pale billboard sprites (shader planes audited as
  // rectangles; sprites have no hard edge to read). Depth-
  // tested so near buildings cut them, distant ones drown.
  const yaw = ctx.spawn.yaw || 0;
  const rx = Math.cos(yaw), ry = -Math.sin(yaw); // screen-right in world
  // Dec 2026: no fog-bank billboards. They existed to make the old
  // dense haze visible in the first frame and read as an opaque wall
  // in the background.
  const fogTex = null;
  for (const bank of []) {
    const gy = Math.max(ctx.heightAt(bank.x, bank.y),
                        frame.spawnGround);
    const n = 9;
    for (let i = 0; i < n; i++) {
      const f = n === 1 ? 0 : i / (n - 1) - 0.5;
      const w = bank.width * (0.20 + 0.06 * Math.sin(i * 2.7));
      const mat = new THREE.SpriteMaterial({
        map: fogTex, color: 0xb9d2a8, transparent: true,
        opacity: bank.opacity * 0.42 * (0.55 + 0.45 * Math.cos(f * Math.PI)),
        depthWrite: false, fog: false,
      });
      const sp = new THREE.Sprite(mat);
      sp.position.set(bank.x + rx * f * bank.width * 0.82,
                      gy + bank.height * (0.30 + 0.10 * Math.sin(i * 1.9)),
                      -(bank.y + ry * f * bank.width * 0.82));
      sp.scale.set(w, bank.height * 0.55, 1);
      sp.frustumCulled = false;
      sp.renderOrder = 6;
      sp.userData.surface = 'fogbank';
      sp.userData.bankOpacity = bank.opacity;
      group.add(sp);
    }
  }
  return group.children.length ? group : null;
}

// ---- Water (sections 4 + 9): surfaces at the river level ----
// Planar UV in 26 m tiles for the scrolling normal (materials.js).
// Ponds and lakes above the river table (Dec 2026). Each one gets
// its own level from its banks: the lowest bank point, or a little
// over the middle of its bed when the bed is flat, so the shoreline
// is where the ground actually rises out of it. Anything at or
// under the river table is left to the table itself.
export function planPonds(ctx, polygons) {
  const out = [];
  for (const poly of polygons) {
    if (!poly || poly.length < 3) continue;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of poly) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    if (x1 - x0 < 4 || y1 - y0 < 4) continue;
    let bankMin = Infinity;
    for (let i = 0; i < poly.length; i++) {
      const [ax, ay] = poly[i], [bx, by] = poly[(i + 1) % poly.length];
      const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 3));
      for (let k = 0; k < n; k++) bankMin = Math.min(bankMin,
        ctx.heightAt(ax + (bx - ax) * k / n, ay + (by - ay) * k / n));
    }
    const inner = [];
    for (let gx = 0.5; gx < 6; gx++) for (let gy = 0.5; gy < 6; gy++) {
      const x = x0 + (x1 - x0) * gx / 6, y = y0 + (y1 - y0) * gy / 6;
      if (pointInPolygon(x, y, poly)) inner.push(ctx.heightAt(x, y));
    }
    inner.sort((a, b) => a - b);
    const bedMid = inner.length ? inner[Math.floor(inner.length / 2)] : bankMin;
    // Water cannot stand on a hillside: a sloping bed with no bank
    // holding it in gets no pond (it read as a sheet on the slope).
    // A flat bed (lake surfaced flat in the elevation data) fills
    // just over its floor; a real basin fills to its lowest bank.
    const spread = inner.length ? inner[inner.length - 1] - inner[0] : 99;
    let level;
    if (spread < 0.8 && bankMin > bedMid - 0.3) level = bedMid + 0.35;
    else {
      level = Math.min(bankMin, bedMid + 1.2);
      if (level < bedMid + 0.3) continue;
    }
    if (level < ctx.waterLevel + 0.5) continue;
    out.push({ poly, level });
  }
  return out;
}
export function buildPonds(ctx, polygons, makeMaterial) {
  const plans = planPonds(ctx, polygons);
  if (!plans.length) return null;
  const group = new THREE.Group();
  for (const { poly: p0, level } of plans) {
    let poly = p0, signed = 0;
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length];
      signed += p[0] * q[1] - q[0] * p[1];
    }
    if (signed < 0) poly = [...poly].reverse();
    // grown 2 m outward: the shoreline comes from the depth fade
    // where the bank rises, not from the polygon's cut edge
    let cx = 0, cy = 0; poly.forEach(([x, y]) => { cx += x; cy += y; });
    cx /= poly.length; cy /= poly.length;
    const grown = poly.map(([x, y]) => { const d = Math.hypot(x - cx, y - cy) || 1;
      return [x + (x - cx) / d * 2, y + (y - cy) / d * 2]; });
    const flat = []; grown.forEach(p => flat.push(p[0], p[1]));
    const tris = earcut(flat);
    const pos = []; grown.forEach(([x, y]) => pos.push(x, level, -y));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(tris);
    const m = new THREE.Mesh(g, makeMaterial(level - ctx.waterLevel));
    m.renderOrder = 3;
    m.userData.surface = 'water:pond';
    group.add(m);
  }
  return group;
}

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
// Organic canopy forms (Dec 2026). The six-sided cones read as PS1
// props, so every form is now a lumpy, smooth-shaded mass built from
// raw arrays: drooping conifer tiers, a broadleaf cloud of clumps, a
// tall ragged spire, and a small crown. Vertex colour darkens the
// underside and interior so each tree has volume under flat light.
const n3 = (x, y, z, k) => {
  const h = (a, b, c) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7 + k * 17.3) * 43758.5453;
    return v - Math.floor(v); };
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const fx = x - ix, fy = y - iy, fz = z - iz;
  const u = t => t * t * (3 - 2 * t), ux = u(fx), uy = u(fy), uz = u(fz);
  const L = (a, b, t) => a + (b - a) * t;
  return L(L(L(h(ix, iy, iz), h(ix + 1, iy, iz), ux), L(h(ix, iy + 1, iz), h(ix + 1, iy + 1, iz), ux), uy),
           L(L(h(ix, iy, iz + 1), h(ix + 1, iy, iz + 1), ux), L(h(ix, iy + 1, iz + 1), h(ix + 1, iy + 1, iz + 1), ux), uy), uz);
};
function organic(parts) {
  // parts: [{ kind: 'blob'|'tier', ... }] merged into one indexed mesh
  const pos = [], col = [], idx = [], ref = [];
  let base = 0;
  for (const P of parts) {
    const rings = P.kind === 'tier' ? 5 : 9, segs = 14;
    for (let r = 0; r <= rings; r++) for (let c = 0; c <= segs; c++) {
      const a = (c % segs) / segs * Math.PI * 2;
      let x, y, z, shade;
      if (P.kind === 'tier') {
        // drooping skirt: apex at top, rim sagging and ragged
        const f = r / rings;
        const rad = P.r * f * (1 + (n3(Math.cos(a) * 2.1, f * 3, Math.sin(a) * 2.1, P.k) - 0.5) * 0.55 * f);
        x = Math.cos(a) * rad; z = Math.sin(a) * rad;
        y = P.y + P.h * (1 - f) - P.h * 0.22 * f * f;
        shade = 0.55 + 0.45 * (1 - f);
        ref.push(Math.cos(a), 0.7, Math.sin(a));
      } else {
        const v = r / rings, th = v * Math.PI;
        const dx = Math.sin(th) * Math.cos(a), dy = Math.cos(th), dz = Math.sin(th) * Math.sin(a);
        const lump = 1 + (n3(dx * 2.4 + P.k, dy * 2.4, dz * 2.4, P.k) - 0.5) * P.lump;
        x = P.x + dx * P.rx * lump; y = P.y + dy * P.ry * lump; z = P.z + dz * P.rx * lump;
        shade = 0.5 + 0.5 * (0.5 + 0.5 * dy);
        ref.push(dx, dy, dz);
      }
      pos.push(x, y, z); col.push(shade, shade, shade);
    }
    for (let r = 0; r < rings; r++) for (let c = 0; c < segs; c++) {
      const i0 = base + r * (segs + 1) + c, i1 = i0 + segs + 1;
      idx.push(i0, i1, i0 + 1, i0 + 1, i1, i1 + 1);
    }
    base += (rings + 1) * (segs + 1);
  }
  // Winding: every triangle faces the outward direction its first
  // vertex was generated from, so nothing is back-face culled.
  for (let t = 0; t < idx.length; t += 3) {
    const [a, b, c] = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3];
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
    const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const rr = (o => [ref[o] + ref[b] + ref[c], ref[o + 1] + ref[b + 1] + ref[c + 1],
                      ref[o + 2] + ref[b + 2] + ref[c + 2]])(a);
    if (nx * rr[0] + ny * rr[1] + nz * rr[2] < 0) { const k = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = k; }
  }
  // smooth normals, accumulated per triangle
  const nrm = new Float32Array(pos.length);
  for (let t = 0; t < idx.length; t += 3) {
    const [a, b, c] = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3];
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
    const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const o of [a, b, c]) { nrm[o] += nx; nrm[o + 1] += ny; nrm[o + 2] += nz; }
  }
  for (let i = 0; i < nrm.length; i += 3) {
    const l = Math.hypot(nrm[i], nrm[i + 1], nrm[i + 2]) || 1;
    nrm[i] /= l; nrm[i + 1] /= l; nrm[i + 2] /= l;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from(nrm), 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}
// Forest pass (Dec 17 2026): conifers are many narrow drooping skirts
// stacked close, tapering to a spire, so a spruce reads as a spruce
// and not a pile of plates with a ball on top. Broadleaf keeps its
// lumpy crown; only it carries the extra crown blob.
const coniferTiers = (n, r0, r1, h, y0, dy, k) => organic(
  Array.from({ length: n }, (_, i) => {
    const f = i / (n - 1);
    return { kind: 'tier', r: r0 + (r1 - r0) * f, h: h * (1 - f * 0.35), y: y0 + i * dy, k: k + i };
  }));
const canopyForms = [
  // spruce: tall and narrow
  coniferTiers(7, 1.75, 0.22, 2.1, 1.9, 1.02, 1),
  organic([[0, 5.5, 0, 2.0, 1.55], [1.1, 5.0, 0.6, 1.4, 1.15], [-1.0, 5.2, -0.5, 1.5, 1.2],
           [0.2, 6.5, -0.9, 1.2, 1.0], [-0.4, 4.6, 1.1, 1.2, 0.95]]
    .map(([x, y, z, rx, ry], i) => ({ kind: 'blob', x, y, z, rx, ry, lump: 0.5, k: 10 + i }))),
  // fir: broader skirts, lower start
  coniferTiers(6, 2.3, 0.3, 2.3, 1.5, 1.2, 20),
];
const crownGeo = organic([{ kind: 'blob', x: 0, y: 8.4, z: 0, rx: 0.95, ry: 1.3, lump: 0.6, k: 31 }]);
export function buildForest(ctx, trees) {
  if (!trees.length) return null;
  const group = new THREE.Group();
  // A share of the stand is dead: pale snags in dead_bark with
  // bare branch cones and no canopy. The rest keep territory
  // colour, desaturated toward ash-grey near the town.
  const dead = trees.map((t, i) => hash2(t.p[0], t.p[1], 121) < 0.14);
  // conifers on the slopes and high ground, broadleaf in the low wet
  // ground near the water; a hash share keeps a stand from going pure
  const formOf = t => {
    const h = hash2(t.p[0], t.p[1], 127);
    const low = (t.ground - (ctx.waterLevel ?? 0)) < 30;
    return low ? (h < 0.55 ? 1 : h < 0.8 ? 0 : 2) : (h < 0.55 ? 0 : h < 0.85 ? 2 : 1);
  };
  const live = trees.filter((t, i) => !dead[i]);
  const liveN = live.length, deadN = trees.length - liveN;
  const formCounts = [0, 0, 0];
  for (const t of live) formCounts[formOf(t)]++;
  const trunks = new THREE.InstancedMesh(trunkGeo,
    surfaceMaterial('bark', { vertexColors: false }), Math.max(1, liveN));
  const canopies = canopyForms.map((geo, f) => new THREE.InstancedMesh(
    geo, canopyMaterial(), Math.max(1, formCounts[f])));
  const crowns = new THREE.InstancedMesh(crownGeo, canopyMaterial(),
    Math.max(1, formCounts[1]));
  let ci = 0;
  const snags = deadN ? new THREE.InstancedMesh(trunkGeo,
    surfaceMaterial('dead_bark', { vertexColors: false }), deadN) : null;
  const branchGeo = new THREE.ConeGeometry(0.09, 2.6, 4);
  branchGeo.translate(0, 1.3, 0);
  // Bare branches on snags, living limbs under live crowns.
  const branches = new THREE.InstancedMesh(branchGeo,
    surfaceMaterial('dead_bark', { vertexColors: false }),
    Math.max(1, deadN * 3 + liveN * 2));
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(),
        e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
  let li = 0, di = 0, bi = 0;
  const fi = [0, 0, 0];
  trees.forEach((t, i) => {
    const sc = t.h / 10;
    const lean = (hash2(t.p[0], t.p[1], 122) - 0.5) * 0.30;
    e.set(lean, (i * 2.399) % (Math.PI * 2), lean * 0.7); q.setFromEuler(e);
    v.set(t.p[0], t.ground - 0.3, -t.p[1]);
    if (dead[i]) {
      s.set(sc * 0.8, sc * 1.5, sc * 0.8); // taller, thinner snag
      m.compose(v, q, s);
      snags.setMatrixAt(di, m);
      for (let k = 0; k < 3; k++) {
        const a = hash2(t.p[0] + k, t.p[1], 123) * Math.PI * 2;
        e.set(0.9 + hash2(t.p[0], t.p[1] + k, 124) * 0.5, a, 0);
        q.setFromEuler(e);
        v.set(t.p[0], t.ground + t.h * (0.42 + k * 0.16), -t.p[1]);
        s.set(sc, sc * (0.8 - k * 0.18), sc);
        m.compose(v, q, s);
        branches.setMatrixAt(bi++, m);
      }
      di++;
    } else {
      const wide = 0.85 + hash2(t.p[0], t.p[1], 126) * 0.55;
      s.set(sc * wide, sc * (0.9 + hash2(t.p[0], t.p[1], 125) * 0.35), sc * wide);
      m.compose(v, q, s);
      trunks.setMatrixAt(li, m);
      const f = formOf(t);
      canopies[f].setMatrixAt(fi[f], m);
      if (f === 1) crowns.setMatrixAt(ci, m);
      const col = ctx.territory.treeAt(t.p[0], t.p[1], new THREE.Color());
      const grey = (col.r + col.g + col.b) / 3;
      col.lerp(new THREE.Color(grey, grey, grey), 0.22); // ash-dulled
      const shade = 0.75 + hash2(t.p[0], t.p[1], 128) * 0.45;
      canopies[f].setColorAt(fi[f], col.clone().multiplyScalar(shade));
      // Upper crown lighter — light catches the top of the stand.
      if (f === 1) crowns.setColorAt(ci++, col.multiplyScalar(shade * 1.18));
      fi[f]++; li++;
      for (let k = 0; k < 2; k++) {
        const a = hash2(t.p[0] + k * 3, t.p[1], 129) * Math.PI * 2;
        e.set(1.05 + hash2(t.p[0], t.p[1] + k, 130) * 0.4, a, 0);
        q.setFromEuler(e);
        v.set(t.p[0], t.ground + t.h * (0.34 + k * 0.15), -t.p[1]);
        s.set(sc * 0.9, sc * (0.75 - k * 0.2), sc * 0.9);
        m.compose(v, q, s);
        branches.setMatrixAt(bi++, m);
      }
    }
  });
  for (const c of [...canopies, crowns]) {
    if (!c.instanceColor) c.setColorAt(0, new THREE.Color(1, 1, 1));
    c.instanceColor.needsUpdate = true;
    c.castShadow = true;
  }
  branches.count = bi;
  crowns.count = ci;
  for (const mesh of [trunks, ...canopies, crowns, snags, branches])
    if (mesh) { mesh.frustumCulled = false; group.add(mesh); }
  group.userData.forestForms = formCounts;
  return group;
}

// ---- Utilities (sections 6 + 7): the old networks, in-world ----
// Every type renders as its in-world system (docs/utilities-plan.md):
//   power    bell-wire: sagging gold spans on wire-shrine poles
//            with crossarms and lit insulators
//   telecom  signal thread: violet spans to masts with pulsing
//            beacons, cabinets at doors
//   gas      ember mains: raised rusted pipe, vents glowing ember
//   water    clear veins: pale channel, standpipes, red sentries
//   sewer    under-roads: dark channel, iron mouths in the street
//   rushlight lamps along the streets, flickering (materials.js)
// Real funnel records and synthesized town networks (networks.js)
// arrive in the same sections and render the same way.
export function buildUtilities(ctx, lines, points) {
  const group = new THREE.Group();
  const groundY = p => Math.max(ctx.heightAt(p[0], p[1]), ctx.waterLevel);
  const buckets = new Buckets();

  // Elevated spans with catenary sag, subdivided so the dip reads.
  const spanLines = { power: [], telecom: [] };
  for (const l of lines) {
    // Dec 17 2026: no overhead wires in the walk. The bell-wire and
    // signal-thread spans read as telephone lines; their sites carry
    // rest shrines instead (networks.js placeShrines).
    if (l.t !== 'power' && l.t !== 'telecom') continue;
    if (!ctx.wires) continue;
    const lift = l.t === 'power' ? 8.2 : 12.5;
    for (let i = 0; i + 1 < l.p.length; i++) {
      const a = l.p[i], b = l.p[i + 1];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len > 900 || len < 2) continue;
      // 6 m samples, each lifted over the highest ground around it:
      // 16 m+ chords cut into crests and the wire lay on the hill.
      const steps = Math.max(2, Math.min(150, Math.ceil(len / 6)));
      const sag = Math.min(2.6, len * 0.045);
      let prev = null;
      for (let s = 0; s <= steps; s++) {
        const f = s / steps;
        const x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f;
        const hs = 0.5 / steps;
        const gMax = Math.max(groundY([x, y]),
          groundY([a[0] + (b[0] - a[0]) * Math.max(0, f - hs), a[1] + (b[1] - a[1]) * Math.max(0, f - hs)]),
          groundY([a[0] + (b[0] - a[0]) * Math.min(1, f + hs), a[1] + (b[1] - a[1]) * Math.min(1, f + hs)]));
        const h = gMax + lift - Math.sin(Math.PI * f) * sag;
        if (prev) spanLines[l.t].push(prev[0], prev[1], prev[2], x, h, -y);
        prev = [x, h, -y];
      }
    }
  }
  const SPAN_STYLE = { power: [0xe8b13c, 0.9], telecom: [0xb48ce8, 0.85] };
  for (const [t, pos] of Object.entries(spanLines)) {
    if (!pos.length) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const seg = new THREE.LineSegments(g, wireMaterial(SPAN_STYLE[t][0], SPAN_STYLE[t][1]));
    seg.frustumCulled = false;
    seg.userData.surface = 'span:' + t;
    group.add(seg);
  }

  // Ground channels as ribbons: ember pipe raised, clear vein
  // pale, under-road dark. Width/lift/tint per type.
  const CHANNEL = {
    gas:   { surface: 'rusted_pipe', width: 0.55, lift: 0.32, tint: [0.95, 0.8, 0.68] },
    water: { surface: 'spalling_concrete', width: 0.8, lift: 0.16, tint: [0.62, 0.78, 0.88] },
    sewer: { surface: 'ash_dirt', width: 1.15, lift: 0.1, tint: [0.34, 0.36, 0.3] },
  };
  for (const l of lines) {
    const ch = CHANNEL[l.t];
    if (!ch) continue;
    const b = buckets.get(ch.surface + '#' + l.t);
    const tile = fallbackTiling(ch.surface);
    let along = 0;
    for (let i = 0; i + 1 < l.p.length; i++) {
      const a = l.p[i], bb = l.p[i + 1];
      const len = Math.hypot(bb[0] - a[0], bb[1] - a[1]);
      if (len > 900 || len < 1) continue;
      const steps = Math.max(1, Math.ceil(len / 14));
      const nx = -(bb[1] - a[1]) / len * ch.width / 2;
      const ny = (bb[0] - a[0]) / len * ch.width / 2;
      for (let s = 0; s < steps; s++) {
        const f0 = s / steps, f1 = (s + 1) / steps;
        const x0 = a[0] + (bb[0] - a[0]) * f0, y0 = a[1] + (bb[1] - a[1]) * f0;
        const x1 = a[0] + (bb[0] - a[0]) * f1, y1 = a[1] + (bb[1] - a[1]) * f1;
        const h0 = groundY([x0, y0]) + ch.lift, h1 = groundY([x1, y1]) + ch.lift;
        b.pos.push(x0 + nx, h0, -(y0 + ny), x0 - nx, h0, -(y0 - ny),
                   x1 - nx, h1, -(y1 - ny), x1 + nx, h1, -(y1 + ny));
        for (let k = 0; k < 4; k++) b.col.push(...ch.tint);
        const v0 = wrapUv(along / tile, 64), v1 = v0 + (len / steps) / tile;
        b.uv.push(0, v0, ch.width / tile, v0, ch.width / tile, v1, 0, v1);
        b.idx.push(b.vi, b.vi + 1, b.vi + 2, b.vi, b.vi + 2, b.vi + 3);
        b.vi += 4;
        along += len / steps;
      }
    }
  }
  const channels = buckets.build({ ao: false, receiveShadow: true });
  if (channels) group.add(channels);

  // Points, instanced by kind.
  const byKind = {};
  for (const p of points) (byKind[p.k || p.t] ??= []).push(p);
  const addInstanced = (geo, material, list, place) => {
    if (!list?.length) return null;
    const mesh = new THREE.InstancedMesh(geo, material, list.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(),
          e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
    list.forEach((p, i) => {
      const t = place(p, i);
      e.set(t.rx || 0, t.ry || 0, t.rz || 0); q.setFromEuler(e);
      v.set(t.x, t.y, t.z); s.set(t.s || 1, t.sy || t.s || 1, t.s || 1);
      m.compose(v, q, s);
      mesh.setMatrixAt(i, m);
      if (t.color) mesh.setColorAt(i, new THREE.Color(t.color));
    });
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    group.add(mesh);
    return mesh;
  };
  const at = (p, dy = 0) => ({ x: p.p[0], y: groundY(p.p) + dy, z: -p.p[1],
                               ry: hash2(p.p[0], p.p[1], 141) * Math.PI * 2 });
  const beam = surfaceMaterial('timber_beam', { vertexColors: false });
  const deadBeam = surfaceMaterial('dead_bark', { vertexColors: false });

  // Wire-shrines: pole + crossarm + two lit insulators.
  // Poles and masts stay out of the walk unless a caller asks for
  // wires (ctx.wires); their sites carry the rest shrines below.
  const poles = ctx.wires ? [...(byKind.pole || []),
                 ...points.filter(p => p.t === 'power' && !p.k)] : [];
  const poleGeo = scaleUv(softCylinder(0.2, 0.14, 8.6, 12, 0.05),
    1 / fallbackTiling('timber_beam'), 1 / fallbackTiling('timber_beam'));
  poleGeo.translate(0, 4.3, 0);
  addInstanced(poleGeo, beam, poles, p => at(p));
  const armGeo = roundedBox(2.2, 0.14, 0.14, 0.035);
  armGeo.translate(0, 8.05, 0);
  addInstanced(armGeo, deadBeam, poles, p => at(p));
  // glass insulators: ribbed bells, not gems
  const insGeo = lathe([[0, 0.1], [0.05, 0.1], [0.07, 0.05], [0.12, 0.02], [0.09, -0.01],
    [0.12, -0.04], [0.1, -0.08], [0.04, -0.09], [0, -0.09]], 16);
  const insulators = poles.flatMap(p => [p, p]);
  addInstanced(insGeo, glowMaterial('bell'), insulators, (p, i) => {
    const a = at(p, 8.28), side = i % 2 ? 0.95 : -0.95;
    a.x += Math.cos(a.ry) * side; a.z -= Math.sin(a.ry) * side;
    return a;
  });

  // Signal masts: blackened lattice taper, cross bars, beacon.
  const masts = ctx.wires ? [...(byKind.mast || []),
                 ...points.filter(p => p.t === 'telecom' && !p.k)] : [];
  // Rest shrines: a stone plinth, a roofed niche with its lamp lit,
  // a timber bench in front and a prayer-rag post at the side. Front
  // (+z local) faces where the traveller stands to rest.
  const shrines = byKind.shrine || [];
  if (shrines.length) {
    const stoneParts = [];
    const plinth = roundedBox(2.4, 0.4, 1.8, 0.06); plinth.translate(0, 0.2, 0); stoneParts.push(plinth);
    const niche = roundedBox(1.1, 1.6, 0.8, 0.05); niche.translate(0, 1.2, -0.35); stoneParts.push(niche);
    const step = roundedBox(1.2, 0.18, 0.5, 0.04); step.translate(0, 0.09, 1.1); stoneParts.push(step);
    const stoneGeo = merge(stoneParts);
    const timberParts = [];
    const roof = lathe([[0, 0.4], [1.05, -0.4]], 4); roof.rotateY(Math.PI / 4); roof.translate(0, 2.4, -0.35); timberParts.push(roof);
    const seat = roundedBox(1.7, 0.09, 0.42, 0.02); seat.translate(0, 0.86, 0.45); timberParts.push(seat);
    for (const x of [-0.7, 0.7]) { const leg = roundedBox(0.1, 0.46, 0.36, 0.02); leg.translate(x, 0.63, 0.45); timberParts.push(leg); }
    const ragPost = softCylinder(0.06, 0.05, 2.6, 8, 0.01); ragPost.translate(1.05, 1.7, 0.55); timberParts.push(ragPost);
    // the way-lamp: a tall post with a lamp at its head, seen from
    // down the street, so a traveller can find the next rest
    const wayPost = softCylinder(0.09, 0.07, 3.4, 8, 0.02); wayPost.translate(-1.05, 2.1, 0.55); timberParts.push(wayPost);
    const wayArm = roundedBox(0.5, 0.08, 0.08, 0.02); wayArm.translate(-0.85, 3.7, 0.55); timberParts.push(wayArm);
    const timberGeo = merge(timberParts);
    const ragGeo = roundedBox(0.04, 0.7, 0.32, 0.01); ragGeo.translate(1.05, 2.55, 0.73);
    const lampGeo = roundedBox(0.34, 0.46, 0.3, 0.05); lampGeo.translate(0, 1.33, 0.07);
    const capGeo = roundedBox(0.26, 0.1, 0.26, 0.03); capGeo.translate(0, 2.06, -0.35);
    const wayLamp = roundedBox(0.26, 0.34, 0.26, 0.04); wayLamp.translate(-0.65, 3.47, 0.55);
    const face = p => {
      // face the nearest point of the street the pole stood on: the
      // shrine turns its niche toward open ground, away from walls
      const a = at(p);
      a.ry = hash2(p.p[0], p.p[1], 151) * Math.PI * 2;
      a.s = 1.5;
      return a;
    };
    addInstanced(stoneGeo, surfaceMaterial('worn_stone', { vertexColors: false }), shrines, face);
    addInstanced(timberGeo, surfaceMaterial('timber_beam', { vertexColors: false }), shrines, face);
    addInstanced(ragGeo, surfaceMaterial('mud', { vertexColors: false }), shrines, face);
    addInstanced(lampGeo, glowMaterial('ember'), shrines, face);
    addInstanced(capGeo, glowMaterial('bell'), shrines, face);
    addInstanced(wayLamp, glowMaterial('ember'), shrines, face);
  }
  const mastGeo = scaleUv(softCylinder(1.15, 0.22, 24, 16, 0.08),
    1 / fallbackTiling('blackened_metal'), 1 / fallbackTiling('blackened_metal'));
  mastGeo.translate(0, 12, 0);
  addInstanced(mastGeo, surfaceMaterial('blackened_metal', { vertexColors: false }),
    masts, p => at(p));
  const barGeo = roundedBox(3.4, 0.16, 0.16, 0.04);
  addInstanced(barGeo, surfaceMaterial('cable_bundle', { vertexColors: false }),
    masts.flatMap(p => [p, p, p]), (p, i) => at(p, 17 + (i % 3) * 3));
  const beaconGeo = lantern(0.34).glass;
  addInstanced(beaconGeo, glowMaterial('signal'), masts, p => at(p, 24.5));
  // Cabinets: riveted boxes with a violet seam of light.
  const cabGeo = roundedBox(1.25, 1.5, 0.55, 0.06);
  cabGeo.translate(0, 0.75, 0);
  addInstanced(cabGeo, surfaceMaterial('riveted_plate', { vertexColors: false }),
    byKind.cabinet, p => at(p));
  const seamGeo = roundedBox(1.27, 0.06, 0.57, 0.02);
  seamGeo.translate(0, 1.32, 0);
  addInstanced(seamGeo, glowMaterial('signal'), byKind.cabinet, p => at(p));

  // Ember vents: short rusted stacks with a glowing mouth.
  const ventGeo = scaleUv(softCylinder(0.34, 0.24, 1.5, 16, 0.05),
    1 / fallbackTiling('rusted_pipe'), 1 / fallbackTiling('rusted_pipe'));
  ventGeo.translate(0, 0.75, 0);
  addInstanced(ventGeo, surfaceMaterial('rusted_pipe', { vertexColors: false }),
    byKind.vent, p => at(p));
  const mouthGeo = softCylinder(0.22, 0.2, 0.06, 16, 0.02);
  addInstanced(mouthGeo, glowMaterial('ember'), byKind.vent, p => at(p, 1.52));
  // Valve wheels: tarnished brass discs on the main.
  const valveGeo = new THREE.TorusGeometry(0.38, 0.045, 8, 28); valveGeo.rotateX(Math.PI / 2);
  addInstanced(valveGeo, surfaceMaterial('tarnished_brass', { vertexColors: false }),
    byKind.valve, p => ({ ...at(p, 0.75), rx: Math.PI / 2.4 }));
  const valvePostGeo = softCylinder(0.11, 0.09, 0.75, 12, 0.02);
  valvePostGeo.translate(0, 0.37, 0);
  addInstanced(valvePostGeo, surfaceMaterial('heavy_rust', { vertexColors: false }),
    byKind.valve, p => at(p));

  // Standpipes and red sentries.
  const standGeo = softCylinder(0.14, 0.11, 1.25, 14, 0.03);
  standGeo.translate(0, 0.62, 0);
  addInstanced(standGeo, surfaceMaterial('tarnished_brass', { vertexColors: false }),
    byKind.standpipe, p => at(p));
  const spoutGeo = softCylinder(0.05, 0.05, 0.55, 10, 0.015); spoutGeo.rotateZ(Math.PI / 2);
  spoutGeo.translate(0.24, 1.12, 0);
  addInstanced(spoutGeo, surfaceMaterial('tarnished_brass', { vertexColors: false }),
    byKind.standpipe, p => at(p));
  const hydGeo = softCylinder(0.26, 0.2, 0.85, 16, 0.05);
  hydGeo.translate(0, 0.42, 0);
  addInstanced(hydGeo, surfaceMaterial('rust_streak_iron', { vertexColors: false }),
    byKind.hydrant, p => ({ ...at(p), color: 0xb0402e }));
  const hydCapGeo = lathe([[0, 0.17], [0.06, 0.16], [0.16, 0.1], [0.21, 0.02], [0.2, -0.04], [0, -0.04]], 16);
  addInstanced(hydCapGeo, surfaceMaterial('heavy_rust', { vertexColors: false }),
    byKind.hydrant, p => at(p, 0.92));

  // Iron mouths: flat rings in the street.
  const mouthRingGeo = softCylinder(0.68, 0.62, 0.14, 24, 0.04);
  mouthRingGeo.translate(0, 0.07, 0);
  addInstanced(mouthRingGeo, surfaceMaterial('blackened_metal', { vertexColors: false }),
    byKind.manhole, p => at(p));
  const mouthDarkGeo = softCylinder(0.48, 0.48, 0.16, 24, 0.02);
  mouthDarkGeo.translate(0, 0.08, 0);
  addInstanced(mouthDarkGeo, glowMaterial('darkGlass'), byKind.manhole, p => at(p));

  // Rushlights: lamp posts with flickering heads and caps.
  const lampPostGeo = scaleUv(softCylinder(0.1, 0.065, 3.4, 12, 0.03),
    1 / fallbackTiling('timber_beam'), 1 / fallbackTiling('timber_beam'));
  lampPostGeo.translate(0, 1.7, 0);
  addInstanced(lampPostGeo, beam, byKind.lamp, p => at(p));
  // A glass globe in a cast-iron cage under a domed cap (it was an
  // octahedron "gem" with a six-sided cone hat).
  const lampHead = lantern(0.2);
  addInstanced(lampHead.glass, glowMaterial('rushlight'), byKind.lamp, p => at(p, 3.68));
  addInstanced(lampHead.frame, surfaceMaterial('heavy_rust', { vertexColors: false }),
    byKind.lamp, p => at(p, 3.68));

  // Any other typed point (substation, tank, works): a kit-metal
  // block so real funnel points are never invisible.
  const known = new Set(['pole', 'mast', 'cabinet', 'vent', 'valve',
    'standpipe', 'hydrant', 'manhole', 'lamp']);
  const rest = points.filter(p => !known.has(p.k) && p.k);
  const blockGeo = roundedBox(2.4, 2.0, 2.4, 0.14);
  blockGeo.translate(0, 1.0, 0);
  addInstanced(blockGeo, surfaceMaterial('riveted_plate', { vertexColors: false }),
    rest, p => at(p));

  return group.children.length ? group : null;
}

// ---- Trades (section 10): a lit lantern post at every spawn hook ----
export function buildLanterns(ctx, spawns) {
  const trades = spawns.filter(s => s.kind === 'trade' || s.kind === 'civic');
  if (!trades.length) return null;
  const group = new THREE.Group();
  const postGeo = scaleUv(softCylinder(0.09, 0.065, 2.6, 12, 0.025),
    1 / fallbackTiling('timber_beam'), 1 / fallbackTiling('timber_beam'));
  postGeo.translate(0, 1.3, 0);
  const head = lantern(0.17);
  const lampGeo = head.glass.translate(0, 2.88, 0);
  const frameGeo = head.frame.translate(0, 2.88, 0);
  const posts = new THREE.InstancedMesh(postGeo,
    surfaceMaterial('timber_beam', { vertexColors: false }), trades.length);
  const lamps = new THREE.InstancedMesh(lampGeo, lanternMaterial(), trades.length);
  const frames = new THREE.InstancedMesh(frameGeo,
    surfaceMaterial('heavy_rust', { vertexColors: false }), trades.length);
  const m = new THREE.Matrix4();
  trades.forEach((s, i) => {
    const g = Math.max(ctx.heightAt(s.p[0], s.p[1]), ctx.waterLevel + 0.2);
    s.ground = g;
    m.makeTranslation(s.p[0], g, -s.p[1]);
    posts.setMatrixAt(i, m); lamps.setMatrixAt(i, m); frames.setMatrixAt(i, m);
  });
  posts.frustumCulled = lamps.frustumCulled = frames.frustumCulled = false;
  group.add(posts, lamps, frames);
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

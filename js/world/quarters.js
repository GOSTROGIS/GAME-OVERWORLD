// Faction quarters in the walkable world: baked placements
// (tools/build_quarters.mjs) built from kit pieces (data/kits/*.json).
//
// One InstancedMesh per (piece, surface): a quarter of 60+ pieces is
// a few dozen draw calls. Every placement is settled again under
// gravity on the live ground truth and must pass the clash gate
// against the live colliders before it is drawn. Failures are
// dropped and reported (__hm.clash.quarters), never shown.
// Accepted pieces become colliders (whole footprint, or just the
// legs of open frames you can walk under).

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { surfaceMaterial, fallbackTiling } from './materials.js?v=33';
import { settle, checkPlacements, footprint } from './clash.js?v=1';
import { roundedBox, softCylinder, lathe } from './shapes.js?v=1';

const DEG = Math.PI / 180;

export async function loadQuarters(slug) {
  try {
    const r = await fetch(`data/quarters/${slug}.json?v=19`);
    if (!r.ok) return null;
    const q = await r.json();
    const pieces = {};
    for (const k of q.kits || ['steampunk']) {
      const kr = await fetch(`data/kits/${k}.json?v=19`);
      if (kr.ok) Object.assign(pieces, (await kr.json()).pieces);
    }
    const design = await fetch('data/faction-design.json?v=2')
      .then(x => (x.ok ? x.json() : null)).catch(() => null);
    return { ...q, pieces, design };
  } catch { return null; }
}

// Box-projected UVs in fallback tiles, so kit parts tile at true
// scale like the buildings around them.
function boxUv(geo, tile) {
  geo = geo.index ? geo.toNonIndexed() : geo;
  geo.computeVertexNormals();
  const p = geo.getAttribute('position'), n = geo.getAttribute('normal');
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    let u, v;
    if (ay >= ax && ay >= az) { u = x; v = z; }
    else if (ax >= az) { u = z; v = y; }
    else { u = x; v = y; }
    uv[i * 2] = u / tile; uv[i * 2 + 1] = v / tile;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}

export const BELL_PROFILE = [[0, 0.5], [0.13, 0.49], [0.21, 0.44], [0.25, 0.33], [0.26, 0.15], [0.29, -0.05], [0.35, -0.22], [0.43, -0.37], [0.49, -0.46], [0.5, -0.5], [0, -0.5]];

export function partGeometry(part) {
  const [sx, sy, sz] = part.size;
  let g;
  switch (part.shape) {
    // Worn, rounded edges on every kit part (no hard 90° corners).
    case 'box': g = roundedBox(sx, sy, sz); break;
    case 'cyl': g = softCylinder(sx / 2, sx / 2, sy, 28); g.scale(1, 1, sz / sx); break;
    case 'cylx': g = softCylinder(sy / 2, sy / 2, sx, 28); g.rotateZ(Math.PI / 2); g.scale(1, 1, sz / sy); break;
    case 'cylz': g = softCylinder(sx / 2, sx / 2, sz, 28); g.rotateX(Math.PI / 2); g.scale(1, sy / sx, 1); break;
    case 'cone': g = new THREE.ConeGeometry(sx / 2, sy, 28, 2, true); g.scale(1, 1, sz / sx); break;
    case 'dome': g = new THREE.SphereGeometry(sx / 2, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2);
      g.scale(1, sy / (sx / 2), sz / sx); break;
    case 'banner': g = new THREE.PlaneGeometry(sx, sy); g.rotateY(Math.PI); break;
    // bell: a cast bell's flared profile, unit height, mouth at the bottom
    case 'bell': g = lathe(BELL_PROFILE, 28); g.scale(sx, sy, sz); break;
    // ring: flat torus, size = [outer diameter, tube thickness, depth diameter]
    case 'ring': g = new THREE.TorusGeometry((sx - sy) / 2, sy / 2, 12, 48); g.rotateX(Math.PI / 2);
      g.scale(1, 1, sz / sx); break;
    default: throw new Error('unknown shape ' + part.shape);
  }
  if (part.rot) {
    // Kit frame: +z is the piece's front, and three's local z is the
    // negated front, so tilts about x and y flip sign (the Blender
    // export flips them the same way).
    if (part.rot[0]) g.rotateX(-part.rot[0] * DEG);
    if (part.rot[1]) g.rotateY(-part.rot[1] * DEG);
    if (part.rot[2]) g.rotateZ(part.rot[2] * DEG);
  }
  g.translate(part.at[0], part.at[1], -part.at[2]);
  return g;
}

const sigilCache = new Map();
function bannerMaterial(faction, design) {
  if (sigilCache.has(faction)) return sigilCache.get(faction);
  const f = design?.factions?.[faction];
  const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(f?.banner?.field || '#3a3226'),
    roughness: 1, side: THREE.DoubleSide, envMapIntensity: 0.25 });
  sigilCache.set(faction, mat);
  if (f?.sigil && typeof Image !== 'undefined') {
    const img = new Image();
    img.onload = () => {
      const cv = document.createElement('canvas');
      cv.width = 280; cv.height = 640;
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      mat.map = tex; mat.color.set(0xffffff); mat.needsUpdate = true;
    };
    img.src = f.sigil + '?v=2';
  }
  return mat;
}

// Colliders for an accepted placement: the whole footprint, or one
// square per leg for frames a traveller can walk under.
export function collidersFor(p, piece) {
  if (piece.collider === 'none' || p.solid === false) return [];
  if (piece.collider === 'legs' && piece.legs) {
    const s = piece.legSize || 0.5, c = Math.cos(p.yaw), sn = Math.sin(p.yaw);
    return piece.legs.map(([a, b]) =>
      footprint({ x: p.x + a * c - b * sn, y: p.y + a * sn + b * c, w: s, d: s, yaw: p.yaw }));
  }
  return [footprint(p)];
}

export function buildQuarters(data, { heightAt, colliders, waterLevel, clashReport }) {
  const group = new THREE.Group();
  if (!data) return { group, accepted: [], places: [], violations: [] };
  const { pieces, design } = data;
  // Gravity + gate on the live ground and the live colliders.
  const settled = data.placements.filter(p => pieces[p.piece]).map(p =>
    settle({ ...p, kind: p.piece }, heightAt));
  const { passed, violations } = checkPlacements(settled, { colliders, waterLevel });
  if (clashReport) clashReport.push(...violations);
  for (const p of passed)
    for (const poly of collidersFor(p, pieces[p.piece])) {
      const i = colliders.add(poly, p.h, p.base);
      if (i >= 0) colliders.colliders[i].tag = 'quarter';
    }

  const byPiece = new Map();
  for (const p of passed) {
    const key = p.piece + (p.banner ? '|' + p.banner : '');
    if (!byPiece.has(key)) byPiece.set(key, []);
    byPiece.get(key).push(p);
  }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0),
        v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  for (const [key, list] of byPiece) {
    const [pieceName, bannerFaction] = key.split('|');
    const piece = pieces[pieceName];
    const bySurface = new Map();
    for (const part of piece.parts) {
      if (!bySurface.has(part.surface)) bySurface.set(part.surface, []);
      bySurface.get(part.surface).push(part);
    }
    for (const [surface, parts] of bySurface) {
      const banner = surface === 'banner';
      const geos = parts.map(pt => {
        const g = partGeometry(pt);
        if (!banner) return boxUv(g, fallbackTiling(surface));
        // the whole sigil across the cloth, not tiled
        const flat = g.index ? g.toNonIndexed() : g;
        const pos = flat.getAttribute('position'), uv = new Float32Array(pos.count * 2);
        const [sx, sy] = pt.size;
        for (let i = 0; i < pos.count; i++) {
          uv[i * 2] = 0.5 - (pos.getX(i) - pt.at[0]) / sx;
          uv[i * 2 + 1] = (pos.getY(i) - (pt.at[1] - sy / 2)) / sy;
        }
        flat.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
        flat.computeVertexNormals();
        return flat;
      });
      const merged = mergeGeometries(geos, false);
      const mat = banner ? bannerMaterial(bannerFaction || list[0].faction, design)
        : surfaceMaterial(surface, { vertexColors: false, ao: true });
      const inst = new THREE.InstancedMesh(merged, mat, list.length);
      list.forEach((p, i) => {
        q.setFromAxisAngle(up, p.yaw);
        v.set(p.x, p.base, -p.y);
        m.compose(v, q, one);
        inst.setMatrixAt(i, m);
      });
      inst.castShadow = true;
      inst.receiveShadow = true;
      inst.frustumCulled = false;
      inst.userData = { piece: pieceName, surface };
      group.add(inst);
    }
  }
  // Entering a quarter is a discovery: in-world name and faction.
  const places = (data.quarters || []).map(qr => ({
    name: qr.name, factionName: qr.factionName || '', x: qr.hero.x, y: qr.hero.y, radius: qr.radius,
  }));
  return { group, accepted: passed, places, violations };
}

// Export bundle for Blender / SlipCurve Digital Twin:
//   node tools/export_quarters_bundle.mjs cinderward
// Writes exports/<slug>/bundle.json with the kit pieces, the baked
// placements (re-settled on the walkable ground mesh), the surface
// catalogue and a terrain patch around the quarters, so the external
// builds sit on exactly the ground the browser draws.
// tools/export_quarters.py turns the bundle into the Blender script,
// per-piece GLB files and the .sliptwin.json scene.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Heightfield } from '../js/world/collision.js';
import { MeshSurface, settle } from '../js/world/clash.js';
import { SURFACES } from '../js/world/surfaces.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const slug = process.argv[2] || 'cinderward';
const read = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const q = read(`data/quarters/${slug}.json`);
const skel = read(`data/regions/${slug}-skeleton.json`);
const hm = read(`data/regions/${slug}-heightmap.json`);
const pieces = {};
for (const k of q.kits) Object.assign(pieces, read(`data/kits/${k}.json`).pieces);

const [S, W, N, E] = hm.bbox;
const raw = Buffer.from(hm.data, 'base64');
const grid = new Int16Array(raw.buffer, raw.byteOffset, raw.byteLength / 2);
const kx = 111320 * Math.cos(skel.origin.lat * Math.PI / 180), ky = 110540;
const hf = new Heightfield(grid, hm.grid, (W - skel.origin.lon) * kx, (E - skel.origin.lon) * kx,
  (S - skel.origin.lat) * ky, (N - skel.origin.lat) * ky);
const R = 3200;
const surface = new MeshSurface((x, y) => hf.heightAt(x, y), { x0: -R, x1: R, y0: -R, y1: R }, 257);
const heightAt = (x, y) => surface.heightAt(x, y);

const placements = q.placements.map(p => ({ ...p, base: settle({ ...p }, heightAt).base }));
const xs = placements.map(p => p.x), ys = placements.map(p => p.y);
const pad = 60, step = 6;
const bounds = { x0: Math.floor((Math.min(...xs) - pad) / step) * step, x1: Math.ceil((Math.max(...xs) + pad) / step) * step,
                 y0: Math.floor((Math.min(...ys) - pad) / step) * step, y1: Math.ceil((Math.max(...ys) + pad) / step) * step };
const nx = Math.round((bounds.x1 - bounds.x0) / step) + 1, ny = Math.round((bounds.y1 - bounds.y0) / step) + 1;
const heights = [];
for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++)
  heights.push(Math.round(heightAt(bounds.x0 + i * step, bounds.y0 + j * step) * 100) / 100);
const origin = { x: Math.round((bounds.x0 + bounds.x1) / 2), y: Math.round((bounds.y0 + bounds.y1) / 2),
                 z: Math.floor(Math.min(...placements.map(p => p.base))) };

const used = new Set(Object.values(pieces).flatMap(pc => pc.parts.map(p => p.surface)));
const surfaces = {};
for (const s of used) if (SURFACES[s]) surfaces[s] = { ...SURFACES[s] };

const out = { schemaVersion: 1, region: slug, units: 'metres; x east, y north, z up',
  origin, quarters: q.quarters, pieces, placements, surfaces,
  terrain: { x0: bounds.x0, y0: bounds.y0, step, nx, ny, heights } };
fs.mkdirSync(path.join(ROOT, `exports/${slug}`), { recursive: true });
fs.writeFileSync(path.join(ROOT, `exports/${slug}/bundle.json`), JSON.stringify(out));
console.log(`bundle: ${placements.length} placements, ${Object.keys(pieces).length} pieces, terrain ${nx}x${ny} @ ${step} m, origin`, origin);

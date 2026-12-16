// Baked faction quarters: every placement passes the clash gate against
// the region's buildings and water, every piece exists in a kit, faction
// ids are real, and no real-place name leaks into the shipped data.
// Run before every publish: node tools/test-quarters.mjs
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Heightfield, ColliderField } from '../js/world/collision.js';
import { MeshSurface, settle, checkPlacements } from '../js/world/clash.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
let n = 0;
const ok = (c, m) => { assert.ok(c, m); n++; };

const factions = new Set(read('data/factions.json').factions.map(f => f.id));
const territories = read('data/territories.json');
const placedFactions = Object.values(territories.regions).flat().map(t => t.faction);
ok(placedFactions.length === factions.size && placedFactions.every(f => factions.has(f)),
   `every faction has a territory (${placedFactions.length}/${factions.size})`);
ok(territories.unplaced.length === 0, 'no unplaced factions');
const design = read('data/faction-design.json');
ok([...factions].every(f => design.factions[f]), 'every faction has a design entry');

const realNames = new Set();
for (const s of read('data/world.json').settlements) if (s.realPlace) realNames.add(String(s.realPlace).split(',')[0].trim());
for (const f of fs.readdirSync(path.join(ROOT, 'data/regions')).filter(f => f.endsWith('-skeleton.json')))
  for (const s of read(`data/regions/${f}`).settlements || []) if (s.name) realNames.add(s.name.split(',')[0].trim());

for (const file of fs.readdirSync(path.join(ROOT, 'data/quarters'))) {
  const slug = file.replace(/\.json$/, '');
  const q = read(`data/quarters/${file}`);
  const pieces = {};
  for (const k of q.kits) Object.assign(pieces, read(`data/kits/${k}.json`).pieces);
  ok(q.placements.every(p => pieces[p.piece]), `${slug}: every placement uses a kit piece`);
  ok(q.placements.every(p => factions.has(p.faction)), `${slug}: every placement belongs to a real faction`);
  ok(q.quarters.every(qq => q.placements.some(p => p.faction === qq.faction && p.landmark)),
     `${slug}: every quarter has its landmark`);
  ok(q.placements.filter(p => p.piece === 'banner_pole').length >= q.quarters.length,
     `${slug}: banners mark the quarters`);
  const text = fs.readFileSync(path.join(ROOT, `data/quarters/${file}`), 'utf8');
  const leaks = [...realNames].filter(nm => nm.length > 3 && text.includes(nm));
  ok(leaks.length === 0, `${slug}: no real-place names in shipped quarter data (${leaks.join(', ')})`);

  // Re-run gravity + the gate on the region's own ground and buildings.
  const skel = read(`data/regions/${slug}-skeleton.json`);
  const hm = read(`data/regions/${slug}-heightmap.json`);
  const dataJs = fs.readFileSync(path.join(ROOT, 'js/world/data.js'), 'utf8');
  const wl = +dataJs.match(new RegExp(`['"]?${slug}['"]?\\s*:\\s*\\{[^}]*\\}[^}]*waterLevel:\\s*(-?[\\d.]+)`, 's'))[1];
  const [S, W, N, E] = hm.bbox;
  const raw = Buffer.from(hm.data, 'base64');
  const grid = new Int16Array(raw.buffer, raw.byteOffset, raw.byteLength / 2);
  const kx = 111320 * Math.cos(skel.origin.lat * Math.PI / 180), ky = 110540;
  const hf = new Heightfield(grid, hm.grid, (W - skel.origin.lon) * kx, (E - skel.origin.lon) * kx,
    (S - skel.origin.lat) * ky, (N - skel.origin.lat) * ky);
  const colliders = new ColliderField(32);
  for (const b of skel.buildings) colliders.add(b.p, Math.max(b.h || 0, 3.2), -Infinity);
  // Desktop walks a 513 grid, phones a 257 grid: both must hold every piece.
  for (const n of [513, 257]) {
    const surf = new MeshSurface((x, y) => hf.heightAt(x, y), { x0: -3200, x1: 3200, y0: -3200, y1: 3200 }, n);
    const settled = q.placements.map(p => settle({ ...p, kind: p.piece }, (x, y) => surf.heightAt(x, y)));
    const { violations } = checkPlacements(settled, { colliders, waterLevel: wl });
    ok(violations.length === 0, `${slug}: ${q.placements.length} placements pass the clash gate on the ${n} ground (${JSON.stringify(violations.slice(0, 3))})`);
    if (n === 513) ok(settled.every((p, i) => Math.abs(p.base - q.placements[i].base) < 0.01), `${slug}: baked bases match the live ground truth`);
  }
}
// Gravity in the kit: every part that is not glowing must stand on the
// ground or rest against another part, and every cluster of parts must
// reach the ground. A part hanging in the air fails here, not in a
// screenshot. Bounds come from size/at, and a tilted part takes the
// sphere around it (generous, so only real gaps fail).
const GLOWING = new Set(['ember_seam', 'cold_seam', 'neon_trim', 'cyan_seam', 'fuchsia_seam']);
const unsupported = [];
for (const kit of fs.readdirSync(path.join(ROOT, 'data/kits')).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5))) {
  const pieces = JSON.parse(fs.readFileSync(path.join(ROOT, `data/kits/${kit}.json`), 'utf8')).pieces;
  for (const [name, pc] of Object.entries(pieces)) {
    const box = pt => {
      let [sx, sy, sz] = pt.size;
      if (pt.shape === 'ring') sy = pt.size[1];
      if (pt.shape === 'cylx') [sx, sy, sz] = [pt.size[0], pt.size[1], pt.size[2]];
      if (pt.shape === 'dome') return { x0: pt.at[0] - sx / 2, x1: pt.at[0] + sx / 2, y0: pt.at[1], y1: pt.at[1] + sy,
        z0: pt.at[2] - sz / 2, z1: pt.at[2] + sz / 2 };
      const h = pt.rot && pt.rot.some(v => v) ? Math.hypot(sx, sy, sz) / 2 : null;
      const [hx, hy, hz] = h ? [h, h, h] : [sx / 2, sy / 2, sz / 2];
      return { x0: pt.at[0] - hx, x1: pt.at[0] + hx, y0: pt.at[1] - hy, y1: pt.at[1] + hy, z0: pt.at[2] - hz, z1: pt.at[2] + hz };
    };
    const parts = pc.parts.filter(pt => !GLOWING.has(pt.surface) && pt.shape !== 'banner');
    const bb = parts.map(box), e = 0.06;
    const touch = (a, b) => a.x0 <= b.x1 + e && b.x0 <= a.x1 + e && a.y0 <= b.y1 + e && b.y0 <= a.y1 + e
      && a.z0 <= b.z1 + e && b.z0 <= a.z1 + e;
    const grounded = new Set(bb.map((b, i) => b.y0 <= e ? i : -1).filter(i => i >= 0));
    for (let grew = true; grew;) {
      grew = false;
      bb.forEach((b, i) => {
        if (grounded.has(i)) return;
        for (const j of grounded) if (touch(b, bb[j])) { grounded.add(i); grew = true; break; }
      });
    }
    const floating = parts.filter((_, i) => !grounded.has(i)).map(pt => `${pt.shape}@${pt.at.join(',')}`);
    if (floating.length) unsupported.push(`${kit}/${name}: ${floating.slice(0, 4).join(' ')}`);
    else n++;
  }
}
ok(unsupported.length === 0, `every solid kit part reaches the ground\n  ${unsupported.join('\n  ')}`);
// Every region plan is baked: a plan without its quarters file would
// ship a region with no factions on the ground.
for (const f of fs.readdirSync(path.join(ROOT, 'data/plans')).filter(f => f.endsWith('.json')))
  ok(fs.existsSync(path.join(ROOT, 'data/quarters', f)), `plan ${f} has baked quarters`);
console.log(`test-quarters: ${n} checks passed`);

// Node tests for dense chunk packs: index integrity against the
// source skeleton and expandPack round-trip into section records.
// Run: node tools/test-packs.mjs
import assert from 'node:assert';
import fs from 'node:fs';

const { expandPack, REGIONS, PACK_RADIUS } = await import('../js/world/data.js');

let n = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); n++; };

for (const slug of ['washhouse-row', 'rushlight-fen', 'sluice-chapel',
                    'anchor-field', 'pale-measure']) {
  const cfg = REGIONS[slug];
  ok(cfg && cfg.dense, slug + ' dense config');
  const index = JSON.parse(fs.readFileSync(
    `data/packs/${slug}/index.json`, 'utf8'));
  const skel = JSON.parse(fs.readFileSync(
    `data/regions/${slug}-skeleton.json`, 'utf8'));
  ok(index.counts.buildings === skel.counts.buildings, slug + ' counts');
  const packed = index.chunks.reduce((s, c) => s + c[2], 0);
  ok(packed === skel.buildings.length,
     `${slug} every building packed (${packed}/${skel.buildings.length})`);
  // Spawn chunk exists and expands to sane records.
  const cx = Math.floor(cfg.spawn.x / index.chunkSize);
  const cy = Math.floor(cfg.spawn.y / index.chunkSize);
  const pack = JSON.parse(fs.readFileSync(
    `data/packs/${slug}/${cx}_${cy}.json`, 'utf8'));
  const ex = expandPack(pack, cfg, () => cfg.waterLevel + 10);
  ok(ex.buildings.length > 0, slug + ' spawn chunk buildings');
  ok(ex.buildings.every(b => b.p.length > 2 && b.height >= 3.2
    && Number.isFinite(b.cx) && Number.isFinite(b.ground)),
     slug + ' expanded building records');
  ok(ex.roads.every(r => r.c && r.p.length > 1), slug + ' expanded roads');
  // Initial fetch set is a small slice of the whole city.
  const near = index.chunks.filter(([x, y]) =>
    Math.hypot((x + 0.5) * index.chunkSize - cfg.spawn.x,
               (y + 0.5) * index.chunkSize - cfg.spawn.y) < PACK_RADIUS);
  ok(near.length < index.chunks.length / 4,
     `${slug} initial packs ${near.length}/${index.chunks.length}`);
}
console.log(`test-packs: ${n} checks passed`);

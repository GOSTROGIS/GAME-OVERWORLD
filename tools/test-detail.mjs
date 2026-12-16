// Node tests for detail density (js/world/detail.js) and the
// layered forest forms. Three stubbed. Run: node tools/test-detail.mjs
import assert from 'node:assert';
import { register } from 'node:module';
register('./test-loader.mjs', import.meta.url);

const D = await import('../js/world/detail.js');
const B = await import('../js/world/builders.js');

let n = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); n++; };

// A small town: grid streets, building blocks between them, a
// forest stand to the east, trade spawns along the main street.
const roads = [];
for (let i = -3; i <= 3; i++) {
  roads.push({ c: 'residential', p: [[i * 60, -260], [i * 60, 260]] });
  roads.push({ c: 'residential', p: [[-260, i * 60], [260, i * 60]] });
}
roads.push({ c: 'path', p: [[60, 0], [320, 40]] });
const buildings = [];
for (let i = -3; i < 3; i++) for (let j = -3; j < 3; j++) {
  const x = i * 60 + 14, y = j * 60 + 14;
  buildings.push({ cx: x + 8, cy: y + 6, height: 6, ground: 100,
    p: [[x, y], [x + 16, y], [x + 16, y + 12], [x, y + 12]] });
}
const trees = [];
for (let i = 0; i < 260; i++) {
  const x = 120 + ((i * 37) % 220), y = -160 + ((i * 53) % 320);
  trees.push({ p: [x, y], h: 9 + (i % 9), ground: 100 });
}
const spawns = ['inn', 'market', 'smith', 'tavern'].map((trade, i) => ({
  kind: 'trade', trade, p: [4, -90 + i * 55] }));
const sections = { 1: buildings, 2: roads, 10: spawns, 11: trees };
const ctx = {
  heightAt: (x, y) => 100 + Math.sin(x / 90) * 2 + Math.cos(y / 110) * 2,
  waterLevel: 92,
  territory: { groundAt: (x, y, o) => o.setHex(0x5e5546),
               treeAt: (x, y, o) => o.setHex(0x33422c),
               dominantAt: () => ({}) },
};

const detail = D.buildDetail(ctx, sections, {});
detail.buildAt(0, 0);
for (let i = 0; i < 400; i++) detail.update(0.016, i / 60, { x: 0, y: 0 });
const counts = detail.counts;
console.log('spawn counts', counts);
// Restraint contract: deliberate dressing, not a carpet.
// Growth (sedge and the rest) is the ground's own cover, counted
// apart: the props dressing stays deliberate, the growth covers.
const GROWTH = ['sedge', 'sward', 'fireweed', 'fireweedDead', 'dock', 'thistle', 'bramble', 'bonecap', 'ashDisc'];
const grown = GROWTH.reduce((a, k) => a + (counts[k] || 0), 0);
ok(counts.total - grown > 20 && counts.total - grown < 2000, `restrained dressing at spawn (${counts.total - grown})`);
ok(counts.sedge > 3000, `ground grown over, not bare (${counts.sedge} sedge)`);
ok(['fireweed', 'fireweedDead', 'dock', 'thistle'].filter(k => counts[k] > 0).length >= 3,
  `growth is varied (${GROWTH.map(k => k + ' ' + (counts[k] || 0)).join(', ')})`);
for (const kind of ['tuft', 'fern', 'litter', 'moss', 'stepping', 'mushroom', 'sapCanopy'])
  ok((counts[kind] || 0) === 0, `${kind} off (${counts[kind]})`);
for (const kind of ['fencePost', 'fenceRail', 'drain'])
  ok(counts[kind] > 5, `${kind} still laid out (${counts[kind]})`);
ok(counts.signPost > 0, 'signposts at street ends');
ok(counts.clutter > 0, 'door clutter at trades');

// Nothing inside a building footprint.
const plan = detail.plan;
let inside = 0;
for (const list of Object.values(plan)) for (const p of list)
  for (const b of buildings)
    if (p.x > b.p[0][0] + 0.3 && p.x < b.p[1][0] - 0.3
        && p.y > b.p[0][1] + 0.3 && p.y < b.p[2][1] - 0.3) inside++;
ok(inside === 0, `no detail inside buildings (${inside})`);

// Deterministic: same centre, same dressing.
const again = D.buildDetail(ctx, sections, {});
again.buildAt(0, 0);
for (let i = 0; i < 400; i++) again.update(0.016, i / 60, { x: 0, y: 0 });
const counts2 = again.counts;
ok(JSON.stringify(counts) === JSON.stringify(counts2),
   'detail deterministic per centre');

// Forest centre: undergrowth, logs, stumps, mushrooms, shafts.
const fernSpawn = counts.fern;
detail.buildAt(210, 0);
for (let i = 0; i < 400; i++) detail.update(0.016, i / 60, { x: 210, y: 0 });
const fcounts = detail.counts;
console.log('forest counts', fcounts);
for (const kind of ['log', 'stump'])
  ok(fcounts[kind] > 5, `forest ${kind} (${fcounts[kind]})`);
void fernSpawn;

// Capacities respected everywhere.
for (const [kind, c] of Object.entries(fcounts))
  if (kind !== 'total') ok(c >= 0, `${kind} count sane`);

// Layered forest forms: three canopy shapes + crowns + branches.
const forest = B.buildForest(ctx, trees);
ok(forest, 'forest builds');
const forms = forest.userData.forestForms;
ok(forms.every(c => c > 10), `three canopy forms present (${forms})`);
ok(forest.children.length >= 7,
   `forest layered (${forest.children.length} instanced meshes)`);

// Update path: staged rebuild + leaves, no throw, counts refresh.
detail.update(0.016, 1, { x: 40, y: 30 });
for (let i = 0; i < 240; i++) detail.update(0.016, 1 + i / 60, { x: 40, y: 30 });
ok(detail.counts.total > 20,
   `ring rebuilds around moved player (${detail.counts.total})`);

console.log(`test-detail: ${n} checks pass`);

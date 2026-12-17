// Node tests for the living-world planning layer: town networks,
// prop placement, NPC simulation. Pure logic, three stubbed where
// a builder is exercised. Run: node tools/test-life.mjs
import assert from 'node:assert';
import { register } from 'node:module';
register('./test-loader.mjs', import.meta.url);

const N = await import('../js/world/networks.js');

let n = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); n++; };

// A small town: grid streets + trade spawns, sparse real networks
// like Cairnmarket's (far power, two masts, nothing else).
const roads = [];
for (let i = -3; i <= 3; i++) {
  roads.push({ c: 'residential', p: [[i * 120, -420], [i * 120, 420]] });
  roads.push({ c: 'residential', p: [[-420, i * 120], [420, i * 120]] });
}
const trades = ['inn', 'market', 'smith', 'bakery', 'bathhouse', 'healer',
  'guildhall', 'scribe', 'warehouse', 'tavern', 'eatery', 'theatre'];
const spawns = trades.map((trade, i) => ({
  kind: 'trade', trade, p: [(i % 4 - 1.5) * 140, (Math.floor(i / 4) - 1) * 150],
}));
const existingLines = [{ t: 'power', p: [[3000, -2000], [4000, -1800]] }];
const existingPoints = [
  { t: 'telecom', k: 'mast', p: [629, -226] },
  { t: 'power', k: 'pole', p: [3000, -2000] },
];
{
  const synth = N.synthesizeTownNetworks({
    roads, spawns, existingLines, existingPoints });
  const census = N.networkCensus(
    [...existingLines, ...synth.lines], [...existingPoints, ...synth.points]);
  for (const t of N.NETWORK_TYPES) {
    ok(census[t].points > 0, `${t} points present (${census[t].points})`);
    if (t !== 'rushlight') ok(census[t].lines > 0, `${t} lines present`);
  }
  const kinds = new Set(synth.points.map(p => p.k));
  for (const k of ['pole', 'cabinet', 'vent', 'valve', 'standpipe',
                   'hydrant', 'manhole', 'lamp'])
    ok(kinds.has(k), `point kind ${k}`);
  // deterministic + bounded + inside town radius
  const again = N.synthesizeTownNetworks({
    roads, spawns, existingLines, existingPoints });
  ok(JSON.stringify(again) === JSON.stringify(synth), 'synthesis deterministic');
  ok(synth.points.length < 420, `points bounded (${synth.points.length})`);
  ok(synth.points.every(p => Math.hypot(p.p[0], p.p[1]) <= 1000),
     'synthesized points stay in town');
  // a town already served does not get a second bell-wire
  const served = N.synthesizeTownNetworks({
    roads, spawns, existingLines,
    existingPoints: Array.from({ length: 30 }, (_, i) =>
      ({ t: 'power', k: 'pole', p: [i * 20 - 300, 0] })),
  });
  ok(!served.lines.some(l => l.t === 'power'), 'served town: no duplicate bell-wire');
}

// Utilities builder renders every type headless
{
  const B = await import('../js/world/builders.js');
  const skin = { ground: 0x5e5546, roof: [0x4a3826], tree: 0x33422c,
                 accent: 0xd8b36a, motif: 'cairn stone, penny gold' };
  const ctx = { heightAt: () => 325, waterLevel: 319.4,
    territory: { groundAt: (x, y, o) => o.setHex(skin.ground),
                 treeAt: (x, y, o) => o.setHex(skin.tree),
                 dominantAt: () => skin } };
  const synth = N.synthesizeTownNetworks({
    roads, spawns, existingLines, existingPoints });
  const util = B.buildUtilities({ ...ctx, wires: true },
    [...existingLines, ...synth.lines], [...existingPoints, ...synth.points]);
  const walkUtil = B.buildUtilities(ctx,
    [...existingLines, ...synth.lines], [...existingPoints, ...synth.points]);
  ok(!walkUtil || !walkUtil.children.some(c => String(c.userData.surface || '').startsWith('span:')),
     'the walk draws no overhead spans');
  const shrines = N.placeShrines([...existingPoints, ...synth.points], { x: 0, y: 0 });
  ok(shrines.length >= 1 && shrines.every(s => s.k === 'shrine' && s.id),
     `rest shrines placed on the old pole sites (${shrines.length})`);
  ok(shrines.every((a, i) => shrines.every((b, j) => i === j
     || Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1]) >= 100)), 'shrines spaced along the road');
  ok(util && util.children.length >= 14,
     `utilities render (${util?.children.length} objects)`);
  const tags = util.children.flatMap(c =>
    [c, ...(c.children || [])]).map(c => c.userData.surface).filter(Boolean);
  ok(tags.includes('span:power') && tags.includes('span:telecom'),
     'bell-wire + signal spans');
  ok(tags.some(t => t.endsWith('#gas')) && tags.some(t => t.endsWith('#water'))
     && tags.some(t => t.endsWith('#sewer')), 'ember/clear/under-road channels');
}

// Prop placement plan (assets funnel, instanced at load)
{
  const P = await import('../js/world/props.js');
  const plan = P.planProps({ spawns });
  ok(plan.length > 8 && plan.length <= 126, `props planned (${plan.length})`);
  ok(plan.every(p => P.PROP_CATALOG[p.slug]), 'every prop in catalogue');
  const bytes = Object.values(P.PROP_CATALOG).reduce((a, b) => a + b, 0);
  ok(bytes < 500000, `catalogue payload lean (${bytes} bytes)`);
  ok(JSON.stringify(P.planProps({ spawns })) === JSON.stringify(plan),
     'prop plan deterministic');
  const slugs = new Set(plan.map(p => p.slug));
  ok(slugs.size >= 6, `prop variety (${slugs.size} models)`);
  }

// NPC simulation + ambient life build
{
  const L = await import('../js/world/life.js');
  const sim = new L.NpcSim(spawns, { cap: 44 });
  ok(sim.npcs.length >= 8, `npcs at doors (${sim.npcs.length})`);
  ok(sim.npcs.every(n => n.cloak !== undefined && n.trade), 'npc trade colours');
  const start = sim.npcs.map(n => [n.x, n.y]);
  for (let i = 0; i < 60 * 30; i++) sim.update(1 / 60);
  const moved = sim.npcs.filter((n, i) =>
    Math.hypot(n.x - start[i][0], n.y - start[i][1]) > 1).length;
  ok(moved >= sim.npcs.length / 2, `npcs wander (${moved}/${sim.npcs.length})`);
  ok(sim.npcs.every(n => Math.hypot(n.x - n.home[0], n.y - n.home[1]) < 24),
     'npcs stay on home ground');
  const ctx = { heightAt: () => 325, waterLevel: 319.4 };
  const life = L.buildLife(ctx, spawns, {});
  ok(life.counts.npcs >= 8 && life.counts.birds > 0 && life.counts.emitters > 0,
     `life counts ${JSON.stringify(life.counts)}`);
  life.update(1 / 60, 10, { x: 0, y: 0 }); // must not throw headless
  ok(true, 'life update runs');
  // Catalog people replace the stand-ins: workers keep their posts, the
  // rest take street slots, and no robed stand-in is left over.
  const body = () => ({ traverse(f) { f(this); }, position: { set() {} }, rotation: { y: 0 } });
  const tpl = () => ({ scene: body(), meta: {} });
  const actors = new Map([['w1', tpl()], ['p1', tpl()], ['p2', tpl()]]);
  const cast = L.buildLife(ctx, spawns, {
    workers: [{ id: 'w1', x: 5, y: 5, face: [6, 6] }],
    people: [{ id: 'w1' }, { id: 'p1' }, { id: 'p2' }], actors });
  ok(cast.counts.npcs === 3, `only catalog people walk (${cast.counts.npcs})`);
  cast.update(1 / 60, 10, { x: 0, y: 0 });
  ok(true, 'actor pose update runs');
}
// Smoke plume contract (audit: faint specks, no plume)
{
  const L2 = await import('../js/world/life.js');
  ok(L2.SMOKE.per >= 36 && L2.SMOKE.size0 >= 2 && L2.SMOKE.size0 <= 3.5
     && L2.SMOKE.size1 >= 6 && L2.SMOKE.size1 <= 9 && L2.SMOKE.alpha >= 0.8
     && L2.SMOKE.rise >= 16 && L2.SMOKE.base >= 4,
     `smoke plume ${JSON.stringify(L2.SMOKE)}`);
  const fs = await import('node:fs');
  const src = fs.readFileSync(new URL('../js/world/life.js', import.meta.url),
    'utf8');
  ok(!src.includes('THREE.Points(g, new THREE.ShaderMaterial'),
     'smoke is not Points (audited specks on device GPU)');
  ok(src.includes('new THREE.Sprite') && src.includes('softDiscTexture')
     && src.includes('frustumCulled = false')
     && src.includes('depthWrite: false'),
     'smoke billboard sprites, soft disc, unculled');
  const ctx2 = { heightAt: () => 325, waterLevel: 319.4 };
  const life2 = L2.buildLife(ctx2, spawns,
    { centre: [0, 0], heroSmoke: { x: 10, y: 35 } });
  ok(life2.counts.smokeSprites >= 42,
     `smoke sprites ${life2.counts.smokeSprites}`);
  life2.update(1 / 60, 10, { x: 0, y: 0 });
  const flat2 = [];
  const walk2 = o => { flat2.push(o); (o.children || []).forEach(walk2); };
  walk2(life2.group);
  const hero = flat2.filter(m => m.userData.surface === 'smoke:hero');
  { // contrast: near-black smoke vs locked pale sky
    const lum = c => (0.2126 * (c >> 16 & 255)
      + 0.7152 * (c >> 8 & 255) + 0.0722 * (c & 255)) / 255;
    const M = await import('../js/world/materials.js');
    const ratio = (lum(M.NOXIOUS_AIR.color) + 0.05)
                / (lum(L2.SMOKE_COLOR) + 0.05);
    ok(ratio > 4 && ratio < 9, `smoke/sky contrast ${ratio.toFixed(1)}:1 (column, not black sky)`);
    ok(hero.every(m => m.material.color.getHex() === L2.SMOKE_COLOR),
       'hero sprites dark grey-green');
  }
  // Restraint contract: no forced hero plume over the opening street.
  ok(hero.length === 0, `no forced hero plume (${hero.length})`);
}
console.log(`test-life: ${n} checks passed`);

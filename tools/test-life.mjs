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
  const util = B.buildUtilities(ctx,
    [...existingLines, ...synth.lines], [...existingPoints, ...synth.points]);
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
  console.log(`test-life: ${n} checks passed`);
}

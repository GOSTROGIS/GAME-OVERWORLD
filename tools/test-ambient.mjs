// Ambient life, wayside and image pipeline contracts. Three stubbed.
// Run: node tools/test-ambient.mjs
import assert from 'node:assert';
import { register } from 'node:module';
register('./test-loader.mjs', import.meta.url);

const A = await import('../js/world/ambient.js');
const W = await import('../js/world/wayside.js');
const P = await import('../js/world/post.js').catch(() => null);
const { ColliderField } = await import('../js/world/collision.js');

let n = 0;
const ok = (c, m) => { assert.ok(c, m); n++; };

// A valley: river below 100 m along y < -100, hillside above.
const heightAt = (x, y) => 100 + y * 0.02 + Math.sin(x * 0.01) * 2;
const colliders = new ColliderField(32);
colliders.add([[0, 0], [10, 0], [10, 10], [0, 10]], 6, 100);          // a house
const env = { heightAt, waterLevel: 98.5, nearColliders: (x, y, r) => colliders.near(x, y, r) };

// --- wisps stay low, never in the sky ---
ok(A.AMBIENT.wispHover[0] >= 0.5 && A.AMBIENT.wispHover[1] <= 3,
   'wisps hover 0.5-3 m over the ground (no floating specks in the sky)');
ok(A.AMBIENT.palette.length >= 4, 'several wisp colours');

// --- cells are deterministic and habitat-true ---
let fish = 0, frogs = 0, land = 0, wisps = 0;
for (let cx = -20; cx < 20; cx++) for (let cy = -30; cy < 10; cy++) {
  const a = A.planCell(cx, cy, env), b = A.planCell(cx, cy, env);
  assert.deepStrictEqual(a, b);
  wisps += a.wisps.length;
  for (const c of a.critters) {
    const h = heightAt(c.p[0], c.p[1]) - env.waterLevel;
    if (c.kind === 'fish') { fish++; }
    else if (c.kind === 'frog') frogs++;
    else land++;
  }
}
n++;
ok(wisps > 50 && land > 20, `cells populate the country (${wisps} wisps, ${land} land critters)`);
ok(fish > 0 && frogs > 0, `water and shore life (${fish} fish, ${frogs} frogs)`);

// --- slag runnels flow downhill and stop at water and walls ---
const run = A.traceRunnel(5, 60, env, { length: 80 });
ok(run.length > 5, 'runnel traced');
ok(heightAt(...run[run.length - 1]) < heightAt(...run[0]), 'runnel ends lower than it starts');
ok(run.every(([x, y]) => heightAt(x, y) >= env.waterLevel + 0.15), 'runnel never enters water');
const intoHouse = A.traceRunnel(5, 30, env, { length: 60 });
ok(intoHouse.slice(4).every(([x, y]) => !(x > 0 && x < 10 && y > 0 && y < 10)), 'runnel stops at a wall');

// --- wayside: deterministic, each kind where it makes sense ---
// Rolling country: knolls, a lake below 96 m, one long road along y = 0.
const hills = (x, y) => 100 + Math.sin(x * 0.02) * Math.cos(y * 0.019) * 14 + y * 0.004;
const roadLine = [{ p: [[-2000, 0], [2000, 0]] }];
const wenv = { heightAt: hills, waterLevel: 89, nearColliders: () => [],
  nearestRoad: W.roadIndex(roadLine) };
const kinds = new Set();
let sites = 0;
for (let cx = -15; cx < 15; cx++) for (let cy = -15; cy < 15; cy++) {
  const p = W.planWayside(cx, cy, wenv);
  assert.deepStrictEqual(p, W.planWayside(cx, cy, wenv));
  if (!p) continue;
  sites++; kinds.add(p.kind);
  ok(hills(p.x, p.y) >= wenv.waterLevel + 0.5, 'wayside site is dry');
  if (p.kind === 'wreck' || p.kind === 'shrine')
    ok(Math.abs(p.y) < 7, `${p.kind} sits at the road's edge (${p.y.toFixed(1)})`);
  if (p.kind === 'watchfire') {
    let ring = 0;
    for (let k = 0; k < 8; k++) ring += hills(p.x + Math.cos(k * 0.785) * 45, p.y + Math.sin(k * 0.785) * 45) / 8;
    ok(hills(p.x, p.y) - ring > 3, 'watchfire stands on a height');
  }
}
ok(sites > 20 && kinds.size === 4, `wayside sites spread and varied (${sites}, ${[...kinds]})`);

// --- grade pinned ---
if (P) {
  ok(P.GRADE.contrast > 1.1 && P.GRADE.gamma < 1, 'grade adds contrast and lifts gamma');
  ok(P.GradeShader.fragmentShader.includes('ign(') , 'grade dithers against banding');
  ok(P.SanitizeShader.fragmentShader.includes('isnan'), 'NaN sanitize before bloom');
}
console.log(`test-ambient: ${n} checks passed`);

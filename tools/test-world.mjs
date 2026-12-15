// Node tests for the renderer-free world core: ECS, input, collision.
// Run: node tools/test-world.mjs
import assert from 'node:assert';
import { World, Entity, Components } from '../js/world/ecs.js';
import { Input, padKind } from '../js/world/input.js';
import { Heightfield, ColliderField, pointInPolygon } from '../js/world/collision.js';

let n = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); n++; };

// ECS: hierarchy, components, query, fixed-step tick
{
  const w = new World();
  const region = new Entity('Region:cairnmarket', w.root);
  const chunk = new Entity('Chunk:0,0', region);
  chunk.add(Components.chunk(0, 0, 500));
  const spawn = new Entity('Spawn:inn:1', chunk);
  spawn.add(Components.spawnPoint('trade', 'inn', 'Cairnmarket'));
  spawn.transform.position = { x: 10, y: 320, z: -20 };
  region.transform.position = { x: 100, y: 0, z: 0 };
  ok(w.root.find('Spawn:inn:1') === spawn, 'find by name');
  ok(spawn.worldPosition().x === 110, 'world position sums ancestors');
  ok(w.query('SpawnPoint').length === 1, 'query by component');
  ok(w.query('Chunk', 'SpawnPoint').length === 0, 'query requires all types');
  let fixed = 0, frames = 0;
  w.addSystem('probe', () => frames++, () => fixed++);
  w.tick(1 / 30);
  ok(fixed === 2 && frames === 1, `fixed steps ${fixed}, frames ${frames}`);
  w.tick(10); // tab-switch clamp
  ok(frames === 2 && fixed <= 7, 'dt clamped');
}

// Input: keyboard axes, edges consumed once, gamepad mapping/glyphs
{
  const inp = new Input();
  inp.keys.add('KeyW'); inp.keys.add('ShiftLeft');
  inp.poll(() => []);
  ok(inp.move.y === 1 && inp.sprint, 'W + Shift');
  inp.press('fly');
  ok(inp.consume('fly') && !inp.consume('fly'), 'edge consumed once');
  ok(padKind('Xbox 360 Controller (XInput)') === 'xbox', 'xbox glyphs');
  ok(padKind('Wireless Controller') === 'playstation', 'playstation glyphs');
  const pad = { connected: true, id: 'Xbox Wireless Controller',
    axes: [0, -1, 0.5, 0],
    buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: i === 3, value: i === 3 ? 1 : 0 })) };
  inp.keys.clear(); inp.poll(() => [pad]);
  ok(inp.move.y > 0.9, 'left stick forward');
  ok(inp.look.x > 0, 'right stick look');
  ok(inp.consume('fly'), 'Y button fly edge');
  inp.poll(() => [pad]); // held: no repeat edge
  ok(!inp.consume('fly'), 'held button does not re-fire');
}

// Heightfield: bilinear + slope
{
  const g = new Int16Array([0, 10, 20, 30]); // 2x2, row0 north
  const hf = new Heightfield(g, 2, 0, 100, 0, 100);
  ok(Math.abs(hf.heightAt(50, 50) - 15) < 1e-9, 'bilinear centre');
  ok(Math.abs(hf.heightAt(0, 100) - 0) < 1e-9, 'NW corner');
  ok(hf.slopeAt(50, 50) > 0, 'slope positive');
}

// Collision: outside push-out, inside ejection, roof pass, hash culling
{
  const field = new ColliderField(64);
  const house = [[0, 0], [10, 0], [10, 8], [0, 8]];
  field.add(house, 6, 320);
  field.add([[500, 500], [510, 500], [510, 508], [500, 508]], 6, 320);
  ok(pointInPolygon(5, 4, house) && !pointInPolygon(20, 4, house), 'point in polygon');
  let [x, y, hit] = field.resolve(10.3, 4, 0.45, 320);
  ok(hit && x >= 10.44 && Math.abs(y - 4) < 0.01, `wall push-out ${x},${y}`);
  [x, y, hit] = field.resolve(5, 4, 0.45, 320);
  ok(hit && !pointInPolygon(x, y, house), `inside ejection ${x},${y}`);
  [x, y, hit] = field.resolve(5, 4, 0.45, 330); // above the roof
  ok(!hit && x === 5 && y === 4, 'flying over roof does not collide');
  [x, y, hit] = field.resolve(100, 100, 0.45, 320);
  ok(!hit, 'open ground no hit');
  ok(field.near(5, 4, 4).length === 1, 'spatial hash culls far colliders');
  // rotated footprint keeps its street: circle beside the long wall
  const rot = [[0, 0], [14, 7], [12, 11], [-2, 4]];
  const f2 = new ColliderField(64); f2.add(rot, 6, 0);
  const [rx, ry] = f2.resolve(7, 0.5, 0.45, 0);
  ok(!pointInPolygon(rx, ry, rot), 'rotated footprint resolved');
}

console.log(`test-world: ${n} checks passed`);

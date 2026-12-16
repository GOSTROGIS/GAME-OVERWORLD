// Clash gate, gravity settle and mesh ground truth. Run before every
// publish: node tools/test-clash.mjs
import assert from 'node:assert';
import { MeshSurface, settle, checkPlacements, footprint, polygonsOverlap, RULES }
  from '../js/world/clash.js';
import { ColliderField } from '../js/world/collision.js';

let n = 0;
const ok = (c, m) => { assert.ok(c, m); n++; };
const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;

// A saddle: bilinear and the drawn triangles disagree inside cells.
const saddle = (x, y) => (x * y) / 40;
const bounds = { x0: -100, x1: 100, y0: -100, y1: 100 };
const surf = new MeshSurface(saddle, bounds, 9); // 25 m spacing
ok(near(surf.heightAt(-100, 100), saddle(-100, 100)), 'mesh equals DEM at a node');
ok(near(surf.heightAt(-75, 75), saddle(-75, 75)), 'mesh equals DEM at an inner node');
// cell (r0,c0): a=(-100,100) b=(-75,100) d=(-100,75); point on the b-d diagonal midpoint
const mid = surf.heightAt(-87.5, 87.5);
ok(near(mid, (saddle(-75, 100) + saddle(-100, 75)) / 2), 'mesh interpolates on the drawn b-d diagonal');
ok(!near(mid, saddle(-87.5, 87.5), 0.5), 'mesh differs from the smooth sampler where the eye would see a hover');
ok(near(surf.heightAt(500, 0), saddle(500, 0)), 'outside the mesh falls back to the DEM');

// Gravity settle on a slope
const slope = (x, y) => x * 0.2;
const s1 = settle({ kind: 'crate', x: 0, y: 0, w: 2, d: 2, yaw: 0.4, h: 1 }, slope);
ok(s1.base <= s1.groundMin - RULES.seat + 1e-9, 'settled base seated below the lowest ground');
ok(s1.groundMax > s1.groundMin, 'relief measured under the whole footprint');
const world = { colliders: new ColliderField(16), waterLevel: -50 };
let r = checkPlacements([s1], world);
ok(r.violations.length === 0 && r.passed.length === 1, 'settled piece passes the gate');

// Floating: a centre-sampled base (the old placement bug) is caught
const centreSampled = { ...s1, base: slope(0, 0) };
r = checkPlacements([centreSampled], world);
ok(r.violations.some(v => v.rule === 'FLOATING'), 'centre-sampled base on a slope flagged FLOATING');

// Unsettled pieces never pass
r = checkPlacements([{ kind: 'crate', x: 5, y: 5, w: 1, d: 1 }], world);
ok(r.violations[0]?.rule === 'UNSETTLED', 'unsettled piece flagged');

// No bypass: unknown permission flags change nothing
r = checkPlacements([{ ...centreSampled, allowClash: true, skipGate: true, force: true }], world);
ok(r.violations.some(v => v.rule === 'FLOATING'), 'no flag bypasses the gate');

// Supported pieces (wall top, roof) are judged against their support
const onWall = settle({ kind: 'bell', x: 0, y: 0, w: 1, d: 1 }, slope, { support: 6 });
ok(checkPlacements([onWall], world).violations.length === 0, 'piece resting on declared support passes');
ok(checkPlacements([{ ...onWall, base: 7.5 }], world).violations[0].rule === 'FLOATING',
   'piece hovering over its support flagged');

// Steep ground under a footprint
const cliff = settle({ kind: 'kiln', x: 0, y: 0, w: 30, d: 6 }, (x) => x * 0.5);
ok(checkPlacements([cliff], world).violations.some(v => v.rule === 'STEEP'), 'kiln across a cliff flagged STEEP');

// Building interpenetration
const bf = new ColliderField(16);
bf.add([[10, 10], [20, 10], [20, 20], [10, 20]], 6, 0);
const flat = () => 0;
const inHouse = settle({ kind: 'cart', x: 15, y: 15, w: 2, d: 1 }, flat);
const atWall = settle({ kind: 'cart', x: 10.5, y: 15, w: 2, d: 1 }, flat);
const clear = settle({ kind: 'cart', x: 7, y: 15, w: 2, d: 1 }, flat);
r = checkPlacements([inHouse, atWall, clear], { colliders: bf, waterLevel: -1 });
ok(r.violations.filter(v => v.rule === 'CLIP_BUILDING').length === 2, 'inside and straddling a wall both flagged');
ok(r.passed.length === 1 && r.passed[0] === clear, 'clear of the wall passes');

// Piece against piece
const a = settle({ kind: 'trough', x: 0, y: 0, w: 4, d: 1 }, flat);
const b = settle({ kind: 'trough', x: 1, y: 0.3, w: 4, d: 1 }, flat);
r = checkPlacements([a, b], { colliders: new ColliderField(16), waterLevel: -1 });
ok(r.violations.length === 1 && r.violations[0].rule === 'CLIP_PIECE', 'second overlapping piece flagged');
ok(!polygonsOverlap(footprint({ x: 0, y: 0, w: 2, d: 2 }), footprint({ x: 5, y: 0, w: 2, d: 2 })),
   'separated footprints do not overlap');

// Water
const wet = settle({ kind: 'cart', x: 0, y: 0, w: 1, d: 1 }, () => 0.1);
ok(checkPlacements([wet], { waterLevel: 0 }).violations[0].rule === 'IN_WATER', 'piece at the waterline flagged');
ok(checkPlacements([{ ...wet, wet: true }], { waterLevel: 0 }).violations.length === 0,
   'declared wet pieces (jetties, troughs in water) allowed by kind, not by override');

console.log(`test-clash: ${n} checks passed`);

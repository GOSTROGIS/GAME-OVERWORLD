// Ground truth, gravity settle and the clash gate. Renderer-free,
// node-tested (tools/test-clash.mjs).
//
// MeshSurface: the walkable terrain is drawn as a triangle grid
// (builders.buildTerrain, diagonal b-d per cell). Anything placed by
// the smooth bilinear DEM sampler hovers over or sinks into that mesh
// on a slope. MeshSurface answers heights with the exact triangle the
// renderer draws, so the player, buildings, props and debris all
// stand on the ground the eye sees.
//
// settle(): gravity at bake time. A piece drops until its lowest
// footprint point touches support (terrain, or a declared support
// height such as a wall top) and is seated slightly below grade so
// no light shows under it on uneven ground.
//
// checkPlacements(): the clash gate. Every placement is checked
// against fixed rules. There is no allowlist and no override flag.
// Violations are returned for the test suite (which fails) and for
// the runtime (which drops the piece and reports it in __hm.clash).

export class MeshSurface {
  // Same node layout as buildTerrain: row 0 = north (y1), col 0 = west.
  constructor(heightAt, bounds, n, drop = 0) {
    this.raw = heightAt; this.n = n; this.drop = drop;
    this.x0 = bounds.x0; this.x1 = bounds.x1; this.y0 = bounds.y0; this.y1 = bounds.y1;
    this.h = new Float32Array(n * n);
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      const x = this.x0 + (this.x1 - this.x0) * c / (n - 1);
      const y = this.y1 - (this.y1 - this.y0) * r / (n - 1);
      this.h[r * n + c] = heightAt(x, y) - drop;
    }
  }
  heightAt(x, y) {
    const { n } = this;
    const fc = (x - this.x0) / (this.x1 - this.x0) * (n - 1);
    const frr = (this.y1 - y) / (this.y1 - this.y0) * (n - 1);
    if (fc < 0 || frr < 0 || fc > n - 1 || frr > n - 1) return this.raw(x, y) - this.drop;
    const c = Math.min(n - 2, Math.floor(fc)), r = Math.min(n - 2, Math.floor(frr));
    const fx = fc - c, fr = frr - r;
    const a = this.h[r * n + c], b = this.h[r * n + c + 1];
    const d = this.h[(r + 1) * n + c], e = this.h[(r + 1) * n + c + 1];
    // triangles (a, d, b) and (b, d, e), split on the b-d diagonal
    if (fx + fr <= 1) return a + (b - a) * fx + (d - a) * fr;
    return e + (d - e) * (1 - fx) + (b - e) * (1 - fr);
  }
}

// Rotated rectangle footprint, ground-plane metres (x east, y north).
// yaw: radians, 0 = long side (w) along east.
export function footprint({ x, y, w = 1, d = 1, yaw = 0 }) {
  const c = Math.cos(yaw), s = Math.sin(yaw), hw = w / 2, hd = d / 2;
  return [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]]
    .map(([a, b]) => [x + a * c - b * s, y + a * s + b * c]);
}

// Points sampled under a footprint: corners, edge midpoints, centre,
// plus an inner grid on anything wider than a few metres.
export function samplesUnder(p) {
  const poly = footprint(p), pts = [...poly, [p.x, p.y]];
  for (let i = 0; i < 4; i++) {
    const a = poly[i], b = poly[(i + 1) % 4];
    pts.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
  }
  const steps = Math.min(8, Math.ceil(Math.max(p.w || 1, p.d || 1) / 4));
  const c = Math.cos(p.yaw || 0), s = Math.sin(p.yaw || 0);
  if (steps > 1) for (let i = 1; i < steps; i++) for (let j = 1; j < steps; j++) {
    const a = (i / steps - 0.5) * (p.w || 1), b = (j / steps - 0.5) * (p.d || 1);
    pts.push([p.x + a * c - b * s, p.y + a * s + b * c]);
  }
  return pts;
}

export const RULES = Object.freeze({
  seat: 0.12,       // settled base sits this far below the lowest ground
  floatTol: 0.05,   // base above lowest ground beyond this = floating
  maxStep: 1.6,     // ground relief one footprint may span
  clearance: 0.15,  // gap kept to buildings and other pieces
});

// Gravity settle: returns a copy with base/groundMin/groundMax set.
// support: a declared resting height (wall top, roof plane) for
// pieces that stand on structure instead of terrain.
export function settle(p, heightAt, { support = null } = {}) {
  let lo = Infinity, hi = -Infinity;
  for (const [x, y] of samplesUnder(p)) {
    const h = heightAt(x, y);
    if (h < lo) lo = h;
    if (h > hi) hi = h;
  }
  const base = support !== null ? support - RULES.seat * 0.5 : lo - RULES.seat;
  return { ...p, base, groundMin: lo, groundMax: hi, ...(support !== null ? { support } : {}) };
}

// Separating-axis overlap for convex polygons.
function project(poly, ax, ay) {
  let lo = Infinity, hi = -Infinity;
  for (const [x, y] of poly) {
    const v = x * ax + y * ay;
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  return [lo, hi];
}
export function polygonsOverlap(A, B, gap = 0) {
  for (const poly of [A, B]) for (let i = 0; i < poly.length; i++) {
    const [x0, y0] = poly[i], [x1, y1] = poly[(i + 1) % poly.length];
    let ax = y0 - y1, ay = x1 - x0;
    const len = Math.hypot(ax, ay);
    if (len < 1e-9) continue;
    ax /= len; ay /= len;
    const [a0, a1] = project(A, ax, ay), [b0, b1] = project(B, ax, ay);
    if (a1 + gap <= b0 || b1 + gap <= a0) return false;
  }
  return true;
}
export function convexHull(pts) {
  const s = [...pts].sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const h = [];
  for (const pass of [s, [...s].reverse()]) {
    const start = h.length;
    for (const p of pass) {
      while (h.length - start >= 2 && cr(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop();
      h.push(p);
    }
    h.pop();
  }
  return h;
}

// The gate. placements: settled records {id?, kind, x, y, w, d, yaw,
// base, groundMin, groundMax, h?, support?, solid?, wet?, attached?}.
// world: { colliders (ColliderField), waterLevel, inWater?(x, y) }.
// Returns { passed, violations: [{ id, kind, rule, detail }] }.
export function checkPlacements(placements, world) {
  const violations = [], passed = [], seen = [], hulls = new Map();
  for (const p of placements) {
    const id = p.id ?? `${p.kind}@${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    const n0 = violations.length;
    const fail = (rule, detail) => violations.push({ id, kind: p.kind, rule, detail });
    const poly = footprint(p);
    if (!Number.isFinite(p.base)) fail('UNSETTLED', 'no base height: settle() was not run');
    else if (p.support != null) {
      if (Math.abs(p.base - (p.support - RULES.seat * 0.5)) > RULES.floatTol + 1e-6)
        fail('FLOATING', `base ${p.base.toFixed(2)} vs support ${p.support.toFixed(2)}`);
    } else {
      if (p.base > p.groundMin + RULES.floatTol)
        fail('FLOATING', `${(p.base - p.groundMin).toFixed(2)} m above lowest ground`);
      if (p.groundMax - p.groundMin > RULES.maxStep)
        fail('STEEP', `${(p.groundMax - p.groundMin).toFixed(2)} m of relief under footprint`);
      if (p.h != null && p.base + p.h < p.groundMax)
        fail('BURIED', 'top below the highest ground under it');
    }
    if (!p.wet && world.waterLevel != null && p.groundMin < world.waterLevel + 0.2)
      fail('IN_WATER', `ground ${p.groundMin.toFixed(2)} at water ${world.waterLevel}`);
    if (!p.wet && world.inWater && world.inWater(p.x, p.y))
      fail('IN_WATER', 'centre inside a water polygon');
    if (world.colliders && p.solid !== false && !p.attached) {
      const r = Math.hypot(p.w || 1, p.d || 1) / 2 + RULES.clearance;
      for (const c of world.colliders.near(p.x, p.y, r)) {
        if (c.tag === 'piece') continue;
        if (!hulls.has(c)) hulls.set(c, convexHull(c.poly));
        if (polygonsOverlap(poly, hulls.get(c), RULES.clearance)) {
          fail('CLIP_BUILDING', 'footprint overlaps a building');
          break;
        }
      }
    }
    if (p.solid !== false) for (const q of seen) {
      const reach = (Math.hypot(q.w, q.d) + Math.hypot(p.w || 1, p.d || 1)) / 2 + 1;
      if (Math.hypot(q.x - p.x, q.y - p.y) > reach) continue;
      if (polygonsOverlap(poly, q.poly, RULES.clearance)) {
        fail('CLIP_PIECE', `overlaps ${q.id}`);
        break;
      }
    }
    if (violations.length === n0) {
      passed.push(p);
      if (p.solid !== false) seen.push({ id, x: p.x, y: p.y, w: p.w || 1, d: p.d || 1, poly });
    }
  }
  return { passed, violations };
}

// Ground + building collision basics, renderer-free and unit-tested.
// Coordinates here are ground-plane metres: x east, y north (the
// skeleton frame). The renderer maps y -> -Z.
//
// - Heightfield: bilinear sampler over the baked DEM grid, plus a
//   slope estimate for walkability checks.
// - ColliderField: building footprint polygons in a spatial hash.
//   A player circle is pushed out of any footprint it overlaps
//   (nearest-edge resolution, so rotated town grids keep their
//   streets), which is the simple collision the slice ships with.
//   Navmesh generation is later work (docs/world-build.md).

export class Heightfield {
  // grid: Int16Array row-major, row 0 = north; bounds in local metres
  constructor(grid, n, xMin, xMax, yMin, yMax) {
    this.grid = grid; this.n = n;
    this.xMin = xMin; this.xMax = xMax; this.yMin = yMin; this.yMax = yMax;
  }
  heightAt(x, y) {
    const { grid, n } = this;
    const col = Math.min(n - 1, Math.max(0, (x - this.xMin) / (this.xMax - this.xMin) * (n - 1)));
    const row = Math.min(n - 1, Math.max(0, (this.yMax - y) / (this.yMax - this.yMin) * (n - 1)));
    const c0 = Math.floor(col), r0 = Math.floor(row);
    const c1 = Math.min(n - 1, c0 + 1), r1 = Math.min(n - 1, r0 + 1);
    const fx = col - c0, fy = row - r0;
    const a = grid[r0 * n + c0], b = grid[r0 * n + c1];
    const c = grid[r1 * n + c0], d = grid[r1 * n + c1];
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  }
  slopeAt(x, y, step = 8) {
    const dx = this.heightAt(x + step, y) - this.heightAt(x - step, y);
    const dy = this.heightAt(x, y + step) - this.heightAt(x, y - step);
    return Math.hypot(dx, dy) / (2 * step); // rise over run
  }
}

export function pointInPolygon(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi)
      inside = !inside;
  }
  return inside;
}

// Closest point on segment ab to p; returns [cx, cy, distSq].
function closestOnSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy || 1e-9;
  let t = ((px - ax) * dx + (py - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + dx * t, cy = ay + dy * t;
  return [cx, cy, (px - cx) ** 2 + (py - cy) ** 2];
}

export class ColliderField {
  constructor(cellSize = 64) {
    this.cellSize = cellSize;
    this.cells = new Map();   // "cx,cy" -> [collider indices]
    this.colliders = [];      // {poly, x0,x1,y0,y1, height, baseY}
  }
  add(poly, height = 6, baseY = -Infinity) {
    if (!poly || poly.length < 3) return -1;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const [x, y] of poly) {
      x0 = Math.min(x0, x); x1 = Math.max(x1, x);
      y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    const idx = this.colliders.length;
    this.colliders.push({ poly, x0, x1, y0, y1, height, baseY });
    const cs = this.cellSize;
    for (let cx = Math.floor(x0 / cs); cx <= Math.floor(x1 / cs); cx++)
      for (let cy = Math.floor(y0 / cs); cy <= Math.floor(y1 / cs); cy++) {
        const key = cx + ',' + cy;
        if (!this.cells.has(key)) this.cells.set(key, []);
        this.cells.get(key).push(idx);
      }
    return idx;
  }
  // Colliders whose AABB is within r of (x,y); each returned once.
  near(x, y, r = 4) {
    const cs = this.cellSize, seen = new Set(), out = [];
    for (let cx = Math.floor((x - r) / cs); cx <= Math.floor((x + r) / cs); cx++)
      for (let cy = Math.floor((y - r) / cs); cy <= Math.floor((y + r) / cs); cy++) {
        const list = this.cells.get(cx + ',' + cy);
        if (!list) continue;
        for (const i of list) {
          if (seen.has(i)) continue;
          seen.add(i);
          const c = this.colliders[i];
          if (x >= c.x0 - r && x <= c.x1 + r && y >= c.y0 - r && y <= c.y1 + r)
            out.push(c);
        }
      }
    return out;
  }
  // Push a circle (x,y,radius) out of every footprint it overlaps.
  // footY: the circle's ground height; colliders whose roof is below
  // footY (flying over a roof, standing on one) do not block.
  // Returns corrected [x, y, hitSomething].
  resolve(x, y, radius, footY = -Infinity) {
    let hit = false;
    for (let pass = 0; pass < 3; pass++) {
      let moved = false;
      for (const c of this.near(x, y, radius + 2)) {
        if (footY > c.baseY + c.height - 0.4) continue;
        const poly = c.poly;
        let best = null;
        for (let i = 0; i < poly.length; i++) {
          const a = poly[i], b = poly[(i + 1) % poly.length];
          const [cx, cy, d2] = closestOnSegment(x, y, a[0], a[1], b[0], b[1]);
          if (!best || d2 < best[2]) best = [cx, cy, d2];
        }
        const inside = pointInPolygon(x, y, poly);
        const dist = Math.sqrt(best[2]);
        if (!inside && dist >= radius) continue;
        hit = true; moved = true;
        if (dist < 1e-6) { x += radius; continue; }
        // Outside: push away from the wall. Inside: push toward the
        // nearest wall and out by radius beyond it.
        const ux = (x - best[0]) / dist, uy = (y - best[1]) / dist;
        const push = inside ? dist + radius : radius - dist;
        x += (inside ? -ux : ux) * push;
        y += (inside ? -uy : uy) * push;
      }
      if (!moved) break;
    }
    return [x, y, hit];
  }
}

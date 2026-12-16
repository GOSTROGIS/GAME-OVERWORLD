// Soft primitives (Dec 2026). Hard 90° boxes, five-sided posts and
// octahedron "lights" read as PS2. Everything built here has worn,
// rounded edges and analytic normals, so light rolls over a corner
// the way it does on a weathered beam or a cast-iron lamp.
// Pure BufferGeometry: no addons, so the node test stub can load it.
import * as THREE from 'three';

function geometry(pos, nor, uv, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

// Box with every edge and corner rounded to radius r. Each face is a
// grid whose rows bunch into the rounded band. A vertex is pulled
// onto the rounded hull around the inner box (half - r), and its
// normal points from the inner box to it.
export function roundedBox(sx, sy, sz, r = null, seg = 3) {
  const half = [sx / 2, sy / 2, sz / 2];
  const rad = Math.max(0.004, Math.min(r ?? Math.min(sx, sy, sz) * 0.16, 0.3,
    half[0] * 0.98, half[1] * 0.98, half[2] * 0.98));
  const coords = h => {
    const c = [];
    for (let k = 0; k <= seg; k++) c.push(-h + rad * (1 - Math.cos(k / seg * Math.PI / 2)));
    for (let k = 0; k <= seg; k++) c.push(h - rad + rad * Math.sin(k / seg * Math.PI / 2));
    return c;
  };
  const C = half.map(coords);
  const pos = [], nor = [], uv = [], idx = [];
  // faces: [normal axis, sign, u axis, v axis]
  const faces = [[0, 1, 2, 1], [0, -1, 2, 1], [1, 1, 0, 2], [1, -1, 0, 2], [2, 1, 0, 1], [2, -1, 0, 1]];
  for (const [na, sg, ua, va] of faces) {
    const us = C[ua], vs = C[va], base = pos.length / 3;
    for (let j = 0; j < vs.length; j++) for (let i = 0; i < us.length; i++) {
      const p = [0, 0, 0];
      p[na] = sg * half[na]; p[ua] = us[i]; p[va] = vs[j];
      const inner = p.map((v, a) => Math.max(-(half[a] - rad), Math.min(half[a] - rad, v)));
      let d = p.map((v, a) => v - inner[a]);
      const l = Math.hypot(...d);
      if (l < 1e-9) { d = [0, 0, 0]; d[na] = sg; } else d = d.map(v => v / l);
      pos.push(inner[0] + d[0] * rad, inner[1] + d[1] * rad, inner[2] + d[2] * rad);
      nor.push(...d);
      uv.push(p[ua], p[va]);
    }
    const nu = us.length;
    for (let j = 0; j < vs.length - 1; j++) for (let i = 0; i < nu - 1; i++) {
      const a = base + j * nu + i, b = a + 1, c = a + nu, e = c + 1;
      idx.push(a, b, c, b, e, c);
    }
  }
  return fixWinding(geometry(pos, nor, uv, idx));
}

// Make every triangle wind so its face normal agrees with the
// analytic vertex normals (one rule for every face).
function fixWinding(g) {
  const p = g.getAttribute('position').array, n = g.getAttribute('normal').array;
  const idx = g.index.array ?? g.index;
  for (let t = 0; t < idx.length; t += 3) {
    const [a, b, c] = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3];
    const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2];
    const vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
    const fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx;
    const nx = n[a] + n[b] + n[c], ny = n[a + 1] + n[b + 1] + n[c + 1], nz = n[a + 2] + n[b + 2] + n[c + 2];
    if (fx * nx + fy * ny + fz * nz < 0) { const s = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = s; }
  }
  return g;
}

// Surface of revolution about y from a profile of [radius, y] points,
// with smooth normals from the profile tangents. seg = steps around.
export function lathe(profile, seg = 20) {
  const pos = [], nor = [], uv = [], idx = [];
  const n = profile.length;
  const pn = profile.map((p, i) => {
    const a = profile[Math.max(0, i - 1)], b = profile[Math.min(n - 1, i + 1)];
    const tr = b[0] - a[0], ty = b[1] - a[1];
    const l = Math.hypot(tr, ty) || 1;
    return [ty / l, -tr / l];
  });
  let len = 0;
  const vlen = profile.map((p, i) => (i ? (len += Math.hypot(p[0] - profile[i - 1][0], p[1] - profile[i - 1][1])) : 0));
  for (let s = 0; s <= seg; s++) {
    const a = s / seg * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
    profile.forEach(([r, y], i) => {
      pos.push(r * ca, y, r * sa);
      nor.push(pn[i][0] * ca, pn[i][1], pn[i][0] * sa);
      uv.push(s / seg * Math.PI * 2 * Math.max(r, 0.05), vlen[i]);
    });
  }
  for (let s = 0; s < seg; s++) for (let i = 0; i < n - 1; i++) {
    const a = s * n + i, b = a + 1, c = a + n, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  return fixWinding(geometry(pos, nor, uv, idx));
}

function arc(cx, cy, rad, a0, a1, steps) {
  const out = [];
  for (let k = 0; k <= steps; k++) {
    const a = a0 + (a1 - a0) * k / steps;
    out.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
  }
  return out;
}

// Cylinder of height h centred on the origin, radii rb (bottom) and
// rt (top), with rounded rims of radius e and closed ends.
export function softCylinder(rb, rt, h, seg = 22, e = null) {
  const ed = Math.max(0.004, Math.min(e ?? Math.min(rb, rt, h) * 0.22, rb * 0.6, rt * 0.6, h * 0.3));
  const y0 = -h / 2, y1 = h / 2;
  const profile = [[0, y0],
    ...arc(rb - ed, y0 + ed, ed, -Math.PI / 2, 0, 3),
    ...arc(rt - ed, y1 - ed, ed, 0, Math.PI / 2, 3),
    [0, y1]];
  return lathe(profile, seg);
}

// A cast-iron street lantern: a glass globe (the glow) and an iron
// frame (cage ribs, domed cap with finial, collar under the globe).
// Both are centred on the globe, and the caller places them.
export function lantern(globe = 0.2) {
  const glass = lathe([[0, -globe * 1.05],
    ...arc(0, 0, globe, -Math.PI / 2, Math.PI / 2, 10).slice(1, -1).map(([x, y]) => [x, y * 1.05]),
    [0, globe * 1.05]], 20);
  const parts = [];
  parts.push(lathe([[0, globe * 1.95], [globe * 0.12, globe * 1.9], [globe * 0.1, globe * 1.62],
    ...arc(0, globe * 1.0, globe * 1.25, Math.PI / 2 - 0.05, 0.25, 6),
    [globe * 1.32, globe * 0.98], [globe * 1.05, globe * 0.95], [0, globe * 0.95]], 20));
  parts.push(lathe([[0, -globe * 1.25], [globe * 0.55, -globe * 1.22], [globe * 0.7, -globe * 1.08],
    [globe * 0.62, -globe * 0.98], [0, -globe * 0.98]], 18));
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2 + Math.PI / 4;
    parts.push(tube(t => {
      const y = -globe * 1.0 + t * globe * 1.98;
      const r = globe * (0.66 + 0.46 * Math.sin(t * Math.PI));
      return [Math.cos(a) * r, y, Math.sin(a) * r];
    }, globe * 0.06, 10, 6));
  }
  return { glass, frame: merge(parts) };
}

// A thin round tube along a parametric path f(t), t in [0,1].
export function tube(f, radius, steps = 12, around = 6) {
  const pos = [], nor = [], uv = [], idx = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, p = f(t), q = f(Math.min(1, t + 0.01)), o = f(Math.max(0, t - 0.01));
    let T = [q[0] - o[0], q[1] - o[1], q[2] - o[2]];
    const tl = Math.hypot(...T) || 1; T = T.map(v => v / tl);
    let N = Math.abs(T[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    let B = [T[1] * N[2] - T[2] * N[1], T[2] * N[0] - T[0] * N[2], T[0] * N[1] - T[1] * N[0]];
    const bl = Math.hypot(...B) || 1; B = B.map(v => v / bl);
    N = [B[1] * T[2] - B[2] * T[1], B[2] * T[0] - B[0] * T[2], B[0] * T[1] - B[1] * T[0]];
    for (let j = 0; j <= around; j++) {
      const a = j / around * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      const d = [N[0] * c + B[0] * s, N[1] * c + B[1] * s, N[2] * c + B[2] * s];
      pos.push(p[0] + d[0] * radius, p[1] + d[1] * radius, p[2] + d[2] * radius);
      nor.push(...d); uv.push(j / around * 0.2, t);
    }
  }
  const w = around + 1;
  for (let i = 0; i < steps; i++) for (let j = 0; j < around; j++) {
    const a = i * w + j, b = a + 1, c = a + w, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  return fixWinding(geometry(pos, nor, uv, idx));
}

// Concatenate indexed geometries that carry position, normal and uv.
export function merge(geos) {
  const pos = [], nor = [], uv = [], idx = [];
  for (const g of geos) {
    const base = pos.length / 3;
    pos.push(...g.getAttribute('position').array);
    nor.push(...g.getAttribute('normal').array);
    uv.push(...g.getAttribute('uv').array);
    const gi = g.index.array ?? g.index;
    for (const i of gi) idx.push(base + i);
  }
  return geometry(pos, nor, uv, idx);
}

// Weld coincident vertices and recompute smooth normals. A three
// polyhedron has one vertex per face corner, which made every
// boulder a faceted gem.
export function welded(g, q = 1e-4) {
  const p = g.getAttribute('position').array;
  const src = g.index ? (g.index.array ?? g.index) : [...Array(p.length / 3).keys()];
  const map = new Map(), pos = [], uv = [], idx = [];
  const uvA = g.getAttribute('uv')?.array;
  for (const i of src) {
    const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2];
    const k = Math.round(x / q) + ',' + Math.round(y / q) + ',' + Math.round(z / q);
    let v = map.get(k);
    if (v === undefined) {
      v = pos.length / 3; map.set(k, v); pos.push(x, y, z);
      uv.push(uvA ? uvA[i * 2] : x, uvA ? uvA[i * 2 + 1] : z);
    }
    idx.push(v);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  out.setIndex(idx);
  out.computeVertexNormals();
  return out;
}

// Placeholder figures until the catalog actors arrive: a robe with a
// flared hem, waist and sloped shoulders, and a rounded cowl. Base at
// y = 0 (the feet), head centre at y = 1.62.
export function robe() {
  return lathe([[0, 0.01], [0.43, 0.0], [0.46, 0.05], [0.42, 0.22], [0.36, 0.55], [0.3, 0.9],
    [0.27, 1.12], [0.29, 1.3], [0.26, 1.42], [0.16, 1.5], [0.07, 1.52], [0, 1.52]], 22);
}
export function cowl() {
  return lathe([[0, 1.97], [0.1, 1.95], [0.2, 1.88], [0.26, 1.76], [0.27, 1.62],
    [0.25, 1.5], [0.2, 1.44], [0, 1.43]], 20);
}

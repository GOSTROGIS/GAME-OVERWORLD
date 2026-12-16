// Ground growth for the near ring: what grows, and what has died, on
// ground that was burned, salted with ash and left to something that
// is not quite gone. Every plant here is a real kind of plant that
// would take this ground:
//
//   sedge      tussocks of narrow blades, most of them bleached or
//              ashen, a few still green at the heart
//   fireweed   the first thing to come back after a burn: tall stalks
//              with a crimson spike, or dead ones gone to pale fluff
//   dock       broad bronze leaves and a rust-red seed spire, the
//              weed of trampled, poisoned yards
//   thistle    grey stems and a bruise-dark head under a pale crown
//   bramble    black thorned arches that root again where they land
//   bonecap    pale fungus in clusters, and in rings round dead grass
//
// Each is built once as soft, curved geometry with its colour baked
// into the vertices (base dark, tip light), then instanced by
// detail.js. Pure BufferGeometry: no textures, no alpha cut-outs.
import * as THREE from 'three';
import { tube, lathe } from './shapes.js?v=1';

function rand(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Accumulates triangles with per-vertex colour and a soft normal.
class Builder {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; }
  vert(x, y, z, nx, ny, nz, col) {
    this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(col[0], col[1], col[2]);
    return this.p.length / 3 - 1;
  }
  tri(a, b, c) { this.i.push(a, b, c); }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i);
    return g;
  }
}
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

// A curved, tapering ribbon: a blade of grass, a leaf, a petal. It
// rises from (x, y, z) toward `dir` (unit, horizontal), climbs `h`,
// leans out `lean` and droops `droop` near the tip. Normals lean up
// so the blade takes light like a lawn, not like a sheet of card.
function ribbon(B, x, y, z, dir, h, lean, w, droop, base, tip, segs = 4, shape = 'blade') {
  const [dx, dz] = dir, px = -dz, pz = dx;
  let prevL = -1, prevR = -1;
  for (let s = 0; s <= segs; s++) {
    const t = s / segs;
    const out = lean * t * t, up = h * t - droop * t * t * t;
    const cx = x + dx * out, cy = y + up, cz = z + dz * out;
    let width;
    if (shape === 'leaf') width = w * Math.sin(Math.PI * Math.min(1, t * 1.05 + 0.02));
    else width = w * Math.pow(1 - t, 0.75);
    const col = mix(base, tip, t);
    const nx = dx * 0.35, ny = 0.92, nz = dz * 0.35;
    if (s === segs) {
      const tipI = B.vert(cx, cy, cz, nx, ny, nz, col);
      if (prevL >= 0) B.tri(prevL, prevR, tipI);
      break;
    }
    const L = B.vert(cx + px * width / 2, cy, cz + pz * width / 2, nx, ny, nz, col);
    const R = B.vert(cx - px * width / 2, cy, cz - pz * width / 2, nx, ny, nz, col);
    if (prevL >= 0) { B.tri(prevL, prevR, L); B.tri(prevR, R, L); }
    prevL = L; prevR = R;
  }
}

// Two crossed thin strips rising together: a stalk that reads round
// from every side. It bends toward `bendA` by `bend` at the top.
function stalk(B, x, z, h, w, base, tip, bend = 0, bendA = 0) {
  const bx = Math.cos(bendA) * bend, bz = Math.sin(bendA) * bend;
  for (const a of [0.4, 0.4 + Math.PI / 2]) {
    const px = Math.cos(a), pz = Math.sin(a);
    let pl = -1, pr = -1;
    const segs = 5;
    for (let s = 0; s <= segs; s++) {
      const t = s / segs, cx = x + bx * t * t, cz = z + bz * t * t, cy = h * t;
      const ww = w * (1 - t * 0.6) / 2, col = mix(base, tip, t);
      const L = B.vert(cx + px * ww, cy, cz + pz * ww, pz, 0.3, -px, col);
      const R = B.vert(cx - px * ww, cy, cz - pz * ww, pz, 0.3, -px, col);
      if (pl >= 0) { B.tri(pl, pr, L); B.tri(pr, R, L); }
      pl = L; pr = R;
    }
  }
  return [bx, bz];
}

// Concatenate geometries keeping position, normal and colour.
function mergeColored(geos) {
  const pos = [], nor = [], col = [], idx = [];
  for (const g of geos) {
    const base = pos.length / 3, P = g.getAttribute('position'), N = g.getAttribute('normal'),
      C = g.getAttribute('color');
    for (let i = 0; i < P.count; i++) {
      pos.push(P.getX(i), P.getY(i), P.getZ(i));
      nor.push(N.getX(i), N.getY(i), N.getZ(i));
      if (C) col.push(C.getX(i), C.getY(i), C.getZ(i)); else col.push(1, 1, 1);
    }
    const gi = g.index ? (g.index.array ?? g.index) : [...Array(P.count).keys()];
    for (const i of gi) idx.push(base + i);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  out.setIndex(idx);
  return out;
}

// ---- sedge: a tussock of curled blades ----
export function sedgeGeometry(seed = 1) {
  const B = new Builder(), r = rand(seed);
  const n = 14;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + r() * 0.6;
    const rr = 0.02 + r() * 0.16;
    const h = 0.22 + r() * 0.34, lean = 0.1 + r() * 0.24;
    const dead = r() < 0.55;
    // blade colours are multiplied by the instance tint: near-neutral
    const base = dead ? [0.20, 0.18, 0.14] : [0.13, 0.15, 0.09];
    const tip = dead ? [0.66, 0.60, 0.46] : [0.40, 0.44, 0.26];
    ribbon(B, Math.cos(a) * rr, 0, Math.sin(a) * rr, [Math.cos(a), Math.sin(a)],
      h, lean, 0.022 + r() * 0.016, h * (0.1 + r() * 0.35), base, tip, 4);
  }
  return B.geometry();
}

// ---- sward: the short, half-dead turf between the tussocks ----
export function swardGeometry(seed = 5) {
  const B = new Builder(), r = rand(seed);
  for (let k = 0; k < 11; k++) {
    const a = r() * Math.PI * 2, rr = r() * 0.32;
    const h = 0.07 + r() * 0.14, dead = r() < 0.6;
    ribbon(B, Math.cos(a) * rr, 0, Math.sin(a) * rr, [Math.cos(a + 1), Math.sin(a + 1)],
      h, 0.03 + r() * 0.08, 0.02, h * 0.2,
      dead ? [0.16, 0.14, 0.10] : [0.10, 0.12, 0.07],
      dead ? [0.52, 0.46, 0.34] : [0.30, 0.34, 0.20], 3);
  }
  return B.geometry();
}

// ---- fireweed: a stalk with a crimson spike (or dead fluff) ----
export function fireweedGeometry(dead = false, seed = 7) {
  const B = new Builder(), r = rand(seed + (dead ? 100 : 0));
  const stems = 3;
  for (let k = 0; k < stems; k++) {
    const a = r() * Math.PI * 2, rr = r() * 0.12;
    const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
    const h = 0.85 + r() * 0.5;
    const stemBase = dead ? [0.26, 0.20, 0.15] : [0.20, 0.17, 0.14];
    const stemTip = dead ? [0.48, 0.40, 0.32] : [0.40, 0.22, 0.20];
    const bendA = r() * Math.PI * 2, bend = 0.04 + r() * 0.1;
    const [bx, bz] = stalk(B, x, z, h, 0.022, stemBase, stemTip, bend, bendA);
    // narrow leaves hanging off the lower two thirds
    for (let j = 0; j < 5; j++) {
      const t = 0.12 + j * 0.11, la = r() * Math.PI * 2;
      const lx = x + bx * t * t, lz = z + bz * t * t;
      ribbon(B, lx, h * t, lz, [Math.cos(la), Math.sin(la)], 0.05, 0.16 + r() * 0.08,
        0.035, 0.09, dead ? [0.28, 0.22, 0.16] : [0.16, 0.20, 0.12],
        dead ? [0.42, 0.32, 0.22] : [0.30, 0.30, 0.16], 3, 'leaf');
    }
    // the spike: small petals spiralling up the top third
    const top0 = h * 0.66;
    for (let j = 0; j < 14; j++) {
      const t = j / 14, y = top0 + t * h * 0.34, pa = j * 2.4;
      const px = x + bx, pz = z + bz;
      const col = dead ? mix([0.62, 0.58, 0.54], [0.95, 0.93, 0.90], r())
                       : mix([0.45, 0.06, 0.10], [0.78, 0.16, 0.30], r());
      ribbon(B, px, y, pz, [Math.cos(pa), Math.sin(pa)], 0.02, dead ? 0.05 : 0.04 * (1 - t * 0.5),
        dead ? 0.05 : 0.035, 0, mul(col, 0.75), col, 2, 'leaf');
    }
  }
  return B.geometry();
}

// ---- dock: bronze rosette with a rust seed spire ----
export function dockGeometry(seed = 11) {
  const B = new Builder(), r = rand(seed);
  const n = 7;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + r() * 0.5;
    ribbon(B, 0, 0.01, 0, [Math.cos(a), Math.sin(a)], 0.16 + r() * 0.1, 0.38 + r() * 0.16,
      0.15 + r() * 0.05, 0.14, [0.09, 0.08, 0.04], [0.22, 0.13, 0.07], 5, 'leaf');
  }
  const h = 0.7 + r() * 0.35;
  stalk(B, 0, 0, h, 0.025, [0.22, 0.12, 0.08], [0.45, 0.16, 0.08], 0.05, r() * 6);
  for (let j = 0; j < 22; j++) {
    const t = j / 22, y = h * (0.45 + t * 0.55), a = j * 2.2;
    const col = mix([0.42, 0.10, 0.05], [0.62, 0.22, 0.08], r());
    ribbon(B, 0, y, 0, [Math.cos(a), Math.sin(a)], 0.03, 0.04 + 0.05 * (1 - t), 0.04, 0.02,
      mul(col, 0.7), col, 2, 'leaf');
  }
  return B.geometry();
}

// ---- thistle: grey stem, spined leaves, a dark head under a crown ----
export function thistleGeometry(seed = 17) {
  const B = new Builder(), r = rand(seed);
  const parts = [];
  for (let k = 0; k < 2; k++) {
    const a = r() * Math.PI * 2, x = Math.cos(a) * 0.08 * k, z = Math.sin(a) * 0.08 * k;
    const h = 0.55 + r() * 0.35;
    stalk(B, x, z, h, 0.03, [0.20, 0.22, 0.20], [0.42, 0.44, 0.42], 0.02, a);
    for (let j = 0; j < 4; j++) {
      const t = 0.1 + j * 0.15, la = j * 1.9 + r();
      ribbon(B, x, h * t, z, [Math.cos(la), Math.sin(la)], 0.06, 0.2, 0.08, 0.06,
        [0.18, 0.22, 0.18], [0.46, 0.50, 0.46], 4, 'leaf');
    }
    // head: a small dark globe, a pale crown of spines on top
    const head = lathe([[0, 0.05], [0.035, 0.045], [0.055, 0.02], [0.05, -0.02], [0.03, -0.045], [0, -0.05]], 10);
    head.translate(x, h + 0.04, z);
    const hc = new Float32Array(head.attributes.position.count * 3);
    for (let i = 0; i < hc.length; i += 3) { hc[i] = 0.11; hc[i + 1] = 0.04; hc[i + 2] = 0.13; }
    head.setAttribute('color', new THREE.BufferAttribute(hc, 3));
    parts.push(head);
    for (let j = 0; j < 9; j++) {
      const a2 = j / 9 * Math.PI * 2;
      ribbon(B, x, h + 0.08, z, [Math.cos(a2), Math.sin(a2)], 0.07, 0.03, 0.012, 0,
        [0.60, 0.52, 0.62], [0.88, 0.84, 0.90], 2);
    }
  }
  return mergeColored([B.geometry(), ...parts]);
}

// ---- bramble: black thorned arches ----
export function brambleGeometry(seed = 23) {
  const r = rand(seed), parts = [];
  const B = new Builder();
  for (let k = 0; k < 4; k++) {
    const a = r() * Math.PI * 2, len = 1.1 + r() * 1.0, rise = 0.45 + r() * 0.4;
    const dx = Math.cos(a), dz = Math.sin(a);
    const f = t => [dx * len * t, Math.sin(Math.PI * t) * rise, dz * len * t];
    const g = tube(f, 0.022, 12, 6);
    const col = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < col.length; i += 3) { col[i] = 0.14; col[i + 1] = 0.06; col[i + 2] = 0.08; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    parts.push(g);
    // thorns and a few dead leaves along the cane
    for (let j = 1; j < 11; j++) {
      const t = j / 11, [px, py, pz] = f(t), ta = r() * Math.PI * 2;
      ribbon(B, px, py, pz, [Math.cos(ta), Math.sin(ta)], -0.01, 0.05, 0.02, 0,
        [0.30, 0.18, 0.16], [0.62, 0.50, 0.40], 1);
      if (r() < 0.35) ribbon(B, px, py, pz, [Math.cos(ta + 1), Math.sin(ta + 1)], 0.03, 0.1, 0.06, 0.06,
        [0.16, 0.10, 0.10], [0.36, 0.14, 0.14], 3, 'leaf');
    }
  }
  return mergeColored([...parts, B.geometry()]);
}

// ---- bonecap: a cluster of pale caps ----
export function bonecapGeometry(seed = 29) {
  const r = rand(seed), parts = [];
  for (let k = 0; k < 5; k++) {
    const a = r() * Math.PI * 2, rr = r() * 0.12;
    const s = 0.6 + r() * 0.8, h = (0.06 + r() * 0.08) * s;
    const cap = lathe([[0, 0.035 * s], [0.04 * s, 0.03 * s], [0.075 * s, 0.012 * s],
      [0.085 * s, -0.004 * s], [0.06 * s, -0.008 * s], [0.012 * s, -0.006 * s]], 9);
    cap.translate(Math.cos(a) * rr, h, Math.sin(a) * rr);
    const stem = lathe([[0, h], [0.012 * s, h], [0.016 * s, h * 0.3], [0.02 * s, 0], [0, 0]], 6);
    stem.translate(Math.cos(a) * rr, 0, Math.sin(a) * rr);
    for (const [g, c0, c1] of [[cap, [0.62, 0.62, 0.52], [0.92, 0.90, 0.80]], [stem, [0.50, 0.48, 0.40], [0.80, 0.78, 0.70]]]) {
      const pos = g.attributes.position, col = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) {
        const t = Math.min(1, Math.max(0, pos.getY(i) / (h + 0.04 * s)));
        const c = mix(c0, c1, t);
        col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2];
      }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      parts.push(g);
    }
  }
  return mergeColored(parts);
}

// Bake faction quarters for a walkable region: node tools/build_quarters.mjs cinderward
//
// Each quarter is anchored on a real GIS feature from the layers
// funnel (industrial landuse, a hospital site, ...) and composed as
// Bethesda-style vignettes: one landmark you can steer by, work yards
// that tell what the faction does, clutter that sits where hands left
// it, banners where roads enter the quarter, and a shared seam where
// two factions' ground meets. Every candidate is settled under gravity
// on the same triangle-exact ground the renderer draws and must pass
// the clash gate (js/world/clash.js) against buildings, roads, water
// and every piece placed before it. Nothing is written if any final
// placement fails the gate.
//
// Inputs: data/regions/<slug>-skeleton.json + -heightmap.json, the
// layers funnel (../hollow-march-layers/data/<slug>.json, a sibling
// clone), data/kits/*.json, data/territories.json.
// Output: data/quarters/<slug>.json (no real-place names).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Heightfield, ColliderField, pointInPolygon } from '../js/world/collision.js';
import { MeshSurface, settle, checkPlacements, footprint, RULES } from '../js/world/clash.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const slug = process.argv[2] || 'cinderward';
const LAYERS = process.env.HM_LAYERS
  || path.resolve(ROOT, '..', 'hollow-march-layers', 'data', `${slug}.json`);
const read = p => JSON.parse(fs.readFileSync(p, 'utf8'));

// ---- quarter plans (per region) ----
// anchor: the GIS feature the quarter grows from, picked by rule.
// recipe: vignettes, each [piece, count, near, minD, maxD, align].
//   near: 'hero' | 'group:<piece>' (any placed piece of that kind)
//   align: 'road' faces the nearest road; 'hero' faces the landmark.
const PLANS = {
  cinderward: {
    playRadius: 3200,
    quarters: [
      { faction: 'cinder_compact', name: 'Kiln Rows', radius: 360,
        anchor: { t: 'landuse', k: 'industrial', pick: 'largest' },
        hero: 'royal_furnace',
        recipe: [
          // the congregation of ash, kneeling to the sealed door
          ['ash_effigy', 9, 'hero', 15, 21, 'hero'],
          ['kiln_stack', 2, 'hero', 24, 55, 'hero'],
          ['kiln_row', 4, 'hero', 30, 130, 'road'],
          ['cold_boiler', 2, 'group:kiln_row', 9, 22, 'road'],
          ['chain_gantry', 2, 'group:kiln_row', 10, 26, 'road'],
          ['quench_trough', 3, 'group:kiln_row', 7, 18, 'road'],
          ['test_rack', 3, 'group:chain_gantry', 5, 14, 'road'],
          ['ash_cart', 5, 'group:quench_trough', 3, 9, 'road'],
          ['mould_stack', 6, 'group:kiln_row', 4, 11, 'road'],
          ['ash_cart', 2, 'hero', 10, 20, 'hero'],
          ['mould_stack', 3, 'hero', 9, 16, 'hero'],
          // Where the Kiln Rows people work, each at the trade the
          // catalog gives them, set by the rows and yards it serves.
          ['glaze_bench', 1, 'group:kiln_row', 6, 16, 'road', { worker: 'eska_rill' }],
          ['cullet_bins', 1, 'group:quench_trough', 4, 12, 'road', { worker: 'cor_rindle' }],
          ['soap_vat', 1, 'group:cold_boiler', 5, 14, 'road', { worker: 'tova_lye' }],
          ['crucible_rack', 1, 'group:kiln_row', 6, 16, 'road', { worker: 'inder_clay' }],
          ['tile_trestle', 1, 'group:kiln_row', 6, 18, 'road', { worker: 'anis_bask' }],
          ['rail_cart', 1, 'group:chain_gantry', 6, 18, 'road', { worker: 'odo_spur' }],
          ['ink_still', 1, 'group:kiln_stack', 5, 14, 'road', { worker: 'zera_wicklow' }],
          ['split_block', 1, 'group:mould_stack', 3, 9, 'road', { worker: 'hett_sorn' }],
          ['cool_room', 1, 'group:kiln_row', 8, 20, 'road', { worker: 'nima_cinder' }],
          ['warming_wall', 1, 'hero', 70, 160, 'road', { worker: 'keir_cobb' }],
          // Kilnforged ground, out at the quarter's edge where the slag
          // was dumped and the old flues still breathe.
          ['slag_den', 1, 'hero', 160, 320, 'hero', { lair: ['scoria_mauler', 'slag_tapper', 'ash_ladle_golem'] }],
          ['slag_den', 1, 'hero', 160, 320, 'hero', { lair: ['crucible_scuttler', 'glaze_needle', 'frit_skimmer'] }],
          ['vent_row', 1, 'hero', 120, 300, 'road', { lair: ['flue_siphon', 'cinder_sieve_worm', 'ventwing_rook', 'kilnwhistle_runner'] }],
        ] },
      { faction: 'brass_ward', name: 'Rivet Hospice', radius: 260,
        anchor: { t: 'civic', k: 'hospital', pick: 'nearest-spawn' },
        hero: 'bell_frame',
        recipe: [
          ['ward_pavilion', 3, 'hero', 20, 95, 'road'],
          ['fitting_bench', 4, 'group:ward_pavilion', 5, 13, 'road'],
          ['hand_rack', 3, 'group:ward_pavilion', 5, 13, 'road'],
          ['pipe_run', 2, 'group:ward_pavilion', 7, 18, 'road'],
          ['linen_line', 3, 'group:ward_pavilion', 8, 20, 'road'],
          ['gauge_post', 5, 'group:pipe_run', 2, 7, 'road'],
          ['tally_board', 1, 'hero', 7, 14, 'hero'],
          ['fitting_bench', 1, 'hero', 7, 14, 'hero'],
        ] },
    ],
    // Where the two grounds meet: both factions' small things side by
    // side on the road between their landmarks (faction-kits.md).
    seam: [['tally_board', 'brass_ward'], ['mould_stack', 'cinder_compact'],
           ['ash_cart', 'cinder_compact'], ['gauge_post', 'brass_ward']],
    bannersPerQuarter: 4,
  },
  // Cold ash over the fjord. The Vigil sleeps on a kiln floor kept
  // cold beside the poisoned ground; the Ninth Hour keeps its
  // chapel at the quarry, where something still breathes.
  'smothered-kiln': {
    playRadius: 3200,
    kits: ['steampunk', 'demonic-cyberpunk'],
    quarters: [
      { faction: 'cinder_vigil', name: 'Vigil Dormitory', radius: 260,
        anchor: { t: 'hazards', k: 'contaminated', point: true, pick: 'nearest-spawn' },
        hero: 'vigil_dormitory',
        recipe: [
          // the kiln the Vigil keeps cold, and the crack they listen at
          ['smothered_kiln', 1, 'hero', 34, 75, 'hero'],
          ['kiln_bed', 4, 'hero', 20, 48, 'hero'],
          ['frost_cistern', 2, 'hero', 24, 55, 'road'],
          ['clay_bath', 5, 'group:kiln_bed', 5, 13, 'hero'],
          ['blanket_rack', 4, 'group:kiln_bed', 5, 14, 'road'],
          ['vigil_lamp', 6, 'hero', 14, 70, 'road'],
          ['pipe_run', 2, 'group:frost_cistern', 5, 14, 'road'],
          ['ash_cart', 2, 'group:frost_cistern', 4, 10, 'road'],
          ['tally_board', 1, 'hero', 9, 15, 'hero'],
          // the Vigil's own keepers at their stations
          ['blanket_rack', 1, 'group:kiln_bed', 5, 14, 'road', { worker: 'luthra_sift' }],
          ['kiln_bed', 1, 'hero', 20, 48, 'hero', { worker: 'corm_ashby' }],
          ['clay_bath', 1, 'group:kiln_bed', 5, 13, 'hero', { worker: 'nettie_slake' }],
          ['tally_board', 1, 'hero', 16, 40, 'road', { worker: 'harl_kettle' }],
        ] },
      { faction: 'ninth_hour', name: 'The Pit', radius: 300,
        anchor: { t: 'hazards', k: 'quarry', pick: 'nearest-spawn', heroAt: 'centre' },
        hero: 'inverted_chapel',
        recipe: [
          ['ninth_bell', 1, 'hero', 18, 34, 'hero'],
          ['ash_effigy', 7, 'hero', 13, 19, 'hero'],
          ['signal_mast', 3, 'hero', 30, 95, 'road'],
          ['halo_ring_post', 6, 'hero', 15, 42, 'hero'],
          ['breath_ledger', 4, 'hero', 10, 22, 'hero'],
          ['pit_vent', 5, 'hero', 18, 75, 'hero'],
          ['cable_drift', 6, 'group:signal_mast', 3, 16, 'road'],
          ['breath_ledger', 2, 'group:signal_mast', 4, 10, 'road'],
          // the Pit's officers at their stations
          ['ninth_bell', 1, 'hero', 36, 70, 'hero', { worker: 'vathriel' }],
          ['breath_ledger', 1, 'hero', 10, 22, 'hero', { worker: 'osmund_quill' }],
          ['pit_vent', 1, 'hero', 18, 75, 'hero', { worker: 'ysolde_vent' }],
          ['signal_mast', 1, 'hero', 30, 95, 'road', { worker: 'brother_cant' }],
        ] },
    ],
    seam: [['tally_board', 'cinder_vigil'], ['breath_ledger', 'ninth_hour'],
           ['clay_bath', 'cinder_vigil'], ['cable_drift', 'ninth_hour']],
    bannersPerQuarter: 4,
  },
};

// Regions beyond the first two keep their plans as data:
// data/plans/<slug>.json, same shape as an entry of PLANS.
const planFile = path.join(ROOT, 'data/plans', `${slug}.json`);
const plan = PLANS[slug] || (fs.existsSync(planFile) ? read(planFile) : undefined);
if (!plan) throw new Error(`no quarter plan for ${slug}`);

// ---- region data ----
const skel = read(path.join(ROOT, `data/regions/${slug}-skeleton.json`));
const hm = read(path.join(ROOT, `data/regions/${slug}-heightmap.json`));
const layers = read(LAYERS);
const FACTION_NAMES = Object.fromEntries(read(path.join(ROOT, 'data/factions.json')).factions.map(f => [f.id, f.name]));
const cfgText = fs.readFileSync(path.join(ROOT, 'js/world/data.js'), 'utf8');
const cfgLine = cfgText.match(new RegExp(`['"]?${slug}['"]?\\s*:\\s*\\{[^}]*spawn:\\s*\\{\\s*x:\\s*(-?[\\d.]+),\\s*y:\\s*(-?[\\d.]+)[^}]*\\}[^}]*waterLevel:\\s*(-?[\\d.]+)`, 's'));
if (!cfgLine) throw new Error('region config not found in data.js');
const yawMatch = cfgText.match(new RegExp(`['"]?${slug}['"]?\\s*:\\s*\\{[^}]*spawn:\\s*\\{[^}]*yaw:\\s*(-?[\\d.]+)`, 's'));
const spawn = { x: +cfgLine[1], y: +cfgLine[2], yaw: yawMatch ? +yawMatch[1] : 0 };
const waterLevel = +cfgLine[3];

const [S, W, N, E] = hm.bbox;
const raw = Buffer.from(hm.data, 'base64');
const grid = new Int16Array(raw.buffer, raw.byteOffset, raw.byteLength / 2);
const kx = 111320 * Math.cos(skel.origin.lat * Math.PI / 180), ky = 110540;
const hf = new Heightfield(grid, hm.grid, (W - skel.origin.lon) * kx, (E - skel.origin.lon) * kx,
  (S - skel.origin.lat) * ky, (N - skel.origin.lat) * ky);
const R = plan.playRadius;
const surface = new MeshSurface((x, y) => hf.heightAt(x, y), { x0: -R, x1: R, y0: -R, y1: R }, 513);
const heightAt = (x, y) => surface.heightAt(x, y);
// Phones walk a 257 grid, desktops a 513 grid (main.js): a piece must
// pass the gate on both, or the coarser ground drops it at runtime.
const surfaceTouch = new MeshSurface((x, y) => hf.heightAt(x, y), { x0: -R, x1: R, y0: -R, y1: R }, 257);
const heightAtTouch = (x, y) => surfaceTouch.heightAt(x, y);

// kits
const PIECES = {};
for (const f of fs.readdirSync(path.join(ROOT, 'data/kits')))
  Object.assign(PIECES, read(path.join(ROOT, 'data/kits', f)).pieces);

const centroid = p => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
const area = p => Math.abs(p.reduce((s, q, i) => { const r = p[(i + 1) % p.length]; return s + q[0] * r[1] - r[0] * q[1]; }, 0)) / 2;
const inPlay = (x, y, pad = 0) => Math.abs(x) <= R - pad && Math.abs(y) <= R - pad;

// ---- world for the gate: buildings, roads, water ----
const world = { colliders: new ColliderField(32), waterLevel };
for (const b of skel.buildings) {
  const [cx, cy] = centroid(b.p);
  if (inPlay(cx, cy, -50)) world.colliders.add(b.p, Math.max(b.h || 0, 3.2), -Infinity);
}
const ROAD_W = { motorway: 9, trunk: 8, primary: 7, secondary: 6, tertiary: 5.5, residential: 5,
  unclassified: 4, living_street: 4, track: 2.6, path: 1.7 };
const roadSegs = [];
for (const r of skel.roads) {
  const half = (ROAD_W[r.c] || 4) / 2 + 0.6;
  for (let i = 0; i + 1 < r.p.length; i++) {
    const [x0, y0] = r.p[i], [x1, y1] = r.p[i + 1];
    if (!inPlay(x0, y0, -50) && !inPlay(x1, y1, -50)) continue;
    const len = Math.hypot(x1 - x0, y1 - y0);
    if (len < 0.5) continue;
    const nx = -(y1 - y0) / len * half, ny = (x1 - x0) / len * half;
    world.colliders.add([[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]], 0.1, -Infinity);
    roadSegs.push({ x0, y0, x1, y1, len, c: r.c, half });
  }
}
const segIndex = new Map();
for (const s of roadSegs) {
  const k = Math.floor((s.x0 + s.x1) / 2 / 50) + ',' + Math.floor((s.y0 + s.y1) / 2 / 50);
  if (!segIndex.has(k)) segIndex.set(k, []);
  segIndex.get(k).push(s);
}
function nearestRoad(x, y, maxD = 80) {
  let best = null;
  const r = Math.ceil(maxD / 50);
  for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) {
    for (const s of segIndex.get((Math.floor(x / 50) + i) + ',' + (Math.floor(y / 50) + j)) || []) {
      const dx = s.x1 - s.x0, dy = s.y1 - s.y0;
      const t = Math.max(0, Math.min(1, ((x - s.x0) * dx + (y - s.y0) * dy) / (s.len * s.len)));
      const px = s.x0 + dx * t, py = s.y0 + dy * t, d = Math.hypot(x - px, y - py);
      if (d <= maxD && (!best || d < best.d)) best = { d, px, py, s, ang: Math.atan2(dy, dx) };
    }
  }
  return best;
}
const waterPolys = (skel.waterPolygons || []).filter(p => p.length > 2).map(p => {
  const xs = p.map(q => q[0]), ys = p.map(q => q[1]);
  return { p, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
});
world.inWater = (x, y) => waterPolys.some(w => x >= w.x0 && x <= w.x1 && y >= w.y0 && y <= w.y1 && pointInPolygon(x, y, w.p));

// ---- deterministic search ----
function rng(seed) { let s = seed >>> 0; return () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; }
const placed = [];
let rejected = 0;

function yawFor(x, y, align, hero) {
  // front (+depth) of a piece faces the target: front = (-sin yaw, cos yaw)
  let tx, ty;
  if (align === 'hero' && hero) { tx = hero.x; ty = hero.y; }
  else { const r = nearestRoad(x, y, 120); if (!r) return 0; tx = r.px; ty = r.py; }
  const nx = tx - x, ny = ty - y;
  if (Math.hypot(nx, ny) < 1e-6) return 0;
  return Math.atan2(-nx, ny);
}

function tryPlace(pieceName, faction, x, y, yaw, extra = {}) {
  const pc = PIECES[pieceName];
  if (!pc) throw new Error('unknown piece ' + pieceName);
  if (!inPlay(x, y, 40)) return null;
  const cand = settle({ id: `${faction}:${pieceName}:${placed.length}`, piece: pieceName, kind: pieceName,
    faction, x, y, yaw, w: pc.w, d: pc.d, h: pc.h, ...extra }, heightAt);
  const { violations } = checkPlacements([cand], world);
  if (violations.length) { rejected++; return null; }
  const candT = settle({ ...cand }, heightAtTouch);
  if (checkPlacements([candT], world).violations.length) { rejected++; return null; }
  placed.push(cand);
  // every accepted piece blocks the ones after it
  world.colliders.add(footprint(cand), pc.h, cand.base);
  return cand;
}

function placeNear(pieceName, faction, cx, cy, minD, maxD, align, hero, seed, extra = {}) {
  const rnd = rng(seed);
  for (let i = 0; i < 900; i++) {
    const a = rnd() * Math.PI * 2, d = minD + rnd() * (maxD - minD) * Math.min(1, 0.35 + i / 300);
    const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
    if (hero && Math.hypot(x - hero.qx, y - hero.qy) > hero.radius) continue;
    const yaw = yawFor(x, y, align, hero);
    for (const dy of [0, Math.PI / 2]) {
      const p = tryPlace(pieceName, faction, x, y, yaw + (align === 'road' ? dy : 0), extra);
      if (p) return p;
    }
  }
  return null;
}

// ---- anchors ----
function pickAnchor(q) {
  // a plan may list fallbacks: the first anchor kind present in play wins
  if (q.anchors) {
    for (const a of q.anchors) {
      let got = null;
      try { got = pickAnchor({ ...q, anchor: a, anchors: undefined }); } catch { /* next */ }
      if (got) { q.anchor = a; return got; }
    }
    throw new Error(`no anchor of ${JSON.stringify(q.anchors.map(a => a.t + '/' + a.k))} in play`);
  }
  if (q.anchor.t === 'spawn') {
    // No funnel feature in play: the quarter grows from open ground a
    // set distance ahead of the arrival point, the town's own centre.
    const d = q.anchor.ahead ?? 120, yaw = spawn.yaw || 0;
    const x = spawn.x + Math.sin(yaw) * d, y = spawn.y + Math.cos(yaw) * d;
    return { p: [[x - 70, y - 70], [x + 70, y - 70], [x + 70, y + 70], [x - 70, y + 70]], c: [x, y], a: 0 };
  }
  if (q.anchor.point) {
    // A point feature (a contaminated site, an adit): the quarter grows
    // from a 120 m square around it.
    const pts = layers.points.filter(l => l.t === q.anchor.t && l.k === q.anchor.k && inPlay(l.p[0], l.p[1], 200))
      .sort((a, b) => Math.hypot(a.p[0] - spawn.x, a.p[1] - spawn.y) - Math.hypot(b.p[0] - spawn.x, b.p[1] - spawn.y));
    if (!pts.length) throw new Error(`no ${q.anchor.t}/${q.anchor.k} point in play`);
    const [x, y] = pts[0].p;
    return { p: [[x - 60, y - 60], [x + 60, y - 60], [x + 60, y + 60], [x - 60, y + 60]], c: [x, y], a: 0 };
  }
  const polys = layers.lines.filter(l => l.t === q.anchor.t && l.k === q.anchor.k && l.p.length > 2)
    .map(l => ({ p: l.p, c: centroid(l.p), a: area(l.p) }))
    .filter(o => o.p.some(([x, y]) => inPlay(x, y, 200)));
  if (!polys.length) throw new Error(`no ${q.anchor.t}/${q.anchor.k} anchor in play`);
  polys.sort(q.anchor.pick === 'largest'
    ? (a, b) => b.a - a.a
    : (a, b) => Math.hypot(a.c[0] - spawn.x, a.c[1] - spawn.y) - Math.hypot(b.c[0] - spawn.x, b.c[1] - spawn.y));
  return polys[0];
}

// Hero site: open ground inside (or at) the anchor, closest to spawn.
function placeHero(q, anchor) {
  // Inside the anchor first (score 0), then its immediate grounds
  // within 160 m (a hospital's yard, a works' apron), nearest spawn.
  const xs = anchor.p.map(p => p[0]), ys = anchor.p.map(p => p[1]);
  const cands = [];
  for (let x = Math.min(...xs) - 160; x <= Math.max(...xs) + 160; x += 8)
    for (let y = Math.min(...ys) - 160; y <= Math.max(...ys) + 160; y += 8) {
      if (!inPlay(x, y, 300)) continue;
      const inside = pointInPolygon(x, y, anchor.p);
      const dEdge = inside ? 0 : Math.min(...anchor.p.map(([px, py]) => Math.hypot(px - x, py - y)));
      if (dEdge > 160) continue;
      // heroAt 'centre': as deep in the anchor as the ground allows
      // (a quarry floor, not its rim nearest the road in).
      const focus = q.anchor.heroAt === 'centre' ? anchor.c : [spawn.x, spawn.y];
      cands.push([dEdge * 4 + Math.hypot(x - focus[0], y - focus[1]), x, y]);
    }
  if (!cands.length) cands.push([0, anchor.c[0], anchor.c[1]]);
  cands.sort((a, b) => a[0] - b[0]);
  let why = {};
  for (const [, x, y] of cands.slice(0, 4000)) {
    // keep 18 m of open ground around a landmark so it reads as a place
    const pc = PIECES[q.hero];
    const zone = settle({ kind: 'zone', x, y, w: pc.w + 36, d: pc.d + 36 }, heightAt);
    if (zone.groundMax - zone.groundMin > 9) continue;
    const yaw = yawFor(x, y, 'road');
    const h = tryPlace(q.hero, q.faction, x, y, yaw, { landmark: true })
      || tryPlace(q.hero, q.faction, x, y, yaw + Math.PI / 2, { landmark: true });
    if (h) return h;
    const c = settle({ kind: q.hero, x, y, yaw, w: pc.w, d: pc.d, h: pc.h }, heightAt);
    for (const v of checkPlacements([c], world).violations) why[v.rule] = (why[v.rule] || 0) + 1;
  }
  throw new Error(`no site for ${q.hero} (${cands.length} candidates) ` + JSON.stringify(why));
}

// ---- compose ----
const quarters = [];
let seed = 20261215;
for (const [qi, q] of plan.quarters.entries()) {
  // each quarter draws from its own seed run, so growing one recipe
  // never reshuffles the next quarter's layout
  seed = 20261215 + qi * 10007;
  const anchor = pickAnchor(q);
  const hero = placeHero(q, anchor);
  const ctx = { x: hero.x, y: hero.y, qx: hero.x, qy: hero.y, radius: q.radius };
  for (const [piece, count, near, minD, maxD, align, extra] of q.recipe) {
    for (let i = 0; i < count; i++) {
      let pts;
      if (near === 'hero') pts = [hero];
      else {
        const kind = near.split(':')[1];
        pts = placed.filter(p => p.faction === q.faction && p.piece === kind);
        if (!pts.length) pts = [hero];
      }
      const at = pts[(i + seed) % pts.length];
      const p = placeNear(piece, q.faction, at.x, at.y, minD, maxD, align, ctx, seed++, extra || {});
      if (p && piece === 'ward_pavilion' && !placed.some(o => o.piece === 'ward_door_signal')) {
        // Signal thread touches the hospice at one door only:
        // a cable run and one red seam beside the first ward's door.
        const c = Math.cos(p.yaw), s = Math.sin(p.yaw), a = 1.45, b = PIECES.ward_pavilion.d / 2 + 0.25;
        const sig = settle({ id: `brass_ward:ward_door_signal:${placed.length}`, piece: 'ward_door_signal',
          kind: 'ward_door_signal', faction: 'brass_ward', x: p.x + a * c - b * s, y: p.y + a * s + b * c,
          yaw: p.yaw, w: 0.6, d: 0.4, h: 4.6, attached: true, solid: false }, heightAt);
        const { violations } = checkPlacements([sig], { waterLevel });
        if (!violations.length) placed.push(sig);
      }
    }
  }
  // Banners: where roads cross into the quarter (wayfinding).
  const ring = [];
  for (const s of roadSegs) {
    const mx = (s.x0 + s.x1) / 2, my = (s.y0 + s.y1) / 2;
    const d = Math.hypot(mx - hero.x, my - hero.y);
    if (d > q.radius * 0.55 && d < q.radius * 0.8 && ['primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'trunk'].includes(s.c))
      ring.push({ mx, my, s, ang: Math.atan2(my - hero.y, mx - hero.x) });
  }
  ring.sort((a, b) => a.ang - b.ang);
  const bannerSites = [];
  for (const r of ring) if (bannerSites.every(b => Math.abs(((b.ang - r.ang + 3 * Math.PI) % (2 * Math.PI)) - Math.PI) > 0.9)) bannerSites.push(r);
  let banners = 0;
  for (const r of bannerSites) {
    if (banners >= plan.bannersPerQuarter) break;
    const { s } = r, len = s.len;
    const nx = -(s.y1 - s.y0) / len, ny = (s.x1 - s.x0) / len;
    for (const side of [1, -1]) {
      const off = s.half + 1.1;
      const x = r.mx + nx * off * side, y = r.my + ny * off * side;
      const yaw = Math.atan2(nx * side, -ny * side); // banner front faces the road
      const p = tryPlace('banner_pole', q.faction, x, y, yaw, { banner: q.faction });
      if (p) { banners++; break; }
    }
  }
  // No road crosses into the quarter (a quarry floor, open moor):
  // two banners flank the approach to the landmark instead.
  if (!banners) {
    const pc = PIECES[q.hero];
    for (let k = 0; k < 2; k++)
      if (placeNear('banner_pole', q.faction, hero.x, hero.y, Math.max(pc.w, pc.d) / 2 + 6, 34, 'hero', ctx, seed++, { banner: q.faction })) banners++;
  }
  quarters.push({ faction: q.faction, factionName: FACTION_NAMES[q.faction], name: q.name, hero: { x: Math.round(hero.x), y: Math.round(hero.y) },
    radius: q.radius,
    anchor: { layer: `${q.anchor.t}/${q.anchor.k}`, source: 'HOLLOW-MARCH-LAYERS funnel (OpenStreetMap, ODbL)',
      centroid: anchor.c.map(Math.round), areaM2: Math.round(anchor.a) },
    pieces: placed.filter(p => p.faction === q.faction).length });
}

// Seam vignette on the road between the two landmarks.
if (plan.seam && quarters.length === 2) {
  const [a, b] = quarters.map(q => q.hero);
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  const r = nearestRoad(mx, my, 250);
  const sx = r ? r.px : mx, sy = r ? r.py : my;
  let k = 0;
  for (const [piece, faction] of plan.seam)
    placeNear(piece, faction, sx, sy, (r ? r.s.half : 0) + 2, 16, 'road', null, 777 + k++);
}

// ---- final gate over the whole set (fresh world: buildings, roads, water) ----
const finalWorld = { colliders: new ColliderField(32), waterLevel, inWater: world.inWater };
for (const b of skel.buildings) {
  const [cx, cy] = centroid(b.p);
  if (inPlay(cx, cy, -50)) finalWorld.colliders.add(b.p, Math.max(b.h || 0, 3.2), -Infinity);
}
const final = checkPlacements(placed, finalWorld);
if (final.violations.length) {
  console.error(final.violations.slice(0, 20));
  throw new Error(`clash gate: ${final.violations.length} violations, nothing written`);
}

const round = (v, n = 2) => Math.round(v * 10 ** n) / 10 ** n;
const out = {
  schemaVersion: 1, region: slug, kits: plan.kits || ['steampunk'],
  about: 'Faction quarters baked by tools/build_quarters.mjs: GIS-anchored, gravity-settled, clash-gated. Pieces are data/kits records. Coordinates are local metres (x east, y north); base is the settled height on the walkable ground mesh.',
  rules: RULES,
  quarters,
  placements: placed.map(p => ({ id: p.id, piece: p.piece, faction: p.faction,
    x: round(p.x), y: round(p.y), yaw: round(p.yaw, 4), w: p.w, d: p.d, h: p.h,
    base: round(p.base, 3), groundMin: round(p.groundMin, 3), groundMax: round(p.groundMax, 3),
    ...(p.attached ? { attached: true, solid: false } : {}),
    ...(p.banner ? { banner: p.banner } : {}), ...(p.landmark ? { landmark: true } : {}),
    ...(p.worker ? { worker: p.worker } : {}), ...(p.lair ? { lair: p.lair } : {}) })),
  gate: { violations: 0, candidatesRejected: rejected },
};
fs.mkdirSync(path.join(ROOT, 'data/quarters'), { recursive: true });
fs.writeFileSync(path.join(ROOT, `data/quarters/${slug}.json`), JSON.stringify(out, null, 1) + '\n');
const byPiece = {};
for (const p of placed) byPiece[p.piece] = (byPiece[p.piece] || 0) + 1;
console.log(`${slug}: ${placed.length} pieces, ${rejected} candidates rejected by the gate, 0 violations`);
for (const q of quarters) console.log(' ', q.faction, 'landmark at', q.hero, 'anchor', q.anchor.layer, q.anchor.centroid, 'pieces', q.pieces);
console.log(' ', byPiece);

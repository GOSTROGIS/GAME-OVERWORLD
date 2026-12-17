// Region data adapter: baked skeleton + heightmap + funnels,
// normalized into format-4-shaped sections (docs/pipeline.md).
// The runtime consumes sections, never raw source shapes, so a
// generalized format-5 tile pack can replace this adapter without
// touching the scene systems.
//
//   1 buildings   2 roads      4 water     5 landuse (layers)
//   6 utility lines   7 utility points   9 waterways
//   10 places/spawns  11 trees  13 landcover (forest polygons)
//
// Section 11 note: SlipCurve's twin reader does not decode trees yet
// and the baked skeletons carry forest polygons, not tree points.
// Trees here are deterministic points scattered inside section-13
// forest polygons (plus slope stands), shaped exactly like section
// 11 records {p:[x,y], h} so the real decoder drops in later.
// Sources are baked OSM/DEM/funnel data only — never Esri content,
// never the private Metro Vancouver pack.

import { Heightfield, pointInPolygon } from './collision.js';
import { synthesizeTownNetworks, placeShrines } from './networks.js?v=3';

export const REGIONS = {
  cairnmarket: {
    slug: 'cairnmarket', title: 'Cairnmarket',
    tagline: 'Ash on the roofs. The river is loud here.',
    faction: 'Cairnmarket', playRadius: 3200, trees: 1,
    spawn: { x: -227, y: 68, yaw: 0.15 }, waterLevel: 319.4,
  },
  'salt-watch': { slug: 'salt-watch', title: 'Salt Watch Gate',
    tagline: 'Salt in the wind. The gate bell never rests.', faction: 'Salt Watch Gate', playRadius: 3200, trees: 0,
    spawn: { x: -119, y: -1159, yaw: 5.11 }, waterLevel: 1584 },
  'ninth-mile': { slug: 'ninth-mile', title: 'Ninth Mile Inn',
    tagline: 'The canyon holds its breath. Widows keep the mileposts.', faction: 'Ninth Mile Inn', playRadius: 3200, trees: 1,
    spawn: { x: -106, y: 176, yaw: 5.89 }, waterLevel: 42 },
  'blind-serai': { slug: 'blind-serai', title: 'Blind Serai',
    tagline: 'Bells come out of the dust before the caravan does.', faction: 'Blind Serai', playRadius: 3200, trees: 0,
    spawn: { x: -833, y: 30, yaw: 1.57 }, waterLevel: 1194 },
  'far-mile': { slug: 'far-mile', title: 'Far Mile Depot',
    tagline: 'Every road is measured from here, and every measure lies a little.', faction: 'Far Mile Depot', playRadius: 3200, trees: 0.4,
    spawn: { x: 746, y: 260, yaw: 3.14 }, waterLevel: 448 },
  'mirror-salt': { slug: 'mirror-salt', title: 'Mirror-Salt Court',
    tagline: 'The pan throws the sky back. Do not answer it.', faction: 'Mirror-Salt Court', playRadius: 3200, trees: 0,
    spawn: { x: 377, y: -531, yaw: 5.5 }, waterLevel: 1292 },
  'white-wells': { slug: 'white-wells', title: 'White Wells',
    tagline: 'The wells are white, the water is not. Drink slow.', faction: 'White Wells', playRadius: 3200, trees: 0,
    spawn: { x: -560, y: -1620, yaw: 1.57 }, waterLevel: 1050 },
  'court-common': { slug: 'court-common', title: 'Court Common',
    tagline: 'Hooves on the common. The court is in session.', faction: 'Court Common', playRadius: 3200, trees: 0.8,
    spawn: { x: -446, y: 592, yaw: 1.57 }, waterLevel: 912 },
  'unclaimed-fields': { slug: 'unclaimed-fields', title: 'Unclaimed Fields',
    tagline: 'Nobody owns the dead here. The fields keep them anyway.', faction: 'Unclaimed Fields', playRadius: 3200, trees: 0.2,
    spawn: { x: -515, y: 55, yaw: 1.18 }, waterLevel: 2550 },
  'white-meridian': { slug: 'white-meridian', title: 'White Meridian',
    tagline: 'Noon lasts too long here. Shadows keep their distance.', faction: 'White Meridian', playRadius: 3200, trees: 0,
    spawn: { x: 462, y: -332, yaw: 3.93 }, waterLevel: 1741 },
  'ebb-strand': { slug: 'ebb-strand', title: 'Ebb Strand',
    tagline: 'The tide gives back less than it takes.', faction: 'Ebb Strand', playRadius: 3200, trees: 0.8,
    spawn: { x: 776, y: 655, yaw: 2.75 }, waterLevel: 0.5 },
  'smothered-kiln': { slug: 'smothered-kiln', title: 'Smothered Kiln',
    tagline: 'Cold ash over the fjord. Something still breathes under it.', faction: 'Smothered Kiln', playRadius: 3200, trees: 0.8,
    spawn: { x: -999, y: -224, yaw: 3.14 }, waterLevel: 0.5 },
  'innermost-village': { slug: 'innermost-village', title: 'Innermost Village',
    tagline: 'The dark is polite here. That is worse.', faction: 'Innermost Village', playRadius: 3200, trees: 1,
    spawn: { x: 406, y: 643, yaw: 2.36 }, waterLevel: 2 },
  'last-bed': { slug: 'last-bed', title: 'Last Bed Hospice',
    tagline: 'Clean linen, low voices, and the lake going quiet.', faction: 'Last Bed Hospice', playRadius: 3200, trees: 1,
    spawn: { x: 718, y: -1128, yaw: 3.53 }, waterLevel: 11 },
  'dunmire-ferry': { slug: 'dunmire-ferry', title: 'Dunmire Ferry',
    tagline: 'The ferry bell rings whether anyone waits or not.', faction: 'Dunmire Ferry', playRadius: 3200, trees: 0.9,
    spawn: { x: 1231, y: 356, yaw: 1.57 }, waterLevel: 1.2 },
  'gloamharbor': { slug: 'gloamharbor', title: 'Gloamharbor',
    tagline: 'Teal water, wet slate, and gulls with opinions.', faction: 'Gloamharbor', playRadius: 3200, trees: 0.6,
    spawn: { x: -1871, y: -749, yaw: 5.5 }, waterLevel: 0.5 },
  'rime-lantern': { slug: 'rime-lantern', title: 'Rime Lantern Coast',
    tagline: 'Lanterns burn blue in the rime. Follow them, not the shore.', faction: 'Rime Lantern Coast', playRadius: 3200, trees: 0.8,
    spawn: { x: -79, y: 416, yaw: 2.75 }, waterLevel: 0.5 },
  'hollow-abbey': { slug: 'hollow-abbey', title: 'Hollow Abbey',
    tagline: 'The clause is read at dusk. Nobody interrupts.', faction: 'Hollow Abbey', playRadius: 3200, trees: 0.7,
    spawn: { x: -553, y: 853, yaw: 5.5 }, waterLevel: 47 },
  'cinderward': { slug: 'cinderward', title: 'Cinderward',
    tagline: 'Rust on every rail. The hospice bell is iron.', faction: 'Cinderward', playRadius: 3200, trees: 0.4,
    spawn: { x: -203, y: -6, yaw: 2.75 }, waterLevel: 410 },
  // Head of Howe Sound: three regions re-centred from the proof
  // skeleton by tools/derive_howe_regions.py.
  hearthmere: { slug: 'hearthmere', title: 'Hearthmere',
    tagline: 'Every hearth is counted. Some still answer.', faction: 'Hearthmere', playRadius: 3200, trees: 0.8,
    spawn: { x: -48, y: 266, yaw: 0.5 }, waterLevel: 0.5 },
  rootshade: { slug: 'rootshade', title: 'Rootshade',
    tagline: 'The roots sing under the river flats.', faction: 'Rootshade', playRadius: 3200, trees: 1,
    spawn: { x: -200, y: -150, yaw: 0.6 }, waterLevel: 0.5 },
  'ember-gate': { slug: 'ember-gate', title: 'Ember Gate',
    tagline: 'Ash comes down the mountain in sacks.', faction: 'Ember Gate', playRadius: 3200, trees: 0.8,
    spawn: { x: 150, y: -50, yaw: 4.7 }, waterLevel: 0.5 },
  // Dense cities (rollout 21-25): chunk packs, not whole skeletons.
  // Spawn = densest residential street, yaw facing the building cone.
  'washhouse-row': { slug: 'washhouse-row', title: 'Washhouse Row',
    tagline: 'Soap on the wind. The row washes what the inlet brings.', faction: 'Washhouse Row', playRadius: 3200, trees: 0.7, dense: true,
    spawn: { x: 1536, y: -1090, yaw: 1.92 }, waterLevel: 0.5 },
  'rushlight-fen': { slug: 'rushlight-fen', title: 'Rushlight Fen',
    tagline: 'Rushlights burn low over black water.', faction: 'Rushlight Fen', playRadius: 3200, trees: 0.3, dense: true,
    spawn: { x: -837, y: -1013, yaw: 0.17 }, waterLevel: -4 },
  'sluice-chapel': { slug: 'sluice-chapel', title: 'Sluice Chapel',
    tagline: 'The gates groan. The chapel counts the tide.', faction: 'Sluice Chapel', playRadius: 3200, trees: 0.5, dense: true,
    spawn: { x: 1362, y: 920, yaw: 0.61 }, waterLevel: 0.5 },
  'anchor-field': { slug: 'anchor-field', title: 'Anchor Field',
    tagline: 'Rust on the chains. The field holds what the tide left.', faction: 'Anchor Field', playRadius: 3200, trees: 0.3, dense: true,
    spawn: { x: 2337, y: -1903, yaw: 2.09 }, waterLevel: 0.5 },
  'pale-measure': { slug: 'pale-measure', title: 'Pale Measure',
    tagline: 'Weights are checked twice. The salt keeps the difference.', faction: 'Pale Measure', playRadius: 3200, trees: 0.2, dense: true,
    spawn: { x: 1356, y: -2390, yaw: 3.84 }, waterLevel: 1282 },
};

// Dense pack streaming radius: packs whose chunk centre sits
// within this of the player are fetched; geometry detail is far
// tighter (main.js), fog closes the rest.
export const PACK_RADIUS = 1150; // dense initial load cut (Sluice tab death): stream the rest

const FUNNELS = {
  utilities: 'https://gostrogis.github.io/HOLLOW-MARCH-UTILITIES/data/',
  businesses: 'https://gostrogis.github.io/HOLLOW-MARCH-BUSINESSES/data/',
  layers: 'https://gostrogis.github.io/HOLLOW-MARCH-LAYERS/data/',
};

async function getJSON(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(url + ' → ' + r.status);
  return r.json();
}
const getJSONOrNull = url => getJSON(url).catch(() => null);

// Deterministic scatter so every visit grows the same forest.
function rng(seed) {
  let s = seed >>> 0;
  return () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
}

function scatterTrees(skel, heightAt, radius, buildingAt, cfg) {
  const wl = cfg.waterLevel, treeiness = cfg.trees ?? 1;
  const [ox, oy] = [cfg.spawn.x, cfg.spawn.y]; // scatter around spawn, not origin
  const rnd = rng(20261215);
  const trees = [];
  const polys = (skel.forest || []).filter(p => p.length > 3).map(p => {
    const xs = p.map(q => q[0]), ys = p.map(q => q[1]);
    return { p, x0: Math.min(...xs), x1: Math.max(...xs),
             y0: Math.min(...ys), y1: Math.max(...ys) };
  });
  // Forest pass (Dec 17 2026): trees grow in groves, a seed tree and
  // a ring of neighbours 3-10 m off, so a wood reads as a wood and
  // not as single trees sprinkled across the ground.
  const grove = (x, y, n, inside, hMin, hSpan) => {
    for (let k = 0; k < n; k++) {
      const a = rnd() * Math.PI * 2, r = 3 + rnd() * 7;
      const gx = x + Math.cos(a) * r, gy = y + Math.sin(a) * r;
      const gh = heightAt(gx, gy);
      if (gh < wl + 1 || !inside(gx, gy) || buildingAt(gx, gy)) continue;
      trees.push({ p: [gx, gy], h: hMin + rnd() * hSpan, ground: gh });
    }
  };
  for (let i = 0; i < 40000 && trees.length < 7000 * treeiness && polys.length; i++) {
    const o = polys[Math.floor(rnd() * polys.length)];
    const x = o.x0 + rnd() * (o.x1 - o.x0), y = o.y0 + rnd() * (o.y1 - o.y0);
    if (Math.hypot(x - ox, y - oy) > radius) continue;
    const h = heightAt(x, y);
    if (h < wl + 1 || h > wl + 580) continue;
    if (pointInPolygon(x, y, o.p) && !buildingAt(x, y)) {
      trees.push({ p: [x, y], h: 10 + rnd() * 10, ground: h });
      grove(x, y, 3 + Math.floor(rnd() * 5), (gx, gy) => pointInPolygon(gx, gy, o.p), 8, 10);
    }
  }
  // Slope stands: conifers climb the hills around the town flat.
  for (let i = 0; i < 40000 && trees.length < 10000 * treeiness; i++) {
    const x = ox + (rnd() * 2 - 1) * radius, y = oy + (rnd() * 2 - 1) * radius;
    const d = Math.hypot(x - ox, y - oy);
    if (d < 420) continue;                       // keep the town clear
    const h = heightAt(x, y);
    if (h < wl + 18 || h > wl + 440) continue;
    const slope = Math.abs(heightAt(x + 24, y) - h) + Math.abs(heightAt(x, y + 24) - h);
    if (slope > 26 || buildingAt(x, y)) continue;
    if (rnd() < Math.min(0.85, (h - wl - 10) / 220)) {
      trees.push({ p: [x, y], h: 9 + rnd() * 10, ground: h });
      grove(x, y, 2 + Math.floor(rnd() * 4),
        (gx, gy) => Math.hypot(gx - ox, gy - oy) >= 420, 8, 9);
    }
  }
  return trees;
}

// ---- Dense chunk packs (tools/build_packs.py) ----
// Expand one pack's flat arrays into the same section records the
// sparse skeleton adapter produces, so systems never see the seam.
const unflat = a => {
  const pts = [];
  for (let i = 0; i + 1 < a.length; i += 2) pts.push([a[i], a[i + 1]]);
  return pts;
};
export function expandPack(pack, cfg, heightAt) {
  const buildings = (pack.buildings || []).map(a => {
    const p = unflat(a.slice(1));
    const cx = p.reduce((s, q) => s + q[0], 0) / p.length;
    const cy = p.reduce((s, q) => s + q[1], 0) / p.length;
    return { p, h: a[0], cx, cy,
             ground: Math.max(heightAt(cx, cy), cfg.waterLevel + 0.4),
             height: Math.max(a[0] || 0, 3.2) };
  });
  return {
    chunk: pack.chunk,
    buildings,
    roads: (pack.roads || []).map(a => ({ c: a[0], p: unflat(a.slice(1)) })),
    waterPolygons: (pack.waterPolygons || []).map(unflat),
    waterLines: (pack.waterLines || []).map(unflat),
    forest: (pack.forest || []).map(unflat),
  };
}

function heightfieldOf(hm, origin) {
  const [S, W, N, E] = hm.bbox, G = hm.grid;
  const raw = Uint8Array.from(atob(hm.data), c => c.charCodeAt(0));
  const kx = 111320 * Math.cos(origin.lat * Math.PI / 180), ky = 110540;
  return new Heightfield(new Int16Array(raw.buffer), G,
    (W - origin.lon) * kx, (E - origin.lon) * kx,
    (S - origin.lat) * ky, (N - origin.lat) * ky);
}

// Dense load: pack index + heightmap + funnels up front, then only
// the packs around spawn. packStream.fetchAround(x, y) fetches the
// rest on approach (main.js streaming system owns the cadence).
async function loadDense(cfg) {
  const [index, hm, utilities, businesses] = await Promise.all([
    getJSON(`data/packs/${cfg.slug}/index.json?v=1`),
    getJSON(`data/regions/${cfg.slug}-heightmap.json?v=1`),
    getJSONOrNull(FUNNELS.utilities + cfg.slug + '.json'),
    getJSONOrNull(FUNNELS.businesses + cfg.slug + '.json'),
  ]);
  const layersPromise = getJSONOrNull(FUNNELS.layers + cfg.slug + '.json');
  const heightfield = heightfieldOf(hm, index.origin);
  const heightAt = (x, y) => heightfield.heightAt(x, y);
  const loaded = new Set(), inFlight = new Set();
  const centreOf = ([cx, cy]) =>
    [(cx + 0.5) * index.chunkSize, (cy + 0.5) * index.chunkSize];
  const fetchPack = async ([cx, cy]) => {
    const k = cx + ',' + cy;
    loaded.add(k); inFlight.add(k);
    try {
      const pack = await getJSON(`data/packs/${cfg.slug}/${cx}_${cy}.json?v=1`);
      return expandPack(pack, cfg, heightAt);
    } catch { loaded.delete(k); return null; }
    finally { inFlight.delete(k); }
  };
  const packStream = {
    index, loaded,
    // Packs within PACK_RADIUS of (x, y) not yet fetched, nearest
    // first; caller caps concurrency. Returns expanded packs.
    async fetchAround(x, y, cap = 2) {
      const want = index.chunks
        .filter(c => !loaded.has(c[0] + ',' + c[1]))
        .map(c => [Math.hypot(centreOf(c)[0] - x, centreOf(c)[1] - y), c])
        .filter(([d]) => d < PACK_RADIUS)
        .sort((a, b) => a[0] - b[0]).slice(0, cap);
      const packs = await Promise.all(want.map(([, c]) => fetchPack(c)));
      return packs.filter(Boolean);
    },
  };

  const initial = [];
  let batch;
  while ((batch = await packStream.fetchAround(cfg.spawn.x, cfg.spawn.y, 24)).length)
    initial.push(...batch);

  const nearSpawn = (x, y, r = PACK_RADIUS) =>
    Math.hypot(x - cfg.spawn.x, y - cfg.spawn.y) <= r;
  const buildings = initial.flatMap(p => p.buildings);
  const bCells = new Map();
  for (const b of buildings) {
    const k = Math.floor(b.cx / 40) + ',' + Math.floor(b.cy / 40);
    if (!bCells.has(k)) bCells.set(k, []);
    bCells.get(k).push(b);
  }
  const buildingAt = (x, y) => {
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const list = bCells.get((Math.floor(x / 40) + i) + ',' + (Math.floor(y / 40) + j));
      if (list && list.some(b => Math.hypot(b.cx - x, b.cy - y) < 22)) return true;
    }
    return false;
  };
  const forest = initial.flatMap(p => p.forest);
  const sections = {
    1: buildings,
    2: initial.flatMap(p => p.roads),
    4: initial.flatMap(p => p.waterPolygons),
    6: (utilities?.lines || []).filter(l => l.p.some(p => nearSpawn(p[0], p[1]))),
    7: (utilities?.points || []).filter(p => nearSpawn(p.p[0], p.p[1])),
    9: initial.flatMap(p => p.waterLines),
    10: [
      ...(index.settlements || []).map(s => ({ kind: 'place', name: s.inworld, p: [s.x, s.y] })),
      ...(businesses?.points || []).filter(p => nearSpawn(p.p[0], p.p[1]))
        .map(p => ({ kind: 'trade', trade: p.t, p: p.p })),
    ],
    11: scatterTrees({ forest }, heightAt, PACK_RADIUS, buildingAt, cfg),
    13: forest,
  };
  const synth = synthesizeTownNetworks({
    centre: [cfg.spawn.x, cfg.spawn.y],
    roads: sections[2], spawns: sections[10],
    existingLines: sections[6], existingPoints: sections[7],
  });
  sections[6].push(...synth.lines);
  sections[7].push(...synth.points);
  sections[7].push(...placeShrines(sections[7], cfg.spawn));
  return { cfg, skel: index, heightfield, heightAt, sections, layersPromise,
           settlements: index.settlements || [], packStream };
}

export async function loadRegion(slug) {
  const cfg = REGIONS[slug] || REGIONS.cairnmarket;
  if (cfg.dense) return loadDense(cfg);
  const [skel, hm, utilities, businesses] = await Promise.all([
    getJSON(`data/regions/${cfg.slug}-skeleton.json?v=1`),
    getJSON(`data/regions/${cfg.slug}-heightmap.json?v=1`),
    getJSONOrNull(FUNNELS.utilities + cfg.slug + '.json'),
    getJSONOrNull(FUNNELS.businesses + cfg.slug + '.json'),
  ]);
  // Layers are the heaviest funnel: fetch after first frame (lazy).
  const layersPromise = getJSONOrNull(FUNNELS.layers + cfg.slug + '.json');

  const [S, W, N, E] = hm.bbox, G = hm.grid;
  const raw = Uint8Array.from(atob(hm.data), c => c.charCodeAt(0));
  const lat0 = skel.origin.lat, lon0 = skel.origin.lon;
  const kx = 111320 * Math.cos(lat0 * Math.PI / 180), ky = 110540;
  const heightfield = new Heightfield(new Int16Array(raw.buffer), G,
    (W - lon0) * kx, (E - lon0) * kx, (S - lat0) * ky, (N - lat0) * ky);
  const heightAt = (x, y) => heightfield.heightAt(x, y);
  const R = cfg.playRadius;
  const inPlay = (x, y, pad = 0) => Math.abs(x) <= R + pad && Math.abs(y) <= R + pad;
  const centroid = p => [p.reduce((s, q) => s + q[0], 0) / p.length,
                         p.reduce((s, q) => s + q[1], 0) / p.length];

  const buildings = skel.buildings.filter(b => {
    const [cx, cy] = centroid(b.p); return inPlay(cx, cy);
  }).map(b => {
    const [cx, cy] = centroid(b.p);
    return { ...b, cx, cy, ground: Math.max(heightAt(cx, cy), cfg.waterLevel + 0.4),
             height: Math.max(b.h || 0, 3.2) };
  });
  // cheap building-proximity test for tree scatter
  const bCells = new Map();
  for (const b of buildings) {
    const k = Math.floor(b.cx / 40) + ',' + Math.floor(b.cy / 40);
    if (!bCells.has(k)) bCells.set(k, []);
    bCells.get(k).push(b);
  }
  const buildingAt = (x, y) => {
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const list = bCells.get((Math.floor(x / 40) + i) + ',' + (Math.floor(y / 40) + j));
      if (list && list.some(b => Math.hypot(b.cx - x, b.cy - y) < 22)) return true;
    }
    return false;
  };

  const sections = {
    1: buildings,
    2: skel.roads.filter(r => r.p.some(p => inPlay(p[0], p[1], 200))),
    4: skel.waterPolygons.filter(p => { const [cx, cy] = centroid(p); return inPlay(cx, cy, 600); }),
    6: (utilities?.lines || []).filter(l => l.p.some(p => inPlay(p[0], p[1], 200))),
    7: (utilities?.points || []).filter(p => inPlay(p.p[0], p.p[1])),
    9: skel.waterLines.filter(p => p.some(q => inPlay(q[0], q[1], 600))),
    10: [
      ...(skel.settlements || []).map(s => ({ kind: 'place', name: s.inworld, p: [s.x, s.y] })),
      ...(businesses?.points || []).filter(p => inPlay(p.p[0], p.p[1]))
        .map(p => ({ kind: 'trade', trade: p.t, p: p.p })),
    ],
    11: scatterTrees(skel, heightAt, R, buildingAt, cfg),
    13: skel.forest || [],
  };

  // Fill missing network systems through the town (bell-wire,
  // signal thread, ember mains, clear veins, under-roads,
  // rushlights) from the street plan; real funnel records stay.
  const synth = synthesizeTownNetworks({
    centre: [cfg.spawn.x, cfg.spawn.y],
    roads: sections[2], spawns: sections[10],
    existingLines: sections[6], existingPoints: sections[7],
  });
  sections[6].push(...synth.lines);
  sections[7].push(...synth.points);
  sections[7].push(...placeShrines(sections[7], cfg.spawn));

  return { cfg, skel, heightfield, heightAt, sections, layersPromise,
           settlements: skel.settlements || [] };
}

// Normalize a layers-funnel payload into section 5/10 records,
// culled to the play bounds and capped so a heavy region cannot
// stall the tab. Civic/historic points become extra spawn hooks.
export function normalizeLayers(layers, cfg) {
  if (!layers) return { lines: [], spawns: [] };
  const R = cfg.playRadius;
  const inPlay = cfg.dense
    ? (x, y) => Math.hypot(x - cfg.spawn.x, y - cfg.spawn.y) <= PACK_RADIUS
    : (x, y) => Math.abs(x) <= R && Math.abs(y) <= R;
  const keep = new Set(['civic', 'historic', 'recreation', 'cemetery',
                        'transport', 'landuse', 'agriculture', 'hydro']);
  const lines = [];
  let segments = 0;
  for (const l of layers.lines || []) {
    if (!keep.has(l.t) || segments > 9000) continue;
    if (!l.p.some(p => inPlay(p[0], p[1]))) continue;
    lines.push(l); segments += l.p.length;
  }
  const spawns = (layers.points || [])
    .filter(p => ['civic', 'historic', 'recreation'].includes(p.t) && inPlay(p.p[0], p.p[1]))
    .map(p => ({ kind: p.t, trade: p.t, p: p.p }));
  return { lines, spawns };
}

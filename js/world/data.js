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
import { synthesizeTownNetworks } from './networks.js?v=1';

export const REGIONS = {
  cairnmarket: {
    slug: 'cairnmarket',
    title: 'Cairnmarket',
    tagline: 'Ash on the roofs. The river is loud here.',
    faction: 'Cairnmarket',
    playRadius: 3200,          // metres from origin kept as walkable world
    // In the street among the houses (8 m from the nearest wall,
    // five roofs in the opening view, hill to the east) — the old
    // junction spawn faced north past the cluster, so the roofs
    // in frame were 60 m+ away on open ground.
    spawn: { x: -227, y: 68, yaw: 0.15 },
    waterLevel: 319.4,
  },
};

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

function scatterTrees(skel, heightAt, radius, buildingAt) {
  const rnd = rng(20261215);
  const trees = [];
  const polys = (skel.forest || []).filter(p => p.length > 3).map(p => {
    const xs = p.map(q => q[0]), ys = p.map(q => q[1]);
    return { p, x0: Math.min(...xs), x1: Math.max(...xs),
             y0: Math.min(...ys), y1: Math.max(...ys) };
  });
  for (let i = 0; i < 26000 && trees.length < 4200 && polys.length; i++) {
    const o = polys[Math.floor(rnd() * polys.length)];
    const x = o.x0 + rnd() * (o.x1 - o.x0), y = o.y0 + rnd() * (o.y1 - o.y0);
    if (Math.abs(x) > radius || Math.abs(y) > radius) continue;
    const h = heightAt(x, y);
    if (h < 321 || h > 900) continue;
    if (pointInPolygon(x, y, o.p) && !buildingAt(x, y))
      trees.push({ p: [x, y], h: 9 + rnd() * 9, ground: h });
  }
  // Slope stands: conifers climb the hills around the town flat.
  for (let i = 0; i < 30000 && trees.length < 6500; i++) {
    const x = (rnd() * 2 - 1) * radius, y = (rnd() * 2 - 1) * radius;
    const d = Math.hypot(x, y);
    if (d < 420) continue;                       // keep the town clear
    const h = heightAt(x, y);
    if (h < 338 || h > 760) continue;
    const slope = Math.abs(heightAt(x + 24, y) - h) + Math.abs(heightAt(x, y + 24) - h);
    if (slope > 26 || buildingAt(x, y)) continue;
    if (rnd() < Math.min(0.85, (h - 330) / 220))
      trees.push({ p: [x, y], h: 8 + rnd() * 10, ground: h });
  }
  return trees;
}

export async function loadRegion(slug) {
  const cfg = REGIONS[slug] || REGIONS.cairnmarket;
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
    11: scatterTrees(skel, heightAt, R, buildingAt),
    13: skel.forest || [],
  };

  // Fill missing network systems through the town (bell-wire,
  // signal thread, ember mains, clear veins, under-roads,
  // rushlights) from the street plan; real funnel records stay.
  const synth = synthesizeTownNetworks({
    roads: sections[2], spawns: sections[10],
    existingLines: sections[6], existingPoints: sections[7],
  });
  sections[6].push(...synth.lines);
  sections[7].push(...synth.points);

  return { cfg, skel, heightfield, heightAt, sections, layersPromise,
           settlements: skel.settlements || [] };
}

// Normalize a layers-funnel payload into section 5/10 records,
// culled to the play bounds and capped so a heavy region cannot
// stall the tab. Civic/historic points become extra spawn hooks.
export function normalizeLayers(layers, cfg) {
  if (!layers) return { lines: [], spawns: [] };
  const R = cfg.playRadius;
  const inPlay = (x, y) => Math.abs(x) <= R && Math.abs(y) <= R;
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

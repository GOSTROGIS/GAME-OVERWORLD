// The old networks as in-world systems (docs/utilities-plan.md):
// bell-wire (power), signal thread (telecom), ember mains (gas),
// clear veins (water), under-roads (sewer), rushlights (street
// light). Pure planning, no renderer: given the region's roads,
// trade spawns and whatever real network data the funnel carried,
// fill the missing systems through the town so every type is
// present and readable where people walk. Cairnmarket's real
// data is two power spans, one far water line and two masts —
// the town itself would otherwise have no networks at all.
//
// Synthesized lines/points are in-world dressing derived from
// the street plan, never presented as surveyed data. Types and
// kinds ride sections 6/7 exactly like funnel records:
//   lines  {t, k, p:[[x,y],...]}
//   points {t, k, p:[x,y]}
//   t: power telecom gas water sewer rushlight
//   k: pole mast cabinet vent valve standpipe hydrant manhole lamp

import { hash2 } from './surfaces.js?v=53';

export const NETWORK_TYPES = ['power', 'telecom', 'gas', 'water', 'sewer', 'rushlight'];

// Sample a polyline every `step` metres, offset sideways, keeping
// only samples inside `radius` of centre. Returns runs of
// consecutive kept samples (a road leaving town ends its run).
function sampleRuns(pts, step, offset, centre, radius) {
  const runs = [];
  let run = [], carry = 0;
  const push = (x, y) => {
    if (Math.hypot(x - centre[0], y - centre[1]) <= radius) run.push([x, y]);
    else if (run.length) { runs.push(run); run = []; }
  };
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
    const len = Math.hypot(bx - ax, by - ay);
    if (len < 1) continue;
    const nx = -(by - ay) / len * offset, ny = (bx - ax) / len * offset;
    let d = carry;
    while (d < len) {
      const f = d / len;
      push(ax + (bx - ax) * f + nx, ay + (by - ay) * f + ny);
      d += step;
    }
    carry = d - len;
  }
  if (run.length) runs.push(run);
  return runs.filter(r => r.length >= 2);
}

const nearCount = (points, t, centre, radius) => points.filter(p =>
  p.t === t && Math.hypot(p.p[0] - centre[0], p.p[1] - centre[1]) <= radius).length;
const nearLines = (lines, t, centre, radius) => lines.filter(l =>
  l.t === t && l.p.some(p => Math.hypot(p[0] - centre[0], p[1] - centre[1]) <= radius)).length;

// Keep points at least `minDist` apart (first wins), cap the list.
function thin(points, minDist, cap) {
  const out = [];
  for (const p of points) {
    if (out.length >= cap) break;
    if (out.every(q => Math.hypot(q.p[0] - p.p[0], q.p[1] - p.p[1]) >= minDist))
      out.push(p);
  }
  return out;
}

export function synthesizeTownNetworks({
  roads = [], spawns = [], existingLines = [], existingPoints = [],
  centre = [0, 0], radius = 950,
} = {}) {
  const lines = [], points = [];
  const townRoads = roads.filter(r => r.c !== 'path'
    && r.p.some(p => Math.hypot(p[0] - centre[0], p[1] - centre[1]) <= radius));
  const trades = spawns.filter(s => s.kind === 'trade'
    && Math.hypot(s.p[0] - centre[0], s.p[1] - centre[1]) <= radius);
  const byTrade = (...names) => trades.filter(s => names.includes(s.trade));

  // Bell-wire: poles along the streets, wire span to span.
  if (nearCount(existingPoints, 'power', centre, radius) < 10) {
    const poles = [];
    for (const road of townRoads)
      for (const run of sampleRuns(road.p, 56, 7, centre, radius)) {
        lines.push({ t: 'power', k: 'bell-wire', p: run });
        for (const p of run) poles.push({ t: 'power', k: 'pole', p });
      }
    points.push(...thin(poles, 34, 110));
  }
  // Signal thread: a mast over the guildhall quarter, threads out
  // to trade clusters, cabinets at scribe/market doors.
  {
    const anchor = byTrade('guildhall', 'scribe')[0]?.p
      || trades[0]?.p || centre;
    const mast = [anchor[0] + 26, anchor[1] + 18];
    if (nearCount(existingPoints, 'telecom', centre, radius) < 2)
      points.push({ t: 'telecom', k: 'mast', p: mast });
    const hubs = thin(byTrade('market', 'inn', 'guildhall', 'theatre', 'scribe')
      .map(s => ({ p: s.p })), 130, 7);
    for (const hub of hubs) {
      const mid = [(mast[0] + hub.p[0]) / 2 + (hash2(hub.p[0], hub.p[1], 131) - 0.5) * 60,
                   (mast[1] + hub.p[1]) / 2 + (hash2(hub.p[0], hub.p[1], 132) - 0.5) * 60];
      lines.push({ t: 'telecom', k: 'signal-thread', p: [mast, mid, hub.p] });
    }
    points.push(...thin(byTrade('scribe', 'market', 'guildhall')
      .map(s => ({ t: 'telecom', k: 'cabinet', p: [s.p[0] + 3, s.p[1] - 2] })), 60, 10));
  }
  // Ember mains: a rusted main down the far side of the streets,
  // vents where fire is worked, valves between.
  if (nearCount(existingPoints, 'gas', centre, radius) < 4 || nearLines(existingLines, 'gas', centre, radius) < 2) {
    for (const road of townRoads)
      for (const run of sampleRuns(road.p, 34, -6, centre, radius))
        lines.push({ t: 'gas', k: 'ember-main', p: run });
    points.push(...thin(byTrade('smith', 'bakery', 'bathhouse', 'inn', 'eatery', 'tavern')
      .map(s => ({ t: 'gas', k: 'vent', p: [s.p[0] - 3, s.p[1] + 3] })), 42, 16));
    const valves = [];
    for (const road of townRoads)
      for (const run of sampleRuns(road.p, 150, -6, centre, radius))
        for (const p of run) valves.push({ t: 'gas', k: 'valve', p });
    points.push(...thin(valves, 110, 18));
  }
  // Clear veins: water along the near side, standpipes and red
  // sentries (hydrants) where the town drinks and washes.
  if (nearCount(existingPoints, 'water', centre, radius) < 4 || nearLines(existingLines, 'water', centre, radius) < 2) {
    for (const road of townRoads)
      for (const run of sampleRuns(road.p, 34, 4.5, centre, radius))
        lines.push({ t: 'water', k: 'clear-vein', p: run });
    points.push(...thin(byTrade('market', 'healer', 'bathhouse', 'inn', 'bakery')
      .map(s => ({ t: 'water', k: 'standpipe', p: [s.p[0] + 2.5, s.p[1] + 2.5] })), 48, 16));
    points.push(...thin(byTrade('market', 'guildhall', 'warehouse', 'stable', 'mill')
      .map(s => ({ t: 'water', k: 'hydrant', p: [s.p[0] - 2.5, s.p[1] - 2.5] })), 70, 12));
  }
  // Under-roads: the dark channel under the street centre, iron
  // mouths where a person could go down.
  if (nearCount(existingPoints, 'sewer', centre, radius) < 4 || nearLines(existingLines, 'sewer', centre, radius) < 2) {
    for (const road of townRoads)
      for (const run of sampleRuns(road.p, 30, -1.8, centre, radius))
        lines.push({ t: 'sewer', k: 'under-road', p: run });
    const mouths = [];
    for (const road of townRoads)
      for (const run of sampleRuns(road.p, 74, -1.8, centre, radius))
        for (const p of run) mouths.push({ t: 'sewer', k: 'manhole', p });
    points.push(...thin(mouths, 52, 44));
  }
  // Rushlights: lamps along the streets, closer in the core.
  if (nearCount(existingPoints, 'rushlight', centre, radius) < 6) {
    const lamps = [];
    for (const road of townRoads)
      for (const run of sampleRuns(road.p, 46, 5.5, centre, radius))
        for (const p of run) lamps.push({ t: 'rushlight', k: 'lamp', p });
    points.push(...thin(lamps, 34, 80));
  }
  return { lines, points };
}

export function networkCensus(lines, points) {
  const census = {};
  for (const t of NETWORK_TYPES) census[t] = { lines: 0, points: 0 };
  for (const l of lines) if (census[l.t]) census[l.t].lines++;
  for (const p of points) if (census[p.t]) census[p.t].points++;
  return census;
}

// Rest shrines (Dec 17 2026). The old bell-wire poles and their wires
// are gone from the walk; their sites along the streets become
// wayside shrines where a traveller rests and the road remembers
// them. One about every 240 m along the old pole runs, nearest the
// arrival first, and always one within reach of the arrival.
export function placeShrines(points, spawn, { spacing = 240, cap = 60 } = {}) {
  const sx = spawn.x, sy = spawn.y;
  const sites = points.filter(p => p.t === 'power' && (p.k === 'pole' || !p.k))
    .map(p => ({ p: p.p, d: Math.hypot(p.p[0] - sx, p.p[1] - sy) }))
    .sort((a, b) => a.d - b.d);
  const out = [];
  for (const s of sites) {
    if (out.length >= cap) break;
    if (out.every(q => Math.hypot(q.p[0] - s.p[0], q.p[1] - s.p[1]) >= spacing))
      out.push({ t: 'rest', k: 'shrine', p: s.p });
  }
  if (!out.some(q => Math.hypot(q.p[0] - sx, q.p[1] - sy) < 120))
    out.unshift({ t: 'rest', k: 'shrine', p: [sx + 14, sy + 6] });
  out.forEach((q, i) => { q.id = 'shrine-' + i; });
  return out;
}

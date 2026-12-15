// Surface catalogue for the walkable world: which PBR texture set
// each kind of ground/wall/roof/road wears, how large one tile is in
// metres, and the flat colour that stands in until (or unless) the
// texture arrives. Pure data + pure functions — no THREE, no DOM —
// so node tests can pin the UV/splat/selection maths directly.
//
// Textures live in their own funnel repo and are fetched at runtime:
//   https://gostrogis.github.io/HOLLOW-MARCH-TEXTURES/tex/<name>_<map>.webp
//   maps: diff / nor / rough / ao
//   index.json at the funnel root carries tilingMetres per surface.
// Accent surfaces ship diffuse only and borrow normal/rough/ao from
// their base surface. Everything here is a fallback default: if the
// funnel is unreachable the world renders in vertex colour exactly
// as it did before textures existed.

export const TEX_BASE = 'https://gostrogis.github.io/HOLLOW-MARCH-TEXTURES/';

// tiling = metres covered by one texture tile (fallback until
// index.json answers). rough = roughness when no rough map loads.
// fallback = material colour multiplied by the light vertex tint
// while untextured; chosen so fallback x tint lands near the tones
// the flat-colour world used. metal = metalness (kept low: there is
// no environment map yet, so high metalness would just go black).
export const SURFACES = {
  grass:         { tiling: 6, rough: 1.0,  fallback: 0x5c6644 },
  forest_floor:  { tiling: 5, rough: 1.0,  fallback: 0x33482e },
  dirt:          { tiling: 4, rough: 1.0,  fallback: 0x8a7355 },
  mud:           { tiling: 4, rough: 0.85, fallback: 0x5e4c38 },
  // Wet wheel ruts / puddles: mud diffuse borrowed, near-gloss
  // roughness so standing water catches the sky. Diffuse mean
  // measured pale tan (118,98,72) — builders tint it right down.
  wet_rut:       { tiling: 4, rough: 0.16, fallback: 0x2e241a,
                   base: 'mud', diffBase: true, env: 1.0 },
  rock:          { tiling: 8.5, rough: 0.92, fallback: 0x6e6257 },
  cliff_rock:    { tiling: 10, rough: 0.95, fallback: 0x655a4e },
  snow:          { tiling: 8, rough: 0.55, fallback: 0xe6e0d2 },
  sand:          { tiling: 5, rough: 1.0,  fallback: 0x9a8663 },
  gravel_road:   { tiling: 4, rough: 1.0,  fallback: 0x97855f },
  cobble:        { tiling: 4, rough: 0.9,  fallback: 0x84735c },
  worn_stone:    { tiling: 4, rough: 0.85, fallback: 0x77685a },
  timber_planks: { tiling: 3, rough: 0.9,  fallback: 0x8a6a4a },
  timber_beam:   { tiling: 2, rough: 0.92, fallback: 0x5a4632 },
  plaster:       { tiling: 3, rough: 0.95, fallback: 0xa8895e },
  brick:         { tiling: 3, rough: 0.92, fallback: 0x8a5a44 },
  stone_wall:    { tiling: 4, rough: 0.95, fallback: 0x86755c },
  concrete:      { tiling: 4, rough: 0.9,  fallback: 0x8d8a82 },
  metal_siding:  { tiling: 3, rough: 0.55, fallback: 0x7a8288, metal: 0.12 },
  rust_metal:    { tiling: 3, rough: 0.8,  fallback: 0x7a4c34, metal: 0.1 },
  // Roof tiles are sized so courses read at street distance:
  // shingle ~47 cm courses, thatch ~73 cm, tin seams ~45 cm.
  roof_shingle:  { tiling: 5.2, rough: 0.95, fallback: 0x4a3826 },
  roof_tin:      { tiling: 3.6, rough: 0.5,  fallback: 0x707a7c, metal: 0.15 },
  bark:          { tiling: 2, rough: 1.0,  fallback: 0x4a3826 },
  thatch:        { tiling: 4.4, rough: 1.0,  fallback: 0xa08a5a },
  moss_stone:    { tiling: 4, rough: 0.98, fallback: 0x5e6a4e },
  // Accents: diffuse only, nor/rough/ao borrowed from base.
  ember_brick:       { tiling: 3, rough: 0.92, fallback: 0x9a5a34, base: 'brick' },
  slate_blue_plaster:{ tiling: 3, rough: 0.95, fallback: 0x94b4d0, base: 'plaster' },
  moss_timber:       { tiling: 3, rough: 0.95, fallback: 0x4e6e42, base: 'timber_planks' },
  salt_white_stone:  { tiling: 4, rough: 0.9,  fallback: 0xd8d2c4, base: 'stone_wall' },
  kiln_black_brick:  { tiling: 3, rough: 0.92, fallback: 0x463e3a, base: 'brick' },
  gold_trim_wood:    { tiling: 3, rough: 0.85, fallback: 0x9a7a42, base: 'timber_planks' },
  violet_dark_stone: { tiling: 4, rough: 0.95, fallback: 0x4a4258, base: 'stone_wall' },
  linen_plaster:     { tiling: 3, rough: 0.95, fallback: 0xd8d4c2, base: 'plaster' },
  // Ruin set: the town is not new and must not read new. Full PBR
  // sets in the funnel; tiling here matches the funnel index so
  // baked UVs land right even before index.json answers.
  ruined_stone:        { tiling: 2.2, rough: 0.97, fallback: 0x6a6258 },
  dilapidated_plaster: { tiling: 2.4, rough: 0.97, fallback: 0x9a8a72 },
  spalling_concrete:   { tiling: 2.0, rough: 0.95, fallback: 0x7e7a72 },
  rotting_wood:        { tiling: 2.0, rough: 1.0,  fallback: 0x55432e },
  rust_streak_iron:    { tiling: 1.8, rough: 0.85, fallback: 0x6e4a34, metal: 0.18 },
  ash_dirt:            { tiling: 2.4, rough: 1.0,  fallback: 0x6b655c },
  dead_bark:           { tiling: 1.2, rough: 1.0,  fallback: 0x4e463c },
  broken_roof:         { tiling: 3.2, rough: 0.98, fallback: 0x46382a },
  // Decal: diffuse + roughness only in the funnel; builders lay it
  // as grime patches over lower walls, never as a whole wall.
  grime_mold_decal:    { tiling: 1.6, rough: 1.0,  fallback: 0x3e4638,
                         maps: ['diff', 'rough'] },
  // Demonic cyberpunk kit (Black Signal and kin).
  blackened_metal:     { tiling: 1.6, rough: 0.55, fallback: 0x232028, metal: 0.35 },
  demonic_obsidian:    { tiling: 2.6, rough: 0.4,  fallback: 0x1e1a2c, metal: 0.1 },
  neon_trim:           { tiling: 1.6, rough: 0.4,  fallback: 0x3a2050, metal: 0.1,
                         maps: ['diff', 'nor', 'rough', 'ao', 'emis'],
                         emissive: 0x8a4dff },
  cable_bundle:        { tiling: 0.8, rough: 0.8,  fallback: 0x2a2622 },
  // Rusty ferrous / steampunk kit (Rivet Hospice, Black Kiln Compact).
  heavy_rust:          { tiling: 1.6, rough: 0.95, fallback: 0x74452c, metal: 0.12 },
  tarnished_brass:     { tiling: 1.2, rough: 0.5,  fallback: 0x8a743f, metal: 0.45 },
  riveted_plate:       { tiling: 1.8, rough: 0.8,  fallback: 0x5e564e, metal: 0.25 },
  rusted_pipe:         { tiling: 1.4, rough: 0.9,  fallback: 0x6e4a32, metal: 0.15 },
};

export const clamp01 = v => Math.min(1, Math.max(0, v));
export const smoothstep = (a, b, v) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

// Deterministic 0..1 hash of a world position (building identity).
// Stable across chunks, rebuilds and sessions — a house keeps its
// walls when the chunk streams back in.
export function hash2(x, y, salt = 0) {
  let h = Math.imul(Math.round(x * 8) | 0, 374761393)
        ^ Math.imul(Math.round(y * 8) | 0, 668265263)
        ^ Math.imul(salt | 0, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// Smooth value noise over the world plane, two octaves. Used to
// break forest/grass into patches instead of altitude bands.
export function patchNoise(x, y) {
  const octave = (scale, salt) => {
    const gx = x / scale, gy = y / scale;
    const ix = Math.floor(gx), iy = Math.floor(gy);
    const fx = gx - ix, fy = gy - iy;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = hash2(ix * 13.7, iy * 13.7, salt), b = hash2((ix + 1) * 13.7, iy * 13.7, salt);
    const c = hash2(ix * 13.7, (iy + 1) * 13.7, salt), d = hash2((ix + 1) * 13.7, (iy + 1) * 13.7, salt);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
  // The fine octave is near terrain-vertex scale on purpose: it
  // makes neighbouring vertices disagree, so rock/forest edges
  // break up instead of sweeping in smooth bands.
  return octave(150, 7) * 0.5 + octave(47, 13) * 0.3 + octave(18, 29) * 0.2;
}

// Parse the funnel index.json into { surface: tilingMetres }.
// Tolerates the plausible shapes: {surfaces:{grass:{tilingMetres}}},
// {grass:{tilingMetres}}, {grass:6}, [{name,tilingMetres}].
export function parseTextureIndex(json) {
  const out = {};
  const take = (name, v) => {
    const t = typeof v === 'number' ? v
      : v && (v.tilingMetres ?? v.tiling ?? v.tileMetres);
    if (SURFACES[name] && Number.isFinite(t) && t > 0.25 && t < 200)
      out[name] = t;
  };
  if (Array.isArray(json)) {
    for (const e of json) if (e && e.name) take(e.name, e);
  } else if (json && typeof json === 'object') {
    const root = json.surfaces && typeof json.surfaces === 'object'
      ? json.surfaces : json;
    for (const [name, v] of Object.entries(root)) take(name, v);
  }
  return out;
}

// Faction kits: which surface family a faction's buildings wear.
// Motif text comes from skins.js; the kit decides accent surfaces,
// banner/trim treatment in builders, and prop flavour. Cairnmarket
// itself is cairn stone + penny gold, blending into Penny Ferry
// gold and the Mourners' Yard pale mourning at the edges — the
// territory field carries that blend, kits never hard-cut it.
export function kitForMotif(motif = '') {
  const m = motif.toLowerCase();
  if (/black signal|neon|obsidian|signal theatre|living dark|violet/.test(m))
    return 'demonic-cyberpunk';
  if (/rivet|kiln|chain|smelter|foundry|cinder|ember|slag|anchor|rust/.test(m))
    return 'rusty-ferrous';
  if (/cairn|penny|mourning|ferry/.test(m)) return 'cairn-penny';
  return 'ruined-stone-wood';
}

// Faction accent surface from the skin motif (skins.js). A minority
// of buildings in a themed town wear it; the rest stay in the common
// pool so the accent reads as identity, not uniform.
export function accentForMotif(motif = '') {
  const m = motif.toLowerCase();
  if (/black signal|neon/.test(m)) return 'demonic_obsidian';
  if (/obsidian|violet|living dark/.test(m)) return 'violet_dark_stone';
  if (/rivet|chain yards|smelter/.test(m)) return 'riveted_plate';
  if (/kiln black|cold ash, kiln/.test(m)) return 'kiln_black_brick';
  if (/ember|cinder|foundry|slag/.test(m)) return 'ember_brick';
  if (/anchor|rust, chain/.test(m)) return 'heavy_rust';
  if (/slate blue|soap/.test(m)) return 'slate_blue_plaster';
  if (/moss|root/.test(m)) return 'moss_timber';
  if (/linen|saint white/.test(m)) return 'linen_plaster';
  if (/salt|mirror|white|meridian|noon/.test(m)) return 'salt_white_stone';
  if (/gold|penny|cairn/.test(m)) return 'gold_trim_wood';
  return null;
}

// Decay profile for one building, deterministic from its centre so
// a house keeps its ruin across chunk rebuilds. Despair is the
// baseline, not an event: most of the town is weathered or worse,
// a share is ruined, a smaller share has partly fallen in. The
// profile drives surface choice here and ragged geometry (sag,
// jitter, holes, collapsed ends, rubble) in builders.js.
export function decayProfile(cx, cy) {
  const roll = hash2(cx, cy, 51);
  const level = Math.min(1, 0.30 + Math.pow(roll, 1.1) * 0.85);
  // Physically ordered decay (Gabriel: "The roof is intact, but
  // the stone below is falling apart — illogical"). Roofs fail
  // FIRST and worst: shingles slip, thatch rots, ridges sag and
  // slopes cave long before masonry gives. Walls crumble after,
  // stone last of all. One roll drives both, roof thresholds
  // strictly ahead of wall thresholds, so roofState >= wallState
  // for every building — never an intact roof over ruined stone.
  const roofState = roll > 0.52 ? 'collapsed'
    : roll > 0.16 ? 'ruined'
    : roll > 0.03 ? 'weathered' : 'sound';
  const wallState = roll > 0.88 ? 'collapsed'
    : roll > 0.55 ? 'ruined'
    : roll > 0.20 ? 'weathered' : 'sound';
  const state = wallState;
  return {
    level, state, roofState, wallState,
    roofLevel: Math.min(1, level * 1.3 + 0.18),
    wallLevel: Math.max(0, level - 0.22),
    sag: (roofState === 'sound' ? 0.08 : 0.30 + level * 0.95)
      * (0.6 + hash2(cx, cy, 52) * 0.8),          // metres of ridge dip
    jitter: 0.08 + level * 0.42,                  // ragged-edge metres
    lean: (hash2(cx, cy, 53) - 0.5) * Math.max(0, level - 0.25) * 1.1,
    holeChance: roofState === 'collapsed' ? 0.55
      : roofState === 'ruined' ? 0.34 : roofState === 'weathered' ? 0.14 : 0.02,
    breakAt: 0.35 + hash2(cx, cy, 54) * 0.45,     // collapsed-end position
    breakSide: hash2(cx, cy, 55) < 0.5 ? -1 : 1,
  };
}


// Opening-cone guarantee (spawn audits kept failing on pixels,
// not averages): town-wide decay majority still left the first
// frame to chance — patches on far slopes, a sound roof in the
// middle of the street. The nearest buildings in the spawn cone
// are forced roof-collapsed/ruined, walls at most ruined (stone
// stands, roof is gone — physically ordered), and builders put
// the missing sections on the slope facing spawn. Pure: tests
// pin the cone stats for every region spawn.
export function openingDecay(buildings, spawn, count = 8) {
  const out = new Map();
  if (!spawn) return out;
  const fx = Math.sin(spawn.yaw || 0), fy = Math.cos(spawn.yaw || 0);
  const cone = buildings.map(b => {
    const dx = b.cx - spawn.x, dy = b.cy - spawn.y;
    const d = Math.hypot(dx, dy);
    return { b, d, dot: d ? (dx * fx + dy * fy) / d : 0 };
  }).filter(c => c.d < 110 && c.dot > 0.2)
    .sort((a, b2) => a.d - b2.d).slice(0, count);
  cone.forEach(({ b }, rank) => {
    const base = decayProfile(b.cx, b.cy);
    out.set(b.cx + ',' + b.cy, {
      ...base, forced: true, rank,
      level: 0.92, roofLevel: 1, wallLevel: 0.55,
      roofState: rank < 5 ? 'collapsed' : 'ruined',
      wallState: rank < 2 ? 'ruined' : 'weathered',
      state: rank < 2 ? 'ruined' : 'weathered',
      sag: 0.9 + base.sag, jitter: Math.max(base.jitter, 0.45),
      holeChance: 0.9,
    });
  });
  return out;
}

const WALL_POOL = [ // [surface, cumulative weight]
  ['timber_planks', 0.34], ['plaster', 0.56], ['brick', 0.72],
  ['stone_wall', 0.88], ['moss_stone', 1.0],
];
const BIG_WALL_POOL = [ // warehouses, works, halls
  ['metal_siding', 0.30], ['concrete', 0.58], ['rust_metal', 0.78],
  ['brick', 1.0],
];
// What each common surface becomes as decay takes it.
const RUINED_FORM = {
  timber_planks: 'rotting_wood', plaster: 'dilapidated_plaster',
  brick: 'ruined_stone', stone_wall: 'ruined_stone',
  moss_stone: 'ruined_stone', metal_siding: 'rust_streak_iron',
  concrete: 'spalling_concrete', rust_metal: 'heavy_rust',
  gold_trim_wood: 'rotting_wood', ember_brick: 'kiln_black_brick',
  kiln_black_brick: 'ruined_stone', riveted_plate: 'heavy_rust',
  demonic_obsidian: 'blackened_metal',
};

export function pickWallSurface({ cx, cy, area = 100, height = 6, motif = '', decay: decayIn = null }) {
  const decay = decayIn || decayProfile(cx, cy);
  const accent = accentForMotif(motif);
  let surface;
  if (accent && hash2(cx, cy, 41) < 0.16) surface = accent;
  else {
    const pool = (area > 700 || height > 16) ? BIG_WALL_POOL : WALL_POOL;
    const r = hash2(cx, cy, 42);
    surface = pool[pool.length - 1][0];
    for (const [name, cum] of pool) if (r < cum) { surface = name; break; }
  }
  // Walls crumble after roofs, stone last: masonry surfaces
  // resist the ruined form until wall decay is advanced, while
  // timber/plaster rot early. A wall only reads ruined once
  // its roof is already worse (decayProfile ordering).
  const stone = ['stone_wall', 'brick', 'concrete', 'moss_stone',
    'salt_white_stone', 'violet_dark_stone'].includes(surface);
  let ruinP = decay.wallState === 'collapsed' ? 1.0
    : decay.wallState === 'ruined' ? 0.9
    : decay.wallState === 'weathered' ? 0.62 : 0.18;
  if (stone && decay.wallState !== 'collapsed') ruinP *= 0.45;
  if (RUINED_FORM[surface] && hash2(cx, cy, 56) < ruinP)
    return RUINED_FORM[surface];
  return surface;
}

// Roof surface from the skin's roof colour: pale/grey/blue reads as
// tin, warm straw tones as thatch, the rest shingle. Small roofs
// lean thatch; a hash share keeps a street from going uniform.
// Ruined and collapsed roofs wear broken_roof instead — patched,
// holed, and sagging in the geometry to match.
export function pickRoofSurface({ cx, cy, area = 100, roofHex = 0x4a3826, decay: decayIn = null }) {
  const decay = decayIn || decayProfile(cx, cy);
  const brokenP = decay.roofState === 'collapsed' ? 0.97
    : decay.roofState === 'ruined' ? 0.88
    : decay.roofState === 'weathered' ? 0.58 : 0.10;
  if (hash2(cx, cy, 57) < brokenP) return 'broken_roof';
  const r = ((roofHex >> 16) & 255) / 255, g = ((roofHex >> 8) & 255) / 255,
        b = (roofHex & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  const light = (mx + mn) / 2, sat = mx === mn ? 0 : (mx - mn) / (1 - Math.abs(2 * light - 1) || 1);
  const roll = hash2(cx, cy, 43);
  if (light > 0.68 || (sat < 0.14 && light > 0.34)) return 'roof_tin';
  if (b > r && sat > 0.12) return roll < 0.75 ? 'roof_tin' : 'roof_shingle';
  // Thatch is the minority accent, not the town default: measured
  // on Cairnmarket the old rolls made 126/530 roofs thatch and the
  // street read straw-tan. Shingle majority everywhere.
  if (area < 70 && roll < 0.28) return 'thatch';
  if (r > g && g > b && sat > 0.3 && light > 0.32 && roll < 0.35) return 'thatch';
  return roll < 0.07 ? 'thatch' : 'roof_shingle';
}

const ROAD_SURFACE = {
  motorway: 'worn_stone', trunk: 'worn_stone',
  primary: 'cobble', secondary: 'cobble',
  tertiary: 'mud', residential: 'mud',
  unclassified: 'mud', living_street: 'mud',
  track: 'dirt', path: 'mud',
};
export const roadSurface = cls => ROAD_SURFACE[cls] || 'gravel_road';

// Terrain splat weights [grass, forest_floor, rock, snow] from
// height, slope (radians) and patch noise. Shore sand is blended
// in the shader by height; here the shore is grass-weighted and
// the vertex tint carries the sand colour until textures land.
export function splatWeights(h, slope, waterLevel, patch = 0.5) {
  const rel = h - waterLevel; // bands ride the region's water, not Cairnmarket's metres
  const snowH = smoothstep(480, 740, rel);
  let snow = snowH * (1 - smoothstep(0.85, 1.25, slope) * 0.85);
  // Rock breaks through at ordinary hillside slopes, not just
  // cliff angles. Measured on the Cairnmarket heightfield: the
  // hill east of town runs p50 16°, p90 29° — the old 15-33°
  // ramp left most of it at a fifth rock weight, diluted to a
  // tan-olive wash by grass/forest. Primary ramp is now ~8-22°
  // so a real hillside is mostly scree and outcrop, patch noise
  // keeps the lower edge ragged, and elevation adds bare rock
  // on high ground even where it levels off.
  let rock = smoothstep(0.14, 0.38, slope);
  rock = Math.max(rock, smoothstep(0.09, 0.30, slope) * (0.2 + 0.8 * patch) * 0.75);
  rock = Math.max(rock, smoothstep(160, 460, rel) * 0.6 * (1 - snowH));
  rock *= 1 - snow;
  const band = smoothstep(40, 150, rel) * (1 - smoothstep(280, 440, rel));
  let forest = band * (0.30 + 0.70 * patch) * (1 - rock) * (1 - snow);
  forest *= smoothstep(waterLevel + 1, waterLevel + 6, h);
  let grass = Math.max(0, 1 - forest - rock - snow);
  const sum = grass + forest + rock + snow || 1;
  return [grass / sum, forest / sum, rock / sum, snow / sum];
}

// Light multiplier tint from a linear-space colour: hue preserved,
// brightness normalised toward 1 so it can multiply a diffuse map
// without double-darkening. strength 0 = white, 1 = full hue.
export function tintFromLinear(r, g, b, strength = 0.5) {
  const lum = Math.max(0.02, 0.2126 * r + 0.7152 * g + 0.0722 * b);
  const ch = c => {
    const norm = Math.sqrt(Math.max(0, c) / lum) * 0.95;
    return Math.min(1.35, Math.max(0.45, 1 + (norm - 1) * strength));
  };
  return [ch(r), ch(g), ch(b)];
}

// Wrap a UV coordinate into [0, period) by whole periods. Applied
// per-quad (both ends shifted together) so long roads keep small
// UVs without a seam: period is a whole number of tiles.
export const wrapUv = (v, period) => v - Math.floor(v / period) * period;

// Pitched-roof plan for one footprint: minimum-area oriented box
// (rotating calipers over the convex hull), ridge along the long
// axis. Pure maths so tests can pin it. a/b are coordinates along
// the ridge axis u and across it v (absolute projections, so a
// point rebuilds as u*a + v*b). Flat only where a pitch would
// lie: big industrial footprints, towers, very wide spans, or
// footprints too irregular for a gable to sit on honestly.
export function roofPlan(pts, { area = 0, height = 6 } = {}) {
  const sorted = [...new Map(pts.map(p => [p[0] + ',' + p[1], p])).values()]
    .sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const cross = (o, a, b) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const hull = [];
  for (const pass of [sorted, [...sorted].reverse()]) {
    const start = hull.length;
    for (const p of pass) {
      while (hull.length - start >= 2
          && cross(hull[hull.length - 2], hull[hull.length - 1], p) <= 0)
        hull.pop();
      hull.push(p);
    }
    hull.pop();
  }
  let best = null;
  for (let i = 0; i < hull.length; i++) {
    const p = hull[i], q = hull[(i + 1) % hull.length];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (len < 1e-6) continue;
    const ux = (q[0] - p[0]) / len, uy = (q[1] - p[1]) / len;
    const vx = -uy, vy = ux;
    let aMin = 1e18, aMax = -1e18, bMin = 1e18, bMax = -1e18;
    for (const pt of pts) {
      const a = pt[0] * ux + pt[1] * uy, b = pt[0] * vx + pt[1] * vy;
      if (a < aMin) aMin = a; if (a > aMax) aMax = a;
      if (b < bMin) bMin = b; if (b > bMax) bMax = b;
    }
    const boxArea = (aMax - aMin) * (bMax - bMin);
    if (!best || boxArea < best.boxArea)
      best = { ux, uy, vx, vy, aMin, aMax, bMin, bMax, boxArea };
  }
  if (!best) return { flat: true };
  // Ridge along the long axis: swap axes if the box came out tall.
  if (best.bMax - best.bMin > best.aMax - best.aMin) {
    const { ux, uy, vx, vy, aMin, aMax, bMin, bMax } = best;
    best = { ...best, ux: vx, uy: vy, vx: -ux, vy: -uy,
             aMin: bMin, aMax: bMax, bMin: -aMax, bMax: -aMin };
  }
  const length = best.aMax - best.aMin, width = best.bMax - best.bMin;
  const rect = best.boxArea > 0 ? area / best.boxArea : 0;
  const flat = area > 900 || height > 18 || width > 24
    || rect < 0.65 || length < 3 || width < 2.5;
  // ~40° pitch, clamped so cottages read steep and halls don't
  // grow cathedral roofs.
  const rise = Math.min(5.4, Math.max(1.3, 0.42 * width));
  return { ...best, length, width, rect, flat, rise };
}

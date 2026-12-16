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
  kiln_black_brick:  { tiling: 3, rough: 0.92, fallback: 0x463e3a, base: 'brick', lift: 3.2 },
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
  blackened_metal:     { tiling: 1.6, rough: 0.55, fallback: 0x232028, metal: 0.25, lift: 7.0 },
  demonic_obsidian:    { tiling: 2.6, rough: 0.4,  fallback: 0x1e1a2c, metal: 0.1, lift: 7.0 },
  neon_trim:           { tiling: 1.6, rough: 0.4,  fallback: 0x3a2050, metal: 0.1,
                         maps: ['diff', 'nor', 'rough', 'ao', 'emis'],
                         emissive: 0x8a4dff },
  cable_bundle:        { tiling: 0.8, rough: 0.8,  fallback: 0x2a2622 },
  // Light leaking through a seam: a sealed firedoor's ember edge, the
  // Smothered Kiln's cold listening crack. Untextured, lit from within.
  ember_seam:          { tiling: 1, rough: 0.6, fallback: 0x2a0c06, maps: [],
                         emissive: 0xff4a1a, glow: 2.4 },
  cold_seam:           { tiling: 1, rough: 0.6, fallback: 0x0c1418, maps: [],
                         emissive: 0x9cc8e6, glow: 1.3 },
  // The Black Signal's two ribbons: cyan brings the distant hands in,
  // fuchsia carries the audience's commands back.
  cyan_seam:           { tiling: 1, rough: 0.6, fallback: 0x061418, maps: [],
                         emissive: 0x2ad8e8, glow: 1.8 },
  fuchsia_seam:        { tiling: 1, rough: 0.6, fallback: 0x18060e, maps: [],
                         emissive: 0xff2a8a, glow: 1.8 },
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
  // Rebalanced Dec 2026: 84% broken roofs made every roofline a
  // fail point. Ordering kept (each roof threshold below its wall
  // threshold): roofs collapsed 20%, ruined 25%, weathered 43%,
  // sound 12%.
  // Rot pass: the share of holed roofs is kept (more holes read as a
  // fail point), but almost nothing is sound any more: rot shows on
  // every wall and roof in streaks, moss, rust and sag instead.
  const roofState = roll > 0.80 ? 'collapsed'
    : roll > 0.55 ? 'ruined'
    : roll > 0.04 ? 'weathered' : 'sound';
  const wallState = roll > 0.93 ? 'collapsed'
    : roll > 0.78 ? 'ruined'
    : roll > 0.12 ? 'weathered' : 'sound';
  const state = wallState;
  return {
    level, state, roofState, wallState,
    roofLevel: Math.min(1, level * 1.3 + 0.18),
    wallLevel: Math.max(0, level - 0.22),
    // Roof pass: a gentle bow, not a wave (1.5 m dips read as broken
    // geometry, not as an old roof).
    sag: (roofState === 'sound' ? 0.08 : 0.18 + level * 0.42)
      * (0.6 + hash2(cx, cy, 52) * 0.8),          // metres of ridge dip
    jitter: 0.08 + level * 0.42,                  // ragged-edge metres
    lean: (hash2(cx, cy, 53) - 0.5) * Math.max(0, level - 0.2) * 1.4,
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
export function openingDecay(buildings, spawn, count = 8, heroKey = null) {
  const out = new Map();
  if (!spawn) return out;
  const fx = Math.sin(spawn.yaw || 0), fy = Math.cos(spawn.yaw || 0);
  const cone = buildings.map(b => {
    const dx = b.cx - spawn.x, dy = b.cy - spawn.y;
    const d = Math.hypot(dx, dy);
    return { b, d, dot: d ? (dx * fx + dy * fy) / d : 0 };
  }).filter(c => c.d < 110 && c.dot > 0.2)
    .sort((a, b2) => a.d - b2.d).slice(0, count);
  // The opening-frame hero (openingFrame below) may sit past the
  // nearest eight — its roof must still be collapsed, or the
  // glow in its gap floats on an intact roof.
  if (heroKey && !cone.some(c => c.b.cx + ',' + c.b.cy === heroKey)) {
    const hero = buildings.find(b => b.cx + ',' + b.cy === heroKey);
    if (hero) cone.push({ b: hero, d: 0, dot: 1 });
  }
  cone.forEach(({ b }, rankIn) => {
    const rank = heroKey === b.cx + ',' + b.cy ? 0 : rankIn;
    const base = decayProfile(b.cx, b.cy);
    out.set(b.cx + ',' + b.cy, {
      ...base, forced: true, rank,
      level: 0.92, roofLevel: 1, wallLevel: 0.55,
      roofState: rank < 5 ? 'collapsed' : 'ruined',
      wallState: rank < 2 ? 'ruined' : 'weathered',
      state: rank < 2 ? 'ruined' : 'weathered',
      sag: 0.35 + base.sag, jitter: Math.max(base.jitter, 0.45),
      holeChance: 0.9,
    });
  });
  return out;
}

// ---- Opening frame by construction ----
// Audits kept failing on legibility, not existence: sigils on
// flanking walls outside the narrow portrait frame, smoke
// occluded by roofs or above the top ray, horns edge-on sticks,
// fog with no distant layer to melt. So the first frame is
// composed, not hoped for: pick the building most central in
// the spawn view cone with a wall facing spawn and a clear
// sightline, put a 3-4 m sigil + red glow + curved horns on
// it, a smoke plume dead ahead against the sky, and fog banks
// across the distant street. Pure maths; tests project every
// element through the spawn camera (portrait) and assert it
// lands in frame.
export const SPAWN_CAM = { dist: 10.5, pitch: 0.20, fov: 58, aspect: 886 / 1920 };

// Camera for the opening frame, mirroring main.js third person:
// 10.5 m behind the player, pitch 0.20, looking at a point
// 2.5 m ahead of the player. Coordinates (x east, y north,
// h up) — the pure-maths frame, not THREE's (x, up, -north).
export function spawnCamera(spawn, ground = 0) {
  const yaw = spawn.yaw || 0;
  const fwd = [Math.sin(yaw), Math.cos(yaw)];
  const rgt = [Math.cos(yaw), -Math.sin(yaw)];
  const back = SPAWN_CAM.dist * Math.cos(SPAWN_CAM.pitch);
  const cam = [spawn.x - fwd[0] * back, spawn.y - fwd[1] * back,
               ground + 1.7 + SPAWN_CAM.dist * Math.sin(SPAWN_CAM.pitch)];
  const target = [spawn.x + fwd[0] * 2.5, spawn.y + fwd[1] * 2.5,
                  ground + 1.55];
  let f3 = [target[0] - cam[0], target[1] - cam[1], target[2] - cam[2]];
  const fl = Math.hypot(...f3) || 1; f3 = f3.map(v => v / fl);
  const r3 = [rgt[0], rgt[1], 0];
  // up = (-forward) x right
  const u3 = [-f3[1] * r3[2] + f3[2] * r3[1],
              -f3[2] * r3[0] + f3[0] * r3[2],
              -f3[0] * r3[1] + f3[1] * r3[0]];
  return { cam, target, fwd, rgt, f3, r3, u3, ground };
}

// Project a world point {x, y, h} to portrait NDC (-1..1 in
// frame). depth = metres along the view axis.
export function projectSpawn(point, spawn, ground = 0,
                             aspect = SPAWN_CAM.aspect) {
  const c = spawnCamera(spawn, ground);
  const rel = [point.x - c.cam[0], point.y - c.cam[1],
               point.h - c.cam[2]];
  const depth = rel[0] * c.f3[0] + rel[1] * c.f3[1] + rel[2] * c.f3[2];
  const tanV = Math.tan(SPAWN_CAM.fov * Math.PI / 360);
  const tanH = tanV * aspect;
  return {
    x: depth > 0 ? (rel[0] * c.r3[0] + rel[1] * c.r3[1]) / (depth * tanH) : 99,
    y: depth > 0 ? (rel[0] * c.u3[0] + rel[1] * c.u3[1]
                    + rel[2] * c.u3[2]) / (depth * tanV) : 99,
    depth,
  };
}

const footprintArea = pts => {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return Math.abs(a) / 2;
};

const segHit = (a, b, c, d) => {
  const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]];
  const den = r[0] * s[1] - r[1] * s[0];
  if (Math.abs(den) < 1e-9) return null;
  const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den;
  const u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den;
  return t > 0.02 && t < 0.98 && u >= 0 && u <= 1 ? t : null;
};

// Compose the opening frame for a region spawn. buildings:
// section-1 records {p, cx, cy, height, ground?}. Returns
// hero placement (sigil/glow/horns), smoke emitter, fog banks
// — all with portrait projections attached for tests/audits.
export function openingFrame(buildings, spawn, spawnGround = 0) {
  if (!spawn || !buildings?.length) return null;
  const yaw = spawn.yaw || 0;
  const fwd = [Math.sin(yaw), Math.cos(yaw)];
  const rgt = [Math.cos(yaw), -Math.sin(yaw)];
  const aheadLat = (x, y) => {
    const dx = x - spawn.x, dy = y - spawn.y;
    return [dx * fwd[0] + dy * fwd[1], dx * rgt[0] + dy * rgt[1]];
  };
  const at = (ahead, lat) => ({
    x: spawn.x + fwd[0] * ahead + rgt[0] * lat,
    y: spawn.y + fwd[1] * ahead + rgt[1] * lat,
  });
  const cam = spawnCamera(spawn, spawnGround);
  const heightOf = b => Math.max(b.height || b.h || 0, 3.2);
  const groundOf = b => b.ground ?? spawnGround;

  // Sightline camera -> point blocked by another footprint
  // tall enough to cut the ray?
  // Cone-local buildings for the many occlusion rays below
  // (dense regions carry 100k footprints; rays only ever
  // cross the opening cone).
  const nearBuildings = buildings.filter(b => {
    if (!b.p || b.p.length < 3) return false;
    const [ba, bl] = aheadLat(b.cx, b.cy);
    return ba > -25 && ba < 260 && Math.abs(bl) < 110;
  });
  const occluded = (point, self) => {
    const a = [cam.cam[0], cam.cam[1]];
    for (const b of nearBuildings) {
      if (b === self || !b.p || b.p.length < 3) continue;
      const [ba, bl] = aheadLat(b.cx, b.cy);
      if (ba < -15 || Math.abs(bl) > 70) continue;
      for (let i = 0; i < b.p.length; i++) {
        const t = segHit(a, [point.x, point.y], b.p[i],
                         b.p[(i + 1) % b.p.length]);
        if (t === null) continue;
        const rayH = cam.cam[2] + (point.h - cam.cam[2]) * t;
        if (groundOf(b) + heightOf(b) > rayH + 0.4) return true;
      }
    }
    return false;
  };

  // Strict pass first (central, facing, unoccluded); sparse
  // regions relax rather than opening with no hero at all.
  let best = null;
  for (const pass of [
    { minAhead: 13, maxAhead: 90, angle: 0.36, edge: 5,
      facing: 0.45, projX: 0.82, minH: 4.5 },
    { minAhead: 9, maxAhead: 120, angle: 0.52, edge: 4,
      facing: 0.28, projX: 0.94, minH: 3.6 },
  ]) {
   if (best) break;
   for (const b of buildings) {
    if (!b.p || b.p.length < 3 || heightOf(b) < pass.minH) continue;
    const [ahead, lat] = aheadLat(b.cx, b.cy);
    if (ahead < pass.minAhead || ahead > pass.maxAhead) continue;
    const angle = Math.atan2(Math.abs(lat), ahead);
    if (angle > pass.angle) continue;
    // Wall edges facing spawn (outward normal toward spawn).
    let pts = b.p, signed = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      signed += p[0] * q[1] - q[0] * p[1];
    }
    if (signed < 0) pts = [...pts].reverse();
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      const edge = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (edge < pass.edge) continue;
      const dir = [(q[0] - p[0]) / edge, (q[1] - p[1]) / edge];
      const normal = [dir[1], -dir[0]]; // outward for CCW footprint
      const radius = Math.min(1.9, Math.max(1.5, edge * 0.24),
                              (heightOf(b) - 1.2) / 2);
      // Sigil centre along the edge: as central in frame as the
      // wall allows, keeping the ring on the wall.
      const lo = radius + 0.3, hi = edge - radius - 0.3;
      if (hi < lo) continue;
      let frac = null, fracScore = 1e9;
      for (let s = lo; s <= hi; s += 0.5) {
        const x = p[0] + dir[0] * s, y = p[1] + dir[1] * s;
        const [a2, l2] = aheadLat(x, y);
        if (a2 < 10) continue;
        const sc = Math.abs(Math.atan2(l2, a2)) * 60
          + Math.abs(a2 - 42) * 0.12;
        if (sc < fracScore) { fracScore = sc; frac = s; }
      }
      if (frac === null) continue;
      const sx = p[0] + dir[0] * frac, sy = p[1] + dir[1] * frac;
      const toSpawn = [spawn.x - sx, spawn.y - sy];
      const dl = Math.hypot(...toSpawn) || 1;
      const facing = (normal[0] * toSpawn[0]
                      + normal[1] * toSpawn[1]) / dl;
      if (facing < pass.facing) continue;
      const sigilH = groundOf(b)
        + Math.min(heightOf(b) - radius - 0.5, radius + 2.6);
      const point = { x: sx + normal[0] * 0.35,
                      y: sy + normal[1] * 0.35, h: sigilH };
      const proj = projectSpawn(point, spawn, spawnGround);
      if (Math.abs(proj.x) > pass.projX || proj.y < -0.75 || proj.y > 0.85)
        continue;
      if (occluded(point, b)) continue;
      const score = Math.abs(proj.x) * 3.2 + Math.abs(proj.y - 0.1)
        + Math.abs(ahead - 45) * 0.012 - facing * 0.7
        - Math.min(edge, 14) * 0.03;
      if (!best || score < best.score)
        best = { score, b, pts, edge, dir, normal, frac, radius,
                 point, proj, facing, ahead, lat };
    }
   }
  }

  const frame = { spawn, spawnGround, hero: null,
                  smoke: null, fogBanks: [] };

  if (best) {
    const b = best.b;
    const plan = roofPlan(best.pts,
      { area: footprintArea(best.pts), height: heightOf(b) });
    // Horns silhouetted against sky, centred in frame: search
    // ridge ends across the cone (the hero's own apex can sit
    // at the frame edge when the hero is close). Fall back to
    // the hero ridge / footprint centre.
    let apex = null, apexScore = 1e9;
    for (const hb of buildings) {
      if (!hb.p || hb.p.length < 3 || heightOf(hb) < 4.5) continue;
      const [ha, hl] = aheadLat(hb.cx, hb.cy);
      if (ha < 22 || ha > 85 || Math.abs(Math.atan2(hl, ha)) > 0.34)
        continue;
      let hpts = hb.p, hs = 0;
      for (let i = 0; i < hpts.length; i++) {
        const p = hpts[i], q = hpts[(i + 1) % hpts.length];
        hs += p[0] * q[1] - q[0] * p[1];
      }
      if (hs < 0) hpts = [...hpts].reverse();
      const hplan = roofPlan(hpts, { area: footprintArea(hpts), height: heightOf(hb) });
      if (hplan.flat) continue;
      const bMid = (hplan.bMin + hplan.bMax) / 2;
      for (const a of [hplan.aMin, hplan.aMax]) {
        const cand = {
          x: hplan.ux * a + hplan.vx * bMid,
          y: hplan.uy * a + hplan.vy * bMid,
          h: groundOf(hb) + heightOf(hb) + hplan.rise * 0.55,
          axis: [hplan.ux, hplan.uy], side: [hplan.vx, hplan.vy],
          key: hb.cx + ',' + hb.cy,
        };
        const tip = projectSpawn({ ...cand, h: cand.h + 3.3 },
                                 spawn, spawnGround);
        const base = projectSpawn(cand, spawn, spawnGround);
        // Base AND tips in frame: horns audited as a detached
        // floating V when the ridge sat outside the frame.
        if (Math.abs(tip.x) > 0.50 || tip.y < 0.25 || tip.y > 0.85
            || Math.abs(base.x) > 0.60 || base.y < 0.02
            || base.y > 0.72)
          continue;
        // Tips against sky are what reads; a nearer roof may
        // hide the horn bases and the silhouette still stands.
        if (occluded({ ...cand, h: cand.h + 2.4 }, hb)) continue;
        const sc = Math.abs(tip.x) * 2.4 + Math.abs(tip.y - 0.62)
          + Math.abs(ha - 48) * 0.008;
        if (sc < apexScore) { apexScore = sc; apex = cand; }
      }
    }
    if (!apex && !plan.flat) {
      const bMid = (plan.bMin + plan.bMax) / 2;
      const ends = [plan.aMin, plan.aMax].map(a => ({
        x: plan.ux * a + plan.vx * bMid,
        y: plan.uy * a + plan.vy * bMid,
        h: groundOf(b) + heightOf(b) + plan.rise * 0.55,
        axis: [plan.ux, plan.uy], side: [plan.vx, plan.vy],
        key: b.cx + ',' + b.cy,
      }));
      ends.sort((e1, e2) =>
        Math.abs(projectSpawn(e1, spawn, spawnGround).x)
        - Math.abs(projectSpawn(e2, spawn, spawnGround).x));
      apex = ends[0];
    }
    if (!apex)
      apex = { x: b.cx, y: b.cy, h: groundOf(b) + heightOf(b),
               axis: fwd, side: rgt, key: b.cx + ',' + b.cy };
    // Red glow opening on the same wall, beside the sigil if
    // the wall is wide enough, else below it.
    // Arch must clear the sigil disc and any occluder in
    // frame (audited occluded by sigil/pole): try both sides
    // at growing offsets, ray-check, keep NDC separation.
    let glowPoint = null, glowScore = 1e9;
    for (const side of [1, -1]) for (const extra of [0, 0.8, 1.8, 3.0]) {
      const glowS = best.frac + side * (best.radius + 1.85 + extra);
      if (glowS < 1.6 || glowS > best.edge - 1.6) continue;
      const cand = {
        x: best.point.x + best.dir[0] * (glowS - best.frac),
        y: best.point.y + best.dir[1] * (glowS - best.frac),
        h: groundOf(b) + 1.7,
      };
      const pr = projectSpawn(cand, spawn, spawnGround);
      if (Math.abs(pr.x) > 0.82 || pr.y < -0.75 || pr.y > 0.6) continue;
      if (Math.hypot(pr.x - best.proj.x, pr.y - best.proj.y) < 0.38)
        continue;
      if (occluded({ ...cand, h: cand.h + 1.2 }, b)) continue;
      const sc = Math.abs(pr.x) + extra * 0.05;
      if (sc < glowScore) { glowScore = sc; glowPoint = cand; }
    }
    if (!glowPoint) { // narrow wall: below the sigil, centred
      glowPoint = { x: best.point.x, y: best.point.y,
                    h: groundOf(b) + 1.7 };
    }
    frame.hero = {
      key: b.cx + ',' + b.cy, building: b,
      cx: b.cx, cy: b.cy, ground: groundOf(b),
      height: heightOf(b), ahead: best.ahead, lat: best.lat,
      sigil: { ...best.point, radius: best.radius,
               dir: best.dir, normal: best.normal,
               facing: best.facing, proj: best.proj,
               occluded: false },
      glow: { ...glowPoint, dir: best.dir, normal: best.normal,
              proj: projectSpawn(glowPoint, spawn, spawnGround) },
      horns: { ...apex, span: 6.4, rise: 3.3,
               proj: projectSpawn(
                 { ...apex, h: apex.h + 3.3 }, spawn, spawnGround),
               baseProj: projectSpawn(apex, spawn, spawnGround) },
    };
  }

  // Hero smoke: in the open street BESIDE the hero, column
  // ray-checked clear. The fixed 44 m centreline emitter rose
  // behind the hero building (20 m ahead in Cairnmarket): the
  // lower plume was occluded, only a sky-coloured sliver
  // showed over the roof — audited as faint particles.
  const inFootprint = (x, y) => nearBuildings.some(b => {
    if (!b.p || b.p.length < 3) return false;
    let inside = false;
    for (let i = 0, j = b.p.length - 1; i < b.p.length; j = i++) {
      const [xi, yi] = b.p[i], [xj, yj] = b.p[j];
      if ((yi > y) !== (yj > y)
          && x < (xj - xi) * (y - yi) / (yj - yi) + xi)
        inside = !inside;
    }
    return inside;
  });
  const heroLat = frame.hero ? frame.hero.lat : 0;
  let smokeBest = null;
  for (const ahead of [23, 27, 31, 35, 20, 39]) {
    for (const latAbs of [6, 8, 4.5, 10, 12]) {
      for (const sign of [heroLat > 0 ? -1 : 1, heroLat > 0 ? 1 : -1]) {
        const lat = sign * latAbs;
        const p = at(ahead, lat);
        if (inFootprint(p.x, p.y)) continue;
        const baseH = spawnGround + 6, topH = spawnGround + 27;
        // Whole column clear of every roof between camera and
        // plume — not just the top sliver.
        const column = [6, 10, 14, 18, 22, 26].map(dh =>
          ({ ...p, h: spawnGround + dh }));
        if (column.some(pt => occluded(pt, null))) continue;
        const projBase = projectSpawn({ ...p, h: baseH },
                                      spawn, spawnGround);
        const projTop = projectSpawn({ ...p, h: topH },
                                     spawn, spawnGround);
        // Plume top may leave the frame top — a column rising
        // past the rooflines and out of frame reads fine; the
        // base and mid-column must be in frame and clear.
        const projMid = projectSpawn(
          { ...p, h: spawnGround + 13 }, spawn, spawnGround);
        if (Math.abs(projBase.x) > 0.65 || Math.abs(projMid.x) > 0.70
            || projBase.y < -0.05
            || projBase.y > 0.68 || projMid.y > 0.92
            || projTop.y < 0.70) continue;
        const score = Math.abs(Math.abs(projBase.x) - 0.35) * 2.4
          + Math.abs(ahead - 27) * 0.02
          + (sign * heroLat > 0 ? 0.6 : 0);
        if (!smokeBest || score < smokeBest.score)
          smokeBest = { score, smoke: { ...p, ahead, lat, baseH,
            topH, projBase, projTop, columnClear: true,
            occluded: false } };
      }
    }
  }
  if (!smokeBest) { // sparse fallback: old centreline spot
    const p = at(44, 0.5);
    const baseH = spawnGround + 6, topH = spawnGround + 20;
    smokeBest = { smoke: { ...p, ahead: 44, lat: 0.5, baseH, topH,
      projBase: projectSpawn({ ...p, h: baseH }, spawn, spawnGround),
      projTop: projectSpawn({ ...p, h: topH }, spawn, spawnGround),
      columnClear: false, occluded: true } };
  }
  frame.smoke = smokeBest.smoke;

  // Fog banks across the street gaps the frame actually
  // shows. Banks at 95 m+ behind the hero, coloured like the
  // sky, audited as no fog at all. Nearer banks, paler than
  // sky (builders), each lat searched for the largest
  // unoccluded in-frame portion of the plane.
  frame.fogBanks = [[64, 0.52], [92, 0.64], [128, 0.76]]
    .map(([ahead, opacity]) => {
      const width = ahead * 2.3, height = ahead * 0.44;
      let chosen = null;
      for (const lat of [-9, -5, 0, 5, 9]) {
        const c = at(ahead, lat);
        let visible = 0, total = 0;
        // Sample inside the portrait frustum (lat ~±15 m at
        // 52 m ahead), not across the whole plane width.
        for (const fx of [-0.11, -0.07, -0.03, 0.01, 0.05, 0.09])
          for (const fh of [0.18, 0.38, 0.58]) {
            total++;
            const pt = { x: c.x + rgt[0] * fx * width,
                         y: c.y + rgt[1] * fx * width,
                         h: spawnGround + fh * height };
            const proj = projectSpawn(pt, spawn, spawnGround);
            if (Math.abs(proj.x) > 0.95 || proj.y < -0.25
                || proj.y > 0.95) continue;
            if (!occluded(pt, null)) visible++;
          }
        const visibleFrac = visible / total;
        if (!chosen || visibleFrac > chosen.visibleFrac)
          chosen = { ...c, ahead, lat, width, height, opacity,
                     visibleFrac };
      }
      chosen.proj = projectSpawn(
        { x: chosen.x, y: chosen.y,
          h: spawnGround + height * 0.32 }, spawn, spawnGround);
      return chosen;
    });
  return frame;
}

// Rot pass (Dec 2026, Gabriel: "the world is supposed to be rotting,
// it feels quite medieval"). Plank, render and dressed stone made a
// storybook village. The towns are industrial-era and failing: brick
// and cracked render first, poured concrete and iron cladding in the
// mix, timber and dressed stone the minority.
const WALL_POOL = [ // [surface, cumulative weight]
  ['brick', 0.26], ['dilapidated_plaster', 0.44], ['spalling_concrete', 0.58],
  ['timber_planks', 0.7], ['rust_streak_iron', 0.8], ['stone_wall', 0.9],
  ['moss_stone', 1.0],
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
  demonic_obsidian: 'blackened_metal', linen_plaster: 'dilapidated_plaster',
  salt_white_stone: 'dilapidated_plaster',
};

const FERROUS_BIG_POOL = [['heavy_rust', 0.34], ['riveted_plate', 0.62],
  ['rust_streak_iron', 0.84], ['kiln_black_brick', 1.0]];
// Each faction quarter builds in its own materials, so a street
// says whose ground it is before any banner does. Cumulative pools,
// plus the accent surface used for a minority of houses.
export const FACTION_STYLE = {
  // Kiln Rows: black firebrick rows, riveted shed fronts, ember-brick
  // kiln houses. Round kiln stacks with a live mouth on the roofs.
  cinder_compact: { pool: [['kiln_black_brick', 0.56], ['riveted_plate', 0.8], ['spalling_concrete', 1.0]],
    accent: 'ember_brick', accentP: 0.18, roof: 'kiln_stack',
    growth: { sedge: [[0.56, 0.54, 0.50], [0.66, 0.62, 0.56], [0.46, 0.44, 0.40]],
      mix: [0.30, 0.04, 0.05, 0.03, 0.02], rings: 0.02 } },
  // Rivet Hospice: pale linen-limewashed wards and riveted plate, with
  // brass ridge ventilators drawing the sick-room air.
  brass_ward: { pool: [['linen_plaster', 0.52], ['riveted_plate', 0.82], ['spalling_concrete', 1.0]],
    accent: 'tarnished_brass', accentP: 0.1, roof: 'brass_cupola',
    growth: { sedge: [[0.64, 0.66, 0.42], [0.58, 0.62, 0.38], [0.70, 0.66, 0.46]],
      mix: [0.06, 0.12, 0.05, 0.03, 0.08], rings: 0.02 } },
  // Vigil Dormitory: cold black brick, chimneys stopped with clay
  // domes: the floor they sleep on must never warm.
  cinder_vigil: { pool: [['kiln_black_brick', 0.7], ['spalling_concrete', 1.0]],
    accent: null, accentP: 0, roof: 'clay_cap',
    growth: { sedge: [[0.78, 0.80, 0.80], [0.70, 0.74, 0.76], [0.84, 0.84, 0.82]],
      mix: [0.08, 0.03, 0.06, 0.03, 0.12], rings: 0.02, deadFireweed: true } },
  // The Pit: obsidian and blackened iron, an inverted iron halo hung
  // on every gable with a coal-red ring burning inside it.
  ninth_hour: { pool: [['demonic_obsidian', 0.45], ['blackened_metal', 0.78], ['rust_streak_iron', 1.0]],
    accent: null, accentP: 0, roof: 'inverted_halo',
    growth: { sedge: [[0.46, 0.34, 0.30], [0.38, 0.30, 0.30], [0.54, 0.40, 0.32]],
      mix: [0.04, 0.20, 0.14, 0.14, 0.04], rings: 0.02 } },
  // The Innermost Village: wet timber and violet-dark stone under the
  // princes' wings, pale ribs arched over every ridge and a folded
  // wing with one cold eye on the gable. Rainforest growth: dark
  // sedge, broad dock, bramble and bonecap fungi in the gloom.
  charnel_night: { pool: [['moss_timber', 0.4], ['violet_dark_stone', 0.75], ['rotting_wood', 1.0]],
    accent: 'salt_white_stone', accentP: 0.1, roof: null,
    ridge: ['rib_crest'], gable: ['wing_fold', 'wing_eye'],
    growth: { sedge: [[0.36, 0.44, 0.32], [0.30, 0.40, 0.30], [0.42, 0.46, 0.34]],
      mix: [0.02, 0.22, 0.03, 0.14, 0.2], rings: 0.015 } },
  // Last Bed: linen render gone grey with washing steam, iron-framed
  // wards, a fever pearl on every ridge and a shroud drying on the
  // gable. Spring-fed shore: pale sulphur sedge and pale fungi.
  order_of_the_last_bed: { pool: [['linen_plaster', 0.45], ['dilapidated_plaster', 0.75], ['spalling_concrete', 1.0]],
    accent: 'rust_streak_iron', accentP: 0.12, roof: null,
    ridge: ['pearl_finial', 'pearl_glow'], gable: ['shroud_drape'],
    growth: { sedge: [[0.70, 0.68, 0.48], [0.62, 0.62, 0.46], [0.76, 0.72, 0.54]],
      mix: [0.06, 0.05, 0.04, 0.03, 0.12], rings: 0.02 } },
  // Dunmire Ferry: stilt-house timber gone black with damp, tarred
  // plank and slumped stone, reed sheaves tied over the ridges and a
  // ferry bell on the gable. Blackwater growth: dark rank sedge,
  // dock and bramble thick at the channel edges, pale fungi on rot.
  reed_sisters: { pool: [['rotting_wood', 0.5], ['moss_timber', 0.78], ['ruined_stone', 1.0]],
    accent: 'heavy_rust', accentP: 0.1, roof: null,
    ridge: ['reed_sheaf'], gable: ['ferry_bell', 'ferry_glow'],
    growth: { sedge: [[0.40, 0.44, 0.30], [0.34, 0.40, 0.28], [0.48, 0.48, 0.34]],
      mix: [0.03, 0.18, 0.02, 0.18, 0.14], rings: 0.015 } },
  // Gloamharbor: rust-streaked iron cladding, slumped harbour stone and
  // rotten plank, a cold pilot's lamp on the ridges and fare tags on
  // the gables. Tidal growth: salt-bleached sedge, thistle and dock on
  // the mud berths, little fungus.
  drowned_pilots: { pool: [['rust_streak_iron', 0.4], ['ruined_stone', 0.72], ['rotting_wood', 1.0]],
    accent: 'riveted_plate', accentP: 0.12, roof: null,
    ridge: ['pilot_mast', 'pilot_glow'], gable: ['tag_board'],
    growth: { sedge: [[0.60, 0.62, 0.52], [0.52, 0.56, 0.48], [0.66, 0.66, 0.56]],
      mix: [0.04, 0.12, 0.10, 0.05, 0.04], rings: 0.02 } },
  // Hollow Abbey: mill-age brick and slumped stone, cracked render on
  // the outbuildings, an iron open book on the ridges and the gable
  // shutters closed over the sentence. Hill orchard growth: tall gold
  // sedge, thistle and bramble along the walls, fungus under trees.
  exact_word: { pool: [['brick', 0.45], ['ruined_stone', 0.8], ['dilapidated_plaster', 1.0]],
    accent: 'gold_trim_wood', accentP: 0.06, roof: null,
    ridge: ['clause_book'], gable: ['clause_shutter'],
    growth: { sedge: [[0.66, 0.62, 0.42], [0.58, 0.58, 0.40], [0.72, 0.66, 0.46]],
      mix: [0.08, 0.06, 0.12, 0.12, 0.06], rings: 0.02 } },
  // White Wells: sun-cracked render, slumped stone and spalling
  // concrete gone chalky with salt, a ration cup on the ridges and a
  // pouch of white stones on the gables. Dry pan growth: bleached
  // straw sedge, dead fireweed and thistle, almost no fungus.
  white_wells: { pool: [['dilapidated_plaster', 0.4], ['ruined_stone', 0.7], ['spalling_concrete', 1.0]],
    accent: 'salt_white_stone', accentP: 0.12, roof: null,
    ridge: ['ration_cup'], gable: ['stone_pouch'],
    growth: { sedge: [[0.76, 0.70, 0.52], [0.70, 0.64, 0.48], [0.80, 0.74, 0.58]],
      mix: [0.10, 0.02, 0.16, 0.04, 0.01], rings: 0.025, deadFireweed: true } },
  // Rime Lantern Coast: rotten plank and rust-streaked iron cladding
  // over slumped stone, an iron vane along the lantern line on every
  // ridge and a blue-ice lantern on the gable. Subarctic shore growth:
  // grey frost-bitten sedge, little else, pale fungi in the lee.
  rime_watch: { pool: [['rotting_wood', 0.45], ['rust_streak_iron', 0.72], ['ruined_stone', 1.0]],
    accent: 'riveted_plate', accentP: 0.1, roof: null,
    ridge: ['line_vane'], gable: ['ice_lantern', 'ice_glow'],
    growth: { sedge: [[0.62, 0.66, 0.62], [0.56, 0.60, 0.58], [0.68, 0.70, 0.66]],
      mix: [0.03, 0.03, 0.05, 0.02, 0.08], rings: 0.015 } },
  // Rushlight Fen: stilt timber black with damp, mud-washed render and
  // rotten plank, a smoke hood on the ridges and a lit post slot on the
  // gable. Delta growth: tall reed-green sedge, dock and bramble along
  // the duckboards, little dry ground.
  fen_post: { pool: [['rotting_wood', 0.55], ['moss_timber', 0.8], ['dilapidated_plaster', 1.0]],
    accent: 'tarnished_brass', accentP: 0.05, roof: null,
    ridge: ['smoke_hood'], gable: ['post_slot', 'post_wick'],
    growth: { sedge: [[0.44, 0.50, 0.30], [0.38, 0.46, 0.28], [0.52, 0.54, 0.34]],
      mix: [0.04, 0.16, 0.02, 0.14, 0.08], rings: 0.015 } },
  // Anchor Field: rust-streaked iron, riveted plate and rotten wharf
  // timber, chain on the ridges and an anchor plate on the gables. Silt
  // flats: grey-green sedge, dead fireweed and bonecap, little bloom.
  chain_divers: { pool: [['rust_streak_iron', 0.4], ['rotting_wood', 0.75], ['riveted_plate', 1.0]],
    accent: 'heavy_rust', accentP: 0.12, roof: null,
    ridge: ['chain_drop'], gable: ['anchor_plate'],
    growth: { sedge: [[0.56, 0.58, 0.50], [0.50, 0.54, 0.46], [0.62, 0.60, 0.52]],
      mix: [0.05, 0.08, 0.06, 0.05, 0.10], rings: 0.01, deadFireweed: true } },
  // Cairnmarket: weathered stone and plank with broken roofs, a small
  // cairn on each ridge and a brass penny on each gable. Procession
  // verges: pale trodden sedge, thistle and bonecap, the fireweed dead.
  penny_mourners: { pool: [['ruined_stone', 0.45], ['timber_planks', 0.8], ['dilapidated_plaster', 1.0]],
    accent: 'tarnished_brass', accentP: 0.05, roof: null,
    ridge: ['cairn_stack'], gable: ['penny_disc'],
    growth: { sedge: [[0.64, 0.60, 0.50], [0.58, 0.56, 0.46], [0.70, 0.64, 0.54]],
      mix: [0.05, 0.05, 0.12, 0.05, 0.09], rings: 0.018, deadFireweed: true } },
  // Salt Watch Gate: stone and spalling concrete, a salt cone in a brass
  // dish on each ridge, crossed tasting spoons on each gable. Salt-road
  // verges: bleached sedge, salt-burnt dock, little that flowers.
  bitter_guard: { pool: [['ruined_stone', 0.45], ['spalling_concrete', 0.8], ['dilapidated_plaster', 1.0]],
    accent: 'salt_white_stone', accentP: 0.08, roof: null,
    ridge: ['salt_cone', 'salt_heap'], gable: ['tasting_spoons'],
    growth: { sedge: [[0.70, 0.68, 0.58], [0.64, 0.62, 0.52], [0.74, 0.70, 0.60]],
      mix: [0.03, 0.10, 0.05, 0.03, 0.06], rings: 0.012, deadFireweed: true } },
  // Mirror-Salt Court, the Witnesses' side: salt-white render and stone,
  // a glaring pane on each ridge, an oath mirror on each gable. Salt
  // pan: sparse bleached sedge, almost nothing in flower.
  glass_witnesses: { pool: [['salt_white_stone', 0.4], ['dilapidated_plaster', 0.75], ['ruined_stone', 1.0]],
    accent: 'tarnished_brass', accentP: 0.05, roof: null,
    ridge: ['salt_pane', 'salt_pane_glow'], gable: ['oath_mirror', 'oath_mirror_glow'],
    growth: { sedge: [[0.78, 0.76, 0.66], [0.72, 0.70, 0.62], [0.82, 0.78, 0.68]],
      mix: [0.02, 0.05, 0.04, 0.02, 0.05], rings: 0.008, deadFireweed: true } },
  // Mirror-Salt Theatre, the Signal's side: black metal, obsidian and
  // spalling concrete, a horn mast on each ridge and the two ribbons on
  // each gable. Burnt pan: grey sedge, bramble and bonecap.
  black_signal: { pool: [['blackened_metal', 0.35], ['spalling_concrete', 0.7], ['ruined_stone', 1.0]],
    accent: 'neon_trim', accentP: 0.06, roof: null,
    ridge: ['signal_horn'], gable: ['ribbon_cyan', 'ribbon_fuchsia'],
    growth: { sedge: [[0.52, 0.52, 0.48], [0.46, 0.46, 0.44], [0.58, 0.56, 0.50]],
      mix: [0.02, 0.04, 0.05, 0.10, 0.10], rings: 0.02, deadFireweed: true } },
  // Blind Serai: dry stone and sun-split plank, a hollow gourd hung from
  // each ridge and a pair of smoked lenses on each gable. Playa edge:
  // pale, wiry sedge, thistle and dead fireweed, almost no bloom.
  brine_caravan: { pool: [['ruined_stone', 0.45], ['timber_planks', 0.8], ['dilapidated_plaster', 1.0]],
    accent: 'salt_white_stone', accentP: 0.06, roof: null,
    ridge: ['ridge_gourd'], gable: ['smoked_lenses'],
    growth: { sedge: [[0.74, 0.70, 0.58], [0.68, 0.64, 0.52], [0.78, 0.72, 0.60]],
      mix: [0.02, 0.04, 0.10, 0.03, 0.05], rings: 0.01, deadFireweed: true } },
  // Pale Measure, the Synod's terraces: white stone and bleached render
  // with brass trim, an incomplete halo on each ridge and a smoked-glass
  // disc with its slit of dawn on each gable. Bleached ground: pale
  // sedge, barley gone to seed along the terrace walls.
  lucent_synod: { pool: [['salt_white_stone', 0.5], ['dilapidated_plaster', 0.85], ['worn_stone', 1.0]],
    accent: 'tarnished_brass', accentP: 0.07, roof: null,
    ridge: ['halo_arc'], gable: ['smoked_pane', 'smoked_pane_glass', 'dawn_slit'],
    growth: { sedge: [[0.80, 0.76, 0.60], [0.74, 0.70, 0.56], [0.84, 0.80, 0.64]],
      mix: [0.03, 0.05, 0.04, 0.02, 0.06], rings: 0.01, deadFireweed: false } },
  // Pale Measure, the Weigh House: worn white stone and plaster, a brass
  // balance on each ridge and a stack of standard ounces under each
  // gable. Trodden court ground: short pale sedge, little in flower.
  pale_assize: { pool: [['salt_white_stone', 0.4], ['worn_stone', 0.8], ['dilapidated_plaster', 1.0]],
    accent: 'tarnished_brass', accentP: 0.06, roof: null,
    ridge: ['balance_beam'], gable: ['brass_ounces'],
    growth: { sedge: [[0.76, 0.72, 0.58], [0.70, 0.66, 0.54], [0.80, 0.76, 0.62]],
      mix: [0.02, 0.04, 0.05, 0.02, 0.04], rings: 0.008, deadFireweed: true } },
  // Sluice Chapel: wet stone, riveted plate and moss, a singing pipe on
  // each ridge and a sluice wheel on each gable. Lock banks: rank green
  // sedge and fireweed in the damp, bonecap on the wet stone.
  lock_brethren: { pool: [['ruined_stone', 0.4], ['riveted_plate', 0.65], ['moss_stone', 1.0]],
    accent: 'rust_streak_iron', accentP: 0.07, roof: null,
    ridge: ['ridge_pipe'], gable: ['gate_wheel'],
    growth: { sedge: [[0.46, 0.56, 0.38], [0.40, 0.50, 0.34], [0.52, 0.60, 0.42]],
      mix: [0.05, 0.08, 0.06, 0.04, 0.10], rings: 0.015, deadFireweed: false } },
  // White Meridian: bleached stone, sun-split plaster and grey board, a
  // brass gnomon on each ridge and a dial face on each gable. Dial field:
  // almost bare, a little wiry straw-pale sedge and dead fireweed.
  noon_exiles: { pool: [['salt_white_stone', 0.4], ['dilapidated_plaster', 0.75], ['rotting_wood', 1.0]],
    accent: 'tarnished_brass', accentP: 0.06, roof: null,
    ridge: ['gnomon_blade'], gable: ['dial_face'],
    growth: { sedge: [[0.82, 0.76, 0.58], [0.76, 0.70, 0.52], [0.86, 0.80, 0.62]],
      mix: [0.01, 0.03, 0.06, 0.02, 0.03], rings: 0.006, deadFireweed: true } },
  // Ebb Strand: salt-grey plank and mossed board over rusted pipe, a
  // birth cord hung from each ridge and the second knot on each gable.
  // Shingle shore: grey-green sea sedge, thrift in the cracks.
  tide_mothers: { pool: [['timber_planks', 0.45], ['moss_timber', 0.75], ['rotting_wood', 1.0]],
    accent: 'rusted_pipe', accentP: 0.06, roof: null,
    ridge: ['cord_knot'], gable: ['second_knot'],
    growth: { sedge: [[0.52, 0.58, 0.48], [0.46, 0.52, 0.44], [0.58, 0.62, 0.52]],
      mix: [0.03, 0.06, 0.05, 0.04, 0.06], rings: 0.01, deadFireweed: false } },
  // Far Mile Depot: dressed stone, board and limed plaster, a survey
  // pennant on each ridge and a chalked cross on each gable. Graven
  // March pasture: tussocky sedge, thistle and dead fireweed by the walls.
  unwritten_roads: { pool: [['worn_stone', 0.4], ['timber_planks', 0.7], ['dilapidated_plaster', 1.0]],
    accent: 'salt_white_stone', accentP: 0.06, roof: null,
    ridge: ['survey_flag'], gable: ['chalk_mark'],
    growth: { sedge: [[0.58, 0.60, 0.44], [0.52, 0.54, 0.40], [0.64, 0.64, 0.48]],
      mix: [0.03, 0.05, 0.08, 0.04, 0.06], rings: 0.012, deadFireweed: true } },
  // Ninth Mile Inn: weathered board, limed plaster and road stone, a
  // night key hung from each ridge and an empty cup on each gable.
  // Road verge: dusty sedge, dock and dead fireweed in the ruts.
  mile_widows: { pool: [['timber_planks', 0.45], ['dilapidated_plaster', 0.75], ['worn_stone', 1.0]],
    accent: 'blackened_metal', accentP: 0.06, roof: null,
    ridge: ['key_iron'], gable: ['inn_cup'],
    growth: { sedge: [[0.62, 0.60, 0.46], [0.56, 0.54, 0.42], [0.66, 0.64, 0.50]],
      mix: [0.02, 0.05, 0.07, 0.03, 0.05], rings: 0.01, deadFireweed: true } },
  // Court Common: board, gilt-trimmed wagon timber and old plank, a hoof
  // seal of red wax on each ridge and a coil of hearing rope on each
  // gable. Common grazing: short sedge, clover, thistle by the ruts.
  pelt_court: { pool: [['timber_planks', 0.45], ['gold_trim_wood', 0.65], ['rotting_wood', 1.0]],
    accent: 'ember_brick', accentP: 0.05, roof: null,
    ridge: ['hoof_seal'], gable: ['hearing_rope'],
    growth: { sedge: [[0.50, 0.60, 0.40], [0.44, 0.54, 0.36], [0.56, 0.64, 0.44]],
      mix: [0.04, 0.08, 0.06, 0.03, 0.07], rings: 0.012, deadFireweed: false } },
  // Unclaimed Fields: grey board, sawn plank and battlefield stone, an
  // unsent letter on each ridge and a ring on a hook on each gable.
  // Trampled field: grey-green sedge, dead fireweed, bonecap in the ruts.
  grave_tithe: { pool: [['rotting_wood', 0.4], ['timber_planks', 0.7], ['worn_stone', 1.0]],
    accent: 'linen_plaster', accentP: 0.05, roof: null,
    ridge: ['sealed_letter'], gable: ['ring_hook'],
    growth: { sedge: [[0.50, 0.52, 0.44], [0.44, 0.46, 0.40], [0.56, 0.56, 0.48]],
      mix: [0.02, 0.04, 0.07, 0.08, 0.06], rings: 0.018, deadFireweed: true } },
  // Washhouse Row: soot brick, peeling render and boarded windows, a
  // stove cowl on each ridge and a slate of supper tallies on each
  // gable. Damp yards: dark sedge, bonecap and moss along the drains.
  the_afterward: { pool: [['brick', 0.4], ['dilapidated_plaster', 0.7], ['rotting_wood', 1.0]],
    accent: 'kiln_black_brick', accentP: 0.06, roof: null,
    ridge: ['stove_cowl'], gable: ['tally_slate', 'tally_marks'],
    growth: { sedge: [[0.38, 0.44, 0.32], [0.34, 0.40, 0.30], [0.42, 0.48, 0.36]],
      mix: [0.03, 0.05, 0.05, 0.10, 0.08], rings: 0.02, deadFireweed: false } },
  // Hearthmere's three quarters share the delta's wet brick and timber,
  // told apart by what sits on the ridge and what is nailed to the gable.
  ember_ledger: { pool: [['brick', 0.55], ['dilapidated_plaster', 0.8], ['timber_planks', 1.0]],
    accent: 'ember_brick', accentP: 0.08, roof: null,
    ridge: ['flour_vane'], gable: ['loaf_board', 'palm_print'],
    growth: { sedge: [[0.44, 0.46, 0.34], [0.40, 0.42, 0.30], [0.48, 0.50, 0.38]],
      mix: [0.04, 0.06, 0.05, 0.08, 0.06], rings: 0.02, deadFireweed: false } },
  bell_wardens: { pool: [['worn_stone', 0.45], ['brick', 0.75], ['rotting_wood', 1.0]],
    accent: 'moss_stone', accentP: 0.1, roof: null,
    ridge: ['ridge_bell'], gable: ['rope_coil'],
    growth: { sedge: [[0.36, 0.44, 0.30], [0.32, 0.40, 0.28], [0.40, 0.48, 0.34]],
      mix: [0.05, 0.05, 0.06, 0.10, 0.07], rings: 0.03, deadFireweed: true } },
  league_of_remaining_hands: { pool: [['dilapidated_plaster', 0.5], ['timber_planks', 0.8], ['brick', 1.0]],
    accent: 'kiln_black_brick', accentP: 0.05, roof: null,
    ridge: ['twin_lamp'], gable: ['glove_plate'],
    growth: { sedge: [[0.40, 0.44, 0.32], [0.36, 0.40, 0.30], [0.44, 0.48, 0.36]],
      mix: [0.03, 0.05, 0.05, 0.09, 0.07], rings: 0.02, deadFireweed: false } },
  root_choir: { pool: [['rotting_wood', 0.45], ['moss_stone', 0.75], ['timber_planks', 1.0]],
    accent: 'mud', accentP: 0.08, roof: null,
    ridge: ['ridge_bowl'], gable: ['gable_roots'],
    growth: { sedge: [[0.34, 0.46, 0.30], [0.30, 0.42, 0.26], [0.38, 0.50, 0.32]],
      mix: [0.06, 0.06, 0.07, 0.12, 0.08], rings: 0.04, deadFireweed: false } },
  ash_porters: { pool: [['kiln_black_brick', 0.35], ['brick', 0.7], ['rotting_wood', 1.0]],
    accent: 'ember_brick', accentP: 0.07, roof: null,
    ridge: ['ridge_basket'], gable: ['notch_board'],
    growth: { sedge: [[0.46, 0.46, 0.38], [0.42, 0.42, 0.34], [0.50, 0.50, 0.42]],
      mix: [0.02, 0.04, 0.04, 0.07, 0.05], rings: 0.02, deadFireweed: true } },
};

export function pickWallSurface({ cx, cy, area = 100, height = 6, motif = '', decay: decayIn = null, faction = null }) {
  const decay = decayIn || decayProfile(cx, cy);
  const style = faction ? FACTION_STYLE[faction] : null;
  const accent = style ? style.accent : accentForMotif(motif);
  let surface;
  if (accent && hash2(cx, cy, 41) < (style ? style.accentP : 0.16)) surface = accent;
  else if (style) {
    const r = hash2(cx, cy, 42);
    surface = style.pool[style.pool.length - 1][0];
    for (const [name, cum] of style.pool) if (r < cum) { surface = name; break; }
  } else {
    const big = area > 700 || height > 16;
    // Works sheds in ferrous country are iron, not pale render: a
    // smelter hall in plain concrete read as a blank white cliff.
    const pool = big && kitForMotif(motif) === 'rusty-ferrous' ? FERROUS_BIG_POOL
      : big ? BIG_WALL_POOL : WALL_POOL;
    const r = hash2(cx, cy, 42);
    surface = pool[pool.length - 1][0];
    for (const [name, cum] of pool) if (r < cum) { surface = name; break; }
  }
  // Walls crumble after roofs, stone last: masonry surfaces
  // resist the ruined form until wall decay is advanced, while
  // timber/plaster rot early. A wall only reads ruined once
  // its roof is already worse (decayProfile ordering).
  const stone = ['stone_wall', 'brick', 'concrete', 'moss_stone',
    'salt_white_stone', 'violet_dark_stone', 'kiln_black_brick',
    'demonic_obsidian'].includes(surface);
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
    : decay.roofState === 'weathered' ? 0.22 : 0.03;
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
  // Rot pass: thatch read medieval, so it is rare now, and a third of
  // the warm roofs are corrugated iron gone to rust.
  if (area < 50 && roll < 0.08) return 'thatch';
  return roll < 0.36 ? 'roof_tin' : 'roof_shingle';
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

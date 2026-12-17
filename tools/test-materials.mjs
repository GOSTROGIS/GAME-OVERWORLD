// Node tests for the PBR surface system: catalogue, index parsing,
// surface selection, terrain splat, tint maths, material fallback,
// and builder UV generation on sample data (three/earcut stubbed).
// Run: node tools/test-materials.mjs
import assert from 'node:assert';
import { register } from 'node:module';
register('./test-loader.mjs', import.meta.url);

const S = await import('../js/world/surfaces.js');
const M = await import('../js/world/materials.js');

let n = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); n++; };
const near = (a, b, eps = 1e-6) => Math.abs(a - b) <= eps;

// Catalogue: every named surface present, accents borrow a base
{
  const names = ('grass forest_floor dirt mud rock cliff_rock snow sand '
    + 'gravel_road cobble worn_stone timber_planks timber_beam plaster brick '
    + 'stone_wall concrete metal_siding rust_metal roof_shingle roof_tin bark '
    + 'thatch moss_stone ember_brick slate_blue_plaster moss_timber '
    + 'salt_white_stone kiln_black_brick gold_trim_wood violet_dark_stone '
    + 'linen_plaster ruined_stone dilapidated_plaster spalling_concrete '
    + 'rotting_wood rust_streak_iron ash_dirt dead_bark broken_roof '
    + 'grime_mold_decal blackened_metal demonic_obsidian neon_trim '
    + 'cable_bundle heavy_rust tarnished_brass riveted_plate rusted_pipe').split(' ');
  for (const name of names) {
    const s = S.SURFACES[name];
    ok(s && s.tiling > 0 && s.rough > 0 && s.fallback !== undefined, `surface ${name}`);
    if (s.base) ok(S.SURFACES[s.base] && !S.SURFACES[s.base].base, `${name} base is a full set`);
  }
}

// index.json parsing: all tolerated shapes, junk rejected
{
  ok(S.parseTextureIndex({ surfaces: { grass: { tilingMetres: 7.5 } } }).grass === 7.5, 'nested shape');
  ok(S.parseTextureIndex({ grass: { tilingMetres: 7.5 } }).grass === 7.5, 'flat shape');
  ok(S.parseTextureIndex({ grass: 7.5 }).grass === 7.5, 'bare number');
  ok(S.parseTextureIndex([{ name: 'grass', tilingMetres: 7.5 }]).grass === 7.5, 'array shape');
  const junk = S.parseTextureIndex({ grass: { tilingMetres: -3 }, nope: 5, rock: 'x' });
  ok(!('grass' in junk) && !('nope' in junk) && !('rock' in junk), 'junk rejected');
  ok(Object.keys(S.parseTextureIndex(null)).length === 0, 'null index');
}

// Deterministic hash + patch noise range
{
  ok(S.hash2(120, -40, 1) === S.hash2(120, -40, 1), 'hash stable');
  ok(S.hash2(120, -40, 1) !== S.hash2(121, -40, 1), 'hash varies');
  for (let i = 0; i < 50; i++) {
    const v = S.patchNoise(i * 37.3, i * -91.7);
    ok(v >= 0 && v <= 1, 'patch noise in range');
  }
}

// Accent + wall/roof/road selection
{
  ok(S.accentForMotif('ember ash, slag roofs') === 'ember_brick', 'ember accent');
  ok(S.accentForMotif('slate blue, soap white') === 'slate_blue_plaster', 'slate accent');
  ok(S.accentForMotif('moss, root-dark green') === 'moss_timber', 'moss accent');
  ok(S.accentForMotif('living dark, violet') === 'violet_dark_stone', 'violet accent');
  ok(S.accentForMotif('last bed linen, saint white') === 'linen_plaster', 'linen accent');
  ok(S.accentForMotif('cold ash, kiln black') === 'kiln_black_brick', 'kiln accent');
  ok(S.accentForMotif('cairn stone, penny gold') === 'gold_trim_wood', 'gold accent');
  ok(S.accentForMotif('dun mire, ferry grey') === null, 'no accent');
  // accent is a minority; common pool otherwise; stable per building
  let accents = 0; const seen = new Set();
  for (let i = 0; i < 400; i++) {
    const w = S.pickWallSurface({ cx: i * 13.1, cy: i * -7.7, motif: 'ember ash' });
    if (w === 'ember_brick' || w === 'kiln_black_brick') accents++;
    seen.add(w);
    ok(w === S.pickWallSurface({ cx: i * 13.1, cy: i * -7.7, motif: 'ember ash' }), 'wall pick stable');
  }
  ok(accents > 20 && accents < 120, `accent minority (${accents}/400)`);
  ok(seen.size >= 4, 'wall pool variety');
  const big = new Set();
  for (let i = 0; i < 200; i++)
    big.add(S.pickWallSurface({ cx: i * 31, cy: i * 17, area: 2000, height: 8 }));
  ok([...big].every(w => ['metal_siding', 'concrete', 'rust_metal', 'brick', 'rust_streak_iron', 'spalling_concrete', 'heavy_rust', 'ruined_stone'].includes(w)),
    'big buildings wear works materials');
  {
    // pale roofs read tin when the roof has not failed yet;
    // roofs fail first, so most pale roofs are broken_roof now
    let tin = 0, broken = 0;
    for (let i = 0; i < 400; i++) {
      const r = S.pickRoofSurface({ cx: i * 19.1, cy: i * -23.7, roofHex: 0xe8ece0 });
      if (r === 'roof_tin') tin++;
      if (r === 'broken_roof') broken++;
    }
    ok(tin > 10, `pale roof tin exists (${tin}/400)`);
    // Rebalanced Dec 2026: intact roofs are the majority now.
    ok(broken > 100 && tin > broken * 0.8, `pale roofs mix tin and broken (${broken} vs ${tin})`);
  }
  ok(['roof_shingle', 'thatch', 'broken_roof'].includes(
    S.pickRoofSurface({ cx: 5, cy: 5, roofHex: 0x4a3826 })), 'dark roof shingle/thatch');
  // kits: Black Signal demonic, Rivet/Kiln rusty ferrous, Cairnmarket penny
  ok(S.kitForMotif('black signal, neon') === 'demonic-cyberpunk', 'black signal kit');
  ok(S.accentForMotif('black signal, neon') === 'demonic_obsidian', 'black signal accent');
  ok(S.kitForMotif('rivet hospice') === 'rusty-ferrous', 'rivet kit');
  ok(S.accentForMotif('rivet hospice') === 'riveted_plate', 'rivet accent');
  ok(S.kitForMotif('cold ash, kiln black') === 'rusty-ferrous', 'kiln kit');
  ok(S.kitForMotif('cairn stone, penny gold') === 'cairn-penny', 'cairnmarket kit');
  ok(S.accentForMotif('penny ferry') === 'gold_trim_wood', 'penny ferry accent');
  // decay: deterministic, despair-weighted, never uniform
  {
    const states = {};
    for (let i = 0; i < 530; i++) {
      const d = S.decayProfile(i * 17.3, i * -11.1);
      states[d.state] = (states[d.state] || 0) + 1;
      ok(d.level >= 0.12 && d.level <= 1 && d.sag > 0 && d.jitter > 0, 'decay ranges');
      ok(d.state === S.decayProfile(i * 17.3, i * -11.1).state, 'decay stable');
    }
    // Rebalanced Dec 2026: broken roofs a minority, walls still worse
    // than sound on the whole.
    ok(states.collapsed > 15 && states.collapsed < 70, `collapsed share ${states.collapsed}`);
    ok(states.ruined > 50 && states.sound < 200, 'weathered majority, ruin common, sound uncommon');
    let broken = 0, ruinedWalls = 0;
    for (let i = 0; i < 530; i++) {
      if (S.pickRoofSurface({ cx: i * 17.3, cy: i * -11.1, area: 100, roofHex: 0x4a3826 }) === 'broken_roof') broken++;
      const w = S.pickWallSurface({ cx: i * 17.3, cy: i * -11.1, motif: 'cairn stone, penny gold' });
      if (['rotting_wood', 'dilapidated_plaster', 'ruined_stone'].includes(w)) ruinedWalls++;
    }
    ok(broken > 160 && broken < 320, `broken roofs a large minority ${broken}/530`);
    ok(ruinedWalls > 140 && ruinedWalls < broken, `walls crumble after roofs ${ruinedWalls}/530`);
  }
  // opening cone: nearest spawn buildings forced roof-gone,
  // walls at most ruined — first frame, not town average
  {
    const fs = await import('node:fs');
    const skel = JSON.parse(fs.readFileSync(
      new URL('../data/regions/cairnmarket-skeleton.json', import.meta.url)));
    const cent = p => [p.reduce((s, q) => s + q[0], 0) / p.length,
                       p.reduce((s, q) => s + q[1], 0) / p.length];
    const bs = skel.buildings.map(b => { const [cx, cy] = cent(b.p);
      return { ...b, cx, cy }; });
    const forced = S.openingDecay(bs, { x: -227, y: 68, yaw: 0.15 });
    ok(forced.size === 8, `opening cone forced 8, got ${forced.size}`);
    for (const d of forced.values()) {
      ok(d.roofState === 'collapsed' || d.roofState === 'ruined',
        'opening roof collapsed/ruined');
      ok(d.wallState !== 'collapsed', 'opening wall not collapsed (stone stands)');
      // Roof pass (Dec 2026): opening sag is a visible bow, not a 1 m wave.
      ok(d.forced && d.sag > 0.35 && d.sag < 1.0, 'opening sag visible but not a wave');
    }
    const collapsed = [...forced.values()]
      .filter(d => d.roofState === 'collapsed').length;
    ok(collapsed >= 5, `opening collapsed roofs ${collapsed}/8`);
  }
  ok(S.roadSurface('primary') === 'cobble' && S.roadSurface('residential') === 'mud'
    && S.roadSurface('track') === 'dirt' && S.roadSurface('path') === 'mud'
    && S.roadSurface('motorway') === 'worn_stone' && S.roadSurface('???') === 'gravel_road',
    'road surfaces by class');
}

// Splat weights: normalised, altitude/slope behaviour
{
  const cases = [
    [320, 0.05], [500, 0.1], [700, 0.9], [1000, 0.1], [1000, 1.2], [319, 0],
  ];
  for (const [h, slope] of cases) {
    const w = S.splatWeights(h, slope, 319.4, 0.6);
    ok(near(w.reduce((a, b) => a + b, 0), 1, 1e-9), `splat sums to 1 at h=${h}`);
    ok(w.every(v => v >= 0 && v <= 1), 'splat in range');
  }
  ok(S.splatWeights(340, 0.05, 319.4)[0] > 0.8, 'low flat is grass');
  ok(S.splatWeights(520, 0.05, 319.4, 0.9)[1] > 0.5, 'mid patchy is forest floor');
  ok(S.splatWeights(600, 1.0, 319.4)[2] > 0.8, 'steep is rock');
  ok(S.splatWeights(1050, 0.1, 319.4)[3] > 0.8, 'high flat is snow');
  ok(S.splatWeights(1050, 1.3, 319.4)[2] > S.splatWeights(1050, 1.3, 319.4)[3],
    'steep summit sheds snow to rock');
  ok(S.splatWeights(319.4, 0.05, 319.4)[1] < 0.05, 'no forest floor in the river');
}

// Tint maths: hue kept, brightness normalised, bounded
{
  const [r, g, b] = S.tintFromLinear(0.30, 0.10, 0.04, 0.6); // warm brown
  ok(r > g && g > b, 'tint keeps hue order');
  ok([r, g, b].every(v => v >= 0.45 && v <= 1.35), 'tint bounded');
  const grey = S.tintFromLinear(0.2, 0.2, 0.2, 0.9);
  ok(grey.every(v => near(v, 0.955, 0.01)), 'grey tint ~neutral');
  ok(S.wrapUv(70, 64) === 6 && S.wrapUv(-2, 64) === 62, 'uv wrap');
}

// Materials: shared, fallback colour until a map loads; in node
// there is no document, so every load fails soft and nothing throws
{
  const a = M.surfaceMaterial('timber_planks');
  ok(a === M.surfaceMaterial('timber_planks'), 'surface material shared');
  ok(a !== M.surfaceMaterial('timber_planks', { vertexColors: false }), 'variant separate');
  ok(a.vertexColors === true && !a.map, 'starts untextured (vertex-colour fallback)');
  ok(a.color.getHex() === S.SURFACES.timber_planks.fallback, 'fallback tone set');
  const accent = M.surfaceMaterial('ember_brick');
  ok(accent && !accent.map, 'accent material builds');
  const terrain = M.terrainMaterial(319.4);
  ok(terrain === M.terrainMaterial(319.4), 'terrain material shared');
  ok(typeof terrain.onBeforeCompile === 'function', 'terrain splat shader wired');
  // run the shader injection against representative chunk source
  const shader = {
    uniforms: {},
    vertexShader: 'void main(){\n#include <uv_vertex>\n#include <begin_vertex>\n}',
    fragmentShader: [
      '#include <map_fragment>', '#include <color_fragment>',
      '#include <roughnessmap_fragment>', '#include <normal_fragment_maps>',
    ].join('\n'),
  };
  terrain.onBeforeCompile(shader);
  ok(shader.vertexShader.includes('aSplat') && shader.vertexShader.includes('vGroundUv = uv'),
    'vertex injection');
  ok(shader.fragmentShader.includes('uGrassDiff') && shader.fragmentShader.includes('hmSandW'),
    'fragment splat injection');
  ok(shader.fragmentShader.includes('hmFallback = vColor'),
    'untextured layers fall back to vertex colour, not white');
  ok(!shader.fragmentShader.includes('#include <color_fragment>'),
    'vertex colour handled once, in the splat blend');
  ok(shader.uniforms.uTiling.value.x === S.SURFACES.grass.tiling, 'tiling uniform seeded');
  // hillside: splat sharpened + rock macro breakup, or the east
  // hill mips to a smooth olive-tan mean-colour wash from town
  ok(shader.fragmentShader.includes('pow(hmW, vec4(2.2))'), 'splat blend sharpened');
  ok(shader.fragmentShader.includes('(vSplat.z - 0.60) * 0.50')
     && shader.fragmentShader.includes('hmForestShare'),
    'rock drive centred (not saturated), grass redistributed');
  // Blended edges (Dec 2026): height-blended, derivative-widened
  // transitions. No hard step() and no Worley cell hash may return,
  // they rendered as jagged one-pixel edges.
  ok(shader.fragmentShader.includes('fwidth(hmRockH)')
     && shader.fragmentShader.includes('fwidth(hmDeadD)'), 'terrain edges widen with fwidth');
  ok(!/[^h]step\(/.test(shader.fragmentShader.replace(/smoothstep\(/g, '')),
    'no hard step() edges in the terrain shader');
  ok(!shader.fragmentShader.includes('hmCellHash(vGroundUv'), 'no Worley cell edges in patch mask');
  ok(shader.fragmentShader.includes('hmPatch') && shader.fragmentShader.includes('hmStrata'),
    'rock patch + strata breakup in shader');
  ok(shader.fragmentShader.includes('hmRockMacro'), 'rock macro breakup in shader');
  ok(S.SURFACES.rock.tiling >= 8 && S.SURFACES.roof_shingle.tiling >= 5
     && S.SURFACES.thatch.tiling >= 4 && S.SURFACES.roof_tin.tiling >= 3.5,
    'roof/rock tiles sized to read at distance');
  const water = M.waterMaterial();
  ok(water.transparent && water.uniforms.uTime && water.uniforms.uHeight, 'water material');
  M.updateWater(10); // no ground baked yet: must not throw
  ok(water.uniforms.uTime.value === 10, 'water clock advances');
  // shoreline blends: alpha comes from depth, zero at the waterline
  ok(/alpha = mix\(0\.0, [0-9.]+, smoothstep\(0\.0/.test(water.fragmentShader), 'shore alpha fades to zero');
  M.setWaterGround((x, y) => 100 + x * 0.01, { x0: 0, y0: 0, x1: 100, y1: 100 }, 100.5, 9);
  ok(water.uniforms.uHasHeight.value === 1 && water.uniforms.uHRes.value === 9, 'ground baked for depth');
  const status = M.textureStatus();
  ok(status.failed.length > 0 && status.loaded.length === 0,
    'headless loads fail soft, remembered once');
  const init = await M.initTextures(); // funnel may or may not answer
  ok(init && typeof init.indexLoaded === 'boolean', 'init never rejects');
}


// Builders on sample data: UV generation, bucketing, splat attrs
{
  const B = await import('../js/world/builders.js');
  const THREE = await import('three');
  const skin = { ground: 0x5e5546, roof: [0x4a3826, 0x5c4630], tree: 0x33422c,
                 accent: 0xd8b36a, motif: 'cairn stone, penny gold' };
  const ctx = {
    heightAt: (x, y) => 320 + Math.max(0, x) * 0.4 + Math.max(0, y) * 0.1,
    waterLevel: 319.4,
    territory: {
      groundAt: (x, y, out) => out.setHex(skin.ground),
      treeAt: (x, y, out) => out.setHex(skin.tree),
      dominantAt: () => skin,
    },
  };
  // terrain: uv = world metres, splat normalised, tint present
  const terr = B.buildTerrain(ctx, { x0: -100, x1: 900, y0: -100, y1: 900 }, 21);
  const tg = terr.geometry;
  ok(tg.attributes.uv.count === 441 && tg.attributes.aSplat.count === 441
     && tg.attributes.aTint.count === 441, 'terrain attrs sized');
  ok(tg.attributes.uv.array[0] === -100 && tg.attributes.uv.array[1] === 900,
     'terrain uv is world metres (x, y-north)');
  for (let i = 0; i < 441; i += 40) {
    const w = tg.attributes.aSplat.array.slice(i * 4, i * 4 + 4);
    ok(near(w[0] + w[1] + w[2] + w[3], 1, 1e-5), 'terrain splat normalised');
  }
  ok(terr.material === M.terrainMaterial(319.4), 'terrain uses splat material');
  // buildings: bucketed by surface, wall uv perimeter x height
  const houses = [];
  for (let i = 0; i < 60; i++) {
    const cx = i * 37 % 800, cy = i * 53 % 800;
    houses.push({ p: [[cx, cy], [cx + 12, cy], [cx + 12, cy + 9], [cx, cy + 9]],
      cx: cx + 6, cy: cy + 4.5, height: 6, ground: 325 });
  }
  const town = B.buildBuildings(ctx, houses);
  ok(town.children.length >= 3 && town.children.length <= 44, // rot pass widened the wall pool
     `town bucketed into ${town.children.length} surface meshes, not 60`);
  const townSurfaces = new Set(town.children.map(m => m.userData.surface));
  ok([...townSurfaces].some(x => x.startsWith('grime_mold_decal')),
     'grime patches bucketed');
  ok([...townSurfaces].some(x => x.includes('#rubble') || x.includes('#debris')),
     'rubble/debris bucketed');
  ok([...townSurfaces].some(x => x === 'cloth'), 'banners bucketed');
  ok([...townSurfaces].some(x => x.includes('#underlay')),
     'dark interior under missing roof sections');
  ok([...townSurfaces].some(x => x.includes('#rafter')),
     'exposed rafters across roof gaps');
  // decay physically ordered: roof always at least as bad as walls
  {
    const rank = { sound: 0, weathered: 1, ruined: 2, collapsed: 3 };
    let roofBad = 0, wallBad = 0;
    for (let i = 0; i < 2000; i++) {
      const d = S.decayProfile(i * 13.7, i * -7.3);
      ok(rank[d.roofState] >= rank[d.wallState],
         'roof decay >= wall decay (no intact roof over ruined stone)');
      if (rank[d.roofState] >= 2) roofBad++;
      if (rank[d.wallState] >= 2) wallBad++;
    }
    ok(roofBad > wallBad * 1.8, `roofs fail first (${roofBad} vs ${wallBad})`);
  }
  ok([...townSurfaces].some(x => x.startsWith('glow:')), 'openings bucketed');
  let verts = 0;
  for (const mesh of town.children) {
    const g = mesh.geometry;
    ok(g.attributes.uv.count === g.attributes.position.count, 'building uv per vertex');
    ok(g.attributes.color.count === g.attributes.position.count, 'building tint per vertex');
    ok(mesh.castShadow && mesh.receiveShadow, 'building shadows');
    verts += g.attributes.position.count;
    // tints are light multipliers, never the old dark albedo
    for (const c of g.attributes.color.array) ok(c > 0.03 && c < 1.4, 'tint range (dark interior under holes)');
  }
  // roofs are split into course rows (dark lip tint per row), so
  // vertex count is well above the old single-quad slope
  ok(verts > 60 * (48 + 22), 'course-row roofs + fascia + walls + gables per house');
  // thatch is a minority accent under a dark skin, shingle majority
  let thatch = 0;
  for (let i = 0; i < 530; i++)
    if (S.pickRoofSurface({ cx: i * 17.3, cy: i * -11.1, area: 60 + (i % 5) * 60,
      roofHex: [0x4a3826, 0x5c4630, 0x3e2f20][i % 3] }) === 'thatch') thatch++;
  ok(thatch < 530 * 0.2, `thatch minority (${thatch}/530)`);
  // one house: wall mesh tagged, uv in fallback tiles, gable above eave
  const one = B.buildBuildings(ctx, [houses[0]]);
  const wallMesh = one.children.find(m =>
    ['timber_planks','plaster','brick','stone_wall','moss_stone','rotting_wood',
     'dilapidated_plaster','ruined_stone','gold_trim_wood'].includes(m.userData.surface));
  ok(wallMesh, 'wall mesh present');
  const uv = wallMesh.geometry.attributes.uv.array;
  const us = uv.filter((_, i) => i % 2 === 0);
  const wallV = uv.filter((_, i) => i % 2 === 1);
  ok(Math.max(...us) > 2, 'wall u runs in fallback tiles');
  ok(Math.max(...wallV) > 6 / 4 && Math.max(...wallV) < 9 / 2,
     'gable apex v above eave, near ridge height/tiling');
  // roads: surface buckets, v wrapped at 64 tiles on a long road
  const roads = B.buildRoads(ctx, [
    { c: 'primary', p: [[0, 0], [3000, 0]] },
    { c: 'residential', p: [[0, 50], [400, 50]] },
    { c: 'path', p: [[0, 90], [200, 90]] },
  ]);
  ok(roads.children.length >= 3 && roads.children.length <= 9,
     'roads bucketed by class surface (+ ash drift)');
  ok(roads.children.some(m => m.userData.surface === 'cobble'), 'cobble bucket');
  ok(!roads.children.some(m => m.userData.surface.includes('wet_rut')),
     'no glossy rut strip geometry (audited wet slabs); ruts in tint');
  { // rut tint: darkest road verts well below ribbon mean
    const cols = roads.children.flatMap(m =>
      [...m.geometry.attributes.color.array]);
    const mean = cols.reduce((a, c) => a + c, 0) / cols.length;
    ok(Math.min(...cols) < mean * 0.62,
       `ruts baked dark in tint (min ${Math.min(...cols).toFixed(3)} vs mean ${mean.toFixed(3)})`);
  }
  // roads dark wet mud: every road tint well under pale
  for (const mesh of roads.children)
    for (const c of mesh.geometry.attributes.color.array)
      ok(c < 0.55, 'road tint dark (no pale strips)');
  for (const mesh of roads.children) {
    const v = mesh.geometry.attributes.uv.array.filter((_, i) => i % 2 === 1);
    ok(Math.max(...v) < 76, 'road v wrapped small');
    ok(mesh.receiveShadow && !mesh.castShadow, 'road shadow flags');
  }
  // water + forest + utilities + lanterns build headless
  const water = B.buildWater(ctx, [[[0, 0], [100, 0], [100, 80], [0, 80]]],
    [[[0, 200], [500, 200]]]);
  ok(water.geometry.attributes.uv.count === water.geometry.attributes.position.count,
     'water uv present');
  ok(water.material === M.waterMaterial(), 'water material');
  const forest = B.buildForest(ctx, [{ p: [10, 10], h: 12, ground: 325 },
                                     { p: [30, 10], h: 9, ground: 325 }]);
  ok(forest.children.length >= 2 && forest.children[1].instanceColor, 'forest instanced');
  const util = B.buildUtilities({ ...ctx, wires: true },
    [{ t: 'power', p: [[0, 0], [200, 0]] }],
    [{ t: 'power', p: [0, 0] }, { t: 'telecom', p: [100, 0] }]);
  ok(util.children.length >= 5, 'utilities spans + wire-shrines + mast when wires are asked for');
  // Dec 17 2026: the walk draws no wires, poles or masts by default;
  // rest shrines stand on their sites instead.
  const bare = B.buildUtilities(ctx,
    [{ t: 'power', p: [[0, 0], [200, 0]] }], [{ t: 'power', p: [0, 0] }]);
  ok(!bare || !bare.children.some(c => String(c.userData.surface || '').startsWith('span:')),
     'no overhead wires in the walk');
  const rest = B.buildUtilities(ctx, [], [{ t: 'rest', k: 'shrine', p: [0, 0], id: 'shrine-0' }]);
  ok(rest && rest.children.length >= 5, 'rest shrine: stone, timber, rag, lamp and cap');
  const lamps = B.buildLanterns(ctx, [{ kind: 'trade', p: [5, 5] }]);
  ok(lamps.children.length === 3, 'lantern post, glass globe and iron cage');
  ok(B.buildBuildings(ctx, []) === null && B.buildRoads(ctx, []) === null,
     'empty systems stay null');
  // winding: baked footprints arrive CW and CCW; roof slopes must
  // face up/out, walls outward (black-slab regression), ridge
  // above the eave line. Rubble/underlay/cloth are exempt by tag.
  for (const flip of [false, true]) {
    const rect = [[0, 0], [12, 0], [12, 9], [0, 9]];
    const p = flip ? [...rect].reverse() : rect;
    const g1 = B.buildBuildings(ctx,
      [{ p, cx: 6, cy: 4.5, height: 6, ground: 325 }]);
    let ridgeY = 0;
    for (const mesh of g1.children) {
      const tag = mesh.userData.surface;
      const pos = mesh.geometry.attributes.position.array;
      const nor = mesh.geometry.attributes.normal.array;
      const isRoof = ['roof_shingle', 'thatch', 'broken_roof', 'roof_tin']
        .includes(tag);
      const isWall = ['timber_planks', 'plaster', 'brick', 'stone_wall',
        'moss_stone', 'rotting_wood', 'dilapidated_plaster', 'ruined_stone',
        'gold_trim_wood', 'grime_mold_decal'].includes(tag);
      for (let i = 0; i < nor.length; i += 3) {
        ridgeY = Math.max(ridgeY, pos[i + 1]);
        if (isRoof) {
          ok(nor[i + 1] > -0.05, `roof/fascia normal never down (flip=${flip})`);
          if (nor[i + 1] < 0.1) { // fascia: horizontal, outward
            const dx = pos[i] - 6, dz = pos[i + 2] + 4.5;
            ok(nor[i] * dx + nor[i + 2] * dz > -0.5, `fascia outward (flip=${flip})`);
          }
        } else if (isWall) {
          const dx = pos[i] - 6, dz = pos[i + 2] + 4.5;
          ok(nor[i] * dx + nor[i + 2] * dz > -1.2,
             `wall/gable normal outward (flip=${flip}, ${tag})`);
        }
      }
    }
    ok(ridgeY > 325 + 5.4, `ridge rises near/above data height (flip=${flip})`);
  }
  // roof plan: ridge along long axis, flat for industrial spans
  {
    const plan = S.roofPlan([[0, 0], [20, 0], [20, 8], [0, 8]],
      { area: 160, height: 6 });
    ok(!plan.flat && near(plan.length, 20, 0.01) && near(plan.width, 8, 0.01),
       'roof plan box');
    ok(Math.abs(plan.ux) > 0.99, 'ridge along long axis');
    ok(plan.rise > 3 && plan.rise < 3.8, 'pitch rise ~40 degrees');
    const tall = S.roofPlan([[0, 0], [8, 0], [8, 20], [0, 20]],
      { area: 160, height: 6 });
    ok(Math.abs(tall.uy) > 0.99 && near(tall.length, 20, 0.01),
       'ridge rotates to long axis');
    ok(S.roofPlan([[0, 0], [60, 0], [60, 40], [0, 40]],
      { area: 2400, height: 9 }).flat, 'industrial span stays flat');
    ok(S.roofPlan([[0, 0], [12, 0], [12, 9], [0, 9]],
      { area: 108, height: 20 }).flat, 'tower stays flat');
    const diag = S.roofPlan([[0, 0], [14, 14], [20, 8], [6, -6]],
      { area: 168, height: 6 });
    ok(!diag.flat && diag.length > 18, 'rotated footprint gets a ridge');
  }
  // hillside slope breaks to rock, not a smooth green dome
  ok(S.splatWeights(420, 0.45, 319.4, 0.6)[2] > 0.35, 'hillside is rock-broken');
  // Cairnmarket hill measured p50 16deg / p90 29deg: at 17deg the
  // rock weight must dominate, not wash out under grass/forest
  ok(S.splatWeights(500, 0.30, 319.4, 0.5)[2] > 0.5, '17deg hillside mostly rock');
  ok(S.splatWeights(340, 0.08, 319.4, 0.5)[2] < 0.1, 'gentle ground stays grass');
  ok(S.splatWeights(340, 0.05, 319.4, 0.6)[2] < 0.05, 'flat lowland stays grass');
  // tin roofs: UVs swapped so corrugations/seams run down-slope
  // (texture v spans the ridge length, texture u the slope)
  {
    const tinCtx = { ...ctx, territory: { ...ctx.territory,
      dominantAt: () => ({ ...skin, roof: [0xd8d8d8] }) } };
    const g = B.buildBuildings(tinCtx,
      [{ p: [[82, 39.5], [102, 39.5], [102, 48.5], [82, 48.5]], cx: 92, cy: 44, height: 6, ground: 325 }]);
    const roof = g.children.find(m => m.userData.surface === 'roof_tin');
    const uv = roof.geometry.attributes.uv.array;
    const us = uv.filter((_, i) => i % 2 === 0), vs = uv.filter((_, i) => i % 2 === 1);
    ok(Math.max(...vs) - Math.min(...vs) > Math.max(...us) - Math.min(...us),
      'tin uv swapped: v spans ridge, u spans slope');
  }
}

// Spawn-frame pixel contract (audit: red roof ribbons, no glow,
// no sigils/horns, clear air): emissive unlit double-sided,
// charred underlay, gap lights, horn span, fog at 100-200 m.
{
  const blood = M.glowMaterial('blood');
  // Smouldering, not neon: dim and saturated red.
  ok(blood.color.r > 0.4 && blood.color.g < blood.color.r * 0.25
     && blood.color.b < blood.color.r * 0.25, 'blood glow saturated red, smouldering');
  ok(blood.side === 2 && blood.toneMapped === false,
     'glow double-sided + untonemapped (emissive reads)');
  // Dec 2026: no opaque background haze. Distance reads, the air
  // still closes before the edge of the world.
  ok(M.fogFactorAt(200) < 0.25, `fog at 200 m ${(M.fogFactorAt(200) * 100).toFixed(0)}%`);
  ok(M.fogFactorAt(1000) < 0.7, 'hills at 1 km keep their silhouette');
  ok(M.fogFactorAt(4500) > 0.93, 'air closes before the world edge');
  { // sky pale enough for dark smoke/horns to silhouette
    const c = M.NOXIOUS_AIR.color;
    const lum = (0.2126 * (c >> 16 & 255) + 0.7152 * (c >> 8 & 255)
               + 0.0722 * (c & 255)) / 255;
    ok(lum > 0.55, `locked dusk sky luminance ${lum.toFixed(2)} (pale, holds)`);
  }
  const skin2 = { ground: 0x6a7a52, tree: 0x2e4630, roof: [0x4a3826],
    accent: 0xd8b36a, motif: 'cairn stone, penny gold' };
  const ctx2 = { heightAt: () => 320, waterLevel: 319.4,
    spawn: { x: -25, y: 10, yaw: Math.PI / 2 },
    territory: { groundAt: (x, y, o) => o.setHex(skin2.ground),
      treeAt: (x, y, o) => o.setHex(skin2.tree),
      dominantAt: () => skin2 } };
  const houses2 = [];
  for (let i = 0; i < 10; i++) {
    const cx = i * 22, cy = (i % 3) * 16;
    houses2.push({ p: [[cx, cy], [cx + 12, cy], [cx + 12, cy + 9],
                        [cx, cy + 9]],
      cx: cx + 6, cy: cy + 4.5, height: 6, ground: 325 });
  }
  const B2 = await import('../js/world/builders.js');
  const town2 = B2.buildBuildings(ctx2, houses2);
  const meshes = town2.children.filter(m => m.geometry);
  const under = meshes.find(m => m.userData.surface.includes('#underlay'));
  ok(under, 'charred underlay present');
  for (const c of under.geometry.attributes.color.array)
    ok(c <= 0.06, 'underlay charred near-black, never red ribbon');
  // Dec 2026: no glow planes or red lights inside roof gaps.
  const lights = town2.children.filter(m => !m.geometry);
  ok(lights.length === 0, `no red gap lights (${lights.length})`);
  // Roof pass (Dec 2026): no horn finials, ridge caps and barge
  // boards instead.
  ok(!meshes.some(m => m.userData.surface.includes('#horn')), 'no horn finials on roofs');
  ok(meshes.some(m => m.userData.surface.endsWith('#ridge')), 'ridge caps present');
  ok(meshes.some(m => m.userData.surface === 'timber_beam#barge'), 'barge boards on gables');
}

// Opening frame by construction (audit: sigils/horns/smoke/fog
// existed but not legible in the portrait first frame): hero
// chosen by centrality + wall facing + sightline on the real
// Cairnmarket skeleton, every element projected through the
// spawn camera and asserted inside the portrait frame.
{
  const fs = await import('node:fs');
  const skel = JSON.parse(fs.readFileSync(
    new URL('../data/regions/cairnmarket-skeleton.json', import.meta.url)));
  const cent = p => [p.reduce((s, q) => s + q[0], 0) / p.length,
                     p.reduce((s, q) => s + q[1], 0) / p.length];
  const bs = skel.buildings.map(b => { const [cx, cy] = cent(b.p);
    return { ...b, cx, cy, height: Math.max(b.h || 0, 3.2),
             ground: 319.4 }; });
  const spawn = { x: -227, y: 68, yaw: 0.15 };
  const frame = S.openingFrame(bs, spawn, 319.4);
  ok(frame && frame.hero, 'opening hero chosen');
  const h = frame.hero;
  ok(Math.abs(h.sigil.proj.x) < 0.75 && h.sigil.proj.y > -0.6
     && h.sigil.proj.y < 0.8,
     `sigil in portrait frame ${h.sigil.proj.x.toFixed(2)},${h.sigil.proj.y.toFixed(2)}`);
  ok(h.sigil.radius >= 1.5, `sigil radius ${h.sigil.radius.toFixed(2)} m (3 m+ across)`);
  ok(h.sigil.facing > 0.45, `sigil wall faces spawn ${h.sigil.facing.toFixed(2)}`);
  ok(h.sigil.occluded === false, 'sigil sightline unoccluded');
  ok(Math.abs(h.glow.proj.x) < 0.9 && h.glow.proj.y > -0.7
     && h.glow.proj.y < 0.7,
     `glow in frame ${h.glow.proj.x.toFixed(2)},${h.glow.proj.y.toFixed(2)}`);
  ok(Math.abs(h.horns.proj.x) < 0.85 && h.horns.proj.y > 0.2
     && h.horns.proj.y < 0.95,
     `horn tips in frame ${h.horns.proj.x.toFixed(2)},${h.horns.proj.y.toFixed(2)}`);
  ok(h.horns.span >= 4 && h.horns.rise >= 2, 'horn span/rise silhouette scale');
  // Smoke beside the hero in the open street, whole column
  // ray-checked clear (44 m centreline rose behind the hero
  // building and audited as faint particles).
  ok(frame.smoke.ahead >= 18 && frame.smoke.ahead <= 46
     && Math.abs(frame.smoke.lat) >= 4,
     `hero smoke beside hero ${frame.smoke.ahead} m ahead, lat ${frame.smoke.lat}`);
  ok(frame.smoke.columnClear === true && frame.smoke.occluded === false,
     'smoke column unoccluded base to top');
  ok(Math.abs(frame.smoke.projBase.x) < 0.85
     && frame.smoke.projBase.y > -0.05 && frame.smoke.projBase.y < 0.68,
     `smoke base in frame ${frame.smoke.projBase.x.toFixed(2)},${frame.smoke.projBase.y.toFixed(2)}`);
  ok(Math.abs(frame.smoke.projTop.x) < 0.9
     && frame.smoke.projTop.y > 0.7 && frame.smoke.projTop.y < 2.2,
     `smoke top past rooflines ${frame.smoke.projTop.x.toFixed(2)},${frame.smoke.projTop.y.toFixed(2)}`);
  ok(Math.abs(h.horns.baseProj.x) < 0.85
     && h.horns.baseProj.y > -0.1 && h.horns.baseProj.y < 0.85,
     `horn base on visible ridge ${h.horns.baseProj.x.toFixed(2)},${h.horns.baseProj.y.toFixed(2)} (not floating)`);
  ok(frame.fogBanks.length >= 3
     && frame.fogBanks.every(bk => bk.ahead >= 60),
     'fog banks across the street gaps');
  ok(frame.fogBanks.every(bk => bk.visibleFrac >= 0.15)
     && Math.max(...frame.fogBanks.map(bk => bk.visibleFrac)) >= 0.3,
     `fog banks unoccluded in frame ${frame.fogBanks.map(bk => bk.visibleFrac.toFixed(2)).join('/')}`);
  ok(frame.fogBanks.every(bk => Math.abs(bk.proj.x) < 0.45),
     'fog banks centred in frame');
  // Hero roof forced collapsed even past the nearest eight.
  const forced = S.openingDecay(bs, spawn, 8, h.key);
  ok(forced.get(h.key)?.roofState === 'collapsed',
     'hero roof forced collapsed');
  // Builder renders it headless: sigil ring, horn tubes, fog
  // planes, red lights — real geometry, not tags.
  const B3 = await import('../js/world/builders.js');
  const ctx3 = { heightAt: () => 319.4, waterLevel: 319.4,
                 spawn, frame };
  ctx3.openingHero = true; // staged hero is opt-in after the restraint pass
  const opening = B3.buildOpeningFrame(ctx3);
  ok(opening && opening.children.length >= 4,
     `opening frame built (${opening?.children.length} objects)`);
  const flat = [];
  const walk = o => { flat.push(o); (o.children || []).forEach(walk); };
  walk(opening);
  const sigilMesh = flat.find(m => m.userData.surface === 'glow:blood#herosigil');
  ok(sigilMesh && sigilMesh.geometry.attributes.position.count > 110,
     'hero sigil ring geometry present');
  const hornMesh = flat.find(m => m.userData.surface === 'dead_bark#herohorn');
  ok(hornMesh, 'curved horn tubes present');
  const hp = hornMesh.geometry.attributes.position.array;
  const hx = hp.filter((_, i) => i % 3 === 0);
  const hy2 = hp.filter((_, i) => i % 3 === 1);
  ok(Math.max(...hy2) - Math.min(...hy2) > 1.8,
     `horn tube height ${(Math.max(...hy2) - Math.min(...hy2)).toFixed(2)} m`);
  ok(Math.max(...hx) - Math.min(...hx) > 2,
     'horn tube span in world x');
  // Dec 2026: fog-bank billboards removed (opaque background haze).
  const banks = flat.filter(m => m.userData.surface === 'fogbank');
  ok(banks.length === 0, `no fog-bank billboards (${banks.length})`);
  ok(Math.hypot(h.glow.proj.x - h.sigil.proj.x,
                h.glow.proj.y - h.sigil.proj.y) >= 0.3,
     'glow arch clear of sigil in frame');
  // Arched doorway silhouette, not a rectangle: blood bucket
  // carries ring + arch fans (arc segments), brazier marks
  // the plume source in the street.
  ok(sigilMesh.geometry.attributes.position.count > 190,
     `sigil + glow arch geometry ${sigilMesh.geometry.attributes.position.count} verts`);
  ok(flat.some(m => m.userData.surface === 'brazier')
     && flat.some(m => m.userData.surface === 'glow:brazier'),
     'brazier under hero plume');
  const street = B3.buildSpawnStreet(ctx3);
  ok(street && !street.children.some(m =>
       m.userData.surface.includes('wet_rut')),
     'spawn street: no glossy slab geometry, ruts in mud tint');
  const mainSrc = fs.readFileSync(
    new URL('../js/world/main.js', import.meta.url), 'utf8');
  ok(mainSrc.includes('applyGrade(); // locked dusk, every frame')
     && !/dayCycle|timeOfDay/.test(mainSrc),
     'grade locked every frame, no day cycle');
  ok(mainSrc.includes('renderer.setClearColor(NOXIOUS_AIR.color, 1)')
     && mainSrc.includes('alpha: false'),
     'sky pinned as clear colour + scene background, opaque canvas');
  const walkSrc = fs.readFileSync(
    new URL('../walk.html', import.meta.url), 'utf8');
  ok(walkSrc.includes('background:#b2cc98'),
     'page behind canvas is pale sickly, never black');
  const heroLights = flat.filter(m => m.userData.surface === 'glow:herolight');
  ok(heroLights.length === 2
     && heroLights.every(m => m.intensity >= 35 && m.color.r > 0.9),
     'red spill lights on street');
}

console.log

console.log(`test-materials: ${n} checks passed`);

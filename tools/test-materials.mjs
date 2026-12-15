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
    + 'linen_plaster').split(' ');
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
    if (w === 'ember_brick') accents++;
    seen.add(w);
    ok(w === S.pickWallSurface({ cx: i * 13.1, cy: i * -7.7, motif: 'ember ash' }), 'wall pick stable');
  }
  ok(accents > 20 && accents < 120, `accent minority (${accents}/400)`);
  ok(seen.size >= 4, 'wall pool variety');
  const big = new Set();
  for (let i = 0; i < 200; i++)
    big.add(S.pickWallSurface({ cx: i * 31, cy: i * 17, area: 2000, height: 8 }));
  ok([...big].every(w => ['metal_siding', 'concrete', 'rust_metal', 'brick'].includes(w)),
    'big buildings wear works materials');
  ok(S.pickRoofSurface({ cx: 0, cy: 0, roofHex: 0xe8ece0 }) === 'roof_tin', 'pale roof tin');
  ok(['roof_shingle', 'thatch'].includes(
    S.pickRoofSurface({ cx: 5, cy: 5, roofHex: 0x4a3826 })), 'dark roof shingle/thatch');
  ok(S.roadSurface('primary') === 'cobble' && S.roadSurface('residential') === 'gravel_road'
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
  ok(!shader.fragmentShader.includes('#include <color_fragment>'),
    'vertex colour handled once, in the splat blend');
  ok(shader.uniforms.uTiling.value.x === S.SURFACES.grass.tiling, 'tiling uniform seeded');
  const water = M.waterMaterial();
  ok(water.transparent && water.roughness < 0.3, 'water material');
  M.updateWater(10); // no texture yet: must not throw
  const status = M.textureStatus();
  ok(status.failed.length > 0 && status.loaded.length === 0,
    'headless loads fail soft, remembered once');
  const init = await M.initTextures(); // funnel may or may not answer
  ok(init && typeof init.indexLoaded === 'boolean', 'init never rejects');
}

console.log(`test-materials: ${n} checks passed`);

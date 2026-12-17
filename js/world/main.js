// Cairnmarket, walkable: the first region of the actual world.
// Scene graph (ecs.js) + section systems (builders.js) + chunk
// streaming/LOD + player traversal (player.js) + action input
// (input.js). Architecture and rollout: docs/world-build.md.

import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { World, Entity, Components } from './ecs.js';
import { Input } from './input.js';
import { ColliderField } from './collision.js';
import { MeshSurface, settle, checkPlacements } from './clash.js?v=1';
import { loadRegion, normalizeLayers, REGIONS } from './data.js?v=8';
import * as B from './builders.js?v=75';
import { initTextures, updateWater, textureStatus, flickerGlow,
         NOXIOUS_AIR, syncPointScale, setWaterGround, waterMaterial, pondMaterial } from './materials.js?v=33';
import { buildLife } from './life.js?v=20';
import { buildSky } from './sky.js?v=1';
import { createPost } from './post.js?v=3';
import { buildAmbient } from './ambient.js?v=4';
import { robe, cowl, lantern } from './shapes.js?v=1';
import { buildWayside } from './wayside.js?v=6';
import { planProps, loadProps } from './props.js?v=5';
import { footprint as footprintOf } from './clash.js?v=1';
import { networkCensus } from './networks.js?v=2';
import { Player } from './player.js';
import { territoryField } from '../skins.js?v=2';
import { openingFrame } from './surfaces.js?v=53';
import { buildDetail } from './detail.js?v=11';
import { loadQuarters, buildQuarters } from './quarters.js?v=33';
import { loadActors } from './actors.js?v=1';

const slug = new URLSearchParams(location.search).get('r') || 'cairnmarket';
const $ = id => document.getElementById(id);
const hud = { place: $('place'), prompt: $('prompt'), controls: $('controls'),
              toast: $('toast'), loading: $('loading'), pause: $('pause') };

const TRADE_LINE = {
  inn: 'The inn door is open. Someone is arguing about the river.',
  tavern: 'Warm air, loud tables, a fiddle missing one string.',
  eatery: 'Soup today. Soup tomorrow. The cook makes no promises.',
  bakery: 'Bread at dawn, if the wood holds out.',
  market: 'Stalls, scales, and prices that move when you blink.',
  smith: 'The forge is lit. Iron remembers every hammer.',
  wainwright: 'Wheels, axles, and curses for the road north.',
  healer: 'Clean water, boiled cloth, no questions asked.',
  apothecary: 'Bottles in rows. Half of them are labelled honestly.',
  stable: 'Horses stamp in the dark, waiting on weather.',
  mill: 'The wheel turns whether anyone watches or not.',
  warehouse: 'Crates to the rafters. Everything here is going somewhere.',
  temple: 'Quiet, and the quiet is kept on purpose.',
  mourner: 'Names are read here so they are not lost.',
  scribe: 'Letters written, letters read, secrets priced by weight.',
  guildhall: 'The hall where the town decides what it is.',
  bathhouse: 'Steam, soap, and the best gossip on the river.',
  theatre: 'A stage, a curtain, and a town that loves a story.',
  civic: 'The town keeps its papers here.',
  historic: 'Something happened here. The ground remembers.',
  recreation: 'Grass worn thin by boots and games.',
  other: 'A lit door. Someone works here.',
};
const tradeName = t => (t || 'other').replace(/_/g, ' ')
  .replace(/\b\w/g, c => c.toUpperCase());

async function boot() {
  initTextures(); // index.json tiling; optional, folds in whenever it lands
  const region = await loadRegion(slug);
  const { cfg, sections } = region;
  // Ground truth: the walkable terrain mesh, answered triangle-exact
  // (clash.js). Every placement, the player and building foundations
  // read this, so nothing hovers over or sinks into the drawn ground.
  const R0 = cfg.playRadius;
  const nearBounds = cfg.dense
    ? { x0: cfg.spawn.x - R0, x1: cfg.spawn.x + R0, y0: cfg.spawn.y - R0, y1: cfg.spawn.y + R0 }
    : { x0: -R0, x1: R0, y0: -R0, y1: R0 };
  // Desktop draws the walkable ground at ~12.5 m cells (shorelines
  // and crests follow the land instead of 25 m facets); touch keeps
  // 257. Walk mesh and drawn mesh share one grid, triangle-exact.
  const nearN = (typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches) ? 257 : 513;
  const groundTruth = new MeshSurface(region.heightAt, nearBounds, nearN);
  const heightAt = (x, y) => groundTruth.heightAt(x, y);
  // Water knows its true depth everywhere in the play square.
  setWaterGround(heightAt, { x0: nearBounds.x0 ?? nearBounds.xMin, y0: nearBounds.y0 ?? nearBounds.yMin,
    x1: nearBounds.x1 ?? nearBounds.xMax, y1: nearBounds.y1 ?? nearBounds.yMax }, cfg.waterLevel);
  // Foundations: a building stands on the LOWEST ground under its
  // footprint (walls run down into the slope, never float over it).
  const seatBuilding = b => {
    let lo = heightAt(b.cx, b.cy);
    for (const [x, y] of b.p) lo = Math.min(lo, heightAt(x, y));
    b.ground = Math.max(lo - 0.15, cfg.waterLevel + 0.4);
  };
  for (const b of sections[1]) seatBuilding(b);
  document.title = cfg.title + ' · The Hollow March';
  const pick = $('region-pick');
  for (const r of Object.values(REGIONS)) {
    const o = document.createElement('option');
    o.value = r.slug; o.textContent = r.title;
    if (r.slug === cfg.slug) o.selected = true;
    pick.appendChild(o);
  }
  pick.addEventListener('change', () => {
    location.search = '?r=' + pick.value;
  });
  hud.place.textContent = cfg.title;
  $('tagline').textContent = cfg.tagline;

  // Faction quarters (baked, GIS-anchored). Their landmarks are the
  // territory centres for the faction skins, so the ground, roofs and
  // trees shift toward each faction's palette around its quarter.
  const quartersData = await loadQuarters(cfg.slug);
  const quarterNames = new Set((quartersData?.quarters || []).map(q => q.name));
  const territory = territoryField([
    ...region.settlements.filter(s => !quarterNames.has(s.inworld)),
    ...(quartersData?.quarters || []).map(q => ({ inworld: q.name, name: q.name, x: q.hero.x, y: q.hero.y })),
  ]);
  const ctx = { heightAt, territory, waterLevel: cfg.waterLevel, spawn: cfg.spawn };
  // Whose ground a building stands on: the nearest faction quarter
  // whose reach covers it. Builders dress it in that faction's
  // materials and roof furniture (surfaces.js FACTION_STYLE).
  const factionQuarters = (quartersData?.quarters || []).map(q => ({
    faction: q.faction, x: q.hero.x, y: q.hero.y, reach: (q.radius || 240) * 1.1 }));
  ctx.factionAt = (x, y) => {
    let best = null, bestD = Infinity;
    for (const q of factionQuarters) {
      const d = Math.hypot(x - q.x, y - q.y);
      if (d < q.reach && d < bestD) { best = q.faction; bestD = d; }
    }
    return best;
  };
  // Opening frame composed by construction (surfaces.js):
  // hero sigil/glow/horns, hero smoke, fog banks — placement
  // projected through the spawn camera, not left to chance.
  ctx.frame = openingFrame(sections[1], cfg.spawn,
                           heightAt(cfg.spawn.x, cfg.spawn.y));

  // ---- renderer / scene ----
  const box = $('scene');
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  const touch = matchMedia('(pointer: coarse)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.5 : 1.75));
  renderer.setSize(box.clientWidth, box.clientHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  // PBR surfaces (materials.js): maps attach as they load, vertex
  // colour carries the world until then, and index tiling corrects
  // texture.repeat whenever it arrives — boot never waits on it.
  initTextures({ anisotropy: touch ? 4 : renderer.capabilities.getMaxAnisotropy(),
                 light: touch }); // phone: 512-class payload, stability first
  box.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  // Noxious grade: sickly green-violet air, fog closing sooner,
  // sun dulled to a bruised glow. Despair is the weather here.
  // Sky and fog share one sickly colour (materials.js
  // NOXIOUS_AIR): distance melts into the sky, no seam.
  // Exponential air (materials.js NOXIOUS_AIR): 200 m ~16%, 1 km ~59%;
  // fog banks guarantee a distant layer in the first frame.
  scene.background = new THREE.Color(NOXIOUS_AIR.color);
  scene.fog = new THREE.FogExp2(NOXIOUS_AIR.color, NOXIOUS_AIR.density);
  const camera = new THREE.PerspectiveCamera(58, box.clientWidth / box.clientHeight, 0.1, 30000);
  // Fill light so shadow-side walls read textured, not near-black:
  // bright hemisphere with a warm (not dark-brown) ground bounce,
  // a soft ambient, and an IBL environment the PBR surfaces'
  // envMapIntensity can actually use.
  const hemi = new THREE.HemisphereLight(0xc4d6ae, 0x8a7f66, 1.25);
  const amb = new THREE.AmbientLight(0x7a6a9e, 0.34);
  scene.add(hemi, amb);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const sun = new THREE.DirectionalLight(0xd2e0ae, 1.7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(touch ? 1024 : 2048, touch ? 1024 : 2048);
  Object.assign(sun.shadow.camera,
    { left: -130, right: 130, top: 130, bottom: -130, near: 10, far: 900 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.5; // metre-scale scene, textured walls
  sun.shadow.camera.updateProjectionMatrix();
  scene.add(sun, sun.target);
  const sky = buildSky();
  scene.add(sky.mesh);
  const sunDir = new THREE.Vector3(-260, 380, -170).normalize();
  // GRADE LOCK: sickly pale dusk, permanently. No day cycle.
  // Sky audited muted green at load, near-black by 25 s — so
  // the grade is reasserted every frame; nothing (texture
  // loads, chunk streaming, future systems) can drift it.
  const applyGrade = () => {
    // Sky is BOTH the scene background and the renderer clear
    // colour, reasserted every frame — whichever path the GPU
    // takes, it clears pale sickly green, never black. (The
    // audited black sky was the oversized near-black smoke
    // blanket covering the upper frame; life.js now sizes the
    // plume as a column. This pins the sky itself regardless.)
    scene.background.setHex(NOXIOUS_AIR.color);
    renderer.setClearColor(NOXIOUS_AIR.color, 1);
    scene.fog.color.setHex(NOXIOUS_AIR.color);
    scene.fog.density = NOXIOUS_AIR.density;
    renderer.toneMappingExposure = 1.15;
    hemi.intensity = 1.25; amb.intensity = 0.34;
    sun.intensity = 1.7;
  };
  applyGrade();

  // ---- entity-component world ----
  const world = new World();
  const regionEntity = new Entity('Region:' + cfg.slug, world.root);
  const R = cfg.playRadius;

  // Terrain LODs: near walkable ground + far country under it.
  const hf = region.heightfield;
  const near = B.buildTerrain(ctx, cfg.dense
    ? { x0: cfg.spawn.x - R, x1: cfg.spawn.x + R,
        y0: cfg.spawn.y - R, y1: cfg.spawn.y + R }
    : { x0: -R, x1: R, y0: -R, y1: R }, nearN);
  const far = B.buildTerrain(ctx,
    { x0: hf.xMin, x1: hf.xMax, y0: hf.yMin, y1: hf.yMax }, 129, 2.5, nearBounds);
  scene.add(far, near);
  // Water table: one plane at the river level over the play square.
  // The shader reads the true ground depth, so water appears exactly
  // where the ground is below the river and fades out at the banks.
  {
    const wb = nearBounds;
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(wb.x1 - wb.x0, wb.y1 - wb.y0, 1, 1),
      waterMaterial());
    plane.rotation.x = -Math.PI / 2;
    plane.position.set((wb.x0 + wb.x1) / 2, cfg.waterLevel, -(wb.y0 + wb.y1) / 2);
    plane.renderOrder = 3;
    plane.frustumCulled = false;
    plane.userData.surface = 'water';
    scene.add(plane);
  }
  const spawnStreet = B.buildSpawnStreet(ctx);
  if (spawnStreet) scene.add(spawnStreet);
  const opening = B.buildOpeningFrame(ctx);
  if (opening) scene.add(opening);
  const terrainEntity = new Entity('Terrain', regionEntity);
  terrainEntity.add(Components.renderable(near, Infinity));

  // Collision from every building footprint in the play bounds.
  const colliders = new ColliderField(64);
  const clash = { props: [], quarters: [] };
  for (const b of sections[1]) colliders.add(b.p, b.height, b.ground);

  // Trees block: a trunk collider per tree in the play area (the
  // traveller and the camera no longer pass through trunks).
  for (const t of sections[11]) {
    const r = 0.35, [x, y] = t.p;
    const i = colliders.add([[x - r, y - r], [x + r, y - r], [x + r, y + r], [x - r, y + r]],
      t.h, t.ground ?? heightAt(x, y));
    if (i >= 0) colliders.colliders[i].tag = 'tree';
  }

  // Faction quarters: settled + gated on live ground and colliders
  // before props, so props can never be planted inside a kiln.
  const quarters = buildQuarters(quartersData, { heightAt, colliders,
    waterLevel: cfg.waterLevel, clashReport: clash.quarters });
  scene.add(quarters.group);
  const discovered = new Set();

  // Spawn hooks: places + trades now, civic/historic when layers land.
  // Peoples/forms attach here later (SpawnPoint.occupiedBy).
  const spawns = [];
  const addSpawns = list => {
    for (const s of list) {
      const e = new Entity(`Spawn:${s.kind}:${s.trade || s.name}:${spawns.length}`,
        regionEntity);
      e.transform.position = { x: s.p[0], y: heightAt(s.p[0], s.p[1]), z: -s.p[1] };
      e.add(Components.spawnPoint(s.kind, s.trade || null, cfg.faction));
      if (s.trade) e.add(Components.trade(s.trade));
      if (s.name) e.add(Components.place(s.name));
      spawns.push({ ...s, entity: e });
    }
  };
  addSpawns(sections[10]);

  // The town alive: people at trade doors, smoke, banners,
  // birds, ash. Props stream in lazily from the assets funnel.
  // Workers stand at the front of their stations (front = +depth).
  // Any other region's catalog people: a cloak from the plan, or a
  // muted working colour chosen from their id.
  const MUTED = [0x4a4038, 0x5a4a32, 0x3e4a44, 0x5e3a30, 0x4a4a52, 0x6a5a3e, 0x3a3a30, 0x5a5048];
  const hashStr = t => [...t].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  const WORKER_CLOAK = { eska_rill: 0x4a5a3c, cor_rindle: 0xb08a3a, tova_lye: 0xd8d4c8,
    inder_clay: 0x5a3e2a, anis_bask: 0x8a6a2c, odo_spur: 0x3a2e24, zera_wicklow: 0x5e5a58,
    hett_sorn: 0x4e5a3a, nima_cinder: 0xe4e0d4, keir_cobb: 0x7a2a22 };
  const workers = (quarters?.accepted || []).filter(p => p.worker).map(p => {
    const fx = -Math.sin(p.yaw), fy = Math.cos(p.yaw), off = p.d / 2 + 0.9;
    return { id: p.worker, x: p.x + fx * off, y: p.y + fy * off, face: [p.x, p.y],
      cloak: WORKER_CLOAK[p.worker] ?? p.cloak ?? MUTED[hashStr(p.worker) % MUTED.length] };
  });
  // The region's own people from the catalog, with the March's models
  // where they exist (actors.js). Regions with none keep the stand-ins.
  let people = [];
  try {
    const canon = await (await fetch('data/region-canon.json?v=1')).json();
    people = canon[cfg.slug]?.people || [];
  } catch { people = []; }
  const actors = await loadActors(people.map(p => p.id));
  const life = buildLife(ctx, sections[10],
    { touch, centre: [cfg.spawn.x, cfg.spawn.y], yaw: cfg.spawn.yaw,
      heroSmoke: ctx.frame?.smoke || null, workers, people, actors });
  scene.add(life.group);
  let propsStatus = { loaded: [], failed: [], placements: 0 };
  let propsGroup = null;
  const startProps = () => {
    const planned = planProps({ spawns: sections[10],
      centre: [cfg.spawn.x, cfg.spawn.y], yaw: cfg.spawn.yaw });
    // Gravity settle + clash gate: no prop inside a wall, on top of
    // another prop, in water, or hovering on a slope. Failures are
    // dropped and reported, never drawn.
    const gated = checkPlacements(
      planned.map((p, i) => settle({ ...p, id: `prop:${p.slug}:${i}`, kind: p.slug,
        w: 1.4 * p.scale, d: 1.0 * p.scale, yaw: -p.ry }, heightAt)),
      { colliders, waterLevel: cfg.waterLevel });
    clash.props = gated.violations;
    const placements = gated.passed;
    for (const p of placements) {
      const i = colliders.add(footprintOf(p), 1.2, p.base);
      if (i >= 0) colliders.colliders[i].tag = 'piece';
    }
    loadProps(placements, ctx).then(({ group, status }) => {
      propsGroup = group;
      propsStatus = status;
      scene.add(group);
    }).catch(() => { propsStatus = { loaded: [], failed: ['load'], placements: placements.length }; });
  };
  startProps(); // opening street must not wait on idle time

  // Detail density: every square metre near the player dressed
  // (detail.js) — stones, tufts, litter, undergrowth, street
  // polish in rings around the player, rebuilt time-sliced.
  const detail = buildDetail(ctx, sections, { touch, colliders });
  detail.buildAt(cfg.spawn.x, cfg.spawn.y);
  scene.add(detail.group);

  // Ambient life: wisps, small animals, slag runnels from the kilns.
  // Streams around the player in 40 m cells (ambient.js).
  const ambientSources = quarters.accepted
    .filter(p => p.piece === 'furnace_shrine' || p.piece === 'royal_furnace' || p.piece === 'kiln_row')
    .flatMap(p => (p.piece !== 'kiln_row' ? [0.4, 3.5] : [1.57])
      .map(a => ({ x: p.x, y: p.y, r: Math.max(p.w, p.d) / 2, seed: -p.yaw + a })))
    .concat((quarters?.accepted || []).filter(p => p.piece === 'pit_vent')
      .map(p => ({ x: p.x, y: p.y, r: 1.5, vent: true, lift: 0.7 })));
  const ambient = buildAmbient(ctx, { colliders, sources: ambientSources, touch });
  scene.add(ambient.group);
  // Wayside points of interest across the open country (wayside.js).
  const wayside = buildWayside(ctx, { colliders, roads: sections[2] });
  scene.add(wayside.group);

  // ---- chunk streaming ----
  // Features are bucketed into 500 m chunks per system; chunk
  // geometry builds on approach (time-sliced per frame) and each
  // system's objects cull by their own LOD range. Dense cities:
  // full ruin detail inside DETAIL_R, dark impostor massing to
  // BUILD_R, packs fetched on approach, far chunks disposed so
  // flying across a city cannot accumulate the whole town in GPU
  // memory. Fog closes sightlines long before BUILD_R; impostors
  // are the skyline through the murk.
  const dense = !!cfg.dense;
  const DETAIL_R = dense ? 520 : Infinity;
  const BUILD_R = dense ? 1150 : 3000;
  const DISPOSE_R = dense ? 1500 : Infinity;
  const LOD = dense
    ? { buildings: 1750, roads: 1100, water: 1750, forest: 900,
        utilities: 900, lanterns: 650, layers: 800 }
    : { buildings: 2600, roads: 1900, water: 3400, forest: 1500,
        utilities: 1700, lanterns: 650, layers: 1000 };
  const buckets = {
    buildings: B.bucket(sections[1], b => [b.cx, b.cy]),
    roads: B.bucket(sections[2], r => r.p[0]),
    waterPolys: B.bucket(sections[4], p => p[0]),
    waterLines: B.bucket(sections[9], p => p[0]),
    forest: B.bucket(sections[11], t => t.p),
    utilLines: B.bucket(sections[6], l => l.p[0]),
    utilPoints: B.bucket(sections[7], p => p.p),
    lanterns: B.bucket(sections[10], s => s.p),
  };
  const chunks = new Map();
  const ensureChunk = key => {
    let chunk = chunks.get(key);
    if (chunk) return chunk;
    const [cx, cy] = key.split(',').map(Number);
    const entity = new Entity('Chunk:' + key, regionEntity);
    entity.add(Components.chunk(cx, cy, B.CHUNK));
    chunk = { key, cx, cy, entity, group: null, state: 'unloaded',
      center: [(cx + 0.5) * B.CHUNK, (cy + 0.5) * B.CHUNK] };
    chunks.set(key, chunk);
    return chunk;
  };
  for (const m of Object.values(buckets))
    for (const k of m.keys()) ensureChunk(k);
  const disposeChunk = chunk => {
    if (!chunk.group) return;
    chunk.group.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    scene.remove(chunk.group);
    chunk.group = null;
    chunk.state = 'unloaded';
    chunk.entity.get('Chunk').state = 'unloaded';
  };
  const buildChunk = (chunk, detail) => {
    disposeChunk(chunk);
    const group = new THREE.Group();
    const add = (obj, lod) => {
      if (!obj) return;
      obj.userData.lodRange = lod;
      group.add(obj);
      const e = new Entity('Renderable', chunk.entity);
      e.add(Components.renderable(obj, lod));
    };
    const k = chunk.key;
    if (detail && dense) {
      // Full ruin only near the player (vertex budget: a dense
      // detail chunk is ~600 verts/building); the rest of the
      // chunk is impostor massing. Chunk rebuilds as the player
      // moves (streaming queue), so the ruin ring travels.
      const list = buckets.buildings.get(k) || [];
      const near = list.filter(b =>
        Math.hypot(b.cx - player.x, b.cy - player.y) < 260);
      const far = list.filter(b =>
        Math.hypot(b.cx - player.x, b.cy - player.y) >= 260);
      add(B.buildBuildings(ctx, near), LOD.buildings);
      add(B.buildImpostors(ctx, far), LOD.buildings);
      chunk.builtAt = [player.x, player.y];
    } else {
      add(detail
        ? B.buildBuildings(ctx, buckets.buildings.get(k) || [])
        : B.buildImpostors(ctx, buckets.buildings.get(k) || []),
        LOD.buildings);
    }
    if (detail) {
      add(B.buildRoads(ctx, buckets.roads.get(k) || []), LOD.roads);
      // Water is the one water table below (it shows wherever the
      // ground dips under the river level). Polygon meshes stay off:
      // they left gaps in rivers and drew hill ponds under the ground.
      // Ponds above the river get their own level (planPonds).
      add(B.buildPonds(ctx, buckets.waterPolys.get(k) || [], pondMaterial), LOD.water);
      add(B.buildForest(ctx, buckets.forest.get(k) || []), LOD.forest);
      add(B.buildUtilities(ctx, buckets.utilLines.get(k) || [],
        buckets.utilPoints.get(k) || []), LOD.utilities);
      add(B.buildLanterns(ctx, buckets.lanterns.get(k) || []), LOD.lanterns);
      if (chunk.layerLines) attachLayers(chunk, group);
    }
    chunk.group = group;
    chunk.state = detail ? 'detail' : 'impostor';
    chunk.entity.get('Chunk').state = chunk.state;
    scene.add(group);
  };
  function attachLayers(chunk, group = chunk.group) {
    if (!group) return;
    // Layer lines (landuse/boundary/transport polylines) are survey
    // data, not world geometry: they stay in the data for systems to
    // read but are never drawn as streaks on the ground.
    void LOD.layers;
    const lamps = B.buildLanterns(ctx, chunk.layerLamps || []);
    if (lamps) { lamps.userData.lodRange = LOD.lanterns; group.add(lamps); }
  }
  // Layers arrive late: record their lines per chunk; detail
  // chunks built later pick them up in buildChunk, already-built
  // detail chunks attach now.
  region.layersPromise.then(layers => {
    const { lines, spawns: extra } = normalizeLayers(layers, cfg);
    addSpawns(extra);
    const lineBuckets = B.bucket(lines, l => l.p[0]);
    const lampBuckets = B.bucket(extra, s => s.p);
    for (const [k, list] of lineBuckets) {
      const chunk = ensureChunk(k);
      chunk.layerLines = list;
      chunk.layerLamps = lampBuckets.get(k) || [];
      if (chunk.state === 'detail') attachLayers(chunk);
    }
  });
  // Dense pack merge: new chunk data joins buckets + colliders;
  // geometry builds through the same streaming queue.
  const mergePack = pack => {
    const addTo = (map, list, xy) => {
      for (const f of list) {
        const k = B.chunkKey(...xy(f));
        if (!map.has(k)) map.set(k, []);
        map.get(k).push(f);
        ensureChunk(k);
      }
    };
    addTo(buckets.buildings, pack.buildings, b => [b.cx, b.cy]);
    addTo(buckets.roads, pack.roads, r => r.p[0]);
    addTo(buckets.waterPolys, pack.waterPolygons, p => p[0]);
    addTo(buckets.waterLines, pack.waterLines, p => p[0]);
    for (const b of pack.buildings) { seatBuilding(b); colliders.add(b.p, b.height, b.ground); }
    sections[1].push(...pack.buildings);
    detail.addData(pack);
  };

  // ---- player + figure ----
  const player = new Player(cfg.spawn, heightAt, colliders, cfg.waterLevel);
  // Rest shrines (Dec 17 2026): the last shrine rested at in this
  // region is where the road brings the traveller back. ?fresh opens
  // at the region's arrival instead.
  const shrines = sections[7].filter(p => p.k === 'shrine');
  const REST_KEY = 'hm.rest.' + cfg.slug;
  const readRest = () => { try { return JSON.parse(localStorage.getItem(REST_KEY) || 'null'); } catch { return null; } };
  const writeRest = v => { try { localStorage.setItem(REST_KEY, JSON.stringify(v)); return true; } catch { return false; } };
  {
    const rested = new URLSearchParams(location.search).has('fresh') ? null : readRest();
    if (rested && Number.isFinite(rested.x) && Number.isFinite(rested.y)) {
      player.x = rested.x; player.y = rested.y;
      player.yaw = player.heading = Number.isFinite(rested.yaw) ? rested.yaw : player.yaw;
      player.h = heightAt(player.x, player.y);
    }
  }
  const shrinesSeen = new Set();
  const playerEntity = new Entity('Player', regionEntity);
  playerEntity.add({ type: 'PlayerController', player });
  const figure = new THREE.Group();
  {
    const cloak = new THREE.Mesh(robe(),
      new THREE.MeshStandardMaterial({ color: 0x4c3a2c, roughness: 0.95 }));
    cloak.castShadow = true;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14),
      new THREE.MeshStandardMaterial({ color: 0xc9a37e, roughness: 0.8 }));
    head.position.y = 1.62; head.castShadow = true;
    const hood = new THREE.Mesh(cowl(),
      new THREE.MeshStandardMaterial({ color: 0x5e4632, roughness: 0.95 }));
    hood.position.z = 0.035;
    const lamp = new THREE.Mesh(lantern(0.1).glass,
      new THREE.MeshBasicMaterial({ color: 0xffc46b }));
    lamp.position.set(0.45, 1.05, -0.35);
    const glow = new THREE.PointLight(0xff9a4d, 5, 15, 1.8);
    glow.position.copy(lamp.position);
    figure.add(cloak, head, hood, lamp, glow);
  }
  scene.add(figure);

  // ---- input ----
  const input = new Input();
  input.attachKeyboard();
  input.attachMouseLook(renderer.domElement);
  let camDist = 10.5, firstPerson = false, paused = false;
  renderer.domElement.addEventListener('wheel', e => {
    camDist = Math.max(3.5, Math.min(20, camDist + Math.sign(e.deltaY) * 1.2));
  }, { passive: true });
  addEventListener('keydown', e => {
    if (e.code === 'KeyV') firstPerson = !firstPerson;
  });
  $('look-btn').addEventListener('click', () =>
    renderer.domElement.requestPointerLock?.());
  $('resume').addEventListener('click', () => setPaused(false));
  function setPaused(v) {
    paused = v;
    hud.pause.hidden = !v;
    if (v && document.pointerLockElement) document.exitPointerLock();
  }
  setupTouch(input);

  // ---- systems ----
  let streamTimer = 0, nearest = null, toastUntil = 0;
  world.addSystem('player', null, (w, dt) => {
    if (!paused) player.update(input, dt);
  });
  let packFetching = false;
  world.addSystem('streaming', (w, dt) => {
    streamTimer -= dt;
    // Build queue: nearest chunks first, time-sliced so a dense
    // chunk (hundreds of ruined houses) cannot stall a frame
    // stack; at least one build per frame so progress never waits.
    const want = [];
    for (const c of chunks.values()) {
      const d = Math.hypot(c.center[0] - player.x, c.center[1] - player.y);
      if (c.state === 'unloaded' && d < BUILD_R) want.push([d, c, d < DETAIL_R]);
      else if (c.state === 'impostor' && d < DETAIL_R - 150) want.push([d, c, true]);
      else if (dense && c.state === 'detail' && d < DETAIL_R && c.builtAt
        && Math.hypot(player.x - c.builtAt[0], player.y - c.builtAt[1]) > 200)
        want.push([d, c, true]);
      else if (c.state === 'detail' && d > DETAIL_R + 300) disposeChunk(c);
      else if (c.group && d > DISPOSE_R) disposeChunk(c);
    }
    want.sort((a, b) => a[0] - b[0]);
    const t0 = performance.now();
    for (const [, c, detail] of want) {
      buildChunk(c, detail);
      if (performance.now() - t0 > 5) break;
    }
    if (streamTimer <= 0) {
      streamTimer = 0.25;
      for (const c of chunks.values()) {
        if (!c.group) continue;
        const d = Math.hypot(c.center[0] - player.x, c.center[1] - player.y);
        for (const obj of c.group.children)
          obj.visible = d < (obj.userData.lodRange || 2000);
      }
      if (propsGroup) for (const obj of propsGroup.children) {
        const c = obj.userData.centre || [0, 0];
        obj.visible = Math.hypot(c[0] - player.x, c[1] - player.y) < 560;
      }
      // Dense packs stream in ahead of the player.
      if (region.packStream && !packFetching) {
        packFetching = true;
        region.packStream.fetchAround(player.x, player.y, 3)
          .then(packs => { packs.forEach(mergePack); })
          .catch(() => {})
          .finally(() => { packFetching = false; });
      }
    }
  });
  world.addSystem('life', (w, dt) => {
    if (!paused) { life.update(dt, w.time, player);
                   detail.update(dt, w.time, player);
                   ambient.update(dt, w.time, player);
                   wayside.update(player); }
    flickerGlow(w.time);
  });
  world.addSystem('hud', () => {
    if (input.consume('pause')) setPaused(!paused);
    nearest = null;
    let best = 16;
    for (const s of spawns) {
      if (!s.trade) continue;
      const d = Math.hypot(s.p[0] - player.x, s.p[1] - player.y);
      if (d < best) { best = d; nearest = s; }
    }
    const g = input.glyphs;
    let shrine = null, shrineD = 4.5;
    for (const sh of shrines) {
      const d = Math.hypot(sh.p[0] - player.x, sh.p[1] - player.y);
      if (d < shrineD) { shrineD = d; shrine = sh; }
      if (d < 26 && !shrinesSeen.has(sh.id)) {
        shrinesSeen.add(sh.id);
        hud.toast.textContent = 'A wayside shrine. Rest here and the road will remember you.';
        toastUntil = performance.now() + 4200;
      }
    }
    if (shrine) {
      hud.prompt.textContent = `Rest at the shrine — ${g.interact}`;
      if (input.consume('interact')) {
        const ok = writeRest({ x: player.x, y: player.y, yaw: player.yaw, shrine: shrine.id, at: Date.now() });
        hud.toast.textContent = ok
          ? 'You rest at the shrine. The road will bring you back here.'
          : 'You rest a while. This browser cannot keep your place.';
        toastUntil = performance.now() + 4600;
      }
    }
    else hud.prompt.textContent = nearest
      ? `${tradeName(nearest.trade)} — ${g.interact}` : '';
    if (!shrine && nearest && input.consume('interact')) {
      hud.toast.textContent = TRADE_LINE[nearest.trade] || TRADE_LINE.other;
      toastUntil = performance.now() + 4200;
    }
    for (const pl of quarters.places) {
      if (discovered.has(pl.name)) continue;
      if (Math.hypot(pl.x - player.x, pl.y - player.y) < pl.radius) {
        discovered.add(pl.name);
        hud.toast.textContent = pl.factionName ? `${pl.name} · ${pl.factionName}` : pl.name;
        toastUntil = performance.now() + 5200;
      }
    }
    hud.toast.style.opacity = performance.now() < toastUntil ? '1' : '0';
    hud.controls.textContent = player.mode === 'fly'
      ? `Fly · ${g.sprint} fast · rise/sink · ${g.fly} to land`
      : `Walk · ${g.sprint} run · ${g.jump} jump · ${g.fly} fly · V view`;
  });

  addEventListener('resize', () => {
    camera.aspect = box.clientWidth / box.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(box.clientWidth, box.clientHeight);
    post.setSize(box.clientWidth, box.clientHeight);
    for (const m of pointMats) syncPointScale(m, renderer, camera);
  });

  hud.loading.classList.add('done');
  window.__hm = { ready: true, player, world, spawns, chunks, cfg, scene, camera, shrines,
                  sections, input, setPaused, textureStatus, clash,
                  quarters: { placed: quarters.accepted.length, places: quarters.places },
                  life: life.counts, npcs: life.sim.npcs, detail: detail.counts,
                  networks: networkCensus(sections[6], sections[7]),
                  propsStatus: () => propsStatus,
                  packs: () => region.packStream
                    ? region.packStream.loaded.size : null,
                  chunkStates: () => {
                    const o = {};
                    for (const c of chunks.values())
                      o[c.state] = (o[c.state] || 0) + 1;
                    return o;
                  } };
  const post = createPost(renderer, scene, camera, { touch });
  const pointMats = [...(life.pointMaterials || []), ...ambient.pointMaterials];
  for (const m of pointMats) syncPointScale(m, renderer, camera);
  window.__hm.ambient = ambient.counts;
  window.__hm.wayside = wayside.counts;
  window.__hm.heightAt = heightAt;
  window.__hm.ambientDebug = ambient.debug;
  window.__hm.post = { bloom: !!post.bloom, smaa: !!post.smaa, composer: post.composer };
  let last = performance.now(), bob = 0;
  renderer.setAnimationLoop(now => {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    input.poll();
    world.tick(dt);
    // figure + camera
    bob += dt * (player.speedNow > 0.2 ? player.speedNow * 1.35 : 0);
    const bobY = player.grounded && player.speedNow > 0.2
      ? Math.abs(Math.sin(bob)) * 0.07 : 0;
    figure.position.set(player.x, player.h + bobY, -player.y);
    figure.rotation.y = -player.heading;
    // Flying, the walker is not drawn: a 1.8 m figure ten metres in front
    // of the lens, hanging over roofs far below, reads as a giant beside
    // tiny houses. The camera flies on its own.
    figure.visible = !firstPerson && player.mode !== 'fly';
    const fx = Math.sin(player.yaw), fz = -Math.cos(player.yaw);
    if (firstPerson) {
      camera.position.set(player.x, player.h + 1.68, -player.y);
      camera.lookAt(player.x + fx * 10,
        player.h + 1.68 - Math.tan(player.pitch - 0.32) * 10, -player.y + fz * 10);
    } else {
      const back = camDist * Math.cos(player.pitch);
      camera.position.set(player.x - fx * back,
        player.h + 1.7 + camDist * Math.sin(player.pitch),
        -player.y - fz * back);
      camera.lookAt(player.x + fx * 2.5, player.h + 1.55, -player.y + fz * 2.5);
    }
    if (!firstPerson) // keep the camera out of the hillside
      camera.position.y = Math.max(camera.position.y,
        heightAt(camera.position.x, -camera.position.z) + 0.6);
    applyGrade(); // locked dusk, every frame
    updateWater(now / 1000, sunDir);
    sun.position.set(player.x - 260, player.h + 380, -player.y + 170);
    sun.target.position.set(player.x, player.h, -player.y);
    sky.update(now / 1000, camera, sunDir);
    post.render(dt);
  });
}

// Touch: left thumbstick, drag elsewhere to look, plain buttons.
function setupTouch(input) {
  const stick = $('stick'), knob = $('knob');
  if (!stick) return;
  let stickId = null, lookId = null, lx = 0, ly = 0;
  const onDown = e => {
    const r = stick.getBoundingClientRect();
    if (e.clientX < innerWidth * 0.45 && e.clientY > innerHeight * 0.45
        && stickId === null) {
      stickId = e.pointerId;
      stick.style.left = (e.clientX - 55) + 'px';
      stick.style.top = (e.clientY - 55) + 'px';
      stick.style.bottom = 'auto';
    } else if (lookId === null && !e.target.closest('.tbtn,#title,#pause,#look-btn')) {
      lookId = e.pointerId; lx = e.clientX; ly = e.clientY;
    }
  };
  addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch') { input.device = 'touch'; onDown(e); }
  });
  addEventListener('pointermove', e => {
    if (e.pointerId === stickId) {
      const r = stick.getBoundingClientRect();
      let dx = (e.clientX - (r.left + 55)) / 48;
      let dy = (e.clientY - (r.top + 55)) / 48;
      const len = Math.hypot(dx, dy);
      if (len > 1) { dx /= len; dy /= len; }
      input.touchMove.x = dx; input.touchMove.y = -dy;
      input.touchSprint = len > 0.92;
      knob.style.transform = `translate(${dx * 34}px, ${dy * 34}px)`;
    } else if (e.pointerId === lookId) {
      input.look.x += (e.clientX - lx) * 0.005;
      input.look.y += (e.clientY - ly) * 0.005;
      lx = e.clientX; ly = e.clientY;
    }
  });
  const end = e => {
    if (e.pointerId === stickId) {
      stickId = null; input.touchMove.x = input.touchMove.y = 0;
      input.touchSprint = false; knob.style.transform = '';
    }
    if (e.pointerId === lookId) lookId = null;
  };
  addEventListener('pointerup', end);
  addEventListener('pointercancel', end);
  const bind = (id, down, up) => {
    const el = $(id); if (!el) return;
    el.addEventListener('pointerdown', e => { e.preventDefault(); down(); });
    el.addEventListener('pointerup', () => up && up());
  };
  bind('btn-jump', () => input.keys.add('Space'), () => input.keys.delete('Space'));
  bind('btn-fly', () => input.press('fly'));
  bind('btn-use', () => input.press('interact'));
}

boot().catch(e => {
  hud.loading.textContent = 'The road did not open: ' + e.message;
  window.__hm = { ready: false, error: e.message };
});

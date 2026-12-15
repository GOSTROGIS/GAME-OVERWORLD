# Building the actual world — architecture and rollout

Gabriel, 2026-12-15: "in slipcurve gis, we have slipcurve digital twin
builder. We're going to start building the actual world. It's basically a
Unity clone."

First playable slice: **Cairnmarket** — `walk.html` in this repo,
https://gostrogis.github.io/HOLLOW-MARCH-OVERWORLD/walk.html
Third-person traveller on the town street, walk/run/jump/fly, ground
clamp, building collision, river, forest, roads, the old networks as
in-world systems (bell-wire, signal thread, ember mains, clear
veins, under-roads, rushlights), lit trade lanterns with interact
lines, faction skin, controller/touch/keyboard input. The town is
ruined and alive: decay-shaped houses (ragged, sagging, holed,
collapsed, rubble, grime, boarded and lit openings), faction
banners and cairns, instanced asset props at trade doors, people
idling and wandering at their doors, smoke and steam, animated
banners, birds, ash in the air, lantern flicker. Live copy is
story-plain; this document carries the engineering.

## Why Cairnmarket first, not Washhouse Row

- Cairnmarket was already verified standing on the world map and is
  sparse enough to prove the architecture at **true scale** (the atlas
  exaggerates buildings ×3.2 tall / ×2.4 wide; the walkable world does
  not): 530 buildings, 191 roads, skeleton 0.22 MB.
- Washhouse Row is the better *stress test* and the worse *first slice*:
  33,167 buildings and a 5.48 MB skeleton would have forced LOD
  compromises before the scene graph, collision, and streaming were
  proven, and those compromises would have hidden architecture bugs.
  It is scheduled as the first dense-region gate (rollout step 21),
  after chunk data packs exist.
- Cairnmarket still exercises every system end-to-end: terrain + river
  confluence, town grid, forest polygons + slope stands, utilities
  funnel (582 lines, 86 points), businesses funnel (220 trade points),
  layers funnel (typed lines + civic/historic spawn hooks), three
  settlement skins blending (Cairnmarket / Penny Ferry / Mourners' Yard).

## Scene architecture (the Unity clone)

Renderer-free core, Three.js only at the leaves — the same split a
native shell (Steam/console) would need:

```
Scene (World: systems ticked fixed 60 Hz + per-frame)
└─ Region:cairnmarket
   ├─ Terrain                  (near + far LOD meshes)
   ├─ Chunk:<cx>,<cy>  ×N      (500 m chunks, built on approach)
   │   ├─ Renderable: buildings / roads / water / forest /
   │   │              utilities / lanterns / layers   (own LOD range each)
   │   └─ …
   ├─ Spawn:<kind>:<trade>:<n> (SpawnPoint + Trade/Place components)
   └─ Player                   (PlayerController)
```

| File | Role |
| --- | --- |
| `js/world/ecs.js` | Entity/Component/System core. Components are plain data (`Transform`, `Chunk`, `Renderable`, `Collider`, `SpawnPoint`, `Trade`, `Network`, `Place`); behaviour lives in systems. No DOM, no renderer types. |
| `js/world/data.js` | Region adapter: baked skeleton + heightmap + utilities/businesses/layers funnels → **format-4-shaped sections**. Systems consume sections, never source shapes. |
| `js/world/builders.js` | One builder per section/system → merged or instanced chunk geometry at true scale (1 unit = 1 m, east +X, up +Y, south +Z). |
| `js/world/collision.js` | DEM heightfield sampler + building-footprint spatial hash; player circle pushed out of footprints (nearest-edge, so rotated town grids keep their streets); roofs don't block flight. |
| `js/world/player.js` | Walk/run/jump/fly, ground clamp, wading, slope slowdown, body heading. Reads input actions only. |
| `js/world/input.js` | Action abstraction per `docs/controller.md`: keyboard/mouse, touch stick + buttons, gamepad standard mapping with Xbox/PlayStation glyph naming, deadzones, edge actions consumed once. |
| `js/world/surfaces.js` | PBR surface catalogue (texture funnel interface, fallback tiling/tones), wall/roof/road selection, terrain splat weights, tint maths. Pure, node-tested. |
| `js/world/materials.js` | Shared MeshStandardMaterial per surface; maps attach only on load, vertex colour is the fallback; terrain splat shader; scrolling water normal. |
| `js/world/main.js` | Bootstrap, chunk streaming/LOD system, HUD/prompt system, camera (third/first person), sun/shadow follow, pause. |
| `js/world/networks.js` | Town network synthesis: fills missing utility systems through the town from the street plan (bell-wire, signal thread, ember mains, clear veins, under-roads, rushlights); real funnel records kept, served towns not duplicated. Pure, node-tested. |
| `js/world/props.js` | Asset props: curated HOLLOW-MARCH-ASSETS GLB catalogue, deterministic placement at trade doors, lazy instanced loading with texture-surface material swap. |
| `js/world/life.js` | Ambient life: NPC idle/wander simulation at SpawnPoints (instanced bodies in trade colours), smoke/steam, ash motes, birds, animated banners. |
| `tools/test-world.mjs` | Node tests for the renderer-free core (ECS, input incl. gamepad edges, heightfield, collision). Run before every publish. |
| `tools/test-materials.mjs` | Node tests for surfaces/materials/builders UV generation (three/earcut stubbed in `tools/stubs/`). Run before every publish. |

## Surfaces and textures

PBR maps stream from the HOLLOW-MARCH-TEXTURES funnel
(`tex/<name>_<map>.webp`, diff/nor/rough/ao; accents diffuse-only,
borrowing base maps; `index.json` carries tilingMetres). The world
never waits on them: materials start as fallback colour x light
vertex tint and upgrade per map as loads land; a dead funnel is
the flat-colour world, unchanged. UVs bake in fallback tiles and
`texture.repeat` carries the index tiling correction, so geometry
never rebakes. Terrain is one splat material (grass / forest
floor / rock / snow by height+slope+patch, shore sand by height,
grass+cliff normals, procedural macro noise against tiling);
buildings and roads bucket by surface inside each chunk — shared
materials only, no per-building materials. AO loads only for
close-up surfaces (walls, roofs, timber).

### Sections → systems (format-4 contract)

| Section | System | Slice state |
| --- | --- | --- |
| 1 buildings | extruded footprints, skin roof/wall palette, colliders | live |
| 2 roads | draped ribbons, width/colour by class | live |
| 4 water, 9 waterways | surfaces/ribbons at river level | live |
| 5 landuse (layers funnel) | typed faint ground lines, LOD-culled, capped | live, lazy-loaded |
| 6 utility lines, 7 utility points | every type as its in-world system: sagging bell-wire/signal spans, wire-shrines, mast beacons, ember pipe + vents, clear-vein channel + standpipes/sentries, under-road channel + iron mouths, rushlights; missing town systems synthesized from streets | live |
| 10 places/spawns | settlement + trade + civic/historic spawn entities, lantern posts, interact lines | live (hooks) |
| 11 trees | instanced trunk+canopy | **stand-in**: deterministic scatter inside section-13 forest polygons + slope stands, shaped as section-11 records `{p, h}` |
| 13 landcover | forest polygons drive tree scatter + terrain tint | live |

### Streaming / LOD budget

- Chunk = 500 m. Geometry builds on approach (≤3 chunks/frame,
  nearest first, build radius 3,000 m); nothing builds at load except
  terrain, so first frame is fast and the tab stays stable.
- Per-system visibility ranges: water 3,400 m, buildings 2,600 m,
  roads 1,900 m, utilities 1,700 m, forest 1,500 m, layers 1,000 m,
  lanterns 650 m. Checked every 0.25 s against player position.
- Terrain: near LOD 257×257 over the 6.4 km play square, far LOD
  129×129 over the whole region bbox, dropped 2.5 m under the near
  mesh. Fog 850–9,500 m.
- Fetch budget (Cairnmarket): skeleton 0.22 MB + heightmap 1.09 MB +
  utilities 0.04 MB + businesses 0.01 MB up front; layers 0.83 MB
  lazy after first frame. The heightmap is the fat item — a cropped/
  downsampled binary heightfield per region is the first optimization
  when a second region ships.
- Pixel ratio capped (1.75 desktop / 1.5 touch), one shadow cascade
  (130 m box following the player, 2048/1024 map), merged geometry
  per chunk-system, instancing for trees/poles/masts/lanterns.
- Data is still fetched per-region whole; geometry is what streams.
  Dense regions ship on **chunk data packs** (step 20, below).

### Entity placement hooks (peoples/forms)

Every business point, civic/historic/recreation layer point, and
settlement is a `SpawnPoint` entity (`kind`, `trade`, `faction`,
`occupiedBy: null`) with a lantern in the world and an interact line.
Peoples/forms work attaches named souls to these hooks — a smithy
spawn takes the smith, an inn spawn takes the innkeeper — instead of
inventing positions. No generic filler beings are placed by this lane.

### Skins

`js/skins.js` territory field, unchanged: ground tint, roof palette,
tree colour, and accent blend by settlement distance, so neighbouring
faction areas merge at the edges when regions join up.

## Licence discipline

Built only from baked OSM/DEM/funnel data already published in the
Hollow March funnels (ODbL, attribution line under the scene, kept
small and out of the way). Esri basemap/scene content is never
publishable geometry. The private Metro Vancouver format-4 pack is
not republished here — its inputs include restricted captures and it
needs a licence audit first (`docs/pipeline.md`).

## Known blockers, plainly

1. **Blender is not installed on this VM** (re-checked 2026-12-15).
   Installing it is Gabriel's call; nothing was installed silently.
   Until then, procedural massing (footprints + heights) is the
   refinement ceiling; glTF per landmark kit is the interchange if
   Blender is adopted.
2. **Section-11 tree decoder does not exist** in SlipCurve's twin
   reader (it decodes sections 1, 2, 3, 4, 5, 9, 13 and skips trees).
   This runtime therefore scatters deterministic trees from section-13
   forest polygons. Real tree points (genus/height/DBH) need the
   decoder + instancing in the twin, or section-11 records baked into
   the skeleton by the overworld extractor — the record shape here is
   already section-11-shaped so either route drops in.
3. **Format-4 producer is Metro-Vancouver-specific** (private
   CONSULTING script, EPSG:3157 hardcoded in the twin reader). The
   generalization path is format-5 (`docs/pipeline.md`): any UTM CRS,
   sections ≥15 for forest stands/dungeon mouths/territory, public
   packs excluding utilities/parcels/restricted data. This slice's
   adapter is the seam where format-5 packs will plug in.
4. No navmesh (collision is footprint push-out), no interiors.
   NPC bodies are simple instanced figures at the spawn hooks;
   named souls from peoples/forms replace them there.
5. Building heights in Cairnmarket are all `inferred` in the skeleton
   (flagged, never silently guessed); true-scale massing inherits
   that uncertainty.

## Rollout: the other 24 regions

Order = ascending complexity inside readiness bands, sparse verified
towns first, dense cities last behind the chunk-pack gate. Counts are
baked skeleton counts; sizes are skeleton MB. Every region already has
utilities/businesses/layers funnel files; each step is: add region
config (spawn, water level, play radius) → walk it → fix what breaks →
publish. Steps 1–10 should need config only; that is the test of this
architecture.

| # | Region | Buildings | Skeleton | Gate / note |
| --- | --- | ---: | ---: | --- |
| 1 | Salt Watch Gate | 434 | 0.60 MB | config only; near-treeless, checks slope stands don't overgrow desert |
| 2 | Ninth Mile Inn | 523 | 1.02 MB | config only |
| 3 | Blind Serai | 655 | 0.99 MB | no forest polygons; caravan wells spawn hooks |
| 4 | Far Mile Depot | 1,194 | 1.54 MB | waterway-heavy (8,649 lines): water ribbon cap check |
| 5 | Mirror-Salt Court | 1,485 | 0.32 MB | dungeon mouth landmark |
| 6 | White Wells | 1,603 | 1.18 MB | config only |
| 7 | Court Common | 1,842 | 1.51 MB | water polygons 3,595: surface merge check |
| 8 | Unclaimed Fields | 2,065 | 1.29 MB | config only |
| 9 | White Meridian | 2,701 | 2.19 MB | roads 5,439: ribbon budget check |
| 10 | Ebb Strand | 3,015 | 0.65 MB | coast: water level + shoreline |
| 11 | Smothered Kiln | 110 | 1.11 MB | sparse but 8,368 water lines, huge bbox; dungeon mouth |
| 12 | Innermost Village | 4,115 | 1.33 MB | dungeon mouth |
| 13 | Last Bed Hospice | 4,578 | 1.63 MB | forest 536 polygons: tree cap check |
| 14 | Dunmire Ferry | 5,710 | 2.02 MB | 24,712 water lines: needs water-line simplification first |
| 15 | Gloamharbor | 6,556 | 1.46 MB | port: docks/water edge |
| 16 | Rime Lantern Coast | 6,637 | 0.99 MB | coast |
| 17 | Howe Sound (Hearthmere) | 7,373 | proof files | home country; skeleton lives in proof bake, needs region bake parity |
| 18 | Hollow Abbey | 12,418 | 1.55 MB | dungeon mouth; first five-figure town |
| 19 | Cinderward | 12,724 | 2.65 MB | forest 1,811 polygons: instancing budget |
| 20 | **chunk data packs (format-5)** | — | — | prerequisite for everything below: per-chunk fetch, far-LOD building impostors, collider streaming |
| 21 | Washhouse Row | 33,167 | 5.48 MB | dense gate #1: utilities/businesses-rich, the stress test |
| 22 | Rushlight Fen | 49,272 | 6.30 MB | dense |
| 23 | Sluice Chapel | 99,992 | 13.75 MB | dense; dungeon mouth |
| 24 | Anchor Field | 100,782 | 12.49 MB | dense |
| 25 | Pale Measure | 126,079 | 15.48 MB | densest; ships last, proves the pack pipeline |

Steps 1–19 (all but Howe Sound, whose skeleton still lives in the
proof bake) shipped 2026-12-15 as walkable regions behind
`walk.html?r=<slug>` with an in-world road picker: spawn in the
densest street, water level and tree cover per region, terrain
bands riding each region's water level, network synthesis centred
on the spawn street.

Dense steps 20–25 shipped 2026-12-15 behind chunk packs
(`tools/build_packs.py` → `data/packs/<slug>/`, 500 m packs,
compact flat arrays, re-encoding of the baked OSM skeleton only):
the loader fetches the pack index + heightmap + funnels and only
the packs within 1,750 m of spawn (33–39 packs, a few hundred KB),
then streams packs ahead of the player. Geometry tiers: full ruin
detail for buildings within 340 m of the player (the ruin ring
travels; detail chunks rebuild after 200 m of movement), impostor
massing (`buildImpostors`, dark walls + flat cap) to 1,750 m,
time-sliced chunk builds (9 ms/frame), far chunks disposed past
2,300 m so crossing a city cannot accumulate it in GPU memory.
Measured headless: detail geometry ~600 verts/building is why the
ring is tight; impostors ~65 verts/building. Spawns are the
densest low-ground residential street per city, yaw facing the
building cone; opening frame, life, props, and purposed utilities
inherit unchanged. Washhouse Row is the gate; Rushlight Fen,
Sluice Chapel, Anchor Field, and Pale Measure ride the same
pipeline.

After step 10, regions stop being separate walks: settlement spawn
hooks and road corridors join them into one streamed world (the atlas
already holds them in one scene; the walkable world follows the same
metre frame). Cross-region travel, level bands, and dungeon mouths
are design-bible work on top of these systems, not new architecture.

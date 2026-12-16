# Dunmire Ferry faction quarter exports

One faction quarter on the Dunmire Ferry walk region:

- **The Drowned Parish** (Sisters of the Drowned Parish, fen kit), anchored on pier in the layers funnel.

Every placement was settled on the triangle-exact ground and passed the clash gate on both walk grids: 513 for desktop and 257 for touch.

## Files

| File | Use |
|---|---|
| `bundle.json` | Source of truth for the exports: 41 placements, 54 kit pieces, a 93x74 terrain patch at 6 m, origin offset |
| `dunmire-ferry_quarters.glb` | The quarters in one GLB (Y-up, metres, origin = bundle origin) |
| `pieces/*.glb` | One GLB per kit piece, origin at the footprint centre on the ground |
| `dunmire-ferry_quarters_blender.py` | Run in Blender 4.x (Scripting tab, or `blender -P`). Set `TEX_DIR` at the top to the HOLLOW-MARCH-TEXTURES checkout |
| `dunmire-ferry_quarters.sliptwin.json` | SlipCurve Digital Twin scene, 583 GameObjects |

## Rebuild

```
python3 tools/kitgen/fen.py
HM_LAYERS=<hollow-march-layers>/data/dunmire-ferry.json node tools/build_quarters.mjs dunmire-ferry
node tools/export_quarters_bundle.mjs dunmire-ferry
python3 tools/export_quarters.py dunmire-ferry
node tools/test-quarters.mjs
```

The quarter plan is `data/plans/dunmire-ferry.json`. The kit is generated, so edit `tools/kitgen/fen.py` and rerun it rather than editing the kit JSON by hand.

## New in this region

- Kit `fen`: `fever_house`, `extra_place`, ten workplaces (`eel_smoker`, `bail_skiff`, `rush_loom`, `leech_jars`, `dye_vat`, `test_footbridge`, `bog_lantern_post`, `peat_stack`, `comb_bench`, `wader_rack`) and two lairs (`reed_den`, `mire_pool`).
- Every catalog person of the region works at a station placed for their trade, and the ten fen creatures are split across three lairs.
- Roof charms on the faction's houses: a reed sheaf on the ridge (`reed_sheaf`) and a ferry bell with a cold light on the gables (`ferry_bell`, `ferry_glow`).

## Not yet verified

The Blender script compiles but has not been run in a real Blender install.

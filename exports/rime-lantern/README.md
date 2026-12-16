# Rime Lantern faction quarter exports

One faction quarter on the Rime Lantern walk region:

- **The Lantern Line** (The Rime Lanterns, coast kit), anchored on pier in the layers funnel.

Every placement was settled on the triangle-exact ground and passed the clash gate on both walk grids: 513 for desktop and 257 for touch.

## Files

| File | Use |
|---|---|
| `bundle.json` | Source of truth for the exports: 38 placements, 54 kit pieces, a 78x75 terrain patch at 6 m, origin offset |
| `rime-lantern_quarters.glb` | The quarters in one GLB (Y-up, metres, origin = bundle origin) |
| `pieces/*.glb` | One GLB per kit piece, origin at the footprint centre on the ground |
| `rime-lantern_quarters_blender.py` | Run in Blender 4.x (Scripting tab, or `blender -P`). Set `TEX_DIR` at the top to the HOLLOW-MARCH-TEXTURES checkout |
| `rime-lantern_quarters.sliptwin.json` | SlipCurve Digital Twin scene, 390 GameObjects |

## Rebuild

```
python3 tools/kitgen/coast.py
HM_LAYERS=<hollow-march-layers>/data/rime-lantern.json node tools/build_quarters.mjs rime-lantern
node tools/export_quarters_bundle.mjs rime-lantern
python3 tools/export_quarters.py rime-lantern
node tools/test-quarters.mjs
```

The quarter plan is `data/plans/rime-lantern.json`. The kit is generated, so edit `tools/kitgen/coast.py` and rerun it rather than editing the kit JSON by hand.

## New in this region

- Kit `coast`: `lightship`, `lantern_post`, ten workplaces (`button_drill`, `kelp_rack`, `listening_stool`, `crab_pots`, `tide_oven`, `chart_stall`, `rope_wax`, `sail_heap`, `fog_mirror`, `glass_grader`) and two lairs (`shell_midden`, `tide_cave`).
- Every catalog person of the region works at a station placed for their trade, and the ten shore creatures are split across three lairs.
- Roof charms on the faction's houses: an iron vane along the lantern line on the ridge (`line_vane`) and a blue-ice lantern on the gables (`ice_lantern`, `ice_glow`).

## Not yet verified

The Blender script compiles but has not been run in a real Blender install.

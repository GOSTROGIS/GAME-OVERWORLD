# Pale Measure faction quarter exports

2 faction quarters on the Pale Measure walk region:

- **The Cathedral Terraces** (Synod of the First Light, light kit), anchored on place of worship in the layers funnel.
- **The Weigh House** (The Assize of Weights, light kit), anchored on museum in the layers funnel.

Every placement was settled on the triangle-exact ground and passed the clash gate on both walk grids: 513 for desktop and 257 for touch.

## Files

| File | Use |
|---|---|
| `bundle.json` | Source of truth for the exports: 52 placements, 55 kit pieces, a 123x135 terrain patch at 6 m, origin offset |
| `pale-measure_quarters.glb` | The quarters in one GLB (Y-up, metres, origin = bundle origin) |
| `pieces/*.glb` | One GLB per kit piece, origin at the footprint centre on the ground |
| `pale-measure_quarters_blender.py` | Run in Blender 4.x (Scripting tab, or `blender -P`). Set `TEX_DIR` at the top to the HOLLOW-MARCH-TEXTURES checkout |
| `pale-measure_quarters.sliptwin.json` | SlipCurve Digital Twin scene, 752 GameObjects |

## Rebuild

```
python3 tools/kitgen/light.py
HM_LAYERS=<hollow-march-layers>/data/pale-measure.json node tools/build_quarters.mjs pale-measure
node tools/export_quarters_bundle.mjs pale-measure
python3 tools/export_quarters.py pale-measure
node tools/test-quarters.mjs
```

The quarter plan is `data/plans/pale-measure.json`. The kit is generated, so edit `tools/kitgen/light.py` and rerun it rather than editing the kit JSON by hand.

## New in this region

- Two quarters: the Synod of the First Light around its dawn furnace by the place of worship nearest arrival, and the Assize of Weights around its weigh house by the museum.
- Ten proposed residents work the quarters; their Codex briefs are in docs/codex-briefs.

## Not yet verified

The Blender script compiles but has not been run in a real Blender install.

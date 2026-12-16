# Far Mile faction quarter exports

One faction quarter on the Far Mile walk region:

- **Far Mile Depot** (The Far Mile Survey, survey kit), anchored on open ground ahead of the arrival point.

Every placement was settled on the triangle-exact ground and passed the clash gate on both walk grids: 513 for desktop and 257 for touch.

## Files

| File | Use |
|---|---|
| `bundle.json` | Source of truth for the exports: 31 placements, 54 kit pieces, a 83x49 terrain patch at 6 m, origin offset |
| `far-mile_quarters.glb` | The quarters in one GLB (Y-up, metres, origin = bundle origin) |
| `pieces/*.glb` | One GLB per kit piece, origin at the footprint centre on the ground |
| `far-mile_quarters_blender.py` | Run in Blender 4.x (Scripting tab, or `blender -P`). Set `TEX_DIR` at the top to the HOLLOW-MARCH-TEXTURES checkout |
| `far-mile_quarters.sliptwin.json` | SlipCurve Digital Twin scene, 293 GameObjects |

## Rebuild

```
python3 tools/kitgen/survey.py
HM_LAYERS=<hollow-march-layers>/data/far-mile.json node tools/build_quarters.mjs far-mile
node tools/export_quarters_bundle.mjs far-mile
python3 tools/export_quarters.py far-mile
node tools/test-quarters.mjs
```

The quarter plan is `data/plans/far-mile.json`. The kit is generated, so edit `tools/kitgen/survey.py` and rerun it rather than editing the kit JSON by hand.

## New in this region

- One quarter: the Unwritten Roads around their survey depot, the master map nailed across its front and a milestone yard before the door, just ahead of arrival.
- The ten catalog people of the Graven March work its stations, and the March's ten things lair in two barrows and a ring of standing stones out on the edge.

## Not yet verified

The Blender script compiles but has not been run in a real Blender install.

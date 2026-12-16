# Washhouse Row faction quarter exports

One faction quarter on the Washhouse Row walk region:

- **The Boarded Washhouse** (The Washhouse Kin, washhouse kit), anchored on open ground ahead of the arrival point.

Every placement was settled on the triangle-exact ground and passed the clash gate on both walk grids: 513 for desktop and 257 for touch.

## Files

| File | Use |
|---|---|
| `bundle.json` | Source of truth for the exports: 30 placements, 54 kit pieces, a 82x78 terrain patch at 6 m, origin offset |
| `washhouse-row_quarters.glb` | The quarters in one GLB (Y-up, metres, origin = bundle origin) |
| `pieces/*.glb` | One GLB per kit piece, origin at the footprint centre on the ground |
| `washhouse-row_quarters_blender.py` | Run in Blender 4.x (Scripting tab, or `blender -P`). Set `TEX_DIR` at the top to the HOLLOW-MARCH-TEXTURES checkout |
| `washhouse-row_quarters.sliptwin.json` | SlipCurve Digital Twin scene, 413 GameObjects |

## Rebuild

```
python3 tools/kitgen/washhouse.py
HM_LAYERS=<hollow-march-layers>/data/washhouse-row.json node tools/build_quarters.mjs washhouse-row
node tools/export_quarters_bundle.mjs washhouse-row
python3 tools/export_quarters.py washhouse-row
node tools/test-quarters.mjs
```

The quarter plan is `data/plans/washhouse-row.json`. The kit is generated, so edit `tools/kitgen/washhouse.py` and rerun it rather than editing the kit JSON by hand.

## New in this region

- One quarter: the Afterward around their boarded washhouse, a soot-brick hall with its stove chimney, copper tubs in the yard and the count board by the supper door, near arrival.
- The ten catalog folk of the Underways work its stations, and the Underways' ten things lair in two drain mouths and a sump pit.

## Not yet verified

The Blender script compiles but has not been run in a real Blender install.

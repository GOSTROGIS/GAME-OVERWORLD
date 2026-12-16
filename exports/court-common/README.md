# Court Common faction quarter exports

One faction quarter on the Court Common walk region:

- **The Wagon Court** (The Court of Hide and Horn, wagon kit), anchored on open ground ahead of the arrival point.

Every placement was settled on the triangle-exact ground and passed the clash gate on both walk grids: 513 for desktop and 257 for touch.

## Files

| File | Use |
|---|---|
| `bundle.json` | Source of truth for the exports: 31 placements, 54 kit pieces, a 85x98 terrain patch at 6 m, origin offset |
| `court-common_quarters.glb` | The quarters in one GLB (Y-up, metres, origin = bundle origin) |
| `pieces/*.glb` | One GLB per kit piece, origin at the footprint centre on the ground |
| `court-common_quarters_blender.py` | Run in Blender 4.x (Scripting tab, or `blender -P`). Set `TEX_DIR` at the top to the HOLLOW-MARCH-TEXTURES checkout |
| `court-common_quarters.sliptwin.json` | SlipCurve Digital Twin scene, 347 GameObjects |

## Rebuild

```
python3 tools/kitgen/wagon.py
HM_LAYERS=<hollow-march-layers>/data/court-common.json node tools/build_quarters.mjs court-common
node tools/export_quarters_bundle.mjs court-common
python3 tools/export_quarters.py court-common
node tools/test-quarters.mjs
```

The quarter plan is `data/plans/court-common.json`. The kit is generated, so edit `tools/kitgen/wagon.py` and rerun it rather than editing the kit JSON by hand.

## New in this region

- One quarter: the Pelt Court drawn up at arrival, a roped hearing circle with the justice's wagon at its head and the seal-archive and stove wagons either side.
- The ten catalog wayfolk of the Graven Road work its stations, and the road's ten things lair in two rutted hollows and a thistle brake out on the common.

## Not yet verified

The Blender script compiles but has not been run in a real Blender install.

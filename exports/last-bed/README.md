# Last Bed faction quarter exports

One faction quarter on the Last Bed walk region:

- **The Pearl Wards** (The Saints of the Last Bed, linen kit), anchored on beach in the layers funnel.

Every placement was settled on the triangle-exact ground and passed the clash gate on both walk grids: 513 for desktop and 257 for touch.

## Files

| File | Use |
|---|---|
| `bundle.json` | Source of truth for the exports: 42 placements, 46 kit pieces, a 64x61 terrain patch at 6 m, origin offset |
| `last-bed_quarters.glb` | The quarters in one GLB (Y-up, metres, origin = bundle origin) |
| `pieces/*.glb` | One GLB per kit piece, origin at the footprint centre on the ground |
| `last-bed_quarters_blender.py` | Run in Blender 4.x (Scripting tab, or `blender -P`). Set `TEX_DIR` at the top to the HOLLOW-MARCH-TEXTURES checkout |
| `last-bed_quarters.sliptwin.json` | SlipCurve Digital Twin scene, 613 GameObjects |

## Rebuild

```
python3 tools/kitgen/linen.py
HM_LAYERS=<hollow-march-layers>/data/last-bed.json node tools/build_quarters.mjs last-bed
node tools/export_quarters_bundle.mjs last-bed
python3 tools/export_quarters.py last-bed
node tools/test-quarters.mjs
```

The quarter plan is `data/plans/last-bed.json`. The kit is generated, so edit `tools/kitgen/linen.py` and rerun it rather than editing the kit JSON by hand.

## New in this region

- Kit `linen`: `pearl_ward`, `street_bed`, `laundry_copper`, `shroud_line`, `bottle_rack`, `bed_cart`.
- Roof charms on the faction's houses: an iron finial holding a fever pearl on the ridge (`pearl_finial`, `pearl_glow`) and a shroud drying on the gables (`shroud_drape`).
- The catalog has no people or enemies placed in this region yet, so the quarter has workplaces but no workers and no lairs.

## Not yet verified

The Blender script compiles but has not been run in a real Blender install.

# Cairnmarket faction quarter exports

One faction quarter on the Cairnmarket walk region:

- **The Mourning Guildhall** (The Penny Mourners, cairn kit), anchored on place of worship in the layers funnel.

Every placement was settled on the triangle-exact ground and passed the clash gate on both walk grids: 513 for desktop and 257 for touch.

## Files

| File | Use |
|---|---|
| `bundle.json` | Source of truth for the exports: 30 placements, 46 kit pieces, a 93x89 terrain patch at 6 m, origin offset |
| `cairnmarket_quarters.glb` | The quarters in one GLB (Y-up, metres, origin = bundle origin) |
| `pieces/*.glb` | One GLB per kit piece, origin at the footprint centre on the ground |
| `cairnmarket_quarters_blender.py` | Run in Blender 4.x (Scripting tab, or `blender -P`). Set `TEX_DIR` at the top to the HOLLOW-MARCH-TEXTURES checkout |
| `cairnmarket_quarters.sliptwin.json` | SlipCurve Digital Twin scene, 377 GameObjects |

## Rebuild

```
python3 tools/kitgen/cairn.py
HM_LAYERS=<hollow-march-layers>/data/cairnmarket.json node tools/build_quarters.mjs cairnmarket
node tools/export_quarters_bundle.mjs cairnmarket
python3 tools/export_quarters.py cairnmarket
node tools/test-quarters.mjs
```

The quarter plan is `data/plans/cairnmarket.json`. The kit is generated, so edit `tools/kitgen/cairn.py` and rerun it rather than editing the kit JSON by hand.

## New in this region

- Kit `cairn`: `mourning_guildhall`, `cairn_stall` and four workplaces (`caning_bench`, `tea_cart`, `echo_horn`, `veil_table`).
- The catalog has no people or creatures for this region yet, so the workplaces stand unattended and there are no lairs.
- Roof charms on the faction's houses: a small stone cairn on the ridge (`cairn_stack`) and a brass penny on the gables (`penny_disc`).

## Not yet verified

The Blender script compiles but has not been run in a real Blender install.

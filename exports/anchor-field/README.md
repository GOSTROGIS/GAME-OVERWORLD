# Anchor Field faction quarter exports

One faction quarter on the Anchor Field walk region:

- **The Chain Tower** (The Chain Divers, chain kit), anchored on industrial in the layers funnel.

Every placement was settled on the triangle-exact ground and passed the clash gate on both walk grids: 513 for desktop and 257 for touch.

## Files

| File | Use |
|---|---|
| `bundle.json` | Source of truth for the exports: 28 placements, 46 kit pieces, a 62x59 terrain patch at 6 m, origin offset |
| `anchor-field_quarters.glb` | The quarters in one GLB (Y-up, metres, origin = bundle origin) |
| `pieces/*.glb` | One GLB per kit piece, origin at the footprint centre on the ground |
| `anchor-field_quarters_blender.py` | Run in Blender 4.x (Scripting tab, or `blender -P`). Set `TEX_DIR` at the top to the HOLLOW-MARCH-TEXTURES checkout |
| `anchor-field_quarters.sliptwin.json` | SlipCurve Digital Twin scene, 247 GameObjects |

## Rebuild

```
python3 tools/kitgen/chain.py
HM_LAYERS=<hollow-march-layers>/data/anchor-field.json node tools/build_quarters.mjs anchor-field
node tools/export_quarters_bundle.mjs anchor-field
python3 tools/export_quarters.py anchor-field
node tools/test-quarters.mjs
```

The quarter plan is `data/plans/anchor-field.json`. The kit is generated, so edit `tools/kitgen/chain.py` and rerun it rather than editing the kit JSON by hand.

## New in this region

- Kit `chain`: `chain_tower`, `anchor_post` and four workplaces (`storm_net`, `freight_table`, `weather_mast`, `night_skiff`).
- The catalog has no people or creatures for this region yet, so the workplaces stand unattended and there are no lairs.
- Roof charms on the faction's houses: a short run of chain hung from the ridge (`chain_drop`) and an anchor plate on the gables (`anchor_plate`).
- The quarter sits in the industrial yard about 560 m from the arrival point. The nearest pier lies about 2 km off, too far for a first walk.

## Not yet verified

The Blender script compiles but has not been run in a real Blender install.

# Blind Serai faction quarter exports

One faction quarter on the Blind Serai walk region:

- **The Caravan Serai** (The Blind Caravan, serai kit), anchored on trail:track in the layers funnel.

Every placement was settled on the triangle-exact ground and passed the clash gate on both walk grids: 513 for desktop and 257 for touch.

## Files

| File | Use |
|---|---|
| `bundle.json` | Source of truth for the exports: 27 placements, 48 kit pieces, a 89x49 terrain patch at 6 m, origin offset |
| `blind-serai_quarters.glb` | The quarters in one GLB (Y-up, metres, origin = bundle origin) |
| `pieces/*.glb` | One GLB per kit piece, origin at the footprint centre on the ground |
| `blind-serai_quarters_blender.py` | Run in Blender 4.x (Scripting tab, or `blender -P`). Set `TEX_DIR` at the top to the HOLLOW-MARCH-TEXTURES checkout |
| `blind-serai_quarters.sliptwin.json` | SlipCurve Digital Twin scene, 469 GameObjects |

## Rebuild

```
python3 tools/kitgen/serai.py
HM_LAYERS=<hollow-march-layers>/data/blind-serai.json node tools/build_quarters.mjs blind-serai
node tools/export_quarters_bundle.mjs blind-serai
python3 tools/export_quarters.py blind-serai
node tools/test-quarters.mjs
```

The quarter plan is `data/plans/blind-serai.json`. The kit is generated, so edit `tools/kitgen/serai.py` and rerun it rather than editing the kit JSON by hand.

## New in this region

- Kit `serai`: `caravan_serai`, `gourd_post`, `noon_wagon` and five workplaces (`compass_stone`, `road_drum`, `mule_rail`, `salt_packing`, `lens_shed`).
- Each workplace is assigned a proposed resident (see data/new-characters.json and docs/codex-briefs/). Until Codex delivers their models, a plain figure keeps each station.
- The region has no catalog creatures, so there are no lairs.
- Roof charms on the faction's houses: a hollow gourd hung from the ridge (`ridge_gourd`) and a pair of smoked lenses on the gables (`smoked_lenses`).

## Not yet verified

The Blender script compiles but has not been run in a real Blender install.

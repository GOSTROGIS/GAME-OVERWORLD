# Hearthmere faction quarter exports

3 faction quarters on the Hearthmere walk region:

- **The Roll Quarter** (The Hearthmere Roll, hearth kit), anchored on industrial in the layers funnel.
- **The Seven Towers** (Wardens of the Dusk Bell, hearth kit), anchored on place of worship in the layers funnel.
- **Glove-Table Hall** (The Common League, hearth kit), anchored on townhall in the layers funnel.

Every placement was settled on the triangle-exact ground and passed the clash gate on both walk grids: 513 for desktop and 257 for touch.

## Files

| File | Use |
|---|---|
| `bundle.json` | Source of truth for the exports: 79 placements, 68 kit pieces, a 168x123 terrain patch at 6 m, origin offset |
| `hearthmere_quarters.glb` | The quarters in one GLB (Y-up, metres, origin = bundle origin) |
| `pieces/*.glb` | One GLB per kit piece, origin at the footprint centre on the ground |
| `hearthmere_quarters_blender.py` | Run in Blender 4.x (Scripting tab, or `blender -P`). Set `TEX_DIR` at the top to the HOLLOW-MARCH-TEXTURES checkout |
| `hearthmere_quarters.sliptwin.json` | SlipCurve Digital Twin scene, 928 GameObjects |

## Rebuild

```
python3 tools/kitgen/hearth.py
HM_LAYERS=<hollow-march-layers>/data/hearthmere.json node tools/build_quarters.mjs hearthmere
node tools/export_quarters_bundle.mjs hearthmere
python3 tools/export_quarters.py hearthmere
node tools/test-quarters.mjs
```

The quarter plan is `data/plans/hearthmere.json`. The kit is generated, so edit `tools/kitgen/hearth.py` and rerun it rather than editing the kit JSON by hand.

## New in this region

- The Roll granary: brick ration hall, silo, mill wheel on the leat, queue rail and handprint seal at the counter door
- Four dusk belfries of the Wardens, bell hung open in the lantern stage, ropewalk stakes in the yard
- The Glove-Table Hall with the delegates' long table, a glove at every place, portable bells and double lanterns
- Workplaces for the ten capital tradesfolk and nine new Roll, Warden and League residents
- Lairs: flour cellar hatch, tile spill and fallen chimney, cold hearth

## Not yet verified

The Blender script compiles but has not been run in a real Blender install.

# Ember Gate faction quarter exports

One faction quarter on the Ember Gate walk region:

- **The Ember Gate** (Porters of the Ember Gate, ashgate kit), anchored on historic-environment in the layers funnel.

Every placement was settled on the triangle-exact ground and passed the clash gate on both walk grids: 513 for desktop and 257 for touch.

## Files

| File | Use |
|---|---|
| `bundle.json` | Source of truth for the exports: 28 placements, 48 kit pieces, a 79x74 terrain patch at 6 m, origin offset |
| `ember-gate_quarters.glb` | The quarters in one GLB (Y-up, metres, origin = bundle origin) |
| `pieces/*.glb` | One GLB per kit piece, origin at the footprint centre on the ground |
| `ember-gate_quarters_blender.py` | Run in Blender 4.x (Scripting tab, or `blender -P`). Set `TEX_DIR` at the top to the HOLLOW-MARCH-TEXTURES checkout |
| `ember-gate_quarters.sliptwin.json` | SlipCurve Digital Twin scene, 322 GameObjects |

## Rebuild

```
python3 tools/kitgen/ashgate.py
HM_LAYERS=<hollow-march-layers>/data/ember-gate.json node tools/build_quarters.mjs ember-gate
node tools/export_quarters_bundle.mjs ember-gate
python3 tools/export_quarters.py ember-gate
node tools/test-quarters.mjs
```

The quarter plan is `data/plans/ember-gate.json`. The kit is generated, so edit `tools/kitgen/ashgate.py` and rerun it rather than editing the kit JSON by hand.

## New in this region

- The Ember Gate: soot-black piers and brick arch over the mine road, toll house, carrying baskets and the cooling ash heap
- Ash baskets on stands as the Porters' repeated sign, ridge baskets and story notch-boards on the town
- Workplaces and five new residents: basket weaver, basket liner, toll collector, ash grader, gate midwife

## Not yet verified

The Blender script compiles but has not been run in a real Blender install.

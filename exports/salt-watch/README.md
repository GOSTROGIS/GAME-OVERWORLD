# Salt Watch faction quarter exports

One faction quarter on the Salt Watch walk region:

- **The Watch Gate** (The Bitter Guard, watch kit), anchored on trail:track in the layers funnel.

Every placement was settled on the triangle-exact ground and passed the clash gate on both walk grids: 513 for desktop and 257 for touch.

## Files

| File | Use |
|---|---|
| `bundle.json` | Source of truth for the exports: 31 placements, 46 kit pieces, a 96x83 terrain patch at 6 m, origin offset |
| `salt-watch_quarters.glb` | The quarters in one GLB (Y-up, metres, origin = bundle origin) |
| `pieces/*.glb` | One GLB per kit piece, origin at the footprint centre on the ground |
| `salt-watch_quarters_blender.py` | Run in Blender 4.x (Scripting tab, or `blender -P`). Set `TEX_DIR` at the top to the HOLLOW-MARCH-TEXTURES checkout |
| `salt-watch_quarters.sliptwin.json` | SlipCurve Digital Twin scene, 385 GameObjects |

## Rebuild

```
python3 tools/kitgen/watch.py
HM_LAYERS=<hollow-march-layers>/data/salt-watch.json node tools/build_quarters.mjs salt-watch
node tools/export_quarters_bundle.mjs salt-watch
python3 tools/export_quarters.py salt-watch
node tools/test-quarters.mjs
```

The quarter plan is `data/plans/salt-watch.json`. The kit is generated, so edit `tools/kitgen/watch.py` and rerun it rather than editing the kit JSON by hand.

## New in this region

- Kit `watch`: `watch_gate`, `sack_rack` and four workplaces (`brine_pan`, `mess_stove`, `caravan_check`, `magistrate_bench`).
- The catalog has no people or creatures for this region yet, so the workplaces stand unattended and there are no lairs.
- Roof charms on the faction's houses: a salt cone in a brass dish on the ridge (`salt_cone`, `salt_heap`) and crossed tasting spoons on the gables (`tasting_spoons`).
- The gate stands on the track nearest the arrival point, about 80 m off, so the player meets the checkpoint on arrival.

## Not yet verified

The Blender script compiles but has not been run in a real Blender install.

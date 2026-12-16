# White Wells faction quarter exports

One faction quarter on the White Wells walk region:

- **The Cistern Court** (Keepers of the White Wells, salt kit), anchored on open ground ahead of the arrival point.

Every placement was settled on the triangle-exact ground and passed the clash gate on both walk grids: 513 for desktop and 257 for touch.

## Files

| File | Use |
|---|---|
| `bundle.json` | Source of truth for the exports: 37 placements, 54 kit pieces, a 54x63 terrain patch at 6 m, origin offset |
| `white-wells_quarters.glb` | The quarters in one GLB (Y-up, metres, origin = bundle origin) |
| `pieces/*.glb` | One GLB per kit piece, origin at the footprint centre on the ground |
| `white-wells_quarters_blender.py` | Run in Blender 4.x (Scripting tab, or `blender -P`). Set `TEX_DIR` at the top to the HOLLOW-MARCH-TEXTURES checkout |
| `white-wells_quarters.sliptwin.json` | SlipCurve Digital Twin scene, 762 GameObjects |

## Rebuild

```
python3 tools/kitgen/salt.py
HM_LAYERS=<hollow-march-layers>/data/white-wells.json node tools/build_quarters.mjs white-wells
node tools/export_quarters_bundle.mjs white-wells
python3 tools/export_quarters.py white-wells
node tools/test-quarters.mjs
```

The quarter plan is `data/plans/white-wells.json`. The kit is generated, so edit `tools/kitgen/salt.py` and rerun it rather than editing the kit JSON by hand.

## New in this region

- Kit `salt`: `cistern_court`, `thirst_cairn`, ten workplaces (`brine_bench`, `shoe_last`, `shade_canopy`, `diary_stool`, `dew_net`, `salt_slab`, `well_lip`, `graft_bed`, `sun_clock`, `night_lamp`) and two lairs (`salt_hollow`, `dry_well`).
- Every catalog person of the region works at a station placed for their trade, and the ten pan creatures are split across three lairs.
- Roof charms on the faction's houses: a tin ration cup on the ridge (`ration_cup`) and a pouch of white stones on the gables (`stone_pouch`).
- The funnel has no well or spring feature near the town, so the court is anchored on open ground ahead of the arrival point (`{ "t": "spawn" }` anchor in the plan).

## Not yet verified

The Blender script compiles but has not been run in a real Blender install.

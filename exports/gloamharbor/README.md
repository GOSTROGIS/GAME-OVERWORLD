# Gloamharbor faction quarter exports

One faction quarter on the Gloamharbor walk region:

- **The Pilot Station** (The Drowned Pilots, harbour kit), anchored on pier in the layers funnel.

Every placement was settled on the triangle-exact ground and passed the clash gate on both walk grids: 513 for desktop and 257 for touch.

## Files

| File | Use |
|---|---|
| `bundle.json` | Source of truth for the exports: 32 placements, 54 kit pieces, a 92x78 terrain patch at 6 m, origin offset |
| `gloamharbor_quarters.glb` | The quarters in one GLB (Y-up, metres, origin = bundle origin) |
| `pieces/*.glb` | One GLB per kit piece, origin at the footprint centre on the ground |
| `gloamharbor_quarters_blender.py` | Run in Blender 4.x (Scripting tab, or `blender -P`). Set `TEX_DIR` at the top to the HOLLOW-MARCH-TEXTURES checkout |
| `gloamharbor_quarters.sliptwin.json` | SlipCurve Digital Twin scene, 774 GameObjects |

## Rebuild

```
python3 tools/kitgen/harbour.py
HM_LAYERS=<hollow-march-layers>/data/gloamharbor.json node tools/build_quarters.mjs gloamharbor
node tools/export_quarters_bundle.mjs gloamharbor
python3 tools/export_quarters.py gloamharbor
node tools/test-quarters.mjs
```

The quarter plan is `data/plans/gloamharbor.json`. The kit is generated, so edit `tools/kitgen/harbour.py` and rerun it rather than editing the kit JSON by hand.

## New in this region

- Kit `harbour`: `pilot_station`, `soul_board`, ten workplaces (`locker_bank`, `hull_section`, `flag_line`, `tally_lectern`, `curtain_frame`, `bilge_still`, `rubbing_stall`, `gangway_trestle`, `midwife_cot`, `cable_drum`) and two lairs (`rope_nest`, `wreck_hold`).
- Every catalog person of the region works at a station placed for their trade, and the ten harbour creatures are split across three lairs.
- Roof charms on the faction's houses: a cold pilot's lamp mast on the ridge (`pilot_mast`, `pilot_glow`) and a board of fare tags on the gables (`tag_board`).

## Not yet verified

The Blender script compiles but has not been run in a real Blender install.

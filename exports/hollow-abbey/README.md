# Hollow Abbey faction quarter exports

One faction quarter on the Hollow Abbey walk region:

- **The Shuttered Cloister** (The Abbey of the Last Clause, abbey kit), anchored on grass in the layers funnel.

Every placement was settled on the triangle-exact ground and passed the clash gate on both walk grids: 513 for desktop and 257 for touch.

## Files

| File | Use |
|---|---|
| `bundle.json` | Source of truth for the exports: 34 placements, 54 kit pieces, a 55x69 terrain patch at 6 m, origin offset |
| `hollow-abbey_quarters.glb` | The quarters in one GLB (Y-up, metres, origin = bundle origin) |
| `pieces/*.glb` | One GLB per kit piece, origin at the footprint centre on the ground |
| `hollow-abbey_quarters_blender.py` | Run in Blender 4.x (Scripting tab, or `blender -P`). Set `TEX_DIR` at the top to the HOLLOW-MARCH-TEXTURES checkout |
| `hollow-abbey_quarters.sliptwin.json` | SlipCurve Digital Twin scene, 578 GameObjects |

## Rebuild

```
python3 tools/kitgen/abbey.py
HM_LAYERS=<hollow-march-layers>/data/hollow-abbey.json node tools/build_quarters.mjs hollow-abbey
node tools/export_quarters_bundle.mjs hollow-abbey
python3 tools/export_quarters.py hollow-abbey
node tools/test-quarters.mjs
```

The quarter plan is `data/plans/hollow-abbey.json`. The kit is generated, so edit `tools/kitgen/abbey.py` and rerun it rather than editing the kit JSON by hand.

## New in this region

- Kit `abbey`: `rain_chapel`, `shuttered_sentence`, ten workplaces (`page_rack`, `candle_box`, `organ_pipes`, `herb_bed`, `joiner_bench`, `slate_sort`, `darn_frame`, `illuminator_desk`, `bell_rope_frame`, `name_slab`) and two lairs (`folio_heap`, `crypt_vent`).
- Every catalog person of the region works at a station placed for their trade, and the ten abbey creatures are split across three lairs.
- Roof charms on the faction's houses: an iron open book on the ridge (`clause_book`) and shutters closed over the sentence on the gables (`clause_shutter`).

## Not yet verified

The Blender script compiles but has not been run in a real Blender install.

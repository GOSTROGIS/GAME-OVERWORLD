# Rushlight Fen faction quarter exports

One faction quarter on the Rushlight Fen walk region:

- **The Sorting House** (The Rushlight Post, post kit), anchored on pier in the layers funnel.

Every placement was settled on the triangle-exact ground and passed the clash gate on both walk grids: 513 for desktop and 257 for touch.

## Files

| File | Use |
|---|---|
| `bundle.json` | Source of truth for the exports: 36 placements, 46 kit pieces, a 82x96 terrain patch at 6 m, origin offset |
| `rushlight-fen_quarters.glb` | The quarters in one GLB (Y-up, metres, origin = bundle origin) |
| `pieces/*.glb` | One GLB per kit piece, origin at the footprint centre on the ground |
| `rushlight-fen_quarters_blender.py` | Run in Blender 4.x (Scripting tab, or `blender -P`). Set `TEX_DIR` at the top to the HOLLOW-MARCH-TEXTURES checkout |
| `rushlight-fen_quarters.sliptwin.json` | SlipCurve Digital Twin scene, 473 GameObjects |

## Rebuild

```
python3 tools/kitgen/post.py
HM_LAYERS=<hollow-march-layers>/data/rushlight-fen.json node tools/build_quarters.mjs rushlight-fen
node tools/export_quarters_bundle.mjs rushlight-fen
python3 tools/export_quarters.py rushlight-fen
node tools/test-quarters.mjs
```

The quarter plan is `data/plans/rushlight-fen.json`. The kit is generated, so edit `tools/kitgen/post.py` and rerun it rather than editing the kit JSON by hand.

## New in this region

- Kit `post`: `sorting_house`, `rushlight_box` and four workplaces (`lamp_filling`, `word_sieve`, `seal_table`, `duckboard_stack`).
- The catalog has no people or creatures for this region yet, so the workplaces stand unattended and there are no lairs.
- Roof charms on the faction's houses: a smoke hood on the ridge (`smoke_hood`) and a lit post slot on the gables (`post_slot`, `post_wick`).

## Not yet verified

The Blender script compiles but has not been run in a real Blender install.

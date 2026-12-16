# White Meridian faction quarter exports

One faction quarter on the White Meridian walk region:

- **The Hour House** (The Exiles of Noon, meridian kit), anchored on park in the layers funnel.

Every placement was settled on the triangle-exact ground and passed the clash gate on both walk grids: 513 for desktop and 257 for touch.

## Files

| File | Use |
|---|---|
| `bundle.json` | Source of truth for the exports: 31 placements, 48 kit pieces, a 82x85 terrain patch at 6 m, origin offset |
| `white-meridian_quarters.glb` | The quarters in one GLB (Y-up, metres, origin = bundle origin) |
| `pieces/*.glb` | One GLB per kit piece, origin at the footprint centre on the ground |
| `white-meridian_quarters_blender.py` | Run in Blender 4.x (Scripting tab, or `blender -P`). Set `TEX_DIR` at the top to the HOLLOW-MARCH-TEXTURES checkout |
| `white-meridian_quarters.sliptwin.json` | SlipCurve Digital Twin scene, 509 GameObjects |

## Rebuild

```
python3 tools/kitgen/meridian.py
HM_LAYERS=<hollow-march-layers>/data/white-meridian.json node tools/build_quarters.mjs white-meridian
node tools/export_quarters_bundle.mjs white-meridian
python3 tools/export_quarters.py white-meridian
node tools/test-quarters.mjs
```

The quarter plan is `data/plans/white-meridian.json`. The kit is generated, so edit `tools/kitgen/meridian.py` and rerun it rather than editing the kit JSON by hand.

## New in this region

- One quarter: the Exiles of Noon around their hour house, a bleached stone house with a great brass gnomon on its roof, in the park nearest arrival.
- Five proposed residents work the quarter, among them Lida Parry, Speaker beneath the dial; their Codex briefs are in docs/codex-briefs.

## Not yet verified

The Blender script compiles but has not been run in a real Blender install.

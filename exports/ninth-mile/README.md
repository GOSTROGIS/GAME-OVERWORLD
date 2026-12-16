# Ninth Mile faction quarter exports

One faction quarter on the Ninth Mile walk region:

- **Ninth Mile Inn** (The Widows of the Ninth Mile, inn kit), anchored on open ground ahead of the arrival point.

Every placement was settled on the triangle-exact ground and passed the clash gate on both walk grids: 513 for desktop and 257 for touch.

## Files

| File | Use |
|---|---|
| `bundle.json` | Source of truth for the exports: 26 placements, 46 kit pieces, a 91x62 terrain patch at 6 m, origin offset |
| `ninth-mile_quarters.glb` | The quarters in one GLB (Y-up, metres, origin = bundle origin) |
| `pieces/*.glb` | One GLB per kit piece, origin at the footprint centre on the ground |
| `ninth-mile_quarters_blender.py` | Run in Blender 4.x (Scripting tab, or `blender -P`). Set `TEX_DIR` at the top to the HOLLOW-MARCH-TEXTURES checkout |
| `ninth-mile_quarters.sliptwin.json` | SlipCurve Digital Twin scene, 323 GameObjects |

## Rebuild

```
python3 tools/kitgen/inn.py
HM_LAYERS=<hollow-march-layers>/data/ninth-mile.json node tools/build_quarters.mjs ninth-mile
node tools/export_quarters_bundle.mjs ninth-mile
python3 tools/export_quarters.py ninth-mile
node tools/test-quarters.mjs
```

The quarter plan is `data/plans/ninth-mile.json`. The kit is generated, so edit `tools/kitgen/inn.py` and rerun it rather than editing the kit JSON by hand.

## New in this region

- One quarter: the Widows of the Ninth Mile around their milestone inn, its porch laid with the empty table for travellers lost between milestones, just ahead of arrival.
- Five proposed residents work the quarter, among them Dolly Warmwell, Mistress of the empty table; their Codex briefs are in docs/codex-briefs.

## Not yet verified

The Blender script compiles but has not been run in a real Blender install.

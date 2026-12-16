# Unclaimed Fields faction quarter exports

One faction quarter on the Unclaimed Fields walk region:

- **The Letter Archive** (The Company of Unclaimed Dead, tithe kit), anchored on open ground ahead of the arrival point.

Every placement was settled on the triangle-exact ground and passed the clash gate on both walk grids: 513 for desktop and 257 for touch.

## Files

| File | Use |
|---|---|
| `bundle.json` | Source of truth for the exports: 25 placements, 48 kit pieces, a 46x86 terrain patch at 6 m, origin offset |
| `unclaimed-fields_quarters.glb` | The quarters in one GLB (Y-up, metres, origin = bundle origin) |
| `pieces/*.glb` | One GLB per kit piece, origin at the footprint centre on the ground |
| `unclaimed-fields_quarters_blender.py` | Run in Blender 4.x (Scripting tab, or `blender -P`). Set `TEX_DIR` at the top to the HOLLOW-MARCH-TEXTURES checkout |
| `unclaimed-fields_quarters.sliptwin.json` | SlipCurve Digital Twin scene, 286 GameObjects |

## Rebuild

```
python3 tools/kitgen/tithe.py
HM_LAYERS=<hollow-march-layers>/data/unclaimed-fields.json node tools/build_quarters.mjs unclaimed-fields
node tools/export_quarters_bundle.mjs unclaimed-fields
python3 tools/export_quarters.py unclaimed-fields
node tools/test-quarters.mjs
```

The quarter plan is `data/plans/unclaimed-fields.json`. The kit is generated, so edit `tools/kitgen/tithe.py` and rerun it rather than editing the kit JSON by hand.

## New in this region

- One quarter: the Grave Tithe around their letter archive, a cart shed with the letter cart under it and a stone archive of unsent letters, at arrival.
- Six proposed residents work the quarter, among them Sera Dusk, Marshal of the letter cart; their Codex briefs are in docs/codex-briefs.

## Not yet verified

The Blender script compiles but has not been run in a real Blender install.

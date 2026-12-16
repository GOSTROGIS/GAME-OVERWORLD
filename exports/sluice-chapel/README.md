# Sluice Chapel faction quarter exports

One faction quarter on the Sluice Chapel walk region:

- **The Sluice Chapel** (The Lock Brethren, sluice kit), anchored on place of worship in the layers funnel.

Every placement was settled on the triangle-exact ground and passed the clash gate on both walk grids: 513 for desktop and 257 for touch.

## Files

| File | Use |
|---|---|
| `bundle.json` | Source of truth for the exports: 28 placements, 48 kit pieces, a 81x76 terrain patch at 6 m, origin offset |
| `sluice-chapel_quarters.glb` | The quarters in one GLB (Y-up, metres, origin = bundle origin) |
| `pieces/*.glb` | One GLB per kit piece, origin at the footprint centre on the ground |
| `sluice-chapel_quarters_blender.py` | Run in Blender 4.x (Scripting tab, or `blender -P`). Set `TEX_DIR` at the top to the HOLLOW-MARCH-TEXTURES checkout |
| `sluice-chapel_quarters.sliptwin.json` | SlipCurve Digital Twin scene, 218 GameObjects |

## Rebuild

```
python3 tools/kitgen/sluice.py
HM_LAYERS=<hollow-march-layers>/data/sluice-chapel.json node tools/build_quarters.mjs sluice-chapel
node tools/export_quarters_bundle.mjs sluice-chapel
python3 tools/export_quarters.py sluice-chapel
node tools/test-quarters.mjs
```

The quarter plan is `data/plans/sluice-chapel.json`. The kit is generated, so edit `tools/kitgen/sluice.py` and rerun it rather than editing the kit JSON by hand.

## New in this region

- One quarter: the Lock Brethren around their sluice chapel, a stone chapel over a lock chamber with iron singing pipes through its roof, by the place of worship nearest arrival.
- Five proposed residents work the quarter, among them Anka Mire, Voice of the lowest gate; their Codex briefs are in docs/codex-briefs.

## Not yet verified

The Blender script compiles but has not been run in a real Blender install.

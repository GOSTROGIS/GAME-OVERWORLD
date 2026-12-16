# Ebb Strand faction quarter exports

One faction quarter on the Ebb Strand walk region:

- **The Cord Archive** (Mothers of the Ebb, cord kit), anchored on social facility in the layers funnel.

Every placement was settled on the triangle-exact ground and passed the clash gate on both walk grids: 513 for desktop and 257 for touch.

## Files

| File | Use |
|---|---|
| `bundle.json` | Source of truth for the exports: 27 placements, 48 kit pieces, a 73x65 terrain patch at 6 m, origin offset |
| `ebb-strand_quarters.glb` | The quarters in one GLB (Y-up, metres, origin = bundle origin) |
| `pieces/*.glb` | One GLB per kit piece, origin at the footprint centre on the ground |
| `ebb-strand_quarters_blender.py` | Run in Blender 4.x (Scripting tab, or `blender -P`). Set `TEX_DIR` at the top to the HOLLOW-MARCH-TEXTURES checkout |
| `ebb-strand_quarters.sliptwin.json` | SlipCurve Digital Twin scene, 361 GameObjects |

## Rebuild

```
python3 tools/kitgen/cord.py
HM_LAYERS=<hollow-march-layers>/data/ebb-strand.json node tools/build_quarters.mjs ebb-strand
node tools/export_quarters_bundle.mjs ebb-strand
python3 tools/export_quarters.py ebb-strand
node tools/test-quarters.mjs
```

The quarter plan is `data/plans/ebb-strand.json`. The kit is generated, so edit `tools/kitgen/cord.py` and rerun it rather than editing the kit JSON by hand.

## New in this region

- One quarter: the Tide Mothers around their cord archive, a plank house on shingle steps whose porch rail is hung with knotted birth cords, by the lying-in house nearest arrival.
- Six proposed residents work the quarter, among them Liria Whelp, Keeper of the birth cords; their Codex briefs are in docs/codex-briefs.

## Not yet verified

The Blender script compiles but has not been run in a real Blender install.

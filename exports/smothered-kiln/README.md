# Smothered Kiln faction quarter exports

Two faction quarters on the Smothered Kiln walk region:

- **Vigil Dormitory** (The Vigil of Cold Ash, steampunk kit), anchored on the contaminated site in the layers funnel.
- **The Pit** (The Pit of the Ninth Hour, demonic cyberpunk kit), on the quarry floor.

Every placement was settled on the triangle-exact ground and passed the clash gate on both walk grids: 513 for desktop and 257 for touch.

## Files

| File | Use |
|---|---|
| `bundle.json` | Source of truth for the exports: 69 placements, 35 kit pieces, a 54x114 terrain patch at 6 m, origin offset |
| `smothered-kiln_quarters.glb` | Both quarters in one GLB (Y-up, metres, origin = bundle origin) |
| `pieces/*.glb` | One GLB per kit piece, origin at the footprint centre on the ground |
| `smothered-kiln_quarters_blender.py` | Run in Blender 4.x (Scripting tab, or `blender -P`). Set `TEX_DIR` at the top to the HOLLOW-MARCH-TEXTURES checkout |
| `smothered-kiln_quarters.sliptwin.json` | SlipCurve Digital Twin scene, 512 GameObjects |

## Rebuild

```
HM_LAYERS=<hollow-march-layers>/data/smothered-kiln.json node tools/build_quarters.mjs smothered-kiln
node tools/export_quarters_bundle.mjs smothered-kiln
python3 tools/export_quarters.py smothered-kiln
node tools/test-quarters.mjs
```

## New in this region

- Kit pieces: `vigil_dormitory`, `kiln_bed`, `clay_bath`, `blanket_rack`, `frost_cistern`, `vigil_lamp` (steampunk) and `inverted_chapel`, `halo_ring_post`, `breath_ledger`, `signal_mast`, `cable_drift`, `pit_vent` (demonic cyberpunk).
- Shape `ring` (flat torus) in all three builders: the browser, GLB and Blender.
- Ambient: `pit_vent` pieces breathe sparks and light the chapel apron.
- No road enters the quarry, so two banners flank the chapel approach instead.

## Not yet verified

The Blender script compiles but has not been run in a real Blender install.

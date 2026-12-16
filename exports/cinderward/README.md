# Cinderward faction quarter exports

Two faction quarters on the Cinderward walk region: Kiln Rows (Black Kiln Compact) and Rivet Hospice (Rivet Hospice). Every placement was settled on the triangle-exact ground and passed the clash gate (no allowlist, no override flag).

## Files

| File | Use |
|---|---|
| `bundle.json` | Source of truth for the exports: 73 placements, 28 kit pieces, a 169x132 terrain patch at 6 m, origin offset |
| `cinderward_quarters.glb` | Both quarters in one GLB (Y-up, metres, origin = bundle origin) |
| `pieces/*.glb` | One GLB per steampunk kit piece, origin at the footprint centre on the ground |
| `cinderward_quarters_blender.py` | Run in Blender 4.x (Scripting tab, or `blender -P`). Builds one collection per kit piece and places linked instances, plus the terrain patch. Set `TEX_DIR` at the top to the HOLLOW-MARCH-TEXTURES checkout for box-projected materials |
| `cinderward_quarters.sliptwin.json` | SlipCurve Digital Twin scene, 565 GameObjects. Passes SlipCurve's `validate`. Footprint box colliders are included but inactive |
| `kit-sheet.png` | Contact sheet of the 19 Cinderward pieces (the kit has since grown to 25) |

## Rebuild

```
python3 tools/build_territories.py
node tools/build_quarters.mjs cinderward
node tools/export_quarters_bundle.mjs cinderward
python3 tools/export_quarters.py cinderward
node tools/test-quarters.mjs
```

## Frames

- Kit data: x = width, y = up, z = front.
- Three.js: local z = -front.
- Blender: Z-up, y = front (the script converts).
- SlipCurve / Unity: Y-up, left-handed, z = north, rotY = -yaw in degrees.

## Not yet verified

The Blender script compiles but has not been run in a real Blender install.

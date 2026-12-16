# Rootshade faction quarter exports

One faction quarter on the Rootshade walk region:

- **The Lift Head** (The Choir Beneath the Roots, roots kit), anchored on gallery in the layers funnel.

Every placement was settled on the triangle-exact ground and passed the clash gate on both walk grids: 513 for desktop and 257 for touch.

## Files

| File | Use |
|---|---|
| `bundle.json` | Source of truth for the exports: 27 placements, 47 kit pieces, a 54x73 terrain patch at 6 m, origin offset |
| `rootshade_quarters.glb` | The quarters in one GLB (Y-up, metres, origin = bundle origin) |
| `pieces/*.glb` | One GLB per kit piece, origin at the footprint centre on the ground |
| `rootshade_quarters_blender.py` | Run in Blender 4.x (Scripting tab, or `blender -P`). Set `TEX_DIR` at the top to the HOLLOW-MARCH-TEXTURES checkout |
| `rootshade_quarters.sliptwin.json` | SlipCurve Digital Twin scene, 344 GameObjects |

## Rebuild

```
python3 tools/kitgen/roots.py
HM_LAYERS=<hollow-march-layers>/data/rootshade.json node tools/build_quarters.mjs rootshade
node tools/export_quarters_bundle.mjs rootshade
python3 tools/export_quarters.py rootshade
node tools/test-quarters.mjs
```

The quarter plan is `data/plans/rootshade.json`. The kit is generated, so edit `tools/kitgen/roots.py` and rerun it rather than editing the kit JSON by hand.

## New in this region

- The lift head: timber headframe and wheel house over the cellar shaft, lift cage on its chain, pear beds at the rim
- Listening bowls with hanging roots as the Choir's repeated sign, ridge bowls and gable root fringes on the town
- Workplaces and five new residents: graft nurse, dark-pear grower, blind fruit buyer, lift operator, choir mistress

## Not yet verified

The Blender script compiles but has not been run in a real Blender install.

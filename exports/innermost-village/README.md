# Innermost Village faction quarter exports

One faction quarter on the Innermost Village walk region:

- **The Innermost Village** (Princes of the Living Dark, body-architecture kit), anchored on the place of worship in the layers funnel, with the wing canopy as its landmark.

Every placement was settled on the triangle-exact ground and passed the clash gate on both walk grids: 513 for desktop and 257 for touch.

## Files

| File | Use |
|---|---|
| `bundle.json` | Source of truth for the exports: 50 placements, 47 kit pieces, a 95x92 terrain patch at 6 m, origin offset |
| `innermost-village_quarters.glb` | The quarter in one GLB (Y-up, metres, origin = bundle origin) |
| `pieces/*.glb` | One GLB per kit piece, origin at the footprint centre on the ground |
| `innermost-village_quarters_blender.py` | Run in Blender 4.x (Scripting tab, or `blender -P`). Set `TEX_DIR` at the top to the HOLLOW-MARCH-TEXTURES checkout |
| `innermost-village_quarters.sliptwin.json` | SlipCurve Digital Twin scene, 663 GameObjects |

## Rebuild

```
python3 tools/kitgen/body_architecture.py
HM_LAYERS=<hollow-march-layers>/data/innermost-village.json node tools/build_quarters.mjs innermost-village
node tools/export_quarters_bundle.mjs innermost-village
python3 tools/export_quarters.py innermost-village
node tools/test-quarters.mjs
```

The quarter plan is `data/plans/innermost-village.json`. The kit is generated, so edit `tools/kitgen/body_architecture.py` and rerun it rather than editing `data/kits/body-architecture.json` by hand.

## New in this region

- Kit `body-architecture`: `wing_canopy`, `fold_shrine`, `nursery_wall`, `limb_rack`, `reed_press`, `copy_desk`, `night_post`.
- Roof charms on the faction's houses: pale ribs over the ridge (`rib_crest`) and a folded wing with a cold eye on the gables (`wing_fold`, `wing_eye`).
- Glow kind `pale` for the cold eyes.
- The catalog has no people or enemies placed in this region yet, so the quarter has workplaces but no workers and no lairs.

## Not yet verified

The Blender script compiles but has not been run in a real Blender install.

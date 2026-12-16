# Mirror Salt faction quarter exports

2 faction quarters on the Mirror Salt walk region:

- **The Pane Court** (The Glass Witnesses, pane kit), anchored on townhall in the layers funnel.
- **The Pane Theatre** (The Black Signal, pane kit), anchored on industrial in the layers funnel.

Every placement was settled on the triangle-exact ground and passed the clash gate on both walk grids: 513 for desktop and 257 for touch.

## Files

| File | Use |
|---|---|
| `bundle.json` | Source of truth for the exports: 48 placements, 51 kit pieces, a 135x80 terrain patch at 6 m, origin offset |
| `mirror-salt_quarters.glb` | The quarters in one GLB (Y-up, metres, origin = bundle origin) |
| `pieces/*.glb` | One GLB per kit piece, origin at the footprint centre on the ground |
| `mirror-salt_quarters_blender.py` | Run in Blender 4.x (Scripting tab, or `blender -P`). Set `TEX_DIR` at the top to the HOLLOW-MARCH-TEXTURES checkout |
| `mirror-salt_quarters.sliptwin.json` | SlipCurve Digital Twin scene, 409 GameObjects |

## Rebuild

```
python3 tools/kitgen/pane.py
HM_LAYERS=<hollow-march-layers>/data/mirror-salt.json node tools/build_quarters.mjs mirror-salt
node tools/export_quarters_bundle.mjs mirror-salt
python3 tools/export_quarters.py mirror-salt
node tools/test-quarters.mjs
```

The quarter plan is `data/plans/mirror-salt.json`. The kit is generated, so edit `tools/kitgen/pane.py` and rerun it rather than editing the kit JSON by hand.

## New in this region

- Kit `pane`, two factions. Glass Witnesses: `pane_court`, `witness_pane` and three workplaces (`shorthand_desk`, `silversmith_bench`, `mirror_cabinet`). Black Signal: `pane_theatre`, `ribbon_mast` and four workplaces (`conductor_podium`, `singing_cage`, `hand_rig`, `signature_ledger`).
- One pane of the court ring is cracked, with a single cable and a red seam through the crack: the thread that runs from the Witnesses to the Signal behind their pane.
- The catalog has no people or creatures for this region yet, so the workplaces stand unattended and there are no lairs.
- Roof charms: the Witnesses' houses carry a glaring salt pane on the ridge and an oath mirror on the gables (`salt_pane`, `oath_mirror`). The Signal's houses carry a horn mast on the ridge and the cyan and fuchsia ribbons on the gables (`signal_horn`, `ribbon_cyan`, `ribbon_fuchsia`).
- New glowing surfaces `cyan_seam` and `fuchsia_seam` carry the two ribbons.

## Not yet verified

The Blender script compiles but has not been run in a real Blender install.

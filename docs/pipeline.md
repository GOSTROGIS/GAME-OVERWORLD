# Production Pipeline — SlipCurve GIS → Digital Twin → Blender → Web

> Honest-state document: a step is only claimed working when it has been
> checked in code or run end-to-end. Gaps are named, not papered over.

## Intended route

```
Real place (chosen per faction)
  └─ SlipCurve GIS extraction (Landbraid funnel catalogue / CONSULTING data)
       └─ normalized skeleton: terrain heightfield, water, forest, roads,
          building massing  (GeoJSON + heightfield, provenance + licence)
            └─ SlipCurve digital twin (scene hierarchy, authoring)
                 └─ Blender refinement (massing → architecture, props, LODs)
                      └─ web runtime geometry (glTF / baked JSON, Three.js)
                           └─ GAME-OVERWORLD atlas + proof regions (Pages)
```

Where SlipCurve/Landbraid data does not cover a chosen place, free/open
sources fill the gap: OpenStreetMap (ODbL, © OpenStreetMap contributors) for
buildings/roads/water/forest, and public DEM/terrain tiles for elevation.
Every baked dataset records source, licence, attribution, bbox, and fetch date
in `data/world.json` / region metadata.

## Known anchors (verified from source, 2026-12-13)

- GAME already carries a SlipCurve seed catalogue:
  `packages/content/manifests/slipcurve-seeds/` (1,087 records; 214 accepted
  seeds, 768 quarantined, 105 rejected; coordinate contract SlipCurve Z-up
  metres → Sable Reach Y-up metres, `(x,y,z)->(x,z,y)`).
- GAME's Sable Reach atlas (`packages/content/manifests/sable-reach.*`) is a
  fictional modeled atlas (16,384 × 12,288 m local engineering grid, 8 m
  terrain cells) — synthetic geography, **not** a real-place extraction.
- SlipCurve GIS renders 2D/3D basemaps natively including scene layers, and
  the Landbraid funnel catalogue publishes gzipped
  (`landbraid/data/catalog-map.json.gz` in slipcurve-samples).
- SlipCurve's Digital Twin Creator authors/simulates/exports playable builds
  and opens native Unity project folders.

## Gaps to close (exact)

- [ ] Confirm the deployed SlipCurve route that exports a real-place 3D
      basemap skeleton (terrain + buildings + forest + hydro + roads) in a
      form this repo can consume; until checked in code, do not claim it.
- [ ] Blender availability/version on the build VM; headless refinement
      script contract (massing in → LOD glTF out).
- [ ] Tiling/streaming budget for region-scale geometry on GitHub Pages.
- [ ] Funnel catalogue coverage check per chosen real place (which layers
      exist for that bbox, under what licence).

This file is updated as each gap is verified or closed.

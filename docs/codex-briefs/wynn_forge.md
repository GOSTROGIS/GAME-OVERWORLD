# Wynn Forge: Codex design brief

Status: proposed for The Exiles of Noon, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Counterfeit watchmaker, The Exiles of Noon, White Meridian
- **Works at:** the `watch_bench` workplace in the faction's quarter
- **Look:** jeweller's loupe on a band, fingerless gloves, a waistcoat sewn with a dozen watch pockets, one watch on each wrist showing different hours
- **Story:** Makes watches that keep a noon that comes later, for those whose shadows need time to catch up.
- **At work:** bent over the bench, loupe down, setting a tiny gear

The Exiles of Noon: At the meridian a shadow must stand beneath its owner at noon; those whose shadows stray live beyond the last dial. A dial field, an hour house, a shallow camp of shade awnings.

## Prompt for Codex

Design and sculpt Wynn Forge, the counterfeit watchmaker of The Exiles of Noon in The Hollow
March. Build from this description: jeweller's loupe on a band, fingerless gloves, a waistcoat sewn with a dozen watch pockets, one watch on each wrist showing different hours. Makes watches that keep a noon that comes later, for those whose shadows need time to catch up.

1. Paint a concept first: full figure, front, in the March's painted style, a
   rotting industrial-era world (iron, oilcloth, rust, damp timber, lamp smoke).
   Not medieval. No armour, crowns or fantasy trim, and no modern logos or
   lettering. Then paint the rear view.
2. The silhouette must read at 30 m in grey light. Give them one shape that is
   theirs alone, taken from the look above (the tool, the hat or the load they
   carry), and keep it in proportion to a working adult about 1.7 m tall.
3. Build the model on the people studio's actor rig with these joints, named
   exactly, so the walk can pose it: Root, Spine, Head, Thigh.-1, Shin.-1, Foot.-1, Thigh.1, Shin.1, Foot.1, Arm.-1, Forearm.-1, Hand.-1, Arm.1, Forearm.1, Hand.1. Rest pose: standing, arms
   relaxed at the sides. Hands and the main tool must be separate enough to
   pose.
4. Keep it lean enough for a crowd: textures at 1024 px, one material set. The
   overworld compresses the model with meshopt and WebP on import.
5. Pose evidence: render one combat pose and one at-work pose (bent over the bench, loupe down, setting a tiny gear).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/wynn_forge/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit wynn_forge`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "wynn_forge",
  "name": "Wynn Forge",
  "role": "Counterfeit watchmaker",
  "look": "jeweller's loupe on a band, fingerless gloves, a waistcoat sewn with a dozen watch pockets, one watch on each wrist showing different hours",
  "region": "White Meridian",
  "variant": 0,
  "factionId": "noon_exiles",
  "story": "Makes watches that keep a noon that comes later, for those whose shadows need time to catch up."
}
```

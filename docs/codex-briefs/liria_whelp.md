# Liria Whelp: Codex design brief

Status: proposed for The Tide Mothers, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Keeper of the birth cords, The Tide Mothers, Ebb Strand
- **Works at:** the `cord_table` workplace in the faction's quarter
- **Look:** heavy and grey-plaited, a salt-stiff shawl over a midwife's apron, hundreds of short cords knotted through the shawl fringe, a bone fid at the belt
- **Story:** Has tied every birth cord on the strand for forty years, and keeps a second knot ready for each of them.
- **At work:** seated at the table, running a cord through her fingers to read its knot

The Tide Mothers: The Mothers know a sailor by the knot of the cord they tied at birth, and keep a second knot for anyone the sea sends back. Shingle steps, a sail loft, a cord archive.

## Prompt for Codex

Design and sculpt Liria Whelp, the keeper of the birth cords of The Tide Mothers in The Hollow
March. Build from this description: heavy and grey-plaited, a salt-stiff shawl over a midwife's apron, hundreds of short cords knotted through the shawl fringe, a bone fid at the belt. Has tied every birth cord on the strand for forty years, and keeps a second knot ready for each of them.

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
5. Pose evidence: render one combat pose and one at-work pose (seated at the table, running a cord through her fingers to read its knot).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/liria_whelp/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit liria_whelp`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "liria_whelp",
  "name": "Liria Whelp",
  "role": "Keeper of the birth cords",
  "look": "heavy and grey-plaited, a salt-stiff shawl over a midwife's apron, hundreds of short cords knotted through the shawl fringe, a bone fid at the belt",
  "region": "Ebb Strand",
  "variant": 0,
  "factionId": "tide_mothers",
  "story": "Has tied every birth cord on the strand for forty years, and keeps a second knot ready for each of them."
}
```

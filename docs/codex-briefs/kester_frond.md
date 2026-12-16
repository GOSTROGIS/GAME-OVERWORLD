# Kester Frond: Codex design brief

Status: proposed for The Tide Mothers, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Kelp disentangler, The Tide Mothers, Ebb Strand
- **Works at:** the `kelp_frame` workplace in the faction's quarter
- **Look:** oilskin trousers green to the hip, a bone comb in each hand, kelp shreds caught in the beard
- **Story:** Combs the drowned out of the kelp, and once found a cord in it with a knot nobody on the strand had tied.
- **At work:** combing a long strand of kelp down the frame

The Tide Mothers: The Mothers know a sailor by the knot of the cord they tied at birth, and keep a second knot for anyone the sea sends back. Shingle steps, a sail loft, a cord archive.

## Prompt for Codex

Design and sculpt Kester Frond, the kelp disentangler of The Tide Mothers in The Hollow
March. Build from this description: oilskin trousers green to the hip, a bone comb in each hand, kelp shreds caught in the beard. Combs the drowned out of the kelp, and once found a cord in it with a knot nobody on the strand had tied.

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
5. Pose evidence: render one combat pose and one at-work pose (combing a long strand of kelp down the frame).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/kester_frond/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit kester_frond`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "kester_frond",
  "name": "Kester Frond",
  "role": "Kelp disentangler",
  "look": "oilskin trousers green to the hip, a bone comb in each hand, kelp shreds caught in the beard",
  "region": "Ebb Strand",
  "variant": 0,
  "factionId": "tide_mothers",
  "story": "Combs the drowned out of the kelp, and once found a cord in it with a knot nobody on the strand had tied."
}
```

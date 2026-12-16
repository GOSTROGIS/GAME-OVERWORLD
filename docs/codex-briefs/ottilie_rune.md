# Ottilie Rune: Codex design brief

Status: proposed for The Tide Mothers, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Midwife, The Tide Mothers, Ebb Strand
- **Works at:** the `lying_in_bed` workplace in the faction's quarter
- **Look:** sleeves pinned high, a canvas bag of clean linen across the body, scrubbed red forearms, hair under a knotted cloth
- **Story:** Ties the first knot at every birth, and is called to the shingle whenever the sea sends a body back.
- **At work:** leaning over the lying-in bed, linen folded over one arm

The Tide Mothers: The Mothers know a sailor by the knot of the cord they tied at birth, and keep a second knot for anyone the sea sends back. Shingle steps, a sail loft, a cord archive.

## Prompt for Codex

Design and sculpt Ottilie Rune, the midwife of The Tide Mothers in The Hollow
March. Build from this description: sleeves pinned high, a canvas bag of clean linen across the body, scrubbed red forearms, hair under a knotted cloth. Ties the first knot at every birth, and is called to the shingle whenever the sea sends a body back.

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
5. Pose evidence: render one combat pose and one at-work pose (leaning over the lying-in bed, linen folded over one arm).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/ottilie_rune/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit ottilie_rune`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "ottilie_rune",
  "name": "Ottilie Rune",
  "role": "Midwife",
  "look": "sleeves pinned high, a canvas bag of clean linen across the body, scrubbed red forearms, hair under a knotted cloth",
  "region": "Ebb Strand",
  "variant": 0,
  "factionId": "tide_mothers",
  "story": "Ties the first knot at every birth, and is called to the shingle whenever the sea sends a body back."
}
```

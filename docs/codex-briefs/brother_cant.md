# Brother Cant: Codex design brief

Status: proposed for The Ninth Hour, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Reader of appeals, The Ninth Hour, Smothered Kiln
- **Works at:** the `signal_mast` workplace in the faction's quarter
- **Look:** wiry, a wedding sash over a hospice gown, a bundle of appeals tied with cable, eyes milk-white
- **Story:** Reads the appeals that come down the cables aloud to the kneeling twenty, and decides which ones the Pit will hear.
- **At work:** reading from an unrolled appeal at the mast foot

The Ninth Hour: Twenty demons kneel beneath inverted iron halos; at the ninth stroke they sing a black mass in patients' voices. An inverted chapel in the pit below the kiln.

## Prompt for Codex

Design and sculpt Brother Cant, the reader of appeals of The Ninth Hour in The Hollow
March. Build from this description: wiry, a wedding sash over a hospice gown, a bundle of appeals tied with cable, eyes milk-white. Reads the appeals that come down the cables aloud to the kneeling twenty, and decides which ones the Pit will hear.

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
5. Pose evidence: render one combat pose and one at-work pose (reading from an unrolled appeal at the mast foot).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/brother_cant/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit brother_cant`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "brother_cant",
  "name": "Brother Cant",
  "role": "Reader of appeals",
  "look": "wiry, a wedding sash over a hospice gown, a bundle of appeals tied with cable, eyes milk-white",
  "region": "Smothered Kiln",
  "variant": 0,
  "factionId": "ninth_hour",
  "story": "Reads the appeals that come down the cables aloud to the kneeling twenty, and decides which ones the Pit will hear."
}
```

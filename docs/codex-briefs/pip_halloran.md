# Pip Halloran: Codex design brief

Status: proposed for The Synod of the First Light, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Finch tuner, The Synod of the First Light, Pale Measure
- **Works at:** the `finch_aviary` workplace in the faction's quarter
- **Look:** small and quick, brass tuning fork behind one ear, waistcoat with seed in every pocket, feather-down on the shoulders
- **Story:** Tunes the finches to sing at the exact pitch of dawn, and has one that sings a note no one has heard before.
- **At work:** one hand on the aviary bars, tuning fork raised to the cage

The Synod of the First Light: The Synod keeps a sliver of dawn behind smoked glass, and pilgrims still bring barley to see whether the seed will take. White stone terraces, black glass, incomplete brass halos.

## Prompt for Codex

Design and sculpt Pip Halloran, the finch tuner of The Synod of the First Light in The Hollow
March. Build from this description: small and quick, brass tuning fork behind one ear, waistcoat with seed in every pocket, feather-down on the shoulders. Tunes the finches to sing at the exact pitch of dawn, and has one that sings a note no one has heard before.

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
5. Pose evidence: render one combat pose and one at-work pose (one hand on the aviary bars, tuning fork raised to the cage).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/pip_halloran/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit pip_halloran`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "pip_halloran",
  "name": "Pip Halloran",
  "role": "Finch tuner",
  "look": "small and quick, brass tuning fork behind one ear, waistcoat with seed in every pocket, feather-down on the shoulders",
  "region": "Pale Measure",
  "variant": 0,
  "factionId": "lucent_synod",
  "story": "Tunes the finches to sing at the exact pitch of dawn, and has one that sings a note no one has heard before."
}
```

# Mags Tarrow: Codex design brief

Status: proposed for The Chain Divers, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Night ferrier, The Chain Divers, Anchor Field
- **Works at:** the `night_skiff` workplace in the faction's quarter
- **Look:** dark wool jersey under a hooded oilskin, ferry lantern on a pole, oar slung across the back, necklace of cork floats
- **Story:** Rows the divers out to the chains after dark and never asks what they came up with.
- **At work:** leaning on the skiff, lantern pole planted, waiting

The Chain Divers: They walk down chains to bring lost cargo up through silt, sailcloth tied round the mouth before a dive. A salvage port of chain towers and silt flats.

## Prompt for Codex

Design and sculpt Mags Tarrow, the night ferrier of The Chain Divers in The Hollow
March. Build from this description: dark wool jersey under a hooded oilskin, ferry lantern on a pole, oar slung across the back, necklace of cork floats. Rows the divers out to the chains after dark and never asks what they came up with.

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
5. Pose evidence: render one combat pose and one at-work pose (leaning on the skiff, lantern pole planted, waiting).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/mags_tarrow/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit mags_tarrow`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "mags_tarrow",
  "name": "Mags Tarrow",
  "role": "Night ferrier",
  "look": "dark wool jersey under a hooded oilskin, ferry lantern on a pole, oar slung across the back, necklace of cork floats",
  "region": "Anchor Field",
  "variant": 0,
  "factionId": "chain_divers",
  "story": "Rows the divers out to the chains after dark and never asks what they came up with."
}
```

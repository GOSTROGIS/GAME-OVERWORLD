# Luthra Sift: Codex design brief

Status: proposed for The Cinder Vigil, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Bride of the night watch, The Cinder Vigil, Smothered Kiln
- **Works at:** the `blanket_rack` workplace in the faction's quarter
- **Look:** ash-grey wedding veil worn as a hood, a quilted sleeping coat, a needle and black thread at the collar, bare feet calloused from warm brick
- **Story:** Keeps the blankets and wakes the sleepers, and has been stitching the same vow into her veil every night since the Compact sent the ring.
- **At work:** folding a blanket off the rack, veil drawn back

The Cinder Vigil: They sleep in turns on the kiln floor; when the bricks warm, they wake and call for another cart of ash. A kiln-floor dormitory under low arches, the kiln they keep cold beside it.

## Prompt for Codex

Design and sculpt Luthra Sift, the bride of the night watch of The Cinder Vigil in The Hollow
March. Build from this description: ash-grey wedding veil worn as a hood, a quilted sleeping coat, a needle and black thread at the collar, bare feet calloused from warm brick. Keeps the blankets and wakes the sleepers, and has been stitching the same vow into her veil every night since the Compact sent the ring.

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
5. Pose evidence: render one combat pose and one at-work pose (folding a blanket off the rack, veil drawn back).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/luthra_sift/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit luthra_sift`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "luthra_sift",
  "name": "Luthra Sift",
  "role": "Bride of the night watch",
  "look": "ash-grey wedding veil worn as a hood, a quilted sleeping coat, a needle and black thread at the collar, bare feet calloused from warm brick",
  "region": "Smothered Kiln",
  "variant": 0,
  "factionId": "cinder_vigil",
  "story": "Keeps the blankets and wakes the sleepers, and has been stitching the same vow into her veil every night since the Compact sent the ring."
}
```

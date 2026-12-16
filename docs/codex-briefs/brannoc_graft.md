# Brannoc Graft: Codex design brief

Status: proposed for The Choir Beneath the Roots, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Graft nurse, The Choir Beneath the Roots, Rootshade
- **Works at:** the `graft_bench` workplace in the faction's quarter
- **Look:** stooped and gentle, a grafting knife on a thong, raffia ties looped over one wrist, soil under every nail
- **Story:** Joins new wood to the hanging stock by touch alone, and talks to each graft as he binds it.
- **At work:** bent over the bench, binding a graft with raffia

The Choir Beneath the Roots: Beneath Rootshade a garden grows upside down. The harvesters sing into the hanging roots to find which fruits have ripened in the dark.

## Prompt for Codex

Design and sculpt Brannoc Graft, the graft nurse of The Choir Beneath the Roots in The Hollow
March. Build from this description: stooped and gentle, a grafting knife on a thong, raffia ties looped over one wrist, soil under every nail. Joins new wood to the hanging stock by touch alone, and talks to each graft as he binds it.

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
5. Pose evidence: render one combat pose and one at-work pose (bent over the bench, binding a graft with raffia).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/brannoc_graft/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit brannoc_graft`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "brannoc_graft",
  "name": "Brannoc Graft",
  "role": "Graft nurse",
  "look": "stooped and gentle, a grafting knife on a thong, raffia ties looped over one wrist, soil under every nail",
  "region": "Rootshade",
  "variant": 0,
  "factionId": "root_choir",
  "story": "Joins new wood to the hanging stock by touch alone, and talks to each graft as he binds it."
}
```

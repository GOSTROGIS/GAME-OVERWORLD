# Merewen Hush: Codex design brief

Status: proposed for The Choir Beneath the Roots, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Choir mistress, The Choir Beneath the Roots, Rootshade
- **Works at:** the `song_bowls` workplace in the faction's quarter
- **Look:** a long dark shawl, a tuning bowl tucked into her sash, rings of root-stain round her fingers
- **Story:** Teaches the harvesters which note to sing for which fruit, and has stopped teaching the note the roots answer with.
- **At work:** striking a bowl and holding it near her ear

The Choir Beneath the Roots: Beneath Rootshade a garden grows upside down. The harvesters sing into the hanging roots to find which fruits have ripened in the dark.

## Prompt for Codex

Design and sculpt Merewen Hush, the choir mistress of The Choir Beneath the Roots in The Hollow
March. Build from this description: a long dark shawl, a tuning bowl tucked into her sash, rings of root-stain round her fingers. Teaches the harvesters which note to sing for which fruit, and has stopped teaching the note the roots answer with.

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
5. Pose evidence: render one combat pose and one at-work pose (striking a bowl and holding it near her ear).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/merewen_hush/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit merewen_hush`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "merewen_hush",
  "name": "Merewen Hush",
  "role": "Choir mistress",
  "look": "a long dark shawl, a tuning bowl tucked into her sash, rings of root-stain round her fingers",
  "region": "Rootshade",
  "variant": 0,
  "factionId": "root_choir",
  "story": "Teaches the harvesters which note to sing for which fruit, and has stopped teaching the note the roots answer with."
}
```

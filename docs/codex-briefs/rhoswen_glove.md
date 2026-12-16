# Rhoswen Glove: Codex design brief

Status: proposed for The Common League, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Delegate, The Common League, Hearthmere
- **Works at:** the `glove_table` workplace in the faction's quarter
- **Look:** a travelling coat patched at the elbows, one working glove worn and its pair laid on the table, a village token on a string
- **Story:** Speaks for three hill villages at the table, and knows the chair has already weighed whether they are worth keeping.
- **At work:** standing at the table, one gloved hand flat beside the other glove

The Common League: Delegates keep their working gloves on the table so a village can see who spoke for it. An assembly hall with its long table set out in the street.

## Prompt for Codex

Design and sculpt Rhoswen Glove, the delegate of The Common League in The Hollow
March. Build from this description: a travelling coat patched at the elbows, one working glove worn and its pair laid on the table, a village token on a string. Speaks for three hill villages at the table, and knows the chair has already weighed whether they are worth keeping.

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
5. Pose evidence: render one combat pose and one at-work pose (standing at the table, one gloved hand flat beside the other glove).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/rhoswen_glove/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit rhoswen_glove`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "rhoswen_glove",
  "name": "Rhoswen Glove",
  "role": "Delegate",
  "look": "a travelling coat patched at the elbows, one working glove worn and its pair laid on the table, a village token on a string",
  "region": "Hearthmere",
  "variant": 0,
  "factionId": "league_of_remaining_hands",
  "story": "Speaks for three hill villages at the table, and knows the chair has already weighed whether they are worth keeping."
}
```

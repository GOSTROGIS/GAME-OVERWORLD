# Veda Spareling: Codex design brief

Status: proposed for The Princes of the Living Dark, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Keeper of spare limbs, The Princes of the Living Dark, The Innermost Village
- **Works at:** the `limb_rack` workplace in the faction's quarter
- **Look:** long oilcloth coat, wax-cloth bundles slung across the back, labelled tags on twine, gloves of fine kid
- **Story:** Keeps the spare limbs that daylight-damaged bodies borrow, and writes down whose each one was.
- **At work:** hanging a wrapped bundle on the rack, reading its tag

The Princes of the Living Dark: The princes shelter whole villages under the folds of their wings, where bodies daylight would unmake live ordinary lives. Body-architecture under a rib canopy.

## Prompt for Codex

Design and sculpt Veda Spareling, the keeper of spare limbs of The Princes of the Living Dark in The Hollow
March. Build from this description: long oilcloth coat, wax-cloth bundles slung across the back, labelled tags on twine, gloves of fine kid. Keeps the spare limbs that daylight-damaged bodies borrow, and writes down whose each one was.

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
5. Pose evidence: render one combat pose and one at-work pose (hanging a wrapped bundle on the rack, reading its tag).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/veda_spareling/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit veda_spareling`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "veda_spareling",
  "name": "Veda Spareling",
  "role": "Keeper of spare limbs",
  "look": "long oilcloth coat, wax-cloth bundles slung across the back, labelled tags on twine, gloves of fine kid",
  "region": "The Innermost Village",
  "variant": 0,
  "factionId": "charnel_night",
  "story": "Keeps the spare limbs that daylight-damaged bodies borrow, and writes down whose each one was."
}
```

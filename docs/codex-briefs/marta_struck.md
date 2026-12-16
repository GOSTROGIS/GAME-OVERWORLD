# Marta Struck: Codex design brief

Status: proposed for The Hearthmere Roll, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Oath-taker, The Hearthmere Roll, Hearthmere
- **Works at:** the `oath_stone` workplace in the faction's quarter
- **Look:** broad shoulders, a plain grey shawl, a flour handprint dried on the back of her right hand
- **Story:** Hears the oaths sworn at the stone, and is the one who strikes a name from the Roll when there is no bread for it.
- **At work:** standing beside the stone, palm raised for the next oath

The Hearthmere Roll: Every name and every debt of the capital is kept, and loaves are sealed with a handprint. A granary-mill core where the queue runs out of the counter door.

## Prompt for Codex

Design and sculpt Marta Struck, the oath-taker of The Hearthmere Roll in The Hollow
March. Build from this description: broad shoulders, a plain grey shawl, a flour handprint dried on the back of her right hand. Hears the oaths sworn at the stone, and is the one who strikes a name from the Roll when there is no bread for it.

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
5. Pose evidence: render one combat pose and one at-work pose (standing beside the stone, palm raised for the next oath).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/marta_struck/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit marta_struck`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "marta_struck",
  "name": "Marta Struck",
  "role": "Oath-taker",
  "look": "broad shoulders, a plain grey shawl, a flour handprint dried on the back of her right hand",
  "region": "Hearthmere",
  "variant": 0,
  "factionId": "ember_ledger",
  "story": "Hears the oaths sworn at the stone, and is the one who strikes a name from the Roll when there is no bread for it."
}
```

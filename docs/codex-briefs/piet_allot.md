# Piet Allot: Codex design brief

Status: proposed for The Common League, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Oil allotter, The Common League, Hearthmere
- **Works at:** the `oil_allotment` workplace in the faction's quarter
- **Look:** stocky, an oil-black leather apron, a dipping measure on a chain, a lantern hook on the belt
- **Story:** Measures out each settlement's lamp oil by the League's count, and pours a little extra for the ones furthest out.
- **At work:** dipping the measure into a barrel

The Common League: Delegates keep their working gloves on the table so a village can see who spoke for it. An assembly hall with its long table set out in the street.

## Prompt for Codex

Design and sculpt Piet Allot, the oil allotter of The Common League in The Hollow
March. Build from this description: stocky, an oil-black leather apron, a dipping measure on a chain, a lantern hook on the belt. Measures out each settlement's lamp oil by the League's count, and pours a little extra for the ones furthest out.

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
5. Pose evidence: render one combat pose and one at-work pose (dipping the measure into a barrel).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/piet_allot/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit piet_allot`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "piet_allot",
  "name": "Piet Allot",
  "role": "Oil allotter",
  "look": "stocky, an oil-black leather apron, a dipping measure on a chain, a lantern hook on the belt",
  "region": "Hearthmere",
  "variant": 0,
  "factionId": "league_of_remaining_hands",
  "story": "Measures out each settlement's lamp oil by the League's count, and pours a little extra for the ones furthest out."
}
```

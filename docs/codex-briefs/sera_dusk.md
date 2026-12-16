# Sera Dusk: Codex design brief

Status: proposed for The Grave Tithe, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Marshal of the letter cart, The Grave Tithe, Unclaimed Fields
- **Works at:** the `letter_cart` workplace in the faction's quarter
- **Look:** tall and spare, a long grey campaign coat with the badges cut off, a black letter box chained to her belt, gloves of worn kid, hair cropped under a field cap
- **Story:** Brings the cart in from every field, and has never once opened a letter she did not have to.
- **At work:** standing at the cart tail, one hand on the locked letter box

The Grave Tithe: A company cart carries two things from a battlefield, the unclaimed dead and a box of letters the dead never sent. Cart sheds, a stone letter archive, biers under sheets.

## Prompt for Codex

Design and sculpt Sera Dusk, the marshal of the letter cart of The Grave Tithe in The Hollow
March. Build from this description: tall and spare, a long grey campaign coat with the badges cut off, a black letter box chained to her belt, gloves of worn kid, hair cropped under a field cap. Brings the cart in from every field, and has never once opened a letter she did not have to.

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
5. Pose evidence: render one combat pose and one at-work pose (standing at the cart tail, one hand on the locked letter box).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/sera_dusk/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit sera_dusk`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "sera_dusk",
  "name": "Sera Dusk",
  "role": "Marshal of the letter cart",
  "look": "tall and spare, a long grey campaign coat with the badges cut off, a black letter box chained to her belt, gloves of worn kid, hair cropped under a field cap",
  "region": "Unclaimed Fields",
  "variant": 0,
  "factionId": "grave_tithe",
  "story": "Brings the cart in from every field, and has never once opened a letter she did not have to."
}
```

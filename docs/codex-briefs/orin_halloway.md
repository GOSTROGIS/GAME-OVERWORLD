# Orin Halloway: Codex design brief

Status: proposed for The Blind Caravan, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Compass singer, The Blind Caravan, Blind Serai
- **Works at:** the `compass_stone` workplace in the faction's quarter
- **Look:** layered pale robes against the glare, smoked lenses pushed up on the brow, brass tuning fork on a cord, throat scarf worn thin
- **Story:** Sings the compass at the stone each dawn so the blind guides can walk the bearing by ear.
- **At work:** one hand on the brass dish, mouth open on a held note

The Blind Caravan: Glare takes the eyes of the salt guides; a string of hollow gourds tells them where the ground has changed under the lead animal. A walled serai and wagon yards at the playa edge.

## Prompt for Codex

Design and sculpt Orin Halloway, the compass singer of The Blind Caravan in The Hollow
March. Build from this description: layered pale robes against the glare, smoked lenses pushed up on the brow, brass tuning fork on a cord, throat scarf worn thin. Sings the compass at the stone each dawn so the blind guides can walk the bearing by ear.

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
5. Pose evidence: render one combat pose and one at-work pose (one hand on the brass dish, mouth open on a held note).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/orin_halloway/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit orin_halloway`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "orin_halloway",
  "name": "Orin Halloway",
  "role": "Compass singer",
  "look": "layered pale robes against the glare, smoked lenses pushed up on the brow, brass tuning fork on a cord, throat scarf worn thin",
  "region": "Blind Serai",
  "variant": 0,
  "factionId": "brine_caravan",
  "story": "Sings the compass at the stone each dawn so the blind guides can walk the bearing by ear."
}
```

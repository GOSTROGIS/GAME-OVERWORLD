# Osk Vial: Codex design brief

Status: proposed for The Saints of the Last Bed, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Bottle keeper, The Saints of the Last Bed, Last Bed
- **Works at:** the `bottle_rack` workplace in the faction's quarter
- **Look:** apothecary coat with a hundred small pockets, corks in a bag, pearl-glass monocle, sharp-cornered labels
- **Story:** Keeps the bottles of what each patient left behind, and will not say whether the bottles stay sealed.
- **At work:** holding a bottle up to the light, label pinched between two fingers

The Saints of the Last Bed: A patient leaves a fever in the body of a Saint; every empty bed is carried out into the street for the next arrival. Pearl wards and laundry courts.

## Prompt for Codex

Design and sculpt Osk Vial, the bottle keeper of The Saints of the Last Bed in The Hollow
March. Build from this description: apothecary coat with a hundred small pockets, corks in a bag, pearl-glass monocle, sharp-cornered labels. Keeps the bottles of what each patient left behind, and will not say whether the bottles stay sealed.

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
5. Pose evidence: render one combat pose and one at-work pose (holding a bottle up to the light, label pinched between two fingers).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/osk_vial/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit osk_vial`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "osk_vial",
  "name": "Osk Vial",
  "role": "Bottle keeper",
  "look": "apothecary coat with a hundred small pockets, corks in a bag, pearl-glass monocle, sharp-cornered labels",
  "region": "Last Bed",
  "variant": 0,
  "factionId": "order_of_the_last_bed",
  "story": "Keeps the bottles of what each patient left behind, and will not say whether the bottles stay sealed."
}
```

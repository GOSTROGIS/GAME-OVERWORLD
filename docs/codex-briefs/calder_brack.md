# Calder Brack: Codex design brief

Status: proposed for The Bitter Guard, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Road magistrate, The Bitter Guard, Salt Watch Gate
- **Works at:** the `magistrate_bench` workplace in the faction's quarter
- **Look:** grey greatcoat crusted white at the hem, flat-brimmed hat stained with salt, chain of office hung with brass tasting spoons, white stubble, cracked lips
- **Story:** Refused the governor's salt and still sits the bench; every load on the road passes his tongue before the kitchens.
- **At work:** seated at the bench, a spoon to the lips, eyes on the traveller

The Bitter Guard: Travellers open every sack; guards taste a pinch from each load before the winter kitchens. A watch gate on a salt road, a tasting hall, a jail kitchen.

## Prompt for Codex

Design and sculpt Calder Brack, the road magistrate of The Bitter Guard in The Hollow
March. Build from this description: grey greatcoat crusted white at the hem, flat-brimmed hat stained with salt, chain of office hung with brass tasting spoons, white stubble, cracked lips. Refused the governor's salt and still sits the bench; every load on the road passes his tongue before the kitchens.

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
5. Pose evidence: render one combat pose and one at-work pose (seated at the bench, a spoon to the lips, eyes on the traveller).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/calder_brack/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit calder_brack`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "calder_brack",
  "name": "Calder Brack",
  "role": "Road magistrate",
  "look": "grey greatcoat crusted white at the hem, flat-brimmed hat stained with salt, chain of office hung with brass tasting spoons, white stubble, cracked lips",
  "region": "Salt Watch Gate",
  "variant": 0,
  "factionId": "bitter_guard",
  "story": "Refused the governor's salt and still sits the bench; every load on the road passes his tongue before the kitchens."
}
```

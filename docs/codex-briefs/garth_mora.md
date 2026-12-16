# Garth Mora: Codex design brief

Status: proposed for The Blind Caravan, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Master of the noon train, The Blind Caravan, Blind Serai
- **Works at:** the `caravan_serai` workplace in the faction's quarter
- **Look:** sun-cracked leather coat to the ankle, a string of small gourds across the chest like a bandolier, eyes milky from glare and wrapped in a grey band, a long iron-shod staff
- **Story:** Leads the noon train across the salt by the sound of the gourds; the silent wagon in his yard still draws its driver's wages every week.
- **At work:** standing in the serai gate, head tilted to the gourds, staff planted

The Blind Caravan: Glare takes the eyes of the salt guides; a string of hollow gourds tells them where the ground has changed under the lead animal. A walled serai and wagon yards at the playa edge.

## Prompt for Codex

Design and sculpt Garth Mora, the master of the noon train of The Blind Caravan in The Hollow
March. Build from this description: sun-cracked leather coat to the ankle, a string of small gourds across the chest like a bandolier, eyes milky from glare and wrapped in a grey band, a long iron-shod staff. Leads the noon train across the salt by the sound of the gourds; the silent wagon in his yard still draws its driver's wages every week.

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
5. Pose evidence: render one combat pose and one at-work pose (standing in the serai gate, head tilted to the gourds, staff planted).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/garth_mora/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit garth_mora`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "garth_mora",
  "name": "Garth Mora",
  "role": "Master of the noon train",
  "look": "sun-cracked leather coat to the ankle, a string of small gourds across the chest like a bandolier, eyes milky from glare and wrapped in a grey band, a long iron-shod staff",
  "region": "Blind Serai",
  "variant": 0,
  "factionId": "brine_caravan",
  "story": "Leads the noon train across the salt by the sound of the gourds; the silent wagon in his yard still draws its driver's wages every week."
}
```

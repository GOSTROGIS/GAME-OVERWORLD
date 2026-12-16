# Corm Ashby: Codex design brief

Status: proposed for The Cinder Vigil, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Grave shepherd, The Cinder Vigil, Smothered Kiln
- **Works at:** the `kiln_bed` workplace in the faction's quarter
- **Look:** heavy and slow, a crook of fired clay, a fleece over the shoulders gone grey with ash, eyes red-rimmed
- **Story:** Walks the kiln beds counting sleepers the way a shepherd counts sheep, and knows which ones will not wake.
- **At work:** leaning on the clay crook beside a kiln bed

The Cinder Vigil: They sleep in turns on the kiln floor; when the bricks warm, they wake and call for another cart of ash. A kiln-floor dormitory under low arches, the kiln they keep cold beside it.

## Prompt for Codex

Design and sculpt Corm Ashby, the grave shepherd of The Cinder Vigil in The Hollow
March. Build from this description: heavy and slow, a crook of fired clay, a fleece over the shoulders gone grey with ash, eyes red-rimmed. Walks the kiln beds counting sleepers the way a shepherd counts sheep, and knows which ones will not wake.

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
5. Pose evidence: render one combat pose and one at-work pose (leaning on the clay crook beside a kiln bed).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/corm_ashby/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit corm_ashby`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "corm_ashby",
  "name": "Corm Ashby",
  "role": "Grave shepherd",
  "look": "heavy and slow, a crook of fired clay, a fleece over the shoulders gone grey with ash, eyes red-rimmed",
  "region": "Smothered Kiln",
  "variant": 0,
  "factionId": "cinder_vigil",
  "story": "Walks the kiln beds counting sleepers the way a shepherd counts sheep, and knows which ones will not wake."
}
```

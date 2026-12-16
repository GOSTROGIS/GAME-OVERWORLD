# Tamsin Wick: Codex design brief

Status: proposed for Wardens of the Dusk Bell, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Hemp washer, Wardens of the Dusk Bell, Hearthmere
- **Works at:** the `hemp_tub` workplace in the faction's quarter
- **Look:** sleeves rolled to the shoulder, arms red from cold water, a canvas apron, hair bound in a rag
- **Story:** Washes the hemp until it stops smelling of the river, and swears the towers ring truer on her rope.
- **At work:** arms in the tub, wringing a hank of hemp

Wardens of the Dusk Bell: Seven towers pass one note round Hearthmere at dusk. Riggers hold the last rope until a watcher sees every lamp come on.

## Prompt for Codex

Design and sculpt Tamsin Wick, the hemp washer of Wardens of the Dusk Bell in The Hollow
March. Build from this description: sleeves rolled to the shoulder, arms red from cold water, a canvas apron, hair bound in a rag. Washes the hemp until it stops smelling of the river, and swears the towers ring truer on her rope.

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
5. Pose evidence: render one combat pose and one at-work pose (arms in the tub, wringing a hank of hemp).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/tamsin_wick/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit tamsin_wick`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "tamsin_wick",
  "name": "Tamsin Wick",
  "role": "Hemp washer",
  "look": "sleeves rolled to the shoulder, arms red from cold water, a canvas apron, hair bound in a rag",
  "region": "Hearthmere",
  "variant": 0,
  "factionId": "bell_wardens",
  "story": "Washes the hemp until it stops smelling of the river, and swears the towers ring truer on her rope."
}
```

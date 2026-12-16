# Tamsin Withy: Codex design brief

Status: proposed for The Rushlight Post, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Duckboard mender, The Rushlight Post, Rushlight Fen
- **Works at:** the `duckboard_stack` workplace in the faction's quarter
- **Look:** cork knee pads, mallet through a rope belt, sleeves rolled and tied, mud to the thigh, pockets heavy with iron staples
- **Story:** Knows every rotten board between the sorting house and the far bank by the sound it makes.
- **At work:** kneeling on a board, mallet raised, a staple held in the teeth

The Rushlight Post: Messages are rolled into rushlights; each word rises in smoke as the wick burns. A stilt postal village over reed channels and duckboard causeways.

## Prompt for Codex

Design and sculpt Tamsin Withy, the duckboard mender of The Rushlight Post in The Hollow
March. Build from this description: cork knee pads, mallet through a rope belt, sleeves rolled and tied, mud to the thigh, pockets heavy with iron staples. Knows every rotten board between the sorting house and the far bank by the sound it makes.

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
5. Pose evidence: render one combat pose and one at-work pose (kneeling on a board, mallet raised, a staple held in the teeth).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/tamsin_withy/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit tamsin_withy`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "tamsin_withy",
  "name": "Tamsin Withy",
  "role": "Duckboard mender",
  "look": "cork knee pads, mallet through a rope belt, sleeves rolled and tied, mud to the thigh, pockets heavy with iron staples",
  "region": "Rushlight Fen",
  "variant": 0,
  "factionId": "fen_post",
  "story": "Knows every rotten board between the sorting house and the far bank by the sound it makes."
}
```

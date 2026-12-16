# Wick Sallow: Codex design brief

Status: proposed for The Rushlight Post, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Lamp filler, The Rushlight Post, Rushlight Fen
- **Works at:** the `lamp_filling` workplace in the faction's quarter
- **Look:** oilcloth smock black to the elbow, brass funnel on a neck cord, rush pith tucked behind both ears, hip waders patched with tar
- **Story:** Fills a hundred rushlights before dawn and can tell by the smell which message will burn badly.
- **At work:** bent over the bench, tipping oil from a can into a row of brass cups

The Rushlight Post: Messages are rolled into rushlights; each word rises in smoke as the wick burns. A stilt postal village over reed channels and duckboard causeways.

## Prompt for Codex

Design and sculpt Wick Sallow, the lamp filler of The Rushlight Post in The Hollow
March. Build from this description: oilcloth smock black to the elbow, brass funnel on a neck cord, rush pith tucked behind both ears, hip waders patched with tar. Fills a hundred rushlights before dawn and can tell by the smell which message will burn badly.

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
5. Pose evidence: render one combat pose and one at-work pose (bent over the bench, tipping oil from a can into a row of brass cups).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/wick_sallow/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit wick_sallow`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "wick_sallow",
  "name": "Wick Sallow",
  "role": "Lamp filler",
  "look": "oilcloth smock black to the elbow, brass funnel on a neck cord, rush pith tucked behind both ears, hip waders patched with tar",
  "region": "Rushlight Fen",
  "variant": 0,
  "factionId": "fen_post",
  "story": "Fills a hundred rushlights before dawn and can tell by the smell which message will burn badly."
}
```

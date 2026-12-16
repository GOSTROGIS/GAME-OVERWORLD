# Corvin Stray: Codex design brief

Status: proposed for The Exiles of Noon, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Shortest-road guide, The Exiles of Noon, White Meridian
- **Works at:** the `guide_post` workplace in the faction's quarter
- **Look:** long and thin, a wide straw hat, a staff notched with distances, dust to the knees, shadowless at noon
- **Story:** Knows a shorter road to everywhere, and will not say why every one of them passes the last dial.
- **At work:** leaning on the guide post, pointing the staff down one arm of the sign

The Exiles of Noon: At the meridian a shadow must stand beneath its owner at noon; those whose shadows stray live beyond the last dial. A dial field, an hour house, a shallow camp of shade awnings.

## Prompt for Codex

Design and sculpt Corvin Stray, the shortest-road guide of The Exiles of Noon in The Hollow
March. Build from this description: long and thin, a wide straw hat, a staff notched with distances, dust to the knees, shadowless at noon. Knows a shorter road to everywhere, and will not say why every one of them passes the last dial.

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
5. Pose evidence: render one combat pose and one at-work pose (leaning on the guide post, pointing the staff down one arm of the sign).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/corvin_stray/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit corvin_stray`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "corvin_stray",
  "name": "Corvin Stray",
  "role": "Shortest-road guide",
  "look": "long and thin, a wide straw hat, a staff notched with distances, dust to the knees, shadowless at noon",
  "region": "White Meridian",
  "variant": 0,
  "factionId": "noon_exiles",
  "story": "Knows a shorter road to everywhere, and will not say why every one of them passes the last dial."
}
```

# Sorrel Keen: Codex design brief

Status: proposed for The Black Signal, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Cage singer, The Black Signal, Mirror-Salt Court
- **Works at:** the `singing_cage` workplace in the faction's quarter
- **Look:** ragged stage dress, throat wrapped in cyan ribbon, bare feet blacked with ash, hair cropped
- **Story:** Sings inside the cage so the audience can command the song but never touch the singer.
- **At work:** standing in the cage, hands on the bars, mid-song

The Black Signal: Cyan ribbon brings the touch of a hundred distant hands; fuchsia ribbon carries the audience's commands back. A pane theatre behind the Witnesses' cracked pane.

## Prompt for Codex

Design and sculpt Sorrel Keen, the cage singer of The Black Signal in The Hollow
March. Build from this description: ragged stage dress, throat wrapped in cyan ribbon, bare feet blacked with ash, hair cropped. Sings inside the cage so the audience can command the song but never touch the singer.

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
5. Pose evidence: render one combat pose and one at-work pose (standing in the cage, hands on the bars, mid-song).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/sorrel_keen/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit sorrel_keen`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "sorrel_keen",
  "name": "Sorrel Keen",
  "role": "Cage singer",
  "look": "ragged stage dress, throat wrapped in cyan ribbon, bare feet blacked with ash, hair cropped",
  "region": "Mirror-Salt Court",
  "variant": 0,
  "factionId": "black_signal",
  "story": "Sings inside the cage so the audience can command the song but never touch the singer."
}
```

# Ambrose Tick: Codex design brief

Status: proposed for The Exiles of Noon, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Hour-mark walker, The Exiles of Noon, White Meridian
- **Works at:** the `hour_marker` workplace in the faction's quarter
- **Look:** tall and slow, a lantern on a pole, a ledger of hours strapped to the chest, worn sandals, a sun-cracked leather cap
- **Story:** Walks the hour marks all day so the hours stay where they were set, and sleeps at noon in his own shadow.
- **At work:** lifting the lantern to read a notch on the hour stone

The Exiles of Noon: At the meridian a shadow must stand beneath its owner at noon; those whose shadows stray live beyond the last dial. A dial field, an hour house, a shallow camp of shade awnings.

## Prompt for Codex

Design and sculpt Ambrose Tick, the hour-mark walker of The Exiles of Noon in The Hollow
March. Build from this description: tall and slow, a lantern on a pole, a ledger of hours strapped to the chest, worn sandals, a sun-cracked leather cap. Walks the hour marks all day so the hours stay where they were set, and sleeps at noon in his own shadow.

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
5. Pose evidence: render one combat pose and one at-work pose (lifting the lantern to read a notch on the hour stone).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/ambrose_tick/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit ambrose_tick`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "ambrose_tick",
  "name": "Ambrose Tick",
  "role": "Hour-mark walker",
  "look": "tall and slow, a lantern on a pole, a ledger of hours strapped to the chest, worn sandals, a sun-cracked leather cap",
  "region": "White Meridian",
  "variant": 0,
  "factionId": "noon_exiles",
  "story": "Walks the hour marks all day so the hours stay where they were set, and sleeps at noon in his own shadow."
}
```

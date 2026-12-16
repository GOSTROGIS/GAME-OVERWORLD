# Ysolde Vent: Codex design brief

Status: proposed for The Ninth Hour, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Breath collector, The Ninth Hour, Smothered Kiln
- **Works at:** the `pit_vent` workplace in the faction's quarter
- **Look:** veiled in soot, glass jars hung from a yoke, cracked iron halo worn upside down, bare clawed feet
- **Story:** Catches the breaths that rise from the vents in jars and seals each one with a patient's name.
- **At work:** holding a jar over the vent, lid in the other hand

The Ninth Hour: Twenty demons kneel beneath inverted iron halos; at the ninth stroke they sing a black mass in patients' voices. An inverted chapel in the pit below the kiln.

## Prompt for Codex

Design and sculpt Ysolde Vent, the breath collector of The Ninth Hour in The Hollow
March. Build from this description: veiled in soot, glass jars hung from a yoke, cracked iron halo worn upside down, bare clawed feet. Catches the breaths that rise from the vents in jars and seals each one with a patient's name.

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
5. Pose evidence: render one combat pose and one at-work pose (holding a jar over the vent, lid in the other hand).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/ysolde_vent/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit ysolde_vent`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "ysolde_vent",
  "name": "Ysolde Vent",
  "role": "Breath collector",
  "look": "veiled in soot, glass jars hung from a yoke, cracked iron halo worn upside down, bare clawed feet",
  "region": "Smothered Kiln",
  "variant": 0,
  "factionId": "ninth_hour",
  "story": "Catches the breaths that rise from the vents in jars and seals each one with a patient's name."
}
```

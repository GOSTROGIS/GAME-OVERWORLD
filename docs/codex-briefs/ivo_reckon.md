# Ivo Reckon: Codex design brief

Status: proposed for The Grave Tithe, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Memory assessor, The Grave Tithe, Unclaimed Fields
- **Works at:** the `memory_desk` workplace in the faction's quarter
- **Look:** thin and grey, half-moon spectacles, ink-stained cuffs, a pen behind each ear, a ring on a cord round the neck
- **Story:** Reads the unsent letters for what the dead owed and were owed, and keeps the Compact's ring until it is claimed.
- **At work:** reading a letter by the desk lamp, pen poised over a ledger

The Grave Tithe: A company cart carries two things from a battlefield, the unclaimed dead and a box of letters the dead never sent. Cart sheds, a stone letter archive, biers under sheets.

## Prompt for Codex

Design and sculpt Ivo Reckon, the memory assessor of The Grave Tithe in The Hollow
March. Build from this description: thin and grey, half-moon spectacles, ink-stained cuffs, a pen behind each ear, a ring on a cord round the neck. Reads the unsent letters for what the dead owed and were owed, and keeps the Compact's ring until it is claimed.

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
5. Pose evidence: render one combat pose and one at-work pose (reading a letter by the desk lamp, pen poised over a ledger).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/ivo_reckon/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit ivo_reckon`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "ivo_reckon",
  "name": "Ivo Reckon",
  "role": "Memory assessor",
  "look": "thin and grey, half-moon spectacles, ink-stained cuffs, a pen behind each ear, a ring on a cord round the neck",
  "region": "Unclaimed Fields",
  "variant": 0,
  "factionId": "grave_tithe",
  "story": "Reads the unsent letters for what the dead owed and were owed, and keeps the Compact's ring until it is claimed."
}
```

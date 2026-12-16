# Pim Cassock: Codex design brief

Status: proposed for The Grave Tithe, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Footprint caster, The Grave Tithe, Unclaimed Fields
- **Works at:** the `cast_tray` workplace in the faction's quarter
- **Look:** young and earnest, plaster-white hands, a satchel of casts, knees muddy from kneeling in the field
- **Story:** Casts the last footprints on the field, so a mother can lay her hand where her son last stood.
- **At work:** kneeling at the tray, pouring plaster into a print

The Grave Tithe: A company cart carries two things from a battlefield, the unclaimed dead and a box of letters the dead never sent. Cart sheds, a stone letter archive, biers under sheets.

## Prompt for Codex

Design and sculpt Pim Cassock, the footprint caster of The Grave Tithe in The Hollow
March. Build from this description: young and earnest, plaster-white hands, a satchel of casts, knees muddy from kneeling in the field. Casts the last footprints on the field, so a mother can lay her hand where her son last stood.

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
5. Pose evidence: render one combat pose and one at-work pose (kneeling at the tray, pouring plaster into a print).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/pim_cassock/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit pim_cassock`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "pim_cassock",
  "name": "Pim Cassock",
  "role": "Footprint caster",
  "look": "young and earnest, plaster-white hands, a satchel of casts, knees muddy from kneeling in the field",
  "region": "Unclaimed Fields",
  "variant": 0,
  "factionId": "grave_tithe",
  "story": "Casts the last footprints on the field, so a mother can lay her hand where her son last stood."
}
```

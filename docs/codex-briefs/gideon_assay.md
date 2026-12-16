# Gideon Assay: Codex design brief

Status: proposed for The Hearthmere Roll, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Pawn and silver tester, The Hearthmere Roll, Hearthmere
- **Works at:** the `pawn_table` workplace in the faction's quarter
- **Look:** thin and quick, a jeweller's loupe on a ribbon, a waistcoat of many small pockets, ink on the fingertips
- **Story:** Tests the silver that families pledge against flour, and keeps a private list of the pledges never redeemed.
- **At work:** bent over the table, a coin held to the lamp

The Hearthmere Roll: Every name and every debt of the capital is kept, and loaves are sealed with a handprint. A granary-mill core where the queue runs out of the counter door.

## Prompt for Codex

Design and sculpt Gideon Assay, the pawn and silver tester of The Hearthmere Roll in The Hollow
March. Build from this description: thin and quick, a jeweller's loupe on a ribbon, a waistcoat of many small pockets, ink on the fingertips. Tests the silver that families pledge against flour, and keeps a private list of the pledges never redeemed.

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
5. Pose evidence: render one combat pose and one at-work pose (bent over the table, a coin held to the lamp).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/gideon_assay/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit gideon_assay`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "gideon_assay",
  "name": "Gideon Assay",
  "role": "Pawn and silver tester",
  "look": "thin and quick, a jeweller's loupe on a ribbon, a waistcoat of many small pockets, ink on the fingertips",
  "region": "Hearthmere",
  "variant": 0,
  "factionId": "ember_ledger",
  "story": "Tests the silver that families pledge against flour, and keeps a private list of the pledges never redeemed."
}
```

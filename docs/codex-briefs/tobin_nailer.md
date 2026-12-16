# Tobin Nailer: Codex design brief

Status: proposed for The Widows of the Ninth Mile, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Farrier, The Widows of the Ninth Mile, Ninth Mile Inn
- **Works at:** the `farrier_forge` workplace in the faction's quarter
- **Look:** big-shouldered, split leather apron, a horseshoe on a thong round the neck, forearms scarred white
- **Story:** Shoes the horses that come in riderless, and nails their shoes on backwards so they walk home.
- **At work:** hammering a glowing shoe on the anvil

The Widows of the Ninth Mile: Each inn along the Graven Road keeps a table for travellers who disappeared between milestones, and the Widows serve it before the paying guests. A milestone inn and a halfway dormitory.

## Prompt for Codex

Design and sculpt Tobin Nailer, the farrier of The Widows of the Ninth Mile in The Hollow
March. Build from this description: big-shouldered, split leather apron, a horseshoe on a thong round the neck, forearms scarred white. Shoes the horses that come in riderless, and nails their shoes on backwards so they walk home.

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
5. Pose evidence: render one combat pose and one at-work pose (hammering a glowing shoe on the anvil).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/tobin_nailer/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit tobin_nailer`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "tobin_nailer",
  "name": "Tobin Nailer",
  "role": "Farrier",
  "look": "big-shouldered, split leather apron, a horseshoe on a thong round the neck, forearms scarred white",
  "region": "Ninth Mile Inn",
  "variant": 0,
  "factionId": "mile_widows",
  "story": "Shoes the horses that come in riderless, and nails their shoes on backwards so they walk home."
}
```

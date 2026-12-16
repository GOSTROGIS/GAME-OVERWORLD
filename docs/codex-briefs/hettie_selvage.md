# Hettie Selvage: Codex design brief

Status: proposed for The Widows of the Ninth Mile, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Blanket binder, The Widows of the Ninth Mile, Ninth Mile Inn
- **Works at:** the `blanket_frame` workplace in the faction's quarter
- **Look:** quick hands, a pincushion strapped to the wrist, black thread wound round the fingers, a widow's cap
- **Story:** Binds every inn blanket with a black edge, and stitches the guest's name inside if they never come down to breakfast.
- **At work:** stitching the edge of a blanket stretched on the frame

The Widows of the Ninth Mile: Each inn along the Graven Road keeps a table for travellers who disappeared between milestones, and the Widows serve it before the paying guests. A milestone inn and a halfway dormitory.

## Prompt for Codex

Design and sculpt Hettie Selvage, the blanket binder of The Widows of the Ninth Mile in The Hollow
March. Build from this description: quick hands, a pincushion strapped to the wrist, black thread wound round the fingers, a widow's cap. Binds every inn blanket with a black edge, and stitches the guest's name inside if they never come down to breakfast.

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
5. Pose evidence: render one combat pose and one at-work pose (stitching the edge of a blanket stretched on the frame).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/hettie_selvage/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit hettie_selvage`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "hettie_selvage",
  "name": "Hettie Selvage",
  "role": "Blanket binder",
  "look": "quick hands, a pincushion strapped to the wrist, black thread wound round the fingers, a widow's cap",
  "region": "Ninth Mile Inn",
  "variant": 0,
  "factionId": "mile_widows",
  "story": "Binds every inn blanket with a black edge, and stitches the guest's name inside if they never come down to breakfast."
}
```

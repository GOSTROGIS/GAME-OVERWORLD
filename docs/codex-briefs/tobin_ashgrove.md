# Tobin Ashgrove: Codex design brief

Status: proposed for The Blind Caravan, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Salt packer, The Blind Caravan, Blind Serai
- **Works at:** the `salt_packing` workplace in the faction's quarter
- **Look:** canvas apron stiff with salt, cracked hands bound in cloth, packing needle and twine, cap pulled low against the glare
- **Story:** Packs the salt so it sounds right when the mule walks; a pack that rings wrong is opened and packed again.
- **At work:** stitching a salt pack shut, ear close to the bundle

The Blind Caravan: Glare takes the eyes of the salt guides; a string of hollow gourds tells them where the ground has changed under the lead animal. A walled serai and wagon yards at the playa edge.

## Prompt for Codex

Design and sculpt Tobin Ashgrove, the salt packer of The Blind Caravan in The Hollow
March. Build from this description: canvas apron stiff with salt, cracked hands bound in cloth, packing needle and twine, cap pulled low against the glare. Packs the salt so it sounds right when the mule walks; a pack that rings wrong is opened and packed again.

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
5. Pose evidence: render one combat pose and one at-work pose (stitching a salt pack shut, ear close to the bundle).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/tobin_ashgrove/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit tobin_ashgrove`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "tobin_ashgrove",
  "name": "Tobin Ashgrove",
  "role": "Salt packer",
  "look": "canvas apron stiff with salt, cracked hands bound in cloth, packing needle and twine, cap pulled low against the glare",
  "region": "Blind Serai",
  "variant": 0,
  "factionId": "brine_caravan",
  "story": "Packs the salt so it sounds right when the mule walks; a pack that rings wrong is opened and packed again."
}
```

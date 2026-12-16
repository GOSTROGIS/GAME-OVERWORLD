# Pell Ashby: Codex design brief

Status: proposed for The Penny Mourners, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Tea bearer, The Penny Mourners, Cairnmarket
- **Works at:** the `tea_cart` workplace in the faction's quarter
- **Look:** black coat with brass buttons gone green, urn strap across the chest, cups hooked on the belt, cloth over one arm
- **Story:** Pours for the mourners at the burial fields, and always pours one more cup than there are mourners.
- **At work:** pouring from the urn, one cup held out to no one

The Penny Mourners: A penny buys a mourner to the burial fields; a second buys the dead a travelling name. A river market town with a mourning guildhall and cairn stalls.

## Prompt for Codex

Design and sculpt Pell Ashby, the tea bearer of The Penny Mourners in The Hollow
March. Build from this description: black coat with brass buttons gone green, urn strap across the chest, cups hooked on the belt, cloth over one arm. Pours for the mourners at the burial fields, and always pours one more cup than there are mourners.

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
5. Pose evidence: render one combat pose and one at-work pose (pouring from the urn, one cup held out to no one).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/pell_ashby/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit pell_ashby`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "pell_ashby",
  "name": "Pell Ashby",
  "role": "Tea bearer",
  "look": "black coat with brass buttons gone green, urn strap across the chest, cups hooked on the belt, cloth over one arm",
  "region": "Cairnmarket",
  "variant": 0,
  "factionId": "penny_mourners",
  "story": "Pours for the mourners at the burial fields, and always pours one more cup than there are mourners."
}
```

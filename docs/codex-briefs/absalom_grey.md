# Absalom Grey: Codex design brief

Status: proposed for The Synod of the First Light, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Keeper of the consent registry, The Synod of the First Light, Pale Measure
- **Works at:** the `consent_registry` workplace in the faction's quarter
- **Look:** long grey coat with a hundred small brass tags pinned down the front, ring of drawer keys at the belt, close-cropped white hair
- **Story:** Holds the consent of every pilgrim who let the light take something, and knows which drawers are empty.
- **At work:** drawing out a registry drawer, reading a slip held up to the light

The Synod of the First Light: The Synod keeps a sliver of dawn behind smoked glass, and pilgrims still bring barley to see whether the seed will take. White stone terraces, black glass, incomplete brass halos.

## Prompt for Codex

Design and sculpt Absalom Grey, the keeper of the consent registry of The Synod of the First Light in The Hollow
March. Build from this description: long grey coat with a hundred small brass tags pinned down the front, ring of drawer keys at the belt, close-cropped white hair. Holds the consent of every pilgrim who let the light take something, and knows which drawers are empty.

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
5. Pose evidence: render one combat pose and one at-work pose (drawing out a registry drawer, reading a slip held up to the light).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/absalom_grey/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit absalom_grey`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "absalom_grey",
  "name": "Absalom Grey",
  "role": "Keeper of the consent registry",
  "look": "long grey coat with a hundred small brass tags pinned down the front, ring of drawer keys at the belt, close-cropped white hair",
  "region": "Pale Measure",
  "variant": 0,
  "factionId": "lucent_synod",
  "story": "Holds the consent of every pilgrim who let the light take something, and knows which drawers are empty."
}
```

# Mabyn Reed: Codex design brief

Status: proposed for The Lock Brethren, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Underwater reader, The Lock Brethren, Sluice Chapel
- **Works at:** the `reading_tank` workplace in the faction's quarter
- **Look:** close-cropped hair, a waxed reading cape, a glass-fronted box on a strap, fingers pale and wrinkled from the water
- **Story:** Reads letters drowned in the lock aloud to the choir, and keeps the ones addressed to no one.
- **At work:** bent over the tank, lifting a wet page into the lamplight

The Lock Brethren: The Brethren open the chapel sluices by singing down iron pipes; each gate takes a different note. A wet stone chapel over a lock flight, iron pipes through its roof.

## Prompt for Codex

Design and sculpt Mabyn Reed, the underwater reader of The Lock Brethren in The Hollow
March. Build from this description: close-cropped hair, a waxed reading cape, a glass-fronted box on a strap, fingers pale and wrinkled from the water. Reads letters drowned in the lock aloud to the choir, and keeps the ones addressed to no one.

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
5. Pose evidence: render one combat pose and one at-work pose (bent over the tank, lifting a wet page into the lamplight).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/mabyn_reed/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit mabyn_reed`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "mabyn_reed",
  "name": "Mabyn Reed",
  "role": "Underwater reader",
  "look": "close-cropped hair, a waxed reading cape, a glass-fronted box on a strap, fingers pale and wrinkled from the water",
  "region": "Sluice Chapel",
  "variant": 0,
  "factionId": "lock_brethren",
  "story": "Reads letters drowned in the lock aloud to the choir, and keeps the ones addressed to no one."
}
```

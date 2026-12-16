# Dunstan Keel: Codex design brief

Status: proposed for The Lock Brethren, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Lamp diver, The Lock Brethren, Sluice Chapel
- **Works at:** the `lamp_diving` workplace in the faction's quarter
- **Look:** canvas diving suit rolled to the waist, brass helmet under one arm, lead boots, a sealed lamp on a hose
- **Story:** Goes down with a sealed lamp to light the lower gates, and once came up with a hymn book no one had lost.
- **At work:** seated on the rig, lacing a lead boot, helmet beside him

The Lock Brethren: The Brethren open the chapel sluices by singing down iron pipes; each gate takes a different note. A wet stone chapel over a lock flight, iron pipes through its roof.

## Prompt for Codex

Design and sculpt Dunstan Keel, the lamp diver of The Lock Brethren in The Hollow
March. Build from this description: canvas diving suit rolled to the waist, brass helmet under one arm, lead boots, a sealed lamp on a hose. Goes down with a sealed lamp to light the lower gates, and once came up with a hymn book no one had lost.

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
5. Pose evidence: render one combat pose and one at-work pose (seated on the rig, lacing a lead boot, helmet beside him).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/dunstan_keel/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit dunstan_keel`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "dunstan_keel",
  "name": "Dunstan Keel",
  "role": "Lamp diver",
  "look": "canvas diving suit rolled to the waist, brass helmet under one arm, lead boots, a sealed lamp on a hose",
  "region": "Sluice Chapel",
  "variant": 0,
  "factionId": "lock_brethren",
  "story": "Goes down with a sealed lamp to light the lower gates, and once came up with a hymn book no one had lost."
}
```

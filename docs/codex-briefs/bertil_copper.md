# Bertil Copper: Codex design brief

Status: proposed for The Saints of the Last Bed, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Launderer, The Saints of the Last Bed, Last Bed
- **Works at:** the `laundry_copper` workplace in the faction's quarter
- **Look:** sleeves rolled past the elbow, arms boiled pink, long wooden dolly stick, sackcloth apron, steam-curled hair
- **Story:** Boils the fever out of the sheets after a Saint has taken it, and swears the water runs warm for a day after.
- **At work:** working the dolly stick in the copper, leaning into the steam

The Saints of the Last Bed: A patient leaves a fever in the body of a Saint; every empty bed is carried out into the street for the next arrival. Pearl wards and laundry courts.

## Prompt for Codex

Design and sculpt Bertil Copper, the launderer of The Saints of the Last Bed in The Hollow
March. Build from this description: sleeves rolled past the elbow, arms boiled pink, long wooden dolly stick, sackcloth apron, steam-curled hair. Boils the fever out of the sheets after a Saint has taken it, and swears the water runs warm for a day after.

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
5. Pose evidence: render one combat pose and one at-work pose (working the dolly stick in the copper, leaning into the steam).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/bertil_copper/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit bertil_copper`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "bertil_copper",
  "name": "Bertil Copper",
  "role": "Launderer",
  "look": "sleeves rolled past the elbow, arms boiled pink, long wooden dolly stick, sackcloth apron, steam-curled hair",
  "region": "Last Bed",
  "variant": 0,
  "factionId": "order_of_the_last_bed",
  "story": "Boils the fever out of the sheets after a Saint has taken it, and swears the water runs warm for a day after."
}
```

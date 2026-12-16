# Crane Osier: Codex design brief

Status: proposed for The Princes of the Living Dark, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Reed-paper presser, The Princes of the Living Dark, The Innermost Village
- **Works at:** the `reed_press` workplace in the faction's quarter
- **Look:** sleeveless felt jerkin, forearms stained green-brown with pulp, reed knife at the hip, shallow mould frame in hand
- **Story:** Makes the reed paper the treaties are copied onto, soft enough to fold into the dark and not crack.
- **At work:** leaning on the press bar, pulp dripping

The Princes of the Living Dark: The princes shelter whole villages under the folds of their wings, where bodies daylight would unmake live ordinary lives. Body-architecture under a rib canopy.

## Prompt for Codex

Design and sculpt Crane Osier, the reed-paper presser of The Princes of the Living Dark in The Hollow
March. Build from this description: sleeveless felt jerkin, forearms stained green-brown with pulp, reed knife at the hip, shallow mould frame in hand. Makes the reed paper the treaties are copied onto, soft enough to fold into the dark and not crack.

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
5. Pose evidence: render one combat pose and one at-work pose (leaning on the press bar, pulp dripping).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/crane_osier/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit crane_osier`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "crane_osier",
  "name": "Crane Osier",
  "role": "Reed-paper presser",
  "look": "sleeveless felt jerkin, forearms stained green-brown with pulp, reed knife at the hip, shallow mould frame in hand",
  "region": "The Innermost Village",
  "variant": 0,
  "factionId": "charnel_night",
  "story": "Makes the reed paper the treaties are copied onto, soft enough to fold into the dark and not crack."
}
```

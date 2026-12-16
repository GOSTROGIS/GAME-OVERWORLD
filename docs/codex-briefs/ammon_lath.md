# Ammon Lath: Codex design brief

Status: proposed for The Princes of the Living Dark, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Nursery mason, The Princes of the Living Dark, The Innermost Village
- **Works at:** the `nursery_wall` workplace in the faction's quarter
- **Look:** grey work smock stiff with lime, trowel worn crescent-thin, knee guards of folded hide, eyes adjusted to the dark
- **Story:** Builds the walls children grow up behind in the wing-fold, thick enough that no daylight has ever found them.
- **At work:** pressing mortar into a course of soft stone

The Princes of the Living Dark: The princes shelter whole villages under the folds of their wings, where bodies daylight would unmake live ordinary lives. Body-architecture under a rib canopy.

## Prompt for Codex

Design and sculpt Ammon Lath, the nursery mason of The Princes of the Living Dark in The Hollow
March. Build from this description: grey work smock stiff with lime, trowel worn crescent-thin, knee guards of folded hide, eyes adjusted to the dark. Builds the walls children grow up behind in the wing-fold, thick enough that no daylight has ever found them.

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
5. Pose evidence: render one combat pose and one at-work pose (pressing mortar into a course of soft stone).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/ammon_lath/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit ammon_lath`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "ammon_lath",
  "name": "Ammon Lath",
  "role": "Nursery mason",
  "look": "grey work smock stiff with lime, trowel worn crescent-thin, knee guards of folded hide, eyes adjusted to the dark",
  "region": "The Innermost Village",
  "variant": 0,
  "factionId": "charnel_night",
  "story": "Builds the walls children grow up behind in the wing-fold, thick enough that no daylight has ever found them."
}
```

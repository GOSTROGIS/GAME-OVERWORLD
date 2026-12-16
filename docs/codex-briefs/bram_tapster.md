# Bram Tapster: Codex design brief

Status: proposed for The Assize of Weights, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Pint justice, The Assize of Weights, Pale Measure
- **Works at:** the `pint_measure` workplace in the faction's quarter
- **Look:** barrel-chested, stained leather jerkin, a row of brass pint measures hung across the chest on a strap
- **Story:** Settles disputes over short pints by measuring them before the parties, then drinks the evidence.
- **At work:** pouring from the barrel tap into a brass pint measure

The Assize of Weights: A brass balance takes testimony in one pan and the speaker's seal in the other. A white weigh house with a columned porch, evidence boxes and standard ounces.

## Prompt for Codex

Design and sculpt Bram Tapster, the pint justice of The Assize of Weights in The Hollow
March. Build from this description: barrel-chested, stained leather jerkin, a row of brass pint measures hung across the chest on a strap. Settles disputes over short pints by measuring them before the parties, then drinks the evidence.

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
5. Pose evidence: render one combat pose and one at-work pose (pouring from the barrel tap into a brass pint measure).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/bram_tapster/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit bram_tapster`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "bram_tapster",
  "name": "Bram Tapster",
  "role": "Pint justice",
  "look": "barrel-chested, stained leather jerkin, a row of brass pint measures hung across the chest on a strap",
  "region": "Pale Measure",
  "variant": 0,
  "factionId": "pale_assize",
  "story": "Settles disputes over short pints by measuring them before the parties, then drinks the evidence."
}
```

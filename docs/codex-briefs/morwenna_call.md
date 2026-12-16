# Morwenna Call: Codex design brief

Status: proposed for The Tide Mothers, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Harbour piper, The Tide Mothers, Ebb Strand
- **Works at:** the `harbour_pipe` workplace in the faction's quarter
- **Look:** storm coat buttoned high, a brass boatswain's pipe on a chain, wind-reddened face, sea boots
- **Story:** Pipes the boats home through fog, and pipes a different call for the ones carrying a body.
- **At work:** pipe to her lips beside the harbour horn, facing the water

The Tide Mothers: The Mothers know a sailor by the knot of the cord they tied at birth, and keep a second knot for anyone the sea sends back. Shingle steps, a sail loft, a cord archive.

## Prompt for Codex

Design and sculpt Morwenna Call, the harbour piper of The Tide Mothers in The Hollow
March. Build from this description: storm coat buttoned high, a brass boatswain's pipe on a chain, wind-reddened face, sea boots. Pipes the boats home through fog, and pipes a different call for the ones carrying a body.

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
5. Pose evidence: render one combat pose and one at-work pose (pipe to her lips beside the harbour horn, facing the water).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/morwenna_call/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit morwenna_call`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "morwenna_call",
  "name": "Morwenna Call",
  "role": "Harbour piper",
  "look": "storm coat buttoned high, a brass boatswain's pipe on a chain, wind-reddened face, sea boots",
  "region": "Ebb Strand",
  "variant": 0,
  "factionId": "tide_mothers",
  "story": "Pipes the boats home through fog, and pipes a different call for the ones carrying a body."
}
```

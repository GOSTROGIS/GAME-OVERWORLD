# Lida Parry: Codex design brief

Status: proposed for The Exiles of Noon, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Speaker beneath the dial, The Exiles of Noon, White Meridian
- **Works at:** the `toll_stripe` workplace in the faction's quarter
- **Look:** small and sun-darkened, a bleached canvas hood, bare feet wrapped in strips of linen, a brass dial disc worn as a brooch, her shadow drawn on the ground around her in chalk
- **Story:** The free shadows chose her by sheltering her feet, and she keeps the toll stripe that marks where the meridian ends.
- **At work:** standing at the striped bar, one hand raised to stop a traveller

The Exiles of Noon: At the meridian a shadow must stand beneath its owner at noon; those whose shadows stray live beyond the last dial. A dial field, an hour house, a shallow camp of shade awnings.

## Prompt for Codex

Design and sculpt Lida Parry, the speaker beneath the dial of The Exiles of Noon in The Hollow
March. Build from this description: small and sun-darkened, a bleached canvas hood, bare feet wrapped in strips of linen, a brass dial disc worn as a brooch, her shadow drawn on the ground around her in chalk. The free shadows chose her by sheltering her feet, and she keeps the toll stripe that marks where the meridian ends.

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
5. Pose evidence: render one combat pose and one at-work pose (standing at the striped bar, one hand raised to stop a traveller).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/lida_parry/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit lida_parry`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "lida_parry",
  "name": "Lida Parry",
  "role": "Speaker beneath the dial",
  "look": "small and sun-darkened, a bleached canvas hood, bare feet wrapped in strips of linen, a brass dial disc worn as a brooch, her shadow drawn on the ground around her in chalk",
  "region": "White Meridian",
  "variant": 0,
  "factionId": "noon_exiles",
  "story": "The free shadows chose her by sheltering her feet, and she keeps the toll stripe that marks where the meridian ends."
}
```

# Gil Hawser: Codex design brief

Status: proposed for The Chain Divers, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Storm netter, The Chain Divers, Anchor Field
- **Works at:** the `storm_net` workplace in the faction's quarter
- **Look:** oilskin coat to the shins, net needle and twine spool on a lanyard, salt-stiff beard bound with wire, one hand wrapped in sailcloth
- **Story:** Mends the nets that catch what the storms throw back, and keeps one torn net that he will not mend.
- **At work:** standing at the net frame, needle drawn through a mesh

The Chain Divers: They walk down chains to bring lost cargo up through silt, sailcloth tied round the mouth before a dive. A salvage port of chain towers and silt flats.

## Prompt for Codex

Design and sculpt Gil Hawser, the storm netter of The Chain Divers in The Hollow
March. Build from this description: oilskin coat to the shins, net needle and twine spool on a lanyard, salt-stiff beard bound with wire, one hand wrapped in sailcloth. Mends the nets that catch what the storms throw back, and keeps one torn net that he will not mend.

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
5. Pose evidence: render one combat pose and one at-work pose (standing at the net frame, needle drawn through a mesh).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/gil_hawser/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit gil_hawser`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "gil_hawser",
  "name": "Gil Hawser",
  "role": "Storm netter",
  "look": "oilskin coat to the shins, net needle and twine spool on a lanyard, salt-stiff beard bound with wire, one hand wrapped in sailcloth",
  "region": "Anchor Field",
  "variant": 0,
  "factionId": "chain_divers",
  "story": "Mends the nets that catch what the storms throw back, and keeps one torn net that he will not mend."
}
```

# Bryn Sounding: Codex design brief

Status: proposed for The Chain Divers, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Freight examiner, The Chain Divers, Anchor Field
- **Works at:** the `freight_table` workplace in the faction's quarter
- **Look:** rubber gloves to the elbow, crowbar through a belt loop, ledger in a tin case, silt dried grey to the knees, ring of brass tags at the hip
- **Story:** Opens what the divers bring up through the silt and writes down who it belonged to, if anyone still answers to it.
- **At work:** prising a crate lid with the crowbar, ledger open on the table

The Chain Divers: They walk down chains to bring lost cargo up through silt, sailcloth tied round the mouth before a dive. A salvage port of chain towers and silt flats.

## Prompt for Codex

Design and sculpt Bryn Sounding, the freight examiner of The Chain Divers in The Hollow
March. Build from this description: rubber gloves to the elbow, crowbar through a belt loop, ledger in a tin case, silt dried grey to the knees, ring of brass tags at the hip. Opens what the divers bring up through the silt and writes down who it belonged to, if anyone still answers to it.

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
5. Pose evidence: render one combat pose and one at-work pose (prising a crate lid with the crowbar, ledger open on the table).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/bryn_sounding/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit bryn_sounding`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "bryn_sounding",
  "name": "Bryn Sounding",
  "role": "Freight examiner",
  "look": "rubber gloves to the elbow, crowbar through a belt loop, ledger in a tin case, silt dried grey to the knees, ring of brass tags at the hip",
  "region": "Anchor Field",
  "variant": 0,
  "factionId": "chain_divers",
  "story": "Opens what the divers bring up through the silt and writes down who it belonged to, if anyone still answers to it."
}
```

# Ursella Finch: Codex design brief

Status: proposed for The Assize of Weights, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Presiding justice of the balance, The Assize of Weights, Pale Measure
- **Works at:** the `justice_seat` workplace in the faction's quarter
- **Look:** heavy black robe with a brass-chain collar of standard ounces, white bands at the throat, grey hair pinned flat, a seal ring on each thumb
- **Story:** Taught Maud Trefoil the law of the balance, and has never once let a sentence weigh lighter than its seal.
- **At work:** seated high on the dais, one hand resting on the small balance

The Assize of Weights: A brass balance takes testimony in one pan and the speaker's seal in the other. A white weigh house with a columned porch, evidence boxes and standard ounces.

## Prompt for Codex

Design and sculpt Ursella Finch, the presiding justice of the balance of The Assize of Weights in The Hollow
March. Build from this description: heavy black robe with a brass-chain collar of standard ounces, white bands at the throat, grey hair pinned flat, a seal ring on each thumb. Taught Maud Trefoil the law of the balance, and has never once let a sentence weigh lighter than its seal.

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
5. Pose evidence: render one combat pose and one at-work pose (seated high on the dais, one hand resting on the small balance).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/ursella_finch/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit ursella_finch`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "ursella_finch",
  "name": "Ursella Finch",
  "role": "Presiding justice of the balance",
  "look": "heavy black robe with a brass-chain collar of standard ounces, white bands at the throat, grey hair pinned flat, a seal ring on each thumb",
  "region": "Pale Measure",
  "variant": 0,
  "factionId": "pale_assize",
  "story": "Taught Maud Trefoil the law of the balance, and has never once let a sentence weigh lighter than its seal."
}
```

# Anka Mire: Codex design brief

Status: proposed for The Lock Brethren, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Voice of the lowest gate, The Lock Brethren, Sluice Chapel
- **Works at:** the `precentor_stand` workplace in the faction's quarter
- **Look:** broad and weathered, a choir smock gone green at the hem over oilskin, a brass speaking cone on a strap, throat wrapped in wool against the damp
- **Story:** Sings the lowest gate open each dawn, and is the only one who knows the drowned boy's name that would close it forever.
- **At work:** leaning into the speaking cone at the head of the pipe, mouth open on a held note

The Lock Brethren: The Brethren open the chapel sluices by singing down iron pipes; each gate takes a different note. A wet stone chapel over a lock flight, iron pipes through its roof.

## Prompt for Codex

Design and sculpt Anka Mire, the voice of the lowest gate of The Lock Brethren in The Hollow
March. Build from this description: broad and weathered, a choir smock gone green at the hem over oilskin, a brass speaking cone on a strap, throat wrapped in wool against the damp. Sings the lowest gate open each dawn, and is the only one who knows the drowned boy's name that would close it forever.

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
5. Pose evidence: render one combat pose and one at-work pose (leaning into the speaking cone at the head of the pipe, mouth open on a held note).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/anka_mire/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit anka_mire`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "anka_mire",
  "name": "Anka Mire",
  "role": "Voice of the lowest gate",
  "look": "broad and weathered, a choir smock gone green at the hem over oilskin, a brass speaking cone on a strap, throat wrapped in wool against the damp",
  "region": "Sluice Chapel",
  "variant": 0,
  "factionId": "lock_brethren",
  "story": "Sings the lowest gate open each dawn, and is the only one who knows the drowned boy's name that would close it forever."
}
```

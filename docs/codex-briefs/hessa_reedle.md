# Hessa Reedle: Codex design brief

Status: proposed for The Rushlight Post, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Word sifter, The Rushlight Post, Rushlight Fen
- **Works at:** the `word_sieve` workplace in the faction's quarter
- **Look:** shallow mesh tray strapped across the chest like a drum, ash-grey gloves, oilskin hood with ear flaps, spectacles smoked dark
- **Story:** Sieves the ash of burnt messages for words that would not burn, and keeps them in a tin she will not open.
- **At work:** shaking a mesh tray level at the sieve frame, head tilted to listen

The Rushlight Post: Messages are rolled into rushlights; each word rises in smoke as the wick burns. A stilt postal village over reed channels and duckboard causeways.

## Prompt for Codex

Design and sculpt Hessa Reedle, the word sifter of The Rushlight Post in The Hollow
March. Build from this description: shallow mesh tray strapped across the chest like a drum, ash-grey gloves, oilskin hood with ear flaps, spectacles smoked dark. Sieves the ash of burnt messages for words that would not burn, and keeps them in a tin she will not open.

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
5. Pose evidence: render one combat pose and one at-work pose (shaking a mesh tray level at the sieve frame, head tilted to listen).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/hessa_reedle/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit hessa_reedle`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "hessa_reedle",
  "name": "Hessa Reedle",
  "role": "Word sifter",
  "look": "shallow mesh tray strapped across the chest like a drum, ash-grey gloves, oilskin hood with ear flaps, spectacles smoked dark",
  "region": "Rushlight Fen",
  "variant": 0,
  "factionId": "fen_post",
  "story": "Sieves the ash of burnt messages for words that would not burn, and keeps them in a tin she will not open."
}
```

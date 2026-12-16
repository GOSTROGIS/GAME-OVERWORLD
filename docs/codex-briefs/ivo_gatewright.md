# Ivo Gatewright: Codex design brief

Status: proposed for Porters of the Ember Gate, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Toll collector, Porters of the Ember Gate, Ember Gate
- **Works at:** the `toll_booth` workplace in the faction's quarter
- **Look:** a heavy coat with brass toll tokens sewn down the lapels, a ledger slate, a voice worn hoarse
- **Story:** Collects the gate's one fee, a story, and writes down only the first line of each so no story is told twice.
- **At work:** leaning from the booth window, slate in hand

Porters of the Ember Gate: A porter carries an injured worker through the gate in a basket of cool ash. The fee is one story told to the crew on the way.

## Prompt for Codex

Design and sculpt Ivo Gatewright, the toll collector of Porters of the Ember Gate in The Hollow
March. Build from this description: a heavy coat with brass toll tokens sewn down the lapels, a ledger slate, a voice worn hoarse. Collects the gate's one fee, a story, and writes down only the first line of each so no story is told twice.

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
5. Pose evidence: render one combat pose and one at-work pose (leaning from the booth window, slate in hand).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/ivo_gatewright/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit ivo_gatewright`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "ivo_gatewright",
  "name": "Ivo Gatewright",
  "role": "Toll collector",
  "look": "a heavy coat with brass toll tokens sewn down the lapels, a ledger slate, a voice worn hoarse",
  "region": "Ember Gate",
  "variant": 0,
  "factionId": "ash_porters",
  "story": "Collects the gate's one fee, a story, and writes down only the first line of each so no story is told twice."
}
```

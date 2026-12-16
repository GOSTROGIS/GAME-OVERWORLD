# Idris Vane: Codex design brief

Status: proposed for The Chain Divers, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Weather scholar, The Chain Divers, Anchor Field
- **Works at:** the `weather_mast` workplace in the faction's quarter
- **Look:** layered coats under a wax cape, brass barometer on a strap, notebooks bound in twine, cloth cap with a weathervane pin, ink-stained fingers
- **Story:** Reads the wind for the divers; has been right about every storm and wrong about every calm.
- **At work:** face turned up to the mast, writing without looking at the page

The Chain Divers: They walk down chains to bring lost cargo up through silt, sailcloth tied round the mouth before a dive. A salvage port of chain towers and silt flats.

## Prompt for Codex

Design and sculpt Idris Vane, the weather scholar of The Chain Divers in The Hollow
March. Build from this description: layered coats under a wax cape, brass barometer on a strap, notebooks bound in twine, cloth cap with a weathervane pin, ink-stained fingers. Reads the wind for the divers; has been right about every storm and wrong about every calm.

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
5. Pose evidence: render one combat pose and one at-work pose (face turned up to the mast, writing without looking at the page).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/idris_vane/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit idris_vane`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "idris_vane",
  "name": "Idris Vane",
  "role": "Weather scholar",
  "look": "layered coats under a wax cape, brass barometer on a strap, notebooks bound in twine, cloth cap with a weathervane pin, ink-stained fingers",
  "region": "Anchor Field",
  "variant": 0,
  "factionId": "chain_divers",
  "story": "Reads the wind for the divers; has been right about every storm and wrong about every calm."
}
```

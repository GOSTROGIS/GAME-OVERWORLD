# Orla Facet: Codex design brief

Status: proposed for The Glass Witnesses, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Court stenographer, The Glass Witnesses, Mirror-Salt Court
- **Works at:** the `shorthand_desk` workplace in the faction's quarter
- **Look:** pale salt-linen robe, ink-black fingertips, shorthand slate on a cord, thin glare veil over the eyes
- **Story:** Takes down what petitioners swear to their reflections, and what the reflections seem to swear back.
- **At work:** writing fast on the slate, face turned to a pane

The Glass Witnesses: Polished salt panes ring a disputed site; petitioners swear to a reflection. A pane court and a wedding court on a white salt pan.

## Prompt for Codex

Design and sculpt Orla Facet, the court stenographer of The Glass Witnesses in The Hollow
March. Build from this description: pale salt-linen robe, ink-black fingertips, shorthand slate on a cord, thin glare veil over the eyes. Takes down what petitioners swear to their reflections, and what the reflections seem to swear back.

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
5. Pose evidence: render one combat pose and one at-work pose (writing fast on the slate, face turned to a pane).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/orla_facet/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit orla_facet`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "orla_facet",
  "name": "Orla Facet",
  "role": "Court stenographer",
  "look": "pale salt-linen robe, ink-black fingertips, shorthand slate on a cord, thin glare veil over the eyes",
  "region": "Mirror-Salt Court",
  "variant": 0,
  "factionId": "glass_witnesses",
  "story": "Takes down what petitioners swear to their reflections, and what the reflections seem to swear back."
}
```

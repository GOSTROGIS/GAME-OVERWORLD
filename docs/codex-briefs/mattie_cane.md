# Mattie Cane: Codex design brief

Status: proposed for The Penny Mourners, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** Seat caner, The Penny Mourners, Cairnmarket
- **Works at:** the `caning_bench` workplace in the faction's quarter
- **Look:** black apron with cane splints in its pocket, short knife at the wrist, mourning band on the sleeve, hair pinned under a black kerchief
- **Story:** Recanes the six stools after every procession; the seats wear through where people grip them.
- **At work:** seated low, weaving cane across a stool frame on the knees

The Penny Mourners: A penny buys a mourner to the burial fields; a second buys the dead a travelling name. A river market town with a mourning guildhall and cairn stalls.

## Prompt for Codex

Design and sculpt Mattie Cane, the seat caner of The Penny Mourners in The Hollow
March. Build from this description: black apron with cane splints in its pocket, short knife at the wrist, mourning band on the sleeve, hair pinned under a black kerchief. Recanes the six stools after every procession; the seats wear through where people grip them.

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
5. Pose evidence: render one combat pose and one at-work pose (seated low, weaving cane across a stool frame on the knees).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/mattie_cane/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit mattie_cane`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{
  "id": "mattie_cane",
  "name": "Mattie Cane",
  "role": "Seat caner",
  "look": "black apron with cane splints in its pocket, short knife at the wrist, mourning band on the sleeve, hair pinned under a black kerchief",
  "region": "Cairnmarket",
  "variant": 0,
  "factionId": "penny_mourners",
  "story": "Recanes the six stools after every procession; the seats wear through where people grip them."
}
```

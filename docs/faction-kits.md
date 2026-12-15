# Faction material kits

How each faction's ground reads. Everywhere is ruined first — cracked and
ragged stone, spalling concrete, rotting mouldy wood, rust running down iron,
grime in the corners, ash and dirt over everything, dead bark, roofs with
holes in them. A faction is known by what it has done to the ruin, not by
escaping it. Nobody's quarter is clean; some are kept, some are let go, and
the difference shows.

Texture names below are surfaces in the HOLLOW-MARCH-TEXTURES funnel
(`index.json` there lists maps, tiling size, source and licence for each).
Skin colours are the territory tints in `js/skins.js`. This document is the
kit list for dressing each area; it does not change how territory blends.

## Territory blending (unchanged)

Skins already fall off smoothly with distance from each settlement centre
(`territoryField` in `js/skins.js`), so neighbouring areas merge instead of
hard-cutting. Kits obey the same rule:

- **Shared ruined base everywhere.** Ground, walls and roofs use the ruined
  set in every territory, so a blend band never shows a clean surface
  meeting a ruined one. What changes across a border is tint, accent
  material and props — not the state of decay.
- **Accents are local, bases are shared.** A faction's accent (neon trim,
  brass, bell bronze, linen white) belongs near its centre, on doors,
  signs, shrines, machines and carried things. It thins out with distance
  exactly as its skin weight does. No accent surface is ever a whole
  ground or a whole roofline.
- **Props carry identity at borders.** Where two territories meet, put both
  factions' small things side by side — a ration scale beside a ropewalk
  post — rather than drawing a line.
- **Decay is heavier away from care.** Centres that are tended (hospice,
  abbey, weigh house) show swept thresholds and patched roofs; edges,
  yards and abandoned rows show the full ruin: `grime_mold_decal` in
  corners, `broken_roof` overhead, `ash_dirt` drifted against walls.

## The ruined base set (all factions)

| Surface | Use |
| --- | --- |
| `ruined_stone` | Cracked, ragged stone and brick walls; the default wall |
| `spalling_concrete` | Flaked, pitted concrete; yards, gate piers, undercrofts |
| `rotting_wood` | Mouldy, soft planks; doors, fences, boarded windows, jetty decks |
| `rust_streak_iron` | Iron with rust running down it; gates, hinges, tanks, signs |
| `grime_mold_decal` | Alpha decal: grime and mould blooms for corners, eaves, waterlines |
| `ash_dirt` | Ash worked into dirt; streets, yards, hearths, kiln floors |
| `dead_bark` | Pale dead bark; snags, fence posts, firewood, root husks |
| `broken_roof` | Roof tiles with gaps and slipped courses; the default roof |
| `stone_wall`, `brick`, `concrete`, `timber_planks`, `plaster`, `cobble`, `dirt`, `mud`, `moss_stone`, `moss_timber`, `bark`, `thatch`, `roof_shingle`, `roof_tin`, `metal_siding`, `rust_metal` | The older sets, now read as the less-ruined end of the same world — use where a place is still tended, and mix ruined variants in by patch and by building |

Ragged edges: broken wall tops, snapped posts and torn rooflines are
geometry, but the textures help — keep `grime_mold_decal` and dark
`ash_dirt` along breaks and under eaves so edges read eaten rather than cut.

## Cyberpunk kit — evil, demonic

**Who: The Black Signal** (`black_signal`, Mirror-Salt Theatre), and by
its thread and its offers, **The Pit of the Ninth Hour** (`ninth_hour`,
Smothered Kiln — The Pit).

Evidence in source (`data/factions.json`): the Black Signal's identity is
"cyan ribbon brings the touch of a hundred distant hands; fuchsia ribbon
carries the audience's commands back", its work is "conducting, pulse
keeping, mirror bailiffing, borrowed hands, echo surgery, cage singing",
its ground is a "pane theatre, black stair" with "signal arrays", and its
traversal is "signal and remote-control mechanics". No other faction works
through a signal, borrowed hands or a returning command ribbon. It
"offered the Pit twenty signatures", and the Pit is where the demonic half
lives in source: "twenty demons kneel beneath inverted iron halos; at the
ninth stroke they sing a black mass in patients' voices", under a cold
industrial kiln. So the cyberpunk ground is the Black Signal's, dressed
demonic; the Pit takes the same kit down into the kiln, heavier on iron
halo and obsidian, lighter on trim. The Princes of the Living Dark are
demonic in a different way — wing-folds, rib canopy, cultivated shadow —
and keep their own organic kit below; do not give them neon.

| Surface | Use |
| --- | --- |
| `blackened_metal` | Blackened plate walls, theatre shell, stair, cage frames |
| `demonic_obsidian` | Cracked black-violet stone; pane surround, altar, halo mounts |
| `neon_trim` | Emissive seams in signal red and violet (diffuse + `emis` map); trim only — door frames, stair edges, array spines, cage bars. The cyan/fuchsia ribbons themselves stay light and cloth in the air, not wall paint |
| `cable_bundle` | Bundled cable runs; drops from arrays, along the black stair, into the pane frame |
| `ruined_stone`, `spalling_concrete`, `ash_dirt`, `grime_mold_decal` | The ruin underneath — the theatre is built into a dead place, not instead of one |

Props: signal arrays and masts, cages, borrowed-hand rigs, mirror panes
with one crack kept polished, black stair, signature ledgers chained open,
inverted iron halos (Pit), bridal aisle worn into ash (Pit).
Atmosphere: darkness that the trim cuts rather than lifts; a low pulse in
the light; distant hands implied by moving shadows on the pane. Salt glare
outside the theatre makes the black inside worse. Keep the red/violet
rationed — a seam, an edge, a ring — so it reads as a signal in the dark,
not decoration.

## Steampunk kit — very rusty, ferrous

**Who, core: The Rivet Hospice** (`brass_ward`) and **The Black Kiln
Compact** (`cinder_compact`), both Cinderward. **Ferrous kin** who take
parts of the kit: Porters of the Ember Gate (`ash_porters`), the Vigil of
Cold Ash (`cinder_vigil`), the Lock Brethren (`lock_brethren`), the Chain
Divers (`chain_divers`), and the Wardens of the Dusk Bell
(`bell_wardens`) for foundry bronze only.

Evidence in source: the Rivet Hospice is named for rivets, its people had
"each a different hand in brass" fitted after the royal furnace burn, and
its needs are "brass, coal, patients"; the Compact are smiths of the
"firebrick kiln rows, quench yards, cold-furnace shrine" who must not
reopen the royal furnace; the Lock Brethren "open chapel sluices by
singing down iron pipes"; the Chain Divers walk chains in a salvage port
whose skin motif is already "rust, chain iron"; the Ember Gate and the
Smothered Kiln are gate, basket, ash-cart and kiln-floor country. Their
thread ties them together — Compact mould, Porters' basket, Black Signal
hands — which is why the steampunk and cyberpunk kits meet at the Rivet
Hospice door: brass hands, and something answering through them.

| Surface | Use |
| --- | --- |
| `heavy_rust` | The default ferrous surface; plate, tanks, machine housings, hulls |
| `riveted_plate` | Riveted iron plate; hospice doors, kiln bands, lock gates, boiler shells |
| `rusted_pipe` | Pipe runs; sluice chapel, quench lines, steam and water everywhere |
| `tarnished_brass` | Brass gone brown-green; fitted hands, gauges, valves, bell metal, balance parts — small, handled, precious |
| `rust_streak_iron`, `kiln_black_brick`, `ember_brick`, `ash_dirt`, `spalling_concrete` | Streaked iron, black and ember brick, ash ground, cracked yard concrete |

Props: boilers gone cold or barely warm, quench troughs, chain falls,
gauges with painted faces, coal scuttles, ash carts, moulds, socket and
sleeve fittings, valve wheels, pipe organs that are really sluices.
Atmosphere: rust is the colour of the place — orange-brown over iron grey,
soot over that, ash over everything. Nothing polished; brass is the only
warm metal and it is tarnished. Heat is remembered, not present: cold
furnace, cold ash, warm bricks as an omen.

## Every faction

Shared base above applies to all. "Accent" is what thins out from the
centre; "props" and "air" are what a traveller notices first.

### Hearthmere and the Underways

- **The Hearthmere Roll** (`ember_ledger`, Roll Quarter). Base:
  `ruined_stone`, `timber_planks` patched with `rotting_wood`, flour-dust
  `ash_dirt` streets. Accent: hearth amber, bread-handprint seal in
  `gold_trim_wood` on the granary door. Props: mill, ration scales, pawn
  counter, struck-through name boards. Air: queues, flour in the light,
  everything weighed.
- **Wardens of the Dusk Bell** (`bell_wardens`, Seven Towers). Base:
  `ruined_stone` towers, `broken_roof`, ropewalk `rotting_wood`. Accent:
  tarnished bell bronze (`tarnished_brass`) and hemp. Props: seven
  belfries, ropewalks, roof-runner paths, lightning rods. Air: one note at
  dusk; the town arranges itself around hearing it.
- **The Common League** (`league_of_remaining_hands`, Glove-Table Hall).
  Base: plain `plaster` and `ruined_stone`, kept swept. Accent: lamp oil
  amber, double-shuttered lanterns. Props: glove table, portable bells,
  ash ledgers, consent boards. Air: lamplight rationed and argued over.
- **The Washhouse Kin** (`the_afterward`, Washhouse Row). Base:
  `slate_blue_plaster` gone grimy, boarded `rotting_wood`, `grime_mold_decal`
  at every waterline. Accent: soap white that never quite comes clean.
  Props: boarded washhouse, stove-centred hall, carved cups, chalk names.
  Air: steam, wet wool, names rehearsed at supper.
- **The Choir Beneath the Roots** (`root_choir`, Rootshade). Base:
  `moss_stone`, `moss_timber`, `dead_bark`, root-dark earth. Accent: pear
  green and listening-bowl bronze. Props: hanging orchard, cellar beds,
  lifts, graft frames. Air: singing into roots; fruit ripening in dark.

### Dunmire and Gloamharbor

- **Sisters of the Drowned Parish** (`reed_sisters`, Dunmire Ferry).
  Base: stilt `rotting_wood`, `mud`, flood-stained `ruined_stone`.
  Accent: ferry lantern and a set table. Props: fever house, ferry
  landings, floodgates, luggage drying on lines. Air: river smell, an
  extra place always set.
- **Princes of the Living Dark** (`charnel_night`, Innermost Village).
  Base: `violet_dark_stone`, `dead_bark`, body-architecture — rib canopy,
  wing-fold shade. Accent: violet living dark (skin accent), nacre.
  Props: nursery masonry, spare-limb keeping, night escort lanterns
  hooded. Air: shelter that costs; shadow kept dense on purpose. No neon,
  no cable — this dark is grown, not wired.
- **The Drowned Pilots** (`drowned_pilots`, Gloamharbor). Base:
  `ruined_stone` harbour stairs, buried hull `rotting_wood`, `rust_streak_iron`.
  Accent: gloam teal, wax portraits. Props: pilot station, soul-count
  boards, dredgers, harbour stairs going under. Air: tide tables for the
  dead.

### Cinderward, Ember Gate, Smothered Kiln (steampunk country)

- **The Black Kiln Compact** (`cinder_compact`, Kiln Rows). Steampunk
  core. `kiln_black_brick`, `heavy_rust`, `riveted_plate`, quench-yard
  `spalling_concrete`, `ash_dirt`. Props: cold-furnace shrine, hinges and
  chain on test racks, memory-glazed basins. Air: a voice through six
  feet of firebrick.
- **The Rivet Hospice** (`brass_ward`, Rivet Hospice). Steampunk core.
  `riveted_plate` doors, `tarnished_brass` fittings, `heavy_rust`,
  `rusted_pipe`, ward `linen_plaster` stained at the edges. Props:
  fitting benches, brass hands in rows, gauges, coal steward's tally.
  At its door the cyberpunk thread touches: one cable run, one red seam,
  no more. Air: patients learning new hands.
- **Porters of the Ember Gate** (`ash_porters`, Ember Gate). Ferrous kin.
  `ember_brick`, `ash_dirt` deep in the gate, `rust_streak_iron` gate
  iron, basket wicker over `rotting_wood`. Props: ash baskets, toll
  houses, story tally. Air: cool ash, carried people, a story for a fee.
- **The Vigil of Cold Ash** (`cinder_vigil`, Vigil Dormitory). Ferrous
  kin. `kiln_black_brick` low arches, ash-cart `ash_dirt`, `heavy_rust`
  cart iron. Props: kiln-floor beds in turns, blankets, clay baths. Air:
  sleeping on a floor that must not warm.
- **The Pit of the Ninth Hour** (`ninth_hour`, The Pit). Cyberpunk kit
  gone demonic, below the Vigil. `demonic_obsidian`, `blackened_metal`,
  inverted iron halos in `rust_streak_iron`, `neon_trim` as a thin ring
  of red at the ninth stroke, `cable_bundle` down the bridal aisle.
  Props: inverted chapel, halo rings, signature and breath ledgers.
  Air: a black mass in patients' voices; the Saints' mirror, inverted.

### Hollow Abbey

- **The Abbey of the Last Clause** (`exact_word`, Hollow Abbey). Base:
  `ruined_stone` cloister, shuttered `rotting_wood`, rain inside the
  chapel. Accent: clause gold on one threshold only. Props: paper mill,
  vow archive, drain masonry, permitted-gesture boards. Air: quiet with
  paperwork in it.
- **The Saints of the Last Bed** (`order_of_the_last_bed`, procession).
  Base: `linen_plaster`, pearl-white kept against `grime_mold_decal`.
  Accent: saint white and pearl. Props: empty beds carried into the
  street, laundry courts, bottles, shrouds on lines. Air: fever leaving
  one body for another; cleanliness as labour, never as state.

### The Graven Road and March

- **The Far Mile Survey** (`unwritten_roads`, Far Mile Depot). Base:
  `spalling_concrete` depot, milestone `ruined_stone`, chalk marks.
  Accent: surveyor's ochre. Props: milestone yards, compass repair,
  waystation caches, the master map under lock. Air: two walkers per
  road; land decided by being written.
- **The Company of Unclaimed Dead** (`grave_tithe`, Unclaimed Fields).
  Base: `ash_dirt` fields, cart-shed `rotting_wood`, sheet linen greyed.
  Accent: letter-cart white. Props: charnel quarter, coffin dressing,
  footprint casts, unsent letters. Air: the dead owe nothing; the living
  keep the receipts.
- **The Court of Hide and Horn** (`pelt_court`, circuit). Base: wagon
  `timber_planks` and hide, hearing-circle `dirt`. Accent: wax-seal red,
  antler and horn. Props: wagon court, hearing rope, seal archive,
  stove and axle services. Air: justice that arrives by road.
- **The Widows of the Ninth Mile** (`mile_widows`, Ninth Mile Inn).
  Base: milestone inn `ruined_stone` and `rotting_wood`, `broken_roof`
  over the dormitory. Accent: a table set for the disappeared, kept
  better than the paying tables. Props: night keys, blanket binding,
  stables. Air: hospitality owed first to the missing.

### Pale Measure and White Meridian (light country)

- **Synod of the First Light** (`lucent_synod`, Cathedral Terraces).
  Base: `salt_white_stone` and white-gold metal gone tarnished
  (`tarnished_brass` bleached pale), black glass. Accent: captive dawn
  behind smoked glass; incomplete halos. Props: furnace of light,
  offering inspection, erasure registry. Air: restoration that burns
  memory; the ruin here is bleached, not dark.
- **The Assize of Weights** (`pale_assize`, Weigh House). Base:
  `salt_white_stone`, `worn_stone` court. Accent: brass balance
  (`tarnished_brass`), seal wax. Props: balance court, evidence boxes,
  brass ounces, crumb bailiffs. Air: testimony weighed against a seal.
- **The Exiles of Noon** (`noon_exiles`, White Meridian). Base: glare
  `sand` and `salt_white_stone`, shade cloth over `rotting_wood`. Accent:
  dial brass and shadow. Props: dial field, hour house, counterfeit
  watches. Air: noon with nowhere for a shadow to stray.

### Salt Waste, Mirror-Salt, Salt Watch

- **Keepers of the White Wells** (`white_wells`, White Wells). Base:
  white `ruined_stone` oasis courts, `sand` drifted in. Accent: ration
  cup white; a stone for a mouthful of water. Props: well custody,
  volume inspection, silo, birth tokens. Air: thirst bought back.
- **The Blind Caravan** (`brine_caravan`, Blind Serai). Base: serai
  `ruined_stone`, wagon `timber_planks`, salt-crusted `ash_dirt` pale.
  Accent: smoked lenses, gourd strings. Props: noon train, salt packs,
  road drums. Air: glare, and ground reported by sound.
- **The Glass Witnesses** (`glass_witnesses`, Mirror-Salt Court). Base:
  salt panes over `salt_white_stone`, `broken_roof` of glass. Accent:
  mirror white; one crack the Black Signal stands behind — a single
  `cable_bundle` and red seam at that pane, and nowhere else in their
  ground. Props: pane court, wedding mirrors, raised-ink records. Air:
  oaths sworn to a reflection.
- **The Black Signal** (`black_signal`, Mirror-Salt Theatre). Cyberpunk
  core; see kit above. Salt glare outside, `blackened_metal` and
  `demonic_obsidian` within, `neon_trim` seams, `cable_bundle` drops,
  cyan and fuchsia ribbons in the air. Air: a hundred distant hands, and
  commands coming back.
- **The Bitter Guard** (`bitter_guard`, Salt Watch Gate). Base: watch
  gate `ruined_stone`, tasting hall, jail kitchen `spalling_concrete`.
  Accent: brine and sackcloth. Props: opened sacks, tasting spoons,
  winter kitchens. Air: every load tasted before the kitchens trust it.

### Warden Reed, Sluice Chapel, Anchor Field, Veil Coast, Cairnmarket

- **The Rushlight Post** (`fen_post`, Rushlight Fen). Base: stilt
  `rotting_wood`, duckboards, `mud` and reed. Accent: rushlight gold.
  Props: causeways, lamp filling, word sieves, sealed rushlights. Air:
  messages that burn as they are read.
- **The Lock Brethren** (`lock_brethren`, Sluice Chapel). Ferrous kin.
  `rusted_pipe` organ pipes, `riveted_plate` lock gates, chapel
  `ruined_stone`, waterline `grime_mold_decal`. Accent: lock-water teal.
  Props: sluice flights, water clocks, hinge oil, hymn answers. Air:
  gates opened by singing down iron.
- **The Chain Divers** (`chain_divers`, Anchor Field). Ferrous kin.
  `heavy_rust` chain and hull, `rust_streak_iron`, salvage `rotting_wood`.
  Accent: chain iron orange. Props: chain towers, storm nets, freight
  examining tables, sailcloth mouths. Air: cargo coming up through silt.
- **The Rime Lanterns** (`rime_watch`, Rime Lantern Coast). Base:
  wreck-shore `rotting_wood`, `ruined_stone`, rime over `rust_streak_iron`.
  Accent: blue-ice lantern light. Props: lantern line, lightship, cliff
  ladders, ice charts. Air: a line of lights a ship must keep.
- **Mothers of the Ebb** (`tide_mothers`, Ebb Strand). Base: shingle
  steps, sail-loft `timber_planks`, harbour `rusted_pipe` in small runs.
  Accent: birth-cord knots, second knot kept. Props: cord archive, bunk
  carpentry, kelp lines. Air: the sea sends some back.
- **The Penny Mourners** (`penny_mourners`, Cairnmarket). Base: cairn
  `ruined_stone`, guildhall `timber_planks`, `broken_roof` stalls.
  Accent: penny gold, veil black. Props: six stools, cairn stalls, tea
  things, echo tutoring. Air: mourning by the penny, names for the road.

## Reading a border

A traveller should be able to tell, without a sign, whose ground they are
entering: rust thickening toward Cinderward, salt and glare toward the
Mirror-Salt, one red seam where the Signal touches a neighbour, brass
appearing in small handled things near the Hospice and the Weigh House,
linen getting cleaner toward the Saints and dirtier away from them,
mould and standing water toward Dunmire and the fen, ash underfoot toward
any kiln. The ruin is constant. The care, the metal and the light are what
change.

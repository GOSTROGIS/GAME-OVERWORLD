"""Hearth kit: the three quarters of Hearthmere and the lairs under its roofs.

The Roll (ember_ledger) keeps every name and every debt of the capital.
Its landmark is the Roll granary: a brick ration hall with a mill wheel
on the leat, a grain silo at its shoulder and a queue rail at the
counter door. Its repeated sign is the handprint seal, a loaf-board
pressed with a palm, set up wherever the Roll has counted a hearth.

The Wardens of the Dusk Bell (bell_wardens) pass one note round seven
towers at dusk. The landmark is a dusk belfry with its bell hung open
in the lantern stage and a rope down the shaft. The repeated sign is
the warden's bell post, a short post with a hand bell and a lamp.

The Common League (league_of_remaining_hands) sits at the glove table.
The landmark is the Glove-Table Hall, a long plaster assembly hall with
the delegates' table set out in front and a working glove at every
place. The repeated sign is the double-shuttered lantern.

The ten tradesfolk of the capital have their own benches here too, and
the flour cellars, fallen tile spills and cold hearths are where the
things of Hearthmere lair.

Run: python3 tools/kitgen/hearth.py
"""
import math

from kitgen import box, cyl, part, piece, write_kit

ROLL, BELL, LEAGUE, WILD = 'ember_ledger', 'bell_wardens', 'league_of_remaining_hands', 'hearth_kind'
BRICK, PLASTER, BOARD, SOOT = 'brick', 'dilapidated_plaster', 'rotting_wood', 'kiln_black_brick'
IRON, BRASS, CHALK, PLANK = 'rust_streak_iron', 'tarnished_brass', 'salt_white_stone', 'timber_planks'
STONE, LAMP, WATER, DIRT = 'worn_stone', 'ember_seam', 'cold_seam', 'ash_dirt'
ROOF, BEAM, THATCH, MUD, CLOTH = 'broken_roof', 'timber_beam', 'thatch', 'mud', 'banner'


def table(w, d, h=0.85, top=PLANK, x=0.0, z=0.0):
    parts = [box([w, 0.08, d], [x, h - 0.04, z], top)]
    for sx in (-1, 1):
        for sz in (-1, 1):
            parts.append(box([0.08, h - 0.08, 0.08], [x + sx * (w / 2 - 0.1), (h - 0.08) / 2, z + sz * (d / 2 - 0.1)], PLANK))
    return parts


def post(x, z, h, surface=BOARD, base=0.0, t=0.16):
    return box([t, h, t], [x, base + h / 2, z], surface)


def handprint(x, y, z, s=1.0):
    """A palm and four fingers pressed into a loaf board facing +z."""
    parts = [box([0.24 * s, 0.26 * s, 0.03], [x, y - 0.06 * s, z], 'ember_brick')]
    for k in range(4):
        parts.append(box([0.045 * s, 0.17 * s, 0.03], [x - 0.09 * s + k * 0.06 * s, y + 0.15 * s, z], 'ember_brick'))
    parts.append(box([0.05 * s, 0.13 * s, 0.03], [x + 0.15 * s, y - 0.02 * s, z], 'ember_brick', [0, 0, -35]))
    return parts


def stepped_roof(w, d, base, x=0.0, z=0.0, steps=4):
    return [box([w - k * (w / (steps + 1.5)), 0.6, d], [x, base + 0.3 + k * 0.6, z], ROOF) for k in range(steps)]


# --- The Roll ------------------------------------------------------------

def roll_granary():
    parts = [box([16.0, 0.2, 18.0], [0, 0.1, 0], DIRT)]
    parts.append(box([10.0, 7.0, 9.0], [-2.0, 3.7, -3.0], BRICK))
    parts += stepped_roof(10.6, 9.4, 7.2, x=-2.0, z=-3.0)
    # the silo at the hall's shoulder, its cap gone to the weather
    parts.append(cyl(4.0, 11.0, [5.6, 5.7, -3.5], STONE))
    parts.append(part('cone', [4.6, 2.0, 4.6], [5.6, 12.2, -3.5], ROOF))
    # the mill wheel on the leat at the west wall
    parts.append(box([1.2, 0.12, 8.0], [-7.6, 0.26, -3.0], WATER))
    parts.append(part('cylx', [0.5, 4.0, 4.0], [-7.4, 2.2, -2.5], PLANK))
    parts.append(part('cylx', [0.8, 0.5, 0.5], [-7.0, 2.2, -2.5], IRON))
    # the counter door and the seal above it
    parts.append(box([1.8, 3.0, 0.2], [-2.0, 1.7, 1.6], BOARD))
    parts.append(box([1.3, 1.3, 0.08], [-2.0, 4.1, 1.54], CHALK))
    parts += handprint(-2.0, 4.1, 1.6, 1.6)
    parts += [box([1.2, 1.4, 0.1], [x, 4.4, 1.52], 'blackened_metal') for x in (-5.4, 1.4)]
    # the queue rail running out from the door
    for k in range(5):
        parts.append(post(-3.2, 2.4 + k * 1.3, 1.1, IRON, base=0.2, t=0.1))
        parts.append(post(-0.8, 2.4 + k * 1.3, 1.1, IRON, base=0.2, t=0.1))
    parts.append(box([0.08, 0.08, 5.4], [-3.2, 1.3, 5.0], IRON))
    parts.append(box([0.08, 0.08, 5.4], [-0.8, 1.3, 5.0], IRON))
    # flour sacks stacked by the silo, the yard lamp
    for k, (x, z) in enumerate(((3.2, 2.0), (4.0, 2.0), (3.6, 2.6), (4.4, 2.6))):
        parts.append(part('dome', [0.8, 0.5, 0.6], [x, 0.2, z], CHALK))
    parts.append(post(6.4, 3.4, 3.2, IRON, base=0.2))
    parts.append(box([0.4, 0.44, 0.4], [6.4, 3.62, 3.4], LAMP))
    return piece('Roll granary of Hearthmere', ROLL, 'landmark', 16.0, 18.0, 13.2, parts)


def handprint_seal():
    parts = [box([0.5, 0.3, 0.5], [0, 0.15, 0], STONE), post(0, 0, 1.7, BOARD, base=0.3, t=0.14)]
    parts.append(cyl(0.9, 0.12, [0, 1.75, 0.13], 'ember_brick', rot=[90, 0, 0]))
    parts += handprint(0, 1.75, 0.2, 1.4)
    return piece('Handprint seal of the Roll', ROLL, 'prop', 0.9, 0.5, 2.2, parts)


def mill_scale():
    parts = [box([1.4, 0.3, 1.0], [0, 0.15, 0], STONE), post(0, 0, 1.6, IRON, base=0.3)]
    parts.append(box([2.0, 0.1, 0.12], [0, 1.95, 0], BRASS))
    for x in (-0.85, 0.85):
        parts.append(box([0.04, 0.5, 0.04], [x, 1.65, 0], IRON))
        parts.append(cyl(0.6, 0.06, [x, 1.37, 0], BRASS))
    parts.append(part('dome', [0.5, 0.3, 0.4], [-0.85, 1.4, 0], CHALK))
    parts += [box([0.16, 0.12, 0.16], [0.75 + k * 0.1, 1.46, 0], IRON) for k in range(2)]
    return piece("Scale inspector's mill scale", ROLL, 'workplace', 2.0, 1.0, 2.0, parts)


def pawn_table():
    parts = table(1.8, 0.8)
    parts += [cyl(0.14, 0.03, [-0.6 + k * 0.18, 0.865, -0.1], BRASS) for k in range(5)]
    parts.append(box([0.3, 0.2, 0.3], [0.5, 0.95, 0.1], SOOT))
    parts.append(box([0.12, 0.12, 0.12], [0.5, 1.11, 0.1], LAMP))
    parts.append(box([0.5, 0.06, 0.35], [0.0, 0.88, 0.2], 'blackened_metal'))
    return piece('Pawn and silver-testing table', ROLL, 'workplace', 1.8, 0.8, 1.2, parts)


def oath_stone():
    parts = [box([1.6, 0.2, 1.6], [0, 0.1, 0], STONE), box([0.9, 1.4, 0.5], [0, 0.9, 0], 'moss_stone')]
    parts += handprint(0, 1.2, 0.27, 1.2)
    parts.append(box([1.4, 0.4, 0.4], [0, 0.4, 0.75], PLANK))
    return piece('Oath stone of the Roll', ROLL, 'workplace', 1.6, 1.6, 1.6, parts)


# --- The Wardens of the Dusk Bell ----------------------------------------

def dusk_belfry():
    parts = [box([10.0, 0.2, 10.0], [0, 0.1, 0], DIRT)]
    parts.append(box([5.0, 16.0, 5.0], [0, 8.2, -1.0], STONE))
    parts += [box([5.04, 0.2, 5.04], [0, y, -1.0], 'moss_stone') for y in (4.2, 8.2, 12.2)]
    parts += [box([0.6, 1.6, 0.1], [0, y, 1.52], LAMP) for y in (6.0, 10.0, 14.0)]
    parts.append(box([1.4, 2.6, 0.2], [0, 1.5, 1.6], BOARD))
    # the open lantern stage: four posts, the beam, the bell and its rope
    for sx in (-1, 1):
        for sz in (-1, 1):
            parts.append(box([0.6, 4.0, 0.6], [sx * 2.2, 18.2, -1.0 + sz * 2.2], STONE))
    parts.append(box([5.0, 0.3, 0.4], [0, 19.9, -1.0], BEAM))
    parts.append(part('bell', [2.0, 2.0, 2.0], [0, 18.75, -1.0], BRASS))
    parts.append(box([0.06, 1.6, 0.06], [0, 17.0, -1.0], 'thatch'))
    parts.append(box([5.6, 0.5, 5.6], [0, 20.45, -1.0], ROOF))
    parts.append(part('cone', [5.6, 3.0, 5.6], [0, 22.2, -1.0], ROOF))
    # the ropewalk stakes out to the yard and a coil at the foot
    parts += [post(x, 3.6, 1.0, BOARD, base=0.2, t=0.12) for x in (-3.0, -1.0, 1.0, 3.0)]
    parts.append(box([6.2, 0.05, 0.05], [0, 1.15, 3.6], 'thatch'))
    parts.append(part('ring', [1.0, 0.24, 1.0], [3.4, 0.32, 1.8], 'thatch'))
    return piece('Dusk belfry of the Wardens', BELL, 'landmark', 10.0, 10.0, 23.7, parts)


def bell_post():
    parts = [box([0.5, 0.3, 0.5], [0, 0.15, 0], STONE), post(0, 0, 2.2, IRON, base=0.3)]
    parts.append(box([0.9, 0.08, 0.08], [0.3, 2.46, 0], IRON))
    parts.append(part('bell', [0.36, 0.4, 0.36], [0.6, 2.22, 0], BRASS))
    parts.append(box([0.3, 0.34, 0.3], [0, 2.67, 0], LAMP))
    return piece("Warden's bell post", BELL, 'prop', 1.0, 0.5, 2.9, parts)


def ropewalk():
    parts = []
    for k in range(5):
        parts.append(post(-4.0 + k * 2.0, 0, 1.1, BOARD, t=0.14))
        parts.append(box([0.5, 0.08, 0.1], [-4.0 + k * 2.0, 1.14, 0], BOARD))
    parts += [box([8.2, 0.05, 0.05], [0, 1.2, z], 'thatch') for z in (-0.12, 0.0, 0.12)]
    parts.append(box([0.6, 1.2, 0.6], [-4.6, 0.6, 0], PLANK))
    parts.append(part('cylz', [0.5, 0.5, 0.3], [-4.6, 1.0, 0.45], IRON))
    return piece("Rigger's ropewalk", BELL, 'workplace', 9.6, 0.8, 1.3, parts)


def hemp_tub():
    parts = [cyl(1.6, 0.8, [0, 0.4, 0], PLANK), cyl(1.4, 0.04, [0, 0.82, 0], WATER)]
    parts.append(box([0.6, 1.0, 0.1], [1.2, 0.5, 0], PLANK))
    parts += [box([0.04, 0.6, 0.04], [1.2 + dx, 1.3, 0.04], 'thatch') for dx in (-0.2, 0.0, 0.2)]
    return piece('Hemp washing tub', BELL, 'workplace', 2.0, 1.6, 1.6, parts)


def splice_bench():
    parts = table(1.6, 0.6, 0.8)
    parts.append(part('ring', [0.6, 0.12, 0.6], [-0.4, 0.82, 0], 'thatch'))
    parts.append(box([0.6, 0.05, 0.05], [0.3, 0.83, 0], 'thatch'))
    parts.append(part('bell', [0.26, 0.3, 0.26], [0.55, 0.91, 0.1], BRASS))
    return piece("Splice tester's bench", BELL, 'workplace', 1.6, 0.6, 1.1, parts)


# --- The Common League ---------------------------------------------------

def glove_table_hall():
    parts = [box([16.0, 0.2, 14.0], [0, 0.1, 0], DIRT)]
    parts.append(box([14.0, 6.0, 7.0], [0, 3.2, -3.0], PLASTER))
    parts += stepped_roof(14.6, 7.4, 6.2, z=-3.0)
    parts += [box([1.2, 1.6, 0.1], [x, 3.6, 0.52], 'blackened_metal') for x in (-5.0, -2.5, 2.5, 5.0)]
    parts.append(box([2.0, 3.0, 0.2], [0, 1.7, 0.6], BOARD))
    # the long delegates' table out front, a glove at every place
    parts += table(9.0, 1.2, 0.9, PLANK, z=3.6)
    for k in range(10):
        x = -4.0 + k * 0.89
        parts.append(box([0.16, 0.06, 0.24], [x, 0.93, 3.3 if k % 2 else 3.9], 'mud'))
        parts.append(box([0.4, 0.45, 0.4], [x, 0.4, 2.6 if k % 2 else 4.6], PLANK))
    # the portable bells at the table's ends, lanterns at the door
    for x in (-5.0, 5.0):
        parts.append(post(x, 3.6, 1.6, IRON, base=0.2))
        parts.append(part('bell', [0.4, 0.44, 0.4], [x, 1.58, 3.85], BRASS))
        parts.append(box([0.5, 0.08, 0.32], [x, 1.84, 3.7], IRON))
    for x in (-1.6, 1.6):
        parts.append(post(x, 1.2, 2.6, IRON, base=0.2))
        parts += [box([0.3, 0.38, 0.3], [x + dx, 2.99, 1.2], LAMP) for dx in (-0.2, 0.2)]
        parts.append(box([0.8, 0.06, 0.34], [x, 2.77, 1.2], IRON))
    return piece('Glove-Table Hall of the Common League', LEAGUE, 'landmark', 16.0, 14.0, 9.2, parts)


def double_lantern():
    parts = [box([0.5, 0.3, 0.5], [0, 0.15, 0], STONE), post(0, 0, 2.3, IRON, base=0.3)]
    parts.append(box([0.9, 0.08, 0.2], [0, 2.64, 0], IRON))
    for x in (-0.3, 0.3):
        parts.append(box([0.26, 0.34, 0.26], [x, 2.85, 0], LAMP))
        parts.append(box([0.06, 0.36, 0.3], [x - 0.16, 2.86, 0], SOOT))
        parts.append(box([0.06, 0.36, 0.3], [x + 0.16, 2.86, 0], SOOT))
    return piece('Double-shuttered lantern', LEAGUE, 'prop', 0.9, 0.5, 3.1, parts)


def glove_table():
    parts = table(2.4, 1.0, 0.9)
    parts += [box([0.16, 0.06, 0.24], [-0.9 + k * 0.45, 0.93, 0.25 if k % 2 else -0.25], 'mud') for k in range(5)]
    parts.append(box([0.5, 0.1, 0.36], [0.8, 0.95, 0], CHALK))
    return piece("Delegates' glove table", LEAGUE, 'workplace', 2.4, 1.0, 1.0, parts)


def oil_allotment():
    parts = [box([2.4, 0.2, 1.2], [0, 0.1, 0], PLANK)]
    parts += [cyl(0.7, 1.0, [x, 0.7, 0], BOARD) for x in (-0.8, 0.0, 0.8)]
    parts += [cyl(0.72, 0.06, [x, 0.6, 0], IRON) for x in (-0.8, 0.0, 0.8)]
    parts.append(box([0.2, 0.3, 0.2], [0.8, 1.35, 0], BRASS))
    return piece('Oil allotment barrels', LEAGUE, 'workplace', 2.4, 1.2, 1.5, parts)


def ash_ledger_desk():
    parts = table(1.4, 0.7, 1.05)
    parts.append(box([0.8, 0.14, 0.5], [0, 1.12, 0], SOOT))
    parts.append(box([0.7, 0.02, 0.44], [0, 1.2, 0], CHALK))
    parts.append(box([0.24, 0.3, 0.24], [0.5, 1.2, -0.1], LAMP))
    parts.append(box([0.4, 0.6, 0.4], [0, 0.3, 0.7], PLANK))
    return piece('Ash-ledger desk', LEAGUE, 'workplace', 1.4, 1.2, 1.4, parts)


# --- The tradesfolk of the capital ---------------------------------------

def brick_oven():
    parts = [box([2.2, 1.0, 1.8], [0, 0.5, 0], BRICK), part('dome', [2.0, 1.1, 1.6], [0, 1.0, 0], BRICK)]
    parts.append(box([0.6, 0.5, 0.06], [0, 1.25, 0.82], LAMP))
    parts += [box([0.3, 0.12, 0.15], [-1.4 + (k % 2) * 0.32, 0.06 + (k // 2) * 0.12, 0.6], BRICK) for k in range(6)]
    return piece("Oven mason's brick oven", ROLL, 'workplace', 2.8, 1.8, 2.1, parts)


def night_bakery():
    parts = table(2.0, 0.8, 0.9)
    parts += [part('dome', [0.34, 0.18, 0.26], [-0.7 + k * 0.28, 0.9, 0.1], 'ember_brick') for k in range(6)]
    parts.append(post(1.15, 0, 2.0, IRON))
    parts.append(box([0.3, 0.34, 0.3], [1.15, 2.17, 0], LAMP))
    return piece("Night baker's proving table", ROLL, 'workplace', 2.4, 0.8, 2.4, parts)


def seed_chest():
    parts = [box([1.4, 0.7, 0.8], [0, 0.35, 0], PLANK), box([1.44, 0.08, 0.84], [0, 0.74, 0], IRON)]
    parts += [box([0.26, 0.22, 0.26], [-0.45 + k * 0.3, 0.89, 0], 'mud' if k % 2 else THATCH) for k in range(4)]
    parts.append(box([0.6, 0.04, 0.3], [0, 0.8, 0.25], CHALK))
    return piece("Seed lender's chest", ROLL, 'workplace', 1.4, 0.8, 1.0, parts)


def town_pump():
    parts = [box([1.4, 0.3, 1.4], [0, 0.15, 0], STONE), box([0.4, 1.6, 0.4], [0, 1.1, 0], IRON)]
    parts.append(box([0.12, 0.12, 0.6], [0, 1.6, 0.5], IRON))
    parts.append(box([0.9, 0.08, 0.08], [-0.45, 1.95, 0], IRON, [0, 0, 18]))
    parts.append(box([1.0, 0.3, 0.6], [0, 0.45, 0.9], STONE))
    parts.append(box([0.8, 0.04, 0.4], [0, 0.61, 0.9], WATER))
    return piece("Pump keeper's town pump", ROLL, 'workplace', 1.4, 1.6, 2.1, parts)


def sweep_rack():
    parts = [box([1.6, 0.2, 0.5], [0, 0.1, 0], PLANK)]
    parts += [post(x, 0, 2.0, BOARD, base=0.2, t=0.06) for x in (-0.5, -0.2, 0.1, 0.4)]
    parts += [part('dome', [0.36, 0.26, 0.36], [x, 2.2, 0], SOOT) for x in (-0.5, -0.2, 0.1, 0.4)]
    parts.append(part('dome', [0.6, 0.5, 0.5], [0.7, 0.2, 0.05], 'mud'))
    return piece("Chimney sweep's brush rack", BELL, 'workplace', 1.6, 0.5, 2.5, parts)


def glazier_frame():
    parts = [box([1.8, 0.2, 0.6], [0, 0.1, 0], PLANK)]
    parts += [post(x, 0, 1.6, BOARD, base=0.2, t=0.1) for x in (-0.8, 0.8)]
    parts.append(box([1.7, 0.1, 0.1], [0, 1.85, 0], BOARD))
    parts += [box([0.7, 0.9, 0.03], [x, 1.0, 0.1 + i * 0.05], 'blackened_metal', [0, 0, -6 + i * 4])
              for i, x in enumerate((-0.35, 0.35))]
    return piece("Window mender's glazing frame", BELL, 'workplace', 1.8, 0.6, 1.9, parts)


def bird_cages():
    parts = table(1.6, 0.7, 0.8)
    for k, x in enumerate((-0.45, 0.0, 0.45)):
        parts.append(box([0.36, 0.04, 0.36], [x, 0.82, 0], BRASS))
        parts += [box([0.03, 0.42, 0.03], [x + dx, 1.05, dz], BRASS) for dx in (-0.16, 0.16) for dz in (-0.16, 0.16)]
        parts.append(part('dome', [0.38, 0.2, 0.38], [x, 1.26, 0], BRASS))
        parts.append(part('dome', [0.14, 0.12, 0.1], [x, 0.84, 0], 'ember_brick' if k == 1 else CHALK))
    return piece("Bird doctor's cages", BELL, 'workplace', 1.6, 0.7, 1.5, parts)


def letter_desk():
    parts = table(1.2, 0.7, 0.8)
    parts.append(box([0.5, 0.02, 0.36], [-0.2, 0.81, 0], CHALK))
    parts.append(box([0.24, 0.3, 0.24], [0.4, 0.95, -0.1], LAMP))
    parts.append(box([0.5, 0.45, 0.5], [0, 0.225, 0.75], PLANK))
    parts.append(box([0.5, 0.45, 0.5], [0, 0.225, -0.75], PLANK))
    return piece("Letter reader's desk", LEAGUE, 'workplace', 1.2, 2.0, 1.1, parts)


def rag_cart():
    parts = [box([1.6, 0.5, 1.0], [0, 0.7, 0], PLANK)]
    parts += [part('cylx', [0.1, 0.9, 0.9], [x, 0.45, 0], BOARD) for x in (-0.85, 0.85)]
    parts += [part('dome', [0.5, 0.35, 0.4], [-0.5 + k * 0.5, 0.95, 0], (CLOTH if k == 1 else 'mud')) for k in range(3)]
    parts.append(box([0.08, 0.08, 1.2], [0, 0.75, 1.0], BOARD))
    return piece("Rag buyer's cart", LEAGUE, 'workplace', 1.9, 2.2, 1.3, parts)


def charcoal_sacks():
    parts = [box([2.0, 0.15, 1.0], [0, 0.075, 0], PLANK)]
    parts += [part('dome', [0.6, 0.6, 0.5], [-0.65 + k * 0.65, 0.15, 0], SOOT) for k in range(3)]
    parts.append(post(1.25, 0, 1.6, BOARD))
    parts.append(box([0.6, 0.4, 0.04], [1.25, 1.4, 0.1], CHALK))
    return piece("Charcoal seller's sacks", LEAGUE, 'workplace', 2.6, 1.0, 1.6, parts)


# --- Lairs ---------------------------------------------------------------

def flour_cellar():
    parts = [box([6.0, 0.6, 5.0], [0, 0.3, 0], 'moss_stone'), box([2.4, 0.2, 1.8], [0, 0.7, 0.4], BOARD)]
    parts.append(box([2.0, 0.06, 1.4], [0, 0.83, 0.4], 'blackened_metal'))
    parts += [part('dome', [0.8, 0.4, 0.6], [x, 0.6, z], CHALK) for x, z in ((-2.0, -1.4), (2.1, -1.2), (2.2, 1.6))]
    parts.append(box([0.6, 0.06, 2.0], [-2.4, 0.03, 3.2], WATER))
    return piece('Flour cellar hatch', WILD, 'lair', 6.0, 7.0, 1.0, parts)


def tile_spill():
    parts = [box([7.0, 0.1, 5.0], [0, 0.05, 0], DIRT)]
    parts.append(box([1.6, 3.4, 1.6], [2.2, 1.8, -1.2], BRICK, [0, 0, 8]))
    for k in range(14):
        a = k * 2.4
        parts.append(box([0.5, 0.06, 0.34], [math.cos(a) * (0.8 + k * 0.16), 0.13, math.sin(a) * (0.6 + k * 0.1)], 'ember_brick', [0, k * 27, 0]))
    parts.append(box([3.0, 0.16, 2.2], [-1.6, 0.18, 0.6], ROOF, [0, 18, 0]))
    return piece('Tile spill and fallen chimney', WILD, 'lair', 7.0, 5.0, 3.6, parts)


def cold_hearth():
    parts = [box([5.0, 0.2, 4.0], [0, 0.1, 0], SOOT)]
    parts.append(box([3.6, 2.4, 0.8], [0, 1.4, -1.2], BRICK))
    parts.append(box([1.6, 1.2, 0.2], [0, 0.8, -0.72], 'blackened_metal'))
    parts += [box([0.06, 1.0, 0.06], [-0.6 + k * 0.2, 0.7, -0.55], IRON) for k in range(7)]
    parts.append(box([1.4, 0.1, 0.1], [0, 1.22, -0.55], IRON))
    parts += [part('dome', [0.7, 0.3, 0.6], [x, 0.2, 0.9], 'mud') for x in (-1.4, 0.2, 1.5)]
    return piece('Cold hearth', WILD, 'lair', 5.0, 4.0, 2.6, parts)


if __name__ == '__main__':
    print(write_kit('hearth',
        'Modular pieces for Hearthmere: the Roll (ember_ledger), the Wardens of the Dusk Bell (bell_wardens), the '
        'Common League (league_of_remaining_hands), the benches of its ten tradesfolk and the lairs under its roofs. '
        'Same frame and shapes as data/kits/steampunk.json: x along width w, y up from the settled base, z along '
        'depth d (front = +z). Generated by tools/kitgen/hearth.py. ember_seam and cold_seam parts glow. The same '
        'records drive the browser engine, the Blender script and the SlipCurve Digital Twin scene.',
        {'roll_granary': roll_granary(), 'handprint_seal': handprint_seal(), 'mill_scale': mill_scale(),
         'pawn_table': pawn_table(), 'oath_stone': oath_stone(), 'dusk_belfry': dusk_belfry(),
         'bell_post': bell_post(), 'ropewalk': ropewalk(), 'hemp_tub': hemp_tub(), 'splice_bench': splice_bench(),
         'glove_table_hall': glove_table_hall(), 'double_lantern': double_lantern(), 'glove_table': glove_table(),
         'oil_allotment': oil_allotment(), 'ash_ledger_desk': ash_ledger_desk(), 'brick_oven': brick_oven(),
         'night_bakery': night_bakery(), 'seed_chest': seed_chest(), 'town_pump': town_pump(),
         'sweep_rack': sweep_rack(), 'glazier_frame': glazier_frame(), 'bird_cages': bird_cages(),
         'letter_desk': letter_desk(), 'rag_cart': rag_cart(), 'charcoal_sacks': charcoal_sacks(),
         'flour_cellar': flour_cellar(), 'tile_spill': tile_spill(), 'cold_hearth': cold_hearth()}))

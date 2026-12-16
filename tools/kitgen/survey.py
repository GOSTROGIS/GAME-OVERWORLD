"""Survey kit: the Unwritten Roads (unwritten_roads), Far Mile Depot.

The Survey sends two walkers down every road. One records the turns, the
other the people who offered them water, and the master map decides
which land remains. The landmark is the survey depot: a long stone and
board depot with the master map nailed across its front, a milestone
yard before the door and a water cache at the corner. The repeated sign
is the milestone with its chalk band. The working folk of the Graven
March live round it: boundary walking, stone lettering, ditch cutting,
grave gardening, wool sorting, burial-cart mending, turnip selling, dry
walling, stray calling and hay measuring. Out in the barrows and the
standing stones the March's own things have their lairs.

Run: python3 tools/kitgen/survey.py
"""
import math

from kitgen import bar, box, cyl, part, piece, write_kit

F, WILD = 'unwritten_roads', 'graven_kind'
STONE, PLANK, PLASTER, CHALK = 'worn_stone', 'timber_planks', 'dilapidated_plaster', 'salt_white_stone'
IRON, ROT, DIRT, HAY = 'rust_streak_iron', 'rotting_wood', 'ash_dirt', 'thatch'
MOSS, CLOTH, LAMP = 'moss_stone', 'linen_plaster', 'ember_seam'


def milestone_parts(x, z, h=1.3):
    return [box([0.7, h, 0.45], [x, h / 2, z], STONE), part('dome', [0.7, 0.4, 0.45], [x, h, z], STONE),
            box([0.72, 0.16, 0.47], [x, h * 0.62, z], CHALK)]


def survey_depot():
    parts = [box([14.0, 0.3, 16.0], [0, 0.15, 0], DIRT)]
    parts.append(box([12.0, 5.0, 7.0], [0, 2.8, -3.5], STONE))
    for k, w in enumerate((12.4, 10.0, 7.6, 5.2, 2.8)):
        parts.append(box([w, 0.5, 7.4], [0, 5.55 + k * 0.5, -3.5], PLANK))
    # the master map across the front, its roads as iron strips
    parts.append(box([8.0, 3.0, 0.15], [0, 3.0, 0.08], PLASTER))
    for (x0, y0), (x1, y1) in (((-3.6, 1.8), (-1.0, 3.2)), ((-1.0, 3.2), (1.6, 2.4)), ((1.6, 2.4), (3.6, 4.0)),
                               ((-1.0, 3.2), (-0.2, 4.2)), ((1.6, 2.4), (2.2, 1.7))):
        parts.append(bar((x0, y0), (x1, y1), 0.08, IRON, z=0.17))
    parts.append(box([1.4, 2.4, 0.2], [4.8, 1.5, 0.1], PLANK))
    # the milestone yard before the door, and the water cache at the corner
    for x, z in ((-4.5, 3.0), (-2.5, 4.4), (-0.5, 3.0), (1.5, 4.4), (-4.5, 6.0), (-0.5, 6.0)):
        parts += [p for p in milestone_parts(x, z)]
    parts.append(box([2.4, 0.9, 1.2], [4.6, 0.75, 4.0], STONE))
    parts.append(box([2.2, 0.06, 1.0], [4.6, 1.23, 4.0], 'cold_seam'))
    parts.append(cyl(0.16, 2.6, [6.2, 1.6, 1.0], IRON))
    parts.append(box([0.34, 0.4, 0.34], [6.2, 3.1, 1.0], LAMP))
    return piece('Survey depot of the Unwritten Roads', F, 'landmark', 14.0, 16.0, 8.1, parts)


def milestone():
    lift = [box([0.9, 0.12, 0.65], [0, 0.06, 0], DIRT)]
    ms = [box([0.7, 1.3, 0.45], [0, 0.77, 0], STONE), part('dome', [0.7, 0.4, 0.45], [0, 1.42, 0], STONE),
          box([0.72, 0.16, 0.47], [0, 0.93, 0], CHALK)]
    return piece('Milestone', F, 'prop', 0.9, 0.65, 1.65, lift + ms)


def boundary_stake():
    parts = [box([0.12, 1.6, 0.12], [x, 0.8, 0], ROT) for x in (-1.5, 0.0, 1.5)]
    parts += [box([3.2, 0.05, 0.05], [0, y, 0], 'cable_bundle') for y in (1.0, 1.4)]
    parts += [box([0.2, 0.1, 0.02], [x, 1.5, 0.07], CHALK) for x in (-1.5, 0.0, 1.5)]
    parts.append(box([0.6, 0.4, 0.4], [0.6, 0.2, 0.5], CLOTH))
    return piece('Boundary stakes', F, 'workplace', 3.2, 1.0, 1.6, parts)


def letter_bench():
    parts = [box([1.6, 0.7, 0.8], [0, 0.35, 0], PLANK), box([1.0, 1.4, 0.3], [0, 1.4, 0], STONE),
             box([0.9, 0.1, 0.02], [0, 1.6, 0.16], 'kiln_black_brick'), box([0.6, 0.1, 0.02], [0, 1.35, 0.16], 'kiln_black_brick'),
             box([0.3, 0.06, 0.1], [0.6, 0.73, 0.2], IRON)]
    return piece("Stone letterer's bench", F, 'workplace', 1.6, 0.8, 2.1, parts)


def ditch_cut():
    parts = [box([4.0, 0.5, 0.8], [0, 0.25, -0.8], DIRT), box([4.0, 0.5, 0.8], [0, 0.25, 0.8], DIRT),
             box([4.0, 0.06, 0.8], [0, 0.03, 0], 'mud')]
    parts += [box([0.06, 1.2, 0.06], [1.6, 1.0, 0.8], ROT), box([0.24, 0.32, 0.04], [1.6, 0.56, 0.8], IRON)]
    return piece('Ditch cut', F, 'workplace', 4.0, 2.4, 1.6, parts)


def grave_garden():
    parts = [part('dome', [1.0, 0.4, 2.0], [0, 0.0, 0], DIRT), box([0.6, 1.0, 0.15], [0, 0.5, -1.1], STONE)]
    parts += [cyl(0.16, 0.3, [x, 0.42, z], 'moss_timber') for x, z in ((-0.25, 0.3), (0.2, -0.2), (0.0, 0.7))]
    parts += [box([0.4, 0.3, 0.3], [0.9, 0.15, 0.6], PLANK), box([0.06, 0.8, 0.06], [-0.8, 0.4, 0.8], ROT)]
    return piece('Grave garden', F, 'workplace', 2.0, 2.4, 1.0, parts)


def wool_bench():
    parts = [box([2.4, 0.1, 1.0], [0, 0.85, 0], PLANK)]
    parts += [box([0.1, 0.8, 0.1], [x, 0.4, z], PLANK) for x in (-1.1, 1.1) for z in (-0.4, 0.4)]
    parts += [part('dome', [0.7, 0.35, 0.6], [x, 0.9, 0], CLOTH) for x in (-0.7, 0.1)]
    parts += [box([0.6, 0.7, 0.6], [x, 0.35, 0.9], 'linen_plaster') for x in (-0.6, 0.4)]
    return piece('Wool-sorting bench', F, 'workplace', 2.4, 1.6, 1.3, parts)


def cart_repair():
    parts = [box([0.5, 0.5, 0.5], [x, 0.25, z], STONE) for x in (-0.8, 0.8) for z in (-1.2, 1.2)]
    parts.append(box([1.8, 0.2, 3.0], [0, 0.6, 0], PLANK))
    parts.append(box([1.6, 0.5, 2.0], [0, 0.95, -0.2], 'blackened_metal'))
    parts.append(part('cylx', [0.12, 1.3, 1.3], [1.2, 0.65, 0.8], ROT))
    parts += [box([0.1, 0.1, 1.6], [x, 0.75, 2.2], ROT) for x in (-0.5, 0.5)]
    return piece('Burial cart on blocks', F, 'workplace', 2.6, 3.4, 1.3, parts)


def turnip_stall():
    parts = [box([2.0, 0.8, 1.0], [0, 0.4, 0], PLANK)]
    parts += [part('dome', [0.18, 0.16, 0.18], [-0.8 + (k % 6) * 0.3, 0.8, -0.3 + (k // 6) * 0.3], 'mud') for k in range(12)]
    parts += [cyl(0.1, 2.0, [x, 1.0, -0.5], ROT) for x in (-0.95, 0.95)]
    parts.append(box([2.2, 0.06, 1.4], [0, 2.03, -0.1], CLOTH))
    return piece('Turnip stall', F, 'workplace', 2.2, 1.4, 2.1, parts)


def drywall_course():
    parts = []
    for row in range(4):
        n = 7 - row
        for k in range(n):
            parts.append(box([0.6, 0.3, 0.7 - row * 0.08], [-1.9 + k * 0.62 + row * 0.31, 0.15 + row * 0.3, 0],
                             MOSS if (row + k) % 3 == 0 else STONE))
    parts += [box([0.5, 0.3, 0.4], [x, 0.15, 0.8], STONE) for x in (1.6, 2.1)]
    return piece('Dry-wall course', F, 'workplace', 4.4, 1.2, 1.2, parts)


def dog_post():
    parts = [box([1.2, 0.9, 1.0], [0, 0.45, 0], PLANK), box([1.3, 0.1, 1.1], [0, 0.95, 0], ROT),
             box([0.5, 0.5, 0.05], [0, 0.4, 0.51], 'blackened_metal'), cyl(0.12, 1.6, [1.0, 0.8, 0.4], ROT),
             cyl(0.03, 0.7, [1.07, 1.25, 0.4], 'cable_bundle'), cyl(0.3, 0.1, [0.9, 0.05, 0.9], IRON)]
    return piece("Stray caller's post", F, 'workplace', 1.6, 1.4, 1.6, parts)


def hay_measure():
    parts = [part('dome', [2.6, 2.4, 2.2], [0, 0.0, 0], HAY), cyl(0.1, 3.4, [1.5, 1.7, 0.6], ROT)]
    parts += [box([0.18, 0.04, 0.12], [1.5, 0.5 + k * 0.5, 0.67], CHALK) for k in range(6)]
    return piece('Hay rick and measuring pole', F, 'workplace', 3.2, 2.4, 3.4, parts)


def barrow_lair():
    parts = [part('dome', [6.0, 2.4, 5.0], [0, 0, 0], 'moss_stone')]
    parts += [box([0.5, 1.6, 0.5], [x, 0.8, 2.6], STONE) for x in (-0.8, 0.8)]
    parts.append(box([2.2, 0.4, 0.7], [0, 1.8, 2.6], STONE))
    parts.append(box([1.1, 1.5, 0.1], [0, 0.75, 2.55], 'blackened_metal'))
    parts += [box([0.4, 0.4, 0.4], [x, 0.2, z], STONE) for x, z in ((-2.4, 2.0), (2.2, 2.4), (2.8, -0.6))]
    return piece('Barrow mouth', WILD, 'lair', 6.0, 5.4, 2.4, parts)


def stone_ring_lair():
    parts = [box([7.0, 0.1, 7.0], [0, 0.05, 0], 'mud')]
    for k in range(7):
        a = 2 * math.pi * k / 7
        h = 2.2 + 0.6 * ((k * 3) % 4) / 3
        parts.append(box([0.7, h, 0.5], [math.cos(a) * 3.0, 0.1 + h / 2, math.sin(a) * 3.0], STONE, [0, -math.degrees(a), 0]))
    parts.append(box([1.4, 0.5, 0.9], [0, 0.35, 0], MOSS))
    return piece('Ring of standing stones', WILD, 'lair', 7.0, 7.0, 3.0, parts)


if __name__ == '__main__':
    print(write_kit('survey',
        'Modular pieces for the Unwritten Roads (Far Mile Depot) and the lairs of the Graven March. Same frame and '
        'shapes as data/kits/steampunk.json: x along width w, y up from the settled base, z along depth d '
        '(front = +z). Generated by tools/kitgen/survey.py. ember_seam and cold_seam parts glow. The same records '
        'drive the browser engine, the Blender script and the SlipCurve Digital Twin scene.',
        {'survey_depot': survey_depot(), 'milestone': milestone(), 'boundary_stake': boundary_stake(),
         'letter_bench': letter_bench(), 'ditch_cut': ditch_cut(), 'grave_garden': grave_garden(),
         'wool_bench': wool_bench(), 'cart_repair': cart_repair(), 'turnip_stall': turnip_stall(),
         'drywall_course': drywall_course(), 'dog_post': dog_post(), 'hay_measure': hay_measure(),
         'barrow_lair': barrow_lair(), 'stone_ring_lair': stone_ring_lair()}))

"""Fen kit: the Sisters of the Drowned Parish (reed_sisters), Dunmire Ferry.

A fever-house and ferry order on the blackwater. On a night of high
water the Sisters set an extra place at supper, and whoever arrives by
water eats before giving a name. The landmark is the fever house on its
stilts with the long supper table on the deck, and the repeated sign is
that extra place: a table and an empty chair at the water's edge with a
bowl and a candle left burning. Each catalog person has a workplace, and
the fen's creatures have their dens out in the reeds.

Run: python3 tools/kitgen/fen.py
"""
import math
from kitgen import box, cyl, part, piece, write_kit

F = 'reed_sisters'
WOOD, OLD, IRON, MUD, STONE = 'rotting_wood', 'dead_bark', 'heavy_rust', 'mud', 'ruined_stone'
CANDLE, COLD = 'ember_seam', 'cold_seam'


def posts(xs, zs, h, dia=0.24, surface=OLD):
    return [cyl(dia, h, [x, h / 2, z], surface) for x in xs for z in zs]


def chair(x, z, face=1):
    """An empty chair facing +z (face=1) or -z, legs on the ground."""
    ps = posts((x - 0.2, x + 0.2), (z - 0.2, z + 0.2), 0.45, 0.06, WOOD)
    ps.append(box([0.5, 0.06, 0.5], [x, 0.48, z], WOOD))
    ps.append(box([0.5, 0.6, 0.06], [x, 0.81, z - face * 0.22], WOOD))
    return ps


def fever_house():
    parts = posts((-6, -2, 2, 6), (-5, 0, 5), 2.6, 0.38)
    parts.append(box([13.4, 0.3, 11.4], [0, 2.75, 0], WOOD))
    # the house on the deck: plank walls, a sagging tin roof, a lit sickroom
    parts.append(box([9, 4.2, 6.5], [0, 5.0, -2.2], WOOD))
    parts.append(box([5.0, 0.22, 7.4], [-2.3, 7.85, -2.2], 'roof_tin', [0, 0, 24]))
    parts.append(box([5.0, 0.22, 7.4], [2.3, 7.85, -2.2], 'roof_tin', [0, 0, -24]))
    for x in (-2.6, 2.6):
        parts.append(box([1.2, 1.3, 0.08], [x, 5.3, 1.1], 'blackened_metal'))
        parts.append(box([1.0, 1.1, 0.04], [x, 5.3, 1.14], CANDLE))
    parts.append(box([1.4, 2.4, 0.1], [0, 4.1, 1.12], 'blackened_metal'))
    # the long supper table on the front deck, every chair empty, one place set
    parts.append(box([7.0, 0.12, 1.2], [0, 3.85, 3.6], WOOD))
    for x in (-3.2, 3.2):
        parts.append(box([0.12, 0.95, 1.0], [x, 3.37, 3.6], WOOD))
    for i, x in enumerate((-2.4, -0.8, 0.8, 2.4)):
        for side in (-1, 1):
            parts += [dict(p, at=[p['at'][0], p['at'][1] + 2.9, p['at'][2]]) for p in chair(x, 3.6 + side * 0.95, -side)]
    parts.append(cyl(0.34, 0.12, [2.4, 3.97, 3.6], 'tarnished_brass'))
    parts.append(cyl(0.09, 0.26, [2.75, 4.04, 3.4], CANDLE))
    # landing stair down to the water, and the drowned parish bell hung
    # under the deck where the high water reaches it
    for k in range(6):
        parts.append(box([1.6, 0.12, 0.5], [5.6, 2.6 - k * 0.45, 6.0 + k * 0.45], WOOD))
    parts.append(box([0.16, 2.9, 3.0], [4.75, 1.45, 7.1], WOOD))
    parts.append(part('cylx', [5.0, 0.2, 0.2], [0, 2.45, -0.2], IRON))
    parts.append(part('bell', [1.3, 1.4, 1.3], [0, 1.65, -0.2], IRON))
    parts.append(cyl(0.5, 0.06, [0, 0.98, -0.2], COLD))
    return piece('Fever house of the Drowned Parish', F, 'landmark', 13.4, 14, 9.1, parts)


def extra_place():
    parts = [box([0.9, 0.08, 0.7], [0, 0.78, 0], WOOD)]
    parts += posts((-0.38, 0.38), (-0.28, 0.28), 0.74, 0.07, WOOD)
    parts += chair(0, 0.75, -1)
    parts.append(cyl(0.3, 0.1, [0, 0.87, 0.15], 'tarnished_brass'))
    parts.append(cyl(0.08, 0.24, [0.3, 0.94, -0.15], CANDLE))
    parts.append(box([0.5, 0.3, 0.5], [-0.75, 0.15, -0.5], MUD))
    return piece('The extra place set by the water', F, 'prop', 1.9, 1.7, 1.3, parts)


def eel_smoker():
    parts = [box([1.6, 2.2, 1.2], [0, 1.1, 0], 'brick'), cyl(0.3, 1.0, [0.4, 2.7, -0.2], IRON),
             part('cylx', [2.6, 0.08, 0.08], [0, 2.3, 0.9], WOOD)]
    parts += posts((-1.25, 1.25), (0.9,), 2.3, 0.12, WOOD)
    for x in (-0.9, -0.5, -0.1, 0.3, 0.7):
        parts.append(cyl(0.07, 0.7, [x, 1.91, 0.9], 'blackened_metal'))
    return piece('Eel smoker', F, 'workplace', 2.6, 2.2, 3.2, parts)


def bail_skiff():
    parts = [box([1.2, 0.5, 4.2], [0, 0.25, 0], WOOD), box([0.9, 0.06, 3.6], [0, 0.52, 0], MUD),
             box([0.1, 0.5, 4.3], [-0.6, 0.45, 0], OLD), box([0.1, 0.5, 4.3], [0.6, 0.45, 0], OLD),
             cyl(0.35, 0.4, [1.1, 0.2, 0.8], IRON), box([0.08, 0.08, 2.4], [-1.0, 0.04, -0.6], WOOD)]
    return piece('Bailed ferry skiff', F, 'workplace', 2.4, 4.3, 0.7, parts)


def rush_loom():
    parts = posts((-1.0, 1.0), (0,), 2.0, 0.14, WOOD)
    parts += [part('cylx', [2.2, 0.12, 0.12], [0, 1.95, 0], WOOD), part('cylx', [2.2, 0.12, 0.12], [0, 0.4, 0], WOOD),
              box([1.8, 1.4, 0.05], [0, 1.15, 0], 'thatch')]
    for k, x in enumerate((-0.6, 0.0, 0.6)):
        parts.append(cyl(0.3, 1.4, [x, 0.7, 0.8 + 0.1 * k], 'thatch'))
    return piece('Rush loom', F, 'workplace', 2.2, 1.4, 2.0, parts)


def leech_jars():
    parts = [box([1.8, 0.1, 0.6], [0, 0.8, 0], WOOD)] + posts((-0.8, 0.8), (-0.22, 0.22), 0.76, 0.07, WOOD)
    for x in (-0.6, -0.2, 0.2, 0.6):
        parts.append(cyl(0.26, 0.36, [x, 1.03, 0], 'blackened_metal'))
        parts.append(cyl(0.12, 0.08, [x, 1.25, 0], COLD))
    parts.append(cyl(0.5, 0.5, [1.3, 0.25, 0.2], IRON))
    return piece('Leech jars', F, 'workplace', 2.3, 0.9, 1.3, parts)


def dye_vat():
    parts = [cyl(1.4, 0.8, [0, 0.4, 0], WOOD), cyl(1.2, 0.05, [0, 0.79, 0], 'blackened_metal')]
    parts += posts((-1.6, 1.6), (1.0,), 1.9, 0.1, WOOD)
    parts.append(part('cylx', [3.3, 0.05, 0.05], [0, 1.85, 1.0], IRON))
    for x in (-1.0, 0.0, 1.0):
        parts.append(box([0.8, 1.1, 0.04], [x, 1.28, 1.0], 'cable_bundle'))
    return piece('Net dye vat', F, 'workplace', 3.3, 2.0, 1.9, parts)


def test_footbridge():
    parts = []
    for x in (-2.2, 2.2):
        parts += posts((x,), (-0.5, 0.5), 0.6, 0.14, OLD)
    parts.append(box([4.8, 0.1, 1.2], [0, 0.65, 0], WOOD))
    parts.append(box([0.6, 0.1, 1.2], [0.6, 0.6, 0], OLD, [0, 0, 8]))
    parts.append(cyl(0.3, 0.3, [2.8, 0.15, -0.8], STONE))
    return piece('Footbridge under test', F, 'workplace', 4.8, 1.4, 0.7, parts)


def bog_lantern_post():
    parts = [cyl(0.2, 3.4, [0, 1.7, 0], OLD), part('cylx', [1.0, 0.1, 0.1], [0.3, 3.3, 0], WOOD),
             cyl(0.04, 0.4, [0.7, 3.05, 0], IRON), box([0.3, 0.4, 0.3], [0.7, 2.65, 0], IRON),
             box([0.2, 0.28, 0.32], [0.7, 2.65, 0], CANDLE), box([0.6, 0.4, 0.6], [0, 0.2, 0], MUD)]
    return piece('Bog lantern post', F, 'workplace', 1.0, 0.6, 3.4, parts)


def peat_stack():
    parts = []
    for row in range(4):
        for k in range(4 - row):
            parts.append(box([0.6, 0.25, 1.2], [(k - (3 - row) / 2) * 0.62, 0.125 + row * 0.25, 0], 'ash_dirt'))
    parts.append(cyl(0.06, 1.3, [1.6, 0.65, 0.4], WOOD))
    parts.append(box([0.24, 0.3, 0.04], [1.6, 0.15, 0.4], IRON))
    return piece('Peat brick stack', F, 'workplace', 3.2, 1.3, 1.1, parts)


def comb_bench():
    parts = [box([1.6, 0.1, 0.6], [0, 0.75, 0], WOOD)] + posts((-0.7, 0.7), (-0.22, 0.22), 0.7, 0.07, WOOD)
    for x in (-0.5, -0.15, 0.2, 0.5):
        parts.append(box([0.26, 0.04, 0.12], [x, 0.82, 0.05], 'salt_white_stone'))
    parts.append(box([0.4, 0.45, 0.4], [0, 0.23, 0.7], WOOD))
    return piece('River comb bench', F, 'workplace', 1.6, 1.3, 0.85, parts)


def wader_rack():
    parts = posts((-1.0, 1.0), (0,), 1.9, 0.12, WOOD)
    parts.append(part('cylx', [2.2, 0.08, 0.08], [0, 1.85, 0], WOOD))
    for x in (-0.6, 0.0, 0.6):
        parts.append(box([0.4, 1.3, 0.16], [x, 1.16, 0], 'blackened_metal'))
    parts.append(cyl(0.5, 0.4, [1.5, 0.2, 0.3], WOOD))
    return piece('Wader stitching rack', F, 'workplace', 2.4, 0.8, 1.9, parts)


def reed_den():
    parts = [part('dome', [5.0, 1.8, 4.2], [0, 0, 0], 'thatch')]
    for k, (x, z) in enumerate(((-1.6, 1.2), (1.4, 1.0), (0.2, -1.5))):
        parts.append(cyl(0.5, 2.4 + 0.3 * k, [x, 1.2 + 0.15 * k, z], 'dead_bark', rot=[8 * (k - 1), 0, 10 - 8 * k]))
    parts.append(box([1.4, 0.7, 0.1], [0, 0.35, 2.05], 'blackened_metal'))
    parts.append(cyl(0.3, 0.3, [1.8, 0.15, 1.8], 'salt_white_stone'))
    return piece('Reed den', 'fen_kind', 'lair', 5.0, 4.2, 2.8, parts)


def mire_pool():
    parts = []
    for k in range(10):
        a = k / 10 * math.tau
        parts.append(cyl(0.7, 0.35, [2.4 * math.cos(a), 0.17, 2.0 * math.sin(a)], STONE))
    parts.append(cyl(4.2, 0.06, [0, 0.03, 0], 'blackened_metal', depth=3.4))
    parts.append(cyl(1.0, 0.04, [0.6, 0.08, 0.2], COLD))
    parts.append(cyl(0.2, 1.2, [-2.6, 0.6, 0.8], 'dead_bark'))
    return piece('Mire pool', 'fen_kind', 'lair', 5.6, 4.8, 1.2, parts)


if __name__ == '__main__':
    print(write_kit('fen',
        'Modular pieces for the Sisters of the Drowned Parish (Dunmire Ferry). Same frame and shapes as '
        'data/kits/steampunk.json: x along width w, y up from the settled base, z along depth d (front = +z). '
        'Generated by tools/kitgen/fen.py. cold_seam and ember_seam parts glow. The same records drive the '
        'browser engine, the Blender script and the SlipCurve Digital Twin scene.',
        {'fever_house': fever_house(), 'extra_place': extra_place(), 'eel_smoker': eel_smoker(),
         'bail_skiff': bail_skiff(), 'rush_loom': rush_loom(), 'leech_jars': leech_jars(), 'dye_vat': dye_vat(),
         'test_footbridge': test_footbridge(), 'bog_lantern_post': bog_lantern_post(), 'peat_stack': peat_stack(),
         'comb_bench': comb_bench(), 'wader_rack': wader_rack(), 'reed_den': reed_den(), 'mire_pool': mire_pool()}))

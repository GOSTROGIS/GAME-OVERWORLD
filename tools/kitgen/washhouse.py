"""Washhouse kit: the Afterward (the_afterward), Washhouse Row.

The washhouse counts its kin at supper. Anyone who answers twice is
given two bowls and a place near the stove until the voices agree. The
landmark is the boarded washhouse: a long soot-brick hall with its
windows boarded, the great stove chimney rising at its back, copper
tubs set out in the yard and the count board by the supper door. The
repeated sign is the count board, chalk tallies on a slate. The
underway folk work round it, and the drains and the sump below the row
are where the things of the Underways lair.

Run: python3 tools/kitgen/washhouse.py
"""
import math

from kitgen import box, cyl, part, piece, write_kit

F, WILD = 'the_afterward', 'underway_kind'
BRICK, PLASTER, BOARD, SOOT = 'brick', 'dilapidated_plaster', 'rotting_wood', 'kiln_black_brick'
IRON, COPPER, CHALK, PLANK = 'rust_streak_iron', 'tarnished_brass', 'salt_white_stone', 'timber_planks'
STONE, LAMP, WATER, DIRT = 'worn_stone', 'ember_seam', 'cold_seam', 'ash_dirt'


def tallies(x, y, z, n=3):
    parts = [box([0.9, 0.6, 0.05], [x, y, z], SOOT)]
    for g in range(n):
        for k in range(4):
            parts.append(box([0.025, 0.3, 0.02], [x - 0.33 + g * 0.26 + k * 0.045, y, z + 0.035], CHALK))
        parts.append(box([0.22, 0.025, 0.02], [x - 0.26 + g * 0.26, y, z + 0.035], CHALK, [0, 0, 35]))
    return parts


def boarded_washhouse():
    parts = [box([14.0, 0.2, 16.0], [0, 0.1, 0], DIRT)]
    parts.append(box([12.0, 6.0, 8.0], [0, 3.2, -3.0], BRICK))
    for k, w in enumerate((12.4, 10.0, 7.6, 5.2)):
        parts.append(box([w, 0.6, 8.4], [0, 6.5 + k * 0.6, -3.0], 'broken_roof'))
    # boarded windows, planks nailed across each
    for x in (-4.0, -1.4, 1.4, 4.0):
        parts.append(box([1.4, 1.6, 0.1], [x, 3.6, 1.05], 'blackened_metal'))
        parts += [box([1.6, 0.22, 0.08], [x, 3.6 + dy, 1.12], BOARD, [0, 0, rz]) for dy, rz in ((-0.4, 8), (0.1, -6), (0.5, 4))]
    parts.append(box([1.4, 2.6, 0.2], [0, 1.5, 1.1], BOARD))
    parts += tallies(1.4, 1.9, 1.1)
    # the stove chimney at the back, warm at its mouth
    parts.append(box([2.0, 11.0, 2.0], [-3.5, 5.7, -7.4], BRICK))
    parts.append(box([1.4, 0.2, 1.4], [-3.5, 11.3, -7.4], LAMP))
    # copper tubs in the yard and a stack of washboards
    for x in (-4.0, -2.2, 3.6):
        parts.append(cyl(1.3, 0.8, [x, 0.6, 4.2], COPPER))
        parts.append(cyl(1.1, 0.04, [x, 1.01, 4.2], WATER))
    parts.append(box([0.9, 1.2, 0.4], [5.6, 0.8, 3.0], PLANK))
    parts.append(cyl(0.16, 2.6, [5.4, 1.5, 1.6], IRON))
    parts.append(box([0.34, 0.38, 0.34], [5.4, 2.99, 1.6], LAMP))
    return piece('Boarded washhouse of the Afterward', F, 'landmark', 14.0, 16.0, 11.4, parts)


def count_board():
    parts = [box([0.5, 0.3, 0.5], [0, 0.15, 0], STONE), box([0.12, 2.0, 0.12], [0, 1.3, 0], BOARD)]
    parts += tallies(0, 1.8, 0.09, n=2)
    return piece('Count board', F, 'prop', 0.9, 0.5, 2.3, parts)


def tile_heap():
    parts = [box([2.0, 0.3, 1.4], [0, 0.15, 0], DIRT)]
    parts += [part('cylz', [0.3, 0.3, 0.5], [-0.6 + (k % 4) * 0.4, 0.45 + (k // 4) * 0.28, (k % 2) * 0.3 - 0.15], BRICK)
              for k in range(8)]
    parts.append(box([0.5, 0.4, 0.4], [0.9, 0.5, 0.5], PLANK))
    return piece('Drain-tile heap', F, 'workplace', 2.0, 1.4, 1.0, parts)


def mushroom_stove():
    parts = [box([1.2, 0.8, 0.9], [0, 0.4, 0], SOOT), box([0.6, 0.06, 0.4], [0, 0.82, 0.15], LAMP),
             cyl(0.5, 0.3, [0, 0.95, -0.1], IRON), cyl(0.3, 1.4, [0.4, 1.5, -0.3], IRON)]
    parts += [box([1.2, 0.08, 0.6], [1.4, 0.85, 0], PLANK)] + [box([0.08, 0.8, 0.08], [x, 0.4, 0], PLANK) for x in (0.9, 1.9)]
    parts += [part('dome', [0.2, 0.14, 0.2], [1.1 + k * 0.22, 0.89, 0.05], 'mud') for k in range(4)]
    return piece("Mushroom cook's stove", F, 'workplace', 2.4, 0.9, 2.2, parts)


def pin_anvil():
    parts = [cyl(0.6, 0.6, [0, 0.3, 0], BOARD), box([0.5, 0.2, 0.25], [0, 0.7, 0], IRON),
             box([1.0, 0.7, 0.5], [0.9, 0.35, 0], PLANK)]
    parts += [box([0.03, 0.03, 0.3], [0.7 + k * 0.08, 0.715, 0.0], IRON) for k in range(5)]
    return piece('Grate-pin anvil', F, 'workplace', 1.6, 0.6, 0.8, parts)


def watermark_wall():
    parts = [box([3.0, 2.4, 0.4], [0, 1.2, 0], BRICK)]
    parts += [box([3.02, 0.06, 0.42], [0, y, 0], 'moss_stone') for y in (0.5, 0.9, 1.3, 1.7)]
    parts += [box([0.05, 0.3, 0.02], [-1.2 + k * 0.3, 1.0 + (k % 3) * 0.3, 0.22], CHALK) for k in range(6)]
    return piece('Water-mark wall', F, 'workplace', 3.0, 0.4, 2.4, parts)


def cat_basket():
    parts = [cyl(0.8, 0.4, [x, 0.2, 0], 'thatch') for x in (-0.5, 0.5)]
    parts += [part('dome', [0.4, 0.25, 0.3], [x, 0.4, 0], 'mud') for x in (-0.5, 0.5)]
    parts.append(cyl(0.3, 0.1, [0, 0.05, 0.6], COPPER))
    return piece("Cellar-cat baskets", F, 'workplace', 1.8, 1.0, 0.65, parts)


def seam_wall():
    parts = [box([2.4, 2.2, 0.5], [0, 1.1, 0], BRICK), part('cone', [0.4, 0.6, 0.4], [0.4, 1.4, 0.45], COPPER, [90, 0, 0]),
             box([0.5, 0.45, 0.5], [-0.6, 0.225, 0.6], PLANK)]
    return piece('Brick-seam listening wall', F, 'workplace', 2.4, 1.0, 2.2, parts)


def lamp_bench():
    parts = [box([1.8, 0.1, 0.7], [0, 0.85, 0], PLANK)]
    parts += [box([0.1, 0.8, 0.1], [x, 0.4, z], PLANK) for x in (-0.8, 0.8) for z in (-0.25, 0.25)]
    parts += [box([0.2, 0.28, 0.2], [-0.5 + k * 0.33, 1.04, 0], LAMP if k == 1 else COPPER) for k in range(4)]
    parts += [cyl(0.12, 0.12, [0.7, 0.96, 0.2], s) for s in ('ember_brick',)]
    return piece("Stair-lamp painter's bench", F, 'workplace', 1.8, 0.7, 1.2, parts)


def ice_sled():
    parts = [box([0.1, 0.12, 2.2], [x, 0.06, 0], IRON) for x in (-0.5, 0.5)]
    parts.append(box([1.2, 0.1, 2.0], [0, 0.17, 0], PLANK))
    parts += [box([0.5, 0.4, 0.5], [x, 0.42, z], 'cold_seam') for x in (-0.28, 0.28) for z in (-0.5, 0.2)]
    parts += [box([0.06, 0.06, 0.9], [x, 0.2, 1.4], BOARD) for x in (-0.4, 0.4)]
    return piece('Ice-cellar sled', F, 'workplace', 1.2, 3.0, 0.7, parts)


def beam_trestle():
    parts = [box([0.2, 1.2, 0.8], [x, 0.6, 0], BOARD) for x in (-1.6, 1.6)]
    parts.append(box([4.0, 0.4, 0.4], [0, 1.4, 0], 'timber_beam'))
    parts += [box([0.12, 0.2, 0.12], [x, 1.7, 0.1], CHALK) for x in (-0.8, 0.3)]
    return piece("Beam inspector's trestle", F, 'workplace', 4.0, 0.8, 1.8, parts)


def ribbon_reel():
    parts = [box([0.5, 0.3, 0.5], [0, 0.15, 0], STONE), cyl(0.14, 1.8, [0, 1.2, 0], BOARD)]
    parts += [part('cylx', [0.3, 0.3, 0.3], [0.2, y, 0], s) for y, s in ((0.9, 'banner'), (1.3, 'ember_brick'), (1.7, CHALK))]
    return piece('Tunnel-ribbon reels', F, 'workplace', 0.8, 0.5, 2.1, parts)


def drain_mouth():
    parts = [box([5.0, 1.8, 3.0], [0, 0.9, 0], BRICK), box([2.2, 1.4, 0.2], [0, 0.7, 1.45], 'blackened_metal')]
    parts += [box([0.08, 1.4, 0.08], [-0.9 + k * 0.3, 0.7, 1.6], IRON) for k in range(7)]
    parts.append(box([4.0, 0.06, 2.0], [0, 0.03, 2.6], WATER))
    return piece('Drain mouth', WILD, 'lair', 5.0, 4.0, 1.8, parts)


def sump_pit():
    parts = [box([6.0, 0.1, 6.0], [0, 0.05, 0], 'mud')]
    for k in range(10):
        a = 2 * math.pi * k / 10
        parts.append(box([1.1, 0.7, 0.5], [math.cos(a) * 2.2, 0.45, math.sin(a) * 2.2], BRICK, [0, -math.degrees(a) + 90, 0]))
    parts.append(cyl(3.6, 0.06, [0, 0.13, 0], WATER))
    parts.append(part('ring', [1.0, 0.2, 1.0], [1.0, 0.2, 0.4], IRON))
    return piece('Sump pit', WILD, 'lair', 6.0, 6.0, 0.8, parts)


if __name__ == '__main__':
    print(write_kit('washhouse',
        'Modular pieces for the Afterward (Washhouse Row) and the lairs of the Underways. Same frame and shapes as '
        'data/kits/steampunk.json: x along width w, y up from the settled base, z along depth d (front = +z). '
        'Generated by tools/kitgen/washhouse.py. ember_seam and cold_seam parts glow. The same records drive the '
        'browser engine, the Blender script and the SlipCurve Digital Twin scene.',
        {'boarded_washhouse': boarded_washhouse(), 'count_board': count_board(), 'tile_heap': tile_heap(),
         'mushroom_stove': mushroom_stove(), 'pin_anvil': pin_anvil(), 'watermark_wall': watermark_wall(),
         'cat_basket': cat_basket(), 'seam_wall': seam_wall(), 'lamp_bench': lamp_bench(), 'ice_sled': ice_sled(),
         'beam_trestle': beam_trestle(), 'ribbon_reel': ribbon_reel(), 'drain_mouth': drain_mouth(),
         'sump_pit': sump_pit()}))

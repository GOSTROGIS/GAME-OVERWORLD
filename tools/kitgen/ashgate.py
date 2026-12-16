"""Ash-gate kit: the Porters of the Ember Gate (ash_porters), Ember Gate.

A porter can carry an injured worker through the Ember Gate in a basket
of cool ash. The fee is one story told to the crew on the way. The
landmark is the gate itself: two soot-black piers and an arch of
fired brick across the mine road, the toll house at its side, the
long carrying baskets stacked under the arch and the ash heap cooling
in its bay. The repeated sign is the ash basket on its stand.

Run: python3 tools/kitgen/ashgate.py
"""
from kitgen import arch, box, cyl, part, piece, write_kit

F = 'ash_porters'
BRICK, SOOT, EMBER, STONE = 'brick', 'blackened_metal', 'ember_brick', 'worn_stone'
BOARD, PLANK, BEAM, IRON = 'rotting_wood', 'timber_planks', 'timber_beam', 'rust_streak_iron'
WICKER, ASH, CHALK, LAMP = 'thatch', 'ash_dirt', 'salt_white_stone', 'ember_seam'


def table(w, d, h=0.85, x=0.0, z=0.0):
    parts = [box([w, 0.08, d], [x, h - 0.04, z], PLANK)]
    parts += [box([0.08, h - 0.08, 0.08], [x + sx * (w / 2 - 0.1), (h - 0.08) / 2, z + sz * (d / 2 - 0.1)], PLANK)
              for sx in (-1, 1) for sz in (-1, 1)]
    return parts


def basket(x, y, z, long=False):
    """A carrying basket: a long one for a body, a round one for ash."""
    if long:
        return [box([0.8, 0.5, 2.0], [x, y + 0.25, z], WICKER), box([0.7, 0.06, 1.9], [x, y + 0.5, z], ASH)]
    return [cyl(0.8, 0.6, [x, y + 0.3, z], WICKER), cyl(0.7, 0.06, [x, y + 0.6, z], ASH)]


def ember_gate():
    parts = [box([16.0, 0.2, 12.0], [0, 0.1, 0], ASH)]
    # the piers and the brick arch across the road
    for x in (-3.6, 3.6):
        parts.append(box([2.0, 5.0, 2.6], [x, 2.7, 0], STONE))
        parts.append(box([2.04, 0.4, 2.64], [x, 4.4, 0], EMBER))
        parts.append(box([2.2, 0.3, 2.8], [x, 5.35, 0], STONE))
    for z in (-0.9, 0.0, 0.9):
        parts += arch(3.6, 2.8, z, 0.7, BRICK, segs=9, foot=5.3, depth=0.9)
    parts.append(box([8.6, 0.5, 2.8], [0, 8.35, 0], 'broken_roof'))
    parts.append(box([0.6, 0.5, 0.1], [0, 7.6, 1.42], LAMP))
    # the toll house at the east pier
    parts.append(box([3.6, 3.2, 3.4], [6.4, 1.8, -2.4], BRICK))
    parts.append(part('cone', [4.4, 1.6, 4.2], [6.4, 4.2, -2.4], 'broken_roof'))
    parts.append(box([1.2, 0.9, 0.1], [6.4, 2.2, -0.65], 'blackened_metal'))
    parts.append(box([1.6, 0.1, 0.6], [6.4, 1.2, -0.4], PLANK))
    # baskets stacked under the arch and the cooling heap in its bay
    parts += basket(-2.2, 0.2, 3.0, long=True)
    parts += basket(-1.1, 0.2, 3.4, long=True)
    parts += basket(1.6, 0.2, 3.6) + basket(2.5, 0.2, 3.2)
    parts.append(box([0.4, 1.4, 4.0], [-7.2, 0.9, -2.0], BRICK))
    parts.append(part('dome', [3.6, 1.4, 3.4], [-5.6, 0.2, -2.0], ASH))
    parts.append(box([0.16, 3.0, 0.16], [-3.6, 6.9, 1.5], IRON))
    parts.append(box([0.34, 0.4, 0.34], [-3.6, 8.6, 1.5], LAMP))
    return piece('The Ember Gate', F, 'landmark', 16.0, 12.0, 8.6, parts)


def ash_basket():
    parts = [box([0.9, 0.2, 0.9], [0, 0.1, 0], STONE)]
    parts += [box([0.08, 0.8, 0.08], [sx * 0.3, 0.6, sz * 0.3], BOARD) for sx in (-1, 1) for sz in (-1, 1)]
    parts.append(box([0.8, 0.08, 0.8], [0, 1.04, 0], BOARD))
    parts += basket(0, 1.08, 0)
    return piece('Ash basket on its stand', F, 'prop', 0.9, 0.9, 1.8, parts)


def weaving_frame():
    parts = [box([2.0, 0.2, 0.8], [0, 0.1, 0], PLANK)]
    parts += [box([0.12, 1.4, 0.12], [x, 0.9, 0], BEAM) for x in (-0.9, 0.9)]
    parts.append(box([1.92, 0.1, 0.1], [0, 1.65, 0], BEAM))
    parts += [box([0.04, 1.2, 0.04], [-0.7 + k * 0.2, 1.0, 0.06], WICKER) for k in range(8)]
    parts.append(cyl(0.8, 0.5, [0, 0.45, 0.0], WICKER))
    return piece("Basket weaver's frame", F, 'workplace', 2.0, 0.8, 1.7, parts)


def lining_bench():
    parts = table(2.4, 1.0, 0.8)
    parts += basket(-0.3, 0.8, 0, long=False)
    parts.append(box([0.6, 0.14, 0.6], [0.7, 0.87, 0], CHALK))
    parts.append(box([0.5, 0.6, 0.5], [1.5, 0.3, 0], ASH))
    return piece("Basket liner's bench", F, 'workplace', 2.4, 1.0, 1.5, parts)


def toll_booth():
    parts = [box([1.6, 2.2, 1.6], [0, 1.1, 0], BOARD), box([1.9, 0.2, 1.9], [0, 2.3, 0], 'broken_roof')]
    parts.append(box([1.0, 0.8, 0.1], [0, 1.4, 0.82], 'blackened_metal'))
    parts.append(box([1.0, 0.08, 0.4], [0, 1.0, 0.98], PLANK))
    parts.append(box([0.12, 1.0, 0.12], [1.3, 0.5, 0.6], STONE))
    parts.append(box([2.6, 0.12, 0.12], [2.5, 1.0, 0.6], 'banner'))
    return piece("Toll collector's booth", F, 'workplace', 4.0, 1.6, 2.4, parts)


def ash_sieve():
    parts = [box([0.12, 1.0, 0.12], [x, 0.5, z], BOARD) for x in (-0.8, 0.8) for z in (-0.4, 0.4)]
    parts.append(box([1.8, 0.1, 1.0], [0, 1.05, 0], IRON))
    parts.append(box([1.6, 0.06, 0.8], [0, 1.13, 0], ASH))
    parts += [part('dome', [0.6, 0.3, 0.5], [x, 0.0, 0.9], ASH) for x in (-0.5, 0.5)]
    return piece("Ash grader's sieve", F, 'workplace', 1.8, 1.6, 1.2, parts)


def brick_hods():
    parts = [box([2.0, 0.2, 0.8], [0, 0.1, 0], PLANK)]
    parts += [box([0.4, 0.16, 0.2], [-0.7 + (k % 4) * 0.45, 0.28 + (k // 4) * 0.16, 0], EMBER) for k in range(8)]
    parts += [box([0.1, 1.6, 0.1], [x, 0.8, -0.5], BEAM) for x in (-0.9, 0.9)]
    parts.append(box([1.9, 0.1, 0.1], [0, 1.55, -0.5], BEAM))
    parts.append(box([0.3, 0.6, 0.2], [0.2, 1.2, -0.38], PLANK))
    return piece("Brick porter's hods", F, 'workplace', 2.0, 1.2, 1.7, parts)


def midwife_cot():
    parts = [box([0.9, 0.5, 2.0], [0, 0.25, 0], PLANK), box([0.8, 0.12, 1.9], [0, 0.56, 0], 'banner')]
    parts += basket(1.0, 0.0, -0.4)
    parts += [box([0.14, 1.8, 0.14], [-0.6, 0.9, 1.0], IRON)]
    parts.append(box([0.3, 0.34, 0.3], [-0.6, 1.97, 1.0], LAMP))
    return piece("Gate midwife's cot", F, 'workplace', 2.0, 2.0, 2.2, parts)


if __name__ == '__main__':
    print(write_kit('ashgate',
        'Modular pieces for the Porters of the Ember Gate (Ember Gate). Same frame and shapes as '
        'data/kits/steampunk.json: x along width w, y up from the settled base, z along depth d (front = +z). '
        'Generated by tools/kitgen/ashgate.py. ember_seam and cold_seam parts glow. The same records drive the '
        'browser engine, the Blender script and the SlipCurve Digital Twin scene.',
        {'ember_gate': ember_gate(), 'ash_basket': ash_basket(), 'weaving_frame': weaving_frame(),
         'lining_bench': lining_bench(), 'toll_booth': toll_booth(), 'ash_sieve': ash_sieve(),
         'brick_hods': brick_hods(), 'midwife_cot': midwife_cot()}))

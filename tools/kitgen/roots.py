"""Roots kit: the Choir Beneath the Roots (root_choir), Rootshade.

Under Rootshade an orchard grows upside down. The harvesters ride a
lift down to it and sing into the hanging roots to find which fruit has
ripened in the dark. The landmark is the lift head: a timber headframe
over the open cellar mouth, the lift cage hung from its wheel, roots
hanging down into the dark round the shaft and pear beds at the rim.
The repeated sign is the listening bowl, a brass bowl on a post with a
fringe of roots under it.

Run: python3 tools/kitgen/roots.py
"""
import math

from kitgen import box, cyl, part, piece, write_kit

F = 'root_choir'
STONE, MOSS, BOARD, PLANK = 'worn_stone', 'moss_stone', 'rotting_wood', 'timber_planks'
IRON, BRASS, MUD, DIRT = 'rust_streak_iron', 'tarnished_brass', 'mud', 'ash_dirt'
LAMP, WATER, BEAM, SOOT, CHALK = 'ember_seam', 'cold_seam', 'timber_beam', 'blackened_metal', 'salt_white_stone'
ROOT = 'rotting_wood'


def table(w, d, h=0.85, x=0.0, z=0.0):
    parts = [box([w, 0.08, d], [x, h - 0.04, z], PLANK)]
    parts += [box([0.08, h - 0.08, 0.08], [x + sx * (w / 2 - 0.1), (h - 0.08) / 2, z + sz * (d / 2 - 0.1)], PLANK)
              for sx in (-1, 1) for sz in (-1, 1)]
    return parts


def root_fringe(x, top, z, n=5, spread=0.3, length=0.8):
    """Thin roots hanging from a surface at height top."""
    return [box([0.05, length * (0.6 + 0.4 * ((k * 7) % 5) / 4), 0.05],
                [x - spread + k * 2 * spread / max(n - 1, 1), top - length * (0.6 + 0.4 * ((k * 7) % 5) / 4) / 2,
                 z + (0.08 if k % 2 else -0.08)], ROOT) for k in range(n)]


def root_lift_head():
    parts = [box([14.0, 0.2, 14.0], [0, 0.1, 0], DIRT)]
    # the cellar mouth: a stone kerb round a dark shaft
    for k in range(12):
        a = 2 * math.pi * k / 12
        parts.append(box([1.6, 0.8, 0.6], [math.cos(a) * 3.0, 0.6, math.sin(a) * 3.0], MOSS, [0, -math.degrees(a) + 90, 0]))
    parts.append(cyl(5.4, 0.06, [0, 0.23, 0], SOOT))
    # the headframe: four raked legs, the wheel house and the wheel
    for sx in (-1, 1):
        for sz in (-1, 1):
            parts.append(box([0.4, 9.0, 0.4], [sx * 2.6, 4.7, sz * 2.6], BEAM))
    parts += [box([5.6, 0.4, 0.4], [0, 9.0, sz * 2.6], BEAM) for sz in (-1, 1)]
    parts += [box([0.4, 0.4, 5.6], [sx * 2.6, 9.0, 0], BEAM) for sx in (-1, 1)]
    parts.append(box([5.6, 0.4, 0.4], [0, 9.0, 0], BEAM))
    parts.append(box([3.0, 2.4, 3.0], [0, 10.4, 0], BOARD))
    parts.append(part('cone', [3.6, 1.6, 3.6], [0, 12.4, 0], 'broken_roof'))
    parts.append(part('cylx', [0.3, 2.2, 2.2], [1.7, 10.4, 0], IRON))
    # the lift cage hanging on its chain over the shaft
    parts.append(box([0.06, 4.2, 0.06], [0, 7.1, 0], IRON))
    parts.append(box([1.8, 2.2, 1.8], [0, 3.9, 0], IRON))
    parts.append(box([1.7, 2.0, 1.7], [0, 3.9, 0], 'banner'))
    parts.append(box([0.3, 0.34, 0.3], [0, 5.17, 0], LAMP))
    # roots hanging into the shaft from the kerb
    for k in range(8):
        a = 2 * math.pi * (k + 0.5) / 8
        parts += root_fringe(math.cos(a) * 2.5, 0.25, math.sin(a) * 2.5, n=3, spread=0.2, length=0.25)
    # pear beds at the rim and the choir's bowl at the gate
    for x in (-5.2, 5.2):
        parts.append(box([2.4, 0.4, 3.6], [x, 0.4, 3.8], MUD))
        parts += [part('dome', [0.3, 0.3, 0.3], [x - 0.7 + k * 0.7, 0.6, 3.8 + (k % 2 - 0.5) * 1.2], 'thatch') for k in range(3)]
    parts.append(box([0.5, 0.3, 0.5], [0, 0.35, 5.6], STONE))
    parts.append(box([0.14, 1.3, 0.14], [0, 1.15, 5.6], BOARD))
    parts.append(part('dome', [0.9, 0.3, 0.9], [0, 1.8, 5.6], BRASS))
    parts += root_fringe(0, 1.8, 5.6, n=5, spread=0.35, length=0.6)
    return piece('Lift head of the Choir Beneath the Roots', F, 'landmark', 14.0, 14.0, 13.2, parts)


def listening_bowl():
    parts = [box([0.5, 0.3, 0.5], [0, 0.15, 0], STONE), box([0.14, 1.4, 0.14], [0, 1.0, 0], BOARD)]
    parts.append(part('dome', [0.8, 0.28, 0.8], [0, 1.7, 0], BRASS))
    parts += root_fringe(0, 1.7, 0, n=5, spread=0.3, length=0.55)
    return piece('Listening bowl', F, 'prop', 0.8, 0.5, 2.0, parts)


def graft_bench():
    parts = table(1.8, 0.7)
    parts += [box([0.06, 0.4, 0.06], [-0.6 + k * 0.3, 1.01, 0], ROOT) for k in range(4)]
    parts += [box([0.16, 0.06, 0.06], [-0.6 + k * 0.3, 1.0, 0.06], 'thatch') for k in range(4)]
    parts.append(box([0.3, 0.05, 0.12], [0.7, 0.835, 0.1], IRON))
    return piece("Graft nurse's bench", F, 'workplace', 1.8, 0.7, 1.2, parts)


def pear_bed():
    parts = [box([3.0, 0.4, 1.6], [0, 0.2, 0], MUD)]
    parts += [box([0.1, 0.4, 1.6], [x, 0.2, 0], PLANK) for x in (-1.55, 1.55)]
    parts += [part('dome', [0.34, 0.34, 0.34], [-1.0 + k * 0.5, 0.4, (k % 2 - 0.5) * 0.6], 'thatch') for k in range(5)]
    parts.append(box([0.4, 0.5, 0.4], [1.9, 0.25, 0.6], BOARD))
    return piece('Dark pear bed', F, 'workplace', 4.2, 1.6, 0.8, parts)


def fruit_stall():
    parts = table(2.0, 0.8, 0.9)
    parts += [box([0.4, 0.2, 0.4], [-0.6 + k * 0.6, 0.98, 0], BOARD) for k in range(3)]
    parts += [part('dome', [0.24, 0.16, 0.24], [-0.6 + k * 0.6, 1.08, 0], 'thatch') for k in range(3)]
    parts += [box([0.08, 1.6, 0.08], [x, 0.8, -0.35], BOARD) for x in (-0.95, 0.95)]
    parts.append(box([2.1, 0.05, 1.0], [0, 1.62, -0.1], 'banner'))
    parts.append(box([2.0, 0.08, 0.08], [0, 1.6, -0.35], BOARD))
    return piece('Blind fruit stall', F, 'workplace', 2.1, 1.0, 1.7, parts)


def lift_winch():
    parts = [box([1.6, 0.3, 1.2], [0, 0.15, 0], STONE)]
    parts += [box([0.2, 1.0, 0.8], [x, 0.8, 0], BEAM) for x in (-0.6, 0.6)]
    parts.append(part('cylx', [1.4, 0.6, 0.6], [0, 1.1, 0], BOARD))
    parts.append(box([0.08, 0.6, 0.08], [0.75, 1.1, 0.35], IRON))
    parts.append(part('ring', [0.62, 0.1, 0.62], [0, 1.1, 0], IRON))
    return piece("Lift operator's winch", F, 'workplace', 1.6, 1.2, 1.4, parts)


def song_bowls():
    parts = table(1.6, 0.8, 0.75)
    parts += [part('dome', [0.36 - k * 0.06, 0.14, 0.36 - k * 0.06], [-0.5 + k * 0.35, 0.75, 0], BRASS) for k in range(4)]
    parts.append(box([0.06, 0.06, 0.4], [0.6, 0.78, 0.1], BOARD))
    return piece("Choir-mistress's tuning bowls", F, 'workplace', 1.6, 0.8, 0.9, parts)


if __name__ == '__main__':
    print(write_kit('roots',
        'Modular pieces for the Choir Beneath the Roots (Rootshade). Same frame and shapes as '
        'data/kits/steampunk.json: x along width w, y up from the settled base, z along depth d (front = +z). '
        'Generated by tools/kitgen/roots.py. ember_seam and cold_seam parts glow. The same records drive the '
        'browser engine, the Blender script and the SlipCurve Digital Twin scene.',
        {'root_lift_head': root_lift_head(), 'listening_bowl': listening_bowl(), 'graft_bench': graft_bench(),
         'pear_bed': pear_bed(), 'fruit_stall': fruit_stall(), 'lift_winch': lift_winch(),
         'song_bowls': song_bowls()}))

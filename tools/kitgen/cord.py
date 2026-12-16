"""Cord kit: the Tide Mothers (tide_mothers), Ebb Strand.

The Mothers know a sailor by the knot of the cord they tied at birth,
and keep a second knot for anyone the sea sends back. The landmark is
the cord archive: a two-storey plank house on shingle steps with a sail
loft under its gable, the front porch rail hung with hundreds of knotted
birth cords. The repeated sign is the knot post, a birth cord and its
second knot on a driftwood post. The work is midwifery, kelp
disentangling, breath nursing, bunk carpentry and harbour piping, and
the tying and reading of the cords themselves.

Run: python3 tools/kitgen/cord.py
"""
from kitgen import box, cyl, part, piece, write_kit

F = 'tide_mothers'
PLANK, MOSS, ROT, PIPE = 'timber_planks', 'moss_timber', 'rotting_wood', 'rusted_pipe'
CLOTH, CORD, STONE, IRON = 'linen_plaster', 'cable_bundle', 'ruined_stone', 'rust_streak_iron'
BRASS, LAMP, SHINGLE = 'tarnished_brass', 'ember_seam', 'ash_dirt'


def cords(x0, x1, y, z, n, drop=0.9):
    """A rail at height y with n knotted cords hung from it."""
    parts = [box([x1 - x0, 0.1, 0.1], [(x0 + x1) / 2, y, z], PLANK)]
    for k in range(n):
        x = x0 + (x1 - x0) * (k + 0.5) / n
        d = drop * (0.6 + 0.4 * ((k * 7) % 5) / 4)
        parts.append(cyl(0.03, d, [x, y - 0.05 - d / 2, z], CLOTH))
        parts.append(part('dome', [0.09, 0.09, 0.09], [x, y - 0.05 - d * 0.75, z], CLOTH))
    return parts


def cord_archive():
    parts = [box([14.0, 0.3, 16.0], [0, 0.15, 0], SHINGLE)]
    # shingle steps up to the porch
    for k in range(3):
        parts.append(box([6.0, 0.3, 1.0], [0, 0.45 + k * 0.3, 6.6 - k * 1.0], STONE))
    parts.append(box([12.0, 0.4, 4.0], [0, 1.5, 3.0], PLANK))
    parts += [cyl(0.24, 1.2, [x, 0.9, 4.8], ROT) for x in (-5.6, -2.0, 2.0, 5.6)]
    # the house: two storeys of plank, a sail loft under a cloth gable
    parts.append(box([11.0, 8.0, 8.0], [0, 4.3, -3.0], PLANK))
    parts.append(box([1.4, 2.6, 0.2], [0, 3.0, 1.1], MOSS))
    parts += [box([1.2, 1.2, 0.15], [x, 6.0, 1.05], 'blackened_metal') for x in (-3.4, 3.4)]
    for k, w in enumerate((11.4, 9.2, 7.0, 4.8, 2.6)):
        parts.append(box([w, 0.6, 8.4], [0, 8.6 + k * 0.6, -3.0], MOSS))
    parts.append(box([3.6, 2.0, 0.2], [0, 9.8, 1.25], CLOTH))
    # the porch rail of birth cords, on posts standing on the porch
    parts += [box([0.16, 1.6, 0.16], [x, 2.5, 4.8], ROT) for x in (-5.6, 0.0, 5.6)]
    parts += cords(-5.6, 0.0, 3.3, 4.8, 14)
    parts += cords(0.0, 5.6, 3.3, 4.8, 14)
    # a harbour lamp at the step head
    parts.append(cyl(0.16, 2.4, [3.4, 2.9, 4.4], IRON))
    parts.append(box([0.36, 0.4, 0.36], [3.4, 4.3, 4.4], LAMP))
    return piece('Cord archive of the Tide Mothers', F, 'landmark', 14.0, 16.0, 11.8, parts)


def knot_post():
    parts = [box([0.6, 0.4, 0.6], [0, 0.2, 0], STONE), cyl(0.24, 2.2, [0, 1.5, 0], ROT),
             box([0.9, 0.1, 0.1], [0.3, 2.4, 0], ROT)]
    parts += [cyl(0.03, 0.9, [0.55, 1.9, 0], CLOTH), part('dome', [0.11, 0.11, 0.11], [0.55, 1.6, 0], CLOTH),
              cyl(0.03, 0.6, [0.2, 2.05, 0], CLOTH), part('dome', [0.11, 0.11, 0.11], [0.2, 1.85, 0], CLOTH)]
    return piece('Knot post', F, 'prop', 1.2, 0.6, 2.6, parts)


def cord_table():
    parts = [box([2.2, 0.1, 1.0], [0, 0.9, 0], PLANK)]
    parts += [box([0.1, 0.85, 0.1], [x, 0.425, z], PLANK) for x in (-1.0, 1.0) for z in (-0.4, 0.4)]
    parts += [part('ring', [0.4, 0.08, 0.4], [-0.6 + k * 0.4, 0.99, 0.1], CLOTH) for k in range(4)]
    parts.append(box([1.6, 1.6, 0.4], [0, 1.75, -0.45], PLANK))
    parts += cords(-0.7, 0.7, 2.5, -0.2, 8, drop=0.6)
    return piece('Birth-cord table', F, 'workplace', 2.2, 1.0, 2.6, parts)


def lying_in_bed():
    parts = [box([1.2, 0.5, 2.2], [0, 0.25, 0], PLANK), box([1.1, 0.2, 2.0], [0, 0.6, 0], CLOTH),
             box([1.2, 1.0, 0.12], [0, 0.5, -1.06], PLANK), box([0.5, 0.14, 0.3], [0, 0.77, -0.75], CLOTH)]
    parts += [box([0.6, 0.7, 0.6], [1.1, 0.35, -0.6], PLANK), cyl(0.5, 0.18, [1.1, 0.79, -0.6], BRASS)]
    parts += [box([1.6, 0.06, 2.6], [0, 2.4, 0], CLOTH)] + [cyl(0.1, 2.4, [x, 1.2, z], ROT) for x in (-0.75, 0.75) for z in (-1.25, 1.25)]
    return piece('Lying-in bed', F, 'workplace', 1.8, 2.6, 2.45, parts)


def kelp_frame():
    parts = [box([0.2, 2.0, 0.2], [x, 1.0, 0], ROT) for x in (-1.4, 1.4)]
    parts += [box([3.0, 0.1, 0.1], [0, y, 0], ROT) for y in (1.2, 1.95)]
    for k in range(9):
        x = -1.2 + k * 0.3
        parts.append(box([0.12, 0.9 + 0.2 * (k % 3), 0.04], [x, 1.9 - (0.45 + 0.1 * (k % 3)), 0.06], 'moss_stone'))
    parts.append(box([1.0, 0.5, 0.7], [0.9, 0.25, 0.8], PLANK))
    return piece('Kelp-disentangling frame', F, 'workplace', 3.0, 1.4, 2.05, parts)


def breath_cot():
    parts = [box([0.9, 0.45, 1.8], [0, 0.225, 0], PLANK), box([0.8, 0.12, 1.6], [0, 0.51, 0], CLOTH),
             box([0.5, 0.3, 0.7], [0.8, 0.15, 0.3], PLANK), part('dome', [0.5, 0.2, 0.6], [0.8, 0.3, 0.3], 'mud'),
             cyl(0.04, 0.6, [0.8, 0.6, -0.1], CORD), box([1.4, 0.06, 2.2], [0.2, 2.0, 0], CLOTH)]
    parts += [cyl(0.08, 2.0, [x, 1.0, z], ROT) for x in (-0.45, 0.85) for z in (-1.0, 1.0)]
    return piece('Breath-nursing cot', F, 'workplace', 1.6, 2.2, 2.05, parts)


def bunk_bench():
    parts = [box([0.2, 0.7, 0.8], [x, 0.35, 0], PLANK) for x in (-0.9, 0.9)]
    parts.append(box([2.4, 0.12, 0.3], [0, 0.76, 0], ROT))
    parts += [box([0.12, 1.8, 0.12], [x, 0.9, -1.2], PLANK) for x in (-0.9, 0.9)]
    parts += [box([1.9, 0.1, 0.8], [0, y, -1.2], PLANK) for y in (0.5, 1.4)]
    parts.append(box([0.6, 0.08, 0.2], [0.4, 0.86, 0.0], IRON))
    return piece('Bunk carpenter\'s bench', F, 'workplace', 2.4, 2.0, 1.85, parts)


def harbour_pipe():
    parts = [cyl(0.8, 0.9, [0, 0.45, 0], IRON), cyl(0.9, 0.1, [0, 0.95, 0], IRON),
             cyl(0.16, 2.2, [0, 2.1, 0], PIPE), part('cone', [0.6, 0.5, 0.6], [0, 3.4, 0], BRASS, [180, 0, 0])]
    parts += [box([0.5, 0.5, 0.5], [0.8, 0.25, 0.5], PLANK), cyl(0.08, 0.2, [0.8, 0.6, 0.5], BRASS)]
    return piece('Harbour pipe', F, 'workplace', 1.6, 1.2, 3.7, parts)


if __name__ == '__main__':
    print(write_kit('cord',
        'Modular pieces for the Tide Mothers (Ebb Strand). Same frame and shapes as data/kits/steampunk.json: '
        'x along width w, y up from the settled base, z along depth d (front = +z). Generated by '
        'tools/kitgen/cord.py. ember_seam parts glow. The same records drive the browser engine, the Blender '
        'script and the SlipCurve Digital Twin scene.',
        {'cord_archive': cord_archive(), 'knot_post': knot_post(), 'cord_table': cord_table(),
         'lying_in_bed': lying_in_bed(), 'kelp_frame': kelp_frame(), 'breath_cot': breath_cot(),
         'bunk_bench': bunk_bench(), 'harbour_pipe': harbour_pipe()}))

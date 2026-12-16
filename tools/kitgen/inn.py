"""Inn kit: the Widows of the Ninth Mile (mile_widows), Ninth Mile Inn.

Each inn along the Graven Road keeps a table for travellers who
disappeared between milestones, and the Widows serve it before the
paying guests. The landmark is the milestone inn: a two-storey board
inn with a deep porch, the empty table laid along it with every chair
pulled out, the inn sign on its bracket and a stable lean-to at the
side. The repeated sign is the vigil lamp, a lantern post hung with
black crape and a cup on its shelf. The work is innkeeping, the halfway
dormitory, stables and farriery, blanket binding and the night keys.

Run: python3 tools/kitgen/inn.py
"""
from kitgen import box, cyl, part, piece, write_kit

F = 'mile_widows'
PLANK, PLASTER, STONE, ROT = 'timber_planks', 'dilapidated_plaster', 'worn_stone', 'rotting_wood'
BLACK, BRASS, CLOTH, IRON = 'blackened_metal', 'tarnished_brass', 'linen_plaster', 'rust_streak_iron'
HAY, DIRT, LAMP = 'thatch', 'ash_dirt', 'ember_seam'


def chair(x, y, z, turned=0):
    return [box([0.45, 0.06, 0.45], [x, y + 0.45, z], PLANK, [0, turned, 0]),
            box([0.06, 0.45, 0.06], [x - 0.18, y + 0.225, z - 0.18], PLANK),
            box([0.06, 0.45, 0.06], [x + 0.18, y + 0.225, z - 0.18], PLANK),
            box([0.06, 0.45, 0.06], [x - 0.18, y + 0.225, z + 0.18], PLANK),
            box([0.06, 0.45, 0.06], [x + 0.18, y + 0.225, z + 0.18], PLANK),
            box([0.45, 0.5, 0.06], [x, y + 0.73, z - 0.2], PLANK)]


def long_table(x, y, z, length, n):
    parts = [box([length, 0.08, 1.0], [x, y + 0.82, z], PLANK)]
    parts += [box([0.1, 0.78, 0.1], [x + dx, y + 0.39, z + dz], PLANK)
              for dx in (-length / 2 + 0.15, length / 2 - 0.15) for dz in (-0.4, 0.4)]
    for k in range(n):
        px = x - length / 2 + (k + 0.5) * length / n
        parts.append(cyl(0.3, 0.03, [px, y + 0.875, z + 0.25], CLOTH))
        parts.append(cyl(0.12, 0.14, [px + 0.18, y + 0.93, z + 0.1], BRASS))
        parts += chair(px, y, z + 0.95)
    return parts


def milestone_inn():
    parts = [box([14.0, 0.3, 16.0], [0, 0.15, 0], DIRT)]
    parts.append(box([10.0, 7.0, 8.0], [-1.0, 3.8, -3.5], PLANK))
    for k, w in enumerate((10.4, 8.2, 6.0, 3.8)):
        parts.append(box([w, 0.6, 8.4], [-1.0, 7.6 + k * 0.6, -3.5], ROT))
    parts += [box([1.1, 1.1, 0.15], [x, 5.2, 0.55], BLACK) for x in (-4.0, -1.0, 2.0)]
    parts.append(box([1.4, 2.4, 0.2], [-1.0, 1.5, 0.55], ROT))
    # the porch and the empty table laid along it
    parts.append(box([10.0, 0.3, 3.6], [-1.0, 0.45, 2.3], PLANK))
    parts += long_table(-1.0, 0.6, 1.6, 7.0, 6)
    parts += [cyl(0.2, 2.6, [x, 1.9, 3.9], ROT) for x in (-5.6, -1.0, 3.6)]
    parts.append(box([10.4, 0.15, 3.8], [-1.0, 3.28, 2.2], PLANK))
    # the inn sign on its bracket at the porch corner
    parts.append(box([1.4, 0.1, 0.1], [4.3, 3.0, 3.9], IRON))
    parts.append(box([0.9, 0.7, 0.06], [4.6, 2.6, 3.9], PLASTER))
    # the stable lean-to on the right
    parts.append(box([0.3, 3.0, 6.0], [6.6, 1.8, -3.0], PLANK))
    parts += [cyl(0.2, 3.0, [x, 1.8, 0.0], ROT) for x in (4.3, 6.6)]
    parts.append(box([3.0, 0.15, 7.0], [5.45, 3.37, -3.0], 'roof_tin'))
    parts.append(part('dome', [1.6, 1.2, 1.6], [5.4, 0.3, -2.0], HAY))
    return piece('Milestone inn of the Widows', F, 'landmark', 14.0, 16.0, 9.8, parts)


def vigil_lamp():
    parts = [box([0.6, 0.3, 0.6], [0, 0.15, 0], STONE), cyl(0.16, 2.4, [0, 1.5, 0], BLACK),
             box([0.5, 0.06, 0.12], [0.2, 2.7, 0], BLACK), box([0.3, 0.36, 0.3], [0.3, 2.91, 0], LAMP),
             box([0.06, 0.9, 0.02], [0.08, 2.2, 0.09], CLOTH), box([0.3, 0.04, 0.2], [0, 1.4, 0.15], PLANK),
             cyl(0.1, 0.12, [0, 1.48, 0.18], BRASS)]
    return piece('Vigil lamp', F, 'prop', 0.8, 0.6, 3.1, parts)


def table_setting():
    parts = long_table(0, 0, 0, 3.0, 3)
    parts.append(box([0.5, 0.9, 0.5], [1.9, 0.45, -0.3], PLANK))
    parts.append(cyl(0.3, 0.3, [1.9, 1.05, -0.3], BRASS))
    return piece('The empty table', F, 'workplace', 4.2, 2.0, 1.3, parts)


def dormitory_beds():
    parts = []
    for k in range(3):
        x = -1.8 + k * 1.8
        parts += [box([1.0, 0.45, 2.0], [x, 0.225, 0], PLANK), box([0.9, 0.12, 1.8], [x, 0.51, 0], CLOTH),
                  box([0.6, 0.12, 0.3], [x, 0.63, -0.75], CLOTH)]
    parts += [cyl(0.12, 2.6, [x, 1.3, z], ROT) for x in (-2.6, 2.6) for z in (-1.1, 1.1)]
    parts.append(box([5.6, 0.1, 2.6], [0, 2.65, 0], 'roof_tin'))
    return piece('Halfway dormitory', F, 'workplace', 5.6, 2.6, 2.7, parts)


def farrier_forge():
    parts = [box([1.4, 0.9, 1.2], [0, 0.45, 0], 'brick'), box([0.8, 0.08, 0.6], [0, 0.94, 0.1], LAMP),
             box([1.6, 1.8, 0.4], [0, 1.8, -0.4], 'brick'), cyl(0.4, 1.4, [0, 3.4, -0.4], IRON),
             box([0.4, 0.6, 0.4], [1.4, 0.3, 0.3], IRON), box([0.7, 0.18, 0.3], [1.4, 0.69, 0.3], BLACK)]
    parts += [part('ring', [0.3, 0.06, 0.3], [-1.2 + k * 0.05, 0.03 + k * 0.06, 0.6], IRON) for k in range(4)]
    parts.append(box([0.2, 1.4, 0.2], [-1.4, 0.7, -0.4], ROT))
    parts.append(box([0.1, 0.1, 1.4], [-1.4, 1.2, 0.3], ROT))
    return piece('Farrier\'s forge', F, 'workplace', 3.2, 1.6, 4.1, parts)


def blanket_frame():
    parts = [box([0.12, 2.0, 0.12], [x, 1.0, 0], ROT) for x in (-1.3, 1.3)]
    parts += [box([2.72, 0.1, 0.1], [0, y, 0], ROT) for y in (0.5, 1.95)]
    parts.append(box([2.4, 1.4, 0.04], [0, 1.22, 0.06], 'banner'))
    parts.append(box([0.8, 0.6, 0.6], [1.0, 0.3, 0.8], PLANK))
    parts.append(box([0.6, 0.3, 0.4], [1.0, 0.75, 0.8], CLOTH))
    return piece('Blanket-binding frame', F, 'workplace', 2.8, 1.4, 2.0, parts)


def key_board():
    parts = [box([0.3, 2.2, 0.3], [x, 1.1, 0], ROT) for x in (-0.8, 0.8)]
    parts.append(box([1.9, 1.2, 0.1], [0, 1.5, 0.15], PLANK))
    for k in range(10):
        x, y = -0.7 + (k % 5) * 0.35, 1.8 - (k // 5) * 0.5
        parts.append(box([0.04, 0.04, 0.1], [x, y, 0.25], IRON))
        parts.append(box([0.03, 0.22, 0.02], [x, y - 0.13, 0.3], BLACK))
    parts.append(box([0.24, 0.3, 0.24], [0.0, 2.35, 0.1], LAMP))
    parts.append(box([1.9, 0.1, 0.5], [0, 2.15, 0.1], PLANK))
    return piece('Night-key board', F, 'workplace', 1.9, 0.6, 2.5, parts)


if __name__ == '__main__':
    print(write_kit('inn',
        'Modular pieces for the Widows of the Ninth Mile (Ninth Mile Inn). Same frame and shapes as '
        'data/kits/steampunk.json: x along width w, y up from the settled base, z along depth d (front = +z). '
        'Generated by tools/kitgen/inn.py. ember_seam parts glow. The same records drive the browser engine, the '
        'Blender script and the SlipCurve Digital Twin scene.',
        {'milestone_inn': milestone_inn(), 'vigil_lamp': vigil_lamp(), 'table_setting': table_setting(),
         'dormitory_beds': dormitory_beds(), 'farrier_forge': farrier_forge(), 'blanket_frame': blanket_frame(),
         'key_board': key_board()}))

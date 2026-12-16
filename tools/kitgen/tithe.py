"""Tithe kit: the Grave Tithe (grave_tithe), Unclaimed Fields.

A company cart carries two things from a battlefield, the unclaimed dead
and a box of letters the dead never sent. The landmark is the letter
archive: a long open cart shed with the letter cart drawn up under it,
a stone archive room at its end with the pigeonholes of unsent letters
along its front, and the sheeted biers waiting beside the door. The
repeated sign is the letter post, a locked box on a stake. The work is
sheet quartermastering, face washing, coffin dressing, footprint
casting and memory assessing.

Run: python3 tools/kitgen/tithe.py
"""
from kitgen import box, cyl, part, piece, write_kit

F = 'grave_tithe'
ROT, PLANK, STONE, CLOTH = 'rotting_wood', 'timber_planks', 'worn_stone', 'linen_plaster'
IRON, BLACK, BRASS, DIRT = 'rust_streak_iron', 'blackened_metal', 'tarnished_brass', 'ash_dirt'
LAMP, SAND = 'ember_seam', 'sand'


def cart(x, z, length=3.6, width=1.8):
    parts = [part('cylx', [0.12, 1.2, 1.2], [x + dx, 0.6, z + dz], IRON)
             for dx in (-width / 2 - 0.08, width / 2 + 0.08) for dz in (-length / 2 + 0.5, length / 2 - 0.5)]
    parts.append(box([width, 0.16, length], [x, 1.08, z], PLANK))
    parts += [box([width, 0.5, 0.08], [x, 1.41, z + dz], PLANK) for dz in (-length / 2 + 0.04, length / 2 - 0.04)]
    parts += [box([0.08, 0.5, length], [x + dx, 1.41, z], PLANK) for dx in (-width / 2 + 0.04, width / 2 - 0.04)]
    parts.append(box([width - 0.3, 0.3, 1.6], [x, 1.31, z - 0.6], CLOTH))
    parts.append(box([0.9, 0.6, 0.7], [x, 1.46, z + 1.1], BLACK))
    parts.append(box([0.12, 0.12, 1.8], [x, 0.95, z + length / 2 + 0.8], ROT))
    return parts


def letter_archive():
    parts = [box([14.0, 0.2, 16.0], [0, 0.1, 0], DIRT)]
    # the cart shed: posts and a long lean roof
    parts += [cyl(0.24, 4.0, [x, 2.2, z], ROT) for x in (-6.0, -1.0) for z in (-6.0, 0.0, 6.0)]
    parts.append(box([5.8, 0.2, 13.0], [-3.5, 4.3, 0], 'roof_tin'))
    parts += cart(-3.5, 0.0)
    # the stone archive at the shed's end, pigeonholes of letters on its front
    parts.append(box([7.0, 5.0, 8.0], [3.5, 2.7, -2.0], STONE))
    parts.append(box([7.4, 0.4, 8.4], [3.5, 5.4, -2.0], ROT))
    parts.append(box([4.8, 0.6, 8.0], [3.5, 5.9, -2.0], ROT))
    for row in range(4):
        for col in range(6):
            parts.append(box([0.6, 0.45, 0.1], [1.4 + col * 0.84, 1.4 + row * 0.6, 2.05], BLACK))
            parts.append(box([0.4, 0.2, 0.05], [1.4 + col * 0.84, 1.36 + row * 0.6, 2.12], CLOTH))
    parts.append(box([1.2, 2.6, 0.2], [6.2, 1.5, 2.1], PLANK))
    # sheeted biers waiting beside the door
    for k in range(3):
        x = 1.4 + k * 1.6
        parts += [box([1.0, 0.7, 2.0], [x, 0.55, 4.8], PLANK), box([0.9, 0.25, 1.9], [x, 1.02, 4.8], CLOTH)]
    parts.append(cyl(0.16, 2.6, [6.6, 1.5, 4.0], IRON))
    parts.append(box([0.32, 0.36, 0.32], [6.6, 2.98, 4.0], LAMP))
    return piece('Letter archive of the Grave Tithe', F, 'landmark', 14.0, 16.0, 6.2, parts)


def letter_post():
    parts = [box([0.6, 0.3, 0.6], [0, 0.15, 0], STONE), cyl(0.2, 1.8, [0, 1.2, 0], ROT),
             box([0.5, 0.4, 0.36], [0, 1.6, 0.2], BLACK), box([0.1, 0.12, 0.04], [0, 1.55, 0.4], BRASS),
             box([0.3, 0.04, 0.2], [0, 1.82, 0.2], CLOTH)]
    return piece('Letter post', F, 'prop', 0.6, 0.8, 2.1, parts)


def letter_cart():
    return piece('The letter cart', F, 'workplace', 2.2, 5.6, 1.8, cart(0, -0.6))


def sheet_rack():
    parts = [box([0.12, 1.9, 0.12], [x, 0.95, z], ROT) for x in (-1.2, 1.2) for z in (-0.35, 0.35)]
    parts += [box([2.52, 0.08, 0.82], [0, y, 0], PLANK) for y in (0.4, 1.0, 1.6)]
    parts += [box([2.2, 0.3, 0.7], [0, y + 0.19, 0], CLOTH) for y in (0.44, 1.04, 1.64)]
    return piece("Sheet quartermaster's rack", F, 'workplace', 2.6, 0.9, 2.0, parts)


def wash_table():
    parts = [box([2.0, 0.1, 0.9], [0, 0.85, 0], PLANK)]
    parts += [box([0.1, 0.8, 0.1], [x, 0.4, z], PLANK) for x in (-0.9, 0.9) for z in (-0.35, 0.35)]
    parts += [box([1.6, 0.18, 0.7], [-0.15, 0.99, 0], CLOTH), cyl(0.4, 0.16, [0.75, 0.98, 0.2], BRASS),
              box([0.3, 0.04, 0.3], [0.75, 0.92, -0.25], CLOTH)]
    return piece('Face-washing table', F, 'workplace', 2.0, 0.9, 1.1, parts)


def coffin_trestle():
    parts = [box([0.12, 0.7, 0.7], [x, 0.35, 0], ROT) for x in (-0.8, 0.8)]
    parts.append(box([2.0, 0.5, 0.7], [0, 0.95, 0], PLANK))
    parts.append(box([1.9, 0.06, 0.6], [0, 1.23, 0], CLOTH))
    parts += [box([0.5, 0.06, 0.6], [x, 1.23, 0], BLACK) for x in (-0.95, 0.95)]
    parts.append(box([0.6, 0.5, 0.5], [1.4, 0.25, 0.6], PLANK))
    return piece('Coffin-dressing trestle', F, 'workplace', 2.6, 1.2, 1.3, parts)


def cast_tray():
    parts = [box([2.0, 0.3, 1.2], [0, 0.15, 0], PLANK), box([1.8, 0.05, 1.0], [0, 0.32, 0], SAND)]
    parts += [box([0.12, 0.04, 0.3], [-0.5 + k * 0.35, 0.36, (k % 2) * 0.3 - 0.15], CLOTH) for k in range(4)]
    parts += [box([0.6, 0.5, 0.5], [1.4, 0.25, 0.3], PLANK), cyl(0.3, 0.3, [1.4, 0.65, 0.3], 'salt_white_stone')]
    return piece('Footprint-casting tray', F, 'workplace', 2.6, 1.2, 0.8, parts)


def memory_desk():
    parts = [box([1.4, 0.1, 0.8], [0, 0.85, 0], PLANK)]
    parts += [box([0.1, 0.8, 0.1], [x, 0.4, z], PLANK) for x in (-0.6, 0.6) for z in (-0.3, 0.3)]
    parts += [box([0.24, 0.03, 0.17], [-0.4 + k * 0.18, 0.92 + (k % 2) * 0.03, 0.05], CLOTH) for k in range(4)]
    parts += [cyl(0.06, 0.4, [0.5, 1.1, -0.2], BRASS), box([0.16, 0.18, 0.16], [0.5, 1.39, -0.2], LAMP)]
    parts.append(box([0.5, 0.45, 0.5], [0, 0.225, 0.8], PLANK))
    return piece('Memory-assessing desk', F, 'workplace', 1.4, 1.3, 1.5, parts)


if __name__ == '__main__':
    print(write_kit('tithe',
        'Modular pieces for the Grave Tithe (Unclaimed Fields). Same frame and shapes as data/kits/steampunk.json: '
        'x along width w, y up from the settled base, z along depth d (front = +z). Generated by '
        'tools/kitgen/tithe.py. ember_seam parts glow. The same records drive the browser engine, the Blender '
        'script and the SlipCurve Digital Twin scene.',
        {'letter_archive': letter_archive(), 'letter_post': letter_post(), 'letter_cart': letter_cart(),
         'sheet_rack': sheet_rack(), 'wash_table': wash_table(), 'coffin_trestle': coffin_trestle(),
         'cast_tray': cast_tray(), 'memory_desk': memory_desk()}))

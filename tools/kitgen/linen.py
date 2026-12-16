"""Linen kit: the Saints of the Last Bed (order_of_the_last_bed).

A travelling pearl hospice. A patient leaves a fever in a Saint's body,
and every bed that empties is carried out into the street for the next
arrival, so the empty street bed is the order's repeated sign. The
landmark is the pearl ward, where the Saint lies on the raised last bed
that only a god may discharge. The work is beds, linen, laundry,
bottles and shroud washing.

Run: python3 tools/kitgen/linen.py
"""
from kitgen import box, cyl, part, piece, write_kit

F = 'order_of_the_last_bed'
IRON, RUST, LINEN, STAIN = 'rust_streak_iron', 'heavy_rust', 'linen_plaster', 'dilapidated_plaster'
PEARL, CANDLE = 'cold_seam', 'ember_seam'


def bed(x, z, yaw_long='z', h=0.0, rot_scale=1.0):
    """An iron hospital bed, head at -z, as kit parts. Legs reach the ground."""
    parts = []
    for lx in (-0.45, 0.45):
        for lz in (-0.95, 0.95):
            parts.append(cyl(0.06, 0.55 + h, [x + lx, (0.55 + h) / 2, z + lz], IRON))
    parts.append(box([1.0, 0.08, 2.0], [x, 0.56 + h, z], IRON))
    parts.append(box([0.92, 0.14, 1.85], [x, 0.67 + h, z + 0.05], STAIN))
    parts.append(box([1.0, 0.75, 0.06], [x, 0.9 + h, z - 0.98], IRON))
    parts.append(box([0.6, 0.12, 0.35], [x, 0.8 + h, z - 0.7], LINEN))
    return parts


def pearl_ward():
    parts = [box([14, 0.6, 22], [0, 0.3, 0], 'worn_stone')]
    # iron frame: posts down both sides, plate roof pitched over them
    for z in (-10, -5, 0, 5, 10):
        for x in (-6.6, 6.6):
            parts.append(box([0.4, 6.0, 0.4], [x, 3.6, z], IRON))
    for x in (-6.6, 6.6):
        parts.append(box([0.5, 0.5, 20.8], [x, 6.85, 0], RUST))
    parts.append(box([7.6, 0.25, 21.6], [-3.3, 8.55, 0], 'riveted_plate', [0, 0, 26]))
    parts.append(box([7.6, 0.25, 21.6], [3.3, 8.55, 0], 'riveted_plate', [0, 0, -26]))
    parts.append(box([0.6, 0.6, 21.6], [0, 10.15, 0], RUST))
    # linen curtain walls hung between the posts, stained to the hem
    for x in (-6.6, 6.6):
        for z in (-7.5, -2.5, 2.5, 7.5):
            parts.append(box([0.08, 5.4, 4.6], [x, 3.6, z], STAIN))
    parts.append(box([13.2, 5.4, 0.1], [0, 3.6, -10.6], STAIN))
    # the last bed raised on a stepped plinth at the far end, and the
    # rows of empty beds facing it
    parts.append(box([4.0, 0.6, 4.6], [0, 0.9, -7.6], 'worn_stone'))
    parts.append(box([3.0, 0.6, 3.6], [0, 1.5, -7.8], 'worn_stone'))
    parts += bed(0, -7.8, h=1.2)
    parts.append(cyl(0.7, 0.7, [0, 2.45, -8.5], PEARL))
    for z in (-3.0, 1.0, 5.0):
        for x in (-4.2, 4.2):
            parts += bed(x, z)
    # the pearl over the door: an iron cage on the ridge with the glow in it
    parts.append(cyl(0.3, 2.0, [0, 11.3, 9.8], IRON))
    parts.append(part('ring', [2.4, 0.2, 2.4], [0, 13.0, 9.8], IRON, [90, 0, 0]))
    parts.append(cyl(1.6, 1.6, [0, 13.0, 9.8], PEARL, rot=[90, 0, 0]))
    return piece('Pearl ward of the Last Bed', F, 'landmark', 15, 22.5, 14.2, parts)


def street_bed():
    parts = bed(0, 0)
    parts.append(box([0.9, 0.08, 0.9], [0, 0.78, 0.45], LINEN))
    parts.append(cyl(0.22, 0.22, [0, 0.98, -0.7], PEARL))
    parts.append(box([0.3, 0.1, 0.3], [0.62, 0.05, 0.6], 'worn_stone'))
    parts.append(cyl(0.09, 0.2, [0.62, 0.2, 0.6], CANDLE))
    return piece('Empty bed carried into the street', F, 'prop', 1.4, 2.1, 1.3, parts)


def laundry_copper():
    parts = [
        box([2.4, 0.9, 1.6], [0, 0.45, 0], 'brick'),
        cyl(1.2, 0.45, [0, 1.1, 0], RUST),
        cyl(0.4, 1.6, [0.8, 1.7, -0.5], RUST),
        box([0.5, 0.4, 0.1], [0, 0.35, 0.82], 'blackened_metal'),
        box([0.3, 0.2, 0.04], [0, 0.32, 0.88], CANDLE),
    ]
    for x in (-1.9, 1.9):
        parts.append(cyl(0.9, 0.55, [x, 0.28, 0.6], 'rotting_wood'))
    parts.append(box([0.75, 0.1, 0.6], [-1.9, 0.6, 0.6], STAIN))
    return piece('Laundry copper', F, 'workplace', 4.8, 2.4, 2.5, parts)


def shroud_line():
    parts = [cyl(0.16, 2.6, [x, 1.3, 0], 'rotting_wood') for x in (-2.6, 2.6)]
    parts.append(part('cylx', [5.4, 0.05, 0.05], [0, 2.5, 0], IRON))
    for i, x in enumerate((-1.8, -0.6, 0.6, 1.8)):
        ln = 1.3 + 0.2 * (i % 2)
        parts.append(box([0.95, ln, 0.03], [x, 2.48 - ln / 2, 0], LINEN if i % 2 else STAIN))
    return piece('Shroud line', F, 'workplace', 5.4, 0.5, 2.6, parts,
                 collider='legs', legs=[(-2.6, 0), (2.6, 0)], leg_size=0.4)


def bottle_rack():
    parts = []
    for x in (-0.9, 0.9):
        parts.append(box([0.1, 1.9, 0.5], [x, 0.95, 0], 'rotting_wood'))
    for y in (0.4, 0.95, 1.5):
        parts.append(box([1.9, 0.06, 0.5], [0, y, 0], 'rotting_wood'))
        for k, x in enumerate((-0.6, -0.3, 0.0, 0.3, 0.6)):
            if (k + int(y * 10)) % 4 == 3:
                continue
            parts.append(cyl(0.13, 0.32, [x, y + 0.19, 0.05], 'tarnished_brass' if k % 2 else 'blackened_metal'))
    return piece('Bottle rack', F, 'workplace', 1.9, 0.6, 1.9, parts)


def bed_cart():
    parts = [box([1.3, 0.12, 2.4], [0, 0.72, 0], 'rotting_wood')]
    for x in (-0.78, 0.78):
        parts.append(part('cylx', [0.12, 1.3, 1.3], [x, 0.65, 0.3], 'rotting_wood'))
    parts.append(part('cylx', [1.66, 0.12, 0.12], [0, 0.65, 0.3], IRON))
    parts.append(box([0.08, 0.08, 1.4], [-0.5, 0.75, -1.8], 'rotting_wood', [-12, 0, 0]))
    parts.append(box([0.08, 0.08, 1.4], [0.5, 0.75, -1.8], 'rotting_wood', [-12, 0, 0]))
    parts.append(box([0.08, 0.6, 0.08], [0, 0.4, -1.0], 'rotting_wood'))
    parts.append(box([1.0, 0.08, 2.0], [0, 0.82, 0.1], IRON))
    parts.append(box([0.92, 0.14, 1.85], [0, 0.93, 0.12], STAIN))
    parts.append(box([1.0, 0.6, 0.06], [0, 1.15, -0.88], IRON))
    return piece('Bed cart', F, 'prop', 1.66, 3.3, 1.45, parts)


if __name__ == '__main__':
    print(write_kit('linen',
        'Modular pieces for the Saints of the Last Bed (Last Bed Hospice). Same frame and shapes as '
        'data/kits/steampunk.json: x along width w, y up from the settled base, z along depth d (front = +z). '
        'Generated by tools/kitgen/linen.py. cold_seam and ember_seam parts glow. The same records drive the '
        'browser engine, the Blender script and the SlipCurve Digital Twin scene.',
        {'pearl_ward': pearl_ward(), 'street_bed': street_bed(), 'laundry_copper': laundry_copper(),
         'shroud_line': shroud_line(), 'bottle_rack': bottle_rack(), 'bed_cart': bed_cart()}))

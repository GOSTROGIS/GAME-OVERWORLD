"""Cairn kit: the Penny Mourners (penny_mourners), Cairnmarket.

A penny buys a mourner to walk with the dead to the burial fields, and a
second penny buys the dead a travelling name. The landmark is the
mourning guildhall: a stone hall with a fallen-in roof, broad market
steps with the six stools where the hired mourners sit, a brass penny
bowl on a plinth and a wake lantern over the door. The repeated sign is
the cairn stall, a stacked stone cairn with a penny slot and a candle
under a small lean-to. The work is wake ushering, seat caning, tea
bearing, echo tutoring and veil cutting.

Run: python3 tools/kitgen/cairn.py
"""
from kitgen import box, cyl, part, piece, write_kit

F = 'penny_mourners'
STONE, WOOD, ROOF = 'ruined_stone', 'timber_planks', 'broken_roof'
BRASS, CLOTH, WICK = 'tarnished_brass', 'linen_plaster', 'ember_seam'


def stool(x, z, y=0.0):
    return [cyl(0.5, 0.08, [x, y + 0.5, z], WOOD)] + [
        cyl(0.06, 0.46, [x + dx, y + 0.23, z + dz], WOOD) for dx, dz in ((-0.16, -0.16), (0.16, 0.16), (-0.16, 0.16), (0.16, -0.16))]


def mourning_guildhall():
    parts = [box([12.0, 6.0, 8.0], [0, 3.0, -1.0], STONE)]
    # the roof has fallen in at the back: one slope whole, the other gone to a stub
    parts.append(box([6.8, 0.25, 9.0], [-2.9, 7.6, -1.0], ROOF, [0, 0, 32]))
    parts.append(box([3.2, 0.25, 4.0], [1.5, 7.0, 1.4], ROOF, [0, 0, -32]))
    parts.append(box([0.6, 2.6, 8.0], [0, 7.3, -1.0], STONE))
    parts.append(box([2.2, 3.4, 0.2], [0, 1.7, 3.05], 'blackened_metal'))
    parts.append(box([3.0, 0.4, 0.5], [0, 3.6, 3.2], STONE))
    # three broad market steps across the front
    for k in range(3):
        parts.append(box([12.0 - k * 1.6, 0.3, 1.2], [0, 0.15 + k * 0.3, 5.0 - k * 1.1], STONE))
    # the six stools of the hired mourners, three each side of the door
    for x in (-4.4, -3.4, -2.4, 2.4, 3.4, 4.4):
        parts += stool(x, 3.9, 0.6)
    # the penny bowl on its plinth at the foot of the steps
    parts.append(box([0.8, 1.0, 0.8], [0, 0.5, 6.4], STONE))
    parts.append(cyl(1.0, 0.22, [0, 1.11, 6.4], BRASS))
    # the wake lantern hung from an iron bracket over the door
    parts.append(box([0.12, 0.12, 1.2], [0, 4.4, 3.6], 'rust_streak_iron'))
    parts.append(box([0.3, 0.5, 0.3], [0, 4.1, 4.1], WICK))
    return piece('Mourning guildhall of the Penny Mourners', F, 'landmark', 12.0, 13.4, 9.4, parts)


def cairn_stall():
    parts = [box([1.6, 0.4, 1.4], [0, 0.2, 0], STONE), box([1.2, 0.4, 1.1], [0, 0.6, 0], STONE, [0, 12, 0]),
             box([0.8, 0.4, 0.8], [0, 1.0, 0], STONE, [0, -8, 0]), box([0.45, 0.3, 0.45], [0, 1.35, 0], STONE),
             box([0.5, 0.36, 0.3], [0, 0.8, 0.68], BRASS), box([0.24, 0.03, 0.04], [0, 0.9, 0.84], 'blackened_metal')]
    parts += [cyl(0.08, 1.9, [x, 0.95, -0.7], WOOD) for x in (-0.8, 0.8)]
    parts.append(box([2.0, 0.08, 1.2], [0, 1.95, -0.25], ROOF, [-18, 0, 0]))
    parts.append(cyl(0.07, 0.2, [0, 1.6, 0], WICK))
    return piece('Cairn stall', F, 'prop', 2.0, 1.6, 2.1, parts)


def caning_bench():
    parts = [box([1.8, 0.1, 0.6], [0, 0.6, 0], WOOD)]
    parts += [cyl(0.08, 0.55, [x, 0.28, z], WOOD) for x in (-0.8, 0.8) for z in (-0.22, 0.22)]
    parts += stool(1.6, 0.6)
    parts.append(part('cylx', [1.4, 0.18, 0.18], [-0.1, 0.74, 0.1], 'thatch'))
    return piece('Seat caning bench', F, 'workplace', 2.4, 1.0, 1.0, parts)


def tea_cart():
    parts = [box([1.6, 0.12, 0.8], [0, 0.8, 0], WOOD), box([1.6, 0.5, 0.8], [0, 0.5, 0], WOOD),
             part('cylx', [0.12, 0.5, 0.5], [-0.85, 0.25, 0.42], 'rust_streak_iron'),
             part('cylx', [0.12, 0.5, 0.5], [-0.85, 0.25, -0.42], 'rust_streak_iron'),
             box([0.2, 0.25, 0.7], [0.85, 0.125, 0], WOOD),
             cyl(0.5, 0.6, [0.3, 1.16, 0], BRASS), cyl(0.12, 0.2, [0.3, 1.56, 0], BRASS)]
    parts += [cyl(0.14, 0.12, [-0.5 + k * 0.22, 0.92, 0.2], CLOTH) for k in range(3)]
    return piece('Tea cart', F, 'workplace', 1.9, 1.1, 1.7, parts)


def echo_horn():
    parts = [box([1.0, 0.3, 1.0], [0, 0.15, 0], STONE), cyl(0.14, 2.2, [0, 1.4, 0], 'rust_streak_iron'),
             part('cone', [1.1, 1.2, 1.1], [0, 2.4, 0.45], BRASS, [70, 0, 0])]
    parts += stool(0.9, 0.9)
    return piece('Echo horn for tutoring', F, 'workplace', 1.6, 1.8, 3.0, parts)


def veil_table():
    parts = [box([2.0, 0.1, 1.0], [0, 0.85, 0], WOOD)]
    parts += [cyl(0.09, 0.8, [x, 0.4, z], WOOD) for x in (-0.9, 0.9) for z in (-0.4, 0.4)]
    parts.append(box([1.8, 0.02, 0.8], [0, 0.91, 0], CLOTH))
    parts += [cyl(0.08, 1.8, [x, 0.9, -0.7], WOOD) for x in (-0.9, 0.9)]
    parts.append(box([1.9, 0.08, 0.08], [0, 1.78, -0.7], WOOD))
    parts.append(box([1.7, 1.1, 0.03], [0, 1.2, -0.7], CLOTH))
    return piece('Veil cutting table', F, 'workplace', 2.0, 1.5, 1.85, parts)


if __name__ == '__main__':
    print(write_kit('cairn',
        'Modular pieces for the Penny Mourners (Cairnmarket). Same frame and shapes as data/kits/steampunk.json: '
        'x along width w, y up from the settled base, z along depth d (front = +z). Generated by '
        'tools/kitgen/cairn.py. ember_seam parts glow. The same records drive the browser engine, the Blender '
        'script and the SlipCurve Digital Twin scene.',
        {'mourning_guildhall': mourning_guildhall(), 'cairn_stall': cairn_stall(), 'caning_bench': caning_bench(),
         'tea_cart': tea_cart(), 'echo_horn': echo_horn(), 'veil_table': veil_table()}))

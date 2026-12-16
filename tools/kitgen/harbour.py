"""Harbour kit: the Drowned Pilots (drowned_pilots), Gloamharbor.

Only a pilot who has died in the harbour can take a ship past the black
reef, and each keeps a living apprentice to bargain for the fare. The
landmark is the pilot station, an iron lamp tower raised over a buried
hull, with the harbour stairs going down into the ground beside it. The
repeated sign is the soul-count board where the dead pilots' fares are
tallied in iron tags. Each catalog person has a workplace, and the
harbour's creatures keep to rope nests and the wreck holds.

Run: python3 tools/kitgen/harbour.py
"""
import math
from kitgen import arch, box, cyl, part, piece, write_kit

F = 'drowned_pilots'
WOOD, OLD, IRON, PLATE, STONE = 'rotting_wood', 'dead_bark', 'rust_streak_iron', 'riveted_plate', 'ruined_stone'
RUST, CANDLE, COLD = 'heavy_rust', 'ember_seam', 'cold_seam'


def posts(xs, zs, h, dia=0.2, surface=OLD):
    return [cyl(dia, h, [x, h / 2, z], surface) for x in xs for z in zs]


def bench(w, d, h, x=0.0, z=0.0, surface=WOOD):
    ps = [box([w, 0.1, d], [x, h, z], surface)]
    ps += posts((x - w / 2 + 0.1, x + w / 2 - 0.1), (z - d / 2 + 0.1, z + d / 2 - 0.1), h - 0.05, 0.08, surface)
    return ps


def tags(x0, x1, y, z, n, surface=IRON):
    return [box([0.12, 0.18, 0.03], [x0 + (x1 - x0) * i / max(1, n - 1), y, z], surface) for i in range(n)]


def pilot_station():
    parts = []
    # the buried hull: ribs of a ship rising out of the ground, keel along z
    for z in (-6, -3, 0, 3, 6):
        s = 1 - 0.15 * abs(z) / 6
        parts += arch(5.2 * s, 3.4 * s, z, 0.45, RUST, 8)
    parts.append(part('cylz', [0.6, 0.6, 14.0], [0, 3.6, 0], RUST))
    for side in (-1, 1):
        parts.append(box([0.18, 2.2, 6.0], [side * 3.6, 1.1, -3.2], PLATE, [0, 0, side * -14]))
    # the iron lamp tower on four legs over the hull, lamp room at the top
    for x in (-1.6, 1.6):
        for z in (-1.6, 1.6):
            parts.append(box([0.4, 15.0, 0.4], [x, 7.5, z], IRON))
    for y in (5, 9, 13):
        parts.append(box([3.8, 0.3, 3.8], [0, y, 0], IRON))
    # an open lamp room: corner posts, a glazing band of cold light
    for x in (-1.4, 1.4):
        for z in (-1.4, 1.4):
            parts.append(box([0.25, 2.4, 0.25], [x, 16.2, z], IRON))
    parts.append(box([3.2, 0.3, 3.2], [0, 17.25, 0], PLATE))
    parts.append(cyl(2.2, 1.6, [0, 16.2, 0], COLD))
    parts.append(part('cone', [3.6, 1.8, 3.6], [0, 18.3, 0], RUST))
    parts.append(cyl(0.12, 2.2, [0, 20.2, 0], IRON))
    # the soul-count board on the tower's face, every fare an iron tag
    parts.append(box([3.0, 2.6, 0.15], [0, 6.8, 1.85], WOOD))
    for r in range(4):
        parts += tags(-1.2, 1.2, 7.8 - r * 0.6, 1.95, 8)
    # harbour stairs going down into the ground in front of the station
    for k in range(6):
        parts.append(box([2.4, 0.25, 0.7], [4.5, 0.12 + 0.25 * (5 - k), 4.0 + 0.7 * k], STONE))
    parts.append(box([0.3, 1.8, 4.6], [3.15, 0.9, 5.8], STONE))
    return piece('Pilot station over the buried hull', F, 'landmark', 11.2, 14.6, 21.3, parts)


def soul_board():
    parts = posts((-0.9, 0.9), (0,), 2.9, 0.18)
    parts.append(box([2.1, 1.5, 0.1], [0, 2.0, 0.1], WOOD))
    for r in range(3):
        parts += tags(-0.8, 0.8, 2.5 - r * 0.45, 0.17, 7)
    parts.append(part('cylx', [2.3, 0.1, 0.1], [0, 2.85, 0.1], IRON))
    parts.append(cyl(0.04, 0.3, [0.95, 2.65, 0.25], IRON))
    parts.append(box([0.22, 0.3, 0.22], [0.95, 2.35, 0.25], IRON))
    parts.append(box([0.14, 0.2, 0.24], [0.95, 2.35, 0.25], COLD))
    return piece('Soul-count board', F, 'prop', 2.3, 0.6, 3.0, parts)


def locker_bank():
    parts = []
    for i, x in enumerate((-1.2, -0.4, 0.4, 1.2)):
        parts.append(box([0.76, 1.9, 0.6], [x, 0.95, 0], PLATE if i % 2 else IRON))
        parts.append(box([0.08, 0.12, 0.03], [x + 0.25, 1.0, 0.31], 'tarnished_brass'))
    parts += bench(1.6, 0.4, 0.45, 0, 0.8)
    return piece('Harbour lockers', F, 'workplace', 3.2, 1.2, 1.9, parts)


def hull_section():
    parts = [box([0.4, 0.9, 0.4], [x, 0.45, z], WOOD) for x in (-1.5, 1.5) for z in (-0.6, 0.6)]
    parts += arch(1.4, 1.2, 0, 0.18, PLATE, 6, foot=0.9, depth=3.6)
    parts.append(box([0.4, 0.4, 0.4], [2.2, 0.2, 1.1], WOOD))
    return piece('Hull section on trestles', F, 'workplace', 3.6, 3.6, 2.2, parts)


def flag_line():
    parts = posts((-2.2, 2.2), (0,), 2.4, 0.14)
    parts.append(part('cylx', [4.6, 0.05, 0.05], [0, 2.35, 0], IRON))
    for k, x in enumerate((-1.5, -0.5, 0.5, 1.5)):
        parts.append(box([0.85, 0.6, 0.03], [x, 2.03, 0], 'linen_plaster' if k % 2 else 'cable_bundle'))
    parts.append(cyl(0.9, 0.5, [0, 0.25, 0.8], WOOD))
    return piece('Flag washing line', F, 'workplace', 4.6, 1.8, 2.4, parts,
                 collider='legs', legs=[(-2.2, 0), (2.2, 0)], leg_size=0.4)


def tally_lectern():
    parts = [box([0.5, 1.1, 0.5], [0, 0.55, 0], WOOD), box([0.8, 0.08, 0.6], [0, 1.15, 0], WOOD, [-18, 0, 0]),
             box([0.5, 0.03, 0.4], [0, 1.21, 0.02], 'linen_plaster', [-18, 0, 0]),
             cyl(0.06, 1.6, [0.6, 0.8, 0], IRON), cyl(0.3, 0.3, [0.6, 1.75, 0], CANDLE)]
    return piece('Dock tally lectern', F, 'workplace', 1.3, 0.8, 1.9, parts)


def curtain_frame():
    parts = posts((-1.3, 1.3), (0,), 2.2, 0.12, WOOD)
    parts.append(part('cylx', [2.8, 0.08, 0.08], [0, 2.15, 0], WOOD))
    parts.append(box([1.1, 1.8, 0.03], [-0.6, 1.21, 0], 'dilapidated_plaster'))
    parts.append(box([1.1, 1.6, 0.03], [0.6, 1.31, 0], 'linen_plaster'))
    parts += bench(1.2, 0.5, 0.7, 0, 1.0)
    return piece('Bunk curtain frame', F, 'workplace', 2.8, 1.5, 2.2, parts)


def bilge_still():
    parts = [cyl(1.0, 1.2, [0, 0.6, 0], 'tarnished_brass'), part('dome', [1.0, 0.4, 1.0], [0, 1.2, 0], 'tarnished_brass'),
             cyl(0.1, 1.0, [0, 1.9, 0], 'tarnished_brass'), part('cylx', [1.2, 0.08, 0.08], [0.6, 2.36, 0], 'tarnished_brass'),
             cyl(0.5, 0.7, [1.25, 0.35, 0], RUST), cyl(0.08, 2.0, [1.2, 1.35, 0], 'tarnished_brass'),
             box([0.6, 0.2, 0.6], [0, 0.1, 0.9], 'brick'), box([0.3, 0.1, 0.2], [0, 0.25, 0.95], CANDLE)]
    return piece('Bilge perfumer\'s still', F, 'workplace', 2.0, 1.4, 2.4, parts)


def rubbing_stall():
    parts = bench(1.8, 0.8, 0.85)
    for k, x in enumerate((-0.55, 0.0, 0.55)):
        parts.append(box([0.48, 0.02, 0.6], [x, 0.92, 0.0], 'linen_plaster'))
    parts.append(part('cylz', [0.2, 0.2, 1.4], [1.3, 0.1, 0.4], RUST))
    parts.append(part('cylx', [1.0, 0.2, 0.2], [1.3, 0.1, 1.05], RUST))
    return piece('Anchor rubbings stall', F, 'workplace', 2.4, 1.6, 0.95, parts)


def gangway_trestle():
    parts = []
    for x in (-1.8, 1.8):
        parts += posts((x,), (-0.4, 0.4), 0.8, 0.14, WOOD)
    parts.append(box([4.6, 0.12, 1.0], [0, 0.86, 0], WOOD, [0, 0, 4]))
    parts.append(box([0.12, 0.6, 0.12], [-2.0, 1.2, 0.5], WOOD))
    parts.append(box([0.5, 0.25, 0.3], [2.6, 0.13, 0.6], WOOD))
    return piece('Gangway on trestles', F, 'workplace', 5.2, 1.2, 1.5, parts)


def midwife_cot():
    parts = bench(1.9, 0.8, 0.55, surface=IRON)
    parts.append(box([1.8, 0.14, 0.7], [0, 0.67, 0], 'linen_plaster'))
    parts.append(cyl(0.5, 0.3, [1.4, 0.15, 0.3], 'tarnished_brass'))
    parts.append(cyl(0.06, 1.3, [-1.2, 0.65, -0.3], IRON))
    parts.append(cyl(0.3, 0.32, [-1.2, 1.46, -0.3], CANDLE))
    return piece('Quayside midwife\'s cot', F, 'workplace', 2.8, 1.0, 1.6, parts)


def cable_drum():
    parts = [part('cylx', [1.4, 1.6, 1.6], [0, 0.8, 0], WOOD), part('cylx', [1.0, 1.4, 1.4], [0, 0.8, 0], 'cable_bundle'),
             part('cylz', [0.18, 0.18, 2.6], [1.2, 0.09, 1.0], 'cable_bundle'), box([0.5, 0.5, 0.5], [-1.2, 0.25, 0.6], IRON)]
    return piece('Lift cable drum', F, 'workplace', 2.4, 2.6, 1.6, parts)


def rope_nest():
    parts = []
    for k, (x, z, r) in enumerate(((0, 0, 2.2), (1.6, 1.2, 1.3), (-1.5, 1.0, 1.1), (0.4, -1.5, 1.2))):
        parts.append(part('ring', [r * 2, 0.5, r * 2], [x, 0.25, z], 'cable_bundle'))
        parts.append(part('ring', [r * 1.6, 0.45, r * 1.6], [x, 0.7, z], 'cable_bundle'))
    parts.append(cyl(0.3, 0.3, [0.2, 0.15, 0.3], 'salt_white_stone'))
    return piece('Rope nest', 'harbour_kind', 'lair', 5.4, 5.0, 1.0, parts)


def wreck_hold():
    parts = []
    for z in (-3, -1.5, 0, 1.5, 3):
        parts += arch(2.6, 2.0, z, 0.3, RUST, 6)
    parts.append(part('cylz', [0.4, 0.4, 7.0], [0, 2.1, 0], RUST))
    parts.append(box([4.6, 0.2, 2.6], [0, 0.1, -1.6], PLATE))
    parts.append(cyl(0.9, 0.05, [0.3, 0.23, 1.0], COLD))
    return piece('Wreck hold', 'harbour_kind', 'lair', 5.8, 7.4, 2.5, parts)


if __name__ == '__main__':
    print(write_kit('harbour',
        'Modular pieces for the Drowned Pilots (Gloamharbor). Same frame and shapes as data/kits/steampunk.json: '
        'x along width w, y up from the settled base, z along depth d (front = +z). Generated by '
        'tools/kitgen/harbour.py. cold_seam and ember_seam parts glow. The same records drive the browser engine, '
        'the Blender script and the SlipCurve Digital Twin scene.',
        {'pilot_station': pilot_station(), 'soul_board': soul_board(), 'locker_bank': locker_bank(),
         'hull_section': hull_section(), 'flag_line': flag_line(), 'tally_lectern': tally_lectern(),
         'curtain_frame': curtain_frame(), 'bilge_still': bilge_still(), 'rubbing_stall': rubbing_stall(),
         'gangway_trestle': gangway_trestle(), 'midwife_cot': midwife_cot(), 'cable_drum': cable_drum(),
         'rope_nest': rope_nest(), 'wreck_hold': wreck_hold()}))

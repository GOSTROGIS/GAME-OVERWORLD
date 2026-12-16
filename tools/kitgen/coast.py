"""Coast kit: the Rime Lanterns (rime_watch), Rime Lantern Coast.

The lanterns are cut from blue ice and fed with whale oil. A ship that
keeps them in a straight line can cross the winter shelf. The landmark
is the lightship, hauled up rusting on its drydock cradle with its lamp
still lit, and the repeated sign is the lantern line: post after post
along the shore, each with a blue-ice lantern and an oil drum at its
foot. Each catalog person has a workplace, and the shore's creatures
keep to shell middens and the tide caves.

Run: python3 tools/kitgen/coast.py
"""
import math
from kitgen import arch, box, cyl, part, piece, write_kit

F = 'rime_watch'
WOOD, OLD, IRON, PLATE, STONE = 'rotting_wood', 'dead_bark', 'rust_streak_iron', 'riveted_plate', 'ruined_stone'
RUST, ICE, CANDLE = 'heavy_rust', 'cold_seam', 'ember_seam'


def posts(xs, zs, h, dia=0.16, surface=WOOD):
    return [cyl(dia, h, [x, h / 2, z], surface) for x in xs for z in zs]


def bench(w, d, h, x=0.0, z=0.0, surface=WOOD):
    ps = [box([w, 0.1, d], [x, h, z], surface)]
    ps += posts((x - w / 2 + 0.1, x + w / 2 - 0.1), (z - d / 2 + 0.1, z + d / 2 - 0.1), h - 0.05, 0.08, surface)
    return ps


def lightship():
    parts = []
    # drydock cradle: timber blocks under the keel, shores against the hull
    for z in (-7, -3.5, 0, 3.5, 7):
        parts.append(box([1.4, 1.2, 0.8], [0, 0.6, z], WOOD))
    # the hull: a run of plated frames tapering to bow and stern
    for z in (-7.5, -5, -2.5, 0, 2.5, 5, 7.5):
        s = 1 - 0.35 * (abs(z) / 7.5) ** 2
        parts.append(box([5.4 * s, 3.2, 2.6], [0, 2.8, z], PLATE))
    parts.append(box([4.6, 0.3, 15.0], [0, 4.5, 0], WOOD))
    for side in (-1, 1):
        for z in (-5, 0, 5):
            parts.append(box([0.3, 3.2, 0.3], [side * 3.4, 1.9, z], OLD, [0, 0, side * 28]))
    # deckhouse and the lamp mast, the blue-ice lantern lit at the top
    parts.append(box([2.6, 2.0, 3.2], [0, 5.65, -3.5], RUST))
    parts.append(cyl(0.4, 11.4, [0, 10.3, 1.0], IRON))
    parts.append(part('ring', [2.4, 0.2, 2.4], [0, 13.2, 1.0], IRON))
    parts.append(cyl(1.5, 1.8, [0, 14.2, 1.0], ICE))
    parts.append(part('cone', [2.0, 1.0, 2.0], [0, 15.6, 1.0], RUST))
    parts.append(part('cylx', [3.2, 0.15, 0.15], [0, 11.5, 1.0], IRON))
    # the hull's name board, and a ladder up the cradle side
    parts.append(box([0.1, 0.8, 3.0], [2.45, 3.6, 4.0], 'blackened_metal'))
    for k in range(8):
        parts.append(box([0.08, 0.08, 0.7], [-3.0, 0.4 + k * 0.5, -6.0], IRON))
    parts.append(box([0.08, 4.2, 0.08], [-3.0, 2.1, -6.35], IRON))
    parts.append(box([0.08, 4.2, 0.08], [-3.0, 2.1, -5.65], IRON))
    return piece('Lightship on the drydock cradle', F, 'landmark', 7.6, 15.6, 16.1, parts)


def lantern_post():
    parts = [cyl(0.2, 3.3, [0, 1.65, 0], OLD), part('cylx', [1.0, 0.1, 0.1], [0.3, 3.2, 0], IRON),
             cyl(0.04, 0.3, [0.7, 3.0, 0], IRON), box([0.36, 0.5, 0.36], [0.7, 2.6, 0], IRON),
             box([0.3, 0.42, 0.38], [0.7, 2.6, 0], ICE), cyl(0.56, 0.84, [-0.5, 0.42, 0.3], RUST),
             box([0.5, 0.25, 0.5], [0, 0.13, 0], STONE)]
    return piece('Lantern-line post', F, 'prop', 1.3, 0.9, 3.3, parts)


def button_drill():
    parts = bench(1.6, 0.6, 0.8)
    parts += [cyl(0.06, 0.5, [0.4, 1.1, 0], IRON), box([0.3, 0.1, 0.3], [0.4, 1.38, 0], IRON)]
    for x in (-0.5, -0.3, -0.1):
        parts.append(cyl(0.1, 0.03, [x, 0.87, 0.1], 'salt_white_stone'))
    parts.append(cyl(0.5, 0.4, [1.2, 0.2, 0.3], WOOD))
    return piece('Shell button drill', F, 'workplace', 2.0, 0.9, 1.45, parts)


def kelp_rack():
    parts = posts((-1.2, 1.2), (0,), 2.0)
    for y in (1.2, 1.55, 1.9):
        parts.append(part('cylx', [2.6, 0.04, 0.04], [0, y, 0], IRON))
        for x in (-0.7, 0.0, 0.7):
            parts.append(box([0.55, 0.3, 0.01], [x, y - 0.15, 0], 'moss_timber'))
    return piece('Kelp paper rack', F, 'workplace', 2.6, 0.4, 2.0, parts)


def listening_stool():
    parts = [box([0.45, 0.45, 0.45], [0, 0.23, 0], WOOD), cyl(0.06, 1.3, [0.5, 0.65, 0], IRON),
             part('cone', [0.6, 0.8, 0.6], [0.5, 1.6, 0.2], 'tarnished_brass', [70, 0, 0])]
    for k in range(6):
        parts.append(cyl(0.2, 0.12, [-0.5 + 0.2 * k, 0.06, 0.7], STONE))
    return piece('Shingle listener\'s stool', F, 'workplace', 1.3, 1.2, 1.95, parts)


def crab_pots():
    parts = []
    for k, (x, y) in enumerate(((-0.6, 0), (0.6, 0), (0, 0.7))):
        parts.append(part('dome', [1.1, 0.7, 1.1], [x, y, 0], 'cable_bundle'))
        parts.append(cyl(1.1, 0.06, [x, y + 0.03, 0], WOOD))
    parts.append(part('ring', [1.0, 0.15, 1.0], [1.5, 0.07, 0.7], 'cable_bundle'))
    return piece('Crab pot stack', F, 'workplace', 2.4, 1.4, 1.4, parts)


def tide_oven():
    parts = [box([1.8, 1.0, 1.4], [0, 0.5, 0], 'brick'), part('dome', [1.8, 0.8, 1.4], [0, 1.0, 0], 'brick'),
             box([0.6, 0.45, 0.06], [0, 0.6, 0.72], CANDLE), cyl(0.3, 1.2, [0.5, 1.9, -0.3], RUST)]
    parts += bench(1.2, 0.5, 0.75, 1.7, 0.4)
    return piece('Tide oven', F, 'workplace', 2.9, 1.5, 2.5, parts)


def chart_stall():
    parts = posts((-1.0, 1.0), (-0.4, 0.4), 2.1, 0.1)
    parts.append(box([2.3, 0.05, 1.1], [0, 2.12, 0], 'roof_tin', [5, 0, 0]))
    parts += bench(1.9, 0.7, 0.85)
    for x in (-0.6, 0.0, 0.6):
        parts.append(box([0.5, 0.01, 0.4], [x, 0.91, 0], 'linen_plaster'))
    return piece('Shore chart stall', F, 'workplace', 2.3, 1.1, 2.2, parts,
                 collider='legs', legs=[(-1, -0.4), (1, -0.4), (-1, 0.4), (1, 0.4)], leg_size=0.3)


def rope_wax():
    parts = [cyl(0.8, 0.6, [0, 0.3, 0], RUST), cyl(0.7, 0.05, [0, 0.61, 0], 'tarnished_brass'),
             box([0.4, 0.25, 0.4], [0, 0.13, 0.6], STONE), box([0.25, 0.08, 0.04], [0, 0.2, 0.82], CANDLE)]
    for k, r in enumerate((1.2, 0.9)):
        parts.append(part('ring', [r, 0.18, r], [1.2, 0.09 + 0.18 * k, 0.2], 'cable_bundle'))
    return piece('Rope waxing pot', F, 'workplace', 2.2, 1.2, 0.9, parts)


def sail_heap():
    parts = [part('dome', [2.6, 0.9, 1.8], [0, 0, 0], 'linen_plaster'),
             box([1.6, 0.06, 1.0], [0.4, 0.9, 0.2], 'dilapidated_plaster', [0, 25, 8]),
             cyl(0.12, 2.6, [-1.6, 0.06, 0.4], WOOD, rot=[0, 0, 88])]
    return piece('Salvaged sail heap', F, 'workplace', 3.0, 1.8, 1.0, parts)


def fog_mirror():
    parts = [cyl(0.16, 2.4, [0, 1.2, 0], OLD), part('ring', [1.0, 0.1, 1.0], [0, 2.2, 0.1], IRON, [90, 0, 0]),
             cyl(0.9, 0.04, [0, 2.2, 0.12], 'salt_white_stone', rot=[90, 0, 0]),
             box([0.5, 0.4, 0.5], [0.6, 0.2, 0.3], WOOD), cyl(0.3, 0.3, [-0.6, 0.15, 0.2], 'tarnished_brass')]
    return piece('Fog mirror', F, 'workplace', 1.4, 0.8, 2.7, parts)


def glass_grader():
    parts = bench(1.8, 0.7, 0.8)
    for k, x in enumerate((-0.6, -0.2, 0.2, 0.6)):
        parts.append(box([0.32, 0.08, 0.5], [x, 0.89, 0], WOOD))
        parts.append(cyl(0.08, 0.04, [x, 0.95, 0.05], ICE if k % 2 else 'moss_timber'))
    return piece('Beach glass grading table', F, 'workplace', 1.8, 0.7, 0.97, parts)


def shell_midden():
    parts = [part('dome', [4.6, 1.3, 3.8], [0, 0, 0], 'salt_white_stone')]
    for k in range(6):
        a = k / 6 * math.tau
        parts.append(cyl(0.6, 0.3, [1.9 * math.cos(a), 0.15, 1.5 * math.sin(a)], STONE))
    parts.append(cyl(0.2, 1.6, [0.4, 1.4, -0.3], OLD, rot=[0, 0, 15]))
    return piece('Shell midden', 'coast_kind', 'lair', 5.0, 4.2, 2.1, parts)


def tide_cave():
    parts = arch(2.2, 2.6, 0, 1.2, STONE, 7, depth=2.4)
    parts += [box([1.4, 1.2, 1.4], [x, 0.6, -1.4], STONE) for x in (-2.0, 2.0)]
    parts.append(box([3.0, 0.04, 2.0], [0, 0.02, 0.2], 'blackened_metal'))
    parts.append(cyl(0.8, 0.04, [0.2, 0.06, 0.0], ICE))
    return piece('Tide cave', 'coast_kind', 'lair', 6.0, 3.0, 3.2, parts)


if __name__ == '__main__':
    print(write_kit('coast',
        'Modular pieces for the Rime Lanterns (Rime Lantern Coast). Same frame and shapes as '
        'data/kits/steampunk.json: x along width w, y up from the settled base, z along depth d (front = +z). '
        'Generated by tools/kitgen/coast.py. cold_seam and ember_seam parts glow. The same records drive the '
        'browser engine, the Blender script and the SlipCurve Digital Twin scene.',
        {'lightship': lightship(), 'lantern_post': lantern_post(), 'button_drill': button_drill(),
         'kelp_rack': kelp_rack(), 'listening_stool': listening_stool(), 'crab_pots': crab_pots(),
         'tide_oven': tide_oven(), 'chart_stall': chart_stall(), 'rope_wax': rope_wax(), 'sail_heap': sail_heap(),
         'fog_mirror': fog_mirror(), 'glass_grader': glass_grader(), 'shell_midden': shell_midden(),
         'tide_cave': tide_cave()}))

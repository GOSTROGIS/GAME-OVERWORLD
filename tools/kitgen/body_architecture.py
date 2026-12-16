"""Body-architecture kit: the Princes of the Living Dark (charnel_night).

The Innermost Village lives under a prince's wing. Its landmark is the
rib canopy itself, pale ribs on a spine with dark membrane folded
between them, and its repeated sign is the folded wing with one cold
eye. The village trades in nursery masonry, spare-limb keeping, reed
paper, treaty copying and night escort, so those are its workplaces.

Run: python3 tools/kitgen/body_architecture.py
"""
import math
from kitgen import arch, bar, bar_zy, box, cyl, part, piece, write_kit

F = 'charnel_night'
BONE, MEMBRANE, STONE, TIMBER = 'salt_white_stone', 'demonic_obsidian', 'violet_dark_stone', 'moss_timber'
EYE, CANDLE = 'cold_seam', 'ember_seam'


def wing_canopy():
    parts, legs = [], []
    zs = [-12, -8, -4, 0, 4, 8, 12]
    segs = 10
    apex = {}
    for z in zs:
        s = 1 - 0.22 * (abs(z) / 12) ** 2
        hs, rise = 13 * s, 15 * s
        apex[z] = rise
        parts += arch(hs, rise, z, 0.8, BONE, segs)
        for side in (-1, 1):
            parts.append(cyl(1.7, 1.0, [side * hs, 0.5, z], 'dead_bark'))
            legs.append((side * hs, z))
        # dark membrane folded between this rib and the next one back
        if z < 12:
            z2 = z + 4
            s2 = 1 - 0.22 * (abs(z2) / 12) ** 2
            sm = (s + s2) / 2
            for k in list(range(2, 4)) + list(range(6, 8)):
                t0, t1 = math.pi * k / segs, math.pi * (k + 1) / segs
                p0 = (13 * sm * math.cos(t0) * 0.98, 15 * sm * math.sin(t0) - 0.15)
                p1 = (13 * sm * math.cos(t1) * 0.98, 15 * sm * math.sin(t1) - 0.15)
                parts.append(bar(p0, p1, 0.14, MEMBRANE, z + 2, 4.3))
    # the spine runs over the apexes, a vertebra on every rib
    for z0, z1 in zip(zs, zs[1:]):
        parts.append(bar_zy((z0, apex[z0] + 0.5), (z1, apex[z1] + 0.5), 1.0, BONE))
    for z in zs:
        parts.append(cyl(1.5, 0.7, [0, apex[z] + 1.1, z], BONE))
    # cold lamps hung on chains from the spine between the ribs
    for z0, z1 in [(-4, 0), (0, 4), (4, 8), (-8, -4)]:
        zc, yc = (z0 + z1) / 2, (apex[z0] + apex[z1]) / 2
        parts.append(cyl(0.09, 3.2, [0, yc - 1.6, zc], 'blackened_metal'))
        parts.append(cyl(0.55, 0.7, [0, yc - 3.55, zc], EYE))
    # one cold eye at the crest of the front rib, looking out
    parts.append(part('ring', [3.2, 0.32, 3.2], [0, apex[12] - 2.2, 12.5], EYE, [90, 0, 0]))
    parts.append(cyl(0.9, 0.9, [0, apex[12] - 2.2, 12.4], EYE, rot=[90, 0, 0]))
    h = max(apex.values()) + 1.5
    return piece('Wing canopy of the Innermost Village', F, 'landmark', 30, 26, h, parts,
                 collider='legs', legs=legs, leg_size=1.4)


def fold_shrine():
    parts = [
        box([1.0, 0.3, 1.0], [0, 0.15, 0], STONE),
        cyl(0.3, 2.7, [0, 1.65, 0], 'dead_bark'),
        part('cylx', [1.6, 0.14, 0.14], [0, 3.02, 0.05], BONE),
        box([0.72, 1.55, 0.07], [-0.36, 2.2, 0.16], MEMBRANE, [0, -32, -6]),
        box([0.72, 1.55, 0.07], [0.36, 2.2, 0.16], MEMBRANE, [0, 32, 6]),
        part('ring', [0.34, 0.06, 0.34], [0, 2.25, 0.42], EYE, [90, 0, 0]),
        cyl(0.12, 0.12, [0, 2.25, 0.4], EYE, rot=[90, 0, 0]),
        box([0.5, 0.14, 0.34], [0, 0.37, 0.4], STONE),
        cyl(0.1, 0.14, [-0.12, 0.51, 0.42], CANDLE),
        cyl(0.1, 0.1, [0.14, 0.49, 0.38], CANDLE),
    ]
    return piece('Folded-wing shrine', F, 'prop', 1.6, 1.0, 3.2, parts)


def nursery_wall():
    parts = []
    for i in range(5):
        a = (i - 2) * 9
        x = 6.5 * math.sin(math.radians(a))
        z = 6.5 * (1 - math.cos(math.radians(a))) - 0.4
        parts.append(box([1.5, 1.8, 0.7], [x, 0.9, z], STONE, [0, -a, 0]))
        parts.append(box([1.6, 0.16, 0.82], [x, 1.88, z], BONE, [0, -a, 0]))
    # a ledge of small cold-lit niches, and the mortar trough
    parts.append(box([3.6, 0.12, 0.4], [0, 1.0, -0.88], STONE))
    for x in (-1.2, 0, 1.2):
        parts.append(cyl(0.12, 0.16, [x, 1.14, -0.88], CANDLE))
    parts.append(box([1.2, 0.45, 0.6], [2.2, 0.23, -1.3], 'ash_dirt'))
    parts.append(box([0.5, 0.3, 0.4], [-2.4, 0.15, -1.2], STONE))
    return piece('Nursery wall', F, 'workplace', 7.2, 2.2, 2.0, parts)


def limb_rack():
    parts = [
        cyl(0.22, 2.5, [-1.8, 1.25, 0], TIMBER),
        cyl(0.22, 2.5, [1.8, 1.25, 0], TIMBER),
        part('cylx', [3.9, 0.18, 0.18], [0, 2.4, 0], TIMBER),
        box([3.0, 0.5, 0.7], [0, 0.25, 0.1], 'rotting_wood'),
    ]
    for i, x in enumerate([-1.3, -0.85, -0.4, 0.05, 0.5, 0.95, 1.4]):
        ln = 0.9 + 0.25 * ((i * 7) % 3)
        parts.append(cyl(0.16, ln, [x, 2.31 - ln / 2, 0], BONE))
    return piece('Spare-limb rack', F, 'workplace', 4.0, 1.0, 2.5, parts,
                 collider='legs', legs=[(-1.8, 0), (1.8, 0)], leg_size=0.5)


def reed_press():
    parts = [box([2.0, 0.35, 1.2], [0, 0.18, 0], 'rotting_wood')]
    for x in (-0.85, 0.85):
        parts.append(cyl(0.18, 1.9, [x, 0.95, 0], 'rotting_wood'))
    parts.append(box([2.0, 0.22, 0.4], [0, 1.82, 0], 'rotting_wood'))
    parts.append(cyl(0.12, 0.9, [0, 1.3, 0], 'blackened_metal'))
    parts.append(box([1.2, 0.12, 0.9], [0, 0.82, 0], 'rotting_wood'))
    for i in range(5):
        parts.append(box([1.1, 0.05, 0.8], [0, 0.38 + i * 0.05 + 0.025, 0], 'linen_plaster'))
    for k, z in enumerate((-1.1, -0.85)):
        parts.append(part('cylx', [1.8, 0.24, 0.24], [0.3, 0.12 + 0.2 * k, z], 'thatch'))
    return piece('Reed-paper press', F, 'workplace', 2.0, 2.4, 1.95, parts)


def copy_desk():
    parts = [box([1.8, 0.1, 0.9], [0, 0.85, 0], 'rotting_wood')]
    for x in (-0.8, 0.8):
        for z in (-0.35, 0.35):
            parts.append(box([0.1, 0.8, 0.1], [x, 0.4, z], 'rotting_wood'))
    parts.append(box([0.6, 0.05, 0.42], [-0.2, 0.92, 0.05], 'linen_plaster'))
    parts.append(box([0.32, 0.18, 0.24], [0.5, 0.99, -0.15], 'linen_plaster'))
    parts.append(cyl(0.06, 1.15, [0.75, 1.47, -0.3], 'blackened_metal'))
    parts.append(cyl(0.26, 0.32, [0.75, 2.2, -0.3], EYE))
    parts.append(box([0.4, 0.45, 0.4], [0, 0.23, 0.75], 'rotting_wood'))
    return piece('Treaty-copying desk', F, 'workplace', 1.8, 1.6, 2.4, parts)


def night_post():
    parts = [
        box([0.6, 0.25, 0.6], [0, 0.13, 0], STONE),
        cyl(0.22, 3.3, [0, 1.9, 0], 'dead_bark'),
        part('cylx', [0.9, 0.12, 0.12], [0, 3.35, 0], BONE),
        cyl(0.05, 0.35, [0.38, 3.12, 0], 'blackened_metal'),
        box([0.3, 0.42, 0.3], [0.38, 2.75, 0], 'blackened_metal'),
        box([0.2, 0.28, 0.32], [0.38, 2.75, 0], EYE),
    ]
    return piece('Night-escort post', F, 'prop', 0.9, 0.6, 3.45, parts)


if __name__ == '__main__':
    path = write_kit('body-architecture',
        'Modular pieces for the Princes of the Living Dark (Innermost Village). Same frame and shapes as '
        'data/kits/steampunk.json: x along width w, y up from the settled base, z along depth d (front = +z). '
        'Generated by tools/kitgen/body_architecture.py. cold_seam and ember_seam parts glow. The same records '
        'drive the browser engine, the Blender script and the SlipCurve Digital Twin scene.',
        {'wing_canopy': wing_canopy(), 'fold_shrine': fold_shrine(), 'nursery_wall': nursery_wall(),
         'limb_rack': limb_rack(), 'reed_press': reed_press(), 'copy_desk': copy_desk(),
         'night_post': night_post()})
    print(path)

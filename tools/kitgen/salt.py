"""Salt kit: the Keepers of the White Wells (white_wells), White Wells.

White stones stand for a mouthful of water. Every keeper carries a
pouch of them to buy back the thirst of a traveller who dies on the
road. The landmark is the cistern court: a banded well head under a
rusting wind pump, the ration dispensary beside it and the white-stone
ledger heaped at its foot. The repeated sign is the thirst cairn, a
heap of white stones with a tin ration cup set on top. Each catalog
person has a workplace, and the pan's creatures keep to salt hollows
and dry wells.

Run: python3 tools/kitgen/salt.py
"""
import math
from kitgen import box, cyl, part, piece, write_kit

F = 'white_wells'
STONE, SALT, WOOD, IRON, TIN = 'ruined_stone', 'salt_white_stone', 'rotting_wood', 'rust_streak_iron', 'tarnished_brass'
CANDLE, COLD = 'ember_seam', 'cold_seam'


def posts(xs, zs, h, dia=0.16, surface=WOOD):
    return [cyl(dia, h, [x, h / 2, z], surface) for x in xs for z in zs]


def bench(w, d, h, x=0.0, z=0.0, surface=WOOD):
    ps = [box([w, 0.1, d], [x, h, z], surface)]
    ps += posts((x - w / 2 + 0.1, x + w / 2 - 0.1), (z - d / 2 + 0.1, z + d / 2 - 0.1), h - 0.05, 0.08, surface)
    return ps


def stones(cx, cz, r, n, y=0.0, seed=1):
    out = []
    for i in range(n):
        a = i * 2.399 + seed
        d = r * math.sqrt((i + 0.5) / n)
        out.append(cyl(0.28, 0.2, [cx + d * math.cos(a), y + 0.1, cz + d * math.sin(a)], SALT))
    return out


def cistern_court():
    parts = [box([14, 0.4, 14], [0, 0.2, 0], STONE)]
    # the well head: a stone drum banded with iron, a grating over the dark
    parts.append(cyl(3.6, 1.1, [0, 0.95, 0], STONE))
    for y in (0.7, 1.35):
        parts.append(part('ring', [3.75, 0.12, 3.75], [0, y, 0], IRON))
    parts.append(cyl(3.0, 0.06, [0, 1.52, 0], 'blackened_metal'))
    # the wind pump over it: lattice legs, a platform and a vane wheel
    for x in (-1.9, 1.9):
        for z in (-1.9, 1.9):
            parts.append(box([0.22, 11.0, 0.22], [x * (1 - 0.0), 5.9, z], IRON))
    for y in (4.0, 8.0):
        parts.append(box([4.1, 0.2, 4.1], [0, y, 0], IRON))
    parts.append(box([1.2, 1.0, 1.2], [0, 11.9, 0], IRON))
    parts.append(part('ring', [4.4, 0.18, 4.4], [0, 12.6, 0.8], IRON, [90, 0, 0]))
    for k in range(8):
        a = k * 22.5
        parts.append(box([4.2, 0.08, 0.3], [0, 12.6, 0.82], 'roof_tin', [0, 0, a]))
    parts.append(box([0.12, 0.12, 2.8], [0, 12.0, -1.6], IRON))
    parts.append(box([0.06, 1.0, 1.4], [0, 12.0, -2.9], 'roof_tin'))
    parts.append(cyl(0.18, 10.0, [0, 6.4, 0], IRON))
    # the ration dispensary booth, a cup on every hook, a cold lamp lit
    parts.append(box([3.2, 2.6, 2.0], [4.8, 1.7, -3.6], 'dilapidated_plaster'))
    parts.append(box([3.6, 0.15, 2.4], [4.8, 3.08, -3.6], 'roof_tin', [-6, 0, 0]))
    parts.append(box([2.4, 0.12, 0.5], [4.8, 1.5, -2.45], WOOD))
    for x in (3.9, 4.4, 4.9, 5.4):
        parts.append(cyl(0.16, 0.14, [x, 1.63, -2.4], TIN))
    parts.append(box([0.3, 0.4, 0.3], [6.2, 2.5, -2.45], IRON))
    parts.append(box([0.2, 0.28, 0.32], [6.2, 2.5, -2.45], COLD))
    # the white-stone ledger heaped against the well head
    parts += stones(-3.2, 3.2, 1.6, 36, 0.4, 2)
    parts += stones(-3.2, 3.2, 0.9, 12, 0.6, 5)
    return piece('Cistern court of the White Wells', F, 'landmark', 14, 14, 13.4, parts)


def thirst_cairn():
    parts = stones(0, 0, 0.55, 12, 0.0, 1) + stones(0, 0, 0.35, 6, 0.2, 3) + stones(0, 0, 0.12, 2, 0.4, 7)
    parts.append(cyl(0.18, 0.16, [0, 0.68, 0], TIN))
    parts.append(cyl(0.08, 0.2, [0.4, 0.3, 0.35], CANDLE))
    parts.append(box([0.4, 0.2, 0.4], [0.4, 0.1, 0.35], STONE))
    return piece('Thirst cairn', F, 'prop', 1.3, 1.3, 0.8, parts)


def brine_bench():
    parts = bench(1.8, 0.6, 0.8)
    for x in (-0.6, -0.2, 0.2, 0.6):
        parts.append(cyl(0.18, 0.3, [x, 1.0, 0], 'blackened_metal'))
    parts.append(cyl(0.6, 0.6, [1.4, 0.3, 0.3], IRON))
    return piece('Brine sampling bench', F, 'workplace', 2.2, 1.0, 1.2, parts)


def shoe_last():
    parts = bench(1.4, 0.6, 0.7)
    for x in (-0.3, 0.3):
        parts.append(box([0.12, 0.08, 0.3], [x, 0.79, 0], SALT))
    parts.append(box([0.5, 0.45, 0.5], [0, 0.23, 0.7], WOOD))
    parts += stones(1.2, 0.3, 0.4, 6, 0.0, 4)
    return piece('Salt shoe last', F, 'workplace', 1.9, 1.3, 0.85, parts)


def shade_canopy():
    parts = posts((-1.6, 1.6), (-1.2, 1.2), 2.4, 0.12)
    parts.append(box([3.6, 0.04, 2.8], [0, 2.42, 0], 'linen_plaster', [3, 0, 0]))
    parts.append(box([1.2, 0.45, 0.5], [0, 0.23, 0], WOOD))
    return piece('Shade seller\'s canopy', F, 'workplace', 3.6, 2.8, 2.5, parts,
                 collider='legs', legs=[(-1.6, -1.2), (1.6, -1.2), (-1.6, 1.2), (1.6, 1.2)], leg_size=0.3)


def diary_stool():
    parts = [box([0.45, 0.45, 0.45], [0, 0.23, 0], WOOD), cyl(0.06, 1.4, [0.6, 0.7, 0], IRON),
             box([0.5, 0.6, 0.04], [0.6, 1.55, 0.04], 'linen_plaster'),
             box([0.3, 0.02, 0.02], [0.6, 1.65, 0.07], 'gold_trim_wood')]
    return piece('Mirage diarist\'s stool', F, 'workplace', 1.0, 0.5, 1.85, parts)


def dew_net():
    parts = posts((-1.3, 1.3), (0,), 2.2, 0.1)
    parts.append(part('cylx', [2.8, 0.06, 0.06], [0, 2.17, 0], IRON))
    parts.append(box([2.4, 1.6, 0.02], [0, 1.35, 0], 'cable_bundle'))
    parts.append(box([2.4, 0.12, 0.4], [0, 0.06, 0.2], IRON))
    parts.append(cyl(0.3, 0.3, [1.6, 0.15, 0.2], TIN))
    return piece('Dew trap', F, 'workplace', 2.8, 0.6, 2.2, parts)


def salt_slab():
    parts = []
    for k in range(4):
        parts.append(box([1.4 - k * 0.15, 0.2, 0.8], [0, 0.1 + k * 0.2, 0], SALT, [0, k * 6, 0]))
    parts.append(box([1.2, 0.2, 0.7], [1.5, 0.1, 0.2], SALT, [0, 20, 0]))
    return piece('Salt slab stack', F, 'workplace', 2.4, 1.0, 0.8, parts)


def well_lip():
    parts = []
    for k in range(7):
        a = math.pi * (0.1 + 0.8 * k / 6)
        parts.append(box([0.7, 0.6, 0.45], [1.5 * math.cos(a), 0.3, 1.5 * math.sin(a) - 0.7], STONE, [0, -math.degrees(a) + 90, 0]))
    parts.append(box([0.8, 0.3, 0.6], [0, 0.15, -1.6], 'ash_dirt'))
    parts.append(box([0.3, 0.05, 0.2], [0.4, 0.33, -1.6], IRON))
    return piece('Well lip under repair', F, 'workplace', 3.4, 2.4, 0.6, parts)


def graft_bed():
    parts = [box([2.2, 0.3, 1.0], [0, 0.15, 0], 'sand')]
    for k, x in enumerate((-0.7, 0.0, 0.7)):
        h = 0.9 + 0.3 * k
        parts.append(cyl(0.3, h, [x, 0.3 + h / 2, 0], 'moss_timber'))
        parts.append(cyl(0.18, 0.4, [x + 0.22, 0.6 + h * 0.5, 0], 'moss_timber', rot=[0, 0, -40]))
    return piece('Cactus graft bed', F, 'workplace', 2.2, 1.0, 1.7, parts)


def sun_clock():
    parts = [cyl(1.6, 0.3, [0, 0.15, 0], STONE)]
    for k in range(12):
        a = k / 12 * math.tau
        parts.append(box([0.1, 0.04, 0.3], [0.62 * math.cos(a), 0.32, 0.62 * math.sin(a)], IRON, [0, -math.degrees(a), 0]))
    parts.append(box([0.06, 0.9, 0.7], [0, 0.6, 0], IRON, [0, 0, 0]))
    return piece('Sun-clock', F, 'workplace', 1.6, 1.6, 1.05, parts)


def night_lamp():
    parts = [cyl(0.18, 3.0, [0, 1.5, 0], 'dead_bark'), part('cylx', [0.9, 0.08, 0.08], [0.3, 2.9, 0], IRON),
             cyl(0.04, 0.35, [0.65, 2.68, 0], IRON), box([0.28, 0.38, 0.28], [0.65, 2.32, 0], IRON),
             box([0.18, 0.26, 0.3], [0.65, 2.32, 0], CANDLE), box([0.6, 0.3, 0.6], [0, 0.15, 0], STONE)]
    parts.append(part('ring', [0.8, 0.12, 0.8], [-0.4, 0.06, 0.4], 'cable_bundle'))
    return piece('Night-road lamp post', F, 'workplace', 1.2, 0.8, 3.0, parts)


def salt_hollow():
    parts = []
    for k in range(12):
        a = k / 12 * math.tau
        parts.append(box([1.2, 0.5 + 0.2 * (k % 3), 0.5], [2.4 * math.cos(a), 0.3, 2.4 * math.sin(a)], SALT, [0, -math.degrees(a) + 90, 0]))
    parts.append(cyl(3.6, 0.05, [0, 0.03, 0], 'ash_dirt'))
    parts.append(cyl(0.3, 0.3, [0.5, 0.15, -0.4], STONE))
    return piece('Salt crust hollow', 'salt_kind', 'lair', 5.6, 5.6, 0.9, parts)


def dry_well():
    parts = [cyl(3.0, 0.9, [0, 0.45, 0], STONE), cyl(2.4, 0.06, [0, 0.92, 0], 'blackened_metal'),
             cyl(0.9, 0.04, [0.3, 0.96, 0.2], COLD)]
    for x in (-1.2, 1.2):
        parts.append(box([0.25, 2.6, 0.25], [x, 1.3, 0], 'dead_bark'))
    parts.append(part('cylx', [2.7, 0.15, 0.15], [0, 2.55, 0], IRON))
    return piece('Dry well', 'salt_kind', 'lair', 3.0, 3.0, 2.6, parts)


if __name__ == '__main__':
    print(write_kit('salt',
        'Modular pieces for the Keepers of the White Wells (White Wells). Same frame and shapes as '
        'data/kits/steampunk.json: x along width w, y up from the settled base, z along depth d (front = +z). '
        'Generated by tools/kitgen/salt.py. cold_seam and ember_seam parts glow. The same records drive the '
        'browser engine, the Blender script and the SlipCurve Digital Twin scene.',
        {'cistern_court': cistern_court(), 'thirst_cairn': thirst_cairn(), 'brine_bench': brine_bench(),
         'shoe_last': shoe_last(), 'shade_canopy': shade_canopy(), 'diary_stool': diary_stool(), 'dew_net': dew_net(),
         'salt_slab': salt_slab(), 'well_lip': well_lip(), 'graft_bed': graft_bed(), 'sun_clock': sun_clock(),
         'night_lamp': night_lamp(), 'salt_hollow': salt_hollow(), 'dry_well': dry_well()}))

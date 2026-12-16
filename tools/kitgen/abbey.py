"""Abbey kit: the Abbey of the Last Clause (exact_word), Hollow Abbey.

The monks copy the binding sentence on the insides of shutters, so a
reader must close out the sun to finish it. This is an abbey of the
mill age: brick, iron and a paper mill's stack, not a storybook cloister.
The landmark is the rain chapel, a roofless brick nave under bare iron
trusses where the rain falls inside onto a cistern, its windows shut
and lettered. The repeated sign is the shuttered sentence, a pair of
closed shutters on a frame with the clause written inside. Each catalog
person has a workplace, and the abbey's creatures keep to paper heaps
and the crypt vents.

Run: python3 tools/kitgen/abbey.py
"""
from kitgen import box, cyl, part, piece, write_kit

F = 'exact_word'
BRICK, STONE, WOOD, IRON, GOLD = 'brick', 'ruined_stone', 'rotting_wood', 'rust_streak_iron', 'gold_trim_wood'
PAPER, CANDLE, COLD = 'linen_plaster', 'ember_seam', 'cold_seam'


def posts(xs, zs, h, dia=0.16, surface=WOOD):
    return [cyl(dia, h, [x, h / 2, z], surface) for x in xs for z in zs]


def bench(w, d, h, x=0.0, z=0.0, surface=WOOD):
    ps = [box([w, 0.1, d], [x, h, z], surface)]
    ps += posts((x - w / 2 + 0.1, x + w / 2 - 0.1), (z - d / 2 + 0.1, z + d / 2 - 0.1), h - 0.05, 0.08, surface)
    return ps


def lettering(x0, x1, y0, rows, z, step=0.14, rot=None):
    return [box([x1 - x0, 0.03, 0.02], [(x0 + x1) / 2, y0 - r * step, z], GOLD, rot) for r in range(rows)]


def rain_chapel():
    parts = [box([12, 0.5, 22], [0, 0.25, 0], STONE)]
    # brick nave walls, roofless, buttressed, shutters closed on every bay
    for side in (-1, 1):
        parts.append(box([0.8, 8.0, 20], [side * 5.6, 4.5, 0], BRICK))
        for z in (-7.5, -2.5, 2.5, 7.5):
            parts.append(box([1.2, 5.5, 1.0], [side * 6.4, 3.25, z + 2.5 if z < 7.5 else z - 2.5], BRICK))
            parts.append(box([0.12, 3.0, 1.8], [side * 5.14, 5.2, z], WOOD))
            for r in range(9):
                parts.append(box([0.02, 0.03, 1.4], [side * 5.06, 6.4 - r * 0.28, z], GOLD))
    parts.append(box([12, 11.5, 0.8], [0, 6.25, -10.6], BRICK))
    parts.append(part('ring', [4.0, 0.4, 4.0], [0, 8.6, -10.15], STONE, [90, 0, 0]))
    parts.append(box([3.2, 3.2, 0.1], [0, 8.6, -10.15], WOOD))
    for r in range(10):
        parts.append(box([2.6, 0.03, 0.02], [0, 9.8 - r * 0.26, -10.08], GOLD))
    parts.append(box([12, 3.0, 0.8], [0, 7.0, 10.6], BRICK))
    parts.append(box([3.0, 4.6, 0.9], [0, 2.8, 10.6], 'blackened_metal'))
    # bare iron trusses over the nave where the roof used to be
    for z in (-7, -2, 3, 8):
        parts.append(box([5.9, 0.3, 0.3], [-2.75, 9.6, z], IRON, [0, 0, 20]))
        parts.append(box([5.9, 0.3, 0.3], [2.75, 9.6, z], IRON, [0, 0, -20]))
        parts.append(box([11.2, 0.25, 0.25], [0, 8.6, z], IRON))
    # the cistern the rain falls into, and the lectern facing the far window
    parts.append(cyl(4.4, 0.8, [0, 0.9, 1.0], STONE))
    parts.append(cyl(3.8, 0.05, [0, 1.28, 1.0], 'blackened_metal'))
    parts.append(box([0.6, 1.2, 0.6], [0, 1.1, -6.5], WOOD))
    parts.append(box([0.9, 0.08, 0.7], [0, 1.75, -6.5], WOOD, [-18, 0, 0]))
    parts.append(cyl(0.12, 0.3, [0.5, 1.85, -6.5], CANDLE))
    return piece('Rain chapel of the Last Clause', F, 'landmark', 14.4, 22, 11.0, parts)


def shuttered_sentence():
    parts = posts((-0.75, 0.75), (0,), 2.4, 0.14, 'dead_bark')
    parts.append(part('cylx', [1.7, 0.1, 0.1], [0, 2.35, 0], IRON))
    parts.append(box([0.7, 1.4, 0.06], [-0.36, 1.55, 0.08], WOOD))
    parts.append(box([0.7, 1.4, 0.06], [0.36, 1.55, 0.08], WOOD))
    for r in range(6):
        parts.append(box([1.3, 0.025, 0.02], [0, 2.05 - r * 0.2, 0.12], GOLD))
    parts.append(box([0.5, 0.14, 0.3], [0, 0.8, 0.2], STONE))
    parts.append(cyl(0.1, 0.2, [0.1, 0.97, 0.2], CANDLE))
    parts.append(box([0.6, 0.5, 0.6], [0, 0.25, 0], STONE))
    return piece('Shuttered sentence', F, 'prop', 1.7, 0.6, 2.45, parts)


def page_rack():
    parts = posts((-1.1, 1.1), (0,), 2.0)
    for y in (1.3, 1.6, 1.9):
        parts.append(part('cylx', [2.4, 0.04, 0.04], [0, y, 0], IRON))
        for x in (-0.7, -0.2, 0.3, 0.8):
            parts.append(box([0.42, 0.26, 0.01], [x, y - 0.13, 0], PAPER))
    return piece('Page drying rack', F, 'workplace', 2.4, 0.4, 2.0, parts)


def candle_box():
    parts = bench(1.4, 0.6, 0.8)
    parts.append(box([0.9, 0.3, 0.45], [0, 1.0, 0], WOOD))
    for x in (-0.3, -0.1, 0.1, 0.3):
        parts.append(cyl(0.06, 0.12, [x, 1.21, 0], 'salt_white_stone'))
    parts.append(cyl(0.4, 0.4, [1.0, 0.2, 0.2], 'tarnished_brass'))
    return piece('Candle-end box', F, 'workplace', 1.8, 0.8, 1.3, parts)


def organ_pipes():
    parts = [box([2.6, 0.6, 1.0], [0, 0.3, 0], WOOD)]
    for i in range(9):
        h = 1.2 + 1.8 * (1 - abs(i - 4) / 4)
        parts.append(cyl(0.2, h, [-1.1 + i * 0.275, 0.6 + h / 2, 0], 'tarnished_brass'))
    parts.append(box([0.6, 0.9, 0.5], [1.6, 0.45, 0.6], WOOD))
    return piece('Organ pipe stand', F, 'workplace', 3.2, 1.2, 3.4, parts)


def herb_bed():
    parts = [box([2.4, 0.35, 0.12], [0, 0.18, z], BRICK) for z in (-0.6, 0.6)]
    parts += [box([0.12, 0.35, 1.3], [x, 0.18, 0], BRICK) for x in (-1.2, 1.2)]
    parts.append(box([2.3, 0.3, 1.1], [0, 0.15, 0], 'mud'))
    for x in (-0.8, -0.2, 0.4, 0.9):
        parts.append(cyl(0.3, 0.5, [x, 0.55, 0.1 * (x > 0) - 0.1], 'moss_timber'))
    return piece('Courtyard herb bed', F, 'workplace', 2.5, 1.3, 0.8, parts)


def joiner_bench():
    parts = bench(2.2, 0.7, 0.85)
    parts.append(box([1.6, 0.4, 0.3], [0.2, 1.1, 0], WOOD))
    parts.append(box([0.3, 0.08, 0.06], [-0.8, 0.94, 0.2], IRON))
    parts.append(box([1.8, 0.45, 0.35], [0, 0.23, 0.9], WOOD))
    return piece('Bench joiner\'s bench', F, 'workplace', 2.2, 1.4, 1.3, parts)


def slate_sort():
    parts = []
    for x in (-0.9, 0.0, 0.9):
        for k in range(5):
            parts.append(box([0.7, 0.06, 0.45], [x, 0.03 + k * 0.06, 0], 'violet_dark_stone'))
    parts.append(box([0.5, 0.06, 0.35], [0.4, 0.03, 0.7], 'violet_dark_stone', [0, 30, 0]))
    return piece('Roof slate sort', F, 'workplace', 2.6, 1.0, 0.33, parts)


def darn_frame():
    parts = posts((-1.1, 1.1), (0,), 2.3)
    parts.append(part('cylx', [2.4, 0.08, 0.08], [0, 2.25, 0], WOOD))
    parts.append(box([2.0, 1.7, 0.03], [0, 1.36, 0], 'dilapidated_plaster'))
    parts.append(box([0.6, 0.45, 0.6], [0, 0.23, 0.8], WOOD))
    return piece('Curtain darning frame', F, 'workplace', 2.4, 1.2, 2.3, parts)


def illuminator_desk():
    parts = bench(1.6, 0.8, 0.85)
    parts.append(box([0.9, 0.06, 0.6], [0, 0.98, 0], WOOD, [-15, 0, 0]))
    parts.append(box([0.7, 0.01, 0.5], [0, 1.02, 0.01], PAPER, [-15, 0, 0]))
    parts += [box([0.5, 0.02, 0.01], [0, 1.08 - r * 0.07, 0.06 + r * 0.02], GOLD, [-15, 0, 0]) for r in range(4)]
    parts.append(cyl(0.06, 1.1, [0.7, 1.45, -0.3], IRON))
    parts.append(cyl(0.26, 0.3, [0.7, 2.13, -0.3], CANDLE))
    return piece('Map illuminator\'s desk', F, 'workplace', 1.6, 0.8, 2.3, parts)


def bell_rope_frame():
    parts = posts((-1.0, 1.0), (0,), 3.6, 0.22, 'dead_bark')
    parts.append(part('cylx', [2.4, 0.2, 0.2], [0, 3.55, 0], IRON))
    for x in (-0.5, 0.0, 0.5):
        parts.append(cyl(0.05, 2.6, [x, 2.15, 0], 'cable_bundle'))
        parts.append(cyl(0.12, 0.35, [x, 1.2, 0], 'thatch'))
    parts.append(box([0.8, 0.5, 0.8], [1.6, 0.25, 0.4], IRON))
    return piece('Bell-rope test frame', F, 'workplace', 2.4, 1.2, 3.7, parts,
                 collider='legs', legs=[(-1.0, 0), (1.0, 0)], leg_size=0.4)


def name_slab():
    parts = [box([1.8, 0.9, 0.35], [0, 0.45, 0], STONE)]
    for r in range(5):
        parts.append(box([1.2, 0.03, 0.02], [0, 0.78 - r * 0.12, 0.18], GOLD))
    parts.append(box([0.5, 0.4, 0.4], [1.3, 0.2, 0.4], STONE))
    parts.append(box([0.06, 0.25, 0.06], [1.3, 0.53, 0.4], IRON))
    return piece('Name restorer\'s slab', F, 'workplace', 2.2, 1.0, 0.9, parts)


def folio_heap():
    parts = [part('dome', [4.4, 1.4, 3.6], [0, 0, 0], PAPER)]
    for k, (x, z) in enumerate(((-1.4, 1.0), (1.3, 0.6), (0.2, -1.2), (-0.4, 0.2))):
        parts.append(box([0.9, 0.06, 0.7], [x, 0.9 + 0.12 * k, z], PAPER, [0, 20 * k, 6]))
    parts.append(box([1.2, 0.8, 0.9], [1.7, 0.4, -1.2], WOOD))
    return piece('Folio heap', 'abbey_kind', 'lair', 4.4, 3.6, 1.5, parts)


def crypt_vent():
    parts = [box([3.6, 0.5, 3.6], [0, 0.25, 0], STONE), box([2.4, 0.08, 2.4], [0, 0.54, 0], IRON)]
    parts.append(box([2.2, 0.03, 2.2], [0, 0.49, 0], COLD))
    for x in (-1.6, 1.6):
        parts.append(box([0.4, 1.3, 0.4], [x, 1.15, -1.6], STONE))
    return piece('Crypt vent', 'abbey_kind', 'lair', 3.6, 3.6, 1.8, parts)


if __name__ == '__main__':
    print(write_kit('abbey',
        'Modular pieces for the Abbey of the Last Clause (Hollow Abbey). Same frame and shapes as '
        'data/kits/steampunk.json: x along width w, y up from the settled base, z along depth d (front = +z). '
        'Generated by tools/kitgen/abbey.py. cold_seam and ember_seam parts glow. The same records drive the '
        'browser engine, the Blender script and the SlipCurve Digital Twin scene.',
        {'rain_chapel': rain_chapel(), 'shuttered_sentence': shuttered_sentence(), 'page_rack': page_rack(),
         'candle_box': candle_box(), 'organ_pipes': organ_pipes(), 'herb_bed': herb_bed(),
         'joiner_bench': joiner_bench(), 'slate_sort': slate_sort(), 'darn_frame': darn_frame(),
         'illuminator_desk': illuminator_desk(), 'bell_rope_frame': bell_rope_frame(), 'name_slab': name_slab(),
         'folio_heap': folio_heap(), 'crypt_vent': crypt_vent()}))

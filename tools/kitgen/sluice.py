"""Sluice kit: the Lock Brethren (lock_brethren), Sluice Chapel.

The Brethren open the chapel sluices by singing down iron pipes, and each
gate takes a different note. The landmark is the sluice chapel: a wet
stone chapel standing over a lock chamber, its two timber mitre gates
closed across the water in front, a stack of iron singing pipes rising
through the roof with their bell mouths turned out over the lock. The
repeated sign is the singing pipe on its footing. The work is
precenting, hinge oiling, water-clock minding, lamp diving and reading
under water.

Run: python3 tools/kitgen/sluice.py
"""
from kitgen import bar, box, cyl, part, piece, write_kit

F = 'lock_brethren'
STONE, MOSS, PLATE, IRON = 'ruined_stone', 'moss_stone', 'riveted_plate', 'rust_streak_iron'
PIPE, WOOD, BEAM, BRASS = 'rusted_pipe', 'moss_timber', 'timber_beam', 'tarnished_brass'
WATER, LAMP = 'cold_seam', 'ember_seam'


def singing_pipe_parts(x, base_y, z, h, dia):
    """A standing iron pipe with a flared mouth and a valve wheel low down."""
    return [cyl(dia, h, [x, base_y + h / 2, z], PIPE),
            part('cone', [dia * 2.6, dia * 1.4, dia * 2.6], [x, base_y + h + dia * 0.6, z], IRON, [180, 0, 0]),
            part('ring', [dia * 2.0, dia * 0.3, dia * 2.0], [x, base_y + 1.1, z + dia * 0.6], IRON, [90, 0, 0])]


def mitre_gates(cx, z, span, h, base_y):
    """Two timber lock gates meeting in a shallow V, balance beams laid back."""
    half = span / 2
    parts = []
    for side in (-1, 1):
        parts.append(box([half + 0.3, h, 0.5], [cx + side * half / 2, base_y + h / 2, z], WOOD, [0, side * 8, 0]))
        parts.append(box([0.4, 0.4, 4.0], [cx + side * (half - 0.2), base_y + h + 0.2, z - 2.0], BEAM))
        parts.append(box([0.6, 0.12, 0.6], [cx + side * (half - 0.2), base_y + h + 0.46, z - 3.6], IRON))
    return parts


def sluice_chapel():
    parts = [box([14.0, 0.4, 18.0], [0, 0.2, 0], STONE)]
    # the lock chamber: two walls with the water between them in front
    parts.append(box([1.6, 2.4, 6.0], [-4.2, 1.6, 4.8], MOSS))
    parts.append(box([1.6, 2.4, 6.0], [4.2, 1.6, 4.8], MOSS))
    parts.append(box([6.8, 0.1, 6.0], [0, 0.45, 4.8], WATER))
    parts += mitre_gates(0, 7.2, 6.8, 2.2, 0.4)
    # the chapel over the head of the lock
    parts.append(box([12.0, 8.0, 10.0], [0, 4.4, -3.2], STONE))
    parts.append(box([12.6, 0.6, 10.6], [0, 8.7, -3.2], MOSS))
    for k, w in enumerate((10.0, 7.6, 5.2)):
        parts.append(box([w, 0.9, 10.4], [0, 9.45 + k * 0.9, -3.2], PLATE))
    parts.append(box([1.4, 3.2, 0.3], [0, 2.0, 1.9], WOOD))
    parts += [box([1.0, 2.2, 0.2], [x, 5.0, 1.85], 'blackened_metal') for x in (-3.6, 3.6)]
    # the stack of singing pipes through the roof, tallest in the middle
    for x, h, dia in ((-1.8, 6.0, 0.5), (-0.9, 7.0, 0.6), (0.0, 8.0, 0.7), (0.9, 7.0, 0.6), (1.8, 6.0, 0.5)):
        parts += singing_pipe_parts(x, 11.7, -0.2, h, dia)
    # a lamp at the gate and the drowned-name bell over the door
    parts.append(cyl(0.2, 5.6, [4.2, 3.2, 7.4], IRON))
    parts.append(box([0.4, 0.5, 0.4], [4.2, 6.25, 7.4], LAMP))
    parts.append(part('bell', [1.0, 1.0, 1.0], [0, 7.2, 2.4], BRASS))
    parts.append(box([0.2, 0.6, 0.8], [0, 7.95, 2.1], IRON))
    return piece('Sluice chapel of the Lock Brethren', F, 'landmark', 14.0, 18.0, 20.5, parts)


def singing_pipe():
    parts = [box([1.0, 0.6, 1.0], [0, 0.3, 0], STONE)] + singing_pipe_parts(0, 0.6, 0, 2.4, 0.34)
    return piece('Singing pipe', F, 'prop', 1.0, 1.0, 3.5, parts)


def lock_gate():
    parts = [box([1.2, 1.6, 4.0], [x, 0.8, 0], MOSS) for x in (-2.6, 2.6)]
    parts.append(box([4.0, 0.08, 4.0], [0, 0.04, 0], WATER))
    parts += mitre_gates(0, 1.0, 4.0, 1.6, 0.08)
    return piece('Lock gate pair', F, 'prop', 6.4, 4.4, 2.3, parts)


def precentor_stand():
    parts = [box([1.6, 0.3, 1.6], [0, 0.15, 0], STONE), box([0.8, 1.1, 0.6], [0, 0.85, 0], IRON),
             box([1.0, 0.08, 0.7], [0, 1.44, 0.05], WOOD, [-15, 0, 0])]
    parts += singing_pipe_parts(-0.4, 0.3, -0.6, 2.6, 0.3)
    parts.append(part('cone', [0.5, 0.5, 0.5], [0.1, 1.62, -0.05], BRASS, [70, 0, 0]))
    return piece("Precentor's stand", F, 'workplace', 1.6, 1.6, 3.6, parts)


def hinge_oiling():
    parts = [box([1.4, 2.6, 1.0], [0, 1.3, 0], MOSS), cyl(0.5, 2.0, [0.9, 1.0, 0.0], IRON),
             box([0.6, 0.12, 0.6], [0.9, 2.06, 0.0], IRON),
             box([1.2, 0.7, 0.6], [-0.4, 0.35, 1.0], WOOD)]
    parts += [cyl(0.24, 0.32, [x, 0.86, 1.0], BRASS) for x in (-0.8, -0.4)]
    parts.append(cyl(0.18, 0.5, [0.0, 0.95, 1.0], IRON))
    return piece('Hinge-oiling post', F, 'workplace', 1.8, 1.6, 2.6, parts)


def water_clock():
    parts = [box([1.6, 0.4, 1.6], [0, 0.2, 0], STONE), box([1.2, 3.6, 1.2], [0, 2.2, 0], STONE),
             box([0.3, 2.8, 0.05], [0, 2.2, 0.62], WATER), box([0.5, 0.06, 0.1], [0, 1.6, 0.66], BRASS),
             part('ring', [0.9, 0.1, 0.9], [0, 3.4, 0.64], BRASS, [90, 0, 0]),
             cyl(0.16, 0.5, [0.0, 4.25, 0.0], PIPE), part('cone', [0.5, 0.3, 0.5], [0, 4.6, 0], IRON, [180, 0, 0])]
    return piece('Water clock', F, 'workplace', 1.6, 1.6, 4.8, parts)


def lamp_diving():
    parts = [box([2.0, 0.15, 1.2], [0, 0.075, 0], WOOD), box([0.5, 1.1, 0.5], [-0.5, 0.7, 0], WOOD),
             part('dome', [0.7, 0.7, 0.7], [-0.5, 1.25, 0], BRASS), cyl(0.5, 0.2, [-0.5, 1.35, 0.0], BRASS),
             part('ring', [1.0, 0.2, 1.0], [0.5, 0.25, 0.1], 'cable_bundle'),
             part('ring', [0.9, 0.2, 0.9], [0.5, 0.45, 0.1], 'cable_bundle'),
             box([0.4, 0.45, 0.4], [0.5, 0.375, -0.45], IRON), box([0.26, 0.3, 0.26], [0.5, 0.75, -0.45], LAMP)]
    parts += [bar((0.95, 0.15), (0.95, 2.4), 0.08, IRON, z=0.5), bar((0.95, 0.15), (0.95, 2.4), 0.08, IRON, z=-0.1)]
    parts += [box([0.08, 0.06, 0.7], [0.95, y, 0.2], IRON) for y in (0.6, 1.1, 1.6, 2.1)]
    return piece('Lamp-diving rig', F, 'workplace', 2.0, 1.2, 2.5, parts)


def reading_tank():
    parts = [box([2.8, 0.9, 2.0], [0, 0.45, 0], MOSS), box([2.4, 0.06, 1.6], [0, 0.88, 0], WATER),
             box([0.5, 1.2, 0.4], [0, 0.6, 1.25], WOOD), box([0.8, 0.08, 0.5], [0, 1.24, 1.25], WOOD, [-18, 0, 0]),
             cyl(0.1, 1.2, [1.2, 1.5, 0.8], IRON), box([0.28, 0.3, 0.28], [1.2, 2.25, 0.8], LAMP)]
    return piece('Reading tank', F, 'workplace', 2.8, 2.4, 2.4, parts)


if __name__ == '__main__':
    print(write_kit('sluice',
        'Modular pieces for the Lock Brethren (Sluice Chapel). Same frame and shapes as data/kits/steampunk.json: '
        'x along width w, y up from the settled base, z along depth d (front = +z). Generated by '
        'tools/kitgen/sluice.py. ember_seam and cold_seam parts glow. The same records drive the browser engine, '
        'the Blender script and the SlipCurve Digital Twin scene.',
        {'sluice_chapel': sluice_chapel(), 'singing_pipe': singing_pipe(), 'lock_gate': lock_gate(),
         'precentor_stand': precentor_stand(), 'hinge_oiling': hinge_oiling(), 'water_clock': water_clock(),
         'lamp_diving': lamp_diving(), 'reading_tank': reading_tank()}))

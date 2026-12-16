"""Light kit: Pale Measure, the Synod of the First Light (lucent_synod) and
the Assize of Weights (pale_assize).

The Synod keeps a sliver of dawn behind smoked glass and inspects the
barley pilgrims bring to see whether the seed will take. Its landmark is
the dawn furnace: a white stone nave fronted by tall panes of smoked
glass, the kept dawn showing as one warm slit through them, an
incomplete brass halo standing on the ridge with its gap turned to the
sky. The repeated sign is the broken halo on a plinth. The work is
furnace keeping, offering inspection, erasures, the consent registry and
finch tuning.

The Assize settles disputes with a brass balance that takes testimony in
one pan and the speaker's seal in the other. Its landmark is the weigh
house: a white court hall with a columned porch and a great balance
raised over the door, evidence boxes stacked against the side wall. The
repeated sign is the balance post. The work is bread judging, crumb
bailiffing, ounce making, yard examining and pint justice.

Run: python3 tools/kitgen/light.py
"""
import math

from kitgen import bar, box, cyl, part, piece, write_kit

SYNOD, ASSIZE = 'lucent_synod', 'pale_assize'
WHITE, WORN, PLASTER = 'salt_white_stone', 'worn_stone', 'dilapidated_plaster'
BRASS, BLACK, WOOD, CLOTH = 'tarnished_brass', 'blackened_metal', 'timber_planks', 'linen_plaster'
BARLEY, GROUND, GLOW = 'thatch', 'ash_dirt', 'ember_seam'


def half_halo(cx, foot_y, z, r, side, thick, surface, gap_deg=40, segs=7, depth=None):
    """One half of an incomplete halo standing in the x-y plane at depth z.

    It rises from a foot at the bottom of a circle of radius r centred at
    (cx, foot_y + r) and stops gap_deg/2 short of the top, so two halves
    leave a gap in the sky. side is -1 for the left half, +1 for the right.
    """
    cy = foot_y + r
    a0 = -math.pi / 2
    a1 = math.pi / 2 - math.radians(gap_deg / 2)
    pts = []
    for i in range(segs + 1):
        a = a0 + (a1 - a0) * i / segs
        pts.append((cx + side * r * math.cos(a), cy + r * math.sin(a)))
    return [bar(pts[i], pts[i + 1], thick, surface, z, depth) for i in range(segs)]


def balance(cx, base_y, z, h, beam, pan, surface=BRASS):
    """A standing balance: column, cross beam, two hung pans with cords."""
    parts = [cyl(h * 0.09, h, [cx, base_y + h / 2, z], surface),
             box([beam, h * 0.06, h * 0.06], [cx, base_y + h, z], surface),
             cyl(h * 0.14, h * 0.1, [cx, base_y + h + h * 0.06, z], surface)]
    for side in (-1, 1):
        x = cx + side * (beam / 2 - pan * 0.25)
        cord = h * 0.42
        parts.append(cyl(0.03, cord, [x, base_y + h - cord / 2, z], 'cable_bundle'))
        parts.append(part('dome', [pan, pan * 0.3, pan], [x, base_y + h - cord - pan * 0.15, z], surface, [180, 0, 0]))
    return parts


# The Synod of the First Light

def dawn_furnace():
    parts = [box([14.0, 0.3, 18.0], [0, 0.15, 0], WORN)]
    # the nave: white stone walls, a pitched brass-edged roof on top
    parts.append(box([12.0, 9.0, 15.0], [0, 4.65, -0.5], WHITE))
    for k, w in enumerate((12.6, 10.4, 8.2, 6.0, 4.0)):
        parts.append(box([w, 0.5, 15.6], [0, 9.4 + k * 0.5, -0.5], WHITE))
    parts.append(box([2.4, 0.6, 15.6], [0, 11.95, -0.5], WHITE))
    parts.append(box([2.6, 0.12, 15.8], [0, 12.31, -0.5], BRASS))
    # the front: three tall panes of smoked glass in brass frames, the
    # kept dawn showing as one warm slit behind the middle pane
    for x in (-3.6, 0.0, 3.6):
        parts.append(box([2.4, 6.4, 0.3], [x, 4.6, 7.05], BRASS))
        parts.append(box([2.0, 6.0, 0.12], [x, 4.6, 7.24], BLACK))
    parts.append(box([0.22, 4.4, 0.05], [0, 4.6, 7.32], GLOW))
    # the porch step and door
    parts.append(box([5.0, 0.5, 2.2], [0, 0.55, 8.1], WORN))
    parts.append(box([1.8, 2.8, 0.2], [0, 2.2, 7.05], WOOD))
    # the incomplete halo standing on the ridge, its gap to the sky
    for side in (-1, 1):
        parts += half_halo(0, 12.37, 5.5, 2.6, side, 0.26, BRASS, gap_deg=50)
    # the furnace chimney behind, its mouth glowing faintly
    parts.append(box([2.4, 12.0, 2.4], [4.2, 6.3, -6.6], WORN))
    parts.append(box([1.6, 0.2, 1.6], [4.2, 12.4, -6.6], GLOW))
    # barley sheaves left at the door by pilgrims
    parts += [cyl(0.5, 1.1, [x, 1.35, 8.6], BARLEY) for x in (-2.2, -1.6, 1.7, 2.3)]
    return piece('Dawn furnace of the Synod', SYNOD, 'landmark', 14.0, 18.0, 15.4, parts)


def broken_halo():
    parts = [box([1.2, 1.2, 1.2], [0, 0.6, 0], WHITE), box([1.4, 0.15, 1.4], [0, 1.27, 0], WORN)]
    for side in (-1, 1):
        parts += half_halo(0, 1.34, 0, 0.9, side, 0.12, BRASS, gap_deg=60, segs=6)
    return piece('Broken halo', SYNOD, 'prop', 2.0, 1.4, 3.2, parts)


def offering_table():
    parts = [box([2.4, 0.12, 1.1], [0, 0.94, 0], WOOD)]
    parts += [box([0.12, 0.88, 0.12], [x, 0.44, z], WOOD) for x in (-1.1, 1.1) for z in (-0.45, 0.45)]
    parts += [cyl(0.36, 0.6, [x, 1.3, -0.15], BARLEY) for x in (-0.8, -0.3)]
    parts += [part('dome', [0.5, 0.25, 0.4], [0.4, 1.0, 0.1], CLOTH), cyl(0.3, 0.08, [0.9, 1.04, 0.2], BRASS)]
    parts += [box([0.5, 0.6, 0.5], [x, 0.3, 0.9], CLOTH) for x in (-0.7, 0.6)]
    return piece('Offering-inspection table', SYNOD, 'workplace', 2.4, 1.6, 1.6, parts)


def erasure_lectern():
    parts = [box([0.6, 0.1, 0.6], [0, 0.05, 0], WORN), cyl(0.16, 1.1, [0, 0.65, 0], BRASS),
             box([0.8, 0.08, 0.6], [0, 1.24, 0], WOOD, [-20, 0, 0]),
             box([0.6, 0.06, 0.44], [0, 1.31, 0], BLACK, [-20, 0, 0]),
             cyl(0.08, 0.5, [0.5, 1.0, -0.2], BRASS), box([0.18, 0.2, 0.18], [0.5, 1.35, -0.2], GLOW)]
    return piece('Erasure lectern', SYNOD, 'workplace', 1.2, 0.8, 1.5, parts)


def consent_registry():
    parts = [box([2.0, 2.4, 0.8], [0, 1.2, 0], WOOD)]
    for row in range(5):
        for col in range(4):
            parts.append(box([0.38, 0.36, 0.05], [-0.69 + col * 0.46, 0.35 + row * 0.44, 0.42], CLOTH))
            parts.append(box([0.08, 0.04, 0.05], [-0.69 + col * 0.46, 0.35 + row * 0.44, 0.47], BRASS))
    parts.append(box([2.2, 0.12, 1.0], [0, 2.46, 0], BRASS))
    parts.append(box([0.9, 0.9, 0.9], [-0.4, 0.45, 1.2], WOOD))
    return piece('Consent registry', SYNOD, 'workplace', 2.2, 1.8, 2.6, parts)


def finch_aviary():
    parts = [box([0.8, 0.1, 0.8], [0, 0.05, 0], WORN), cyl(0.14, 1.0, [0, 0.6, 0], BRASS),
             cyl(1.1, 0.06, [0, 1.13, 0], BRASS)]
    for k in range(8):
        a = 2 * math.pi * k / 8
        parts.append(cyl(0.03, 1.1, [0.5 * math.cos(a), 1.71, 0.5 * math.sin(a)], BRASS))
    parts.append(part('dome', [1.12, 0.5, 1.12], [0, 2.26, 0], BRASS))
    parts += [box([1.04, 0.04, 0.04], [0, 1.5 + y, 0], WOOD) for y in (0.0, 0.25, 0.5)]
    parts += [part('dome', [0.16, 0.14, 0.2], [x, 1.52 + y, 0], 'mud') for x, y in
              ((-0.15, 0.0), (0.2, 0.25), (0.0, 0.5))]
    return piece('Finch-tuning aviary', SYNOD, 'workplace', 1.2, 1.2, 2.55, parts)


def coal_barrow():
    parts = [box([1.0, 0.5, 1.4], [0, 0.6, 0], BLACK), cyl(0.5, 0.12, [0, 0.25, 0.7], 'rust_streak_iron', rot=[0, 0, 90]),
             box([0.9, 0.12, 1.2], [0, 0.9, 0], 'kiln_black_brick'), box([0.3, 0.06, 0.3], [0.1, 0.98, 0.1], GLOW)]
    parts += [box([0.08, 0.08, 1.0], [x, 0.7, -1.1], WOOD) for x in (-0.4, 0.4)]
    parts += [box([0.1, 0.4, 0.1], [x, 0.2, -0.5], 'rust_streak_iron') for x in (-0.4, 0.4)]
    return piece('Furnace coal barrow', SYNOD, 'prop', 1.1, 2.4, 1.05, parts)


# The Assize of Weights

def weigh_house():
    parts = [box([16.0, 0.3, 16.0], [0, 0.15, 0], WORN)]
    parts.append(box([14.0, 7.0, 11.0], [0, 3.8, -1.5], WHITE))
    # stepped pediment roof
    parts.append(box([14.6, 0.6, 11.6], [0, 7.6, -1.5], WORN))
    parts.append(box([10.0, 1.2, 11.0], [0, 8.5, -1.5], WHITE))
    parts.append(box([5.0, 1.0, 11.0], [0, 9.6, -1.5], WHITE))
    # the columned porch
    parts.append(box([12.0, 0.6, 4.0], [0, 0.6, 6.0], WORN))
    for x in (-5.0, -2.5, 2.5, 5.0):
        parts.append(cyl(0.9, 6.0, [x, 3.9, 7.0], WHITE))
    parts.append(box([12.4, 0.8, 1.4], [0, 7.3, 7.0], WORN))
    parts.append(box([12.4, 0.12, 5.4], [0, 7.76, 5.3], WORN))
    parts.append(box([2.2, 3.4, 0.2], [0, 2.6, 4.05], WOOD))
    # the great balance raised over the door, on the porch roof
    parts += balance(0, 7.82, 6.2, 3.2, 6.4, 1.6)
    # evidence boxes stacked against the side wall
    for i, (x, y, z) in enumerate(((7.6, 0.75, -3.0), (7.6, 0.75, -1.8), (7.6, 1.95, -2.4),
                                   (7.6, 0.75, -0.6), (7.6, 1.95, -1.2))):
        parts.append(box([1.1, 1.1, 1.1], [x, y, z], WOOD if i % 2 else BLACK))
    return piece('Weigh house of the Assize', ASSIZE, 'landmark', 16.0, 16.0, 13.2, parts)


def balance_post():
    parts = [box([0.9, 1.4, 0.9], [0, 0.7, 0], WHITE), box([1.1, 0.12, 1.1], [0, 1.46, 0], BRASS)]
    parts += balance(0, 1.52, 0, 1.2, 1.6, 0.5)
    return piece('Balance post', ASSIZE, 'prop', 1.7, 1.1, 2.9, parts)


def bread_bench():
    parts = [box([2.8, 0.12, 1.0], [0, 0.9, 0], WOOD)]
    parts += [box([0.12, 0.84, 0.12], [x, 0.42, z], WOOD) for x in (-1.3, 1.3) for z in (-0.4, 0.4)]
    parts += [part('dome', [0.46, 0.3, 0.3], [x, 0.96, -0.15], 'mud') for x in (-1.0, -0.4, 0.2)]
    parts += balance(0.95, 0.96, 0.15, 0.4, 0.6, 0.22)
    parts.append(box([0.4, 0.05, 0.4], [-0.6, 0.99, 0.25], CLOTH))
    return piece('Bread-judging bench', ASSIZE, 'workplace', 2.8, 1.0, 1.5, parts)


def ounce_forge():
    parts = [box([1.4, 1.0, 1.2], [0, 0.5, 0], 'brick'), box([0.8, 0.1, 0.6], [0, 1.05, 0.1], GLOW),
             box([1.6, 2.0, 0.4], [0, 2.0, -0.4], 'brick'), cyl(0.5, 1.6, [0, 3.8, -0.4], 'rust_streak_iron'),
             box([0.4, 0.6, 0.4], [1.4, 0.3, 0.3], 'rust_streak_iron'), box([0.6, 0.18, 0.3], [1.4, 0.69, 0.3], BLACK)]
    parts.append(box([1.0, 0.08, 0.4], [-1.4, 1.0, 0.0], WOOD))
    parts += [box([0.08, 1.0, 0.08], [x, 0.5, 0.0], WOOD) for x in (-1.85, -0.95)]
    parts += [cyl(d, h, [x, 1.04 + h / 2, 0.0], BRASS) for d, h, x in ((0.24, 0.2, -1.7), (0.18, 0.15, -1.4), (0.13, 0.1, -1.15))]
    return piece('Ounce forge', ASSIZE, 'workplace', 3.6, 1.2, 4.6, parts)


def evidence_rack():
    parts = [box([0.1, 2.4, 0.8], [x, 1.2, 0], WOOD) for x in (-1.2, 1.2)]
    for y in (0.1, 0.9, 1.7, 2.4):
        parts.append(box([2.5, 0.08, 0.8], [0, y, 0], WOOD))
    for y, n in ((0.14, 3), (0.94, 2), (1.74, 3)):
        for k in range(n):
            parts.append(box([0.6, 0.6, 0.6], [-0.8 + k * (1.6 / max(1, n - 1)), y + 0.34, 0], BLACK if k % 2 else WOOD))
    return piece('Evidence rack', ASSIZE, 'workplace', 2.6, 0.8, 2.5, parts)


def pint_measure():
    parts = [box([1.4, 0.7, 0.9], [0, 0.35, 0], WOOD), cyl(0.9, 1.2, [0, 1.3, 0], WOOD, rot=[0, 0, 90]),
             cyl(0.12, 0.3, [0.66, 1.3, 0], BRASS, rot=[0, 0, 90])]
    parts += [cyl(0.2, 0.3, [x, 0.85, 0.3], BRASS) for x in (-0.5, -0.2)]
    parts.append(box([1.0, 0.8, 0.8], [-1.2, 0.4, 0.2], WOOD))
    parts += [cyl(d, h, [-1.4 + i * 0.32, 0.8 + h / 2, 0.2], BRASS) for i, (d, h) in enumerate(((0.26, 0.34), (0.2, 0.26), (0.14, 0.18)))]
    return piece('Liquid-pint justice', ASSIZE, 'workplace', 3.0, 0.9, 1.9, parts)


def justice_seat():
    parts = [box([2.4, 0.6, 2.0], [0, 0.3, 0], WORN), box([2.6, 0.1, 2.2], [0, 0.65, 0], WHITE),
             box([1.2, 0.5, 1.0], [0, 0.95, -0.2], WOOD), box([1.2, 2.2, 0.2], [0, 2.3, -0.6], WOOD),
             box([1.4, 0.16, 0.3], [0, 3.45, -0.6], BRASS)]
    parts += [box([0.12, 0.5, 0.8], [x, 1.45, -0.2], WOOD) for x in (-0.6, 0.6)]
    parts += balance(0.95, 0.7, 0.7, 0.6, 0.8, 0.26)
    return piece('Seat of the presiding justice', ASSIZE, 'workplace', 2.6, 2.2, 3.55, parts)


def yard_standard():
    parts = [box([0.3, 1.0, 0.3], [x, 0.5, 0], WHITE) for x in (-1.6, 1.6)]
    parts.append(box([3.6, 0.1, 0.4], [0, 1.05, 0], WORN))
    parts.append(box([3.0, 0.06, 0.06], [0, 1.13, -0.08], 'rust_streak_iron'))
    parts += [box([0.04, 0.12, 0.08], [-1.5 + k * 0.5, 1.16, 0.1], BRASS) for k in range(7)]
    parts.append(box([2.0, 0.06, 0.06], [0, 1.13, 0.1], WOOD))
    return piece('Royal-yard standard', ASSIZE, 'workplace', 3.6, 0.6, 1.2, parts)


if __name__ == '__main__':
    print(write_kit('light',
        'Modular pieces for Pale Measure: the Synod of the First Light and the Assize of Weights. Same frame '
        'and shapes as data/kits/steampunk.json: x along width w, y up from the settled base, z along depth d '
        '(front = +z). Generated by tools/kitgen/light.py. ember_seam parts glow. The same records drive the '
        'browser engine, the Blender script and the SlipCurve Digital Twin scene.',
        {'dawn_furnace': dawn_furnace(), 'broken_halo': broken_halo(), 'offering_table': offering_table(),
         'erasure_lectern': erasure_lectern(), 'consent_registry': consent_registry(),
         'finch_aviary': finch_aviary(), 'coal_barrow': coal_barrow(),
         'weigh_house': weigh_house(), 'balance_post': balance_post(), 'bread_bench': bread_bench(),
         'ounce_forge': ounce_forge(), 'evidence_rack': evidence_rack(), 'pint_measure': pint_measure(),
         'justice_seat': justice_seat(), 'yard_standard': yard_standard()}))

"""Meridian kit: the Exiles of Noon (noon_exiles), White Meridian.

At the White Meridian a shadow must stand directly beneath its owner at
noon. Those whose shadows stray live beyond the last dial. The landmark
is the hour house: a bleached stone house set on the meridian line, a
great brass gnomon raised on its roof, a dial face on its front and the
line itself cut into the paving in front of the door. The repeated sign
is the dial stone. The work is shortest-road guiding, toll-stripe
keeping, sign painting, hour-mark walking and counterfeit watchmaking,
done from a shallow camp of shade awnings.

Run: python3 tools/kitgen/meridian.py
"""
import math

from kitgen import bar, box, cyl, part, piece, write_kit

F = 'noon_exiles'
STONE, PLASTER, BOARD, SAND = 'salt_white_stone', 'dilapidated_plaster', 'rotting_wood', 'sand'
BRASS, CLOTH, IRON, WOOD = 'tarnished_brass', 'linen_plaster', 'rust_streak_iron', 'timber_planks'
LAMP = 'ember_seam'


def dial_disc(cx, y, z, r, surface=BRASS, ticks=12):
    """A horizontal dial plate with hour ticks raised round its rim."""
    parts = [cyl(r * 2, 0.08, [cx, y + 0.04, z], surface)]
    for k in range(ticks):
        a = 2 * math.pi * k / ticks
        parts.append(box([0.06, 0.06, r * 0.22], [cx + math.sin(a) * r * 0.82, y + 0.11, z + math.cos(a) * r * 0.82],
                         IRON, [0, math.degrees(a), 0]))
    return parts


def gnomon(cx, y, z, length, height, thick=0.12):
    """A right-triangle gnomon standing on a plate, its slope toward +z."""
    n = 6
    parts = []
    for i in range(n):
        f0, f1 = i / n, (i + 1) / n
        h = height * (1 - (f0 + f1) / 2)
        parts.append(box([thick, h, length / n + 0.02], [cx, y + h / 2, z - length / 2 + length * (f0 + f1) / 2], BRASS))
    return parts


def hour_house():
    parts = [box([14.0, 0.3, 16.0], [0, 0.15, 0], SAND)]
    parts.append(box([10.0, 6.0, 9.0], [0, 3.3, -2.5], STONE))
    parts.append(box([10.6, 0.5, 9.6], [0, 6.55, -2.5], PLASTER))
    # the great gnomon on the roof, raised on a brass plate
    parts.append(box([1.6, 0.2, 8.0], [0, 6.9, -2.5], BRASS))
    parts += gnomon(0, 7.0, -2.5, 7.6, 6.0, thick=0.3)
    # the dial face on the front
    parts.append(part('ring', [3.6, 0.3, 3.6], [0, 3.6, 2.15], BRASS, [90, 0, 0]))
    for k in range(12):
        a = 2 * math.pi * k / 12
        parts.append(box([0.12, 0.4, 0.1], [math.sin(a) * 1.5, 3.6 + math.cos(a) * 1.5, 2.1], IRON, [0, 0, -math.degrees(a)]))
    parts.append(box([1.6, 2.6, 0.2], [0, 1.6, 2.1], BOARD))
    # the meridian cut into the paving, from the door to the front edge
    parts.append(box([0.4, 0.05, 6.0], [0, 0.325, 5.0], BRASS))
    # shade awnings at either side, the shallow camp under them
    for side in (-1, 1):
        x = side * 5.6
        parts += [cyl(0.16, 2.6, [x + dx, 1.6, dz], WOOD) for dx in (-1.0, 1.0) for dz in (0.6, 4.6)]
        parts.append(box([2.6, 0.08, 4.6], [x, 2.94, 2.6], CLOTH))
        parts.append(box([1.6, 0.3, 2.4], [x, 0.45, 2.6], CLOTH))
    return piece('Hour house of the Exiles of Noon', F, 'landmark', 14.0, 16.0, 13.0, parts)


def dial_stone():
    parts = [box([0.9, 1.0, 0.9], [0, 0.5, 0], STONE)] + dial_disc(0, 1.0, 0, 0.55)
    parts += gnomon(0, 1.08, 0, 0.9, 0.7, thick=0.06)
    return piece('Dial stone', F, 'prop', 1.2, 1.2, 1.8, parts)


def guide_post():
    parts = [box([0.8, 0.3, 0.8], [0, 0.15, 0], STONE), cyl(0.2, 3.0, [0, 1.8, 0], BOARD)]
    for y, yaw in ((2.9, 20), (2.5, -55), (2.1, 120)):
        a = math.radians(yaw)
        parts.append(box([1.4, 0.28, 0.06], [math.cos(a) * 0.7, y, -math.sin(a) * 0.7], PLASTER, [0, yaw, 0]))
    parts.append(box([0.9, 0.7, 0.6], [0.7, 0.35, 0.7], CLOTH))
    return piece('Shortest-road guide post', F, 'workplace', 2.6, 2.6, 3.3, parts)


def toll_stripe():
    parts = [box([0.4, 1.2, 0.4], [x, 0.6, 0], STONE) for x in (-2.0, 2.0)]
    for k in range(8):
        parts.append(box([0.5, 0.16, 0.16], [-1.75 + k * 0.5, 1.28, 0], PLASTER if k % 2 else 'kiln_black_brick'))
    parts.append(box([1.0, 0.8, 0.8], [2.6, 0.4, 0.8], WOOD))
    parts.append(cyl(0.3, 0.3, [2.6, 0.95, 0.8], BRASS))
    return piece('Toll stripe', F, 'workplace', 5.6, 1.6, 1.4, parts)


def sign_easel():
    parts = [bar((-0.4, 0.0), (0.0, 2.0), 0.08, WOOD, z=0.1), bar((0.4, 0.0), (0.0, 2.0), 0.08, WOOD, z=0.1),
             bar((0.0, 0.0), (0.0, 2.0), 0.08, WOOD, z=-0.5),
             box([1.2, 0.06, 0.2], [0, 0.85, 0.12], WOOD), box([1.4, 0.9, 0.05], [0, 1.35, 0.16], PLASTER)]
    parts.append(box([0.8, 0.5, 0.5], [1.0, 0.25, 0.3], WOOD))
    parts += [cyl(0.16, 0.18, [0.8 + i * 0.2, 0.59, 0.3], s) for i, s in enumerate((BRASS, IRON, 'kiln_black_brick'))]
    return piece('Sign-painting easel', F, 'workplace', 2.0, 1.2, 2.1, parts)


def hour_marker():
    parts = [box([0.8, 0.3, 0.8], [0, 0.15, 0], SAND), box([0.5, 3.2, 0.5], [0, 1.9, 0], STONE)]
    parts += [box([0.54, 0.05, 0.1], [0, 0.8 + k * 0.32, 0.22], IRON) for k in range(8)]
    parts.append(box([0.3, 0.06, 0.5], [0, 3.53, 0.1], IRON))
    parts.append(box([0.24, 0.3, 0.24], [0, 3.71, 0.2], LAMP))
    return piece('Hour mark', F, 'workplace', 1.0, 1.0, 3.9, parts)


def watch_bench():
    parts = [box([2.2, 0.1, 0.9], [0, 0.9, 0], WOOD)]
    parts += [box([0.1, 0.85, 0.1], [x, 0.425, z], WOOD) for x in (-1.0, 1.0) for z in (-0.35, 0.35)]
    parts += [cyl(0.16, 0.05, [-0.6 + k * 0.25, 0.975, 0.1], BRASS) for k in range(5)]
    parts += [box([0.5, 0.06, 0.3], [0.7, 0.98, -0.15], CLOTH), cyl(0.06, 0.6, [0.9, 1.25, -0.25], IRON),
              box([0.2, 0.2, 0.2], [0.9, 1.65, -0.25], LAMP)]
    parts.append(box([1.4, 0.06, 1.6], [0, 2.4, 0], CLOTH))
    parts += [cyl(0.08, 2.35, [x, 1.2, z], WOOD) for x in (-0.65, 0.65) for z in (-0.75, 0.75)]
    return piece('Counterfeit watchmaker\'s bench', F, 'workplace', 2.2, 1.6, 2.45, parts)


def shade_awning():
    parts = [cyl(0.14, 2.4, [x, 1.2, z], WOOD) for x in (-1.2, 1.2) for z in (-0.9, 0.9)]
    parts.append(box([2.8, 0.08, 2.2], [0, 2.44, 0], CLOTH))
    parts.append(box([1.8, 0.25, 1.2], [0, 0.125, 0], CLOTH))
    return piece('Shade awning', F, 'prop', 2.8, 2.2, 2.5, parts)


if __name__ == '__main__':
    print(write_kit('meridian',
        'Modular pieces for the Exiles of Noon (White Meridian). Same frame and shapes as data/kits/steampunk.json: '
        'x along width w, y up from the settled base, z along depth d (front = +z). Generated by '
        'tools/kitgen/meridian.py. ember_seam parts glow. The same records drive the browser engine, the Blender '
        'script and the SlipCurve Digital Twin scene.',
        {'hour_house': hour_house(), 'dial_stone': dial_stone(), 'guide_post': guide_post(),
         'toll_stripe': toll_stripe(), 'sign_easel': sign_easel(), 'hour_marker': hour_marker(),
         'watch_bench': watch_bench(), 'shade_awning': shade_awning()}))

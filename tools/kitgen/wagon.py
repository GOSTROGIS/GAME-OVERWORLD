"""Wagon kit: the Pelt Court (pelt_court), Court Common.

When the rolls closed to anyone unable to sign, a hind in a mourning
coat set her hoof in soft wax, and her mark became the first seal of a
travelling court. The landmark is the wagon court drawn up on the
common: a hearing circle roped off on stakes, the justice's wagon at its
head with the bench and canopy on its roof, the seal-archive wagon and
the stove wagon on either side. The repeated sign is the seal post, a
disc of red wax pressed with a hoof. The wayfolk of the Graven Road
work round the court, and out on the common the road's own things lair
in rutted hollows and a thistle brake.

Run: python3 tools/kitgen/wagon.py
"""
import math

from kitgen import box, cyl, part, piece, write_kit

F, WILD = 'pelt_court', 'road_kind'
PLANK, GILT, ROT, IRON = 'timber_planks', 'gold_trim_wood', 'rotting_wood', 'rust_streak_iron'
WAX, CLOTH, ROPE, BLACK = 'ember_brick', 'linen_plaster', 'cable_bundle', 'blackened_metal'
BRASS, DIRT, STONE, LAMP = 'tarnished_brass', 'ash_dirt', 'worn_stone', 'ember_seam'


def wagon(x, z, yaw=0, length=4.4, width=2.2):
    c, s = math.cos(math.radians(yaw)), math.sin(math.radians(yaw))

    def at(dx, y, dz):
        return [x + dx * c + dz * s, y, z - dx * s + dz * c]
    parts = []
    for dx in (-width / 2, width / 2):
        for dz in (-length / 2 + 0.6, length / 2 - 0.6):
            parts.append(part('cylx', [0.14, 1.3, 1.3], at(dx + (0.08 if dx > 0 else -0.08), 0.65, dz), IRON, [0, yaw, 0]))
    parts.append(box([width, 0.2, length], at(0, 1.2, 0), PLANK, [0, yaw, 0]))
    parts.append(box([width, 1.9, length - 0.4], at(0, 2.25, -0.1), PLANK, [0, yaw, 0]))
    parts.append(box([width + 0.1, 0.12, length - 0.2], at(0, 3.26, -0.1), GILT, [0, yaw, 0]))
    parts.append(box([0.12, 0.12, 1.8], at(0, 1.2, length / 2 + 0.8), ROT, [0, yaw, 0]))
    return parts


def seal_disc(x, y, z, r, facing_z=True):
    parts = [cyl(r * 2, 0.12, [x, y, z], WAX, rot=[90, 0, 0] if facing_z else None)]
    parts += [box([r * 0.28, r * 0.5, 0.04], [x + dx * r * 0.22, y + 0.02, z + 0.07], BLACK, [0, 0, dx * 10])
              for dx in (-1, 1)]
    return parts


def wagon_court():
    parts = [box([14.0, 0.1, 16.0], [0, 0.05, 0], DIRT)]
    # the hearing circle: stakes in a ring, rope run round their heads
    n = 12
    for k in range(n):
        a = 2 * math.pi * k / n
        parts.append(cyl(0.14, 1.1, [math.cos(a) * 3.6, 0.65, 2.2 + math.sin(a) * 3.6], ROT))
        a2 = 2 * math.pi * (k + 0.5) / n
        chord = 2 * 3.6 * math.sin(math.pi / n)
        parts.append(box([chord + 0.1, 0.05, 0.05], [math.cos(a2) * 3.48, 1.12, 2.2 + math.sin(a2) * 3.48], ROPE,
                         [0, -math.degrees(a2) + 90, 0]))
    parts.append(box([1.6, 0.4, 1.0], [0, 0.3, 2.2], STONE))
    # the justice's wagon at the head, bench and canopy on its roof
    parts += wagon(0, -4.6, 90, length=5.0)
    parts.append(box([2.4, 0.7, 1.0], [0, 3.67, -4.6], GILT))
    parts += [cyl(0.1, 2.0, [x, 4.32, z], ROT) for x in (-2.2, 2.2) for z in (-5.4, -3.8)]
    parts.append(box([4.8, 0.08, 2.0], [0, 5.36, -4.6], CLOTH))
    parts += seal_disc(0, 2.3, -3.45, 0.6)
    # the seal-archive wagon and the stove wagon either side
    parts += wagon(-5.2, 1.4, 0)
    parts += wagon(5.2, 1.4, 0)
    parts.append(cyl(0.3, 1.4, [5.6, 3.95, 0.6], IRON))
    parts.append(box([0.3, 0.2, 0.3], [5.6, 4.7, 0.6], LAMP))
    parts += [box([0.5, 0.4, 0.4], [-5.2, 3.52, z], WAX) for z in (0.4, 1.4, 2.4)]
    return piece('Wagon court of the Pelt Court', F, 'landmark', 14.0, 16.0, 5.4, parts)


def seal_post():
    parts = [box([0.6, 0.3, 0.6], [0, 0.15, 0], STONE), cyl(0.22, 2.0, [0, 1.3, 0], ROT)]
    parts += seal_disc(0, 2.0, 0.17, 0.4)
    return piece('Seal post', F, 'prop', 0.9, 0.6, 2.4, parts)


def bench(w=2.0, d=0.8):
    parts = [box([w, 0.1, d], [0, 0.85, 0], PLANK)]
    parts += [box([0.1, 0.8, 0.1], [x, 0.4, z], PLANK) for x in (-w / 2 + 0.1, w / 2 - 0.1)
              for z in (-d / 2 + 0.1, d / 2 - 0.1)]
    return parts


def cobbler_bench():
    parts = bench(1.6, 0.7) + [box([0.4, 0.5, 0.4], [-0.3, 1.15, 0], IRON), box([0.3, 0.1, 0.5], [-0.3, 1.45, 0], BLACK)]
    parts += [box([0.25, 0.14, 0.12], [0.3 + k * 0.2, 0.97, 0.1], 'rotting_wood') for k in range(3)]
    return piece("Wayside cobbler's bench", F, 'workplace', 1.6, 0.7, 1.5, parts)


def wheel_rack():
    parts = [box([0.2, 1.6, 0.2], [x, 0.8, 0], ROT) for x in (-1.4, 1.4)]
    parts.append(box([3.0, 0.12, 0.2], [0, 1.5, 0], ROT))
    parts += [part('cylx', [0.12, 1.2, 1.2], [-1.0 + k * 0.5, 0.75, 0.25], IRON, [0, 90, 0]) for k in range(5)]
    return piece('Road-wheel rack', F, 'workplace', 3.0, 0.8, 1.6, parts)


def wash_trough():
    parts = [box([0.7, 1.3, 0.45], [0, 0.65, 0], STONE), part('dome', [0.7, 0.4, 0.45], [0, 1.3, 0], STONE),
             box([1.6, 0.5, 0.6], [0, 0.25, 1.0], STONE), box([1.4, 0.05, 0.4], [0, 0.48, 1.0], 'cold_seam'),
             cyl(0.4, 0.4, [1.2, 0.2, 0.2], ROT)]
    return piece('Milestone wash', F, 'workplace', 2.0, 1.6, 1.5, parts)


def bell_mould():
    parts = [box([1.2, 0.9, 1.0], [0, 0.45, 0], 'brick'), box([0.6, 0.06, 0.5], [0, 0.93, 0], LAMP),
             cyl(0.4, 1.2, [0, 1.5, -0.3], IRON)]
    parts += [box([1.4, 0.1, 0.6], [1.4, 0.85, 0.3], PLANK)] + [box([0.1, 0.8, 0.1], [x, 0.4, 0.3], PLANK) for x in (0.8, 2.0)]
    parts += [part('bell', [0.22, 0.24, 0.22], [1.1 + k * 0.3, 0.9, 0.3], BRASS) for k in range(3)]
    return piece('Pack-bell mould', F, 'workplace', 2.8, 1.0, 2.1, parts)


def tea_cart():
    parts = [box([1.4, 0.7, 0.8], [0, 0.75, 0], PLANK), part('cylx', [0.1, 0.8, 0.8], [0.75, 0.4, 0], IRON),
             part('cylx', [0.1, 0.8, 0.8], [-0.75, 0.4, 0], IRON)]
    parts += [cyl(0.35, 0.5, [x, 1.35, 0], BRASS) for x in (-0.35, 0.35)]
    parts += [box([0.08, 0.08, 1.0], [x, 0.9, -0.85], ROT) for x in (-0.4, 0.4)]
    return piece('Cold-tea cart', F, 'workplace', 1.7, 1.8, 1.6, parts)


def padding_bench():
    parts = bench(2.0, 0.8) + [part('dome', [0.6, 0.3, 0.5], [x, 0.9, 0], CLOTH) for x in (-0.5, 0.3)]
    parts += [box([0.6, 0.7, 0.6], [x, 0.35, 0.8], 'linen_plaster') for x in (-0.5, 0.4)]
    return piece('Saddle-padding bench', F, 'workplace', 2.0, 1.4, 1.2, parts)


def dye_vats():
    parts = [cyl(1.0, 0.8, [x, 0.4, 0], ROT) for x in (-0.6, 0.6)]
    parts += [cyl(0.85, 0.04, [-0.6, 0.79, 0], 'ember_brick'), cyl(0.85, 0.04, [0.6, 0.79, 0], 'slate_blue_plaster')]
    parts += [box([0.1, 2.0, 0.1], [x, 1.0, -1.0], ROT) for x in (-1.4, 1.4)]
    parts.append(box([2.9, 0.06, 0.06], [0, 1.95, -1.0], ROPE))
    parts.append(box([1.0, 0.9, 0.02], [0.4, 1.47, -1.0], CLOTH))
    return piece("Sheet dyer's vats", F, 'workplace', 3.0, 2.2, 2.0, parts)


def flute_stall():
    parts = bench(1.6, 0.6) + [box([0.04, 0.04, 0.4], [-0.6 + k * 0.15, 0.92, 0], ROT) for k in range(8)]
    parts += [cyl(0.1, 2.0, [x, 1.0, -0.4], ROT) for x in (-0.75, 0.75)]
    parts.append(box([1.8, 0.06, 1.0], [0, 2.02, -0.1], CLOTH))
    return piece('Roadside flute stall', F, 'workplace', 1.8, 1.0, 2.05, parts)


def pin_bench():
    parts = bench(1.6, 0.7) + [box([0.9, 0.05, 0.5], [-0.2, 0.93, 0], CLOTH)]
    parts += [cyl(0.03, 0.1, [-0.5 + (k % 5) * 0.15, 1.0, -0.15 + (k // 5) * 0.15], WAX) for k in range(15)]
    parts += [box([0.3, 0.2, 0.2], [0.55, 1.0, 0.1], BRASS)]
    return piece('Map-pin bench', F, 'workplace', 1.6, 0.7, 1.1, parts)


def awning_frame():
    parts = [box([0.12, 2.2, 0.12], [x, 1.1, 0], ROT) for x in (-1.4, 1.4)]
    parts += [box([2.92, 0.1, 0.1], [0, y, 0], ROT) for y in (0.6, 2.15)]
    parts += [box([2.6, 1.4, 0.04], [0, 1.37, 0.06], 'banner')]
    parts += [box([0.4, 0.3, 0.4], [1.0, 0.15, 0.7], PLANK), cyl(0.2, 0.2, [1.0, 0.4, 0.7], BRASS)]
    return piece('Cart-awning frame', F, 'workplace', 2.9, 1.2, 2.2, parts)


def rut_hollow():
    parts = [box([6.0, 0.1, 5.0], [0, 0.05, 0], 'mud')]
    parts += [box([5.6, 0.3, 0.5], [0, 0.25, z], DIRT) for z in (-1.4, -0.2, 1.0)]
    parts += [part('cylx', [0.14, 1.3, 1.3], [1.6, 0.25, 1.8], IRON, [0, 30, 70])]
    parts += [cyl(0.12, 1.2, [x, 0.6, 2.2], ROT, rot=[0, 0, 25]) for x in (-2.0, -1.4)]
    return piece('Rutted hollow', WILD, 'lair', 6.0, 5.0, 1.2, parts)


def thistle_brake():
    parts = [box([5.0, 0.1, 5.0], [0, 0.05, 0], 'mud')]
    for k in range(9):
        a = 2 * math.pi * k / 9
        r = 1.0 + (k % 3) * 0.6
        h = 1.4 + 0.3 * (k % 2)
        parts.append(cyl(0.08, h, [math.cos(a) * r, 0.1 + h / 2, math.sin(a) * r], 'dead_bark'))
        parts.append(part('dome', [0.4, 0.3, 0.4], [math.cos(a) * r, 0.05 + h, math.sin(a) * r], 'moss_timber'))
    parts.append(box([1.2, 0.6, 1.0], [0, 0.4, 0], STONE))
    return piece('Thistle brake', WILD, 'lair', 5.0, 5.0, 2.0, parts)


if __name__ == '__main__':
    print(write_kit('wagon',
        'Modular pieces for the Pelt Court (Court Common) and the lairs of the Graven Road. Same frame and shapes '
        'as data/kits/steampunk.json: x along width w, y up from the settled base, z along depth d (front = +z). '
        'Generated by tools/kitgen/wagon.py. ember_seam and cold_seam parts glow. The same records drive the '
        'browser engine, the Blender script and the SlipCurve Digital Twin scene.',
        {'wagon_court': wagon_court(), 'seal_post': seal_post(), 'cobbler_bench': cobbler_bench(),
         'wheel_rack': wheel_rack(), 'wash_trough': wash_trough(), 'bell_mould': bell_mould(),
         'tea_cart': tea_cart(), 'padding_bench': padding_bench(), 'dye_vats': dye_vats(),
         'flute_stall': flute_stall(), 'pin_bench': pin_bench(), 'awning_frame': awning_frame(),
         'rut_hollow': rut_hollow(), 'thistle_brake': thistle_brake()}))

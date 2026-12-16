"""Serai kit: the Blind Caravan (brine_caravan), Blind Serai.

Glare takes the eyes of the salt guides. A string of hollow gourds hung
from the lead animal tells them where the ground has changed. The
landmark is the caravan serai: a walled wagon yard entered through an
arched gate hung with gourd strings, the noon train's lead wagon standing
in the yard (the silent wagon, whose driver still draws wages), a water
trough and a lens-smoking chimney on the back wall. The repeated sign is
the gourd post. The work is noon trains, compass singing, road drumming,
muleteering, salt packing and smoked lenses.

Run: python3 tools/kitgen/serai.py
"""
import math

from kitgen import box, cyl, part, piece, write_kit

F = 'brine_caravan'
STONE, WOOD, DIRT, IRON = 'ruined_stone', 'timber_planks', 'ash_dirt', 'rust_streak_iron'
GOURD, SALT, CLOTH, BRASS = 'mud', 'salt_white_stone', 'linen_plaster', 'tarnished_brass'
GLOW = 'ember_seam'


def gourds(x0, x1, y, z, n=6):
    """A cord strung between x0 and x1 at height y, hollow gourds hung from it."""
    parts = [part('cylx', [x1 - x0, 0.05, 0.05], [(x0 + x1) / 2, y, z], 'cable_bundle')]
    for k in range(n):
        x = x0 + (x1 - x0) * (k + 0.5) / n
        drop = 0.18 + (k % 3) * 0.12
        parts.append(cyl(0.03, drop + 0.04, [x, y - drop / 2, z], 'cable_bundle'))
        parts.append(part('dome', [0.32, 0.3, 0.32], [x, y - drop - 0.12, z], GOURD, [180, 0, 0]))
        parts.append(part('dome', [0.32, 0.22, 0.32], [x, y - drop - 0.14, z], GOURD))
    return parts


def wagon(x, z, yaw=0):
    c, s = math.cos(math.radians(yaw)), math.sin(math.radians(yaw))

    def at(dx, y, dz):
        return [x + dx * c + dz * s, y, z - dx * s + dz * c]
    parts = [box([1.8, 0.7, 3.6], at(0, 1.05, 0), WOOD, [0, yaw, 0]),
             box([1.9, 0.12, 3.8], at(0, 0.66, 0), WOOD, [0, yaw, 0])]
    for dx in (-1.0, 1.0):
        for dz in (-1.2, 1.2):
            parts.append(part('cylx', [0.12, 1.2, 1.2], at(dx, 0.6, dz), IRON, [0, yaw, 0]))
    # a tilt cover on hoops, salt packs loaded under it
    for dz in (-1.5, 1.5):
        parts.append(box([0.08, 0.95, 0.08], at(-0.9, 1.85, dz), WOOD, [0, yaw, 0]))
        parts.append(box([0.08, 0.95, 0.08], at(0.9, 1.85, dz), WOOD, [0, yaw, 0]))
    parts.append(box([1.9, 0.08, 3.4], at(0, 2.33, 0), CLOTH, [0, yaw, 0]))
    parts += [box([0.6, 0.4, 0.5], at(dx, 1.6, dz), SALT, [0, yaw, 0]) for dx in (-0.45, 0.45) for dz in (-0.8, 0.4)]
    parts.append(box([0.12, 0.12, 2.0], at(0, 0.6, 2.8), WOOD, [0, yaw, 0]))
    return parts


def caravan_serai():
    parts = [box([16.0, 0.08, 14.0], [0, 0.04, 0], DIRT)]
    # three low yard walls, the front one split by the gate
    parts.append(box([16.0, 3.0, 0.8], [0, 1.5, -7.0], STONE))
    parts.append(box([0.8, 3.0, 14.0], [-7.6, 1.5, 0], STONE))
    parts.append(box([0.8, 3.0, 14.0], [7.6, 1.5, 0], STONE))
    parts.append(box([5.6, 3.0, 0.8], [-5.2, 1.5, 7.0], STONE))
    parts.append(box([5.6, 3.0, 0.8], [5.2, 1.5, 7.0], STONE))
    # the gate: two piers and a lintel, gourds strung across under it
    parts.append(box([1.4, 5.2, 1.4], [-2.4, 2.6, 7.0], STONE))
    parts.append(box([1.4, 5.2, 1.4], [2.4, 2.6, 7.0], STONE))
    parts.append(box([6.4, 0.9, 1.6], [0, 5.65, 7.0], STONE))
    parts += gourds(-1.7, 1.7, 5.2, 7.0, n=7)
    # the lens-smoking chimney on the back wall, its mouth faintly alight
    parts.append(box([1.6, 6.0, 1.6], [4.6, 3.0, -7.2], 'brick'))
    parts.append(box([1.0, 0.2, 1.0], [4.6, 6.1, -7.2], GLOW))
    # a shed along the back wall
    parts.append(box([6.0, 2.6, 3.0], [-3.4, 1.3, -5.1], WOOD))
    parts.append(box([6.4, 0.2, 3.6], [-3.4, 2.7, -4.9], 'roof_tin', [8, 0, 0]))
    # the silent wagon in the yard, and the trough
    parts += wagon(1.6, 0.6, yaw=-12)
    parts.append(box([2.6, 0.7, 0.8], [-4.6, 0.35, 2.4], STONE))
    parts.append(box([2.4, 0.05, 0.6], [-4.6, 0.68, 2.4], 'cold_seam'))
    return piece('Caravan serai of the Blind Caravan', F, 'landmark', 17.0, 16.4, 6.2, parts)


def gourd_post():
    parts = [box([0.8, 0.2, 0.8], [0, 0.1, 0], STONE), cyl(0.16, 2.8, [0, 1.6, 0], WOOD),
             box([1.6, 0.12, 0.12], [0, 2.96, 0], WOOD)]
    parts += gourds(-0.7, 0.7, 2.88, 0.0, n=4)
    return piece('Gourd post', F, 'prop', 1.6, 0.8, 3.1, parts)


def compass_stone():
    parts = [box([1.2, 1.0, 1.2], [0, 0.5, 0], STONE), cyl(1.0, 0.12, [0, 1.06, 0], BRASS),
             box([0.06, 0.04, 0.9], [0, 1.14, 0], IRON, [0, 30, 0])]
    parts += [box([0.4, 0.4, 0.4], [x, 0.2, 1.0], WOOD) for x in (-0.6, 0.6)]
    return piece('Compass-singing stone', F, 'workplace', 1.6, 1.4, 1.2, parts)


def road_drum():
    parts = [box([0.12, 1.4, 0.12], [x, 0.7, z], WOOD) for x in (-0.7, 0.7) for z in (-0.5, 0.5)]
    parts.append(box([1.6, 0.12, 1.2], [0, 1.4, 0], WOOD))
    parts.append(part('cylz', [1.1, 1.1, 0.9], [0, 2.0, 0], 'rotting_wood'))
    parts.append(part('cylz', [1.14, 1.14, 0.06], [0, 2.0, 0.47], CLOTH))
    parts.append(box([0.06, 0.06, 0.6], [0.4, 1.5, 0.3], WOOD))
    return piece('Road drum', F, 'workplace', 1.6, 1.4, 2.6, parts)


def mule_rail():
    parts = [box([0.2, 1.2, 0.2], [x, 0.6, 0], WOOD) for x in (-1.5, 1.5)]
    parts.append(box([3.4, 0.14, 0.14], [0, 1.1, 0], WOOD))
    parts.append(box([2.4, 0.5, 0.6], [0, 0.25, 0.7], WOOD))
    parts.append(box([2.2, 0.06, 0.4], [0, 0.52, 0.7], 'thatch'))
    parts.append(box([0.5, 0.6, 0.12], [-0.7, 0.86, 0.1], 'rotting_wood'))
    parts += gourds(0.2, 1.3, 1.1, 0.1, n=3)
    return piece('Mule rail and feed trough', F, 'workplace', 3.4, 1.2, 1.2, parts)


def salt_packing():
    parts = [box([2.0, 0.1, 0.9], [0, 0.8, 0], WOOD)]
    parts += [cyl(0.09, 0.78, [x, 0.39, z], WOOD) for x in (-0.85, 0.85) for z in (-0.35, 0.35)]
    parts += [box([0.6, 0.45, 0.45], [x, 1.07, 0], CLOTH) for x in (-0.5, 0.3)]
    parts += [box([0.7, 0.5, 0.5], [1.5, 0.25, 0.3], SALT), box([0.7, 0.5, 0.5], [1.5, 0.75, 0.3], CLOTH)]
    return piece('Salt-packing bench', F, 'workplace', 2.6, 1.0, 1.3, parts)


def lens_shed():
    parts = [box([1.8, 1.8, 1.6], [0, 0.9, 0], 'brick'), box([2.0, 0.15, 1.8], [0, 1.87, 0], 'roof_tin'),
             cyl(0.3, 1.0, [0.5, 2.44, -0.3], IRON), box([0.8, 0.5, 0.05], [0, 0.8, 0.81], GLOW),
             box([0.8, 0.08, 0.5], [0, 1.0, 1.05], WOOD)]
    parts += [cyl(0.16, 0.03, [x, 1.055, 1.05], BRASS) for x in (-0.25, 0.0, 0.25)]
    return piece('Lens-smoking shed', F, 'workplace', 2.0, 1.9, 2.95, parts)


def noon_wagon():
    return piece('Noon-train wagon', F, 'prop', 2.2, 4.8, 2.4, wagon(0, 0, yaw=0))


if __name__ == '__main__':
    print(write_kit('serai',
        'Modular pieces for the Blind Caravan (Blind Serai). Same frame and shapes as data/kits/steampunk.json: '
        'x along width w, y up from the settled base, z along depth d (front = +z). Generated by '
        'tools/kitgen/serai.py. ember_seam and cold_seam parts glow. The same records drive the browser engine, '
        'the Blender script and the SlipCurve Digital Twin scene.',
        {'caravan_serai': caravan_serai(), 'gourd_post': gourd_post(), 'compass_stone': compass_stone(),
         'road_drum': road_drum(), 'mule_rail': mule_rail(), 'salt_packing': salt_packing(),
         'lens_shed': lens_shed(), 'noon_wagon': noon_wagon()}))

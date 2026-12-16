"""Chain kit: the Chain Divers (chain_divers), Anchor Field.

The Divers walk down chains to bring lost cargo up through the silt, with
sailcloth tied round the mouth before a dive. The landmark is a chain
tower, a riveted lattice over a silt pit with a jib arm and a hanging
chain run down into the mud, a winch drum at its foot and a lamp at the
top. The repeated sign is the anchor post: an anchor driven fluke-down
into the silt with its chain looped round a bollard. The work is chain
walking, storm netting, weather scholarship, freight examining and night
ferrying.

Run: python3 tools/kitgen/chain.py
"""
from kitgen import bar, box, cyl, part, piece, write_kit

F = 'chain_divers'
RUST, IRON, PLATE, WOOD = 'heavy_rust', 'rust_streak_iron', 'riveted_plate', 'rotting_wood'
MUD, CLOTH, LAMP = 'mud', 'linen_plaster', 'ember_seam'


def chain(x, y_top, y_bot, z=0.0, link=0.34, dia=0.12):
    """Alternating links stacked down a vertical line, each overlapping the next."""
    parts, y, k = [], y_top, 0
    while y > y_bot:
        rot = [0, 90 if k % 2 else 0, 0]
        parts.append(part('ring', [link * 0.62, link, dia], [x, y - link / 2, z], RUST, rot))
        y -= link * 0.8
        k += 1
    return parts


def chain_tower():
    parts = [box([7.0, 0.5, 7.0], [0, 0.25, 0], 'ruined_stone')]
    h = 15.0
    for sx in (-1.6, 1.6):
        for sz in (-1.6, 1.6):
            parts.append(box([0.4, h - 0.5, 0.4], [sx, 0.5 + (h - 0.5) / 2, sz], PLATE))
    for y in (4.0, 8.0, 12.0):
        s = 1.6
        parts.append(box([s * 2 + 0.3, 0.22, 0.22], [0, y, s], IRON))
        parts.append(box([s * 2 + 0.3, 0.22, 0.22], [0, y, -s], IRON))
        parts.append(box([0.22, 0.22, s * 2 + 0.3], [s, y, 0], IRON))
        parts.append(box([0.22, 0.22, s * 2 + 0.3], [-s, y, 0], IRON))
        for sz in (-s, s):
            parts.append(bar((-s, y - 4.0 + 0.5 if y == 4.0 else y - 4.0), (s, y), 0.16, IRON, z=sz))
    parts.append(box([2.8, 0.5, 2.8], [0, h + 0.25, 0], PLATE))
    # the jib reaches out over the silt pit in front of the tower
    parts.append(box([0.4, 0.5, 6.2], [0, h + 0.75, 3.1], PLATE))
    parts.append(box([0.6, 0.6, 0.6], [0, h + 0.4, 5.9], IRON))
    parts += chain(0, h + 0.1, 1.0, z=5.9)
    # the silt pit the chain runs down into, rimmed with planks
    parts.append(box([3.0, 0.3, 3.0], [0, 0.15, 5.9], MUD))
    for dz, dx, w, d in ((-1.6, 0, 3.4, 0.25), (1.6, 0, 3.4, 0.25), (0, -1.6, 0.25, 3.4), (0, 1.6, 0.25, 3.4)):
        parts.append(box([w, 0.4, d], [dx, 0.2, 5.9 + dz], WOOD))
    # the winch drum and its frame beside the base
    parts.append(box([0.3, 1.6, 1.6], [-3.0, 0.8, 1.6], IRON))
    parts.append(box([0.3, 1.6, 1.6], [-4.6, 0.8, 1.6], IRON))
    parts.append(part('cylx', [1.4, 1.1, 1.1], [-3.8, 1.3, 1.6], RUST))
    # sailcloth hung to dry on the tower, the cloth tied round a diver's mouth
    parts.append(box([1.6, 2.2, 0.05], [0, 5.6, -1.85], CLOTH))
    parts.append(cyl(0.55, 0.7, [0, h + 0.85, 0], LAMP))
    parts += [cyl(0.08, 0.75, [x, h + 0.87, z], IRON) for x in (-0.5, 0.5) for z in (-0.5, 0.5)]
    parts.append(part('cone', [1.4, 0.6, 1.4], [0, h + 1.5, 0], RUST))
    return piece('Chain tower of the Chain Divers', F, 'landmark', 9.6, 9.2, h + 2.3, parts)


def anchor_post():
    parts = [box([1.6, 0.2, 1.6], [0, 0.1, 0], MUD),
             cyl(0.22, 2.2, [0, 1.2, 0], RUST),
             part('ring', [0.5, 0.5, 0.1], [0, 2.4, 0], RUST),
             box([1.4, 0.24, 0.24], [0, 0.4, 0], RUST, [0, 0, 18]),
             box([0.9, 0.2, 0.2], [0, 1.9, 0], RUST),
             cyl(0.4, 0.7, [0.9, 0.35, 0.25], IRON)]
    # the anchor's chain runs taut from the ring down to the bollard
    parts.append(bar((0.05, 2.3), (0.9, 0.7), 0.09, RUST, z=0.25))
    return piece('Anchor post', F, 'prop', 1.6, 1.6, 2.7, parts)


def storm_net():
    parts = [cyl(0.14, 2.6, [x, 1.3, 0], WOOD) for x in (-1.5, 1.5)]
    parts.append(box([3.2, 0.12, 0.12], [0, 2.55, 0], WOOD))
    parts.append(box([2.9, 2.0, 0.04], [0, 1.45, 0], 'cable_bundle'))
    parts.append(box([1.0, 0.5, 0.7], [2.2, 0.25, 0.4], WOOD))
    return piece('Storm net frame', F, 'workplace', 3.4, 0.9, 2.7, parts)


def freight_table():
    parts = [box([2.0, 0.12, 1.0], [0, 0.9, 0], WOOD)]
    parts += [cyl(0.1, 0.85, [x, 0.42, z], WOOD) for x in (-0.9, 0.9) for z in (-0.4, 0.4)]
    parts.append(box([0.7, 0.5, 0.5], [-0.5, 1.21, 0], PLATE))
    parts.append(box([0.4, 0.3, 0.4], [0.5, 1.11, 0.1], MUD))
    parts.append(box([1.0, 0.8, 0.8], [1.6, 0.4, 0.4], RUST))
    return piece('Freight examining table', F, 'workplace', 2.6, 1.2, 1.5, parts)


def weather_mast():
    parts = [box([1.2, 0.2, 1.2], [0, 0.1, 0], 'ruined_stone'), cyl(0.14, 3.6, [0, 2.0, 0], IRON),
             box([1.2, 0.08, 0.08], [0, 3.6, 0], IRON),
             part('cone', [0.24, 0.3, 0.24], [0.6, 3.75, 0], 'tarnished_brass'),
             part('cone', [0.24, 0.3, 0.24], [-0.6, 3.75, 0], 'tarnished_brass'),
             box([0.5, 0.6, 0.4], [0, 1.1, 0.25], WOOD), cyl(0.16, 0.2, [0, 1.5, 0.25], 'tarnished_brass')]
    return piece('Weather mast', F, 'workplace', 1.4, 1.2, 4.0, parts)


def night_skiff():
    parts = [box([1.0, 0.5, 0.4], [x, 0.25, 0], 'ruined_stone') for x in (-1.3, 1.3)]
    parts.append(box([3.6, 0.6, 1.3], [0, 0.8, 0], WOOD))
    parts.append(box([3.2, 0.1, 1.0], [0, 1.12, 0], 'moss_timber'))
    parts.append(cyl(0.06, 1.0, [1.5, 1.6, 0], IRON))
    parts.append(cyl(0.2, 0.25, [1.5, 2.2, 0], LAMP))
    return piece('Night ferry skiff on blocks', F, 'workplace', 3.6, 1.4, 2.35, parts)


if __name__ == '__main__':
    print(write_kit('chain',
        'Modular pieces for the Chain Divers (Anchor Field). Same frame and shapes as data/kits/steampunk.json: '
        'x along width w, y up from the settled base, z along depth d (front = +z). Generated by '
        'tools/kitgen/chain.py. ember_seam parts glow. The same records drive the browser engine, the Blender '
        'script and the SlipCurve Digital Twin scene.',
        {'chain_tower': chain_tower(), 'anchor_post': anchor_post(), 'storm_net': storm_net(),
         'freight_table': freight_table(), 'weather_mast': weather_mast(), 'night_skiff': night_skiff()}))

"""Pane kit: the Glass Witnesses and the Black Signal, Mirror-Salt Court.

The Glass Witnesses ring a disputed site with polished salt panes, and a
petitioner swears to a reflection. Their landmark is the pane court: a
ring of tall salt-framed panes, glaring pale, around a cracked stone, a
kneeling stone for the petitioner and the court's lectern. One pane is
cracked, and through the crack runs a single cable and a red seam: the
Black Signal is behind it. Their repeated sign is the witness pane, one
pane on a stand with its raised-ink tablet. Their work is court
shorthand, raised-ink reading, silversmithing and wedding-mirror custody.

The Black Signal plays behind the cracked pane. Cyan ribbon brings the
touch of a hundred distant hands, fuchsia ribbon carries the audience's
commands back. Their landmark is the pane theatre: a black stage house
fronted by a huge cracked pane, the black stair climbing its flank to a
signal mast, the two ribbons strung from the mast. Their repeated sign is
the ribbon mast. Their work is conducting, pulse keeping, borrowed hands,
cage singing and keeping the signature ledgers.

Run: python3 tools/kitgen/pane.py
"""
from kitgen import bar, box, cyl, part, piece, write_kit

GW, BS = 'glass_witnesses', 'black_signal'
SALT, STONE, WOOD = 'salt_white_stone', 'ruined_stone', 'timber_planks'
GLARE, RED = 'cold_seam', 'ember_seam'
BLACK, OBSID, CONC, CABLE = 'blackened_metal', 'demonic_obsidian', 'spalling_concrete', 'cable_bundle'
CYAN, PINK = 'cyan_seam', 'fuchsia_seam'


def pane(x, z, yaw, w=1.6, h=3.2, glare=GLARE):
    """A salt-framed pane standing on a plinth, its face glaring."""
    import math
    parts = [box([w + 0.4, 0.4, 0.6], [x, 0.2, z], SALT, [0, yaw, 0]),
             box([w + 0.3, h + 0.3, 0.16], [x, 0.4 + (h + 0.3) / 2, z], SALT, [0, yaw, 0])]
    nx, nz = math.sin(math.radians(yaw)), math.cos(math.radians(yaw))
    parts.append(box([w, h, 0.04], [x + nx * 0.1, 0.55 + h / 2, z + nz * 0.1], glare, [0, yaw, 0]))
    return parts


def pane_court():
    import math
    parts = [box([4.0, 0.3, 3.0], [0, 0.15, 0], STONE, [0, 14, 0]),
             box([0.5, 0.06, 2.6], [0.3, 0.33, 0], 'blackened_metal', [0, 40, 0])]
    # eight panes in a ring, all facing the disputed stone
    for k in range(8):
        a = k / 8 * 2 * math.pi
        x, z = math.sin(a) * 7.0, math.cos(a) * 7.0
        yaw = math.degrees(a) + 180
        if k == 3:
            # the cracked pane: a red seam and one cable through the crack
            parts += pane(x, z, yaw, glare=GLARE)[:2]
            parts.append(box([0.7, 3.2, 0.04], [x - 0.42 * math.cos(a), 2.15, z + 0.42 * math.sin(a)], GLARE, [0, yaw, 0]))
            parts.append(box([0.06, 3.1, 0.06], [x, 2.15, z], RED, [0, yaw, 6]))
            parts.append(box([0.12, 0.12, 2.4], [x + math.sin(a) * 1.3, 0.5, z + math.cos(a) * 1.3], CABLE, [0, yaw, 0]))
        else:
            parts += pane(x, z, yaw)
    # the petitioner's kneeling stone and the court lectern
    parts.append(box([0.8, 0.35, 0.6], [0, 0.175, 2.6], STONE))
    parts.append(box([0.7, 1.2, 0.5], [0, 0.6, -3.0], WOOD))
    parts.append(box([0.9, 0.08, 0.7], [0, 1.24, -3.0], WOOD, [-14, 0, 0]))
    return piece('Pane court of the Glass Witnesses', GW, 'landmark', 16.0, 16.0, 4.2, parts)


def witness_pane():
    parts = pane(0, 0, 0, w=1.0, h=2.0)
    parts.append(box([0.6, 0.8, 0.3], [0.9, 0.4, 0.3], STONE))
    parts.append(box([0.5, 0.06, 0.4], [0.9, 0.83, 0.3], SALT, [-10, 0, 0]))
    return piece('Witness pane', GW, 'prop', 1.6, 0.8, 3.0, parts)


def shorthand_desk():
    parts = [box([1.6, 0.08, 0.8], [0, 0.85, 0], WOOD)]
    parts += [cyl(0.08, 0.82, [x, 0.41, z], WOOD) for x in (-0.7, 0.7) for z in (-0.3, 0.3)]
    parts += [box([0.5, 0.02, 0.36], [-0.3, 0.9, 0], 'linen_plaster'), box([0.3, 0.2, 0.3], [0.5, 0.99, -0.1], SALT)]
    parts += [box([0.45, 0.45, 0.45], [0, 0.225, 0.8], WOOD)]
    return piece('Court shorthand desk', GW, 'workplace', 1.6, 1.3, 1.1, parts)


def silversmith_bench():
    parts = [box([1.8, 0.9, 0.8], [0, 0.45, 0], WOOD), box([0.5, 0.5, 0.5], [-0.5, 1.15, 0], 'rust_streak_iron'),
             cyl(0.3, 0.2, [0.4, 1.0, 0], 'tarnished_brass'), box([0.4, 0.04, 0.3], [0.4, 1.12, 0], GLARE),
             box([0.4, 0.3, 0.4], [-0.5, 1.55, 0], RED)]
    return piece('Silversmith bench', GW, 'workplace', 1.8, 0.8, 1.7, parts)


def mirror_cabinet():
    parts = [box([1.4, 2.2, 0.6], [0, 1.1, 0], WOOD), box([1.2, 1.9, 0.04], [0, 1.15, 0.32], GLARE),
             box([0.1, 1.9, 0.08], [0, 1.15, 0.33], WOOD), box([0.2, 0.2, 0.1], [0.25, 1.1, 0.36], 'tarnished_brass')]
    return piece('Wedding-mirror cabinet', GW, 'workplace', 1.4, 0.7, 2.2, parts)


def pane_theatre():
    parts = [box([12.0, 8.0, 9.0], [0, 4.0, -1.5], BLACK), box([12.6, 0.6, 9.6], [0, 8.3, -1.5], OBSID)]
    # the great cracked pane across the front, the crack lit in both colours
    parts.append(box([10.0, 6.0, 0.3], [0, 3.6, 3.1], SALT))
    parts.append(box([4.4, 5.4, 0.05], [-2.4, 3.6, 3.27], GLARE))
    parts.append(box([4.4, 5.4, 0.05], [2.6, 3.6, 3.27], GLARE))
    parts.append(box([0.12, 5.4, 0.05], [0.0, 3.6, 3.3], CYAN, [0, 0, 5]))
    parts.append(box([0.12, 5.4, 0.05], [0.25, 3.6, 3.31], PINK, [0, 0, -4]))
    # the black stair up the right flank, one block per tread
    for k in range(14):
        h = 0.55 * (k + 1)
        parts.append(box([1.4, h, 0.6], [6.7, h / 2, 2.6 - k * 0.6], BLACK))
    # the signal mast on the roof and the two ribbons strung from it
    parts.append(cyl(0.3, 7.0, [4.0, 12.1, -4.0], BLACK))
    parts.append(box([2.4, 0.2, 0.2], [4.0, 15.4, -4.0], BLACK))
    parts.append(bar((3.0, 15.3), (-5.6, 8.6), 0.08, CYAN, z=-4.0))
    parts.append(bar((5.0, 15.3), (5.8, 8.6), 0.08, PINK, z=-4.0))
    return piece('Pane theatre of the Black Signal', BS, 'landmark', 14.8, 9.6, 15.6, parts)


def ribbon_mast():
    parts = [box([1.0, 0.3, 1.0], [0, 0.15, 0], CONC), cyl(0.16, 4.0, [0, 2.3, 0], BLACK),
             box([1.4, 0.12, 0.12], [0, 4.2, 0], BLACK),
             box([0.06, 2.6, 0.02], [-0.6, 2.9, 0.08], CYAN), box([0.06, 2.6, 0.02], [0.6, 2.9, 0.08], PINK)]
    return piece('Ribbon mast', BS, 'prop', 1.4, 1.0, 4.3, parts)


def conductor_podium():
    parts = [box([1.2, 0.6, 1.2], [0, 0.3, 0], OBSID), box([0.5, 1.1, 0.3], [0, 1.15, -0.4], BLACK),
             box([0.7, 0.05, 0.5], [0, 1.72, -0.3], BLACK, [-20, 0, 0]),
             box([0.04, 0.5, 0.04], [0.3, 1.95, -0.3], CYAN)]
    return piece('Conductor podium', BS, 'workplace', 1.2, 1.2, 2.2, parts)


def singing_cage():
    import math
    parts = [box([1.6, 0.2, 1.6], [0, 0.1, 0], BLACK), box([1.6, 0.15, 1.6], [0, 2.4, 0], BLACK)]
    for k in range(10):
        a = k / 10 * 2 * math.pi
        parts.append(cyl(0.05, 2.2, [math.sin(a) * 0.72, 1.3, math.cos(a) * 0.72], 'rust_streak_iron'))
    parts.append(box([0.4, 0.06, 0.06], [0, 2.1, 0.74], PINK))
    return piece('Singing cage', BS, 'workplace', 1.6, 1.6, 2.5, parts)


def hand_rig():
    parts = [box([1.2, 0.3, 0.8], [0, 0.15, 0], CONC), cyl(0.12, 1.4, [0, 1.0, 0], BLACK),
             box([1.6, 0.12, 0.12], [0, 1.7, 0], BLACK)]
    for x in (-0.7, -0.35, 0.35, 0.7):
        parts.append(box([0.1, 0.5, 0.1], [x, 1.42, 0], BLACK))
        parts.append(box([0.16, 0.2, 0.06], [x, 1.07, 0], 'linen_plaster'))
    parts.append(box([0.08, 0.08, 1.4], [0, 0.34, 0.9], CABLE))
    return piece('Borrowed-hand rig', BS, 'workplace', 1.6, 1.6, 1.8, parts)


def signature_ledger():
    parts = [box([1.0, 1.0, 0.6], [0, 0.5, 0], OBSID), box([0.9, 0.08, 0.6], [0, 1.04, 0], 'linen_plaster', [-8, 0, 0]),
             box([0.06, 0.06, 0.9], [0.4, 0.7, 0.3], 'rust_streak_iron', [35, 0, 0])]
    return piece('Signature ledger chained open', BS, 'workplace', 1.0, 0.8, 1.2, parts)


if __name__ == '__main__':
    print(write_kit('pane',
        'Modular pieces for the Glass Witnesses and the Black Signal (Mirror-Salt Court). Same frame and shapes as '
        'data/kits/steampunk.json: x along width w, y up from the settled base, z along depth d (front = +z). '
        'Generated by tools/kitgen/pane.py. cold_seam, ember_seam, cyan_seam and fuchsia_seam parts glow. The same '
        'records drive the browser engine, the Blender script and the SlipCurve Digital Twin scene.',
        {'pane_court': pane_court(), 'witness_pane': witness_pane(), 'shorthand_desk': shorthand_desk(),
         'silversmith_bench': silversmith_bench(), 'mirror_cabinet': mirror_cabinet(),
         'pane_theatre': pane_theatre(), 'ribbon_mast': ribbon_mast(), 'conductor_podium': conductor_podium(),
         'singing_cage': singing_cage(), 'hand_rig': hand_rig(), 'signature_ledger': signature_ledger()}))

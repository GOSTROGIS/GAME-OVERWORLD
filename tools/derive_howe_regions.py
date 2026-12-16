#!/usr/bin/env python3
"""Walk regions for the head of Howe Sound, cut from the proof skeleton.

The proof skeleton (data/proof-howe-sound.json) already holds the baked
OpenStreetMap geometry for the whole head of the sound: Squamish,
Brackendale and Britannia Beach, with its heightmap in
data/proof-heightmap.json. The walk engine centres a region on its
skeleton origin and clips to the play radius, so each settlement gets
its own copy with every coordinate shifted to put that settlement at
the origin. No new capture: the same ODbL geometry, re-centred.

  hearthmere   Squamish          ember_ledger, bell_wardens,
                                 league_of_remaining_hands
  rootshade    Brackendale       root_choir
  ember-gate   Britannia Beach   ash_porters

Writes data/regions/<slug>-skeleton.json and <slug>-heightmap.json and
a re-centred copy of the HOLLOW-MARCH-LAYERS howe-sound layers to
build/layers/<slug>.json for baking quarters (HM_LAYERS).

Run: python3 tools/derive_howe_regions.py
"""
import json
import math
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
LAYERS = pathlib.Path('/home/claude/gostrogis/hollow-march-layers/data/howe-sound.json')

REGIONS = {
    'hearthmere': ('Squamish', 'Hearthmere'),
    'rootshade': ('Brackendale', 'Rootshade'),
    'ember-gate': ('Britannia Beach', 'Ember Gate'),
}


def shift_pts(pts, dx, dy):
    return [[x - dx, y - dy] for x, y in pts]


def main():
    skel = json.loads((ROOT / 'data/proof-howe-sound.json').read_text())
    hm = (ROOT / 'data/proof-heightmap.json').read_text()
    lat0, lon0 = skel['origin']['lat'], skel['origin']['lon']
    kx, ky = 111320 * math.cos(math.radians(lat0)), 110540
    settle = {s['name']: s for s in skel['settlements']}
    layers = json.loads(LAYERS.read_text()) if LAYERS.exists() else None
    out_layers = ROOT / 'build/layers'
    out_layers.mkdir(parents=True, exist_ok=True)
    for slug, (town, title) in REGIONS.items():
        s = settle[town]
        # exact offset from the proof origin, from lat/lon, metres
        dx = round((s['lon'] - lon0) * kx)
        dy = round((s['lat'] - lat0) * ky)
        r = {
            'region': slug,
            'title': f'{title} — head of Howe Sound',
            'origin': {'lat': s['lat'], 'lon': s['lon']},
            'bbox': skel['bbox'],
            'units': skel['units'],
            'counts': skel['counts'],
            'buildings': [dict(b, p=shift_pts(b['p'], dx, dy)) for b in skel['buildings']],
            'roads': [dict(rd, p=shift_pts(rd['p'], dx, dy)) for rd in skel['roads']],
            'waterPolygons': [shift_pts(p, dx, dy) for p in skel['waterPolygons']],
            'waterLines': [shift_pts(p, dx, dy) for p in skel['waterLines']],
            'coastline': [shift_pts(p, dx, dy) for p in skel['coastline']],
            'forest': [shift_pts(p, dx, dy) for p in skel['forest']],
            'settlements': [dict(o, x=o['x'] - dx, y=o['y'] - dy, **({'inworld': REGIONS_BY_TOWN.get(o['name'])}
                                                                    if REGIONS_BY_TOWN.get(o['name']) else {}))
                            for o in skel['settlements']],
            'source': 'Re-centred from data/proof-howe-sound.json (OpenStreetMap, ODbL) by tools/derive_howe_regions.py',
        }
        (ROOT / f'data/regions/{slug}-skeleton.json').write_text(json.dumps(r, separators=(',', ':')))
        (ROOT / f'data/regions/{slug}-heightmap.json').write_text(hm)
        if layers:
            lx = round((s['lon'] - layers['origin']['lon']) * 111320 * math.cos(math.radians(layers['origin']['lat'])))
            ly = round((s['lat'] - layers['origin']['lat']) * 110540)
            L = dict(layers, slug=slug, origin={'lat': s['lat'], 'lon': s['lon']},
                     lines=[dict(l, p=shift_pts(l['p'], lx, ly)) for l in layers['lines']],
                     points=[dict(p, p=[p['p'][0] - lx, p['p'][1] - ly]) for p in layers['points']])
            (out_layers / f'{slug}.json').write_text(json.dumps(L, separators=(',', ':')))
        print(f'{slug}: {town} at offset ({dx}, {dy}) m, {len(r["buildings"])} buildings')


REGIONS_BY_TOWN = {town: title for _, (town, title) in REGIONS.items()}

if __name__ == '__main__':
    main()

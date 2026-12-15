#!/usr/bin/env python3
"""Chunk data packs (format-5 gate, docs/world-build.md step 20).

Splits a dense region skeleton into 500 m chunk packs under
data/packs/<slug>/ so the walk world fetches only the chunks near
the player instead of a 6-16 MB skeleton whole. Encoding is
compact flat arrays; js/world/data.js expands packs back into the
same format-4-shaped section records the sparse adapter produces.

  index.json        origin, settlements, chunk list + counts
  <cx>_<cy>.json    one chunk: buildings [h, x,y,x,y...],
                    roads [class, x,y...] (split at chunk seams),
                    waterPolygons / waterLines / forest flat rings

Buildings bucket by centroid (same rule as builders.bucket);
roads and water lines are cut into per-chunk sub-polylines so a
street is present in every chunk it crosses. Source data is the
baked OSM skeleton already in this repo (ODbL, see
data/ODBL-NOTICE.md); packs are a re-encoding, no new capture.

Usage: python3 tools/build_packs.py [slug ...]   (default: dense five)
"""
import json
import os
import sys
from collections import defaultdict

CHUNK = 500
DENSE = ['washhouse-row', 'rushlight-fen', 'sluice-chapel',
         'anchor-field', 'pale-measure']
ROOT = os.path.join(os.path.dirname(__file__), '..')


def key(x, y):
    return (int(x // CHUNK), int(y // CHUNK))


def flat(pts):
    out = []
    for x, y in pts:
        out += [x, y]
    return out


def centroid(pts):
    return (sum(p[0] for p in pts) / len(pts),
            sum(p[1] for p in pts) / len(pts))


def split_line(pts):
    """Yield (chunk, sub-polyline) cutting at chunk seams. Each
    segment goes to the chunk of its midpoint; consecutive
    segments in one chunk stay one polyline, seam points shared."""
    if len(pts) < 2:
        return
    cur_key, cur = None, [pts[0]]
    for a, b in zip(pts, pts[1:]):
        k = key((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        if cur_key is None:
            cur_key = k
        if k != cur_key:
            if len(cur) > 1:
                yield cur_key, cur
            cur_key, cur = k, [a]
        cur.append(b)
    if len(cur) > 1:
        yield cur_key, cur


def build(slug):
    src = os.path.join(ROOT, 'data/regions', f'{slug}-skeleton.json')
    skel = json.load(open(src))
    packs = defaultdict(lambda: {'buildings': [], 'roads': [],
                                 'waterPolygons': [], 'waterLines': [],
                                 'forest': []})
    for b in skel['buildings']:
        cx, cy = centroid(b['p'])
        packs[key(cx, cy)]['buildings'].append([b.get('h', 0)] + flat(b['p']))
    for r in skel['roads']:
        for k, sub in split_line(r['p']):
            packs[k]['roads'].append([r.get('c', 'residential')] + flat(sub))
    for p in skel['waterPolygons']:
        if len(p) > 2:
            packs[key(*centroid(p))]['waterPolygons'].append(flat(p))
    for p in skel['waterLines']:
        for k, sub in split_line(p):
            packs[k]['waterLines'].append(flat(sub))
    for p in skel['forest']:
        if len(p) > 2:
            packs[key(*centroid(p))]['forest'].append(flat(p))

    outdir = os.path.join(ROOT, 'data/packs', slug)
    os.makedirs(outdir, exist_ok=True)
    chunks, total = [], 0
    for (cx, cy), pack in sorted(packs.items()):
        if not any(pack.values()):
            continue
        body = json.dumps({'chunk': [cx, cy], **pack},
                          separators=(',', ':'))
        with open(os.path.join(outdir, f'{cx}_{cy}.json'), 'w') as f:
            f.write(body)
        chunks.append([cx, cy, len(pack['buildings'])])
        total += len(body)
    index = {
        'slug': slug, 'chunkSize': CHUNK,
        'origin': skel['origin'], 'settlements': skel['settlements'],
        'counts': skel['counts'], 'chunks': chunks,
        'source': f'data/regions/{slug}-skeleton.json',
        'licence': 'ODbL 1.0 (OpenStreetMap contributors); see data/ODBL-NOTICE.md',
    }
    with open(os.path.join(outdir, 'index.json'), 'w') as f:
        json.dump(index, f, separators=(',', ':'))
    print(f'{slug}: {len(chunks)} packs, {total/1e6:.2f} MB total, '
          f'max {max(c[2] for c in chunks)} buildings/chunk')


if __name__ == '__main__':
    for slug in (sys.argv[1:] or DENSE):
        build(slug)

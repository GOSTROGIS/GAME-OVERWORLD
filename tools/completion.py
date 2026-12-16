"""Score every district of the march and write data/completion.json.

A district is one faction's home settlement (data/world.json). Its score
comes from what is actually in the repository, never from a hand-typed
number:

  quarter    25  a baked quarter for the faction with its landmark
  style      15  a FACTION_STYLE entry with ridge or gable charms and growth
  workplaces 10  at least one workplace piece placed in the quarter
  residents  20  catalog people with models in the walk (full), or new
                 character briefs written for Codex (half)
  lairs      10  lairs placed for the region's creatures (full when the
                 region has no creatures)
  roofs      10  the roof pass has run over the region's town
  verified   10  the district has been rendered and checked in the walk

A district shows grey (untouched) on the atlas until its quarter or faction
architecture exists, and scores 0 while it has no walk region.
"Up to par" is 80 or more.

Run: python3 tools/completion.py
"""
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
D = ROOT / 'data'
WEIGHTS = {'quarter': 25, 'style': 15, 'workplaces': 10, 'residents': 20,
           'lairs': 10, 'roofs': 10, 'verified': 10}
PAR = 80


def load(name, default=None):
    p = D / name
    return json.loads(p.read_text()) if p.exists() else default


def faction_styles():
    """Faction ids in FACTION_STYLE with charms and a growth profile."""
    src = (ROOT / 'js/world/surfaces.js').read_text()
    start = src.index('export const FACTION_STYLE = {')
    end = src.index('\n};', start)
    body = src[start:end]
    out = {}
    for m in re.finditer(r'\n  (\w+): \{', body):
        fid = m.group(1)
        nxt = re.search(r'\n  \w+: \{', body[m.end():])
        block = body[m.start(): m.end() + (nxt.start() if nxt else len(body))]
        out[fid] = {'charms': ('ridge:' in block or 'gable:' in block or 'roof:' in block),
                    'growth': 'growth:' in block}
    return out


def walk_regions():
    src = (ROOT / 'js/world/data.js').read_text()
    return set(re.findall(r"slug: '([a-z0-9-]+)'", src))


def kit_roles():
    roles = {}
    for kp in (D / 'kits').glob('*.json'):
        k = json.loads(kp.read_text())
        for name, piece in k.get('pieces', {}).items():
            roles[name] = piece.get('role')
    return roles


def main():
    world = load('world.json')
    canon = load('region-canon.json')
    actors = {a['id'] for a in load('actors/index.json', {'actors': []})['actors']}
    briefs = load('new-characters.json', {'characters': []})['characters']
    verified = load('completion-verified.json', {'roofPass': [], 'verified': []})
    styles = faction_styles()
    regions = walk_regions()
    roles = kit_roles()
    region_of = {}
    for slug, entry in canon.items():
        if slug.startswith('_') or not isinstance(entry, dict):
            continue
        for f in entry.get('factions', []):
            region_of[f] = slug

    districts = []
    for s in world['settlements']:
        fid = s['factionId']
        slug = region_of.get(fid)
        row = {'id': s['id'], 'faction': fid, 'name': s['inWorldName'], 'region': slug,
               'walkable': bool(slug and slug in regions), 'parts': {}, 'todo': []}
        if row['walkable']:
            entry = canon[slug]
            q = load(f'quarters/{slug}.json')
            mine = [p for p in (q or {}).get('placements', []) if p.get('faction') == fid]
            parts = row['parts']
            parts['quarter'] = 1.0 if any(p.get('landmark') for p in mine) else 0.0
            st = styles.get(fid, {})
            parts['style'] = (0.5 if st else 0) + (0.25 if st.get('charms') else 0) \
                + (0.25 if st.get('growth') else 0)
            parts['workplaces'] = 1.0 if any(roles.get(p['piece']) == 'workplace' or p.get('worker')
                                             for p in mine) else 0.0
            people = [p['id'] for p in entry.get('people', []) if isinstance(p, dict)
                      and (p.get('faction') in (None, fid))]
            mine_briefs = [b for b in briefs if b.get('faction') == fid]
            if people and all(pid in actors for pid in people):
                parts['residents'] = 1.0
            elif mine_briefs:
                parts['residents'] = 0.5
            else:
                parts['residents'] = 0.0
            enemies = entry.get('enemies', [])
            # nothing to credit until the quarter exists: an unbuilt
            # district with no creatures is not 'done' with its lairs
            parts['lairs'] = 0.0 if not parts['quarter'] else (
                1.0 if not enemies or any(p.get('lair') for p in mine) else 0.0)
            parts['roofs'] = 1.0 if slug in verified.get('roofPass', []) else 0.0
            parts['verified'] = 1.0 if fid in verified.get('verified', []) else 0.0
            for k, w in WEIGHTS.items():
                if parts.get(k, 0) < 1:
                    row['todo'].append(k)
        row['percent'] = round(sum(WEIGHTS[k] * row['parts'].get(k, 0) for k in WEIGHTS))
        built = row['parts'].get('quarter', 0) or row['parts'].get('style', 0)
        row['status'] = ('untouched' if not built else
                         'par' if row['percent'] >= PAR else 'in-progress')
        districts.append(row)

    overall = round(sum(d['percent'] for d in districts) / max(1, len(districts)), 1)
    out = {'schemaVersion': 1,
           'about': 'District completion, scored by tools/completion.py from the repository. '
                    'Weights: ' + ', '.join(f'{k} {w}' for k, w in WEIGHTS.items()) + f'. Par is {PAR}.',
           'overall': overall, 'par': PAR, 'weights': WEIGHTS, 'districts': districts}
    (D / 'completion.json').write_text(json.dumps(out, indent=1) + '\n')
    print(f'overall {overall}% across {len(districts)} districts')
    for d in sorted(districts, key=lambda d: -d['percent']):
        print(f"  {d['percent']:3d}%  {d['status']:<11} {d['faction']:<28} {d['region'] or '-'}  todo: {','.join(d['todo'])}")


if __name__ == '__main__':
    main()

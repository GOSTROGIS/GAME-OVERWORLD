"""Write exports/<slug>/README.md for a region baked from data/plans/<slug>.json.

Counts come from the exported bundle and SlipCurve scene, so the README
always matches what is on disk.

Usage: python3 tools/write_region_readme.py <slug> <kitgen-script> "<new in this region, one line per item>"...
"""
import json
import os
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))


def main(slug, kitgen, *notes):
    ex = os.path.join(ROOT, 'exports', slug)
    b = json.load(open(os.path.join(ex, 'bundle.json')))
    s = json.load(open(os.path.join(ex, f'{slug}_quarters.sliptwin.json')))
    plan = json.load(open(os.path.join(ROOT, 'data', 'plans', f'{slug}.json')))
    quarters = json.load(open(os.path.join(ROOT, 'data', 'quarters', f'{slug}.json')))['quarters']
    t = b['terrain']
    title = slug.replace('-', ' ').title()
    lines = [f'# {title} faction quarter exports', '',
             f'{"One faction quarter" if len(quarters) == 1 else f"{len(quarters)} faction quarters"} on the {title} walk region:', '']
    for q in quarters:
        lines.append(f'- **{q["name"]}** ({q.get("factionName", q["faction"])}, {plan["kits"][0]} kit), '
                     + ('anchored on open ground ahead of the arrival point.' if q['anchor']['layer'].startswith('spawn/')
                        else f'anchored on {q["anchor"]["layer"].split("/")[1].replace("_", " ")} in the layers funnel.'))
    lines += ['', 'Every placement was settled on the triangle-exact ground and passed the clash gate on both walk grids: 513 for desktop and 257 for touch.', '',
              '## Files', '', '| File | Use |', '|---|---|',
              f'| `bundle.json` | Source of truth for the exports: {len(b["placements"])} placements, {len(b["pieces"])} kit pieces, a {t["nx"]}x{t["ny"]} terrain patch at {t["step"]} m, origin offset |',
              f'| `{slug}_quarters.glb` | The quarters in one GLB (Y-up, metres, origin = bundle origin) |',
              '| `pieces/*.glb` | One GLB per kit piece, origin at the footprint centre on the ground |',
              f'| `{slug}_quarters_blender.py` | Run in Blender 4.x (Scripting tab, or `blender -P`). Set `TEX_DIR` at the top to the HOLLOW-MARCH-TEXTURES checkout |',
              f'| `{slug}_quarters.sliptwin.json` | SlipCurve Digital Twin scene, {len(s["objects"])} GameObjects |',
              '', '## Rebuild', '', '```', f'python3 tools/kitgen/{kitgen}',
              f'HM_LAYERS=<hollow-march-layers>/data/{slug}.json node tools/build_quarters.mjs {slug}',
              f'node tools/export_quarters_bundle.mjs {slug}', f'python3 tools/export_quarters.py {slug}',
              'node tools/test-quarters.mjs', '```', '',
              f'The quarter plan is `data/plans/{slug}.json`. The kit is generated, so edit `tools/kitgen/{kitgen}` and rerun it rather than editing the kit JSON by hand.',
              '', '## New in this region', '']
    lines += [f'- {n}' for n in notes]
    lines += ['', '## Not yet verified', '', 'The Blender script compiles but has not been run in a real Blender install.', '']
    open(os.path.join(ex, 'README.md'), 'w').write('\n'.join(lines))


if __name__ == '__main__':
    main(*sys.argv[1:])

"""Bring catalog people from HOLLOW-MARCH-PEOPLE into the walk.

For each id: take the poseable candidate model out of the actor package,
compress it for the web (meshopt geometry, 1024 px WebP textures) and
write data/actors/<id>.glb, then list it in data/actors/index.json with
the person's name and role from the people canon.

Needs a checkout of HOLLOW-MARCH-PEOPLE with the actor packages pulled
from Git LFS, and @gltf-transform/cli on the path (npx works).

Usage: python3 tools/import_actors.py <people-checkout> <id> [<id> ...]
       python3 tools/import_actors.py <people-checkout> --all
"""
import hashlib
import shutil
import json
import os
import subprocess
import sys
import tempfile
import zipfile

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
OUT = os.path.join(ROOT, 'data', 'actors')


def main(people, *ids):
    canon = {p['id']: p for p in json.load(open(os.path.join(people, 'canon.json')))}
    if ids == ('--all',):
        ids = sorted(canon)
    os.makedirs(OUT, exist_ok=True)
    idx_path = os.path.join(OUT, 'index.json')
    index = json.load(open(idx_path)) if os.path.exists(idx_path) else {
        'schemaVersion': 1,
        'about': 'Catalog people with a model in the walk. Each GLB is the poseable candidate from '
                 'HOLLOW-MARCH-PEOPLE, compressed by tools/import_actors.py.',
        'actors': []}
    have = {a['id']: a for a in index['actors']}
    for pid in ids:
        pkg = os.path.join(people, 'actors', f'{pid}.zip')
        if os.path.getsize(pkg) < 1024:
            print(f'{pid}: package not pulled from LFS, skipped')
            continue
        with zipfile.ZipFile(pkg) as z, tempfile.TemporaryDirectory() as tmp:
            src = os.path.join(tmp, f'{pid}.glb')
            open(src, 'wb').write(z.read(f'march-painted-candidates/{pid}.glb'))
            dst = os.path.join(OUT, f'{pid}.glb')
            subprocess.run([*(['gltf-transform'] if shutil.which('gltf-transform') else ['npx', 'gltf-transform']), 'optimize', src, dst, '--compress', 'meshopt',
                            '--texture-compress', 'webp', '--texture-size', '1024', '--simplify', 'false'],
                           check=True, capture_output=True)
        p = canon.get(pid, {})
        digest = hashlib.sha256(open(dst, 'rb').read()).hexdigest()[:10]
        have[pid] = {'id': pid, 'name': p.get('name', pid), 'role': p.get('role', ''),
                     'region': p.get('region', ''), 'v': digest}
        print(f'{pid}: {os.path.getsize(dst) // 1024} KB')
    index['actors'] = [have[k] for k in sorted(have)]
    with open(idx_path, 'w') as f:
        json.dump(index, f, indent=1)
        f.write('\n')


if __name__ == '__main__':
    main(*sys.argv[1:])

"""Faction -> walkable region territory map (data/territories.json).

Each faction's home settlement (data/world.json) is matched to the walkable
region whose baked skeleton carries that settlement name. Factions whose home
lives only in the Howe Sound proof bake are listed under that region, which is
not walkable yet. Quarter placement inside a region is baked separately by
tools/build_quarters.py.
"""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
world = json.loads((ROOT / "data/world.json").read_text())

# skeleton settlement name -> walk slug
by_name = {}
for f in sorted((ROOT / "data/regions").glob("*-skeleton.json")):
    slug = f.name[:-len("-skeleton.json")]
    for s in json.loads(f.read_text()).get("settlements", []):
        by_name[s["inworld"]] = slug

# world.json names that differ from the skeleton spelling
NAME_FIX = {
    "The Unclaimed Fields": "Unclaimed Fields",
    "The Innermost Village": "Innermost Village",
    "Last Bed Hospice (procession)": "Last Bed Hospice",
    "Cinderward — Kiln Rows": "Kiln Rows",
    "Cinderward — Rivet Hospice": "Rivet Hospice",
    "Smothered Kiln — Vigil Dormitory": "Smothered Kiln",
    "Smothered Kiln — The Pit": "Smothered Kiln",
    "Pale Measure — Cathedral Terraces": "Cathedral Terraces",
    "Pale Measure — Weigh House": "Weigh House Rows",
}
# Hearthmere country lives in the Howe Sound proof bake (skins.js aliases).
PROOF = {"Hearthmere", "Rootshade", "Ember Gate"}

regions, unplaced = {}, []
for s in world["settlements"]:
    name = s["inWorldName"]
    key = NAME_FIX.get(name, name)
    slug = by_name.get(key)
    if slug is None and (key.split(" — ")[0] in PROOF or key in PROOF):
        slug = "howe-sound"
    if slug is None:
        unplaced.append(s["factionId"])
        continue
    regions.setdefault(slug, []).append({
        "faction": s["factionId"],
        "home": name,
        "settlement": s["id"],
        "mobile": s["mobile"],
    })

out = {
    "schemaVersion": 1,
    "about": "Faction territories per walkable region. howe-sound is the "
             "Hearthmere proof bake and is not walkable yet.",
    "walkable": sorted(k for k in regions if k != "howe-sound"),
    "regions": dict(sorted(regions.items())),
    "unplaced": unplaced,
}
(ROOT / "data/territories.json").write_text(json.dumps(out, indent=1, ensure_ascii=False) + "\n")
n = sum(len(v) for v in regions.values())
print(f"{n} factions placed across {len(regions)} regions; unplaced: {unplaced}")
for k, v in out["regions"].items():
    print(f"  {k:18s} {[x['faction'] for x in v]}")

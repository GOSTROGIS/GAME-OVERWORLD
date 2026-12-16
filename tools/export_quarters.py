"""Blender / glTF / SlipCurve Digital Twin export of baked faction quarters.

usage: python3 tools/export_quarters.py cinderward
reads:  exports/<slug>/bundle.json   (tools/export_quarters_bundle.mjs)
writes: exports/<slug>/pieces/<piece>.glb             one file per kit piece
        exports/<slug>/<slug>_quarters.glb            every placement + terrain patch
        exports/<slug>/<slug>_quarters_blender.py     run inside Blender (Scripting > Run Script)
        exports/<slug>/<slug>_quarters.sliptwin.json  open in SlipCurve Digital Twin Creator

All outputs are built from the same kit records and placements as the
browser engine, so a piece edited in the kit data stays identical everywhere.
Frames: kit local x = width, y = up, z = front. glTF is Y-up with local
z = -front (same as the browser). Blender is Z-up with y = front (north).
The SlipCurve/Unity frame is Y-up, left-handed, z = north.
"""
import json
import math
import pathlib
import sys

import numpy as np
import trimesh

ROOT = pathlib.Path(__file__).resolve().parent.parent
slug = sys.argv[1] if len(sys.argv) > 1 else "cinderward"
OUT = ROOT / "exports" / slug
bundle = json.loads((OUT / "bundle.json").read_text())
pieces, placements, surfaces = bundle["pieces"], bundle["placements"], bundle["surfaces"]
origin = bundle["origin"]


def hex_rgb(h):
    return [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255]


def surface_spec(name):
    if name == "banner":
        return {"rgb": [0.55, 0.5, 0.42], "rough": 1.0, "metal": 0.0, "tiling": 1.0}
    s = surfaces.get(name, {"fallback": 0x777777, "rough": 0.9})
    return {"rgb": hex_rgb(s["fallback"]), "rough": s.get("rough", 0.9),
            "metal": s.get("metal", 0.0), "tiling": s.get("tiling", 2.0)}


# ---------- glTF (Y-up, local z = -front) ----------
def rot(angle, axis):
    return trimesh.transformations.rotation_matrix(angle, axis)


def part_mesh(part):
    sx, sy, sz = part["size"]
    shape = part["shape"]
    if shape in ("box", "banner"):
        m = trimesh.creation.box(extents=[sx, sy, max(sz, 0.02)])
    elif shape == "cyl":
        m = trimesh.creation.cylinder(radius=0.5, height=1, sections=16)
        m.apply_transform(rot(-math.pi / 2, [1, 0, 0]))      # axis z -> y
        m.apply_scale([sx, sy, sz])
    elif shape == "cylx":
        m = trimesh.creation.cylinder(radius=0.5, height=1, sections=16)
        m.apply_transform(rot(math.pi / 2, [0, 1, 0]))       # axis z -> x
        m.apply_scale([sx, sy, sz])
    elif shape == "cylz":
        m = trimesh.creation.cylinder(radius=0.5, height=1, sections=16)
        m.apply_scale([sx, sy, sz])
    elif shape == "cone":
        m = trimesh.creation.cone(radius=0.5, height=1, sections=16)
        m.apply_transform(rot(-math.pi / 2, [1, 0, 0]))
        m.apply_translation([0, -0.5, 0])
        m.apply_scale([sx, sy, sz])
    elif shape == "dome":
        m = trimesh.creation.uv_sphere(radius=0.5, count=[16, 18])
        m.apply_transform(rot(-math.pi / 2, [1, 0, 0]))      # poles on y
        keep = (m.vertices[m.faces][:, :, 1] > -1e-6).all(axis=1)   # upper hemisphere
        m = trimesh.Trimesh(vertices=m.vertices, faces=m.faces[keep], process=True)
        m.apply_scale([sx, sy * 2, sz])
    elif shape == "bell":
        prof = [[0, 0.5], [0.13, 0.49], [0.21, 0.44], [0.25, 0.33], [0.26, 0.15], [0.29, -0.05], [0.35, -0.22], [0.43, -0.37], [0.49, -0.46], [0.5, -0.5], [0, -0.5]]
        m = trimesh.creation.revolve([[r, y] for r, y in prof[::-1]], sections=24)
        m.apply_transform(rot(-math.pi / 2, [1, 0, 0]))      # axis z -> y
        m.apply_scale([sx, sy, sz])
    elif shape == "ring":
        m = trimesh.creation.torus(major_radius=(sx - sy) / 2, minor_radius=sy / 2,
                                   major_sections=40, minor_sections=10)
        m.apply_transform(rot(-math.pi / 2, [1, 0, 0]))      # axis z -> y
        m.apply_scale([1, 1, sz / sx])
    else:
        raise ValueError(shape)
    r = part.get("rot") or [0, 0, 0]
    if r[0]:
        m.apply_transform(rot(math.radians(-r[0]), [1, 0, 0]))
    if r[1]:
        m.apply_transform(rot(math.radians(-r[1]), [0, 1, 0]))
    if r[2]:
        m.apply_transform(rot(math.radians(r[2]), [0, 0, 1]))
    ax, ay, az = part["at"]
    m.apply_translation([ax, ay, -az])
    spec = surface_spec(part["surface"])
    mat = trimesh.visual.material.PBRMaterial(
        name=part["surface"], baseColorFactor=spec["rgb"] + [1.0],
        metallicFactor=spec["metal"], roughnessFactor=spec["rough"],
        doubleSided=shape == "banner")
    m.visual = trimesh.visual.TextureVisuals(material=mat)
    return m


(OUT / "pieces").mkdir(parents=True, exist_ok=True)
for name, pc in pieces.items():
    sc = trimesh.Scene()
    for i, part in enumerate(pc["parts"]):
        sc.add_geometry(part_mesh(part), node_name=f"{name}_{i:02d}_{part['surface']}")
    sc.export(OUT / "pieces" / f"{name}.glb")

world = trimesh.Scene()
for p in placements:
    T = rot(p["yaw"], [0, 1, 0])
    T[:3, 3] = [p["x"] - origin["x"], p["base"] - origin["z"], -(p["y"] - origin["y"])]
    for i, part in enumerate(pieces[p["piece"]]["parts"]):
        mesh = part_mesh(part)
        mesh.apply_transform(T)
        world.add_geometry(mesh, node_name=f"{p['id']}#{i}")
t = bundle["terrain"]
nx, ny, step = t["nx"], t["ny"], t["step"]
H = np.array(t["heights"]).reshape(ny, nx)
verts = [[t["x0"] + i * step - origin["x"], H[j, i] - origin["z"], -(t["y0"] + j * step - origin["y"])]
         for j in range(ny) for i in range(nx)]
faces = []
for j in range(ny - 1):
    for i in range(nx - 1):
        a = j * nx + i
        faces += [[a, a + nx, a + 1], [a + 1, a + nx, a + nx + 1]]
ter = trimesh.Trimesh(vertices=np.array(verts), faces=np.array(faces), process=False)
ter.visual = trimesh.visual.TextureVisuals(material=trimesh.visual.material.PBRMaterial(
    name="ash_dirt", baseColorFactor=hex_rgb(0x6b655c) + [1.0], roughnessFactor=1.0))
world.add_geometry(ter, node_name="terrain_patch")
world.export(OUT / f"{slug}_quarters.glb")

# ---------- Blender script (Z-up, y = north/front) ----------
blender_data = {
    "pieces": pieces, "placements": placements, "origin": origin, "terrain": t,
    "quarters": bundle["quarters"],
    "surfaces": {k: surface_spec(k) for k in list(surfaces) + ["banner"]},
}
BLENDER = '''# Hollow March: __SLUG__ faction quarters. Generated by tools/export_quarters.py.
# Blender 3.6+: Scripting workspace, open this file, Run Script.
# Builds each kit piece once (collection "kit:<piece>", excluded from view),
# places a linked collection instance at every baked placement, and adds the
# terrain patch the pieces were settled on. Set TEX_DIR to the tex/ folder of
# a HOLLOW-MARCH-TEXTURES clone for box-projected image textures.
import bpy, math, os
TEX_DIR = ""
DATA = __DATA__

def material(name):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    s = DATA["surfaces"].get(name, {"rgb": [0.5, 0.5, 0.5], "rough": 0.9, "metal": 0, "tiling": 2})
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*s["rgb"], 1)
    bsdf.inputs["Roughness"].default_value = s["rough"]
    bsdf.inputs["Metallic"].default_value = s["metal"]
    tex = os.path.join(TEX_DIR, name + "_diff.webp") if TEX_DIR else ""
    if tex and os.path.exists(tex):
        nodes, links = m.node_tree.nodes, m.node_tree.links
        img = nodes.new("ShaderNodeTexImage")
        img.image = bpy.data.images.load(tex)
        img.projection = "BOX"
        img.projection_blend = 0.2
        coord = nodes.new("ShaderNodeTexCoord")
        mapping = nodes.new("ShaderNodeMapping")
        k = 1 / s["tiling"]
        mapping.inputs["Scale"].default_value = (k, k, k)
        links.new(coord.outputs["Object"], mapping.inputs["Vector"])
        links.new(mapping.outputs["Vector"], img.inputs["Vector"])
        links.new(img.outputs["Color"], bsdf.inputs["Base Color"])
    return m

def add_part(part, coll):
    sx, sy, sz = part["size"]
    ax, ay, az = part["at"]
    shape = part["shape"]
    r = part.get("rot") or [0, 0, 0]
    rotation = (math.radians(-r[0]), math.radians(-r[2]), math.radians(-r[1]))
    if shape in ("box", "banner"):
        bpy.ops.mesh.primitive_cube_add(size=1)
        scale = (sx, max(sz, 0.02), sy)
    elif shape == "cyl":
        bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.5, depth=1)
        scale = (sx, sz, sy)
    elif shape == "cylx":
        bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.5, depth=1)
        scale, rotation = (sy, sz, sx), (0, math.pi / 2, 0)
    elif shape == "cylz":
        bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.5, depth=1)
        scale, rotation = (sx, sy, sz), (math.pi / 2, 0, 0)
    elif shape == "cone":
        bpy.ops.mesh.primitive_cone_add(vertices=16, radius1=0.5, radius2=0, depth=1)
        scale = (sx, sz, sy)
    elif shape == "bell":
        bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=0.5, radius2=0.26, depth=1)
        scale = (sx, sz, sy)
    elif shape == "dome":
        bpy.ops.mesh.primitive_uv_sphere_add(segments=18, ring_count=12, radius=0.5)
        o = bpy.context.object
        for v in o.data.vertices:
            v.select = v.co.z < -1e-4
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.delete(type="VERT")
        bpy.ops.object.mode_set(mode="OBJECT")
        scale = (sx, sz, sy * 2)
    elif shape == "ring":
        bpy.ops.mesh.primitive_torus_add(major_segments=40, minor_segments=10,
                                         major_radius=(sx - sy) / 2, minor_radius=sy / 2)
        scale = (1, sz / sx, 1)
    o = bpy.context.object
    o.scale = scale
    o.rotation_euler = rotation
    o.location = (ax, az, ay)
    o.name = part["surface"] + " " + shape
    o.data.materials.append(material(part["surface"]))
    for c in list(o.users_collection):
        c.objects.unlink(o)
    coll.objects.link(o)

root = bpy.data.collections.new("Hollow March __SLUG__ quarters")
bpy.context.scene.collection.children.link(root)
kit_root = bpy.data.collections.new("kit")
root.children.link(kit_root)
kits = {}
for name, pc in DATA["pieces"].items():
    c = bpy.data.collections.new("kit:" + name)
    kit_root.children.link(c)
    for part in pc["parts"]:
        add_part(part, c)
    kits[name] = c
bpy.context.view_layer.layer_collection.children[root.name].children["kit"].exclude = True
placed = bpy.data.collections.new("placements")
root.children.link(placed)
O = DATA["origin"]
for p in DATA["placements"]:
    e = bpy.data.objects.new(p["id"], None)
    e.instance_type = "COLLECTION"
    e.instance_collection = kits[p["piece"]]
    e.location = (p["x"] - O["x"], p["y"] - O["y"], p["base"] - O["z"])
    e.rotation_euler = (0, 0, p["yaw"])
    placed.objects.link(e)
T = DATA["terrain"]
verts = [(T["x0"] + i * T["step"] - O["x"], T["y0"] + j * T["step"] - O["y"],
          T["heights"][j * T["nx"] + i] - O["z"]) for j in range(T["ny"]) for i in range(T["nx"])]
faces = [(j * T["nx"] + i, j * T["nx"] + i + 1, (j + 1) * T["nx"] + i + 1, (j + 1) * T["nx"] + i)
         for j in range(T["ny"] - 1) for i in range(T["nx"] - 1)]
me = bpy.data.meshes.new("terrain_patch")
me.from_pydata(verts, [], faces)
me.update()
ter = bpy.data.objects.new("terrain_patch", me)
ter.data.materials.append(material("ash_dirt"))
root.objects.link(ter)
print("Hollow March: built", len(DATA["placements"]), "placements from", len(kits), "kit pieces")
'''
(OUT / f"{slug}_quarters_blender.py").write_text(
    BLENDER.replace("__SLUG__", slug).replace("__DATA__", json.dumps(blender_data)))

# ---------- SlipCurve Digital Twin scene (Unity frame: Y-up, left-handed, z = north) ----------
counter = [0]
objs = []


def go(name, kind, parent, pos, rotation=(0, 0, 0), scale=(1, 1, 1), collider=None, active=True):
    counter[0] += 1
    o = {"id": f"hm-{counter[0]:05d}", "parentId": parent, "name": name, "active": active, "kind": kind,
         "transform": {"position": dict(zip("xyz", (round(v, 4) for v in pos))),
                       "rotation": dict(zip("xyz", (round(v, 3) for v in rotation))),
                       "scale": dict(zip("xyz", (round(v, 4) for v in scale)))}}
    if collider is not None:
        o["boxCollider"] = collider
    objs.append(o)
    return o["id"]


go("Main Camera", "Camera", None, (0, 40, -160), (12, 0, 0))
go("Directional Light", "Directional Light", None, (0, 60, 0), (50, -30, 0))
groups = {qd["faction"]: go(f"{qd['name']} ({qd['factionName']})", "Empty", None, (0, 0, 0))
          for qd in bundle["quarters"]}
seam = go("Border seam", "Empty", None, (0, 0, 0))
for p in placements:
    parent = groups.get(p["faction"], seam)
    root = go(p["id"].split(":", 1)[1].replace(":", " "), "Empty", parent,
              (p["x"] - origin["x"], p["base"] - origin["z"], p["y"] - origin["y"]),
              (0, -math.degrees(p["yaw"]), 0))
    for part in pieces[p["piece"]]["parts"]:
        sx, sy, sz = part["size"]
        ax, ay, az = part["at"]
        r = part.get("rot") or [0, 0, 0]
        shape, label = part["shape"], f"{part['surface']} {part['shape']}"
        if shape == "box":
            go(label, "Cube", root, (ax, ay, az), (-r[0], -r[1], r[2]), (sx, sy, sz), collider=False)
        elif shape == "banner":
            go(label, "Quad", root, (ax, ay, az), (0, 180, 0), (sx, sy, 1))
        elif shape in ("cyl", "cone", "bell"):
            go(label, "Cylinder", root, (ax, ay, az), (0, 0, 0), (sx, sy / 2, sz))
        elif shape == "cylx":
            go(label, "Cylinder", root, (ax, ay, az), (0, 0, 90), (sy, sx / 2, sz))
        elif shape == "cylz":
            go(label, "Cylinder", root, (ax, ay, az), (90, 0, 0), (sx, sz / 2, sy))
        elif shape == "dome":
            go(label, "Sphere", root, (ax, ay, az), (0, 0, 0), (sx, sy * 2, sz))
    # The footprint box the clash gate checked, as a Box Collider.
    # Inactive by default so it does not draw over the piece in the editor.
    if pieces[p["piece"]].get("collider") != "none":
        go("clash footprint", "Cube", root, (0, p["h"] / 2, 0), (0, 0, 0),
           (p["w"], p["h"], p["d"]), collider=True, active=False)
scene = {"format": "SlipCurve Digital Twin", "version": 1,
         "name": f"Hollow March {slug} quarters", "objects": objs}
(OUT / f"{slug}_quarters.sliptwin.json").write_text(json.dumps(scene))
print(f"exported {len(pieces)} piece GLBs, scene GLB, Blender script, sliptwin scene ({len(objs)} GameObjects)")

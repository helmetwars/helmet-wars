"""Renders one preview per asset with the shared studio setup, from the exported GLBs.

Importing the production files (not the working objects) proves they load back correctly.
Define ONLY = [...] before exec to render a subset.
"""
import importlib
import sys
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
import hw_lib

importlib.reload(hw_lib)

files = sorted((hw_lib.ROOT / "assets/environments/scrapyard").glob("*.glb"))
for path in files:
    name = path.stem
    if name not in globals().get("ONLY", [name]):
        continue
    scene = hw_lib.build_scene()
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(path))
    imported = [o for o in set(bpy.data.objects) - before if o.type == "MESH"]
    # Importing creates duplicate materials with numeric suffixes; point them back at the library.
    for obj in imported:
        for slot in obj.material_slots:
            slot.material = hw_lib.material(slot.material.name.split(".")[0])
    direction = (1.0, -1.1, 0.75) if name != "hw_ramp_metal" else (-0.7, -1.25, 0.75)
    hw_lib.render(imported, f"assets/previews/{name}.png", size=(640, 480), direction=direction)
    for obj in set(bpy.data.objects) - before:
        bpy.data.objects.remove(obj, do_unlink=True)
    for mesh in [m for m in bpy.data.meshes if not m.users and m.name.startswith(name)]:
        bpy.data.meshes.remove(mesh)
    print("rendered", name)
print("done")

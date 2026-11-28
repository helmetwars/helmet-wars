"""Shared helpers for Helmet Wars Blender assets.

Conventions: metres, Blender Z up. The asset front is -Y in Blender, which exports to +Z in glTF.
Materials come from shared/constants/materials.json so Blender and Three.js always agree.
All work happens in a dedicated scene, so whatever else is open in the file is left alone.
"""
import json
import math
from pathlib import Path

import bmesh
import bpy
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parents[2]
LIBRARY = json.loads((ROOT / "shared/constants/materials.json").read_text())
SCENE_NAME = "HW_Build"
# Set by the environment builder: real-world crisp edges instead of the rounded character style.
SHARP = False
STUDIO_PREFIX = "HWStudio"


def linear(hex_colour):
    def channel(i):
        c = int(hex_colour[i : i + 2], 16) / 255
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    return (channel(1), channel(3), channel(5), 1.0)


def material(name):
    spec = LIBRARY["materials"][name]
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    colour = linear(spec["color"])
    bsdf.inputs["Base Color"].default_value = colour
    bsdf.inputs["Roughness"].default_value = spec["roughness"]
    bsdf.inputs["Metallic"].default_value = spec["metalness"]
    bsdf.inputs["Alpha"].default_value = spec.get("opacity", 1.0)
    bsdf.inputs["Emission Color"].default_value = colour
    bsdf.inputs["Emission Strength"].default_value = spec.get("emissive", 0.0)
    mat.diffuse_color = colour
    return mat


def build_scene():
    if bpy.app.background:
        # Windowless runs start from an empty factory file, so the current scene is safe to use.
        scene = bpy.context.scene
        for name in ("Cube", "Light", "Camera"):
            if name in bpy.data.objects:
                bpy.data.objects.remove(bpy.data.objects[name], do_unlink=True)
        return scene
    scene = bpy.data.scenes.get(SCENE_NAME) or bpy.data.scenes.new(SCENE_NAME)
    if bpy.context.window:
        bpy.context.window.scene = scene
    return scene


def _object(name, bm, mat, collection):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(material(mat))
    obj = bpy.data.objects.new(name, mesh)
    collection.objects.link(obj)
    return obj


class Asset:
    """Collects parts, then joins them into one mesh object with its origin at the world origin."""

    def __init__(self, name):
        self.name = name
        self.scene = build_scene()
        old = bpy.data.objects.get(name)
        if old:
            bpy.data.objects.remove(old, do_unlink=True)
        self.parts = []

    def _add(self, bm, mat, bevel=0.0, segments=1):
        # Larger edges get a wider, two-step bevel so they catch light as softly as the helmet does.
        # Only the big edges get two steps; smaller ones stay cheap.
        if SHARP:
            # Real objects: square edges, with just enough chamfer to catch the light.
            bevel, segments = min(bevel * 0.2, 0.014), 1
        elif bevel >= 0.035:
            bevel, segments = bevel * 1.6, 2 if bevel >= 0.07 else 1
        if bevel > 0:
            sharp = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(35)]
            bmesh.ops.bevel(bm, geom=sharp, offset=bevel, segments=segments, affect="EDGES", profile=0.5, clamp_overlap=True)
        obj = _object(f"{self.name}_part", bm, mat, self.scene.collection)
        self.parts.append(obj)
        return obj

    def box(self, size, at, mat, bevel=0.0, rot=(0, 0, 0)):
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1)
        bmesh.ops.scale(bm, vec=size, verts=bm.verts)
        self._place(bm, at, rot)
        return self._add(bm, mat, bevel)

    def cylinder(self, radius, depth, at, mat, sides=16, bevel=0.0, rot=(0, 0, 0), radius_top=None):
        bm = bmesh.new()
        bmesh.ops.create_cone(
            bm, cap_ends=True, segments=sides, radius1=radius,
            radius2=radius if radius_top is None else radius_top, depth=depth,
        )
        self._place(bm, at, rot)
        return self._add(bm, mat, bevel)

    def prism(self, outline, start, end, mat, axis="y", bevel=0.0):
        """Extrudes a 2D outline between two coordinates along an axis.
        axis y: outline is (x, z). axis x: outline is (y, z). axis z: outline is (x, y)."""
        bm = bmesh.new()

        def point(a, b, c):
            return {"x": (c, a, b), "y": (a, c, b), "z": (a, b, c)}[axis]

        low = [bm.verts.new(point(a, b, start)) for a, b in outline]
        high = [bm.verts.new(point(a, b, end)) for a, b in outline]
        n = len(outline)
        bm.faces.new(low)
        bm.faces.new(high[::-1])
        for i in range(n):
            bm.faces.new((low[i], low[(i + 1) % n], high[(i + 1) % n], high[i]))
        return self._add(bm, mat, bevel)

    def surface(self, rows, mat, closed=False, thickness=0.0, caps=()):
        """Builds a mesh from rows of points (all rows the same length).
        closed joins each row end to start; caps lists row indices to fill with one face."""
        bm = bmesh.new()
        verts = [[bm.verts.new(p) for p in row] for row in rows]
        n = len(rows[0])
        for a, b in zip(verts, verts[1:]):
            for i in range(n if closed else n - 1):
                j = (i + 1) % n
                bm.faces.new((a[i], a[j], b[j], b[i]))
        for index in caps:
            bm.faces.new(verts[index])
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        if thickness:
            bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=thickness)
        return self._add(bm, mat)

    @staticmethod
    def _place(bm, at, rot):
        turn = Matrix.Rotation(rot[2], 4, "Z") @ Matrix.Rotation(rot[1], 4, "Y") @ Matrix.Rotation(rot[0], 4, "X")
        bmesh.ops.transform(bm, matrix=Matrix.Translation(at) @ turn, verts=bm.verts)

    def beam(self, a, b, width, depth, mat, normal=(0, 1, 0), bevel=0.0):
        """A rectangular bar from point a to point b; depth is measured along normal."""
        a, b, n = Vector(a), Vector(b), Vector(normal).normalized()
        along = b - a
        side = along.normalized().cross(n).normalized()
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1)
        basis = Matrix((side * width, n * depth, along)).transposed().to_4x4()
        bmesh.ops.transform(bm, matrix=Matrix.Translation((a + b) / 2) @ basis, verts=bm.verts)
        return self._add(bm, mat, bevel)

    def finish(self, smooth_angle=None):
        smooth_angle = smooth_angle or (35 if SHARP else 50)
        bpy.ops.object.select_all(action="DESELECT")
        for part in self.parts:
            part.select_set(True)
        bpy.context.view_layer.objects.active = self.parts[0]
        bpy.ops.object.join()
        obj = bpy.context.view_layer.objects.active
        obj.name = obj.data.name = self.name
        mesh = obj.data
        for polygon in mesh.polygons:
            polygon.use_smooth = True
        mesh.set_sharp_from_angle(angle=math.radians(smooth_angle))
        return obj


def triangles(obj):
    obj.data.calc_loop_triangles()
    return len(obj.data.loop_triangles)


def export_glb(obj, *relative_paths):
    build_scene()
    bpy.ops.object.select_all(action="DESELECT")
    obj.hide_set(False)
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    for relative in relative_paths:
        target = ROOT / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        bpy.ops.export_scene.gltf(
            filepath=str(target), export_format="GLB", use_selection=True, use_active_scene=True,
            export_yup=True, export_apply=True, export_cameras=False, export_lights=False,
            export_animations=False, export_texcoords=False,
            export_vertex_color="ACTIVE" if obj.data.color_attributes else "MATERIAL",
        )


def _studio_object(name, data):
    obj = bpy.data.objects.get(name)
    if obj:
        bpy.data.objects.remove(obj, do_unlink=True)
    obj = bpy.data.objects.new(name, data)
    build_scene().collection.objects.link(obj)
    return obj


def studio():
    """The one lighting and camera setup used for every preview."""
    scene = build_scene()
    world = bpy.data.worlds.get(STUDIO_PREFIX) or bpy.data.worlds.new(STUDIO_PREFIX)
    world.use_nodes = True
    background = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
    background.inputs["Color"].default_value = linear("#C9D6E2")
    background.inputs["Strength"].default_value = 0.8
    scene.world = world
    for name, energy, colour, rot in (
        (f"{STUDIO_PREFIX}Key", 3.2, (1.0, 0.95, 0.86), (math.radians(42), 0, math.radians(35))),
        (f"{STUDIO_PREFIX}Fill", 1.1, (0.8, 0.9, 1.0), (math.radians(65), 0, math.radians(-65))),
    ):
        light = bpy.data.lights.get(name) or bpy.data.lights.new(name, "SUN")
        light.energy = energy
        light.color = colour
        _studio_object(name, light).rotation_euler = rot
    camera = bpy.data.cameras.get(STUDIO_PREFIX) or bpy.data.cameras.new(STUDIO_PREFIX)
    camera.lens = 70
    scene.camera = _studio_object(f"{STUDIO_PREFIX}Camera", camera)
    floor = bpy.data.meshes.get(f"{STUDIO_PREFIX}Floor")
    if not floor:
        floor = bpy.data.meshes.new(f"{STUDIO_PREFIX}Floor")
        floor.from_pydata([(-60, -60, 0), (60, -60, 0), (60, 60, 0), (-60, 60, 0)], [], [(0, 1, 2, 3)])
        floor.materials.append(material("HW_Concrete"))
    _studio_object(f"{STUDIO_PREFIX}Floor", floor)
    scene.render.resolution_percentage = 100
    scene.view_settings.view_transform = "Standard"
    return scene


def render(objects, relative_path, size=(640, 480), direction=(0.9, -1.25, 0.75), floor_z=None, margin=1.08):
    """Renders only the given objects, framed automatically from a fixed direction."""
    scene = studio()
    for obj in scene.collection.objects:
        if obj.type == "MESH":
            obj.hide_render = obj not in objects and not obj.name.startswith(STUDIO_PREFIX)
    bpy.context.view_layer.update()
    corners = [o.matrix_world @ Vector(c) for o in objects for c in o.bound_box]
    low = Vector([min(c[i] for c in corners) for i in range(3)])
    high = Vector([max(c[i] for c in corners) for i in range(3)])
    centre = (low + high) / 2
    bpy.data.objects[f"{STUDIO_PREFIX}Floor"].location.z = low.z - 0.002 if floor_z is None else floor_z
    scene.render.resolution_x, scene.render.resolution_y = size
    camera = scene.camera
    towards = Vector(direction).normalized()
    rotation = towards.to_track_quat("Z", "Y")
    camera.rotation_euler = rotation.to_euler()
    right = rotation @ Vector((1, 0, 0))
    up = rotation @ Vector((0, 1, 0))
    tan_x = 18 / camera.data.lens
    tan_y = tan_x * size[1] / size[0]
    distance = max(
        max(abs((c - centre).dot(right)) / tan_x, abs((c - centre).dot(up)) / tan_y) + (c - centre).dot(towards)
        for c in corners
    )
    camera.location = centre + towards * distance * margin
    target = ROOT / relative_path
    target.parent.mkdir(parents=True, exist_ok=True)
    scene.render.filepath = str(target)
    bpy.ops.render.render(write_still=True)

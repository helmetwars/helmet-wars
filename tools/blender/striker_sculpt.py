"""The Striker, sculpted as one seamless surface.

Instead of separate parts stuck on a dome, every raised form, seam and vent is shaped into a single
skin: armour swells out of the shell with rounded shoulders, panel seams are pressed into it, and
colour boundaries follow smooth outlines. Built through characters.py.
"""
import math
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
import hw_lib
import helmets as H
from hw_lib import Asset, triangles

R = 0.6          # metres per radian of theta, for measuring outlines
COLUMNS, ROWS = 240, 150


def smooth(t):
    t = min(1.0, max(0.0, t))
    return t * t * (3 - 2 * t)


def crest(d, width):
    """Rounded shoulder: 0 at the outline, 1 once `width` inside it."""
    t = min(1.0, max(0.0, -d / width))
    return math.sin(t * math.pi / 2) ** 0.85


# ---------- Outlines, in (u metres round the front, z metres up) ----------
def rounded(poly, radius, steps=8):
    out = []
    n = len(poly)
    for i in range(n):
        p, a, b = Vector(poly[i]), Vector(poly[i - 1]), Vector(poly[(i + 1) % n])
        r = min(radius, (a - p).length * 0.48, (b - p).length * 0.48)
        p0, p1 = p + (a - p).normalized() * r, p + (b - p).normalized() * r
        for k in range(steps + 1):
            t = k / steps
            out.append(p0 * (1 - t) ** 2 + p * 2 * t * (1 - t) + p1 * t ** 2)
    return out


def polygon(points, corner=0.05):
    """Signed distance to a rounded outline: negative inside."""
    loop = rounded([Vector((math.radians(t) * R, z)) for t, z in points], corner)
    segments = [(a, b - a, max(1e-12, (b - a).length_squared)) for a, b in zip(loop, loop[1:] + loop[:1])]
    lo = Vector((min(p.x for p in loop), min(p.y for p in loop)))
    hi = Vector((max(p.x for p in loop), max(p.y for p in loop)))

    def distance(u, z):
        if u < lo.x - 0.15 or u > hi.x + 0.15 or z < lo.y - 0.15 or z > hi.y + 0.15:
            return 0.15
        q = Vector((u, z))
        best = 9.0
        hit = False
        for a, ab, length in segments:
            t = max(0.0, min(1.0, (q - a).dot(ab) / length))
            best = min(best, (q - a - ab * t).length_squared)
            if (a.y > z) != (a.y + ab.y > z) and u < a.x + (z - a.y) / ab.y * ab.x:
                hit = not hit
        return -math.sqrt(best) if hit else math.sqrt(best)

    return distance


def mirrored(points):
    return [polygon(points), polygon([(-t, z) for t, z in reversed(points)])]


def either(shapes):
    return lambda u, z: min(s(u, z) for s in shapes)


def line(points):
    """Distance to an open line, for seams pressed into the surface."""
    pts = [Vector((math.radians(t) * R, z)) for t, z in points]

    def distance(u, z):
        q = Vector((u, z))
        best = 9.0
        for a, b in zip(pts, pts[1:]):
            ab = b - a
            t = max(0.0, min(1.0, (q - a).dot(ab) / ab.length_squared))
            best = min(best, (q - a - ab * t).length)
        return best

    return distance


# ---------- The Striker's forms ----------
def striker_forms():
    H.style(width=0.6, top=0.65, crown=0.76, chin=3.6, square=3.6, face_h=0.235, face_a=60.0, brow=0.055, face_z=-0.07)
    face = []
    for i in range(96):
        g = i / 96 * math.tau
        c, s = math.cos(g), math.sin(g)
        p = H.S["square"]
        t = math.copysign(abs(c) ** (2 / p), c) * math.radians(H.S["face_a"])
        z = H.S["face_z"] + math.copysign(abs(s) ** (2 / p), s) * H.face_height(t, s > 0)
        face.append((math.degrees(t), z))
    opening = polygon(face, 0.01)

    brow = polygon([(-66, 0.225), (-34, 0.212), (0, 0.19), (34, 0.212), (66, 0.225), (56, 0.325), (20, 0.375), (-20, 0.375), (-56, 0.325)], 0.06)
    tab = polygon([(-10, 0.25), (10, 0.25), (12, 0.34), (-12, 0.34)], 0.022)
    chin = polygon([(-74, -0.31), (-36, -0.365), (0, -0.37), (36, -0.365), (74, -0.31), (60, -0.49), (24, -0.56), (-24, -0.56), (-60, -0.49)], 0.08)
    snout = polygon([(-19, -0.37), (19, -0.37), (12, -0.455), (-12, -0.455)], 0.03)
    vents = either([polygon([(s * t - 3.4, -0.486 + k * 0.013), (s * t + 3.4, -0.486 + k * 0.013), (s * t + 3.4, -0.416 + k * 0.013), (s * t - 3.4, -0.416 + k * 0.013)], 0.014)
                    for s in (-1, 1) for k, t in enumerate((24, 37, 50))])
    cheek = either(mirrored([(103, 0.2), (132, 0.33), (156, 0.24), (153, -0.04), (124, -0.16), (106, -0.02)]))
    guard = either(mirrored([(100, -0.27), (140, -0.2), (164, -0.31), (152, -0.46), (108, -0.46)]))
    slats = either([s for k in range(3) for s in mirrored([(113, -0.29 - k * 0.048), (141, -0.262 - k * 0.048), (141, -0.287 - k * 0.048), (113, -0.315 - k * 0.048)])])
    seams = [line(p) for p in (
        [(180, 0.56), (180, 0.2), (180, -0.5)],
        [(98, 0.34), (126, 0.46), (180, 0.47), (234, 0.46), (262, 0.34)],
        [(164, -0.08), (180, -0.12), (196, -0.08)],
        [(-97, 0.22), (-92, 0.3), (-76, 0.34), (-62, 0.4)], [(97, 0.22), (92, 0.3), (76, 0.34), (62, 0.4)],
    )]
    return opening, brow, tab, chin, snout, vents, cheek, guard, slats, seams


def build():
    opening, brow, tab, chin, snout, vents, cheek, guard, slats, seams = striker_forms()
    brow_top = 0.34

    def stripe(point, half, centre):
        """Distance to a raised stripe running over the top, measured sideways."""
        x, y, z = point
        floor = brow_top if y < 0 else -0.24
        return max(abs(abs(x) - centre) - half, (floor - z) * 1.0)

    def ear(point, radius):
        x, y, z = point
        if abs(x) < 0.34:
            return 0.15
        return math.hypot(y - 0.05, (z + 0.06)) - radius

    def emblem(point):
        x, y, z = point
        if abs(x) < 0.4:
            return 0.15
        def box(cy, cz, hy, hz):
            dy, dz = abs(y - cy) - hy, abs(z - cz) - hz
            return math.hypot(max(dy, 0), max(dz, 0)) + min(max(dy, dz), 0) - 0.008
        return min(box(0.002, -0.06, 0.011, 0.062), box(0.098, -0.06, 0.011, 0.062), box(0.05, -0.06, 0.05, 0.008))

    def measure(theta, z):
        """Every outline's distance at one spot on the shell."""
        u = theta * R
        base = H.point(theta, z, 0)
        wrapped = u if abs(theta) <= math.pi / 2 else u
        d = {
            "open": opening(u, z), "brow": brow(u, z), "tab": tab(u, z), "chin": chin(u, z), "snout": snout(u, z), "vents": vents(u, z),
            "cheek": cheek(u, z), "guard": guard(u, z), "slats": slats(u, z),
            "seam": min(s(wrapped, z) for s in seams[1:]) if seams else 1.0,
            "stripe": stripe(base, 0.1, 0.205), "ridge": stripe(base, 0.045, 0.0),
            "ear": ear(base, 0.25), "cup": ear(base, 0.165), "h": emblem(base),
            "collar": z + 0.515,
        }
        d["seam"] = min(d["seam"], seams[0](u, z), seams[0](u + math.tau * R, z))
        return d

    def height(d, z):
        """How far the skin stands off the dome, and how brightly it is painted there."""
        h, light = 0.0, 0.0

        def raise_to(shape, amount, width, shine=0.16):
            nonlocal h, light
            dist = d[shape]
            if dist < 0:
                rise = crest(dist, width)
                grown = h * (1 - rise) + max(h, amount) * rise
                # The shoulder of each raised form catches the light.
                light = max(light * (1 - rise), shine * math.sin(min(1.0, -dist / (width * 1.7)) * math.pi))
                h = grown + 0.006 * smooth(-dist / 0.12)
            elif dist < 0.02:
                # A soft contact crease just outside it.
                light = min(light, -0.2 * (1 - dist / 0.02) * min(1.0, amount / 0.03))

        raise_to("stripe", 0.032, 0.035)
        raise_to("ridge", 0.016, 0.03)
        raise_to("cheek", 0.024, 0.04)
        raise_to("guard", 0.034, 0.04)
        raise_to("slats", 0.05, 0.012, 0.12)
        # The visor surround: a full, rolled lip that swells toward the brow.
        edge = d["open"]
        if 0 <= edge < 0.085:
            across = edge / 0.085
            swell = 0.05 + 0.014 * smooth((z + 0.05) / 0.25)
            lip = swell * math.sin(min(1.0, across * 0.82 + 0.18) * math.pi) ** 0.55
            if lip > h:
                h = lip
                light = 0.2 * max(0.0, math.sin((across - 0.05) * math.pi * 1.5))
        raise_to("chin", 0.075, 0.07, 0.2)
        raise_to("snout", 0.102, 0.034)
        raise_to("brow", 0.082, 0.058, 0.2)
        raise_to("tab", 0.103, 0.016)
        raise_to("ear", 0.092, 0.06)
        raise_to("cup", 0.162, 0.045, 0.2)
        raise_to("h", 0.178, 0.008, 0.1)
        if d["collar"] < 0.02:
            rise = math.sin(min(1.0, max(0.0, (0.02 - d["collar"]) / 0.075)) * math.pi * 0.85)
            h = max(h, 0.034 * rise)
        if d["vents"] < 0:
            rise = crest(d["vents"], 0.012)
            h -= 0.034 * rise
            light = -0.35 * rise
        # Seams pressed into the skin.
        if d["seam"] < 0.014 and d["ear"] > 0.0:
            deep = 1 - d["seam"] / 0.014
            h -= 0.0075 * smooth(deep)
            light = min(light, -0.3 * smooth(deep))
        return h, light

    # A flat sheet of (angle, height), cut along every colour boundary and crest, then wrapped round.
    bm = bmesh.new()
    low, high = H.BOTTOM, H.S["top"] - 0.004
    zs = [low + (high - low) * (0.5 - 0.5 * math.cos(j / ROWS * math.pi * 0.9 + 0.05 * math.pi) / math.cos(0.05 * math.pi)) for j in range(ROWS + 1)]
    grid = [[bm.verts.new((-math.pi + i / COLUMNS * math.tau, z, 0)) for i in range(COLUMNS + 1)] for z in zs]
    for j in range(ROWS):
        for i in range(COLUMNS):
            bm.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))

    known = {}

    def at(v):
        key = v
        if key not in known:
            known[key] = measure(v.co.x, v.co.y)
        return known[key]

    def cut(shape, level=0.0):
        """Splits faces so that an outline runs along mesh edges, giving it a clean border."""
        crossing = []
        for e in bm.edges:
            a, b = e.verts
            da, db = at(a)[shape] - level, at(b)[shape] - level
            if da * db < 0 and min(abs(da), abs(db)) > 0.00015:
                crossing.append((e, a, da / (da - db)))
        made = [bmesh.utils.edge_split(e, a, f)[1] for e, a, f in crossing]
        if made:
            bmesh.ops.connect_verts(bm, verts=made, check_degenerate=False)

    for shape in ("open", "stripe", "ridge", "tab", "snout", "vents", "cup", "h", "slats", "collar", "ear", "brow", "chin", "cheek", "guard"):
        cut(shape)
    # The rubber seal's edge, and the crests of the narrow forms.
    cut("open", 0.017)
    cut("vents", -0.012)

    # Which colour each patch is; later entries win.
    painting = [("stripe", "HW_PaintOrange"), ("guard", "HW_PaintCharcoal"), ("slats", "HW_PaintSteel"), ("collar", "HW_PaintCharcoal"),
                ("tab", "HW_PaintOffWhite"), ("vents", "HW_PaintCharcoal"), ("ear", "HW_PaintCharcoal"), ("cup", "HW_PaintOrange"), ("h", "HW_PaintOffWhite")]
    names = ["HW_PaintYellow"] + sorted({m for _, m in painting} - {"HW_PaintYellow"})
    bm.faces.ensure_lookup_table()
    doomed = []
    for f in bm.faces:
        mid = f.calc_center_median()
        d = measure(mid.x, mid.y)
        if d["open"] < 0:
            doomed.append(f)
            continue
        mat = "HW_PaintYellow"
        for shape, name in painting:
            if d[shape] < 0:
                mat = name
        # The rubber seal round the visor.
        if d["open"] < 0.017:
            mat = "HW_PaintCharcoal"
        f.material_index = names.index(mat)
    bmesh.ops.delete(bm, geom=doomed, context="FACES")
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    # Turn the edge of the opening inward, so the surround has depth.
    rim = [e for e in bm.edges if e.is_boundary and at(e.verts[0])["open"] < 0.012 and at(e.verts[1])["open"] < 0.012]
    pushed = bmesh.ops.extrude_edge_only(bm, edges=rim)["geom"]
    inner = {v for v in pushed if isinstance(v, bmesh.types.BMVert)}
    for f in (g for g in pushed if isinstance(g, bmesh.types.BMFace)):
        f.material_index = names.index("HW_PaintCharcoal")

    def surface(theta, z, grow):
        p = Vector(H.point(theta, z, 0))
        e = 1e-3
        z0, z1 = max(low, z - e), min(high, z + e)
        along = Vector(H.point(theta + e, z, 0)) - Vector(H.point(theta - e, z, 0))
        up = Vector(H.point(theta, z1, 0)) - Vector(H.point(theta, z0, 0))
        normal = along.cross(up)
        if normal.length < 1e-9:
            normal = Vector((0, 0, 1))
        normal.normalize()
        if normal.dot(p + Vector((0, 0, 0.0001))) < 0:
            normal.negate()
        # Near the very top the dome is closing, so lean on straight up.
        near = smooth((z - (high - 0.09)) / 0.09)
        normal = normal.lerp(Vector((0, 0, 1)), near).normalized()
        return p + normal * grow

    ends = {z: [v for v in bm.verts if v not in inner and abs(v.co.y - z) < 1e-6] for z in (low, high)}
    paint = {}
    for v in bm.verts:
        theta, z = v.co.x, v.co.y
        d = measure(theta, z)
        if v in inner:
            v.co = surface(theta, z, -0.075)
            paint[v] = 0.5
            continue
        h, light = height(d, z)
        v.co = surface(theta, z, h)
        paint[v] = light
    # Close the crown and the underside, and join the seam at the back.
    bm.verts.index_update()
    layer = bm.verts.layers.float.new("light")
    for v in bm.verts:
        v[layer] = paint.get(v, 0.0)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0006)
    for verts in ends.values():
        keep = {v for v in verts if v.is_valid}
        if keep:
            # Draw the whole ring together into one smooth point.
            middle = sum((v.co for v in keep), Vector()) / len(keep)
            middle.z = sorted(v.co.z for v in keep)[len(keep) * 3 // 4 if middle.z > 0 else len(keep) // 4]
            bmesh.ops.pointmerge(bm, verts=list(keep), merge_co=middle)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("skin")
    bm.to_mesh(mesh)
    bm.free()
    for name in names:
        mesh.materials.append(hw_lib.material(name))
    obj = bpy.data.objects.new("skin", mesh)
    return obj


def lighten(obj, target):
    """Reduces the triangle count where the surface is gentle."""
    count = triangles(obj)
    if count <= target:
        return
    # Vertices on a colour border stay put, so the borders stay clean.
    owners = {}
    for polygon in obj.data.polygons:
        for v in polygon.vertices:
            owners.setdefault(v, set()).add(polygon.material_index)
    free = obj.vertex_groups.new(name="free")
    free.add([v for v, m in owners.items() if len(m) == 1], 1.0, "REPLACE")
    modifier = obj.modifiers.new("lighten", "DECIMATE")
    modifier.ratio = target / count
    modifier.vertex_group = "free"
    modifier.vertex_group_factor = 1000.0
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.ops.object.modifier_apply(modifier=modifier.name)


def striker(name="hw_char_striker"):
    skin = build()
    a = Asset(name)
    a.scene.collection.objects.link(skin)
    lighten(skin, 34000)
    a.parts.append(skin)
    H.panel(a)
    H.eyes(a, "HW_EyeAmber", "sharp", lift=0.012, size=1.06)
    H.shine(a)
    return H.shaped(a.finish(smooth_angle=62))

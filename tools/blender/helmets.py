"""The floating helmet characters: smooth, sculpted shapes, each with its own silhouette, visor and eyes.

Run through characters.py. Origin at the helmet's middle, front -Y, Z up.
"""
import math

import bmesh
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

from hw_lib import Asset

SIDE = math.pi / 2
TAU = math.tau
SIDES, RINGS = 72, 40
BOTTOM = -0.6

# The shape being built: shell radii, crown height and fullness, chin fullness, and the face opening.
DEFAULT = dict(
    width=0.6, depth=0.6, top=0.64, crown=0.8, chin=4.0,
    face_z=-0.08, face_h=0.27, face_a=62.0, square=3.4, brow=0.035,
    ribs=0, rib_depth=0.0, back=0.0, taper=0.0,
)
S = dict(DEFAULT)


def style(**changes):
    S.clear()
    S.update(DEFAULT)
    S.update(changes)


# ---------- The shell ----------
def ring(z):
    """Shell radius factor at height z: a rounded crown over a fuller, flatter lower half."""
    if z >= 0:
        return math.sqrt(max(0.0, 1 - (z / S["top"]) ** 2)) ** S["crown"]
    return max(0.0, 1 - (abs(z) / (-BOTTOM * 1.12)) ** S["chin"]) ** 0.5


def point(theta, z, grow=0.0):
    """A point on the shell. theta 0 is the front, pi the back."""
    r = ring(z)
    if S["ribs"]:
        r *= 1 + S["rib_depth"] * (abs(math.cos(theta * S["ribs"] / 2)) ** 0.5 - 0.6)
    # A narrower chin for the skull and visitor shapes.
    squeeze = 1 - S["taper"] * max(0.0, -z / -BOTTOM)
    x = math.sin(theta) * (S["width"] * r + grow) * squeeze
    y = -math.cos(theta) * (S["depth"] * r + grow) * squeeze
    # Stretches the back of the shell into a tail.
    if y > 0:
        y *= 1 + S["back"] * max(0.0, 1 - abs(z) / 0.6)
    return (x, y, z)


def front(x, z, grow=0.0):
    """The point on the front of the shell nearest sideways position x at height z."""
    reach = max(0.05, S["width"] * ring(z) + grow)
    return point(math.asin(max(-0.999, min(0.999, x / reach))), z, grow)


def face_height(t, up):
    """Half height of the opening at angle t; the brow dips toward the nose."""
    a = math.radians(S["face_a"])
    h = S["face_h"]
    return h - S["brow"] * max(0.0, 1 - (t / a) ** 2) if up else h


def face_reach(t, z, scale=1.0):
    """Below 1 inside the face opening, above 1 outside it."""
    t = math.atan2(math.sin(t), math.cos(t))
    dz = z - S["face_z"]
    p = S["square"]
    h = face_height(max(-math.radians(S["face_a"]), min(math.radians(S["face_a"]), t)), dz > 0)
    return abs(t / (math.radians(S["face_a"]) * scale)) ** p + abs(dz / (h * scale)) ** p


def shell(a, mat, shape=None):
    """The dome, with a cleanly trimmed opening for the face."""
    shape = shape or point
    top = S["top"]
    heights = [BOTTOM + (top - BOTTOM) * (0.5 - 0.5 * math.cos(i / RINGS * math.pi * 0.98 + 0.01 * math.pi)) for i in range(RINGS + 1)]
    heights[-1] = top - 0.003
    angles = [i / SIDES * TAU for i in range(SIDES)]
    inside = [[face_reach(t, z) < 1 for t in angles] for z in heights]

    def trimmed(j, i):
        t, z = math.atan2(math.sin(angles[i]), math.cos(angles[i])), heights[j]
        if inside[j][i]:
            # Slide the vertex out to the edge of the opening.
            reach = max(1e-4, face_reach(t, z)) ** (-1 / S["square"])
            t *= reach
            z = S["face_z"] + (z - S["face_z"]) * reach
        return shape(t, z)

    bm = bmesh.new()
    rows = [[bm.verts.new(trimmed(j, i)) for i in range(SIDES)] for j in range(RINGS + 1)]
    for j in range(RINGS):
        for i in range(SIDES):
            k = (i + 1) % SIDES
            if inside[j][i] and inside[j][k] and inside[j + 1][i] and inside[j + 1][k]:
                continue
            bm.faces.new((rows[j][i], rows[j][k], rows[j + 1][k], rows[j + 1][i]))
    bm.faces.new(rows[-1])
    bm.faces.new(rows[0][::-1])
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    return a._add(bm, mat)


# ---------- Smooth curves and solids ----------
def spline(points, steps):
    """A smooth curve through the points (Catmull-Rom)."""
    pts = [Vector(p) for p in points]
    if len(pts) < 3:
        return [pts[0].lerp(pts[-1], i / steps) for i in range(steps + 1)]
    out = []
    n = len(pts) - 1
    for i in range(steps + 1):
        u = i / steps * n
        k = min(int(u), n - 1)
        t = u - k
        p0, p1, p2, p3 = pts[max(k - 1, 0)], pts[k], pts[k + 1], pts[min(k + 2, n)]
        out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    return out


def sweep(a, points, radius, mat, sides=14, steps=20, flat=1.0, facing=None):
    """A smooth rounded form along a curve. radius is a number, (start, end) or a function of 0..1.
    flat squashes the cross section along `facing` (by default away from the helmet's axis)."""
    path = spline(points, steps)

    def size(u):
        if callable(radius):
            return radius(u)
        if isinstance(radius, (tuple, list)):
            return radius[0] + (radius[1] - radius[0]) * u
        return radius

    frames = []
    for i, p in enumerate(path):
        along = (path[min(i + 1, steps)] - path[max(i - 1, 0)]).normalized()
        out = Vector(facing) if facing else Vector((p.x, p.y, p.z * 0.35))
        out = out - along * out.dot(along)
        if out.length < 1e-4:
            out = along.orthogonal()
        out.normalize()
        frames.append((p, along, along.cross(out).normalized(), out))

    def loop(p, side, out, r):
        return [p + side * math.cos(k / sides * TAU) * r + out * math.sin(k / sides * TAU) * r * flat for k in range(sides)]

    rows = []
    p, along, side, out = frames[0]
    for deg in (88, 60, 30):
        c, s = math.cos(math.radians(deg)), math.sin(math.radians(deg))
        rows.append(loop(p - along * size(0) * s * flat, side, out, size(0) * c))
    for i, (p, along, side, out) in enumerate(frames):
        rows.append(loop(p, side, out, size(i / steps)))
    p, along, side, out = frames[-1]
    for deg in (30, 60, 88):
        c, s = math.cos(math.radians(deg)), math.sin(math.radians(deg))
        rows.append(loop(p + along * size(1) * s * flat, side, out, size(1) * c))
    return a.surface(rows, mat, closed=True, caps=(0, len(rows) - 1))


def loop_tube(a, path, radius, mat, sides=12, flat=1.0):
    """A closed rounded band through the points. radius may be a function of 0..1."""
    pts = [Vector(p) for p in path]
    n = len(pts)
    rows = []
    for i, p in enumerate(pts):
        along = (pts[(i + 1) % n] - pts[i - 1]).normalized()
        out = Vector((p.x, p.y, 0)).normalized()
        side = along.cross(out).normalized()
        out = side.cross(along).normalized()
        r = radius(i / n) if callable(radius) else radius
        rows.append([p + side * math.cos(k / sides * TAU) * r + out * math.sin(k / sides * TAU) * r * flat for k in range(sides)])
    rows.append(rows[0])
    return a.surface(rows, mat, closed=True)


def blob(a, centre, radii, mat, rot=(0, 0, 0), seg=20):
    """A smooth egg shape."""
    turn = Matrix.Rotation(rot[2], 3, "Z") @ Matrix.Rotation(rot[1], 3, "Y") @ Matrix.Rotation(rot[0], 3, "X")
    c = Vector(centre)
    rows = []
    half = seg // 2
    for j in range(half + 1):
        lat = -SIDE + j / half * math.pi
        k = max(0.002, math.cos(lat))
        rows.append([c + turn @ Vector((math.cos(i / seg * TAU) * k * radii[0], math.sin(i / seg * TAU) * k * radii[1], math.sin(lat) * radii[2])) for i in range(seg)])
    return a.surface(rows, mat, closed=True, caps=(0, half))


def lathe(a, profile, mat, centre=(0, 0, 0), rot=(0, 0, 0), seg=40, wave=None, squash=1.0):
    """Spins (radius, height) points about an upright axis. wave(angle, radius) adds height."""
    turn = Matrix.Rotation(rot[2], 3, "Z") @ Matrix.Rotation(rot[1], 3, "Y") @ Matrix.Rotation(rot[0], 3, "X")
    c = Vector(centre)
    rows = []
    for r, z in profile:
        rows.append([c + turn @ Vector((math.cos(i / seg * TAU) * max(r, 0.002), math.sin(i / seg * TAU) * max(r, 0.002) * squash,
                                        z + (wave(i / seg * TAU, r) if wave else 0))) for i in range(seg)])
    return a.surface(rows, mat, closed=True, caps=(0, len(rows) - 1))


def hug(a, spots, radius, mat, grow=0.012, **kw):
    """A rounded line lying on the shell, through (angle in degrees, height) spots."""
    return sweep(a, [point(math.radians(t), z, grow) for t, z in spots], radius, mat, **kw)


def band(a, z, radius, mat, grow=0.02, arc=180, flat=0.7, droop=0.0):
    spots = [point(math.radians(t), z - droop * (t / max(arc, 1)) ** 2, grow) for t in range(-arc, arc + 1, 6 if arc < 90 else 10)]
    if arc >= 180:
        return loop_tube(a, spots[:-1], radius, mat, flat=flat)
    return sweep(a, spots, radius, mat, flat=flat, steps=40)


# ---------- The face ----------
def rim_path(scale, grow, steps=72, shape=None):
    shape = shape or point
    p = S["square"]
    path = []
    for i in range(steps):
        angle = i / steps * TAU
        c, s = math.cos(angle), math.sin(angle)
        t = math.copysign(abs(c) ** (2 / p), c) * math.radians(S["face_a"]) * scale
        h = face_height(t / scale, s > 0) * scale
        path.append(shape(t, S["face_z"] + math.copysign(abs(s) ** (2 / p), s) * h, grow))
    return path


def bezel(a, mat, radius=0.045, shape=None, scale=1.0, trim=None):
    """The frame of the visor: heavier along the brow, finer under the chin."""
    def thickness(u):
        s = math.sin(u * TAU)
        return radius * (1 + 0.38 * max(0.0, s) ** 2 - 0.2 * max(0.0, -s))

    loop_tube(a, rim_path(scale * 1.02, 0.008, shape=shape), thickness, mat, sides=14, flat=0.72)
    loop_tube(a, rim_path(scale * 0.935, -0.012, shape=shape), radius * 0.34, "HW_PaintCharcoal", sides=10)
    if trim:
        # A fine second line around the frame, in an accent colour.
        loop_tube(a, rim_path(scale * 1.17, 0.006, shape=shape), radius * 0.2, trim, sides=8)
    shine(a)


def shine(a):
    """Two curved reflections on the upper corner, as on glass."""
    a_ = math.radians(S["face_a"])
    h = S["face_h"]

    def spot(u, v):
        return point(-a_ * u, S["face_z"] + h * v, -0.03)

    sweep(a, [spot(0.8, 0.34), spot(0.74, 0.55), spot(0.56, 0.68), spot(0.24, 0.7)], lambda u: 0.003 + 0.017 * math.sin(u * math.pi) ** 0.8,
          "HW_VisorShine", sides=8, steps=18, flat=0.15)
    sweep(a, [spot(0.84, 0.08), spot(0.83, 0.2)], 0.009, "HW_VisorShine", sides=8, steps=6, flat=0.15)


def panel(a, top=None):
    """The dark inside of the helmet."""
    top = S["top"] * 0.8 if top is None else top
    rows = []
    for j in range(21):
        z = BOTTOM * 0.82 + (top - BOTTOM * 0.82) * j / 20
        rows.append([point(math.radians(-100 + 200 * i / 48), z, -0.1) for i in range(49)])
    a.surface(rows, "HW_FacePanel")


def outline(kind, u):
    """A point (x, z) on an eye's edge; +x is toward the temple."""
    c, s = math.cos(u), math.sin(u)

    def soft(v, e):
        return math.copysign(abs(v) ** e, v)

    if kind == "sharp":
        x, z = 0.108 * soft(c, 0.85), 0.07 * soft(s, 0.85)
        if s > 0:
            z *= 0.34 + 0.66 * (x / 0.108 + 1) / 2
        return x, z + 0.3 * x
    if kind == "round":
        return 0.078 * c, 0.088 * s
    if kind == "big":
        return 0.095 * soft(c, 0.92), 0.108 * soft(s, 0.92) + 0.12 * c * 0.08
    if kind == "narrow":
        x = 0.118 * soft(c, 0.7)
        return x, 0.03 * soft(s, 0.8) + 0.2 * x
    if kind == "sleepy":
        z = 0.075 * s
        return 0.095 * c, min(z, 0.012 + 0.1 * c * 0.12)
    if kind == "wicked":
        x = 0.11 * c
        z = 0.068 * s * (1 - 0.55 * max(0.0, c))
        return x, z + 0.42 * x + 0.02 * math.sin(2 * u) * (s < 0)
    if kind == "carved":
        # A soft triangle.
        k = 1 + 0.2 * math.cos(3 * (u - SIDE))
        return 0.09 * c * k, 0.075 * s * k
    # "slant": a long tilted oval.
    x, z = 0.07 * c, 0.118 * s
    tilt = math.radians(-38)
    return x * math.cos(tilt) - z * math.sin(tilt), x * math.sin(tilt) + z * math.cos(tilt)


def disc(a, side, cx, cz, shape, depth, mat, rows=4):
    """A filled shape lying just in front of the face panel."""
    layers = []
    for j in range(rows + 1):
        k = j / rows
        layer = []
        for i in range(32):
            lx, lz = shape(i / 32 * TAU)
            x, z = side * (cx + lx * max(k, 0.01)), cz + lz * max(k, 0.01)
            reach = max(0.05, S["width"] * ring(z) - 0.1)
            theta = math.asin(max(-1, min(1, x / reach)))
            layer.append(point(theta, z, depth + (1 - k * k) * 0.01))
        layers.append(layer)
    return a.surface(layers, mat, closed=True, caps=(0,))


def eyes(a, mat, kind="sharp", spread=0.168, lift=0.025, size=1.0, glint=True, pupil=None):
    cz = S["face_z"] + lift
    core = "HW_EyeCore" if mat == "HW_EyeAmber" else "HW_EyeCoreCool"
    for side in (-1, 1):
        # A deeper coloured halo, then the lamp itself.
        disc(a, side, spread, cz, lambda u: tuple(v * size * 1.2 + math.copysign(0.004, v) for v in outline(kind, u)), -0.082, mat + "Deep")
        disc(a, side, spread, cz, lambda u: tuple(v * size for v in outline(kind, u)), -0.068, mat)
        if pupil == "slit":
            disc(a, side, spread - 0.004, cz, lambda u: (0.014 * math.cos(u) * size, 0.062 * math.sin(u) * size), -0.055, "HW_FacePanel")
        elif pupil == "dot":
            disc(a, side, spread - 0.012, cz - 0.008, lambda u: (0.036 * math.cos(u) * size, 0.044 * math.sin(u) * size), -0.055, "HW_FacePanel")
        if glint:
            tall = kind in ("round", "big", "slant")
            disc(a, side, spread - 0.028, cz + (0.036 if tall else 0.004) * size,
                 lambda u: (0.026 * math.cos(u) * size, (0.024 if tall else 0.013) * math.sin(u) * size), -0.045, core, 2)
            if tall:
                disc(a, side, spread + 0.026, cz - 0.034 * size, lambda u: (0.011 * math.cos(u), 0.011 * math.sin(u)), -0.045, core, 2)


def visor_eye(a, mat, width=0.3, height=0.042, lift=0.03):
    """One long glowing bar in place of two eyes."""
    cz = S["face_z"] + lift
    shape = lambda u: (width * math.copysign(abs(math.cos(u)) ** 0.5, math.cos(u)), height * math.copysign(abs(math.sin(u)) ** 0.7, math.sin(u)))
    disc(a, 1, 0.0, cz, lambda u: (shape(u)[0] * 1.08, shape(u)[1] * 1.45), -0.082, mat + "Deep", 6)
    disc(a, 1, 0.0, cz, shape, -0.068, mat, 6)
    disc(a, 1, -0.14, cz + 0.008, lambda u: (0.06 * math.cos(u), 0.012 * math.sin(u)), -0.045, "HW_EyeCoreCool", 2)


# ---------- Fittings ----------
def pods(a, shell_mat, cap, z=-0.1, size=1.0, emblem=None):
    """Smooth round housings over the ears."""
    for s in (-1, 1):
        x = point(s * SIDE, z)[0]
        turn = (0, s * SIDE, 0)
        profile = [(0.002, -0.06), (0.17, -0.06), (0.215, -0.03), (0.22, 0.01), (0.2, 0.05), (0.15, 0.072), (0.002, 0.078)]
        lathe(a, [(r * size, h) for r, h in profile], "HW_PaintCharcoal", (x - s * 0.004, 0.03, z), turn, 32)
        lathe(a, [(r * size * 0.8, h * 0.9 + 0.036) for r, h in profile], shell_mat, (x, 0.03, z), turn, 32)
        lathe(a, [(0.002, 0.07), (0.1 * size, 0.08), (0.112 * size, 0.108), (0.085 * size, 0.128), (0.002, 0.136)], cap, (x, 0.03, z), turn, 28)
        if emblem:
            face_x = x + s * 0.142
            for dy in (-0.04, 0.04):
                blob(a, (face_x, 0.03 + dy, z), (0.012, 0.014, 0.065), emblem)
            blob(a, (face_x, 0.03, z), (0.012, 0.05, 0.014), emblem)


def collar(a, mat="HW_PaintCharcoal", z=-0.53, radius=0.036):
    band(a, z, radius, mat, 0.012, flat=0.9)


def jaw(a, mat, slots="HW_PaintCharcoal", z=-0.43):
    """A sculpted chin guard with breathing slots."""
    spots = [point(math.radians(t), z + 0.075 * (t / 62) ** 2, 0.022) for t in range(-64, 65, 8)]
    sweep(a, spots, lambda u: 0.032 + 0.052 * math.sin(u * math.pi) ** 0.6, mat, sides=16, steps=48, flat=0.75)
    for t in (-15, 0, 15):
        x, y, _ = point(math.radians(t), z - 0.005, 0.088)
        blob(a, (x, y, z - 0.002), (0.019, 0.014, 0.042), slots, (0, 0, math.radians(t)))


def stripe(a, mat, half=0.12, offset=0.0, grow=0.014):
    """A band over the crown from the brow to the nape."""
    rows = []
    brow = S["face_z"] + S["face_h"] + 0.06
    for i in range(33):
        u = i / 32
        theta = 0.0 if u <= 0.5 else math.pi
        local = u * 2 if u <= 0.5 else (1 - u) * 2
        low = brow if u <= 0.5 else -0.2
        z = low + (S["top"] - low) * math.sin(local * math.pi / 2)
        _, y, _ = point(theta, z, grow)
        row = []
        for k in range(9):
            x = offset - half + half * k / 4
            wide = max(1e-3, S["width"] * ring(z) + grow)
            fall = math.sqrt(max(0.05, 1 - (x / (wide + half)) ** 2))
            row.append((x, y * fall, z + grow * local - 0.002 * abs(x - offset) / max(half, 0.01)))
        rows.append(row)
    a.surface(rows, mat, thickness=0.012)


def pointed_ear(a, side, mat, inner, spread=0.34, height=0.42, wide=0.19):
    """A soft triangular ear with a coloured inside."""
    base = Vector((side * spread, 0.02, S["top"] - 0.17))
    tip = base + Vector((side * height * 0.42, -0.02, height))
    middle = base.lerp(tip, 0.55) + Vector((side * 0.025, 0, -0.01))
    sweep(a, [base, middle, tip], lambda u: wide * (1 - u) ** 0.75 + 0.014, mat, sides=16, flat=0.42, facing=(0, -1, 0))
    front_of = Vector((0, -0.062, 0))
    sweep(a, [base + front_of + Vector((side * 0.02, 0, 0.07)), middle + front_of, tip + front_of * 0.35 - Vector((side * 0.025, 0, 0.07))],
          lambda u: wide * 0.55 * math.sin((u * 0.9 + 0.08) * math.pi) ** 0.7 + 0.004, inner, sides=18, flat=0.2, facing=(0, -1, 0))


def horn(a, side, path, base, tip, mat):
    sweep(a, [(side * x, y, z) for x, y, z in path], lambda u: base + (tip - base) * u ** 0.8, mat, sides=14, steps=24)


def start(name, body, shape=None):
    a = Asset(f"hw_char_{name}")
    shell(a, body, shape)
    return a


# ---------- The helmets ----------
def striker():
    style()
    a = start("striker", "HW_PaintYellow")
    bezel(a, "HW_PaintCharcoal", 0.046, trim="HW_PaintOrange")
    panel(a)
    eyes(a, "HW_EyeAmber", "sharp")
    for offset in (-0.17, 0.17):
        stripe(a, "HW_PaintOrange", 0.085, offset=offset)
    stripe(a, "HW_PaintOffWhite", 0.028)
    pods(a, "HW_PaintOrange", "HW_PaintOrange", emblem="HW_PaintOffWhite")
    jaw(a, "HW_PaintYellow")
    collar(a)
    band(a, 0.27, 0.03, "HW_PaintOrange", 0.012, 34, droop=0.02)
    for s in (-1, 1):
        hug(a, [(s * 58, 0.33), (s * 80, 0.24), (s * 96, 0.15)], (0.026, 0.008), "HW_PaintOrange", 0.012, flat=0.4)
        for t in (36, 47):
            x, y, z = point(s * math.radians(t), -0.4, 0.07)
            blob(a, (x, y, z), (0.018, 0.018, 0.018), "HW_PaintSteel", seg=10)
    hug(a, [(150, 0.1), (180, 0.04), (210, 0.1)], 0.024, "HW_PaintOrange", 0.012, flat=0.4)
    return a.finish()


def titan():
    style(width=0.636, top=0.62, crown=0.62, chin=5.5, square=5.0, face_h=0.25, brow=0.06)
    a = start("titan", "HW_TitanGrey")
    bezel(a, "HW_PaintCharcoal", 0.058, trim="HW_PaintSteel")
    panel(a)
    eyes(a, "HW_EyeCyan", "narrow", lift=0.055)
    hug(a, [(-80, 0.2), (-40, 0.235), (0, 0.19), (40, 0.235), (80, 0.2)], lambda u: 0.05 + 0.04 * math.sin(u * math.pi), "HW_TitanGrey", 0.03, flat=0.65)
    for z in (-0.22, -0.34):
        hug(a, [(-66, z + 0.03), (0, z - 0.02), (66, z + 0.03)], 0.027, "HW_PaintSteel", 0.045)
    for t in (-46, -22, 0, 22, 46):
        hug(a, [(t, -0.46), (t, -0.32), (t * 0.94, -0.17)], (0.03, 0.022), "HW_PaintCharcoal", 0.05)
    stripe(a, "HW_PaintCharcoal", 0.09, grow=0.03)
    pods(a, "HW_PaintCharcoal", "HW_PaintSteel", size=0.98)
    collar(a, radius=0.05)
    for s in (-1, 1):
        for t, z in ((30, 0.36), (58, 0.31)):
            x, y, zz = point(s * math.radians(t), z, 0.014)
            blob(a, (x, y, zz), (0.026, 0.026, 0.026), "HW_PaintSteel", seg=12)
        hug(a, [(s * 100, 0.34), (s * 124, 0.1), (s * 118, -0.3)], 0.022, "HW_PaintSteel", 0.01, flat=0.5)
    return a.finish()


def phantom():
    style(square=2.3, face_h=0.24, face_a=58.0, brow=0.0, face_z=-0.1)

    def hood(theta, z, grow=0.0):
        """The shell drawn up and back into a soft point."""
        x, y, zz = point(theta, z, grow)
        lift = max(0.0, (z - 0.1) / (S["top"] - 0.1))
        return (x * (1 - 0.55 * lift ** 2), y * (1 - 0.45 * lift) + 0.42 * lift ** 2.2, zz + 0.2 * lift ** 2)

    a = start("phantom", "HW_PaintPurple", hood)
    loop_tube(a, rim_path(1.06, 0.014, shape=hood), lambda u: 0.07 + 0.05 * max(0.0, math.sin(u * TAU)) ** 3, "HW_PaintPurple", flat=0.8)
    loop_tube(a, rim_path(0.9, -0.02, shape=hood), 0.012, "HW_EyePurpleDeep", sides=8)
    panel(a, top=0.22)
    eyes(a, "HW_EyePurple", "wicked", spread=0.16)
    rows = []
    for z, grow in ((-0.2, -0.05), (-0.26, -0.005), (-0.34, 0.022), (-0.45, 0.032)):
        rows.append([point(math.radians(t), z - 0.07 * (1 - (t / 72) ** 2) * (z > -0.3), grow) for t in range(-72, 73, 6)])
    a.surface(rows, "HW_PaintCharcoal", thickness=0.018)
    loop_tube(a, [point(i / 64 * TAU, -0.47 + 0.035 * math.sin(i / 64 * TAU * 3), 0.025) for i in range(64)], lambda u: 0.07 + 0.018 * math.sin(u * TAU * 5), "HW_PaintPurple")
    x, y, z = hood(0, 0.34, 0.03)
    blob(a, (x, y, z), (0.05, 0.03, 0.075), "HW_Gold")
    blob(a, (x, y - 0.028, z), (0.026, 0.014, 0.042), "HW_EyePurple")
    return a.finish()


def volt():
    style(crown=0.9, square=2.8, brow=0.07)
    a = start("volt", "HW_PaintBlue")
    bezel(a, "HW_PaintSky", 0.042, trim="HW_PaintOffWhite")
    panel(a)
    eyes(a, "HW_EyeCyan", "sharp")
    # Swept-back fins.
    for x, z, length, size in ((0.0, 0.6, 0.62, 0.1), (-0.26, 0.5, 0.5, 0.075), (0.26, 0.5, 0.5, 0.075)):
        y = front(x, z - 0.04)[1]
        sweep(a, [(x, y * 0.7, z - 0.05), (x * 1.1, y * 0.15, z + 0.12), (x * 1.25, y * -0.2 + length * 0.4, z + 0.16), (x * 1.35, length, z + 0.04)],
              lambda u, s=size: s * (1 - u) ** 0.8 * (0.35 + 0.65 * min(1, u * 4)) + 0.006, "HW_PaintSky", flat=0.32, facing=(1, 0, 0))
    pods(a, "HW_PaintSky", "HW_EyeCyan")
    for s in (-1, 1):
        hug(a, [(s * 34, 0.3), (s * 55, 0.2), (s * 52, 0.25), (s * 82, 0.12)], (0.02, 0.007), "HW_EyeCyan", 0.016)
    jaw(a, "HW_PaintBlue", "HW_EyeCyan")
    collar(a)
    return a.finish()


def jet():
    style(depth=0.6, back=0.17, crown=0.86, square=3.0, brow=0.02)
    a = start("jet", "HW_PaintOffWhite")
    bezel(a, "HW_PaintCharcoal", 0.042, trim="HW_PaintRed")
    panel(a)
    eyes(a, "HW_EyeAmber", "round", size=0.95, lift=0.01)
    for offset in (-0.2, 0.2):
        stripe(a, "HW_PaintRed", 0.036, offset=offset)
    for w, h in ((0.13, 0.04), (0.04, 0.13)):
        x, y, z = point(0, 0.39, 0.012)
        blob(a, (x, y, z), (w, 0.035, h), "HW_PaintRed", (math.radians(-31), 0, 0))
    # A tail spoiler.
    sweep(a, [(-0.5, 0.55, 0.12), (-0.22, 0.76, 0.24), (0.0, 0.79, 0.26), (0.22, 0.76, 0.24), (0.5, 0.55, 0.12)],
          lambda u: 0.02 + 0.075 * math.sin(u * math.pi), "HW_PaintRed", flat=0.3, facing=(0, 0, 1))
    pods(a, "HW_PaintRed", "HW_PaintOffWhite")
    jaw(a, "HW_PaintOffWhite", "HW_PaintRed")
    collar(a)
    for s in (-1, 1):
        hug(a, [(s * 66, 0.3), (s * 98, 0.22), (s * 150, 0.2)], (0.034, 0.006), "HW_PaintRed", 0.01, flat=0.3)
    return a.finish()


def knight():
    style(top=0.76, crown=1.15, square=4.0, face_h=0.22, face_a=60.0, brow=0.0, face_z=-0.07)
    a = start("knight", "HW_PaintSteel")
    bezel(a, "HW_PaintOffWhite", 0.038, trim="HW_Gold")
    panel(a, top=0.4)
    eyes(a, "HW_EyeAmber", "narrow")
    sweep(a, [point(0, z, 0.04) for z in (0.3, 0.1, -0.1, -0.3, -0.5)], lambda u: 0.022 + 0.024 * u, "HW_PaintOffWhite", flat=0.6)
    hug(a, [(-74, -0.34), (0, -0.4), (74, -0.34)], 0.036, "HW_PaintOffWhite", 0.03, flat=0.6)
    for s in (-1, 1):
        for k, t in enumerate((24, 40, 56)):
            x, y, z = point(s * math.radians(t), -0.45 + k * 0.012, 0.012)
            blob(a, (x, y, z), (0.016, 0.016, 0.045), "HW_PaintCharcoal", (0, 0, s * math.radians(t)))
    # A flowing plume.
    for i, x in enumerate((-0.09, -0.045, 0.0, 0.045, 0.09)):
        sag = abs(x) * 1.4
        sweep(a, [(x * 0.3, -0.12, 0.7), (x, 0.06, 0.98 - sag), (x * 1.8, 0.4, 0.9 - sag), (x * 2.4, 0.66, 0.56 - sag), (x * 2.6, 0.74, 0.24 - sag)],
              lambda u: 0.075 * math.sin((0.12 + u * 0.88) * math.pi) ** 0.8 + 0.006, "HW_PaintRed", flat=0.7)
    lathe(a, [(0.11, 0.0), (0.075, 0.06), (0.04, 0.1)], "HW_PaintOffWhite", (0, -0.11, 0.66))
    pods(a, "HW_PaintSteel", "HW_PaintOffWhite", size=0.86)
    collar(a, "HW_PaintOffWhite")
    return a.finish()


def astro():
    style(width=0.62, crown=0.72, chin=3.2, face_a=68.0, face_h=0.31, square=2.5, brow=0.0, face_z=-0.06)
    a = start("astro", "HW_PaintOffWhite")
    bezel(a, "HW_Gold", 0.06, trim="HW_PaintCharcoal")
    panel(a)
    eyes(a, "HW_EyeCyan", "round", size=1.05, spread=0.17)
    stripe(a, "HW_PaintOrange", 0.045, offset=-0.13)
    stripe(a, "HW_PaintSky", 0.045, offset=0.13)
    pods(a, "HW_PaintSky", "HW_PaintOffWhite", size=0.9, z=-0.05)
    sweep(a, [(0.5, 0.14, 0.28), (0.62, 0.16, 0.54), (0.64, 0.15, 0.76)], (0.028, 0.014), "HW_PaintSteel")
    blob(a, (0.64, 0.15, 0.8), (0.065, 0.065, 0.065), "HW_ItemRed")
    band(a, -0.5, 0.075, "HW_PaintSteel", 0.04, flat=0.85)
    band(a, -0.48, 0.022, "HW_PaintOrange", 0.108)
    for s in (-1, 1):
        x, y, z = point(s * math.radians(44), 0.4, 0.014)
        blob(a, (x, y, z), (0.05, 0.035, 0.035), "HW_PaintCharcoal", (0, 0, s * math.radians(44)))
        blob(a, (x, y - 0.026, z + 0.004), (0.026, 0.016, 0.018), "HW_EyeCoreCool")
    return a.finish()


def viking():
    style(crown=0.74, square=3.0, face_h=0.23, brow=0.075, face_z=-0.05)
    a = start("viking", "HW_PaintSteel")
    bezel(a, "HW_Wood", 0.044, trim="HW_Gold")
    panel(a)
    eyes(a, "HW_EyeAmber", "sharp", lift=0.015)
    band(a, 0.25, 0.058, "HW_Wood", 0.02, flat=0.55)
    stripe(a, "HW_Wood", 0.055, grow=0.025)
    for t in range(-168, 181, 24):
        x, y, z = point(math.radians(t), 0.25, 0.058)
        blob(a, (x, y, z), (0.022, 0.022, 0.022), "HW_PaintSteel", seg=14)
    for s in (-1, 1):
        horn(a, s, [(0.45, 0.02, 0.24), (0.72, 0.0, 0.28), (0.86, -0.03, 0.48), (0.82, -0.08, 0.72), (0.68, -0.13, 0.86)], 0.15, 0.008, "HW_PaintOffWhite")
        lathe(a, [(0.14, -0.05), (0.17, 0.0), (0.14, 0.05)], "HW_Wood", (s * 0.55, 0.02, 0.25), (0, s * SIDE, 0))
    # A full beard in flowing locks, with a moustache.
    for x, depth, long in ((-0.34, 0.0, 0.2), (-0.2, 0.03, 0.34), (-0.065, 0.05, 0.42), (0.065, 0.05, 0.42), (0.2, 0.03, 0.34), (0.34, 0.0, 0.2)):
        y = front(x, -0.43)[1] - depth
        sweep(a, [(x, y + 0.03, -0.4), (x * 1.08, y - 0.05, -0.52), (x * 0.9, y - 0.03, -0.45 - long), (x * 0.74, y + 0.02, -0.5 - long)],
              lambda u: 0.095 * math.sin((0.2 + u * 0.8) * math.pi) ** 0.7 + 0.006, "HW_PaintOrange")
    y = front(0, -0.38)[1] - 0.09
    for s in (-1, 1):
        sweep(a, [(s * 0.02, y, -0.36), (s * 0.18, y - 0.01, -0.39), (s * 0.34, y + 0.07, -0.36), (s * 0.43, y + 0.12, -0.27)], (0.065, 0.012), "HW_PaintOrange")
    collar(a)
    return a.finish()


def samurai():
    style(width=0.6, top=0.6, crown=0.66, square=4.4, face_h=0.23, brow=0.085)
    a = start("samurai", "HW_PaintRed")
    bezel(a, "HW_PaintCharcoal", 0.044, trim="HW_Gold")
    panel(a)
    eyes(a, "HW_EyeAmber", "narrow", lift=0.01)
    for i, (z, grow) in enumerate(((-0.16, 0.05), (-0.3, 0.13), (-0.44, 0.21))):
        angles = [math.radians(t) for t in range(70, 291, 5)]
        rows = [[point(t, z + 0.09 - 0.05 * math.cos(t) ** 2, grow - 0.07) for t in angles],
                [point(t, z + 0.01 - 0.03 * math.cos(t) ** 2, grow - 0.005) for t in angles],
                [point(t, z - 0.07, grow + 0.045) for t in angles]]
        a.surface(rows, "HW_PaintRed" if i % 2 == 0 else "HW_PaintCharcoal", thickness=0.028)
        sweep(a, rows[-1], 0.014, "HW_Gold", sides=10, steps=48)
    band(a, 0.24, 0.05, "HW_Gold", 0.03, 70, flat=0.6, droop=0.03)
    for s in (-1, 1):
        sweep(a, [(s * 0.03, -0.62, 0.3), (s * 0.2, -0.64, 0.42), (s * 0.38, -0.58, 0.62), (s * 0.42, -0.48, 0.86), (s * 0.32, -0.42, 1.0)],
              lambda u: 0.085 * (1 - u) ** 0.7 + 0.008, "HW_Gold", flat=0.34, facing=(0, -1, 0))
    lathe(a, [(0.002, -0.02), (0.1, 0.0), (0.09, 0.04), (0.002, 0.065)], "HW_Gold", (0, -0.62, 0.31), (SIDE, 0, 0))
    blob(a, (0, -0.68, 0.31), (0.035, 0.02, 0.035), "HW_PaintRed")
    jaw(a, "HW_PaintCharcoal", "HW_Gold")
    collar(a)
    return a.finish()


def diver():
    style(width=0.63, crown=0.66, chin=3.0, square=2.0, face_h=0.31, face_a=52.0, brow=0.0)
    a = start("diver", "HW_PaintBrass")
    bezel(a, "HW_PaintBrass", 0.072, trim="HW_DarkMetal")
    panel(a)
    eyes(a, "HW_EyeCyan", "round", spread=0.15)
    for x, y, z in rim_path(1.19, 0.066, 12):
        blob(a, (x, y, z), (0.033, 0.033, 0.033), "HW_PaintSteel", seg=16)
    band(a, -0.46, 0.085, "HW_PaintBrass", 0.045, flat=0.85)
    for t in range(-150, 181, 30):
        x, y, z = point(math.radians(t), -0.46, 0.125)
        blob(a, (x, y, z), (0.026, 0.026, 0.026), "HW_PaintSteel", seg=14)
    lathe(a, [(0.14, -0.04), (0.1, 0.04), (0.1, 0.1), (0.14, 0.12), (0.12, 0.17), (0.002, 0.19)], "HW_PaintBrass", (0, 0.04, 0.62))
    sweep(a, [(0.34, 0.4, -0.2), (0.62, 0.5, 0.15), (0.55, 0.46, 0.62), (0.28, 0.3, 0.84), (0.08, 0.1, 0.76)], lambda u: 0.055 + 0.008 * math.cos(u * 60), "HW_Rubber", steps=64)
    for s in (-1, 1):
        x = point(s * SIDE, -0.04)[0]
        lathe(a, [(0.16, -0.04), (0.18, 0.02), (0.13, 0.07)], "HW_PaintBrass", (x, 0.04, -0.04), (0, s * SIDE, 0))
        blob(a, (x + s * 0.07, 0.04, -0.04), (0.04, 0.11, 0.11), "HW_EyeCyan")
    return a.finish()


def robot():
    style(width=0.62, top=0.6, crown=0.36, chin=9.0, square=7.0, face_h=0.2, face_a=64.0, brow=0.0, face_z=0.0)
    a = start("robot", "HW_PaintSteel")
    bezel(a, "HW_DarkMetal", 0.05, trim="HW_EyeCyanDeep")
    panel(a)
    visor_eye(a, "HW_EyeCyan")
    for s in (-1, 1):
        x = point(s * SIDE, 0.0)[0]
        blob(a, (x + s * 0.02, 0.03, 0.0), (0.09, 0.19, 0.19), "HW_DarkMetal")
        blob(a, (x + s * 0.095, 0.03, 0.0), (0.035, 0.11, 0.11), "HW_EyeCyan")
        sweep(a, [(s * 0.3, 0.05, 0.54), (s * 0.34, 0.05, 0.74), (s * 0.46, 0.05, 0.86)], 0.022, "HW_DarkMetal")
        blob(a, (s * 0.47, 0.05, 0.89), (0.065, 0.065, 0.065), "HW_PaintRed")
    lathe(a, [(0.24, -0.02), (0.22, 0.05), (0.1, 0.08), (0.002, 0.085)], "HW_DarkMetal", (0, 0.02, 0.58))
    y = front(0, -0.38)[1]
    blob(a, (0, y + 0.04, -0.38), (0.29, 0.09, 0.12), "HW_DarkMetal")
    for i in range(5):
        x = -0.16 + i * 0.08
        blob(a, (x, y - 0.045 + abs(x) * 0.1, -0.38), (0.018, 0.02, 0.07), "HW_EyeCyan", seg=14)
    for t in (118, 242):
        hug(a, [(t, -0.4), (t, 0.0), (t, 0.36)], 0.012, "HW_DarkMetal", 0.004)
    collar(a, "HW_DarkMetal", radius=0.055)
    for s in (-1, 1):
        for t, z in ((38, 0.34), (66, 0.34), (140, -0.2), (140, 0.24)):
            x, y, zz = point(s * math.radians(t), z, 0.008)
            blob(a, (x, y, zz), (0.022, 0.022, 0.022), "HW_DarkMetal", seg=10)
    hug(a, [(-34, 0.34), (0, 0.34), (34, 0.34)], 0.018, "HW_DarkMetal", 0.01)
    return a.finish()


def pumpkin():
    style(width=0.66, depth=0.64, top=0.58, crown=0.7, chin=2.8, ribs=11, rib_depth=0.13, square=2.6, face_h=0.23, face_a=58.0, brow=0.0)
    a = start("pumpkin", "HW_PaintOrange")
    bezel(a, "HW_PaintCharcoal", 0.034)
    panel(a)
    eyes(a, "HW_EyeAmber", "carved", lift=0.05, spread=0.17)
    # A crooked grin.
    zig = [(-0.24, -0.2), (-0.17, -0.25), (-0.11, -0.2), (-0.04, -0.27), (0.04, -0.22), (0.11, -0.27), (0.17, -0.2), (0.24, -0.23)]
    pts = [front(x, z, -0.058) for x, z in zig]
    for p0, p1 in zip(pts, pts[1:]):
        sweep(a, [p0, p1], 0.014, "HW_EyeAmber", sides=10, steps=6)
    sweep(a, [(0.0, 0.03, 0.52), (-0.02, 0.03, 0.68), (0.07, 0.04, 0.79), (0.2, 0.03, 0.82)], lambda u: 0.11 - 0.07 * u ** 0.6, "HW_PaintForest", sides=10)
    sweep(a, [(0.05, -0.02, 0.57), (0.28, -0.12, 0.66), (0.45, -0.1, 0.58)], lambda u: 0.005 + 0.13 * math.sin(u * math.pi), "HW_PaintForest", flat=0.12, facing=(0, 0, 1))
    sweep(a, [(-0.06, -0.02, 0.58), (-0.2, -0.1, 0.72), (-0.3, -0.06, 0.66), (-0.24, -0.03, 0.62)], (0.016, 0.006), "HW_PaintForest")
    return a.finish()


def shark():
    style(width=0.58, depth=0.62, back=0.22, crown=0.78, square=2.7, face_h=0.27, brow=0.06)
    a = start("shark", "HW_TitanGrey")
    bezel(a, "HW_PaintOffWhite", 0.05, trim="HW_PaintCharcoal")
    panel(a)
    eyes(a, "HW_EyeAmber", "wicked", lift=0.035, pupil="slit")
    for edge, sign in ((1, -1), (-1, 1)):
        for i in range(8):
            t = math.radians(-42 + i * 12)
            z = S["face_z"] + edge * face_height(t, edge > 0) * (1 - 0.3 * abs(t / 1.08) ** 3) * 0.96
            x, y, _ = point(t, z, 0.02)
            long = 0.1 if i in (1, 6) else 0.075
            sweep(a, [(x, y, z), (x, y - 0.012, z + sign * long * 0.55), (x, y - 0.006, z + sign * long)], (0.034, 0.002), "HW_PaintOffWhite", sides=10, steps=8, flat=0.6, facing=(0, -1, 0))
    sweep(a, [(0, -0.05, 0.54), (0, 0.14, 0.82), (0, 0.38, 1.0), (0, 0.52, 1.02)], lambda u: 0.22 * (1 - u) ** 0.9 + 0.006, "HW_TitanGrey", flat=0.2, facing=(1, 0, 0))
    for s in (-1, 1):
        sweep(a, [(s * 0.5, 0.12, -0.08), (s * 0.74, 0.28, -0.14), (s * 0.88, 0.48, -0.3)], lambda u: 0.14 * (1 - u) + 0.008, "HW_TitanGrey", flat=0.22, facing=(0, 0, 1))
        for k in range(3):
            hug(a, [(s * (92 + k * 11), 0.1), (s * (97 + k * 11), -0.04), (s * (92 + k * 11), -0.18)], 0.013, "HW_PaintCharcoal", 0.004)
    stripe(a, "HW_PaintOffWhite", 0.03, offset=0.27)
    stripe(a, "HW_PaintOffWhite", 0.03, offset=-0.27)
    collar(a, "HW_PaintOffWhite")
    return a.finish()


def dragon():
    style(crown=0.84, square=2.8, face_h=0.24, brow=0.085)
    a = start("dragon", "HW_PaintForest")
    bezel(a, "HW_PaintCharcoal", 0.044, trim="HW_Gold")
    panel(a)
    eyes(a, "HW_EyeAmber", "sharp", pupil="slit", size=1.08)
    for s in (-1, 1):
        horn(a, s, [(0.3, -0.02, 0.44), (0.5, 0.06, 0.68), (0.6, 0.28, 0.84), (0.56, 0.56, 0.9), (0.44, 0.72, 0.82)], 0.13, 0.006, "HW_PaintOffWhite")
        horn(a, s, [(0.52, 0.0, 0.12), (0.72, 0.1, 0.2), (0.82, 0.28, 0.34)], 0.075, 0.005, "HW_PaintOffWhite")
        hug(a, [(s * 4, 0.26), (s * 26, 0.31), (s * 52, 0.24)], lambda u: 0.012 + 0.04 * math.sin(u * math.pi), "HW_PaintForest", 0.032)
        x, y, z = front(s * 0.09, -0.4, 0.07)
        blob(a, (x, y, z), (0.05, 0.05, 0.038), "HW_PaintForest")
        blob(a, (x, y - 0.045, z + 0.006), (0.018, 0.012, 0.012), "HW_PaintCharcoal", seg=12)
        sweep(a, [front(s * 0.16, -0.42, 0.02), (s * 0.2, -0.58, -0.5), (s * 0.19, -0.57, -0.62)], (0.036, 0.003), "HW_PaintOffWhite")
    for i, (y, z) in enumerate(((-0.22, 0.6), (0.04, 0.66), (0.3, 0.58), (0.5, 0.42), (0.6, 0.18), (0.62, -0.08))):
        size = 0.09 - i * 0.008
        sweep(a, [(0, y, z - 0.06), (0, y + 0.09, z + 0.1), (0, y + 0.2, z + 0.15 - i * 0.01)], (size, 0.004), "HW_Gold", flat=0.45, facing=(1, 0, 0))
    pods(a, "HW_PaintForest", "HW_Gold", size=0.84)
    jaw(a, "HW_PaintForest", "HW_Gold")
    collar(a)
    return a.finish()


def alien():
    style(width=0.66, top=0.82, crown=0.9, chin=2.4, taper=0.24, square=2.2, face_h=0.25, face_a=60.0, brow=-0.02, face_z=-0.07)
    a = start("alien", "HW_PaintLime")
    bezel(a, "HW_PaintForest", 0.034, trim="HW_EyePurpleDeep")
    panel(a, top=0.4)
    eyes(a, "HW_EyePurple", "slant", spread=0.17)
    for x, z, r in ((0.0, 0.36, 0.075), (-0.17, 0.52, 0.045), (0.2, 0.47, 0.032)):
        px, py, pz = front(x, z, -0.012)
        blob(a, (px, py, pz), (r, r * 0.45, r), "HW_PaintForest", (math.radians(-25), 0, math.atan2(px, -py)))
    px, py, pz = front(0.0, 0.36, 0.022)
    blob(a, (px, py, pz), (0.038, 0.022, 0.048), "HW_EyePurple", (math.radians(-25), 0, 0))
    for s in (-1, 1):
        sweep(a, [(s * 0.2, 0.0, 0.7), (s * 0.34, -0.03, 0.9), (s * 0.52, -0.1, 0.96), (s * 0.6, -0.14, 0.9)], (0.032, 0.016), "HW_PaintLime")
        blob(a, (s * 0.61, -0.15, 0.87), (0.075, 0.075, 0.085), "HW_EyePurple")
        hug(a, [(s * 96, 0.3), (s * 112, 0.05), (s * 100, -0.25)], (0.035, 0.02), "HW_PaintForest", 0.004, flat=0.5)
    collar(a, "HW_PaintForest")
    return a.finish()


def wizard():
    style(top=0.6, crown=0.7, square=2.6, face_h=0.24, face_a=58.0, brow=0.0, face_z=-0.09)
    a = start("wizard", "HW_PaintPurple")
    bezel(a, "HW_Gold", 0.036, trim="HW_PaintBlue")
    panel(a, top=0.25)
    eyes(a, "HW_EyeCyan", "round", spread=0.16)
    # A broad floppy brim and a crooked cone.
    lathe(a, [(0.38, 0.0), (0.62, -0.015), (0.84, -0.01), (0.86, 0.025), (0.62, 0.035), (0.38, 0.06)], "HW_PaintBlue", (0, 0.03, 0.33),
          wave=lambda t, r: 0.07 * math.sin(t * 2 + 0.5) * max(0, r - 0.45) / 0.4)
    sweep(a, [(0, 0.04, 0.34), (0.0, 0.05, 0.6), (0.04, 0.12, 0.82), (0.16, 0.26, 0.92), (0.34, 0.36, 0.88), (0.42, 0.4, 0.77)],
          lambda u: 0.48 * (1 - u) ** 1.25 + 0.012, "HW_PaintBlue", sides=32, steps=28)
    lathe(a, [(0.492, -0.03), (0.485, 0.05), (0.455, 0.09)], "HW_Gold", (0, 0.042, 0.39))

    def star(x, y, z, size):
        arms = [(math.cos(SIDE + i / 5 * TAU), math.sin(SIDE + i / 5 * TAU)) for i in range(5)]
        for dx, dz in arms:
            sweep(a, [(x, y, z), (x + dx * size, y - 0.004, z + dz * size)], (size * 0.34, 0.004), "HW_Gold", sides=10, steps=6, flat=0.45, facing=(0, -1, 0))

    star(-0.03, -0.37, 0.62, 0.13)
    star(0.22, -0.18, 0.76, 0.06)
    for x, long in ((-0.28, 0.12), (-0.14, 0.22), (0.0, 0.30), (0.14, 0.22), (0.28, 0.12)):
        y = front(x, -0.42)[1] - 0.02
        sweep(a, [(x, y + 0.03, -0.36), (x * 1.05, y - 0.07, -0.5), (x * 0.75, y - 0.04, -0.45 - long), (x * 0.4 + 0.05, y - 0.02, -0.52 - long)],
              lambda u: 0.1 * math.sin((0.22 + u * 0.78) * math.pi) ** 0.8 + 0.004, "HW_PaintOffWhite")
    y = front(0, -0.37)[1] - 0.08
    for s in (-1, 1):
        sweep(a, [(s * 0.01, y, -0.34), (s * 0.2, y + 0.0, -0.4), (s * 0.4, y + 0.1, -0.34)], (0.055, 0.006), "HW_PaintOffWhite")
    pods(a, "HW_PaintPurple", "HW_Gold", size=0.76, z=-0.08)
    return a.finish()


def gladiator():
    style(crown=0.7, square=3.0, face_h=0.27, brow=0.05)
    a = start("gladiator", "HW_PaintBrass")
    bezel(a, "HW_Gold", 0.05, trim="HW_PaintRed")
    panel(a)
    eyes(a, "HW_EyeAmber", "sharp")
    for t in (-30, -10, 10, 30):
        hug(a, [(t * 0.8, 0.18), (t * 1.12, -0.07), (t * 0.9, -0.38)], 0.017, "HW_Gold", 0.062)
    hug(a, [(-52, -0.16), (0, -0.2), (52, -0.16)], 0.017, "HW_Gold", 0.064)
    # A tall brush crest.
    sweep(a, [(0, -0.5, 0.42), (0, -0.2, 0.7), (0, 0.2, 0.72), (0, 0.52, 0.46)], 0.05, "HW_Gold", flat=0.8, facing=(0, 0, 1))
    for i in range(15):
        u = i / 14
        angle = math.radians(-52 + u * 138)
        base = Vector((0, math.sin(angle) * 0.56, math.cos(angle) * 0.62 + 0.06))
        out = Vector((0, math.sin(angle) * 0.8 + 0.22, math.cos(angle)))
        long = 0.2 + 0.14 * math.sin(u * math.pi)
        sweep(a, [base, base + out * long * 0.65, base + out * long + Vector((0, 0.08, -0.03))], (0.078, 0.018), "HW_PaintRed", sides=10, steps=8, flat=0.7, facing=(1, 0, 0))
    for s in (-1, 1):
        sweep(a, [point(s * math.radians(66), 0.08, 0.03), point(s * math.radians(76), -0.2, 0.07), point(s * math.radians(56), -0.46, 0.05)],
              lambda u: 0.05 + 0.1 * math.sin((0.15 + u * 0.8) * math.pi), "HW_PaintBrass", flat=0.25)
        x = point(s * SIDE, 0.06)[0]
        lathe(a, [(0.002, -0.03), (0.13, -0.02), (0.11, 0.045), (0.002, 0.075)], "HW_Gold", (x, 0.03, 0.06), (0, s * SIDE, 0))
    band(a, 0.23, 0.042, "HW_Gold", 0.024, 86, flat=0.6, droop=0.05)
    collar(a, "HW_Gold")
    return a.finish()


def cat():
    style(width=0.64, top=0.6, crown=0.66, chin=3.2, square=2.4, face_h=0.27, face_a=64.0, brow=-0.015)
    a = start("cat", "HW_PaintCharcoal")
    bezel(a, "HW_PaintCharcoal", 0.04, trim="HW_PaintSteel")
    panel(a)
    eyes(a, "HW_EyeAmber", "big", pupil="slit", spread=0.175, lift=0.035)
    for s in (-1, 1):
        pointed_ear(a, s, "HW_PaintCharcoal", "HW_PaintPink", 0.32, 0.42, 0.22)
        y = front(s * 0.14, -0.43, 0.04)[1]
        blob(a, (s * 0.085, y + 0.01, -0.43), (0.11, 0.07, 0.075), "HW_PaintOffWhite")
        for k, (reach, drop) in enumerate(((0.7, -0.33), (0.76, -0.44), (0.68, -0.55))):
            sweep(a, [(s * 0.13, y - 0.05, -0.41 - k * 0.025), (s * 0.42, y - 0.02, -0.4 - k * 0.045), (s * reach, y + 0.18, drop)], (0.011, 0.003), "HW_PaintOffWhite", sides=8)
    y = front(0, -0.37, 0.08)[1]
    blob(a, (0, y, -0.37), (0.055, 0.04, 0.038), "HW_PaintPink")
    collar(a, "HW_PaintRed", radius=0.045)
    lathe(a, [(0.002, -0.07), (0.08, -0.05), (0.07, 0.04), (0.025, 0.075), (0.002, 0.08)], "HW_Gold", (0, front(0, -0.58, 0.07)[1], -0.6))
    for k, turn in enumerate((-16, 0, 16)):
        hug(a, [(turn, 0.27), (turn * 1.25, 0.36), (turn * 1.35, 0.44 - abs(turn) * 0.002)], (0.022, 0.004), "HW_PaintSteel", 0.006, flat=0.35)
    return a.finish()


def frog():
    style(width=0.7, depth=0.62, top=0.52, crown=0.6, chin=2.6, square=2.3, face_h=0.22, face_a=66.0, brow=-0.03, face_z=-0.09)
    a = start("frog", "HW_PaintLime")
    bezel(a, "HW_PaintForest", 0.038)
    panel(a)
    eyes(a, "HW_EyeCyan", "sleepy", spread=0.19, lift=0.05)
    for s in (-1, 1):
        blob(a, (s * 0.34, -0.04, 0.5), (0.24, 0.22, 0.23), "HW_PaintLime")
        blob(a, (s * 0.35, -0.17, 0.53), (0.165, 0.11, 0.165), "HW_PaintOffWhite")
        blob(a, (s * 0.34, -0.272, 0.53), (0.085, 0.032, 0.1), "HW_PaintCharcoal")
        blob(a, (s * 0.31, -0.302, 0.57), (0.028, 0.012, 0.028), "HW_PaintOffWhite", seg=14)
        sweep(a, [(s * 0.14, -0.14, 0.62), (s * 0.36, -0.2, 0.74), (s * 0.55, -0.08, 0.62)], (0.025, 0.012), "HW_PaintForest")
        x, y, z = point(s * math.radians(58), -0.34, 0.004)
        blob(a, (x, y, z), (0.09, 0.03, 0.065), "HW_PaintPink", (0, 0, s * math.radians(58)))
        x, y, z = front(s * 0.07, 0.27, 0.012)
        blob(a, (x, y, z), (0.018, 0.012, 0.012), "HW_PaintForest", seg=12)
    hug(a, [(-56, -0.33), (-26, -0.45), (0, -0.47), (26, -0.45), (56, -0.33)], lambda u: 0.012 + 0.028 * math.sin(u * math.pi), "HW_PaintForest", 0.022)
    collar(a, "HW_PaintForest")
    return a.finish()


def bunny():
    style(width=0.6, top=0.6, crown=0.68, chin=3.0, square=2.3, face_h=0.27, brow=-0.02)
    a = start("bunny", "HW_PaintPink")
    bezel(a, "HW_PaintOffWhite", 0.04, trim="HW_PaintRed")
    panel(a)
    eyes(a, "HW_EyeCyan", "big", spread=0.17, size=0.96, pupil="dot")
    # One ear stands, the other flops.
    for s, path in ((-1, [(-0.22, 0.05, 0.5), (-0.34, 0.08, 0.84), (-0.42, 0.08, 1.14), (-0.44, 0.04, 1.28)]),
                    (1, [(0.22, 0.05, 0.5), (0.34, 0.06, 0.88), (0.5, -0.02, 1.02), (0.7, -0.12, 0.9)])):
        shape = lambda u: 0.07 + 0.09 * math.sin((0.1 + u * 0.82) * math.pi) ** 1.2
        sweep(a, path, shape, "HW_PaintPink", sides=16, flat=0.46, facing=(0, -1, 0))
        inner = [(x, y - 0.062 - 0.015 * (i in (1, 2)), z) for i, (x, y, z) in enumerate(path)]
        sweep(a, [Vector(inner[0]).lerp(Vector(inner[1]), 0.45), inner[1], inner[2], Vector(inner[2]).lerp(Vector(inner[3]), 0.7)],
              lambda u: 0.008 + 0.07 * math.sin((0.05 + u * 0.9) * math.pi), "HW_PaintOffWhite", flat=0.22, facing=(0, -1, 0))
    y = front(0, -0.39, 0.07)[1]
    blob(a, (0, y, -0.38), (0.06, 0.04, 0.045), "HW_PaintRed")
    for s in (-1, 1):
        blob(a, (s * 0.12, y + 0.03, -0.43), (0.125, 0.075, 0.08), "HW_PaintOffWhite")
        blob(a, (s * 0.043, y - 0.025, -0.53), (0.038, 0.024, 0.065), "HW_PaintOffWhite")
    pods(a, "HW_PaintOffWhite", "HW_PaintPink", size=0.82)
    # A fluffy tail.
    blob(a, (0, 0.62, -0.24), (0.17, 0.15, 0.17), "HW_PaintOffWhite")
    collar(a, "HW_PaintOffWhite")
    return a.finish()


def cowboy():
    style(top=0.56, crown=0.64, square=3.0, face_h=0.23, brow=0.06, face_z=-0.09)
    a = start("cowboy", "HW_PaintTan")
    bezel(a, "HW_Wood", 0.038)
    panel(a, top=0.22)
    eyes(a, "HW_EyeAmber", "narrow", lift=0.015)
    # A wide hat with the brim curled up at the sides.
    lathe(a, [(0.36, 0.0), (0.62, -0.01), (0.86, 0.0), (0.885, 0.035), (0.86, 0.05), (0.6, 0.04), (0.36, 0.06)], "HW_Wood", (0, 0.03, 0.34), (math.radians(-5), 0, 0),
          wave=lambda t, r: max(0, r - 0.42) * (0.55 * math.cos(t) ** 4 - 0.14 * math.sin(t) ** 2), squash=0.94)
    lathe(a, [(0.44, 0.0), (0.43, 0.14), (0.4, 0.28), (0.32, 0.36), (0.18, 0.37), (0.002, 0.32)], "HW_Wood", (0, 0.04, 0.37), (math.radians(-5), 0, 0),
          wave=lambda t, r: 0.05 * abs(math.cos(t)) * (r < 0.4) * (r / 0.4), squash=0.92)
    lathe(a, [(0.448, 0.02), (0.452, 0.07), (0.438, 0.105)], "HW_PaintCharcoal", (0, 0.04, 0.37), (math.radians(-5), 0, 0), squash=0.92)
    for i in range(5):
        t = SIDE + i / 5 * TAU
        sweep(a, [(0, -0.39, 0.45), (math.cos(t) * 0.1, -0.395, 0.45 + math.sin(t) * 0.1)], (0.032, 0.006), "HW_Gold", sides=10, steps=6, flat=0.5, facing=(0, -1, 0))
    # A knotted bandana.
    rows = []
    for j in range(9):
        v = j / 8
        half = 66 * (1 - v) + 4
        z = -0.3 - v * 0.36
        rows.append([point(math.radians(-half + 2 * half * i / 24), max(z, -0.56), 0.04 + 0.05 * v + 0.012 * math.sin(i * 1.4) * v) if z > -0.56
                     else (point(math.radians(-half + 2 * half * i / 24), -0.56, 0.04 + 0.05 * v)[0],
                           point(math.radians(-half + 2 * half * i / 24), -0.56, 0.1 + 0.05 * v)[1], z) for i in range(25)])
    a.surface(rows, "HW_PaintRed", thickness=0.018)
    band(a, -0.29, 0.032, "HW_PaintRed", 0.035, 96, flat=0.8, droop=0.03)
    for s in (-1, 1):
        x, y, z = point(s * math.radians(100), -0.3, 0.03)
        blob(a, (x, y, z), (0.07, 0.07, 0.06), "HW_PaintRed")
        sweep(a, [(x, y, z), (x + s * 0.12, y + 0.1, z - 0.1), (x + s * 0.14, y + 0.14, z - 0.24)], lambda u: 0.012 + 0.05 * math.sin(u * math.pi * 0.8), "HW_PaintRed", flat=0.2)
    pods(a, "HW_Wood", "HW_Gold", size=0.72, z=-0.07)
    return a.finish()


def king():
    style(top=0.6, crown=0.74, square=2.9, face_h=0.25, brow=0.03, face_z=-0.09)
    a = start("king", "HW_PaintPurple")
    bezel(a, "HW_Gold", 0.052, trim="HW_PaintOffWhite")
    panel(a, top=0.22)
    eyes(a, "HW_EyeAmber", "sharp", lift=0.02)
    # The crown: a flaring band and eight curved points.
    lathe(a, [(0.43, 0.0), (0.455, 0.08), (0.48, 0.19), (0.45, 0.2), (0.4, 0.06)], "HW_Gold", (0, 0.02, 0.4))
    for i in range(8):
        t = i / 8 * TAU - SIDE
        c, s = math.cos(t), math.sin(t)
        tall = 0.34 if i % 2 == 0 else 0.25
        sweep(a, [(c * 0.45, s * 0.45 + 0.02, 0.55), (c * 0.5, s * 0.5 + 0.02, 0.55 + tall * 0.6), (c * 0.56, s * 0.56 + 0.02, 0.55 + tall)],
              lambda u: 0.11 * (1 - u) ** 0.9 + 0.012, "HW_Gold", flat=0.32, facing=(c, s, 0))
        blob(a, (c * 0.562, s * 0.562 + 0.02, 0.57 + tall), (0.04, 0.04, 0.04), "HW_Gold", seg=16)
        blob(a, (c * 0.462, s * 0.462 + 0.02, 0.49), (0.045, 0.045, 0.058), "HW_ItemRed" if i % 2 == 0 else "HW_PaintSky", seg=18)
    blob(a, (0, 0.02, 0.58), (0.37, 0.37, 0.24), "HW_PaintRed")
    blob(a, (0, 0.02, 0.84), (0.06, 0.06, 0.06), "HW_Gold")
    # A fur collar flecked with black.
    band(a, -0.5, 0.095, "HW_PaintOffWhite", 0.04, flat=0.85)
    for t in range(-160, 181, 32):
        x, y, z = point(math.radians(t), -0.5, 0.13)
        blob(a, (x, y, z), (0.014, 0.014, 0.032), "HW_PaintCharcoal", seg=10)
    y = front(0, -0.37)[1] - 0.05
    for s in (-1, 1):
        sweep(a, [(s * 0.01, y, -0.37), (s * 0.17, y, -0.41), (s * 0.33, y + 0.06, -0.37), (s * 0.38, y + 0.09, -0.28)], (0.045, 0.008), "HW_PaintOffWhite")
    pods(a, "HW_Gold", "HW_ItemRed", size=0.84)
    return a.finish()


def unicorn():
    style(width=0.6, top=0.62, crown=0.72, chin=3.0, square=2.3, face_h=0.27, brow=-0.02)
    a = start("unicorn", "HW_PaintOffWhite")
    bezel(a, "HW_PaintPink", 0.042, trim="HW_Gold")
    panel(a)
    eyes(a, "HW_EyePurple", "big", spread=0.17, pupil="dot")
    for s in (-1, 1):
        for k, (dx, dz) in enumerate(((0.09, 0.07), (0.11, 0.025))):
            x, y, z = front(s * 0.25, -0.01 + 0.025 - k * 0.04, -0.052)
            sweep(a, [(x, y, z + 0.05), (x + s * dx, y - 0.005, z + 0.05 + dz)], (0.013, 0.002), "HW_EyeCore", sides=8, steps=6)
    # A spiralled horn.
    root = Vector((0, -0.4, 0.45))
    tip = Vector((0, -0.66, 1.12))
    axis = tip - root
    side = Vector((1, 0, 0))
    out = axis.cross(side).normalized()
    sweep(a, [root, tip], (0.11, 0.008), "HW_Gold", sides=24)
    spiral = []
    for i in range(64):
        u = i / 63 * 0.94
        r = 0.11 + (0.008 - 0.11) * u
        angle = u * TAU * 4.5
        spiral.append(root + axis * u + (side * math.cos(angle) + out * math.sin(angle)) * r)
    sweep(a, spiral, (0.022, 0.004), "HW_PaintOffWhite", sides=6, steps=96)
    # A flowing mane down one side and the back.
    colours = ("HW_PaintPink", "HW_PaintPurple", "HW_PaintSky", "HW_PaintLime", "HW_PaintYellow")
    for i, mat in enumerate(colours):
        lift = 0.64 - i * 0.085
        x = -0.06 - i * 0.075
        sweep(a, [(x * 0.4, -0.22 + i * 0.07, lift), (x - 0.06, 0.18 + i * 0.07, lift + 0.12), (x - 0.3, 0.5 + i * 0.04, lift - 0.08), (x - 0.4, 0.66, lift - 0.42), (x - 0.34, 0.76, lift - 0.62)],
              lambda u: 0.11 * math.sin((0.14 + u * 0.86) * math.pi) ** 0.8 + 0.006, mat, flat=0.55)
    sweep(a, [(0.06, -0.36, 0.55), (0.28, -0.46, 0.5), (0.46, -0.42, 0.34), (0.54, -0.34, 0.14)], lambda u: 0.085 * math.sin((0.2 + u * 0.8) * math.pi) + 0.004, "HW_PaintPink", flat=0.55)
    for s in (-1, 1):
        pointed_ear(a, s, "HW_PaintOffWhite", "HW_PaintPink", 0.36, 0.32, 0.14)
        x, y, z = point(s * math.radians(62), -0.34, 0.0)
        blob(a, (x, y, z), (0.07, 0.025, 0.045), "HW_PaintPink", (0, 0, s * math.radians(62)))
    pods(a, "HW_PaintPink", "HW_PaintSky", size=0.76)
    collar(a, "HW_PaintPink")
    return a.finish()


def reaper():
    style(width=0.62, top=0.68, crown=0.7, chin=2.6, taper=0.22, square=2.2, face_h=0.2, face_a=62.0, brow=0.07, face_z=0.0)
    a = start("reaper", "HW_PaintOffWhite")
    bezel(a, "HW_PaintCharcoal", 0.036, trim="HW_EyePurpleDeep")
    panel(a)
    eyes(a, "HW_EyePurple", "wicked", spread=0.17, lift=-0.005, size=1.05)
    # Cheekbones, a nose hollow and a row of teeth.
    for s in (-1, 1):
        hug(a, [(s * 24, -0.22), (s * 52, -0.25), (s * 76, -0.12)], lambda u: 0.012 + 0.05 * math.sin(u * math.pi), "HW_PaintOffWhite", 0.016)
        x, y, z = front(s * 0.028, -0.3, 0.004)
        blob(a, (x, y, z), (0.026, 0.016, 0.055), "HW_PaintCharcoal", (0, math.radians(s * 24), 0))
    y = front(0, -0.45, 0.0)[1]
    blob(a, (0, y + 0.07, -0.45), (0.3, 0.09, 0.115), "HW_PaintCharcoal")
    for row, z in ((1, -0.41), (-1, -0.5)):
        for i in range(7):
            x = -0.21 + i * 0.07
            blob(a, (x, y - 0.022 + x * x * 1.1, z), (0.03, 0.028, 0.048), "HW_PaintOffWhite", seg=16)
    for path in (((18, 0.62), (8, 0.5), (24, 0.42), (14, 0.3), (22, 0.24)), ((8, 0.5), (-8, 0.46), (-12, 0.39))):
        pts = [point(math.radians(t), z, 0.004) for t, z in path]
        for p0, p1 in zip(pts, pts[1:]):
            sweep(a, [p0, p1], 0.011, "HW_PaintCharcoal", sides=8, steps=6)
    # Purple soul fire rising behind.
    for x, tall, lean in ((-0.3, 0.38, -0.16), (0.0, 0.52, 0.06), (0.3, 0.34, 0.18)):
        base = Vector((x, 0.38, 0.4))
        sweep(a, [base, base + Vector((lean * 0.2, 0.14, tall * 0.5)), base + Vector((lean, 0.18, tall * 0.8)), base + Vector((lean * 0.4, 0.26, tall + 0.12))],
              lambda u: 0.12 * (1 - u) ** 0.9 + 0.004, "HW_EyePurple", flat=0.4, facing=(0, 1, 0))
    return a.finish()


def overlord():
    style(crown=0.76, square=3.2, brow=0.06)
    a = start("overlord", "HW_Gold")
    bezel(a, "HW_Gold", 0.05, trim="HW_ItemRed")
    panel(a)
    eyes(a, "HW_EyeAmber", "sharp", size=1.06)
    band(a, 0.4, 0.052, "HW_Gold", 0.025, flat=0.6)
    for i in range(7):
        t = i / 7 * TAU
        x, y, _ = point(t, 0.42, 0.02)
        tall = 0.36 if i == 0 else 0.28 if i % 2 == 0 else 0.22
        sweep(a, [(x, y, 0.42), (x * 1.1, y * 1.1, 0.42 + tall * 0.6), (x * 1.08, y * 1.08, 0.42 + tall)], lambda u: 0.095 * (1 - u) ** 0.8 + 0.008, "HW_Gold", flat=0.4, facing=(x, y, 0))
    x, y, z = point(0, 0.4, 0.075)
    blob(a, (x, y, z), (0.06, 0.04, 0.08), "HW_ItemRed")
    pods(a, "HW_Gold", "HW_PaintYellow", size=0.92)
    jaw(a, "HW_Gold")
    collar(a)
    return a.finish()


def shade(obj, rays=40, reach=0.3, strength=0.9):
    """Bakes soft contact shadows into vertex colours: darker in creases, under rims and beneath."""
    mesh = obj.data
    verts = [v.co.copy() for v in mesh.vertices]
    tree = BVHTree.FromPolygons(verts, [list(p.vertices) for p in mesh.polygons])
    directions = []
    for i in range(rays * 2):
        z = 1 - (i + 0.5) / rays
        r = math.sqrt(max(0.0, 1 - z * z))
        turn = i * 2.39996323
        directions.append(Vector((math.cos(turn) * r, math.sin(turn) * r, z)))
    glowing = set()
    for polygon in mesh.polygons:
        name = mesh.materials[polygon.material_index].name
        if "Eye" in name or "Shine" in name:
            glowing.update(polygon.vertices)
    normals = [n.vector.copy() for n in mesh.vertex_normals]
    values = []
    for i, co in enumerate(verts):
        if i in glowing:
            values.append(1.0)
            continue
        n = normals[i]
        origin = co + n * 0.006
        blocked = total = 0.0
        for d in directions:
            facing = d.dot(n)
            if facing <= 0.05:
                continue
            total += facing
            hit = tree.ray_cast(origin, d, reach)
            if hit[0] is not None:
                blocked += facing * (1 - hit[3] / reach) ** 0.6
        open_sky = 1 - strength * (blocked / total if total else 0)
        # A little darker toward the chin, which gives the whole shape volume.
        height = min(1.0, max(0.0, (co.z + 0.6) / 0.95))
        values.append(max(0.3, open_sky) * (0.8 + 0.2 * height * height * (3 - 2 * height)))
    layer = mesh.color_attributes.new("Color", "FLOAT_COLOR", "POINT")
    for i, value in enumerate(values):
        layer.data[i].color = (value, value, value, 1.0)
    mesh.color_attributes.active_color = layer
    return obj


def ease(t):
    t = min(1.0, max(0.0, t))
    return t * t * (3 - 2 * t)


def sculpt(obj):
    """Pulls the whole model away from a plain egg: swelling temples, a pinched cheek and tapered jaw,
    an overhanging brow, a chin that juts forward and a crown swept back. Everything on the helmet
    moves together, so eyes and fittings stay seated."""
    bell = lambda z, at, wide: math.exp(-((z - at) / wide) ** 2)
    for v in obj.data.vertices:
        x, y, z = v.co
        ahead = ease(-y / 0.45)
        behind = ease(y / 0.45)
        wide = 1 + 0.075 * bell(z, 0.17, 0.22) - 0.15 * ease((-z - 0.12) / 0.48) - 0.045 * bell(z, -0.2, 0.11)
        x *= wide
        y -= ahead * (0.07 * bell(z, 0.25, 0.11) + 0.085 * bell(z, -0.45, 0.13))
        y += behind * 0.08 * bell(z, 0.08, 0.3)
        # The crown leans back, and the very top flattens a little.
        lean = max(0.0, min(z, 0.75) - 0.08)
        y += 0.2 * lean ** 1.5
        z -= 0.09 * max(0.0, min(z, 0.7) - 0.34)
        # The chin comes to a blunt point.
        z -= 0.065 * ahead * ease((-z - 0.3) / 0.28) * max(0.0, 1 - abs(x) * 2.2)
        v.co = (x, y, z)
    obj.data.update()
    return obj


def paint(obj):
    """Painted colour in the vertices: light on top and along raised edges, warmer and deeper below."""
    mesh = obj.data
    layer = mesh.color_attributes["Color"]
    lamps = set()
    for polygon in mesh.polygons:
        name = mesh.materials[polygon.material_index].name
        if "Eye" in name or "Shine" in name:
            lamps.update(polygon.vertices)
    count = len(mesh.vertices)
    total = [Vector((0, 0, 0)) for _ in range(count)]
    links = [0] * count
    for edge in mesh.edges:
        i, j = edge.vertices
        total[i] += mesh.vertices[j].co
        total[j] += mesh.vertices[i].co
        links[i] += 1
        links[j] += 1
    normals = [n.vector.copy() for n in mesh.vertex_normals]
    for i, vertex in enumerate(mesh.vertices):
        if i in lamps or not links[i]:
            continue
        co = vertex.co
        bulge = (co - total[i] / links[i]).dot(normals[i])
        edge_light = 0.17 * ease(bulge / 0.007) - 0.12 * ease(-bulge / 0.007)
        up = ease((co.z + 0.55) / 1.15)
        value = layer.data[i].color[0] * (0.76 + 0.2 * up) + edge_light + max(0.0, normals[i].z) * 0.07
        value *= 1 + 0.04 * math.sin(co.x * 11 + co.z * 7) * math.sin(co.y * 9 - co.z * 13)
        value = max(0.14, min(1.0, value))
        layer.data[i].color = (value ** 0.88, value ** 1.1, value ** 1.28 if value < 0.75 else value ** 1.05, 1.0)
    return obj


def shaped(obj):
    return paint(shade(sculpt(obj)))


def shaded(build):
    return lambda: shaped(build())


HELMET_BUILDERS = {
    f"hw_char_{build.__name__}": shaded(build)
    for build in (striker, titan, phantom, volt, jet, knight, astro, viking, samurai, diver, robot, pumpkin, shark, dragon, alien,
                  wizard, gladiator, cat, frog, bunny, cowboy, king, unicorn, reaper, overlord)
}

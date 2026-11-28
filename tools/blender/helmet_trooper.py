"""Trooper helmet: an original rounded tactical shell with an open face area.

Origin = head socket (centre of the head volume). Front is -Y. Envelope 0.70 W x 0.72 D x 0.62 H.
Run inside Blender: exec(compile(open(PATH).read(), PATH, "exec"), {"__file__": PATH})
"""
import math
import sys
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
import importlib
import hw_lib

importlib.reload(hw_lib)
from hw_lib import Asset, export_glb, render, triangles

A, B, C = 0.315, 0.335, 0.315  # shell radii: width, depth, height
LIFT = 0.015                   # shell centre above the head socket
SIDES = 32


def smooth(edge0, edge1, x):
    t = min(1, max(0, (x - edge0) / (edge1 - edge0)))
    return t * t * (3 - 2 * t)


def rim_height(theta):
    """Lower edge of the shell. theta 0 is the front. High over the face, low at the sides and back."""
    a = abs(math.atan2(math.sin(theta), math.cos(theta)))
    front_to_side = smooth(math.radians(38), math.radians(88), a)
    back = smooth(math.radians(110), math.radians(170), a)
    return 0.105 - 0.215 * front_to_side - 0.03 * back


def shell_point(theta, z, grow=0.0):
    """Point on the shell surface at height z (relative to the head socket)."""
    k = min(1, max(-1, (z - LIFT) / C))
    ring = math.sqrt(max(0.0, 1 - k * k)) ** 0.82  # fuller than an ellipsoid
    return (math.sin(theta) * (A * ring + grow), -math.cos(theta) * (B * ring + grow), z)


def band(asset, mat, z_of, steps, grow_of, thickness=0.0):
    rows = []
    for s in range(steps + 1):
        row = []
        for i in range(SIDES):
            theta = i / SIDES * math.tau
            row.append(shell_point(theta, z_of(theta, s / steps), grow_of(s / steps)))
        rows.append(row)
    return asset.surface(rows, mat, closed=True, thickness=thickness)


def build():
    helmet = Asset("hw_helmet_trooper")
    top = LIFT + C

    # Main dome: latitude rings from the rim to the crown.
    def dome_z(theta, t):
        low = rim_height(theta)
        start = math.asin((low - LIFT) / C)
        return LIFT + C * math.sin(start + (math.pi / 2 - start) * t)

    band(helmet, "HW_PaintOlive", dome_z, 7, lambda t: 0.0)

    # Rubber brim wrapping the lower edge.
    rows = []
    for dz, grow in ((0.052, 0.0), (0.045, 0.024), (-0.004, 0.028), (-0.018, 0.008), (-0.006, -0.025)):
        rows.append([shell_point(i / SIDES * math.tau, rim_height(i / SIDES * math.tau) + dz, grow) for i in range(SIDES)])
    helmet.surface(rows, "HW_PaintCharcoal", closed=True)

    # Neck guard below the brim around the sides and back, open at the front.
    arc = [math.radians(a) for a in range(72, 289, 12)]
    guard = []
    for z_off, radius in ((0.0, 0.93), (-0.075, 0.87), (-0.145, 0.74)):
        guard.append([
            (math.sin(t) * A * radius, -math.cos(t) * B * radius, rim_height(t) + z_off)
            for t in arc
        ])
    helmet.surface(guard, "HW_Fabric", thickness=0.018)

    # Face panel: a dark curved screen inside the opening, where expressions are drawn.
    face_angles = [math.radians(a) for a in range(-66, 67, 11)]
    face = []
    for z, radius in ((0.135, 0.86), (0.05, 0.895), (-0.06, 0.875), (-0.135, 0.80)):
        face.append([(math.sin(t) * A * radius, -math.cos(t) * B * radius, z) for t in face_angles])
    helmet.surface(face, "HW_Visor", thickness=0.012)

    # Chin guard: a chunky curved bar joining both ear guards.
    chin_angles = [math.radians(a) for a in range(-84, 85, 14)]
    chin = []
    for z_off, radius in ((0.03, 0.90), (0.038, 0.975), (-0.034, 0.975), (-0.045, 0.89), (0.03, 0.90)):
        chin.append([
            (math.sin(t) * A * radius, -math.cos(t) * B * radius,
             -0.175 + z_off + 0.075 * (abs(t) / math.radians(84)) ** 2)
            for t in chin_angles
        ])
    helmet.surface(chin, "HW_PaintCharcoal")
    helmet.box((0.1, 0.035, 0.045), (0, -B * 0.99, -0.178), "HW_PaintOrange", bevel=0.01)

    # Ear guards.
    side = math.pi / 2
    for s in (-1, 1):
        helmet.cylinder(0.098, 0.062, (s * 0.306, 0.0, -0.07), "HW_PaintCharcoal", sides=12, bevel=0.014, rot=(0, side, 0))
        helmet.cylinder(0.056, 0.022, (s * 0.338, 0.0, -0.07), "HW_PaintSteel", sides=12, bevel=0.006, rot=(0, side, 0))
        helmet.cylinder(0.022, 0.012, (s * 0.351, 0.0, -0.07), "HW_PaintOrange", sides=8, rot=(0, side, 0))
        # Accessory rail above each ear.
        helmet.box((0.028, 0.2, 0.034), (s * 0.317, 0.005, 0.075), "HW_DarkMetal", bevel=0.008)

    # Orange stripe running front to back over the crown.
    for half_width, grow, mat in ((0.046, 0.007, "HW_PaintOrange"),):
        rows = []
        steps = 12
        for s in range(steps + 1):
            u = s / steps
            theta = 0.0 if u <= 0.5 else math.pi
            local = u * 2 if u <= 0.5 else (1 - u) * 2
            low = rim_height(theta) + 0.05
            start = math.asin((low - LIFT) / C)
            z = LIFT + C * math.sin(start + (math.pi / 2 - start) * local)
            _, y, z = shell_point(theta, z, grow)
            if local >= 0.999:
                y = 0.0
            rows.append([(x, y, z + grow * local) for x in (-half_width, 0.0, half_width)])
        helmet.surface(rows, mat, thickness=0.006)

    # Low ridge plate on the crown and a front mount block.
    helmet.box((0.055, 0.19, 0.022), (0, 0.015, top + 0.012), "HW_PaintCharcoal", bevel=0.008)
    _, front_y, _ = shell_point(0, 0.215)
    helmet.box((0.12, 0.034, 0.072), (0, front_y - 0.004, 0.215), "HW_DarkMetal", bevel=0.012, rot=(math.radians(-32), 0, 0))

    return helmet.finish()


helmet = build()
xs, ys, zs = zip(*[tuple(v.co) for v in helmet.data.vertices])
print("triangles", triangles(helmet))
print("size", round(max(xs) - min(xs), 3), round(max(ys) - min(ys), 3), round(max(zs) - min(zs), 3))
print("z range", round(min(zs), 3), round(max(zs), 3))
export_glb(helmet, "assets/characters/helmets/hw_helmet_trooper.glb", "client/public/assets/helmets/hw_helmet_trooper.glb")
for view, direction in (("front", (0, -1, 0.06)), ("three_quarter", (0.8, -1, 0.35)), ("side", (1, 0, 0.06)), ("back", (-0.6, 1, 0.35))):
    render([helmet], f"assets/previews/helmet_trooper_{view}.png", size=(512, 512), direction=direction, floor_z=-0.55)
helmet.hide_render = False
bpy.data.libraries.write(str(hw_lib.ROOT / "assets/source/blender/hw_helmet_trooper.blend"), {helmet}, fake_user=True)
print("done")

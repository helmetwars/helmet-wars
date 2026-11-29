"""Desert models for the Sunscorch map, in the same square-edged style as the Scrapyard.

Origin at the centre of the footprint on the ground, long axis along X. Each model stays inside its
nominal box (SIZE in shared/game-config/maps/kit.ts), so a placement scaled to a collision box can
never stick out of it. The perimeter wall and palm are scenery-sized and match their own boxes.

Windowless:  Blender -b --factory-startup --python-exit-code 1 --python tools/blender/desert_assets.py
Subset:      ... -- hw_dune_rock hw_dune_palm
"""
import importlib
import math
import random
import sys
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
import hw_lib

importlib.reload(hw_lib)
hw_lib.SHARP = True
from hw_lib import Asset, export_glb, triangles

SIDE = math.pi / 2
SAND, STONE, LIGHT, DARK = "HW_Sand", "HW_Sandstone", "HW_SandstoneLight", "HW_SandstoneDark"
ROCK, DEEP, ADOBE, TILE = "HW_RockRed", "HW_RockDeep", "HW_Adobe", "HW_TileTeal"
WOOD, WOODDARK, ROPE = "HW_Wood", "HW_WoodDark", "HW_Rope"


def faces(a, half, build, depth_half=None):
    """Calls build(side) for the four faces of a box; side maps (along, out, z) to Blender space."""
    hy = half if depth_half is None else depth_half
    for axis, sign in (("y", -1), ("y", 1), ("x", -1), ("x", 1)):
        if axis == "y":
            build(lambda u, out, z, s=sign: (u, s * (hy - out), z), (lambda w, d, h: (w, d, h)), half)
        else:
            build(lambda u, out, z, s=sign: (s * (half - out), u, z), (lambda w, d, h: (d, w, h)), hy)


def rock():
    """A block of layered sandstone, 4 x 3.4 x 4: bands of colour, ledges and a few broken stones."""
    a = Asset("hw_dune_rock")
    rng = random.Random(7)
    # Kept well inside the slabs, so no two faces share a plane and flicker.
    a.box((3.4, 3.4, 3.34), (0, 0, 1.68), DEEP)
    z = 0.0
    for height, mat, inset in ((0.62, DEEP, 0.0), (0.5, ROCK, 0.1), (0.2, STONE, 0.02), (0.78, ROCK, 0.12), (0.18, DEEP, 0.04), (0.62, STONE, 0.14), (0.5, ROCK, 0.0)):
        # Each band is a few slabs, none quite flush with its neighbours.
        for ix in range(2):
            for iy in range(2):
                jitter = inset + rng.random() * 0.07
                w = 2.0 - jitter
                a.box((w, w, height), ((ix * 2 - 1) * (w / 2), (iy * 2 - 1) * (w / 2), z + height / 2), mat, bevel=0.06)
        z += height

    def stones(at, size, half):
        for _ in range(5):
            u = rng.uniform(-half + 0.45, half - 0.45)
            zz = rng.uniform(0.2, 3.0)
            w, h = rng.uniform(0.4, 0.9), rng.uniform(0.18, 0.42)
            a.box(size(w, 0.14, h), at(u, 0.075, zz), rng.choice((ROCK, STONE, DEEP)), bevel=0.05)

    faces(a, 2.0, stones)
    return a.finish()


def temple():
    """Carved temple blockwork, 4 x 3.4 x 4: a plinth, courses of stone, pilasters and a tiled band."""
    a = Asset("hw_dune_temple")
    a.box((3.5, 3.5, 3.34), (0, 0, 1.68), DARK)
    a.box((4.0, 4.0, 0.34), (0, 0, 0.17), DARK, bevel=0.06)

    def dressed(at, size, half):
        # Courses of dressed stone with shadow joints, offset row by row.
        for row in range(4):
            zz = 0.34 + row * 0.55
            offset = 0.0 if row % 2 else 0.5
            u = -half + 0.34
            while u < half - 0.36:
                w = min(1.0 - (offset if u == -half + 0.34 else 0), half - 0.34 - u)
                if w > 0.12:
                    a.box(size(w - 0.04, 0.24, 0.5), at(u + w / 2, 0.2, zz + 0.275), STONE if (row + int(u * 2)) % 3 else LIGHT, bevel=0.03)
                u += w
        # Tiled band under the lintel.
        a.box(size(half * 2 - 0.62, 0.2, 0.3), at(0, 0.14, 2.72), DARK, bevel=0.02)
        for i in range(8):
            x = -half + 0.55 + i * (half * 2 - 1.1) / 7
            a.box(size(0.24, 0.06, 0.2), at(x, 0.05, 2.72), TILE, bevel=0.015)
        # Between the pilasters and just behind their faces.
        a.box(size(half * 2 - 1.04, 0.3, 0.44), at(0, 0.19, 3.16), LIGHT, bevel=0.05)

    faces(a, 2.0, dressed)
    for sx in (-1, 1):
        for sy in (-1, 1):
            # Standing on the plinth, the band around each a touch prouder than the pillar.
            a.box((0.5, 0.5, 3.04), (sx * 1.73, sy * 1.73, 1.86), LIGHT, bevel=0.07)
            a.box((0.56, 0.56, 0.18), (sx * 1.72, sy * 1.72, 2.86), DARK, bevel=0.03)
    return a.finish()


def deck():
    """A roof you walk on, 4 x 1 x 4: timber beams underneath, stone above and paving on top."""
    a = Asset("hw_dune_deck")
    for i in range(4):
        a.box((4.0, 0.34, 0.3), (0, -1.5 + i * 1.0, 0.15), WOODDARK, bevel=0.04)
    a.box((4.0, 4.0, 0.52), (0, 0, 0.56), DARK, bevel=0.04)
    a.box((3.98, 3.98, 0.1), (0, 0, 0.62), STONE, bevel=0.02)
    for ix in range(3):
        for iy in range(3):
            # Mostly one stone, with the odd paler slab, so roofs do not look like a chessboard.
            mat = LIGHT if (ix, iy) in ((0, 2), (2, 0)) else STONE
            a.box((1.27, 1.27, 0.18), (-1.333 + ix * 1.333, -1.333 + iy * 1.333, 0.91), mat, bevel=0.035)
    return a.finish()


def adobe():
    """A length of house wall, 4 x 3.6 x 0.6: plaster, patches of bare brick and beam ends."""
    a = Asset("hw_dune_adobe")
    rng = random.Random(3)
    a.box((4.0, 0.46, 3.6), (0, 0, 1.8), ADOBE, bevel=0.03)
    for s in (-1, 1):
        a.box((4.0, 0.07, 0.5), (0, s * 0.265, 0.25), DARK, bevel=0.02)
        a.box((4.0, 0.07, 0.2), (0, s * 0.265, 3.5), LIGHT, bevel=0.02)
        for i in range(5):
            a.cylinder(0.09, 0.1, (-1.6 + i * 0.8, s * 0.25, 3.05), WOODDARK, sides=10, rot=(SIDE, 0, 0))
        for _ in range(2):
            x, z = rng.uniform(-1.4, 1.4), rng.uniform(0.9, 2.4)
            for row in range(3):
                for k in range(3 - row % 2):
                    a.box((0.34, 0.05, 0.14), (x - 0.38 + k * 0.38 + (row % 2) * 0.19, s * 0.235, z + row * 0.17), STONE, bevel=0.02)
    return a.finish()


def roof():
    """A flat plank roof, 4 x 0.4 x 4, with a stone rim."""
    a = Asset("hw_dune_roof")
    a.box((3.7, 3.7, 0.18), (0, 0, 0.1), WOODDARK)
    for i in range(10):
        a.box((3.7, 0.36, 0.14), (0, -1.71 + i * 0.38, 0.32), WOOD if i % 2 else WOODDARK, bevel=0.025)
    for s in (-1, 1):
        a.box((4.0, 0.16, 0.4), (0, s * 1.92, 0.2), LIGHT, bevel=0.03)
        a.box((0.16, 3.68, 0.4), (s * 1.92, 0, 0.2), LIGHT, bevel=0.03)
    return a.finish()


def stairs():
    """9 long x 3.6 wide x 4 high, rising toward +X: stone steps between sloping stone parapets."""
    a = Asset("hw_dune_stairs")
    steps = 13
    run, rise = 9 / steps, 4 / steps
    for i in range(steps):
        x = -4.5 + (i + 0.5) * run
        top = (i + 0.5) * rise
        a.box((run + 0.02, 3.2, top), (x, 0, top / 2), DARK)
        a.box((run * 0.96, 3.22, 0.12), (x - 0.01, 0, top - 0.04), LIGHT, bevel=0.025)
    for y in (-1.69, 1.69):
        a.prism([(-4.5, 0), (4.5, 0), (4.5, 4.9), (-4.5, 0.9)], y - 0.1, y + 0.1, STONE, axis="y", bevel=0.03)
        a.beam((-4.4, y, 0.9), (4.4, y, 4.82), 0.22, 0.14, LIGHT, normal=(0, 1, 0), bevel=0.03)
        for k in range(4):
            x = -3.9 + k * 2.55
            z = (x + 4.5) / 9 * 4
            a.box((0.5, 0.22, 0.5), (x, y, z + 0.25), DARK, bevel=0.03)
    return a.finish()


def ramp():
    """8 long x 6 wide x 4 high, rising toward +X: packed sand and paving between stone kerbs."""
    a = Asset("hw_dune_ramp")
    # The core slope sits just under the paving, never level with it.
    a.prism([(-4, 0), (4, 0), (4, 3.88)], -2.72, 2.72, STONE, axis="y")
    angle = math.atan2(4, 8)
    for i in range(10):
        t = (i + 0.5) / 10
        a.box((0.74, 5.0, 0.1), (-4 + 8 * t, 0, 4 * t - 0.055), LIGHT if i % 2 else SAND, bevel=0.015, rot=(0, -angle, 0))
    for y in (-2.86, 2.86):
        edge = math.copysign(2.84, y)
        a.prism([(-4, 0), (4, 0), (4, 4.0), (-4, 0.22)], edge - 0.12, edge + 0.12, DARK, axis="y", bevel=0.04)
        for k in range(3):
            x = -2.0 + k * 2.4
            z = (x + 4) / 8 * 4
            a.box((1.3, 0.28, 0.5), (x, math.copysign(2.855, y), max(0.28, z - 1.0)), ROCK, bevel=0.05)
    return a.finish()


def rail():
    """A rope fence, 4 x 1.1 x 0.24."""
    a = Asset("hw_dune_rail")
    for x in (-1.9, 0, 1.9):
        a.box((0.2, 0.2, 1.06), (x, 0, 0.53), WOODDARK, bevel=0.04)
        a.box((0.24, 0.24, 0.08), (x, 0, 1.06), WOOD, bevel=0.02)
    for z in (0.5, 0.9):
        a.beam((-1.9, 0, z), (0, 0, z - 0.07), 0.07, 0.07, ROPE, normal=(0, 1, 0))
        a.beam((0, 0, z - 0.07), (1.9, 0, z), 0.07, 0.07, ROPE, normal=(0, 1, 0))
    return a.finish()


def post():
    """A stone pillar, 1.2 x 3.6 x 1.2."""
    a = Asset("hw_dune_post")
    a.box((1.2, 1.2, 0.4), (0, 0, 0.2), DARK, bevel=0.06)
    a.cylinder(0.46, 2.8, (0, 0, 1.8), STONE, sides=8, bevel=0.04)
    for z in (1.0, 2.5):
        a.cylinder(0.52, 0.16, (0, 0, z), LIGHT, sides=8, bevel=0.03)
    a.box((1.2, 1.2, 0.42), (0, 0, 3.39), LIGHT, bevel=0.06)
    return a.finish()


def wall():
    """The boundary: 8 x 5 x 1 of sandstone with buttresses, a tile line and battlements."""
    a = Asset("hw_dune_wall")
    a.box((8.0, 0.7, 4.3), (0, 0, 2.15), STONE)
    for s in (-1, 1):
        a.box((8.0, 0.14, 0.7), (0, s * 0.4, 0.35), DARK, bevel=0.03)
        a.box((8.0, 0.1, 0.24), (0, s * 0.39, 3.5), DARK, bevel=0.02)
        for i in range(12):
            a.box((0.3, 0.04, 0.16), (-3.67 + i * 0.667, s * 0.455, 3.5), TILE, bevel=0.01)
        for row in range(4):
            for k in range(6):
                x = -3.45 + k * 1.38 + (0.35 if row % 2 else 0)
                # Never past the end of the section, where the next one begins.
                if abs(x) + 0.55 <= 3.98 and (row + k) % 3 == 0:
                    a.box((1.1, 0.06, 0.52), (x, s * 0.37, 1.1 + row * 0.62), LIGHT if row % 2 else ROCK, bevel=0.03)
    for x in (-3.65, 0, 3.65):
        # Stops where its cap begins: sharing faces made the tops flicker.
        a.box((0.68, 0.98, 4.3), (x, 0, 2.15), LIGHT, bevel=0.07)
        a.box((0.7, 1.0, 0.24), (x, 0, 4.42), DARK, bevel=0.04)
    for i in range(5):
        a.box((0.9, 0.7, 0.46), (-2.9 + i * 1.45, 0, 4.52), STONE, bevel=0.05)
    for x in (-3.65, 0, 3.65):
        a.box((0.5, 0.5, 0.46), (x, 0, 4.77), LIGHT, bevel=0.08)
    return a.finish()


def boulder():
    """Broken rock to shelter behind, 3 x 1.5 x 2.4."""
    a = Asset("hw_dune_boulder")
    a.box((2.8, 2.2, 0.7), (0, 0, 0.35), DEEP, bevel=0.2)
    a.box((2.0, 1.9, 0.9), (-0.45, 0.1, 0.95), ROCK, bevel=0.22, rot=(0, 0, 0.12))
    a.box((1.2, 1.5, 0.75), (0.82, -0.2, 0.9), STONE, bevel=0.18, rot=(0, 0, -0.16))
    a.box((1.1, 1.0, 0.28), (-0.5, 0.0, 1.35), STONE, bevel=0.08, rot=(0, 0, 0.3))
    for x, y, w in ((1.2, 0.85, 0.5), (-1.2, -0.85, 0.45), (0.3, -0.9, 0.55)):
        a.box((w, w * 0.8, w * 0.9), (x, y, w * 0.45), ROCK, bevel=0.1, rot=(0, 0, x))
    return a.finish()


def cactus():
    """A tall cactus with two arms, 1.2 x 2.6 x 1.2."""
    a = Asset("hw_dune_cactus")
    green = "HW_Cactus"
    a.cylinder(0.56, 0.12, (0, 0, 0.06), SAND, sides=10)
    a.cylinder(0.3, 2.36, (0, 0, 1.22), green, sides=10, bevel=0.05)
    a.cylinder(0.3, 0.2, (0, 0, 2.49), green, sides=10, radius_top=0.14)
    for s, z in ((-1, 1.0), (1, 1.45)):
        a.box((0.42, 0.26, 0.26), (s * 0.34, 0, z), green, bevel=0.08)
        a.cylinder(0.17, 0.82, (s * 0.42, 0, z + 0.5), green, sides=9, bevel=0.05)
    a.cylinder(0.09, 0.07, (0, 0, 2.565), "HW_ItemRed", sides=8)
    return a.finish()


def jars():
    """A cluster of clay jars, 1.6 x 1.4 x 1.6."""
    a = Asset("hw_dune_jars")
    for x, y, r, h in ((-0.32, -0.18, 0.44, 1.4), (0.42, 0.12, 0.36, 1.05), (-0.12, 0.46, 0.3, 0.82)):
        a.cylinder(r * 0.6, h * 0.34, (x, y, h * 0.17), "HW_Clay", sides=12, radius_top=r)
        a.cylinder(r, h * 0.36, (x, y, h * 0.52), "HW_Clay", sides=12, bevel=0.04)
        a.cylinder(r, h * 0.18, (x, y, h * 0.79), "HW_Clay", sides=12, radius_top=r * 0.5)
        a.cylinder(r * 0.55, h * 0.12, (x, y, h * 0.94), DARK, sides=12, bevel=0.02)
        a.cylinder(r * 1.03, 0.07, (x, y, h * 0.55), TILE, sides=12)
    return a.finish()


def obelisk():
    """A carved needle with a golden point, 1.6 x 9 x 1.6."""
    a = Asset("hw_dune_obelisk")
    a.box((1.6, 1.6, 0.5), (0, 0, 0.25), DARK, bevel=0.08)
    a.box((1.3, 1.3, 0.4), (0, 0, 0.7), LIGHT, bevel=0.06)
    a.cylinder(0.76, 7.0, (0, 0, 4.4), STONE, sides=4, radius_top=0.5, rot=(0, 0, math.pi / 4))
    a.cylinder(0.52, 1.1, (0, 0, 8.45), "HW_Gold", sides=4, radius_top=0.0, rot=(0, 0, math.pi / 4))
    for face in range(4):
        turn = face * SIDE
        for i, z in enumerate((2.0, 3.1, 4.2, 5.3, 6.4)):
            out = 0.53 - (z - 0.9) / 7 * 0.17
            x, y = math.sin(turn) * out, -math.cos(turn) * out
            w = 0.34 if i % 2 else 0.22
            a.box((w if face % 2 == 0 else 0.05, 0.05 if face % 2 == 0 else w, 0.5), (x, y, z), TILE if i == 2 else DARK, bevel=0.01)
    return a.finish()


def palm():
    """A tall palm: a ringed trunk and a crown of fronds high above anyone's reach."""
    a = Asset("hw_dune_palm")
    for i in range(14):
        z = i * 0.62
        r = 0.4 - i * 0.012
        a.cylinder(r * 1.08, 0.2, (0, 0, z + 0.1), WOODDARK, sides=9)
        a.cylinder(r, 0.44, (0, 0, z + 0.4), "HW_PalmTrunk", sides=9, radius_top=r * 0.9)
    top = 8.75
    for i in range(9):
        angle = i * math.tau / 9 + 0.2
        cx, cy = math.cos(angle), math.sin(angle)
        mid = (cx * 1.7, cy * 1.7, top + 0.75 - (i % 3) * 0.18)
        end = (cx * 3.3, cy * 3.3, top - 0.6 - (i % 3) * 0.2)
        side = (-cy, cx)
        leaf = "HW_PalmLeaf" if i % 2 else "HW_PalmLeafDark"
        rows = [
            [(side[0] * w + p[0], side[1] * w + p[1], p[2]) for w in (-half, 0, half)]
            for p, half in (((0, 0, top), 0.18), (mid, 0.62), (end, 0.04))
        ]
        for row in rows[1:-1]:
            row[1] = (row[1][0], row[1][1], row[1][2] + 0.18)
        a.surface(rows, leaf, thickness=0.05)
    a.cylinder(0.42, 0.5, (0, 0, top - 0.05), "HW_PalmTrunk", sides=9, bevel=0.08)
    for i in range(3):
        angle = i * math.tau / 3
        a.cylinder(0.2, 0.34, (math.cos(angle) * 0.42, math.sin(angle) * 0.42, top - 0.4), WOODDARK, sides=8, bevel=0.1)
    return a.finish()


def brazier():
    """A fire bowl on a stone foot, 1 x 1.5 x 1."""
    a = Asset("hw_dune_brazier")
    a.box((0.8, 0.8, 0.24), (0, 0, 0.12), DARK, bevel=0.05)
    a.cylinder(0.2, 0.6, (0, 0, 0.54), STONE, sides=8)
    a.cylinder(0.24, 0.34, (0, 0, 0.99), "HW_DarkMetal", sides=10, radius_top=0.5)
    a.cylinder(0.5, 0.08, (0, 0, 1.18), "HW_Gold", sides=10, bevel=0.02)
    for x, y, r, h in ((0, 0, 0.24, 0.34), (0.17, 0.1, 0.13, 0.22), (-0.15, -0.12, 0.12, 0.2)):
        a.cylinder(r, h, (x, y, 1.2 + h / 2), "HW_Flame", sides=6, radius_top=0.0)
    return a.finish()


BUILDERS = {
    "hw_dune_rock": rock,
    "hw_dune_temple": temple,
    "hw_dune_deck": deck,
    "hw_dune_adobe": adobe,
    "hw_dune_roof": roof,
    "hw_dune_stairs": stairs,
    "hw_dune_ramp": ramp,
    "hw_dune_rail": rail,
    "hw_dune_post": post,
    "hw_dune_wall": wall,
    "hw_dune_boulder": boulder,
    "hw_dune_cactus": cactus,
    "hw_dune_jars": jars,
    "hw_dune_obelisk": obelisk,
    "hw_dune_palm": palm,
    "hw_dune_brazier": brazier,
}

only = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else globals().get("ONLY", [])
for name, builder in BUILDERS.items():
    if only and name not in only:
        continue
    obj = builder()
    print("ASSET", name, "tris", triangles(obj), "size", [round(v, 3) for v in obj.dimensions])
    export_glb(obj, f"assets/environments/dunes/{name}.glb", f"client/public/assets/maps/dunes/{name}.glb")
    source = hw_lib.ROOT / f"assets/source/blender/{name}.blend"
    source.parent.mkdir(parents=True, exist_ok=True)
    bpy.data.libraries.write(str(source), {obj}, fake_user=True)
    obj.hide_set(True)
    obj.hide_render = True
print("done")

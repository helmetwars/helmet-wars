"""Scrapyard assets, matched to references/maps/*.webp.

Origin at the centre of the footprint on the ground, long axis along X. Sizes must equal SIZE in
shared/game-config/maps/scrapyard.ts. Structures read shared/game-config/maps/scrapyard-structures.json.

Windowless:  Blender -b --factory-startup --python tools/blender/scrapyard_assets.py
Subset:      ... -- hw_crane hw_stairs
"""
import importlib
import json
import math
import sys
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
import hw_lib

importlib.reload(hw_lib)
hw_lib.SHARP = True
from hw_lib import Asset, export_glb, triangles

STRUCTURES = json.loads((hw_lib.ROOT / "shared/game-config/maps/scrapyard-structures.json").read_text())
SIDE = math.pi / 2


def container():
    """Corrugated shipping container: tinted ridges over darker grooves, a heavy frame, doors at +X."""
    a = Asset("hw_container_closed")
    p, q, steel, dark = "HW_PaintTint", "HW_PaintTintDark", "HW_PaintSteel", "HW_DarkMetal"
    a.box((9.62, 3.32, 2.88), (0, 0, 1.6), q)
    # Side corrugation: trapezoid ridges leave dark grooves between them.
    for i in range(13):
        x = -4.26 + i * 0.71
        for s in (-1, 1):
            a.prism([(x - 0.27, s * 1.65), (x - 0.16, s * 1.79), (x + 0.16, s * 1.79), (x + 0.27, s * 1.65)], 0.27, 2.93, p, axis="z")
    # Roof ribs.
    a.box((9.5, 3.2, 0.06), (0, 0, 3.05), q)
    for i in range(12):
        x = -4.2 + i * 0.764
        a.prism([(x - 0.3, 3.06), (x - 0.18, 3.15), (x + 0.18, 3.15), (x + 0.3, 3.06)], -1.54, 1.54, p, axis="y")
    # Frame: rails, posts and corner castings.
    for s in (-1, 1):
        a.box((9.5, 0.22, 0.3), (0, s * 1.69, 0.17), p, bevel=0.05)
        a.box((9.5, 0.22, 0.24), (0, s * 1.69, 3.03), p, bevel=0.05)
        for x in (-2.2, 2.2):
            a.box((0.85, 0.04, 0.13), (x, s * 1.79, 0.15), "HW_PaintCharcoal", bevel=0.01)
        for x in (-4.82, 4.82):
            a.box((0.3, 0.26, 2.9), (x, s * 1.66, 1.6), p, bevel=0.06)
            for z in (0.17, 3.02):
                at = (math.copysign(4.79, x), s * 1.62, z)
                a.box((0.42, 0.36, 0.34), at, q, bevel=0.05)
                a.box((0.18, 0.03, 0.12), (at[0], s * 1.8, z), "HW_PaintCharcoal")
                a.box((0.03, 0.16, 0.12), (math.copysign(5.0, x), at[1], z), "HW_PaintCharcoal")
    for x in (-4.84, 4.84):
        a.box((0.22, 3.0, 0.3), (x, 0, 0.17), p, bevel=0.05)
        a.box((0.22, 3.0, 0.26), (x, 0, 3.02), p, bevel=0.05)
    # Closed back end.
    for i in range(5):
        y = -1.2 + i * 0.6
        a.prism([(-4.82, y - 0.23), (-4.94, y - 0.12), (-4.94, y + 0.12), (-4.82, y + 0.23)], 0.32, 2.89, p, axis="z")
    # Two doors in a recessed frame: seals, raised panels, locking rods in their guides, and hinges.
    a.box((0.04, 3.08, 2.76), (4.84, 0, 1.6), "HW_PaintCharcoal")
    for y in (-0.745, 0.745):
        a.box((0.1, 1.42, 2.6), (4.88, y, 1.6), p, bevel=0.05)
        for z in (0.78, 1.6, 2.42):
            a.box((0.035, 1.2, 0.62), (4.935, y, z), q, bevel=0.03)
            a.box((0.045, 1.08, 0.48), (4.945, y, z), p, bevel=0.03)
    for y in (-1.06, -0.4, 0.4, 1.06):
        a.cylinder(0.045, 2.74, (4.995, y, 1.6), steel, sides=10)
        # Cam keepers at top and bottom, guides in between.
        for z in (0.25, 2.95):
            a.box((0.11, 0.2, 0.13), (4.985, y, z), dark, bevel=0.02)
        for z in (0.55, 1.95, 2.65):
            a.box((0.09, 0.13, 0.07), (4.975, y, z), q, bevel=0.012)
        turn = 0.17 if y < 0 else -0.17
        a.box((0.05, 0.38, 0.07), (5.02, y + turn, 1.22), steel, bevel=0.012)
        a.box((0.07, 0.1, 0.16), (4.99, y + turn * 2, 1.22), q, bevel=0.012)
    for s in (-1, 1):
        for z in (0.55, 1.22, 1.9, 2.58):
            a.box((0.09, 0.2, 0.17), (4.945, s * 1.45, z), q, bevel=0.02)
            a.cylinder(0.035, 0.22, (4.99, s * 1.52, z), steel, sides=8)
    detail_container(a)
    return a.finish()


def container_open():
    """A walk-through container: corrugated side walls and roof, both ends open, doors folded back."""
    a = Asset("hw_container_open")
    p, q, dark = "HW_PaintTint", "HW_PaintTintDark", "HW_DarkMetal"
    for s in (-1, 1):
        a.box((9.62, 0.12, 2.9), (0, s * 1.6, 1.52), q)
        for i in range(13):
            x = -4.26 + i * 0.71
            a.prism([(x - 0.27, s * 1.65), (x - 0.16, s * 1.79), (x + 0.16, s * 1.79), (x + 0.27, s * 1.65)], 0.27, 2.93, p, axis="z")
            a.prism([(x - 0.24, s * 1.55), (x - 0.14, s * 1.5), (x + 0.14, s * 1.5), (x + 0.24, s * 1.55)], 0.27, 2.86, p, axis="z")
        a.box((9.5, 0.3, 0.3), (0, s * 1.65, 0.15), p, bevel=0.05)
        a.box((9.5, 0.3, 0.24), (0, s * 1.65, 3.03), p, bevel=0.05)
        for x in (-4.84, 4.84):
            a.box((0.32, 0.34, 3.0), (x, s * 1.63, 1.55), p, bevel=0.06)
            for z in (0.17, 3.02):
                a.box((0.42, 0.38, 0.34), (math.copysign(4.79, x), s * 1.61, z), q, bevel=0.05)
        # Doors swung right round and latched against the outside.
        a.box((1.35, 0.07, 2.62), (4.0, s * 1.84, 1.58), p, bevel=0.025)
        for x in (3.65, 4.35):
            a.cylinder(0.035, 2.5, (x, s * 1.89, 1.58), "HW_PaintSteel", sides=8)
        a.box((1.25, 0.03, 0.5), (-3.38, s * 1.797, 2.38), "HW_PaintOffWhite", bevel=0.008)
    # Roof.
    a.box((9.6, 3.2, 0.14), (0, 0, 3.03), q)
    for i in range(12):
        x = -4.2 + i * 0.764
        a.prism([(x - 0.3, 3.09), (x - 0.18, 3.17), (x + 0.18, 3.17), (x + 0.3, 3.09)], -1.54, 1.54, p, axis="y")
    # End headers with a hazard edge, so the openings read from far away.
    for x in (-4.84, 4.84):
        a.box((0.32, 3.1, 0.34), (x, 0, 3.0), p, bevel=0.05)
        for i in range(8):
            a.box((0.02, 0.2, 0.14), (math.copysign(5.005, x), -1.19 + i * 0.34, 2.97), "HW_PaintYellow" if i % 2 == 0 else "HW_PaintCharcoal")
    # Plank floor strip and two lamps inside.
    a.box((9.7, 3.0, 0.03), (0, 0, 0.015), dark)
    for x in (-2.4, 2.4):
        a.box((0.9, 0.34, 0.07), (x, 0, 2.925), dark, bevel=0.02)
        a.box((0.7, 0.22, 0.04), (x, 0, 2.885), "HW_LampWarm")
    return a.finish()


def crate(name, boards, trim, gap, metal):
    """A built crate: separate boards over a dark core, a raised frame and brace, steel corner plates."""
    a = Asset(name)
    w, h = 2.6, 2.4
    a.box((2.24, 2.24, 2.12), (0, 0, h / 2), gap)
    # Boards on all four sides and the lid, with shadow gaps between them.
    for i in range(5):
        z = 0.31 + i * 0.4
        board = boards[i % len(boards)]
        for s in (-1, 1):
            a.box((2.1, 0.07, 0.365), (0, s * 1.15, z + 0.09), board, bevel=0.06)
            a.box((0.07, 2.1, 0.365), (s * 1.15, 0, z + 0.09), board, bevel=0.06)
        a.box((0.4, 2.1, 0.07), (-0.84 + i * 0.42, 0, 2.27), board, bevel=0.06)
    # Frame, standing proud of the boards.
    s, e = 0.24, (w - 0.24) / 2
    for x in (-e, e):
        for y in (-e, e):
            a.box((s, s, h), (x, y, h / 2), trim, bevel=0.09)
    for z in (s / 2, h - s / 2):
        for y in (-e, e):
            a.box((w - 2 * s, s, s), (0, y, z), trim, bevel=0.08)
        for x in (-e, e):
            a.box((s, w - 2 * s, s), (x, 0, z), trim, bevel=0.08)
    # One brace per side, over the boards.
    for side in (-1, 1):
        a.beam((-0.98 * side, side * 1.23, 0.28), (0.98 * side, side * 1.23, h - 0.28), 0.23, 0.09, trim, normal=(0, 1, 0), bevel=0.05)
        a.beam((side * 1.23, 0.98 * side, 0.28), (side * 1.23, -0.98 * side, h - 0.28), 0.23, 0.09, trim, normal=(1, 0, 0), bevel=0.05)
    # Corner plates with bolt heads.
    for side in (-1, 1):
        for u in (-1.12, 1.12):
            for z in (0.2, h - 0.2):
                inward = -0.07 if u > 0 else 0.07
                lift = 0.07 if z < 1 else -0.07
                a.box((0.36, 0.035, 0.36), (u + inward, side * 1.305, z + lift), metal, bevel=0.012)
                a.box((0.035, 0.36, 0.36), (side * 1.305, u + inward, z + lift), metal, bevel=0.012)
                for du, dz in ((-0.1, -0.1), (0.1, 0.1)):
                    a.cylinder(0.035, 0.03, (u + inward + du, side * 1.33, z + lift + dz), "HW_PaintSteel", sides=8, rot=(SIDE, 0, 0))
                    a.cylinder(0.035, 0.03, (side * 1.33, u + inward + du, z + lift + dz), "HW_PaintSteel", sides=8, rot=(0, SIDE, 0))
    return a.finish()


def crate_wood():
    return crate("hw_crate_wood", ("HW_CrateYellow", "HW_CrateYellowDeep"), "HW_CrateTrim", "HW_CrateGap", "HW_DarkMetal")


def crate_metal():
    return crate("hw_crate_metal", ("HW_WallLight", "HW_Wall"), "HW_PaintSteel", "HW_PaintCharcoal", "HW_DarkMetal")


def barrier():
    a = Asset("hw_barrier_concrete")
    outline = [(-0.6, 0), (0.6, 0), (0.6, 0.35), (0.34, 0.7), (0.26, 1.5), (-0.26, 1.5), (-0.34, 0.7), (-0.6, 0.35)]
    a.prism(outline, -2.98, -1.75, "HW_PaintOffWhite", axis="x", bevel=0.07)
    a.prism(outline, 1.75, 2.98, "HW_PaintOffWhite", axis="x", bevel=0.07)
    a.prism([(y * 0.97, max(z, 0.32)) for y, z in outline], -1.76, 1.76, "HW_PaintOffWhite", axis="x")
    for x in (-1.0, 1.0):
        a.box((0.8, 0.9, 0.34), (x * 0.0 + x * 1.35, 0, 0.17), "HW_Concrete", bevel=0.04)
    return a.finish()


def barrel_hazard():
    a = Asset("hw_barrel_hazard")
    a.cylinder(0.68, 1.74, (0, 0, 0.88), "HW_PaintOrange", sides=16, bevel=0.07)
    a.cylinder(0.71, 0.5, (0, 0, 0.95), "HW_PaintOffWhite", sides=16, bevel=0.02)
    for z in (0.08, 1.55):
        a.cylinder(0.75, 0.14, (0, 0, z), "HW_PaintOrange", sides=16, bevel=0.04)
    a.cylinder(0.56, 0.04, (0, 0, 1.77), "HW_PaintOrange", sides=16, bevel=0.012)
    a.cylinder(0.1, 0.05, (0.28, 0.1, 1.775), "HW_DarkMetal", sides=8)
    return a.finish()


def drum():
    a = Asset("hw_drum")
    a.cylinder(0.56, 1.54, (0, 0, 0.78), "HW_PaintTint", sides=16, bevel=0.04)
    for z in (0.05, 0.52, 1.06, 1.53):
        a.cylinder(0.6, 0.09, (0, 0, z), "HW_PaintTint", sides=16, bevel=0.025)
    a.cylinder(0.46, 0.025, (0, 0, 1.575), "HW_DarkMetal", sides=16)
    a.cylinder(0.09, 0.025, (0.22, 0.05, 1.5875), "HW_PaintSteel", sides=8)
    return a.finish()


def ibc_tote():
    a = Asset("hw_ibc_tote")
    for y in (-0.85, 0, 0.85):
        a.box((2.2, 0.4, 0.2), (0, y, 0.1), "HW_DarkMetal", bevel=0.04)
    a.box((2.2, 2.2, 0.14), (0, 0, 0.27), "HW_DarkMetal", bevel=0.04)
    a.box((1.96, 1.96, 1.74), (0, 0, 1.24), "HW_PaintOffWhite", bevel=0.16)
    for x in (-1.04, -0.35, 0.35, 1.04):
        for y in (-1.04, 1.04):
            a.box((0.07, 0.07, 1.8), (x, y, 1.25), "HW_PaintSteel")
    for y in (-0.35, 0.35):
        for x in (-1.04, 1.04):
            a.box((0.07, 0.07, 1.8), (x, y, 1.25), "HW_PaintSteel")
    for z in (0.75, 1.35, 2.1):
        for s in (-1.05, 1.05):
            a.box((2.16, 0.07, 0.07), (0, s, z), "HW_PaintSteel")
            a.box((0.07, 2.16, 0.07), (s, 0, z), "HW_PaintSteel")
    a.cylinder(0.24, 0.18, (0, 0, 2.2), "HW_DarkMetal", sides=10, bevel=0.03)
    return a.finish()


def ramp_metal():
    """8 long x 6 wide x 4 high, rising toward +X."""
    a = Asset("hw_ramp_metal")
    a.prism([(-4, 0), (4, 0), (4, 3.97)], -2.75, 2.75, "HW_WallLight", axis="y")
    angle, length = math.atan2(4, 8), math.hypot(8, 4)
    for i in range(1, 9):
        t = i / 9
        a.box((0.12, 5.1, 0.05), (-4 + 8 * t, 0, 4 * t - 0.035), "HW_PaintSteel", bevel=0.015, rot=(0, -angle, 0))
    for y in (-2.82, 2.82):
        a.prism([(-4, 0), (4, 0), (4, 4.0), (3.4, 4.0), (-4, 0.3)], y - 0.18, y + 0.18, "HW_PaintSteel", axis="y", bevel=0.05)
        a.box((0.5, 0.42, 0.42), (-3.7, y * 0.99, 0.21), "HW_PaintOrange", bevel=0.07)
        side_frame(a, 4.0, 4.0, math.copysign(2.98, y))
    return a.finish()


def stairs():
    """9 long x 3.6 wide x 4 high, rising toward +X. Step tops straddle the collision slope."""
    a = Asset("hw_stairs")
    steps = 13
    run, rise = 9 / steps, 4 / steps
    for i in range(steps):
        x = -4.5 + (i + 0.5) * run
        top = (i + 0.5) * rise
        a.box((run + 0.02, 3.2, top), (x, 0, top / 2), "HW_Wall")
        a.box((run * 0.96, 3.22, 0.1), (x - 0.01, 0, top - 0.03), "HW_WallLight", bevel=0.025)
    for y in (-1.68, 1.68):
        a.prism([(-4.5, 0), (4.5, 0), (4.5, 3.95), (4.0, 3.95), (-4.5, 0.18)], y - 0.12, y + 0.12, "HW_PaintSteel", axis="y", bevel=0.04)
        points = [(-4.3, 0.1), (-1.45, 1.35), (1.45, 2.65), (4.35, 3.9)]
        for x, z in points:
            a.box((0.18, 0.18, 1.15), (x, y, z + 0.55), "HW_PaintYellow", bevel=0.04)
        for lift in (0.62, 1.12):
            a.beam((-4.35, y, 0.08 + lift), (4.4, y, 3.92 + lift), 0.14, 0.14, "HW_PaintYellow", normal=(0, 1, 0), bevel=0.035)
    detail_stairs(a)
    return a.finish()


def catwalk():
    """8 long x 3.6 deep x 3.6 high walkway section."""
    a = Asset("hw_catwalk")
    a.box((8, 3.6, 0.3), (0, 0, 3.43), "HW_Wall", bevel=0.05)
    a.box((7.9, 3.4, 0.06), (0, 0, 3.57), "HW_WallLight", bevel=0.015)
    for y in (-1.76, 1.76):
        a.box((7.98, 0.14, 0.2), (0, y, 3.32), "HW_RoofDark", bevel=0.035)
    for x in (-3.7, 3.7):
        for y in (-1.5, 1.5):
            a.box((0.5, 0.5, 3.2), (x, y, 1.6), "HW_RoofDark", bevel=0.07)
            a.box((0.6, 0.6, 0.6), (x, y, 0.3), "HW_PaintOrange", bevel=0.08)
    a.box((0.9, 0.08, 0.2), (0, -1.83 + 0.04, 3.3), "HW_LampWarm", bevel=0.02)
    detail_catwalk(a)
    return a.finish()


def railing():
    a = Asset("hw_railing")
    for x in (-1.88, -0.63, 0.63, 1.88):
        a.box((0.16, 0.16, 1.04), (x, 0, 0.52), "HW_PaintYellow", bevel=0.04)
        a.box((0.24, 0.24, 0.14), (x, 0, 0.07), "HW_PaintYellow", bevel=0.04)
    for z in (0.55, 1.02):
        a.box((4.0, 0.15, 0.15), (0, 0, z), "HW_PaintYellow", bevel=0.045)
    return a.finish()


def wall():
    """8 wide perimeter section: grey panel, light cap, one orange post. Front faces -Y."""
    a = Asset("hw_wall_industrial")
    a.box((8, 0.7, 4.7), (0, 0, 2.35), "HW_Wall", bevel=0.05)
    for i in range(5):
        a.box((1.0, 0.12, 3.5), (-2.4 + i * 1.28, -0.36, 2.25), "HW_Wall", bevel=0.05)
    a.box((8, 0.96, 0.34), (0, 0, 4.83), "HW_WallLight", bevel=0.08)
    a.box((8, 0.9, 0.5), (0, 0, 0.25), "HW_RoofDark", bevel=0.08)
    a.box((1.1, 1.0, 5.4), (-3.45, 0, 2.7), "HW_PaintOrange", bevel=0.12)
    a.box((1.36, 1.0, 0.5), (-3.32, 0, 5.55), "HW_CrateYellow", bevel=0.12)
    a.box((1.3, 1.0, 0.45), (-3.35, 0, 0.22), "HW_RoofDark", bevel=0.08)
    for z in (1.4, 3.8):
        a.cylinder(0.14, 0.08, (-3.45, -0.5, z), "HW_DarkMetal", sides=8, rot=(SIDE, 0, 0))
    a.cylinder(0.2, 6.6, (0.55, -0.05, 5.15), "HW_PaintSteel", sides=10, rot=(0, SIDE, 0))
    for x in (-1.6, 2.4):
        a.cylinder(0.27, 0.18, (x, -0.05, 5.15), "HW_DarkMetal", sides=10, rot=(0, SIDE, 0))
    return a.finish()


def fuel_tank():
    a = Asset("hw_fuel_tank")
    a.cylinder(1.75, 11.0, (0, 0, 2.35), "HW_PaintSteel", sides=20, bevel=0.2, rot=(0, SIDE, 0))
    for x in (-3.9, -0.1, 3.9):
        a.cylinder(1.84, 0.35, (x, 0, 2.35), "HW_RoofDark", sides=20, bevel=0.06, rot=(0, SIDE, 0))
    for s in (-1, 1):
        a.cylinder(1.35, 0.5, (s * 5.7, 0, 2.35), "HW_WallLight", sides=20, bevel=0.14, rot=(0, SIDE, 0))
        a.cylinder(0.55, 0.45, (s * 6.1, 0, 2.35), "HW_RoofDark", sides=12, bevel=0.08, rot=(0, SIDE, 0))
    for y in (-2.2, 2.2):
        a.box((12.6, 0.4, 0.36), (0, y, 0.18), "HW_PaintYellow", bevel=0.07)
        for x in (-5.0, -1.7, 1.7, 5.0):
            a.box((0.38, 0.38, 1.5), (x, y * 0.82, 0.9), "HW_PaintYellow", bevel=0.07)
    for x in (-5.0, -1.7, 1.7, 5.0):
        a.box((0.4, 4.2, 0.3), (x, 0, 0.7), "HW_PaintYellow", bevel=0.06)
    for x in (-2.0, 2.4):
        a.cylinder(0.2, 0.3, (x, 0, 3.95), "HW_DarkMetal", sides=8)
        a.cylinder(0.4, 0.1, (x, 0, 4.15), "HW_PaintYellow", sides=10, bevel=0.025)
    for s in (-1, 1):
        a.prism([(-0.75, 1.9), (0.75, 1.9), (0, 3.1)], s * 1.74 - 0.05, s * 1.74 + 0.05, "HW_PaintYellow", axis="y", bevel=0.02)
        a.box((0.14, 0.04, 0.5), (0, s * 1.81, 2.4), "HW_PaintCharcoal")
    detail_tank(a)
    return a.finish()


def floodlight():
    a = Asset("hw_floodlight")
    a.box((1.2, 1.2, 0.8), (0, 0, 0.4), "HW_Wall", bevel=0.12)
    a.cylinder(0.24, 8.6, (0, 0, 5.0), "HW_RoofDark", sides=10)
    a.box((0.5, 0.5, 0.5), (0, 0, 9.1), "HW_PaintCharcoal", bevel=0.08)
    a.box((0.24, 0.24, 1.0), (0, 0, 9.6), "HW_PaintCharcoal", bevel=0.05)
    for x in (-0.7, 0.7):
        for z in (9.55, 10.5):
            a.box((1.3, 0.5, 0.9), (x, 0, z), "HW_PaintCharcoal", bevel=0.1)
            a.box((1.04, 0.08, 0.66), (x, -0.27, z), "HW_LampWarm", bevel=0.025)
    detail_floodlight(a)
    return a.finish()


def forklift():
    a = Asset("hw_forklift")
    y_, d_ = "HW_PaintYellow", "HW_RoofDark"
    a.box((2.6, 1.9, 0.9), (-0.55, 0, 0.9), y_, bevel=0.18)
    a.box((0.9, 2.0, 1.25), (-1.75, 0, 1.1), y_, bevel=0.28)
    a.box((0.7, 1.7, 0.35), (0.45, 0, 1.45), y_, bevel=0.1)
    for x, r in ((0.55, 0.58), (-1.45, 0.48)):
        for y in (-0.98, 0.98):
            a.cylinder(r, 0.44, (x, y, r), "HW_Rubber", sides=16, bevel=0.1, rot=(SIDE, 0, 0))
            a.cylinder(r * 0.46, 0.06, (x, y * 1.22, r), "HW_PaintOffWhite", sides=10, bevel=0.015, rot=(SIDE, 0, 0))
    for x in (-1.35, 0.35):
        for y in (-0.82, 0.82):
            a.box((0.14, 0.14, 1.6), (x, y, 2.15), d_, bevel=0.035)
    a.box((2.0, 1.86, 0.16), (-0.5, 0, 3.0), d_, bevel=0.05)
    a.box((0.5, 0.7, 0.2), (-0.9, 0, 1.45), "HW_Rubber", bevel=0.07)
    a.box((0.18, 0.7, 0.75), (-1.2, 0, 1.85), "HW_Rubber", bevel=0.08)
    a.beam((0.15, 0, 1.5), (-0.15, 0, 2.05), 0.08, 0.08, d_, normal=(0, 1, 0))
    for y in (-0.55, 0.55):
        a.box((0.18, 0.18, 2.9), (1.05, y, 1.55), d_, bevel=0.04)
        a.box((1.35, 0.26, 0.1), (1.65, y * 0.8, 0.14), "HW_PaintSteel", bevel=0.03)
        a.box((0.14, 0.26, 0.9), (1.05 + 0.12, y * 0.8, 0.55), "HW_PaintSteel", bevel=0.03)
    for z in (0.75, 2.0, 2.9):
        a.box((0.12, 1.2, 0.16), (1.08, 0, z), d_, bevel=0.03)
    detail_forklift(a)
    return a.finish()


def tire(a, at, radius=1.05, thick=0.45):
    x, y, z = at
    rows = []
    for r, dz in ((0.55, -0.5), (0.86, -0.5), (1.0, -0.28), (1.0, 0.28), (0.86, 0.5), (0.55, 0.5), (0.5, 0.0), (0.55, -0.5)):
        rows.append([(x + math.cos(i / 18 * math.tau) * radius * r, y + math.sin(i / 18 * math.tau) * radius * r, z + dz * thick) for i in range(18)])
    a.surface(rows, "HW_Rubber", closed=True)


def tire_stack():
    a = Asset("hw_tire_stack")
    for i, (dx, dy) in enumerate(((0, 0), (0.05, -0.03), (-0.04, 0.04))):
        tire(a, (dx, dy, 0.225 + i * 0.45))
    return a.finish()


def pallet_stack():
    a = Asset("hw_pallet_stack")
    for y in (-1.0, 0, 1.0):
        a.box((2.4, 0.35, 0.18), (0, y, 0.09), "HW_WoodDark", bevel=0.03)
    for x in (-0.96, -0.48, 0, 0.48, 0.96):
        a.box((0.42, 2.4, 0.1), (x, 0, 0.23), "HW_Wood", bevel=0.025)
    for row in range(5):
        z = 0.43 + row * 0.3
        for i in range(4):
            for j in range(2):
                a.box((0.52, 1.07, 0.28), (-0.81 + i * 0.54, -0.55 + j * 1.1, z), "HW_Sandstone", bevel=0.045)
    for x in (-0.55, 0.55):
        a.box((0.12, 2.24, 0.04), (x, 0, 1.88), "HW_PaintSteel")
        for s in (-1.1, 1.1):
            a.box((0.12, 0.04, 1.6), (x, s, 1.08), "HW_PaintSteel")
    return a.finish()


def jump_pad():
    a = Asset("hw_jump_pad")
    a.box((4.0, 4.0, 0.1), (0, 0, 0.05), "HW_WallLight", bevel=0.04)
    for s in (-1.75, 1.75):
        a.box((4.0, 0.5, 0.08), (0, s, 0.14), "HW_PaintSteel", bevel=0.03)
        a.box((0.5, 3.0, 0.08), (s, 0, 0.14), "HW_PaintSteel", bevel=0.03)
    a.box((3.0, 3.0, 0.03), (0, 0, 0.115), "HW_EnergyCyan")
    # An arrow toward every side: the pad throws you whichever way you are heading.
    arrow = [(-0.5, 0.62), (0, 1.0), (0.5, 0.62), (0.5, 0.92), (0, 1.3), (-0.5, 0.92)]
    for turn in ((1, 0, 0, 1), (0, -1, 1, 0), (-1, 0, 0, -1), (0, 1, -1, 0)):
        xx, xy, yx, yy = turn
        a.prism([(x * xx + y * xy, x * yx + y * yy) for x, y in arrow], 0.12, 0.15, "HW_PaintOffWhite", axis="z")
    a.cylinder(0.36, 0.035, (0, 0, 0.13), "HW_PaintOffWhite", sides=28)
    a.cylinder(0.2, 0.05, (0, 0, 0.13), "HW_PaintSteel", sides=28)
    return a.finish()


def emblem():
    """Original Helmet Wars mark: a dome helmet with a visor bar. Thin plate facing -Y."""
    a = Asset("hw_emblem")
    dome = [(-0.8, 0.35)] + [(-math.cos(i / 10 * math.pi) * 0.8, 0.6 + math.sin(i / 10 * math.pi) * 0.75) for i in range(11)] + [(0.8, 0.35)]
    a.prism(dome, -0.03, 0.0, "HW_PaintOffWhite", axis="y")
    a.prism([(-0.15, 0.55), (0.98, 0.55), (0.9, 0.86), (-0.02, 0.86)], -0.045, -0.025, "HW_PaintCharcoal", axis="y")
    a.prism([(-0.55, 0.05), (0.55, 0.05), (0.72, 0.28), (-0.72, 0.28)], -0.03, 0.0, "HW_PaintOffWhite", axis="y")
    return a.finish()


def banner():
    a = Asset("hw_banner")
    a.box((3.2, 0.1, 0.16), (0, 0, 3.9), "HW_RoofDark", bevel=0.04)
    a.prism([(-1.4, 3.85), (1.4, 3.85), (1.4, 0.45), (0.7, 0.75), (0.1, 0.3), (-0.7, 0.7), (-1.4, 0.35)], -0.03, 0.03, "HW_PaintOrange", axis="y")
    dome = [(-0.65, 2.0)] + [(-math.cos(i / 10 * math.pi) * 0.65, 2.2 + math.sin(i / 10 * math.pi) * 0.65) for i in range(11)] + [(0.65, 2.0)]
    a.prism(dome, -0.06, -0.03, "HW_PaintOffWhite", axis="y")
    a.box((0.9, 0.03, 0.24), (0.24, -0.07, 2.32), "HW_PaintCharcoal")
    return a.finish()


def warehouse(spec):
    """A two-tone depot: dark plinth, pillars and heavy roof lip, an orange band and framed openings."""
    a = Asset(spec["model"])
    width, height, depth = spec["size"]
    hw, hd, T = width / 2, depth / 2, 0.6
    wall_top = height - 0.5
    doors = {d["side"]: d for d in spec["doors"]}
    dark, mid_grey, light, orange = "HW_RoofDark", "HW_Wall", "HW_WallLight", "HW_PaintOrange"

    def slab(x0, x1, gz0, gz1, z0, z1, mat, bevel=0.0):
        """Box given in game axes (x, z-south) plus height."""
        a.box((x1 - x0, gz1 - gz0, z1 - z0), ((x0 + x1) / 2, -(gz0 + gz1) / 2, (z0 + z1) / 2), mat, bevel=bevel)

    for side in ("north", "south", "west", "east"):
        along_x = side in ("north", "south")
        lo, hi = (-hw, hw) if along_x else (-hd + T, hd - T)
        outward = -1 if side in ("north", "west") else 1
        face = outward * (hd if along_x else hw)
        near, far = sorted((face, face - outward * T))

        def piece(s, e, z0, z1, mat, grow=0.0, bevel=0.0):
            """A strip through the wall, standing proud by grow on both faces."""
            if e - s < 0.05:
                return
            if along_x:
                slab(s, e, near - grow, far + grow, z0, z1, mat, bevel)
            else:
                slab(near - grow, far + grow, s, e, z0, z1, mat, bevel)

        def dressed(s, e):
            piece(s, e, 0, wall_top, light)
            piece(s, e, 0, 0.72, dark, 0.13, 0.05)
            piece(s, e, 1.5, 1.64, mid_grey, 0.035)
            piece(s, e, 1.72, 2.62, orange, 0.06, 0.02)
            piece(s, e, wall_top - 0.95, wall_top, mid_grey, 0.1, 0.04)

        door = doors.get(side)
        if not door:
            dressed(lo, hi)
            continue
        mid, w, h = door["offset"], door["width"], door["height"]
        dressed(lo, mid - w / 2)
        dressed(mid + w / 2, hi)
        piece(mid - w / 2, mid + w / 2, h, wall_top, mid_grey)
        piece(mid - w / 2, mid + w / 2, wall_top - 0.95, wall_top, mid_grey, 0.1, 0.04)

    # Corner columns with orange shoes. Kept within 0.28 m so corners stay inside collision.
    for sx in (-1, 1):
        for sz in (-1, 1):
            x, y = sx * (hw - 0.24), sz * (hd - 0.24)
            a.box((1.0, 1.0, wall_top), (x, y, wall_top / 2), dark, bevel=0.12)
            a.box((1.04, 1.04, 0.95), (x, y, 0.475), orange, bevel=0.13)
    # Roof deck with a deep overhanging lip.
    hatch = spec.get("roofAccess", {}).get("hatch")
    if hatch:
        (x0, x1), (z0, z1) = hatch["x"], hatch["z"]
        # Roof slab in pieces around the hatch, with a hazard edge on the opening.
        slab(-hw, x0, -hd, hd, height - 0.5, height - 0.1, dark)
        slab(x1, hw, -hd, hd, height - 0.5, height - 0.1, dark)
        slab(x0, x1, -hd, z0, height - 0.5, height - 0.1, dark)
        slab(x0, x1, z1, hd, height - 0.5, height - 0.1, dark)
        for gz0, gz1, gx0, gx1 in ((z0, z1, x0 - 0.3, x0), (z1, z1 + 0.3, x0, x1)):
            slab(gx0, gx1, gz0, gz1, height - 0.11, height - 0.07, "HW_PaintYellow")
        # The deck players walk on.
        slab(-hw + 0.3, x0 - 0.3, -hd + 0.3, hd - 0.3, height - 0.11, height - 0.09, dark)
    else:
        a.box((width, depth, 0.4), (0, 0, height - 0.3), dark, bevel=0.05)
    for s in (-1, 1):
        a.box((width + 0.56, 0.64, 0.72), (0, s * (hd - 0.04), height - 0.1), dark, bevel=0.14)
        a.box((0.64, depth - 0.5, 0.72), (s * (hw - 0.04), 0, height - 0.1), dark, bevel=0.14)
        a.box((width + 0.2, 0.34, 0.16), (0, s * (hd - 0.08), height + 0.31), mid_grey, bevel=0.05)
        a.box((0.34, depth - 0.5, 0.16), (s * (hw - 0.08), 0, height + 0.31), mid_grey, bevel=0.05)
    long_x = width >= depth
    # Ceiling beams and light strips.
    for i in range(1, 4):
        t = -0.5 + i / 4
        if long_x:
            a.box((0.4, depth - 1.3, 0.3), (t * width, 0, wall_top - 0.15), dark, bevel=0.05)
            a.box((1.6, 0.3, 0.08), (t * width, 0, wall_top - 0.34), "HW_LampWarm")
        else:
            # Beams under the hatch stop at its edge, so the stair has headroom.
            under_hatch = hatch and hatch["z"][0] - 0.3 < -t * depth < hatch["z"][1] + 0.3
            right = hatch["x"][0] - 0.1 if under_hatch else hw - 0.65
            left = -hw + 0.65
            a.box((right - left, 0.4, 0.3), ((left + right) / 2, t * depth, wall_top - 0.15), dark, bevel=0.05)
            a.box((0.3, 1.6, 0.08), (0, t * depth, wall_top - 0.34), "HW_LampWarm")
    detail_warehouse(a, spec)
    return a.finish()


def crane_platform():
    spec = STRUCTURES["cranePlatform"]
    a = Asset("hw_crane_platform")
    w, d = spec["size"]
    top, thick, size = spec["deckTop"], spec["deckThickness"], spec["pillarSize"]
    a.box((w, d, thick - 0.06), (0, 0, top - thick / 2 - 0.03), "HW_RoofDark", bevel=0.08)
    for i in range(5):
        for j in range(5):
            a.box((w / 5 - 0.12, d / 5 - 0.12, 0.05), (-w / 2 + (i + 0.5) * w / 5, -d / 2 + (j + 0.5) * d / 5, top - 0.025), "HW_Wall", bevel=0.012)
    for s in (-1, 1):
        a.box((w, 0.24, 0.22), (0, s * (d / 2 - 0.1), top - 0.13), "HW_WallLight", bevel=0.05)
        a.box((0.24, d, 0.22), (s * (w / 2 - 0.1), 0, top - 0.13), "HW_WallLight", bevel=0.05)
    under = top - thick
    for px, pz in spec["pillars"]:
        a.box((size, size, under), (px, -pz, under / 2), "HW_Wall", bevel=0.12)
        a.box((size + 0.06, size + 0.06, 0.8), (px, -pz, 0.4), "HW_PaintOrange", bevel=0.1)
        a.box((size + 0.04, size + 0.04, 0.3), (px, -pz, under - 0.15), "HW_RoofDark", bevel=0.07)
    # Beams and warm lamps over the passage.
    for gz in (-8.9, -3, 3, 8.9):
        a.box((w - 1.4, 0.5, 0.35), (0, -gz, under - 0.17), "HW_RoofDark", bevel=0.07)
    for gz in (-6, 0, 6):
        for x in (-2.2, 2.2):
            a.box((1.2, 0.5, 0.12), (x, -gz, under - 0.06), "HW_LampWarm", bevel=0.03)
    detail_platform(a, w, d, top, size, spec["pillars"])
    return a.finish()


def crane():
    """Tower crane standing on the deck; jib toward +X."""
    a = Asset("hw_crane")
    y, o, d = "HW_PaintYellow", "HW_PaintOrange", "HW_RoofDark"
    a.box((4.0, 4.0, 0.9), (0, 0, 0.45), d, bevel=0.18)
    a.box((3.0, 3.0, 0.5), (0, 0, 1.15), "HW_Wall", bevel=0.14)
    base, top = 1.4, 13.4
    sections = 5
    for i in range(sections):
        z0 = base + i * (top - base) / sections
        z1 = base + (i + 1) * (top - base) / sections
        r = 1.15 - 0.07 * i
        a.box((r * 1.7, r * 1.7, z1 - z0), (0, 0, (z0 + z1) / 2), y, bevel=0.1)
        a.box((r * 2.1, r * 2.1, 0.28), (0, 0, z0 + 0.14), y, bevel=0.07)
        for sx in (-1, 1):
            for sy in (-1, 1):
                a.box((0.34, 0.34, z1 - z0), (sx * r * 0.86, sy * r * 0.86, (z0 + z1) / 2), y, bevel=0.07)
    a.box((2.6, 2.6, 0.5), (0, 0, top + 0.25), o, bevel=0.12)
    # Slew ring and operator cab.
    a.cylinder(1.2, 0.5, (0, 0, top + 0.7), d, sides=16, bevel=0.09)
    a.box((2.2, 1.9, 1.8), (0.4, -1.35, top + 1.6), y, bevel=0.2)
    a.box((1.4, 0.1, 0.9), (0.65, -2.31, top + 1.75), "HW_Visor", bevel=0.03)
    a.box((0.1, 1.3, 0.9), (1.5, -1.35, top + 1.75), "HW_Visor", bevel=0.03)
    # Lattice jib and counter-jib.
    z = top + 2.0
    for x0, x1, bays in ((0.8, 19.0, 10), (-8.0, -0.8, 4)):
        for sy in (-0.65, 0.65):
            a.box((x1 - x0, 0.3, 0.3), ((x0 + x1) / 2, sy, z), y, bevel=0.07)
        a.box((x1 - x0, 0.28, 0.28), ((x0 + x1) / 2, 0, z + 1.3), y, bevel=0.07)
        step = (x1 - x0) / bays
        for i in range(bays + 1):
            x = x0 + i * step
            a.box((0.2, 1.5, 0.2), (x, 0, z), y, bevel=0.04)
            for sy in (-0.65, 0.65):
                a.beam((x, sy, z), (x, 0, z + 1.3), 0.14, 0.14, y, normal=(1, 0, 0))
                if i < bays:
                    a.beam((x, sy, z), (x + step, 0, z + 1.3), 0.14, 0.14, y, normal=(0, 1, 0))
    a.box((1.7, 1.7, 1.7), (0, 0, z + 0.5), y, bevel=0.2)
    a.cylinder(0.55, 0.3, (0, -0.95, z + 0.55), "HW_PaintSteel", sides=14, bevel=0.07, rot=(SIDE, 0, 0))
    a.box((2.8, 1.8, 1.6), (-7.0, 0, z - 0.55), d, bevel=0.22)
    a.prism([(-0.6, z + 1.3), (0.6, z + 1.3), (0.12, z + 4.0), (-0.12, z + 4.0)], -0.3, 0.3, y, axis="y", bevel=0.08)
    for end in (17.5, -7.2):
        a.beam((0, 0, z + 3.9), (end, 0, z + 1.35), 0.09, 0.09, d, normal=(0, 1, 0))
    # Trolley, cable, hook and the hanging crate.
    hx = 14.0
    a.box((1.2, 1.2, 0.5), (hx, 0, z - 0.35), o, bevel=0.1)
    a.box((0.1, 0.1, 6.0), (hx, 0, z - 3.5), d)
    a.box((0.7, 0.45, 0.9), (hx, 0, z - 6.9), d, bevel=0.16)
    for sx in (-0.9, 0.9):
        a.beam((hx, 0, z - 7.3), (hx + sx, 0, z - 8.4), 0.08, 0.08, d, normal=(0, 1, 0))
    cz = z - 9.4
    a.box((2.2, 2.2, 2.0), (hx, 0, cz), "HW_CrateYellow", bevel=0.08)
    for sx in (-1.04, 1.04):
        for sy in (-1.04, 1.04):
            a.box((0.24, 0.24, 2.08), (hx + sx, sy, cz), "HW_CrateTrim", bevel=0.05)
    for sy in (-1.12, 1.12):
        a.beam((hx - 0.85, sy, cz - 0.75), (hx + 0.85, sy, cz + 0.75), 0.18, 0.05, "HW_CrateTrim", normal=(0, 1, 0))
        for dz in (-0.95, 0.95):
            a.box((2.1, 0.12, 0.22), (hx, sy * 0.99, cz + dz), "HW_CrateTrim", bevel=0.04)
    detail_crane(a)
    return a.finish()


def shelf():
    a = Asset("hw_shelf")
    for x in (-1.9, 1.9):
        for y in (-0.62, 0.62):
            a.box((0.16, 0.16, 3.0), (x, y, 1.5), "HW_PaintOrange", bevel=0.03)
    for z in (0.12, 1.25, 2.38):
        a.box((3.95, 1.36, 0.12), (0, 0, z), "HW_DarkMetal", bevel=0.025)
    for x, z, w, h, mat in ((-1.15, 0.58, 1.2, 0.8, "HW_CrateYellow"), (0.35, 0.5, 1.4, 0.64, "HW_Sandstone"), (1.42, 0.62, 0.6, 0.86, "HW_PaintTeal"),
                            (-0.9, 1.68, 1.6, 0.74, "HW_Sandstone"), (1.0, 1.72, 1.3, 0.82, "HW_CrateYellow"),
                            (-1.2, 2.66, 0.9, 0.46, "HW_PaintTeal"), (0.5, 2.7, 1.7, 0.52, "HW_Sandstone")):
        a.box((w, 1.1, h), (x, 0, z), mat, bevel=0.07)
        a.box((0.14, 1.12, h * 1.01), (x, 0, z), "HW_CrateTrim", bevel=0.01)
    return a.finish()


def cone():
    a = Asset("hw_cone")
    a.box((0.8, 0.8, 0.12), (0, 0, 0.06), "HW_RoofDark", bevel=0.04)
    a.cylinder(0.32, 0.98, (0, 0, 0.6), "HW_PaintOrange", sides=12, radius_top=0.08, bevel=0.02)
    a.cylinder(0.245, 0.2, (0, 0, 0.52), "HW_PaintOffWhite", sides=12, radius_top=0.196)
    return a.finish()


def sign(letter):
    a = Asset(f"hw_sign_{letter}")
    a.box((3.0, 0.1, 3.0), (0, 0, 1.5), "HW_PaintRed", bevel=0.04)
    strokes = {
        "a": [((-0.75, 0.5), (0.0, 2.45)), ((0.0, 2.45), (0.75, 0.5)), ((-0.45, 1.15), (0.45, 1.15))],
        "b": [((-0.55, 0.5), (-0.55, 2.45)), ((-0.55, 2.35), (0.35, 2.35)), ((0.35, 2.35), (0.55, 1.95)), ((0.55, 1.95), (0.3, 1.52)),
              ((-0.55, 1.52), (0.42, 1.52)), ((0.4, 1.52), (0.65, 1.05)), ((0.65, 1.05), (0.4, 0.6)), ((-0.55, 0.6), (0.45, 0.6))],
    }[letter]
    for (x0, z0), (x1, z1) in strokes:
        a.beam((x0, -0.07, z0), (x1, -0.07, z1), 0.26, 0.05, "HW_PaintOffWhite", normal=(0, 1, 0), bevel=0.015)
    return a.finish()


def sign_a():
    return sign("a")


def sign_b():
    return sign("b")


def helipad():
    a = Asset("hw_helipad")
    a.cylinder(2.8, 0.08, (0, 0, 0.04), "HW_PaintYellow", sides=28)
    a.cylinder(2.5, 0.02, (0, 0, 0.085), "HW_RoofDark", sides=28)
    for x in (-0.8, 0.8):
        a.box((0.38, 2.6, 0.03), (x, 0, 0.1), "HW_PaintOffWhite", bevel=0.008)
    a.box((1.4, 0.38, 0.03), (0, 0, 0.1), "HW_PaintOffWhite", bevel=0.008)
    return a.finish()


def wall_lamp():
    """Mounted on a wall face; the back is at +Y and it shines toward -Y."""
    a = Asset("hw_wall_lamp")
    a.box((1.2, 0.2, 0.5), (0, -0.1, 0.25), "HW_RoofDark", bevel=0.08)
    a.box((1.0, 0.3, 0.2), (0, -0.28, 0.3), "HW_RoofDark", bevel=0.07)
    a.box((0.84, 0.08, 0.16), (0, -0.42, 0.24), "HW_LampWarm", bevel=0.025)
    return a.finish()


def gate():
    a = Asset("hw_gate")
    for x in (-3.9, 0, 3.9):
        a.box((0.2, 0.15, 3.0), (x, 0, 1.5), "HW_PaintSteel", bevel=0.04)
    for z in (0.12, 2.9):
        a.box((8.0, 0.12, 0.16), (0, 0, z), "HW_PaintSteel", bevel=0.035)
    for centre in (-1.95, 1.95):
        for i in range(-5, 6):
            for slope in (-1, 1):
                x0 = centre + i * 0.55 - slope * 1.35
                lo, hi = centre - 1.86, centre + 1.86
                p0, p1 = [x0, 0.2], [x0 + slope * 2.7, 2.85]
                clipped = []
                for p, q in ((p0, p1), (p1, p0)):
                    x, z = p
                    if x < lo or x > hi:
                        edge = lo if x < lo else hi
                        t = (edge - x) / (q[0] - x)
                        x, z = edge, z + (q[1] - z) * t
                    clipped.append((x, z))
                (ax, az), (bx, bz) = clipped
                if 0.2 <= az <= 2.86 and 0.2 <= bz <= 2.86 and math.hypot(bx - ax, bz - az) > 0.2:
                    a.beam((ax, 0.02 * slope, az), (bx, 0.02 * slope, bz), 0.035, 0.025, "HW_WallLight", normal=(0, 1, 0))
    return a.finish()


def pipe_elbow():
    a = Asset("hw_pipe_elbow")
    centre_x, centre_z, bend = 0.5, 0.45, 1.1
    points = [(-1.5, centre_z + bend)] + [
        (centre_x - math.cos(math.radians(90 - t)) * 0 - math.sin(math.radians(90 - t)) * 0 + math.sin(math.radians(t)) * bend,
         centre_z + math.cos(math.radians(t)) * bend) for t in range(0, 91, 15)
    ] + [(centre_x + bend, -0.4)]
    for (x0, z0), (x1, z1) in zip(points, points[1:]):
        length = math.hypot(x1 - x0, z1 - z0)
        angle = math.atan2(x1 - x0, z1 - z0)
        a.cylinder(0.42, length + 0.1, ((x0 + x1) / 2, 0, (z0 + z1) / 2), "HW_WallLight", sides=14, rot=(0, angle, 0))
    for x, z, angle in ((-1.2, centre_z + bend, SIDE), (centre_x, centre_z + bend, SIDE), (centre_x + bend, centre_z, 0), (centre_x + bend, -0.3, 0)):
        a.cylinder(0.52, 0.2, (x, 0, z), "HW_PaintSteel", sides=14, bevel=0.05, rot=(0, angle, 0))
    return a.finish()


def bolt(a, at, axis="y", r=0.045, mat="HW_DarkMetal"):
    rot = {"x": (0, SIDE, 0), "y": (SIDE, 0, 0), "z": (0, 0, 0)}[axis]
    # Hidden on purpose below a readable size: tiny dark dots look like dirt at play distance.
    if r >= 0.065:
        a.cylinder(r, 0.04, at, "HW_WallLight" if mat == "HW_DarkMetal" else mat, sides=8, rot=rot)


def hazard(a, x0, x1, y, z0, z1, depth=0.02, step=0.45):
    """Alternating yellow and charcoal slanted blocks on an XZ face."""
    count = max(1, int((x1 - x0) / step))
    w = (x1 - x0) / count
    for i in range(count):
        left = x0 + i * w
        lean = min(w * 0.6, z1 - z0)
        outline = [(left, z0), (left + w, z0), (min(x1, left + w + lean), z1), (min(x1, left + lean), z1)]
        a.prism(outline, y - depth / 2, y + depth / 2, "HW_PaintYellow" if i % 2 == 0 else "HW_PaintCharcoal", axis="y")


def detail_container(a):
    """One identification plate per side and a small data plate on the doors."""
    for s in (-1, 1):
        a.box((1.25, 0.03, 0.5), (3.38, s * 1.797, 2.38), "HW_PaintOffWhite", bevel=0.008)
        for z, w in ((2.47, 0.95), (2.31, 0.65)):
            a.box((w, 0.02, 0.07), (3.38 - (0.95 - w) / 2, s * 1.815, z), "HW_PaintCharcoal")
    a.box((0.03, 0.52, 0.36), (4.945, 0.72, 2.36), "HW_PaintOffWhite", bevel=0.008)


def detail_crate(a, trim):
    for side in (-1.21, 1.21):
        for z in (0.78, 1.2, 1.62):
            a.box((1.96, 0.012, 0.035), (0, side * 0.983, z), trim)
            a.box((0.012, 1.96, 0.035), (side * 0.983, 0, z), trim)
    for x in (-1.17, 1.17):
        for y in (-1.31, 1.31):
            for z in (0.4, 0.62, 1.78, 2.0):
                bolt(a, (x, y, z), "y", 0.04)
                bolt(a, (math.copysign(1.31, y), x, z), "x", 0.04)
    for x in (-1.13, 1.13):
        for y in (-1.13, 1.13):
            a.box((0.38, 0.38, 0.05), (x, y, 2.39), "HW_DarkMetal", bevel=0.012)
    for y in (-0.62, 0.0, 0.62):
        a.box((1.9, 0.04, 0.02), (0, y + 0.3, 2.33), trim)
    for s in (-1, 1):
        a.box((0.6, 0.015, 0.36), (0, s * 1.265, 1.2), "HW_PaintOffWhite")
        a.prism([(-0.16, 1.1), (0.16, 1.1), (0.0, 1.34)], s * 1.278 - 0.006, s * 1.278 + 0.006, "HW_PaintCharcoal", axis="y")


def detail_wall(a):
    for x in (-2.4, -1.12, 0.16, 1.44, 2.72):
        for z in (0.75, 4.35):
            bolt(a, (x, -0.43, z), "y", 0.07, "HW_WallLight")
    hazard(a, -2.8, 3.95, -0.455, 0.12, 0.38)
    for z in (1.4, 4.0):
        a.box((0.7, 0.06, 0.12), (-3.45, -0.52, z), "HW_DarkMetal", bevel=0.02)
    a.box((0.5, 0.08, 0.7), (-3.45, -0.53, 2.6), "HW_PaintOffWhite", bevel=0.025)
    a.box((0.28, 0.03, 0.34), (-3.45, -0.58, 2.6), "HW_PaintCharcoal")
    a.cylinder(0.06, 7.9, (0.05, -0.46, 4.45), "HW_DarkMetal", sides=8, rot=(0, SIDE, 0))
    for x in (-1.6, 0.9, 3.3):
        a.box((0.14, 0.14, 0.2), (x, -0.46, 4.45), "HW_PaintSteel", bevel=0.02)


def detail_barrel(a, r, top):
    for z in (0.28, top - 0.3):
        a.cylinder(r + 0.015, 0.035, (0, 0, z), "HW_DarkMetal", sides=16)
    for i in range(8):
        t = i / 8 * math.tau
        bolt(a, (math.cos(t) * (r - 0.08), math.sin(t) * (r - 0.08), top), "z", 0.035)


def detail_barrier(a):
    for s in (-1, 1):
        for x in (-2.4, -0.9, 0.9, 2.4):
            a.box((0.34, 0.02, 0.12), (x, s * 0.325, 1.05), "HW_ItemRed", bevel=0.005)
        hazard(a, -2.9, 2.9, s * 0.605, 0.06, 0.3)
    for x in (-2.3, 2.3):
        a.box((0.3, 0.16, 0.12), (x, 0, 1.52), "HW_DarkMetal", bevel=0.04)


def detail_platform(a, w, d, top, size, pillars):
    for s in (-1, 1):
        hazard(a, -w / 2 + 0.2, w / 2 - 0.2, s * (d / 2 + 0.035), top - 0.52, top - 0.3)
        for i in range(int(d / 1.2)):
            bolt(a, (s * (w / 2 + 0.025), -d / 2 + 0.7 + i * 1.2, top - 0.42), "x", 0.07, "HW_PaintSteel")
    for px, pz in pillars:
        for z in (1.1, top - 1.1):
            for off in (-0.35, 0.35):
                for s in (-1, 1):
                    bolt(a, (px + off, -pz + s * (size / 2 + 0.01), z), "y", 0.065, "HW_PaintSteel")
        a.box((size + 0.1, size + 0.1, 0.1), (px, -pz, 0.86), "HW_PaintCharcoal", bevel=0.02)
    for y in (-8.4, 8.4):
        a.cylinder(0.09, w - 1.5, (0, y, top - 0.78), "HW_PaintSteel", sides=8, rot=(0, SIDE, 0))


def detail_warehouse(a, spec):
    """Pillars, windows, vents, door portals and rooftop plant. Nothing stands out more than 0.4 m."""
    width, height, depth = spec["size"]
    hw, hd = width / 2, depth / 2
    wall_top = height - 0.5
    doors = {d["side"]: d for d in spec["doors"]}
    sign = spec.get("sign")
    dark, mid_grey, light, orange, steel = "HW_RoofDark", "HW_Wall", "HW_WallLight", "HW_PaintOrange", "HW_PaintSteel"
    service_door_placed = False
    for side in ("north", "south", "west", "east"):
        along_x = side in ("north", "south")
        half = hw if along_x else hd
        outward = -1 if side in ("north", "west") else 1
        face = outward * (hd if along_x else hw)
        door = doors.get(side)

        def plate(u, z, su, sz, out, mat, bevel=0.0, back=0.0):
            """A box on the wall face reaching `out` metres from it, starting `back` metres from it."""
            at = face + outward * (back + out) / 2
            thick = out - back
            if along_x:
                a.box((su, thick, sz), (u, -at, z), mat, bevel=bevel)
            else:
                a.box((thick, su, sz), (at, -u, z), mat, bevel=bevel)

        def window(u, w, warm):
            plate(u, 4.05, w + 0.3, 1.65, 0.17, dark, 0.05)
            plate(u, 4.05, w, 1.35, 0.19, "HW_LampWarm" if warm else "HW_Visor")
            for k in range(1, 3):
                plate(u - w / 2 + k * w / 3, 4.05, 0.08, 1.38, 0.22, dark)
            plate(u, 4.05, w, 0.07, 0.22, dark)
            plate(u, 3.13, w + 0.55, 0.18, 0.28, light, 0.05)
            plate(u, 4.98, w + 0.5, 0.16, 0.3, mid_grey, 0.045)

        def vent(u, w):
            plate(u, 4.05, w * 0.7 + 0.25, 1.3, 0.16, dark, 0.05)
            for k in range(5):
                plate(u, 3.6 + k * 0.23, w * 0.7, 0.11, 0.21, steel, 0.02)

        def service_door(u):
            plate(u, 1.36, 1.7, 2.72, 0.17, dark, 0.05)
            plate(u, 1.28, 1.3, 2.5, 0.2, steel, 0.025)
            plate(u, 1.95, 0.7, 0.55, 0.23, "HW_LampWarm", 0.015)
            plate(u + 0.42, 1.1, 0.09, 0.32, 0.27, dark, 0.02)
            plate(u, 2.86, 2.1, 0.2, 0.38, orange, 0.05)

        # Wall stretches between the corner columns and any door portal.
        edge = half - 0.75
        if door:
            mid, w, h = door["offset"], door["width"], door["height"]
            stretches = [(-edge, mid - w / 2 - 0.7), (mid + w / 2 + 0.7, edge)]
        else:
            stretches = [(-edge, edge)]
        count = 0
        for start, end in stretches:
            length = end - start
            if length < 1.2:
                continue
            bays = max(1, round(length / 3.7))
            step = length / bays
            for i in range(1, bays):
                u = start + i * step
                plate(u, wall_top / 2, 0.48, wall_top, 0.24, mid_grey, 0.08)
                plate(u, 0.42, 0.68, 0.84, 0.3, dark, 0.08)
            for i in range(bays):
                u = start + (i + 0.5) * step
                reserved = sign and sign["side"] == side and abs(u - sign["offset"]) < step / 2 + 1.2
                room = min(2.4, step - 1.1)
                if reserved or room < 0.9:
                    continue
                if not door and not service_door_placed and i == bays // 2:
                    service_door(u)
                    service_door_placed = True
                    window(u, room, True)
                elif count % 3 == 1:
                    vent(u, room)
                else:
                    window(u, room, count % 3 == 0)
                count += 1
        # Downpipes tucked beside the corner columns.
        for end in (-half + 0.86, half - 0.86):
            plate(end, wall_top / 2 + 0.2, 0.2, wall_top - 0.4, 0.3, steel, 0.05, 0.1)
            for z in (1.0, 3.0, 5.6):
                plate(end, z, 0.34, 0.14, 0.33, dark, 0.02, 0.06)
        if not door:
            continue
        mid, w, h = door["offset"], door["width"], door["height"]
        for s in (-1, 1):
            jamb = mid + s * (w / 2 + 0.32)
            plate(jamb, (h + 0.3) / 2, 0.76, h + 0.3, 0.34, dark, 0.08)
            plate(jamb, 0.42, 0.9, 0.84, 0.4, orange, 0.1)
            for k in range(6):
                plate(jamb, 1.12 + k * 0.24, 0.34, 0.12, 0.365, "HW_PaintYellow" if k % 2 == 0 else "HW_PaintCharcoal", 0.0)
            plate(jamb, h - 0.45, 0.22, 0.5, 0.39, "HW_LampWarm", 0.03)
        plate(mid, h + 0.42, w + 1.55, 0.78, 0.37, dark, 0.1)
        plate(mid, h + 0.42, w * 0.55, 0.24, 0.39, orange, 0.02)
        for s in (-1, 1):
            at = mid + s * w * 0.38
            plate(at, h + 0.42, 0.95, 0.42, 0.4, "HW_PaintCharcoal", 0.04)
            plate(at, h + 0.37, 0.75, 0.24, 0.415, "HW_LampWarm", 0.02)
        if h + 1.55 < wall_top:
            plate(mid, h + 1.2, 1.9, 0.55, 0.18, dark, 0.04)
            for k in range(4):
                plate(mid - 0.6 + k * 0.4, h + 1.2, 0.2, 0.34, 0.21, steel)
        # Rolled-up shutter just inside the top of the opening.
        at = face - outward * 0.3
        spot = (mid, -at, h - 0.17) if along_x else (at, -mid, h - 0.17)
        turn = (0, SIDE, 0) if along_x else (SIDE, 0, 0)
        a.cylinder(0.2, w - 0.1, spot, steel, sides=12, rot=turn)
    # Rooftop plant, placed from the shared data so its collision matches.
    plant = spec["roofPlant"]
    for gx, gz in plant["units"]:
        x, y = gx, -gz
        a.box((2.7, 2.0, 0.2), (x, y, height + 0.02), dark, bevel=0.05)
        a.box((2.4, 1.75, 0.85), (x, y, height + 0.5), light, bevel=0.12)
        for level in (0.32, 0.54, 0.76):
            for s in (-1, 1):
                a.box((1.9, 0.07, 0.09), (x, y + s * 0.89, height + level), dark)
        for dx in (-0.55, 0.55):
            a.cylinder(0.46, 0.14, (x + dx, y, height + 0.97), steel, sides=14, bevel=0.04)
            a.cylinder(0.34, 0.04, (x + dx, y, height + 1.05), "HW_PaintCharcoal", sides=14)
    for gx, gz in plant["vents"]:
        a.cylinder(0.32, 0.7, (gx, -gz, height + 0.4), steel, sides=12, bevel=0.04)
        a.cylinder(0.43, 0.16, (gx, -gz, height + 0.84), dark, sides=12, bevel=0.04)
    gx, gz = plant["mast"]
    a.cylinder(0.07, 1.5, (gx, -gz, height + 0.7), "HW_DarkMetal", sides=8)
    a.cylinder(0.13, 0.14, (gx, -gz, height + 1.5), "HW_ItemRed", sides=8)


def side_frame(a, half_length, height, y):
    """Dresses a sloped side face: dark inset, struts, a stringer along the slope and feet."""
    s = 1 if y > 0 else -1
    face = y + s * 0.015
    a.prism([(-half_length + 1.5, 0.22), (half_length - 0.35, 0.22), (half_length - 0.35, height - 0.75)], face - 0.03, face + 0.03, "HW_RoofDark", axis="y", bevel=0.02)
    for t in (0.42, 0.66, 0.9):
        x = -half_length + 2 * half_length * t
        top = height * t - 0.2
        a.box((0.22, 0.1, top), (x, face + s * 0.03, top / 2), "HW_WallLight", bevel=0.045)
        a.box((0.4, 0.14, 0.34), (x, face + s * 0.03, 0.17), "HW_PaintOrange", bevel=0.055)
    a.beam((-half_length + 0.15, face + s * 0.04, 0.12), (half_length - 0.12, face + s * 0.04, height - 0.12), 0.2, 0.09, "HW_WallLight", normal=(0, 1, 0), bevel=0.035)
    a.box((2 * half_length - 0.2, 0.12, 0.18), (0, face + s * 0.03, 0.09), "HW_RoofDark", bevel=0.04)


def detail_stairs(a):
    for y in (-1.8, 1.8):
        side_frame(a, 4.5, 4.0, y)
    steps = 13
    for i in range(steps):
        x = -4.5 + i * 9 / steps + 0.06
        top = (i + 0.5) * 4 / steps
        a.box((0.1, 3.0, 0.015), (x, 0, top + 0.027), "HW_PaintYellow")
    for y in (-1.81, 1.81):
        for x, z in ((-3.2, 0.3), (-0.9, 1.3), (1.4, 2.35), (3.6, 3.3)):
            bolt(a, (x, y, z), "y", 0.08, "HW_PaintSteel")


def detail_catwalk(a):
    for i in range(18):
        a.box((0.09, 3.1, 0.02), (-3.75 + i * 0.44, 0, 3.595), "HW_PaintSteel")
    for y in (-1.845, 1.845):
        hazard(a, -3.95, 3.95, y, 3.24, 3.38)
    for x in (-3.7, 3.7):
        for y in (-1.76, 1.76):
            for z in (0.75, 2.9):
                bolt(a, (x, y, z), "y", 0.07, "HW_PaintSteel")


def detail_forklift(a):
    for y in (-0.72, 0.72):
        a.box((0.12, 0.28, 0.2), (0.78, y, 1.45), "HW_LampWarm", bevel=0.05)
        a.box((0.1, 0.24, 0.14), (-2.2, y, 1.35), "HW_ItemRed", bevel=0.03)
        a.box((0.1, 0.28, 0.3), (0.5, y * 1.5, 2.35), "HW_DarkMetal", bevel=0.04)
    a.cylinder(0.11, 1.3, (-1.9, 0.55, 2.35), "HW_DarkMetal", sides=10)
    a.cylinder(0.16, 0.18, (-0.5, 0, 3.0), "HW_EnergyOrange", sides=10, bevel=0.04)
    for y in (-0.965, 0.965):
        hazard(a, -1.8, 0.3, y, 0.62, 0.82, 0.03, 0.3)
    for z in (1.0, 1.3, 1.6):
        a.box((0.06, 0.9, 0.08), (-2.215, 0, z - 0.1), "HW_PaintCharcoal")


def detail_crane(a):
    y, d = "HW_PaintYellow", "HW_DarkMetal"
    # Ladder up the back of the mast.
    for side in (-0.35, 0.35):
        a.box((0.07, 0.07, 12.0), (side, 1.28, 7.4), d)
    for i in range(34):
        a.box((0.7, 0.06, 0.05), (0, 1.28, 1.6 + i * 0.35), d)
    for z in (1.55, 3.95, 6.35, 8.75, 11.15):
        r = 1.15 - 0.07 * round((z - 1.55) / 2.4)
        for x in (-r * 0.5, r * 0.5):
            bolt(a, (x, -r * 1.06, z), "y", 0.09, "HW_PaintCharcoal")
    for x in (-1.6, 1.6):
        for s in (-2.0, 2.0):
            a.box((0.5, 0.06, 0.24), (x, s, 0.5), "HW_PaintYellow", bevel=0.02)
    for x, z in ((19.0, 15.7), (-8.0, 15.7), (0.0, 19.4)):
        a.box((0.26, 0.26, 0.26), (x, 0, z), "HW_ItemRed", bevel=0.07)
    a.box((2.4, 2.1, 0.14), (0.4, -1.35, 14.1), d, bevel=0.04)
    a.box((2.4, 2.1, 0.14), (0.4, -1.35, 15.95), "HW_PaintOrange", bevel=0.04)


def detail_tank(a):
    for side in (-0.45, 0.45):
        a.box((0.08, 0.08, 3.4), (-5.0 + side, -2.12, 2.1), "HW_PaintYellow")
    for i in range(9):
        a.box((0.9, 0.07, 0.07), (-5.0, -2.12, 0.65 + i * 0.37), "HW_PaintYellow")
    a.cylinder(0.34, 0.1, (2.9, -1.76, 2.7), "HW_PaintOffWhite", sides=14, rot=(SIDE, 0, 0))
    a.beam((2.9, -1.83, 2.7), (3.08, -1.83, 2.88), 0.05, 0.04, "HW_ItemRed", normal=(0, 1, 0))
    for x in (-3.9, -0.1, 3.9):
        for i in range(10):
            t = i / 10 * math.tau
            bolt(a, (x - 0.19, math.cos(t) * 1.8, 2.35 + math.sin(t) * 1.8), "x", 0.07, "HW_PaintSteel")


def detail_floodlight(a):
    for i in range(18):
        a.box((0.34, 0.05, 0.05), (0, -0.28, 1.2 + i * 0.42), "HW_PaintSteel")
    for z in (2.6, 5.2, 7.8):
        a.cylinder(0.34, 0.2, (0, 0, z), "HW_PaintSteel", sides=10, bevel=0.04)
    hazard(a, -0.6, 0.6, -0.62, 0.15, 0.55, 0.03, 0.24)
    for x in (-0.7, 0.7):
        for z in (9.55, 10.5):
            a.box((1.16, 0.06, 0.05), (x, -0.31, z), "HW_PaintCharcoal")


def wall_pipes():
    """Pipe run on a wall face; the back is at +Y."""
    a = Asset("hw_wall_pipes")
    for z, r, mat in ((0.14, 0.12, "HW_PaintSteel"), (0.52, 0.09, "HW_PaintOrange")):
        a.cylinder(r, 5.9, (0, -0.16, z), mat, sides=10, rot=(0, SIDE, 0))
        for x in (-2.9, -1.0, 1.0, 2.9):
            a.cylinder(r + 0.045, 0.16, (x, -0.16, z), "HW_DarkMetal", sides=10, bevel=0.025, rot=(0, SIDE, 0))
    for x in (-2.1, 0.0, 2.1):
        a.box((0.14, 0.12, 0.7), (x, -0.06, 0.33), "HW_RoofDark", bevel=0.025)
    a.cylinder(0.16, 0.05, (0.9, -0.31, 0.52), "HW_ItemRed", sides=10, rot=(SIDE, 0, 0))
    return a.finish()


def wall_vent():
    a = Asset("hw_wall_vent")
    a.box((2.2, 0.18, 1.6), (0, -0.09, 0.8), "HW_PaintSteel", bevel=0.07)
    a.box((1.85, 0.06, 1.25), (0, -0.19, 0.8), "HW_PaintCharcoal")
    for i in range(6):
        a.box((1.8, 0.07, 0.07), (0, -0.215, 0.32 + i * 0.19), "HW_WallLight", bevel=0.015)
    for x in (-0.98, 0.98):
        for z in (0.12, 1.48):
            bolt(a, (x, -0.2, z), "y", 0.06)
    return a.finish()


def warning_sign():
    a = Asset("hw_warning_sign")
    a.box((1.4, 0.08, 1.3), (0, -0.04, 0.65), "HW_PaintYellow", bevel=0.05)
    a.prism([(-0.52, 0.28), (0.52, 0.28), (0.0, 1.14)], -0.1, -0.08, "HW_PaintCharcoal", axis="y")
    a.box((0.13, 0.03, 0.34), (0, -0.115, 0.68), "HW_PaintOffWhite")
    a.box((0.13, 0.03, 0.11), (0, -0.115, 0.38), "HW_PaintOffWhite")
    for x in (-0.58, 0.58):
        for z in (0.12, 1.18):
            bolt(a, (x, -0.09, z), "y", 0.05)
    return a.finish()


def cable_spool():
    a = Asset("hw_cable_spool")
    for y in (-0.7, 0.7):
        a.cylinder(0.9, 0.2, (0, y, 0.9), "HW_Wood", sides=18, bevel=0.05, rot=(SIDE, 0, 0))
        a.cylinder(0.24, 0.24, (0, y, 0.9), "HW_DarkMetal", sides=12, rot=(SIDE, 0, 0))
        for i in range(6):
            t = i / 6 * math.tau
            bolt(a, (math.cos(t) * 0.58, y * 1.15, 0.9 + math.sin(t) * 0.58), "y", 0.07)
    a.cylinder(0.56, 1.2, (0, 0, 0.9), "HW_PaintCharcoal", sides=16, rot=(SIDE, 0, 0))
    for y in (-0.42, -0.14, 0.14, 0.42):
        a.cylinder(0.62, 0.2, (0, y, 0.9), "HW_PaintOrange", sides=16, bevel=0.07, rot=(SIDE, 0, 0))
    for x in (-0.82, 0.82):
        a.box((0.34, 1.5, 0.18), (x, 0, 0.09), "HW_WoodDark", bevel=0.04)
    return a.finish()


def workbench():
    a = Asset("hw_workbench")
    a.box((3.0, 1.2, 0.14), (0, 0, 0.83), "HW_Wood", bevel=0.03)
    for x in (-1.36, 1.36):
        for y in (-0.47, 0.47):
            a.box((0.14, 0.14, 0.76), (x, y, 0.38), "HW_DarkMetal", bevel=0.03)
    a.box((2.7, 1.0, 0.07), (0, 0, 0.26), "HW_PaintSteel")
    a.box((0.9, 1.04, 0.42), (0.8, 0, 0.55), "HW_PaintRed", bevel=0.05)
    for z in (0.46, 0.65):
        a.box((0.42, 0.04, 0.05), (0.8, -0.54, z), "HW_PaintOffWhite")
    a.box((0.8, 0.42, 0.34), (-0.9, 0.1, 1.07), "HW_PaintTeal", bevel=0.07)
    a.box((0.44, 0.07, 0.09), (-0.9, 0.1, 1.29), "HW_PaintCharcoal", bevel=0.02)
    a.box((0.34, 0.5, 0.2), (1.1, 0.1, 1.0), "HW_DarkMetal", bevel=0.05)
    a.cylinder(0.05, 0.7, (0.2, -0.2, 0.95), "HW_PaintSteel", sides=8, rot=(0, SIDE, 0))
    a.box((0.2, 0.3, 0.14), (0.58, -0.2, 0.96), "HW_DarkMetal", bevel=0.03)
    for x in (-1.1, -0.2, 0.7):
        a.box((0.5, 0.8, 0.28), (x, 0, 0.44), "HW_Sandstone", bevel=0.05)
    return a.finish()


def plus(a, y, z, size, mat, depth=0.05):
    a.box((size, depth, size * 0.34), (0, y, z), mat, bevel=0.022)
    a.box((size * 0.34, depth, size), (0, y, z), mat, bevel=0.022)


def torus(a, major, minor, z, mat, sides=22, tube=6, upright=True):
    """A smooth ring; upright rings face -Y."""
    rows = []
    for i in range(tube + 1):
        v = i / tube * math.tau
        r, depth = major + math.cos(v) * minor, math.sin(v) * minor
        row = []
        for k in range(sides):
            u = k / sides * math.tau
            row.append((math.cos(u) * r, depth, z + math.sin(u) * r) if upright else (math.cos(u) * r, math.sin(u) * r, z + depth))
        rows.append(row)
    a.surface(rows, mat, closed=True)


def layered(a, outline, centre_z, layers):
    """Stacks scaled copies of an outline: (scale, half depth, material)."""
    for scale, depth, mat in layers:
        a.prism([(x * scale, centre_z + (z - centre_z) * scale) for x, z in outline], -depth, depth, mat, axis="y", bevel=0.045)


def item_base():
    """Pickup pedestal; the tinted parts take each item's colour."""
    a = Asset("hw_item_base")
    a.cylinder(0.92, 0.1, (0, 0, 0.05), "HW_PaintCharcoal", sides=32, bevel=0.04)
    torus(a, 0.74, 0.055, 0.12, "HW_PaintTint", upright=False)
    a.cylinder(0.56, 0.07, (0, 0, 0.12), "HW_PaintSteel", sides=32, bevel=0.025)
    a.cylinder(0.4, 0.03, (0, 0, 0.165), "HW_PaintTint", sides=32, bevel=0.008)
    for i in range(4):
        t = i / 4 * math.tau + math.pi / 4
        a.box((0.2, 0.2, 0.12), (math.cos(t) * 0.88, math.sin(t) * 0.88, 0.09), "HW_PaintSteel", bevel=0.045, rot=(0, 0, t))
    return a.finish()


def item_health():
    a = Asset("hw_item_health")
    a.box((1.08, 0.46, 0.76), (0, 0, 0.38), "HW_ItemGreen", bevel=0.13)
    a.box((1.12, 0.2, 0.8), (0, 0, 0.38), "HW_PaintOlive", bevel=0.07)
    torus(a, 0.2, 0.06, 0.78, "HW_ItemGreen", sides=24, tube=8)
    for y in (-0.25, 0.25):
        plus(a, y, 0.38, 0.48, "HW_PaintOffWhite", 0.07)
    return a.finish()


def item_shield():
    a = Asset("hw_item_shield")
    outline = [(0, 0.0), (0.3, 0.17), (0.48, 0.44), (0.55, 0.74), (0.55, 1.02), (0.3, 0.98), (0, 1.14), (-0.3, 0.98), (-0.55, 1.02), (-0.55, 0.74), (-0.48, 0.44), (-0.3, 0.17)]
    layered(a, outline, 0.6, [(1.0, 0.09, "HW_PaintSteel"), (0.84, 0.125, "HW_ItemBlue"), (0.56, 0.15, "HW_PaintOffWhite")])
    a.prism([(0, 0.36), (0.19, 0.52), (0.25, 0.8), (0, 0.9)], -0.175, 0.175, "HW_ItemBlue", axis="y", bevel=0.035)
    for x, z in ((-0.4, 0.9), (0.4, 0.9), (0, 0.16)):
        a.cylinder(0.045, 0.22, (x, 0, z), "HW_PaintOffWhite", sides=12, bevel=0.012, rot=(SIDE, 0, 0))
    return a.finish()


def item_speed():
    a = Asset("hw_item_speed")
    shape = [(-0.1, 0.0), (0.12, 0.43), (-0.08, 0.45), (0.38, 1.16), (-0.02, 1.14), (-0.38, 0.52), (-0.13, 0.5)]
    layered(a, shape, 0.58, [(1.12, 0.08, "HW_PaintOrange"), (0.92, 0.15, "HW_ItemYellow")])
    a.prism([(-0.2, 0.62), (0.07, 1.02), (0.15, 1.02), (-0.1, 0.62)], -0.175, 0.175, "HW_PaintOffWhite", axis="y", bevel=0.02)
    return a.finish()


def item_jump():
    a = Asset("hw_item_jump")
    for z, scale in ((0.04, 1.0), (0.42, 0.86), (0.76, 0.72)):
        chevron = [(-0.56 * scale, z), (0, z + 0.34 * scale), (0.56 * scale, z), (0.56 * scale, z + 0.2), (0, z + 0.54 * scale + 0.06), (-0.56 * scale, z + 0.2)]
        a.prism(chevron, -0.13, 0.13, "HW_ItemPurple", axis="y", bevel=0.055)
        a.prism([(-0.46 * scale, z + 0.14), (0, z + 0.44 * scale), (0.46 * scale, z + 0.14), (0, z + 0.4 * scale + 0.02)], -0.15, 0.15, "HW_PaintOffWhite", axis="y", bevel=0.012)
    return a.finish()


def item_damage():
    a = Asset("hw_item_damage")
    torus(a, 0.46, 0.085, 0.6, "HW_ItemRed")
    torus(a, 0.23, 0.055, 0.6, "HW_PaintOffWhite")
    a.cylinder(0.11, 0.2, (0, 0, 0.6), "HW_ItemRed", sides=20, bevel=0.05, rot=(SIDE, 0, 0))
    for dx, dz in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        a.box((0.34 if dx else 0.13, 0.17, 0.34 if dz else 0.13), (dx * 0.49, 0, 0.6 + dz * 0.49), "HW_ItemRed", bevel=0.045)
    return a.finish()


def item_refresh():
    a = Asset("hw_item_refresh")
    torus(a, 0.45, 0.095, 0.55, "HW_EnergyCyan")
    a.cylinder(0.4, 0.14, (0, 0, 0.55), "HW_PaintOffWhite", sides=32, bevel=0.035, rot=(SIDE, 0, 0))
    for i in range(12):
        t = i / 12 * math.tau
        a.box((0.04, 0.17, 0.04), (math.cos(t) * 0.31, 0, 0.55 + math.sin(t) * 0.31), "HW_PaintSteel", bevel=0.008)
    for end in ((0, 0.82), (0.2, 0.55)):
        a.beam((0, 0, 0.55), (end[0], 0, end[1]), 0.075, 0.2, "HW_PaintCharcoal", normal=(0, 1, 0), bevel=0.025)
    a.cylinder(0.06, 0.2, (0, 0, 0.55), "HW_PaintOrange", sides=12, bevel=0.02, rot=(SIDE, 0, 0))
    a.cylinder(0.12, 0.17, (0, 0, 1.15), "HW_PaintSteel", sides=16, bevel=0.045)
    for x in (-0.38, 0.38):
        a.cylinder(0.07, 0.16, (x, 0, 1.0), "HW_EnergyCyan", sides=12, bevel=0.025, rot=(0, math.copysign(0.7, x), 0))
    return a.finish()


def item_golden():
    """Only a fallback: the game shows the real Trooper helmet in gold."""
    a = Asset("hw_item_golden")
    rows = []
    for z, r in ((0.2, 0.46), (0.42, 0.5), (0.62, 0.45), (0.78, 0.32), (0.86, 0.14), (0.88, 0.001)):
        rows.append([(math.cos(i / 28 * math.tau) * r, math.sin(i / 28 * math.tau) * r, z) for i in range(28)])
    a.surface(rows, "HW_ItemGold", closed=True, caps=(0,))
    a.box((0.7, 0.14, 0.26), (0, -0.44, 0.42), "HW_PaintCharcoal", bevel=0.05)
    torus(a, 0.5, 0.06, 0.22, "HW_ItemGold", upright=False)
    return a.finish()


def item_ammo():
    a = Asset("hw_item_ammo")
    a.box((1.12, 0.62, 0.5), (0, 0, 0.25), "HW_PaintOlive", bevel=0.08)
    a.box((1.18, 0.68, 0.12), (0, 0, 0.52), "HW_PaintCharcoal", bevel=0.045)
    a.box((1.16, 0.66, 0.1), (0, 0, 0.2), "HW_PaintOrange", bevel=0.035)
    for x in (-0.5, 0.5):
        a.box((0.14, 0.7, 0.56), (x, 0, 0.28), "HW_PaintCharcoal", bevel=0.05)
    for x in (-0.28, 0.0, 0.28):
        a.cylinder(0.1, 0.34, (x, 0, 0.74), "HW_ItemGold", sides=16, bevel=0.025)
        a.cylinder(0.1, 0.2, (x, 0, 1.0), "HW_PaintOrange", sides=16, radius_top=0.012, bevel=0.012)
        a.cylinder(0.115, 0.06, (x, 0, 0.6), "HW_PaintSteel", sides=16, bevel=0.015)
    for y in (-0.345, 0.345):
        a.box((0.4, 0.04, 0.17), (0, y, 0.36), "HW_PaintOffWhite", bevel=0.012)
    return a.finish()


def item_armor():
    a = Asset("hw_item_armor")
    vest = [(-0.4, 0.0), (0.4, 0.0), (0.46, 0.55), (0.62, 0.72), (0.44, 1.04), (0.2, 1.02), (0.11, 0.78), (-0.11, 0.78), (-0.2, 1.02), (-0.44, 1.04), (-0.62, 0.72), (-0.46, 0.55)]
    a.prism(vest, -0.17, 0.17, "HW_PaintCharcoal", axis="y", bevel=0.075)
    for y in (-0.19, 0.19):
        a.prism([(-0.32, 0.36), (0, 0.28), (0.32, 0.36), (0.34, 0.64), (0, 0.72), (-0.34, 0.64)], y - 0.05, y + 0.05, "HW_PaintSteel", axis="y", bevel=0.045)
        for x in (-0.25, 0.0, 0.25):
            a.box((0.2, 0.1, 0.19), (x, y * 1.06, 0.16), "HW_PaintOlive", bevel=0.045)
        a.box((0.2, 0.06, 0.08), (0, y * 1.3, 0.52), "HW_ItemBlue", bevel=0.02)
    for x in (-0.31, 0.31):
        a.box((0.2, 0.42, 0.13), (x, 0, 1.01), "HW_PaintOrange", bevel=0.05)
    return a.finish()


def station(kind, glow):
    a = Asset(f"hw_station_{kind}")
    a.box((2.4, 2.4, 0.2), (0, 0, 0.1), "HW_WallLight", bevel=0.09)
    for s in (-1.02, 1.02):
        a.box((2.3, 0.28, 0.14), (0, s, 0.25), "HW_PaintSteel", bevel=0.05)
        a.box((0.28, 1.76, 0.14), (s, 0, 0.25), "HW_PaintSteel", bevel=0.05)
        for t in (-1.02, 1.02):
            bolt(a, (s, t, 0.335), "z", 0.08)
    a.box((1.76, 1.76, 0.04), (0, 0, 0.21), glow)
    if kind == "healing":
        a.box((1.1, 0.36, 0.03), (0, 0, 0.245), "HW_PaintOffWhite")
        a.box((0.36, 1.1, 0.03), (0, 0, 0.247), "HW_PaintOffWhite")
    else:
        for x in (-0.45, 0, 0.45):
            a.prism([(x - 0.14, -0.55), (x + 0.14, -0.55), (x + 0.14, 0.25), (x, 0.58), (x - 0.14, 0.25)], 0.23, 0.25, "HW_PaintOffWhite", axis="z")
    return a.finish()


def barrel_explosive():
    a = Asset("hw_barrel_explosive")
    a.cylinder(0.55, 1.64, (0, 0, 0.83), "HW_PaintRed", sides=16, bevel=0.05)
    for z in (0.07, 0.5, 1.16, 1.6):
        a.cylinder(0.6, 0.11, (0, 0, z), "HW_PaintRed", sides=16, bevel=0.03)
    a.cylinder(0.565, 0.46, (0, 0, 0.83), "HW_PaintOffWhite", sides=16)
    flame = [(-0.17, 0.66), (0.0, 0.62), (0.18, 0.68), (0.2, 0.86), (0.08, 0.82), (0.05, 1.05), (-0.08, 0.9), (-0.2, 0.84)]
    for y in (-0.58, 0.58):
        a.prism(flame, y - 0.015, y + 0.015, "HW_ItemRed", axis="y")
    a.cylinder(0.42, 0.03, (0, 0, 1.665), "HW_DarkMetal", sides=16)
    a.cylinder(0.09, 0.04, (0.2, 0.05, 1.68), "HW_PaintYellow", sides=8)
    return a.finish()


def bounce_pad():
    a = Asset("hw_bounce_pad")
    a.box((2.0, 2.0, 0.14), (0, 0, 0.07), "HW_WallLight", bevel=0.05)
    for z, r in ((0.22, 0.66), (0.34, 0.6), (0.46, 0.66)):
        for i in range(16):
            t0, t1 = i / 16 * math.tau, (i + 1) / 16 * math.tau
            a.beam((math.cos(t0) * r, math.sin(t0) * r, z + i * 0.004), (math.cos(t1) * r, math.sin(t1) * r, z + (i + 1) * 0.004),
                   0.09, 0.09, "HW_PaintSteel", normal=(0, 0, 1))
    a.box((1.5, 1.5, 0.12), (0, 0, 0.6), "HW_PaintOrange", bevel=0.05)
    a.cylinder(0.42, 0.03, (0, 0, 0.675), "HW_EnergyOrange", sides=18)
    for x in (-0.85, 0.85):
        for y in (-0.85, 0.85):
            bolt(a, (x, y, 0.155), "z", 0.07)
    return a.finish()


def zip_post():
    a = Asset("hw_zip_post")
    a.box((0.7, 0.7, 0.3), (0, 0, 0.15), "HW_PaintYellow", bevel=0.08)
    a.box((0.34, 0.34, 2.8), (0, 0, 1.6), "HW_PaintSteel", bevel=0.08)
    a.box((0.5, 0.5, 0.36), (0, 0, 3.02), "HW_PaintYellow", bevel=0.1)
    a.box((0.2, 0.52, 0.12), (0, 0, 2.98), "HW_EnergyOrange", bevel=0.02)
    for z in (0.7, 1.5, 2.3):
        a.box((0.4, 0.4, 0.1), (0, 0, z), "HW_PaintCharcoal", bevel=0.03)
    return a.finish()


BUILDERS = {
    "hw_item_base": item_base,
    "hw_wall_pipes": wall_pipes,
    "hw_wall_vent": wall_vent,
    "hw_warning_sign": warning_sign,
    "hw_cable_spool": cable_spool,
    "hw_workbench": workbench,
    "hw_item_health": item_health,
    "hw_item_shield": item_shield,
    "hw_item_speed": item_speed,
    "hw_item_jump": item_jump,
    "hw_item_damage": item_damage,
    "hw_item_refresh": item_refresh,
    "hw_item_golden": item_golden,
    "hw_item_ammo": item_ammo,
    "hw_item_armor": item_armor,
    "hw_station_healing": lambda: station("healing", "HW_EnergyCyan"),
    "hw_station_ammo": lambda: station("ammo", "HW_ItemYellow"),
    "hw_station_weapon": lambda: station("weapon", "HW_ItemPurple"),
    "hw_barrel_explosive": barrel_explosive,
    "hw_bounce_pad": bounce_pad,
    "hw_zip_post": zip_post,
    "hw_shelf": shelf,
    "hw_cone": cone,
    "hw_sign_a": sign_a,
    "hw_sign_b": sign_b,
    "hw_helipad": helipad,
    "hw_wall_lamp": wall_lamp,
    "hw_gate": gate,
    "hw_pipe_elbow": pipe_elbow,

    "hw_container_closed": container,
    "hw_container_open": container_open,
    "hw_crate_wood": crate_wood,
    "hw_crate_metal": crate_metal,
    "hw_barrier_concrete": barrier,
    "hw_barrel_hazard": barrel_hazard,
    "hw_drum": drum,
    "hw_ibc_tote": ibc_tote,
    "hw_ramp_metal": ramp_metal,
    "hw_stairs": stairs,
    "hw_catwalk": catwalk,
    "hw_railing": railing,
    "hw_wall_industrial": wall,
    "hw_fuel_tank": fuel_tank,
    "hw_floodlight": floodlight,
    "hw_forklift": forklift,
    "hw_tire_stack": tire_stack,
    "hw_pallet_stack": pallet_stack,
    "hw_jump_pad": jump_pad,
    "hw_emblem": emblem,
    "hw_banner": banner,
    "hw_crane_platform": crane_platform,
    "hw_crane": crane,
    **{w["model"]: (lambda spec=w: warehouse(spec)) for w in STRUCTURES["warehouses"]},
}

only = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else globals().get("ONLY", [])
for name, builder in BUILDERS.items():
    if only and name not in only:
        continue
    obj = builder()
    print("ASSET", name, "tris", triangles(obj), "size", [round(v, 3) for v in obj.dimensions])
    export_glb(obj, f"assets/environments/scrapyard/{name}.glb", f"client/public/assets/maps/scrapyard/{name}.glb")
    source = hw_lib.ROOT / f"assets/source/blender/{name}.blend"
    source.parent.mkdir(parents=True, exist_ok=True)
    bpy.data.libraries.write(str(source), {obj}, fake_user=True)
    obj.hide_set(True)
    obj.hide_render = True
print("done")

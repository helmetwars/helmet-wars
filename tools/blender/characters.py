"""Floating helmet characters and their blaster, from the owner's character design sheet (V1).

A character is a helmet with glowing eyes; there is no body. Origin at the helmet's middle,
front -Y. Envelope 1.4 W x 1.3 H, floating about 0.25 m above the ground in game.

Windowless:  Blender -b --factory-startup --python tools/blender/characters.py [-- names]
"""
import importlib
import math
import sys
from pathlib import Path

import bmesh
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
import hw_lib

importlib.reload(hw_lib)
import helmets

importlib.reload(helmets)
import striker_sculpt

importlib.reload(striker_sculpt)
from hw_lib import Asset, export_glb, render, triangles

SIDE = math.pi / 2


def hands(a, p, spots):
    """Two black gloves with rounded fingers, knuckle plates and cuffs in the weapon's colour."""
    black = "HW_PaintCharcoal"
    for x, y, z in spots:
        a.box((0.16, 0.15, 0.13), (x, y, z), "HW_Rubber", bevel=0.05)
        for i in range(3):
            row = y - 0.048 + i * 0.048
            a.cylinder(0.024, 0.1, (x - 0.078, row, z + 0.008), "HW_Rubber", sides=28, bevel=0.018)
            a.cylinder(0.022, 0.07, (x - 0.045, row, z - 0.062), "HW_Rubber", sides=28, bevel=0.016, rot=(0, SIDE, 0))
        a.cylinder(0.028, 0.11, (x + 0.056, y - 0.03, z + 0.072), "HW_Rubber", sides=28, bevel=0.022, rot=(SIDE, 0, 0))
        a.box((0.05, 0.1, 0.035), (x + 0.075, y + 0.01, z + 0.02), black, bevel=0.014)
        a.cylinder(0.07, 0.07, (x + 0.025, y + 0.095, z - 0.028), black, sides=20, bevel=0.024, rot=(SIDE, 0, 0))
        a.cylinder(0.076, 0.026, (x + 0.025, y + 0.088, z - 0.027), p, sides=20, bevel=0.008, rot=(SIDE, 0, 0))


def screws(a, spots, half, radius=0.016):
    """Screw heads on both sides, at (y, z) positions."""
    for y, z in spots:
        for s in (-1, 1):
            a.cylinder(radius, 0.012, (s * (half + 0.004), y, z), "HW_PaintSteel", sides=12, bevel=0.004, rot=(0, SIDE, 0))
            a.box((0.006, radius * 1.1, 0.004), (s * (half + 0.012), y, z), "HW_DarkMetal")


def top_rail(a, y0, y1, z, width=0.06):
    a.box((width, y1 - y0, 0.014), (0, (y0 + y1) / 2, z), "HW_DarkMetal", bevel=0.004)
    steps = int((y1 - y0) / 0.034)
    for i in range(steps):
        a.box((width + 0.016, 0.016, 0.014), (0, y0 + 0.018 + i * 0.034, z + 0.012), "HW_PaintCharcoal", bevel=0.003)


def trigger(a, y=0.02, z=-0.085):
    a.box((0.018, 0.02, 0.065), (0, y + 0.005, z), "HW_PaintOrange", bevel=0.006, rot=(math.radians(18), 0, 0))
    pts = [(0, y - 0.065, -0.062), (0, y - 0.058, -0.115), (0, y - 0.015, -0.132), (0, y + 0.05, -0.118)]
    for p0, p1 in zip(pts, pts[1:]):
        a.beam(p0, p1, 0.022, 0.016, "HW_DarkMetal", normal=(1, 0, 0), bevel=0.004)


def vents(a, y0, count, z, half, step=0.04, mat="HW_PaintCharcoal"):
    for i in range(count):
        for s in (-1, 1):
            a.box((0.012, 0.018, 0.058), (s * half, y0 + i * step, z), mat, bevel=0.006, rot=(math.radians(24), 0, 0))


def port(a, y, z, half, accent="HW_PaintSteel"):
    """Ejection port and charging handle on the right side."""
    a.box((0.012, 0.12, 0.05), (-(half + 0.002), y, z), "HW_PaintCharcoal", bevel=0.005)
    a.box((0.01, 0.1, 0.018), (-(half + 0.008), y, z + 0.004), accent, bevel=0.003)
    a.cylinder(0.015, 0.06, (-(half + 0.035), y + 0.1, z + 0.02), accent, sides=28, bevel=0.005, rot=(0, SIDE, 0))
    a.cylinder(0.024, 0.026, (-(half + 0.065), y + 0.1, z + 0.02), "HW_PaintCharcoal", sides=16, bevel=0.008, rot=(0, SIDE, 0))


def machined(name):
    """Starts a rounded weapon or grenade."""
    hw_lib.SHARP = False
    return Asset(name)


def finished(a):
    result = a.finish()
    hw_lib.SHARP = False
    return result


# ---------- Weapons, after the owner's armory picture. Muzzle toward -Y; sizes in model units. ----------
ORANGE, WHITE, DARK, BLACK, STEEL = "HW_PaintTint", "HW_PaintOffWhite", "HW_DarkMetal", "HW_PaintCharcoal", "HW_PaintSteel"


def slab(a, outline, half, mat, bevel=0.012):
    """A flat part cut from a side outline of (y, z) points."""
    a.prism(outline, -half, half, mat, axis="x", bevel=bevel)


def rod(a, radius, front, back, z, mat, sides=24, bevel=0.0):
    a.cylinder(radius, back - front, (0, (front + back) / 2, z), mat, sides=sides, bevel=bevel, rot=(SIDE, 0, 0))


def block(a, y, z, length, height, half, mat, bevel=0.008, tilt=0.0):
    a.box((half * 2, length, height), (0, y, z), mat, bevel=bevel, rot=(math.radians(tilt), 0, 0))


def pistol_grip(a, mat=BLACK, cap=ORANGE):
    slab(a, [(0.15, -0.055), (0.065, -0.055), (0.115, -0.235), (0.2, -0.215)], 0.042, mat, 0.018)
    slab(a, [(0.108, -0.232), (0.204, -0.21), (0.214, -0.245), (0.12, -0.268)], 0.048, cap)


def frame_stock(a, frame, plate, reach, start=0.2, top=0.05):
    """An open stock: a cheek bar, a lower brace and a butt plate, with daylight between."""
    slab(a, [(start, top), (reach, top + 0.025), (reach, top - 0.03), (start, top - 0.045)], 0.045, frame)
    slab(a, [(start, -0.04), (start + 0.06, -0.025), (reach, -0.115), (reach, -0.17), (reach - 0.07, -0.165)], 0.038, frame)
    slab(a, [(reach - 0.015, top + 0.045), (reach + 0.05, top + 0.04), (reach + 0.065, -0.17), (reach, -0.19), (reach - 0.025, -0.16)], 0.055, plate, 0.016)
    block(a, reach + 0.07, -0.06, 0.018, 0.22, 0.058, BLACK, 0.006, -4)


def magazine(a, y, length, lean, mat=BLACK, base=ORANGE, width=0.1, half=0.04):
    """A box magazine curving toward the muzzle by "lean"."""
    top = -0.05
    mid, low = top - length * 0.55, top - length
    slab(a, [(y + width / 2, top), (y - width / 2, top), (y - width / 2 - lean * 0.35, mid),
             (y - width / 2 - lean, low), (y + width / 2 - lean, low - 0.012), (y + width / 2 - lean * 0.35, mid)], half, mat)
    for step in (0.35, 0.55, 0.75):
        block(a, y - lean * step * step, top - length * step, width * 0.7, 0.012, half + 0.004, DARK, 0.003, -lean * 90)
    block(a, y - lean, low - 0.018, width * 1.15, 0.034, half + 0.008, base)


def muzzle_cap(a, y, z, radius=0.045, length=0.08):
    rod(a, radius, y, y + length, z, BLACK, 20, 0.008)
    for step in (0.025, 0.055):
        rod(a, radius * 1.08, y + step, y + step + 0.01, z, DARK, 20)
    rod(a, radius * 0.45, y - 0.006, y + 0.004, z, "HW_EnergyOrange", 16)


def ribs(a, y0, y1, z, height, half, mat=BLACK, step=0.045):
    y = y0
    while y < y1:
        block(a, y, z, step * 0.4, height, half, mat, 0.004)
        y += step


def blaster(gloves=True):
    """Ripper: carry handle, ribbed orange handguard and a front sight post."""
    a = machined("hw_blaster" if gloves else "hw_blaster_icon")
    slab(a, [(0.2, 0.025), (-0.2, 0.025), (-0.2, -0.04), (-0.17, -0.085), (-0.04, -0.085), (-0.02, -0.055), (0.2, -0.055)], 0.058, WHITE, 0.014)
    slab(a, [(0.22, 0.02), (-0.22, 0.02), (-0.22, 0.08), (-0.18, 0.1), (0.17, 0.1), (0.22, 0.065)], 0.062, ORANGE, 0.014)
    # Carry handle with the rear sight.
    slab(a, [(0.19, 0.095), (0.14, 0.095), (0.12, 0.175), (0.18, 0.175)], 0.03, DARK)
    slab(a, [(-0.03, 0.095), (-0.075, 0.095), (-0.07, 0.175), (-0.02, 0.175)], 0.03, DARK)
    slab(a, [(0.19, 0.155), (-0.075, 0.155), (-0.065, 0.188), (0.18, 0.188)], 0.032, BLACK, 0.008)
    for x in (-0.022, 0.022):
        a.box((0.014, 0.03, 0.03), (x, 0.13, 0.2), BLACK, bevel=0.004)
    # Handguard.
    slab(a, [(-0.22, 0.085), (-0.46, 0.07), (-0.47, 0.0), (-0.45, -0.035), (-0.22, -0.045)], 0.06, ORANGE, 0.022)
    ribs(a, -0.43, -0.25, 0.015, 0.05, 0.064)
    top_rail(a, -0.45, -0.22, 0.088, 0.052)
    block(a, -0.34, -0.05, 0.18, 0.022, 0.042, BLACK)
    rod(a, 0.065, -0.23, -0.205, 0.022, DARK, 24, 0.006)
    # Front sight triangle, barrel and flash hider.
    slab(a, [(-0.465, 0.04), (-0.56, 0.04), (-0.525, 0.19), (-0.5, 0.19)], 0.018, DARK, 0.006)
    a.box((0.014, 0.02, 0.026), (0, -0.512, 0.2), "HW_EnergyOrange", bevel=0.003)
    rod(a, 0.024, -0.68, -0.45, 0.03, DARK)
    muzzle_cap(a, -0.74, 0.03, 0.037)
    magazine(a, -0.115, 0.23, 0.065, BLACK, ORANGE, 0.11)
    pistol_grip(a)
    trigger(a)
    # Buffer tube and adjustable stock.
    rod(a, 0.032, 0.2, 0.4, 0.035, DARK)
    slab(a, [(0.28, 0.075), (0.46, 0.08), (0.47, 0.0), (0.28, 0.0)], 0.052, WHITE, 0.018)
    frame_stock(a, BLACK, ORANGE, 0.47, 0.3, 0.015)
    port(a, 0.04, 0.05, 0.062)
    screws(a, [(0.17, -0.02), (-0.15, -0.045), (-0.18, 0.05), (0.4, 0.04)], 0.062)
    block(a, 0.06, -0.02, 0.1, 0.014, 0.064, "HW_EnergyOrange", 0.003)
    if gloves:
        hands(a, ORANGE, ((0.035, 0.12, -0.15), (-0.045, -0.35, -0.095)))
    return finished(a)


def zipper(gloves=True):
    """Zipper: silver receiver, two front tubes, hooded sight and a curved orange magazine."""
    a = machined("hw_zipper" if gloves else "hw_zipper_icon")
    slab(a, [(0.2, 0.09), (-0.3, 0.09), (-0.32, 0.05), (-0.3, 0.01), (0.2, 0.01)], 0.056, WHITE, 0.016)
    slab(a, [(0.2, 0.015), (-0.18, 0.015), (-0.17, -0.06), (0.17, -0.065)], 0.05, DARK)
    # Handguard with an orange panel.
    slab(a, [(-0.18, 0.025), (-0.43, 0.02), (-0.44, -0.04), (-0.4, -0.065), (-0.18, -0.055)], 0.06, BLACK, 0.022)
    block(a, -0.31, -0.018, 0.19, 0.04, 0.064, ORANGE, 0.012)
    ribs(a, -0.38, -0.23, -0.018, 0.032, 0.066, BLACK, 0.05)
    rod(a, 0.034, -0.47, -0.3, 0.058, WHITE, 24, 0.006)
    rod(a, 0.038, -0.49, -0.455, 0.058, STEEL, 24, 0.004)
    rod(a, 0.022, -0.5, -0.4, 0.012, DARK)
    muzzle_cap(a, -0.57, 0.012, 0.032, 0.075)
    # Front sight hood and rear drum.
    block(a, -0.43, 0.115, 0.035, 0.05, 0.016, DARK)
    a.cylinder(0.036, 0.04, (0, -0.43, 0.165), BLACK, sides=20, bevel=0.008, rot=(SIDE, 0, 0))
    a.cylinder(0.011, 0.046, (0, -0.43, 0.165), "HW_EnergyOrange", sides=12, rot=(SIDE, 0, 0))
    block(a, 0.1, 0.11, 0.07, 0.04, 0.034, DARK)
    for x in (-0.022, 0.022):
        a.box((0.016, 0.034, 0.045), (x, 0.1, 0.148), BLACK, bevel=0.006)
    top_rail(a, -0.22, 0.02, 0.095, 0.04)
    magazine(a, -0.125, 0.27, 0.11, ORANGE, BLACK, 0.085, 0.032)
    block(a, -0.125, -0.07, 0.115, 0.045, 0.046, BLACK)
    pistol_grip(a)
    trigger(a)
    rod(a, 0.014, 0.2, 0.34, 0.06, STEEL)
    frame_stock(a, BLACK, DARK, 0.4, 0.2, 0.06)
    block(a, 0.455, -0.05, 0.02, 0.1, 0.06, ORANGE)
    port(a, -0.04, 0.055, 0.056)
    screws(a, [(0.17, 0.04), (-0.27, 0.05), (0.14, -0.03), (-0.1, -0.025)], 0.056)
    block(a, -0.02, 0.03, 0.24, 0.012, 0.059, BLACK, 0.003)
    if gloves:
        hands(a, ORANGE, ((0.035, 0.12, -0.15), (-0.05, -0.32, -0.095)))
    return finished(a)


def boomstick(gloves=True):
    """Boomstick: long barrel over a magazine tube, a big ribbed orange pump and an orange stock."""
    a = machined("hw_boomstick" if gloves else "hw_boomstick_icon")
    slab(a, [(0.2, 0.065), (0.1, 0.105), (-0.17, 0.105), (-0.2, 0.07), (-0.19, -0.05), (0.18, -0.06)], 0.064, DARK, 0.018)
    rod(a, 0.036, -0.76, -0.17, 0.05, BLACK)
    rod(a, 0.03, -0.69, -0.17, -0.022, DARK)
    muzzle_cap(a, -0.8, 0.05, 0.043, 0.06)
    rod(a, 0.037, -0.71, -0.68, -0.022, BLACK, 20, 0.006)
    block(a, -0.66, 0.012, 0.04, 0.1, 0.046, DARK, 0.012)
    # Pump.
    slab(a, [(-0.23, 0.028), (-0.55, 0.028), (-0.565, -0.02), (-0.53, -0.075), (-0.25, -0.075)], 0.062, ORANGE, 0.024)
    ribs(a, -0.515, -0.27, -0.025, 0.072, 0.067, "HW_PaintTint", 0.042)
    for y in (-0.5, -0.44, -0.38, -0.32):
        block(a, y, -0.025, 0.012, 0.08, 0.0665, BLACK, 0.003)
    # Heat shield and sights.
    block(a, -0.34, 0.09, 0.32, 0.016, 0.03, DARK, 0.005)
    ribs(a, -0.48, -0.2, 0.092, 0.024, 0.036, BLACK, 0.05)
    a.box((0.014, 0.022, 0.05), (0, -0.7, 0.103), BLACK, bevel=0.004)
    a.box((0.014, 0.018, 0.016), (0, -0.7, 0.128), "HW_EnergyOrange", bevel=0.003)
    for x in (-0.024, 0.024):
        a.box((0.014, 0.04, 0.036), (x, 0.08, 0.12), BLACK, bevel=0.004)
    pistol_grip(a, BLACK, DARK)
    trigger(a)
    slab(a, [(0.18, 0.065), (0.52, 0.035), (0.545, -0.15), (0.48, -0.17), (0.43, -0.075), (0.3, -0.045), (0.18, -0.045)], 0.046, ORANGE, 0.022)
    block(a, 0.38, -0.015, 0.11, 0.035, 0.05, BLACK, 0.012, -8)
    block(a, 0.545, -0.065, 0.03, 0.2, 0.052, BLACK, 0.01, 6)
    # Spare shells on the receiver.
    for i in range(3):
        a.cylinder(0.019, 0.09, (-0.074, -0.1 + i * 0.055, 0.015), "HW_PaintRed", sides=12)
        a.cylinder(0.021, 0.022, (-0.074, -0.1 + i * 0.055, -0.035), "HW_PaintYellow", sides=12)
    port(a, 0.1, 0.05, 0.064)
    screws(a, [(0.16, 0.03), (-0.16, -0.025), (0.14, -0.03), (-0.16, 0.07)], 0.064)
    if gloves:
        hands(a, ORANGE, ((0.035, 0.12, -0.15), (-0.045, -0.4, -0.115)))
    return finished(a)


def longshot(gloves=True):
    """Longshot: thumbhole orange stock, long dark barrel and a large scope."""
    a = machined("hw_longshot" if gloves else "hw_longshot_icon")
    slab(a, [(0.19, 0.07), (-0.22, 0.07), (-0.24, 0.02), (-0.22, -0.05), (0.16, -0.06)], 0.054, WHITE, 0.016)
    slab(a, [(-0.22, 0.055), (-0.55, 0.045), (-0.56, 0.0), (-0.5, -0.045), (-0.22, -0.05)], 0.058, ORANGE, 0.02)
    vents(a, -0.45, 4, 0.0, 0.058, 0.055)
    block(a, -0.1, -0.052, 0.34, 0.02, 0.056, DARK)
    rod(a, 0.032, -0.72, -0.5, 0.035, DARK)
    rod(a, 0.025, -1.02, -0.7, 0.035, BLACK)
    for y in (-0.58, -0.72):
        rod(a, 0.038, y, y + 0.025, 0.035, STEEL, 24, 0.004)
    muzzle_cap(a, -1.1, 0.035, 0.044, 0.11)
    # Scope with two rings, turrets and a lit lens.
    for y in (-0.13, 0.08):
        block(a, y, 0.11, 0.04, 0.09, 0.018, DARK)
        rod(a, 0.05, y - 0.014, y + 0.014, 0.2, STEEL, 28, 0.004)
    rod(a, 0.042, -0.2, 0.17, 0.2, BLACK, 28)
    a.cylinder(0.072, 0.11, (0, -0.235, 0.2), BLACK, sides=28, radius_top=0.05, rot=(SIDE, 0, math.pi))
    rod(a, 0.07, -0.31, -0.26, 0.2, BLACK, 28, 0.01)
    rod(a, 0.056, -0.318, -0.308, 0.2, "HW_EnergyOrange", 28)
    rod(a, 0.058, 0.14, 0.23, 0.2, BLACK, 28, 0.012)
    rod(a, 0.042, 0.228, 0.236, 0.2, "HW_EnergyCyan", 24)
    a.cylinder(0.024, 0.045, (0, -0.02, 0.255), DARK, sides=14, bevel=0.006)
    a.cylinder(0.022, 0.045, (0.055, -0.02, 0.2), DARK, sides=14, bevel=0.006, rot=(0, SIDE, 0))
    magazine(a, -0.09, 0.13, 0.015, BLACK, ORANGE, 0.12)
    # Thumbhole stock: a comb, a grip and a lower brace.
    slab(a, [(0.16, 0.055), (0.3, 0.025), (0.56, 0.055), (0.56, -0.015), (0.3, -0.035), (0.16, -0.01)], 0.044, ORANGE, 0.018)
    slab(a, [(0.14, -0.045), (0.065, -0.055), (0.12, -0.21), (0.21, -0.2)], 0.042, BLACK, 0.018)
    slab(a, [(0.16, -0.16), (0.2, -0.215), (0.52, -0.17), (0.53, -0.12)], 0.036, ORANGE, 0.014)
    slab(a, [(0.5, 0.06), (0.565, 0.06), (0.585, -0.17), (0.51, -0.18)], 0.05, ORANGE, 0.016)
    block(a, 0.59, -0.055, 0.025, 0.23, 0.054, BLACK, 0.008, 5)
    block(a, 0.4, 0.07, 0.17, 0.035, 0.046, BLACK, 0.012)
    trigger(a)
    a.cylinder(0.013, 0.09, (-0.09, 0.1, 0.035), STEEL, sides=10, rot=(0, SIDE, 0))
    a.box((0.04, 0.04, 0.04), (-0.14, 0.1, 0.03), BLACK, bevel=0.012)
    screws(a, [(0.15, 0.03), (-0.2, 0.02), (-0.26, -0.025), (0.53, -0.09)], 0.054)
    if gloves:
        hands(a, ORANGE, ((0.035, 0.12, -0.15), (-0.045, -0.4, -0.095)))
    return finished(a)


def sidekick(gloves=True):
    """Sidekick: a compact pistol with a white slide, orange rear and an orange base plate."""
    a = machined("hw_sidekick" if gloves else "hw_sidekick_icon")
    slab(a, [(0.19, 0.1), (-0.27, 0.1), (-0.3, 0.075), (-0.3, 0.01), (0.19, 0.01)], 0.054, WHITE, 0.016)
    block(a, 0.115, 0.056, 0.15, 0.095, 0.058, ORANGE, 0.014)
    for y in (0.075, 0.105, 0.135, 0.165):
        block(a, y, 0.056, 0.012, 0.075, 0.061, BLACK, 0.003, 14)
    slab(a, [(0.18, 0.015), (-0.28, 0.015), (-0.29, -0.025), (-0.2, -0.05), (0.17, -0.055)], 0.048, DARK)
    ribs(a, -0.27, -0.14, -0.032, 0.018, 0.052, BLACK, 0.036)
    rod(a, 0.027, -0.34, -0.29, 0.055, BLACK, 20, 0.006)
    rod(a, 0.013, -0.347, -0.336, 0.055, "HW_EnergyOrange", 14)
    a.box((0.014, 0.03, 0.026), (0, -0.25, 0.113), BLACK, bevel=0.004)
    a.box((0.014, 0.012, 0.012), (0, -0.25, 0.128), "HW_EnergyOrange", bevel=0.003)
    for x in (-0.024, 0.024):
        a.box((0.018, 0.035, 0.03), (x, 0.16, 0.115), BLACK, bevel=0.004)
    block(a, -0.05, 0.065, 0.12, 0.034, 0.057, BLACK, 0.005)
    slab(a, [(0.19, -0.035), (0.055, -0.05), (0.095, -0.265), (0.23, -0.25)], 0.046, BLACK, 0.022)
    block(a, 0.15, -0.15, 0.065, 0.13, 0.05, DARK, 0.016, 13)
    slab(a, [(0.085, -0.255), (0.235, -0.24), (0.245, -0.285), (0.092, -0.305)], 0.053, ORANGE)
    trigger(a, 0.02, -0.075)
    screws(a, [(-0.22, -0.01), (0.12, -0.02), (0.15, -0.21)], 0.048)
    if gloves:
        hands(a, ORANGE, ((0.04, 0.15, -0.17), (-0.07, 0.07, -0.2)))
    return finished(a)


def tagger(gloves=True):
    """Tagger: a bullpup with a tan body, a long carrying handle and the magazine behind the grip."""
    a = machined("hw_tagger" if gloves else "hw_tagger_icon")
    tan = "HW_PaintTan"
    slab(a, [(0.08, 0.085), (0.5, 0.075), (0.52, -0.14), (0.45, -0.15), (0.34, -0.065), (0.1, -0.06)], 0.062, tan, 0.022)
    block(a, 0.53, -0.035, 0.03, 0.22, 0.064, BLACK, 0.01)
    slab(a, [(0.1, 0.09), (-0.36, 0.09), (-0.38, 0.02), (-0.34, -0.035), (0.1, -0.045)], 0.057, WHITE, 0.018)
    block(a, -0.12, 0.012, 0.3, 0.025, 0.061, tan, 0.006)
    # Handguard.
    slab(a, [(-0.2, 0.0), (-0.47, 0.025), (-0.48, -0.035), (-0.43, -0.07), (-0.21, -0.065)], 0.062, ORANGE, 0.022)
    ribs(a, -0.43, -0.25, -0.025, 0.05, 0.066, BLACK, 0.045)
    rod(a, 0.028, -0.66, -0.36, 0.025, DARK)
    rod(a, 0.04, -0.52, -0.48, 0.025, BLACK, 20, 0.006)
    muzzle_cap(a, -0.72, 0.025, 0.036, 0.08)
    # The long carrying handle.
    slab(a, [(-0.36, 0.085), (-0.29, 0.085), (-0.23, 0.2), (-0.3, 0.2)], 0.026, DARK)
    slab(a, [(0.22, 0.08), (0.15, 0.08), (0.1, 0.2), (0.17, 0.2)], 0.026, DARK)
    slab(a, [(-0.31, 0.19), (0.18, 0.19), (0.16, 0.228), (-0.28, 0.228)], 0.03, BLACK, 0.01)
    for x in (-0.02, 0.02):
        a.box((0.012, 0.03, 0.028), (x, 0.13, 0.245), BLACK, bevel=0.004)
    a.box((0.012, 0.022, 0.026), (0, -0.25, 0.242), BLACK, bevel=0.004)
    a.box((0.014, 0.014, 0.012), (0, -0.25, 0.255), "HW_EnergyOrange", bevel=0.003)
    magazine(a, 0.26, 0.2, 0.03, BLACK, DARK, 0.1)
    slab(a, [(0.13, -0.045), (0.05, -0.045), (0.09, -0.215), (0.17, -0.2)], 0.042, WHITE, 0.018)
    slab(a, [(0.07, -0.045), (-0.1, -0.05), (-0.04, -0.2), (-0.005, -0.19), (-0.045, -0.085), (0.07, -0.08)], 0.016, DARK, 0.006)
    trigger(a, 0.02, -0.075)
    port(a, 0.3, 0.03, 0.062)
    screws(a, [(0.45, 0.04), (0.14, 0.04), (-0.31, 0.055), (0.47, -0.11)], 0.062)
    if gloves:
        hands(a, ORANGE, ((0.035, 0.1, -0.15), (-0.045, -0.37, -0.11)))
    return finished(a)


def stinger(gloves=True):
    """Stinger: a boxy dark receiver, orange rail and front, a long magazine and an open orange stock."""
    a = machined("hw_stinger" if gloves else "hw_stinger_icon")
    slab(a, [(0.2, 0.095), (-0.3, 0.095), (-0.34, 0.06), (-0.33, -0.04), (0.18, -0.055)], 0.058, DARK, 0.016)
    block(a, -0.265, 0.02, 0.15, 0.075, 0.063, ORANGE, 0.014)
    vents(a, -0.31, 3, 0.022, 0.062, 0.045)
    block(a, -0.1, 0.104, 0.34, 0.022, 0.036, ORANGE, 0.006)
    top_rail(a, -0.27, 0.07, 0.118, 0.04)
    rod(a, 0.036, -0.46, -0.32, 0.035, BLACK, 24, 0.006)
    muzzle_cap(a, -0.54, 0.035, 0.034, 0.085)
    block(a, -0.29, 0.14, 0.03, 0.04, 0.02, ORANGE)
    a.box((0.014, 0.02, 0.035), (0, -0.29, 0.158), BLACK, bevel=0.004)
    block(a, 0.12, 0.125, 0.05, 0.035, 0.032, BLACK)
    for x in (-0.022, 0.022):
        a.box((0.016, 0.034, 0.032), (x, 0.12, 0.158), BLACK, bevel=0.004)
    magazine(a, -0.12, 0.29, 0.085, ORANGE, BLACK, 0.095, 0.034)
    block(a, -0.12, -0.075, 0.13, 0.05, 0.048, BLACK)
    slab(a, [(-0.2, -0.045), (-0.3, -0.04), (-0.31, -0.115), (-0.26, -0.12)], 0.036, BLACK, 0.012)
    pistol_grip(a)
    trigger(a)
    block(a, 0.215, 0.02, 0.05, 0.12, 0.05, BLACK)
    frame_stock(a, ORANGE, ORANGE, 0.43, 0.22, 0.055)
    port(a, -0.02, 0.045, 0.058)
    screws(a, [(0.16, 0.04), (-0.17, 0.06), (0.14, -0.025), (-0.2, -0.02)], 0.058)
    if gloves:
        hands(a, ORANGE, ((0.035, 0.12, -0.15), (-0.045, -0.3, -0.105)))
    return finished(a)


def hauler(gloves=True):
    """Hauler: a drum-fed machine gun with a long orange handguard and a heavy barrel."""
    a = machined("hw_hauler" if gloves else "hw_hauler_icon")
    slab(a, [(0.22, 0.09), (-0.22, 0.09), (-0.24, 0.04), (-0.22, -0.055), (0.2, -0.06)], 0.062, DARK, 0.016)
    slab(a, [(0.08, 0.085), (-0.18, 0.085), (-0.16, 0.12), (0.05, 0.12)], 0.05, BLACK)
    slab(a, [(-0.22, 0.07), (-0.54, 0.055), (-0.55, 0.005), (-0.5, -0.025), (-0.22, -0.035)], 0.058, ORANGE, 0.02)
    ribs(a, -0.49, -0.26, 0.018, 0.045, 0.062, BLACK, 0.055)
    block(a, -0.38, 0.082, 0.28, 0.018, 0.03, DARK, 0.005)
    rod(a, 0.027, -0.8, -0.52, 0.03, BLACK)
    rod(a, 0.014, -0.7, -0.52, -0.015, DARK)
    muzzle_cap(a, -0.86, 0.03, 0.04, 0.09)
    slab(a, [(-0.62, 0.04), (-0.7, 0.04), (-0.675, 0.155), (-0.65, 0.155)], 0.017, DARK, 0.006)
    a.box((0.014, 0.018, 0.024), (0, -0.662, 0.166), "HW_EnergyOrange", bevel=0.003)
    block(a, 0.1, 0.13, 0.06, 0.04, 0.032, DARK)
    for x in (-0.022, 0.022):
        a.box((0.016, 0.034, 0.034), (x, 0.1, 0.163), BLACK, bevel=0.004)
    # The drum.
    a.cylinder(0.125, 0.14, (0, -0.11, -0.185), DARK, sides=32, bevel=0.022, rot=(0, SIDE, 0))
    for r, half, mat in ((0.09, 0.076, BLACK), (0.045, 0.082, STEEL)):
        a.cylinder(r, half * 2, (0, -0.11, -0.185), mat, sides=28, bevel=0.008, rot=(0, SIDE, 0))
    block(a, -0.11, -0.065, 0.1, 0.07, 0.045, BLACK)
    pistol_grip(a, ORANGE, BLACK)
    trigger(a)
    frame_stock(a, BLACK, ORANGE, 0.48, 0.2, 0.06)
    block(a, 0.35, 0.07, 0.17, 0.03, 0.05, ORANGE, 0.01)
    port(a, 0.04, 0.045, 0.062)
    screws(a, [(0.18, 0.04), (-0.19, 0.05), (0.17, -0.03), (-0.5, 0.03)], 0.062)
    if gloves:
        hands(a, ORANGE, ((0.035, 0.12, -0.15), (-0.045, -0.42, -0.085)))
    return finished(a)


def eagle(gloves=True):
    """Eagle: a tan marksman rifle with a slim scope, folded bipod and a slotted muzzle brake."""
    a = machined("hw_eagle" if gloves else "hw_eagle_icon")
    tan = "HW_PaintTan"
    slab(a, [(0.2, 0.085), (-0.22, 0.085), (-0.24, 0.03), (-0.2, -0.05), (0.18, -0.06)], 0.056, tan, 0.016)
    block(a, -0.02, 0.012, 0.34, 0.03, 0.06, ORANGE, 0.006)
    slab(a, [(-0.22, 0.07), (-0.52, 0.062), (-0.53, 0.0), (-0.48, -0.035), (-0.22, -0.04)], 0.052, WHITE, 0.018)
    vents(a, -0.47, 5, 0.018, 0.052, 0.045)
    rod(a, 0.024, -0.84, -0.5, 0.03, BLACK)
    block(a, -0.87, 0.03, 0.1, 0.068, 0.036, DARK, 0.012)
    for y in (-0.895, -0.865):
        block(a, y, 0.03, 0.012, 0.045, 0.039, "HW_EnergyOrange", 0.002)
    # Folded bipod under the front.
    for x in (-0.035, 0.035):
        a.beam((x, -0.5, -0.045), (x, -0.27, -0.075), 0.022, 0.022, DARK, normal=(1, 0, 0), bevel=0.006)
    # Slim scope on two mounts.
    for y in (-0.12, 0.06):
        block(a, y, 0.12, 0.035, 0.075, 0.016, DARK)
    rod(a, 0.032, -0.22, 0.16, 0.18, BLACK, 28)
    rod(a, 0.05, -0.28, -0.2, 0.18, BLACK, 28, 0.012)
    rod(a, 0.038, -0.286, -0.276, 0.18, "HW_EnergyCyan", 24)
    rod(a, 0.043, 0.13, 0.2, 0.18, ORANGE, 28, 0.01)
    rod(a, 0.03, 0.198, 0.206, 0.18, "HW_EnergyCyan", 24)
    a.cylinder(0.02, 0.04, (0, -0.03, 0.222), DARK, sides=14, bevel=0.005)
    magazine(a, -0.1, 0.19, 0.035, BLACK, ORANGE, 0.1)
    pistol_grip(a, BLACK, ORANGE)
    trigger(a)
    rod(a, 0.028, 0.2, 0.34, 0.035, DARK)
    frame_stock(a, tan, ORANGE, 0.48, 0.28, 0.06)
    block(a, 0.37, 0.09, 0.15, 0.03, 0.046, BLACK, 0.01)
    port(a, 0.08, 0.045, 0.056)
    screws(a, [(0.16, 0.045), (-0.18, 0.05), (0.15, -0.03), (-0.3, -0.018)], 0.056)
    if gloves:
        hands(a, ORANGE, ((0.035, 0.12, -0.15), (-0.045, -0.38, -0.09)))
    return finished(a)


def whisper(gloves=True):
    """Whisper: a compact dark SMG with a fat suppressor, a red-dot sight and a wire stock."""
    a = machined("hw_whisper" if gloves else "hw_whisper_icon")
    slab(a, [(0.2, 0.095), (-0.28, 0.095), (-0.31, 0.055), (-0.28, -0.045), (0.18, -0.06)], 0.055, BLACK, 0.018)
    block(a, -0.07, 0.02, 0.32, 0.045, 0.059, WHITE, 0.01)
    block(a, 0.12, 0.02, 0.05, 0.1, 0.061, ORANGE, 0.012)
    # The suppressor.
    rod(a, 0.028, -0.36, -0.28, 0.035, STEEL)
    rod(a, 0.052, -0.71, -0.35, 0.035, DARK, 28, 0.014)
    for y in (-0.66, -0.4):
        rod(a, 0.056, y, y + 0.022, 0.035, ORANGE, 28, 0.004)
    rod(a, 0.02, -0.718, -0.706, 0.035, BLACK, 16)
    # Red dot: a base, an open frame, glass and the dot.
    block(a, -0.05, 0.112, 0.15, 0.03, 0.036, DARK, 0.006)
    for x in (-0.038, 0.038):
        a.box((0.012, 0.045, 0.085), (x, -0.08, 0.168), BLACK, bevel=0.004)
    a.box((0.088, 0.045, 0.014), (0, -0.08, 0.214), BLACK, bevel=0.005)
    a.box((0.016, 0.006, 0.016), (0, -0.095, 0.17), "HW_EnergyOrange", bevel=0.003)
    magazine(a, -0.12, 0.2, 0.02, ORANGE, BLACK, 0.075, 0.03)
    # Angled foregrip.
    slab(a, [(-0.2, -0.045), (-0.3, -0.045), (-0.27, -0.125), (-0.22, -0.12)], 0.034, DARK, 0.012)
    pistol_grip(a)
    trigger(a)
    for z in (0.075, -0.025):
        rod(a, 0.01, 0.19, 0.42, z, STEEL)
    block(a, 0.43, 0.025, 0.03, 0.15, 0.052, BLACK, 0.01)
    port(a, 0.03, 0.062, 0.055)
    screws(a, [(0.17, 0.06), (-0.25, 0.06), (0.15, -0.03), (-0.2, -0.02)], 0.055)
    if gloves:
        hands(a, ORANGE, ((0.035, 0.12, -0.15), (-0.045, -0.27, -0.11)))
    return finished(a)


def thumper(gloves=True):
    """Thumper: a short, thick automatic shotgun fed by a big round drum."""
    a = machined("hw_thumper" if gloves else "hw_thumper_icon")
    slab(a, [(0.2, 0.105), (-0.24, 0.105), (-0.28, 0.07), (-0.26, -0.055), (0.18, -0.065)], 0.066, ORANGE, 0.02)
    block(a, -0.03, 0.025, 0.3, 0.05, 0.07, BLACK, 0.01)
    rod(a, 0.052, -0.56, -0.25, 0.04, DARK, 28, 0.008)
    for y in (-0.5, -0.43, -0.36):
        rod(a, 0.058, y, y + 0.025, 0.04, STEEL, 28, 0.005)
    muzzle_cap(a, -0.63, 0.04, 0.06, 0.08)
    top_rail(a, -0.24, 0.12, 0.11, 0.045)
    block(a, -0.22, 0.14, 0.035, 0.05, 0.022, BLACK)
    a.box((0.016, 0.014, 0.018), (0, -0.22, 0.165), "HW_EnergyOrange", bevel=0.003)
    for x in (-0.026, 0.026):
        a.box((0.018, 0.04, 0.04), (x, 0.1, 0.15), BLACK, bevel=0.004)
    # Drum, face on from the side.
    a.cylinder(0.12, 0.15, (0, -0.13, -0.18), DARK, sides=32, bevel=0.024, rot=(0, SIDE, 0))
    a.cylinder(0.095, 0.162, (0, -0.13, -0.18), ORANGE, sides=28, bevel=0.01, rot=(0, SIDE, 0))
    a.cylinder(0.04, 0.176, (0, -0.13, -0.18), BLACK, sides=20, bevel=0.008, rot=(0, SIDE, 0))
    block(a, -0.13, -0.07, 0.1, 0.05, 0.05, BLACK)
    # Forward grip.
    slab(a, [(-0.31, -0.01), (-0.4, -0.01), (-0.39, -0.15), (-0.33, -0.15)], 0.036, BLACK, 0.016)
    block(a, -0.355, -0.005, 0.11, 0.03, 0.05, DARK, 0.008)
    pistol_grip(a, BLACK, ORANGE)
    trigger(a)
    slab(a, [(0.19, 0.09), (0.5, 0.06), (0.52, -0.13), (0.45, -0.145), (0.36, -0.055), (0.19, -0.045)], 0.05, BLACK, 0.02)
    block(a, 0.53, -0.035, 0.03, 0.21, 0.056, ORANGE, 0.01, 5)
    port(a, 0.08, 0.055, 0.066)
    screws(a, [(0.17, 0.065), (-0.2, 0.07), (0.15, -0.035), (0.43, -0.03)], 0.066)
    if gloves:
        hands(a, ORANGE, ((0.035, 0.12, -0.15), (-0.045, -0.36, -0.1)))
    return finished(a)


def buzzsaw(gloves=True):
    """Buzzsaw: six spinning barrels on a motor housing, with a side ammo box and a top handle."""
    a = machined("hw_buzzsaw" if gloves else "hw_buzzsaw_icon")
    rod(a, 0.105, -0.29, 0.14, 0.0, ORANGE, 28, 0.022)
    rod(a, 0.115, -0.27, -0.22, 0.0, DARK, 28, 0.008)
    rod(a, 0.115, 0.04, 0.09, 0.0, DARK, 28, 0.008)
    rod(a, 0.08, 0.13, 0.24, 0.0, BLACK, 24, 0.02)
    # The barrel cluster, everything in front of the housing.
    for i in range(6):
        t = i / 6 * math.tau
        x, z = math.cos(t) * 0.058, math.sin(t) * 0.058
        a.cylinder(0.019, 0.52, (x, -0.55, z), DARK if i % 2 else STEEL, sides=14, bevel=0.003, rot=(SIDE, 0, 0))
        a.cylinder(0.012, 0.012, (x, -0.812, z), "HW_EnergyOrange", sides=10, rot=(SIDE, 0, 0))
    for y in (-0.76, -0.56, -0.36):
        rod(a, 0.088, y, y + 0.03, 0.0, BLACK, 24, 0.006)
    rod(a, 0.02, -0.82, -0.3, 0.0, BLACK)
    # Carry handle on top.
    for y in (-0.2, 0.06):
        block(a, y, 0.135, 0.035, 0.08, 0.018, DARK)
    block(a, -0.07, 0.18, 0.31, 0.035, 0.026, BLACK, 0.012)
    a.box((0.014, 0.02, 0.03), (0, -0.2, 0.212), "HW_EnergyOrange", bevel=0.003)
    # Ammo box and feed.
    a.box((0.13, 0.2, 0.15), (-0.12, -0.05, -0.13), "HW_PaintOlive", bevel=0.02)
    a.box((0.14, 0.17, 0.025), (-0.12, -0.05, -0.09), "HW_PaintYellow", bevel=0.004)
    for i in range(4):
        a.cylinder(0.012, 0.06, (-0.105, -0.05, -0.04 + i * 0.02), "HW_PaintYellow", sides=10, rot=(SIDE, 0, 0))
    pistol_grip(a, BLACK, ORANGE)
    trigger(a)
    slab(a, [(0.14, 0.09), (0.34, 0.075), (0.36, -0.03), (0.3, -0.04), (0.29, 0.035), (0.14, 0.04)], 0.036, BLACK, 0.014)
    screws(a, [(-0.17, 0.04), (-0.02, 0.05), (-0.17, -0.04)], 0.106)
    if gloves:
        hands(a, ORANGE, ((0.035, 0.12, -0.15), (-0.03, -0.1, 0.19)))
    return finished(a)


def cannon(gloves=True):
    """Cannon: a heavy revolver with a six-chamber cylinder, a ribbed barrel and a wooden grip."""
    a = machined("hw_cannon" if gloves else "hw_cannon_icon")
    # Frame around the cylinder, leaving a window for it.
    block(a, -0.02, 0.134, 0.24, 0.028, 0.034, STEEL)
    block(a, -0.02, -0.044, 0.24, 0.028, 0.034, STEEL)
    slab(a, [(0.18, 0.13), (0.075, 0.148), (0.075, -0.056), (0.16, -0.055), (0.19, 0.04)], 0.042, STEEL, 0.014)
    block(a, -0.125, 0.045, 0.036, 0.19, 0.04, STEEL, 0.008)
    # Cylinder.
    rod(a, 0.072, -0.1, 0.06, 0.045, DARK, 36, 0.012)
    for i in range(6):
        t = i / 6 * math.tau
        a.cylinder(0.017, 0.165, (math.cos(t) * 0.047, -0.02, 0.045 + math.sin(t) * 0.047), "HW_PaintYellow", sides=12, rot=(SIDE, 0, 0))
        a.cylinder(0.012, 0.11, (math.cos(t + 0.52) * 0.067, -0.02, 0.045 + math.sin(t + 0.52) * 0.067), BLACK, sides=10, rot=(SIDE, 0, 0))
    # Long barrel with a vented rib and an underlug.
    rod(a, 0.032, -0.44, -0.13, 0.07, STEEL, 28, 0.006)
    block(a, -0.28, 0.115, 0.3, 0.022, 0.016, ORANGE, 0.004)
    block(a, -0.27, 0.025, 0.28, 0.045, 0.026, DARK, 0.012)
    rod(a, 0.015, -0.448, -0.436, 0.07, BLACK, 14)
    a.box((0.012, 0.03, 0.03), (0, -0.41, 0.138), "HW_EnergyOrange", bevel=0.003)
    for x in (-0.022, 0.022):
        a.box((0.016, 0.03, 0.022), (x, 0.13, 0.155), BLACK, bevel=0.003)
    slab(a, [(0.165, 0.13), (0.225, 0.15), (0.235, 0.12), (0.185, 0.09)], 0.016, BLACK, 0.005)
    slab(a, [(0.185, -0.025), (0.07, -0.05), (0.1, -0.25), (0.235, -0.255), (0.25, -0.18)], 0.044, "HW_Wood", 0.024)
    a.cylinder(0.017, 0.098, (0, 0.155, -0.14), "HW_PaintYellow", sides=14, rot=(0, SIDE, 0))
    trigger(a, 0.025, -0.075)
    screws(a, [(0.13, 0.095), (0.12, -0.02), (-0.125, -0.02)], 0.044)
    if gloves:
        hands(a, ORANGE, ((0.04, 0.15, -0.17), (-0.07, 0.07, -0.2)))
    return finished(a)


# ---------- Melee tools, held upright: grip low, head high, edge toward -Y. ----------
def tool_asset(shape, gloves):
    a = machined(f"hw_tool_{shape}" if gloves else f"hw_tool_{shape}_icon")
    wood, steel, dark, accent = "HW_Wood", "HW_PaintSteel", "HW_DarkMetal", "HW_PaintTint"

    def haft(top=0.34, radius=0.032, mat=wood, low=-0.3):
        a.cylinder(radius, top - low, (0, 0, (top + low) / 2), mat, sides=16, bevel=0.008)
        a.cylinder(radius * 1.25, 0.16, (0, 0, low + 0.09), "HW_Rubber", sides=16, bevel=0.01)
        a.cylinder(radius * 1.45, 0.025, (0, 0, low), accent, sides=16, bevel=0.006)

    def plate(outline, half, mat, bevel=0.01):
        a.prism(outline, -half, half, mat, axis="x", bevel=bevel)

    if shape == "wrench":
        haft(0.3, 0.035, steel)
        plate([(0.05, 0.26), (-0.05, 0.26), (-0.14, 0.36), (-0.14, 0.5), (-0.07, 0.52), (-0.06, 0.4), (0.06, 0.4), (0.07, 0.52), (0.14, 0.5), (0.14, 0.36)], 0.036, steel, 0.014)
        a.box((0.08, 0.075, 0.08), (0, 0, 0.1), accent, bevel=0.018)
    elif shape == "pickaxe":
        haft(0.44)
        plate([(0.07, 0.46), (-0.08, 0.47), (-0.26, 0.42), (-0.4, 0.3), (-0.3, 0.47), (-0.12, 0.54), (0.08, 0.53), (0.2, 0.48), (0.18, 0.43)], 0.026, steel)
        a.box((0.09, 0.12, 0.12), (0, 0, 0.47), accent, bevel=0.02)
    elif shape == "hammer":
        haft(0.4)
        a.box((0.15, 0.34, 0.17), (0, -0.02, 0.45), steel, bevel=0.03)
        for y in (-0.19, 0.15):
            a.box((0.17, 0.045, 0.19), (0, y, 0.45), dark, bevel=0.012)
        a.box((0.16, 0.09, 0.18), (0, -0.02, 0.45), accent, bevel=0.012)
    elif shape == "katana":
        haft(-0.04, 0.028, "HW_PaintCharcoal", -0.32)
        for i in range(5):
            a.box((0.064, 0.064, 0.014), (0, 0, -0.26 + i * 0.045), accent, bevel=0.003, rot=(0, math.radians(18), 0))
        a.cylinder(0.085, 0.025, (0, 0, -0.02), "HW_PaintYellow", sides=20, bevel=0.008)
        plate([(0.035, -0.01), (-0.04, -0.01), (-0.075, 0.3), (-0.08, 0.58), (-0.055, 0.74), (0.005, 0.64), (0.03, 0.3)], 0.011, steel, 0.004)
        plate([(-0.032, 0.0), (-0.044, 0.0), (-0.083, 0.34), (-0.084, 0.56), (-0.072, 0.52)], 0.013, "HW_PaintOffWhite", 0.002)
    elif shape == "axe":
        haft(0.46)
        plate([(0.04, 0.5), (-0.1, 0.48), (-0.24, 0.56), (-0.28, 0.4), (-0.24, 0.25), (-0.1, 0.33), (0.04, 0.34)], 0.028, steel)
        plate([(0.03, 0.47), (0.15, 0.45), (0.17, 0.39), (0.03, 0.36)], 0.03, accent)
        a.box((0.085, 0.1, 0.18), (0, 0, 0.42), dark, bevel=0.016)
    elif shape == "bat":
        a.cylinder(0.034, 0.34, (0, 0, -0.13), wood, sides=20, bevel=0.01)
        a.cylinder(0.036, 0.4, (0, 0, 0.23), wood, sides=20, radius_top=0.085)
        a.cylinder(0.085, 0.13, (0, 0, 0.485), wood, sides=20, bevel=0.018)
        a.cylinder(0.05, 0.03, (0, 0, -0.31), accent, sides=20, bevel=0.01)
        a.cylinder(0.042, 0.17, (0, 0, -0.2), "HW_Rubber", sides=20, bevel=0.01)
        for z in (0.34, 0.41):
            a.cylinder(0.083, 0.025, (0, 0, z), accent, sides=20, bevel=0.004)
    elif shape == "shovel":
        haft(0.32)
        a.box((0.075, 0.09, 0.09), (0, 0, 0.32), accent, bevel=0.018)
        plate([(0.1, 0.36), (-0.1, 0.36), (-0.13, 0.46), (-0.09, 0.6), (0.0, 0.67), (0.09, 0.6), (0.13, 0.46)], 0.018, steel, 0.008)
        plate([(0.015, 0.36), (-0.015, 0.36), (-0.012, 0.56), (0.012, 0.56)], 0.03, dark, 0.006)
    else:  # crowbar
        haft(0.38, 0.026, steel)
        for p0, p1 in (((0, 0, 0.37), (0, -0.03, 0.46)), ((0, -0.03, 0.46), (0, -0.1, 0.5)), ((0, -0.1, 0.5), (0, -0.17, 0.47)), ((0, -0.17, 0.47), (0, -0.2, 0.4))):
            a.beam(p0, p1, 0.05, 0.045, steel, normal=(1, 0, 0), bevel=0.012)
        a.box((0.06, 0.06, 0.1), (0, 0, 0.22), accent, bevel=0.014)
    if gloves:
        hands(a, accent, ((0.03, 0.02, -0.17),))
    return finished(a)


def grenade_frag():
    a = machined("hw_grenade_frag")
    a.cylinder(0.14, 0.24, (0, 0, 0), "HW_PaintOlive", sides=28, bevel=0.09)
    for z in (-0.06, 0.04):
        a.cylinder(0.148, 0.018, (0, 0, z), "HW_PaintCharcoal", sides=12)
    a.cylinder(0.065, 0.07, (0, 0, 0.15), "HW_DarkMetal", sides=10, bevel=0.01)
    a.box((0.05, 0.06, 0.22), (0.09, 0, 0.11), "HW_PaintSteel", bevel=0.01, rot=(0, math.radians(24), 0))
    a.cylinder(0.045, 0.012, (-0.07, 0, 0.19), "HW_PaintYellow", sides=24, rot=(SIDE, 0, 0))
    a.cylinder(0.15, 0.022, (0, 0, -0.01), "HW_ItemRed", sides=12)
    return finished(a)


def grenade_impulse():
    a = machined("hw_grenade_impulse")
    a.cylinder(0.17, 0.12, (0, 0, 0), "HW_PaintCharcoal", sides=16, bevel=0.04)
    a.cylinder(0.178, 0.035, (0, 0, 0), "HW_EyeCyan", sides=16)
    for z in (0.085, -0.085):
        a.cylinder(0.1, 0.06, (0, 0, z), "HW_PaintSky", sides=16, bevel=0.025)
        a.cylinder(0.05, 0.03, (0, 0, z * 1.5), "HW_EyeCyan", sides=12, bevel=0.008)
    for i in range(4):
        t = i / 4 * math.tau
        a.box((0.06, 0.06, 0.17), (math.cos(t) * 0.16, math.sin(t) * 0.16, 0), "HW_PaintSteel", bevel=0.016, rot=(0, 0, t))
    return finished(a)


def grenade_smoke():
    a = machined("hw_grenade_smoke")
    a.cylinder(0.105, 0.3, (0, 0, 0), "HW_PaintSteel", sides=28, bevel=0.022)
    a.cylinder(0.11, 0.09, (0, 0, 0.0), "HW_PaintOffWhite", sides=14)
    for z in (-0.13, 0.13):
        a.cylinder(0.115, 0.025, (0, 0, z), "HW_PaintCharcoal", sides=14)
    a.cylinder(0.055, 0.07, (0, 0, 0.18), "HW_DarkMetal", sides=10, bevel=0.01)
    a.box((0.045, 0.055, 0.2), (0.075, 0, 0.14), "HW_PaintCharcoal", bevel=0.01, rot=(0, math.radians(20), 0))
    for i in range(6):
        t = i / 6 * math.tau
        a.cylinder(0.018, 0.012, (math.cos(t) * 0.07, math.sin(t) * 0.07, 0.152), "HW_PaintCharcoal", sides=8)
    return finished(a)


BUILDERS = {
    **helmets.HELMET_BUILDERS,
    "hw_char_striker": striker_sculpt.striker,
    "hw_blaster": blaster,
    "hw_boomstick": boomstick, "hw_longshot": longshot,
    "hw_zipper": zipper, "hw_sidekick": sidekick, "hw_tagger": tagger,
    "hw_stinger": stinger, "hw_hauler": hauler,
    "hw_eagle": eagle, "hw_whisper": whisper, "hw_thumper": thumper, "hw_buzzsaw": buzzsaw, "hw_cannon": cannon,
    **{f"{name}_icon": (lambda build=build: build(gloves=False)) for name, build in (
        ("hw_blaster", blaster), ("hw_boomstick", boomstick), ("hw_longshot", longshot),
        ("hw_zipper", zipper), ("hw_sidekick", sidekick), ("hw_tagger", tagger), ("hw_stinger", stinger), ("hw_hauler", hauler),
        ("hw_eagle", eagle), ("hw_whisper", whisper), ("hw_thumper", thumper), ("hw_buzzsaw", buzzsaw), ("hw_cannon", cannon))},
    "hw_grenade_frag": grenade_frag, "hw_grenade_impulse": grenade_impulse, "hw_grenade_smoke": grenade_smoke,
}

for shape in ("wrench", "pickaxe", "hammer", "katana", "axe", "bat", "shovel", "crowbar"):
    BUILDERS[f"hw_tool_{shape}"] = lambda shape=shape: tool_asset(shape, True)
    BUILDERS[f"hw_tool_{shape}_icon"] = lambda shape=shape: tool_asset(shape, False)

args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
previews = "--previews" in args
only = [x for x in args if x != "--previews"]
for name, builder in BUILDERS.items():
    if only and name not in only:
        continue
    obj = builder()
    print("ASSET", name, "tris", triangles(obj), "size", [round(v, 3) for v in obj.dimensions])
    export_glb(obj, f"assets/characters/helmets/{name}.glb", f"client/public/assets/helmets/{name}.glb")
    source = hw_lib.ROOT / f"assets/source/blender/{name}.blend"
    bpy.data.libraries.write(str(source), {obj}, fake_user=True)
    if previews:
        render([obj], f"assets/previews/{name}.png", size=(420, 420), direction=(0.55, -1, 0.22), floor_z=-0.95)
    obj.hide_set(True)
    obj.hide_render = True
print("done")

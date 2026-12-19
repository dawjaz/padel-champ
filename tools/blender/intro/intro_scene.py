"""PorTres intro v2: night padel court seen through the back glass; a burning ball smashes the glass at the camera,
shards fly past in slow motion (the logo lands over it in post).

Usage: python3 intro_scene.py OUTDIR FIRST LAST [W H SAMPLES]
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import bmesh
from mathutils import Euler, Vector

from common import (area_light, box, emission, key_obj, lin, look_at, new_obj, principled, setup_render, smoothstep, world, ease_out)

OUT = sys.argv[1]
F0, F1 = int(sys.argv[2]), int(sys.argv[3])
W = int(sys.argv[4]) if len(sys.argv) > 4 else 720
H = int(sys.argv[5]) if len(sys.argv) > 5 else 1280
SAMPLES = int(sys.argv[6]) if len(sys.argv) > 6 else 24
LAST = 119
IMPACT = 38
random.seed(11)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = setup_render(W, H, SAMPLES)
sc.frame_start, sc.frame_end = 0, LAST
sc.view_settings.exposure = -0.3
world((0.010, 0.018, 0.045), 1.0)

# ------------------------------------------------------------------ court (floor at z=0, back glass at y=0, net at y=10)
turf = principled("turf", (0.015, 0.09, 0.42), rough=0.95, sheen=0.1)
white = principled("line", (0.92, 0.94, 0.97), rough=0.7)
metal = principled("post", (0.06, 0.07, 0.09), rough=0.35, metal=0.9)
far_glass = principled("farglass", (0.04, 0.06, 0.1), rough=0.05, coat=1.0)
netm = principled("net", (0.05, 0.05, 0.06), rough=0.6)

box("floor", (40, 60, 0.02), (0, 15, -0.01), turf)
box("surround", (80, 80, 0.02), (0, 15, -0.03), principled("dark", (0.02, 0.03, 0.05), rough=0.6))
for (sx, sy, cx, cy) in [(0.05, 20, -5, 10), (0.05, 20, 5, 10), (10, 0.05, 0, 0.02), (10, 0.05, 0, 20)]:
    box("bound", (sx, sy, 0.004), (cx, cy, 0.002), white)
box("service", (10, 0.05, 0.004), (0, 3, 0.002), white)
box("service2", (10, 0.05, 0.004), (0, 17, 0.002), white)
box("centre", (0.05, 14, 0.004), (0, 10, 0.002), white)
box("net", (10, 0.02, 0.88), (0, 10, 0.44), netm)
box("tape", (10, 0.03, 0.06), (0, 10, 0.9), white)
box("farwall", (10, 0.02, 3), (0, 20.02, 1.5), far_glass)
for y in range(0, 21, 2):
    for x in (-5.05, 5.05):
        box("post", (0.08, 0.08, 4.0), (x, y, 2.0), metal)
for x in (-5.05, 5.05):
    box("rail", (0.06, 20, 0.06), (x, 10, 4.0), metal)
    box("sideglass", (0.02, 4, 3), (x, 2, 1.5), far_glass)
    box("sideglass2", (0.02, 4, 3), (x, 18, 1.5), far_glass)

# floodlights: visible lamp heads + the light they throw
lamp = emission("lamp", (1.0, 0.97, 0.9), 60)
for (x, y) in [(-6.2, 1.5), (6.2, 1.5), (-6.2, 10), (6.2, 10), (-6.2, 18.5), (6.2, 18.5)]:
    box("pole", (0.12, 0.12, 8), (x, y, 4), metal)
    h = box("lamphead", (0.9, 0.35, 0.25), (x * 0.95, y, 8.1), lamp)
    h.rotation_euler = (0, math.copysign(0.5, -x), 0)
    area_light("flood", (x * 0.92, y, 7.8), (0, y + (2 if y < 10 else -2), 0), 520, 1.2, (1.0, 0.95, 0.86))
# cool rim light from the far side, so the shards catch an edge
area_light("rim", (0, 26, 5), (0, -2, 1.2), 5000, 6, (0.55, 0.72, 1.0))
# soft fill so the near floor is not black
fillo = area_light("fill", (0, -6, 4), (0, 4, 0), 90, 6, (0.6, 0.7, 1.0))
fillo.visible_glossy = False
fillo.visible_transmission = False

# ------------------------------------------------------------------ the glass panel in front of the camera, pre-fractured
PANEL_X = (-1.6, 1.6)
PANEL_Z = (0.0, 3.0)
IMP = Vector((0.12, 0.0, 1.55))  # impact point on the glass (x, y, z)
glass = principled("glass", (0.88, 0.98, 0.96), rough=0.015, transmission=1.0, ior=1.5)
edge = principled("glassedge", (0.30, 0.75, 0.70), rough=0.1, transmission=0.6, ior=1.5)


def clip(poly, p, q):
    """Keep the part of convex `poly` (list of (x,z)) closer to p than to q."""
    mx, mz = (p[0] + q[0]) / 2, (p[1] + q[1]) / 2
    nx, nz = q[0] - p[0], q[1] - p[1]
    side = lambda v: (v[0] - mx) * nx + (v[1] - mz) * nz
    out = []
    for i in range(len(poly)):
        a, b = poly[i], poly[(i + 1) % len(poly)]
        sa, sb = side(a), side(b)
        if sa <= 0:
            out.append(a)
        if (sa <= 0) != (sb <= 0):
            t = sa / (sa - sb)
            out.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
    return out


seeds = []
for i in range(95):
    r = 2.2 * random.random() ** 1.8
    a = random.uniform(0, math.tau)
    x, z = IMP.x + math.cos(a) * r, IMP.z + math.sin(a) * r
    if PANEL_X[0] < x < PANEL_X[1] and PANEL_Z[0] < z < PANEL_Z[1]:
        seeds.append((x, z))
for i in range(12):
    seeds.append((random.uniform(*PANEL_X), random.uniform(*PANEL_Z)))
rect = [(PANEL_X[0], PANEL_Z[0]), (PANEL_X[1], PANEL_Z[0]), (PANEL_X[1], PANEL_Z[1]), (PANEL_X[0], PANEL_Z[1])]
THICK = 0.012
shards = []
shard_coll = bpy.data.collections.new("Shards")
sc.collection.children.link(shard_coll)
for i, p in enumerate(seeds):
    poly = rect
    for j, q in enumerate(seeds):
        if i != j and poly:
            poly = clip(poly, p, q)
    if len(poly) < 3:
        continue
    cx = sum(v[0] for v in poly) / len(poly)
    cz = sum(v[1] for v in poly) / len(poly)
    gap = 0.0006  # hairline seams
    pts = []
    for (x, z) in poly:
        dx, dz = x - cx, z - cz
        d = math.hypot(dx, dz) or 1
        pts.append((x - dx / d * gap, z - dz / d * gap))
    me = bpy.data.meshes.new(f"shard{i}")
    bm = bmesh.new()
    front = [bm.verts.new((x - cx, -THICK / 2, z - cz)) for x, z in pts]
    back = [bm.verts.new((x - cx, THICK / 2, z - cz)) for x, z in pts]
    bm.faces.new(front)
    bm.faces.new(list(reversed(back)))
    n = len(pts)
    for k in range(n):
        f = bm.faces.new((front[k], front[(k + 1) % n], back[(k + 1) % n], back[k]))
        f.material_index = 1
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    o = new_obj(f"shard{i}", me, glass, shard_coll)
    o.data.materials.append(edge)
    o.location = (cx, 0, cz)
    area = abs(sum(pts[k][0] * pts[(k + 1) % n][1] - pts[(k + 1) % n][0] * pts[k][1] for k in range(n))) / 2
    r = math.hypot(cx - IMP.x, cz - IMP.z)
    rd = Vector((cx - IMP.x, 0, cz - IMP.z))
    rd = rd.normalized() if rd.length > 1e-6 else Vector((0, 0, 1))
    burst = math.exp(-r * 1.4)
    shards.append(dict(o=o, p0=Vector((cx, 0, cz)), r=r,
                       v=rd * (0.6 + 3.2 * burst) * random.uniform(0.7, 1.2) + Vector((random.uniform(-0.3, 0.3), -(0.4 + 3.2 * burst) * random.uniform(0.6, 1.25), 0.6 * burst)),
                       w=Vector([random.uniform(-1, 1) for _ in range(3)]) * (2 + 14 * burst) / (1 + 6 * area),
                       delay=r * 0.03))
print("shards", len(shards), flush=True)
pm = bpy.data.meshes.new("panel")
bm = bmesh.new()
bmesh.ops.create_cube(bm, size=1.0)
for v in bm.verts:
    v.co = Vector((v.co.x * 3.2, v.co.y * THICK, v.co.z * 3.0))
bm.to_mesh(pm)
bm.free()
panel = new_obj("panel", pm, glass)
panel.location = (0, 0, 1.5)
for f in range(0, LAST + 1):
    panel.hide_render = f >= IMPACT
    panel.keyframe_insert("hide_render", frame=f)
    for s_ in shards:
        s_["o"].hide_render = f < IMPACT
        s_["o"].keyframe_insert("hide_render", frame=f)


def tau(f):
    """Shard clock (s) after the impact: real time for 4 frames, then slow motion."""
    if f <= IMPACT:
        return 0.0
    if f <= IMPACT + 4:
        return (f - IMPACT) / 30
    return 4 / 30 + (f - IMPACT - 4) / 30 * 0.11


for s in shards:
    o = s["o"]
    for f in range(0, LAST + 1):
        t = max(0.0, tau(f) - s["delay"])
        o.location = s["p0"] + s["v"] * t + Vector((0, 0, -0.5 * 9.81 * t * t))
        o.rotation_euler = Euler((s["w"].x * t, s["w"].y * t, s["w"].z * t))
        key_obj(o, f)

# ------------------------------------------------------------------ the burning ball
ball_m = principled("ball", (0.80, 0.90, 0.12), rough=0.85, sheen=1.0, emit=(1.0, 0.55, 0.1), emit_strength=0.6)
bme = bpy.data.meshes.new("ball")
bm = bmesh.new()
bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=16, radius=0.034)
bm.to_mesh(me := bme)
bm.free()
for p in bme.polygons:
    p.use_smooth = True
ball = new_obj("ball", bme, ball_m)
START = Vector((4.6, 11.0, 4.6))


def ball_pos(f):
    """Accelerating flight to the impact point, then on through the glass past the camera."""
    if f <= IMPACT:
        u = f / IMPACT
        e = u ** 1.6
        p = START.lerp(IMP, e)
        p.z += math.sin(u * math.pi) * 0.9  # a little arc
        return p
    t = (f - IMPACT) / 30
    vel = (IMP - START).normalized() * 24.0
    return IMP + vel * t


flame = []
for i in range(22):
    k = i / 21
    m = emission(f"fl{i}", (1.0, 0.62 - 0.45 * k, 0.12 - 0.1 * k), 9 * (1 - k) + 1.5, transparent_mix=0.15 + 0.75 * k)
    me = bpy.data.meshes.new(f"fl{i}")
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=8, radius=0.13 * (1 - 0.6 * k))
    bm.to_mesh(me)
    bm.free()
    flame.append((new_obj(f"fl{i}", me, m), k))
bl = bpy.data.lights.new("balllight", "POINT")
bl.energy, bl.color, bl.shadow_soft_size = 0, (1.0, 0.55, 0.2), 0.05
bll = bpy.data.objects.new("balllight", bl)
sc.collection.objects.link(bll)
for f in range(0, LAST + 1):
    p = ball_pos(f)
    gone = f > IMPACT
    ball.location = p if not gone else (0, -40, 0)
    key_obj(ball, f, rot=False)
    for (o, k) in flame:
        q = p - (IMP - START).normalized() * (k * 2.6)
        o.location = q if not gone else (0, -40, 0)
        key_obj(o, f, rot=False)
    bll.location = p
    bl.energy = 0 if (gone or f < 2) else 60 + 900 * (f / IMPACT) ** 3
    key_obj(bll, f, rot=False)
    bl.keyframe_insert("energy", frame=f)

# impact flash light
fl = bpy.data.lights.new("flash", "POINT")
fl.color, fl.shadow_soft_size = (1.0, 0.8, 0.55), 0.2
flo = bpy.data.objects.new("flash", fl)
sc.collection.objects.link(flo)
flo.location = IMP + Vector((0, -0.2, 0))
for f in range(0, LAST + 1):
    d = f - IMPACT
    fl.energy = 0 if d < 0 else 1100 * math.exp(-d / 2.0)
    fl.keyframe_insert("energy", frame=f)

# ------------------------------------------------------------------ camera
cd = bpy.data.cameras.new("cam")
cd.lens = 24
cd.sensor_fit = "VERTICAL"
cd.sensor_height = 36
cam = bpy.data.objects.new("cam", cd)
sc.collection.objects.link(cam)
sc.camera = cam
random.seed(3)
shake = [(random.uniform(-1, 1), random.uniform(-1, 1)) for _ in range(LAST + 1)]
for f in range(0, LAST + 1):
    u = f / LAST
    pre = ease_out(f / IMPACT, 2) if f <= IMPACT else 1
    y = -2.75 + 0.45 * pre - 0.35 * smoothstep(IMPACT, LAST, f)
    z = 1.05 + 0.05 * pre + 0.15 * smoothstep(IMPACT, LAST, f)
    amp = 0.0 if f < IMPACT else 0.035 * math.exp(-(f - IMPACT) / 5)
    cam.location = (shake[f][0] * amp, y, z + shake[f][1] * amp)
    tgt = Vector((0.3 * (1 - pre), 10, 1.75 - 0.15 * smoothstep(IMPACT, LAST, f)))
    look_at(cam, tgt)
    cam.rotation_euler.rotate_axis("Z", 0) if False else None
    rot = cam.rotation_euler.copy()
    rot.rotate_axis("Z", math.radians(-2.0 * (1 - u)))  # slight dutch tilt that settles
    cam.rotation_euler = rot
    key_obj(cam, f)

for o in bpy.data.objects:
    if o.animation_data and o.animation_data.action:
        try:
            for fc in o.animation_data.action.fcurves:
                for kp in fc.keyframe_points:
                    kp.interpolation = "LINEAR"
        except Exception:
            pass

sc.render.filepath = f"{OUT}/f"
for f in range(F0, F1 + 1):
    sc.frame_set(f)
    sc.render.filepath = f"{OUT}/f{f:04d}.png"
    bpy.ops.render.render(write_still=True)
    print("done", f, flush=True)

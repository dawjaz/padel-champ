"""PorTres: city backdrops for the "welcome to <city>" cutscene (Blender 5.3, Cycles). One still per city, 720x1280 JPG.

The view: from the terrace of an outdoor padel venue (court floor in the city's court colour, a glass railing) across the city at
dusk, blue hour or night. Each city has its own skyline and a few landmarks built from simple parts (generic, evocative shapes,
not copies of real buildings). Composition for the game's 360x640 screen: horizon at ~56 % of the height, the landmark rises
between the players' heads (they stand at 36-69 %), the city name sits on the darker floor below.

Run:  blender -b -P portres_cities.py -- --city Paris --out ./cities        (or --all; --res 720x1280 --samples 48 --cpu)
Output: <out>/city_<slug>.jpg  (slug: lower case, spaces to '-'); copy to public/assets/cities/.
"""
import math
import os
import random
import sys

import bpy
import bmesh
from mathutils import Vector

# ------------------------------------------------------------------ cities
# mood: sunset | dusk | night; court: the city's court colour (src/art/hd/courtThemes.ts, `top`); water: a sea, bay or river in
# front of the city; hills; density: generic skyline (0 none .. 1 dense); tall: high-rise share; parts: landmarks (kind, x, args)
CITIES = {
    "Doha": dict(dist=900.0, mood="dusk", court="#3d5ca4", water=True, density=0.5, tall=0.9, palms=True,
                 parts=[("bay_towers", 0, {})]),
    "Malaga": dict(dist=500.0, mood="sunset", court="#6aaaf8", water=True, density=0.45, tall=0.1, palms=True,
                   parts=[("fortress_hill", -260, dict(y=1.3)), ("lighthouse", 300, dict(h=85)), ("dome", 60, dict(r=26, drum=34, y=0.9))]),
    "Rome": dict(dist=680.0, mood="sunset", court="#3d5ca4", water=False, density=0.6, tall=0.0,
                 parts=[("dome", 30, dict(r=58, drum=62)), ("arena_ring", -330, {}), ("bell_tower", 330, dict(h=110))]),
    "Brussels": dict(z=-12.0, dist=520.0, mood="dusk", court="#92a9c6", water=False, density=0.45, tall=0.0,
                     parts=[("guild_houses", 0, dict(y=0.42, n=9)), ("town_hall", 0, dict(y=1.0))]),
    "Sao Paulo": dict(dist=900.0, mood="night", court="#74c492", water=False, density=1.0, tall=1.0,
                      parts=[("skyscraper", 0, dict(h=260, w=46)), ("mast", 200, dict(h=300)), ("mast", -260, dict(h=270))]),
    "Madrid": dict(dist=600.0, mood="sunset", court="#6aaaf8", water=False, density=0.6, tall=0.35,
                   parts=[("palace", 0, dict(w=520)), ("dome", 0, dict(r=42, drum=44, y=0.98)), ("twin_leaning", 430, {})]),
    "Bordeaux": dict(z=-8.0, dist=450.0, mood="dusk", court="#9d8ae0", water=True, density=0.3, tall=0.0,
                     parts=[("palace", 40, dict(w=420, y=0.75)), ("stone_bridge", -330, dict(y=0.5, n=10)), ("spire", 300, dict(h=120, r=10, y=1.25))]),
    "Gdansk": dict(z=-8.0, dist=420.0, mood="dusk", court="#92a9c6", water=True, density=0.25, tall=0.0,
                   parts=[("canal_row", -170, dict(y=0.42, n=7, brick=True)), ("harbour_crane", 230, dict(y=0.42)), ("bell_tower", -60, dict(h=120, brick=True, y=1.15))]),
    "Barcelona": dict(dist=850.0, mood="sunset", court="#62c2c0", water=True, density=0.6, tall=0.25, palms=True,
                      parts=[("spire_cluster", 0, {}), ("hill", -650, dict(r=420, h=80))]),
    "Warsaw": dict(dist=850.0, mood="night", court="#9d8ae0", water=False, density=0.7, tall=0.6,
                   parts=[("stepped_tower", 0, {}), ("skyscraper", 300, dict(h=200, w=40)), ("skyscraper", -300, dict(h=180, w=36))]),
    "Stockholm": dict(dist=550.0, mood="dusk", court="#92a9c6", water=True, density=0.4, tall=0.05,
                      parts=[("crown_tower", 40, {}), ("dome", -330, dict(r=24, drum=40))]),
    "Riyadh": dict(dist=900.0, mood="sunset", court="#3d5ca4", water=False, density=0.6, tall=0.8, palms=True,
                   parts=[("arch_tower", 0, {}), ("skyscraper", 300, dict(h=230, w=40, round=True))]),
    "Paris": dict(dist=900.0, mood="dusk", court="#3d5ca4", water=True, density=0.6, tall=0.0,
                  parts=[("lattice_tower", 0, {}), ("dome", -380, dict(r=30, drum=40))]),
    "Milan": dict(dist=480.0, mood="night", court="#62c2c0", water=False, density=0.65, tall=0.45,
                  parts=[("gothic_cathedral", 0, {}), ("skyscraper", 400, dict(h=230, w=44))]),
    "Athens": dict(dist=520.0, mood="sunset", court="#62c2c0", water=False, density=0.6, tall=0.0,
                   parts=[("hill", 0, dict(r=300, h=62)), ("temple", 0, dict(on_hill=62))]),
    "Amsterdam": dict(z=-7.0, dist=260.0, mood="dusk", court="#74c492", water=True, density=0.25, tall=0.0,
                      parts=[("canal_row", 0, dict(y=0.36, n=8)), ("spire", 230, dict(h=85, r=7, y=1.3))]),
    "Vienna": dict(dist=540.0, mood="dusk", court="#9d8ae0", water=False, density=0.55, tall=0.1,
                   parts=[("dome", -60, dict(r=40, drum=46, columns=True)), ("ferris_wheel", 320, {}), ("spire", -380, dict(h=150, r=14))]),
    "Valencia": dict(z=-10.0, dist=480.0, mood="sunset", court="#62c2c0", water=True, density=0.35, tall=0.1, palms=True,
                     parts=[("rib_vault", 60, dict(y=0.62)), ("bell_tower", -330, dict(h=120, octagon=True, y=1.15))]),
    "Lisbon": dict(dist=600.0, mood="sunset", court="#6aaaf8", water=True, density=0.5, tall=0.0,
                   parts=[("hill", -1150, dict(r=220, h=70, y=0.7)), ("bridge", 40, dict(y=1.0))]),
    "Dubai": dict(dist=1300.0, mood="night", court="#92a9c6", water=True, density=0.9, tall=1.0, palms=True,
                  parts=[("supertall", 0, {})]),
    "Sevilla": dict(dist=520.0, mood="sunset", court="#3d5ca4", water=True, density=0.45, tall=0.0, palms=True,
                    parts=[("bell_tower", 0, dict(h=140)), ("dome", -330, dict(r=26, drum=30))]),
    "Mexico City": dict(dist=380.0, mood="dusk", court="#74c492", water=False, density=0.8, tall=0.55,
                        parts=[("column_statue", 0, {}), ("skyscraper", 340, dict(h=220, w=42)), ("hill", -700, dict(r=600, h=70, y=2.2))]),
    "Buenos Aires": dict(dist=430.0, mood="night", court="#9d8ae0", water=False, density=0.75, tall=0.4,
                         parts=[("obelisk", 0, {}), ("skyscraper", -360, dict(h=170, w=38))]),
    "Berlin": dict(dist=400.0, mood="dusk", court="#74c492", water=False, density=0.6, tall=0.15,
                   parts=[("gate", 0, {}), ("tv_tower", 300, dict(y=2.4))]),
}

CITY_Z = -26.0  # the city's ground below the terrace
D = 900.0  # distance of the landmarks


def slug(c):
    return c.lower().replace(" ", "-")


def args_():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    a = dict(city=None, all=False, out="./cities", res=(720, 1280), samples=48, cpu=False)
    i = 0
    while i < len(argv):
        k = argv[i]
        if k == "--city":
            a["city"] = argv[i + 1]; i += 1
        elif k == "--all":
            a["all"] = True
        elif k == "--out":
            a["out"] = argv[i + 1]; i += 1
        elif k == "--res":
            w, h = argv[i + 1].lower().split("x"); a["res"] = (int(w), int(h)); i += 1
        elif k == "--samples":
            a["samples"] = int(argv[i + 1]); i += 1
        elif k == "--cpu":
            a["cpu"] = True
        i += 1
    return a


# ------------------------------------------------------------------ helpers


def lin(c):
    if isinstance(c, str):
        c = tuple(int(c[i:i + 2], 16) / 255 for i in (1, 3, 5))
    f = lambda v: ((v + 0.055) / 1.055) ** 2.4 if v > 0.04045 else v / 12.92
    return (f(c[0]), f(c[1]), f(c[2]), 1.0)


def set_in(node, names, value):
    for n in names if isinstance(names, (list, tuple)) else [names]:
        if n in node.inputs:
            node.inputs[n].default_value = value
            return


MATS = {}
EMIT_K = [1.0]  # emission scale of the current city (brighter exposure: weaker lamps)


def principled(name, col, rough=0.6, metal=0.0, emit=None, emit_strength=0.0, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    set_in(b, "Base Color", lin(col))
    set_in(b, "Roughness", rough)
    set_in(b, "Metallic", metal)
    set_in(b, ["Coat Weight"], coat)
    if emit is not None:
        set_in(b, ["Emission Color"], lin(emit))
        set_in(b, "Emission Strength", emit_strength * (EMIT_K[0] if emit_strength < 20 else 1.0))
    return m


def windows_material(name, wall, lit, strength, cell=(4.0, 3.6), share=0.45):
    """A facade with a grid of windows, some lit (Brick texture on world x/z)."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    set_in(b, "Base Color", lin(wall))
    set_in(b, "Roughness", 0.75)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    comb = nt.nodes.new("ShaderNodeCombineXYZ")
    br = nt.nodes.new("ShaderNodeTexBrick")
    br.offset = 0.0
    br.squash = 1.0
    br.inputs["Scale"].default_value = 1.0
    br.inputs["Mortar Size"].default_value = 0.35
    br.inputs["Brick Width"].default_value = cell[0]
    br.inputs["Row Height"].default_value = cell[1]
    br.inputs["Bias"].default_value = 0.0
    br.inputs["Color1"].default_value = (1, 1, 1, 1)
    br.inputs["Color2"].default_value = (0, 0, 0, 1)
    br.inputs["Mortar"].default_value = (0, 0, 0, 1)
    nt.links.new(tc.outputs["Object"], sep.inputs[0])
    nt.links.new(sep.outputs["X"], comb.inputs["X"])
    nt.links.new(sep.outputs["Z"], comb.inputs["Y"])
    nt.links.new(comb.outputs[0], br.inputs["Vector"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.interpolation = "CONSTANT"
    ramp.color_ramp.elements[0].color = (0, 0, 0, 1)
    ramp.color_ramp.elements[1].position = 1 - share
    ramp.color_ramp.elements[1].color = (1, 1, 1, 1)
    bw = nt.nodes.new("ShaderNodeRGBToBW")
    nt.links.new(br.outputs["Color"], bw.inputs[0])
    nt.links.new(bw.outputs[0], ramp.inputs["Fac"])
    mul = nt.nodes.new("ShaderNodeMath")
    mul.operation = "MULTIPLY"
    mul.inputs[1].default_value = strength * EMIT_K[0]
    nt.links.new(ramp.outputs["Color"], mul.inputs[0])
    set_in(b, ["Emission Color"], lin(lit))
    nt.links.new(mul.outputs[0], b.inputs["Emission Strength"])
    return m


def mesh_obj(name, build, mat):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    build(bm)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    if mat:
        o.data.materials.append(mat)
    return o


def box(name, c, s, mat, rot_z=0.0):
    """Box with its base centre at c=(x,y,z) and size s=(w,d,h)."""
    def b(bm):
        bmesh.ops.create_cube(bm, size=1.0)
        for v in bm.verts:
            v.co = Vector((v.co.x * s[0], v.co.y * s[1], v.co.z * s[2] + s[2] / 2))
    o = mesh_obj(name, b, mat)
    o.location = c
    o.rotation_euler = (0, 0, rot_z)
    return o


def cyl(name, c, r1, r2, h, mat, seg=24, smooth=True):
    def b(bm):
        bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r1, radius2=r2, depth=h)
        for v in bm.verts:
            v.co.z += h / 2
    o = mesh_obj(name, b, mat)
    o.location = c
    if smooth:
        for p in o.data.polygons:
            p.use_smooth = True
    return o


def sphere(name, c, r, mat, half=False, seg=32, scale=(1, 1, 1)):
    def b(bm):
        bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=r)
        if half:
            bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -1e-4], context="VERTS")
    o = mesh_obj(name, b, mat)
    o.location = c
    o.scale = scale
    for p in o.data.polygons:
        p.use_smooth = True
    return o


def prism(name, c, w, d, h, mat):
    """A gable / pediment: triangle w wide, h high, extruded d deep (along y)."""
    def b(bm):
        pts = [(-w / 2, 0), (w / 2, 0), (0, h)]
        f = [bm.verts.new((x, -d / 2, z)) for x, z in pts]
        k = [bm.verts.new((x, d / 2, z)) for x, z in pts]
        bm.faces.new(f)
        bm.faces.new(list(reversed(k)))
        for i in range(3):
            bm.faces.new((f[i], f[(i + 1) % 3], k[(i + 1) % 3], k[i]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = mesh_obj(name, b, mat)
    o.location = c
    return o


def torus(name, c, R, r, mat, rot=(0, 0, 0), seg=64):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=seg, minor_segments=8, location=c, rotation=rot)
    o = bpy.context.active_object
    o.data.materials.append(mat)
    return o


def beam(name, a, b_, r, mat):
    """A thin bar from point a to point b_."""
    a, b_ = Vector(a), Vector(b_)
    d = b_ - a
    o = cyl(name, (0, 0, 0), r, r, d.length, mat, seg=6, smooth=False)
    o.location = a
    o.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
    return o


# ------------------------------------------------------------------ the landmarks (generic shapes)


class Kit:
    def __init__(self, mood, rnd, dist):
        self.rnd = rnd
        self.dist = dist
        night = {"sunset": 0.25, "dusk": 0.7, "night": 1.0}[mood]
        self.night = night
        self.stone = principled("stone", (0.78, 0.70, 0.58), rough=0.8, emit=(1.0, 0.78, 0.5), emit_strength=0.1 + 0.7 * night)
        self.stone_lit = principled("stone_lit", (0.85, 0.76, 0.62), rough=0.8, emit=(1.0, 0.80, 0.52), emit_strength=0.25 + 1.4 * night)
        self.brick = principled("brick", (0.45, 0.20, 0.13), rough=0.85, emit=(1.0, 0.62, 0.38), emit_strength=0.15 + 0.9 * night)
        self.white = principled("white", (0.72, 0.73, 0.75), rough=0.5, emit=(0.95, 0.92, 0.85), emit_strength=0.05 + 0.45 * night)
        self.iron = principled("iron", (0.25, 0.20, 0.16), rough=0.5, metal=0.6, emit=(1.0, 0.72, 0.35), emit_strength=0.15 + 1.3 * night)
        self.copper = principled("copper", (0.28, 0.55, 0.46), rough=0.45, metal=0.5, emit=(0.6, 1.0, 0.85), emit_strength=0.05 + 0.5 * night)
        self.gold = principled("gold", (1.0, 0.78, 0.34), rough=0.25, metal=1.0, emit=(1.0, 0.8, 0.4), emit_strength=0.3 + 1.2 * night)
        self.red = principled("red", (0.65, 0.10, 0.06), rough=0.5, emit=(1.0, 0.3, 0.2), emit_strength=0.1 + 0.8 * night)
        self.dark = principled("darkmass", (0.05, 0.05, 0.06), rough=0.8)
        self.green = principled("hill", (0.06, 0.09, 0.05), rough=0.9)
        self.palm = principled("palm", (0.04, 0.06, 0.03), rough=0.8)
        self.glass_t = windows_material("glass_tower", (0.10, 0.13, 0.18), (1.0, 0.86, 0.66), 0.4 + 2.2 * night, cell=(3.0, 3.6), share=0.4)
        self.office = windows_material("office", (0.16, 0.16, 0.17), (1.0, 0.86, 0.62), 0.3 + 1.8 * night, cell=(4.0, 3.6), share=0.35)
        self.homes = windows_material("homes", (0.30, 0.26, 0.22), (1.0, 0.72, 0.42), 0.3 + 1.5 * night, cell=(5.0, 3.4), share=0.3)
        self.beacon = principled("beacon", (1, 0.1, 0.05), emit=(1, 0.08, 0.04), emit_strength=40)

    # ---- building blocks of landmarks
    def dome(self, x, y=1.0, r=40, drum=40, columns=False, **_):
        y = self.dist * y if y < 50 else y
        x = x / 450.0 * 0.26 * y
        z = CITY_Z
        box("dbase", (x, y, z), (r * 3.0, r * 1.8, drum * 0.9), windows_material("dfacade", (0.70, 0.62, 0.50), (1.0, 0.8, 0.5), 0.3 + 1.5 * self.night, cell=(5.0, 6.0), share=0.5))
        cyl("drum", (x, y, z + drum * 0.9), r * 1.05, r * 1.05, drum * 0.7, self.stone_lit, seg=32)
        sphere("dome", (x, y, z + drum * 1.6), r, self.copper if self.rnd.random() < 0.5 else self.stone_lit, half=True, scale=(1, 1, 1.15))
        cyl("lantern", (x, y, z + drum * 1.6 + r * 1.12), r * 0.16, r * 0.12, r * 0.35, self.stone_lit)
        cyl("cap", (x, y, z + drum * 1.6 + r * 1.47), r * 0.12, 0.2, r * 0.3, self.gold)
        if columns:
            for s in (-1, 1):
                cyl("col", (x + s * r * 1.7, y - r * 0.6, z), r * 0.22, r * 0.22, drum * 1.9, self.stone_lit)
                cyl("colcap", (x + s * r * 1.7, y - r * 0.6, z + drum * 1.9), r * 0.3, r * 0.1, r * 0.3, self.gold)

    def arena_ring(self, x, y=1.05, **_):
        y = self.dist * y if y < 50 else y
        x = x / 450.0 * 0.26 * y
        z = CITY_Z
        R, h = 95, 55
        ring = windows_material("arches", (0.62, 0.52, 0.38), (1.0, 0.72, 0.4), 2 + 5 * self.night, cell=(9.0, 13.0), share=0.95)
        def b(bm):
            bmesh.ops.create_cone(bm, cap_ends=False, segments=64, radius1=R, radius2=R, depth=h)
            for v in bm.verts:
                v.co.z += h / 2
        o = mesh_obj("arena", b, ring)
        o.location = (x, y, z)
        o.scale = (1.0, 0.8, 1.0)
        # the broken top on one side
        box("ruin", (x + R * 0.5, y - R * 0.5, z + h), (R * 0.9, 10, 14), self.stone)

    def bell_tower(self, x, y=1.0, h=120, octagon=False, brick=False, **_):
        y = self.dist * y if y < 50 else y
        x = x / 450.0 * 0.26 * y
        z = CITY_Z
        mat = self.brick if brick else self.stone_lit
        w = h * 0.16
        if octagon:
            cyl("tower", (x, y, z), w * 0.6, w * 0.55, h * 0.8, mat, seg=8, smooth=False)
            cyl("belfry", (x, y, z + h * 0.8), w * 0.5, w * 0.45, h * 0.12, self.stone_lit, seg=8, smooth=False)
            cyl("roof", (x, y, z + h * 0.92), w * 0.45, 0.5, h * 0.08, self.stone, seg=8, smooth=False)
        else:
            box("tower", (x, y, z), (w, w, h * 0.72), mat)
            box("belfry", (x, y, z + h * 0.72), (w * 0.82, w * 0.82, h * 0.12), self.stone_lit)
            box("belfry2", (x, y, z + h * 0.84), (w * 0.6, w * 0.6, h * 0.08), self.stone_lit)
            cyl("top", (x, y, z + h * 0.92), w * 0.25, w * 0.18, h * 0.06, self.stone_lit)
            sphere("orb", (x, y, z + h * 0.99), w * 0.12, self.gold)
        box("church", (x - w * 2, y + w, z), (w * 3, w * 1.6, h * 0.3), self.stone)

    def spire(self, x, y=1.0, h=120, r=12, **_):
        y = self.dist * y if y < 50 else y
        x = x / 450.0 * 0.26 * y
        z = CITY_Z
        box("nave", (x, y + r * 2, z), (r * 2.2, r * 6, h * 0.3), self.stone)
        box("towerbase", (x, y, z), (r * 2, r * 2, h * 0.45), self.stone)
        cyl("spire", (x, y, z + h * 0.45), r * 1.1, 0.3, h * 0.55, self.copper, seg=8, smooth=False)

    def spire_cluster(self, x, y=1.0, **_):
        y = self.dist * y if y < 50 else y
        x = x / 450.0 * 0.26 * y
        z = CITY_Z
        mat = principled("sandstone", (0.72, 0.62, 0.48), rough=0.85, emit=(1.0, 0.75, 0.48), emit_strength=0.12 + 1.2 * self.night)
        box("basilica", (x, y + 30, z), (130, 90, 70), mat)
        for i, (dx, hh, rr) in enumerate([(-48, 150, 9), (-26, 165, 9.5), (26, 165, 9.5), (48, 150, 9), (0, 215, 15)]):
            # bulging, perforated-looking spires: a stack of tapering segments with a finial
            n = 7
            for k in range(n):
                t0, t1 = k / n, (k + 1) / n
                r0 = rr * (1.0 - 0.55 * t0 ** 1.3)
                r1 = rr * (1.0 - 0.55 * t1 ** 1.3)
                cyl("sp", (x + dx, y, z + 60 + hh * t0 * 0.85), r0, r1 * 0.96, hh * 0.85 / n, mat, seg=12)
            cyl("tip", (x + dx, y, z + 60 + hh * 0.85), rr * 0.45, 0.2, hh * 0.15, self.gold, seg=12)
        # cranes: it is still being built
        for dx, hh in ((-90, 240), (95, 230)):
            beam("crane", (x + dx, y + 40, z), (x + dx, y + 40, z + hh), 1.4, self.iron)
            beam("jib", (x + dx - 30, y + 40, z + hh), (x + dx + 60, y + 40, z + hh), 1.0, self.iron)

    def lattice_tower(self, x, y=0.95, **_):
        y = self.dist * y if y < 50 else y
        x = x / 450.0 * 0.26 * y
        z = CITY_Z
        h = 300
        def half(t):  # half width of the tower at height fraction t (curved legs)
            return 62 * (1 - t) ** 2.2 + 2.0
        n = 26
        for c in ((1, 1), (1, -1), (-1, 1), (-1, -1)):
            for k in range(n):
                t0, t1 = k / n * 0.93, (k + 1) / n * 0.93
                a = (x + c[0] * half(t0), y + c[1] * half(t0), z + h * t0)
                b_ = (x + c[0] * half(t1), y + c[1] * half(t1), z + h * t1)
                beam("leg", a, b_, max(0.8, 4.5 * (1 - t0)), self.iron)
        for t in (0.19, 0.38, 0.9):  # platforms
            hw = half(t)
            box("deck", (x, y, z + h * t), (hw * 2.3, hw * 2.3, 6 if t < 0.5 else 4), self.iron)
        # bracing on the faces we see
        for k in range(0, n - 2, 2):
            t0, t1 = k / n * 0.93, (k + 2) / n * 0.93
            for s in (-1, 1):
                beam("x", (x - half(t0), y - half(t0) * s * 0 - half(t0), z + h * t0), (x + half(t1), y - half(t1), z + h * t1), 0.6, self.iron)
                beam("x", (x + half(t0), y - half(t0), z + h * t0), (x - half(t1), y - half(t1), z + h * t1), 0.6, self.iron)
        # the first-floor arch
        torus("arch", (x, y - half(0.08), z + 20), 42, 2.2, self.iron, rot=(math.radians(90), 0, 0))
        cyl("antenna", (x, y, z + h * 0.93), 1.6, 0.4, h * 0.1, self.iron)

    def town_hall(self, x, y=1.0, **_):
        y = self.dist * y if y < 50 else y
        x = x / 450.0 * 0.26 * y
        z = CITY_Z
        hall = windows_material("hallwin", (0.62, 0.55, 0.42), (1.0, 0.82, 0.55), 0.6 + 2.4 * self.night, cell=(3.0, 4.0), share=0.75)
        box("hall", (x, y, z), (150, 36, 40), hall)
        prism("hroof", (x, y, z + 40), 150, 36, 16, principled("slate", (0.18, 0.2, 0.24), rough=0.6))
        for k in range(12):
            cyl("pin", (x - 70 + k * 12.7, y - 18, z + 40), 1.0, 0.2, 10, self.stone_lit, seg=6)
        box("tbase", (x, y - 6, z), (18, 18, 66), hall)
        hz = z + 66
        for k in range(6):
            r0 = 8.5 - k * 1.2
            cyl("tseg", (x, y - 6, hz), r0, r0 * 0.9, 16, self.stone_lit, seg=8, smooth=False)
            for j in range(8):
                a_ = j / 8 * math.tau
                cyl("tpin", (x + math.cos(a_) * r0, y - 6 + math.sin(a_) * r0, hz + 16), 0.5, 0.1, 5, self.stone_lit, seg=5)
            hz += 16
        cyl("tspire", (x, y - 6, hz), 2.0, 0.2, 22, self.stone_lit, seg=8)
        sphere("saint", (x, y - 6, hz + 24), 1.6, self.gold, seg=10, scale=(0.8, 0.8, 1.6))

    def gabled_row(self, x, y=0.7, n=10, brick=False, canal=False, **_):
        y = self.dist * y if y < 50 else y
        x = x / 450.0 * 0.26 * y
        z = CITY_Z
        cols = [(0.55, 0.30, 0.20), (0.40, 0.25, 0.18), (0.62, 0.52, 0.38), (0.30, 0.22, 0.18), (0.70, 0.62, 0.50), (0.25, 0.30, 0.35)]
        cx = x - n * 9
        for k in range(n):
            w = self.rnd.uniform(7, 11)
            h = self.rnd.uniform(16, 24)
            c = cols[self.rnd.randrange(len(cols))] if not brick else cols[self.rnd.randrange(2)]
            m = windows_material(f"house{k}", c, (1.0, 0.74, 0.45), 0.4 + 2.0 * self.night, cell=(2.6, 3.2), share=0.45)
            box("house", (cx + w / 2, y, z), (w, 12, h), m)
            if self.rnd.random() < 0.5:
                prism("gable", (cx + w / 2, y - 6, z + h), w, 2, w * 0.6, m)
            else:  # stepped gable
                for s in range(3):
                    box("step", (cx + w / 2, y - 5.5, z + h + s * 2.4), (w * (1 - s * 0.28), 1.5, 2.4), m)
            cx += w + 0.3
        if canal:
            for k in range(6):
                torus("bridge", (x - 80 + k * 32, y - 30, z), 6, 0.6, self.stone, rot=(math.radians(90), 0, 0))

    def harbour_crane(self, x, y=0.68, **_):
        y = self.dist * y if y < 50 else y
        x = x / 450.0 * 0.26 * y
        z = CITY_Z
        box("craneb", (x, y, z), (18, 14, 26), self.brick)
        box("cranetop", (x - 4, y, z + 26), (26, 12, 14), windows_material("wood", (0.30, 0.20, 0.12), (1.0, 0.75, 0.45), 0.4 + 1.6 * self.night, cell=(3.0, 3.5), share=0.3))
        prism("cranerf", (x - 4, y, z + 40), 26, 12, 10, principled("roofw", (0.22, 0.12, 0.08), rough=0.8))
        for s in (-1, 1):
            cyl("craneround", (x + s * 6, y - 8, z), 5, 5, 24, self.brick)

    def stepped_tower(self, x, y=1.0, **_):
        y = self.dist * y if y < 50 else y
        x = x / 450.0 * 0.26 * y
        z = CITY_Z
        mat = windows_material("palace", (0.62, 0.55, 0.45), (1.0, 0.82, 0.55), 0.5 + 1.6 * self.night, cell=(3.0, 4.0), share=0.4)
        box("wing", (x, y + 20, z), (150, 60, 40), mat)
        tiers = [(70, 70), (52, 50), (40, 40), (30, 30), (22, 22)]
        hz = z
        for w_, h_ in tiers:
            box("tier", (x, y, hz), (w_, w_ * 0.8, h_), mat)
            hz += h_
            for s in (-1, 1):
                cyl("pin", (x + s * w_ * 0.45, y - w_ * 0.35, hz), 1.5, 0.3, 8, self.stone_lit, seg=6)
        cyl("spire", (x, y, hz), 4, 0.4, 50, self.stone_lit, seg=8)
        lit = principled("clock", (1, 1, 1), emit=(0.9, 0.95, 1.0), emit_strength=8)
        cyl("clock", (x, y - 33 * 0.8 / 2 - 0.5, z + 200), 6, 6, 1, lit, seg=24).rotation_euler = (math.radians(90), 0, 0)

    def crown_tower(self, x, y=0.85, **_):
        y = self.dist * y if y < 50 else y
        x = x / 450.0 * 0.26 * y
        z = CITY_Z
        box("hall", (x - 60, y + 10, z), (110, 40, 30), self.brick)
        box("tower", (x, y, z), (22, 22, 90), self.brick)
        cyl("tspire", (x, y, z + 90), 9, 2, 22, self.copper, seg=8, smooth=False)
        for k in range(3):
            torus("crown", (x, y, z + 114 + k * 7), 3.2 - k * 0.4, 0.8, self.gold, rot=(0, 0, 0), seg=24)
        sphere("orb", (x, y, z + 136), 2.2, self.gold)

    def palace(self, x, y=0.9, w=500, lit=False, **_):
        y = self.dist * y if y < 50 else y
        x = x / 450.0 * 0.26 * y
        z = CITY_Z
        mat = windows_material("facade", (0.80, 0.72, 0.58), (1.0, 0.82, 0.55), (1.0 if lit else 0.6) + 2.2 * self.night, cell=(4.5, 5.0), share=0.7 if lit else 0.45)
        box("palace", (x, y, z), (w, 40, 28), mat)
        box("attic", (x, y, z + 28), (w * 0.98, 36, 4), self.stone_lit)
        for k in range(-2, 3):
            prism("ped", (x + k * w * 0.22, y - 20, z + 32), 30, 4, 8, self.stone_lit)

    def twin_leaning(self, x, y=1.1, **_):
        y = self.dist * y if y < 50 else y
        x = x / 450.0 * 0.26 * y
        z = CITY_Z
        for s in (-1, 1):
            o = box("lean", (x + s * 45, y, z), (30, 30, 115), self.glass_t)
            o.rotation_euler = (0, math.radians(15 * -s), 0)

    def hill(self, x, y=0.85, r=400, h=120, **_):
        y = self.dist * y if y < 50 else y
        x = x / 450.0 * 0.26 * y
        slope = windows_material(f"slope{x:.0f}", (0.10, 0.09, 0.07), (1.0, 0.74, 0.45), 0.3 + 1.6 * self.night,
                                 cell=(6.0 / r, 4.0 / h), share=0.25)
        return sphere("hill", (x, y, CITY_Z - h * 0.05), 1.0, slope, seg=48, scale=(r, r * 0.6, h))

    def temple(self, x, y=0.85, on_hill=0, k=1.5, **_):
        y = self.dist * y if y < 50 else y
        x = x / 450.0 * 0.26 * y
        z = CITY_Z + on_hill * 0.88
        w, d = 70 * k, 30 * k
        box("stylobate", (x, y, z), (w + 8, d + 8, 4 * k), self.stone_lit)
        for j in range(8):
            cyl("col", (x - w / 2 + 4 + j * (w - 8) / 7, y - d / 2, z + 4 * k), 2.2 * k, 1.9 * k, 18 * k, self.stone_lit, seg=12)
            cyl("col", (x - w / 2 + 4 + j * (w - 8) / 7, y + d / 2, z + 4 * k), 2.2 * k, 1.9 * k, 18 * k, self.stone_lit, seg=12)
        box("entab", (x, y, z + 22 * k), (w + 4, d + 4, 5 * k), self.stone_lit)
        prism("pedim", (x, y - d / 2, z + 27 * k), w + 4, 4, 8 * k, self.stone_lit)
        box("roof", (x, y, z + 27 * k), (w, d, 3 * k), self.stone)
        box("wall", (x - 140, y + 10, z - 8), (120, 8, 12), self.stone)

    def ferris_wheel(self, x, y=0.8, **_):
        y = self.dist * y if y < 50 else y
        x = x / 450.0 * 0.26 * y
        z = CITY_Z
        R = 42
        c = (x, y, z + R + 12)
        torus("wheel", c, R, 1.0, self.iron, rot=(math.radians(90), 0, 0))
        torus("wheel2", c, R * 0.92, 0.6, self.iron, rot=(math.radians(90), 0, 0))
        for k in range(16):
            a = k / 16 * math.tau
            p = (x + math.cos(a) * R, y, z + R + 12 + math.sin(a) * R)
            beam("spoke", c, p, 0.35, self.iron)
            g = box("gond", (p[0], p[1] - 2, p[2] - 3), (5, 3, 3.5), principled("gond", (0.6, 0.1, 0.08), emit=(1, 0.7, 0.4), emit_strength=2 + 5 * self.night))
        for s in (-1, 1):
            beam("leg", (x + s * 18, y, z), c, 1.5, self.iron)

    def white_shells(self, x, y=0.9, **_):
        y = self.dist * y if y < 50 else y
        x = x / 450.0 * 0.26 * y
        z = CITY_Z
        for k, (dx, sz) in enumerate([(-60, 60), (20, 80), (100, 55)]):
            sphere("shell", (x + dx * 0.6, y, z), sz * 0.6, self.white, half=True, scale=(1.4, 0.7, 0.75))
            beam("rib", (x + dx - sz * 1.2, y - 10, z), (x + dx + sz * 0.6, y - 10, z + sz * 0.95), 1.2, self.white)

    def bridge(self, x, y=0.75, **_):
        y = self.dist * y if y < 50 else y
        x = x / 450.0 * 0.26 * y
        z = CITY_Z
        span = 380
        for s in (-1, 1):
            tx = x + s * span / 4
            for dy in (-6, 6):
                box("pylon", (tx, y + dy, z - 20), (6, 4, 170), self.red)
            box("cross", (tx, y, z + 110), (8, 16, 4), self.red)
        box("deck", (x, y, z + 40), (span * 1.3, 18, 4), self.red)
        for k in range(48):
            t = k / 47
            px = x - span * 0.65 + span * 1.3 * t
            # main cable sag between the pylons
            u = (px - (x - span / 4)) / (span / 2)
            hz = z + 148 - 100 * (1 - (2 * u - 1) ** 2) if 0 <= u <= 1 else z + 148 - 100 * min(1, abs(u - (0 if u < 0 else 1)) * 1.6)
            beam("hanger", (px, y - 7, z + 44), (px, y - 7, hz), 0.35, self.red)

    def fortress_hill(self, x, y=0.8, **_):
        y = self.dist * y if y < 50 else y
        x = x / 450.0 * 0.26 * y
        self.hill(x * 450.0 / (0.26 * y), y, r=330, h=75)
        z = CITY_Z + 66
        for k in range(9):
            box("wall", (x - 120 + k * 30, y - 60, z - abs(k - 4) * 7), (30, 6, 12), self.stone_lit)
            box("turret", (x - 120 + k * 30, y - 60, z - abs(k - 4) * 7), (8, 8, 18), self.stone_lit)

    def lighthouse(self, x, y=0.6, h=55, **_):
        y = self.dist * y if y < 50 else y
        x = x / 450.0 * 0.26 * y
        z = CITY_Z
        cyl("lh", (x, y, z), h * 0.11, h * 0.075, h, self.white)
        lamp = principled("lamp", (1, 1, 1), emit=(1.0, 0.95, 0.8), emit_strength=30)
        cyl("lamp", (x, y, z + h), h * 0.065, h * 0.065, h * 0.09, lamp)
        cyl("lhcap", (x, y, z + h * 1.09), h * 0.075, 0.5, h * 0.09, self.red)

    def skyscraper(self, x, y=1.1, h=220, w=40, round=False, **_):
        y = self.dist * y if y < 50 else y
        x = x / 450.0 * 0.26 * y
        z = CITY_Z
        if round:
            cyl("tower", (x, y, z), w / 2, w / 2 * 0.8, h, self.glass_t, seg=24)
        else:
            box("tower", (x, y, z), (w, w * 0.8, h * 0.85), self.glass_t)
            box("crown", (x, y, z + h * 0.85), (w * 0.7, w * 0.55, h * 0.1), self.glass_t)
            cyl("spire", (x, y, z + h * 0.95), 1.0, 0.2, h * 0.08, self.iron, seg=6)
        sphere("beacon", (x, y, z + h + 1), 1.2, self.beacon, seg=8)

    def mast(self, x, y=1.2, h=280, **_):
        y = self.dist * y if y < 50 else y
        x = x / 450.0 * 0.26 * y
        z = CITY_Z
        box("mbase", (x, y, z), (36, 30, h * 0.55), self.office)
        beam("mast", (x, y, z + h * 0.55), (x, y, z + h), 1.5, principled("mast", (0.8, 0.1, 0.1), emit=(1, 0.2, 0.1), emit_strength=1 + 2 * self.night))
        for k in range(3):
            sphere("bcn", (x, y, z + h * (0.7 + 0.15 * k)), 1.4, self.beacon, seg=8)

    def supertall(self, x, y=1.25, **_):
        y = self.dist * y if y < 50 else y
        x = x / 450.0 * 0.26 * y
        z = CITY_Z
        h = 560
        tiers = 9
        for k in range(tiers):
            t0 = k / tiers
            w = 70 * (1 - t0) ** 1.4 + 8
            for a, dx in ((0, 0), (1, w * 0.55), (2, -w * 0.55)):
                cyl("tier", (x + (dx if k < tiers - 2 else 0), y + (0 if a == 0 else w * 0.2), z + h * 0.82 * t0), w * 0.45, w * 0.4, h * 0.82 / tiers + 1, self.glass_t, seg=8, smooth=False)
        cyl("needle", (x, y, z + h * 0.82), 6, 0.3, h * 0.18, self.white, seg=8)
        sphere("beacon", (x, y, z + h), 1.5, self.beacon, seg=8)

    def bay_towers(self, x, y=1.1, **_):
        y = self.dist * y if y < 50 else y
        x = x / 450.0 * 0.26 * y
        z = CITY_Z
        for k in range(14):
            a = -0.9 + 1.8 * k / 13
            px = x + math.sin(a) * 520
            py = y + (1 - math.cos(a)) * 300
            h = self.rnd.uniform(120, 240) * (1.2 if abs(k - 6.5) < 2 else 1)
            if k == 6:  # a rounded, bullet-shaped tower
                cyl("bullet", (px, py, z), 22, 22, h * 0.85, self.glass_t, seg=24)
                sphere("tip", (px, py, z + h * 0.85), 22, self.glass_t, half=True, scale=(1, 1, 1.6))
            elif self.rnd.random() < 0.4:
                o = cyl("twist", (px, py, z), 18, 14, h, self.glass_t, seg=6, smooth=False)
                o.rotation_euler = (0, 0, self.rnd.uniform(0, 1))
            else:
                box("tower", (px, py, z), (30, 26, h), self.glass_t, rot_z=self.rnd.uniform(-0.3, 0.3))
        box("museum", (x - 520, y - 220, z), (90, 60, 30), self.stone_lit)

    def arch_tower(self, x, y=1.1, **_):
        y = self.dist * y if y < 50 else y
        x = x / 450.0 * 0.26 * y
        z = CITY_Z
        h = 300
        for s in (-1, 1):
            o = box("slab", (x + s * 24, y, z), (22, 60, h * 0.7), self.glass_t)
            o2 = box("taper", (x + s * 18, y, z + h * 0.7), (14, 50, h * 0.22), self.glass_t)
        torus("skyarc", (x, y, z + h * 0.88), 28, 3.5, principled("skyarc", (0.6, 0.6, 0.65), metal=0.7, emit=(0.6, 0.8, 1.0), emit_strength=2 + 6 * self.night), rot=(math.radians(90), 0, 0))
        box("bridge", (x, y, z + h * 0.92), (56, 10, 5), self.white)

    def gothic_cathedral(self, x, y=0.9, **_):
        y = self.dist * y if y < 50 else y
        x = x / 450.0 * 0.26 * y
        z = CITY_Z
        w = 140
        box("body", (x, y, z), (w, 60, 48), self.white)
        prism("roof", (x, y, z + 48), w, 60, 18, self.white)
        for k in range(15):
            px = x - w / 2 + k * w / 14
            for dy in (-30, 30):
                cyl("pin", (px, y + dy, z + 48), 1.4, 0.2, 20 + (k % 3) * 6, self.white, seg=6)
                sphere("st", (px, y + dy, z + 70 + (k % 3) * 6), 0.9, self.gold, seg=8)
        cyl("tiburio", (x, y, z + 66), 10, 7, 30, self.white, seg=8, smooth=False)
        cyl("spire", (x, y, z + 96), 4, 0.4, 30, self.white, seg=8)
        sphere("madonna", (x, y, z + 128), 2.2, self.gold, seg=12)

    def gate(self, x, y=0.75, **_):
        y = self.dist * y if y < 50 else y
        x = x / 450.0 * 0.26 * y
        z = CITY_Z
        w = 72
        box("gbase", (x, y, z), (w + 10, 14, 3), self.stone_lit)
        for k in range(6):
            cyl("gcol", (x - w / 2 + 5 + k * (w - 10) / 5, y - 3, z + 3), 2.1, 1.9, 18, self.stone_lit, seg=12)
        box("attic", (x, y, z + 21), (w + 6, 16, 7), self.stone_lit)
        box("attic2", (x, y, z + 28), (w * 0.5, 12, 4), self.stone_lit)
        sphere("quad", (x, y, z + 34), 3.5, principled("bronzegr", (0.22, 0.42, 0.36), metal=0.6, rough=0.4, emit=(0.6, 1, 0.8), emit_strength=0.5 + 1.5 * self.night), scale=(1.6, 0.7, 0.9))
        for s in (-1, 1):
            box("wing", (x + s * (w / 2 + 25), y + 4, z), (40, 12, 14), self.stone)

    def tv_tower(self, x, y=1.2, **_):
        y = self.dist * y if y < 50 else y
        x = x / 450.0 * 0.26 * y
        z = CITY_Z
        h = 330
        cyl("shaft", (x, y, z), 9, 5, h * 0.62, self.white, seg=16)
        sphere("ball", (x, y, z + h * 0.66), 17, principled("ballmetal", (0.55, 0.57, 0.6), metal=0.9, rough=0.25, emit=(0.6, 0.8, 1.0), emit_strength=0.3 + 1.5 * self.night))
        cyl("neck", (x, y, z + h * 0.71), 4.5, 3.5, h * 0.06, self.white)
        beam("antenna", (x, y, z + h * 0.77), (x, y, z + h), 1.4, self.red)
        sphere("bcn", (x, y, z + h), 1.5, self.beacon, seg=8)

    def obelisk(self, x, y=0.85, **_):
        y = self.dist * y if y < 50 else y
        x = x / 450.0 * 0.26 * y
        z = CITY_Z
        def b(bm):
            h, w0, w1 = 68, 7.0, 4.6
            vs = [bm.verts.new(v) for v in [(-w0, -w0, 0), (w0, -w0, 0), (w0, w0, 0), (-w0, w0, 0), (-w1, -w1, h), (w1, -w1, h), (w1, w1, h), (-w1, w1, h), (0, 0, h + 7)]]
            for f in ((0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (3, 2, 1, 0), (4, 5, 8), (5, 6, 8), (6, 7, 8), (7, 4, 8)):
                bm.faces.new([vs[i] for i in f])
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        o = mesh_obj("obelisk", b, self.white)
        o.location = (x, y, z)
        o.scale = (1.6, 1.6, 1.6)
        lamp = principled("obwin", (1, 1, 1), emit=(1.0, 0.9, 0.7), emit_strength=10)
        box("obwin", (x, y - 7.5 * 1.45, z + 104), (2.5, 0.5, 2.5), lamp)

    def column_statue(self, x, y=0.8, **_):
        y = self.dist * y if y < 50 else y
        x = x / 450.0 * 0.26 * y
        z = CITY_Z
        box("cbase", (x, y, z), (30, 30, 12), self.stone_lit)
        cyl("column", (x, y, z + 12), 4.2, 3.6, 70, self.stone_lit, seg=16)
        cyl("ccap", (x, y, z + 82), 6, 6, 4, self.stone_lit)
        sphere("angel", (x, y, z + 92), 3.2, self.gold, scale=(1, 1, 2))
        for s in (-1, 1):
            o = sphere("wing", (x + s * 4, y, z + 96), 3, self.gold, scale=(1.6, 0.3, 1))
            o.rotation_euler = (0, s * -0.6, 0)


    def canal_row(self, x, y=0.4, n=9, brick=False, **_):
        """Narrow canal houses along the water, close: gables of three kinds, lit windows, a lit arched bridge and quay lamps."""
        y = self.dist * y if y < 50 else y
        x = x / 450.0 * 0.26 * y
        z = CITY_Z
        cols = ([(0.42, 0.16, 0.10), (0.50, 0.22, 0.14), (0.36, 0.14, 0.10), (0.58, 0.30, 0.18)] if brick else
                [(0.30, 0.18, 0.12), (0.48, 0.40, 0.30), (0.20, 0.22, 0.26), (0.55, 0.28, 0.18), (0.62, 0.55, 0.44), (0.25, 0.16, 0.12)])
        trim = principled("trim", (0.9, 0.88, 0.82), rough=0.6, emit=(1.0, 0.92, 0.8), emit_strength=0.2 + 0.8 * self.night)
        total = 0.0
        widths = [self.rnd.uniform(6.5, 9.0) for _ in range(n)]
        cx = x - sum(widths) / 2
        for k, w in enumerate(widths):
            h = self.rnd.uniform(17, 25)
            m = windows_material(f"canal{k}", cols[self.rnd.randrange(len(cols))], (1.0, 0.76, 0.48), 0.5 + 2.4 * self.night,
                                 cell=(2.2, 3.0), share=0.55)
            box("house", (cx + w / 2, y, z), (w, 10, h), m)
            kind = self.rnd.randrange(3)
            if kind == 0:  # bell gable
                sphere("bell", (cx + w / 2, y - 5, z + h), w * 0.42, m, half=True, scale=(1, 0.2, 1.3))
                sphere("bellcap", (cx + w / 2, y - 5.2, z + h + w * 0.52), w * 0.12, trim, half=True, scale=(1, 0.3, 1))
            elif kind == 1:  # stepped gable
                for st in range(4):
                    box("step", (cx + w / 2, y - 4.6, z + h + st * 2.0), (w * (1 - st * 0.22), 1.2, 2.0), m)
            else:  # pointed gable with a hoist beam
                prism("gable", (cx + w / 2, y - 5, z + h), w, 1.5, w * 0.7, m)
                box("hoist", (cx + w / 2, y - 6.5, z + h + w * 0.45), (0.4, 2.4, 0.4), trim)
            box("cornice", (cx + w / 2, y - 5.2, z + h - 0.6), (w, 0.6, 0.6), trim)
            cx += w + 0.2
        # quay lamps and an arched bridge with lamps on it
        lamp = principled("quaylamp", (1, 0.9, 0.7), emit=(1.0, 0.82, 0.55), emit_strength=25)
        for k in range(8):
            px = x - 30 + k * 8.5
            cyl("lpost", (px, y - 9, z), 0.12, 0.12, 4, self.iron, seg=6)
            sphere("lamp", (px, y - 9, z + 4.2), 0.35, lamp, seg=8)
        torus("bridge", (x + 2, y - 22, z - 1), 9, 1.1, self.brick if brick else self.stone, rot=(math.radians(90), 0, 0))
        box("bdeck", (x + 2, y - 22, z + 7.6), (26, 5, 1.2), self.brick if brick else self.stone)
        for k in range(5):
            sphere("blamp", (x - 8 + k * 5, y - 24.5, z + 9.2), 0.25, lamp, seg=8)

    def guild_houses(self, x, y=0.5, n=10, **_):
        """Ornate guild houses: tall narrow stone fronts with gold trim and curved or stepped gables."""
        y = self.dist * y if y < 50 else y
        x = x / 450.0 * 0.26 * y
        z = CITY_Z
        widths = [self.rnd.uniform(9, 13) for _ in range(n)]
        cx = x - sum(widths) / 2
        for k, w in enumerate(widths):
            h = self.rnd.uniform(20, 28)
            stone = (0.62, 0.52, 0.38) if k % 2 else (0.48, 0.40, 0.30)
            m = windows_material(f"guild{k}", stone, (1.0, 0.82, 0.55), 0.6 + 2.6 * self.night, cell=(2.4, 3.4), share=0.7)
            box("guild", (cx + w / 2, y, z), (w, 12, h), m)
            if k % 3 == 0:
                sphere("curve", (cx + w / 2, y - 6, z + h), w * 0.45, m, half=True, scale=(1, 0.2, 1.5))
            else:
                for st in range(5):
                    box("step", (cx + w / 2, y - 5.6, z + h + st * 2.2), (w * (1 - st * 0.18), 1.2, 2.2), m)
            box("goldline", (cx + w / 2, y - 6.2, z + h - 0.5), (w, 0.4, 0.5), self.gold)
            sphere("gfinial", (cx + w / 2, y - 6, z + h + 11.5), 0.8, self.gold, seg=8)
            cx += w + 0.2

    def stone_bridge(self, x, y=0.45, n=9, **_):
        """A long stone bridge of many arches with lamps along it."""
        y = self.dist * y if y < 50 else y
        x = x / 450.0 * 0.26 * y
        z = CITY_Z
        span = 22.0
        lamp = principled("bridgelamp", (1, 0.9, 0.7), emit=(1.0, 0.8, 0.5), emit_strength=25)
        for k in range(n):
            px = x + (k - n / 2) * span
            torus("arch", (px, y, z - 2), span * 0.38, 1.6, self.stone_lit, rot=(math.radians(90), 0, 0))
            box("pier", (px + span / 2, y, z - 2), (3.2, 9, 8), self.stone_lit)
            cyl("blamp", (px + span / 2, y - 4, z + 9.5), 0.1, 0.1, 3, self.iron, seg=6)
            sphere("bl", (px + span / 2, y - 4, z + 12.7), 0.45, lamp, seg=8)
        box("deck", (x - span / 2, y, z + 7), (n * span, 10, 2.4), self.stone_lit)

    def rib_vault(self, x, y=0.6, n=15, **_):
        """A modern white building of repeating arched ribs over a long glass hall, in a reflecting pool."""
        y = self.dist * y if y < 50 else y
        x = x / 450.0 * 0.26 * y
        z = CITY_Z
        white = principled("vaultwhite", (0.90, 0.90, 0.88), rough=0.35, emit=(1.0, 0.95, 0.85), emit_strength=0.1 + 0.8 * self.night)
        hall = windows_material("vaulthall", (0.25, 0.30, 0.35), (0.85, 0.95, 1.0), 0.6 + 2.0 * self.night, cell=(3.0, 3.0), share=0.6)
        length = 150
        box("hall", (x, y + 4, z), (length, 18, 16), hall)
        for k in range(n):
            px = x - length / 2 + k * length / (n - 1)
            hh = 34 + 14 * math.sin(k / (n - 1) * math.pi)
            o = torus("rib", (px, y, z), 15, 0.9, white, rot=(0, math.radians(90), 0))
            o.scale = (hh / 15, 1.15, 1)
        sphere("eye", (x + length / 2 + 40, y, z), 30, white, half=True, scale=(1.6, 0.8, 0.8))
        sphere("eyelid", (x + length / 2 + 40, y - 4, z + 18), 26, hall, half=True, scale=(1.5, 0.3, 0.45))

    # ---- generic city fabric
    def skyline(self, density, tall, avoid):
        D = self.dist
        """Generic buildings in depth bands; `avoid`: x ranges kept low around the landmarks."""
        z = CITY_Z
        n = int(260 * density)
        for k in range(n):
            y = self.rnd.uniform(D * 0.92, D * 2.6)
            spread = 900 + (y - D * 0.55) * 0.9
            x = self.rnd.uniform(-spread, spread)
            near_lm = any(a - 40 < x < b + 40 for a, b in avoid) and y < D * 1.6
            hi = self.rnd.random() < tall and not near_lm
            h = self.rnd.uniform(70, 210) if hi else self.rnd.uniform(12, 36) * (0.6 if near_lm else 1)
            w = self.rnd.uniform(22, 48) if hi else self.rnd.uniform(25, 70)
            mat = self.glass_t if hi and self.rnd.random() < 0.6 else (self.office if hi else self.homes)
            box("b", (x, y, z), (w, self.rnd.uniform(20, 50), h), mat, rot_z=self.rnd.uniform(-0.08, 0.08))
            if hi and self.rnd.random() < 0.3:
                sphere("bcn", (x, y, z + h + 1), 0.9, self.beacon, seg=6)

    def palms(self, xs):
        for x in xs:
            px, py = x, self.rnd.uniform(60, 110)
            h = self.rnd.uniform(9, 14)
            cyl("trunk", (px, py, CITY_Z + 18), 0.3, 0.2, h, self.palm, seg=6)
            for k in range(8):
                a = k / 8 * math.tau
                o = sphere("leaf", (px + math.cos(a) * 1.6, py + math.sin(a) * 1.6, CITY_Z + 18 + h), 1.0, self.palm, seg=8, scale=(2.6, 0.5, 0.15))
                o.rotation_euler = (0, 0.35, a)


# ------------------------------------------------------------------ the scene


SKIES = {
    # sky elevation (deg), sun rotation (deg), world strength, sun lamp strength and colour, exposure
    "sunset": dict(elev=1.5, rot=15, world=1.0, sun=2.5, suncol=(1.0, 0.58, 0.32), exposure=-1.8),
    "dusk": dict(elev=-2.5, rot=200, world=1.0, sun=0.0, suncol=(1, 1, 1), exposure=0.2),
    "night": dict(elev=-7.0, rot=200, world=0.6, sun=0.0, suncol=(1, 1, 1), exposure=1.9),
}


def build(city, a):
    global CITY_Z
    bpy.ops.wm.read_factory_settings(use_empty=True)
    cfg = CITIES[city]
    CITY_Z = cfg.get("z", -26.0)  # cities with close buildings sit only a little below the terrace
    rnd = random.Random(sum(map(ord, city)))
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    if not a["cpu"]:
        try:
            prefs = bpy.context.preferences.addons["cycles"].preferences
            for dt in ("OPTIX", "CUDA", "HIP", "ONEAPI", "METAL"):
                try:
                    prefs.compute_device_type = dt
                except Exception:
                    continue
                prefs.get_devices()
                if [d for d in prefs.devices if d.type == dt]:
                    for d in prefs.devices:
                        d.use = d.type == dt
                    sc.cycles.device = "GPU"
                    break
        except Exception:
            pass
    sc.cycles.samples = a["samples"]
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 4
    sc.cycles.caustics_reflective = False
    sc.cycles.caustics_refractive = False
    sc.render.resolution_x, sc.render.resolution_y = a["res"]
    sc.render.resolution_percentage = 100
    sc.view_settings.view_transform = "AgX"
    try:
        sc.view_settings.look = "AgX - Medium High Contrast"
    except Exception:
        pass
    sky = SKIES[cfg["mood"]]
    sc.view_settings.exposure = sky["exposure"]
    EMIT_K[0] = min(1.3, 2 ** (-sky["exposure"]) * 1.2)

    # sky
    w = bpy.data.worlds.new("w")
    sc.world = w
    w.use_nodes = True
    nt = w.node_tree
    bg = nt.nodes["Background"]
    st = nt.nodes.new("ShaderNodeTexSky")
    st.sky_type = "MULTIPLE_SCATTERING"
    st.sun_elevation = math.radians(sky["elev"])
    st.sun_rotation = math.radians(sky["rot"])
    st.sun_disc = cfg["mood"] == "sunset"
    st.sun_size = math.radians(1.2)
    st.air_density = 1.4
    st.aerosol_density = 1.8 if cfg["mood"] == "sunset" else 1.2
    nt.links.new(st.outputs["Color"], bg.inputs["Color"])
    bg.inputs["Strength"].default_value = sky["world"]
    if sky["sun"] > 0:
        sd = bpy.data.lights.new("sun", "SUN")
        sd.energy = sky["sun"]
        sd.color = sky["suncol"]
        sd.angle = math.radians(1.5)
        so = bpy.data.objects.new("sun", sd)
        sc.collection.objects.link(so)
        el, ro = math.radians(sky["elev"] + 3), math.radians(sky["rot"])
        d = Vector((math.sin(ro) * math.cos(el), math.cos(ro) * math.cos(el), math.sin(el)))
        so.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()

    dist = cfg.get("dist", 900.0)
    kit = Kit(cfg["mood"], rnd, dist)
    # the terrace: court floor in the city's court colour, white lines, a glass railing, floodlights
    court = principled("court", cfg["court"], rough=0.85)
    box("terrace", (0, -10, -1), (60, 50, 1), court)
    line = principled("line", (0.95, 0.96, 0.98), rough=0.6)
    box("l1", (0, 7, 0), (60, 0.1, 0.01), line)
    box("l2", (0, 3, 0), (0.1, 8, 0.01), line)
    for s in (-1, 1):
        box("ls", (s * 5, 4, 0), (0.1, 22, 0.01), line)
    box("edge", (0, 14.6, -2), (60, 1.0, 2.0), principled("edge", (0.08, 0.09, 0.1), rough=0.4, metal=0.6))
    glass = principled("railglass", (0.8, 0.9, 0.95), rough=0.05)
    set_in(glass.node_tree.nodes["Principled BSDF"], ["Transmission Weight"], 0.95)
    box("rail", (0, 15, 0), (60, 0.05, 1.05), glass)
    for k in range(-6, 7):
        box("post", (k * 4.5, 15, 0), (0.08, 0.08, 1.1), kit.iron)
    for s in (-1, 1):
        box("pole", (s * 6.2, 13.5, 0), (0.18, 0.18, 9), principled("pole", (0.1, 0.1, 0.11), rough=0.4, metal=0.7))
        lampm = principled("flood", (1, 1, 1), emit=(1.0, 0.97, 0.9), emit_strength=40)
        box("lamph", (s * 5.9, 13.5, 9), (1.4, 0.6, 0.4), lampm)
        ld = bpy.data.lights.new("floodl", "AREA")
        ld.energy = 420 * 2 ** (-sky["exposure"])
        ld.size = 1.2
        ld.color = (1.0, 0.95, 0.86)
        lo = bpy.data.objects.new("floodl", ld)
        sc.collection.objects.link(lo)
        lo.location = (s * 5.9, 13.0, 8.6)
        dd = Vector((s * -3, -10, -8.6))
        lo.rotation_euler = dd.to_track_quat("-Z", "Y").to_euler()
        lo.visible_camera = False

    # below the terrace: water or the city's ground
    if cfg.get("water"):
        water = principled("water", (0.02, 0.05, 0.08), rough=0.06)
        nt2 = water.node_tree
        b = nt2.nodes["Principled BSDF"]
        nz = nt2.nodes.new("ShaderNodeTexNoise")
        nz.inputs["Scale"].default_value = 0.08
        nz.inputs["Detail"].default_value = 6
        bump = nt2.nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = 0.25
        nt2.links.new(nz.outputs["Fac"], bump.inputs["Height"])
        nt2.links.new(bump.outputs["Normal"], b.inputs["Normal"])
        box("water", (0, 1500, CITY_Z - 0.5), (12000, 3000, 0.5), water)
        box("shore", (0, dist * 0.55 + 1500, CITY_Z - 0.4), (12000, 3000, 0.6), kit.dark)
    else:
        box("ground", (0, 1500, CITY_Z - 0.5), (12000, 3200, 0.5), kit.dark)
        # a carpet of distant street lights
        lamp = principled("street", (1, 0.8, 0.5), emit=(1.0, 0.75, 0.45), emit_strength=2 + 6 * kit.night)
        for k in range(400):
            y = rnd.uniform(60, dist * 2.5)
            x = rnd.uniform(-1 - y * 1.1, 1 + y * 1.1)
            sphere("sl", (x, y, CITY_Z + 0.5), 0.8 + y * 0.001, lamp, seg=6)

    # landmarks and the city
    avoid = []
    for kind, x, kw in cfg["parts"]:
        getattr(kit, kind)(x, **kw)
        avoid.append((x - 140, x + 140))
    kit.skyline(cfg["density"], cfg["tall"], avoid)
    if cfg.get("palms"):
        kit.palms([rnd.uniform(-120, -30) for _ in range(4)] + [rnd.uniform(30, 120) for _ in range(4)])

    # camera on the terrace, looking a little up at the skyline
    cd = bpy.data.cameras.new("cam")
    cd.lens = 38
    cd.sensor_fit = "VERTICAL"
    cd.sensor_height = 36
    cd.clip_end = 20000
    cam = bpy.data.objects.new("cam", cd)
    sc.collection.objects.link(cam)
    sc.camera = cam
    cam.location = (0, -1, 1.7)
    cam.rotation_euler = (math.radians(90 + 3.2), 0, 0)

    # light grading: bloom and a soft vignette
    ng = bpy.data.node_groups.new("post", "CompositorNodeTree")
    ng.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    rl = ng.nodes.new("CompositorNodeRLayers")
    gl = ng.nodes.new("CompositorNodeGlare")
    gl.inputs["Type"].default_value = "Bloom"
    set_in(gl, "Threshold", 0.9)
    set_in(gl, "Strength", 0.5)
    set_in(gl, "Size", 0.5)
    out = ng.nodes.new("NodeGroupOutput")
    ng.links.new(rl.outputs["Image"], gl.inputs["Image"])
    ng.links.new(gl.outputs["Image"], out.inputs[0])
    sc.compositing_node_group = ng
    sc.render.use_compositing = True
    return sc


def render(city, a):
    sc = build(city, a)
    os.makedirs(a["out"], exist_ok=True)
    im = sc.render.image_settings
    im.media_type = "IMAGE"
    im.file_format = "JPEG"
    im.quality = 84
    sc.render.filepath = os.path.join(os.path.abspath(a["out"]), f"city_{slug(city)}.jpg")
    print(f"PorTres: rendering {city}", flush=True)
    bpy.ops.render.render(write_still=True)
    print(f"PorTres: {city} done -> {sc.render.filepath}", flush=True)


if __name__ == "__main__":
    a = args_()
    todo = list(CITIES) if a["all"] else [a["city"]]
    if todo == [None] or any(c not in CITIES for c in todo):
        print("PorTres: give --city one of", ", ".join(CITIES), "or --all")
        sys.exit(1)
    for c in todo:
        render(c, a)

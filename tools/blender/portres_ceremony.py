"""PorTres: title ceremony clips (Blender 5.3, Cycles). One script for the nine titled divisions, the Club Cup and the Regional Open.

Each clip is 8 s (240 frames, 30 fps), 540x960, H.264 MP4, no sound and no text (the game adds the titles and the music).
The look grows with the rank of the title (see DIVISIONS below and the project doc `claude/portres-blender-animacje.md`):
  tour     PT Rise, Bronze, Silver, Gold    warm podium on the court
  premier  PT Platinum, Premier II, I       night arena, moving beams, spark fountains
  slam     Grand Slam Cup                   burgundy and gold, the cup rises out of the stage, fire columns, confetti cannons
  finals   Season Finals                    black and gold, globe with wings, fireworks
  home     Club Cup, Regional Open          5 s: a small cup with a walnut foot on the court; bulbs on a string / floodlights
The cup's metal follows the division's name (owner, 2026-12-16): bronze, silver, gold, platinum.
Timeline (same in every clip): 0-1.5 s reveal in the dark, 1.5 s the lights snap on, then the hero shot. The last 3 s (from 5.0 s)
also work alone: the game shows only them for a repeat title.

Run (Blender 5.3 installed; a graphics card is found by itself):
  blender -b -P portres_ceremony.py -- --division gold --out ./clips
  blender -b -P portres_ceremony.py -- --all --out ./clips
Options: --frames 0-239   --res 540x960   --samples 32   --png (frames as PNG, for checking)   --cpu   --fast (with --samples 7: fine on a computer without a graphics card)
Output: <out>/ceremony_<division>.mp4 (put the files in public/assets/ceremony/ of the game).
"""
import math
import os
import random
import sys
import zlib

import bpy
import bmesh
from mathutils import Euler, Vector

# ------------------------------------------------------------------ the nine titles

DIVISIONS = {
    # level, step inside the level (0 = least splendour), cup metal, accent (band, light colour), cup top
    "rise": dict(level="tour", step=0, metal="steel", accent=(0.18, 0.75, 0.44), top="open"),
    "bronze": dict(level="tour", step=1, metal="bronze", accent=(0.80, 0.50, 0.20), top="lid"),
    "silver": dict(level="tour", step=2, metal="silver", accent=(0.62, 0.74, 0.92), top="lid"),
    "gold": dict(level="tour", step=3, metal="gold", accent=(0.96, 0.77, 0.26), top="lid_wreath"),
    "platinum": dict(level="premier", step=0, metal="platinum", accent=(0.62, 0.48, 1.00), top="ball"),
    "p2": dict(level="premier", step=1, metal="platinum", accent=(0.55, 0.42, 1.00), top="racket"),
    "p1": dict(level="premier", step=2, metal="platinum", accent=(1.00, 0.80, 0.35), top="racket_ball"),
    "major": dict(level="slam", step=0, metal="gold", accent=(0.62, 0.10, 0.22), top="globe"),
    "finals": dict(level="finals", step=0, metal="gold", accent=(1.00, 0.82, 0.40), top="globe_wings"),
    # the two small titles (1.1): a shorter clip, the lights snap on early
    "club": dict(level="home", step=0, metal="steel", accent=(0.93, 0.36, 0.10), top="open", tier=0, handles=False, last=149, on=18),
    "regional": dict(level="home", step=1, metal="silver", accent=(0.10, 0.52, 0.62), top="open", tier=1, last=149, on=18),
}
METALS = {  # linear base colour, roughness
    "steel": ((0.78, 0.80, 0.83), 0.14),
    "bronze": ((0.78, 0.46, 0.26), 0.22),
    "silver": ((0.95, 0.95, 0.96), 0.10),
    "gold": ((1.00, 0.78, 0.34), 0.16),
    "platinum": ((0.84, 0.86, 0.90), 0.07),
}
FPS = 30
LAST = 239
ON = 45  # the lights snap on (1.5 s)
SHORT_FROM = 150  # the repeat cut starts here (5.0 s)

# ------------------------------------------------------------------ arguments


def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    a = dict(division=None, all=False, out="./clips", frames=None, res=(540, 960), samples=32, png=False, cpu=False, fast=False)
    i = 0
    while i < len(argv):
        k = argv[i]
        if k == "--division":
            a["division"] = argv[i + 1]; i += 1
        elif k == "--all":
            a["all"] = True
        elif k == "--out":
            a["out"] = argv[i + 1]; i += 1
        elif k == "--frames":
            f0, f1 = argv[i + 1].split("-"); a["frames"] = (int(f0), int(f1)); i += 1
        elif k == "--res":
            w, h = argv[i + 1].lower().split("x"); a["res"] = (int(w), int(h)); i += 1
        elif k == "--samples":
            a["samples"] = int(argv[i + 1]); i += 1
        elif k == "--png":
            a["png"] = True
        elif k == "--fast":
            a["fast"] = True
        elif k == "--cpu":
            a["cpu"] = True
        i += 1
    return a


# ------------------------------------------------------------------ helpers


def lin(c):
    f = lambda v: ((v + 0.055) / 1.055) ** 2.4 if v > 0.04045 else v / 12.92
    return (f(c[0]), f(c[1]), f(c[2]), 1.0)


def set_in(node, names, value):
    for n in names if isinstance(names, (list, tuple)) else [names]:
        if n in node.inputs:
            node.inputs[n].default_value = value
            return


def principled(name, col, rough=0.5, metal=0.0, coat=0.0, srgb=True, emit=None, emit_strength=0.0, sheen=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    set_in(b, "Base Color", lin(col) if srgb else (*col, 1.0))
    set_in(b, "Roughness", rough)
    set_in(b, "Metallic", metal)
    set_in(b, ["Coat Weight", "Clearcoat"], coat)
    set_in(b, ["Sheen Weight", "Sheen"], sheen)
    if emit is not None:
        set_in(b, ["Emission Color", "Emission"], lin(emit))
        set_in(b, "Emission Strength", emit_strength)
    return m


def emission(name, col, strength, transparent=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    e = nt.nodes.new("ShaderNodeEmission")
    e.inputs["Color"].default_value = lin(col)
    e.inputs["Strength"].default_value = strength
    if transparent > 0:
        t = nt.nodes.new("ShaderNodeBsdfTransparent")
        mx = nt.nodes.new("ShaderNodeMixShader")
        mx.inputs["Fac"].default_value = transparent
        nt.links.new(e.outputs[0], mx.inputs[1])
        nt.links.new(t.outputs[0], mx.inputs[2])
        nt.links.new(mx.outputs[0], out.inputs["Surface"])
    else:
        nt.links.new(e.outputs[0], out.inputs["Surface"])
    return m, e.inputs["Strength"]


def walnut_material(rough=0.28, coat=0.6):
    """Dark polished wood with a grain round the foot of the small cups."""
    m = principled("walnut", (0.20, 0.09, 0.04), rough=rough, coat=coat)
    nt = m.node_tree
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (2.0, 14.0, 3.0)
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = 9.0
    nz.inputs["Detail"].default_value = 4.0
    rp = nt.nodes.new("ShaderNodeValToRGB")
    rp.color_ramp.elements[0].position, rp.color_ramp.elements[1].position = 0.38, 0.66
    rp.color_ramp.elements[0].color, rp.color_ramp.elements[1].color = lin((0.22, 0.10, 0.045)), lin((0.46, 0.24, 0.11))
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], nz.inputs["Vector"])
    nt.links.new(nz.outputs["Fac"], rp.inputs["Fac"])
    nt.links.new(rp.outputs["Color"], nt.nodes["Principled BSDF"].inputs["Base Color"])
    return m


def beam_material(name, col):
    """A soft light shaft: emission that fades towards the cone's edges, mostly transparent. Returns (material, amount socket)."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = lin(col)
    em.inputs["Strength"].default_value = 1.0
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    lw = nt.nodes.new("ShaderNodeLayerWeight")
    lw.inputs["Blend"].default_value = 0.5
    inv = nt.nodes.new("ShaderNodeMath")
    inv.operation = "SUBTRACT"
    inv.inputs[0].default_value = 1.0
    nt.links.new(lw.outputs["Facing"], inv.inputs[1])
    mul = nt.nodes.new("ShaderNodeMath")
    mul.operation = "MULTIPLY"
    mul.inputs[1].default_value = 0.0
    nt.links.new(inv.outputs[0], mul.inputs[0])
    mx = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(mul.outputs[0], mx.inputs["Fac"])
    nt.links.new(tr.outputs[0], mx.inputs[1])
    nt.links.new(em.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], out.inputs["Surface"])
    return m, mul.inputs[1]


def obj(name, mesh, mat=None, parent=None):
    o = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(o)
    if mat:
        o.data.materials.append(mat)
    if parent:
        o.parent = parent
    return o


def mesh_from(name, build):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    build(bm)
    bm.to_mesh(me)
    bm.free()
    return me


def smooth(o, angle=40):
    for p in o.data.polygons:
        p.use_smooth = True
    try:
        o.data.set_sharp_from_angle(angle=math.radians(angle))
    except Exception:
        pass
    return o


def lathe(name, prof, mat, parent=None, steps=128):
    def build(bm):
        vs = [bm.verts.new((r, 0, z)) for r, z in prof]
        for a, b in zip(vs, vs[1:]):
            bm.edges.new((a, b))
        bmesh.ops.spin(bm, geom=list(bm.verts) + list(bm.edges), cent=(0, 0, 0), axis=(0, 0, 1), angle=math.tau, steps=steps)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return smooth(obj(name, mesh_from(name, build), mat, parent))


def sphere(name, r, mat, loc=(0, 0, 0), parent=None, seg=48, scale=None):
    o = smooth(obj(name, mesh_from(name, lambda bm: bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=r)), mat, parent))
    o.location = loc
    if scale:
        o.scale = scale
    return o


def torus(name, R, r, mat, loc=(0, 0, 0), rot=(0, 0, 0), parent=None):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=128, minor_segments=12, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    if parent:
        o.parent = parent
    return o


def box(name, size, loc, mat, parent=None, bevel=0.0):
    def build(bm):
        bmesh.ops.create_cube(bm, size=1.0)
        for v in bm.verts:
            v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    o = obj(name, mesh_from(name, build), mat, parent)
    o.location = loc
    if bevel:
        b = o.modifiers.new("bev", "BEVEL")
        b.width = bevel
        b.segments = 3
    return o


def look_at(o, target):
    d = Vector(target) - Vector(o.location)
    o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()


def area_light(name, loc, target, energy, size, col=(1, 1, 1), size_y=None):
    d = bpy.data.lights.new(name, "AREA")
    d.energy, d.size, d.color = energy, size, col
    if size_y is not None:
        d.shape = "RECTANGLE"
        d.size_y = size_y
    o = bpy.data.objects.new(name, d)
    bpy.context.scene.collection.objects.link(o)
    o.location = loc
    look_at(o, target)
    o.visible_camera = False
    return o


def key(o, f, loc=True, rot=True, scale=False):
    if loc:
        o.keyframe_insert("location", frame=f)
    if rot:
        o.keyframe_insert("rotation_euler", frame=f)
    if scale:
        o.keyframe_insert("scale", frame=f)


def keyval(sock, value, f):
    sock.default_value = value
    sock.keyframe_insert("default_value", frame=f)


def smoothstep(a, b, x):
    t = min(max((x - a) / (b - a), 0.0), 1.0)
    return t * t * (3 - 2 * t)


def ease_in_out(x):
    x = min(max(x, 0.0), 1.0)
    return 4 * x ** 3 if x < 0.5 else 1 - (-2 * x + 2) ** 3 / 2


def ease_out(x, p=3):
    x = min(max(x, 0.0), 1.0)
    return 1 - (1 - x) ** p


# ------------------------------------------------------------------ render setup


def setup(args):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    if not args["cpu"]:
        try:
            prefs = bpy.context.preferences.addons["cycles"].preferences
            for dt in ("OPTIX", "CUDA", "HIP", "ONEAPI", "METAL"):
                try:
                    prefs.compute_device_type = dt
                except Exception:
                    continue
                prefs.get_devices()
                devs = [d for d in prefs.devices if d.type == dt]
                if devs:
                    for d in prefs.devices:
                        d.use = d.type == dt
                    sc.cycles.device = "GPU"
                    print("PorTres: rendering on", dt, [d.name for d in devs], flush=True)
                    break
        except Exception as e:
            print("PorTres: no GPU, CPU it is", e, flush=True)
    sc.cycles.samples = args["samples"]
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.adaptive_threshold = 0.03
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 6
    sc.cycles.diffuse_bounces = 2
    sc.cycles.glossy_bounces = 3
    sc.cycles.transparent_max_bounces = 12
    sc.cycles.caustics_reflective = False
    sc.cycles.caustics_refractive = False
    sc.cycles.blur_glossy = 1.0
    if args["fast"]:
        sc.cycles.max_bounces = 4
        sc.cycles.transparent_max_bounces = 6
        sc.cycles.denoising_prefilter = "FAST"
        sc.cycles.denoising_quality = "BALANCED"
    sc.render.resolution_x, sc.render.resolution_y = args["res"]
    sc.render.resolution_percentage = 100
    sc.render.fps = FPS
    sc.render.use_motion_blur = True
    sc.render.motion_blur_shutter = 0.5
    sc.render.use_persistent_data = True
    sc.view_settings.view_transform = "AgX"
    try:
        sc.view_settings.look = "AgX - Medium High Contrast"
    except Exception:
        pass
    w = bpy.data.worlds.new("w")
    sc.world = w
    w.use_nodes = True
    # studio surroundings seen only in reflections (the camera still sees black): warm above, dark below
    nt = w.node_tree
    bg = nt.nodes["Background"]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.42
    ramp.color_ramp.elements[0].color = (0.004, 0.004, 0.005, 1)
    ramp.color_ramp.elements[1].position = 0.75
    ramp.color_ramp.elements[1].color = (0.30, 0.26, 0.20, 1)
    mapr = nt.nodes.new("ShaderNodeMapRange")
    mapr.inputs["From Min"].default_value = -1.0
    mapr.inputs["From Max"].default_value = 1.0
    lp = nt.nodes.new("ShaderNodeLightPath")
    mixc = nt.nodes.new("ShaderNodeMix")
    mixc.data_type = "RGBA"
    nt.links.new(tc.outputs["Generated"], sep.inputs[0])
    nt.links.new(sep.outputs["Z"], mapr.inputs["Value"])
    nt.links.new(mapr.outputs["Result"], ramp.inputs["Fac"])
    nt.links.new(lp.outputs["Is Camera Ray"], mixc.inputs["Factor"])
    nt.links.new(ramp.outputs["Color"], mixc.inputs[6])
    mixc.inputs[7].default_value = (0, 0, 0, 1)
    nt.links.new(mixc.outputs[2], bg.inputs["Color"])
    bg.inputs["Strength"].default_value = 1.0
    # compositor: bloom and a soft vignette
    ng = bpy.data.node_groups.new("portres_post", "CompositorNodeTree")
    ng.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    rl = ng.nodes.new("CompositorNodeRLayers")
    gl = ng.nodes.new("CompositorNodeGlare")
    gl.inputs["Type"].default_value = "Bloom"
    set_in(gl, "Threshold", 0.85)
    set_in(gl, "Strength", 0.55)
    set_in(gl, "Size", 0.55)
    el = ng.nodes.new("CompositorNodeEllipseMask")
    el.inputs["Position"].default_value = (0.5, 0.47, 0) if len(el.inputs["Position"].default_value) == 3 else (0.5, 0.47)
    el.inputs["Size"].default_value = (1.05, 0.95, 0) if len(el.inputs["Size"].default_value) == 3 else (1.05, 0.95)
    el.inputs["Value"].default_value = 1.0
    bl = ng.nodes.new("CompositorNodeBlur")
    bl.inputs["Size"].default_value = (args["res"][0] * 0.18, args["res"][0] * 0.18, 0) if len(bl.inputs["Size"].default_value) == 3 else (args["res"][0] * 0.18, args["res"][0] * 0.18)
    ma = ng.nodes.new("ShaderNodeMath")
    ma.operation = "MULTIPLY_ADD"
    ma.inputs[1].default_value = 0.42
    ma.inputs[2].default_value = 0.58
    mix = ng.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.blend_type = "MULTIPLY"
    mix.inputs["Factor"].default_value = 1.0
    out = ng.nodes.new("NodeGroupOutput")
    L = ng.links.new
    L(rl.outputs["Image"], gl.inputs["Image"])
    L(el.outputs["Mask"], bl.inputs["Image"])
    L(bl.outputs["Image"], ma.inputs[0])
    L(gl.outputs["Image"], mix.inputs[6])
    L(ma.outputs[0], mix.inputs[7])
    L(mix.outputs[2], out.inputs[0])
    sc.compositing_node_group = ng
    sc.render.use_compositing = True
    sc.frame_start, sc.frame_end = 0, LAST
    return sc


# ------------------------------------------------------------------ the cup


def build_cup(div, mats):
    """The cup of `div`, standing on z=0 (put it on the podium). Shapes follow the trophy cabinet (src/art/cupArt.ts)."""
    d = DIVISIONS[div]
    M, MB, PIANO, ACC = mats["metal"], mats["metal_br"], mats["piano"], mats["accent"]
    root = bpy.data.objects.new("Cup", None)
    bpy.context.scene.collection.objects.link(root)
    tier = d.get("tier", list(DIVISIONS).index(div))
    base_h = 0.10 + 0.006 * tier
    foot = mats["walnut"] if d["level"] == "home" else PIANO
    lathe("base", [(0.0, 0.0), (0.118, 0.0), (0.118, 0.006), (0.104, base_h), (0.0, base_h)], foot, root)
    lathe("band", [(0.1145, base_h * 0.4), (0.1145, base_h * 0.4 + 0.014), (0.110, base_h * 0.4 + 0.014), (0.110, base_h * 0.4)], ACC, root)
    lathe("cap", [(0.0, base_h), (0.096, base_h), (0.096, base_h + 0.006), (0.080, base_h + 0.020), (0.0, base_h + 0.020)], M, root)
    b = base_h + 0.020
    stem = 0.10 + 0.012 * min(tier, 6)  # taller cups up the ranks
    prof = [(0.0, b), (0.072, b), (0.072, b + 0.010), (0.050, b + 0.026), (0.024, b + 0.046), (0.017, b + stem), (0.019, b + stem + 0.015),
            (0.034, b + stem + 0.025), (0.019, b + stem + 0.035), (0.017, b + stem + 0.050)]
    w = b + stem + 0.050
    prof += [(0.030, w + 0.018), (0.068, w + 0.048), (0.098, w + 0.090), (0.112, w + 0.135), (0.116, w + 0.168), (0.124, w + 0.182),
             (0.124, w + 0.188), (0.110, w + 0.188)]
    lathe("cup", prof, M, root)
    lip = w + 0.188
    # handles
    for s in (-1, 1) if d.get("handles", True) else ():
        cu = bpy.data.curves.new("handle", "CURVE")
        cu.dimensions = "3D"
        cu.bevel_depth = 0.0075
        cu.bevel_resolution = 6
        cu.resolution_u = 24
        sp = cu.splines.new("BEZIER")
        sp.bezier_points.add(2)
        pts = [(s * 0.112, 0, w + 0.150), (s * 0.205, 0, w + 0.120), (s * 0.050, 0, w + 0.034)]
        hs = [((s * 0.10, 0, w + 0.14), (s * 0.13, 0, w + 0.17)), ((s * 0.215, 0, w + 0.18), (s * 0.195, 0, w + 0.06)), ((s * 0.14, 0, w + 0.018), (s * 0.03, 0, w + 0.036))]
        for bp, p, (hl, hr) in zip(sp.bezier_points, pts, hs):
            bp.co = p
            bp.handle_left, bp.handle_right = hl, hr
            bp.handle_left_type = bp.handle_right_type = "FREE"
        ho = bpy.data.objects.new("handle", cu)
        bpy.context.scene.collection.objects.link(ho)
        ho.data.materials.append(M)
        ho.parent = root
    # ribbon in the accent colour round the bowl's waist
    lathe("ribbon", [(0.0995, w + 0.085), (0.1045, w + 0.096), (0.1065, w + 0.108), (0.1025, w + 0.108), (0.0975, w + 0.096), (0.0950, w + 0.085)], ACC, root)
    top = d["top"]
    z = lip
    if top != "open":
        lathe("lid", [(0.110, z), (0.104, z + 0.012), (0.080, z + 0.040), (0.040, z + 0.060), (0.016, z + 0.068), (0.016, z + 0.082),
                      (0.026, z + 0.088), (0.0, z + 0.090)], M, root)
        z += 0.090
    if top in ("lid", "lid_wreath"):
        sphere("knob", 0.022, MB, (0, 0, z + 0.020), root)
    if top == "lid_wreath":
        for i in range(24):  # laurel leaves round the foot of the bowl
            a = i / 24 * math.tau
            for k in (0, 1):
                l = sphere("leaf", 0.012, M, (math.cos(a) * 0.050, math.sin(a) * 0.050, w + 0.035 + k * 0.016), root, seg=12,
                           scale=(1.0, 0.45, 0.28))
                l.rotation_euler = (0, math.radians(-50 + 20 * k), a + math.pi / 2)
    if top == "ball":
        sphere("ball", 0.040, MB, (0, 0, z + 0.045), root)
        torus("seam", 0.0405, 0.0022, M, (0, 0, z + 0.045), (math.radians(70), 0, 0), root)
    if top in ("racket", "racket_ball"):
        head = sphere("racket", 0.060, PIANO, (0, 0, z + 0.115), root, seg=48, scale=(1.0, 0.16, 1.2))
        lathe("throat", [(0.010, z), (0.014, z + 0.030), (0.020, z + 0.045), (0.0, z + 0.045)], M, root)
        torus("rim", 0.061, 0.0055, M, (0, 0, z + 0.115), (math.radians(90), 0, 0), root).scale = (1.0, 1.2, 1.0)
        if top == "racket_ball":
            gold = principled("ballgold", (1.0, 0.78, 0.34), rough=0.15, metal=1.0, srgb=False)
            sphere("goldball", 0.026, gold, (0, 0, z + 0.115), root)
    if top in ("globe", "globe_wings"):
        g = z + 0.052
        sphere("globe", 0.050, MB, (0, 0, g), root, seg=64)
        for ang in (0, 60, 120):
            torus("meridian", 0.0535, 0.0026, M, (0, 0, g), (math.radians(90), 0, math.radians(ang)), root)
        torus("equator", 0.0535, 0.0026, M, (0, 0, g), (0, 0, 0), root)
        if top == "globe_wings":
            for s in (-1, 1):
                for i in range(7):  # feathers fanned out from behind the globe
                    ln = 0.30 - i * 0.026
                    f = sphere("feather", 0.5, M, (0, 0, 0), root, seg=16, scale=(ln / 2, 0.006, 0.020))
                    ang = math.radians(8 + i * 11)
                    f.location = (s * (0.045 + math.cos(ang) * ln / 2), 0.03, g - 0.05 + math.sin(ang) * ln / 2)
                    f.rotation_euler = (0, s * -ang, 0)
        z = g + 0.05
    return root, z


# ------------------------------------------------------------------ the scene


def build(div, args):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = setup(args)
    d = DIVISIONS[div]
    level, step = d["level"], d["step"]
    home = level == "home"
    last, on_f = d.get("last", LAST), d.get("on", ON)
    rnd = random.Random(zlib.crc32(div.encode()))  # the same scene in every run, so a clip can be rendered in parts
    acc = d["accent"]
    mcol, mrough = METALS[d["metal"]]
    mats = dict(
        metal=principled("metal", mcol, rough=mrough, metal=1.0, srgb=False),
        metal_br=principled("metal_br", mcol, rough=min(0.4, mrough + 0.16), metal=1.0, srgb=False),
        piano=principled("piano", (0.012, 0.012, 0.014), rough=0.06, coat=1.0, srgb=False),
        accent=principled("accent", acc, rough=0.25, coat=1.0, metal=0.2),
        walnut=walnut_material(),
    )
    PODIUM = 0.06
    cup, cup_top = build_cup(div, mats)
    cup.location = (0, 0, PODIUM)

    # ---- stage
    if level == "tour":
        floor = principled("turf", (0.010, 0.045, 0.20), rough=0.95, sheen=0.1)
        stage_col = (1.0, 0.86, 0.66)
        bokeh_cols = [(1.0, 0.82, 0.45), (1.0, 0.95, 0.85), acc]
    elif home:
        floor = principled("turf", (0.04, 0.30, 0.38) if step == 0 else (0.03, 0.16, 0.42), rough=0.95, sheen=0.1)
        stage_col = (1.0, 0.84, 0.62) if step == 0 else (0.92, 0.95, 1.0)
        bokeh_cols = [(1.0, 0.72, 0.35), (1.0, 0.86, 0.6), acc] if step == 0 else [(0.75, 0.87, 1.0), (1.0, 0.95, 0.85), acc]
    elif level == "premier":
        floor = principled("floor", (0.010, 0.010, 0.020), rough=0.16, srgb=False)
        stage_col = (0.85, 0.80, 1.0)
        bokeh_cols = [(0.70, 0.55, 1.0), (0.55, 0.75, 1.0), (1.0, 1.0, 1.0)]
    elif level == "slam":
        floor = principled("floor", (0.020, 0.004, 0.008), rough=0.14, srgb=False)
        stage_col = (1.0, 0.80, 0.60)
        bokeh_cols = [(1.0, 0.75, 0.40), (0.9, 0.25, 0.35), (1.0, 0.95, 0.85)]
    else:
        floor = principled("floor", (0.010, 0.011, 0.014), rough=0.18, srgb=False)
        stage_col = (1.0, 0.86, 0.62)
        bokeh_cols = [(1.0, 0.82, 0.45), (1.0, 0.95, 0.85), (0.95, 0.65, 0.25)]
    box("floor", (40, 40, 0.01), (0, 0, -0.005), floor)
    if level == "tour" or home:
        line = principled("line", (0.92, 0.94, 0.97), rough=0.7)
        box("line", (8, 0.04, 0.004), (0, 0.9, 0.002), line)
        box("line2", (0.04, 8, 0.004), (0, 4.9, 0.002), line)
    podium = lathe("podium", [(0.0, 0.0), (0.52, 0.0), (0.52, PODIUM - 0.004), (0.515, PODIUM), (0.0, PODIUM)], walnut_material(0.62, 0.0) if home else mats["piano"])
    led_m, led_s = emission("led", acc if level in ("premier", "slam") else stage_col, 0.0)
    torus("ledring", 0.522, 0.0035, led_m, (0, 0, PODIUM - 0.012))
    # far bokeh (stadium lights, camera flashes)
    bok = [emission(f"bok{i}", c, 14 + 6 * i)[0] for i, c in enumerate(bokeh_cols)]
    n_bok = {"home": 14 + 18 * step, "tour": 50 + 10 * step, "premier": 70, "slam": 90, "finals": 80}[level]
    flashes = []
    for i in range(n_bok):
        a = rnd.uniform(math.radians(35), math.radians(145))
        r = rnd.uniform(6, 14)
        o = sphere("bok", rnd.uniform(0.02, 0.06), rnd.choice(bok), (math.cos(a) * r, math.sin(a) * r, rnd.uniform(0.6, 4.5)), seg=10)
        if i % 9 == 0:
            flashes.append(o)

    if home and step == 0:  # bulbs on strings over the club's court
        bulb = emission("bulb", (1.0, 0.70, 0.34), 34)[0]
        for x0, x1, y, z, sag, n in ((-2.6, 2.4, 2.6, 1.55, 0.42, 15), (-2.2, 3.0, 3.6, 1.95, 0.5, 17), (-3.4, 2.8, 4.8, 2.3, 0.45, 19)):
            for i in range(n):
                k = i / (n - 1)
                sphere("bulb", 0.030, bulb, (x0 + (x1 - x0) * k, y, z - sag * 4 * k * (1 - k)), seg=12)
    if home and step == 1:  # floodlights on their masts
        lamp = emission("lamp", (0.86, 0.93, 1.0), 60)[0]
        for x, y, z in ((-1.5, 5.0, 2.05), (1.7, 5.4, 2.25), (-3.0, 8.0, 2.7), (3.3, 8.4, 2.8)):
            for i in range(4):
                for k in (0, 1):
                    sphere("lamp", 0.055, lamp, (x + (i - 1.5) * 0.17, y, z + k * 0.17), seg=12)
            box("mast", (0.04, 0.04, z), (x, y, z / 2), mats["piano"])

    # ---- light
    def softbox(name, loc, size, col):
        def build_(bm):
            bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=0.5)
            for v in bm.verts:
                v.co.x *= size[0]
                v.co.y *= size[1]
        m, s = emission(name, col, 0.0)
        o = obj(name, mesh_from(name, build_), m)
        o.location = loc
        look_at(o, (0, 0, 0.4))
        o.rotation_euler.rotate_axis("X", math.radians(180))
        o.visible_camera = False
        return o, s

    _, sb1 = softbox("sbL", (-1.1, -0.6, 1.0), (0.35, 1.6), (1.0, 0.93, 0.82))
    _, sb2 = softbox("sbR", (1.0, 0.2, 0.9), (0.25, 1.6), (0.85, 0.9, 1.0))
    _, sb3 = softbox("sbTop", (0.0, -0.2, 2.0), (1.4, 1.4), (1.0, 0.96, 0.9))
    rimL = area_light("rimL", (-0.7, 1.0, 0.7), (0, 0, 0.45), 60, 0.08, (1.0, 0.78, 0.5), size_y=1.4)
    rimR = area_light("rimR", (0.75, 0.9, 0.8), (0, 0, 0.45), 60, 0.08, (0.7, 0.8, 1.0), size_y=1.4)
    keyl = area_light("key", (-1.0, -1.2, 1.6), (0, 0, 0.4), 0, 0.9, (1.0, 0.95, 0.88))
    spot_d = bpy.data.lights.new("spot", "SPOT")
    spot_d.spot_size = math.radians(28)
    spot_d.spot_blend = 0.4
    spot_d.shadow_soft_size = 0.05
    spot_d.color = stage_col
    spot = bpy.data.objects.new("spot", spot_d)
    sc.collection.objects.link(spot)
    spot.location = (0, 0.05, 3.2)
    look_at(spot, (0, 0, 0))
    _, sweep_s = softbox("sweep", (-1.2, -0.9, 0.5), (0.06, 1.8), (1.0, 1.0, 1.0))
    sweep = bpy.data.objects["sweep"]

    # light shafts: the main one from the top, more for bigger titles; premier and up sweep them around
    shafts = []
    n_shafts = {"home": 0, "tour": step, "premier": 3 + 2 * step, "slam": 6, "finals": 4}[level]
    shaft_cols = {"home": [stage_col], "tour": [stage_col], "premier": [(0.65, 0.5, 1.0), (0.5, 0.7, 1.0), (1.0, 1.0, 1.0)],
                  "slam": [(1.0, 0.75, 0.45), (0.95, 0.3, 0.35)], "finals": [(1.0, 0.86, 0.6)]}[level]

    def shaft(name, col, r1, depth):
        m, amt = beam_material(name, col)
        me = mesh_from(name, lambda bm: bmesh.ops.create_cone(bm, cap_ends=False, cap_tris=False, segments=48, radius1=r1, radius2=0.03, depth=depth))
        o = obj(name, me, m)
        for p in o.data.polygons:
            p.use_smooth = True
        o.visible_shadow = False
        o.visible_glossy = False
        return o, amt

    main_shaft, main_amt = shaft("beam", stage_col, 0.42, 3.2)
    main_shaft.location = (0, 0.05, 1.6)
    for i in range(n_shafts):
        side = -1 if i % 2 == 0 else 1
        o, amt = shaft(f"shaft{i}", shaft_cols[i % len(shaft_cols)], 0.55, 5.0)
        base = Vector((side * (1.6 + 0.5 * (i // 2)), 2.2 + 0.4 * (i // 2), 3.2))
        shafts.append(dict(o=o, amt=amt, base=base, ph=rnd.uniform(0, math.tau), side=side))

    # ---- effects
    conf_cols = {"rise": [acc, (1, 1, 1)], "bronze": [(0.78, 0.46, 0.26), (1, 0.9, 0.8)], "silver": [(0.95, 0.95, 0.96), (0.6, 0.7, 0.9)],
                 "gold": [(1.0, 0.78, 0.34), (1, 1, 1)], "platinum": [(0.85, 0.87, 0.9), acc], "p2": [(0.85, 0.87, 0.9), acc],
                 "p1": [(0.85, 0.87, 0.9), acc, (1.0, 0.78, 0.34)], "major": [(1.0, 0.78, 0.34), acc, (1, 1, 1)],
                 "club": [acc, (0.95, 0.93, 0.88), (0.10, 0.50, 0.60)], "regional": [acc, (0.95, 0.96, 1.0), (1.0, 0.78, 0.34)],
                 "finals": [(1.0, 0.76, 0.32), (0.95, 0.62, 0.22), (0.92, 0.93, 0.95)]}[div]
    conf_m = [principled(f"conf{i}", c, rough=0.3, metal=1.0, srgb=False) for i, c in enumerate(conf_cols)]
    n_conf = {"home": 90 + 40 * step, "tour": 70 + 35 * step, "premier": 120 + 30 * step, "slam": 220, "finals": 230}[level]
    conf = []
    for i in range(n_conf):
        wdt, hgt = rnd.uniform(0.018, 0.03), rnd.uniform(0.009, 0.014)

        def build_(bm, wdt=wdt, hgt=hgt):
            bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=0.5)
            for v in bm.verts:
                v.co.x *= wdt
                v.co.y *= hgt
        o = obj("conf", mesh_from("conf", build_), rnd.choice(conf_m))
        near = i < n_conf // 8
        cannon = level == "slam" and i % 2 == 0
        conf.append(dict(o=o, x=rnd.uniform(-0.25, 0.35) if near else rnd.uniform(-1.0, 1.0),
                         y=rnd.uniform(-0.9, -0.55) if near else rnd.uniform(-0.6, 1.4),
                         z0=rnd.uniform(1.0, 2.6), vz=rnd.uniform(0.32, 0.55), t0=rnd.uniform(0, 0.8),
                         ph=rnd.uniform(0, math.tau), amp=rnd.uniform(0.02, 0.06), w=[rnd.uniform(-9, 9) for _ in range(3)],
                         cannon=cannon, cx=rnd.choice((-0.9, 0.9)), cvx=rnd.uniform(0.2, 0.7), cvz=rnd.uniform(2.2, 3.2)))

    sparks = []  # premier: cold spark fountains round the podium
    if level == "premier":
        spark_m, _ = emission("spark", (1.0, 0.92, 0.75), 30)
        n_src = 2 + 2 * step
        for s in range(n_src):
            a = math.pi * (0.15 + 0.7 * s / max(1, n_src - 1)) + math.pi
            src = Vector((math.cos(a) * 0.75, math.sin(a) * 0.75 + 0.6, 0.0))
            for i in range(45):
                o = sphere("spark", 0.004, spark_m, (0, 0, -5), seg=6)
                sparks.append(dict(o=o, src=src, life=rnd.uniform(0.5, 0.9), t0=rnd.uniform(0, 0.9),
                                   v=Vector((rnd.uniform(-0.25, 0.25), rnd.uniform(-0.25, 0.25), rnd.uniform(1.6, 2.4)))))
    fires = []  # slam: fire columns
    if level == "slam":
        for i, (x, y) in enumerate([(-1.0, 0.8), (1.0, 0.8), (-1.6, 2.0), (1.6, 2.0)]):
            m, s = emission(f"fire{i}", (1.0, 0.55, 0.15), 0.0, transparent=0.35)
            me = mesh_from("fire", lambda bm: bmesh.ops.create_cone(bm, cap_ends=False, cap_tris=False, segments=24, radius1=0.12, radius2=0.02, depth=1.0))
            o = obj("fire", me, m)
            o.location = (x, y, 0.5)
            fires.append(dict(o=o, s=s, ph=i * 0.7))
            box("nozzle", (0.18, 0.18, 0.08), (x, y, 0.04), mats["piano"])
    bursts = []  # finals: fireworks far behind
    if level == "finals":
        fw_cols = [(1.0, 0.82, 0.45), (1.0, 0.95, 0.85), (1.0, 0.6, 0.3)]
        for b_i, (bx, bz, bt) in enumerate([(-3.0, 3.6, 2.0), (2.6, 3.2, 2.6), (0.3, 4.2, 3.4), (-2.0, 2.8, 4.6), (2.2, 4.0, 5.6), (-0.6, 3.4, 6.6)]):
            m, s = emission(f"fw{b_i}", fw_cols[b_i % 3], 0.0)
            centre = Vector((bx, 9.0, bz))
            pts = []
            for i in range(40):
                dvec = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1))).normalized()
                pts.append((sphere("fwp", 0.03, m, (0, 0, -5), seg=6), dvec))
            bursts.append(dict(c=centre, t=bt, pts=pts, s=s))
    lift = level == "slam"
    if lift:  # the cup comes up through a hole in the stage
        podium.data.materials.clear()
        podium.data.materials.append(mats["piano"])

    # ---- camera
    cd = bpy.data.cameras.new("cam")
    cd.lens = 50
    cd.sensor_fit = "VERTICAL"
    cd.sensor_height = 36
    cd.dof.use_dof = True
    cd.dof.aperture_fstop = 2.4
    cd.dof.aperture_blades = 7
    cam = bpy.data.objects.new("cam", cd)
    sc.collection.objects.link(cam)
    sc.camera = cam
    focus = bpy.data.objects.new("focus", None)
    sc.collection.objects.link(focus)
    cd.dof.focus_object = focus
    H = cup_top  # height of the cup (from its own z=0)

    for f in range(0, last + 1):
        t = f / FPS
        u = ease_in_out(min(1.0, f / (last * 0.753)))  # the main move takes 6 s, then a slow drift
        drift = max(0.0, (f - last * 0.753) / 60)
        if level == "tour":
            ang = math.radians(-35 + 45 * u + 6 * drift)
            dist = 1.55 - 0.15 * u
            hgt = 0.38 + 0.12 * u
            aim = 0.30 + 0.08 * u
        elif home:
            ang = math.radians((28 - 38 * u - 5 * drift) if step == 0 else (-30 + 38 * u + 5 * drift))
            dist = 1.62 - 0.24 * u
            hgt = 0.30 + 0.16 * u
            aim = 0.27 + 0.09 * u
        elif level == "premier":
            ang = math.radians(30 - 40 * u - 5 * drift)
            dist = 1.75 - 0.35 * u
            hgt = 1.10 - 0.55 * u
            aim = 0.25 + 0.12 * u
        elif level == "slam":
            ang = math.radians(-20 + 30 * u + 5 * drift)
            dist = 1.25 + 0.15 * u
            hgt = 0.12 + 0.32 * u
            aim = 0.20 + 0.20 * u
        else:
            ang = math.radians(-42 + 50 * u + 5 * drift)
            dist = 0.82 + 0.56 * u
            hgt = 0.10 + 0.42 * u
            aim = 0.16 + 0.18 * u
        scale_h = H / 0.62  # taller cups: the camera steps back a little
        cam.location = (math.sin(ang) * dist * scale_h, -math.cos(ang) * dist * scale_h, hgt * scale_h)
        look_at(cam, (0, 0, aim * scale_h))
        key(cam, f)
        focus.location = (0, 0, (aim + 0.05) * scale_h)
        key(focus, f, rot=False)
        rise = 0.0
        if lift:
            rise = -(H + PODIUM + 0.05) * (1 - ease_out(min(1.0, max(0.0, (f - 8) / 62)), 3))
        cup.location = (0, 0, PODIUM + rise)
        cup.rotation_euler = (0, 0, math.radians(-15 + 35 * (f / last)))
        key(cup, f)

        on = smoothstep(on_f - 1, on_f + 5, f)
        pre = 0.25 + 0.75 * on
        boost = 1.0 + 0.15 * {"home": -1.6, "tour": step, "premier": 2, "slam": 3, "finals": 3}[level]
        keyval(sb1, 9 * on * boost, f)
        keyval(sb2, 7 * on * boost, f)
        keyval(sb3, 3.5 * on, f)
        keyval(led_s, (16 * on + 22 * math.exp(-max(0, f - on_f) / 3) * on) if (level not in ("tour", "home") or step >= 2) else 0.0, f)
        keyl.data.energy = (100 if home else 140) * on
        keyl.data.keyframe_insert("energy", frame=f)
        spot_d.energy = 420 * on
        spot_d.keyframe_insert("energy", frame=f)
        keyval(main_amt, 0.018 * on, f)
        for r_ in (rimL, rimR):
            r_.data.energy = 70 * pre
            r_.data.keyframe_insert("energy", frame=f)
        if lift and f < on_f:  # light from the hole while the cup comes up
            keyl.data.energy = 60 * smoothstep(5, 30, f)
            keyl.data.keyframe_insert("energy", frame=f)
        g = smoothstep(on_f + 35, on_f + 75, f)
        sweep.location = (-1.2 + 2.4 * g, -0.9 + 0.25 * math.sin(g * math.pi), 0.55)
        look_at(sweep, (0, 0, 0.4))
        sweep.rotation_euler.rotate_axis("X", math.radians(180))
        key(sweep, f)
        keyval(sweep_s, 26 * math.sin(g * math.pi), f)
        for s_ in shafts:
            o = s_["o"]
            swing = 0.35 * math.sin(t * 1.3 + s_["ph"]) if level in ("premier", "slam") else 0.0
            o.location = s_["base"]
            look_at(o, (s_["side"] * (-0.2 + swing), 0.6 + 0.3 * math.cos(t * 0.9 + s_["ph"]), 0))
            o.rotation_euler.rotate_axis("X", math.radians(180))
            key(o, f)
            keyval(s_["amt"], 0.012 * on, f)
        for o in flashes:  # camera flashes in the crowd
            k = (f * 7 + zlib.crc32(o.name.encode())) % 37
            o.hide_render = not (on > 0 and k == 0)
            o.keyframe_insert("hide_render", frame=f)
        tc = (f - (on_f + 4)) / FPS
        for c in conf:
            o = c["o"]
            tt = tc - c["t0"] * (0.3 if c["cannon"] else 1)
            if tt < 0:
                o.location = (0, 0, -5)
            elif c["cannon"]:
                x = c["cx"] - math.copysign(c["cvx"] * tt, c["cx"])
                z = 0.1 + c["cvz"] * tt - 0.5 * 4.0 * tt * tt
                z = max(z, 0.1 + c["cvz"] ** 2 / 8.0 - c["vz"] * max(0, tt - c["cvz"] / 4.0)) if tt > c["cvz"] / 4.0 else z
                o.location = (x + c["amp"] * math.sin(tt * 4 + c["ph"]), c["y"], max(-0.2, z))
            else:
                z = c["z0"] - c["vz"] * tt
                o.location = (c["x"] + c["amp"] * math.sin(tt * 4 + c["ph"]), c["y"] + c["amp"] * math.cos(tt * 3 + c["ph"]), max(-0.2, z))
            o.rotation_euler = Euler((c["w"][0] * max(tt, 0), c["w"][1] * max(tt, 0), c["w"][2] * max(tt, 0)))
            key(o, f)
        for s_ in sparks:
            o = s_["o"]
            if f < on_f:
                o.location = (0, 0, -5)
            else:
                age = ((f - on_f) / FPS + s_["t0"]) % s_["life"]
                p = s_["src"] + s_["v"] * age + Vector((0, 0, -0.5 * 4.5 * age * age))
                o.location = p
            key(o, f, rot=False)
        for fr_ in fires:
            burst = smoothstep(on_f - 2, on_f + 3, f) * (1 - 0.55 * smoothstep(on_f + 20, on_f + 60, f))
            flick = 0.75 + 0.25 * math.sin(t * 23 + fr_["ph"]) * math.sin(t * 7.3 + fr_["ph"])
            fr_["o"].scale = (1, 1, max(0.01, burst * flick * 1.4))
            fr_["o"].location = (fr_["o"].location.x, fr_["o"].location.y, 0.5 * max(0.01, burst * flick * 1.4))
            key(fr_["o"], f, rot=False, scale=True)
            keyval(fr_["s"], 14 * burst, f)
        for b_ in bursts:
            age = t - b_["t"]
            for o, dv in b_["pts"]:
                if 0 <= age < 1.4:
                    o.location = b_["c"] + dv * (1.6 * ease_out(age / 1.0, 2)) + Vector((0, 0, -0.6 * age * age))
                else:
                    o.location = (0, 0, -5)
                key(o, f, rot=False)
            keyval(b_["s"], 40 * max(0.0, 1 - max(0.0, age) / 1.4) if age >= 0 else 0.0, f)
    return sc


def render(div, args):
    sc = build(div, args)
    os.makedirs(args["out"], exist_ok=True)
    f0, f1 = args["frames"] or (0, DIVISIONS[div].get("last", LAST))
    sc.frame_start, sc.frame_end = f0, f1
    im = sc.render.image_settings
    if args["png"]:
        im.media_type = "IMAGE"
        im.file_format = "PNG"
        sc.render.filepath = os.path.join(os.path.abspath(args["out"]), f"{div}_")
    else:
        im.media_type = "VIDEO"
        im.file_format = "FFMPEG"
        ff = sc.render.ffmpeg
        ff.format = "MPEG4"
        ff.codec = "H264"
        ff.constant_rate_factor = "MEDIUM"
        ff.ffmpeg_preset = "GOOD"
        ff.gopsize = 30
        ff.audio_codec = "NONE"
        sc.render.filepath = os.path.join(os.path.abspath(args["out"]), f"ceremony_{div}.mp4")
    print(f"PorTres: rendering {div}, frames {f0}-{f1}", flush=True)
    bpy.ops.render.render(animation=True)
    print(f"PorTres: {div} done -> {sc.render.filepath}", flush=True)


if __name__ == "__main__":
    args = parse_args()
    todo = list(DIVISIONS) if args["all"] else [args["division"]]
    if todo == [None] or any(d not in DIVISIONS for d in todo):
        print("PorTres: give --division one of", ", ".join(DIVISIONS), "or --all")
        sys.exit(1)
    for div in todo:
        render(div, args)

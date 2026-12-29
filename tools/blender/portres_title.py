"""PorTres start screen ("TAP TO PLAY") backgrounds: three concepts, each a seamless 6 s loop behind the hero and the logo.

  night   - a club court under floodlights at night: haze shafts, a damp court that mirrors the lamps, city lights
            far away (continues the intro, which ends on this court)
  arena   - the finals arena: a full house with phone lights, moving spot beams, LED boards in the brand colours
  brand   - brand key art: the orange and gold stripes of the logo as light bars over a black mirror floor,
            glass shards from the intro and padel balls hanging in the air

The hero (the player's own look), the logo and TAP TO PLAY stay in the game's code on top; the clip has no text.
Layout of the 720x1280 frame: logo at the top (y 80..420), the hero in the middle (y 640..1250, feet at the bottom
edge), TAP TO PLAY band at y 1152. Keep the area behind the logo dark enough to read it.

Usage (Blender 4.2+ / 5.x, or `pip install bpy`):
  blender -b -P portres_title.py -- --concept night --still 0 --out C:/portres/title
  blender -b -P portres_title.py -- --concept arena --out C:/portres/title            # the 180-frame loop as MP4
  options: --res 720x1280  --samples 48  --frames 0-179  --step 2  --png  --cpu
"""
import math
import os
import random
import sys

import bpy
import bmesh
from mathutils import Vector

FPS = 30
N = 180  # loop length in frames; every motion has a period that divides N


# ------------------------------------------------------------------ arguments


def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    a = {"concept": "night", "still": None, "out": os.path.abspath("title_out"), "res": (720, 1280), "samples": 48,
         "frames": (0, N - 1), "cpu": False, "step": 1, "png": False, "cut": False, "tile": None, "tall": False}
    i = 0
    while i < len(argv):
        k = argv[i]
        v = argv[i + 1] if i + 1 < len(argv) else None
        if k == "--concept":
            a["concept"] = v
        elif k == "--tall":  # with --tile: upright pictures, 9:16 (the clips of dawjaz/portres-social)
            a["tall"] = True
            i += 1
            continue
        elif k == "--tile":
            a["tile"] = v
        elif k == "--still":
            a["still"] = int(v)
        elif k == "--out":
            a["out"] = os.path.abspath(v)
        elif k == "--res":
            w, h = v.lower().split("x")
            a["res"] = (int(w), int(h))
        elif k == "--samples":
            a["samples"] = int(v)
        elif k == "--frames":
            f0, f1 = v.split("-")
            a["frames"] = (int(f0), int(f1))
        elif k == "--step":
            a["step"] = int(v)
        elif k in ("--cpu", "--png", "--cut"):
            a[k[2:]] = True
            i += 1
            continue
        i += 2
    if a["concept"] not in ("night", "arena", "brand"):
        raise SystemExit("--concept must be night, arena or brand")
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


def principled(name, col, rough=0.5, metal=0.0, coat=0.0, coat_rough=0.05, transmission=0.0, ior=1.45, emit=None,
               emit_strength=0.0, sheen=0.0, alpha=1.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    set_in(b, "Base Color", lin(col))
    set_in(b, "Roughness", rough)
    set_in(b, "Metallic", metal)
    set_in(b, "IOR", ior)
    set_in(b, ["Coat Weight", "Clearcoat"], coat)
    set_in(b, ["Coat Roughness", "Clearcoat Roughness"], coat_rough)
    set_in(b, ["Transmission Weight", "Transmission"], transmission)
    set_in(b, ["Sheen Weight", "Sheen"], sheen)
    set_in(b, "Alpha", alpha)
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


def beam_material(name, col, amount):
    """A soft light shaft: emission that fades towards the cone's silhouette, mostly transparent.
    Returns (material, amount socket, emission strength socket)."""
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
    pw = nt.nodes.new("ShaderNodeMath")
    pw.operation = "POWER"
    pw.inputs[1].default_value = 1.6
    nt.links.new(inv.outputs[0], pw.inputs[0])
    # fade along the beam: brightest at the lamp (object z = 0) and gone at the far end (z = -1, the cone is scaled)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Object"], sep.inputs[0])
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = -1.0
    mr.inputs["From Max"].default_value = 0.0
    mr.inputs["To Min"].default_value = 0.25
    mr.inputs["To Max"].default_value = 1.0
    nt.links.new(sep.outputs["Z"], mr.inputs["Value"])
    m1 = nt.nodes.new("ShaderNodeMath")
    m1.operation = "MULTIPLY"
    nt.links.new(pw.outputs[0], m1.inputs[0])
    nt.links.new(mr.outputs["Result"], m1.inputs[1])
    mul = nt.nodes.new("ShaderNodeMath")
    mul.operation = "MULTIPLY"
    mul.inputs[1].default_value = amount
    nt.links.new(m1.outputs[0], mul.inputs[0])
    mn = nt.nodes.new("ShaderNodeMath")
    mn.operation = "MINIMUM"
    mn.inputs[1].default_value = 1.0
    nt.links.new(mul.outputs[0], mn.inputs[0])
    mx = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(mn.outputs[0], mx.inputs["Fac"])
    nt.links.new(tr.outputs[0], mx.inputs[1])
    nt.links.new(em.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], out.inputs["Surface"])
    return m, mul.inputs[1], em.inputs["Strength"]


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


def smooth(o):
    for p in o.data.polygons:
        p.use_smooth = True
    return o


def box(name, size, loc, mat, parent=None, bevel=0.0, rot=None):
    def build(bm):
        bmesh.ops.create_cube(bm, size=1.0)
        for v in bm.verts:
            v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    o = obj(name, mesh_from(name, build), mat, parent)
    o.location = loc
    if rot:
        o.rotation_euler = rot
    if bevel:
        b = o.modifiers.new("bev", "BEVEL")
        b.width = bevel
        b.segments = 3
    return o


def plane(name, w, h, loc, mat, rot=(0, 0, 0)):
    def build(bm):
        bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=0.5)
        for v in bm.verts:
            v.co = Vector((v.co.x * w, v.co.y * h, 0))
    o = obj(name, mesh_from(name, build), mat)
    o.location = loc
    o.rotation_euler = rot
    return o


def sphere(name, r, mat, loc=(0, 0, 0), seg=24):
    o = smooth(obj(name, mesh_from(name, lambda bm: bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=r)), mat))
    o.location = loc
    return o


def cone(name, r_top, r_bottom, mat, segs=48):
    """A cone from z=0 (radius r_top, the lamp) down to z=-1 (radius r_bottom); scale z for the length."""
    def build(bm):
        bmesh.ops.create_cone(bm, cap_ends=False, cap_tris=False, segments=segs, radius1=r_bottom, radius2=r_top, depth=1.0)
        for v in bm.verts:
            v.co.z -= 0.5
    return smooth(obj(name, mesh_from(name, build), mat))


def look_at(o, target):
    d = Vector(target) - Vector(o.location)
    o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()


def aim_down(o, target):
    """Point an object's -Z axis (the cone's length) at target."""
    look_at(o, target)


GLOSSY_LIGHTS = [True]  # brand: lights stay out of the black mirror floor


def light(name, kind, loc, target, energy, col=(1, 1, 1), size=0.5, spot=None, blend=0.3):
    d = bpy.data.lights.new(name, kind)
    d.energy, d.color = energy, col
    if kind == "AREA":
        d.size = size
    elif kind in ("SPOT", "POINT"):
        d.shadow_soft_size = size
    if kind == "SPOT":
        d.spot_size = spot or math.radians(40)
        d.spot_blend = blend
        try:
            d.show_cone = False
        except Exception:
            pass
    o = bpy.data.objects.new(name, d)
    bpy.context.scene.collection.objects.link(o)
    o.location = loc
    o.visible_camera = False
    o.visible_glossy = GLOSSY_LIGHTS[0]
    if target is not None:
        look_at(o, target)
    return o


def every_frame(fn):
    """Call fn(frame, phase 0..1) for each frame of the loop plus the closing frame (same as frame 0)."""
    for f in range(N + 1):
        fn(f, (f % N) / N)


def key_sock(sock, f, v):
    sock.default_value = v
    sock.keyframe_insert("default_value", frame=f)


def linear_keys(id_data):
    ad = id_data.animation_data
    if not ad or not ad.action:
        return
    try:
        curves = ad.action.fcurves
    except AttributeError:  # Blender 5 layered actions
        curves = [fc for layer in ad.action.layers for strip in layer.strips for bag in strip.channelbags for fc in bag.fcurves]
    for fc in curves:
        for kp in fc.keyframe_points:
            kp.interpolation = "LINEAR"


def tri(phase):
    """0 -> 1 -> 0 over one period, smooth."""
    return 0.5 - 0.5 * math.cos(phase * math.tau)


# ------------------------------------------------------------------ render setup


def setup(a):
    bpy.ops.wm.read_factory_settings(use_empty=True)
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
                devs = [d for d in prefs.devices if d.type == dt]
                if devs:
                    for d in prefs.devices:
                        d.use = d.type == dt
                    sc.cycles.device = "GPU"
                    print("PorTres: rendering on", dt, [d.name for d in devs], flush=True)
                    break
        except Exception as e:
            print("PorTres: no GPU, CPU it is", e, flush=True)
    sc.cycles.samples = a["samples"]
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.adaptive_threshold = 0.03
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 6
    sc.cycles.diffuse_bounces = 2
    sc.cycles.glossy_bounces = 3
    sc.cycles.transmission_bounces = 4
    sc.cycles.transparent_max_bounces = 16
    sc.cycles.caustics_reflective = False
    sc.cycles.caustics_refractive = False
    sc.cycles.blur_glossy = 1.0
    sc.render.resolution_x, sc.render.resolution_y = a["res"]
    sc.render.resolution_percentage = 100
    sc.render.fps = FPS
    sc.render.use_motion_blur = False
    sc.render.use_persistent_data = True
    sc.view_settings.view_transform = "AgX"
    try:
        sc.view_settings.look = "AgX - Medium High Contrast"
    except Exception:
        pass
    sc.frame_start, sc.frame_end = 0, N - 1
    return sc


def world_sky(sc, horizon, top, strength=1.0, stars=0.0):
    """A night sky: a glow at the horizon fading to `top`, optional faint stars."""
    w = bpy.data.worlds.new("w")
    sc.world = w
    w.use_nodes = True
    nt = w.node_tree
    bg = nt.nodes["Background"]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Generated"], sep.inputs[0])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.interpolation = "EASE"
    ramp.color_ramp.elements[0].position = 0.5
    ramp.color_ramp.elements[0].color = lin(horizon)
    ramp.color_ramp.elements[1].position = 0.78
    ramp.color_ramp.elements[1].color = lin(top)
    nt.links.new(sep.outputs["Z"], ramp.inputs["Fac"])
    col = ramp.outputs["Color"]
    if stars > 0:
        vo = nt.nodes.new("ShaderNodeTexVoronoi")
        vo.inputs["Scale"].default_value = 420.0
        nt.links.new(tc.outputs["Generated"], vo.inputs["Vector"])
        st = nt.nodes.new("ShaderNodeMapRange")
        st.inputs["From Min"].default_value = 0.0
        st.inputs["From Max"].default_value = 0.06
        st.inputs["To Min"].default_value = stars
        st.inputs["To Max"].default_value = 0.0
        nt.links.new(vo.outputs["Distance"], st.inputs["Value"])
        msk = nt.nodes.new("ShaderNodeMath")  # only some cells hold a star, and only up in the sky
        msk.operation = "GREATER_THAN"
        msk.inputs[1].default_value = 0.82
        nt.links.new(vo.outputs["Color"], msk.inputs[0])
        up = nt.nodes.new("ShaderNodeMapRange")
        up.inputs["From Min"].default_value = 0.55
        up.inputs["From Max"].default_value = 0.7
        nt.links.new(sep.outputs["Z"], up.inputs["Value"])
        s1 = nt.nodes.new("ShaderNodeMath")
        s1.operation = "MULTIPLY"
        nt.links.new(st.outputs["Result"], s1.inputs[0])
        nt.links.new(msk.outputs[0], s1.inputs[1])
        s2 = nt.nodes.new("ShaderNodeMath")
        s2.operation = "MULTIPLY"
        nt.links.new(s1.outputs[0], s2.inputs[0])
        nt.links.new(up.outputs["Result"], s2.inputs[1])
        add = nt.nodes.new("ShaderNodeMix")
        add.data_type = "RGBA"
        add.blend_type = "ADD"
        add.inputs["Factor"].default_value = 1.0
        nt.links.new(col, add.inputs[6])
        nt.links.new(s2.outputs[0], add.inputs[7])
        col = add.outputs[2]
    nt.links.new(col, bg.inputs["Color"])
    bg.inputs["Strength"].default_value = strength
    return w


def post(sc, a, bloom=0.55, threshold=0.85, vig=0.42):
    ng = bpy.data.node_groups.new("portres_post", "CompositorNodeTree")
    ng.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    rl = ng.nodes.new("CompositorNodeRLayers")
    gl = ng.nodes.new("CompositorNodeGlare")
    gl.inputs["Type"].default_value = "Bloom"
    set_in(gl, "Threshold", threshold)
    set_in(gl, "Strength", bloom)
    set_in(gl, "Size", 0.6)
    el = ng.nodes.new("CompositorNodeEllipseMask")
    two = len(el.inputs["Position"].default_value) == 2
    el.inputs["Position"].default_value = (0.5, 0.45) if two else (0.5, 0.45, 0)
    el.inputs["Size"].default_value = (1.05, 0.95) if two else (1.05, 0.95, 0)
    el.inputs["Value"].default_value = 1.0
    bl = ng.nodes.new("CompositorNodeBlur")
    s = a["res"][0] * 0.18
    bl.inputs["Size"].default_value = (s, s) if len(bl.inputs["Size"].default_value) == 2 else (s, s, 0)
    ma = ng.nodes.new("ShaderNodeMath")
    ma.operation = "MULTIPLY_ADD"
    ma.inputs[1].default_value = vig
    ma.inputs[2].default_value = 1.0 - vig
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


def camera(sc, loc, target, lens, dof=None):
    cd = bpy.data.cameras.new("cam")
    cd.lens = lens
    cd.sensor_fit = "VERTICAL"
    cd.sensor_height = 36.0
    co = bpy.data.objects.new("cam", cd)
    sc.collection.objects.link(co)
    co.location = loc
    look_at(co, target)
    sc.camera = co
    if dof:
        cd.dof.use_dof = True
        cd.dof.focus_distance, cd.dof.aperture_fstop = dof
    return co


def sway_camera(co, base, amp):
    """A slow drift round `base` (one figure-eight per loop), so the background breathes behind the hero."""
    rx, ry, rz = co.rotation_euler

    def f(fr, ph):
        co.location = (base[0] + amp[0] * math.sin(ph * math.tau), base[1] + amp[1] * math.sin(ph * math.tau * 2),
                       base[2] + amp[2] * math.cos(ph * math.tau))
        co.rotation_euler = (rx, ry, rz + amp[3] * math.sin(ph * math.tau))
        co.keyframe_insert("location", frame=fr)
        co.keyframe_insert("rotation_euler", frame=fr)
    every_frame(f)
    linear_keys(co)


# ------------------------------------------------------------------ shared court pieces


def court(turf, line_mat, glass_mat, metal_mat, net_mat, walls=True):
    """A padel court: floor z=0, x -5..5, our back glass at y=0, the net at y=10, the far glass at y=20."""
    box("turf", (10, 20, 0.02), (0, 10, -0.01), turf)
    for (sx, sy, cx, cy) in [(0.05, 20, -4.975, 10), (0.05, 20, 4.975, 10), (10, 0.05, 0, 0.025), (10, 0.05, 0, 19.975),
                             (10, 0.05, 0, 3.0), (10, 0.05, 0, 17.0), (0.05, 14, 0, 10)]:
        box("line", (sx, sy, 0.004), (cx, cy, 0.002), line_mat)
    box("net", (10, 0.02, 0.86), (0, 10, 0.43), net_mat)
    box("tape", (10, 0.03, 0.06), (0, 10, 0.89), line_mat)
    for x in (-5.08, 5.08):
        box("netpost", (0.08, 0.08, 1.0), (x, 10, 0.5), metal_mat)
    if not walls:
        return
    box("farglass", (10, 0.02, 3), (0, 20.03, 1.5), glass_mat)
    for x in (-5.03, 5.03):
        box("sideglass_a", (0.02, 4, 3), (x, 2, 1.5), glass_mat)
        box("sideglass_b", (0.02, 4, 3), (x, 18, 1.5), glass_mat)
        box("mesh_rail", (0.05, 12, 0.05), (x, 10, 3.0), metal_mat)
        box("mesh_rail_low", (0.04, 12, 0.04), (x, 10, 1.0), metal_mat)
    for y in [0, 2, 4, 6, 8, 12, 14, 16, 18, 20]:
        for x in (-5.06, 5.06):
            box("post", (0.07, 0.07, 4.0 if y in (0, 20, 2, 18, 4, 16) else 3.0), (x, y, 2.0 if y in (0, 20, 2, 18, 4, 16) else 1.5), metal_mat)
    for x in (-5.06, 5.06):
        box("toprail", (0.06, 4, 0.06), (x, 2, 4.0), metal_mat)
        box("toprail_b", (0.06, 4, 0.06), (x, 18, 4.0), metal_mat)
    box("fartop", (10, 0.06, 0.06), (0, 20.05, 4.0), metal_mat)
    wire, _ = emission("wire", (0.0, 0.0, 0.0), 0.0, transparent=0.8)
    for x in (-5.05, 5.05):
        box("fence", (0.01, 12, 3.0), (x, 10, 1.5), wire)
    box("fence_far", (10, 0.01, 1.0), (0, 20.05, 3.5), wire)
    box("farmesh_rail", (10, 0.04, 0.04), (0, 20.05, 3.0), metal_mat)


def turf_material(name, col, coat=0.0, coat_rough=0.2):
    """Blue acrylic / turf with a fine noise grain."""
    m = principled(name, col, rough=0.75, coat=coat, coat_rough=coat_rough, sheen=0.15)
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = 220.0
    nz.inputs["Detail"].default_value = 4.0
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["To Min"].default_value = 0.82
    mr.inputs["To Max"].default_value = 1.12
    nt.links.new(nz.outputs["Fac"], mr.inputs["Value"])
    mul = nt.nodes.new("ShaderNodeMix")
    mul.data_type = "RGBA"
    mul.blend_type = "MULTIPLY"
    mul.inputs["Factor"].default_value = 1.0
    mul.inputs[6].default_value = lin(col)
    cc = nt.nodes.new("ShaderNodeCombineColor")
    nt.links.new(mr.outputs["Result"], cc.inputs[0])
    nt.links.new(mr.outputs["Result"], cc.inputs[1])
    nt.links.new(mr.outputs["Result"], cc.inputs[2])
    nt.links.new(cc.outputs[0], mul.inputs[7])
    nt.links.new(mul.outputs[2], b.inputs["Base Color"])
    return m


def glass_material():
    return principled("glass", (0.86, 0.95, 0.96), rough=0.03, transmission=1.0, ior=1.5)


def crowd_block(name, seats, rnd, fill=0.86, phones=0.09, phase_sock_holder=None):
    """Fans as real geometry: seats = list of (x, y, z, facing angle). One mesh for bodies and heads (colour from a
    face attribute), one for phone lights. Returns the phone material's phase socket (0..1 over the loop)."""
    palette = [(0.05, 0.07, 0.16), (0.7, 0.72, 0.75), (0.6, 0.1, 0.09), (0.8, 0.6, 0.18), (0.1, 0.24, 0.6),
               (0.16, 0.16, 0.18), (0.75, 0.36, 0.1), (0.05, 0.05, 0.06), (0.04, 0.05, 0.09), (0.45, 0.6, 0.8)]
    skin = [(0.85, 0.66, 0.52), (0.62, 0.43, 0.3), (0.4, 0.27, 0.18), (0.93, 0.78, 0.66)]
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    col_layer = bm.faces.layers.float_color.new("col")
    pm = bpy.data.meshes.new(name + "_phones")
    pb = bmesh.new()
    rnd_layer = pb.faces.layers.float.new("rnd")
    for (x, y, z, ang) in seats:
        if rnd.random() > fill:
            continue
        c, s = math.cos(ang), math.sin(ang)
        h = rnd.uniform(0.5, 0.62)
        w = rnd.uniform(0.36, 0.44)
        shirt = palette[rnd.randrange(len(palette))]
        geo = bmesh.ops.create_cube(bm, size=1.0)
        for v in geo["verts"]:
            lx, ly, lz = v.co.x * w, v.co.y * 0.26, (v.co.z + 0.5) * h
            v.co = Vector((x + lx * c - ly * s, y + lx * s + ly * c, z + lz))
        faces = {f for v in geo["verts"] for f in v.link_faces}
        for f in faces:
            f[col_layer] = (*lin(shirt)[:3], 1.0)
        geo = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=rnd.uniform(0.1, 0.12))
        sk = skin[rnd.randrange(len(skin))]
        hair = rnd.random() < 0.5
        for v in geo["verts"]:
            v.co = Vector((x + v.co.x, y + v.co.y, z + h + 0.12 + v.co.z))
        for f in {f for v in geo["verts"] for f in v.link_faces}:
            up = f.calc_center_median().z > z + h + 0.17
            f[col_layer] = (*lin((0.05, 0.04, 0.03) if (hair and up) else sk)[:3], 1.0)
        if rnd.random() < phones:
            px, py, pz = x - s * 0.0 - 0.18 * s, y + 0.18 * c, z + h + rnd.uniform(0.15, 0.4)
            q = 0.05
            vs = [pb.verts.new((px + dx * c, py + dx * s, pz + dz)) for dx, dz in ((-q, -q), (q, -q), (q, q), (-q, q))]
            f = pb.faces.new(vs)
            f[rnd_layer] = rnd.random()
    bm.to_mesh(me)
    bm.free()
    pb.to_mesh(pm)
    pb.free()
    m = bpy.data.materials.get("fan")
    if m is None:
        m = bpy.data.materials.new("fan")
        m.use_nodes = True
        nt = m.node_tree
        b = nt.nodes["Principled BSDF"]
        set_in(b, "Roughness", 0.85)
        at = nt.nodes.new("ShaderNodeAttribute")
        at.attribute_name = "col"
        nt.links.new(at.outputs["Color"], b.inputs["Base Color"])
    obj(name, me, m)
    pmat = bpy.data.materials.get("phone")
    if pmat is None:
        pmat = bpy.data.materials.new("phone")
        pmat.use_nodes = True
        nt = pmat.node_tree
        nt.nodes.clear()
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        em = nt.nodes.new("ShaderNodeEmission")
        em.inputs["Color"].default_value = lin((0.92, 0.95, 1.0))
        at = nt.nodes.new("ShaderNodeAttribute")
        at.attribute_name = "rnd"
        ph = nt.nodes.new("ShaderNodeValue")
        ph.name = "phase"
        add = nt.nodes.new("ShaderNodeMath")
        add.operation = "MULTIPLY_ADD"
        add.inputs[1].default_value = 2.0  # two twinkles per loop
        nt.links.new(ph.outputs[0], add.inputs[0])
        nt.links.new(at.outputs["Fac"], add.inputs[2])
        sn = nt.nodes.new("ShaderNodeMath")
        sn.operation = "SINE"
        k = nt.nodes.new("ShaderNodeMath")
        k.operation = "MULTIPLY"
        k.inputs[1].default_value = math.tau
        nt.links.new(add.outputs[0], k.inputs[0])
        nt.links.new(k.outputs[0], sn.inputs[0])
        mr = nt.nodes.new("ShaderNodeMapRange")
        mr.inputs["From Min"].default_value = -1.0
        mr.inputs["From Max"].default_value = 1.0
        mr.inputs["To Min"].default_value = 6.0
        mr.inputs["To Max"].default_value = 60.0
        nt.links.new(sn.outputs[0], mr.inputs["Value"])
        nt.links.new(mr.outputs["Result"], em.inputs["Strength"])
        nt.links.new(em.outputs[0], out.inputs["Surface"])
        sock = ph.outputs[0]

        def tw(fr, phs):
            sock.default_value = phs
            sock.keyframe_insert("default_value", frame=fr)
        every_frame(tw)
        linear_keys(nt)
    obj(name + "_phones", pm, pmat)


# ------------------------------------------------------------------ concept A: night court under floodlights


def build_night(sc, a):
    world_sky(sc, (0.035, 0.06, 0.14), (0.004, 0.006, 0.018), 1.0, stars=1.2)
    turf = turf_material("turf", (0.05, 0.22, 0.62), coat=0.35, coat_rough=0.18)  # a damp court that mirrors the lamps
    white = principled("line", (0.93, 0.95, 0.98), rough=0.6)
    metal = principled("metal", (0.05, 0.055, 0.065), rough=0.35, metal=0.9)
    netm = principled("net", (0.04, 0.04, 0.05), rough=0.7)
    court(turf, white, glass_material(), metal, netm)
    # the club around the court: dark paving, a low wall, trees, the city far away
    box("paving", (80, 120, 0.02), (0, 30, -0.03), principled("paving", (0.035, 0.04, 0.05), rough=0.45, coat=0.2))
    trees = principled("trees", (0.01, 0.018, 0.016), rough=0.9)
    rnd = random.Random(4)
    for i in range(40):
        x = rnd.choice((-1, 1)) * rnd.uniform(8, 34)  # a gap in the middle: the city shows over the far glass
        y = rnd.uniform(26, 40)
        r = rnd.uniform(2.0, 4.2)
        t = sphere("tree", r, trees, (x, y, r * 0.9 + rnd.uniform(0.5, 2.5)), seg=14)
        t.scale = (1.0, 1.0, rnd.uniform(1.1, 1.6))
    # city lights: a band of tiny warm and cool dots far away, just over the trees
    city = bpy.data.materials.new("city")
    city.use_nodes = True
    nt = city.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    mx = nt.nodes.new("ShaderNodeMixShader")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    vo = nt.nodes.new("ShaderNodeTexVoronoi")
    vo.inputs["Scale"].default_value = 90.0
    nt.links.new(tc.outputs["Object"], vo.inputs["Vector"])
    dot = nt.nodes.new("ShaderNodeMapRange")
    dot.inputs["From Min"].default_value = 0.0
    dot.inputs["From Max"].default_value = 0.12
    dot.inputs["To Min"].default_value = 1.0
    dot.inputs["To Max"].default_value = 0.0
    nt.links.new(vo.outputs["Distance"], dot.inputs["Value"])
    keep = nt.nodes.new("ShaderNodeMath")
    keep.operation = "GREATER_THAN"
    keep.inputs[1].default_value = 0.55
    nt.links.new(vo.outputs["Color"], keep.inputs[0])
    m1 = nt.nodes.new("ShaderNodeMath")
    m1.operation = "MULTIPLY"
    nt.links.new(dot.outputs["Result"], m1.inputs[0])
    nt.links.new(keep.outputs[0], m1.inputs[1])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = lin((1.0, 0.72, 0.42))
    ramp.color_ramp.elements[1].color = lin((0.75, 0.85, 1.0))
    nt.links.new(vo.outputs["Color"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], em.inputs["Color"])
    em.inputs["Strength"].default_value = 9.0
    nt.links.new(m1.outputs[0], mx.inputs["Fac"])
    nt.links.new(tr.outputs[0], mx.inputs[1])
    nt.links.new(em.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], out.inputs["Surface"])
    plane("city", 220, 7, (0, 150, 4.0), city, rot=(math.radians(90), 0, 0))
    # the clubhouse on the right: a dark block with warm windows and a terrace light string
    wall = principled("club", (0.05, 0.05, 0.06), rough=0.8)
    box("club", (12, 8, 6), (17, 30, 3), wall)
    win = emission("window", (1.0, 0.72, 0.4), 5.0)[0]
    for fx in range(5):
        for fz in range(2):
            box("win", (1.3, 0.05, 1.1), (11.8 + fx * 2.4, 25.97, 1.6 + fz * 2.6), win)
    bulb = emission("bulb", (1.0, 0.8, 0.5), 30)[0]
    for k in range(26):
        t = k / 25
        sphere("bulb", 0.05, bulb, (8.0 + t * 9.0, 24.0 - t * 1.0, 3.6 - 0.5 * math.sin(t * math.pi)), seg=8)
    # the neighbouring courts: lamps on, a little dimmer, beyond the side glass
    lamp2 = emission("lamp2", (1.0, 0.95, 0.85), 40)[0]
    for x in (-17.0, 17.0):
        for y in (4.0, 16.0):
            box("mast2", (0.14, 0.14, 7.0), (x, y, 3.5), metal)
            box("head2", (0.8, 0.5, 0.15), (x, y, 7.1), lamp2)

    # floodlights: four masts with two lamp heads each, hazy shafts and the light they throw
    lamp_face = emission("lamp", (1.0, 0.97, 0.9), 80)[0]
    housing = principled("housing", (0.08, 0.085, 0.09), rough=0.4, metal=0.8)
    beam_m, beam_amt, _ = beam_material("beam", (0.78, 0.86, 1.0), 0.05)
    heads = []
    for (x, y) in [(-6.3, 3.5), (6.3, 3.5), (-6.0, 16.5), (6.0, 16.5)]:
        box("mast", (0.16, 0.16, 7.6), (x, y, 3.8), metal)
        side = -1 if x < 0 else 1
        for dy in (-0.55, 0.55):
            hx, hy, hz = x - side * 0.35, y + dy, 7.35
            target = (x * 0.15, y + (5.5 if y < 10 else -5.5) + dy * 3, 0)
            h = box("head", (0.9, 0.55, 0.18), (hx, hy, hz), housing)
            look_at(h, target)
            face = box("face", (0.8, 0.46, 0.02), (0, 0, -0.1), lamp_face, parent=h)
            heads.append((hx, hy, hz, target))
            light("flood", "SPOT", (hx, hy, hz - 0.15), target, 900, (1.0, 0.95, 0.88), size=0.35, spot=math.radians(70), blend=0.6)
            b = cone("shaft", 0.3, 3.2, beam_m)
            b.location = (hx, hy, hz - 0.12)
            d = Vector(target) - Vector((hx, hy, hz))
            b.scale = (1, 1, d.length)
            aim_down(b, target)
    # a soft cool fill from the sky and a warm pool where the hero stands (bottom centre of the frame)
    light("sky", "AREA", (0, 10, 30), (0, 10, 0), 250, (0.55, 0.65, 1.0), size=30)
    light("pool", "SPOT", (0.0, 0.6, 6.0), (0.0, 3.2, 0), 900, (1.0, 0.9, 0.78), size=1.2, spot=math.radians(36), blend=0.9)
    # haze: a few large veils that drift in slow circles, lit by the lamps (cheap stand-in for volume fog)
    haze = bpy.data.materials.new("haze")
    haze.use_nodes = True
    nt = haze.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = lin((0.6, 0.7, 0.95))
    em.inputs["Strength"].default_value = 1.0
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    mx = nt.nodes.new("ShaderNodeMixShader")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = 0.22
    nz.inputs["Detail"].default_value = 3.0
    nz.inputs["Roughness"].default_value = 0.55
    nt.links.new(mp.outputs["Vector"], nz.inputs["Vector"])
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = 0.42
    mr.inputs["From Max"].default_value = 0.78
    mr.inputs["To Max"].default_value = 0.006
    nt.links.new(nz.outputs["Fac"], mr.inputs["Value"])
    nt.links.new(mr.outputs["Result"], mx.inputs["Fac"])
    nt.links.new(tr.outputs[0], mx.inputs[1])
    nt.links.new(em.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], out.inputs["Surface"])
    loc_sock = mp.inputs["Location"]
    for y, z in ((22.0, 6.5),):
        plane("haze", 34, 12, (0, y, z), haze, rot=(math.radians(90), 0, 0))

    def drift(fr, ph):
        loc_sock.default_value = (1.4 * math.cos(ph * math.tau), 0.0, 1.4 * math.sin(ph * math.tau))
        loc_sock.keyframe_insert("default_value", frame=fr)
    every_frame(drift)
    linear_keys(haze.node_tree)
    # dust and moths in the shafts: tiny specks that circle slowly
    speck = emission("speck", (1.0, 0.95, 0.85), 14)[0]
    rnd = random.Random(9)
    for i in range(70):
        hx, hy, hz, tg = heads[rnd.randrange(len(heads))]
        k = rnd.uniform(0.15, 0.7)
        cx = hx + (tg[0] - hx) * k + rnd.uniform(-0.8, 0.8)
        cy = hy + (tg[1] - hy) * k + rnd.uniform(-0.8, 0.8)
        cz = hz + (tg[2] - hz) * k
        s = sphere("speck", rnd.uniform(0.008, 0.016), speck, (cx, cy, cz), seg=6)
        r = rnd.uniform(0.15, 0.5)
        p0 = rnd.random()
        turns = rnd.choice((1, 2))

        def mv(fr, ph, s=s, cx=cx, cy=cy, cz=cz, r=r, p0=p0, turns=turns):
            ang = (ph * turns + p0) * math.tau
            s.location = (cx + r * math.cos(ang), cy + r * 0.5 * math.sin(ang * 2), cz + r * math.sin(ang))
            s.keyframe_insert("location", frame=fr)
        every_frame(mv)
        linear_keys(s)
    co = camera(sc, (0.0, 0.5, 2.3), (0.0, 12.0, 2.55), 23)
    sway_camera(co, (0.0, 0.5, 2.3), (0.12, 0.08, 0.05, math.radians(0.5)))
    post(sc, a, bloom=0.7, threshold=0.8, vig=0.45)


# ------------------------------------------------------------------ concept B: the finals arena


def build_arena(sc, a):
    w = bpy.data.worlds.new("w")
    sc.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs["Color"].default_value = lin((0.006, 0.008, 0.02))
    turf = turf_material("turf", (0.05, 0.25, 0.72), coat=0.7, coat_rough=0.12)  # the show court: glossy acrylic
    white = principled("line", (0.94, 0.96, 0.99), rough=0.5)
    metal = principled("metal", (0.03, 0.03, 0.035), rough=0.3, metal=0.9)
    netm = principled("net", (0.03, 0.03, 0.04), rough=0.7)
    court(turf, white, glass_material(), metal, netm)
    box("arena_floor", (90, 120, 0.02), (0, 25, -0.03), principled("floor", (0.03, 0.035, 0.06), rough=0.3, coat=0.6))
    # LED boards round the court, a scrolling band of the brand's red, orange and gold
    led = bpy.data.materials.new("led")
    led.use_nodes = True
    nt = led.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Strength"].default_value = 3.2
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Object"], sep.inputs[0])
    ofs = nt.nodes.new("ShaderNodeMath")
    ofs.operation = "ADD"
    nt.links.new(sep.outputs["X"], ofs.inputs[0])
    sk = nt.nodes.new("ShaderNodeMath")  # slant the stripes like the logo
    sk.operation = "MULTIPLY_ADD"
    sk.inputs[1].default_value = 0.9
    nt.links.new(sep.outputs["Z"], sk.inputs[0])
    nt.links.new(ofs.outputs[0], sk.inputs[2])
    wv = nt.nodes.new("ShaderNodeMath")
    wv.operation = "FRACT"
    sc_div = nt.nodes.new("ShaderNodeMath")
    sc_div.operation = "DIVIDE"
    sc_div.inputs[1].default_value = 2.4
    nt.links.new(sk.outputs[0], sc_div.inputs[0])
    nt.links.new(sc_div.outputs[0], wv.inputs[0])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.interpolation = "CONSTANT"
    els = ramp.color_ramp.elements
    ramp.color_ramp.interpolation = "EASE"
    els[0].position, els[0].color = 0.0, lin((0.91, 0.15, 0.11))
    els[1].position, els[1].color = 0.42, lin((0.04, 0.06, 0.2))
    e2 = els.new(0.5)
    e2.color = lin((1.0, 0.74, 0.22))
    e3 = els.new(0.56)
    e3.color = lin((0.04, 0.06, 0.2))
    e4 = els.new(0.9)
    e4.color = lin((1.0, 0.45, 0.1))
    nt.links.new(wv.outputs[0], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], em.inputs["Color"])
    nt.links.new(em.outputs[0], out.inputs["Surface"])
    ofs_sock = ofs.inputs[1]

    def scroll(fr, ph):
        ofs_sock.default_value = -ph * 2.4 * 5  # five stripe periods per loop: seamless
        ofs_sock.keyframe_insert("default_value", frame=fr)
    every_frame(scroll)
    linear_keys(led.node_tree)
    box("led_far", (16, 0.12, 0.9), (0, 22.5, 0.45), led)
    for x in (-7.5, 7.5):
        b = box("led_side", (0.12, 24, 0.9), (x, 10.5, 0.45), led)
    # the stands: concrete tiers rising away from the court on three sides, full of fans with phone lights
    tier = principled("tier", (0.05, 0.05, 0.07), rough=0.8)
    rail = emission("rail", (1.0, 0.55, 0.2), 2.0)[0]
    rnd = random.Random(7)
    seats = []
    rise, depth = 0.62, 1.0
    for r in range(30):  # far stand, behind the far glass
        z = 1.3 + r * rise
        y = 25.0 + r * depth
        box("tier_far", (56, depth, 0.3), (0, y, z - 0.15), tier)
        for k in range(int(56 / 0.56)):
            seats.append((-28 + 0.28 + k * 0.56 + rnd.uniform(-0.06, 0.06), y + rnd.uniform(-0.08, 0.08), z, 0.0))
    box("rail_far", (56, 0.08, 0.06), (0, 24.4, 1.9), rail)
    for side in (-1, 1):  # side stands, facing the court
        for r in range(22):
            z = 1.3 + r * rise
            x = side * (11.0 + r * depth)
            box("tier_side", (depth, 30, 0.3), (x, 10.5, z - 0.15), tier)
            for k in range(int(30 / 0.56)):
                seats.append((x + rnd.uniform(-0.08, 0.08), -4.5 + 0.28 + k * 0.56, z, -side * math.pi / 2))
        box("rail_side", (0.08, 30, 0.06), (side * 10.4, 10.5, 1.9), rail)
    crowd_block("fans", seats, rnd)
    # the roof: dark trusses with lamp rigs, moving spot heads that sweep beams over the court
    truss = principled("truss", (0.05, 0.05, 0.06), rough=0.5, metal=0.7)
    for y in (2, 10, 18, 26, 34):
        box("truss", (40, 0.5, 0.5), (0, y, 22.5), truss)
    beam_m, _, beam_str = beam_material("beam", (0.75, 0.85, 1.0), 0.22)
    warm_m, _, _ = beam_material("beam_warm", (1.0, 0.7, 0.35), 0.18)
    heads = []
    for i, (x, y, m, col) in enumerate([(-7, 10, beam_m, (0.8, 0.88, 1.0)), (7, 10, beam_m, (0.8, 0.88, 1.0)),
                                         (-3.5, 18, warm_m, (1.0, 0.75, 0.45)), (3.5, 18, warm_m, (1.0, 0.75, 0.45)),
                                         (-10, 26, beam_m, (0.8, 0.88, 1.0)), (10, 26, beam_m, (0.8, 0.88, 1.0))]):
        lamp = sphere("spot_head", 0.25, emission("spot_face", col, 60)[0], (x, y, 21.5), seg=12)
        cb = cone("spot_beam", 0.12, 2.6, m)
        cb.location = (x, y, 21.5)
        cb.scale = (1, 1, 26.0)
        sp = light("spot", "SPOT", (x, y, 21.5), (0, 10, 0), 9000, col, size=0.2, spot=math.radians(12), blend=0.4)
        heads.append((cb, sp, x, y, i))

    def sweep(fr, ph):
        for cb, sp, x, y, i in heads:
            ang = ph * math.tau + i * 1.7
            tx = 0.9 * x * math.cos(ang) + 4.0 * math.sin(ang * 2)
            ty = 15 + 13.0 * math.sin(ang)
            for o in (cb, sp):
                look_at(o, (tx, ty, 0))
                o.keyframe_insert("rotation_euler", frame=fr)
    every_frame(sweep)
    for cb, sp, *_ in heads:
        linear_keys(cb)
        linear_keys(sp)
    # the centre-hung screen above the court (out of frame; its glow falls on the upper stands)
    light("jumbo_glow", "AREA", (0, 11, 19), (0, 26, 8), 6000, (0.35, 0.5, 1.0), size=8)
    # main lighting: the show court bright, the stands in a dimmer cool light
    for (x, y) in [(-4, 4), (4, 4), (-4, 16), (4, 16)]:
        light("court_key", "AREA", (x, y, 14), (x * 0.3, y, 0), 700, (1.0, 0.97, 0.92), size=4)
    light("stands_fill", "AREA", (0, 8, 5), (0, 32, 10), 2600, (0.6, 0.7, 1.0), size=16)
    light("pool", "SPOT", (0.0, 0.6, 7.0), (0.0, 3.2, 0), 1400, (1.0, 0.92, 0.8), size=1.0, spot=math.radians(34), blend=0.9)
    co = camera(sc, (0.0, 0.5, 1.5), (0.0, 12.0, 2.6), 22)
    sway_camera(co, (0.0, 0.5, 1.5), (0.18, 0.1, 0.06, math.radians(0.6)))
    post(sc, a, bloom=0.6, threshold=0.85, vig=0.4)


# ------------------------------------------------------------------ concept C: brand key art


def build_brand(sc, a):
    GLOSSY_LIGHTS[0] = False
    w = bpy.data.worlds.new("w")
    sc.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs["Color"].default_value = lin((0.003, 0.004, 0.012))
    # a black mirror floor with the court's lines glowing faintly in it
    box("floor", (60, 80, 0.02), (0, 25, -0.01), principled("mirror", (0.008, 0.01, 0.025), rough=0.12, coat=1.0, coat_rough=0.03))
    glow_line = emission("court_line", (0.55, 0.75, 1.0), 2.2)[0]
    for (sx, sy, cx, cy) in [(0.05, 20, -4.975, 10), (0.05, 20, 4.975, 10), (10, 0.05, 0, 19.975), (10, 0.05, 0, 3.0),
                             (10, 0.05, 0, 17.0), (0.05, 14, 0, 10), (10, 0.05, 0, 10)]:
        box("line", (sx, sy, 0.004), (cx, cy, 0.003), glow_line)
    # a deep blue glow far behind, like the old poster's background, but with real depth
    back, _ = emission("backglow", (0.07, 0.15, 0.62), 1.0)
    nt = back.node_tree
    em = nt.nodes["Emission"]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    gr = nt.nodes.new("ShaderNodeTexGradient")
    gr.gradient_type = "SPHERICAL"
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (0.045, 0.07, 1)
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], gr.inputs["Vector"])
    pw = nt.nodes.new("ShaderNodeMath")
    pw.operation = "POWER"
    pw.inputs[1].default_value = 2.2
    nt.links.new(gr.outputs["Fac"], pw.inputs[0])
    mul = nt.nodes.new("ShaderNodeMath")
    mul.operation = "MULTIPLY"
    mul.inputs[1].default_value = 1.6
    nt.links.new(pw.outputs[0], mul.inputs[0])
    nt.links.new(mul.outputs[0], em.inputs["Strength"])
    plane("backdrop", 70, 40, (0, 34, 9), back, rot=(math.radians(90), 0, 0))

    # the brand stripes: an orange-red light bar and a thin gold one, slanting up to the right behind the hero,
    # a fainter pair further back for depth; a glint runs along them once per loop
    def stripe_mat(name, col, strength, glint):
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        nt = m.node_tree
        nt.nodes.clear()
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        em = nt.nodes.new("ShaderNodeEmission")
        em.inputs["Color"].default_value = lin(col)
        tc = nt.nodes.new("ShaderNodeTexCoord")
        sep = nt.nodes.new("ShaderNodeSeparateXYZ")
        nt.links.new(tc.outputs["Object"], sep.inputs[0])
        sub = nt.nodes.new("ShaderNodeMath")
        sub.operation = "SUBTRACT"
        nt.links.new(sep.outputs["X"], sub.inputs[0])
        ab = nt.nodes.new("ShaderNodeMath")
        ab.operation = "ABSOLUTE"
        nt.links.new(sub.outputs[0], ab.inputs[0])
        g = nt.nodes.new("ShaderNodeMapRange")
        g.inputs["From Min"].default_value = 0.0
        g.inputs["From Max"].default_value = 2.2
        g.inputs["To Min"].default_value = glint
        g.inputs["To Max"].default_value = 0.0
        nt.links.new(ab.outputs[0], g.inputs["Value"])
        add = nt.nodes.new("ShaderNodeMath")
        add.operation = "ADD"
        add.inputs[1].default_value = strength
        nt.links.new(g.outputs["Result"], add.inputs[0])
        nt.links.new(add.outputs[0], em.inputs["Strength"])
        nt.links.new(em.outputs[0], out.inputs["Surface"])
        return m, sub.inputs[1]
    glints = []
    for (name, col, th, z, y, s, gl, length) in [
        ("stripe_red", (1.0, 0.27, 0.12), 0.34, 2.05, 8.0, 7.0, 30.0, 26),
        ("stripe_gold", (1.0, 0.78, 0.32), 0.08, 1.55, 8.05, 9.0, 40.0, 26),
        ("stripe_red_far", (0.9, 0.2, 0.1), 0.22, 3.9, 16.0, 2.2, 10.0, 34),
        ("stripe_gold_far", (1.0, 0.75, 0.3), 0.06, 3.45, 16.05, 3.0, 12.0, 34),
    ]:
        m, gsock = stripe_mat(name, col, s, gl)
        bar = box(name, (length, 0.12, th), (0, y, z), m, bevel=0.02)
        bar.rotation_euler = (0, math.radians(-17), 0)  # rises to the right, like the old poster
        glints.append((gsock, length))
        light(name + "_spill", "AREA", (0, y - 0.3, z), (0, y - 3, z - 2), 900 * th, col, size=length * 0.6)

    def run_glint(fr, ph):
        for gsock, length in glints:
            gsock.default_value = -length / 2 - 4 + ph * (length + 8)  # off the bar at both ends: seamless
            gsock.keyframe_insert("default_value", frame=fr)
    every_frame(run_glint)
    for name in ("stripe_red", "stripe_gold", "stripe_red_far", "stripe_gold_far"):
        linear_keys(bpy.data.materials[name].node_tree)

    # glass shards from the intro's broken wall and padel balls, hanging in the air, turning slowly
    glass = principled("shard_glass", (0.85, 0.95, 1.0), rough=0.02, transmission=1.0, ior=1.5)
    rnd = random.Random(21)

    def shard(name):
        def build(bm):
            n = rnd.randint(3, 5)
            pts = []
            for k in range(n):
                ang = k / n * math.tau + rnd.uniform(-0.4, 0.4)
                r = rnd.uniform(0.12, 0.42)
                pts.append((r * math.cos(ang), r * math.sin(ang)))
            top = [bm.verts.new((x, y, 0.012)) for x, y in pts]
            bot = [bm.verts.new((x, y, -0.012)) for x, y in pts]
            bm.faces.new(top)
            bm.faces.new(list(reversed(bot)))
            for k in range(n):
                bm.faces.new((top[k], top[(k + 1) % n], bot[(k + 1) % n], bot[k]))
        return obj(name, mesh_from(name, build), glass)
    floaters = []
    for i in range(26):
        s = shard("shard")
        side = rnd.choice((-1, 1))
        base = (side * rnd.uniform(1.4, 4.5), rnd.uniform(3.5, 12), rnd.uniform(0.6, 6.5))
        sz = rnd.uniform(0.6, 1.6)
        s.scale = (sz, sz, 1)
        floaters.append((s, base, (rnd.random() * math.tau, rnd.random() * math.tau, rnd.random() * math.tau), rnd.uniform(0.08, 0.22)))
    ball_m = principled("ball", (0.86, 0.95, 0.18), rough=0.9, sheen=1.0, emit=(0.86, 0.95, 0.18), emit_strength=0.15)
    seam = principled("seam", (0.95, 0.96, 0.9), rough=0.6)
    for (x, y, z, r) in [(-1.55, 3.6, 2.35, 0.11), (1.6, 5.0, 1.25, 0.11), (2.6, 9.5, 4.3, 0.11), (-3.2, 11.0, 0.9, 0.11)]:
        b = sphere("ball", r * 1.6, ball_m, (x, y, z), seg=32)
        r = r * 1.6
        bpy.ops.mesh.primitive_torus_add(major_radius=r * 1.002, minor_radius=r * 0.06, location=(0, 0, 0))
        t = bpy.context.active_object
        t.data.materials.append(seam)
        t.parent = b
        t.rotation_euler = (0.5, 0.3, 0)
        floaters.append((b, (x, y, z), (rnd.random() * math.tau, 0, 0), 0.12))

    def float_all(fr, ph):
        for k, (o, base, r0, amp) in enumerate(floaters):
            a1 = ph * math.tau + k * 0.7
            o.location = (base[0] + amp * 0.5 * math.sin(a1), base[1], base[2] + amp * math.sin(a1 + 1.0))
            o.rotation_euler = (r0[0] + ph * math.tau, r0[1] + math.sin(a1) * 0.4, r0[2] + ph * math.tau * (1 if k % 2 else -1))
            o.keyframe_insert("location", frame=fr)
            o.keyframe_insert("rotation_euler", frame=fr)
    every_frame(float_all)
    for o, *_ in floaters:
        linear_keys(o)
    # two light shafts from the top corners, crossing behind the logo (the old poster's beams, now with depth)
    beam_m, _, _ = beam_material("beam", (0.6, 0.75, 1.0), 0.2)
    shafts = []
    for x in (-5.5, 5.5):
        cb = cone("shaft", 0.2, 3.0, beam_m)
        cb.location = (x, 14.0, 14.0)
        cb.scale = (1, 1, 17.0)
        shafts.append((cb, x))

    def sway(fr, ph):
        for cb, x in shafts:
            look_at(cb, (-x * 0.25 + (1.6 if x < 0 else -1.6) * math.sin(ph * math.tau), 5.0, 0))
            cb.keyframe_insert("rotation_euler", frame=fr)
    every_frame(sway)
    for cb, _ in shafts:
        linear_keys(cb)
    # rim lights: cool from the back left, warm from the back right, a soft top key, a pool for the hero
    light("rim_cool", "AREA", (-7, 14, 5), (0, 4, 1.5), 4000, (0.35, 0.55, 1.0), size=5)
    light("rim_warm", "AREA", (7, 14, 5), (0, 4, 1.5), 3000, (1.0, 0.5, 0.25), size=5)
    light("top", "AREA", (0, 6, 12), (0, 6, 0), 1500, (0.85, 0.9, 1.0), size=8)
    light("pool", "SPOT", (0.0, 0.6, 6.0), (0.0, 3.2, 0), 900, (1.0, 0.92, 0.82), size=1.0, spot=math.radians(32), blend=0.9)
    dust = emission("dust", (1.0, 0.85, 0.6), 10)[0]
    for i in range(60):
        base = (rnd.uniform(-5, 5), rnd.uniform(3, 14), rnd.uniform(0.3, 7))
        d = sphere("dust", rnd.uniform(0.008, 0.02), dust, base, seg=6)
        floaters_d = (d, base, rnd.random())

        def mv(fr, ph, d=d, base=base, p0=floaters_d[2]):
            ang = (ph + p0) * math.tau
            d.location = (base[0] + 0.25 * math.cos(ang), base[1], base[2] + 0.35 * math.sin(ang))
            d.keyframe_insert("location", frame=fr)
        every_frame(mv)
        linear_keys(d)
    co = camera(sc, (0.0, 0.2, 1.3), (0.0, 12.0, 2.9), 24, dof=(8.0, 3.2))
    sway_camera(co, (0.0, 0.2, 1.3), (0.15, 0.1, 0.06, math.radians(0.5)))
    post(sc, a, bloom=0.8, threshold=0.75, vig=0.48)


# ------------------------------------------------------------------ the between-games backdrop (--cut)


def cut_camera(sc):
    """The same place as a close-up backdrop for the cutscenes between games: the camera low on the court, the stands far out of
    focus, a warm pool of light where the player stands (in the game at 73 % of the height, the feet of the drawn player)."""
    co = sc.camera
    co.animation_data_clear()
    co.location = (0.0, 1.0, 1.35)
    look_at(co, (0.0, 8.0, 1.35))
    cd = co.data
    cd.lens = 40
    cd.dof.use_dof = True
    cd.dof.focus_distance = 6.5
    cd.dof.aperture_fstop = 0.45
    light("cut_pool", "SPOT", (0.0, 5.5, 6.5), (0.0, 7.5, 0.0), 1800, (1.0, 0.9, 0.75), size=1.2, spot=math.radians(30), blend=0.9)


# The pictures behind the special shots (HERO > SPECIAL), square. For each: where the hero stands (court metres), which way the camera
# looks (degrees from the far glass, to the left), his place across the picture, and the ball's way from his racket in court metres
# (x, y, height). The game draws the hero and the ball itself: `tile_camera` prints the way as shares of the picture for `specialMoves.ts`.
TILES = {
    "fence": ((0.6, 8.0), 26, 0.28, [(0.0, 12.5, 2.8), (-0.6, 16.6, 0.05), (-1.1, 19.6, 3.4), (-1.5, 22.0, 5.4), (-1.7, 24.0, 6.2)]),
    "side": ((-0.7, 8.2), 40, 0.26, [(-2.6, 12.5, 1.8), (-4.2, 16.0, 0.05), (-4.95, 17.2, 0.42), (-4.6, 17.9, 0.12), (-4.5, 18.3, 0.05)]),
    "corner": ((2.0, 9.0), 0, 0.27, [(2.9, 11.0, 2.5), (3.9, 16.0, 1.5), (4.6, 19.4, 0.06)]),
    "drop": ((1.9, 7.8), 66, 0.27, [(0.9, 9.0, 2.0), (-0.3, 10.05, 1.45), (-1.4, 11.3, 0.06)]),
    "deep": ((-0.2, 3.9), 0, 0.42, [(0.7, 6.0, 1.5), (2.0, 10.0, 1.9), (3.6, 14.5, 0.05)]),
    "net": ((-0.2, 7.7), 0, 0.42, [(0.4, 9.0, 1.9), (1.2, 11.0, 1.5), (2.5, 14.5, 0.05)]),
}

# The same for an upright 9:16 frame (`--tall`): his feet at 80 %, because the apps cover the bottom of a clip.
TILES_TALL = {
    "fence": ((0.6, 8.0), 16, 0.34, [(0.4, 12.0, 3.0), (0.3, 16.6, 0.05), (0.1, 19.6, 3.6), (0.0, 22.0, 5.6), (-0.2, 24.0, 6.6)]),
    "side": ((-0.7, 8.2), 36, 0.32, [(-2.4, 11.5, 1.9), (-4.2, 15.0, 0.05), (-4.95, 16.0, 0.45), (-4.7, 16.5, 0.12), (-4.6, 16.8, 0.05)]),
    "corner": ((2.6, 9.0), 2, 0.33, [(3.2, 11.0, 2.6), (4.0, 16.0, 1.6), (4.55, 19.4, 0.06)]),
    "drop": ((1.9, 7.8), 60, 0.33, [(1.1, 9.0, 2.1), (-0.1, 10.05, 1.5), (-1.0, 11.0, 0.06)]),
    "deep": ((-0.2, 3.9), 0, 0.4, [(0.35, 6.0, 1.6), (1.0, 10.0, 2.0), (1.7, 14.5, 0.05)]),
    "net": ((-0.2, 7.7), 0, 0.4, [(0.25, 9.0, 2.0), (0.6, 11.0, 1.6), (1.2, 14.5, 0.05)]),
}


def tile_camera(sc, name, upright=False):
    """An eye-level camera 3.6 m from the hero that shows 2.55 m from top to bottom where he stands, his feet at 95 % of the height."""
    (hx, hy), left, fx, way = (TILES_TALL if upright else TILES)[name]
    far, tall, high, feet, aspect = (4.6, 3.9, 1.5, 0.80, 9 / 16) if upright else (3.6, 2.55, 1.5, 0.95, 1.0)
    ang = math.radians(left)
    look, right = (-math.sin(ang), math.cos(ang)), (math.cos(ang), math.sin(ang))
    s = (fx - 0.5) * tall * aspect
    co = sc.camera
    co.animation_data_clear()
    co.location = (hx - far * look[0] - s * right[0], hy - far * look[1] - s * right[1], high)
    look_at(co, (co.location[0] + look[0], co.location[1] + look[1], high))
    cd = co.data
    cd.sensor_fit = "VERTICAL"
    cd.lens = 36.0 * far / tall
    horizon = feet - high / tall
    cd.shift_y = horizon - 0.5
    cd.dof.use_dof = True
    cd.dof.focus_distance = 7.0
    cd.dof.aperture_fstop = 1.1
    pool = bpy.data.objects["tile_pool"]
    pool.location = (hx, hy - 1.5, 7.0)
    look_at(pool, (hx, hy + 0.6, 0.0))
    pts = []
    for (x, y, z) in way:
        dx, dy = x - co.location[0], y - co.location[1]
        d = dx * look[0] + dy * look[1]
        pts.append([round(0.5 + (dx * right[0] + dy * right[1]) / (d * tall * aspect / far), 3), round(horizon - (z - high) / (d * tall / far), 3), round(far / d, 2)])
    print("PorTres tile", name, pts, flush=True)


# ------------------------------------------------------------------ output


def main():
    a = parse_args()
    sc = setup(a)
    {"night": build_night, "arena": build_arena, "brand": build_brand}[a["concept"]](sc, a)
    if a["cut"]:
        cut_camera(sc)
    os.makedirs(a["out"], exist_ok=True)
    if a["tile"]:  # one of TILES, or all of them
        light("tile_pool", "SPOT", (0, 0, 7), (0, 0, 0), 1500, (1.0, 0.9, 0.75), size=1.2, spot=math.radians(32), blend=0.9)
        # a net one can see through (the ball lands behind it), and the stripes of the boards along the sides too
        sheer = emission("sheer", (0.004, 0.005, 0.01), 1.0, transparent=0.6)[0]
        bpy.data.objects["net"].data.materials.clear()
        bpy.data.objects["net"].data.materials.append(sheer)
        thread = principled("thread", (0.01, 0.012, 0.02), rough=0.8)
        for k in range(1, 91):
            box("thread_v", (0.012, 0.012, 0.86), (-5 + k * 0.11, 10, 0.43), thread)
        for k in range(1, 8):
            box("thread_h", (10, 0.012, 0.012), (0, 10, k * 0.11), thread)
        led = bpy.data.materials["led"]
        for o in [o for o in bpy.data.objects if o.name.startswith("led_side")]:
            x = o.location.x
            bpy.data.objects.remove(o)
            box("led_long", (24, 0.12, 0.9), (x, 10.5, 0.45), led, rot=(0, 0, math.pi / 2))
        sc.render.image_settings.file_format = "PNG"
        for name in TILES if a["tile"] == "all" else [a["tile"]]:
            sc.frame_set(a["still"] or 30)
            tile_camera(sc, name, a["tall"])
            sc.render.filepath = os.path.join(a["out"], f"tile_{name}.png")
            bpy.ops.render.render(write_still=True)
        return
    if a["still"] is not None:
        sc.frame_set(a["still"])
        sc.render.image_settings.file_format = "PNG"
        sc.render.image_settings.color_mode = "RGB"
        sc.render.filepath = os.path.join(a["out"], f"{'cut' if a['cut'] else 'title'}_{a['concept']}_{a['still']:03d}.png")
        bpy.ops.render.render(write_still=True)
        print("PorTres: wrote", sc.render.filepath, flush=True)
        return
    sc.frame_start, sc.frame_end = a["frames"]
    sc.frame_step = a["step"]
    if a["png"]:  # frames as PNG (previews, or to encode yourself)
        if hasattr(sc.render.image_settings, "media_type"):
            sc.render.image_settings.media_type = "IMAGE"
        sc.render.image_settings.file_format = "PNG"
        sc.render.image_settings.color_mode = "RGB"
        sc.render.filepath = os.path.join(a["out"], f"{a['concept']}_####")
        bpy.ops.render.render(animation=True)
        print("PorTres: wrote frames to", a["out"], flush=True)
        return
    if hasattr(sc.render.image_settings, "media_type"):
        sc.render.image_settings.media_type = "VIDEO"
    sc.render.image_settings.file_format = "FFMPEG"
    sc.render.ffmpeg.format = "MPEG4"
    sc.render.ffmpeg.codec = "H264"
    sc.render.ffmpeg.constant_rate_factor = "HIGH"
    sc.render.ffmpeg.gopsize = 30
    sc.render.filepath = os.path.join(a["out"], f"title_{a['concept']}.mp4")
    bpy.ops.render.render(animation=True)
    print("PorTres: wrote", sc.render.filepath, flush=True)


main()

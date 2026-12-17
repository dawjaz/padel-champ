"""PorTres cutscene backdrops (stills, 720x1280): the players' tunnel, seen from inside, the bright arena at its end.

Used behind the rival's face-off before a match (BracketScene, darkened under the text) and the walk-on cutscene.

Usage (Blender 4.2+ / 5.x, or `pip install bpy`):
  blender -b -P portres_cuts.py -- --out ./cuts [--res 720x1280] [--samples 48] [--cpu]
Writes cuts/tunnel.png (convert to JPG for the game).
"""
import math
import os
import random
import sys

import bpy
import bmesh
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)


def parse():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    a = {"out": os.path.abspath("cuts"), "res": (720, 1280), "samples": 48, "cpu": False}
    i = 0
    while i < len(argv):
        k = argv[i]
        if k == "--cpu":
            a["cpu"] = True
            i += 1
            continue
        v = argv[i + 1]
        if k == "--out":
            a["out"] = os.path.abspath(v)
        elif k == "--res":
            w, h = v.lower().split("x")
            a["res"] = (int(w), int(h))
        elif k == "--samples":
            a["samples"] = int(v)
        i += 2
    return a


def lin(c):
    f = lambda v: ((v + 0.055) / 1.055) ** 2.4 if v > 0.04045 else v / 12.92
    return (f(c[0]), f(c[1]), f(c[2]), 1.0)


def set_in(node, names, value):
    for n in names if isinstance(names, (list, tuple)) else [names]:
        if n in node.inputs:
            node.inputs[n].default_value = value
            return


def principled(name, col, rough=0.5, metal=0.0, coat=0.0, emit=None, emit_strength=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    set_in(b, "Base Color", lin(col))
    set_in(b, "Roughness", rough)
    set_in(b, "Metallic", metal)
    set_in(b, ["Coat Weight", "Clearcoat"], coat)
    if emit:
        set_in(b, ["Emission Color", "Emission"], lin(emit))
        set_in(b, "Emission Strength", emit_strength)
    return m


def emission(name, col, strength):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    e = nt.nodes.new("ShaderNodeEmission")
    e.inputs["Color"].default_value = lin(col)
    e.inputs["Strength"].default_value = strength
    nt.links.new(e.outputs[0], out.inputs["Surface"])
    return m


def box(name, size, loc, mat, rot=None):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(mat)
    o.location = loc
    if rot:
        o.rotation_euler = rot
    return o


def look_at(o, target):
    d = Vector(target) - Vector(o.location)
    o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()


def light(name, kind, loc, target, energy, col=(1, 1, 1), size=0.5, spot=None, blend=0.5):
    d = bpy.data.lights.new(name, kind)
    d.energy, d.color = energy, col
    if kind == "AREA":
        d.size = size
    else:
        d.shadow_soft_size = size
    if kind == "SPOT":
        d.spot_size = spot or math.radians(45)
        d.spot_blend = blend
    o = bpy.data.objects.new(name, d)
    bpy.context.scene.collection.objects.link(o)
    o.location = loc
    o.visible_camera = False
    if target is not None:
        look_at(o, target)
    return o


def beam(name, loc, target, r_top, r_bottom, col, amount):
    """A soft light shaft (cone, emission fading to its silhouette), as in the title and ceremony scripts."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = lin(col)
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
    mul = nt.nodes.new("ShaderNodeMath")
    mul.operation = "MULTIPLY"
    mul.inputs[1].default_value = amount
    nt.links.new(pw.outputs[0], mul.inputs[0])
    mx = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(mul.outputs[0], mx.inputs["Fac"])
    nt.links.new(tr.outputs[0], mx.inputs[1])
    nt.links.new(em.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], out.inputs["Surface"])
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=False, segments=40, radius1=r_bottom, radius2=r_top, depth=1.0)
    for v in bm.verts:
        v.co.z -= 0.5
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(m)
    o.location = loc
    o.scale = (1, 1, (Vector(target) - Vector(loc)).length)
    look_at(o, target)
    return o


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
                if any(d.type == dt for d in prefs.devices):
                    for d in prefs.devices:
                        d.use = d.type == dt
                    sc.cycles.device = "GPU"
                    break
        except Exception:
            pass
    sc.cycles.samples = a["samples"]
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 6
    sc.render.resolution_x, sc.render.resolution_y = a["res"]
    sc.view_settings.view_transform = "AgX"
    try:
        sc.view_settings.look = "AgX - Medium High Contrast"
    except Exception:
        pass
    w = bpy.data.worlds.new("w")
    sc.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs["Color"].default_value = lin((0.004, 0.005, 0.01))
    return sc


def post(sc, a):
    ng = bpy.data.node_groups.new("post", "CompositorNodeTree")
    ng.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    rl = ng.nodes.new("CompositorNodeRLayers")
    gl = ng.nodes.new("CompositorNodeGlare")
    gl.inputs["Type"].default_value = "Bloom"
    set_in(gl, "Threshold", 0.8)
    set_in(gl, "Strength", 0.7)
    set_in(gl, "Size", 0.7)
    out = ng.nodes.new("NodeGroupOutput")
    ng.links.new(rl.outputs["Image"], gl.inputs["Image"])
    ng.links.new(gl.outputs["Image"], out.inputs[0])
    sc.compositing_node_group = ng
    sc.render.use_compositing = True


def build_tunnel(sc, a):
    """The tunnel runs along +y from the camera to the arena: 3.2 m wide, 3 m high, 17 m long; the opening is bright."""
    L, W, H = 17.0, 3.2, 3.0
    floor = principled("floor", (0.05, 0.055, 0.065), rough=0.22, coat=0.6)
    wall = principled("wall", (0.06, 0.065, 0.08), rough=0.65)
    ceil = principled("ceil", (0.03, 0.03, 0.035), rough=0.8)
    box("floor", (W, L, 0.05), (0, L / 2, -0.025), floor)
    box("ceiling", (W, L, 0.05), (0, L / 2, H + 0.025), ceil)
    for sx in (-1, 1):
        box("wall", (0.05, L, H), (sx * (W / 2 + 0.025), L / 2, H / 2), wall)
    # LED strips along the top corners and a low guide line on the floor edges: they draw the eye to the light at the end
    led = emission("led", (0.75, 0.85, 1.0), 9.0)
    warm = emission("warm", (1.0, 0.55, 0.2), 6.0)
    for sx in (-1, 1):
        box("led_top", (0.05, L, 0.04), (sx * (W / 2 - 0.04), L / 2, H - 0.04), led)
        box("led_floor", (0.04, L, 0.02), (sx * (W / 2 - 0.05), L / 2, 0.02), warm)
    # brand panels on the walls: dark slabs with the logo's orange-red and gold stripes, slanted like the logo
    red = emission("stripe_red", (1.0, 0.27, 0.12), 3.0)
    gold = emission("stripe_gold", (1.0, 0.78, 0.32), 3.5)
    panel = principled("panel", (0.02, 0.022, 0.035), rough=0.7)
    for k, y in enumerate((3.0, 7.5, 12.0)):
        for sx in (-1, 1):
            x = sx * (W / 2 - 0.02)
            box("panel", (0.03, 3.0, 1.6), (x, y, 1.5), panel)
            box("s_red", (0.035, 2.6, 0.16), (x, y, 1.45), red, rot=(math.radians(-14 * sx), 0, 0))
            box("s_gold", (0.035, 2.6, 0.05), (x, y, 1.25), gold, rot=(math.radians(-14 * sx), 0, 0))
    # ceiling lamps: soft pools down the tunnel
    lamp = emission("lamp", (1.0, 0.95, 0.88), 14.0)
    for y in range(2, int(L), 4):
        box("lamp", (1.0, 0.4, 0.02), (0, y, H - 0.02), lamp)
        light("pool", "AREA", (0, y, H - 0.1), (0, y, 0), 120, (1.0, 0.93, 0.82), size=1.0)
    # the arena at the end: a bright opening, haze and beams coming in, blurred crowd lights beyond
    glow = emission("arena_glow", (0.85, 0.9, 1.0), 6.0)
    box("opening", (W, 0.05, H), (0, L + 0.2, H / 2), glow)
    rnd = random.Random(3)
    dots = [emission(f"dot{k}", c, 25.0) for k, c in enumerate([(1.0, 0.95, 0.85), (1.0, 0.7, 0.4), (0.7, 0.8, 1.0)])]
    for k in range(70):
        x = rnd.uniform(-W / 2 + 0.1, W / 2 - 0.1)
        z = rnd.uniform(0.8, H - 0.2)
        box("crowd_light", (0.05, 0.02, 0.05), (x, L + 0.15, z), dots[k % 3])
    light("arena", "AREA", (0, L + 0.5, H / 2), (0, L - 6, 1.0), 3500, (0.85, 0.9, 1.0), size=3.0)
    for x, col in ((-0.9, (1.0, 0.85, 0.65)), (0.9, (0.75, 0.85, 1.0))):
        beam("shaft", (x, L + 0.3, H - 0.2), (x * 0.3, L - 9, 0.0), 0.3, 1.8, col, 0.16)
    # camera: low, near the start of the tunnel, looking out to the light; the end slightly soft
    cd = bpy.data.cameras.new("cam")
    cd.lens = 24
    cd.sensor_fit = "VERTICAL"
    cd.sensor_height = 36
    cd.dof.use_dof = True
    cd.dof.focus_distance = 7.0
    cd.dof.aperture_fstop = 1.6
    co = bpy.data.objects.new("cam", cd)
    sc.collection.objects.link(co)
    co.location = (0.0, 0.4, 1.25)
    look_at(co, (0.0, L, 1.45))
    sc.camera = co
    post(sc, a)


def main():
    a = parse()
    sc = setup(a)
    build_tunnel(sc, a)
    os.makedirs(a["out"], exist_ok=True)
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGB"
    sc.render.filepath = os.path.join(a["out"], "tunnel.png")
    bpy.ops.render.render(write_still=True)
    print("PorTres: wrote", sc.render.filepath, flush=True)


main()

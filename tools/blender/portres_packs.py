"""PorTres: pack opening clips and reveal bursts (Blender 5.3, Cycles). Written straight to MP4 (H.264, no sound).

  pack_gear.mp4, pack_premium.mp4   540x960, 80 frames (2.67 s): a foil pack drops in, hovers with a light sweep, shakes, tears open
                                     at the top, light and sparks pour out, the picture flashes to the light card screen (#eef4ff).
  burst_rare/epic/legendary.mp4     540x540, 36 frames (1.2 s) on pure black: flash, shock rings, light rays, sparks in the rarity's
                                     colour. The game lays them over a dimmed screen with additive blending (black = transparent).
  burst_levelup.mp4                 the same for a level up (gold and white, stars rising), for the result screen.
  icon_gear.png, icon_premium.png   the pack as a still, transparent background (360x480): the shop and the face-down cards.

Run (Blender 5.3; a graphics card is found by itself):
  blender -b -P portres_packs.py -- --all --out ./packs
  blender -b -P portres_packs.py -- --only pack_premium --out ./packs
Options: --res-scale 1.0  --samples 48  --png (frames as PNG, for checking)  --frames 0-79  --cpu
Copy the files to public/assets/packs/.
"""
import math
import os
import random
import sys

import bpy
import bmesh
from mathutils import Euler, Vector

FPS = 30
PACKS = {
    # foil, stripe, emblem, glow of the opening
    "gear": dict(foil=(0.10, 0.30, 0.85), stripe=(0.97, 0.36, 0.10), emblem=(0.95, 0.96, 1.0), glow=(0.75, 0.88, 1.0)),
    "premium": dict(foil=(0.16, 0.16, 0.17), stripe=(1.0, 0.76, 0.30), emblem=(1.0, 0.78, 0.34), glow=(1.0, 0.86, 0.55)),
}
BURSTS = {
    "rare": dict(col=(0.25, 0.55, 1.0), col2=(0.75, 0.88, 1.0), rays=10, sparks=40, rings=1, stars=0, power=1.0),
    "epic": dict(col=(0.62, 0.25, 1.0), col2=(1.0, 0.7, 1.0), rays=14, sparks=70, rings=2, stars=0, power=1.3),
    "legendary": dict(col=(1.0, 0.66, 0.05), col2=(1.0, 0.95, 0.7), rays=20, sparks=110, rings=3, stars=12, power=1.7),
    "levelup": dict(col=(1.0, 0.78, 0.25), col2=(1.0, 1.0, 1.0), rays=16, sparks=80, rings=2, stars=24, power=1.5, rise=True),
    # between games: GAME! (gold, behind the player) and GAME TO THEM (no flash: a cold breath, slow blue dust falling)
    "gamewon": dict(col=(1.0, 0.62, 0.12), col2=(1.0, 0.92, 0.7), rays=12, sparks=60, rings=1, stars=10, power=1.25, rise=True),
    # after the match: MATCH WON!, the gold burst of a game one size bigger (more rays, rings, stars, sparks rising)
    "matchwon": dict(col=(1.0, 0.68, 0.14), col2=(1.0, 0.96, 0.82), rays=22, sparks=130, rings=3, stars=30, power=1.9, rise=True),
    # before the match: VS, our orange against their blue, rays of both colours clashing
    "versus": dict(col=(1.0, 0.45, 0.1), col2=(0.3, 0.6, 1.0), rays=16, sparks=80, rings=1, stars=0, power=1.35),
    "gamelost": dict(col=(0.3, 0.48, 0.95), col2=(0.62, 0.75, 1.0), rays=0, sparks=70, rings=0, stars=0, power=0.55, fall=True, core=0.0),
}
LIGHT_SCREEN = (0.933, 0.957, 1.0)  # the card screen's background (#eef4ff), the pack clip ends on it


def parse():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    a = dict(all=False, only=None, out="./packs", scale=1.0, samples=48, png=False, frames=None, cpu=False)
    i = 0
    while i < len(argv):
        k = argv[i]
        if k == "--all":
            a["all"] = True
        elif k == "--only":
            a["only"] = argv[i + 1]; i += 1
        elif k == "--out":
            a["out"] = argv[i + 1]; i += 1
        elif k == "--res-scale":
            a["scale"] = float(argv[i + 1]); i += 1
        elif k == "--samples":
            a["samples"] = int(argv[i + 1]); i += 1
        elif k == "--png":
            a["png"] = True
        elif k == "--frames":
            f0, f1 = argv[i + 1].split("-"); a["frames"] = (int(f0), int(f1)); i += 1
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


def principled(name, col, rough=0.5, metal=0.0, emit=None, emit_strength=0.0, bump=0.0, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    set_in(b, "Base Color", lin(col))
    set_in(b, "Roughness", rough)
    set_in(b, "Metallic", metal)
    set_in(b, ["Coat Weight"], coat)
    if emit is not None:
        set_in(b, ["Emission Color"], lin(emit))
        set_in(b, "Emission Strength", emit_strength)
    if bump > 0:  # crinkled foil
        nz = nt.nodes.new("ShaderNodeTexNoise")
        nz.inputs["Scale"].default_value = 18.0
        nz.inputs["Detail"].default_value = 8.0
        nz.inputs["Roughness"].default_value = 0.7
        bp = nt.nodes.new("ShaderNodeBump")
        bp.inputs["Strength"].default_value = bump
        bp.inputs["Distance"].default_value = 0.02
        nt.links.new(nz.outputs["Fac"], bp.inputs["Height"])
        nt.links.new(bp.outputs["Normal"], b.inputs["Normal"])
    return m


def emission(name, col, strength, transparent=0.0):
    """Emission (optionally mixed with transparency). Returns (material, strength socket, mix factor socket or None)."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    e = nt.nodes.new("ShaderNodeEmission")
    e.inputs["Color"].default_value = lin(col)
    e.inputs["Strength"].default_value = strength
    t = nt.nodes.new("ShaderNodeBsdfTransparent")
    mx = nt.nodes.new("ShaderNodeMixShader")
    mx.inputs["Fac"].default_value = transparent
    nt.links.new(e.outputs[0], mx.inputs[1])
    nt.links.new(t.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], out.inputs["Surface"])
    return m, e.inputs["Strength"], mx.inputs["Fac"]


def obj(name, me, mat=None):
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    if mat:
        o.data.materials.append(mat)
    return o


def mesh(name, build):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    build(bm)
    bm.to_mesh(me)
    bm.free()
    return me


def sphere(name, r, mat, seg=12):
    o = obj(name, mesh(name, lambda bm: bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=max(4, seg // 2), radius=r)), mat)
    for p in o.data.polygons:
        p.use_smooth = True
    return o


def key(o, f, loc=True, rot=True, scale=False):
    if loc:
        o.keyframe_insert("location", frame=f)
    if rot:
        o.keyframe_insert("rotation_euler", frame=f)
    if scale:
        o.keyframe_insert("scale", frame=f)


def keyval(sock, v, f):
    sock.default_value = v
    sock.keyframe_insert("default_value", frame=f)


def ease_out(x, p=3):
    x = min(max(x, 0.0), 1.0)
    return 1 - (1 - x) ** p


def ease_out_back(x, s=1.7):
    x = min(max(x, 0.0), 1.0)
    return 1 + (s + 1) * (x - 1) ** 3 + s * (x - 1) ** 2


def smoothstep(a, b, x):
    t = min(max((x - a) / (b - a), 0.0), 1.0)
    return t * t * (3 - 2 * t)


def setup(a, w, h, frames, black=False):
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
                if [d for d in prefs.devices if d.type == dt]:
                    for d in prefs.devices:
                        d.use = d.type == dt
                    sc.cycles.device = "GPU"
                    print("PorTres: rendering on", dt, flush=True)
                    break
        except Exception:
            pass
    sc.cycles.samples = a["samples"]
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 6
    sc.cycles.transparent_max_bounces = 16
    sc.cycles.caustics_reflective = False
    sc.cycles.caustics_refractive = False
    sc.render.resolution_x, sc.render.resolution_y = int(w * a["scale"]), int(h * a["scale"])
    sc.render.resolution_percentage = 100
    sc.render.fps = FPS
    sc.render.use_motion_blur = True
    sc.render.motion_blur_shutter = 0.5
    sc.render.use_persistent_data = True
    sc.view_settings.view_transform = "AgX"
    try:
        sc.view_settings.look = "AgX - Medium High Contrast" if not black else "None"
        if black:
            sc.view_settings.view_transform = "Standard"
    except Exception:
        pass
    sc.frame_start, sc.frame_end = 0, frames - 1
    wd = bpy.data.worlds.new("w")
    sc.world = wd
    wd.use_nodes = True
    wd.node_tree.nodes["Background"].inputs["Color"].default_value = (0, 0, 0, 1) if black else lin((0.02, 0.03, 0.07))
    wd.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.0 if black else 1.0
    if not black:  # the camera sees a dark backdrop; the foil reflects a soft studio (bright above, dark below)
        nt = wd.node_tree
        bg = nt.nodes["Background"]
        tc = nt.nodes.new("ShaderNodeTexCoord")
        sep = nt.nodes.new("ShaderNodeSeparateXYZ")
        mr = nt.nodes.new("ShaderNodeMapRange")
        mr.inputs["From Min"].default_value = -1.0
        mr.inputs["From Max"].default_value = 1.0
        ramp = nt.nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.elements[0].position = 0.30
        ramp.color_ramp.elements[0].color = (0.02, 0.022, 0.03, 1)
        ramp.color_ramp.elements[1].position = 0.62
        ramp.color_ramp.elements[1].color = (0.9, 0.9, 0.95, 1)
        lp = nt.nodes.new("ShaderNodeLightPath")
        mix = nt.nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        nt.links.new(tc.outputs["Generated"], sep.inputs[0])
        nt.links.new(sep.outputs["Z"], mr.inputs["Value"])
        nt.links.new(mr.outputs["Result"], ramp.inputs["Fac"])
        nt.links.new(lp.outputs["Is Camera Ray"], mix.inputs["Factor"])
        nt.links.new(ramp.outputs["Color"], mix.inputs[6])
        mix.inputs[7].default_value = lin((0.02, 0.03, 0.07))
        nt.links.new(mix.outputs[2], bg.inputs["Color"])
    # bloom
    ng = bpy.data.node_groups.new("post", "CompositorNodeTree")
    ng.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    rl = ng.nodes.new("CompositorNodeRLayers")
    gl = ng.nodes.new("CompositorNodeGlare")
    gl.inputs["Type"].default_value = "Bloom"
    set_in(gl, "Threshold", 1.0 if black else 0.8)
    set_in(gl, "Strength", 0.35 if black else 0.5)
    set_in(gl, "Size", 0.6)
    out = ng.nodes.new("NodeGroupOutput")
    ng.links.new(rl.outputs["Image"], gl.inputs["Image"])
    ng.links.new(gl.outputs["Image"], out.inputs[0])
    sc.compositing_node_group = ng
    sc.render.use_compositing = True
    return sc


def camera(sc, loc, target, lens=50):
    cd = bpy.data.cameras.new("cam")
    cd.lens = lens
    cd.sensor_fit = "VERTICAL"
    cd.sensor_height = 36
    cam = bpy.data.objects.new("cam", cd)
    sc.collection.objects.link(cam)
    sc.camera = cam
    cam.location = loc
    cam.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    return cam


def area(sc, name, loc, target, energy, size, col=(1, 1, 1), size_y=None):
    d = bpy.data.lights.new(name, "AREA")
    d.energy, d.size, d.color = energy, size, col
    if size_y:
        d.shape = "RECTANGLE"
        d.size_y = size_y
    o = bpy.data.objects.new(name, d)
    sc.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    o.visible_camera = False
    return o


# ------------------------------------------------------------------ the pack clip


def foil_piece(name, x0, x1, y0, y1, mat, pillow=0.06, nx=24, ny=20, crimp_top=False, crimp_bottom=False):
    """A pillowed foil rectangle (in the XZ plane, facing -Y) with crimped (zigzag) ends."""
    W, H = 1.0, 1.6

    def b(bm):
        verts = []
        for j in range(ny + 1):
            row = []
            for i in range(nx + 1):
                u = x0 + (x1 - x0) * i / nx
                v = y0 + (y1 - y0) * j / ny
                # pillow: thick in the middle, flat at the seams
                px = 2 * u - 1
                pv = (2 * v - 1)
                t = pillow * max(0.0, 1 - px ** 6) * max(0.0, 1 - pv ** 6)
                z = (v - 0.5) * H
                if (crimp_top and v > 0.95) or (crimp_bottom and v < 0.05):
                    t = 0.004 * (1 if i % 2 else -1)
                row.append(bm.verts.new(((u - 0.5) * W, -t, z)))
            verts.append(row)
        for j in range(ny):
            for i in range(nx):
                bm.faces.new((verts[j][i], verts[j][i + 1], verts[j + 1][i + 1], verts[j + 1][i]))
        # the back side
        back = []
        for j in range(ny + 1):
            row = []
            for i in range(nx + 1):
                u = x0 + (x1 - x0) * i / nx
                v = y0 + (y1 - y0) * j / ny
                row.append(bm.verts.new(((u - 0.5) * W, 0.03, (v - 0.5) * H)))
            back.append(row)
        for j in range(ny):
            for i in range(nx):
                bm.faces.new((back[j][i + 1], back[j][i], back[j + 1][i], back[j + 1][i + 1]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)

    o = obj(name, mesh(name, b), mat)
    for p in o.data.polygons:
        p.use_smooth = True
    return o


def build_pack_clip(kind, a):
    P = PACKS[kind]
    N = 80
    TEAR = 52
    sc = setup(a, 540, 960, N)
    rnd = random.Random(7 if kind == "gear" else 11)
    foil = principled("foil", P["foil"], rough=0.22, metal=0.9, bump=0.35)
    stripe = principled("stripe", P["stripe"], rough=0.25, metal=0.85, bump=0.2)
    emb = principled("emblem", P["emblem"], rough=0.2, metal=0.9 if kind == "premium" else 0.3, emit=P["emblem"], emit_strength=0.3)

    root = bpy.data.objects.new("Pack", None)
    sc.collection.objects.link(root)
    TEAR_V = 0.86  # where the top strip tears off (share of the height)
    body = foil_piece("body", 0, 1, 0, TEAR_V, foil, crimp_bottom=True)
    body.parent = root
    top = foil_piece("top", 0, 1, TEAR_V, 1, foil, pillow=0.02, ny=4, crimp_top=True)
    top_root = bpy.data.objects.new("TopPivot", None)
    sc.collection.objects.link(top_root)
    top_root.parent = root
    top.parent = top_root
    # crimped seals at both ends (ridged foil strips)
    seal = principled("seal", tuple(min(1.0, c * 1.25 + 0.05) for c in P["foil"]), rough=0.3, metal=0.9)
    snt = seal.node_tree
    wv = snt.nodes.new("ShaderNodeTexWave")
    wv.inputs["Scale"].default_value = 60.0
    sbp = snt.nodes.new("ShaderNodeBump")
    sbp.inputs["Strength"].default_value = 0.8
    snt.links.new(wv.outputs["Fac"], sbp.inputs["Height"])
    snt.links.new(sbp.outputs["Normal"], snt.nodes["Principled BSDF"].inputs["Normal"])
    for zc, parent in ((-0.77, root), (0.77, top)):
        sl = obj("seal", mesh("seal", lambda bm: bmesh.ops.create_cube(bm, size=1.0)), seal)
        sl.scale = (1.02, 0.012, 0.075)
        sl.location = (0, -0.006, zc)
        sl.parent = parent
    # a diagonal stripe and the emblem (a padel racket and two stars) on the front
    def strip_mesh(bm):
        for i in range(2):
            pass
        vs = [bm.verts.new(v) for v in [(-0.52, -0.075, -0.32), (0.52, -0.075, -0.06), (0.52, -0.075, 0.06), (-0.52, -0.075, -0.20)]]
        bm.faces.new(vs)
    s1 = obj("stripe", mesh("stripe", strip_mesh), stripe)
    s1.parent = root
    head = sphere("rhead", 0.16, emb, seg=32)
    head.scale = (1.0, 0.12, 1.2)
    head.location = (0, -0.075, 0.20)
    head.parent = root
    handle = obj("rhandle", mesh("rhandle", lambda bm: bmesh.ops.create_cone(bm, cap_ends=True, segments=12, radius1=0.028, radius2=0.035, depth=0.22)), emb)
    handle.location = (0, -0.07, -0.08)
    handle.parent = root
    for (sx, sz, r) in ((-0.27, 0.42, 0.05), (0.27, 0.34, 0.035)):
        st = sphere("star", r, emb, seg=8)
        st.scale = (1, 0.15, 1)
        st.location = (sx, -0.07, sz)
        st.parent = root

    # light inside the opening, the beam and the sparks
    glow_m, glow_s, _ = emission("glow", P["glow"], 0.0)
    slit = obj("slit", mesh("slit", lambda bm: bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=0.5)), glow_m)
    slit.scale = (0.98, 0.02, 1)
    slit.rotation_euler = (math.radians(90), 0, 0)
    slit.location = (0, 0.01, (TEAR_V - 0.5) * 1.6 - 0.005)
    slit.parent = root
    beam_m = bpy.data.materials.new("beam")
    beam_m.use_nodes = True
    bnt = beam_m.node_tree
    bnt.nodes.clear()
    bout = bnt.nodes.new("ShaderNodeOutputMaterial")
    bem = bnt.nodes.new("ShaderNodeEmission")
    bem.inputs["Color"].default_value = lin(P["glow"])
    bem.inputs["Strength"].default_value = 1.0
    btr = bnt.nodes.new("ShaderNodeBsdfTransparent")
    blw = bnt.nodes.new("ShaderNodeLayerWeight")
    blw.inputs["Blend"].default_value = 0.5
    binv = bnt.nodes.new("ShaderNodeMath")
    binv.operation = "SUBTRACT"
    binv.inputs[0].default_value = 1.0
    bnt.links.new(blw.outputs["Facing"], binv.inputs[1])
    bmul = bnt.nodes.new("ShaderNodeMath")
    bmul.operation = "MULTIPLY"
    bnt.links.new(binv.outputs[0], bmul.inputs[0])
    bmx = bnt.nodes.new("ShaderNodeMixShader")
    bnt.links.new(bmul.outputs[0], bmx.inputs["Fac"])
    bnt.links.new(btr.outputs[0], bmx.inputs[1])
    bnt.links.new(bem.outputs[0], bmx.inputs[2])
    bnt.links.new(bmx.outputs[0], bout.inputs["Surface"])
    beam_f = bmul.inputs[1]
    beam = obj("beam", mesh("beam", lambda bm: bmesh.ops.create_cone(bm, cap_ends=False, segments=32, radius1=0.45, radius2=2.2, depth=6.0)), beam_m)
    for p_ in beam.data.polygons:
        p_.use_smooth = True
    beam.visible_glossy = False
    beam.location = (0, 0.0, (TEAR_V - 0.5) * 1.6 + 3.0)
    beam.visible_shadow = False
    beam.parent = root
    pl = bpy.data.lights.new("packlight", "POINT")
    pl.color = P["glow"][:3]
    pl.shadow_soft_size = 0.3
    plo = bpy.data.objects.new("packlight", pl)
    sc.collection.objects.link(plo)
    plo.location = (0, -0.3, (TEAR_V - 0.5) * 1.6 + 0.3)
    plo.parent = root
    spark_m, _, _ = emission("spark", P["glow"], 40.0)
    sparks = []
    for i in range(90):
        o = sphere("spk", rnd.uniform(0.006, 0.014), spark_m, seg=6)
        ang = rnd.uniform(-1.1, 1.1)
        sp = rnd.uniform(2.0, 5.0)
        sparks.append(dict(o=o, v=Vector((math.sin(ang) * sp * 0.6, rnd.uniform(-1.2, 0.6), math.cos(ang) * sp)), t0=rnd.uniform(0, 0.25)))
    # the end: the picture flashes to the light card screen
    flash_m, flash_s, flash_f = emission("flash", LIGHT_SCREEN, 1.0, transparent=1.0)
    flash = obj("flash", mesh("flash", lambda bm: bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=0.5)), flash_m)

    # studio: rims, a moving highlight, soft bokeh far behind
    area(sc, "key", (-2.0, -3.0, 2.0), (0, 0, 0), 120, 2.0, (1.0, 0.95, 0.9))
    area(sc, "rimL", (-2.2, 1.8, 0.8), (0, 0, 0), 300, 0.2, (0.6, 0.75, 1.0), size_y=3)
    area(sc, "rimR", (2.2, 1.8, 0.6), (0, 0, 0), 300, 0.2, (1.0, 0.8, 0.6), size_y=3)
    sweep = area(sc, "sweep", (-3, -2.2, 0.4), (0, 0, 0), 0, 0.15, (1, 1, 1), size_y=4)
    bok_m, _, _ = emission("bok", (0.5, 0.65, 1.0) if kind == "gear" else (1.0, 0.8, 0.45), 6)
    for i in range(40):
        o = sphere("bok", rnd.uniform(0.03, 0.08), bok_m, seg=8)
        o.location = (rnd.uniform(-5, 5), rnd.uniform(6, 12), rnd.uniform(-4, 5))
    cam = camera(sc, (0, -4.6, 0.15), (0, 0, 0.1), lens=50)
    cd = cam.data
    cd.dof.use_dof = True
    cd.dof.focus_distance = 4.6
    cd.dof.aperture_fstop = 2.8
    flash.parent = cam
    flash.location = (0, 0, -0.5)
    flash.scale = (2.0, 2.0, 1)

    for f in range(N):
        t = f / FPS
        # drop in, settle, hover
        drop = ease_out_back(f / 18, 1.4)
        y_off = (1 - drop) * 3.2
        hover = 0.035 * math.sin(t * 2.6) * smoothstep(14, 24, f)
        spin = math.radians(-28 * (1 - ease_out(f / 22)) + 9 * math.sin(t * 1.4) * smoothstep(16, 30, f))
        shake = 0.0
        if 40 <= f < TEAR:
            shake = math.radians(4.5) * math.sin((f - 40) * 2.6) * (0.5 + 0.5 * (f - 40) / 12)
        jolt = 0.05 * math.exp(-(f - TEAR) / 3) if f >= TEAR else 0.0
        root.location = (0, 0, y_off + hover + jolt)
        root.rotation_euler = (math.radians(4), shake, spin)
        key(root, f)
        # the top strip tears off and flies away
        if f < TEAR:
            top_root.location = (0, 0, 0)
            top_root.rotation_euler = (0, 0, 0)
        else:
            u = (f - TEAR) / FPS
            top_root.location = (1.4 * u, -0.6 * u, 2.2 * u - 2.0 * u * u)
            top_root.rotation_euler = (2.0 * u, -6.0 * u, 3.0 * u)
        key(top_root, f)
        # glow at the seam grows while it shakes, light pours out after the tear
        g = smoothstep(36, TEAR, f) * 0.3 + (smoothstep(TEAR, TEAR + 4, f) * 1.0 if f >= TEAR else 0.0)
        keyval(glow_s, 60 * g, f)
        pl.energy = 30 * g + 400 * (smoothstep(TEAR, TEAR + 3, f) * math.exp(-max(0, f - TEAR - 3) / 10))
        pl.keyframe_insert("energy", frame=f)
        keyval(beam_f, 0.10 * smoothstep(TEAR, TEAR + 5, f) * (1 - 0.4 * smoothstep(TEAR + 12, N, f)), f)
        # light sweep over the foil
        w = smoothstep(20, 38, f)
        sweep.location = (-3 + 6 * w, -2.2, 0.4)
        sweep.rotation_euler = (Vector((0, 0, 0)) - sweep.location).to_track_quat("-Z", "Y").to_euler()
        key(sweep, f)
        sweep.data.energy = 140 * math.sin(w * math.pi)
        sweep.data.keyframe_insert("energy", frame=f)
        # sparks fly out of the opening
        for s in sparks:
            o = s["o"]
            u = (f - TEAR) / FPS - s["t0"]
            base = Vector((0, 0, (TEAR_V - 0.5) * 1.6)) + root.location
            o.location = base + s["v"] * max(0.0, u) + Vector((0, 0, -2.5 * max(0.0, u) ** 2))
            o.hide_render = u < 0
            o.keyframe_insert("hide_render", frame=f)
            key(o, f, rot=False)
        # camera push and the final flash
        cam.location = (0, -4.6 + 0.6 * smoothstep(0, N, f) + 0.5 * smoothstep(TEAR, N, f), 0.15)
        key(cam, f, rot=False)
        keyval(flash_f, 1.0 - smoothstep(N - 14, N - 2, f), f)
    return sc


# ------------------------------------------------------------------ the bursts


def build_burst(kind, a):
    B = BURSTS[kind]
    N = 36
    sc = setup(a, 540, 540, N, black=True)
    rnd = random.Random(sum(map(ord, kind)))
    col, col2, pw = B["col"], B["col2"], B["power"]
    cam = camera(sc, (0, -6, 0), (0, 0, 0), lens=50)
    # core flash
    core_m, core_s, _ = emission("core", col2, 0.0)
    core = sphere("core", 1.0, core_m, seg=32)
    # rings
    rings = []
    for k in range(B["rings"]):
        m, s, fac = emission(f"ring{k}", col if k % 2 == 0 else col2, 0.0)
        bpy.ops.mesh.primitive_torus_add(major_radius=1.0, minor_radius=0.03, major_segments=96, minor_segments=8, rotation=(math.radians(90), 0, 0))
        o = bpy.context.active_object
        o.data.materials.append(m)
        rings.append(dict(o=o, s=s, t0=k * 3))
    # rays: thin wedges radiating
    rays = []
    for k in range(B["rays"]):
        m, s, fac = emission(f"ray{k}", col if k % 2 else col2, 0.0, transparent=0.0)

        def b(bm):
            vs = [bm.verts.new(v) for v in [(0, 0, 0.15), (0.05, 0, 1.0), (0, 0, 1.0 + 0.3), (-0.05, 0, 1.0)]]
            bm.faces.new(vs)
        o = obj("ray", mesh("ray", b), m)
        ang = k / B["rays"] * math.tau + rnd.uniform(-0.1, 0.1)
        rays.append(dict(o=o, s=s, ang=ang, len=rnd.uniform(1.5, 2.6) * (0.8 + 0.2 * pw)))
    # sparks
    spark_m = emission("spark", col2, 12.0)[0]
    spark_m2 = emission("spark2", col, 12.0)[0]
    sparks = []
    for k in range(B["sparks"]):
        o = sphere("spk", rnd.uniform(0.012, 0.03), spark_m if k % 3 else spark_m2, seg=6)
        ang = rnd.uniform(0, math.tau)
        sp = rnd.uniform(1.2, 3.4) * pw
        sparks.append(dict(o=o, d=Vector((math.cos(ang), 0, math.sin(ang))), sp=sp, t0=rnd.uniform(0, 0.08),
                           start=Vector((rnd.uniform(-1.9, 1.9), rnd.uniform(-0.3, 0.3), rnd.uniform(-0.6, 2.0))), fv=rnd.uniform(0.45, 1.0)))
    # stars (legendary, level up): little four-point glints that pop and twinkle
    stars = []
    star_m, star_s, _ = emission("star", col2, 0.0)
    for k in range(B["stars"]):
        def b(bm):
            pts = []
            for i in range(8):
                r = 0.16 if i % 2 == 0 else 0.03
                aa = i / 8 * math.tau
                pts.append(bm.verts.new((math.cos(aa) * r, 0, math.sin(aa) * r)))
            bm.faces.new(pts)
        o = obj("star", mesh("star", b), star_m)
        ang = rnd.uniform(0, math.tau)
        rr = rnd.uniform(0.6, 1.8)
        stars.append(dict(o=o, p=Vector((math.cos(ang) * rr, -0.1, math.sin(ang) * rr * 0.8)), t0=rnd.uniform(0.05, 0.45), rise=rnd.uniform(0.4, 1.2)))

    for f in range(N):
        t = f / FPS
        c = math.exp(-t / 0.10)
        core.scale = [max(0.001, (0.1 + 0.32 * ease_out(t / 0.08)) * c ** 0.5)] * 3
        key(core, f, loc=False, rot=False, scale=True)
        keyval(core_s, 12 * pw * c * B.get("core", 1.0), f)
        for r in rings:
            u = max(0.0, (f - r["t0"]) / FPS)
            s = 0.2 + 2.6 * ease_out(u / 0.7, 2) * (0.9 + 0.1 * pw)
            r["o"].scale = (s, s, s)
            key(r["o"], f, loc=False, rot=False, scale=True)
            keyval(r["s"], (5 * pw * max(0.0, 1 - u / 0.7) ** 1.5) if f >= r["t0"] else 0.0, f)
        for r in rays:
            grow = ease_out(t / 0.18, 2)
            fade = max(0.0, 1 - max(0.0, t - 0.25) / 0.8)
            o = r["o"]
            o.rotation_euler = (0, r["ang"] + 0.35 * t, 0)
            o.scale = (1.0 + 0.5 * pw, 1, r["len"] * grow)
            key(o, f, loc=False, scale=True)
            keyval(r["s"], 3 * pw * fade * grow, f)
        for s in sparks:
            u = max(0.0, t - s["t0"])
            dist = s["sp"] * (1 - math.exp(-u / 0.25)) * 0.9
            p = s["d"] * dist
            if B.get("rise"):
                p += Vector((0, 0, 0.9 * u))
            elif B.get("fall"):  # a cold drizzle of light: specks spread over the frame, sinking slowly
                p = s["start"] + Vector((0.08 * math.sin(u * 5 + s["sp"]), 0, -s["fv"] * u))
            else:
                p += Vector((0, 0, -0.6 * u * u))
            s["o"].location = p
            s["o"].hide_render = u >= (2.0 if B.get("fall") else 1.0)
            s["o"].keyframe_insert("hide_render", frame=f)
            key(s["o"], f, rot=False)
        for st in stars:
            u = t - st["t0"]
            o = st["o"]
            if u < 0:
                o.scale = (0.001, 0.001, 0.001)
            else:
                pop = ease_out_back(u / 0.15, 2.5) * max(0.0, 1 - max(0.0, u - 0.35) / 0.45)
                tw = 0.8 + 0.2 * math.sin(u * 40)
                o.scale = (pop * tw, 1, pop * tw)
            o.location = st["p"] + Vector((0, 0, st["rise"] * max(0.0, u) if B.get("rise") else 0.2 * max(0.0, u)))
            o.rotation_euler = (0, 0.6 * max(0.0, u), 0)
            key(o, f, scale=True)
        keyval(star_s, 10.0, f)
    return sc


# ------------------------------------------------------------------ output


def render(name, a):
    if name.startswith("icon_"):
        return render_icon(name[5:], a)
    if name.startswith("pack_"):
        sc = build_pack_clip(name[5:], a)
    else:
        sc = build_burst(name[6:], a)
    os.makedirs(a["out"], exist_ok=True)
    if a["frames"]:
        sc.frame_start, sc.frame_end = a["frames"]
    im = sc.render.image_settings
    if a["png"]:
        im.media_type = "IMAGE"
        im.file_format = "PNG"
        sc.render.filepath = os.path.join(os.path.abspath(a["out"]), f"{name}_")
    else:
        im.media_type = "VIDEO"
        im.file_format = "FFMPEG"
        ff = sc.render.ffmpeg
        ff.format = "MPEG4"
        ff.codec = "H264"
        ff.constant_rate_factor = "MEDIUM"
        ff.ffmpeg_preset = "GOOD"
        ff.gopsize = 15
        ff.audio_codec = "NONE"
        sc.render.filepath = os.path.join(os.path.abspath(a["out"]), f"{name}.mp4")
    print(f"PorTres: rendering {name}", flush=True)
    bpy.ops.render.render(animation=True)
    print(f"PorTres: {name} done -> {sc.render.filepath}", flush=True)


def render_icon(kind, a):
    """The pack as a still with a transparent background, for the shop and the face-down cards (icon_<kind>.png, 360x480)."""
    sc = build_pack_clip(kind, a)
    for o in list(bpy.data.objects):
        if o.name.startswith(("bok", "flash", "beam", "spk")):
            bpy.data.objects.remove(o, do_unlink=True)
    sc.render.film_transparent = True
    sc.render.use_motion_blur = False
    sc.render.resolution_x, sc.render.resolution_y = int(360 * a["scale"]), int(480 * a["scale"])
    sc.frame_set(34)
    sc.camera.data.lens = 62
    sc.camera.data.dof.use_dof = False
    sc.camera.location = (0.0, -4.4, 0.1)
    im = sc.render.image_settings
    im.media_type = "IMAGE"
    im.file_format = "PNG"
    im.color_mode = "RGBA"
    os.makedirs(a["out"], exist_ok=True)
    sc.render.filepath = os.path.join(os.path.abspath(a["out"]), f"icon_{kind}.png")
    bpy.ops.render.render(write_still=True)
    print(f"PorTres: icon_{kind} done -> {sc.render.filepath}", flush=True)


ALL = ["icon_gear", "icon_premium", "pack_gear", "pack_premium", "burst_rare", "burst_epic", "burst_legendary", "burst_levelup",
       "burst_gamewon", "burst_gamelost", "burst_versus", "burst_matchwon"]

if __name__ == "__main__":
    a = parse()
    todo = ALL if a["all"] else [a["only"]]
    if todo == [None] or any(t not in ALL for t in todo):
        print("PorTres: give --all or --only one of", ", ".join(ALL))
        sys.exit(1)
    for n in todo:
        render(n, a)

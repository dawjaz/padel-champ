"""PorTres start-screen hero in Blender: the player's hero as a lit 3D figure in the smash pose, rendered in layers that
the game tints with the player's own colours (shirt, shorts or skirt, shoes, racket, headband, wristband).

Body: the MakeHuman base mesh, its shape targets and its skeleton (all CC0, see tools/blender/makehuman/README.md),
shaped into a young athlete; clothes, shoes, hair, racket are built here.

Usage (Blender 4.2+ / 5.x, or `pip install bpy`):
  blender -b -P portres_hero.py -- --gender male --light night --out C:/portres/hero [--res 720x1280] [--samples 64]
  --preview  one beauty image in the default colours instead of the layer set
"""
import json
import math
import os
import random
import sys

import bpy
import bmesh
from mathutils import Matrix, Quaternion, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
MH = os.environ.get("PORTRES_MH", os.path.join(HERE, "makehuman"))


# ------------------------------------------------------------------ arguments


def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    a = {"gender": "male", "light": "night", "out": os.path.abspath("hero_out"), "res": (720, 1280), "samples": 64,
         "preview": False, "cpu": False, "shape": "teardrop", "face": "glass", "skirt": False, "headband": False}
    i = 0
    while i < len(argv):
        k, v = argv[i], argv[i + 1] if i + 1 < len(argv) else None
        if k in ("--preview", "--cpu", "--skirt", "--headband"):
            a[k[2:]] = True
            i += 1
            continue
        if k == "--res":
            w, h = v.lower().split("x")
            a["res"] = (int(w), int(h))
        elif k == "--samples":
            a["samples"] = int(v)
        elif k == "--out":
            a["out"] = os.path.abspath(v)
        elif k[2:] in a:
            a[k[2:]] = v
        i += 2
    return a


# ------------------------------------------------------------------ small helpers


def lin(c):
    if isinstance(c, str):
        c = tuple(int(c.lstrip("#")[i:i + 2], 16) / 255 for i in (0, 2, 4))
    f = lambda v: ((v + 0.055) / 1.055) ** 2.4 if v > 0.04045 else v / 12.92
    return (f(c[0]), f(c[1]), f(c[2]), 1.0)


def set_in(node, names, value):
    for n in names if isinstance(names, (list, tuple)) else [names]:
        if n in node.inputs:
            node.inputs[n].default_value = value
            return


def link_obj(o):
    bpy.context.scene.collection.objects.link(o)
    return o


def look_at(o, target):
    d = Vector(target) - Vector(o.location)
    o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()


# ------------------------------------------------------------------ MakeHuman data


def mh_to_bl(x, y, z):
    """MakeHuman: y up, z towards the viewer, decimetres. Blender: z up, the figure faces -y, metres."""
    return Vector((x * 0.1, -z * 0.1, y * 0.1))


def load_base():
    verts, faces, uvs, fuv, groups = [], [], [], [], []
    g = None
    with open(os.path.join(MH, "3dobjs", "base.obj")) as f:
        for line in f:
            if line.startswith("v "):
                _, x, y, z = line.split()[:4]
                verts.append(Vector((float(x), float(y), float(z))))
            elif line.startswith("vt "):
                _, u, v = line.split()[:3]
                uvs.append((float(u), float(v)))
            elif line.startswith("g "):
                g = line.split()[1]
            elif line.startswith("f "):
                idx = [p.split("/") for p in line.split()[1:]]
                faces.append([int(p[0]) - 1 for p in idx])
                fuv.append([int(p[1]) - 1 if len(p) > 1 and p[1] else 0 for p in idx])
                groups.append(g)
    return verts, faces, uvs, fuv, groups


def load_target(path):
    out = {}
    with open(path) as f:
        for line in f:
            if not line or line[0] in "#\n":
                continue
            p = line.split()
            if len(p) == 4:
                out[int(p[0])] = Vector((float(p[1]), float(p[2]), float(p[3])))
    return out


def macro_targets(gender, muscle, weight, height, race, proportions=1.0):
    """The weighted list of macro targets for a young adult (MakeHuman's macro modifier, simplified)."""
    def pair(v, lo, mid, hi):
        return [(lo, 1 - v / 0.5), (mid, v / 0.5)] if v < 0.5 else [(mid, 1 - (v - 0.5) / 0.5), (hi, (v - 0.5) / 0.5)]
    gs = [("female", 1 - gender), ("male", gender)]
    ms = pair(muscle, "minmuscle", "averagemuscle", "maxmuscle")
    ws = pair(weight, "minweight", "averageweight", "maxweight")
    md = os.path.join(MH, "targets", "macrodetails")
    out = []
    for g, gw in gs:
        if gw <= 0:
            continue
        for r, rw in race.items():
            out.append((os.path.join(md, f"{r}-{g}-young.target"), gw * rw))
        for m, mw in ms:
            for w, ww in ws:
                k = gw * mw * ww
                if k <= 0:
                    continue
                out.append((os.path.join(md, f"universal-{g}-young-{m}-{w}.target"), k))
                hh = "maxheight" if height >= 0.5 else "minheight"
                hk = abs(height - 0.5) * 2
                if hk > 0:
                    out.append((os.path.join(md, "height", f"{g}-young-{m}-{w}-{hh}.target"), k * hk))
                if proportions > 0:
                    out.append((os.path.join(md, "proportions", f"{g}-young-{m}-{w}-idealproportions.target"), k * proportions))
    return [(p, k) for p, k in out if os.path.exists(p) and k > 1e-4]


# ------------------------------------------------------------------ the figure


HEAD_SCALE = 1.1
CURL_AXIS = [os.environ.get("CURL_AXIS", "z"), float(os.environ.get("CURL_SIGN", "1"))]


class Figure:
    def __init__(self, a):
        self.a = a
        female = a["gender"] == "female"
        verts, faces, uvs, fuv, groups = load_base()
        # athletic young adult; a slightly bigger head than real life keeps the game's comic proportions in sight
        tl = macro_targets(0.0 if female else 1.0, 0.68 if female else 0.8, 0.42 if female else 0.45, 0.62 if female else 0.66,
                           {"african": 0.34, "caucasian": 0.33, "asian": 0.33})
        for path, k in tl:
            for i, d in load_target(path).items():
                verts[i] += d * k
        self.co = [mh_to_bl(*v) for v in verts]
        self.faces, self.uvs, self.fuv, self.groups = faces, uvs, fuv, groups
        self.female = female
        skel = json.load(open(os.path.join(MH, "rigs", "default.mhskel")))
        self.joints = {n: sum((self.co[i] for i in ids), Vector()) / len(ids) for n, ids in skel["joints"].items()}
        self.bones = skel["bones"]
        self.planes = skel["planes"]
        self.weights = json.load(open(os.path.join(MH, "rigs", "default_weights.mhw")))["weights"]
        # per vertex: the bone with the largest weight (to cut clothes by body part)
        self.vbone = {}
        best = {}
        for b, lst in self.weights.items():
            for i, w in lst:
                if w > best.get(i, 0):
                    best[i], self.vbone[i] = w, b
        self.build_armature()

    # ---- skeleton
    def build_armature(self):
        arm = bpy.data.armatures.new("rig")
        self.rig = link_obj(bpy.data.objects.new("rig", arm))
        bpy.context.view_layer.objects.active = self.rig
        bpy.ops.object.mode_set(mode="EDIT")
        ebs = {}
        for name, b in self.bones.items():
            eb = arm.edit_bones.new(name)
            eb.head = self.joints[b["head"]]
            eb.tail = self.joints[b["tail"]]
            if (eb.tail - eb.head).length < 1e-4:
                eb.tail = eb.head + Vector((0, 0, 0.01))
            pl = self.planes.get(b.get("rotation_plane") or "")
            if pl and all(p in self.joints for p in pl):
                p1, p2, p3 = (self.joints[p] for p in pl)
                n = (p2 - p1).cross(p3 - p2)
                if n.length > 1e-6:
                    eb.align_roll(n.normalized())
            ebs[name] = eb
        for name, b in self.bones.items():
            if b["parent"]:
                ebs[name].parent = ebs[b["parent"]]
        bpy.ops.object.mode_set(mode="OBJECT")

    def mesh_from_groups(self, name, keep, offset=0.0, extra_filter=None):
        """A mesh of the faces whose group is in `keep` (and that pass `extra_filter(face vertex ids)`), weighted to the rig."""
        idx_map, vs, fs, fuvs = {}, [], [], []
        for f, g, uvf in zip(self.faces, self.groups, self.fuv):
            if g not in keep or (extra_filter and not extra_filter(f)):
                continue
            nf = []
            for i in f:
                if i not in idx_map:
                    idx_map[i] = len(vs)
                    vs.append(self.co[i])
                nf.append(idx_map[i])
            fs.append(nf)
            fuvs.append(uvf)
        me = bpy.data.meshes.new(name)
        me.from_pydata([tuple(v) for v in vs], [], fs)
        uvl = me.uv_layers.new(name="UV")
        k = 0
        for poly, uvf in zip(me.polygons, fuvs):
            for li, ui in zip(poly.loop_indices, uvf):
                uvl.data[li].uv = self.uvs[ui] if ui < len(self.uvs) else (0, 0)
        me.update()
        for p in me.polygons:
            p.use_smooth = True
        o = link_obj(bpy.data.objects.new(name, me))
        inv = {old: new for old, new in idx_map.items()}
        for b, lst in self.weights.items():
            sel = [(inv[i], w) for i, w in lst if i in inv]
            if not sel:
                continue
            vg = o.vertex_groups.new(name=b)
            for i, w in sel:
                vg.add([i], w, "REPLACE")
        if offset:
            d = o.modifiers.new("offset", "DISPLACE")
            d.strength = offset
            d.mid_level = 0.0
        m = o.modifiers.new("rig", "ARMATURE")
        m.object = self.rig
        o.parent = self.rig
        return o, idx_map

    # ---- posing
    def aim(self, bone, direction, twist=0.0):
        """Rotate a pose bone so that it points along `direction` (world space, rest-pose parents already posed)."""
        pb = self.rig.pose.bones[bone]
        bpy.context.view_layer.update()
        cur = (pb.tail - pb.head).normalized()
        want = Vector(direction).normalized()
        q_world = cur.rotation_difference(want)
        if twist:
            q_world = Quaternion(want, math.radians(twist)) @ q_world
        mw = self.rig.matrix_world.to_quaternion()
        pm = pb.matrix.to_quaternion()
        pb.rotation_mode = "QUATERNION"
        # bone-space delta: local = pm^-1 * world * pm
        delta = pm.inverted() @ (mw.inverted() @ q_world @ mw) @ pm
        pb.rotation_quaternion = delta @ pb.rotation_quaternion
        bpy.context.view_layer.update()

    def bend(self, bone, axis_world, deg):
        pb = self.rig.pose.bones[bone]
        bpy.context.view_layer.update()
        pm = pb.matrix.to_quaternion()
        q_world = Quaternion(Vector(axis_world).normalized(), math.radians(deg))
        pb.rotation_mode = "QUATERNION"
        pb.rotation_quaternion = (pm.inverted() @ q_world @ pm) @ pb.rotation_quaternion
        bpy.context.view_layer.update()

    def head_of(self, bone):
        bpy.context.view_layer.update()
        return self.rig.matrix_world @ self.rig.pose.bones[bone].head

    def tail_of(self, bone):
        bpy.context.view_layer.update()
        return self.rig.matrix_world @ self.rig.pose.bones[bone].tail

    def matrix_of(self, bone):
        bpy.context.view_layer.update()
        return self.rig.matrix_world @ self.rig.pose.bones[bone].matrix

    def curl(self, side, amount, thumb=0.6):
        """Close the fingers of hand `side` ('L'/'R') into a grip; amount in degrees per joint."""
        for f in range(2, 6):
            for j in (1, 2, 3):
                pb = self.rig.pose.bones.get(f"finger{f}-{j}.{side}")
                if pb is None:
                    continue
                pb.rotation_mode = "XYZ"
                setattr(pb.rotation_euler, CURL_AXIS[0], math.radians(CURL_AXIS[1] * amount * (1.0 if j > 1 else 0.85)))
        for j in (2, 3):
            pb = self.rig.pose.bones.get(f"finger1-{j}.{side}")
            if pb:
                pb.rotation_mode = "XYZ"
                setattr(pb.rotation_euler, CURL_AXIS[0], math.radians(CURL_AXIS[1] * amount * thumb))
        bpy.context.view_layer.update()


# ------------------------------------------------------------------ the pose (smash, facing the camera)


def smile(fig, k=1.0):
    """A confident half smile like the game's hero: the lip bones that end at the mouth corners turn their ends up."""
    k *= float(os.environ.get("SMILE", "1.6"))
    for name, deg in (("oris03.L", -18), ("oris03.R", 18), ("oris07.L", -10), ("oris07.R", 10), ("risorius03.L", -6), ("risorius03.R", 6)):
        if name in fig.rig.pose.bones:
            fig.bend(name, (0, 1, 0), deg * k)


def pose_smash(fig):
    """The smash from the start screen: racket arm (left, at the right of the picture) straight up, the free arm's fist at
    the chest, weight on the right leg, the left knee lifted. The figure faces -y (the camera)."""
    a = fig.aim
    fig.rig.rotation_euler.z = math.radians(10)
    bpy.context.view_layer.update()
    # chest up and a little twist toward the racket
    fig.bend("spine03", (1, 0, 0), -4)
    fig.bend("spine01", (0, 0, 1), 6)
    fig.bend("spine01", (0, 1, 0), -3)
    # racket arm
    a("clavicle.L", (0.75, 0.05, 0.66))
    a("upperarm01.L", (0.32, 0.05, 0.95))
    a("upperarm02.L", (0.32, 0.05, 0.95))
    a("lowerarm01.L", (0.12, 0.18, 0.98))
    a("lowerarm02.L", (0.12, 0.18, 0.98))
    a("wrist.L", (0.05, -0.15, 0.99))
    # free arm: elbow out, fist in front of the chest
    a("upperarm01.R", (-0.5, -0.3, -0.81))
    a("upperarm02.R", (-0.5, -0.3, -0.81))
    a("lowerarm01.R", (0.62, -0.62, 0.48))
    a("lowerarm02.R", (0.62, -0.62, 0.48))
    a("wrist.R", (0.55, -0.55, 0.62))
    # legs
    a("upperleg01.R", (-0.06, 0.02, -0.99))
    a("upperleg02.R", (-0.06, 0.02, -0.99))
    a("lowerleg01.R", (-0.05, 0.08, -0.99))
    a("lowerleg02.R", (-0.05, 0.08, -0.99))
    a("foot.R", (-0.1, -0.95, -0.3))
    a("upperleg01.L", (0.55, -0.55, -0.62))
    a("upperleg02.L", (0.55, -0.55, -0.62))
    a("lowerleg01.L", (0.02, 0.3, -0.95))
    a("lowerleg02.L", (0.02, 0.3, -0.95))
    a("foot.L", (0.1, -0.75, -0.65))
    # head: straight to the camera, chin a touch up
    fig.bend("neck01", (1, 0, 0), 3)
    fig.bend("head", (1, 0, 0), 4)
    hb = fig.rig.pose.bones["head"]
    hb.scale = (HEAD_SCALE, HEAD_SCALE, HEAD_SCALE)
    smile(fig)
    fig.curl("L", 70, 0.7)
    fig.curl("R", 85, 0.9)


# ------------------------------------------------------------------ materials (tintable parts are white; masks as AOVs)


TINT = ["shirt", "bottom", "shoes", "racket", "accent", "headband", "wristband"]


def mat(name, col, rough=0.5, sheen=0.0, sss=0.0, metal=0.0, coat=0.0, aov=None, bump=None, spec=0.5):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    set_in(b, "Base Color", lin(col))
    set_in(b, "Roughness", rough)
    set_in(b, "Metallic", metal)
    set_in(b, ["Sheen Weight", "Sheen"], sheen)
    set_in(b, ["Coat Weight", "Clearcoat"], coat)
    set_in(b, ["Specular IOR Level", "Specular"], spec)
    if sss:
        set_in(b, ["Subsurface Weight", "Subsurface"], sss)
        set_in(b, "Subsurface Radius", (1.0, 0.4, 0.25))
        set_in(b, "Subsurface Scale", 0.006)
    if bump:
        scale, strength, kind = bump
        tc = nt.nodes.new("ShaderNodeTexCoord")
        if kind == "knit":
            tx = nt.nodes.new("ShaderNodeTexWave")
            tx.wave_type = "BANDS"
            tx.inputs["Scale"].default_value = scale
            tx.inputs["Distortion"].default_value = 2.0
        else:
            tx = nt.nodes.new("ShaderNodeTexNoise")
            tx.inputs["Scale"].default_value = scale
            tx.inputs["Detail"].default_value = 6.0
        nt.links.new(tc.outputs["Object"], tx.inputs["Vector"])
        bp = nt.nodes.new("ShaderNodeBump")
        bp.inputs["Strength"].default_value = strength
        bp.inputs["Distance"].default_value = 0.002
        nt.links.new(tx.outputs["Fac"], bp.inputs["Height"])
        nt.links.new(bp.outputs["Normal"], b.inputs["Normal"])
    for t in TINT:
        out = nt.nodes.new("ShaderNodeOutputAOV")
        out.aov_name = "m_" + t
        out.inputs["Value"].default_value = 1.0 if t == aov else 0.0
    return m


def add_mat(o, m):
    o.data.materials.clear()
    o.data.materials.append(m)
    return o


def subsurf(o, levels=2):
    s = o.modifiers.new("subd", "SUBSURF")
    s.levels = s.render_levels = levels
    # subdivision after the armature keeps the deformation smooth
    return o


# ------------------------------------------------------------------ building the hero


def build_hero(a, look):
    fig = Figure(a)
    female = fig.female
    vb = fig.vbone
    co = fig.co
    # rest-pose landmarks (z of the knee, the hips, the waist)
    knee_z = fig.joints["lowerleg01.L____head"].z if "lowerleg01.L____head" in fig.joints else 0.5
    hip_z = fig.joints["upperleg01.L____head"].z if "upperleg01.L____head" in fig.joints else 0.95

    def region(f, bones):
        return all(vb.get(i, "") in bones for i in f)

    skin = mat("skin", look["skin"], rough=0.55, sss=0.08, bump=(140, 0.08, "noise"), spec=0.3)
    body, _ = fig.mesh_from_groups("body", {"body"})
    add_mat(body, skin)
    subsurf(body, 1)
    # eyes: the helper eyeballs, iris and pupil from the object's own forward axis
    eye_m = bpy.data.materials.new("eye")
    eye_m.use_nodes = True
    nt = eye_m.node_tree
    b = nt.nodes["Principled BSDF"]
    set_in(b, "Roughness", 0.05)
    set_in(b, ["Coat Weight", "Clearcoat"], 1.0)
    for g in ("helper-l-eye", "helper-r-eye"):
        e, _ = fig.mesh_from_groups(g, {g})
        add_mat(e, eye_m)
        subsurf(e, 1)
    # the iris: distance from the eyeball's front point (in object space after the pose the eyes look ahead)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    gen_center = {}
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.interpolation = "EASE"
    els = ramp.color_ramp.elements
    els[0].position, els[0].color = 0.0, (0.004, 0.003, 0.002, 1)
    els[1].position, els[1].color = 0.36, (0.06, 0.025, 0.01, 1)
    e2 = els.new(0.62)
    e2.color = (0.14, 0.06, 0.02, 1)
    e3 = els.new(0.72)
    e3.color = (0.9, 0.88, 0.85, 1)
    # Generated coords of each eye object: front (-y) is at y=0; distance in xz from the centre (0.5, 0.5)
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Generated"], sep.inputs[0])
    dx = nt.nodes.new("ShaderNodeMath")
    dx.operation = "SUBTRACT"
    dx.inputs[1].default_value = 0.5
    nt.links.new(sep.outputs["X"], dx.inputs[0])
    dz = nt.nodes.new("ShaderNodeMath")
    dz.operation = "SUBTRACT"
    dz.inputs[1].default_value = 0.5
    nt.links.new(sep.outputs["Z"], dz.inputs[0])
    cx = nt.nodes.new("ShaderNodeCombineXYZ")
    nt.links.new(dx.outputs[0], cx.inputs["X"])
    nt.links.new(dz.outputs[0], cx.inputs["Y"])
    ln = nt.nodes.new("ShaderNodeVectorMath")
    ln.operation = "LENGTH"
    nt.links.new(cx.outputs[0], ln.inputs[0])
    front = nt.nodes.new("ShaderNodeMath")  # only the front half of the ball
    front.operation = "LESS_THAN"
    front.inputs[1].default_value = 0.5
    nt.links.new(sep.outputs["Y"], front.inputs[0])
    sc = nt.nodes.new("ShaderNodeMath")
    sc.operation = "MULTIPLY"
    sc.inputs[1].default_value = 2.6
    nt.links.new(ln.outputs["Value"], sc.inputs[0])
    nt.links.new(sc.outputs[0], ramp.inputs["Fac"])
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.inputs[7].default_value = (0.9, 0.88, 0.85, 1)
    nt.links.new(ramp.outputs["Color"], mix.inputs[6])
    inv = nt.nodes.new("ShaderNodeMath")
    inv.operation = "SUBTRACT"
    inv.inputs[0].default_value = 1.0
    nt.links.new(front.outputs[0], inv.inputs[1])
    nt.links.new(inv.outputs[0], mix.inputs["Factor"])
    nt.links.new(mix.outputs[2], b.inputs["Base Color"])
    # eyelashes and brows (dark)
    lash = mat("lash", (0.02, 0.015, 0.01), rough=0.6)
    for g in ("helper-l-eyelashes-1", "helper-l-eyelashes-2", "helper-r-eyelashes-1", "helper-r-eyelashes-2"):
        o, _ = fig.mesh_from_groups(g, {g})
        add_mat(o, lash)

    # clothes: cut from the body by the bone each vertex follows, pushed out and thickened
    shirt_bones = {"spine01", "spine02", "spine03", "spine04", "spine05", "clavicle.L", "clavicle.R", "shoulder01.L",
                   "shoulder01.R", "breast.L", "breast.R", "upperarm01.L", "upperarm01.R", "neck01", "levator02.L", "levator02.R",
                   "pelvis.L", "pelvis.R", "root", "upperleg01.L", "upperleg01.R"}
    def shirt_filter(f):
        if not region(f, shirt_bones):
            return False
        return all(co[i].z > hip_z - 0.012 for i in f) and all(co[i].z < fig.joints["neck01____head"].z - 0.0 for i in f) if "neck01____head" in fig.joints else True
    shirt_m = mat("shirt", (0.82, 0.82, 0.82), rough=0.75, sheen=0.4, aov="shirt", bump=(260, 0.12, "knit"))
    shirt, _ = fig.mesh_from_groups("shirt", {"body"}, offset=0.027, extra_filter=shirt_filter)
    add_mat(shirt, shirt_m)
    sol = shirt.modifiers.new("thick", "SOLIDIFY")
    sol.thickness = 0.004
    sol.offset = 1.0
    subsurf(shirt, 2)
    bottom_bones = {"pelvis.L", "pelvis.R", "upperleg01.L", "upperleg01.R", "spine05", "spine04", "root"}
    hem = hip_z - (hip_z - knee_z) * (0.42 if not a["skirt"] else 0.3)
    def shorts_filter(f):
        return region(f, bottom_bones) and all(co[i].z > hem for i in f) and all(co[i].z < hip_z + 0.02 for i in f)
    bottom_m = mat("bottom", (0.82, 0.82, 0.82), rough=0.7, sheen=0.3, aov="bottom", bump=(200, 0.08, "noise"))
    if a["skirt"]:
        sk, _ = fig.mesh_from_groups("skirt", {"helper-skirt"})
        add_mat(sk, bottom_m)
        sol = sk.modifiers.new("thick", "SOLIDIFY")
        sol.thickness = 0.004
        subsurf(sk, 2)
    else:
        shorts, _ = fig.mesh_from_groups("shorts", {"body"}, offset=0.02, extra_filter=shorts_filter)
        add_mat(shorts, bottom_m)
        sm = shorts.modifiers.new("drape", "SMOOTH")
        sm.factor, sm.iterations = 0.6, 8
        sol = shorts.modifiers.new("thick", "SOLIDIFY")
        sol.thickness = 0.004
        sol.offset = 1.0
        subsurf(shorts, 2)
    # shoes: the foot pushed out, a white sole band at the bottom (the sole stays white whatever the colour)
    foot_bones = {b for b in fig.bones if b.startswith(("foot.", "toe"))}
    ankle_z = {s: fig.joints.get(f"foot.{s}____head", Vector((0, 0, 0.1))).z for s in "LR"}
    def shoe_filter(f):
        return all(vb.get(i, "") in foot_bones or (vb.get(i, "").startswith("lowerleg02") and co[i].z < ankle_z["L"] + 0.035) for i in f)
    shoe_m = mat("shoes", (0.82, 0.82, 0.82), rough=0.45, sheen=0.1, aov="shoes", coat=0.2)
    shoes, _ = fig.mesh_from_groups("shoes", {"body"}, offset=0.011, extra_filter=shoe_filter)
    add_mat(shoes, shoe_m)
    subsurf(shoes, 2)
    sole_m = mat("sole", (0.93, 0.93, 0.92), rough=0.55)
    sole, _ = fig.mesh_from_groups("sole", {"body"}, offset=0.016,
                                   extra_filter=lambda f: shoe_filter(f) and all(co[i].z < 0.028 for i in f))
    add_mat(sole, sole_m)
    subsurf(sole, 2)
    sock_m = mat("sock", (0.95, 0.95, 0.95), rough=0.85, sheen=0.5)
    sock, _ = fig.mesh_from_groups("sock", {"body"}, offset=0.006, extra_filter=lambda f: all(
        vb.get(i, "").startswith("lowerleg02") and ankle_z["L"] + 0.02 < co[i].z < ankle_z["L"] + 0.075 for i in f))
    add_mat(sock, sock_m)
    subsurf(sock, 1)
    # wristband on the racket wrist
    wr = fig.joints.get("wrist.L____head")
    if look.get("wristband") is not None and wr is not None:
        wb_m = mat("wristband", (0.82, 0.82, 0.82), rough=0.85, sheen=0.6, aov="wristband", bump=(400, 0.15, "knit"))
        o, _ = fig.mesh_from_groups("wristband", {"body"}, offset=0.008, extra_filter=lambda f: all(
            vb.get(i, "").startswith("lowerarm02.L") and (co[i] - wr).length < 0.075 for i in f))
        add_mat(o, wb_m)
        subsurf(o, 1)
    return fig


def build_hair(fig, look):
    """Strand hair (Cycles curves) on the scalp, parented to the head bone. Short crop for him, long for her."""
    # MakeHuman's hair helper is a long hairdo down to the back; keep the cap above the ears for the short crop
    eye = fig.joints.get("eye.L____head", Vector((0.03, -0.1, 1.02)))
    co = fig.co
    scalp, idx = fig.mesh_from_groups("scalp", {"helper-hair"}, extra_filter=lambda f: all(
        co[i].z > eye.z + 0.022 or (co[i].y > eye.y + 0.06 and co[i].z > eye.z - 0.045) for i in f))
    hair_col = look["hairColor"]
    hair_m = bpy.data.materials.new("hair")
    hair_m.use_nodes = True
    nt = hair_m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    hb = nt.nodes.new("ShaderNodeBsdfHairPrincipled")
    try:
        hb.parametrization = "MELANIN"
        hb.inputs["Melanin"].default_value = 0.97
        hb.inputs["Melanin Redness"].default_value = 0.08
    except Exception:
        pass
    set_in(hb, "Roughness", 0.32)
    set_in(hb, ["Radial Roughness"], 0.4)
    set_in(hb, "Coat", 0.1)
    nt.links.new(hb.outputs[0], out.inputs["Surface"])
    for t in TINT:
        ao = nt.nodes.new("ShaderNodeOutputAOV")
        ao.aov_name = "m_" + t
        ao.inputs["Value"].default_value = 0.0
    cap = mat("hair_cap", (0.03, 0.02, 0.015), rough=0.7)
    add_mat(scalp, cap)
    sd = scalp.modifiers.new("lift", "DISPLACE")
    sd.strength = 0.004 if not fig.female else 0.006
    sd.mid_level = 0.0
    subsurf(scalp, 2)
    # strands, built in the rest pose and bound to the head bone
    me = scalp.data
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.faces.ensure_lookup_table()
    head_c = fig.joints.get("head____tail", Vector((0, 0, 1.7)))
    head_b = fig.joints.get("head____head", Vector((0, 0, 1.6)))
    up = (head_c - head_b).normalized()
    rnd = random.Random(5)
    strands = []
    areas = [f.calc_area() for f in bm.faces]
    total = sum(areas)
    n = 42000 if not fig.female else 30000
    acc = []
    s = 0
    for ar in areas:
        s += ar
        acc.append(s)
    import bisect
    for k in range(n):
        f = bm.faces[bisect.bisect_left(acc, rnd.random() * total)]
        vs = [v.co for v in f.verts]
        w = [rnd.random() for _ in vs]
        sw = sum(w)
        p = sum((v * (x / sw) for v, x in zip(vs, w)), Vector())
        nrm = f.normal.normalized()
        pts = [p.copy()]
        if not fig.female:
            # short crop: strands lie back over the head, a bit longer on top, a soft fringe forward at the front
            on_top = max(0.0, (p - head_b).dot(up)) / max(0.01, (head_c - head_b).length)
            L = 0.012 + 0.022 * on_top
            back = Vector((0, 1, 0))
            clump = Vector((math.sin(p.x * 140 + p.z * 60), math.sin(p.y * 120 + p.x * 40), 0)) * 0.22
            dirn = (nrm * 0.5 + back * 0.6 + up * 0.25 + clump).normalized()
            if p.y < head_b.y - 0.06:  # the front hairline: comb up and forward
                dirn = (nrm * 0.7 + up * 0.6 + Vector((0, -0.25, 0))).normalized()
            for j in range(1, 4):
                q = pts[-1] + dirn * (L / 3) + nrm * (0.002 * (3 - j))
                dirn = (dirn + (p - head_b).normalized() * 0.0 - nrm * 0.15).normalized()
                pts.append(q)
            r0 = 0.0005
        else:
            # long: parted in the middle, combed over the skull to the sides and back (the face stays open),
            # then falling straight past the shoulders
            hc = head_b + up * 0.078
            rel = p - hc
            th = math.atan2(rel.x, -rel.y)  # 0 = towards the face
            side = 1 if rel.x >= 0 else -1
            th2 = side * max(abs(th), math.radians(78)) if abs(th) < math.radians(78) else th
            el = math.asin(max(-1, min(1, rel.z / max(rel.length, 1e-4))))
            R = 0.1 + rnd.uniform(0.0, 0.01)
            L = rnd.uniform(0.36, 0.5)
            done = 0.0
            # over the skull: down the meridian at the pushed-back azimuth, from the root's elevation to the equator
            n_sk = 6
            for j in range(1, n_sk + 1):
                t = j / n_sk
                e = el * (1 - t) + math.radians(-8) * t
                az = th * (1 - min(1, t * 1.6)) + th2 * min(1, t * 1.6)
                q = hc + Vector((math.sin(az) * math.cos(e), -math.cos(az) * math.cos(e), math.sin(e))) * (R + 0.004 * t)
                done += (q - pts[-1]).length
                pts.append(q)
            # then down: a little outward and back, tips spread
            last = pts[-1]
            out = Vector((last.x - hc.x, last.y - hc.y, 0)).normalized()
            shoulder_z = head_b.z - 0.12
            n_dn = 8
            for j in range(1, n_dn + 1):
                t = j / n_dn
                q = last + Vector((0, 0, -(L - done) * t)) + out * (0.03 * t + 0.015 * t * t) + Vector((0, 0.03 * t, 0))
                if q.z < shoulder_z + 0.02 and abs(q.x - head_b.x) < 0.24:
                    q.y = max(q.y, head_b.y + 0.06 + 0.02 * t)  # over the shoulders, down the back
                pts.append(q)
            r0 = 0.0005
        if len(pts) >= 3:
            strands.append((pts, r0))
    bm.free()
    hc = bpy.data.hair_curves.new("hair")
    hc.add_curves([len(p) for p, _ in strands])
    pos = hc.attributes["position"].data
    rad = hc.attributes.get("radius") or hc.attributes.new("radius", "FLOAT", "POINT")
    k = 0
    for pts, r0 in strands:
        m = len(pts)
        for j, q in enumerate(pts):
            pos[k].vector = q
            rad.data[k].value = r0 * (1 - 0.7 * j / (m - 1))
            k += 1
    ho = link_obj(bpy.data.objects.new("hair", hc))
    ho.data.materials.append(hair_m)
    # bind to the head bone (rigid)
    ho.parent = fig.rig
    ho.parent_type = "BONE"
    ho.parent_bone = "head"
    bpy.context.view_layer.update()
    rest = fig.rig.data.bones["head"]
    ho.matrix_parent_inverse = (fig.rig.matrix_world @ rest.matrix_local @ Matrix.Translation((0, rest.length, 0))).inverted()
    # brows: short dark strands along the brow ridge, lying outward
    body_ids = {i for f, g in zip(fig.faces, fig.groups) if g == 'body' for i in f}
    body_front = [(i, fig.co[i]) for i in body_ids if fig.co[i].z > head_b.z - 0.02 and fig.co[i].y < head_b.y - 0.05]
    brow = []
    for side in (-1, 1):
        e = fig.joints.get("eye.L____head" if side > 0 else "eye.R____head")
        if e is None:
            continue
        for k in range(300):
            t = rnd.uniform(-1, 1)
            x = e.x + side * (0.002 + (t + 1) * 0.0125)
            z = e.z + 0.013 + 0.003 * (1 - t * t) - 0.003 * max(0, t) + rnd.uniform(-0.0022, 0.0022) * (1 - 0.5 * abs(t))
            near = min(body_front, key=lambda iv: (iv[1].x - x) ** 2 + (iv[1].z - z) ** 2) if k % 6 == 0 else near
            y = near[1].y - 0.0012
            p0 = Vector((x, y, z))
            d = Vector((side * 0.95, -0.1, 0.12 - 0.2 * t)).normalized()
            brow.append(([p0, p0 + d * 0.0035, p0 + d * 0.007 + Vector((0, -0.0008, -0.0008))], 0.0003))
    bc = bpy.data.hair_curves.new("brows")
    bc.add_curves([len(p) for p, _ in brow])
    pos = bc.attributes["position"].data
    rad = bc.attributes.get("radius") or bc.attributes.new("radius", "FLOAT", "POINT")
    k = 0
    for pts, r0 in brow:
        for j, q in enumerate(pts):
            pos[k].vector = q
            rad.data[k].value = r0 * (1 - 0.5 * j / 2)
            k += 1
    bo = link_obj(bpy.data.objects.new("brows", bc))
    bo.data.materials.append(hair_m)
    bo.parent = fig.rig
    bo.parent_type = "BONE"
    bo.parent_bone = "head"
    bo.matrix_parent_inverse = ho.matrix_parent_inverse.copy()
    return ho


# ------------------------------------------------------------------ the racket


def build_racket(fig, look, shape="teardrop", face="glass"):
    """A padel racket in the left hand: a solid perforated head (no strings), a frame, an accent stripe and a grip."""
    shapes = {"round": (0.130, 0.130, 2.4), "teardrop": (0.128, 0.140, 2.2), "diamond": (0.125, 0.155, 1.7)}
    w, h, ex = shapes[shape]
    frame_m = mat("racket", (0.82, 0.82, 0.82), rough=0.3, coat=0.6, aov="racket")
    acc_m = mat("accent", (0.82, 0.82, 0.82), rough=0.3, coat=0.6, aov="accent")
    face_col = (0.86, 0.87, 0.88) if face == "glass" else (0.04, 0.045, 0.05)
    face_m = mat("face", face_col, rough=0.35 if face == "glass" else 0.28, coat=0.5)
    if face == "carbon":
        nt = face_m.node_tree
        b = nt.nodes["Principled BSDF"]
        tc = nt.nodes.new("ShaderNodeTexCoord")
        ck = nt.nodes.new("ShaderNodeTexChecker")
        ck.inputs["Scale"].default_value = 160
        ck.inputs["Color1"].default_value = (0.02, 0.022, 0.025, 1)
        ck.inputs["Color2"].default_value = (0.07, 0.075, 0.08, 1)
        nt.links.new(tc.outputs["Object"], ck.inputs["Vector"])
        nt.links.new(ck.outputs["Color"], b.inputs["Base Color"])
    grip_m = mat("grip", (0.1, 0.1, 0.11), rough=0.8, bump=(300, 0.3, "knit"))
    hole_m = mat("hole", (0.01, 0.01, 0.01), rough=0.9)
    root = link_obj(bpy.data.objects.new("racket", None))

    def outline(scale=1.0, nseg=96):
        pts = []
        for k in range(nseg):
            t = k / nseg * math.tau
            c, s = math.cos(t), math.sin(t)
            x = w * scale * math.copysign(abs(c) ** (2 / ex), c)
            y = h * scale * math.copysign(abs(s) ** (2 / ex), s)
            if shape == "teardrop" and y < 0:
                x *= 1 + 0.08 * y / h
            if shape == "diamond":
                y += 0.02 * (1 - abs(c))
            pts.append((x, y))
        return pts

    def slab(name, pts, z0, z1, m):
        def build(bm):
            top = [bm.verts.new((x, y, z1)) for x, y in pts]
            bot = [bm.verts.new((x, y, z0)) for x, y in pts]
            bm.faces.new(top)
            bm.faces.new(list(reversed(bot)))
            for k in range(len(pts)):
                bm.faces.new((top[k], top[(k + 1) % len(pts)], bot[(k + 1) % len(pts)], bot[k]))
        me = bpy.data.meshes.new(name)
        bm = bmesh.new()
        build(bm)
        bm.to_mesh(me)
        bm.free()
        o = link_obj(bpy.data.objects.new(name, me))
        o.data.materials.append(m)
        o.parent = root
        bv = o.modifiers.new("bev", "BEVEL")
        bv.width = 0.004
        bv.segments = 3
        return o
    cy = 0.30  # head centre above the hand
    head = slab("face", [(x, y + cy) for x, y in outline(0.93)], -0.017, 0.017, face_m)
    frame = slab("frame", [(x, y + cy) for x, y in outline(1.0)], -0.019, 0.019, frame_m)
    # the frame is a ring: cut the face area out of it with a boolean
    cut = slab("cut", [(x, y + cy) for x, y in outline(0.935)], -0.05, 0.05, face_m)
    cut.hide_render = True
    cut.hide_viewport = True
    bo = frame.modifiers.new("ring", "BOOLEAN")
    bo.object = cut
    bo.operation = "DIFFERENCE"
    # holes: a grid of small dark discs on both faces (no booleans: cheap and reads the same)
    rnd = random.Random(2)
    pts_in = outline(0.78)
    def inside(x, y):
        # point in polygon
        c = False
        for (x1, y1), (x2, y2) in zip(pts_in, pts_in[1:] + pts_in[:1]):
            if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1 + 1e-9) + x1:
                c = not c
        return c
    me = bpy.data.meshes.new("holes")
    bm = bmesh.new()
    step = 0.021
    for iy in range(-12, 13):
        for ix in range(-10, 11):
            x = ix * step + (step / 2 if iy % 2 else 0)
            y = iy * step * 0.9
            if not inside(x, y):
                continue
            for zf in (0.0172, -0.0172):
                geo = bmesh.ops.create_circle(bm, cap_ends=True, segments=10, radius=0.0042)
                for v in geo["verts"]:
                    v.co = Vector((v.co.x + x, v.co.y + y + cy, zf))
    bm.to_mesh(me)
    bm.free()
    ho = link_obj(bpy.data.objects.new("holes", me))
    ho.data.materials.append(hole_m)
    ho.parent = root
    # accent: a stripe across the face, slanted like the brand mark
    def stripe(name, y0, th):
        pts = [(-w, y0 - 0.02), (w, y0 + 0.03), (w, y0 + 0.03 + th), (-w, y0 - 0.02 + th)]
        o = slab(name, pts, -0.0176, 0.0176, acc_m)
        bo = o.modifiers.new("clip", "BOOLEAN")
        bo.object = head
        bo.operation = "INTERSECT"
        return o
    stripe("accent", cy - 0.07, 0.022)
    # throat and handle
    def tube(name, r, z0, z1, m, seg=24):
        me = bpy.data.meshes.new(name)
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r, depth=z1 - z0)
        for v in bm.verts:
            v.co = Vector((v.co.x, v.co.z + (z0 + z1) / 2, v.co.y))
        bm.to_mesh(me)
        bm.free()
        o = link_obj(bpy.data.objects.new(name, me))
        o.data.materials.append(m)
        o.parent = root
        for p in me.polygons:
            p.use_smooth = True
        return o
    tube("grip", 0.017, -0.095, 0.06, grip_m)
    tube("butt", 0.02, -0.105, -0.09, frame_m)
    for sx in (-1, 1):  # the two arms of the throat (the open heart)
        me = bpy.data.meshes.new("throat")
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1.0)
        for v in bm.verts:
            v.co = Vector((v.co.x * 0.014, v.co.y * 0.13, v.co.z * 0.032))
        bm.to_mesh(me)
        bm.free()
        o = link_obj(bpy.data.objects.new("throat", me))
        o.data.materials.append(frame_m)
        o.parent = root
        o.location = (sx * 0.03, 0.115, 0)
        o.rotation_euler = (0, 0, -sx * 0.42)
        bv = o.modifiers.new("bev", "BEVEL")
        bv.width = 0.005
        bv.segments = 3
    # in the hand: grip along the hand's axis, the head up and a little toward the camera
    m = fig.matrix_of("wrist.L")
    hand_c = (fig.head_of("finger3-1.L") + fig.head_of("finger3-2.L")) * 0.5 if "finger3-2.L" in fig.rig.pose.bones else fig.tail_of("wrist.L")
    root.location = hand_c + Vector((0.0, -0.018, 0.0))
    up = (fig.tail_of("lowerarm02.L") - fig.head_of("lowerarm01.L")).normalized()
    up = (up + Vector((0.18, -0.12, 0.25))).normalized()
    face_n = Vector((0.15, -1.0, 0.05))
    x_ax = up.cross(face_n).normalized()
    z_ax = x_ax.cross(up).normalized()
    root.matrix_world = Matrix((
        (x_ax.x, up.x, z_ax.x, root.location.x),
        (x_ax.y, up.y, z_ax.y, root.location.y),
        (x_ax.z, up.z, z_ax.z, root.location.z),
        (0, 0, 0, 1)))
    return root


# ------------------------------------------------------------------ lights, camera, output


LIGHTS = {
    # key from the upper left like the game's figures, rims in the colours of each background
    "night": {"key": (1.0, 0.95, 0.88), "key_e": 115, "rim_l": (0.55, 0.7, 1.0), "rim_r": (0.75, 0.85, 1.0), "rim_e": 300, "fill": (0.3, 0.4, 0.7)},
    "arena": {"key": (1.0, 0.95, 0.9), "key_e": 125, "rim_l": (0.6, 0.75, 1.0), "rim_r": (1.0, 0.7, 0.4), "rim_e": 330, "fill": (0.35, 0.4, 0.6)},
    "brand": {"key": (1.0, 0.95, 0.9), "key_e": 105, "rim_l": (0.35, 0.55, 1.0), "rim_r": (1.0, 0.45, 0.2), "rim_e": 420, "fill": (0.25, 0.3, 0.6)},
}


def scene_setup(a):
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
    sc.cycles.max_bounces = 8
    sc.render.resolution_x, sc.render.resolution_y = a["res"]
    sc.render.film_transparent = True
    sc.view_settings.view_transform = "AgX"
    try:
        sc.view_settings.look = "AgX - Medium High Contrast"
    except Exception:
        pass
    w = bpy.data.worlds.new("w")
    sc.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs["Color"].default_value = (0.02, 0.025, 0.04, 1)
    vl = sc.view_layers[0]
    for t in TINT:
        aov = vl.aovs.add()
        aov.name = "m_" + t
        aov.type = "VALUE"
    return sc


def light(name, loc, target, energy, col, size):
    d = bpy.data.lights.new(name, "AREA")
    d.energy, d.color, d.size = energy, col, size
    o = link_obj(bpy.data.objects.new(name, d))
    o.location = loc
    look_at(o, target)
    return o


def stage(sc, fig, preset):
    L = LIGHTS[preset]
    c = fig.head_of("spine03")
    light("key", c + Vector((-1.6, -2.2, 1.6)), c, L["key_e"], L["key"], 1.4)
    light("rim_l", c + Vector((-1.8, 1.6, 0.8)), c, L["rim_e"], L["rim_l"], 1.0)
    light("rim_r", c + Vector((1.8, 1.6, 0.9)), c, L["rim_e"], L["rim_r"], 1.0)
    light("fill", c + Vector((1.4, -2.0, -0.4)), c, 70, L["fill"], 2.5)
    light("bounce", c + Vector((0, -0.6, -1.6)), c + Vector((0, 0, 0.3)), 60, (0.5, 0.6, 0.95), 2.0)
    cd = bpy.data.cameras.new("cam")
    cd.lens = 85
    cd.sensor_fit = "VERTICAL"
    cd.sensor_height = 24
    co = link_obj(bpy.data.objects.new("cam", cd))
    # frame the figure with the racket: the bounding box of everything visible, feet at the bottom edge
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    lo, hi = Vector((1e9, 1e9, 1e9)), Vector((-1e9, -1e9, -1e9))
    for o in bpy.context.scene.objects:
        if o.type not in ("MESH", "CURVES") or o.hide_render:
            continue
        ev = o.evaluated_get(dg)
        for c in ev.bound_box:
            w = ev.matrix_world @ Vector(c)
            lo = Vector(map(min, lo, w))
            hi = Vector(map(max, hi, w))
    FRAME[0], FRAME[1] = lo, hi
    hgt = (hi.z - lo.z) * 1.04
    dist = hgt / 2 / math.tan(math.atan(12 / 85))
    cx, cz = (lo.x + hi.x) / 2, lo.z + hgt / 2 - 0.01
    co.location = (cx, -dist, cz)
    look_at(co, (cx, 0, cz))
    if os.environ.get("DEBUG_HEAD"):
        hp = fig.head_of("head") + Vector((0, 0, 0.06))
        co.location = hp + Vector((0, -1.6, 0))
        look_at(co, hp)
    sc.camera = co


FRAME = [None, None]


def main():
    a = parse_args()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = scene_setup(a)
    look = {"skin": "#c68642", "hairColor": "#1a1a1a", "wristband": None}
    fig = build_hero(a, look)
    pose_smash(fig)
    build_hair(fig, look)
    build_racket(fig, look, a["shape"], a["face"])
    stage(sc, fig, a["light"])
    for nm in filter(None, os.environ.get("DEBUG_HIDE", "").split(",")):
        for o in bpy.context.scene.objects:
            if o.name.startswith(nm):
                o.hide_render = True
    os.makedirs(a["out"], exist_ok=True)
    base = os.path.join(a["out"], f"hero_{a['gender']}_{a['light']}")
    bpy.ops.render.render()
    rr = bpy.data.images["Render Result"]
    st = sc.render.image_settings
    if hasattr(st, "media_type"):
        st.media_type = "IMAGE"
    st.file_format = "PNG"
    st.color_mode = "RGBA"
    rr.save_render(base + ".png", scene=sc)
    if hasattr(st, "media_type"):  # Blender 5
        st.media_type = "MULTI_LAYER_IMAGE"
        st.file_format = "OPEN_EXR_MULTILAYER"
    else:
        st.file_format = "OPEN_EXR_MULTILAYER"
    st.color_depth = "16"
    rr.save_render(base + "_masks.exr", scene=sc)
    print("PorTres: wrote", base + ".png", flush=True)


main()

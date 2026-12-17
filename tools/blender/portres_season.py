"""PorTres: the season-start clip (Blender 5.3, Cycles): the earth at night turns from the Americas to Europe and the calendar's
24 cities light up one by one in the colour of their courts (a dot, a beam of light, a ripple). 6 s, 540x960, H.264, no sound, no
text (the game adds "SEASON N"). The land outlines and city positions are the game's own (src/data/land.json, cityMap.json),
packed into this file, so the globe matches the week map.

Run:  blender -b -P portres_season.py -- --out ./season        (--samples 32 --res 540x960 --png --frames a-b --cpu)
Output: <out>/season_start.mp4; copy it to public/assets/season/.
"""
import base64
import json
import math
import os
import sys
import zlib

import bpy
import numpy as np
from mathutils import Vector

LAND_Z = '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'
CITY_LONLAT = {"Doha": [51.5, 25.3], "Malaga": [-4.4, 36.7], "Rome": [12.5, 41.9], "Brussels": [4.4, 50.8], "Sao Paulo": [-46.6, -23.5], "Madrid": [-3.7, 40.4], "Bordeaux": [-0.6, 44.8], "Gdansk": [18.6, 54.4], "Barcelona": [2.2, 41.4], "Warsaw": [21.0, 52.2], "Stockholm": [18.1, 59.3], "Riyadh": [46.7, 24.7], "Paris": [2.4, 48.9], "Milan": [9.2, 45.5], "Athens": [23.7, 38.0], "Amsterdam": [4.9, 52.4], "Vienna": [16.4, 48.2], "Valencia": [-0.4, 39.5], "Lisbon": [-9.1, 38.7], "Dubai": [55.3, 25.2], "Sevilla": [-6.0, 37.4], "Mexico City": [-99.1, 19.4], "Buenos Aires": [-58.4, -34.6], "Berlin": [13.4, 52.5]}


# ------------------------------------------------------------------ settings

FPS = 30
N = 180  # 6 s
# court colours of the cities (src/art/hd/courtThemes.ts `top`, as in portres_cities.py)
COURT = {"Doha": "#3d5ca4", "Malaga": "#6aaaf8", "Rome": "#3d5ca4", "Brussels": "#92a9c6", "Sao Paulo": "#74c492",
         "Madrid": "#6aaaf8", "Bordeaux": "#9d8ae0", "Gdansk": "#92a9c6", "Barcelona": "#62c2c0", "Warsaw": "#9d8ae0",
         "Stockholm": "#92a9c6", "Riyadh": "#3d5ca4", "Paris": "#3d5ca4", "Milan": "#62c2c0", "Athens": "#62c2c0",
         "Amsterdam": "#74c492", "Vienna": "#9d8ae0", "Valencia": "#62c2c0", "Lisbon": "#6aaaf8", "Dubai": "#92a9c6",
         "Sevilla": "#3d5ca4", "Mexico City": "#74c492", "Buenos Aires": "#9d8ae0", "Berlin": "#74c492"}
TEX_W, TEX_H = 4096, 2048


def parse():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    a = dict(out="./season", res=(540, 960), samples=32, png=False, frames=None, cpu=False)
    i = 0
    while i < len(argv):
        k = argv[i]
        if k == "--out":
            a["out"] = argv[i + 1]; i += 1
        elif k == "--res":
            w, h = argv[i + 1].lower().split("x"); a["res"] = (int(w), int(h)); i += 1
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


def lin(c):
    if isinstance(c, str):
        c = tuple(int(c[i:i + 2], 16) / 255 for i in (1, 3, 5))
    f = lambda v: ((v + 0.055) / 1.055) ** 2.4 if v > 0.04045 else v / 12.92
    return (f(c[0]), f(c[1]), f(c[2]), 1.0)


def smoothstep(a, b, x):
    t = min(max((x - a) / (b - a), 0.0), 1.0)
    return t * t * (3 - 2 * t)


def ease_in_out(x):
    x = min(max(x, 0.0), 1.0)
    return 4 * x ** 3 if x < 0.5 else 1 - (-2 * x + 2) ** 3 / 2


def ease_out_back(x, s=2.0):
    x = min(max(x, 0.0), 1.0)
    return 1 + (s + 1) * (x - 1) ** 3 + s * (x - 1) ** 2


# ------------------------------------------------------------------ the earth's textures (from the game's own map outlines)


def land_mask():
    """Even-odd scanline fill of the land polygons into an equirectangular mask (TEX_H x TEX_W, row 0 = north)."""
    land = json.loads(zlib.decompress(base64.b64decode(LAND_Z)))
    mask = np.zeros((TEX_H, TEX_W), dtype=bool)
    rows = np.arange(TEX_H) + 0.5
    lat_rows = 90.0 - rows / TEX_H * 180.0
    for outer, holes in land:
        for ring in [outer] + holes:
            pts = np.array(ring, dtype=np.float64)
            x = (pts[:, 0] + 180.0) / 360.0 * TEX_W
            y = pts[:, 1]
            x2, y2 = np.roll(x, -1), np.roll(y, -1)
            lo, hi = np.minimum(y, y2), np.maximum(y, y2)
            for r in np.nonzero((lat_rows <= y.max()) & (lat_rows >= y.min()))[0]:
                la = lat_rows[r]
                sel = (lo <= la) & (hi > la) & (y != y2)
                if not sel.any():
                    continue
                xs = x[sel] + (la - y[sel]) * (x2[sel] - x[sel]) / (y2[sel] - y[sel])
                xs.sort()
                for k in range(0, len(xs) - 1, 2):
                    a_, b_ = int(max(0, np.ceil(xs[k]))), int(min(TEX_W, np.floor(xs[k + 1]) + 1))
                    mask[r, a_:b_] ^= True
    return mask


def make_images():
    rnd = np.random.default_rng(3)
    m = land_mask()
    # coast: land pixels next to ocean
    coast = m & ~(np.roll(m, 1, 0) & np.roll(m, -1, 0) & np.roll(m, 1, 1) & np.roll(m, -1, 1))
    base = np.zeros((TEX_H, TEX_W, 4), np.float32)
    base[..., 3] = 1
    base[~m, :3] = (0.004, 0.010, 0.030)
    base[m, :3] = (0.018, 0.026, 0.040)
    # night lights: scattered on land, denser round the calendar's cities
    lights = np.zeros((TEX_H, TEX_W), np.float32)
    ys, xs = np.nonzero(m)
    pick = rnd.choice(len(xs), size=min(len(xs), 9000), replace=False)
    lights[ys[pick], xs[pick]] = rnd.uniform(0.05, 0.35, size=len(pick))
    for lon, lat in CITY_LONLAT.values():
        cx = (lon + 180) / 360 * TEX_W
        cy = (90 - lat) / 180 * TEX_H
        for _ in range(500):
            r = abs(rnd.normal(0, 9))
            a = rnd.uniform(0, 2 * np.pi)
            px, py = int(cx + np.cos(a) * r), int(cy + np.sin(a) * r * 0.9)
            if 0 <= px < TEX_W and 0 <= py < TEX_H and m[py, px]:
                lights[py, px] = max(lights[py, px], rnd.uniform(0.4, 1.0))
    em = np.zeros((TEX_H, TEX_W, 4), np.float32)
    em[..., 3] = 1
    em[..., 0] = lights * 1.0
    em[..., 1] = lights * 0.72
    em[..., 2] = lights * 0.42
    em[coast, 0] += 0.04
    em[coast, 1] += 0.12
    em[coast, 2] += 0.22

    def to_image(name, arr):
        img = bpy.data.images.new(name, TEX_W, TEX_H, alpha=True, float_buffer=True)
        img.pixels.foreach_set(arr[::-1].ravel())  # Blender rows start at the bottom
        img.pack()
        return img
    return to_image("earth_base", base), to_image("earth_lights", em)


def lonlat_vec(lon, lat, r=1.0):
    lo, la = math.radians(lon), math.radians(lat)
    return Vector((math.cos(la) * math.cos(lo), math.cos(la) * math.sin(lo), math.sin(la))) * r


# ------------------------------------------------------------------ the scene


def build(a):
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
    sc.cycles.max_bounces = 4
    sc.render.resolution_x, sc.render.resolution_y = a["res"]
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
    sc.frame_start, sc.frame_end = 0, N - 1

    # space: black with faint stars
    w = bpy.data.worlds.new("w")
    sc.world = w
    w.use_nodes = True
    nt = w.node_tree
    bg = nt.nodes["Background"]
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = 900.0
    nz.inputs["Detail"].default_value = 0.0
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.78
    ramp.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1)
    ramp.color_ramp.elements[1].position = 0.84
    ramp.color_ramp.elements[1].color = (0.6, 0.65, 0.8, 1)
    nt.links.new(nz.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bg.inputs["Color"])
    bg.inputs["Strength"].default_value = 1.0

    base_img, light_img = make_images()
    # the earth: a sphere whose texture is looked up from its own direction (lon/lat), so the cities sit exactly on their spots
    bpy.ops.mesh.primitive_uv_sphere_add(segments=192, ring_count=96, radius=1.0)
    earth = bpy.context.active_object
    bpy.ops.object.shade_smooth()
    m = bpy.data.materials.new("earth")
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Object"], sep.inputs[0])
    at2 = nt.nodes.new("ShaderNodeMath")
    at2.operation = "ARCTAN2"
    nt.links.new(sep.outputs["Y"], at2.inputs[0])
    nt.links.new(sep.outputs["X"], at2.inputs[1])
    u = nt.nodes.new("ShaderNodeMath")
    u.operation = "MULTIPLY_ADD"
    u.inputs[1].default_value = 1 / (2 * math.pi)
    u.inputs[2].default_value = 0.5
    nt.links.new(at2.outputs[0], u.inputs[0])
    asn = nt.nodes.new("ShaderNodeMath")
    asn.operation = "ARCSINE"
    nt.links.new(sep.outputs["Z"], asn.inputs[0])
    v = nt.nodes.new("ShaderNodeMath")
    v.operation = "MULTIPLY_ADD"
    v.inputs[1].default_value = 1 / math.pi
    v.inputs[2].default_value = 0.5
    nt.links.new(asn.outputs[0], v.inputs[0])
    comb = nt.nodes.new("ShaderNodeCombineXYZ")
    nt.links.new(u.outputs[0], comb.inputs["X"])
    nt.links.new(v.outputs[0], comb.inputs["Y"])
    tb = nt.nodes.new("ShaderNodeTexImage")
    tb.image = base_img
    tb.interpolation = "Cubic"
    tl = nt.nodes.new("ShaderNodeTexImage")
    tl.image = light_img
    nt.links.new(comb.outputs[0], tb.inputs["Vector"])
    nt.links.new(comb.outputs[0], tl.inputs["Vector"])
    nt.links.new(tb.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.55
    nt.links.new(tl.outputs["Color"], b.inputs["Emission Color"])
    b.inputs["Emission Strength"].default_value = 3.0
    earth.data.materials.append(m)

    # atmosphere: a thin shell glowing at the rim
    bpy.ops.mesh.primitive_uv_sphere_add(segments=128, ring_count=64, radius=1.035)
    atm = bpy.context.active_object
    bpy.ops.object.shade_smooth()
    am = bpy.data.materials.new("atmo")
    am.use_nodes = True
    nt = am.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = lin((0.35, 0.6, 1.0))
    em.inputs["Strength"].default_value = 4.0
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    lw = nt.nodes.new("ShaderNodeLayerWeight")
    lw.inputs["Blend"].default_value = 0.08
    pw = nt.nodes.new("ShaderNodeMath")
    pw.operation = "POWER"
    pw.inputs[1].default_value = 3.0
    nt.links.new(lw.outputs["Facing"], pw.inputs[0])
    mx = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(pw.outputs[0], mx.inputs["Fac"])
    nt.links.new(tr.outputs[0], mx.inputs[1])
    nt.links.new(em.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], out.inputs["Surface"])
    atm.data.materials.append(am)
    atm.visible_shadow = False

    # a sun just behind the earth's edge: a thin crescent of day on one side
    sd = bpy.data.lights.new("sun", "SUN")
    sd.energy = 2.2
    sd.color = (1.0, 0.92, 0.8)
    sun = bpy.data.objects.new("sun", sd)
    sc.collection.objects.link(sun)
    sun.rotation_euler = (Vector((-1.0, 0.35, -0.25))).to_track_quat("-Z", "Y").to_euler()

    # the calendar's cities: a dot and a beam of light in the colour of their court, each popping up as the earth turns to it
    root = bpy.data.objects.new("Cities", None)
    sc.collection.objects.link(root)
    earth.parent = root
    root.rotation_mode = "ZXY"  # turn to the longitude first, then tilt to the latitude
    cities = []
    for name, (lon, lat) in CITY_LONLAT.items():
        col = COURT.get(name, "#f5c542")
        mdot = bpy.data.materials.new(f"dot_{name}")
        mdot.use_nodes = True
        dn = mdot.node_tree
        dn.nodes.clear()
        do = dn.nodes.new("ShaderNodeOutputMaterial")
        de = dn.nodes.new("ShaderNodeEmission")
        de.inputs["Color"].default_value = lin(col)
        dn.links.new(de.outputs[0], do.inputs["Surface"])
        strength = de.inputs["Strength"]
        p = lonlat_vec(lon, lat, 1.002)
        nrm = p.normalized()
        bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=8, radius=0.012, location=p)
        dot = bpy.context.active_object
        dot.data.materials.append(mdot)
        dot.parent = root
        # beam: a thin cone standing on the city, along the normal
        bpy.ops.mesh.primitive_cone_add(vertices=16, radius1=0.006, radius2=0.0, depth=0.22, location=p + nrm * 0.11)
        beam = bpy.context.active_object
        beam.rotation_euler = nrm.to_track_quat("Z", "Y").to_euler()
        beam.data.materials.append(mdot)
        beam.parent = root
        # a ripple on the ground
        bpy.ops.mesh.primitive_torus_add(major_radius=0.02, minor_radius=0.0025, major_segments=48, minor_segments=6, location=p)
        ring = bpy.context.active_object
        ring.rotation_euler = nrm.to_track_quat("Z", "Y").to_euler()
        mr = bpy.data.materials.new(f"ring_{name}")
        mr.use_nodes = True
        rn = mr.node_tree
        rn.nodes.clear()
        ro = rn.nodes.new("ShaderNodeOutputMaterial")
        re_ = rn.nodes.new("ShaderNodeEmission")
        re_.inputs["Color"].default_value = lin(col)
        rn.links.new(re_.outputs[0], ro.inputs["Surface"])
        ring.data.materials.append(mr)
        ring.parent = root
        cities.append(dict(name=name, lon=lon, lat=lat, dot=dot, beam=beam, ring=ring, s=strength, rs=re_.inputs["Strength"]))

    # the earth turns from the Americas to Europe; each city lights up when it has come round to the front
    cd = bpy.data.cameras.new("cam")
    cd.lens = 50
    cd.sensor_fit = "VERTICAL"
    cd.sensor_height = 36
    cam = bpy.data.objects.new("cam", cd)
    sc.collection.objects.link(cam)
    sc.camera = cam
    LON0, LON1 = -95.0, 14.0
    LAT0, LAT1 = 8.0, 44.0

    def centre(f):
        k = ease_in_out(f / (N - 30))
        return LON0 + (LON1 - LON0) * k, LAT0 + (LAT1 - LAT0) * k

    for c in cities:  # when its longitude passes the middle of the view (a little before)
        t = 0
        for f in range(N):
            if centre(f)[0] >= c["lon"] - 28:
                t = f
                break
        else:
            t = N - 30
        c["t"] = max(8, t)
    for f in range(N):
        lon, lat = centre(f)
        # turn the earth so that (lon, lat) faces the camera (camera on -Y looking +Y)
        root.rotation_euler = (math.radians(lat), 0, math.radians(-90 - lon))
        root.keyframe_insert("rotation_euler", frame=f)
        z = 1 - 0.16 * smoothstep(0, N, f)
        cam.location = (0, -4.4 * z, -0.28)
        cam.rotation_euler = (math.radians(90 + 3.5), 0, 0)
        cam.keyframe_insert("location", frame=f)
        cam.keyframe_insert("rotation_euler", frame=f)
        for c in cities:
            u = (f - c["t"]) / FPS
            pop = ease_out_back(u / 0.35) if u >= 0 else 0.0
            for o in (c["dot"], c["beam"]):
                o.scale = (max(0.001, pop), max(0.001, pop), max(0.001, pop))
                o.keyframe_insert("scale", frame=f)
            rs = 1 + 2.6 * min(1.0, max(0.0, u) / 0.6)
            c["ring"].scale = (rs, rs, rs) if 0 <= u < 0.6 else (0.001, 0.001, 0.001)
            c["ring"].keyframe_insert("scale", frame=f)
            c["rs"].default_value = 14 * max(0.0, 1 - max(0.0, u) / 0.6) if u >= 0 else 0.0
            c["rs"].keyframe_insert("default_value", frame=f)
            c["s"].default_value = (5 + 18 * math.exp(-max(0.0, u) / 0.2)) if u >= 0 else 0.0
            c["s"].keyframe_insert("default_value", frame=f)
    # bloom
    ng = bpy.data.node_groups.new("post", "CompositorNodeTree")
    ng.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    rl = ng.nodes.new("CompositorNodeRLayers")
    gl = ng.nodes.new("CompositorNodeGlare")
    gl.inputs["Type"].default_value = "Bloom"
    for k_, v_ in (("Threshold", 0.7), ("Strength", 0.6), ("Size", 0.6)):
        if k_ in gl.inputs:
            gl.inputs[k_].default_value = v_
    o = ng.nodes.new("NodeGroupOutput")
    ng.links.new(rl.outputs["Image"], gl.inputs["Image"])
    ng.links.new(gl.outputs["Image"], o.inputs[0])
    sc.compositing_node_group = ng
    sc.render.use_compositing = True
    return sc


if __name__ == "__main__":
    a = parse()
    sc = build(a)
    os.makedirs(a["out"], exist_ok=True)
    if a["frames"]:
        sc.frame_start, sc.frame_end = a["frames"]
    im = sc.render.image_settings
    if a["png"]:
        im.media_type = "IMAGE"
        im.file_format = "PNG"
        sc.render.filepath = os.path.join(os.path.abspath(a["out"]), "season_")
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
        sc.render.filepath = os.path.join(os.path.abspath(a["out"]), "season_start.mp4")
    print("PorTres: rendering season_start", flush=True)
    bpy.ops.render.render(animation=True)
    print("PorTres: season_start done ->", sc.render.filepath, flush=True)

"""
render_3d_props.py — Bespoke 3D RGBA Transparent Props for Acid Crash Explainer
Renders 4 seamless 24-frame 3D loops via Blender 5.3 Cycles CUDA:
  1) kh_shield_00..23  : Translucent violet-cyan KH buffer shield cage + glowing water core
  2) acid_spike_00..23 : Menacing crimson-amber H+ spiky acid ion cluster
  3) coral_bone_00..23 : Porous ivory coral bone releasing rising mint HCO3- buffer spheres
  4) nh3_hazard_00..23 : Trigonal pyramidal NH3 toxic molecule + spinning danger ring
"""

import math
import os
import bpy
import bmesh
from mathutils import Vector, Euler

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
OUT_DIR = os.path.join(SCRIPT_DIR, "blender_renders")


def init_cycles_scene(res=480, samples=20):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "CUDA"
    prefs.refresh_devices()
    has_cuda = False
    for d in prefs.devices:
        d.use = (d.type == "CUDA")
        if d.type == "CUDA":
            has_cuda = True
    scene.cycles.device = "GPU" if has_cuda else "CPU"
    scene.render.use_persistent_data = True
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.05
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    scene.cycles.denoiser = "OPENIMAGEDENOISE"
    scene.cycles.max_bounces = 6
    scene.cycles.transmission_bounces = 6
    scene.cycles.transparent_max_bounces = 6

    scene.render.resolution_x = res
    scene.render.resolution_y = res
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"

    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.view_settings.exposure = -0.45

    world = bpy.data.worlds.new("PropWorld")
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.05, 0.07, 0.12, 1.0)
    bg.inputs["Strength"].default_value = 0.45
    scene.world = world
    return scene


def setup_studio(cam_dist=2.35):
    col = bpy.data.collections.new("Studio")
    bpy.context.scene.collection.children.link(col)

    def add_area(name, loc, energy, size, color):
        ld = bpy.data.lights.new(name, type="AREA")
        ld.energy = energy
        ld.size = size
        ld.color = color
        lo = bpy.data.objects.new(name, ld)
        lo.location = Vector(loc)
        lo.rotation_euler = (-Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        col.objects.link(lo)

    add_area("Key", (2.0, -2.2, 2.2), 210.0, 1.8, (0.95, 0.98, 1.0))
    add_area("Rim", (-2.1, 2.0, 1.6), 180.0, 1.5, (0.35, 0.85, 1.0))
    add_area("Fill", (-1.8, -1.6, -1.2), 65.0, 2.2, (0.75, 0.55, 1.0))

    tgt = bpy.data.objects.new("CamTarget", None)
    col.objects.link(tgt)
    cd = bpy.data.cameras.new("PropCam")
    cd.lens = 52.0
    cam = bpy.data.objects.new("PropCam", cd)
    col.objects.link(cam)
    cam.location = Vector((0.0, -cam_dist, 0.35))
    con = cam.constraints.new("TRACK_TO")
    con.target = tgt
    con.track_axis = "TRACK_NEGATIVE_Z"
    con.up_axis = "UP_Y"
    bpy.context.scene.camera = cam
    return cam


def new_col(name):
    col = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(col)
    col.hide_render = True
    return col


def make_mat(name, base, rough=0.22, metal=0.0, emit=None, emit_str=0.0, trans=0.0, ior=1.48):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*base, 1.0)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    bsdf.inputs["IOR"].default_value = ior
    if trans > 0:
        bsdf.inputs["Transmission Weight"].default_value = trans
    if emit and emit_str > 0:
        bsdf.inputs["Emission Color"].default_value = (*emit, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emit_str
    return mat


def make_coral_mat():
    mat = bpy.data.materials.new("Mat_CoralBone")
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (0.93, 0.87, 0.72, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.68
    bsdf.inputs["Subsurface Weight"].default_value = 0.25
    bsdf.inputs["Subsurface Scale"].default_value = 0.03

    tc = nt.nodes.new("ShaderNodeTexCoord")
    vor = nt.nodes.new("ShaderNodeTexVoronoi")
    vor.inputs["Scale"].default_value = 18.0
    nt.links.new(tc.outputs["Object"], vor.inputs["Vector"])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.15
    ramp.color_ramp.elements[0].color = (0.58, 0.52, 0.42, 1.0)
    ramp.color_ramp.elements[1].position = 0.72
    ramp.color_ramp.elements[1].color = (0.97, 0.93, 0.80, 1.0)
    nt.links.new(vor.outputs["Distance"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.55
    nt.links.new(vor.outputs["Distance"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def link_mesh(col, name, bm, mat, loc=(0, 0, 0), smooth=True):
    mesh = bpy.data.meshes.new(name + "_M")
    bm.to_mesh(mesh)
    bm.free()
    if smooth:
        for p in mesh.polygons:
            p.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(loc)
    obj.data.materials.append(mat)
    col.objects.link(obj)
    return obj


def build_kh_shield():
    col = new_col("KH_Shield")
    root = bpy.data.objects.new("ShieldRoot", None)
    col.objects.link(root)

    # Inner glowing calm water core
    m_core = make_mat("M_ShieldCore", (0.04, 0.42, 0.95), rough=0.12, emit=(0.06, 0.52, 1.0), emit_str=1.0, trans=0.25)
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=4, radius=0.34)
    core = link_mesh(col, "ShieldCore", bm, m_core)
    core.parent = root

    # Outer faceted translucent violet-cyan hex shield cage (wireframe modifier!)
    m_cage = make_mat("M_ShieldCage", (0.38, 0.16, 0.95), rough=0.14, metal=0.45, emit=(0.35, 0.18, 0.95), emit_str=1.1)
    bm2 = bmesh.new()
    bmesh.ops.create_icosphere(bm2, subdivisions=2, radius=0.58)
    cage = link_mesh(col, "ShieldCage", bm2, m_cage, smooth=False)
    wf = cage.modifiers.new("Wireframe", "WIREFRAME")
    wf.thickness = 0.032
    wf.use_replace = True
    cage.parent = root

    # Translucent glass shell just inside cage
    m_glass = make_mat("M_ShieldGlass", (0.15, 0.62, 0.98), rough=0.06, trans=0.88, ior=1.45, emit=(0.10, 0.35, 0.90), emit_str=0.25)
    bm3 = bmesh.new()
    bmesh.ops.create_icosphere(bm3, subdivisions=2, radius=0.55)
    glass = link_mesh(col, "ShieldGlass", bm3, m_glass, smooth=False)
    glass.parent = root

    # Two orbiting protective torus rings
    m_ring = make_mat("M_ShieldRing", (0.06, 0.78, 0.96), rough=0.15, metal=0.6, emit=(0.08, 0.75, 0.98), emit_str=1.4)
    rings = []
    for idx, tilt in enumerate([(0.42, 0.25, 0), (-0.45, -0.30, 0.6)]):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.73 + idx * 0.06, minor_radius=0.016, major_segments=64, minor_segments=16)
        r_obj = bpy.context.active_object
        r_obj.name = f"ShieldRing_{idx}"
        for c in list(r_obj.users_collection):
            c.objects.unlink(r_obj)
        col.objects.link(r_obj)
        r_obj.data.materials.append(m_ring)
        r_obj.rotation_euler = Euler(tilt)
        r_obj.parent = root
        rings.append(r_obj)

    def update(f, n):
        ph = 2.0 * math.pi * (f / n)
        root.rotation_euler = Euler((0.18 * math.sin(ph), 0.14 * math.cos(ph), ph))
        s = 1.0 + 0.05 * math.sin(ph * 2.0)
        core.scale = (s, s, s)
        rings[0].rotation_euler = Euler((0.42, 0.25, ph))
        rings[1].rotation_euler = Euler((-0.45, -0.30, -ph))

    return col, update


def build_acid_spike():
    col = new_col("Acid_Spike")
    root = bpy.data.objects.new("AcidRoot", None)
    col.objects.link(root)

    m_core = make_mat("M_AcidCore", (0.88, 0.03, 0.14), rough=0.18, metal=0.2, emit=(0.95, 0.05, 0.18), emit_str=1.05)
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=3, radius=0.33)
    core = link_mesh(col, "AcidCore", bm, m_core)
    core.parent = root

    m_spike = make_mat("M_AcidSpike", (0.95, 0.24, 0.02), rough=0.16, metal=0.35, trans=0.20, emit=(0.95, 0.22, 0.02), emit_str=0.95)
    # 14 Fibonacci directions for menacing spikes
    n_sp = 14
    golden = math.pi * (3.0 - math.sqrt(5.0))
    spikes = []
    for i in range(n_sp):
        y = 1.0 - (i / float(n_sp - 1)) * 2.0
        rad = math.sqrt(max(0.0, 1.0 - y * y))
        theta = golden * i
        d = Vector((math.cos(theta) * rad, math.sin(theta) * rad, y)).normalized()

        bm_s = bmesh.new()
        bmesh.ops.create_cone(bm_s, cap_ends=True, cap_tris=False, segments=8, radius1=0.115, radius2=0.008, depth=0.42)
        sp = link_mesh(col, f"Spike_{i}", bm_s, m_spike, smooth=False)
        sp.location = d * 0.46
        sp.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
        sp.parent = root
        spikes.append((sp, d))

    def update(f, n):
        ph = 2.0 * math.pi * (f / n)
        root.rotation_euler = Euler((0.28 * math.sin(ph), 0.22 * math.cos(ph), ph))
        pulse = 1.0 + 0.08 * math.sin(ph * 2.0)
        core.scale = (pulse, pulse, pulse)
        for idx, (sp, d) in enumerate(spikes):
            ext = 0.44 + 0.05 * math.sin(ph * 2.0 + idx)
            sp.location = d * ext

    return col, update


def build_coral_bone():
    col = new_col("Coral_Bone")
    root = bpy.data.objects.new("CoralRoot", None)
    col.objects.link(root)

    m_coral = make_coral_mat()
    # Build 5 organic porous coral branches/nodules clustered together
    specs = [
        ((0.0, 0.0, -0.08), (0.34, 0.28, 0.24), (0.1, 0.2, 0.0)),
        ((-0.26, 0.08, 0.06), (0.18, 0.16, 0.26), (0.3, -0.4, 0.2)),
        ((0.25, -0.06, 0.08), (0.17, 0.19, 0.25), (-0.25, 0.35, -0.1)),
        ((0.04, 0.22, 0.04), (0.16, 0.15, 0.22), (-0.35, -0.1, 0.4)),
        ((-0.10, -0.22, 0.02), (0.20, 0.16, 0.18), (0.25, 0.2, -0.3)),
    ]
    for i, (loc, sc, rot) in enumerate(specs):
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1.0)
        for v in bm.verts:
            n_val = 1.0 + 0.12 * math.sin(v.co.x * 7.0 + i) * math.cos(v.co.y * 7.0) + 0.08 * math.sin(v.co.z * 9.0)
            v.co.x *= sc[0] * n_val
            v.co.y *= sc[1] * n_val
            v.co.z *= sc[2] * n_val
        obj = link_mesh(col, f"CoralPart_{i}", bm, m_coral, loc=loc)
        obj.rotation_euler = Euler(rot)
        obj.parent = root

    # Rising glowing mint-emerald HCO3- buffer spheres around coral bone
    m_bub = make_mat("M_BufferBub", (0.20, 0.96, 0.72), rough=0.08, trans=0.35, emit=(0.18, 0.95, 0.68), emit_str=3.2)
    bubbles = []
    for i in range(8):
        ang = 2.0 * math.pi * (i / 8.0)
        rad = 0.46 + (i % 2) * 0.10
        bm_b = bmesh.new()
        bmesh.ops.create_icosphere(bm_b, subdivisions=2, radius=0.055 + (i % 3) * 0.014)
        b_obj = link_mesh(col, f"BufBubble_{i}", bm_b, m_bub)
        bubbles.append((b_obj, ang, rad, i / 8.0))

    def update(f, n):
        ph = 2.0 * math.pi * (f / n)
        root.rotation_euler = Euler((0.08 * math.sin(ph), 0.0, ph))
        for b_obj, ang, rad, off in bubbles:
            u = ((f / n) + off) % 1.0
            z = -0.32 + u * 0.98
            a_now = ang + ph * 0.5
            sc = math.sin(u * math.pi)
            b_obj.location = Vector((math.cos(a_now) * rad, math.sin(a_now) * rad, z))
            b_obj.scale = (sc, sc, sc)

    return col, update


def build_nh3_hazard():
    col = new_col("NH3_Hazard")
    root = bpy.data.objects.new("NH3Root", None)
    col.objects.link(root)

    # Central glowing toxic magenta-crimson N atom
    m_n = make_mat("M_N_Toxic", (0.86, 0.02, 0.24), rough=0.14, metal=0.25, emit=(0.92, 0.04, 0.26), emit_str=1.15)
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=3, radius=0.25)
    n_obj = link_mesh(col, "NH3_N", bm, m_n, loc=(0, 0, 0.08))
    n_obj.parent = root

    # 3 Hydrogen atoms in authentic trigonal pyramid (~107 deg)
    m_h = make_mat("M_H_Atom", (0.95, 0.72, 0.25), rough=0.16, metal=0.15, emit=(0.95, 0.45, 0.08), emit_str=0.75)
    m_bond = make_mat("M_Bond", (0.72, 0.58, 0.68), rough=0.2, metal=0.65)
    for i in range(3):
        ang = 2.0 * math.pi * (i / 3.0)
        h_pos = Vector((math.cos(ang) * 0.36, math.sin(ang) * 0.36, -0.14))
        bm_h = bmesh.new()
        bmesh.ops.create_icosphere(bm_h, subdivisions=3, radius=0.13)
        h_obj = link_mesh(col, f"NH3_H_{i}", bm_h, m_h, loc=h_pos)
        h_obj.parent = root

        # Bond cylinder
        n_pos = Vector((0, 0, 0.08))
        mid = (n_pos + h_pos) * 0.5
        diff = h_pos - n_pos
        bm_b = bmesh.new()
        bmesh.ops.create_cone(bm_b, cap_ends=True, segments=16, radius1=0.042, radius2=0.042, depth=diff.length)
        b_obj = link_mesh(col, f"NH3_Bond_{i}", bm_b, m_bond, loc=mid)
        b_obj.rotation_euler = diff.to_track_quat("Z", "Y").to_euler()
        b_obj.parent = root

    # Outer danger ring
    m_ring = make_mat("M_WarnRing", (0.98, 0.12, 0.10), rough=0.15, metal=0.45, emit=(1.0, 0.12, 0.08), emit_str=1.35)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.68, minor_radius=0.024, major_segments=64, minor_segments=16)
    ring = bpy.context.active_object
    ring.name = "NH3_WarnRing"
    for c in list(ring.users_collection):
        c.objects.unlink(ring)
    col.objects.link(ring)
    ring.data.materials.append(m_ring)
    ring.rotation_euler = Euler((0.45, 0.0, 0.0))

    def update(f, n):
        ph = 2.0 * math.pi * (f / n)
        root.rotation_euler = Euler((0.18 * math.sin(ph), 0.12 * math.cos(ph), ph))
        ring.rotation_euler = Euler((0.45 + 0.15 * math.sin(ph), 0.20 * math.cos(ph), -ph))

    return col, update


def render_prop(name, col, update_fn, n_frames=24):
    col.hide_render = False
    scene = bpy.context.scene
    for f in range(n_frames):
        update_fn(f, n_frames)
        scene.render.filepath = os.path.join(OUT_DIR, f"{name}_{f:02d}.png")
        bpy.ops.render.render(write_still=True)
    col.hide_render = True
    print(f"[BLENDER 3D] Rendered {name}: {n_frames} frames")


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    scene = init_cycles_scene(res=480, samples=20)
    setup_studio(cam_dist=2.35)

    p1 = build_kh_shield()
    p2 = build_acid_spike()
    p3 = build_coral_bone()
    p4 = build_nh3_hazard()

    render_prop("kh_shield", *p1, n_frames=24)
    render_prop("acid_spike", *p2, n_frames=24)
    render_prop("coral_bone", *p3, n_frames=24)
    render_prop("nh3_hazard", *p4, n_frames=24)
    print("ALL 4 BESPOKE 3D PROPS RENDERED SUCCESSFULLY")


if __name__ == "__main__":
    main()

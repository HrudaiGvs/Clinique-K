"""Blender (headless): clean a head sculpt for the web.
args: src.gltf out.glb rotate_z_deg target_tris
- joins all meshes, faces the head toward -Y (glTF +Z front), centres it, scales to 2 units tall
- decimates to ~target_tris, smooth shading
- bakes ambient occlusion into a vertex colour attribute (Cycles) so crevices read without runtime AO
- exports GLB (positions, normals, AO colours only)
"""
import bpy, bmesh, sys, math, mathutils

argv = sys.argv[sys.argv.index("--") + 1:]
src, out, rot_z, target, chin = argv[0], argv[1], float(argv[2]), int(argv[3]), float(argv[4])
DROP = set(argv[5].split(",")) if len(argv) > 5 and argv[5] else set()  # source objects to discard (e.g. eyelash shells)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
for o in [o for o in bpy.context.scene.objects if o.name in DROP]:
    bpy.data.objects.remove(o, do_unlink=True)
meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
for o in bpy.context.scene.objects:
    o.select_set(o.type == "MESH")
bpy.context.view_layer.objects.active = meshes[0]
# bake parent transforms in, then join into one object
bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
bpy.ops.object.join()
obj = bpy.context.view_layer.objects.active
for o in list(bpy.context.scene.objects):
    if o != obj:
        bpy.data.objects.remove(o, do_unlink=True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
obj.data.transform(mathutils.Matrix.Rotation(math.radians(rot_z), 4, "Z"))

# weld chunk seams, drop tiny loose fragments
bm = bmesh.new(); bm.from_mesh(obj.data)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
bm.to_mesh(obj.data); bm.free()

# centre + normalise height to 2 units
pts = [v.co for v in obj.data.vertices]  # (bound_box can be stale after data.transform)
mn = mathutils.Vector([min(p[i] for p in pts) for i in range(3)])
mx = mathutils.Vector([max(p[i] for p in pts) for i in range(3)])
s = 2.0 / (mx.z - mn.z)
obj.location = -(mn + mx) / 2 * s
obj.scale = (s, s, s)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
# match head size between models: crown stays at z=1, chin lands at z=-0.24 (chin = this model's chin z at height-2 normalisation)
k = 1.24 / (1 - chin)
obj.data.transform(mathutils.Matrix.Translation((0, 0, 1)) @ mathutils.Matrix.Scale(k, 4) @ mathutils.Matrix.Translation((0, 0, -1)))

tris0 = sum(len(p.vertices) - 2 for p in obj.data.polygons)
if tris0 > target:
    m = obj.modifiers.new("dec", "DECIMATE"); m.ratio = target / tris0; m.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier="dec")
bpy.ops.object.shade_smooth()
tris1 = sum(len(p.vertices) - 2 for p in obj.data.polygons)

# --- bake AO into a colour attribute
obj.data.materials.clear()
mat = bpy.data.materials.new("plaster"); mat.use_nodes = True
obj.data.materials.append(mat)
ca = obj.data.color_attributes.new("AO", "BYTE_COLOR", "POINT")
obj.data.color_attributes.active_color = ca
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = 96
scene.render.bake.target = "VERTEX_COLORS"
scene.world = bpy.data.worlds.new("w"); scene.world.use_nodes = True
scene.world.node_tree.nodes["Background"].inputs[0].default_value = (1, 1, 1, 1)
bpy.ops.object.bake(type="AO")

bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", use_selection=False,
                          export_normals=True, export_texcoords=False, export_materials="NONE",
                          export_vertex_color="ACTIVE", export_all_vertex_colors=False,
                          export_yup=True, export_apply=True)
pts = [v.co for v in obj.data.vertices]
print(f"PREP tris {tris0} -> {tris1}; bbox min {[round(min(p[i] for p in pts),3) for i in range(3)]} max {[round(max(p[i] for p in pts),3) for i in range(3)]}")

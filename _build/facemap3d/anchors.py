"""Raycast the six face-map zones onto each processed head; print anchors in glTF (Y-up, +Z front) coords."""
import bpy, sys, json, mathutils
argv = sys.argv[sys.argv.index("--") + 1:]
src, which = argv[0], argv[1]
# Blender front view coords (x right-of-image, z up); left of image = model's right side
PICKS = {
    "her": {"hair": (-0.20, 0.86), "forehead": (0.0, 0.60), "skin": (-0.26, 0.17), "smile": (0.11, 0.0),
            "jaw": (-0.27, -0.10), "neck": (0.04, -0.44)},
    "him": {"hair": (-0.20, 0.88), "forehead": (0.0, 0.66), "skin": (-0.29, 0.17), "smile": (0.13, -0.04),
            "jaw": (-0.27, -0.12), "neck": (0.0, -0.34)},
}
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
obj = [o for o in bpy.context.scene.objects if o.type == "MESH"][0]
dg = bpy.context.evaluated_depsgraph_get()
out = {}
for k, (x, z) in PICKS[which].items():
    # rays come from in front, slightly above for the scalp so they land on top of the head
    d = mathutils.Vector((0, 1, -0.9 if k == "hair" else 0)).normalized()
    o = mathutils.Vector((x, -5, z)) - d * 0 if k != "hair" else mathutils.Vector((x, -5, z + 4.5))
    hit, loc, nor, *_ = bpy.context.scene.ray_cast(dg, o, d)
    if not hit:
        print("MISS", k); continue
    out[k] = {"p": [round(loc.x, 4), round(loc.z, 4), round(-loc.y, 4)], "n": [round(nor.x, 3), round(nor.z, 3), round(-nor.y, 3)]}
print("ANCHORS " + json.dumps(out))

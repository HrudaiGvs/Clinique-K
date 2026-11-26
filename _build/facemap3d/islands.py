"""List loose parts (islands) of the joined source mesh with vertex count and bbox size."""
import bpy, bmesh, sys
argv = sys.argv[sys.argv.index("--") + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=argv[0])
for o in bpy.context.scene.objects:
    if o.type != "MESH": continue
    bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table()
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bm.verts.ensure_lookup_table()
    seen = set(); parts = []
    for v in bm.verts:
        if v.index in seen: continue
        stack = [v]; seen.add(v.index); vs = []
        while stack:
            x = stack.pop(); vs.append(x)
            for e in x.link_edges:
                y = e.other_vert(x)
                if y.index not in seen: seen.add(y.index); stack.append(y)
        co = [o.matrix_world @ p.co for p in vs]
        size = [max(c[i] for c in co) - min(c[i] for c in co) for i in range(3)]
        ctr = [(max(c[i] for c in co) + min(c[i] for c in co)) / 2 for i in range(3)]
        parts.append((len(vs), [round(s, 3) for s in size], [round(c, 3) for c in ctr]))
    parts.sort(reverse=True)
    print("ISL", o.name, len(o.data.vertices), parts[:6])

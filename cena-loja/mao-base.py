# Prepara a mão anatômica usada por mao.py: põe na posição de trabalho, prende ao esqueleto e grava cena-loja/mao.npz.
# Malha "Hand - Realistic", de Dan Ulrich, no pacote Human Base Meshes do Blender Studio (CC0):
# https://download.blender.org/demo/asset-bundles/human-base-meshes/human-base-meshes-bundle-v1.4.1.zip
# blender -b --factory-startup --disable-autoexec -P cena-loja/mao-base.py -- <human_base_meshes_bundle.blend>
import bpy, os, sys
import numpy as np
from mathutils import Vector
ORIGEM = sys.argv[sys.argv.index("--") + 1]; AQUI = os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.read_factory_settings(use_empty=True)
with bpy.data.libraries.load(ORIGEM, link=False, assets_only=True) as (a, b): b.objects = ["Hand  - Realistic"]
o = b.objects[0]; sc = bpy.context.scene; o.modifiers[0].levels = o.modifiers[0].total_levels
sc.collection.objects.link(o); o.location = (0, 0, 0); dg = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(dg).to_mesh()
# mão direita, palma para baixo: +Y para os dedos, -X para o polegar, +Z para o dorso, origem no pulso. Em milímetros
c = lambda p: (-p[0] * 1000, -p[2] * 1000, -p[1] * 1000)
v = np.array([c(x.co) for x in e.vertices]); f = [list(p.vertices) for p in e.polygons]
k = np.clip((-v[:, 1] - 8) / 45, 0, 1); v[:, 0] *= 1 - .13 * k; v[:, 2] *= 1 - .06 * k            # antebraço mais fino, para caber na manga
J = {"ind": [(.034, -.003, -.099), (.045, -.001, -.142), (.051, .007, -.167), (.0532, .0125, -.1855)], "med": [(.0115, -.007, -.101), (.014, -.001, -.149), (.017, .008, -.180), (.0185, .0145, -.2005)],
     "ane": [(-.011, -.004, -.098), (-.014, .002, -.146), (-.013, .013, -.170), (-.0118, .0205, -.1895)], "min": [(-.031, .003, -.088), (-.044, .011, -.129), (-.048, .016, -.146), (-.0505, .0205, -.162)],
     "pol": [(.022, .010, -.030), (.055, .018, -.063), (.075, .023, -.091), (.0905, .0245, -.108)]}
J = {k: np.array([c(p) for p in q]) for k, q in J.items()}; CARPO = {"ind": (-14, 12, 1), "med": (-4, 12, 3), "ane": (6, 12, 2), "min": (14, 12, 0)}
ossos = [("punho", (0, -78, -4), (0, 0, 0))] + [("mc_" + k, CARPO[k], J[k][0]) for k in CARPO] + [(f"{k}{i}", J[k][i], J[k][i + 1]) for k in J for i in range(3)]
me = bpy.data.meshes.new("mao"); me.from_pydata((v / 1000).tolist(), [], f); mao = bpy.data.objects.new("mao", me); sc.collection.objects.link(mao); bpy.data.objects.remove(o)
arm = bpy.data.objects.new("esqueleto", bpy.data.armatures.new("esqueleto")); sc.collection.objects.link(arm); bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode="EDIT")
for n, a, b_ in ossos: b = arm.data.edit_bones.new(n); b.head = Vector(a) / 1000; b.tail = Vector(b_) / 1000
bpy.ops.object.mode_set(mode="OBJECT"); mao.select_set(True); arm.select_set(True); bpy.ops.object.parent_set(type="ARMATURE_AUTO")
while mao.modifiers: mao.modifiers.remove(mao.modifiers[0])
s = mao.modifiers.new("s", "SUBSURF"); s.levels = 1; s.boundary_smooth = "PRESERVE_CORNERS"
dg = bpy.context.evaluated_depsgraph_get(); ev = mao.evaluated_get(dg); m = ev.to_mesh(preserve_all_data_layers=True, depsgraph=dg)
nomes = [n for n, *_ in ossos]; onde = {g.index: nomes.index(g.name) for g in mao.vertex_groups}
V = np.array([x.co for x in m.vertices], np.float32) * 1000; W = np.zeros((len(V), len(nomes)), np.float32)
for i, x in enumerate(m.vertices):
    for g in x.groups: W[i, onde[g.group]] = g.weight
F = np.array([list(p.vertices) for p in m.polygons], np.int32); A = np.array([list(e.vertices) for e in m.edges])
print("sem peso", int((W.sum(1) < .01).sum()), "de", len(V))
def alisa(W, n, q=.5):
    for _ in range(n):
        S = np.zeros_like(W); g = np.zeros(len(W)); np.add.at(S, A[:, 0], W[A[:, 1]]); np.add.at(S, A[:, 1], W[A[:, 0]]); np.add.at(g, A[:, 0], 1); np.add.at(g, A[:, 1], 1); W = W * (1 - q) + q * S / g[:, None]
    return W
W = alisa(W, 4); W /= W.sum(1, keepdims=True)
np.savez_compressed(os.path.join(AQUI, "mao.npz"), v=V, f=F, w=W.astype(np.float16), nomes=nomes, carpo=np.array([CARPO[k] for k in ("ind", "med", "ane", "min")], np.float32), **{"j_" + k: q.astype(np.float32) for k, q in J.items()})
print("gravado", len(V), len(F), os.path.getsize(os.path.join(AQUI, "mao.npz")) // 1024, "KB")

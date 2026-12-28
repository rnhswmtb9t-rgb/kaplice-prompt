# Vypečené světlo náměstí: kolik oblohy je vidět ze země, z výšky očí a z výšky oken. Díky tomu jsou pod okapy, v průjezdech
# a kolem laviček měkké stíny, které by telefon sám nespočítal. Spuštění: python svetlo.py DATA.json VÝSTUP.webp
# Obrázek má tři díly pod sebou (výšky 0,12 m, 2,2 m a 6 m nad zemí), bílá = volná obloha.
import bpy, json, sys, os
import numpy as np
from PIL import Image
D = json.load(open(sys.argv[1])); S, PX = D['S'], 1024
bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene
def latka(jmeno, sv): m = bpy.data.materials.new(jmeno); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (sv, sv, sv, 1); m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 1; m.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = 0; return m
def model(jmeno, body, plochy, sv, kamera=False):
    me = bpy.data.meshes.new(jmeno); me.from_pydata(body, [], plochy); me.materials.append(latka(jmeno, sv)); o = bpy.data.objects.new(jmeno, me); s.collection.objects.link(o)
    o.visible_camera = kamera; o.visible_diffuse = o.visible_shadow = o.visible_glossy = o.visible_transmission = not kamera; return o
n = 2 * S + 1; Z = np.array(D['zem']).reshape(n, n); g = np.arange(n) - S; X, Y = np.meshgrid(g, -g); a = np.arange(n * n).reshape(n, n)      # x = východ, y = sever
zem = np.stack([X, Y, Z], 2).reshape(-1, 3).astype(float); ctverce = np.stack([a[1:, :-1], a[1:, 1:], a[:-1, 1:], a[:-1, :-1]], 2).reshape(-1, 4).tolist(); model('zem', zem.tolist(), ctverce, 0.42)
d = np.array(D['domy']).reshape(-1, 3); model('domy', np.stack([d[:, 0], -d[:, 2], d[:, 1]], 1).tolist(), np.arange(len(d)).reshape(-1, 3).tolist(), 0.55)
# Koruny stromů propustí trochu světla, proto jsou menší než ve skutečnosti
f, k = (1 + 5 ** 0.5) / 2, []; bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1); ko = bpy.context.object; kv = np.array([v.co for v in ko.data.vertices]); kf = np.array([list(p.vertices) for p in ko.data.polygons]); bpy.data.objects.remove(ko)
V, F = [], []
for i, (x, y, z, w, druh) in enumerate(np.array(D['stromy']).reshape(-1, 5)): V.append(kv * [0.21 * w, 0.21 * w, 0.24 * w] * ([0.7, 0.7, 1.4] if druh == 1 else 1) + [x, -z, y + w * (0.55 if druh == 1 else 0.68)]); F.append(kf + i * len(kv))
if V: model('stromy', np.concatenate(V).tolist(), np.concatenate(F).tolist(), 0.3)
w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1
kam = bpy.data.cameras.new('k'); kam.type = 'ORTHO'; kam.ortho_scale = 2 * S; kam.clip_end = 900; kob = bpy.data.objects.new('k', kam); kob.location = (0, 0, 400); s.collection.objects.link(kob); s.camera = kob
r = s.render; r.engine = 'CYCLES'; s.cycles.samples = 96; s.cycles.use_denoising = True; s.cycles.max_bounces = 3; r.resolution_x = r.resolution_y = PX; s.view_settings.view_transform = 'Raw'; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'BW'; r.image_settings.color_depth = '8'
ven = []
for i, h in enumerate((0.12, 2.2, 6.0)):
    o = model(f'rovina{i}', (zem + [0, 0, h]).tolist(), ctverce, 1.0, True); r.filepath = f'{sys.argv[2]}.{i}.png'; bpy.ops.render.render(write_still=True); ven.append(np.asarray(Image.open(r.filepath).convert('L'))); os.remove(r.filepath); bpy.data.objects.remove(o)
Image.fromarray(np.concatenate(ven)).save(sys.argv[2], 'WEBP', quality=82, method=6); print('hotovo', os.path.getsize(sys.argv[2]) // 1024, 'kB')

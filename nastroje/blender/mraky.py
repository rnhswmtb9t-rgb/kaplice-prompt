# Čtyři nadýchané mraky: v Blenderu je to skutečná pára prosvícená sluncem. Obrázek: šedá = jak je kus mraku osvětlený, průhlednost = hustota.
# Spuštění: python mraky.py SLOŽKA číslo   a nakonec python mraky.py SLOŽKA slep VÝSTUP.webp
import bpy, os, sys
import numpy as np
from PIL import Image
VEN, KT = sys.argv[1:3]
if KT == 'slep':
    a = Image.new('RGBA', (1024, 512))
    for i in range(4):
        q = np.asarray(Image.open(f'{VEN}/mrak{i}.png').resize((512, 256), Image.LANCZOS)).astype(float); al = q[..., 3:] / 255; c = np.where(al > 0.02, q[..., :3], 235.0); kr = np.minimum(1, np.minimum(np.minimum.outer(np.arange(256), np.arange(512)[::1]), np.minimum.outer(np.arange(256)[::-1], np.arange(512)[::-1])) / 14.0); lum = c.mean(2); al = al[..., 0] * kr
        a.paste(Image.fromarray(np.uint8(np.stack([lum, lum, lum, al * 255], 2).clip(0, 255))), ((i % 2) * 512, (i // 2) * 256))
    a.save(sys.argv[3], 'WEBP', quality=72, alpha_quality=75, method=6); print(os.path.getsize(sys.argv[3]) // 1024, 'kB'); sys.exit()
K = int(KT); nah = np.random.default_rng(20 + K); bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; r = s.render
r.engine = 'CYCLES'; s.cycles.samples = 48; s.cycles.use_denoising = True; s.cycles.volume_bounces = 5; s.cycles.max_bounces = 6; r.film_transparent = True; s.view_settings.view_transform = 'Standard'; r.image_settings.color_mode = 'RGBA'; r.resolution_x, r.resolution_y = 512, 256
w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0.75, 0.86, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 0.62
sl = bpy.data.lights.new('s', 'SUN'); sl.energy = 5.5; sl.angle = 0.05; o = bpy.data.objects.new('s', sl); o.rotation_euler = (0.75, 0.5, 0); s.collection.objects.link(o)
bpy.ops.mesh.primitive_cube_add(size=1); k = bpy.context.object; k.scale = (4, 1.7, 2); m = bpy.data.materials.new('m'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); g = N.new('ShaderNodeNewGeometry'); out = N.new('ShaderNodeOutputMaterial'); pv = N.new('ShaderNodeVolumePrincipled'); pv.inputs['Anisotropy'].default_value = 0.35; pv.inputs['Color'].default_value = (1, 1, 1, 1); L.new(pv.outputs[0], out.inputs['Volume'])
def mat(op, a, b): n = N.new('ShaderNodeMath'); n.operation = op; [L.new(q, n.inputs[i]) if hasattr(q, 'links') else setattr(n.inputs[i], 'default_value', q) for i, q in enumerate((a, b))]; return n.outputs[0]
nej = None; n = 9 + K
for i in range(n):
    x = (i / (n - 1) - 0.5) * (2.5 + 0.12 * K) + nah.normal(0, 0.12); v = (1 - (abs(x) / 1.6) ** 1.7); R = 0.26 + 0.30 * max(0, v) * nah.uniform(0.7, 1.1); c = (x, nah.uniform(-0.2, 0.2), -0.45 + R * 0.75 + max(0, v) * nah.uniform(0, 0.42))
    d = N.new('ShaderNodeVectorMath'); d.operation = 'DISTANCE'; L.new(g.outputs['Position'], d.inputs[0]); d.inputs[1].default_value = c; q = mat('SUBTRACT', 1.0, mat('DIVIDE', d.outputs['Value'], R)); nej = q if nej is None else mat('SMOOTH_MAX', nej, q)
def sum_(mer, sila): t = N.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = mer; t.inputs['Detail'].default_value = 5; t.inputs['Roughness'].default_value = 0.6; L.new(g.outputs['Position'], t.inputs['Vector']); return mat('MULTIPLY', mat('SUBTRACT', t.outputs[0], 0.5), sila)
f = mat('ADD', mat('ADD', nej, sum_(2.6, 1.5)), sum_(7, 0.6)); z = N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Position'], z.inputs[0]); f = mat('SUBTRACT', f, mat('MULTIPLY', mat('MAXIMUM', mat('SUBTRACT', -0.42, z.outputs[2]), 0.0), 4.0)); mr = N.new('ShaderNodeMapRange'); L.new(f, mr.inputs[0]); mr.inputs[1].default_value = 0.02; mr.inputs[2].default_value = 0.32; mr.inputs[4].default_value = 22; L.new(mr.outputs[0], pv.inputs['Density']); k.data.materials.append(m)
c = bpy.data.cameras.new('k'); c.type = 'ORTHO'; c.ortho_scale = 4; o = bpy.data.objects.new('k', c); o.location = (0, -10, 0); o.rotation_euler = (1.5708, 0, 0); s.collection.objects.link(o); s.camera = o; r.filepath = f'{VEN}/mrak{K}.png'; bpy.ops.render.render(write_still=True); print('mrak', K, 'hotovo')

# Stromy, tráva a květiny z Blenderu. Vyrobí obrázek s trsy listů (listi.webp) a modely stromů (stromy.json → zabalí je modely.py).
# Spuštění: python stromy.py VÝSTUPNÍ_SLOŽKA [jen obrázky trsů: 'trsy' | jen fotky celých stromů: 'dalky']
# Obrázek má 8 polí po 512 bodech: 0 lípa, 1 bříza, 2 smrk, 3 tráva a kytky | 4–6 celé stromy do dálky, 7 muškáty, keř a padající listy
import bpy, json, math, os, sys
import numpy as np
from PIL import Image
VEN, KTERE = sys.argv[1], sys.argv[2:]; nah = np.random.default_rng(11); B = 512
lin = lambda h: tuple((int(h[i:i + 2], 16) / 255) ** 2.2 for i in (1, 3, 5))
def otoc(v, osa, u):
    osa = np.asarray(osa, float) / np.linalg.norm(osa); c, s = math.cos(u), math.sin(u); return v * c + np.cross(osa, v) * s + np.outer(v @ osa, osa) * (1 - c)

class Sit:
    def __init__(s): s.v, s.f, s.c, s.n = [], [], [], 0
    def dej(s, body, plochy, barva): body = np.asarray(body, float); s.v.append(body); s.f.extend([tuple(q + s.n for q in p) for p in plochy]); s.c.append(np.broadcast_to(np.asarray(barva, float), (len(body), 3))); s.n += len(body)
    # list: špičatý ovál lehce přeložený podél žilky; roste z bodu p směrem d, líc míří k n
    def list_(s, p, d, n, delka, sirka, barva, zub=0.0, preh=0.25):
        d = np.asarray(d, float); d = d / np.linalg.norm(d); b = np.cross(n, d); b = b / np.linalg.norm(b); n = np.cross(d, b); t = np.linspace(0, 1, 7); w = np.sin(math.pi * t ** 0.75) ** 0.8 * sirka * (1 + zub * nah.uniform(-1, 1, 7)); osa = np.array([p + d * delka * q - n * delka * preh * q * q for q in t])
        L, R = osa + b * w[:, None] + n * w[:, None] * 0.35, osa - b * w[:, None] + n * w[:, None] * 0.35; f = [(i, i + 1, 8 + i, 7 + i) for i in range(6)]; f = [(q[0], q[1], q[2], q[3]) for q in f] + [(14 + i, 15 + i, i + 1, i) for i in range(6)]
        s.dej(np.concatenate([osa, L, R]), f, np.asarray(barva) * nah.uniform(0.86, 1.12))
    def vetev(s, body, r0, r1, barva, n=5):
        body = np.asarray(body, float); m = len(body); k = []
        for i, p in enumerate(body):
            d = body[min(i + 1, m - 1)] - body[max(i - 1, 0)]; d = d / np.linalg.norm(d); a = np.cross(d, [0.3, 0.9, 0.2]); a /= np.linalg.norm(a); b = np.cross(d, a); r = r0 + (r1 - r0) * i / (m - 1); k += [p + (a * math.cos(q) + b * math.sin(q)) * r for q in np.arange(n) * 2 * math.pi / n]
        s.dej(k, [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(m - 1) for j in range(n)], barva)

def scena(obraz=None):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; r = s.render; r.engine = 'CYCLES'; s.cycles.samples = 40; s.cycles.use_denoising = True; s.cycles.transparent_max_bounces = 24; s.cycles.max_bounces = 5; r.film_transparent = True; s.view_settings.view_transform = 'Standard'; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[1].default_value = 1.1
    sl = bpy.data.lights.new('s', 'SUN'); sl.energy = 1.5; sl.angle = 1.2; o = bpy.data.objects.new('s', sl); o.rotation_euler = (0.55, 0.25, 0); s.collection.objects.link(o); return s
def pridej(s, sit, pruhl=0.45):
    me = bpy.data.meshes.new('m'); me.from_pydata(np.concatenate(sit.v).tolist(), [], sit.f); a = me.color_attributes.new('barva', 'FLOAT_COLOR', 'POINT'); c = np.concatenate(sit.c); a.data.foreach_set('color', np.concatenate([c, np.ones((len(c), 1))], 1).ravel().astype(np.float32)); me.shade_smooth()
    m = bpy.data.materials.new('m'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); at = N.new('ShaderNodeAttribute'); at.attribute_name = 'barva'; d, t, x, v = N.new('ShaderNodeBsdfDiffuse'), N.new('ShaderNodeBsdfTranslucent'), N.new('ShaderNodeMixShader'), N.new('ShaderNodeOutputMaterial'); x.inputs[0].default_value = pruhl
    for q in (d, t): L.new(at.outputs['Color'], q.inputs[0])
    L.new(d.outputs[0], x.inputs[1]); L.new(t.outputs[0], x.inputs[2]); L.new(x.outputs[0], v.inputs[0]); me.materials.append(m); o = bpy.data.objects.new('m', me); s.collection.objects.link(o); return o
def kamera(s, stred, smer, sirka, w, h):
    from mathutils import Vector
    k = bpy.data.cameras.new('k'); k.type = 'ORTHO'; k.ortho_scale = sirka; k.clip_end = 100; o = bpy.data.objects.new('k', k); o.location = Vector(stred) - Vector(smer) * 20; o.rotation_euler = Vector(smer).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o); s.camera = o; s.render.resolution_x, s.render.resolution_y = w * 2, h * 2
def vyfot(s, jmeno, w, h): s.render.filepath = f'{VEN}/{jmeno}.png'; bpy.ops.render.render(write_still=True); Image.open(s.render.filepath).resize((w, h), Image.LANCZOS).save(s.render.filepath); print(jmeno, 'hotovo')

# ------------------------------------------------- trsy (kamera kouká shora dolů na plochu 1 × 1)
Z = np.array([0, 0, 1.0])
def trs(jmeno):
    s, t = scena(), Sit()
    if jmeno == 'lipa':
        for u in np.arange(5) * 1.2566 + 0.3: t.vetev([[0, 0, -0.05], [math.cos(u) * 0.2, math.sin(u) * 0.2, -0.02], [math.cos(u + 0.2) * 0.37, math.sin(u + 0.2) * 0.37, -0.06]], 0.011, 0.004, lin('#6a5137'))
        for i in range(105):
            r = 0.40 * math.sqrt((i + 0.5) / 105); u = i * 2.39996 + nah.normal(0, 0.2); p = np.array([math.cos(u) * r, math.sin(u) * r, 0.08 - r * 0.35 + nah.uniform(-0.05, 0.06)]); v = u + nah.normal(0, 0.7); n = Z + nah.normal(0, 0.38, 3); de = nah.uniform(0.10, 0.155)
            if math.hypot(*(p[:2] + np.array([math.cos(v), math.sin(v)]) * de)) > 0.488: de *= 0.62
            t.list_(p, [math.cos(v), math.sin(v), nah.uniform(-0.5, 0.1)], n, de, de * 0.42, lin(nah.choice(['#7fb04e', '#6fa246', '#8dbb58', '#5f9340', '#a0c463'])), 0.06)
    if jmeno == 'briza':
        for x in np.linspace(-0.33, 0.33, 7):      # převislé proutky
            kon = -0.46 + nah.uniform(0, 0.14); b = [[x * 0.5, 0.47, 0], [x * 0.85, 0.2, 0.03], [x + nah.normal(0, 0.02), kon + 0.06, 0]]; t.vetev(b, 0.005, 0.002, lin('#5d4a3a'))
            for q in np.linspace(0.04, 1, 24):
                p = np.array(b[0]) * (1 - q) ** 2 + 2 * np.array(b[1]) * q * (1 - q) + np.array(b[2]) * q * q; a = (-1) ** int(q * 23) * nah.uniform(0.5, 1.3); de = nah.uniform(0.05, 0.078); t.list_(p + [0, 0, nah.uniform(-0.03, 0.03)], [math.sin(a), -math.cos(a), 0], Z + nah.normal(0, 0.45, 3), de, de * 0.36, lin(nah.choice(['#a7c65f', '#94b851', '#b8d06c', '#84aa49'])), 0.05)
    if jmeno == 'smrk':                             # větev míří doprava, kořen vlevo uprostřed
        def jehly(a, b, hust, d, r):
            a, b = np.array(a), np.array(b); D = b - a; L = np.linalg.norm(D); D = D / L
            for q in np.linspace(0, 1, int(hust * L)): u = nah.uniform(0, 2 * math.pi); bok = np.array([-D[1], D[0], 0]) * math.cos(u) + Z * math.sin(u) * 0.8; de = d * (1 - 0.35 * q) * nah.uniform(0.8, 1.15); t.list_(a + D * L * q, D * 0.75 + bok, Z + bok * 0.3, de, de * 0.075, lin(nah.choice(['#4d7d52', '#41704a', '#5b8b5b', '#386341'])), 0, 0.05)
        t.vetev([[-0.49, 0, 0], [0, 0.0, 0.01], [0.44, 0, 0]], 0.012, 0.004, lin('#6b4f3a')); jehly([-0.49, 0, 0], [0.45, 0, 0], 420, 0.055, 0)
        for q in np.linspace(0.02, 0.9, 15):
            for z in (-1, 1): de = (0.42 * (1 - q) + 0.08) * nah.uniform(0.85, 1.05); u = z * nah.uniform(0.72, 0.95); a = [-0.47 + 0.9 * q, 0, 0]; b = [a[0] + math.cos(u) * de, np.clip(math.sin(u) * de, -0.44, 0.44), nah.uniform(-0.05, 0.02)]; t.vetev([a, (np.array(a) + b) / 2, b], 0.005, 0.002, lin('#6b4f3a'), 3); jehly(a, b, 330, 0.05, 0)
    if jmeno == 'muskat':
        for _ in range(60): p = np.array([nah.uniform(-0.42, 0.42), nah.uniform(-0.40, 0.1), nah.uniform(-0.1, 0)]); u = nah.uniform(0, 6.3); t.list_(p, [math.cos(u), math.sin(u), 0], Z + nah.normal(0, 0.4, 3), 0.1, 0.055, lin(nah.choice(['#5f9a45', '#4f8a3d', '#74ab52'])))
        for x, y in [(-0.33, 0.12), (-0.12, 0.28), (0.12, 0.17), (0.33, 0.24), (0.0, -0.02), (-0.26, -0.12), (0.27, -0.06)]:
            for _ in range(15): u = nah.uniform(0, 6.3); r = 0.085 * math.sqrt(nah.random()); q = nah.uniform(0, 6.3); t.list_([x + math.cos(u) * r, y + math.sin(u) * r, 0.12 - r], [math.cos(q), math.sin(q), 0.1], Z + nah.normal(0, 0.4, 3), 0.055, 0.03, lin(nah.choice(['#e0405a', '#d02c48', '#ee6a7c'])))
    if jmeno == 'ker':
        for i in range(90): r = 0.42 * math.sqrt((i + 0.5) / 90); u = i * 2.39996; p = np.array([math.cos(u) * r, math.sin(u) * r, 0.05 - r * 0.3 + nah.uniform(-0.04, 0.05)]); v = u + nah.normal(0, 0.8); t.list_(p, [math.cos(v), math.sin(v), 0], Z + nah.normal(0, 0.45, 3), 0.085, 0.032, lin(nah.choice(['#5f8f45', '#4f7f3c', '#6f9f50', '#416e34'])))
    if jmeno == 'listky':                           # osm samostatných listů pro padání
        for i, h in enumerate(['#8dbb58', '#d9b23c', '#e39a35', '#cf6a2c', '#b8c84f', '#e6c65a', '#b5512a', '#94b851']): x, y = (i % 4) * 0.25 - 0.375, 0.125 - (i // 4) * 0.25; t.list_([x, y - 0.1, 0], [0.12 * (-1) ** i, 1, 0], Z, 0.2, 0.075, lin(h), 0.05, 0.1)
    pridej(s, t); w, h, m = {'listky': (512, 256, 1)}.get(jmeno, (256, 256, 1) if jmeno in ('muskat', 'ker') else (B, B, 1)); kamera(s, (0, 0, 0), (0, 0, -1), m, w, h); vyfot(s, jmeno, w, h)
def travy(jmeno):                                   # pohled ze strany, x doprava, z nahoru
    s, t = scena(), Sit(); siroky = jmeno == 'trava'
    for _ in range(120 if siroky else 34):
        x = nah.normal(0, 0.30 if siroky else 0.15); x = max(-0.8, min(0.8, x)) if siroky else max(-0.3, min(0.3, x)); v = nah.uniform(0.35, 0.9) * (1 - 0.35 * abs(x)) * (1 if siroky else 0.62); od = nah.normal(0, 0.16) + x * 0.35; b0 = np.array([x, nah.uniform(-0.1, 0.1), -0.02])
        t.list_(b0, [od, nah.normal(0, 0.1), 1], [nah.normal(0, 0.4), -1, 0.2], min(v, 0.96), 0.012 + 0.006 * nah.random(), lin(nah.choice(['#8fb85c', '#7da64e', '#a4c76e', '#6b9444'])), 0, 0.12)
    if not siroky:
        for _ in range(9 if jmeno == 'kopretiny' else 11):
            x, v = nah.uniform(-0.36, 0.36), nah.uniform(0.5, 0.9); t.vetev([[x * 0.6, 0, 0], [x * 0.8, 0, v * 0.5], [x, -0.05, v]], 0.006, 0.005, lin('#6f9a48'), 4); st = np.array([x, -0.08, v]); n = np.array([nah.normal(0, 0.3), -1, 0.7]); n /= np.linalg.norm(n); a = np.cross(n, [1, 0, 0.1]); a /= np.linalg.norm(a); b = np.cross(n, a); kv = jmeno == 'kopretiny'
            h = '#fbfaf4' if kv else nah.choice(['#e8483c', '#f2c230', '#8a63c8', '#f07fa6'])
            for q in np.arange(9 if kv else 6) * 2 * math.pi / (9 if kv else 6): t.list_(st, a * math.cos(q) + b * math.sin(q), n, 0.07 if kv else 0.062, 0.017 if kv else 0.03, lin(h), 0, -0.1)
            t.vetev([st - n * 0.004, st + n * 0.012], 0.022, 0.016, lin('#f0b52c'), 8); t.dej([st + n * 0.0121 + (a * math.cos(q) + b * math.sin(q)) * 0.016 for q in np.arange(8) * math.pi / 4], [tuple(range(8))], lin('#f0b52c'))
    pridej(s, t, 0.5); w = B if siroky else B // 2; kamera(s, (0, 0, 0.485), (0, 1, 0), 2 if siroky else 1, w, B // 2); vyfot(s, jmeno, w, B // 2)

# ------------------------------------------------- stromy vysoké 1 (z nahoru); karta = čtverec s obrázkem trsu
POLE = {'lipa': 0, 'briza': 1, 'smrk': 2}
class Strom:
    def __init__(s): s.v, s.n, s.uv, s.c, s.f = [], [], [], [], []
    def kmen(s, body, r0, r1, n, tmav=1.0):         # r = 0 v barvě znamená kůru, uv jsou metry po kůře
        body = np.asarray(body, float); z0 = len(s.v); d0 = 0
        for i, p in enumerate(body):
            d = body[min(i + 1, len(body) - 1)] - body[max(i - 1, 0)]; d /= np.linalg.norm(d); a = np.cross(d, [0, 1, 0.01]); a /= np.linalg.norm(a); b = np.cross(d, a); q = i / (len(body) - 1); r = r0 + (r1 - r0) * q ** 0.8; r = r * (1.45 if i == 0 and r0 > 0.015 else 1); d0 += np.linalg.norm(p - body[max(i - 1, 0)])
            for j in range(n + 1): u = j * 2 * math.pi / n; o = a * math.cos(u) + b * math.sin(u); s.v.append(p + o * r); s.n.append(o); s.uv.append([j / n, d0]); s.c.append([0, tmav, 0])
        for i in range(len(body) - 1):
            for j in range(n): a = z0 + i * (n + 1) + j; s.f += [(a, a + n + 2, a + 1), (a, a + n + 1, a + n + 2)]
    def karta(s, stred, x, y, pole, norm, stin, chvej=(1, 1, 1, 1)):      # stin = jak je uvnitř koruny tma, chvej = který roh se hýbe
        z0 = len(s.v); X, Y = pole % 4, pole // 4
        for (a, b), k in zip(((-1, -1), (1, -1), (1, 1), (-1, 1)), chvej): s.v.append(stred + x * a + y * b); s.n.append(norm(s.v[-1])); s.uv.append([(X + 0.5 + a * 0.492) / 4, (Y + 0.5 - b * 0.492) / 2]); s.c.append([1, stin, k])
        s.f += [(z0, z0 + 1, z0 + 2), (z0, z0 + 2, z0 + 3)]
def jed(v): v = np.asarray(v, float); return v / np.linalg.norm(v)

def lipa():
    t = Strom(); st = np.array([0, 0, 0.635]); R = np.array([0.27, 0.27, 0.315]); norm = lambda p: jed((p - st) / R + [0, 0, 0.35])
    t.kmen([[0, 0, -0.02], [0.004, 0.003, 0.05], [0.008, -0.004, 0.2], [-0.004, 0.006, 0.42], [0.006, 0, 0.72]], 0.021, 0.006, 7)
    for i in range(9): u = i * 2.4 + 0.4; h = 0.27 + 0.045 * i; d = 0.19 - 0.009 * i; a = np.array([0, 0, h]); t.kmen([a, a + [math.cos(u) * d * 0.55, math.sin(u) * d * 0.55, 0.06], a + [math.cos(u) * d, math.sin(u) * d, 0.17]], 0.0085, 0.003, 4, 0.8)
    for i in range(96):
        z = 1 - 2 * (i + 0.5) / 96; u = i * 2.39996 + nah.normal(0, 0.25); r = nah.uniform(0.58, 0.86) if i % 4 else nah.uniform(0.15, 0.5); s = np.array([math.cos(u) * math.sqrt(1 - z * z), math.sin(u) * math.sqrt(1 - z * z), z]); hrb = 1 + 0.13 * math.sin(u * 3 + z * 4) + 0.08 * math.sin(u * 5 - z * 7); p = st + s * R * r * hrb; p[2] = max(p[2], 0.37)
        n = jed(s * [1, 1, 0.35] + nah.normal(0, 0.55, 3)); x = jed(np.cross(n, nah.normal(0, 1, 3))); y = np.cross(n, x); v = nah.uniform(0.085, 0.118); t.karta(p, x * v, y * v, 0, norm, min(1, 0.42 + 0.62 * max(0, r * hrb) ** 1.6 + 0.12 * z))
    return t
def briza():
    t = Strom(); st = np.array([0, 0, 0.62]); R = np.array([0.16, 0.16, 0.36]); norm = lambda p: jed((p - st) / R + [0, 0, 0.3])
    t.kmen([[0, 0, -0.02], [0.004, 0, 0.06], [-0.006, 0.005, 0.3], [0.006, -0.004, 0.6], [0, 0.004, 0.90]], 0.0145, 0.003, 6)
    for i in range(12): u = i * 2.4; h = 0.26 + 0.046 * i; d = 0.13 * (1.05 - i / 16); a = np.array([0, 0, h]); t.kmen([a, a + [math.cos(u) * d * 0.6, math.sin(u) * d * 0.6, 0.075], a + [math.cos(u) * d, math.sin(u) * d, 0.10]], 0.005, 0.0018, 3, 0.75)
    for i in range(80):
        q = (i + 0.5) / 80; h = 0.29 + 0.605 * q; r = 0.155 * math.sin(math.pi * min(1, 0.22 + 0.8 * q)) ** 0.7 * nah.uniform(0.35, 0.98); u = i * 2.39996 + nah.normal(0, 0.3); p = np.array([math.cos(u) * r, math.sin(u) * r, h]); ven = np.array([math.cos(u), math.sin(u), 0]); bok = np.array([-math.sin(u), math.cos(u), 0]); a = nah.normal(0, 0.7); x = jed(bok * math.cos(a) + ven * math.sin(a)); y = jed(Z * 1 + ven * -0.25 + nah.normal(0, 0.12, 3)); v = nah.uniform(0.07, 0.095); t.karta(p, x * v * 0.85, y * v * 1.15, 1, norm, min(1, 0.55 + 3.0 * r), (1, 1, 0.2, 0.2))
    return t
def smrk():
    t = Strom(); t.kmen([[0, 0, -0.02], [0, 0, 0.3], [0, 0, 0.97]], 0.017, 0.002, 6, 0.8)
    for i in range(92):
        q = (i + 0.5) / 92; h = 0.09 + 0.86 * q ** 0.95; d = (0.21 * (1 - q) ** 0.8 + 0.03) * nah.uniform(0.86, 1.1); u = i * 2.39996; ven = np.array([math.cos(u), math.sin(u), -0.42 + 0.55 * q]); ven = jed(ven); bok = np.array([-math.sin(u), math.cos(u), 0]); bok = jed(bok + [0, 0, nah.uniform(-0.75, 0.75)]); norm = lambda p: jed([p[0] * 3.2, p[1] * 3.2, 0.75]); z = np.array([0, 0, h]) + ven * d * 0.98
        z0 = len(t.v); t.karta(z, ven * d, bok * d * 0.74, 2, norm, 1, (0, 1, 1, 0)); 
        for k in (0, 3): t.c[z0 + k][1] = 0.4
    for u in (0, math.pi / 2): x = np.array([math.cos(u), math.sin(u), 0]); t.karta(np.array([0, 0, 0.93]), Z * 0.085, x * 0.05, 2, lambda p: jed([p[0], p[1], 0.03]), 0.95, (0, 1, 1, 0))
    return t
STROMY = {'lipa': lipa, 'briza': briza, 'smrk': smrk}

CIL = {'lipa': 158, 'briza': 172, 'smrk': 116, 'trava': 158, 'kopretiny': 165, 'kvetiny': 165, 'muskat': 165, 'ker': 140, 'listky': 185, 'dal-lipa': 122, 'dal-briza': 142, 'dal-smrk': 92}
TON = {'smrk': (1.12, 1.0, 0.78), 'lipa': (1.0, 0.96, 0.9)}
def slozeny():      # složí trsy do velkého obrázku
    a = Image.new('RGBA', (B * 4, B * 2)); kam = {'lipa': (0, 0), 'briza': (B, 0), 'smrk': (2 * B, 0), 'trava': (3 * B, 0), 'kopretiny': (3 * B, B // 2), 'kvetiny': (3 * B + B // 2, B // 2), 'dal-lipa': (0, B), 'dal-briza': (B, B), 'dal-smrk': (2 * B, B), 'muskat': (3 * B, B), 'ker': (3 * B + B // 2, B), 'listky': (3 * B, B + B // 2)}
    for j, p in kam.items():
        if not os.path.exists(f'{VEN}/{j}.png'): continue
        # Zesvětlí každý obrázek na jeho cílový jas a pod průhledná místa roztáhne barvu listů, ať okraje v dálce netmavnou
        q = np.asarray(Image.open(f'{VEN}/{j}.png')).astype(float); m = q[..., 3] > 128; q[..., :3] = 255 * np.clip(q[..., :3] / 255 * (CIL.get(j, 150) / q[..., :3].max(2)[m].mean()), 0, 1) ** 0.92; q[~m, 3] *= 0.9
        c, w = q[..., :3] * m[..., None], m.astype(float)
        for _ in range(7):
            c2, w2 = (np.asarray(Image.fromarray(np.uint8(np.clip(z, 0, 255))).resize((max(1, z.shape[1] // 2), max(1, z.shape[0] // 2)), Image.BOX)).astype(float) for z in (c, w * 255)); c2 = np.asarray(Image.fromarray(np.uint8(c2)).resize((q.shape[1], q.shape[0]), Image.BILINEAR)).astype(float); w2 = np.asarray(Image.fromarray(np.uint8(w2)).resize((q.shape[1], q.shape[0]), Image.BILINEAR)).astype(float) / 255
            k = w < 0.05; c[k], w[k] = c2[k], w2[k]; k = (w < 0.98) & (w > 0.05) & ~m; c[k] = c[k] / w[k][:, None]; w[k] = 1
        c[w < 0.05] = c[m].mean(0); q[~m, :3] = c[~m]; q[..., :3] *= TON.get(j.replace('dal-', ''), (1, 1, 1)); a.paste(Image.fromarray(np.uint8(np.clip(q, 0, 255))), p)
    return a
def dalka(jmeno, t):
    s = scena(); s.cycles.samples = 32; me = bpy.data.meshes.new('t'); me.from_pydata([list(q) for q in t.v], [], t.f); uv = me.uv_layers.new(); uv.data.foreach_set('uv', np.array([[t.uv[i][0], 1 - t.uv[i][1]] for f in t.f for i in f], np.float32).ravel()); c = np.array(t.c, float); at = me.color_attributes.new('barva', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.concatenate([c, np.ones((len(c), 1))], 1).ravel().astype(np.float32))
    im = bpy.data.images.load(f'{VEN}/_trsy.png'); im.alpha_mode = 'CHANNEL_PACKED'; m = bpy.data.materials.new('m'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); tx, at, se, di, tr, pr, m1, m2, o, mi, mu, al = [N.new('ShaderNode' + q) for q in ('TexImage', 'Attribute', 'SeparateColor', 'BsdfDiffuse', 'BsdfTranslucent', 'BsdfTransparent', 'MixShader', 'MixShader', 'OutputMaterial', 'MixRGB', 'MixRGB', 'Math')]
    tx.image = im; at.attribute_name = 'barva'; L.new(at.outputs['Color'], se.inputs[0]); mi.inputs[1].default_value = (*lin('#dcd8cc' if jmeno == 'briza' else '#7a6350'), 1); L.new(se.outputs[0], mi.inputs[0]); L.new(tx.outputs[0], mi.inputs[2]); mu.blend_type = 'MULTIPLY'; mu.inputs[0].default_value = 1; L.new(mi.outputs[0], mu.inputs[1]); L.new(se.outputs[1], mu.inputs[2])
    L.new(mu.outputs[0], di.inputs[0]); L.new(mu.outputs[0], tr.inputs[0]); m1.inputs[0].default_value = 0.3; L.new(di.outputs[0], m1.inputs[1]); L.new(tr.outputs[0], m1.inputs[2]); al.operation = 'SUBTRACT'; al.inputs[0].default_value = 1; al2 = N.new('ShaderNodeMath'); al2.operation = 'MULTIPLY'; inv = N.new('ShaderNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1; L.new(tx.outputs[1], inv.inputs[1]); L.new(inv.outputs[0], al2.inputs[0]); L.new(se.outputs[0], al2.inputs[1]); L.new(al2.outputs[0], m2.inputs[0]); L.new(m1.outputs[0], m2.inputs[1]); L.new(pr.outputs[0], m2.inputs[2]); L.new(m2.outputs[0], o.inputs[0]); me.materials.append(m); ob = bpy.data.objects.new('t', me); s.collection.objects.link(ob)
    kamera(s, (0, 0, 0.5), (0, 1, 0), 1.02, B, B); vyfot(s, f'dal-{jmeno}', B, B)

if not KTERE or 'trsy' in KTERE[0]:
    jm = KTERE[1:] or ['lipa', 'briza', 'smrk', 'muskat', 'ker', 'listky', 'trava', 'kopretiny', 'kvetiny']
    for j in jm: (travy if j in ('trava', 'kopretiny', 'kvetiny') else trs)(j)
if not KTERE or 'dalky' in KTERE[0]:
    slozeny().save(f'{VEN}/_trsy.png'); mod = {j: f() for j, f in STROMY.items()}
    for j, t in mod.items(): dalka(j, t); print(j, len(t.f), 'trojúhelníků')
    json.dump({j: {'v': np.round(np.array(t.v), 5).tolist(), 'n': np.round(np.array(t.n), 3).tolist(), 'uv': np.round(np.array(t.uv), 5).tolist(), 'c': np.round(np.array(t.c), 3).tolist(), 'f': [[int(q) for q in f] for f in t.f]} for j, t in mod.items()}, open(f'{VEN}/stromy.json', 'w')); slozeny().save(f'{VEN}/listi.png'); slozeny().save(f'{VEN}/listi.webp', 'WEBP', quality=78, method=6, alpha_quality=70, exact=True)

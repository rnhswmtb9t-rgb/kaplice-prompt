# Povrchy z Blenderu: dlažba, kostky, tašky, omítka, asfalt, tráva, kůra a žula se vymodelují a „vypečou“ do čtvercových
# obrázků, které na sebe navazují bez švů. Spuštění: python povrchy.py VÝSTUP [jména…]   (potřebuje pip install bpy pillow)
# Každý obrázek má tři kanály: červený = světlost (128 = beze změny), zelený a modrý = kam se povrch naklání.
import bpy, math, os, sys
import numpy as np
from PIL import Image

VEN, KTERE, PX = sys.argv[1], sys.argv[2:], 512
nah = np.random.default_rng(7)

def sum_(n, vlny, sila=1.0, zrno=0, pomer=(1, 1)):
    """Šum, který na okrajích navazuje. vlny = kolik vln se vejde do obrázku."""
    g = np.random.default_rng(zrno + vlny); f = np.zeros((n, n), complex); R = max(2, int(vlny * 1.6))
    ky, kx = np.meshgrid(np.arange(-R, R + 1), np.arange(-R, R + 1), indexing='ij'); k = np.hypot(kx * pomer[0], ky * pomer[1])
    a = np.exp(-((k - vlny) / (vlny * 0.45 + 0.4)) ** 2) * np.exp(2j * math.pi * g.random(k.shape)); f[ky % n, kx % n] = a
    h = np.fft.ifft2(f).real; return sila * h / (np.abs(h).max() + 1e-9)

class Tvar:
    """Sbírá kousky do jednoho modelu. Co přesahuje okraj, objeví se i na protější straně."""
    def __init__(s, sirka, vyska): s.S, s.V, s.v, s.f, s.c, s.n = sirka, vyska, [], [], [], 0
    def dej(s, body, plochy, barva, kde=(0, 0, 0), dosah=0.3):
        body = np.asarray(body, float) + np.asarray(kde, float); lo, hi = body[:, :2].min(0), body[:, :2].max(0); barva = np.broadcast_to(np.asarray(barva, float), (len(body),))
        for i in (-1, 0, 1):
            for j in (-1, 0, 1):
                d = np.array([i * s.S, j * s.V, 0.0]);
                if (hi + d[:2] < 0).any() or lo[0] + d[0] > s.S or lo[1] + d[1] > s.V: continue
                s.v.append(body + d); s.f.extend([tuple(q + s.n for q in p) for p in plochy]); s.c.append(barva); s.n += len(body)
    def pole(s, h, barva):
        n = h.shape[0]; m = n // 12; H = np.pad(h, ((m, m + 1), (m, m + 1)), 'wrap'); C = np.pad(barva, ((m, m + 1), (m, m + 1)), 'wrap'); N = n + 2 * m + 1; y, x = np.meshgrid((np.arange(N) - m) / n * s.V, (np.arange(N) - m) / n * s.S, indexing='ij')
        r, c = np.divmod(np.arange((N - 1) ** 2), N - 1); a = r * N + c + s.n
        s.v.append(np.stack([x.ravel(), y.ravel(), H.ravel()], 1)); s.c.append(C.ravel()); s.f.extend(zip(a, a + 1, a + N + 1, a + N)); s.n += N * N

def kamen(w, h, b=0.008, hl=0.05, kriv=0.0, naklon=0.0):
    """Kámen se zkosenými hranami, horní plocha ve výšce 0, trochu křivý."""
    r = lambda s: nah.uniform(-kriv, kriv, 2) if kriv else np.zeros(2)
    rohy = [np.array([sx * w / 2, sy * h / 2]) + r(0) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; ur = lambda k, z: [[*(p * k), z] for p in rohy]
    k = 1 - 2 * b / min(w, h); body = np.array(ur(1, -hl) + ur(1, -b * 1.1) + ur((1 + k) / 2, -b * 0.35) + ur(k, 0)); nx, ny = nah.uniform(-naklon, naklon, 2); body[4:, 2] += body[4:, 0] * nx + body[4:, 1] * ny
    f = [(12, 13, 14, 15)] + [(o + i, o + (i + 1) % 4, o + 4 + (i + 1) % 4, o + 4 + i) for o in (0, 4, 8) for i in range(4)]; return body, f

# ---------------------------------------------------------------- jednotlivé povrchy: vrací model, šířku, výšku a zrnitost
def dlazba():
    t = Tvar(2.4, 2.4); t.dej([[0, 0, -0.02], [2.4, 0, -0.02], [2.4, 2.4, -0.02], [0, 2.4, -0.02]], [(0, 1, 2, 3)], 0.62)
    for r in range(4):      # řady velkých žulových desek různé délky
        x = [0.15, 0.45, 0.0, 0.3][r]
        for w in [[0.9, 0.6, 0.9], [0.6, 1.2, 0.6], [1.2, 0.6, 0.6], [0.6, 0.9, 0.9]][r]: t.dej(*kamen(w - 0.012, 0.588, 0.007, 0.05, 0.001, 0.004), 1 + nah.uniform(-0.09, 0.09), (x + w / 2, (r + 0.5) * 0.6, nah.uniform(-0.003, 0.003))); x += w
    return t, 0.10
def kostky():
    n = 16; t = Tvar(1.2, 1.2); t.dej([[0, 0, -0.022], [1.2, 0, -0.022], [1.2, 1.2, -0.022], [0, 1.2, -0.022]], [(0, 1, 2, 3)], 0.5); d = 1.2 / n
    for r in range(n):
        for s in range(n):
            u = (s + (r % 2) * 0.5) * d; oblouk = math.sin((s + 0.5) / n * math.pi * 2) * d * 0.55; tm = nah.random() < 0.09
            t.dej(*kamen(d * nah.uniform(0.84, 0.93), d * nah.uniform(0.84, 0.93), 0.013, 0.05, 0.004, 0.05), (0.72 if tm else 1) * (1 + nah.uniform(-0.12, 0.12)), (u + d / 2, (r + 0.5) * d + oblouk, nah.uniform(-0.006, 0.004)))
    return t, 0.10
def tasky():
    S, V, n, rad = 1.08, 0.96, 6, 6; t = Tvar(S, V); w, h = S / n, V / rad      # bobrovky: každá řada překrývá tu pod sebou
    for r in range(rad + 1, -2, -1):
        for s in range(n):
            x0 = (s + (r % 2) * 0.5) * w; b = w * 0.485; u = np.linspace(0, math.pi, 9); obl = [(-b * math.cos(a), -math.sin(a) * h * 0.42) for a in u]; dl = h * 1.9
            body = [[x, y, 0.016 + 0.004 * math.cos(x / b * 1.4)] for x, y in obl] + [[b, dl, -0.022], [-b, dl, -0.022]]; m = len(body); body += [[x, y, z - 0.014] for x, y, z in body]
            f = [tuple(range(m))] + [(i, m + i, m + (i + 1) % m, (i + 1) % m) for i in range(m)]
            t.dej(np.array(body) + [0, 0, nah.uniform(-0.002, 0.002)], f, 1 + nah.uniform(-0.16, 0.14), (x0 + w / 2, r * h + h * 0.42, 0)) if 0 <= r < rad else None
    return t, 0.09
def omitka():
    t = Tvar(2.4, 2.4); n = 384; h = sum_(n, 60, 0.0022, 1) + sum_(n, 28, 0.0016, 2) + sum_(n, 9, 0.003, 3); hr = np.maximum(0, sum_(n, 80, 1, 4)) ** 2 * 0.004
    t.pole(h + hr, 1 + sum_(n, 3, 0.035, 5) + sum_(n, 7, 0.03, 6) + sum_(n, 40, 0.03, 7)); return t, 0.05
def asfalt():
    t = Tvar(1.6, 1.6); n = 256; t.pole(sum_(n, 12, 0.002, 1) - 0.004, 0.82 + sum_(n, 5, 0.05, 2) + sum_(n, 60, 0.05, 3))
    for _ in range(7000):
        r = nah.uniform(0.006, 0.014); a = np.sort(nah.uniform(0, 2 * math.pi, 6)); o = [[r * math.cos(q), r * math.sin(q), 0] for q in a]; body = np.array([[x, y, -0.006] for x, y, _ in o] + [[x * 0.62, y * 0.62, r * 0.35] for x, y, _ in o])
        t.dej(body, [tuple(range(6, 12))] + [(i, (i + 1) % 6, 6 + (i + 1) % 6, 6 + i) for i in range(6)], 1.02 + nah.normal(0, 0.13), (*nah.uniform(0, 1.6, 2), nah.uniform(-0.004, 0)))
    return t, 0.04
def trava():
    t = Tvar(1.6, 1.6); n = 128; t.pole(sum_(n, 7, 0.008, 1) - 0.01, 0.55 + sum_(n, 14, 0.1, 2)); hust = sum_(256, 4, 1, 9)
    for _ in range(15000):
        x, y = nah.uniform(0, 1.6, 2); hu = hust[int(y / 1.6 * 256) % 256, int(x / 1.6 * 256) % 256]; d = nah.uniform(0.05, 0.12) * (1 + 0.3 * hu); u = nah.uniform(0, 2 * math.pi); s = nah.uniform(0.0022, 0.0042); c, q = math.cos(u), math.sin(u); v = nah.uniform(0.03, 0.075)
        body = [[-q * s + c * d * k, c * s + q * d * k, z] for k, z in ((0, 0), (0.45, v * 0.8))] + [[c * d, q * d, v]] + [[q * s + c * d * k, -c * s + q * d * k, z] for k, z in ((0.45, v * 0.8), (0, 0))]
        barva = 0.98 + nah.normal(0, 0.12) + 0.1 * hu; t.dej(body, [(0, 1, 3, 4), (1, 2, 3)], [barva * 0.68, barva, barva * 1.25, barva, barva * 0.68], (x, y, 0))
    return t, 0.03
def kura():
    t = Tvar(1.0, 1.0); n = 320; a = np.abs(sum_(n, 9, 1, 1, (1, 3.2))) ** 0.6 * 0.035 + np.abs(sum_(n, 20, 1, 2, (1, 2.6))) ** 0.7 * 0.014 + sum_(n, 60, 0.0015, 3); t.pole(a, 0.7 + a / a.max() * 0.5 + sum_(n, 5, 0.06, 4)); return t, 0.05
def zula():
    t = Tvar(1.6, 1.6); n = 384; s = sum_(n, 95, 1, 3) + sum_(n, 60, 0.7, 4); t.pole(sum_(n, 22, 0.0022, 1) + sum_(n, 70, 0.0016, 2), 1 + sum_(n, 4, 0.06, 5) + np.clip(s, -1, 1) * 0.16); return t, 0.05
POVRCHY = [omitka, tasky, dlazba, kostky, asfalt, trava, kura, zula]

# ---------------------------------------------------------------- pečení
def scena(t):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; me = bpy.data.meshes.new('m'); me.from_pydata(np.concatenate(t.v).tolist(), [], t.f); a = me.color_attributes.new('barva', 'FLOAT_COLOR', 'POINT'); c = np.concatenate(t.c)
    a.data.foreach_set('color', np.stack([c, c, c, np.ones_like(c)], 1).ravel().astype(np.float32)); o = bpy.data.objects.new('m', me); s.collection.objects.link(o)
    kam = bpy.data.cameras.new('k'); kam.type = 'ORTHO'; kam.ortho_scale = max(t.S, t.V); ko = bpy.data.objects.new('k', kam); ko.location = (t.S / 2, t.V / 2, 3); s.collection.objects.link(ko); s.camera = ko
    s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.use_denoising = False; s.render.resolution_x, s.render.resolution_y = PX * 2, round(PX * 2 * t.V / t.S); s.view_settings.view_transform = 'Raw'; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGB'; s.render.image_settings.color_depth = '16'; s.render.dither_intensity = 0
    m = bpy.data.materials.new('m'); m.use_nodes = True; me.materials.append(m); return s, m.node_tree
def vyfot(s, nt, druh, dosah, jmeno):
    nt.nodes.clear(); N, L = nt.nodes, nt.links; e = N.new('ShaderNodeEmission'); L.new(e.outputs[0], N.new('ShaderNodeOutputMaterial').inputs[0]); s.cycles.samples = 20 if druh == 'ao' else 8
    if druh == 'barva': a = N.new('ShaderNodeAttribute'); a.attribute_name = 'barva'; x = N.new('ShaderNodeVectorMath'); x.operation = 'SCALE'; x.inputs['Scale'].default_value = 0.5; L.new(a.outputs['Color'], x.inputs[0]); L.new(x.outputs[0], e.inputs[0])
    if druh == 'ao': a = N.new('ShaderNodeAmbientOcclusion'); a.inputs['Distance'].default_value = dosah; a.samples = 4; L.new(a.outputs['Color'], e.inputs[0])
    if druh == 'smer': g = N.new('ShaderNodeNewGeometry'); x = N.new('ShaderNodeVectorMath'); x.operation = 'MULTIPLY_ADD'; x.inputs[1].default_value = x.inputs[2].default_value = (0.5, 0.5, 0.5); L.new(g.outputs['Normal'], x.inputs[0]); L.new(x.outputs[0], e.inputs[0])
    s.render.filepath = jmeno; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(jmeno); im.colorspace_settings.name = 'Non-Color'; p = np.empty(im.size[0] * im.size[1] * 4, np.float32); im.pixels.foreach_get(p); p = p.reshape(im.size[1], im.size[0], 4)[::-1, :, :3]; bpy.data.images.remove(im); os.remove(jmeno); return p

for i, f in enumerate(POVRCHY):
    if KTERE and f.__name__ not in KTERE: continue
    t, dosah = f(); s, nt = scena(t); docas = f'{VEN}/_{f.__name__}.png'; barva, ao, smer = (vyfot(s, nt, d, dosah, docas) for d in ('barva', 'ao', 'smer'))
    jas = barva[:, :, 0] * 2 * (0.35 + 0.65 * ao[:, :, 0]); jas = jas / jas.mean(); n = smer * 2 - 1
    vysl = np.stack([jas * 0.5, n[:, :, 0] * 0.5 + 0.5, n[:, :, 1] * 0.5 + 0.5], 2); im = Image.fromarray((np.clip(vysl, 0, 1) * 255 + 0.5).astype(np.uint8)).resize((PX, PX), Image.LANCZOS); im.save(f'{VEN}/{i}-{f.__name__}.png'); print(f.__name__, 'hotovo', im.size)

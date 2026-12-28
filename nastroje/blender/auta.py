# Vymyšlená auta bez značek, vymodelovaná v Blenderu: karoserie se vyhladí, vyříznou se do ní podběhy a přidají světla, spáry a kola.
# Souřadnice jako ve hře: y nahoru, předek k −z, metry. Spuštění: python auta.py VÝSTUP.json [náhled.png]
# Barva bodu: čtvrté číslo 0.9 = lak (obarví hra), 0.8 = sklo, 0 = v noci svítí, 1 = obyčejný materiál.
import bpy, json, math, sys
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
P = lambda x, y, z: Vector((x, -z, y))
LAK, SKLO, CERNA, PLAST = (1, 1, 1, .9), (.085, .115, .14, .8), (.045, .048, .055, 1), (.12, .125, .135, 1)
CHROM, SVETLO, CERVENA, ORANZ, BILA, DISK, GUMA = (.72, .74, .75, .9), (1, .95, .82, 0), (.62, .05, .04, .9), (.9, .42, .08, .9), (.93, .93, .9, 1), (.62, .64, .66, .9), (.07, .072, .078, 1)
bpy.ops.wm.read_factory_settings(use_empty=True); MATY = {}
def mat(b):
    if b not in MATY: MATY[b] = bpy.data.materials.new(str(len(MATY))); MATY[b]['b'] = b
    return MATY[b]
def objekt(v, f, b, jmeno='o'):
    me = bpy.data.meshes.new(jmeno); me.from_pydata([P(*q) for q in v], [], f); barvy = b if isinstance(b, list) else [b] * len(f); druhy = list(dict.fromkeys(barvy)); [me.materials.append(mat(q)) for q in druhy]
    for p, q in zip(me.polygons, barvy): p.material_index = druhy.index(q); p.use_smooth = True
    o = bpy.data.objects.new(jmeno, me); bpy.context.scene.collection.objects.link(o); return o
def hotovo(o): bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear(); o.data = me; return o
def kvadr(s, v, h, x, y, z, b, zaobli=0, dilku=2, rx=0, ry=0):
    V = [(sx * s / 2, sy * v / 2, sz * h / 2) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]; R = Matrix.Rotation(ry, 3, 'Y') @ Matrix.Rotation(rx, 3, 'X'); V = [tuple(R @ Vector(q) + Vector((x, y, z))) for q in V]
    o = objekt(V, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], b)
    if zaobli: m = o.modifiers.new('b', 'BEVEL'); m.width = zaobli; m.segments = dilku; m.limit_method = 'NONE'; hotovo(o)
    return o
def tocene(profil, x, y, z, n, b):                       # otočí profil [(poloměr, x)] kolem osy x; b = barva pro každý proužek
    V, F, B = [], [], []
    for i in range(n): a = i / n * 2 * math.pi; V += [(x + dx, y + r * math.cos(a), z + r * math.sin(a)) for r, dx in profil]
    k = len(profil)
    for i in range(n):
        for j in range(k - 1): F.append((i * k + j, (i + 1) % n * k + j, (i + 1) % n * k + j + 1, i * k + j + 1)); B.append(b[j])
    return objekt(V, F, B)
def srovnej(o):                                          # stěny ven
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT'); o.select_set(False); return o
# stanice = (z, polovina šířky, spodek, pas, vršek uprostřed, polovina šířky vršku); skla = čísla úseků mezi stanicemi
def karoserie(st, bok, celni, zadni, uroven, podbehy, r):
    V, F, B = [], [], []; K = 8
    for z, w, yb, ys, top, wt in st:
        kab = top > ys + .25; pul = [(0, yb), (w * .82, yb), (w * .975, yb + .1), (w, yb + (ys - yb) * .55), (w * .965, ys), (wt, top - (.045 if kab else .015)), (wt * .55, top - .004), (0, top)]
        V += [(x, y, z) for x, y in pul] + [(-x, y, z) for x, y in pul[1:-1][::-1]]
    n = 2 * K - 2; cislo = lambda i, j: i * n + j % n
    for i in range(len(st) - 1):
        for j in range(n):
            k = j if j < K - 1 else n - 1 - j; F.append((cislo(i, j), cislo(i, j + 1), cislo(i + 1, j + 1), cislo(i + 1, j)))
            B.append(CERNA if k == 0 else PLAST if k == 1 else SKLO if (k == 4 and i in bok) or (k in (5, 6) and i in (celni + zadni)) else LAK)
    F += [tuple(range(n)), tuple(cislo(len(st) - 1, j) for j in range(n))[::-1]]; B += [LAK, LAK]; o = srovnej(objekt(V, F, B, 'k'))
    if uroven: m = o.modifiers.new('s', 'SUBSURF'); m.levels = uroven
    hotovo(o); me = o.data; vzor = (BVHTree.FromPolygons([q.co.copy() for q in me.vertices], [list(q.vertices) for q in me.polygons]), [q.normal.copy() for q in me.vertices], [q.co.copy() for q in me.vertices], [list(q.vertices) for q in me.polygons])
    for z in podbehy:
        for s in (-1, 1):
            c = srovnej(tocene([(0, s * .38), (r * 1.17, s * .38), (r * 1.17, s * 1.3), (0, s * 1.3)], 0, r * 1.03, z, 14 if uroven else 10, [CERNA] * 3)); c.hide_render = True; m = o.modifiers.new('p', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.object = c; m.solver = 'EXACT'
    hotovo(o); [bpy.data.objects.remove(c) for c in list(bpy.data.objects) if c.hide_render]; VZORY[o.name] = vzor; return o
VZORY = {}
def hladce(vzor, w):                                    # natočení plochy podle karoserie před vyříznutím podběhů, aby kolem nich nebyly boule
    _, _, i, d = vzor[0].find_nearest(w); s = Vector()
    for j in vzor[3][i]: s += vzor[1][j] / (.004 + (vzor[2][j] - w).length) ** 2
    return s.normalized() if d < .02 else None
def spara(strom, z, y0, y1, w=.011, k=6):               # tenká tmavá čára přesně po boku auta
    ven = []
    for s in (-1, 1):
        V = []
        for i in range(k + 1):
            y = y0 + (y1 - y0) * i / k; h = strom.ray_cast(P(s * 3, y, z), P(-s, 0, 0)); x = h[0].x if h[0] else s * .8; V += [(x + s * .004, y, z - w / 2), (x + s * .004, y, z + w / 2)]
        ven.append(objekt(V, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(k)], CERNA))
    return ven
def kolo(x, z, r, sirka, n, paprsku):
    s = 1 if x > 0 else -1; w = sirka / 2; prof = [(r * .6, -w), (r * .93, -w), (r, -w * .6), (r, w * .6), (r * .93, w), (r * .66, w * 1.02), (r * .62, w * .7), (r * .2, w * .5), (r * .15, w * .85), (0, w * .85)]
    k = [tocene([(a, b * s) for a, b in prof], x, r, z, n, [GUMA, GUMA, GUMA, GUMA, GUMA, DISK, PLAST, DISK, DISK])]
    for i in range(paprsku): a = i / paprsku * 2 * math.pi; q = kvadr(.035, r * .5, r * .17, 0, 0, 0, DISK); q.data.transform(Matrix.Translation(P(x + s * w * .8, r, z)) @ Matrix.Rotation(a, 4, 'X') @ Matrix.Translation(P(0, r * .4, 0))); k.append(q)
    return k
TYPY = {
  'hatch': dict(r=.32, napravy=(-1.22, 1.22), bok=(5, 6, 8), celni=(4,), zadni=(10,), spary=(-.62, .37, 1.0), pas=.88, x=.8, st=[(-1.94, .60, .33, .54, .58, .48), (-1.90, .73, .26, .62, .67, .60), (-1.72, .80, .20, .70, .775, .66), (-1.22, .83, .19, .79, .86, .68), (-.88, .845, .19, .85, .925, .69), (-.32, .85, .19, .885, 1.385, .575), (-.16, .85, .19, .885, 1.43, .588), (.36, .85, .19, .89, 1.46, .595), (.41, .85, .19, .89, 1.46, .595), (1.10, .845, .19, .90, 1.42, .577), (1.18, .84, .19, .905, 1.395, .57), (1.64, .82, .20, .90, 1.0, .62), (1.84, .79, .23, .82, .89, .62), (1.92, .70, .31, .70, .74, .56)]),
  'kombi': dict(r=.33, napravy=(-1.32, 1.30), bok=(5, 6, 8, 10), celni=(4,), zadni=(12,), spary=(-.72, .22, .98), pas=.90, x=.82, st=[(-2.14, .62, .33, .54, .58, .50), (-2.09, .75, .26, .63, .68, .61), (-1.90, .82, .20, .71, .79, .67), (-1.35, .85, .19, .80, .87, .69), (-1.0, .86, .19, .86, .935, .70), (-.42, .865, .19, .90, 1.40, .585), (-.30, .865, .19, .90, 1.44, .595), (.23, .865, .19, .905, 1.475, .605), (.28, .865, .19, .905, 1.475, .605), (.97, .86, .19, .91, 1.465, .60), (1.02, .86, .19, .91, 1.46, .60), (1.70, .85, .19, .92, 1.41, .58), (1.80, .845, .19, .92, 1.385, .57), (2.05, .82, .20, .92, 1.02, .66), (2.13, .79, .24, .82, .88, .64), (2.17, .70, .32, .70, .74, .58)]),
  'suv': dict(r=.37, napravy=(-1.26, 1.26), bok=(5, 6, 8, 10), celni=(4,), zadni=(12,), spary=(-.68, .28, 1.0), pas=1.05, x=.86, st=[(-2.04, .66, .42, .74, .80, .54), (-1.99, .80, .33, .84, .92, .66), (-1.82, .87, .28, .92, 1.0, .72), (-1.30, .89, .27, .98, 1.06, .74), (-.98, .90, .27, 1.02, 1.11, .74), (-.44, .90, .27, 1.05, 1.60, .62), (-.32, .90, .27, 1.05, 1.64, .63), (.29, .90, .27, 1.055, 1.68, .64), (.34, .90, .27, 1.055, 1.68, .64), (.99, .895, .27, 1.065, 1.665, .635), (1.04, .895, .27, 1.07, 1.66, .63), (1.52, .885, .27, 1.09, 1.61, .61), (1.66, .88, .27, 1.09, 1.57, .60), (1.92, .86, .28, 1.08, 1.17, .68), (2.0, .82, .33, .96, 1.02, .66), (2.05, .72, .42, .84, .88, .60)]),
  'sedan': dict(r=.33, napravy=(-1.32, 1.30), bok=(5, 6, 8), celni=(4,), zadni=(10,), spary=(-.72, .24, .92), pas=.89, x=.82, st=[(-2.16, .62, .33, .54, .58, .50), (-2.11, .75, .26, .63, .68, .61), (-1.92, .82, .20, .71, .78, .67), (-1.35, .85, .19, .79, .86, .69), (-1.0, .86, .19, .85, .925, .70), (-.40, .865, .19, .885, 1.37, .575), (-.28, .865, .19, .885, 1.405, .585), (.23, .865, .19, .89, 1.435, .595), (.28, .865, .19, .89, 1.435, .595), (.94, .86, .19, .895, 1.39, .58), (1.04, .86, .19, .90, 1.36, .57), (1.52, .85, .19, .91, 1.0, .68), (1.95, .83, .21, .90, .965, .70), (2.12, .79, .25, .82, .87, .66), (2.17, .70, .32, .70, .74, .58)]),
  'dodavka': dict(r=.34, napravy=(-1.62, 1.55), bok=(4, 5), celni=(3,), zadni=(), spary=(-1.12, -.22, .95), pas=1.12, x=.93, st=[(-2.5, .74, .40, .78, .84, .62), (-2.44, .88, .32, .90, 1.0, .74), (-2.22, .94, .27, 1.02, 1.13, .80), (-1.86, .96, .26, 1.10, 1.24, .82), (-1.28, .965, .26, 1.14, 1.93, .78), (-1.14, .97, .26, 1.15, 1.985, .80), (-.42, .97, .26, 1.16, 2.03, .82), (-.30, .97, .26, 1.16, 2.035, .82), (.9, .97, .26, 1.16, 2.045, .82), (2.2, .97, .26, 1.16, 2.03, .82), (2.40, .965, .28, 1.15, 2.0, .81), (2.48, .93, .34, 1.12, 1.95, .78)]),
}
def auto(t, uroven):
    d = TYPY[t]; st = d['st']; o = karoserie(st, d['bok'], d['celni'], d['zadni'], uroven, d['napravy'], d['r']); dg = bpy.context.evaluated_depsgraph_get(); strom = BVHTree.FromObject(o, dg); k = [o]; r, X, pas = d['r'], d['x'], d['pas']; z0, z1 = st[0][0], st[-1][0]; jemne = uroven > 0
    def na(x, y, z, sm): h = strom.ray_cast(P(x, y, sm * 4), P(0, 0, -sm)); return -h[0].y if h[0] else z
    y1, y2 = st[1][3] - .02, st[-2][3] - .06; velke = t in ('suv', 'dodavka')
    for s in (-1, 1):
        x = X * .70; zz = na(s * x, y1, z0, -1); k.append(kvadr(.36, .15 if not velke else .19, .16, s * x, y1, zz + .055, SVETLO, .035 if jemne else 0, 2, 0, s * -.32)); zz = na(s * x * 1.08, y2, z1, 1)
        if t == 'dodavka': k.append(kvadr(.12, .42, .06, s * .84, 1.15, na(s * .84, 1.15, z1, 1), CERVENA, .02 if jemne else 0))
        else: k += [kvadr(.32, .17, .14, s * x * 1.06, y2, zz - .045, CERVENA, .03 if jemne else 0, 2, 0, s * .28)]
        if jemne: k.append(kvadr(.1, .1, .1, s * x * .98, y2 - .115, na(s * x * .98, y2 - .115, z1, 1) - .035, ORANZ, .02, 1))
        zr = st[4 if t != 'dodavka' else 3][0] + .30; h = strom.ray_cast(P(s * 3, pas - .02, zr), P(-s, 0, 0)); xz = (h[0].x if h[0] else s * X) + s * .10; k.append(kvadr(.19, .125, .085, xz, pas + .06, zr, LAK, .035 if jemne else 0, 2)); k.append(kvadr(.15, .09, .01, xz, pas + .06, zr + .045, SKLO)); k.append(kvadr(.09, .035, .05, xz - s * .08, pas + .02, zr, PLAST))
        if jemne:
            for z in d['spary'][1:]: h = strom.ray_cast(P(s * 3, pas - .13, z - .14), P(-s, 0, 0)); k.append(kvadr(.025, .028, .15, (h[0].x if h[0] else s * X) + s * .008, pas - .13, z - .14, PLAST, .008, 1))
    y = st[1][2] + .12; k.append(kvadr(X * 1.0, .13, .05, 0, y1 + .01, na(0, y1 + .01, z0, -1) + .012, CERNA, .015 if jemne else 0)); k.append(kvadr(X * 1.25, .1, .05, 0, y, na(0, y, z0, -1) + .015, PLAST, .015 if jemne else 0))
    k += [kvadr(.5, .115, .02, 0, y1 - .13, na(0, y1 - .13, z0, -1) - .004, BILA), kvadr(.5, .115, .02, 0, y2 - .12, na(0, y2 - .12, z1, 1) + .004, BILA)]
    if jemne:
        for z in d['spary']: k += spara(strom, z, st[4][2] + .13, pas - .01)
        k.append(kvadr(X * .8, .018, .02, 0, y1 + .01, na(0, y1 + .01, z0, -1) - .016, CHROM)); k.append(tocene([(0, 0), (.035, 0), (.035, .16)], 0, 0, 0, 8, [CERNA, CHROM])); k[-1].data.transform(Matrix.Translation(P(-.45, .27, z1 + .02)) @ Matrix.Rotation(math.pi / 2, 4, 'Z'))
        if t == 'kombi' or t == 'suv':
            for s in (-1, 1): h = strom.ray_cast(P(s * .5, 3, .55), P(0, -1, 0)); k += [kvadr(.035, .03, 1.5, s * .5, h[0].z + .035, .55, PLAST, .012, 1)] + [kvadr(.03, .07, .08, s * .5, strom.ray_cast(P(s * .5, 3, zz), P(0, -1, 0))[0].z + .012, zz, PLAST) for zz in (-.15, 1.25)]
    return k
def data(kusy, hrana=.62):                               # slepí kusy do seznamu bodů; na ostrých hranách a mezi barvami bod rozdělí
    v, n, c, f, mapa = [], [], [], [], {}
    for o in kusy:
        me = o.data; me.calc_loop_triangles(); N = [p.normal.copy() for p in me.polygons]; okoli = [[] for _ in me.vertices]
        for p in me.polygons:
            for i in p.vertices: okoli[i].append(p.index)
        for t in me.loop_triangles:
            b = tuple(me.materials[t.material_index]['b']); q = []
            for i in t.vertices:
                A = N[t.polygon_index]; s = Vector(); [s.__iadd__(N[j] * me.polygons[j].area) for j in okoli[i] if N[j].dot(A) > hrana]; s = s.normalized() if s.length > 0 else A; w = me.vertices[i].co; h = hladce(VZORY[o.name], w) if o.name in VZORY and b != CERNA else None; s = h if h and h.dot(A) > .3 else s; stin = min(1, .62 + w.z * .75) if b[3] == .9 and b[0] == 1 else 1; key = (id(o), i, round(s.x * 14), round(s.y * 14), round(s.z * 14), b)
                if key not in mapa: mapa[key] = len(v); v.append(list(w)); n.append(list(s)); c.append([b[0] * stin, b[1] * stin, b[2] * stin, b[3]])
                q.append(mapa[key])
            f.append(q)
    return {'v': v, 'n': n, 'uv': [[0, 0]] * len(v), 'c': c, 'f': f}
ven = {}; nahled = []
for t in TYPY:
    r = TYPY[t]['r']; telo = auto(t, 1); ven[t] = data(telo); za = auto(t, 0); kola = [q for s in (-1, 1) for z in TYPY[t]['napravy'] for q in kolo(s * (TYPY[t]['x'] - .07), z, r, .2, 10, 0)]; ven[t + '-m'] = data(za + kola, .45); 
    d = TYPY[t]; dal = karoserie(d['st'], d['bok'], d['celni'], d['zadni'], 0, (), r); VZORY.pop(dal.name, None); m = dal.modifiers.new('d', 'DECIMATE'); m.decimate_type = 'DISSOLVE'; m.angle_limit = .16; m.delimit = {'MATERIAL'}; hotovo(dal); dk = [dal, kvadr(TYPY[t]['x'] * 1.5, .13, .1, 0, d['st'][1][3] - .02, d['st'][0][0] + .02, SVETLO), kvadr(TYPY[t]['x'] * 1.7, .15, .1, 0, d['st'][-2][3] - .06, d['st'][-1][0] - .03, CERVENA)] + [tocene([(0, s * -.1), (r, s * -.1), (r, s * .1), (r * .62, s * .1), (0, s * .1)], s * (TYPY[t]['x'] - .04), r, z, 8, [GUMA, GUMA, GUMA, DISK]) for s in (-1, 1) for z in d['napravy']]; ven[t + '-d'] = data(dk, .45)
    print(t, len(ven[t]['f']), len(ven[t + '-m']['f']), len(ven[t + '-d']['f'])); [bpy.data.objects.remove(q) for q in dk]; nahled.append((telo, [q for s in (-1, 1) for z in TYPY[t]['napravy'] for q in kolo(s * (TYPY[t]['x'] - .07), z, r, .2, 20, 5)])); [bpy.data.objects.remove(q) for q in za + kola]
k = kolo(1, 0, .33, .2, 20, 5); [q.data.transform(Matrix.Translation(P(-1, -.33, 0))) for q in k]; ven['kolo-auta'] = data(k); print('kolo', len(ven['kolo-auta']['f'])); [bpy.data.objects.remove(q) for q in k]
json.dump(ven, open(sys.argv[1], 'w')); json.dump({t: dict(r=d['r'], z=d['napravy'], x=round(d['x'] - .07, 3), delka=round(d['st'][-1][0] - d['st'][0][0], 2)) for t, d in TYPY.items()}, open(sys.argv[1].replace('.json', '-miry.json'), 'w'))
if len(sys.argv) > 2:
    s = bpy.context.scene; r = s.render; r.engine = 'CYCLES'; s.cycles.samples = 24; r.resolution_x, r.resolution_y = 1500, 900; s.view_settings.view_transform = 'Standard'; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[1].default_value = .6; w.node_tree.nodes['Background'].inputs[0].default_value = (.7, .8, 1, 1); l = bpy.data.lights.new('s', 'SUN'); l.energy = 3; o = bpy.data.objects.new('s', l); o.rotation_euler = (.6, -.5, 0); s.collection.objects.link(o)
    L = [(.6, .06, .04), (.05, .16, .35), (.55, .56, .57), (.75, .45, .04), (.8, .8, .78)]
    for m in MATY.values(): m.use_nodes = True; b = m['b']; q = m.node_tree.nodes['Principled BSDF']; q.inputs['Base Color'].default_value = (*b[:3], 1); q.inputs['Roughness'].default_value = .1 if b[3] == .8 else .35 if b[3] == .9 else .7
    for i, (telo, kola) in enumerate(nahled):
        for o in telo + kola:
            o.location = P((i % 3) * 3.4 - (1.7 if i > 2 else 3.4) + (.0 if i < 3 else 0), 0, (i // 3) * -5.4); o.rotation_euler = (0, 0, 0)
            for j, m in enumerate(o.data.materials):
                if tuple(m['b']) == LAK: q = m.copy(); q.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*L[i], 1); o.data.materials[j] = q
    k = bpy.data.cameras.new('k'); k.lens = 50; o = bpy.data.objects.new('k', k); o.location = P(-7, 6.5, -13); o.rotation_euler = (P(0, .3, -2) - o.location).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o); s.camera = o; r.filepath = sys.argv[2]; bpy.ops.render.render(write_still=True)

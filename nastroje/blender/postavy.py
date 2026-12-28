# Části lidského těla vymodelované v Blenderu: z koulí a válců se slepí hmota, vyhladí se a zjednoduší na pár set trojúhelníků.
# Souřadnice jsou jako ve hře: y nahoru, obličej míří k −z. Spuštění: python postavy.py VÝSTUP.json [náhled.png]
import random
import bpy, json, math, sys
import numpy as np
from mathutils import Matrix, Vector
P = lambda x, y, z: Vector((x, -z, y))                                  # ze souřadnic hry do Blenderu
def koule(x, y, z, rx, ry=None, rz=None, rot=0):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, radius=1); o = bpy.context.object; o.matrix_world = Matrix.Translation(P(x, y, z)) @ Matrix.Rotation(rot, 4, 'X') @ Matrix.Diagonal((rx, rz or rx, ry or rx, 1)); return o
def valec(a, b, r0, r1, sx=1.0, sz=1.0):                                # komolý kužel se zaoblenými konci
    A, B = P(*a), P(*b); d = B - A; bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=r0, radius2=r1, depth=d.length); o = bpy.context.object; o.matrix_world = Matrix.Translation((A + B) / 2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
    if sx != 1 or sz != 1: o.matrix_world = Matrix.Translation(A) @ Matrix.Diagonal((sx, sz, 1, 1)) @ Matrix.Translation(-A) @ o.matrix_world
    return [o, koule(*a, r0 * sx, min(r0, r1) * 0.9, r0 * sz), koule(*b, r1 * sx, min(r0, r1) * 0.9, r1 * sz)]
HUSTE = {}      # husté předlohy: z nich se berou hladké normály a stíny
def hmota(jmeno, kusy, zrnko, hladit, trojuh, osy=False):
    vse = []; [vse.extend(k) if isinstance(k, list) else vse.append(k) for k in kusy]; bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in vse]; bpy.context.view_layer.objects.active = vse[0]; bpy.ops.object.join(); o = bpy.context.object; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = zrnko
    m = o.modifiers.new('s', 'SMOOTH'); m.factor = 0.5; m.iterations = hladit
    bpy.context.view_layer.update(); g = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); HUSTE[jmeno] = bpy.data.meshes.new_from_object(g); n = sum(len(p.vertices) - 2 for p in g.data.polygons); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, trojuh / n); m.use_symmetry = osy; m.symmetry_axis = 'X'; m.use_collapse_triangulate = True
    bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); me.shade_smooth(); me.name = jmeno; bpy.data.objects.remove(o); return me
bpy.ops.wm.read_factory_settings(use_empty=True); M = {}
strany = (-1, 1)
# Hlava: lebka, tváře, brada, nos, uši a krk. Velikost sedí na účesy, brýle a čepice, které už ve hře jsou.
M['hlava'] = hmota('hlava', [koule(0, 0.905, 0.012, 0.187, 0.185, 0.188), koule(0, 0.845, -0.022, 0.166, 0.145, 0.157), koule(0, 0.765, -0.075, 0.082, 0.062, 0.078), *[koule(s * 0.078, 0.822, -0.098, 0.066, 0.056, 0.066) for s in strany],
    *valec((0, 0.905, -0.178), (0, 0.862, -0.205), 0.015, 0.024), koule(0, 0.858, -0.203, 0.028, 0.022, 0.024), *[koule(s * 0.182, 0.885, 0.008, 0.022, 0.046, 0.034) for s in strany], koule(0, 0.95, -0.12, 0.13, 0.03, 0.062), valec((0, 0.80, 0.018), (0, 0.63, 0.012), 0.078, 0.092)], 0.0085, 7, 640, True)
# Ruka: dlaň, palec a mírně pokrčené prsty (počátek je rameno, dlaň je kolem y = −0,52)
prsty = [q for i in range(4) for q in (valec((0.0, -0.545, -0.036 + i * 0.024), (0.006, -0.592 + abs(i - 1.4) * 0.006, -0.040 + i * 0.026), 0.0135, 0.0125), valec((0.006, -0.592 + abs(i - 1.4) * 0.006, -0.040 + i * 0.026), (0.026, -0.622 + abs(i - 1.4) * 0.008, -0.040 + i * 0.026), 0.0125, 0.010))]
M['dlan'] = hmota('dlan', [koule(0, -0.515, 0, 0.026, 0.052, 0.050), valec((0, -0.44, 0), (0, -0.50, 0), 0.034, 0.030), valec((0.004, -0.505, -0.045), (0.022, -0.552, -0.066), 0.0155, 0.0125), *prsty], 0.0055, 3, 300)
M['paze'] = hmota('paze', [valec((0, -0.02, 0), (0, -0.24, 0), 0.052, 0.045), valec((0, -0.24, 0), (0, -0.46, 0), 0.047, 0.033)], 0.011, 5, 120)
M['rukav'] = hmota('rukav', [koule(0, -0.005, 0, 0.066, 0.06, 0.072), valec((0, -0.02, 0), (0, -0.235, 0), 0.066, 0.057, 1, 1.08), valec((0, -0.235, 0), (0, -0.445, 0), 0.059, 0.046, 1, 1.08), koule(0, -0.25, 0.012, 0.055, 0.04, 0.058)], 0.012, 4, 210)
M['rukavek'] = hmota('rukavek', [koule(0, -0.005, 0, 0.067, 0.06, 0.073), valec((0, -0.02, 0), (0, -0.185, 0), 0.067, 0.067, 1, 1.08)], 0.012, 3, 110)
# Trup: ramena, hrudník, pas a boky
M['trup'] = hmota('trup', [valec((0, 0.04, 0), (0, 0.30, 0), 0.246, 0.228, 1, 0.75), valec((0, 0.30, 0), (0, 0.53, -0.002), 0.228, 0.212, 1, 0.76), koule(0, 0.44, -0.03, 0.18, 0.13, 0.14), *[valec((s * 0.05, 0.625, 0.004), (s * 0.236, 0.585, 0.002), 0.074, 0.068, 1, 1.05) for s in strany], *[koule(s * 0.10, 0.50, -0.055, 0.105, 0.085, 0.105) for s in strany], *[koule(s * 0.105, 0.50, 0.055, 0.105, 0.11, 0.10) for s in strany], koule(0, 0.645, 0.008, 0.112, 0.058, 0.092)], 0.0135, 8, 520, True)
M['boky'] = hmota('boky', [koule(0, 0.02, 0, 0.226, 0.10, 0.168), *[koule(s * 0.105, -0.045, 0.012, 0.108, 0.095, 0.128) for s in strany]], 0.0165, 6, 150, True)
M['noha'] = hmota('noha', [koule(0, -0.03, 0, 0.098, 0.09, 0.105), valec((0, -0.03, 0), (0, -0.38, -0.004), 0.095, 0.073, 0.98, 1.06), valec((0, -0.38, -0.004), (0, -0.745, 0.006), 0.074, 0.063, 1, 1.1), koule(0, -0.38, -0.012, 0.072, 0.05, 0.078), koule(0, -0.735, 0.0, 0.066, 0.026, 0.074)], 0.0145, 5, 240)
M['nohavice'] = hmota('nohavice', [koule(0, -0.03, 0, 0.102, 0.09, 0.108), valec((0, -0.03, 0), (0, -0.40, -0.002), 0.099, 0.094, 0.98, 1.05)], 0.0145, 4, 130)
M['lytko'] = hmota('lytko', [valec((0, -0.03, 0), (0, -0.38, 0), 0.076, 0.056), valec((0, -0.38, 0), (0, -0.74, 0.008), 0.056, 0.036), koule(0, -0.50, 0.020, 0.052, 0.10, 0.050)], 0.013, 5, 200)
M['bota'] = hmota('bota', [koule(0, -0.785, 0.035, 0.066, 0.056, 0.075), koule(0, -0.80, -0.055, 0.069, 0.040, 0.090), koule(0, -0.802, -0.135, 0.071, 0.034, 0.070), valec((0, -0.72, 0.012), (0, -0.78, 0.012), 0.056, 0.06), valec((0, -0.832, 0.05), (0, -0.832, -0.14), 0.02, 0.02, 3.2, 1)], 0.0095, 3, 230)
# Jednodušší verze pro chodce, kterých je na náměstí dvacet najednou
def zjednodus(j, trojuh):
    o = bpy.data.objects.new('z', M[j].copy()); bpy.context.scene.collection.objects.link(o); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = trojuh / len(M[j].polygons); m.use_symmetry = j in ('hlava', 'trup', 'boky'); m.symmetry_axis = 'X'; m.use_collapse_triangulate = True; bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); me.shade_smooth(); bpy.data.objects.remove(o); return me
for j, n in {'hlava': 330, 'trup': 190, 'boky': 80, 'noha': 104, 'rukav': 90, 'dlan': 84, 'bota': 96}.items(): M[j + '-m'] = zjednodus(j, n)
# Stíny v koutech (podpaží, pod bradou, mezi nohama, záhyby látky) se spočítají na celé postavě a uloží k bodům.
from mathutils.bvhtree import BVHTree
KDE = {'hlava': (0, 0), 'trup': (0, 0), 'boky': (0, 0), 'noha': (0.11, 0.02), 'nohavice': (0.11, 0.02), 'lytko': (0.11, 0.02), 'bota': (0.11, 0.02), 'rukav': (0.285, 0.6), 'rukavek': (0.285, 0.6), 'paze': (0.285, 0.6), 'dlan': (0.285, 0.6)}
def telo(bez):                                          # celá postava bez dané části (holé lýtko nesmí stínit nohavice, která na něm není)
    body, plochy = [], []
    for j in ('hlava', 'trup', 'boky', 'noha', 'bota', 'rukav', 'dlan'):
        if j == bez: continue
        x, y = KDE[j]
        for s in ((-1, 1) if x else (1,)): z = len(body); body += [(q.co.x * (s if x and j in ('rukav', 'dlan') else 1) + s * x, q.co.y, q.co.z + y) for q in HUSTE[j].vertices]; plochy += [[z + i for i in p.vertices] for p in HUSTE[j].polygons]
    return BVHTree.FromPolygons(body, plochy)
TELA = {b: telo(b) for b in ('', 'noha', 'rukav')}; random.seed(1); SMERY = []
while len(SMERY) < 90:
    q = Vector((random.uniform(-1, 1), random.uniform(-1, 1), random.uniform(-1, 1)))
    if .1 < q.length < 1: SMERY.append(q.normalized())
def stin(j, co, no):
    x, y = KDE[j]; p = Vector((co.x + x, co.y, co.z + y)); w = z = 0
    if j in ('rukav', 'dlan', 'rukavek', 'paze'): p = Vector((-co.x - x, co.y, co.z + y)); no = Vector((-no.x, no.y, no.z))
    for d in SMERY:
        k = d.dot(no)
        if k <= .05: continue
        z += k; h = TELA['noha' if j in ('nohavice', 'lytko') else 'rukav' if j in ('paze', 'rukavek') else ''].ray_cast(p + no * .014, d, .3); w += k * (1 if h[0] is None else min(1, h[3] / .3) ** .8)
    return w / z
def zahyby(j, co):                                    # lehké vlny látky: u pasu, v loktech a v kolenou
    x, y, z = co.x, co.z, -co.y; u = math.atan2(x, z)
    if j == 'trup': return .05 * math.sin(y * 62 + 1.7 * math.sin(u * 3)) * max(0, 1 - abs(y - .12) / .16) + .03 * math.sin(u * 9 + y * 20) * max(0, 1 - abs(y - .36) / .2)
    if j == 'rukav': return .06 * math.sin(y * 85 + math.sin(u * 2)) * max(0, 1 - abs(y + .24) / .1) + .05 * math.sin(y * 90) * max(0, 1 - abs(y + .42) / .05)
    if j == 'noha': return .06 * math.sin(y * 75 + 1.5 * math.sin(u * 2)) * max(0, 1 - abs(y + .39) / .1) + .07 * math.sin(y * 80 + math.sin(u * 3)) * max(0, 1 - abs(y + .69) / .07)
    return 0
ven = {}
for j, me in M.items():
    z = j[:-2] if j.endswith('-m') else j; H = HUSTE[z]; H.calc_loop_triangles(); st = BVHTree.FromPolygons([q.co for q in H.vertices], [p.vertices for p in H.polygons]); N = [q.normal.copy() for q in H.vertices]; n, c = [], []
    for q in me.vertices:
        co, _, i, _ = st.find_nearest(q.co); w = [(1 / max(1e-5, (H.vertices[k].co - q.co).length), k) for k in H.polygons[i].vertices]; a = sum((N[k] * v for v, k in w), Vector()).normalized(); n.append(a); t = max(.5, min(1, (.48 + .58 * stin(z, q.co, a)) + zahyby(z, q.co))); c.append([t, t * (.985 if t < .8 else 1), t * (.97 if t < .8 else 1)] if z != 'hlava' else [min(1, t * 1.03), t * .985, t * .97])
    v = np.array([q.co for q in me.vertices]); n = np.array(n); f = [list(p.vertices) for p in me.polygons]; f = [[q[0], q[i], q[i + 1]] for q in f for i in range(1, len(q) - 1)]
    lo, hi = v.min(0), v.max(0); print(j, len(f), 'trojúhelníků', 'x', lo[0].round(3), hi[0].round(3), 'y', lo[2].round(3), hi[2].round(3), 'z', -hi[1].round(3), -lo[1].round(3), 'stín', np.round(np.array(c)[:, 0].min(), 2), np.round(np.array(c)[:, 0].mean(), 2)); ven[j] = {'v': np.round(v, 5).tolist(), 'n': np.round(n, 3).tolist(), 'uv': [[0, 0]] * len(v), 'c': np.round(c, 3).tolist(), 'f': f}
json.dump(ven, open(sys.argv[1], 'w'))
if len(sys.argv) > 2:
    s = bpy.context.scene; r = s.render; r.engine = 'CYCLES'; s.cycles.samples = 24; r.resolution_x, r.resolution_y = 1400, 520; s.view_settings.view_transform = 'Standard'; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[1].default_value = 0.5; l = bpy.data.lights.new('s', 'SUN'); l.energy = 3; o = bpy.data.objects.new('s', l); o.rotation_euler = (-0.9, 0.5, 0); s.collection.objects.link(o)
    for i, (j, me) in enumerate(M.items()): o = bpy.data.objects.new(j, me); c = np.array([v.co for v in me.vertices]).mean(0); q = 1 / np.ptp(np.array([v.co for v in me.vertices]), axis=0).max(); o.scale = (q, q, q); o.rotation_euler = (0, 0, -0.55); o.location = Vector((i * 0.98, 0, 0)) - Matrix.Rotation(-0.55, 3, 'Z') @ Vector(c) * q; s.collection.objects.link(o)
    k = bpy.data.cameras.new('k'); k.type = 'ORTHO'; k.ortho_scale = 12; o = bpy.data.objects.new('k', k); o.location = (5.4, 10, 0); o.rotation_euler = (math.pi / 2, 0, math.pi); s.collection.objects.link(o); s.camera = o; r.filepath = sys.argv[2]; bpy.ops.render.render(write_still=True)

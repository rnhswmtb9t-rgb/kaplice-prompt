# Účesy a vousy z Blenderu: poskládají se z pramenů, slepí, uhladí a zjednoduší. Barvu dostanou až ve hře, tady se jen přitmaví rýhy mezi prameny.
# Spuštění: python vlasy.py VÝSTUP.json [náhled.png hlava.json]      Souřadnice jako ve hře (y nahoru, obličej k −z, střed hlavy 0; 0,905; 0,012).
import bpy, bmesh, json, math, random, sys
import numpy as np
from mathutils import Matrix, Vector
P = lambda x, y, z: Vector((x, -z, y)); sin, cos, pi = math.sin, math.cos, math.pi
bpy.ops.wm.read_factory_settings(use_empty=True); random.seed(4); R = random.random
C = (0, .908, .014)
def bod(az, el, r=.198): return (C[0] + r * sin(el) * sin(az), C[1] + r * cos(el), C[2] - r * sin(el) * cos(az) * 1.0)      # az 0 = dopředu, el 0 = temeno
class Hmota:
    def __init__(s): s.bm = bmesh.new()
    def koule(s, x, y, z, rx, ry=None, rz=None): bmesh.ops.create_uvsphere(s.bm, u_segments=14, v_segments=9, radius=1, matrix=Matrix.Translation(P(x, y, z)) @ Matrix.Diagonal((rx, rz or rx, ry or rx, 1))); return s
    def pramen(s, body, r0, r1, plocho=1.0):               # řada zužujících se článků po křivce
        q = [Vector(b) for b in body]; n = len(q)
        for i in range(n - 1):
            a, b = P(*q[i]), P(*q[i + 1]); d = b - a; ra, rb = (r0 + (r1 - r0) * k / (n - 1) for k in (i, i + 1))
            if d.length < 1e-5: continue
            bmesh.ops.create_cone(s.bm, cap_ends=True, segments=8, radius1=ra, radius2=rb, depth=d.length, matrix=Matrix.Translation((a + b) / 2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()); bmesh.ops.create_icosphere(s.bm, subdivisions=1, radius=rb, matrix=Matrix.Translation(b))
        bmesh.ops.create_icosphere(s.bm, subdivisions=1, radius=r0, matrix=Matrix.Translation(P(*q[0]))); return s
    def cepec(s, r=.196, dopredu=.0, dolu=0.0):            # vlasy těsně u hlavy, zastřižené po linii vlasů
        b = bmesh.new(); bmesh.ops.create_uvsphere(b, u_segments=28, v_segments=20, radius=1, matrix=Matrix.Translation(P(0, C[1], C[2] + .004)) @ Matrix.Diagonal((r, r * 1.01, r, 1)))
        for bd, no in ((P(0, 1.035 - dopredu, -.17), Vector((0, .72, -1))), (P(0, .80 - dolu, .17), Vector((0, .35, -1)))): g = b.verts[:] + b.edges[:] + b.faces[:]; v = bmesh.ops.bisect_plane(b, geom=g, plane_co=bd, plane_no=no, clear_outer=True); bmesh.ops.holes_fill(b, edges=[e for e in b.edges if e.is_boundary])
        me = bpy.data.meshes.new('c'); b.to_mesh(me); s.bm.from_mesh(me); b.free(); return s
    def hotovo(s, zrnko=.0085, hladit=2, troj=700, ryhy=1.0):
        me = bpy.data.meshes.new('v'); s.bm.to_mesh(me); s.bm.free(); o = bpy.data.objects.new('v', me); bpy.context.scene.collection.objects.link(o)
        m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = zrnko; m = o.modifiers.new('s', 'SMOOTH'); m.iterations = hladit; bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); h = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); n = len(h.polygons) * 2
        q = o.modifiers.new('s2', 'SMOOTH'); q.iterations = 28; bpy.context.view_layer.update(); hl = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); vyska = np.array([(a.co - b.co).dot(b.normal) for a, b in zip(h.vertices, hl.vertices)]); vyska /= max(1e-4, np.percentile(np.abs(vyska), 90)); o.modifiers.clear(); o.data = h
        at = h.color_attributes.new('stin', 'FLOAT_COLOR', 'POINT'); [setattr(at.data[i], 'color', (max(.52, min(1, .84 + .24 * ryhy * float(v))),) * 3 + (1,)) for i, v in enumerate(vyska)]
        m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, troj / n); m.use_collapse_triangulate = True; bpy.context.view_layer.update(); v = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); return v
def od(az0, el0, az1, el1, n=5, r=.203, zdvih=0.0, vlna=0.0):      # pramen po hlavě z jednoho místa na druhé
    return [bod(az0 + (az1 - az0) * t + vlna * sin(t * 9), el0 + (el1 - el0) * t, r + zdvih * sin(t * pi)) for t in [i / (n - 1) for i in range(n)]]
def linie(az): return 1.02 + .92 * (.5 - .5 * cos(az))                # kde na hlavě vlasy končí (čelo výš, týl níž)
def kolem(n, posun=0): return [(i + .5) / n * 2 * pi + posun for i in range(n)]
def ulizane(H, cil, n=22, r=.202, rr=.02):                            # sčesané od čela dozadu do jednoho bodu
    for az in kolem(n):
        a = bod(az, min(linie(az), 1.9) - .03, r); H.pramen([Vector(a) + (Vector(cil) - Vector(a)) * t + (Vector(bod(az, .7 * (1 - t) * linie(az) + .25, r + .004)) - Vector(C)).normalized() * .055 * sin(t * pi) for t in (0, .2, .4, .6, .8, 1)], rr, rr * .7)
V = {}
def kratke(H):
    H.cepec()
    for i, az in enumerate(kolem(17)): H.pramen(od(az * .55 if abs(az) < 1 else az, .18, az, linie(az) - .05 + .08 * R(), 5, .198, .012), .034, .014)
    for x in (-.09, -.04, .02, .07): H.pramen(od(x * 6 + .5, .1, x * 6, 1.0, 5, .203, .02), .03, .012)
V['kratke'] = (kratke, 620)
def patka(H):
    H.cepec()
    for az in kolem(15, .3): H.pramen(od(az, .3, az, linie(az) - .06, 5, .199, .008), .03, .014)
    for i in range(9): t = i / 8; H.pramen([(-.10 + .02 * t, 1.085 - .02 * t, .10 - .22 * t), (-.03 + .03 * t, 1.128, .08 - .23 * t), (.06 + .03 * t, 1.115 - .01 * t, .07 - .25 * t), (.135 + .015 * t, 1.055 - .012 * t, .05 - .22 * t), (.182, .985 - .01 * t, .03 - .16 * t)], .036, .014)
    H.pramen([(-.09, 1.075, -.13), (-.02, 1.075, -.185), (.07, 1.045, -.19), (.14, .995, -.145)], .034, .012)
V['patka'] = (patka, 700)
def jezek(H):
    H.cepec(.197)
    for i in range(46): el = math.acos(1 - (i + .5) / 46 * .86); az = i * 2.4; a = bod(az, el, .185); b = bod(az, el * .93, .262 + .02 * R()); (el < linie(az % (2 * pi)) - .08) and H.pramen([a, b], .03, .006)
V['jezek'] = (jezek, 800)
def dlouhe(H):
    H.cepec()
    for s in (-1, 1):
        for i in range(11):
            t = i / 10; az = .55 + t * 2.5; a = [bod(s * .05 + s * az * .35, .12 + .1 * t, .205), bod(s * az * .8, .65, .214), bod(s * az, 1.2 + .1 * t, .215)]; x, y, z = a[-1]; k = .55 + .04 * sin(i * 2.1); a += [(x * 1.02 + s * .012, .80, z * 1.0 + .012), (x * .98 + s * .015 * sin(i), .68, z * .98 + .02), (x * .86, k, z * .9 + .035 * t + .01)]; H.pramen(a, .03, .016)
    for x in (-.10, -.05, 0, .05, .10): H.pramen([(x * .5, 1.09, .05), (x, 1.0, .20), (x * 1.1, .82, .215), (x * 1.05, .66, .21), (x * .9, .53 + .03 * R(), .19)], .036, .018)
V['dlouhe'] = (dlouhe, 860)
def mikado(H):
    H.cepec()
    for s in (-1, 1):
        for i in range(10):
            t = i / 9; az = .75 + t * 2.3; a = [bod(s * az * .3, .1, .206), bod(s * az * .8, .65, .216), bod(s * az, 1.2, .219)]; x, y, z = a[-1]; a += [(x * 1.06, .84, z * 1.05), (x * .98, .745 + .01 * t, z * .98 - .004)]; H.pramen(a, .034, .026)
    for i in range(9): az = -.72 + i * .18; H.pramen([bod(az * .4, .12, .206), bod(az * .8, .62, .213), bod(az, 1.0, .212), bod(az, 1.13, .207)], .026, .017)
V['mikado'] = (mikado, 760)
def culik(H):
    ulizane(H.cepec(), (0, 1.005, .215)); H.koule(0, 1.0, .225, .042, .04, .03)
    for i in range(7): a = i / 7 * 2 * pi; H.pramen([(.02 * cos(a), .995 + .02 * sin(a), .235), (.036 * cos(a), .97 + .02 * sin(a), .30), (.046 * cos(a), .86, .325 + .035 * sin(a)), (.036 * cos(a) + .01, .75, .315 + .03 * sin(a)), (.014, .65 + .02 * R(), .30)], .026, .008)
V['culik'] = (culik, 760)
def culiky(H):
    H.cepec()
    for s in (-1, 1):
        for i in range(11): t = i / 10; az = .15 + t * 2.75; a = Vector(bod(s * az * .15 if t < .9 else s * .4, .2 + .7 * abs(t - .5), .2)); b = Vector((s * .20, .965, .05)); m = Vector(bod(s * az, .85 if t < .7 else 1.3, .212)); H.pramen([a, (a + m) / 2 + (m - Vector(C)).normalized() * .02, m, (m + b) / 2 + Vector((s * .012, 0, 0)), b], .026, .018)
        for i in range(5): a = i / 5 * 2 * pi; H.pramen([(s * .215, .965 + .012 * sin(a), .05 + .012 * cos(a)), (s * .265, .945 + .03 * sin(a), .05 + .034 * cos(a)), (s * (.30 + .01 * sin(a)), .85, .055 + .035 * cos(a)), (s * .305, .75, .06 + .022 * cos(a)), (s * .30, .68, .06)], .026, .007)
V['culiky'] = (culiky, 860)
def drdol(H):
    ulizane(H.cepec(), (0, 1.115, .09)); [H.pramen([(.075 * cos(a) * k, 1.15 + .035 * j + .012 * sin(a * 2 + j), .08 + .075 * sin(a) * k) for a in [i / 12 * 2 * pi + j for i in range(13)]], .034, .034) for j, k in ((0, 1), (1, .72))]; H.koule(0, 1.17, .08, .07, .055, .07)
V['drdol'] = (drdol, 860)
def afro(H):
    H.koule(0, 1.0, .06, .245, .225, .22)
    for i in range(120): y = 1 - (i + .5) / 120 * 1.75; r = math.sqrt(max(0, 1 - y * y)); a = i * 2.39996; x, z = r * cos(a), r * sin(a); k = .036 + .018 * R(); (z * .25 + .06 > -.10 or y > .28) and H.koule(x * .262, 1.0 + y * .24, .06 + z * .235, k)
V['afro'] = (afro, 1000)
def ciro(H):
    for i in range(13): t = i / 12; el = -1.0 + t * 2.75; b = Vector(C) + Vector((0, cos(el), sin(el))) * .185; H.pramen([b + Vector((.012 * sin(i * 2), 0, 0)), b + Vector((.008 * sin(i * 3), cos(el * .8), sin(el * .8))) * (.10 + .035 * sin(t * pi))], .034, .008)
V['ciro'] = (ciro, 480)
def kudrny(H):
    H.cepec(.202)
    for i in range(150):
        el = math.acos(1 - (i + .5) / 150 * 1.36); az = i * 2.39996
        if el < linie(az % (2 * pi)) + .02: r = .208 + .02 * R(); H.koule(*bod(az, el, r), .026 + .014 * R()); H.pramen([bod(az, el, r + .01), bod(az + .06, el + .07, r + .03), bod(az + .12, el + .02, r + .022)], .014, .010)
V['kudrny'] = (kudrny, 1300)
def fade(H):
    for i in range(30): x = -.115 + .23 * ((i * .618) % 1); z = .12 - .25 * (i / 29); y = C[1] + math.sqrt(max(.0, .197 ** 2 - x * x - (z - C[2]) ** 2)); H.pramen([(x, y - .02, z + .02), (x * .98, y + .022 + .012 * R(), z - .012), (x * .95, y + .018, z - .052)], .03, .010)
    H.koule(0, 1.02, .01, .145, .08, .15)
V['fade'] = (fade, 620)
def undercut(H):
    H.koule(0, 1.02, .01, .145, .08, .15)
    for i in range(11): x = -.13 + .026 * i; H.pramen([(x * .9, 1.035 + .02 * (1 - (x / .13) ** 2), -.155 + .3 * x * x), (x * .92, 1.105 + .03 * (1 - (x / .13) ** 2), -.10), (x * .95, 1.10 + .035 * (1 - (x / .13) ** 2), .0), (x * .95, 1.055 + .03 * (1 - (x / .13) ** 2), .11), (x * .85, .985, .185), (x * .7, .925, .205)], .028, .012)
V['undercut'] = (undercut, 660)
def pompadur(H):
    H.cepec()
    for az in kolem(16, .2): (abs((az + pi) % (2 * pi) - pi) > .7) and H.pramen(od(az * .9 if az < pi else az * 1.0, .55, az, linie(az) - .05, 5, .199, .006), .028, .013)
    for i in range(11): x = -.125 + .025 * i; k = 1 - (x / .15) ** 2; H.pramen([(x * .95, 1.03, -.155 + .8 * x * x), (x * 1.02, 1.085 + .04 * k, -.205 + 1.2 * x * x), (x * 1.02, 1.12 + .065 * k, -.145), (x, 1.115 + .06 * k, -.05), (x * .98, 1.085 + .04 * k, .06), (x * .9, 1.02, .165)], .034, .015)
V['pompadur'] = (pompadur, 780)
def mulet(H):
    H.cepec()
    for az in kolem(15): H.pramen(od(az * .8 if az < 1.5 else az, .15, az, linie(az) - .04, 5, .199, .012), .034, .012)
    for i in range(9): az = -.85 + i * .21; x, y, z = bod(pi + az, 1.3, .205); H.pramen([bod(pi + az, .55, .205), (x, y, z), (x * 1.0, .76, z + .008), (x * 1.02, .64, z + .012), (x * 1.08, .54 + .03 * R(), z + .045)], .034, .010)
V['mulet'] = (mulet, 800)
def hribek(H):
    H.cepec(.2)
    for az in kolem(26): H.pramen([bod(az, .08, .214), bod(az, .5, .226), bod(az, .95, .232), (.226 * sin(az), .962, C[2] - .226 * cos(az)), (.222 * sin(az), .925 + .0 * R(), C[2] - .222 * cos(az))], .026, .021)
V['hribek'] = (hribek, 820)
def vlny(H):
    H.cepec()
    for s in (-1, 1):
        for i in range(9): t = i / 8; az = .5 + t * 2.6; H.pramen([bod(s * (az * (.25 + .75 * k) + .14 * sin(k * 11 + i * .5)), .12 + k * (1.32 + .35 * t), .206 + .014 * sin(k * 11 + 1.5 + i * .5)) for k in [j / 9 for j in range(10)]], .032, .017)
    for i in range(5): az = -.5 + i * .25; H.pramen([bod(az * k + .16 * sin(k * 9 + i), .1 + .92 * k, .208 + .016 * sin(k * 9)) for k in [j / 7 for j in range(8)]], .028, .013)
V['vlny'] = (vlny, 900)
def dredy(H):
    H.cepec()
    for i in range(30):
        az = .62 + (i % 15) / 14 * (2 * pi - 1.24); vnitrni = i >= 15; a = bod(az, .25 if vnitrni else .6, .20); x, y, z = bod(az, 1.25, .212 + (.016 if not vnitrni else 0)); d = .56 + .07 * R(); H.pramen([a, bod(az, .85, .222), (x, y, z), (x * 1.08, .82, z * 1.05 + .01), (x * 1.08 + .01 * sin(i * 3), .70, z * 1.05 + .015), (x * 1.05, d, z * 1.02 + .02)], .0225, .017)
    for i in range(7): az = -.55 + i * .18; H.pramen([bod(az, .1, .206), bod(az * 1.1, .55, .216), bod(az * 1.3, .93, .212)], .021, .015)
V['dredy'] = (dredy, 1200)
def tocena(H):
    H.cepec(); H.koule(0, 1.06, .02, .165, .10, .165); b = []
    for i in range(58): t = i / 57; a = t * 7.4 * pi; r = .172 * (1 - t) ** .8 + .004; b.append((r * cos(a), 1.055 + .33 * t ** .92, .02 + r * sin(a)))
    b.append((.028, 1.405, .02)); H.pramen(b, .052, .008)
V['tocena'] = (tocena, 900)
# Strniště pod vystříhanými účesy
def holo(H): H.cepec(.1925)
V['holo'] = (holo, 240)
# Vousy
oblicej = lambda x, y, r=.016: (x, y, -math.sqrt(max(.0001, (.166 + r) ** 2 * (1 - ((y - .845) / (.145 + r)) ** 2) - x * x * .95)) * .945 - .012)
def knir(H): [H.pramen([(s * .006, .842, -.197), (s * .032, .838, -.193), (s * .062, .822, -.178), (s * .082, .812, -.165)], .015, .006) for s in (-1, 1)]; [H.pramen([(s * .01, .835, -.196), (s * .04, .826, -.189), (s * .066, .812, -.175)], .012, .005) for s in (-1, 1)]
V['knir'] = (knir, 240)
def bradka(H): [H.pramen([(x, .775, -.146), (x * .9, .745, -.158), (x * .5, .70 + abs(x) * .6, -.150)], .018, .008) for x in (-.034, -.012, .012, .034)]; [H.pramen([(s * .004, .834, -.194), (s * .045, .826, -.186)], .0075, .004) for s in (-1, 1)]
V['bradka'] = (bradka, 280)
def plnovous(H):
    for s in (-1, 1):
        for i in range(8): t = i / 7; x = .165 * (1 - t) + .012; y = .885 - .10 * t ** .7; z = -.045 - .095 * t; H.pramen([(s * (x + .012), y, z), (s * (x * .97 + .008), y - .05 - .02 * t, z - .012), (s * x * .8, y - .10 - .03 * t + .01 * sin(i * 2), z + .004)], .028, .012)
        H.pramen([(s * .006, .840, -.196), (s * .04, .834, -.188), (s * .075, .808, -.166), (s * .088, .77, -.145)], .017, .012)
    H.koule(0, .748, -.105, .10, .045, .06)
V['plnovous'] = (plnovous, 620)
def licousy(H): [H.pramen([(s * (.168 + .004 * (i % 2)), .93 - i * .02, -.03 - i * .004), (s * .172, .87 - i * .02, -.055 - i * .006), (s * .15, .80 - i * .008, -.10 - i * .004)], .024, .013) for s in (-1, 1) for i in range(4)]
V['licousy'] = (licousy, 420)
def knize(H): knir(H); [H.pramen([(s * .066, .818, -.175), (s * .095, .818, -.168), (s * .115, .845, -.165), (s * .105, .868, -.17)], .009, .004) for s in (-1, 1)]; [H.pramen([(x, .772, -.146), (x * .4, .70, -.156)], .015, .005) for x in (-.02, 0, .02)]
V['knize'] = (knize, 420)
ven, ukaz = {}, []
for j, (f, n) in V.items():
    H = Hmota(); f(H); me = H.hotovo(.0085 if j not in ('knir', 'bradka', 'knize') else .0055, 1 if j in ('dredy', 'kudrny', 'knir', 'bradka', 'knize') else 2, n, .3 if j == 'holo' else 1.0); v = np.array([q.co for q in me.vertices]); N = np.array([q.normal for q in me.vertices]); c = np.array([q.color[:3] for q in me.color_attributes['stin'].data]); t = [list(p.vertices) for p in me.polygons]; t = [[q[0], q[i], q[i + 1]] for q in t for i in range(1, len(q) - 1)]
    ven['vl-' + j] = {'v': np.round(v, 5).tolist(), 'n': np.round(N, 3).tolist(), 'uv': [[0, 0]] * len(v), 'c': np.round(c, 3).tolist(), 'f': t}; ukaz.append((j, me)); print(j, len(t), 'r', round(float(np.hypot(v[:, 0], v[:, 1]).max()), 3), 'y', round(float(v[:, 2].min()), 2), round(float(v[:, 2].max()), 2))
json.dump(ven, open(sys.argv[1], 'w'))
if len(sys.argv) > 2:
    s = bpy.context.scene; r = s.render; r.engine = 'CYCLES'; s.cycles.samples = 20; r.resolution_x, r.resolution_y = 1600, 1150; s.view_settings.view_transform = 'Standard'; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[1].default_value = .55; l = bpy.data.lights.new('s', 'SUN'); l.energy = 3; o = bpy.data.objects.new('s', l); o.rotation_euler = (-.7, .55, 0); s.collection.objects.link(o)
    h = json.load(open(sys.argv[3]))['hlava']; hl = bpy.data.meshes.new('h'); hl.from_pydata(h['v'], [], h['f']); hl.shade_smooth(); mk = bpy.data.materials.new('k'); mk.use_nodes = True; mk.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.75, .48, .34, 1); hl.materials.append(mk)
    mv = bpy.data.materials.new('v'); mv.use_nodes = True; nt = mv.node_tree; a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'stin'; m = nt.nodes.new('ShaderNodeMix'); m.data_type = 'RGBA'; m.blend_type = 'MULTIPLY'; m.inputs[0].default_value = 1; m.inputs[7].default_value = (.32, .15, .06, 1); nt.links.new(a.outputs[0], m.inputs[6]); nt.links.new(m.outputs[2], nt.nodes['Principled BSDF'].inputs['Base Color'])
    for i, (j, me) in enumerate(ukaz):
        me.shade_smooth(); me.materials.clear(); me.materials.append(mv)
        for q in (hl, me): o = bpy.data.objects.new(j, q); o.location = ((i % 7) * -.72, 0, (i // 7) * -.92); o.rotation_euler = (0, 0, .6 if i % 2 else -.5); s.collection.objects.link(o)
    k = bpy.data.cameras.new('k'); k.type = 'ORTHO'; k.ortho_scale = 5.2; o = bpy.data.objects.new('k', k); o.location = (-2.16, 10, -.46); o.rotation_euler = (math.pi / 2, 0, math.pi); s.collection.objects.link(o); s.camera = o; r.filepath = sys.argv[2]; bpy.ops.render.render(write_still=True)

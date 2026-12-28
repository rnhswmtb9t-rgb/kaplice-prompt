# Věci na ulici z Blenderu: autobus, hasičské auto, lavička, lampa a popelnice. Pomůcky (kvádr se zaoblením, kolo, slepení) si půjčuje z auta.py.
# Spuštění: python veci.py VÝSTUP.json [náhled.png]. Barva (0, 1, 0) na autobusu = pruh, který hra přebarví.
import os, sys
zdroj = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'auta.py')).read(); exec(zdroj.split('TYPY = {')[0]); exec('def data(' + zdroj.split('def data(')[1].split('ven = {}')[0])
PRUH, LAKB, LAKC, ZEL, MODRA, HNEDA, HNEDA2, LITINA = (0, 1, 0, .9), (.93, .94, .92, .9), (.77, .12, .09, .9), (.2, .33, .26, .9), (.18, .45, .95, 0), (.66, .42, .23, 1), (.60, .37, .20, 1), (.2, .215, .23, 1)
def vyrizni(o, r, napravy, x0):
    for z in napravy:
        for s in (-1, 1):
            c = srovnej(tocene([(0, s * x0), (r * 1.16, s * x0), (r * 1.16, s * 1.6), (0, s * 1.6)], 0, r * 1.02, z, 18, [CERNA] * 3)); m = o.modifiers.new('p', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.object = c; m.solver = 'EXACT'; hotovo(o); bpy.data.objects.remove(c)
    return o
def trubka(body, r, b, n=6):
    V, F = [], []; B = [Vector(q) for q in body]
    for i, p in enumerate(B):
        d = (B[min(i + 1, len(B) - 1)] - B[max(i - 1, 0)]).normalized(); a = d.cross(Vector((.3, .2, 1)) if abs(d.z) < .9 else Vector((1, 0, 0))).normalized(); c = d.cross(a); rr = r[i] if isinstance(r, list) else r
        V += [tuple(p + (a * math.cos(q / n * 2 * math.pi) + c * math.sin(q / n * 2 * math.pi)) * rr) for q in range(n)]
    for i in range(len(B) - 1): F += [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for j in range(n)]
    F += [tuple(range(n)), tuple(range(len(V) - n, len(V)))]; return srovnej(objekt(V, F, b))
def valec(x, y, z, r0, r1, v, n, b): o = trubka([(x, y, z), (x, y + v, z)], [r0, r1], b, n); return o

def autobus():
    N = (-3.6, 3.1); k = [vyrizni(kvadr(2.5, 2.6, 11.9, 0, 1.66, 0, LAKB, .2, 3), .5, N, .7), kvadr(2.3, .3, 11.4, 0, .42, 0, CERNA)]
    for s in (-1, 1):
        k += [kvadr(.03, .26, 11.4, s * 1.246, 1.24, .0, PRUH, .012, 1)]
        okna = [(-5.0, 1.0), (-3.75, 1.35), (-2.3, 1.45), (-.75, 1.45), (.8, 1.45), (2.35, 1.45), (3.9, 1.45), (5.15, .85)]
        k.append(kvadr(.02, 1.13, 11.1, s * 1.243, 1.96, .05, CERNA, .008, 1)); k += [kvadr(.03, 1.02, w - .05, s * 1.25, 1.96, z, SKLO, .012, 1) for z, w in okna]
        k += [kvadr(.42, .19, .1, s * .88, .84, -5.93, SVETLO, .04), kvadr(.16, .13, .08, s * .58, .84, -5.94, ORANZ, .03), kvadr(.2, .52, .08, s * 1.06, 1.05, 5.94, CERVENA, .035), kvadr(.2, .14, .08, s * 1.06, .7, 5.94, ORANZ, .03)]
        k += [trubka([(s * 1.1, 2.72, -5.86), (s * 1.34, 2.7, -6.12), (s * 1.38, 2.5, -6.16)], .022, CERNA, 6), kvadr(.2, .42, .11, s * 1.38, 2.27, -6.16, CERNA, .045), kvadr(.15, .34, .01, s * 1.38, 2.27, -6.1, SKLO)]
        for z in N: k += kolo(s * 1.12, z, .5, .3, 18, 6)
    for z in (-5.0, .45): k += [kvadr(.035, 2.05, 1.16, 1.252, 1.5, z, CERNA, .012, 1)] + [kvadr(.03, 1.8, .5, 1.268, 1.55, z + d, SKLO, .012, 1) for d in (-.28, .28)] + [trubka([(1.3, 1.1, z + d), (1.3, 1.9, z + d)], .014, CHROM, 5) for d in (-.07, .07)]
    k += [kvadr(2.3, 1.32, .1, 0, 1.92, -5.93, SKLO, .05), kvadr(1.75, .24, .06, 0, 2.72, -5.95, CERNA, .02), kvadr(1.0, .1, .03, 0, 2.72, -5.985, (1, .62, .12, 0)), kvadr(2.42, .3, .12, 0, .5, -5.92, PLAST, .05), kvadr(.6, .13, .02, 0, .5, -5.99, BILA), kvadr(.9, .07, .03, 0, 1.0, -5.96, CHROM, .01, 1)]
    k += [trubka([(-.95, 1.32, -6.0), (-.2, 1.42, -6.0)], .012, CERNA, 4), trubka([(.15, 1.32, -6.0), (.9, 1.42, -6.0)], .012, CERNA, 4), kvadr(2.0, .85, .08, 0, 2.05, 5.93, SKLO, .04), kvadr(2.4, .28, .12, 0, .48, 5.92, PLAST, .05), kvadr(.55, .13, .02, 0, .82, 5.96, BILA), kvadr(1.5, .3, .03, 0, 1.25, 5.955, PLAST, .01, 1)]
    k += [kvadr(1.7, .24, 3.6, 0, 3.02, 1.4, LAKB, .09, 2), kvadr(1.3, .05, 1.2, 0, 3.15, 1.0, PLAST, .02, 1), kvadr(.7, .1, .7, 0, 2.98, -3.2, PLAST, .04, 1)]
    return k
def hasici():
    N = (-2.1, 2.1); X = 1.2
    k = [vyrizni(kvadr(2.4, 1.95, 1.95, 0, 1.62, -2.28, LAKC, .16, 3), .5, N[:1], .7), vyrizni(kvadr(2.4, 1.95, 4.5, 0, 1.78, 1.08, LAKC, .07, 2), .5, N[1:], .7), kvadr(2.2, .32, 6.3, 0, .62, .05, CERNA), kvadr(1.9, 1.5, .2, 0, 1.6, -1.25, CERNA)]
    k += [kvadr(2.16, .82, .1, 0, 1.98, -3.23, SKLO, .045), kvadr(2.44, .34, .22, 0, .72, -3.2, LAKB, .07), kvadr(1.5, .3, .05, 0, 1.2, -3.26, CERNA, .02, 1), kvadr(1.4, .035, .03, 0, 1.24, -3.29, CHROM), kvadr(1.4, .035, .03, 0, 1.14, -3.29, CHROM), kvadr(.5, .12, .02, 0, .72, -3.315, BILA), kvadr(1.7, .16, .4, 0, 2.66, -2.3, CERNA, .05), kvadr(2.0, .2, .05, 0, 1.48, -3.26, LAKB, .015, 1)]
    for s in (-1, 1):
        k += [kvadr(.6, .19, .32, s * .56, 2.7, -2.3, MODRA, .07), kvadr(.36, .22, .08, s * .92, 1.18, -3.25, SVETLO, .045), kvadr(.15, .1, .05, s * .92, .72, -3.31, SVETLO, .02, 1), kvadr(.12, .1, .12, s * .55, 1.02, -3.28, MODRA, .03, 1)]
        k += [kvadr(.03, .72, 1.0, s * X, 1.98, -2.35, SKLO, .012, 1), kvadr(.012, 1.65, .02, s * 1.205, 1.6, -1.72, CERNA), kvadr(.012, 1.65, .02, s * 1.205, 1.6, -2.95, CERNA), kvadr(.03, .035, .18, s * 1.215, 1.52, -1.86, PLAST), kvadr(.02, .2, 1.95, s * 1.2, 1.25, -2.28, LAKB, .008, 1), kvadr(.02, .2, 4.36, s * 1.2, 1.12, 1.08, LAKB, .008, 1), kvadr(.02, .07, 6.3, s * 1.2, .98, .1, (.95, .82, .1, 1), .006, 1)]
        k += [trubka([(s * 1.1, 2.3, -3.1), (s * 1.38, 2.34, -3.28), (s * 1.42, 2.2, -3.3)], .02, CERNA, 5), kvadr(.17, .38, .1, s * 1.43, 2.0, -3.3, CERNA, .04), kvadr(.13, .3, .01, s * 1.43, 2.0, -3.245, SKLO)]
        for z, w in ((-.35, 1.25), (1.08, 1.25), (2.5, 1.1)):
            y0 = 1.9 if abs(z - 2.1) < .9 else 1.85; k.append(kvadr(.03, 1.12, w + .08, s * X, y0, z, CERNA, .01, 1)); k += [kvadr(.035, .105, w, s * 1.205, y0 - .48 + i * .12, z, (.66, .68, .69, .9), .018, 1) for i in range(9)]; k.append(kvadr(.03, .03, w * .7, s * 1.235, y0 - .5, z, CHROM))
        k += [kvadr(.2, .34, .06, s * 1.0, 1.1, 3.33, CERVENA, .025), kvadr(.2, .12, .06, s * 1.0, .82, 3.33, ORANZ, .025), kvadr(.28, .14, .28, s * .9, 2.82, 3.1, MODRA, .05), trubka([(s * .36, 2.98, -1.0), (s * .36, 2.98, 3.4)], .035, CHROM, 6), trubka([(s * .36, 2.98, -.8), (s * .36, 2.76, -.8)], .025, PLAST, 5), trubka([(s * .36, 2.98, 3.0), (s * .36, 2.76, 3.0)], .025, PLAST, 5)]
        for z in N: k += kolo(s * 1.06, z, .5, .3, 18, 6)
    k += [trubka([(-.36, 2.98, -.8 + i * .36), (.36, 2.98, -.8 + i * .36)], .02, CHROM, 5) for i in range(12)]; k += [kvadr(1.5, 1.3, .03, 0, 1.75, 3.33, CERNA, .01, 1)] + [kvadr(1.42, .12, .035, 0, 1.2 + i * .137, 3.335, (.66, .68, .69, .9), .018, 1) for i in range(9)] + [kvadr(2.4, .26, .16, 0, .62, 3.3, LAKB, .05), kvadr(.5, .12, .02, 0, .62, 3.39, BILA)]
    k += [kvadr(.5, .16, 1.6, -.82, 2.84, 1.0, (.62, .63, .64, 1), .04), tocene([(0, -.1), (.2, -.1), (.2, .1), (0, .1)], .82, 2.95, .4, 14, [CERVENA, (.85, .8, .65, 1), CERVENA])]
    return k
def lavicka():
    k = [kvadr(.105, .035, 1.7, x, .455, 0, b, .012, 1) for x, b in ((-.15, HNEDA), (-.02, HNEDA2), (.11, HNEDA))]
    for i, (x, y) in enumerate(((-.235, .60), (-.262, .725), (-.288, .85))): k.append(kvadr(.032, .105, 1.7, x, y, 0, HNEDA2 if i == 1 else HNEDA, .012, 1, 0, 0)); k[-1].data.transform(Matrix.Translation(P(x, y, 0)) @ Matrix.Rotation(-.2, 4, 'Y') @ Matrix.Translation(-P(x, y, 0)))
    for z in (-.66, .66): k += [trubka([(.2, 0, z), (.17, .22, z), (.16, .43, z)], [.026, .022, .02], LITINA, 6), trubka([(-.27, 0, z), (-.2, .2, z), (-.2, .43, z), (-.262, .66, z), (-.318, .92, z)], [.026, .022, .022, .02, .016], LITINA, 6), trubka([(-.21, .425, z), (.17, .425, z)], .02, LITINA, 5), kvadr(.1, .02, .09, .2, .01, z, LITINA), kvadr(.1, .02, .09, -.27, .01, z, LITINA)]
    return k
def lampa():
    S = (.36, .39, .40, .9); k = [trubka([(0, 0, 0), (0, .5, 0), (0, .56, 0), (0, 4.6, 0), (.06, 4.84, 0), (.22, 4.97, 0), (.5, 5.02, 0), (.78, 5.03, 0)], [.095, .09, .066, .046, .042, .038, .034, .032], S, 8)]
    k += [kvadr(.62, .07, .24, 1.05, 5.03, 0, S, .03, 1), kvadr(.5, .02, .18, 1.06, 4.99, 0, (1, .95, .82, 0)), kvadr(.02, .28, .1, .085, .62, 0, LITINA)]; return k
def popelnice():
    V = [(sx * (.235 + .035 * t), .1 + .84 * t, sz * (.24 + .05 * t)) for t in (0, 1) for sx in (-1, 1) for sz in (-1, 1)]; o = srovnej(objekt(V, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], ZEL)); m = o.modifiers.new('b', 'BEVEL'); m.width = .045; m.segments = 2; m.limit_method = 'NONE'; hotovo(o)
    Z2 = (.17, .28, .22, .9); k = [o, kvadr(.6, .05, .64, 0, .955, 0, Z2, .02, 1), kvadr(.56, .09, .58, 0, 1.0, -.01, Z2, .045, 2), trubka([(-.24, 1.0, .34), (.24, 1.0, .34)], .018, CERNA, 6), kvadr(.05, .05, .1, -.22, .98, .31, Z2), kvadr(.05, .05, .1, .22, .98, .31, Z2), kvadr(.2, .13, .012, 0, .66, -.283, (.86, .84, .74, 1))]
    for s in (-1, 1): k.append(tocene([(0, s * -.03), (.1, s * -.03), (.1, s * .03), (.05, s * .034), (0, s * .034)], s * .25, .1, .26, 12, [CERNA, CERNA, CERNA, DISK]))
    return k
ven, nahled = {}, []
for j, f, h in (('autobus', autobus, .55), ('hasici', hasici, .55), ('lavicka', lavicka, .4), ('lampa', lampa, .4), ('popelnice', popelnice, .45)):
    k = f(); ven['v-' + j] = data(k, h); print(j, len(ven['v-' + j]['f'])); nahled.append(k)
json.dump(ven, open(sys.argv[1], 'w'))
if len(sys.argv) > 2:
    s = bpy.context.scene; r = s.render; r.engine = 'CYCLES'; s.cycles.samples = 16; r.resolution_x, r.resolution_y = 1500, 900; s.view_settings.view_transform = 'Standard'; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[1].default_value = .6; l = bpy.data.lights.new('s', 'SUN'); l.energy = 2.5; o = bpy.data.objects.new('s', l); o.rotation_euler = (.6, .3, .4); s.collection.objects.link(o)
    for m in MATY.values(): m.use_nodes = True; b = m['b']; q = m.node_tree.nodes['Principled BSDF']; q.inputs['Base Color'].default_value = (*[x ** 2.2 for x in b[:3]], 1); q.inputs['Roughness'].default_value = .1 if b[3] == .8 else .35 if b[3] == .9 else .7
    for k, (x, z) in zip(nahled, ((-2.6, 1), (1.6, 0), (-1.0, -7.2), (4.2, -3), (.6, -7.4))):
        for o in k: o.location = P(x, 0, z)
    k = bpy.data.cameras.new('k'); k.lens = 42; o = bpy.data.objects.new('k', k); o.location = P(6, 4.2, -14); o.rotation_euler = (P(0, 1.2, -2) - o.location).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o); s.camera = o; r.filepath = sys.argv[2]; bpy.ops.render.render(write_still=True)

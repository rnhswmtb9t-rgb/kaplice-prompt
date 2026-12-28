# Další věci na ulici: kontejner, popelnice na tříděný odpad, piknikový stůl, slunečník, barokní socha, betonový koš, bílá lavice, svodidlo a stolek kavárny.
# Spuštění: python veci2.py VÝSTUP.json [náhled.png]. Barvy (0, 1, 0) a (0, 0, 1) hra přebarví. Pomůcky si půjčuje z veci.py a auta.py.
import os
kde = os.path.dirname(os.path.abspath(__file__)); veci = open(os.path.join(kde, 'veci.py')).read(); __file__ = os.path.join(kde, 'veci.py'); exec(veci.split('ven, nahled = {}')[0])
A, B2 = (0, 1, 0, .9), (0, 0, 1, .9); BILA, OCEL, KAMEN, BETON = (.93, .92, .88, 1), (.66, .69, .7, .9), (.74, .71, .64, 1), (.58, .56, .53, 1)
def svisle(profil, n, b, x=0, z=0, vlna=None):                 # otočí profil [(poloměr, výška)] kolem svislé osy; vlna(úhel, výška) = násobek poloměru
    V, F = [], []; k = len(profil)
    for i in range(n):
        a = i / n * 2 * math.pi
        for r, y in profil: q = r * (vlna(a, y) if vlna else 1); V.append((x + q * math.cos(a), y, z + q * math.sin(a)))
    for i in range(n): F += [(i * k + j, (i + 1) % n * k + j, (i + 1) % n * k + j + 1, i * k + j + 1) for j in range(k - 1)]
    F += [tuple(i * k for i in range(n)), tuple(i * k + k - 1 for i in range(n))]; return srovnej(objekt(V, F, b))
def jehlan(x0, z0, x1, z1, y0, y1, b, zaobli=.05):               # vana: dole užší, nahoře širší
    V = [(sx * (x0 if t < 1 else x1) / 2, y0 if t < 1 else y1, sz * (z0 if t < 1 else z1) / 2) for t in (0, 1) for sx in (-1, 1) for sz in (-1, 1)]
    o = srovnej(objekt(V, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], b)); m = o.modifiers.new('b', 'BEVEL'); m.width = zaobli; m.segments = 2; return hotovo(o)
def oprac(o, trojuh, voxel=.035):                                # sochař: spojí kusy do jednoho a ubere trojúhelníky
    m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = voxel; m = o.modifiers.new('s', 'SMOOTH'); m.iterations = 2; m.factor = .5; hotovo(o); o.data.calc_loop_triangles()
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, trojuh / len(o.data.loop_triangles)); hotovo(o); o.data.materials.clear(); o.data.materials.append(mat(KAMEN)); return o
def spoj(k):
    bpy.ops.object.select_all(action='DESELECT')
    for o in k: o.select_set(True)
    bpy.context.view_layer.objects.active = k[0]; bpy.ops.object.join(); return k[0]

def kontejner():
    k = [jehlan(1.12, .82, 1.3, .98, .16, 1.2, A, .05), kvadr(1.4, .07, 1.08, 0, 1.2, 0, A, .03, 1), kvadr(1.36, .14, 1.02, 0, 1.3, .02, B2, .065, 1), kvadr(1.2, .1, .6, 0, 1.4, .12, B2, .045, 1)]
    for s in (-1, 1): k += [trubka([(s * .69, 1.0, -.3), (s * .75, 1.0, -.25), (s * .75, 1.0, .25), (s * .69, 1.0, .3)], .018, CERNA, 5), kvadr(.05, .8, .03, s * .33, .7, -.485, A, .012, 1), kvadr(.05, .8, .03, s * .33, .7, .485, A, .012, 1)]
    for x in (-.5, .5):
        for z in (-.34, .34): k += [kvadr(.05, .1, .05, x, .17, z, CERNA), tocene([(0, -.025), (.085, -.025), (.085, .025), (0, .025)], x, .085, z, 9, [CERNA, CERNA, CERNA])]
    return k
def popelniceB():
    g = dict(globals()); exec('def popelnice' + veci.split('def popelnice')[1].split('ven, nahled')[0].replace('ZEL)', 'A)').replace('Z2 = (.17, .28, .22, .9)', 'Z2 = A').replace('ZEL', 'A'), g); return g['popelnice']()
def piknik():
    k = [kvadr(1.9, .045, .135, 0, .745, -.3 + i * .15, HNEDA2 if i % 2 else HNEDA, .012, 1) for i in range(5)] + [kvadr(1.9, .045, .135, 0, .45, s * (.65 + d * .15), HNEDA2 if d else HNEDA, .012, 1) for s in (-1, 1) for d in (0, 1)]
    for x in (-.68, .68): k += [trubka([(x, 0, s * .74), (x, .74, s * .2)], .045, HNEDA2, 4) for s in (-1, 1)] + [kvadr(.05, .09, 1.6, x, .41, 0, HNEDA2, .01, 1), kvadr(.05, .08, .7, x, .695, 0, HNEDA2, .01, 1)]
    return k
def slunecnik():
    k = [trubka([(0, 0, 0), (0, 2.75, 0)], .024, BILA, 7), svisle([(.24, 0), (.24, .05), (.06, .09), (.04, .22)], 14, BETON), svisle([(.03, 2.72), (.035, 2.77), (.0, 2.82)], 7, BILA)]; n = 8
    for i in range(n):                                          # klín plachty: mezi žebry se látka trochu prověsí a dole má lem
        a, b, V, F = i / n * 2 * math.pi, (i + 1) / n * 2 * math.pi, [], []; M = 3; radky = ((.03, 2.72), (.5, 2.63), (1.0, 2.47), (1.36, 2.27), (1.375, 2.12))
        for r, y in radky:
            for j in range(M + 1): t = j / M; u = a + (b - a) * t; p = 4 * t * (1 - t); V.append((r * math.cos(u) * (1 - .04 * p), y - .05 * p * r + (.05 * p if y < 2.2 else 0), r * math.sin(u) * (1 - .04 * p)))
        for i2 in range(len(radky) - 1):
            for j in range(M): q = i2 * (M + 1) + j; F.append((q, q + 1, q + M + 2, q + M + 1))
        barvy = (A[:3] + (1,)) if i % 2 else (.95, .94, .9, 1); o = objekt(V, F, barvy); m = o.modifiers.new('t', 'SOLIDIFY'); m.thickness = .012; hotovo(o); srovnej(o); k.append(o)
        k.append(trubka([(0, 2.2, 0), (.62 * math.cos(a), 2.55, .62 * math.sin(a))], .009, BILA, 3))
    return k
def socha():
    roucho = lambda a, y: 1 + (.10 * math.sin(a * 7 + y * 1.4) + .06 * math.sin(a * 11 + 1)) * max(.15, 1 - y / 1.35) + (.12 * max(0, math.cos(a + 1.1)) if y < .9 else 0)
    k = [svisle([(.3, 0), (.29, .1), (.25, .4), (.215, .75), (.19, .95), (.215, 1.15), (.225, 1.28), (.17, 1.38), (.075, 1.43), (.07, 1.5)], 40, KAMEN, 0, 0, roucho)]
    def koule(x, y, z, r, sx=1, sy=1, sz=1): bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=r, location=P(x, y, z), scale=(sx, sz, sy)); o = bpy.context.object; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); o.data.materials.append(mat(KAMEN)); return o
    k += [koule(0, 1.6, -.01, .11, .9, 1.18, 1.0), koule(0, 1.5, -.085, .06, .9, 1.3, .8), koule(0, 1.64, .035, .115, 1, 1.0, .95), koule(-.08, 1.55, .04, .055, 1, 1.5, 1), koule(.08, 1.55, .04, .055, 1, 1.5, 1), koule(0, 1.6, -.12, .02, .7, 1.4, 1)]
    k += [koule(s * .2, 1.31, 0, .095) for s in (-1, 1)]
    k += [trubka([(.22, 1.32, 0), (.33, 1.08, -.06), (.2, 1.02, -.27), (.12, 1.05, -.3)], [.085, .085, .06, .035], KAMEN, 10), trubka([(-.22, 1.32, 0), (-.36, 1.12, -.08), (-.38, 1.32, -.3), (-.38, 1.4, -.36)], [.085, .085, .055, .035], KAMEN, 10)]
    k += [kvadr(.2, .27, .07, .1, 1.12, -.31, KAMEN, .015), trubka([(.33, 1.12, -.05), (.36, .85, -.08), (.31, .5, -.12)], [.09, .1, .03], KAMEN, 8), trubka([(-.2, 1.3, -.08), (.02, 1.0, -.2), (.24, .72, -.2), (.28, .4, -.16)], [.04, .06, .07, .03], KAMEN, 8)]
    k += [trubka([(-.4, .02, -.34), (-.38, 1.95, -.38)], .026, KAMEN, 6), kvadr(.34, .05, .05, -.38, 1.74, -.375, KAMEN), kvadr(.72, .1, .72, 0, .03, 0, KAMEN)]
    return [oprac(spoj(k), 2400, .02)]
def kosBeton():
    k = [svisle([(.27, 0), (.3, .03), (.32, .72), (.335, .76), (.335, .82), (.27, .82), (.26, .6)], 24, BETON, vlna=lambda a, y: 1 + (.02 * math.cos(a * 12) if y < .74 else 0)), svisle([(.255, .74), (.265, .835), (.24, .835), (.235, .62)], 16, CERNA)]; return k
def bilaLavicka():
    k = [kvadr(3, .04, .1, 0, .475, -.12 + i * .12, BILA, .012, 1) for i in range(3)]
    for x in (-1.2, 1.2): k += [trubka([(x, 0, -.13), (x, .43, -.13), (x, .43, .13), (x, 0, .13)], .022, OCEL, 6), kvadr(.12, .012, .06, x, .006, -.13, OCEL), kvadr(.12, .012, .06, x, .006, .13, OCEL)]
    return k
def svodidlo():
    pr = [(.45, .0), (.49, -.012), (.53, .045), (.575, .045), (.615, -.03), (.655, .045), (.70, .045), (.74, -.012), (.78, .0)]; V = [(x, y, -z) for x in (-2.01, 2.01) for y, z in pr]; n = len(pr)
    o = objekt(V, [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)], OCEL); m = o.modifiers.new('t', 'SOLIDIFY'); m.thickness = .012; hotovo(o); srovnej(o)
    return [o] + [kvadr(.07, 1.0, .1, x, .25, .09, (.5, .53, .54, 1)) for x in (-1, 1)]
def stolek():
    TM, DR = (.17, .18, .19, .9), (.6, .37, .22, 1); k = [svisle([(.22, 0), (.22, .02), (.04, .05), (.028, .1), (.028, .68), (.1, .71)], 14, TM), svisle([(.35, .71), (.365, .725), (.35, .745)], 22, (.9, .85, .74, .9)), svisle([(.028, .746), (.045, .755), (.052, .815), (.045, .815), (.03, .77)], 9, BILA, .1, .05), svisle([(.06, .746), (.07, .753)], 10, BILA, .1, .05)]
    for s in (-1, 1):
        k += [svisle([(.18, .43), (.2, .45), (.18, .47)], 14, DR, 0, s * .72)] + [trubka([(x * .1, .43, s * .72 + q * .1), (x * .17, 0, s * .72 + q * .17)], .013, TM, 5) for x in (-1, 1) for q in (-1, 1)]
        k += [trubka([(-.16, .45, s * .82), (-.17, .75, s * .9), (-.1, .86, s * .915), (.1, .86, s * .915), (.17, .75, s * .9), (.16, .45, s * .82)], .014, TM, 5), kvadr(.27, .13, .02, 0, .77, s * .905, DR, .008, 1)]
    return k
ven, nahled = {}, []
for j, f, h in (('kontejner', kontejner, .5), ('popelniceB', popelniceB, .45), ('piknik', piknik, .5), ('slunecnik', slunecnik, .5), ('socha', socha, -.1), ('kosBeton', kosBeton, .5), ('bilaLavicka', bilaLavicka, .4), ('svodidlo', svodidlo, .75), ('stolek', stolek, .5)):
    k = f(); ven['v-' + j] = data(k, h); print(j, len(ven['v-' + j]['f'])); nahled.append(k)
json.dump(ven, open(sys.argv[1], 'w'))
exec('if len(sys.argv) > 2:' + veci.split('if len(sys.argv) > 2:')[1].replace('((-2.6, 1), (1.6, 0), (-1.0, -7.2), (4.2, -3), (.6, -7.4))', '((-4.2, 0), (-3.2, -2.4), (-1.6, -.6), (1.2, 0), (3.3, -1), (-2.1, -3.2), (4.2, -4.4), (0.6, -3.8), (-.6, -3.2))'))

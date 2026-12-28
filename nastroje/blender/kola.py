# Terénní motorka a jízdní kolo, vymyšlené a bez značek. Řídítka jsou zvlášť, aby se ve hře otáčela, stejně jako kola a kliky.
# Souřadnice jako ve hře: y nahoru, předek k −z, metry. Spuštění: python kola.py VÝSTUP.json [náhled.png]
# Barva bodu: bílá se čtvrtým číslem 0.9 = hlavní lak, růžová (1, 0, 1) = druhá barva, obě obarví hra.
import bpy, json, math, os, sys
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'auta.py')).read()
exec(src[:src.index('# stanice =')] + 'VZORY = {}\n' + src[src.index('def data('):src.index('ven = {}; nahled')])      # stejné nástroje jako auta
DRUHA, KOV, TMAVY, HLINIK, PRUZINA, KUZE = (1, 0, 1, 1), (.60, .62, .64, .9), (.16, .165, .175, .9), (.72, .74, .7216, .9), (.72, .12, .08, .9), (.075, .07, .072, 1)

def tah(st, b, uroven=1, n=8, ctverec=2.6, x=0):         # tvar natažený přes průřezy (z, y, polovina šířky, polovina výšky[, posun x])
    V, F = [], []
    for q in st:
        z, y, w, h = q[:4]; dx = x + (q[4] if len(q) > 4 else 0)
        for i in range(n): a = (i + .5) / n * 2 * math.pi; c, s = math.cos(a), math.sin(a); V.append((dx + w * math.copysign(abs(c) ** (2 / ctverec), c), y + h * math.copysign(abs(s) ** (2 / ctverec), s), z))
    for i in range(len(st) - 1): F += [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for j in range(n)]
    F += [tuple(range(n)), tuple((len(st) - 1) * n + j for j in range(n))[::-1]]; o = srovnej(objekt(V, F, b))
    if uroven: m = o.modifiers.new('s', 'SUBSURF'); m.levels = uroven; hotovo(o)
    return o
def trubka(body, r, b, n=7, dilku=4):                    # ohnutá trubka přes body; r může být i seznam
    p = [Vector(q) for q in body]; R = r if isinstance(r, list) else [r] * len(p); L, rr = [], []
    for i in range(len(p) - 1):
        a, c, d, e = p[max(0, i - 1)], p[i], p[i + 1], p[min(len(p) - 1, i + 2)]; k = dilku if len(p) > 2 else 1
        for j in range(k): t = j / k; L.append(.5 * (2 * c + (d - a) * t + (2 * a - 5 * c + 4 * d - e) * t * t + (3 * c - a - 3 * d + e) * t ** 3)); rr.append(R[i] + (R[i + 1] - R[i]) * t)
    L.append(p[-1]); rr.append(R[-1]); V, F = [], []; u = None
    for i, q in enumerate(L):
        d = (L[min(i + 1, len(L) - 1)] - L[max(0, i - 1)]).normalized(); u = (u - d * u.dot(d)).normalized() if u else d.orthogonal().normalized(); w = d.cross(u)
        V += [tuple(q + (u * math.cos(j / n * 6.2832) + w * math.sin(j / n * 6.2832)) * rr[i]) for j in range(n)]
    for i in range(len(L) - 1): F += [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for j in range(n)]
    F += [tuple(range(n)), tuple((len(L) - 1) * n + j for j in range(n))]; return srovnej(objekt(V, F, b))
ob = lambda f: [q for s in (-1, 1) for q in f(s)]

# --- motorka: střed předního kola (0; 0,36; −0,79), zadního (0; 0,36; 0,72), stupačky a řídítka sedí k póze jezdce ve hře ---
def motor_telo():
    k = [tah([(-.44, .93, .055, .05), (-.36, .92, .10, .10), (-.18, .90, .125, .125), (.02, .88, .115, .10), (.16, .87, .08, .05)], LAK), tocene([(0, 0), (.032, 0), (.032, .025), (0, .025)], 0, 0, 0, 10, [TMAVY] * 3)]; k[-1].data.transform(Matrix.Translation(P(0, 1.015, -.2)) @ Matrix.Rotation(math.pi / 2, 4, 'Y'))
    k += ob(lambda s: [tah([(-.60, .78, .012, .10, s * .03), (-.52, .80, .02, .15, s * .025), (-.36, .80, .024, .14, s * .01), (-.18, .80, .022, .095, 0), (.02, .80, .016, .05, -s * .015)], LAK, x=s * .155), tah([(-.46, .69, .014, .10), (-.42, .69, .03, .13), (-.38, .69, .03, .13), (-.35, .69, .014, .10)], TMAVY, x=s * .105)])      # kryty chladičů
    k += [tah([(-.12, .955, .05, .03), (-.02, .945, .075, .04), (.2, .925, .10, .045), (.5, .935, .105, .045), (.76, .97, .085, .035), (.88, .99, .05, .02)], DRUHA), tah([(.5, .895, .075, .02), (.72, .92, .085, .022), (.95, .98, .08, .016), (1.12, 1.03, .06, .010), (1.17, 1.045, .035, .006)], LAK), kvadr(.09, .035, .02, 0, 1.0, 1.10, CERVENA, .008, 1)]
    k += ob(lambda s: [tah([(.18, .76, .012, .05), (.28, .78, .02, .10), (.5, .80, .02, .115), (.68, .86, .014, .06)], BILA, x=s * .125)])
    k += [kvadr(.17, .2, .26, 0, .44, .06, TMAVY, .035), kvadr(.15, .25, .15, 0, .62, -.1, KOV, .02)] + [kvadr(.18, .012, .18, 0, .56 + i * .035, -.1, HLINIK) for i in range(6)] + [kvadr(.12, .07, .13, 0, .775, -.09, TMAVY, .02)]
    k += ob(lambda s: [tocene([(0, s * .125), (.075, s * .125), (.095, s * .105), (.1, s * .06)], 0, .43, .10, 14, [HLINIK, KOV, KOV]), tocene([(0, s * .115), (.05, s * .115), (.065, s * .1), (.065, s * .06)], 0, .47, -.06, 12, [HLINIK, KOV, KOV])])
    k += [tah([(-.24, .335, .09, .02), (-.1, .30, .11, .022), (.2, .30, .10, .022)], KOV, 0)]
    k += ob(lambda s: [trubka([(s * .02, 1.02, -.50), (s * .085, .90, -.30), (s * .10, .76, .02), (s * .095, .56, .22), (s * .08, .38, .20)], .026, HLINIK), trubka([(s * .09, .80, -.02), (s * .085, .86, .35), (s * .06, .92, .78)], .014, TMAVY, 6), trubka([(s * .09, .56, .22), (s * .08, .72, .5), (s * .065, .90, .68)], .012, TMAVY, 6)]) + [trubka([(0, .98, -.52), (0, .62, -.34), (0, .36, -.22)], .024, HLINIK)]
    k += ob(lambda s: [tah([(.2, .42, .018, .03), (.42, .40, .016, .035), (.68, .365, .013, .024), (.78, .36, .012, .024)], HLINIK, 1, x=s * .085), trubka([(s * .085, .35, .09), (s * .2, .345, .10)], .012, TMAVY, 6), kvadr(.085, .016, .06, s * .215, .35, .10, KOV, .005, 1)])      # kyvná vidlice a stupačky
    k += [trubka([(0, .80, .30), (0, .47, .27)], .017, KOV, 8), trubka([(.068 * math.cos(i * .9) * .55, .76 - i * .0085, .297 + .068 * math.sin(i * .9) * .55 - i * .0008) for i in range(30)], .008, PRUZINA, 5, 1)]
    k += [trubka([(.02, .70, -.17), (.06, .60, -.30), (.12, .44, -.30), (.15, .42, -.12), (.155, .52, .12), (.15, .64, .32)], .021, KOV, 8), trubka([(.15, .64, .32), (.155, .69, .42), (.16, .76, .62), (.16, .82, .84)], [.024, .05, .052, .04], HLINIK, 10), trubka([(.16, .82, .84), (.16, .825, .855)], [.04, .025], TMAVY, 10)]
    k += [trubka([(-.105, .505, .13), (-.105, .43, .72)], .007, TMAVY, 4), trubka([(-.105, .39, .13), (-.105, .29, .72)], .007, TMAVY, 4), tocene([(.045, -.108), (.05, -.104), (.045, -.1)], 0, .44, .13, 10, [KOV, KOV])]
    return k
def motor_ridici():                                      # předek: vidlice, řídítka, blatník a světlo
    nahoru = lambda y: -.79 + (y - .36) * .29 / .72; k = []
    k += ob(lambda s: [trubka([(s * .095, .33, nahoru(.33) - .01), (s * .095, .74, nahoru(.74))], .03, HLINIK, 9), trubka([(s * .095, .72, nahoru(.72)), (s * .095, 1.08, nahoru(1.08))], .023, KOV, 9), kvadr(.05, .07, .06, s * .09, .36, -.79, TMAVY, .01, 1), kvadr(.018, .30, .075, s * .118, .53, nahoru(.53) - .012, LAK, .01, 1, -.38)])
    k += [kvadr(.25, .035, .08, 0, .80, nahoru(.80) + .01, TMAVY, .012, 1), kvadr(.24, .03, .08, 0, 1.055, nahoru(1.055) + .01, TMAVY, .012, 1), trubka([(0, .82, nahoru(.82) + .045), (0, 1.05, nahoru(1.05) + .045)], .026, HLINIK, 8)]
    k += [trubka([(-.41, 1.165, -.39), (-.27, 1.17, -.43), (-.14, 1.10, -.49), (.14, 1.10, -.49), (.27, 1.17, -.43), (.41, 1.165, -.39)], .012, KOV, 7), trubka([(-.2, 1.15, -.458), (.2, 1.15, -.458)], .018, DRUHA, 7)]
    k += ob(lambda s: [trubka([(s * .29, 1.17, -.425), (s * .415, 1.165, -.388)], .019, GUMA, 8), trubka([(s * .27, 1.165, -.46), (s * .39, 1.15, -.46)], .006, KOV, 5), tah([(-.54, 1.15, .06, .02, s * .0), (-.525, 1.15, .085, .05), (-.505, 1.15, .06, .03)], LAK, 1, x=s * .345), trubka([(s * .26, 1.17, -.44), (s * .29, 1.16, -.51)], .008, TMAVY, 5)])      # rukojeti, páčky a chrániče rukou
    k += [tah([(-.72, .98, .05, .05), (-.705, .985, .105, .12), (-.665, .99, .125, .145), (-.61, 1.0, .10, .12), (-.58, 1.0, .06, .06)], LAK), tah([(-.725, .955, .035, .02), (-.722, .955, .065, .04), (-.70, .955, .07, .045)], SVETLO), kvadr(.14, .055, .012, 0, 1.055, -.708, BILA, .01, 1, .15)]
    k += [tah([(-1.22, .77, .035, .006), (-1.15, .80, .06, .010), (-.98, .835, .075, .014), (-.80, .85, .085, .018), (-.62, .83, .08, .014), (-.44, .775, .055, .008)], LAK)]
    return k
def motor_kolo(jemne=True):
    n = 26 if jemne else 12; k = [tocene([(.275, -.045), (.32, -.052), (.35, -.035), (.355, 0), (.35, .035), (.32, .052), (.275, .045)], 0, 0, 0, n, [GUMA] * 6), tocene([(.255, -.03), (.28, -.042), (.28, .042), (.255, .03), (.255, -.03)], 0, 0, 0, n, [KOV] * 4), tocene([(0, -.07), (.035, -.07), (.03, 0), (.035, .07), (0, .07)], 0, 0, 0, 8, [TMAVY] * 4)]
    if jemne:
        for i in range(24):
            for s in ((-.028, .028) if i % 2 else (-.045, 0, .045)): q = kvadr(.03, .016, .035, s, 0, 0, GUMA); q.data.transform(Matrix.Rotation(i / 24 * 6.2832, 4, 'X') @ Matrix.Translation(P(0, .352 if abs(s) < .04 else .335, 0))); k.append(q)
        for i in range(20): a = i / 20 * 6.2832; d = .5 * (1 if i % 4 < 2 else -1); s = .045 * (1 if i % 2 else -1); k.append(trubka([(s, .03 * math.cos(a + d), .03 * math.sin(a + d)), (0, .262 * math.cos(a), .262 * math.sin(a))], .0035, HLINIK, 3))
        k.append(tocene([(.065, .058), (.115, .058), (.115, .062), (.065, .062), (.065, .058)], 0, 0, 0, 18, [HLINIK] * 4))
    else: k += [kvadr(.012, .5, .02, 0, 0, 0, HLINIK, 0, 2, a) for a in (0, 1.047, 2.094)]
    return k

# --- kolo: přední osa (0; 0,34; −0,56), zadní (0; 0,34; 0,52), střed šlapání (0; 0,36; 0,05) ---
def kolo_ram():
    k = [trubka([(0, .36, .05), (0, .86, .22)], .019, LAK, 9), trubka([(0, .37, .04), (0, .80, -.42)], .024, LAK, 9), trubka([(0, .77, .19), (0, .89, -.395)], .017, LAK, 9), trubka([(0, .775, -.43), (0, .925, -.385)], .024, LAK, 9)]
    k += ob(lambda s: [trubka([(s * .02, .77, .19), (s * .055, .62, .32), (s * .06, .34, .52)], .010, LAK, 6), trubka([(s * .03, .36, .07), (s * .055, .35, .25), (s * .06, .34, .52)], .011, LAK, 6)])
    k += [trubka([(0, .82, .205), (0, .90, .235)], .014, HLINIK, 8), tah([(-.02, .925, .018, .015), (.08, .925, .028, .018), (.2, .925, .065, .024), (.32, .93, .078, .026), (.37, .935, .06, .016)], KUZE), kvadr(.05, .03, .02, 0, .86, .28, CERVENA, .008, 1), tocene([(0, -.045), (.025, -.045), (.025, .045), (0, .045)], 0, .36, .05, 8, [TMAVY] * 3)]
    k += [trubka([(.035, .452, .05), (.035, .375, .52)], .005, TMAVY, 4), trubka([(.035, .268, .05), (.035, .305, .52)], .005, TMAVY, 4), trubka([(.045, .30, .54), (.045, .24, .555)], .012, TMAVY, 5), tocene([(.0, .036), (.045, .036), (.045, .03), (.0, .03)], 0, .34, .52, 12, [KOV] * 3)]
    return k
def kolo_ridici():
    k = ob(lambda s: [trubka([(s * .05, .34, -.56), (s * .055, .62, -.475), (s * .045, .74, -.43)], .014, LAK, 7), trubka([(s * .27, 1.03, -.30), (s * .16, 1.035, -.335)], .017, GUMA, 8), trubka([(s * .15, 1.03, -.35), (s * .25, 1.0, -.36)], .005, KOV, 5)])
    k += [kvadr(.13, .045, .05, 0, .755, -.436, LAK, .015, 2), trubka([(0, .92, -.386), (0, .99, -.365)], .02, TMAVY, 8), trubka([(0, .985, -.36), (0, 1.0, -.41)], .017, TMAVY, 7), trubka([(-.27, 1.03, -.30), (-.13, 1.03, -.345), (0, 1.0, -.405), (.13, 1.03, -.345), (.27, 1.03, -.30)], .012, KOV, 7)]
    k += [tocene([(0, 0), (.032, 0), (.038, .02), (.02, .06), (0, .065)], 0, 0, 0, 10, [SVETLO, KOV, TMAVY, TMAVY])]; k[-1].data.transform(Matrix.Translation(P(0, .93, -.43)) @ Matrix.Rotation(-math.pi / 2, 4, 'Z')); return k
def kolo_kolo(jemne=True):
    n = 28 if jemne else 12; k = [tocene([(.305, -.014), (.325, -.021), (.34, 0), (.325, .021), (.305, .014)], 0, 0, 0, n, [GUMA] * 4), tocene([(.292, -.012), (.31, -.014), (.31, .014), (.292, .012), (.292, -.012)], 0, 0, 0, n, [HLINIK] * 4), tocene([(0, -.05), (.018, -.05), (.014, 0), (.018, .05), (0, .05)], 0, 0, 0, 7, [KOV] * 4)]
    for i in range(18 if jemne else 6): a = i / (18 if jemne else 6) * 6.2832; s = .035 * (1 if i % 2 else -1); k.append(trubka([(s, .016 * math.cos(a + 1.2), .016 * math.sin(a + 1.2)), (0, .295 * math.cos(a), .295 * math.sin(a))], .0025, HLINIK, 3))
    return k
def kolo_kliky():                                        # převodník, kliky a pedály; střed otáčení v počátku, pravá klika dolů
    k = [tocene([(.055, .036), (.092, .036), (.092, .03), (.055, .03), (.055, .036)], 0, 0, 0, 20, [KOV] * 4)] + [kvadr(.006, .16, .016, .033, 0, 0, KOV, 0, 2, a) for a in (0, 1.047, 2.094)]
    for s in (-1, 1): k += [trubka([(s * .06, 0, 0), (s * .075, -s * .17, 0)], .011, HLINIK, 6), kvadr(.095, .02, .075, s * .125, -s * .17, 0, TMAVY, .006, 1)]
    return k

ven = {}; vse = {'motorka': motor_telo, 'motorka-predek': motor_ridici, 'motorka-kolo': motor_kolo, 'kolo-ram': kolo_ram, 'kolo-predek': kolo_ridici, 'kolo-kolo': kolo_kolo, 'kolo-kliky': kolo_kliky}; hot = {}
for j, f in vse.items(): hot[j] = f(); ven[j] = data(hot[j]); print(j, len(ven[j]['f']))
def zjednodus(kusy, cil):                                # vzdálená verze: méně trojúhelníků, stejné barvy
    k = []
    for o in kusy:
        q = o.copy(); q.data = o.data.copy(); bpy.context.scene.collection.objects.link(q); n = len(q.data.polygons)
        if n > 14: m = q.modifiers.new('d', 'DECIMATE'); m.ratio = cil; hotovo(q)
        k.append(q)
    d = data(k, .45); [bpy.data.objects.remove(q) for q in k]; return d
for j, c in (('motorka', .2), ('motorka-predek', .2), ('kolo-ram', .3), ('kolo-predek', .3)): ven[j + '-m'] = zjednodus(hot[j], c); print(j + '-m', len(ven[j + '-m']['f']))
for j, f in (('motorka-kolo', motor_kolo), ('kolo-kolo', kolo_kolo)): q = f(False); ven[j + '-m'] = data(q); print(j + '-m', len(ven[j + '-m']['f'])); [bpy.data.objects.remove(o) for o in q]
json.dump(ven, open(sys.argv[1], 'w'))
if len(sys.argv) > 2:
    s = bpy.context.scene; r = s.render; r.engine = 'CYCLES'; s.cycles.samples = 24; r.resolution_x, r.resolution_y = 1500, 800; s.view_settings.view_transform = 'Standard'; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; q = w.node_tree.nodes['Background'].inputs; q[0].default_value = (.7, .8, 1, 1); q[1].default_value = .8; l = bpy.data.lights.new('s', 'SUN'); l.energy = 3; o = bpy.data.objects.new('s', l); o.rotation_euler = (.6, -.5, 0); s.collection.objects.link(o)
    for m in MATY.values(): m.use_nodes = True; b = tuple(m['b']); q = m.node_tree.nodes['Principled BSDF']; q.inputs['Base Color'].default_value = (*((.85, .2, .02) if b == LAK else (.03, .1, .35) if b == DRUHA else b[:3]), 1); q.inputs['Roughness'].default_value = .3 if b[3] == .9 else .7
    def dej(j, x, y, z):
        for o in hot[j]: q = o.copy(); q.location = P(x, y, z); s.collection.objects.link(q)
    for j, z in (('motorka', 0), ('motorka-predek', 0)): dej(j, 0, 0, z)
    dej('motorka-kolo', 0, .36, -.79); dej('motorka-kolo', 0, .36, .72)
    for j in ('kolo-ram', 'kolo-predek'): dej(j, 0, 0, 2.6)
    dej('kolo-kolo', 0, .34, 2.04); dej('kolo-kolo', 0, .34, 3.12); dej('kolo-kliky', 0, .36, 2.65)
    for o in [q for v in hot.values() for q in v]: o.hide_render = True
    for o in s.collection.objects:
        if o.location.length > 0 or o.name.split('.')[0] in (): o.hide_render = False
    dej('motorka', 0, 0, 0); dej('motorka-predek', 0, 0, 0)
    for o in list(s.collection.objects)[-len(hot['motorka']) - len(hot['motorka-predek']):]: o.hide_render = False
    k = bpy.data.cameras.new('k'); k.lens = 50; o = bpy.data.objects.new('k', k); o.location = P(4.8, 1.7, -.6); o.rotation_euler = (P(0, .55, 1.15) - o.location).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o); s.camera = o; r.filepath = sys.argv[2]; bpy.ops.render.render(write_still=True)

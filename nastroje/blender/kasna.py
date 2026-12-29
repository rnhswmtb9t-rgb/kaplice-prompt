# Kašna na náměstí podle fotek z Wikimedia: kamenná vana ze svisle spojených desek, profilovaný okraj, sloup s chrliči, jehlanec a korouhvička. K ní dlažební kostky kolem dokola.
# Spuštění: python kasna.py VÝSTUP.json [náhled.png]. Pomůcky si půjčuje z veci2.py. Rozměry (A, B, výška) musí sedět se src/kasna.ts.
import os
kde = os.path.dirname(os.path.abspath(__file__)); v2 = open(os.path.join(kde, 'veci2.py')).read(); __file__ = os.path.join(kde, 'veci2.py'); exec(v2.split('def kontejner')[0])
import random
random.seed(4); KA, SV, TM, ZEL, ZLATO = (.70, .665, .585, 1), (.76, .725, .645, 1), (.6, .57, .5, 1), (.16, .17, .18, .9), (.93, .66, .14, .9); A0, B0, V0 = 1.92, 1.83, 1.25
def deska(s, v, h, x, y, z, b, n, m, ry=0, zaobli=.025):        # kamenná deska rozdělená na síť, ať se na ní dá malovat špína
    bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; me = o.data; import bmesh; bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if abs(e.verts[0].co.x - e.verts[1].co.x) > .5], cuts=n, use_grid_fill=True); bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) > .5], cuts=m, use_grid_fill=True)
    for q in bm.verts: q.co = Vector((q.co.x * s, q.co.y * h, q.co.z * v))
    bm.to_mesh(me); bm.free(); o.rotation_euler = (0, 0, ry); o.location = P(x, y, z); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); me.materials.append(mat(b)); w = o.modifiers.new('b', 'BEVEL'); w.width = zaobli; w.segments = 2; w.limit_method = 'ANGLE'; w.angle_limit = .8; return hotovo(o)
def ram(profil, a, b, barva, n=5):                              # profil [(ven, výška)] obtočený kolem obdélníku se zkosenými rohy
    V, F = [], []; k = len(profil); rohy = []
    for sx, sz in ((1, 1), (-1, 1), (-1, -1), (1, -1)): rohy.append((sx, sz))
    body = []
    for i, (sx, sz) in enumerate(rohy):
        ex, ez = rohy[(i + 1) % 4]
        for t in range(n): body.append((sx + (ex - sx) * t / n, sz + (ez - sz) * t / n))
    for x, z in body:
        for o, y in profil: V.append((x * (a + o), y, z * (b + o)))
    N = len(body)
    for i in range(N): F += [(i * k + j, ((i + 1) % N) * k + j, ((i + 1) % N) * k + (j + 1) % k, i * k + (j + 1) % k) for j in range(k)]
    return srovnej(objekt(V, F, barva))
def kasna():
    k = []; T = .3
    for s in (-1, 1):                                          # každá strana ze dvou desek, uprostřed spára
        for d in (-1, 1):
            k.append(deska(A0 - .012, V0 - .1, T, d * A0 / 2, (V0 - .1) / 2, s * (B0 - T / 2), KA if s * d > 0 else SV, 3, 4))
            k.append(deska(B0 - T - .006, V0 - .1, T, s * (A0 - T / 2), (V0 - .1) / 2, d * (B0 - T) / 2, SV if s * d > 0 else KA, 3, 4, math.pi / 2))
        k += [kvadr(.2, .035, .012, 0, .82, s * (B0 + .003), ZEL), kvadr(.2, .035, .012, 0, .34, s * (B0 + .003), ZEL), kvadr(.012, .035, .2, s * (A0 + .003), .82, 0, ZEL), kvadr(.012, .035, .2, s * (A0 + .003), .34, 0, ZEL)]      # železné skoby
    k.append(ram([(-.34, V0 + .02), (-.33, V0 - .12), (-.02, V0 - .16), (.02, V0 - .13), (.025, V0 - .1), (.055, V0 - .085), (.075, V0 - .05), (.075, V0 + .015), (.05, V0 + .04), (-.31, V0 + .045)], A0, B0, SV))
    k.append(ram([(-.1, -.3), (-.1, .13), (.36, .13), (.4, .1), (.4, -.3)], A0, B0, TM))      # stupeň kolem vany
    k.append(kvadr(2 * A0 - .4, .12, 2 * B0 - .4, 0, .76, 0, (.33, .42, .41, 1)))
    # Sloup: patka, dřík s výplněmi, římsa, jehlanec, koule
    k += [deska(.72, .5, .72, 0, .72, 0, TM, 2, 2), deska(.58, 1.1, .58, 0, 1.4, 0, KA, 2, 6), ram([(0, 1.86), (.05, 1.89), (.05, 1.93), (.1, 1.96), (.16, 1.99), (.16, 2.05), (.12, 2.08), (0, 2.08)], .29, .29, SV, 2), kvadr(.6, .1, .6, 0, 2.02, 0, SV)]
    V, F = [], []; rad = ((.36, 2.06), (.345, 2.16), (.25, 2.5), (.19, 2.8), (.14, 3.06))
    for r, y in rad: V += [(r * sx, y, r * sz) for sx, sz in ((1, 1), (-1, 1), (-1, -1), (1, -1))]
    for i in range(len(rad) - 1): F += [(i * 4 + j, i * 4 + (j + 1) % 4, i * 4 + 4 + (j + 1) % 4, i * 4 + 4 + j) for j in range(4)]
    o = srovnej(objekt(V, F + [(0, 1, 2, 3), (16, 17, 18, 19)], KA)); m = o.modifiers.new('b', 'BEVEL'); m.width = .02; m.segments = 2; m.limit_method = 'ANGLE'; m.angle_limit = .8; k.append(hotovo(o))
    k += [svisle([(.1, 3.05), (.17, 3.09), (.175, 3.13), (.11, 3.16), (.09, 3.18), (.135, 3.24), (.15, 3.31), (.12, 3.39), (.04, 3.43)], 16, SV)]
    for i in range(4):                                         # chrlič: kamenná růžice a trubka
        c, s = math.cos(i * math.pi / 2), math.sin(i * math.pi / 2); R = lambda x, y, z: (x * c + z * s, y, -x * s + z * c)
        ruz = svisle([(.0, 0), (.05, .035), (.085, .03), (.125, .012), (.14, 0)], 24, SV, vlna=lambda a, y: 1 + .1 * math.cos(a * 8))
        for q in ruz.data.vertices: x, y, z = q.co.x, q.co.z, -q.co.y; q.co = P(*R(x, 1.6 + z, .287 + y))
        k += [srovnej(ruz), trubka([R(0, 1.6, .3), R(0, 1.605, .42), R(0, 1.585, .5)], .026, ZEL, 8), trubka([R(0, 1.6, .3), R(0, 1.6, .345)], .045, ZEL, 8)]
        V = [R(x, y, .2985 + .002) for x, y in ((-.18, 1.02), (.18, 1.02), (.18, 1.36), (-.18, 1.36))]; k.append(ram_vypln(R))
    # Korouhvička: tyč, kované kudrlinky, zlatý praporek a šipka
    k += [trubka([(0, 3.4, 0), (0, 4.45, 0)], [.018, .01], ZEL, 7), svisle([(.0, 4.43), (.03, 4.47), (.0, 4.53)], 8, ZLATO), svisle([(.0, 3.58), (.035, 3.62), (.0, 3.66)], 8, ZLATO)]
    for s in (-1, 1): k.append(trubka([(0, 3.7, 0), (s * .1, 3.72, 0), (s * .15, 3.79, 0), (s * .11, 3.85, 0), (s * .06, 3.81, 0)], .009, ZEL, 5))
    pr = [(.0, 3.98), (-.12, 4.0), (-.24, 3.97), (-.36, 4.0), (-.3, 4.07), (-.36, 4.14), (-.24, 4.12), (-.12, 4.15), (0, 4.13)]; n = len(pr); o = objekt([(x, y, .025 * math.sin(x * 14)) for x, y in pr], [tuple(range(n))], ZLATO); m = o.modifiers.new('t', 'SOLIDIFY'); m.thickness = .014; k.append(srovnej(hotovo(o)))
    o = objekt([(0, 4.03, 0), (.16, 4.03, 0), (.16, 3.99, 0), (.27, 4.06, 0), (.16, 4.13, 0), (.16, 4.09, 0), (0, 4.09, 0)], [tuple(range(7))], ZLATO); m = o.modifiers.new('t', 'SOLIDIFY'); m.thickness = .014; k.append(srovnej(hotovo(o)))
    return k
def ram_vypln(R):                                              # vystouplý rámeček na dříku
    b, tl = [(-.19, 1.03), (.19, 1.03), (.19, 1.4), (-.19, 1.4)], .022; V, F = [], []
    for o, z in ((0, .29), (.006, .303), (tl, .303), (tl + .006, .29)):
        for x, y in b: V.append(R(x - o * (1 if x > 0 else -1), y - o * (1 if y > 1.2 else -1), z))
    for i in range(3): F += [(i * 4 + j, i * 4 + (j + 1) % 4, i * 4 + 4 + (j + 1) % 4, i * 4 + 4 + j) for j in range(4)]
    return srovnej(objekt(V, F, SV))
def dlazba():                                                   # pás kostek kolem kašny, sotva nad dlažbou náměstí
    k = [ram([(.3, -.1), (.3, -.005), (.7, -.005), (1.1, -.005), (1.5, -.005), (1.5, -.1)], A0, B0, (.47, .455, .43, 1), 8)]; V, F, KR = [], [], .17; OD = ((.76, .74, .7, 1), (.7, .68, .645, 1), (.655, .645, .62, 1), (.73, .695, .64, 1)); h = {b: ([], []) for b in OD}
    X, Z = A0 + 1.5, B0 + 1.5; nx, nz = int(2 * X / KR), int(2 * Z / KR)
    for i in range(nx):
        for j in range(nz):
            x, z = (i + .5) / nx * 2 * X - X, (j + .5) / nz * 2 * Z - Z
            if abs(x) < A0 + .42 and abs(z) < B0 + .42: continue
            b = random.choice(OD); V, F = h[b]; q = len(V); r = KR * .43; u = random.uniform(-.1, .1); y = .022 + random.uniform(0, .008); x += random.uniform(-.008, .008); z += random.uniform(-.008, .008)
            for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1)): a, c = sx * r, sz * r; V.append((x + a * math.cos(u) - c * math.sin(u), y, z + a * math.sin(u) + c * math.cos(u)))
            F.append((q, q + 3, q + 2, q + 1))
    for b, (V, F) in h.items(): k.append(objekt(V, F, b))
    k.append(ram([(1.5, -.1), (1.5, .03), (1.62, .03), (1.62, -.1)], A0, B0, (.78, .755, .7, 1), 8)); return k
def spina(d):                                                   # šmouhy: dole vlhko, pod okrajem stékance, jinde jemné skvrny
    sum_ = lambda x, y, z: .5 + .25 * math.sin(x * 5.1 + math.sin(z * 3.7) * 2 + y * 2.3) + .25 * math.sin(z * 6.3 + math.sin(y * 4.1) * 1.7 - x * 1.9)
    for w, c in zip(d['v'], d['c']):
        if c[3] != 1 or c[0] < .4: continue
        x, z, y = w[0], w[1], w[2]; s = .93 + .1 * sum_(x, y, z); vana = max(abs(x) / A0, abs(z) / B0) > .8 and y < V0 - .1
        if vana: s *= 1 - .2 * max(0, 1 - y / .4) - .16 * max(0, (y - .75) / .4) * (.3 + sum_(x * 2.1, 0, z * 2.1))
        mech = max(0, sum_(x * 1.3 + 2, y * .6, z * 1.3) - .62) * (.8 if vana else .12) * max(0, 1 - y / .9); c[0] *= s * (1 - .3 * mech); c[1] *= s * (1 - .12 * mech); c[2] *= s * .98 * (1 - .5 * mech)
    return d
ven, nahled = {}, []
for j, f, h in (('kasna', kasna, .62), ('kasnaDlazba', dlazba, .8)): k = f(); ven['v-' + j] = spina(data(k, h)) if j == 'kasna' else data(k, h); print(j, len(ven['v-' + j]['f'])); nahled.append(k)
json.dump(ven, open(sys.argv[1], 'w'))

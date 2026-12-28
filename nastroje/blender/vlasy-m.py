# Zjednodušené účesy, vousy a těla pro kolemjdoucí (je jich na ulici hodně najednou). Přípona -m = zblízka, -d = z dálky.
# Spuštění: python vlasy-m.py vlasy.json postavy.json vlasy-m.json
import bpy, json, sys
import numpy as np
D = {**json.load(open(sys.argv[1])), **json.load(open(sys.argv[2]))}; ven = {}
ZBLIZKA = {'vl-kratke': 140, 'vl-patka': 160, 'vl-mikado': 160, 'vl-dlouhe': 270, 'vl-culik': 170, 'vl-drdol': 180, 'vl-kudrny': 200, 'vl-holo': 70, 'vl-plnovous': 110, 'vl-knir': 40, 'trup': 300}
ZDALEKA = {'vl-kratke': 60, 'vl-patka': 64, 'vl-mikado': 64, 'vl-dlouhe': 70, 'vl-culik': 74, 'vl-drdol': 80, 'vl-kudrny': 80, 'vl-holo': 40, 'hlava': 130, 'trup': 90, 'boky': 40, 'noha': 48, 'bota': 40, 'rukav': 44, 'dlan': 26, 'lytko': 48, 'nohavice': 36, 'paze': 36, 'rukavek': 36, **{'vl-' + j: 90 for j in ('jezek', 'culiky', 'afro', 'ciro', 'fade', 'undercut', 'pompadur', 'mulet', 'hribek', 'vlny', 'dredy', 'tocena', 'plnovous')}}
for j, troj, kon in [(j, n, '-m' if j != 'trup' else '-s') for j, n in ZBLIZKA.items()] + [(j, n, '-d') for j, n in ZDALEKA.items()]:
    h = D[j]; me = bpy.data.meshes.new(j); me.from_pydata(h['v'], [], h['f']); a = me.color_attributes.new('c', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([np.array(h['c']), np.ones((len(h['v']), 1))], 1).ravel())
    o = bpy.data.objects.new(j, me); bpy.context.scene.collection.objects.link(o); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, troj / len(h['f'])); m.use_collapse_triangulate = True; bpy.context.view_layer.update()
    q = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); v = [list(x.co) for x in q.vertices]
    ven[j + kon] = {'v': np.round(v, 5).tolist(), 'n': np.round([list(x.normal) for x in q.vertices], 3).tolist(), 'uv': [[0, 0]] * len(v), 'c': np.round([list(x.color)[:3] for x in q.color_attributes[0].data], 3).tolist(), 'f': [list(p.vertices) for p in q.polygons]}; print(j + kon, len(q.polygons), len(v))
json.dump(ven, open(sys.argv[3], 'w'))

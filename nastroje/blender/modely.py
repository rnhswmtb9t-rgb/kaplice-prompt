# Zabalí modely z Blenderu (JSON) do jednoho malého souboru, kterému rozumí hra (src/modely.ts).
# Spuštění: python modely.py VÝSTUP.bin SOUBOR.json…      Osy: v Blenderu míří nahoru z, ve hře y (x, z, −y).
import json, struct, sys
import numpy as np
hl, data = {}, b''
for f in sys.argv[2:]:
    for j, m in json.load(open(f)).items():
        v, n, uv, c, t = (np.array(m[k], float) for k in ('v', 'n', 'uv', 'c', 'f')); v, n = (np.stack([q[:, 0], q[:, 2], -q[:, 1]], 1) for q in (v, n)); mer = float(np.abs(v).max()); umer = max(1.0, float(np.abs(uv).max())); c = np.concatenate([c, np.ones((len(c), 4 - c.shape[1]))], 1); assert len(v) < 65536
        kusy = [np.round(v / mer * 32767).astype('<i2'), np.round(np.concatenate([n, np.zeros((len(n), 1))], 1) * 127).astype('i1'), np.round(uv / umer * 32767).astype('<i2'), np.round(np.clip(c, 0, 1) * 255).astype('u1'), t.astype('<u2')]; od = []
        for k in kusy: data += b'\0' * (-len(data) % 4); od.append(len(data)); data += k.tobytes()
        hl[j] = {'n': len(v), 't': int(t.size), 'mer': mer, 'umer': umer, 'od': od}
h = json.dumps(hl, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); open(sys.argv[1], 'wb').write(struct.pack('<I', len(h)) + h + data); print({k: q['t'] // 3 for k, q in hl.items()}, len(data) // 1024, 'kB')

# Měkké světlo pro celé město: kolik oblohy je vidět u země a ve výšce oken. Náměstí má jemnější verzi z Blenderu (svetlo.py).
# python3 svetlo-mesto.py plochy.bin → data/vzhled/svetlo-mesto.webp (dvě patra pod sebou) a data/vzhled/trava-mesto.webp
import sys, numpy as np
from PIL import Image
d = open(sys.argv[1], 'rb').read(); x0, z0, w, h = (int(q) for q in np.frombuffer(d[:16], '<i4')); n = w * h
zel = np.frombuffer(d[16:16 + n], 'u1').reshape(h, w).copy(); v = np.frombuffer(d[16 + n:16 + 2 * n], 'u1').reshape(h, w).astype('f4') / 6; st = np.frombuffer(d[16 + 2 * n:], '<i2').reshape(-1, 4)
zel[v > 0] = 0; Image.fromarray(zel * 255).save('data/vzhled/trava-mesto.webp', lossless=True, method=6)
def okno(a, dx, dz):      # hodnota o (dx, dz) metrů vedle
    o = np.zeros_like(a); o[max(0, -dz):h - max(0, dz), max(0, -dx):w - max(0, dx)] = a[max(0, dz):h - max(0, -dz), max(0, dx):w - max(0, -dx)]; return o
SMERU, DAL = 16, [1, 2, 3.2, 5, 7.5, 11, 16, 24]; ven = []
for y in (0.1, 4.0):
    vid = np.zeros_like(v)
    for i in range(SMERU):
        a = (i + 0.5) / SMERU * 2 * np.pi; t = np.zeros_like(v)
        for r in DAL: np.maximum(t, (okno(v, round(np.cos(a) * r), round(np.sin(a) * r)) - y) / r, out=t)
        vid += 1 / (1 + t * t)
    vid /= SMERU; uvnitr = v > y + 0.6
    # Uvnitř domů převezme hodnotu od nejbližšího místa venku, aby stěny měly správné světlo
    for _ in range(4):
        s = np.zeros_like(v); k = np.zeros_like(v); venku = (~uvnitr).astype('f4')
        for dx, dz in ((1, 0), (-1, 0), (0, 1), (0, -1)): s += okno(vid * venku, dx, dz); k += okno(venku, dx, dz)
        jde = uvnitr & (k > 0); vid[jde] = s[jde] / k[jde]; uvnitr &= ~jde
    vid[uvnitr] = 0.6; ven.append(vid)
# Pod korunami stromů je šero
koruny = np.zeros_like(v)
for a, b, _, q in st:
    x, z, V = a / 10 - x0, -b / 10 - z0, (abs(int(q)) >> 1) / 10; R = V * (0.2 if q < 0 or (abs(int(q)) & 1) else 0.34); r = int(R) + 2; X, Z = int(x), int(z)
    if X < r or Z < r or X >= w - r - 1 or Z >= h - r - 1: continue
    gx, gz = np.meshgrid(np.arange(X - r, X + r + 1) + 0.5 - x, np.arange(Z - r, Z + r + 1) + 0.5 - z); e = np.clip(1.15 - np.hypot(gx, gz) / max(R, 0.7), 0, 1); s = koruny[Z - r:Z + r + 1, X - r:X + r + 1]; np.maximum(s, np.minimum(1, e * 1.6), out=s)
ven[0] = np.where(v > 0, ven[0], ven[0] * (1 - 0.48 * koruny))
N = 2048; o = np.vstack([np.asarray(Image.fromarray(np.clip(q * 255, 90, 255).astype('u1')).resize((N, N), Image.LANCZOS)) for q in ven]); Image.fromarray(o).save('data/vzhled/svetlo-mesto.webp', quality=60, method=6); print(x0, z0, w, h, o.mean(axis=1)[[100, 3000]])

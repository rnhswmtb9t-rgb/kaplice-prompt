# Z fotky domu č. p. 215 (Sandik, Wikimedia Commons, CC BY-SA 4.0) udělá narovnanou dvoubarevnou kresbu sgrafit.
# Spuštění: python3 nastroje/sgrafito.py <fotka.jpg>   Výsledek: data/sgrafito.webp (také CC BY-SA 4.0)
import sys
import numpy as np
from PIL import Image, ImageFilter

W, H = 1024, 392
ROHY = [(238, 163), (1113, 72), (1115, 450), (238, 490)]                 # kde je na fotce malovaná plocha
OKNA = [(56, 96, 250, 392), (452, 88, 640, 392), (800, 90, 988, 392)]    # okna dodá hra jako opravdový tvar
A, B = [], []
for (x, y), (u, v) in zip(ROHY, [(0, 0), (W, 0), (W, H), (0, H)]):
    A.append([u, v, 1, 0, 0, 0, -x * u, -x * v]); B.append(x)
    A.append([0, 0, 0, u, v, 1, -y * u, -y * v]); B.append(y)
k = np.linalg.solve(np.array(A, float), np.array(B, float))
f = Image.open(sys.argv[1]).convert('RGB').transform((W, H), Image.PERSPECTIVE, k, Image.BICUBIC).convert('L')

maska = np.ones((H, W))
for x0, y0, x1, y1 in OKNA: maska[y0:y1, x0:x1] = 0
def rozmaz(p): return np.asarray(Image.fromarray(np.clip(p, 0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(24)), float)
g = np.asarray(f.filter(ImageFilter.GaussianBlur(0.7)), float)
okoli = rozmaz(np.asarray(f, float) * maska) / np.maximum(rozmaz(maska * 255) / 255, 0.02)
svetle = 1 / (1 + np.exp(-(g - okoli * 0.985 + 1) / 4)) * maska + (1 - maska)
# Do okrajů kresba plynule přejde v omítku.
yy, xx = np.mgrid[0:H, 0:W]
kraj = np.clip(np.minimum.reduce([xx / 10, (W - 1 - xx) / 14, (H - 1 - yy) / 22]), 0, 1)
t = (1 - (1 - svetle) * kraj)[..., None]
barva = np.array([0xa8, 0x92, 0x72]) * (1 - t) + np.array([0xf1, 0xed, 0xe4]) * t
Image.fromarray(barva.astype('uint8')).save('data/sgrafito.webp', quality=72)

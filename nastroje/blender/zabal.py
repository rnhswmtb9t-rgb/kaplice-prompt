# Složí osm povrchů do jednoho obrázku: řádek = povrch, sloupce = světlost, náklon doprava, náklon nahoru. (Tři šedé díly drží detail líp než barvy.)
# Spuštění: python zabal.py SLOŽKA_S_POVRCHY ../../data/vzhled/povrchy.webp
import glob, os, sys
import numpy as np
from PIL import Image
a = np.concatenate([np.concatenate([np.asarray(Image.open(f))[..., i] for i in range(3)], 1) for f in sorted(glob.glob(sys.argv[1] + '/[0-9]-*.png'))]); assert a.shape == (4096, 1536), a.shape
Image.fromarray(a).save(sys.argv[2], 'WEBP', quality=62, method=6); print(os.path.getsize(sys.argv[2]) // 1024, 'kB')

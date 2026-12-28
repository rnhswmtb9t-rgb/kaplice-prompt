# Vzhled z Blenderu

Hra Blender nepotřebuje. Tyhle skripty jen vyrobí soubory do `data/vzhled/`, které hra stahuje. Spouští se ručně, když se má vzhled změnit.

Příprava: `pip install bpy pillow numpy` (Blender jako knihovna pro Python).

| Co | Příkaz |
|---|---|
| Povrchy (dlažba, tašky, omítka…) | `python povrchy.py SLOŽKA`, potom `python zabal.py SLOŽKA ../../data/vzhled/povrchy.webp` |
| Listí a stromy | `python stromy.py SLOŽKA`, obrázek `listi.webp` zkopírovat do `data/vzhled/` |
| Mraky | `python mraky.py SLOŽKA číslo` (0 až 3), potom `python mraky.py SLOŽKA slep ../../data/vzhled/mraky.webp` |
| Postavy, účesy, auta, kola a motorka | `python postavy.py postavy.json`, `python vlasy.py vlasy.json`, `python vlasy-m.py vlasy.json postavy.json vlasy-m.json`, `python auta.py auta.json`, `python kola.py kola.json`, `python veci.py veci.json` (autobus, hasičské auto, lavička, lampa, popelnice), `python veci2.py veci2.json` (kontejner, slunečník, socha, svodidlo, stolek, koš…) |
| Zabalit všechny modely | `python modely.py ../../data/vzhled/modely.bin stromy.json postavy.json auta.json vlasy.json vlasy-m.json kola.json veci.json veci2.json` |
| Měkké světlo na náměstí | `node vyvez.mjs scena.json`, potom `python svetlo.py scena.json ../../data/vzhled/svetlo.webp` |
| Měkké světlo a tráva v celém městě | `node plochy.mjs plochy.bin`, potom `python svetlo-mesto.py plochy.bin` |

Poslední dva řádky potřebují běžící hru (`npm run build && npm run preview -- --port 4173`) a je dobré je zopakovat, když přibydou nové domy.

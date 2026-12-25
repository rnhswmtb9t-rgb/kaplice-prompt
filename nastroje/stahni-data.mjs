// Jednou stáhne mapu z OpenStreetMap a výšky z ČÚZK do podklady/mapova-data/.
// Spuštění: node nastroje/stahni-data.mjs   (co už je stažené, přeskočí)
// Za síťovou bránou (cloud Claude) přidej na začátek NODE_USE_ENV_PROXY=1
import { mkdir, writeFile, access } from 'node:fs/promises';
import { OBLAST, SLOZKA_DAT, naMetry } from './nastaveni.mjs';

await mkdir(SLOZKA_DAT, { recursive: true });

async function stahni(url, soubor, kontrola) {
  const cil = new URL(soubor, SLOZKA_DAT);
  if (await access(cil).then(() => true, () => false)) return console.log('už mám  ', soubor);
  for (let pokus = 1; ; pokus++) {
    try {
      const odpoved = await fetch(url, {
        headers: { 'User-Agent': 'kaplice-hra/0.1' },
        signal: AbortSignal.timeout(60_000),
      });
      if (!odpoved.ok) throw new Error(`server odpověděl ${odpoved.status}`);
      const data = Buffer.from(await odpoved.arrayBuffer());
      kontrola(data);
      await writeFile(cil, data);
      return console.log('staženo ', soubor, `${Math.round(data.length / 1024)} kB`);
    } catch (chyba) {
      if (pokus === 3) throw new Error(`${soubor}: ${chyba.message}`);
      await new Promise((hotovo) => setTimeout(hotovo, 3000 * pokus));
    }
  }
}

// --- OpenStreetMap: po výřezech, protože server jich najednou vydá jen omezené množství ---
const DILKY = 4;
const krokLon = (OBLAST.vychod - OBLAST.zapad) / DILKY;
const krokLat = (OBLAST.sever - OBLAST.jih) / DILKY;
for (let r = 0; r < DILKY; r++) {
  for (let s = 0; s < DILKY; s++) {
    const z = OBLAST.zapad + s * krokLon;
    const j = OBLAST.jih + r * krokLat;
    const vyrez = [z, j, z + krokLon, j + krokLat].map((c) => c.toFixed(6)).join(',');
    await stahni(`https://api.openstreetmap.org/api/0.6/map.json?bbox=${vyrez}`, `osm-${r}-${s}.json`,
      (d) => { JSON.parse(d); });
  }
}

// --- ČÚZK: mřížka výšek po 2 metrech. DMR 5G = holý terén, DMP 1G = terén i s domy a stromy ---
const [x0, y0] = naMetry(OBLAST.jih, OBLAST.zapad);
const [x1, y1] = naMetry(OBLAST.sever, OBLAST.vychod);
const sirka = Math.round((x1 - x0) / 2 / DILKY);
const vyska = Math.round((y1 - y0) / 2 / DILKY);
for (const sada of ['dmr5g', 'dmp1g']) {
  for (let r = 0; r < DILKY; r++) {
    // Čtyři dílky v řadě naráz: rychlejší, a server to nepřetíží.
    await Promise.all(Array.from({ length: DILKY }, (_, s) => {
      const z = OBLAST.zapad + s * krokLon;
      const j = OBLAST.jih + r * krokLat;
      const dotaz = new URLSearchParams({
        bbox: [z, j, z + krokLon, j + krokLat].join(','),
        // Bez tohoto server výřez potichu natáhne a výšky by neseděly na domy.
        adjustAspectRatio: 'false',
        bboxSR: '4326', imageSR: '4326', size: `${sirka},${vyska}`,
        format: 'tiff', pixelType: 'F32', interpolation: 'RSP_BilinearInterpolation', f: 'image',
      });
      return stahni(`https://ags.cuzk.gov.cz/arcgis2/rest/services/${sada}/ImageServer/exportImage?${dotaz}`,
        `${sada}-${r}-${s}.tif`,
        (d) => { if (d.toString('latin1', 0, 2) !== 'II') throw new Error('není to obrázek TIFF'); });
    }));
  }
}
console.log(`Hotovo. Jeden dílek výšek má ${sirka} × ${vyska} bodů.`);

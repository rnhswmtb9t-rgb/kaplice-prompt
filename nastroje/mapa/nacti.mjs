// Načtení stažených dat: OpenStreetMap (tvary) a ČÚZK (výšky).
import { readdir, readFile } from 'node:fs/promises';
import { fromArrayBuffer } from 'geotiff';
import { OBLAST, SLOZKA_DAT, naMetry } from '../nastaveni.mjs';

export async function nactiOsm() {
  const uzly = new Map(), cesty = new Map(), relace = new Map();
  const kam = { node: uzly, way: cesty, relation: relace };
  for (const soubor of (await readdir(SLOZKA_DAT)).filter((s) => s.startsWith('osm-')).sort()) {
    for (const p of JSON.parse(await readFile(new URL(soubor, SLOZKA_DAT))).elements) kam[p.type].set(p.id, p);
  }
  const bod = (id) => { const u = uzly.get(id); return u && naMetry(u.lat, u.lon); };
  // Každá cesta dostane body v metrech; body mimo staženou oblast vypadnou.
  const tvary = [...cesty.values()].map((c) => ({
    id: c.id, znacky: c.tags ?? {}, uzly: c.nodes.filter((n) => uzly.has(n)),
    body: c.nodes.map(bod).filter(Boolean), uzavrena: c.nodes[0] === c.nodes.at(-1) && c.nodes.length > 3,
  })).filter((t) => t.body.length > 1);
  // Samostatné body v mapě
  const zUzlu = (podm) => [...uzly.values()].filter((u) => u.tags && podm(u.tags));
  const { Okoli } = await import('./doplnky.mjs'), sloupy = new Okoli(12);
  for (const u of zUzlu((t) => t.power)) sloupy.pridej(...naMetry(u.lat, u.lon));
  const misto = (u) => naMetry(u.lat, u.lon);
  const body = {
    prechody: new Set(zUzlu((t) => t.highway === 'crossing' && ['uncontrolled', 'marked', 'zebra', 'traffic_signals'].includes(t.crossing)).map((u) => u.id)),
    lavicky: zUzlu((t) => t.amenity === 'bench').map(misto), lampy: zUzlu((t) => t.highway === 'street_lamp').map(misto), stromy: zUzlu((t) => t.natural === 'tree').map(misto), sloupy,
  };
  return { body, tvary, podleId: new Map(tvary.map((t) => [t.id, t])), relace: [...relace.values()] };
}

// Vrátí funkci vyska(x, y) v metrech nad mořem, s plynulým přechodem mezi body.
export async function nactiVysky(sada) {
  const DILKY = 4;
  const casti = [];
  let s, v;
  for (let r = 0; r < DILKY; r++) for (let c = 0; c < DILKY; c++) {
    const b = await readFile(new URL(`${sada}-${r}-${c}.tif`, SLOZKA_DAT));
    const obr = await (await fromArrayBuffer(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))).getImage();
    s = obr.getWidth(); v = obr.getHeight();
    casti.push((await obr.readRasters())[0]);
  }
  const [x0, y0] = naMetry(OBLAST.jih, OBLAST.zapad), [x1, y1] = naMetry(OBLAST.sever, OBLAST.vychod);
  const S = s * DILKY, V = v * DILKY;
  const pixel = (i, j) => {            // j roste na sever, řádky v obrázku jdou od severu
    i = Math.max(0, Math.min(S - 1, i)); j = Math.max(0, Math.min(V - 1, j));
    const r = Math.floor(j / v), c = Math.floor(i / s);
    return casti[r * DILKY + c][(v - 1 - (j - r * v)) * s + (i - c * s)];
  };
  return (x, y) => {
    const fx = (x - x0) / (x1 - x0) * S - 0.5, fy = (y - y0) / (y1 - y0) * V - 0.5;
    const i = Math.floor(fx), j = Math.floor(fy), a = fx - i, b = fy - j;
    return (pixel(i, j) * (1 - a) + pixel(i + 1, j) * a) * (1 - b) + (pixel(i, j + 1) * (1 - a) + pixel(i + 1, j + 1) * a) * b;
  };
}

// Kde na domech jsou dveře a jaký mají tvar. Hra podle toho obkreslí vchody, do kterých se dá vejít (data/vchody.json, src/vchody.ts).
import { readdir, readFile, writeFile } from 'node:fs/promises';

export const DVERE_PRUCELI = [];
// Zapíše přesný tvar jedněch dveří: šířka, výška, oblouk nahoře nebo vlastní obrys, o kolik jsou nad chodníkem (z) a bod uprostřed prahu.
export function zapisDvere(co, R, s, w, v, n, napisy, { z = co === 'vchodSchody' ? 0.55 : 0, o = 0.14, obrys } = {}) {
  const q = R.bod(s, 0, 0.9), t = R.bod(s, z, o), u = Math.atan2(n[1], n[0]) - Math.PI / 2, c = (k) => +k.toFixed(2);
  DVERE_PRUCELI.push({ co, x: c(q[0]), z: c(-q[1]), u: +Math.atan2(Math.sin(u), Math.cos(u)).toFixed(3), w: c(w), v: c(v), ...(/portal|vrataBila/.test(co) && { oblouk: 1 }), ...(obrys && { obrys }), prah: [c(t[0]), c(t[2]), c(-t[1])], napisy: (napisy ?? []).map((k) => k[0]).join(', ') });
}

// Ke každé místnosti ve hře najde dveře, které k ní na domě patří, a uloží jejich tvar.
export async function ulozVchody(data) {
  const cti = async (f) => JSON.parse(await readFile(new URL(f, data), 'utf8')), mista = Object.entries((await cti('obchody.json')).obchody).map(([id, o]) => [id, o.dvere]);
  for (const id of ['kavarna', 'hotel', 'benzinka', 'telocvicna', 'bar', 'bistro', 'lazne', 'hospoda', 'strih']) mista.push([id, (await cti(`${id}.json`)).dvere]);
  for (const f of (await readdir(new URL('mistnosti/', data))).sort()) mista.push([f.replace('.json', ''), (await cti(`mistnosti/${f}`)).dvere]);
  const ven = {}, chybi = []; for (const [id, d] of mista) {
    const dal = (q) => Math.hypot(q.x - d.x, q.z - d.z), rovne = (q) => Math.cos(q.u - d.u) > 0.95, q = DVERE_PRUCELI.filter(rovne).sort((a, b) => dal(a) - dal(b))[0];
    if (!q || dal(q) > 1.7) { chybi.push(id); continue; } ven[id] = { prah: q.prah, u: q.u, w: q.w, v: q.v, ...(q.oblouk && { oblouk: 1 }), ...(q.obrys && { obrys: q.obrys }) };
  }
  if (chybi.length) throw new Error(`Vchody bez dveří na domě: ${chybi.join(', ')}`);
  await writeFile(new URL('vchody.json', data), `{\n  "popis": "Tvar dveří u vchodů, píše ho nastroje/priprav-mapu.mjs, ručně neupravovat. prah = bod uprostřed prahu [x, výška, z], u = natočení, w = šířka, v = výška v metrech.",\n  "vchody": {\n${Object.entries(ven).map(([k, h]) => `    "${k}": ${JSON.stringify(h)}`).join(',\n')}\n  }\n}\n`);
  console.log(`Vchody: ${Object.keys(ven).length} dveří`);
}

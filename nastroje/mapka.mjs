// Vyrobí data/mapka.json: kreslenou mapu města do mobilu ve hře (obrysy domů, ulice, voda, zeleň).
// Spouští se po změně mapy: node nastroje/mapka.mjs. Čísla jsou v půlmetrech, osy jako ve hře (z = na jih).
import { readFile, writeFile } from 'node:fs/promises';
import { nactiOsm } from './mapa/nacti.mjs';

const cti = async (co) => JSON.parse(await readFile(new URL(`../data/${co}.json`, import.meta.url)));
const hranice = (await cti('hranice-sveta')).body, skoly = await cti('skoly-domy'), { tvary, podleId, relace } = await nactiOsm();
const uvnitr = ([x, y], o) => { let v = false; for (let i = 0, j = o.length - 1; i < o.length; j = i++) { const [ax, ay] = o[i], [bx, by] = o[j]; if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) v = !v; } return v; };
const plocha = (o) => o.reduce((a, p, i) => { const q = o[(i + 1) % o.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
const vidno = (b) => b.some((p) => uvnitr(p, hranice));

// Vynechá body, které leží skoro na přímce (o = dovolená odchylka v metrech).
function zjednodus(b, o) {
  if (b.length < 3) return b;
  const [ax, ay] = b[0], [bx, by] = b.at(-1), d = Math.hypot(bx - ax, by - ay); let nej = 0, k = 0;
  b.forEach(([x, y], i) => { const v = d > 0.01 ? Math.abs((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / d : Math.hypot(x - ax, y - ay); if (v > nej) { nej = v; k = i; } });
  return nej < o ? [b[0], b.at(-1)] : [...zjednodus(b.slice(0, k + 1), o).slice(0, -1), ...zjednodus(b.slice(k), o)];
}
// Tvar se uloží jako první bod a pak jen posuny, soubor je tak menší.
const zapis = (b) => { let px = 0, pz = 0; return b.flatMap(([x, y]) => { const X = Math.round(x * 2), Z = Math.round(-y * 2), v = [X - px, Z - pz]; px = X; pz = Z; return v; }); };
const obrys = (b, dira = false) => { const o = zjednodus(b, 0.6); return zapis((plocha(o) > 0) !== dira ? o : [...o].reverse()); };

const vrstvy = { pole: [], trava: [], les: [], hriste: [], hrbitov: [], parkoviste: [], voda: [], domy: [], reka: [], potok: [], pesina: [], ulice: [], hlavni: [] };
const druh = (t) => {
  if (t.building && t.building !== 'no') return 'domy';
  if (t.natural === 'water' || t.leisure === 'swimming_pool') return 'voda';
  if (['pitch', 'track', 'playground'].includes(t.leisure)) return 'hriste';
  if (t.landuse === 'cemetery') return 'hrbitov'; if (t.amenity === 'parking') return 'parkoviste';
  if (t.landuse === 'forest' || ['wood', 'scrub'].includes(t.natural)) return 'les';
  if (['grass', 'village_green', 'recreation_ground', 'allotments', 'orchard'].includes(t.landuse) || ['park', 'garden', 'sports_centre'].includes(t.leisure) || t.natural === 'grassland') return 'trava';
  if (['farmland', 'meadow'].includes(t.landuse)) return 'pole';
};
const zavri = (b) => b.slice(0, -1);
for (const t of tvary) {
  const { highway: h, waterway: w } = t.znacky; if (!vidno(t.body)) continue;
  if (t.uzavrena && t.znacky.type !== 'multipolygon') { const d = druh(t.znacky); if (d && !(d === 'domy' && skoly.zrusit.includes(t.id))) vrstvy[d].push(obrys(zavri(t.body))); }
  if (w === 'river' || w === 'stream') vrstvy[w === 'river' ? 'reka' : 'potok'].push(zapis(zjednodus(t.body, 1)));
  if (!h || t.znacky.area === 'yes' || ['construction', 'proposed'].includes(h)) continue;
  vrstvy[['motorway', 'trunk', 'primary', 'secondary', 'tertiary'].includes(h) ? 'hlavni' : ['residential', 'unclassified', 'living_street', 'pedestrian', 'service'].includes(h) ? 'ulice' : 'pesina'].push(zapis(zjednodus(t.body, 0.7)));
}
// Plochy složené z více čar (domy s dvorem, větší lesy)
for (const r of relace) {
  const d = r.tags?.type === 'multipolygon' && druh(r.tags); if (!d) continue;
  for (const role of ['outer', 'inner']) {
    const kusy = r.members.filter((m) => m.type === 'way' && (m.role === 'inner') === (role === 'inner')).map((m) => podleId.get(m.ref)).filter(Boolean).map((t) => [...t.body]), konec = (b) => b.at(-1).join(), zac = (b) => b[0].join();
    while (kusy.length) {
      const k = kusy.pop();
      for (let i = 0; konec(k) !== zac(k) && i < kusy.length; i++) { const j = kusy[i]; if (konec(j) === konec(k)) j.reverse(); if (zac(j) !== konec(k)) continue; k.push(...j.slice(1)); kusy.splice(i, 1); i = -1; }
      if (k.length > 3 && vidno(k)) vrstvy[d].push(obrys(konec(k) === zac(k) ? zavri(k) : k, role === 'inner'));
    }
  }
}

// Jména ulic: doprostřed nejdelších úseků, stejné jméno nejblíž po 190 metrech.
const delka = (b) => b.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - b[i][0], p[1] - b[i][1]), 0), jmena = [];
for (const t of tvary.filter((q) => q.znacky.highway && q.znacky.name && vidno(q.body)).sort((a, b) => delka(b.body) - delka(a.body))) {
  const L = delka(t.body); let s = 0;
  for (let i = 1; i < t.body.length; i++) {
    const [a, b] = [t.body[i - 1], t.body[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (s + d >= L / 2) { const k = (L / 2 - s) / d, x = a[0] + (b[0] - a[0]) * k, z = -(a[1] + (b[1] - a[1]) * k); let u = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); if (Math.abs(u) > Math.PI / 2) u -= Math.sign(u) * Math.PI;
      if (uvnitr([x, -z], hranice) && !jmena.some((j) => j[0] === t.znacky.name && Math.hypot(j[1] - x, j[2] - z) < 190)) jmena.push([t.znacky.name, Math.round(x), Math.round(z), +u.toFixed(2), Math.round(L)]); break; }
    s += d;
  }
}
const text = JSON.stringify({ popis: 'Kreslená mapa do mobilu ve hře. Vyrábí nastroje/mapka.mjs z dat OpenStreetMap, ručně neupravovat.', hranice: zapis(hranice), vrstvy, jmena });
await writeFile(new URL('../data/mapka.json', import.meta.url), text);
console.log('mapka.json', (text.length / 1000).toFixed(0), 'kB |', Object.entries(vrstvy).map(([k, v]) => `${k} ${v.length}`).join(', '), '| jmen', jmena.length);

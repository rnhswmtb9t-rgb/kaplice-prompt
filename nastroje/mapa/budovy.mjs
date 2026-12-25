// Z půdorysu udělá dům: stěny a střechu z trojúhelníků.
import * as B from './barvy.mjs';
import { obdelnik, orizni, plochaSeZnamenkem, trojuhelniky, uvnitr, obal } from './tvary.mjs';

const PLOCHE_TYPY = new Set(['industrial', 'warehouse', 'commercial', 'retail', 'supermarket', 'garage', 'garages', 'roof', 'service', 'transportation', 'construction']);
const HALY = new Set(['industrial', 'warehouse', 'commercial', 'retail', 'supermarket', 'construction']);
const ODHAD = { garage: 2.7, garages: 2.7, roof: 3.2, service: 3, house: 7.5, residential: 8, industrial: 7, warehouse: 7, barn: 6, supermarket: 6, retail: 5 };

const kvantil = (serazene, k) => serazene[Math.min(serazene.length - 1, Math.floor(serazene.length * k))];

// Změří budovu ve výškovém modelu. Vrací i místo nejvyššího bodu (věž).
function zmer(obrys, zem, povrch) {
  const [x0, y0, x1, y1] = obal(obrys), h = [];
  let vrchol = { v: 0 };
  for (let x = x0 + 0.75; x < x1; x += 1.5) for (let y = y0 + 0.75; y < y1; y += 1.5) {
    if (!uvnitr([x, y], obrys)) continue;
    const v = povrch(x, y) - zem(x, y);
    h.push(v);
    if (v > vrchol.v) vrchol = { v, x, y };
  }
  h.sort((a, b) => a - b);
  return h.length < 3 ? null : { hreben: kvantil(h, 0.9), rozptyl: kvantil(h, 0.85) - kvantil(h, 0.3), vrchol };
}

export function postavDum({ id, obrys, diry = [], znacky: z, veza = false }, zem, povrch, ven) {
  if (plochaSeZnamenkem(obrys) < 0) obrys = [...obrys].reverse();
  diry = diry.map((d) => (plochaSeZnamenkem(d) > 0 ? [...d].reverse() : d));
  const plocha = plochaSeZnamenkem(obrys), typ = z.building, o = obdelnik(obrys);
  if (plocha < 4 || !o) return null;
  const nahoda = (n) => { const s = Math.sin(id % 100003 * 12.9898 + n * 78.233) * 43758.5453; return s - Math.floor(s); };
  const vyber = (pole, n) => B.odstin(pole[Math.floor(nahoda(n) * pole.length)], nahoda(n + 9) * 0.1 - 0.05);

  const mereni = zmer(obrys, zem, povrch);
  const zmereno = mereni && mereni.hreben > 2.2;
  const pater = parseFloat(z['building:levels']);
  const kostel = z.amenity === 'place_of_worship' || typ === 'church' || typ === 'chapel';

  const plocha_strecha = !kostel && (z['roof:shape'] === 'flat' || PLOCHE_TYPY.has(typ) || pater >= 4 || o.sirka > 22
    || diry.length > 0 || (zmereno && plocha > 60 && mereni.rozptyl < 0.8));
  let zdvih = plocha_strecha ? 0 : Math.min(kostel ? 9 : 5, o.sirka / 2 * (kostel ? 1.3 : 0.75));
  // Pořadí podle zadání: patra z OSM, potom změřená výška, nakonec odhad podle typu.
  let okap;
  if (pater > 0) okap = pater * 2.95 + 0.4;
  else if (zmereno) okap = mereni.hreben - zdvih * 0.85;
  else okap = (ODHAD[typ] ?? (plocha < 40 ? 2.8 : 6.5)) - zdvih * 0.85;
  if (okap < 2.3) { zdvih = Math.max(0.6, zdvih - (2.3 - okap)) * (plocha_strecha ? 0 : 1); okap = 2.3; }

  const zeme = obrys.map(([x, y]) => zem(x, y));
  const pata = Math.min(...zeme) - 0.5;
  const nula = zeme.reduce((a, b) => a + b, 0) / zeme.length;
  const spodek = Math.max(nula + okap, Math.max(...zeme) + 1.9);

  // Střecha = několik rovin. Každá platí ve své vypuklé oblasti (seznam polorovin).
  const [ux, uy] = o.u, [cx, cy] = o.stred, a = o.delka / 2, s = o.sirka / 2, sklon = zdvih / s;
  const pod = (p) => (p[0] - cx) * ux + (p[1] - cy) * uy, pric = (p) => -(p[0] - cx) * uy + (p[1] - cy) * ux;
  const rovina = (ku, kv, k) => (p) => spodek + sklon * (ku * pod(p) + kv * pric(p) + k);
  const polo = (ku, kv, k) => [ku * ux - kv * uy, ku * uy + kv * ux, k - (ku * (cx * ux + cy * uy) + kv * (-cx * uy + cy * ux))];
  let oblasti;
  const valbova = !kostel && o.delka / o.sirka < 1.45 && plocha > 70 && nahoda(3) < 0.45;
  if (plocha_strecha) oblasti = [{ meze: [], vyska: () => spodek }];
  else if (valbova) {
    oblasti = [
      { meze: [polo(0, 1, 0), polo(1, 1, a - s), polo(-1, 1, a - s)], vyska: rovina(0, -1, s) },
      { meze: [polo(0, -1, 0), polo(1, -1, a - s), polo(-1, -1, a - s)], vyska: rovina(0, 1, s) },
      { meze: [polo(1, 1, -(a - s)), polo(1, -1, -(a - s))], vyska: rovina(-1, 0, a) },
      { meze: [polo(-1, 1, -(a - s)), polo(-1, -1, -(a - s))], vyska: rovina(1, 0, a) },
    ];
  } else {
    oblasti = [
      { meze: [polo(0, 1, 0)], vyska: rovina(0, -1, s) },
      { meze: [polo(0, -1, 0)], vyska: rovina(0, 1, s) },
    ];
  }
  const vyska = (p) => {
    const q = oblasti.find((ob) => ob.meze.every((m) => m[0] * p[0] + m[1] * p[1] + m[2] >= -1e-6)) ?? oblasti[0];
    return q.vyska(p);
  };

  const hala = HALY.has(typ), panelak = pater >= 4;
  const stena = kostel ? B.odstin('#efe6cf', 0) : vyber(hala ? B.HALY : panelak ? B.PANELAKY : B.OMITKY, 1);
  const strecha = vyber(plocha_strecha ? B.PLOCHE : B.STRECHY, 2);

  if (typ !== 'roof') {
    for (const prstenec of [obrys, ...diry]) for (let i = 0; i < prstenec.length; i++) {
      const p = prstenec[i], q = prstenec[(i + 1) % prstenec.length];
      // Stěnu rozdělíme tam, kde se nad ní láme střecha.
      const rezy = [0, 1];
      for (const ob of oblasti) for (const m of ob.meze) {
        const hp = m[0] * p[0] + m[1] * p[1] + m[2], hq = m[0] * q[0] + m[1] * q[1] + m[2];
        if (hp * hq < 0) rezy.push(hp / (hp - hq));
      }
      rezy.sort((x, y) => x - y);
      for (let k = 0; k + 1 < rezy.length; k++) {
        if (rezy[k + 1] - rezy[k] < 1e-4) continue;
        const [m, n] = [rezy[k], rezy[k + 1]].map((t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
        const m0 = [...m, pata], n0 = [...n, pata], m1 = [...m, vyska(m)], n1 = [...n, vyska(n)];
        ven([m0, n0, n1], stena); ven([m0, n1, m1], stena);
      }
    }
  }
  for (const ob of oblasti) {
    let b = obrys;
    for (const m of ob.meze) b = orizni(b, ...m);
    if (b.length > 2) for (const t of trojuhelniky(b, diry)) ven(t.map((p) => [...p, ob.vyska(p)]), strecha);
  }

  // Věž tam, kde ji výškový model opravdu ukazuje.
  if (veza && mereni && mereni.vrchol.v - mereni.hreben > 4) {
    const { x, y, v } = mereni.vrchol, w = 2.8, vrch = zem(x, y) + v, telo = vrch - Math.min(6, v * 0.28);
    const roh = [[-w, -w], [w, -w], [w, w], [-w, w]].map(([i, j]) => [x + i * ux - j * uy, y + i * uy + j * ux]);
    for (let i = 0; i < 4; i++) {
      const p = roh[i], q = roh[(i + 1) % 4];
      ven([[...p, pata], [...q, pata], [...q, telo]], stena); ven([[...p, pata], [...q, telo], [...p, telo]], stena);
      ven([[...p, telo], [...q, telo], [x, y, vrch]], B.odstin('#5f6b62', 0));
    }
  }
  return { zdroj: pater > 0 ? 'patra' : zmereno ? 'model' : 'odhad', vyska: spodek - nula + zdvih, vrchol: mereni?.vrchol.v ?? 0, hreben: mereni?.hreben ?? 0, pata };
}

// Jednoduchý hranol: kašna, cedule, sloupky.
export function hranol(obrys, dole, nahore, barva, ven) {
  if (plochaSeZnamenkem(obrys) < 0) obrys = [...obrys].reverse();
  obrys.forEach((p, i) => {
    const q = obrys[(i + 1) % obrys.length];
    ven([[...p, dole], [...q, dole], [...q, nahore]], barva); ven([[...p, dole], [...q, nahore], [...p, nahore]], barva);
  });
  for (const t of trojuhelniky(obrys)) ven(t.map((p) => [...p, nahore]), barva);
}

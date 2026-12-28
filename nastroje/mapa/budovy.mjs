// Z půdorysu udělá dům: stěny a střechu z trojúhelníků.
import * as B from './barvy.mjs';
import { otvory } from './tunely.mjs';
import { obdelnik, orizni, plochaSeZnamenkem, trojuhelniky, uvnitr, obal } from './tvary.mjs';

const PLOCHE_TYPY = new Set(['industrial', 'warehouse', 'commercial', 'retail', 'supermarket', 'garage', 'garages', 'roof', 'service', 'transportation', 'construction']);
const HALY = new Set(['industrial', 'warehouse', 'commercial', 'retail', 'supermarket', 'construction']);
const ODHAD = { garage: 2.7, garages: 2.7, roof: 3.2, service: 3, house: 7.5, residential: 8, industrial: 7, warehouse: 7, barn: 6, supermarket: 6, retail: 5 };

const kvantil = (serazene, k) => serazene[Math.min(serazene.length - 1, Math.floor(serazene.length * k))];

// Změří budovu ve výškovém modelu.
function zmer(obrys, zem, povrch) {
  const [x0, y0, x1, y1] = obal(obrys), h = [];
  for (let x = x0 + 0.75; x < x1; x += 1.5) for (let y = y0 + 0.75; y < y1; y += 1.5) {
    if (!uvnitr([x, y], obrys)) continue;
    h.push(povrch(x, y) - zem(x, y));
  }
  h.sort((a, b) => a - b);
  return h.length < 3 ? null : { hreben: kvantil(h, 0.9), rozptyl: kvantil(h, 0.85) - kvantil(h, 0.3) };
}

// Druhy stěn. Podle čísla hra na stěnu nakreslí okna, dveře nebo vrata.
export const STENA = { hladka: 0, dum: 1, panelak: 2, hala: 3, garaz: 4, kostel: 5, sklo: 6, cihla: 7, strecha: 9, plocha: 10 };

// Zvětší obrys do všech stran, aby střecha přesahovala stěny.
function rozsir(b, o) {
  return b.map((p, i) => {
    const a = b[(i + b.length - 1) % b.length], c = b[(i + 1) % b.length];
    const d1 = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, d2 = Math.hypot(c[0] - p[0], c[1] - p[1]) || 1;
    const n1 = [(p[1] - a[1]) / d1, -(p[0] - a[0]) / d1], n2 = [(c[1] - p[1]) / d2, -(c[0] - p[0]) / d2];
    let nx = n1[0] + n2[0], ny = n1[1] + n2[1]; const d = Math.hypot(nx, ny) || 1; nx /= d; ny /= d;
    const k = o / Math.max(0.6, nx * n1[0] + ny * n1[1]);
    return [p[0] + nx * k, p[1] + ny * k];
  });
}

// Stěny a střecha domu. oblasti = roviny střechy, druhSteny(p, q, kolikátá) = [druh stěny, má dveře].
export function plast({ obrys, diry = [], oblasti, vyska, spodek, nula, pata, stena, strecha, plocha, presah = 0, zrno, bezSten = false, druhSteny }, ven) {
  if (!bezSten) for (const prstenec of [obrys, ...diry]) for (let i = 0; i < prstenec.length; i++) {
    const p = prstenec[i], q = prstenec[(i + 1) % prstenec.length], [typ, dvere] = druhSteny(p, q, prstenec === obrys ? i : null);
    const W = Math.hypot(q[0] - p[0], q[1] - p[1]), ok = { W, H: spodek - nula, d: [typ, zrno, 0, dvere] };
    // Stěnu rozdělíme tam, kde se nad ní láme střecha.
    const rezy = [0, 1];
    for (const ob of oblasti) for (const m of ob.meze) {
      const hp = m[0] * p[0] + m[1] * p[1] + m[2], hq = m[0] * q[0] + m[1] * q[1] + m[2];
      if (hp * hq < 0) rezy.push(hp / (hp - hq));
    }
    const pruchody = otvory(p, q); rezy.sort((x, y) => x - y);
    // Třetí číslo: jak vysoký je štít nad okapem (v dm), aby se do něj vešlo půdní okno.
    if (rezy.length > 2) ok.d[2] = Math.min(255, Math.max(0, Math.round((Math.max(...rezy.map((t) => vyska([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]))) - spodek) * 10)));
    for (const [a, c] of pruchody) rezy.push(a, c); rezy.sort((x, y) => x - y);
    const barvaSteny = typeof stena === 'function' ? stena(p, q) : stena;
    for (let k = 0; k + 1 < rezy.length; k++) {
      if (rezy[k + 1] - rezy[k] < 1e-4) continue;
      const stredem = (rezy[k] + rezy[k + 1]) / 2, dira = pruchody.find(([a, c]) => stredem > a && stredem < c);
      const [m, n] = [rezy[k], rezy[k + 1]].map((t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
      const um = W * rezy[k], un = W * rezy[k + 1], hm = vyska(m), hn = vyska(n);
      const dm = dira ? dira[2](m) : pata, dn = dira ? dira[2](n) : pata;      // nad průjezdem stěna začíná až u stropu
      const m0 = [...m, dm, um, dm - nula], n0 = [...n, dn, un, dn - nula], m1 = [...m, hm, um, hm - nula], n1 = [...n, hn, un, hn - nula];
      ven([m0, n0, n1], barvaSteny, ok); ven([m0, n1, m1], barvaSteny, ok);
    }
  }
  const strechaObrys = presah ? rozsir(obrys, presah) : obrys, tasky = (W) => ({ W, H: 0, d: [plocha ? STENA.plocha : STENA.strecha, zrno, 0, 0] });
  for (const ob of oblasti) {
    let b = strechaObrys;
    for (const m of ob.meze) b = orizni(b, ...m);
    // Aby tašky ležely rovně, ví každý bod, jak daleko je podél hřebene, a celá rovina, o kolik je šikmá délka větší než výška.
    const [ox, oy] = obrys[0], v0 = ob.vyska([ox, oy]), gx = ob.vyska([ox + 1, oy]) - v0, gy = ob.vyska([ox, oy + 1]) - v0, sklon = Math.hypot(gx, gy), rovna = sklon < 0.02;
    const podel = (p) => (rovna ? 0 : ((p[0] - ox) * gy - (p[1] - oy) * gx) / sklon), delsi = tasky(rovna ? 1 : Math.min(20, Math.hypot(1, sklon) / sklon));
    if (b.length > 2) for (const t of trojuhelniky(b, diry)) {
      ven(t.map((p) => [...p, ob.vyska(p), podel(p), ob.vyska(p) - spodek]), strecha, delsi);
      if (presah) ven([...t].reverse().map((p) => [...p, ob.vyska(p) - 0.03]), B.odstin('#8a7763', 0));
    }
  }
}

// jeDum(bod) = je na tom místě jiný dům? kUlici(bod) = vzdálenost k nejbližší ulici.
export function postavDum({ id, obrys, diry = [], znacky: z, barvy }, zem, povrch, ven, jeDum, kUlici) {
  if (plochaSeZnamenkem(obrys) < 0) obrys = [...obrys].reverse();
  diry = diry.map((d) => (plochaSeZnamenkem(d) > 0 ? [...d].reverse() : d));
  const plocha = plochaSeZnamenkem(obrys), typ = z.building, o = obdelnik(obrys);
  if (plocha < 4 || !o) return null;
  const nahoda = (n) => { const s = Math.sin(id % 100003 * 12.9898 + n * 78.233) * 43758.5453; return s - Math.floor(s); };
  const vyber = (pole, n) => B.odstin(pole[Math.floor(nahoda(n) * pole.length)], nahoda(n + 9) * 0.1 - 0.05);

  const mereni = zmer(obrys, zem, povrch);
  // Věž kostela má v mapě vlastní malý půdorys (budova občanské vybavenosti vysoká přes 20 m).
  const vez = z['building:ruian:type'] === '15' && plocha < 110 && mereni?.hreben > 20;
  // Příliš vysoká garáž nebo domek = nad střechou je koruna stromu. Takové měření nepoužijeme.
  const strop = vez ? 60 : typ === 'garage' || typ === 'garages' ? 4.2 : plocha < 90 ? 8.5 : typ === 'barn' ? 10 : plocha < 350 ? 15 : 30;
  const zmereno = mereni && mereni.hreben > 2.2 && mereni.hreben < strop;
  const pater = parseFloat(z['building:levels']);
  const kostel = vez || z.amenity === 'place_of_worship' || typ === 'church' || typ === 'chapel';

  const plocha_strecha = !kostel && (z['roof:shape'] === 'flat' || PLOCHE_TYPY.has(typ) || pater >= 4 || o.sirka > 22
    || diry.length > 0 || (zmereno && plocha > 60 && mereni.rozptyl < 0.8));
  let zdvih = plocha_strecha ? 0 : vez ? 10 : Math.min(kostel ? 9 : 5, o.sirka / 2 * (kostel ? 1.3 : 0.75));
  // Pořadí: patra z OSM, potom změřená výška, nakonec odhad podle typu.
  // Když je ale dům ve skutečnosti změřený výrazně vyšší než patra v mapě, platí měření (mapa často uvádí jen jedno patro).
  let okap, zdroj = pater > 0 ? 'patra' : zmereno ? 'model' : 'odhad';
  const podlePater = pater * 2.95 + 0.4, podleModelu = zmereno ? mereni.hreben - zdvih * 0.85 : 0;
  if (pater > 0 && zmereno && !vez && !kostel && podleModelu > podlePater + 1.5) { okap = podleModelu; zdroj = 'opraveno'; }
  else if (pater > 0) okap = podlePater;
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
  const valbova = vez || !kostel && o.delka / o.sirka < 1.45 && plocha > 70 && nahoda(3) < 0.45;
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
  const stena = barvy?.stena ?? (kostel ? B.odstin('#efe6cf', 0) : vyber(hala ? B.HALY : panelak ? B.PANELAKY : B.OMITKY, 1));
  const strecha = plocha_strecha ? vyber(B.PLOCHE, 2) : barvy?.strecha ?? (vez ? B.odstin('#5f6b62', 0) : vyber(B.STRECHY, 2));

  const zrno = Math.floor(nahoda(5) * 255), garaz = (typ === 'garage' || typ === 'garages' || (plocha < 42 && okap < 3.4));
  const druh = kostel ? STENA.kostel : garaz ? STENA.garaz : hala ? STENA.hala : typ === 'barn' ? STENA.hladka : panelak ? STENA.panelak : STENA.dum;
  // Stěny přilepené k sousedovi nemají okna. Dveře dostane stěna nejblíž ulici.
  const strany = obrys.map((p, i) => {
    const q = obrys[(i + 1) % obrys.length], W = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    const n = [(q[1] - p[1]) / W, -(q[0] - p[0]) / W];
    return { W, u_souseda: jeDum([m[0] + n[0] * 0.5, m[1] + n[1] * 0.5]), ulice: kUlici([m[0] + n[0] * 2, m[1] + n[1] * 2]) };
  });
  const vhodne = strany.filter((q) => !q.u_souseda && q.W > 2.4);
  const predni = vhodne.sort((q, r) => q.ulice - r.ulice)[0];
  const presah = !plocha_strecha && plocha > 35 && !strany.some((q) => q.u_souseda) ? 0.4 : 0;
  plast({ obrys, diry, oblasti, vyska, spodek, nula, pata, stena, strecha, plocha: plocha_strecha, presah, zrno, bezSten: typ === 'roof',
    druhSteny: (p, q, i) => (i === null ? [druh, 0] : [strany[i].u_souseda ? 0 : druh, strany[i] === predni ? 1 : 0]) }, ven);
  // Komín u hřebene.
  if (!plocha_strecha && !kostel && !garaz && typ !== 'barn' && plocha > 60) {
    const k = (nahoda(6) - 0.5) * o.delka * 0.5, x = cx + ux * k - uy * 0.9, y = cy + uy * k + ux * 0.9;
    if (uvnitr([x, y], obrys)) hranol([[-.3, -.3], [.3, -.3], [.3, .3], [-.3, .3]].map(([i, j]) => [x + i * ux - j * uy, y + i * uy + j * ux]), spodek, spodek + zdvih + 0.8, B.odstin('#a8705a', 0), (t, b) => ven(t, b, { W: 1, H: 0, d: [STENA.plocha, zrno, 0, 0] }));
  }

  return { zdroj, vyska: spodek - nula + zdvih };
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

// Převede stažená data na jeden malý soubor data/mesto.mapa, který hra umí rychle načíst.
// Spuštění: node nastroje/priprav-mapu.mjs
import { zabal } from './mapa/baleni.mjs';
import { readFile, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import * as B from './mapa/barvy.mjs';
import { hranol, postavDum } from './mapa/budovy.mjs';
import { postavNamesti } from './mapa/pruceli.mjs';
import { DVERE_PRUCELI, ulozVchody } from './mapa/vchody.mjs';
import { ID_KOSTELY, postavKostely } from './mapa/kostely.mjs';
import { DLAZBA_TERASY, DLAZBA_U_LINECKE, ID_KNIHOVNA, ID_KULTURAK, ID_STRECHY, postavKulturak, postavNastupiste, srovnejTeren, VYSKA_TERASY } from './mapa/mista.mjs';
import { DLAZBA_PRUJEZDU, postavDvur, vyrizniPrujezdy } from './mapa/dvur.mjs';
import { idSkol, postavSkoly } from './mapa/skoly.mjs';
import { postavHrbitov } from './mapa/hrbitov.mjs';
import { pripravKotlinu } from './mapa/kotlina.mjs';
import { pripravVozovky } from './mapa/vozovky.mjs';
import { mrizkaDomu, najdiStromy, obdelnicek, Okoli, poCare } from './mapa/doplnky.mjs';
import { nactiOsm, nactiVysky } from './mapa/nacti.mjs';
import { bezPosledniho, obal, orizni, pas, plochaSeZnamenkem, trojuhelniky, uvnitr } from './mapa/tvary.mjs';

const KROK = 5, DILEK = 250, X0 = -1750, Y0 = -1750, SLOUPCU = 14, RADKU = 13;
const NX = SLOUPCU * DILEK / KROK + 1, NY = RADKU * DILEK / KROK + 1;
const ZAKLAD = 540;            // výška kašny zhruba 541 m; ve hře odečítáme 540
const HLOUBKA_VODY = 1.2;

const cti = async (co) => JSON.parse(await readFile(new URL(`../data/${co}.json`, import.meta.url)));
const NAMESTI = { ...await cti('namesti-domy'), ...await cti('mista-domy'), ...await cti('novohradska-domy') }, { stromy: STROMKY, bezLamp, lampy: NOVE_LAMPY, jehlicnany: SMRKY, plochy: PLOCHY } = await cti('mista-veci');
PLOCHY.barevne = []; PLOCHY.bezPruhu = []; PLOCHY.navrsi = []; PLOCHY.bezCar = []; PLOCHY.bezChodniku = []; PLOCHY.bezLamp = []; const BAZENY = []; const SKOLY = await cti('skoly-domy'); for (const co of ['linecka-domy', 'ceskobudejovicka-domy', 'kostelni-domy', 'nove-domovy-domy', 'omlenicka-domy', 'oval-domy', 'omlenicka-dal-domy', 'belidlo-domy', 'sumavska-domy', 'siroka-domy', 'pivovarska-domy', 'udoli-domy', 'sidliste-domy', 'habadej-domy', 'stara-domy', 'lazne-domy', 'obchvat-domy', 'pohorska-dal-domy', 'provozovny-domy']) { const d = await cti(co); SKOLY.budovy.push(...d.bloky); SKOLY.bezStromu.push(...d.bezStromu); Object.assign(NAMESTI, d.domy); STROMKY.push(...d.stromy ?? []); BAZENY.push(...d.bazeny ?? []); for (const [k, v] of Object.entries(d.plochy ?? {})) PLOCHY[k].push(...v); }
// Cedule, dveře a výlohy provozoven přidané na domy, které jsou popsané v jiných souborech
for (const [id, q] of Object.entries((await cti('provozovny-domy')).doplnky)) { const dum = NAMESTI[id], d = q.kde ? dum.boky[q.kde] : dum; d.prizemi = [...(d.prizemi ?? []).map((k) => q.vymen?.[k[1]] ?? k), ...q.pridej ?? []]; d.napisy = [...d.napisy ?? [], ...q.napisy ?? []]; for (const k of ['markyza', 'markyza2', 'dvere', 'ramVylohy']) if (q[k]) d[k] = q[k]; }
const hranice = JSON.parse(await readFile(new URL('../data/hranice-sveta.json', import.meta.url))).body;
const { tvary, podleId, relace, body } = await nactiOsm();
const HRBITOV = await cti('hrbitov'); for (const id of HRBITOV.pesiny) podleId.get(id).znacky.barva = '#b3ab9d';      // na hřbitově jsou šotolinové cesty
for (const { pesina } of BAZENY) for (const [i, bod] of Object.entries(pesina.body)) podleId.get(pesina.id).body[i] = bod;      // pěšina na koupališti vede kousek nad vodou
const [dmr, dmp] = await Promise.all([nactiVysky('dmr5g'), nactiVysky('dmp1g')]);
const zem = (x, y) => dmr(x, y) - ZAKLAD, povrch = (x, y) => dmp(x, y) - ZAKLAD;
const KOTLINA_DATA = await cti('kotlina'), KOTLINA = pripravKotlinu(KOTLINA_DATA, zem); await KOTLINA.uloz(new URL('../data/kotlina-osa.json', import.meta.url));
for (const t of tvary) if (t.znacky.highway === 'raceway' && t.znacky.sport === 'motocross') t.znacky.barva = '#c2a37a';      // motokrosové cesty jsou hliněné
SKOLY.zrusit.push(...KOTLINA_DATA.zrusit); PLOCHY.barevne.push(...KOTLINA_DATA.plochy); SKOLY.bezStromu.push(...KOTLINA_DATA.bezStromu);
// Cesta na východě v mapě končí pár metrů před novou silnicí, ve skutečnosti se na ni dá odbočit.
{ const { body: b, uzly } = podleId.get(854503623); for (let i = 1; i < b.length - 1; i++) b[i] = [b[i][0] + 0.35, b[i][1] - 1.35]; b.splice(b.length - 1, 0, [-275.6, 163.9]); uzly.splice(uzly.length - 1, 0, 'zidka'); }      // chodník pod zídkou parkoviště Pod Vyhlídkou vede vedle zídky, ne skrz
podleId.get(854485535).body[1] = [-747.9, -338.6];      // příjezd za policii vede prostředkem brány
for (const [id, kam] of [[238191477, 776078429]]) { const a = podleId.get(id), b = podleId.get(kam); let n = null; for (const naKonci of [false, true]) b.body.forEach((q, i) => { const p = naKonci ? a.body.at(-1) : a.body[0], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (!n || d < n.d) n = { d, i, naKonci }; }); console.log('Napojená cesta', id, n.d.toFixed(1), 'm'); if (n.naKonci) { a.body.push(b.body[n.i]); a.uzly.push(b.uzly[n.i]); } else { a.body.unshift(b.body[n.i]); a.uzly.unshift(b.uzly[n.i]); } }
const vMape = (b) => b.some(([x, y]) => x > X0 && x < X0 + SLOUPCU * DILEK && y > Y0 && y < Y0 + RADKU * DILEK);
const col = (h) => B.odstin(h, 0);

// ---------- Plochy (i složené z více čar) ----------
function slozPrstence(clenove) {
  const kusy = clenove.map((c) => podleId.get(c.ref)).filter(Boolean).map((t) => ({ u: [...t.uzly], b: [...t.body] }));
  const hotove = [];
  while (kusy.length) {
    const k = kusy.pop();
    for (let zmena = true; zmena && k.u[0] !== k.u.at(-1);) {
      zmena = false;
      for (let i = 0; i < kusy.length; i++) {
        const j = kusy[i];
        if (j.u[0] !== k.u.at(-1) && j.u.at(-1) !== k.u.at(-1)) continue;
        if (j.u[0] !== k.u.at(-1)) { j.u.reverse(); j.b.reverse(); }
        k.u.push(...j.u.slice(1)); k.b.push(...j.b.slice(1)); kusy.splice(i, 1); zmena = true; break;
      }
    }
    if (k.b.length > 3) hotove.push(bezPosledniho(k.b));
  }
  return hotove;
}
const plochy = tvary.filter((t) => t.uzavrena).map((t) => ({ id: t.id, znacky: t.znacky, obrys: bezPosledniho(t.body), diry: [] }));
for (const r of relace) {
  if (r.tags?.type !== 'multipolygon') continue;
  const vnejsi = slozPrstence(r.members.filter((m) => m.type === 'way' && m.role !== 'inner'));
  const vnitrni = slozPrstence(r.members.filter((m) => m.type === 'way' && m.role === 'inner'));
  for (const obrys of vnejsi) plochy.push({ id: r.id, znacky: r.tags, obrys, diry: vnitrni.filter((d) => uvnitr(d[0], obrys)) });
}
const vPlose = (p, pl) => uvnitr(p, pl.obrys) && !pl.diry.some((d) => uvnitr(p, d));

// ---------- Které cesty se kreslí a jak jsou široké ----------
const SIRKY = { motorway: 11, trunk: 10, primary: 9, secondary: 8, tertiary: 7, unclassified: 5.5, residential: 5.5, living_street: 5, motorway_link: 6, secondary_link: 6, service: 3.6, track: 2.8, raceway: 5, pedestrian: 5, footway: 2, path: 1.4, cycleway: 2.2, steps: 2, construction: 5 };
const PESI = new Set(['footway', 'path', 'cycleway', 'steps', 'pedestrian']);
const jeMost = (t) => t.znacky.bridge && t.znacky.bridge !== 'no';
const sir = (t) => t.sirka ?? SIRKY[t.znacky.highway];
const cesty = tvary.filter((t) => sir(t) && t.znacky.area !== 'yes' && vMape(t.body));
const pozemni = cesty.filter((t) => !jeMost(t) && !(t.znacky.tunnel && t.znacky.tunnel !== 'building_passage'));

// ---------- Výškopis a barva země ----------
const teren = new Float32Array(NX * NY), puvodni = new Float32Array(NX * NY), druh = new Uint8Array(NX * NY);
// Kde stojí dům až u silnice, je ulice užší než obvykle, jinak by z ní zeď ukusovala.
const zdi = new Okoli(10); for (const p of plochy) if (p.znacky.building && p.znacky.building !== 'no' && p.znacky.building !== 'roof') for (const b of poCare([...p.obrys, p.obrys[0]], 0.7)) zdi.pridej(b.x, b.y);
const stani = plochy.filter((p) => p.znacky.amenity === 'parking' && !p.znacky.building).map((p) => ({ obrys: p.obrys, o: obal(p.obrys) })), zpravaUzke = [];
for (const t of pozemni) {
  const h = t.znacky.highway; if (PESI.has(h) || t.znacky.tunnel || h === 'track') continue;
  const W = sir(t) / 2, blizko = [];      // místa u zdí: kde to je, na které straně a kolik místa tam zbývá
  let s = 0; for (const b of poCare(t.body, 0.8)) { let l = 9, r = 9; for (const q of zdi.kolem(b.x, b.y)) { const dx = q[0] - b.x, dy = q[1] - b.y, podel = dx * b.ux + dy * b.uy, bok = -dx * b.uy + dy * b.ux; if (Math.abs(podel) > 1) continue; if (bok > 0) l = Math.min(l, bok); else r = Math.min(r, -bok); } if (Math.min(l, r) > 0.9 && Math.min(l, r) < W + 0.25) blizko.push([s, l - 0.25, r - 0.25]); s += 0.8; }
  // Příjezdová cesta podél parkoviště sahá až k němu, aby mezi nimi nezůstal proužek trávy.
  const kStani = []; if (h === 'service') { let s2 = 0; for (const b of poCare(t.body, 1)) { for (const k of [1, -1]) for (let o = W; o < 5.2; o += 0.3) if (stani.some((p) => b.x > p.o[0] - 6 && b.x < p.o[2] + 6 && b.y > p.o[1] - 6 && b.y < p.o[3] + 6 && uvnitr([b.x - b.uy * o * k, b.y + b.ux * o * k], p.obrys))) { if (o > W) kStani.push([s2, k > 0 ? 1 : 2, o + 0.15]); break; } s2 += 1; } }
  if (!blizko.length && !kStani.length) continue;
  // Cestu rozdělíme na kratší kousky, aby se mohla zúžit jen u domu.
  const tb = [t.body[0]], tu = [t.uzly[0]], d = [0]; for (let i = 1; i < t.body.length; i++) { const [a, b] = [t.body[i - 1], t.body[i]], e = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(e / 3)), z = d.at(-1); for (let k = 1; k <= n; k++) { tb.push(k === n ? b : [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); tu.push(k === n ? t.uzly[i] : `${t.id}-${i}-${k}`); d.push(z + e * k / n); } }
  t.hrube = t.body; t.body = tb; t.uzly = tu;
  const strana = (k) => d.map((x) => { let w = W; for (const b of blizko) w = Math.min(w, Math.max(1.2, b[k]) + Math.max(0, Math.abs(b[0] - x) - 3) * 0.3); for (const b of kStani) if (b[1] === k && Math.abs(b[0] - x) < 1.6 && w >= W - 0.01) w = Math.max(w, b[2]); return w; });      // náběh do zúžení je pozvolný
  t.kraje = [strana(1), strana(2)]; if (blizko.length) zpravaUzke.push(`${t.znacky.name ?? h} ${Math.min(...t.kraje[0].map((l, i) => l + t.kraje[1][i])).toFixed(1)}`);
}
const pasCesty = (t, navic = 0) => pas(t.body, t.kraje ? t.kraje.map((k) => k.map((w) => w + navic / 2)) : sir(t) + navic);
// Silnice, nad kterou vede most: deska je mezi břehy rovná, a dole musí zbýt aspoň 4,2 metru.
const nadjezdy = cesty.filter((t) => jeMost(t) && !PESI.has(t.znacky.highway)).map((t) => { const d = [0]; for (let i = 1; i < t.body.length; i++) d.push(d[i - 1] + Math.hypot(t.body[i][0] - t.body[i - 1][0], t.body[i][1] - t.body[i - 1][1])); return { b: t.body, d, a: zem(...t.body[0]), z: zem(...t.body.at(-1)), w: sir(t) / 2 + 3 }; });
const podMostem = (x, y) => {
  let v = Infinity;
  for (const m of nadjezdy) for (let i = 0; i + 1 < m.b.length; i++) {
    const [p, q] = [m.b[i], m.b[i + 1]], dx = q[0] - p[0], dy = q[1] - p[1], L = dx * dx + dy * dy || 1, t = ((x - p[0]) * dx + (y - p[1]) * dy) / L; if (t < 0 || t > 1 || Math.abs((x - p[0]) * dy - (y - p[1]) * dx) / Math.sqrt(L) > m.w) continue;
    const deska = m.a + (m.z - m.a) * (m.d[i] + t * Math.sqrt(L)) / m.d.at(-1); if (deska - zem(x, y) > 1.8) v = Math.min(v, deska - 4.8);
  }
  return v;
};
// Domy podle fotek mají podlahu v pevné výšce, u nich se zem pohne jen o pár centimetrů.
const pevne = []; (function hledej(o) { if (Array.isArray(o)) o.forEach(hledej); else if (o && typeof o === 'object') { const b = Array.isArray(o.obrys) ? o.obrys.filter((p) => typeof p[0] === 'number') : []; if (typeof o.nula === 'number' && b.length > 2) pevne.push({ b, o: obal(b) }); Object.values(o).forEach(hledej); } })(SKOLY);
const KLIDNE = [[-598, 66, 9]];      // u žlutých schodů k družině musí zem zůstat přesně u prvního schodu
const uPevneho = (x, y) => KLIDNE.some(([a, b, r]) => Math.hypot(a - x, b - y) < r) || pevne.some(({ b, o }) => x > o[0] - 4 && y > o[1] - 4 && x < o[2] + 4 && y < o[3] + 4 && (uvnitr([x, y], b) || b.some((p, i) => { const q = b[(i + 1) % b.length], dx = q[0] - p[0], dy = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] + dx * t - x, p[1] + dy * t - y) < 3.8; })));
const zemPodCestou = new Uint8Array(NX * NY), zpravaZeme = [], vozovka = pripravVozovky(pozemni, sir, zem, podMostem);
const DRUHY = ['louka', 'mesto', 'trava', 'pole', 'les', 'lom', 'dno'];
for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
  const x = X0 + i * KROK, y = Y0 + j * KROK;
  const z = zem(x, y), upraveno = KOTLINA.srovnej(x, y, srovnejTeren(x, y, z)), c = upraveno === z ? vozovka(x, y) : null;
  if (c) { zemPodCestou[j * NX + i] = c.kraj < 3.6 ? 1 : 0; if (Math.abs(c.vyska - z) * c.sila > 1 && uvnitr([x, y], hranice)) zpravaZeme.push([Math.round(x), Math.round(y), +((c.vyska - z) * c.sila).toFixed(1)]); }
  let o = c ? (c.vyska - z) * c.sila : 0; if (c && Math.abs(o) > 0.03 && uPevneho(x, y)) o = Math.sign(o) * Math.min(Math.abs(o), KLIDNE.some(([a, b, r]) => Math.hypot(a - x, b - y) < r) ? 0.03 : 0.2);
  let kopec = 0; for (const [a, b, r, h] of PLOCHY.navrsi) { const d = Math.hypot(a - x, b - y) / r; if (d < 1) kopec += h * (1 - d * d) ** 1.3; }      // travnatý kopec uprostřed velkého kruhového objezdu
  puvodni[j * NX + i] = teren[j * NX + i] = (c ? z + o : upraveno) + kopec;
}
function vybarvi(pl, co) {
  const [x0, y0, x1, y1] = obal(pl.obrys);
  for (let j = Math.max(0, Math.ceil((y0 - Y0) / KROK)); j <= Math.min(NY - 1, (y1 - Y0) / KROK); j++)
    for (let i = Math.max(0, Math.ceil((x0 - X0) / KROK)); i <= Math.min(NX - 1, (x1 - X0) / KROK); i++)
      if (vPlose([X0 + i * KROK, Y0 + j * KROK], pl)) co(j * NX + i);
}
const budovy = plochy.filter((p) => p.znacky.building && p.znacky.building !== 'no' && vMape(p.obrys) && !SKOLY.zrusit.includes(p.id));      // zrušené budovy už ve skutečnosti nestojí
for (const b of budovy) if (NAMESTI[b.id]?.pudorys) b.obrys = NAMESTI[b.id].pudorys;      // terasa a dvorek nejsou dům
for (const b of budovy) {
  const [x0, y0, x1, y1] = obal(b.obrys), o = 22;
  vybarvi({ obrys: [[x0 - o, y0 - o], [x1 + o, y0 - o], [x1 + o, y1 + o], [x0 - o, y1 + o]], diry: [] }, (k) => { druh[k] = 1; });
}
for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {     // stromy podle výškového modelu
  const k = j * NX + i, x = X0 + i * KROK, y = Y0 + j * KROK;
  if (druh[k] === 0 && dmp(x, y) - dmr(x, y) > 5) druh[k] = 4;
}
const druhPlochy = ({ landuse: l, natural: n, leisure: r }) =>
  l === 'farmland' ? 3 : l === 'meadow' ? 0 : l === 'forest' || n === 'wood' || n === 'scrub' ? 4 : l === 'quarry' ? 5
    : ['grass', 'cemetery', 'allotments', 'flowerbed', 'village_green'].includes(l) || n === 'grassland' || ['park', 'garden', 'dog_park'].includes(r) ? 2 : -1;
for (const poradi of [3, 0, 2, 4, 5]) for (const p of plochy) {
  if (druhPlochy(p.znacky) === poradi && vMape(p.obrys)) vybarvi(p, (k) => { druh[k] = poradi; });
}

// ---------- Voda: vyhloubíme koryto a hladinu položíme do původní výšky ----------
const vodniPlochy = plochy.filter((p) => !BAZENY.some((b) => b.osm === p.id) && (p.znacky.natural === 'water' || p.znacky.leisure === 'swimming_pool') && vMape(p.obrys));
const reky = tvary.filter((t) => t.znacky.waterway === 'river' && vMape(t.body));
const vodaDily = [...vodniPlochy.flatMap((p) => trojuhelniky(p.obrys, p.diry)), ...reky.flatMap((t) => pas(t.body, 12))];
for (const d of vodaDily) vybarvi({ obrys: d, diry: [] }, (k) => { if (zemPodCestou[k]) return; teren[k] = puvodni[k] - HLOUBKA_VODY; druh[k] = 6; });

// Koupaliště: hladina je rovná a má pevnou výšku. Obrys sahá kus za břeh, kde ho zakryje zem, takže voda ke břehu vždycky doléhá.
for (const b of BAZENY) for (const d of trojuhelniky(b.obrys)) vybarvi({ obrys: d, diry: [] }, (k) => { if (puvodni[k] < b.hladina - 0.35) teren[k] = Math.max(b.hladina - b.hloubka, puvodni[k] - 0.45); if (teren[k] < b.hladina) druh[k] = 6; });
for (const b of BAZENY) for (const d of trojuhelniky(podleId.get(b.osm).body.slice(0, -1))) vybarvi({ obrys: d, diry: [] }, (k) => { teren[k] = Math.min(teren[k], b.hladina - 0.5); druh[k] = 6; });      // uvnitř nádrže nesmí nic vyčnívat

// Písečná pláž klesá do vody rovnoměrně, aby byl břeh hladký a ne zubatý.
for (const { hladina, plaz: [[ax, ay], [bx, by]] } of BAZENY) vybarvi({ obrys: [[ax, ay - 11], [bx, by - 11], [bx, by + 7], [ax, ay + 7]], diry: [] }, (k) => {
  const x = X0 + (k % NX) * KROK, y = Y0 + Math.floor(k / NX) * KROK, o = y - (ay + (by - ay) * (x - ax) / (bx - ax)); teren[k] = hladina + o * (o > 0 ? 0.075 : 0.13); druh[k] = o < 0 ? 6 : 2;
});

// Přesná výška na trojúhelníku terénu (stejné dělení buněk používá i hra).
function naMrizce(pole, x, y) {
  const fx = Math.max(0, Math.min(NX - 1.001, (x - X0) / KROK)), fy = Math.max(0, Math.min(NY - 1.001, (y - Y0) / KROK));
  const i = Math.floor(fx), j = Math.floor(fy), a = fx - i, b = fy - j, k = j * NX + i;
  const v00 = pole[k], v10 = pole[k + 1], v01 = pole[k + NX], v11 = pole[k + NX + 1];
  return a >= b ? v00 + (v10 - v00) * a + (v11 - v10) * b : v00 + (v11 - v01) * a + (v01 - v00) * b;
}

// ---------- Sběr trojúhelníků po dlaždicích ----------
class Sit {
  constructor() { this.body = []; this.barvy = []; this.indexy = []; this.stredni = []; this.drobne = []; this.okna = []; this.druhy = []; this.mapa = new Map(); }
  bod([x, y, z, u = 0, v = 0], c, s) {               // osy hry: x = východ, y = nahoru, z = jih; jednotka 1 cm
    const q = [Math.round(x * 100), Math.round(z * 100), Math.round(-y * 100)], okno = [u, v, s?.W ?? 0, s?.H ?? 0].map((m) => Math.round(m * 100)), klic = `${q}|${c}|${s ? `${okno}|${s.d}` : ''}`;
    let i = this.mapa.get(klic);
    if (i === undefined) { i = this.body.length / 3; this.body.push(...q); this.barvy.push(...c, ...(c.length < 4 ? [255] : [])); this.okna.push(...okno); this.druhy.push(...(s?.d ?? [0, 0, 0, 0])); this.mapa.set(klic, i); }
    return i;
  }
  troj(t, c, s) { const k = t.map((p) => this.bod(p, c, s)); if (new Set(k).size === 3) (s?.drob ? this.drobne : s?.stred ? this.stredni : this.indexy).push(...k); }
}
const dily = Array.from({ length: SLOUPCU * RADKU }, () => ({ domy: new Sit(), povrch: new Sit() }));
const dilek = (x, y) => {
  const s = Math.max(0, Math.min(SLOUPCU - 1, Math.floor((x - X0) / DILEK))), r = Math.max(0, Math.min(RADKU - 1, Math.floor((y - Y0) / DILEK)));
  return { d: dily[r * SLOUPCU + s], sx: X0 + (s + 0.5) * DILEK, sy: Y0 + (r + 0.5) * DILEK };
};
const doDomu = (x, y) => { const { d, sx, sy } = dilek(x, y); return (t, c, s) => d.domy.troj(t.map((p) => [p[0] - sx, p[1] - sy, ...p.slice(2)]), c, s); };

// Čtvrtá složka barvy říká, jaký je to povrch: 0 voda, 60 chodník z kostek, 100 velké dlaždice, 180 asfalt, 255 ostatní.
const PRUHLEDNOST = { [B.CESTY.voda]: 0, [B.CESTY.bazen]: 0, [B.CESTY.dlazba]: 100, [B.CESTY.chodnik]: 60, [B.CESTY.dlazbaSeda]: 100, [B.CESTY.silnice]: 180, [B.CESTY.obytna]: 180, [B.CESTY.sluzebni]: 180, [B.CESTY.parkoviste]: 180 };

// Položí vypuklý kus plochy na terén: rozřeže ho podle trojúhelníků terénu. pole = výšky terénu, nebo jedno číslo pro rovinu.
function poloz(kus, barva, pole, posun) {
  const [x0, y0, x1, y1] = obal(kus), c = [...col(barva), PRUHLEDNOST[barva] ?? 255];
  for (let i = Math.max(0, Math.floor((x0 - X0) / KROK)); i <= Math.min(NX - 2, (x1 - X0) / KROK); i++) {
    const x = X0 + i * KROK;
    const sloupec = orizni(orizni(kus, 1, 0, -x), -1, 0, x + KROK);
    if (sloupec.length < 3) continue;
    for (let j = Math.max(0, Math.floor((y0 - Y0) / KROK)); j <= Math.min(NY - 2, (y1 - Y0) / KROK); j++) {
      const y = Y0 + j * KROK, bunka = orizni(orizni(sloupec, 0, 1, -y), 0, -1, y + KROK);
      if (bunka.length < 3) continue;
      const { d, sx, sy } = dilek(x + 1, y + 1);
      for (const z of [1, -1]) {
        const p = orizni(bunka, z, -z, -z * (x - y));
        if (p.length < 3 || plochaSeZnamenkem(p) < 0.003) continue;
        const v = p.map(([a, b]) => [a - sx, b - sy, (typeof pole === 'number' ? pole : naMrizce(pole, a, b)) + posun]);
        for (let k = 1; k + 1 < v.length; k++) d.povrch.troj([v[0], v[k], v[k + 1]], c);
      }
    }
  }
}

// ---------- Ulice ----------
if (process.env.VYPIS_CESTY) await writeFile(process.env.VYPIS_CESTY, JSON.stringify(cesty.map((t) => ({ id: t.id, druh: t.znacky.highway, jmeno: t.znacky.name ?? '', sirka: sir(t), kraje: t.kraje, most: jeMost(t), tunel: !!t.znacky.tunnel, body: t.body.map((b) => b.map((v) => +v.toFixed(2))), uzly: t.uzly }))));      // pro kontrolu města
const barvaCesty = ({ highway: h, barva }) => barva ? barva : h === 'path' || h === 'track' ? B.CESTY.pesina : PESI.has(h) ? B.CESTY.chodnik
  : ['service', 'raceway', 'construction'].includes(h) ? B.CESTY.sluzebni : ['residential', 'living_street'].includes(h) ? B.CESTY.obytna : B.CESTY.silnice;
// Zjednodušení: ulice se jménem ve městě mají po stranách úzký chodník, i když ho OSM neuvádí.
const maChodnik = (t) => t.znacky.name && ['residential', 'tertiary', 'living_street'].includes(t.znacky.highway) && t.znacky.sidewalk !== 'no'
  && t.body.some(([x, y]) => druh[Math.round((y - Y0) / KROK) * NX + Math.round((x - X0) / KROK)] === 1);

const TRAVNIKY = new Set([1492334094, 1492334095, 1492334096, 938870914, 1546207669, 854503625, 1421249841, 1421249842, 1421017685, 1421017686, 1421017687, 1421017701, 1421017702, 1421017703, 1421017704, 1421035158, 1421035159, 1421235296]);      // malé trávníky u nádraží, na Farském náměstí, v Nových domovech a ve Školní, na hrubou mřížku terénu jsou moc drobné
const PODLE_DAT = new Set([760956432, 760956433, 760956434, 760956436, 760956438, 10546759, 232067759, 116178084, 238135993, 938440512, 938440513, 938440515, 938440516, 938440517, 938879214, 940688375, 938847427, 944262310]);      // ovál, stadion, tenis a hřiště na koupališti se kreslí přesně podle dat
const BEZ_PRUHU = new Set([238257864, 938459643, 1268833152, 1268833153, ...PLOCHY.bezPruhu]);      // pěšiny na školním dvoře: chodí se po nich, ale vidět je asfalt a dlažba z dat
const VRSTVY = [
  ...plochy.filter((p) => p.znacky.amenity === 'bus_station').map((p) => [p, B.CESTY.sluzebni]),
  ...plochy.filter((p) => (p.znacky.leisure === 'pitch' || p.znacky.leisure === 'track') && !PODLE_DAT.has(p.id)).map((p) => [p, B.CESTY.hriste]),
  ...plochy.filter((p) => p.znacky.leisure === 'playground' || (p.znacky.natural === 'sand' && !PODLE_DAT.has(p.id))).map((p) => [p, B.CESTY.piskoviste]),
  ...plochy.filter((p) => p.znacky.amenity === 'parking' && !p.znacky.building).map((p) => [p, B.CESTY.parkoviste]),
  ...plochy.filter((p) => p.znacky.highway === 'pedestrian' || (p.znacky.highway === 'footway' && p.znacky.area === 'yes')).map((p) => [p, B.CESTY.dlazba]),
  ...plochy.filter((p) => p.znacky.public_transport === 'platform').map((p) => [p, B.CESTY.chodnik]),
  ...plochy.filter((p) => TRAVNIKY.has(p.id)).map((p) => [p, B.POVRCHY.trava]),
];

const blizko = (t) => t.body.some(([x, y]) => x > -1350 && x < 1450 && y > -1450 && y < 1300);
const dulezitost = (t) => sir(t);
const jeDetail = (t) => PESI.has(t.znacky.highway) || t.znacky.highway === 'track';
// Pod kraj mostu protáhneme i silnici s chodníkem na zemi, aby na sebe na konci mostu přesně navazovaly.
const kusOd = (b, o) => { const v = [b[0]]; for (let i = 1; i < b.length; i++) { const d = Math.hypot(b[i][0] - b[i - 1][0], b[i][1] - b[i - 1][1]); if (d >= o) { v.push([b[i - 1][0] + (b[i][0] - b[i - 1][0]) * o / d, b[i - 1][1] + (b[i][1] - b[i - 1][1]) * o / d]); break; } v.push(b[i]); o -= d; } return v; };
const naKraji = new Set(pozemni.flatMap((t) => [...t.uzly])), podMosty = cesty.filter(jeMost).flatMap((m) => [[m.uzly[0], m.body], [m.uzly.at(-1), [...m.body].reverse()]].filter(([u]) => naKraji.has(u)).map(([, b]) => ({ id: m.id, znacky: m.znacky, uzly: [], body: kusOd(b, 3) })));
const kreslene = [...pozemni, ...podMosty];
const ulozCesty = (seznam) => { for (const t of [...seznam].sort((a, b) => dulezitost(a) - dulezitost(b))) for (const k of pasCesty(t)) poloz(k, barvaCesty(t.znacky), teren, 0.03); };
// 1) detaily, které hra v dálce nekreslí
// Náměstí je podle fotek vydlážděné až k domům.
const DLAZBA_NAMESTI = [[-48.3, 5], [-47.2, -6], [-45.4, -15.8], [-43.8, -31.3], [-37.6, -31], [-9.5, -26.2], [7.3, -24.3], [27.3, -22.4], [47.7, -20.2], [49, -15.4], [47.3, 15.5], [47.2, 31], [45, 42], [16, 33.2], [-12.8, 28.7], [-27.5, 26.4], [-42, 24.5], [-48.5, 21], [-47.9, 16.4]];
// Zaparkované auto stojí na zpevněné ploše, ne v trávě: dostane kousek asfaltu protažený k nejbližší silnici.
for (const misto of Object.values(await cti('mista-veci'))) for (const [co, kde] of Object.entries(misto?.kusy ?? {})) if (/^(auto[BSCMZ]|dodavka)/.test(co) && !/autobus/i.test(co)) for (const [x, y, u] of kde) {
  const a = [Math.cos(u), Math.sin(u)], b = [-a[1], a[0]], pul = [1.35, co === 'dodavka' ? 3.1 : 2.5]; let n = null;
  for (const t of pozemni) if (!jeDetail(t)) for (let i = 0; i + 1 < t.body.length; i++) { const [p, q] = [t.body[i], t.body[i + 1]]; if (Math.min(p[0], q[0]) - 12 > x || Math.max(p[0], q[0]) + 12 < x || Math.min(p[1], q[1]) - 12 > y || Math.max(p[1], q[1]) + 12 < y) continue; const dx = q[0] - p[0], dy = q[1] - p[1], s = Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy || 1))), m = [p[0] + dx * s - x, p[1] + dy * s - y], d = Math.hypot(...m) - sir(t) / 2; if (!n || d < n.d) n = { d, m }; }
  const roh = [[-pul[0], pul[0]], [-pul[1], pul[1]]]; if (n && n.d < 9) { const k = [n.m[0] * a[0] + n.m[1] * a[1], n.m[0] * b[0] + n.m[1] * b[1]], j = Math.abs(k[0]) > Math.abs(k[1]) ? 0 : 1; if (k[j] > 0) roh[j][1] = Math.max(roh[j][1], k[j]); else roh[j][0] = Math.min(roh[j][0], k[j]); }
  poloz([[0, 0], [1, 0], [1, 1], [0, 1]].map(([i, j]) => [x + a[0] * roh[0][i] + b[0] * roh[1][j], y + a[1] * roh[0][i] + b[1] * roh[1][j]]), B.CESTY.parkoviste, teren, 0.03);
}
for (const d of [DLAZBA_NAMESTI, DLAZBA_U_LINECKE]) for (const t of trojuhelniky(d)) poloz(t, d === DLAZBA_NAMESTI ? B.CESTY.dlazba : B.CESTY.chodnik, teren, 0.03);
for (const d of PLOCHY.asfalt) for (const t of trojuhelniky(d)) poloz(t, B.CESTY.parkoviste, teren, 0.03);      // parkoviště před domy podle fotek
for (const d of PLOCHY.sterk) for (const t of trojuhelniky(d)) poloz(t, '#b3ab9d', teren, 0.03);
for (const d of PLOCHY.chodnik) for (const t of trojuhelniky(d)) poloz(t, B.CESTY.chodnik, teren, 0.03);
for (const [d, barva] of DLAZBA_PRUJEZDU) for (const t of trojuhelniky(d)) poloz(t, barva, teren, 0.03);
// bezChodniku = plochy z fotek, kde u silnice chodník ve skutečnosti není (třeba vede až za stromy): pás se tam na té straně zúží na nulu
const sirkyChodniku = (t) => [1, -1].map((strana) => t.body.map((p, i) => {
  const a = t.body[Math.max(0, i - 1)], c = t.body[Math.min(t.body.length - 1, i + 1)], L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, w = t.kraje ? t.kraje[strana > 0 ? 0 : 1][i] : sir(t) / 2, o = (w + 1) * strana, q = [p[0] - (c[1] - a[1]) / L * o, p[1] + (c[0] - a[0]) / L * o];
  return PLOCHY.bezChodniku.some((h) => uvnitr(q, h)) ? w - 0.3 : w + 1.6;
}));
for (const t of kreslene.filter(maChodnik)) for (const k of PLOCHY.bezChodniku.length ? pas(t.body, sirkyChodniku(t)) : pasCesty(t, 3.2)) poloz(k, B.CESTY.chodnik, teren, 0.03);
ulozCesty(kreslene.filter((t) => jeDetail(t) && blizko(t) && !BEZ_PRUHU.has(t.id)));
for (const d of dily) d.detail = d.povrch.indexy.length;
// 2) plochy, silnice a voda. Pozdější překrývá dřívější.
ulozCesty(kreslene.filter((t) => !jeDetail(t) && BEZ_PRUHU.has(t.id)));      // cesty přes parkoviště: plochy z fotek je překryjí, jen spojka se silnicí zůstane vidět
for (const [p, b] of VRSTVY) if (vMape(p.obrys)) for (const t of trojuhelniky(p.obrys, p.diry)) poloz(t, b, teren, 0.03);
for (const [barva, d] of PLOCHY.barevne) for (const t of trojuhelniky(d)) poloz(t, B.CESTY[barva] ?? barva, teren, 0.03);      // ovál: dráha, tráva, dlažba
for (const t of tvary) if (['stream', 'ditch'].includes(t.znacky.waterway) && !t.znacky.tunnel && vMape(t.body)) for (const k of pas(t.body, 1.3)) poloz(k, B.CESTY.voda, teren, 0.03);
ulozCesty(kreslene.filter((t) => !jeDetail(t) && !BEZ_PRUHU.has(t.id)));
for (const k of vodaDily) poloz(k, B.CESTY.voda, puvodni, -0.25);
for (const b of BAZENY) for (const k of trojuhelniky(b.obrys)) poloz(k, B.CESTY.bazen, b.hladina, 0);
// 3) bílé značení, také jen zblízka
for (const d of dily) d.konec = d.povrch.indexy.length;
const uMostu = new Okoli(12); for (const t of cesty.filter(jeMost)) for (const b of poCare(t.body, 1.5)) uMostu.pridej(b.x, b.y);      // na mostě by čáry prosvítaly deskou
const BILA = '#f1efe6', autem = pozemni.filter((t) => !jeDetail(t));
const naKrizeni = new Okoli(12), pocetCest = new Map();
for (const t of autem) if (t.znacky.highway !== 'service') t.uzly.forEach((u, i) => { pocetCest.set(u, (pocetCest.get(u) ?? 0) + (i && i < t.uzly.length - 1 ? 2 : 1)); if (pocetCest.get(u) > 2) naKrizeni.pridej(...t.body[i]); });
const { prechody, lavicky: lavickyUzly, lampy: lampyUzly, sloupy } = body;
let zeber = 0;
for (const t of autem) t.uzly.forEach((u, i) => {
  if (!prechody.has(u) || !blizko(t)) return;
  const [x, y] = t.body[i], p = t.body[Math.max(0, i - 1)], q = t.body[Math.min(t.body.length - 1, i + 1)], d = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const ux = (q[0] - p[0]) / d, uy = (q[1] - p[1]) / d, w = sir(t);
  prechody.delete(u); naKrizeni.pridej(x, y); zeber++;
  for (let k = -w / 2 + 0.5; k < w / 2; k += 1) poloz(obdelnicek(x - uy * k, y + ux * k, ux, uy, 3, 0.5), BILA, teren, 0.03);
});
for (const t of autem) if (['primary', 'secondary', 'tertiary'].includes(t.znacky.highway) && !t.znacky.junction && (!t.znacky.oneway || t.znacky.oneway === 'no') && blizko(t))
  for (const b of poCare(t.body, 7, 3)) if (!naKrizeni.jeBliz(b.x, b.y, 8) && !uMostu.jeBliz(b.x, b.y, 4) && !PLOCHY.bezCar.some(([x, y]) => Math.hypot(x - b.x, y - b.y) < 4)) poloz(obdelnicek(b.x, b.y, b.ux, b.uy, 3, 0.14), BILA, teren, 0.03);
for (const [barva, w, x0, y0, x1, y1] of PLOCHY.cary) { const d = Math.hypot(x1 - x0, y1 - y0); poloz(obdelnicek((x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / d, (y1 - y0) / d, d, w), barva, teren, 0.03); }      // čáry na parkovištích

// ---------- Mosty: rovná deska mezi břehy ----------
const mosty = cesty.filter(jeMost);
const konce = new Map();
for (const m of mosty) for (const u of [m.uzly[0], m.uzly.at(-1)]) konce.set(u, [...(konce.get(u) ?? []), m]);
const odCary = (p, b) => Math.min(...b.slice(1).map((q, i) => {
  const o = b[i], dx = q[0] - o[0], dy = q[1] - o[1], t = Math.max(0, Math.min(1, ((p[0] - o[0]) * dx + (p[1] - o[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(o[0] + dx * t - p[0], o[1] + dy * t - p[1]);
}));
const videno = new Set(), zpravaMosty = [];
for (const m of mosty) {
  if (videno.has(m)) continue;
  // Navazující díly téhož mostu spojíme, aby se uprostřed nepropadl.
  let uzly = [...m.uzly], body = [...m.body]; videno.add(m); const soucast = new Set([m]);
  for (const naKonci of [true, false]) for (;;) {
    const u = naKonci ? uzly.at(-1) : uzly[0], dalsi = konce.get(u).find((q) => !videno.has(q));
    if (!dalsi || konce.get(u).length !== 2) break;
    videno.add(dalsi); soucast.add(dalsi);
    let du = [...dalsi.uzly], db = [...dalsi.body];
    if ((naKonci ? du[0] : du.at(-1)) !== u) { du.reverse(); db.reverse(); }
    if (naKonci) { uzly.push(...du.slice(1)); body.push(...db.slice(1)); } else { uzly.unshift(...du.slice(0, -1)); body.unshift(...db.slice(0, -1)); }
  }
  const natahni = (p, q, o) => { const d = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1; return [p[0] + (p[0] - q[0]) / d * o, p[1] + (p[1] - q[1]) / d * o]; };
  body = [natahni(body[0], body[1], 1.5), ...body.slice(1, -1), natahni(body.at(-1), body.at(-2), 1.5)];
  body = body.flatMap((q, i) => { if (!i) return [q]; const p = body[i - 1], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.6)); return Array.from({ length: n }, (_, k) => [p[0] + (q[0] - p[0]) * (k + 1) / n, p[1] + (q[1] - p[1]) * (k + 1) / n]); });
  const s = [0]; for (let i = 1; i < body.length; i++) s.push(s[i - 1] + Math.hypot(body[i][0] - body[i - 1][0], body[i][1] - body[i - 1][1]));
  const pesi = PESI.has(m.znacky.highway), z0 = naMrizce(puvodni, ...body[0]), z1 = naMrizce(puvodni, ...body.at(-1));
  const vyska = (i) => z0 + (z1 - z0) * s[i] / s.at(-1) + (pesi ? 0.14 : 0.08), stred = body[Math.floor((body.length - 1) / 2)], stred2 = body[Math.floor((body.length - 1) / 2) + 1];
  // Kde má silnice po stranách chodník, vede i přes most. Jen když už tam vedle nestojí lávka pro pěší.
  const chodnik = !pesi && maChodnik(m) && !mosty.some((o) => !soucast.has(o) && odCary([(stred[0] + stred2[0]) / 2, (stred[1] + stred2[1]) / 2], o.body) < sir(m) / 2 + sir(o) / 2 + 2.4), vozovkaPul = sir(m) / 2;
  const sirka = chodnik ? vozovkaPul + 1.85 : (sir(m) + (pesi ? 0.4 : 1.2)) / 2;
  const ven = doDomu(...body[0]), silnice = col(barvaCesty(m.znacky)), beton = col(B.CESTY.most);
  const roh = (i, strana) => {
    const p = body[Math.max(0, i - 1)], q = body[Math.min(body.length - 1, i + 1)], d = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return [body[i][0] - (q[1] - p[1]) / d * strana, body[i][1] + (q[0] - p[0]) / d * strana];
  };
  const ctverec = (a, b, c, d, barva) => { ven([a, b, c], barva); ven([a, c, d], barva); };
  for (let i = 0; i + 1 < body.length; i++) {
    const a = vyska(i), b = vyska(i + 1), h = 0.6;
    const P0 = roh(i, -sirka), P1 = roh(i + 1, -sirka), L0 = roh(i, sirka), L1 = roh(i + 1, sirka);
    if (chodnik) { const p0 = roh(i, -vozovkaPul), p1 = roh(i + 1, -vozovkaPul), l0 = roh(i, vozovkaPul), l1 = roh(i + 1, vozovkaPul), d = col(B.CESTY.chodnik); ctverec([...p0, a], [...p1, b], [...l1, b], [...l0, a], silnice); ctverec([...P0, a], [...P1, b], [...p1, b], [...p0, a], d); ctverec([...l0, a], [...l1, b], [...L1, b], [...L0, a], d); }
    else ctverec([...P0, a], [...P1, b], [...L1, b], [...L0, a], silnice);
    ctverec([...L0, a - h], [...L1, b - h], [...P1, b - h], [...P0, a - h], beton);
    for (const [A, C, w] of [[P0, P1, 0.25], [L1, L0, 0.25]]) {     // zábradlí na obou stranách
      // Kde vedle leží další most (třeba chodník u silnice), zábradlí mezi nimi vynecháme.
      const str = [(A[0] + C[0]) / 2, (A[1] + C[1]) / 2];
      if (mosty.some((o) => !soucast.has(o) && odCary(str, o.body) < sir(o) / 2 + 0.8)) continue;
      if (!pesi && pozemni.some((o) => !PESI.has(o.znacky.highway) && Math.abs(o.body[0][0] - str[0]) + Math.abs(o.body[0][1] - str[1]) < 900 && odCary(str, o.body) < sir(o) / 2 + (maChodnik(o) ? 1.6 : 0.15))) continue;      // zábradlí nesmí přehradit příčnou ulici
      const zA = A === P0 ? a : b, zC = A === P0 ? b : a, k = A === P0 ? 1 : -1;
      const A2 = roh(A === P0 ? i : i + 1, -k * (sirka - w)), C2 = roh(A === P0 ? i + 1 : i, -k * (sirka - w)), v = 0.95;
      ctverec([...A, zA - h], [...C, zC - h], [...C, zC + v], [...A, zA + v], beton);
      ctverec([...C2, zC], [...A2, zA], [...A2, zA + v], [...C2, zC + v], beton);
      ctverec([...A, zA + v], [...C, zC + v], [...C2, zC + v], [...A2, zA + v], beton);
    }
  }
  zpravaMosty.push({ od: body[0].map((v) => +v.toFixed(1)), do: body.at(-1).map((v) => +v.toFixed(1)), jmeno: m.znacky.name ?? m.znacky.highway, stred: body[Math.floor(body.length / 2)].map(Math.round), delka: Math.round(s.at(-1)) });
}

// ---------- Body ulic: jména na displeji a návrat ze zaseknutí ----------
const jmena = [''], uliceBody = [], uliceStrany = [];   // strana = kolik decimetrů od středu se chodí (0 = pěší cesta)
const vDome = mrizkaDomu(budovy);
if (process.env.VYPIS_CESTY) await writeFile(`${process.env.VYPIS_CESTY}.domy`, JSON.stringify(budovy.map((b) => ({ id: b.id, obrys: NAMESTI[b.id]?.obrys ?? b.obrys }))));
for (const t of pozemni) {
  if (['motorway', 'motorway_link', 'construction', 'raceway', 'steps'].includes(t.znacky.highway)) continue;
  const n = t.znacky.name ?? ''; let k = jmena.indexOf(n); if (k < 0) k = jmena.push(n) - 1;
  const cara = t.hrube ?? t.body;
  for (let i = 0; i + 1 < cara.length; i++) {
    const [p, q] = [cara[i], cara[i + 1]], d = Math.hypot(q[0] - p[0], q[1] - p[1]);
    // Poslední bod cesty musí být v síti taky, jinak by na sebe křižovatky nenavazovaly.
    for (let s = 0; s < d || (i + 2 === cara.length && s < d + 8); s += 8) {
      const c = Math.min(s, d) / d, b = [p[0] + (q[0] - p[0]) * c, p[1] + (q[1] - p[1]) * c];
      if (uvnitr(b, hranice) && !vDome(b)) {
        uliceBody.push(Math.round(b[0] * 10), Math.round(b[1] * 10), k);
        uliceStrany.push(PESI.has(t.znacky.highway) || t.znacky.highway === 'track' ? 0 : Math.round(sir(t) * 5 + 8));
      }
    }
  }
}
const uliceOkoli = new Okoli(40);
for (let i = 0; i < uliceBody.length; i += 3) uliceOkoli.pridej(uliceBody[i] / 10, uliceBody[i + 1] / 10);
const kUlici = ([x, y]) => { let n = 99; for (const q of uliceOkoli.kolem(x, y)) n = Math.min(n, Math.hypot(q[0] - x, q[1] - y)); return n; };

// ---------- Domy ----------
const souhrn = { patra: 0, opraveno: 0, model: 0, odhad: 0, podleFotek: 0 }, napisy = []; let hodiny = null, sgrafito = null;
const zemHry = (x, y) => naMrizce(puvodni, x, y);
vyrizniPrujezdy(zemHry); postavDvur(zemHry, doDomu(-15, -60), napisy);
postavNastupiste(zemHry, doDomu(52, -164), napisy);
postavKulturak(budovy.find((b) => b.id === ID_KULTURAK), budovy.find((b) => b.id === ID_KNIHOVNA), zemHry, doDomu(-205, -140), napisy);
for (const t of trojuhelniky(DLAZBA_TERASY)) poloz(t, B.CESTY.chodnik, VYSKA_TERASY, 0.03);
for (const b of budovy) {
  const [x0, y0, x1, y1] = obal(b.obrys), x = (x0 + x1) / 2, y = (y0 + y1) / 2;
  if (x < X0 || y < Y0 || x > X0 + SLOUPCU * DILEK || y > Y0 + RADKU * DILEK) continue;
  if ([ID_STRECHY, ID_KULTURAK, ID_KNIHOVNA, ...ID_KOSTELY, ...idSkol(SKOLY)].includes(b.id)) { souhrn.podleFotek++; continue; }
  if (NAMESTI[b.id]?.casti) {      // dům do L poskládaný z několika křídel, každé má vlastní střechu
    const { casti, stena, strecha } = NAMESTI[b.id]; casti.forEach((obrys, i) => postavDum({ id: b.id + i, obrys, znacky: { building: 'house', 'building:levels': 1 }, barvy: { stena: col(stena), strecha: col(strecha) } }, zemHry, povrch, doDomu(x, y), (p) => vDome(p, b), kUlici)); souhrn.podleFotek++; continue;
  }
  if (NAMESTI[b.id]) {      // „obrys“ přepíše půdorys z mapy, „dalsi“ = další křídlo, „zbytek“ = obyčejné přístavby vzadu
    for (const d of [NAMESTI[b.id], ...NAMESTI[b.id].dalsi ?? []]) { const v = postavNamesti(d.obrys ? { ...b, obrys: d.obrys } : b, d, zemHry, povrch, doDomu(x, y), (p) => vDome(p, b), kUlici, napisy); hodiny ??= v.hodiny; sgrafito ??= v.sgrafito; }
    (NAMESTI[b.id].zbytek ?? []).forEach((z, i) => { const { obrys = z, patra = 2, stena = NAMESTI[b.id].stena } = z; postavDum({ id: b.id + i, obrys, znacky: { building: 'house', 'building:levels': patra }, barvy: { stena: col(stena), strecha: col(NAMESTI[b.id].strecha) } }, zemHry, povrch, doDomu(x, y), (p) => vDome(p, b), kUlici); });
    souhrn.podleFotek++; continue;
  }
  const v = postavDum(b, zemHry, povrch, doDomu(x, y), (p) => vDome(p, b), kUlici);
  if (v) souhrn[v.zdroj]++;
  if (process.argv.includes('--vysoke') && v?.zdroj === 'model' && v.vyska > 14) console.log('  vysoké:', Math.round(x), Math.round(y), v.vyska.toFixed(1), 'm', Math.round(x1 - x0), '×', Math.round(y1 - y0), JSON.stringify(b.znacky).slice(0, 160));
}
postavKostely(zemHry, doDomu, napisy, hodiny);
postavSkoly(SKOLY, zemHry, doDomu, napisy);
postavHrbitov(HRBITOV, zemHry, doDomu);
// Záhony s nízkými keři
for (const k of plochy.filter((p) => p.znacky.natural === 'shrubbery' && plochaSeZnamenkem(p.obrys) !== 0 && uvnitr(p.obrys[0], hranice))) {
  const [x0, y0, x1, y1] = obal(k.obrys), x = (x0 + x1) / 2, y = (y0 + y1) / 2, z = k.obrys.reduce((a, p) => a + zemHry(...p), 0) / k.obrys.length;
  hranol(k.obrys, z - 0.5, z + 0.14, col('#a9a294'), doDomu(x, y)); hranol(k.obrys.map(([a, b]) => [x + (a - x) * 0.86, y + (b - y) * 0.86]), z, z + 0.42, col('#6f9a4e'), doDomu(x, y));
}

// Kde ulice opouštějí svět, tam bude stát cedule.
const cedule = [];
for (const t of pozemni) {
  if (PESI.has(t.znacky.highway) || ['track', 'service'].includes(t.znacky.highway)) continue;
  for (let i = 0; i + 1 < t.body.length; i++) {
    const [p, q] = [t.body[i], t.body[i + 1]], pi = uvnitr(p, hranice);
    if (pi === uvnitr(q, hranice)) continue;
    let a = pi ? p : q, b = pi ? q : p;
    for (let k = 0; k < 20; k++) { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (uvnitr(m, hranice)) a = m; else b = m; }
    if (cedule.some((c) => Math.hypot(c.x - a[0], c.y - a[1]) < 40)) continue;
    const s = pi ? 1 : -1, d = Math.hypot(q[0] - p[0], q[1] - p[1]);
    cedule.push({ x: +a[0].toFixed(1), y: +a[1].toFixed(1), smer: +Math.atan2(s * (q[1] - p[1]) / d, s * (q[0] - p[0]) / d).toFixed(3), bok: sir(t) / 2 + 2 });
  }
}

// ---------- Stromy, lampy a lavičky ----------
const osy = new Okoli(12);
for (const t of cesty) for (const b of poCare(t.body, 2)) osy.pridej(b.x, b.y, [b.x, b.y, sir(t) / 2]);
const mimoCestu = (x, y, o) => { for (const q of osy.kolem(x, y)) if (Math.hypot(q[0] - x, q[1] - y) < q[2] + o) return false; return true; };
const uzel = (x, y) => Math.round((y - Y0) / KROK) * NX + Math.round((x - X0) / KROK);
const volneMisto = (x, y, o) => druh[uzel(x, y)] !== 6 && mimoCestu(x, y, o) && ![[0, 0], [1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]].some(([a, b]) => vDome([x + a, y + b]));
const okrajX = X0 + 60, okrajY = Y0 + 60;
const stromy = najdiStromy({
  koruna: (x, y) => dmp(x, y) - dmr(x, y), jeLes: (x, y) => druh[uzel(x, y)] === 4,
  volno: (x, y) => volneMisto(x, y, 0.9) && !sloupy.jeBliz(x, y, 4), meze: [okrajX, okrajY, -okrajX, Y0 + RADKU * DILEK - 60],
});
// Výškový model je z doby před přestavbou náměstí: velké stromy tam už nestojí. Nové aleje a jednotlivé stromy jsou v mapě OSM.
const naNamesti = (x, y) => x > -44 && x < 46 && y > -26 && y < 34;
for (let i = stromy.length; i--;) if (naNamesti(stromy[i].x, stromy[i].y)) stromy.splice(i, 1);
for (let i = stromy.length; i--;) if (SKOLY.bezStromu.some((o) => uvnitr([stromy[i].x, stromy[i].y], o))) stromy.splice(i, 1);
for (let i = stromy.length; i--;) if (KOTLINA.nejbliz(stromy[i].x, stromy[i].y) < 6.5) stromy.splice(i, 1);
// Strom zadaný ručně podle fotky odstoupí od silnice, když by jí stál v cestě.
const odSilnice = (x, y, o) => { for (let k = 0; k < 12; k++) { let n = null; for (const q of osy.kolem(x, y)) { const d = Math.hypot(q[0] - x, q[1] - y) - q[2]; if (d < o && (!n || d < n.d)) n = { d, q }; } if (!n) break; const d = Math.hypot(x - n.q[0], y - n.q[1]) || 1; x += (x - n.q[0]) / d * (o - n.d + 0.05); y += (y - n.q[1]) / d * (o - n.d + 0.05); } return [x, y]; };
const maStrom = new Okoli(6); for (const t of stromy) maStrom.pridej(t.x, t.y);
const pridejStrom = (sx, sy) => { const [x, y] = odSilnice(sx, sy, 0.7); if (!uvnitr([x, y], hranice) || maStrom.jeBliz(x, y, 4) || [[0, 0], [0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]].some(([a, b]) => vDome([x + a, y + b]))) return; maStrom.pridej(x, y); stromy.push({ x, y, h: naNamesti(x, y) ? 3.5 + (Math.abs(x * 7.3) % 1) * 0.9 : 6, jehlicnan: false }); };
for (const t of tvary) if (t.znacky.natural === 'tree_row') for (const b of poCare(t.body, naNamesti(...t.body[0]) ? 5.2 : 8)) pridejStrom(b.x, b.y);
for (const [x, y] of body.stromy) pridejStrom(x, y);
for (const [sx, sy, h, druh] of STROMKY) { const [x, y] = odSilnice(sx, sy, 0.7); maStrom.pridej(x, y); stromy.push({ x, y, h, jehlicnan: druh === 'smrk', briza: druh === 'briza' }); }
for (const t of stromy) if (t.h > 8 && SMRKY.some(([x0, y0, x1, y1]) => t.x > x0 && t.y > y0 && t.x < x1 && t.y < y1)) t.jehlicnan = true;      // za autobusy, u hřbitova a u kruhového plácku stojí smrky
const uAuta = new Okoli(6); for (const m of Object.values(await cti('mista-veci'))) for (const [co, kde] of Object.entries(m?.kusy ?? {})) if (/^(auto|dodavka|kontejner|skrin)/.test(co)) for (const [x, y] of kde) uAuta.pridej(x, y);      // lampa nesmí vyrůst ze zaparkovaného auta
const lampy = [], maLampu = new Okoli(24);
const pridejLampu = (x, y, ux, uy) => {
  if (!uvnitr([x, y], hranice) || maLampu.jeBliz(x, y, 21) || uAuta.jeBliz(x, y, 2.3) || [...bezLamp, ...PLOCHY.bezLamp].some(([a, b, r]) => Math.hypot(a - x, b - y) < r) || !volneMisto(x, y, 0.3)) return;
  maLampu.pridej(x, y); lampy.push([x, y, Math.atan2(uy, ux)]);
};
for (const [x, y, u] of NOVE_LAMPY) { maLampu.pridej(x, y); lampy.push([x, y, u]); }
for (const [x, y] of lampyUzly) pridejLampu(x, y, 1, 0);
for (const t of pozemni) {
  const h = t.znacky.highway, sviti = t.znacky.lit === 'yes' || (t.znacky.name && ['residential', 'living_street', 'tertiary', 'pedestrian'].includes(h));
  if (!sviti || t.znacky.lit === 'no' || !t.body.some((p) => druh[uzel(...p)] === 1 || druh[uzel(...p)] === 2 || t.znacky.lit)) continue;
  let k = 0;
  for (const b of poCare(t.body, 15, 6)) { const s = k++ % 2 ? 1 : -1, o = sir(t) / 2 + (maChodnik(t) ? 1.9 : 0.8); pridejLampu(b.x - b.uy * o * s, b.y + b.ux * o * s, b.uy * s, -b.ux * s); }
}
const lavicky = lavickyUzly.filter((p) => uvnitr(p, hranice) && !vDome(p)).map(([x, y]) => {
  let n = 99, u = 0; for (const q of osy.kolem(x, y)) { const d = Math.hypot(q[0] - x, q[1] - y); if (d < n) { n = d; u = Math.atan2(q[1] - y, q[0] - x); } }
  if (Math.hypot(x, y) < 45) u = Math.atan2(-y, -x);      // na náměstí se kouká na kašnu
  return [x, y, u];
});
const vyskaTeren = (x, y) => naMrizce(teren, x, y);

// ---------- Uložení ----------
const kusy = []; let delka = 0;
const zabaleno = [];      // co se má po stažení rozbalit: [začátek, počet, sloupců, bajtů na číslo]
const uloz = (pole, sloupcu = 0) => {
  const od = delka; let b = Buffer.from(pole.buffer, pole.byteOffset, pole.byteLength);
  if (sloupcu && pole.length) { b = zabal(pole, sloupcu); zabaleno.push([od, pole.length, sloupcu, pole.BYTES_PER_ELEMENT]); }
  const vypln = Buffer.alloc((4 - b.length % 4) % 4); kusy.push(b, vypln); delka += b.length + vypln.length;
  return [od, pole.length];
};
const ulozSit = (s, okna) => {
  if (s.body.length / 3 > 65535) throw new Error('Dlaždice má moc bodů');
  return { b: uloz(Int16Array.from(s.body), 3), c: uloz(Uint8Array.from(s.barvy)), i: uloz(Uint16Array.from([...s.drobne, ...s.stredni, ...s.indexy]), 1), n: s.drobne.length, m: s.stredni.length, ...(okna ? { o: uloz(Int16Array.from(s.okna), 2), d: uloz(Uint8Array.from(s.druhy)) } : {}) };
};
const hlava = {
  x0: X0, y0: Y0, krok: KROK, nx: NX, ny: NY, dilek: DILEK, sloupcu: SLOUPCU, radku: RADKU, hranice, jmena, cedule, napisy, hodiny, sgrafito, mosty: zpravaMosty.filter((m) => uvnitr(m.stred, hranice)),
  barvyZeme: DRUHY.map((d) => col(B.POVRCHY[d])), dno: DRUHY.indexOf('dno'), bazeny: BAZENY.map(({ obrys, hladina }) => ({ obrys, hladina })),
  teren: uloz(Int16Array.from(teren, (v) => Math.round(v * 100)), 1), druh: uloz(druh), ulice: uloz(Int16Array.from(uliceBody)), strany: uloz(Uint8Array.from(uliceStrany)),
  // stromy: x, y, země (všechno v dm), výška v dm × 2 + 1 pro jehličnan
  stromy: uloz(Int16Array.from(stromy.flatMap((t) => [t.x * 10, t.y * 10, vyskaTeren(t.x, t.y) * 10, (Math.round(t.h * 10) * 2 + (t.jehlicnan ? 1 : 0)) * (t.briza ? -1 : 1)].map(Math.round)))),
  // lampy a lavičky: x, y, země (dm), natočení v setinách radiánu
  lampy: uloz(Int16Array.from(lampy.flatMap(([x, y, u]) => [x * 10, y * 10, vyskaTeren(x, y) * 10, u * 100].map(Math.round)))),
  lavicky: uloz(Int16Array.from(lavicky.flatMap(([x, y, u]) => [x * 10, y * 10, vyskaTeren(x, y) * 10, u * 100].map(Math.round)))),
};
hlava.dily = dily.map((d) => ({ domy: ulozSit(d.domy, true), povrch: ulozSit(d.povrch), detail: d.detail, konec: d.konec }));
hlava.zabaleno = zabaleno;
let text = Buffer.from(JSON.stringify(hlava)); text = Buffer.concat([text, Buffer.alloc((4 - text.length % 4) % 4, 32)]);
const zac = Buffer.alloc(4); zac.writeUInt32LE(text.length);
const vse = gzipSync(Buffer.concat([zac, text, ...kusy]), { level: 9 });
await writeFile(new URL('../data/mesto.mapa', import.meta.url), vse);
if (process.env.DVERE) await writeFile(process.env.DVERE, JSON.stringify(DVERE_PRUCELI));
await ulozVchody(new URL('../data/', import.meta.url));

const pocet = (k) => dily.reduce((a, d) => a + (d[k].indexy.length + d[k].stredni.length + d[k].drobne.length) / 3, 0);
console.log('Domy podle zdroje výšky:', souhrn);
console.log('Trojúhelníky: domy', pocet('domy'), 'z toho drobnosti', dily.reduce((a, d) => a + d.domy.drobne.length / 3, 0), 'střední', dily.reduce((a, d) => a + d.domy.stredni.length / 3, 0), 'povrch', pocet('povrch'), '| nejvíc bodů v dílku', Math.max(...dily.map((d) => d.povrch.body.length / 3)));
console.log('Mosty:', zpravaMosty.length, '| cedule:', cedule.length, '| body ulic:', uliceBody.length / 3, '| jména:', jmena.length - 1);
console.log('Stromy:', stromy.length, '| lampy:', lampy.length, '| lavičky:', lavicky.length, '| přechody:', zeber);
console.log('Zúžené ulice:', zpravaUzke.length, JSON.stringify(zpravaUzke));
console.log('Zem pod cestami: posun přes 1 m na', zpravaZeme.length, 'místech', JSON.stringify(zpravaZeme.sort((a, b) => Math.abs(b[2]) - Math.abs(a[2])).slice(0, 25)));
console.log('Soubor:', (vse.length / 1e6).toFixed(2), 'MB');
if (process.argv.includes('--mosty')) console.log(zpravaMosty);

// Domy na náměstí podle fotek: průčelí s opravdovými okny, výlohami, římsami a vikýři. Popis domů je v data/namesti-domy.json.
import * as B from './barvy.mjs';
import { plast, postavDum, STENA } from './budovy.mjs';
import { orizni, plochaSeZnamenkem } from './tvary.mjs';
import { otvory } from './tunely.mjs';

const b = (h) => B.odstin(h, 0);
export const BEZ = { W: 1, H: 0, d: [STENA.plocha, 0, 0, 0] };
// Drobnosti (hrany tenkých lišt, spáry mezi prkny): zdálky a do stínů se nekreslí, telefon tím ušetří desetitisíce trojúhelníků.
export const DROB = { ...BEZ, drob: true };       // kreslí se jen zblízka
export const STRED = { ...BEZ, stred: true };     // kreslí se zblízka i na střední vzdálenost, úplně v dálce ne
const BILA = '#f4f0e6';

// Vyhodí body, které leží skoro na rovné čáře, aby průčelí nebylo rozsekané.
const narovnej = (o) => o.filter((p, i) => {
  const a = o[(i + o.length - 1) % o.length], c = o[(i + 1) % o.length], d1 = Math.hypot(p[0] - a[0], p[1] - a[1]), d2 = Math.hypot(c[0] - p[0], c[1] - p[1]);
  return d1 > 0.05 && Math.abs((p[0] - a[0]) * (c[1] - p[1]) - (p[1] - a[1]) * (c[0] - p[0])) / (d1 * d2) > 0.05;
});

// Kreslí do průčelí: s = metry zleva, z = výška nad zemí, o = o kolik vystupuje ven.
export function rysovac(P, u, n, nula, ven) {
  const bod = (s, z, o, uu = 0, v = 0) => [P[0] + u[0] * s + n[0] * o, P[1] + u[1] * s + n[1] * o, nula + z, uu, v];
  const ctyr = (a, q, c, d, barva, co = BEZ) => { ven([a, q, c], barva, co); ven([a, c, d], barva, co); };
  const R = {
    bod, ctyr,
    // Kvádr přilepený na zeď
    kvadr(s0, s1, z0, z1, o, hex, od = -0.02) {
      const c = b(hex), A = bod(s0, z0, o), Q = bod(s1, z0, o), C = bod(s1, z1, o), D = bod(s0, z1, o), a = bod(s0, z0, od), q = bod(s1, z0, od), e = bod(s1, z1, od), d = bod(s0, z1, od);
      const sirka = s1 - s0, vys = z1 - z0, male = Math.max(sirka, vys, o - od) < 1.5 || Math.min(sirka, vys) < 0.45 && o - od < 1.6 ? STRED : BEZ, tenky = o <= 0.36 && od > -0.1, h = tenky ? DROB : male;
      ctyr(A, Q, C, D, c, tenky && Math.min(sirka, vys) < 0.125 ? DROB : male); ctyr(D, C, e, d, c, h); ctyr(a, q, Q, A, c, h); ctyr(a, A, D, d, c, h); ctyr(Q, q, e, C, c, h);
    },
    sklo(s, z, w, v, o, ram = '#5a3626', vyloha = false, zrno = Math.floor(Math.abs(s * 37 + z * 11)) % 200) {
      const co = { W: w, H: v, d: [STENA.sklo, zrno, 0, Number(vyloha)] }, l = s - w / 2;
      ctyr(bod(l, z, o, 0, 0), bod(l + w, z, o, w, 0), bod(l + w, z + v, o, w, v), bod(l, z + v, o, 0, v), b(ram), co);
    },
    // Vějíř trojúhelníků: jakýkoliv vypuklý nebo „hvězdicový“ obrys na zdi
    obrys(body, o, hex, stred) {
      const c = b(hex), m = stred ?? [body.reduce((a, p) => a + p[0], 0) / body.length, body.reduce((a, p) => a + p[1], 0) / body.length];
      body.forEach((p, i) => { const q = body[(i + 1) % body.length]; ven([bod(...m, o), bod(...p, o), bod(...q, o)], c, BEZ); });
    },
    // Opadaná omítka: roztřepená skvrna, pod kterou jsou vidět cihly
    cihly(s0, s1, z0, z1, o = 0.055) {
      const N = 18, m = [(s0 + s1) / 2, (z0 + z1) / 2], c = b('#a5563c'), t = Array.from({ length: N }, (_, i) => {
        const a = i / N * 2 * Math.PI, k = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), q = Math.sin(i * 12.99 + s0 * 7.1 + z0 * 3.3) * 43758.5, r = (0.84 + 0.2 * (q - Math.floor(q))) / k;
        return [m[0] + Math.cos(a) * r * (s1 - s0) / 2, m[1] + Math.sin(a) * r * (z1 - z0) / 2];
      });
      t.forEach((p, i) => { const q = t[(i + 1) % N]; ven([m, p, q].map(([s, z]) => bod(s, z, o, s, z + 5)), c, { W: 1, H: 0, d: [STENA.cihla, 0, 0, 0] }); });
    },
    okno(s, z, w, v, k = {}) {
      const r = k.sirkaRamu ?? 0.14;
      if (k.oram) R.kvadr(s - w / 2 - r, s + w / 2 + r, z - (k.rimsa ? 0.32 : r), z + v + r, 0.05, k.oram);
      R.sklo(s, z, w, v, k.vystup ?? (k.oram ? 0.07 : 0.04), k.ram);
      if (k.rimsa) R.kvadr(s - w / 2 - r - 0.12, s + w / 2 + r + 0.12, z + v + r + 0.02, z + v + r + 0.16, 0.2, k.rimsa);
      if (k.parapet !== null) R.kvadr(s - w / 2 - 0.1, s + w / 2 + 0.1, z - 0.09, z, 0.15, k.parapet ?? k.oram ?? '#8f8a80');
      if (k.kvetiny) { R.kvadr(s - w / 2, s + w / 2, z, z + 0.16, 0.3, '#4f7a3f', 0.08); R.kvadr(s - w / 2 + 0.06, s + w / 2 - 0.06, z + 0.14, z + 0.3, 0.34, k.kvetiny, 0.1); }
    },
    oblouk(s, z, w, v, o) { const r = w / 2, V = v - r * 0.75, t = [[s - r, z], [s + r, z]]; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI; t.push([s + r * Math.cos(a), z + V + r * 0.75 * Math.sin(a)]); } return t; },
  };
  return R;
}

// Přízemí: každá položka je [co, kde (0–1 zleva), šířka, výška].
const PRIZEMI = {
  okno: (R, s, w, v, d) => R.okno(s, d.oknoDole ?? 0.95, w, v, { ...d.styl, kvetiny: null }),
  vyloha(R, s, w, v, d) { R.kvadr(s - w / 2 - 0.1, s + w / 2 + 0.1, 0.35, 0.55 + v + 0.1, 0.06, d.ramVylohy ?? '#6b5a4c'); R.sklo(s, 0.5, w, v, 0.08, d.ramVylohy ?? '#6b5a4c', true); },
  dvere(R, s, w, v, d) { R.kvadr(s - w / 2 - 0.12, s + w / 2 + 0.12, 0, v + 0.14, 0.05, d.styl.oram ?? BILA); R.kvadr(s - w / 2, s + w / 2, 0.02, v, 0.08, d.dvere ?? '#5a3320'); R.sklo(s, v * 0.55, w * 0.62, v * 0.36, 0.1, d.dvere ?? '#5a3320'); },
  prosklene(R, s, w, v, d) { R.kvadr(s - w / 2 - 0.1, s + w / 2 + 0.1, 0, v + 0.1, 0.05, d.dvere ?? '#5a3320'); R.sklo(s, 0.12, w, v - 0.12, 0.07, d.dvere ?? '#5a3320', true); },
  pruchod(R, s, w, v) { R.kvadr(s - w / 2 - 0.12, s + w / 2 + 0.12, 0, v + 0.14, 0.04, '#cfc6b4'); R.kvadr(s - w / 2, s + w / 2, 0, v, 0.06, '#2b2724'); },
  portal(R, s, w, v, d) {
    const kamen = d.portal ?? '#a59b88'; R.obrys(R.oblouk(s, 0, w + 0.7, v + 0.38, 0), 0.06, kamen); R.obrys(R.oblouk(s, 0, w, v, 0), 0.09, d.vrata ?? '#4a2c1c');
    R.kvadr(s - 0.03, s + 0.03, 0.05, v - 0.3, 0.11, '#2f1c12'); R.kvadr(s - w / 2 + 0.1, s + w / 2 - 0.1, v - w * 0.42, v - w * 0.42 + 0.08, 0.11, '#2f1c12');
  },
  oblouk(R, s, w, v, d) { R.obrys(R.oblouk(s, 0.6, w + 0.36, v + 0.18, 0), 0.05, d.styl.oram ?? BILA); R.obrys(R.oblouk(s, 0.62, w, v, 0), 0.07, '#2c3a44'); R.kvadr(s - 0.03, s + 0.03, 0.62, 0.62 + v, 0.08, BILA); R.kvadr(s - w / 2, s + w / 2, 0.62 + v * 0.58, 0.68 + v * 0.58, 0.08, BILA); },
  vrataBila: (R, s, w, v) => { R.obrys(R.oblouk(s, 0, w + 0.36, v + 0.18, 0), 0.05, '#e9e4d6'); R.obrys(R.oblouk(s, 0, w, v, 0), 0.08, '#f7f5ee'); R.kvadr(s - 0.025, s + 0.025, 0.05, v - 0.1, 0.1, '#cfcabd'); },
  markyza(R, s, w, v, d) {
    const [c, e] = [b(d.markyza ?? '#f3eee6'), b(d.markyza2 ?? d.markyza ?? '#d8cfc2')], n = Math.max(2, Math.round(w / 0.9));
    for (let i = 0; i < n; i++) { const a = s - w / 2 + w * i / n, q = a + w / n, k = i % 2 ? c : e; R.ctyr(R.bod(a, v - 0.5, 1.3), R.bod(q, v - 0.5, 1.3), R.bod(q, v, 0.05), R.bod(a, v, 0.05), k); R.ctyr(R.bod(a, v - 0.72, 1.3), R.bod(q, v - 0.72, 1.3), R.bod(q, v - 0.5, 1.3), R.bod(a, v - 0.5, 1.3), k); R.ctyr(R.bod(a, v - 0.06, 0.05), R.bod(q, v - 0.06, 0.05), R.bod(q, v - 0.55, 1.29), R.bod(a, v - 0.55, 1.29), k); }
  },
  // Vchod o pár schodů výš: podesta, schody a po levé straně rampa se zábradlím (autobusové nádraží)
  vchodSchody(R, s, w, v, d) {
    const h = 0.55, K = '#9b968c', l = s - w / 2 - 0.35, p = s + w / 2 + 0.25, c = b(K);
    R.kvadr(s - w / 2 - 0.08, s + w / 2 + 0.08, h, h + v + 0.08, 0.05, '#7f878d'); R.sklo(s, h + 0.05, w, v - 0.05, 0.08, '#7f878d', 2);
    R.kvadr(l, p, -0.4, h, 1.5, K); for (let i = 1; i < 4; i++) R.kvadr(l, p - 0.6, -0.4, h - i * 0.14, 1.5 + i * 0.32, K, 1.4); R.kvadr(p - 0.6, p, -0.4, h + 0.12, 2.5, '#857f75', 1.4);
    const L = 6; R.ctyr(R.bod(l - L, 0, 1.4), R.bod(l, h, 1.4), R.bod(l, h, 0), R.bod(l - L, 0, 0), c); R.ctyr(R.bod(l - L, -0.4, 1.4), R.bod(l, -0.4, 1.4), R.bod(l, h, 1.4), R.bod(l - L, 0, 1.4), b('#857f75'));
    for (let i = 0; i <= 4; i++) { const x = l - L + 0.1 + (L - 0.2) * i / 4, z = h * i / 4; R.kvadr(x - 0.02, x + 0.02, z, z + 0.95, 1.4, '#b4babd', 1.36); if (i < 4) for (const q of [0.5, 0.92]) { const X = x + (L - 0.2) / 4; for (const o of [1.4, 1.36]) { const t = [R.bod(x, z + q, o), R.bod(X, z + h / 4 + q, o), R.bod(X, z + h / 4 + q + 0.045, o), R.bod(x, z + q + 0.045, o)]; if (o < 1.4) t.reverse(); R.ctyr(...t, b('#b4babd')); } } }
  },
  // Garážová vrata hasičů: tmavý rám, hnědá vrata a pruh skleněných tabulek
  vrata(R, s, w, v, d) {
    R.kvadr(s - w / 2 - 0.35, s + w / 2 + 0.35, -0.3, v + 0.35, 0.07, '#77756f'); R.kvadr(s - w / 2, s + w / 2, 0, v, 0.1, d.vrata ?? '#4a3a33'); R.kvadr(s - w / 2 + 0.12, s + w / 2 - 0.12, v * 0.56, v * 0.86, 0.12, '#d7d6cf');
    for (const z of [0.58, 0.725]) for (let i = 0; i < 4; i++) R.sklo(s - w / 2 + 0.12 + (w - 0.24) * (i + 0.5) / 4, v * z, (w - 0.24) / 4 - 0.08, v * 0.12, 0.13, '#d7d6cf');
  },
  pas: (R, s, w, v, d) => R.kvadr(s - w / 2, s + w / 2, v, v + 0.55, 0.1, d.pasBarva ?? '#5b6470'),
};

// Okna, přízemí, barevné plochy a nápisy na jedné stěně
// Kde na průčelích jsou dveře (pro nové podniky: DVERE=dvere.json npm run mapa zapíše jejich místa v souřadnicích hry)
export const DVERE_PRUCELI = [];
export function ozdob(R, W, d, n, napisy) {
  for (const [x0, x1, z0, z1, hex, o = 0.03] of d.pole ?? []) R.kvadr(x0 * W, x1 * W, z0, z1, o, hex);
  for (const [x0, x1, z0, z1] of d.cihly ?? []) R.cihly(x0 * W, x1 * W, z0, z1);
  // Štíty: libovolný obrys [podíl šířky, výška]. „zada“ = je vidět i zezadu, protože přečnívá nad střechu.
  for (const { body, hex, o = 0.06, zada } of d.stity ?? []) { const t = body.map(([x, z]) => [x * W, z]), m = [t.reduce((a, p) => a + p[0], 0) / t.length, t.reduce((a, p) => a + p[1], 0) / t.length]; R.obrys(t, o, hex, m); if (zada) { R.obrys([...t].reverse(), -zada, hex, m); t.forEach((p, i) => { const q = t[(i + 1) % t.length]; R.ctyr(R.bod(...p, o), R.bod(...p, -zada), R.bod(...q, -zada), R.bod(...q, o), b(hex)); }); } }
  for (const r of d.okna ?? []) {
    const xs = r.x ?? Array.from({ length: r.pocet }, (_, i) => (i + 0.5) / r.pocet);
    xs.forEach((x, i) => { const w = r.sirky?.[i] ?? r.w ?? 1.05; if (r.slepe?.includes(i)) { R.kvadr(x * W - w / 2 - 0.1, x * W + w / 2 + 0.1, r.z - 0.1, r.z + r.v + 0.1, 0.05, '#f0dda0'); return; } R.okno(x * W, r.z, w, r.v ?? 1.5, { ...d.styl, ...r.styl, kvetiny: r.kvetiny }); });
  }
  for (const [co, x, w, v] of d.prizemi ?? []) { PRIZEMI[co](R, x * W, w, v, d); if (/dvere|prosklene|portal|vrata|vchod/.test(co)) { const q = R.bod(x * W, 0, 0.9), u = Math.atan2(n[1], n[0]) - Math.PI / 2; DVERE_PRUCELI.push({ co, x: +q[0].toFixed(2), z: +(-q[1]).toFixed(2), u: +Math.atan2(Math.sin(u), Math.cos(u)).toFixed(2), napisy: (d.napisy ?? []).map((t) => t[0]).join(', ') }); } }
  for (const [text, x, z, v, barva, pozadi] of d.napisy ?? []) { const q = R.bod(x * W, z, 0.16); napisy.push({ t: text, x: +q[0].toFixed(2), y: +q[1].toFixed(2), z: +q[2].toFixed(2), u: +Math.atan2(n[1], n[0]).toFixed(3), v, b: barva, p: pozadi ?? null }); }
}

const c0 = (P, u, W) => [P[0] + u[0] * W, P[1] + u[1] * W];
export function postavNamesti(dum, d, zem, povrch, ven, jeDum, kUlici, napisy) {
  let o = plochaSeZnamenkem(dum.obrys) < 0 ? [...dum.obrys].reverse() : [...dum.obrys]; o = narovnej(o);
  // Průčelí = dlouhá stěna, která se dívá ke kašně. „smer“ to u rohových domů upřesní.
  const strany = o.map((p, i) => {
    const q = o[(i + 1) % o.length], W = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / W, (q[1] - p[1]) / W], n = [u[1], -u[0]], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], k = Math.hypot(...m);
    return { p, q, W, u, n, m, body: (jeDum([m[0] + n[0] * 0.6, m[1] + n[1] * 0.6]) ? 0 : 1) * W * Math.max(0, d.smer ? n[0] * d.smer[0] + n[1] * d.smer[1] : -(n[0] * m[0] + n[1] * m[1]) / k) / (20 + k) };
  });
  const c = strany.reduce((a, s) => (s.body > a.body ? s : a)), { p: P, u, n, W } = c, doHloubky = ([x, y]) => -(x - P[0]) * n[0] - (y - P[1]) * n[1], podel = ([x, y]) => (x - P[0]) * u[0] + (y - P[1]) * u[1];
  const nula = d.podlaha ?? Math.min(zem(...P), zem(...c.q)) * 0.5 + zem(...c.m) * 0.5, hloubka = d.hloubka ?? 14, k0 = P[0] * n[0] + P[1] * n[1];
  const predek = orizni(o, n[0], n[1], hloubka - k0), zadek = orizni(o, -n[0], -n[1], k0 - hloubka);
  const D = Math.max(...predek.map(doHloubky)), S0 = Math.min(...predek.map(podel)), S1 = Math.max(...predek.map(podel));
  const stena = b(d.stena), strecha = b(d.strecha), zrno = dum.id % 251, sk = d.zdvih / (D / 2), spodek = nula + d.okap;

  // Střecha: nejnižší z nakloněných rovin (dopředu, dozadu, případně valby po stranách).
  const roviny = d.zdvih ? [[-n[0] * sk, -n[1] * sk, k0 * sk], [n[0] * sk, n[1] * sk, (D - k0) * sk]] : [[0, 0, 0]], pu = P[0] * u[0] + P[1] * u[1], sv = sk * 1.15;
  // „polovalba“ = zkosená je jen špička štítu, číslo říká, jak vysoko nad okapem začíná
  const hv = d.polovalba ?? 0;
  // „sikmeRohy“ = dům nemá pravé úhly, zkosení střechy se proto řídí skutečnou boční hranou
  const bokem = (k) => { const s = strany.reduce((a, q) => (k * (q.n[0] * u[0] + q.n[1] * u[1]) > k * (a.n[0] * u[0] + a.n[1] * u[1]) ? q : a)); return [-s.n[0] * sv, -s.n[1] * sv, (s.p[0] * s.n[0] + s.p[1] * s.n[1]) * sv + hv]; };
  if (d.valba?.includes('L')) roviny.push(d.sikmeRohy ? bokem(-1) : [u[0] * sv, u[1] * sv, (-pu - S0) * sv + hv]);
  if (d.valba?.includes('P')) roviny.push(d.sikmeRohy ? bokem(1) : [-u[0] * sv, -u[1] * sv, (pu + S1) * sv + hv]);
  const oblasti = roviny.map((r, i) => ({ meze: roviny.filter((_, j) => j !== i).map((q) => [q[0] - r[0], q[1] - r[1], q[2] - r[2] + (roviny.indexOf(q) > i ? 1e-7 : 0)]), vyska: (p) => spodek + r[0] * p[0] + r[1] * p[1] + r[2] }));
  const vyska = (p) => Math.min(...oblasti.map((q) => q.vyska(p)));
  plast({ obrys: predek, oblasti, vyska, spodek, nula, pata: Math.min(...predek.map((p) => zem(...p))) - 0.5, strecha,
    // Boční stěna může mít jinou barvu než průčelí (P = vpravo, L = vlevo, Z = vzadu).
    stena: !d.stenaBoku ? stena : (p, q) => { const N = [q[1] - p[1], p[0] - q[0]], L = Math.hypot(...N), po = (N[0] * u[0] + N[1] * u[1]) / L, h = d.stenaBoku[po > 0.7 ? 'P' : po < -0.7 ? 'L' : N[0] * n[0] + N[1] * n[1] < 0 ? 'Z' : 'X']; return h ? b(h) : stena; },
 plocha: !d.zdvih, presah: 0, zrno,
    druhSteny: (p, q) => {
      const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], L = Math.hypot(q[0] - p[0], q[1] - p[1]), N = [(q[1] - p[1]) / L, -(q[0] - p[0]) / L];
      return d.boky || Math.abs(doHloubky(m)) < 0.2 || doHloubky(m) > D - 0.1 && zadek.length > 2 ? [STENA.plocha, 0] : jeDum([m[0] + N[0] * 0.5, m[1] + N[1] * 0.5]) ? [STENA.plocha, 0] : [STENA.dum, 0];
    } }, ven);
  if (zadek.length > 2 && plochaSeZnamenkem(zadek) > 12) postavDum({ id: dum.id, obrys: narovnej(zadek), znacky: { building: 'yes', ...(d.zadPatra ? { 'building:levels': d.zadPatra } : {}) }, barvy: { stena: B.odstin(d.stena, -0.06), strecha } }, zem, povrch, ven, jeDum, kUlici);

  const R = rysovac(P, u, n, nula, ven), styl = { oram: d.oram, ram: d.ram, rimsa: d.nadokenni, parapet: d.parapet };
  const T = { ...d, styl };
  // Sokl a barevný spodek se u průjezdu přeruší.
  let od = 0; for (const [a, c] of [...otvory(P, c0(P, u, W)).sort((e, f) => e[0] - f[0]), [1, 1]]) { if (a - od > 0.001) { R.kvadr(od * W, a * W, -0.6, 0.45, 0.06, d.sokl ?? '#a39a8a'); if (d.dole) R.kvadr(od * W + 0.02, a * W - 0.02, 0.4, d.dole[1], 0.03, d.dole[0]); } od = c; }
  R.kvadr(-0.05, W + 0.05, d.okap - 0.42, d.okap - 0.1, 0.22, d.rimsa ?? BILA); R.kvadr(-0.08, W + 0.08, d.okap - 0.12, d.okap + 0.04, 0.42, '#5b5048');
  for (const [z, hex, v = 0.16] of d.pasy ?? []) R.kvadr(0, W, z, z + v, 0.1, hex);
  for (const [x, w, hex] of d.pilastry ?? []) R.kvadr(x * W - w / 2, x * W + w / 2, 0.4, d.okap - 0.4, 0.07, hex ?? BILA);
  ozdob(R, W, T, n, napisy);
  // Boční stěny s vlastními okny a nápisy: P = vpravo od průčelí, L = vlevo
  if (d.presne) {      // stěny vzadu a po stranách přesně podle půdorysu, i když nejsou kolmé
    for (const [k, N] of [['P', u], ['L', [-u[0], -u[1]]], ['Z', [-n[0], -n[1]]]]) if (d.boky?.[k]) {
      const h = predek.map((p, i) => { const q = predek[(i + 1) % predek.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), U = [(q[0] - p[0]) / L, (q[1] - p[1]) / L]; return { p, L, U, V: [U[1], -U[0]], s: L * Math.max(0, (U[1] * N[0] - U[0] * N[1]) ** 3) }; }).reduce((a, e) => (e.s > a.s ? e : a));
      ozdob(rysovac(h.p, h.U, h.V, nula, ven), h.L, { ...T, pole: [], okna: [], prizemi: [], napisy: [], stity: [], ...d.boky[k] }, h.V, napisy);
    }
  } else if (d.boky?.P) { const Q = [P[0] + u[0] * W, P[1] + u[1] * W]; ozdob(rysovac(Q, [-n[0], -n[1]], u, nula, ven), D, { ...T, ...d.boky.P }, u, napisy); }
  if (d.boky?.L && !d.presne) ozdob(rysovac([P[0] - n[0] * D, P[1] - n[1] * D], n, [-u[0], -u[1]], nula, ven), D, { ...T, ...d.boky.L }, [-u[0], -u[1]], napisy);
  (d.vikyre ?? []).forEach((v) => vikyr(R, v, W, d, sk));
  if (d.vikyreZ) { const Rz = rysovac([P[0] + u[0] * W - n[0] * D, P[1] + u[1] * W - n[1] * D], [-u[0], -u[1]], [-n[0], -n[1]], nula, ven); for (const v of d.vikyreZ) vikyr(Rz, v, W, d, sk); }      // vikýře a štíty na zadní straně střechy
  if (d.volutovyStit) stit(R, rysovac([P[0] + n[0] * 0.13, P[1] + n[1] * 0.13], u, n, nula, ven), d.volutovyStit, W, d, sk);
  for (const [x, t, v = 1.3, w = 0.7] of d.kominy ?? []) { const z0 = d.okap + Math.min(t, D - t) * sk - 0.4; R.kvadr(x * W - w / 2, x * W + w / 2, z0, z0 + v + 0.4, -t + 0.35, d.kominBarva ?? '#a5684f', -t - 0.35); R.kvadr(x * W - w / 2 - 0.08, x * W + w / 2 + 0.08, z0 + v + 0.4, z0 + v + 0.52, -t + 0.43, '#d9d2c4', -t - 0.43); }
  let sgrafito = null;
  if (d.sirkaSgrafita) {
    for (let i = 0; i < 11; i++) R.kvadr(0.5 + i * 0.85, 0.72 + i * 0.85, 6.08, 6.55, 0.17, '#e6dfd0');     // konzolky pod římsou
    const q = R.bod(1.55 + d.sirkaSgrafita / 2, 3.45 + 2.95 / 2, 0.035); sgrafito = { x: +q[0].toFixed(2), y: +q[1].toFixed(2), z: +q[2].toFixed(2), u: +Math.atan2(n[1], n[0]).toFixed(4), s: d.sirkaSgrafita, v: 2.95 };
  }
  return { sgrafito, hodiny: d.vez ? vezRadnice(P, u, n, nula, ven, { ...d.vez, s: d.vez.x * W, stena: d.stena }) : null };
}

// Vikýř: [kde, jak hluboko ve střeše, šířka, výška, výška štítku, počet oken]
// panel = barva ploch mezi okny
function vikyr(R, [x, t, w, v, g, oken = 1, panel, barva], W, d, sk) {
  const s = x * W, z = d.okap + t * sk, t1 = t + v / sk, t2 = t + (v + g) / sk, c = b(barva ?? d.vikyrBarva ?? d.stena), r = b(d.vikyrStrecha ?? d.strecha), p = 0.18, l = s - w / 2, q = s + w / 2;
  const F = (a, h, o) => R.bod(a, h, -o);
  if (v > 0.2) { R.ctyr(F(l, z, t), F(q, z, t), F(q, z + v, t), F(l, z + v, t), c); R.ctyr(F(l, z + v, t1), F(l, z, t), F(l, z + v, t), F(l, z + v, t), c); R.ctyr(F(q, z, t), F(q, z + v, t1), F(q, z + v, t), F(q, z + v, t), c); }
  R.ctyr(F(l, z + v, t), F(q, z + v, t), F(s, z + v + g, t), F(s, z + v + g, t), c);
  R.ctyr(F(l - p, z + v - p * 0.5, t - 0.2), F(s, z + v + g + 0.05, t - 0.2), F(s, z + v + g + 0.05, t2), F(l - p, z + v - p * 0.5, t1), r); R.ctyr(F(s, z + v + g + 0.05, t - 0.2), F(q + p, z + v - p * 0.5, t - 0.2), F(q + p, z + v - p * 0.5, t1), F(s, z + v + g + 0.05, t2), r);
  const ow = Math.min(0.95, w / oken * 0.62), ov = v > 0.2 ? Math.min(1.1, v * 0.78) : g * 0.45;
  for (let i = 0; i < oken; i++) R.sklo(l + w * (i + 0.5) / oken, z + (v > 0.2 ? v * 0.12 : 0.08), v > 0.2 ? ow : w * 0.35, ov, -t + 0.04, d.ram);
  if (panel) for (let i = 1; i < oken; i++) { const a = l + w * i / oken; R.kvadr(a - (w / oken - ow) / 2 + 0.1, a + (w / oken - ow) / 2 - 0.1, z + v * 0.12, z + v * 0.12 + ov, -t + 0.03, panel, -t - 0.02); }
}

// Štít s volutami nad okapem (okrový dům č. p. 204)
function stit(R, P2, { x, w, v, hrana = '#8f6a2a', oram = '#c08f2c', oken = [-0.13, 0.13], sirkaOkna = 0.8, zOkna = 0.2, vOkna = 0.42 }, W, d, sk) {
  const s = x * W, z = d.okap, tvar = [[-0.5, 0], [0.5, 0], [0.5, 0.1], [0.42, 0.18], [0.36, 0.32], [0.33, 0.52], [0.33, 0.7], [0.36, 0.72], [0.36, 0.78], [0.28, 0.84], [0.17, 0.95], [0, 1], [-0.17, 0.95], [-0.28, 0.84], [-0.36, 0.78], [-0.36, 0.72], [-0.33, 0.7], [-0.33, 0.52], [-0.36, 0.32], [-0.42, 0.18], [-0.5, 0.1]].map(([a, h]) => [s + a * w, z + h * v]);
  R.obrys(tvar, 0.12, d.stena, [s, z + v * 0.45]); R.obrys([...tvar].reverse(), -0.2, d.stena, [s, z + v * 0.45]);
  tvar.forEach((p, i) => { const q = tvar[(i + 1) % tvar.length]; R.ctyr(R.bod(...p, 0.12), R.bod(...p, -0.2), R.bod(...q, -0.2), R.bod(...q, 0.12), b(hrana)); });
  const l = s - w * 0.33, q = s + w * 0.33, h = z + v * 0.72, g = z + v * 0.98, r = b(d.strecha), c = b(d.stena);
  R.ctyr(R.bod(l, h, -0.1), R.bod(s, g, -0.1), R.bod(s, g, -(g - z) / sk), R.bod(l, h, -(h - z) / sk), r); R.ctyr(R.bod(s, g, -0.1), R.bod(q, h, -0.1), R.bod(q, h, -(h - z) / sk), R.bod(s, g, -(g - z) / sk), r);
  R.ctyr(R.bod(l, h, -(h - z) / sk), R.bod(l, z, 0), R.bod(l, h, 0), R.bod(l, h, 0), c); R.ctyr(R.bod(q, z, 0), R.bod(q, h, -(h - z) / sk), R.bod(q, h, 0), R.bod(q, h, 0), c);
  for (const k of oken) P2.okno(s + k * w, z + v * zOkna, sirkaOkna, v * vOkna, { oram, ram: d.ram, parapet: hrana });
}

// Věž radnice. Výšky jsou odečtené z fotky podle šířky průčelí. Ručičky hodin přidá hra.
export function vezRadnice(P, u, n, nula, ven, { s, w, stena, kupole }) {
  const stred = [P[0] + u[0] * s - n[0] * (w / 2 - 0.15), P[1] + u[1] * s - n[1] * (w / 2 - 0.15)], M = '#8f8a80', V = 18.4, k = b(kupole), hodiny = [];
  for (let i = 0; i < 4; i++) {
    const N = [[n[0], n[1]], [u[0], u[1]], [-n[0], -n[1]], [-u[0], -u[1]]][i], U = [-N[1], N[0]], P0 = [stred[0] + N[0] * w / 2 - U[0] * w / 2, stred[1] + N[1] * w / 2 - U[1] * w / 2], R = rysovac(P0, U, N, nula, ven), c = w / 2;
    R.ctyr(R.bod(0, i ? 5 : -0.6, 0), R.bod(w, i ? 5 : -0.6, 0), R.bod(w, V, 0), R.bod(0, V, 0), b(stena));
    const od = i ? 7 : 0.4;
    for (const x of [0.5, w - 0.5]) { R.kvadr(x - 0.46, x + 0.46, od, 15.4, 0.1, BILA); R.kvadr(x - 0.56, x + 0.56, 15.4, 16.1, 0.2, BILA); R.kvadr(x - 0.46, x + 0.46, 16.1, 17.7, 0.12, BILA); }
    if (!i) R.kvadr(-0.1, w + 0.1, 6.55, 7.05, 0.24, BILA);
    R.kvadr(-0.12, w + 0.12, 15.95, 16.15, 0.26, BILA);
    // Hlavní římsa se nad hodinami vyklene do oblouku.
    R.kvadr(-0.28, c - 1.15, 17.75, V, 0.34, BILA); R.kvadr(c + 1.15, w + 0.28, 17.75, V, 0.34, BILA);
    const obl = Array.from({ length: 9 }, (_, j) => [c + 1.3 * Math.cos(j / 8 * Math.PI), 17.75 + 1.3 * Math.sin(j / 8 * Math.PI)]); R.obrys(obl, 0.3, BILA, [c, 17.9]);
    obl.slice(1).forEach((q, j) => { const p = obl[j]; R.ctyr(R.bod(...p, 0.3), R.bod(...p, -0.9), R.bod(...q, -0.9), R.bod(...q, 0.3), k); });
    // Ciferník
    const kruh = (r, z, hex) => R.obrys(Array.from({ length: 16 }, (_, j) => [c + r * Math.cos(j * Math.PI / 8), 17.3 + r * Math.sin(j * Math.PI / 8)]), z, hex, [c, 17.3]);
    kruh(0.98, 0.33, '#d8cfb8'); kruh(0.84, 0.36, '#23262b');
    for (let j = 0; j < 12; j++) { const a = j * Math.PI / 6, q = [c + 0.68 * Math.sin(a), 17.3 + 0.68 * Math.cos(a)], r = j % 3 ? 0.05 : 0.09; R.kvadr(q[0] - r, q[0] + r, q[1] - r, q[1] + r, 0.38, '#e2b955', 0.35); }
    const h = R.bod(c, 17.3, 0.4); hodiny.push({ x: +h[0].toFixed(2), y: +h[1].toFixed(2), z: +h[2].toFixed(2), u: +Math.atan2(N[1], N[0]).toFixed(3) });
    // Okno s obloukem, nad ním římsička; dole další okno
    R.obrys(R.oblouk(c, 12.6, 1.5, 2.6, 0), 0.06, BILA); R.obrys(R.oblouk(c, 12.85, 1.05, 2.15, 0), 0.09, i % 2 ? stena : '#2c3a44');
    if (i % 2 === 0) { R.kvadr(c - 0.03, c + 0.03, 12.85, 14.9, 0.1, BILA); R.kvadr(c - 0.5, c + 0.5, 13.9, 13.97, 0.1, BILA); }
    R.kvadr(c - 1.05, c + 1.05, 15.42, 15.62, 0.25, BILA); R.kvadr(c - 0.85, c + 0.85, 12.45, 12.6, 0.18, BILA);
    if (!i) { R.okno(c, 7.9, 0.95, 1.7, { oram: BILA, ram: BILA, rimsa: BILA }); for (const [z, v] of [[0.95, 1.4], [4.35, 1.7]]) R.okno(c, z, 0.95, v, { oram: BILA, ram: BILA }); R.kvadr(0, w, 3.55, 3.77, 0.12, BILA); }
  }
  // Báň: otočený obrys [poloměr, výška]
  const HRAN = 8, bodK = (r, z, j) => { const a = Math.atan2(n[1], n[0]) + (j + 0.5) * 2 * Math.PI / HRAN; return [stred[0] + r * Math.cos(a), stred[1] + r * Math.sin(a), nula + z, 0, 0]; };
  const otoc = (pr, hex) => { const c = b(hex); for (let i = 0; i + 1 < pr.length; i++) for (let j = 0; j < HRAN; j++) { const [[r, z], [q, y]] = [pr[i], pr[i + 1]]; ven([bodK(r, z, j), bodK(r, z, j + 1), bodK(q, y, j + 1)], c, BEZ); ven([bodK(r, z, j), bodK(q, y, j + 1), bodK(q, y, j)], c, BEZ); } };
  const R0 = rysovac([stred[0] - u[0] * (w / 2 + 0.34), stred[1] - u[1] * (w / 2 + 0.34)], u, n, nula, ven);
  R0.kvadr(0, w + 0.68, V - 0.02, V + 0.06, w / 2 + 0.34, kupole, -w / 2 - 0.34);
  otoc([[3.1, V], [2.3, 18.75], [1.72, 19.25], [2.05, 19.75], [2.25, 20.35], [2.05, 20.95], [1.45, 21.4], [1.08, 21.9], [0.98, 22.6], [1.25, 22.85], [1.25, 23], [0, 23]], kupole);
  for (let j = 0; j < HRAN; j++) { const q = bodK(0.92, 0, j), r = rysovac([q[0] - u[0] * 0.09, q[1] - u[1] * 0.09], u, n, nula, ven); r.kvadr(0, 0.18, 22.95, 24.6, 0.09, kupole, -0.09); }
  otoc([[0.05, 24.45], [1.05, 24.45], [1.22, 24.65], [0.75, 25.05], [0.92, 25.6], [0.8, 26.05], [0.42, 26.45], [0.14, 27.2], [0.05, 28.4], [0.3, 28.55], [0.3, 28.8], [0.04, 28.95], [0.04, 30.3], [0, 30.3]], kupole);
  R0.ctyr(R0.bod(w / 2 + 0.34, 29.8, -0.02), R0.bod(w / 2 + 1.2, 29.7, -0.02), R0.bod(w / 2 + 1.2, 30.1, -0.02), R0.bod(w / 2 + 0.34, 30.25, -0.02), k); R0.ctyr(R0.bod(w / 2 + 1.2, 29.7, -0.04), R0.bod(w / 2 + 0.34, 29.8, -0.04), R0.bod(w / 2 + 0.34, 30.25, -0.04), R0.bod(w / 2 + 1.2, 30.1, -0.04), k);
  return hodiny;
}

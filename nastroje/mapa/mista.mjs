// Zastřešené nástupiště na autobusovém nádraží a kulturní dům s knihovnou. Tvary podle fotek, rozměry podle mapy OSM a výškového měření.
import * as B from './barvy.mjs';
import { plast, STENA } from './budovy.mjs';
import { BEZ, rysovac } from './pruceli.mjs';
import { orizni, plochaSeZnamenkem } from './tvary.mjs';
import { zapisDvere } from './vchody.mjs';

const b = (h) => B.odstin(h, 0);
const napis = (napisy, R, n, t, s, z, o, v, barva, p = null) => { const q = R.bod(s, z, o); napisy.push({ t, x: +q[0].toFixed(2), y: +q[1].toFixed(2), z: +q[2].toFixed(2), u: +Math.atan2(n[1], n[0]).toFixed(3), v, b: barva, p }); };

// Volně stojící kvádr mezi hloubkami o0 a o1 (na rozdíl od R.kvadr má i zadní a spodní stranu).
function blok(R, s0, s1, z0, z1, o0, o1, hex) {
  const c = b(hex); R.kvadr(s0, s1, z0, z1, o1, hex, o0);
  R.ctyr(R.bod(s1, z0, o0), R.bod(s0, z0, o0), R.bod(s0, z1, o0), R.bod(s1, z1, o0), c); R.ctyr(R.bod(s0, z0, o0), R.bod(s1, z0, o0), R.bod(s1, z0, o1), R.bod(s0, z0, o1), c);
}

// ---------- Nástupiště: střecha do tvaru V na dvojitých sloupcích ----------
export const ID_STRECHY = 238966989;
export function postavNastupiste(zem, ven, napisy) {
  const A = [26.75, -169.9], Z = [78.35, -158.4], L = Math.hypot(Z[0] - A[0], Z[1] - A[1]), u = [(Z[0] - A[0]) / L, (Z[1] - A[1]) / L], n = [-u[1], u[0]], zA = zem(...A), zZ = zem(...Z);
  const spad = (s) => zA + (zZ - zA) * s / L, bod = (s, z, o) => [A[0] + u[0] * s + n[0] * o, A[1] + u[1] * s + n[1] * o, spad(s) + z, 0, 0];
  const ctyr = (p, q, r, t, c) => { ven([p, q, r], c, BEZ); ven([p, r, t], c, BEZ); };
  const ZLAB = 2.85, KRAJ = 3.5, S = 2.05, svetla = b('#c9ced1'), spodni = b('#aeb4b8'), tmava = '#4b5258';
  for (const k of [-1, 1]) {      // dvě křídla, shora i zdola, a světlý lem
    const a = bod(0, ZLAB, 0), c = bod(L, ZLAB, 0), d = bod(L, KRAJ, k * S), e = bod(0, KRAJ, k * S), dolu = (p) => [p[0], p[1], p[2] - 0.09, 0, 0];
    if (k > 0) { ctyr(a, c, d, e, svetla); ctyr(...[e, d, c, a].map(dolu), spodni); } else { ctyr(c, a, e, d, svetla); ctyr(...[d, e, a, c].map(dolu), spodni); }
    const lem = (p, q) => { ctyr(dolu(p), dolu(q), q, p, svetla); ctyr(p, q, dolu(q), dolu(p), svetla); }; lem(e, d); lem(a, e); lem(c, d);
  }
  for (let i = 0; i < 11; i++) {
    const s = 0.5 + (L - 1) * i / 10, R = rysovac([A[0] + u[0] * s, A[1] + u[1] * s], u, n, spad(s), ven);
    for (const o of [-0.26, 0.26]) blok(R, -0.05, 0.05, -0.4, ZLAB - 0.05, o - 0.05, o + 0.05, tmava);
    blok(R, -0.03, 0.03, 0.08, 0.85, -0.22, 0.22, tmava);
    for (const k of [-1, 1]) for (const t of [-0.05, 0.05]) {      // ramena, ke kraji se zužují
      const p = [R.bod(t, ZLAB - 0.42, k * 0.1), R.bod(t, KRAJ - 0.26, k * (S - 0.25)), R.bod(t, KRAJ - 0.12, k * (S - 0.2)), R.bod(t, ZLAB - 0.09, k * 0.05)]; if (k * t > 0) p.reverse(); ctyr(...p, b(tmava));
      if (t < 0) { const q = p.map((r) => [r[0] + u[0] * 0.1, r[1] + u[1] * 0.1, ...r.slice(2)]), [e, f, g, h] = k * t > 0 ? [p[3], p[2], q[2], q[3]] : [p[0], p[1], q[1], q[0]]; ctyr(e, f, g, h, b(tmava)); ctyr(h, g, f, e, b(tmava)); }
    }
    if (i % 3 === 1) { blok(R, 0.6, 2.4, 0.4, 0.46, -0.2, 0.2, '#6d757a'); for (const x of [0.75, 2.25]) blok(R, x - 0.04, x + 0.04, -0.3, 0.4, -0.15, 0.15, tmava); }      // lavičky
  }
  // Tabule s číslem stanoviště a jízdním řádem
  for (const [s, o, t] of [[8, 2.75, '3'], [20, 2.75, '4'], [32, 2.75, '5'], [12, -2.6, '2'], [28, -2.6, '1'], [44, -2.6, '6']]) {
    const x = bod(s, 0, o), g = zem(x[0], x[1]), P = [x[0], x[1]], R = rysovac(P, n, [-u[0], -u[1]], g, ven);      // dívá se na západ jako na fotce
    for (const k of [-0.32, 0.32]) blok(R, k - 0.03, k + 0.03, -0.4, 2.55, -0.03, 0.03, '#b9bfc3');
    blok(R, -0.29, 0.29, 0.9, 1.75, -0.03, 0.03, '#d5d9da'); blok(R, -0.29, 0.29, 1.95, 2.5, -0.03, 0.03, '#f2f3f0');
    for (const k of [1, -1]) napis(napisy, R, [-u[0] * k, -u[1] * k], t, 0, 2.22, 0.045 * k, 0.5, '#1f4e79');
  }
}

// ---------- Kulturní dům č. p. 305 s dřevěným křídlem knihovny ----------
export const ID_KULTURAK = 116172526, ID_KNIHOVNA = 116173308;
const ROH = [-229.6, -137.9], DOLEVA = [0.819, 0.573], VEN = [-0.573, 0.819], TERASA = 6;
// r = metry od pravého rohu průčelí doleva, d = metry od průčelí směrem k ulici
export const uKulturaku = (r, d) => [ROH[0] + DOLEVA[0] * r + VEN[0] * d, ROH[1] + DOLEVA[1] * r + VEN[1] * d];
const kde = (x, y) => [(x - ROH[0]) * DOLEVA[0] + (y - ROH[1]) * DOLEVA[1], (x - ROH[0]) * VEN[0] + (y - ROH[1]) * VEN[1]];
// Terasa před vchodem je rovná, dolní část prostranství leží o dva schody níž.
export function srovnejTeren(x, y, z) { const [r, d] = kde(x, y); return r < -9.5 || r > 23 || d < -3 || d > 21 ? z : d < 10 ? TERASA : TERASA - 0.34; }
export const DLAZBA_TERASY = [[-8.4, 14], [-8.4, 0], [19.5, 0], [19.5, 14]].map((p) => uKulturaku(...p));
export const VYSKA_TERASY = TERASA;
// Dlažba sahá až k chodníku podél Linecké
export const DLAZBA_U_LINECKE = [[-222.5, -94.5], [-227.1, -95.8], [-236.8, -103.6], [-255.5, -119], [-254, -120.2], [-235.5, -105.2], [-224.1, -96.1]];

export function postavKulturak(dum, knihovna, zem, ven, napisy) {
  const ccw = (o) => (plochaSeZnamenkem(o) < 0 ? [...o].reverse() : o), o = ccw(dum.obrys), W = 37.35, k0 = ROH[0] * VEN[0] + ROH[1] * VEN[1], HL = 9, DREVO = '#7b553e', TMAVE = '#2b2e32', OMITKA = '#e4dccf';
  const pata = Math.min(...o.map((p) => zem(...p))) - 0.6, hladke = () => [STENA.plocha, 0];
  const krabice = (obrys, v, stena, strecha = '#8d8a84') => { const h = TERASA + v; plast({ obrys, oblasti: [{ meze: [], vyska: () => h }], vyska: () => h, spodek: h, nula: TERASA, pata, stena: b(stena), strecha: b(strecha), plocha: true, zrno: 7, druhSteny: hladke }, ven); };
  krabice(orizni(o, ...VEN, HL - k0), 7, OMITKA); krabice(orizni(o, -VEN[0], -VEN[1], k0 - HL), 9.1, B0(OMITKA));
  krabice(ccw(knihovna.obrys), 3.9, DREVO);

  const u = [-DOLEVA[0], -DOLEVA[1]], R = rysovac(uKulturaku(W, 0), u, VEN, TERASA, ven), S = (r) => W - r;      // s zleva, jako u ostatních průčelí
  const sklo = (T, s, z, w, v, o) => { T.kvadr(s - w / 2 - 0.09, s + w / 2 + 0.09, z - 0.09, z + v + 0.09, o - 0.02, TMAVE); T.sklo(s, z, w, v, o, TMAVE, 2); };
  R.kvadr(0, W, 6.86, 7.06, 0.07, '#4a463f'); R.kvadr(0, W, -0.3, 0.28, 0.04, '#8e8981');
  for (const [r, w] of [[2.2, 2.3], [4.65, 2.3], [7.1, 2.3], [9.55, 2.3], [12, 2.3]]) sklo(R, S(r), 3.95, w, 1.5, 0.06);
  // Hlavní vchod: dřevěný rám, černé prosklené dveře a nápis
  R.kvadr(S(10.95), S(10.35), 0, 3.25, 0.5, DREVO); R.kvadr(S(5.35), S(4.75), 0, 3.25, 0.5, DREVO); R.kvadr(S(10.95), S(4.75), 2.8, 3.3, 0.5, DREVO); R.ctyr(R.bod(S(10.35), 2.8, 0), R.bod(S(5.35), 2.8, 0), R.bod(S(5.35), 2.8, 0.5), R.bod(S(10.35), 2.8, 0.5), b('#4a3325'));
  R.kvadr(S(10.35), S(5.35), 0, 2.8, 0.08, TMAVE); for (let i = 0; i < 4; i++) R.sklo(S(9.72) + i * 1.24, 0.1, 1.12, 2.02, 0.1, TMAVE, 2);
  zapisDvere('kulturak', R, S(7.85), 5, 2.2, VEN);
  napis(napisy, R, VEN, 'KULTURNÍ DŮM', S(7.85), 2.48, 0.12, 0.62, '#f4f4f0');
  // Vchod do knihovny v koutě
  R.kvadr(S(19.4), S(16.7), 0, 2.75, 0.9, DREVO); R.kvadr(S(19.4), S(16.55), 2.7, 2.86, 1.05, '#4a3325'); R.kvadr(S(17.95), S(16.95), 0.02, 2.15, 0.94, TMAVE); R.sklo(S(17.45), 0.1, 0.86, 1.98, 0.96, TMAVE, 2);
  napis(napisy, R, VEN, 'KNIHOVNA', S(18.0), 2.44, 0.95, 0.42, '#efe9dc');
  // Dřevěné křídlo: řada čtvercových oken do prostranství a stejná řada z druhé strany
  const strana = (P, Q, okna) => {
    const D = Math.hypot(Q[0] - P[0], Q[1] - P[1]), v = [(Q[0] - P[0]) / D, (Q[1] - P[1]) / D], N = [v[1], -v[0]], T = rysovac(P, v, N, TERASA, ven);
    T.kvadr(0, D, 3.8, 3.98, 0.1, '#4a3325'); T.kvadr(0, D, -0.8, 0.3, 0.05, '#8e8981');
    for (let i = 1; i < D / 0.45; i++) T.kvadr(i * 0.45 - 0.02, i * 0.45 + 0.02, 0.3, 3.8, 0.02, '#573a29');      // spáry mezi prkny
    for (let i = 0; i < okna; i++) sklo(T, D - 2.4 - i * 1.73, 1.05, 1.1, 1.45, 0.06); return T;
  };
  strana([-223.7, -112.3], [-213.7, -126.8], 8); strana([-218.5, -108.4], [-223.7, -112.3], 0); strana([-211.2, -118.7], [-218.5, -108.4], 5);
  // Bok a zadní strana sálu: fotka je neukazuje, proto jen klidné členění spárami a pár oken
  const spary = (T, D, v, od = 0) => { for (let k = 1; k < D / 4; k++) T.kvadr(od + k * D / Math.ceil(D / 4) - 0.04, od + k * D / Math.ceil(D / 4) + 0.04, 0.3, v, 0.03, '#c4bcae'); T.kvadr(od, od + D, v - 0.16, v + 0.06, 0.07, '#4a463f'); T.kvadr(od, od + D, -4, 0.28, 0.04, '#8e8981'); };
  const P = rysovac(uKulturaku(0, 0), [-VEN[0], -VEN[1]], u, TERASA, ven); for (const s of [2.6, 5.4]) sklo(P, s, 3.95, 1.9, 1.5, 0.06); P.kvadr(0, HL, 6.84, 7.06, 0.07, '#4a463f'); P.kvadr(0, HL, -1, 0.28, 0.04, '#8e8981'); spary(P, 23, 9.1, HL);
  const zad = [[-211.2, -164.2], [-180.6, -142.8]], Lz = Math.hypot(zad[1][0] - zad[0][0], zad[1][1] - zad[0][1]), uz = [(zad[1][0] - zad[0][0]) / Lz, (zad[1][1] - zad[0][1]) / Lz];
  const Z = rysovac(zad[0], uz, [uz[1], -uz[0]], TERASA, ven); spary(Z, Lz, 9.1); Z.kvadr(3, 5.4, -4, -1.2, 0.08, '#5b6064'); for (const s of [12, 16, 20, 24]) sklo(Z, s, 4.4, 1.5, 1.3, 0.06);

  // Terasa a dva schody dolů k ulici
  const t = rysovac(uKulturaku(19.5, 0), u, VEN, TERASA, ven); t.kvadr(0, 27.9, -0.6, 0, 14, '#c9c3b8', 0); t.kvadr(0, 27.9, -0.6, -0.17, 14.45, '#b9b3a8', 13.9);
}
const B0 = (h) => '#' + B.odstin(h, -0.05).slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

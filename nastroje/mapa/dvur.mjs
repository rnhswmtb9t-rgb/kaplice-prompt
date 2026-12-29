// Průjezd domu č. p. 206 z náměstí do dvora a dvůr bývalého pivovaru.
// Tvary podle fotek autora, rozměry podle mapy OSM, leteckého snímku a výškového měření ČÚZK.
import * as B from './barvy.mjs';
import { plast, STENA } from './budovy.mjs';
import { BEZ, rysovac } from './pruceli.mjs';
import { plochaSeZnamenkem } from './tvary.mjs';
import { TUNELY, otvory } from './tunely.mjs';
import { zapisDvere } from './vchody.mjs';

const b = (h) => B.odstin(h, 0), ccw = (o) => (plochaSeZnamenkem(o) < 0 ? [...o].reverse() : o);
const BILA = '#efece2', DREVO = '#3a2a20', CERVENA = '#7a2f2a', ZLUTA = '#e9bd62', KREM = '#f1ead0', PLECH = '#a5493f', TASKY = '#96594a';

// Souřadnice podél průjezdu: a = metry doleva (na východ), t = metry od vjezdu dovnitř
function osa(O, E) {
  const L = Math.hypot(E[0] - O[0], E[1] - O[1]), t = [(E[0] - O[0]) / L, (E[1] - O[1]) / L], l = [-t[1], t[0]];
  return { L, t, l, bod: (a, s) => [O[0] + l[0] * a + t[0] * s, O[1] + l[1] * a + t[1] * s] };
}
export const PRUJEZD = osa([-23.5, -28.65], [-20.4, -43.4]);      // z náměstí do dvora
export const PRUCHOD = osa([-16, -76.85], [-14.3, -98.1]);        // ze dvora do Dlouhé, jen pro pěší a kolo
const PUL = 1.9, OBLOUK = 1.6, VYSKA = 3.7, KOUT = [10.2, 14.3], UZKY = 0.74;      // úzkým průchodem auto neprojede
const ctverec = (F, a0, a1, t0, t1) => ccw([F.bod(a0, t0), F.bod(a1, t0), F.bod(a1, t1), F.bod(a0, t1)]);
const VYKLENEK = ccw([[-23.4, -43.2], [-23, -47.5], [-19.9, -47.5], [-19.9, -43.2]]);      // krytý kout s popelnicemi hned za průjezdem
export const DLAZBA_PRUJEZDU = [[ctverec(PRUJEZD, -OBLOUK, OBLOUK, -0.1, 0.6), '#77706a'], [ctverec(PRUJEZD, -PUL, PUL, 0.6, 14.4), '#85705f'], [ctverec(PRUJEZD, -OBLOUK, OBLOUK, 14.4, 16.4), '#6d6a66'], [ctverec(PRUCHOD, -UZKY, UZKY, 0, PRUCHOD.L + 0.3), '#8d8880']];

const STROPY = [];      // výška stropu průjezdu, průchodu a krytého kouta
// Musí se zavolat dřív, než se staví domy: řekne jim, kde mají mít díru.
export function vyrizniPrujezdy(zem) {
  const rovina = (F, v) => { const z0 = zem(...F.bod(0, 0)), z1 = zem(...F.bod(0, F.L)); return ([x, y]) => { const [ox, oy] = F.bod(0, 0), s = (x - ox) * F.t[0] + (y - oy) * F.t[1]; return z0 + (z1 - z0) * s / F.L + v; }; };
  const s1 = rovina(PRUJEZD, VYSKA), s2 = rovina(PRUCHOD, 2.65), s3 = zem(-21.5, -45.5) + 4.1;
  STROPY.splice(0, 3, s1, s2, () => s3);
  // Díra ve stěnách je o kousek větší než průjezd sám, aby v něm hrany domů neprosvítaly.
  const e = 0.06, vys = (f) => (p) => f(p) + e;
  TUNELY.push({ obrys: ctverec(PRUJEZD, -PUL - e, PUL + e, -0.6, 15.6), strop: vys(s1) }, { obrys: ctverec(PRUJEZD, PUL - 0.1, 4.4 + e, KOUT[0] - e, KOUT[1] + e), strop: vys(s1) }, { obrys: ctverec(PRUCHOD, -UZKY - e, UZKY + e, -0.6, PRUCHOD.L + 1), strop: vys(s2) }, { obrys: VYKLENEK, strop: vys(() => s3) });
}

export function postavDvur(zem, ven, napisy) {
  const ctyr = (p, q, r, s, hex) => { const c = b(hex); ven([p, q, r], c, BEZ); ven([p, r, s], c, BEZ); };
  const napis = (R, n, t, s, z, o, v, barva, p = null) => { const q = R.bod(s, z, o); napisy.push({ t, x: +q[0].toFixed(2), y: +q[1].toFixed(2), z: +q[2].toFixed(2), u: +Math.atan2(n[1], n[0]).toFixed(3), v, b: barva, p, uvnitr: 1 }); };
  // Kvádr s libovolným půdorysem
  const blok = (obrys, z0, z1, hex, dno = true) => {
    const o = ccw(obrys); o.forEach((p, i) => { const q = o[(i + 1) % o.length]; ctyr([...p, z0, 0, 0], [...q, z0, 0, 0], [...q, z1, 0, 0], [...p, z1, 0, 0], hex); });
    for (let i = 1; i + 1 < o.length; i++) { const c = b(hex); ven([o[0], o[i], o[i + 1]].map((p) => [...p, z1, 0, 0]), c, BEZ); if (dno) ven([o[0], o[i + 1], o[i]].map((p) => [...p, z0, 0, 0]), c, BEZ); }
  };
  // Stěna mezi body P a Q: kreslí se zepředu, zleva doprava
  const stena = (P, Q, nula) => { const L = Math.hypot(Q[0] - P[0], Q[1] - P[1]), u = [(Q[0] - P[0]) / L, (Q[1] - P[1]) / L], n = [u[1], -u[0]]; return { R: rysovac(P, u, n, nula, ven), L, n }; };
  // Jednoduchý dům: střecha daná výškou v každém bodě (jedna nebo dvě roviny)
  const dum = (obrys, roviny, hex, strecha, presah = 0) => {
    const o = ccw(obrys), pata = Math.min(...o.map((p) => zem(...p))) - 0.6, nula = zem(...o[0]), vyska = (p) => Math.min(...roviny.map((r) => r[0] * p[0] + r[1] * p[1] + r[2]));
    const oblasti = roviny.map((r, i) => ({ meze: roviny.filter((_, j) => j !== i).map((q) => [q[0] - r[0], q[1] - r[1], q[2] - r[2]]), vyska: (p) => r[0] * p[0] + r[1] * p[1] + r[2] }));
    plast({ obrys: o, oblasti, vyska, spodek: Math.min(...o.map(vyska)), nula, pata, stena: b(hex), strecha: b(strecha), plocha: false, presah, zrno: 3, druhSteny: () => [STENA.plocha, 0] }, ven);
  };
  // Rovina střechy: v bodě A má výšku za, směrem k bodu C stoupá do výšky zc
  const svah = (A, za, C, zc) => { const d = [C[0] - A[0], C[1] - A[1]], L2 = d[0] ** 2 + d[1] ** 2, k = (zc - za) / L2; return [d[0] * k, d[1] * k, za - (A[0] * d[0] + A[1] * d[1]) * k]; };

  // Zeď s obloukem: od s0 do s1, nahoře zN, otvor uprostřed c, široký 2·r, vysoký v. Vidět je z obou stran.
  const oblouk = (F, t, tl, a0, a1, zN, r, v, vepredu, vzadu, kameny) => {
    const z = zem(...F.bod(0, t)), N = 10, spod = v - r * 0.92, body = Array.from({ length: N + 1 }, (_, i) => { const f = Math.PI * i / N; return [-r * Math.cos(f), spod + r * 0.92 * Math.sin(f)]; });
    const p3 = (a, s, y) => [...F.bod(a, s), z + y, 0, 0], strana = (s, k, barvy) => {
      const q = (A, C, D, E2, hex) => (k > 0 ? ctyr(A, C, D, E2, hex) : ctyr(E2, D, C, A, hex)), R = 5;
      for (let i = 0; i < R; i++) { const y0 = i ? spod * i / R : -0.5, y1 = spod * (i + 1) / R, h = barvy[i % barvy.length]; q(p3(r, s, y0), p3(a1, s, y0), p3(a1, s, y1), p3(r, s, y1), h); q(p3(a0, s, y0), p3(-r, s, y0), p3(-r, s, y1), p3(a0, s, y1), h); }
      // Kameny nad obloukem se rozbíhají paprskovitě až k okraji obdélníku.
      const kraj = ([x, y]) => { const dy = Math.max(1e-6, y - spod), m = Math.min((zN - spod) / dy, (x < 0 ? a0 : a1) / (x || 1e-6)); return [x * m, spod + dy * m]; };
      body.slice(1).forEach(([x, y], i) => { const [X, Y] = body[i], [A, C] = [kraj([X, Y]), kraj([x, y])], h = barvy[i % barvy.length]; q(p3(X, s, Y), p3(x, s, y), p3(C[0], s, C[1]), p3(A[0], s, A[1]), h);
        if ((A[1] < zN - 0.01) !== (C[1] < zN - 0.01)) { const r = [x < 0 ? a0 : a1, zN]; q(p3(A[0], s, A[1]), p3(C[0], s, C[1]), p3(r[0], s, r[1]), p3(r[0], s, r[1]), h); } });
    };
    // Zepředu (od náměstí) je východ vlevo, proto se strany liší jen pořadím bodů.
    strana(t, -1, vepredu); strana(t + tl, 1, vzadu);
    body.slice(1).forEach(([x, y], i) => { const [X, Y] = body[i]; ctyr(p3(X, t, Y), p3(x, t, y), p3(x, t + tl, y), p3(X, t + tl, Y), kameny); });
    ctyr(p3(-r, t, -0.5), p3(-r, t, spod), p3(-r, t + tl, spod), p3(-r, t + tl, -0.5), kameny); ctyr(p3(r, t, spod), p3(r, t, -0.5), p3(r, t + tl, -0.5), p3(r, t + tl, spod), kameny);
    for (const [a, s0] of [[a0, 1], [a1, -1]]) { const q = [p3(a, t, -0.5), p3(a, t + tl, -0.5), p3(a, t + tl, zN), p3(a, t, zN)]; ctyr(...(s0 > 0 ? q : q.reverse()), kameny); }
    ctyr(p3(a0, t, zN), p3(a1, t, zN), p3(a1, t + tl, zN), p3(a0, t + tl, zN), kameny); ctyr(p3(a0, t + tl, zN), p3(a1, t + tl, zN), p3(a1, t, zN), p3(a0, t, zN), kameny);
  };

  // ---------- Průjezd z náměstí ----------
  const F = PRUJEZD, strop = STROPY[0], zs = (a, s) => strop(F.bod(a, s));
  oblouk(F, -0.16, 0.7, -2.5, 2.5, 4.05, OBLOUK, 3.15, ['#8a857c', '#77726a'], [BILA], '#6f6a62');
  blok(ctverec(F, -2.65, 2.65, -0.32, 0.1), zem(...F.bod(0, 0)) + 4.05, zem(...F.bod(0, 0)) + 4.27, '#8f8a80');
  oblouk(F, 14.4, 0.6, -3.5, 3.5, 3.75, OBLOUK, 3.1, [BILA], ['#e6ad5a'], '#ecd9b0');
  const zed = (a, t0, t1, doLeva) => {      // doLeva = stěna je na východní straně a dívá se na západ
    const [P, Q] = doLeva ? [F.bod(a, t0), F.bod(a, t1)] : [F.bod(a, t1), F.bod(a, t0)], z = Math.min(zem(...P), zem(...Q)), { R, L } = stena(P, Q, z);
    ctyr([...P, z - 0.5, 0, 0], [...Q, z - 0.5, 0, 0], [...Q, strop(Q), 0, 0], [...P, strop(P), 0, 0], BILA);
    return { R, L };
  };
  for (const [a, t0, t1, l] of [[PUL, 0.5, KOUT[0], true], [PUL, KOUT[1], 14.5, true], [-PUL, 0.5, 14.5, false]]) {
    zed(a, t0, t1, l); const e = l ? -0.05 : 0.05, z = Math.min(zem(...F.bod(a, t0)), zem(...F.bod(a, t1))); blok(ctverec(F, a, a + e, t0, t1), z - 0.3, zem(...F.bod(a, t0)) + 0.16, '#6b3a2c');
  }
  // Trámový strop
  ctyr([...F.bod(PUL, 0.4), zs(0, 0.4), 0, 0], [...F.bod(PUL, 14.5), zs(0, 14.5), 0, 0], [...F.bod(-PUL, 14.5), zs(0, 14.5), 0, 0], [...F.bod(-PUL, 0.4), zs(0, 0.4), 0, 0], '#4a372a');
  for (let s = 1.2; s < 14.2; s += 1.15) blok(ctverec(F, -PUL, s > KOUT[0] - 0.2 ? 4.4 : PUL, s - 0.11, s + 0.11), zs(0, s) - 0.24, zs(0, s) + 0.05, DREVO);
  // Kout s barem: o schod výš, trámy do Y, zelená stěna z rostlin a dřevěné dveře
  const [k0, k1] = KOUT, zk = zem(...F.bod(PUL, (k0 + k1) / 2)), pod = zk + 0.17, hl = 4.4;
  blok(ctverec(F, PUL - 0.1, hl, k0, k1), pod - 0.7, pod, '#7c6552', false);
  const vzadu = stena(F.bod(hl, k0), F.bod(hl, k1), pod), sever = stena(F.bod(PUL, k0), F.bod(hl, k0), pod), jih = stena(F.bod(hl, k1), F.bod(PUL, k1), pod);
  for (const s of [vzadu, sever, jih]) ctyr(s.R.bod(0, -0.6, 0), s.R.bod(s.L, -0.6, 0), s.R.bod(s.L, 4.1, 0), s.R.bod(0, 4.1, 0), BILA);
  ctyr([...F.bod(hl, k0 - 0.1), zs(0, k0) - 0.03, 0, 0], [...F.bod(hl, k1 + 0.1), zs(0, k1) - 0.03, 0, 0], [...F.bod(PUL - 0.1, k1 + 0.1), zs(0, k1) - 0.03, 0, 0], [...F.bod(PUL - 0.1, k0 - 0.1), zs(0, k0) - 0.03, 0, 0], '#4a372a');
  for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) vzadu.R.kvadr(0.03 + i * 0.36, 0.03 + (i + 1) * 0.36, j * 0.55, (j + 1) * 0.55, 0.07 + ((i * 7 + j * 5) % 4) * 0.035, ['#2f5a2c', '#3f7036', '#4c7f3a'][(i * 2 + j) % 3], 0);
  vzadu.R.kvadr(2.3, 3.5, 0, 2.2, 0.05, '#4e2f1c'); vzadu.R.kvadr(2.4, 3.4, 0.02, 2.1, 0.08, '#80502c'); for (const z of [0.25, 1.2]) vzadu.R.kvadr(2.55, 3.25, z, z + 0.7, 0.1, '#6b4022'); vzadu.R.kvadr(3.24, 3.32, 0.98, 1.1, 0.15, '#d8b45a');
  zapisDvere('bar', vzadu.R, 2.9, 1, 2.1, vzadu.n);
  napis(vzadu.R, vzadu.n, 'BAR', 0.95, 2.2, 0.24, 0.62, '#f3e8cf', '#1c1f1e');
  blok(ctverec(F, hl - 0.3, hl - 0.18, k0, k1), zk + 3.3, zk + 3.4, '#c07a45');
  for (const s of [k0 + 1.7, k0 + 3.3]) {
    blok(ctverec(F, PUL + 0.02, PUL + 0.18, s - 0.08, s + 0.08), pod - 0.1, pod + 2.35, '#5a3524');
    for (const e of [-1, 1]) { const z0 = pod + 2.3, z1 = zs(0, s), A = [F.bod(PUL + 0.02, s), F.bod(PUL + 0.18, s)], C = [F.bod(PUL + 0.02, s + e * 0.75), F.bod(PUL + 0.18, s + e * 0.75)], v = 0.18, q = (p, z) => [...p, z, 0, 0];
      for (const [i, k] of [[0, 1], [1, -1]]) { const d = [q(A[i], z0 - v), q(C[i], z1 - v), q(C[i], z1), q(A[i], z0)]; ctyr(...(k * e > 0 ? d : d.reverse()), '#5a3524'); }
      const sp = [q(A[0], z0 - v), q(A[1], z0 - v), q(C[1], z1 - v), q(C[0], z1 - v)]; ctyr(...(e > 0 ? sp : sp.reverse()), '#4a2b1c'); const hr = [q(A[1], z0), q(A[0], z0), q(C[0], z1), q(C[1], z1)]; ctyr(...(e > 0 ? hr : hr.reverse()), '#4a2b1c'); }
  }

  // ---------- Spojovací kus nad druhým obloukem a sousední křídlo ----------
  dum([[-21.6, -40.4], [-17.2, -39.6], [-17.2, -43.3], [-21.4, -43.3]], [svah([-19, -43.3], 7.6, [-19, -40], 8.8)], KREM, PLECH, 0.25);
  dum([[-17.4, -39.2], [-17.35, -43.9], [-11.3, -42.9], [-11.6, -38.2]], [svah([-17.4, -41], 7.9, [-14.4, -40.5], 10.6), svah([-11.4, -40.5], 7.9, [-14.4, -41], 10.6)], KREM, TASKY, 0.3);
  { const { R } = stena([-17.35, -43.9], [-11.3, -42.9], 1.45); for (const s of [1.6, 4.3]) { R.okno(s, 1.1, 1, 1.3, { ram: CERVENA }); R.okno(s, 4.2, 1, 1.4, { ram: CERVENA }); }
    const Z = stena([-17.38, -43.2], [-17.35, -43.9], 1.45).R; Z.kvadr(0.55, 0.66, 0, 6.3, 0.1, CERVENA); }

  // ---------- Krytý kout s popelnicemi ----------
  { const g = zem(-21.5, -45.5), h = STROPY[2]() - g, SV = '#ecc890', z = stena([-23, -47.5], [-23.4, -43.2], g), j = stena([-20.72, -47.5], [-23, -47.5], g);
    for (const s of [z, j]) ctyr(s.R.bod(0, -0.5, 0), s.R.bod(s.L, -0.5, 0), s.R.bod(s.L, h, 0), s.R.bod(0, h, 0), SV);
    const c = [[-20.2, -43.2], [-19.95, -47.5], [-23.1, -47.5], [-23.5, -43.2]].map((p) => [...p, g + h, 0, 0]); ctyr(...c, '#33302c');
    z.R.kvadr(0.7, 3.3, 0, 2.6, 0.04, CERVENA); z.R.kvadr(0.8, 3.2, 0.05, 2.5, 0.07, '#6d1f20'); for (let i = 0; i <= 8; i++) z.R.kvadr(0.8 + i * 0.29, 0.84 + i * 0.29, 0.05, 2.5, 0.13, '#1d1b1b');
    napis(j.R, j.n, 'ELEKTROOPRAVNA', 1.12, 2.2, 0.05, 0.42, '#f0c23c', '#234a72'); }

  // ---------- Křídlo podél Pivovarské: přízemní přístavba s červeným plechem ----------
  { const Z = [[-23.2, -57.6], [-21.4, -78], [-18.35, -77.2], [-20.05, -57.4]]; dum(Z, [svah([-19.2, -67], 3.3, [-22.5, -67.3], 5.4)], KREM, PLECH, 0.25);
    const { R, L } = stena(Z[2], Z[3], 0.75); R.kvadr(0, L, -0.5, 0.35, 0.04, '#d6d2c4'); for (const s of [2.2, 5, 8.2, 11, 14, 16.6]) R.okno(s, 0.85, 1.3, 1.2, { ram: CERVENA }); R.kvadr(18.1, 19.1, 0, 2.1, 0.07, CERVENA); }

  // ---------- Nízká krémová budova na východní straně dvora ----------
  { const Z = [[-11.4, -46.9], [-9.4, -65.4], [-4.1, -65], [-5.2, -46.3]]; dum(Z, [svah([-10.4, -56], 4.15, [-4.6, -55.4], 4.9)], KREM, PLECH, 0.3);
    const { R } = stena(Z[0], Z[1], 1.2), s2 = stena(Z[3], Z[0], 1.55).R; R.kvadr(0, 18.6, 2.62, 2.85, 0.1, CERVENA);
    for (const [s, w] of [[2.1, 2], [6.4, 1.5], [11.6, 1.3], [14.6, 1.2]]) R.okno(s, 0.95, w, 1.35, { ram: CERVENA });
    R.kvadr(8.5, 9.5, 0.2, 2.35, 0.05, CERVENA); R.sklo(9, 0.4, 0.75, 1.8, 0.08, CERVENA, true); R.kvadr(8.2, 9.8, -0.5, 0.2, 0.7, '#8f8a82'); R.kvadr(12.9, 13.02, -0.3, 2.7, 0.12, CERVENA); R.kvadr(7.4, 8.1, 0.7, 2.2, 0.05, '#f7f5ee');
    s2.kvadr(3.4, 4.5, -0.1, 2.1, 0.07, CERVENA); for (let i = 0; i < 6; i++) s2.kvadr(3.5 + i * 0.16, 3.56 + i * 0.16, 0, 2.05, 0.1, '#5e211d'); }
  // Vyšší domek za ní a zadní křídla
  dum([[-4.9, -65], [-4.7, -72], [-4.2, -83], [4.2, -80.8], [3.2, -64.2]], [svah([-4.8, -72], 6.1, [-0.3, -72], 7.5), svah([3.8, -72], 6.1, [-0.3, -72], 7.5)], '#efd9ae', PLECH, 0.2);
  dum([[-6.75, -71.9], [-6.5, -78], [-4.3, -78], [-4.6, -71.7]], [svah([-6.7, -74], 4.6, [-4.5, -74], 5.6)], KREM, PLECH, 0.2);
  { const { R } = stena([-4.9, -65], [-4.75, -71.8], 0.7); for (const s of [1.8, 4.8]) { R.okno(s, 1, 1.1, 1.3, { ram: CERVENA }); R.okno(s, 3.5, 1.1, 1.2, { ram: CERVENA }); } }

  // ---------- Zadní dům: dva stupňovité štíty, třetí větší a oranžová stříška nad východem do Dlouhé ----------
  const stit = (S, s0, w, okap, vrchol, hloub, bokP) => {      // okap a vrchol jsou výšky nad zemí
    const R = S.R, c = s0 + w / 2, vys = (s) => vrchol - (vrchol - okap) * Math.abs(s - c) / (w / 2), Bb = (s, z, o) => R.bod(s, z, o);
    // stěna s vynechaným otvorem, pokud jí vede průchod
    let od = 0; for (const [e, f, strop] of [...otvory(Bb(s0, 0, 0), Bb(s0 + w, 0, 0)), [1, 1]]) { const [x0, x1, x2] = [od, e, f].map((k) => s0 + k * w); if (e > od) ctyr(Bb(x0, -0.5, 0), Bb(x1, -0.5, 0), Bb(x1, okap, 0), Bb(x0, okap, 0), ZLUTA); if (strop) { const z = strop(Bb(x1, 0, 0)) - Bb(0, 0, 0)[2]; ctyr(Bb(x1, z, 0), Bb(x2, z, 0), Bb(x2, okap, 0), Bb(x1, okap, 0), ZLUTA); } od = f; }
     ven([Bb(s0, okap, 0), Bb(s0 + w, okap, 0), Bb(c, vrchol, 0)], b(ZLUTA), BEZ);
    const K = 5; for (const k of [-1, 1]) for (let i = 0; i < K; i++) { const a = c + k * w / 2 * i / K, d = c + k * w / 2 * (i + 1) / K, dole = vys(d) - 0.3, q = [Bb(a, dole, 0.07), Bb(d, dole, 0.07), Bb(d, vys(d) + 0.04, 0.07), Bb(a, vys(a) + 0.04, 0.07)]; ctyr(...(k > 0 ? q : [q[1], q[0], q[3], q[2]]), BILA); }
    R.kvadr(s0, s0 + w, okap - 0.3, okap - 0.05, 0.06, BILA); R.kvadr(s0, s0 + w, 2.75, 3, 0.05, BILA); R.kvadr(s0, s0 + 0.24, 0, okap, 0.06, BILA); R.kvadr(s0 + w - 0.24, s0 + w, 0, okap, 0.06, BILA);
    const kruh = (r, o, hex) => R.obrys(Array.from({ length: 10 }, (_, j) => [c + r * Math.cos(j * Math.PI / 5), okap + (vrchol - okap) * 0.34 + r * Math.sin(j * Math.PI / 5)]), o, hex); kruh(0.34, 0.05, BILA); kruh(0.21, 0.08, '#23262b');
    const p = 0.22, r = TASKY; ctyr(Bb(s0 - 0.1, okap - 0.05, p), Bb(c, vrchol + 0.08, p), Bb(c, vrchol + 0.08, -hloub), Bb(s0 - 0.1, okap - 0.05, -hloub), r); ctyr(Bb(c, vrchol + 0.08, p), Bb(s0 + w + 0.1, okap - 0.05, p), Bb(s0 + w + 0.1, okap - 0.05, -hloub), Bb(c, vrchol + 0.08, -hloub), r);
    if (bokP) ctyr(Bb(s0 + w, -0.5, 0), Bb(s0 + w, -0.5, -hloub), Bb(s0 + w, okap, -hloub), Bb(s0 + w, okap, 0), ZLUTA);
  };
  const vrata = (R, s, w, v) => { R.kvadr(s - w / 2, s + w / 2, 0, v, 0.06, '#8a3630'); R.sklo(s, v * 0.66, w * 0.86, v * 0.24, 0.08, '#8a3630'); R.kvadr(s - 0.03, s + 0.03, 0.05, v * 0.64, 0.09, '#6a2622'); R.kvadr(s - w / 2 + 0.12, s + w / 2 - 0.12, v * 0.3, v * 0.34, 0.09, '#6a2622'); };
  const A = [-5, -75.9], Cz = [-18.35, -77.15], r1 = stena(A, Cz, 0.55);      // společná přední čára, zleva = od východu
  stit(r1, 0, 4.9, 4.95, 7, 10, false); stit(r1, 4.9, 4.9, 4.95, 7, 10, true);
  vrata(r1.R, 2, 2.1, 2.1); r1.R.okno(4, 1.05, 1.2, 0.95, { ram: CERVENA }); r1.R.okno(2.6, 3.4, 1, 1.05, { ram: CERVENA }); r1.R.okno(6.7, 3.4, 1, 1.05, { ram: CERVENA }); vrata(r1.R, 7.4, 2.3, 2.3);
  for (const s of [4.9, 9.75]) r1.R.kvadr(s - 0.06, s + 0.06, 0, 4.8, 0.14, CERVENA);
  const o3 = 3.4, posun = (s) => { const q = r1.R.bod(s, 0, -o3); return [q[0], q[1]]; }, r3 = stena(posun(9.4), posun(16), 0.5);
  stit(r3, 0, 6.4, 5.6, 8, 9, true); r3.R.okno(1.7, 3.5, 1.2, 1.15, { ram: CERVENA }); r3.R.okno(4.6, 3.5, 1.2, 1.15, { ram: CERVENA });
  // Přístavek s oranžovou střechou: vlevo průchod do Dlouhé, vpravo červené dveře
  const P1 = r1.R.bod(9.8, 0, 0), P2 = r1.R.bod(r1.L, 0, 0), P3 = r1.R.bod(r1.L, 0, -o3), P4 = r1.R.bod(9.8, 0, -o3);
  dum([P1, P2, P3, P4].map((p) => p.slice(0, 2)), [svah(P1, 3.55, P4, 4.75)], '#e8e2cf', '#c9622f', 0.3);
  r1.R.kvadr(11.95, 13.1, 0, 2.25, 0.06, CERVENA); r1.R.sklo(12.5, 0.95, 0.8, 1.1, 0.08, CERVENA);

  // ---------- Úzký průchod do Dlouhé ----------
  { const G = PRUCHOD, st = STROPY[1], h = (a, s) => [...G.bod(a, s), 0, 0, 0], q = (a, s, z) => [...G.bod(a, s), z, 0, 0], K = 6, SE = '#dcd6c8';
    for (let i = 0; i < K; i++) { const s0 = G.L * i / K, s1 = G.L * (i + 1) / K, z0 = zem(...h(0, s0)) - 0.4, z1 = zem(...h(0, s1)) - 0.4, v0 = st(G.bod(0, s0)), v1 = st(G.bod(0, s1));
      ctyr(q(UZKY, s0, z0), q(UZKY, s1, z1), q(UZKY, s1, v1), q(UZKY, s0, v0), SE); ctyr(q(-UZKY, s1, z1), q(-UZKY, s0, z0), q(-UZKY, s0, v0), q(-UZKY, s1, v1), SE); ctyr(q(UZKY, s0, v0), q(UZKY, s1, v1), q(-UZKY, s1, v1), q(-UZKY, s0, v0), '#a79f90'); }
    for (const [s, k] of [[-0.12, 1], [G.L - 0.25, 1]]) { const z = zem(...G.bod(0, s)), v = st(G.bod(0, s)) - z; for (const e of [-1, 1]) blok(ctverec(G, e * (UZKY - 0.02), e * (UZKY + 0.2), s, s + 0.45 * k), z - 0.4, z + v + 0.2, '#b9b1a2'); blok(ctverec(G, -UZKY, UZKY, s, s + 0.45 * k), z + v - 0.02, z + v + 0.2, '#b9b1a2'); }
  }
}

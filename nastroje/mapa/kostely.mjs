// Kostel sv. Petra a Pavla, kostelík sv. Floriána, Archa a truhlárna v Bělidle. Tvary podle fotek, rozměry podle mapy OSM a výškového měření.
import * as B from './barvy.mjs';
import { hranol, plast, STENA } from './budovy.mjs';
import { BEZ, rysovac } from './pruceli.mjs';
import { plochaSeZnamenkem } from './tvary.mjs';
import { zapisDvere } from './vchody.mjs';

const b = (h) => B.odstin(h, 0), SKLO = '#33424d', MEDENKA = '#93a28a', CIHLA = '#b4583c', TMAVA_CIHLA = '#94503c';
export const ID_KOSTELY = [116178525, 391134175, 116178134, 1029390007, 116179427, 116179194, 116177979, 391134160];

// Osy stavby: s = metry podél, d = metry dovnitř. Zvenku se díváme tak, že s roste doprava.
function osy(P, Q) {
  const L = Math.hypot(Q[0] - P[0], Q[1] - P[1]), u = [(Q[0] - P[0]) / L, (Q[1] - P[1]) / L], m = [-u[1], u[0]];
  return { L, u, m, bod: (s, d) => [P[0] + u[0] * s + m[0] * d, P[1] + u[1] * s + m[1] * d] };
}
// Stěna od rohu P k rohu Q (zvenku zleva doprava)
const stena = (P, Q, nula, ven) => { const o = osy(P, Q); return Object.assign(rysovac(P, o.u, [-o.m[0], -o.m[1]], nula, ven), { L: o.L, n: [-o.m[0], -o.m[1]] }); };

// Stavba s vypuklým půdorysem (rohy proti směru hodin). sklony = jak strmě stoupá střecha od každé strany; 0 = štít, [sklon, výš] = zkosený vršek štítu.
function stavba(rohy, sklony, { nula, okap, zed, strecha, pata = nula - 1.5, presah = 0.35 }, ven) {
  if (plochaSeZnamenkem(rohy) < 0) throw new Error('Rohy musí jít proti směru hodin');
  const spodek = nula + okap, roviny = [];
  rohy.forEach((p, i) => {
    const [k, c] = [sklony[i]].flat(); if (!k) return; const q = rohy[(i + 1) % rohy.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), m = [-(q[1] - p[1]) / L, (q[0] - p[0]) / L];
    roviny.push([m[0] * k, m[1] * k, -(m[0] * p[0] + m[1] * p[1]) * k + (c ?? 0)]);
  });
  if (!roviny.length) roviny.push([0, 0, 0]);
  const oblasti = roviny.map((r, i) => ({ meze: roviny.filter((q) => q !== r).map((q) => [q[0] - r[0], q[1] - r[1], q[2] - r[2] + (roviny.indexOf(q) > i ? 1e-7 : 0)]), vyska: (p) => spodek + r[0] * p[0] + r[1] * p[1] + r[2] }));
  plast({ obrys: rohy, oblasti, vyska: (p) => Math.min(...oblasti.map((o) => o.vyska(p))), spodek, nula, pata, stena: b(zed), strecha: b(strecha), plocha: roviny.length < 2 && !roviny[0][0] && !roviny[0][1], presah, zrno: 60, druhSteny: () => [STENA.plocha, 0] }, ven);
}
// Vysoustružený tvar (báně, komín): profil = [poloměr, výška]
function soustruh([x, y], nula, profil, hex, ven, n = 8, posun = Math.PI / 8) {
  const p = (r, z, i) => { const a = posun + i * 2 * Math.PI / n; return [x + r * Math.cos(a), y + r * Math.sin(a), nula + z, 0, 0]; }, c = b(hex);
  for (let k = 0; k + 1 < profil.length; k++) for (let i = 0; i < n; i++) {
    const [[r, z], [R, Z]] = [profil[k], profil[k + 1]], A = p(r, z, i), Q = p(r, z, i + 1), C = p(R, Z, i + 1), D = p(R, Z, i);
    if (r > 0.01) ven([A, Q, C], c, BEZ); if (R > 0.01) ven([A, C, D], c, BEZ);
  }
}
// Lomené okno s kamenným lemem
function goticke(R, s, z, w, v, lem = '#cfc6b2') {
  const tvar = (r, dole, vr) => [[s - r, dole], [s + r, dole], [s + r, vr - r * 1.7], [s + r * 0.72, vr - r * 0.8], [s, vr], [s - r * 0.72, vr - r * 0.8], [s - r, vr - r * 1.7]];
  R.obrys(tvar(w / 2 + 0.18, z - 0.15, z + v + 0.25), 0.05, lem); R.obrys(tvar(w / 2, z, z + v), 0.08, SKLO); R.kvadr(s - 0.04, s + 0.04, z, z + v - 0.2, 0.1, '#8d887c');
}
const operak = (R, s, v, hex) => { R.kvadr(s - 0.4, s + 0.4, -1.5, v * 0.55, 1.2, hex); R.kvadr(s - 0.4, s + 0.4, v * 0.55, v, 0.6, hex); };

// ---------- Kostel sv. Petra a Pavla ----------
function petrPavel(zem, ven, hodiny) {
  const O = osy([202, -48], [218.22, -44.96]), P = O.bod, nula = -2.4, ZED = '#e6e0d2', VEZ = '#c4bfb0';
  const rohy = [P(-2.4, 1), P(30, 1.2), P(35.4, 4.4), P(35.4, 8.9), P(30, 12.5), P(-2.4, 12.6)];
  stavba(rohy, [1.62, 1.75, 1.75, 1.75, 1.62, 0], { nula, okap: 8.1, zed: ZED, strecha: CIHLA, pata: -7 }, ven);
  // Přístavky: jižní předsíň, severní kaple, malá kaplička a sakristie na východě
  stavba([P(9.5, -4.6), P(16.4, -4.6), P(16.4, 1.4), P(9.5, 1.4)], [0.9, 0.9, 0, 0.9], { nula, okap: 4.2, zed: ZED, strecha: CIHLA }, ven);
  // Vchod do jižní předsíně: kamenný lem a dřevěná vrata
  const PR = stena(P(9.5, -4.6), P(16.4, -4.6), nula, ven), c0 = PR.L / 2; PR.obrys([[c0 - 1.05, 0], [c0 + 1.05, 0], [c0 + 1.05, 1.9], [c0 + 0.7, 2.5], [c0, 2.95], [c0 - 0.7, 2.5], [c0 - 1.05, 1.9]], 0.05, '#cfc6b2'); PR.obrys([[c0 - 0.82, 0], [c0 + 0.82, 0], [c0 + 0.82, 1.8], [c0 + 0.55, 2.32], [c0, 2.68], [c0 - 0.55, 2.32], [c0 - 0.82, 1.8]], 0.09, '#5e4132');
  zapisDvere('kostel', PR, c0, 1.64, 2.68, PR.n, [], { obrys: [[-0.82, 0], [-0.82, 1.8], [-0.55, 2.32], [0, 2.68], [0.55, 2.32], [0.82, 1.8], [0.82, 0]] });
  for (const s of [-0.42, 0.42]) PR.kvadr(c0 + s - 0.3, c0 + s + 0.3, 0.15, 1.7, 0.12, '#6f4e3a'); PR.kvadr(c0 - 0.02, c0 + 0.02, 0, 2.6, 0.13, '#2f1c14'); PR.kvadr(c0 + 0.08, c0 + 0.14, 1, 1.2, 0.17, '#b9984a');
  stavba([P(20.8, 12), P(29.2, 12), P(29.2, 16.6), P(20.8, 16.6)], [0, 0, 0.75, 0], { nula, okap: 4, zed: ZED, strecha: TMAVA_CIHLA }, ven);
  stavba([P(18.2, 12), P(20.8, 12), P(20.8, 15.8), P(18.2, 15.8)], [0, 0.8, 0.8, 0.8], { nula, okap: 2.8, zed: ZED, strecha: TMAVA_CIHLA, presah: 0.2 }, ven);
  stavba([P(34.9, 3.2), P(41.8, 3.2), P(41.8, 8.4), P(34.9, 8.4)], [0.8, 0.8, 0.8, 0], { nula: -3, okap: 4, zed: ZED, strecha: CIHLA, pata: -7 }, ven);
  // Okna a opěráky
  const J = stena(rohy[0], rohy[1], nula, ven), S = stena(rohy[4], rohy[5], nula, ven);
  for (const s of [22.5, 27.5]) goticke(J, s, 2.6, 1.2, 4.6); J.kvadr(5.6, 6.7, 1.7, 2.6, 0.05, SKLO); for (const s of [20.5, 25, 30.2, 32]) operak(J, s, 6.8, ZED);
  for (const s of [14.5, 18.5, 23, 27]) goticke(S, s, 2.4, 1.15, 4.7); S.kvadr(29.3, 30.3, 5.6, 6.7, 0.05, SKLO); for (const s of [0.3, 12.8]) operak(S, s, 6.8, ZED);
  for (const [i, v] of [[1, 5.2], [3, 5.2]]) { const R = stena(rohy[i], rohy[i + 1], nula, ven); goticke(R, R.L / 2, 2.2, 1.35, v); operak(R, 0, 6.8, ZED); operak(R, R.L, 6.8, ZED); }
  // Věž: pískovcové rohy, zvonová okna, hodiny a měděné báně
  const V = [P(-4.6, 5.6), P(2.4, 5.6), P(2.4, 12.7), P(-4.6, 12.7)], VV = 25, stred = P(-1.1, 9.15);
  stavba(V, [0, 0, 0, 0], { nula, okap: VV, zed: VEZ, strecha: MEDENKA, presah: 0 }, ven);
  V.forEach((p, i) => {
    const R = stena(p, V[(i + 1) % 4], nula, ven), c = R.L / 2;
    for (let k = 0; k < 16; k++) for (const [x, w] of [[0, 0.75 - (k % 2) * 0.25], [R.L, -0.75 + (k % 2) * 0.25]]) R.kvadr(Math.min(x, x + w), Math.max(x, x + w), k * 1.5 + 0.05, k * 1.5 + 1.4, 0.05, '#aaa493');
    R.kvadr(-0.15, R.L + 0.15, 18.4, 18.75, 0.18, '#aaa493'); R.kvadr(-0.4, R.L + 0.4, VV - 0.45, VV + 0.05, 0.45, '#6f6d64');
    R.obrys(R.oblouk(c, 19.7, 1.9, 3.4, 0), 0.05, '#aaa493'); R.obrys(R.oblouk(c, 19.9, 1.4, 2.9, 0), 0.08, '#3b3a38'); for (let k = 0; k < 5; k++) R.kvadr(c - 0.66, c + 0.66, 20.1 + k * 0.45, 20.2 + k * 0.45, 0.11, '#6e685c');
    for (const z of [7.5, 11, 14.5]) if (i !== 1) R.kvadr(c - 0.3, c + 0.3, z, z + 0.95, 0.04, '#3b3a38');
    if (i === 3) {      // ciferník na západní straně, ručičky přidá hra
      const kruh = (r, z, h) => R.obrys(Array.from({ length: 16 }, (_, j) => [c + r * Math.cos(j * Math.PI / 8), 16.9 + r * Math.sin(j * Math.PI / 8)]), z, h, [c, 16.9]); kruh(1.02, 0.1, '#8e897b'); kruh(0.9, 0.13, '#3a3f45');
      for (let j = 0; j < 12; j++) { const a = j * Math.PI / 6, q = [c + 0.72 * Math.sin(a), 16.9 + 0.72 * Math.cos(a)]; R.kvadr(q[0] - 0.05, q[0] + 0.05, q[1] - 0.05, q[1] + 0.05, 0.15, '#e2b955', 0.12); }
      const q = R.bod(c, 16.9, 0.16); hodiny.push({ x: +q[0].toFixed(2), y: +q[1].toFixed(2), z: +q[2].toFixed(2), u: +Math.atan2(R.n[1], R.n[0]).toFixed(3) });
    }
  });
  soustruh(stred, nula + VV, [[5.1, 0], [4.2, 0.7], [2.9, 1.3], [2.75, 1.6], [3.75, 2.6], [3.95, 3.6], [3.4, 4.8], [2.2, 5.6], [1.75, 6.2], [1.75, 6.6]], MEDENKA, ven);
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; soustruh([stred[0] + 1.35 * Math.cos(a), stred[1] + 1.35 * Math.sin(a)], nula + VV, [[0.24, 6.5], [0.24, 9]], '#7f8f7c', ven, 4); }
  soustruh(stred, nula + VV, [[1.6, 9], [1.95, 9.15], [1.95, 9.4], [1.1, 9.8], [1, 10], [1.65, 10.7], [1.65, 11.3], [0.9, 12.2], [0.4, 12.9], [0.12, 14.4], [0.1, 15]], MEDENKA, ven); soustruh(stred, nula + VV, [[0, 14.7], [0.28, 14.95], [0, 15.2]], '#d9b24a', ven, 6);
  // Věžička nad kněžištěm (sanktusník)
  const h = P(30, 6.8); soustruh(h, nula, [[0.75, 16], [0.75, 17.6], [0.55, 17.8], [0.55, 18.8], [0.95, 18.9], [0.5, 19.6], [0.12, 21.6], [0.02, 22.6]], '#3d4144', ven, 6);
}

// ---------- Kostelík sv. Floriána ----------
function florian(ven) {
  const O = osy([217.6, -64.1], [232.5, -62.37]), P = O.bod, nula = -2.6, ZED = '#ecdba6', T = TMAVA_CIHLA, pata = -8;
  const lod = [P(0, 0), P(15.2, 0), P(15.2, 8.8), P(0, 8.8)];
  stavba(lod, [1.62, 0, 1.62, [1.3, 4.6]], { nula, okap: 7.2, zed: ZED, strecha: T, pata, presah: 0.3 }, ven);
  const kn = [P(15, 0.5), P(20, 0.5), P(21.6, 2.4), P(21.6, 6.4), P(20, 8.3), P(15, 8.3)]; stavba(kn, [1.4, 1.4, 1.4, 1.4, 1.4, 0], { nula, okap: 6, zed: ZED, strecha: T, pata, presah: 0.3 }, ven);
  stavba([P(21.2, 1.6), P(27, 1.6), P(27, 6.6), P(21.2, 6.6)], [0.8, 0.8, 0.8, 0], { nula: -3.4, okap: 3.6, zed: ZED, strecha: T, pata }, ven);
  // Dvě oblé kaple po stranách
  const kaple = (s, r, dolu, k) => { const t = []; for (let i = 0; i <= 5; i++) { const a = i / 5 * Math.PI; t.push([s - r * Math.cos(a), dolu + r * Math.sin(a)]); } const o = [[s - r, -0.6], ...t, [s + r, -0.6]].map(([a, d]) => P(a, k < 0 ? -d : 8.8 + d)); const rohy = k < 0 ? o : [...o].reverse(); stavba(rohy, rohy.map((_, i) => (i === rohy.length - 1 ? 0 : 0.95)), { nula, okap: 4.4, zed: ZED, strecha: T, pata, presah: 0.3 }, ven); };
  kaple(6.4, 3.5, 3.4, -1); kaple(6.2, 2.6, 0.6, 1);
  // Západní štít
  const Z = stena(lod[3], lod[0], nula, ven), c = Z.L / 2, LEM = '#f3e8c4';
  Z.kvadr(-0.1, Z.L + 0.1, 7, 7.25, 0.14, LEM); Z.kvadr(1.75, Z.L - 1.75, 10.1, 10.28, 0.1, LEM); Z.kvadr(-0.02, Z.L + 0.02, -1, 0.5, 0.05, '#b8a56f');
  Z.kvadr(c + 0.2, c + 1.5, 0, 2.35, 0.05, LEM); Z.kvadr(c + 0.33, c + 1.37, 0, 2.2, 0.08, '#3e2c22'); Z.kvadr(c + 0.05, c + 1.65, 2.4, 2.55, 0.3, LEM);
  for (const s of [1.7, 6.9]) Z.kvadr(s - 0.5, s + 0.5, 1.3, 1.9, 0.05, SKLO); Z.kvadr(c + 0.35, c + 1.15, 7.7, 9.2, 0.05, '#4a3527'); for (const s of [c - 1.4, c + 1.9]) Z.kvadr(s - 0.2, s + 0.2, 8.5, 9, 0.05, SKLO);
  // Okna v bocích a v kněžišti
  const J = stena(lod[0], lod[1], nula, ven), S = stena(lod[2], lod[3], nula, ven); goticke(J, 12.6, 2.4, 1.1, 3.6, LEM); goticke(S, 2.6, 2.4, 1.1, 3.6, LEM);
  for (const i of [0, 1, 3, 4]) { const R = stena(kn[i], kn[i + 1], nula, ven); goticke(R, R.L / 2, 2.2, 0.95, 3.2, LEM); }
  // Štíhlá zvonička nad štítem
  const v = P(1.6, 4.4), n = nula + 12.2; soustruh(v, n, [[0.85, 0], [0.85, 2]], ZED, ven); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8; soustruh([v[0] + 0.75 * Math.cos(a), v[1] + 0.75 * Math.sin(a)], n, [[0.1, 2], [0.1, 3.3]], '#a9b5a0', ven, 4); }
  soustruh(v, n, [[0.95, 2], [0.95, 2.1], [0, 2.1]], MEDENKA, ven); soustruh(v, n, [[0, 3.2], [1.25, 3.3], [0.8, 3.9], [0.5, 4.4], [0.55, 4.7], [0.28, 5.4], [0.05, 8]], '#a9b5a0', ven); soustruh(v, n, [[0, 7.7], [0.17, 7.9], [0, 8.1]], '#d9b24a', ven, 5);
}

// ---------- Archa: krémová krabice s pásy a horním patrem z dřevěných lamel ----------
function archa(ven, napisy) {
  const roh = [[185.7, -149.9], [188.1, -158.1], [207.1, -146.7], [202.9, -139.6]], nula = -6.2, ZED = '#dccf98', LAM = '#6e5949', c = [196, -148.5], zmensi = (k) => roh.map(([x, y]) => { const d = Math.hypot(x - c[0], y - c[1]); return [x + (c[0] - x) * k / d, y + (c[1] - y) * k / d]; });
  stavba(roh, [0, 0, 0, 0], { nula, okap: 6.7, zed: ZED, strecha: '#9a958c', pata: -8, presah: 0 }, ven);
  const hore = zmensi(0.5); stavba(hore, [0, 0, 0, 0], { nula: nula + 6.7, okap: 2.4, zed: LAM, strecha: '#8b9094', pata: nula + 6.6, presah: 0 }, ven); hranol(zmensi(-0.45), nula + 9.1, nula + 9.4, b('#8b9094'), ven);
  const stity = [];
  roh.forEach((p, i) => {
    const R = stena(p, roh[(i + 1) % 4], nula, ven), H = stena(hore[i], hore[(i + 1) % 4], nula, ven), RAM = '#6b4528';
    for (const z of [0.6, 1.9, 3.2, 4.5, 5.7]) R.kvadr(-0.02, R.L + 0.02, z, z + 0.22, 0.03, '#cfc6a8'); for (let z = 6.8; z < 9; z += 0.24) H.kvadr(-0.05, H.L + 0.05, z, z + 0.11, 0.07, '#8a7260');
    const okna = [[[2.5, 1.2]], [[4, 1.3], [9, 1.3], [14, 1.3], [18, 1.3]], [[2.4, 1.4]], [[1.8, 0.9], [5.4, 1.3], [9.2, 1.1], [11.6, 1.1], [16.6, 1.9]]][i]; for (const [s, w] of okna) if (s < R.L - 0.8) R.okno(s, 3.6, w, 1.1, { oram: RAM, ram: RAM });
    for (const s of [[], [5, 6.6, 13], [], [3.2, 4.8, 9]][i]) H.sklo(s, 7.1, 1, 1.5, 0.1, RAM);
    if (i === 2) { R.kvadr(5.7, 6.8, 0, 2.2, 0.06, '#8a5524'); stity.push([R, 2.6]); } if (i === 3) { R.kvadr(R.L - 1.9, R.L - 0.7, 0, 2.3, 0.06, '#a8662c'); R.sklo(R.L - 9, 0.2, 1.2, 2, 0.06, RAM); stity.push([R, R.L - 2.6]); }
  });
  for (const [R, s] of stity) { const q = R.bod(s, 5.35, 0.09); napisy.push({ t: 'ARCHA', x: +q[0].toFixed(2), y: +q[1].toFixed(2), z: +q[2].toFixed(2), u: +Math.atan2(R.n[1], R.n[0]).toFixed(3), v: 0.95, b: '#4b4030', p: null }); }
}

// ---------- Bělidlo: černá dřevěná truhlárna a cihlový komín ----------
function truhlarna(ven, napisy) {
  const A = [343.9, -28.4], Q = [356.1, -11.2], O = osy(A, Q), P = O.bod, D = 41, L = O.L, nula = -8.7, DR = '#40302a', BI = '#ebe8e0', rohy = [P(0, 0), P(L, 0), P(L, D), P(0, D)];
  // Hřeben je blíž k řece, levá strana střechy proto klesá níž
  stavba(rohy, [0, [0.42, 2.7], 0, 0.44], { nula, okap: 3.4, zed: DR, strecha: '#2f2a28', pata: -11, presah: 0.5 }, ven);
  stavba([P(9.5, 6), P(17, 6), P(17, 24), P(9.5, 24)], [0, 0.4, 0, 0.4], { nula, okap: 10.4, zed: DR, strecha: '#2f2a28', pata: 0, presah: 0.4 }, ven);
  const F = stena(rohy[0], rohy[1], nula, ven), H = stena(P(9.5, 6), P(17, 6), nula, ven), RAM = '#5e4132';
  const vrch = (s) => Math.min(3.4 + 0.44 * s, 6.1 + 0.42 * (L - s)); F.kvadr(0, L, -1.5, 1.55, 0.12, BI);
  for (let s = 0.5; s < L; s += 0.5) F.kvadr(s - 0.03, s + 0.03, 1.55, vrch(s) - 0.15, 0.03, '#2c211d');
  for (const [s, w] of [[1.6, 1], [3.7, 1], [6.3, 0.95], [8.2, 0.95], [10.3, 0.95], [12.5, 0.95]]) F.okno(s, 2.6, w, s < 5 ? 0.55 : 1.15, { oram: '#7a4a2c', ram: RAM }); F.kvadr(10.85, 11.95, 1.75, 4, 0.06, '#7a4a2c'); for (const s of [16, 19]) F.okno(s, 4.3, 1, 1.1, { oram: '#7a4a2c', ram: RAM });
  for (const s of [3.6, 6.8, 8.8, 11]) F.sklo(s, 0.3, 0.95, 0.85, 0.14, RAM);
  // Bílá přístavba s vraty a červenou stříškou
  stavba([P(14, -3.2), P(L, -3.2), P(L, 0.2), P(14, 0.2)], [0.3, 0, 0, 0], { nula, okap: 2.8, zed: BI, strecha: '#8c3f3c', pata: -11, presah: 0.3 }, ven);
  const G = stena(P(14, -3.2), P(L, -3.2), nula, ven); G.kvadr(2.2, 5.6, 0, 2.3, 0.06, '#4a2c20'); zapisDvere('truhlarna', G, 3.9, 3.4, 2.3, G.n); for (const s of [3.05, 3.9, 4.75]) G.kvadr(s - 0.03, s + 0.03, 0.05, 2.25, 0.08, '#2f1c14');
  for (const [i, od, po, z] of [[1, 3, D - 3, 3.4], [3, 3, D - 3, 1.7]]) { const R = stena(rohy[i], rohy[(i + 1) % 4], nula, ven); R.kvadr(0, R.L, -2, 1, 0.12, BI); for (let s = od; s < po; s += 5) R.okno(s, z, 1.3, 1.1, { oram: '#7a4a2c', ram: RAM }); }
  const q = H.bod(H.L / 2, 11.05, 0.12); napisy.push({ t: 'TRUHLÁRNA', x: +q[0].toFixed(2), y: +q[1].toFixed(2), z: +q[2].toFixed(2), u: +Math.atan2(H.n[1], H.n[0]).toFixed(3), v: 0.95, b: '#e9e6dc', p: null });
  hranol([P(-2.2, 0), P(-0.2, 0), P(-0.2, 0.3), P(-2.2, 0.3)], -10, nula + 1.9, b(BI), ven);      // bílá zídka vedle
  soustruh([312.5, -15], nula, [[1.15, 0], [0.85, 16.5], [1.1, 16.7], [1.1, 17.6], [0.8, 17.7], [0, 17.7]], '#a4563f', ven, 8);
}

// Kamenná zeď kolem kostela, jde po svahu
function zed(cara, zem, ven, v = 1.7) {
  for (let i = 0; i + 1 < cara.length; i++) {
    const O = osy(cara[i], cara[i + 1]), n = Math.max(1, Math.round(O.L / 4)), w = 0.28;
    for (let k = 0; k < n; k++) { const s0 = O.L * k / n - 0.1, s1 = O.L * (k + 1) / n + 0.1, z = [O.bod(s0, -1), O.bod(s1, -1), O.bod(s0, 1), O.bod(s1, 1)].map((p) => zem(...p)), t = Math.max(...z) + v; hranol([O.bod(s0, -w), O.bod(s1, -w), O.bod(s1, w), O.bod(s0, w)], Math.min(...z) - 1, t, b('#8d8678'), ven); hranol([O.bod(s0, -w - 0.08), O.bod(s1, -w - 0.08), O.bod(s1, w + 0.08), O.bod(s0, w + 0.08)], t, t + 0.12, b('#a39c8d'), ven); }
  }
}

export function postavKostely(zem, doDomu, napisy, hodiny) {
  petrPavel(zem, doDomu(215, -39), hodiny); florian(doDomu(228, -61)); archa(doDomu(196, -148), napisy); truhlarna(doDomu(334, -4), napisy);
  zed([[224, -19], [235.7, -19], [241, -21], [245.4, -27], [247.5, -35], [247, -45]], zem, doDomu(240, -30));
  hranol([[147.3, 9.3], [145.9, 15.6], [152.4, 17.8], [154.5, 11.8]], -4, 3.6, b('#d7a943'), doDomu(150, 13));
}

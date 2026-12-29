// Školy, poliklinika, bytovky a rozestavěný dům: budovy složené z hranatých bloků s rovnou střechou a barevnými panely.
// Popis budov je v data/skoly-domy.json. Všechny míry jsou v metrech, body [východ, sever].
import * as B from './barvy.mjs';
import { plast, STENA } from './budovy.mjs';
import { BEZ, DROB, ozdob, STRED, rysovac } from './pruceli.mjs';
import { plochaSeZnamenkem } from './tvary.mjs';
import { zapisDvere } from './vchody.mjs';

const b = (h) => B.odstin(h, 0);
const smer = (P, Q) => { const L = Math.hypot(Q[0] - P[0], Q[1] - P[1]), u = [(Q[0] - P[0]) / L, (Q[1] - P[1]) / L]; return { L, u, n: [u[1], -u[0]] }; };
const nahoru = (o) => (plochaSeZnamenkem(o) < 0 ? [...o].reverse() : o);

// Řada stejných oken s barevnými panely mezi patry a svislými pilíři.
function rastr(R, r, styl) {
  const k = (r.do - r.od) / r.n, w = r.w ?? k * 0.72;
  for (let i = 0; i < r.n; i++) {
    const s = r.od + k * (i + 0.5);
    r.panely?.forEach(([z0, z1], j) => { const h = r.barvy[j % r.barvy.length][i % r.barvy[j % r.barvy.length].length]; if (h) R.kvadr(s - w / 2, s + w / 2, z0, z1, 0.04, h); });
    r.z.forEach((z, j) => { if (!r.vynech?.some(([a, c]) => a === i && c === j)) R.okno(s, z, w, Array.isArray(r.v) ? r.v[j] : r.v, styl); });
    const vedle = r.mezi?.barvy[i % r.mezi.barvy.length]; if (vedle) R.kvadr(s + w / 2, s + k - w / 2, ...r.mezi.z, 0.04, vedle);      // barevná plocha vedle okna
  }
  if (r.pilire) for (let i = 0; i <= r.n; i++) { const s = r.od + k * i; R.kvadr(s - (k - w) / 2 * 0.8, s + (k - w) / 2 * 0.8, r.pilire[0], r.pilire[1], 0.2, r.pilire[2]); }
}
// Balkon: betonová deska se skleněným zábradlím. Zdálky se kreslí jen strany, které jsou vidět zvenku, zbytek patří mezi drobnosti.
function balkon(R, s0, s1, z, h = 1.5, sklo = '#a7c3c4', deska = '#8d8f8e', tl = 0.2) {
  const d = b(deska), c = b(sklo), B = R.bod, dal = h - 0.06, ctyr = (s, y, o, co, hex) => R.ctyr(B(s[0], y[0], o[0]), B(s[1], y[1], o[1]), B(s[2], y[2], o[2]), B(s[3], y[3], o[3]), hex, co ?? STRED);
  const vodorovne = (y, o0, o1, hex, co) => ctyr([s0, s1, s1, s0], [y, y, y, y], [o0, o0, o1, o1], co, hex), svisle = (a, q, y0, y1, o, hex, co) => ctyr([a, q, q, a], [y0, y0, y1, y1], [o, o, o, o], co, hex);
  svisle(s0, s1, z - tl, z, h, d); vodorovne(z - tl, 0, h, d); svisle(s0, s1, z, z + 1, h, c);
  vodorovne(z, h, 0, d, DROB); vodorovne(z + 1, h, dal, c, DROB); svisle(s1, s0, z, z + 1, dal, c, DROB);
  for (const [s, y0, y1, hex, co] of [[s0, z - tl, z, d, DROB], [s1, z - tl, z, d, DROB], [s0, z, z + 1, c], [s1, z, z + 1, c]]) {      // boky: zvenku vždycky, zevnitř jen zblízka
    const vne = s === s0 ? [0, h] : [h, 0]; ctyr([s, s, s, s], [y0, y0, y1, y1], [vne[0], vne[1], vne[1], vne[0]], co, hex); if (!co) ctyr([s, s, s, s], [y0, y0, y1, y1], [vne[1], vne[0], vne[0], vne[1]], DROB, hex);
  }
}
// Stříška na sloupcích: rovná, nebo prosklený oblouk
function striska(R, { od, do: k, z, hloubka: h, hex = '#6d7478', sloupky = [], oblouk, tloustka: q = 0.06 }) {
  if (!oblouk) { R.kvadr(od, k, z, z + 0.16, h, hex); R.ctyr(R.bod(od, z, 0), R.bod(k, z, 0), R.bod(k, z, h), R.bod(od, z, h), b(hex)); } else {
    const N = 6, p = (i) => { const a = Math.PI * i / N; return [h[0] + (h[1] - h[0]) * (0.5 - 0.5 * Math.cos(a)), z + oblouk * Math.sin(a)]; };
    for (let i = 0; i < N; i++) { const [o, v] = p(i), [q, y] = p(i + 1), t = [R.bod(od, v, o), R.bod(od, y, q), R.bod(k, y, q), R.bod(k, v, o)]; R.ctyr(...t, b(hex)); R.ctyr(...t.reverse(), b(hex)); }
    for (const s of [od, (od + k) / 2, k]) for (const o of h) R.kvadr(s - 0.06, s + 0.06, -0.3, z, o + 0.06, '#8d9598', o - 0.06);
  }
  for (const [s, o] of sloupky) { R.kvadr(s - q, s + q, -0.3, z, o + q, '#7d8589', o - q); R.ctyr(R.bod(s + q, -0.3, o - q), R.bod(s - q, -0.3, o - q), R.bod(s - q, z, o - q), R.bod(s + q, z, o - q), b('#7d8589')); }
}
// Boční schodiště podél zdi: podesta u dveří a schody dolů doleva
function schodiste(R, { x, sirka: w, z, delka: D, hloubka: h, hex, zabradli: Z }) {
  const l = x - w / 2, n = Math.max(3, Math.round(z / 0.16)); R.kvadr(l, x + w / 2, -1.5, z, h, hex);
  for (let i = 0; i < n; i++) R.kvadr(l - D * (i + 1) / n, l - D * i / n + 0.01, -1.5, z * (1 - (i + 1) / n) + 0.02, h, hex);
  const tyc = (a, za, c, zc) => { for (const q of [0.5, 0.95]) { const t = [R.bod(a, za + q, h), R.bod(c, zc + q, h), R.bod(c, zc + q + 0.07, h), R.bod(a, za + q + 0.07, h)]; R.ctyr(...t, b(Z)); R.ctyr(...t.reverse(), b(Z)); } };
  for (let i = 0; i <= 4; i++) { const s = l - D * i / 4, y = z * (1 - i / 4); R.kvadr(s - 0.03, s + 0.03, y - 0.2, y + 1, h + 0.02, Z, h - 0.04); if (i < 4) tyc(l - D * (i + 1) / 4, z * (1 - (i + 1) / 4), s, y); }
  tyc(l, z, x + w / 2, z); R.kvadr(x + w / 2 - 0.06, x + w / 2, z, z + 1, h + 0.02, Z, h - 0.04);
}
// Kulatá věž
function valec({ stred: [x, y], r, v, stena, lem = '#7a2f2a', sterbiny }, nula, pata, ven) {
  const N = 16, bod = (i, z, k = r) => { const a = i / N * 2 * Math.PI; return [x + k * Math.cos(a), y + k * Math.sin(a), z, 0, 0]; }, c = b(stena), ctyr = (a, q, d, e, h) => { ven([a, q, d], h, BEZ); ven([a, d, e], h, BEZ); };
  for (let i = 0; i < N; i++) {
    ctyr(bod(i, pata), bod(i + 1, pata), bod(i + 1, nula + v), bod(i, nula + v), c); ctyr(bod(i, nula + v - 0.05, r + 0.12), bod(i + 1, nula + v - 0.05, r + 0.12), bod(i + 1, nula + v + 0.1, r + 0.12), bod(i, nula + v + 0.1, r + 0.12), b(lem));
    ven([[x, y, nula + v + 0.1, 0, 0], bod(i, nula + v + 0.1, r + 0.12), bod(i + 1, nula + v + 0.1, r + 0.12)], b(lem), BEZ);
  }
  for (const [uhel, z0, z1, w, hex] of sterbiny ?? []) { const n = [Math.cos(uhel), Math.sin(uhel)], u = [-n[1], n[0]], R = rysovac([x + n[0] * r, y + n[1] * r], u, n, nula, ven); R.kvadr(-w / 2, w / 2, z0, z1, 0.05, hex, -0.3); }
}

function stenaBudovy(w, nula, ven, napisy, d) {
  const { L, u, n } = smer(w.od, w.do), R = rysovac(w.od, u, n, nula + (w.nula ?? 0), ven), styl = { vystup: 0.08, oram: null, ram: d.ram ?? '#2b3036', parapet: null, ...d.styl, ...w.styl };
  for (const [body, hex, o = 0.05] of w.tvary ?? []) R.obrys(body, o, hex, body.reduce((a, p) => [a[0] + p[0] / body.length, a[1] + p[1] / body.length], [0, 0]));
  for (const r of w.rastr ?? []) rastr(R, r, { ...styl, ...r.styl });
  ozdob(R, L, { dvere: '#2b3036', ramVylohy: '#2b3036', ...d, ...w, styl }, n, napisy);
  if (w.vchod) { const [s, sirka, v, z = 0] = w.vchod; zapisDvere('steny', R, s, sirka, v, n, [], { z }); }      // [střed, šířka, výška, práh] dveří, které jsou součástí prosklené stěny
  for (const x of w.balkony ?? []) balkon(R, ...x);
  for (const x of w.strisky ?? []) striska(R, x);
  if (w.schodiste) schodiste(R, w.schodiste);
}

// Rozestavěný dům: betonové desky na sloupech a šikmá lávka do každého patra
function skelet({ roh, smer: a, delka: D, sirka: S, patra, vyska: V }, nula, ven) {
  const u = [Math.cos(a), Math.sin(a)], n = [u[1], -u[0]], R = rysovac(roh, u, n, nula, ven), BET = '#b9b6ae';      // o = 0 vpředu, záporné dovnitř
  const kvadr = (s0, s1, z0, z1, o0, o1, hex) => { const c = b(hex); R.kvadr(s0, s1, z0, z1, o1, hex, o0); R.ctyr(R.bod(s1, z0, o0), R.bod(s0, z0, o0), R.bod(s0, z1, o0), R.bod(s1, z1, o0), c); R.ctyr(R.bod(s0, z0, o0), R.bod(s1, z0, o0), R.bod(s1, z0, o1), R.bod(s0, z0, o1), c); };
  kvadr(-0.4, D + 0.4, -1.2, 0.12, -S - 0.4, 0.4, '#a5a29a');
  for (let p = 1; p <= patra; p++) kvadr(0, D, p * V - 0.24, p * V, -S, 0, BET);
  for (let p = 0; p < patra; p++) for (let i = 0; i <= 3; i++) for (let j = 0; j <= 2; j++) { const s = 0.35 + (D - 0.7) * i / 3, o = -0.35 - (S - 0.7) * j / 2; R.kvadr(s - 0.18, s + 0.18, p * V, (p + 1) * V - 0.24, o + 0.18, BET, o - 0.18); R.ctyr(R.bod(s + 0.18, p * V, o - 0.18), R.bod(s - 0.18, p * V, o - 0.18), R.bod(s - 0.18, (p + 1) * V - 0.24, o - 0.18), R.bod(s + 0.18, (p + 1) * V - 0.24, o - 0.18), b(BET)); }
  // Sloupy s trčícím železem na horní desce, cihlová zídka a lávky podél přední strany
  for (let i = 0; i <= 3; i++) for (let j = 0; j <= 2; j++) for (const k of [-0.1, 0.1]) { const s = 0.35 + (D - 0.7) * i / 3 + k, o = -0.35 - (S - 0.7) * j / 2; R.kvadr(s - 0.02, s + 0.02, patra * V, patra * V + 0.9, o + 0.02, '#8a4a34', o - 0.02); }
  kvadr(D * 0.36, D * 0.62, 0.12, 2.1, -S + 0.02, -S + 0.3, '#b5573c'); kvadr(D - 0.32, D - 0.04, 0.12, 1.4, -S * 0.9, -S * 0.52, '#b5573c');
  // Každá další lávka vede o kus dál od domu, aby se pod ní dalo projít.
  for (let p = 0; p < patra; p++) {
    const s0 = p % 2 ? D - 1.2 : 1.2, k = p % 2 ? -1 : 1, s1 = s0 + k * 7.2, z0 = p * V + (p ? 0 : 0.05), z1 = (p + 1) * V, o0 = 0.06 + p * 1.7, o1 = o0 + 1.55, c = b('#c79a5c'), t = [R.bod(s0, z0, o0), R.bod(s1, z1, o0), R.bod(s1, z1, o1), R.bod(s0, z0, o1)];
    if (k > 0) t.reverse(); R.ctyr(...t, c); const q = t.map((x) => [x[0], x[1], x[2] - 0.12, 0, 0]).reverse(); R.ctyr(...q, c);
    if (p) kvadr(Math.min(s0, s0 - k * 1.4), Math.max(s0, s0 - k * 1.4), z0 - 0.12, z0, -0.02, o1, '#c79a5c');
    else { const r = [R.bod(s0 - 3, z0 - 0.75, o1), R.bod(s0, z0, o1), R.bod(s0, z0, o0), R.bod(s0 - 3, z0 - 0.75, o0)]; R.ctyr(...r, c); R.ctyr(R.bod(s0 - 3, z0 - 0.9, o1), R.bod(s0, z0 - 0.9, o1), r[1], r[0], c); }      // nájezd ze země
    kvadr(Math.min(s1, s1 + k * 1.4), Math.max(s1, s1 + k * 1.4), z1 - 0.12, z1, -0.02, o1, '#c79a5c');
    const a0 = [R.bod(s0, z0, o1), R.bod(s1, z1, o1), R.bod(s1, z1 - 0.12, o1), R.bod(s0, z0 - 0.12, o1)]; R.ctyr(...a0, c); R.ctyr(...a0.reverse(), c);
    for (const h of [0.55, 1]) { const r = [R.bod(s0, z0 + h, o1 - 0.02), R.bod(s1, z1 + h, o1 - 0.02), R.bod(s1, z1 + h + 0.1, o1 - 0.02), R.bod(s0, z0 + h + 0.1, o1 - 0.02)]; R.ctyr(...r, b('#d9b06f')); R.ctyr(...r.reverse(), b('#d9b06f')); }
  }
  for (let p = 1; p <= patra; p++) for (const h of [0.5, 0.95]) {      // prkenné zábradlí okolo desek, vpředu otevřené
    kvadr(0.05, D - 0.05, p * V + h, p * V + h + 0.1, -S + 0.04, -S + 0.08, '#d9b06f'); kvadr(0.02, 0.06, p * V + h, p * V + h + 0.1, -S, -0.1, '#d9b06f'); kvadr(D - 0.06, D - 0.02, p * V + h, p * V + h + 0.1, -S, -0.1, '#d9b06f');
  }
}

export const idSkol = (data) => data.budovy.flatMap((x) => x.id ?? []);
export function postavSkoly(data, zem, doDomu, napisy) {
  for (const x of data.budovy) {
    const bod = x.bloky?.[0]?.obrys[0] ?? x.steny?.[0]?.od ?? x.skelet.roh, ven = doDomu(...bod);
    const napisuBylo = napisy.length, hlavni = { stena: '#ece8d2', strecha: '#8f9190', ...x };
    if (x.skelet) skelet(x.skelet, x.skelet.nula ?? zem(...x.skelet.roh), ven);
    for (const k of x.bloky ?? []) {
      const d = { ...hlavni, steny: null, ...k }, o = nahoru(k.obrys), v = d.nula + d.v, pata = d.nastavba ? d.nula - 0.05 : Math.min(d.nula, ...o.map((p) => zem(...p))) - 0.6;
      // „sikma“ = pultová střecha, která od dané čáry klesá; „nastavba“ = blok stojí na jiném bloku, ne na zemi
      const S = d.sikma, vyska = S ? (p) => v - S.sklon * Math.max(0, (p[0] - S.od[0]) * S.smer[0] + (p[1] - S.od[1]) * S.smer[1]) : () => v;
      // Stěna rozdělená na různobarevné svislé pruhy (panelák)
      const barvy = new Map(), obrys = []; o.forEach((p, i) => { const q = o[(i + 1) % o.length], pruhy = d.pruhy?.[i % d.pruhy.length]; if (!pruhy) { obrys.push(p); return; } let od = 0; for (const [kam, hex] of pruhy) { const a = [p[0] + (q[0] - p[0]) * od, p[1] + (q[1] - p[1]) * od]; obrys.push(a); barvy.set(a, hex); od = kam; } });
      plast({ obrys, oblasti: [{ meze: [], vyska }], vyska, spodek: S ? Math.min(...o.map(vyska)) : v, nula: d.nula, pata, strecha: b(d.strecha), plocha: !S, presah: 0, zrno: x.zrno ?? 9, stena: (p) => b(barvy.get(p) ?? d.stena), druhSteny: () => [d.druh ? STENA[d.druh] : STENA.plocha, 0] }, ven);
      o.forEach((p, i) => { const q = o[(i + 1) % o.length], { L, u, n } = smer(p, q), R = rysovac(p, u, n, d.nula, ven); if (d.sokl !== null) R.kvadr(-0.04, L + 0.04, pata - d.nula, d.vyskaSoklu ?? 0.3, 0.05, d.sokl ?? '#8f8f8b'); const lem = d.lem ?? '#55575a'; if (!S) { R.kvadr(-0.08, L + 0.08, d.v - 0.12, d.v + 0.07, 0.1, lem); return; } const a = vyska(p) - d.nula, c = vyska(q) - d.nula; R.ctyr(R.bod(-0.08, a - 0.14, 0.12), R.bod(L + 0.08, c - 0.14, 0.12), R.bod(L + 0.08, c + 0.08, 0.12), R.bod(-0.08, a + 0.08, 0.12), b(lem)); R.ctyr(R.bod(-0.08, a + 0.08, 0.12), R.bod(L + 0.08, c + 0.08, 0.12), R.bod(L + 0.08, c + 0.08, -0.1), R.bod(-0.08, a + 0.08, -0.1), b(lem)); });
      for (const w of k.steny ?? []) stenaBudovy(w, d.nula, ven, napisy, d);
    }
    for (const k of x.valce ?? []) valec(k, x.nula, Math.min(x.nula, zem(...k.stred)) - 0.6, ven);
    for (const w of x.steny ?? []) stenaBudovy(w, x.nula, ven, napisy, hlavni);
    if (x.volne) for (const q of napisy.slice(napisuBylo)) q.volne = true;      // střecha nad stojany, cenový sloup: za nápisem není zeď, dá se tudy projít
    for (const [od, k, z, w] of x.lavky ?? []) {      // lávka s oboustranným zábradlím
      const { L, u, n } = smer(od, k), R = rysovac([od[0] + n[0] * w / 2, od[1] + n[1] * w / 2], u, n, x.nula, ven), c = b('#9a9d9b');
      R.kvadr(0, L, z - 0.18, z, 0, '#9a9d9b', -w); R.ctyr(R.bod(0, z - 0.18, -w), R.bod(L, z - 0.18, -w), R.bod(L, z - 0.18, 0), R.bod(0, z - 0.18, 0), c); R.ctyr(R.bod(L, z - 0.18, -w), R.bod(0, z - 0.18, -w), R.bod(0, z, -w), R.bod(L, z, -w), c);
      for (const o of [0, -w]) for (const h of [0.5, 1]) { const t = [R.bod(0, z + h, o), R.bod(L, z + h, o), R.bod(L, z + h + 0.06, o), R.bod(0, z + h + 0.06, o)]; R.ctyr(...t, c); R.ctyr(...t.reverse(), c); }
    }
  }
}

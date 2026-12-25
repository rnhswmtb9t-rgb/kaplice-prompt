// Stromy, lampy, lavičky a značení na silnici.
import { obal, uvnitr } from './tvary.mjs';

// Rychlé hledání „co je poblíž“: body roztříděné do čtverců.
export class Okoli {
  constructor(krok) { this.krok = krok; this.m = new Map(); }
  pridej(x, y, co = [x, y]) { const k = `${Math.floor(x / this.krok)},${Math.floor(y / this.krok)}`; (this.m.get(k) ?? this.m.set(k, []).get(k)).push(co); }
  * kolem(x, y) {
    const i = Math.floor(x / this.krok), j = Math.floor(y / this.krok);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) yield* this.m.get(`${i + a},${j + b}`) ?? [];
  }
  jeBliz(x, y, d) { for (const q of this.kolem(x, y)) if (Math.hypot(q[0] - x, q[1] - y) < d) return true; return false; }
}

// Projde čáru po stejných krocích. Vrací místo a směr.
export function* poCare(body, krok, zacatek = 0) {
  let dal = zacatek, ujeto = 0;
  for (let i = 0; i + 1 < body.length; i++) {
    const [p, q] = [body[i], body[i + 1]], d = Math.hypot(q[0] - p[0], q[1] - p[1]);
    for (; d > 0 && dal <= ujeto + d; dal += krok) {
      const t = (dal - ujeto) / d; yield { x: p[0] + (q[0] - p[0]) * t, y: p[1] + (q[1] - p[1]) * t, ux: (q[0] - p[0]) / d, uy: (q[1] - p[1]) / d };
    }
    ujeto += d;
  }
}
export const obdelnicek = (x, y, ux, uy, delka, sirka) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) =>
  [x + ux * a * delka / 2 - uy * b * sirka / 2, y + uy * a * delka / 2 + ux * b * sirka / 2]);

// Strom je tam, kde výškový model ukazuje vrchol koruny a není tam dům, silnice ani voda.
export function najdiStromy({ koruna, jeLes, volno, meze: [x0, y0, x1, y1] }) {
  const K = 2, kandidati = [];
  for (let y = y0; y < y1; y += K) for (let x = x0; x < x1; x += K) {
    const h = koruna(x, y);
    if (h < 3.2 || h > 34) continue;
    let vrchol = true;
    for (let a = -K; a <= K && vrchol; a += K) for (let b = -K; b <= K; b += K) if ((a || b) && koruna(x + a, y + b) > h) { vrchol = false; break; }
    if (vrchol && volno(x, y)) kandidati.push([x, y, Math.min(h, 27)]);
  }
  kandidati.sort((a, b) => b[2] - a[2]);
  const mame = new Okoli(6), ven = [];
  for (const [x, y, h] of kandidati) {
    const les = jeLes(x, y);
    if (mame.jeBliz(x, y, les ? 5.6 : 3.6)) continue;
    mame.pridej(x, y);
    const nah = Math.abs(Math.sin(x * 12.99 + y * 78.23) * 43758.5) % 1;
    ven.push({ x: x + nah - 0.5, y: y + (nah * 7 % 1) - 0.5, h, jehlicnan: nah < (les ? 0.65 : 0.12) });
  }
  return ven;
}

export function mrizkaDomu(budovy) {
  const m = new Map(), K = 25;
  for (const b of budovy) {
    const [x0, y0, x1, y1] = obal(b.obrys);
    for (let i = Math.floor(x0 / K); i <= x1 / K; i++) for (let j = Math.floor(y0 / K); j <= y1 / K; j++) {
      const k = `${i},${j}`; (m.get(k) ?? m.set(k, []).get(k)).push(b);
    }
  }
  return (p, krome) => (m.get(`${Math.floor(p[0] / K)},${Math.floor(p[1] / K)}`) ?? []).some((b) => b !== krome && uvnitr(p, b.obrys) && !b.diry.some((d) => uvnitr(p, d)));
}

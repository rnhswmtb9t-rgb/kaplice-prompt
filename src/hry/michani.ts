// Míchání barvy podle vzorku: do kbelíku se přidávají kapky základních barev.
import { cink, tuk, zblunk } from '../zvuky';
import { box, hvezdPodle, INK, kruh, mez, odstavec, PAPIR, psat, ZELENA } from './kresba';
import type { Vyrob } from './panel';

type B = [number, number, number];
const ZAKLAD: [string, string, B][] = [['Červená', '#d8322a', [0.85, 0.2, 0.16]], ['Žlutá', '#f5c92a', [0.96, 0.79, 0.16]], ['Modrá', '#2f62b5', [0.18, 0.38, 0.71]], ['Bílá', '#fbf9f2', [0.98, 0.97, 0.95]], ['Černá', '#26262b', [0.15, 0.15, 0.17]]];
// Barvy se míchají jako na paletě: násobí se to, co která odráží (žlutá s modrou tak dá zelenou).
const smes = (k: number[]): B => { const n = k.reduce((a, b) => a + b, 0) || 1; return [0, 1, 2].map((c) => Math.exp(k.reduce((a, p, i) => a + Math.log(Math.max(0.06, ZAKLAD[i][2][c])) * p, 0) / n)) as B; }, hex = (b: B) => `rgb(${b.map((v) => Math.round(v * 255)).join()})`, daleko = (a: B, b: B) => Math.hypot((a[0] - b[0]) * 0.9, (a[1] - b[1]) * 1.2, (a[2] - b[2]) * 0.7);
export const michani: Vyrob = (api) => {
  const d = api.data as { recepty: [string, number[]][]; kol: number; prahy: number[]; konec: string; rada: string; hodnoceni: string[]; hotovo: string; vylit: string }; let kolo = 0, body = 0, k = [0, 0, 0, 0, 0], ted: B = [0.93, 0.91, 0.86], ukaz = 0, rec = '', kapka: { i: number; t: number } | null = null, vlna = 0, mista: { x: number; y: number; w: number; h: number }[] = []; const kolej = [...d.recepty].sort(() => Math.random() - 0.5).slice(0, d.kol), recept = () => kolej[kolo], shoda = () => (k.some(Boolean) ? Math.max(0, 1 - daleko(smes(k), smes(recept()[1])) * 1.9) : 0);
  api.rada(d.rada); const hodnot = () => { if (ukaz || !k.some(Boolean)) return; const s = shoda(), b = s > 0.95 ? 3 : s > 0.86 ? 2 : s > 0.72 ? 1 : 0; body += b; ukaz = 2.1; rec = `${Math.round(s * 100)} % · ${d.hodnoceni[b]}`; api.hraj(b > 1 ? cink : () => tuk(1)); api.vibruj(30); };
  api.volby([{ text: d.hotovo, udelej: hodnot }, { text: d.vylit, udelej: () => { if (!ukaz) { k = [0, 0, 0, 0, 0]; api.hraj(zblunk); } } }]);
  return {
    get chybi() { const r = recept()[1]; return ukaz ? -2 : r.findIndex((n, i) => k[i] < n); }, tuba: (i: number) => mista[i],
    dole(x, y) { if (ukaz) return; const i = mista.findIndex((m) => x > m.x && x < m.x + m.w && y > m.y && y < m.y + m.h); if (i < 0 || k.reduce((a, b) => a + b, 0) >= 24) return; k[i]++; kapka = { i, t: 0 }; vlna = 1; api.hraj(() => tuk(0.6)); api.vibruj(10); },
    kresli(g, W, H, dt) {
      if (ukaz && (ukaz -= dt) <= 0) { ukaz = 0; k = [0, 0, 0, 0, 0]; if (++kolo >= kolej.length) { api.konec(hvezdPodle(body, d.prahy), d.konec.replace('{kolik}', String(body)).replace('{z}', String(kolej.length * 3)), undefined, body); return; } } api.stav(`${kolo + 1}/${kolej.length} · ${body} b.`); vlna = Math.max(0, vlna - dt * 1.6); if (kapka && (kapka.t += dt * 3) > 1) kapka = null;
      const cil = k.some(Boolean) ? smes(k) : [0.93, 0.91, 0.86] as B; ted = ted.map((v, i) => v + (cil[i] - v) * Math.min(1, dt * 7)) as B; const w = Math.min(W - 16, 620), x0 = (W - w) / 2, th = mez(H * 0.2, 62, 104), v = H - th - 18, sir = W > H * 1.25, a = Math.min(v * (sir ? 0.8 : 0.42), w * 0.42, 210);
      const vx = sir ? W / 2 - w * 0.26 : W / 2, vy = sir ? v * 0.5 : v * 0.25, kx = sir ? W / 2 + w * 0.22 : W / 2, ky = sir ? v * 0.52 : v * 0.73; box(g, vx - a * 0.62, vy - a * 0.5, a * 1.24, a, 12, PAPIR, INK, 2); box(g, vx - a * 0.55, vy - a * 0.43, a * 1.1, a * 0.62, 6, hex(smes(recept()[1])), INK, 1.5); psat(g, recept()[0], vx, vy + a * 0.34, Math.max(13, a * 0.13), INK, 'center', a * 1.14);
      const q = a * 0.5; g.beginPath(); g.moveTo(kx - q, ky - q * 0.62); g.lineTo(kx - q * 0.76, ky + q * 0.72); g.quadraticCurveTo(kx, ky + q * 0.95, kx + q * 0.76, ky + q * 0.72); g.lineTo(kx + q, ky - q * 0.62); g.closePath(); g.fillStyle = '#cfd5d8'; g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); g.beginPath(); g.ellipse(kx, ky - q * 0.62, q, q * 0.3, 0, 0, 7); g.fillStyle = '#aab3b8'; g.fill(); g.stroke(); g.beginPath(); g.ellipse(kx, ky - q * 0.56, q * 0.9, q * 0.24, 0, 0, 7); g.fillStyle = hex(ted); g.fill(); if (vlna) { g.globalAlpha = vlna * 0.5; g.beginPath(); g.ellipse(kx, ky - q * 0.56, q * 0.9 * (1 - vlna), q * 0.24 * (1 - vlna), 0, 0, 7); g.strokeStyle = '#fff'; g.stroke(); g.globalAlpha = 1; } if (kapka) kruh(g, kx, ky - q * (1.5 - kapka.t * 0.9), 9, ZAKLAD[kapka.i][1], INK, 2);
      const sw = w / 5; mista = ZAKLAD.map((_, i) => ({ x: x0 + i * sw + 3, y: H - th - 6, w: sw - 6, h: th })); ZAKLAD.forEach(([jm, b], i) => { const m = mista[i]; box(g, m.x, m.y, m.w, m.h, 10, b, INK, 3); const tmava = i === 0 || i === 2 || i === 4; psat(g, String(k[i]), m.x + m.w / 2, m.y + m.h * 0.42, m.h * 0.4, tmava ? '#fff' : INK); psat(g, jm, m.x + m.w / 2, m.y + m.h * 0.8, 14, tmava ? '#fff' : INK, 'center', m.w - 6); });
      if (ukaz) { box(g, x0 + 10, v * 0.44, w - 20, 60, 14, PAPIR, INK, 3); odstavec(g, rec, W / 2, v * 0.44 + 31, w - 40, 18, ZELENA); }
    },
  } as ReturnType<Vyrob>;
};

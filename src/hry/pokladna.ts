// Pokladna: zákazník zaplatil a čeká drobné. Klepáním na mince se skládá přesná částka.
import { cink, tuk } from '../zvuky';
import { box, hvezdPodle, INK, kruh, odstavec, PAPIR, psat, vyber, ZELENA } from './kresba';
import type { Vyrob } from './panel';

const MINCE: [number, string, string][] = [[1, '#c9cfd3', '#8d959b'], [2, '#c9cfd3', '#8d959b'], [5, '#d3d8db', '#8d959b'], [10, '#c98a4a', '#8a5626'], [20, '#e0b84a', '#a37a1e'], [50, '#e0b84a', '#b06a34']];
export const pokladna: Vyrob = (api) => {
  const d = api.data as { cas: number; prahy: number[]; konec: string; zakaznici: string[]; veci: string[]; dobre: string[]; moc: string[]; rada: string; veta: string; zpet: string }; let zbyva = d.cas, hotovo = 0, chce = 0, cena = 0, dal = 0, kdo = '', vec = '', misky: number[] = [], pauza = 0, rec = '', mista: { x: number; y: number; r: number; k: number }[] = [];
  const novy = () => { const platba = vyber(hotovo < 3 ? [20, 50] : [50, 100, 100]); cena = 1 + Math.floor(Math.random() * (platba - 2)); if (cena < platba * 0.25) cena += Math.floor(platba * 0.25); dal = platba; chce = platba - cena; misky = []; kdo = vyber(d.zakaznici); vec = vyber(d.veci); rec = ''; }, soucet = () => misky.reduce((a, b) => a + b, 0);
  novy(); api.rada(d.rada); api.volby([{ text: d.zpet, udelej: () => { if (!pauza) misky.pop(); } }]);
  return {
    get dalsi() { const z = chce - soucet(); return pauza ? 0 : [...MINCE].reverse().find(([v]) => v <= z)?.[0] ?? 0; }, minceNa: (v: number) => mista.find((q) => q.k === v)!,
    dole(x, y) { if (pauza) return; const m = mista.find((q) => Math.hypot(q.x - x, q.y - y) < q.r * 1.12); if (!m) return; misky.push(m.k); api.vibruj(12); const s = soucet(); if (s === chce) { hotovo++; pauza = 0.7; rec = vyber(d.dobre); api.hraj(cink); } else if (s > chce) { pauza = 1; zbyva -= 2; rec = vyber(d.moc); api.hraj(() => tuk(1)); api.vibruj(50); } else api.hraj(() => tuk(0.5)); },
    kresli(g, W, H, dt) {
      zbyva -= dt; if (pauza > 0 && (pauza -= dt) <= 0) { pauza = 0; if (soucet() === chce) novy(); else { misky = []; rec = ''; } } if (zbyva <= 0) { api.konec(hvezdPodle(hotovo, d.prahy), d.konec.replace('{kolik}', String(hotovo)), undefined, hotovo); return; } api.stav(`${Math.ceil(zbyva)} s · ${hotovo}`);
      const w = Math.min(W - 20, 640), x0 = (W - w) / 2, h1 = Math.max(74, H * 0.24), sir = W > H * 1.3, r = Math.min(w / (sir ? 13.5 : 7.4), H * (sir ? 0.16 : 0.105), 52); box(g, x0, 6, w, h1, 14, PAPIR, INK, 2); psat(g, kdo, W / 2, 26, 17, '#8a3a2a', 'center', w - 20); odstavec(g, rec || d.veta.replace('{vec}', vec).replace('{cena}', String(cena)).replace('{dal}', String(dal)), W / 2, 6 + h1 * 0.62, w - 24, H < 280 ? 16 : 20, rec && soucet() === chce ? ZELENA : INK);
      const my = 6 + h1 + 12, mh = H - my - (sir ? 1 : 2) * (r * 2 + 12) - 14, s = soucet(); box(g, x0, my, w, mh, 16, '#3d4a44', INK, 3); psat(g, `Vrátit: ${chce}`, x0 + 16, my + 22, 20, '#ffe08a', 'left'); psat(g, `Na misce: ${s}`, x0 + w - 16, my + 22, 20, s > chce ? '#ff9a86' : s === chce ? '#9fe0a5' : '#ffffff', 'right');
      const kresli = (k: number, x: number, y: number, q: number) => { const m = MINCE.find(([v]) => v === k)!; kruh(g, x, y + 3, q, 'rgba(0,0,0,.25)'); kruh(g, x, y, q, m[1], INK, 2.5); kruh(g, x, y, q * 0.8, k === 50 ? '#cf8a4e' : '', m[2], 2); psat(g, String(k), x, y + 1, q * 0.86); };
      const mr = Math.min(24, (mh - 50) / 3.2), S = Math.max(3, Math.floor((w - 24) / (mr * 1.7))); misky.forEach((k, i) => kresli(k, x0 + 14 + mr + (i % S) * mr * 1.7, my + 46 + mr + Math.floor(i / S) * mr * 1.4, mr));
      mista = MINCE.map(([k], i) => { const S2 = sir ? 6 : 3, a = i % S2, b = Math.floor(i / S2), kr = Math.min(w / S2, r * 2 + 26); return { k, r, x: W / 2 + (a - (S2 - 1) / 2) * kr, y: my + mh + 12 + r + b * (r * 2 + 10) }; }); for (const m of mista) kresli(m.k, m.x, m.y, r);
    },
  } as ReturnType<Vyrob>;
};

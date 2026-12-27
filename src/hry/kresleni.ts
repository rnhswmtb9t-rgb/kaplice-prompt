// Kreslení prstem na plátno nebo na školní tabuli. Obrázek se vrátí místnosti, která ho pověsí na zeď.
import { box, INK, kruh, mez } from './kresba';
import type { Vyrob } from './panel';

const S = 640, V = 480;
export const kresleni: Vyrob = (api) => {
  const d = api.data as { barvy: string[]; pozadi: string; ram: string; hotovo: string; zpet: string; smazat: string; puvodni?: string }, p = document.createElement('canvas'); p.width = S; p.height = V; const c = p.getContext('2d', { willReadFrequently: true })!, zpatky: ImageData[] = []; c.fillStyle = d.pozadi; c.fillRect(0, 0, S, V); c.lineCap = c.lineJoin = 'round';
  if (d.puvodni) { const o = new Image(); o.onload = () => c.drawImage(o, 0, 0, S, V); o.src = d.puvodni; } let barva = d.barvy[0], tl = 9, minule: number[] | null = null, kde = { x: 0, y: 0, k: 1 }, paleta: { x: number; y: number; r: number; udelej: () => void }[] = [], tahu = 0;
  api.volby([{ text: d.zpet, udelej: () => { const z = zpatky.pop(); if (z) c.putImageData(z, 0, 0); } }, { text: d.smazat, udelej: () => { zpatky.push(c.getImageData(0, 0, S, V)); c.fillStyle = d.pozadi; c.fillRect(0, 0, S, V); } }, { text: d.hotovo, udelej: () => api.konec(1, '', tahu ? p.toDataURL('image/jpeg', 0.82) : null) }]);
  const tecka = (x: number, y: number) => { const a = [(x - kde.x) / kde.k, (y - kde.y) / kde.k]; c.strokeStyle = barva; c.lineWidth = tl; c.beginPath(); c.moveTo(...((minule ?? a) as [number, number])); c.lineTo(a[0] + 0.01, a[1]); c.stroke(); minule = a; };
  return {
    get paleta() { return paleta; }, get kde() { return kde; },
    dole(x, y) { const q = paleta.find((e) => Math.hypot(e.x - x, e.y - y) < e.r + 5); if (q) { q.udelej(); return; } if (x < kde.x || y < kde.y || x > kde.x + S * kde.k || y > kde.y + V * kde.k) return; zpatky.push(c.getImageData(0, 0, S, V)); if (zpatky.length > 12) zpatky.shift(); tahu++; minule = null; tecka(x, y); },
    tah(x, y) { if (minule) tecka(x, y); }, nahoru() { minule = null; },
    kresli(g, W, H) {
      const sirka = W > H * 1.1, n = d.barvy.length + 3, r = sirka ? mez(H / n / 2 * 1.9, 14, 22) : mez((W - 20) / Math.ceil(n / 2) / 2 - 4, 16, 24), pas = sirka ? r * 4 + 28 : r * 4 + 30, w = sirka ? W - pas - 20 : W - 20, h = sirka ? H - 16 : H - pas - 10, k = Math.min(w / S, h / V); kde = { x: sirka ? 10 + (w - S * k) / 2 : (W - S * k) / 2, y: sirka ? (H - V * k) / 2 : 8 + (h - V * k) / 2, k };
      box(g, kde.x - 7, kde.y - 7, S * k + 14, V * k + 14, 8, d.ram, INK, 3); g.drawImage(p, kde.x, kde.y, S * k, V * k); const pul = Math.ceil(n / 2); paleta = [];
      const misto = (i: number) => { const a = i % pul, b = Math.floor(i / pul); return sirka ? { x: W - pas + r + 8 + b * (r * 2 + 10), y: H / 2 + (a - (pul - 1) / 2) * Math.min(r * 2 + 9, H / pul) } : { x: W / 2 + (a - (pul - 1) / 2) * (W - 16) / pul, y: H - pas + r + 8 + b * (r * 2 + 8) }; };
      d.barvy.forEach((b, i) => { const q = misto(i); kruh(g, q.x, q.y, r, b, b === barva ? '#fff' : INK, b === barva ? 6 : 2); if (b === barva) kruh(g, q.x, q.y, r + 4, '', INK, 2); paleta.push({ ...q, r, udelej: () => { barva = b; } }); }); [5, 12, 26].forEach((t, i) => { const q = misto(d.barvy.length + i); kruh(g, q.x, q.y, r, '#fffaf0', INK, t === tl || (tl === 9 && t === 12) ? 5 : 2); kruh(g, q.x, q.y, Math.min(r - 4, t / 2 + 1), INK); paleta.push({ ...q, r, udelej: () => { tl = t; } }); });
    },
  } as ReturnType<Vyrob>;
};

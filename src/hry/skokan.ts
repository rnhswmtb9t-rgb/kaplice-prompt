// Hrací automat: koza běží po náměstí a klepnutím přeskakuje překážky. Podržením skočí výš.
import { cink, krup, tuk } from '../zvuky';
import { box, hvezdPodle, kruh, psat, vyber } from './kresba';
import type { Vyrob } from './panel';

const T = '#1c2b1e', S = '#b9d49a', M = '#4f7a4a';      // barvy staré obrazovky
export const skokan: Vyrob = (api) => {
  const d = api.data as { prahy: number[]; konec: string; rada: string; nadpis: string; rekord: string; narazy: string[] }; let x = 0, y = 0, vy = 0, drzi = false, prek: { x: number; w: number; h: number; druh: number }[] = [], rohl: { x: number; y: number; je: boolean }[] = [], dalsi = 13, sebrano = 0, konec = 0, t = 0; api.rada(d.rada);
  const rych = () => Math.min(15.5, 6.6 + x * 0.02), body = () => Math.floor(x) + sebrano * 10;
  return {
    get nej() { return prek.find((p) => p.x + p.w > x - 0.4); }, get x() { return x; }, get rychlost() { return rych(); }, get naZemi() { return y <= 0; },
    dole() { if (konec) return; drzi = true; if (y <= 0.02) { vy = 8.4; y = 0.03; api.hraj(() => tuk(0.6)); } }, nahoru() { drzi = false; },
    kresli(g, W, H, dt) {
      if (!konec) {
        t += dt; x += rych() * dt; vy -= (drzi && vy > 0 ? 17 : 34) * dt; y = Math.max(0, y + vy * dt); if (!y) vy = 0;
        while (dalsi < x + 34) { const druh = Math.floor(Math.random() * 4), dvoj = x > 120 && Math.random() < 0.3; prek.push({ x: dalsi, w: [1, 0.7, 1.3, 0.8][druh], h: [0.75, 1.05, 0.7, 1.2][druh], druh }); if (dvoj) prek.push({ x: dalsi + 1.3, w: 0.7, h: 0.8, druh: 1 }); if (Math.random() < 0.6) rohl.push({ x: dalsi + 3.4, y: Math.random() < 0.5 ? 0.6 : 2, je: true }); dalsi += rych() * (0.95 + Math.random() * 0.75) + 1.6; }
        for (const r of rohl) if (r.je && Math.abs(r.x - x - 0.1) < 0.75 && Math.abs(r.y - y - 0.6) < 0.85) { r.je = false; sebrano++; api.hraj(cink); }
        if (prek.some((p) => x + 0.42 > p.x && x - 0.42 < p.x + p.w && y < p.h - 0.12)) { konec = 1.5; api.hraj(krup); api.vibruj(80); api.rada(vyber(d.narazy)); } prek = prek.filter((p) => p.x > x - 9); rohl = rohl.filter((p) => p.x > x - 9); if (x > 2000) konec = 0.01;
      } else if ((konec -= dt) <= 0) { api.konec(hvezdPodle(body(), d.prahy), d.konec.replace('{kolik}', String(body())).replace('{rohliku}', String(sebrano)), undefined, body()); return; }
      api.stav(`${body()} b.`); const w = Math.min(W - 12, 760), h = Math.min(H - 8, w * 0.72, 460), x0 = (W - w) / 2, y0 = (H - h) / 2, k = Math.min(w / 13, h / 6.4), zem = y0 + h * 0.8, X = (q: number) => x0 + w * 0.22 + (q - x) * k; box(g, x0, y0, w, h, 18, '#2b2a33'); box(g, x0 + 10, y0 + 10, w - 20, h - 20, 12, S); g.save(); g.beginPath(); g.roundRect(x0 + 10, y0 + 10, w - 20, h - 20, 12); g.clip();
      for (let i = 0; i < 9; i++) { const s = 2.6, q = (((i * s - x * 0.25) % (9 * s)) + 9 * s) % (9 * s) - 3, v = 1.3 + ((i * 7) % 4) * 0.35, px = x0 + q * k; g.fillStyle = '#a3c184'; g.fillRect(px, zem - v * k, s * k * 0.92, v * k); g.beginPath(); g.moveTo(px - 3, zem - v * k); g.lineTo(px + s * k * 0.46, zem - (v + 0.8) * k); g.lineTo(px + s * k * 0.92 + 3, zem - v * k); g.fill(); g.fillStyle = S; for (const o of [0.35, 1.2, 1.9]) g.fillRect(px + o * k, zem - v * k * 0.72, k * 0.3, k * 0.42); }
      g.fillStyle = T; g.fillRect(x0, zem, w, 4); for (let i = Math.floor(x) - 4; i < x + 12; i++) g.fillRect(X(i + ((i * 13) % 5) * 0.12), zem + 8 + ((i * 7) % 3) * 6, k * 0.3, 3);
      for (const p of prek) { const px = X(p.x), pw = p.w * k, ph = p.h * k; g.fillStyle = T; if (p.druh === 0) { g.fillRect(px, zem - ph * 0.62, pw, ph * 0.16); g.fillRect(px, zem - ph, pw, ph * 0.14); for (const o of [0.08, 0.8]) g.fillRect(px + pw * o, zem - ph, pw * 0.12, ph); } else if (p.druh === 1) { g.fillRect(px + pw * 0.12, zem - ph * 0.45, pw * 0.76, ph * 0.45); kruh(g, px + pw / 2, zem - ph * 0.68, pw * 0.42, M, T, 3); } else if (p.druh === 2) { for (const o of [0.2, 0.8]) kruh(g, px + pw * o, zem - ph * 0.32, ph * 0.3, '', T, 4); g.fillRect(px + pw * 0.2, zem - ph * 0.68, pw * 0.6, 4); g.fillRect(px + pw * 0.72, zem - ph, 4, ph * 0.6); g.fillRect(px + pw * 0.26, zem - ph * 0.86, pw * 0.2, 4); } else { g.beginPath(); g.moveTo(px, zem); g.lineTo(px + pw / 2, zem - ph); g.lineTo(px + pw, zem); g.fill(); g.fillStyle = S; g.fillRect(px + pw * 0.26, zem - ph * 0.42, pw * 0.48, ph * 0.13); } }
      for (const r of rohl) if (r.je) { const px = X(r.x), py = zem - (r.y + 0.1 + Math.sin(t * 5 + r.x) * 0.08) * k; g.beginPath(); g.arc(px, py - k * 0.16, k * 0.3, 0.35, 2.8); g.strokeStyle = T; g.lineWidth = k * 0.17; g.stroke(); }
      const px = X(x), py = zem - y * k, nozka = y > 0.05 ? 0.5 : Math.sin(x * 3.2), pad = konec > 0; g.save(); g.translate(px, py - k * 0.62); g.rotate(pad ? 2.6 : -Math.max(-0.3, Math.min(0.35, vy * 0.03))); g.fillStyle = T; for (const [o, f] of [[-0.34, 1], [-0.22, -1], [0.2, 1], [0.32, -1]]) { g.save(); g.translate(o * k, k * 0.14); g.rotate(nozka * f * 0.6); g.fillRect(-k * 0.045, 0, k * 0.09, k * 0.48); g.restore(); } g.beginPath(); g.ellipse(0, 0, k * 0.48, k * 0.26, 0, 0, 7); g.fill();
      g.beginPath(); g.ellipse(k * 0.52, -k * 0.34, k * 0.22, k * 0.15, 0.35, 0, 7); g.fill(); g.fillRect(k * 0.32, -k * 0.34, k * 0.17, k * 0.3); g.beginPath(); g.moveTo(k * 0.44, -k * 0.44); g.quadraticCurveTo(k * 0.38, -k * 0.78, k * 0.16, -k * 0.72); g.strokeStyle = T; g.lineWidth = k * 0.06; g.stroke(); g.fillRect(k * 0.54, -k * 0.24, k * 0.06, k * 0.2); g.fillRect(-k * 0.56, -k * 0.24, k * 0.14, k * 0.09); kruh(g, k * 0.52, -k * 0.38, k * 0.035, S); g.restore();
      psat(g, d.nadpis, x0 + 24, y0 + 32, 17, T, 'left'); if (pad) psat(g, d.rekord, W / 2, y0 + h * 0.34, 34, T); g.restore();
    },
  } as ReturnType<Vyrob>;
};

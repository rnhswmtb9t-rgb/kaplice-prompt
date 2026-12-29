// Pexeso: otáčej kartičky po dvou a hledej stejné. Počítají se pokusy.
import { cink, cvak, tuk } from '../zvuky';
import { box, hvezdPodle, INK, PAPIR, psat, vyber, zamichej } from './kresba';
import type { Vyrob } from './panel';

interface Karta { id: string; x: number; y: number; w: number; h: number; lic: boolean; hotova: boolean; otoc: number }
export const pexeso: Vyrob = (api) => {
  const d = api.data as { veci: string[]; paru: number; prahy: number[]; konec: string; rada: string; shoda: string[]; vedle: string[] }, n = d.paru, ids = zamichej(d.veci).slice(0, n);
  const karty: Karta[] = zamichej([...ids, ...ids]).map((id) => ({ id, x: 0, y: 0, w: 0, h: 0, lic: false, hotova: false, otoc: 0 })); let vzate: Karta[] = [], ceka = 0, pokusu = 0, konec = 0; for (const id of ids) api.obrazek(id); api.rada(d.rada);
  return {
    karty, get volno() { return ceka <= 0 && !konec; }, get vzate() { return vzate; },
    dole(x, y) {
      if (ceka > 0 || konec) return; const k = karty.find((q) => !q.lic && x > q.x && x < q.x + q.w && y > q.y && y < q.y + q.h); if (!k) return; k.lic = true; vzate.push(k); api.hraj(cvak); api.vibruj(12); if (vzate.length < 2) return;
      pokusu++; const [a, b] = vzate; if (a.id === b.id) { a.hotova = b.hotova = true; vzate = []; api.hraj(cink); api.vibruj(30); api.rada(vyber(d.shoda)); if (karty.every((q) => q.hotova)) konec = 0.9; } else { ceka = 0.95; api.hraj(() => tuk(1)); api.rada(vyber(d.vedle)); }
    },
    kresli(g, W, H, dt) {
      if (ceka > 0 && (ceka -= dt) <= 0) { for (const k of vzate) k.lic = false; vzate = []; } if (konec && (konec -= dt) <= 0) { api.konec(hvezdPodle(-pokusu, d.prahy.map((p) => -p)), d.konec.replace('{kolik}', String(pokusu)), undefined, pokusu); return; }
      const m = karty.length, S = Array.from({ length: m }, (_, i) => i + 1).filter((s) => m % s === 0).sort((a, b) => Math.min(W / b, H / (m / b)) - Math.min(W / a, H / (m / a)))[0], R = m / S, c = Math.min((W - 16) / S, (H - 12) / R, 128), x0 = (W - c * S) / 2, y0 = (H - c * R) / 2; api.stav(`pokusů: ${pokusu}`);
      karty.forEach((k, i) => {
        k.w = k.h = c - 8; k.x = x0 + (i % S) * c + 4; k.y = y0 + Math.floor(i / S) * c + 4; k.otoc += ((k.lic ? 1 : 0) - k.otoc) * Math.min(1, dt * 12); const u = Math.abs(k.otoc * 2 - 1), sx = k.x + k.w / 2, w = Math.max(3, k.w * u); g.globalAlpha = k.hotova ? 0.62 : 1;
        if (k.otoc > 0.5) { box(g, sx - w / 2, k.y, w, k.h, 12, PAPIR, k.hotova ? '#3f9a4a' : INK, k.hotova ? 4 : 2); const o = api.obrazek(k.id), v = k.h * 0.86; if (o.complete && o.naturalWidth) g.drawImage(o, sx - v * u / 2, k.y + (k.h - v) / 2, v * u, v); }
        else { box(g, sx - w / 2, k.y, w, k.h, 12, '#2f5d8a', INK, 2); box(g, sx - w * 0.36, k.y + k.h * 0.14, w * 0.72, k.h * 0.72, 8, '#3f7fb5'); if (u > 0.5) psat(g, '?', sx, k.y + k.h * 0.52, k.h * 0.42, '#ffe08a'); } g.globalAlpha = 1;
      });
    },
  } as ReturnType<Vyrob>;
};

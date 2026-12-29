// Oční vyšetření: kam koukají nožičky písmene E? Písmeno se zmenšuje a rozmazává.
import { cink, tuk } from '../zvuky';
import { box, CERVENA, hvezdPodle, INK, PAPIR, psat } from './kresba';
import type { Vyrob } from './panel';

export const zrak: Vyrob = (api) => {
  const d = api.data as { kol: number; prahy: number[]; konec: string; rada: string; smery: string[] }; let i = 0, ok = 0, smer = 0, blik = 0, dobre = true; const nove = () => { let n = smer; while (n === smer) n = Math.floor(Math.random() * 4); smer = n; }; nove(); api.rada(d.rada);
  api.volby(d.smery.map((t, k) => ({ text: t, udelej: () => { if (blik > 0) return; dobre = k === smer; if (dobre) ok++; blik = 0.5; api.hraj(dobre ? cink : () => tuk(1)); api.vibruj(dobre ? 10 : 50); } })));
  return {
    get smer() { return smer; }, get ceka() { return blik <= 0; },
    kresli(g, W, H, dt) {
      if (blik > 0 && (blik -= dt) <= 0) { i++; if (i >= d.kol) { api.konec(hvezdPodle(ok, d.prahy), d.konec.replace('{kolik}', String(ok)).replace('{z}', String(d.kol)), undefined, ok); return; } nove(); } api.stav(`${Math.min(d.kol, i + 1)}/${d.kol}`);
      const w = Math.min(W - 30, H - 14, 460), x = (W - w) / 2, y = (H - w) / 2; box(g, x, y, w, w, 14, PAPIR, blik > 0 && !dobre ? CERVENA : INK, 4); const v = w * 0.62 * 0.72 ** i, r = i > 5 ? (i - 5) * 0.8 : 0; g.save(); g.translate(W / 2, H / 2); g.rotate([0, Math.PI / 2, Math.PI, -Math.PI / 2][smer]); if (r) g.globalAlpha = 0.75; for (const [a, b, s, t] of [[-0.5, -0.5, 0.2, 1], [-0.5, -0.5, 1, 0.2], [-0.5, -0.1, 1, 0.2], [-0.5, 0.3, 1, 0.2]]) { g.fillStyle = blik > 0 ? (dobre ? '#3f9a4a' : CERVENA) : INK; g.fillRect(a * v, b * v, s * v, t * v); } g.restore(); if (r) { g.fillStyle = `rgb(255 250 240 / ${0.12 * r})`; g.fillRect(x + 4, y + 4, w - 8, w - 8); } psat(g, `řádek ${i + 1}`, x + w / 2, y + w - 20, 15, '#8a836f');
    },
  } as ReturnType<Vyrob>;
};

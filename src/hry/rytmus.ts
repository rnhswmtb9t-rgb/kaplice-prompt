// Cvičení do rytmu: kruh se stahuje a klepnout se má, když se dotkne terče.
import { cink, tuk } from '../zvuky';
import { box, CERVENA, cara, hvezdPodle, INK, kruh, psat, ZELENA, ZLUTA } from './kresba';
import type { Vyrob } from './panel';

export const rytmus: Vyrob = (api) => {
  const d = api.data as { opakovani: number; prahy: number[]; konec: string; super: string[]; dobre: string; vedle: string }, N = d.opakovani; let i = 0, t = 0, body = 0, hotovo = false, napis = '', barva = INK, ukaz = 0, zved = 0, cil = 0;
  const doba = () => 1.35 - i / N * 0.55, dalsi = () => { i++; t = 0; hotovo = false; if (i >= N) api.konec(hvezdPodle(body / (N * 2), d.prahy), d.konec.replace('{kolik}', String(body)).replace('{z}', String(N * 2)), undefined, body); };
  const zhodnot = (e: number) => { hotovo = true; ukaz = 0.6; if (e < 0.09) { body += 2; napis = d.super[i % d.super.length]; barva = ZELENA; api.hraj(cink); api.vibruj(25); cil = 1; } else if (e < 0.2) { body++; napis = d.dobre; barva = '#a86a10'; api.hraj(() => tuk(1)); api.vibruj(12); cil = 0.7; } else { napis = d.vedle; barva = CERVENA; cil = 0.12; } };
  return {
    get chyba() { return Math.abs(t - doba()); }, get ceka() { return !hotovo; },
    dole() { if (!hotovo && t > 0.25) zhodnot(Math.abs(t - doba())); },
    kresli(g, W, H, dt) {
      t += dt; ukaz -= dt; if (!hotovo && t > doba() + 0.22) zhodnot(1); if (t > doba() + 0.42) { dalsi(); if (i >= N) return; } if (hotovo && ukaz < 0.25) cil = 0; zved += (cil - zved) * Math.min(1, dt * 9); api.stav(`${Math.min(N, i + 1)}/${N} · ${body} b.`);
      const v = Math.min(W, H * 0.9), cx = W / 2, zem = H * 0.44, m = v / 420, y = zem - 60 * m - zved * 150 * m; box(g, 0, zem, W, H, 0, 'rgb(0 0 0 / .12)');
      // siluetka s činkou
      const telo = '#c8402f', kuze = '#e8b48f'; cara(g, [[cx - 22 * m, zem], [cx - 14 * m, zem - 60 * m]], '#33475f', 22 * m); cara(g, [[cx + 22 * m, zem], [cx + 14 * m, zem - 60 * m]], '#33475f', 22 * m); box(g, cx - 27 * m, zem - 128 * m, 54 * m, 72 * m, 12 * m, telo); for (const s of [-1, 1]) cara(g, [[cx + s * 24 * m, zem - 116 * m], [cx + s * 50 * m, (zem - 116 * m + y) / 2 + 10 * m], [cx + s * 46 * m, y]], kuze, 14 * m); kruh(g, cx, zem - 152 * m, 25 * m, kuze); box(g, cx - 25 * m, zem - 180 * m, 50 * m, 22 * m, 10 * m, '#5a3a26'); for (const s of [-1, 1]) kruh(g, cx + s * 9 * m, zem - 150 * m, 3 * m, INK);
      cara(g, [[cx - 150 * m, y], [cx + 150 * m, y]], '#8d9296', 7 * m); for (const s of [-1, 1]) for (const [o, r] of [[104, 40], [120, 32], [134, 24]]) box(g, cx + s * o * m - 7 * m, y - r * m, 14 * m, r * 2 * m, 5 * m, o === 104 ? INK : '#a8342c');
      const ty = H * 0.74, R = Math.min(56, H * 0.13), z = Math.max(0, doba() - t) / doba(); kruh(g, cx, ty, R, hotovo ? barva : ZLUTA, INK, 4); if (!hotovo) kruh(g, cx, ty, R + z * Math.min(W * 0.42, H * 0.28), '', INK, 6); psat(g, ukaz > 0 ? napis : 'TEĎ!', cx, ty, ukaz > 0 ? 17 : 24, hotovo ? '#fff' : INK, 'center', R * 1.8);
    },
  } as ReturnType<Vyrob>;
};

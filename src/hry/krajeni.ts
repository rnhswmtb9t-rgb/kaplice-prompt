// Krájení salámu od oka: nůž jezdí, hráč klepne a teprve váha ukáže, kolik ukrojil.
import { cink, tuk } from '../zvuky';
import { box, CERVENA, cara, hvezdPodle, INK, kruh, mez, odstavec, PAPIR, psat, vyber, zamichej, ZELENA } from './kresba';
import type { Vyrob } from './panel';

export const krajeni: Vyrob = (api) => {
  const d = api.data as { zakaznici: string[]; chteji: number[]; prahy: number[]; konec: string; presne: string[]; skoro: string[]; vedle: string[] }, chce = zamichej(d.chteji).slice(0, 5); let i = 0, t = 0, body = 0, rez: { deka: number; cas: number } | null = null, kdo = vyber(d.zakaznici), rec = ''; const NEJ = 40, poloha = () => (1 - Math.cos(t * (0.9 + i * 0.13))) / 2;
  return {
    get deka() { return poloha() * NEJ; }, get chce() { return chce[i]; }, get ceka() { return !rez; },
    dole() { if (rez || t < 0.3) return; const k = Math.round(poloha() * NEJ), e = Math.abs(k - chce[i]); rez = { deka: k, cas: 2 }; body += e <= 1 ? 3 : e <= 3 ? 2 : e <= 6 ? 1 : 0; rec = vyber(e <= 1 ? d.presne : e <= 4 ? d.skoro : d.vedle); api.hraj(e <= 3 ? cink : () => tuk(1)); api.vibruj(25); },
    kresli(g, W, H, dt) {
      if (rez) { if ((rez.cas -= dt) < 0) { rez = null; t = 0; i++; kdo = vyber(d.zakaznici); if (i >= chce.length) { api.konec(hvezdPodle(body, d.prahy), d.konec.replace('{kolik}', String(body)).replace('{z}', String(chce.length * 3)), undefined, body); return; } } } else t += dt;
      api.stav(`${i + 1}/${chce.length} · ${body} b.`); const w = Math.min(W - 30, 620), x0 = (W - w) / 2, y = H * 0.56, r = mez(H * 0.11, 28, 58); box(g, x0, 6, w, H * 0.26, 14, PAPIR, INK, 2); psat(g, kdo, W / 2, H * 0.06 + 6, 17, '#8a3a2a', 'center', w - 20); odstavec(g, rez ? rec : `„${chce[i]} deka, prosím.“`, W / 2, H * 0.17 + 4, w - 24, H < 260 ? 17 : 23);
      box(g, x0 - 8, y + r - 4, w + 16, 20, 6, '#b98a55', INK, 3); const od = x0 + 10, dl = w - 60, k = poloha(), nuz = od + dl * k, L = rez ? od + dl * rez.deka / NEJ : od; if (rez) { const u = Math.min(1, (2 - rez.cas) * 3); for (let j = 0; j < Math.max(1, rez.deka / 3); j++) kruh(g, od + 12 + j * 9 - u * 6, y + r * 0.4 + (j % 2) * 4, r * 0.55, '#c0564a', '#8f3a30', 2); }
      box(g, L, y - r, od + dl + 40 - L, r * 2, r * 0.8, '#a8443a', INK, 3); g.beginPath(); g.ellipse(L + r * 0.22, y, r * 0.34, r * 0.93, 0, 0, 7); g.fillStyle = '#d0685a'; g.fill(); g.strokeStyle = INK; g.stroke(); for (let j = 0; j < 7; j++) kruh(g, L + r * 0.22 + Math.cos(j * 2.4) * r * 0.16, y + Math.sin(j * 2.4) * r * 0.6, 3, '#f3cfc4');
      if (!rez) { cara(g, [[nuz, y - r - 34], [nuz, y + r - 2]], '#c9d2d6', 7); box(g, nuz - 7, y - r - 74, 14, 44, 6, INK); for (const q of [10, 20, 30, 40]) { const qx = od + dl * q / NEJ; cara(g, [[qx, y + r + 22], [qx, y + r + 32]], INK, 3); if (i < 2) psat(g, String(q), qx, y + r + 44, 15); } } else { const e = Math.abs(rez.deka - chce[i]); box(g, W / 2 - 84, y + r + 24, 168, 50, 10, INK); psat(g, `${rez.deka} dkg`, W / 2, y + r + 50, 28, e <= 1 ? '#7fd08a' : e <= 4 ? '#ffc928' : '#ff8a78'); }
      if (!i && !rez) psat(g, 'Klepni a řízni', W / 2, H - 14, 16, t % 1 > 0.5 ? CERVENA : ZELENA);
    },
  } as ReturnType<Vyrob>;
};

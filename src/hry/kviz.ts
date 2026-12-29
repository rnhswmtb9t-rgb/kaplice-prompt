// Otázky s odpověďmi: školní písemka.
import { cink, tuk } from '../zvuky';
import { box, CERVENA, hvezdPodle, INK, kruh, odstavec, PAPIR, zamichej, ZELENA } from './kresba';
import type { Vyrob } from './panel';

export const kviz: Vyrob = (api) => {
  const d = api.data as { otazky: [string, string, string, string][]; kolik: number; prahy: number[]; konec: string; dobre: string; spatne: string }, vybrane = zamichej(d.otazky).slice(0, d.kolik); let i = 0, ok = 0, ceka = 0, stav: boolean[] = [], text = '';
  const ukaz = () => { const [, dobra, ...jine] = vybrane[i]; text = ''; api.volby(zamichej([dobra, ...jine]).map((t) => ({ text: t, udelej: () => { if (ceka > 0) return; const je = t === dobra; stav.push(je); if (je) ok++; ceka = je ? 1 : 2.2; text = je ? d.dobre : d.spatne.replace('{co}', dobra); api.hraj(je ? cink : () => tuk(1)); api.vibruj(je ? 12 : 50); } })), true); }; ukaz();
  return {
    get spravne() { return vybrane[i]?.[1]; },
    kresli(g, W, H, dt) {
      if (ceka > 0 && (ceka -= dt) <= 0) { i++; if (i >= vybrane.length) { api.konec(hvezdPodle(ok, d.prahy), d.konec.replace('{kolik}', String(ok)).replace('{z}', String(vybrane.length)), undefined, ok); return; } ukaz(); }
      api.stav(`${Math.min(vybrane.length, i + 1)}/${vybrane.length}`); const w = Math.min(W - 28, 620), h = Math.min(H - 16, 330), x = (W - w) / 2, y = (H - h) / 2; box(g, x, y, w, h, 8, PAPIR, INK, 2); for (let k = 1; k * 26 < h; k++) box(g, x + 8, y + k * 26, w - 16, 1, 0, '#b9d3e0'); box(g, x + 34, y, 2, h, 0, '#e0a0a0');
      odstavec(g, vybrane[i][0], x + w / 2 + 16, y + h * 0.45, w - 74, h < 160 ? 17 : 21); if (text) odstavec(g, text, x + w / 2 + 16, y + h - (h < 160 ? 22 : 44), w - 60, h < 160 ? 15 : 18, stav[stav.length - 1] ? ZELENA : CERVENA); vybrane.forEach((_, k) => kruh(g, x + w / 2 + (k - (vybrane.length - 1) / 2) * 22, y + 16, 7, stav[k] === undefined ? '#e4dcc4' : stav[k] ? ZELENA : CERVENA));
    },
  } as ReturnType<Vyrob>;
};

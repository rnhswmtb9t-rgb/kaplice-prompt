// Třídění na čas: nahoře leží věc, dole jsou koše. Pošta tak třídí balíky.
import { cink, tuk } from '../zvuky';
import { box, CERVENA, hvezdPodle, INK, mez, odstavec, PAPIR, psat, zamichej } from './kresba';
import type { Vyrob } from './panel';

export const trideni: Vyrob = (api) => {
  const d = api.data as { kose: { jmeno: string; barva: string }[]; veci: [string, number][]; cas: number; prahy: number[]; konec: string }; let cas = d.cas, ok = 0, fronta: [string, number][] = [], vec: [string, number], let_: { t: number; kos: number; spatne: boolean } | null = null, dolu = 0;
  const dalsi = () => { if (!fronta.length) fronta = zamichej(d.veci); vec = fronta.pop()!; dolu = 0; }; dalsi(); let rozmer = { W: 1, H: 1 };
  const kos = (i: number) => { const { W, H } = rozmer, n = d.kose.length, w = (W - 16) / n, v = mez(H * 0.3, 96, 190); return { x: 8 + i * w + 4, y: H - v - 4, w: w - 8, h: v }; };
  return {
    get spravny() { return vec[1]; }, kos,
    dole(x: number, y: number) { if (let_ || cas <= 0) return; const i = d.kose.findIndex((_, k) => { const q = kos(k); return x > q.x - 4 && x < q.x + q.w + 4 && y > q.y - 20; }); if (i < 0) return; const spatne = i !== vec[1]; let_ = { t: 0, kos: i, spatne }; if (spatne) { cas -= 2; api.vibruj(60); api.hraj(() => tuk(1)); } else { ok++; api.vibruj(12); api.hraj(cink); } },
    kresli(g, W, H, dt) {
      rozmer = { W, H }; cas -= dt; dolu = Math.min(1, dolu + dt * 4); api.stav(`${ok} ks · ${Math.max(0, Math.ceil(cas))} s`); if (let_ && (let_.t += dt * 4) > 1) { let_ = null; dalsi(); } if (cas <= 0 && !let_) { api.konec(hvezdPodle(ok, d.prahy), d.konec.replace('{kolik}', String(ok)), undefined, ok); return; }
      box(g, -20, H * 0.3 + 44, W + 40, 16, 0, '#5c6166'); for (let i = 0; i < 12; i++) box(g, ((i * 70 - cas * 40) % (W + 70) + W + 70) % (W + 70) - 40, H * 0.3 + 47, 34, 10, 5, '#3c4046');
      d.kose.forEach((k, i) => { const q = kos(i), z = let_?.kos === i ? (let_.spatne ? CERVENA : '#fff') : INK; box(g, q.x, q.y, q.w, q.h, 14, k.barva, z, let_?.kos === i ? 6 : 3); box(g, q.x + 10, q.y + 10, q.w - 20, 14, 7, 'rgb(0 0 0 / .35)'); odstavec(g, k.jmeno, q.x + q.w / 2, q.y + q.h / 2 + 10, q.w - 8, W < 500 ? 15 : 18, '#fff'); });
      const w = mez(W * 0.62, 210, 330), h = mez(H * 0.3, 92, 170); let x = W / 2, y = H * 0.3 - h / 2 + 44 - (1 - dolu) * H * 0.5, m = 1, u = 0; if (let_) { const q = kos(let_.kos), t = let_.t; if (let_.spatne) { x += Math.sin(t * 25) * 12; } else { x += (q.x + q.w / 2 - x) * t; y += (q.y + 20 - y) * t; m = 1 - t * 0.7; u = t * 0.8; } }
      g.save(); g.translate(x, y); g.scale(m, m); g.rotate(u); box(g, -w / 2, -h / 2, w, h, 8, '#c99a5f', '#8a6238', 3); box(g, -13, -h / 2, 26, h, 0, '#e6cf9a'); box(g, -w / 2 + 14, -h / 2 + 14, w - 28, h - 28, 6, PAPIR); odstavec(g, vec[0], 0, 0, w - 44, W < 500 ? 17 : 19); g.restore(); if (ok === 0 && cas > d.cas - 5) psat(g, '↓', W / 2, H * 0.3 + 84, 26);
    },
  } as ReturnType<Vyrob>;
};

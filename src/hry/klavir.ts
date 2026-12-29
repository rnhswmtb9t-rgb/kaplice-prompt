// Klavír a varhany: noty padají na klávesy. Kdo nechce soutěžit, může si hrát jen tak.
import { tonKlaviru, tonVarhan } from '../zvuky';
import { box, CERVENA, hvezdPodle, INK, PAPIR, psat, ZELENA, ZLUTA } from './kresba';
import type { Vyrob } from './panel';

const BARVY = ['#c8553d', '#e0a93f', '#5d9a7a', '#4d7fa8', '#8a6bb0', '#d98a9a'], STUPNICE = [0, 2, 4, 5, 7, 9, 11, 12], JMENA = ['C', 'D', 'E', 'F', 'G', 'A', 'H', 'C'];
export const klavir: Vyrob = (api) => {
  const d = api.data as { pisne: { jmeno: string; doba: number; noty: [number, number][] }[]; varhany?: boolean; vyber: string; hraj: string; jentak: string; konec: string; prahy: number[] }, ton = (n: number) => api.hraj(() => (d.varhany ? tonVarhan : tonKlaviru)(n)), LET = 1.9;
  let noty: { t: number; n: number; draha: number; stav: 0 | 1 | -1 }[] = [], cas = -2.4, n = 0, bezi: 'vyber' | 'pisen' | 'volne' = 'vyber', svit: number[] = [], trefa = 0, W0 = 1, H0 = 1;
  const vyber = () => { bezi = 'vyber'; api.rada(d.vyber); api.volby([...d.pisne.map((p) => ({ text: p.jmeno, udelej: () => { let t = 0; const vysky = [...new Set(p.noty.map((q) => q[0]))].sort((a, b) => a - b), k = Math.min(5, vysky.length); n = k; noty = []; for (const [v, delka] of p.noty) { noty.push({ t: t * p.doba, n: v, draha: vysky.length <= k ? vysky.indexOf(v) : Math.round(vysky.indexOf(v) / (vysky.length - 1) * (k - 1)), stav: 0 }); t += delka; } cas = -2.4; trefa = 0; svit = []; bezi = 'pisen'; api.volby([]); api.rada(d.hraj); } })), { text: d.jentak, udelej: () => { bezi = 'volne'; n = 8; svit = []; api.volby([{ text: 'Vybrat písničku', udelej: vyber }]); api.rada(''); api.stav(''); } }]); }; vyber();
  const cara_ = () => H0 * 0.68;
  return {
    get noty() { return noty; }, get cas() { return cas; }, stred: (i: number) => ({ x: (i + 0.5) * W0 / n, y: H0 * 0.84 }),
    dole(x: number) { if (bezi === 'vyber') return; const i = Math.max(0, Math.min(n - 1, Math.floor(x / W0 * n))); if (bezi === 'volne') { ton(STUPNICE[i]); svit[i] = 0.3; return; } const q = noty.filter((e) => !e.stav && e.draha === i && Math.abs(e.t - cas) < 0.26).sort((a, b) => a.t - b.t)[0]; svit[i] = 0.25; if (q) { q.stav = 1; trefa++; ton(q.n); api.vibruj(8); } },
    kresli(g, W, H, dt) {
      W0 = W; H0 = H; if (bezi === 'vyber') { const b = Math.min(W * 0.8, 460); box(g, W / 2 - b / 2, H * 0.3, b, H * 0.4, 14, INK); for (let i = 0; i < 10; i++) box(g, W / 2 - b / 2 + 10 + i * (b - 20) / 10, H * 0.42, (b - 20) / 10 - 3, H * 0.26, 4, PAPIR); for (const i of [0, 1, 3, 4, 5, 7, 8]) box(g, W / 2 - b / 2 + 10 + (i + 0.7) * (b - 20) / 10, H * 0.42, (b - 20) / 16, H * 0.15, 3, INK); return; }
      const w = W / n, L = cara_(); for (let i = 0; i < n; i++) { svit[i] = Math.max(0, (svit[i] ?? 0) - dt); if (bezi === 'pisen') box(g, i * w + 2, 0, w - 4, L, 0, i % 2 ? 'rgb(0 0 0 / .1)' : 'rgb(0 0 0 / .05)'); }
      if (bezi === 'pisen') { cas += dt; for (const q of noty) { if (!q.stav && cas - q.t > 0.26) { q.stav = -1; api.vibruj(20); } const y = L - (q.t - cas) / LET * L; if (y < -30 || q.stav === 1 || y > H) continue; box(g, q.draha * w + 7, y - 17, w - 14, 34, 11, q.stav < 0 ? '#9a958a' : BARVY[q.draha % 6], INK, 2.5); } box(g, 0, L - 3, W, 6, 0, ZLUTA); api.stav(`${trefa}/${noty.length}`); if (cas > noty[noty.length - 1].t + 1.4) { const k = trefa / noty.length; bezi = 'vyber'; api.konec(hvezdPodle(k, d.prahy), d.konec.replace('{kolik}', String(trefa)).replace('{z}', String(noty.length)), undefined, k * 100); return; } }
      const od = bezi === 'volne' ? H * 0.12 : L + 8; for (let i = 0; i < n; i++) { box(g, i * w + 3, od, w - 6, H - od - 6, 9, svit[i] > 0 ? (bezi === 'volne' ? BARVY[i % 6] : ZELENA) : PAPIR, bezi === 'pisen' ? BARVY[i % 6] : INK, 4); if (bezi === 'volne') psat(g, JMENA[i], (i + 0.5) * w, H - 40, 22, svit[i] > 0 ? '#fff' : INK); } if (bezi === 'volne') for (const i of [0, 1, 3, 4, 5]) box(g, (i + 0.7) * w, od, w * 0.6, (H - od) * 0.45, 5, INK); if (cas < 0 && bezi === 'pisen') psat(g, String(Math.ceil(-cas)), W / 2, L / 2, 70, CERVENA);
    },
  } as ReturnType<Vyrob>;
};

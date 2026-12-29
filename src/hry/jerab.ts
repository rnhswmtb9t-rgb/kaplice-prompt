// Jeřáb s drapákem: prstem se veze nad hromadu, puštěním sjede dolů a chytí kus. Nad správným kontejnerem se zase pustí.
import { cink, tuk } from '../zvuky';
import { box, cara, CERVENA, hvezdPodle, INK, kruh, mez, PAPIR, psat, vyber, zamichej, ZELENA, type G } from './kresba';
import type { Vyrob } from './panel';

interface Kus { jmeno: string; kam: number; tvar: number; x: number; y: number; vy: number; u: number; drzi: boolean; pada: boolean }
interface Data { veci: [string, number, number][]; kose: { jmeno: string; barva: string }[]; kusu: number; cas: number; prahy: number[]; konec: string; rada: string; dobre: string[]; spatne: string; vedle: string }
const KOV = [['#9aa4ad', '#6f7a84'], ['#d98a4a', '#a8602a']];
// Tvary šrotu: 0 plech, 1 trubka, 2 kolo, 3 hrnec, 4 pružina, 5 drát
const TVARY: ((g: G, r: number, a: string, b: string) => void)[] = [
  (g, r, a, b) => { box(g, -r, -r * 0.6, r * 2, r * 1.2, 4, a, INK, 2.5); cara(g, [[-r * 0.6, -r * 0.3], [r * 0.6, r * 0.3]], b, 3); },
  (g, r, a, b) => { box(g, -r * 1.1, -r * 0.34, r * 2.2, r * 0.68, 5, a, INK, 2.5); kruh(g, r * 1.02, 0, r * 0.34, b, INK, 2.5); },
  (g, r, a, b) => { kruh(g, 0, 0, r * 0.95, a, INK, 2.5); kruh(g, 0, 0, r * 0.62, b, INK, 2); for (let i = 0; i < 3; i++) cara(g, [[Math.cos(i * 1.05) * r * 0.6, Math.sin(i * 1.05) * r * 0.6], [-Math.cos(i * 1.05) * r * 0.6, -Math.sin(i * 1.05) * r * 0.6]], a, 3); },
  (g, r, a, b) => { box(g, -r * 0.85, -r * 0.5, r * 1.7, r * 1.2, 6, a, INK, 2.5); box(g, -r * 1.25, -r * 0.3, r * 0.4, r * 0.3, 3, b, INK, 2); box(g, r * 0.85, -r * 0.3, r * 0.4, r * 0.3, 3, b, INK, 2); box(g, -r * 0.95, -r * 0.7, r * 1.9, r * 0.28, 4, b, INK, 2); },
  (g, r, a) => { const b: number[][] = []; for (let i = 0; i <= 9; i++) b.push([(i % 2 ? 1 : -1) * r * 0.6, -r + i * r * 0.22]); cara(g, b, INK, 9); cara(g, b, a, 5); },
  (g, r, a, b) => { for (const q of [0.9, 0.62, 0.36]) kruh(g, 0, 0, r * q, '', INK, 8); for (const q of [0.9, 0.62, 0.36]) kruh(g, 0, 0, r * q, '', q === 0.62 ? b : a, 4.5); },
];

export const jerab: Vyrob = (api) => {
  const d = api.data as Data; let cas = d.cas, W0 = 0, H0 = 0, r = 22, x = 0, vx = 0, cil = 0, lano = 0, delka = 40, faze: 'volno' | 'dolu' | 'nahoru' = 'volno', chce = false, drzi: Kus | null = null, hotovo = 0, hlaska = '', hl = 0, zle = false, sevri = 0; api.rada(d.rada);
  const kusy: Kus[] = zamichej(Array.from({ length: d.kusu }, (_, i) => d.veci[i % d.veci.length])).map(([jmeno, kam, tvar]) => ({ jmeno, kam, tvar, x: 0, y: 0, vy: 0, u: Math.random() * 6, drzi: false, pada: false }));
  const KOS = () => mez(W0 * 0.23, 70, 170), zem = () => H0 - 12, rekni = (s: string, spatne = false) => { hlaska = s; hl = 1.3; zle = spatne; };
  const rozloz = (W: number, H: number) => { const w = W0; W0 = W; H0 = H; r = mez(Math.min(W / 17, H / 13), 17, 34); if (!w) { x = cil = W / 2; kusy.forEach((k, i) => { k.x = KOS() + r * 1.3 + ((i * 0.618) % 1) * (W - 2 * KOS() - r * 2.6); k.y = 90 - i * r * 1.2; }); } else kusy.forEach((k) => { k.x = mez(k.x * W / w, KOS() + r * 1.3, W - KOS() - r * 1.3); }); };
  return {
    // Pro zkoušku: kam jet teď
    get kam() { if (faze !== 'volno' || chce) return null; if (drzi) return (drzi as Kus).kam ? W0 - KOS() / 2 : KOS() / 2; const k = [...kusy].sort((a, b) => a.y - b.y)[0]; return k && Math.abs(k.vy) < 5 ? k.x : null; },
    dole(px: number) { cil = mez(px, r, W0 - r); chce = false; }, tah(px: number) { if (faze === 'volno') cil = mez(px, r, W0 - r); }, nahoru() { if (faze === 'volno') chce = true; },
    kresli(g, W, H, dt) {
      if (W !== W0 || H !== H0) rozloz(W, H); cas -= dt; hl -= dt; api.stav(`${hotovo}/${d.kusu} · ${Math.max(0, Math.ceil(cas))} s`);
      if (cas <= 0 || !kusy.length) { api.konec(hvezdPodle(hotovo, d.prahy), d.konec.replace('{kolik}', String(hotovo)).replace('{z}', String(d.kusu)), undefined, hotovo); return; }
      // Vozík jede za prstem, drapák se za ním houpe.
      const a = (cil - x) * 60 - vx * 13; vx += a * dt; if (faze === 'volno') x += vx * dt; else vx = 0; lano += ((-vx * 0.0011) - lano) * Math.min(1, dt * 6);
      const hore = 44, kx = x + Math.sin(lano) * delka, ky = () => hore + delka, vrchol = 38;
      if (faze === 'volno' && chce && Math.abs(cil - x) < 5 && Math.abs(vx) < 60) { chce = false; if (drzi) { const k = drzi as Kus; k.drzi = false; k.pada = true; k.vy = 0; drzi = null; sevri = 0; const kos = k.x < KOS() ? 0 : k.x > W - KOS() ? 1 : -1; if (kos < 0) rekni(d.vedle, true); } else faze = 'dolu'; }
      if (faze === 'dolu') { delka += H * 1.25 * dt; const k = kusy.filter((q) => !q.pada && Math.abs(q.x - x) < r * 1.35).sort((p, q) => p.y - q.y)[0]; if (k && ky() >= k.y - r * 0.9) { drzi = k; k.drzi = true; faze = 'nahoru'; sevri = 1; rekni(k.jmeno); api.hraj(() => tuk(1.2)); api.vibruj(20); } else if (ky() > zem() - r) { faze = 'nahoru'; api.hraj(() => tuk(0.7)); } }
      if (faze === 'nahoru') { delka -= H * 1.1 * dt; if (delka <= vrchol) { delka = vrchol; faze = 'volno'; } }
      // Hromada: každý kus padá, dokud neleží na zemi nebo na jiném.
      const poradi = [...kusy].sort((p, q) => q.y - p.y);
      for (const k of poradi) {
        if (k.drzi) { k.x = kx; k.y = ky() + r * 0.9; k.u *= 1 - dt * 3; continue; } k.vy += 900 * dt; k.y += k.vy * dt; let dno = zem() - r * 0.75;
        if (k.pada && (k.x < KOS() || k.x > W - KOS())) { if (k.y > zem() - r * 1.6) { const kos = k.x < KOS() ? 0 : 1; kusy.splice(kusy.indexOf(k), 1); if (kos === k.kam) { hotovo++; rekni(vyber(d.dobre)); api.hraj(cink); api.vibruj(15); } else { cas -= 4; rekni(d.spatne, true); api.hraj(() => tuk(0.6)); api.vibruj(60); } } continue; }
        k.x = mez(k.x, KOS() + r * 1.2, W - KOS() - r * 1.2); for (const q of poradi) { if (q === k) break; if (!q.drzi && Math.abs(q.x - k.x) < r * 1.5) { const v = Math.sqrt(Math.max(0, (r * 1.6) ** 2 - (q.x - k.x) ** 2)); dno = Math.min(dno, q.y - v); } } if (k.y >= dno) { k.y = dno; k.vy = 0; k.pada = false; }
      }
      box(g, -6, H - 13, W + 12, 20, 0, '#8a7a5a', INK, 2.5); box(g, -6, 10, W + 12, 14, 3, '#e8b83a', INK, 2.5); for (let i = 0; i < W; i += 34) cara(g, [[i, 23], [i + 12, 11]], INK, 4);
      box(g, x - 22, 6, 44, 24, 6, '#c8553d', INK, 2.5); cara(g, [[x, 30], [kx, ky()]], INK, 3); const roz = sevri ? 0.55 : 1; for (const s of [-1, 1]) cara(g, [[kx, ky() - 4], [kx + s * r * roz, ky() + r * 0.5], [kx + s * r * 0.55 * roz, ky() + r * 1.25]], '#3a4048', 6); kruh(g, kx, ky() - 3, 8, '#e8b83a', INK, 2.5);
      for (const k of poradi) { if (!kusy.includes(k)) continue; g.save(); g.translate(k.x, k.y); g.rotate(k.u); TVARY[k.tvar](g, r * 0.86, KOV[k.kam][0], KOV[k.kam][1]); g.restore(); }
      d.kose.forEach((q, i) => { const w = KOS() - 6, X = i ? W - w - 3 : 3, h = Math.min(H * 0.3, 96); g.beginPath(); g.moveTo(X, H - 12 - h); g.lineTo(X + w, H - 12 - h); g.lineTo(X + w - 8, H - 12); g.lineTo(X + 8, H - 12); g.closePath(); g.fillStyle = q.barva; g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); psat(g, q.jmeno, X + w / 2, H - 12 - h / 2, 19, '#ffffff', 'center', w - 16); });
      if (hl > 0) { g.globalAlpha = mez(hl * 2.5, 0, 1); g.font = '800 19px system-ui'; const w = Math.min(W - 16, g.measureText(hlaska).width + 30); box(g, W / 2 - w / 2, 36, w, 32, 12, PAPIR, zle ? CERVENA : ZELENA, 3); psat(g, hlaska, W / 2, 53, 19, zle ? '#a8342c' : INK, 'center', w - 18); g.globalAlpha = 1; }
    },
  } as ReturnType<Vyrob>;
};

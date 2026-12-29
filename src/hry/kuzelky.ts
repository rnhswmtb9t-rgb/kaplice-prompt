// Kuželky: prvním klepnutím se zastaví koule, druhým směr. Tři kola po dvou hodech, devět kuželek.
import { bouch, cink, tuk } from '../zvuky';
import { box, cara, hvezdPodle, INK, kruh, mez, psat, vyber, ZELENA } from './kresba';
import type { Vyrob } from './panel';

interface Telo { x: number; y: number; vx: number; vy: number; lezi: boolean; pad: number; smer: number }
const D = 9, KX = 1.05, RK = 0.2, RB = 0.17;      // dráha: délka, půl šířky, poloměr koule a kuželky
const POSTAV = () => [[0, 0], [-0.36, 0.42], [0.36, 0.42], [-0.72, 0.84], [0, 0.84], [0.72, 0.84], [-0.36, 1.26], [0.36, 1.26], [0, 1.68]].map(([x, y]) => ({ x, y: D + y, vx: 0, vy: 0, lezi: false, pad: 0, smer: 0 }) as Telo);
// Jeden krok: koule jede, kuželky do sebe narážejí a padají.
function krok(koule: Telo, kuz: Telo[], dt: number) {
  koule.x += koule.vx * dt; koule.y += koule.vy * dt; let naraz = 0; for (const k of kuz) if (k.vx || k.vy) { k.x += k.vx * dt; k.y += k.vy * dt; const b = Math.exp(-3.4 * dt); k.vx *= b; k.vy *= b; if (Math.hypot(k.vx, k.vy) < 0.12) k.vx = k.vy = 0; }
  const srazka = (a: Telo, b: Telo, r: number, ma: number, mb: number, e: number) => { const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1e-3; if (l >= r) return; const nx = dx / l, ny = dy / l, v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny, p = r - l; b.x += nx * p; b.y += ny * p; if (v > 0) return; const j = -(1 + e) * v / (1 / ma + 1 / mb); a.vx -= j / ma * nx; a.vy -= j / ma * ny; b.vx += j / mb * nx; b.vy += j / mb * ny; if (!b.lezi && Math.hypot(b.vx, b.vy) > 0.5) { b.lezi = true; b.smer = Math.sign(b.vx) || 1; naraz++; } };
  for (const k of kuz) if (k.pad < 1) srazka(koule, k, RK + RB, 5, 1, 0.25); for (let i = 0; i < kuz.length; i++) for (let j = 0; j < kuz.length; j++) if (i !== j && (kuz[i].vx || kuz[i].vy) && kuz[i].pad < 1 && kuz[j].pad < 1) srazka(kuz[i], kuz[j], RB * 2.05, 1, 1, 0.55); return naraz;
}
const hod = (x: number, u: number) => ({ x, y: 0, vx: Math.sin(u) * 8.5, vy: Math.cos(u) * 8.5, lezi: false, pad: 0, smer: 0 }) as Telo;
export const kuzelky: Vyrob = (api) => {
  const d = api.data as { kol: number; prahy: number[]; konec: string; rada: string[]; vse: string[]; nic: string[]; kus: string }; let kuz = POSTAV(), koule: Telo | null = null, faze = 0, t = 0, x = 0, u = 0, kolo = 0, hodu = 0, body = 0, cas = 0, hl = '', doba = 0; const padlo = () => kuz.filter((k) => k.lezi).length; let pred = 0; api.rada(d.rada[0]);
  return {
    get faze() { return koule ? -1 : faze; }, get x() { return x; }, get u() { return u; },
    // Kolik by jich spadlo (pro automatickou zkoušku)
    odhad(px: number, pu: number) { const k = kuz.map((q) => ({ ...q })), b = hod(px, pu), p = k.filter((q) => q.lezi).length; for (let i = 0; i < 400; i++) krok(b, k, 0.005); return k.filter((q) => q.lezi).length - p; },
    dole() { if (koule || t < 0.15) return; api.hraj(() => tuk(0.8)); api.vibruj(12); if (!faze) { faze = 1; t = 0; api.rada(d.rada[1]); } else { koule = hod(x, u); pred = padlo(); cas = 0; faze = 0; api.rada(''); } },
    kresli(g, W, H, dt) {
      doba -= dt; if (!koule) { t += dt; if (!faze) x = Math.sin(t * 1.9) * (KX - 0.25); else u = Math.sin(t * 2.3) * 0.17; } else {
        for (let i = 0; i < 6; i++) if (krok(koule, kuz, dt / 6)) { api.hraj(bouch); api.vibruj(35); } for (const k of kuz) if (k.lezi) k.pad = Math.min(1, k.pad + dt * 2.6); if (Math.abs(koule.x) > KX && koule.y < D - 0.4) { koule.x = Math.sign(koule.x) * (KX + 0.12); koule.vx = 0; }
        if ((cas += dt) > 2.5) { const n = padlo() - pred, vse = padlo() === 9; body += n; hl = vse ? vyber(d.vse) : n ? d.kus.replace('{kolik}', String(n)) : vyber(d.nic); doba = 1.5; if (vse) { api.hraj(cink); if (!hodu) body += 2; } koule = null; t = 0; hodu++; if (vse || hodu > 1) { hodu = 0; kolo++; kuz = POSTAV(); } else for (const k of kuz) if (k.lezi) k.pad = 1; if (kolo >= d.kol) { api.konec(hvezdPodle(body, d.prahy), d.konec.replace('{kolik}', String(body)), undefined, body); return; } api.rada(d.rada[0]); }
      }
      api.stav(`kolo ${Math.min(kolo + 1, d.kol)}/${d.kol} · ${body} b.`);
      // Pohled od hráče do dálky: čím dál, tím menší
      const zv = (y: number) => 1 / (1 + Math.max(-0.4, y) * 0.17), dole = H - 26, nah = H * 0.2, Y = (y: number) => nah + (dole - nah) * (zv(y) - 0.24) / 0.76, M = Math.min(W * 0.34, H * 0.42), X = (q: number, y: number) => W / 2 + q * M * zv(y); const pole = (b: number[][], hex: string) => { g.beginPath(); b.forEach(([p, q], i) => (i ? g.lineTo(X(p, q), Y(q)) : g.moveTo(X(p, q), Y(q)))); g.closePath(); g.fillStyle = hex; g.fill(); };
      box(g, 0, 0, W, Y(D + 2.5) + 6, 0, '#5a3a26'); box(g, W / 2 - M * 0.62, 8, M * 1.24, Y(D + 2.5) - 6, 8, '#2b211c'); pole([[-3, -0.4], [3, -0.4], [3, D + 2.4], [-3, D + 2.4]], '#7a5236'); pole([[-KX - 0.3, -0.4], [KX + 0.3, -0.4], [KX + 0.3, D + 2.2], [-KX - 0.3, D + 2.2]], '#3d2a1e'); pole([[-KX, -0.4], [KX, -0.4], [KX, D + 2.2], [-KX, D + 2.2]], '#d9a866'); for (const o of [-0.7, -0.35, 0, 0.35, 0.7]) cara(g, [[X(o, -0.4), Y(-0.4)], [X(o, D + 2.2), Y(D + 2.2)]], 'rgba(120,75,35,.35)', 1.5);
      const veci: [number, () => void][] = kuz.filter((k) => k.pad < 1 || koule).map((k) => [k.y, () => { const s = M * zv(k.y), px = X(k.x, k.y), py = Y(k.y), v = s * 0.72, w = s * 0.17; if (k.pad >= 1 && cas > 1.6) return; g.save(); g.translate(px, py); g.fillStyle = 'rgba(40,20,10,.25)'; g.beginPath(); g.ellipse(0, 0, w * 1.3, w * 0.5, 0, 0, 7); g.fill(); g.rotate(k.smer * k.pad * 1.45); g.beginPath(); g.moveTo(-w * 0.6, 0); g.bezierCurveTo(-w * 1.5, -v * 0.35, -w * 0.45, -v * 0.6, -w * 0.5, -v * 0.74); g.bezierCurveTo(-w * 0.75, -v * 1.04, w * 0.75, -v * 1.04, w * 0.5, -v * 0.74); g.bezierCurveTo(w * 0.45, -v * 0.6, w * 1.5, -v * 0.35, w * 0.6, 0); g.closePath(); g.fillStyle = '#fffaf0'; g.fill(); g.strokeStyle = INK; g.lineWidth = 2; g.stroke(); g.fillStyle = '#c8402f'; g.fillRect(-w * 0.52, -v * 0.7, w * 1.04, v * 0.08); g.restore(); }]);
      if (koule) { const b = koule; veci.push([b.y, () => { const s = M * zv(b.y), q = RK * s; kruh(g, X(b.x, b.y), Y(b.y) - q * 0.9, q, '#4a3a6a', INK, 2.5); kruh(g, X(b.x, b.y) - q * 0.3, Y(b.y) - q * 1.25, q * 0.25, '#8a78b5'); }]); } veci.sort((a, b) => b[0] - a[0]).forEach((v) => v[1]());
      if (!koule) { const px = X(x, 0), q = RK * M; if (faze) { const a = [X(x + Math.sin(u) * 1.1, 1.1), Y(1.1)], b = [X(x + Math.sin(u) * 4, 4), Y(4)]; cara(g, [a, b], '#c8402f', 7); kruh(g, b[0], b[1], 9, '#c8402f'); } kruh(g, px, Y(0) - q * 0.9, q, '#4a3a6a', INK, 3); kruh(g, px - q * 0.3, Y(0) - q * 1.25, q * 0.25, '#8a78b5'); }
      if (doba > 0) { g.globalAlpha = mez(doba * 2, 0, 1); box(g, W / 2 - 130, H * 0.42, 260, 48, 14, '#fffaf0', INK, 2); psat(g, hl, W / 2, H * 0.42 + 25, 22, ZELENA, 'center', 244); g.globalAlpha = 1; }
    },
  } as ReturnType<Vyrob>;
};

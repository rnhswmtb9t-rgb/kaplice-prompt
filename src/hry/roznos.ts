// Roznášení novin na kole: domky jedou kolem a hráč hází noviny na rohožky. Kdo má na dveřích NE, nechce nic.
import { cink, svist, tuk } from '../zvuky';
import { box, cara, CERVENA, hvezdPodle, INK, kruh, mez, PAPIR, psat, vyber, ZELENA, ZLUTA, type G } from './kresba';
import type { Vyrob } from './panel';

interface Dum { x: number; w: number; v: number; stena: string; strecha: string; chce: boolean; dostal: boolean; pes: boolean; hotovo: boolean }
interface Noviny { x0: number; t: number; cil: number; lezi: boolean; stari: number }
interface Data { domu: number; prahy: number[]; konec: string; rada: string; dobre: string[]; presne: string[]; vedle: string[]; nechce: string; minul: string; vec?: 'pizza' }
const LET = 0.55;       // jak dlouho noviny letí
const STENY = ['#f3dcae', '#e9b9a0', '#cfe0c5', '#c5d5e6', '#f1e6d2', '#e3c5d5'], STRECHY = ['#b5523a', '#8f4334', '#6f5a52'];

const kresliDum = (g: G, d: Dum, x: number, y: number, M: number, t: number) => {
  const w = d.w * M, v = d.v * M; box(g, x - w / 2, y - v, w, v, 2, d.stena, INK, 2.5); g.beginPath(); g.moveTo(x - w / 2 - M * 0.12, y - v); g.lineTo(x, y - v - M * 0.62); g.lineTo(x + w / 2 + M * 0.12, y - v); g.closePath(); g.fillStyle = d.strecha; g.fill(); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke();
  for (const s of [-1, 1]) { const ox = x + s * w * 0.32, oy = y - v * 0.62; box(g, ox - M * 0.17, oy - M * 0.2, M * 0.34, M * 0.4, 3, '#bfe0f0', INK, 2.5); cara(g, [[ox, oy - M * 0.2], [ox, oy + M * 0.2]], INK, 2); }
  box(g, x - M * 0.21, y - M * 0.82, M * 0.42, M * 0.82, 3, d.chce ? '#7a4a2c' : '#5a6068', INK, 2.5); kruh(g, x + M * 0.13, y - M * 0.38, 3, ZLUTA, INK, 1.5);
  if (!d.chce) { box(g, x - M * 0.16, y - M * 0.7, M * 0.32, M * 0.2, 3, PAPIR, CERVENA, 2.5); psat(g, 'NE', x, y - M * 0.595, M * 0.17, CERVENA); }
  else { g.save(); g.translate(x, y + M * 0.2); g.beginPath(); g.moveTo(-M * 0.34, -M * 0.13); g.lineTo(M * 0.34, -M * 0.13); g.lineTo(M * 0.42, M * 0.1); g.lineTo(-M * 0.42, M * 0.1); g.closePath(); g.fillStyle = d.dostal ? '#8fc98a' : '#d9a24a'; g.fill(); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke(); g.restore(); }
  if (d.pes) { const px = x + w * 0.42, py = y + M * 0.12, hop = Math.abs(Math.sin(t * 6)) * M * 0.05; g.save(); g.translate(px, py - hop); box(g, -M * 0.18, -M * 0.24, M * 0.32, M * 0.17, 6, '#a5683a', INK, 2); kruh(g, -M * 0.2, -M * 0.29, M * 0.1, '#a5683a', INK, 2); for (const s of [-0.13, 0.08]) cara(g, [[M * s, -M * 0.08], [M * s, hop]], INK, 4); cara(g, [[M * 0.14, -M * 0.2], [M * 0.24, -M * (0.32 + 0.05 * Math.sin(t * 18))]], INK, 4); g.restore(); }
};
const kresliNoviny = (g: G, x: number, y: number, M: number, u: number, lezi: boolean) => { g.save(); g.translate(x, y); g.rotate(u); if (lezi) g.scale(1, 0.55); box(g, -M * 0.17, -M * 0.09, M * 0.34, M * 0.18, 4, PAPIR, INK, 2.2); g.fillStyle = '#8a8f96'; g.fillRect(-M * 0.11, -M * 0.045, M * 0.22, 2); g.fillRect(-M * 0.11, M * 0.01, M * 0.15, 2); box(g, -M * 0.02, -M * 0.09, M * 0.05, M * 0.18, 1, CERVENA); g.restore(); };
// Rozvoz pizzy používá stejnou hru, jen místo novin letí krabice.
const kresliPizzu = (g: G, x: number, y: number, M: number, u: number, lezi: boolean) => { g.save(); g.translate(x, y); g.rotate(lezi ? 0 : Math.sin(u) * 0.4); box(g, -M * 0.24, -M * 0.06, M * 0.48, M * 0.12, 3, '#e8d3a8', INK, 2.2); g.fillStyle = '#c8402f'; g.fillRect(-M * 0.12, -M * 0.025, M * 0.24, M * 0.05); g.restore(); };
const kresliKolo = (g: G, x: number, y: number, M: number, t: number, hod: number) => {
  const r = M * 0.3; for (const s of [-1, 1]) { kruh(g, x + s * M * 0.45, y - r, r, '', INK, 5); for (let i = 0; i < 3; i++) { const a = t * 7 + i * 1.05; cara(g, [[x + s * M * 0.45 - Math.cos(a) * r, y - r - Math.sin(a) * r], [x + s * M * 0.45 + Math.cos(a) * r, y - r + Math.sin(a) * r]], '#9aa0a8', 1.5); } }
  cara(g, [[x - M * 0.45, y - r], [x - M * 0.14, y - M * 0.76], [x + M * 0.32, y - M * 0.76], [x, y - r], [x - M * 0.45, y - r]], CERVENA, 5); cara(g, [[x + M * 0.45, y - r], [x + M * 0.3, y - M * 0.95], [x + M * 0.18, y - M * 0.98]], INK, 4); cara(g, [[x, y - r], [x - M * 0.16, y - M * 0.86]], CERVENA, 5);
  const sl = Math.sin(t * 7) * M * 0.12; cara(g, [[x - M * 0.14, y - M * 0.92], [x + M * 0.12, y - M * 0.62 - sl * 0.3], [x + sl * 0.5, y - r + Math.cos(t * 7) * M * 0.1]], '#33506f', 9); cara(g, [[x - M * 0.14, y - M * 0.94], [x - M * 0.02, y - M * 1.4]], '#2f8a5a', 15); kruh(g, x + M * 0.03, y - M * 1.62, M * 0.16, '#f0c8a0', INK, 2.5); g.beginPath(); g.arc(x + M * 0.03, y - M * 1.65, M * 0.17, Math.PI, 0); g.closePath(); g.fillStyle = ZLUTA; g.fill(); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke(); cara(g, [[x + M * 0.18, y - M * 1.65], [x + M * 0.31, y - M * 1.63]], INK, 5);
  const ruka = hod > 0 ? [[x, y - M * 1.32], [x + M * 0.2, y - M * 1.6], [x + M * 0.32, y - M * 1.85]] : [[x, y - M * 1.3], [x + M * 0.12, y - M * 1.08], [x + M * 0.24, y - M * 0.99]]; cara(g, ruka, '#2f8a5a', 8); box(g, x - M * 0.42, y - M * 1.12, M * 0.28, M * 0.34, 4, '#d9a24a', INK, 2.5);
};

export const roznos: Vyrob = (api) => {
  const d = api.data as Data, domy: Dum[] = [], hazene: Noviny[] = []; let x = 0, nechtel = 1;
  for (let i = 0; i < d.domu; i++) { const w = 1.35 + Math.random() * 0.5, ne = nechtel > 1 && Math.random() < 0.38; nechtel = ne ? 0 : nechtel + 1; x += w / 2 + 0.35 + Math.random() * 0.7; domy.push({ x, w, v: 1.15 + Math.random() * 0.35, stena: vyber(STENY), strecha: vyber(STRECHY), chce: !ne, dostal: false, pes: Math.random() < 0.22, hotovo: false }); x += w / 2; }
  const chtelo = domy.filter((q) => q.chce).length; let ujeto = -2.4, body = 0, t = 0, hod = 0, hlaska = '', hl = 0, zle = false, KAM = 1.7; api.rada(d.rada);
  const rekni = (s: string, q: boolean) => { hlaska = s; hl = 0.9; zle = q; }, rychlost = () => 1.45 + Math.min(1.1, t * 0.026);
  return {
    get ted() { return hod <= 0 && domy.some((q) => q.chce && !q.dostal && Math.abs(q.x - ujeto - rychlost() * LET - KAM) < 0.09); },
    dole() { if (hod > 0) return; hod = 0.32; hazene.push({ x0: 0, t: 0, cil: ujeto + rychlost() * LET + KAM, lezi: false, stari: 0 }); api.hraj(svist); },
    kresli(g, W, H, dt) {
      const M = mez(Math.min(H / 3.6, W / 3.4), 54, 130), jx = Math.max(M * 0.95, W * 0.2), y = H * 0.62, sx = (q: number) => jx + (q - ujeto) * M; KAM = Math.min(2.1, (W - jx) / M * 0.5); t += dt; hod -= dt; hl -= dt; ujeto += rychlost() * dt;
      for (const n of hazene) {
        if (n.lezi) { n.stari += dt; continue; } n.t += dt; if (n.t < LET) continue; n.lezi = true; const q = domy.reduce((a, b) => (Math.abs(b.x - n.cil) < Math.abs(a.x - n.cil) ? b : a)), o = Math.abs(q.x - n.cil);
        if (o < 0.42 && !q.chce) { body = Math.max(0, body - 1); rekni(d.nechce, true); api.hraj(() => tuk(0.9)); api.vibruj(50); } else if (o < 0.42 && !q.dostal) { q.dostal = true; body++; rekni(vyber(o < 0.12 ? d.presne : d.dobre), false); api.hraj(cink); api.vibruj(15); } else { rekni(vyber(d.vedle), true); api.hraj(() => tuk(0.6)); }
      }
      for (const q of domy) if (!q.hotovo && q.x < ujeto - 0.4) { q.hotovo = true; if (q.chce && !q.dostal) rekni(d.minul, true); }
      api.stav(`${body} z ${chtelo}`); if (ujeto > x + 1.2) { api.konec(hvezdPodle(body / chtelo, d.prahy), d.konec.replace('{kolik}', String(body)).replace('{z}', String(chtelo)), undefined, body); return; }
      g.fillStyle = '#c9e6f2'; g.fillRect(0, 0, W, y); g.fillStyle = '#a9cf8f'; for (let i = -1; i < 7; i++) { const kx = ((i * 1.7 - ujeto * 0.25) % 8.5 + 8.5) % 8.5 * M - M; g.beginPath(); g.ellipse(kx, y - M * 0.6, M * 1.3, M * 1.05, 0, 0, 7); g.fill(); }
      g.fillStyle = '#d9d0bd'; g.fillRect(0, y - 1, W, M * 0.42); g.fillStyle = '#9aa0a5'; g.fillRect(0, y + M * 0.42, W, 7); g.fillStyle = '#6f747b'; g.fillRect(0, y + M * 0.42 + 7, W, H); g.fillStyle = PAPIR; for (let i = -1; i < W / M + 2; i++) g.fillRect((i - ((ujeto * 1) % 1)) * M, H - 16, M * 0.5, 5);
      for (const q of domy) if (Math.abs(sx(q.x) - W / 2) < W / 2 + M * 1.2) kresliDum(g, q, sx(q.x), y, M, t);
      const zx = jx + KAM * M; g.globalAlpha = 0.65 + 0.35 * Math.sin(t * 6); g.setLineDash([7, 5]); kruh(g, zx, y + M * 0.19, M * 0.17, '', CERVENA, 3.5); g.setLineDash([]); g.globalAlpha = 1; cara(g, [[zx, y + M * 0.07], [zx, y + M * 0.31]], CERVENA, 3); cara(g, [[zx - M * 0.12, y + M * 0.19], [zx + M * 0.12, y + M * 0.19]], CERVENA, 3);
      for (const n of hazene) { const p = Math.min(1, n.t / LET), a = jx + M * 0.3, b = sx(n.cil), by = H - M * 0.35 - M * 1.85, X = n.lezi ? b : a + (b - a) * p; if (X < -M) continue; (d.vec === 'pizza' ? kresliPizzu : kresliNoviny)(g, X, n.lezi ? y + M * 0.17 : by + (y + M * 0.17 - by) * p * p - Math.sin(p * Math.PI) * M * 0.35, M, n.lezi ? 0.15 : p * 11, n.lezi); }
      kresliKolo(g, jx, H - M * 0.1, M, t, hod);
      if (hl > 0) { g.globalAlpha = mez(hl * 3, 0, 1); g.font = '800 20px system-ui'; const w = Math.min(W - 16, g.measureText(hlaska).width + 34); box(g, W / 2 - w / 2, 6, w, 34, 12, PAPIR, zle ? CERVENA : ZELENA, 3); psat(g, hlaska, W / 2, 24, 20, zle ? '#a8342c' : '#2c6a35', 'center', w - 20); g.globalAlpha = 1; }
    },
  } as ReturnType<Vyrob>;
};

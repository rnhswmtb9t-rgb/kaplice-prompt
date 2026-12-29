// Zalévání: šest květináčů vysychá a hráč drží prst na tom, který má žízeň. V zeleném pásmu kytka roste, moc vody jí nesvědčí.
import { cink, tuk } from '../zvuky';
import { box, CERVENA, hvezdPodle, INK, kruh, mez, PAPIR, psat, vyber, ZELENA, ZLUTA, type G } from './kresba';
import type { Vyrob } from './panel';

interface Kvetinac { voda: number; rust: number; sucho: number; barva: string; tvar: number; kvete: number; zle: number }
interface Data { cas: number; prahy: number[]; konec: string; rada: string; vykvetla: string[]; zvadla: string; barvy: string[] }
const OD = 0.42, DO = 0.8;       // pásmo, ve kterém kytka roste

// Kytka stojí na nule, výška 1 je plně vyrostlá. svesena 0–1 = jak moc visí hlava.
const kresliKytku = (g: G, k: Kvetinac, v: number, svesena: number, t: number) => {
  const h = v * (0.22 + 0.78 * k.rust), a = Math.sin(t * 1.6 + k.tvar) * 0.05 + svesena * 0.9, zelen = svesena > 0.4 ? '#a59a45' : '#4f9a4a', x = Math.sin(a) * h * 0.75, y = -Math.cos(a * 0.75) * h;
  g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(0, y * 0.75, x, y); g.strokeStyle = INK; g.lineWidth = v * 0.075; g.stroke(); g.strokeStyle = zelen; g.lineWidth = v * 0.045; g.stroke();
  for (const [s, p] of [[-1, 0.3], [1, 0.48]]) { g.save(); g.translate(x * p * p, y * p * (1.25 - p * 0.25)); g.rotate(s * (0.5 + svesena * 0.6)); g.beginPath(); g.ellipse(s * v * 0.12, 0, v * 0.13, v * 0.055, 0, 0, 7); g.fillStyle = zelen; g.fill(); g.strokeStyle = INK; g.lineWidth = 2; g.stroke(); g.restore(); }
  const r = v * (0.05 + 0.13 * mez((k.rust - 0.45) / 0.55, 0, 1)); g.save(); g.translate(x, y); g.rotate(a * 1.3);
  if (k.rust < 0.55) { g.beginPath(); g.ellipse(0, 0, r * 0.8, r * 1.2, 0, 0, 7); g.fillStyle = zelen; g.fill(); g.strokeStyle = INK; g.lineWidth = 2; g.stroke(); }
  else if (k.tvar === 1) { g.beginPath(); g.moveTo(-r, -r); g.quadraticCurveTo(-r * 0.5, -r * 0.3, 0, -r * 1.3); g.quadraticCurveTo(r * 0.5, -r * 0.3, r, -r); g.quadraticCurveTo(r * 1.2, r, 0, r); g.quadraticCurveTo(-r * 1.2, r, -r, -r); g.fillStyle = k.barva; g.fill(); g.strokeStyle = INK; g.lineWidth = 2; g.stroke(); }
  else { const n = k.tvar ? 6 : 9; for (let i = 0; i < n; i++) { const b = i / n * Math.PI * 2; kruh(g, Math.cos(b) * r * 0.8, Math.sin(b) * r * 0.8, r * (k.tvar ? 0.52 : 0.4), k.barva, INK, 1.6); } kruh(g, 0, 0, r * 0.5, ZLUTA, INK, 1.6); }
  g.restore();
};

export const zalevani: Vyrob = (api) => {
  const d = api.data as Data, novy = (rust = 0.08): Kvetinac => ({ voda: 0.45 + Math.random() * 0.4, rust, sucho: 0.045 + Math.random() * 0.05, barva: vyber(d.barvy), tvar: Math.floor(Math.random() * 3), kvete: 0, zle: 0 });
  const K = Array.from({ length: 6 }, () => novy(0.08 + Math.random() * 0.35)); let cas = d.cas, kvetu = 0, drzi = -1, px = 0, py = 0, t = 0, hlaska = '', hl = 0, W0 = 300, H0 = 300, kap = 0; api.rada(d.rada);
  const rozlozeni = () => { const sl = W0 > H0 * 1.25 ? 6 : 3, r = 6 / sl, w = W0 / sl, h = (H0 - 8) / r; return { sl, w, h }; }, misto = (i: number) => { const { sl, w, h } = rozlozeni(); return { x: (i % sl + 0.5) * w, y: 4 + (Math.floor(i / sl) + 1) * h - 14, w, h }; };
  const najdi = (x: number, y: number) => { const { sl, w, h } = rozlozeni(), a = Math.floor(x / w), b = Math.floor((y - 4) / h); return a >= 0 && a < sl && b >= 0 && b < 6 / sl ? b * sl + a : -1; };
  return {
    get ziznivy() { let n = -1; K.forEach((k, i) => { if (!k.kvete && !k.zle && k.voda < 0.62 && (n < 0 || k.voda < K[n].voda)) n = i; }); if (n < 0) return null; const m = misto(n); return { x: m.x, y: m.y - m.h * 0.3 }; },
    dole(x: number, y: number) { drzi = najdi(x, y); px = x; py = y; }, tah(x: number, y: number) { if (drzi >= 0) { drzi = najdi(x, y); px = x; py = y; } }, nahoru() { drzi = -1; },
    kresli(g, W, H, dt) {
      W0 = W; H0 = H; t += dt; cas -= dt; hl -= dt; const tempo = 1 + (d.cas - Math.max(0, cas)) / d.cas * 0.7;
      K.forEach((k, i) => {
        if (k.kvete) { k.kvete += dt; if (k.kvete > 0.9) K[i] = novy(); return; } if (k.zle) { k.zle += dt; if (k.zle > 0.9) K[i] = novy(); return; }
        k.voda -= k.sucho * tempo * dt; if (drzi === i) { k.voda += 0.42 * dt; kap -= dt; if (kap <= 0) { kap = 0.22; api.hraj(() => tuk(0.12)); } }
        if (k.voda > OD && k.voda < DO) k.rust += 0.1 * dt;
        if (k.rust >= 1) { k.rust = 1; k.kvete = 0.001; kvetu++; hlaska = vyber(d.vykvetla); hl = 1; api.hraj(cink); api.vibruj(15); } else if (k.voda <= 0 || k.voda > 1.06) { k.zle = 0.001; hlaska = d.zvadla; hl = 1; api.vibruj(50); }
      });
      api.stav(`${kvetu} · ${Math.ceil(Math.max(0, cas))} s`); if (cas <= 0) { api.konec(hvezdPodle(kvetu, d.prahy), d.konec.replace('{kolik}', String(kvetu)), undefined, kvetu); return; }
      const { sl, h } = rozlozeni(); for (let r = 0; r < 6 / sl; r++) box(g, 4, 4 + (r + 1) * h - 16, W - 8, 12, 4, '#b98a55', INK, 2);
      K.forEach((k, i) => {
        const m = misto(i), v = Math.min(m.h * 0.62, m.w * 1.1), s = v * 0.36, konec = k.kvete || k.zle, x = m.x - m.w * 0.08; g.save(); g.globalAlpha = konec ? mez((0.9 - konec) * 4, 0, 1) : 1; g.translate(x, m.y);
        g.save(); g.translate(0, -s * 0.86); kresliKytku(g, k, v * 0.98, k.zle ? 1 : mez((0.3 - k.voda) * 3, 0, 1), t); g.restore();
        g.beginPath(); g.moveTo(-s * 0.4, 0); g.lineTo(-s * 0.55, -s * 0.8); g.lineTo(s * 0.55, -s * 0.8); g.lineTo(s * 0.4, 0); g.closePath(); g.fillStyle = '#c8693f'; g.fill(); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke(); box(g, -s * 0.62, -s * 0.98, s * 1.24, s * 0.26, 4, '#d87d50', INK, 2.5); g.restore();
        const bx = m.x + m.w * 0.36, bh = m.h * 0.62, by = m.y - bh - 4, vv = mez(k.voda, 0, 1); box(g, bx - 7, by, 14, bh, 7, PAPIR, INK, 2.5); g.save(); g.beginPath(); g.roundRect(bx - 5.5, by + 1.5, 11, bh - 3, 5.5); g.clip(); g.fillStyle = '#bfe3b5'; g.fillRect(bx - 7, by + bh * (1 - DO), 14, bh * (DO - OD)); g.fillStyle = k.voda < 0.2 || k.voda > 0.93 ? CERVENA : '#3f8fd0'; g.globalAlpha = 0.85; g.fillRect(bx - 7, by + bh * (1 - vv), 14, bh * vv); g.restore(); g.fillStyle = ZELENA; for (const q of [OD, DO]) g.fillRect(bx - 11, by + bh * (1 - q) - 1.5, 22, 3);
        if (k.voda < 0.2 && !konec && Math.sin(t * 10) > 0) psat(g, '!', bx, by - 14, 24, CERVENA);
      });
      if (drzi >= 0) {      // konev nad prstem a proud vody
        const m = misto(drzi), kx = mez(px + 30, 40, W - 34), ky = mez(py - 60, 34, m.y - m.h * 0.42); g.save(); g.translate(kx, ky); g.rotate(-0.42); g.beginPath(); g.moveTo(-20, -4); g.lineTo(-46, -14); g.strokeStyle = INK; g.lineWidth = 11; g.stroke(); g.strokeStyle = '#5fa8a0'; g.lineWidth = 6; g.stroke(); g.beginPath(); g.arc(18, -4, 14, -1.2, 1.4); g.strokeStyle = INK; g.lineWidth = 8; g.stroke(); g.strokeStyle = '#5fa8a0'; g.lineWidth = 4; g.stroke(); box(g, -22, -18, 40, 32, 7, '#5fa8a0', INK, 2.5); g.restore();
        g.fillStyle = '#5aa5e0'; for (let j = 0; j < 9; j++) { const p = (t * 1.9 + j / 9) % 1, x0 = kx - 46, y0 = ky + 8; g.beginPath(); g.ellipse(x0 + (m.x - m.w * 0.08 - x0) * p + (j % 3 - 1) * 5, y0 + (m.y - m.h * 0.2 - y0) * p, 2.6, 4.6, 0, 0, 7); g.fill(); }
      }
      if (hl > 0) { g.globalAlpha = mez(hl * 2.5, 0, 1); g.font = '800 20px system-ui'; const w = Math.min(W - 16, g.measureText(hlaska).width + 34), zle = hlaska === d.zvadla; box(g, W / 2 - w / 2, 6, w, 34, 12, PAPIR, zle ? CERVENA : ZELENA, 3); psat(g, hlaska, W / 2, 24, 20, zle ? '#a8342c' : '#2c6a35', 'center', w - 20); g.globalAlpha = 1; }
    },
  } as ReturnType<Vyrob>;
};

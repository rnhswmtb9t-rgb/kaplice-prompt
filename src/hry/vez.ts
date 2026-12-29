// Skládání burgeru: vrstva jezdí sem a tam, klepnutím spadne. Když sedne moc na kraj, věž se zřítí.
import { cink, tuk } from '../zvuky';
import { box, hvezdPodle, INK, mez, PAPIR, psat, vyber, ZELENA } from './kresba';
import type { Vyrob } from './panel';

const VRSTVY: Record<string, [number, string, string]> = { spodek: [0.34, '#d9924a', '#b9733a'], maso: [0.3, '#7a4426', '#5a2f1a'], syr: [0.1, '#f5b93a', '#d9982a'], salat: [0.14, '#7fbf4a', '#5a9a35'], rajce: [0.15, '#d8432f', '#a82f22'], cibule: [0.12, '#ead9ea', '#b98fbd'], okurka: [0.12, '#8aa844', '#64802f'], vajicko: [0.13, '#fffaf0', '#e0d8c4'], vrsek: [0.5, '#e09a4e', '#b9733a'],
  paleta: [0.2, '#c08f55', '#8a6236'], balik: [0.36, '#c99a62', '#e8d9b0'], balikMaly: [0.26, '#b9854a', '#e8d9b0'], balikBarevny: [0.32, '#5a9cc4', '#fffaf0'], obalka: [0.1, '#f5e6bf', '#c8402f'], prepravkaM: [0.34, '#3f7fb5', '#5f8a4a'], prepravkaC: [0.34, '#c8503f', '#8a5a2c'], prepravkaZ: [0.34, '#4f9a5a', '#d98a3a'] };
// Šířky vrstev; co tu není, má 1,6 (maso) nebo 1,5 (delší jména).
const SIRKY: Record<string, number> = { salat: 1.78, syr: 1.72, maso: 1.62, spodek: 1.6, paleta: 1.9, balik: 1.5, balikMaly: 1.3, balikBarevny: 1.42, obalka: 1.15, prepravkaM: 1.6, prepravkaC: 1.6, prepravkaZ: 1.6 };
export const vez: Vyrob = (api) => {
  const d = api.data as { vrstvy: string[]; prahy: number[]; konec: string; spadlo: string; rada: string; presne: string[]; dobre: string[]; spodek?: string }, SPOD = d.spodek ?? 'spodek', polozene: { v: string; x: number; y: number }[] = [{ v: SPOD, x: 0, y: 0 }]; let t = 0, pad: { v: string; x: number; y: number; vy: number } | null = null, hlaska = '', hl = 0, zem = VRSTVY[SPOD][0], spad = 0, posun = 0, hotovo = 0, chvej = 0; api.rada(d.rada);
  const kolik = () => polozene.length - 1, dalsi = () => d.vrstvy[kolik()], rych = () => 1.25 + kolik() * 0.13, x = () => Math.sin(t * rych()) * 1.55, vrch = () => polozene.at(-1)!;
  return {
    get kde() { return x() - vrch().x; }, get ceka() { return !pad && !spad && !hotovo; },
    dole() { if (pad || spad || hotovo || t < 0.25) return; pad = { v: dalsi(), x: x(), y: zem + 1.5, vy: 0 }; api.vibruj(10); },
    kresli(g, W, H, dt) {
      if (!pad && !spad && !hotovo) t += dt; hl -= dt; chvej = Math.max(0, chvej - dt * 3); api.stav(`${kolik()}/${d.vrstvy.length}`);
      if (pad) { pad.vy += 16 * dt; pad.y -= pad.vy * dt; if (!spad && pad.y <= zem) { const e = Math.abs(pad.x - vrch().x), sum = Math.abs(pad.x); if (e > 0.62 || sum > 1.05) { spad = 1.3; pad.vy = 1; api.hraj(() => tuk(1)); api.vibruj(60); hlaska = d.spadlo; hl = 2; } else { if (e < 0.09) pad.x = vrch().x; polozene.push({ v: pad.v, x: pad.x, y: zem }); zem += VRSTVY[pad.v][0]; pad = null; chvej = 1; hlaska = vyber(e < 0.09 ? d.presne : d.dobre); hl = 0.9; api.hraj(e < 0.09 ? cink : () => tuk(1)); api.vibruj(20); if (kolik() >= d.vrstvy.length) hotovo = 1.4; } } }
      if ((spad && (spad -= dt) <= 0) || (hotovo && (hotovo -= dt) <= 0)) { api.konec(hvezdPodle(kolik(), d.prahy), d.konec.replace('{kolik}', String(kolik())).replace('{z}', String(d.vrstvy.length)), undefined, kolik()); return; }
      const M = Math.min(W / 4.6, H / 4.4, 130), cy = H - 46; posun += (Math.max(0, zem - 1.55) - posun) * Math.min(1, dt * 4); const Y = (y: number) => cy - (y - posun) * M, X = (q: number) => W / 2 + q * M;
      box(g, X(-1.5), Y(0), 3 * M, 20, 8, '#b98a55', INK, 3); box(g, X(-1), Y(0) - 7, 2 * M, 9, 4, PAPIR, INK, 2);
      const kus = (v: string, qx: number, qy: number, nahnuto = 0) => {
        const [h, b1, b2] = VRSTVY[v], w = SIRKY[v] ?? (v.length > 5 ? 1.5 : 1.6), px = X(qx), py = Y(qy + h), pw = w * M, ph = h * M; g.save(); g.translate(px, py + ph / 2); g.rotate(nahnuto);
        if (v === 'vrsek') { g.beginPath(); g.moveTo(-pw / 2, ph / 2); g.bezierCurveTo(-pw / 2, -ph * 0.75, pw / 2, -ph * 0.75, pw / 2, ph / 2); g.closePath(); g.fillStyle = b1; g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); for (let i = 0; i < 11; i++) { g.beginPath(); g.ellipse(((i * 7) % 11 - 5) * pw * 0.062, -ph * (0.06 + ((i * 5) % 4) * 0.075), 4, 2.2, i, 0, 7); g.fillStyle = '#fff3d6'; g.fill(); } }
        else if (v === 'salat') { g.beginPath(); g.moveTo(-pw / 2, -ph / 2); for (let i = 0; i <= 14; i++) g.lineTo(-pw / 2 + pw * (1 - i / 14), i % 2 ? ph * 0.75 : ph * 0.2); g.closePath(); g.fillStyle = b1; g.fill(); g.strokeStyle = b2; g.lineWidth = 2.5; g.stroke(); }
        else if (v === 'syr') { g.beginPath(); g.moveTo(-pw / 2, -ph / 2); g.lineTo(pw / 2, -ph / 2); g.lineTo(pw / 2, ph / 2); g.lineTo(pw * 0.3, ph * 1.9); g.lineTo(pw * 0.1, ph / 2); g.lineTo(-pw * 0.22, ph / 2); g.lineTo(-pw * 0.36, ph * 1.5); g.lineTo(-pw / 2, ph / 2); g.closePath(); g.fillStyle = b1; g.fill(); g.strokeStyle = b2; g.lineWidth = 2; g.stroke(); }
        else if (v === 'vajicko') { box(g, -pw / 2, -ph / 2, pw, ph, ph / 2, b1, b2, 2); g.beginPath(); g.ellipse(0, -ph * 0.42, pw * 0.17, ph * 0.62, 0, 0, 7); g.fillStyle = '#f5b22e'; g.fill(); }
        else if (v.startsWith('prepravka')) { for (let q = -2; q <= 2; q++) box(g, q * pw * 0.17 - pw * 0.035, -ph * 0.72, pw * 0.07, ph * 0.5, 3, b2, INK, 1.8); box(g, -pw / 2, -ph * 0.38, pw, ph * 0.88, 5, b1, INK, 2.5); box(g, -pw * 0.15, -ph * 0.2, pw * 0.3, ph * 0.2, 5, INK); box(g, -pw * 0.26, ph * 0.12, pw * 0.52, ph * 0.22, 3, '#fffaf0', INK, 1.5); }
        else if (v === 'paleta') { for (const q of [-0.44, 0, 0.44]) box(g, q * pw - pw * 0.05, -ph / 2, pw * 0.1, ph, 2, b2, INK, 2); box(g, -pw / 2, -ph / 2, pw, ph * 0.36, 2, b1, INK, 2); }
        else if (v.startsWith('balik') || v === 'obalka') { box(g, -pw / 2, -ph / 2, pw, ph, 4, b1, INK, 2.5); if (v === 'obalka') box(g, pw * 0.28, -ph * 0.3, pw * 0.12, ph * 0.6, 1, b2); else { box(g, -pw * 0.06, -ph / 2 + 1.5, pw * 0.12, ph - 3, 0, b2); box(g, pw * 0.2, -ph * 0.1, pw * 0.2, ph * 0.38, 2, PAPIR, INK, 1.2); psat(g, '↑', -pw * 0.3, 0, ph * 0.5, INK); } }
        else { box(g, -pw / 2, -ph / 2, pw, ph, Math.min(ph / 2, 16), b1, INK, 2.5); if (v !== 'spodek' && v !== 'maso') for (const s of [-0.25, 0.25]) box(g, s * pw - pw * 0.16, -ph * 0.22, pw * 0.32, ph * 0.4, 3, b2); if (v === 'maso') for (let i = 0; i < 9; i++) box(g, ((i * 4) % 9 - 4) * pw * 0.1, ((i % 3) - 1) * ph * 0.22, 6, 3, 1.5, b2); } g.restore();
      };
      polozene.forEach((p, i) => kus(p.v, p.x + (chvej ? Math.sin(chvej * 18) * 0.012 * i * chvej : 0), p.y)); if (pad) kus(pad.v, pad.x + (spad ? Math.sign(pad.x - vrch().x) * (1.3 - spad) * 0.6 : 0), pad.y, spad ? Math.sign(pad.x - vrch().x) * (1.3 - spad) * 2 : 0); else if (!hotovo) { const px = X(x()); g.setLineDash([5, 7]); g.beginPath(); g.moveTo(px, Y(zem + 1.4)); g.lineTo(px, Y(zem)); g.strokeStyle = 'rgba(43,42,51,.35)'; g.lineWidth = 2; g.stroke(); g.setLineDash([]); kus(dalsi(), x(), zem + 1.5); }
      if (hl > 0) { g.globalAlpha = mez(hl * 2.5, 0, 1); psat(g, hlaska, W / 2, 26, 24, spad ? '#a8342c' : ZELENA, 'center', W - 24); g.globalAlpha = 1; }
    },
  } as ReturnType<Vyrob>;
};

// Jak vypadají šipky na obrazovce: zeď s terčem (nakreslí se jednou předem), samotná šipka a měřák síly.
import { POLE, TERC, ZELENA, type Bod } from './sipky-pravidla';

export interface Pohled { s: number; cx: number; cy: number; lupa: number }      // s = kolik bodů obrazovky má milimetr, cx a cy = střed terče
const nah = (i: number) => Math.abs(Math.sin(i * 127.1 + 3.7) * 43758.5) % 1;

export function kresliZed(W: number, H: number, r: number, p: Pohled) {
  const z = document.createElement('canvas'), q = r * 1.15; z.width = Math.round(W * q); z.height = Math.round(H * q); const c = z.getContext('2d')!, { s, cx, cy } = p; c.scale(z.width / W, z.height / H);
  // Prkna: každé trochu jiné, s léty a suky
  const w = 64; for (let i = 0, x = (cx % w) - w; x < W; x += w, i++) { c.fillStyle = ['#7a5031', '#6f472b', '#835838', '#74492c'][Math.floor(nah(i) * 4)]; c.fillRect(x, 0, w, H); c.strokeStyle = 'rgba(50,28,14,.28)'; c.lineWidth = 1.2; for (let k = 0; k < 3; k++) { const a = x + 12 + k * 18 + nah(i * 5 + k) * 8; c.beginPath(); c.moveTo(a, 0); c.bezierCurveTo(a + 8, H * 0.3, a - 8, H * 0.6, a + 3, H); c.stroke(); } if (nah(i + 60) > 0.35) { const y = nah(i + 90) * H; for (const [R, hex] of [[8, 'rgba(60,34,18,.5)'], [4, '#4a2b18']] as const) { c.fillStyle = hex; c.beginPath(); c.ellipse(x + 30, y, R * 0.7, R, 0, 0, 7); c.fill(); } } c.fillStyle = '#3f2616'; c.fillRect(x, 0, 2.5, H); }
  // Dírky po šipkách kolem terče: tady už házel leckdo
  c.fillStyle = '#2c190e'; for (let i = 0; i < 70; i++) { const u = nah(i) * 6.28, R = (290 + nah(i + 200) * 130) * s; c.beginPath(); c.arc(cx + Math.sin(u) * R, cy - Math.cos(u) * R, 1.6, 0, 7); c.fill(); }
  const kruh = (R: number, hex: string) => { c.fillStyle = hex; c.beginPath(); c.arc(cx, cy, R * s, 0, 7); c.fill(); }, usek = (r0: number, r1: number, i: number, hex: string) => { const a = (i - 0.5) * Math.PI / 10 - Math.PI / 2, b = a + Math.PI / 10; c.fillStyle = hex; c.beginPath(); c.arc(cx, cy, r1 * s, a, b); c.arc(cx, cy, r0 * s, b, a, true); c.fill(); };
  // Stará pneumatika jako ochrana zdi
  c.fillStyle = 'rgba(20,10,5,.4)'; c.beginPath(); c.arc(cx + 5, cy + 10, 296 * s, 0, 7); c.fill(); kruh(292, '#232328'); kruh(276, '#2f2f35'); c.strokeStyle = '#19191d'; c.lineWidth = 5 * s; for (let i = 0; i < 48; i++) { const u = i * Math.PI / 24; c.beginPath(); c.moveTo(cx + Math.sin(u) * 270 * s, cy - Math.cos(u) * 270 * s); c.lineTo(cx + Math.sin(u + 0.05) * 292 * s, cy - Math.cos(u + 0.05) * 292 * s); c.stroke(); } kruh(236, '#1b1b1f');
  const T = TERC; kruh(T.okraj, '#141417'); POLE.forEach((_, i) => { const t = i % 2 === 0; usek(T.bull, T.d1, i, t ? '#232328' : '#eadcb6'); usek(T.bull, T.t0, i, t ? '#2a2a30' : '#e2d2a6'); usek(T.t0, T.t1, i, t ? '#c8402f' : '#2f8f50'); usek(T.d0, T.d1, i, t ? '#c8402f' : '#2f8f50'); }); kruh(T.bull, '#2f8f50'); kruh(T.stred, '#c8402f');
  // Drátky, čísla a opotřebení kolem dvacítky
  c.strokeStyle = 'rgba(205,205,200,.75)'; c.lineWidth = Math.max(0.8, 1.6 * s); for (const R of [T.stred, T.bull, T.t0, T.t1, T.d0, T.d1]) { c.beginPath(); c.arc(cx, cy, R * s, 0, 7); c.stroke(); } for (let i = 0; i < 20; i++) { const u = (i + 0.5) * Math.PI / 10; c.beginPath(); c.moveTo(cx + Math.sin(u) * T.bull * s, cy - Math.cos(u) * T.bull * s); c.lineTo(cx + Math.sin(u) * T.d1 * s, cy - Math.cos(u) * T.d1 * s); c.stroke(); }
  for (let i = 0; i < 90; i++) { const x = (nah(i) - 0.5) * 60 + (nah(i + 31) - 0.5) * 50, y = 60 + nah(i + 77) * 110; c.fillStyle = i % 2 ? 'rgba(120,100,70,.6)' : 'rgba(10,10,12,.5)'; c.beginPath(); c.arc(cx + x * s, cy - y * s, Math.max(0.6, 1.1 * s), 0, 7); c.fill(); }
  c.fillStyle = '#f2ead6'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 ${Math.max(15, 30 * s)}px system-ui, sans-serif`; POLE.forEach((n, i) => { const u = i * Math.PI / 10; c.fillText(String(n), cx + Math.sin(u) * 198 * s, cy - Math.cos(u) * 198 * s); });
  // Lampa svítí shora, okraje jsou v šeru
  const g = c.createRadialGradient(cx, cy - 120 * s, 60 * s, cx, cy, Math.max(W, H) * 0.72); g.addColorStop(0, 'rgba(255,226,160,.16)'); g.addColorStop(0.45, 'rgba(60,30,10,.08)'); g.addColorStop(1, 'rgba(15,6,2,.72)'); c.fillStyle = g; c.fillRect(0, 0, W, H); return z;
}

// Šipka zabodnutá v bodě b. k = zvětšení, natoc = 0 zabodnutá, 1 ještě letí a je vidět zezadu.
export function kresliSipku(c: CanvasRenderingContext2D, b: Bod, k: number, barva: string, uhel: number, natoc = 0) {
  k = Math.max(k, 0.62); c.save(); c.translate(b.x, b.y); c.rotate(uhel - 0.35); const d = 1 - natoc * 0.75, cara = (y0: number, y1: number, w: number, hex: string) => { c.strokeStyle = hex; c.lineWidth = w * k; c.beginPath(); c.moveTo(0, y0 * d * k); c.lineTo(0, y1 * d * k); c.stroke(); }; c.lineCap = 'round';
  if (!natoc) { c.strokeStyle = 'rgba(10,8,14,.38)'; c.lineWidth = 7 * k; c.beginPath(); c.moveTo(0, 0); c.lineTo(20 * k, 58 * k); c.stroke(); }
  cara(0, 14, 2.2, '#dfe3e6'); cara(14, 38, 7, '#c9a24a'); cara(20, 32, 7.4, '#8f6f2c'); cara(38, 54, 4, '#33343c'); c.fillStyle = barva; c.strokeStyle = 'rgba(25,20,30,.7)'; c.lineWidth = 1.4 * k; c.lineJoin = 'round'; for (const q of [-1, 1]) { c.beginPath(); c.moveTo(0, 48 * d * k); c.lineTo(q * 15 * k, 56 * d * k); c.lineTo(q * 15 * k, 76 * d * k); c.lineTo(0, 70 * d * k); c.closePath(); c.fill(); c.stroke(); } c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(-1.5 * k, 49 * d * k, 3 * k, 20 * d * k); if (natoc) { c.fillStyle = barva; c.beginPath(); c.ellipse(0, 62 * d * k, 4 * k, 15 * k * natoc, 0, 0, 7); c.fill(); } c.restore();
}

// Měřák síly: čárka jezdí mezi „slabě“ a „moc“, uprostřed je zelená. Na výšku leží nad tlačítkem, na šířku stojí vpravo.
export class Mirak {
  private x = 0; private y = 0; private d = 0; private stoji = false;
  umisti(W: number, H: number, sirka: boolean) { this.stoji = sirka; if (sirka) { this.d = Math.min(230, H - 176); this.x = W - Math.max(118, W * 0.13); this.y = 78; } else { this.d = Math.min(330, W - 56); this.x = (W - this.d) / 2; this.y = H - 200; } }
  kresli(c: CanvasRenderingContext2D, sila: number, T: { slabe: string; akorat: string; moc: string }) {
    const { x, y, d, stoji } = this, S = 38, w = stoji ? S : d, h = stoji ? d : S, ram = (a: number, b: number, W: number, H: number, R: number) => { c.beginPath(); c.roundRect(a, b, W, H, R); }; ram(x - 6, y - 6, w + 12, h + 12, 16); c.fillStyle = '#2b2a33'; c.fill(); const g = stoji ? c.createLinearGradient(0, y + d, 0, y) : c.createLinearGradient(x, 0, x + d, 0); for (const [k, hex] of [[0, '#4f8fc0'], [0.32, '#ffc928'], [0.68, '#ffc928'], [1, '#d8432f']] as const) g.addColorStop(k, hex); ram(x, y, w, h, 11); c.fillStyle = g; c.fill();
    const z = ZELENA * d; c.fillStyle = '#3f9a4a'; if (stoji) c.fillRect(x, y + d / 2 - z / 2, w, z); else c.fillRect(x + d / 2 - z / 2, y, z, h); c.fillStyle = 'rgba(255,255,255,.35)'; if (stoji) c.fillRect(x, y + d / 2 - 1, w, 2); else c.fillRect(x + d / 2 - 1, y, 2, h);
    const m = ((sila + 1) / 2) * d; c.fillStyle = '#fff'; c.strokeStyle = '#2b2a33'; c.lineWidth = 3; if (stoji) ram(x - 9, y + d - m - 5, w + 18, 10, 5); else ram(x + m - 5, y - 9, 10, h + 18, 5); c.fill(); c.stroke();
    c.font = '700 14px system-ui, sans-serif'; c.textBaseline = 'middle'; c.lineJoin = 'round'; const t = (s: string, a: number, b: number, zar: CanvasTextAlign) => { c.textAlign = zar; c.lineWidth = 4; c.strokeStyle = '#2b2a33'; c.strokeText(s, a, b); c.fillStyle = '#fff'; c.fillText(s, a, b); }; if (stoji) { t(T.moc, x - 14, y + 10, 'right'); t(T.akorat, x - 14, y + d / 2, 'right'); t(T.slabe, x - 14, y + d - 10, 'right'); } else { t(T.slabe, x + 2, y - 20, 'left'); t(T.akorat, x + d / 2, y - 20, 'center'); t(T.moc, x + d - 2, y - 20, 'right'); }
  }
}

// Přezutí na čas: povolit pět šroubů, vyměnit kolo a utáhnout je do hvězdy.
import { cink, cvak, tuk } from '../zvuky';
import { box, CERVENA, hvezdPodle, INK, kruh, psat, sekund, ZELENA, ZLUTA } from './kresba';
import type { Vyrob } from './panel';

const HVEZDA = [0, 2, 4, 1, 3];
export const srouby: Vyrob = (api) => {
  const d = api.data as { kol: number; prahy: number[]; konec: string; povol: string; vymen: string; utahni: string }; let kolo = 0, faze: 'povol' | 'vymen' | 'utahni' = 'povol', cas = 0, klepu = [0, 0, 0, 0, 0], poradi = 0, vyjizdi = 0, S = { x: 0, y: 0, r: 1 }, chyba = 0; api.rada(d.povol);
  const misto = (i: number) => { const a = i / 5 * Math.PI * 2 - Math.PI / 2; return { x: S.x + Math.cos(a) * S.r * 0.34, y: S.y + Math.sin(a) * S.r * 0.34 }; };
  return {
    get cil() { return faze === 'vymen' ? { x: S.x, y: S.y } : misto(faze === 'povol' ? klepu.findIndex((k) => k < 2) : HVEZDA[poradi]); }, get volno() { return vyjizdi <= 0; },
    dole(x: number, y: number) {
      if (vyjizdi > 0) return; if (faze === 'vymen') { if (Math.hypot(x - S.x, y - S.y) < S.r) { vyjizdi = 0.8; api.hraj(() => tuk(1)); api.vibruj(40); } return; }
      const i = [0, 1, 2, 3, 4].find((k) => Math.hypot(misto(k).x - x, misto(k).y - y) < Math.max(26, S.r * 0.17)); if (i === undefined) return;
      if (faze === 'povol') { if (klepu[i] >= 2) return; klepu[i]++; api.hraj(cvak); api.vibruj(12); if (klepu.every((k) => k >= 2)) { faze = 'vymen'; api.rada(d.vymen); } }
      else if (i === HVEZDA[poradi]) { klepu[i] = 0; poradi++; api.hraj(cvak); api.vibruj(15); if (poradi >= 5) { kolo++; api.hraj(cink); if (kolo >= d.kol) { api.konec(hvezdPodle(-cas, d.prahy.map((p) => -p)), d.konec.replace('{cas}', sekund(cas)), undefined, cas); return; } faze = 'povol'; poradi = 0; klepu = [0, 0, 0, 0, 0]; api.rada(d.povol); } } else { chyba = 0.5; cas += 1; api.vibruj(60); }
    },
    kresli(g, W, H, dt) {
      cas += dt; chyba -= dt; api.stav(`${kolo + 1}/${d.kol} · ${sekund(cas)}`); if (vyjizdi > 0 && (vyjizdi -= dt) <= 0) { faze = 'utahni'; poradi = 0; api.rada(d.utahni); } const r = Math.min(W * 0.44, H * 0.46), y = H / 2; S = { x: W / 2, y, r }; g.beginPath(); g.arc(W / 2, y, r * 1.18, Math.PI, 0); g.lineTo(W, y); g.lineTo(W, 0); g.lineTo(0, 0); g.lineTo(0, y); g.closePath(); g.fillStyle = ['#4d97b8', '#c8553d', '#5d9a7a', '#e0a93f'][kolo % 4]; g.fill(); box(g, 0, H - 10, W, 10, 0, 'rgb(0 0 0 / .25)');
      const p = vyjizdi > 0 ? 1 - vyjizdi / 0.8 : 0, stare = faze !== 'utahni' && p < 0.5, x = W / 2 + (p < 0.5 ? p * 2 * W : (p - 1) * 2 * W); kruh(g, W / 2, y, r * 0.2, '#5c6166', INK, 3); kruh(g, x, y, r, '#2a2b2f', INK, 4); for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; if (!stare || i % 3) box(g, x + Math.cos(a) * r * 0.93 - 5, y + Math.sin(a) * r * 0.93 - 5, 10, 10, 3, '#4a4b50'); } kruh(g, x, y, r * 0.66, stare ? '#9a958a' : '#dfe4e6', INK, 3); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 - 0.95; kruh(g, x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, r * 0.1, '#3c4046'); } kruh(g, x, y, r * 0.12, stare ? '#7a756a' : '#b9c2c6', INK, 2);
      const b = x - W / 2; for (let i = 0; i < 5; i++) { const q = misto(i), je = faze === 'povol' ? klepu[i] < 2 : faze === 'utahni' ? HVEZDA.indexOf(i) < poradi : false, ted = faze === 'utahni' && HVEZDA[poradi] === i && !vyjizdi; if (faze === 'povol' || faze === 'utahni') { kruh(g, q.x + b, q.y, Math.max(15, r * 0.085), je ? (faze === 'povol' ? (klepu[i] ? ZLUTA : '#5c6166') : ZELENA) : '#2c2d33', ted ? (chyba > 0 ? CERVENA : ZLUTA) : INK, ted ? 6 : 3); if (je) psat(g, '✕', q.x + b, q.y, r * 0.09 + 6, '#fff'); if (ted) kruh(g, q.x + b, q.y, r * 0.13 + 12 + Math.sin(cas * 9) * 4, '', ZLUTA, 4); } } if (faze === 'vymen' && vyjizdi <= 0) psat(g, 'VYMĚNIT', W / 2, y + r * 0.02, r * 0.2, '#fff');
    },
  } as ReturnType<Vyrob>;
};

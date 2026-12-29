// Stolní fotbálek: tahem prstu se posouvají oba vlastní řady, míček se odráží. Hraje se do pěti.
import { gol, tuk } from '../zvuky';
import { box, INK, kruh, mez, psat } from './kresba';
import type { Vyrob } from './panel';

// Hřiště má šířku 1 a délku 1.5, hráč brání dole. Na šířku displeje se obraz otočí.
const D = 1.5, BRANA = 0.17, JEHO_BRANA = 0.2, R = 0.026, RADY = [{ y: 1.38, moje: true, x: [0] }, { y: 0.98, moje: true, x: [-0.27, 0, 0.27] }, { y: 0.52, moje: false, x: [-0.27, 0, 0.27] }, { y: 0.12, moje: false, x: [0] }];
export const fotbalek: Vyrob = (api) => {
  const d = api.data as { souper: string; do: number; cas: number; vyhra: string; prohra: string; remiza: string }; let cas = d.cas; let ja = 0, on = 0, posun = 0, cil = 0, sou = 0, m = { x: 0.5, y: 0.75, vx: 0.2, vy: 0.5 }, stoji = 1.2, blesk = 0, K = { x: 0, y: 0, k: 1, sirka: false }, marne = 0;
  const vhod = (k: number) => { m = { x: 0.3 + Math.random() * 0.4, y: 0.75, vx: (Math.random() - 0.5) * 0.5, vy: k * 0.5 }; stoji = 1; marne = 0; }, naX = (x: number, y: number) => (K.sirka ? (y - K.y) / K.k : (x - K.x) / K.k);
  // Končí se pátým gólem, nebo když dojde čas.
  const dohrano = () => { cas = -1; const r = ja - on; api.konec(r >= 3 ? 3 : r > 0 ? 2 : r > -2 ? 1 : 0, (r > 0 ? d.vyhra : r ? d.prohra : d.remiza).replace('{ja}', String(ja)).replace('{on}', String(on)), undefined, ja - on); };
  const krok = (dt: number) => {
    posun += mez(cil - posun, -dt * 2.6, dt * 2.6); const chce = mez(m.x - 0.5, -0.2, 0.2) + Math.sin(marne * 1.7) * 0.05; sou += mez(chce - sou, -dt * (0.18 + ja * 0.03), dt * (0.18 + ja * 0.03)); m.x += m.vx * dt; m.y += m.vy * dt; marne += dt;
    if (m.x < R || m.x > 1 - R) { m.x = mez(m.x, R, 1 - R); m.vx *= -0.92; api.hraj(() => tuk(0.3)); }
    for (const r of RADY) for (const x of r.x) { const px = 0.5 + x + (r.moje ? posun : sou), dx = m.x - px, dy = m.y - r.y; if (Math.abs(dx) < (r.moje ? 0.065 : 0.05) + R && Math.abs(dy) < 0.022 + R && (r.moje ? m.vy > -0.4 : m.vy < 0.4)) { const s = r.moje ? -1 : 1, v = r.moje ? 1.2 : 0.85; m.vy = s * (v + Math.random() * 0.25); m.vx = mez(dx * 13 + m.vx * 0.3 + (Math.random() - 0.5) * 0.25, -1.1, 1.1); m.y = r.y + s * (0.023 + R); api.hraj(() => tuk(0.7)); if (r.moje) api.vibruj(10); } }
    if (m.y < R || m.y > D - R) { const muj = m.y < R; if (Math.abs(m.x - 0.5) < (muj ? JEHO_BRANA : BRANA)) { if (muj) ja++; else on++; blesk = 1; api.hraj(gol); api.vibruj(60); if (ja >= d.do || on >= d.do) { dohrano(); return; } vhod(muj ? -1 : 1); } else { m.y = mez(m.y, R, D - R); m.vy *= -0.9; api.hraj(() => tuk(0.4)); } }
    const v = Math.hypot(m.vx, m.vy); if (v > 0.45) { m.vx *= 1 - dt * 0.25; m.vy *= 1 - dt * 0.25; } if (Math.abs(m.vy) < 0.14) m.vy += (m.y > 0.75 ? 1 : -1) * dt * 0.7; if (marne > 25) vhod(Math.random() < 0.5 ? 1 : -1);
  };
  return {
    get mic() { return m; }, posunNa(x: number) { cil = mez(x - 0.5, -0.2, 0.2); }, get skore() { return [ja, on]; },
    dole(x: number, y: number) { cil = mez(naX(x, y) - 0.5, -0.2, 0.2); }, tah(x: number, y: number) { cil = mez(naX(x, y) - 0.5, -0.2, 0.2); },
    kresli(g, W, H, dt) {
      api.stav(`${ja} : ${on} · ${Math.max(0, Math.ceil(cas))} s`); if (stoji < 0 && (cas -= dt) < 0) { dohrano(); return; } blesk = Math.max(0, blesk - dt * 1.5); if ((stoji -= dt) < 0) for (let z = dt; z > 0; z -= 1 / 120) { const b = ja + on; krok(Math.min(z, 1 / 120)); if (ja + on !== b) break; } if (cas < 0 || ja >= d.do || on >= d.do) return;
      const sirka = W > H, k = sirka ? Math.min((W - 80) / D, H - 24) : Math.min(W - 40, (H - 60) / D); K = { sirka, k, x: (W - (sirka ? D : 1) * k) / 2, y: (H - (sirka ? 1 : D) * k) / 2 }; g.save(); if (sirka) { g.translate(K.x + D * k, K.y); g.rotate(Math.PI / 2); g.transform(1, 0, 0, 1, 0, 0); } else g.translate(K.x, K.y);
      box(g, -12, -12, k + 24, D * k + 24, 16, '#7a5134', INK, 3); box(g, 0, 0, k, D * k, 6, blesk > 0 ? '#7fc77f' : '#4f9a55'); g.strokeStyle = 'rgb(255 255 255 / .8)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, D * k / 2); g.lineTo(k, D * k / 2); g.stroke(); kruh(g, k / 2, D * k / 2, k * 0.13, '', 'rgb(255 255 255 / .8)', 3); for (const [y, b] of [[-10, JEHO_BRANA], [D * k, BRANA]]) box(g, (0.5 - b) * k, y, b * 2 * k, 10, 3, '#1f2a22');
      for (const r of RADY) { box(g, -26, r.y * k - 3, k + 52, 6, 3, '#b9bec2'); for (const x of r.x) { const px = (0.5 + x + (r.moje ? posun : sou)) * k; const s = r.moje ? 0.065 : 0.05; box(g, px - s * k, r.y * k - 0.022 * k, s * 2 * k, 0.044 * k, 5, r.moje ? '#c8402f' : '#3f6fb5', INK, 2); kruh(g, px, r.y * k, 0.026 * k, '#e8b48f', INK, 2); } box(g, r.moje ? k + 18 : -34, r.y * k - 8, 18, 16, 6, r.moje ? '#c8402f' : '#3f6fb5', INK, 2); }
      kruh(g, m.x * k, m.y * k, R * k, '#fffaf0', INK, 2.5); g.restore(); if (stoji > 0) psat(g, blesk > 0 ? 'GÓL!' : 'Připravit…', W / 2, H / 2, 40, '#fff');
    },
  } as ReturnType<Vyrob>;
};

// Hlídání teploty: držením se přitápí, puštěním chladne. Ručička má zůstat v zeleném pásu.
import { box, CERVENA, hvezdPodle, INK, kruh, mez, PAPIR, psat, ZELENA } from './kresba';
import type { Vyrob } from './panel';

export const teplota: Vyrob = (api) => {
  const d = api.data as { faze: { jmeno: string; stred: number; sirka: number; rada: string }[]; cas: number; prahy: number[]; konec: string }, F = d.faze; let v = 0.2, rych = 0, topi = false, t = 0, faze = 0, dobre = 0, celkem = 0, cil = F[0].stred, bubliny = 0; api.rada(F[0].rada);
  return {
    get vys() { return v; }, get cil() { return cil; }, get topi() { return topi; },
    dole() { topi = true; }, nahoru() { topi = false; },
    kresli(g, W, H, dt) {
      t += dt; const f = F[faze], sirka = f.sirka; cil += (f.stred + Math.sin(t * 0.9 + faze) * 0.09 - cil) * Math.min(1, dt * 2); rych += ((topi ? 0.42 : -0.3) - rych) * Math.min(1, dt * 2.6); v = mez(v + rych * dt, 0, 1); if (v === 0 || v === 1) rych = 0; const je = Math.abs(v - cil) < sirka / 2; if (t > 1.5) { celkem += dt; if (je) dobre += dt; } bubliny += dt * (0.4 + v * 3);
      if (t > d.cas) { t = 0; faze++; if (faze >= F.length) { const k = dobre / celkem; api.konec(hvezdPodle(k, d.prahy), d.konec.replace('{kolik}', String(Math.round(k * 100))), undefined, k * 100); return; } api.rada(F[faze].rada); api.vibruj(30); }
      api.stav(`${faze + 1}/${F.length} ${f.jmeno}`); const m = Math.min(W * 0.62, H * 0.82, 380), cx = W * 0.4, y = H * 0.52;
      for (let i = 0; i < 6; i++) if (topi) { const x = cx - m * 0.3 + i * m * 0.12, h = m * (0.12 + 0.05 * Math.sin(t * 13 + i * 2)); g.beginPath(); g.moveTo(x - m * 0.05, y + m * 0.52); g.quadraticCurveTo(x, y + m * 0.52 - h * 2, x + m * 0.05, y + m * 0.52); g.fillStyle = i % 2 ? '#f07f1a' : '#ffc928'; g.fill(); }
      box(g, cx - m * 0.42, y - m * 0.32, m * 0.84, m * 0.7, m * 0.16, '#c98246', INK, 4); g.beginPath(); g.ellipse(cx, y - m * 0.3, m * 0.42, m * 0.13, 0, 0, 7); g.fillStyle = '#a5672f'; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); g.beginPath(); g.ellipse(cx, y - m * 0.29, m * 0.35, m * 0.09, 0, 0, 7); g.fillStyle = '#f0d58a'; g.fill();
      for (let i = 0; i < 9; i++) { const b = (bubliny + i * 0.37) % 1; kruh(g, cx + Math.sin(i * 2.3) * m * 0.28, y - m * 0.29 - b * m * 0.14 * v, m * 0.022 * (1 + b), 'rgb(255 250 235 / .8)'); } box(g, cx - m * 0.24, y - m * 0.06, m * 0.48, m * 0.17, 10, PAPIR, INK, 3); psat(g, f.jmeno, cx, y + m * 0.025, 19, INK, 'center', m * 0.44);
      const tx = W * 0.8, th = H * 0.84, ty = H * 0.08; box(g, tx - 19, ty, 38, th, 19, PAPIR, INK, 4); const Y = (q: number) => ty + 14 + (1 - q) * (th - 28); box(g, tx - 15, Y(cil + sirka / 2), 30, Y(cil - sirka / 2) - Y(cil + sirka / 2), 6, je ? '#7fd08a' : '#bfe3c2', ZELENA, 2); box(g, tx - 6, Y(v), 12, ty + th - 10 - Y(v), 6, CERVENA); kruh(g, tx, Y(v), 13, je ? ZELENA : CERVENA, INK, 3); psat(g, `${Math.round(20 + v * 85)} °C`, tx - 28, Y(v), 17, INK, 'right');
      box(g, 14, H - 12, (W - 28), 7, 4, 'rgb(0 0 0 / .2)'); box(g, 14, H - 12, (W - 28) * mez((faze + t / d.cas) / F.length, 0, 1), 7, 4, INK);
    },
  } as ReturnType<Vyrob>;
};

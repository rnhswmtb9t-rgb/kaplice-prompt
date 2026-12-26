// KOTLINA: vyhladí terén pod motokrosovou dráhou a uloží osu dráhy s výškami, aby ji hra uměla postavit a jezdci po ní jezdili.
import { writeFile } from 'node:fs/promises';

// Hladká uzavřená křivka přes zadané body, rozdělená na stejně dlouhé kousky.
function osa(body, krok) {
  const n = body.length, husto = [];
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((k) => body[(i + k + n) % n]);
    for (let j = 0; j < 40; j++) { const t = j / 40, t2 = t * t, t3 = t2 * t; husto.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3))); }
  }
  const delky = [0]; for (let i = 1; i <= husto.length; i++) delky.push(delky[i - 1] + Math.hypot(husto[i % husto.length][0] - husto[i - 1][0], husto[i % husto.length][1] - husto[i - 1][1]));
  const celkem = delky.at(-1), kusu = Math.round(celkem / krok), ven = []; let k = 0;
  for (let i = 0; i < kusu; i++) { const s = i * celkem / kusu; while (delky[k + 1] < s) k++; const t = (s - delky[k]) / (delky[k + 1] - delky[k] || 1), p = husto[k], q = husto[(k + 1) % husto.length]; ven.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
  return { body: ven, delka: celkem };
}

export const HLOUBKA = 0.4;      // o kolik je zem pod dráhou, dráhu samotnou staví hra
export function pripravKotlinu(D, zem) {
  const { body, delka } = osa(D.osa, 2), n = body.length, syrove = body.map(([x, y]) => zem(x, y));
  // Výšku podél dráhy vyhladíme, ať jsou skoky jen tam, kde je chceme.
  const vyhlad = (v, r) => v.map((_, i) => { let s = 0, w = 0; for (let k = -r; k <= r; k++) { const q = r + 1 - Math.abs(k); s += v[(i + k + n) % n] * q; w += q; } return s / w; });
  const vysky = vyhlad(vyhlad(syrove, 7), 5);
  const nejbliz = (x, y) => { let d = 1e9; for (const b of body) d = Math.min(d, Math.hypot(b[0] - x, b[1] - y)); return d; };
  const [x0, x1, y0, y1] = [Math.min(...body.map((b) => b[0])), Math.max(...body.map((b) => b[0])), Math.min(...body.map((b) => b[1])), Math.max(...body.map((b) => b[1]))];
  return {
    body, vysky, delka, nejbliz: (x, y) => (x < x0 - 30 || x > x1 + 30 || y < y0 - 30 || y > y1 + 30 ? 1e9 : nejbliz(x, y)),
    // Terén u dráhy se jí přizpůsobí, dál plynule přejde do skutečného.
    srovnej(x, y, v) {
      if (x < x0 - 30 || x > x1 + 30 || y < y0 - 30 || y > y1 + 30) return v;
      let d = 1e9, s = 0, w = 0, dno = 1e9;
      body.forEach((b, i) => { const q = Math.hypot(b[0] - x, b[1] - y); d = Math.min(d, q); if (q < 26) { const k = 1 / (q + 1) ** 4; s += vysky[i] * k; w += k; } if (q < 9.5) dno = Math.min(dno, vysky[i]); });
      if (d > 24) return v;
      const cil = Math.min(s / w, dno + 0.1) - HLOUBKA, t = Math.max(0, Math.min(1, (d - 9) / 14)), p = t * t * (3 - 2 * t);
      return cil + (v - cil) * p;
    },
    async uloz(kam) { await writeFile(kam, JSON.stringify({ popis: 'Vyrábí nastroje/priprav-mapu.mjs z data/kotlina.json: osa dráhy po dvou metrech, [x, výška, z].', delka: +delka.toFixed(1), body: body.map(([x, y], i) => [x, vysky[i], -y].map((q) => +q.toFixed(2))) }) + '\n'); },
  };
}

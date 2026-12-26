// Projde celou síť ulic v běžící hře a uloží, kudy se neprojde (zídka, plot, dům) a kudy se nevejde auto.
// Spustit po každé změně mapy: npm run build, npm run preview -- --port 4173, potom: npm run pruchodnost a znovu npm run build
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 300, height: 300 } });
await p.goto(`${process.env.ADRESA ?? 'http://localhost:4173/'}?ladeni`); await p.waitForSelector('#hrat:not([hidden])', { timeout: 60_000 }); await p.click('#hrat');
const v = await p.evaluate(async () => {
  const { graf: G, fyzika, mapa, kreslic, h } = hra, posun = [], zed = [], uzke = []; kreslic.setAnimationLoop(null); let hran = 0, zkouseno = 0;
  const X = Float32Array.from(G.bylo.x), Z = Float32Array.from(G.bylo.z), dm = (c) => Math.round(c * 10);
  const zem = (x, z) => { const voda = mapa.jeVoda(x, z), od = mapa.vyska(x, z) + (voda ? 6.5 : 2.2); return Math.max(mapa.vyska(x, z), od - fyzika.volno({ x, y: od, z }, { x: 0, y: -1, z: 0 }, voda ? 8 : 4)); };
  const volno = (x, z) => fyzika.jeVolno(x, zem(x, z) + 0.1, z), nebe = (x, z) => fyzika.volno({ x, y: zem(x, z) + 1, z }, { x: 0, y: 1, z: 0 }, 60) >= 60;
  // Pořadí po čtvercích, aby se okolí nemuselo načítat pořád dokola.
  const poradi = Array.from({ length: G.n }, (_, i) => i).sort((a, c) => Math.floor(X[a] / 30) - Math.floor(X[c] / 30) || Z[a] - Z[c]);
  // 1. Body, které skončily ve zdi, se posunou na nejbližší volné místo venku.
  for (const [k, i] of poradi.entries()) {
    fyzika.nactiOkoli(X[i], Z[i]); if (k % 400 === 0) await new Promise((r) => setTimeout(r)); if (volno(X[i], Z[i])) continue;
    hledej: for (let r = 0.6; r <= 4; r += 0.4) for (let u = 0; u < 12; u++) { const x = X[i] + Math.cos(u * 0.5236) * r, z = Z[i] + Math.sin(u * 0.5236) * r; if (volno(x, z) && nebe(x, z)) { posun.push(dm(X[i]), dm(Z[i]), dm(x), dm(z)); X[i] = x; Z[i] = z; break hledej; } }
  }
  // 2. Úseky: když rovná čára není volná, zkusí je hráč opravdu projít.
  const projde = (a, b) => { fyzika.nactiOkoli(X[a], Z[a]); h.postav(X[a], zem(X[a], Z[a]) + 0.1, Z[a]); for (let k = 0; k < 170 + 25 * Math.hypot(X[a] - X[b], Z[a] - Z[b]); k++) { const dx = X[b] - h.poloha.x, dz = Z[b] - h.poloha.z, d = Math.hypot(dx, dz); if (d < 0.7) return true; h.krok(1 / 60, { x: dx / d, z: dz / d }); } return false; };
  for (const [k, i] of poradi.entries()) {
    fyzika.nactiOkoli(X[i], Z[i]); if (k % 200 === 0) await new Promise((r) => setTimeout(r));
    for (const j of G.puvodni[i]) {
      if (j < i) continue; hran++; const dx = X[j] - X[i], dz = Z[j] - Z[i], d = Math.hypot(dx, dz) || 1, n = Math.max(2, Math.ceil(d / 0.4)); let cista = true, uzko = false;
      for (let t = 0; t <= n; t++) { const m = [-2, -1, 0, 1, 2].map((s) => volno(X[i] + dx * t / n - dz / d * s * 0.9, Z[i] + dz * t / n + dx / d * s * 0.9)); if (!m[2]) cista = false; if (![0, 1, 2].some((o) => m[o] && m[o + 1] && m[o + 2])) uzko = true; }
      const klic = [G.bylo.x[i], G.bylo.z[i], G.bylo.x[j], G.bylo.z[j]].map(dm); if (!cista) { zkouseno++; if (!projde(i, j) && !projde(j, i)) { zed.push(klic); continue; } fyzika.nactiOkoli(X[i], Z[i]); } if (uzko) uzke.push(klic);
    }
  }
  return { hran, posun, zed, uzke, zkouseno };
});
await b.close(); writeFileSync('data/pruchodnost.json', JSON.stringify({ popis: 'Vytváří nastroje/pruchodnost.mjs. Úseky ulic [x1, z1, x2, z2] v decimetrech, kudy se neprojde (zed) a kudy se nevejde auto (uzke); posun = [x, z, nové x, nové z] pro body, které byly ve zdi.', posun: v.posun, zed: v.zed.flat(), uzke: v.uzke.flat() }));
console.log(`Úseků ${v.hran}, projito ${v.zkouseno}, posunutých bodů ${v.posun.length / 4}, neprůchozích ${v.zed.length}, úzkých ${v.uzke.length}`);

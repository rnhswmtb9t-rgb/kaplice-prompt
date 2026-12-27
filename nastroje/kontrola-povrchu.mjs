// Projede každou silnici po metru a najde schody, hrboly, díry a příliš strmá místa. Spouští se stejně jako kontrola-mesta.mjs.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const [, , cestyKde, kam] = process.argv, cesty = JSON.parse(readFileSync(cestyKde, 'utf8')).filter((c) => !['path', 'steps', 'raceway', 'construction', 'motorway'].includes(c.druh) && !c.tunel);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 200, height: 200 } });
await p.goto(`${process.env.ADRESA ?? 'http://localhost:4173/'}?ladeni`); await p.waitForSelector('#hrat:not([hidden])', { timeout: 60_000 }); await p.click('#hrat');
const v = await p.evaluate(async (cesty) => {
  const { fyzika, mapa, kreslic } = hra; kreslic.setAnimationLoop(null); const ven = [], body = [];
  for (const [ci, c] of cesty.entries()) { let s0 = 0; for (let i = 0; i + 1 < c.body.length; i++) { const [p, q] = [c.body[i], c.body[i + 1]], d = Math.hypot(q[0] - p[0], q[1] - p[1]); for (let s = 0; s < d; s += 1) { const x = p[0] + (q[0] - p[0]) * s / d, y = p[1] + (q[1] - p[1]) * s / d; body.push({ ci, s: s0 + s, x, y, nx: -(q[1] - p[1]) / d, ny: (q[0] - p[0]) / d }); } s0 += d; } }
  const uv = body.filter((o) => mapa.zaOkrajem(o.x, -o.y).kolik === 0); uv.sort((a, c) => Math.floor(a.x / 60) - Math.floor(c.x / 60) || a.y - c.y);
  const povrch = (x, z) => { const od = mapa.vyska(x, z) + 3.2, v = fyzika.volno({ x, y: od, z }, { x: 0, y: -1, z: 0 }, 7); return v > 6.9 ? mapa.vyska(x, z) : od - v; };
  for (const [k, o] of uv.entries()) { if (k % 40 === 0) fyzika.nactiOkoli(o.x, -o.y, true); if (k % 2000 === 0) await new Promise((r) => setTimeout(r)); const w = Math.min(1.6, cesty[o.ci].sirka / 2 - 0.3); o.h = [-w, 0, w].map((a) => +povrch(o.x + o.nx * a, -(o.y + o.ny * a)).toFixed(3)); o.t = +mapa.vyska(o.x, -o.y).toFixed(3); o.w = w; }
  void ven; return uv.map((o) => [o.ci, +o.s.toFixed(1), +o.x.toFixed(1), +o.y.toFixed(1), o.h, o.t, o.w]);
}, cesty);
await b.close(); writeFileSync(kam, JSON.stringify({ cesty: cesty.map(({ id, druh, jmeno, sirka, most }) => ({ id, druh, jmeno, sirka, most })), v })); console.log('Bodů', v.length);

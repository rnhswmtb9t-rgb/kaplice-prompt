// Projde celé město a zapíše, kde roste tráva a jak vysoko nad zemí kde stojí domy. Z toho se počítá měkké světlo (svetlo-mesto.py) a sází tráva.
// Nejdřív: npm run build && npm run preview -- --port 4173, potom: node nastroje/blender/plochy.mjs VÝSTUP.bin
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 300, height: 300 } });
await p.goto('http://localhost:4173/?ladeni'); await p.waitForSelector('#hrat:not([hidden])', { timeout: 60_000 }); await p.click('#hrat'); await p.waitForTimeout(300); await p.click('#preskocit'); await p.evaluate(() => hra.kreslic.setAnimationLoop(null));
const v = await p.evaluate(() => {
  const { mapa, mesto } = hra, H = mapa.h?.hranice ?? null, V = hra.kamera.oko.position.clone(); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (const d of mesto.dlazdice) { const g = d.zaklad.geometry; g.computeBoundingBox(); const q = g.boundingBox; x0 = Math.min(x0, q.min.x + d.zaklad.position.x); x1 = Math.max(x1, q.max.x + d.zaklad.position.x); z0 = Math.min(z0, q.min.z + d.zaklad.position.z); z1 = Math.max(z1, q.max.z + d.zaklad.position.z); }
  if (H) { const X = H.map((q) => q[0]), Z = H.map((q) => -q[1]); x0 = Math.max(x0, Math.min(...X) - 120); x1 = Math.min(x1, Math.max(...X) + 120); z0 = Math.max(z0, Math.min(...Z) - 120); z1 = Math.min(z1, Math.max(...Z) + 120); }
  x0 = Math.floor(x0); z0 = Math.floor(z0); const w = Math.ceil(x1 - x0), h = Math.ceil(z1 - z0), zelen = new Uint8Array(w * h), vyska = new Uint8Array(w * h);
  const kresli = (t, dej) => { const q = t.map(([x, z]) => [x - x0, z - z0]), a0 = Math.max(0, Math.floor(Math.min(q[0][0], q[1][0], q[2][0]))), a1 = Math.min(w - 1, Math.ceil(Math.max(q[0][0], q[1][0], q[2][0]))), b0 = Math.max(0, Math.floor(Math.min(q[0][1], q[1][1], q[2][1]))), b1 = Math.min(h - 1, Math.ceil(Math.max(q[0][1], q[1][1], q[2][1])));
    for (let z = b0; z <= b1; z++) for (let x = a0; x <= a1; x++) { let a = 0, b = 0; for (let i = 0; i < 3; i++) { const p = q[i], r = q[(i + 1) % 3], k = (r[0] - p[0]) * (z + 0.5 - p[1]) - (r[1] - p[1]) * (x + 0.5 - p[0]); if (k > 0) a++; if (k < 0) b++; } if (!a || !b) dej(z * w + x); } };
  for (const d of mesto.dlazdice) for (const [m, zaklad] of [[d.zaklad, true], [d.povrch, false]]) {
    if (!m) continue; const g = m.geometry, P = g.getAttribute('position'), C = g.getAttribute('color'), I = g.index; if (!I) continue; const [od, kolik] = zaklad ? d.jemne : [0, I.count];
    for (let i = od; i < od + kolik; i += 3) { const v = [0, 1, 2].map((k) => { V.fromBufferAttribute(P, I.getX(i + k)).applyMatrix4(m.matrixWorld); return [V.x, V.z, V.y]; }), c = I.getX(i), nizko = v.every((q) => Math.abs(q[2] - mapa.vyska(q[0], q[1])) < 0.5), zel = nizko && C.getY(c) > C.getX(c) && C.getW(c) > 0.9 ? 1 : 0; if (!zel && !nizko) continue; kresli(v, (k) => { zelen[k] = zel; }); }
  }
  for (const { body: B, indexy: I } of mesto.tvary) for (let i = 0; i < I.length; i += 3) {
    const t = [0, 1, 2].map((k) => { const q = I[i + k] * 3; return [B[q], B[q + 2], B[q + 1]]; }), nad = t.map((q) => q[2] - mapa.vyska(q[0], q[1])); if (Math.max(...nad) < 0.5) continue;
    const v = Math.min(255, Math.max(1, Math.round((nad[0] + nad[1] + nad[2]) / 3 * 6))); kresli(t, (k) => { vyska[k] = Math.max(vyska[k], v); if (Math.min(...nad) < 5) zelen[k] = 0; });
  }
  const b64 = (u) => { let s = ''; for (let i = 0; i < u.length; i += 30000) s += String.fromCharCode(...u.subarray(i, i + 30000)); return btoa(s); };
  return { x0, z0, w, h, zelen: b64(zelen), vyska: b64(vyska), stromy: Array.from(mapa.stromy) };
});
const hl = Buffer.alloc(16); [v.x0, v.z0, v.w, v.h].forEach((n, i) => hl.writeInt32LE(n, i * 4)); writeFileSync(process.argv[2], Buffer.concat([hl, Buffer.from(v.zelen, 'base64'), Buffer.from(v.vyska, 'base64'), Buffer.from(Int16Array.from(v.stromy).buffer)])); console.log(v.x0, v.z0, v.w, v.h, 'stromů', v.stromy.length / 4); await b.close();

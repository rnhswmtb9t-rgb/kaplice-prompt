// Vyveze okolí náměstí ze hry do souboru pro Blender: terén, domy, předměty a stromy jako trojúhelníky.
// Nejdřív: npm run build && npm run preview -- --port 4173, potom: node nastroje/blender/vyvez.mjs VÝSTUP
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 300, height: 300 } });
await p.goto('http://localhost:4173/?ladeni'); await p.waitForSelector('#hrat:not([hidden])', { timeout: 60_000 }); await p.click('#hrat'); await p.waitForTimeout(300); await p.click('#preskocit'); await p.waitForTimeout(1500);
const v = await p.evaluate(() => {
  const S = 190, { mapa, mesto, scena, rozsev } = hra, zem = [], domy = [], stromy = [];      // S = půl strany čtverce v metrech
  for (let z = -S; z <= S; z++) for (let x = -S; x <= S; x++) zem.push(mapa.vyska(x, z));
  for (const { body: B, indexy: I } of mesto.tvary) for (let i = 0; i < I.length; i += 3) {
    const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3]; if (Math.min(Math.abs(B[a]), Math.abs(B[b]), Math.abs(B[c])) > S + 25 || Math.min(Math.abs(B[a + 2]), Math.abs(B[b + 2]), Math.abs(B[c + 2])) > S + 25) continue;
    if ([a, b, c].every((q) => Math.abs(B[q + 1] - mapa.vyska(B[q], B[q + 2])) < 0.12)) continue;      // samotný terén se dělá zvlášť
    for (const q of [a, b, c]) domy.push(B[q], B[q + 1], B[q + 2]);
  }
  const V = hra.kamera.oko.position.clone(), kasna = []; hra.kasna.skupina.traverse((m) => kasna.push(m));      // stojící předměty jsou slepené do velkých kusů, malé kusy jsou lidé a vozidla
  scena.traverse((m) => { if (!m.isMesh || !m.castShadow || m.geometry.isInstancedBufferGeometry || m.isInstancedMesh || !m.matrixWorld || m.userData.ctvrtka) return; const g = m.geometry, P = g.getAttribute('position'); if (!P || (P.count < 4000 && !kasna.includes(m)) || g.getAttribute('druhy') || !g.getAttribute('color')) return;
    const ix = g.index, n = ix ? ix.count : P.count, t = []; for (let i = 0; i < n; i += 3) { t.length = 0; for (let k = 0; k < 3; k++) { V.fromBufferAttribute(P, ix ? ix.getX(i + k) : i + k).applyMatrix4(m.matrixWorld); t.push(V.x, V.y, V.z); } if (Math.abs(t[0]) < S && Math.abs(t[2]) < S) domy.push(...t); } });
  const T = mapa.stromy; for (let i = 0; i < T.length; i += 4) { const x = T[i] / 10, z = -T[i + 1] / 10; if (Math.abs(x) < S && Math.abs(z) < S) stromy.push(x, T[i + 2] / 10, z, (Math.abs(T[i + 3]) >> 1) / 10, T[i + 3] < 0 ? 2 : Math.abs(T[i + 3]) & 1); }
  // Kde roste tráva: čtverečky po půl metru, 1 = zelená plocha, 0 = cesta, dlažba nebo dům
  const N = S * 4, trava = new Uint8Array(N * N), kresli = (t, co) => { const q = t.map(([x, z]) => [(x + S) * 2, (z + S) * 2]), x0 = Math.max(0, Math.floor(Math.min(...q.map((a) => a[0])))), x1 = Math.min(N - 1, Math.ceil(Math.max(...q.map((a) => a[0])))), z0 = Math.max(0, Math.floor(Math.min(...q.map((a) => a[1])))), z1 = Math.min(N - 1, Math.ceil(Math.max(...q.map((a) => a[1]))));
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { let a = 0, b = 0; for (let i = 0; i < 3; i++) { const [p, r] = [q[i], q[(i + 1) % 3]], k = (r[0] - p[0]) * (z + 0.5 - p[1]) - (r[1] - p[1]) * (x + 0.5 - p[0]); if (k > 0) a++; if (k < 0) b++; } if (!a || !b) trava[z * N + x] = co; } };
  const zeleny = (c, i) => c.getY(i) > c.getX(i) && c.getW(i) > 0.9;
  for (const d of mesto.dlazdice) for (const [m, zaklad] of [[d.zaklad, true], [d.povrch, false]]) {
    const g = m.geometry, P = g.getAttribute('position'), C = g.getAttribute('color'), I = g.index, [od, kolik] = zaklad ? d.jemne : [0, I.count]; if (Math.abs(m.position.x) > S + 200 || Math.abs(m.position.z) > S + 200) continue;
    for (let i = od; i < od + kolik; i += 3) { const v = [0, 1, 2].map((k) => { V.fromBufferAttribute(P, I.getX(i + k)).applyMatrix4(m.matrixWorld); return [V.x, V.z, V.y]; }); if (v.some((q) => Math.abs(q[0]) > S + 9 || Math.abs(q[1]) > S + 9)) continue; const nizko = v.every((q) => Math.abs(q[2] - mapa.vyska(q[0], q[1])) < 0.35); kresli(v, nizko && zeleny(C, I.getX(i)) ? 1 : 0); }
  }
  for (let i = 0; i < domy.length; i += 9) if (domy[i + 1] - mapa.vyska(domy[i], domy[i + 2]) < 4) kresli([0, 3, 6].map((k) => [domy[i + k], domy[i + k + 2]]), 0);
  return { S, trava: Array.from(trava, (q) => q).join(''), zem, domy: domy.map((q) => Math.round(q * 100) / 100), stromy };
});
writeFileSync(process.argv[2], JSON.stringify(v)); console.log('trojúhelníků', v.domy.length / 9, 'stromů', v.stromy.length / 5); await b.close();

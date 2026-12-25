// Automatická zkouška hry v prohlížeči (potřebuje Playwright).
// Nejdřív: npm run build && npm run preview -- --port 4173, potom: npm test
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const adresa = process.env.ADRESA ?? 'http://localhost:4173/';
const prohlizec = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await prohlizec.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
const chyby = [];
p.on('pageerror', (e) => chyby.push(e.message));
p.on('console', (m) => { if (m.type() === 'error') chyby.push(m.text()); });
let spatne = 0;
const over = (ok, text) => { console.log(ok ? '✓' : '✗', text); if (!ok) spatne++; };

await p.goto(`${adresa}?ladeni`);
await p.waitForSelector('#hrat:not([hidden])', { timeout: 60_000 });
await p.tap('#hrat');

// --- dotyk: levý palec běží, pravý zároveň otáčí kameru ---
const cdp = await p.context().newCDPSession(p);
const dotyk = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
const stav = () => p.evaluate(() => ({ x: hra.h.poloha.x, z: hra.h.poloha.z, uhel: hra.kamera.uhel, y: hra.h.poloha.y }));
const pred = await stav();
await dotyk('touchStart', [{ x: 100, y: 650, id: 1 }]);
await dotyk('touchStart', [{ x: 100, y: 650, id: 1 }, { x: 300, y: 400, id: 2 }]);
for (let i = 1; i <= 8; i++) await dotyk('touchMove', [{ x: 100, y: 650 - i * 8, id: 1 }, { x: 300 - i * 8, y: 400, id: 2 }]);
await p.waitForTimeout(1500);
const po = await stav();
over(Math.hypot(po.x - pred.x, po.z - pred.z) > 3, 'joystick rozběhne postavu');
over(Math.abs(po.uhel - pred.uhel) > 0.2, 'druhý prst zároveň otáčí kameru');
await dotyk('touchEnd', []); await p.waitForTimeout(700);
const stoji = await stav(); await p.waitForTimeout(500); const stoji2 = await stav();
over(Math.hypot(stoji2.x - stoji.x, stoji2.z - stoji.z) < 0.05, 'po zvednutí palce se zastaví');
await p.tap('#skok');
over(await p.waitForFunction((y) => hra.h.poloha.y > y + 0.4, stoji2.y, { timeout: 3000 }).then(() => true, () => false), 'tlačítko Skok funguje');
await p.tap('#pauza');

// --- mosty: přejít z jednoho konce na druhý ---
const mosty = await p.evaluate(() => hra.mapa.h.mosty.map((m) => {
  const { h } = hra, [x0, y0] = m.od, [x1, y1] = m.do, d = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / d, uz = -(y1 - y0) / d;
  h.presun(x0 - ux * 2, -y0 - uz * 2);
  for (let i = 0; i < 60 * (d + 6) / 3; i++) {
    const dx = x1 + ux * 2 - h.poloha.x, dz = -y1 + uz * 2 - h.poloha.z, v = Math.hypot(dx, dz);
    if (v < 1) return null;
    h.krok(1 / 60, { x: dx / v * 0.6, z: dz / v * 0.6 });
  }
  return `${m.jmeno} (${m.stred})`;
}));
const nejde = mosty.filter(Boolean);
over(nejde.length === 0, `mosty: ${mosty.length - nejde.length} z ${mosty.length} přejde rovně` + (nejde.length ? `, nejde: ${nejde.join('; ')}` : ''));

// --- robot náhodně běhá po celém městě ---
const beh = await p.evaluate(async () => {
  const { h, mapa, fyzika } = hra; let sem = 7; const nah = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
  const v = { propad: [], vDome: [], zasek: [], nejdal: 0, metru: 0 };
  for (let kolo = 0; kolo < 70; kolo++) {
    const u = mapa.ulicePobliz(-1100 + nah() * 2300, -1050 + nah() * 2250); h.presun(u.x, u.z); h.naUlici();
    let smer = nah() * 7;
    for (let i = 0; i < 60 * 25; i++) {
      if (i % 80 === 0) smer += (nah() - 0.5) * 2.4;
      if (i % 200 === 0 && nah() < 0.6) h.skoc();
      if (i % 30 === 0) fyzika.nactiOkoli(h.poloha.x, h.poloha.z);
      h.krok(1 / 60, { x: Math.cos(smer), z: Math.sin(smer) }); v.metru += h.rychlost / 60;
      if (h.poloha.y < mapa.vyska(h.poloha.x, h.poloha.z) - 0.35) v.propad.push([h.poloha.x | 0, h.poloha.z | 0]);
      v.nejdal = Math.max(v.nejdal, h.zaOkrajem);
    }
    // Nad hlavou strop = jsme v domě (nebo pod mostem či přístřeškem).
    const o = { x: h.poloha.x, y: h.poloha.y + 1, z: h.poloha.z };
    if (fyzika.volno(o, { x: 0, y: 1, z: 0 }, 80) < 80) v.vDome.push([o.x | 0, o.z | 0]);
    // „Zasekl jsem se“ musí vždycky pomoct: aspoň jedním směrem se dá odejít.
    h.naUlici(); const z = h.poloha.clone(); let ven = 0;
    for (let k = 0; k < 8 && ven < 4; k++) { h.presun(z.x, z.z); for (let i = 0; i < 60; i++) h.krok(1 / 60, { x: Math.cos(k * 0.785), z: Math.sin(k * 0.785) }); ven = Math.max(ven, Math.hypot(h.poloha.x - z.x, h.poloha.z - z.z)); }
    if (ven < 4) v.zasek.push([z.x | 0, z.z | 0]);
    await new Promise((r) => setTimeout(r));
  }
  return v;
});
console.log(`  robot naběhal ${(beh.metru / 1000).toFixed(1)} km`);
over(beh.propad.length === 0, `nepropadl zemí ${beh.propad.slice(0, 5).join(' | ')}`);
over(beh.vDome.length === 0, `neskončil v domě ${beh.vDome.join(' | ')}`);
over(beh.zasek.length === 0, `z návratu na ulici se vždy dá odejít ${beh.zasek.join(' | ')}`);
over(beh.nejdal < 40, `za okraj světa se dostal nejvýš ${beh.nejdal.toFixed(1)} m`);

// --- uložení polohy ---
await p.evaluate(() => hra.h.presun(-200, 30)); await p.evaluate(() => dispatchEvent(new Event('pagehide')));
await p.reload(); await p.waitForSelector('#hrat:not([hidden])', { timeout: 60_000 });
over(Math.hypot((await stav()).x + 200, (await stav()).z - 30) < 40, 'po znovuotevření pokračuje na stejném místě');
over(chyby.length === 0, `konzole bez chyb ${chyby.join(' | ')}`);
await prohlizec.close();
process.exit(spatne ? 1 : 0);

// Automatická zkouška hry v prohlížeči (potřebuje Playwright).
// Nejdřív: npm run build && npm run preview -- --port 4173, potom: npm test
// Běží ve třech částech najednou, aby netrvala dlouho.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
const cast = process.argv[2];
if (!cast) {
  const kody = await Promise.all(['ovladani', 'robot-7', 'robot-99'].map((c) => new Promise((hotovo) => spawn(process.execPath, [process.argv[1], c], { stdio: 'inherit' }).on('exit', hotovo))));
  process.exit(kody.some(Boolean) ? 1 : 0);
}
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

if (cast === 'ovladani') {
  // --- úvodní prolet: nesmí narazit do domu a musí skončit přesně u postavy ---
  over(await p.isVisible('#preskocit'), 'prolet začal a jde přeskočit');
  const let_ = await p.evaluate(() => {
    const { prolet, kamera, fyzika, h, ovladani } = hra, v = { nejbliz: 99, kde: '', skok: 0 }; let min = null, krok = null;
    prolet.priprav(true, h.poloha); prolet.bezi = true;
    for (let t = 0; t <= 15; t += 0.05) {
      prolet.t = t; kamera.obnov(0.05, h.poloha, ovladani); prolet.obnov(0, kamera.oko);
      const p = kamera.oko.position; fyzika.nactiOkoli(p.x, p.z, true);
      for (let i = 0; i < 26; i++) {
        const a = i * 2.4, y = 1 - (i + 0.5) / 13, r = Math.sqrt(1 - y * y), d = fyzika.volno({ x: p.x, y: p.y, z: p.z }, { x: Math.cos(a) * r, y, z: Math.sin(a) * r }, 20);
        if (t < 14.2 && d < v.nejbliz) { v.nejbliz = d; v.kde = `t=${t.toFixed(1)}`; }
      }
      // trhnutí = o kolik se mezi dvěma snímky změní rychlost
      if (min) { const k = min.distanceTo(p); if (krok !== null && t > 5) v.skok = Math.max(v.skok, Math.abs(k - krok)); krok = k; } min = p.clone();
    }
    fyzika.nactiOkoli(h.poloha.x, h.poloha.z, true); prolet.t = 0; kamera.skoc(h.poloha);
    return v;
  });
  over(let_.nejbliz > 2, `prolet se domům vyhne (nejblíž ${let_.nejbliz.toFixed(1)} m, ${let_.kde})`);
  over(let_.skok < 0.5, `prolet netrhá (nejvíc ${let_.skok.toFixed(2)} m)`);
  await p.tap('#preskocit');
  over(await p.isVisible('#skok'), 'po přeskočení se hned hraje');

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
  // --- tři kamery ---
  const rezimy = [];
  for (let i = 0; i < 3; i++) { await p.tap('#kamera'); await p.waitForTimeout(1500); rezimy.push(await p.evaluate(() => [hra.kamera.rezim, +(hra.kamera.oko.position.y - hra.h.poloha.y).toFixed(1)])); }
  over(rezimy.map((r) => r[0]).join() === '1,2,0' && rezimy[0][1] > 12 && rezimy[1][1] > 30 && rezimy[2][1] < 8, `kamery se přepínají (výšky ${rezimy.map((r) => r[1]).join(', ')} m)`);

  // --- nastavení se použije i uloží ---
  await p.tap('#pauza'); await p.tap('#nastaveni-tl');
  await p.selectOption('#v-doba', 'noc'); await p.selectOption('#v-kvalita', 'nizka'); await p.check('#v-levak'); await p.tap('#nastaveni-zpet');
  over(await p.evaluate(() => document.documentElement.classList.contains('levak') && JSON.parse(localStorage['kaplice-nastaveni']).kvalita === 'nizka' && !hra.obloha.slunce.castShadow), 'nastavení se použije a uloží');
  await p.tap('#nastaveni-tl'); await p.uncheck('#v-levak'); await p.tap('#nastaveni-zpet');

  // --- uložení polohy ---
  await p.evaluate(() => hra.h.presun(-200, 30)); await p.evaluate(() => dispatchEvent(new Event('pagehide')));
  await p.reload(); await p.waitForSelector('#hrat:not([hidden])', { timeout: 60_000 });
  over(Math.hypot((await stav()).x + 200, (await stav()).z - 30) < 40, 'po znovuotevření pokračuje na stejném místě');
  over(await p.evaluate(() => Math.abs(hra.obloha.hodina - 22.5) < 0.5), 'zvolená denní doba platí i po novém spuštění');
  // --- bez internetu ---
  await p.waitForFunction(async () => (await caches.keys()).some((k) => k.startsWith('kaplice-')) && !!navigator.serviceWorker.controller, null, { timeout: 20_000 }).catch(() => {});
  await p.context().setOffline(true);
  over(await p.reload().then(() => p.waitForSelector('#hrat:not([hidden])', { timeout: 30_000 })).then(() => true, () => false), 'hra se otevře i bez internetu');
} else {
  await p.tap('#preskocit');
  over(await p.isVisible('#skok'), 'po přeskočení se hned hraje');

  await p.evaluate(() => hra.kreslic.setAnimationLoop(null));      // robot obraz nepotřebuje, takhle je mnohem rychlejší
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
  const beh = await p.evaluate(async (semeno) => {
    const { h, mapa, fyzika } = hra; let sem = semeno; const nah = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
    const v = { propad: [], vDome: [], zasek: [], nejdal: 0, metru: 0 };
    for (let kolo = 0; kolo < 35; kolo++) {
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
      // Ze žádného směru není vidět nebe = jsme zavření v domě. Přesah střechy nebo most nevadí.
      const o = { x: h.poloha.x, y: h.poloha.y + 1, z: h.poloha.z };
      if (!Array.from({ length: 24 }, (_, i) => { const a = i * 0.785, y = [0.2, 0.7, 2][i >> 3], d = Math.hypot(1, y); return fyzika.volno(o, { x: Math.cos(a) / d, y: y / d, z: Math.sin(a) / d }, 80); }).some((d) => d >= 79)) v.vDome.push([o.x | 0, o.z | 0]);
      // „Zasekl jsem se“ musí vždycky pomoct: aspoň jedním směrem se dá odejít.
      h.naUlici(); const z = h.poloha.clone(); let ven = 0;
      for (let k = 0; k < 8 && ven < 4; k++) { h.presun(z.x, z.z); for (let i = 0; i < 60; i++) h.krok(1 / 60, { x: Math.cos(k * 0.785), z: Math.sin(k * 0.785) }); ven = Math.max(ven, Math.hypot(h.poloha.x - z.x, h.poloha.z - z.z)); }
      if (ven < 4) v.zasek.push([z.x | 0, z.z | 0]);
      await new Promise((r) => setTimeout(r));
    }
    return v;
  }, Number(cast.split('-')[1]));
  console.log(`  robot naběhal ${(beh.metru / 1000).toFixed(1)} km`);
  over(beh.propad.length === 0, `nepropadl zemí ${beh.propad.slice(0, 5).join(' | ')}`);
  over(beh.vDome.length === 0, `neskončil v domě ${beh.vDome.join(' | ')}`);
  over(beh.zasek.length === 0, `z návratu na ulici se vždy dá odejít ${beh.zasek.join(' | ')}`);
  over(beh.nejdal < 40, `za okraj světa se dostal nejvýš ${beh.nejdal.toFixed(1)} m`);
}
over(chyby.length === 0, `konzole bez chyb ${chyby.join(' | ')}`);
await prohlizec.close();
process.exit(spatne ? 1 : 0);

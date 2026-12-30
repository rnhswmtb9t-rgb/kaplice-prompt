// Automatická zkouška hry v prohlížeči (potřebuje Playwright).
// Nejdřív: npm run build && npm run preview -- --port 4173, potom: npm test
// Běží v částech, čtyři najednou, aby netrvala dlouho.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cast as castMistnosti, POCET, zkusMistnost, zkusPrekryv } from './zkouska-mistnosti.mjs';
const cast = process.argv[2];
const ULICE = JSON.parse(readFileSync(new URL('./zkouska-ulice.json', import.meta.url)));      // nové ulice: trasy a místa pro volné běhání
if (!cast) {
  // Nejvýš čtyři najednou, další část začne, až se uvolní místo.
  const fronta = ['prujezd', 'silnice', 'pozar', 'stovka', 'golf', 'vnitrky', 'podniky', 'bar', 'hospoda', 'kino', 'procedury', 'strih', 'markety', 'linka', ...Array.from({ length: POCET }, (_, i) => `mistnosti-${i + 1}`), 'satnik', 'ucty', 'zebricek', 'koza', 'liga', 'svetlo', 'svatba', 'kotlina', 'mise', 'lide', 'nastroje', 'mobil', 'chodci', 'jizda', 'robot-7', 'robot-99', 'ovladani', 'namesti', 'mista', 'dvur', 'skoly', 'linecka', 'budejovicka', 'kostelni', 'domovy', 'skolni', 'oval', 'pumpa', 'belidlo', 'sumavska', 'siroka', 'pivovarska', ...Object.keys(ULICE)], kody = [];
  const spust = (c) => new Promise((hotovo) => { const od = Date.now(); spawn(process.execPath, [process.argv[1], c], { stdio: 'inherit' }).on('exit', (kod) => { console.log(`  (${c}: ${((Date.now() - od) / 1000).toFixed(0)} s)`); hotovo(kod); }); });
  await Promise.all(Array.from({ length: 4 }, async () => { while (fronta.length) kody.push(await spust(fronta.shift())); }));
  process.exit(kody.some(Boolean) ? 1 : 0);
}
// Projede autem E55, Bělidlo a uličky u náměstí oběma směry: nikde ve vozovce ho nesmí nic zastavit.
if (cast === 'prujezd') {
  const kam = join(mkdtempSync(join(tmpdir(), 'prujezd-')), 'v.json'), kod = await new Promise((f) => spawn(process.execPath, [fileURLToPath(new URL('./projed-ulice.mjs', import.meta.url)), fileURLToPath(new URL('./zkouska-prujezd.json', import.meta.url)), kam, 'auto'], { stdio: 'inherit' }).on('exit', f));
  const v = kod ? { m: 0, nal: [] } : JSON.parse(readFileSync(kam, 'utf8')), zle = v.nal.filter((q) => q.ztrata > 3 && q.v > 6), ok = v.m > 12_000 && !zle.length;
  console.log(ok ? '✓' : '✗', `auto projede E55, Bělidlo a uličky u náměstí bez zastavení (${(v.m / 1000).toFixed(1)} km) ${zle.slice(0, 8).map((q) => `${q.jmeno || q.druh} [${q.x}, ${q.y}] −${q.ztrata} m/s`).join('; ')}`); process.exit(ok ? 0 : 1);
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

await p.goto(`${adresa}?ladeni${cast === 'ucty' ? '&vitej' : ''}`);
await p.waitForSelector('#hrat:not([hidden])', { timeout: 60_000 });
if (cast === 'ucty') { over(await p.isVisible('#kdo'), 'po otevření se hra nejdřív zeptá, kdo hraje'); await p.tap('#kdo-dal'); over(await p.isVisible('#kdo') && /Bez jména/.test(await p.textContent('#kdo-zprava')), 'bez jména to dál nejde'); await p.fill('#kdo-jmeno', 'kur.v4'); await p.tap('#kdo-dal'); over(await p.isVisible('#kdo') && /jinou/.test(await p.textContent('#kdo-zprava')), 'sprostá přezdívka neprojde'); await p.fill('#kdo-jmeno', 'Franta'); await p.tap('#kdo-dal'); over(!(await p.isVisible('#kdo')) && await p.isVisible('#hrat') && /Franta/.test(await p.textContent('#uvod-hrac')), 'se jménem se dostanu na Jdu ven'); }
await p.tap('#hrat');

if (['vnitrky', 'podniky', 'bar', 'hospoda', 'kino', 'procedury', 'strih', 'markety'].includes(cast) || cast.startsWith('mistnosti-')) {
  await p.tap('#preskocit'); await p.evaluate(() => { if (window.hra) hra.pozar.za = 1e9; });
  const cekej = (ms) => p.waitForTimeout(ms), stav = () => p.evaluate(() => { const v = hra.vnitrky; return { kde: v.kde?.id ?? null, mince: hra.prusvih.mince, veci: { ...v.nakup.veci }, y: hra.h.poloha.y }; }), kousek = (id, ms = 3000) => p.waitForSelector(id, { timeout: ms }).then(() => true, () => false);
  const jdi = (x, z, u = 0) => p.evaluate(([x, z, u]) => { const q = hra.vnitrky.uvnitr.pokoj.stred; hra.ovladani.pust(); hra.h.postav(q.x + x, 400.05, q.z + z); hra.h.natoceni = u; }, [x, z, u]);
  const keDverim = async () => { const [x, z] = await p.evaluate(() => { const q = hra.vnitrky.uvnitr.pokoj; return [q.dvere, q.h / 2 - 0.6]; }); await jdi(x, z); };
  p.setDefaultTimeout(8000); const napis = (re) => p.waitForFunction((t) => { const e = document.getElementById('dvere-tl'); return !e.hidden && new RegExp(t).test(e.textContent); }, re, { timeout: 9000 }).then(() => true, () => false);
  const MIST = cast.startsWith('mistnosti-') ? castMistnosti(+cast.slice(10)) : [], DVERE = MIST.length ? MIST.map((d) => [d.id, d.dvere.x, d.dvere.z]) : cast === 'vnitrky' ? [['alfred', -727.3, 435.8], ['potraviny', -22.1, -25.4], ['kavarna', 58.2, 61.7]] : cast === 'markety' ? [['levik', -504.09, -223.09], ['halir', -619.85, -232.36]] : cast === 'bar' ? [['bar', -17.38, 40.75]] : cast === 'strih' ? [['strih', -121.1, -110]] : cast === 'hospoda' ? [['hospoda', -385.6, -236.38]] : cast === 'kino' ? [['bistro', -245.03, 130.58]] : cast === 'procedury' ? [['lazne', -124.8, -307.22]] : [['hotel', 65.4, 65.9], ['benzinka', -761.2, 373.7], ['telocvicna', -671.6, -41.6]];
  const ROBOT = () => {      // robot chodí náhodně po místnosti
      const { h, vnitrky } = hra, p = vnitrky.uvnitr.pokoj, v = { ven: 0, zasekl: [], pole: new Set() };
      for (let s0 = 3; s0 < 11; s0++) { vnitrky.keDverim(); let s = s0, stoji = 0; const nah = () => (s = (s * 16807) % 2147483647) / 2147483647;
        for (let i = 0; i < 250; i++) { const u = nah() * 6.28, ox = h.poloha.x, oz = h.poloha.z; for (let k = 0; k < 40; k++) h.krok(1 / 60, { x: Math.sin(u) * 0.62, z: Math.cos(u) * 0.62 }); const q = p.uvnitr(h.poloha); if (Math.abs(q.x) > p.s / 2 || Math.abs(q.z) > p.h / 2 || h.poloha.y < 399.8) v.ven++; stoji = Math.hypot(h.poloha.x - ox, h.poloha.z - oz) < 0.05 ? stoji + 1 : 0; if (stoji > 14) { v.zasekl.push(`${q.x.toFixed(1)},${q.z.toFixed(1)}`); break; } v.pole.add(`${Math.round(q.x / 2)},${Math.round(q.z / 2)}`); } }
      return { ven: v.ven, poli: v.pole.size, zasekl: v.zasekl.join(' ') };
  };
  for (const [id, x, z] of DVERE) {
    // Ke dveřím se dá dojít z ulice pěšky
    const doslo = await p.evaluate(([x, z]) => { const { h, fyzika, mapa } = hra; fyzika.nactiOkoli(x, z, true); let nej = 99; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, sx = x + Math.sin(a) * 5, sz = z + Math.cos(a) * 5; if (!fyzika.jeVolno(sx, mapa.vyska(sx, sz) + 0.1, sz)) continue; h.presun(sx, sz); for (let k = 0; k < 120; k++) { const d = Math.hypot(x - h.poloha.x, z - h.poloha.z); if (d < 0.5) break; h.krok(1 / 60, { x: (x - h.poloha.x) / d, z: (z - h.poloha.z) / d }); } nej = Math.min(nej, Math.hypot(x - h.poloha.x, z - h.poloha.z)); } h.presun(x, z); hra.kamera.skoc(h.poloha); return nej; }, [x, z]);
    over(doslo < 1.2, `${id}: ke dveřím se dá dojít (zbývá ${doslo.toFixed(1)} m)`);
    over(await napis('Vejít'), `${id}: u dveří je tlačítko Vejít`); await p.tap('#dvere-tl'); await p.waitForFunction((q) => hra.vnitrky.uvnitr && hra.vnitrky.kde?.id === q, id, { timeout: 9000 }).catch(() => {}); await cekej(300); over((await stav()).kde === id, `${id}: vešlo se dovnitř`);
    const r = await p.evaluate(ROBOT);
    over(!r.ven && !r.zasekl && r.poli > 6, `${id}: robot uvnitř nepropadl, nezasekl se a prošel ${r.poli} míst ${r.zasekl}`);
    const kresli = await p.evaluate(() => new Promise((h) => requestAnimationFrame(() => requestAnimationFrame(() => { const r = hra.kreslic.info.render; h({ c: r.calls, t: r.triangles }); })))); over(kresli.c <= 150 && kresli.t < 250_000, `${id}: uvnitř se kreslí málo (${kresli.c} volání, ${(kresli.t / 1000).toFixed(0)} tis. trojúhelníků)`);
    if (MIST.length) await zkusMistnost(p, over, MIST.find((d) => d.id === id));
    await keDverim(); over(await napis('Odejít'), `${id}: u dveří je tlačítko Odejít`); await p.tap('#dvere-tl'); await cekej(700); const po = await stav(); over(po.kde === null && po.y < 200, `${id}: vyšlo se zpátky ven`);
  }
  if (cast === 'mistnosti-1') await zkusPrekryv(p, over);
  if (MIST.length) { over(!chyby.length, `konzole bez chyb ${chyby.join(' | ')}`); await prohlizec.close(); process.exit(spatne ? 1 : 0); }
  if (cast !== 'vnitrky' && !MIST.length) {
    const klik = async (re) => { const je = await napis(re); if (je) await p.tap('#dvere-tl'); return je; }, v = (f) => p.evaluate(f), volno = () => v(() => hra.fyzika.jeVolno(hra.h.poloha.x, hra.h.poloha.y + 0.05, hra.h.poloha.z));
    const vstavani = () => v(() => { const q = hra.vnitrky.uvnitr, { h, fyzika } = hra; return q.pokoj.mista.filter((m) => m.r === 1.1 && /edn|osad/.test(m.text() ?? '')).map((m) => { m.udelej(); q.vstan(); return fyzika.jeVolno(h.poloha.x, h.poloha.y + 0.05, h.poloha.z) && h.poloha.y > 399.9; }); });
    const mistnost = async (id) => { const r = await v(ROBOT), s = await vstavani(); over(!r.ven && !r.zasekl && r.poli > 4 && s.every(Boolean), `${id}: robot prošel ${r.poli} míst, vstát jde ze všech ${s.length} míst ${r.zasekl}`); };
    if (cast === 'podniky') {
    // hotel: pokoj, výtah, spaní
    await v(() => { hra.prusvih.mince = 60; hra.vnitrky.vejdiHned('hotel'); }); await jdi(2.1, -3.9); await klik('4. patra'); await cekej(700); over((await v(() => hra.vnitrky.uvnitr.jmeno)) === undefined, 'bez kartičky výtah nejede');
    await jdi(-1.9, -1.8); await klik('recepcí'); await kousek('#rozhovor:not([hidden])'); await p.tap('#rozhovor-volby button'); await cekej(150); await p.tap('#rozhovor-volby button'); over((await stav()).mince === 48, 'pokoj v hotelu je zaplacený'); await jdi(2.1, -3.9); await klik('4. patra'); await cekej(800); over((await v(() => hra.vnitrky.uvnitr.jmeno)) === 'Pokoj 401', 'výtah vyjede do pokoje');
    await mistnost('pokoj 401'); await v(() => { hra.obloha.hodina = 21; }); await jdi(1.75, -1.4); await klik('Skákat'); const skok = await v(() => new Promise((f) => { let m = 0, n = 0; const t = () => { m = Math.max(m, hra.h.poloha.y - 400); if (++n < 60) requestAnimationFrame(t); else f(m); }; t(); })); over(skok > 1, `na posteli se skáče (${skok.toFixed(1)} m)`);
    await jdi(-1.35, -1.6); await klik('Vyspat'); await cekej(800); over(Math.abs(await v(() => hra.obloha.hodina) - 7) < 0.2, 'po vyspání je ráno'); await keDverim(); await klik('Sjet'); await cekej(800); over(await v(() => !hra.vnitrky.uvnitr.jmeno && hra.vnitrky.kde.id === 'hotel') && await volno(), 'výtah sjede zpátky do haly'); await mistnost('hala hotelu');
    // benzinka: párek a nákup do batohu
    await v(() => { hra.vnitrky.venHned(); hra.vnitrky.vejdiHned('benzinka'); }); await jdi(2.3, -1.1); await klik('Objednat'); await kousek('#regal'); await p.tap('.zbozi[data-id=parek] button'); await jdi(-4.3, 1.5); await klik('Sednout'); for (let i = 0; i < 3; i++) { await klik('Kousnout'); await cekej(1300); } over(await v(() => !hra.vnitrky.uvnitr.ma), 'párek je snědený'); await p.tap('#vstat-tl'); await cekej(200); over(await volno(), 'z barové židle se dá slézt');
    await jdi(-3.6, -2.9); await klik('lednici'); await kousek('#regal'); await p.tap('.zbozi[data-id=bzuc] button'); over(await v(() => hra.vnitrky.nakup.veci.bzuc === 1), 'BZUČ z lednice je v batohu'); await p.tap('#regal-zavri'); await mistnost('benzinka');
    // tělocvična: hody ze všech míst, vedle, smeč, tribuna
    await v(() => { hra.vnitrky.venHned(); hra.vnitrky.vejdiHned('telocvicna'); }); await jdi(0, -7.9); await klik('Vzít míč'); await jdi(6, 1); over(await klik('Mířit') && await kousek('#merak:not([hidden])') && await klik('Hodit'), 'v tělocvičně se dá vzít míč, mířit a hodit');
    const hody = await v(() => { const t = hra.vnitrky.uvnitr, m = t.mic, zkus = (x, z, chyba) => { const V = m.p.clone().set(x, 2, z), k = x > 0 ? { x: 12.1, z: -1.8, ven: 1 } : { x: -12.1, z: -1.8, ven: -1 }; m.hod(V, k, chyba, 0); for (let i = 0; i < 240; i++) if (m.krok(1 / 60)) return 1; return 0; }; let dobre = 0, spatne = 0, n = 0; for (const x of [-10, -7, -3, 3, 6, 9.5]) for (const z of [-8, -4, -1.8, 2, 5]) { n++; dobre += zkus(x, z, 0.02); spatne += zkus(x, z, 1.1); } return { dobre, spatne, n }; }); over(hody.dobre === hody.n && hody.spatne < 4, `hod v zeleném padne vždycky, mimo skoro nikdy (${hody.dobre}/${hody.n}, mimo ${hody.spatne})`);
    await v(() => { const t = hra.vnitrky.uvnitr; t.hozeno = null; t.serie = 0; t.body = 0; t.vezmi(); }); await jdi(9.9, -1.8); await klik('Smeč'); await cekej(1300); over(await v(() => hra.vnitrky.uvnitr.body === 2), 'smeč z trampolíny platí'); await v(() => { const t = hra.vnitrky.uvnitr; t.drzi = false; t.mic.leti = true; t.mic.p.set(-10, 1, -8); }); await jdi(3, 6.6); await klik('Sednout'); await cekej(200); over(await v(() => hra.vnitrky.uvnitr.sedi.y >= 0.4), 'na tribunu se dá sednout'); await p.tap('#vstat-tl'); await cekej(200); over(await v(() => hra.h.poloha.y > 400.2), 'z tribuny se dá vstát'); await mistnost('tělocvična');
    }
    // bar: koktejl do gauče, jiná písnička, tanec, zalévání
    if (cast === 'bar') { await v(() => { hra.prusvih.mince = 30; hra.vnitrky.vejdiHned('bar'); }); await jdi(-3.4, -1.1); await klik('Objednat'); await kousek('#regal'); await p.tap('.zbozi[data-id=tukan] button'); await jdi(-3.8, 3.6); await klik('gauče'); for (let i = 0; i < 3; i++) { await klik('Upít'); await cekej(1300); } over(await v(() => !hra.vnitrky.uvnitr.ma && hra.prusvih.mince === 23 && !(hra.h.pivo > 0)), 'nealko koktejl je dopitý a hlava čistá'); await p.tap('#vstat-tl'); await cekej(200); over(await volno(), 'z gauče se dá vstát');
    await jdi(4.6, -1.9); await klik('písničku'); await cekej(700); over(await v(() => hra.vnitrky.uvnitr.hudba.skladba === 1 && hra.vnitrky.uvnitr.hudba.krok > 0), 'DJ pustí jinou skladbu'); await jdi(4.6, 0.9); await klik('Tancovat'); await cekej(200); over(await v(() => hra.postava.gesto?.typ === 'tanec'), 'na parketu se tancuje'); await jdi(-6.1, 0.6); over(await klik('Zalít'), 'stěna z rostlin se dá zalít'); await mistnost('bar'); }
    if (cast === 'hospoda') {      // pivo u stolu, pes, šipky: míření, síla, pravidla 501, celá hra se soupeřem
      await v(() => { localStorage.removeItem('kaplice-sipky'); hra.sipky.p = { vyhry: {}, nej: 0, rezim: 'lojza', naDvojku: true, hra: null }; hra.prusvih.mince = 30; hra.vnitrky.vejdiHned('hospoda'); }); await jdi(-2.9, -1.4); await klik('Objednat'); await kousek('#regal'); await p.tap('.zbozi[data-id=desitka] button'); await jdi(-0.7, 3.4); await klik('Přisednout'); for (let i = 0; i < 4; i++) { await klik('Napít'); await cekej(1300); } over(await v(() => !hra.vnitrky.uvnitr.ma && hra.prusvih.mince === 26 && hra.h.pivo > 60), 'pivo je dopité u stolu, stálo 4 mince a chvíli se neřídí'); await p.tap('#vstat-tl'); await cekej(200); over(await volno(), 'od stolu se dá vstát');
      await jdi(5.35, 2.1); over(await klik('Podrbat'), 'Škvarka jde podrbat'); await jdi(1.75, -3.1); over(await klik('kýble'), 'dá se kouknout do kýble'); await mistnost('hospoda');
      await v(() => { hra.h.pivo = 0; }); await jdi(3.55, -1.8); await klik('šipky'); over(await kousek('#sipky-karta:not([hidden])') && await v(() => hra.sipky.otevreny && document.querySelectorAll('.sipky-souperi button').length === 5), 'u terče se otevřou šipky s výběrem soupeře');
      const v2 = () => v(() => { const e = document.getElementById('sipky-karta'), r = e.getBoundingClientRect(); return e.scrollHeight <= e.clientHeight + 1 && r.top >= 0 && r.bottom <= innerHeight; }); over(await v2(), 'úvodní karta se vejde na výšku'); await p.setViewportSize({ width: 844, height: 390 }); await cekej(200); over(await v2(), 'úvodní karta se vejde i na šířku'); await p.setViewportSize({ width: 390, height: 844 }); await cekej(200);
      await p.tap('.sipky-souperi [data-id=lojza]'); await cekej(200); const z0 = await v(() => ({ ...hra.sipky.zamer })); await v(() => { const e = document.getElementById('sipky-platno'), t = (n, x, y) => e.dispatchEvent(new PointerEvent(n, { clientX: x, clientY: y, pointerId: 77, bubbles: true })); e.setPointerCapture = () => {}; t('pointerdown', 150, 400); for (let i = 1; i <= 10; i++) t('pointermove', 150 + i * 4, 400 - i * 6); t('pointerup', 190, 340); }); const z1 = await v(() => ({ ...hra.sipky.zamer })); over(z1.x > z0.x + 20 && z1.y > z0.y + 35, `tah prstu míří do stran i nahoru (o ${(z1.x - z0.x).toFixed(0)} a ${(z1.y - z0.y).toFixed(0)} mm)`);
      await p.tap('#sipky-tl'); await cekej(120); const s1 = await v(() => [hra.sipky.stav, hra.sipky.sila]); await cekej(250); over(s1[0] === 'sila' && await v(`Math.abs(hra.sipky.sila - ${s1[1]}) > 0.1`) && (await p.textContent('#sipky-tl')) === 'Hodit!', 'po zamíření jezdí měřák síly'); await p.tap('#sipky-tl'); await p.waitForFunction(() => hra.sipky.zapas.hody.length === 1, null, { timeout: 6000 }).catch(() => {}); over(await v(() => hra.sipky.zapas.hody.length === 1), 'klepnutí šipku hodí a zapíše');
      const kam = await v(() => { const q = hra.sipky, hod = (sila) => { let s = 0; for (let i = 0; i < 30; i++) { q.stav = 'sila'; q.zamer = { x: 0, y: 0 }; q.hod(sila); s += q.leti.kam.y; q.leti = null; } return s / 30; }; const a = [hod(0), hod(-0.8), hod(0.8)]; q.zacni('sam'); return a; }); over(Math.abs(kam[0]) < 3 && kam[1] < -60 && kam[2] > 40, `slabý hod spadne níž, silný letí výš (${kam.map((q) => q.toFixed(0)).join(', ')} mm)`);
      // Pravidla: přehoz, zbylá jednička, konec bez dvojky a konec dvojkou
      const prav = await v(() => { const q = hra.sipky, bod = (c, n) => { const u = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5].indexOf(c) / 10 * Math.PI, r = n === 3 ? 102 : n === 2 ? 163 : 133; return { x: Math.sin(u) * r, y: Math.cos(u) * r }; }, zkus = (zbyva, ...hody) => { q.zacni('sam'); q.zapas.ted.zbyva = zbyva; q.zapas.pred = zbyva; for (const [c, n] of hody) { if (q.zapas.stav !== 'dal') break; q.dopad(bod(c, n)); } return `${q.zapas.stav} ${q.zapas.ted.zbyva}`; }; return [zkus(501, [20, 3], [20, 3], [20, 3]), zkus(30, [20, 1], [20, 1]), zkus(21, [20, 1]), zkus(20, [20, 1]), zkus(40, [20, 2]), zkus(41, [1, 1], [20, 2]), zkus(501, [5, 1], [19, 3], [7, 2])]; });
      over(prav.join() === 'kolo 321,prehoz 30,prehoz 21,prehoz 20,vyhra 0,vyhra 0,kolo 425', `pravidla 501 sedí (${prav.join(', ')})`);
      // Celá hra: hráč míří podle rady a občas netrefí zelenou, Lojza hází po svém
      const cela = await v(() => { const q = hra.sipky; q.zacni('lojza'); const m = hra.prusvih.mince; let n = 0, kol = 0; for (; n < 60000 && q.stav !== 'konec'; n++) { if (q.stav === 'miri') { const t = q.tip ?? { cislo: 20, nas: 1 }, u = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5].indexOf(t.cislo) / 10 * Math.PI, r = t.cislo === 25 ? 0 : t.nas === 3 ? 102 : t.nas === 2 ? 163 : 133; q.zamer = { x: Math.sin(u) * r, y: Math.cos(u) * r }; q.stisk(); q.hod((Math.random() - 0.5) * 0.4); kol++; } q.snimek(0.05); } const z = q.zapas; return { stav: q.stav, sipek: z.hraci[0].sipek, lojza: z.hraci[1].zbyva, muj: z.hraci[0].zbyva, mince: hra.prusvih.mince - m, ulozeno: JSON.parse(localStorage.getItem('kaplice-sipky')), kol }; });
      over(cela.stav === 'konec' && (cela.muj === 0 || cela.lojza === 0) && (cela.muj ? cela.mince === 0 : cela.mince >= 14 && cela.ulozeno.vyhry.lojza === 1 && cela.ulozeno.nej === cela.sipek) && cela.ulozeno.hra === null, `celá hra s Lojzou doběhla (moje šipky ${cela.sipek}, zbývá ${cela.muj} : ${cela.lojza}, mince +${cela.mince})`); over(await p.isVisible('#sipky-karta') && await v2(), 'výsledek se vejde na obrazovku');
      // Odejít uprostřed hry a vrátit se k ní
      await v(() => { const q = hra.sipky; q.zacni('zdena'); q.zapas.ted.zbyva = 381; q.zapas.pred = 381; q.zapas.dalsi(); q.zapas.dalsi(); q.kolo(); }); await p.tap('#sipky-konec'); await cekej(200); over(await v(() => !hra.sipky.otevreny && !!hra.vnitrky.uvnitr) && await p.isVisible('#dvere-tl'), 'z šipek se dá odejít zpátky do hospody'); await klik('šipky'); await cekej(700); over(await v(() => hra.sipky.stav === 'start'), 'karta se otevřením neproklepne'); await p.tap('#sipky-karta .zluta'); await cekej(200); over(await v(() => hra.sipky.zapas.ted.zbyva === 381 && hra.sipky.stav === 'miri' && hra.sipky.zapas.hraci[1].jmeno === 'Paní Zdena'), 'rozehraná hra pokračuje, kde skončila');
      const houpe = await v(() => { const q = hra.sipky, mer = (pivo) => { hra.h.pivo = pivo; q.drzi = 0; let m = 0; for (let i = 0; i < 120; i++) { q.stav = 'miri'; q.snimek(0.04); m = Math.max(m, Math.hypot(q.ruka.x, q.ruka.y)); } hra.h.pivo = 0; return m; }; return [mer(0), mer(180)]; }); over(houpe[0] < 12 && houpe[1] > houpe[0] * 1.7, `po pivu se ruka houpe víc (${houpe.map((q) => q.toFixed(0)).join(' a ')} mm)`); await v(() => { hra.sipky.zavri(); localStorage.removeItem('kaplice-sipky'); });
    }
    if (cast === 'strih') {      // matcha u stolku, výběr účesu, stříhání, placení a zamčené střihy
      await v(() => { for (const k of ['kaplice-holic', 'kaplice-postava']) localStorage.removeItem(k); hra.prusvih.mince = 30; hra.vnitrky.vejdiHned('strih'); }); await jdi(-3.9, -1.4); await klik('Objednat'); await kousek('#regal'); await p.tap('.zbozi[data-id=travnik] button'); await jdi(-1.24, 1.3); await klik('Posadit'); for (let i = 0; i < 3; i++) { await klik('Upít'); await cekej(1300); } over(await v(() => !hra.vnitrky.uvnitr.ma && hra.prusvih.mince === 21 && hra.h.bonus > 20), 'matcha je dopitá, stála 9 mincí a nohy běží'); await p.tap('#vstat-tl'); await cekej(200); over(await volno(), 'od stolku se dá vstát');
      const hlava = () => v(() => ({ strih: hra.satnik.vzhled.strih, vlasy: hra.satnik.vzhled.vlasy, vous: hra.satnik.vzhled.vous, mince: hra.prusvih.mince, ulozeno: JSON.parse(localStorage.getItem('kaplice-postava') ?? '{}').strih })), dostrihano = () => p.waitForFunction(() => !hra.vnitrky.uvnitr.stoji, null, { timeout: 30000 }).then(() => true, () => false), kUchu = async () => { await jdi(2.9, -1.2); return klik('ostříhat'); };
      await v(() => { hra.satnik.vzhled.pokryvka = 'ksiltovka'; hra.satnik.obleceni(); }); const pred = await hlava(); await kUchu(); over(await p.isVisible('#satnik-panel') && await p.isDisabled('#satnik-hotovo'), 'v křesle se otevře výběr a bez změny se nestříhá'); await p.tap('[data-v="strih:mulet"]'); over((await hlava()).ulozeno !== 'mulet' && /zdarma/.test(await p.textContent('#satnik-hotovo')), 'zkoušení účesů se neukládá a první střih je zdarma');
      for (const vp of [{ width: 844, height: 390 }, { width: 390, height: 844 }]) { await p.setViewportSize(vp); await cekej(250); over(await v(() => ['#satnik-hotovo', '#satnik-nahoda', '#satnik-zalozky [data-id=zpet]'].every((q) => { const r = document.querySelector(q).getBoundingClientRect(); return r.height >= 44 && r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight; })), `tlačítka holiče se vejdou na ${vp.width} × ${vp.height}`); }
      await p.tap('#satnik-zalozky [data-id=zpet]'); await cekej(200); const zpet = await hlava(); over(zpet.strih === pred.strih && zpet.mince === pred.mince && await v(() => hra.satnik.vzhled.pokryvka === 'ksiltovka' && !hra.vnitrky.uvnitr.sedi) && await volno(), 'rozmyslet si to nic nestojí a vrátí původní hlavu i čepici');
      await kUchu(); await p.tap('[data-v="strih:mulet"]'); await p.tap('[data-v="vlasy:#a5cc5e"]'); await p.tap('[data-v="vous:knize"]'); await p.tap('#satnik-hotovo'); await cekej(300); over(await v(() => !!hra.vnitrky.uvnitr.stoji && document.getElementById('dvere-tl').hidden && document.getElementById('vstat-tl').hidden), 'při stříhání se nedá utéct'); over(await dostrihano(), 'stříhání doběhne'); let po = await hlava(); over(po.strih === 'mulet' && po.vlasy === '#a5cc5e' && po.vous === 'knize' && po.ulozeno === 'mulet' && po.mince === 21 && await v(() => hra.satnik.vzhled.pokryvka === 'zadna'), 'nový účes, barva i vousy zůstanou a jsou uložené'); await cekej(200); await p.tap('#vstat-tl'); await cekej(200); over(await volno(), 'z křesla se dá vstát');
      await kUchu(); await p.tap('[data-v="strih:fade"]'); await p.tap('#satnik-hotovo'); await cekej(300); over((await hlava()).mince === 9, 'druhý střih stojí 12 mincí'); await v(() => hra.vnitrky.venHned()); po = await hlava(); over(po.strih === 'fade' && await v(() => !hra.vnitrky.uvnitr), 'když se při stříhání odejde, účes je hotový');
      await v(() => hra.vnitrky.vejdiHned('strih')); await kUchu(); await p.tap('[data-v="strih:vlny"]'); await p.tap('#satnik-hotovo'); over(await p.isVisible('#satnik-panel') && /12/.test(await p.textContent('#satnik-rada')) && (await hlava()).mince === 9, 'bez mincí se nestříhá'); await p.tap('#satnik-zalozky [data-id=zpet]'); await cekej(200); over((await hlava()).strih === 'fade', 'zůstal poslední zaplacený střih');
      await v(() => { hra.vnitrky.venHned(); hra.satnik.otevri(); }); await p.tap('#satnik-zalozky [data-id=vlasy]'); await p.tap('[data-v="strih:dredy"]'); over((await hlava()).strih === 'fade' && /Fáďa/.test(await p.textContent('#satnik-rada')), 'doma jsou neostříhané střihy zamčené a hra řekne, kdo je umí'); await p.tap('[data-v="strih:mulet"]'); over((await hlava()).strih === 'mulet', 'jednou zaplacený střih jde nasadit i doma'); await p.tap('#satnik-hotovo'); await v(() => hra.vnitrky.vejdiHned('strih')); await mistnost('strih'); await v(() => { localStorage.removeItem('kaplice-holic'); hra.vnitrky.venHned(); });
    }
    if (cast === 'procedury') {      // lázně: všech šest razítek, pití na lehátku, odměna
      await v(() => { localStorage.removeItem('kaplice-lazne'); hra.prusvih.mince = 30; hra.vnitrky.vejdiHned('lazne'); hra.vnitrky.uvnitr.razitka.clear(); }); const ma = (co) => v(`hra.vnitrky.uvnitr.razitka.has('${co}')`), pusVstat = async () => { await p.tap('#vstat-tl'); await cekej(250); };
      await jdi(3.4, -5.1); await klik('pramen'); over(await ma('pramen'), 'z pramene se dá napít'); await jdi(8.6, -2); await klik('vířivky'); await cekej(200); over(await klik('bublin') && await ma('virivka'), 've vířivce se sedí a bublá'); await pusVstat(); over(await volno(), 'z vířivky se dá vylézt');
      await jdi(-4.9, -3.7); await klik('kádě'); over(!(await ma('kad')), 'ledová káď bez sauny razítko nedá'); await jdi(-9.3, -4.9); await klik('sauny'); for (let i = 0; i < 3; i++) { await klik('Polít'); await cekej(150); } over(await ma('sauna'), 'sauna se rozpálí'); if (await v(() => !!hra.vnitrky.uvnitr.sedi)) await pusVstat(); over(await volno(), 'ze sauny se dá vyjít'); await jdi(-4.9, -3.7); await klik('kádě'); over(await ma('kad') && await v(() => hra.h.bonus > 30), 'po sauně ledová káď zrychlí nohy');
      await jdi(-1.3, -4.05); await klik('masírovat'); await p.waitForFunction(() => hra.vnitrky.uvnitr.razitka.has('masaz'), null, { timeout: 15000 }).catch(() => {}); over(await ma('masaz') && await v(() => hra.prusvih.mince === 24) && await volno(), 'masáž proběhne a stojí 6 mincí');
      // Do bazénu po schůdkách, plavat a zase ven, všechno po svých
      await jdi(-1.5, 2.1); const voda = await v(() => { const { h, vnitrky } = hra, q = vnitrky.uvnitr, b = q.pokoj; const k = (x, z, n) => { for (let i = 0; i < n; i++) h.krok(1 / 60, { x, z }); return b.uvnitr(h.poloha).x; }; const tam = k(0.62, 0, 260), plave = q.plave, zpet = k(-0.62, 0, 420); return { tam, plave, zpet, y: h.poloha.y - 400 }; }); over(voda.plave && voda.tam > 1 && voda.zpet < -1.2 && voda.y < 0.2, `po schůdkách do bazénu a zase ven (${voda.tam.toFixed(1)}, ${voda.zpet.toFixed(1)}, ${voda.y.toFixed(2)})`);
      await jdi(4, 2.1); await v(() => { hra.ovladani.klavesy?.clear?.(); }); await v(() => { const q = hra.vnitrky.uvnitr; hra.h.rychlost = 2; for (let i = 0; i < 60; i++) { hra.h.rychlost = 2; q.obnov(0.05); } }); over(await ma('bazen') && await v(() => hra.prusvih.mince === 44 && hra.vnitrky.uvnitr.razitka.size === 6), 'šest razítek přinese odměnu 20 mincí');
      await jdi(-8.9, 2.4); await klik('recepci'); await kousek('#regal'); await p.tap('.zbozi[data-id=caj] button'); await jdi(-2.9, -0.5); await klik('lehátko'); for (let i = 0; i < 3; i++) { await klik('Upít'); await cekej(1300); } over(await v(() => !hra.vnitrky.uvnitr.ma && hra.prusvih.mince === 40), 'čaj se dá vypít na lehátku'); await pusVstat(); over(await volno(), 'z lehátka se dá vstát'); over(await v(() => { const q = hra.vnitrky.uvnitr, { h, fyzika } = hra; return q.pokoj.mista.filter((m) => /lehátko|sauny|vířivky/.test(m.text() ?? '')).map((m) => { m.udelej(); q.vstan(); return fyzika.jeVolno(h.poloha.x, h.poloha.y + 0.05, h.poloha.z) && h.poloha.y > 399.9; }).filter(Boolean).length === 5; }), 'vstát jde ze všech lehátek, ze sauny i z vířivky'); await mistnost('lázně'); await v(() => { localStorage.removeItem('kaplice-lazne'); hra.vnitrky.venHned(); });
    }
    if (cast === 'kino') {      // bistro s jídlem i pitím, majitelé, kino a celý film
      await v(() => { hra.prusvih.mince = 40; hra.vnitrky.vejdiHned('bistro'); }); await jdi(-3.5, -1.3); await klik('Objednat'); await kousek('#regal'); await p.tap('.zbozi[data-id=polevka] button'); await jdi(-1.76, 2.6); await klik('Posadit'); for (let i = 0; i < 3; i++) { await klik('Upít'); await cekej(1300); } over(await v(() => !hra.vnitrky.uvnitr.ma && hra.prusvih.mince === 34), 'polévka se dá koupit a sníst u stolku'); await p.tap('#vstat-tl'); await cekej(200); over(await volno(), 'od stolku se dá vstát'); await mistnost('bistro');
      await jdi(2.2, -1.8); await klik('Matějem'); await kousek('#rozhovor:not([hidden])'); await v(() => { const { lide, mise } = hra; mise.rozhovor.zavri(); lide.pamet.potkal.matej = 3; }); await cekej(150); await klik('Matějem'); await cekej(150); await v(() => { const b = [...document.querySelectorAll('#rozhovor-volby button')].find((q) => /obchod/.test(q.textContent)); b?.click(); document.querySelector('#rozhovor-volby button').click(); }); over(await v(() => hra.lide.prosba?.kdo.id === 'matej'), 'Matěj zadá prosbu i uvnitř');
      await v(() => { hra.vnitrky.venHned(); }); await cekej(500); const tanec = await v(() => { const c = hra.lide.prosba.cil(), m = hra.prusvih.mince; hra.h.presun(c.x, c.z); hra.lide.gesta.udelej('tanec', true); return { m, d: Math.hypot(c.x + 245, c.z - 130.6) }; }); await p.waitForFunction(() => !hra.lide.prosba, null, { timeout: 15000 }).catch(() => {}); over(await v(() => !hra.lide.prosba && hra.lide.pamet.prosby.matej === 1) && tanec.d < 8, `tanec se odtančí venku před bistrem (${tanec.d.toFixed(1)} m od dveří) a prosba je splněná`); await v(() => hra.mise.rozhovor.zavri());
      await v(() => { hra.prusvih.mince = 10; hra.vnitrky.vejdiHned('bistro'); }); await jdi(4.2, -3.5); await klik('do kina'); await cekej(900); over((await stav()).kde === 'bistro' && await v(() => hra.vnitrky.uvnitr.jmeno === 'Kino'), 'z bistra se dá projít do kina'); await jdi(-4.7, 3.5); await klik('popcorn'); await kousek('#regal'); await p.tap('.zbozi[data-id=popcorn] button');
      await jdi(0.8, 2.6); await klik('sedadla'); await cekej(400); over(await v(() => hra.vnitrky.uvnitr.film.stav === 'bezi'), 'po usednutí začne film'); for (let i = 0; i < 3; i++) { await klik('Chroupat'); await cekej(1300); } over(await napis('Další záběr'), 'popcorn se sní a pak jde přeskočit záběr');
      const film = await v(() => { const k = hra.vnitrky.uvnitr, f = k.film, vety = new Set(), m = hra.prusvih.mince; f.pust(); let t = 0; for (; t < 400 && f.stav === 'bezi'; t += 0.1) { k.obnov(0.1); if (f.text) vety.add(f.text); } return { t, vet: vety.size, mince: hra.prusvih.mince - m, stav: f.stav, jmeno: [...vety].join(' ') }; }); over(film.stav === 'konec' && film.vet >= 20 && film.t < 200 && film.mince === 20, `film doběhl celý (${film.t.toFixed(0)} s, ${film.vet} vět) a za dokoukání jsou mince`);
      await v(() => { const k = hra.vnitrky.uvnitr; k.film.pust(); for (let i = 0; i < 40; i++) k.film.dal(); k.obnov(0.05); }); over(await v(() => hra.vnitrky.uvnitr.film.stav === 'konec'), 'film se dá celý proklikat'); await p.tap('#vstat-tl'); await cekej(300); await mistnost('kino'); await keDverim(); over(await napis('Zpátky'), 'z kina vede cesta zpátky do bistra'); await p.tap('#dvere-tl'); await cekej(800); over(await v(() => !hra.vnitrky.uvnitr.jmeno && !document.querySelector('#titulky').textContent), 'zpátky v bistru'); }
  } else {
  // --- nákup v supermarketu ---
  await p.evaluate(() => { hra.prusvih.mince = 60; hra.vnitrky.vejdiHned('alfred'); }); await jdi(-6.6, 2.2); await napis('Ovoce'); await p.tap('#dvere-tl'); over(await p.isHidden('#regal'), 'bez košíku se z regálu nebere');
  await jdi(-2.6, 4.7); await napis('Vzít košík'); await p.tap('#dvere-tl'); over(await p.isVisible('#kosik'), 'košík je v ruce');
  await jdi(-6.6, 2.2); await napis('Ovoce'); await p.tap('#dvere-tl'); await kousek('#regal'); const plus = (id) => p.tap(`.zbozi[data-id=${id}] button:last-child`), minus = (id) => p.tap(`.zbozi[data-id=${id}] button:first-child`); await plus('zeli'); await plus('jablko'); await plus('jablko'); await minus('jablko'); over(/2 ks · 9/.test(await p.textContent('#kosik')), `košík počítá (${await p.textContent('#kosik')})`);
  const sirka = await p.evaluate(() => [...document.querySelectorAll('.zbozi')].every((e) => e.scrollWidth <= e.clientWidth + 1 && [...e.querySelectorAll('button')].every((b) => b.offsetHeight >= 40 && b.offsetWidth >= 40))); over(sirka, 'zboží v nabídce nepřetéká a tlačítka jsou dost velká'); await p.tap('#regal-zavri');
  await keDverim(); await napis('Odejít'); await p.tap('#dvere-tl'); over(await kousek('#rozhovor:not([hidden])'), 'bez zaplacení dveře zapípají'); await p.tap('#rozhovor-volby button'); over((await stav()).kde === 'alfred', 'k pokladně se dá vrátit');
  await jdi(1.7, 4.4); await napis('Zaplatit'); await p.tap('#dvere-tl'); await kousek('#rozhovor:not([hidden])'); await p.tap('#rozhovor-volby button'); await cekej(200); let s = await stav(); over(s.mince === 51 && s.veci.zeli === 1 && s.veci.jablko === 1, `zaplaceno 9 mincí a nákup je v batohu (${JSON.stringify(s.veci)}, ${s.mince})`); await p.tap('#rozhovor-volby button');
  await p.evaluate(() => hra.ui.otevriMobil('batoh')); await p.tap('.vec[data-id=jablko] button'); s = await stav(); over(!s.veci.jablko && await p.isVisible('.snedeno'), 'jablko se dá v batohu sníst'); await p.evaluate(() => hra.ui.zavriMobil());
  over(await p.evaluate(() => JSON.parse(localStorage.getItem('kaplice-nakup')).zeli === 1), 'nákup se ukládá'); await p.evaluate(() => { hra.vnitrky.venHned(); hra.prusvih.mince = 3; hra.vnitrky.vejdiHned('alfred'); hra.vnitrky.uvnitr.kosik = ['slamak']; }); await jdi(1.7, 4.4); await napis('Zaplatit'); await p.tap('#dvere-tl'); await kousek('#rozhovor:not([hidden])'); await p.tap('#rozhovor-volby button'); s = await stav(); over(s.mince === 3 && !s.veci.slamak, 'bez mincí se nenakoupí');
  // --- kavárna ---
  await p.evaluate(() => { hra.vnitrky.venHned(); hra.prusvih.mince = 20; hra.vnitrky.vejdiHned('kavarna'); }); await jdi(-2.3, -1.5); await napis('Objednat'); await p.tap('#dvere-tl'); await kousek('#regal'); await p.tap('.zbozi[data-id=espreso] button'); s = await stav(); over(s.mince === 14, 'káva je zaplacená');
  await jdi(-0.7, 1.2); await napis('Posadit'); await p.tap('#dvere-tl'); over(await napis('Upít'), 'v kavárně se dá posadit'); await p.tap('#dvere-tl'); await cekej(1500); await p.tap('#dvere-tl'); await cekej(300); over(await p.evaluate(() => !hra.vnitrky.uvnitr.ma && hra.h.bonus > 20), 'káva je dopitá a nohy běží rychleji'); await p.tap('#vstat-tl'); await cekej(300);
  over(await p.evaluate(() => { const { h, vnitrky, fyzika } = hra; return !vnitrky.uvnitr.sedi && fyzika.jeVolno(h.poloha.x, h.poloha.y + 0.05, h.poloha.z); }), 'ze židle se dá vstát na volné místo');
  const vstavani = await p.evaluate(() => { const v = hra.vnitrky.uvnitr, { h, fyzika } = hra; return v.pokoj.mista.filter((m) => m.r === 1.1 && /edn|osad/.test(m.text() ?? "")).map((m) => { m.udelej(); v.vstan(); return fyzika.jeVolno(h.poloha.x, h.poloha.y + 0.05, h.poloha.z); }); }); over(vstavani.length === 4 && vstavani.every(Boolean), `vstát jde ze všech ${vstavani.length} míst`);
  const ulozeno = await p.evaluate(() => { dispatchEvent(new Event('pagehide')); return JSON.parse(localStorage.getItem('kaplice-poloha')); }); over(Math.hypot(ulozeno.x - 58.2, ulozeno.z - 61.7) < 0.1, 'po zavření hry uvnitř se příště začne před dveřmi');
  }
} else if (cast === 'koza' || cast === 'liga' || cast === 'svetlo' || cast === 'svatba') {
  // Čtyři mise, které zadává člověk slovem. Hra se krokuje ručně, aby zkouška nečekala.
  p.setDefaultTimeout(8000); await p.tap('#preskocit'); await p.evaluate(() => { if (window.hra) hra.pozar.za = 1e9; }); await p.evaluate(() => {
    const { h, mise, lide, nastroje, kamera, chodci, fyzika, ui, jizda } = hra; hra.kreslic.setAnimationLoop(null);
    hra.krok = (n) => { for (let i = 0; i < n; i++) { if (!ui.otevreno) { mise.krok(1 / 60); nastroje.krok(1 / 60); } mise.obnov(1 / 60, kamera.oko, true); lide.obnov(1 / 60, kamera.oko, true); nastroje.obnov(1 / 60, !ui.otevreno && !jizda.aktivni, ui.otevreno); if (mise.rozhovor.otevreny) return i; } return n; };
    hra.jdi = (x, z) => { h.presun(x, z); h.rychlost = 0; fyzika.nactiOkoli(x, z, true); };
    hra.tl = () => [...document.querySelectorAll('#rozhovor-volby button')]; hra.rekni = (re) => { const b = hra.tl().find((q) => re.test(q.textContent)); if (!b) return false; b.click(); return true; };
  });
  const id = cast, zad = await p.evaluate((q) => { const { mise, lide } = hra, z = mise.zadani(q), o = z.postava.osoba && lide.osoby.find((w) => w.d.id === z.postava.osoba); if (o) lide.pamet.potkal[o.d.id] = 1; const k = o ? o.f.doma : z.postava, v = { pred: !!mise.bezi }; hra.jdi(k.x + 1.6, k.z + 0.6); hra.krok(5); v.promluvit = !document.querySelector('#mluv').hidden; mise.promluv(); v.text = document.querySelector('#rozhovor-mista').textContent; if (z.postava.osoba) { hra.rekni(/Něco jiného/); hra.jinak = document.querySelector('#rozhovor-mista').textContent !== v.text && hra.tl().length >= 4; hra.rekni(new RegExp(z.pozvanka.slice(0, 9))); } let kroku = 0; while (!mise.bezi && kroku++ < 6) hra.tl()[0].click(); v.jinak = !z.postava.osoba || hra.jinak; v.kroku = kroku; v.bezi = mise.bezi?.zadani.id; return v; }, id);
  over(zad.promluvit && zad.text.length > 40 && zad.bezi === id && zad.kroku >= 3 && !zad.pred && zad.jinak, `misi ${id} zadá člověk slovem (${zad.kroku} odpovědi)`);
  if (cast === 'koza') {
    const v = await p.evaluate(() => {
      const { h, mise, mapa, jizda, scena } = hra, b = mise.bezi.beh, v = {}; v.zahradka = !mise.zahradka.bydli; hra.krok(3); v.naNamesti = Math.hypot(b.kde.x, b.kde.z) < 40 && b.koza.skupina.parent === scena; v.zeli = b.zeli.visible;
      const kde0 = b.kde.clone(); hra.jdi(b.kde.x + 6, b.kde.z); h.rychlost = 7; hra.krok(2); v.utika = b.stav === 'utika'; h.rychlost = 0; hra.krok(900); v.jinde = b.stav === 'ceka' && b.kde.distanceTo(kde0) > 10;
      hra.jdi(b.kde.x + 5, b.kde.z); h.rychlost = 2; hra.krok(30); v.pliz = b.stav === 'ceka'; hra.jdi(b.kde.x + 1.8, b.kde.z); hra.krok(3); v.jde = b.stav === 'jde';
      // cesta domů po hrubé trase: hráč jde, koza za ním; když se zastaví, vrátí se pro ni
      const cesta = [[60, 30], [110, 90], [130, 200], [140, 330], [146, 440], [150, 480], [158.5, 481]], pos = { x: h.poloha.x, z: h.poloha.z }; let kroku = 0, zastavek = 0, nej = 0, nezapomnel = 0; v.typy = new Set();
      while (cesta.length && kroku++ < 40000 && mise.bezi && b.stav !== 'doma') {
        const stoji = b.stav !== 'jde'; if (stoji && !b.videl) { b.videl = 1; zastavek++; v.typy.add(b.stav); if (zastavek === 2) { hra.krok(60 * 7); nezapomnel = b.sezrano; } } if (!stoji) b.videl = 0; const c = stoji ? [b.kde.x, b.kde.z] : cesta[0], dx = c[0] - pos.x, dz = c[1] - pos.z, d = Math.hypot(dx, dz); if (!stoji && d < 0.5) { cesta.shift(); continue; }
        if (d > 0.3) { pos.x += dx / d * Math.min(d, 7.2 / 60); pos.z += dz / d * Math.min(d, 7.2 / 60); } h.poloha.set(pos.x, mapa.vyska(pos.x, pos.z), pos.z); h.rychlost = 7; hra.krok(1); if (b.stav === 'jde') nej = Math.max(nej, Math.hypot(b.kde.x - pos.x, b.kde.z - pos.z));
      }
      v.zastavek = zastavek; v.nej = nej; v.snedla = nezapomnel; v.typy = [...v.typy]; hra.krok(1200); v.stav = b.stav; v.konec = document.querySelector('#rozhovor-mista').textContent; v.hvezd = mise.postup.koza?.hvezd; v.bydli = mise.zahradka.bydli; mise.rozhovor.zavri(); hra.krok(3); v.koza = mise.zahradka.koza.skupina.visible; v.uklid = !b.koza.skupina.parent && !hra.nastroje.nese; return v;
    });
    over(v.naNamesti && v.zahradka && v.zeli, 'koza se objeví na náměstí až po zadání a hráč nese zelí'); over(v.utika && v.jinde && v.pliz && v.jde, `koza před běžícím uteče, před plížícím ne (${v.utika}, ${v.jinde}, ${v.pliz}, ${v.jde})`); over(v.zastavek >= 6 && v.typy.length >= 2 && v.snedla === 1 && v.nej < 10, `cestou se zastavuje (${v.zastavek}×), bez dozoru něco sní (${v.snedla}) a jinak drží krok (${v.nej.toFixed(1)} m)`); over(v.stav === 'doma' && v.hvezd === 3 && /Kozí rohy/.test(v.konec) && v.bydli && v.koza && v.uklid, `koza dojde do zahrádky a zůstane tam (${v.stav}, ${v.hvezd} hvězdy, ${v.bydli}, ${v.koza}, ${v.uklid})`);
  } else if (cast === 'liga') {
    const v = await p.evaluate(() => {
      const { h, mise, nastroje, kamera } = hra, b = mise.bezi.beh, m = nastroje.micek, v = { brankari: [], auto: 0, rany: [] }; hra.jdi(131.2, 500.9); v.hokejka = nastroje.drzi === 'florbalka'; const mir = (o) => { const x = b.b.x + b.b.c * o, z = b.b.z - b.b.s * o; h.natoceni = kamera.uhel = Math.atan2(-(x - h.poloha.x), -(z - h.poloha.z)); };
      const cekej = () => { for (let i = 0; i < 2000 && (b.pauza > 0 || !m.drzim); i++) { hra.krok(1); if (b.auto.skupina.visible) v.auto++; if (mise.rozhovor.otevreny) return false; } return true; };
      hra.krok(200); hra.jdi(126, 500.9); cekej(); hra.krok(20); mir(0.5); m.strel(0.5, kamera.uhel); hra.krok(5); v.blizko = b.pokus === 0; hra.krok(200); hra.jdi(131.2, 500.9); m.dej();
      while (cekej() && b.pokus < 9) {
        if (!v.brankari.includes(b.kdo)) v.brankari.push(b.kdo); const pred = b.pokus, chybit = pred === 1; mir(0.6); hra.krok(b.kdo === 2 ? 90 : 1);
        if (chybit) { b.t = 0; for (let i = 0; i < 400 && Math.abs(b.bok) > 0.03; i++) hra.krok(1); mir(b.bok); } else if (b.kdo === 2) mir(-0.6); else { for (let i = 0; i < 400 && b.bok > -0.05; i++) hra.krok(1); mir(0.6); }
        m.strel(0.8, kamera.uhel); for (let i = 0; i < 400 && b.pokus === pred; i++) hra.krok(1); v.rany.push(b.goly);
      }
      hra.krok(400); v.goly = b.goly; v.text = document.querySelector('#rozhovor-mista').textContent; v.hvezd = mise.postup.liga?.hvezd; mise.rozhovor.zavri(); hra.krok(3); v.uklid = !m.brankar && !m.naGol && !b.auto.skupina.parent && !b.terc.parent; return v;
    });
    over(v.hokejka && v.blizko, 'liga: hokejka je v ruce a zblízka se střílet nesmí'); over(v.brankari.length === 3 && v.rany[1] === v.rany[0] && v.goly >= 7, `liga: tři brankáři, do brankáře gól není, vedle něj ano (${v.rany.join(' ')})`); over(v.auto > 60, `liga: projede auto (${v.auto} snímků)`); over(v.hvezd === 3 && /Dres/.test(v.text) && v.uklid, `liga: dres za tři hvězdy a po misi uklizeno (${v.hvezd}, ${v.uklid})`);
  } else if (cast === 'svatba') {
    const v = await p.evaluate(async () => {
      const { h, mise, mapa, jizda: J, fyzika, graf: G, scena, prusvih } = hra, Z = mise.zadani('svatba'), D = Z.zadani, v = { otresy: [], casy: {} }, auto = J.vozy.find((q) => q.typ === 'auto'), $ = (q) => document.querySelector(q), veci = scena.children.length; let b = mise.bezi.beh;
      // Robot řídí auto po trase, kterou mise ukazuje šipkami; zeptá se „hotovo?“ po každém kroku.
      const jed = async (hotovo, nejvic, sekund = 240) => { let zdi = 0, couva = 0, pokus = 0; for (let i = 0; i < 60 * sekund; i++) {
        if (i % 6 === 0) { fyzika.nactiOkoli(h.poloha.x, h.poloha.z); mise.obnov(0.1, hra.kamera.oko, true); } if (i % 900 === 0) { await new Promise((r) => setTimeout(r)); } const c = b.cil(); let cx = h.poloha.x, cz = h.poloha.z; if (c) { cx = c.x; cz = c.z; let s = 0, px = cx, pz = cz; px = h.poloha.x; pz = h.poloha.z; const dal = 4 + h.rychlost * 0.5; for (const k of mise.trasa.body.slice(1)) { s += Math.hypot(G.x[k] - px, G.z[k] - pz); px = G.x[k]; pz = G.z[k]; if (s > dal) { cx = px; cz = pz; break; } } }
        const dx = cx - h.poloha.x, dz = cz - h.poloha.z, cil = c ? Math.hypot(c.x - h.poloha.x, c.z - h.poloha.z) : 0, a = J.aktivni.v, r = Math.atan2(-dx, -dz) - a.uhel, od = Math.atan2(Math.sin(r), Math.cos(r)), max = cil < 7 ? 0 : Math.min(nejvic, 3 + cil * 0.45, Math.abs(od) > 0.45 ? 5 : 99);
        if (couva < 60) couva = a.v < 0.5 && max > 2 ? couva + 1 : 0; else if (++couva > 130 + (pokus % 4) * 40) { couva = 0; pokus++; }
        J.krok(1 / 60, couva > 60 ? { plyn: -1, zatacka: Math.sign(od) * (pokus % 3 === 2 ? -1 : 1), smyk: false, skok: false } : { plyn: a.v > max + 0.4 ? -0.7 : a.v < max ? 1 : 0, zatacka: Math.max(-1, Math.min(1, -od * 2.2)), smyk: false, skok: false });
        if (a.naraz > 5 && zdi < 0) { zdi = 0.6; mise.naraz(); v.otresy.push(`${h.poloha.x.toFixed(0)},${h.poloha.z.toFixed(0)}`); } zdi -= 1 / 60; mise.krok(1 / 60); if (hotovo() || !mise.bezi) return true; } return `${h.poloha.x.toFixed(0)},${h.poloha.z.toFixed(0)}`; };
      const vzbud = () => { let n = 0; while (b.stav === 'spi' && n++ < 40) { b.tlacitko()?.udelej(); hra.krok(14); } return n; }, stoj = () => { auto.v.v = 0; };
      // --- buzení ---
      v.auto = Math.hypot(auto.v.poloha.x - Z.auto[0], auto.v.poloha.z - Z.auto[1]) < 1; hra.jdi(Z.start.x, Z.start.z); hra.krok(3); v.tlacitko = !$('#mluv').hidden && $('#mluv').textContent; b.vzbud(); const bdi = b.bdi; hra.krok(120); v.usina = b.bdi < bdi; hra.krok(400); v.spi = b.stav === 'spi' && b.zbyva === D.cas; v.klepnuti = vzbud(); hra.krok(200); v.nastupuje = b.stav === 'nastupuje';
      J.nasedni(auto); hra.krok(400); v.sedi = b.stav === 'jede' && b.ozdoby.skupina.visible; v.svedek = Math.hypot(mise.figurka('svatba').doma.x - D.brana.x, mise.figurka('svatba').doma.z - D.brana.z) < 4;
      // --- pěšky a na kole to nejde ---
      J.vystup(); hra.krok(5); v.doAuta = b.cil()?.jmeno === D.popisy.auto; const kolo = J.vozy.find((q) => q.typ === 'kolo'); J.pristav(kolo, D.kostel.x, D.kostel.z, 0); hra.jdi(D.kostel.x, D.kostel.z); J.nasedni(kolo); hra.krok(60); v.bezAuta = b.stav === 'jede' && !b.hotovo.size; J.vystup(); hra.jdi(auto.v.poloha.x + 1.8, auto.v.poloha.z); J.nasedni(auto);
      // --- celá cesta ---
      let od = b.zbyva; const cas = (k) => { v.casy[k] = Math.round(od - b.zbyva); od = b.zbyva; }; v.cesta = []; v.cesta.push(await jed(() => b.hotovo.size === 1, 12)); cas([...b.hotovo][0]); v.cesta.push(await jed(() => b.hotovo.size === 2, 12)); cas([...b.hotovo][1]); v.kytka = b.ozdoby.kytka.visible; v.cesta.push(await jed(() => b.stav === 'obrad', 12)); cas('kostel'); v.oblek = +b.oblek.toFixed(2); v.zbylo = Math.round(b.zbyva);
      const m0 = prusvih.mince; stoj(); hra.krok(1200); v.hvezd = mise.postup.svatba?.hvezd ?? 0; v.text = $('#rozhovor-mista').textContent; v.mince = prusvih.mince - m0; v.zustali = !!b.brana.parent; mise.rozhovor.zavri(); hra.krok(1); const po = scena.children.length; v.uklid = [veci > po, !b.ozdoby.skupina.parent, !b.brana.parent, Math.hypot(mise.figurka('svatba').doma.x - Z.postava.x, mise.figurka('svatba').doma.z - Z.postava.z) < 0.1];
      // --- znovu: zkouška obleku ---
      mise.znovu(Z); b = mise.bezi.beh; vzbud(); hra.krok(200); J.nasedni(auto); hra.krok(400); const test = (f) => { b.klid = -1; const o = b.oblek; f(); hra.krok(1); const r = o - b.oblek; b.klid = -1; auto.v.naraz = 0; auto.v.veVode = false; auto.v.uhel = u0; b.minulyUhel = u0; b.oblek = 1; return +r.toFixed(3); }, u0 = auto.v.uhel;
      v.kusy = { naraz: test(() => { auto.v.naraz = 9; }), predmet: test(() => mise.naraz()), voda: test(() => { auto.v.veVode = true; }), zatacka: test(() => { auto.v.v = 14; auto.v.uhel += 0.025; }), mirna: test(() => { auto.v.v = 11; auto.v.uhel += 0.012; }) }; auto.v.v = 0;
      b.oblek = 0.2; for (const q of [...D.zastavky, D.kostel]) { J.pristav(auto, q.x, q.z, 0); h.poloha.set(q.x, mapa.vyska(q.x, q.z), q.z); hra.krok(5); } hra.krok(1200); v.zmuchlany = document.querySelectorAll('#rozhovor-hvezdy .je').length; v.nejlepsi = mise.postup.svatba?.hvezd ?? 0;
      // --- pozdě ---
      hra.rekni(/znovu/i); b = mise.bezi.beh; vzbud(); hra.krok(200); b.zbyva = 1; hra.krok(120); v.pozde = !mise.bezi && mise.rozhovor.otevreny && document.querySelectorAll('#rozhovor-hvezdy .je').length === 0; mise.rozhovor.zavri(); v.zbytky = scena.children.length - po;
      v.volno = [...D.zastavky.map((q) => [q.kam, q.clovek]), ['start', Z.start], ['svědkyně', Z.postava], ['vchod', { x: D.vchod[0], z: D.vchod[1] }]].filter(([, q]) => { fyzika.nactiOkoli(q.x, q.z, true); return !fyzika.jeVolno(q.x, mapa.vyska(q.x, q.z) + 0.1, q.z); }).map(([k]) => k); return v;
    });
    if (process.env.UKAZ) console.log(JSON.stringify(v));
    over(v.auto && v.tlacitko && v.usina && v.spi && v.klepnuti > 4 && v.klepnuti < 14, `svatba: ženich se budí opakovaným voláním a zase usíná (${v.klepnuti} klepnutí)`); over(v.nastupuje && v.sedi && v.svedek, `svatba: ženich nastoupí do auta (${v.nastupuje}, ${v.sedi}, ${v.svedek})`); over(v.doAuta && v.bezAuta, 'svatba: bez auta mise počká a ukáže cestu zpátky k autu');
    over(v.cesta.every((q) => q === true) && v.kytka && v.hvezd >= 2 && v.zbylo > 40, `svatba: robot dojede přes obě zastávky ke kostelu (${JSON.stringify(v.casy)}, zbylo ${v.zbylo} s, oblek ${v.oblek}, hvězd ${v.hvezd}) ${v.cesta.filter((q) => q !== true).join(' ')} ${v.otresy.join(' ')}`); over(v.mince >= 70 && v.zustali && v.uklid.every(Boolean), `svatba: odměna a po misi uklizeno (${v.mince}, ${v.uklid.join(' ')})`);
    over(v.kusy.naraz > 0.1 && v.kusy.predmet > 0.02 && v.kusy.voda > 0.2 && v.kusy.zatacka > 0 && !v.kusy.mirna, `svatba: oblek mačkají nárazy, voda a ostré zatáčky, mírná jízda ne (${JSON.stringify(v.kusy)})`); over(v.zmuchlany === 1 && v.nejlepsi === v.hvezd, `svatba: zmuchlaný oblek je za jednu hvězdu a lepší výsledek zůstane (${v.zmuchlany}, ${v.nejlepsi})`); over(v.pozde && !v.zbytky && !v.volno.length, `svatba: pozdní příjezd nabídne nový pokus, všichni stojí na volném místě (${v.pozde}, ${v.zbytky}) ${v.volno.join(', ')}`);
  } else {
    const v = await p.evaluate(() => {
      const { h, mise, nastroje, kamera, obloha, mapa } = hra, b = mise.bezi.beh, v = { mista: [] }, noc = (s) => { for (let i = 0; i < s * 60; i++) obloha.obnov(1 / 60, kamera.oko.position, h.poloha); }; hra.krok(3); noc(8); v.noc = obloha.hodina > 21.5 || obloha.hodina < 1; v.baterka = nastroje.drzi === 'baterka'; v.talirSkryty = !b.talir.skupina.visible;
      hra.jdi(646, -288); hra.krok(5); v.kopec = b.stav === 'hleda';
      for (let i = 0; i < 4; i++) { const m = b.z.mista[i], x = m.x + 5, z = m.z + 2; hra.jdi(x, z); v.mista.push(mapa.vyska(x, z) > 0 && hra.fyzika.jeVolno(x, h.poloha.y, z)); h.natoceni = Math.atan2(-(m.x - x), -(m.z - z)); nastroje.baterka.sviti = false; hra.krok(60); const pred = b.i; nastroje.baterka.sviti = true; hra.krok(60); if (pred !== i || b.i !== i + 1) v.mista.push(`zhasnutá ${pred}, rozsvícená ${b.i}`); hra.krok(120); }
      v.baterkaDoje = (() => { const i0 = b.i; b.i = 0; b.leti = 1; nastroje.baterka.sviti = true; hra.jdi(600, -290); let n = 0; while (nastroje.baterka.sviti && n++ < 4000) hra.krok(1); const doslo = n; hra.krok(60 * 5); b.i = i0; return doslo < 3000 && nastroje.baterka.sviti; })();
      hra.jdi(668, -307); hra.krok(5); v.ufon = document.querySelector('#rozhovor-jmeno').textContent; v.talir = b.talir.skupina.visible; let n = 0; while (mise.rozhovor.otevreny && n++ < 6) hra.tl()[0].click(); v.odlet = b.stav; const y0 = b.talir.skupina.position.y; hra.krok(400); v.letel = b.talir.skupina.position.y - y0; hra.krok(400); v.text = document.querySelector('#rozhovor-mista').textContent; v.hvezd = mise.postup.svetlo?.hvezd; mise.rozhovor.zavri(); noc(8); hra.krok(400); v.den = obloha.hodina; v.stoji = obloha.stoji; v.uklid = !b.talir.skupina.parent && !b.svetlo.parent; return v;
    });
    over(v.noc && v.baterka && v.kopec && v.talirSkryty, `světlo: setmí se, baterka je v ruce a na kopci začne hledání (${v.noc}, ${v.baterka}, ${v.kopec}, ${v.talirSkryty})`); over(v.mista.length === 4 && v.mista.every((q) => q === true), `světlo: světýlko uteče, jen když se na něj posvítí (${v.mista.join(', ')})`); over(v.baterkaDoje, 'světlo: baterka se vybije a zase vzpamatuje'); over(v.ufon === 'Ufon Blik' && v.talir && v.odlet === 'odlet' && v.letel > 5, `světlo: ufon promluví a talíř odletí (${v.ufon}, ${v.letel?.toFixed(0)} m)`); over(v.hvezd >= 1 && v.stoji === null && v.den > 7 && v.den < 19 && v.uklid, `světlo: po misi je zase den a uklizeno (${v.hvezd}, ${v.den?.toFixed(1)}, ${v.uklid})`);
  }
} else if (cast === 'linka') {
  // Autobus dojede na každou zastávku po silnici, dá se vystoupit dřív; ryby jdou chytat jen s prutem a zapisují se do knihy
  const v = (f, a) => p.evaluate(f, a), cekej = (ms) => p.waitForTimeout(ms); await p.tap('#preskocit');
  // Nabídka se otevře přesně pod prstem: jedno klepnutí nesmí rovnou něco koupit
  await p.setViewportSize({ width: 844, height: 390 }); await v(() => { hra.prusvih.mince = 300; hra.vnitrky.vejdiHned('rybar'); const q = hra.vnitrky.uvnitr.pokoj.stred; hra.h.postav(q.x - 1.8, 400.05, q.z - 0.65); }); await p.waitForSelector('#dvere-tl:not([hidden])'); await cekej(200); await p.tap('#dvere-tl'); await cekej(250);
  over(await p.isVisible('#regal') && await v(() => hra.prusvih.mince) === 300, 'klepnutí, které otevře nabídku, v ní rovnou nic nekoupí'); await p.tap('.zbozi[data-id=prut] button'); over(await v(() => hra.vnitrky.nakup.ma('prut') && hra.prusvih.mince === 280), 'prut se dá koupit'); await v(() => { hra.vnitrky.uvnitr.zavri(); hra.vnitrky.venHned(); }); await p.setViewportSize({ width: 390, height: 844 });
  await v(() => hra.kreslic.setAnimationLoop(null));
  const jizdy = await v(() => { const { linka, fyzika, mapa, h } = hra; return linka.zastavky.map((z) => { linka.zacni(z); let cas = 0, mist = 0, dum = 0, mimo = 0, skok = 0, px = linka.poloha.x, pz = linka.poloha.z; for (let n = 0; linka.bezi && n < 9000; n++) { linka.snimek(1 / 30, true); cas += 1 / 30; if (!linka.bezi) break; const q = linka.poloha, u = linka.bus.rotation.y; skok = Math.max(skok, Math.hypot(q.x - px, q.z - pz)); px = q.x; pz = q.z; if (n % 10) continue; mist++; if (mapa.jeVoda(q.x, q.z) && !mapa.mostPod?.(q.x, q.z)) mimo++; if ([[1, 0], [-1, 0], [0, 3], [0, -3]].some(([a, b]) => { const x = q.x + Math.cos(u) * a + Math.sin(u) * b, zz = q.z - Math.sin(u) * a + Math.cos(u) * b; return !fyzika.jeVolno(x, Math.max(mapa.vyska(x, zz), q.y) + 0.9, zz); })) dum++; }
    return { id: z.id, cas: Math.round(cas), dum: +(dum / mist).toFixed(2), mimo, skok: +skok.toFixed(2), cil: Math.round(Math.hypot(h.poloha.x - z.x, h.poloha.z - z.z)), volno: fyzika.jeVolno(h.poloha.x, h.poloha.y + 0.1, h.poloha.z) }; }); });
  for (const j of jizdy) over(j.cas > 15 && j.cas < 150 && j.cil < 25 && j.volno && j.dum < 0.05 && j.skok < 1, `autobus ${j.id}: dojede za ${j.cas} s, vystoupí se ${j.cil} m od cíle a neprojíždí domy (${j.dum}, skok ${j.skok})`);
  const drive = await v(async () => { const { linka, h, fyzika } = hra; linka.zacni(linka.zastavky[2]); for (let i = 0; i < 300; i++) linka.snimek(1 / 30, true); hra.vnitrky.stisk(); await new Promise((r) => setTimeout(r, 900)); return !linka.bezi && fyzika.jeVolno(h.poloha.x, h.poloha.y + 0.1, h.poloha.z); }); over(drive, 'z autobusu se dá vystoupit i cestou');
  for (const m of await v(() => [[-780, -132], [-750, -182], [496, -14]])) { const r = await v(([x, z]) => { const { h, fyzika, mapa } = hra; fyzika.nactiOkoli(x, z, true); let n = 0; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, sx = x + Math.sin(a) * 2, sz = z + Math.cos(a) * 2; if (fyzika.jeVolno(sx, mapa.vyska(sx, sz) + 0.1, sz) && !mapa.jeVoda(sx, sz)) n++; } let voda = 99; for (let a = 0; a < 6.3; a += 0.2) for (let d = 1; d < 14; d++) if (mapa.jeVoda(x + Math.sin(a) * d, z + Math.cos(a) * d)) voda = Math.min(voda, d); h.presun(x, z + 1.4); return { n, voda }; }, m); over(r.n > 5 && r.voda < 14, `rybářské místo ${m}: dá se u něj stát (${r.n}/16) a voda je blízko (${r.voda} m)`); }
  await v(() => { hra.vnitrky.nakup.veci.prut = 0; hra.rybareni.chytej(); }); await cekej(80); over(await v(() => !hra.vnitrky.hry.bezi && document.getElementById('hlaska').textContent.includes('prut')), 'bez prutu se nechytá');
  const ryby = await v(() => { hra.vnitrky.nakup.veci.prut = 1; hra.rybareni.chytej(); const H = hra.vnitrky.hry, deska = document.querySelector('#hra-karta'); let kol = 0, chytil = 0; for (; kol < 12 && chytil < 2; kol++) { deska.querySelector('button.hlavni').click(); const b = H.bezi; for (let i = 0; i < 20000 && H.bezi === b && b; i++) { if (b.faze === 'zaber') b.dole(0, 0); else if (b.faze === 'boj') { if (b.napeti < 0.6) b.dole(0, 0); else b.nahoru(0, 0); } if (H.bezi === b) H.snimek(0.03); } chytil = Object.keys(hra.vnitrky.pamet.vem('ryby', {})).length; } H.zavri(); return { kol, chytil }; });
  over(ryby.chytil >= 2, `každá chycená ryba se zapíše do knihy (${ryby.chytil} druhy za ${ryby.kol} pokusů)`);
} else if (cast === 'stovka') {
  // Závod na 100 m: tlačítko na startu, předčasný start, různá rychlost klepání, náhodné pauzy, návrat do hry
  const v = (f, a) => p.evaluate(f, a), cekej = (ms) => p.waitForTimeout(ms); await p.tap('#preskocit'); await v(() => { const s = hra.stovka.start; hra.h.presun(s.x + 1.5, s.z + 2); }); await p.waitForSelector('#nabidka-tl:not([hidden])'); over(await v(() => document.querySelector('#nabidka-tl').textContent.includes('100')), 'na startu je tlačítko závodu');
  await p.tap('#nabidka-tl'); over(await v(() => hra.stovka.bezi && getComputedStyle(document.querySelector('#hud')).display === 'none'), 'závod začal a běžné ovládání zmizelo'); await p.waitForFunction(() => hra.stovka.stav === 'odpocet'); await p.tap('#stovka-klep', { force: true }).catch(() => p.touchscreen.tap(200, 200)); await p.waitForSelector('#stovka-vysledek:not([hidden])');
  over(await v(() => hra.stovka.neplatny && hra.stovka.nej === 0 && document.querySelector('#stovka-nadpis').textContent.includes('Předčasný')), 'předčasný start je neplatný pokus'); await p.tap('#stovka-znovu');
  await v(() => { hra.kreslic.setAnimationLoop(null); }); const beh = (cps) => v((c) => { const S = hra.stovka; document.querySelector('#stovka-znovu').click(); let t = 0, k = 0, start = 0; const x0 = hra.h.poloha.clone(); for (; t < 90 && S.stav !== 'vysledek'; t += 1 / 60) { S.obnov(1 / 60); if (S.stav === 'odpocet' && !start) start = -t; if (S.stav === 'beh') { if (start < 0) start = t + start; if (S.cas > 0.2 && (k += c / 60) >= 1) { k--; S.klep(); } } } const p = hra.h.poloha; return { cas: +S.cas.toFixed(2), odpocet: +start.toFixed(2), neplatny: S.neplatny, metru: Math.hypot(p.x - x0.x, p.z - x0.z), zem: Math.abs(p.y - hra.mapa.vyska(p.x, p.z)) }; }, cps);
  const b = []; for (const c of [4, 7, 10, 14]) b.push(await beh(c)); over(b.every((q, i) => !q.neplatny && (!i || q.cas < b[i - 1].cas)) && b[3].cas > 10 && b[0].cas < 25, `čím rychlejší klepání, tím lepší čas (${b.map((q) => q.cas).join(', ')} s)`); over(b.every((q) => q.metru > 99 && q.zem < 0.1), 'běží se po dráze přes celých 100 metrů');
  const o = []; for (let i = 0; i < 6; i++) o.push((await beh(9)).odpocet); over(Math.max(...o) - Math.min(...o) > 0.4, `startér odpočítává pokaždé jinak dlouho (${o.join(', ')} s)`); over(await v(() => hra.stovka.medaile.length === 3 && JSON.parse(localStorage.getItem('kaplice-stovka')).nej === hra.stovka.nej), 'medaile a rekord se pamatují');
  await p.tap('#stovka-konec'); over(await v(() => !hra.stovka.bezi && getComputedStyle(document.querySelector('#hud')).display !== 'none' && hra.fyzika.jeVolno(hra.h.poloha.x, hra.h.poloha.y + 0.1, hra.h.poloha.z)), 'po závodě se hraje dál'); await cekej(100);
} else if (cast === 'golf') {
  // Minigolf: dojde se k němu, míří se prstem na výšku i na šířku, každá jamka jde dát na par a kulička nikdy neuteče
  const v = (f, a) => p.evaluate(f, a), G = createRequire(import.meta.url)('../data/golf.json'); await p.tap('#preskocit'); await v(() => hra.h.presun(686, 152.6)); await p.waitForSelector('#nabidka-tl:not([hidden])'); await p.tap('#nabidka-tl'); over(await v(() => hra.golf.otevreny), 'minigolf se otevře tlačítkem u cedule');
  for (const [w, h, jmeno] of [[390, 844, 'na výšku'], [844, 390, 'na šířku']]) { await p.setViewportSize({ width: w, height: h }); await v(() => hra.golf.jamka(0)); await p.waitForTimeout(200); await p.mouse.move(w / 2, h / 2); await p.mouse.down(); await p.mouse.move(w / 2 - (w > h ? 110 : 0), h / 2 + (w > h ? 0 : 110), { steps: 4 }); await p.mouse.up(); const r = await v(() => { const { k, udery } = hra.golf; return { smer: k.vy > 5 && Math.abs(k.vx) < 1, udery: udery[0] }; }); over(r.smer && r.udery === 1, `prakem se střílí správným směrem ${jmeno}`); }
  await v(() => hra.kreslic.setAnimationLoop(null)); const jde = [];
  for (let i = 0; i < 5; i++) jde.push(await v((i) => { const g = hra.golf; g.jamka(i); const K = g.k.constructor, j = g.k.j, hraj = (x, y, t, u, s) => { const k = new K(j); k.x = x; k.y = y; k.t = t; k.odpal(u, s); for (let n = 0; n < 900 && k.stav === 'jede'; n++) k.krok(1 / 60); return k; }; let vrstva = [[...j.start, 0]], ven = 0, par = 0, odrazem = 0;
    for (let r = 1; r <= j.par && !par; r++) { const dal = []; for (const [x, y, t] of vrstva) for (let a = 0; a < 360; a += r === 1 ? 2 : 5) for (const s of [0.35, 0.55, 0.75, 1]) { const k = hraj(x, y, t, a * Math.PI / 180, s); if (k.x < 0 || k.x > 10 || k.y < 0 || k.y > 15 || k.stav === 'jede') ven++; if (k.stav === 'vjamce') { par ||= r; if (k.odrazu) odrazem++; } else if (k.stav !== 'voda') dal.push([k.x, k.y, k.t]); } vrstva = dal.filter((_, n) => n % Math.ceil(dal.length / 20) === 0); } return { par, ven, odrazem, cil: j.par }; }, i));
  over(jde.every((q) => q.par && q.par <= q.cil), `všech pět jamek jde dát na par (nejmíň úderů ${jde.map((q) => `${q.par}/${q.cil}`).join(', ')})`); over(jde.every((q) => q.odrazem > 0), 'na každé jamce pomůže odraz'); over(jde.every((q) => !q.ven), 'kulička nikdy neuteče z dráhy a vždycky se zastaví');
  const konec = await v(() => { const g = hra.golf, m = hra.prusvih.mince; g.udery = []; g.jamka(0); for (let i = 0; i < 5; i++) { if (i) document.querySelector('#golf-dal').click(); const k = g.k; g.odpal(1, 0.1); k.x = k.j.jamka[0]; k.y = k.j.jamka[1] - 0.3; k.vx = 0; k.vy = 1; for (let n = 0; n < 200 && document.querySelector('#golf-vysledek').hidden; n++) g.snimek(1 / 60); } return { nej: g.nej, mince: hra.prusvih.mince - m, text: document.querySelector('#golf-radky').textContent }; }); over(konec.nej === 5 && konec.mince === G.odmena.poprve + G.odmena.podPar && konec.text.includes('rekord'), `po páté jamce jsou výsledky, rekord a mince (+${konec.mince})`);
  await v(() => document.querySelector('#golf-stacilo').click()); over(await v(() => !hra.golf.otevreny && !document.documentElement.classList.contains('zavod')), 'z minigolfu se dá odejít');
} else if (cast === 'pozar') {
  // Požár: na každém místě hasiči dojedou, vyběhnou na volná místa, uhasí a odjedou. Jednou se to projde i tlačítky.
  const v = (f) => p.evaluate(f), cekej = (ms) => p.waitForTimeout(ms), mista = createRequire(import.meta.url)('../data/pozar.json'), vse = [...mista.mista, mista.cvicny];
  await v(() => { hra.obloha.stoji = 13; window.zkusPozar = (m, cvicny) => {
    const { h, mapa, fyzika, pozar, graf } = hra, z = -m.sever, o = { x: m.x, sever: m.sever, zdi: 0, mimo: 0, cas: {} }; fyzika.nactiOkoli(m.x, z, true);
    for (let i = 0; i < 16; i++) { const x = m.x + Math.cos(i * 0.393) * 8, q = z + Math.sin(i * 0.393) * 8; if (fyzika.jeVolno(x, mapa.vyska(x, q), q)) { h.presun(x, q); break; } }
    if (cvicny) pozar.cvicny(); else { pozar.zapal(m); pozar.zavolej(); } let t = 0, minuly = pozar.stav, drive = 0;
    for (; t < 200 && pozar.stav !== 'odjezd'; t += 1 / 30) { pozar.obnov(1 / 30, true); if (pozar.auto.jede && !graf.poblizku(pozar.auto.poloha.x, pozar.auto.poloha.z, 9).length) { o.mimo++; o.kde = [pozar.auto.poloha.x | 0, -pozar.auto.poloha.z | 0]; } if (pozar.stav !== minuly) { o.cas[minuly] = +(t - drive).toFixed(0); drive = t; minuly = pozar.stav; }
      if (pozar.stav === 'hasi' && pozar.ceta.naMistech && !o.lidi) { o.lidi = pozar.ceta.lide.filter((c) => fyzika.jeVolno(c.x, mapa.vyska(c.x, c.z), c.z)).length; o.k = Math.hypot(pozar.auto.poloha.x - m.x, pozar.auto.poloha.z - z); const a = pozar.auto.poloha, u = Math.atan2(m.x - a.x, z - a.z), d = o.k - 3.4; o.zdi = fyzika.volno({ x: m.x - Math.sin(u) * 1.6, y: mapa.vyska(m.x, z) + 1.7, z: z - Math.cos(u) * 1.6 }, { x: -Math.sin(u), y: 0, z: -Math.cos(u) }, d - 1.6) < d - 1.8 ? 1 : 0; } }
    o.konec = pozar.stav; for (let i = 0; i < 600 && pozar.stav !== 'klid'; i++) { h.presun(m.x + 400, z); pozar.obnov(1 / 30, true); } o.klid = pozar.stav; h.presun(m.x + 12, z); return o; }; });
  const vys = []; for (const m of vse) vys.push(await p.evaluate(([m, c]) => window.zkusPozar(m, c), [m, m === mista.cvicny])); const kde = (f) => vys.filter(f).map((o) => `${o.x},${o.sever} ${JSON.stringify(o.cas)} ${o.lidi} ${o.k?.toFixed(0)} ${o.kde ?? ''}`).join(' | ');
  over(vys.every((o) => o.konec === 'odjezd'), `všech ${vys.length} požárů se uhasilo ${kde((o) => o.konec !== 'odjezd')}`); over(vys.every((o) => o.cas.jedou <= 45 && o.cas.jedou >= 6), `hasiči přijedou za 6 až 45 vteřin (${Math.min(...vys.map((o) => o.cas.jedou))} až ${Math.max(...vys.map((o) => o.cas.jedou))}) ${kde((o) => !(o.cas.jedou <= 45 && o.cas.jedou >= 6))}`);
  over(vys.every((o) => o.mimo < 45), `hasičské auto se drží na silnici nebo na mostě ${kde((o) => o.mimo >= 45)}`); over(vys.every((o) => o.lidi === 5), `všech pět hasičů má kde stát ${kde((o) => o.lidi !== 5)}`); over(vys.every((o) => !o.zdi), `mezi autem a ohněm není zeď ${kde((o) => o.zdi)}`); over(vys.every((o) => o.klid === 'klid'), 'po odjezdu je zase klid');
  // naživo tlačítky
  const kratce = async (f, kolik = 60) => { for (let i = 0; i < kolik; i++) { if (await v(f)) return true; await cekej(500); } return false; };
  await p.evaluate((m) => { const { h, pozar } = hra; h.presun(m.x, -m.sever + 9); h.natoceni = hra.kamera.uhel = 0; hra.kamera.skoc(h.poloha); pozar.zapal(m); }, mista.mista[7]); await cekej(800); const mincePred = await v(() => hra.prusvih.mince);
  over(await kratce(() => document.querySelector('#pozar-tl').textContent === 'Zavolat hasiče' && !document.querySelector('#pozar-tl').hidden), 'u požáru je tlačítko Zavolat hasiče'); await p.tap('#pozar-tl'); over(await v(() => hra.pozar.stav === 'jedou'), 'hasiči vyjeli');
  over(await kratce(() => !document.querySelector('#pozar-tl').hidden && document.querySelector('#pozar-tl').textContent === 'Vzít hadici'), 'hasiči stříkají a hadici si může vzít i hráč'); await p.tap('#pozar-tl'); await cekej(1500); over(await v(() => hra.pozar.drzi && hra.pozar.proudnice.visible), 'hráč drží hadici');
  over(await kratce(() => hra.pozar.stav === 'hotovo'), 'oheň je uhašený'); over(await v(() => hra.prusvih.mince) - mincePred === 40, 'za zavolání a pomoc jsou mince');
} else if (cast === 'silnice') {
  // Projede všechny ulice po metru: žádné schody, žádné naklonění, nic nestojí uprostřed cesty.
  await p.evaluate(() => hra.kreslic.setAnimationLoop(null));
  const v = await p.evaluate(async () => {
    const { mapa, fyzika } = hra, U = mapa.ulice, ven = { m: 0, schod: [], naklon: [], prekazka: [] };
    const useky = []; for (let i = 0; i + 3 < U.length; i += 3) { const a = [U[i] / 10, -U[i + 1] / 10], b = [U[i + 3] / 10, -U[i + 4] / 10], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (mapa.strany[i / 3] && mapa.strany[i / 3 + 1] && U[i + 2] && U[i + 2] === U[i + 5] && d > 0.5 && d < 8.6) useky.push([a, b, d]); }      // jen pojmenované ulice, po kterých se jezdí
    useky.sort((a, b) => Math.floor(a[0][0] / 60) - Math.floor(b[0][0] / 60) || a[0][1] - b[0][1]);
    const vrch = (x, z) => { const od = mapa.vyska(x, z) + 2.2, q = fyzika.volno({ x, y: od, z }, { x: 0, y: -1, z: 0 }, 5); return q > 4.9 ? mapa.vyska(x, z) : od - q; };
    for (const [k, [a, b, d]] of useky.entries()) {
      if (k % 6 === 0) fyzika.nactiOkoli(a[0], a[1], true); if (k % 300 === 0) await new Promise((r) => setTimeout(r));
      const u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; let pred = null;
      for (let s = 0; s <= d; s += 1) {
        const x = a[0] + u[0] * s, z = a[1] + u[1] * s, h = [-1, 0, 1].map((o) => vrch(x - u[1] * o, z + u[0] * o)), kde = `${Math.round(x)},${Math.round(-z)}`; ven.m++;
        if (pred && Math.max(...h.map((q, i) => Math.abs(q - pred[i]))) > 0.4) ven.schod.push(kde); pred = h;
        if (Math.abs(mapa.vyska(x - u[1], z + u[0]) - mapa.vyska(x + u[1], z - u[0])) / 2 > 0.2) ven.naklon.push(kde);
        if (!fyzika.jeVolno(x, h[1] + 0.12, z)) ven.prekazka.push(kde);
      }
    }
    for (const k of ['schod', 'naklon', 'prekazka']) ven[k] = [...new Set(ven[k])]; return ven;
  });
  over(!v.schod.length, `${v.m} metrů ulic: nikde není schod ${v.schod.slice(0, 40).join(' ')}`);
  over(!v.naklon.length, `ulice nejsou nakloněné na stranu ${v.naklon.slice(0, 40).join(' ')}`);
  over(!v.prekazka.length, `uprostřed ulice nic nestojí ${v.prekazka.slice(0, 60).join(' ')}`);
} else if (cast === 'kotlina') {
  p.setDefaultTimeout(8000); await p.tap('#preskocit'); await p.evaluate(() => { if (window.hra) hra.pozar.za = 1e9; }); await p.evaluate(() => hra.kreslic.setAnimationLoop(null));
  const v = await p.evaluate(async () => {
    const { h, jizda: J, fyzika, mapa, kotlina: K, kamera } = hra, D = K.draha, V = J.vozy.find((q) => q.typ === 'motorka'), v = { propad: 0, uvizl: 0, vzduch: 0, nejskok: 0, hlasky: [], max: 0, mimo: 0, pod: 0 }, dt = 1 / 60, oko = kamera.oko;
    v.uTribuny = Math.hypot(V.v.poloha.x - 862, V.v.poloha.z + 420) < 40; const puv = hra.ui.hlaska; hra.ui.hlaska = (t) => v.hlasky.push(t);
    for (let s = 0; s < D.DELKA; s += 3) for (const o of [-3.2, 0, 3.2]) { const q = D.naDraze(s, o); if (mapa.vyskaZeme(q.x, q.z) > q.y - 0.03) v.pod++; if (Math.abs(mapa.vyska(q.x, q.z) - q.y) > 0.45) v.mimo++; }
    const start = D.naDraze(985); J.nasedni(V); fyzika.nactiOkoli(start.x, start.z, true); V.v.presun(start.x, start.z, start.uhel); h.nasleduj(V.v); let stoji = 0, kol = 0;
    for (let i = 0; i < 60 * 260 && kol < 2; i++) {
      const a = V.v, q = D.kdeNaDraze(a.poloha.x, a.poloha.z, 12) ?? { s: 0, o: 0 }, c = D.naDraze(q.s + 5 + Math.abs(a.v) * 0.45, 0), r = Math.atan2(-(c.x - a.poloha.x), -(c.z - a.poloha.z)) - a.uhel, od = Math.atan2(Math.sin(r), Math.cos(r)); let k = 0; for (let d = 0; d < 26; d += 4) k = Math.max(k, Math.abs(D.krivostV(q.s + d))); const chci = Math.min(17, Math.sqrt(9 / Math.max(0.03, k)));
      if (i % 6 === 0) fyzika.nactiOkoli(h.poloha.x, h.poloha.z); J.krok(dt, { plyn: a.v > chci + 1 ? -0.6 : a.v < chci ? 1 : 0, zatacka: Math.max(-1, Math.min(1, -od * 2.6)), smyk: false, skok: false });
      v.nejskok = Math.max(v.nejskok, J.nejdelsiSkok); J.nejdelsiSkok = 0; if (!a.naZemi) v.vzduch += dt; v.max = Math.max(v.max, a.v); if (a.poloha.y < mapa.vyska(a.poloha.x, a.poloha.z) - 0.6) v.propad++; stoji = Math.abs(a.v) < 0.5 ? stoji + 1 : 0; if (stoji === 180) v.uvizl++;
      oko.position.copy(h.poloha); K.obnov(dt, oko.position, h.poloha, a, true); kol = v.hlasky.filter((t) => /^Kolo za \d/.test(t)).length; if (i % 900 === 0) await new Promise((f) => setTimeout(f));
    }
    v.nej = K.nej; v.stopky = K.stopky; J.vystup(); hra.ui.hlaska = puv;
    // jezdci: každý objede dráhu, skáčou a nikdy nezmizí pod zemí
    const j = { kola: [], skoky: 0, pod: 0, srazky: 0 }, A = K.jezdci.vsichni; oko.position.set(960, 30, -450);
    for (let i = 0; i < 60 * 230; i++) { K.jezdci.obnov(dt, oko.position, null); for (const q of A) { if (q.vzduch > 0 && q.vzduch < dt * 1.5) j.skoky++; const m = D.naDraze(q.s, q.o); if (!Number.isFinite(q.kde.y) || q.kde.y < m.y - 0.05 || q.kde.y > m.y + 6) j.pod++; for (const w of A) if (w !== q && Math.hypot(w.kde.x - q.kde.x, w.kde.z - q.kde.z) < 0.5 && Math.abs(w.kde.y - q.kde.y) < 1) j.srazky++; } if (i % 900 === 0) await new Promise((f) => setTimeout(f)); }
    j.kola = A.map((q) => +q.nej.toFixed(1)); v.j = j;
    // pěšky na tribunu až do horní řady a po dráze sem a tam
    const T = [862.55, -396.5], y0 = mapa.vyska(866, -406); h.presun(T[0], T[1]); fyzika.nactiOkoli(T[0], T[1], true); for (let i = 0; i < 260; i++) h.krok(dt, { x: 0, z: -0.6 }); v.tribuna = h.poloha.y - y0; v.napis = [h.poloha.x, h.poloha.z].map((q) => +q.toFixed(1));
    let nahore = 0; for (let k = 0; k < 40; k++) { const q = D.naDraze(k * 26, (k % 3 - 1) * 3); h.presun(q.x, q.z); fyzika.nactiOkoli(q.x, q.z, true); for (let i = 0; i < 90; i++) h.krok(dt, { x: Math.sin(k), z: Math.cos(k) }); if (h.poloha.y > mapa.vyska(h.poloha.x, h.poloha.z) - 0.4) nahore++; } v.pesky = nahore; return v;
  });
  over(v.uTribuny && !v.pod && !v.mimo, `motorka stojí u tribuny a zem nikde neprorůstá dráhou (${v.uTribuny}, ${v.pod}, ${v.mimo})`);
  over(v.hlasky.length >= 3 && v.nej > 60 && v.nej < 130 && !v.uvizl && !v.propad, `robot objede Kotlinu na motorce dvakrát (nejlíp ${v.nej.toFixed(1)} s, uvízl ${v.uvizl}×, propad ${v.propad}) ${v.hlasky.join(' | ')}`);
  over(v.vzduch > 5 && v.nejskok > 6, `skoky motorku opravdu zvednou (${v.vzduch.toFixed(1)} s ve vzduchu, nejdelší ${v.nejskok.toFixed(1)} m, nejvíc ${(v.max * 3.6).toFixed(0)} km/h)`);
  over(v.j.kola.every((t) => t > 50 && t < 120) && v.j.skoky > 60 && !v.j.pod && v.j.srazky < 60, `šest jezdců krouží a skáče (${v.j.kola.join(', ')} s, skoků ${v.j.skoky}, pod zemí ${v.j.pod}, překrytí ${v.j.srazky})`);
  over(v.tribuna > 1.2 && v.pesky === 40, `na tribunu se dá vylézt (${v.tribuna.toFixed(1)} m, ${v.napis}) a po dráze jít pěšky (${v.pesky}/40)`);
} else if (cast === 'ucty') {
  p.setDefaultTimeout(8000); const text = (q) => p.textContent(q), znovu = async () => { await p.waitForFunction(() => window.hra === undefined || document.getElementById('hrat').hidden === false, null, { timeout: 20000 }).catch(() => {}); await p.waitForSelector('#hrat:not([hidden])', { timeout: 60000 }); };
  // uvítání při prvním spuštění
  over(await p.isVisible('#vitej') && !(await p.isVisible('#pauza')) && await p.locator('#vitej-body li').count() === 4 && /Návod/.test(await text('#vitej-vic')) && /kině/.test(await text('#vitej-vic')), 'při prvním spuštění se ukáže, co je to za hru a kde se dozvím víc');
  await p.tap('#vitej-start'); await p.tap('#preskocit'); over(await p.isVisible('#pauza') && !(await p.isVisible('#vitej')), 'po uvítání se hraje');
  // první hráč něco nahraje, založí druhého a ten začíná od nuly
  await p.evaluate(() => { hra.pozar.za = 1e9; hra.prusvih.vydelej(77); hra.h.presun(40, 60); localStorage.setItem('kaplice-stovka', JSON.stringify({ nej: 12.5, medaile: [] })); }); const poloha = await p.evaluate(() => [hra.h.poloha.x, hra.h.poloha.z]);
  await p.evaluate(() => { const h = hra.vnitrky.hry; h.otevri({ hra: 'kviz', nadpis: 'Zkouška', data: { otazky: [], prahy: [1, 2, 3] }, hned: false }); h.popis = { hra: 'kviz', nadpis: 'Zkouška' }; h.konec(3, 'Hotovo.', undefined, 9); }); const veta = await p.textContent('#hra-karta p').catch(() => ''); await p.evaluate(() => { hra.vnitrky.hry.konec(1, 'Hotovo.', undefined, 4); }); const veta2 = await p.textContent('#hra-karta p').catch(() => ''); await p.evaluate(() => hra.vnitrky.hry.zavri());
  over(/Hotovo/.test(veta) && /nejlepší výkon: správně 9/.test(veta2), `po hře se ukáže nejlepší výkon (${veta2.replace(/\s+/g, ' ')})`);
  await p.tap('#pauza'); await p.tap('#hraci-tl'); over(await p.locator('.hrac-karta').count() === 1 && /Franta/.test(await text('.hrac-karta.ja')) && /177/.test(await text('.hrac-karta.ja')), 'v Hráčích je první hráč se svými mincemi');
  await p.fill('.prezdivka >> nth=1 >> input', 'franta'); await p.tap('.prezdivka >> nth=1 >> button'); over(/už tady někdo má/.test(await text('.prezdivka >> nth=1 >> small')), 'dva hráči nemůžou mít stejnou přezdívku');
  await p.evaluate(() => { window.stara = 1; }); await p.fill('.prezdivka >> nth=1 >> input', 'Bára'); await p.tap('.prezdivka >> nth=1 >> button'); await p.waitForFunction(() => !window.stara, null, { timeout: 20000 }); await znovu(); over(/Bára/.test(await text('#uvod-hrac')) && !(await p.isVisible('#kdo')), 'po přepnutí se už znovu neptá a na úvodní obrazovce je vidět, kdo hraje');
  await p.tap('#hrat'); over(/Bára, vítej/.test(await text('#vitej-nadpis')), 'nový hráč dostane uvítání se svým jménem'); await p.tap('#vitej-start'); await p.tap('#preskocit'); over(await p.evaluate(() => hra.prusvih.mince === 100 && Math.hypot(hra.h.poloha.x - 40, hra.h.poloha.z - 60) > 10 && !hra.stovka.nej), 'druhý hráč začíná od začátku');
  await p.evaluate(() => { hra.pozar.za = 1e9; hra.prusvih.vydelej(5); localStorage.setItem('kaplice-hrac:1:kaplice-stovka', JSON.stringify({ nej: 11.8, medaile: [] })); });
  // žebříček na telefonu
  await p.tap('#pauza'); await p.tap('#zebricek-tl'); await p.tap('.zeb >> nth=0 >> button'); const radky = await p.locator('.poradi li').allTextContents(); over(radky.length === 2 && /1Bára11,80 s/.test(radky[0]) && /2Franta12,50 s/.test(radky[1]), `žebříček řadí hráče podle času (${radky.join(' | ')})`); over(/Zkouška/.test(await text('#zebricek-obsah')), 'v žebříčku jsou i hry v budovách');
  // zpátky na prvního hráče: všechno mu zůstalo
  await p.tap('#zebricek-zpet'); await p.tap('#hraci-tl'); await p.evaluate(() => { window.stara = 1; }); await p.tap('.hrac-karta:not(.ja) .hlavni'); await p.waitForFunction(() => !window.stara, null, { timeout: 20000 }); await znovu(); await p.tap('#hrat'); over(!(await p.isVisible('#vitej')), 'podruhé už se uvítání neukazuje'); await p.tap('#preskocit');
  const zpet = await p.evaluate(() => [hra.prusvih.mince, hra.h.poloha.x, hra.h.poloha.z, hra.stovka.nej]); over(zpet[0] === 177 && Math.hypot(zpet[1] - poloha[0], zpet[2] - poloha[1]) < 1.5 && zpet[3] === 12.5, `prvnímu hráči zůstaly mince, místo i rekord (${zpet.map((q) => q.toFixed(1)).join(', ')})`);
  await p.tap('#pauza'); await p.tap('#hraci-tl'); await p.tap('.hrac-karta:not(.ja) button:not(.hlavni)'); over(/Opravdu/.test(await text('#hraci-obsah')), 'smazání hráče se nejdřív zeptá'); await p.tap('.hrac-karta .pozor'); over(await p.evaluate(() => document.querySelectorAll('.hrac-karta').length === 1 && !Object.keys(localStorage).some((k) => k.startsWith('kaplice-hrac:')) && localStorage.getItem('kaplice-mince') === '177'), 'smazaný hráč zmizí celý a druhému nic nechybí');
  await p.reload(); await znovu(); over(await p.isVisible('#kdo') && await p.locator('#kdo-seznam button').count() === 1, 'při dalším otevření stačí klepnout na svoje jméno'); await p.tap('#kdo-seznam button'); over(await p.isVisible('#hrat') && !(await p.isVisible('#kdo')) && await p.evaluate(() => hra.prusvih.mince === 177), 'a hraje se dál se stejným postupem');
} else if (cast === 'zebricek') {
  p.setDefaultTimeout(8000); const text = (q) => p.textContent(q); await p.evaluate(() => { localStorage.setItem('kaplice-hraci', JSON.stringify({ aktivni: '', hraci: [{ id: '', jmeno: 'Franta' }] })); localStorage.setItem('kaplice-stovka', JSON.stringify({ nej: 12.5, medaile: [] })); });
  // společný žebříček: zkušební služba místo internetu (nebo Firestore emulátor v proměnné EMULATOR)
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url'), ted = Math.floor(Date.now() / 1000), uid = `u${ted}`, zeton = `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ sub: uid, user_id: uid, iat: ted, auth_time: ted, exp: ted + 3600, iss: 'https://securetoken.google.com/zkouska', aud: 'zkouska', firebase: { sign_in_provider: 'anonymous', identities: {} } })}.`, mrak = new Map([['stovka/hraci/x-0', ['Cizí', 11.1]], ['stovka/hraci/y-0', ['Podvod', 1.5]], ['stovka/hraci/z-0', ['Kokot', 11.5]]]); let vypadek = false;
  const H = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }, json = (r, o, status = 200) => r.fulfill({ status, headers: H, contentType: 'application/json', body: JSON.stringify(o) }); await p.route('https://ucet.zkouska/**', (r) => json(r, { idToken: zeton, id_token: zeton, refreshToken: 'r', refresh_token: 'r', localId: uid, expiresIn: '3600', expires_in: '3600' }));
  await p.route('https://data.zkouska/**', (r) => { if (vypadek) return r.abort(); const q = r.request(), c = decodeURIComponent(new URL(q.url()).pathname).split('/zebricky/')[1]; if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: H }); if (q.method() === 'PATCH') { const f = q.postDataJSON().fields; mrak.set(c, [f.jmeno.stringValue, f.hodnota.doubleValue]); return json(r, {}); } const s = q.postDataJSON().structuredQuery, d = c.split(':')[0]; json(r, [...mrak].filter(([k]) => k.startsWith(`${d}/`)).sort((a, b) => (s.orderBy[0].direction === 'ASCENDING' ? 1 : -1) * (a[1][1] - b[1][1])).map(([k, v]) => ({ document: { name: `x/zebricky/${k}`, fields: { jmeno: { stringValue: v[0] }, hodnota: { doubleValue: v[1] } } } }))); });
  await p.evaluate((data) => localStorage.setItem('kaplice-zkouska-online', JSON.stringify({ projekt: 'zkouska', klic: 'k', data, ucet: 'https://ucet.zkouska', obnova: 'https://ucet.zkouska' })), process.env.EMULATOR ? `${process.env.EMULATOR}/v1` : 'https://data.zkouska'); await p.reload(); await p.waitForSelector('#hrat:not([hidden])', { timeout: 60000 }); await p.tap('#hrat'); await p.tap('#preskocit'); await p.waitForFunction(() => /stovka/.test(JSON.stringify(JSON.parse(localStorage.getItem('kaplice-online') ?? '{}').poslano ?? {})), null, { timeout: 30000 }).catch(() => {});
  await p.tap('#pauza'); await p.tap('#zebricek-tl'); await p.tap('.zeb >> nth=0 >> button'); await p.waitForSelector('.poradi li', { timeout: 9000 }).catch(() => {}); const spolu = await p.locator('.poradi li').allTextContents(); over(spolu.some((q) => /Franta12,50 s/.test(q)) && await p.locator('.poradi li.ja').count() === 1 && (process.env.EMULATOR || (spolu.length === 2 && /1Cizí11,10 s/.test(spolu[0]))), `společný žebříček pošle můj výsledek a ukáže ostatní bez podvodů (${spolu.join(' | ')})`);
  if (!process.env.EMULATOR) { vypadek = true; await p.tap('.zeb >> nth=0 >> button'); await p.tap('.zeb >> nth=0 >> button'); await p.waitForSelector('.poradi li', { timeout: 12000 }).catch(() => {}); over(/neodpovídá/.test(await text('.poradi')) && await p.locator('.poradi li').count() === 1, 'při výpadku služby zůstanou výsledky z telefonu'); await p.tap('#zebricek .zavri'); over(await p.evaluate(() => !hra.ui.otevreno), 'a hra běží dál'); for (let i = chyby.length - 1; i >= 0; i--) if (/ERR_FAILED/.test(chyby[i])) chyby.splice(i, 1); }
} else if (cast === 'satnik') {
  p.setDefaultTimeout(8000); await p.tap('#preskocit'); await p.evaluate(() => { if (window.hra) hra.pozar.za = 1e9; }); const uloz = () => p.evaluate(() => JSON.parse(localStorage.getItem('kaplice-postava') ?? '{}')), v = (klic) => p.evaluate((k) => hra.satnik.vzhled[k], klic), dej = async (z, klic, h) => { await p.tap(`#satnik-zalozky [data-id=${z}]`); await p.tap(`[data-v="${klic}:${h}"]`); };
  await p.tap('#pauza'); await p.tap('#postava-tl'); over(await p.isVisible('#satnik-panel'), 'úprava postavičky se otevře z mobilu');
  await dej('vlasy', 'strih', 'afro'); await dej('vrsek', 'triko', 'pruhy'); await dej('vrsek', 'vrch', '#3f7fb5'); await dej('telo', 'vyska', '1.13'); over(await v('strih') === 'afro' && await v('triko') === 'pruhy' && await v('vrch') === '#3f7fb5' && await v('vyska') === 1.13, 'účes, oblečení, barva i výška jdou změnit');
  await dej('doplnky', 'pokryvka', 'slamak'); over(await v('pokryvka') === 'zadna' && /CHALUPÁŘ.*35/.test(await p.textContent('#satnik-rada')), 'slamák je zamčený a hra řekne, kde ho koupit'); await p.evaluate(() => hra.vnitrky.nakup.pridej('slamak')); await dej('doplnky', 'pokryvka', 'slamak'); over(await v('pokryvka') === 'slamak', 'koupený slamák jde nasadit');
  await p.evaluate(() => { hra.mise.maCepici = true; }); await dej('doplnky', 'pokryvka', 'kuchar'); over(await p.evaluate(() => hra.mise.nosi), 'kuchařská čepice jde nasadit'); await dej('doplnky', 'pokryvka', 'zadna'); over(await p.evaluate(() => !hra.mise.nosi), 'a zase sundat');
  { // nový vzhled: na všech úrovních kvality svítí slunce, vchody mají rám a návod jde otevřít
    const slunce = await p.evaluate(async () => { const { volby, obloha } = hra, bylo = volby.kvalita, v = [], sel = document.getElementById('v-kvalita'); for (const q of ['nizka', 'stredni', 'vysoka', bylo]) { sel.value = q; sel.dispatchEvent(new Event('change', { bubbles: true })); sel.dispatchEvent(new Event('input', { bubbles: true })); await new Promise((h) => requestAnimationFrame(() => requestAnimationFrame(h))); obloha.obnov(0, hra.kamera.oko.position, hra.h.poloha); v.push(`${volby.kvalita} ${obloha.slunce.position.toArray().every(Number.isFinite)}`); } return v; });
    over(slunce.every((q) => q.endsWith('true')) && new Set(slunce).size >= 3, `slunce svítí v každé kvalitě (${slunce.join(', ')})`);
    const navod = await p.evaluate(() => ({ kapitol: document.querySelectorAll('#navod-text section').length, dvere: /bílého obrysu/.test(document.getElementById('navod-text').textContent), ikona: !!document.getElementById('navod-tl'), uvod: document.getElementById('uvod-navod').textContent, vchodu: hra.vnitrky.vchody.skupina.children.length, tvary: hra.DVERE.filter((d) => !hra.vnitrky.vchody.tvary[d.id]).map((d) => d.id) }));
    over(navod.kapitol >= 5 && navod.dvere && navod.ikona && navod.uvod && navod.vchodu === 1, `návod má ${navod.kapitol} kapitol a říká, jak se vchází do budov`); over(!navod.tvary.length, `každý vchod má obrys podle svých dveří ${navod.tvary}`);
  }
  const vse = await p.evaluate(() => { const s = hra.satnik, chyby = []; let n = 0; for (const b of [...document.querySelectorAll('#satnik-zalozky button')]) { b.click(); for (const q of [...document.querySelectorAll('#satnik-volby [data-v]')].map((e) => e.dataset.v)) { try { document.querySelector(`[data-v="${q}"]`).click(); s.s.postava.sestav(); n++; const g = s.s.postava.sit.geometry.getAttribute('position'); if (!g || !g.count || g.array.some((x) => !Number.isFinite(x))) chyby.push(q); } catch (e) { chyby.push(q + e.message); } } } return { n, chyby }; }); over(vse.n > 80 && !vse.chyby.length, `všech ${vse.n} možností se nakreslí ${vse.chyby.join(' ')}`);
  for (let i = 0; i < 6; i++) await p.tap('#satnik-nahoda'); const roz = await p.evaluate(() => { const r = (q) => document.querySelector(q).getBoundingClientRect(), a = r('#satnik-panel'), h = r('#satnik-hotovo'); return { vejde: h.bottom <= innerHeight && h.right <= innerWidth && a.top > innerHeight * 0.3, vyska: h.height }; }); over(roz.vejde && roz.vyska >= 44, 'tlačítka se vejdou na obrazovku');
  const pred = await uloz(); await p.tap('#satnik-hotovo'); over(await p.isHidden('#satnik') && await p.isVisible('#skok'), 'Hotovo vrátí do hry'); await p.reload(); await p.waitForSelector('#hrat:not([hidden])', { timeout: 60_000 }); over(await p.evaluate((q) => Object.entries(q).every(([k, h]) => hra.satnik.vzhled[k] === h), pred), 'vzhled zůstane i po novém spuštění');
} else if (cast === 'ovladani') {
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
  await p.tap('#preskocit'); await p.evaluate(() => { if (window.hra) hra.pozar.za = 1e9; });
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
  await dotyk('touchEnd', []); await p.waitForTimeout(700); await p.waitForFunction(() => hra.h.rychlost < 0.02, null, { timeout: 8000 }).catch(() => {});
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
} else if (cast === 'jizda') {
  await p.tap('#preskocit'); await p.evaluate(() => { if (window.hra) hra.pozar.za = 1e9; });
  // --- nasednout, jet, vystoupit: opravdovými doteky ---
  const cdp = await p.context().newCDPSession(p), dotyk = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  await p.evaluate(() => { const { h, jizda, kamera } = hra, k = jizda.vozy[0].v.poloha; h.presun(k.x + 1.2, k.z + 0.6); kamera.uhel = jizda.vozy[0].v.uhel; });
  await p.waitForFunction(() => !document.getElementById('nasednout').hidden); await p.tap('#nasednout');
  over(await p.evaluate(() => hra.jizda.aktivni?.typ === 'kolo'), 'na kolo se dá nasednout');
  const od = await p.evaluate(() => hra.h.poloha.toArray());
  await dotyk('touchStart', [{ x: 100, y: 650, id: 1 }]); for (let i = 1; i <= 7; i++) await dotyk('touchMove', [{ x: 100, y: 650 - i * 8, id: 1 }]); await p.waitForTimeout(2500);
  const jede = await p.evaluate((o) => [Math.hypot(hra.h.poloha.x - o[0], hra.h.poloha.z - o[2]), document.getElementById('tachometr').textContent], od); await dotyk('touchEnd', []);
  over(jede[0] > 6 && parseInt(jede[1]) > 8, `kolo jede (${jede[0].toFixed(0)} m, ${jede[1]})`);
  await p.tap('#nasednout'); over(await p.waitForFunction(() => !hra.jizda.aktivni, null, { timeout: 6000 }).then(() => true, () => false), 'z kola se dá vystoupit');
  await p.tap('#pauza'); await p.tap('#odvoz-tl'); await p.tap('#privolej-auto');
  over(await p.evaluate(() => { const a = hra.jizda.vozy[1].v.poloha; return Math.hypot(a.x - hra.h.poloha.x, a.z - hra.h.poloha.z) < 40; }), 'auto jde přivolat k sobě');
  await p.evaluate(() => { hra.kreslic.setAnimationLoop(null); });

  // --- divoká jízda autem a na kole ---
  const jizdy = await p.evaluate(async () => {
    const { fyzika, mapa, graf: G, jizda: J, h } = hra, v = []; let sem = 11; const nah = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
    for (const a of J.vozy.toReversed()) {
      const r = { typ: a.typ, km: 0, propad: 0, vDome: 0, zasek: 0, max: 0 }; J.nasedni(a);
      for (let kolo = 0; kolo < 18; kolo++) {
        let i; do i = Math.floor(nah() * G.n); while (!G.strana[i] || !G.dal[i].length);
        const j = G.dal[i][0]; fyzika.nactiOkoli(G.x[i], G.z[i], true); a.v.presun(G.x[i], G.z[i], Math.atan2(G.x[i] - G.x[j], G.z[i] - G.z[j])); h.nasleduj(a.v); let zat = 0, couva = 0, stoji = 0, lx = 0, lz = 0;
        for (let k = 0; k < 60 * 20; k++) {
          if (k % 45 === 0) zat = (nah() - 0.5) * 2 * nah(); if (a.v.marne > 0.5 && couva <= 0) couva = 70;
          if (k % 20 === 0) fyzika.nactiOkoli(h.poloha.x, h.poloha.z);
          J.krok(1 / 60, { plyn: couva-- > 0 ? -1 : 1, zatacka: couva > 0 ? -zat : zat, smyk: nah() < 0.02, skok: k % 200 === 0 });
          const q = a.v.poloha; r.km += Math.abs(a.v.v) / 60000; r.max = Math.max(r.max, Math.abs(a.v.v) * 3.6); if (!(q.y > mapa.vyska(q.x, q.z) - 0.45)) r.propad++;
          if (k % 300 === 299) { stoji = Math.hypot(q.x - lx, q.z - lz) < 2 ? stoji + 1 : 0; lx = q.x; lz = q.z; }
        }
        const o = { x: a.v.poloha.x, y: a.v.poloha.y + 1, z: a.v.poloha.z };
        // Zaseknuté je auto jen tehdy, když z místa nevycouvá ani rovně, ani s volantem do strany.
        if (stoji > 1 && ![0, -1, 1].some((z) => { fyzika.nactiOkoli(o.x, o.z); for (let k = 0; k < 180; k++) J.krok(1 / 60, { plyn: -1, zatacka: z, smyk: false, skok: false }); return Math.hypot(a.v.poloha.x - o.x, a.v.poloha.z - o.z) > 2.5; })) r.zasek++;
        if (!Array.from({ length: 24 }, (_, i) => { const u = i * 0.785, y = [0.2, 0.7, 2][i >> 3], d = Math.hypot(1, y); return fyzika.volno(o, { x: Math.cos(u) / d, y: y / d, z: Math.sin(u) / d }, 80); }).some((d) => d >= 79)) r.vDome++;
        await new Promise((d) => setTimeout(d));
      }
      J.vystup(); v.push(r);
    }
    return v;
  });
  for (const r of jizdy) over(!r.propad && !r.vDome && !r.zasek, `${r.typ}: ${r.km.toFixed(1)} km divoké jízdy, nejvíc ${r.max.toFixed(0)} km/h, propadnutí ${r.propad}, v domě ${r.vDome}, zaseknutí ${r.zasek}`);

  // --- chodci uskočí, lavičky odletí a vrátí se, strážník chytí toho, kdo stojí ---
  const lide = await p.evaluate(async () => {
    const { fyzika, mapa, jizda: J, h, chodci: C, predmety: P, prusvih: S, kamera } = hra, V = J.vozy[1], v = { uskoku: 0, prekryti: 0 }; h.presun(0, 18); C.pocet = 20; J.nasedni(V);
    for (let kolo = 0; kolo < 70; kolo++) {
      for (let i = 0; i < 70; i++) C.obnov(1 / 30, h.poloha.x, h.poloha.z, null);
      const zivi = C.lide.filter((c) => c.zije), c = zivi[kolo % zivi.length]; if (!c) { fyzika.nactiOkoli(0, 18, true); V.v.presun(0, 18, 0); h.nasleduj(V.v); continue; }
      const a = kolo * 2.1, x = c.x + Math.sin(a) * 22, z = c.z + Math.cos(a) * 22;
      fyzika.nactiOkoli(x, z, true); if (!fyzika.jeVolno(x, mapa.vyska(x, z) + 0.1, z)) continue; V.v.presun(x, z, a); V.v.v = 14 + kolo % 9;
      for (let k = 0; k < 90; k++) {
        const q = V.v.poloha, r = Math.atan2(q.x - c.x, q.z - c.z) - V.v.uhel, o = Math.atan2(Math.sin(r), Math.cos(r));
        J.krok(1 / 60, { plyn: 1, zatacka: c.let || k > 70 ? 0 : Math.max(-1, Math.min(1, -o * 3)), smyk: false, skok: false }); v.uskoku += C.obnov(1 / 60, h.poloha.x, h.poloha.z, V.v).length;
        for (const d of C.lide) { const s = Math.sin(V.v.uhel), t = Math.cos(V.v.uhel), dx = d.x - q.x, dz = d.z - q.z, dy = d.y - q.y; if (d.zije && Math.abs(dx * s + dz * t) < 2 && Math.abs(dx * t - dz * s) < 0.8 && dy < 1.4 && dy > -1.8) v.prekryti++; }
      }
      await new Promise((r) => setTimeout(r));
    }
    const l = P.veci[3]; fyzika.nactiOkoli(l.x, l.z, true); V.v.presun(l.x + Math.sin(1) * 9, l.z + Math.cos(1) * 9, 1); V.v.v = 12;
    for (let k = 0; k < 90; k++) { J.krok(1 / 60, { plyn: 1, zatacka: 0, smyk: false, skok: false }); P.narazy(V.v); P.obnov(1 / 60); } v.odletela = l.pryc; for (let k = 0; k < 800; k++) P.obnov(1 / 60); v.vratila = !l.pryc;
    J.vystup(); h.presun(-3, 19); S.konec(); S.imunita = 0; S.pridej(70); v.mince = S.mince;
    for (let k = 0; k < 3600 && S.stav !== 'odjizdi'; k++) { const c = { x: h.poloha.x, y: h.poloha.y, z: h.poloha.z, rychlost: 0 }; S.krok(1 / 60, c); S.obnov(1 / 60, c, 1, kamera.oko); v.cas = k / 60; } v.chycen = S.stav === 'odjizdi'; v.pokuta = v.mince - S.mince;
    return v;
  });
  over(lide.uskoku > 20 && lide.prekryti === 0, `chodci vždy uskočí (${lide.uskoku}×, auto se nikoho nedotklo)`);
  over(lide.odletela && lide.vratila, 'lavička odletí a zase se vrátí');
  over(lide.chycen && lide.pokuta > 0 && await p.isVisible('#straznik'), `strážník chytí stojícího hráče za ${lide.cas.toFixed(0)} s a vezme ${lide.pokuta} mincí`);
  await p.tap('#straznik-slib'); over(await p.isHidden('#straznik'), 'po kázání se hraje dál');
} else if (cast === 'lide') {
  // Lidé: každá postava stojí na volném dostupném místě, jde s ní mluvit, prosba se dá splnit, paměť se uloží; pokec s chodci a gesta.
  await p.tap('#preskocit'); await p.evaluate(() => { if (window.hra) hra.pozar.za = 1e9; }); await p.evaluate(() => { hra.kreslic.setAnimationLoop(null); hra.obloha.hodina = 11; });
  const n = await p.evaluate(async () => {
    const { lide, h, fyzika, mapa, graf, mise, chodci, jizda, kamera, ui, prusvih, postava } = hra, dt = 1 / 60, v = { mista: [], mluvi: [], prosby: [], casy: [], veci: [] }, klik = (i = 0) => document.querySelectorAll('#rozhovor-volby button')[i].click(); let krokuCelkem = 0;
    const snimek = () => { mise.obnov(dt, kamera.oko, true); lide.obnov(dt, kamera.oko, true); if (!ui.otevreno) chodci.obnov(dt, h.poloha.x, h.poloha.z, jizda.aktivni?.v ?? null); };
    const zem = (x, z) => mapa.vyska(x, z), volno = (x, z) => { fyzika.nactiOkoli(x, z, true); return fyzika.jeVolno(x, zem(x, z) + 0.15, z) && !mapa.jeVoda(x, z) && !mapa.zaOkrajem(x, z).kolik; };
    const start = graf.pobliz({ x: -6, z: 16 }), dojdu = (x, z) => { const c = graf.pobliz({ x, z }), k = graf.cesta(start, c, 9000).at(-1); return Math.hypot(graf.x[k] - x, graf.z[k] - z); };
    // hráč doběhne rovně k cíli; když se zasekne o překážku, chvíli jde stranou
    const dobehni = (cil, max = 60 * 45) => { let i = 0, stoji = 0, bok = 0, lx = h.poloha.x, lz = h.poloha.z, cesta = null; for (; i < max; i++) { let c = cil(); if (!c || ui.otevreno) break; if (c.primo === false) { cesta ??= graf.cesta(graf.pobliz(h.poloha), graf.pobliz(c), 9000).map((q) => ({ x: graf.x[q], z: graf.z[q] })); while (cesta.length && Math.hypot(cesta[0].x - h.poloha.x, cesta[0].z - h.poloha.z) < 1.2) cesta.shift(); if (cesta.length) c = cesta[0]; } if (i % 15 === 0) fyzika.nactiOkoli(h.poloha.x, h.poloha.z); const dx = c.x - h.poloha.x, dz = c.z - h.poloha.z, d = Math.hypot(dx, dz) || 1; if (i % 20 === 19) { stoji = Math.hypot(h.poloha.x - lx, h.poloha.z - lz) < 0.6 ? stoji + 1 : 0; if (stoji) bok = 40 + stoji * 25; lx = h.poloha.x; lz = h.poloha.z; } const s = bok-- > 0 ? (Math.floor(stoji / 3) % 2 ? -1 : 1) : 0; h.krok(dt, s ? { x: (dx * 0.3 - dz * s) / d, z: (dz * 0.3 + dx * s) / d } : { x: dx / d, z: dz / d }); snimek(); } krokuCelkem += i; return i / 60; };
    for (const o of lide.osoby) {
      const d = o.d, k = o.f.doma; for (const m of [k, ...(d.mista ?? [])]) { const dal = dojdu(m.x, m.z); if (!volno(m.x, m.z) || dal > 45) v.mista.push(`${d.jmeno} (volno ${volno(m.x, m.z)}, od cesty ${dal.toFixed(0)} m)`); }
      let u = 0; for (; u < 12; u++) if (volno(k.x + Math.cos(u * 0.52) * 2.4, k.z + Math.sin(u * 0.52) * 2.4)) break; h.presun(k.x + Math.cos(u * 0.52) * 2.4, k.z + Math.sin(u * 0.52) * 2.4); fyzika.nactiOkoli(h.poloha.x, h.poloha.z, true); h.rychlost = 0; h.krok(dt, { x: 0, z: 0 }); snimek(); snimek();
      lide.promluv(); const prvni = document.querySelector('#rozhovor-jmeno').textContent === d.jmeno && document.querySelector('#rozhovor-mista').textContent === d.zacatek.text; klik(1); const odpoved = document.querySelector('#rozhovor-mista').textContent === d.zacatek.volby[1][1], m = mise.zadava(d.id) ? 1 : 0; klik(1 + m); const novinka = d.povidky.includes(document.querySelector('#rozhovor-mista').textContent); klik(m); klik(0);
      if (!prvni || !odpoved || !novinka || !lide.prosba || ui.otevreno) { v.mluvi.push(`${d.jmeno} ${prvni} ${odpoved} ${novinka} ${!!lide.prosba}`); mise.rozhovor.zavri(); }
      for (const q of d.prosba.kroky) for (const [x, z] of q.body ?? (q.x !== undefined ? [[q.x, q.z]] : [])) if (!volno(x, z)) v.veci.push(`${d.jmeno} ${x},${z}`);
      const mince = prusvih.mince; let cas = 0;
      if (d.prosba.cim === 'kolo') jizda.nasedni(jizda.vozy[0]);
      for (let kolo = 0; kolo < 8 && lide.prosba; kolo++) {
        const q = lide.prosba.krokTed; if (!q) break;
        if (d.prosba.cim === 'kolo' && q.typ === 'bod') { const c = lide.prosba.cil(); jizda.aktivni.v.presun(c.x, c.z, 0); h.nasleduj(jizda.aktivni.v); lide.prosba.krok(dt); if (lide.prosba?.krokTed?.typ === 'zpet') jizda.vystup(); continue; }
        if (q.typ === 'pokec' || q.gesto === 'placak') { for (let i = 0; i < 90; i++) snimek(); const c = lide.prosba.cil(); if (c.x === h.poloha.x) { chodci.lide[kolo].zije = true; continue; } h.presun(c.x + 1, c.z); fyzika.nactiOkoli(c.x, c.z, true); snimek(); if (q.typ === 'pokec') { lide.promluv(); mise.rozhovor.zavri(); } else { postava.gesto = null; lide.gesta.udelej('placak'); postava.gesto = null; } continue; }
        if (q.gesto === 'tanec') { const c = lide.prosba.cil(); cas += dobehni(() => (Math.hypot(c.x - h.poloha.x, c.z - h.poloha.z) > 3 ? c : null)); snimek(); lide.gesta.udelej('tanec'); postava.gesto = null; continue; }
        cas += dobehni(() => (lide.prosba?.krokTed === q ? lide.prosba.cil() : null)); if (krokuCelkem > 3000) { krokuCelkem = 0; await new Promise((r) => setTimeout(r)); }
      }
      for (let i = 0; i < 5 && lide.prosba; i++) snimek(); if (lide.prosba || prusvih.mince - mince !== d.prosba.odmena || !lide.pamet.prosby[d.id]) { v.prosby.push(`${d.jmeno}: krok ${lide.prosba?.krokTed?.typ}, ${h.poloha.x.toFixed(0)},${h.poloha.z.toFixed(0)}, mince ${prusvih.mince - mince}`); lide.zrusProsbu(false); } v.casy.push(`${d.id} ${cas.toFixed(0)}`); mise.rozhovor.zavri(); if (jizda.aktivni) jizda.vystup();
    }
    v.nej = lide.pamet.nej.hajny; return v;
  });
  over(!n.mista.length, `postavy stojí na volných a dostupných místech ${n.mista.join('; ')}`); over(!n.mluvi.length, `s každou postavou se dá promluvit a vzít prosbu ${n.mluvi.join('; ')}`); over(!n.veci.length, `věci k prosbám leží na volných místech ${n.veci.join('; ')}`);
  over(!n.prosby.length, `všechny prosby jdou splnit a zaplatí se jednou (sekundy: ${n.casy.join(', ')}) ${n.prosby.join('; ')}`); over(n.nej > 30 && n.nej < 75, `kolečko po oválu za ${n.nej} s`);
  const c = await p.evaluate(async () => {
    const { lide, h, fyzika, chodci, kamera, mise, ui, postava, obloha, naHrbitove, jizda, prusvih, mapa } = hra, dt = 1 / 60, v = {}, snimek = (kolik = 1) => { for (let i = 0; i < kolik; i++) { mise.obnov(dt, kamera.oko, true); lide.obnov(dt, kamera.oko, true); if (!ui.otevreno) chodci.obnov(dt, h.poloha.x, h.poloha.z, null); postava.zagestikuluj(ui.otevreno ? 0 : dt); } }, tl = () => [...document.querySelectorAll('#rozhovor-volby button')], text = () => document.querySelector('#rozhovor-mista').textContent;
    h.presun(-6, 16); h.rychlost = 0; fyzika.nactiOkoli(-6, 16, true); snimek(120); const k = chodci.kolem(-6, 16, 90).find((q) => ![...lide.osoby, ...mise.lide].some((o) => Math.hypot(o.f.kde.x - q.x, o.f.kde.z - q.z) < 6)); h.presun(k.x + 1.2, k.z); fyzika.nactiOkoli(k.x, k.z, true); snimek(2);
    v.tlacitko = document.querySelector('#mluv').textContent; const pokecy = lide.pamet.pokecy; lide.promluv(); v.pokec = ui.otevreno && lide.pamet.pokecy === pokecy + 1 && text().length > 5; const x0 = k.x, z0 = k.z; snimek(90); v.stoji = Math.hypot(k.x - x0, k.z - z0) < 0.05; tl()[1].click(); v.vtip = text().length > 20 && tl().length === 2; tl()[0].click(); snimek(30);
    v.placak = !ui.otevreno && lide.pamet.placaky > 0 && k.gesto?.typ === 'placak' && Math.hypot(k.x - h.poloha.x, k.z - h.poloha.z) < 1.3; snimek(200); v.jdeDal = k.stoji <= 0 && !k.gesto;
    lide.pamet.potkal = {}; h.presun(k.x + 1.2, k.z); fyzika.nactiOkoli(k.x, k.z, true); snimek(2); lide.promluv(); tl()[0].click(); v.tip = tl().length; if (v.tip === 2) tl()[0].click(); else mise.rozhovor.zavri(); v.cil = !!mise.cilCesty(); mise.nastavCil(null);
    // zamávání a tanec: okolí se přidá, na hřbitově se netancuje, v autě tlačítko zmizí
    h.presun(-6, 16); snimek(30); const okolo = () => chodci.kolem(h.poloha.x, h.poloha.z, 9).length; for (let i = 0; i < 20 && !okolo(); i++) { snimek(60); } const q = chodci.kolem(h.poloha.x, h.poloha.z, 60)[0]; h.presun(q.x + 3, q.z); lide.gesta.udelej('mavani'); snimek(60); v.mava = q.gesto?.typ === 'mavani'; snimek(140); h.presun(q.x + 3, q.z); lide.gesta.udelej('tanec'); snimek(90); v.tanci = q.gesto?.typ === 'tanec' && postava.gesto?.typ === 'tanec'; h.rychlost = 5; snimek(2); v.konecTance = !postava.gesto; h.rychlost = 0; snimek(200);
    h.presun(-240, -20); if (naHrbitove(-240, -20)) { lide.gesta.udelej('tanec'); v.hrbitov = !postava.gesto; } else v.hrbitov = 'není hřbitov';
    // den a noc: paní Zvěstová se večer přesune ke kavárně
    const z = lide.osoby.find((o) => o.d.id === 'zvestova'); h.presun(-400, 100); obloha.hodina = 20; snimek(3); v.vecer = Math.hypot(z.f.kde.x - 60, z.f.kde.z - 64) < 1; obloha.hodina = 11; snimek(3); v.rano = Math.hypot(z.f.kde.x + 10, z.f.kde.z - 21) < 1;
    // opakovaná prosba platí míň, zrušení nenechá nic ležet, mise prosbu ukončí
    const bara = lide.osoby.find((o) => o.d.id === 'hruska').d, predmetu = hra.jizda.vozy.length, scena = hra.postava.telo.parent.children.length; lide.zacniProsbu(bara); v.lezi = hra.postava.telo.parent.children.length - scena; lide.zrusProsbu(false); v.uklizeno = hra.postava.telo.parent.children.length === scena; lide.zacniProsbu(bara); h.presun(-6, 16); mise.zacni(mise.lide[0].zadani); v.mise = !lide.prosba && !!mise.bezi; mise.vzdej();
    lide.uloz(); return v;
  });
  over(c.tlacitko === 'Pokecat' && c.pokec && c.stoji && c.vtip, `pokec s kolemjdoucím: zastaví se, odpoví a umí vtip (${c.tlacitko}, ${c.pokec}, ${c.stoji}, ${c.vtip})`); over(c.placak && c.jdeDal, `placák: přijde na dosah a pak jde dál (${c.placak}, ${c.jdeDal})`); over(c.tip === 2 && c.cil, 'kolemjdoucí poradí, kam jít, a šipky tam vedou');
  over(c.mava && c.tanci && c.konecTance, `na zamávání i tanec okolí reaguje, chůze tanec ukončí (${c.mava}, ${c.tanci}, ${c.konecTance})`); over(c.hrbitov === true, `na hřbitově se netancuje ${c.hrbitov}`); over(c.vecer && c.rano, 'paní Zvěstová je večer u kavárny a ráno zpátky'); over(c.lezi === 5 && c.uklizeno && c.mise, `zrušená prosba po sobě uklidí a mise ji ukončí (${c.lezi}, ${c.uklizeno}, ${c.mise})`);
  await p.reload(); await p.waitForSelector('#hrat:not([hidden])', { timeout: 60_000 }); over(await p.evaluate(() => Object.keys(hra.lide.pamet.prosby).length === hra.lide.osoby.length && hra.lide.pamet.placaky > 0), 'po novém otevření si postavy hráče pamatují');
  await p.click('#hrat'); await p.tap('#preskocit'); await p.evaluate(() => { if (window.hra) hra.pozar.za = 1e9; }); await p.tap('#gesta-tl'); await p.tap('#gesto-mavani'); over(await p.evaluate(() => hra.postava.gesto?.typ === 'mavani' && document.querySelector('#gesta').hidden), 'gesto jde vybrat prstem'); await p.tap('#pauza'); await p.tap('#lide-tl'); over(await p.evaluate(() => document.querySelectorAll('#lide-seznam .clovek').length === 12), 'aplikace Lidi ukazuje všechny');
} else if (cast === 'chodci') {
  // Lidé chodí po chodnících: silnici jen přejdou, nezaseknou se a nejsou ve zdi.
  const v = await p.evaluate(() => {
    hra.kreslic.setAnimationLoop(null); const { chodci: C, chodniky: S, fyzika: f, mapa, kreslic } = hra, ven = []; void kreslic; C.pocet = 24;
    for (const [n, x, z] of [['náměstí', -3, 19], ['Linecká', -150, 40], ['Šumavská', 131, 480], ['nádraží', -300, 60], ['škola', -560, 60], ['Omlenická', 200, -30]]) {
      f.nactiOkoli(x, z, true); let nasilnici = 0, celkem = 0, dlouho = 0, zed = 0, nejdelsi = 0; const od = new Map(), stoji = new Map(); for (let i = 0; i < 90 * 20; i++) {
        const t = performance.now(); C.obnov(1 / 20, x, z, null); nejdelsi = Math.max(nejdelsi, performance.now() - t);
        for (const c of C.lide) { if (!c.zije) continue; const s = S.co(c.x, c.z) === 3; od.set(c.i, s ? (od.get(c.i) ?? 0) + 0.05 : 0); dlouho = Math.max(dlouho, od.get(c.i)); if (i % 10) continue; celkem++; if (s) nasilnici++; const m = stoji.get(c.i), d = m ? Math.hypot(c.x - m.x, c.z - m.z) : 9; stoji.set(c.i, d > 1 ? { x: c.x, z: c.z, t: 0 } : { ...m, t: m.t + 0.5 }); if (stoji.get(c.i).t > 15) zed++; }
      }
      ven.push({ n, zije: C.lide.filter((c) => c.zije).length, podil: Math.round(nasilnici / celkem * 100), dlouho, zed, nejdelsi });
    }
    void mapa; return ven;
  });
  for (const m of v) over(m.zije === 24 && m.podil <= 16 && !m.zed, `${m.n}: na silnici jen přecházejí (${m.podil} % času, nejdéle ${m.dlouho.toFixed(0)} s), nikdo se nezasekl (${m.zed}), výpočet nejvýš ${m.nejdelsi.toFixed(0)} ms`);
} else if (cast === 'nastroje') {
  // Nástroje: foťák s úkoly a albem, florbalka s míčkem, baterka s kočkami, megafon se strážníkem.
  await p.tap('#preskocit'); await p.evaluate(() => { if (window.hra) hra.pozar.za = 1e9; }); await p.evaluate(() => { hra.obloha.stoji = 11; hra.obloha.hodina = 11; hra.h.presun(-3, 19); hra.h.natoceni = hra.kamera.uhel = 0; }); await p.waitForTimeout(300);
  const stav = (f) => p.evaluate(f);
  // foťák prstem: vyfotit, selfie, zavřít a otevřít v albu
  await p.tap('#gesta-tl'); await p.tap('#nastroj-fotak'); await p.waitForTimeout(400); over(await p.isVisible('#foto-spoust') && await stav(() => !!hra.kamera.foto && !hra.postava.telo.visible), 'foťák ukáže pohled očima postavy');
  await stav(() => { hra.kamera.uhel = -0.15; }); await p.waitForTimeout(200); await p.tap('#foto-spoust'); await p.waitForFunction(() => hra.nastroje.fotak.album.fotky.length === 1); over(await stav(() => hra.nastroje.pamet.ukoly.includes('kasna') && hra.prusvih.mince === 110), 'fotka kašny splní foto úkol a zaplatí se');
  await p.tap('#foto-zoom'); await p.waitForTimeout(200); over(await stav(() => hra.kamera.oko.fov < 45), 'přiblížení zužuje záběr'); await p.tap('#foto-selfie'); await p.waitForTimeout(300); over(await stav(() => { const { h, kamera, postava } = hra, o = kamera.oko.position, k = h.poloha, r = Math.atan2(-(o.x - k.x), -(o.z - k.z)) - h.natoceni; return postava.telo.visible && Math.abs(Math.atan2(Math.sin(r), Math.cos(r))) < 0.15; }), 'u selfie se postava dívá do foťáku');
  await p.tap('#foto-zavri'); await p.waitForTimeout(300); over(await stav(() => !hra.kamera.foto && !hra.ui.otevreno && Math.abs(hra.kamera.oko.fov - 70) < 1), 'křížek foťák zavře a nic dalšího neotevře');
  await p.reload(); await p.waitForSelector('#hrat:not([hidden])', { timeout: 60_000 }); await p.tap('#hrat'); await p.tap('#preskocit'); await p.evaluate(() => { if (window.hra) hra.pozar.za = 1e9; }); await p.tap('#pauza'); await p.tap('#album-tl'); await p.waitForSelector('.fotky img'); over(await stav(() => { const i = document.querySelector('.fotky img'); return i.naturalHeight > 500 && document.querySelectorAll('.ukoly .je').length === 1; }), 'fotka v albu přežije nové otevření hry');
  await p.tap('.fotky button'); await p.tap('#album-smaz'); over(await stav(() => hra.nastroje.fotak.album.fotky.length === 1), 'smazání se nejdřív zeptá'); await p.tap('#album-smaz'); await p.waitForFunction(() => !document.querySelector('.fotky img') && document.querySelector('#album-detail').hidden); await p.tap('#album .zavri');
  // všechny foto úkoly se dají splnit
  const n = await p.evaluate(async () => {
    hra.kreslic.setAnimationLoop(null); const { h, fyzika, kamera, mapa, nastroje: N, lide, chodci, prusvih, obloha, ovladani, kreslic, scena } = hra, F = N.fotak, v = { ukoly: [] }, platno = document.querySelector('#platno'), dt = 1 / 60; void scena;
    const U = (await Promise.resolve(F)).constructor, seznam = [...document.querySelectorAll('.ukoly li')].length; v.seznam = seznam; void U;
    const mir = (c, dal, vys) => { for (let r = dal; r <= dal + 12; r += 3) for (let i = 0; i < 24; i++) { const u = i * Math.PI / 12, x = c.x + Math.sin(u) * r, z = c.z + Math.cos(u) * r; fyzika.nactiOkoli(x, z, true); if (!fyzika.jeVolno(x, mapa.vyska(x, z) + 0.15, z)) continue; h.presun(x, z); kamera.uhel = u; const oko = mapa.vyska(x, z) + 1.7; kamera.foto ?? F.zapni(); if (kamera.foto.selfie) F.selfie(); for (let k = 0; k < 8; k++) kamera.obnov(dt, h.poloha, ovladani, null); kamera.sklon = -Math.atan2(vys - oko, r); kamera.obnov(dt, h.poloha, ovladani, null); kamera.oko.updateMatrixWorld(); if (vyzkousej()) return true; } return false; };
    let ted = null; const vyzkousej = () => F.splnuje(ted), over = (id, ok) => { if (!ok) v.ukoly.push(id); }, uk = (id) => (ted = F.ukol(id));
    for (const id of ['kasna', 'vez', 'kino', 'hasici', 'koza']) { const u = uk(id); over(id, mir(u, id === 'vez' ? 22 : id === 'koza' ? 6 : 9, u.vyska ?? mapa.vyska(u.x, u.z) + u.y)); }
    const kde = (id) => lide.osoby.find((o) => o.d.id === id).f.kde; uk('baron'); over('baron', mir(kde('baron'), 3, kde('baron').y + 1.5)); { const u = uk('dvojice'); over('dvojice', mir(u, 9, u.vyska)); }
    const selfie = (x, z, u) => { h.presun(x, z); fyzika.nactiOkoli(x, z, true); if (!kamera.foto.selfie) F.selfie(); kamera.uhel = u; for (let k = 0; k < 8; k++) kamera.obnov(dt, h.poloha, ovladani, null); kamera.oko.updateMatrixWorld(); return vyzkousej(); };
    uk('selfie'); let ok = false; for (let i = 0; i < 24 && !ok; i++) { const u = i * Math.PI / 12, k = kde('hajny'); ok = selfie(k.x + Math.sin(u) * 1.6 + Math.cos(u) * 0.8, k.z + Math.cos(u) * 1.6 - Math.sin(u) * 0.8, u); } over('selfie', ok); uk('blancak'); over('blancak', selfie(641, -300, 1)); uk('selfie'); v.sam = selfie(-520, 60, 1);
    h.presun(-3, 19); for (let i = 0; i < 90; i++) chodci.obnov(dt, -3, 19, null); uk('tanec'); const c = chodci.kolem(-3, 19, 90)[0]; chodci.zahraj(c, { typ: 'tanec', t: 0.1 }); over('tanec', mir(c, 4, c.y + 1.4)); uk('zapad'); obloha.stoji = null; obloha.hodina = 18.6; ok = false;
    for (const [x, z] of [[641, -300], [516, 128], [-690, -97]]) { h.presun(x, z); fyzika.nactiOkoli(x, z, true); if (kamera.foto.selfie) F.selfie(); obloha.obnov(0, kamera.oko.position, h.poloha); const s = obloha.slunce.position.clone().sub(obloha.slunce.target.position).normalize(); kamera.uhel = Math.atan2(-s.x, -s.z); kamera.sklon = -Math.asin(s.y); for (let k = 0; k < 8; k++) kamera.obnov(dt, h.poloha, ovladani, null); kamera.oko.updateMatrixWorld(); ok ||= vyzkousej(); } over('zapad', ok);
    uk('straznik'); h.presun(-3, 19); fyzika.nactiOkoli(-3, 19, true); prusvih.stav = 'honi'; prusvih.jezdec.presun(-3, 28, 0); prusvih.jezdec.dopocti(1, 0); over('straznik', mir(prusvih.jezdec.kde, 5, prusvih.jezdec.kde.y + 1.4)); prusvih.konec(); F.vypni(); void kreslic; void platno; return v;
  });
  over(!n.ukoly.length, `všechny foto úkoly jdou splnit ${n.ukoly.join(', ')}`); over(!n.sam, 'selfie bez nikoho se za společné nepočítá');
  const m = await p.evaluate(() => {
    const { h, fyzika: f, mapa, nastroje: N, kamera, chodci, lide, prusvih, obloha, jizda, ui, postava } = hra, dt = 1 / 60, v = { kocky: [] }, MI = N.micek, smi = () => N.obnov(dt, true, false), stoj = (x, z, u) => { h.presun(x, z); h.rychlost = 0; h.natoceni = kamera.uhel = u; f.nactiOkoli(x, z, true); }, strel = (s) => { N.stiskni(); N.nabiji = s * 0.9; N.pust(); }; kamera.rezim = 0;
    const kopni = (x, z, u, s, kroku = 900) => { stoj(x, z, u); N.schovej(); N.vezmi('florbalka'); smi(); for (let i = 0; i < 40; i++) N.krok(dt); const g = N.pamet.micek.goly; strel(s); let vys = 0, pod = 0; for (let i = 0; i < kroku; i++) { N.krok(dt); vys = Math.max(vys, MI.p.y - mapa.vyska(MI.p.x, MI.p.z)); pod = Math.min(pod, MI.p.y - mapa.vyska(MI.p.x, MI.p.z)); if (N.pamet.micek.goly > g) return { gol: true, i, vys, pod }; if (MI.drzim) return { zpet: true, i, vys, pod }; } return { vys, pod, x: MI.p.x, z: MI.p.z }; };
    const mince = prusvih.mince; v.goly = [0.2, 0.5, 0.8, 1].map((s) => !!kopni(131, 500.5, -1.6, s).gol); v.prvni = prusvih.mince - mince; v.fotbal = !!kopni(548, 136, -1.7, 0.7).gol; v.vedle = !!kopni(131, 500.5, 0, 0.5).gol; v.zezadu = !!kopni(143, 501.5, 1.57, 0.7).gol;
    const zed = kopni(-3, 30, 3.1, 1, 300); v.zed = zed.z < 60 && zed.pod > -0.5; v.vrati = !!kopni(-520, 60, 1, 0.4, 1200).zpet;
    // náhodné rány: míček se nikdy neztratí pod zemí ani v domě navždy
    let r = 7; const nah = () => (r = r * 16807 % 2147483647) / 2147483647; v.ztraceny = 0; for (let i = 0; i < 40; i++) { const o = [[-3, 19], [131, 505], [-150, 85], [516, 97], [-243, 129]][i % 5], q = kopni(o[0], o[1], nah() * 6.28, nah(), 1900); if (q.pod < -0.6 || !Number.isFinite(q.vys) || !(q.gol || q.zpet)) v.ztraceny++; }
    stoj(-3, 19, 0); N.schovej(); for (let i = 0; i < 60; i++) chodci.obnov(dt, -3, 19, null); const c = chodci.kolem(-3, 19, 90)[0]; c.stoji = 20; f.nactiOkoli(c.x, c.z, true); let pr = false; for (let i = 0; i < 12 && !pr; i++) { const u = i * Math.PI / 6, x = c.x + Math.sin(u) * 5, z = c.z + Math.cos(u) * 5; if (!f.jeVolno(x, mapa.vyska(x, z) + 0.15, z)) continue; stoj(x, z, u); N.schovej(); N.vezmi('florbalka'); smi(); for (let k = 0; k < 40; k++) N.krok(dt); strel(0.25); let t = 0; for (let k = 0; k < 400 && !MI.drzim; k++) { N.krok(dt); if (MI.volny < 0) t = 1; } pr = !!t && MI.drzim; } v.prihravka = pr;
    // hřbitov, voda a auto
    stoj(-240, -20, 0); smi(); v.hrbitov = N.drzi === null; N.vezmi('megafon'); v.hrbitov &&= N.drzi === null; stoj(-3, 19, 0); N.vezmi('florbalka'); jizda.pristav(jizda.vozy[0], 0, 22, 0); jizda.nasedni(jizda.vozy[0]); N.obnov(dt, false, false); v.vuz = !MI.sit.visible; jizda.vystup(); smi(); v.vuz &&= MI.sit.visible; N.schovej();
    // baterka a kočky
    obloha.stoji = null; obloha.hodina = 23; N.vezmi('baterka'); const pred = prusvih.mince; for (const q of N.baterka.kocky) { let ok = false; const volno = (f.nactiOkoli(q.d.x, q.d.z, true), f.jeVolno(q.d.x, mapa.vyska(q.d.x, q.d.z) + 0.15, q.d.z)), n0 = N.pamet.kocky.length; for (let i = 0; i < 8 && !ok; i++) { const u = i * Math.PI / 4, x = q.d.x + Math.sin(u) * 3, z = q.d.z + Math.cos(u) * 3; if (!f.jeVolno(x, mapa.vyska(x, z) + 0.15, z)) continue; stoj(x, z, u); for (let k = 0; k < 40; k++) smi(); ok = N.pamet.kocky.length > n0; } if (!ok || !volno) v.kocky.push(q.d.jmeno); } v.zaKocky = prusvih.mince - pred; stoj(-3, 19, 0); obloha.hodina = 12; smi(); v.denKocky = N.baterka.kocky.every((q) => !q.sit.visible); N.schovej();
    // megafon
    obloha.hodina = 12; prusvih.konec(); prusvih.imunita = 0; stoj(-3, 19, 0); for (let i = 0; i < 240; i++) chodci.obnov(dt, -3, 19, null); N.vezmi('megafon'); smi(); const M = N.megafon, lidi = () => chodci.kolem(-3, 19, 45), beh = (s) => { for (let i = 0; i < s * 60; i++) { chodci.obnov(dt, -3, 19, null); smi(); } }; for (let i = 0; i < 40 && lidi().length < 3; i++) beh(1); v.lidi = lidi().length;
    M.zakric('ahoj'); beh(1.6); v.mava = lidi().filter((q) => q.gesto?.typ === 'mavani').length; beh(2); const l = lidi().slice(0, 3), d0 = l.map((q) => Math.hypot(q.x + 3, q.z - 19)); M.zakric('pizza'); beh(7); v.bliz = l.filter((q, i) => Math.hypot(q.x + 3, q.z - 19) < Math.max(4.5, d0[i] - 4)).length; const l2 = lidi().slice(0, 3), d1 = l2.map((q) => Math.hypot(q.x + 3, q.z - 19)); M.zakric('rozchod'); beh(3); v.dal = l2.filter((q, i) => Math.hypot(q.x + 3, q.z - 19) > d1[i] + 1).length; v.chodi = (beh(9), lidi().every((q) => !q.jde));
    const oko = kamera.oko; for (let i = 0; i < 5; i++) { M.pauza = 0; M.zakric('ahoj'); beh(0.4); } prusvih.obnov(dt, { x: -3, y: h.poloha.y, z: 19, rychlost: 0 }, 1, oko); v.honi = prusvih.stav === 'honi'; prusvih.jezdec.presun(-3, 21, 0); for (let i = 0; i < 80 && !ui.otevreno; i++) { prusvih.krok(dt, { x: -3, y: h.poloha.y, z: 19, rychlost: 0 }); prusvih.obnov(dt, { x: -3, y: h.poloha.y, z: 19, rychlost: 0 }, 1, oko); } v.kazani = document.querySelector('#straznik-slib').textContent; document.querySelector('#straznik-slib').click(); N.schovej(); void lide; void postava; return v;
  });
  over(m.goly.every(Boolean) && m.fotbal && m.prvni === 10, `gól jde dát slabě i silně, na florbal i na fotbal (${m.goly}, ${m.fotbal}, první gól ${m.prvni} mincí)`); over(!m.vedle && !m.zezadu, `střela vedle ani zezadu gól není (${m.vedle}, ${m.zezadu})`); over(m.zed && m.vrati && !m.ztraceny, `míček se odrazí od domu, vrátí se a nikdy se neztratí (${m.zed}, ${m.vrati}, ztracených ${m.ztraceny} ze 40)`);
  over(m.prihravka, 'trefený kolemjdoucí míček vrátí'); over(m.hrbitov && m.vuz, `na hřbitově se nástroje schovají a v jízdě také (${m.hrbitov}, ${m.vuz})`); over(!m.kocky.length && m.zaKocky === 80 && m.denKocky, `všechny noční kočky jdou najít baterkou, ve dne nejsou (${m.zaKocky} mincí) ${m.kocky.join(', ')}`);
  over(m.mava > 0 && m.bliz > 0 && m.dal > 0 && m.chodi, `megafon: lidé zamávají, přiběhnou, rozejdou se a jdou dál (z ${m.lidi}: ${m.mava}, ${m.bliz}, ${m.dal}, ${m.chodi})`); over(m.honi && m.kazani.includes('šeptat'), `kdo moc křičí, má na krku strážníka (${m.honi}, ${m.kazani})`);
  await p.reload(); await p.waitForSelector('#hrat:not([hidden])', { timeout: 60_000 }); over(await stav(() => hra.nastroje.pamet.kocky.length === 8 && hra.nastroje.pamet.micek.goly > 4), 'góly a kočky se pamatují');
  await p.tap('#hrat'); await p.tap('#preskocit'); await p.evaluate(() => { if (window.hra) hra.pozar.za = 1e9; }); await p.tap('#pauza'); await p.tap('#batoh-tl'); await p.tap('#batoh-florbalka'); await p.waitForTimeout(300); over(await p.isVisible('#akce-tl') && await stav(() => !hra.ui.otevreno && hra.nastroje.drzi === 'florbalka'), 'nástroj jde vzít z batohu');
  for (const [width, height] of [[390, 844], [844, 390], [667, 375], [360, 640]]) { await p.setViewportSize({ width, height }); await p.waitForTimeout(200); await stav(() => { document.querySelector('#gesta').hidden = false; }); const mimo = await stav(() => { const B = [...document.querySelectorAll('#gesta button, #akce-tl, #gesta-tl, #skok, #pauza, #mapa-hud, #kamera')].map((b) => ({ id: b.id, r: b.getBoundingClientRect() })), ven = B.filter(({ r }) => r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight).map((b) => b.id); for (const a of B) for (const b of B) if (a.id < b.id && a.r.left < b.r.right - 1 && b.r.left < a.r.right - 1 && a.r.top < b.r.bottom - 1 && b.r.top < a.r.bottom - 1) ven.push(`${a.id}×${b.id}`); document.querySelector('#gesta').hidden = true; return ven; }); over(!mimo.length, `nabídka nástrojů se vejde na ${width} × ${height} ${mimo.join(', ')}`); }
} else if (cast === 'mobil') {
  // Mobil: otevření tlačítkem, mapa, navedení na místo, přiblížení prsty, batoh, klávesa M a dojití do cíle.
  await p.tap('#preskocit'); await p.evaluate(() => { if (window.hra) hra.pozar.za = 1e9; }); await p.evaluate(() => hra.h.presun(-6, 16)); await p.waitForTimeout(400);
  const vidi = (id) => p.locator(id).isVisible(), hraje = () => p.evaluate(() => !hra.ui.otevreno);
  await p.tap('#pauza'); over(await vidi('#mapa-tl') && !(await hraje()), 'mobil se otevře a hra stojí');
  for (const a of ['mapa', 'lide', 'album', 'denik', 'batoh', 'odvoz', 'nastaveni', 'ohre']) { await p.tap(`#${a}-tl`); const je = await vidi(`#${a} .obsah`); await p.tap(`#${a}-zpet`); if (!je || !(await vidi('#mapa-tl'))) over(false, `aplikace ${a} se otevře a vrátí zpět`); }
  await p.tap('#odvoz-tl'); await p.tap('#odvoz .zavri'); over(await hraje() && !(await vidi('#menu')), 'křížek zavře celý mobil');
  await p.tap('#mapa-hud'); await p.waitForFunction(() => hra.telefon.mapka.nactena); over(await vidi('#mapa-platno'), 'tlačítko mapy ji otevře rovnou');
  await p.tap('#mapa-mista'); await p.tap('#mapa-seznam button:has-text("Plácek za poštou")');
  over(await vidi('#mapa-ukaz') && await p.evaluate(() => hra.telefon.cesta.length > 5), 'výběr místa ukáže cestu na mapě');
  await p.tap('#mapa-ukaz'); await p.waitForTimeout(700); over(await hraje() && await vidi('#ukol') && await p.evaluate(() => hra.mise.trasa.sit.count > 3), 'po „Ukázat cestu“ vedou žluté šipky');
  // klepnutí do mapy a dva prsty
  await p.tap('#mapa-hud'); await p.waitForTimeout(200); const kde = await p.locator('#mapa-platno').boundingBox(), sx = kde.x + kde.width / 2, sy = kde.y + kde.height / 3;
  const cdp = await p.context().newCDPSession(p), dotyk = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints }), M = () => p.evaluate(() => { const { x, z, meritko } = hra.telefon.mapka; return { x, z, meritko }; });
  const m0 = await M(); await dotyk('touchStart', [{ x: sx - 30, y: sy, id: 1 }, { x: sx + 30, y: sy, id: 2 }]); for (let i = 1; i <= 5; i++) await dotyk('touchMove', [{ x: sx - 30 - i * 10, y: sy, id: 1 }, { x: sx + 30 + i * 10, y: sy, id: 2 }]); await dotyk('touchEnd', []); const m1 = await M();
  over(m1.meritko > m0.meritko * 1.8, `dvěma prsty se mapa přiblíží (${m0.meritko.toFixed(2)} → ${m1.meritko.toFixed(2)})`);
  await dotyk('touchStart', [{ x: sx, y: sy, id: 1 }]); for (let i = 1; i <= 5; i++) await dotyk('touchMove', [{ x: sx + i * 12, y: sy, id: 1 }]); await dotyk('touchEnd', []); const m2 = await M(); over(Math.abs((m1.x - m2.x) * m2.meritko - 60) < 12 && Math.abs(m2.z - m1.z) < 2, 'prstem se mapa posune přesně o tah');
  await p.evaluate(() => hra.telefon.mapka.stred({ x: 220, z: 60 }, 3)); await p.touchscreen.tap(sx, sy); over(await p.evaluate(() => { const { vyber, mapka: k } = hra.telefon, q = vyber && k.naObraz(vyber); return !!q && Math.hypot(q.x - k.platno.clientWidth / 2, q.y - k.platno.clientHeight / 3) < 28; }), 'klepnutí do mapy vybere místo pod prstem');
  await p.evaluate(() => hra.telefon.vyberMisto({ x: hra.mise.cilCesty().x, z: hra.mise.cilCesty().z, jmeno: 'cíl', znacka: null })); await p.tap('#mapa-zrus'); over(await p.evaluate(() => !hra.mise.cilCesty()), 'cesta se dá zrušit');
  await p.keyboard.press('KeyM'); const zavreno = await hraje(); await p.keyboard.press('KeyM'); over(zavreno && await vidi('#mapa-platno'), 'klávesa M mapu zavře i otevře'); await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); over(await hraje(), 'Escape vrátí zpátky do hry');
  // Ke každému místu ze seznamu vede cesta a stojí se u něj na volném místě.
  const mista = await p.evaluate(() => { const { telefon: T, mapa, graf, fyzika } = hra, spatne = []; T.otevriMapu(); let pomalu = 0; for (const m of T.znacky().filter((q) => q.druh === 'misto')) { const t = performance.now(); T.vyberMisto({ x: m.x, z: m.z, jmeno: m.jmeno, znacka: m }); pomalu = Math.max(pomalu, performance.now() - t); fyzika.nactiOkoli(m.x, m.z, true); const volno = fyzika.jeVolno(m.x, mapa.vyska(m.x, m.z) + 0.15, m.z); if (!T.dojde || T.zbyva > 60 || !volno || mapa.zaOkrajem(m.x, m.z).kolik) spatne.push(`${m.jmeno} (chybí ${T.zbyva.toFixed(0)} m, volno ${volno})`); } T.vyberMisto(null); return { spatne, pomalu, n: graf.n }; });
  over(!mista.spatne.length, `ke všem místům na mapě vede cesta ${mista.spatne.join(', ')}`); over(mista.pomalu < 400, `nejdelší hledání cesty ${mista.pomalu.toFixed(0)} ms`);
  // Dojití do cíle: šipky zmizí a ozve se hláška.
  const cil = await p.evaluate(() => { const { mise, h, ui } = hra; mise.nastavCil({ x: 41, z: -2, jmeno: 'Radnice', dosah: 9 }); ui.zavriMobil(); h.presun(38, 2); return true; }); await p.waitForTimeout(600); over(cil && await p.evaluate(() => !hra.mise.cilCesty() && document.querySelector('#hlaska').textContent.includes('Radnice')), 'v cíli šipky zmizí a hra to ohlásí');
  // Přivolání kola přímo z mapy a čepice v batohu
  await p.evaluate(() => { hra.jizda.pristav(hra.jizda.vozy[0], 60, 60); hra.ui.otevriMobil('mapa'); const k = hra.telefon.znacky().find((q) => q.druh === 'kolo'); hra.telefon.vyberMisto({ x: k.x, z: k.z, jmeno: k.jmeno, znacka: k }); }); await p.tap('#mapa-privolej'); over(await p.evaluate(() => { const k = hra.jizda.vozy[0].v.poloha; return Math.hypot(k.x - hra.h.poloha.x, k.z - hra.h.poloha.z) < 25; }), 'kolo jde přivolat z mapy');
  await p.evaluate(() => { hra.mise.maCepici = true; hra.mise.nosi = false; }); await p.tap('#pauza'); await p.tap('#batoh-tl'); await p.tap('#batoh-cepice'); over(await p.evaluate(() => hra.mise.nosi && hra.mise.cepice.visible && JSON.parse(localStorage['kaplice-mise']).nosi), 'čepice se nasazuje v batohu'); await p.tap('#batoh .zavri');
  // Na šířku i na malém telefonu se nic neschová mimo obraz.
  for (const [width, height] of [[844, 390], [667, 375], [360, 640]]) { await p.setViewportSize({ width, height }); await p.waitForTimeout(150); await p.tap('#pauza'); await p.waitForTimeout(400); const mimo = await p.evaluate(() => [...document.querySelectorAll('#menu button')].filter((b) => { const r = b.getBoundingClientRect(); return r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight; }).map((b) => b.id)); await p.tap('#mapa-tl'); await p.evaluate(() => hra.telefon.vyberMisto({ x: 40, z: 172, jmeno: 'Autobusové nádraží', znacka: null }, true)); const karta = await p.evaluate(() => { const r = document.querySelector('#mapa-karta').getBoundingClientRect(); return r.bottom <= innerHeight && r.top > 40; }); over(!mimo.length && karta, `mobil se vejde na ${width} × ${height} ${mimo}`); await p.tap('#mapa .zavri'); }
} else if (cast === 'namesti') {
  await p.evaluate(() => hra.kreslic.setAnimationLoop(null));
  const n = await p.evaluate(async () => {
    const { h, mapa, fyzika, kasna, pruceli } = hra, v = { uvnitr: false, uvizl: [], domy: 0, skrz: [], propad: 0, zasek: 0, metru: 0, hodiny: '' }, K = kasna.skupina.position;
    const jdi = (x, z, kroku, skok) => { for (let i = 0; i < kroku; i++) { if (skok && i % 25 === 0) h.skoc(); h.krok(1 / 60, { x, z }); } };
    // Kašna: naskočit dovnitř a z každé strany zase ven
    for (let k = 0; k < 8; k++) {
      const a = k * 0.785 + 0.2, x = Math.cos(a), z = Math.sin(a); h.presun(K.x + 5 * x, K.z + 5 * z); jdi(-x, -z, 55, true); jdi(0, 0, 60);
      if (Math.hypot(h.poloha.x - K.x, h.poloha.z - K.z) < 1.9) v.uvnitr = true;
      h.postav(K.x + 1.15 * x, K.y + 1.4, K.z + 1.15 * z); jdi(0, 0, 40); jdi(x, z, 150, true); if (Math.hypot(h.poloha.x - K.x, h.poloha.z - K.z) < 3.2) v.uvizl.push(k);
    }
    // Průčelí se štítem: naběhnout do něj a zkontrolovat, že hráč zůstal venku
    for (const s of [...mapa.h.napisy.filter((q) => q.t.length > 1 && !q.uvnitr && !q.volne), mapa.h.sgrafito, mapa.h.hodiny[0]]) {
      const nx = Math.cos(s.u), nz = -Math.sin(s.u);
      const od = s.z - mapa.vyska(s.x, -s.y) > 9 && s.t ? 14 : 5;      // nápis vysoko na nástavbě: začít až před domem
      for (const bok of [-3, -1.5, 0, 1.5, 3]) {
        h.presun(s.x + nx * od - nz * bok, -s.y + nz * od + nx * bok);
        if (Math.abs(bok) === 3 && fyzika.volno({ x: h.poloha.x, y: h.poloha.y + 2.2, z: h.poloha.z }, { x: -nx, y: 0, z: -nz }, 12) > od + 1) continue;      // štít u rohu: tady už dům není (paprsek jde výš, aby netrefil stoupající trávník)
        // Za čárou průčelí se smí být jen venku (sklouznutí kolem rohu). Uvnitř domu není žádným směrem vidět ven.
        let nejhur = 0; for (let i = 0; i < (od > 5 ? 34 : 20); i++) {
          jdi(-nx, -nz, 6, bok === 0); const hloubka = (h.poloha.x - s.x) * nx + (h.poloha.z + s.y) * nz, o = { x: h.poloha.x, y: h.poloha.y + 1.2, z: h.poloha.z };
          if (hloubka < -0.6 && !Array.from({ length: 24 }, (_, k) => { const u = k * 0.785, y = [0.2, 0.7, 2][k >> 3], d = Math.hypot(1, y); return fyzika.volno(o, { x: Math.cos(u) / d, y: y / d, z: Math.sin(u) / d }, 80); }).some((d) => d >= 79)) nejhur = Math.min(nejhur, hloubka);
        }
        v.domy++; if (nejhur) v.skrz.push(`${s.t ?? 'bez štítu'} ${bok}: ${nejhur.toFixed(1)}`);
      }
    }
    // Volné běhání mezi auty, lavičkami a květináči
    let sem = 5; const nah = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
    for (let kolo = 0; kolo < 40; kolo++) {
      h.presun(-35 + nah() * 75, -28 + nah() * 45); if (!fyzika.jeVolno(h.poloha.x, h.poloha.y, h.poloha.z)) continue;
      let smer = nah() * 7, klid = 0;
      for (let i = 0; i < 900; i++) {
        if (i % 60 === 0) smer += (nah() - 0.5) * 3; if (i % 150 === 0) h.skoc(); if (i % 30 === 0) fyzika.nactiOkoli(h.poloha.x, h.poloha.z);
        h.krok(1 / 60, { x: Math.cos(smer), z: Math.sin(smer) }); v.metru += h.rychlost / 60; klid = h.rychlost < 0.2 ? klid + 1 : 0; if (klid > 480) { v.zasek++; break; }
        if (h.poloha.y < mapa.vyska(h.poloha.x, h.poloha.z) - 0.35) v.propad++;
      }
      await new Promise((r) => setTimeout(r));
    }
    // Hodiny na věži: ve tři hodiny míří malá ručička vpravo, velká nahoru
    const smery = []; pruceli.obnov(15, { x: 0, z: 0 }); const m = pruceli.rucicky.instanceMatrix.array, U = mapa.h.hodiny[0].u + Math.PI / 2;
    for (const i of [0, 1]) { const [x, y, z] = m.slice(i * 16 + 4, i * 16 + 7), d = Math.hypot(x, y, z); smery.push((x * Math.cos(U) - z * Math.sin(U)) / d, y / d); }
    v.hodiny = smery.map((q) => Math.round(q)).join(' '); return v;
  });
  over(n.uvnitr && !n.uvizl.length, `do kašny se dá skočit a z každé strany zase vylézt ${n.uvizl.join(' ')}`);
  over(!n.skrz.length, `průčelí náměstí drží (${n.domy} naběhnutí) ${n.skrz.join(' | ')}`);
  over(!n.propad && !n.zasek, `volné běhání po náměstí: ${(n.metru / 1000).toFixed(1)} km, propadnutí ${n.propad}, zaseknutí ${n.zasek}`);
  over(n.hodiny === '1 0 0 1', `hodiny na věži ukazují správně (${n.hodiny})`);
} else if (cast === 'mista') {
  await p.evaluate(() => hra.kreslic.setAnimationLoop(null));
  const n = await p.evaluate(async (veci) => {
    const { h, mapa, fyzika } = hra, v = { schody: 0, rampa: 0, terasa: [], strecha: 0, behu: 0, zdi: [], busy: [], auta: [], veci: 0, propad: 0, zasek: [], metru: 0 };
    const jdi = (x, y, kroku) => { for (let i = 0; i < kroku; i++) h.krok(1 / 60, { x, z: -y }); }, dej = (x, y) => { h.presun(x, -y); jdi(0, 0, 20); };
    // Nádraží: po schodech i po rampě ke dveřím
    dej(-4.7, -182); let y0 = h.poloha.y; jdi(-0.97, -0.246, 150); v.schody = h.poloha.y - y0;
    dej(-7.6, -192.2); y0 = h.poloha.y; for (let i = 0; i < 40; i++) { jdi(-0.246, 0.97, 5); if (h.naZemi) v.rampa = Math.max(v.rampa, h.poloha.y - y0); }
    // Kulturák: z chodníku po dvou schodech až ke dveřím
    dej(-234.1, -117.8); jdi(0.573, -0.819, 300); v.terasa = [(h.poloha.x + 229.6) * -0.573 + (-h.poloha.z + 137.9) * 0.819, h.poloha.y];
    // Pod střechou nástupiště od jednoho konce k druhému
    dej(26.7, -168.6); let x0 = h.poloha.x; jdi(0.976, 0.2175, 700); v.strecha = h.poloha.x - x0;
    // Do autobusů se nedá vejít
    for (const [x, y, u] of [...veci.nadrazi.kusy.autobus, ...veci.nadrazi.kusy.autobusZeleny]) for (const k of [-1, 1]) {
      const c = Math.cos(u) * k, s = Math.sin(u) * k; dej(x + c * 2.1, y + s * 2.1); jdi(-c, -s, 90); const d = (h.poloha.x - x) * c + (-h.poloha.z - y) * s; if (d < 1.4) v.busy.push(d.toFixed(1));
    }
    // Do zaparkovaných aut, pomníku a soch se taky nedá vejít
    const pevne = { pomnik: 0.3, sochaPodstavec: 0.9, sochaSloup: 0.4, kriz: 0.2 };
    for (const misto of [veci.farske, veci.kostel, veci.pohorska, veci.belidlo, veci.sumavska, veci.siroka, veci.pivovarska, veci.udoli, veci.obchvat, veci.pohorskaDal, veci.lazne, veci.stara, veci.habadej, veci.sidliste, veci.dvur, veci.skoly, veci.poliklinika, veci.staveniste, veci.novohradska, veci.linecka, veci.ceskobudejovicka]) for (const [co, seznam] of Object.entries(misto.kusy)) {
      const mez = co.startsWith('auto') ? 1.7 : pevne[co]; if (!mez) continue;
      for (const [x, y, u] of seznam) { const c = -Math.sin(u), s = Math.cos(u); dej(x + c * 3.4, y + s * 3.4); if (!fyzika.jeVolno(h.poloha.x, h.poloha.y, h.poloha.z)) continue; v.veci++; jdi(-c, -s, 80); const d = (h.poloha.x - x) * c + (-h.poloha.z - y) * s; if (d < mez) v.auta.push(`${co} ${x},${y}: ${d.toFixed(1)}`); }
    }
    // Volné běhání po všech místech: nádraží, kulturák, kostely s Farským náměstím, parkoviště s Archou, Bělidlo
    const oblasti = [[-20, 155, 105, 45], [-260, 98, 85, 75], [145, -14, 105, 90], [185, 95, 95, 80], [295, -14, 75, 75]];
    // Začátek uvnitř domu nebo schodů se nepočítá, chůzí se tam hráč nedostane (na konci běhu se to kontroluje).
    const NEBE = (o) => Array.from({ length: 64 }, (_, i) => { const a = i * 0.3927, y = [0.2, 0.45, 0.7, 2][i >> 4], d = Math.hypot(1, y); return fyzika.volno(o, { x: Math.cos(a) / d, y: y / d, z: Math.sin(a) / d }, 80); }).some((d) => d >= 79);
    const venku = () => NEBE({ x: h.poloha.x, y: h.poloha.y + 1, z: h.poloha.z }) && fyzika.volno({ x: h.poloha.x, y: h.poloha.y + 0.15, z: h.poloha.z }, { x: 0, y: 1, z: 0 }, 1.6) > 1.5;
    // Zaseknutý je hráč jen tehdy, když se nedá odejít žádným směrem (tlačit do rohu nevadí).
    const past = () => { const z = { ...h.poloha }; for (let k = 0; k < 12; k++) { for (let i = 0; i < 90; i++) { if (i === 30) h.skoc(); h.krok(1 / 60, { x: Math.cos(k * 2.618), z: Math.sin(k * 2.618) }); } if (Math.hypot(h.poloha.x - z.x, h.poloha.z - z.z) > 4) return false; } return true; };
    let sem = 11; const nah = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
    for (let kolo = 0; kolo < 125; kolo++) {
      const [ox, oz, os, od] = oblasti[kolo % 5]; h.presun(ox + nah() * os, oz + nah() * od);
      fyzika.nactiOkoli(h.poloha.x, h.poloha.z, true); if (!fyzika.jeVolno(h.poloha.x, h.poloha.y, h.poloha.z)) continue;
      if (!venku()) continue; v.behu++;
      let smer = nah() * 7, klid = 0;
      for (let i = 0; i < 700; i++) {
        if (i % 60 === 0) smer += (nah() - 0.5) * 3; if (i % 150 === 0) h.skoc(); if (i % 30 === 0) fyzika.nactiOkoli(h.poloha.x, h.poloha.z);
        h.krok(1 / 60, { x: Math.cos(smer), z: Math.sin(smer) }); v.metru += h.rychlost / 60; klid = h.rychlost < 0.2 ? klid + 1 : 0; if (klid > 480) { if (past()) v.zasek.push(`${h.poloha.x.toFixed(0)},${(-h.poloha.z).toFixed(0)}`); break; }
        if (h.poloha.y < mapa.vyska(h.poloha.x, h.poloha.z) - 0.35) v.propad++;
      }
      if (!NEBE({ x: h.poloha.x, y: h.poloha.y + 1, z: h.poloha.z })) v.zdi.push(`${h.poloha.x.toFixed(1)},${(-h.poloha.z).toFixed(1)}`);
      await new Promise((r) => setTimeout(r));
    }
    return v;
  }, JSON.parse(await (await import('node:fs/promises')).readFile(new URL('../data/mista-veci.json', import.meta.url))));
  over(n.schody > 0.4 && n.rampa > 0.4, `na nádraží se vyjde po schodech (${n.schody.toFixed(2)} m) i po rampě (${n.rampa.toFixed(2)} m)`);
  over(n.terasa[0] > 0 && n.terasa[0] < 1 && n.terasa[1] > 5.9, `ke dveřím kulturáku se dojde (${n.terasa[0].toFixed(1)} m od zdi)`);
  over(n.strecha > 45, `pod střechou nástupiště se dá projít (${n.strecha.toFixed(0)} m)`);
  over(!n.busy.length, `autobusy jsou pevné ${n.busy.join(' ')}`);
  over(!n.auta.length && n.veci > 25, `zaparkovaná auta, pomník a sochy jsou pevné (${n.veci} nárazů) ${n.auta.join('; ')}`);
  over(!n.propad && !n.zasek.length && !n.zdi.length && n.behu > 60, `volné běhání kolem míst podle fotek (${n.behu}×): ${(n.metru / 1000).toFixed(1)} km, propadnutí ${n.propad}, ve zdi ${n.zdi.join(' ') || 0}, zaseknutí ${n.zasek.join(' ') || 0}`);
} else if (ULICE[cast] || cast === 'linecka' || cast === 'budejovicka' || cast === 'kostelni' || cast === 'domovy' || cast === 'skolni' || cast === 'oval' || cast === 'pumpa' || cast === 'belidlo' || cast === 'sumavska' || cast === 'siroka' || cast === 'pivovarska') {
  const CESTY = ULICE[cast]?.cesty ?? (cast === 'pivovarska' ? {
    'Pivovarskou od Dlouhé až na náměstí': [[[-34.5, -104], [-35.2, -92], [-35.9, -80], [-37.6, -66], [-39, -52], [-40, -40]]], 'po chodníku kolem krámků': [[[-35.4, -100], [-36.9, -88], [-38.6, -74], [-40.2, -57]]],
    'mezi pódii ke dveřím hostince': [[[-36, -80.5], [-33.2, -80.7]]], 'přes obě pódia': [[[-33.6, -88], [-32.9, -83.4], [-32.7, -77.8], [-33.4, -73]]],
    'Pohorskou k obloukovým vratům': [[[174.6, -82], [177.5, -92], [180.3, -100.8]]], 'kolem růžového domu do Tržní': [[[182.5, -102], [187.5, -117], [184, -120.5], [176, -122.5]]],
    'k oprýskané stodole': [[[184, -121], [188.5, -120.8], [193, -127], [196.5, -135]]], 'ke dveřím papírnictví': [[[175.5, -77.5], [180, -79.6]]],
  } : cast === 'siroka' ? {
    'Širokou od Linecké až do Dlouhé': [[[-117, -8], [-113, -27], [-109, -46], [-105, -66], [-99.5, -90], [-95, -108]]], 'Dlouhou kolem zeleného a růžového domu': [[[-80, -109], [-97, -111.5], [-120, -114], [-134, -117]]],
    'mezi auty ke vchodu pošty': [[[-142.4, -86], [-144.7, -85.6], [-150, -85.6], [-154.4, -86]]], 'přes celé parkoviště': [[[-139, -90], [-130, -84], [-125.5, -98.3], [-124, -104.5], [-109.4, -100.5], [-113.6, -80]]],
    'dírou v plotě na plácek a ke knedlíkům': [[[-131, -80], [-130.2, -75.1], [-129.2, -74], [-124.6, -72], [-123.3, -67], [-114.5, -62], [-117.6, -55], [-124, -52.6]]], 'ze Široké mezerou na plácek k tabuli': [[[-107.5, -57.5], [-114, -59], [-119, -55], [-129, -52.8]]],
    'ke dveřím posilovny': [[[-155, -46], [-150, -45.9]]],
  } : cast === 'sumavska' ? {
    'celou Šumavskou od Pohorské až k Luční': [[[237, -191], [214, -205], [200, -212], [160, -233], [125, -246], [90, -259], [0, -280], [-29, -290], [-25, -339], [-7, -382], [29, -438], [35, -479], [44, -514], [59, -533], [86, -541], [126, -541], [196, -541]]],
    'celou Luční od garáží ke dvoru': [[[269, -283], [268, -313], [263, -341], [229, -397], [223, -408], [216, -439], [210, -476], [199, -529], [196, -541]]], 'Zahradní k hospodě': [[[160, -236], [162, -296], [164, -350], [164, -395], [165, -436]]],
    'ze silnice do dvora na florbal': [[[139.5, -541], [139, -516], [137.6, -502], [131.3, -501], [125, -501]]], 'ze dvora ke klouzačce na hřišti': [[[133, -500], [137.5, -499], [141, -499.8], [144.6, -501], [158, -501.5], [161, -503.6]]], 'k šesti garážím domu 887': [[[125, -506], [119.4, -506]]],
    'přes plácek s brankami ke vchodu hospody': [[[158, -484], [154, -474], [152.6, -459], [155.5, -453], [161.5, -453.3], [163.4, -456.6]]], 'pod střechu na terasu hospody': [[[186, -484], [175.8, -478.2], [173.8, -474.7]]],
    'ke skleněnému vchodu bílé bytovky 730': [[[79, -455], [70, -462.5], [65.4, -462.3]]], 'ke skleněnému vchodu bílé bytovky 731': [[[84, -500], [79, -496], [75.8, -495.8]]], 'ke vchodu bytovky s hnědými balkony': [[[98, -471], [97.9, -465.4]]],
    'ke vchodu s taškovou stříškou do ulice': [[[153.8, -538], [154.6, -532.4]]], 'dveřmi od hřiště k domu 890': [[[162, -509.2], [155.9, -509.9]]], 'ke dvířkům domu 895': [[[180, -494], [183, -493.3]]], 'mezi garážemi v Luční': [[[269, -300], [262.5, -300]]],
  } : cast === 'belidlo' ? {'Bělidlem od Farského náměstí až k bráně stadionu': [[[255, -12], [271, -30], [290, -52], [302, -84], [307, -110], [312, -134], [322, -142], [352, -160], [394, -187], [424, -184], [432, -176], [441, -167], [446, -163], [451, -150]]], 'přes lávku ke žlutému domu': [[[307, -101], [316, -110], [322, -114], [329, -119], [332.5, -121], [338.5, -126]]], 'po schodech ke dveřím žlutého domu u parkoviště': [[[424, -184], [407.7, -180.1], [405.8, -178.7], [408.1, -175.1]], -5.49], 'přes hřiště na horní řadu tribuny Sparťáku': [[[451, -150], [458, -115], [456.3, -138.5], [461.2, -139.4], [498.2, -115.7], [521.0, -99.6], [521.6, -96.6], [522.6, -91.0]], -6.93], 'na terasu klubovny': [[[463, -90], [471.0, -86.2], [471.8, -81.3]], -8.09], 'z parkoviště na koupaliště a po pláži': [[[661, -215], [670, -203], [678, -195], [684, -193.6], [706, -192.4], [708.2, -181], [743, -176.8], [746, -178.4], [808, -174.4]]], 'horním vchodem kolem občerstvení k brouzdališti': [[[705, -116.5], [705.2, -123], [706.5, -146], [709, -149], [728, -150], [728.6, -158]]], 'po schodech na plošinu u bazénu': [[[704, -213], [705.7, -213.7], [711.3, -213.3]], -5.91], 'na vrchol hromady štěrku': [[[453, -104], [446, -111.5]]], 'kolem tenisu, basketu a skejtu': [[[463, -90], [438, -81], [464, -83], [468, -60], [476, -50], [500, -60], [513.6, -60], [531, -66], [546, -84]]]} : cast === 'pumpa' ? {
    'Omlenickou od pneuservisu až k vrátnici': [[[-600, -262], [-640, -291], [-685, -318.5], [-728, -345], [-762, -363], [-798, -381.5], [-812, -388], [-809, -395], [-805.5, -403], [-807, -404.2]]], 'ke dveřím pneuservisu': [[[-634, -289], [-637.5, -298.5]]], 'ke dveřím v modrém domě': [[[-668, -308], [-669.5, -312.2]]],
    'mezi stojany KAPKA a pod obloukem do obchodu': [[[-792, -386], [-786, -391], [-775, -397.5], [-771.8, -389], [-768.5, -383], [-765, -378], [-761.3, -376.6], [-762.5, -374.5]]], 'přes parkoviště ke vchodu ALFRÉDA': [[[-738, -404], [-722, -417], [-719, -424], [-727.4, -434.9]]],
    'k prosklenému vchodu policie': [[[-764, -361], [-768, -354.5], [-768.3, -349.2]]], 'bránou za policii': [[[-742, -347], [-747.6, -339], [-750.5, -330], [-752, -320], [-775, -326]]], 'bránou k hale a podél ní za supermarket': [[[-809, -395], [-805.5, -403], [-797, -409], [-775, -424], [-762, -434.5], [-748, -443], [-725, -459], [-705, -475]]],
    'vraty do sběrného dvora': [[[-655, -414], [-651, -407], [-641, -390], [-630, -371], [-614, -340], [-603, -318]]], 'kolem dílen k OKNA': [[[-716, -378], [-690, -398], [-668, -414], [-664.5, -419.5]]],
  } : cast === 'oval' ? {
    'celé kolo po oválu': [[[-667, 71], [-637, 110], [-630.5, 124], [-629.5, 140], [-635, 155], [-648, 166.5], [-664, 170], [-681, 166], [-692, 157.5], [-752.5, 79.5], [-758, 60], [-751.5, 41], [-738, 29], [-723, 26.5], [-708, 29], [-697, 35], [-667, 71]]],
    'od kruháku bránou k hlavnímu vchodu školy': [[[-600, 106], [-611, 101.5], [-619.6, 97.4], [-633, 89], [-644, 83], [-649, 75], [-645, 62], [-633, 44], [-626.5, 34.8], [-625.3, 34]]], 'do haly': [[[-646, 68], [-654.4, 66.3], [-658, 58], [-660.2, 52.3]]], 'pod přístřeškem u haly': [[[-665.5, 52], [-668, 46.8], [-684.1, 35.3], [-692, 30]]],
    'na hřiště s koši a zpátky druhou stranou': [[[-627, 121], [-631, 132], [-636, 139.8], [-640, 141.5], [-655, 147], [-672, 153], [-678, 156]]], 'na plácek k bočním dveřím': [[[-633, 88], [-632, 83], [-622, 82], [-617, 78.6]]], 'mezerou v živém plotě': [[[-690, 140], [-701, 154], [-704.6, 158.3], [-712, 165]]],
  } : cast === 'skolni' ? {
    'od kruhového objezdu Omlenickou a Školní až ke škole': [[[-406, -196.5], [-474, -201.5], [-502, -205], [-543, -212.5], [-562, -215], [-580, -201], [-576, -160], [-573, -102], [-575, -55]]], 'k výdejním schránkám': [[[-488, -206], [-489.5, -212.5], [-492, -215.2]]], 'pod přístřešek zastávky': [[[-438, -196.5], [-441.4, -192.6]]],
    'vjezdem ke dveřím fotofirmy': [[[-561, -210], [-561, -195], [-556.5, -178], [-551, -169]]], 'po schodech ke vchodu školy': [[[-583, -44], [-578.2, -33], [-578.7, -28.2], [-574, -25]]], 'pěšinou k modrému vchodu školy': [[[-591, -51], [-599, -40.5], [-606, -30.5], [-615, -36.6], [-618.6, -31.8]]], 'kolem garáží k bytovkám': [[[-575, -53], [-560, -51], [-530, -49.5], [-515, -46.5]]],
  } : cast === 'domovy' ? {
    'z Linecké Novými domovy až na kruh': [[[-212, -58.5], [-238, -64.5], [-251, -61.5], [-263, -41], [-274, -21], [-300, 11], [-310, 23], [-323, 27]]], 'ke dveřím prodejny KŘÍŽEK': [[[-265, -38], [-267, -34.4], [-268.9, -34.6]]], 'brankou na zahradu školky': [[[-318, 49.5], [-321.6, 51.6], [-324.6, 55.8]]],
    'od kaple branou na hřbitov až k hřbitovní kapli': [[[-203.5, -9], [-210, -3.5], [-215.8, 2.9], [-222.5, 11.3], [-237.7, 49.7], [-248.3, 73.5], [-252.6, 82]]], 'uličkou mezi hroby': [[[-222.5, 11.3], [-226.5, 8], [-230.2, 7.9], [-238.3, 27.3]]], 'podél bytovky k bráně školky': [[[-326, 26.5], [-341, 20.5], [-353.5, 14.9], [-366, 6.4], [-388, -8]]],
  } : cast === 'kostelni' ? {
    'z náměstí Kostelní až k Pohorské': [[[50, -18], [58, -18.4], [90, -17], [115, -15.2], [144, -12.2], [165, -9.5]]], 'ke dveřím KANCLU': [[[115, -15], [114.8, -13.2]]], 'k rybářským potřebám': [[[108, -15.5], [110.3, -13.6]]],
    'z náměstí Masnou až do Dlouhé': [[[50, -18], [53.5, -26], [56, -38], [60.5, -58], [65, -80], [69, -96]]], 'ke zrcadlu hotelu KORUNA': [[[62, -64], [65.3, -65]]], 'ke kavárně KAPUČÍNO': [[[60, -66], [57.8, -66.4]]],
  } : cast === 'linecka' ? {
      'po schodech do kavárny v kině': [[[-229, -128], [-235.9, -135.8], [-238.6, -137.8], [-241.2, -139.8]], 6.95],
      'k vratům hasičů': [[[-190, -45], [-179.5, -48.6]]], 'k plakátům u kina': [[[-248, -114], [-258.5, -122.4]]],
      'brankou v plotě ke krémové škole': [[[-411, -158], [-415.4, -161.5], [-421, -165]]], 'k portálu žlutého domu': [[[-318, -158], [-314.6, -166.6]]], 'ke květinářství': [[[-12, -112], [-4.4, -113]]],
  } : {
    'ke vchodu domu č. 920': [[[-326, 160], [-333, 163], [-339.4, 163.6]]], 'podél garáží k bytovkám': [[[-335, 146], [-355, 135], [-372, 133], [-383, 140], [-388.5, 143]]],
    'přes parkoviště k fialové budově': [[[-319, 166], [-300, 168], [-285, 171], [-274.5, 171], [-272.2, 163], [-273.6, 157.5]]], 'přes silnici ke koulím': [[[-325, 184], [-323.5, 191], [-309, 193.5], [-299, 191.6]]],
    'do kopce ke školce': [[[-314, 148], [-311.6, 130], [-307, 100]]], 'k bistru na rohu Horské': [[[-122, 127], [-126, 121], [-130.2, 121]]], 'k portálu domu se štítem': [[[-108, 126], [-98, 126.4], [-97, 128.2]]],
    'z náměstí Českobudějovickou dolů': [[[-47, 18], [-53, 50], [-58.5, 85], [-62, 110], [-80, 121], [-120, 131], [-134, 137]]],
  });
  const OBLASTI = ULICE[cast]?.oblasti ?? (cast === 'pivovarska' ? [[-44, 30, 14, 78], [-50, 98, 50, 14], [168, 66, 20, 60], [176, 108, 30, 34]] : cast === 'siroka' ? [[-142, 48, 32, 28], [-138, 72, 38, 36], [-156, 78, 16, 36], [-118, 8, 28, 100]] : cast === 'sumavska' ? [[118, 480, 90, 62], [30, 430, 90, 110], [20, 225, 170, 70], [180, 290, 95, 190]] : cast === 'belidlo' ? [[255, 20, 110, 120], [400, 50, 140, 130], [680, 115, 60, 80], [700, 180, 130, 55]] : cast === 'pumpa' ? [[-720, 280, 110, 90], [-810, 330, 90, 75], [-770, 385, 95, 75], [-815, 390, 90, 65]] : cast === 'oval' ? [[-690, -60, 75, 60], [-690, -130, 90, 60], [-760, -80, 60, 60], [-655, -100, 60, 70]] : cast === 'skolni' ? [[-480, 185, 70, 35], [-530, 185, 60, 50], [-600, 185, 75, 50], [-600, 40, 100, 130]] : cast === 'domovy' ? [[-300, -100, 95, 95], [-345, -75, 80, 100], [-225, -10, 40, 30], [-395, -60, 60, 85]] : cast === 'kostelni' ? [[48, 8, 60, 20], [105, 2, 65, 24], [44, 20, 28, 45], [44, 60, 45, 45]] : cast === 'linecka' ? [[-215, 35, 65, 65], [-300, 80, 90, 95], [-400, 135, 110, 85], [-485, 60, 85, 135]] : [[-405, -185, 85, 67], [-325, -205, 110, 70], [-160, -150, 70, 45], [-75, -110, 50, 95]]);
  await p.evaluate(() => hra.kreslic.setAnimationLoop(null));
  const n = await p.evaluate(async ([CESTY, oblasti]) => {
    const { h, mapa, fyzika } = hra, v = { cesty: {}, propad: 0, skrz: [], zasek: [], metru: 0, naraz: 0 };
    const chod = (body, vyska) => { h.presun(body[0][0], -body[0][1]); fyzika.nactiOkoli(h.poloha.x, h.poloha.z, true);
      for (const [x, y] of body.slice(1)) { let i = 0; for (; i < 1500; i++) { const dx = x - h.poloha.x, dz = -y - h.poloha.z, d = Math.hypot(dx, dz); if (d < 0.5) break; if (i % 30 === 0) fyzika.nactiOkoli(h.poloha.x, h.poloha.z); h.krok(1 / 60, { x: dx / d, z: dz / d }); if (h.poloha.y < mapa.vyska(h.poloha.x, h.poloha.z) - 0.35) v.propad++; } if (i === 1500) return `uvízl před ${x},${y} na ${h.poloha.x.toFixed(1)},${(-h.poloha.z).toFixed(1)}`; }
      return vyska !== undefined && Math.abs(h.poloha.y - vyska) > 0.4 ? `výška ${h.poloha.y.toFixed(2)} místo ${vyska}` : ''; };
    for (const [co, [body, vyska]] of Object.entries(CESTY)) v.cesty[co] = chod(body, vyska);
    const NEBE = (o) => Array.from({ length: 24 }, (_, i) => { const a = i * 0.785, y = [0.2, 0.7, 2][i >> 3], d = Math.hypot(1, y); return fyzika.volno(o, { x: Math.cos(a) / d, y: y / d, z: Math.sin(a) / d }, 80); }).some((d) => d >= 79);
    let sem = 9; const nah = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
    const past = () => { const z = { ...h.poloha }; for (let k = 0; k < 12; k++) { for (let i = 0; i < 90; i++) { if (i === 30) h.skoc(); h.krok(1 / 60, { x: Math.cos(k * 2.618), z: Math.sin(k * 2.618) }); } if (Math.hypot(h.poloha.x - z.x, h.poloha.z - z.z) > 4) return false; } return true; };
    for (let kolo = 0; kolo < 100; kolo++) {
      const [ox, oz, os, od] = oblasti[kolo % 4]; h.presun(ox + nah() * os, oz + nah() * od); fyzika.nactiOkoli(h.poloha.x, h.poloha.z, true); if (!fyzika.jeVolno(h.poloha.x, h.poloha.y, h.poloha.z) || !NEBE({ x: h.poloha.x, y: h.poloha.y + 1, z: h.poloha.z })) continue;
      let smer = nah() * 7, klid = 0; v.naraz++;
      for (let i = 0; i < 900; i++) {
        if (i % 60 === 0) smer += (nah() - 0.5) * 3; if (i % 150 === 0) h.skoc(); if (i % 30 === 0) fyzika.nactiOkoli(h.poloha.x, h.poloha.z);
        h.krok(1 / 60, { x: Math.cos(smer), z: Math.sin(smer) }); v.metru += h.rychlost / 60; klid = h.rychlost < 0.2 ? klid + 1 : 0; if (klid > 480) { if (past()) v.zasek.push(`${h.poloha.x.toFixed(0)},${(-h.poloha.z).toFixed(0)}`); break; }
        if (h.poloha.y < mapa.vyska(h.poloha.x, h.poloha.z) - 0.35) v.propad++;
      }
      const o = { x: h.poloha.x, y: h.poloha.y + 1, z: h.poloha.z }; if (!NEBE(o)) v.skrz.push(`${o.x.toFixed(1)},${(-o.z).toFixed(1)}`);
      await new Promise((r) => setTimeout(r));
    }
    return v;
  }, [CESTY, OBLASTI]);
  for (const [co, chyba] of Object.entries(n.cesty)) over(!chyba, `${co} se dojde ${chyba}`);
  over(!n.skrz.length && !n.propad && !n.zasek.length, `běhání ${ULICE[cast]?.nazev ?? { linecka: 'po Linecké', budejovicka: 'po Českobudějovické', kostelni: 'po Kostelní a Masné', domovy: 'po Nových domovech a hřbitově', skolni: 'po Omlenické a Školní', oval: 'po oválu a školním dvoře', pumpa: 'kolem KAPKY, policie a ALFRÉDA', belidlo: 'po Bělidle, stadionu a koupališti', sumavska: 'po Šumavské, Luční a dvoře', siroka: 'po Široké, u pošty a na plácku', pivovarska: 'po Pivovarské a Pohorské' }[cast]} a okolí (${n.naraz}×): ${(n.metru / 1000).toFixed(1)} km, propadnutí ${n.propad}, ve zdi ${n.skrz.slice(0, 5).join(' | ') || 0}, zaseknutí ${n.zasek.join(' ') || 0}`);
  // Plácek: přes každý skok se na kole opravdu letí, nikdo se nezasekne a rekord se zapíše.
  // Nové ulice: autem tam i zpátky, bez propadnutí a bez zaseknutí
  for (const [co, trasa] of Object.entries(ULICE[cast]?.autem ?? {})) {
    const o = await p.evaluate((C) => {
      const { h, jizda: J, fyzika, mapa } = hra, V = J.vozy.find((a) => a.typ === 'auto'), v = { propad: 0, casy: [] };
      for (const cesta of [C, [...C].reverse()]) {
        const [a, b] = cesta; J.nasedni(V); fyzika.nactiOkoli(a[0], -a[1], true); V.v.presun(a[0], -a[1], Math.atan2(a[0] - b[0], b[1] - a[1])); h.nasleduj(V.v); let k = 1, i = 0;
        for (; i < 6000 && k < cesta.length; i++) { const P = V.v.poloha, [cx, cy] = cesta[k]; if (Math.hypot(P.x - cx, -P.z - cy) < 3.5) { k++; continue; } if (i % 20 === 0) fyzika.nactiOkoli(P.x, P.z); const r = Math.atan2(P.x - cx, P.z + cy) - V.v.uhel, od = Math.atan2(Math.sin(r), Math.cos(r)); J.krok(1 / 60, { plyn: 0.45, zatacka: Math.max(-1, Math.min(1, -od * 2.5)), smyk: false, skok: false }); if (P.y < mapa.vyska(P.x, P.z) - 0.5) v.propad++; }
        v.casy.push(k === cesta.length ? +(i / 60).toFixed(1) : `stojí u bodu ${k} (${V.v.poloha.x.toFixed(0)}, ${(-V.v.poloha.z).toFixed(0)})`); J.vystup();
      }
      return v;
    }, trasa);
    over(!o.propad && o.casy.every((c) => typeof c === 'number'), `autem ${co} tam i zpátky: ${o.casy.join(' a ')} s, propadnutí ${o.propad}`);
  }
  // Pivovarská je kvůli pódiím a dodávce užší: auto jí musí projet nahoru i dolů bez zaseknutí.
  if (cast === 'pivovarska') {
    const o = await p.evaluate(() => {
      const { h, jizda: J, fyzika, mapa } = hra, V = J.vozy.find((a) => a.typ === 'auto'), v = { propad: 0, casy: [] }, C = [[-34.5, -108], [-35.6, -92], [-36.4, -80], [-38.3, -66], [-38.8, -54], [-40, -40]];
      for (const cesta of [C, [...C].reverse()]) {
        const [a, b] = cesta; J.nasedni(V); fyzika.nactiOkoli(a[0], -a[1], true); V.v.presun(a[0], -a[1], Math.atan2(a[0] - b[0], b[1] - a[1])); h.nasleduj(V.v); let k = 1, i = 0;
        for (; i < 1500 && k < cesta.length; i++) { const P = V.v.poloha, [cx, cy] = cesta[k]; if (Math.hypot(P.x - cx, -P.z - cy) < 2.5) { k++; continue; } if (i % 20 === 0) fyzika.nactiOkoli(P.x, P.z); const r = Math.atan2(P.x - cx, P.z + cy) - V.v.uhel, od = Math.atan2(Math.sin(r), Math.cos(r)); J.krok(1 / 60, { plyn: 0.5, zatacka: Math.max(-1, Math.min(1, -od * 2.5)), smyk: false, skok: false }); if (P.y < mapa.vyska(P.x, P.z) - 0.4) v.propad++; }
        v.casy.push(k === cesta.length ? +(i / 60).toFixed(1) : `stojí u bodu ${k}`); J.vystup();
      }
      return v;
    });
    over(!o.propad && o.casy.every((c) => typeof c === 'number'), `auto projede Pivovarskou tam i zpět (${o.casy.join(' s, ')} s), propadnutí ${o.propad}`);
  }
  if (cast === 'siroka') {
    const o = await p.evaluate(() => {
      const { h, jizda: J, fyzika, mapa, rekord } = hra, v = { skoky: {}, propad: 0 }, V = J.vozy.find((a) => a.typ === 'kolo');
      for (const [co, x, y, cx, cy] of [['dvojskok', -108.5, -57.1, -134, -65], ['stůl', -113.5, -66.2, -138, -72.4], ['prkno', -137, -59.5, -118, -53.6]]) {
        J.nasedni(V); fyzika.nactiOkoli(x, -y, true); V.v.presun(x, -y, Math.atan2(x - cx, cy - y)); h.nasleduj(V.v); let nej = 0; J.nejdelsiSkok = 0;
        for (let i = 0; i < 240; i++) { if (i % 20 === 0) fyzika.nactiOkoli(h.poloha.x, h.poloha.z); J.krok(1 / 60, { plyn: 1, zatacka: 0, smyk: false, skok: false }); nej = Math.max(nej, J.nejdelsiSkok); if (V.v.poloha.y < mapa.vyska(V.v.poloha.x, V.v.poloha.z) - 0.4) v.propad++; }
        v.skoky[co] = [+nej.toFixed(1), +Math.hypot(V.v.poloha.x - x, -V.v.poloha.z - y).toFixed(0)]; J.vystup();
      }
      const pred = rekord.nej, a = rekord.skok(pred + 3), b = rekord.skok(1); v.rekord = a.rekord && !b.rekord && Math.abs(rekord.nej - pred - 3) < 0.06 && Number(localStorage.getItem('kaplice-rekord-plac')) === rekord.nej; return v;
    });
    for (const [co, [m, ujel]] of Object.entries(o.skoky)) over(m > (co === 'prkno' ? 2.5 : 4) && ujel > 12, `${co} na plácku: let ${m} m, ujeto ${ujel} m`);
    over(!o.propad && o.rekord, `rekord plácku se uloží, propadnutí ${o.propad}`);
  }
  // Na hřbitov se nejezdí: auto ani kolo bránou neprojede, couvne pryč a přivolané vozidlo stojí venku.
  if (cast === 'domovy') {
    const o = await p.evaluate(() => {
      const { h, jizda: J, fyzika, naHrbitove, prusvih: S, kamera } = hra, v = { uvnitr: 0, kolo: 0, auto: 0, bezSloupku: 0, couvl: 0, privolano: [], straznik: 0 };
      // Auto zastaví už sloupky, proto ho nakonec zkusíme i bez nich: pak ho musí zastavit samotné pravidlo.
      for (const kdo of ['kolo', 'auto', 'bezSloupku']) for (const [x, z, cx, cz] of [[-203.5, 9, -216, -3], [-206, 6, -214.5, -2.5], [-209, -0.5, -216.5, -2.6], [-207, 4, -217, -2], [-212, 4.5, -214, -4]]) for (const skok of [false, true]) {
        const V = J.vozy.find((a) => a.typ === kdo) ?? J.vozy.find((a) => a.typ === 'auto');
        if (kdo === 'bezSloupku') for (const [n, c] of [...fyzika.stojici]) { const t = c.translation(); if (n.startsWith('misto-') && Math.hypot(t.x + 215.5, t.z + 1.7) < 3.2) fyzika.zaparkuj(n); }
        J.nasedni(V); fyzika.nactiOkoli(x, z, true); V.v.presun(x, z, Math.atan2(x - cx, z - cz)); h.nasleduj(V.v); V.v.uBrany = false; let byl = false;
        for (let i = 0; i < 420; i++) { const r = Math.atan2(V.v.poloha.x - cx, V.v.poloha.z - cz) - V.v.uhel, od = Math.atan2(Math.sin(r), Math.cos(r)); J.krok(1 / 60, { plyn: 1, zatacka: byl ? 0 : Math.max(-1, Math.min(1, -od * 2)), smyk: false, skok: skok && i % 30 === 0 }); if (V.v.uBrany) byl = true; if (naHrbitove(V.v.poloha.x, V.v.poloha.z)) v.uvnitr++; }
        if (byl) { v[kdo]++; const m = V.v.poloha.clone(); for (let i = 0; i < 150; i++) J.krok(1 / 60, { plyn: -1, zatacka: 0, smyk: false, skok: false }); if (V.v.poloha.distanceTo(m) > 1.2) v.couvl++; } J.vystup();
      }
      for (const [x, z] of [[-240, -50], [-222.5, -11.3], [-250, -80]]) for (const typ of ['kolo', 'auto']) { h.presun(x, z); J.privolej(typ); const q = J.vozy.find((a) => a.typ === typ).v.poloha; if (naHrbitove(q.x, q.z)) v.privolano.push(typ); }
      // Strážník za hráčem na hřbitov nejede a po chvíli to vzdá.
      h.presun(-237.7, -49.7); fyzika.nactiOkoli(h.poloha.x, h.poloha.z, true); S.kolik = 80; for (let i = 0; i < 60 * 14; i++) { const c = { x: h.poloha.x, y: h.poloha.y, z: h.poloha.z, rychlost: 0 }; S.krok(1 / 60, c); S.obnov(1 / 60, c, 1, kamera.oko); if (S.stav === 'honi' && naHrbitove(S.jezdec.poloha.x, S.jezdec.poloha.z)) v.straznik++; } v.konec = S.stav; return v;
    });
    // Kolo se umí uhnout sloupku, takže jeden pokus může bránu minout. Dovnitř se ale nesmí dostat nikdy.
    over(!o.uvnitr && o.kolo >= 9 && o.bezSloupku >= 7 && o.couvl === o.kolo + o.auto + o.bezSloupku && !o.privolano.length && !o.straznik && o.konec === 'klid', `na hřbitov se autem ani na kole nedostaneš (${JSON.stringify(o)})`);
  }
  // Koupaliště: v hloubce se plave s hlavou nad vodou, ven se dostaneš na kteroukoli stranu, auto i kolo se neutopí. Polštář hází do výšky.
  if (cast === 'belidlo') {
    const o = await p.evaluate(() => {
      const { h, mapa, fyzika, jizda: J } = hra, v = { ven: 0, utopen: 0, plaval: 0, vozy: 0, nevyplaval: [] }, u = 1 / 60, H = mapa.h.bazeny[0].hladina, sucho = () => mapa.hladina(h.poloha.x, h.poloha.z) === null || h.poloha.y > H;
      for (const [x, z] of [[760, 208], [835, 160]]) for (let k = 0; k < 16; k++) {
        const a = k * Math.PI / 8; h.presun(x, z); fyzika.nactiOkoli(x, z, true); let i = 0;
        for (; i < 60 * 60 && !(i > 60 && sucho()); i++) { if (i % 40 === 0) fyzika.nactiOkoli(h.poloha.x, h.poloha.z); h.krok(u, { x: Math.cos(a), z: Math.sin(a) }); if (h.plave) { v.plaval++; if (h.poloha.y + 1.7 < H) v.utopen++; } }
        if (sucho()) v.ven++; else v.nevyplaval.push([x, z, k, +h.poloha.x.toFixed(1), +h.poloha.z.toFixed(1)]);
      }
      for (const typ of ['auto', 'kolo']) for (const [x, z, s] of [[760, 205, 0], [775, 215, 0.3], [735, 205, -0.2]]) { const V = J.vozy.find((q) => q.typ === typ); J.nasedni(V); fyzika.nactiOkoli(x, z, true); V.v.presun(x, z, s); h.nasleduj(V.v); for (let i = 0; i < 60 * 25 && mapa.hladina(V.v.poloha.x, V.v.poloha.z) !== null; i++) { if (i % 40 === 0) fyzika.nactiOkoli(V.v.poloha.x, V.v.poloha.z); J.krok(u, { plyn: 1, zatacka: 0, smyk: false, skok: false }); } if (mapa.hladina(V.v.poloha.x, V.v.poloha.z) === null) v.vozy++; J.vystup(); }
      h.presun(690, 170); fyzika.nactiOkoli(690, 170, true); h.postav(695.4, mapa.vyska(695.4, 176) + 2, 176); const zem = mapa.vyska(695.4, 176); v.vyskok = 0; let bez = 0;
      for (let i = 0; i < 60 * 12; i++) { if (i < 300) h.skoc(); h.krok(u, { x: 0, z: 0 }); v.vyskok = Math.max(v.vyskok, h.poloha.y - zem); if (i > 660) bez = Math.max(bez, h.poloha.y - zem); } v.vyskok = +v.vyskok.toFixed(2); v.klid = +bez.toFixed(2);
      return v;
    });
    over(o.ven === 32 && !o.utopen && o.plaval > 2000 && o.vozy === 6, `v bazénu se plave a ven se dá na všechny strany (${JSON.stringify(o)})`);
    over(o.vyskok > 2.8 && o.vyskok < 5 && o.klid < 1.4, `skákací polštář vyhodí do ${o.vyskok} m a pak se uklidní`);
  }
  // Zrcadlo hotelu: zblízka musí být v odrazu vidět hráč, zdálky se nesmí kreslit.
  if (cast === 'kostelni') {
    const zrc = await p.evaluate(() => {
      const { h, kamera, zrcadlo: Z, kreslic } = hra, v = {}, obraz = () => { const c = Z.cil, b = new Uint16Array(c.width * c.height * 4); kreslic.readRenderTargetPixels(c, 0, 0, c.width, c.height, b); return b; };
      const kde = (x, z, uhel) => { h.presun(x, z); kamera.prepni(0); kamera.uhel = uhel; kamera.sklon = 0.1; kamera.skoc(h.poloha); for (let i = 0; i < 40; i++) kamera.obnov(0.05, h.poloha, hra.ovladani); kamera.oko.updateMatrixWorld(); Z.obnov(kreslic, kamera.oko, 1, 320); return Z.kresli; };
      v.blizko = kde(61.5, 65, -0.9); const nakresli = (x) => { hra.postava.obnov(0, { ...h.poloha, x }, 0, 0, true, h.poloha.y); Z.obnov(kreslic, kamera.oko, 1, 320); return obraz(); }, a = nakresli(h.poloha.x), b = nakresli(-500); v.jine = a.filter((q, i) => Math.abs(q - b[i]) > 200).length; v.daleko = kde(-60, 10, 0); v.zady = kde(58.5, 65, 1.8); return v;
    });
    over(zrc.blizko && zrc.jine > 300 && !zrc.daleko && !zrc.zady, `v zrcadle hotelu je vidět hráč, kreslí se jen zblízka a v záběru (${JSON.stringify(zrc)})`);
  }
} else if (cast === 'mise') {
  // --- rozhovor a začátek mise tak, jak to klepe hráč ---
  await p.tap('#preskocit').catch(() => {}); await p.evaluate(() => { hra.h.presun(0.2, 12.2); hra.kamera.uhel = 0; hra.kamera.skoc(hra.h.poloha); });
  await p.waitForSelector('#mluv:not([hidden])', { timeout: 8000 }); await p.tap('#mluv');
  const klepni = (t) => p.tap(`#rozhovor-volby button:has-text("${t}")`);
  over(await p.isVisible('#rozhovor'), 'u kuchaře jde začít rozhovor'); await klepni('Na co'); await klepni('Kolik'); await klepni('Beru'); await klepni('Jedu');
  over(await p.evaluate(() => !!hra.mise.bezi && !hra.ui.otevreno && document.querySelector('#ukol').offsetParent !== undefined && !document.querySelector('#ukol').hidden), 'mise začne a ukáže, kam jet');
  await p.tap('#pauza'); await p.tap('#denik-tl'); await p.tap('#denik-seznam button:has-text("Vzdát")'); over(await p.evaluate(() => !hra.mise.bezi && !hra.ui.otevreno && document.querySelector('#ukol').hidden), 'mise se dá vzdát v menu');

  // --- robot projede celou misi podle žlutých šipek ---
  await p.evaluate(() => hra.kreslic.setAnimationLoop(null));
  for (const typ of ['kolo', 'auto', 'pesky']) {
    const n = await p.evaluate(async (typ) => {
      const { h, mise, jizda: J, fyzika, graf: G, kamera } = hra, o = { typ, narazu: 0, predano: 0, mista: '' }, Z = mise.lide[0].zadani; if (J.aktivni) J.vystup(); h.presun(0.2, 12); mise.zacni(Z);
      if (typ === 'pesky') J.pristav(J.vozy.find((q) => q.typ === 'auto'), 2, 21, -1.4); else { const v = J.vozy.find((q) => q.typ === typ); if (typ === 'auto') J.pristav(v, 2, 21, -1.4); J.nasedni(v); }
      let zdi = 0, couva = 0; const puvodni = mise.vyhodnot; mise.vyhodnot = function (z, v) { o.vysl = v; puvodni.call(this, z, v); }; const dt = 1 / 60;
      for (let i = 0; i < 60 * 230 && !o.vysl; i++) {
        if (i % 6 === 0) { fyzika.nactiOkoli(h.poloha.x, h.poloha.z); mise.obnov(0.1, kamera.oko, true); }
        const c = mise.bezi.beh.cil(); let cx = h.poloha.x, cz = h.poloha.z; if (c) { cx = c.x; cz = c.z; const dal = typ === 'pesky' ? 3 : 4 + h.rychlost * 0.5; let s = 0, px = cx, pz = cz; px = h.poloha.x; pz = h.poloha.z; for (const k of mise.trasa.body.slice(1)) { s += Math.hypot(G.x[k] - px, G.z[k] - pz); px = G.x[k]; pz = G.z[k]; if (s > dal) { cx = px; cz = pz; break; } } }
        const dx = cx - h.poloha.x, dz = cz - h.poloha.z, d = Math.hypot(dx, dz) || 1, cil = c ? Math.hypot(c.x - h.poloha.x, c.z - h.poloha.z) : 0;
        if (typ === 'pesky') h.krok(dt, c ? { x: dx / d, z: dz / d } : { x: 0, z: 0 });
        else {
          const a = J.aktivni.v, r = Math.atan2(-dx, -dz) - a.uhel, od = Math.atan2(Math.sin(r), Math.cos(r)), max = cil < 4.5 ? 0 : Math.min(typ === 'auto' ? 13 : 20, 3 + cil * 0.45, Math.abs(od) > 0.45 ? 5 : 99);
          if (couva < 90) couva = a.v < 0.5 && max > 2 ? couva + 1 : 0; else if (++couva > 170) couva = 0;
          J.krok(dt, couva > 90 ? { plyn: -1, zatacka: Math.sign(od), smyk: false, skok: false } : { plyn: a.v > max + 0.4 ? -0.7 : a.v < max ? 1 : 0, zatacka: Math.max(-1, Math.min(1, -od * 2.2)), smyk: false, skok: false });
          if (a.naraz > 5 && zdi < 0) { zdi = 0.6; mise.naraz(); o.narazu++; } zdi -= dt;
        }
        mise.krok(dt); if (mise.bezi) o.predano = mise.bezi.beh.lide.filter((q) => q.hotovo).length;
        if (!o.vysl && i === 60 * 200) o.mista = `${h.poloha.x.toFixed(0)},${(-h.poloha.z).toFixed(0)}`; if (i % 600 === 0) await new Promise((r) => setTimeout(r));
      }
      mise.vyhodnot = puvodni; mise.rozhovor.zavri(); return o;
    }, typ);
    over(n.predano === 5 && n.vysl?.hvezd >= (typ === 'pesky' ? 1 : 2), `${{ kolo: 'na kole', auto: 'autem', pesky: 'pěšky' }[typ]} jde rozvézt všech pět (${n.vysl?.cas.toFixed(0)} s, předáno ${n.predano}, nárazů ${n.narazu}, hvězd ${n.vysl?.hvezd}) ${n.predano < 5 ? n.mista : ''}`);
  }
  // --- odměny, vystydnutí, opakování a uložení ---
  const m = await p.evaluate(() => {
    const { mise, h, prusvih, jizda } = hra, Z = mise.lide[0].zadani, v = {}, dt = 1 / 60; if (jizda.aktivni) jizda.vystup(); mise.maCepici = mise.nosi = mise.cepice.visible = false; mise.postup = {};
    const rozdej = () => { for (const q of Z.zadani.zakaznici) { h.presun(q.x + 1.5, q.z); mise.krok(dt); } for (let i = 0; i < 260 && mise.bezi; i++) mise.krok(dt); };
    const penize = prusvih.mince; mise.zacni(Z); rozdej(); v.tri = mise.postup.pizza?.hvezd === 3 && mise.maCepici && mise.cepice.visible; v.penize = prusvih.mince - penize; mise.rozhovor.zavri();
    h.presun(0, 12); mise.zacni(Z); for (let i = 0; i < 400; i++) mise.krok(dt); mise.naraz(); mise.naraz(); v.mackla = mise.bezi.beh.macklych; for (let k = 0; k < 6; k++) { for (let i = 0; i < 100; i++) mise.krok(dt); mise.naraz(); } v.vse = mise.bezi.beh.macklych; rozdej(); v.jedna = document.querySelectorAll('#rozhovor-hvezdy .je').length; v.nejlepsi = mise.postup.pizza.hvezd; mise.rozhovor.zavri();
    mise.zacni(Z); h.presun(0, 12); for (let i = 0; i < 60 * 215 && mise.bezi; i++) mise.krok(dt); v.vystydlo = !mise.bezi && mise.rozhovor.otevreny; [...document.querySelectorAll('#rozhovor-volby button')].find((b) => b.textContent.includes('znovu')).click(); v.znovu = !!mise.bezi && mise.bezi.beh.lide.every((q) => !q.hotovo) && Math.hypot(h.poloha.x - Z.start.x, h.poloha.z - Z.start.z) < 1; mise.vzdej();
    v.ulozeno = JSON.parse(localStorage.getItem('kaplice-mise')).postup.pizza.hvezd; v.mista = Z.zadani.zakaznici.filter((q) => { hra.fyzika.nactiOkoli(q.x, q.z, true); return !hra.fyzika.jeVolno(q.x, hra.mapa.vyska(q.x, q.z) + 0.1, q.z); }).map((q) => q.kam); return v;
  });
  over(m.tri && m.penize === 100, `bez nárazu a včas: 3 hvězdy, čepice a 100 mincí (${m.penize})`); over(m.mackla === 1 && m.vse === 5 && m.jedna === 1 && m.nejlepsi === 3, `náraz rozmačká jednu krabici, nejlepší výsledek zůstane (${m.mackla}, ${m.vse}, ${m.jedna}, ${m.nejlepsi})`);
  over(m.vystydlo && m.znovu, 'po vystydnutí jde hned zkusit znovu'); over(m.ulozeno === 3 && !m.mista.length, `postup se uloží, zákazníci stojí na volných místech ${m.mista.join(' ')}`);
  await p.reload(); await p.waitForSelector('#hrat:not([hidden])', { timeout: 60_000 }); over(await p.evaluate(() => hra.mise.postup.pizza?.hvezd === 3 && hra.mise.nosi), 'po novém otevření hry hvězdy i čepice zůstaly');
} else if (cast === 'skoly') {
  await p.evaluate(() => hra.kreslic.setAnimationLoop(null));
  const n = await p.evaluate(async () => {
    const { h, mapa, fyzika } = hra, v = { cesty: {}, propad: 0, skrz: [], zasek: [], metru: 0, naraz: 0 };
    const chod = (body, vyska) => { h.presun(body[0][0], -body[0][1]); fyzika.nactiOkoli(h.poloha.x, h.poloha.z, true);
      for (const [x, y] of body.slice(1)) { let i = 0; for (; i < 1500; i++) { const dx = x - h.poloha.x, dz = -y - h.poloha.z, d = Math.hypot(dx, dz); if (d < 0.5) break; if (i % 30 === 0) fyzika.nactiOkoli(h.poloha.x, h.poloha.z); h.krok(1 / 60, { x: dx / d, z: dz / d }); if (h.poloha.y < mapa.vyska(h.poloha.x, h.poloha.z) - 0.35) v.propad++; } if (i === 1500) return `uvízl před ${x},${y} na ${h.poloha.x.toFixed(1)},${(-h.poloha.z).toFixed(1)}`; }
      return vyska !== undefined && Math.abs(h.poloha.y - vyska) > 0.4 ? `výška ${h.poloha.y.toFixed(2)} místo ${vyska}` : ''; };
    v.cesty = {
      'ke vchodu ZŠ Fantova': chod([[-487, 38], [-500.5, 38.5], [-502.6, 42.2]]), 'ke dveřím polikliniky': chod([[-455, 83], [-450, 91.5], [-448.5, 93]]), 'ke vchodu ZŠ Školní': chod([[-583, 40], [-588, 40.5], [-590.3, 41.8]]),
      'po žlutých schodech k družině': chod([[-592, 72], [-594.6, 62], [-598.6, 66.7], [-600.3, 69.2]].map(([x, y]) => [x, y]), undefined),
      'na staveniště': chod([[-446, 206], [-441.5, 193], [-438, 180]]),
    };
    // Lávkami až na nejvyšší desku rozestavěného domu
    const roh = [-442.5, 170.5], a = 1.75, B = (s, o) => [roh[0] + Math.cos(a) * s + Math.sin(a) * o, roh[1] + Math.sin(a) * s - Math.cos(a) * o];
    v.cesty['po lávkách až nahoru na stavbu'] = chod([B(-4, 1.5), B(-2, 0.85), B(1.2, 0.85), B(8.9, 0.85), B(9, -1), B(12.4, -1.2), B(14.4, 0.6), B(14.5, 2.5), B(13.4, 2.5), B(6.2, 2.5), B(5.9, 0.6), B(5.9, -1.5), B(7, -5)], 6.15);
    const NEBE = (o) => Array.from({ length: 24 }, (_, i) => { const a = i * 0.785, y = [0.2, 0.7, 2][i >> 3], d = Math.hypot(1, y); return fyzika.volno(o, { x: Math.cos(a) / d, y: y / d, z: Math.sin(a) / d }, 80); }).some((d) => d >= 79);
    let sem = 5; const nah = () => (sem = (sem * 16807) % 2147483647) / 2147483647, oblasti = [[-600, -130, 125, 130], [-480, -140, 70, 90], [-465, -205, 90, 80], [-690, -60, 120, 100]];
    for (let kolo = 0; kolo < 100; kolo++) {
      const [ox, oz, os, od] = oblasti[kolo % 4]; h.presun(ox + nah() * os, oz + nah() * od); fyzika.nactiOkoli(h.poloha.x, h.poloha.z, true); if (!fyzika.jeVolno(h.poloha.x, h.poloha.y, h.poloha.z) || !NEBE({ x: h.poloha.x, y: h.poloha.y + 1, z: h.poloha.z })) continue;
      let smer = nah() * 7, klid = 0; v.naraz++;
      for (let i = 0; i < 900; i++) {
        if (i % 60 === 0) smer += (nah() - 0.5) * 3; if (i % 150 === 0) h.skoc(); if (i % 30 === 0) fyzika.nactiOkoli(h.poloha.x, h.poloha.z);
        h.krok(1 / 60, { x: Math.cos(smer), z: Math.sin(smer) }); v.metru += h.rychlost / 60; klid = h.rychlost < 0.2 ? klid + 1 : 0; if (klid > 480) { v.zasek.push(`${h.poloha.x.toFixed(0)},${(-h.poloha.z).toFixed(0)}`); break; }
        if (h.poloha.y < mapa.vyska(h.poloha.x, h.poloha.z) - 0.35) v.propad++;
      }
      const o = { x: h.poloha.x, y: h.poloha.y + 1, z: h.poloha.z }; if (!NEBE(o)) v.skrz.push(`${o.x.toFixed(1)},${(-o.z).toFixed(1)}`);
      await new Promise((r) => setTimeout(r));
    }
    return v;
  });
  for (const [co, chyba] of Object.entries(n.cesty)) over(!chyba, `${co} se dojde ${chyba}`);
  over(!n.skrz.length && !n.propad && !n.zasek.length, `běhání kolem škol, polikliniky a stavby (${n.naraz}×): ${(n.metru / 1000).toFixed(1)} km, propadnutí ${n.propad}, ve zdi ${n.skrz.slice(0, 5).join(' | ') || 0}, zaseknutí ${n.zasek.join(' ') || 0}`);
} else if (cast === 'dvur') {
  await p.evaluate(() => hra.kreslic.setAnimationLoop(null));
  const n = await p.evaluate(async () => {
    const { h, mapa, fyzika, jizda: J } = hra, v = { pesky: [], kolo: [], auto: [], uzkym: 0, skrz: [], naraz: 0, propad: 0, zasek: [], metru: 0 };
    // Cesty [východ, sever]: z náměstí průjezdem do dvora, ze dvora úzkým průchodem do Dlouhé
    const DVORA = [[-25, -20], [-23.4, -29.2], [-20.7, -42], [-18.9, -47], [-17, -62], [-14.5, -71]], DLOUHA = [[-14.5, -71], [-15.95, -75.5], [-15.9, -78], [-14.4, -97], [-14.1, -102]], TAM = [...DVORA, ...DLOUHA.slice(1)], ZPET = [...TAM].reverse();
    const chod = (body) => { h.presun(body[0][0], -body[0][1]); fyzika.nactiOkoli(h.poloha.x, h.poloha.z, true);
      for (const [x, y] of body.slice(1)) { let i = 0; for (; i < 1500; i++) { const dx = x - h.poloha.x, dz = -y - h.poloha.z, d = Math.hypot(dx, dz); if (d < 0.5) break; if (i % 30 === 0) fyzika.nactiOkoli(h.poloha.x, h.poloha.z); h.krok(1 / 60, { x: dx / d, z: dz / d }); if (h.poloha.y < mapa.vyska(h.poloha.x, h.poloha.z) - 0.35) v.propad++; } if (i === 1500) return `uvízl před ${x},${y} na ${h.poloha.x.toFixed(1)},${(-h.poloha.z).toFixed(1)}`; } return ''; };
    const jed = (typ, body, plyn) => { const a = J.vozy.find((q) => q.typ === typ), [[x0, y0], [x1, y1]] = body; fyzika.nactiOkoli(x0, -y0, true); J.nasedni(a); a.v.presun(x0, -y0, Math.atan2(x0 - x1, y1 - y0)); h.nasleduj(a.v); let ven = '';
      for (const [x, y] of body.slice(1)) { let i = 0; for (; i < 1800; i++) { const q = a.v.poloha, dx = x - q.x, dz = -y - q.z; if (Math.hypot(dx, dz) < 1.6) break; if (i % 20 === 0) fyzika.nactiOkoli(q.x, q.z); const r = Math.atan2(-dx, -dz) - a.v.uhel, o = Math.atan2(Math.sin(r), Math.cos(r)); J.krok(1 / 60, { plyn: a.v.v < plyn ? 0.6 : 0, zatacka: Math.max(-1, Math.min(1, -o * 3)), smyk: false, skok: false }); if (q.y < mapa.vyska(q.x, q.z) - 0.45) v.propad++; } if (i === 1800) { ven = `uvízl před ${x},${y} na ${a.v.poloha.x.toFixed(1)},${(-a.v.poloha.z).toFixed(1)}`; break; } } J.vystup(); return ven; };
    v.pesky = [chod(TAM), chod(ZPET)]; v.kolo = [jed('kolo', TAM, 5), jed('kolo', ZPET, 5)]; v.auto = [jed('auto', DVORA, 4), jed('auto', [...DVORA].reverse(), 4)];
    v.uzkym = jed('auto', DLOUHA, 4); J.pristav(J.vozy.find((q) => q.typ === 'auto'), -13, 22.2);
    // Ve dvoře a v průjezdu naběhnout do zdí všemi směry: hráč musí zůstat na volném místě, odkud je vidět ven
    const NEBE = (o) => Array.from({ length: 24 }, (_, i) => { const a = i * 0.785, y = [0.2, 0.7, 2][i >> 3], d = Math.hypot(1, y); return fyzika.volno(o, { x: Math.cos(a) / d, y: y / d, z: Math.sin(a) / d }, 80); }).some((d) => d >= 79);
    const uvnitr = (x, y) => { const s = (x + 23.5) * 0.2057 - (y + 28.65) * 0.9786, a = (x + 23.5) * 0.9786 + (y + 28.65) * 0.2057, q = (x + 16) * 0.0797 - (y + 76.85) * 0.9968, c = (x + 16) * 0.9968 + (y + 76.85) * 0.0797; return (s > -1.5 && s < 16 && a > -2.2 && a < 4.6) || (q > -4 && q < 22.5 && Math.abs(c) < 1.2) || (x > -23.6 && x < -19 && y < -42.5 && y > -47.7); };
    for (const [x, y] of [[-23, -31], [-22, -36], [-20.9, -41], [-18, -41.5], [-21.8, -45.2], [-18.5, -48], [-16, -55], [-15, -68], [-9, -70], [-9, -74], [-9.5, -43.5], [-15.6, -82], [-14.8, -92]]) for (let k = 0; k < 16; k++) {
      h.presun(x, -y); if (!fyzika.jeVolno(h.poloha.x, h.poloha.y, h.poloha.z)) continue; const a = k * 0.3927; h.skoc(); for (let i = 0; i < 260; i++) h.krok(1 / 60, { x: Math.cos(a), z: Math.sin(a) }); v.naraz++;
      const o = { x: h.poloha.x, y: h.poloha.y + 1, z: h.poloha.z }; if (h.poloha.y < mapa.vyska(o.x, o.z) - 0.35) v.propad++; if (!NEBE(o) && !uvnitr(o.x, -o.z)) v.skrz.push(`z ${x},${y} do ${o.x.toFixed(1)},${(-o.z).toFixed(1)}`);
    }
    // Volné běhání po dvoře a po Novohradské
    let sem = 7; const nah = () => (sem = (sem * 16807) % 2147483647) / 2147483647, oblasti = [[-23, 41, 17, 36], [70, -50, 80, 25], [-45, 15, 60, 95]];
    for (let kolo = 0; kolo < 60; kolo++) {
      const [ox, oz, os, od] = oblasti[kolo % 3]; h.presun(ox + nah() * os, oz + nah() * od); fyzika.nactiOkoli(h.poloha.x, h.poloha.z, true); if (!fyzika.jeVolno(h.poloha.x, h.poloha.y, h.poloha.z) || !NEBE({ x: h.poloha.x, y: h.poloha.y + 1, z: h.poloha.z })) continue;
      let smer = nah() * 7, klid = 0;
      for (let i = 0; i < 900; i++) {
        if (i % 60 === 0) smer += (nah() - 0.5) * 3; if (i % 150 === 0) h.skoc(); if (i % 30 === 0) fyzika.nactiOkoli(h.poloha.x, h.poloha.z);
        h.krok(1 / 60, { x: Math.cos(smer), z: Math.sin(smer) }); v.metru += h.rychlost / 60; klid = h.rychlost < 0.2 ? klid + 1 : 0; if (klid > 480) { v.zasek.push(`${h.poloha.x.toFixed(0)},${(-h.poloha.z).toFixed(0)}`); break; }
        if (h.poloha.y < mapa.vyska(h.poloha.x, h.poloha.z) - 0.35) v.propad++;
      }
      const o = { x: h.poloha.x, y: h.poloha.y + 1, z: h.poloha.z }; if (!NEBE(o) && !uvnitr(o.x, -o.z)) v.skrz.push(`běh ${o.x.toFixed(1)},${(-o.z).toFixed(1)}`);
      await new Promise((r) => setTimeout(r));
    }
    return v;
  });
  over(!n.pesky.some(Boolean), `z náměstí se dojde přes dvůr do Dlouhé i zpátky ${n.pesky.join(' ')}`);
  over(!n.kolo.some(Boolean), `stejnou cestou se projede i na kole ${n.kolo.join(' ')}`);
  over(!n.auto.some(Boolean), `autem se dá zajet do dvora a zase ven ${n.auto.join(' ')}`);
  over(!!n.uzkym, 'do úzkého průchodu se auto nevejde');
  over(!n.skrz.length, `zdi dvora a průjezdu drží (${n.naraz} naběhnutí) ${n.skrz.slice(0, 6).join(' | ')}`);
  over(!n.propad && !n.zasek.length, `volné běhání po dvoře a Novohradské: ${(n.metru / 1000).toFixed(1)} km, propadnutí ${n.propad}, zaseknutí ${n.zasek.join(' ') || 0}`);
} else {
  await p.tap('#preskocit'); await p.evaluate(() => { if (window.hra) hra.pozar.za = 1e9; });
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

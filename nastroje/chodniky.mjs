// Vyrobí mapu chodníků po metru: kudy lidé chodí (chodník, přechod, pěšina), kudy jen kousek (krajnice) a co je silnice, kterou jen přejdou.
// Spustit po každé změně mapy: npm run build, npm run preview -- --port 4173, potom: npm run chodniky a znovu npm run build
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { CESTY } from './mapa/barvy.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const barva = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)).join();
const PESKY = [CESTY.chodnik, CESTY.dlazba, CESTY.dlazbaSeda, CESTY.pesina, '#b3ab9d'].filter(Boolean).map(barva), AUTEM = [CESTY.silnice, CESTY.obytna, CESTY.sluzebni, CESTY.parkoviste].map(barva), VODA = [CESTY.voda, CESTY.bazen].map(barva);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 300, height: 300 } });
await p.goto(`${process.env.ADRESA ?? 'http://localhost:4173/'}?ladeni`); await p.waitForSelector('#hrat:not([hidden])', { timeout: 60_000 }); await p.click('#hrat');
const v = await p.evaluate(async ({ PESKY, AUTEM, VODA }) => {
  const { fyzika, mapa, kreslic, scena } = hra; kreslic.setAnimationLoop(null);
  const X0 = -1350, Z0 = -1300, W = 2800, H = 2750, M = new Uint8Array(W * H), druh = new Map([...PESKY.map((q) => [q, 1]), ...AUTEM.map((q) => [q, 3]), ...VODA.map((q) => [q, 5]), ['241,239,230', 4]]);
  // 1. Obarvené plochy na zemi v pořadí, v jakém se kreslí: 1 pěšky, 3 auta, 4 bílá barva, 5 voda, 0 tráva a hlína.
  scena.traverse((q) => {
    if (!q.isMesh || q.material.depthWrite !== false || !q.geometry.index || q.scale.x > 0.02 || q.userData.zrcadlo) return; const P = q.geometry.attributes.position, I = q.geometry.index, B = q.geometry.attributes.color;
    for (let i = 0; i < I.count; i += 3) {
      const t = [0, 1, 2].map((k) => I.getX(i + k)), x = t.map((n) => P.getX(n) / 100 + q.position.x - X0), z = t.map((n) => P.getZ(n) / 100 + q.position.z - Z0), d = druh.get([B.getX(t[0]), B.getY(t[0]), B.getZ(t[0])].map((n) => Math.round(n * 255)).join()) ?? 0;
      for (let gz = Math.max(0, Math.ceil(Math.min(...z) - 0.5)); gz <= Math.min(H - 1, Math.max(...z) - 0.5); gz++) for (let gx = Math.max(0, Math.ceil(Math.min(...x) - 0.5)); gx <= Math.min(W - 1, Math.max(...x) - 0.5); gx++) {
        const s = (a, c) => (x[c] - x[a]) * (gz + 0.5 - z[a]) - (z[c] - z[a]) * (gx + 0.5 - x[a]), e = [s(0, 1), s(1, 2), s(2, 0)]; if (e.every((n) => n >= 0) || e.every((n) => n <= 0)) M[gz * W + gx] = d;
      }
    }
  });
  const na = (x, z) => (x < 0 || z < 0 || x >= W || z >= H ? 0 : M[z * W + x]), kolem = (x, z, r, d) => { let n = 0; for (let a = -r; a <= r; a++) for (let c = -r; c <= r; c++) if (na(x + a, z + c) === d) n++; return n; };
  // 2. Bílá barva je přechod jen tam, kde je jí víc pohromadě. Jinak je to čára na silnici.
  const V = new Uint8Array(W * H); let kandidatu = 0;
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
    const d = na(x, z); let v = 0; if (d === 1) v = 1; else if (d === 3 || d === 4) v = kolem(x, z, 1, 4) >= 3 && kolem(x, z, 2, 4) >= 8 ? 1 : 3; else if (d === 0 && (kolem(x, z, 1, 1) || kolem(x, z, 1, 3))) v = 2; V[z * W + x] = v; if (v) kandidatu++;
  }
  // 3. Kde stojí dům, plot, strom nebo lavička, tam se nechodí.
  let zavrene = 0; const D = 50;
  for (let r = 0; r < H; r += D) for (let s = 0; s < W; s += D) {
    let nacteno = false; for (let z = r; z < r + D; z++) for (let x = s; x < s + D; x++) {
      const i = z * W + x; if (!V[i]) continue; const wx = x + 0.5 + X0, wz = z + 0.5 + Z0; if (!nacteno) { fyzika.nactiOkoli(s + D / 2 + X0, r + D / 2 + Z0, true); nacteno = true; }
      const zem = mapa.vyska(wx, wz), y = Math.max(zem, zem + 2.2 - fyzika.volno({ x: wx, y: zem + 2.2, z: wz }, { x: 0, y: -1, z: 0 }, 4)); if (y - zem > 1.2 || !fyzika.jeVolno(wx, y + 0.1, wz)) { V[i] = 0; zavrene++; }
    }
    if (nacteno && s === 0) await new Promise((q) => setTimeout(q));
  }
  let bin = ''; const ven = new Uint8Array(W * H / 4); for (let i = 0; i < V.length; i++) ven[i >> 2] |= V[i] << ((i & 3) * 2); for (let i = 0; i < ven.length; i += 30000) bin += String.fromCharCode(...ven.subarray(i, i + 30000));
  const pocty = [0, 0, 0, 0]; for (const q of V) pocty[q]++; return { hlava: [X0, Z0, W, H], bin: btoa(bin), kandidatu, zavrene, pocty };
}, { PESKY, AUTEM, VODA });
await b.close(); const z = Buffer.alloc(16); v.hlava.forEach((q, i) => z.writeInt32LE(q, i * 4)); const ven = gzipSync(Buffer.concat([z, Buffer.from(v.bin, 'base64')]), { level: 9 }); writeFileSync('data/chodniky.mapa', ven);
console.log(`Buněk ${v.kandidatu}, zavřených ${v.zavrene}, [nic, chodník, krajnice, silnice] ${v.pocty}, soubor ${Math.round(ven.length / 1024)} kB`);

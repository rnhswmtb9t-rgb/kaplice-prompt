// Projede všechny silnice autem, motorkou i na kole v obou směrech a vypíše místa, kde vozidlo o něco zavadí a ztratí rychlost.
// Spustit: VYPIS_CESTY=cesty.json node nastroje/priprav-mapu.mjs, npm run build, npm run preview -- --port 4173, potom: node nastroje/projed-ulice.mjs cesty.json vysledek.json [auto|kolo|motorka] [část] [částí]
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const [, , cestyKde, kam, typ = 'auto', cast = '0', casti = '1'] = process.argv, cesty = JSON.parse(readFileSync(cestyKde, 'utf8')).filter((c) => !['footway', 'path', 'cycleway', 'steps', 'pedestrian', 'track', 'raceway', 'construction'].includes(c.druh) && !c.tunel && (!process.env.JEN || (process.env.JEN === 'ulice') === (c.druh !== 'service')));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 200, height: 200 } });
await p.goto(`${process.env.ADRESA ?? 'http://localhost:4173/'}?ladeni`); await p.waitForSelector('#hrat:not([hidden])', { timeout: 60_000 }); await p.click('#hrat'); await p.click('#preskocit').catch(() => {});
const v = await p.evaluate(async ([cesty, typ, cast, casti]) => {
  const { fyzika, mapa, jizda: J, h, kreslic, pozar } = hra; kreslic.setAnimationLoop(null); if (pozar) pozar.za = 1e9;
  // Trasa: celá cesta a na konci kousek té, která navazuje nejrovněji
  const uzly = new Map(); cesty.forEach((c, i) => c.uzly.forEach((u, k) => { if (!uzly.has(u)) uzly.set(u, []); uzly.get(u).push([i, k]); }));
  const trasa = (i, zpet) => { const c = cesty[i], b = (zpet ? c.body.toReversed() : c.body).map((q) => [...q, c.sirka]), konec = zpet ? c.uzly[0] : c.uzly.at(-1), [a, z] = b.slice(-2); if (!z) return b; const s = Math.atan2(z[1] - a[1], z[0] - a[0]); let nej = null, uhel = 0.9;
    for (const [j, k] of uzly.get(konec) ?? []) { if (j === i) continue; const B = cesty[j].body; for (const d of [1, -1]) { const q = B[k + d]; if (!q) continue; const r = Math.atan2(q[1] - z[1], q[0] - z[0]) - s, o = Math.abs(Math.atan2(Math.sin(r), Math.cos(r))); if (o < uhel) { uhel = o; nej = [j, k, d]; } } }
    if (nej) { const [j, k, d] = nej, B = cesty[j].body; let m = 0, l = z; for (let n = k + d; B[n] && m < 40; n += d) { m += Math.hypot(B[n][0] - l[0], B[n][1] - l[1]); l = B[n]; b.push([...B[n], cesty[j].sirka]); } } return b; };
  // Do čeho náprava narazila: tvar překážky, výška nad vozovkou a kam se její stěna dívá
  const puvodni = fyzika.posunNapravu.bind(fyzika); let co = null; fyzika.posunNapravu = (r, pul, q, d, drz) => { const m = puvodni(r, pul, q, d, drz), c = Math.hypot(d.x, d.z); if (c > 0.02 && m.x * d.x + m.z * d.z < c * c * 0.95) { const O = fyzika.ovladacVozu, k = fyzika.koule.get(r), y0 = mapa.vyska(q.x, q.z); co = [`posun ${((m.x * d.x + m.z * d.z) / c / c).toFixed(2)} dolů ${d.y.toFixed(2)}→${m.y.toFixed(2)}`];
    for (const y of [0, 0.3]) { k.setTranslation({ x: q.x, y: q.y + r + pul + 0.04 + y, z: q.z }); O.disableSnapToGround(); O.computeColliderMovement(k, { x: d.x, y: y ? 0 : d.y, z: d.z }, undefined, 0xffff0003); for (let i = 0; i < O.numComputedCollisions(); i++) { const n = O.computedCollision(i), t = n.collider?.shape?.type; co.push(`${y ? 'výš ' : ''}${{ 1: 'kvádr', 2: 'kmen', 6: 'síť' }[t] ?? t} v ${(n.witness1.y - y0).toFixed(2)} n ${[n.normal1.x, n.normal1.y, n.normal1.z].map((e) => e.toFixed(1))} b ${n.witness1.x.toFixed(1)},${(-n.witness1.z).toFixed(1)}`); } } } return m; };
  const V = J.vozy.find((q) => q.typ === typ), nal = [], ven = { m: 0, nedojel: [] }, dt = 1 / 60; let n = -1; J.nasedni(V);
  for (let i = 0; i < cesty.length; i++) for (const zpet of [false, true]) {
    if (++n % casti !== cast) continue; const t = []; let L = 0; for (const [x, y, w] of trasa(i, zpet)) { const l = t.at(-1); if (l) { const d = Math.hypot(x - l.x, -y - l.z); if (d < 0.05) continue; L += d; } t.push({ x, z: -y, w, s: L }); } if (t.length < 2 || L < 12) continue;
    // Jede se v pravém pruhu, na úzkých cestách prostředkem.
    const bod = (s, o = 1) => { let k = 0; while (k < t.length - 2 && t[k + 1].s < s) k++; const a = t[k], c = t[k + 1], f = Math.min(1.5, (s - a.s) / (c.s - a.s)), d = c.s - a.s, ux = (c.x - a.x) / d, uz = (c.z - a.z) / d, w = a.w > 5 ? a.w * 0.22 * o : 0; return { x: a.x + (c.x - a.x) * f - uz * w, z: a.z + (c.z - a.z) * f + ux * w, ux, uz, w: a.w }; };
    let s = 0.5; while (s < L && mapa.zaOkrajem(bod(s).x, bod(s).z).kolik > 0) s += 2; if (s > L - 6) continue;
    const a = V.v, B = bod(s), od = Math.min(L, 12); fyzika.nactiOkoli(B.x, B.z, true); a.presun(B.x, B.z, Math.atan2(-B.ux, -B.uz)); a.v = 5; h.nasleduj(a); let stoji = 0, marne = 0;
    for (let k = 0; k < 60 * 240; k++) {
      while (s < L - 0.5) { const q = bod(s + 0.5), r = bod(s); if ((a.poloha.x - q.x) ** 2 + (a.poloha.z - q.z) ** 2 > (a.poloha.x - r.x) ** 2 + (a.poloha.z - r.z) ** 2) break; s += 0.5; } const tady = bod(s); if (s >= L - 4 || mapa.zaOkrajem(tady.x, tady.z).kolik > 0) break;
      const c = bod(Math.min(L + 2, s + 3.5 + Math.abs(a.v) * 0.32)), r = Math.atan2(-(c.x - a.poloha.x), -(c.z - a.poloha.z)) - a.uhel, odch = Math.atan2(Math.sin(r), Math.cos(r)); let max = 40; for (let d = 2; d < 34; d += 3) { const e = bod(Math.min(L, s + d)), g = bod(Math.min(L, s + d + 4)), ohyb = Math.abs(Math.atan2(e.ux * g.uz - e.uz * g.ux, e.ux * g.ux + e.uz * g.uz)) / 4; max = Math.min(max, Math.sqrt((5 / Math.max(0.004, ohyb)) + d * 14)); }
      co = null; const pred = Math.abs(a.v), plyn = a.v > max + 1 ? -0.7 : a.v < max ? 1 : 0; fyzika.nactiOkoli(a.poloha.x, a.poloha.z); J.krok(dt, { plyn, zatacka: Math.max(-1, Math.min(1, -odch * 2.8)), smyk: false, skok: false }); ven.m += Math.abs(a.v) * dt; const ztrata = pred - Math.abs(a.v), mimo = Math.hypot(a.poloha.x - tady.x, a.poloha.z - tady.z);
      if (a.naraz && ztrata > 0.7) nal.push({ x: +a.poloha.x.toFixed(1), y: +(-a.poloha.z).toFixed(1), v: +pred.toFixed(1), ztrata: +ztrata.toFixed(1), mimo: +mimo.toFixed(1), u: +a.uhel.toFixed(2), id: cesty[i].id, druh: cesty[i].druh, jmeno: cesty[i].jmeno, w: tady.w, co });
      marne = Math.abs(a.v) < 0.6 ? marne + 1 : 0; if (marne > 90 || mimo > 9) { ven.nedojel.push({ id: cesty[i].id, jmeno: cesty[i].jmeno, druh: cesty[i].druh, x: +a.poloha.x.toFixed(1), y: +(-a.poloha.z).toFixed(1), mimo: +mimo.toFixed(1) }); s += 8; stoji++; if (stoji > 12 || s > L - 6) break; const N = bod(s); fyzika.nactiOkoli(N.x, N.z, true); a.presun(N.x, N.z, Math.atan2(-N.ux, -N.uz)); marne = 0; }
    }
    if (n % 5 === 0) await new Promise((f) => setTimeout(f));
  }
  fyzika.posunNapravu = puvodni; J.vystup(); return { ...ven, nal };
}, [cesty, typ, +cast, +casti]);
await b.close(); writeFileSync(kam, JSON.stringify(v)); console.log(`${typ} ${cast}: ${(v.m / 1000).toFixed(1)} km, zavadění ${v.nal.length}, nedojetých úseků ${v.nedojel.length}`);

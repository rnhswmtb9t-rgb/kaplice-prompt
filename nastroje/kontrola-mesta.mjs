// Vyfotí celé město shora a najde, co vyčnívá do silnice. Výsledek je seznam míst, která stojí za prohlédnutí.
// Spustit: VYPIS_CESTY=cesty.json node nastroje/priprav-mapu.mjs, npm run build, npm run preview -- --port 4173, potom: node nastroje/kontrola-mesta.mjs cesty.json vysledek.json [část] [částí]
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const [, , cestyKde, kam, cast = '0', casti = '1'] = process.argv, cesty = JSON.parse(readFileSync(cestyKde, 'utf8')), D = 160;
const autem = cesty.filter((c) => !['footway', 'path', 'cycleway', 'steps', 'pedestrian', 'track', 'raceway', 'construction'].includes(c.druh) && !c.tunel);
// Dlaždice, kterými vede nějaká silnice
const dl = new Set(); for (const c of autem) for (let i = 0; i + 1 < c.body.length; i++) { const [p, q] = [c.body[i], c.body[i + 1]], d = Math.hypot(q[0] - p[0], q[1] - p[1]); for (let s = 0; s <= d; s += 20) dl.add(`${Math.floor((p[0] + (q[0] - p[0]) * s / d) / D)},${Math.floor((p[1] + (q[1] - p[1]) * s / d) / D)}`); }
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 200, height: 200 } });
await p.goto(`${process.env.ADRESA ?? 'http://localhost:4173/'}?ladeni`); await p.waitForSelector('#hrat:not([hidden])', { timeout: 60_000 }); await p.click('#hrat'); await p.click('#preskocit').catch(() => {});
const hranice = await p.evaluate(() => hra.mapa.h.hranice);
const uvnitr = ([x, y]) => { let a = false; for (let i = 0, j = hranice.length - 1; i < hranice.length; j = i++) if ((hranice[i][1] > y) !== (hranice[j][1] > y) && x < (hranice[j][0] - hranice[i][0]) * (y - hranice[i][1]) / (hranice[j][1] - hranice[i][1]) + hranice[i][0]) a = !a; return a; };
const dlazdice = [...dl].map((k) => k.split(',').map(Number)).filter(([i, j]) => [0.1, 0.5, 0.9].some((a) => [0.1, 0.5, 0.9].some((c) => uvnitr([(i + a) * D, (j + c) * D])))).sort((a, c) => a[0] - c[0] || a[1] - c[1]).filter((_, i) => i % +casti === +cast);
const vse = [];
for (const [i, j] of dlazdice) {
  const x = (i + 0.5) * D, z = -(j + 0.5) * D;
  await p.evaluate(([x, z]) => { hra.h.presun(x, z); hra.kamera.skoc(hra.h.poloha); }, [x, z]); await p.waitForTimeout(350);
  const v = await p.evaluate(([x, z, D]) => {
    const { scena, kreslic, mapa, mesto } = hra, N = 800, THREE = hra.THREE;
    const V = 321, pole = new Float32Array(V * V * 4); for (let b = 0; b < V; b++) for (let a = 0; a < V; a++) pole[(b * V + a) * 4] = mapa.vyska(x - D / 2 + a * D / (V - 1), z - D / 2 + b * D / (V - 1));
    const teren = new THREE.DataTexture(pole, V, V, THREE.RGBAFormat, THREE.FloatType); teren.needsUpdate = true;
    const m = (fs) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexColors: true, uniforms: { teren: { value: teren }, roh: { value: new THREE.Vector2(x - D / 2, z - D / 2) } },
      vertexShader: 'varying vec3 w; varying vec4 c; void main(){ vec4 q=vec4(position,1.0);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nq=modelMatrix*q; w=q.xyz;\n#ifdef USE_COLOR_ALPHA\nc=color;\n#else\nc=vec4(1.0);\n#endif\ngl_Position=projectionMatrix*viewMatrix*q; }',
      fragmentShader: `uniform sampler2D teren; uniform vec2 roh; varying vec3 w; varying vec4 c; void main(){ vec2 t=(w.xz-roh)/${D}.0*320.0; ivec2 i=ivec2(clamp(floor(t),0.0,319.0)); vec2 f=fract(t); float h=mix(mix(texelFetch(teren,i,0).r,texelFetch(teren,i+ivec2(1,0),0).r,f.x),mix(texelFetch(teren,i+ivec2(0,1),0).r,texelFetch(teren,i+ivec2(1,1),0).r,f.x),f.y); float v=w.y-h; ${fs} }` });
    const oko = new THREE.OrthographicCamera(-D / 2, D / 2, D / 2, -D / 2, 1, 900); oko.position.set(x, mapa.vyska(x, z) + 400, z); oko.up.set(0, 0, -1); oko.lookAt(x, 0, z); oko.updateMatrixWorld();
    const cil = new THREE.WebGLRenderTarget(N, N), cti = () => { const a = new Uint8Array(N * N * 4); kreslic.readRenderTargetPixels(cil, 0, 0, N, N, a); return a; }, stiny = kreslic.shadowMap.enabled; kreslic.shadowMap.enabled = false; scena.background = null;
    const povrchy = mesto.skupina.children.filter((o) => o.material.depthWrite === false), schovane = [], skryj = (o) => { if (o.visible) { o.visible = false; schovane.push(o); } }, pust = () => { while (schovane.length) schovane.pop().visible = true; };
    kreslic.setRenderTarget(cil); kreslic.setClearColor(0, 0);
    // 1) jen povrch: kde je asfalt
    for (const o of scena.children) if (o !== mesto.skupina) skryj(o); for (const o of mesto.skupina.children) if (!povrchy.includes(o)) skryj(o); for (const o of povrchy) o.geometry.setDrawRange(0, Infinity);
    const A = m('gl_FragColor=vec4(c.a,0.0,0.0,1.0);'); A.depthTest = false; A.depthWrite = false; scena.overrideMaterial = A; kreslic.clear(); kreslic.render(scena, oko); const a = cti(); pust();
    // 2) všechno ostatní do výšky 3,4 metru nad zemí
    for (const o of povrchy) skryj(o); skryj(hra.chodci.sit); skryj(hra.postava.telo); skryj(hra.postava.stin); scena.traverse((o) => { if (o.isPoints || o.isLine || o.isSprite) skryj(o); });
    const B = m('if(v>3.4||v<-3.0) discard; gl_FragColor=vec4(clamp(v/4.0,0.0,1.0),clamp(-v/4.0,0.0,1.0),0.0,1.0);'); scena.overrideMaterial = B; kreslic.clear(); kreslic.render(scena, oko); const b = cti(); pust();
    scena.overrideMaterial = null; kreslic.setRenderTarget(null); kreslic.shadowMap.enabled = stiny; cil.dispose(); teren.dispose(); A.dispose(); B.dispose();
    // Shluky bodů, kde nad asfaltem něco je
    const stav = new Uint8Array(N * N), ven = []; for (let i = 0; i < N * N; i++) if (a[i * 4] > 165 && a[i * 4] < 195 && b[i * 4] > 14) stav[i] = 1;
    for (let i = 0; i < N * N; i++) { if (stav[i] !== 1) continue; const f = [i]; stav[i] = 2; let n = 0, sx = 0, sy = 0, mx = 0; const o = [N, N, 0, 0], vz = []; while (f.length) { const q = f.pop(), qx = q % N, qy = (q - qx) / N; n++; sx += qx; sy += qy; mx = Math.max(mx, b[q * 4]); o[0] = Math.min(o[0], qx); o[1] = Math.min(o[1], qy); o[2] = Math.max(o[2], qx); o[3] = Math.max(o[3], qy); if (n % 6 === 1) vz.push([qx, qy]); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = qx + dx, Y = qy + dy; if (X >= 0 && Y >= 0 && X < N && Y < N && stav[Y * N + X] === 1) { stav[Y * N + X] = 2; f.push(Y * N + X); } } }
      const k = D / N, vx = (q) => +(x - D / 2 + (q + 0.5) * k).toFixed(1), vy = (q) => +(-z - D / 2 + (q + 0.5) * k).toFixed(1); ven.push({ x: vx(sx / n), y: vy(sy / n), m2: +(n * k * k).toFixed(2), v: +(mx / 255 * 4).toFixed(1), obal: [vx(o[0]), vy(o[1]), vx(o[2]), vy(o[3])], vz: vz.map(([q, r]) => [vx(q), vy(r)]) }); }
    return ven;
  }, [x, z, D]); vse.push(...v);
}
await b.close();
// Jak hluboko ve vozovce překážka je: vzdálenost od středu nejbližší silnice minus půl šířky
const usek = (P, a, c) => { const dx = c[0] - a[0], dy = c[1] - a[1], t = Math.max(0, Math.min(1, ((P[0] - a[0]) * dx + (P[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a[0] + dx * t - P[0], a[1] + dy * t - P[1]); };
for (const o of vse) { o.hl = -9; for (const c of autem) { if (c.most || !c.body.some(([X, Y], i) => i + 1 < c.body.length && Math.min(X, c.body[i + 1][0]) - 12 < o.x && Math.max(X, c.body[i + 1][0]) + 12 > o.x && Math.min(Y, c.body[i + 1][1]) - 12 < o.y && Math.max(Y, c.body[i + 1][1]) + 12 > o.y)) continue; for (const q of o.vz) for (let i = 0; i + 1 < c.body.length; i++) { const h = c.sirka / 2 - usek(q, c.body[i], c.body[i + 1]); if (h > o.hl) { o.hl = +h.toFixed(2); o.cesta = `${c.jmeno || c.druh} ${c.id}`; o.druh = c.druh; } } } delete o.vz; }
writeFileSync(kam, JSON.stringify(vse)); console.log(`Dlaždic ${dlazdice.length}, shluků ${vse.length}, ve vozovce ${vse.filter((o) => o.hl > 0.3).length}`);

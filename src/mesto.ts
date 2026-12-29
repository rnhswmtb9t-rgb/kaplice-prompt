// Vykreslení města po čtvercových dlaždicích. Vzdálené dlaždice mají hrubší terén a méně detailů.
import * as THREE from 'three';
import type { Mapa } from './mapa';

import { ocaruj } from './svetlo';

const CTVRTKY = 40;       // dlaždice do téhle vzdálenosti se kreslí po čtvrtkách, ať se nepočítá i to, co je hráči za zády
const STREDNI = 280;      // dál se nekreslí balkony, měly by jen pár bodů
const DETAIL = 130;       // do téhle vzdálenosti se kreslí i chodníky a bílé čáry
const VELKA_DALKA = 330;   // dál se vynechají i římsy, komíny a ostatní kousky užší než UZKE (v centimetrech)
const UZKE = 50;
const OBZOR = 480, MALE = 125;       // a na obzoru i okna, měla by už jen jeden bod
const DETAIL_CTVRTKY = 105;       // totéž, ale měřeno ke čtvrtce dlaždice

interface Ctvrtka { x: number; z: number; sit: THREE.Mesh; od: number; drobne: number; konec: number }
interface Dlazdice { y: number; x: number; z: number; zaklad: THREE.Mesh; povrch: THREE.Mesh; povrchy: { sit: THREE.Mesh; x: number; z: number; detail: number; konec: number; celkem: number }[]; ctvrtky: Ctvrtka[]; jemne: [number, number]; hrube: [number, number]; velka: [number, number]; obzor: [number, number]; dalka: [number, number]; detail: number; konec: number; celkem: number }

export class Mesto {
  drobnosti = 25;   // do téhle vzdálenosti od kraje dlaždice se kreslí i hrany říms, parapetů a prken
  dohled = 1500; jemnyTeren = 330;                      // mění se podle kvality
  readonly skupina = new THREE.Group();
  readonly tvary: { body: Float32Array; indexy: Uint32Array }[] = [];   // pro fyziku, v metrech
  private dlazdice: Dlazdice[] = [];

  constructor(private mapa: Mapa) {
    const pevny = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }); ocaruj(pevny, 'mesto');
    const naZemi = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, depthWrite: false }); ocaruj(naZemi, 'naZemi');
    const { sloupcu, radku } = mapa.h;
    for (let r = 0; r < radku; r++) for (let s = 0; s < sloupcu; s++) this.pridej(r, s, pevny, naZemi);
  }

  private pridej(r: number, s: number, pevny: THREE.Material, naZemi: THREE.Material) {
    const { h, teren, druh } = this.mapa, N = h.dilek / h.krok, zapis = h.dily[r * h.sloupcu + s];
    const cx = h.x0 + (s + 0.5) * h.dilek, cz = -(h.y0 + (r + 0.5) * h.dilek);
    const domy = this.mapa.sit(zapis.domy), povrch = this.mapa.sit(zapis.povrch);

    // --- terén: mřížka bodů + „sukně“ na okraji, která zakryje škvíry mezi jemnou a hrubou dlaždicí ---
    const body: number[] = [], barvy: number[] = [];
    const bod = (i: number, j: number, dolu = 0) => {
      const k = (r * N + j) * h.nx + s * N + i;
      body.push((i / N - 0.5) * h.dilek * 100, teren[k] - dolu, -(j / N - 0.5) * h.dilek * 100);
      barvy.push(...h.barvyZeme[druh[k]], 255);
      return body.length / 3 - 1;
    };
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) bod(i, j);
    const mriz = (krok: number, ven: number[]) => {
      const M = N + 1;
      for (let j = 0; j < N; j += krok) for (let i = 0; i < N; i += krok) {
        const a = j * M + i, b = a + krok, d = a + krok * M, c = d + krok;
        ven.push(a, b, c, a, c, d);
      }
    };
    const jemny: number[] = [], hruby: number[] = [];
    mriz(1, jemny); mriz(5, hruby);
    const obvod: [number, number][] = [];
    for (let i = 0; i < N; i += 5) obvod.push([i, 0]);
    for (let j = 0; j < N; j += 5) obvod.push([N, j]);
    for (let i = N; i > 0; i -= 5) obvod.push([i, N]);
    for (let j = N; j > 0; j -= 5) obvod.push([0, j]);
    const spodni = obvod.map(([i, j]) => bod(i, j, 400));
    obvod.forEach(([i, j], n) => {
      const m = (n + 1) % obvod.length, a = j * (N + 1) + i, b = obvod[m][1] * (N + 1) + obvod[m][0];
      hruby.push(spodni[n], spodni[m], b, spodni[n], b, a);
    });

    const posun = body.length / 3, celkemBodu = posun + domy.body.length / 3;
    const P = new Int16Array(celkemBodu * 3), C = new Uint8Array(celkemBodu * 4);
    P.set(body); P.set(domy.body, posun * 3); C.set(barvy); C.set(domy.barvy, posun * 4);
    const I = new Uint32Array(jemny.length + domy.indexy.length + hruby.length);
    // Pořadí: drobnosti domů, jemný terén, domy (nejdřív balkony), hrubý terén. Každá podrobnost je tak jeden souvislý kus.
    const D = zapis.domy.n, H = domy.indexy.length - D, dJ = D + jemny.length;
    for (let i = 0; i < D; i++) I[i] = domy.indexy[i] + posun; I.set(jemny, D); for (let i = 0; i < H; i++) I[dJ + i] = domy.indexy[D + i] + posun; I.set(hruby, dJ + H);
    // Z velké dálky stačí jen velké plochy domů. Římsy, komíny a jiné úzké kousky se proto přesunou dopředu, aby se daly přeskočit.
    const daleko = dJ + zapis.domy.m, uzke: number[] = [], male: number[] = [], siroke: number[] = [];
    for (let i = daleko; i < dJ + H; i += 3) {
      const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], wx = P[c] - P[a], wy = P[c + 1] - P[a + 1], wz = P[c + 2] - P[a + 2];
      const plocha = Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx), hrana = Math.max(Math.hypot(ux, uy, uz), Math.hypot(wx, wy, wz), Math.hypot(wx - ux, wy - uy, wz - uz));
      const sirka = plocha / (hrana || 1); (sirka < UZKE ? uzke : sirka < MALE ? male : siroke).push(I[i], I[i + 1], I[i + 2]);
    }
    I.set(uzke, daleko); I.set(male, daleko + uzke.length); I.set(siroke, daleko + uzke.length + male.length);
    // Totéž ještě jednou roztříděné do čtyř čtvrtek (každá: drobnosti, terén, okna a římsy, zdi se střechami, balkony), pro dlaždice těsně u hráče. Stín vrhají jen poslední dvě části.
    const Q = new Uint32Array(dJ + H), kusy: { drobne: number; teren: number; stin: number; konec: number; od: number }[] = []; let q = 0;
    const patri = (i: number) => (P[I[i] * 3] + P[I[i + 1] * 3] + P[I[i + 2] * 3] > 0 ? 1 : 0) + (P[I[i] * 3 + 2] + P[I[i + 1] * 3 + 2] + P[I[i + 2] * 3 + 2] > 0 ? 2 : 0);
    const kam = new Uint8Array((dJ + H) / 3); for (let i = 0; i < dJ + H; i += 3) kam[i / 3] = patri(i);
    for (let c = 0; c < 4; c++) { const k = { od: q, drobne: 0, teren: 0, stin: 0, konec: 0 }, dej = (a: number, b: number) => { for (let i = a; i < b; i += 3) if (kam[i / 3] === c) { Q[q++] = I[i]; Q[q++] = I[i + 1]; Q[q++] = I[i + 2]; } }; dej(0, D); k.drobne = q; dej(D, dJ); k.teren = q; dej(daleko, daleko + uzke.length + male.length); k.stin = q; dej(daleko + uzke.length + male.length, dJ + H); dej(dJ, daleko); k.konec = q; kusy.push(k); }

    const sit = (poloha: Int16Array, barva: Uint8Array, index: Uint16Array | Uint32Array, m: THREE.Material) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(poloha, 3));
      g.setAttribute('color', new THREE.BufferAttribute(barva, 4, true));
      g.setIndex(new THREE.BufferAttribute(index, 1));
      if (poloha.length) g.computeBoundingSphere();
      const o = new THREE.Mesh(g, m);
      o.position.set(cx, 0, cz); o.scale.setScalar(0.01);           // uloženo v centimetrech
      o.updateMatrixWorld(); o.matrixAutoUpdate = false;
      this.skupina.add(o);
      return o;
    };
    const zaklad = sit(P, C, I, pevny), okna = new Int16Array(celkemBodu * 4), druhy = new Uint8Array(celkemBodu * 4);
    okna.set(domy.okna, posun * 4); druhy.set(domy.druhy, posun * 4);
    zaklad.geometry.setAttribute('okna', new THREE.BufferAttribute(okna, 4)); zaklad.geometry.setAttribute('druhy', new THREE.BufferAttribute(druhy, 4));
    zaklad.userData.hrubeOd = dJ + H;      // odsud dál je v seznamu jen hrubý terén pro dálku
    zaklad.castShadow = zaklad.receiveShadow = true;
    // Stín vrhají jen domy, ne rovná zem. Telefon tím ušetří desítky tisíc trojúhelníků.
    let rozsah = { start: 0, count: 0 };
    zaklad.onBeforeShadow = () => { rozsah = { ...zaklad.geometry.drawRange }; zaklad.geometry.setDrawRange(dJ, H); };
    zaklad.onAfterShadow = () => zaklad.geometry.setDrawRange(rozsah.start, rozsah.count);
    const ctvrtky = kusy.map((k, c): Ctvrtka => {
      const g = new THREE.BufferGeometry(); for (const [n, a] of Object.entries(zaklad.geometry.attributes)) g.setAttribute(n, a); g.setIndex(this.ctvrtkovy(zaklad, Q));
      const kvadr = new THREE.Box3(), v = new THREE.Vector3(); for (let i = k.od; i < k.konec; i++) kvadr.expandByPoint(v.fromArray(P, Q[i] * 3)); g.boundingSphere = kvadr.getBoundingSphere(new THREE.Sphere());
      const o = new THREE.Mesh(g, pevny); o.position.copy(zaklad.position); o.scale.copy(zaklad.scale); o.updateMatrixWorld(); o.matrixAutoUpdate = false; o.castShadow = o.receiveShadow = true; o.visible = false; o.userData.ctvrtka = true; this.skupina.add(o); let r = { start: 0, count: 0 };
      o.onBeforeShadow = () => { r = { ...g.drawRange }; g.setDrawRange(k.stin, k.konec - k.stin); }; o.onAfterShadow = () => g.setDrawRange(r.start, r.count);
      return { x: cx + (c & 1 ? 1 : -1) * h.dilek / 4, z: cz + (c & 2 ? 1 : -1) * h.dilek / 4, sit: o, od: k.od, drobne: k.drobne, konec: k.konec };
    });
    const pov = sit(povrch.body, povrch.barvy, povrch.indexy, naZemi);
    pov.renderOrder = 1; pov.receiveShadow = true;
    // Silnice a chodníky jsou nakrájené po pěti metrech, takže se dají rozdělit na čtvrtky a pořadí vrstev zůstane.
    // Pořadí ve čtvrtce: chodníky, silnice, čáry. Ve vzdálenější čtvrtce se tak dá nakreslit jen silnice.
    const V = povrch.body, W = povrch.indexy, podil: number[][] = [[], [], [], []], meze: number[][] = [[], [], [], []];
    for (let i = 0; i <= W.length; i += 3) { for (const m of [zapis.detail, zapis.konec]) if (i === m) podil.forEach((x, c) => meze[c].push(x.length)); if (i < W.length) podil[(V[W[i] * 3] + V[W[i + 1] * 3] + V[W[i + 2] * 3] > 0 ? 1 : 0) + (V[W[i] * 3 + 2] + V[W[i + 1] * 3 + 2] + V[W[i + 2] * 3 + 2] > 0 ? 2 : 0)].push(W[i], W[i + 1], W[i + 2]); }
    const povrchy = podil.map((x, c) => ({ x, c })).filter(({ x }) => x.length).map(({ x, c }) => {
      const g = new THREE.BufferGeometry(); for (const [n, a] of Object.entries(pov.geometry.attributes)) g.setAttribute(n, a); g.setIndex(new THREE.BufferAttribute(Uint16Array.from(x), 1));
      const kvadr = new THREE.Box3(), v = new THREE.Vector3(); for (const i of x) kvadr.expandByPoint(v.fromArray(V, i * 3)); g.boundingSphere = kvadr.getBoundingSphere(new THREE.Sphere());
      const o = new THREE.Mesh(g, naZemi); o.position.copy(pov.position); o.scale.copy(pov.scale); o.updateMatrixWorld(); o.matrixAutoUpdate = false; o.renderOrder = 1; o.receiveShadow = true; o.visible = false; o.userData.ctvrtka = true; this.skupina.add(o); return { sit: o, x: cx + (c & 1 ? 1 : -1) * h.dilek / 4, z: cz + (c & 2 ? 1 : -1) * h.dilek / 4, detail: meze[c][0], konec: meze[c][1], celkem: x.length };
    });
    let y = 0; for (let i = 1; i < body.length; i += 3) y += body[i] / body.length * 3 / 100;      // průměrná výška země
    this.dlazdice.push({
      y, x: cx, z: cz, zaklad, povrch: pov, povrchy, ctvrtky, detail: zapis.detail, konec: zapis.konec, celkem: povrch.indexy.length,
      jemne: [D, jemny.length + H], hrube: [dJ, H + hruby.length], dalka: [daleko, dJ + H - daleko + hruby.length], velka: [daleko + uzke.length, dJ + H - daleko - uzke.length + hruby.length], obzor: [daleko + uzke.length + male.length, siroke.length + hruby.length],
    });

    const metry = new Float32Array(P.length);
    for (let i = 0; i < P.length; i += 3) { metry[i] = P[i] / 100 + cx; metry[i + 1] = P[i + 1] / 100; metry[i + 2] = P[i + 2] / 100 + cz; }
    this.tvary.push({ body: metry, indexy: I.subarray(0, jemny.length + domy.indexy.length) });
  }

  private indexy = new Map<THREE.Mesh, THREE.BufferAttribute>();
  private ctvrtkovy(m: THREE.Mesh, q: Uint32Array) { let a = this.indexy.get(m); if (!a) this.indexy.set(m, a = new THREE.BufferAttribute(q, 1)); return a; }      // jeden společný seznam pro všechny čtyři čtvrtky

  // Podle vzdálenosti od kamery vybere, co a jak podrobně kreslit.
  obnov(kam: THREE.Vector3) {
    const pul = this.mapa.h.dilek / 2;
    for (const d of this.dlazdice) {
      const v = Math.hypot(Math.max(0, Math.abs(kam.x - d.x) - pul), Math.max(0, Math.abs(kam.z - d.z) - pul));
      const blizko = v < Math.min(CTVRTKY, this.jemnyTeren); d.zaklad.visible = v < this.dohled && !blizko;
      for (const c of d.ctvrtky) {
        c.sit.visible = blizko && c.konec > c.od; if (!blizko) continue;
        const w = Math.hypot(Math.max(0, Math.abs(kam.x - c.x) - pul / 2), Math.max(0, Math.abs(kam.z - c.z) - pul / 2)), od = w < this.drobnosti ? c.od : c.drobne; c.sit.geometry.setDrawRange(od, c.konec - od);
      }
      // Vzdálené silnice jsou ze země schované za domy, kreslí se proto jen při pohledu z kopce.
      d.povrch.visible = v < Math.min(this.dohled * 0.6, 330 + 14 * Math.max(0, kam.y - d.y)) && d.celkem > 0 && v >= DETAIL; 
      for (const c of d.povrchy) {
        c.sit.visible = v < DETAIL; if (v >= DETAIL) continue; const w = Math.hypot(Math.max(0, Math.abs(kam.x - c.x) - pul / 2), Math.max(0, Math.abs(kam.z - c.z) - pul / 2));
        if (w < DETAIL_CTVRTKY) c.sit.geometry.setDrawRange(0, c.celkem); else { c.sit.geometry.setDrawRange(c.detail, c.konec - c.detail); c.sit.visible = c.konec > c.detail; }
      }
      const [od, pocet] = v < this.jemnyTeren ? d.jemne : v < STREDNI ? d.hrube : v < VELKA_DALKA ? d.dalka : v < OBZOR ? d.velka : d.obzor;
      d.zaklad.geometry.setDrawRange(od, pocet);
      d.povrch.geometry.setDrawRange(d.detail, d.konec - d.detail);
    }
  }
}

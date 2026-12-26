// Vykreslení města po čtvercových dlaždicích. Vzdálené dlaždice mají hrubší terén a méně detailů.
import * as THREE from 'three';
import type { Mapa } from './mapa';

import { ocaruj } from './svetlo';

const DETAIL = 130;       // do téhle vzdálenosti se kreslí i chodníky a bílé čáry

interface Dlazdice { x: number; z: number; zaklad: THREE.Mesh; povrch: THREE.Mesh; blizke: [number, number]; jemne: [number, number]; hrube: [number, number]; detail: number; konec: number; celkem: number }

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
    // Pořadí: drobnosti domů, jemný terén, domy, hrubý terén. Každá podrobnost je tak jeden souvislý kus.
    const D = zapis.domy.n, H = domy.indexy.length - D, dJ = D + jemny.length;
    for (let i = 0; i < D; i++) I[i] = domy.indexy[i] + posun; I.set(jemny, D); for (let i = 0; i < H; i++) I[dJ + i] = domy.indexy[D + i] + posun; I.set(hruby, dJ + H);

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
    const pov = sit(povrch.body, povrch.barvy, povrch.indexy, naZemi);
    pov.renderOrder = 1; pov.receiveShadow = true;
    this.dlazdice.push({
      x: cx, z: cz, zaklad, povrch: pov, detail: zapis.detail, konec: zapis.konec, celkem: povrch.indexy.length,
      blizke: [0, dJ + H], jemne: [D, jemny.length + H], hrube: [dJ, H + hruby.length],
    });

    const metry = new Float32Array(P.length);
    for (let i = 0; i < P.length; i += 3) { metry[i] = P[i] / 100 + cx; metry[i + 1] = P[i + 1] / 100; metry[i + 2] = P[i + 2] / 100 + cz; }
    this.tvary.push({ body: metry, indexy: I.subarray(0, jemny.length + domy.indexy.length) });
  }

  // Podle vzdálenosti od kamery vybere, co a jak podrobně kreslit.
  obnov(kam: THREE.Vector3) {
    const pul = this.mapa.h.dilek / 2;
    for (const d of this.dlazdice) {
      const v = Math.hypot(Math.max(0, Math.abs(kam.x - d.x) - pul), Math.max(0, Math.abs(kam.z - d.z) - pul));
      d.zaklad.visible = v < this.dohled;
      d.povrch.visible = v < this.dohled * 0.6 && d.celkem > 0;
      const [od, pocet] = v < this.drobnosti ? d.blizke : v < this.jemnyTeren ? d.jemne : d.hrube;
      d.zaklad.geometry.setDrawRange(od, pocet);
      if (v < DETAIL) d.povrch.geometry.setDrawRange(0, d.celkem); else d.povrch.geometry.setDrawRange(d.detail, d.konec - d.detail);
    }
  }
}

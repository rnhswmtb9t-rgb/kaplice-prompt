// Nový vzhled: povrchy a měkké světlo vypečené v Blenderu (nastroje/blender). Náměstí má světlo jemnější (svetlo.webp), zbytek města hrubší (svetlo-mesto.webp).
import * as THREE from 'three';
import povrchyUrl from '../data/vzhled/povrchy.webp?url';
import svetloUrl from '../data/vzhled/svetlo.webp?url';
import mestoUrl from '../data/vzhled/svetlo-mesto.webp?url';
import type { Mapa } from './mapa';
import { PLOCHA } from './stromy';
import { spolecne } from './svetlo';

const PX = 512, VRSTEV = 8, PUL = 190;       // PUL = polovina strany čtverce s vypečeným světlem

async function sede(url: string) {
  const o = await fetch(url); if (!o.ok) throw new Error(`${url} se nestáhl`);
  const b = await createImageBitmap(await o.blob(), { colorSpaceConversion: 'none' }), p = document.createElement('canvas'); p.width = b.width; p.height = b.height;
  const k = p.getContext('2d', { willReadFrequently: true })!; k.drawImage(b, 0, 0); b.close(); return { w: p.width, h: p.height, kus: (y: number, v: number) => k.getImageData(0, y, p.width, v).data };
}
const pauza = () => new Promise<void>((r) => setTimeout(r));

export class Vzhled {
  hotovo = false; private chci = 1; private ted = 0; private byl = false;
  // Stahuje se až po spuštění hry, aby se na nic nečekalo. Když se to nepovede, zůstane původní vzhled.
  async nacti(mapa: Mapa, anizotropie: number) {
    const [P, S, D] = await Promise.all([sede(povrchyUrl), sede(svetloUrl), sede(mestoUrl)]), d = new Uint8Array(PX * PX * 4 * VRSTEV);
    for (let v = 0; v < VRSTEV; v++) {
      const q = P.kus(v * PX, PX); for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) { const k = ((v * PX + y) * PX + x) * 4, o = y * P.w + x; d[k] = q[o * 4]; d[k + 1] = q[(o + PX) * 4]; d[k + 2] = q[(o + 2 * PX) * 4]; d[k + 3] = 255; }
      await pauza();
    }
    const t = new THREE.DataArrayTexture(d, PX, PX, VRSTEV); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = anizotropie; t.needsUpdate = true;
    // Světlo ve třech výškách a k tomu výška země, aby grafická karta poznala, jak vysoko nad zemí právě kreslí.
    const n = S.w, s = new Uint8Array(n * n * 4), dily = [0, 1, 2].map((i) => S.kus(i * n, n)); let nej = 1e9, nejv = -1e9; const zem = new Float32Array(96 * 96);
    for (let j = 0; j < 96; j++) for (let i = 0; i < 96; i++) { const h = zem[j * 96 + i] = mapa.vyska((i / 95 * 2 - 1) * PUL, (j / 95 * 2 - 1) * PUL); nej = Math.min(nej, h); nejv = Math.max(nejv, h); }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const u = i / (n - 1) * 94.99, w = j / (n - 1) * 94.99, a = Math.floor(u), b = Math.floor(w), k = b * 96 + a, x = u - a, z = w - b, h = (zem[k] * (1 - x) + zem[k + 1] * x) * (1 - z) + (zem[k + 96] * (1 - x) + zem[k + 97] * x) * z, m = (j * n + i) * 4;
      s[m] = dily[0][m]; s[m + 1] = dily[1][m]; s[m + 2] = dily[2][m]; s[m + 3] = Math.round((h - nej) / (nejv - nej) * 255);
    }
    const l = new THREE.DataTexture(s, n, n, THREE.RGBAFormat); l.magFilter = THREE.LinearFilter; l.minFilter = THREE.LinearMipmapLinearFilter; l.generateMipmaps = true; l.needsUpdate = true;
    // Celé město: dvě výšky (u země a u oken)
    const N = D.w, q = new Uint8Array(N * N * 2); for (let y = 0; y < N; y += 256) { for (const k of [0, 1]) { const r = D.kus(k * N + y, 256); for (let i = 0; i < N * 256; i++) q[(y * N + i) * 2 + k] = r[i * 4]; } await pauza(); }
    const m = new THREE.DataTexture(q, N, N, THREE.RGFormat); m.magFilter = THREE.LinearFilter; m.minFilter = THREE.LinearMipmapLinearFilter; m.generateMipmaps = true; m.needsUpdate = true; spolecne.uSvetloD.value = m; spolecne.uSvetloDM.value.set(PLOCHA.x, PLOCHA.z, 1 / PLOCHA.w, 1 / PLOCHA.h);
    spolecne.uPovrchy.value = t; spolecne.uSvetlo.value = l; spolecne.uSvetloM.value.set(PUL, 0.5 / PUL, nej, nejv - nej);
  }
  // 1 = nový vzhled, 0 = původní. Přepne se plynule.
  nastav(n: number, hned = false) { this.chci = n; if (hned) this.ted = n; }
  get zapnuto() { return this.chci > 0.5; }
  // Jak moc je nový vzhled zapnutý (0 až 1)
  get sila() { return this.ted; }
  // Vrátí true, když se právě přepnul starý a nový vzhled.
  obnov(dt: number) { const cil = this.hotovo ? this.chci : 0; this.ted += Math.max(-dt * 1.5, Math.min(dt * 1.5, cil - this.ted)); spolecne.uNovy.value = spolecne.uNovyVsude.value = this.ted; const je = this.ted > 0.5, zmena = je !== this.byl; this.byl = je; return zmena; }
}

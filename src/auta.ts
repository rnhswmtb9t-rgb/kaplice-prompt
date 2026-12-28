// Auta z Blenderu (nastroje/blender/auta.py): vymyšlené typy bez značek. Zaparkovaná se kreslí najednou, blízko podrobná, dál zjednodušená.
import * as THREE from 'three';
import { pohled, vidi } from './vidi';
import type { Modely } from './modely';
import { hladka, slep } from './tvary';

export type TypAuta = 'hatch' | 'kombi' | 'suv' | 'sedan' | 'dodavka';
const TYPY: TypAuta[] = ['hatch', 'kombi', 'suv', 'sedan', 'dodavka'];
export const MIRY: Record<TypAuta, { r: number; z: [number, number]; x: number }> = { hatch: { r: 0.32, z: [-1.22, 1.22], x: 0.73 }, kombi: { r: 0.33, z: [-1.32, 1.3], x: 0.75 }, suv: { r: 0.37, z: [-1.26, 1.26], x: 0.79 }, sedan: { r: 0.33, z: [-1.32, 1.3], x: 0.75 }, dodavka: { r: 0.34, z: [-1.62, 1.55], x: 0.86 } };
let M: Modely = {};
export const nastavAuta = (m: Modely) => { M = m; };

// Karoserie v dané barvě laku (lak mají body se čtvrtým číslem 0,9 a světlou barvou)
export function tvarAuta(typ: TypAuta, lak: string, lehke = false) {
  const g = M[lehke ? `${typ}-m` : typ].clone(), c = g.getAttribute('color') as THREE.BufferAttribute, a = (c.array as Uint8Array).slice(), h = parseInt(lak.slice(1), 16), L = [h >> 16, (h >> 8) & 255, h & 255];
  for (let i = 0; i < a.length; i += 4) if (jeLak(a, i)) for (let k = 0; k < 3; k++) a[i + k] = a[i + k] * L[k] / 255;
  g.setAttribute('color', new THREE.BufferAttribute(a, 4, true)); g.deleteAttribute('uv'); return g;
}
const jeLak = (a: Uint8Array, i: number) => a[i + 3] > 220 && a[i + 3] < 240 && a[i] === a[i + 1] && a[i] === a[i + 2] && a[i] > 140 && a[i] !== 184;
export const tvarKola = (levy: boolean, meritko = 1) => { const g = M['kolo-auta'].clone(); g.deleteAttribute('uv'); if (levy) g.rotateY(Math.PI); return meritko === 1 ? g : g.scale(1, meritko, meritko); };
// Celé auto v jednom kusu (třeba do dílny)
export function celeAuto(typ: TypAuta, lak: string) { const q = MIRY[typ]; return slep(tvarAuta(typ, lak), ...[-1, 1].flatMap((s) => q.z.map((z) => tvarKola(s < 0, q.r / 0.33).translate(s * q.x, q.r, z)))); }

// Rozmazaný stín pod podvozkem, stejný pro zaparkovaná auta i pro hráčovo
export function stinPodvozku(): [THREE.BufferGeometry, THREE.Material] {
  const k = document.createElement('canvas'); k.width = k.height = 64; const c = k.getContext('2d')!, o = c.createImageData(64, 64), h = (d: number) => { const t = Math.max(0, Math.min(1, d)); return t * t * (3 - 2 * t); };
  for (let i = 0; i < 4096; i++) { const x = Math.abs((i % 64) - 31.5) / 32, y = Math.abs(Math.floor(i / 64) - 31.5) / 32, v = 255 * h((0.98 - x) / 0.5) * h((0.98 - y) / 0.3); o.data.set([v, v, v, 255], i * 4); } c.putImageData(o, 0, 0);
  return [new THREE.PlaneGeometry(2.5, 5.1).rotateX(-Math.PI / 2).translate(0, 0.02, 0), new THREE.MeshBasicMaterial({ color: '#000', alphaMap: new THREE.CanvasTexture(k), transparent: true, opacity: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })];
}
interface Stoji { x: number; y: number; z: number; q: THREE.Quaternion; lak: THREE.Color; typ: number }
export class Auta {
  readonly skupina = new THREE.Group(); private vse: Stoji[] = []; private site: { typ: number; lod: number; m: THREE.InstancedMesh }[] = []; private minule = new THREE.Vector3(1e9);
  private zmena = -1; private stiny: THREE.InstancedMesh | null = null;
  // typ se vybere podle místa, takže tam stojí pořád stejné auto
  pridej(mapa: { vyska(x: number, z: number): number }, x: number, y: number, z: number, u: number, lak: string, typ?: TypAuta) {
    // Auto se opře o zem všemi koly, i když stojí v kopci
    const s = Math.sin(u), c = Math.cos(u), sklon = Math.atan2(mapa.vyska(x - s * 1.25, z - c * 1.25) - mapa.vyska(x + s * 1.25, z + c * 1.25), 2.5), naklon = Math.atan2(mapa.vyska(x + c * 0.7, z - s * 0.7) - mapa.vyska(x - c * 0.7, z + s * 0.7), 1.4), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(sklon, u, naklon, 'YXZ'));
    const n = Math.abs(Math.sin(x * 12.99 + z * 78.23) * 43758.5) % 1; this.vse.push({ x, y, z, q, lak: new THREE.Color().setStyle(lak, THREE.LinearSRGBColorSpace), typ: typ ? TYPY.indexOf(typ) : n < 0.36 ? 0 : n < 0.62 ? 1 : n < 0.82 ? 3 : 2 }); }
  private postav() {
    const material = new THREE.MeshLambertMaterial({ vertexColors: true }); material.userData.auto = true; material.onBeforeCompile = (s, r) => { hladka.onBeforeCompile.call(hladka, s, r); s.vertexShader = 'attribute vec3 lak;\n' + s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\nif (color.a > 0.86 && color.a < 0.95 && abs(color.r - color.g) < 0.002 && abs(color.r - color.b) < 0.002 && color.r > 0.55 && abs(color.r - 0.7216) > 0.002) vColor.rgb *= lak;'); }; material.customProgramCacheKey = () => 'auto';
    TYPY.forEach((t, typ) => { const n = this.vse.filter((a) => a.typ === typ).length; if (!n) return; for (const lod of [0, 1, 2]) {
      const kolo = MIRY[t], g = (lod ? M[`${t}${lod > 1 ? '-d' : '-m'}`].clone() : slep(M[t].clone().deleteAttribute('uv'), ...[-1, 1].flatMap((s) => kolo.z.map((z) => tvarKola(s < 0, kolo.r / 0.33).translate(s * kolo.x, kolo.r, z))))), m = new THREE.InstancedMesh(g, material, n);
      g.setAttribute('lak', new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3)); m.castShadow = lod < 2; m.receiveShadow = true; m.frustumCulled = false; m.count = 0; this.site.push({ typ, lod, m }); this.skupina.add(m); } });
    this.stiny = new THREE.InstancedMesh(...stinPodvozku(), this.vse.length); this.stiny.frustumCulled = false; this.stiny.renderOrder = 2; this.skupina.add(this.stiny);
  }
  obnov(oko: THREE.Vector3) {
    if (!this.site.length) this.postav(); if (pohled.zmena === this.zmena && oko.distanceToSquared(this.minule) < 16) return; this.minule.copy(oko); this.zmena = pohled.zmena; const o = new THREE.Object3D();
    for (const { typ, lod, m } of this.site) {
      const L = m.geometry.getAttribute('lak') as THREE.InstancedBufferAttribute; let n = 0;
      for (const a of this.vse) { if (a.typ !== typ || !vidi(a.x, a.z, 18)) continue; const d = Math.hypot(a.x - oko.x, a.z - oko.z, a.y - oko.y); if (d > 190 || (d < 16 ? 0 : d < 48 ? 1 : 2) !== lod) continue; o.position.set(a.x, a.y, a.z); o.quaternion.copy(a.q); o.updateMatrix(); m.setMatrixAt(n, o.matrix); L.setXYZ(n++, a.lak.r, a.lak.g, a.lak.b); }
      m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = L.needsUpdate = true;
    }
    let n = 0; const B = this.stiny!; for (const a of this.vse) if (vidi(a.x, a.z) && Math.hypot(a.x - oko.x, a.z - oko.z) < 120) { o.position.set(a.x, a.y, a.z); o.quaternion.copy(a.q); o.updateMatrix(); B.setMatrixAt(n++, o.matrix); } B.count = n; B.visible = n > 0; B.instanceMatrix.needsUpdate = true;
  }
}
export const parkoviste = new Auta();

// Hřbitov u Nových domovů: klidné místo jen pro pěší. Hroby jsou obecné, bez jmen. Kde co stojí, je v data/hrbitov.json.
import * as THREE from 'three';
import H from '../data/hrbitov.json';
import type { Fyzika } from './fyzika';
import type { Mapa } from './mapa';
import { pevny } from './tvary';

// Je tohle místo na hřbitově? Vozidla tam nesmějí.
const O = H.obrys, X0 = Math.min(...O.map((p) => p[0])), X1 = Math.max(...O.map((p) => p[0])), Y0 = Math.min(...O.map((p) => p[1])), Y1 = Math.max(...O.map((p) => p[1]));
export function naHrbitove(x: number, z: number) {
  const y = -z; if (x < X0 || x > X1 || y < Y0 || y > Y1) return false;
  let uvnitr = false; for (let i = 0, j = O.length - 1; i < O.length; j = i++) { const [ax, ay] = O[i], [bx, by] = O[j]; if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) uvnitr = !uvnitr; }
  return uvnitr;
}

const ROZTEC = 1.7, DOHLED = 95;
const DESKY = ['#8f8f8c', '#6f7073', '#a8a399', '#4e5054', '#b7afa1', '#7f7168', '#9b9c9a'], POMNIKY = ['#7c7d7e', '#55575b', '#98938a', '#3c3e42', '#a69e90', '#6d6059'], KVETY = ['#d9d3c2', '#c9566a', '#e0b640', '#7f9a55', '#b98bb8'];
const nah = (n: number) => { const s = Math.sin(n * 12.9898 + 1.3) * 43758.5453; return s - Math.floor(s); };

export class Hrbitov {
  readonly skupina = new THREE.Group(); private kusy: { m: THREE.Mesh; x: number; z: number }[] = [];

  constructor(mapa: Mapa, fyzika: Fyzika) {
    const ux = Math.cos(H.smerRad), uy = Math.sin(H.smerRad), vx = uy, vy = -ux;      // u = podél řady, v = napříč
    const dily = new Map<string, { p: number[]; c: number[] }>(); let n = 0;
    (H.rady as number[][]).forEach(([x, y, delka, celem], r) => {
      const klic = `${Math.floor(x / 32)},${Math.floor(y / 32)}`; let d = dily.get(klic); if (!d) dily.set(klic, d = { p: [], c: [] });
      const { p, c } = d;
      // Kvádr bez dna: s = podél řady, t = napříč (od středu dvojice ven)
      const kvadr = (s0: number, s1: number, t0: number, t1: number, z0: number, z1: number, hex: string, sviti = false, bezZad = false) => {
        const b = (s: number, t: number, z: number) => [x + ux * s + vx * t * celem, z, -(y + uy * s + vy * t * celem)], h = parseInt(hex.slice(1), 16), R = [[s0, t0], [s1, t0], [s1, t1], [s0, t1]]; if (celem > 0) R.reverse();
        const ctyr = (a: number[], q: number[], e: number[], g: number[]) => { p.push(...a, ...q, ...e, ...a, ...e, ...g); for (let i = 0; i < 6; i++) c.push(h >> 16, (h >> 8) & 255, h & 255, sviti ? 0 : 255); };
        R.forEach(([s, t], i) => { const [s2, t2] = R[(i + 1) % 4]; if (bezZad && t === t0 && t2 === t0) return; ctyr(b(s, t, z0), b(s2, t2, z0), b(s2, t2, z1), b(s, t, z1)); });
        ctyr(b(...R[0] as [number, number], z1), b(...R[1] as [number, number], z1), b(...R[2] as [number, number], z1), b(...R[3] as [number, number], z1));
      };
      const pocet = Math.floor(delka / ROZTEC), kraj = (delka - pocet * ROZTEC) / 2 - delka / 2;
      for (let i = 0; i < pocet; i++) {
        const k = n++; if (nah(k) < 0.09) continue;      // tu a tam je volné místo s trávou
        const s = kraj + (i + 0.5) * ROZTEC, z = mapa.vyska(x + ux * s, -(y + uy * s)), w = nah(k + 0.3) < 0.14 ? 0.74 : 0.5, hex = DESKY[Math.floor(nah(k + 0.5) * 7)], v = 0.7 + nah(k + 0.7) * 0.45;
        kvadr(s - w, s + w, -0.82, 0.92, z - 0.35, z + 0.2 + nah(k + 0.2) * 0.1, hex, false, true);
        if (nah(k + 0.9) < 0.1) { kvadr(s - 0.05, s + 0.05, -0.78, -0.68, z, z + 1.35, '#3a3c3f'); kvadr(s - 0.32, s + 0.32, -0.77, -0.69, z + 0.92, z + 1.02, '#3a3c3f'); }      // kovaný křížek
        else kvadr(s - w * 0.82, s + w * 0.82, -0.8, -0.62, z, z + 0.3 + v, POMNIKY[Math.floor(nah(k + 0.6) * 6)]);
        if (nah(k + 0.4) < 0.5) kvadr(s - 0.2, s + 0.14, -0.4, -0.12, z + 0.2, z + 0.44, KVETY[Math.floor(nah(k + 0.8) * 5)], false, true);
        if (nah(k + 0.1) < 0.2) kvadr(s + 0.22, s + 0.33, -0.3, -0.19, z + 0.2, z + 0.45, '#d8573a', true);      // svíčka, v noci svítí
      }
      // Přes hroby se nechodí: každý kus řady je jedna pevná překážka, kamera přes ni vidí.
      const kusu = Math.ceil(delka / 7);
      for (let i = 0; i < kusu; i++) { const s = -delka / 2 + delka * (i + 0.5) / kusu, px = x + ux * s, py = y + uy * s, z = mapa.vyska(px, -py); fyzika.zaparkuj(`hroby-${r}-${i}`, { x: px, y: z - 0.6, z: -py, uhel: H.smerRad, sirka: delka / kusu, vyska: 1.9, delka: 1.84 }); }
    });
    for (const { p, c } of dily.values()) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(c), 4, true)); g.computeBoundingSphere();
      const m = pevny(g), s = g.boundingSphere!.center; m.castShadow = false; this.skupina.add(m); this.kusy.push({ m, x: s.x, z: s.z });
    }
  }
  obnov(oko: THREE.Vector3) { for (const k of this.kusy) k.m.visible = Math.hypot(oko.x - k.x, oko.z - k.z) < DOHLED; }
}

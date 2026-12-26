// Koza Amálka: model ze čtyř dílů, chůze, přežvykování a leknutí. Používá ji mise Koza na náměstí a zahrádka u hospody.
import * as THREE from 'three';
import { barva, dil, kvadr, slep, tyc } from './tvary';

const S = '#f1ece1', T = '#cfc6b6', C = '#26292c', R = '#6d5a48', CERV = '#c8402f';
const telo = () => slep(kvadr(0.4, 0.42, 0.9, 0, 0.72, 0, S), kvadr(0.34, 0.12, 0.8, 0, 0.5, 0, T), barva(new THREE.BoxGeometry(0.1, 0.2, 0.08).rotateX(-0.6).translate(0, 0.98, 0.46), S), kvadr(0.2, 0.3, 0.02, 0.105, 0.74, 0.2, '#b99b78'), kvadr(0.02, 0.24, 0.3, 0.205, 0.74, 0.12, '#b99b78'));
const hlava = () => slep(barva(new THREE.BoxGeometry(0.21, 0.52, 0.25).rotateX(-0.45).translate(0, 0.16, -0.04), S), kvadr(0.23, 0.25, 0.46, 0, 0.42, -0.24, S), kvadr(0.19, 0.1, 0.1, 0, 0.36, -0.48, '#e3b9a8'), kvadr(0.11, 0.22, 0.05, 0, 0.2, -0.38, T), barva(new THREE.TorusGeometry(0.15, 0.035, 5, 9).rotateX(Math.PI / 2 - 0.45).translate(0, 0.14, -0.03), CERV), barva(new THREE.CylinderGeometry(0.03, 0.06, 0.1, 6).translate(0, 0.02, -0.19), '#e0b13f'),
  ...[-1, 1].flatMap((s) => [barva(new THREE.BoxGeometry(0.22, 0.05, 0.1).rotateZ(s * -0.35).translate(s * 0.2, 0.44, -0.08), T), kvadr(0.03, 0.07, 0.07, s * 0.115, 0.47, -0.3, C), tyc([s * 0.07, 0.52, -0.1], [s * 0.12, 0.8, 0.06], 0.036, R), tyc([s * 0.12, 0.8, 0.06], [s * 0.17, 0.82, 0.26], 0.025, R)]));
const nohy = (s: number) => slep(...[[-0.13, -0.32 * s], [0.13, 0.32 * s]].flatMap(([x, z]) => [kvadr(0.1, 0.5, 0.1, x, -0.25, z, T), kvadr(0.11, 0.07, 0.12, x, -0.5, z, C)]));

export class Koza {
  readonly skupina = new THREE.Group(); private hlava = dil(hlava()); private pary = [dil(nohy(1)), dil(nohy(-1))]; private faze = 0; private sklon = 0; zere = false; sedi = false; private lek = 0;
  constructor() { this.hlava.position.set(0, 0.8, -0.38); for (const p of this.pary) p.position.y = 0.53; this.skupina.add(dil(telo()), this.hlava, ...this.pary); }
  lekni() { this.lek = 0.45; }
  // rychlost v m/s: podle ní kmitají nohy a poskakuje tělo
  obnov(dt: number, kde: { x: number; y: number; z: number }, uhel: number, rychlost: number) {
    this.faze += dt * (rychlost > 0.1 ? 5 + rychlost * 1.6 : 0); const h = Math.min(1, rychlost / 2), t = performance.now() / 1000, k = Math.sin(this.faze) * h * 0.55; this.pary[0].rotation.x = k; this.pary[1].rotation.x = -k; this.lek = Math.max(0, this.lek - dt);
    this.sklon += ((this.zere ? 1 : 0) - this.sklon) * Math.min(1, dt * 7); this.hlava.rotation.set(-1.15 * this.sklon + (this.zere ? Math.sin(t * 13) * 0.09 : Math.sin(this.faze) * 0.09 * h), Math.sin(t * 0.7) * 0.25 * (1 - h) * (1 - this.sklon), 0);
    this.skupina.position.set(kde.x, kde.y + Math.abs(Math.sin(this.faze)) * 0.09 * h + Math.sin(this.lek / 0.45 * Math.PI) * 0.6 - (this.sedi ? 0.16 : 0), kde.z); this.skupina.rotation.set(this.sedi ? 0.32 : 0, uhel, 0, 'YXZ');
  }
  odeber() { this.skupina.removeFromParent(); this.skupina.traverse((m) => { if (m instanceof THREE.Mesh) m.geometry.dispose(); }); }
}

// Hlávka zelí: pár tupých listů kolem koule
export const hlavka = (r: number, x: number, y: number, z: number, i = 0) => slep(barva(new THREE.IcosahedronGeometry(r, 1).scale(1, 0.85, 1).translate(x, y + r * 0.8, z), i % 3 ? '#a9d16c' : '#bcdc84'), ...[0, 1, 2, 3].map((k) => barva(new THREE.IcosahedronGeometry(r * 0.78, 0).scale(1, 0.55, 0.32).rotateX(-0.6).translate(0, r * 0.45, r * 0.95).rotateY(k * Math.PI / 2 + i).translate(x, y, z), k % 2 ? '#6fa544' : '#83b653')));

// Záhada na Blančáku: blikání, které je v noci vidět z města, a talíř, který tam stojí během mise.
import * as THREE from 'three';
import type { Mapa } from './mapa';
import { barva, dil, kvadr, slep, tyc } from './tvary';

// Tři krátké, tři dlouhé, tři krátké a pauza. Jedna číslice je pětina vteřiny.
const SOS = '1010100011101110111000101010000000000000';
export const bliknuti = (t: number) => SOS[Math.floor(t * 5) % SOS.length] === '1';
const zar = (r: number, hex: string, sila: number) => new THREE.Mesh(new THREE.IcosahedronGeometry(r, 2), new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: sila, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
export function svetylko() { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 1), new THREE.MeshBasicMaterial({ color: '#eafff4', fog: false })), zar(0.42, '#7dffc8', 0.5), zar(0.95, '#46d8a4', 0.2)); return g; }

export class Majak {
  readonly skupina = zar(1, '#8dffd2', 0.85); private t = 0;
  constructor(private mapa: Mapa) { this.skupina.position.set(645, this.mapa.vyska(645, -305) + 17, -305); this.skupina.visible = false; this.skupina.frustumCulled = false; }
  // Bliká každou noc. Během mise hraje hlavní roli světýlko mezi stromy.
  obnov(dt: number, hodina: number, vMisi: boolean) { this.t += dt; this.skupina.visible = !vMisi && (hodina > 20.6 || hodina < 4.8) && bliknuti(this.t); this.skupina.scale.setScalar(2.4); }
}

export class Talir {
  readonly skupina = new THREE.Group(); private svetla: THREE.Mesh[]; private kuzel: THREE.Mesh; private nohy: THREE.Mesh; sviti = false; paprsek = 0; private t = 0;
  constructor() {
    const disk = (r0: number, r1: number, v: number, y: number, hex: string) => barva(new THREE.CylinderGeometry(r0, r1, v, 16).translate(0, y, 0), hex), KOV = '#b9c2c9', TM = '#7d8890';
    const telo = dil(slep(disk(1.5, 3.1, 0.5, 1.75, KOV), disk(3.1, 3.1, 0.14, 1.44, '#e3e7ea'), disk(3.05, 1.7, 0.5, 1.12, TM), disk(1.7, 0.9, 0.2, 0.8, '#5c666e'), barva(new THREE.SphereGeometry(1.2, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.9, 1).translate(0, 1.98, 0), '#a8e3e8'), kvadr(0.5, 0.06, 0.34, 1.2, 1.99, -1.15, '#c8402f'), ...[0, 1, 2].map((i) => kvadr(0.16, 0.34, 0.03, -0.5 + i * 0.22, 1.42, -3.12, i % 2 ? '#e0b13f' : '#f1ead8'))));
    this.nohy = dil(slep(...[0.5, 2.6, 4.7].flatMap((a) => [tyc([Math.cos(a) * 1.3, 0.95, Math.sin(a) * 1.3], [Math.cos(a) * 2.1, 0.06, Math.sin(a) * 2.1], 0.07, TM), barva(new THREE.CylinderGeometry(0.24, 0.3, 0.1, 8).translate(Math.cos(a) * 2.1, 0.05, Math.sin(a) * 2.1), TM)])));
    this.svetla = [0, 1, 2].map((j) => new THREE.Mesh(slep(...[0, 1, 2, 3].map((i) => { const a = (i * 3 + j) / 12 * Math.PI * 2; return barva(new THREE.IcosahedronGeometry(0.15, 0).translate(Math.cos(a) * 2.95, 1.32, Math.sin(a) * 2.95), '#ffffff'); })), new THREE.MeshBasicMaterial({ color: '#33403c', fog: false })));
    this.kuzel = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 3.4, 1, 16, 1, true).translate(0, -0.5, 0), new THREE.MeshBasicMaterial({ color: '#8dffd2', transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false, fog: false })); this.kuzel.position.y = 0.8; this.kuzel.visible = false;
    this.skupina.add(telo, this.nohy, this.kuzel, ...this.svetla);
  }
  // vyska = kolik metrů je nad zemí
  obnov(dt: number, vyska: number) {
    this.t += dt; this.svetla.forEach((m, j) => (m.material as THREE.MeshBasicMaterial).color.set(this.sviti ? (Math.floor(this.t * 7) % 3 === j ? '#fff6b0' : ['#ff7a5c', '#6cf0c0', '#7ab8ff'][j]) : '#33403c')); this.nohy.scale.y = Math.max(0.05, 1 - vyska * 0.4); this.nohy.visible = vyska < 2.4;
    this.kuzel.visible = this.sviti && vyska > 0.6 && vyska < 40; this.kuzel.scale.set(1, vyska + 0.8, 1); if (this.sviti) this.skupina.rotation.y += dt * Math.min(3.2, 0.4 + vyska * 0.25);
  }
  odeber() { this.skupina.removeFromParent(); this.skupina.traverse((m) => { if (m instanceof THREE.Mesh) m.geometry.dispose(); }); }
}

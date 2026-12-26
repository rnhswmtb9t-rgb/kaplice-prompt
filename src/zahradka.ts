// Zahrádka plná zelí za hospodou U ŽÍZNIVÉ KOZY. Po splněné misi v ní bydlí Amálka.
import * as THREE from 'three';
import data from '../data/mise.json';
import type { Fyzika } from './fyzika';
import { hlavka, Koza } from './koza';
import type { Mapa } from './mapa';
import { cedulka } from './pokoj';
import { barva, dil, kvadr, slep } from './tvary';

const Z = data.zahradka, W = 6.4, D = 4.2, PLOT = '#a97b4f';
export class Zahradka {
  readonly skupina = new THREE.Group(); private koza = new Koza(); private uhel = 0; private kde = new THREE.Vector3(); bydli = false; private kam = { x: 0, z: 0.4 }; private cas = 0; private kousek = 0;
  constructor(private mapa: Mapa, fyzika: Fyzika) {
    const g = this.skupina, k: THREE.BufferGeometry[] = [], pevne: THREE.BufferGeometry[] = [], vyska = (x: number, z: number) => { const p = this.svet(x, z); return mapa.vyska(p.x, p.z) - mapa.vyska(Z.x, Z.z); }; g.position.set(Z.x, mapa.vyska(Z.x, Z.z), Z.z); g.rotation.y = Z.u;
    // plot: vpředu uprostřed je branka dokořán
    const usek = (x0: number, z0: number, x1: number, z1: number) => { const d = Math.hypot(x1 - x0, z1 - z0), n = Math.round(d / 0.32), u = Math.atan2(-(z1 - z0), x1 - x0); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n, y = vyska(x, z); k.push(barva(new THREE.BoxGeometry(0.11, i % 5 ? 0.85 : 1.05, 0.05).rotateY(u).translate(x, y + (i % 5 ? 0.4 : 0.5), z), i % 2 ? PLOT : '#b98b5c')); } for (const v of [0.28, 0.66]) k.push(barva(new THREE.BoxGeometry(d, 0.07, 0.04).rotateZ(Math.atan2(vyska(x1, z1) - vyska(x0, z0), d)).rotateY(u).translate((x0 + x1) / 2, (vyska(x0, z0) + vyska(x1, z1)) / 2 + v, (z0 + z1) / 2), '#8a5a38')); pevne.push(new THREE.BoxGeometry(d, 2.6, 0.12).rotateY(u).translate((x0 + x1) / 2, vyska((x0 + x1) / 2, (z0 + z1) / 2), (z0 + z1) / 2)); };
    usek(-W / 2, -D / 2, W / 2, -D / 2); usek(-W / 2, -D / 2, -W / 2, D / 2); usek(W / 2, -D / 2, W / 2, D / 2); usek(-W / 2, D / 2, -0.75, D / 2); usek(0.75, D / 2, W / 2, D / 2); usek(0.8, D / 2 + 0.1, 1.5, D / 2 + 1.15);
    // záhony a v nich zelí
    let i = 0; for (const [x0, x1] of [[-2.95, -0.95], [0.95, 2.95]]) for (const z of [-1.45, -0.25, 0.95]) { const x = (x0 + x1) / 2; k.push(kvadr(x1 - x0, 0.3, 0.72, x, vyska(x, z) - 0.02, z, '#6a4a34')); for (let j = 0; j < 4; j++) k.push(hlavka(0.2 + (i * 7 % 5) * 0.012, x0 + 0.28 + j * 0.49, vyska(x, z) + 0.1, z + (j % 2 ? 0.08 : -0.08), i++)); }
    k.push(kvadr(0.95, 0.3, 0.5, 0, vyska(0, -1.6) + 0.15, -1.6, '#8d9396'), kvadr(0.82, 0.03, 0.38, 0, vyska(0, -1.6) + 0.29, -1.6, '#7fc1dd'), kvadr(0.09, 1.7, 0.09, -1.15, vyska(-1.15, D / 2) + 0.85, D / 2 + 0.05, '#8a5a38')); pevne.push(new THREE.BoxGeometry(0.95, 0.9, 0.5).translate(0, 0, -1.6));
    g.add(dil(slep(...k))); const c = cedulka(Z.cedule, 1.9, 0.62, '#efe3c8', '#7a2c1e'); c.position.set(-1.15, vyska(-1.15, D / 2) + 1.5, D / 2 + 0.12); g.add(c, this.koza.skupina); g.updateMatrixWorld(true);
    const f = slep(...pevne.map((q) => barva(q, '#ffffff'))).applyMatrix4(g.matrixWorld), p = f.getAttribute('position').array as Float32Array; fyzika.pridejTvar(p, Uint32Array.from({ length: p.length / 3 }, (_, n) => n)); this.koza.skupina.visible = false; this.kde.set(0, vyska(0, 0.4), 0.4);
  }
  // Z místa v zahrádce na místo ve světě
  svet(x: number, z: number) { const c = Math.cos(Z.u), s = Math.sin(Z.u); return { x: Z.x + x * c + z * s, z: Z.z - x * s + z * c }; }
  // Doma se Amálka courá prostřední uličkou a pojídá hlávky, které mezitím zase dorostou.
  obnov(dt: number, hrac: { x: number; z: number }) {
    const d = Math.hypot(hrac.x - Z.x, hrac.z - Z.z); this.skupina.visible = d < 150; this.koza.skupina.visible = this.bydli && d < 90; if (!this.koza.skupina.visible) return;
    const dx = this.kam.x - this.kde.x, dz = this.kam.z - this.kde.z, v = Math.hypot(dx, dz), jde = v > 0.12; this.cas -= dt; if (!jde && this.cas < 0) { this.cas = 4 + Math.random() * 5; this.kousek++; this.kam = { x: (this.kousek % 2 ? 1 : -1) * 0.32, z: -0.8 + Math.random() * 2 }; }
    const cil = jde ? Math.atan2(-dx, -dz) : this.kde.x > 0 ? -Math.PI / 2 : Math.PI / 2, r = cil - this.uhel; this.uhel += Math.atan2(Math.sin(r), Math.cos(r)) * Math.min(1, dt * 4); if (jde) { this.kde.x += dx / v * Math.min(v, dt * 0.7); this.kde.z += dz / v * Math.min(v, dt * 0.7); const p = this.svet(this.kde.x, this.kde.z); this.kde.y = this.mapa.vyska(p.x, p.z) - this.skupina.position.y; }
    this.koza.zere = !jde; this.koza.obnov(dt, this.kde, this.uhel, jde ? 0.7 : 0);
  }
}

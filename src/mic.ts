// Basketbalový míč: letí obloukem, odráží se od podlahy, stěn, desky i obroučky a pozná, že propadl košem.
import * as THREE from 'three';
export const R_MIC = 0.13, OBRUC = 0.24, KOS_V = 3.05;
export interface Kos { x: number; z: number; ven: 1 | -1 }      // střed obroučky; ven = kterým směrem (po x) je za ní deska
const G = 9.8, V = new THREE.Vector3();

export class Mic {
  readonly p = new THREE.Vector3(); readonly v = new THREE.Vector3(); leti = false; private minulaY = 0;
  constructor(private s: number, private h: number, private kose: Kos[], private odraz: (sila: number) => void) {}
  hod(od: THREE.Vector3, kam: Kos, chyba: number, bok: number) {
    // Rychlost se spočítá tak, aby míč při úhlu kolem 55° dopadl přesně do koše. Chyba ho pošle kratší nebo delší.
    const dx = kam.x - od.x, dz = kam.z - od.z, d = Math.hypot(dx, dz), dv = KOS_V - od.y, u = 0.96 + Math.min(0.32, Math.max(0, 5 - d) * 0.09), d2 = d + chyba, v = Math.sqrt(Math.max(4, G * d2 * d2 / (2 * Math.cos(u) ** 2 * Math.max(0.15, d2 * Math.tan(u) - dv)))), a = Math.atan2(dx, dz) + bok;
    this.p.copy(od); this.v.set(Math.sin(a) * v * Math.cos(u), v * Math.sin(u), Math.cos(a) * v * Math.cos(u)); this.leti = true; this.minulaY = od.y;
  }
  // Vrací koš, kterým míč právě propadl.
  krok(dt: number): Kos | null {
    if (!this.leti) return null; let dal: Kos | null = null; const n = Math.max(1, Math.ceil(this.v.length() * dt / 0.08)), t = dt / n;
    for (let i = 0; i < n; i++) {
      this.v.y -= G * t; this.p.addScaledVector(this.v, t); const { p, v } = this;
      for (const k of this.kose) {
        const dx = p.x - k.x, dz = p.z - k.z, r = Math.hypot(dx, dz);
        if (r < OBRUC - 0.03 && this.minulaY > KOS_V && p.y <= KOS_V && v.y < 0) { dal = k; v.x *= 0.25; v.z *= 0.25; v.y *= 0.55; }
        // obroučka = kroužek, míč se odrazí od jejího nejbližšího bodu
        if (r > 0.02) { V.set(p.x - (k.x + dx / r * OBRUC), p.y - KOS_V, p.z - (k.z + dz / r * OBRUC)); const e = V.length(); if (e < R_MIC && dal !== k) { V.divideScalar(e || 1); const b = v.dot(V); if (b < 0) { v.addScaledVector(V, -1.55 * b); this.odraz(Math.min(1, -b / 6)); } p.addScaledVector(V, R_MIC - e); } }
        const deska = k.x + k.ven * (OBRUC + 0.16); if (p.y > KOS_V - 0.1 && p.y < KOS_V + 1.05 && Math.abs(dz) < 0.92 && Math.abs(p.x - deska) < R_MIC + 0.03 && v.x * k.ven > 0) { p.x = deska - k.ven * (R_MIC + 0.03); v.x *= -0.62; this.odraz(0.7); }
      }
      this.minulaY = p.y; if (p.y < R_MIC) { p.y = R_MIC; if (v.y < -0.6) this.odraz(Math.min(1, -v.y / 7)); v.y = v.y < -0.6 ? -v.y * 0.74 : 0; v.x *= 0.93; v.z *= 0.93; }
      const mx = this.s / 2 - 0.2, mz0 = -this.h / 2 + 0.3, mz1 = this.h / 2 - 2.7; if (Math.abs(p.x) > mx) { p.x = Math.sign(p.x) * mx; v.x *= -0.6; } if (p.z < mz0) { p.z = mz0; v.z = Math.abs(v.z) * 0.6; } if (p.z > mz1) { p.z = mz1; v.z = -Math.abs(v.z) * 0.6; }
      if (p.y <= R_MIC + 0.01) { v.x -= v.x * t * 0.9; v.z -= v.z * t * 0.9; }
    } return dal;
  }
}

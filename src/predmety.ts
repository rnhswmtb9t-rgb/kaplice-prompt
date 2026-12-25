// Lavičky a popelnice: po nárazu odletí a za chvíli se vrátí na své místo.
import * as THREE from 'three';
import type { Mapa } from './mapa';
import type { Rozsev, Zdroj } from './rozsev';
import { dil } from './tvary';
import type { Vozidlo } from './vozidlo';

interface Vec { druh: 'lavicka' | 'popelnice'; i: number; zdroj: Zdroj; x: number; y: number; z: number; u: number; pryc: boolean }
interface Letici { sit: THREE.Mesh; vec: Vec | null; v: THREE.Vector3; toci: THREE.Vector3; cas: number }
const VRATI_SE = 12, NAJEDNOU = 5;

export class Predmety {
  readonly skupina = new THREE.Group(); readonly veci: Vec[] = []; private letici: Record<Vec['druh'], Letici[]>;

  constructor(private mapa: Mapa, private rozsev: Rozsev) {
    const pripravLetici = (druh: Vec['druh']) => Array.from({ length: NAJEDNOU }, () => { const sit = dil(rozsev.tvary[druh]); sit.visible = false; this.skupina.add(sit); return { sit, vec: null, v: new THREE.Vector3(), toci: new THREE.Vector3(), cas: 0 }; });
    this.letici = { lavicka: pripravLetici('lavicka'), popelnice: pripravLetici('popelnice') };
    for (const druh of ['lavicka', 'popelnice'] as const) { const zdroj = rozsev.predmety[druh]; zdroj.uhel.forEach((u, i) => this.veci.push({ druh, i, zdroj, x: zdroj.misto[i * 4], y: zdroj.misto[i * 4 + 1], z: zdroj.misto[i * 4 + 2], u, pryc: false })); }
  }
  private vrat(l: Letici) { if (!l.vec) return; l.vec.pryc = false; l.vec.zdroj.misto[l.vec.i * 4 + 3] = 1; l.vec = null; l.sit.visible = false; this.rozsev.prepocitej = true; }

  // Vrací, kolik předmětů vozidlo právě odpálilo.
  narazy(a: Vozidlo) {
    const rychlost = Math.abs(a.v); if (rychlost < 2) return 0;
    const s = Math.sin(a.uhel), c = Math.cos(a.uhel), delka = a.p.d + a.p.r + 0.35, sirka = a.p.r + 0.4; let kolik = 0;
    for (const p of this.veci) {
      const dx = p.x - a.poloha.x, dz = p.z - a.poloha.z;
      if (p.pryc || Math.abs(dx) > 4 || Math.abs(dz) > 4 || Math.abs(p.y - a.poloha.y) > 1.6) continue;
      const vpred = -dx * s - dz * c, bok = dx * c - dz * s; if (Math.abs(vpred) > delka || Math.abs(bok) > sirka + (p.druh === 'lavicka' ? 0.3 : 0)) continue;
      const fronta = this.letici[p.druh]; let l = fronta.find((q) => !q.vec); if (!l) { l = fronta.reduce((m, q) => (q.cas > m.cas ? q : m)); this.vrat(l); }
      p.pryc = true; p.zdroj.misto[p.i * 4 + 3] = 0; this.rozsev.prepocitej = true; kolik++;
      l.vec = p; l.cas = 0; l.sit.visible = true; l.sit.scale.setScalar(1); l.sit.position.set(p.x, p.y, p.z); l.sit.rotation.set(0, p.u, 0);
      const sila = Math.min(15, rychlost * 0.75 + 2), sm = Math.sign(a.v), k = (bok || 0.2) * 2.2;
      l.v.set(-s * sila * sm + c * k, 3.5 + sila * 0.33, -c * sila * sm - s * k); l.toci.set(3 + Math.random() * 6, Math.random() * 6 - 3, Math.random() * 8 - 4);
      a.v *= a.typ === 'auto' ? 0.94 : 0.7;
    }
    return kolik;
  }
  obnov(dt: number) {
    for (const druh of ['lavicka', 'popelnice'] as const) for (const l of this.letici[druh]) {
      if (!l.vec) continue;
      l.cas += dt; const p = l.sit.position;
      if (l.v.lengthSq() > 0.05) {
        l.v.y -= 15 * dt; p.addScaledVector(l.v, dt); l.sit.rotation.x += l.toci.x * dt; l.sit.rotation.y += l.toci.y * dt; l.sit.rotation.z += l.toci.z * dt;
        const zem = this.mapa.vyska(p.x, p.z) + 0.25;
        if (p.y < zem && l.v.y < 0) { p.y = zem; l.v.y *= -0.4; l.v.x *= 0.55; l.v.z *= 0.55; l.toci.multiplyScalar(0.5); if (l.v.y < 0.9) l.v.set(0, 0, 0); }
      }
      if (l.cas > VRATI_SE - 0.4) l.sit.scale.setScalar(Math.max(0.01, (VRATI_SE - l.cas) / 0.4));
      if (l.cas > VRATI_SE) this.vrat(l);
    }
  }
}

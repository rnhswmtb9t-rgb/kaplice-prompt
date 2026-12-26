// Postava, která někde stojí a čeká: otáčí se za hráčem, mává a před vozidlem uskočí.
import * as THREE from 'three';
import type { Hraje } from './gesta-pohyb';
import type { Mapa } from './mapa';
import { OBLEK, Postava } from './postava';
import type { Vozidlo } from './vozidlo';

export class Figurka {
  readonly postava: Postava; readonly kde: THREE.Vector3; mava = false; sedi = false; private uhel: number; private odskok = 0; private smer = { x: 0, z: 0 }; private bok = 0; private vidi = true; private krok = { x: 0, z: 0, cas: 0, k: 0 };
  constructor(scena: THREE.Scene, private mapa: Mapa, public doma: { x: number; z: number; u: number }, obleceni: Partial<typeof OBLEK>, private dohled = 110) {
    this.postava = new Postava({ ...OBLEK, ...obleceni }); this.postava.pridejDo(scena); this.uhel = doma.u; this.kde = new THREE.Vector3(doma.x, mapa.vyska(doma.x, doma.z), doma.z);
  }
  odeber() { this.postava.odeber(); }
  get gesto(): Hraje | null { return this.postava.gesto; }
  // Zareaguje na gesto. Kvůli placáku popojde až k hráči a pak se vrátí.
  zahraj(g: Hraje, kHraci?: { x: number; z: number }) {
    this.postava.gesto = g; if (!kHraci) return; const dx = kHraci.x - this.doma.x, dz = kHraci.z - this.doma.z, d = Math.hypot(dx, dz) || 1, o = Math.max(0, d - 0.95); this.krok = { x: dx / d * o, z: dz / d * o, cas: 1.3, k: this.krok.k };
  }
  presun(doma: { x: number; z: number; u: number }) { this.doma = doma; this.uhel = doma.u; this.kde.set(doma.x, this.mapa.vyska(doma.x, doma.z), doma.z); }
  obnov(dt: number, hrac: { x: number; z: number }, vuz: Vozidlo | null) {
    const { doma, kde } = this, d = Math.hypot(hrac.x - doma.x, hrac.z - doma.z), vidi = d < this.dohled;
    if (vidi !== this.vidi) this.postava.ukaz(this.vidi = vidi); if (!vidi) return;
    if (vuz && !this.odskok && Math.abs(vuz.v) > 3) {      // jede přímo sem?
      const s = Math.sin(vuz.uhel), c = Math.cos(vuz.uhel), dx = doma.x - vuz.poloha.x, dz = doma.z - vuz.poloha.z, vpred = (-dx * s - dz * c) * Math.sign(vuz.v), b = dx * c - dz * s;
      if (vpred > -2 && vpred < 2.5 + Math.abs(vuz.v) * 0.5 && Math.abs(b) < vuz.p.r + 0.8) { const m = b < 0 ? -1 : 1; this.smer = { x: c * m, z: -s * m }; this.odskok = 0.001; }
    }
    if (this.odskok) { this.odskok += dt; if (this.odskok > 1.2 && (!vuz || Math.hypot(vuz.poloha.x - doma.x, vuz.poloha.z - doma.z) > 3.6)) this.odskok = 0; }
    this.bok += ((this.odskok ? 2.3 : 0) - this.bok) * Math.min(1, dt * (this.odskok ? 9 : 3));
    this.krok.cas -= dt; this.krok.k += ((this.krok.cas > 0 ? 1 : 0) - this.krok.k) * Math.min(1, dt * 9);
    kde.x = doma.x + this.smer.x * this.bok + this.krok.x * this.krok.k; kde.z = doma.z + this.smer.z * this.bok + this.krok.z * this.krok.k;
    const vzduch = this.odskok ? Math.max(0, Math.sin(Math.min(1, this.odskok / 0.6) * Math.PI)) * 0.8 : 0, zem = this.mapa.vyska(kde.x, kde.z); kde.y = zem + vzduch;
    const cil = d < 16 ? Math.atan2(-(hrac.x - kde.x), -(hrac.z - kde.z)) : doma.u, r = cil - this.uhel; this.uhel += Math.atan2(Math.sin(r), Math.cos(r)) * Math.min(1, dt * 6);
    if (this.sedi) { this.postava.sedni(dt, kde, doma.u, 0); return; }
    this.postava.stoj(dt, kde, this.uhel, (this.mava && !this.gesto) || vzduch > 0, zem); this.postava.zagestikuluj(dt);
  }
}

// Pohyb hráče: chůze, běh, skok, okraj světa a pojistky proti zaseknutí.
import * as THREE from 'three';
import type { Fyzika } from './fyzika';
import type { Mapa } from './mapa';

const BEH = 7.2, SKOK = 6.4, TIZE = 19;

export class Hrac {
  readonly poloha = new THREE.Vector3(); natoceni = 0; rychlost = 0; naZemi = true; veVode = false; zaOkrajem = 0; marne = 0; dopad = 0;
  private v = new THREE.Vector3(); private minula = new THREE.Vector3(); readonly kresleni = new THREE.Vector3();
  private odZeme = 0; private chceSkok = 0;

  constructor(private mapa: Mapa, private fyzika: Fyzika) {}

  presun(x: number, z: number) {
    this.fyzika.nactiOkoli(x, z, true);
    this.poloha.set(x, this.mapa.vyska(x, z) + 0.1, z); this.minula.copy(this.poloha); this.v.set(0, 0, 0); this.marne = 0;
  }

  // Postaví hráče na přesné místo (třeba vedle auta).
  postav(x: number, y: number, z: number) { this.poloha.set(x, y, z); this.minula.copy(this.poloha); this.v.set(0, 0, 0); this.marne = this.rychlost = 0; this.naZemi = true; }
  // Když hráč jede, jeho poloha je poloha vozidla.
  nasleduj(a: { poloha: THREE.Vector3; uhel: number; v: number; zaOkrajem: number; veVode: boolean }) {
    this.minula.copy(this.poloha); this.poloha.copy(a.poloha); this.natoceni = a.uhel; this.rychlost = Math.abs(a.v); this.zaOkrajem = a.zaOkrajem; this.veVode = a.veVode; this.v.set(0, 0, 0); this.marne = 0;
  }

  // Vrátí hráče na nejbližší volné místo na ulici.
  naUlici() {
    for (let r = 0; r < 60; r += 6) for (let u = 0; u < 6; u++) {
      const b = this.mapa.ulicePobliz(this.poloha.x + Math.cos(u) * r, this.poloha.z + Math.sin(u) * r);
      if (this.mapa.jeVoda(b.x, b.z)) continue;
      this.fyzika.nactiOkoli(b.x, b.z, true);
      if (this.fyzika.jeVolno(b.x, this.mapa.vyska(b.x, b.z), b.z)) return this.presun(b.x, b.z);
    }
    this.presun(0, 18);
  }

  skoc() { this.chceSkok = 0.14; }    // skok si chvilku pamatujeme, i když hráč klepne těsně před dopadem

  // Jeden pevný krok fyziky. smer je ve světových osách, délka 0 až 1.
  krok(dt: number, smer: { x: number; z: number }) {
    this.minula.copy(this.poloha);
    this.veVode = this.mapa.jeVoda(this.poloha.x, this.poloha.z) && this.poloha.y < this.mapa.vyska(this.poloha.x, this.poloha.z) + 0.8;
    const sila = Math.hypot(smer.x, smer.z), max = BEH * (this.veVode ? 0.4 : 1);
    let cx = smer.x * max, cz = smer.z * max;

    // Za okrajem světa jde krok ven čím dál hůř, zpátky vždy normálně.
    const o = this.mapa.zaOkrajem(this.poloha.x, this.poloha.z); this.zaOkrajem = o.kolik;
    if (o.kolik > 0) {
      const ven = -(cx * o.x + cz * o.z);
      if (ven > 0) { const brzda = ven * Math.min(1, o.kolik / 25); cx += o.x * brzda; cz += o.z * brzda; }
    }
    const zrych = (this.naZemi ? (sila > 0.01 ? 11 : 14) : 4) * dt;
    this.v.x += (cx - this.v.x) * Math.min(1, zrych); this.v.z += (cz - this.v.z) * Math.min(1, zrych);

    this.odZeme = this.naZemi ? 0 : this.odZeme + dt; this.chceSkok -= dt;
    if (this.chceSkok > 0 && this.odZeme < 0.12) { this.v.y = this.veVode ? SKOK * 0.75 : SKOK; this.chceSkok = 0; this.odZeme = 1; }
    this.v.y = Math.max(-35, this.v.y - TIZE * dt);

    const p = this.fyzika.posun(this.poloha, { x: this.v.x * dt, y: this.v.y * dt, z: this.v.z * dt });
    if (this.v.y > 0 && p.dy < this.v.y * dt * 0.5) this.v.y = 0;       // hlavou do stropu
    this.poloha.set(p.x, p.y, p.z);
    const letel = !this.naZemi, pad = -this.v.y;
    this.naZemi = p.naZemi && this.v.y <= 0;
    if (letel && this.naZemi && pad > 4) this.dopad = pad;      // hra na to odpoví zavibrováním
    if (this.naZemi) this.v.y = -1;

    // Pojistka: kdyby se cokoliv pokazilo a hráč byl pod zemí, vrátíme ho nahoru.
    const zeme = this.mapa.vyska(this.poloha.x, this.poloha.z);
    if (this.poloha.y < zeme - 0.6 || !Number.isFinite(this.poloha.y)) { this.poloha.y = zeme + 0.1; this.v.y = 0; }

    const ujeto = Math.hypot(this.poloha.x - this.minula.x, this.poloha.z - this.minula.z) / dt;
    this.rychlost += (ujeto - this.rychlost) * Math.min(1, dt * 14);
    this.marne = sila > 0.4 && ujeto < 0.25 && !o.kolik ? this.marne + dt : 0;
    if (sila > 0.05) {
      const rozdil = Math.atan2(-smer.x, -smer.z) - this.natoceni;
      this.natoceni += Math.atan2(Math.sin(rozdil), Math.cos(rozdil)) * Math.min(1, dt * 13);
    }
  }
  // Plynulé vykreslení mezi dvěma kroky fyziky.
  dopocti(cast: number) { return this.kresleni.lerpVectors(this.minula, this.poloha, cast); }
}

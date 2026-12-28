// Pohyb hráče: chůze, běh, skok, okraj světa a pojistky proti zaseknutí.
import * as THREE from 'three';
import type { Fyzika } from './fyzika';
import type { Mapa } from './mapa';
import { naPolstari } from './areal';
import { PATRO } from './pokoj';

const BEH = 7.2, SKOK = 6.4, TIZE = 19, PONOR = 1.22;      // ponor = jak hluboko jsou při plavání nohy

export class Hrac {
  readonly poloha = new THREE.Vector3(); natoceni = 0; rychlost = 0; naZemi = true; veVode = false; vBazenu = false; plave = false; zaOkrajem = 0; marne = 0; dopad = 0; bonus = 0; pivo = 0;      // bonus = kolik vteřin ještě běhá rychleji (nápoj BZUČ), pivo = kolik vteřin se po alkoholu neřídí
  private v = new THREE.Vector3(); private minula = new THREE.Vector3(); readonly kresleni = new THREE.Vector3();
  private odZeme = 0; private chceSkok = 0;

  constructor(private mapa: Mapa, private fyzika: Fyzika) {}

  podlaha: number | null = null;      // výška podlahy, když je hráč uvnitř domu
  presun(x: number, z: number) {
    this.podlaha = null;
    this.fyzika.nactiOkoli(x, z, true);
    this.poloha.set(x, this.mapa.vyska(x, z) + 0.1, z); this.minula.copy(this.poloha); this.v.set(0, 0, 0); this.marne = 0;
  }

  // Postaví hráče na přesné místo (třeba vedle auta).
  postav(x: number, y: number, z: number) { this.poloha.set(x, y, z); this.minula.copy(this.poloha); this.v.set(0, 0, 0); this.marne = this.rychlost = 0; this.naZemi = true; this.podlaha = y > PATRO - 1 ? PATRO : null; }
  // Když hráč jede, jeho poloha je poloha vozidla.
  nasleduj(a: { poloha: THREE.Vector3; uhel: number; v: number; zaOkrajem: number; veVode: boolean }) {
    this.minula.copy(this.poloha); this.poloha.copy(a.poloha); this.natoceni = a.uhel; this.rychlost = Math.abs(a.v); this.zaOkrajem = a.zaOkrajem; this.veVode = a.veVode; this.vBazenu = this.plave = false; this.v.set(0, 0, 0); this.marne = 0;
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

  skoc() { this.chceSkok = naPolstari(this.poloha.x, this.poloha.z) ? 0.5 : 0.14; }    // skok si chvilku pamatujeme, i když hráč klepne těsně před dopadem

  // Jeden pevný krok fyziky. smer je ve světových osách, délka 0 až 1.
  krok(dt: number, smer: { x: number; z: number }) {
    this.minula.copy(this.poloha);
    const hladina = this.mapa.hladina(this.poloha.x, this.poloha.z), dno = this.mapa.vyska(this.poloha.x, this.poloha.z);
    this.vBazenu = hladina !== null && this.poloha.y < hladina - 0.25; this.plave = hladina !== null && dno < hladina - PONOR - 0.05 && this.poloha.y < hladina - PONOR + 0.3;
    this.veVode = this.vBazenu || (hladina === null && this.mapa.jeVoda(this.poloha.x, this.poloha.z) && this.poloha.y < dno + 0.8);
    this.bonus = Math.max(0, this.bonus - dt); this.pivo = Math.max(0, this.pivo - dt); const sila = Math.hypot(smer.x, smer.z), max = BEH * (this.bonus > 0 ? 1.4 : 1) * (this.plave ? 0.36 : this.vBazenu ? 1 - 0.55 * Math.min(1, (hladina! - this.poloha.y) / 0.9) : this.veVode ? 0.4 : 1);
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
    if (this.plave && this.v.y < 2) {      // voda nadnáší: tělo se samo srovná k hladině a lehce se pohupuje
      const kam = hladina! - PONOR + Math.sin(performance.now() / 520) * 0.04 - this.poloha.y; this.v.y += (Math.max(-3, Math.min(2.2, kam * 5)) - this.v.y) * Math.min(1, dt * 9) + TIZE * dt;
    }

    const p = this.fyzika.posun(this.poloha, { x: this.v.x * dt, y: this.v.y * dt, z: this.v.z * dt });
    if (this.v.y > 0 && p.dy < this.v.y * dt * 0.5) this.v.y = 0;       // hlavou do stropu
    this.poloha.set(p.x, p.y, p.z);
    const letel = !this.naZemi, pad = -this.v.y;
    this.naZemi = (p.naZemi || this.plave) && this.v.y <= (this.plave ? 1 : 0);
    if (letel && this.naZemi && pad > 4 && !this.plave) this.dopad = pad;      // hra na to odpoví zavibrováním
    if (letel && this.naZemi && pad > 3.4 && naPolstari(p.x, p.z) && p.y > this.mapa.vyska(p.x, p.z) + 0.5) {      // skákací polštář: s dalším skokem výš a výš, bez něj se odrazy uklidní
      this.v.y = this.chceSkok > 0 ? Math.min(10.8, pad * 0.9 + 2.6) : pad * 0.8; this.chceSkok = 0; this.naZemi = false; this.odZeme = 1; this.dopad = 0;
    } else if (this.naZemi && !this.plave) this.v.y = -1;

    // Pojistka: kdyby se cokoliv pokazilo a hráč byl pod zemí, vrátíme ho nahoru.
    const zeme = this.mapa.vyska(this.poloha.x, this.poloha.z);
    if (this.podlaha !== null && this.poloha.y < this.podlaha - 0.04) { this.poloha.y = this.podlaha + 0.03; this.v.y = 0; }      // v místnosti se podlahou propadnout nedá
    if (this.poloha.y < zeme - 0.6 || !Number.isFinite(this.poloha.y)) { this.poloha.y = zeme + 0.1; this.v.y = 0; }

    const ujeto = Math.hypot(this.poloha.x - this.minula.x, this.poloha.z - this.minula.z) / dt;
    this.rychlost += (ujeto - this.rychlost) * Math.min(1, dt * 14);
    this.marne = sila > 0.4 && ujeto < 0.25 && !o.kolik ? this.marne + dt : 0;
    // Pojistka proti zaseknutí o hranu: když se tlačí a nejde to, ale kousek šikmo dopředu je volno, postava se tam posune.
    if (this.marne > 0.35 && this.naZemi && !this.plave) for (const u of [0, 0.5, -0.5, 1, -1]) {
      const c = Math.cos(u) * 0.1 / sila, n = Math.sin(u) * 0.1 / sila, x = this.poloha.x + smer.x * c - smer.z * n, z = this.poloha.z + smer.z * c + smer.x * n; if (![1, 2.6, 4].every((k) => this.fyzika.jeVolno(this.poloha.x + (x - this.poloha.x) * k, this.poloha.y + 0.02, this.poloha.z + (z - this.poloha.z) * k))) continue;      // a dál musí být opravdu průchod, ne zeď
      this.poloha.x = x; this.poloha.z = z; this.marne = 0; break;
    }
    if (sila > 0.05) {
      const rozdil = Math.atan2(-smer.x, -smer.z) - this.natoceni;
      this.natoceni += Math.atan2(Math.sin(rozdil), Math.cos(rozdil)) * Math.min(1, dt * 13);
    }
  }
  // Plynulé vykreslení mezi dvěma kroky fyziky.
  dopocti(cast: number) { return this.kresleni.lerpVectors(this.minula, this.poloha, cast); }
}

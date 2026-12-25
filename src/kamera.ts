// Tři kamery: zezadu, šikmo shora a přímo shora. Mezi nimi se přechází plynule.
import * as THREE from 'three';
import type { Fyzika } from './fyzika';
import type { Mapa } from './mapa';
import type { Ovladani } from './ovladani';
import { spolecne } from './svetlo';

const REZIMY = [
  { sklon: 0.24, odstup: 5.5, sklonOd: -0.35, sklonDo: 1.2, blizko: 2.2, daleko: 14 },
  { sklon: 0.85, odstup: 21, sklonOd: 0.6, sklonDo: 1.15, blizko: 12, daleko: 38 },
  { sklon: 1.5, odstup: 38, sklonOd: 1.5, sklonDo: 1.5, blizko: 20, daleko: 75 },
];

export class Kamera {
  readonly oko = new THREE.PerspectiveCamera(60, 1, 0.25, 1900);
  uhel = 0; sklon = 0.24; rezim = 0; citlivost = 1;
  private chci = 5.5; private ted = 5.5; private prechod = 1; private z = { sklon: 0, odstup: 0 };
  private cil = new THREE.Vector3(); private smer = new THREE.Vector3();

  constructor(private fyzika: Fyzika, private mapa: Mapa) {}
  zmenVelikost() {
    this.oko.aspect = innerWidth / innerHeight;
    this.oko.fov = innerWidth > innerHeight ? 58 : 70;      // na výšku je potřeba širší záběr
    this.oko.updateProjectionMatrix();
  }
  skoc(kde: THREE.Vector3) { this.cil.copy(kde); this.cil.y += 1.5; this.ted = this.chci; }
  prepni(kam = (this.rezim + 1) % REZIMY.length) { this.z = { sklon: this.sklon, odstup: this.ted }; this.rezim = kam; this.prechod = 0; }

  obnov(dt: number, kde: THREE.Vector3, o: Ovladani) {
    const r = REZIMY[this.rezim], citlivost = 0.0052 * this.citlivost;
    this.uhel -= o.pohled.x * citlivost;
    if (this.prechod < 1) {
      this.prechod = Math.min(1, this.prechod + dt / 0.9);
      const s = this.prechod * this.prechod * (3 - 2 * this.prechod);
      this.sklon = this.z.sklon + (r.sklon - this.z.sklon) * s; this.chci = this.z.odstup + (r.odstup - this.z.odstup) * s;
    } else {
      this.sklon = Math.max(r.sklonOd, Math.min(r.sklonDo, this.sklon + o.pohled.y * citlivost));
      this.chci = Math.max(r.blizko, Math.min(r.daleko, this.chci * (1 + o.priblizeni * 0.004)));
    }
    o.pohled.x = o.pohled.y = o.priblizeni = 0;
    // Při zatáčení se kamera sama pomalu stáčí za postavu, pokud ji hráč zrovna neotáčí.
    if (this.rezim < 2 && performance.now() / 1000 - o.posledniPohled > 0.9) this.uhel -= o.smer.x * Math.max(0.25, o.smer.y + 0.4) * dt * 1.5;

    this.cil.x = kde.x; this.cil.z = kde.z;
    this.cil.y += (kde.y + 1.5 - this.cil.y) * Math.min(1, dt * 12);      // schody a obrubníky nezatřesou obrazem
    const c = Math.cos(this.sklon), p = this.oko.position;
    this.smer.set(Math.sin(this.uhel) * c, Math.sin(this.sklon), Math.cos(this.uhel) * c);
    if (this.rezim === 0) {              // zezadu: když je v cestě dům, přiblížíme se
      const volno = Math.max(0.6, this.fyzika.volno(this.cil, this.smer, this.chci + 0.35) - 0.35);
      this.ted = volno < this.ted ? volno : this.ted + (volno - this.ted) * Math.min(1, dt * 5);
      if (this.prechod < 1) this.ted = this.prechod < 0.5 ? this.chci : Math.min(this.chci, volno);
    } else this.ted = this.chci;         // shora: dům před kamerou se zprůhlední (viz svetlo.ts)
    const v = spolecne.uVyrez; v.value += ((this.rezim ? 1 : 0) - v.value) * Math.min(1, dt * 5); spolecne.uHrac.value.copy(kde);
    p.copy(this.cil).addScaledVector(this.smer, this.ted);
    p.y = Math.max(p.y, this.mapa.vyska(p.x, p.z) + 0.35);
    this.oko.rotation.set(-this.sklon, this.uhel, 0, 'YXZ');
  }
}

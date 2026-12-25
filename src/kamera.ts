// Kamera za zády postavy. Když je v cestě dům, přiblíží se.
import * as THREE from 'three';
import type { Fyzika } from './fyzika';
import type { Ovladani } from './ovladani';

export class Kamera {
  readonly oko = new THREE.PerspectiveCamera(60, 1, 0.25, 1700);
  uhel = 0; sklon = 0.24; private chci = 5.5; private ted = 5.5;
  private cil = new THREE.Vector3(); private smer = new THREE.Vector3();

  constructor(private fyzika: Fyzika) {}
  zmenVelikost() {
    this.oko.aspect = innerWidth / innerHeight;
    this.oko.fov = innerWidth > innerHeight ? 58 : 70;      // na výšku je potřeba širší záběr
    this.oko.updateProjectionMatrix();
  }
  skoc(kde: THREE.Vector3) { this.cil.copy(kde); this.cil.y += 1.5; }

  obnov(dt: number, kde: THREE.Vector3, o: Ovladani) {
    const citlivost = 0.0052;
    this.uhel -= o.pohled.x * citlivost; this.sklon = Math.max(-0.35, Math.min(1.35, this.sklon + o.pohled.y * citlivost));
    this.chci = Math.max(2.2, Math.min(14, this.chci * (1 + o.priblizeni * 0.004)));
    o.pohled.x = o.pohled.y = o.priblizeni = 0;
    // Při zatáčení se kamera sama pomalu stáčí za postavu, pokud ji hráč zrovna neotáčí.
    if (performance.now() / 1000 - o.posledniPohled > 0.9) this.uhel -= o.smer.x * Math.max(0.25, o.smer.y + 0.4) * dt * 1.5;

    this.cil.x = kde.x; this.cil.z = kde.z;
    this.cil.y += (kde.y + 1.5 - this.cil.y) * Math.min(1, dt * 12);      // schody a obrubníky nezatřesou obrazem
    const c = Math.cos(this.sklon);
    this.smer.set(Math.sin(this.uhel) * c, Math.sin(this.sklon), Math.cos(this.uhel) * c);
    const volno = Math.max(0.6, this.fyzika.volno(this.cil, this.smer, this.chci + 0.35) - 0.35);
    this.ted = volno < this.ted ? volno : this.ted + (volno - this.ted) * Math.min(1, dt * 5);
    this.oko.position.copy(this.cil).addScaledVector(this.smer, this.ted);
    this.oko.lookAt(this.cil);
  }
}

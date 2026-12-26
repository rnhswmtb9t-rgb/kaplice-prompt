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
  foto: { selfie: boolean; zvetseni: number } | null = null;      // foťák: pohled očima, nebo z natažené ruky
  uhel = 0; sklon = 0.24; rezim = 0; citlivost = 1;
  private nasobek = 1; private jizda = 0; private chci = 5.5; private ted = 5.5; private prechod = 1; private z = { sklon: 0, odstup: 0 };
  private cil = new THREE.Vector3(); private smer = new THREE.Vector3();

  constructor(private fyzika: Fyzika, private mapa: Mapa) {}
  zmenVelikost() {
    this.oko.aspect = innerWidth / innerHeight;
    this.oko.fov = innerWidth > innerHeight ? 58 : 70;      // na výšku je potřeba širší záběr
    this.oko.updateProjectionMatrix();
  }
  skoc(kde: THREE.Vector3) { this.cil.copy(kde); this.cil.y += 1.5; this.ted = this.chci * this.nasobek; }
  prepni(kam = (this.rezim + 1) % REZIMY.length) { this.z = { sklon: this.sklon, odstup: this.chci }; this.rezim = kam; this.prechod = 0; }

  // Foťák: kamera je v očích postavy, u selfie na konci natažené ruky a dívá se zpátky.
  private naFoto(kde: THREE.Vector3, o: Ovladani) {
    const f = this.foto!, p = this.oko.position, zaklad = innerWidth > innerHeight ? 58 : 70, c = 0.0044 * this.citlivost / f.zvetseni;
    f.zvetseni = f.selfie ? 1 : Math.max(1, Math.min(6, f.zvetseni * (1 - o.priblizeni * 0.006))); const fov = 2 * Math.atan(Math.tan(zaklad * Math.PI / 360) / f.zvetseni) * 180 / Math.PI;
    if (Math.abs(this.oko.fov - fov) > 0.01) { this.oko.fov = fov; this.oko.updateProjectionMatrix(); }
    this.uhel -= o.pohled.x * c; this.sklon = Math.max(f.selfie ? -0.5 : -1.35, Math.min(f.selfie ? 0.7 : 1.2, this.sklon + o.pohled.y * c)); o.pohled.x = o.pohled.y = o.priblizeni = 0;
    const s = Math.cos(this.sklon); this.smer.set(Math.sin(this.uhel) * s, Math.sin(this.sklon), Math.cos(this.uhel) * s); this.cil.set(kde.x, this.cil.y + (kde.y + 1.5 - this.cil.y) * 0.5, kde.z);
    p.copy(this.cil); p.y += 0.14; if (f.selfie) p.addScaledVector(this.smer, Math.min(1.5, this.fyzika.volno(p, this.smer, 1.8) - 0.3)); else p.addScaledVector(this.smer, -0.16);
    this.oko.rotation.set(-this.sklon, this.uhel, 0, 'YXZ'); spolecne.uVyrez.value = 0; spolecne.uHrac.value.copy(kde);
  }
  zapniFoto(f: Kamera['foto']) { if (!!f !== !!this.foto) { this.sklon = f ? 0 : REZIMY[this.rezim = 0].sklon; this.prechod = 1; this.chci = REZIMY[0].odstup; } this.foto = f; if (!f) { this.zmenVelikost(); this.ted = 2; } }

  // vuz = když hráč jede: kam míří, jak rychle a jestli je to auto
  obnov(dt: number, kde: THREE.Vector3, o: Ovladani, vuz?: { uhel: number; v: number; auto: boolean } | null) {
    if (this.foto) { this.naFoto(kde, o); return; }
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
    if (vuz) {                           // za jízdy se kamera stáčí za vozidlo
      if (performance.now() / 1000 - o.posledniPohled > 1.1 && vuz.v > 1) { const r = vuz.uhel - this.uhel; this.uhel += Math.atan2(Math.sin(r), Math.cos(r)) * Math.min(1, dt * 3.2 * Math.min(1, vuz.v / 6)); }
    } else if (this.rezim < 2 && performance.now() / 1000 - o.posledniPohled > 0.9) this.uhel -= o.smer.x * Math.max(0.25, o.smer.y + 0.4) * dt * 1.5;

    this.nasobek += ((vuz ? (vuz.auto ? 1.45 : 1.15) : 1) - this.nasobek) * Math.min(1, dt * 3);
    const rychle = vuz ? Math.min(1, Math.abs(vuz.v) / 23) : 0, bylo = this.jizda; this.jizda += (rychle - this.jizda) * Math.min(1, dt * 2.5);
    if (Math.abs(bylo - this.jizda) > 0.0004) { this.oko.fov = (innerWidth > innerHeight ? 58 : 70) + this.jizda * 9; this.oko.updateProjectionMatrix(); }      // rychlost je víc cítit
    const chci = this.chci * this.nasobek;
    this.cil.x = kde.x; this.cil.z = kde.z;
    this.cil.y += (kde.y + 1.5 - this.cil.y) * Math.min(1, dt * 12);      // schody a obrubníky nezatřesou obrazem
    const c = Math.cos(this.sklon), p = this.oko.position;
    this.smer.set(Math.sin(this.uhel) * c, Math.sin(this.sklon), Math.cos(this.uhel) * c);
    let zakryto = false;
    if (this.rezim === 0) {              // zezadu: když je v cestě dům, přiblížíme se
      const nejmin = vuz ? (vuz.auto ? 5 : 3) : 0.6;      // do auta kamera nevleze, radši prohlédneme skrz dům
      const mame = this.fyzika.volno(this.cil, this.smer, chci + 0.35) - 0.35, volno = Math.max(nejmin, mame); zakryto = mame < nejmin;
      this.ted = volno < this.ted ? volno : this.ted + (volno - this.ted) * Math.min(1, dt * 5);
      if (this.prechod < 1) this.ted = this.prechod < 0.5 ? chci : Math.min(chci, volno);
    } else this.ted = chci;         // shora: dům před kamerou se zprůhlední (viz svetlo.ts)
    const v = spolecne.uVyrez; v.value += ((this.rezim || zakryto ? 1 : 0) - v.value) * Math.min(1, dt * 5); spolecne.uHrac.value.copy(kde);
    p.copy(this.cil).addScaledVector(this.smer, this.ted);
    p.y = Math.max(p.y, this.mapa.vyska(p.x, p.z) + 0.35);
    this.oko.rotation.set(-this.sklon, this.uhel, 0, 'YXZ');
  }
}

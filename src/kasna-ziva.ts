// Kašna, která obživla: má oči, holínky a umí skákat. Pravidla mise jsou v mise-kasna.ts, tady je jen to, jak se hýbe a jak vypadá.
import * as THREE from 'three';
import type { Cakance } from './cakance';
import { KASNA, type Kasna } from './kasna';
import type { Mapa } from './mapa';
import type { Stopy } from './stopy';
import { barva, dil, kvadr, slep } from './tvary';

export interface Bod { x: number; z: number }
const VYSKA = 0.62;      // o kolik ji holínky zvednou
const holinka = (x: number, z: number) => slep(barva(new THREE.CylinderGeometry(0.19, 0.17, 0.62, 10).translate(x, -0.62, z), '#d4502f'), barva(new THREE.CylinderGeometry(0.205, 0.205, 0.07, 10).translate(x, -0.33, z), '#f0e6cf'), barva(new THREE.SphereGeometry(0.2, 10, 6).scale(1, 0.72, 1.55).translate(x, -0.86, z + 0.13), '#d4502f'), kvadr(0.36, 0.05, 0.62, x, -0.98, z + 0.11, '#3a2a24'));
const koule = (r: number, x: number, y: number, z: number, c: string) => barva(new THREE.SphereGeometry(r, 14, 10).translate(x, y, z), c);
// Co má na výletě na hlavě: klobouk k moři, helmu od hasičů, mašli před zrcadlem
const KLOBOUKY: Record<string, () => THREE.BufferGeometry> = {
  slamak: () => slep(barva(new THREE.CylinderGeometry(0.72, 0.78, 0.05, 18), '#e6c878'), barva(new THREE.CylinderGeometry(0.27, 0.36, 0.34, 14).translate(0, 0.18, 0), '#ecd28a'), barva(new THREE.CylinderGeometry(0.365, 0.37, 0.09, 14).translate(0, 0.07, 0), '#c8402f')),
  helma: () => slep(barva(new THREE.SphereGeometry(0.42, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), '#c62f26'), barva(new THREE.CylinderGeometry(0.5, 0.52, 0.05, 18).scale(1, 1, 1.12), '#a8251e'), kvadr(0.09, 0.12, 0.8, 0, 0.38, 0, '#e8b93a'), barva(new THREE.CylinderGeometry(0.12, 0.12, 0.04, 12).rotateX(Math.PI / 2).translate(0, 0.17, 0.41), '#f0d26a')),
  masle: () => slep(...[-1, 1].map((s) => barva(new THREE.ConeGeometry(0.24, 0.5, 10).scale(1, 1, 0.5).rotateZ(s * Math.PI / 2).translate(s * 0.26, 0.12, 0.1), '#e35d8c')), koule(0.11, 0, 0.12, 0.12, '#f7a8c2')),
};

export class KasnaZiva {
  uhel = KASNA.uhel; cilUhel = KASNA.uhel; stoji = 0; private lift = 0; private klobouk: THREE.Mesh | null = null; private oci = new THREE.Group(); private boty: THREE.Mesh; private zornice: THREE.Mesh; private cas = 0; private mrk = 2; private klobouky = new Map<string, THREE.Mesh>();
  private skoky: Bod[] = []; private od = new THREE.Vector3(); private kam = new THREE.Vector3(); private f = 0; private leti = false; private prikrcena = 0; private rychle = 1; private bryzdy = 0; naDopad = () => {};
  constructor(private kasna: Kasna, private mapa: Mapa, private stopy: Stopy, private cakance: Cakance) {
    this.boty = dil(slep(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => holinka(a * 1.45, b * 1.4))));
    const bile = dil(slep(koule(0.25, -0.27, 2.42, 0.32, '#fbf8ee'), koule(0.25, 0.27, 2.42, 0.32, '#fbf8ee'))); this.zornice = dil(slep(koule(0.115, -0.24, 2.4, 0.505, '#1c1a19'), koule(0.115, 0.24, 2.4, 0.505, '#1c1a19'), koule(0.035, -0.2, 2.45, 0.605, '#ffffff'), koule(0.035, 0.28, 2.45, 0.605, '#ffffff'), kvadr(0.4, 0.07, 0.1, -0.29, 2.72, 0.42, '#8d8371'), kvadr(0.4, 0.07, 0.1, 0.29, 2.72, 0.42, '#8d8371')));
    this.oci.add(bile, this.zornice); kasna.skupina.add(this.oci, this.boty); kasna.pevna(false); this.kde.copy(kasna.skupina.position);
  }
  readonly kde = new THREE.Vector3();
  get skace() { return this.leti || this.skoky.length > 0; }
  get domaUhel() { return KASNA.uhel; }
  oblec(co: string | null) { if (this.klobouk) this.klobouk.visible = false; this.klobouk = null; if (!co) return; let k = this.klobouky.get(co); if (!k) { k = dil(KLOBOUKY[co]()); k.position.set(0, co === 'masle' ? 3.0 : 2.93, 0); k.scale.setScalar(co === 'masle' ? 1 : 0.85); this.kasna.skupina.add(k); this.klobouky.set(co, k); } k.visible = true; this.klobouk = k; }
  postav(b: Bod, uhel = this.uhel) { this.skoky = []; this.leti = false; this.f = 0; this.kde.set(b.x, this.mapa.vyska(b.x, b.z), b.z); this.uhel = this.cilUhel = uhel; }
  koukni(b: Bod) { this.cilUhel = Math.atan2(b.x - this.kde.x, b.z - this.kde.z); }
  zady(b: Bod) { this.cilUhel = Math.atan2(this.kde.x - b.x, this.kde.z - b.z); }
  // Přidá skoky za sebou. rychle = kolikrát kratší je jeden skok.
  skoc(body: Bod[], rychle = 1) { this.skoky.push(...body); this.rychle = rychle; }
  // Vychrstne vodu obloukem na hráče.
  postrikej(p: { x: number; y: number; z: number }) { const a = this.kde; for (let i = 0; i <= 7; i++) { const t = i / 7; this.cakance.strik(a.x + (p.x - a.x) * t, a.y + 1.7 + (p.y + 1 - a.y - 1.7) * t + Math.sin(t * Math.PI) * 1.8, a.z + (p.z - a.z) * t, 0.22 + t * 0.12, 0.1); } this.cakance.strik(p.x, p.y + 1.5, p.z, 0.9, 0.3); }
  obnov(dt: number, vzhuru: boolean) {
    this.cas += dt; const s = this.kasna.skupina, chce = vzhuru || this.skace ? VYSKA : 0; this.lift += (chce - this.lift) * Math.min(1, dt * 6); let y = this.kde.y, stlac = 0; const r = this.cilUhel - this.uhel, d = Math.atan2(Math.sin(r), Math.cos(r)); this.uhel += d * Math.min(1, dt * 11);
    if (this.leti) {
      this.f = Math.min(1, this.f + dt / (0.82 / this.rychle)); const f = this.f, delka = Math.hypot(this.kam.x - this.od.x, this.kam.z - this.od.z), o = Math.min(6.5, 1.4 + delka * 0.26); this.kde.lerpVectors(this.od, this.kam, f); y = this.kde.y + Math.sin(f * Math.PI) * o; stlac = -0.1 * Math.sin(f * Math.PI);
      if (f >= 1) { this.leti = false; this.kde.copy(this.kam); y = this.kde.y; this.prikrcena = 0.2 / this.rychle; for (let i = 0; i < 6; i++) { const a = i * 1.05; this.stopy.oblak(this.kde.x + Math.cos(a) * 2.1, this.kde.y, this.kde.z + Math.sin(a) * 2.1, 'prach', 1.5, 0.8); } for (const [a, b] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) this.cakance.strik(this.kde.x + a, this.kde.y + 1.5, this.kde.z + b, 0.24, 0.3); this.naDopad(); }
    } else if (this.prikrcena > 0) { this.prikrcena -= dt; stlac = 0.13; }
    else if (this.skoky.length && this.lift > VYSKA * 0.7) { const b = this.skoky.shift()!; this.od.copy(this.kde); this.kam.set(b.x, this.mapa.vyska(b.x, b.z), b.z); this.f = 0; this.leti = true; this.koukni(b); }
    this.bryzdy += (stlac - this.bryzdy) * Math.min(1, dt * 16); if (vzhuru && !this.skace) y += Math.abs(Math.sin(this.cas * 4)) * 0.05;
    s.position.set(this.kde.x, y + this.lift, this.kde.z); s.rotation.y = this.uhel; s.scale.set(1 + this.bryzdy * 0.4, 1 - this.bryzdy, 1 + this.bryzdy * 0.4); s.updateMatrixWorld(true);
    this.boty.visible = this.lift > 0.04; this.boty.scale.y = Math.max(0.02, this.lift / VYSKA); this.boty.position.y = -0.35 * (1 - this.boty.scale.y);
    if ((this.mrk -= dt) < 0) this.mrk = 1.6 + Math.random() * 2.6; this.oci.scale.y = this.mrk < 0.12 ? 0.12 : 1; this.oci.position.y = this.mrk < 0.12 ? 2.42 * 0.88 : 0;
  }
  // Zase obyčejná kašna na svém místě.
  konec() { const s = this.kasna.skupina; for (const m of [this.oci, this.boty, ...this.klobouky.values()]) { m.removeFromParent(); m.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); }); } s.position.set(KASNA.x, this.mapa.vyska(KASNA.x, KASNA.z), KASNA.z); s.rotation.y = KASNA.uhel; s.scale.setScalar(1); s.updateMatrixWorld(true); this.kasna.pevna(true); }
}

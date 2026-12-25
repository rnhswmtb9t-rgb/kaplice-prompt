// Panáček složený z jednoduchých tvarů. Chůze a běh se počítají, nejsou to hotové animace.
import * as THREE from 'three';
import { ocaruj } from './svetlo';

export class Postava {
  readonly telo = new THREE.Group();
  private trup = new THREE.Group(); private nohy: THREE.Group[] = []; private ruce: THREE.Group[] = [];
  private stin: THREE.Mesh; private faze = 0;

  constructor() {
    const latka = (c: string) => { const m = new THREE.MeshLambertMaterial({ color: c, flatShading: true }); ocaruj(m, 'bezne'); return m; };
    const kuze = latka('#e8b48f'), mikina = latka('#c8402f'), kalhoty = latka('#33475f'), boty = latka('#f2efe6'), vlasy = latka('#5a3a26');
    const dil = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, kam: THREE.Object3D) => {
      const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.position.set(x, y, z); kam.add(o); return o;
    };
    dil(new THREE.CylinderGeometry(0.2, 0.25, 0.62, 7).scale(1, 1, 0.75), mikina, 0, 0.36, 0, this.trup);
    dil(new THREE.IcosahedronGeometry(0.2, 1), kuze, 0, 0.88, 0, this.trup);
    dil(new THREE.SphereGeometry(0.225, 8, 5, 0, Math.PI * 2, 0, 1.75), vlasy, 0, 0.92, 0.03, this.trup).rotation.x = 0.25;
    dil(new THREE.BoxGeometry(0.3, 0.36, 0.16), latka('#e0b13f'), 0, 0.4, 0.24, this.trup);   // batoh
    for (const s of [-1, 1]) {
      const noha = new THREE.Group(); noha.position.set(0.11 * s, 0.84, 0);
      dil(new THREE.BoxGeometry(0.17, 0.74, 0.19), kalhoty, 0, -0.37, 0, noha);
      dil(new THREE.BoxGeometry(0.18, 0.1, 0.3), boty, 0, -0.79, -0.05, noha);
      const ruka = new THREE.Group(); ruka.position.set(0.28 * s, 0.6, 0); ruka.rotation.z = 0.12 * s;
      dil(new THREE.BoxGeometry(0.12, 0.44, 0.14), mikina, 0, -0.22, 0, ruka);
      dil(new THREE.BoxGeometry(0.11, 0.14, 0.12), kuze, 0, -0.5, 0, ruka);
      this.nohy.push(noha); this.ruce.push(ruka); this.telo.add(noha); this.trup.add(ruka);
    }
    this.trup.position.y = 0.82; this.telo.add(this.trup);
    this.stin = new THREE.Mesh(new THREE.CircleGeometry(0.42, 16).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.15, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    this.stin.renderOrder = 2;
  }
  pridejDo(scena: THREE.Scene) { scena.add(this.telo, this.stin); }

  // rychlost v m/s, zeme = výška země pod nohama
  obnov(dt: number, kde: THREE.Vector3, natoceni: number, rychlost: number, naZemi: boolean, zeme: number) {
    this.telo.position.copy(kde); this.telo.position.y += 0.05; this.telo.rotation.y = natoceni;
    const beh = Math.min(1, rychlost / 7), hyb = Math.min(1, rychlost / 1.6);
    this.faze += dt * (rychlost > 0.1 ? 4.5 + rychlost * 1.25 : 0);
    const cil = (o: THREE.Object3D, x: number) => { o.rotation.x += (x - o.rotation.x) * Math.min(1, dt * 18); };
    const kyv = Math.sin(this.faze) * hyb * (0.45 + beh * 0.5);
    if (naZemi) {
      cil(this.nohy[0], kyv); cil(this.nohy[1], -kyv);
      cil(this.ruce[0], -kyv * 0.9 + beh * 0.3); cil(this.ruce[1], kyv * 0.9 + beh * 0.3);
    } else { cil(this.nohy[0], 0.7); cil(this.nohy[1], -0.35); cil(this.ruce[0], 2.3); cil(this.ruce[1], 2.3); }
    this.trup.rotation.x = -beh * 0.2;
    this.trup.position.y = 0.82 + Math.abs(Math.cos(this.faze)) * 0.05 * hyb + Math.sin(performance.now() / 600) * 0.008;
    const nad = Math.max(0, kde.y - zeme);
    this.stin.position.set(kde.x, zeme + 0.06, kde.z); this.stin.scale.setScalar(Math.max(0.35, 1 - nad * 0.25));
  }
}

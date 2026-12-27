// Lázně zvenku: hladina teplého bazénu na louce a pára nad ním. Stěny a sauny jsou běžné věci z lazne-veci.ts, vnitřek je v lazne-uvnitr.ts.
import * as THREE from 'three';
import data from '../data/lazne.json';
import type { Mapa } from './mapa';

const { obrys, hloubka, zeme } = data.venku, HLADINA = zeme + hloubka, STRED = obrys.reduce((a, [x, y]) => [a[0] + x / 4, a[1] - y / 4], [0, 0]);

// Pára: měkké chomáčky, které stoupají a mizí. Používá se venku i uvnitř.
export class Para {
  readonly sit: THREE.InstancedMesh; private m = new THREE.Matrix4();
  constructor(private kolik: number, private kde: (i: number) => [number, number, number], private vys = 1.6, private velka = 0.42, sila = 0.2) {
    this.sit = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: sila, depthWrite: false }), kolik); this.sit.frustumCulled = false;
  }
  obnov(t: number, k = 1) {
    for (let i = 0; i < this.kolik; i++) { const f = (t * (0.1 + (i % 4) * 0.02) + i * 0.618) % 1, [x, y, z] = this.kde(i), r = this.velka * Math.sin(f * Math.PI) * (0.7 + (i % 3) * 0.25) * k; this.m.makeScale(r, r * 0.8, r).setPosition(x + Math.sin(t * 0.5 + i * 2) * 0.25, y + f * this.vys, z + Math.cos(t * 0.4 + i) * 0.2); this.sit.setMatrixAt(i, this.m); }
    this.sit.instanceMatrix.needsUpdate = true;
  }
}

export class Lazne {
  readonly skupina = new THREE.Group(); private para: Para; private vlna: THREE.Mesh;
  constructor(mapa: Mapa) {
    mapa.h.bazeny.push({ obrys: obrys as [number, number][], hladina: HLADINA });      // hráč se v bazénu brodí stejně jako na koupališti
    const tvar = new THREE.Shape(obrys.map(([x, y]) => new THREE.Vector2(x, y)));
    this.vlna = new THREE.Mesh(new THREE.ShapeGeometry(tvar).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#46c0cf', transparent: true, opacity: 0.72 })); this.vlna.position.y = HLADINA;
    const dno = new THREE.Mesh(this.vlna.geometry, new THREE.MeshLambertMaterial({ color: '#9fdfe2' })); dno.position.y = zeme + 0.1;
    this.para = new Para(22, (i) => { const a = (i * 0.37) % 1, b = (i * 0.71) % 1, [p, q, , s] = obrys; return [p[0] + (q[0] - p[0]) * a + (s[0] - p[0]) * b, HLADINA + 0.1, -(p[1] + (q[1] - p[1]) * a + (s[1] - p[1]) * b)]; });
    this.skupina.add(this.vlna, dno, this.para.sit);
  }
  obnov(oko: { x: number; z: number }, t: number) {
    const d = Math.hypot(oko.x - STRED[0], oko.z - STRED[1]); this.skupina.visible = d < 200; if (d > 200) return;
    this.para.sit.visible = d < 90; if (d < 90) this.para.obnov(t); this.vlna.position.y = HLADINA + Math.sin(t * 1.3) * 0.012;
  }
}

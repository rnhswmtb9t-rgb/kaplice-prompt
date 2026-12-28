// Kašna z roku 1646 podle fotek: kamenná nádrž, sloup s jehlancem a zlatým praporkem, voda. Je to samostatný předmět, aby se později mohla vydat na procházku.
import * as THREE from 'three';
import type { Fyzika } from './fyzika';
import type { Mapa } from './mapa';
import { spolecne } from './svetlo';
import { barva, pevny, kvadr, slep } from './tvary';

const KAMEN = '#bdb4a1', SVETLY = '#cbc3b1', TMAVY = '#a29a8a', ZLATA = '#e0ac3a', HLADINA = 0.98, A = 1.92, B = 1.83, V = 1.25;
export const KASNA = { x: 0, z: 0.6, uhel: 0.157 };

const komoly = (r0: number, r1: number, v: number, y: number, hex: string) => barva(new THREE.CylinderGeometry(r1, r0, v, 4, 1).rotateY(Math.PI / 4).translate(0, y + v / 2, 0), hex);

export class Kasna {
  readonly skupina = new THREE.Group(); private hladina: THREE.Mesh<THREE.PlaneGeometry>; private proudy: THREE.Mesh;
  constructor(mapa: Mapa, fyzika: Fyzika) {
    const zed = (s: number, h: number, x: number, z: number) => [kvadr(s, V, h, x, V / 2, z, KAMEN), kvadr(s + 0.1, 0.13, h + 0.1, x, V - 0.02, z, SVETLY)];
    const pevne = slep(kvadr(2 * A + 0.9, 0.5, 2 * B + 0.9, 0, -0.1, 0, TMAVY), ...zed(2 * A, 0.3, 0, B - 0.15), ...zed(2 * A, 0.3, 0, -B + 0.15), ...zed(0.3, 2 * B - 0.6, A - 0.15, 0), ...zed(0.3, 2 * B - 0.6, -A + 0.15, 0),
      kvadr(2 * A - 0.4, 0.2, 2 * B - 0.4, 0, 0.72, 0, '#6f7f7c'), kvadr(0.62, 1.95, 0.62, 0, 0.98, 0, KAMEN), kvadr(0.76, 0.08, 0.76, 0, 1.92, 0, SVETLY), kvadr(0.9, 0.12, 0.9, 0, 2.02, 0, SVETLY),
      komoly(0.45, 0.17, 1, 2.08, KAMEN));
    const ozdoby = slep(barva(new THREE.CylinderGeometry(0.17, 0.12, 0.1, 8).translate(0, 3.12, 0), SVETLY), barva(new THREE.IcosahedronGeometry(0.13, 1).translate(0, 3.26, 0), SVETLY), kvadr(0.03, 0.95, 0.03, 0, 3.8, 0, '#2d3033'),
      kvadr(0.42, 0.13, 0.02, -0.1, 4.02, 0, ZLATA), kvadr(0.1, 0.2, 0.02, 0.16, 4.02, 0, ZLATA), kvadr(0.2, 0.05, 0.02, -0.08, 3.72, 0, '#2d3033'),
      ...[0, 1, 2, 3].flatMap((i) => [barva(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 8).rotateX(Math.PI / 2).translate(0, 1.6, 0.31).rotateY(i * Math.PI / 2), '#7d7668'), barva(new THREE.CylinderGeometry(0.025, 0.025, 0.2, 5).rotateX(Math.PI / 2).translate(0, 1.6, 0.4).rotateY(i * Math.PI / 2), '#3a3d40')]));
    this.skupina.add(pevny(slep(pevne, ozdoby)));
    this.skupina.position.set(KASNA.x, mapa.vyska(KASNA.x, KASNA.z), KASNA.z); this.skupina.rotation.y = KASNA.uhel; this.skupina.updateMatrixWorld(true);

    this.hladina = new THREE.Mesh(new THREE.PlaneGeometry(2 * A - 0.5, 2 * B - 0.5, 9, 9).rotateX(-Math.PI / 2), new THREE.MeshPhongMaterial({ color: '#6fb3cc', flatShading: true, shininess: 90, specular: '#9fc4d0' }));
    this.hladina.position.y = HLADINA; this.skupina.add(this.hladina);
    // Čtyři tenké proudy vody ze sloupu
    const proud = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 6 }, (_, i) => { const t = i / 5; return new THREE.Vector3(0, 1.6 - 0.66 * t * t, 0.5 + 0.62 * t); })), 7, 0.022, 4);
    const vse = new THREE.InstancedMesh(proud, new THREE.MeshPhongMaterial({ color: '#d8eef5', emissive: '#5d7f8c', transparent: true, opacity: 0.75 }), 4);
    for (let i = 0; i < 4; i++) vse.setMatrixAt(i, new THREE.Matrix4().makeRotationY(i * Math.PI / 2));
    this.proudy = vse; this.skupina.add(vse);

    const g = pevne.clone().applyMatrix4(this.skupina.matrixWorld), p = g.getAttribute('position');
    fyzika.pridejTvar(new Float32Array(p.array), Uint32Array.from({ length: p.count }, (_, i) => i));
  }
  obnov(oko: THREE.Vector3) {
    const blizko = oko.distanceToSquared(this.skupina.position) < 60 ** 2; this.proudy.visible = blizko; if (!blizko) return;
    const p = this.hladina.geometry.getAttribute('position'), t = spolecne.uCas.value;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.min(Math.hypot(Math.abs(x) - 1.12, z), Math.hypot(x, Math.abs(z) - 1.12)); p.setY(i, 0.035 * Math.sin(d * 9 - t * 7) * Math.exp(-d) + 0.012 * Math.sin(x * 4 + t * 1.7) * Math.cos(z * 5 - t)); }
    p.needsUpdate = true; this.proudy.scale.setScalar(1 + 0.02 * Math.sin(t * 11));
  }
}

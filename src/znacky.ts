// Značky misí: vykřičník nad postavou, světelné sloupy nad cíli a žluté šipky na zemi, které vedou po ulicích.
import * as THREE from 'three';
import type { Fyzika } from './fyzika';
import type { Graf } from './graf';
import type { Mapa } from './mapa';
import { barva, slep } from './tvary';

export interface Cil { x: number; z: number }
const ZLUTA = '#ffc928', SIPEK = 9, ROZESTUP = 6, CILU = 8;

export class Vykricnik {
  readonly sit = new THREE.Mesh(slep(barva(new THREE.CylinderGeometry(0.2, 0.1, 0.75, 6).translate(0, 0.62, 0), ZLUTA), barva(new THREE.IcosahedronGeometry(0.14, 0), ZLUTA)), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, depthTest: false, transparent: true }));
  constructor() { this.sit.visible = false; this.sit.renderOrder = 9; }
  // Z dálky je větší, aby šel najít přes celé náměstí.
  obnov(kde: { x: number; y: number; z: number } | null, oko: THREE.Vector3, cas: number) {
    const s = this.sit; s.visible = false; if (!kde) return;
    const d = Math.hypot(kde.x - oko.x, kde.z - oko.z); if (d > 260) return;
    s.visible = true; s.scale.setScalar(Math.min(4, Math.max(1, d / 22))); s.position.set(kde.x, kde.y + 2.35 + Math.abs(Math.sin(cas * 3)) * 0.25, kde.z); s.rotation.y = cas * 2;
  }
}

export class Sloupy {
  readonly sit: THREE.InstancedMesh;
  constructor() {
    const g = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true).translate(0, 0.5, 0), y = g.getAttribute('position'), c = new Float32Array(y.count * 4);
    for (let i = 0; i < y.count; i++) c.set([1, 0.79, 0.16, y.getY(i) > 0.5 ? 0 : 0.6], i * 4);      // nahoru se ztrácí
    g.setAttribute('color', new THREE.BufferAttribute(c, 4));
    this.sit = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }), CILU);
    this.sit.count = 0; this.sit.frustumCulled = false; this.sit.renderOrder = 3;
  }
  private m = new THREE.Matrix4();
  obnov(cile: { x: number; y: number; z: number }[], oko: THREE.Vector3) {
    this.sit.count = Math.min(CILU, cile.length); this.sit.visible = this.sit.count > 0;
    cile.slice(0, CILU).forEach((c, i) => { const d = Math.hypot(c.x - oko.x, c.z - oko.z), r = Math.min(3.5, Math.max(0.9, d / 90)); this.sit.setMatrixAt(i, this.m.makeScale(r, Math.min(60, 14 + d / 6), r).setPosition(c.x, c.y, c.z)); });
    this.sit.instanceMatrix.needsUpdate = true;
  }
}

// Cesta po ulicích k cíli. Šipky leží na zemi a ukazují prvních pár desítek metrů.
export class Trasa {
  readonly sit: THREE.InstancedMesh; kSipce: Cil | null = null; metru = 0;
  private body: number[] = []; private cil: Cil | null = null; private za = 0; private auto = false;

  constructor(private mapa: Mapa, private fyzika: Fyzika, private graf: Graf) {
    const t = new THREE.Shape([[-0.75, 0.5], [0, -0.35], [0.75, 0.5], [0.75, 0.05], [0, -0.85], [-0.75, 0.05]].map(([x, y]) => new THREE.Vector2(x * 1.15, -y * 1.5)));
    this.sit = new THREE.InstancedMesh(new THREE.ShapeGeometry(t).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: ZLUTA, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }), SIPEK);
    this.sit.count = 0; this.sit.frustumCulled = false; this.sit.renderOrder = 2;
  }
  // Nejbližší bod sítě, ze kterého se dá někam jít.
  private pobliz(c: { x: number; z: number }) { const G = this.graf; let nej = -1, d = Infinity; for (const i of G.poblizku(c.x, c.z, 90)) { const q = Math.hypot(G.x[i] - c.x, G.z[i] - c.z); if (q < d && G.dal[i].length) { d = q; nej = i; } } return nej; }
  obnov(dt: number, kde: { x: number; y: number; z: number }, cil: Cil | null, auto = false) {
    if (!cil) { this.cil = null; this.body = []; this.sit.count = 0; this.sit.visible = false; this.kSipce = null; return; }
    if (cil === this.cil && (this.za -= dt) > 0) return;
    this.za = 0.2; const G = this.graf;
    // Kudy už hráč prošel, to zahodíme. Když odbočí jinam, najde se nová cesta.
    let kde0 = 0, d0 = Infinity; this.body.slice(0, 14).forEach((b, i) => { const d = Math.hypot(G.x[b] - kde.x, G.z[b] - kde.z); if (d < d0) { d0 = d; kde0 = i; } });
    if (cil !== this.cil || d0 > 20 || auto !== this.auto) { this.auto = auto; this.body = G.cesta(this.pobliz(kde), this.pobliz(cil), 6000, auto).filter((b, i, c) => !i || G.delka(b, c[i - 1]) > 0.5); kde0 = 0; this.cil = cil; }
    this.body.splice(0, kde0);
    const cara = [{ x: kde.x, z: kde.z }, ...this.body.slice(1).map((b) => ({ x: G.x[b], z: G.z[b] })), cil], m = new THREE.Matrix4(), o = new THREE.Object3D();
    let ujeto = 0, dalsi = 4, n = 0, y = kde.y; this.kSipce = cil;
    for (let i = 1; i < cara.length; i++) {
      const a = cara[i - 1], b = cara[i], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
      for (; dalsi <= ujeto + d && n < SIPEK; dalsi += ROZESTUP) {
        const t = (dalsi - ujeto) / (d || 1), x = a.x + dx * t, z = a.z + dz * t, od = Math.max(y, this.mapa.vyska(x, z)) + 2.2;
        y = Math.max(this.mapa.vyska(x, z), od - this.fyzika.volno({ x, y: od, z }, { x: 0, y: -1, z: 0 }, 8));       // na mostě leží na mostě
        const u = Math.atan2(-dx, -dz), k = 1.2, sx = Math.sin(u), cz = Math.cos(u), sklon = Math.atan2(this.mapa.vyska(x - sx * k, z - cz * k) - this.mapa.vyska(x + sx * k, z + cz * k), 2 * k);
        o.position.set(x, y + 0.2, z); o.rotation.set(sklon, u, 0, 'YXZ'); o.updateMatrix(); this.sit.setMatrixAt(n++, m.copy(o.matrix)); if (n === 3) this.kSipce = { x, z };
      }
      ujeto += d;
    }
    this.metru = ujeto; this.sit.count = n; this.sit.visible = n > 0; this.sit.instanceMatrix.needsUpdate = true;
  }
}

// Hasiči: auto, které samo dojede po ulicích s majáky, a pět lidí, kteří z něj vyběhnou.
import * as THREE from 'three';
import type { Fyzika } from './fyzika';
import type { Mapa } from './mapa';
import { TVARY } from './mista';
import { dohromady, OBLEK, tvarHlavy, tvarNohy, tvarRuky, tvarTrupu } from './postava-tvary';
import { barva, dil, slep, tyc } from './tvary';

export const LIDI = 5;
type Bod = { x: number; z: number };

export class HasicskeAuto {
  readonly skupina = new THREE.Group(); readonly poloha = new THREE.Vector3(); uhel = 0; v = 0; jede = false; private trasa: Bod[] = []; private modre: THREE.Mesh[]; private cas = 0; private jizda = 0; private stoji = 0;
  readonly p = { r: 1.35, d: 2.4 };      // jak je auto široké, aby před ním chodci uskočili
  constructor(private mapa: Mapa, private fyzika: Fyzika) {
    this.skupina.add(dil(TVARY.hasicskeAuto()));
    this.modre = [-0.56, 0.56].map((x) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62, 1).translate(x, 2.72, -2.3), new THREE.MeshBasicMaterial({ color: '#5aa8ff', transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending })); this.skupina.add(m); return m; });
    this.skupina.visible = false;
  }
  vyjed(trasa: Bod[]) { this.trasa = trasa.slice(1); const a = trasa[0], b = trasa[1] ?? a; this.poloha.set(a.x, 0, a.z); this.uhel = Math.atan2(-(b.x - a.x), -(b.z - a.z)); this.v = 8; this.rozjed(); this.poloha.y = this.zem(a.x, a.z, this.mapa.vyska(a.x, a.z)); }
  pokracuj(trasa: Bod[]) { this.trasa = trasa.slice(1); this.v = 0; this.rozjed(); }
  private rozjed() { this.fyzika.zaparkuj('hasici'); this.jede = true; this.jizda = this.stoji = 0; this.skupina.visible = true; }
  schovej() { this.fyzika.zaparkuj('hasici'); this.jede = false; this.skupina.visible = false; this.trasa = []; }
  // Výška silnice, i když je to most.
  private zem(x: number, z: number, y: number) { return Math.max(this.mapa.vyska(x, z), y + 2 - this.fyzika.volno({ x, y: y + 2, z }, { x: 0, y: -1, z: 0 }, 4.5)); }
  // Bod na autě: x doprava, z dozadu
  bod(x: number, y: number, z: number) { const s = Math.sin(this.uhel), c = Math.cos(this.uhel); return new THREE.Vector3(this.poloha.x + x * c + z * s, this.poloha.y + y, this.poloha.z - x * s + z * c); }

  obnov(dt: number, hrac: Bod, majaky: boolean) {
    if (!this.skupina.visible) return; this.cas += dt; const p = this.poloha;
    if (this.jede) {
      this.jizda += dt; const mine = (b: Bod) => { const d = Math.hypot(b.x - p.x, b.z - p.z); return d < 6 || (d < 11 && (b.x - p.x) * Math.sin(this.uhel) + (b.z - p.z) * Math.cos(this.uhel) > 0); }; while (this.trasa.length > 1 && mine(this.trasa[0])) this.trasa.shift();
      const c = this.trasa[0]; let zbyva = c ? Math.hypot(c.x - p.x, c.z - p.z) : 0; for (let i = 1; i < this.trasa.length; i++) zbyva += Math.hypot(this.trasa[i].x - this.trasa[i - 1].x, this.trasa[i].z - this.trasa[i - 1].z);
      const s = Math.sin(this.uhel), k = Math.cos(this.uhel), r = c ? Math.atan2(-(c.x - p.x), -(c.z - p.z)) - this.uhel : 0, o = Math.atan2(Math.sin(r), Math.cos(r)), konec = !c || (this.stoji > 1.2 && zbyva < 18) || (this.trasa.length === 1 && (zbyva < 2.2 || (zbyva < 9 && Math.abs(o) > 1.1)));
      // Když stojí hráč v cestě, auto zabrzdí a počká.
      const hx = hrac.x - p.x, hz = hrac.z - p.z, vpred = -hx * s - hz * k, bok = Math.abs(hx * k - hz * s), brani = vpred > 0 && vpred < 5 + this.v * 0.9 && bok < 2 && Math.hypot(hx, hz) < 20;
      const chci = konec || brani ? 0 : Math.min(15, Math.sqrt(6 * Math.max(0.3, zbyva - 1.5)), Math.abs(o) > 0.5 ? 5 : Math.abs(o) > 0.25 ? 9 : 15); this.v += Math.max(-dt * 11, Math.min(dt * 5, chci - this.v)); this.stoji = brani ? this.stoji + dt : 0;
      this.uhel += Math.max(-1.5, Math.min(1.5, o * 3)) * dt * Math.min(1, this.v / 4); p.x -= Math.sin(this.uhel) * this.v * dt; p.z -= Math.cos(this.uhel) * this.v * dt;
      if ((konec && this.v < 0.3) || this.jizda > 75) { this.jede = false; this.v = 0; this.poloz(1); this.fyzika.zaparkuj('hasici', { x: p.x, y: p.y, z: p.z, uhel: this.uhel, sirka: 2.4, vyska: 2.8, delka: 6.5 }, true); }
    }
    if (this.jede) this.poloz(Math.min(1, dt * 12));
    this.modre.forEach((m, i) => { m.visible = majaky && (this.cas * 3.2 + i * 0.5) % 1 < 0.5; });
  }
  private poloz(k: number) {
    const p = this.poloha, s = Math.sin(this.uhel), c = Math.cos(this.uhel), a = this.zem(p.x - s * 2.1, p.z - c * 2.1, p.y), b = this.zem(p.x + s * 2.1, p.z + c * 2.1, p.y), l = this.zem(p.x - c, p.z + s, p.y), r = this.zem(p.x + c, p.z - s, p.y); p.y += ((a + b) / 2 - p.y) * k;
    const g = this.skupina; g.rotation.order = 'YXZ'; g.position.copy(p); g.rotation.y = this.uhel; g.rotation.x += (Math.atan2(a - b, 4.2) - g.rotation.x) * k; g.rotation.z += (Math.max(-0.12, Math.min(0.12, Math.atan2(r - l, 2))) - g.rotation.z) * k;
  }
}

type Pohyb = 'auto' | 'bezi' | 'strika' | 'stoji' | 'mava' | 'zpet';
interface Clen { x: number; z: number; u: number; cil: Bod & { u: number }; stav: Pohyb; faze: number; strika: boolean; ceka: number }

// Pětice hasičů se kreslí naráz: trupy, nohy, ruce a proudnice jsou každé jeden kus.
export class Ceta {
  readonly skupina = new THREE.Group(); readonly lide: Clen[]; private trupy; private nohy; private ruce; private trysky; private stiny; private o = new THREE.Object3D(); private r = new THREE.Object3D(); private m = new THREE.Matrix4();
  constructor(private mapa: Mapa) {
    const V = { ...OBLEK, vrch: '#26324a', spodek: '#26324a', boty: '#1a1a1c', vlasy: '#6d4a2d', batoh: null, cepice: null, doplnky: ['helma'] } as typeof OBLEK, pruh = (y: number) => [[0.05, 0.256, '#e8d84a'], [0.02, 0.259, '#e9ecee']].map(([v, r, h]) => barva(new THREE.CylinderGeometry(r as number, r as number, v as number, 18, 1, true).scale(1, 1, 0.8).translate(0, y, 0), h as string));
    const inst = (g: THREE.BufferGeometry, n: number) => { const s = new THREE.InstancedMesh(g, dil(g).material as THREE.Material, n); s.castShadow = s.receiveShadow = true; s.frustumCulled = false; s.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.skupina.add(s); return s; };
    this.trupy = inst(dohromady(...tvarTrupu(V), ...tvarHlavy(V), ...pruh(0.18), ...pruh(0.42)), LIDI); this.nohy = inst(dohromady(...tvarNohy(V)), LIDI * 2); this.ruce = inst(dohromady(...tvarRuky(V)), LIDI * 2);
    this.trysky = inst(slep(tyc([0, 0, 0.35], [0, 0, -0.35], 0.045, '#3a3d40'), tyc([0, 0, -0.35], [0, 0, -0.55], 0.06, '#c9281f')), LIDI);
    this.stiny = new THREE.InstancedMesh(new THREE.CircleGeometry(0.42, 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.15, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), LIDI); this.stiny.frustumCulled = false; this.stiny.renderOrder = 2; this.skupina.add(this.stiny); this.skupina.visible = false;
    this.lide = Array.from({ length: LIDI }, (_, i) => ({ x: 0, z: 0, u: 0, cil: { x: 0, z: 0, u: 0 }, stav: 'auto', faze: i, strika: i < 3, ceka: 0 }));
  }
  // Vyběhnou jeden po druhém z auta na svoje místa.
  vybehni(odkud: Bod[], kam: (Bod & { u: number })[]) { this.skupina.visible = true; this.lide.forEach((c, i) => { const a = odkud[i % odkud.length]; c.x = a.x; c.z = a.z; c.cil = kam[i]; c.stav = 'bezi'; c.ceka = i * 0.35; }); }
  vsichni(stav: Pohyb) { for (const c of this.lide) c.stav = stav; }
  zpatky(kam: Bod[]) { this.lide.forEach((c, i) => { c.stav = 'zpet'; c.ceka = i * 0.3; c.cil = { ...kam[i % kam.length], u: 0 }; }); }
  get naMistech() { return this.lide.every((c) => c.stav !== 'bezi'); }
  get vAute() { return this.lide.every((c) => c.stav === 'auto'); }
  schovej() { this.vsichni('auto'); this.skupina.visible = false; }
  // Konec proudnice, odkud teče voda
  tryska(i: number) { const c = this.lide[i], s = Math.sin(c.u), k = Math.cos(c.u); return new THREE.Vector3(c.x - s * 0.95, this.mapa.vyska(c.x, c.z) + 1.32, c.z - k * 0.95); }

  obnov(dt: number) {
    if (!this.skupina.visible) return; const { o, r, m } = this, t = performance.now() / 1000;
    this.lide.forEach((c, i) => {
      let v = 0; c.ceka -= dt; const vidi = c.stav !== 'auto' && !(c.stav === 'bezi' && c.ceka > 0);
      if ((c.stav === 'bezi' || c.stav === 'zpet') && c.ceka <= 0) { const dx = c.cil.x - c.x, dz = c.cil.z - c.z, d = Math.hypot(dx, dz), k = Math.min(d, 5 * dt); if (d < 0.15) c.stav = c.stav === 'zpet' ? 'auto' : c.strika ? 'strika' : 'stoji'; else { c.x += dx / d * k; c.z += dz / d * k; v = 5; this.otoc(c, Math.atan2(-dx, -dz), dt * 10); } } else if (vidi) this.otoc(c, c.cil.u, dt * 7);
      c.faze += dt * (v ? 11 : 0); const y = this.mapa.vyska(c.x, c.z) + 0.05, kyv = v ? Math.sin(c.faze) * 0.8 : 0, strika = c.stav === 'strika', mava = c.stav === 'mava' || (i === 3 && c.stav === 'stoji' && Math.sin(t * 0.9) > 0.2);
      o.position.set(c.x, y, c.z); o.rotation.set(0, c.u, 0); o.scale.setScalar(vidi ? 1 : 0); o.updateMatrix();
      const dej = (s: THREE.InstancedMesh, k: number, px: number, py: number, pz: number, rx: number, rz = 0) => { r.position.set(px, py, pz); r.rotation.set(rx, 0, rz); r.updateMatrix(); s.setMatrixAt(k, m.multiplyMatrices(o.matrix, r.matrix)); };
      const zatres = strika ? Math.sin(t * 40 + i) * 0.012 : 0, naklon = v ? -0.16 : strika ? 0.08 + zatres : 0; dej(this.trupy, i, 0, 0.82, 0, naklon);
      [-1, 1].forEach((s, j) => { const pravy = j === 1; dej(this.nohy, i * 2 + j, 0.11 * s, 0.84, strika ? (pravy ? -0.12 : 0.12) : 0, strika ? (pravy ? 0.35 : -0.35) : kyv * -s); dej(this.ruce, i * 2 + j, 0.28 * s, 1.42, 0, strika ? 1.25 + zatres : mava && pravy ? 2.7 : -kyv * -s * 0.9 + (v ? 0.4 : 0), strika ? -0.32 * s : mava && pravy ? 0.35 + Math.sin(t * 9 + i) * 0.35 : 0.12 * s); });
      dej(this.trysky, i, 0.02, strika ? 1.28 : -5, -0.55, 0.12); if (!strika) { r.scale.setScalar(1); }
      m.makeTranslation(c.x, y + 0.02, c.z); if (!vidi) m.scale(new THREE.Vector3(0, 0, 0)); this.stiny.setMatrixAt(i, m);
    });
    for (const s of [this.trupy, this.nohy, this.ruce, this.trysky, this.stiny]) s.instanceMatrix.needsUpdate = true;
  }
  private otoc(c: Clen, u: number, k: number) { const r = u - c.u; c.u += Math.atan2(Math.sin(r), Math.cos(r)) * Math.min(1, k); }
}

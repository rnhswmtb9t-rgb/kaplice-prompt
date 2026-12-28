// Jízda, která je vidět: prach za koly, kouř a černé čáry při smyku, voda od kol a brzdová světla.
import * as THREE from 'three';
import type { Cakance } from './cakance';
import type { Vuz } from './jizda';
import type { Mapa } from './mapa';
import { spolecne } from './svetlo';

const OBLAKU = 110, DILKU = 220, ZIVOT = 26;
const PRACH = new THREE.Color('#c9b48f'), HLINA = new THREE.Color('#d2b68c'), KOUR = new THREE.Color('#e2e3e4');
const TAM = { auto: { z: 1.22, x: [-0.72, 0.72], w: 0.17 }, motorka: { z: 0.72, x: [0], w: 0.1 }, kolo: { z: 0.52, x: [0], w: 0.05 } };

export class Stopy {
  readonly skupina = new THREE.Group(); private oblaky: THREE.InstancedMesh; private o: { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; T: number; r: number; k: number; uhel: number }[] = Array.from({ length: OBLAKU }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 9, T: 1, r: 1, k: 0, uhel: 0 }));
  private cary: THREE.Mesh; private vek = new Float32Array(DILKU).fill(99); private sila = new Float32Array(DILKU); private i = 0; private j = 0; private sype = 0; private minule: (THREE.Vector3 | null)[] = [null, null]; private tvrde = true; private zjisti = 0; private brzdy: THREE.Mesh; private pom = new THREE.Object3D(); private zijeO = false; private zijeC = false; private byl: Vuz | null = null;

  constructor(private mapa: Mapa, private cakance: Cakance, private jeHlina: (x: number, z: number) => boolean) {
    const k = document.createElement('canvas'); k.width = k.height = 64; const c = k.getContext('2d')!;
    for (let n = 0; n < 16; n++) { const a = n * 2.4, d = 13 * Math.sqrt(n / 16), x = 32 + Math.cos(a) * d, y = 32 + Math.sin(a) * d, r = 10 + (n * 7 % 6), g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,255,255,.34)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }
    const g = new THREE.PlaneGeometry(1, 1); g.setAttribute('kryti', new THREE.InstancedBufferAttribute(new Float32Array(OBLAKU), 1));
    const m = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(k), transparent: true, depthWrite: false });
    m.onBeforeCompile = (s) => { s.uniforms.uNoc = spolecne.uNoc; s.vertexShader = 'attribute float kryti; varying float vK;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvK = kryti;'); s.fragmentShader = 'varying float vK; uniform float uNoc;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'diffuseColor.a *= vK; outgoingLight *= 1.0 - 0.75 * uNoc;\n#include <opaque_fragment>'); };
    this.oblaky = new THREE.InstancedMesh(g, m, OBLAKU); this.oblaky.setColorAt(0, PRACH); this.oblaky.frustumCulled = false; this.oblaky.renderOrder = 4; this.oblaky.visible = false;
    const t = new THREE.BufferGeometry(), ix: number[] = []; t.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DILKU * 12), 3)); t.setAttribute('color', new THREE.BufferAttribute(new Float32Array(DILKU * 16), 4)); for (let q = 0; q < DILKU; q++) ix.push(q * 4, q * 4 + 2, q * 4 + 1, q * 4 + 1, q * 4 + 2, q * 4 + 3); t.setIndex(ix);
    this.cary = new THREE.Mesh(t, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5, side: THREE.DoubleSide })); this.cary.frustumCulled = false; this.cary.renderOrder = 1; this.cary.visible = false;
    this.brzdy = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#ff3020' })); this.brzdy.visible = false; this.skupina.add(this.oblaky, this.cary);
  }
  // Přidá obláček. Volají ho i jezdci na závodní dráze.
  oblak(x: number, y: number, z: number, druh: 'prach' | 'hlina' | 'kour', r = 1, k = 1) {
    const i = this.i++ % OBLAKU, q = this.o[i], n = () => Math.random() - 0.5; Object.assign(q, { x: x + n() * 0.3, y: y + 0.12 * r, z: z + n() * 0.3, vx: n() * 0.7, vy: 0.35 + Math.random() * 0.5, vz: n() * 0.7, t: 0, T: (druh === 'kour' ? 1.1 : 0.9) + Math.random() * 0.5, r: r * (0.8 + Math.random() * 0.5), k: Math.min(1, k * (druh === 'kour' ? 1.1 : 1.25)), uhel: Math.random() * 6.28 });
    this.oblaky.setColorAt(i, druh === 'kour' ? KOUR : druh === 'hlina' ? HLINA : PRACH); this.oblaky.instanceColor!.needsUpdate = true; this.zijeO = true;
  }
  private cara(k: number, x: number, z: number, w: number, sila: number) {
    const b = this.minule[k], p = new THREE.Vector3(x, this.mapa.vyska(x, z) + 0.015, z); if (!b) { this.minule[k] = p; return; } const dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz); if (d < 0.22) return; this.minule[k] = p; if (d > 3) return;
    const n = this.j++ % DILKU, P = this.cary.geometry.getAttribute('position') as THREE.BufferAttribute, ux = -dz / d * w / 2, uz = dx / d * w / 2; [[b, 1], [b, -1], [p, 1], [p, -1]].forEach(([q, s], i) => { const v = q as THREE.Vector3; P.setXYZ(n * 4 + i, v.x + ux * (s as number), v.y, v.z + uz * (s as number)); }); P.needsUpdate = true; this.vek[n] = 0; this.sila[n] = sila; this.zijeC = true;
  }
  private svetla(a: Vuz) {
    this.brzdy.removeFromParent(); const v = a.typ === 'auto' ? [[-0.6, 0.66, 1.93, 0.24, 0.09], [0.6, 0.66, 1.93, 0.24, 0.09]] : a.typ === 'motorka' ? [[0, 1.0, 1.112, 0.08, 0.03]] : [[0, 0.86, 0.292, 0.045, 0.025]], g = new THREE.BufferGeometry(), p: number[] = [];
    for (const [x, y, z, s, h] of v) p.push(...[[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].flatMap(([q, r]) => [x + q * s / 2, y + r * h / 2, z - Math.abs(x + q * s / 2) * (a.typ === 'auto' ? 0.1 : 0)]));
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); this.brzdy.geometry.dispose(); this.brzdy.geometry = g; a.model.telo.add(this.brzdy);
  }
  obnov(dt: number, a: Vuz | null, plyn: number, smyk: boolean, oko: THREE.Camera) {
    if (a && this.brzdy.parent !== a.model.telo) this.svetla(a); if (a !== this.byl) { this.byl = a; this.minule = [null, null]; }
    this.brzdy.visible = !!a && ((plyn < -0.05 && a.v.v > 0.4) || (smyk && Math.abs(a.v.v) > 0.5) || (plyn === 0 && Math.abs(a.v.v) < 0.3));
    if (a && dt) {
      const { x, y, z } = a.v.kde, u = a.v.otoceni.y, s = Math.sin(u), c = Math.cos(u), q = TAM[a.typ], v = Math.abs(a.v.v), rychle = Math.hypot(v, a.v.bok); if ((this.zjisti -= dt) < 0) { this.zjisti = 0.15; this.tvrde = !this.jeHlina(x, z); }
      const klouze = a.v.naZemi && !a.v.veVode && ((Math.abs(a.v.bok) > 1.5 && rychle > 4) || (plyn < -0.05 && a.v.v > 7) || (smyk && v > 3)), kola = q.x.map((b) => [x + s * q.z + c * b, z + c * q.z - s * b]);
      if (klouze && this.tvrde && a.typ !== 'kolo') kola.forEach(([kx, kz], k) => this.cara(k, kx, kz, q.w, Math.min(0.62, 0.25 + Math.abs(a.v.bok) * 0.08))); else this.minule = [null, null];
      this.sype -= dt; for (let n = 0; a.v.naZemi && this.sype < 0 && n < 5; n++) {
        const [kx, kz] = kola[Math.floor(Math.random() * kola.length)]; let za = 0.055;
        if (a.v.veVode && v > 1) { za = 0.09; this.cakance.strik(kx, y + 0.35, kz, Math.min(0.5, 0.1 + v * 0.05), 0.2); }
        else if (!this.tvrde && rychle > 3.5) { za = 0.42 / rychle; this.oblak(kx, y, kz, 'hlina', (a.typ === 'auto' ? 1.1 : 0.75) * Math.min(1.4, 0.5 + rychle / 14), Math.min(0.9, 0.2 + rychle / 18)); }
        else if (klouze && this.tvrde && a.typ !== 'kolo') this.oblak(kx, y, kz, 'kour', 0.9, Math.min(1, 0.35 + Math.abs(a.v.bok) * 0.12)); else { this.sype = 0; break; } this.sype += za;
      }
    }
    this.kresli(dt, oko);
  }
  private kresli(dt: number, oko: THREE.Camera) {
    this.oblaky.visible = this.zijeO; if (this.zijeO) {
      this.zijeO = false; const K = this.oblaky.geometry.getAttribute('kryti') as THREE.InstancedBufferAttribute, p = this.pom;
      this.o.forEach((q, i) => { q.t += dt; const f = q.t / q.T; if (f < 1) { this.zijeO = true; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.vy *= 1 - dt * 1.2; p.quaternion.copy(oko.quaternion); p.rotateZ(q.uhel + q.t * 0.4); p.position.set(q.x, q.y, q.z); p.scale.setScalar(q.r * (0.5 + 1.5 * Math.sqrt(f))); K.setX(i, q.k * Math.min(1, f * 8) * (1 - f) ** 1.3); } else p.scale.setScalar(0); p.updateMatrix(); this.oblaky.setMatrixAt(i, p.matrix); });
      this.oblaky.instanceMatrix.needsUpdate = K.needsUpdate = true;
    }
    this.cary.visible = this.zijeC; if (this.zijeC && dt) { this.zijeC = false; const C = this.cary.geometry.getAttribute('color') as THREE.BufferAttribute; for (let n = 0; n < DILKU; n++) { this.vek[n] += dt; const a = this.vek[n] < ZIVOT ? this.sila[n] * Math.min(1, (ZIVOT - this.vek[n]) / 8) : 0; if (a) this.zijeC = true; for (let i = 0; i < 4; i++) C.setXYZW(n * 4 + i, 0.04, 0.04, 0.045, a); } C.needsUpdate = true; }
  }
}

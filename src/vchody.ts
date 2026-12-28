// Vchody do budov: svítící rám kolem dveří a nad ním cedulka se jménem, aby bylo z dálky poznat, kam se dá vejít.
import * as THREE from 'three';
import type { Fyzika } from './fyzika';
import type { Mapa } from './mapa';
import { barva } from './tvary';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export interface Vchod { id: string; jmeno: string; x: number; z: number; u: number; plus?: number }
const NEJVIC = 14, DOHLED = 62, SLOUPCU = 5, BUNKA = [400, 88], ZELENA = '#3ddc84', SIRKA = 2.7;

export class Vchody {
  readonly skupina = new THREE.Group(); private ramy: THREE.InstancedMesh; private cedule: THREE.InstancedMesh; private o = new THREE.Object3D(); private za = 0; private blizko: { v: Vchod; i: number; d: number; s: number }[] = [];
  private zmereno = new Map<string, { x: number; y: number; z: number }>();
  constructor(private dvere: Vchod[], private mapa: Mapa, private fyzika: Fyzika) {
    this.skupina.userData.bezOdrazu = true;      // v zrcadle hotelu by mátly
    // Rám ze tří trámků a závěs světla, který se směrem nahoru ztrácí
    const kus = (s: number, v: number, h: number, x: number, y: number) => { const g = barva(new THREE.BoxGeometry(s, v, h).translate(x, y, 0), ZELENA); return g; };
    const ram = mergeGeometries([kus(0.09, 2.5, 0.09, -0.83, 1.25), kus(0.09, 2.5, 0.09, 0.83, 1.25), kus(1.75, 0.09, 0.09, 0, 2.5)].map((g) => { g.deleteAttribute('uv'); return g; }))!;
    const zaves = new THREE.PlaneGeometry(1.57, 2.4, 1, 6).translate(0, 1.2, 0.02).toNonIndexed(), p = zaves.getAttribute('position'), c = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++) c.set([0.24, 0.86, 0.52, 0.42 * Math.max(0, 1 - p.getY(i) / 2.4) ** 1.6 + 0.03], i * 4); zaves.setAttribute('color', new THREE.BufferAttribute(c, 4)); zaves.deleteAttribute('uv');
    const r = ram.index ? ram.toNonIndexed() : ram, rc = r.getAttribute('color'), f = new Float32Array(rc.count * 4), k = new THREE.Color(ZELENA); for (let i = 0; i < rc.count; i++) f.set([k.r, k.g, k.b, 0.95], i * 4); r.setAttribute('color', new THREE.BufferAttribute(f, 4)); for (const g of [r, zaves]) for (const j of Object.keys(g.attributes)) if (!['position', 'color'].includes(j)) g.deleteAttribute(j);
    this.ramy = new THREE.InstancedMesh(mergeGeometries([r, zaves])!, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), NEJVIC);
    // Cedulky jsou všechny na jednom obrázku
    const radku = Math.ceil(dvere.length / SLOUPCU), platno = document.createElement('canvas'), [bw, bh] = BUNKA; platno.width = SLOUPCU * bw; platno.height = radku * bh; const q = platno.getContext('2d')!; q.textBaseline = 'middle'; q.lineJoin = q.lineCap = 'round';
    dvere.forEach((d, i) => {
      const x = (i % SLOUPCU) * bw, y = Math.floor(i / SLOUPCU) * bh; let px = 40; do q.font = `700 ${px}px system-ui, "Segoe UI", Roboto, sans-serif`; while (q.measureText(d.jmeno).width > bw - 116 && --px > 18);
      const s = Math.min(bw - 8, q.measureText(d.jmeno).width + 106), l = x + (bw - s) / 2; q.fillStyle = '#14392a'; q.beginPath(); q.roundRect(l, y + 5, s, bh - 10, 30); q.fill(); q.strokeStyle = '#8df0ba'; q.lineWidth = 5; q.stroke();
      // obrázek dveří se šipkou dovnitř
      const a = l + 24, b = y + bh / 2; q.lineWidth = 5; q.strokeStyle = '#fff'; q.beginPath(); q.moveTo(a + 16, b - 21); q.lineTo(a + 38, b - 21); q.lineTo(a + 38, b + 21); q.lineTo(a + 16, b + 21); q.stroke(); q.beginPath(); q.moveTo(a, b); q.lineTo(a + 24, b); q.moveTo(a + 14, b - 10); q.lineTo(a + 25, b); q.lineTo(a + 14, b + 10); q.stroke();
      q.fillStyle = '#fff'; q.fillText(d.jmeno, l + 78, y + bh / 2 + 2);
    });
    const t = new THREE.CanvasTexture(platno); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2;
    const g = new THREE.PlaneGeometry(SIRKA, SIRKA * bh / bw); g.setAttribute('bunka', new THREE.InstancedBufferAttribute(new Float32Array(NEJVIC * 2), 2)); g.setAttribute('sila', new THREE.InstancedBufferAttribute(new Float32Array(NEJVIC), 1));
    const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false });
    m.onBeforeCompile = (s) => { s.vertexShader = 'attribute vec2 bunka; attribute float sila; varying float vSila;\n' + s.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>\nvMapUv = (uv + vec2(bunka.x, ${(radku - 1).toFixed(1)} - bunka.y)) / vec2(${SLOUPCU.toFixed(1)}, ${radku.toFixed(1)}); vSila = sila;`).replace('#include <project_vertex>', '#include <project_vertex>\nvec4 bliz = projectionMatrix * vec4(mvPosition.xyz * (1.0 - 1.7 / max(3.0, length(mvPosition.xyz))), 1.0); gl_Position.z = bliz.z / bliz.w * gl_Position.w;      // cedulka se nezařízne do zdi'); s.fragmentShader = 'varying float vSila;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'diffuseColor.a *= vSila;\n#include <opaque_fragment>'); };
    this.cedule = new THREE.InstancedMesh(g, m, NEJVIC); this.cedule.renderOrder = 6; this.ramy.renderOrder = 4;
    for (const s of [this.ramy, this.cedule]) { s.frustumCulled = false; s.count = 0; s.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.skupina.add(s); }
  }
  // Dveře jsou na nejbližší zdi za rohožkou. Změří se, až když je hráč blízko a okolí je načtené.
  private stena(v: Vchod) {
    let m = this.zmereno.get(v.id); if (m) return m; const y = this.mapa.vyska(v.x, v.z) + (v.plus ?? 0), sx = Math.sin(v.u), sz = Math.cos(v.u), d = this.fyzika.volno({ x: v.x, y: y + 1.1, z: v.z }, { x: sx, y: 0, z: sz }, 2.4), k = d < 2.3 ? d - 0.1 : 0.55;
    m = { x: v.x + sx * k, y, z: v.z + sz * k }; if (d < 2.3) this.zmereno.set(v.id, m); return m;
  }
  // smi = false (běží mise): dveře jsou jen zašedlé, dovnitř se teď nejde
  obnov(dt: number, oko: THREE.PerspectiveCamera, je: boolean, smi: boolean) {
    this.skupina.visible = je; if (!je) return; const p = oko.position;
    if ((this.za -= dt) < 0) { this.za = 0.25; this.blizko = this.dvere.map((v, i) => ({ v, i, d: Math.hypot(v.x - p.x, v.z - p.z), s: 0 })).filter((q) => q.d < DOHLED).sort((a, b) => a.d - b.d).slice(0, NEJVIC); }
    const o = this.o, B = this.cedule.geometry.getAttribute('bunka') as THREE.InstancedBufferAttribute, S = this.cedule.geometry.getAttribute('sila') as THREE.InstancedBufferAttribute, cas = performance.now() / 1000, sila = smi ? 1 : 0.35;
    this.blizko.forEach((q, n) => {
      const m = this.stena(q.v), d = Math.hypot(m.x - p.x, m.z - p.z); o.position.set(m.x, m.y, m.z); o.rotation.set(0, q.v.u, 0); o.scale.setScalar(1); o.updateMatrix(); this.ramy.setMatrixAt(n, o.matrix);
      const k = Math.min(2.6, Math.max(0.85, d / 13)), ven = 0.35; o.position.set(m.x - Math.sin(q.v.u) * ven, m.y + 2.95 + 0.3 * (k - 0.85) + Math.sin(cas * 2 + q.i) * 0.05, m.z - Math.cos(q.v.u) * ven); o.quaternion.copy(oko.quaternion); o.scale.setScalar(k); o.updateMatrix(); this.cedule.setMatrixAt(n, o.matrix); o.rotation.set(0, 0, 0);
      B.setXY(n, q.i % SLOUPCU, Math.floor(q.i / SLOUPCU)); S.setX(n, sila * Math.min(1, (DOHLED - d) / 12));
    });
    this.ramy.count = this.cedule.count = this.blizko.length; (this.ramy.material as THREE.MeshBasicMaterial).opacity = smi ? 0.82 + 0.18 * Math.sin(cas * 3) : 0.25; this.ramy.instanceMatrix.needsUpdate = this.cedule.instanceMatrix.needsUpdate = B.needsUpdate = S.needsUpdate = true;
  }
}

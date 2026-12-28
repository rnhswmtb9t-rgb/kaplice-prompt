// Stavebnice vnitřku: podlaha, stěny, nábytek s překážkami, nápisy, lidé a místa, u kterých se dá něco udělat.
// Každá místnost má vlastní scénu, takže se uvnitř nekreslí celé město. Pro fyziku stojí vysoko nad mapou, aby se s ničím nepotkala.
import * as THREE from 'three';
import { Figurka } from './figurka';
import type { Fyzika } from './fyzika';
import type { Mapa } from './mapa';
import { barva, slep, zblizka } from './tvary';
import { zatky } from './zatky';
import { kus, mapaStinu, rozsvit, type Svetlost } from './vnitrni';

export type Tvar = THREE.BufferGeometry;
export interface Misto { x: number; z: number; r: number; text: () => string | null; udelej: () => void; w?: number; otoc?: number }      // w = jak je místo široké (třeba podél regálu)
export interface Nekdo { f: Figurka; jmeno: string; hlas: number; hlasky: string[]; dal: number }
export const PATRO = 400, VYSKA_STEN = 3.1;
// vyska = jak vysoké jsou stěny, odstup = jak daleko stojí kamera, okraj = jak blízko k zadní stěně smí kamera mířit, svetla = [slunce, nebe], když má být uvnitř jiné světlo
export interface Nastaveni { dlazdice?: number; vyska?: number; odstup?: number; okraj?: number; bezDveri?: boolean; svetla?: [string, number, string, string, number] }

// Cedulka s textem na obrázku
export function cedulka(text: string, w: number, v: number, pozadi: string, pismo: string) {
    const p = document.createElement('canvas'), k = 256 / Math.max(w, v) * (w > 1.5 ? 1.6 : 1), radky = text.split('\n'); p.width = Math.round(w * k); p.height = Math.round(v * k); const c = p.getContext('2d')!; c.fillStyle = pozadi; c.fillRect(0, 0, p.width, p.height);
    c.fillStyle = pismo; c.textAlign = 'center'; c.textBaseline = 'middle'; const vel = p.height / radky.length * 0.68; c.font = `800 ${vel}px system-ui, sans-serif`; radky.forEach((r, i) => c.fillText(r, p.width / 2, p.height * (i + 0.54) / radky.length, p.width * 0.9));
    const t = new THREE.CanvasTexture(p); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.Mesh(new THREE.PlaneGeometry(w, v), new THREE.MeshLambertMaterial({ map: t }));
}
export class Pokoj {
  readonly scena = new THREE.Scene(); readonly skupina = new THREE.Group(); readonly mista: Misto[] = []; readonly prichody: Record<string, { x: number; z: number; u: number }> = {}; readonly odstup: number; readonly okraj: number; readonly lide: Nekdo[] = [];
  readonly svetlost: Svetlost;      // stíny pod nábytkem a lampy
  private kusy: Tvar[] = []; private pevne: Tvar[] = []; private zem = { vyska: () => PATRO } as unknown as Mapa;

  // stred = kam se místnost na mapě „pověsí“, s × h = šířka a hloubka. Dveře jsou v přední stěně (k +z) v místě dvere.
  constructor(readonly stred: { x: number; z: number }, readonly s: number, readonly h: number, readonly dvere: number, barvy: { podlaha: string; spara: string; stena: string; pas: string; pozadi: string }, nast: Nastaveni | number = {}) {
    const n0: Nastaveni = typeof nast === 'number' ? { dlazdice: nast } : nast, dlazdice = n0.dlazdice ?? 1, VS = n0.vyska ?? VYSKA_STEN, [sb, ss, nb, nz, ns] = n0.svetla ?? ['#fff1dc', 1.55, '#fff8ee', '#cdb79c', 2.1]; this.odstup = n0.odstup ?? 8.5; this.okraj = n0.okraj ?? (s > 20 ? 4.5 : 1.5);
    zblizka.ano = true; const lamp = Math.max(1, Math.min(6, Math.round(s / 3.6))); this.svetlost = { stred, s, h, stin: null, lampy: Array.from({ length: lamp }, (_, i) => [(i + 0.5) * s / lamp - s / 2, Math.min(VS, 3.4) - 0.55, -h * (i % 2 ? 0.05 : 0.22), 0.62 * Math.min(1, ns / 2.1) ** 1.5]) };
    this.scena.background = new THREE.Color(barvy.pozadi); this.scena.fog = new THREE.Fog('#fff', 900, 1500);
    const slunce = new THREE.DirectionalLight(sb, ss), nebe = new THREE.HemisphereLight(nb, nz, ns), k = Math.max(s, h) / 2 + 2, c = slunce.shadow;
    slunce.position.set(stred.x + 5, PATRO + 17, stred.z + 8); slunce.target.position.set(stred.x, PATRO, stred.z); slunce.castShadow = true; c.mapSize.set(1024, 1024); c.bias = -0.0013; Object.assign(c.camera, { left: -k, right: k, top: k, bottom: -k, near: 2, far: 45 }); c.camera.updateProjectionMatrix();
    this.skupina.position.set(stred.x, PATRO, stred.z); this.scena.add(slunce, slunce.target, nebe, this.skupina);
    // Podlaha z dlaždic nebo prken, kolem tenký sokl
    const zem: Tvar[] = [barva(new THREE.BoxGeometry(s + 0.4, 0.3, h + 0.4).translate(0, -0.16, 0), barvy.spara)];
    for (let i = 0; i < Math.round(s / dlazdice); i++) zem.push(barva(new THREE.PlaneGeometry(dlazdice - 0.03, h - 0.02).rotateX(-Math.PI / 2).translate(-s / 2 + (i + 0.5) * dlazdice, 0, 0), i % 2 ? barvy.podlaha : `#${new THREE.Color(barvy.podlaha).multiplyScalar(0.94).getHexString()}`));
    if (dlazdice >= 1) for (let i = 1; i < h; i++) zem.push(barva(new THREE.PlaneGeometry(s, 0.03).rotateX(-Math.PI / 2).translate(0, 0.004, -h / 2 + i), barvy.spara));
    // Stěny jsou vidět jen zevnitř. Kamera tak kouká dovnitř i přes přední stěnu, jako do domečku pro panenky.
    const steny: Tvar[] = [];
    for (const [u, w, d] of [[0, s, h / 2], [Math.PI, s, h / 2], [Math.PI / 2, h, s / 2], [-Math.PI / 2, h, s / 2]]) for (const [y, v, hex, o] of [[VS / 2, VS, barvy.stena, 0], [0.5, 1, barvy.pas, 0.01], [0.06, 0.12, barvy.spara, 0.02], [1.02, 0.05, barvy.spara, 0.02]] as const) steny.push(barva(new THREE.PlaneGeometry(w, v).translate(0, y, -d + o).rotateY(u), hex));
    if (!n0.bezDveri) for (const [x, w, v, y, hex, o] of [[dvere, 1.7, 2.4, 1.2, '#4c4740', 0.03], [dvere, 1.5, 2.25, 1.13, '#bfe0ea', 0.04], [dvere, 0.06, 2.25, 1.13, '#4c4740', 0.05]] as const) steny.push(barva(new THREE.PlaneGeometry(w, v).rotateY(Math.PI).translate(x, y, h / 2 - o), hex));
    const m = kus(slep(...zem), 'podlaha', dlazdice), n = kus(slep(...steny), 'stena'); this.skupina.add(m, n);
    this.dej(slep(barva(new THREE.BoxGeometry(1.7, 0.025, 1).translate(0, 0.012, 0), '#5b4a3a'), barva(new THREE.BoxGeometry(1.5, 0.03, 0.8).translate(0, 0.012, 0), '#8a7458')), dvere, h / 2 - 0.7);
    this.pevne.push(new THREE.BoxGeometry(s + 6, 1, h + 6).translate(0, -0.5, 0)); for (const [x, z, a, b] of [[-s / 2 - 0.5, 0, 1, h + 2], [s / 2 + 0.5, 0, 1, h + 2], [0, -h / 2 - 0.5, s + 2, 1], [0, h / 2 + 0.5, s + 2, 1]]) this.pevne.push(new THREE.BoxGeometry(a, 5, b).translate(x, 2.5, z));
  }
  // Dá kus nábytku na místo. prekazka = šířka, výška a hloubka toho, čím se nedá projít.
  dej(g: Tvar, x: number, z: number, otoc = 0, prekazka?: [number, number, number]) {
    const m = new THREE.Matrix4().makeRotationY(otoc).setPosition(x, 0, z); this.kusy.push(g.applyMatrix4(m)); if (prekazka) this.pevne.push(new THREE.BoxGeometry(...prekazka).translate(0, prekazka[1] / 2, 0).applyMatrix4(m));
  }
  // Nápis na stěně nebo nad regálem. u = kam se dívá (0 = k hráči u dveří).
  napis(text: string, x: number, y: number, z: number, w: number, v: number, pozadi: string, pismo: string, u = 0) {
    const m = cedulka(text, w, v, pozadi, pismo); m.position.set(x, y, z); m.rotation.y = u; this.skupina.add(m); return m;
  }
  clovek(kdo: { jmeno: string; hlas?: number; hlasky: string[]; obleceni: object; dal?: number }, x: number, z: number, u: number) {
    const n: Nekdo = { f: new Figurka(this.scena, this.zem, { x: this.stred.x + x, z: this.stred.z + z, u }, { batoh: null, ...kdo.obleceni }), jmeno: kdo.jmeno, hlas: kdo.hlas ?? 200, hlasky: kdo.hlasky, dal: kdo.dal ?? 0 }; this.lide.push(n); this.pevne.push(new THREE.BoxGeometry(0.5, 1.8, 0.5).translate(x, 0.9, z)); return n;
  }
  misto(x: number, z: number, r: number, text: string | (() => string | null), udelej: () => void, w = 0, otoc = 0) { this.mista.push({ x, z, r, text: typeof text === 'string' ? () => text : text, udelej, w, otoc }); }
  // Překážka bez vzhledu, třeba schod nebo postel. y = od jaké výšky.
  zed(x: number, z: number, a: number, v: number, b: number, y = 0) { this.pevne.push(new THREE.BoxGeometry(a, v, b).translate(x, y + v / 2, z)); }
  // Všechno slepí do jednoho kusu a řekne fyzice, kudy se neprojde.
  hotovo(fyzika?: Fyzika, zacpat = false) {
    if (zacpat) this.pevne.push(...zatky(this.pevne, this.s, this.h, this.dvere));
    zblizka.ano = false; const vse = slep(...this.kusy); this.svetlost.stin = mapaStinu(vse, this.s, this.h); this.skupina.add(kus(vse, 'veci')); const b: number[] = [], n: number[] = [];
    for (const g of this.pevne) { const o = b.length / 3, a = g.getAttribute('position'), i = g.getIndex()!; for (let k = 0; k < a.count; k++) b.push(a.getX(k) + this.stred.x, a.getY(k) + PATRO, a.getZ(k) + this.stred.z); for (let k = 0; k < i.count; k++) n.push(i.getX(k) + o); }
    fyzika?.pridejTvar(new Float32Array(b), new Uint32Array(n)); this.kusy = this.pevne = [];
  }
  // Místo obvyklých světel u stropu lampy tam, kde v místnosti opravdu visí. x, výška, z a síla
  lampy(...l: [number, number, number, number][]) { this.svetlost.lampy = l.slice(0, 6); }
  rozsvit() { rozsvit(this.svetlost, PATRO); }
  uvnitr(p: { x: number; z: number }) { return { x: p.x - this.stred.x, z: p.z - this.stred.z }; }
}

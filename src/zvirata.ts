// Drobný život ve městě: holubi, vlaštovky, motýli, kachny, kočky, psi na vodítku a v noci světlušky.
// Všechno je z pár malých tvarů, které se kreslí najednou na mnoha místech. Kde co žije, je v data/zvirata.json.
import * as THREE from 'three';
import data from '../data/zvirata.json';
import type { Chodci, Chodec } from './chodci';
import type { Fyzika } from './fyzika';
import type { Mapa } from './mapa';
import { ocaruj } from './svetlo';
import { hladka, slep } from './tvary';
import { pohled, vidi } from './vidi';
import { haf, mnau, tleskotKridel } from './zvuky';

// Jako barva() v tvary.ts, ale nechá tvaru oblé stínování
const barva = (g: THREE.BufferGeometry, hex: string, sviti = false) => { const o = g.index ? g.toNonIndexed() : g, n = o.getAttribute('position').count, c = new Uint8Array(n * 4), h = parseInt(hex.slice(1), 16); for (let i = 0; i < n; i++) c.set([h >> 16, (h >> 8) & 255, h & 255, sviti ? 0 : 255], i * 4); o.setAttribute('color', new THREE.BufferAttribute(c, 4, true)); o.deleteAttribute('uv'); return o; };
const B = '#ffffff', nah = (a: number, b: number) => a + Math.random() * (b - a), vyber = <X>(a: X[]) => a[Math.floor(Math.random() * a.length)], mez = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const el = (r: number, s: [number, number, number], x: number, y: number, z: number, hex: string, d = 2) => barva(new THREE.IcosahedronGeometry(r, d).scale(...s).translate(x, y, z), hex);
const roura = (r0: number, r1: number, d: number, x: number, y: number, z: number, rx: number, hex: string) => barva(new THREE.CylinderGeometry(r1, r0, d, 8).translate(0, d / 2, 0).rotateX(rx).translate(x, y, z), hex);

// Pták: měří přes 30 cm, kouká k −z. Křídlo je zvlášť a roste od těla do strany.
const PTAK = () => slep(el(0.1, [0.75, 0.75, 1.45], 0, 0, 0, B, 1), el(0.052, [1, 1.1, 1], 0, 0.085, -0.14, '#dfe3ea', 1), el(0.05, [0.9, 1.3, 0.9], 0, 0.045, -0.115, '#cfe0d8', 1), barva(new THREE.ConeGeometry(0.014, 0.045, 5).rotateX(-Math.PI / 2).translate(0, 0.08, -0.205), '#6a5a4a'), barva(new THREE.BoxGeometry(0.085, 0.014, 0.15).rotateX(0.12).translate(0, 0, 0.19), '#b9bfc9'));
const KRIDLO = () => { const s = new THREE.Shape(); s.moveTo(0, -0.085); s.quadraticCurveTo(0.12, -0.13, 0.3, -0.02); s.quadraticCurveTo(0.24, 0.05, 0.13, 0.07); s.lineTo(0, 0.075); return barva(new THREE.ShapeGeometry(s, 5).rotateX(-Math.PI / 2), '#e4e7ec'); };
const KACHNA = () => slep(el(0.17, [0.8, 0.62, 1.4], 0, 0.03, 0.02, '#8a7460'), el(0.13, [1.06, 0.62, 1.25], 0, 0.075, 0.06, '#a08a72'), el(0.085, [0.85, 1.5, 0.85], 0, 0.14, -0.19, '#2f6a4a', 1), el(0.078, [0.95, 0.95, 1.12], 0, 0.245, -0.215, '#2f6a4a'), barva(new THREE.CylinderGeometry(0.058, 0.062, 0.02, 10).translate(0, 0.11, -0.185), '#f1efe6'), barva(new THREE.BoxGeometry(0.055, 0.02, 0.09).translate(0, 0.228, -0.325), '#e3a92f'), barva(new THREE.ConeGeometry(0.06, 0.13, 6).rotateX(1.9).translate(0, 0.1, 0.27), '#efece2'), ...[-1, 1].map((q) => el(0.011, [1, 1, 1], q * 0.062, 0.262, -0.25, '#1d1c1c', 0)));
// Pes a kočka mají stejné nohy a ocas, liší se tělem. Bílou barvu dostane každý svou.
const PES = () => slep(el(0.15, [0.78, 0.82, 1.5], 0, 0.44, 0.02, B), el(0.14, [0.82, 0.95, 0.9], 0, 0.45, -0.14, B), roura(0.09, 0.075, 0.2, 0, 0.5, -0.2, -0.75, B), el(0.105, [0.95, 0.95, 1.05], 0, 0.68, -0.33, B), el(0.062, [0.85, 0.75, 1.35], 0, 0.655, -0.43, '#f3ead9'), el(0.022, [1.2, 0.9, 0.9], 0, 0.675, -0.515, '#26201d', 1),
  barva(new THREE.TorusGeometry(0.092, 0.017, 6, 14).rotateX(Math.PI / 2 - 0.75).translate(0, 0.575, -0.262), '#c8402f'), ...[-1, 1].flatMap((q) => [el(0.055, [0.42, 1.35, 0.85], q * 0.1, 0.675, -0.3, '#b3a695', 1), el(0.015, [1, 1.1, 0.8], q * 0.047, 0.71, -0.418, '#1f1a18', 1)]), el(0.1, [0.7, 0.55, 1.1], 0, 0.375, -0.06, '#f3ead9'));
const KOCKA = () => slep(el(0.15, [0.66, 0.74, 1.45], 0, 0.42, 0.03, B), el(0.115, [0.85, 1, 0.85], 0, 0.45, -0.15, B), el(0.11, [1.02, 0.9, 0.95], 0, 0.62, -0.26, B), el(0.045, [1.15, 0.75, 0.8], 0, 0.585, -0.345, '#f7f2e8', 1), el(0.013, [1.2, 0.8, 0.8], 0, 0.605, -0.38, '#d9808a', 0), ...[-1, 1].flatMap((q) => [barva(new THREE.ConeGeometry(0.045, 0.095, 4).rotateY(0.785).rotateZ(-q * 0.22).translate(q * 0.065, 0.735, -0.25), B), el(0.02, [1, 1.15, 0.6], q * 0.045, 0.64, -0.352, '#c9d84a', 1), el(0.011, [0.6, 1.5, 0.6], q * 0.046, 0.64, -0.363, '#171614', 0)]));
const NOHA = () => slep(roura(0.032, 0.05, 0.36, 0, -0.36, 0, 0, B), el(0.043, [0.95, 0.6, 1.25], 0, -0.355, -0.015, B, 1)), OCAS = () => slep(roura(0.036, 0.026, 0.17, 0, 0, 0, 0.55, B), roura(0.027, 0.014, 0.17, 0, 0.143, 0.088, 0.15, B));

type Vec = { x: number; y: number; z: number };
interface Letec extends Vec { u: number; stav: 'zem' | 'let' | 'sedá'; ceka: number; faze: number; dx: number; dz: number; r: number; v: number; smer: number; mava: number }
interface Motyl extends Vec { u: number; faze: number; dx: number; dy: number; dz: number; ceka: number; je: boolean }
interface Ctvernozec extends Vec { u: number; v: number; faze: number; sedi: number; barva: THREE.Color; ocas: number; tx: number; tz: number; ceka: number; kocka: boolean; je: boolean; doma: { x: number; z: number } | null; pan: Chodec | null; ticho: number; utika: number }
export interface OkoliZvirat { h: { poloha: THREE.Vector3; rychlost: number }; vuz: { poloha: THREE.Vector3; v: number } | null; hodina: number; zvuky: boolean; bublina: (t: string, kde: Vec) => void }

const VLASTOVEK = 9, MOTYLU = 9, SVETLUSEK = 18, PSU = data.psi.length, MOTYLI = ['#f3e36a', '#f7f4ea', '#e8883a', '#7fb2e8'];

export class Zvirata {
  readonly skupina = new THREE.Group(); mnozstvi = 1;      // 0 = vypnuto, 0,5 = půlka na slabém mobilu
  private site: Record<'ptak' | 'kridlo' | 'kachna' | 'pes' | 'kocka' | 'noha' | 'ocas' | 'voditko' | 'svetluska', THREE.InstancedMesh>; private pocty: Record<string, number> = {};
  readonly hejna: { d: (typeof data.holubi)[number]; ptaci: Letec[]; klid: number }[]; readonly motyli: Motyl[]; private svetlusky: Motyl[]; readonly kachny: (Ctvernozec & { d: (typeof data.kachny)[number] })[] = []; readonly zver: Ctvernozec[]; private t = 0; private hleda = 0;
  private M = new THREE.Matrix4(); private D = new THREE.Matrix4(); private Q = new THREE.Quaternion(); private E = new THREE.Euler(0, 0, 0, 'YXZ'); private P = new THREE.Vector3(); private S = new THREE.Vector3(); private barvy = { holub: ['#8f9bab', '#7d8999', '#a9afb8', '#6d7684'].map((c) => new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace)), motyl: MOTYLI.map((c) => new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace)), tmava: new THREE.Color().setStyle('#3a3f52', THREE.LinearSRGBColorSpace), bila: new THREE.Color(1, 1, 1) };

  constructor(private mapa: Mapa, private fyzika: Fyzika, private chodci: Chodci, private zelene: (x: number, z: number) => boolean) {
    const oboji = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); ocaruj(oboji, 'dil');
    const holubu = data.holubi.reduce((s, h) => s + h.kolik, 0), let_ = holubu + VLASTOVEK + MOTYLU, zveri = PSU + data.kocky.length, sit = (g: THREE.BufferGeometry, n: number, stin = false, m: THREE.Material = hladka) => { const s = new THREE.InstancedMesh(g, m, n); s.instanceMatrix.setUsage(THREE.DynamicDrawUsage); s.frustumCulled = false; s.castShadow = stin; s.receiveShadow = true; s.setColorAt(0, this.barvy.bila); this.skupina.add(s); return s; };
    this.site = { ptak: sit(PTAK(), let_, true), kridlo: sit(KRIDLO(), let_ * 2, false, oboji), kachna: sit(KACHNA(), data.kachny.reduce((s, k) => s + k.kolik, 0)), pes: sit(PES(), PSU, true), kocka: sit(KOCKA(), data.kocky.length, true), noha: sit(NOHA(), zveri * 4, true), ocas: sit(OCAS(), zveri), voditko: sit(barva(new THREE.BoxGeometry(0.014, 0.014, 1), '#a8342c'), PSU), svetluska: sit(barva(new THREE.OctahedronGeometry(0.035, 0), '#eaff8a', true), SVETLUSEK) };
    const zem = (x: number, z: number) => mapa.vyska(x, z) + 0.03;
    this.hejna = data.holubi.map((d) => ({ d, klid: 0, ptaci: Array.from({ length: d.kolik }, () => { const m = this.dopadni(d), smer = Math.random() < 0.5 ? -1 : 1; return { ...m, y: zem(m.x, m.z), u: nah(0, 6.28), stav: 'zem' as const, ceka: nah(0, 3), faze: nah(0, 9), dx: 0, dz: 0, r: nah(6, 12), v: nah(6, 11), smer, mava: 0 }; }) }));
    const motyl = (): Motyl => ({ x: 0, y: -99, z: 0, u: 0, faze: nah(0, 9), dx: 0, dy: 0, dz: 0, ceka: 0, je: false }); this.motyli = Array.from({ length: MOTYLU }, motyl); this.svetlusky = Array.from({ length: SVETLUSEK }, motyl);
    const zvire = (x: number, z: number, hex: string, kocka: boolean): Ctvernozec => ({ x, y: zem(x, z), z, u: nah(0, 6.28), v: 0, faze: 0, sedi: 1, barva: new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace), ocas: nah(0, 6), tx: x, tz: z, ceka: nah(2, 9), kocka, je: false, doma: kocka ? { x, z } : null, pan: null, ticho: 0, utika: 0 });
    for (const d of data.kachny) for (let i = 0; i < d.kolik; i++) { let x = d.x, z = d.z; for (let p = 0; p < 40; p++) { x = d.x + nah(-16, 16); z = d.z + nah(-16, 16); if (this.voda(x, z)) break; } if (this.voda(x, z)) this.kachny.push({ ...zvire(x, z, B, false), d }); }
    this.zver = [...data.psi.map((b) => zvire(0, 0, b, false)), ...data.kocky.map((k) => zvire(k.x, k.z, k.barva, true))];
  }
  private voda(x: number, z: number) { return [[0, 0], [0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]].every(([a, b]) => this.mapa.jeVoda(x + a, z + b)) && this.mapa.hladina(x, z) === null; }
  private dopadni(d: { x: number; z: number; od: number; do: number }) { const a = nah(0, 6.283), r = nah(d.od, d.do); return { x: d.x + Math.cos(a) * r, z: d.z + Math.sin(a) * r }; }
  private kresli(co: keyof Zvirata['site'], barva_?: THREE.Color) { const s = this.site[co], n = this.pocty[co] = (this.pocty[co] ?? 0) + 1; if (n > s.instanceMatrix.count) return; s.setMatrixAt(n - 1, this.M); if (barva_) s.setColorAt(n - 1, barva_); }
  private postav(x: number, y: number, z: number, u: number, sklon: number, naklon: number, m: number, d = m) { this.M.compose(this.P.set(x, y, z), this.Q.setFromEuler(this.E.set(sklon, u, naklon)), this.S.set(m, m, d)); }
  // Křídla: rozpětí m, mávnutí v radiánech, hloubka jinak u motýla než u ptáka
  private kridla(barva_: THREE.Color, mavnuti: number, vys = 0.04, bok = 0.045, hloubka = 1) {
    this.D.copy(this.M); for (const q of [0, 1]) { this.M.compose(this.P.set(q ? -bok : bok, vys, 0), this.Q.setFromEuler(this.E.set(0, q ? Math.PI : 0, mavnuti)), this.S.set(1, 1, hloubka)).premultiply(this.D); this.kresli('kridlo', barva_); }
  }

  obnov(dt: number, o: OkoliZvirat) {
    this.skupina.visible = this.mnozstvi > 0; if (!this.mnozstvi) return; this.t += dt; this.pocty = {}; const den = o.hodina > 5.5 && o.hodina < 20.6, k = o.vuz?.poloha ?? o.h.poloha, rychle = o.vuz ? Math.abs(o.vuz.v) : o.h.rychlost;
    this.holubi(dt, o, k, rychle, den); if (den) { this.vlastovky(); this.motylci(dt); } else this.svit(dt); this.ptaciNaVode(dt, k, rychle); this.psi(dt, o); this.kocky(dt, o, k, rychle);
    for (const [n, s] of Object.entries(this.site)) { s.count = Math.min(this.pocty[n] ?? 0, s.instanceMatrix.count); s.visible = s.count > 0; if (s.visible) { s.instanceMatrix.needsUpdate = true; if (s.instanceColor) s.instanceColor.needsUpdate = true; } }
  }

  private holubi(dt: number, o: OkoliZvirat, k: Vec, rychle: number, den: boolean) {
    for (const h of this.hejna) {
      const { d } = h; if (!den || Math.hypot(d.x - pohled.x, d.z - pohled.z) > 85) continue; h.klid -= dt;
      const lekne = h.klid < 0 && h.ptaci.some((p) => p.stav === 'zem' && Math.hypot(p.x - k.x, p.z - k.z) < (o.vuz ? 3 + rychle * 0.35 : rychle > 4 ? 3.6 : rychle > 0.6 ? 1.9 : 0.7));
      if (lekne) { h.klid = 3; if (o.zvuky) tleskotKridel(); for (const p of h.ptaci) if (p.stav === 'zem') { p.stav = 'let'; p.ceka = nah(6.5, 10.5); p.mava = -nah(0, 0.45); p.r = nah(6, 12); } }
      const kolik = Math.ceil(h.ptaci.length * this.mnozstvi); for (const [i, p] of h.ptaci.entries()) {
        if (i >= kolik) break; const b = this.barvy.holub[i % 4]; let sklon = 0, naklon = 0, kridla = 0, leti = false; p.faze += dt;
        if (p.stav === 'zem') {
          p.ceka -= dt; const zobe = p.ceka > 0 && (p.faze * 0.55 + i) % 1 < 0.42; if (zobe) sklon = -0.75 * Math.abs(Math.sin(p.faze * 9));
          else if (p.ceka < 0) {      // pár kroků jinam, hlavně zůstat ve svém kruhu
            const vx = p.x - d.x, vz = p.z - d.z, r = Math.hypot(vx, vz); if (p.ceka > -dt * 1.5) p.u = r > d.do ? Math.atan2(vx, vz) : r < d.od ? Math.atan2(-vx, -vz) : p.u + nah(-1.3, 1.3); if (p.ceka < -nah(0.8, 2.4)) p.ceka = nah(0.8, 3.5);
            p.x -= Math.sin(p.u) * 0.42 * dt; p.z -= Math.cos(p.u) * 0.42 * dt; sklon = Math.sin(p.faze * 16) * 0.09; p.y = this.mapa.vyska(p.x, p.z) + 0.03;
          }
        } else {
          p.mava += dt; if (p.mava > 0) {
            leti = true; p.ceka -= dt; const a = this.t * 0.55 * p.smer + i * 0.7, seda = p.ceka < 0; if (seda && p.stav === 'let') { const m = this.dopadni(d); if (Math.hypot(m.x - k.x, m.z - k.z) < 5) p.ceka = 1.5; else { p.stav = 'sedá'; p.dx = m.x; p.dz = m.z; } }
            const cx = p.stav === 'sedá' ? p.dx : d.x + Math.cos(a) * p.r, cz = p.stav === 'sedá' ? p.dz : d.z + Math.sin(a) * p.r, cy = p.stav === 'sedá' ? this.mapa.vyska(p.dx, p.dz) + 0.03 : this.mapa.vyska(d.x, d.z) + p.v, x = p.x, z = p.z, s = Math.min(1, dt * (p.stav === 'sedá' ? 1.5 : 1.15));
            p.x += (cx - p.x) * s; p.z += (cz - p.z) * s; p.y += mez((cy - p.y) * s, -5 * dt, 5.5 * dt); const vx = p.x - x, vz = p.z - z, v = Math.hypot(vx, vz) / (dt || 1); if (v > 0.6) { const r = Math.atan2(-vx, -vz) - p.u; p.u += Math.atan2(Math.sin(r), Math.cos(r)) * Math.min(1, dt * 6); }
            sklon = p.stav === 'sedá' ? 0.35 : 0.12; naklon = 0.25 * p.smer; kridla = Math.sin(p.faze * (p.stav === 'let' && p.y < cy - 1 ? 34 : 24)) * 0.95 + 0.15;
            if (p.stav === 'sedá' && Math.hypot(p.x - p.dx, p.z - p.dz) < 0.5 && p.y < cy + 0.25) { p.stav = 'zem'; p.y = cy; p.ceka = nah(0.4, 2); }
          }
        }
        if (!vidi(p.x, p.z, 10)) continue; this.postav(p.x, p.y + (leti ? 0 : 0.09 + Math.min(0, sklon) * 0.03), p.z, p.u, sklon, naklon, 1.05); this.kresli('ptak', b); if (leti) this.kridla(b, kridla); else this.slozena(b);
      }
    }
  }
  // Složená křídla přiléhají k bokům
  private slozena(b: THREE.Color) { this.D.copy(this.M); for (const q of [-1, 1]) { this.M.compose(this.P.set(q * 0.07, 0.03, -0.07), this.Q.setFromEuler(this.E.set(q * 1.25, -Math.PI / 2 + q * 0.06, 0.06)), this.S.set(0.85, 0.8, 0.8)).premultiply(this.D); this.kresli('kridlo', b); } }

  private vlastovky() {
    const y0 = this.mapa.vyska(pohled.x, pohled.z), n = Math.ceil(VLASTOVEK * this.mnozstvi); for (let i = 0; i < n; i++) {
      const f = (t: number) => { const a = t * 0.31 + i * 0.45; return { x: pohled.x * 0.02 + Math.sin(a) * 42 + Math.sin(a * 2.3 + i) * 9, z: Math.cos(a * 0.8) * 36 + Math.cos(a * 2.1 + i * 2) * 8, y: 21 + Math.sin(a * 1.7 + i) * 5 + i * 0.6 }; }, a = f(this.t), b = f(this.t + 0.05), u = Math.atan2(-(b.x - a.x), -(b.z - a.z));
      this.postav(Math.round(pohled.x / 60) * 60 + a.x, y0 + a.y, Math.round(pohled.z / 60) * 60 + a.z, u, (b.y - a.y) * 1.5, Math.sin(this.t * 0.9 + i) * 0.45, 0.95); this.kresli('ptak', this.barvy.tmava); this.kridla(this.barvy.tmava, Math.sin(this.t * 1.3 + i * 2) > 0.1 ? Math.sin(this.t * 26 + i) * 0.7 : 0.12);
    }
  }

  // Motýli a světlušky se drží zelené plochy kolem kamery. Komu odejdeš, objeví se jinde.
  private naLouce(m: Motyl, dt: number, dal: number, vys: number) {
    if (m.je && Math.hypot(m.x - pohled.x, m.z - pohled.z) > dal + 6) m.je = false;
    if (!m.je) { if (this.hleda-- <= 0) return false; const a = nah(0, 6.283), r = nah(3, dal), x = pohled.x + Math.cos(a) * r, z = pohled.z + Math.sin(a) * r; if (!this.zelene(x, z)) return false; Object.assign(m, { x, z, y: this.mapa.vyska(x, z) + vys, je: true, ceka: 0 }); }
    m.faze += dt; m.ceka -= dt; if (m.ceka < 0) { m.ceka = nah(0.35, 1.1); let dx = nah(-1.4, 1.4), dz = nah(-1.4, 1.4); if (!this.zelene(m.x + dx, m.z + dz)) { dx = -m.dx; dz = -m.dz; } m.dx = dx; m.dz = dz; m.dy = nah(-0.7, 0.7); }
    const zem = this.mapa.vyska(m.x, m.z), y = m.y - zem; m.x += m.dx * dt; m.z += m.dz * dt; m.y = zem + mez(y + (m.dy + (vys - y) * 0.8) * dt, 0.25, 2.4); return true;
  }
  private motylci(dt: number) {
    this.hleda = 3; const n = Math.ceil(MOTYLU * this.mnozstvi); for (let i = 0; i < n; i++) { const m = this.motyli[i]; if (!this.naLouce(m, dt, 17, 0.8) || !vidi(m.x, m.z, 4)) continue; const r = Math.atan2(-m.dx, -m.dz) - m.u; m.u += Math.atan2(Math.sin(r), Math.cos(r)) * Math.min(1, dt * 5); const b = this.barvy.motyl[i % 4]; this.postav(m.x, m.y + Math.sin(m.faze * 11) * 0.03, m.z, m.u, 0.25, 0, 0.3); this.M.scale(this.S.set(0.3, 0.3, 0.62)); this.kresli('ptak', this.barvy.tmava); this.postav(m.x, m.y + Math.sin(m.faze * 11) * 0.03, m.z, m.u, 0.25, 0, 0.3); this.kridla(b, 0.25 + Math.sin(m.faze * 17) * 1.05, 0.02, 0.01, 2.1); }
  }
  private svit(dt: number) { this.hleda = 3; const n = Math.ceil(SVETLUSEK * this.mnozstvi); for (let i = 0; i < n; i++) { const m = this.svetlusky[i]; if (!this.naLouce(m, dt * 0.45, 20, 0.9)) continue; const s = Math.max(0, Math.sin(m.faze * 3 + i * 1.7)); if (s < 0.08) continue; this.postav(m.x, m.y, m.z, 0, 0, 0, s); this.kresli('svetluska'); } }

  private ptaciNaVode(dt: number, k: Vec, rychle: number) {
    for (const q of this.kachny) {
      if (Math.hypot(q.x - pohled.x, q.z - pohled.z) > 100) continue; const d = Math.hypot(q.x - k.x, q.z - k.z), boji = d < 4.5 && rychle > 0.5; q.ceka -= dt; if (q.ceka < 0 || boji) { q.ceka = boji ? 0.8 : nah(2, 6); q.u = boji ? Math.atan2(k.x - q.x, k.z - q.z) + nah(-0.4, 0.4) : q.u + nah(-1.4, 1.4); q.ocas = boji ? 1.5 : Math.random() < 0.3 ? 0.03 : nah(0.2, 0.5); }
      const v = q.v += (q.ocas - q.v) * Math.min(1, dt * 1.5), nx = q.x - Math.sin(q.u) * v * dt, nz = q.z - Math.cos(q.u) * v * dt; if (this.voda(nx - Math.sin(q.u) * 0.5, nz - Math.cos(q.u) * 0.5) && Math.hypot(nx - q.d.x, nz - q.d.z) < 24) { q.x = nx; q.z = nz; } else { q.u += dt * 2.6; q.ceka = Math.max(q.ceka, 0.6); }
      q.y += (this.mapa.vyska(q.x, q.z) + 0.95 - q.y) * Math.min(1, dt * 2); q.faze += dt; if (vidi(q.x, q.z)) { this.postav(q.x, q.y + 0.07 + Math.sin(q.faze * 2 + q.d.x) * 0.015, q.z, q.u + Math.sin(q.faze * 0.9) * 0.08, 0, Math.sin(q.faze * 1.7) * 0.04, 1.15); this.kresli('kachna'); }
    }
  }

  // Tělo, nohy a ocas. sedi: 0 stojí, 1 sedí na zadku
  private zvire(q: Ctvernozec) {
    if (!vidi(q.x, q.z) || Math.hypot(q.x - pohled.x, q.z - pohled.z) > 75) return; const M = q.kocka ? 0.62 : 0.92, s = q.sedi, hop = Math.abs(Math.sin(q.faze)) * 0.02 * Math.min(1, q.v), T = new THREE.Matrix4();
    this.postav(q.x, q.y + hop + s * 0.02 - (q.kocka ? 0.07 : 0), q.z, q.u, s * 0.62, 0, M); T.copy(this.M); if (s > 0) this.M.multiply(this.D.makeTranslation(0, -0.15 * s, -0.06 * s)); T.copy(this.M); this.kresli(q.kocka ? 'kocka' : 'pes', q.barva);
    const kmit = Math.min(1, q.v / 1.2) * (q.v > 3 ? 0.85 : 0.5); for (let i = 0; i < 4; i++) { const zad = i > 1, b = i % 2 ? 1 : -1, a = Math.sin(q.faze + (q.v > 3 ? (zad ? Math.PI : 0) + b * 0.3 : (zad ? 0 : Math.PI) + (b > 0 ? Math.PI : 0))) * kmit; this.M.compose(this.P.set(b * 0.075, 0.39, zad ? 0.17 : -0.15), this.Q.setFromEuler(this.E.set(a + (zad ? 0.95 : -0.62) * s, 0, 0)), this.S.set(1, q.kocka ? 0.72 : 1, 1)).premultiply(T); this.kresli('noha', q.barva); }
    q.ocas += 0.016 * (q.kocka ? 1.7 : 13); this.M.compose(this.P.set(0, 0.49, 0.21), this.Q.setFromEuler(this.E.set(q.kocka ? 0.15 + 0.9 * s : 0.2, 0, Math.sin(q.ocas) * (q.kocka ? 0.35 : 0.55))), this.S.set(1, q.kocka ? 1.15 : 0.85, 1)).premultiply(T); this.kresli('ocas', q.barva);
  }
  private jdi(q: Ctvernozec, dt: number, tx: number, tz: number, nejvic: number) { const dx = tx - q.x, dz = tz - q.z, d = Math.hypot(dx, dz), cil = d < 0.12 ? 0 : Math.min(nejvic, d * 2.2); q.v += (cil - q.v) * Math.min(1, dt * 7); if (d > 0.05) { const k = Math.min(1, q.v * dt / d), r = Math.atan2(-dx, -dz) - q.u; q.x += dx * k; q.z += dz * k; if (q.v > 0.15) q.u += Math.atan2(Math.sin(r), Math.cos(r)) * Math.min(1, dt * 9); } q.faze += dt * (q.v > 0.08 ? 4 + q.v * 4.2 : 0); q.y += (this.mapa.vyska(q.x, q.z) + 0.03 - q.y) * Math.min(1, dt * 14); return d; }

  private psi(dt: number, o: OkoliZvirat) {
    const n = Math.ceil(PSU * this.mnozstvi); for (let i = 0; i < n; i++) {
      const q = this.zver[i]; let c = q.pan; if (c && (!c.zije || c.i >= this.chodci.pocet)) c = q.pan = null;
      if (!c) { c = q.pan = this.chodci.lide.find((l) => l.i % 5 === 2 && l.zije && !this.zver.some((z) => z.pan === l)) ?? null; if (!c) continue; q.x = c.x; q.z = c.z; q.y = c.y; q.v = 0; }
      const s = Math.sin(c.uhel), k = Math.cos(c.uhel), stoji = c.ceka > 0 || c.stoji > 0 || !c.trasa.length, cich = Math.sin(this.t * 0.35 + i * 2.1) > 0.75, vpred = stoji ? 0.55 : cich ? -0.5 : 1.15, bok = 0.6 + Math.sin(this.t * 0.5 + i) * 0.25; if (Math.hypot(q.x - c.x, q.z - c.z) > 6) { q.x = c.x; q.z = c.z; }
      const d = this.jdi(q, dt, c.x - s * vpred + k * bok, c.z - k * vpred - s * bok, c.let || c.jde ? 6 : 2.6); q.ceka = stoji && d < 0.3 ? q.ceka + dt : 0; q.sedi += ((q.ceka > 1.6 ? 1 : 0) - q.sedi) * Math.min(1, dt * 5); q.y = Math.max(q.y, c.y - 0.3);
      q.ticho -= dt; const h = o.h.poloha, dh = Math.hypot(q.x - h.x, q.z - h.z); if (dh < 2.4 && q.ticho < 0) { q.ticho = nah(14, 30); if (o.zvuky) haf(); o.bublina(vyber(data.hlasky.pes), { x: q.x, y: q.y - 0.75, z: q.z }); } if (dh < 2.6 && q.v < 0.3) { const r = Math.atan2(-(h.x - q.x), -(h.z - q.z)) - q.u; q.u += Math.atan2(Math.sin(r), Math.cos(r)) * Math.min(1, dt * 5); }
      if (c.roste < 0.95) continue; this.zvire(q); if (!vidi(q.x, q.z) || Math.hypot(q.x - pohled.x, q.z - pohled.z) > 45) continue;
      // Vodítko od ruky k obojku
      const rx = c.x + k * 0.33, rz = c.z - s * 0.33, ry = c.y + 0.86 * c.velikost, ox = q.x - Math.sin(q.u) * 0.24, oz = q.z - Math.cos(q.u) * 0.24, oy = q.y + 0.54, L = Math.hypot(ox - rx, oy - ry, oz - rz); this.M.compose(this.P.set((rx + ox) / 2, (ry + oy) / 2, (rz + oz) / 2), this.Q.setFromEuler(this.E.set(Math.asin(mez((oy - ry) / L, -1, 1)), Math.atan2(-(ox - rx), -(oz - rz)), 0)), this.S.set(1, 1, L)); this.kresli('voditko');
    }
  }

  private kocky(dt: number, o: OkoliZvirat, k: Vec, rychle: number) {
    for (const q of this.zver) {
      if (!q.kocka || Math.hypot(q.x - pohled.x, q.z - pohled.z) > 80) continue; const d = Math.hypot(q.x - k.x, q.z - k.z), D = q.doma!; q.ceka -= dt; q.ticho -= dt; q.utika -= dt;
      const pole = (x: number, z: number) => Math.hypot(x - k.x, z - k.z) > 60 || (this.fyzika.jeVolno(x, this.mapa.vyska(x, z) + 0.1, z) && this.fyzika.volno({ x: q.x, y: q.y + 0.3, z: q.z }, { x: (x - q.x) / (Math.hypot(x - q.x, z - q.z) || 1), y: 0, z: (z - q.z) / (Math.hypot(x - q.x, z - q.z) || 1) }, Math.hypot(x - q.x, z - q.z)) >= Math.hypot(x - q.x, z - q.z) - 0.1);
      if (d < (o.vuz ? 7 : 3.4) && rychle > 3.2 && q.utika < 0) { const u = Math.atan2(q.x - k.x, q.z - k.z); for (const p of [0, 0.6, -0.6, 1.2, -1.2]) { const x = q.x + Math.sin(u + p) * 5, z = q.z + Math.cos(u + p) * 5; if (Math.hypot(x - D.x, z - D.z) < 14 && pole(x, z)) { q.tx = x; q.tz = z; q.ceka = 3; q.utika = 1.6; break; } } }
      else if (q.ceka < 0) { q.ceka = nah(7, 18); const x = D.x + nah(-5, 5), z = D.z + nah(-5, 5); if (pole(x, z)) { q.tx = x; q.tz = z; } }
      const dal = this.jdi(q, dt, q.tx, q.tz, q.utika > 0 ? 6.5 : 0.9), klidna = dal < 0.15; q.sedi += ((klidna ? 1 : 0) - q.sedi) * Math.min(1, dt * 6);
      if (klidna && d < 6) { const r = Math.atan2(-(k.x - q.x), -(k.z - q.z)) - q.u; q.u += Math.atan2(Math.sin(r), Math.cos(r)) * Math.min(1, dt * 3); if (d < 1.7 && !o.vuz && q.ticho < 0) { q.ticho = nah(9, 16); if (o.zvuky) mnau(); o.bublina(vyber(data.hlasky.kocka), { x: q.x, y: q.y - 1.1, z: q.z }); } }
      this.zvire(q);
    }
  }
}

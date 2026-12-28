// Jednoduší chodci: jdou po chodnících kolem hráče a před vozidlem vždycky uskočí. Nikdy se jim nic nestane.
import * as THREE from 'three';
import { pohled, vidi } from './vidi';
import type { Fyzika } from './fyzika';
import { TRVA, type Hraje } from './gesta-pohyb';
import type { Bod, Chodniky } from './chodniky';
import type { Mapa } from './mapa';
import { LIDE_BOD, LIDE_V, ocaruj } from './svetlo';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { DOPLNKY } from './doplnky';
import { kus as hlavaDil, lem, sesij } from './postava-tvary';
import { barva, kvadr, slep } from './tvary';
import type { Vozidlo } from './vozidlo';

const NEJVIC = 24, BLIZKO = 28, DALEKO = 95;
const PLET = ['#f0c3a0', '#e3ae88', '#c98f68', '#8d5f43'], VRCHY = ['#4f8a6b', '#c65d3b', '#3d6da3', '#e0b549', '#8a5a94', '#d9d3c4', '#53565f', '#b8475c'], SPODKY = ['#33475f', '#54493f', '#2c2f36', '#7a7f63', '#8b6f55'], VLASY = ['#3b2a1f', '#6d4a2d', '#c79b56', '#a9a6a0', '#1f1c1c', '#8c3b22'];

// Co mají jen někteří. Pořadí se nesmí měnit bez úpravy LIDE_BOD v svetlo.ts (sukně = 3).
const JEN = { kratke: 1, ksiltovka: 2, sukne: 3, taska: 4, patka: 5, mikado: 6, dlouhe: 7, culik: 8, drdol: 9, kudrny: 10, bryle: 11, vousy: 12, bunda: 13, pruhy: 14, batoh: 15, knir: 16 };
const PODOBY: (keyof typeof JEN)[][] = [['kratke', 'bunda'], ['dlouhe', 'sukne'], ['patka', 'bryle', 'batoh'], ['ksiltovka', 'pruhy'], ['drdol', 'sukne', 'taska'], ['kudrny'], ['mikado', 'taska'], ['kratke', 'vousy', 'pruhy'], ['culik', 'batoh'], ['patka', 'bunda'], ['kudrny', 'bryle', 'sukne'], ['kratke', 'knir', 'bryle'], ['dlouhe', 'bunda'], ['ksiltovka', 'vousy'], ['mikado', 'pruhy'], ['culik', 'sukne'], ['patka', 'knir']];

export interface Chodec { i: number; gesto: Hraje | null; stoji: number; k: { x: number; z: number } | null; jde: { x: number; z: number; cas: number; pak: number } | null; zije: boolean; x: number; y: number; z: number; uhel: number; trasa: Bod[]; ceka: number; marne: number; rychlost: number; faze: number; velikost: number; roste: number;
  vx: number; vy: number; vz: number; let: number; premet: number; hrozi: number; klid: number }

// Všichni lidé najednou, jednou podrobně (kdo je blízko) a jednou zjednodušeně (kdo je dál).
interface Rada { sit: THREE.Mesh<THREE.InstancedBufferGeometry>; misto: Float32Array; uhel: Float32Array; stav: Float32Array; bufery: THREE.InstancedBufferAttribute[]; osobni: [THREE.InstancedBufferAttribute, ArrayLike<number>][] }
function postavRadu(zblizka: boolean): Rada {
  // Panáček z Blenderu: ke každému kusu si pamatujeme, která je to část těla (0 tělo, 1–2 nohy, 3–4 ruce, 5 oči), kterou barvu má dostat (0 kůže, 1 triko, 2 kalhoty, 3 vlasy, 4 svou) a jestli ho mají jen někteří (čísla jsou v JEN).
    const dily: THREE.BufferGeometry[] = [], kus = (g: THREE.BufferGeometry, co: number, barva: number, jen = 0, x = 0, y = 0) => { const h = sesij([{ g }]).translate(x, y, 0), n = h.getAttribute('position').count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([co, barva, jen], i * 3); h.setAttribute('udel', new THREE.BufferAttribute(a, 3)); dily.push(h); };
    const d = zblizka ? '-m' : '-d', B = '#ffffff', SEDA = '#d2d2d2', T = 0.82, prst = (r0: number, r1: number, v: number, y: number, hex = B) => barva(new THREE.CylinderGeometry(r0, r1, v, zblizka ? 14 : 8, 1, true).scale(1, 1, 0.78).translate(0, y, 0), hex);
    kus(lem(hlavaDil(zblizka ? 'trup-s' : 'trup-d', B)), 0, 1, 0, 0, T); kus(hlavaDil(`boky${d}`, B), 0, 2, 0, 0, T); kus(hlavaDil(`hlava${d}`, B), 0, 0, 0, 0, T); if (zblizka) kus(barva(new THREE.TorusGeometry(0.092, 0.02, 4, 10).rotateX(Math.PI / 2 - 0.12).scale(1.05, 0.9, 1).translate(0, 0.69, 0.004), SEDA), 0, 1, 0, 0, T);
    for (const [jmeno, jen] of [['kratke', JEN.kratke], ['patka', JEN.patka], ['mikado', JEN.mikado], ['dlouhe', JEN.dlouhe], ['culik', JEN.culik], ['drdol', JEN.drdol], ['kudrny', JEN.kudrny], ['holo', JEN.ksiltovka], ['holo', JEN.dlouhe], ...(zblizka ? [['plnovous', JEN.vousy], ['knir', JEN.knir]] as const : [])] as const) kus(hlavaDil(`vl-${jmeno}${d}`, B), 0, 3, jen, 0, T);
    kus(slep(barva(new THREE.SphereGeometry(0.236, zblizka ? 12 : 8, zblizka ? 5 : 3, 0, 6.2832, 0, 1.5).translate(0, 0.95, 0.01), B), kvadr(0.24, 0.022, 0.17, 0, 0.965, -0.27, SEDA)), 0, 1, JEN.ksiltovka, 0, T);
    kus(slep(barva(new THREE.CylinderGeometry(0.236, 0.36, 0.46, zblizka ? 16 : 9, 1, true).scale(1, 1, 0.85).translate(0, -0.08, 0), B), barva(new THREE.CylinderGeometry(0.356, 0.364, 0.03, zblizka ? 16 : 9, 1, true).scale(1, 1, 0.86).translate(0, -0.28, 0), SEDA)), 0, 2, JEN.sukne, 0, T);
    kus(slep(kvadr(0.1, 0.24, 0.28, 0.37, 0.05, 0, '#8a5a3a'), kvadr(0.104, 0.09, 0.2, 0.372, 0.12, 0, '#6d452c'), kvadr(0.03, 0.62, 0.03, 0.31, 0.46, 0, '#6d452c')), 0, 4, JEN.taska, 0, T); kus(slep(kvadr(0.3, 0.38, 0.15, 0, 0.42, 0.235, '#3f5673'), kvadr(0.22, 0.16, 0.05, 0, 0.34, 0.33, '#34485f'), ...[-1, 1].map((s) => kvadr(0.045, 0.36, 0.02, s * 0.12, 0.46, -0.158, '#34485f'))), 0, 4, JEN.batoh, 0, T);
    kus(slep(kvadr(0.12, 0.56, 0.03, 0, 0.36, -0.176, '#f1ead8'), ...[-1, 1].map((s) => barva(new THREE.BoxGeometry(0.035, 0.58, 0.03).rotateZ(s * -0.06).translate(s * 0.078, 0.35, -0.188), '#4a4d52'))), 0, 4, JEN.bunda, 0, T); for (const y of [0.12, 0.27, 0.42]) kus(prst(0.264 - y * 0.08, 0.267 - y * 0.075, 0.06, y, '#f1ead8'), 0, 4, JEN.pruhy, 0, T);
    if (zblizka) kus(slep(...DOPLNKY.brylky()), 0, 4, JEN.bryle, 0, T);
    for (const s of zblizka ? [-1, 1] : []) { kus(barva(new THREE.IcosahedronGeometry(0.031, 1).scale(0.92, 1.05, 0.72).translate(s * 0.071, 0.9, -0.163), '#fbfaf6'), 5, 4, 0, 0, T); kus(barva(new THREE.IcosahedronGeometry(0.021, 0).scale(0.95, 1.15, 0.5).translate(s * 0.069, 0.897, -0.1795), '#3a2a22'), 5, 4, 0, 0, T); kus(barva(new THREE.IcosahedronGeometry(0.0065, 0).scale(1, 1, 0.5).translate(s * 0.069 - 0.006, 0.906, -0.189), B), 5, 4, 0, 0, T); kus(barva(new THREE.CapsuleGeometry(0.0085, 0.046, 1, 4).rotateZ(Math.PI / 2 - s * 0.13).rotateY(s * -0.3).translate(s * 0.074, 0.96, -0.178), '#b8b8b8'), 0, 3, 0, 0, T); }
    if (zblizka) kus(barva(new THREE.TorusGeometry(0.05, 0.0075, 4, 8, 1.9).rotateZ(-Math.PI / 2 - 0.95).translate(0, 0.853, -0.181), '#a65a4c'), 0, 4, 0, 0, T);
    else for (const s of [-1, 1]) kus(barva(new THREE.IcosahedronGeometry(0.026, 0).translate(s * 0.07, 0.9, -0.165), '#4a3a34'), 5, 4, 0, 0, T);
    [-1, 1].forEach((s, i) => { kus(hlavaDil(`noha${d}`, B), i + 1, 2, 0, s * 0.11, 0.84); kus(hlavaDil(`bota${d}`, '#33302f', false, [-0.826, '#d8d4c8']), i + 1, 4, 0, s * 0.11, 0.84); kus(hlavaDil(`rukav${d}`, B, s > 0), i + 3, 1, 0, s * 0.285, 1.42); kus(hlavaDil(`dlan${d}`, B, s > 0), i + 3, 0, 0, s * 0.285, 1.42); });
    const tvar = mergeGeometries(dily)!, g = new THREE.InstancedBufferGeometry(); for (const n of ['position', 'normal', 'color', 'udel']) g.setAttribute(n, tvar.getAttribute(n)); g.setIndex(tvar.index);
    g.setAttribute('varianta', new THREE.InstancedBufferAttribute(Float32Array.from({ length: NEJVIC }, (_, i) => PODOBY[i % PODOBY.length].reduce((a, k) => a + 2 ** (JEN[k] - 1), 0)), 1));
    const vzory: Rada['osobni'] = [], osobni = (jmeno: string) => { const b = g.getAttribute(jmeno) as THREE.InstancedBufferAttribute; b.setUsage(THREE.DynamicDrawUsage); vzory.push([b, (b.array as Uint8Array).slice()]); }; osobni('varianta');
    const buf = (jmeno: string, a: Float32Array, n: number) => { const b = new THREE.InstancedBufferAttribute(a, n); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(jmeno, b); return b; };
    const misto = new Float32Array(NEJVIC * 4), uhel = new Float32Array(NEJVIC), stav = new Float32Array(NEJVIC * 4), bufery = [buf('misto', misto, 4), buf('uhel', uhel, 1), buf('stav', stav, 4)];
    for (const [jmeno, paleta, krok] of [['bKuze', PLET, 5], ['bVrch', VRCHY, 3], ['bSpodek', SPODKY, 7], ['bVlasy', VLASY, 5]] as const) {
      const b = new Uint8Array(NEJVIC * 3); for (let i = 0; i < NEJVIC; i++) { const h = parseInt(paleta[(i * krok + (i >> 2)) % paleta.length].slice(1), 16); b.set([h >> 16, (h >> 8) & 255, h & 255], i * 3); }
      g.setAttribute(jmeno, new THREE.InstancedBufferAttribute(b, 3, true)); osobni(jmeno);
    }
    const m = new THREE.MeshLambertMaterial({ vertexColors: true }); ocaruj(m, 'lide');
    const sit = new THREE.Mesh(g, m); sit.frustumCulled = false; sit.castShadow = zblizka; sit.receiveShadow = true;
    const hl = new THREE.MeshDepthMaterial(); hl.onBeforeCompile = (s) => { s.vertexShader = LIDE_V + s.vertexShader.replace('#include <begin_vertex>', LIDE_BOD); }; sit.customDepthMaterial = hl; return { sit, misto, uhel, stav, bufery, osobni: vzory };
}

export class Chodci {
  readonly sit: THREE.Mesh<THREE.InstancedBufferGeometry>; readonly dalsiSit: THREE.Mesh<THREE.InstancedBufferGeometry>; private rady: Rada[]; pocet = 14; readonly lide: Chodec[]; private hledano = false;
  private hledej = 0; private stred = { x: 1e9, z: 0 };

  constructor(private mapa: Mapa, private fyzika: Fyzika, private chodniky: Chodniky) {
    this.rady = [postavRadu(true), postavRadu(false)]; this.sit = this.rady[0].sit; this.dalsiSit = this.rady[1].sit; this.sit.add(this.dalsiSit);
    this.lide = Array.from({ length: NEJVIC }, (_, i) => ({ i, gesto: null, stoji: 0, k: null, jde: null, zije: false, x: 0, y: 0, z: 0, uhel: 0, trasa: [], ceka: 0, marne: 0, rychlost: 1.1 + (i * 7 % 6) * 0.12, faze: i, velikost: 0.9 + (i * 5 % 7) * 0.025, roste: 0, vx: 0, vy: 0, vz: 0, let: 0, premet: 0, hrozi: 0, klid: 0 }));
  }

  // Výška země včetně mostů.
  private zem(x: number, y: number, z: number) { return Math.max(this.mapa.vyska(x, z), y + 1.6 - this.fyzika.volno({ x, y: y + 1.6, z }, { x: 0, y: -1, z: 0 }, 5)); }

  // Vybere další cíl na chodníku a cestu k němu. Hledá se nejvýš pro jednoho člověka za snímek, aby hra neškubla.
  private dalsi(c: Chodec) {
    if (this.hledano) return; this.hledano = true; const s = this.stred, daleko = Math.hypot(c.x - s.x, c.z - s.z) > DALEKO * 0.7, kam = daleko ? this.chodniky.nahodne(s.x, s.z, 8, 60) : this.chodniky.nahodne(c.x, c.z, 22, 62); if (!kam) { c.ceka = 1; return; }
    c.trasa = this.chodniky.cesta(c, kam); c.trasa.shift(); if (c.trasa.length) { c.marne = 0; return; }
    c.ceka = 0.4 + Math.random(); if (++c.marne > 3 && Math.hypot(c.x - s.x, c.z - s.z) > BLIZKO) c.zije = false;      // z malého ostrůvku chodníku se nikam nedostane, objeví se jinde
  }
  private naskoc(c: Chodec, x: number, z: number, poprve: boolean) {
    const m = this.chodniky.nahodne(x, z, poprve ? 8 : BLIZKO, DALEKO - 15, 40); if (!m) return;
    c.x = m.x; c.z = m.z; c.y = this.zem(c.x, this.mapa.vyska(c.x, c.z), c.z); c.trasa = []; c.zije = true; c.roste = c.let = c.hrozi = c.klid = c.premet = c.ceka = c.marne = 0; c.gesto = c.k = c.jde = null; c.stoji = 0;
  }

  // Lidé kolem místa, nejbližší první.
  kolem(x: number, z: number, r: number) { const d = (c: Chodec) => Math.hypot(c.x - x, c.z - z); return this.lide.filter((c) => c.zije && !c.let && c.hrozi <= 0 && d(c) < r).sort((a, b) => d(a) - d(b)); }
  // Zastaví se, otočí k hráči a zareaguje. Kvůli placáku přijde na dosah ruky.
  zahraj(c: Chodec, g: Hraje, kHraci?: { x: number; z: number }) {
    c.gesto = g; c.stoji = Math.max(c.stoji, TRVA[g.typ] - g.t + 0.3); if (!kHraci) return;
    const dx = c.x - kHraci.x, dz = c.z - kHraci.z, d = Math.hypot(dx, dz) || 1; c.k = { x: kHraci.x + dx / d * 0.95, z: kHraci.z + dz / d * 0.95 };
  }

  // Rozběhne se rovně na dané místo (nebo dokud mu nestojí v cestě zeď) a tam chvíli počká.
  posli(c: Chodec, x: number, z: number, pak: number) { c.jde = { x, z, cas: 9, pak }; c.gesto = c.k = null; c.stoji = 0; }

  // Vrací chodce, kteří právě uskočili.
  obnov(dt: number, x: number, z: number, vuz: Vozidlo | null) {
    const uskocili: Chodec[] = [], blizko: [Chodec, number, number, number, number][] = [], dal: typeof blizko = []; this.hledano = false;
    if ((this.hledej -= dt) < 0) {
      const skok = Math.hypot(x - this.stred.x, z - this.stred.z) > 60; this.hledej = 1; this.stred = { x, z };
      this.lide.forEach((c, i) => { if (i >= this.pocet || Math.hypot(c.x - x, c.z - z) > DALEKO + 12) c.zije = false; if (i < this.pocet && !c.zije) this.naskoc(c, x, z, skok); });
    }
    for (const c of this.lide) {
      if (!c.zije) continue;
      c.roste = Math.min(1, c.roste + dt * 3); c.klid -= dt; let rozkyv = 0, ruce = 0, faze = c.faze, navic = 0;
      const g = c.gesto; if (g && (g.t += dt) > TRVA[g.typ]) c.gesto = null;
      if (vuz && !c.let && this.hrozi(c, vuz)) { this.uskoc(c, vuz); if (c.klid < 0) uskocili.push(c); c.klid = 4; }
      if (c.let) {
        c.let += dt; c.vy -= 14 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.premet += (c.vy > -9 ? 9.2 : 0) * dt * (c.hrozi > 2.5 ? 1 : 0); ruce = 1;
        const zem = this.zem(c.x, c.y, c.z); if (c.y <= zem && c.vy < 0) { c.y = zem; c.let = 0; c.premet = 0; c.hrozi = 1.6; c.trasa = []; }
      } else if (c.hrozi > 0) { c.hrozi -= dt; ruce = 0.75 + 0.25 * Math.sin(c.hrozi * 22); if (vuz) this.otoc(c, vuz.poloha.x - c.x, vuz.poloha.z - c.z, dt * 8); }
      else if (c.jde) {
        const j = c.jde, dx = j.x - c.x, dz = j.z - c.z, d = Math.hypot(dx, dz); j.cas -= dt;
        if (d < 0.4 || j.cas < 0 || this.fyzika.volno({ x: c.x, y: c.y + 0.7, z: c.z }, { x: dx / d, y: 0, z: dz / d }, 0.8) < 0.75) { c.jde = null; c.stoji = j.pak; c.trasa = []; }
        else { const k = Math.min(1, 3.6 * dt / d); c.x += dx * k; c.z += dz * k; this.otoc(c, dx, dz, dt * 9); c.faze += dt * 13; rozkyv = 0.8; ruce = 0.12; }
        c.y += (this.zem(c.x, c.y, c.z) - c.y) * Math.min(1, dt * 12);
      } else if (c.stoji > 0) {      // povídá si nebo gestikuluje
        c.stoji -= dt; this.otoc(c, x - c.x, z - c.z, dt * 8); if (c.k) { const o = Math.min(1, dt * 8); c.x += (c.k.x - c.x) * o; c.z += (c.k.z - c.z) * o; } if (c.stoji <= 0) c.k = null;
        if (g && g.t > 0) {
          if (g.typ === 'mavani') { ruce = -1; faze = g.t * 9; } else if (g.typ === 'placak') ruce = -0.85 * Math.min(1, g.t * 6, Math.max(0, TRVA.placak - g.t) * 5);
          else { faze = g.t * 7.5; rozkyv = 0.95; ruce = 0.4 + 0.3 * Math.sin(g.t * 3.7); navic = Math.sin(g.t * 1.9) * 0.9; }
        }
        c.y += (this.zem(c.x, c.y, c.z) - c.y) * Math.min(1, dt * 12);
      } else {
        const b = c.trasa[0], dx = b ? b.x - c.x : 0, dz = b ? b.z - c.z : 0, d = Math.hypot(dx, dz);
        if (c.ceka > 0) c.ceka -= dt; else if (!b) this.dalsi(c);
        else if (d < 0.25) { c.trasa.shift(); if (!c.trasa.length && Math.random() < 0.4) c.ceka = 1.5 + Math.random() * 4; }      // u cíle se někdy zastaví a rozhlédne
        else { const k = c.rychlost * dt / d; c.x += dx * k; c.z += dz * k; this.otoc(c, dx, dz, dt * 6); c.faze += dt * c.rychlost * 4.6; rozkyv = 0.5; }
        c.y += (this.zem(c.x, c.y, c.z) - c.y) * Math.min(1, dt * 12);
      }
      if (vuz) this.vytlac(c, vuz);
      const d = Math.hypot(c.x - pohled.x, c.z - pohled.z); if (d > 24 && !vidi(c.x, c.z)) continue;      // za zády kamery se nekreslí
      if (!c.stoji || c.stoji <= 0) faze = c.faze; (d < 24 ? blizko : dal).push([c, navic, faze, rozkyv, ruce]);
    }
    // Blízcí jsou na začátku seznamu, jen ti vrhají stín. Barvy a doplňky jdou s člověkem, ne s pořadím.
    for (const [r, kdo] of [[this.rady[0], blizko], [this.rady[1], dal]] as const) {
      let n = 0; for (const [c, navic, faze, rozkyv, ruce] of kdo) { r.misto.set([c.x, c.y + 0.03, c.z, c.velikost * c.roste], n * 4); r.uhel[n] = c.uhel + navic; r.stav.set([faze, rozkyv, ruce, c.premet], n * 4); for (const [b, vzor] of r.osobni) for (let k = 0; k < b.itemSize; k++) (b.array as Uint8Array)[n * b.itemSize + k] = vzor[c.i * b.itemSize + k]; n++; }
      r.sit.geometry.instanceCount = n; for (const b of r.bufery) b.needsUpdate = true; for (const [b] of r.osobni) b.needsUpdate = true;
    }
    return uskocili;
  }
  private otoc(c: Chodec, dx: number, dz: number, k: number) { const r = Math.atan2(-dx, -dz) - c.uhel; c.uhel += Math.atan2(Math.sin(r), Math.cos(r)) * Math.min(1, k); }

  private kde(c: { x: number; z: number }, a: Vozidlo) { const s = Math.sin(a.uhel), k = Math.cos(a.uhel), dx = c.x - a.poloha.x, dz = c.z - a.poloha.z, sm = a.v < 0 ? -1 : 1; return { vpred: (-dx * s - dz * k) * sm, bok: dx * k - dz * s, s, k }; }
  private hrozi(c: Chodec, a: Vozidlo) {
    const v = Math.abs(a.v); if (v < 2.5 || Math.abs(c.y - a.poloha.y) > 3) return false;
    const { vpred, bok } = this.kde(c, a); return vpred > -a.p.d && vpred < a.p.d + 1.2 + v * 0.55 && Math.abs(bok) < a.p.r + 0.75;
  }
  private uskoc(c: Chodec, a: Vozidlo) {
    const { bok, s, k } = this.kde(c, a), kam = Math.sign(bok || Math.random() - 0.5); c.let = 0.001; c.hrozi = 0;
    for (const m of [kam, -kam]) {
      if (this.fyzika.volno({ x: c.x, y: c.y + 0.6, z: c.z }, { x: k * m, y: 0, z: -s * m }, 3.6) < 3.5) continue;
      if (m !== kam && Math.abs(bok) > 0.5) break;           // přes celé auto na druhou stranu radši ne
      c.vx = k * m * 5.4; c.vz = -s * m * 5.4; c.vy = 4.4; return;
    }
    c.vx = c.vz = 0; c.vy = 8.6; c.hrozi = 3;                // není kam: salto přes střechu
  }
  // Poslední pojistka: vozidlo a chodec se nikdy nepřekryjí.
  private vytlac(c: Chodec, a: Vozidlo) {
    if (c.y > a.poloha.y + 1.5 || c.y < a.poloha.y - 2) return;
    const { vpred, bok, s, k } = this.kde(c, a), sirka = a.p.r + 0.35; if (Math.abs(vpred) > a.p.d + a.p.r + 0.3 || Math.abs(bok) > sirka) return;
    if (c.let && c.vx === 0 && c.vz === 0) { c.y = Math.max(c.y, a.poloha.y + 1.52); c.vy = Math.max(c.vy, 3); return; }
    const o = (Math.sign(bok || 1) * sirka - bok); c.x += k * o; c.z -= s * o;
  }
}

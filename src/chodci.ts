// Jednoduší chodci: jdou po chodnících kolem hráče a před vozidlem vždycky uskočí. Nikdy se jim nic nestane.
import * as THREE from 'three';
import type { Fyzika } from './fyzika';
import { TRVA, type Hraje } from './gesta-pohyb';
import type { Graf } from './graf';
import type { Mapa } from './mapa';
import { LIDE_BOD, LIDE_V, ocaruj } from './svetlo';
import { kvadr, slep } from './tvary';
import type { Vozidlo } from './vozidlo';

const NEJVIC = 24, BLIZKO = 28, DALEKO = 95;
const PLET = ['#f0c3a0', '#e3ae88', '#c98f68', '#8d5f43'], VRCHY = ['#4f8a6b', '#c65d3b', '#3d6da3', '#e0b549', '#8a5a94', '#d9d3c4', '#53565f', '#b8475c'], SPODKY = ['#33475f', '#54493f', '#2c2f36', '#7a7f63', '#8b6f55'], VLASY = ['#3b2a1f', '#6d4a2d', '#c79b56', '#a9a6a0', '#1f1c1c', '#8c3b22'];

export interface Chodec { i: number; gesto: Hraje | null; stoji: number; k: { x: number; z: number } | null; jde: { x: number; z: number; cas: number; pak: number } | null; zije: boolean; x: number; y: number; z: number; uhel: number; z0: number; kam: number; strana: number; cx: number; cz: number; rychlost: number; faze: number; velikost: number; roste: number;
  vx: number; vy: number; vz: number; let: number; premet: number; hrozi: number; klid: number }

export class Chodci {
  readonly sit: THREE.Mesh<THREE.InstancedBufferGeometry>; pocet = 14; readonly lide: Chodec[]; bodyPobliz: number[] = [];
  private misto = new Float32Array(NEJVIC * 4); private uhel = new Float32Array(NEJVIC); private stav = new Float32Array(NEJVIC * 4); private bufery: THREE.InstancedBufferAttribute[]; private hledej = 0; private stred = { x: 1e9, z: 0 };

  constructor(private mapa: Mapa, private fyzika: Fyzika, private graf: Graf) {
    // Panáček: ke každému kusu si pamatujeme, která je to končetina a kterou barvu má dostat.
    const kus = (g: THREE.BufferGeometry, co: number, barva: number) => { const n = g.getAttribute('position').count, a = new Float32Array(n * 2); for (let i = 0; i < n; i++) a.set([co, barva], i * 2); g.setAttribute('udel', new THREE.BufferAttribute(a, 2)); return g; };
    const k = (s: number, v: number, h: number, x: number, y: number, z: number) => kvadr(s, v, h, x, y, z, '#ffffff');
    const tvar = slep(kus(k(0.42, 0.62, 0.28, 0, 1.16, 0), 0, 1), kus(k(0.29, 0.32, 0.29, 0, 1.68, 0), 0, 0), kus(k(0.33, 0.14, 0.33, 0, 1.86, 0.01), 0, 3), kus(k(0.33, 0.2, 0.1, 0, 1.72, 0.13), 0, 3), ...[-0.07, 0.07].map((x) => kus(kvadr(0.036, 0.055, 0.02, x, 1.7, -0.15, '#26252b'), 0, 0)),
      ...[-1, 1].flatMap((s, i) => [kus(k(0.17, 0.8, 0.2, s * 0.11, 0.44, 0), i + 1, 2), kus(k(0.12, 0.48, 0.14, s * 0.28, 1.2, 0), i + 3, 1), kus(k(0.11, 0.14, 0.12, s * 0.28, 0.9, 0), i + 3, 0)]));
    const g = new THREE.InstancedBufferGeometry(); for (const n of ['position', 'color', 'udel']) g.setAttribute(n, tvar.getAttribute(n));
    const buf = (jmeno: string, a: Float32Array, n: number) => { const b = new THREE.InstancedBufferAttribute(a, n); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(jmeno, b); return b; };
    this.bufery = [buf('misto', this.misto, 4), buf('uhel', this.uhel, 1), buf('stav', this.stav, 4)];
    for (const [jmeno, paleta, krok] of [['bKuze', PLET, 5], ['bVrch', VRCHY, 3], ['bSpodek', SPODKY, 7], ['bVlasy', VLASY, 5]] as const) {
      const b = new Uint8Array(NEJVIC * 3); for (let i = 0; i < NEJVIC; i++) { const h = parseInt(paleta[(i * krok + (i >> 2)) % paleta.length].slice(1), 16); b.set([h >> 16, (h >> 8) & 255, h & 255], i * 3); }
      g.setAttribute(jmeno, new THREE.InstancedBufferAttribute(b, 3, true));
    }
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }); ocaruj(m, 'lide');
    this.sit = new THREE.Mesh(g, m); this.sit.frustumCulled = false; this.sit.castShadow = this.sit.receiveShadow = true;
    const d = new THREE.MeshDepthMaterial(); d.onBeforeCompile = (s) => { s.vertexShader = LIDE_V + s.vertexShader.replace('#include <begin_vertex>', LIDE_BOD); }; this.sit.customDepthMaterial = d;
    this.lide = Array.from({ length: NEJVIC }, (_, i) => ({ i, gesto: null, stoji: 0, k: null, jde: null, zije: false, x: 0, y: 0, z: 0, uhel: 0, z0: 0, kam: 0, strana: 1, cx: 0, cz: 0, rychlost: 1.1 + (i * 7 % 6) * 0.12, faze: i, velikost: 0.9 + (i * 5 % 7) * 0.025, roste: 0, vx: 0, vy: 0, vz: 0, let: 0, premet: 0, hrozi: 0, klid: 0 }));
  }

  // Výška země včetně mostů.
  private zem(x: number, y: number, z: number) { return Math.max(this.mapa.vyska(x, z), y + 1.6 - this.fyzika.volno({ x, y: y + 1.6, z }, { x: 0, y: -1, z: 0 }, 5)); }

  private dalsi(c: Chodec) {
    const G = this.graf, moznosti = G.dal[c.kam].filter((i) => i !== c.z0), novy = moznosti.length ? moznosti[Math.floor(Math.random() * moznosti.length)] : c.z0;
    c.z0 = c.kam; c.kam = novy; this.cil(c);
  }
  // Místo na chodníku: vedle středu ulice, podle toho, jak je široká.
  private cil(c: Chodec) {
    const G = this.graf, dx = G.x[c.kam] - G.x[c.z0], dz = G.z[c.kam] - G.z[c.z0], d = Math.hypot(dx, dz) || 1, s = G.strana[c.kam] || 0.4;
    for (const k of [s, s * 0.7, s * 0.3]) { c.cx = G.x[c.kam] - dz / d * k * c.strana; c.cz = G.z[c.kam] + dx / d * k * c.strana; if (this.fyzika.jeVolno(c.cx, this.mapa.vyska(c.cx, c.cz), c.cz)) return; }
    c.cx = G.x[c.kam]; c.cz = G.z[c.kam];
  }
  private naskoc(c: Chodec, x: number, z: number, poprve: boolean) {
    for (let k = 0; k < 6; k++) {
      const i = this.bodyPobliz[Math.floor(Math.random() * this.bodyPobliz.length)]; if (i === undefined) return;
      const d = Math.hypot(this.graf.x[i] - x, this.graf.z[i] - z); if (d < (poprve ? 10 : BLIZKO) || d > DALEKO - 15 || !this.graf.dal[i].length) continue;
      c.z0 = i; c.kam = this.graf.dal[i][Math.floor(Math.random() * this.graf.dal[i].length)]; c.strana = Math.random() < 0.5 ? -1 : 1;
      this.cil(c); c.x = c.cx; c.z = c.cz; c.y = this.zem(c.x, this.mapa.vyska(c.x, c.z), c.z); this.dalsi(c); c.zije = true; c.roste = c.let = c.hrozi = c.klid = c.premet = 0; c.gesto = c.k = c.jde = null; c.stoji = 0; return;
    }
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
    const uskocili: Chodec[] = []; let n = 0;
    if ((this.hledej -= dt) < 0) {
      const skok = Math.hypot(x - this.stred.x, z - this.stred.z) > 60; this.hledej = 1; this.bodyPobliz = this.graf.poblizku(x, z, DALEKO); this.stred = { x, z };
      this.lide.forEach((c, i) => { if (i >= this.pocet || Math.hypot(c.x - x, c.z - z) > DALEKO + 12) c.zije = false; if (i < this.pocet && !c.zije) this.naskoc(c, x, z, skok); });
    }
    for (const c of this.lide) {
      if (!c.zije) continue;
      c.roste = Math.min(1, c.roste + dt * 3); c.klid -= dt; let rozkyv = 0, ruce = 0, faze = c.faze, navic = 0;
      const g = c.gesto; if (g && (g.t += dt) > TRVA[g.typ]) c.gesto = null;
      if (vuz && !c.let && this.hrozi(c, vuz)) { this.uskoc(c, vuz); if (c.klid < 0) uskocili.push(c); c.klid = 4; }
      if (c.let) {
        c.let += dt; c.vy -= 14 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.premet += (c.vy > -9 ? 9.2 : 0) * dt * (c.hrozi > 2.5 ? 1 : 0); ruce = 1;
        const zem = this.zem(c.x, c.y, c.z); if (c.y <= zem && c.vy < 0) { c.y = zem; c.let = 0; c.premet = 0; c.hrozi = 1.6; }
      } else if (c.hrozi > 0) { c.hrozi -= dt; ruce = 0.75 + 0.25 * Math.sin(c.hrozi * 22); if (vuz) this.otoc(c, vuz.poloha.x - c.x, vuz.poloha.z - c.z, dt * 8); }
      else if (c.jde) {
        const j = c.jde, dx = j.x - c.x, dz = j.z - c.z, d = Math.hypot(dx, dz); j.cas -= dt;
        if (d < 0.4 || j.cas < 0 || this.fyzika.volno({ x: c.x, y: c.y + 0.7, z: c.z }, { x: dx / d, y: 0, z: dz / d }, 0.8) < 0.75) { c.jde = null; c.stoji = j.pak; }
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
        const dx = c.cx - c.x, dz = c.cz - c.z, d = Math.hypot(dx, dz);
        if (d < 0.5) this.dalsi(c);
        else { const k = c.rychlost * dt / d; c.x += dx * k; c.z += dz * k; this.otoc(c, dx, dz, dt * 6); c.faze += dt * c.rychlost * 4.6; rozkyv = 0.5; }
        c.y += (this.zem(c.x, c.y, c.z) - c.y) * Math.min(1, dt * 12);
      }
      if (vuz) this.vytlac(c, vuz);
      this.misto.set([c.x, c.y + 0.03, c.z, c.velikost * c.roste], n * 4); if (!c.stoji || c.stoji <= 0) faze = c.faze; this.uhel[n] = c.uhel + navic; this.stav.set([faze, rozkyv, ruce, c.premet], n * 4); n++;
    }
    this.sit.geometry.instanceCount = n; this.sit.visible = n > 0; for (const b of this.bufery) b.needsUpdate = true;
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

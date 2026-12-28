// Lidé na lavičkách: sedí po dvou, povídají si a před vozidlem včas uskočí. Kdo to je a co říká, je v data/lavicky.json.
import * as THREE from 'three';
import data from '../data/lavicky.json';
import { OBLEK, Postava, type Vzhled } from './postava';
import type { Predmety } from './predmety';
import { pohled, vidi } from './vidi';
import type { Vozidlo } from './vozidlo';

type Lavicka = Predmety['veci'][number];
interface Dvojice { lide: Postava[]; reci: string[][]; kde: Lavicka | null; mista: THREE.Vector3[]; uhel: number; rec: number; veta: number; cas: number; pryc: number; bok: number; smer: { x: number; z: number } }
export interface OkoliLavicek { hrac: { x: number; z: number }; vuz: Vozidlo | null; hodina: number; mluvit: boolean; bublina: (t: string, kde: THREE.Vector3, cas: number) => void }
const DOHLED = 55, SEDI = 0.42, obsazena = (l: Lavicka) => (l.i * 7919 + 13) % 5 < 2;

export class Lavicky {
  najednou = 2; readonly dvojice: Dvojice[]; private lavicky: Lavicka[]; private hledej = 0; private ticho = 4;
  constructor(scena: THREE.Scene, predmety: Predmety, private vyska: (x: number, z: number) => number) {
    this.lavicky = predmety.veci.filter((v) => v.druh === 'lavicka' && obsazena(v));
    this.dvojice = data.dvojice.map((d) => ({ lide: d.lide.map((o) => { const p = new Postava({ ...OBLEK, batoh: null, ...o } as Vzhled); p.pridejDo(scena); p.ukaz(false); return p; }), reci: d.reci, kde: null, mista: [new THREE.Vector3(), new THREE.Vector3()], uhel: 0, rec: Math.floor(Math.random() * d.reci.length), veta: 0, cas: 2, pryc: 0, bok: 0, smer: { x: 1, z: 0 } }));
  }
  // Která dvojice kde sedí, se rozhoduje podle lavičky, takže na stejné lavičce sedí pořád stejní lidé.
  private rozsad(den: boolean) {
    const d = (l: Lavicka) => Math.hypot(l.x - pohled.x, l.z - pohled.z), blizke = den ? this.lavicky.filter((l) => d(l) < DOHLED).sort((a, b) => d(a) - d(b)) : [], chce: (Lavicka | null)[] = this.dvojice.map(() => null); let n = 0;
    for (const l of blizke) { const i = l.i % this.dvojice.length; if (n >= this.najednou) break; if (chce[i]) continue; chce[i] = l; n++; }
    this.dvojice.forEach((q, i) => { if (q.kde === chce[i] || q.pryc) return; q.kde = chce[i]; q.bok = 0; q.veta = 0; q.cas = 2; const l = q.kde; for (const p of q.lide) p.ukaz(!!l); if (!l) return; q.uhel = l.u - Math.PI / 2; [-SEDI, SEDI].forEach((z, k) => q.mista[k].set(l.x + Math.sin(l.u) * z + Math.cos(l.u) * 0.04, l.y + 0.05, l.z + Math.cos(l.u) * z - Math.sin(l.u) * 0.04)); });
  }
  obnov(dt: number, o: OkoliLavicek) {
    if ((this.hledej -= dt) < 0) { this.hledej = 0.5; this.rozsad(o.hodina > 7 && o.hodina < 21.5); } this.ticho -= dt;
    for (const q of this.dvojice) {
      const l = q.kde; if (!l) continue; const v = o.vuz, d = Math.hypot(l.x - o.hrac.x, l.z - o.hrac.z);
      if (v && !q.pryc) { const s = Math.sin(v.uhel), c = Math.cos(v.uhel), dx = l.x - v.poloha.x, dz = l.z - v.poloha.z, sm = Math.sign(v.v) || 1, vpred = (-dx * s - dz * c) * sm, b = dx * c - dz * s; if (l.pryc || (Math.abs(v.v) > 2.5 && vpred > -2.5 && vpred < 3 + Math.abs(v.v) * 0.7 && Math.abs(b) < v.p.r + 1.6)) { const m = b < 0 ? -1 : 1; q.smer = { x: c * m, z: -s * m }; q.pryc = 0.001; if (o.mluvit) o.bublina(data.uskok[Math.floor(Math.random() * data.uskok.length)], q.mista[0], 2.4); } }
      if (q.pryc) { q.pryc += dt; if (q.pryc > 3 && !l.pryc && (!v || Math.hypot(v.poloha.x - l.x, v.poloha.z - l.z) > 6)) q.pryc = 0; }
      q.bok += ((q.pryc ? 1 : 0) - q.bok) * Math.min(1, dt * (q.pryc ? 7 : 2.5)); if (q.bok < 0.02 && !q.pryc) q.bok = 0; if (!q.bok && !vidi(l.x, l.z, 6)) { for (const p of q.lide) p.telo.visible = false; continue; }
      for (const [k, p] of q.lide.entries()) {
        p.telo.visible = true; const m = q.mista[k]; if (!q.bok) { p.sedni(dt, m, q.uhel, 0); const t = performance.now() / 1000 + k * 3; p.hlava.rotation.y += (k ? 0.55 : -0.55) * (0.5 + 0.5 * Math.sin(t * 0.4)); continue; }
        const x = m.x + q.smer.x * q.bok * (2.5 + k * 0.7), z = m.z + q.smer.z * q.bok * (2.5 + k * 0.7), zem = this.vyska(x, z), skok = q.pryc && q.pryc < 0.6 ? Math.sin(q.pryc / 0.6 * Math.PI) * 0.7 : 0; p.stin.visible = true; p.stoj(dt, new THREE.Vector3(x, zem + 0.03 + skok, z), Math.atan2(-(o.hrac.x - x), -(o.hrac.z - z)), skok > 0, zem);
      }
      // Povídají si, jen když je kdo slyší
      if (d < 10 && o.mluvit && !q.bok && this.ticho < 0 && (q.cas -= dt) < 0) { const r = q.reci[q.rec % q.reci.length]; o.bublina(r[q.veta], q.mista[q.veta % 2], 2.9); this.ticho = 0; q.cas = 3.1; if (++q.veta >= r.length) { q.veta = 0; q.rec++; q.cas = 7 + Math.random() * 6; this.ticho = 5; } }
    }
  }
}

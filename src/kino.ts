// Kinosál za bistrem: plátno s oponou, čtyři řady sedadel, popcorn a film o tom, jak hra vznikla.
import * as THREE from 'three';
import bistro from '../data/bistro.json';
import dataFilmu from '../data/film.json';
import { vozik } from './bistro';
import { Film } from './film';
import type { Fyzika } from './fyzika';
import type { Polozka } from './napoje';
import { Podnik } from './podnik';
import { Pokoj, type Nekdo } from './pokoj';
import { barva, kvadr, slep } from './tvary';
import type { SvetUvnitr } from './vnitrky';
import { potlesk, tonKlaviru } from './zvuky';
import { sklad } from './sklad';

const data = bistro.kino, T = data.texty, ULOZENI = 'kaplice-film', RUDA = '#8f2638', TMAVA = '#2a1a26', SIRKA = 7.2, VYSKA = 4.05, STRED = 2.85, ZED = -5.5, $ = (id: string) => document.getElementById(id)!;
const RADY = [-0.9, 0.5, 1.9, 3.3], SEDADLA = [-3.2, -2.4, -1.6, -0.8, 0, 0.8, 1.6, 2.4, 3.2];
// Tichá filmová melodie: akordy C, a, F, G rozložené do osmin
const AKORDY = [[0, 7, 12, 16], [-3, 4, 9, 12], [-7, 0, 5, 9], [-5, 2, 7, 11]], RYTMUS = [0, 1, 2, 3, 2, 1];
const sedacka = () => slep(kvadr(0.6, 0.14, 0.52, 0, 0.42, -0.02, '#a8304a'), kvadr(0.62, 0.72, 0.12, 0, 0.82, 0.25, RUDA), kvadr(0.5, 0.52, 0.04, 0, 0.84, 0.18, '#a8304a'), kvadr(0.3, 0.36, 0.34, 0, 0.18, 0, '#1c1420'));

export class Kino extends Podnik {
  readonly pokoj: Pokoj; readonly jmeno = data.jmeno; readonly zpet = { kam: 'bistro', text: T.zpet }; readonly film = new Film(SIRKA, VYSKA); private opona: THREE.Group[] = []; private otevrena = 0; private zare: THREE.PointLight; private nebe: THREE.HemisphereLight; private slunce: THREE.DirectionalLight; private nota = -1; private videno = false; private divaci: Nekdo[];
  constructor(s: SvetUvnitr, fyzika: Fyzika) {
    super(s, { ...T, bezKavy: undefined }, data.nabidka as Polozka[]); this.lista = RUDA; try { this.videno = !!sklad.getItem(ULOZENI); } catch { /* soukromý režim */ }
    const p = this.pokoj = new Pokoj({ x: bistro.dvere.x + 40, z: bistro.dvere.z }, 12, 11, 4.8, { podlaha: '#4a2c3a', spara: '#33202a', stena: '#4d3140', pas: '#2f1e2a', pozadi: '#0c080c' }, { vyska: 5.4, odstup: 9.4, dlazdice: 1, svetla: ['#ffd9b0', 0.8, '#cfa9b4', '#3a2230', 1.5] });
    this.nebe = p.scena.children.find((o) => o instanceof THREE.HemisphereLight) as THREE.HemisphereLight; this.slunce = p.scena.children.find((o) => o instanceof THREE.DirectionalLight) as THREE.DirectionalLight;
    // Plátno v černém rámu, pódium a opona ze dvou půlek
    p.dej(slep(kvadr(SIRKA + 0.4, VYSKA + 0.4, 0.06, 0, STRED, 0, '#0d0a0f'), kvadr(SIRKA + 2.4, 0.5, 0.9, 0, 0.25, 0.45, '#3a2520'), kvadr(SIRKA + 2.5, 0.05, 1, 0, 0.52, 0.45, '#6b4632')), 0, ZED + 0.03); p.zed(0, ZED + 0.5, SIRKA + 2.5, 1.4, 1);
    this.film.skupina.position.set(0, STRED, ZED + 0.08); p.skupina.add(this.film.skupina); const latka = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    for (const q of [-1, 1]) { const g = new THREE.Group(), w = SIRKA / 2 + 0.35, n = 13; g.add(new THREE.Mesh(slep(...Array.from({ length: n }, (_, i) => barva(new THREE.CylinderGeometry(w / n / 1.7, w / n / 1.5, VYSKA + 0.7, 7).translate(-q * (i + 0.5) * (w / n), 0, 0), i % 2 ? '#a02a40' : RUDA))), latka)); g.position.set(q * w, STRED, ZED + 0.32); p.skupina.add(g); this.opona.push(g); }
    p.dej(slep(kvadr(SIRKA + 1.6, 0.42, 0.34, 0, STRED + VYSKA / 2 + 0.36, 0.3, RUDA), ...Array.from({ length: 12 }, (_, i) => barva(new THREE.CylinderGeometry(0.36, 0.36, 0.1, 12, 1, false, Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).translate(-3.99 + i * 0.725, STRED + VYSKA / 2 + 0.18, 0.44), i % 2 ? '#a02a40' : '#e0b13f'))), 0, ZED);
    // Sedadla. Tři místa jsou obsazená nebo mají výhled na šlápoty.
    const mista: { x: number; z: number }[] = []; for (const z of RADY) { p.dej(slep(...SEDADLA.map((x) => sedacka().translate(x, 0, 0)), ...[...SEDADLA, 4].map((x) => kvadr(0.08, 0.08, 0.46, x - 0.4, 0.62, 0, '#1c1420'))), 0, z); p.zed(0, z + 0.06, 7.2, 0.9, 0.56); for (const x of SEDADLA) mista.push({ x, z }); }
    this.divaci = data.divaci.map((d, i) => { const m = [{ x: -1.6, z: RADY[1] }, { x: 2.4, z: RADY[2] }][i], n = p.clovek({ ...d, dal: 1 }, m.x, m.z, 0); n.f.sedi = true; mista.splice(mista.findIndex((q) => q.x === m.x && q.z === m.z), 1); return n; });
    for (const m of mista) this.sedatko({ ...m, u: 0, stul: { x: m.x + 0.36, z: m.z - 0.16, y: 0.66 } });
    // Vozík s popcornem a světla na stěnách
    p.dej(vozik(), -4.9, 4.7, 0.2, [1.2, 1.9, 0.9]); p.misto(-4.7, 3.7, 0.95, T.objednat, () => this.nabidka());
    const svitidla = new THREE.Mesh(slep(...[-1, 1].flatMap((q) => [-2.6, 0.4, 3.2].map((z) => slep(kvadr(0.12, 0.5, 0.3, q * 5.9, 2.3, z, '#ffdf9a'), kvadr(0.06, 0.6, 0.4, q * 5.96, 2.3, z, '#6b4632')))), ...RADY.flatMap((z) => [-1, 1].map((q) => kvadr(0.05, 0.05, 0.2, q * 3.72, 0.12, z, '#ffb84a')))), new THREE.MeshBasicMaterial({ vertexColors: true })); p.skupina.add(svitidla);
    for (const [x, u] of [[-5.96, Math.PI / 2], [5.96, -Math.PI / 2]] as const) p.napis('TICHO, PROSÍM\nCHROUPÁNÍ POVOLENO', x, 3.4, -1.1, 2.6, 0.62, TMAVA, '#e8c98a', u);
    this.zare = new THREE.PointLight('#fff', 0, 15, 1.1); this.zare.position.set(0, STRED, ZED + 1.6); p.skupina.add(this.zare); p.hotovo(fyzika);
  }
  sedni(q: Parameters<Podnik['sedni']>[0]) { super.sedni(q); if (this.film.stav !== 'bezi') { this.s.ui.hlaska(T.zacina, 3); this.film.pust(); this.nota = -1; } }
  akce() { const a = super.akce(); if (a && !a.hlavni) { if (this.film.stav === 'bezi') a.hlavni = { text: T.dalsi, udelej: () => this.film.dal() }; else a.hlavni = { text: T.pustit, udelej: () => this.film.pust() }; } return a; }
  // Kam se má dívat kamera, když se sedí a promítá: rovně na plátno, ať se vejde celé.
  zaber() { const { stred } = this.pokoj; return this.sedi && this.film.stav === 'bezi' ? { x: stred.x, y: STRED, z: stred.z + ZED, sirka: SIRKA + 0.7, vyska: VYSKA, oko: 2.5, aspon: Math.min(6.9, this.sedi.z - ZED + 1.9) } : null; }
  vstup() { this.film.zastav(); this.otevrena = 0; }
  ven() { super.ven(); this.film.zastav(); $('titulky').textContent = ''; document.documentElement.classList.remove('promita'); }

  obnov(dt: number) {
    super.obnov(dt); const f = this.film, bezi = f.stav === 'bezi'; this.otevrena += ((bezi ? 1 : 0) - this.otevrena) * Math.min(1, dt * 2.2); for (const g of this.opona) g.scale.x = 1 - this.otevrena * 0.9;
    if (f.obnov(dt)) this.dokoukano(); document.documentElement.classList.toggle('promita', bezi && !!this.sedi); const t = $('titulky'); if (t.textContent !== f.text) t.textContent = f.text;
    // Když se promítá, sál ztmavne a svítí hlavně plátno, a to barvou právě promítaného obrázku.
    const tma = this.otevrena; this.nebe.intensity = 1.5 - tma * 1.15; this.slunce.intensity = 0.8 - tma * 0.74; this.zare.color.copy(f.barva); this.zare.intensity = tma * 16 * f.svetlo;
    if (bezi && f.cas > 3 && this.s.zvuky()) { const n = Math.floor((f.cas - 3) / 0.42); if (n !== this.nota) { this.nota = n; const a = AKORDY[Math.floor(n / 12) % 4]; tonKlaviru(a[RYTMUS[n % 6]], 0, 0.32); } }
  }
  private dokoukano() {
    const { ui, prusvih, zvuky } = this.s; if (zvuky()) potlesk(); for (const d of this.divaci) if (!d.f.gesto) this.s.bublina(d, d.hlasky[1], 3.5);
    if (this.videno) { ui.hlaska(T.konec, 5); return; } this.videno = true; try { sklad.setItem(ULOZENI, '1'); } catch { /* soukromý režim */ } prusvih.vydelej(dataFilmu.odmena); ui.hlaska(T.odmena.replace('{kolik}', String(dataFilmu.odmena)), 6);
  }
}

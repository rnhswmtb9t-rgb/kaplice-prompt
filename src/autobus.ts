// Jízda autobusem z nádraží: autobus jede sám po ulicích k vybrané zastávce, hráč se veze a rozhlíží. Zastávky a hlášky jsou v data/autobus.json.
import * as THREE from 'three';
import data from '../data/autobus.json';
import type { Chodci } from './chodci';
import type { Fyzika } from './fyzika';
import type { Graf } from './graf';
import type { Hrac } from './hrac';
import type { Kamera } from './kamera';
import type { Mapa } from './mapa';
import { TVARY } from './mista';
import type { Ovladani } from './ovladani';
import type { Rozhrani } from './rozhrani';
import { spolecne } from './svetlo';
import { dil } from './tvary';
import type { Vozidlo } from './vozidlo';
import { cink, klakson, sum } from './zvuky';

export interface Zastavka { id: string; jmeno: string; x: number; z: number }
interface Svet { mapa: Mapa; fyzika: Fyzika; graf: Graf; h: Hrac; kamera: Kamera; ovladani: Ovladani; ui: Rozhrani; chodci: Chodci; scena: THREE.Scene; zvuky: () => boolean; vibruj: (ms: number) => void; postava: (je: boolean) => void }
const T = data.texty, KROK = 2, $ = (id: string) => document.getElementById(id)!, vyber = <X>(a: X[]) => a[Math.floor(Math.random() * a.length)], uhelMezi = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

const ROZMER = { r: 1.25, d: 4.7 };      // pro chodce: půlka šířky a vzdálenost ke krajům
export class Autobus {
  bezi = false; readonly poloha = new THREE.Vector3(); s = 0; v = 0; delka = 0; private x: number[] = []; private z: number[] = []; private nx: number[] = []; private nz: number[] = []; private uhyb: number[] = []; private bus: THREE.Mesh | null = null; private kam: Zastavka = data.zastavky[0]; private uhel = 0; private sklon = 0.34; private vlastni = 0; private odstup = 15; private rec = 0; private hluk = 0; private stoji = 0; private cil = new THREE.Vector3(); private smer = new THREE.Vector3();
  constructor(private s_: Svet) {}
  get zastavky(): Zastavka[] { return data.zastavky; }

  // Trasa po ulicích: vyhladí se zatáčky a jede se kousek vpravo od středu silnice.
  private trasa(k: Zastavka) {
    const { graf } = this.s_, c = graf.cesta(graf.pobliz(data.start), graf.pobliz(k), 9000, true, 14), b: [number, number][] = [], volno: number[] = []; let zbyva = 0;
    for (let i = 1; i < c.length; i++) { const ax = graf.x[c[i - 1]], az = graf.z[c[i - 1]], bx = graf.x[c[i]], bz = graf.z[c[i]], L = Math.hypot(bx - ax, bz - az); if (L < 0.01) continue; let t = zbyva; for (; t < L; t += KROK) { b.push([ax + (bx - ax) * t / L, az + (bz - az) * t / L]); volno.push(Math.max(0, Math.min(1.6, Math.min(graf.strana[c[i - 1]], graf.strana[c[i]]) - 1.6))); } zbyva = t - L; }
    let p = b; for (let kolo = 0; kolo < 3; kolo++) p = p.map((q, i) => { const o = Math.min(3, i, p.length - 1 - i); let x = 0, z = 0; for (let j = -o; j <= o; j++) { x += p[i + j][0]; z += p[i + j][1]; } return o ? [x / (2 * o + 1), z / (2 * o + 1)] : q; });
    this.x = []; this.z = []; this.nx = []; this.nz = []; this.uhyb = [];
    p.forEach(([x, z], i) => { const a = p[Math.max(0, i - 2)], d = p[Math.min(p.length - 1, i + 2)], L = Math.hypot(d[0] - a[0], d[1] - a[1]) || 1, o = volno.slice(Math.max(0, i - 4), i + 5), m = Math.min(1, i / 8, (p.length - 1 - i) / 8) * o.reduce((q, w) => q + w, 0) / o.length, nx = -(d[1] - a[1]) / L, nz = (d[0] - a[0]) / L; this.nx.push(nx); this.nz.push(nz); this.x.push(x + nx * m); this.z.push(z + nz * m); }); this.delka = (p.length - 1) * KROK;
  }
  // Kousek před autobusem se hledá, kudy se vejde: když je vedle silnice dům, sloupek nebo zaparkované auto, uhne se.
  private priprav(i: number) {
    const { fyzika, mapa } = this.s_, volno = (o: number) => [-1.15, 0, 1.15].every((w) => { const x = this.x[i] + this.nx[i] * (o + w), z = this.z[i] + this.nz[i] * (o + w); return fyzika.jeVolno(x, mapa.vyska(x, z) + 0.7, z); }), pred = this.uhyb[i - 1] ?? 0;
    return [0, pred, -0.4, 0.4, -0.8, 0.8, -1.2, 1.2, -1.6, 1.6, -2, 2, -2.5, 2.5, -3, 3].find(volno) ?? pred;
  }
  private bokem(i: number) { let k = 0, n = 0; for (let j = Math.max(0, i - 4); j <= i + 4; j++) if (this.uhyb[j] !== undefined) { k += this.uhyb[j]; n++; } return n ? k / n : 0; }
  private bod(s: number, ven: THREE.Vector3) {
    const q = Math.max(0, Math.min(this.x.length - 1.001, s / KROK)), i = Math.floor(q), t = q - i; while (this.uhyb.length < Math.min(this.x.length, i + 6)) this.uhyb.push(this.priprav(this.uhyb.length));
    const a = this.bokem(i), b = this.bokem(i + 1), x = (this.x[i] + this.nx[i] * a) * (1 - t) + (this.x[i + 1] + this.nx[i + 1] * b) * t, z = (this.z[i] + this.nz[i] * a) * (1 - t) + (this.z[i + 1] + this.nz[i + 1] * b) * t; return ven.set(x, this.s_.mapa.vyska(x, z), z);
  }

  zacni(k: Zastavka) {
    this.s_.ui.schovejBublinu();
    const { scena, ui, kamera, h } = this.s_; this.kam = k; this.trasa(k); if (this.x.length < 12) return false; this.s_.fyzika.nactiOkoli(this.x[3], this.z[3], true); this.bezi = true; this.s = 6; this.v = 0; this.stoji = 0; this.rec = 5; this.vlastni = 0; this.odstup = 15;
    if (!this.bus) this.bus = dil(TVARY.autobusZeleny()); scena.add(this.bus); this.umisti(1); this.uhel = this.bus.rotation.y; this.cil.copy(this.poloha); this.s_.postava(false); kamera.zmenVelikost(); document.documentElement.classList.add('uvnitr'); $('skok').hidden = true; for (const e of ['nabidka-tl', 'pozar-tl', 'mluv', 'nasednout']) $(e).hidden = true; h.rychlost = 0;
    ui.hlaska(T.start.replace('{kam}', k.jmeno), 5); this.s_.fyzika.nactiOkoli(this.poloha.x, this.poloha.z, true); if (this.s_.zvuky()) klakson(); return true;
  }
  // Vůz stojí na dvou nápravách: podle nich se natočí a nakloní do kopce.
  private umisti(k: number) {
    const a = this.bod(this.s + 3.6, new THREE.Vector3()), b = this.bod(this.s - 3.1, new THREE.Vector3()), v = this.bus!, d = a.clone().sub(b), L = Math.hypot(d.x, d.z) || 1, u = Math.atan2(-d.x, -d.z); this.poloha.copy(a).add(b).multiplyScalar(0.5);
    v.rotation.order = 'YXZ'; v.rotation.y += uhelMezi(v.rotation.y, u) * k; v.rotation.x += (Math.atan2(d.y, L) - v.rotation.x) * k; v.position.x = this.poloha.x; v.position.z = this.poloha.z; v.position.y += (this.poloha.y - v.position.y) * k;
  }
  private zatacka(s: number) { const a = this.bod(s - 4, new THREE.Vector3()), b = this.bod(s, new THREE.Vector3()), c = this.bod(s + 4, new THREE.Vector3()); return Math.abs(uhelMezi(Math.atan2(b.x - a.x, b.z - a.z), Math.atan2(c.x - b.x, c.z - b.z))); }

  snimek(dt: number, hraje: boolean) {
    const { ui, kamera, ovladani: o, fyzika, mapa, chodci, zvuky } = this.s_, v = this.bus!; o.obnov(); o.skok = false; $('dvere-tl').hidden = !hraje; if ($('dvere-tl').textContent !== T.vystoupit) $('dvere-tl').textContent = T.vystoupit; $('vstat-tl').hidden = true;
    if (hraje) {
      // Do zatáčky a před zastávkou autobus přibrzdí
      let ostra = 0; for (let d = 2; d < 20; d += 4) ostra = Math.max(ostra, this.zatacka(this.s + d)); const zbyva = this.delka - 5 - this.s, chce = Math.min(15, 15 - Math.min(9.5, ostra * 15), Math.sqrt(Math.max(0, zbyva) * 3) + 0.4); this.v += Math.max(-7 * dt, Math.min(2.8 * dt, chce - this.v));
      if (zbyva < 0.6) { if (!this.stoji) { ui.hlaska(vyber(T.konecna).replace('{kam}', this.kam.jmeno), 5); if (zvuky()) cink(); this.s_.vibruj(40); } this.v = 0; if ((this.stoji += dt) > 1.6) { this.vystup(); return; } } else this.s += this.v * dt;
      this.umisti(Math.min(1, dt * 9)); fyzika.nactiOkoli(this.poloha.x, this.poloha.z); if ((this.rec -= dt) < 0 && zbyva > 60) { this.rec = 9; ui.hlaska(vyber(T.cestou), 4.5); } if ((this.ulice -= dt) < 0) { this.ulice = 0.6; const u = mapa.ulicePobliz(this.poloha.x, this.poloha.z, true); if (u.vzdalenost < 14) ui.ukazUlici(u.jmeno); } if ((this.hluk -= dt) < 0 && zvuky()) { this.hluk = 0.24; sum(0.05 + this.v * 0.004, 90 + this.v * 7); }
    }
    chodci.obnov(hraje ? dt : 0, this.poloha.x, this.poloha.z, { poloha: this.poloha, v: this.v, uhel: v.rotation.y, p: ROZMER } as unknown as Vozidlo);
    // Kamera letí za autobusem, tahem se dá rozhlédnout
    const c = 0.0048 * kamera.citlivost; this.vlastni = Math.max(-3.2, Math.min(3.2, this.vlastni - o.pohled.x * c - o.smer.x * dt * 1.4)); this.sklon = Math.max(0.12, Math.min(1.1, this.sklon + o.pohled.y * c)); this.odstup = Math.max(11, Math.min(26, this.odstup * (1 + o.priblizeni * 0.004))); o.pohled.x = o.pohled.y = o.priblizeni = 0;
    if (performance.now() / 1000 - o.posledniPohled > 2.5) this.vlastni *= 1 - Math.min(1, dt * 0.8); this.uhel += uhelMezi(this.uhel, v.rotation.y) * Math.min(1, dt * 1.9); const u = this.uhel + this.vlastni, q = Math.cos(this.sklon), p = kamera.oko.position; this.cil.x = this.poloha.x; this.cil.z = this.poloha.z; this.cil.y += (this.poloha.y + 3 - this.cil.y) * Math.min(1, dt * 8 || 1);
    this.smer.set(Math.sin(u) * q, Math.sin(this.sklon), Math.cos(u) * q); const volno = fyzika.volno(this.cil, this.smer, this.odstup + 0.5) - 0.5, mame = Math.max(8.5, volno); this.ted += (mame - this.ted) * Math.min(1, dt * (mame < this.ted ? 9 : 2)); spolecne.uVyrez.value += ((volno < 8.5 ? 1 : 0) - spolecne.uVyrez.value) * Math.min(1, dt * 5); spolecne.uHrac.value.copy(this.cil);
    p.copy(this.cil).addScaledVector(this.smer, this.ted); p.y = Math.max(p.y, mapa.vyska(p.x, p.z) + 1); kamera.oko.rotation.set(-this.sklon * 0.86, u, 0, 'YXZ'); kamera.oko.updateMatrixWorld();
  }
  private ted = 15; private ulice = 0;

  // Vystoupí tam, kde autobus zrovna je. Na konečné stejně.
  vystup() {
    const { h, kamera, fyzika, ui } = this.s_, u = this.bus!.rotation.y, naKonci = this.stoji > 0; this.zrus(); let nej: [number, number] = [this.poloha.x, this.poloha.z];
    hledej: for (const d of [3.4, 4.6, 6]) for (const [a, b] of [[1, 0], [1, 2.5], [1, -2.5], [-1, 0]]) { const x = this.poloha.x + Math.cos(u) * d * a - Math.sin(u) * b, z = this.poloha.z - Math.sin(u) * d * a - Math.cos(u) * b; fyzika.nactiOkoli(x, z, true); if (fyzika.jeVolno(x, this.s_.mapa.vyska(x, z) + 0.15, z) && !this.s_.mapa.jeVoda(x, z)) { nej = [x, z]; break hledej; } }
    h.presun(...nej); if (!fyzika.jeVolno(h.poloha.x, h.poloha.y + 0.1, h.poloha.z)) h.naUlici(); h.natoceni = kamera.uhel = u; kamera.skoc(h.poloha); if (!naKonci) ui.hlaska(vyber(T.driv), 4);
  }
  // Konec jízdy bez vystupování (hráč si třeba nechal přivolat auto)
  zrus() { if (!this.bezi) return; this.bezi = false; this.bus!.removeFromParent(); this.s_.postava(true); document.documentElement.classList.remove('uvnitr'); $('skok').hidden = false; $('dvere-tl').hidden = true; spolecne.uVyrez.value = 0; this.s_.ovladani.pust(); }
}

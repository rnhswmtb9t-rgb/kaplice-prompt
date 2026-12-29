// Závod na 100 metrů: postava běží sama po dráze, rychlost dává rychlost klepání. Startér to napíná, předčasný start neplatí.
import * as THREE from 'three';
import data from '../data/stovka.json';
import type { Fyzika } from './fyzika';
import type { Hrac } from './hrac';
import type { Lide } from './lide';
import type { Mapa } from './mapa';
import type { Nastroje } from './nastroje';
import { OBLEK, Postava } from './postava';
import type { Prusvih } from './prusvih';
import { tabule } from './rekord';
import type { Rozhrani } from './rozhrani';
import { barva, dil, kvadr, slep } from './tvary';
import { cink, fanfara, pip, pistalka, startPip } from './zvuky';
import { sklad } from './sklad';

const T = data.texty, ULOZENI = 'kaplice-stovka', $ = (id: string) => document.getElementById(id)!, D = data.smer, B = [D[1], -D[0]];      // B = do boku, od dráhy 1 k dráze 6
const nahoda = ([a, b]: number[]) => a + Math.random() * (b - a), cas2 = (s: number) => s.toFixed(2).replace('.', ',');
const UHEL = Math.atan2(-D[0], D[1]);
interface Svet { mapa: Mapa; fyzika: Fyzika; h: Hrac; postava: Postava; lide: Lide; nastroje: Nastroje; prusvih: Prusvih; ui: Rozhrani; scena: THREE.Scene; zvuky: () => boolean; vibruj: (ms: number) => void }
interface Souper { d: (typeof data.souperi)[number]; p: Postava | null; holub: THREE.Mesh | null; s: number; v: number; T: number; reakce: number; zobe: number; cil: number; faze: number }

// Holub: tělo, krk, hlava, zobák, ocas a nožky
const tvarHolub = () => slep(barva(new THREE.IcosahedronGeometry(0.2, 1).scale(0.8, 0.8, 1.35).translate(0, 0.3, 0), '#8d99a6'), barva(new THREE.IcosahedronGeometry(0.1, 1).scale(1, 1.5, 1).translate(0, 0.46, -0.2), '#4f8a76'), barva(new THREE.IcosahedronGeometry(0.085, 1).translate(0, 0.6, -0.25), '#6d7986'), barva(new THREE.ConeGeometry(0.03, 0.1, 5).rotateX(-Math.PI / 2).translate(0, 0.59, -0.36), '#d8a23a'), kvadr(0.16, 0.03, 0.24, 0, 0.32, 0.33, '#6d7986'), ...[-0.06, 0.06].flatMap((x) => [kvadr(0.02, 0.18, 0.02, x, 0.09, 0, '#d86a4a'), kvadr(0.05, 0.02, 0.1, x, 0.01, -0.03, '#d86a4a')]), ...[-0.17, 0.17].map((x) => kvadr(0.03, 0.16, 0.36, x, 0.32, 0.04, '#77838f')), kvadr(0.3, 0.05, 0.1, 0, 0.42, -0.12, '#d8432f'));

export class Stovka {
  stav: 'klid' | 'naMista' | 'odpocet' | 'beh' | 'dobeh' | 'vysledek' = 'klid'; readonly skupina = new THREE.Group(); nej = 0; medaile: string[] = []; cas = 0; reakce = 0; s = 0; v = 0; neplatny = false;
  private tempo = 0; private dalsi = 0; private cislo = 3; private po = 0; private souperi: Souper[]; private krida: () => void; private kamera0 = new THREE.Vector3(); private skok = true; private hajnyDoma: { x: number; z: number; u: number } | null = null;

  constructor(private sv: Svet) {
    const { mapa, scena, fyzika } = sv;
    try { const u = JSON.parse(sklad.getItem(ULOZENI) ?? '{}'); if (Number.isFinite(u?.nej) && u.nej > 5) this.nej = u.nej; if (Array.isArray(u?.medaile)) this.medaile = data.medaile.map((m) => m.id).filter((id) => u.medaile.includes(id)); } catch { /* poškozené uložení */ }
    this.souperi = data.souperi.map((d) => { const holub = d.holub ? dil(tvarHolub()) : null, p = holub ? null : new Postava({ ...OBLEK, ...d.obleceni } as typeof OBLEK); if (holub) { holub.visible = false; scena.add(holub); } if (p) { p.pridejDo(scena); p.ukaz(false); } return { d, p, holub, s: 0, v: 0, T: 12, reakce: 0.2, zobe: 0, cil: 0, faze: 0 }; });
    // Cíl: kostkovaný pruh a brána s nápisem. Vedle startu tabule s rekordem.
    const c = this.bod(data.delka, 0), y = mapa.vyska(c.x, c.z), kusy: THREE.BufferGeometry[] = []; for (let i = 0; i < 24; i++) for (let j = 0; j < 2; j++) { const q = this.bod(data.delka + (j - 0.5) * 0.3, (i - 11.5) * 0.305); kusy.push(barva(new THREE.PlaneGeometry(0.305, 0.3).rotateX(-Math.PI / 2).rotateY(UHEL).translate(q.x - c.x, mapa.vyska(q.x, q.z) - y + 0.075, q.z - c.z), (i + j) % 2 ? '#1d1f22' : '#f7f5ef')); }
    const sloupy = [-4.4, 4.4].map((b) => ({ b, ...this.bod(data.delka, b) })); for (const q of sloupy) { const h = mapa.vyska(q.x, q.z); kusy.push(kvadr(0.12, 3.6, 0.12, q.x - c.x, h - y + 1.8, q.z - c.z, '#c9281f')); fyzika.zaparkuj(`cil ${q.b}`, { x: q.x, y: h, z: q.z, uhel: UHEL, sirka: 0.2, vyska: 3, delka: 0.2 }); }
    const brana = dil(slep(...kusy)); brana.position.set(c.x, y, c.z); this.skupina.add(brana);
    const pis = (k: CanvasRenderingContext2D, W: number, V: number, pozadi: string, inkoust: string, radky: string[]) => { k.fillStyle = pozadi; k.fillRect(0, 0, W, V); k.fillStyle = inkoust; k.textAlign = 'center'; k.textBaseline = 'middle'; radky.forEach((r, i) => { let v = V / radky.length * 0.74; do k.font = `800 ${v}px system-ui, sans-serif`; while (k.measureText(r).width > W * 0.9 && (v -= 2) > 8); k.fillText(r, W / 2, V * (i + 0.52) / radky.length); }); };
    for (const o of [0, Math.PI]) { const t = tabule(8.8, 0.8, (k, W, V) => pis(k, W, V, '#c9281f', '#fff', [T.banner])); t.m.position.set(c.x, y + 3.45, c.z); t.m.rotation.y = UHEL + o; t.m.translateZ(0.07); this.skupina.add(t.m); }
    const t = tabule(1.9, 1.05, (k, W, V) => pis(k, W, V, '#23456b', '#fff', [T.tabule, this.nej ? `${cas2(this.nej)} s` : T.prazdna])), q = this.bod(data.tabule.vpred, data.tabule.bok), h = mapa.vyska(q.x, q.z), u = UHEL - Math.PI / 2 - 0.35; t.m.position.set(q.x, h + 1.7, q.z); t.m.rotation.y = u; t.m.translateZ(0.05); this.krida = t.prekresli; this.skupina.add(t.m);
    const stojan = dil(slep(kvadr(2, 1.15, 0.06, 0, 1.7, 0, '#e9e7e0'), kvadr(0.08, 2.3, 0.08, -0.8, 1.1, -0.06, '#8b8f92'), kvadr(0.08, 2.3, 0.08, 0.8, 1.1, -0.06, '#8b8f92'))); stojan.position.set(q.x, h, q.z); stojan.rotation.y = u; this.skupina.add(stojan); fyzika.zaparkuj('tabule oval', { x: q.x, y: h, z: q.z, uhel: u, sirka: 2, vyska: 2.3, delka: 0.3 }); scena.add(this.skupina);
    $('stovka').addEventListener('pointerdown', (e) => { if ((e.target as HTMLElement).closest('button')) return; e.preventDefault(); this.klep(); });
    addEventListener('keydown', (e) => { if (!e.repeat && this.stav !== 'klid' && this.stav !== 'vysledek' && /^(Space|Arrow|Key[ADFJK])/.test(e.code)) this.klep(); });
    $('stovka-znovu').textContent = T.znovu; $('stovka-konec').textContent = T.konec; $('stovka-klep').textContent = T.klep; $('stovka-znovu').onclick = () => this.pripravit(); $('stovka-konec').onclick = () => this.konec();
  }
  get bezi() { return this.stav !== 'klid'; }
  get start() { return this.bod(0, 0); }
  // Místo na dráze: kolik metrů od startu a kolik do boku od středu
  private bod(vpred: number, bok: number) { return { x: data.start.x + D[0] * vpred + B[0] * bok, z: -(data.start.sever + D[1] * vpred + B[1] * bok) }; }
  private bokDrahy(i: number) { return (i - 3.5) * data.drahaSirka; }

  zacni() {
    const { h, nastroje, prusvih, lide } = this.sv; prusvih.konec(); nastroje.schovej(); document.documentElement.classList.add('zavod'); $('stovka').hidden = false; h.podlaha = null;
    const hajny = lide.osoby.find((o) => o.d.id === 'hajny'); if (hajny) { this.hajnyDoma = { ...hajny.f.doma }; const q = this.bod(data.starter.vpred, data.starter.bok); hajny.f.presun({ ...q, u: UHEL + Math.PI / 2 }); } this.pripravit();
  }
  private pripravit() {
    const { h, fyzika } = this.sv, p = this.bod(0, this.bokDrahy(data.mojeDraha)); fyzika.nactiOkoli(p.x, p.z, true); this.stav = 'naMista'; this.dalsi = 2.1; this.cislo = 3; this.cas = this.s = this.v = this.tempo = this.reakce = this.po = 0; this.neplatny = false; this.skok = true; h.natoceni = UHEL;
    for (const s of this.souperi) { s.s = s.v = s.cil = s.faze = 0; s.T = nahoda(s.d.cas); s.reakce = 0.14 + Math.random() * 0.2; s.zobe = 'zobani' in s.d && Math.random() < s.d.zobani! ? 1.5 : 0; s.p?.ukaz(true); if (s.holub) s.holub.visible = true; }
    $('stovka-vysledek').hidden = true; $('stovka-klep').hidden = false; $('stovka-klep').classList.remove('ted'); $('stovka-velke').textContent = T.naMista; $('stovka-rada').textContent = T.rada; $('stovka-cas').textContent = '0,00'; this.postav();
  }
  // Klepnutí: před startem je to předčasný start, potom krok.
  klep() {
    if (this.stav === 'odpocet') { this.neplatny = true; this.stav = 'dobeh'; this.po = 1.1; if (this.sv.zvuky()) pistalka(); this.sv.vibruj(120); $('stovka-velke').textContent = T.predcasny; $('stovka-klep').classList.remove('ted'); return; }
    if (this.stav !== 'beh') return; if (!this.reakce) this.reakce = Math.max(0.001, this.cas); this.tempo = Math.min(17, this.tempo + 1 / 0.55); const k = $('stovka-klep'); k.style.transform = `translateX(-50%) scale(${this.tempo % 2 > 1 ? 0.94 : 1.03})`;
  }
  private postav() {
    const { h, mapa } = this.sv, p = this.bod(this.s, this.bokDrahy(data.mojeDraha)); h.postav(p.x, mapa.vyska(p.x, p.z) + 0.03, p.z); h.rychlost = this.v; h.natoceni = UHEL;
  }

  obnov(dt: number) {
    this.skupina.visible = Math.hypot(this.sv.h.poloha.x + 673, this.sv.h.poloha.z + 66) < 260; if (this.stav === 'klid' || !dt) return; const zvuk = this.sv.zvuky();
    if (this.stav === 'naMista' || this.stav === 'odpocet') {
      if ((this.dalsi -= dt) < 0) {
        if (this.cislo > 0) { this.stav = 'odpocet'; $('stovka-velke').textContent = String(this.cislo); $('stovka-rada').textContent = ''; this.cislo--; this.dalsi = nahoda(this.cislo ? data.odpocet.cislo : data.odpocet.start); if (zvuk) pip(); }
        else { this.stav = 'beh'; $('stovka-velke').textContent = T.start; $('stovka-klep').classList.add('ted'); if (zvuk) startPip(); this.sv.vibruj(60); }
      }
    } else if (this.stav === 'beh' || this.stav === 'dobeh') {
      if (!this.neplatny) {
        this.cas += this.stav === 'beh' ? dt : 0; this.tempo *= Math.exp(-dt / 0.55); const chci = this.stav === 'beh' ? 10.9 * (1 - Math.exp(-this.tempo / 5.6)) : 0; this.v += (chci - this.v) * Math.min(1, dt / (chci > this.v ? 0.75 : 1)); this.s += this.v * dt;
        for (const s of this.souperi) this.krokSoupere(s, dt); if (this.stav === 'beh') { $('stovka-cas').textContent = cas2(this.cas); if (this.cas > 1) $('stovka-velke').textContent = ''; $('stovka-pruh').style.transform = `scaleX(${Math.min(1, this.v / 10)})`; }
        if (this.stav === 'beh' && this.s >= data.delka) { this.cas -= (this.s - data.delka) / Math.max(1, this.v); $('stovka-cas').textContent = cas2(this.cas); this.stav = 'dobeh'; this.po = 1.7; $('stovka-velke').textContent = T.cil; $('stovka-klep').hidden = true; this.sv.vibruj(80); if (zvuk) cink(); }
        else if (this.stav === 'beh' && this.cas > 60) { this.neplatny = true; this.stav = 'dobeh'; this.po = 0; }
      }
      if (this.stav === 'dobeh' && (this.po -= dt) < 0) this.vysledek();
    }
    this.postav(); this.kresliSoupere(dt);
  }
  private krokSoupere(s: Souper, dt: number) {
    const t = this.cas + (this.stav === 'dobeh' ? 1.7 - this.po : 0) - s.reakce; if (t < 0) return; const max = data.delka / (s.T - s.reakce - 0.75), zobe = s.zobe > 0 && s.s > 42; if (zobe) s.zobe -= dt;
    const chci = zobe ? 0 : s.s > data.delka + 7 ? 0 : max * (1 + 0.04 * Math.sin(this.cas * 2 + s.d.draha)); s.v += (chci - s.v) * Math.min(1, dt / (zobe ? 0.15 : 0.75)); const pred = s.s; s.s += s.v * dt; if (pred < data.delka && s.s >= data.delka) s.cil = t + s.reakce;
  }
  private kresliSoupere(dt: number) {
    const { mapa } = this.sv, k = new THREE.Vector3(); for (const s of this.souperi) {
      const q = this.bod(s.s, this.bokDrahy(s.d.draha)), y = mapa.vyska(q.x, q.z); k.set(q.x, y + 0.03, q.z);
      if (s.p) { s.p.obnov(dt, k, UHEL, s.v, true, y); if (this.stav === 'odpocet') s.p.naStart(); }
      if (s.holub) { s.faze += dt * (4 + s.v * 2.4); const zobe = s.v < 0.8 && this.stav === 'beh' && s.s > 1; s.holub.position.set(q.x, y + 0.05 + (s.v > 1 ? Math.abs(Math.sin(s.faze)) * 0.13 : 0), q.z); s.holub.rotation.set(zobe ? -0.7 - Math.sin(s.faze * 4) * 0.25 : 0, UHEL, s.v > 1 ? Math.sin(s.faze) * 0.12 : 0, 'YXZ'); s.holub.scale.setScalar(1.35); }
    }
  }
  private vysledek() {
    const { prusvih, ui } = this.sv; this.stav = 'vysledek'; void ui; const radky: string[] = [], dej = (t: string) => radky.push(t); let nadpis = T.predcasny;
    if (this.neplatny) dej(T.predcasnyPopis); else {
      const cas = Math.round(this.cas * 100) / 100, misto = 1 + this.souperi.filter((s) => s.cil && s.cil < this.cas).length; nadpis = T.cas.replace('{cas}', cas2(cas)); dej(T.misto.replace('{misto}', String(misto)).replace('{kolik}', String(this.souperi.length + 1))); dej(T.reakce.replace('{ms}', String(Math.round(this.reakce * 1000))));
      const holub = this.souperi.find((s) => s.holub); if (holub?.cil && this.souperi.every((s) => s === holub || !s.cil || s.cil > holub.cil) && holub.cil < this.cas) dej(T.holub);
      const m = data.medaile.find((q) => cas <= q.do), nova = m && !this.medaile.includes(m.id); if (nova) { this.medaile.push(...data.medaile.slice(data.medaile.indexOf(m)).map((q) => q.id).filter((id) => !this.medaile.includes(id))); prusvih.vydelej(m.mince); dej(T.medaile.replace('{jmeno}', m.jmeno).replace('{mince}', String(m.mince))); } else { prusvih.vydelej(data.zaUcast); dej(T.ucast.replace('{mince}', String(data.zaUcast))); }
      if (!this.nej || cas < this.nej) { this.nej = cas; dej(T.rekord); this.krida(); if (this.sv.zvuky()) fanfara(); } else dej(T.nej.replace('{cas}', cas2(this.nej)));
      try { sklad.setItem(ULOZENI, JSON.stringify({ nej: this.nej, medaile: this.medaile })); } catch { /* soukromý režim */ }
    }
    $('stovka-velke').textContent = ''; $('stovka-klep').hidden = true; $('stovka-nadpis').textContent = nadpis; $('stovka-radky').replaceChildren(...radky.map((t) => { const e = document.createElement('p'); e.textContent = t; return e; })); $('stovka-vysledek').hidden = false;
  }
  konec() {
    if (this.stav === 'klid') return; const { h, lide } = this.sv, s = this.s; this.stav = 'klid'; $('stovka').hidden = true; document.documentElement.classList.remove('zavod'); for (const q of this.souperi) { q.p?.ukaz(false); if (q.holub) q.holub.visible = false; }
    const hajny = lide.osoby.find((o) => o.d.id === 'hajny'); if (hajny && this.hajnyDoma) hajny.f.presun(this.hajnyDoma); const p = this.bod(s, this.bokDrahy(data.mojeDraha)); h.presun(p.x, p.z); h.natoceni = UHEL;
  }
  // Skrčený postoj před startem
  poza() { if (this.stav === 'odpocet') this.sv.postava.naStart(); }
  // Vlastní kamera: jede vedle běžce, mírně zezadu
  kamera(oko: THREE.PerspectiveCamera, dt: number) {
    if (this.stav === 'klid') return; const vyska = innerHeight > innerWidth, start = this.stav === 'naMista' || this.stav === 'odpocet', p = this.sv.h.poloha, z = start ? 4.6 : 5.2, b = vyska ? 2.4 : 3.4, chci = new THREE.Vector3(p.x - D[0] * z + B[0] * b, p.y + (start ? 1.9 : 2.5), p.z + D[1] * z - B[1] * b);
    if (this.skok) { this.kamera0.copy(chci); this.skok = false; } else this.kamera0.lerp(chci, Math.min(1, dt * 7)); oko.position.copy(this.kamera0); oko.lookAt(p.x + D[0] * 5 - B[0] * 0.9, p.y + 1.1, p.z - D[1] * 5 + B[1] * 0.9);
  }
}

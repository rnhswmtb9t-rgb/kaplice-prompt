// Mise „liga“: nájezdy na florbalovou branku na parkovišti v Šumavské. Tři brankáři po třech ranách, občas projede auto.
import * as THREE from 'three';
import { Figurka } from './figurka';
import type { Beh, Svet, Vysledek } from './mise';
import { BRANKY, type Branka } from './micek';
import { barva, dil, modelAuta, popelnice, slep, tyc } from './tvary';
import { klakson, plesk } from './zvuky';

interface Brankar { jmeno: string; typ: string; sirka: number; dosah: number; rychlost: number; nastup: string; chytil: string[]; dostal: string[]; obleceni?: object }
export interface ZadaniLigy { branka: number[]; pulka: number; brankari: Brankar[]; ran: number; auta: number[]; trasa: number[][]; auto: string; projelo: string; blizko: string; vlastni: string; vedle: string[]; bezHokejky: string; konec: string[]; opakovane: string; zaGol: number; popisek: string; hranice: number[] }
const vyber = <T>(p: T[]) => p[Math.floor(Math.random() * p.length)], $ = (id: string) => document.getElementById(id)!;

export class Liga implements Beh {
  readonly b: Branka; pokus = 0; goly = 0; kdo = -1; bok = 0; private f: Figurka | null = null; private kos: THREE.Mesh | null = null; private pauza = 2.2; leti = false; private cas = 0; private t = 0; private hotovo = false; readonly auto = modelAuta('#e0b13f'); private jede = -1; private houkal = 0; private bezHole = 0; private drha = 0; private kde = new THREE.Vector3(); private uhel = 0; private delky: number[]; private terc = new THREE.Mesh(slep(barva(new THREE.TorusGeometry(0.2, 0.035, 5, 18), '#ffc928'), barva(new THREE.CircleGeometry(0.06, 10), '#ffc928')), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthTest: false, fog: false, side: THREE.DoubleSide }));
  constructor(private s: Svet, private z: ZadaniLigy) {
    this.b = BRANKY.reduce((m, q) => (Math.hypot(q.x - z.branka[0], q.z - z.branka[1]) < Math.hypot(m.x - z.branka[0], m.z - z.branka[1]) ? q : m)); if (s.jizda.aktivni) s.jizda.vystup(); const n = z.brankari.length * z.ran; this.delky = z.trasa.slice(1).map((p, i) => Math.hypot(p[0] - z.trasa[i][0], p[1] - z.trasa[i][1]));
    $('ukol-krabice').replaceChildren(...Array.from({ length: n }, () => document.createElement('i'))); $('ukol-krabice').classList.add('male'); ($('ukol-stav').parentElement as HTMLElement).hidden = true; this.auto.skupina.visible = false; this.terc.renderOrder = 8; this.terc.rotation.y = Math.atan2(this.b.s, this.b.c); s.scena.add(this.auto.skupina, this.terc); s.kamera.sklon = 0.46;
    const m = s.vic.nastroje.micek; m.brankar = (x, z0, p) => this.chyta(x, z0, p); m.naGol = (b) => this.konecRany(b === this.b ? 'gol' : 'vlastni'); m.naStrelu = () => this.strela(); this.nastup(); this.doRuky();
  }
  private doRuky() { const n = this.s.vic.nastroje; if (n.drzi !== 'florbalka' && !this.s.jizda.aktivni) n.vezmi('florbalka'); }
  private get g() { return this.z.brankari[this.kdo]; }
  private misto(bok: number) { const { b } = this; return { x: b.x - b.s * 0.8 + b.c * bok, z: b.z - b.c * 0.8 - b.s * bok }; }      // kousek před brankou, bok = posun do strany
  private nastup() {
    this.f?.odeber(); this.kos?.removeFromParent(); this.f = this.kos = null; this.kdo++; const g = this.g, m = this.misto(0), u = Math.atan2(this.b.s, this.b.c); this.bok = 0;
    if (g.typ === 'kos') { this.kos = dil(popelnice()); this.kos.rotation.y = u; this.s.scena.add(this.kos); }
    else { this.f = new Figurka(this.s.scena, this.s.mapa, { ...m, u }, { batoh: null, ...g.obleceni }); if (g.typ === 'koste') { const k = dil(slep(tyc([-0.75, 0.1, -0.36], [0.55, 0.42, -0.36], 0.022, '#a97b4f'), barva(new THREE.ConeGeometry(0.14, 0.4, 7).rotateZ(-Math.PI / 2 + 0.24).translate(-0.86, 0.07, -0.36), '#d9b36a'))); this.f.postava.trup.add(k); this.f.postava.drzi = true; } }
    this.pauza = 2.2; this.t = 0; const text = `${g.jmeno}: ${g.nastup}`; if (this.kdo) this.s.ui.hlaska(text, 3.5); else setTimeout(() => { if (!this.hotovo && !this.kdo) this.s.ui.hlaska(text, 3.5); }, 4200);
  }
  popisek() { return this.z.popisek.replace('{kdo}', this.g.jmeno).replace('{goly}', String(this.goly)); }
  cil() { const [x, z, r] = this.z.hranice, k = this.s.h.poloha, m = { x, z }; return Math.hypot(k.x - x, k.z - z) > r ? { ...m, bod: m, jmeno: 'Zpátky na hřiště' } : null; }
  cile() { return []; }
  naraz() { /* náraz míček nebolí */ }

  // Kam do strany míří hráč, v rovině branky
  private mireni() { const { h, kamera } = this.s, u = kamera.rezim === 0 ? kamera.uhel : h.natoceni; return this.s.vic.nastroje.micek.bokV(this.b, h.poloha.x, h.poloha.z, u); }
  private strela() { this.leti = true; this.pauza = 0; if (Math.hypot(this.s.h.poloha.x - this.b.x, this.s.h.poloha.z - this.b.z) < this.z.pulka) { this.leti = false; this.pauza = 0.9; this.s.ui.hlaska(this.z.blizko, 2.6); } }
  // Zastavil brankář míček? Volá se při letu míčku.
  private chyta(x: number, z: number, p: THREE.Vector3) {
    if (!this.leti) return false; const { b } = this, lz = (x - b.x) * b.s + (z - b.z) * b.c, lz2 = (p.x - b.x) * b.s + (p.z - b.z) * b.c; if (lz > -0.8 || lz2 < -0.8) return false; const lx = (p.x - b.x) * b.c - (p.z - b.z) * b.s; if (Math.abs(lx - this.bok) > this.g.sirka || p.y > this.s.mapa.vyska(b.x, b.z) + 1.7) return false;
    if (this.s.zvuky()) plesk(); this.konecRany('chytil'); return true;
  }
  private konecRany(co: 'gol' | 'chytil' | 'vedle' | 'vlastni') {
    if (!this.leti) return; this.leti = false; const { ui, vibruj, prusvih } = this.s, gol = co === 'gol', i = $('ukol-krabice').children[this.pokus], g = this.g; if (i) i.className = gol ? 'hotovo' : 'mackla'; this.pokus++; this.pauza = gol ? 2 : 1.6; if (gol) { this.goly++; prusvih.vydelej(this.z.zaGol); vibruj(50); this.f?.zahraj({ typ: 'mavani', t: 0 }); }
    const p = this.misto(this.bok), y = this.s.mapa.vyska(p.x, p.z); ui.bublina(gol ? vyber(g.dostal) : co === 'vlastni' ? this.z.vlastni : co === 'vedle' ? vyber(this.z.vedle) : vyber(g.chytil), { ...p, y: y - (g.typ === 'kos' ? 0.7 : 0) }, 2.4);
  }

  krok(dt: number): Vysledek | null {
    const { h, vic, ui, jizda } = this.s, m = vic.nastroje.micek, z = this.z; this.cas += dt; this.t += dt; this.drha -= dt; this.jezdi(dt);
    // brankář: koš se kolébá, ostatní přecházejí a poslední si hlídá, kam míříš
    const g = this.g, kam = g.typ === 'koste' ? THREE.MathUtils.clamp(this.leti ? m.bokV(this.b, m.p.x, m.p.z, Math.atan2(-m.v.x, -m.v.z)) : this.mireni(), -1, 1) * g.dosah + Math.sin(this.t * 2.1) * 0.12 : Math.sin(this.t * g.rychlost) * g.dosah; const o = kam - this.bok; this.bok += Math.sign(o) * Math.min(Math.abs(o), dt * (g.typ === 'koste' ? g.rychlost : 3));
    if (vic.nastroje.drzi !== 'florbalka' && !this.hotovo) { this.bezHole += dt; if (this.bezHole > 2.5 && !jizda.aktivni && Math.hypot(h.poloha.x - z.hranice[0], h.poloha.z - z.hranice[1]) < z.hranice[2]) { this.bezHole = 0; this.doRuky(); ui.hlaska(z.bezHokejky, 2.5); } } else this.bezHole = 0;
    if (this.leti) { const lz = (m.p.x - this.b.x) * this.b.s + (m.p.z - this.b.z) * this.b.c; if (m.drzim || lz > 0.35 || m.v.length() < 0.8 || m.dobaLetu > 2.4) this.konecRany('vedle'); return null; }
    if (this.pauza > 0 && (this.pauza -= dt) <= 0) {
      if (this.pokus >= z.brankari.length * z.ran) { this.hotovo = true; const hvezd = this.goly >= 7 ? 3 : this.goly >= 5 ? 2 : this.goly >= 2 ? 1 : 0; return { hvezd, text: z.konec[hvezd].replace('{goly}', String(this.goly)), opakovane: z.opakovane.replace('{goly}', String(this.goly)), vydelek: this.goly * z.zaGol, cas: this.cas }; }
      if (Math.floor(this.pokus / z.ran) > this.kdo) this.nastup(); if (vic.nastroje.drzi === 'florbalka') m.dej(); if (z.auta.includes(this.pokus) && this.jede < 0) { this.jede = 0; ui.hlaska(z.auto, 3); if (this.s.zvuky()) klakson(); z.auta = z.auta.filter((q) => q !== this.pokus); }
    }
    return null;
  }
  // Auto projede hřištěm. Kdo mu stojí v cestě, na toho počká a zatroubí. Míček se od něj odrazí.
  private jezdi(dt: number) {
    if (this.jede < 0) return; const { mapa, h, ui, zvuky, vic } = this.s, T = this.z.trasa; let d = this.jede, i = 0; while (i < this.delky.length - 1 && d > this.delky[i]) d -= this.delky[i++]; if (d > this.delky[i]) { this.jede = -1; this.auto.skupina.visible = false; return; }
    const k = d / this.delky[i], x = T[i][0] + (T[i + 1][0] - T[i][0]) * k, z = T[i][1] + (T[i + 1][1] - T[i][1]) * k, u = Math.atan2(-(T[i + 1][0] - T[i][0]), -(T[i + 1][1] - T[i][1])), sx = -Math.sin(u), sz = -Math.cos(u), dx = h.poloha.x - x, dz = h.poloha.z - z, vpred = dx * sx + dz * sz, vedle = Math.abs(dx * sz - dz * sx), stoji = vpred > 0 && vpred < 5.2 && vedle < 1.6; this.houkal -= dt;
    if (stoji) { if (this.houkal < 0) { this.houkal = 1.6; if (zvuky()) klakson(); } } else this.jede += dt * 7.5; if (!this.jede || !this.auto.skupina.visible) this.uhel = u; const r = u - this.uhel; this.uhel += Math.atan2(Math.sin(r), Math.cos(r)) * Math.min(1, dt * 5); this.kde.set(x, mapa.vyska(x, z), z); this.auto.skupina.visible = true; this.auto.skupina.position.copy(this.kde); this.auto.skupina.rotation.y = this.uhel; if (!stoji) for (const q of this.auto.kola) q.rotation.x -= dt * 20;
    const m = vic.nastroje.micek, mx = m.p.x - x, mz = m.p.z - z; if (this.leti && this.drha < 0 && Math.abs(mx * sx + mz * sz) < 2.2 && Math.abs(mx * sz - mz * sx) < 1.05 && m.p.y < this.kde.y + 1.5) { this.drha = 0.5; m.v.multiplyScalar(-0.45); } if (this.jede > this.delky[0] + 20 && this.houkal > -900) { this.houkal = -1000; ui.hlaska(this.z.projelo, 2.4); }
  }
  obnov(dt: number) {
    // zaměřovač v brance: kam rána poletí
    const m = this.misto(this.bok), n = this.s.vic.nastroje, o = this.mireni(), { b } = this, l = THREE.MathUtils.clamp(o, -0.62, 0.62); this.terc.visible = n.drzi === 'florbalka' && !this.leti && !this.hotovo && !!o && Math.abs(o) < 2.2; this.terc.position.set(b.x + b.c * l, this.s.mapa.vyska(b.x, b.z) + 0.55, b.z - b.s * l);
    if (this.kos) { this.kos.position.set(m.x, this.s.mapa.vyska(m.x, m.z), m.z); this.kos.rotation.z = Math.cos(this.t * this.g.rychlost) * 0.1; } if (this.f) { this.f.doma = { ...m, u: this.f.doma.u }; this.f.obnov(dt, this.s.h.poloha, null); } }
  konec() { this.hotovo = true; const m = this.s.vic.nastroje.micek; m.brankar = m.naGol = m.naStrelu = null; this.f?.odeber(); this.kos?.removeFromParent(); this.auto.skupina.removeFromParent(); this.terc.removeFromParent(); $('ukol-krabice').classList.remove('male'); ($('ukol-stav').parentElement as HTMLElement).hidden = false; }
}

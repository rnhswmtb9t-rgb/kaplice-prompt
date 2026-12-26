// Mise „světlo“: v noci s baterkou na Blančák, sledovat světýlko mezi stromy a zjistit, kdo tam bliká.
import * as THREE from 'three';
import { Figurka } from './figurka';
import type { Beh, Svet, Vysledek } from './mise';
import { bliknuti, svetylko, Talir } from './talir';
import { cink, pipnuti, vznos } from './zvuky';

export interface ZadaniSvetla { kopec: number[]; mista: { x: number; z: number; text: string }[]; ufon: { x: number; z: number; u: number; jmeno: string; hlas: number; obleceni: object }; talir: number[]; hodina: number; tri: number; dve: number; rozhovor: Record<string, { text: string; volby: { text: string; jdi?: string }[] }>; prichod: string; vybito: string; paruzek: string; odlet: string; konec: string[]; opakovane: string; mince: number[]; popisy: Record<string, string> }
const $ = (id: string) => document.getElementById(id)!;

export class Svetlo implements Beh {
  stav: 'cesta' | 'hleda' | 'ufon' | 'odlet' = 'cesta'; i = 0; baterka = 1; vyska = 0; readonly svetlo = svetylko(); readonly talir = new Talir(); readonly ufon: Figurka; private t = 0; private cas = 0; private svitim = 0; private leti = 1; private odkud = new THREE.Vector3(); private vybita = false; private mluvil = false; private t2 = 0;
  constructor(private s: Svet, private z: ZadaniSvetla) {
    const { mapa, scena, vic } = s, [x, tz] = z.talir; if (!s.jizda.aktivni) this.doRuky(); this.talir.skupina.position.set(x, mapa.vyska(x, tz), tz); this.talir.skupina.rotation.y = 0.6; this.ufon = new Figurka(scena, mapa, z.ufon, z.ufon.obleceni); scena.add(this.svetlo, this.talir.skupina); this.svetlo.position.copy(this.bod(0)); vic.majak.skupina.visible = false;
    $('ukol-krabice').replaceChildren(...z.mista.map(() => document.createElement('i'))); this.noc();
  }
  private noc() { this.s.vic.mise.noc(this.z.hodina); }
  private doRuky() { const n = this.s.vic.nastroje; if (n.drzi !== 'baterka') n.vezmi('baterka'); n.baterka.sviti = true; }
  private bod(i: number) { const m = this.z.mista[i] ?? this.z.ufon; return this.odkud.clone().set(m.x, this.s.mapa.vyska(m.x, m.z) + 1.5, m.z); }
  private get kopec() { const [x, z] = this.z.kopec; return { x, z }; }
  popisek() { return this.stav === 'odlet' ? this.z.popisy.odlet : this.i < this.z.mista.length ? this.z.popisy.hleda : this.z.popisy.ufon; }
  cil() { if (this.stav !== 'cesta' && Math.hypot(this.s.h.poloha.x - this.kopec.x, this.s.h.poloha.z - this.kopec.z) < 95) return null; return { ...this.kopec, bod: this.kopec, jmeno: this.z.popisy.cesta }; }
  cile() { return this.stav === 'cesta' ? [{ ...this.kopec, y: this.s.mapa.vyska(this.kopec.x, this.kopec.z) }] : []; }
  naraz() { /* světýlku je to jedno */ }

  krok(dt: number): Vysledek | null {
    const { h, ui, vic, jizda, zvuky, vibruj, prusvih } = this.s, k = h.poloha, b = vic.nastroje.baterka, z = this.z, sviti = vic.nastroje.drzi === 'baterka' && b.sviti && !jizda.aktivni; this.noc();
    // Baterka se vybíjí. Když se vypne, chvilku si odpočine a svítí zase.
    if (this.stav === 'hleda') { this.baterka = Math.min(1, Math.max(0, this.baterka + dt * (sviti ? -1 / 40 : 1 / 9))); if (!this.baterka && sviti) { b.sviti = false; this.vybita = true; ui.hlaska(z.vybito, 3); } if (this.vybita && this.baterka > 0.3) { this.vybita = false; if (vic.nastroje.drzi === 'baterka') b.sviti = true; } else if (this.vybita) b.sviti = false; }
    if (this.stav === 'cesta') { if (Math.hypot(k.x - this.kopec.x, k.z - this.kopec.z) < 48 && !jizda.aktivni) { this.stav = 'hleda'; this.doRuky(); ui.hlaska(z.prichod, 5); } return null; }
    if (this.stav === 'odlet') { this.t2 += dt; if (this.t2 > 1.2) { if (!this.talir.sviti) { this.talir.sviti = true; if (zvuky()) vznos(); } const t = this.t2 - 1.2; this.vyska = t < 4 ? t * t * 0.28 : 4.5 + (t - 4) ** 2.6 * 3; } if (this.t2 > 9) { const hvezd = this.cas <= z.tri ? 3 : this.cas <= z.dve ? 2 : 1, vydelek = z.mince[hvezd - 1]; prusvih.vydelej(vydelek); return { hvezd, text: z.konec[hvezd - 1], opakovane: z.opakovane, vydelek, cas: this.cas }; } return null; }
    this.cas += dt; const p = this.svetlo.position; if (!this.mluvil && this.cas > 3) { this.mluvil = true; const o = vic.lide.osoby.find((q) => q.d.id === 'paruzek'); if (o && Math.hypot(o.f.kde.x - k.x, o.f.kde.z - k.z) < 60) ui.bublina(z.paruzek, o.f.kde, 4); }
    if (this.leti < 1) { this.leti = Math.min(1, this.leti + dt / 1.7); const c = this.bod(this.i), l = this.leti, e = l * l * (3 - 2 * l); p.lerpVectors(this.start, c, e); p.y += Math.sin(l * Math.PI) * 5; return null; }
    if (this.i >= z.mista.length) { if (Math.hypot(z.ufon.x - k.x, z.ufon.z - k.z) < 4.6) this.promluvi('zacatek'); return null; }
    // Posviť na něj zblízka: chvilku zamžourá a uteče dál. Na místě po něm něco zůstane.
    const dx = p.x - k.x, dz = p.z - k.z, d = Math.hypot(dx, dz), u = h.natoceni, mirim = (-Math.sin(u) * dx - Math.cos(u) * dz) / (d || 1) > 0.72; this.svitim = sviti && d < 10 && (mirim || d < 2.5) ? this.svitim + dt : Math.max(0, this.svitim - dt);
    if (this.svitim > 0.7) { this.svitim = 0; ui.bublina(z.mista[this.i].text, { x: p.x, y: p.y - 2.6, z: p.z }, 4.5); $('ukol-krabice').children[this.i].className = 'hotovo'; this.i++; this.start.copy(p); this.leti = 0; vibruj(35); if (zvuky()) pipnuti(); }
    return null;
  }
  private start = new THREE.Vector3();
  private promluvi(ktery: string) {
    const { vic, h } = this.s, k = this.z.rozhovor[ktery], f = this.z.ufon; if (ktery === 'zacatek') { this.stav = 'ufon'; h.natoceni = Math.atan2(-(f.x - h.poloha.x), -(f.z - h.poloha.z)); vic.mise.otocKameru(h.natoceni + 0.4); }
    vic.rozhovor.rekni(f.jmeno, k.text, k.volby.map((v) => ({ text: v.text, udelej: () => { if (v.jdi === 'odlet') { vic.rozhovor.zavri(); this.stav = 'odlet'; this.s.ui.hlaska(this.z.odlet, 4); vic.nastroje.baterka.sviti = false; if (this.s.zvuky()) cink(); } else this.promluvi(v.jdi!); } })), f.hlas);
  }
  obnov(dt: number) {
    const { h, ui, mapa, kamera } = this.s; this.t += ui.otevreno ? 0 : dt; const naKopci = this.stav !== 'cesta', konec = this.i >= this.z.mista.length && this.leti >= 1; this.svetlo.visible = !konec && (this.leti < 1 || bliknuti(this.t) || this.svitim > 0); this.svetlo.scale.setScalar(naKopci ? 1 + this.svitim * 0.8 : 3);
    const venku = konec && !(this.stav === 'odlet' && this.t2 > 1); this.ufon.mava = this.stav !== 'odlet'; this.ufon.obnov(dt, h.poloha, null); this.ufon.postava.ukaz(venku); this.talir.obnov(dt, this.vyska); this.talir.skupina.visible = this.vyska < 260 && this.i >= this.z.mista.length; this.talir.skupina.position.y = mapa.vyska(this.z.talir[0], this.z.talir[1]) + this.vyska; const dal = Math.max(0, this.vyska - 6) * 0.9; this.talir.skupina.position.x = this.z.talir[0] + dal; this.talir.skupina.position.z = this.z.talir[1] - dal * 0.4;
    if (this.stav === 'odlet' && dt) { const { x, z } = this.talir.skupina.position, dx = x - h.poloha.x, dz = z - h.poloha.z, r = Math.atan2(-dx, -dz) - kamera.uhel; kamera.uhel += Math.atan2(Math.sin(r), Math.cos(r)) * Math.min(1, dt * 2.5); kamera.sklon += (Math.max(-0.35, 0.1 - Math.atan2(this.vyska, Math.hypot(dx, dz))) - kamera.sklon) * Math.min(1, dt * 1.5); }
    $('ukol-teplo').style.transform = `scaleX(${this.baterka.toFixed(3)})`; $('ukol-teplo').style.background = this.baterka > 0.3 ? '#e3b32d' : '#d8482c'; if ($('ukol-stav').textContent !== this.z.popisy.baterka) $('ukol-stav').textContent = this.z.popisy.baterka;
  }
  konec() { this.svetlo.removeFromParent(); this.talir.odeber(); this.ufon.odeber(); this.s.vic.mise.poNoci(); }
}

// Mise „svatba“: vzbudit ženicha, naložit ho do auta, cestou vyzvednout prstýnky a kytku a dovézt ho ke kostelu v co nejhladším obleku.
import * as THREE from 'three';
import { Figurka } from './figurka';
import type { Beh, Svet, Vysledek } from './mise';
import { OBLEK, Postava } from './postava';
import { brana, kytice, Listky, okno, Ozdoby, zavoj } from './svatba-veci';
import { gol, klakson, megafon, zvony } from './zvuky';

interface Zastavka { co: string; kam: string; x: number; z: number; r: number; clovek: { x: number; z: number; u: number }; text: string; obleceni: object }
export interface ZadaniSvatby {
  cas: number; tri: number; dve: number; okno: { x: number; z: number; vyska: number; u: number; dal: number }; vchod: number[]; zastavky: Zastavka[]; kostel: { x: number; z: number; r: number; kam: string }; brana: { x: number; z: number; u: number };
  zenich: { jmeno: string; oblek: object; pyzamo: object }; nevesta: { obleceni: object; texty: string[] }; hoste: object[]; tlacitka: Record<string, string>; popisy: Record<string, string>; budi: string[]; vybehl: string; nastup: string; bezAuta: string; jinym: string; zbyva: string;
  cestou: string[]; naraz: string[]; zatacka: string[]; skok: string[]; voda: string; ano: string; holub: string; konec: string[]; opakovane: string; pozde: string; mince: number[];
}
const $ = (id: string) => document.getElementById(id)!, dal = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z), minut = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export class Svatba implements Beh {
  readonly zustan = true; stav: 'spi' | 'obleka' | 'nastupuje' | 'jede' | 'obrad' = 'spi'; bdi = 0; oblek = 1; zbyva: number; readonly hotovo = new Set<string>(); narazu = 0;
  private okno = okno(); private hlava: Postava; readonly zenich: Postava; private kde = new THREE.Vector3(); private uhel = 0; private rychlost = 0; private lide: Figurka[] = []; private uZastavek: Figurka[]; private nevesta: Figurka; private brana = brana(); private ozdoby = new Ozdoby(); private listky = new Listky(); private kytka = kytice(1.3); private zavoj = zavoj();
  private t = 0; private krokBudi = 0; private klid = 1; private bouchl = false; private mluvi = 9; private minulyUhel = 0; private ostre = 0; private letel = 0; private poradi: Record<string, number> = {}; private faze = 0; private cilAuta: { x: number; z: number } = { x: 0, z: 0 }; private varovani = 0; private pak = '';

  constructor(private s: Svet, private z: ZadaniSvatby) {
    const { scena, mapa, vic } = s, W = z.okno, B = z.brana; this.zbyva = z.cas;
    this.okno.position.set(W.x, mapa.vyska(W.x, W.z) + W.vyska, W.z); this.okno.rotation.y = W.u;
    this.hlava = new Postava({ ...OBLEK, ...z.zenich.pyzamo }); this.hlava.pridejDo(scena); for (const c of this.hlava.telo.children) c.visible = c === this.hlava.trup; this.hlava.ukaz(false);
    this.zenich = new Postava({ ...OBLEK, ...z.zenich.oblek }); this.zenich.pridejDo(scena); this.zenich.ukaz(false);
    this.uZastavek = z.zastavky.map((q) => { const f = new Figurka(scena, mapa, q.clovek, q.obleceni); f.mava = true; return f; });
    this.brana.position.set(B.x, mapa.vyska(B.x, B.z), B.z); this.brana.rotation.y = B.u;
    this.nevesta = new Figurka(scena, mapa, { ...this.uBrany(-0.6, -0.55), u: B.u }, z.nevesta.obleceni); this.nevesta.postava.trup.add(this.zavoj); this.lide.push(this.nevesta);
    z.hoste.forEach((o, i) => { const strana = i % 2 ? 1 : -1; this.lide.push(new Figurka(scena, mapa, { ...this.uBrany(-4.4 + (i >> 1) * 1.35, strana * 2.15), u: B.u + strana * -Math.PI / 2 }, o)); });
    this.kytka.position.set(0, 0.28, -0.4); scena.add(this.okno, this.brana, this.listky.sit); this.auto.model.skupina.add(this.ozdoby.skupina); this.ozdoby.skupina.visible = false;
    $('ukol-krabice').replaceChildren(...[...z.zastavky, z.kostel].map(() => document.createElement('i'))); vic.mise.figurka('svatba').mava = true;
  }
  private get auto() { return this.s.jizda.vozy.find((v) => v.typ === 'auto')!; }
  // Místo před branou: podel = kladně za bránu, bok = do strany
  private uBrany(podel: number, bok: number) { const B = this.z.brana, s = Math.sin(B.u), c = Math.cos(B.u); return { x: B.x + s * podel - c * bok, z: B.z + c * podel + s * bok }; }
  private dalsi(co: string, seznam: string[]) { const i = this.poradi[co] = (this.poradi[co] ?? Math.floor(Math.random() * seznam.length) - 1) + 1; return seznam[i % seznam.length]; }
  private rekni(text: string, cas = 3.4) { const a = this.auto.v.kde; this.s.ui.bublina(text, a, cas); this.mluvi = 12; }
  private get veVoze() { return this.s.jizda.aktivni?.typ === 'auto'; }

  // --- buzení ---
  tlacitko() {
    if (this.stav !== 'spi' || dal(this.s.h.poloha, this.z.okno) > this.z.okno.dal) return null;
    return { text: this.s.jizda.aktivni ? this.z.tlacitka.troubit : this.z.tlacitka.volat, udelej: () => this.vzbud() };
  }
  private vzbud() {
    const { ui, zvuky, vibruj, jizda } = this.s, z = this.z; if (zvuky()) { if (jizda.aktivni) klakson(); else megafon(3); } vibruj(25); this.bdi = Math.min(1, this.bdi + 0.15);
    const k = Math.min(z.budi.length, Math.floor(this.bdi * z.budi.length + 0.001)); if (k > this.krokBudi) { this.krokBudi = k; const { x, y, z: oz } = this.okno.position; ui.bublina(z.budi[k - 1], { x, y: y - 1.2, z: oz }, 3); }
    if (this.bdi >= 1) { this.stav = 'obleka'; this.t = 0; }
  }

  // --- kam teď ---
  popisek() { return this.stav === 'spi' ? this.z.popisy.budit : this.stav === 'obleka' ? this.z.popisy.obleka : this.stav === 'nastupuje' ? this.z.popisy.nastupuje : this.z.popisy.obrad; }
  private get vAute() { return this.stav === 'jede'; }
  cil(): ({ x: number; z: number; bod: { x: number; z: number }; jmeno: string; primo?: boolean }) | null {
    const p = this.s.h.poloha, W = this.z.okno; if (this.stav === 'obrad' || this.stav === 'obleka') return null;
    if (this.stav === 'spi') return dal(p, W) < W.dal ? null : { x: W.x, z: W.z, bod: W, jmeno: this.z.popisy.okno };
    if (!this.veVoze) { const a = this.auto.v.poloha; if (dal(a, this.cilAuta) > 3) this.cilAuta = { x: a.x, z: a.z }; return { ...this.cilAuta, bod: this.cilAuta, primo: dal(a, p) < 45, jmeno: this.z.popisy.auto }; }
    if (this.stav === 'nastupuje') { const V = this.vchod; return dal(p, V) < 24 ? null : { ...V, bod: V, jmeno: this.z.zenich.jmeno }; }
    const c = this.cilTed; return { x: c.x, z: c.z, bod: c, jmeno: c.kam };
  }
  private vchod: { x: number; z: number } = { x: 0, z: 0 };
  // Nejbližší nevyřízená zastávka, nakonec kostel.
  private get cilTed(): { x: number; z: number; kam: string } { const p = this.s.h.poloha, q = this.z.zastavky.filter((c) => !this.hotovo.has(c.co)); if (!q.length) return this.z.kostel; const n = q.reduce((a, b) => (dal(b, p) < dal(a, p) ? b : a)); if (!this.drzCil || this.hotovo.has(this.drzCil.co) || dal(n, p) < dal(this.drzCil, p) * 0.55) this.drzCil = n; return this.drzCil; }
  private drzCil: Zastavka | null = null;
  cile() {
    const p = this.s.h.poloha, y = (q: { x: number; z: number }) => ({ x: q.x, y: this.s.mapa.vyska(q.x, q.z), z: q.z }); if (this.stav === 'spi') return dal(p, this.z.okno) > this.z.okno.dal ? [y(this.z.okno)] : [];
    if (this.stav === 'obrad' || this.stav === 'obleka') return []; if (!this.veVoze) return dal(p, this.auto.v.poloha) > 6 ? [y(this.auto.v.poloha)] : []; if (!this.vAute) return [];
    const q = this.z.zastavky.filter((c) => !this.hotovo.has(c.co)); return (q.length ? q : [this.z.kostel]).filter((c) => dal(c, p) > 9).map(y);
  }

  // --- oblek ---
  naraz() { this.bouchl = true; }
  private pomackej(o: number, text: string) { this.oblek = Math.max(0, this.oblek - o); this.klid = 1.2; this.s.vibruj(50); this.rekni(text, 2.8); }
  private jizdaOblekem(dt: number) {
    const z = this.z, a = this.auto.v; this.klid -= dt; const r = a.uhel - this.minulyUhel, bok = Math.abs(a.v * Math.atan2(Math.sin(r), Math.cos(r)) / dt); this.minulyUhel = a.uhel;
    if (this.klid < 0 && (a.naraz > 3 || this.bouchl)) { this.narazu++; this.pomackej(Math.min(0.3, Math.max(0.05, 0.03 + a.naraz * 0.014)), this.dalsi('naraz', z.naraz)); } this.bouchl = false;
    if (a.veVode && this.klid < 0) { this.pomackej(0.3, z.voda); this.klid = 5; }
    // Skok: čím delší let, tím horší dopad na sedačku.
    if (!a.naZemi) this.letel = a.letel; else if (this.letel) { if (this.letel > 0.45 && this.klid < 0) this.pomackej(Math.min(0.16, this.letel * 0.13), this.dalsi('skok', z.skok)); this.letel = 0; }
    // Ostrá zatáčka mačká oblek postupně, a když trvá, ženich se ozve.
    if (bok > 14 && bok < 60 && a.naZemi) { this.oblek = Math.max(0, this.oblek - (bok - 14) * 0.011 * dt); if ((this.ostre += dt) > 0.7 && this.mluvi < 8) { this.ostre = 0; this.rekni(this.dalsi('zatacka', z.zatacka), 2.6); } } else this.ostre = Math.max(0, this.ostre - dt);
  }

  krok(dt: number): Vysledek | null {
    const { h, ui, mapa, jizda } = this.s, z = this.z, a = this.auto; this.t += dt;
    if (this.stav === 'spi') { this.bdi = Math.max(0, this.bdi - dt * 0.035); return null; }
    if (this.stav === 'obleka') { if (this.t > 2.6) { this.stav = 'nastupuje'; const [x, vz] = z.vchod; this.vchod = { x, z: vz }; this.kde.set(x, mapa.vyska(x, vz), vz); this.uhel = z.okno.u; this.zenich.ukaz(true); ui.bublina(z.vybehl, this.kde, 3.5); this.varovani = 0; } return null; }
    if (this.stav !== 'obrad' && (this.zbyva -= dt) <= 0) return { hvezd: 0, text: z.pozde, vydelek: 0, cas: z.cas };
    if (this.stav === 'nastupuje') {
      const p = a.v.poloha, d = dal(p, this.kde), stoji = Math.abs(a.v.v) < 1.2; this.rychlost = 0;
      if (d > 2.1 && d < 32 && stoji) this.bez(p, dt, 5.4);
      if (d <= 2.1 && stoji) { this.stav = 'jede'; this.zenich.ukaz(false); this.ozdoby.skupina.visible = true; this.minulyUhel = a.v.uhel; this.vic('svatba', true); this.rekni(z.nastup, 4); this.s.vibruj(30); this.klid = 1; return null; }
      if ((this.varovani -= dt) < 0) { const jinym = jizda.aktivni && jizda.aktivni.typ !== 'auto'; this.varovani = 9; if (this.t > 5 && (d >= 32 || jinym)) ui.hlaska(jinym ? z.jinym : z.bezAuta, 4); } return null;
    }
    if (this.stav === 'jede') {
      if (this.veVoze) this.jizdaOblekem(dt); const p = a.v.poloha, stoji = Math.abs(a.v.v) < 2.2;
      if (stoji && this.veVoze) for (const [i, q] of z.zastavky.entries()) if (!this.hotovo.has(q.co) && dal(q, p) < q.r) { this.hotovo.add(q.co); $('ukol-krabice').children[i].className = 'hotovo'; ui.bublina(q.text, this.uZastavek[i].kde, 4.5); this.uZastavek[i].mava = false; this.mluvi = 11; this.s.vibruj(35); if (q.co === 'kytka') this.ozdoby.kytka.visible = true; const zb = z.zastavky.length - this.hotovo.size; if (!zb) { this.pak = z.zbyva; this.mluvi = 4.6; } }
      if (this.veVoze && (this.mluvi -= dt) < 0) { this.rekni(this.pak || this.dalsi('cestou', z.cestou), 4); this.pak = ''; }
      if (this.hotovo.size === z.zastavky.length && this.veVoze && stoji && dal(z.kostel, p) < z.kostel.r) { this.stav = 'obrad'; this.t = 0; this.faze = 0; a.v.v = 0; this.ozdoby.kytka.visible = false; this.zenich.trup.add(this.kytka); this.zenich.drzi = true; $('ukol-krabice').lastElementChild!.className = 'hotovo'; const u = a.v.uhel, s = Math.sin(u), c = Math.cos(u), B = this.uBrany(-1, 0), k = Math.sign((B.x - p.x) * c - (B.z - p.z) * s) || 1; this.kde.set(p.x + c * 1.5 * k, 0, p.z - s * 1.5 * k); this.kde.y = mapa.vyska(this.kde.x, this.kde.z); this.uhel = u; this.zenich.ukaz(true); if (this.s.zvuky()) zvony(); for (const f of this.lide) f.mava = true; }
      return null;
    }
    // --- obřad ---
    if (jizda.aktivni) jizda.aktivni.v.v = 0; const M = this.uBrany(-0.6, 0.55), u = this.oblek; this.rychlost = 0;
    if (this.faze === 0) { this.bez(M, dt, 4.6); if (dal(M, this.kde) < 0.25 || this.t > 9) { this.kde.set(M.x, mapa.vyska(M.x, M.z), M.z); this.faze = 1; this.t = 0; for (const f of this.lide) f.mava = false; ui.bublina(z.nevesta.texty[u >= z.tri ? 2 : u >= z.dve ? 1 : 0], this.nevesta.kde, 3.4); } return null; }
    this.uhel = Math.atan2(-(this.nevesta.kde.x - M.x), -(this.nevesta.kde.z - M.z));
    if (this.faze === 1 && this.t > 3.6) { this.faze = 2; const B = this.brana.position; this.listky.hod(B.x, B.y, B.z); ui.bublina(z.ano, { x: B.x, y: B.y + 0.5, z: B.z }, 3); if (this.s.zvuky()) { gol(); zvony(); } this.s.vibruj(80); this.zenich.drzi = false; this.kytka.visible = false; for (const f of this.lide) if (f !== this.nevesta) f.zahraj({ typ: 'tanec', t: 0 }); }
    if (this.faze === 2 && this.t > 6.8) { this.faze = 3; ui.bublina(z.holub, this.lide[3].kde, 3); }
    if (this.t < 9.8) return null; h.rychlost = 0;
    const hvezd = u >= z.tri ? 3 : u >= z.dve ? 2 : 1, vydelek = z.mince[hvezd - 1]; this.s.prusvih.vydelej(vydelek); return { hvezd, text: z.konec[hvezd - 1], opakovane: z.opakovane, vydelek, cas: z.cas - this.zbyva };
  }
  private bez(kam: { x: number; z: number }, dt: number, v: number) { const dx = kam.x - this.kde.x, dz = kam.z - this.kde.z, d = Math.hypot(dx, dz) || 1, k = Math.min(d, v * dt); this.rychlost = v; this.kde.x += dx / d * k; this.kde.z += dz / d * k; this.kde.y = this.s.mapa.vyska(this.kde.x, this.kde.z); this.uhel = Math.atan2(-dx, -dz); }
  // Svědek jede taky: zmizí od paneláku a čeká u brány. Po misi se vrátí.
  private vic(id: string, keKostelu: boolean) { const f = this.s.vic.mise.figurka(id), p = this.s.vic.mise.zadani(id).postava; f.mava = false; f.presun(keKostelu ? { ...this.uBrany(-0.3, 1.9), u: this.z.brana.u + 0.6 } : { x: p.x, z: p.z, u: p.u }); }

  obnov(dt: number) {
    const { h, jizda, kamera, mapa } = this.s, a = jizda.aktivni?.v ?? null, z = this.z, p = h.poloha;
    for (const f of [...this.uZastavek, ...this.lide]) f.obnov(dt, p, a); this.brana.visible = dal(z.brana, p) < 150; this.listky.obnov(dt); this.ozdoby.obnov(dt, this.auto.v.v);
    const W = this.okno.position, s = Math.sin(z.okno.u), c = Math.cos(z.okno.u), blizko = dal(W, p) < 130; this.okno.visible = blizko; const vOkne = blizko && this.stav === 'spi' && this.krokBudi > 0; this.hlava.ukaz(vOkne); this.hlava.stin.visible = false;
    if (vOkne) this.hlava.stoj(dt, this.pom.set(W.x - s * 0.13, W.y - 1.6, W.z - c * 0.13), z.okno.u, this.krokBudi > 3, W.y - 1.6);
    if (vOkne) this.hlava.stin.visible = false;
    if (this.stav === 'nastupuje' || this.stav === 'obrad') { if (this.rychlost) this.zenich.obnov(dt, this.kde, this.uhel, this.rychlost, true, this.kde.y); else this.zenich.stoj(dt, this.kde, this.uhel, this.stav === 'nastupuje' || this.faze >= 2, mapa.vyska(this.kde.x, this.kde.z)); }
    if (this.stav === 'obrad' && dt) { const r = Math.atan2(-(z.brana.x - p.x), -(z.brana.z - p.z)) - kamera.uhel; kamera.uhel += Math.atan2(Math.sin(r), Math.cos(r)) * Math.min(1, dt * 2.5); }
    // Ukazatel: nejdřív jak moc je ženich vzhůru, potom oblek a čas do obřadu
    const spi = this.stav === 'spi', k = spi ? this.bdi : this.oblek, e = $('ukol-teplo'), text = spi ? z.popisy.spi : minut(Math.max(0, this.zbyva)); e.style.transform = `scaleX(${k.toFixed(3)})`; e.style.background = spi ? '#4f8fc0' : k >= z.tri ? '#5d9a55' : k >= z.dve ? '#e39a2d' : '#d8482c'; if ($('ukol-stav').textContent !== text) $('ukol-stav').textContent = text;
  }
  private pom = new THREE.Vector3();
  konec() {
    this.vic('svatba', false); for (const f of [...this.uZastavek, ...this.lide]) f.odeber(); this.hlava.odeber(); this.zenich.odeber(); this.ozdoby.odeber(); this.listky.odeber(); for (const m of [this.okno, this.brana]) { m.removeFromParent(); m.geometry.dispose(); }
  }
}

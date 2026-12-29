// Chození dovnitř: tlačítko u dveří, přepnutí do místnosti a zpátky, kamera uvnitř a věci společné všem vnitřkům.
import * as THREE from 'three';
import obchody from '../data/obchody.json';
import kavarna from '../data/kavarna.json';
import type { Fyzika } from './fyzika';
import type { Hrac } from './hrac';
import type { Album } from './album';
import type { Autobus, Zastavka } from './autobus';
import type { Jizda } from './jizda';
import { UpravaKola } from './kolo';
import { Lak } from './lak';
import type { Kamera } from './kamera';
import { Hotel, HotelPokoj } from './hotel';
import { HRY } from './hry';
import { PanelHer } from './hry/panel';
import { VECI } from './hry/veci';
import { Mistnost, type DataMistnosti } from './mistnost';
import { Pamet } from './pamet';
import { Zakazky } from './zakazky';
import hotel from '../data/hotel.json';
import benzinka from '../data/benzinka.json';
import bar from '../data/bar.json';
import bistro from '../data/bistro.json';
import hospoda from '../data/hospoda.json';
import strih from '../data/strih.json';
import type { Satnik } from './satnik';
import { Strih } from './strih';
import lazne from '../data/lazne.json';
import { LazneUvnitr } from './lazne-uvnitr';
import { BistroUvnitr } from './bistro-uvnitr';
import { Kino } from './kino';
import { Bar } from './bar';
import { Hospoda } from './hospoda';
import { Benzinka } from './benzinka';
import { Kavarna } from './kavarna';
import telocvicna from '../data/telocvicna.json';
import { Telocvicna } from './telocvicna';
import type { Mapa } from './mapa';
import type { Mise } from './mise';
import { Nakup } from './nakup';
import type { Nastroje } from './nastroje';
import type { Obloha } from './obloha';
import { Obchod, type IdObchodu } from './obchod';
import type { Ovladani } from './ovladani';
import { PATRO, type Misto, type Nekdo, type Pokoj, type Tvar } from './pokoj';
import type { Postava } from './postava';
import type { Prusvih } from './prusvih';
import type { Rozhovor } from './rozhovor';
import type { Rozhrani } from './rozhrani';
import { spolecne } from './svetlo';
import { barva, dil, slep } from './tvary';
import { fotkaTvaru, tvarZbozi } from './zbozi';
import { zvonek } from './zvuky';

// zpet = dveře vedou do jiné místnosti téhož domu, ne ven
export interface Vnitrek { readonly jmeno?: string; readonly zpet?: { kam: string; text: string }; readonly pokoj: Pokoj; readonly zaneprazdnen: boolean; readonly plave?: boolean; vstup(): void; smiVen(odejdi: () => void): boolean; ven(): void; zavri(): void; obnov(dt: number): void; prednost?: { text: string; udelej: () => void } | null; akce?(): { hlavni: { text: string; udelej: () => void } | null; vedlejsi: { text: string; udelej: () => void } } | null; zaber?(): Zaber | null }
// Záběr kamery na plátno v kině: střed, jak velké místo se má vejít, výška oka a nejmenší vzdálenost
export interface Zaber { x: number; y: number; z: number; sirka: number; vyska: number; oko: number; aspon: number }
// Výhled na město shora: místo oka, směr a text tlačítka zpátky
export interface Vyhled { x: number; y: number; z: number; uhel: number; text: string }
import { zapisHru } from './zebricek';
import { Vchody } from './vchody';
import { rozsvit } from './vnitrni';
export interface SvetUvnitr { h: Hrac; ui: Rozhrani; postava: Postava; prusvih: Prusvih; rozhovor: Rozhovor; nakup: Nakup; zvuky: () => boolean; vibruj: (ms: number) => void; hodina: () => number; nastavHodinu: (h: number) => void; prejdi: (kam: string, mezitim?: () => void) => void; povidej: (id: string, n: Nekdo) => void; obrazek: (id: string) => string; obrazekTvaru: (klic: string, g: () => Tvar) => string; bublina: (kdo: Nekdo, text: string, cas?: number) => void; volno: (x: number, z: number) => boolean; sipky: () => void; holic: () => Satnik; hry: PanelHer; pamet: Pamet; venku: { zakazky: Zakazky; mise: Mise; vyhled: (v: Vyhled) => void; linka: { zastavky: () => Zastavka[]; zacni: (z: Zastavka) => void }; kolo: UpravaKola; lak: Lak; album: Album; oblec: (klic: string, v: string) => void; kreslic: THREE.WebGLRenderer } }
interface Svet { h: Hrac; ui: Rozhrani; postava: Postava; prusvih: Prusvih; mise: Mise; jizda: Jizda; nastroje: Nastroje; obloha: Obloha; kamera: Kamera; ovladani: Ovladani; fyzika: Fyzika; mapa: Mapa; scena: THREE.Scene; kreslic: THREE.WebGLRenderer; zvuky: () => boolean; vibruj: (ms: number) => void }

const T = obchody.texty, KROK = 1 / 60, $ = (id: string) => document.getElementById(id)!, vyber = <X>(a: X[]) => a[Math.floor(Math.random() * a.length)];
// Místnosti postavené z dat: každý soubor v data/mistnosti je jedna
const MISTNOSTI = Object.entries(import.meta.glob('../data/mistnosti/*.json', { eager: true, import: 'default' }) as Record<string, DataMistnosti>).map(([cesta, d]) => [cesta.split('/').pop()!.replace('.json', ''), d] as const);
export const DVERE = [...Object.entries(obchody.obchody).map(([id, o]) => ({ id, jmeno: o.jmeno, ...o.dvere })), ...[['kavarna', kavarna], ['hotel', hotel], ['benzinka', benzinka], ['telocvicna', telocvicna], ['bar', bar], ['bistro', bistro], ['lazne', lazne], ['hospoda', hospoda], ['strih', strih], ...MISTNOSTI].map(([id, d]) => ({ id: id as string, jmeno: (d as typeof kavarna).jmeno, ...(d as typeof kavarna).dvere }))];
// Podle čeho se která místnost postaví. Staví se až při prvním vstupu.
const STAVBA: Record<string, (s: SvetUvnitr, f: Fyzika) => Vnitrek> = { lazne: (s, f) => new LazneUvnitr(s, f), kavarna: (s, f) => new Kavarna(s, f), hotel: (s, f) => new Hotel(s, f), hotelPokoj: (s, f) => new HotelPokoj(s, f), benzinka: (s, f) => new Benzinka(s, f), telocvicna: (s, f) => new Telocvicna(s, f), bar: (s, f) => new Bar(s, f), bistro: (s, f) => new BistroUvnitr(s, f), kino: (s, f) => new Kino(s, f), hospoda: (s, f) => new Hospoda(s, f, s.sipky), strih: (s, f) => new Strih(s, f), ...Object.fromEntries(MISTNOSTI.map(([id, d]) => [id, (s: SvetUvnitr, f: Fyzika) => new Mistnost(s, f, d)])) };

export class Vnitrky {
  uvnitr: Vnitrek | null = null; kde: (typeof DVERE)[number] | null = null; readonly nakup: Nakup; readonly hry: PanelHer; readonly pamet = new Pamet(); readonly zakazky: Zakazky; private hotove = new Map<string, Vnitrek>(); private pobliz: (typeof DVERE)[number] | null = null; private misto: Misto | null = null; private prechod = 0; private svet: SvetUvnitr; private rohozky: THREE.Mesh; readonly vchody: Vchody;
  vyhled: Vyhled | null = null; private sklonVyhledu = 0; private zblizka = 58;
  linka!: Autobus;      // jízda autobusem z nádraží; dosadí ji main.ts
  sipky: () => void = () => {};      // hra v šipky u terče v hospodě; dosadí ji main.ts
  readonly kolo: UpravaKola; holic!: () => Satnik;      // výběr účesu v holičském křesle; dosadí ho main.ts
  povidej: (id: string, n: Nekdo) => void = () => {};      // rozhovor s hlavní postavou, která je uvnitř; dosadí ho main.ts
  private platno = 0; private zaber: Zaber | null = null; private ktera = ''; private zbytek = 0; private sklon = 0.72; private odstup = 8.5; private blizko = 1; private cil = new THREE.Vector3(); private smer = { x: 0, z: 0 }; private ticho = 0;
  constructor(private s: Svet) {
    const { h, ui, postava, prusvih, zvuky, vibruj, kreslic } = s, obrazekTvaru = (klic: string, g: () => Tvar) => fotkaTvaru(klic, g, kreslic), obrazek = (id: string) => obrazekTvaru(id, () => VECI[id]?.() ?? tvarZbozi(id));
    this.nakup = new Nakup({ h, ui, zvuky }, obrazek); this.hry = new PanelHer({ zvuky, vibruj, vydelej: (n) => prusvih.vydelej(n), obrazek, pust: () => s.ovladani.pust(), zebricek: zapisHru }, HRY); this.zakazky = new Zakazky({ h, mise: s.mise, prusvih, ui, zvuky, vibruj });
    this.kolo = new UpravaKola(this.pamet, s.jizda); this.svet = { hry: this.hry, pamet: this.pamet, venku: { linka: { zastavky: () => this.linka.zastavky, zacni: (z) => this.pres(() => { this.venHned(); this.linka.zacni(z); }) }, kreslic, kolo: this.kolo, lak: new Lak(this.pamet, s.jizda), album: s.nastroje.fotak.album, oblec: (k, v) => this.holic().oblec(k, v), zakazky: this.zakazky, mise: s.mise, vyhled: (v) => { this.vyhled = v; $('skok').hidden = true; this.s.ui.schovejBublinu(); s.kamera.uhel = v.uhel; this.sklonVyhledu = -0.12; this.zblizka = 58; } }, h, ui, postava, prusvih, rozhovor: s.mise.rozhovor, nakup: this.nakup, zvuky, vibruj, hodina: () => s.obloha.hodina, nastavHodinu: (q) => { s.obloha.hodina = q; }, prejdi: (kam, mezitim) => this.pres(() => { mezitim?.(); this.vejdiHned(kam); }), povidej: (id, n) => this.povidej(id, n), obrazek, obrazekTvaru, bublina: (n, text, cas) => { this.ticho = (cas ?? 3) + 4; ui.bublina(text, n.f.kde, cas); }, volno: (x, z) => this.jeVMistnosti(x, z) && s.fyzika.jeVolno(x, PATRO + 0.05, z), sipky: () => this.sipky(), holic: () => this.holic() };
    // Rohožka před dveřmi, aby bylo vidět, kudy se chodí dovnitř
    this.rohozky = dil(slep(...DVERE.map((d) => { const m = new THREE.Matrix4().makeRotationY(d.u).setPosition(d.x, s.mapa.vyska(d.x, d.z) + 0.06 + ((d as { plus?: number }).plus ?? 0), d.z); return slep(barva(new THREE.BoxGeometry(1.7, 0.05, 1), '#c9501f'), barva(new THREE.BoxGeometry(1.46, 0.06, 0.76), '#f0c545'), ...[-0.42, 0, 0.42].map((x) => barva(new THREE.CylinderGeometry(0.17, 0.17, 0.065, 3).rotateY(0).translate(x, 0, 0), '#c9501f'))).applyMatrix4(m); }))); this.rohozky.castShadow = false; s.scena.add(this.rohozky);
    this.vchody = new Vchody(DVERE); s.scena.add(this.vchody.skupina);
    const tl = $('dvere-tl'); tl.addEventListener('pointerdown', (e) => { e.preventDefault(); this.stisk(); }); $('vstat-tl').addEventListener('pointerdown', (e) => { e.preventDefault(); if (!ui.otevreno) this.uvnitr?.akce?.()?.vedlejsi.udelej(); });
    $('regal-zavri').onclick = () => this.uvnitr?.zavri();
  }
  private jeVMistnosti(x: number, z: number) { const p = this.uvnitr!.pokoj, q = p.uvnitr({ x, z }); return Math.abs(q.x) < p.s / 2 - 0.3 && Math.abs(q.z) < p.h / 2 - 0.3; }
  // Kde má hra uložit hráče, když je zrovna uvnitř
  get venku() { return this.uvnitr ? this.kde : null; }

  // Tlačítko (nebo klávesa F). Vrací false, když tu není co udělat.
  stisk() {
    if (this.linka?.bezi) { if (!this.s.ui.otevreno && !this.prechod) this.pres(() => this.linka.vystup()); return true; }
    if (this.vyhled && !this.s.ui.otevreno) { this.vyhled = null; $('skok').hidden = false; this.s.kamera.uhel = 0; return true; } if (this.prechod || this.s.ui.otevreno || this.uvnitr?.zaneprazdnen) return !!this.uvnitr; if (!this.uvnitr) { if (!this.pobliz) return false; this.vejdi(this.pobliz.id); return true; }
    const a = this.uvnitr.akce?.(); if (a) (a.hlavni ?? a.vedlejsi).udelej(); else if (this.uvnitr.prednost) this.uvnitr.prednost.udelej(); else this.misto?.udelej(); return true;
  }
  // Obrazovka na chvilku ztmavne a mezitím se místo vymění.
  private pres(co: () => void) { this.prechod = 1; $('setmeni').classList.add('je'); setTimeout(() => { co(); this.prechod = 0; $('setmeni').classList.remove('je'); }, 260); }
  vejdi(id: string) {
    const { ui, mise, prusvih } = this.s; if (mise.bezi) { ui.hlaska(T.mise, 4); return; } const honi = prusvih.stav === 'honi'; if (this.s.zvuky()) zvonek(); this.pres(() => { this.vejdiHned(id); if (honi) ui.hlaska(T.straznik, 5); });
  }
  vejdiHned(id: string) {
    const { h, ui, postava, nastroje, prusvih, kamera, ovladani, fyzika } = this.s, d = DVERE.find((q) => q.id === id) ?? this.kde ?? DVERE[0], odkud = this.uvnitr ? this.ktera : ''; let v = this.hotove.get(id); if (!v) this.hotove.set(id, v = STAVBA[id]?.(this.svet, fyzika) ?? new Obchod(id as IdObchodu, this.svet, fyzika)); this.uvnitr?.ven(); this.ktera = id; fyzika.nactiOkoli(d.x, d.z, true);
    prusvih.konec(); nastroje.schovej(); nastroje.obnov(0, false, true); postava.gesto = null; this.uvnitr = v; this.kde = d; const p = v.pokoj; p.rozsvit(); p.scena.add(postava.telo, postava.stin); postava.ukaz(true); document.documentElement.classList.add('uvnitr'); ovladani.pust();
    const kudy = p.prichody[odkud] ?? { x: p.dvere, z: p.h / 2 - 1.1, u: 0 }; h.postav(p.stred.x + kudy.x, PATRO + 0.05, p.stred.z + kudy.z); h.natoceni = kudy.u; kamera.uhel = 0; this.sklon = 0.72; this.odstup = p.odstup; this.blizko = 1; this.platno = 0; this.zbytek = 0; this.cil.copy(h.poloha); spolecne.uNoc.value = 0; spolecne.uVyrez.value = 0; for (const e of ['pozar-tl', 'nabidka-tl', 'gesta-tl', 'gesta', 'mluv', 'nasednout', 'ukol', 'akce-tl', 'vstat-tl']) $(e).hidden = true; document.documentElement.classList.remove('ukol'); ui.ukazUlici(v.jmeno ?? d.jmeno); v.vstup();
  }
  odejdi() { const zpet = this.uvnitr?.zpet; if (zpet) { this.pres(() => this.vejdiHned(zpet.kam)); return; } if (this.uvnitr?.smiVen(() => this.pres(() => this.venHned()))) this.pres(() => this.venHned()); }
  venHned() {
    const { h, postava, kamera, scena, ovladani, fyzika } = this.s, d = this.kde; this.vyhled = null; $('skok').hidden = false; if (!d || !this.uvnitr) return; this.uvnitr.ven(); this.uvnitr = null; rozsvit(null); this.kde = null; postava.naradi = null; postava.pridejDo(scena); document.documentElement.classList.remove('uvnitr', 'sedi'); $('vstat-tl').hidden = $('dvere-tl').hidden = true; ovladani.pust();
    h.presun(d.x, d.z); const plus = (d as { plus?: number }).plus ?? 0; if (plus > 0.5) h.postav(d.x, h.poloha.y + plus, d.z);   // dveře nahoře na schodech
    if (!fyzika.jeVolno(h.poloha.x, h.poloha.y + 0.1, h.poloha.z)) h.naUlici(); h.natoceni = d.u;
    // Kamera přímo za zády by byla ve zdi domu, tak se natočí stranou tam, kde je za hráčem volno.
    let nej = 0; kamera.uhel = d.u; for (const o of [0, 0.7, -0.7, 1.1, -1.1, 1.45, -1.45]) { const u = d.u + o, v = fyzika.volno({ x: h.poloha.x, y: h.poloha.y + 1.5, z: h.poloha.z }, { x: Math.sin(u), y: 0.2, z: Math.cos(u) }, 5); if (v > nej + 0.5) { nej = v; kamera.uhel = u; } } kamera.skoc(h.poloha);
  }
  // „Zasekl jsem se“ uvnitř vrátí ke dveřím místnosti.
  keDverim() { this.vyhled = null; $('skok').hidden = false; const v = this.uvnitr!, p = v.pokoj; (v as { vstan?: () => void }).vstan?.(); this.s.h.postav(p.stred.x + p.dvere, PATRO + 0.05, p.stred.z + p.h / 2 - 1.1); }
  private tlacitko(id: string, text: string | null) { const e = $(id); e.hidden = !text; if (text && e.textContent !== text) e.textContent = text; }

  // Venku: když je hráč pěšky u dveří, nabídne se vstup.
  obnovVenku(hraje: boolean, dt: number) {
    this.vchody.obnov(hraje, !this.s.mise.bezi);
    this.zakazky.obnov(dt, hraje && !this.s.ui.otevreno && !this.prechod);
    const { h, jizda, ui } = this.s, k = h.poloha; this.pobliz = hraje && !jizda.aktivni && !ui.otevreno ? DVERE.find((d) => Math.hypot(d.x - k.x, d.z - k.z) < 1.9 && k.y < PATRO / 2) ?? null : null;
    this.tlacitko('dvere-tl', this.pobliz && T.vejit.replace('{kam}', this.pobliz.jmeno)); if (this.pobliz) $('mluv').hidden = $('nasednout').hidden = true;
  }

  // Rozhlížení z věže: kamera stojí na ochozu, tahem se otáčí a dvěma prsty přibližuje. Město kreslí main.ts.
  rozhled(dt: number) {
    const v = this.vyhled!, { kamera: k, ovladani: o, ui, mise } = this.s, oko = k.oko, c = 0.0042 * k.citlivost * this.zblizka / 58; o.obnov(); o.skok = false; k.uhel -= o.pohled.x * c + (ui.otevreno ? 0 : o.smer.x * dt * 0.8); this.sklonVyhledu = Math.max(-1.05, Math.min(0.35, this.sklonVyhledu - o.pohled.y * c)); this.zblizka = Math.max(14, Math.min(66, this.zblizka * (1 + o.priblizeni * 0.003))); o.pohled.x = o.pohled.y = o.priblizeni = 0;
    oko.position.set(v.x, v.y, v.z); oko.rotation.set(this.sklonVyhledu, k.uhel, 0, 'YXZ'); if (Math.abs(oko.fov - this.zblizka) > 0.01) { oko.fov = this.zblizka; oko.updateProjectionMatrix(); } oko.updateMatrixWorld(); this.tlacitko('dvere-tl', ui.otevreno ? null : v.text); mise.rozhovor.obnov(dt); $('vstat-tl').hidden = true;
  }
  // Celý snímek uvnitř: pohyb, kamera, tlačítka a kreslení místnosti.
  snimek(dt: number) {
    const v = this.uvnitr!, { h, ui, ovladani, kamera, postava, mise, kreslic } = this.s, p = v.pokoj, stoji = ui.otevreno || v.zaneprazdnen || !!this.prechod, sedi = !!v.akce?.(), o = ovladani; spolecne.uNoc.value = 0; o.obnov();
    if (!stoji && sedi && Math.hypot(o.smer.x, o.smer.y) > 0.6 && !v.akce!()!.hlavni) v.akce!()!.vedlejsi.udelej();
    if (o.skok) { if (!stoji && !sedi) h.skoc(); o.skok = false; }
    const s = Math.sin(kamera.uhel), c = Math.cos(kamera.uhel); this.smer.x = stoji || sedi ? 0 : o.smer.x * c - o.smer.y * s; this.smer.z = stoji || sedi ? 0 : -o.smer.x * s - o.smer.y * c;
    for (this.zbytek += dt; this.zbytek >= KROK; this.zbytek -= KROK) { if (sedi) continue; const k = v.plave ? 0.36 : 0.62; h.krok(KROK, { x: this.smer.x * k, z: this.smer.z * k }); if (h.poloha.y < PATRO - 1 || !this.jeVMistnosti(h.poloha.x, h.poloha.z) || (h.marne > 1.5 && !this.s.fyzika.jeVolno(h.poloha.x, h.poloha.y + 0.05, h.poloha.z))) this.keDverim(); }
    const kde = sedi ? h.poloha : h.dopocti(Math.min(1, this.zbytek / KROK)); if (!sedi) { postava.obnov(dt, kde, h.natoceni, stoji ? 0 : h.rychlost, h.naZemi, Math.min(kde.y, PATRO), v.plave, v.plave); if (!v.plave) postava.stin.visible = true; postava.drzNastroj(dt); }
    v.obnov(dt); this.ticho -= dt; const m = p.uvnitr(kde);
    for (const n of p.lide) { n.f.obnov(dt, kde, null); if (n.dal && n.hlasky.length && this.ticho < 0 && !stoji && Math.hypot(n.f.kde.x - kde.x, n.f.kde.z - kde.z) < 2.1) this.svet.bublina(n, vyber(n.hlasky), 3.6); }
    // Nejbližší místo, kde se dá něco udělat. U dveří se odchází.
    const dal = (q: Misto) => { const dx = m.x - q.x, dz = m.z - q.z, u = q.otoc ?? 0, a = dx * Math.cos(u) - dz * Math.sin(u), b = dx * Math.sin(u) + dz * Math.cos(u); return Math.hypot(Math.max(0, Math.abs(a) - (q.w ?? 0) / 2), b); };
    this.misto = null; let nej = Infinity, text: string | null = null; if (!sedi) for (const q of [...p.mista, { x: p.dvere, z: p.h / 2, r: 1.05, text: () => v.zpet?.text ?? T.odejit, udelej: () => this.odejdi() } as Misto]) { const d = dal(q) / (q.r === 1.1 ? 0.95 : q.r); if (dal(q) < q.r && d < nej) {      // židle dosáhnou dál, ale pult nebo obsluha mají přednost
         const t = q.text(); if (t) { nej = d; text = t; this.misto = q; } } }
    document.documentElement.classList.toggle('sedi', sedi); const a = sedi ? v.akce!() : null; this.tlacitko('dvere-tl', stoji ? null : a ? a.hlavni?.text ?? null : v.prednost?.text ?? text); this.tlacitko('vstat-tl', stoji ? null : a?.vedlejsi.text ?? null);
    this.kamera(dt, kde, sedi); mise.rozhovor.obnov(dt); ui.obnov(dt); ui.obnovBublinu(dt, kamera.oko); kreslic.info.reset(); kreslic.render(p.scena, kamera.oko);
  }
  // Pohled šikmo shora, stěny ho neruší. Kamera se drží uprostřed místnosti, aby nebylo vidět moc prázdna kolem.
  private kamera(dt: number, kde: THREE.Vector3, sedi: boolean) {
    const { kamera: k, ovladani: o } = this.s, p = this.uvnitr!.pokoj, naVysku = innerHeight > innerWidth, c = 0.0052 * k.citlivost, oko = k.oko;
    k.uhel -= o.pohled.x * c; this.sklon = Math.max(0.42, Math.min(1.35, this.sklon + o.pohled.y * c)); this.odstup = Math.max(4.5, Math.min(Math.max(16, p.odstup * 1.5), this.odstup * (1 + o.priblizeni * 0.004))); o.pohled.x = o.pohled.y = o.priblizeni = 0;
    const t = Math.min(1, dt * 7), mez = (v: number, m: number) => Math.max(-m, Math.min(m, v)), q = p.uvnitr(kde); this.blizko += ((sedi ? 0.62 : 1) - this.blizko) * Math.min(1, dt * 2.5);
    this.cil.x += (p.stred.x + mez(q.x, Math.max(naVysku ? 1 : 0.4, p.s / 2 - (naVysku ? 1.5 : 3.5) * (p.okraj > 4 ? 2.2 : 1))) - this.cil.x) * t; this.cil.z += (p.stred.z + mez(q.z, p.h / 2 - p.okraj) - this.cil.z) * t; this.cil.y = PATRO + 0.95;
    const d = this.odstup * this.blizko * (naVysku ? 1.05 : 1), s2 = Math.cos(this.sklon) * d - (naVysku ? 1.5 : 0.7); oko.position.set(this.cil.x + Math.sin(k.uhel) * s2, this.cil.y + Math.sin(this.sklon) * d, this.cil.z + Math.cos(k.uhel) * s2);      // hráč je kousek pod středem obrazu
    oko.rotation.set(-this.sklon, k.uhel, 0, 'YXZ'); const fov = naVysku ? 66 : 52, chce = this.uvnitr!.zaber?.() ?? null; if (chce) this.zaber = chce; this.platno = Math.max(0, Math.min(1, this.platno + (chce ? dt / 1.6 : -dt / 1.1))); const zb = this.zaber;
    if (zb && this.platno > 0) { const e = this.platno * this.platno * (3 - 2 * this.platno), pul = Math.tan(fov * Math.PI / 360), vzdal = Math.max(zb.aspon, zb.sirka / 2 / (pul * innerWidth / innerHeight), zb.vyska / 2 / pul * 1.25); k.uhel -= Math.sin(k.uhel) * Math.min(1, dt * 4); oko.position.lerp(new THREE.Vector3(zb.x, PATRO + zb.oko, zb.z + vzdal), e); oko.rotation.set(-this.sklon * (1 - e) + Math.atan2(zb.y - zb.oko - (naVysku ? 1.3 : 0.35), vzdal) * e, k.uhel, 0, 'YXZ'); } if (Math.abs(oko.fov - fov) > 0.01) { oko.fov = fov; oko.updateProjectionMatrix(); } oko.updateMatrixWorld();
  }
}

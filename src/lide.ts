// Lidé: hlavní postavy s pamětí a drobnými prosbami a pokec s kolemjdoucími. Obsah je v data/postavy.json a data/kolemjdouci.json.
import * as THREE from 'three';
import data from '../data/postavy.json';
import ulice from '../data/kolemjdouci.json';
import { uBistra } from './bistro';
import vnitrkyTexty from '../data/mistnosti-texty.json';
import type { Nakup } from './nakup';
import { ZBOZI } from './zbozi';
import type { Chodec, Chodci } from './chodci';
import { Figurka } from './figurka';
import { Gesta } from './gesta';
import type { Gesto } from './gesta-pohyb';
import { MISTA } from './mapka';
import type { Mise, Svet } from './mise';
import type { Obloha } from './obloha';
import { Prosba, type Kdo } from './prosba';
import type { Odpoved } from './rozhovor';
import { stinyLidi } from './postava';
import { barva, slep } from './tvary';
import { sklad } from './sklad';

const T = data.texty, ULOZENI = 'kaplice-lide', $ = (id: string) => document.getElementById(id)!, vyber = <X>(a: X[]) => a[Math.floor(Math.random() * a.length)];
// Matěj a Michal mají místo podle bistra, ostatní rovnou v metrech.
export const LIDE: Kdo[] = (data.lide as unknown as (Kdo & { bistro?: number[] })[]).map((q) => (q.bistro ? { ...q, ...uBistra(q.bistro[0], q.bistro[1]), u: 2.218 - Math.PI } : q));
type Doma = Kdo & { uvnitr?: boolean };      // uvnitr = postava je v budově, venku nestojí
interface Osoba { d: Kdo; f: Figurka; rec: number; rikal: Set<string> }
interface Pamet { potkal: Record<string, number>; prosby: Record<string, number>; nej: Record<string, number>; placaky: number; pokecy: number }

export class Lide {
  readonly osoby: Osoba[]; prosba: Prosba | null = null; readonly pamet: Pamet = { potkal: {}, prosby: {}, nej: {}, placaky: 0, pokecy: 0 }; readonly gesta: Gesta;
  private vevnitr = new Map<string, Osoba>(); private pobliz: Osoba | null = null; private chodec: Chodec | null = null; private mluviS: Chodec | null = null; private bubliny: THREE.InstancedMesh; private cas = 0; private posledni: string[] = [];

  constructor(private s: Svet & { mise: Mise; chodci: Chodci; obloha: Obloha; naHrbitove: (x: number, z: number) => boolean }) {
    try {      // poškozené nebo cizí uložení se přeskočí, bere se jen to, co dává smysl
      const u = JSON.parse(sklad.getItem(ULOZENI) ?? '{}'), cislo = (v: unknown) => (Number.isFinite(v) && (v as number) > 0 ? (v as number) : 0);
      for (const co of ['potkal', 'prosby', 'nej'] as const) for (const { id } of LIDE) { const v = cislo(u?.[co]?.[id]); if (v) this.pamet[co][id] = v; } this.pamet.placaky = cislo(u?.placaky); this.pamet.pokecy = cislo(u?.pokecy);
    } catch { /* začne se od nuly */ }
    this.osoby = LIDE.filter((d) => !(d as Doma).uvnitr).map((d) => ({ d, f: new Figurka(s.scena, s.mapa, this.misto(d), d.obleceni as object, 85), rec: 0, rikal: new Set<string>() }));
    this.gesta = new Gesta({ h: s.h, postava: s.postava, chodci: s.chodci, ui: s.ui, vibruj: s.vibruj, zvuky: s.zvuky, naHrbitove: s.naHrbitove, lide: () => this.osoby.map((o) => ({ id: o.d.id, f: o.f, hlasky: o.d.gesta })), stalo: (g, koho) => this.stalo(g, koho) });
    // Bublinka nad hlavou: žlutá = má prosbu, bílá = už je splněná.
    const tri = barva(new THREE.ConeGeometry(0.1, 0.2, 3).rotateX(Math.PI).translate(-0.06, -0.2, 0), '#ffffff'), telo = barva(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 14).rotateX(Math.PI / 2).scale(1.25, 1, 1), '#ffffff'), tecky = [-0.13, 0, 0.13].map((x) => barva(new THREE.IcosahedronGeometry(0.035, 0).translate(x, 0, 0.04), '#2b2a33'));
    this.bubliny = new THREE.InstancedMesh(slep(tri, telo, ...tecky), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), LIDE.length); this.bubliny.count = 0; this.bubliny.frustumCulled = false; this.bubliny.setColorAt(0, new THREE.Color('#fff')); s.scena.add(this.bubliny);
    s.mise.jinak = () => this.promluv(); s.mise.predMisi = () => this.zrusProsbu(false); s.mise.naLidi = () => LIDE.filter((d) => this.pamet.potkal[d.id]).map((d) => ({ jmeno: d.jmeno, ...this.misto(d) }));
    s.ui.priOtevreni.lide = () => this.seznam();
  }
  private uloz() { try { sklad.setItem(ULOZENI, JSON.stringify(this.pamet)); } catch { /* soukromý režim */ } }
  // Kde má postava být podle hodin. Rozmezí může jít přes půlnoc.
  misto(d: Kdo) { const h = this.s.obloha.hodina, m = (d as { mista?: { od: number; do: number; x: number; z: number; u: number }[] }).mista?.find((q) => (q.od < q.do ? h >= q.od && h < q.do : h >= q.od || h < q.do)); return m ? { x: m.x, z: m.z, u: m.u } : { x: d.x, z: d.z, u: d.u }; }
  private doba() { const h = this.s.obloha.hodina; return h < 5 || h >= 22 ? 'noc' : h < 10 ? 'rano' : h < 18 ? 'den' : 'vecer'; }

  // --- rozhovory ---
  promluv() { if (this.s.ui.otevreno) return; if (this.pobliz) this.osoba(this.pobliz); else if (this.chodec) this.kolemjdouci(this.chodec); }
  // Rozhovor s postavou uvnitř budovy. Figurku má na starosti její místnost.
  mluvUvnitr(id: string, f: Figurka) { let o = this.vevnitr.get(id); if (!o) this.vevnitr.set(id, o = { d: LIDE.find((q) => q.id === id)!, f, rec: 0, rikal: new Set() }); this.osoba(o); }
  private natoc(k: { x: number; z: number }) { const p = this.s.h.poloha, u = Math.atan2(-(k.x - p.x), -(k.z - p.z)); if (!this.s.jizda.aktivni) this.s.h.natoceni = u; this.s.mise.otocKameru(u + 0.45); }
  private osoba(o: Osoba) {
    const { d } = o, poprve = !this.pamet.potkal[d.id]; if (this.vevnitr.has(d.id)) this.s.h.natoceni = Math.atan2(-(o.f.kde.x - this.s.h.poloha.x), -(o.f.kde.z - this.s.h.poloha.z)); else this.natoc(o.f.kde); this.pamet.potkal[d.id] = (this.pamet.potkal[d.id] ?? 0) + 1; this.uloz();
    if (this.prosba?.kdo === d) { this.rekni(o, T.bezi, [{ text: T.beru, udelej: () => this.zavri() }, { text: T.zrus, udelej: () => { this.zavri(); this.zrusProsbu(true); } }]); return; }
    if (poprve) { this.rekni(o, d.zacatek.text, d.zacatek.volby.map(([otazka, odpoved]) => ({ text: otazka, udelej: () => this.rekni(o, odpoved, this.nabidka(o)) }))); return; }
    // Kdo zadává misi, kterou ještě nikdo nehrál, začne sám o ní.
    const mise = this.s.mise.nabidka(d.id); if (mise?.hned) mise.rekni(() => this.pozdrav(o)); else this.pozdrav(o);
  }
  private pozdrav(o: Osoba) {
    const { d } = o, plati = d.kdyz.find(([kdy]) => !o.rikal.has(kdy as string) && this.plati(kdy as string, d)); if (plati) o.rikal.add(plati[0] as string);
    this.rekni(o, plati ? (plati[1] as string) : d.znovu[this.pamet.potkal[d.id] % d.znovu.length], this.nabidka(o));
  }
  private plati(kdy: string, d: Kdo) {
    const { mise, jizda, prusvih } = this.s;
    return ({ cepice: mise.nosi, kolo: jizda.aktivni?.typ === 'kolo', auto: jizda.aktivni?.typ === 'auto', noc: this.doba() === 'noc', pizza: !!mise.postup.pizza?.hvezd, bohac: prusvih.mince >= 300, prosba: !!this.pamet.prosby[d.id] } as Record<string, boolean>)[kdy];
  }
  private rekni(o: Osoba, text: string, volby: Odpoved[]) { this.s.mise.rozhovor.rekni(o.d.jmeno, text, volby, o.d.hlas); }
  private zavri() { this.s.mise.rozhovor.zavri(); }
  // Kytka vypěstovaná v květinářství se dá komukoli darovat.
  nakup: Nakup | null = null;
  private darovat(o: Osoba) {
    const D = vnitrkyTexty.darek, mam = Object.keys(D.odmeny).filter((id) => this.nakup!.ma(id)); this.rekni(o, D.ktera, [...mam.map((id) => ({ text: ZBOZI[id].jmeno, udelej: () => { if (!this.nakup!.uber(id)) return; const kolik = (D.odmeny as Record<string, number>)[id]; this.s.prusvih.vydelej(kolik); this.s.vibruj(30); this.rekni(o, `${vyber(D.dik)} ${D.odmena.replace('{kolik}', String(kolik))}`, this.nabidka(o)); } })), { text: D.nic, udelej: () => this.zavri() }]);
  }
  // Co navíc jde s kým řešit (třeba cvičný poplach s hasičem)
  readonly navic: Record<string, () => { volba: string; odpoved: string; jdeme: string; udelej: (() => void) | null }> = {};
  private nabidka(o: Osoba): Odpoved[] {
    const { d } = o, n = this.navic[d.id]?.(), p = d.prosba, m = this.s.mise.nabidka(d.id);
    return [...(m ? [m.volba] : []), { text: p.tlacitko, udelej: () => this.rekni(o, p.nabidka, [{ text: T.beru, udelej: () => { this.zavri(); this.zacniProsbu(d); if (this.vevnitr.has(d.id)) this.s.ui.hlaska(T.venku, 4.5); } }, { text: T.ne, udelej: () => this.zavri() }]) },
      { text: T.povidej, udelej: () => this.rekni(o, d.povidky[o.rec++ % d.povidky.length], this.nabidka(o)) }, ...(n ? [{ text: n.volba, udelej: () => this.rekni(o, n.odpoved, n.udelej ? [{ text: n.jdeme, udelej: () => { this.zavri(); n.udelej!(); } }, { text: T.ne, udelej: () => this.zavri() }] : this.nabidka(o)) }] : []), ...(this.nakup && Object.keys(vnitrkyTexty.darek.odmeny).some((id) => this.nakup!.ma(id)) ? [{ text: vnitrkyTexty.darek.volba, udelej: () => this.darovat(o) }] : []), { text: T.ahoj, udelej: () => this.zavri() }];
  }
  // Náhodná věta, ale ne žádná z posledních deseti.
  private neco(a: string[]) { const nove = a.filter((t) => !this.posledni.includes(t)), t = vyber(nove.length ? nove : a); this.posledni.push(t); if (this.posledni.length > 10) this.posledni.shift(); return t; }
  private kolemjdouci(c: Chodec) {
    const { mise, h, jizda } = this.s, p = h.poloha, V = ulice.volby; this.mluviS = c; this.natoc(c); this.pamet.pokecy++; this.uloz(); this.prosba?.udalost('pokec', c);
    const tady = ulice.mista.filter((m) => Math.hypot(m.x - p.x, m.z - p.z) < m.r), jmeno = ulice.jmena[(c.i * 3 + (c.i >> 2)) % ulice.jmena.length], hlas = 130 + (c.i * 37) % 140, r = Math.random();
    const text = mise.nosi && r < 0.25 ? this.neco(ulice.cepice) : jizda.aktivni?.typ === 'kolo' && r < 0.3 ? this.neco(ulice.kolo) : tady.length && r < 0.65 ? this.neco(tady[0].texty) : r < 0.82 ? this.neco(ulice.cokoliv) : this.neco(ulice.pozdrav[this.doba()]);
    const rekni = (t: string, volby: Odpoved[]) => mise.rozhovor.rekni(jmeno, t, volby, hlas), konec: Odpoved = { text: V.ahoj, udelej: () => this.zavri() };
    const tip: Odpoved = { text: V.tip, udelej: () => { const t = this.tip(); rekni(t.text, t.cil && !mise.bezi ? [{ text: V.vezmu, udelej: () => { this.zavri(); this.zrusProsbu(false); mise.nastavCil(t.cil!); } }, { text: V.nechci, udelej: () => this.zavri() }] : [konec]); } };
    const placak: Odpoved = { text: V.placak, udelej: () => { this.zavri(); this.gesta.udelej('placak', true); } };
    rekni(text, [tip, { text: V.vtip, udelej: () => rekni(this.neco(ulice.vtipy), [jizda.aktivni ? tip : placak, konec]) }, konec]);
  }
  // Rada od kolemjdoucího: nejbližší postava, kterou hráč ještě nezná, nebo náhodné místo.
  private tip(): { text: string; cil: { x: number; z: number; jmeno: string; dosah: number } | null } {
    const p = this.s.h.poloha, od = (q: { x: number; z: number }) => Math.hypot(q.x - p.x, q.z - p.z), nezna = LIDE.filter((d) => !this.pamet.potkal[d.id]).map((d) => ({ d, ...this.misto(d) })).sort((a, b) => od(a) - od(b))[0];
    if (nezna && (Math.random() < 0.7 || od(nezna) < 200)) return { text: ulice.tip.clovek.replace('{kde}', nezna.d.kde).replace('{jmeno}', nezna.d.jmeno), cil: { x: nezna.x, z: nezna.z, jmeno: nezna.d.jmeno, dosah: 6 } };
    const m = vyber(MISTA.filter((q) => od(q) > 40 && od(q) < 500)); if (!m) return { text: ulice.tip.vse, cil: null };
    return { text: ulice.tip.misto.replace('{jmeno}', m.jmeno).replace('{kolik}', `${Math.round(od(m) / 10) * 10} m`), cil: { x: m.x, z: m.z, jmeno: m.jmeno, dosah: 12 } };
  }

  // --- drobné prosby ---
  zacniProsbu(d: Kdo) {
    if (this.s.mise.bezi) return; this.zrusProsbu(false); this.s.mise.nastavCil(null); const { mapa, graf, h, jizda, ui, chodci, scena, vibruj } = this.s;
    this.prosba = new Prosba({ mapa, graf, h, jizda, ui, chodci, scena, vibruj, kdeJe: (id) => this.osoby.find((o) => o.d.id === id)?.f.doma ?? this.misto(LIDE.find((q) => q.id === id)!), jmeno: (id) => LIDE.find((q) => q.id === id)!.jmeno }, d); this.s.mise.prosba = this.prosba;
  }
  zrusProsbu(rekni: boolean) { if (!this.prosba) return; this.prosba.konec(); this.prosba = this.s.mise.prosba = null; if (rekni) this.s.ui.hlaska(T.zruseno, 3); }
  private splneno(p: Prosba) {
    const { d, o } = { d: p.kdo, o: this.osoby.find((q) => q.d === p.kdo) ?? null }, znovu = !!this.pamet.prosby[d.id], kolik = znovu ? 5 : d.prosba.odmena; this.zrusProsbu(false); this.pamet.prosby[d.id] = (this.pamet.prosby[d.id] ?? 0) + 1; (o ?? this.vevnitr.get(d.id))?.rikal.add('prosba');
    let navic = ''; if (d.prosba.cas) { const t = Math.round(p.cas * 10) / 10; this.pamet.nej[d.id] = Math.min(this.pamet.nej[d.id] ?? Infinity, t); navic = ` ${T.sekund.replace('{kolik}', t.toFixed(1).replace('.', ','))}. ${T.nej.replace('{kolik}', this.pamet.nej[d.id].toFixed(1).replace('.', ','))}.`; }
    this.uloz(); this.s.prusvih.vydelej(kolik); this.s.vibruj(50); const text = `${d.prosba.hotovo}${navic} ${T.odmena.replace('{kolik}', String(kolik))}.`, p0 = this.s.h.poloha;
    if (o && Math.hypot(o.f.kde.x - p0.x, o.f.kde.z - p0.z) < 12) { this.natoc(o.f.kde); this.rekni(o, text, [{ text: T.ahoj, udelej: () => this.zavri() }, { text: T.povidej, udelej: () => this.rekni(o, d.povidky[o.rec++ % d.povidky.length], this.nabidka(o)) }]); } else this.s.ui.hlaska(text, 6);
  }
  private stalo(g: Gesto, koho: Chodec | string | null) { if (g === 'placak' && koho) { this.pamet.placaky++; this.uloz(); } const p = this.prosba; if (p) { p.udalost(g, koho); } }

  // --- aplikace Lidi v mobilu ---
  private seznam() {
    const el = (co: string, text: string, trida = '') => { const e = document.createElement(co); e.textContent = text; e.className = trida; return e; }, { ui, mise } = this.s, zna = LIDE.filter((d) => this.pamet.potkal[d.id]).length;
    $('lide-souhrn').textContent = [T.poznano.replace('{kolik}', String(zna)).replace('{celkem}', String(LIDE.length)), T.placaky.replace('{kolik}', String(this.pamet.placaky)), T.pokecy.replace('{kolik}', String(this.pamet.pokecy))].join(' · ');
    $('lide-seznam').replaceChildren(...LIDE.map((d) => {
      const e = el('div', '', 'mise clovek'), znam = !!this.pamet.potkal[d.id], ma = !!this.pamet.prosby[d.id], bezi = this.prosba?.kdo === d, tl = el('button', bezi ? T.zrus : T.doved) as HTMLButtonElement, tvar = el('i', '', 'hlava'); tvar.style.background = znam ? (d.obleceni as { vrch: string }).vrch : '#b9ae95';
      const h = el('h3', znam ? d.jmeno : T.neznamy); h.prepend(tvar); e.append(h, el('p', d.kde), el('p', ma ? T.prosbaHotova + (this.pamet.nej[d.id] ? ` · ${T.nej.replace('{kolik}', this.pamet.nej[d.id].toFixed(1).replace('.', ','))}` : '') : znam ? T.prosbaCeka : T.seznamHned, 'mala'), tl);
      tl.disabled = !!mise.bezi; tl.onclick = () => { ui.zavriMobil(); if (bezi) { this.zrusProsbu(true); return; } this.zrusProsbu(false); const m = this.misto(d); mise.nastavCil({ x: m.x, z: m.z, jmeno: znam ? d.jmeno : d.kde, dosah: 6 }); }; return e;
    }));
  }

  // Každý snímek. Volá se po misích, aby zadavatel mise měl u tlačítka přednost.
  obnov(dt: number, oko: THREE.PerspectiveCamera, hraje: boolean) {
    const { h, jizda, mise, ui, chodci } = this.s, k = h.poloha, vuz = jizda.aktivni?.v ?? null, mluvi = mise.rozhovor.otevreny; this.cas += dt; this.pobliz = null; let nej = vuz ? 5 : 3.4, n = 0; const m = new THREE.Matrix4(), barvicka = new THREE.Color(); stinyLidi(k);
    for (const o of this.osoby) {
      // Přesun na jiné místo podle hodin, ale jen když to hráč nevidí a nikdo tam zrovna nejde s prosbou.
      const ma = this.misto(o.d); if ((ma.x !== o.f.doma.x || ma.z !== o.f.doma.z) && !this.prosba && !mluvi && [ma, o.f.doma].every((q) => Math.hypot(q.x - k.x, q.z - k.z) > 90)) o.f.presun(ma);
      o.f.obnov(dt, k, vuz); const d = Math.hypot(o.f.kde.x - k.x, o.f.kde.z - k.z); o.f.mava = d < 20 && d > 6 && !this.pamet.potkal[o.d.id] && !mluvi;
      if (d < nej && h.rychlost < 4 && Math.abs(o.f.kde.y - k.y) < 2.5) { nej = d; this.pobliz = o; }
      if (hraje && !mluvi && d < 70 && !mise.bezi && !this.prosba && !mise.zadava(o.d.id)) { const s = Math.min(2.2, Math.max(1, d / 16)), y = o.f.kde.y + 2.32 + Math.sin(this.cas * 2.4 + n) * 0.06; m.makeRotationY(Math.atan2(oko.position.x - o.f.kde.x, oko.position.z - o.f.kde.z)).scale(new THREE.Vector3(s, s, s)).setPosition(o.f.kde.x, y + (s - 1) * 0.25, o.f.kde.z); this.bubliny.setMatrixAt(n, m); this.bubliny.setColorAt(n++, barvicka.set(this.pamet.prosby[o.d.id] ? '#ffffff' : '#ffc928')); }
    }
    this.bubliny.count = n; this.bubliny.visible = n > 0; this.bubliny.instanceMatrix.needsUpdate = true; if (this.bubliny.instanceColor) this.bubliny.instanceColor.needsUpdate = true;
    if (mluvi && this.mluviS) { this.mluviS.stoji = 0.6; chodci.obnov(dt, k.x, k.z, vuz); } else this.mluviS = null;      // svět kolem se při pokecu hýbe dál
    this.chodec = this.pobliz || this.s.naHrbitove(k.x, k.z) ? null : chodci.kolem(k.x, k.z, vuz ? 4 : 2.7).find((c) => Math.abs(c.y - k.y) < 2) ?? null; if (h.rychlost > 4) this.chodec = null;
    if (!mise.uZadavatele && !mise.bezi) { const kdo = this.pobliz ?? this.chodec; $('mluv').hidden = !kdo; if (kdo) { const t = this.pobliz ? T.mluv : T.pokec; if ($('mluv').textContent !== t) $('mluv').textContent = t; } }
    this.gesta.obnov(dt, hraje && !ui.otevreno && !vuz && !h.plave);
    const p = this.prosba; if (p && !ui.otevreno && hraje) { p.krok(dt); if (p.hotova) { if (!this.s.postava.gesto) this.splneno(p); } else if (p.propadla) { this.zrusProsbu(false); ui.hlaska(T.cas, 4); } }
  }
}

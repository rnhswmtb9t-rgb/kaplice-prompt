// Hráčovo kolo a auto: nasedání, vystupování, parkování a světlomety.
import * as THREE from 'three';
import { stinPodvozku } from './auta';
import type { Fyzika } from './fyzika';
import type { Hrac } from './hrac';
import { naHrbitove } from './hrbitov';
import type { Mapa } from './mapa';
import { spolecne } from './svetlo';
import { modelKola, modelMotorky } from './stroje';
import { modelAuta, type Model } from './tvary';
import { Vozidlo, type Povely, type Typ } from './vozidlo';
import { sklad } from './sklad';

const START: Record<Typ, [number, number, number]> = { kolo: [1.5, 20.2, -1.4], auto: [-13, 22.2, -1.4], motorka: [858.6, -429.5, -1.2] };      // na náměstí podél ulice, motorka v Kotlině u tribuny
const ULOZENI = 'kaplice-vozy', DOSAH = { kolo: 2.4, motorka: 2.6, auto: 3.4 }, MODELY = { kolo: modelKola, auto: modelAuta, motorka: modelMotorky };
export interface Vuz { typ: Typ; v: Vozidlo; model: Model; rid: number; per?: Peruje }
interface Peruje { v: number; y: number; vy: number; x: number; z: number; h: number; vh: number }      // jak se karoserie houpe na pérách

export class Jizda {
  readonly vozy: Vuz[]; aktivni: Vuz | null = null; vystupuje = false; nejdelsiSkok = 0; private odskok: THREE.Vector3 | null = null; private odraz = new THREE.Vector3();

  readonly stin = new THREE.Mesh(...stinPodvozku());
  constructor(private mapa: Mapa, private fyzika: Fyzika, private h: Hrac, scena: THREE.Scene) {
    this.vozy = (['kolo', 'auto', 'motorka'] as const).map((typ) => ({ typ, v: new Vozidlo(typ, mapa, fyzika), model: MODELY[typ](), rid: 0 }));
    for (const v of this.vozy) scena.add(v.model.skupina); this.stin.renderOrder = 2; this.vozy.find((v) => v.typ === 'auto')!.model.skupina.add(this.stin);
    let u: Record<string, number[]> = {}; try { u = JSON.parse(sklad.getItem(ULOZENI) ?? '{}') ?? {}; } catch { /* poškozené uložení */ }
    for (const v of this.vozy) {
      const m = u[v.typ];
      if (Array.isArray(m) && m.length === 4 && m.every(Number.isFinite) && mapa.zaOkrajem(m[0], m[1]).kolik === 0 && !naHrbitove(m[0], m[1])) { fyzika.nactiOkoli(m[0], m[1], true); v.v.presun(m[0], m[1], m[2], m[3]); }
      else this.pristav(v, ...START[v.typ]);
      this.prekazka(v); this.kresli(v, 1, 0);
    }
    fyzika.nactiOkoli(h.poloha.x, h.poloha.z, true);
  }
  uloz() { try { sklad.setItem(ULOZENI, JSON.stringify(Object.fromEntries(this.vozy.map(({ typ, v }) => [typ, [v.poloha.x, v.poloha.z, v.uhel, v.poloha.y].map((n) => +n.toFixed(2))])))); } catch { /* soukromý režim */ } }

  // Auto stojící na místě je pro chodce pevná překážka, kolo ne (o to by se jen zakopávalo).
  private prekazka(v: Vuz) { if (v.typ === 'auto') this.fyzika.zaparkuj('auto', v === this.aktivni ? undefined : { ...v.v.poloha, x: v.v.poloha.x, y: v.v.poloha.y, z: v.v.poloha.z, uhel: v.v.uhel, sirka: 1.7, vyska: 1.4, delka: 4 }); }

  // Směr nejbližší silnice, aby vozidlo stálo podél ní a ne napříč.
  private podelUlice(x: number, z: number) {
    const u = this.mapa.ulice, S = this.mapa.strany, nej = (x: number, z: number, od: number, jmeno = -1) => {
      let k = -1, d = Infinity; for (let i = 0; i < S.length; i++) { if (!S[i] || (jmeno >= 0 && u[i * 3 + 2] !== jmeno)) continue; const q = Math.hypot(u[i * 3] / 10 - x, -u[i * 3 + 1] / 10 - z); if (q >= od && q < d) { d = q; k = i; } } return k;
    };
    const a = nej(x, z, 0), ax = u[a * 3] / 10, az = -u[a * 3 + 1] / 10, b = nej(ax, az, 3, u[a * 3 + 2]); if (b < 0) return 0;
    return Math.atan2(ax - u[b * 3] / 10, az + u[b * 3 + 1] / 10);
  }
  pristav(v: Vuz, x: number, z: number, uhel = this.podelUlice(x, z)) { this.fyzika.nactiOkoli(x, z, true); v.v.presun(x, z, uhel); this.prekazka(v); }

  // Přivolá vozidlo na volné místo na ulici poblíž hráče.
  privolej(typ: Typ) {
    const v = this.vozy.find((q) => q.typ === typ)!; if (v === this.aktivni) return;
    if (typ === 'auto') this.fyzika.zaparkuj('auto');
    const b = this.mistoNaUlici(typ); this.pristav(v, b.x, b.z); this.kresli(v, 1, 0); this.uloz();
  }
  // Volné místo na ulici poblíž hráče, nikdy ne na hřbitově.
  private mistoNaUlici(typ: Typ) {
    const { x, z } = this.h.poloha, u = this.mapa.ulice, body: { x: number; z: number; d: number }[] = [];
    for (let i = 0; i < u.length; i += 3) { const bx = u[i] / 10, bz = -u[i + 1] / 10, d = Math.hypot(bx - x, bz - z); if (d < 130 && !naHrbitove(bx, bz) && (typ !== 'auto' || this.mapa.strany[i / 3])) body.push({ x: bx, z: bz, d: Math.abs(d - 5) }); }
    body.sort((a, b) => a.d - b.d);
    return body.find((q) => Math.hypot(q.x - x, q.z - z) > 2.6 && this.mistoProVuz(q.x, q.z)) ?? body[0] ?? this.mapa.ulicePobliz(x, z);
  }
  private mistoProVuz(x: number, z: number) { const u = this.podelUlice(x, z), s = Math.sin(u), c = Math.cos(u); return [-1.7, 0, 1.7].every((k) => [-0.6, 0.6].every((b) => { const px = x + s * k + c * b, pz = z + c * k - s * b; return !this.mapa.jeVoda(px, pz) && this.fyzika.jeVolno(px, this.mapa.vyska(px, pz) + 0.1, pz); })); }

  // Vozidlo, do kterého se teď dá nasednout.
  pobliz(): Vuz | null {
    let nej: Vuz | null = null, nejD = Infinity; if (this.aktivni) return null;
    for (const v of this.vozy) { const p = v.v.poloha, h = this.h.poloha, d = Math.hypot(p.x - h.x, p.z - h.z) / DOSAH[v.typ]; if (d < 1 && Math.abs(p.y - h.y) < 2.2 && d < nejD) { nejD = d; nej = v; } }
    return nej;
  }
  nasedni(v: Vuz) { this.aktivni = v; this.vystupuje = false; this.odskok = null; v.v.v = v.v.bok = 0; this.prekazka(v); this.h.nasleduj(v.v); }

  // Hráč stoupne na volné místo vedle vozidla.
  vystup() {
    const a = this.aktivni; if (!a) return; const { poloha: p, uhel } = a.v, s = Math.sin(uhel), c = Math.cos(uhel); a.v.v = a.v.bok = 0; this.aktivni = null; this.vystupuje = false;
    const vedle = a.typ === 'auto' ? 1.55 : 0.8, mista = [[-vedle, 0.2], [vedle, 0.2], [-vedle, 1.4], [vedle, 1.4], [0, a.v.p.d + a.v.p.r + 0.7], [0, -a.v.p.d - a.v.p.r - 0.7]].map(([b, k]) => ({ x: p.x + c * b + s * k, z: p.z - s * b + c * k }));
    this.prekazka(a);
    const dobre = mista.find((m) => { const dx = m.x - p.x, dz = m.z - p.z, d = Math.hypot(dx, dz); return this.fyzika.volno({ x: p.x, y: p.y + 1.55, z: p.z }, { x: dx / d, y: 0, z: dz / d }, d + 0.3) > d + 0.25 && this.fyzika.jeVolno(m.x, p.y + 0.1, m.z); });
    if (dobre) this.h.postav(dobre.x, p.y + 0.15, dobre.z); else { this.h.postav(p.x, p.y, p.z); this.h.naUlici(); }
    this.h.natoceni = uhel; this.uloz();
  }
  zaseknuti() { const a = this.aktivni; if (!a) return; this.h.naUlici(); if (naHrbitove(this.h.poloha.x, this.h.poloha.z)) { const b = this.mistoNaUlici(a.typ); this.h.presun(b.x, b.z); } const { x, z } = this.h.poloha; a.v.presun(x, z, this.podelUlice(x, z)); this.h.nasleduj(a.v); }

  krok(dt: number, o: Povely) {
    const a = this.aktivni!; if (this.vystupuje) o = { plyn: Math.abs(a.v.v) > 0.6 ? -Math.sign(a.v.v) : 0, zatacka: o.zatacka, smyk: false, skok: false };
    a.v.krok(dt, o); this.h.nasleduj(a.v);
    if (a.v.naZemi) this.odraz.copy(a.v.poloha);      // délka skoku se měří od místa, kde kola naposledy stála na zemi
    if (a.v.letel > 0.12 && !this.odskok) this.odskok = this.odraz.clone();
    if (a.v.naZemi && this.odskok) { this.nejdelsiSkok = Math.hypot(a.v.poloha.x - this.odskok.x, a.v.poloha.z - this.odskok.z); this.odskok = null; }
    if (this.vystupuje && Math.abs(a.v.v) < 0.8 && a.v.naZemi) this.vystup();
  }
  private kresli(v: Vuz, cast: number, dt: number, zatacka = 0) {
    v.v.dopocti(cast, dt); const m = v.model; m.skupina.position.copy(v.v.kde); m.skupina.rotation.copy(v.v.otoceni);
    v.rid += (zatacka - v.rid) * Math.min(1, dt * 10); const uhel = this.rejd(v); for (const r of m.riditka) r.rotation.y = uhel; for (const k of m.kola) k.rotation.x = -v.v.draha / (v.typ === 'motorka' ? 0.355 : v.typ === 'auto' ? 0.32 : 0.34); if (m.kliky) m.kliky.rotation.x = -v.v.draha * 1.7; if (v.typ === 'auto') this.peruj(v, dt);
    if (v.typ !== 'auto' && v !== this.aktivni) m.skupina.rotation.z = 0.16;      // opřené na stojánku
  }
  // O kolik jsou natočená řídítka: v rychlosti jen málo, jinak by to vypadalo divoce.
  rejd(v: Vuz) { return -v.rid * (v.typ === 'auto' ? 0.55 : 0.6 - 0.45 * Math.min(1, Math.abs(v.v.v) / 9)); }
  // Karoserie se při rozjezdu zvedne, při brzdění předkloní, v zatáčce nakloní a po skoku zhoupne. Kola zůstávají na zemi.
  private peruj(v: Vuz, dt: number) {
    const p = v.per ??= { v: 0, y: v.v.kde.y, vy: 0, x: 0, z: 0, h: 0, vh: 0 }, t = v.model.telo, omez = (n: number, k: number) => Math.max(-k, Math.min(k, n)); if (!dt) return;
    const zr = omez((v.v.v - p.v) / dt, 25), vy = omez((v.v.kde.y - p.y) / dt, 12), k = Math.min(1, dt * 7); p.x += (omez(zr * 0.0042, 0.055) - p.x) * k; p.z += (omez(-v.v.toci * v.v.v * 0.0036, 0.075) - p.z) * k;
    if (v === this.aktivni) p.vh += omez(p.vy - vy, 6) * 0.12; const d = Math.min(dt, 0.033); p.vh += (-190 * p.h - 13 * p.vh) * d; p.h = omez(p.h + p.vh * d, 0.075); p.v = v.v.v; p.y = v.v.kde.y; p.vy = vy; t.rotation.set(p.x, 0, p.z); t.position.y = p.h;
  }
  obnov(dt: number, cast: number, zatacka: number) {
    for (const v of this.vozy) { if (v === this.aktivni) this.kresli(v, cast, dt, zatacka); if (v.typ === 'auto') this.stin.visible = v.v.naZemi; v.model.skupina.visible = Math.hypot(v.v.poloha.x - this.h.poloha.x, v.v.poloha.z - this.h.poloha.z) < 160; if (v !== this.aktivni && dt) this.kresli(v, 1, dt); }
    const a = this.aktivni, R = spolecne.uReflektor.value; R.w = a ? (a.typ === 'auto' ? 1 : 0.55) : 0;
    if (a) { const { x, y, z } = a.v.kde; R.set(x, y + 0.6, z, R.w); spolecne.uReflSmer.value.set(-Math.sin(a.v.otoceni.y), -Math.cos(a.v.otoceni.y)); }
    return a?.v.kde ?? null;
  }
}

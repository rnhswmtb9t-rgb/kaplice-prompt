// Lázně uvnitř: bazén, vířivka, sauna, ledová káď, masáž a pramen. Za každou proceduru je razítko na lázeňskou kartu. Texty, nápoje a hosté jsou v data/lazne.json.
import * as THREE from 'three';
import data from '../data/lazne.json';
import type { Fyzika } from './fyzika';
import { Para } from './lazne';
import { koule, valec, type Polozka } from './napoje';
import { Podnik, type Sedatko } from './podnik';
import { PATRO, Pokoj, type Nekdo } from './pokoj';
import { barva, kvadr, slep, tyc } from './tvary';
import type { SvetUvnitr } from './vnitrky';
import { fanfara, srk, sum, zblunk } from './zvuky';
import { sklad } from './sklad';

const T = data.texty, vyber = <X>(a: X[]) => a[Math.floor(Math.random() * a.length)], ULOZENI = 'kaplice-lazne';
const TYRKYS = '#2f8f8a', KREM = '#f6eedb', DREVO = '#b98a55', TMAVE = '#7d5534', KOV = '#8b9498', KAMEN = '#cfc7b6', SEDA = '#6d7376';
type Procedura = keyof typeof data.razitka;
// Kde co je [x, z]: bazén má i půlku šířky a hloubky
const BAZEN = { x: 5, z: 2.1, a: 5.2, b: 2.9, voda: 0.86 }, VIRIVKA = { x: 8.6, z: -4.5, r: 1.75 }, SAUNA = { x: -9.1, z: -5.1 }, KAD = { x: -4.9, z: -5.3 }, STUL = { x: -1.3, z: -5 }, PRAMEN = { x: 3.4, z: -6.1 };

const lehatko = () => slep(kvadr(0.7, 0.08, 1.4, 0, 0.36, 0.1, DREVO), kvadr(0.62, 0.07, 1.3, 0, 0.42, 0.1, KREM), kvadr(0.7, 0.08, 0.8, 0, 0, 0, DREVO).rotateX(-0.8).translate(0, 0.62, 1.02), kvadr(0.62, 0.07, 0.72, 0, 0, 0, KREM).rotateX(-0.8).translate(0, 0.68, 1.0), ...[[-0.3, -0.5], [0.3, -0.5], [-0.3, 0.7], [0.3, 0.7]].map(([x, z]) => kvadr(0.06, 0.34, 0.06, x, 0.17, z, TMAVE)));
const palma = (v: number) => slep(valec(0.34, 0.26, 0.5, 0, KAMEN, 9), valec(0.06, 0.09, v, 0.45, TMAVE, 6), ...Array.from({ length: 9 }, (_, i) => barva(new THREE.ConeGeometry(0.16, 1.25, 4).scale(1, 1, 0.2).translate(0, 0.62, 0).rotateX(1.05 + (i % 3) * 0.28).rotateY(i * 0.7).translate(0, v + 0.42, 0), i % 2 ? '#4f8a4a' : '#69a85a')));
const zed = (w: number, d: number) => slep(kvadr(w, 0.9, d, 0, 0.45, 0, TYRKYS), kvadr(w + 0.1, 0.07, d + 0.14, 0, 0.93, 0, KREM), kvadr(w + 0.02, 0.1, d + 0.02, 0, 0.62, 0, '#7cc4bf'));

export class LazneUvnitr extends Podnik {
  readonly pokoj: Pokoj; razitka = new Set<string>(); teplota = 45; prohraty = 0; masiruje = 0; private kde: 'lehatko' | 'virivka' | 'sauna' = 'lehatko'; private bubliny = 0; private plaval = 0; private poradi = 0; private lidi: Record<'recepce' | 'maser', Nekdo>; private vody: THREE.Mesh[] = []; private pary: Para[]; private hlas = 0; private horkaPara = 0;
  constructor(s: SvetUvnitr, fyzika: Fyzika) {
    super(s, T, data.nabidka as Polozka[]); this.lista = TYRKYS;
    try { for (const r of JSON.parse(sklad.getItem(ULOZENI) ?? '[]')) if (r in data.razitka) this.razitka.add(r); } catch { /* soukromý režim */ }
    const p = this.pokoj = new Pokoj(data.dvere, 24, 14, -7.4, { podlaha: '#e6ddca', spara: '#c9bda3', stena: '#f4efe2', pas: '#8fcfc9', pozadi: '#1b2d2e' }, { vyska: 3.6, odstup: 11, okraj: 2.2, svetla: ['#fff1dc', 1.35, '#eefcff', '#b7c9bd', 2.1] });
    const voda = (g: THREE.BufferGeometry, x: number, y: number, z: number) => { const m = new THREE.Mesh(g.rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#43bccb', transparent: true, opacity: 0.68 })); m.position.set(x, y, z); p.skupina.add(m); this.vody.push(m); };
    // Bazén: zvýšená vana, po schůdcích se jde přes okraj dovnitř i ven
    const { x, z, a, b } = BAZEN; for (const q of [-1, 1]) { p.dej(zed(a * 2 + 0.36, 0.36), x, z + q * b, 0, [a * 2 + 0.4, 0.94, 0.4]); p.dej(zed(0.36, b * 2), x + q * a, z, 0, [0.4, 0.94, b * 2]); }
    for (const q of [-1, 1]) p.dej(slep(kvadr(0.6, 0.47, 1.8, 0, 0.235, 0, KAMEN), kvadr(0.62, 0.04, 1.82, 0, 0.47, 0, KREM), ...(q < 0 ? [-0.95, 0.95].map((o) => tyc([-0.2, 0.3, o], [0.45, 1.6, o], 0.03, KOV)) : [])), x - a + q * 0.48, z, 0, [0.6, 0.48, 1.8]);
    p.dej(slep(kvadr(a * 2, 0.02, b * 2, 0, 0.01, 0, '#9fdfe2'), ...[-1, 0, 1].map((q) => kvadr(a * 2 - 1.6, 0.02, 0.12, 0.5, 0.025, q * 1.4, '#3f8fa0'))), x, z); voda(new THREE.PlaneGeometry(a * 2 - 0.3, b * 2 - 0.3), x, BAZEN.voda, z);
    p.dej(slep(...[0, 1, 2].map((i) => koule(0.16, 0, 0.94, 0, ['#e8a13a', '#e0506e', '#f0d03a'][i]).translate(i * 1.3, 0, (i % 2) * 0.8))), x + 1.2, z - 1.9);
    // Vířivka: kulatá káď, sedí se uvnitř
    const V = VIRIVKA; p.dej(slep(valec(V.r, V.r, 0.86, 0, DREVO, 20), ...[0.2, 0.62].map((y) => barva(new THREE.TorusGeometry(V.r + 0.01, 0.035, 4, 24).rotateX(Math.PI / 2).translate(0, y, 0), KOV)), barva(new THREE.TorusGeometry(V.r - 0.06, 0.13, 6, 24).rotateX(Math.PI / 2).translate(0, 0.86, 0), KREM), kvadr(1.2, 0.4, 0.6, 0, 0.2, V.r + 0.3, KAMEN)), V.x, V.z, 0, [V.r * 1.75, 1.5, V.r * 1.75]);
    voda(new THREE.CircleGeometry(V.r - 0.15, 20), V.x, 0.9, V.z); const dovnitr = (q: Sedatko, co: typeof this.kde) => { this.kde = co; this.sedni(q); };
    p.misto(V.x, V.z + V.r + 0.75, 1, () => (this.sedi ? null : T.virivka), () => { if (s.zvuky()) zblunk(); this.bubliny = 1; dovnitr({ x: V.x + 0.45, z: V.z - 0.75, u: Math.PI, y: 0.14, stul: { x: V.x + 1.25, z: V.z + 0.9, y: 1 }, kam: { x: V.x, y: 0, z: V.z + V.r + 0.95 } }, 'virivka'); this.razitko('virivka'); }, 2);
    // Sauna: dřevěná kabina se skleněnou přední stěnou, lavice ve dvou patrech, kamna s kameny
    const S = SAUNA; p.dej(slep(kvadr(5.2, 0.05, 3.5, 0, 0.03, 0, TMAVE), ...Array.from({ length: 13 }, (_, i) => kvadr(5.4, 0.17, 0.08, 0, 0.1 + i * 0.185, -1.76, i % 2 ? DREVO : '#c79a68')), ...Array.from({ length: 13 }, (_, i) => kvadr(0.1, 0.17, 3.5, 2.66, 0.1 + i * 0.185, 0, i % 2 ? DREVO : '#c79a68')), ...Array.from({ length: 13 }, (_, i) => kvadr(0.1, 0.17, 3.5, -2.72, 0.1 + i * 0.185, 0, i % 2 ? DREVO : '#c79a68')),
      kvadr(4.9, 0.42, 0.7, 0, 0.21, -0.75, '#c79a68'), kvadr(4.9, 0.86, 0.7, 0, 0.43, -1.4, DREVO), kvadr(0.9, 0.75, 0.75, 2.05, 0.38, 0.55, '#3a3d42'), ...Array.from({ length: 12 }, (_, i) => koule(0.13, 1.75 + (i % 4) * 0.2, 0.8 + (i % 3) * 0.05, 0.32 + Math.floor(i / 4) * 0.22, i % 2 ? '#7d7f80' : '#5f6265')), valec(0.15, 0.13, 0.26, 0, '#c79a68', 9).translate(1.2, 0, 0.7), tyc([1.2, 0.3, 0.7], [1.45, 0.62, 0.6], 0.02, TMAVE), kvadr(0.1, 2.4, 0.1, -0.6, 1.2, 1.75, TMAVE), kvadr(0.1, 2.4, 0.1, -1.6, 1.2, 1.75, TMAVE), kvadr(5.4, 0.1, 0.12, 0, 2.42, 1.75, TMAVE)), S.x, S.z);
    const sklo = new THREE.MeshLambertMaterial({ color: '#bfe6ea', transparent: true, opacity: 0.22, depthWrite: false }); for (const [sx, w] of [[1.05, 3.2], [-2.15, 1]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 2.3), sklo); m.position.set(S.x + sx, 1.2, S.z + 1.75); p.skupina.add(m); p.zed(S.x + sx, S.z + 1.75, w, 2.4, 0.12); }
    p.zed(S.x + 2.66, S.z, 0.14, 2.4, 3.6); p.zed(S.x, S.z - 1.05, 5, 0.9, 1.45); p.zed(S.x + 2.05, S.z + 0.55, 0.95, 1, 0.8);
    p.misto(S.x - 0.2, S.z - 0.1, 0.9, () => (this.sedi ? null : T.sauna), () => { this.teplota = 45; this.horkaPara = 0.4; dovnitr({ x: S.x - 0.2, z: S.z - 0.72, u: Math.PI, y: 0.06, kam: { x: S.x - 1, y: 0, z: S.z + 0.15 } }, 'sauna'); }, 2.4);
    // Ledová káď, masážní stůl, pramen
    p.dej(slep(valec(0.95, 0.85, 1.05, 0, DREVO, 16), ...[0.2, 0.8].map((y) => barva(new THREE.TorusGeometry(0.93, 0.03, 4, 18).rotateX(Math.PI / 2).translate(0, y, 0), KOV)), ...[[0.3, 0.2], [-0.35, 0.1], [0.05, -0.4], [-0.1, 0.45]].map(([i, j]) => kvadr(0.24, 0.12, 0.2, i, 1.06, j, '#eefafc')), kvadr(0.7, 0.45, 0.45, 0, 0.22, 1.12, TMAVE)), KAD.x, KAD.z, 0, [1.5, 1.05, 1.6]); voda(new THREE.CircleGeometry(0.84, 16), KAD.x, 1.02, KAD.z); p.misto(KAD.x, KAD.z + 1.6, 0.85, () => (this.sedi ? null : T.kad), () => this.doKade(), 0.8);
    p.dej(slep(kvadr(2, 0.12, 0.8, 0, 0.72, 0, TMAVE), kvadr(1.96, 0.1, 0.76, 0, 0.82, 0, KREM), kvadr(0.3, 0.1, 0.4, -0.95, 0.9, 0, TYRKYS), ...[-0.85, 0.85].map((q) => kvadr(0.1, 0.7, 0.7, q, 0.35, 0, TMAVE))), STUL.x, STUL.z, 0, [2.1, 0.85, 0.85]);
    this.lidi = { recepce: p.clovek(data.recepce, -8.9, 0.2, Math.PI), maser: p.clovek(data.maser, STUL.x + 0.3, STUL.z - 0.95, Math.PI) }; p.misto(STUL.x, STUL.z + 0.95, 0.8, () => (this.sedi || this.masiruje ? null : T.masaz), () => this.masaz(), 1);
    p.dej(slep(...Array.from({ length: 3 }, (_, i) => kvadr(0.8, 1.8, 0.05, (i - 1) * 0.76, 0.92, 0, i % 2 ? '#e9dcc0' : KREM).rotateY((i - 1) * 0.3))), STUL.x - 1.9, STUL.z - 1, Math.PI / 2 - 0.3, [2, 1.8, 0.4]);
    p.dej(slep(kvadr(2, 2.3, 0.4, 0, 1.15, -0.5, KAMEN), ...Array.from({ length: 14 }, (_, i) => kvadr(0.5, 0.26, 0.1, -0.72 + (i % 4) * 0.48, 0.5 + Math.floor(i / 4) * 0.42, -0.28, i % 3 ? '#b9b09c' : '#ded6c4')), valec(0.62, 0.45, 0.4, 0.42, KAMEN, 12), valec(0.2, 0.28, 0.45, 0, KAMEN, 9), valec(0.54, 0.54, 0.02, 0.8, '#7fd0dc', 12), tyc([0, 1.3, -0.35], [0, 1.25, -0.02], 0.04, '#c9a24a'), tyc([0, 1.24, 0], [0, 0.82, 0.02], 0.025, '#bfeaf2')), PRAMEN.x, PRAMEN.z, 0, [1.9, 1.6, 1.1]); p.misto(PRAMEN.x, PRAMEN.z + 1.05, 0.9, () => (this.sedi ? null : T.pramen), () => this.zPramene(), 0.8);
    // Recepce, lehátka, palmy, okna do louky
    p.dej(slep(kvadr(4, 1, 0.7, 0, 0.5, 0, TYRKYS), kvadr(4.2, 0.07, 0.86, 0, 1.03, 0, DREVO), ...Array.from({ length: 8 }, (_, i) => kvadr(0.08, 0.86, 0.03, -1.75 + i * 0.5, 0.48, 0.36, KREM)), kvadr(0.42, 0.3, 0.3, -1.4, 1.22, 0, KREM), koule(0.06, 1.5, 1.12, 0.05, '#e0b13f'), ...[0, 1, 2].map((i) => kvadr(0.5, 0.09, 0.36, 0.5, 1.11 + i * 0.09, -0.04, i % 2 ? '#e9dcc0' : '#ffffff'))), -8.9, 1.3, 0, [4.2, 1.1, 0.8]); p.misto(-8.9, 2.25, 0.85, T.objednat, () => this.nabidka(), 3);
    const LEH: [number, number, number][] = [[-3.3, 0.2, -Math.PI / 2], [-3.3, 1.7, -Math.PI / 2], [-3.3, 3.2, -Math.PI / 2], [11.1, -0.4, 0]]; LEH.forEach(([lx, lz, u], i) => { p.dej(lehatko(), lx, lz, u, [0.7, 0.5, 1.9]); if (i === 2) { const n = p.clovek({ ...data.hoste[2], dal: 1 }, lx, lz, u); n.f.sedi = true; } else p.misto(i === 3 ? lx - 0.9 : lx + 0.4, i === 3 ? lz : lz - 0.7, 0.85, () => (this.sedi ? null : T.sednout), () => dovnitr({ x: lx, z: lz, u, y: 0.08, kam: i === 3 ? { x: 10.2, y: 0, z: -1.5 } : { x: lx - 1.7, y: 0, z: lz } }, 'lehatko')); });
    for (const [px, pz, v] of [[-11.3, 6.2, 1.9], [-1.2, 6.2, 1.7], [11.3, 6.2, 2], [6, -6.4, 1.6], [-5.9, -2.6, 1.3]]) p.dej(palma(v), px, pz, px, [0.6, 1.8, 0.6]);
    p.dej(slep(...[0, 1, 2, 3].map((i) => slep(kvadr(0.06, 2.2, 2.5, 0, 1.75, -4.4 + i * 2.95, SEDA), kvadr(0.07, 2.04, 2.34, 0.005, 1.75, -4.4 + i * 2.95, '#cfeaf0'), kvadr(0.08, 0.7, 2.34, 0.006, 1.08, -4.4 + i * 2.95, '#8fbf72'), koule(0.42, 0.02, 1.75, -4.9 + i * 2.95, '#5f9d55').scale(1, 1, 1), kvadr(0.09, 2.04, 0.06, 0.01, 1.75, -4.4 + i * 2.95, SEDA)))), 11.93, 0, Math.PI);
    p.napis('LÁZNĚ POD BLANČÁKEM', -2.2, 3.05, -6.94, 5.6, 0.6, TYRKYS, '#ffffff'); p.napis('SAUNA', S.x + 2, 2.66, S.z + 1.8, 1.1, 0.29, TMAVE, '#ffe2a8'); p.napis('PRAMEN\nč. 1 a jediný', PRAMEN.x, 2.72, -6.9, 1.7, 0.56, KREM, TMAVE); p.napis('NESPĚCHAT', V.x, 2.6, -6.94, 2.4, 0.5, KREM, TYRKYS); p.napis('ŠATNY\n(kam schovat stres)', -11.94, 2.1, 1.2, 1.8, 0.6, KREM, TYRKYS, Math.PI / 2);
    const n0 = p.clovek({ ...data.hoste[0], dal: 1 }, V.x - 0.75, V.z - 0.55, Math.PI + 0.5), n1 = p.clovek({ ...data.hoste[1], dal: 1 }, S.x - 1.75, S.z - 0.72, Math.PI); n0.f.sedi = n1.f.sedi = true; for (const [n, y] of [[n0, 0.14], [n1, 0.06]] as const) Object.defineProperty(n.f.kde, 'y', { get: () => PATRO + y, set: () => {} });
    this.pary = [new Para(14, (i) => [x - a + 0.8 + (i * 0.618 % 1) * (a * 2 - 1.6), 0.95, z - b + 0.5 + (i * 0.37 % 1) * (b * 2 - 1)], 1.2, 0.34, 0.1), new Para(9, (i) => [V.x + Math.sin(i * 2.4) * 1, 1, V.z + Math.cos(i * 2.4) * 1], 1, 0.3, 0.16), new Para(12, (i) => [S.x + 2 - (i % 4) * 1, 0.8, S.z + 0.5 - (i % 3) * 0.6], 1.5, 0.5, 0.2), new Para(16, (i) => [V.x + Math.sin(i * 2.4) * (0.3 + (i % 5) * 0.24), 0.86, V.z + Math.cos(i * 2.4) * (0.3 + (i % 5) * 0.24)], 0.14, 0.12, 0.85)];
    for (const q of this.pary) p.skupina.add(q.sit); p.hotovo(fyzika);
  }

  // --- lázeňská karta ---
  private razitko(co: Procedura) {
    if (this.razitka.has(co)) return; this.razitka.add(co); const { ui, prusvih, zvuky, vibruj } = this.s, celkem = Object.keys(data.razitka).length; try { sklad.setItem(ULOZENI, JSON.stringify([...this.razitka])); } catch { /* soukromý režim */ }
    if (this.razitka.size === celkem) { prusvih.vydelej(data.odmena); ui.hlaska(T.karta.replace('{mince}', String(data.odmena)), 6); if (zvuky()) fanfara(); vibruj(60); } else ui.hlaska(T.razitko.replace('{kolik}', String(this.razitka.size)).replace('{celkem}', String(celkem)).replace('{co}', data.razitka[co]), 3.5);
  }
  // --- procedury ---
  private doKade() {
    const { h, ui, zvuky, vibruj } = this.s; if (zvuky()) zblunk(); vibruj(50); if (this.prohraty <= 0) { ui.hlaska(T.nejdriv, 4); return; }
    this.prohraty = 0; h.bonus = 44; ui.bublina(T.ledovo.replace('{kolik}', '40'), h.poloha, 5); this.razitko('kad');
  }
  private zPramene() { const { h, ui, zvuky } = this.s; if (zvuky()) srk(); ui.bublina(data.pramenHlasky[this.poradi++ % data.pramenHlasky.length], h.poloha, 3.6); this.razitko('pramen'); }
  private masaz() { const { prusvih, ui } = this.s; if (prusvih.mince < 6) { ui.hlaska(T.masazChudy, 4); return; } prusvih.vydelej(-6); this.masiruje = 6.5; this.hlas = 0; }
  private polij() {
    this.teplota += 14 + Math.random() * 5; this.horkaPara = 1.8; const { ui, h, zvuky } = this.s; if (zvuky()) sum(0.5, 900);
    if (this.teplota > 110) { ui.hlaska(T.horko, 4); this.vstan(); return; } ui.bublina(data.saunaHlasky[this.poradi++ % data.saunaHlasky.length], h.poloha, 2.6);
    if (this.teplota > 85) { if (this.prohraty <= 0) ui.hlaska(T.prohrato, 5); this.prohraty = 60; this.razitko('sauna'); }
  }
  // Co nabízí tlačítka při sezení: pití má přednost, jinak bubliny nebo naběračka
  akce() {
    const a = super.akce(); if (!a) return null; if (this.ma || this.kde === 'lehatko') return a; const vedlejsi = { text: T.vylezt, udelej: () => this.vstan() };
    return this.kde === 'sauna' ? { hlavni: { text: `${T.polit} (${T.teplota.replace('{kolik}', String(Math.round(this.teplota)))})`, udelej: () => this.polij() }, vedlejsi } : { hlavni: { text: T.bublat, udelej: () => { this.bubliny = 3; const { ui, h, zvuky } = this.s; if (zvuky()) zblunk(); ui.bublina(data.virivkaHlasky[this.poradi++ % data.virivkaHlasky.length], h.poloha, 3); } }, vedlejsi };
  }
  // V bazénu se plave. Ptá se na to vnitrky.ts, aby postavu položily na hladinu.
  get plave() { const q = this.pokoj.uvnitr(this.s.h.poloha); return !this.sedi && this.s.h.poloha.y < PATRO + 0.4 && Math.abs(q.x - BAZEN.x) < BAZEN.a - 0.1 && Math.abs(q.z - BAZEN.z) < BAZEN.b - 0.1; }
  get zaneprazdnen() { return this.otevreno || this.masiruje > 0; }
  vstup() { this.s.bublina(this.lidi.recepce, vyber(data.recepce.hlasky), 5); }
  ven() { this.masiruje = 0; super.ven(); }
  obnov(dt: number) {
    super.obnov(dt); const t = this.t, { h, postava, ui } = this.s; this.prohraty = Math.max(0, this.prohraty - dt); this.bubliny = Math.max(this.kde === 'virivka' && this.sedi ? 1 : 0.45, this.bubliny - dt * 0.6); this.horkaPara = Math.max(0.35, this.horkaPara - dt * 0.5);
    this.vody.forEach((m, i) => { m.position.y += Math.sin(t * (i === 1 ? 7 : 1.4) + i) * 0.0008; }); this.pary[0].obnov(t); this.pary[1].obnov(t); this.pary[2].obnov(t * 1.6, this.horkaPara); this.pary[3].obnov(t * 9, this.bubliny);
    if (this.kde === 'sauna' && this.sedi) this.teplota = Math.max(45, this.teplota - dt * 1.2);
    if (this.plave && h.rychlost > 0.4 && (this.plaval += dt) > 2.5) this.razitko('bazen');
    if (this.masiruje > 0) {      // hráč leží na břiše na stole, masér pracuje
      this.masiruje -= dt; const { stred } = this.pokoj, k = Math.sin(t * 5); postava.telo.position.set(stred.x + STUL.x + 0.85, PATRO + 0.98, stred.z + STUL.z); postava.telo.rotation.set(-Math.PI / 2, Math.PI / 2, 0, 'YXZ'); postava.stin.visible = false; postava.telo.position.y += k * 0.012;
      if (Math.floor((6.5 - this.masiruje) / 2.1) >= this.hlas && this.hlas < data.masazHlasky.length) this.s.bublina(this.lidi.maser, data.masazHlasky[this.hlas++], 2); if (this.masiruje <= 0) { h.bonus = Math.max(h.bonus, 24); this.razitko('masaz'); ui.bublina(vyber(data.virivkaHlasky), h.poloha, 2); }
    }
  }
}

// Kavárna KAPUČÍNO: objednat si u pultu, posadit se a vychutnat kávu. Nabídka a drby jsou v data/kavarna.json.
import * as THREE from 'three';
import data from '../data/kavarna.json';
import type { Fyzika } from './fyzika';
import { PATRO, Pokoj, type Nekdo, type Tvar } from './pokoj';
import { barva, dil, kvadr, slep, tyc } from './tvary';
import type { SvetUvnitr, Vnitrek } from './vnitrky';
import { cink, krup, srk } from './zvuky';

type Polozka = (typeof data.nabidka)[number] & { rychlost?: number; pena?: boolean };
const T = data.texty, NABIDKA = data.nabidka as Polozka[], $ = (id: string) => document.getElementById(id)!, vyber = <X>(a: X[]) => a[Math.floor(Math.random() * a.length)];
const valec = (r0: number, r1: number, v: number, y: number, hex: string, n = 10) => barva(new THREE.CylinderGeometry(r0, r1, v, n).translate(0, y + v / 2, 0), hex), koule = (r: number, x: number, y: number, z: number, hex: string) => barva(new THREE.IcosahedronGeometry(r, 1).translate(x, y, z), hex);
const DREVO = '#8a5a38', SVETLE = '#c79a68', BILA = '#fbf7ee', MODRA = '#8fb0c4';

// Nádobí s obsahem. plno = kolik v něm ještě zbývá (0 až 1).
export function tvarNapoje(n: Polozka, plno = 1): Tvar {
  if (n.druh === 'talir') { const b: Tvar[] = [valec(0.16, 0.12, 0.02, 0, BILA, 12)]; if (plno > 0) b.push(barva(new THREE.CylinderGeometry(0.11, 0.115, 0.1, 10, 1, false, 0, Math.PI * 2 * plno).translate(0, 0.075, 0), n.barva), barva(new THREE.CylinderGeometry(0.095, 0.105, 0.035, 10, 1, false, 0, Math.PI * 2 * plno).translate(0, 0.075, 0), '#fff6e4')); return slep(...b); }
  if (n.druh === 'sklenice') return slep(valec(0.062, 0.05, 0.02, 0, '#dcecef'), valec(0.055, 0.047, 0.02 + 0.17 * plno, 0.02, n.barva), ...[0, 1, 2, 3].map((i) => kvadr(0.012, 0.22, 0.012, Math.cos(i * 1.57) * 0.055, 0.11, Math.sin(i * 1.57) * 0.055, '#dcecef')), tyc([0, 0.03, 0], [0.05, 0.3, 0], 0.009, '#c8402f'));
  const r = n.druh === 'hrnicek' ? 0.05 : 0.075, v = n.druh === 'hrnicek' ? 0.075 : 0.11; const b: Tvar[] = [valec(r * 1.9, r * 1.4, 0.015, 0, BILA, 12), barva(new THREE.CylinderGeometry(r, r * 0.8, v, 10, 1, true).translate(0, 0.015 + v / 2, 0), MODRA), valec(r * 0.82, r * 0.8, 0.01, 0.015, MODRA), barva(new THREE.TorusGeometry(v * 0.3, 0.011, 4, 8).translate(r + v * 0.2, 0.015 + v / 2, 0), MODRA)];
  if (plno > 0) { b.push(valec(r * 0.95, r * 0.85, 0.01, 0.015 + v * (0.15 + 0.72 * plno), n.barva)); if (n.pena) b.push(barva(new THREE.IcosahedronGeometry(r * 0.72, 1).scale(1, 0.35, 1).translate(0, 0.03 + v * (0.15 + 0.76 * plno), 0), '#fff3df')); } return slep(...b);
}
const stolek = () => slep(valec(0.46, 0.46, 0.05, 0.7, SVETLE, 14), valec(0.04, 0.05, 0.68, 0.02, '#3b3f42', 7), valec(0.24, 0.27, 0.03, 0, '#3b3f42'), valec(0.035, 0.03, 0.11, 0.75, BILA, 7).translate(0.24, 0, -0.2), koule(0.045, 0.24, 0.94, -0.2, '#d8607c'), tyc([0.24, 0.8, -0.2], [0.24, 0.92, -0.2], 0.008, '#4f8f45'));
const zidle = (hex: string) => slep(kvadr(0.42, 0.05, 0.42, 0, 0.46, 0, hex), kvadr(0.42, 0.44, 0.05, 0, 0.74, 0.2, DREVO), ...[[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]].map(([x, z]) => kvadr(0.045, 0.46, 0.045, x, 0.23, z, DREVO)));
const pohovka = () => slep(kvadr(2.1, 0.36, 0.85, 0, 0.26, 0, '#3f6f72'), kvadr(2.1, 0.6, 0.24, 0, 0.7, 0.36, '#38656a'), ...[-1, 1].map((s) => kvadr(0.22, 0.6, 0.85, s * 1.05, 0.38, 0, '#38656a')), ...[-0.5, 0.5].map((x) => kvadr(0.92, 0.12, 0.64, x, 0.48, -0.08, '#4b8286')), kvadr(0.4, 0.34, 0.14, -0.72, 0.72, 0.14, '#e0b13f').rotateY(0.1), kvadr(0.38, 0.32, 0.14, 0.7, 0.72, 0.14, '#c9604a'));
const kytka = () => slep(valec(0.2, 0.15, 0.32, 0, '#c9704a'), ...Array.from({ length: 9 }, (_, i) => barva(new THREE.ConeGeometry(0.09, 0.75, 4).translate(0, 0.38, 0).rotateX(0.28 + (i % 3) * 0.17).rotateY(i * 0.7).translate(0, 0.3, 0), i % 2 ? '#4f8a4a' : '#5f9d55')));
const knihovna = () => slep(kvadr(2.2, 2, 0.05, 0, 1, -0.16, DREVO), ...[0.05, 0.55, 1.05, 1.55, 2].map((y) => kvadr(2.2, 0.05, 0.36, 0, y, 0, DREVO)), ...[-1.1, 1.1].map((x) => kvadr(0.05, 2.02, 0.36, x, 1, 0, DREVO)), ...Array.from({ length: 58 }, (_, i) => { const r = i % 4, k = Math.floor(i / 4), v = 0.26 + ((i * 7) % 5) * 0.035; return kvadr(0.09, v, 0.22, -0.95 + k * 0.135, 0.08 + r * 0.5 + v / 2, 0.02, ['#a8342c', '#2f6f9f', '#e0b13f', '#4f8a4a', '#f1e6cf', '#6b3fa0', '#c9704a'][(i * 5) % 7]); }));
const lampa = () => slep(valec(0.17, 0.19, 0.04, 0, '#3b3f42'), valec(0.02, 0.02, 1.5, 0.03, '#3b3f42', 6), barva(new THREE.CylinderGeometry(0.14, 0.26, 0.3, 10, 1, true).translate(0, 1.62, 0), '#ffe2a0'), valec(0.14, 0.14, 0.01, 1.77, '#ffeec4'));
const kavovar = () => slep(kvadr(0.8, 0.46, 0.46, 0, 0.23, 0, '#b9bec2'), kvadr(0.84, 0.08, 0.5, 0, 0.5, 0, '#a8231f'), kvadr(0.7, 0.03, 0.3, 0, 0.05, 0.2, '#3b3f42'), ...[-0.2, 0.2].flatMap((x) => [valec(0.05, 0.04, 0.07, 0.24, '#26272d', 7).translate(x, 0, 0.25), tyc([x, 0.29, 0.27], [x, 0.27, 0.42], 0.016, DREVO), valec(0.035, 0.03, 0.06, 0.065, BILA, 7).translate(x, 0, 0.25)]), ...[-0.28, -0.14, 0, 0.14, 0.28].map((x) => valec(0.045, 0.04, 0.07, 0.54, x ? BILA : MODRA, 7).translate(x, 0, 0)));
const kocour = () => slep(koule(0.17, 0, 0.12, 0, '#d98238'), koule(0.15, 0.17, 0.11, 0.02, '#d98238'), koule(0.1, -0.16, 0.16, 0.06, '#e39148'), ...[-0.2, -0.11].map((x) => barva(new THREE.ConeGeometry(0.035, 0.07, 4).translate(x, 0.27, 0.06), '#b9662a')), tyc([0.28, 0.08, 0.1], [0.05, 0.06, 0.2], 0.035, '#b9662a'));

interface Sedatko { x: number; z: number; u: number; stul: { x: number; z: number; y: number } }
export class Kavarna implements Vnitrek {
  readonly pokoj: Pokoj; sedi: Sedatko | null = null; ma: { n: Polozka; dousku: number } | null = null; private napoj = new THREE.Group(); private para: THREE.Mesh[] = []; private obsluha: Nekdo; private hoste: Nekdo[] = []; private otevreno = false; private zvedni = 0; private drb = { cas: 7, ktery: 0, veta: 0 }; private t = 0;
  constructor(private s: SvetUvnitr, fyzika: Fyzika) {
    const p = this.pokoj = new Pokoj(data.dvere, 10, 8.4, 3, { podlaha: '#b98a5a', spara: '#7a5636', stena: '#f2e2c4', pas: '#7d9aa8', pozadi: '#33261f' }, 0.5);
    // Pult se zákusky, kávovar a police s hrnky
    p.dej(slep(kvadr(4.4, 0.95, 0.7, 0, 0.48, 0, DREVO), kvadr(4.5, 0.06, 0.8, 0, 0.98, 0, SVETLE), ...[-1.8, -0.9, 0, 0.9, 1.8].map((x) => kvadr(0.75, 0.7, 0.02, x, 0.47, 0.36, '#6d4429')), kvadr(1.3, 0.03, 0.46, 1.25, 1.24, 0, '#dcecef'), kvadr(1.3, 0.24, 0.02, 1.25, 1.12, -0.22, '#dcecef'), ...[0.62, 1.88].map((x) => kvadr(0.02, 0.24, 0.46, x, 1.12, 0, '#dcecef')), ...[0.85, 1.25, 1.65].map((x, i) => tvarNapoje(NABIDKA[i % 2 ? 4 : 5]).translate(x, 1.02, 0))), -2.3, -2.4, 0, [4.5, 1.2, 0.8]);
    p.dej(slep(kvadr(4.2, 0.9, 0.5, 0, 0.45, 0, DREVO), kvadr(4.3, 0.05, 0.54, 0, 0.92, 0, SVETLE), kavovar().translate(-1.1, 0.95, 0), ...[1.75, 2.2].flatMap((y, r) => [kvadr(3, 0.05, 0.28, 0.5, y, -0.1, SVETLE), ...Array.from({ length: 9 }, (_, i) => valec(0.06, 0.05, 0.11, y + 0.03, [MODRA, BILA, '#c9604a'][(i + r) % 3], 8).translate(-0.8 + i * 0.32, 0, -0.1))])), -2.3, -3.9, 0, [4.3, 1.4, 0.6]);
    p.dej(kytka(), -4.5, 3.6, 0, [0.4, 1, 0.4]); p.dej(kytka(), 0.3, -3.8, 1, [0.4, 1, 0.4]); p.dej(knihovna(), 4.8, -1.2, -Math.PI / 2, [2.2, 2, 0.4]); p.dej(lampa(), 4.4, -3.7, 0, [0.4, 1.7, 0.4]);
    p.dej(slep(valec(1.25, 1.25, 0.02, 0, '#a8443a', 18), valec(1.05, 1.05, 0.024, 0, '#e8d2a4', 18), valec(0.85, 0.85, 0.028, 0, '#a8443a', 18)), 2.7, -2.4); p.dej(pohovka(), 2.7, -3.7, Math.PI, [2.3, 1, 0.9]); p.dej(slep(valec(0.5, 0.5, 0.05, 0.4, SVETLE, 14), ...[0, 1, 2].map((i) => valec(0.03, 0.03, 0.4, 0, DREVO, 6).translate(Math.cos(i * 2.1) * 0.3, 0, Math.sin(i * 2.1) * 0.3))), 2.7, -2.2, 0, [0.8, 0.45, 0.8]);
    p.dej(kocour().translate(0, 0.52, 0), 3.3, -3.6, 0.3);
    // Okna do Masné, obrázky a nápis
    p.dej(slep(...[-1.1, 1.7].map((z) => slep(kvadr(0.04, 1.5, 1.9, 0, 1.75, z, BILA), kvadr(0.05, 1.32, 0.8, 0.005, 1.75, z - 0.44, '#bfe0ea'), kvadr(0.05, 1.32, 0.8, 0.005, 1.75, z + 0.44, '#bfe0ea'), kvadr(0.24, 0.05, 2, 0.1, 0.97, z, BILA), ...[-0.6, 0, 0.6].map((d) => slep(kvadr(0.14, 0.14, 0.3, 0.12, 1.07, z + d, '#c9704a'), koule(0.12, 0.12, 1.22, z + d, d ? '#d8607c' : '#f0c545')))))), -4.98, 0);
    p.napis('KAPUČÍNO', 2.7, 2.35, -4.16, 2.2, 0.55, '#5a3420', '#f6e7c4'); p.napis('NEJDŘÍV KÁVA,\nPAK SVĚT', 4.96, 2.35, 1.6, 1.7, 0.8, '#26302c', '#f6e7c4', -Math.PI / 2); p.napis('KÁVA  KAKAO  KLID', -2.3, 2.72, -4.16, 2.8, 0.34, '#26302c', '#f0d58a');
    // Stolky se židlemi. u = kam se sedící dívá.
    const stul = (x: number, z: number, sedadla: [number, string, Nekdo?][]) => { p.dej(stolek(), x, z, 0, [0.7, 0.75, 0.7]); for (const [u, hex] of sedadla) { const zx = x + Math.sin(u) * 0.86, zz = z + Math.cos(u) * 0.86; p.dej(zidle(hex), zx, zz, u, [0.4, 0.5, 0.4]); this.sedatko({ x: zx, z: zz, u, stul: { x: x + Math.sin(u) * 0.2, z: z + Math.cos(u) * 0.2, y: 0.75 } }); } };
    stul(-3.1, 1.9, [[-Math.PI / 2, '#c9604a'], [Math.PI / 2, '#c9604a']]); stul(0.2, 0.4, [[-Math.PI / 2, '#e0b13f'], [Math.PI / 2, '#e0b13f']]); stul(2.9, 1.2, [[-Math.PI / 2, '#4b8286'], [Math.PI / 2, '#4b8286']]);
    this.sedatko({ x: 2.3, z: -3.5, u: Math.PI, stul: { x: 2.4, z: -2.45, y: 0.45 } });
    this.obsluha = p.clovek(data.obsluha, -2.2, -3.15, Math.PI); p.misto(-2.3, -1.55, 1, T.objednat, () => this.nabidka()); p.mista.at(-1)!.w = 3.6;
    // Hosté sedí: dva drbou u okna, slečna čte
    const host = (i: number, x: number, z: number, u: number) => { const n = p.clovek({ hlasky: [], ...data.hoste[i] }, x, z, u); n.f.sedi = true; this.hoste.push(n); const m = p.mista.findIndex((q) => Math.hypot(q.x - x, q.z - z) < 0.3); if (m >= 0) p.mista.splice(m, 1); };
    host(0, -3.96, 1.9, -Math.PI / 2); host(1, -2.24, 1.9, Math.PI / 2); host(2, 3.76, 1.2, Math.PI / 2); this.hoste[2].dal = 1;
    p.dej(slep(tvarNapoje(NABIDKA[0], 0.5).translate(-0.22, 0.75, 0.05), tvarNapoje(NABIDKA[5], 0.5).translate(0.2, 0.75, 0.12)), -3.1, 1.9); p.dej(slep(barva(new THREE.BoxGeometry(0.26, 0.02, 0.2).rotateZ(0.25).translate(-0.12, 0.8, 0), '#f6f1e2'), barva(new THREE.BoxGeometry(0.26, 0.02, 0.2).rotateZ(-0.25).translate(0.12, 0.8, 0), '#f6f1e2'), kvadr(0.5, 0.01, 0.22, 0, 0.757, 0, '#a8342c')).rotateY(Math.PI / 2), 3.25, 1.2);
    p.hotovo(fyzika); const latka = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, depthWrite: false }); for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.03, 0), latka); this.para.push(m); this.napoj.add(m); }
  }
  private sedatko(q: Sedatko) { this.pokoj.misto(q.x, q.z, 0.95, () => (this.sedi ? null : T.sednout), () => this.sedni(q)); }

  // --- objednávka ---
  private nabidka() {
    if (this.ma) { this.s.ui.hlaska(T.mam, 3); return; } this.otevreno = true; $('regal').hidden = false; $('regal-mince').textContent = String(this.s.prusvih.mince); $('regal-jmeno').textContent = T.nabidka; $('regal').style.setProperty('--regal', '#7a4a30'); $('regal-stav').textContent = '';
    $('regal-zbozi').replaceChildren(...NABIDKA.map((n) => { const d = document.createElement('div'), o = document.createElement('img'), j = document.createElement('b'), c = document.createElement('small'), b = document.createElement('button'); d.className = 'zbozi'; d.dataset.id = n.id; o.src = this.s.obrazekTvaru(`kava-${n.id}`, () => tvarNapoje(n)); o.alt = ''; j.textContent = n.jmeno; c.textContent = T.cena.replace('{kolik}', String(n.cena)); b.textContent = T.dat; b.setAttribute('aria-label', `${T.dat}: ${n.jmeno}`); b.onclick = () => this.kup(n); d.append(o, j, c, b); return d; }));
  }
  private kup(n: Polozka) {
    const { prusvih, ui, zvuky } = this.s; if (prusvih.mince < n.cena) { ui.hlaska(T.chudy, 4); return; }
    prusvih.vydelej(-n.cena); if (zvuky()) cink(); this.zavri(); this.ma = { n, dousku: n.dousek.length }; this.kresliNapoj(); ui.hlaska(T.nesu, 4);
  }
  zavri() { this.otevreno = false; $('regal').hidden = true; }
  get zaneprazdnen() { return this.otevreno; }
  private kresliNapoj() {
    for (const m of [...this.napoj.children]) if (!this.para.includes(m as THREE.Mesh)) { (m as THREE.Mesh).geometry.dispose(); m.removeFromParent(); } const { postava } = this.s, m = this.ma; if (!m) { this.napoj.removeFromParent(); if (postava.naradi === 'salek') postava.naradi = null; return; }
    this.napoj.add(dil(tvarNapoje(m.n, m.dousku / m.n.dousek.length))); if (this.sedi) { const { stul } = this.sedi, { stred } = this.pokoj; this.pokoj.scena.add(this.napoj); this.napoj.position.set(stred.x + stul.x, PATRO + stul.y, stred.z + stul.z); postava.naradi = null; } else { postava.drzak.add(this.napoj); this.napoj.position.set(-0.12, 0.02, -0.1); postava.naradi = 'salek'; }
  }

  // --- sezení ---
  private sedni(q: Sedatko) {
    const { h } = this.s, { stred } = this.pokoj; this.sedi = q; h.natoceni = q.u; h.poloha.set(stred.x + q.x, PATRO, stred.z + q.z); h.rychlost = 0; if (this.ma) this.kresliNapoj(); else this.s.ui.hlaska(T.bezKavy, 4);
  }
  vstan() { const q = this.sedi; if (!q) return; const { stred } = this.pokoj, b = [[0, 0.75], [1.1, 0.4], [-1.1, 0.4], [1.1, -0.3], [-1.1, -0.3], [0, -1.7], [0, 1.2]].map(([a, v]) => ({ x: stred.x + q.x + Math.cos(q.u) * a + Math.sin(q.u) * v, z: stred.z + q.z - Math.sin(q.u) * a + Math.cos(q.u) * v })).find((m) => this.s.volno(m.x, m.z)); this.sedi = null; this.s.h.postav(b?.x ?? stred.x, PATRO + 0.05, b?.z ?? stred.z + 2.6); if (this.ma) this.kresliNapoj(); }
  private upij() {
    const m = this.ma; if (!m || this.zvedni > 0) return; const i = m.n.dousek.length - m.dousku, pije = m.n.druh !== 'talir'; this.zvedni = 1.1; m.dousku--; if (this.s.zvuky()) (pije ? srk : krup)(); this.kresliNapoj(); const { ui, h } = this.s;
    if (m.dousku) { ui.bublina(m.n.dousek[i], h.poloha, 3.2); return; } ui.bublina(m.n.konec, h.poloha, 4.5); if (m.n.rychlost) h.bonus = m.n.rychlost + 4; ui.hlaska(m.n.rychlost ? T.rychlost.replace('{kolik}', String(m.n.rychlost)) : T.odpocinek, 4); this.ma = null; this.kresliNapoj();
  }
  // Hrnek jede s rukou k puse a zpátky.
  private kPuse(k: number) {
    if (!this.sedi || this.napoj.parent !== this.pokoj.scena) return; const { stul, x, z, u } = this.sedi, { stred } = this.pokoj; this.napoj.position.set(stred.x + stul.x + (x - Math.sin(u) * 0.3 - stul.x) * k, PATRO + stul.y + (1.22 - stul.y) * k, stred.z + stul.z + (z - Math.cos(u) * 0.3 - stul.z) * k);
  }
  // Co nabízí tlačítka, když se sedí
  akce() { if (!this.sedi) return null; const m = this.ma; return { hlavni: m ? { text: m.n.druh === 'talir' ? T.kousnout : T.upit, udelej: () => this.upij() } : null, vedlejsi: { text: T.vstat, udelej: () => this.vstan() } }; }

  vstup() { const h = this.s.hodina(); this.drb = { cas: 7, ktery: Math.floor(Math.random() * data.drby.length), veta: 0 }; this.s.bublina(this.obsluha, h < 7 || h >= 20 ? data.noc : vyber(data.obsluha.hlasky), 4.5); }
  smiVen() { return true; }
  ven() { this.zavri(); if (this.ma) this.s.ui.hlaska(T.nedopito, 4); this.sedi = null; this.ma = null; this.kresliNapoj(); }
  obnov(dt: number) {
    this.t += dt; this.zvedni = Math.max(0, this.zvedni - dt); const kour = !!this.ma && ['hrnek', 'hrnicek'].includes(this.ma.n.druh);
    this.para.forEach((m, i) => { m.visible = kour; const f = (this.t * 0.45 + i / 4) % 1; m.position.set(Math.sin(this.t * 1.7 + i * 2) * 0.025, 0.14 + f * 0.26, Math.cos(this.t * 1.3 + i) * 0.02); m.scale.setScalar(0.6 + f * 1.1 - Math.max(0, f - 0.7) * 5); });
    if (this.sedi) { const k = this.zvedni > 0 ? Math.sin((1.1 - this.zvedni) / 1.1 * Math.PI) : 0; this.s.postava.sedni(dt, this.s.h.poloha, this.s.h.natoceni, k); this.kPuse(k); }
    // Drby od vedlejšího stolu: věty se střídají
    if ((this.drb.cas -= dt) < 0 && !this.otevreno) { const d = data.drby[this.drb.ktery % data.drby.length]; if (this.drb.veta >= d.length) { this.drb = { cas: 9, ktery: this.drb.ktery + 1, veta: 0 }; } else { this.s.ui.bublina(d[this.drb.veta], this.hoste[this.drb.veta % 2].f.kde, 3); this.drb.veta++; this.drb.cas = 3.3; } }
  }
}

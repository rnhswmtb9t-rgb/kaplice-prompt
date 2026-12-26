// Kavárna KAPUČÍNO: objednat si u pultu, posadit se a vychutnat kávu. Nabídka a drby jsou v data/kavarna.json.
import * as THREE from 'three';
import data from '../data/kavarna.json';
import type { Fyzika } from './fyzika';
import { BILA, koule, MODRA, tvarNapoje, valec, type Polozka } from './napoje';
import { Podnik } from './podnik';
import { Pokoj, type Nekdo } from './pokoj';
import { barva, kvadr, slep, tyc } from './tvary';
import type { SvetUvnitr } from './vnitrky';

const T = data.texty, NABIDKA = data.nabidka as Polozka[], vyber = <X>(a: X[]) => a[Math.floor(Math.random() * a.length)];
const DREVO = '#8a5a38', SVETLE = '#c79a68';

const stolek = () => slep(valec(0.46, 0.46, 0.05, 0.7, SVETLE, 14), valec(0.04, 0.05, 0.68, 0.02, '#3b3f42', 7), valec(0.24, 0.27, 0.03, 0, '#3b3f42'), valec(0.035, 0.03, 0.11, 0.75, BILA, 7).translate(0.24, 0, -0.2), koule(0.045, 0.24, 0.94, -0.2, '#d8607c'), tyc([0.24, 0.8, -0.2], [0.24, 0.92, -0.2], 0.008, '#4f8f45'));
const zidle = (hex: string) => slep(kvadr(0.42, 0.05, 0.42, 0, 0.46, 0, hex), kvadr(0.42, 0.44, 0.05, 0, 0.74, 0.2, DREVO), ...[[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]].map(([x, z]) => kvadr(0.045, 0.46, 0.045, x, 0.23, z, DREVO)));
const pohovka = () => slep(kvadr(2.1, 0.36, 0.85, 0, 0.26, 0, '#3f6f72'), kvadr(2.1, 0.6, 0.24, 0, 0.7, 0.36, '#38656a'), ...[-1, 1].map((s) => kvadr(0.22, 0.6, 0.85, s * 1.05, 0.38, 0, '#38656a')), ...[-0.5, 0.5].map((x) => kvadr(0.92, 0.12, 0.64, x, 0.48, -0.08, '#4b8286')), kvadr(0.4, 0.34, 0.14, -0.72, 0.72, 0.14, '#e0b13f').rotateY(0.1), kvadr(0.38, 0.32, 0.14, 0.7, 0.72, 0.14, '#c9604a'));
const kytka = () => slep(valec(0.2, 0.15, 0.32, 0, '#c9704a'), ...Array.from({ length: 9 }, (_, i) => barva(new THREE.ConeGeometry(0.09, 0.75, 4).translate(0, 0.38, 0).rotateX(0.28 + (i % 3) * 0.17).rotateY(i * 0.7).translate(0, 0.3, 0), i % 2 ? '#4f8a4a' : '#5f9d55')));
const knihovna = () => slep(kvadr(2.2, 2, 0.05, 0, 1, -0.16, DREVO), ...[0.05, 0.55, 1.05, 1.55, 2].map((y) => kvadr(2.2, 0.05, 0.36, 0, y, 0, DREVO)), ...[-1.1, 1.1].map((x) => kvadr(0.05, 2.02, 0.36, x, 1, 0, DREVO)), ...Array.from({ length: 58 }, (_, i) => { const r = i % 4, k = Math.floor(i / 4), v = 0.26 + ((i * 7) % 5) * 0.035; return kvadr(0.09, v, 0.22, -0.95 + k * 0.135, 0.08 + r * 0.5 + v / 2, 0.02, ['#a8342c', '#2f6f9f', '#e0b13f', '#4f8a4a', '#f1e6cf', '#6b3fa0', '#c9704a'][(i * 5) % 7]); }));
const lampa = () => slep(valec(0.17, 0.19, 0.04, 0, '#3b3f42'), valec(0.02, 0.02, 1.5, 0.03, '#3b3f42', 6), barva(new THREE.CylinderGeometry(0.14, 0.26, 0.3, 10, 1, true).translate(0, 1.62, 0), '#ffe2a0'), valec(0.14, 0.14, 0.01, 1.77, '#ffeec4'));
const kavovar = () => slep(kvadr(0.8, 0.46, 0.46, 0, 0.23, 0, '#b9bec2'), kvadr(0.84, 0.08, 0.5, 0, 0.5, 0, '#a8231f'), kvadr(0.7, 0.03, 0.3, 0, 0.05, 0.2, '#3b3f42'), ...[-0.2, 0.2].flatMap((x) => [valec(0.05, 0.04, 0.07, 0.24, '#26272d', 7).translate(x, 0, 0.25), tyc([x, 0.29, 0.27], [x, 0.27, 0.42], 0.016, DREVO), valec(0.035, 0.03, 0.06, 0.065, BILA, 7).translate(x, 0, 0.25)]), ...[-0.28, -0.14, 0, 0.14, 0.28].map((x) => valec(0.045, 0.04, 0.07, 0.54, x ? BILA : MODRA, 7).translate(x, 0, 0)));
const kocour = () => slep(koule(0.17, 0, 0.12, 0, '#d98238'), koule(0.15, 0.17, 0.11, 0.02, '#d98238'), koule(0.1, -0.16, 0.16, 0.06, '#e39148'), ...[-0.2, -0.11].map((x) => barva(new THREE.ConeGeometry(0.035, 0.07, 4).translate(x, 0.27, 0.06), '#b9662a')), tyc([0.28, 0.08, 0.1], [0.05, 0.06, 0.2], 0.035, '#b9662a'));

export class Kavarna extends Podnik {
  readonly pokoj: Pokoj; private obsluha: Nekdo; private hoste: Nekdo[] = []; private drb = { cas: 7, ktery: 0, veta: 0 };
  constructor(s: SvetUvnitr, fyzika: Fyzika) {
    super(s, T, NABIDKA);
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
    p.hotovo(fyzika);
  }

  vstup() { const h = this.s.hodina(); this.drb = { cas: 7, ktery: Math.floor(Math.random() * data.drby.length), veta: 0 }; this.s.bublina(this.obsluha, h < 7 || h >= 20 ? data.noc : vyber(data.obsluha.hlasky), 4.5); }
  obnov(dt: number) {
    super.obnov(dt);
    // Drby od vedlejšího stolu: věty se střídají
    if ((this.drb.cas -= dt) < 0 && !this.otevreno) { const d = data.drby[this.drb.ktery % data.drby.length]; if (this.drb.veta >= d.length) { this.drb = { cas: 9, ktery: this.drb.ktery + 1, veta: 0 }; } else { this.s.ui.bublina(d[this.drb.veta], this.hoste[this.drb.veta % 2].f.kde, 3); this.drb.veta++; this.drb.cas = 3.3; } }
  }
}

// Bistro U DVOU M uvnitř: pult, stolky, dva majitelé a dveře do kina. Nabídka a hosté jsou v data/bistro.json.
import * as THREE from 'three';
import data from '../data/bistro.json';
import type { Fyzika } from './fyzika';
import { BILA, tvarNapoje, valec, type Polozka } from './napoje';
import { Podnik } from './podnik';
import { Pokoj, type Nekdo } from './pokoj';
import { LIDE } from './lide';
import { barva, kvadr, slep, tyc } from './tvary';
import type { SvetUvnitr } from './vnitrky';

const T = data.texty, NABIDKA = data.nabidka as Polozka[], ZELENA = '#2f7d6b', TMAVA = '#22584b', KREM = '#f6eedb', SVETLE = '#c99a66', KOV = '#3a3d42', RUDA = '#8f2638', vyber = <X>(a: X[]) => a[Math.floor(Math.random() * a.length)];
const stolek = () => slep(valec(0.46, 0.46, 0.05, 0.7, SVETLE, 14), valec(0.04, 0.05, 0.68, 0.02, KOV, 7), valec(0.24, 0.27, 0.03, 0, KOV), kvadr(0.1, 0.12, 0.05, 0.22, 0.81, -0.2, KREM), valec(0.03, 0.03, 0.1, 0.75, '#c8402f', 6).translate(0.1, 0, -0.26));
const zidle = () => slep(kvadr(0.42, 0.05, 0.42, 0, 0.46, 0, ZELENA), kvadr(0.42, 0.42, 0.05, 0, 0.74, 0.2, ZELENA), ...[[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]].map(([x, z]) => kvadr(0.045, 0.46, 0.045, x, 0.23, z, KOV)));
const toustovac = () => slep(kvadr(0.42, 0.26, 0.24, 0, 0.13, 0, '#c8402f'), kvadr(0.34, 0.02, 0.05, 0, 0.265, -0.05, '#26272d'), kvadr(0.34, 0.02, 0.05, 0, 0.265, 0.05, '#26272d'), kvadr(0.24, 0.12, 0.03, 0, 0.3, 0.05, '#d99a4e'));
const kytka = () => slep(valec(0.22, 0.16, 0.36, 0, '#c9704a'), ...Array.from({ length: 10 }, (_, i) => barva(new THREE.ConeGeometry(0.09, 0.85, 4).translate(0, 0.42, 0).rotateX(0.25 + (i % 3) * 0.18).rotateY(i * 0.7).translate(0, 0.32, 0), i % 2 ? '#4f8a4a' : '#5f9d55')));

export class BistroUvnitr extends Podnik {
  readonly pokoj: Pokoj; private majitele: Record<'matej' | 'michal', Nekdo>; private hada = 9;
  constructor(s: SvetUvnitr, fyzika: Fyzika) {
    super(s, T, NABIDKA); this.lista = ZELENA; const p = this.pokoj = new Pokoj(data.dvere, 12, 9, 2.6, { podlaha: '#d9c39c', spara: '#a98f68', stena: KREM, pas: ZELENA, pozadi: '#1c2a27' }, { odstup: 8.8 });
    // Pult s vitrínou, toustovač, pípa a hrnec polévky
    p.dej(slep(kvadr(5.4, 0.96, 0.7, 0, 0.48, 0, TMAVA), kvadr(5.5, 0.06, 0.82, 0, 0.99, 0, SVETLE), ...Array.from({ length: 11 }, (_, i) => kvadr(0.44, 0.74, 0.03, -2.4 + i * 0.48, 0.48, 0.36, i % 2 ? KREM : ZELENA)), toustovac().translate(1.3, 1.02, -0.1), kvadr(0.5, 0.1, 0.2, -2.2, 1.4, -0.05, KOV), ...[-2.35, -2.05].map((x) => slep(valec(0.03, 0.03, 0.4, 1.02, '#d9b45a', 7).translate(x, 0, -0.05), kvadr(0.05, 0.16, 0.05, x, 1.54, -0.05, x < -2.2 ? '#e9a92f' : '#5a9ac0'))), valec(0.22, 0.2, 0.26, 1.02, '#b9bec2', 12).translate(-1.35, 0, -0.08), valec(0.19, 0.19, 0.01, 1.27, '#e08a2e', 12).translate(-1.35, 0, -0.08), tyc([-1.35, 1.2, -0.08], [-1.12, 1.52, -0.15], 0.018, KOV), tvarNapoje(NABIDKA[7]).translate(-0.5, 1.02, 0), tvarNapoje(NABIDKA[8]).translate(0, 1.02, 0), tvarNapoje(NABIDKA[9]).translate(0.5, 1.02, 0)), -2.9, -2.3, 0, [5.5, 1.2, 0.8]);
    p.dej(slep(kvadr(5.2, 0.9, 0.46, 0, 0.45, 0, TMAVA), kvadr(5.3, 0.05, 0.5, 0, 0.92, 0, SVETLE), kvadr(0.7, 0.5, 0.4, 1.9, 1.2, 0, '#b9bec2'), kvadr(0.74, 0.08, 0.44, 1.9, 1.47, 0, '#c8402f'), ...[1.6, 2.05].flatMap((y, r) => [kvadr(3.6, 0.05, 0.26, -0.7, y, -0.08, SVETLE), ...Array.from({ length: 12 }, (_, i) => (i + r) % 3 ? valec(0.05, 0.055, 0.24, y + 0.03, ['#7a9a4a', '#c8503a', '#e0b13f', '#5a8fb0'][(i * 3 + r) % 4], 7).translate(-2.35 + i * 0.3, 0, -0.08) : valec(0.06, 0.05, 0.11, y + 0.03, BILA, 8).translate(-2.35 + i * 0.3, 0, -0.08))])), -2.9, -4.2, 0, [5.3, 1.4, 0.6]);
    p.napis('U DVOU M', -3.6, 2.72, -4.44, 2.6, 0.5, TMAVA, '#f6eedb'); p.napis('POLÉVKA\nTORTILLA\nTOAST × 2', -0.55, 2.3, -4.44, 1.2, 1, '#26302c', '#f0d58a');
    // Dveře do kina: rudé dvoukřídlé, nad nimi svítící nápis
    const kx = 4.2; p.dej(slep(kvadr(2.3, 2.5, 0.08, 0, 1.25, 0, '#3a2520'), ...[-0.52, 0.52].flatMap((x) => [kvadr(1, 2.3, 0.08, x, 1.16, 0.04, RUDA), barva(new THREE.CylinderGeometry(0.2, 0.2, 0.03, 14).rotateX(Math.PI / 2).translate(x, 1.7, 0.09), '#e8d9a8'), kvadr(0.04, 0.5, 0.06, x - Math.sign(x) * 0.36, 1.05, 0.11, '#d9b45a')]), kvadr(2.6, 0.06, 0.9, 0, 0.01, 0.6, RUDA)), kx, -4.46);
    const zarovky = new THREE.Mesh(slep(...Array.from({ length: 22 }, (_, i) => { const a = i < 9 ? [-1.05 + i * 0.2625, 0.33] : i < 11 ? [1.05, 0.11 - (i - 9) * 0.22] : i < 20 ? [1.05 - (i - 11) * 0.2625, -0.33] : [-1.05, -0.11 + (i - 20) * 0.22]; return barva(new THREE.IcosahedronGeometry(0.045, 0).translate(a[0], a[1], 0), i % 2 ? '#fff0b0' : '#ffc04a'); })), new THREE.MeshBasicMaterial({ vertexColors: true })); zarovky.position.set(kx, 2.8, -4.36); p.skupina.add(zarovky); p.napis('KINO', kx, 2.8, -4.4, 2, 0.56, '#2a1016', '#ffe9a8');
    p.misto(kx, -3.7, 1.05, T.doKina, () => s.prejdi('kino')); p.prichody.kino = { x: kx, z: -3.1, u: Math.PI };
    // Majitelé: Michal obsluhuje za pultem, Matěj vítá u dveří do kina
    const kdo = (id: 'matej' | 'michal', x: number, z: number, u: number) => { const d = LIDE.find((q) => q.id === id)!, n = p.clovek({ jmeno: d.jmeno, hlas: d.hlas, hlasky: data.vitani[id], obleceni: d.obleceni }, x, z, u); p.misto(x, z + (id === 'michal' ? 1.75 : 1), 0.8, T[id], () => { if (id === 'matej') { const h = s.h.poloha, m = p.uvnitr(h); n.f.doma.u = Math.atan2(-(m.x - x), -(m.z - z)); } s.povidej(id, n); }); return n; };
    this.majitele = { michal: kdo('michal', -0.7, -3.2, Math.PI), matej: kdo('matej', 2.2, -2.9, Math.PI) }; p.misto(-3.5, -1.5, 0.85, T.objednat, () => this.nabidka(), 3);
    // Stolky. u = kam se sedící dívá.
    const hoste: [number, number, number][] = [[-4.86, 0.8, -Math.PI / 2], [5.16, 0.9, Math.PI / 2]];
    for (const [x, z] of [[-4, 0.8], [-4, 3.1], [-0.9, 1.7], [4.3, 0.9]]) { p.dej(stolek(), x, z, 0, [0.7, 0.75, 0.7]); for (const u of [-Math.PI / 2, Math.PI / 2]) { const q = { x: x + Math.sin(u) * 0.86, z, u }; p.dej(zidle(), q.x, z, u, [0.4, 0.5, 0.4]); if (!hoste.some((h) => Math.hypot(h[0] - q.x, h[1] - z) < 0.2)) this.sedatko({ ...q, stul: { x: x + Math.sin(u) * 0.2, z: z + 0.05, y: 0.75 } }); } }
    data.hoste.forEach((d, i) => { const [x, z, u] = hoste[i]; p.clovek({ ...d, dal: 1 }, x, z, u).f.sedi = true; }); p.dej(slep(tvarNapoje(NABIDKA[8], 0.5).translate(-4.2, 0.75, 0.85), tvarNapoje(NABIDKA[4], 0.6).translate(4.5, 0.75, 0.95)), 0, 0);
    // Plakáty na film, okna ven a kytky
    data.plakaty.forEach(([text, hex], i) => p.napis(text, 5.96, 1.85, -2.6 + i * 1.25, 0.95, 1.25, hex, '#fff6dc', -Math.PI / 2)); let pl = 0; p.misto(5.3, -1.4, 0.8, T.plakat, () => s.ui.hlaska(data.plakatyText[pl++ % 3], 4.5), 1.6, Math.PI / 2);
    p.dej(slep(...[-1.4, 1.6].map((z) => slep(kvadr(0.04, 1.6, 2.2, 0, 1.85, z, TMAVA), ...[-0.53, 0.53].map((d) => kvadr(0.05, 1.42, 0.96, 0.005, 1.85, z + d, '#bfe0ea')), kvadr(0.22, 0.05, 2.3, 0.1, 1.02, z, BILA)))), -5.98, 0);
    p.dej(kytka(), 5.5, 3.9, 0, [0.45, 1, 0.45]); p.dej(kytka(), 0.9, -4.1, 1, [0.45, 1, 0.45]); p.hotovo(fyzika);
  }
  vstup() { const kdo = Math.random() < 0.5 ? 'matej' : 'michal'; this.s.bublina(this.majitele[kdo], vyber(data.vitani[kdo]), 4.5); this.hada = 11; }
  // Majitelé se občas pošťuchují přes celé bistro.
  obnov(dt: number) { super.obnov(dt); if ((this.hada -= dt) < 0 && !this.otevreno && !this.s.rozhovor.otevreny) { this.hada = 13 + Math.random() * 9; const kdo = Math.random() < 0.5 ? 'matej' : 'michal'; this.s.bublina(this.majitele[kdo], vyber(LIDE.find((q) => q.id === kdo)!.povidky), 5); } }
}

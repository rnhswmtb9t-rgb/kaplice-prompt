// Čerpací stanice KAPKA zevnitř: pult s párky a kafem, lednice a mlsání do batohu, barové židle u okna. Texty jsou v data/benzinka.json.
import * as THREE from 'three';
import data from '../data/benzinka.json';
import type { Fyzika } from './fyzika';
import { BILA, koule, tvarNapoje, valec, type Polozka } from './napoje';
import { Podnik } from './podnik';
import { Pokoj, type Nekdo } from './pokoj';
import { barva, kvadr, slep, tyc } from './tvary';
import type { SvetUvnitr } from './vnitrky';
import { tvarZbozi, ZBOZI } from './zbozi';
import { tuk } from './zvuky';

const T = data.texty, ORANZ = '#e8642c', FIALA = '#5a2a5e', KREM = '#fff3dc', KOV = '#b9bec2', SEDA = '#3a3d42', vyber = <X>(a: X[]) => a[Math.floor(Math.random() * a.length)];
const doBatohu = (id: string): Polozka => ({ id, jmeno: ZBOZI[id].jmeno, cena: ZBOZI[id].cena, druh: '', barva: '', dousek: [], konec: '', zbozi: id });
const rada = (veci: string[], w: number, y: number, z: number, n: number, posun = 0) => Array.from({ length: n }, (_, i) => tvarZbozi(veci[(Math.floor(i / n * veci.length) + posun) % veci.length]).rotateY(((i * 5) % 7 - 3) * 0.08).translate(-w / 2 + (i + 0.5) * w / n, y, z));
const zidle = () => slep(valec(0.2, 0.2, 0.07, 0.72, ORANZ, 12), valec(0.03, 0.03, 0.7, 0.02, KOV, 6), valec(0.2, 0.22, 0.03, 0, SEDA, 12), barva(new THREE.TorusGeometry(0.15, 0.014, 4, 10).rotateX(Math.PI / 2).translate(0, 0.3, 0), KOV));
const kanystr = (hex: string) => slep(kvadr(0.24, 0.3, 0.13, 0, 0.15, 0, hex), kvadr(0.14, 0.12, 0.135, 0, 0.13, 0, KREM), valec(0.025, 0.025, 0.05, 0.3, SEDA, 6).translate(-0.07, 0, 0), kvadr(0.11, 0.03, 0.04, 0.04, 0.33, 0, hex));
const pneu = () => barva(new THREE.TorusGeometry(0.3, 0.12, 6, 14).rotateX(Math.PI / 2), '#23262b');

export class Benzinka extends Podnik {
  readonly pokoj: Pokoj; private obsluha: Nekdo; private parky: THREE.Object3D; private poradi = 0;
  constructor(s: SvetUvnitr, fyzika: Fyzika) {
    super(s, T, data.nabidka as Polozka[]); this.lista = ORANZ; const p = this.pokoj = new Pokoj(data.dvere, 12, 9, 0.2, { podlaha: '#e2e0da', spara: '#bdbab0', stena: '#f7f1e4', pas: ORANZ, pozadi: '#2a1f2e' });
    // Pult: párkovač, kávovar, pokladna
    p.dej(slep(kvadr(4.6, 0.98, 0.8, 0, 0.49, 0, FIALA), kvadr(4.7, 0.06, 0.9, 0, 1.0, 0, KREM), kvadr(4.6, 0.16, 0.02, 0, 0.72, 0.41, ORANZ), kvadr(1, 0.12, 0.5, -1.5, 1.09, 0, KOV), kvadr(1, 0.02, 0.52, -1.5, 1.46, 0, '#dcecef'), ...[-0.5, 0.5].map((x) => kvadr(0.02, 0.36, 0.5, -1.5 + x, 1.28, 0, '#dcecef')), kvadr(0.42, 0.22, 0.36, 0.5, 1.14, 0, SEDA), barva(new THREE.BoxGeometry(0.4, 0.28, 0.03).rotateX(-0.2).translate(0.5, 1.4, -0.05), '#17181c'), ...rada(['zvejkacka', 'cokolada'], 1.1, 1.03, 0.2, 5).map((g) => g.translate(1.6, 0, 0))), 2.7, -2.1, 0, [4.7, 1.3, 0.9]);
    const valecky: THREE.BufferGeometry[] = [0, 1, 2, 3, 4].map((i) => barva(new THREE.CylinderGeometry(0.035, 0.035, 0.8, 7).rotateZ(Math.PI / 2).translate(0, 0, -0.16 + i * 0.08), i % 2 ? '#c9583a' : '#8b9196')); this.parky = new THREE.Mesh(slep(...valecky), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })); this.parky.position.set(1.2, 1.2, -2.1); p.skupina.add(this.parky);
    p.dej(slep(kvadr(4.6, 0.92, 0.5, 0, 0.46, 0, '#d9d4c6'), kvadr(4.7, 0.05, 0.54, 0, 0.94, 0, SEDA), kvadr(0.75, 0.75, 0.45, -1.4, 1.34, 0, SEDA), kvadr(0.6, 0.2, 0.02, -1.4, 1.52, 0.235, '#7fc7a0'), kvadr(0.4, 0.26, 0.02, -1.4, 1.2, 0.235, '#17181c'), tvarNapoje(this.NABIDKA[1]).translate(-1.4, 1.07, 0.26), valec(0.2, 0.2, 0.5, 0.97, '#3f9fd8', 12).translate(-0.4, 0, 0), valec(0.2, 0.2, 0.5, 0.97, '#d8405a', 12).translate(0.05, 0, 0), ...[-0.4, 0.05].map((x) => slep(valec(0.21, 0.21, 0.06, 1.47, KREM, 12).translate(x, 0, 0), kvadr(0.06, 0.05, 0.1, x, 1.02, 0.22, KREM))), ...Array.from({ length: 6 }, (_, i) => valec(0.045, 0.035, 0.12 + (i % 3) * 0.05, 0.97, BILA, 8).translate(0.7 + i * 0.13, 0, -0.05)), kvadr(1.1, 0.05, 0.3, 1.5, 1.75, -0.08, KREM), ...rada(['kulich', 'slunBryle', 'brambury'], 1.1, 1.78, -0.08, 4).map((g) => g.translate(1.5, 0, 0))), 2.7, -4.2, 0, [4.7, 1.4, 0.5]);
    // Tři lednice, regál s mlsáním, kapaliny, pneumatiky a časopisy
    p.dej(slep(...[-1.3, 0, 1.3].map((x, k) => slep(kvadr(1.26, 2.2, 0.7, x, 1.1, -0.05, SEDA), kvadr(1.1, 1.8, 0.02, x, 1.08, 0.31, '#a9cfe0'), ...[0.3, 0.86, 1.42].flatMap((y, r) => [kvadr(1.1, 0.03, 0.22, x, y - 0.02, 0.4, '#f4f7f8'), ...rada(data.lednice, 1, y, 0.4, 5, k + r).map((g) => g.translate(x, 0, 0))]))), kvadr(3.9, 0.28, 0.6, 0, 2.18, 0.05, ORANZ)), -3.6, -4.05, 0, [3.9, 2.3, 0.9]); p.napis('LEDOVÉ POKLADY', -3.6, 2.19, -3.68, 2.8, 0.26, ORANZ, KREM);
    p.dej(slep(kvadr(2.6, 0.14, 0.9, 0, 0.07, 0, FIALA), kvadr(2.6, 1.35, 0.05, 0, 0.7, 0, FIALA), ...[-1, 1].flatMap((q) => [0.3, 0.72, 1.12].flatMap((y, r) => [kvadr(2.5, 0.04, 0.34, 0, y - 0.02, q * 0.2, KREM), ...rada(data.mlsani, 2.4, y, q * 0.2, 7, r + (q > 0 ? 0 : 2))])), kvadr(2.7, 0.08, 0.5, 0, 1.4, 0, ORANZ)), -2.5, -0.9, 0, [2.6, 1.5, 0.9]);
    p.dej(slep(...[0, 1, 2].flatMap((r) => Array.from({ length: 4 - r }, (_, i) => kanystr(['#3f7fb5', '#6fae5a', '#d8405a'][r]).translate(-0.42 + r * 0.14 + i * 0.28, r * 0.35, 0)))), 1.9, 1.2, 0.15, [1.2, 1.1, 0.4]); p.dej(slep(...[0, 1, 2, 3].map((i) => pneu().translate(0, 0.13 + i * 0.24, 0))), 5.3, 0.6, 0, [0.8, 1, 0.8]);
    p.dej(slep(kvadr(1.4, 1.6, 0.06, 0, 0.95, -0.1, SEDA), ...[0.5, 0.95, 1.4].flatMap((y, r) => Array.from({ length: 5 }, (_, i) => barva(new THREE.BoxGeometry(0.22, 0.3, 0.015).rotateX(-0.25).translate(-0.52 + i * 0.26, y, 0.02), ['#c8402f', '#f0c23a', '#3f7fb5', '#6fae5a', '#8a4fa3', '#f4f1e6'][(i * 2 + r * 3) % 6])))), 5.8, 2.6, -Math.PI / 2, [1.4, 1.7, 0.4]);
    // Pult u okna se židlemi a výhled na stojany
    p.dej(slep(kvadr(0.5, 0.06, 4, 0, 1.02, 0, KREM), ...[-1.8, 0, 1.8].map((z) => kvadr(0.06, 1.02, 0.06, 0.1, 0.51, z, KOV)), valec(0.04, 0.04, 0.16, 1.05, '#c8402f', 7).translate(0, 0, 0.3), valec(0.04, 0.04, 0.16, 1.05, '#f0c23a', 7).translate(0, 0, 0.42), kvadr(0.12, 0.1, 0.12, 0, 1.1, 0.6, KOV)), -5.7, 1.5, 0, [0.5, 1.3, 4]);
    p.dej(slep(kvadr(0.05, 1.5, 4.1, 0, 1.95, 0, SEDA), kvadr(0.06, 1.34, 3.9, 0.005, 1.95, 0, '#bfe0ea'), kvadr(0.062, 0.4, 3.9, 0.007, 1.48, 0, '#8b8f92'), kvadr(0.07, 0.16, 2.6, 0.01, 2.42, 0.2, ORANZ), ...[-0.8, 1.2].map((z) => slep(kvadr(0.07, 0.7, 0.05, 0.012, 1.98, z + 0.3, KREM), kvadr(0.075, 0.42, 0.24, 0.015, 1.62, z, FIALA), kvadr(0.08, 0.1, 0.16, 0.017, 1.72, z, '#7fc7a0'))), ...[-1.3, 0, 1.3].map((z) => kvadr(0.09, 1.34, 0.05, 0.02, 1.95, z, SEDA))), -5.98, 1.5);
    for (const z of [0.3, 1.5, 2.7]) { p.dej(zidle(), -4.95, z, 0, [0.35, 0.75, 0.35]); this.sedatko({ x: -4.95, z, u: Math.PI / 2, y: 0.28, stul: { x: -5.55, z, y: 1.05 } }); }
    p.dej(slep(valec(0.28, 0.24, 0.62, 0, SEDA, 10), valec(0.3, 0.3, 0.05, 0.6, ORANZ, 10)), -1.4, 4, 0, [0.5, 0.6, 0.5]); p.dej(slep(kvadr(1, 2.1, 0.06, 0, 1.05, 0, FIALA), kvadr(0.06, 0.06, 0.08, 0.36, 1, 0.05, KOV)), 5.95, -1.2, -Math.PI / 2); p.napis('WC\nKLÍČ U PULTU', 5.94, 2.45, -1.2, 1.1, 0.5, KREM, FIALA, -Math.PI / 2);
    p.napis('KAPKA', 2.7, 2.62, -4.46, 2.4, 0.6, ORANZ, KREM); p.napis('PÁREK · KAFE · KLID', 2.7, 2.1, -4.44, 2.6, 0.3, FIALA, KREM); p.napis('NAFTA NENÍ\nPOLÉVKA', 5.94, 2.4, 0.9, 1.7, 0.7, '#f0c23a', FIALA, -Math.PI / 2); p.dej(slep(koule(0.12, 0, 0, 0, KREM), barva(new THREE.ConeGeometry(0.115, 0.26, 7).translate(0, 0.15, 0), KREM)), 4.3, -4.4); 
    this.obsluha = p.clovek(data.obsluha, 2.9, -3.15, Math.PI); p.clovek({ ...data.hoste[0], dal: 1 }, 4.6, -0.6, 0.5); const rekni = (texty: string[]) => () => s.ui.hlaska(texty[this.poradi++ % texty.length], 4);
    p.misto(2.3, -1.1, 1, T.objednat, () => this.nabidka(), 3.2); p.misto(-3.6, -2.9, 0.95, T.lednice, () => this.nabidka(data.lednice.map(doBatohu), T.ledniceNazev, '#2f6f9f'), 3); p.misto(-2.5, 0.1, 0.9, T.sladke, () => this.nabidka(data.mlsani.map(doBatohu), T.sladkeNazev, FIALA), 2); p.misto(5.1, -1.6, 0.8, T.wc, rekni(data.wc)); p.misto(1.9, 2, 0.8, T.kapaliny, rekni(data.kapaliny)); p.misto(5, 2.6, 0.8, T.noviny, rekni(data.noviny)); p.misto(4.6, 0.6, 0.6, T.vzduch, () => { if (s.zvuky()) tuk(1); s.vibruj(20); });
    p.dej(tyc([0, 0, 0], [0, 0.01, 0], 0.01, KOV), 0, 0); p.hotovo(fyzika);
  }
  vstup() { const h = this.s.hodina(); this.s.bublina(this.obsluha, h < 6 || h >= 21 ? data.noc : vyber(data.obsluha.hlasky), 4.5); }
  obnov(dt: number) { super.obnov(dt); this.parky.position.y = 1.2 + Math.sin(this.t * 5) * 0.004; }
}

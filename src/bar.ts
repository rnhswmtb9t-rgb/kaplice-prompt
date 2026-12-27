// Podzemní bar DŽUNGLE: pult, DJ, svítící parket a stěna z rostlin. Nápoje, skladby a hlášky jsou v data/bar.json.
import * as THREE from 'three';
import data from '../data/bar.json';
import type { Fyzika } from './fyzika';
import { koule, valec, type Polozka } from './napoje';
import { Podnik } from './podnik';
import { Pokoj, type Nekdo } from './pokoj';
import { barva, kvadr, slep, tyc } from './tvary';
import type { SvetUvnitr } from './vnitrky';
import { doba, srk } from './zvuky';

const T = data.texty, TMA = '#1d1a26', KOV = '#4a4d57', DREVO = '#3a2a26', vyber = <X>(a: X[]) => a[Math.floor(Math.random() * a.length)];
const LISTY = ['#2f8f4a', '#3fa85a', '#257a4a', '#5fbf5a', '#1f6a45'], nah = (i: number) => Math.abs(Math.sin(i * 127.1 + 3.7) * 43758.5) % 1;
// Věci, které samy svítí: neonové trubice, displeje a kontrolky.
const svit = (g: THREE.BufferGeometry) => new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true }));
const list = (d: number, sirka: number, hex: string) => barva(new THREE.ConeGeometry(sirka, d, 4).scale(1, 1, 0.22).translate(0, d / 2, 0), hex);
const kytka = (v: number, n = 11) => slep(valec(0.3, 0.22, 0.42, 0, '#4a3f5a', 9), ...Array.from({ length: n }, (_, i) => list(v * (0.7 + nah(i) * 0.4), 0.16, LISTY[i % 5]).rotateX(0.3 + (i % 4) * 0.2).rotateY(i * 2.4).translate(0, 0.36, 0)));
const stolicka = () => slep(valec(0.2, 0.2, 0.08, 0.72, '#8a3f6a', 12), valec(0.03, 0.03, 0.7, 0.02, KOV, 6), valec(0.2, 0.23, 0.03, 0, KOV, 12));
const gauc = () => slep(kvadr(2.2, 0.36, 0.9, 0, 0.24, 0, '#2c6a58'), kvadr(2.2, 0.62, 0.24, 0, 0.68, 0.38, '#255c4c'), ...[-1, 1].map((q) => kvadr(0.24, 0.6, 0.9, q * 1.1, 0.36, 0, '#255c4c')), ...[-0.5, 0.5].map((x) => kvadr(0.94, 0.12, 0.66, x, 0.47, -0.08, '#388270')), kvadr(0.4, 0.34, 0.14, 0.72, 0.72, 0.14, '#d8407a'));
const stolek = () => slep(valec(0.42, 0.42, 0.05, 0.5, DREVO, 12), valec(0.05, 0.12, 0.5, 0, KOV, 7));
const bedna = () => slep(kvadr(0.8, 1.5, 0.6, 0, 0.75, 0, '#23212c'), ...[0.42, 1.05].map((y) => barva(new THREE.TorusGeometry(y < 1 ? 0.27 : 0.2, 0.03, 5, 14).translate(0, y, 0.31), KOV)));

export class Bar extends Podnik {
  readonly pokoj: Pokoj; private barmanka: Nekdo; private tanecnici: Nekdo[]; private parket: THREE.InstancedMesh; private svetla: THREE.PointLight[] = []; private kopule: THREE.Object3D; private odlesky: THREE.Mesh[] = []; private membrany: THREE.Mesh[] = []; private talire: THREE.Object3D[] = [];
  private skladba = 0; private krokHudby = -1; private cas = 0; private uder = 1; private poradi = 0; private c = new THREE.Color();
  constructor(s: SvetUvnitr, fyzika: Fyzika) {
    super(s, T, data.nabidka as Polozka[]); this.lista = '#2c6a58';
    const p = this.pokoj = new Pokoj(data.dvere, 14, 10, 4.6, { podlaha: '#38323f', spara: '#211d29', stena: '#3b3547', pas: '#2a2534', pozadi: '#0d0b13' }, { vyska: 3.3, odstup: 9, svetla: ['#9a92e0', 0.55, '#8c9ad0', '#2a4a3a', 1.15] });
    // Sklepní klenby na zadní stěně, ať je poznat, že jsme pod zemí
    p.dej(slep(...[-4.6, 0, 4.6].flatMap((x) => [...Array.from({ length: 9 }, (_, i) => kvadr(0.7, 0.36, 0.16, 0, 0, 0, i % 2 ? '#5b5266' : '#4e4659').rotateZ((i / 8) * Math.PI - Math.PI / 2).translate(x - Math.cos((i / 8) * Math.PI) * -1.95, 1.2 + Math.sin((i / 8) * Math.PI) * 1.7, 0.06)), ...[-1, 1].map((q) => kvadr(0.4, 1.2, 0.16, x + q * 1.95, 0.6, 0.06, '#4e4659'))])), 0, -4.97);
    // Bar s lahvemi
    p.dej(slep(kvadr(5.6, 1, 0.7, 0, 0.5, 0, DREVO), ...Array.from({ length: 13 }, (_, i) => barva(new THREE.CylinderGeometry(0.17, 0.17, 0.9, 7).translate(-2.6 + i * 0.433, 0.48, 0.32), i % 2 ? '#7a6a3a' : '#6a7a40')), kvadr(5.8, 0.07, 0.86, 0, 1.03, 0.03, '#15131b'), kvadr(0.3, 0.3, 0.3, 1.9, 1.2, -0.1, KOV), valec(0.05, 0.05, 0.34, 1.05, '#d9b45a', 7).translate(-1.7, 0, -0.1), valec(0.05, 0.05, 0.34, 1.05, '#d9b45a', 7).translate(-1.45, 0, -0.1)), -3.4, -2.5, 0, [5.8, 1.1, 0.9]);
    const LAHVE = ['#7fe04a', '#ff9a3c', '#e0508a', '#5ac8e0', '#8a5fd0', '#f0c23a'];
    p.dej(slep(kvadr(5.4, 0.9, 0.45, 0, 0.45, 0, DREVO), ...[1.15, 1.65, 2.15].flatMap((y, r) => [kvadr(4.6, 0.05, 0.3, 0, y, -0.05, '#15131b'), ...Array.from({ length: 15 }, (_, i) => slep(valec(0.055, 0.06, 0.2 + nah(i + r * 20) * 0.1, y + 0.03, LAHVE[(i * 5 + r) % 6], 7), valec(0.02, 0.03, 0.1, y + 0.24, LAHVE[(i * 5 + r) % 6], 5)).translate(-2.15 + i * 0.307, 0, -0.05))])), -3.4, -4.7, 0, [5.4, 1.2, 0.5]);
    for (const x of [-5.6, -4.15, -2.7, -1.25]) { p.dej(stolicka(), x, -1.5, 0, [0.35, 0.75, 0.35]); this.sedatko({ x, z: -1.5, u: 0, y: 0.28, stul: { x, z: -2.2, y: 1.07 } }); }
    // DJ pult s gramofony a bednami
    p.dej(slep(kvadr(2.4, 1.05, 0.8, 0, 0.525, 0, TMA), kvadr(2.5, 0.06, 0.86, 0, 1.07, 0, KOV), kvadr(0.4, 0.1, 0.5, 0, 1.14, 0, '#15131b'), ...[-0.72, 0.72].map((x) => kvadr(0.72, 0.06, 0.66, x, 1.12, 0, '#2c2936'))), 4.6, -3.2, 0, [2.5, 1.2, 0.9]);
    for (const x of [-0.72, 0.72]) { const g = new THREE.Mesh(slep(valec(0.27, 0.27, 0.02, 0, '#111016', 16), valec(0.09, 0.09, 0.025, 0, '#ff5fd0', 10), kvadr(0.02, 0.024, 0.16, 0, 0.012, -0.17, '#6a6675')), new THREE.MeshLambertMaterial({ vertexColors: true })); g.position.set(4.6 + x, 1.155, -3.2); p.skupina.add(g); this.talire.push(g); }
    for (const x of [2.7, 6.45]) { p.dej(bedna(), x, -4.2, 0, [0.8, 1.5, 0.6]); for (const y of [0.42, 1.05]) { const m = new THREE.Mesh(barva(new THREE.CylinderGeometry(y < 1 ? 0.24 : 0.17, 0.08, 0.1, 12).rotateX(Math.PI / 2), '#6a6675'), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })); m.position.set(x, y, -3.9); p.skupina.add(m); this.membrany.push(m); } }
    // Parket: 25 desek, které mění barvu do rytmu
    this.parket = new THREE.InstancedMesh(new THREE.BoxGeometry(0.76, 0.04, 0.76), new THREE.MeshBasicMaterial(), 25); const m4 = new THREE.Matrix4(); for (let i = 0; i < 25; i++) { this.parket.setMatrixAt(i, m4.makeTranslation(3 + (i % 5) * 0.8, 0.012, -1.3 + Math.floor(i / 5) * 0.8)); this.parket.setColorAt(i, this.c.set('#333')); } this.parket.frustumCulled = false; p.skupina.add(this.parket);
    // Zrcadlová koule a její odlesky na podlaze
    const k = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 2), new THREE.MeshStandardMaterial({ color: '#dfe6f5', roughness: 0.25, metalness: 0.4, flatShading: true, emissive: '#5a5f80' })); k.position.set(4.6, 2.9, 0.3); this.kopule = k; p.skupina.add(k); p.dej(tyc([4.6, 3.2, 0.3], [4.6, 3.9, 0.3], 0.015, KOV), 0, 0);
    const odl = new THREE.MeshBasicMaterial({ color: '#cfd8ff', transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending }), kruh = new THREE.CircleGeometry(0.13, 6).rotateX(-Math.PI / 2); for (let i = 0; i < 14; i++) { const q = new THREE.Mesh(kruh, odl); this.odlesky.push(q); p.skupina.add(q); }
    // Stěna z rostlin vlevo, liány nad barem a květináče
    p.dej(slep(...Array.from({ length: 190 }, (_, i) => { const z = -4.8 + nah(i) * 9.6, y = 0.25 + nah(i + 400) * 2.75; return list(0.45 + nah(i + 90) * 0.35, 0.13, LISTY[i % 5]).rotateX((nah(i + 7) - 0.5) * 2.4).rotateZ(-1 - nah(i + 11) * 0.7).translate(0.02, y, z); }), ...Array.from({ length: 16 }, (_, i) => koule(0.09, 0.42, 0.5 + nah(i + 50) * 2.2, -4.5 + i * 0.6, ['#ff5fa0', '#ffb03a', '#b58cff'][i % 3]))), -6.98, 0); p.zed(-6.75, 0, 0.5, 2.5, 10);
    p.dej(slep(...Array.from({ length: 17 }, (_, i) => { const x = -6.4 + i * 0.8, d = 0.45 + nah(i) * 0.75; return slep(tyc([x, 3.3, 0], [x + 0.06, 3.3 - d, 0.05], 0.018, '#2f7a45'), ...Array.from({ length: 4 }, (_, j) => list(0.22, 0.07, LISTY[(i + j) % 5]).rotateZ(j % 2 ? 2 : -2).translate(x, 3.2 - d * (j + 1) / 4.4, 0.04))); })), 0, -4.7);
    for (const [x, z, v] of [[1.6, -4.3, 1.5], [6.4, 4.2, 1.3], [-0.2, 4.3, 1.1], [6.5, -1.9, 1]]) p.dej(kytka(v), x, z, x * 2, [0.6, 1.2, 0.6]);
    // Gauče a stolky
    p.dej(gauc(), -4.4, 4.52, 0, [2.4, 0.9, 0.9]); p.dej(stolek(), -4.4, 2.65, 0, [0.7, 0.55, 0.7]); for (const x of [-4.95, -3.85]) this.sedatko({ x, z: 4.37, u: 0, y: 0.08, stul: { x: x * 0.4 - 4.4 * 0.6, z: 2.85, y: 0.56 } }, T.gauc);
    p.dej(gauc(), -1.2, 1.4, -Math.PI / 2, [2.4, 0.9, 0.9]); p.dej(stolek(), -3.05, 1.2, 0, [0.7, 0.55, 0.7]); for (const z of [0.85, 1.95]) this.sedatko({ x: -1.35, z, u: Math.PI / 2, y: 0.08, stul: { x: -2.9, z: z * 0.4 + 1.2 * 0.6, y: 0.56 } }, T.gauc);
    // Neony
    const trubka = (b: [number, number][], hex: string, z: number) => b.slice(1).map((q, i) => tyc([b[i][0], b[i][1], z], [q[0], q[1], z], 0.03, hex));
    p.skupina.add(svit(slep(kvadr(5.7, 0.04, 0.03, -3.4, 0.97, -2.03, '#35e0a0'), kvadr(5.3, 0.03, 0.03, -3.4, 0.04, -2.12, '#ff3f8f'), ...[1.12, 1.62, 2.12].map((y) => kvadr(4.6, 0.025, 0.02, -3.4, y - 0.01, -4.58, '#ffb03a')), kvadr(2.3, 0.05, 0.03, 4.6, 0.96, -2.78, '#ff5fd0'), kvadr(2.3, 0.05, 0.03, 4.6, 0.3, -2.78, '#5a7bff'), ...Array.from({ length: 9 }, (_, i) => kvadr(0.12, 0.1 + nah(i + 2) * 0.35, 0.03, 3.8 + i * 0.2, 0.62, -2.78, ['#35e0a0', '#ffb03a', '#ff3f8f'][i % 3])), ...trubka([[3.6, 2.2], [4.1, 2.75], [4.6, 2.3], [5.1, 2.75], [5.6, 2.2]], '#35c8ff', -4.86), kvadr(4.1, 0.03, 0.04, 4.6, 0.02, -1.76, '#8a5fff'), kvadr(4.1, 0.03, 0.04, 4.6, 0.02, 2.36, '#8a5fff'), kvadr(0.04, 0.03, 4.1, 2.56, 0.02, 0.3, '#8a5fff'), kvadr(0.04, 0.03, 4.1, 6.64, 0.02, 0.3, '#8a5fff'))));
    const cedule = p.napis('DŽUNGLE', -3.4, 2.72, -4.42, 3, 0.62, '#16131d', '#5fffb0'); (cedule as THREE.Mesh).material = new THREE.MeshBasicMaterial({ map: (cedule.material as THREE.MeshLambertMaterial).map }); p.napis('POZOR, FÍKUS KOUŠE', 6.94, 2.1, 2.6, 2, 0.4, '#5fbf5a', '#16131d', -Math.PI / 2);
    for (const [x, y, z, hex] of [[-3.4, 2.4, -1.2, '#ff8a5a'], [4.6, 2.5, 0.3, '#ff3f8f'], [-5, 2.2, 2.6, '#35e0a0']] as const) { const q = new THREE.PointLight(hex, 14, 9, 1.4); q.position.set(x, y, z); p.skupina.add(q); this.svetla.push(q); }
    this.barmanka = p.clovek(data.obsluha, -3.2, -3.6, Math.PI); p.clovek(data.dj, 4.6, -4.1, Math.PI);
    this.tanecnici = [p.clovek({ ...data.hoste[0], dal: 1 }, 3.4, -0.6, -2.4), p.clovek({ ...data.hoste[1], dal: 1 }, 5.9, 0.9, 1.9)]; p.clovek({ ...data.hoste[2], dal: 1 }, 0.3, -1.9, 2.6);
    p.misto(-3.4, -1.75, 0.8, T.objednat, () => this.nabidka(), 5); p.misto(4.6, -2.2, 0.75, T.dj, () => this.dalsi(), 1.8); p.misto(4.6, 0.3, 1.6, T.tancit, () => this.tanci(), 2); p.misto(-6.1, 0.6, 0.7, T.zalit, () => { if (s.zvuky()) srk(); s.ui.hlaska(data.zalevani[this.poradi++ % 3], 4); }, 0);
    p.hotovo(fyzika);
  }
  private dalsi() { this.skladba = (this.skladba + 1) % data.skladby.length; this.krokHudby = -1; this.cas = 0; this.s.ui.hlaska(data.hraje.replace('{jmeno}', data.skladby[this.skladba].jmeno), 4); }
  private tanci() { const { postava, ui, h } = this.s; if (postava.gesto) return; postava.gesto = { typ: 'tanec', t: 0 }; ui.bublina(data.tanec[this.poradi++ % data.tanec.length], h.poloha, 3.5); }
  vstup() { const h = this.s.hodina(); this.s.bublina(this.barmanka, h > 7 && h < 18 ? data.den : vyber(data.obsluha.hlasky), 4.5); }

  obnov(dt: number) {
    super.obnov(dt); const S = data.skladby[this.skladba]; this.cas += dt; this.uder += dt;
    // Hudba běží po osminách. Obraz i zvuk se řídí stejným počítadlem.
    const krok = Math.floor(this.cas * S.tempo / 30); if (krok !== this.krokHudby) { this.krokHudby = krok; if (krok % 2 === 0) { this.uder = 0; this.obarvi(krok / 2); } if (this.s.zvuky()) doba(krok, S.basa[krok % S.basa.length]); }
    const b = Math.exp(-this.uder * 6), t = this.t; this.svetla.forEach((q, i) => { q.color.set(S.barvy[(i + Math.floor(krok / 8)) % 3]); q.intensity = 9 + b * 9; if (i === 1) q.position.set(4.6 + Math.sin(t) * 1.5, 2.5, 0.3 + Math.cos(t * 0.8) * 1.5); });
    for (const m of this.membrany) m.scale.setScalar(1 + b * 0.16); this.talire.forEach((g, i) => { g.rotation.y = -t * (i ? 3.4 : 3.1); }); this.kopule.rotation.y = t * 0.7;
    this.odlesky.forEach((q, i) => { const u = i * 0.449 * 2 + t * 0.45, r = 1.2 + (i % 5) * 0.62; q.position.set(Math.min(6.7, 4.6 + Math.sin(u) * r), 0.05, Math.min(4.6, 0.3 + Math.cos(u) * r)); });
    this.tanecnici.forEach((n) => { if (!n.f.gesto) n.f.zahraj({ typ: 'tanec', t: 0 }); });
  }
  private obarvi(doba4: number) { const { barvy } = data.skladby[this.skladba]; for (let i = 0; i < 25; i++) { const x = i % 5, y = Math.floor(i / 5), k = (Math.max(Math.abs(x - 2), Math.abs(y - 2)) + doba4 + (doba4 % 8 > 3 ? x + y : 0)) % 3; this.parket.setColorAt(i, this.c.set(barvy[k]).multiplyScalar((x + y + doba4) % 2 ? 0.75 : 0.3)); } this.parket.instanceColor!.needsUpdate = true; }
  // Jen pro zkoušku
  get hudba() { return { skladba: this.skladba, krok: this.krokHudby }; }
}

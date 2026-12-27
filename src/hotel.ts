// Hotel KORUNA: hala s recepcí, klavírem a výtahem a pokoj 401 ve čtvrtém patře. Texty a ceny jsou v data/hotel.json.
import * as THREE from 'three';
import data from '../data/hotel.json';
import type { Fyzika } from './fyzika';
import { BILA, koule, SKLO, tvarNapoje, valec, type Polozka } from './napoje';
import { Podnik } from './podnik';
import { PATRO, Pokoj, type Nekdo } from './pokoj';
import { barva, kvadr, slep, tyc } from './tvary';
import type { SvetUvnitr } from './vnitrky';
import { cink, fanfara, tonKlaviru, zvonek } from './zvuky';

const T = data.texty, R = data.rozhovor, ZLATA = '#d9b45a', TMAVA = '#2b2f36', VINOVA = '#7a2433', MRAMOR = '#efe9df', DREVO = '#5a3a28', vyber = <X>(a: X[]) => a[Math.floor(Math.random() * a.length)];
export const klic = { mam: false };      // kartička od pokoje platí, dokud se v něm nevyspíš

const pohovka = (w: number, hex: string, hex2: string) => slep(kvadr(w, 0.34, 0.85, 0, 0.27, 0, hex), kvadr(w, 0.55, 0.2, 0, 0.66, 0.36, hex), ...[-1, 1].map((s) => kvadr(0.2, 0.55, 0.88, s * w / 2, 0.36, 0, hex)), ...Array.from({ length: Math.round(w / 0.8) }, (_, i, a = Math.round(w / 0.8)) => kvadr(w / a - 0.08, 0.12, 0.64, -w / 2 + (i + 0.5) * w / a, 0.48, -0.08, hex2)), ...[-1, 1].flatMap((s) => [-0.32, 0.32].map((z) => kvadr(0.06, 0.1, 0.06, s * (w / 2 - 0.05), 0.05, z, ZLATA))));
const palma = () => slep(valec(0.26, 0.2, 0.42, 0, TMAVA), valec(0.265, 0.265, 0.04, 0.38, ZLATA), valec(0.03, 0.045, 1, 0.4, '#7a5a3a', 6), ...Array.from({ length: 9 }, (_, i) => barva(new THREE.ConeGeometry(0.11, 0.95, 4).scale(1, 1, 0.3).translate(0, 0.45, 0).rotateX(0.75 + (i % 3) * 0.3).rotateY(i * 0.7).translate(0, 1.35, 0), i % 2 ? '#3f7d4a' : '#569a58')));
const lampa = () => slep(valec(0.18, 0.2, 0.04, 0, ZLATA), valec(0.02, 0.02, 1.45, 0.03, ZLATA, 6), barva(new THREE.CylinderGeometry(0.17, 0.27, 0.32, 10, 1, true).translate(0, 1.6, 0), '#ffe9b8'), valec(0.17, 0.17, 0.01, 1.76, '#fff3cf'));
const koruna = (r: number) => slep(barva(new THREE.CylinderGeometry(r, r * 0.9, r * 0.4, 10, 1, true).translate(0, r * 0.2, 0), ZLATA), ...Array.from({ length: 5 }, (_, i) => { const a = i * Math.PI * 0.4; return slep(barva(new THREE.ConeGeometry(r * 0.26, r * 0.75, 4).translate(Math.cos(a) * r * 0.92, r * 0.72, Math.sin(a) * r * 0.92), ZLATA), koule(r * 0.1, Math.cos(a) * r * 0.92, r * 1.12, Math.sin(a) * r * 0.92, '#c8402f')); }));
const klavir = () => slep(barva(new THREE.CylinderGeometry(0.85, 0.85, 0.3, 14, 1, false, 0, Math.PI).rotateY(-Math.PI / 2).scale(1, 1, 1.25).translate(0, 0.85, -0.2), '#1d1f24'), kvadr(1.7, 0.3, 0.5, 0, 0.85, 0.05, '#1d1f24'), kvadr(1.5, 0.05, 0.22, 0, 0.93, 0.32, BILA), ...Array.from({ length: 10 }, (_, i) => kvadr(0.05, 0.03, 0.12, -0.64 + i * 0.142 + (i % 3) * 0.01, 0.97, 0.27, '#1d1f24')), ...[[-0.7, 0.1], [0.7, 0.1], [0, -1]].map(([x, z]) => kvadr(0.09, 0.72, 0.09, x, 0.36, z, '#1d1f24')), kvadr(0.7, 0.45, 0.02, 0, 1.25, 0, '#2b2f36'), kvadr(0.4, 0.28, 0.01, 0, 1.22, 0.02, '#f6f1e2'), kvadr(0.8, 0.08, 0.36, 0, 0.48, 0.95, VINOVA), ...[-0.32, 0.32].map((x) => kvadr(0.06, 0.45, 0.3, x, 0.23, 0.95, '#1d1f24')));
const vozik = () => slep(kvadr(1, 0.06, 0.6, 0, 0.2, 0, VINOVA), ...[-0.45, 0.45].flatMap((x) => [-0.25, 0.25].map((z) => barva(new THREE.CylinderGeometry(0.08, 0.08, 0.05, 8).rotateX(Math.PI / 2).translate(x, 0.08, z), TMAVA))), tyc([-0.48, 0.2, 0], [-0.48, 1.55, 0], 0.025, ZLATA), tyc([0.48, 0.2, 0], [0.48, 1.55, 0], 0.025, ZLATA), tyc([-0.48, 1.55, 0], [0.48, 1.55, 0], 0.025, ZLATA), kvadr(0.7, 0.45, 0.35, -0.05, 0.46, 0, '#3f7fb5'), kvadr(0.5, 0.32, 0.3, 0.05, 0.85, 0, '#e0a03a'), kvadr(0.16, 0.05, 0.05, 0.05, 1.04, 0, TMAVA));

export class Hotel extends Podnik {
  readonly pokoj: Pokoj; private recepcni: Nekdo; private skladba = 0;
  constructor(s: SvetUvnitr, fyzika: Fyzika) {
    super(s, T, data.nabidka as Polozka[]); this.lista = VINOVA; const p = this.pokoj = new Pokoj({ x: data.dvere.x + 20, z: data.dvere.z }, 13, 10, -1, { podlaha: MRAMOR, spara: '#c9bfae', stena: '#e9dfd0', pas: '#3a2a2e', pozadi: '#1d1a20' }, { vyska: 3.6, odstup: 9.2 });
    // Koberec ode dveří k recepci a kulatý pod pohovkami
    p.dej(slep(kvadr(1.9, 0.02, 6.2, 0, 0.012, 0, ZLATA), kvadr(1.66, 0.025, 6.2, 0, 0.013, 0, VINOVA)), -1, 1.4); p.dej(slep(valec(1.9, 1.9, 0.02, 0, ZLATA, 20), valec(1.75, 1.75, 0.025, 0, '#34414f', 20)), 3.8, 1.9);
    // Recepce se zvonečkem, za ní přihrádky na klíče
    p.dej(slep(kvadr(3.8, 1.02, 0.7, 0, 0.51, 0, DREVO), kvadr(4, 0.07, 0.86, 0, 1.05, 0, MRAMOR), kvadr(3.8, 0.06, 0.02, 0, 0.2, 0.36, ZLATA), kvadr(3.8, 0.06, 0.02, 0, 0.88, 0.36, ZLATA), ...[-1.2, 0, 1.2].map((x) => kvadr(1, 0.5, 0.02, x, 0.54, 0.36, '#6d4631')), valec(0.09, 0.09, 0.02, 1.09, TMAVA), barva(new THREE.SphereGeometry(0.075, 9, 5, 0, 7, 0, 1.57).translate(0, 1.11, 0), ZLATA), koule(0.014, 0, 1.2, 0, ZLATA)).translate(0, 0, 0), -2.6, -2.7, 0, [4, 1.3, 0.86]);
    p.dej(slep(kvadr(0.5, 0.32, 0.03, 0.9, 1.3, 0, TMAVA).rotateY(0), kvadr(0.24, 0.02, 0.32, -1.1, 1.1, 0.05, '#f6f1e2'), kvadr(0.24, 0.02, 0.32, -1.36, 1.1, 0.05, '#f6f1e2')), -2.6, -2.75);
    p.dej(slep(kvadr(3.4, 1.5, 0.12, 0, 1.7, 0, DREVO), ...Array.from({ length: 24 }, (_, i) => { const x = -1.4 + (i % 8) * 0.4, y = 1.25 + Math.floor(i / 8) * 0.44; return slep(kvadr(0.34, 0.36, 0.02, x, y, 0.065, '#3a251a'), ...((i * 5) % 7 ? [kvadr(0.07, 0.12, 0.02, x, y + 0.02, 0.08, ZLATA), valec(0.02, 0.02, 0.05, y - 0.12, '#c8402f', 6).translate(x, 0, 0.09)] : [])); })), -2.6, -4.88); p.dej(koruna(0.36).translate(0, 2.55, 0), -2.6, -4.6);
    p.napis('RECEPCE', -5.4, 2.3, -4.94, 1.3, 0.34, TMAVA, ZLATA);
    // Výtah se zlatými dveřmi
    p.dej(slep(kvadr(1.9, 2.55, 0.1, 0, 1.28, 0, TMAVA), ...[-0.4, 0.4].map((x) => kvadr(0.76, 2.2, 0.03, x, 1.12, 0.06, ZLATA)), ...[-0.6, -0.2, 0.2, 0.6].map((x) => kvadr(0.03, 1.9, 0.02, x, 1.12, 0.08, '#b8913f')), kvadr(0.02, 2.2, 0.02, 0, 1.12, 0.085, TMAVA), kvadr(0.13, 0.26, 0.05, 1.15, 1.2, 0.03, ZLATA), koule(0.03, 1.15, 1.25, 0.07, '#ffce6b'), kvadr(0.9, 0.24, 0.02, 0, 2.42, 0.06, '#17181c'), ...[0, 1, 2, 3, 4].map((i) => koule(0.035, -0.32 + i * 0.16, 2.42, 0.08, i ? '#5a4a2a' : '#ffce6b'))), 2.1, -4.92);
    // Bar v hale, klavír, vozík s kufry, kytky a lampy
    p.dej(slep(kvadr(0.7, 1, 2.4, 0, 0.5, 0, TMAVA), kvadr(0.84, 0.06, 2.5, 0, 1.03, 0, MRAMOR), kvadr(0.02, 0.05, 2.4, -0.36, 0.85, 0, ZLATA), ...(data.nabidka as Polozka[]).map((n, i) => tvarNapoje(n).translate(0, 1.06, -0.75 + i * 0.7))), 5.5, -2.3, 0, [0.84, 1.3, 2.5]); p.dej(slep(...[1.35, 1.8, 2.25].flatMap((y, r) => [kvadr(0.24, 0.04, 2.2, 0, y, 0, ZLATA), ...Array.from({ length: 9 }, (_, i) => slep(valec(0.05, 0.05, 0.2, y + 0.02, ['#4f8a4a', '#a8342c', '#c98a3a', '#3f7fb5', SKLO][(i + r * 2) % 5], 7), valec(0.018, 0.022, 0.09, y + 0.22, '#e8dcc0', 5)).translate(0, 0, -0.95 + i * 0.235))])), 6.32, -2.3);
    p.dej(klavir(), -5.1, 1.7, Math.PI / 2, [1.8, 1, 1.5]); p.dej(vozik(), -3.6, 4.2, 0.3, [1.1, 1.5, 0.7]); for (const [x, z] of [[-6, -1.2], [6, 4.4], [0.4, -4.5], [-6, 4.4]]) p.dej(palma(), x, z, x, [0.5, 1.5, 0.5]); for (const [x, z] of [[3.9, -4.6], [6.2, 0.2]]) p.dej(lampa(), x, z, 0, [0.35, 1.7, 0.35]);
    p.dej(slep(valec(0.55, 0.55, 0.05, 0.42, SKLO, 16), valec(0.05, 0.05, 0.42, 0, ZLATA, 7), valec(0.3, 0.32, 0.03, 0, ZLATA, 12), kvadr(0.24, 0.02, 0.32, 0.12, 0.48, 0.06, '#c8402f').rotateY(0.3), koule(0.06, -0.2, 0.52, -0.1, '#d8607c')), 3.8, 1.9, 0, [0.7, 0.5, 0.7]);
    p.dej(pohovka(2.4, VINOVA, '#8f3042'), 3.8, 3.5, 0, [2.5, 0.9, 0.9]); p.dej(pohovka(2.4, VINOVA, '#8f3042'), 3.8, 0.3, Math.PI, [2.5, 0.9, 0.9]);
    for (const [x, z, u] of [[3.2, 3.4, 0], [4.4, 3.4, 0], [3.2, 0.4, Math.PI]]) this.sedatko({ x, z, u, stul: { x: x > 3.8 ? 4.1 : 3.5, z: z > 2 ? 2.15 : 1.65, y: 0.47 } });
    p.napis('KAŽDÝ HOST\nJE KRÁL', 6.44, 2.4, 2.6, 2.2, 0.9, VINOVA, ZLATA, -Math.PI / 2); p.napis('KRÁLOVNA TAKY', -6.44, 2.4, 1.7, 2.2, 0.42, VINOVA, ZLATA, Math.PI / 2);
    this.recepcni = p.clovek(data.recepcni, -2.6, -3.6, Math.PI); p.clovek({ ...data.hoste[0], dal: 1 }, -2.5, 4.3, 2.6); const h = p.clovek({ ...data.hoste[1], dal: 1 }, 4.4, 0.4, Math.PI); h.f.sedi = true;
    p.misto(-1.9, -1.8, 1, T.recepce, () => this.recepce(), 1.6); p.misto(-3.9, -1.8, 0.95, T.zvonek, () => { if (s.zvuky()) zvonek(); s.bublina(this.recepcni, vyber(data.recepcni.hlasky), 4); }, 0.8);
    p.misto(4.6, -2.3, 0.95, T.objednat, () => this.nabidka(), 2, Math.PI / 2); p.misto(-3.8, 1.7, 1.05, T.klavir, () => this.hraj()); p.misto(2.1, -4.1, 1.05, T.vytah, () => { if (!klic.mam) { s.ui.hlaska(T.bezKlice, 3.5); return; } if (s.zvuky()) cink(); s.prejdi('hotelPokoj'); });
    p.prichody.hotelPokoj = { x: 2.1, z: -3.9, u: Math.PI }; p.hotovo(fyzika);
  }
  private recepce() {
    const { rozhovor: q, prusvih, ui, zvuky } = this.s, k = data.recepcni, zavri = () => q.zavri(), cena = String(data.cenaPokoje); if (klic.mam) { q.rekni(k.jmeno, R.mate, [{ text: R.dobre, udelej: zavri }], k.hlas); return; }
    q.rekni(k.jmeno, R.nabidka.replace('{cena}', cena), [{ text: R.vzit.replace('{cena}', cena), udelej: () => { if (prusvih.mince < data.cenaPokoje) { q.rekni(k.jmeno, R.chudy, [{ text: R.dobre, udelej: zavri }], k.hlas); return; } prusvih.vydelej(-data.cenaPokoje); klic.mam = true; if (zvuky()) cink(); q.rekni(k.jmeno, R.klic, [{ text: R.dobre, udelej: zavri }], k.hlas); ui.hlaska(T.pokoj, 2.5); } }, { text: R.ne, udelej: zavri }], k.hlas);
  }
  // Tři krátké melodie, pokaždé další
  private hraj() { if (!this.s.zvuky()) return; const M = [[0, 4, 7, 12, 7, 4, 0], [0, 0, 7, 7, 9, 9, 7, 5, 5, 4, 4, 2, 2, 0], [12, 11, 12, 7, 3, 7, 0]][this.skladba++ % 3]; M.forEach((n, i) => tonKlaviru(n, i * 0.24)); }
  vstup() { this.s.bublina(this.recepcni, vyber(data.recepcni.hlasky), 4.5); }
}

const postel = () => slep(kvadr(2, 0.3, 2.2, 0, 0.18, 0, DREVO), kvadr(1.94, 0.22, 2.1, 0, 0.42, 0.02, BILA), kvadr(1.98, 0.1, 1.45, 0, 0.52, 0.36, VINOVA), kvadr(1.98, 0.11, 0.3, 0, 0.525, -0.3, '#f1e6cf'), ...[-0.48, 0.48].map((x) => kvadr(0.78, 0.16, 0.44, x, 0.58, -0.78, BILA)), kvadr(2.2, 1.15, 0.1, 0, 0.6, -1.12, '#6d4631'), kvadr(2.24, 0.07, 0.13, 0, 1.18, -1.12, ZLATA));
export class HotelPokoj extends Podnik {
  readonly pokoj: Pokoj; readonly jmeno = T.pokoj; readonly zpet = { kam: 'hotel', text: T.dolu }; skace = false; private poradi = 0; private voda: THREE.Mesh; private sprcha = 0;
  constructor(s: SvetUvnitr, fyzika: Fyzika) {
    super(s, T, data.minibar as Polozka[]); this.lista = TMAVA; const p = this.pokoj = new Pokoj({ x: data.dvere.x + 40, z: data.dvere.z }, 8, 6.6, 0.1, { podlaha: '#a8825c', spara: '#6d5038', stena: '#d9dfe0', pas: '#34414f', pozadi: '#1d1a20' }, { dlazdice: 0.5, odstup: 7.4 });
    p.dej(kvadr(4.4, 0.02, 3.2, 0, 0.012, 0, '#c9bfae'), 0.2, -0.6); p.dej(postel(), 0.2, -2.1); p.zed(0.2, -2.1, 2, 0.55, 2.2); for (const x of [-1.2, 1.6]) p.dej(slep(kvadr(0.5, 0.5, 0.42, 0, 0.25, 0, DREVO), valec(0.06, 0.08, 0.14, 0.5, ZLATA, 7), barva(new THREE.CylinderGeometry(0.09, 0.15, 0.18, 9, 1, true).translate(0, 0.73, 0), '#ffe9b8')), x, -3, 0, [0.5, 0.8, 0.42]);
    // Okno s výhledem: obloha, kopec, kostel a střechy
    const w = 2.6; p.dej(slep(kvadr(0.05, 1.7, w + 0.2, 0, 1.75, 0, BILA), kvadr(0.06, 1.5, w, 0.005, 1.75, 0, '#a9d3ea'), barva(new THREE.CircleGeometry(1, 18, 0, Math.PI).scale(1.1, 0.55, 1).rotateY(Math.PI / 2).translate(0.04, 1.0, -0.35), '#4f8a4a'), barva(new THREE.CircleGeometry(0.8, 14, 0, Math.PI).scale(0.6, 0.45, 1).rotateY(Math.PI / 2).translate(0.045, 1.0, 0.8), '#5f9d55'), kvadr(0.01, 0.62, 0.2, 0.045, 1.31, 0.35, '#f1e6cf'), barva(new THREE.ConeGeometry(0.15, 0.4, 4).translate(0.05, 1.8, 0.35), '#7d3a2c'), ...[-0.9, -0.55, -0.2, 0.7, 1.05].map((z, i) => slep(kvadr(0.01, 0.24, 0.28, 0.05, 1.12, z, ['#e8c98a', '#f1e6cf', '#d99a7a'][i % 3]), kvadr(0.012, 0.09, 0.32, 0.05, 1.28, z, '#a8442f'))), kvadr(0.08, 1.5, 0.05, 0.02, 1.75, 0, BILA), kvadr(0.3, 0.05, w + 0.3, 0.12, 0.98, 0, BILA), ...[-1, 1].map((q) => kvadr(0.12, 2.1, 0.4, 0.12, 1.6, q * (w / 2 + 0.25), VINOVA))), -3.98, -0.6);
    // Televize, stolek, minibar a skleněný sprchový kout
    p.dej(slep(kvadr(1.7, 0.5, 0.45, 0, 0.25, 0, DREVO), kvadr(1.3, 0.76, 0.05, 0, 1.0, 0.05, '#17181c'), kvadr(1.2, 0.66, 0.01, 0, 1.0, -0.005 + 0.09, '#2b4a6a'), kvadr(0.4, 0.1, 0.2, 0, 0.56, 0.05, '#17181c')).rotateY(0), 3.6, 0.2, -Math.PI / 2, [1.7, 1.4, 0.5]);
    p.dej(slep(kvadr(0.7, 0.85, 0.6, 0, 0.43, 0, '#3a3d42'), kvadr(0.6, 0.72, 0.02, 0, 0.43, 0.31, '#4a4d52'), kvadr(0.03, 0.3, 0.03, 0.24, 0.5, 0.33, ZLATA), ...(data.minibar as Polozka[]).map((n, i) => tvarNapoje(n).translate(-0.15 + i * 0.32, 0.86, 0))), 3.55, 1.9, -Math.PI / 2, [0.7, 1, 0.6]);
    p.dej(slep(kvadr(1.5, 0.08, 1.5, 0, 0.04, 0, BILA), kvadr(1.5, 2.1, 0.03, 0, 1.1, 0.75, '#bfe0ea').scale(1, 0.5, 1), kvadr(0.03, 1.05, 1.5, -0.75, 0.55, 0, '#bfe0ea'), tyc([0.6, 0.1, -0.6], [0.6, 2.15, -0.6], 0.025, '#b9bec2'), tyc([0.6, 2.15, -0.6], [0.15, 2.15, -0.15], 0.025, '#b9bec2'), valec(0.16, 0.16, 0.03, 2.1, '#b9bec2').translate(0.15, 0, -0.15), koule(0.06, -0.5, 0.14, 0.4, '#f0c23a'), koule(0.035, -0.5, 0.22, 0.36, '#f0c23a')), 3.2, -2.5); p.zed(3.2, -2.5, 1.5, 1, 1.5);
    this.voda = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.32, 2, 8, 1, true), new THREE.MeshBasicMaterial({ color: '#cfeaf5', transparent: true, opacity: 0.45, depthWrite: false })); this.voda.position.set(3.35, 1.1, -2.65); this.voda.visible = false; p.skupina.add(this.voda);
    p.dej(slep(kvadr(1.1, 0.05, 0.6, 0, 0.74, 0, DREVO), ...[-0.5, 0.5].flatMap((x) => [-0.25, 0.25].map((z) => kvadr(0.05, 0.74, 0.05, x, 0.37, z, DREVO))), kvadr(0.3, 0.01, 0.2, -0.1, 0.77, 0, '#f6f1e2'), valec(0.05, 0.05, 0.12, 0.765, '#c9604a', 7).translate(0.35, 0, -0.1)), 2.5, 2.9, 0, [1.1, 0.9, 0.6]); p.dej(slep(kvadr(0.6, 0.4, 0.6, 0, 0.25, 0, '#4b6a7a'), kvadr(0.6, 0.5, 0.14, 0, 0.65, 0.26, '#4b6a7a'), ...[-1, 1].map((q) => kvadr(0.12, 0.3, 0.6, q * 0.3, 0.5, 0, '#4b6a7a'))), -3.5, 2.8, -2.4, [0.9, 0.9, 0.9]); this.sedatko({ x: -3.5, z: 2.75, u: -2.4, stul: { x: -3.1, z: 2.3, y: 0.78 } });
    p.napis('NESKÁKAT!', 0.2, 2.25, -3.27, 1.5, 0.42, VINOVA, ZLATA); p.napis('401', -3.6, 2.3, -3.27, 0.6, 0.34, TMAVA, ZLATA);
    p.misto(-1.35, -1.6, 1.05, T.postel, () => this.spi()); p.misto(1.75, -1.4, 1, () => (this.skace ? T.neskakat : T.skakat), () => { this.skace = !this.skace; if (this.skace) { const c = p.stred; s.h.postav(c.x + 0.2, PATRO + 0.62, c.z - 1.6); s.h.skoc(); } }); p.misto(2.75, 0.2, 0.95, T.telka, () => this.rekni(data.telka)); p.misto(-3.3, -0.6, 1, T.okno, () => this.rekni(data.okno), 1.4, Math.PI / 2);
    p.misto(2.75, 1.9, 0.8, T.minibarTl, () => this.nabidka(this.NABIDKA, T.minibar)); p.misto(2.3, -2.9, 0.8, T.sprcha, () => { this.sprcha = 4; }); p.hotovo(fyzika);
  }
  private rekni(texty: string[]) { this.s.ui.hlaska(texty[this.poradi++ % texty.length], 4.5); }
  // Zatmí se, je ráno a kartička už neplatí.
  private spi() { this.s.prejdi('hotelPokoj', () => { klic.mam = false; this.s.nastavHodinu(7); this.s.h.pivo = 0; this.s.h.bonus = 30; if (this.s.zvuky()) fanfara(); this.s.ui.hlaska(Math.random() < 0.6 ? T.rano : T.sen, 5); }); }
  vstup() { this.skace = false; }
  ven() { super.ven(); this.skace = false; this.sprcha = 0; }
  obnov(dt: number) {
    super.obnov(dt); this.sprcha = Math.max(0, this.sprcha - dt); this.voda.visible = this.sprcha > 0; this.voda.rotation.y += dt * 9; this.voda.scale.x = this.voda.scale.z = 1 + Math.sin(this.t * 30) * 0.06; if (!this.skace) return;
    const q = this.pokoj.uvnitr(this.s.h.poloha), { h } = this.s; if (Math.abs(q.x - 0.2) > 1.15 || Math.abs(q.z + 2.1) > 1.25) { if (h.naZemi) this.skace = false; return; } if (h.naZemi) h.skoc();
  }
}

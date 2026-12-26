// Pivovarská a Pohorská u Archy: komín sladovny, pódia před hospodou, stará plechová popelnice a značky.
// Kde co stojí, je v data/mista-veci.json, skupina „pivovarska“.
import * as THREE from 'three';
import { barva, kvadr, slep, tyc } from './tvary';

const CIHLA = '#a8583c', CIHLA2 = '#8d4732', CERNA = '#2a2b2e', SED = '#9aa0a3', PLECH = '#a9adab', REZ = '#7c4a35', PRKNO = '#4a3a30';
type G = THREE.BufferGeometry;
const kotouc = (r: number, y: number, z: number, hex: string) => barva(new THREE.CylinderGeometry(r, r, 0.02, 20).rotateX(Math.PI / 2).translate(0, y, z), hex);
const valec = (r0: number, r1: number, v: number, y: number, n: number, hex: string) => barva(new THREE.CylinderGeometry(r0, r1, v, n).translate(0, y + v / 2, 0), hex);

export const PIVOVAR: Record<string, () => G> = {
  // Cihlový komín hvozdu (tam se sušil slad) se dvěma černými talíři a drátěným kolem nahoře
  kominSladovny: () => slep(valec(0.66, 0.74, 2.6, 0, 8, CIHLA), valec(0.74, 0.74, 0.12, 1.75, 8, CIHLA2), valec(0.84, 0.7, 0.3, 2.45, 8, CIHLA2), valec(0.84, 0.84, 0.42, 2.75, 8, CIHLA), valec(0.7, 0.8, 0.14, 3.17, 8, CIHLA2),
    valec(0.4, 0.4, 0.75, 3.3, 8, CERNA), valec(0.55, 0.98, 0.26, 3.5, 12, CERNA), valec(0.36, 0.72, 0.22, 4.0, 12, CERNA), valec(0.2, 0.2, 0.5, 4.1, 6, CERNA), barva(new THREE.TorusGeometry(0.58, 0.025, 3, 14).rotateX(Math.PI / 2).translate(0, 4.72, 0), '#4b4d50'), tyc([-0.58, 4.72, 0], [0.58, 4.72, 0], 0.02, '#4b4d50'), tyc([0, 4.72, -0.58], [0, 4.72, 0.58], 0.02, '#4b4d50')),
  // Nízké dřevěné pódium zahrádky, dá se na něj vystoupit
  podiumHospody: () => slep(kvadr(3.6, 0.09, 1.7, 0, 0.27, 0, PRKNO), ...[-0.5, 0, 0.5].map((z) => kvadr(3.6, 0.012, 0.03, 0, 0.32, z, '#33271f')), ...[-1.7, 0, 1.7].flatMap((x) => [-0.75, 0.75].map((z) => kvadr(0.1, 0.5, 0.1, x, 0, z, CERNA)))),
  popelniceStara: () => slep(kvadr(1.35, 0.85, 0.95, 0, 0.72, 0, PLECH), barva(new THREE.CylinderGeometry(0.5, 0.5, 1.38, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).scale(1, 0.62, 1).translate(0, 1.13, 0), REZ), ...[-0.69, 0.69].map((x) => kvadr(0.03, 0.12, 0.8, x, 0.75, 0, REZ)), kvadr(0.5, 0.18, 0.02, 0.2, 0.5, -0.485, '#8c8f8b'), ...[-0.55, 0.55].flatMap((x) => [-0.36, 0.36].flatMap((z) => [kvadr(0.06, 0.2, 0.06, x, 0.22, z, '#6b6f70'), barva(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 8).rotateZ(Math.PI / 2).translate(x, 0.11, z), CERNA)]))),
  zakazZastaveni: () => slep(kvadr(0.06, 2.5, 0.06, 0, 1.25, 0.04, SED), kotouc(0.34, 2.35, 0, '#c22f2c'), kotouc(0.27, 2.35, -0.02, '#2456a4'), ...[1, -1].map((s) => barva(new THREE.BoxGeometry(0.54, 0.07, 0.02).rotateZ(s * Math.PI / 4).translate(0, 2.35, -0.035), '#c22f2c'))),
  vjezdZakazan: () => slep(kvadr(0.06, 2.5, 0.06, 0, 1.25, 0.04, SED), kotouc(0.36, 2.35, 0.01, '#f7f5ef'), kotouc(0.34, 2.35, 0, '#c22f2c'), kvadr(0.48, 0.13, 0.02, 0, 2.35, -0.015, '#f7f5ef')),
  // Zákaz odbočení pro náklaďáky a dvě dodatkové tabulky
  zakazOdboceni: () => slep(kvadr(0.06, 3, 0.06, 0, 1.5, 0.04, SED), kotouc(0.34, 2.75, 0, '#c22f2c'), kotouc(0.26, 2.75, -0.02, '#f7f5ef'), kvadr(0.06, 0.24, 0.02, 0.07, 2.7, -0.035, CERNA), kvadr(0.18, 0.06, 0.02, 0, 2.82, -0.035, CERNA), barva(new THREE.ConeGeometry(0.08, 0.12, 3).rotateZ(Math.PI / 2).translate(-0.14, 2.82, -0.035), CERNA), barva(new THREE.BoxGeometry(0.52, 0.05, 0.02).rotateZ(-Math.PI / 4).translate(0, 2.75, -0.045), '#c22f2c'),
    kvadr(0.5, 0.36, 0.02, 0, 2.14, 0, '#f7f5ef'), kvadr(0.26, 0.12, 0.02, 0.05, 2.18, -0.015, CERNA), kvadr(0.1, 0.09, 0.02, -0.15, 2.165, -0.015, CERNA), kvadr(0.5, 0.34, 0.02, 0, 1.74, 0, '#f7f5ef'), ...[0, 1, 2].map((i) => kvadr(0.34, 0.035, 0.02, 0, 1.83 - i * 0.09, -0.015, CERNA))),
  narozniKamen: () => barva(new THREE.IcosahedronGeometry(0.42, 0).scale(1.2, 0.95, 0.9).rotateY(0.8).translate(0, 0.22, 0), '#7d766d'),
  truhlikKvetin: () => slep(kvadr(0.9, 0.18, 0.2, 0, 0, 0, '#5a3a2a'), ...[-0.3, 0, 0.3].map((x, i) => barva(new THREE.IcosahedronGeometry(0.15, 0).translate(x, 0.17, 0), i % 2 ? '#5f8a45' : '#4d7a3c')), ...[-0.2, 0.15].map((x) => barva(new THREE.IcosahedronGeometry(0.07, 0).translate(x, 0.28, -0.08), '#c8402f'))),
};
export const PIVOVAR_PREKAZKY: Record<string, [number, number, number]> = {
  popelniceStara: [1.4, 1.35, 1], zakazZastaveni: [0.12, 2.6, 0.12], vjezdZakazan: [0.12, 2.6, 0.12], zakazOdboceni: [0.12, 3, 0.12], narozniKamen: [0.8, 0.55, 0.7],
};

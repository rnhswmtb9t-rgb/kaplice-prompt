// Chytání ryb venku: cedulky u vody a úlovková kniha. Prut se kupuje v rybářských potřebách. Místa a ryby jsou v data/ryby.json.
import * as THREE from 'three';
import data from '../data/ryby.json';
import type { PanelHer } from './hry/panel';
import type { Mapa } from './mapa';
import type { Nabidka } from './nabidka';
import type { Nakup } from './nakup';
import type { Pamet } from './pamet';
import type { Rozhrani } from './rozhrani';
import { barva, dil, kvadr, slep, tyc } from './tvary';

const T = data.texty; export const RYBY = data.popisHry.data.ryby, KNIHA = 'ryby';
type Ulovky = Record<string, number>;      // druh ryby -> největší chycená v centimetrech
export const ulovky = (p: Pamet) => p.vem<Ulovky>(KNIHA, {});
// Zapíše rybu do knihy. Vrátí, co se povedlo: nový druh, rekord, nebo nic.
export function zapis(p: Pamet, id: string, cm: number): 'nova' | 'rekord' | null { const u = { ...ulovky(p) }, bylo = u[id]; if (!Number.isFinite(cm) || !RYBY.some((r) => r.id === id) || (bylo && bylo >= cm)) return null; u[id] = cm; p.dej(KNIHA, u); return bylo ? 'rekord' : 'nova'; }

// Cedulka s rybou, kyblík a stolička
const stanoviste = () => slep(kvadr(0.09, 1.5, 0.09, 0, 0.75, 0, '#7a5134'), kvadr(0.96, 0.56, 0.06, 0, 1.5, 0, '#2f6f9f'), kvadr(0.88, 0.48, 0.065, 0, 1.5, 0, '#e9f3f6'), ...[1, -1].flatMap((s) => [barva(new THREE.IcosahedronGeometry(0.17, 1).scale(1.35, 0.75, 0.12).translate(-0.05, 1.5, s * 0.035), '#c9702f'), barva(new THREE.ConeGeometry(0.13, 0.2, 3).rotateZ(Math.PI / 2).scale(1, 1, 0.12).translate(0.23, 1.5, s * 0.035), '#c9702f')]),
  barva(new THREE.CylinderGeometry(0.17, 0.13, 0.3, 9).translate(0.95, 0.15, 0.1), '#c0483a'), kvadr(0.42, 0.06, 0.34, 1.6, 0.42, 0, '#5d7a4a'), tyc([1.42, 0, -0.14], [1.78, 0.42, 0.14], 0.02, '#4a4f55'), tyc([1.78, 0, -0.14], [1.42, 0.42, 0.14], 0.02, '#4a4f55'));

export class Rybareni {
  readonly skupina = new THREE.Group();
  constructor(private s: { mapa: Mapa; nabidka: Nabidka; nakup: Nakup; pamet: Pamet; hry: PanelHer; ui: Rozhrani }) {
    const { mapa, nabidka } = s; this.skupina.add(dil(slep(...data.mista.map((m) => stanoviste().applyMatrix4(new THREE.Matrix4().makeRotationY(m.u).setPosition(m.x, mapa.vyska(m.x, m.z) - 0.05, m.z))))));
    for (const m of data.mista) nabidka.mista.push({ x: m.x, z: m.z, r: 3.6, text: T.chytat, udelej: () => this.chytej() });
  }
  chytej() {
    const { nakup, hry, ui, pamet } = this.s; if (!nakup.ma('prut')) { ui.hlaska(T.bezPrutu, 5); return; }
    let zprava = ''; hry.otevri(data.popisHry, () => { if (zprava) ui.hlaska(zprava, 5); }, (navic) => { const n = navic as { id: string; cm: number } | undefined; if (!n) return; const co = zapis(pamet, n.id, n.cm); if (co) zprava = T[co].replace('{jmeno}', RYBY.find((r) => r.id === n.id)!.jmeno).replace('{cm}', String(n.cm)).replace('{kolik}', String(Object.keys(ulovky(pamet)).length)).replace('{z}', String(RYBY.length)); });
  }
  obnov(oko: THREE.Vector3) { this.skupina.visible = data.mista.some((m) => Math.hypot(m.x - oko.x, m.z - oko.z) < 260); }
}

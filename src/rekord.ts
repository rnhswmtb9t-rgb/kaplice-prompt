// Rekord plácku za poštou: měří skoky na kole, nejdelší si pamatuje a píše ho křídou na tabuli. K tomu cedule stánku a oheň v sudu.
import * as THREE from 'three';
import data from '../data/plac.json';
import type { Mapa } from './mapa';
import { spolecne } from './svetlo';
import { barva, slep } from './tvary';
import { sklad } from './sklad';

const KLIC = 'kaplice-rekord-plac';
const cislo = (m: number) => m.toFixed(1).replace('.', ',');

// Obdélník s textem na plátně, předek míří k +z
export function tabule(w: number, v: number, kresli: (c: CanvasRenderingContext2D, W: number, V: number) => void) {
  const platno = document.createElement('canvas'); platno.width = 256; platno.height = Math.round(256 * v / w); const c = platno.getContext('2d')!;
  const t = new THREE.CanvasTexture(platno); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, v), new THREE.MeshLambertMaterial({ map: t }));
  const prekresli = () => { kresli(c, platno.width, platno.height); t.needsUpdate = true; }; prekresli(); return { m, prekresli };
}
export class RekordPlacu {
  readonly skupina = new THREE.Group(); nej = 0; private krida: () => void; private plamen: THREE.Mesh; private stred: THREE.Vector3;
  constructor(mapa: Mapa) {
    try { this.nej = Math.max(0, Math.min(99, Number(sklad.getItem(KLIC)) || 0)); } catch { /* soukromý režim */ }
    const pis = (c: CanvasRenderingContext2D, W: number, V: number, pozadi: string, barva: string, radky: string[]) => {
      c.fillStyle = pozadi; c.fillRect(0, 0, W, V); c.fillStyle = barva; c.textAlign = 'center'; c.textBaseline = 'middle';
      radky.forEach((r, i) => { let v = V / radky.length * 0.72; do c.font = `bold ${v}px "Comic Sans MS", "Chalkboard SE", sans-serif`; while (c.measureText(r).width > W * 0.92 && (v -= 2) > 8); c.fillText(r, W / 2, V * (i + 0.5) / radky.length); });
    };
    const dej = (t: { m: THREE.Mesh; prekresli: () => void }, k: { x: number; sever: number; vyska: number; uhel: number }) => { t.m.position.set(k.x, mapa.vyska(k.x, -k.sever) + k.vyska, -k.sever); t.m.rotation.y = k.uhel; this.skupina.add(t.m); return t; };
    const T = data.tabule, R = dej(tabule(1.9, 1.1, (c, W, V) => { pis(c, W, V, '#2c3a33', '#f1efe6', [T.nadpis, this.nej ? `${cislo(this.nej)} m` : T.prazdna]); c.strokeStyle = '#a97b4f'; c.lineWidth = 12; c.strokeRect(0, 0, W, V); }), T); this.krida = R.prekresli;
    dej(tabule(1.5, 0.62, (c, W, V) => pis(c, W, V, '#c79d6b', '#3a2a1c', data.stanek.radky)), data.stanek);
    // Oheň: pár kuželů, které svítí samy a v noci se kývou
    const g = slep(...[[0, 0, 0.2, 0.95, '#ff8a2c'], [0.13, 0.05, 0.13, 0.62, '#ffb23c'], [-0.12, 0.07, 0.12, 0.7, '#ff6a24'], [0.02, -0.14, 0.11, 0.5, '#ffd860']].map(([x, z, r, v, c]) => barva(new THREE.ConeGeometry(r as number, v as number, 5).translate(x as number, (v as number) / 2, z as number), c as string))); this.plamen = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true }));
    const o = data.ohen, y = mapa.vyska(o.x, -o.sever) + 0.8; this.plamen.position.set(o.x, y, -o.sever); this.stred = this.plamen.position.clone(); this.skupina.add(this.plamen);
    const zar = new THREE.Mesh(new THREE.CircleGeometry(6.5, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff8a2c', transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, map: zare() })); zar.position.set(0, -0.74, 0); this.plamen.add(zar);
  }
  // Skok na plácku skončil. Vrátí text hlášky.
  skok(metru: number): { text: string; rekord: boolean } {
    const m = Math.round(metru * 10) / 10, rekord = m > this.nej;
    if (rekord) { this.nej = m; this.krida(); try { sklad.setItem(KLIC, String(m)); } catch { /* soukromý režim */ } }
    return { rekord, text: (rekord ? data.novyRekord : data.skok).replace('{kolik}', cislo(m)).replace('{nej}', cislo(this.nej)) };
  }
  obnov(oko: THREE.Vector3) {
    const d = Math.hypot(oko.x - this.stred.x, oko.z - this.stred.z), t = spolecne.uCas.value; this.skupina.visible = d < 130; this.plamen.visible = spolecne.uNoc.value > 0.25;
    if (this.skupina.visible) { this.plamen.scale.set(1 + Math.sin(t * 9) * 0.08, 1 + Math.sin(t * 13) * 0.18 + Math.sin(t * 7.3) * 0.12, 1 + Math.cos(t * 11) * 0.08); this.plamen.rotation.y = t * 1.7; }
  }
}
// Měkké kolečko světla na zemi
function zare() {
  const p = document.createElement('canvas'); p.width = p.height = 64; const c = p.getContext('2d')!, g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.5, '#777'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(p);
}

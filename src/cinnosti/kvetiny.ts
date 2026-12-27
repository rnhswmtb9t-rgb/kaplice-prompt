// Pěstování: do květináče se zasadí semínko, zalévá se a roste podle skutečných hodin, i když se zrovna nehraje.
import * as THREE from 'three';
import texty from '../../data/mistnosti-texty.json';
import type { Cinnost } from '../mistnost';
import { barva, dil, kvadr, slep } from '../tvary';
import { valec } from '../napoje';
import { zblunk } from '../zvuky';
import { vyber, type Vyrobce } from './zakladni';

interface Rostlina { druh: string; faze: number; zalito: number }      // zalito = kdy se naposledy zalila (0 = má žízeň)
type T3 = THREE.BufferGeometry;
const ZEL = ['#6f9a55', '#5f8a4a', '#86ad62'], kv = (x: number, y: number, z: number, r: number, hex: string, stred: string, n = 8): T3[] => [...Array.from({ length: n }, (_, i) => barva(new THREE.IcosahedronGeometry(r * 0.5, 0).scale(1, 1, 0.4).translate(Math.cos(i / n * 6.28) * r, y + Math.sin(i / n * 6.28) * r, z).translate(x, 0, 0), hex)), barva(new THREE.IcosahedronGeometry(r * 0.62, 1).scale(1, 1, 0.55).translate(x, y, z), stred)];
export function tvarRostliny(druh: string, faze: number): T3 {
  const list = (y: number, u: number, d = 0.2) => barva(new THREE.IcosahedronGeometry(d, 0).scale(1, 0.16, 0.5).translate(d * 0.9, 0, 0).rotateZ(0.4).rotateY(u).translate(0, y, 0), ZEL[Math.floor(y * 10) % 3]), k: T3[] = [valec(0.24, 0.17, 0.34, 0, '#b9653f', 10), valec(0.26, 0.26, 0.06, 0.3, '#a5552f', 10), valec(0.21, 0.21, 0.02, 0.345, '#4a382a', 10)];
  if (faze === 0) return slep(...k, ...[0, 1, 2].map((i) => barva(new THREE.IcosahedronGeometry(0.035, 0).translate(Math.cos(i * 2.1) * 0.08, 0.37, Math.sin(i * 2.1) * 0.08), '#6a523c')));
  if (druh === 'kaktus') { const v = 0.12 + faze * 0.14; k.push(barva(new THREE.CapsuleGeometry(0.06 + faze * 0.018, v, 4, 9).translate(0, 0.4 + v / 2, 0), '#4f8a52')); if (faze > 2) for (const s of [-1, 1]) k.push(barva(new THREE.CapsuleGeometry(0.045, 0.16, 3, 7).translate(s * 0.2, 0.68 + s * 0.05, 0), '#5a9a5c'), barva(new THREE.CapsuleGeometry(0.04, 0.09, 3, 6).rotateZ(Math.PI / 2).translate(s * 0.13, 0.6 + s * 0.05, 0), '#5a9a5c')); if (faze > 3) k.push(...kv(0, 0.98, 0.02, 0.075, '#e0607f', '#ffd75a', 7)); return slep(...k); }
  const vyska = [0, 0.16, 0.36, 0.62, druh === 'slunecnice' ? 1.05 : 0.68][faze], n = druh === 'tulipan' ? 1 : druh === 'kopretina' ? 3 : 1;
  for (let j = 0; j < n; j++) { const x = (j - (n - 1) / 2) * 0.13, v = vyska * (1 - (j % 2) * 0.16); k.push(kvadr(0.035, v, 0.035, x, 0.35 + v / 2, 0, ZEL[1])); if (faze === 3) k.push(barva(new THREE.IcosahedronGeometry(0.07, 0).scale(0.8, 1.25, 0.8).translate(x, 0.37 + v, 0), druh === 'slunecnice' ? '#8fae4a' : druh === 'tulipan' ? '#b9506a' : '#dfe6c8')); if (faze > 3) k.push(...(druh === 'slunecnice' ? kv(x, 0.4 + v, 0.04, 0.17, '#f5b92a', '#5a3a22', 12) : druh === 'kopretina' ? kv(x, 0.38 + v, 0.03, 0.085, '#fffaf0', '#f0b92a', 9) : [barva(new THREE.CylinderGeometry(0.1, 0.06, 0.17, 6).translate(x, 0.42 + v, 0), '#d8405f'), ...[0, 1, 2].map((i) => barva(new THREE.ConeGeometry(0.05, 0.1, 4).translate(x + Math.cos(i * 2.1) * 0.055, 0.54 + v, Math.sin(i * 2.1) * 0.055), '#e8607a'))])); }
  for (let i = 0; i < faze * 2; i++) k.push(list(0.4 + i * vyska * 0.13, i * 2.4, 0.08 + faze * 0.022)); return slep(...k);
}
export const kvetinac: Vyrobce = (m, vlastni) => {
  const d = { ...texty.kvetinac, ...vlastni } as Cinnost, S = d.seminka as Record<string, { semeno: string; kvetina: string; jmeno: string }>, klic = `kvet-${d.cislo}`, cist = (): Rostlina | null => { const r = m.s.pamet.vem<Rostlina[]>(klic, [])[0]; return r && S[r.druh] && Number.isFinite(r.faze) ? r : null; }, uloz = (r: Rostlina | null) => m.s.pamet.dej(klic, r ? [r] : []);
  let r = cist(), kus: THREE.Mesh | null = null, nakresleno = '', dopad = 0; const [mx, my, mz] = d.misto as number[], kapky = Array.from({ length: 7 }, () => { const k = dil(slep(barva(new THREE.IcosahedronGeometry(0.035, 0), '#8fd0ea'))); k.visible = false; m.pridej(k, mx, my, mz); return k; });
  const kresli = () => { const co = r ? `${r.druh}${r.faze}` : 'nic'; if (co === nakresleno) return; nakresleno = co; if (kus) { kus.removeFromParent(); kus.geometry.dispose(); } kus = dil(tvarRostliny(r?.druh ?? 'slunecnice', r?.faze ?? 0)); m.pridej(kus, mx, my, mz); };
  // Od posledního zalití uplynul čas: rostlina povyrostla a má zase žízeň.
  const dospej = () => { if (r && r.zalito && Date.now() - r.zalito > d.doba * 1000) { r.faze = Math.min(4, r.faze + 1); r.zalito = 0; uloz(r); } kresli(); }; dospej();
  return {
    text: () => (!r ? d.text : r.faze > 3 ? d.utrhnout.replace('{co}', S[r.druh].jmeno) : r.zalito ? d.roste : d.zalit), vstup: () => { r = cist(); dospej(); },
    udelej: () => {
      if (!r) { const mam = Object.entries(S).filter(([, s]) => m.s.nakup.ma(s.semeno)); if (!mam.length) { m.hlaska(d.bezSeminek, 5); return; } m.otazka(d.kdo, d.coZasadit, [...mam.map(([druh, s]) => ({ text: s.jmeno, udelej: () => { m.zavriRozhovor(); m.s.nakup.uber(s.semeno); r = { druh, faze: 0, zalito: 0 }; uloz(r); m.hlaska(d.zasazeno, 5); kresli(); } })), { text: d.nic, udelej: () => m.zavriRozhovor() }]); return; }
      if (r.faze > 3) { const s = S[r.druh]; m.s.nakup.pridej(s.kvetina); m.hlaska(d.utrzeno.replace('{co}', s.jmeno), 6); m.rekni(d.kdo, d.pochvala); r = null; uloz(null); kresli(); m.s.vibruj(30); return; }
      if (r.zalito) { const s = Math.max(1, Math.ceil(d.doba - (Date.now() - r.zalito) / 1000)); m.hlaska(vyber(d.cekej as string[]).replace('{kolik}', String(s)), 4); return; }
      r.zalito = Date.now(); uloz(r); dopad = 1.2; m.zvuk(zblunk); m.hlaska(vyber(d.zalito as string[]), 4);
    },
    obnov: (dt) => { dospej(); dopad = Math.max(0, dopad - dt); kapky.forEach((k, i) => { const f = (dopad * 2.2 + i / 7) % 1; k.visible = dopad > 0; k.position.set(mx + Math.sin(i * 2.4) * 0.13, my + 0.4 + f * 0.9, mz + Math.cos(i * 2.4) * 0.13); }); },
  };
};

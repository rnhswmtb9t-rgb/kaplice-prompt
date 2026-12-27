// Kostel: zapálení svíčky. Svíčky zůstávají hořet podle skutečných hodin, i když hráč odejde.
import * as THREE from 'three';
import { barva, dil, slep } from '../tvary';
import { valec } from '../napoje';
import { tonVarhan } from '../zvuky';
import { vyber, type Vyrobce } from './zakladni';

const KLIC = 'svicky', PLAMEN = new THREE.MeshBasicMaterial({ color: '#ffd27a', fog: false }), JADRO = new THREE.IcosahedronGeometry(0.045, 1).scale(0.7, 1.7, 0.7);
export const svicka: Vyrobce = (m, d) => {
  const [sx, sy, sz] = d.misto as number[], N = 14, hori = () => m.s.pamet.vem<number[]>(KLIC, []).filter((t) => Number.isFinite(t) && Date.now() - t < d.doba * 1000 && t <= Date.now()), kde = (i: number) => [sx + (i % 7 - 3) * 0.165, sz + (Math.floor(i / 7) - 0.5) * 0.2] as const; let t = 0, dalsi = 0;
  const svice = Array.from({ length: N }, (_, i) => { const [x, z] = kde(i), telo = dil(slep(valec(0.032, 0.036, 0.16 + (i * 5 % 4) * 0.025, 0, '#f6efdc', 8), barva(new THREE.CylinderGeometry(0.05, 0.05, 0.015, 9), '#b9984a'))), p = new THREE.Mesh(JADRO, PLAMEN); m.pridej(telo, x, sy, z); m.pridej(p, x, sy + 0.23 + (i * 5 % 4) * 0.025, z); return { telo, p }; });
  // Pár svíček hoří vždycky, zapálili je lidé před námi.
  const ukaz = () => { const n = Math.min(N, d.vzdy + hori().length); svice.forEach((s, i) => { s.telo.visible = s.p.visible = (i * 5) % N < n; }); }; ukaz();
  return {
    vstup: ukaz, udelej: () => { m.s.pamet.dej(KLIC, [...hori(), Date.now()].slice(-N)); ukaz(); [0, 4, 7].forEach((n, i) => m.zvuk(() => tonVarhan(n, i * 0.35, 2.4, 0.35))); m.hlaska(vyber(d.vety as string[]), 5.5); },
    obnov: (dt) => { t += dt; if ((dalsi -= dt) < 0) { dalsi = 5; ukaz(); } svice.forEach(({ p }, i) => { p.scale.set(1, 1 + Math.sin(t * 7 + i * 1.7) * 0.12 + Math.sin(t * 13 + i) * 0.06, 1); p.rotation.z = Math.sin(t * 3 + i * 2) * 0.08; }); },
  };
};

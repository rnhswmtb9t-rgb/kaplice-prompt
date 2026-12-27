// Malování: co hráč nakreslí, visí na stěně (nebo zůstane na školní tabuli) i příště.
import * as THREE from 'three';
import { barva, dil, slep } from '../tvary';
import { cink } from '../zvuky';
import { vyber, type Vyrobce } from './zakladni';

export const obraz: Vyrobce = (m, d) => {
  const mista = d.mista as [number, number, number, number, number][], plochy: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshLambertMaterial>[] = []; let dila: string[] = m.s.pamet.vem<string[]>(d.klic, []).filter((q) => typeof q === 'string' && q.startsWith('data:image/jpeg')).slice(0, mista.length);
  const povesit = (i: number) => {
    let p = plochy[i]; const [x, y, z, w, u] = mista[i], v = w * 0.75; if (!dila[i]) return;
    if (!p) { p = plochy[i] = new THREE.Mesh(new THREE.PlaneGeometry(w, v), new THREE.MeshLambertMaterial({ color: '#fff' })); const o = new THREE.Group(), r = 0.06; p.position.z = 0.022; o.add(p); if (d.ram) o.add(dil(slep(barva(new THREE.BoxGeometry(w + r * 2, v + r * 2, 0.04), d.ram)))); m.pridej(o, x, y, z, u * Math.PI / 180); }
    const o = new Image(); o.onload = () => { const t = new THREE.Texture(o); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; p.material.map?.dispose(); p.material.map = t; p.material.needsUpdate = true; }; o.src = dila[i];
  };
  dila.forEach((_, i) => povesit(i));
  return { udelej: () => { if (d.kdo && d.pokyn) m.rekni(d.kdo, vyber(d.pokyn as string[])); m.hra({ hra: 'kresleni', nadpis: d.nadpis, barva: d.barva, hned: true, data: { ...d.data, ...(mista.length === 1 && dila[0] && { puvodni: dila[0] }) } }, (v) => { if (typeof v?.navic !== 'string') return; dila = [v.navic, ...dila].slice(0, mista.length); const ok = m.s.pamet.dej(d.klic, dila); dila.forEach((_, i) => povesit(i)); m.zvuk(cink); m.hlaska(ok ? d.hotovo : d.docasne, 4.5); if (d.kdo) m.rekni(d.kdo, vyber(d.pochvala as string[]), 5); }); } };
};

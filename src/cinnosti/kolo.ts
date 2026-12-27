// Dílna v KŘÍŽKU: přelakovat kolo a přidat díly. Kolo na stojanu ukazuje, jak zrovna vypadá.
import * as THREE from 'three';
import { DILY } from '../kolo';
import { modelKola, vJednom } from '../tvary';
import { fotkaTvaru } from '../zbozi';
import { cvak, svist, zvonek } from '../zvuky';
import { vyber, type Vyrobce } from './zakladni';

export const kolo: Vyrobce = (m, d) => {
  const { kolo: uprava } = m.s.venku, [sx, sy, sz, su] = d.stojan as number[]; let ukazka: THREE.Object3D | null = null, otoc = 0;
  const kresli = () => { if (ukazka) { ukazka.removeFromParent(); ukazka.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); }); } ukazka = m.pridej(modelKola(uprava.vybava.ram, uprava.vybava.dily).skupina, sx, sy, sz, su * Math.PI / 180); }, obrazek = (ram: string, dily: string[]) => fotkaTvaru(`kolo-${ram}-${dily.join()}`, () => vJednom(modelKola(ram, dily).skupina), m.s.venku.kreslic, 1.2);
  const hotovo = (t: string[]) => { kresli(); otoc = 1; m.s.vibruj(40); m.rekni(d.kdo, vyber(t)); };
  const barvy = () => m.vyberZ(d.nadpis, d.barvy.map(([hex, jmeno]: [string, string]) => ({ id: hex, jmeno, cena: hex === uprava.vybava.ram ? 0 : d.cena, tl: hex === uprava.vybava.ram ? d.mas : d.lakovat, obrazek: obrazek(hex, []), udelej: () => { if (hex === uprava.vybava.ram || !m.zaplat(d.cena)) return; m.zavri(); m.zvuk(svist); uprava.zmen({ ram: hex }); hotovo(d.nalakovano); } })));
  const dily = () => m.vyberZ(d.nadpisDily, DILY.map((id) => { const ma = uprava.vybava.dily.includes(id), [jmeno, cena] = d.dily[id] as [string, number]; return { id, jmeno, cena: ma ? 0 : cena, tl: ma ? d.sundat : d.pridat, obrazek: obrazek(uprava.vybava.ram, [id]), udelej: () => { if (!ma && !m.zaplat(cena)) return; m.zavri(); m.zvuk(id === 'zvonek' && !ma ? zvonek : cvak); uprava.zmen({ dily: DILY.filter((q) => (q === id ? !ma : uprava.vybava.dily.includes(q))) }); hotovo(ma ? d.sundano : d.pridano); } }; }));
  return { udelej: barvy, vstup: kresli, dalsi: [{ x: d.dilyMisto[0], z: d.dilyMisto[1], text: () => d.textDily, udelej: dily }], obnov: (dt) => { if (!ukazka || otoc <= 0) return; otoc = Math.max(0, otoc - dt / 1.6); ukazka.rotation.y = su * Math.PI / 180 + (1 - Math.cos(otoc * Math.PI)) * Math.PI; } };
};

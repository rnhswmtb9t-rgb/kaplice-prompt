// Lakování auta a motorky v BARVÁCH A OMÍTKÁCH.
import type { CoLakovat } from '../lak';
import { modelMotorky } from '../stroje';
import { modelAuta, vJednom } from '../tvary';
import { fotkaTvaru } from '../zbozi';
import { svist } from '../zvuky';
import { vyber, type Vyrobce } from './zakladni';

export const lak: Vyrobce = (m, d) => {
  const { lak: uprava, kreslic } = m.s.venku;
  const paleta = (co: CoLakovat) => m.vyberZ(d.nadpis[co], d.barvy.map(([hex, jmeno]: [string, string]) => { const mas = hex === uprava.barvy[co]; return { id: hex, jmeno, cena: mas ? 0 : d.cena, tl: mas ? d.mas : d.lakovat, obrazek: fotkaTvaru(`${co}-${hex}`, () => vJednom((co === 'auto' ? modelAuta(hex) : modelMotorky(hex)).skupina), kreslic, 0.9), udelej: () => { if (mas) return; m.zavri(); m.zvuk(svist); uprava.zmen(co, hex); m.s.vibruj(40); m.rekni(d.kdo, vyber(d.hotovo)); } }; }));
  return { udelej: () => paleta('auto'), dalsi: [{ x: d.motorka[0], z: d.motorka[1], text: () => d.textMotorka, udelej: () => paleta('motorka') }] };
};

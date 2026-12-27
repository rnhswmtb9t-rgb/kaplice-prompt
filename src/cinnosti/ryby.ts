// Úlovková kniha v rybářských potřebách: co se už chytilo, jak to bylo velké a odměna za celou sbírku.
import { RYBY, ulovky } from '../rybareni';
import { cink } from '../zvuky';
import type { Vyrobce } from './zakladni';

export const ulovkovaKniha: Vyrobce = (m, d) => ({ udelej: () => {
  const u = ulovky(m.s.pamet), mam = RYBY.filter((r) => u[r.id]), radky = RYBY.map((r) => (u[r.id] ? d.radek.replace('{jmeno}', r.jmeno).replace('{cm}', String(u[r.id])) : d.prazdny)), pul = Math.ceil(radky.length / 2);
  if (mam.length === RYBY.length && !m.s.pamet.vem('ryby-hotovo', false)) { m.s.pamet.dej('ryby-hotovo', true); m.s.prusvih.vydelej(d.odmena); m.zvuk(cink); m.s.vibruj(60); m.otazka(d.kdo, d.hotovo.replace('{kolik}', String(d.odmena)), [{ text: d.diky, udelej: () => m.zavriRozhovor() }]); return; }
  m.s.hry.kniha(d.nadpis, [d.uvod.replace('{kolik}', String(mam.length)).replace('{z}', String(RYBY.length)) + '\n\n' + radky.slice(0, pul).join('\n'), radky.slice(pul).join('\n') + '\n\n' + d.zaver], d.barva);
} });

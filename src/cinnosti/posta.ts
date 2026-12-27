// Pošta: lístek s číslem a fronta, která se nehýbe. A balíky, které je potřeba někam dovézt.
import { cedulka } from '../pokoj';
import type { Zakazka } from '../zakazky';
import { pip, razitko } from '../zvuky';
import { vyber, type Vyrobce } from './zakladni';

export const fronta: Vyrobce = (m, d) => {
  const [tx, ty, tz] = d.tabule as number[]; let mam = '', t = 0, i = 0, naRade = false, hotovo = false, mesh = cedulka(d.start, 1.5, 0.55, '#1c2026', '#ff7a3c'); m.pridej(mesh, tx, ty, tz);
  const ukaz = (text: string) => { const n = cedulka(text, 1.5, 0.55, '#1c2026', '#ff7a3c'); n.position.copy(mesh.position); mesh.removeFromParent(); mesh.geometry.dispose(); m.pokoj.skupina.add(n); mesh = n; m.zvuk(() => pip()); };
  return {
    text: () => (mam ? null : d.text), udelej: () => { mam = d.listek; t = 0; i = 0; m.zvuk(razitko); m.hlaska(d.vzato, 5); }, vstup: () => { if (hotovo) { hotovo = naRade = false; mam = ''; ukaz(d.start); } }, ven: () => { if (mam && !hotovo) { mam = ''; naRade = false; m.hlaska(d.propadl, 4); ukaz(d.start); } },
    obnov: (dt) => { if (!mam || naRade || m.s.ui.otevreno) return; t += dt; const k = d.kroky[i]; if (!k || t < k[0]) return; i++; ukaz(k[1]); if (k[2]) m.rekni(k[3], k[2], 4); if (i === d.kroky.length) { naRade = true; m.s.vibruj(60); m.hlaska(d.jsiNaRade, 5); } },
    dalsi: [{ ...d.okenko, text: () => (hotovo ? null : d.okenko.text), udelej: () => { if (!naRade) { m.otazka(d.kdo, vyber(mam ? d.jesteNe : d.bezListku), [{ text: d.dobre, udelej: () => m.zavriRozhovor() }]); return; } m.otazka(d.kdo, d.konecne, [{ text: d.prevzit, udelej: () => { m.zavriRozhovor(); hotovo = true; m.zvuk(razitko); m.s.nakup.pridej('pohled'); m.s.prusvih.vydelej(d.odmena); m.hlaska(d.prevzato, 6); } }]); } }],
  };
};
// Zakázka ve městě: vybere se náhodná (ne dvakrát stejná po sobě) a po odchodu ven se jede.
export const zakazka: Vyrobce = (m, d) => {
  let minule = -1; const seznam = d.zakazky as (Zakazka & { rec: string })[];
  return { udelej: () => {
    const { zakazky, mise } = m.s.venku; if (zakazky.bezi) { m.otazka(d.kdo, d.uzMas.replace('{co}', zakazky.bezi.nazev), [{ text: d.dobre, udelej: () => m.zavriRozhovor() }]); return; } if (mise.bezi) return; let i = minule; while (i === minule) i = Math.floor(Math.random() * seznam.length); minule = i; const z = seznam[i];
    m.otazka(d.kdo, z.rec, [{ text: d.beru, udelej: () => { m.zavriRozhovor(); zakazky.zacni(z); m.hlaska(d.vyraz, 5.5); } }, { text: d.ne, udelej: () => { m.zavriRozhovor(); m.rekni(d.kdo, d.skoda); } }]);
  } };
};

// Policie a radnice: pokuta předem, vtipná cela, razítkovací bludiště a výhled z věže.
import { bouch, cink, razitko } from '../zvuky';
import { cedulka } from '../pokoj';
import { vyber, type Vyrobce } from './zakladni';

// Zaplatit dopředu a chvíli mít od strážníka klid
export const pokuta: Vyrobce = (m, d) => ({ udelej: () => m.otazka(d.kdo, vyber(d.uvod), [{ text: d.plati.replace('{kolik}', String(d.cena)), udelej: () => { m.zavriRozhovor(); if (!m.zaplat(d.cena)) return; m.s.prusvih.odpust(d.klid); m.zvuk(razitko); m.rekni(d.kdo, d.dik); m.hlaska(d.hotovo, 6); } }, { text: d.ne, udelej: () => m.zavriRozhovor() }]) });

// Cela na „pět minut“: hodiny na zdi ale běží rychleji. Dokud běží, ven se nejde.
export const cela: Vyrobce = (m, d) => {
  const [x0, z0, x1, z1] = d.cela as number[], [tx, ty, tz] = d.hodiny as number[]; let t = -1, i = 0, mesh = cedulka('5:00', 0.9, 0.36, '#1c2026', '#ff7a3c'), text = '5:00'; m.pridej(mesh, tx, ty, tz); const { stred } = m.pokoj;
  const ukaz = (q: string) => { if (q === text) return; text = q; const n = cedulka(q, 0.9, 0.36, '#1c2026', '#ff7a3c'); n.position.copy(mesh.position); mesh.removeFromParent(); mesh.geometry.dispose(); m.pokoj.skupina.add(n); mesh = n; }, kam = (x: number, z: number, u: number) => { m.s.h.postav(stred.x + x, 400.05, stred.z + z); m.s.h.natoceni = u; };
  const pust = () => { t = -1; ukaz('5:00'); kam(d.ven[0], d.ven[1], 0); };
  return {
    text: () => (t < 0 ? d.text : null), vstup: () => { if (t >= 0) pust(); }, ven: () => { t = -1; ukaz('5:00'); }, smiVen: () => t < 0,
    udelej: () => m.otazka(d.kdo, vyber(d.uvod), [{ text: d.jdu, udelej: () => { m.zavriRozhovor(); t = 0; i = 0; kam((x0 + x1) / 2, (z0 + z1) / 2, Math.PI); m.zvuk(bouch); m.s.vibruj(80); m.hlaska(d.zavreno, 5); } }, { text: d.ne, udelej: () => m.zavriRozhovor() }]),
    obnov: (dt) => {
      if (t < 0 || m.s.ui.otevreno) return; t += dt; const p = m.pokoj.uvnitr(m.s.h.poloha), x = Math.max(x0, Math.min(x1, p.x)), z = Math.max(z0, Math.min(z1, p.z)); if (x !== p.x || z !== p.z) kam(x, z, m.s.h.natoceni); const zb = Math.max(0, 300 * (1 - t / d.doba)); ukaz(`${Math.floor(zb / 60)}:${String(Math.floor(zb % 60 / 10) * 10).padStart(2, '0')}`);
      const v = d.vety[i]; if (v && t > (i + 0.35) * d.doba / d.vety.length) { i++; m.rekni(v[0], v[1], 3.8); } if (t > d.doba) { pust(); m.zvuk(cink); m.s.vibruj(40); m.s.prusvih.vydelej(d.odmena); m.hlaska(d.konec, 6); }
    },
  };
};
// Bludiště razítek: formulář se nosí od okénka k okénku, každé pošle někam jinam.
export const razitka: Vyrobce = (m, d) => {
  const okna = d.okna as { x: number; z: number; w?: number; otoc?: number; kdo: string; jmeno: string }[]; let cesta: number[] = [], ma = 0, cas = -1; const nech = () => m.zavriRozhovor(), ok = [{ text: d.dobre, udelej: nech }];
  const okno = (i: number) => {
    const o = okna[i]; if (cas < 0) { m.otazka(o.kdo, vyber(d.bez), ok); return; }
    if (i !== cesta[ma]) { m.otazka(o.kdo, vyber(d.spatne as string[]).replace('{kam}', okna[cesta[ma]].jmeno), ok); m.s.vibruj(30); return; }
    ma++; m.zvuk(razitko); m.s.vibruj(40); const hotovo = ma === cesta.length; m.otazka(o.kdo, hotovo ? d.posledni : vyber(d.dalsi as string[]).replace('{kam}', okna[cesta[ma]].jmeno), ok); m.hlaska(d.mam.replace('{kolik}', String(ma)).replace('{z}', String(cesta.length)), 4);
  };
  return {
    text: () => (cas < 0 ? d.text : ma === cesta.length ? d.odevzdat : d.kamTed), ven: () => { if (cas >= 0) m.hlaska(d.propadl, 4); cas = -1; }, obnov: (dt) => { if (cas >= 0 && !m.s.ui.otevreno) cas += dt; },
    udelej: () => {
      if (cas < 0) { cesta = [0, 1, 2, 3].sort(() => Math.random() - 0.5); cesta.push(cesta[0]); ma = 0; cas = 0; m.otazka(d.kdo, d.formular.replace('{kam}', okna[cesta[0]].jmeno), ok); return; }
      if (ma < cesta.length) { m.otazka(d.kdo, d.nahoda.replace('{kam}', okna[cesta[ma]].jmeno), ok); return; }
      const rychle = cas < d.limit, kolik = d.odmena + (rychle ? d.bonus : 0), s = Math.round(cas); cas = -1; m.zvuk(razitko); m.s.nakup.pridej('potvrzeni'); m.s.prusvih.vydelej(kolik); m.otazka(d.kdo, (rychle ? d.rychle : d.pomalu).replace('{cas}', String(s)).replace('{kolik}', String(kolik)), ok);
    },
    dalsi: okna.map((o, i) => ({ ...o, text: () => o.jmeno, udelej: () => okno(i) })),
  };
};
// Výhled z věže: místo místnosti se kreslí město z ochozu.
export const vyhled: Vyrobce = (m, d) => ({ udelej: () => { m.hlaska(d.rada, 6); m.s.venku.vyhled({ x: d.oko[0], y: d.oko[1], z: d.oko[2], uhel: d.oko[3], text: d.dolu }); } });

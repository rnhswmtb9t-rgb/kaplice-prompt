// Drobné služby: hodinář přenastaví čas ve městě, banka hlídá úspory.
import { cink, cvak } from '../zvuky';
import { vyber, type Vyrobce } from './zakladni';

// Nařízení hodin: změní denní dobu venku.
export const cas: Vyrobce = (m, d) => ({ udelej: () => m.otazka(d.kdo, vyber(d.uvod as string[]), [...(d.casy as [string, number, string][]).map(([text, h, veta]) => ({ text, udelej: () => { m.zavriRozhovor(); m.zvuk(cvak); m.s.vibruj(30); m.s.nastavHodinu(h); m.rekni(d.kdo, veta, 5); } })), { text: d.konec, udelej: () => m.zavriRozhovor() }]) });
// Spoření: uložené mince pomalu přibývají (i když se nehraje), nejvýš na dvojnásobek vkladu.
export const sporeni: Vyrobce = (m, d) => {
  const { pamet, prusvih } = m.s, stav = () => { const u = pamet.vem<{ vklad: number; od: number }>('sporeni', { vklad: 0, od: 0 }), vklad = Math.max(0, Math.floor(Number(u.vklad) || 0)), hodin = Math.max(0, (Date.now() - (Number(u.od) || Date.now())) / 3.6e6); return { vklad, urok: Math.min(vklad, Math.floor(vklad * d.urok * hodin)) }; }, t = (s: string, o: Record<string, number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(o[k] ?? ''));
  const uloz = (kolik: number) => { m.zavriRozhovor(); const s = stav(); if (s.vklad + kolik > d.nejvic) { m.rekni(d.kdo, d.plno, 5); return; } if (!m.zaplat(kolik)) return; pamet.dej('sporeni', { vklad: s.vklad + s.urok + kolik, od: Date.now() }); m.rekni(d.kdo, vyber(d.vlozeno as string[]), 5); };
  const vyber1 = () => { const s = stav(); m.zavriRozhovor(); pamet.dej('sporeni', { vklad: 0, od: 0 }); prusvih.vydelej(s.vklad + s.urok); m.zvuk(cink); m.rekni(d.kdo, t(d.vybrano, { kolik: s.vklad + s.urok, urok: s.urok }), 5); };
  return { udelej: () => { const s = stav(); m.otazka(d.kdo, s.vklad ? t(d.mas, { vklad: s.vklad, urok: s.urok }) : d.nic, [...(d.castky as number[]).map((k) => ({ text: t(d.vlozit, { kolik: k }), udelej: () => uloz(k) })), ...(s.vklad ? [{ text: t(d.vybrat, { kolik: s.vklad + s.urok }), udelej: vyber1 }] : []), { text: d.konec, udelej: () => m.zavriRozhovor() }]); } };
};

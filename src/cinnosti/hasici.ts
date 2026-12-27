// Hasičská tyč: po žebříku na plošinu a pak svist dolů.
import { svist, tuk } from '../zvuky';
import { vyber, type Vyrobce } from './zakladni';

export const tyc: Vyrobce = (m, d) => {
  const [tx, tz] = d.tyc as number[], V = d.vyska as number; let stav: 'dole' | 'leze' | 'nahore' | 'jede' = 'dole', t = 0, kolik = 0; const kam = (x: number, y: number, z: number, u: number) => { const { stred } = m.pokoj; m.s.h.postav(stred.x + x, 400.02 + y, stred.z + z); m.s.h.natoceni = u; };
  return {
    text: () => (stav === 'dole' ? d.text : null), udelej: () => { stav = 'leze'; t = 0; }, bezi: () => stav === 'leze' || stav === 'jede', vstup: () => { stav = 'dole'; }, ven: () => { stav = 'dole'; },
    dalsi: [{ x: tx, z: tz, r: 2.6, text: () => (stav === 'nahore' ? d.sjet : null), udelej: () => { stav = 'jede'; t = 0; m.zvuk(svist); } }],
    obnov: (dt) => {
      if (stav === 'dole') return; t += dt; const { h, postava } = m.s;
      if (stav === 'leze') { const k = Math.min(1, t / 1.5); kam(d.x, k * V, d.zebrikZ, 0); if (Math.floor(t * 5) !== Math.floor((t - dt) * 5)) m.zvuk(() => tuk(0.3)); if (k >= 1) { kam(d.x, V + 0.05, d.zebrikZ - 0.85, 0); stav = 'nahore'; } return; }
      if (stav === 'nahore') { if (h.poloha.y < 400 + V - 0.5) stav = 'dole'; return; }      // kdo spadne z plošiny, je zase dole
      const k = Math.min(1, t / 0.85); kam(tx + 0.28, V * (1 - k * k), tz, Math.PI / 2 + k * 5); postava.telo.rotation.z = 0; if (k < 1) return; kam(tx + 0.6, 0.05, tz, Math.PI / 2); stav = 'dole'; kolik++; m.s.vibruj(60); m.zvuk(() => tuk(1)); m.rekni(d.kdo, kolik === 3 ? d.potreti : vyber(d.vety)); if (kolik === 3) m.s.prusvih.vydelej(d.odmena);
    },
  };
};

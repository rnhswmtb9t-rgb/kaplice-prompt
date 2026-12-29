// Trezor: točí se kolečkem a u správného čísla to tiše cvakne. Tři čísla po sobě ho otevřou.
import { cink, cvak, navijak } from '../zvuky';
import { box, cara, hvezdPodle, INK, kruh, psat, sekund, ZELENA, ZLUTA } from './kresba';
import type { Vyrob } from './panel';

const N = 40;
export const trezor: Vyrob = (api) => {
  const d = api.data as { cas: number; konec: string; pozde: string; rady: string[]; prahy: number[] }, kod: number[] = []; while (kod.length < 3) { const n = 3 + Math.floor(Math.random() * 34); if (kod.every((k) => Math.abs(k - n) > 6)) kod.push(n); }
  let uhel = 0, i = 0, drzi = 0, minule: number | null = null, S = { x: 0, y: 0 }, cas = 0, chvej = 0, posledni = 0; const cislo = () => ((Math.round(-uhel / (Math.PI * 2) * N) % N) + N) % N; api.rada(d.rady[0]);
  return {
    get kod() { return kod[i]; }, get cislo() { return cislo(); }, nastav(n: number) { uhel = -n / N * Math.PI * 2; }, get kde() { return S; },
    dole(x: number, y: number) { minule = Math.atan2(y - S.y, x - S.x); }, nahoru() { minule = null; },
    tah(x: number, y: number) { if (minule === null) return; const a = Math.atan2(y - S.y, x - S.x), r = Math.atan2(Math.sin(a - minule), Math.cos(a - minule)); uhel += r; minule = a; },
    kresli(g, W, H, dt) {
      cas += dt; const c = cislo(), D = Math.abs(c - kod[i]), bl = Math.min(D, N - D); if (c !== posledni) { posledni = c; if (bl === 0) { api.hraj(cvak); api.vibruj(45); chvej = 1; } else { api.hraj(navijak); if (bl < 3) chvej = 0.35; } } chvej = Math.max(0, chvej - dt * 2); drzi = bl === 0 ? drzi + dt : 0;
      if (drzi > 0.8) { drzi = 0; i++; api.hraj(cink); api.vibruj(70); if (i >= 3) { api.konec(hvezdPodle(-cas, d.prahy.map((q) => -q)), d.konec.replace('{cas}', sekund(cas)), undefined, cas); return; } api.rada(d.rady[i]); } if (cas > d.cas) { api.konec(0, d.pozde); return; } api.stav(`${i}/3 · ${Math.ceil(d.cas - cas)} s`);
      const r = Math.min(W * 0.36, H * 0.34), x = W / 2 + Math.sin(cas * 70) * chvej * 3, y = H * 0.52; S = { x, y }; const s = Math.min(W - 24, H - 12, r * 2.9); box(g, W / 2 - s / 2, y - s / 2, s, s, 26, '#5f6c78', INK, 5); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) kruh(g, W / 2 + a * s * 0.43, y + b * s * 0.43, 9, '#8d9aa6', INK, 3); kruh(g, x, y, r * 1.12, '#3c4650', INK, 4); g.save(); g.translate(x, y); g.rotate(uhel); kruh(g, 0, 0, r, '#d9d6cc', INK, 3);
      for (let n = 0; n < N; n++) { const a = n / N * Math.PI * 2 - Math.PI / 2; cara(g, [[Math.cos(a) * r * 0.97, Math.sin(a) * r * 0.97], [Math.cos(a) * r * (n % 5 ? 0.9 : 0.84), Math.sin(a) * r * (n % 5 ? 0.9 : 0.84)]], INK, n % 5 ? 2 : 4); if (n % 5 === 0) { g.save(); g.rotate(n / N * Math.PI * 2); psat(g, String(n), 0, -r * 0.7, r * 0.17); g.restore(); } } kruh(g, 0, 0, r * 0.42, '#2c2d33', INK, 3); for (let k = 0; k < 8; k++) { g.rotate(Math.PI / 4); box(g, -4, -r * 0.42, 8, r * 0.16, 3, '#5c6166'); } g.restore();
      g.beginPath(); g.moveTo(x, y - r * 0.98); g.lineTo(x - 13, y - r * 1.24); g.lineTo(x + 13, y - r * 1.24); g.closePath(); g.fillStyle = ZLUTA; g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); if (drzi > 0) { g.beginPath(); g.arc(x, y, r * 1.06, -Math.PI / 2, -Math.PI / 2 + drzi / 0.8 * Math.PI * 2); g.strokeStyle = ZELENA; g.lineWidth = 10; g.stroke(); } for (let k = 0; k < 3; k++) kruh(g, W / 2 + (k - 1) * 34, y + s * 0.44, 10, k < i ? '#7fd08a' : '#2c2d33', INK, 3); psat(g, String(c), x, y, r * 0.3, '#fff');
    },
  } as ReturnType<Vyrob>;
};

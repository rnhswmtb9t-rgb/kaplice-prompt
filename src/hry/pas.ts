// Kontrola na běžícím pásu: zboží jede kolem a hráč klepne jen na vadné kusy. Dobré se musí nechat projet.
import { cink, tuk } from '../zvuky';
import { box, CERVENA, hvezdPodle, INK, kruh, mez, PAPIR, psat, vyber, ZELENA, type G } from './kresba';
import type { Vyrob } from './panel';

interface Kus { x: number; rada: number; vada: string; barva: string; pryc: number; vy: number; u: number; hotovo: boolean }
interface Data { zbozi: 'lahev' | 'plechovka' | 'sklenice'; barvy: string[]; vady: Record<string, string>; kusu: number; prahy: number[]; konec: string; rada: string; dobre: string[]; spatne: string; uteklo: string; stitek: string }

// Tvary zboží, počátek je dole uprostřed, výška 1. Vada: vicko (chybí), stitek (nakřivo), malo (nedolito), promackle, naopak.
const kresliKus = (g: G, d: Data, k: Kus, M: number) => {
  const { vada } = k, sklo = d.zbozi === 'lahev', w = (sklo ? 0.36 : d.zbozi === 'sklenice' ? 0.56 : 0.5) * M, h = (sklo ? 0.7 : 0.72) * M, hladina = vada === 'malo' ? 0.42 : 0.9;
  g.save(); if (vada === 'naopak') { g.translate(0, -h - 0.1 * M); g.rotate(Math.PI); }
  if (d.zbozi === 'plechovka') { g.beginPath(); g.moveTo(-w / 2, 0); if (vada === 'promackle') { g.lineTo(-w * 0.18, -h * 0.5); } g.lineTo(-w / 2, -h); g.lineTo(w / 2, -h); if (vada === 'promackle') g.lineTo(w * 0.3, -h * 0.55); g.lineTo(w / 2, 0); g.closePath(); g.fillStyle = k.barva; g.fill(); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke(); box(g, -w / 2 - 1, -4, w + 2, 6, 3, '#c9ced2', INK, 2); }
  else {
    const obrys = () => { g.beginPath(); if (sklo) { g.moveTo(-w / 2, 0); g.lineTo(-w / 2, -h * 0.72); g.quadraticCurveTo(-w / 2, -h * 0.95, -w * 0.2, -h); g.lineTo(-w * 0.2, -h - 0.16 * M); g.lineTo(w * 0.2, -h - 0.16 * M); g.lineTo(w * 0.2, -h); g.quadraticCurveTo(w / 2, -h * 0.95, w / 2, -h * 0.72); g.lineTo(w / 2, 0); } else g.roundRect(-w / 2, -h, w, h, 8); g.closePath(); };
    obrys(); g.fillStyle = 'rgba(226,240,242,.95)'; g.fill(); g.save(); g.clip(); g.fillStyle = k.barva; g.fillRect(-w / 2, -h * hladina, w, h * hladina); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-w * 0.38, -h, w * 0.13, h); g.restore(); obrys(); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke();
  }
  if (vada !== 'vicko') { if (d.zbozi === 'plechovka') box(g, -w / 2 - 1, -h - 3, w + 2, 7, 3, '#dfe3e6', INK, 2); else if (sklo) box(g, -w * 0.27, -h - 0.22 * M, w * 0.54, 0.1 * M, 3, '#d8483a', INK, 2); else box(g, -w * 0.54, -h - 0.1 * M, w * 1.08, 0.13 * M, 4, '#d8483a', INK, 2); }
  g.save(); g.translate(0, -h * 0.4); if (vada === 'stitek') { g.translate(w * 0.06, 0); g.rotate(0.55); } if (vada !== 'promackle') { box(g, -w * 0.42, -h * 0.19, w * 0.84, h * 0.38, 4, PAPIR, INK, 1.5); g.font = '800 20px system-ui, sans-serif'; const mm = Math.min(h * 0.01, w * 0.72 / g.measureText(d.stitek).width); g.scale(mm, mm); psat(g, d.stitek, 0, 1, 20, k.barva); } g.restore(); g.restore();
};

export const pas: Vyrob = (api) => {
  const d = api.data as Data, vady = Object.keys(d.vady), kusy: Kus[] = []; let vydano = 0, za = 0.4, body = 0, chyb = 0, posun = 0, hlaska = '', hl = 0, zle = false, t = 0, vadnych = 0, M = 90; api.rada(d.rada);
  // Vadných je přesná třetina, jen v náhodném pořadí po trojicích.
  let trojice: boolean[] = []; const dalsi = () => { if (!trojice.length) { trojice = [false, false, false]; trojice[Math.floor(Math.random() * 3)] = true; } return trojice.pop()!; };
  const rekni = (s: string, spatne: boolean) => { hlaska = s; hl = 1.1; zle = spatne; }, Y = (rada: number, H: number) => H * (rada ? 0.93 : 0.5) - 14;
  let H0 = 300, W0 = 300;
  return {
    get vadny() { const k = kusy.find((q) => q.vada && !q.hotovo && q.x > 30 && q.x < W0 - 30); return k ? { x: k.x, y: Y(k.rada, H0) - M * 0.4 } : null; },
    dole(x: number, y: number) {
      const k = kusy.filter((q) => !q.hotovo && Math.abs(q.x - x) < M * 0.42 && y < Y(q.rada, H0) + 16 && y > Y(q.rada, H0) - M * 1.15).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0]; if (!k) return;
      k.hotovo = true; k.pryc = 0.001; k.vy = -M * 5; if (k.vada) { body++; rekni(d.vady[k.vada], false); api.hraj(cink); api.vibruj(15); } else { chyb++; rekni(d.spatne, true); api.hraj(() => tuk(0.8)); api.vibruj(50); }
    },
    kresli(g, W, H, dt) {
      W0 = W; H0 = H; t += dt; hl -= dt; M = mez(H * 0.34, 60, 135); const v = W * 0.2 * (1 + t * 0.022) + 26; posun += v * dt; za -= dt;
      if (za <= 0 && vydano < d.kusu) { const zla = dalsi(); if (zla) vadnych++; kusy.push({ x: -M * 0.4, rada: vydano % 2, vada: zla ? vyber(vady) : '', barva: vyber(d.barvy), pryc: 0, vy: 0, u: 0, hotovo: false }); vydano++; za = M * 0.92 / v / 1.25; }
      for (const k of kusy) { if (k.pryc) { k.pryc += dt; k.vy += M * 16 * dt; } else k.x += v * dt; if (!k.hotovo && k.x > W + M * 0.4) { k.hotovo = true; if (k.vada) { rekni(d.uteklo, true); api.vibruj(30); } } }
      for (let i = kusy.length - 1; i >= 0; i--) if (kusy[i].x > W + M || kusy[i].pryc > 1.2) kusy.splice(i, 1);
      const skore = Math.max(0, body - chyb); api.stav(`${skore} · zbývá ${d.kusu - vydano}`);
      if (vydano >= d.kusu && !kusy.length) { api.konec(hvezdPodle(skore / Math.max(1, vadnych), d.prahy), d.konec.replace('{kolik}', String(body)).replace('{z}', String(vadnych)).replace('{chyb}', String(chyb)), undefined, body - chyb); return; }
      for (const rada of [0, 1]) { const y = Y(rada, H); box(g, -10, y, W + 20, 18, 6, '#4a4f57', INK, 2.5); for (let x = (posun % 26) - 26; x < W + 26; x += 26) { g.fillStyle = '#6b727c'; g.fillRect(x, y + 3, 4, 12); } for (let x = 20; x < W; x += 54) kruh(g, x, y + 24, 7, '#8a9098', INK, 2); }
      for (const k of kusy) { g.save(); g.translate(k.x, Y(k.rada, H) + (k.pryc ? k.pryc * (k.vy + -M * 0.6) * 0.5 : 0)); if (k.pryc) { g.rotate(k.pryc * 4); g.globalAlpha = mez(1.2 - k.pryc, 0, 1); } kresliKus(g, d, k, M); g.restore(); if (k.pryc && k.pryc < 0.5) psat(g, k.vada ? '✓' : '✗', k.x, Y(k.rada, H) - M * 1.02, 30, k.vada ? ZELENA : CERVENA); }
      if (hl > 0) { g.globalAlpha = mez(hl * 2.5, 0, 1); g.font = '800 20px system-ui'; const w = Math.min(W - 16, g.measureText(hlaska).width + 34); box(g, W / 2 - w / 2, 6, w, 34, 12, PAPIR, zle ? CERVENA : ZELENA, 3); psat(g, hlaska, W / 2, 24, 20, zle ? '#a8342c' : '#2c6a35', 'center', w - 20); g.globalAlpha = 1; }
    },
  } as ReturnType<Vyrob>;
};

// Prší s mariášovými kartami: sedma = ber dvě, eso = stojíš, svršek mění barvu. Vyhrává, kdo se první zbaví karet.
import { cink, tuk } from '../zvuky';
import { box, CERVENA, INK, kruh, mez, PAPIR, psat, vyber, zamichej, ZELENA, type G } from './kresba';
import type { Vyrob } from './panel';

interface Karta { b: number; h: number }
const BARVY = ['srdce', 'kule', 'listy', 'žaludy'], HEX = ['#c8402f', '#e0a020', '#4f8a3f', '#8a5a2f'], HODNOTY = ['7', '8', '9', '10', 'S', 'M', 'K', 'E'];
function znak(g: G, b: number, x: number, y: number, r: number) {
  g.save(); g.translate(x, y); g.fillStyle = HEX[b]; g.strokeStyle = INK; g.lineWidth = Math.max(1, r * 0.1); g.beginPath();
  if (b === 0) { g.moveTo(0, r * 0.9); g.bezierCurveTo(-r * 1.5, -r * 0.2, -r * 0.6, -r * 1.2, 0, -r * 0.4); g.bezierCurveTo(r * 0.6, -r * 1.2, r * 1.5, -r * 0.2, 0, r * 0.9); } else if (b === 1) g.arc(0, 0, r * 0.82, 0, 7); else if (b === 2) { g.moveTo(0, -r); g.bezierCurveTo(r * 1.2, -r * 0.2, r * 0.8, r * 0.7, 0, r * 0.5); g.bezierCurveTo(-r * 0.8, r * 0.7, -r * 1.2, -r * 0.2, 0, -r); } else { g.ellipse(0, r * 0.2, r * 0.55, r * 0.75, 0, 0, 7); }
  g.fill(); g.stroke(); if (b === 1) kruh(g, 0, 0, r * 0.36, '#c8402f'); if (b === 2) { g.beginPath(); g.moveTo(0, r * 0.4); g.lineTo(0, r); g.stroke(); } if (b === 3) { g.beginPath(); g.ellipse(0, -r * 0.4, r * 0.62, r * 0.36, 0, 0, 7); g.fillStyle = '#4f8a3f'; g.fill(); g.stroke(); } g.restore();
}
const karta = (g: G, k: Karta | null, x: number, y: number, w: number, svit = '') => { const h = w * 1.5; box(g, x, y, w, h, w * 0.12, k ? PAPIR : '#a8342c', svit || INK, svit ? 4 : 2); if (!k) { box(g, x + w * 0.12, y + w * 0.12, w * 0.76, h - w * 0.24, w * 0.08, '#c9604a'); return; } psat(g, HODNOTY[k.h], x + w * 0.24, y + w * 0.26, w * 0.34, HEX[k.b]); znak(g, k.b, x + w / 2, y + h * 0.58, w * 0.27); };

export const karty: Vyrob = (api) => {
  const d = api.data as { souper: string; vyhra: string[]; prohra: string[]; reci: string[]; naTahu: string; bere: string; stoji: string; barva: string; musi: string; neni: string };
  let balik = zamichej(BARVY.flatMap((_, b) => HODNOTY.map((__, h) => ({ b, h })))), ja = balik.splice(0, 4), on = balik.splice(0, 4), hozene = [balik.splice(balik.findIndex((k) => ![0, 5, 7].includes(k.h)), 1)[0]], barva = hozene[0].b, trest = 0, stop = false, naTahu = true, ceka = 0, vyberBarvy = false, mista: { x: number; y: number; w: number; h: number; k: Karta }[] = [], bal = { x: 0, y: 0, w: 1, h: 1 }, konec = false, zprava = '', tah = 0;
  const vrch = () => hozene[hozene.length - 1], jde = (k: Karta) => (trest ? k.h === 0 : stop ? k.h === 7 : k.h === 5 || k.b === barva || k.h === vrch().h);
  const lizni = (kam: Karta[], n: number) => { for (let i = 0; i < n; i++) { if (!balik.length) { const v = hozene.pop()!; balik = zamichej(hozene); hozene = [v]; } const k = balik.pop(); if (k) kam.push(k); } api.hraj(() => tuk(0.4)); };
  const hod = (kdo: Karta[], k: Karta) => { kdo.splice(kdo.indexOf(k), 1); hozene.push(k); barva = k.b; trest = k.h === 0 ? trest + 2 : 0; stop = k.h === 7; api.hraj(cink); api.vibruj(10); };
  const preved = (muj: boolean) => { naTahu = muj; ceka = 0.95; tah++; }, vyhodnot = () => { if (konec) return true; if (!ja.length) { konec = true; api.konec(on.length >= 4 ? 3 : 2, vyber(d.vyhra)); return true; } if (!on.length) { konec = true; api.konec(ja.length <= 2 ? 1 : 0, vyber(d.prohra)); return true; } return false; };
  const souper = () => { const m = on.filter(jde), k = m.find((q) => q.h !== 5) ?? m[0]; if (k) { hod(on, k); if (k.h === 5) { barva = [0, 1, 2, 3].sort((a, b) => on.filter((q) => q.b === b).length - on.filter((q) => q.b === a).length)[0]; zprava = `${d.souper}: ${BARVY[barva]}!`; } else zprava = on.length === 1 ? 'Mám poslední!' : tah % 4 === 1 ? vyber(d.reci) : ''; } else if (trest) { lizni(on, trest); zprava = d.bere.replace('{kolik}', String(trest)); trest = 0; } else if (stop) { stop = false; zprava = d.stoji; } else { lizni(on, 1); zprava = ''; } if (!vyhodnot()) preved(true); };
  const vezmi = () => { if (!naTahu || vyberBarvy || ceka > 0) return; if (trest) { lizni(ja, trest); trest = 0; } else if (stop) stop = false; else lizni(ja, 1); preved(false); };
  return {
    get stav() { return { ja, on, naTahu, vyberBarvy, ceka, jde, mista, bal }; },
    dole(x: number, y: number) { if (!naTahu || ceka > 0 || vyberBarvy) return; const q = [...mista].reverse().find((m) => x > m.x && x < m.x + m.w && y > m.y && y < m.y + m.h); if (q) { if (!jde(q.k)) { api.vibruj(40); zprava = trest ? d.musi.replace('{kolik}', String(trest)) : d.neni; return; } zprava = ''; hod(ja, q.k); if (vyhodnot()) return; if (q.k.h === 5) { vyberBarvy = true; api.volby(BARVY.map((t, i) => ({ text: t, udelej: () => { barva = i; vyberBarvy = false; api.volby([]); preved(false); } }))); return; } preved(false); return; } if (x > bal.x && x < bal.x + bal.w && y > bal.y && y < bal.y + bal.h) vezmi(); },
    kresli(g, W, H, dt) {
      ceka -= dt; if (!naTahu && ceka <= 0 && !vyberBarvy) souper(); if (konec) return; api.stav(`${ja.length} : ${on.length}`); api.rada(vyberBarvy ? d.barva : zprava || (naTahu ? (trest ? d.musi.replace('{kolik}', String(trest)) : stop ? d.stoji : d.naTahu) : `${d.souper} přemýšlí…`));
      box(g, 6, 2, W - 12, H - 6, 24, '#3f6b4a', '#7a5134', 7); const nizka = H < 300, w = nizka ? H * 0.2 : mez(Math.min(W * 0.17, H * 0.15), 44, 84), r = (n: number, sirka: number) => Math.min(w * 1.08, (sirka - w) / Math.max(1, n - 1)), rs = r(on.length, W * 0.6) * 0.6; on.forEach((_, i) => karta(g, null, W / 2 - ((on.length - 1) * rs + w * 0.75) / 2 + i * rs, 12, w * 0.75)); if (!nizka) psat(g, d.souper, W / 2, 12 + w * 1.13 + 15, 16, '#fff');
      const my = nizka ? H * 0.36 : H * 0.4 - w * 0.4; bal = { x: W / 2 - w * 1.35, y: my, w: w * 1.1, h: w * 1.65 }; for (let i = 0; i < 3; i++) karta(g, null, bal.x + i * 3, bal.y - i * 3, w * 1.1); karta(g, vrch(), W / 2 + w * 0.2, my, w * 1.1); if (vrch().h === 5) { kruh(g, W / 2 + w * 1.85, my + w * 0.8, w * 0.42, PAPIR, INK); znak(g, barva, W / 2 + w * 1.85, my + w * 0.8, w * 0.26); }
      const naRadek = !nizka && ja.length > 8 ? Math.ceil(ja.length / 2) : ja.length; mista = ja.map((k, i) => { const ra = Math.floor(i / naRadek), n = Math.min(naRadek, ja.length - ra * naRadek), o = r(n, W - 36); return { k, x: W / 2 - ((n - 1) * o + w) / 2 + (i % naRadek) * o, y: H - w * 1.5 - 12 - (ja.length > naRadek ? (1 - ra) * w * 0.95 : 0), w, h: w * 1.5 }; }); for (const m of mista) karta(g, m.k, m.x, m.y - (naTahu && ceka <= 0 && jde(m.k) ? 8 : 0), w, naTahu && ceka <= 0 && jde(m.k) ? '#ffc928' : ''); if (naTahu && ceka <= 0 && !ja.some(jde)) psat(g, trest ? `ber ${trest}` : stop ? 'stojím' : 'lízni', bal.x + bal.w / 2, bal.y + bal.h / 2, w * 0.3, '#fff');
      if (zprava && (zprava === d.neni)) kruh(g, W - 26, 26, 8, CERVENA); else if (naTahu) kruh(g, W - 26, 26, 8, ZELENA);
    },
  } as ReturnType<Vyrob>;
};

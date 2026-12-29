// Zkouška místností postavených z data/mistnosti: všude se dá dojít, každá činnost má tlačítko a nic nerozbije, minihry jdou dohrát.
import { readdirSync, readFileSync } from 'node:fs';
const SLOZKA = new URL('../data/mistnosti/', import.meta.url);
export const MISTNOSTI = readdirSync(SLOZKA).filter((f) => f.endsWith('.json')).sort().map((f) => ({ id: f.replace('.json', ''), ...JSON.parse(readFileSync(new URL(f, SLOZKA))) }));
export const POCET = Math.max(1, Math.ceil(MISTNOSTI.length / 3));      // kolik částí zkoušky, v každé nejvýš tři místnosti
export const cast = (n) => MISTNOSTI.filter((_, i) => i % POCET === n - 1);

// Projde místnost po čtvrtmetrech od dveří a řekne, na která místa s tlačítkem se nedá dojít.
const DOSAH = () => {
  const { fyzika, vnitrky, h } = hra, p = vnitrky.uvnitr.pokoj, K = 0.25, byl = new Set(), fronta = [[Math.round(p.dvere / K), Math.round((p.h / 2 - 1.1) / K)]]; byl.add(fronta[0].join()); void h;
  while (fronta.length) { const [i, j] = fronta.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = (i + a) * K, z = (j + b) * K, k = `${i + a},${j + b}`; if (byl.has(k) || Math.abs(x) > p.s / 2 - 0.3 || Math.abs(z) > p.h / 2 - 0.3 || !fyzika.jeVolno(p.stred.x + x, 400.05, p.stred.z + z)) continue; byl.add(k); fronta.push([i + a, j + b]); } }
  const pole = [...byl].map((k) => k.split(',').map((n) => n * K)), blizko = (m) => pole.filter(([x, z]) => { const dx = x - m.x, dz = z - m.z, u = m.otoc ?? 0, a = dx * Math.cos(u) - dz * Math.sin(u), b = dx * Math.sin(u) + dz * Math.cos(u); return Math.hypot(Math.max(0, Math.abs(a) - (m.w ?? 0) / 2), b) / m.r < 0.95; }).length;
  return { poli: pole.length, ven: p.mista.map((m, i) => ({ i, t: m.text(), x: m.x, z: m.z, n: blizko(m) })).filter((m) => !m.n && !(m.z < -1 && vnitrky.uvnitr.umi.some(({ d }) => d.co === 'tyc') && m.t === null)).map((m) => `${m.t ?? '–'} [${m.x}, ${m.z}]`) };
};
// Automatický hráč: zná správnou odpověď a hru zrychleně dohraje. Vrací hvězdy.
const HRAC = ([jak, popis]) => {
  const H = hra.vnitrky.hry, W = () => document.querySelector('#hra-deska').clientWidth, V = () => document.querySelector('#hra-deska').clientHeight, tl = () => [...document.querySelectorAll('#hra-volby button')]; let pred = null;
  if (popis.hned !== true) document.querySelector('#hra-karta button.hlavni').click(); const b0 = H.bezi; if (!b0) return { chyba: 'nezačala' }; let krok = 0.03, trik = 0; H.snimek(0.01);
  for (let i = 0; i < 26000 && H.bezi === b0; i++) {
    const b = b0, sted = (q) => [q.x + q.w / 2, q.y + q.h / 2]; if (jak) switch (popis.hra) {
      case 'trideni': if (i % 12 === 0) b.dole(...sted(b.kos(b.spravny))); break;
      case 'hledani': if (i % 8 === 0 && b.cil) b.dole(b.cil.x, b.cil.y); break;
      case 'rytmus': if (b.ceka && b.chyba < 0.03) b.dole(0, 0); break;
      case 'klavir': if (!b.noty.length) tl()[0].click(); else for (const q of b.noty) if (!q.stav && Math.abs(q.t - b.cas) < 0.05) b.dole(b.stred(q.draha).x, V() - 20); break;
      case 'teplota': if (b.vys < b.cil) b.dole(0, 0); else b.nahoru(0, 0); break;
      case 'kviz': tl().find((e) => e.textContent === b.spravne)?.click(); break;
      case 'pizza': if (b.pece <= 0 && i % 6 === 0 && b.objednavka !== pred) { pred = b.objednavka; for (const [id, n] of pred) for (let k = 0; k < n; k++) b.dole(...sted(b.tlacitka.find((q) => q.id === id))); tl()[1].click(); } break;
      case 'krajeni': if (b.ceka && Math.abs(b.deka - b.chce) < 0.6) b.dole(0, 0); break;
      case 'fotbalek': if (i % 90 === 0) trik = (Math.random() - 0.5) * 0.09; b.posunNa(b.mic.x + trik); break;
      case 'karty': { const s = b.stav; if (s.vyberBarvy) tl()[0]?.click(); else if (s.naTahu && s.ceka <= 0) { const q = s.mista.find((m) => s.ja.includes(m.k) && s.jde(m.k)); if (q) b.dole(q.x + 3, q.y + q.h / 2); else b.dole(...sted(s.bal)); } break; }
      case 'trezor': if (b.kod !== undefined) b.nastav(b.kod); break;
      case 'oblekani': { const q = b.mista.find((m) => m.id === b.dalsi); if (q && i % 8 === 0) b.dole(...sted(q)); break; }
      case 'srouby': if (b.volno && i % 5 === 0) b.dole(b.cil.x, b.cil.y); break;
      case 'ryby': if (b.faze === 'zaber') b.dole(0, 0); else if (b.faze === 'boj') { if (b.napeti < 0.6) b.dole(0, 0); else b.nahoru(0, 0); } break;
      case 'zrak': if (b.ceka) tl()[b.smer]?.click(); break;
      case 'pokladna': if (i % 6 === 0 && b.dalsi) { const m = b.minceNa(b.dalsi); if (m) b.dole(m.x, m.y); } break;
      case 'michani': { const c = b.chybi; if (i % 6 === 0) { if (c >= 0) b.dole(...sted(b.tuba(c))); else if (c === -1) tl()[0].click(); } break; }
      case 'pexeso': if (b.volno && i % 14 === 0) { const a = b.vzate[0], k = b.karty.find((q) => !q.lic && (!a || q.id === a.id)); if (k) b.dole(...sted(k)); } break;
      case 'pas': if (i % 4 === 0 && b.vadny) b.dole(b.vadny.x, b.vadny.y); break;
      case 'zalevani': { const m = b.ziznivy; if (m) b.dole(m.x, m.y); else b.nahoru(0, 0); break; }
      case 'roznos': if (b.ted) b.dole(0, 0); break;
      case 'jerab': { const m = b.kam; if (m !== null) { b.dole(m, 200); b.nahoru(m, 200); } break; }
      case 'vez': if (b.ceka && Math.abs(b.kde) < 0.07) b.dole(0, 0); break;
      case 'skokan': { krok = 0.016; const q = b.nej; if (q && b.naZemi && q.x - b.x < b.rychlost * 0.17 + 0.5) b.dole(0, 0); break; }
      case 'obvod': { const q = b.volno ? b.spatne() : -1; if (q >= 0 && i % 5 === 0) { const m = b.kdeJe(q); b.dole(m.x, m.y); } break; }
      case 'kuzelky': if (b.faze === 0 && !trik) { trik = [0, -1]; for (let a = -0.7; a <= 0.7; a += 0.07) for (let u = -0.16; u <= 0.16; u += 0.02) { const n = b.odhad(a, u); if (n > trik[1]) trik = [a, n, u]; } } else if (b.faze === 0 && Math.abs(b.x - trik[0]) < 0.05) b.dole(0, 0); else if (b.faze === 1 && Math.abs(b.u - trik[2]) < 0.008) { b.dole(0, 0); trik = 0; } break;
      case 'kresleni': if (!trik++) { b.dole(b.kde.x + 40, b.kde.y + 40); b.tah(b.kde.x + 90, b.kde.y + 60); b.nahoru(0, 0); } else tl()[2].click(); break;
    } else if (popis.hra === 'klavir' && !b.noty.length) tl()[0].click(); else if (popis.hra === 'kviz' && i % 90 === 0) tl().find((e) => e.textContent !== b.spravne)?.click(); else if (['oblekani', 'srouby', 'pizza', 'karty', 'kresleni', 'zrak', 'pexeso', 'obvod', 'kuzelky', 'michani'].includes(popis.hra)) return { hvezd: -1, cas: 0 }; else if (popis.hra === 'krajeni' && b.ceka) b.dole(0, 0); else if (popis.hra === 'vez' && b.ceka && Math.abs(b.kde) > 0.9) b.dole(0, 0); else if (popis.hra === 'ryby' && b.faze === 'zaber') b.dole(0, 0);
    if (H.bezi === b0) H.snimek(krok);
  }
  if (H.bezi === b0) return { chyba: 'nedohrála se' }; return { hvezd: document.querySelectorAll('#hra-karta .hvezdy .je').length, text: document.querySelector('#hra-karta p')?.textContent ?? '' };
};
const uklid = (p) => p.evaluate(() => { const v = hra.vnitrky; for (let i = 0; i < 4; i++) { v.hry.zavri(); hra.mise.rozhovor.zavri(); v.uvnitr?.zavri(); } v.uvnitr?.vstan?.(); if (v.vyhled) v.stisk(); });

export async function zkusMistnost(p, over, d) {
  const cekej = (ms) => p.waitForTimeout(ms), r = await p.evaluate(DOSAH); over(!r.ven.length && r.poli > 40, `${d.id}: dojde se ke všem místům ${r.ven.join('; ')}`);
  const texty = JSON.stringify(d); over(!/[„“][^„“]*undefined|NaN/.test(texty), `${d.id}: texty jsou v pořádku`);
  const nema = await p.evaluate(() => { const v = hra.vnitrky.uvnitr; return v.umi.filter(({ d, u }) => !(u.text ? u.text() : d.text)).map(({ d }) => d.co); }); over(!nema.length, `${d.id}: každá činnost má tlačítko ${nema.join(', ')}`);
  // Každé místo s tlačítkem se jednou použije: nic nespadne a něco se stane.
  const kolik = await p.evaluate(() => hra.vnitrky.uvnitr.pokoj.mista.length), ticha = []; await p.evaluate(() => { hra.prusvih.mince = 90; });
  for (let i = 0; i < kolik; i++) {
    const t = await p.evaluate((i) => { const v = hra.vnitrky.uvnitr, m = v.pokoj.mista[i], t = m.text(); if (!t || m.r === 1.1 && /^Posadit/.test(t)) return null; document.getElementById('hlaska').textContent = document.getElementById('bublina').textContent = ''; const pred = document.body.innerText + document.getElementById('hra').hidden; m.udelej(); return { t, pred }; }, i); if (!t) continue; await cekej(90);
    if (await p.evaluate((pred) => document.body.innerText + document.getElementById('hra').hidden === pred && !hra.vnitrky.uvnitr.zaneprazdnen, t.pred)) ticha.push(t.t); await uklid(p); await cekej(30);
  }
  over(!ticha.length, `${d.id}: každé tlačítko něco udělá ${ticha.join('; ')}`); await p.waitForFunction(() => !hra.vnitrky.uvnitr.umi?.some(({ u }) => u.bezi?.()), null, { timeout: 9000 }).catch(() => over(false, `${d.id}: činnost neskončila`)); await uklid(p);
  for (const c of d.cinnosti) for (const popis of c.popis?.hra ? [c.popis] : (c.hry ?? [])) {
    const v = []; for (const jak of [true, false]) { await p.evaluate((q) => hra.vnitrky.hry.otevri(q), popis); v.push(await p.evaluate(HRAC, [jak, popis])); await uklid(p); }
    if (popis.hra === 'fotbalek' && v[1].hvezd >= 3) { await p.evaluate((q) => hra.vnitrky.hry.otevri(q), popis); v[1] = await p.evaluate(HRAC, [false, popis]); await uklid(p); }      // míč se odráží náhodně, jednou se vlastňáky vyhrát dá
    over(!v[0].chyba && v[0].hvezd >= (['karty', 'ryby', 'kresleni'].includes(popis.hra) ? 0 : popis.hra === 'fotbalek' ? 1 : 3), `${d.id}: hra „${popis.nadpis}“ se dá vyhrát (${v[0].chyba ?? `${v[0].hvezd} hvězdy`}) ${v[0].text ?? ''}`); over(!v[1].chyba && v[1].hvezd < (popis.hra === 'fotbalek' ? 3 : 2), `${d.id}: hra „${popis.nadpis}“ se nevyhraje sama (${v[1].chyba ?? v[1].hvezd})`);
  }
  if (d.id === 'krizek') {
    const r = await p.evaluate(() => { hra.prusvih.mince = 50; hra.vnitrky.uvnitr.pokoj.mista.find((q) => /barv|lak/i.test(q.text() ?? '')).udelej(); const b = [...document.querySelectorAll('#regal-zbozi .zbozi')].find((e) => /\d/.test(e.querySelector('small').textContent)), cena = parseInt(b.querySelector('small').textContent); b.querySelector('button').click(); return [cena, 50 - hra.prusvih.mince]; });
    over(r[0] > 0 && r[0] === r[1], `krizek: barva kola se zaplatí jen jednou ${r}`); await uklid(p);
  }
  if (d.id === 'barvy') {
    const r = await p.evaluate(() => { const v = hra.vnitrky, auto = () => hra.jizda.vozy.find((q) => q.typ === 'auto'), pred = auto().model, m = v.uvnitr.pokoj.mista.find((q) => q.text() === 'Přelakovat auto'); hra.prusvih.mince = 50; m.udelej(); [...document.querySelectorAll('button')].filter((q) => q.textContent.includes('Nalakovat'))[2].click(); return { jine: auto().model !== pred, veScene: !!auto().model.skupina.parent && !pred.skupina.parent, stin: hra.jizda.stin.parent === auto().model.skupina, mince: hra.prusvih.mince, pamet: JSON.parse(localStorage.getItem('kaplice-vnitrky')).lak.auto }; });
    over(r.jine && r.veScene && r.stin && r.mince === 30 && r.pamet === '#f0c22e', `barvy: auto jde přelakovat a barva se pamatuje ${JSON.stringify(r)}`); await uklid(p);
  }
}
// Místnosti visí nad mapou vedle sebe a nesmí se překrývat, jinak by se hráč zasekl v cizím stole.
export async function zkusPrekryv(p, over) {
  const zle = await p.evaluate(async () => { const v = hra.vnitrky, k = []; for (const id of [...new Set(['hotelPokoj', 'kino', ...hra.DVERE.map((d) => d.id)])]) { v.vejdiHned(id); const q = v.uvnitr.pokoj; k.push({ id, x: q.stred.x, z: q.stred.z, s: q.s / 2 + 1, h: q.h / 2 + 1 }); } v.venHned(); const zle = []; for (let i = 0; i < k.length; i++) for (let j = 0; j < i; j++) { const a = k[i], b = k[j]; if (Math.abs(a.x - b.x) < a.s + b.s && Math.abs(a.z - b.z) < a.h + b.h && !(a.id === 'hotelPokoj' && b.id === 'hotel')) zle.push(`${a.id}+${b.id}`); } return zle; });
  over(!zle.length, `žádné dvě místnosti se nepřekrývají ${zle.join(', ')}`);
}

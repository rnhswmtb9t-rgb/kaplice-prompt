// Pravidla šipek 501 bez obrazu a zvuku: terč, počítání, rada na zavření a soupeři. Rozměry terče jsou v milimetrech, y roste nahoru.
export const POLE = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
// Kroužky jsou o chlup širší než na skutečném terči, ať se dá trefit i prstem na mobilu.
export const TERC = { stred: 9, bull: 20, t0: 96, t1: 109, d0: 157, d1: 170, okraj: 226 };
export interface Zasah { cislo: number; nas: number; body: number }      // nas = 0 vedle, 1, 2 (dvojka), 3 (trojka); střed terče je dvojka z 25
export interface Bod { x: number; y: number }

const jako = (cislo: number, nas: number): Zasah => ({ cislo, nas, body: cislo * nas });
export function zasah({ x, y }: Bod): Zasah {
  const r = Math.hypot(x, y), T = TERC; if (r <= T.stred) return jako(25, 2); if (r <= T.bull) return jako(25, 1); if (r > T.d1) return jako(0, 0);
  const cislo = POLE[Math.floor((Math.atan2(x, y) / (Math.PI * 2)) * 20 + 20.5) % 20]; return jako(cislo, r >= T.d0 ? 2 : r >= T.t0 && r <= T.t1 ? 3 : 1);
}
// Kam se míří, když chce hráč trefit tohle pole
export function stredPole(cislo: number, nas: number): Bod {
  if (cislo === 25) return nas === 2 ? { x: 0, y: 0 } : { x: 0, y: 14.5 }; const u = (POLE.indexOf(cislo) / 20) * Math.PI * 2, T = TERC, r = nas === 3 ? (T.t0 + T.t1) / 2 : nas === 2 ? (T.d0 + T.d1) / 2 : 133; return { x: Math.sin(u) * r, y: Math.cos(u) * r };
}
export const nazev = (z: Zasah, vedle = 'vedle', stred = 'střed') => (!z.nas ? vedle : z.cislo === 25 ? (z.nas === 2 ? stred : '25') : z.nas === 1 ? String(z.cislo) : `${z.nas}× ${z.cislo}`);

// Síla hodu: −1 slabě, 0 akorát, 1 moc. V zeleném středu letí šipka přesně, slabá spadne níž, silná přistane výš.
export const ZELENA = 0.17;
export const vychyleni = (sila: number) => { const o = Math.abs(sila) - ZELENA; return o <= 0 ? 0 : sila > 0 ? o * 95 : -o * 140; };

// --- jak zavřít: nejsnazší cesta na nulu s tolika šipkami, kolik zbývá ---
const VSE: Zasah[] = [1, 3, 2].flatMap((n) => Array.from({ length: 20 }, (_, i) => jako(20 - i, n))).concat(jako(25, 1), jako(25, 2));
const OBLIBENE = [20, 16, 10, 8, 12, 18, 4, 6, 14, 2, 9, 1, 15, 17, 7, 19, 13, 11, 5, 3], CENA = [0, 1, 2.4, 3], cena = (z: Zasah) => (z.cislo === 25 ? 3.2 : CENA[z.nas] + (20 - z.cislo) * 0.004), cenaKonce = (z: Zasah) => (z.nas === 2 && z.cislo < 25 ? 2 + OBLIBENE.indexOf(z.cislo) * 0.05 : cena(z));
const PAMET = new Map<string, Zasah[] | null>();
export function cesta(zbyva: number, sipek: number, naDvojku: boolean): Zasah[] | null {
  if (zbyva > sipek * 60 || zbyva < 1 || sipek < 1) return null; const klic = `${zbyva}/${sipek}/${naDvojku}`, uz = PAMET.get(klic); if (uz !== undefined) return uz;
  // Méně šipek je vždycky lepší, proto se víc zkouší, jen když to kratší cestou nejde.
  let nej: Zasah[] | null = cesta(zbyva, sipek - 1, naDvojku), kolik = Infinity;
  if (!nej) for (const z of VSE) { const po = zbyva - z.body; if (po < 0) continue; let c: Zasah[] | null = null, n = 0; if (po === 0) { if (naDvojku && z.nas !== 2) continue; c = [z]; n = cenaKonce(z); } else { const dal = cesta(po, sipek - 1, naDvojku); if (dal) { c = [z, ...dal]; n = cena(z) + dal.reduce((s, q, i) => s + (i === dal.length - 1 ? cenaKonce(q) : cena(q)), 0); } } if (c && n < kolik) { nej = c; kolik = n; } }
  PAMET.set(klic, nej); return nej;
}

// --- zápas ---
export interface Clovek { jmeno: string; zbyva: number; sipek: number; kola: number[] }
export type Vysledek = 'dal' | 'kolo' | 'prehoz' | 'vyhra';
export interface Ulozeno { hraci: Clovek[]; kdo: number; naDvojku: boolean }
export class Zapas {
  hraci: Clovek[]; kdo = 0; hody: Zasah[] = []; private pred: number; stav: Vysledek = 'dal'; readonly naDvojku: boolean;
  constructor(jmena: string[], naDvojku: boolean, od = 501) { this.naDvojku = naDvojku; this.hraci = jmena.map((jmeno) => ({ jmeno, zbyva: od, sipek: 0, kola: [] })); this.pred = od; }
  static z(u: Ulozeno) { const q = new Zapas([''], u.naDvojku); q.hraci = u.hraci; q.kdo = u.kdo; q.pred = q.ted.zbyva; return q; }
  get ted() { return this.hraci[this.kdo]; }
  get zbyvaSipek() { return 3 - this.hody.length; }
  // Přehoz (pod nulu, na jedničku nebo konec bez dvojky) smaže celé kolo.
  hod(z: Zasah): Vysledek {
    if (this.stav !== 'dal') return this.stav; const q = this.ted, po = q.zbyva - z.body; q.sipek++; this.hody.push(z);
    if (po < 0 || (this.naDvojku && (po === 1 || (po === 0 && z.nas !== 2)))) { q.zbyva = this.pred; q.kola.push(0); return this.stav = 'prehoz'; }
    q.zbyva = po; if (po === 0) { q.kola.push(this.pred); return this.stav = 'vyhra'; } if (this.hody.length === 3) { q.kola.push(this.pred - po); return this.stav = 'kolo'; } return 'dal';
  }
  dalsi() { if (this.stav === 'vyhra') return; this.kdo = (this.kdo + 1) % this.hraci.length; this.hody = []; this.pred = this.ted.zbyva; this.stav = 'dal'; }
  uloz(): Ulozeno { return { hraci: this.hraci, kdo: this.kdo, naDvojku: this.naDvojku }; }
  prumer(i: number) { const q = this.hraci[i]; return q.sipek ? (q.kola.reduce((a, b) => a + b, 0) / q.sipek) * 3 : 0; }
}

// --- soupeř: vybere pole a kousek se netrefí. rozptyl = jak daleko od cíle mu to lítá (v milimetrech) ---
export function kamMiri(zbyva: number, sipek: number, naDvojku: boolean, rozptyl: number): Zasah {
  const c = cesta(zbyva, sipek, naDvojku); if (c) return c[0]; if (zbyva > 60 + (naDvojku ? 2 : 0)) return rozptyl > 28 ? jako(20, 1) : jako(20, 3);
  for (let n = 20; n > 0; n--) { const po = zbyva - n; if (po >= 2 && po <= 40 && po % 2 === 0) return jako(n, 1); } return jako(Math.min(20, Math.max(1, zbyva - 2)), 1);
}
export const nahodne = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(Math.random() * Math.PI * 2);
export function hodSoupere(zbyva: number, sipek: number, naDvojku: boolean, rozptyl: number): Bod { const z = kamMiri(zbyva, sipek, naDvojku, rozptyl), b = stredPole(z.cislo, z.nas); return { x: b.x + nahodne() * rozptyl, y: b.y + nahodne() * rozptyl }; }

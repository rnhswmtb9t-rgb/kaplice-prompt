// Panel miniher: pravidla, hrací plocha, výsledek s hvězdami a odměna. Samotné hry jsou v souborech vedle.
import './hry.css';
import { cink, fanfara } from '../zvuky';
import { sklad } from '../sklad';

export type Data = Record<string, any>;      // eslint-disable-line @typescript-eslint/no-explicit-any
export interface Volba { text: string; udelej: () => void }
// Co hra dostane k ruce
export interface Api { data: Data; konec: (hvezd: number, text: string, navic?: unknown, vykon?: number) => void; stav: (t: string) => void; rada: (t: string) => void; volby: (v: Volba[], podSebou?: boolean) => void; obrazek: (id: string) => HTMLImageElement; hraj: (f: () => void) => void; vibruj: (ms: number) => void }
export interface Hra { kresli(g: CanvasRenderingContext2D, W: number, H: number, dt: number): void; dole?(x: number, y: number): void; tah?(x: number, y: number): void; nahoru?(x: number, y: number): void }
export type Vyrob = (api: Api) => Hra;
export interface Popis { hra: string; nadpis: string; jak?: string; barva?: string; odmena?: number[]; data?: Data; hned?: boolean }
export interface Vysledek { hvezd: number; navic?: unknown }
interface Svet { zvuky: () => boolean; vibruj: (ms: number) => void; vydelej: (n: number) => void; obrazek: (id: string) => string; pust: () => void; zebricek: (hra: string, nadpis: string, vykon: number) => string }

const ULOZENI = 'kaplice-hry', el = (co: string, id = '', text = '') => { const e = document.createElement(co); if (id) e.id = id; e.textContent = text; return e; };
const T = { konec: 'Konec', hraj: 'Jdeme na to', ne: 'Radši ne', znovu: 'Ještě jednou', staci: 'Stačilo', mince: '+{kolik} mincí', dal: 'Dál', zpet: 'Zpátky', zavri: 'Zavřít', strana: 'strana {a} z {b}' };

export class PanelHer {
  otevreny = false; bezi: Hra | null = null; nej: Record<string, number> = {}; private koren = el('div', 'hra'); private nadpis = el('b'); private pStav = el('span', 'hra-stav'); private deska = el('div', 'hra-deska'); private platno = el('canvas', 'hra-platno') as HTMLCanvasElement; private pRada = el('p', 'hra-rada'); private pVolby = el('div', 'hra-volby'); private karta = el('div', 'hra-karta');
  private g = this.platno.getContext('2d')!; private popis: Popis | null = null; private hotovo: (v: Vysledek | null) => void = () => {}; private poKole: (navic: unknown) => void = () => {}; private vysledek: Vysledek | null = null; private obrazky = new Map<string, HTMLImageElement>(); private prst: number | null = null;
  constructor(private s: Svet, private HRY: Record<string, Vyrob>) {
    try { Object.assign(this.nej, JSON.parse(sklad.getItem(ULOZENI) ?? '{}')); } catch { /* poškozené uložení */ }
    const h = el('header'), k = el('button', 'hra-konec', T.konec), d = el('div', 'hra-dole'); h.append(this.nadpis, this.pStav, k); d.append(this.pRada, this.pVolby); this.deska.append(this.platno, this.karta); this.koren.append(h, this.deska, d); this.koren.hidden = true; document.body.append(this.koren); this.pRada.setAttribute('role', 'status'); k.onclick = () => this.zavri();
    const kde = (e: PointerEvent, co: 'dole' | 'tah' | 'nahoru') => { const r = this.platno.getBoundingClientRect(); this.bezi?.[co]?.(e.clientX - r.left, e.clientY - r.top); }, p = this.platno;
    p.addEventListener('pointerdown', (e) => { e.preventDefault(); if (this.prst !== null && e.isPrimary === false) { kde(e, 'dole'); return; } this.prst = e.pointerId; try { p.setPointerCapture(e.pointerId); } catch { /* zkouška */ } kde(e, 'dole'); }); p.addEventListener('pointermove', (e) => { if (e.pointerId === this.prst) kde(e, 'tah'); });
    for (const u of ['pointerup', 'pointercancel'] as const) p.addEventListener(u, (e) => { if (e.pointerId !== this.prst) return; this.prst = null; kde(e, 'nahoru'); });
  }
  private obrazek(id: string) { let o = this.obrazky.get(id); if (!o) { o = new Image(); o.src = this.s.obrazek(id); this.obrazky.set(id, o); } return o; }

  // hotovo = až se hra zavře, poKole = po každém dohraném kole (třeba každá ulovená ryba)
  otevri(popis: Popis, hotovo: (v: Vysledek | null) => void = () => {}, poKole: (navic: unknown) => void = () => {}) {
    this.s.pust(); this.popis = popis; this.hotovo = hotovo; this.poKole = poKole; this.vysledek = null; this.otevreny = true; this.koren.hidden = false; this.koren.style.setProperty('--hra', popis.barva ?? '#d9c9a4'); this.nadpis.textContent = popis.nadpis; this.cista(); if (popis.hned) { this.hraj(); return; }
    this.ukazKartu(popis.nadpis, popis.jak ?? '', this.nej[popis.hra + popis.nadpis] ?? -1, [{ text: T.hraj, udelej: () => this.hraj() }, { text: T.ne, udelej: () => this.zavri() }]);
  }
  private cista() { this.bezi = null; this.prst = null; this.pStav.textContent = this.pRada.textContent = ''; this.pVolby.replaceChildren(); this.karta.className = ''; this.karta.hidden = true; this.g.setTransform(1, 0, 0, 1, 0, 0); this.g.clearRect(0, 0, this.platno.width, this.platno.height); }
  private hraj() {
    this.cista(); const { s, popis } = this;
    this.bezi = this.HRY[popis!.hra]({ data: popis!.data ?? {}, stav: (t) => { if (this.pStav.textContent !== t) this.pStav.textContent = t; }, rada: (t) => { if (this.pRada.textContent !== t) this.pRada.textContent = t; }, volby: (v, pod = false) => this.volby(v, pod), obrazek: (id) => this.obrazek(id), hraj: (f) => { if (s.zvuky()) f(); }, vibruj: s.vibruj, konec: (h, t, n, v) => this.konec(h, t, n, v) });
  }
  private volby(v: Volba[], pod: boolean) { this.pVolby.className = pod ? 'pod' : ''; this.pVolby.replaceChildren(...v.map((q) => { const b = el('button', '', q.text) as HTMLButtonElement; b.onclick = () => q.udelej(); return b; })); }
  private ukazKartu(nadpis: string, text: string, hvezd: number, volby: Volba[]) {
    const h = el('div'), t = el('div'); h.className = 'hvezdy'; h.setAttribute('role', 'img'); h.setAttribute('aria-label', `${hvezd} ze 3 hvězd`); h.append(...[0, 1, 2].map((i) => { const s = el('i'); s.className = i < hvezd ? 'je' : ''; return s; })); t.className = 'tlacitka'; t.append(...volby.map((v, i) => { const b = el('button', '', v.text) as HTMLButtonElement; if (!i) b.className = 'hlavni'; b.onclick = () => v.udelej(); return b; }));
    this.karta.className = ''; this.karta.replaceChildren(el('h2', '', nadpis), ...(hvezd >= 0 ? [h] : []), el('p', '', text), t); this.karta.hidden = false;
  }
  private konec(hvezd: number, text: string, navic?: unknown, vykon?: number) {
    const zeb = vykon !== undefined && this.popis ? this.s.zebricek(this.popis.hra, this.popis.nadpis, vykon) : '';
    const p = this.popis!, klic = p.hra + p.nadpis; this.vysledek = { hvezd: Math.max(hvezd, this.vysledek?.hvezd ?? 0), navic: navic ?? this.vysledek?.navic }; this.poKole(navic); if (p.hned) { this.zavri(); return; } this.cista();
    const mince = hvezd > 0 ? p.odmena?.[hvezd - 1] ?? 0 : 0; if (mince) this.s.vydelej(mince); if (hvezd > (this.nej[klic] ?? 0)) { this.nej[klic] = hvezd; try { sklad.setItem(ULOZENI, JSON.stringify(this.nej)); } catch { /* soukromý režim */ } }
    if (this.s.zvuky()) (hvezd === 3 ? fanfara : cink)(); this.s.vibruj(30); this.ukazKartu(p.nadpis, text + (mince ? `\n${T.mince.replace('{kolik}', String(mince))}` : '') + (zeb ? `\n${zeb}` : ''), hvezd, [{ text: T.znovu, udelej: () => this.hraj() }, { text: T.staci, udelej: () => this.zavri() }]);
  }
  zavri() { if (!this.otevreny) return; this.cista(); this.otevreny = false; this.koren.hidden = true; const h = this.hotovo; this.hotovo = () => {}; h(this.vysledek); }

  // Čtení: kniha nebo leták s listováním
  kniha(nadpis: string, strany: string[], barva = '#8a6a44') {
    this.s.pust(); this.popis = null; this.hotovo = () => {}; this.vysledek = null; this.otevreny = true; this.koren.hidden = false; this.koren.style.setProperty('--hra', barva); this.nadpis.textContent = nadpis; this.cista(); let i = 0;
    const ukaz = () => { this.ukazKartu(nadpis, strany[i], -1, [...(i < strany.length - 1 ? [{ text: T.dal, udelej: () => { i++; ukaz(); } }] : [{ text: T.zavri, udelej: () => this.zavri() }]), ...(i ? [{ text: T.zpet, udelej: () => { i--; ukaz(); } }] : [])]); this.karta.className = 'kniha'; if (strany.length > 1) this.karta.insertBefore(el('small', '', T.strana.replace('{a}', String(i + 1)).replace('{b}', String(strany.length))), this.karta.lastChild); }; ukaz();
  }

  // Velký obrázek s tlačítky (hotová fotka, nález z koše)
  obrazkem(nadpis: string, url: string, barva: string, volby: Volba[], text = '') {
    this.s.pust(); this.popis = null; this.hotovo = () => {}; this.vysledek = null; this.otevreny = true; this.koren.hidden = false; this.koren.style.setProperty('--hra', barva); this.nadpis.textContent = nadpis; this.cista(); this.ukazKartu(nadpis, text, -1, volby); this.karta.className = 'obrazkem'; const o = document.createElement('img'); o.src = url; o.alt = nadpis; this.karta.insertBefore(o, this.karta.children[1]); if (!text) this.karta.children[2].remove();
  }

  snimek(dt: number) {
    const b = this.bezi; if (!b) return; const r = this.deska, W = r.clientWidth, H = r.clientHeight, k = Math.min(2, devicePixelRatio), p = this.platno; if (p.width !== Math.round(W * k) || p.height !== Math.round(H * k)) { p.width = Math.round(W * k); p.height = Math.round(H * k); }
    this.g.setTransform(k, 0, 0, k, 0, 0); this.g.clearRect(0, 0, W, H); this.g.lineCap = this.g.lineJoin = 'round'; b.kresli(this.g, W, H, dt);
  }
}

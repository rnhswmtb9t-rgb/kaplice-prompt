// Mobil: aplikace Hráči (kdo na telefonu hraje) a Žebříček (srovnání výsledků).
import './ucty.css';
import data from '../data/zebricky.json';
import { online } from './online';
import { hraci, MAX_HRACU, sklad, type Hrac } from './sklad';
import { HLAVNI, hraneHry, jmenoHrace, mistni, napis, vsechnyVykony, vykon, zkontroluj, type Disciplina } from './zebricek';

const TH = data.hraci, TZ = data.texty, BARVY = ['#b5486b', '#2f6f9f', '#c9701a', '#2f7d4f', '#7a4a8f', '#2f8f83'], $ = (id: string) => document.getElementById(id)!;
const el = (co: string, trida = '', text = '') => { const e = document.createElement(co); if (trida) e.className = trida; if (text) e.textContent = text; return e; };
const tl = (text: string, udelej: () => void, trida = '') => { const b = el('button', trida, text) as HTMLButtonElement; b.type = 'button'; b.onclick = udelej; return b; };
const minci = (id: string) => { const m = Number(sklad.cizi(id, 'kaplice-mince') ?? 100); return Number.isFinite(m) ? Math.floor(m) : 0; };
const hvezd = (id: string) => ['mise', 'hry'].reduce((s, d) => s + (vykon(id, HLAVNI.find((q) => q.id === d)!) ?? 0), 0);

// ulozVse = zapíše postup dosavadního hráče, než se hra přepne
export class Ucty {
  private maze: string | null = null; private otevrena = ''; private vsichni = online.zapnuto;
  constructor(private s: { ulozVse: () => void; hlaska: (t: string) => void }) {
    this.uvod(); if (online.zapnuto) { const posli = () => { if (!document.hidden) void online.posli(hraci.ja.id, hraci.ja.jmeno, vsechnyVykony(hraci.ja.id)); }; setTimeout(posli, 5000); setInterval(posli, 15_000); }
  }
  uvod() { $('uvod-hrac').textContent = hraci.ja.jmeno ? TH.kdo.replace('{kdo}', hraci.ja.jmeno) : TH.kdoNikdo; }
  private prepni(id: string) { this.s.ulozVse(); hraci.prepni(id); }

  // Formulář s přezdívkou: buď přejmenuje, nebo přidá hráče
  private formular(popisek: string, hodnota: string, tlacitko: string, krome: string | undefined, hotovo: (jmeno: string) => string | void) {
    const f = el('form', 'prezdivka') as HTMLFormElement, l = el('label', '', popisek), i = el('input') as HTMLInputElement, r = el('div'), b = el('button', 'hlavni', tlacitko) as HTMLButtonElement, z = el('small', '', TH.napoveda);
    i.maxLength = 14; i.value = hodnota; i.autocomplete = 'off'; i.spellcheck = false; i.setAttribute('aria-label', popisek); b.type = 'submit'; z.setAttribute('role', 'status'); r.append(i, b); l.append(r); f.append(l, z); i.oninput = () => { z.textContent = TH.napoveda; z.className = ''; };
    f.onsubmit = (e) => { e.preventDefault(); const v = zkontroluj(i.value, krome), t = v.jmeno ? hotovo(v.jmeno) : v.chyba; z.textContent = t || TH.napoveda; z.className = v.jmeno ? '' : 'chyba'; }; return f;
  }
  otevriHrace() {
    this.uvod(); const kam = $('hraci-obsah'), ja = hraci.ja, karta = (h: Hrac, i: number) => {
      const c = el('section', h.id === ja.id ? 'hrac-karta ja' : 'hrac-karta'), a = el('i', 'avatar', jmenoHrace(h)[0].toUpperCase()), t = el('div'), jm = el('b', '', jmenoHrace(h)), m = minci(h.id), n = hvezd(h.id); a.style.background = BARVY[i % BARVY.length]; a.setAttribute('aria-hidden', 'true');
      t.append(jm, el('small', '', TH.stav.replace('{hvezd}', String(n)).replace('{minci}', String(m)))); c.append(a, t); if (h.id === ja.id) { c.append(el('span', 'ted', TH.ty)); return c; }
      if (this.maze === h.id) c.append(el('p', '', TH.opravdu), tl(TH.ano, () => { void online.smaz(h.id); hraci.smaz(h.id); this.maze = null; this.otevriHrace(); }, 'pozor'), tl(TH.ne, () => { this.maze = null; this.otevriHrace(); }));
      else c.append(tl(TH.hrat, () => this.prepni(h.id), 'hlavni'), tl(TH.smazat, () => { this.maze = h.id; this.otevriHrace(); })); return c;
    };
    const novy = hraci.vsichni.length < MAX_HRACU ? this.formular(TH.novy, '', TH.pridat, undefined, (j) => { const h = hraci.pridej(j); if (h) this.prepni(h.id); }) : el('p', '', TH.plno);
    kam.replaceChildren(el('p', '', online.zapnuto ? `${TH.uvod} ${TH.uvodOnline}` : TH.uvod), ...hraci.vsichni.map(karta), this.formular(TH.prezdivka, ja.jmeno, TH.ulozit, ja.id, (j) => { hraci.prejmenuj(j); this.otevriHrace(); this.s.hlaska(TH.ulozeno); }), novy);
  }

  otevriZebricek() {
    const kam = $('zebricek-obsah'), ja = hraci.ja, prepinac = el('div', 'prepinac'), rada = (d: Disciplina) => {
      const s = el('section', 'zeb'), v = vykon(ja.id, d), b = tl('', () => { this.otevrena = this.otevrena === d.id ? '' : d.id; this.otevriZebricek(); }), je = this.otevrena === d.id; b.append(el('b', '', d.jmeno), el('span', v === null ? 'nic' : '', v === null ? TZ.nic : napis(d, v))); b.setAttribute('aria-expanded', String(je)); s.append(b);
      if (je) { const o = el('div', 'poradi'); s.append(o); this.poradi(o, d); } return s;
    }, hry = hraneHry();
    if (online.zapnuto) prepinac.append(...[true, false].map((q) => { const b = tl(q ? TZ.vsichni : TZ.telefon, () => { this.vsichni = q; this.otevriZebricek(); }); b.setAttribute('aria-pressed', String(q === this.vsichni)); return b; }));
    kam.replaceChildren(...(online.zapnuto ? [prepinac] : []), el('p', '', online.zapnuto ? TZ.hraju.replace('{kdo}', jmenoHrace(ja)) : hraci.vsichni.length > 1 ? TZ.jenTady : TZ.sam), el('h3', '', TZ.sport), ...HLAVNI.map(rada), el('h3', '', TZ.budovy), ...(hry.length ? hry.map(rada) : [el('p', '', TZ.zadneHry)]));
  }
  private poradi(kam: HTMLElement, d: Disciplina) {
    const ukaz = (r: { jmeno: string; hodnota: number; ja: boolean }[]) => {
      if (!r.length) { kam.replaceChildren(el('p', '', TZ.nikdo)); return; } const o = el('ol'); let misto = 0;
      r.forEach((q, i) => { if (!i || q.hodnota !== r[i - 1].hodnota) misto = i + 1; const l = el('li', q.ja ? 'ja' : ''); l.append(el('i', misto < 4 ? `m${misto}` : '', String(misto)), el('span', '', q.jmeno), el('b', '', napis(d, q.hodnota))); o.append(l); }); kam.replaceChildren(o);
    };
    if (!this.vsichni) { ukaz(mistni(d)); return; } kam.replaceChildren(el('p', '', TZ.nacitam));
    // Cizí řádky projdou stejnou kontrolou jako vlastní: nemožné výsledky a sprosté přezdívky se neukážou
    void online.nacti(d.id, !!d.mene, hraci.ja.id).then((r) => ukaz(r.filter((q) => q.hodnota >= d.od && q.hodnota <= d.do && zkontroluj(q.jmeno, q.ja ? hraci.ja.id : undefined).chyba !== TH.sprosta && q.jmeno.length <= 14)), () => { const p = el('p', '', TZ.vypadek), z = el('div'); kam.replaceChildren(p, z); const m = mistni(d); if (m.length) { const k = kam; kam = z; ukaz(m); kam = k; } });
  }
}

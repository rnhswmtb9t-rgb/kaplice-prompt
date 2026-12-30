// Vše, co je nad obrazem hry: úvod, menu, jméno ulice, hlášky.
import type { Typ } from './vozidlo';
import texty from '../data/texty.json';
import prusvih from '../data/prusvih.json';
import telefon from '../data/telefon.json';
import { Vector3, type PerspectiveCamera } from 'three';
import { ulozVolby, type Volby } from './nastaveni';
const $ = (id: string) => document.getElementById(id)!;
import { postavNavod } from './navod';
import { ptejSe } from './kdo';
import { chceVitat, ukazVitani } from './vitej';
const APLIKACE = ['mapa', 'lide', 'album', 'denik', 'batoh', 'odvoz', 'hraci', 'zebricek', 'nastaveni', 'navod', 'ohre'] as const; type Aplikace = (typeof APLIKACE)[number];

export class Rozhrani {
  otevreno = true;                       // když je otevřené menu, hra stojí
  private casHlasky = 0; private casUlice = 0; private ulice = '';

  constructor(akce: { zaseknuti: () => void; start: () => void; kamera: () => void; preskocit: () => void; namesti: () => void; zmena: () => void; nasednout: () => void; privolej: (typ: Typ) => void }, volby: Volby) {
    $('nazev').textContent = texty.nazev; $('podnazev').textContent = texty.podnazev;
    $('stav').textContent = texty.nacitam; $('hrat').textContent = texty.hrat;
    for (const o of texty.oHre.odstavce) { const p = document.createElement('p'); p.textContent = o; $('ohre-text').append(p); }
    for (const z of texty.oHre.zdroje) {
      const li = document.createElement('li'), a = document.createElement('a');
      a.textContent = z.text; a.href = z.odkaz; a.target = '_blank'; a.rel = 'noopener'; li.append(a); $('ohre-zdroje').append(li);
    }
    const doHry = () => { $('uvod').hidden = true; akce.start(); }; $('hrat').onclick = () => { if (chceVitat()) ukazVitani(doHry); else doHry(); };
    ptejSe(() => { this.poVyberu(); $('hrat').focus(); });
    $('uvod-hrac').onclick = () => { $('hraci').hidden = false; this.priOtevreni.hraci?.(); };
    // --- mobil: plocha s ikonami a aplikace, které se otevírají přes ni ---
    $('pauza').onclick = () => this.otevriMobil(); $('mapa-hud').onclick = () => this.otevriMobil('mapa'); $('pokracovat').onclick = () => this.zavriMobil();
    for (const a of APLIKACE) { $(`${a}-tl`).onclick = () => this.otevriMobil(a); $(`${a}-zpet`).onclick = () => { $(a).hidden = true; }; $(a).querySelector<HTMLElement>('.zavri')!.onclick = () => this.zavriMobil(); $(`${a}-tl`).querySelector('span')!.textContent = $(a).querySelector('h2')!.textContent = telefon.texty.aplikace[a]; }
    postavNavod(); $('uvod-navod').onclick = () => { $('navod').hidden = false; };
    $('uvod-ohre').onclick = () => { $('ohre').hidden = false; };
    $('zasekl').onclick = () => { this.zavriMobil(); akce.zaseknuti(); this.hlaska(texty.zasekl); };
    $('kamera').onclick = akce.kamera; $('preskocit').onclick = akce.preskocit;
    $('namesti').onclick = () => { this.zavriMobil(); akce.namesti(); };
    $('nasednout').addEventListener('pointerdown', (e) => { e.preventDefault(); akce.nasednout(); });
    // Herní tlačítka reagují hned při dotyku. Když se tím pod prstem otevře nabídka, nesmí stejné klepnutí zmáčknout ještě něco v ní.
    let zacal: Element | null = null; addEventListener('pointerdown', (e) => { zacal = e.target as Element; }, true);
    addEventListener('click', (e) => { const tl = zacal?.closest('#hud button, .uvnitr-tl'); if (e.isTrusted && e.detail > 0 && tl && !tl.contains(e.target as Node)) { e.stopPropagation(); e.preventDefault(); } }, true);
    for (const typ of ['kolo', 'auto', 'motorka'] as const) $(`privolej-${typ}`).onclick = () => { this.zavriMobil(); akce.privolej(typ); };
    $('straznik-jmeno').textContent = prusvih.straznik.jmeno;
    $('straznik-slib').onclick = () => { $('straznik').hidden = true; this.otevreno = false; };
    for (const k of Object.keys(volby) as (keyof Volby)[]) {      // každé políčko se jmenuje v-<název volby>
      const p = $(`v-${k}`) as HTMLInputElement, zaskrt = p.type === 'checkbox';
      if (zaskrt) p.checked = volby[k] as boolean; else p.value = String(volby[k]);
      p.oninput = () => { Object.assign(volby, { [k]: zaskrt ? p.checked : typeof volby[k] === 'number' ? Number(p.value) : p.value }); ulozVolby(volby); akce.zmena(); };
    }
    addEventListener('keydown', (e) => {
      if (e.code === 'KeyM' && !e.repeat && $('uvod').hidden && $('preskocit').hidden) { if (!$('mapa').hidden) this.zavriMobil(); else if (!this.otevreno || !$('menu').hidden) this.otevriMobil('mapa'); return; }
      if (e.code !== 'Escape' || !$('vitej').hidden || !$('kdo').hidden) return;
      if (!$('preskocit').hidden) return akce.preskocit();
      if (!$('uvod').hidden && $('ohre').hidden && $('navod').hidden && $('hraci').hidden) return;
      this.prepniPauzu();
    });
  }
  poVyberu = () => {};      // co se má obnovit, když hráč řekne, kdo hraje
  zpet: () => boolean = () => false;      // foťák: Escape nejdřív zavře jeho
  prepniPauzu() { if (this.zpet()) return; if (!$('rozhovor').hidden) return; const a = APLIKACE.find((q) => !$(q).hidden); if (a) { $(a).hidden = true; return; } if (!$('straznik').hidden) $('straznik-slib').click(); else if (!$('uvod').hidden) { if (!$('hrat').hidden) $('hrat').click(); } else if ($('preskocit').hidden) (this.otevreno ? $('pokracovat') : $('pauza')).click(); }
  priMobilu = () => {}; priOtevreni: Partial<Record<Aplikace, () => void>> = {};      // co se má obnovit, když se mobil nebo aplikace otevře
  otevriMobil(aplikace?: Aplikace) {
    this.otevreno = true; $('menu').hidden = false; this.priMobilu(); for (const a of APLIKACE) $(a).hidden = a !== aplikace; if (aplikace) this.priOtevreni[aplikace]?.();
  }
  // Na úvodní obrazovce mobil není, tam se zavře jen samotná stránka „O hře“.
  zavriMobil() { for (const a of APLIKACE) $(a).hidden = true; if (!$('uvod').hidden) return; $('menu').hidden = true; this.otevreno = false; }
  // Během proletu je vidět jen tlačítko Přeskočit.
  prolet(bezi: boolean) { $('preskocit').hidden = !bezi; $('hud').hidden = bezi; this.otevreno = bezi; }
  nacteno(cast: number) { $('pruh').style.transform = `scaleX(${cast})`; }
  pripraveno() { $('nacitani').hidden = true; $('hrat').hidden = false; $('hrat').focus(); }
  chyba(text: string) { $('stav').textContent = text; }

  hlaska(text: string, jakDlouho = 3) { $('hlaska').textContent = text; $('hlaska').classList.add('je'); this.casHlasky = jakDlouho; }
  ukazUlici(jmeno: string) {
    if (!jmeno || jmeno === this.ulice) return;
    this.ulice = jmeno; $('ulice').textContent = jmeno; $('ulice').classList.add('je'); this.casUlice = 4;
  }
  private pis(id: string, text: string) { const e = $(id); if (e.textContent !== text) e.textContent = text; }
  // Tlačítka a ukazatele pro jízdu. nabidka = text tlačítka Nasednout / Vystoupit.
  jizda(nabidka: string, vuz: Typ | null, kmh: number, prusvih: number, honi: boolean, stopky = '') {
    $('nasednout').hidden = !nabidka; if (nabidka) this.pis('nasednout', nabidka);
    this.pis('skok', vuz === 'auto' ? 'Smyk' : 'Skok'); $('tachometr').hidden = !vuz; if (vuz) this.pis('tachometr', `${Math.round(kmh)} km/h${stopky && ` · ${stopky}`}`);
    $('prusvih').hidden = prusvih < 1 && !honi; $('prusvih').classList.toggle('honi', honi); $('prusvih-pruh').style.transform = `scaleX(${(prusvih / 100).toFixed(2)})`;
  }
  kazani(text: string, pokuta: string, slib: string) { $('straznik-slib').textContent = slib; $('straznik-text').textContent = text; $('straznik-pokuta').textContent = pokuta; $('straznik').hidden = false; this.otevreno = true; }
  // Bublina s textem nad hlavou někoho ve hře.
  private bub: { kde: { x: number; y: number; z: number }; cas: number } | null = null; private b = new Vector3();
  priBubline: (kde: { x: number; y: number; z: number }, cas: number) => void = () => {};
  bublina(text: string, kde: { x: number; y: number; z: number }, cas = 2.6) { this.priBubline(kde, Math.min(cas, 0.4 + text.length * 0.055)); this.casHlasky = Math.min(this.casHlasky, 0.01); $('bublina').textContent = text; this.bub = { kde, cas }; }
  schovejBublinu() { this.bub = null; $('bublina').hidden = true; }
  obnovBublinu(dt: number, oko: PerspectiveCamera) {
    const e = $('bublina'); let je = false;
    if (this.bub && (this.bub.cas -= dt) > 0) {
      const { x, y, z } = this.bub.kde; this.b.set(x, y + 2.3, z).project(oko); je = this.b.z < 1 && Math.abs(this.b.x) < 1.1 && Math.abs(this.b.y) < 1.1;
      if (je) { const w = e.offsetWidth / 2 + 8, px = Math.max(w + (innerWidth > innerHeight && document.documentElement.classList.contains('ukol') ? 264 : 0), Math.min(innerWidth - w, (this.b.x + 1) / 2 * innerWidth)), nad = ['hlaska', 'ulice'].reduce((m, id) => { const o = $(id); if (!o.classList.contains('je')) return m; const r = o.getBoundingClientRect(); return r.left < px + w && r.right > px - w ? Math.max(m, r.bottom) : m; }, 0), py = Math.max(70, nad + e.offsetHeight + 8, (1 - this.b.y) / 2 * innerHeight); e.style.transform = `translate(${px.toFixed(0)}px, ${py.toFixed(0)}px) translate(-50%, -100%)`; }
    }
    e.classList.toggle('je', je);
  }
  obnov(dt: number) {
    if ((this.casHlasky -= dt) < 0) $('hlaska').classList.remove('je');
    if ((this.casUlice -= dt) < 0) $('ulice').classList.remove('je');
  }
}

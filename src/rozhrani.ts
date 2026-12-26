// Vše, co je nad obrazem hry: úvod, menu, jméno ulice, hlášky.
import texty from '../data/texty.json';
import prusvih from '../data/prusvih.json';
import { Vector3, type PerspectiveCamera } from 'three';
import { ulozVolby, type Volby } from './nastaveni';
const $ = (id: string) => document.getElementById(id)!;

export class Rozhrani {
  otevreno = true;                       // když je otevřené menu, hra stojí
  private casHlasky = 0; private casUlice = 0; private ulice = '';

  constructor(akce: { zaseknuti: () => void; start: () => void; kamera: () => void; preskocit: () => void; namesti: () => void; zmena: () => void; nasednout: () => void; privolej: (typ: 'kolo' | 'auto') => void }, volby: Volby) {
    $('nazev').textContent = texty.nazev; $('podnazev').textContent = texty.podnazev;
    $('stav').textContent = texty.nacitam; $('hrat').textContent = texty.hrat;
    $('ohre-nadpis').textContent = texty.oHre.nadpis;
    for (const o of texty.oHre.odstavce) { const p = document.createElement('p'); p.textContent = o; $('ohre-text').append(p); }
    for (const z of texty.oHre.zdroje) {
      const li = document.createElement('li'), a = document.createElement('a');
      a.textContent = z.text; a.href = z.odkaz; a.target = '_blank'; a.rel = 'noopener'; li.append(a); $('ohre-zdroje').append(li);
    }
    const menu = $('menu'), ohre = $('ohre');
    $('hrat').onclick = () => { $('uvod').hidden = true; akce.start(); };
    $('pauza').onclick = () => { menu.hidden = false; this.otevreno = true; };
    $('pokracovat').onclick = () => { menu.hidden = true; this.otevreno = false; };
    $('zasekl').onclick = () => { menu.hidden = true; this.otevreno = false; akce.zaseknuti(); this.hlaska(texty.zasekl); };
    $('kamera').onclick = akce.kamera; $('preskocit').onclick = akce.preskocit;
    $('namesti').onclick = () => { menu.hidden = true; akce.namesti(); };
    $('nasednout').addEventListener('pointerdown', (e) => { e.preventDefault(); akce.nasednout(); });
    for (const typ of ['kolo', 'auto'] as const) $(`privolej-${typ}`).onclick = () => { menu.hidden = true; this.otevreno = false; akce.privolej(typ); };
    $('straznik-jmeno').textContent = prusvih.straznik.jmeno; $('straznik-slib').textContent = prusvih.straznik.slib;
    $('straznik-slib').onclick = () => { $('straznik').hidden = true; this.otevreno = false; };
    const nast = $('nastaveni');
    $('nastaveni-tl').onclick = () => { nast.hidden = false; }; $('nastaveni-zpet').onclick = () => { nast.hidden = true; };
    for (const k of Object.keys(volby) as (keyof Volby)[]) {      // každé políčko se jmenuje v-<název volby>
      const p = $(`v-${k}`) as HTMLInputElement, zaskrt = p.type === 'checkbox';
      if (zaskrt) p.checked = volby[k] as boolean; else p.value = String(volby[k]);
      p.oninput = () => { Object.assign(volby, { [k]: zaskrt ? p.checked : typeof volby[k] === 'number' ? Number(p.value) : p.value }); ulozVolby(volby); akce.zmena(); };
    }
    $('ohre-tl').onclick = $('uvod-ohre').onclick = () => { ohre.hidden = false; };
    $('ohre-zpet').onclick = () => { ohre.hidden = true; };
    addEventListener('keydown', (e) => {
      if (e.code !== 'Escape') return;
      if (!$('preskocit').hidden) return akce.preskocit();
      if (!$('uvod').hidden && ohre.hidden) return;
      if (!ohre.hidden) ohre.hidden = true; else if (!nast.hidden) nast.hidden = true; else this.prepniPauzu();
    });
  }
  prepniPauzu() { if (!$('rozhovor').hidden) return; if (!$('denik').hidden) { $('denik').hidden = true; return; } if (!$('straznik').hidden) $('straznik-slib').click(); else if (!$('uvod').hidden) { if (!$('hrat').hidden) $('hrat').click(); } else if ($('preskocit').hidden) (this.otevreno ? $('pokracovat') : $('pauza')).click(); }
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
  jizda(nabidka: string, vuz: 'kolo' | 'auto' | null, kmh: number, prusvih: number, honi: boolean) {
    $('nasednout').hidden = !nabidka; if (nabidka) this.pis('nasednout', nabidka);
    this.pis('skok', vuz === 'auto' ? 'Smyk' : 'Skok'); $('tachometr').hidden = !vuz; if (vuz) this.pis('tachometr', `${Math.round(kmh)} km/h`);
    $('prusvih').hidden = prusvih < 1 && !honi; $('prusvih').classList.toggle('honi', honi); $('prusvih-pruh').style.transform = `scaleX(${(prusvih / 100).toFixed(2)})`;
  }
  kazani(text: string, pokuta: string) { $('straznik-text').textContent = text; $('straznik-pokuta').textContent = pokuta; $('straznik').hidden = false; this.otevreno = true; }
  // Bublina s textem nad hlavou někoho ve hře.
  private bub: { kde: { x: number; y: number; z: number }; cas: number } | null = null; private b = new Vector3();
  bublina(text: string, kde: { x: number; y: number; z: number }, cas = 2.6) { this.casHlasky = Math.min(this.casHlasky, 0.01); $('bublina').textContent = text; this.bub = { kde, cas }; }
  obnovBublinu(dt: number, oko: PerspectiveCamera) {
    const e = $('bublina'); let je = false;
    if (this.bub && (this.bub.cas -= dt) > 0) {
      const { x, y, z } = this.bub.kde; this.b.set(x, y + 2.3, z).project(oko); je = this.b.z < 1 && Math.abs(this.b.x) < 1.1 && Math.abs(this.b.y) < 1.1;
      if (je) { const w = e.offsetWidth / 2 + 8, px = Math.max(w + (innerWidth > innerHeight && document.documentElement.classList.contains('ukol') ? 264 : 0), Math.min(innerWidth - w, (this.b.x + 1) / 2 * innerWidth)), py = Math.max(70, (1 - this.b.y) / 2 * innerHeight); e.style.transform = `translate(${px.toFixed(0)}px, ${py.toFixed(0)}px) translate(-50%, -100%)`; }
    }
    e.classList.toggle('je', je);
  }
  obnov(dt: number) {
    if ((this.casHlasky -= dt) < 0) $('hlaska').classList.remove('je');
    if ((this.casUlice -= dt) < 0) $('ulice').classList.remove('je');
  }
}

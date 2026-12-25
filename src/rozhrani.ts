// Vše, co je nad obrazem hry: úvod, menu, jméno ulice, hlášky.
import texty from '../data/texty.json';
const $ = (id: string) => document.getElementById(id)!;

export class Rozhrani {
  otevreno = true;                       // když je otevřené menu, hra stojí
  private casHlasky = 0; private casUlice = 0; private ulice = '';

  constructor(akce: { zaseknuti: () => void; start: () => void }) {
    $('nazev').textContent = texty.nazev; $('podnazev').textContent = texty.podnazev;
    $('stav').textContent = texty.nacitam; $('hrat').textContent = texty.hrat;
    $('ohre-nadpis').textContent = texty.oHre.nadpis;
    for (const o of texty.oHre.odstavce) { const p = document.createElement('p'); p.textContent = o; $('ohre-text').append(p); }
    for (const z of texty.oHre.zdroje) {
      const li = document.createElement('li'), a = document.createElement('a');
      a.textContent = z.text; a.href = z.odkaz; a.target = '_blank'; a.rel = 'noopener'; li.append(a); $('ohre-zdroje').append(li);
    }
    const menu = $('menu'), ohre = $('ohre');
    $('hrat').onclick = () => { $('uvod').hidden = true; $('hud').hidden = false; this.otevreno = false; akce.start(); };
    $('pauza').onclick = () => { menu.hidden = false; this.otevreno = true; };
    $('pokracovat').onclick = () => { menu.hidden = true; this.otevreno = false; };
    $('zasekl').onclick = () => { menu.hidden = true; this.otevreno = false; akce.zaseknuti(); this.hlaska(texty.zasekl); };
    $('ohre-tl').onclick = $('uvod-ohre').onclick = () => { ohre.hidden = false; };
    $('ohre-zpet').onclick = () => { ohre.hidden = true; };
    addEventListener('keydown', (e) => {
      if (e.code !== 'Escape' || !$('uvod').hidden) return;
      if (!ohre.hidden) ohre.hidden = true; else (this.otevreno ? $('pokracovat') : $('pauza')).click();
    });
  }
  nacteno(cast: number) { $('pruh').style.transform = `scaleX(${cast})`; }
  pripraveno() { $('nacitani').hidden = true; $('hrat').hidden = false; $('hrat').focus(); }
  chyba(text: string) { $('stav').textContent = text; }

  hlaska(text: string, jakDlouho = 3) { $('hlaska').textContent = text; $('hlaska').classList.add('je'); this.casHlasky = jakDlouho; }
  ukazUlici(jmeno: string) {
    if (!jmeno || jmeno === this.ulice) return;
    this.ulice = jmeno; $('ulice').textContent = jmeno; $('ulice').classList.add('je'); this.casUlice = 4;
  }
  obnov(dt: number) {
    if ((this.casHlasky -= dt) < 0) $('hlaska').classList.remove('je');
    if ((this.casUlice -= dt) < 0) $('ulice').classList.remove('je');
  }
}

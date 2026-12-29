// Uvítání při prvním spuštění: co je to za hru, co se v ní dá dělat a jak máme hráči říkat. Texty jsou v data/zebricky.json.
import data from '../data/zebricky.json';
import { ikona } from './navod';
import { online } from './online';
import { hraci, sklad } from './sklad';
import { zkontroluj } from './zebricek';

const KLIC = 'kaplice-uvitani', T = data.vitej, $ = (id: string) => document.getElementById(id)!;
// Ve zkušebním režimu se neukazuje, aby nezdržovalo automatické zkoušky. Ty si o něj řeknou přes ?vitej.
export function chceVitat() {
  const u = new URLSearchParams(location.search); if (u.has('ladeni') && !u.has('vitej')) return false;
  try { return !sklad.getItem(KLIC); } catch { return false; }
}
export function ukazVitani(dal: () => void) {
  const pole = $('vitej-prezdivka') as HTMLInputElement, poznamka = $('vitej-poznamka'), popis = [T.poznamka, ...(online.zapnuto ? [T.online] : [])].join(' ');
  $('vitej-nadpis').textContent = T.nadpis; $('vitej-uvod').textContent = T.uvod; $('vitej-jmeno').textContent = T.jmeno; $('vitej-vic').textContent = T.vic; $('vitej-start').textContent = T.tlacitko; poznamka.textContent = popis; pole.placeholder = T.pole; pole.value = hraci.ja.jmeno;
  $('vitej-body').replaceChildren(...T.body.map(([i, t]) => { const l = document.createElement('li'), s = document.createElement('span'); l.className = `navod-${i}`; s.textContent = t; l.append(ikona(i), s); return l; }));
  pole.oninput = () => { poznamka.textContent = popis; poznamka.className = ''; };
  $('vitej').querySelector('form')!.onsubmit = (e) => {
    e.preventDefault();
    if (pole.value.trim()) { const v = zkontroluj(pole.value, hraci.ja.id); if (!v.jmeno) { poznamka.textContent = v.chyba!; poznamka.className = 'chyba'; pole.focus(); return; } hraci.prejmenuj(v.jmeno); }
    try { sklad.setItem(KLIC, '1'); } catch { /* soukromý režim */ } pole.blur(); $('vitej').hidden = true; dal();
  };
  $('vitej').hidden = false; $('vitej-obsah').scrollTop = 0;
}

// Uvítání při prvním spuštění: co je to za hru a co se v ní dá dělat. Kdo hraje, se ptá už src/kdo.ts. Texty jsou v data/zebricky.json.
import data from '../data/zebricky.json';
import { ikona } from './navod';
import { hraci, sklad } from './sklad';

const KLIC = 'kaplice-uvitani', T = data.vitej, $ = (id: string) => document.getElementById(id)!;
// Ve zkušebním režimu se neukazuje, aby nezdržovalo automatické zkoušky. Ty si o něj řeknou přes ?vitej.
export function chceVitat() {
  const u = new URLSearchParams(location.search); if (u.has('ladeni') && !u.has('vitej')) return false;
  try { return !sklad.getItem(KLIC); } catch { return false; }
}
export function ukazVitani(dal: () => void) {
  $('vitej-nadpis').textContent = hraci.ja.jmeno ? T.nadpisJmeno.replace('{kdo}', hraci.ja.jmeno) : T.nadpis; $('vitej-uvod').textContent = T.uvod; $('vitej-vic').textContent = T.vic; $('vitej-start').textContent = T.tlacitko;
  $('vitej-body').replaceChildren(...T.body.map(([i, t]) => { const l = document.createElement('li'), s = document.createElement('span'); l.className = `navod-${i}`; s.textContent = t; l.append(ikona(i), s); return l; }));
  $('vitej').querySelector('form')!.onsubmit = (e) => { e.preventDefault(); try { sklad.setItem(KLIC, '1'); } catch { /* soukromý režim */ } $('vitej').hidden = true; dal(); };
  $('vitej').hidden = false; $('vitej-obsah').scrollTop = 0;
}

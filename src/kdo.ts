// Obrazovka „Kdo hraje?“: ukáže se při každém otevření hry, ještě před „Jdu ven“. Bez jména se dál nedá.
import data from '../data/zebricky.json';
import { online } from './online';
import { hraci, MAX_HRACU, type Hrac } from './sklad';
import { zkontroluj } from './zebricek';

const T = data.kdo, $ = (id: string) => document.getElementById(id)!;
// Po přepnutí hráče se stránka načte znovu a podruhé se už neptá. Zkoušky si o obrazovku řeknou přes ?vitej.
export function ptejSe(vybrano: () => void) {
  const u = new URLSearchParams(location.search); if ((u.has('ladeni') && !u.has('vitej')) || (hraci.ja.jmeno && hraci.praveVybrany)) return;
  const pole = $('kdo-jmeno') as HTMLInputElement, zprava = $('kdo-zprava'), seznam = $('kdo-seznam'), form = $('kdo-form'), znami = hraci.vsichni.filter((h) => h.jmeno), rada = [T.rada, ...(online.zapnuto ? [T.online] : [])].join(' ');
  const hotovo = (h: Hrac) => { if (h.id !== hraci.ja.id) { hraci.prepni(h.id); return; } pole.blur(); $('kdo').hidden = true; vybrano(); };
  $('kdo-nadpis').textContent = T.nadpis; $('kdo-popis').textContent = znami.length ? T.vyber : T.uvod; $('kdo-pole').textContent = znami.length ? T.dalsi : T.pole; $('kdo-dal').textContent = T.dal; zprava.textContent = rada;
  seznam.replaceChildren(...znami.map((h) => { const b = document.createElement('button'), a = document.createElement('i'), s = document.createElement('span'); b.type = 'button'; a.textContent = h.jmeno[0].toUpperCase(); a.className = `avatar b${hraci.vsichni.indexOf(h) % 6}`; a.setAttribute('aria-hidden', 'true'); s.textContent = h.jmeno; b.append(a, s); b.onclick = () => hotovo(h); return b; })); seznam.hidden = !znami.length;
  // Hráč bez jména má postup z doby, kdy se hra ještě neptala: první napsané jméno patří jemu
  const beze = hraci.vsichni.find((h) => !h.jmeno); form.hidden = !beze && hraci.vsichni.length >= MAX_HRACU;
  pole.oninput = () => { zprava.textContent = rada; zprava.className = ''; };
  form.onsubmit = (e) => {
    e.preventDefault(); const v = zkontroluj(pole.value); if (!v.jmeno) { zprava.textContent = pole.value.trim() ? v.chyba! : T.prazdne; zprava.className = 'chyba'; pole.focus(); return; }
    if (beze) { hraci.prejmenuj(v.jmeno, beze.id); hotovo(beze); } else { const h = hraci.pridej(v.jmeno); if (h) hotovo(h); }
  };
  $('kdo').hidden = false;
}

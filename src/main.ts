// Začátek hry: všechno načte, propojí a rozběhne hlavní smyčku.
import * as THREE from 'three';
import './styl.css';
import texty from '../data/texty.json';
import { postavCedule } from './cedule';
import { Fyzika } from './fyzika';
import { Hrac } from './hrac';
import { Kamera } from './kamera';
import { Ladeni } from './ladeni';
import { Mapa } from './mapa';
import { Mesto } from './mesto';
import { Ovladani } from './ovladani';
import { Postava } from './postava';
import { Rozhrani } from './rozhrani';

const ULOZENI = 'kaplice-poloha', KROK = 1 / 60;
const $ = (id: string) => document.getElementById(id)!;
const start = { x: -3, z: 19 };           // na náměstí, pohled na kašnu

async function spust() {
  let hrac: Hrac | undefined;
  const ui = new Rozhrani({ zaseknuti: () => hrac?.naUlici(), start: () => ovladani.pust() });
  const platno = $('platno') as HTMLCanvasElement;
  const ovladani = new Ovladani(platno, $('packa'), $('knoflik'), $('skok'));
  const ladeni = new Ladeni();

  const kreslic = new THREE.WebGLRenderer({ canvas: platno, antialias: devicePixelRatio < 2, powerPreference: 'high-performance' });
  let ostrost = Math.min(devicePixelRatio, 1.75);
  const scena = new THREE.Scene(), obloha = new THREE.Color('#bcdcec');
  scena.background = obloha; scena.fog = new THREE.Fog(obloha, 450, 1500);
  scena.add(new THREE.HemisphereLight('#eef5ff', '#d8cdb2', 2.5));
  const slunce = new THREE.DirectionalLight('#fff0d2', 1.9); slunce.position.set(-0.55, 0.8, 0.45); scena.add(slunce);

  const mapa = await Mapa.nacti((c) => ui.nacteno(c * 0.8));
  const mesto = new Mesto(mapa); scena.add(mesto.skupina, postavCedule(mapa)); ui.nacteno(0.9);
  const fyzika = new Fyzika(mapa, mesto.tvary); await fyzika.spust();

  hrac = new Hrac(mapa, fyzika);
  const h = hrac, kamera = new Kamera(fyzika), postava = new Postava(); postava.pridejDo(scena);

  // Pokračujeme tam, kde hráč minule skončil. Poškozený záznam ignorujeme.
  h.presun(start.x, start.z);
  try {
    const u = JSON.parse(localStorage.getItem(ULOZENI) ?? 'null');
    if (u && [u.x, u.z, u.uhel].every(Number.isFinite) && mapa.zaOkrajem(u.x, u.z).kolik === 0) {
      h.presun(u.x, u.z); h.natoceni = kamera.uhel = u.uhel;
      if (!fyzika.jeVolno(u.x, h.poloha.y, u.z)) h.naUlici();
    }
  } catch { /* nevadí, začneme na náměstí */ }
  const uloz = () => { try { localStorage.setItem(ULOZENI, JSON.stringify({ x: h.poloha.x, z: h.poloha.z, uhel: kamera.uhel })); } catch { /* soukromý režim */ } };
  setInterval(() => { if (!ui.otevreno) uloz(); }, 4000); addEventListener('pagehide', uloz);

  const velikost = () => { kreslic.setPixelRatio(ostrost); kreslic.setSize(innerWidth, innerHeight, false); kamera.zmenVelikost(); };
  addEventListener('resize', velikost); velikost(); kamera.skoc(h.poloha);

  let minule = performance.now(), zbytek = 0, ulicePo = 0, okrajPo = 0, vodaPo = 0, pomalu = 0;
  const smer = { x: 0, z: 0 };
  kreslic.setAnimationLoop((ted) => {
    const dt = Math.min(0.1, Math.max(0, (ted - minule) / 1000)); minule = ted;
    if (!ui.otevreno) {
      ovladani.obnov();
      if (ovladani.skok) { h.skoc(); ovladani.skok = false; }
      // Směr joysticku přepočítáme podle toho, kam se dívá kamera.
      const s = Math.sin(kamera.uhel), c = Math.cos(kamera.uhel), o = ovladani.smer;
      smer.x = o.x * c - o.y * s; smer.z = -o.x * s - o.y * c;
      fyzika.nactiOkoli(h.poloha.x, h.poloha.z);
      for (zbytek += dt; zbytek >= KROK; zbytek -= KROK) h.krok(KROK, smer);

      if ((ulicePo -= dt) < 0) {
        ulicePo = 0.4; const u = mapa.ulicePobliz(h.poloha.x, h.poloha.z, true); if (u.vzdalenost < 14) ui.ukazUlici(u.jmeno);
      }
      okrajPo -= dt; vodaPo -= dt;
      if (h.zaOkrajem > 4 && okrajPo < 0) { okrajPo = 7; ui.hlaska(texty.okraj[Math.floor(Math.random() * texty.okraj.length)], 4); }
      if (h.veVode && vodaPo < 0) { vodaPo = 40; ui.hlaska(texty.voda); }
      if (h.marne > 3) { h.marne = -8; ui.hlaska(texty.napovedaZasek, 4); }
    }
    const kde = h.dopocti(zbytek / KROK);
    postava.obnov(dt, kde, h.natoceni, ui.otevreno ? 0 : h.rychlost, h.naZemi, Math.min(kde.y, h.naZemi ? kde.y : mapa.vyska(kde.x, kde.z)));
    kamera.obnov(dt, kde, ovladani);
    mesto.obnov(kamera.oko.position); ui.obnov(dt);
    kreslic.render(scena, kamera.oko);
    // Když telefon nestíhá, trochu snížíme ostrost obrazu.
    if (ladeni.obnov(kreslic, h.poloha) && !ui.otevreno && !document.hidden) {
      pomalu = ladeni.fps < 28 ? pomalu + 1 : 0;
      if (pomalu >= 8 && ostrost > 1) { ostrost = Math.max(1, ostrost - 0.35); pomalu = 0; velikost(); }
    }
  });
  if (ladeni.zapnuto) Object.assign(window, { hra: { h, kamera, mapa, fyzika, kreslic, ovladani } });   // pro automatickou zkoušku
  ui.nacteno(1); ui.pripraveno();
}

spust().catch((chyba) => {
  console.error(chyba);
  $('stav').textContent = 'Něco se nepovedlo načíst. Zkus stránku obnovit, případně aktualizuj prohlížeč.';
});

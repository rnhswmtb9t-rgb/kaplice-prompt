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
import { HODINY, KVALITA, nactiVolby, type Uroven } from './nastaveni';
import { Obloha } from './obloha';
import { Ovladani } from './ovladani';
import { Postava } from './postava';
import { Prolet } from './prolet';
import { Rozhrani } from './rozhrani';
import { Rozsev } from './rozsev';
import { spolecne, upecSvetloLamp } from './svetlo';

const ULOZENI = 'kaplice-poloha', KROK = 1 / 60;
const $ = (id: string) => document.getElementById(id)!;
const START = { x: -3, z: 19 };           // na náměstí, pohled na kašnu

async function spust() {
  const volby = nactiVolby();
  const platno = $('platno') as HTMLCanvasElement, ladeni = new Ladeni();
  const ovladani = new Ovladani(platno, $('packa'), $('knoflik'), $('skok'));
  // Tlačítka fungují, až když je všechno načtené; do té doby nedělají nic.
  const akce = { zaseknuti() {}, start() {}, kamera() {}, preskocit() {}, namesti() {}, zmena() {} };
  const ui = new Rozhrani({ zaseknuti: () => akce.zaseknuti(), start: () => akce.start(), kamera: () => akce.kamera(), preskocit: () => akce.preskocit(), namesti: () => akce.namesti(), zmena: () => akce.zmena() }, volby);

  const kreslic = new THREE.WebGLRenderer({ canvas: platno, antialias: true, powerPreference: 'high-performance' });
  kreslic.shadowMap.enabled = true; kreslic.shadowMap.type = THREE.PCFShadowMap;
  kreslic.info.autoReset = false;         // počítáme dohromady obraz i stíny
  const scena = new THREE.Scene(), obloha = new Obloha(scena);

  const mapa = await Mapa.nacti((c) => ui.nacteno(c * 0.75));
  upecSvetloLamp(mapa);
  const mesto = new Mesto(mapa), rozsev = new Rozsev(mapa); scena.add(mesto.skupina, rozsev.skupina, postavCedule(mapa)); ui.nacteno(0.85);
  const fyzika = new Fyzika(mapa, mesto.tvary); await fyzika.spust();
  const h = new Hrac(mapa, fyzika), kamera = new Kamera(fyzika, mapa), postava = new Postava(), prolet = new Prolet(); postava.pridejDo(scena);

  let hraje = false;                       // false = běží úvod nebo prolet
  // --- uložená pozice: pokračujeme tam, kde hráč minule skončil ---
  h.presun(START.x, START.z);
  let poprve = true;
  try {
    const u = JSON.parse(localStorage.getItem(ULOZENI) ?? 'null');
    if (u && [u.x, u.z, u.uhel].every(Number.isFinite) && mapa.zaOkrajem(u.x, u.z).kolik === 0) {
      h.presun(u.x, u.z); h.natoceni = kamera.uhel = u.uhel; poprve = false;
      if (Number.isFinite(u.hodina)) obloha.hodina = u.hodina % 24;
      if (!fyzika.jeVolno(u.x, h.poloha.y, u.z)) h.naUlici();
    }
  } catch { /* nevadí, začneme na náměstí */ }
  const uloz = () => { try { localStorage.setItem(ULOZENI, JSON.stringify({ x: h.poloha.x, z: h.poloha.z, uhel: kamera.uhel, hodina: obloha.hodina })); } catch { /* soukromý režim */ } };
  setInterval(() => { if (!ui.otevreno) uloz(); }, 4000); addEventListener('pagehide', () => { if (hraje) uloz(); });

  // --- kvalita: automatika začne na střední a podle plynulosti ji upraví ---
  let auto: Uroven = 'stredni', pomalu = 0, rychle = 0, smiZvysit = true;
  const velikost = () => { kreslic.setPixelRatio(Math.min(devicePixelRatio, uroven().ostrost)); kreslic.setSize(innerWidth, innerHeight, false); kamera.zmenVelikost(); };
  const uroven = () => KVALITA[volby.kvalita === 'auto' ? auto : volby.kvalita];
  // Z mraků je vidět dál; jak prolet klesá, výhled se zkrátí na běžnou míru.
  const nastavDohled = () => {
    const k = uroven().dohled, vys = hraje ? 0 : 1 - Math.min(1, Math.max(0, (prolet.t - 2.5) / 3.5)), d = k + Math.max(0, 1650 - k) * vys;
    mesto.dohled = obloha.mlha.far = d; obloha.mlha.near = d * (0.25 + 0.13 * vys);
  };
  const pouzijKvalitu = () => {
    const k = uroven();
    nastavDohled(); mesto.jemnyTeren = k.teren; rozsev.blizko = k.stromyBlizko; rozsev.daleko = k.stromyDaleko;
    obloha.nastavStiny(k.stin, k.dosahStinu);
    velikost(); rozsev.obnov(kamera.oko, true);
  };
  const hlidejPlynulost = () => {
    if (volby.kvalita !== 'auto') return;
    pomalu = ladeni.fps < 33 ? pomalu + 1 : 0; rychle = ladeni.fps > 56 ? rychle + 1 : 0;
    if (pomalu >= 8 && auto !== 'nizka') { auto = auto === 'vysoka' ? 'stredni' : 'nizka'; pomalu = 0; smiZvysit = false; pouzijKvalitu(); }
    if (rychle >= 24 && smiZvysit && auto === 'stredni') { auto = 'vysoka'; rychle = 0; pouzijKvalitu(); }
  };
  const pouzijVolby = () => {
    kamera.citlivost = volby.citlivost; ovladani.levak = volby.levak; obloha.stoji = HODINY[volby.doba];
    document.documentElement.classList.toggle('levak', volby.levak); document.documentElement.classList.toggle('vetsi', volby.vetsi);
  };
  addEventListener('resize', velikost); pouzijVolby(); pouzijKvalitu(); if (obloha.stoji !== null) obloha.hodina = obloha.stoji;
  const vibruj = (ms: number) => { if (volby.vibrace) navigator.vibrate?.(ms); };

  // --- úvodní prolet ---
  const zacniProlet = (cely: boolean) => { hraje = false; prolet.priprav(cely, h.poloha); prolet.bezi = true; nastavDohled(); ui.prolet(true); kamera.rezim = 0; kamera.sklon = 0.24; kamera.skoc(h.poloha); };
  const konecProletu = () => { prolet.bezi = false; ui.prolet(false); ovladani.pust(); hraje = true; nastavDohled(); };
  let zbytek = 0;
  prolet.priprav(poprve, h.poloha); kamera.skoc(h.poloha);
  let minulaKvalita = JSON.stringify(volby.kvalita);
  Object.assign(akce, {
    zaseknuti: () => h.naUlici(), kamera: () => { if (!ui.otevreno) kamera.prepni(); }, preskocit: konecProletu, start: () => zacniProlet(poprve),
    namesti: () => { h.presun(START.x, START.z); h.natoceni = kamera.uhel = 0; zbytek = 0; zacniProlet(true); },
    zmena: () => { pouzijVolby(); const k = JSON.stringify(volby.kvalita); if (k !== minulaKvalita) { minulaKvalita = k; auto = 'stredni'; smiZvysit = true; pouzijKvalitu(); } },
  });
  ovladani.akce = { kamera: () => akce.kamera(), pauza: () => ui.prepniPauzu() };

  let minule = performance.now(), ulicePo = 0, okrajPo = 0, vodaPo = 0;
  const smer = { x: 0, z: 0 };
  kreslic.setAnimationLoop((ted) => {
    const dt = Math.min(0.1, Math.max(0, (ted - minule) / 1000)); minule = ted;
    spolecne.uCas.value = (spolecne.uCas.value + dt) % 3600;
    ovladani.gamepad(dt);
    if (!ui.otevreno) {
      ovladani.obnov();
      if (ovladani.skok) { h.skoc(); ovladani.skok = false; }
      // Směr joysticku přepočítáme podle toho, kam se dívá kamera.
      const s = Math.sin(kamera.uhel), c = Math.cos(kamera.uhel), o = ovladani.smer;
      smer.x = o.x * c - o.y * s; smer.z = -o.x * s - o.y * c;
      fyzika.nactiOkoli(h.poloha.x, h.poloha.z);
      for (zbytek += dt; zbytek >= KROK; zbytek -= KROK) h.krok(KROK, smer);
      if (h.dopad) { if (h.dopad > 5) vibruj(Math.min(60, h.dopad * 4)); h.dopad = 0; }

      if ((ulicePo -= dt) < 0) {
        ulicePo = 0.4; const u = mapa.ulicePobliz(h.poloha.x, h.poloha.z, true); if (u.vzdalenost < 14) ui.ukazUlici(u.jmeno);
      }
      okrajPo -= dt; vodaPo -= dt;
      if (h.zaOkrajem > 4 && okrajPo < 0) { okrajPo = 7; ui.hlaska(texty.okraj[Math.floor(Math.random() * texty.okraj.length)], 4); }
      if (h.veVode && vodaPo < 0) { vodaPo = 40; ui.hlaska(texty.voda); vibruj(25); }
      if (h.marne > 3) { h.marne = -8; ui.hlaska(texty.napovedaZasek, 4); }
    } else ovladani.skok = false;
    const kde = h.dopocti(zbytek / KROK);
    postava.obnov(dt, kde, h.natoceni, ui.otevreno ? 0 : h.rychlost, h.naZemi, Math.min(kde.y, h.naZemi ? kde.y : mapa.vyska(kde.x, kde.z)));
    if (ui.otevreno) ovladani.smer = { x: 0, y: 0 };
    kamera.obnov(dt, kde, ovladani);
    if (!hraje) { nastavDohled(); if (prolet.obnov(dt, kamera.oko)) konecProletu(); }
    kamera.oko.updateMatrixWorld();
    obloha.obnov(hraje && ui.otevreno && volby.doba === 'plyne' ? 0 : dt, kamera.oko.position, kde);
    mesto.obnov(kamera.oko.position); rozsev.obnov(kamera.oko); ui.obnov(dt);
    kreslic.info.reset(); kreslic.render(scena, kamera.oko);
    if (ladeni.obnov(kreslic, h.poloha) && !ui.otevreno && !document.hidden) hlidejPlynulost();
  });
  if (ladeni.zapnuto) Object.assign(window, { hra: { h, kamera, mapa, fyzika, kreslic, ovladani, obloha, prolet, volby, akce, konecProletu, rozsev } });   // pro automatickou zkoušku
  ui.nacteno(1); ui.pripraveno();
  // Uloží hru do telefonu, aby šla otevřít i bez internetu. Až teď, ať se to nepere s načítáním.
  if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => { /* hra funguje i bez toho */ });
}

spust().catch((chyba) => {
  console.error(chyba);
  $('stav').textContent = 'Něco se nepovedlo načíst. Zkus stránku obnovit, případně aktualizuj prohlížeč.';
});

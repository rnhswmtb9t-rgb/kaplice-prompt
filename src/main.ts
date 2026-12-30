// Začátek hry: všechno načte, propojí a rozběhne hlavní smyčku.
import * as THREE from 'three';
import './styl.css';
import './telefon.css';
import texty from '../data/texty.json';
import textyJizda from '../data/prusvih.json';
import dataPlac from '../data/plac.json';
import { RekordPlacu } from './rekord';
import { postavSkokanky } from './skokanky';
import { postavCedule } from './cedule';
import { Autobus } from './autobus';
import { Bistro } from './bistro';
import { Lazne } from './lazne';
import { vKotline, vyskaDrahy } from './draha';
import { Kotlina } from './kotlina';
import { tvarHelmy } from './motorka';
import { dil } from './tvary';
import { Chodci } from './chodci';
import { Chodniky } from './chodniky';
import { Fyzika } from './fyzika';
import { Graf } from './graf';
import { Hrac } from './hrac';
import { Jizda } from './jizda';
import { Kamera } from './kamera';
import { Cakance } from './cakance';
import { Stopy } from './stopy';
import { nastavPohled } from './vidi';
import { Kasna } from './kasna';
import { Ladeni } from './ladeni';
import { Lide } from './lide';
import { Mapa } from './mapa';
import { Mesto } from './mesto';
import { Jerab } from './jerab';
import { Mise, type Vic } from './mise';
import { Mista } from './mista';
import { Potrubi } from './potrubi';
import { Vedeni } from './vedeni';
import { postavNamesti } from './namesti';
import { HODINY, KVALITA, nactiVolby } from './nastaveni';
import { Nastroje } from './nastroje';
import { Obloha } from './obloha';
import { Ovladani } from './ovladani';
import { Postava, promluv } from './postava';
import dataPozar from '../data/pozar.json';
import { Pozar } from './pozar';
import { Predmety } from './predmety';
import { Prolet } from './prolet';
import { Pruceli } from './pruceli';
import { Prusvih } from './prusvih';
import { Rozhrani } from './rozhrani';
import { Rozsev } from './rozsev';
import { Hrbitov, naHrbitove } from './hrbitov';
import { jmenoMista } from './pojmenovana';
import { Nabidka } from './nabidka';
import dataStovka from '../data/stovka.json';
import { Stovka } from './stovka';
import dataGolf from '../data/golf.json';
import { Golf } from './golf';
import { Sipky } from './sipky';
import { Rybareni } from './rybareni';
import { Satnik } from './satnik';
import { spolecne, upecSvetloLamp } from './svetlo';
import { Telefon } from './telefon';
import { Ucty } from './ucty';
import { nactiModely } from './modely';
import { nastavAuta, parkoviste } from './auta';
import { nastavStroje } from './stroje';
import { nastavTvary } from './postava-tvary';
import { nactiListi, nactiTravu } from './stromy';
import { Vzhled } from './vzhled';
import { DVERE, Vnitrky } from './vnitrky';
import type { Typ, Vozidlo } from './vozidlo';
import { Zrcadlo } from './zrcadlo';
import { Zvirata } from './zvirata';
import { Lavicky } from './lavicky';
import { motor } from './zvuky';
import { sklad } from './sklad';

const ULOZENI = 'kaplice-poloha', KROK = 1 / 60;
const $ = (id: string) => document.getElementById(id)!;
const NASEDNI: Record<Typ, string> = { kolo: 'Nasednout na kolo', auto: 'Nasednout do auta', motorka: 'Nasednout na motorku' };
const START = { x: -3, z: 19 };           // na náměstí, pohled na kašnu

async function spust() {
  const volby = nactiVolby();
  const platno = $('platno') as HTMLCanvasElement, ladeni = new Ladeni();
  const ovladani = new Ovladani(platno, $('packa'), $('knoflik'), $('skok'));
  // Tlačítka fungují, až když je všechno načtené; do té doby nedělají nic.
  const akce = { zaseknuti() {}, start() {}, kamera() {}, preskocit() {}, namesti() {}, zmena() {}, nasednout() {}, privolej(_: Typ) {} };
  const ui = new Rozhrani({ zaseknuti: () => akce.zaseknuti(), start: () => akce.start(), kamera: () => akce.kamera(), preskocit: () => akce.preskocit(), namesti: () => akce.namesti(), zmena: () => akce.zmena(), nasednout: () => akce.nasednout(), privolej: (t) => akce.privolej(t) }, volby);

  const kreslic = new THREE.WebGLRenderer({ canvas: platno, antialias: true, powerPreference: 'high-performance' });
  kreslic.shadowMap.enabled = true; kreslic.shadowMap.type = THREE.PCFShadowMap;
  kreslic.info.autoReset = false;         // počítáme dohromady obraz i stíny
  const scena = new THREE.Scene(), obloha = new Obloha(scena);

  const [mapa, chodniky, modely] = await Promise.all([Mapa.nacti((c) => ui.nacteno(c * 0.75)), Chodniky.nacti(), nactiModely()]); nastavTvary(modely); nastavAuta(modely); nastavStroje(modely);
  mapa.povrch = vyskaDrahy; upecSvetloLamp(mapa);
  let zelene: (x: number, z: number) => boolean = () => false;      // je tu tráva? (doplní se, až se stáhne nový vzhled)
  const mesto = new Mesto(mapa), rozsev = new Rozsev(mapa); scena.add(mesto.skupina, rozsev.skupina, postavCedule(mapa)); ui.nacteno(0.85);
  const vzhled = new Vzhled(), aniz = Math.min(2, kreslic.capabilities.getMaxAnisotropy());      // nový vzhled se stahuje na pozadí, než dorazí, platí původní
  void Promise.all([vzhled.nacti(mapa, aniz), nactiTravu(), nactiListi(aniz), obloha.nactiMraky()]).then(([, roste]) => { zelene = roste; rozsev.pridejNove(modely, roste, mapa); vzhled.hotovo = true; }).catch((e) => console.warn('Nový vzhled se nenačetl', e));
  const fyzika = new Fyzika(mapa, mesto.tvary); await fyzika.spust();
  const h = new Hrac(mapa, fyzika), kamera = new Kamera(fyzika, mapa), postava = new Postava(), prolet = new Prolet(); postava.pridejDo(scena);
  const graf = new Graf(mapa), chodci = new Chodci(mapa, fyzika, chodniky), predmety = new Predmety(mapa, rozsev), prusvih = new Prusvih(mapa, fyzika, graf, scena);
  const kasna = new Kasna(mapa, fyzika), pruceli = new Pruceli(mapa), mista = new Mista(mapa, fyzika), potrubi = new Potrubi(mapa, fyzika), jerab = new Jerab(mapa, fyzika), hrbitov = new Hrbitov(mapa, fyzika); scena.add(kasna.dlazba); scena.add(potrubi.sit, hrbitov.skupina, jerab.skupina, kasna.skupina, mista.skupina, pruceli.skupina, postavNamesti(mapa, fyzika));
  scena.add(parkoviste.skupina, chodci.sit, predmety.skupina, postavSkokanky(mapa, fyzika));
  const rekord = new RekordPlacu(mapa), bistro = new Bistro(mapa, fyzika), lazne = new Lazne(mapa), vedeni = new Vedeni(mapa, fyzika); scena.add(vedeni.skupina, rekord.skupina, bistro.skupina, lazne.skupina);
  const kotlina = new Kotlina(mapa, fyzika, ui, () => volby.zvuky); scena.add(kotlina.skupina); const helma = dil(tvarHelmy('#f07f1a')); postava.naHlavu(helma);
  const cakance = new Cakance(); scena.add(cakance.skupina);
  const stopy = new Stopy(mapa, cakance, (x, z) => vKotline(x, z) || zelene(x, z)); scena.add(stopy.skupina); kotlina.jezdci.prasi = (x, y, z) => stopy.oblak(x, y, z, 'hlina', 1.2, 0.8);
  const zvirata = new Zvirata(mapa, fyzika, chodci, (x, z) => zelene(x, z)); scena.add(zvirata.skupina);
  const lavicky = new Lavicky(scena, predmety, (x, z) => mapa.vyska(x, z)); ui.priBubline = (kde, cas) => promluv(kde, cas);
  const zrcadlo = new Zrcadlo(scena, mesto.skupina, [mesto.skupina, rozsev.skupina, jerab.skupina, kasna.skupina, pruceli.skupina]);

  let hraje = false;                       // false = běží úvod nebo prolet
  // --- uložená pozice: pokračujeme tam, kde hráč minule skončil ---
  h.presun(START.x, START.z);
  let poprve = true;
  try {
    const u = JSON.parse(sklad.getItem(ULOZENI) ?? 'null');
    if (u && [u.x, u.z, u.uhel].every(Number.isFinite) && mapa.zaOkrajem(u.x, u.z).kolik === 0) {
      h.presun(u.x, u.z); h.natoceni = kamera.uhel = u.uhel; poprve = false;
      if (Number.isFinite(u.hodina)) obloha.hodina = u.hodina % 24;
      if (!fyzika.jeVolno(u.x, h.poloha.y, u.z)) h.naUlici();
    }
  } catch { /* nevadí, začneme na náměstí */ }
  const jizda = new Jizda(mapa, fyzika, h, scena);
  if (!fyzika.jeVolno(h.poloha.x, h.poloha.y + 0.1, h.poloha.z)) h.naUlici();      // třeba uprostřed zaparkovaného auta
  const uloz = () => { try { sklad.setItem(ULOZENI, JSON.stringify({ x: h.poloha.x, z: h.poloha.z, uhel: kamera.uhel, ...(vnitrky.venku && { x: vnitrky.venku.x, z: vnitrky.venku.z, uhel: vnitrky.venku.u }), hodina: obloha.hodina })); jizda.uloz(); } catch { /* soukromý režim */ } };
  setInterval(() => { if (!ui.otevreno) uloz(); }, 4000); addEventListener('pagehide', () => { if (hraje) uloz(); });

  // --- kvalita: automatika začne na střední a podle plynulosti ji upraví ---
  const DOLU = { vysoka: 'stredni', stredni: 'svizna', svizna: 'nizka', nizka: 'uspora', uspora: 'uspora' } as const;      // o stupeň níž, když mobil nestíhá
  let auto: keyof typeof KVALITA = 'stredni', pomalu = 0, rychle = 0, smiZvysit = true;
  const velikost = () => { kreslic.setPixelRatio(Math.min(devicePixelRatio, uroven().ostrost)); kreslic.setSize(innerWidth, innerHeight, false); kamera.zmenVelikost(); };
  const uroven = () => KVALITA[volby.kvalita === 'auto' ? auto : volby.kvalita];
  // Z mraků je vidět dál; jak prolet klesá, výhled se zkrátí na běžnou míru.
  const nastavDohled = () => {
    const k = uroven().dohled, vys = hraje ? 0 : 1 - Math.min(1, Math.max(0, (prolet.t - 2.5) / 3.5)), d = k + Math.max(0, 1650 - k) * vys;
    mesto.dohled = obloha.mlha.far = d; obloha.mlha.near = d * (0.25 + 0.13 * vys);
  };
  const pouzijKvalitu = () => {
    const k = uroven();
    nastavDohled(); mesto.jemnyTeren = k.teren; mesto.drobnosti = k.drobnosti; rozsev.blizko = k.stromyBlizko; rozsev.daleko = k.stromyDaleko; rozsev.travaDo = k.trava; chodci.pocet = k.chodci; zvirata.mnozstvi = k.chodci > 12 ? 1 : 0.5; lavicky.najednou = k.chodci > 12 ? 2 : k.chodci > 7 ? 1 : 0;
    obloha.nastavStiny(k.stin, k.dosahStinu); spolecne.uJemne.value = k.jemne; vzhled.nastav(volby.kvalita === 'auto' && auto === 'uspora' ? 0 : 1);
    velikost(); rozsev.obnov(kamera.oko, true);
  };
  const hlidejPlynulost = () => {
    if (volby.kvalita !== 'auto') return;
    pomalu = ladeni.fps < 33 ? pomalu + 1 : 0; rychle = ladeni.fps > 56 ? rychle + 1 : 0;
    if (pomalu >= (auto === 'stredni' ? 5 : 8) && auto !== 'uspora') { auto = DOLU[auto]; pomalu = 0; smiZvysit = false; pouzijKvalitu(); }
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
  chodci.obnov(0, h.poloha.x, h.poloha.z, null); prolet.priprav(poprve, h.poloha); kamera.skoc(h.poloha);
  let minulaKvalita = JSON.stringify(volby.kvalita);
  Object.assign(akce, {
    zaseknuti: () => { if (linka.bezi) linka.vystup(); else if (vnitrky.uvnitr) vnitrky.keDverim(); else if (jizda.aktivni) jizda.zaseknuti(); else h.naUlici(); },
    nasednout: () => { if (ui.otevreno || vnitrky.uvnitr || stovka.bezi) return; if (jizda.aktivni) jizda.vystupuje = true; else { const v = jizda.pobliz(); if (v && h.pivo > 0) ui.hlaska(`Po alkoholu se neřídí. Ani na kole. Procházka ještě ${Math.ceil(h.pivo)} vteřin.`, 4); else if (v) jizda.nasedni(v); } },
    privolej: (t: Typ) => { linka.zrus(); if (vnitrky.uvnitr) vnitrky.venHned(); jizda.privolej(t); }, kamera: () => { if (!ui.otevreno && !kamera.foto && !vnitrky.uvnitr) kamera.prepni(); }, preskocit: konecProletu, start: () => zacniProlet(poprve),
    namesti: () => { linka.zrus(); if (vnitrky.uvnitr) vnitrky.venHned(); if (jizda.aktivni) jizda.vystup(); prusvih.konec(); h.presun(START.x, START.z); h.natoceni = kamera.uhel = 0; zbytek = 0; zacniProlet(true); },
    zmena: () => { pouzijVolby(); const k = JSON.stringify(volby.kvalita); if (k !== minulaKvalita) { minulaKvalita = k; auto = 'stredni'; smiZvysit = true; pouzijKvalitu(); } },
  });
  const vic = { chodniky, obloha } as Vic, mise = new Mise({ mapa, fyzika, graf, h, jizda, prusvih, ui, scena, postava, kamera, vibruj, zvuky: () => volby.zvuky, vic });
  mise.rozhovor.priPsani = () => promluv(h.poloha, 0.15, postava, 4);      // kdo zrovna mluví v rozhovoru, hýbe pusou
  const lide = new Lide({ mapa, fyzika, graf, h, jizda, prusvih, ui, scena, postava, kamera, vibruj, zvuky: () => volby.zvuky, mise, chodci, obloha, naHrbitove, vic });
  const nastroje = new Nastroje({ mapa, fyzika, h, jizda, prusvih, ui, scena, postava, kamera, chodci, lide, obloha, naHrbitove, vibruj, zvuky: () => volby.zvuky });
  Object.assign(vic, { lide, nastroje, rozhovor: mise.rozhovor, zahradka: mise.zahradka, majak: mise.majak, mise });
  const vnitrky = new Vnitrky({ h, ui, postava, prusvih, mise, jizda, nastroje, obloha, kamera, ovladani, fyzika, mapa, scena, kreslic, zvuky: () => volby.zvuky, vibruj });
  const linka = vnitrky.linka = new Autobus({ mapa, fyzika, graf, h, kamera, ovladani, ui, chodci, scena, zvuky: () => volby.zvuky, vibruj, postava: (je) => postava.ukaz(je) });
  lide.nakup = vnitrky.nakup; vnitrky.povidej = (id, n) => lide.mluvUvnitr(id, n.f);
  const pozar = new Pozar({ mapa, fyzika, graf, h, jizda, mise, prusvih, ui, nastroje, postava, scena, zvuky: () => volby.zvuky, vibruj }); lide.navic.vendelin = () => ({ ...dataPozar.vendelin, ...(pozar.smiCvicit ? { udelej: () => pozar.cvicny() } : { odpoved: dataPozar.vendelin.nejde, udelej: null }) });
  const stovka = new Stovka({ mapa, fyzika, h, postava, lide, nastroje, prusvih, ui, scena, zvuky: () => volby.zvuky, vibruj }), nabidka = new Nabidka(h), zacniStovku = () => { ovladani.pust(); if (jizda.aktivni) jizda.vystup(); stovka.zacni(); };
  nabidka.mista.push({ ...stovka.start, r: 4.5, text: dataStovka.texty.nabidka, udelej: zacniStovku }); lide.navic.hajny = () => ({ ...dataStovka.hajny, ...(mise.bezi || lide.prosba ? { odpoved: dataStovka.hajny.nejde, udelej: null } : { udelej: zacniStovku }) });
  const golf = new Golf({ mapa, fyzika, prusvih, scena, zvuky: () => volby.zvuky, vibruj, zavreno: () => ovladani.pust() }); nabidka.mista.push({ x: dataGolf.tlacitko.x, z: -dataGolf.tlacitko.sever, r: dataGolf.tlacitko.r, text: dataGolf.texty.nabidka, udelej: () => { ovladani.pust(); prusvih.konec(); golf.otevri(); } });
  const rybareni = new Rybareni({ mapa, nabidka, nakup: vnitrky.nakup, pamet: vnitrky.pamet, hry: vnitrky.hry, ui }); scena.add(rybareni.skupina);
  const satnik = new Satnik({ prusvih, zvuky: () => volby.zvuky, postava, nakup: vnitrky.nakup, mise, ui, kreslic, hlaska: (t) => ui.hlaska(t, 3) }); vnitrky.holic = () => satnik; $('postava-tl').onclick = () => { ui.zavriMobil(); ovladani.pust(); satnik.otevri(); };
  const telefon = new Telefon({ satnik: () => { ui.zavriMobil(); satnik.otevri(); }, nakup: vnitrky.nakup, nastroje, ui, mise, h, jizda, graf, mapa, obloha, prusvih, rekord, privolej: (t) => akce.privolej(t) });
  const ucty = new Ucty({ ulozVse: uloz, hlaska: (t) => ui.hlaska(t) }); ui.poVyberu = () => ucty.uvod(); ui.priOtevreni.hraci = () => ucty.otevriHrace(); ui.priOtevreni.zebricek = () => ucty.otevriZebricek();
  mise.rozhovor.priOtevreni = () => ovladani.pust();
  prusvih.onHlaska = (t, kde) => ui.bublina(t, kde); prusvih.onChycen = (kazani, pokuta, slib) => { ovladani.pust(); ui.kazani(kazani, pokuta, slib); vibruj(40); };
  const sipky = new Sipky({ prusvih, pivo: () => h.pivo, zvuky: () => volby.zvuky, vibruj, zavreno: () => ovladani.pust() }); vnitrky.sipky = () => { ovladani.pust(); sipky.otevri(); };
  ovladani.akce = { nasednout: () => akce.nasednout(), kamera: () => akce.kamera(), pauza: () => { if (vnitrky.hry.otevreny) { vnitrky.hry.zavri(); return; } if (golf.otevreny || sipky.otevreny) return; if (stovka.bezi) stovka.konec(); else ui.prepniPauzu(); }, mluv: () => { if ((vnitrky.uvnitr || !(pozar.stisk() || nabidka.stisk())) && !vnitrky.stisk()) mise.promluv(); }, nastroj: (dolu) => (dolu ? (nastroje.fotak.zapnuto ? nastroje.fotak.vyfot() : nastroje.stiskni()) : nastroje.pust()) };

  let minule = performance.now(), ulicePo = 0, okrajPo = 0, vodaPo = 0, klidPo = 0, skokKola = false, zdi = 0;
  const smer = { x: 0, z: 0 }, zem = new THREE.Vector3();
  // Co se ve městě hýbe nebo přepíná podle toho, odkud se kouká, a samotné vykreslení
  const okoli = (dt: number) => { nastavPohled(kamera.oko); if (vzhled.obnov(dt)) { rozsev.novy = vzhled.zapnuto; rozsev.prepocitej = true; } mesto.obnov(kamera.oko.position); kasna.obnov(kamera.oko.position); mista.obnov(kamera.oko.position); potrubi.sit.visible = Math.hypot(kamera.oko.position.x + 560, kamera.oko.position.z + 690) < 420; rekord.obnov(kamera.oko.position); bistro.obnov(kamera.oko.position); vedeni.obnov(kamera.oko.position); lazne.obnov(kamera.oko.position, performance.now() / 1000); golf.vidi(kamera.oko.position); rybareni.obnov(kamera.oko.position); hrbitov.obnov(kamera.oko.position); jerab.obnov(dt, kamera.oko.position); pruceli.obnov(obloha.hodina, kamera.oko.position); rozsev.obnov(kamera.oko); };
  const vykresli = (dt: number) => { kreslic.info.reset(); zrcadlo.obnov(kreslic, kamera.oko, dt, uroven().zrcadlo); kreslic.render(scena, kamera.oko); };
  kreslic.setAnimationLoop((ted) => {
    const dt = Math.min(0.1, Math.max(0, (ted - minule) / 1000)); minule = ted;
    spolecne.uCas.value = (spolecne.uCas.value + dt) % 3600; spolecne.uNovy.value = 0;      // uvnitř domů a v minihrách nový vzhled města neplatí; venku ho zapne okoli()
    ovladani.gamepad(dt); obloha.sila = vzhled.sila;
    if (satnik.otevreny) { $('dvere-tl').hidden = true; satnik.snimek(dt); ladeni.obnov(kreslic, h.poloha); return; }
    if (golf.otevreny || sipky.otevreny) { (golf.otevreny ? golf : sipky).snimek(dt); ladeni.obnov(kreslic, h.poloha); return; }
    if (vnitrky.hry.otevreny) { vnitrky.hry.snimek(dt); ladeni.obnov(kreslic, h.poloha); return; }
    if (vnitrky.vyhled) {      // z radniční věže se kreslí město, hráč zatím stojí uvnitř
      vnitrky.rozhled(dt); const v = kamera.oko.position; zem.set(v.x, 0, v.z); chodci.obnov(ui.otevreno ? 0 : dt, v.x, v.z, null); obloha.obnov(ui.otevreno ? 0 : dt, v, zem); okoli(dt); ui.obnov(dt); vykresli(dt); ladeni.obnov(kreslic, h.poloha); return;
    }
    if (linka.bezi) {      // hráč se veze autobusem
      linka.snimek(dt, !ui.otevreno); obloha.obnov(ui.otevreno ? 0 : dt, kamera.oko.position, linka.poloha); okoli(dt); ui.obnov(dt); vykresli(dt); if (ladeni.obnov(kreslic, linka.poloha) && !ui.otevreno && !document.hidden) hlidejPlynulost(); return;
    }
    if (vnitrky.uvnitr) { vnitrky.snimek(dt); if (ladeni.obnov(kreslic, h.poloha) && !ui.otevreno && !document.hidden) hlidejPlynulost(); return; }      // uvnitř se město nekreslí ani nehýbe
    if (!ui.otevreno) {
      ovladani.obnov();
      if (ovladani.skok) { if (jizda.aktivni) skokKola = true; else h.skoc(); ovladani.skok = false; }
      // Směr joysticku přepočítáme podle toho, kam se dívá kamera.
      const s = Math.sin(kamera.uhel), c = Math.cos(kamera.uhel), o = ovladani.smer;
      smer.x = o.x * c - o.y * s; smer.z = -o.x * s - o.y * c;
      fyzika.nactiOkoli(h.poloha.x, h.poloha.z);
      for (zbytek += dt; zbytek >= KROK; zbytek -= KROK) {
        if (stovka.bezi) continue;
        if (!jizda.aktivni) h.krok(KROK, smer);
        else {
          jizda.krok(KROK, { plyn: ovladani.plyn, zatacka: ovladani.zatacka, smyk: jizda.aktivni.typ === 'auto' && ovladani.drzi, skok: skokKola }); skokKola = false;
          const a = jizda.aktivni?.v; if (!a) continue;
          const odletelo = predmety.narazy(a); if (odletelo) { mise.naraz(); prusvih.pridej(odletelo * 11); vibruj(30); }
          if (a.naraz > 5 && zdi < 0) { zdi = 0.6; mise.naraz(); prusvih.pridej(Math.min(14, a.naraz * 0.8)); vibruj(Math.min(70, a.naraz * 5)); }
          zdi -= KROK; if (a.dopad > 6) vibruj(35); if (a.dopad > 9.5) mise.naraz(); a.dopad = 0;
          if (Math.abs(a.v) > 17 && !vKotline(a.poloha.x, a.poloha.z)) prusvih.pridej(KROK * 3.5);
        }
        mise.krok(KROK); if (ui.otevreno) break; nastroje.krok(KROK);
        prusvih.krok(KROK, { x: h.poloha.x, y: h.poloha.y, z: h.poloha.z, rychlost: h.rychlost });
      }
      const a = jizda.aktivni?.v ?? null;
      for (const c of chodci.obnov(dt, h.poloha.x, h.poloha.z, a ?? (pozar.vuz as Vozidlo | null))) { if (!a) continue; prusvih.pridej(12); ui.bublina(textyJizda.uskok[Math.floor(Math.random() * textyJizda.uskok.length)], c); }
      lavicky.obnov(dt, { hrac: h.poloha, vuz: a, hodina: obloha.hodina, mluvit: !mise.bezi, bublina: (t, kde, cas) => ui.bublina(t, kde, cas) }); zvirata.obnov(dt, { h, vuz: a, hodina: obloha.hodina, zvuky: volby.zvuky, bublina: (t, kde) => { if (!mise.bezi) ui.bublina(t, kde, 2); } }); predmety.obnov(dt); prusvih.obnov(dt, { x: h.poloha.x, y: h.poloha.y, z: h.poloha.z, rychlost: h.rychlost }, Math.min(1, zbytek / KROK), kamera.oko);
      // Na plácku za poštou se skoky na kole měří na desetiny a drží se rekord.
      if (jizda.nejdelsiSkok > 1.5 && jizda.aktivni?.typ === 'kolo' && jmenoMista(h.poloha.x, h.poloha.z) === dataPlac.jmeno) { const r = rekord.skok(jizda.nejdelsiSkok); ui.hlaska(r.text, r.rekord ? 3 : 2); if (r.rekord) vibruj(40); }
      else if (jizda.nejdelsiSkok > 5) ui.hlaska(textyJizda.skok.replace('{kolik}', jizda.nejdelsiSkok.toFixed(0)), 2); jizda.nejdelsiSkok = 0;
      if (a && a.marne > 2.5) { a.marne = -9; ui.hlaska(a.veVode ? textyJizda.vodaVuz : textyJizda.zaseknuteVuz, 4); }
      klidPo -= dt; if (a?.uBrany) { a.uBrany = false; a.marne = 0; if (klidPo < 0) { klidPo = 6; ui.hlaska(texty.hrbitovJizda, 4); } }
      const u = jizda.aktivni ? null : jizda.pobliz();
      ui.jizda(jizda.aktivni ? 'Vystoupit' : u ? NASEDNI[u.typ] : '', jizda.aktivni?.typ ?? null, Math.abs(jizda.aktivni?.v.v ?? 0) * 3.6, prusvih.kolik, prusvih.stav === 'honi', kotlina.stopky);
      if (h.dopad) { if (h.dopad > 5) vibruj(Math.min(60, h.dopad * 4)); h.dopad = 0; }

      if ((ulicePo -= dt) < 0) {
        ulicePo = 0.4; const misto = naHrbitove(h.poloha.x, h.poloha.z) ? texty.hrbitov : jmenoMista(h.poloha.x, h.poloha.z); if (misto) ui.ukazUlici(misto); else { const u = mapa.ulicePobliz(h.poloha.x, h.poloha.z, true); if (u.vzdalenost < 14) ui.ukazUlici(u.jmeno); }
      }
      okrajPo -= dt; vodaPo -= dt;
      if (h.zaOkrajem > 4 && okrajPo < 0) { okrajPo = 7; ui.hlaska(texty.okraj[Math.floor(Math.random() * texty.okraj.length)], 4); }
      if (h.veVode && vodaPo < 0) { vodaPo = 40; ui.hlaska(h.vBazenu ? texty.bazen : texty.voda); vibruj(25); }
      if (h.marne > 3) { h.marne = -8; ui.hlaska(texty.napovedaZasek, 4); }
    } else ovladani.skok = false;
    stovka.obnov(ui.otevreno ? 0 : dt); const cast = Math.min(1, zbytek / KROK), vKde = jizda.obnov(ui.otevreno ? 0 : dt, cast, ovladani.zatacka), kde = vKde ?? h.dopocti(cast), vuz = jizda.aktivni;
    const foto = kamera.foto; postava.ukaz(vuz?.typ !== 'auto' && (!foto || foto.selfie));      // foťákem se díváme očima postavy
    helma.visible = vuz?.typ === 'motorka';
    if (vuz) { if (vuz.typ === 'motorka') postava.naMotorce(vuz.model.skupina, vuz.v.naZemi ? kde.y : mapa.vyska(kde.x, kde.z), Math.min(1, vuz.v.letel * 4), jizda.rejd(vuz), vuz.v.otoceni.z); else if (vuz.typ === 'kolo') postava.naKole(vuz.model.skupina, vuz.v.draha, ovladani.plyn > 0 && vuz.v.naZemi, Math.min(kde.y, mapa.vyska(kde.x, kde.z) + 0.05), jizda.rejd(vuz), vuz.v.otoceni.z); }
    else postava.obnov(dt, kde, h.natoceni, ui.otevreno ? 0 : h.rychlost, h.naZemi, Math.min(kde.y, h.naZemi ? kde.y : mapa.vyska(kde.x, kde.z)), h.plave, h.vBazenu);
    cakance.obnov(ui.otevreno ? 0 : dt, h, mapa.hladina(h.poloha.x, h.poloha.z), mapa.vyska(h.poloha.x, h.poloha.z), !vuz);
    stopy.obnov(ui.otevreno ? 0 : dt, vuz, ovladani.plyn, vuz?.typ === 'auto' && ovladani.drzi, kamera.oko);
    stovka.poza(); nastroje.obnov(dt, hraje && !ui.otevreno && !vuz && !h.plave && !stovka.bezi, ui.otevreno);
    if (!vuz) postava.zagestikuluj(ui.otevreno ? 0 : dt); else postava.gesto = null;
    if (ui.otevreno) ovladani.smer = { x: 0, y: 0 };
    if (vuz?.typ === 'motorka' && volby.zvuky && !ui.otevreno) motor(0, 55 + Math.abs(vuz.v.v) * 9 + (vuz.v.naZemi ? 0 : 60) + (ovladani.plyn > 0 ? 25 : 0), 0.045 + (ovladani.plyn > 0 ? 0.02 : 0));
    kotlina.obnov(ui.otevreno ? 0 : dt, kamera.oko.position, h.poloha, vuz?.v ?? null, !ui.otevreno);
    kamera.obnov(dt, kde, ovladani, vuz && { uhel: vuz.v.uhel, v: vuz.v.v, auto: vuz.typ === 'auto' });
    stovka.kamera(kamera.oko, dt); mise.obnov(dt, kamera.oko, hraje && !foto); lide.obnov(dt, kamera.oko, hraje && !foto && !stovka.bezi); vnitrky.obnovVenku(hraje && !foto && !prolet.bezi, dt); vnitrky.kolo.obnov(dt, chodci, volby.zvuky); pozar.obnov(ui.otevreno ? 0 : dt, hraje && !foto && !ui.otevreno && !prolet.bezi && !stovka.bezi); pozar.drzeni(); nabidka.obnov(hraje && !foto && !ui.otevreno && !prolet.bezi && !stovka.bezi && !jizda.aktivni && !mise.bezi && !lide.prosba && !pozar.drzi);      // značky a šipky do fotky nepatří
    if (!hraje) { nastavDohled(); if (prolet.obnov(dt, kamera.oko)) konecProletu(); }
    kamera.oko.updateMatrixWorld();
    obloha.obnov(hraje && ui.otevreno && volby.doba === 'plyne' ? 0 : dt, kamera.oko.position, kde);
    okoli(dt); ui.obnov(dt); ui.obnovBublinu(dt, kamera.oko);
    vykresli(dt); nastroje.fotak.poRenderu(platno);
    if (ladeni.obnov(kreslic, h.poloha) && !ui.otevreno && !document.hidden) hlidejPlynulost();
  });
  if (ladeni.zapnuto) Object.assign(window, { hra: { vzhled, cakance, zvirata, lavicky, stopy, THREE: { ShaderMaterial: THREE.ShaderMaterial, DataTexture: THREE.DataTexture, OrthographicCamera: THREE.OrthographicCamera, WebGLRenderTarget: THREE.WebGLRenderTarget, Vector2: THREE.Vector2, DoubleSide: THREE.DoubleSide, RGBAFormat: THREE.RGBAFormat, FloatType: THREE.FloatType }, mesto, scena, chodniky, h, kamera, mapa, fyzika, kreslic, ovladani, obloha, prolet, volby, akce, konecProletu, rozsev, jizda, chodci, predmety, prusvih, graf, ui, kasna, pruceli, mise, zrcadlo, postava, hrbitov, naHrbitove, rekord, telefon, lide, nastroje, vnitrky, pozar, stovka, nabidka, sipky, golf, satnik, kotlina, linka, rybareni, DVERE } });   // pro automatickou zkoušku
  ui.nacteno(1); ui.pripraveno();
  // Uloží hru do telefonu, aby šla otevřít i bez internetu. Až teď, ať se to nepere s načítáním.
  if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => { /* hra funguje i bez toho */ });
}

spust().catch((chyba) => {
  console.error(chyba);
  $('stav').textContent = 'Něco se nepovedlo načíst. Zkus stránku obnovit, případně aktualizuj prohlížeč.';
});

// Mobil ve hře: plocha s ikonami, mapa s naváděním a batoh. Otevírání a zavírání obrazovek řeší rozhrani.ts, texty jsou v data/telefon.json.
import postavicka from '../data/postavicka.json';
import data from '../data/telefon.json';
import type { Typ } from './vozidlo';
import type { Graf } from './graf';
import type { Hrac } from './hrac';
import type { Jizda } from './jizda';
import type { Mapa } from './mapa';
import { Mapka, MISTA, type Bod, type Znacka } from './mapka';
import type { Mise } from './mise';
import type { Nakup } from './nakup';
import type { Nastroje } from './nastroje';
import type { Obloha } from './obloha';
import { jmenoMista } from './pojmenovana';
import type { Prusvih } from './prusvih';
import type { RekordPlacu } from './rekord';
import type { Rozhrani } from './rozhrani';

const $ = (id: string) => document.getElementById(id)!, T = data.texty;
const metry = (m: number) => (m < 950 ? `${Math.max(10, Math.round(m / 10) * 10)} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`);
interface Vyber extends Bod { jmeno: string; znacka: Znacka | null }

export class Telefon {
  readonly mapka = new Mapka($('mapa-platno') as HTMLCanvasElement); vyber: Vyber | null = null; cesta: Bod[] = []; private metru = 0; private dojde = false; private zbyva = 0; private poprve = true;

  constructor(private s: { ui: Rozhrani; mise: Mise; h: Hrac; jizda: Jizda; graf: Graf; mapa: Mapa; obloha: Obloha; prusvih: Prusvih; rekord: RekordPlacu; nastroje: Nastroje; nakup: Nakup; satnik: () => void; privolej: (typ: Typ) => void }) {
    const { ui } = s;
    ui.priMobilu = () => this.stavovyRadek(); ui.priOtevreni.mapa = () => this.otevriMapu(); ui.priOtevreni.batoh = () => this.batoh();
    this.mapka.naKlepnuti = (kde, znacka) => this.klepnuto(kde, znacka);
    $('mapa-plus').onclick = () => this.mapka.zvetsi(1.6); $('mapa-minus').onclick = () => this.mapka.zvetsi(1 / 1.6);
    $('mapa-ja').onclick = () => { this.mapka.stred(s.h.poloha, Math.max(1.4, this.mapka.meritko)); };
    $('mapa-mista').onclick = () => { const l = $('mapa-seznam'); l.hidden = !l.hidden; if (!l.hidden) this.seznam(); };
    $('mapa-ukaz').onclick = () => this.jdi(); $('mapa-zrus').onclick = () => { s.mise.nastavCil(null); this.vyberMisto(null); };
    $('mapa-privolej').onclick = () => { const z = this.vyber?.znacka; if (z && z.druh !== 'mise' && z.druh !== 'misto') { ui.zavriMobil(); s.privolej(z.druh); } };
    $('mapa-karta-zavri').onclick = () => this.vyberMisto(null);
    for (const [id, text] of [['mapa-ukaz', T.ukaz], ['mapa-zrus', T.zrus], ['mapa-privolej', T.privolej]]) $(id).textContent = text;
  }

  private stavovyRadek() {
    const h = this.s.obloha.hodina, cas = `${Math.floor(h)}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`; document.querySelectorAll('.t-cas').forEach((e) => { e.textContent = cas; });
    document.querySelectorAll('.t-mince').forEach((e) => { e.textContent = String(this.s.prusvih.mince); e.setAttribute('aria-label', T.mince.replace('{kolik}', String(this.s.prusvih.mince))); });
    $('menu').dataset.doba = h < 5.5 || h > 20.5 ? 'noc' : h < 8 || h > 18 ? 'vecer' : 'den';
  }

  // --- mapa ---
  private znacky(): Znacka[] {
    const { jizda, mise } = this.s, vozy = jizda.vozy.map(({ typ, v }): Znacka => ({ druh: typ, jmeno: T[typ], x: v.poloha.x, z: v.poloha.z })).filter((q) => q.druh !== jizda.aktivni?.typ);
    return [...MISTA, ...mise.naLidi().map((m): Znacka => ({ druh: 'misto', jmeno: m.jmeno, x: m.x, z: m.z, v: 3, barva: data.druhy.lide })), ...mise.naMapu().map((m): Znacka => ({ druh: 'mise', ...m })), ...vozy];
  }
  private prekresli() {
    const { h, jizda, mise } = this.s, a = jizda.aktivni?.v; this.mapka.ukaz({ hrac: { x: h.poloha.x, z: h.poloha.z, uhel: a ? a.uhel : h.natoceni }, znacky: this.znacky(), cil: this.vyber ?? mise.cilCesty(), cesta: this.cesta });
  }
  private otevriMapu() {
    $('mapa-seznam').hidden = $('mapa-chyba').hidden = true; const { h, mise } = this.s, c = mise.cilCesty(); this.vyber = null; this.cesta = [];
    this.mapka.stred(h.poloha, this.poprve ? 1.4 : this.mapka.meritko); this.poprve = false;
    if (c) this.vyberMisto({ x: c.x, z: c.z, jmeno: c.jmeno, znacka: null }, true); else this.vyberMisto(null);
    this.mapka.nacti().catch(() => { $('mapa-chyba').textContent = T.nenactena; $('mapa-chyba').hidden = false; });
  }
  private klepnuto(kde: Bod, znacka: Znacka | null) {
    if (!$('mapa-seznam').hidden) { $('mapa-seznam').hidden = true; return; }
    if (znacka) { this.vyberMisto({ x: znacka.x, z: znacka.z, jmeno: znacka.jmeno, znacka }); return; }
    const { mapa } = this.s; if (mapa.zaOkrajem(kde.x, kde.z).kolik) { this.vyberMisto(null); this.karta(T.okraj, ''); return; }
    const u = mapa.ulicePobliz(kde.x, kde.z, true); this.vyberMisto({ ...kde, jmeno: jmenoMista(kde.x, kde.z) ?? (u.vzdalenost < 45 ? u.jmeno : T.bod), znacka: null });
  }
  vyberMisto(v: Vyber | null, ukazCelou = false) {
    const { graf, h, jizda, mise } = this.s; this.vyber = v; this.cesta = [];
    if (!v) { $('mapa-karta').hidden = true; this.prekresli(); return; }
    // Cesta po stejné síti ulic, po které pak vedou žluté šipky.
    const od = graf.pobliz(h.poloha), body = graf.cesta(od, graf.pobliz(v), 6000, jizda.aktivni?.typ === 'auto').map((i) => ({ x: graf.x[i], z: graf.z[i] })), konec = body.at(-1) ?? h.poloha, vzduchem = Math.hypot(v.x - h.poloha.x, v.z - h.poloha.z);
    this.zbyva = Math.hypot(konec.x - v.x, konec.z - v.z); this.dojde = this.zbyva < 700 || vzduchem < 60; this.cesta = this.dojde ? [{ x: h.poloha.x, z: h.poloha.z }, ...body.slice(1), v] : [];
    this.metru = this.cesta.slice(1).reduce((a, b, i) => a + Math.hypot(b.x - this.cesta[i].x, b.z - this.cesta[i].z), 0);
    const c = mise.cilCesty(), stejny = !!c && Math.hypot(c.x - v.x, c.z - v.z) < 1, vuz = !!v.znacka && v.znacka.druh !== 'mise' && v.znacka.druh !== 'misto';
    this.karta(v.jmeno, mise.bezi ? (stejny ? T.cestou.replace('{kolik}', metry(this.metru)) : T.mise) : !this.dojde ? T.nedojdes : T.cestou.replace('{kolik}', metry(this.metru - this.zbyva)) + (this.zbyva > 60 ? T.terenem.replace('{kolik}', metry(this.zbyva)) : ''));
    $('mapa-ukaz').hidden = !!mise.bezi || !this.dojde || stejny; $('mapa-zrus').hidden = !!mise.bezi || !stejny; $('mapa-privolej').hidden = !vuz;
    if (ukazCelou && this.cesta.length > 1) { const k = $('mapa-karta'), vedle = k.offsetWidth < this.mapka.platno.clientWidth * 0.6; this.mapka.naCestu(this.cesta, vedle ? 0 : k.offsetHeight + 20, vedle ? k.offsetWidth + 20 : 0); } this.prekresli();
  }
  private karta(jmeno: string, popis: string) { $('mapa-karta').hidden = false; $('mapa-jmeno').textContent = jmeno; $('mapa-popis').textContent = popis; for (const id of ['ukaz', 'zrus', 'privolej']) $(`mapa-${id}`).hidden = true; }
  private jdi() {
    const v = this.vyber; if (!v) return; const { ui, mise } = this.s;
    mise.nastavCil({ x: v.x, z: v.z, jmeno: v.jmeno, dosah: v.znacka?.druh === 'misto' || this.zbyva > 60 ? 12 : Math.max(9, this.zbyva + 5) }); ui.zavriMobil(); ui.hlaska(T.vydej.replace('{co}', v.jmeno), 4);
  }
  private seznam() {
    const { x, z } = this.s.h.poloha, od = (m: Bod) => Math.hypot(m.x - x, m.z - z);
    $('mapa-seznam').replaceChildren(...[...MISTA].sort((a, b) => od(a) - od(b)).map((m) => {
      const b = document.createElement('button'), t = document.createElement('i'), j = document.createElement('span'), k = document.createElement('small'); t.style.background = m.barva!; j.textContent = m.jmeno; k.textContent = metry(od(m)); b.append(t, j, k);
      b.onclick = () => { $('mapa-seznam').hidden = true; this.vyberMisto({ x: m.x, z: m.z, jmeno: m.jmeno, znacka: m }, true); }; return b;
    })); $('mapa-seznam').scrollTop = 0;
  }

  // --- batoh: nástroje, oblečení a úspěchy ---
  private batoh() {
    const { mise, rekord, prusvih, nastroje, nakup } = this.s, n = nastroje.doBatohu(), k = nakup.doBatohu(() => this.batoh()), dil = (nadpis: string, ...co: Node[]) => { const d = document.createElement('section'), h = document.createElement('h3'); h.textContent = nadpis; d.append(h, ...co); return d; }, p = (t: string) => { const e = document.createElement('p'); e.textContent = t; return e; };
    const cepice = document.createElement('button'); cepice.id = 'batoh-cepice'; cepice.textContent = mise.textCepice(); cepice.onclick = () => { mise.prevlecCepici(); this.batoh(); };
    const upravit = document.createElement('button'); upravit.id = 'batoh-satnik'; upravit.textContent = postavicka.texty.otevri; upravit.onclick = this.s.satnik;
    $('batoh-obsah').replaceChildren(dil(n.nadpis, ...n.obsah), dil(k.nadpis, ...k.obsah), dil(T.obleceni, upravit, ...(mise.maCepici ? [cepice] : [])), dil(T.uspechy, p(T.mince.replace('{kolik}', String(prusvih.mince))), p(rekord.nej ? T.rekord.replace('{kolik}', rekord.nej.toFixed(1).replace('.', ',')) : T.bezRekordu), ...n.statistiky));
  }
}

// Průšvihoměr a strážník na kole, který bere předpisy až moc vážně.
import * as THREE from 'three';
import texty from '../data/prusvih.json';
import type { Fyzika } from './fyzika';
import type { Graf } from './graf';
import { naHrbitove } from './hrbitov';
import type { Mapa } from './mapa';
import { Postava, OBLEK } from './postava';
import { modelKola } from './stroje';
import { Vozidlo } from './vozidlo';
import { sklad } from './sklad';

const HONI_OD = 40, MINCE = 'kaplice-mince';
const vyber = <T>(p: T[]) => p[Math.floor(Math.random() * p.length)];
interface Cil { x: number; y: number; z: number; rychlost: number }

export class Prusvih {
  kolik = 0; stav: 'klid' | 'honi' | 'odjizdi' = 'klid'; readonly jezdec: Vozidlo; mince = 100; private hluk = false;
  private klid = 0; private imunita = 0; private postava = new Postava({ ...OBLEK, vrch: '#2f4a78', spodek: '#26314a', boty: '#1c1d22', vlasy: '#7b5a3a', batoh: null, cepice: '#26406e', vesta: '#e6e04a' }); private kolo = modelKola('#f0f0ea');
  private cesta: number[] = []; private hledej = 0; private vzdal = 0; private chyta = 0; private hlasi = 0; private stoji = 0; private odjezd = 0; private honiUz = 0;
  onHlaska: (text: string, kde: THREE.Vector3) => void = () => {}; onChycen: (kazani: string, pokuta: string, slib: string) => void = () => {};

  constructor(private mapa: Mapa, fyzika: Fyzika, private graf: Graf, scena: THREE.Scene) {
    this.jezdec = new Vozidlo('kolo', mapa, fyzika); this.jezdec.p.max = 18; this.postava.pridejDo(scena); scena.add(this.kolo.skupina); this.ukaz(false);
    try { const m = Number(sklad.getItem(MINCE) ?? 100); if (Number.isFinite(m) && m >= 0) this.mince = Math.floor(m); } catch { /* soukromý režim */ }
  }
  private ukaz(ano: boolean) { this.postava.ukaz(ano); this.kolo.skupina.visible = ano; }
  // hluk = průšvih kvůli megafonu, strážník pak mluví o něm
  pridej(o: number, hluk = false) { this.hluk = hluk; if (this.imunita > 0) return; this.kolik = Math.min(100, this.kolik + o); this.klid = 4; }
  private ulozMince() { try { sklad.setItem(MINCE, String(this.mince)); } catch { /* soukromý režim */ } }
  vydelej(kolik: number) { this.mince += kolik; this.ulozMince(); }
  // Pokuta zaplacená předem: na chvíli má hráč od strážníka klid.
  odpust(s: number) { this.imunita = s; this.kolik = 0; }
  konec() { this.kolik = 0; this.stav = 'klid'; this.ukaz(false); }

  // Postaví strážníka na ulici kousek od hráče, nejlíp mimo záběr.
  private naskoc(c: Cil, oko: THREE.Camera) {
    const smer = oko.getWorldDirection(new THREE.Vector3()), body = this.graf.poblizku(c.x, c.z, 62).filter((i) => Math.hypot(this.graf.x[i] - c.x, this.graf.z[i] - c.z) > 38 && this.graf.dal[i].length && !naHrbitove(this.graf.x[i], this.graf.z[i]));
    if (!body.length) return false;
    const vzadu = body.filter((i) => (this.graf.x[i] - oko.position.x) * smer.x + (this.graf.z[i] - oko.position.z) * smer.z < 0), i = vyber(vzadu.length ? vzadu : body);
    this.jezdec.presun(this.graf.x[i], this.graf.z[i], Math.atan2(this.graf.x[i] - c.x, this.graf.z[i] - c.z)); this.cesta = []; this.hledej = 0; this.stoji = 0; this.ukaz(true); return true;
  }

  // Pevný krok: strážník jede po ulicích za hráčem, nablízko rovnou k němu.
  krok(dt: number, c: Cil) {
    if (this.stav === 'klid') return;
    const j = this.jezdec, G = this.graf, d = Math.hypot(c.x - j.poloha.x, c.z - j.poloha.z); let x = c.x, z = c.z;
    if (this.stav === 'odjizdi' || d > 14) {
      if ((this.hledej -= dt) < 0) { this.hledej = 1.2; if (this.stav === 'honi') this.cesta = G.cesta(G.nejblizsi(j.poloha.x, j.poloha.z), G.nejblizsi(c.x, c.z)); }
      while (this.cesta.length > 1 && Math.hypot(G.x[this.cesta[0]] - j.poloha.x, G.z[this.cesta[0]] - j.poloha.z) < 5) this.cesta.shift();
      if (this.cesta.length > 1) { x = G.x[this.cesta[0]]; z = G.z[this.cesta[0]]; }
    }
    const r = Math.atan2(-(x - j.poloha.x), -(z - j.poloha.z)) - j.uhel, odchylka = Math.atan2(Math.sin(r), Math.cos(r));
    // Čím dál je, tím víc šlape, takže nezmizí hned. Po půl minutě ale začne být unavený.
    const chci = this.stav === 'odjizdi' ? 6 : d < 3 ? Math.max(0, d - 1.6) * 2 : Math.min(17, 7.5 + d * 0.13) * (1 - 0.5 * Math.min(1, Math.max(0, this.honiUz - 35) / 40)), brzdi = Math.abs(odchylka) > 1 ? 0.4 : 1;
    j.krok(dt, { plyn: j.v > chci * brzdi + 0.5 ? -0.5 : j.v < chci * brzdi ? 1 : 0, zatacka: Math.max(-1, Math.min(1, -odchylka * 2.4)), smyk: false, skok: false });
    this.stoji = Math.abs(j.v) < 0.7 && d > 4 ? this.stoji + dt : 0;
  }

  obnov(dt: number, c: Cil, cast: number, oko: THREE.Camera) {
    this.klid -= dt; this.imunita -= dt; const j = this.jezdec, d = Math.hypot(c.x - j.poloha.x, c.z - j.poloha.z);
    if (this.stav !== 'honi' && this.klid < 0) this.kolik = Math.max(0, this.kolik - dt * 5);
    if (this.stav !== 'honi' && this.kolik >= HONI_OD && this.naskoc(c, oko)) { this.stav = 'honi'; this.vzdal = this.chyta = this.honiUz = 0; this.hlasi = 5; this.onHlaska(vyber((this.hluk ? texty.straznik.megafon : texty.straznik).start), j.kde); }
    if (this.stav === 'honi') {
      this.honiUz += dt;
      if (this.stoji > 2.2 || d > 140 || (d > 25 && Math.abs(j.poloha.y - c.y) > 25)) if (d > 25) { if (d < 95) this.naskoc(c, oko); this.stoji = 0; }
      this.vzdal = d > 65 || naHrbitove(c.x, c.z) ? this.vzdal + dt : Math.max(0, this.vzdal - dt * 0.5);
      this.chyta = d < 3 && c.rychlost < 3 && Math.abs(c.y - j.poloha.y) < 3 ? this.chyta + dt : 0;
      if ((this.hlasi -= dt) < 0) { this.hlasi = 6 + Math.random() * 4; if (d < 45) this.onHlaska(vyber(texty.straznik.honi), j.kde); }
      if (this.vzdal > 6) { this.onHlaska(vyber(texty.straznik.vzdal), new THREE.Vector3(c.x, c.y + 0.6, c.z)); this.konec(); this.imunita = 4; }
      else if (this.chyta > 0.9) this.chyt();
    } else if (this.stav === 'odjizdi' && ((this.odjezd += dt) > 14 || d > 60)) { this.stav = 'klid'; this.ukaz(false); }
    if (this.stav !== 'klid') {
      j.dopocti(cast, dt); this.kolo.skupina.position.copy(j.kde); this.kolo.skupina.rotation.copy(j.otoceni); for (const k of this.kolo.kola) k.rotation.x = -j.draha / 0.34; this.kolo.kliky!.rotation.x = -j.draha * 1.7;
      this.postava.naKole(this.kolo.skupina, j.draha, j.v > 0.5, Math.min(j.kde.y, this.mapa.vyska(j.kde.x, j.kde.z) + 0.05));
    }
  }
  private chyt() {
    const S = texty.straznik, chtel = 8 + Math.round(this.kolik / 10), kolik = Math.min(chtel, this.mince); this.mince -= kolik; this.ulozMince();
    const o = this.hluk ? S.megafon : S; this.onChycen(vyber(o.kazani), kolik ? S.pokuta.replace('{kolik}', String(kolik)).replace('{zbyva}', String(this.mince)) : S.bezPenez, o.slib);
    this.kolik = 0; this.imunita = 6; this.stav = 'odjizdi'; this.odjezd = 0; this.chyta = 0;
    // Odjede po ulici pryč.
    const G = this.graf, tady = G.nejblizsi(this.jezdec.poloha.x, this.jezdec.poloha.z), pryc = G.poblizku(this.jezdec.poloha.x, this.jezdec.poloha.z, 80).filter((i) => G.dal[i].length && Math.hypot(G.x[i] - this.jezdec.poloha.x, G.z[i] - this.jezdec.poloha.z) > 60);
    this.cesta = pryc.length ? G.cesta(tady, vyber(pryc)) : [];
  }
}

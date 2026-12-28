// Stromy, lampy a lavičky. Stejný tvar se nakreslí najednou na mnoha místech (instancing), proto to telefon zvládne.
import * as THREE from 'three';
import type { Mapa } from './mapa';
import { vecZBlenderu } from './stroje';
import { barva, slep } from './tvary';
import type { Modely } from './modely';
import { dalkovy, latkaListi } from './stromy';
import { Trava } from './trava';
import { ocaruj, ROZSEV_BOD, ROZSEV_V, spolecne } from './svetlo';

// místa jsou roztříděná do čtverců, aby se rychle vybraly jen ty viditelné

const kuzel = (r: number, v: number, y: number, n: number, dno = false) => new THREE.ConeGeometry(r, v, n, 1, !dno).translate(0, y + v / 2, 0);

// Stromy mají výšku 1, zvětší se podle skutečné výšky.
const TVARY = {
  listnaty: () => slep(barva(new THREE.CylinderGeometry(0.018, 0.032, 0.42, 5, 1, true).translate(0, 0.19, 0), '#7a5c43'),
    barva(new THREE.IcosahedronGeometry(0.25, 1).scale(1, 1.05, 1).translate(0, 0.7, 0), '#6f9e4c'),
    barva(new THREE.IcosahedronGeometry(0.17, 0).translate(0.15, 0.5, 0.07), '#638f45'), barva(new THREE.IcosahedronGeometry(0.16, 0).translate(-0.13, 0.55, -0.1), '#7cab56')),
  listnatyDal: () => barva(new THREE.OctahedronGeometry(0.34, 0).scale(0.9, 1.15, 0.9).translate(0, 0.61, 0), '#69984a'),
  jehlicnan: () => slep(barva(new THREE.CylinderGeometry(0.014, 0.022, 0.2, 5, 1, true).translate(0, 0.09, 0), '#6b4f3a'),
    barva(kuzel(0.2, 0.42, 0.14, 7, true), '#3f6f4b'), barva(kuzel(0.155, 0.38, 0.36, 7, true), '#477a52'), barva(kuzel(0.1, 0.36, 0.64, 7, true), '#50855a')),
  // Bříza: bílý kmen, úzká světlá koruna a převislé větve
  briza: () => slep(barva(new THREE.CylinderGeometry(0.009, 0.02, 0.8, 5, 1, true).translate(0, 0.38, 0), '#ece9e0'), ...[0.12, 0.2, 0.29].map((y, i) => barva(new THREE.CylinderGeometry(0.019, 0.0195, 0.014, 5, 1, true).translate(0, y, 0), i % 2 ? '#4a4744' : '#2f2d2b')),
    barva(new THREE.IcosahedronGeometry(0.15, 1).scale(1, 1.75, 1).translate(0, 0.7, 0), '#93b45c'), barva(new THREE.IcosahedronGeometry(0.11, 0).scale(1, 1.7, 1).translate(0.11, 0.5, 0.05), '#86a853'), barva(new THREE.IcosahedronGeometry(0.1, 0).scale(1, 1.7, 1).translate(-0.1, 0.55, -0.07), '#a0bf68')),
  brizaDal: () => barva(new THREE.OctahedronGeometry(0.2, 0).scale(1, 1.95, 1).translate(0, 0.61, 0), '#8fb05a'),
  jehlicnanDal: () => barva(kuzel(0.17, 0.9, 0.1, 5), '#457650'),
  // Jednoduché verze do dálky
  lampaDal: () => slep(barva(new THREE.CylinderGeometry(0.04, 0.07, 5, 4, 1, true).translate(0, 2.5, 0), '#5b6266'), barva(new THREE.BoxGeometry(1.1, 0.07, 0.07).translate(0.5, 5, 0), '#5b6266'), barva(new THREE.BoxGeometry(0.6, 0.08, 0.22).translate(1.05, 5, 0), '#efe7cf', true)),
  lavickaDal: () => slep(barva(new THREE.BoxGeometry(0.38, 0.05, 1.7).translate(-0.02, 0.45, 0), '#a4683a'), barva(new THREE.BoxGeometry(0.04, 0.36, 1.7).rotateZ(0.2).translate(-0.26, 0.72, 0), '#a4683a'), ...[-0.66, 0.66].map((z) => barva(new THREE.BoxGeometry(0.4, 0.44, 0.05).translate(-0.03, 0.22, z), '#33373b'))),
  popelniceDal: () => slep(barva(new THREE.BoxGeometry(0.53, 0.86, 0.56).translate(0, 0.52, 0), '#335442'), barva(new THREE.BoxGeometry(0.6, 0.1, 0.64).translate(0, 0.98, 0), '#2b4738')),
  lampa: () => vecZBlenderu('lampa'), lavicka: () => vecZBlenderu('lavicka'), popelnice: () => vecZBlenderu('popelnice'),
};

interface Misto { x: number; y: number; z: number; w: number; u: number }
interface Ctverec { x: number; z: number; od: number; pocet: number }

class Druh {
  readonly sit: THREE.Mesh<THREE.InstancedBufferGeometry>;
  private misto: Float32Array; private uhel: Float32Array; private aM: THREE.InstancedBufferAttribute; private aU: THREE.InstancedBufferAttribute;
  constructor(tvar: THREE.BufferGeometry, readonly zdroj: { misto: Float32Array; uhel: Float32Array; ctverce: Ctverec[]; kus: number }, vitr: boolean, stin: boolean, nova?: ReturnType<typeof latkaListi>) {
    const n = zdroj.uhel.length;
    this.misto = new Float32Array(n * 4); this.uhel = new Float32Array(n);
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', tvar.getAttribute('position')); g.setAttribute('color', tvar.getAttribute('color')); if (nova) { g.setAttribute('normal', tvar.getAttribute('normal')); g.setAttribute('uv', tvar.getAttribute('uv')); g.setIndex(tvar.index); }
    this.aM = new THREE.InstancedBufferAttribute(this.misto, 4); this.aU = new THREE.InstancedBufferAttribute(this.uhel, 1);
    this.aM.setUsage(THREE.DynamicDrawUsage); this.aU.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('misto', this.aM); g.setAttribute('uhel', this.aU); g.instanceCount = 0;
    if (nova) { this.sit = new THREE.Mesh(g, nova.m); this.sit.frustumCulled = false; this.sit.receiveShadow = true; this.sit.castShadow = stin; if (stin) this.sit.customDepthMaterial = nova.d; return; }
    const uniformy = { uVitr: { value: vitr ? 1 : 0 }, uCasV: spolecne.uCas, uKoruna: { value: vitr ? 1 : 0 } };
    const oble = !!tvar.getAttribute('normal'); if (oble) { g.setAttribute('normal', tvar.getAttribute('normal')); g.setIndex(tvar.index); }
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: !oble }); m.userData.uniformy = uniformy; ocaruj(m, 'rozsev');
    this.sit = new THREE.Mesh(g, m); this.sit.frustumCulled = false; this.sit.receiveShadow = true;
    if (stin) {
      this.sit.castShadow = true;
      const d = new THREE.MeshDepthMaterial();      // stejné posunutí i pro výpočet stínu
      d.onBeforeCompile = (s) => { Object.assign(s.uniforms, uniformy); s.vertexShader = ROZSEV_V + s.vertexShader.replace('#include <begin_vertex>', ROZSEV_BOD); };
      this.sit.customDepthMaterial = d;
    }
  }
  // Vybere čtverce mezi vzdáleností od–do, které jsou před kamerou.
  vyber(kam: THREE.Vector3, sx: number, sz: number, kuzelu: number, od: number, dO: number) {
    let n = 0; const KUS = this.zdroj.kus;
    for (const c of this.zdroj.ctverce) {
      const dx = c.x - kam.x, dz = c.z - kam.z, d = Math.hypot(dx, dz);
      if (d < od || d >= dO || (d > KUS * 1.3 && (dx * sx + dz * sz) / d < kuzelu - KUS / d)) continue;
      this.misto.set(this.zdroj.misto.subarray(c.od * 4, (c.od + c.pocet) * 4), n * 4); this.uhel.set(this.zdroj.uhel.subarray(c.od, c.od + c.pocet), n); n += c.pocet;
    }
    this.sit.geometry.instanceCount = n; this.sit.visible = n > 0;
    this.aM.clearUpdateRanges(); this.aU.clearUpdateRanges(); this.aM.addUpdateRange(0, n * 4); this.aU.addUpdateRange(0, n);
    this.aM.needsUpdate = this.aU.needsUpdate = true;
  }
}

function roztrid(mista: Misto[], KUS = 60) {
  const klic = (m: Misto) => Math.floor(m.x / KUS) * 1000 + Math.floor(m.z / KUS);
  mista.sort((a, b) => klic(a) - klic(b));
  const misto = new Float32Array(mista.length * 4), uhel = new Float32Array(mista.length), ctverce: Ctverec[] = [];
  let minuly = NaN;
  mista.forEach((m, i) => {
    misto.set([m.x, m.y, m.z, m.w], i * 4); uhel[i] = m.u;
    if (klic(m) !== minuly) { minuly = klic(m); ctverce.push({ x: (Math.floor(m.x / KUS) + 0.5) * KUS, z: (Math.floor(m.z / KUS) + 0.5) * KUS, od: i, pocet: 0 }); }
    ctverce[ctverce.length - 1].pocet++;
  });
  return { misto, uhel, ctverce, kus: KUS };
}

export type Zdroj = ReturnType<typeof roztrid>;

export class Rozsev {
  readonly tvary = { lavicka: TVARY.lavicka(), popelnice: TVARY.popelnice() }; readonly predmety: Record<'lavicka' | 'popelnice', Zdroj>;
  readonly skupina = new THREE.Group(); blizko = 130; daleko = 650; prepocitej = false;
  private druhy: { d: Druh; jak: 'blizko' | 'daleko' | 'drobnost' | 'drobnostDal'; vzhled?: 0 | 1 }[] = []; novy = false; travaDo = 0; private minule = new THREE.Vector3(1e9); private smer = new THREE.Vector3(); private staryX = 0; private staryZ = 0;

  private stromy: Zdroj[] = []; private trava: Trava | null = null;

  // Přidá stromy, trávu a kytky z Blenderu. roste(x, z) = je tam zelená plocha?
  pridejNove(modely: Modely, roste: (x: number, z: number) => boolean, mapa: Mapa) {
    const pridej = (tvar: THREE.BufferGeometry, z: Zdroj, jak: 'blizko' | 'daleko', kura: string) => { const d = new Druh(tvar, z, true, jak === 'blizko', latkaListi(jak === 'blizko' ? 0 : 1, kura)); this.druhy.push({ d, jak, vzhled: 1 }); this.skupina.add(d.sit); };
    [['lipa', 4, '#7a6350'], ['smrk', 6, '#6f5744'], ['briza', 5, '#e2ded2']].forEach(([j, pole, kura], i) => { pridej(modely[j as string], this.stromy[i], 'blizko', kura as string); pridej(dalkovy(pole as number), this.stromy[i], 'daleko', kura as string); });
    this.trava = new Trava(mapa, roste); this.skupina.add(this.trava.skupina); this.prepocitej = true;
  }

  constructor(mapa: Mapa) {
    const stromy: Misto[][] = [[], [], []], S = mapa.stromy;
    for (let i = 0; i < S.length; i += 4) { const v = Math.abs(S[i + 3]); stromy[S[i + 3] < 0 ? 2 : v & 1].push({ x: S[i] / 10, y: S[i + 2] / 10 - 0.15, z: -S[i + 1] / 10, w: (v >> 1) / 10, u: S[i] * 1.7 }); }      // záporné číslo je bříza, liché jehličnan
    const cti = (p: Int16Array) => Array.from({ length: p.length / 4 }, (_, i) => ({ x: p[i * 4] / 10, y: p[i * 4 + 2] / 10 - 0.05, z: -p[i * 4 + 1] / 10, w: 1, u: p[i * 4 + 3] / 100 }));
    
    const pridej = (tvar: THREE.BufferGeometry, z: Zdroj, jak: 'blizko' | 'daleko' | 'drobnost' | 'drobnostDal', vzhled?: 0 | 1) => {
      const d = new Druh(tvar, z, jak === 'blizko' || jak === 'daleko', jak === 'blizko' || jak === 'drobnost'); this.druhy.push({ d, jak, vzhled }); this.skupina.add(d.sit);
    };
    for (const [i, [blizky, daleky]] of [[TVARY.listnaty(), TVARY.listnatyDal()], [TVARY.jehlicnan(), TVARY.jehlicnanDal()], [TVARY.briza(), TVARY.brizaDal()]].entries()) { const z = this.stromy[i] = roztrid(stromy[i], 30); pridej(blizky, z, 'blizko', 0); pridej(daleky, z, 'daleko', 0); }
    const lampy = roztrid(cti(mapa.lampy), 30); pridej(TVARY.lampa(), lampy, 'drobnost'); pridej(TVARY.lampaDal(), lampy, 'drobnostDal'); this.predmety = { lavicka: roztrid(cti(mapa.lavicky), 30), popelnice: roztrid(cti(mapa.lampy).filter((_, i) => i % 4 === 1).map((l) => {
      const x = l.x + Math.sin(l.u) * 1.1, z = l.z + Math.cos(l.u) * 1.1; return { ...l, x, z, y: mapa.vyska(x, z) };       // popelnice stojí vedle každé čtvrté lampy
    }), 30) };
    for (const d of ['lavicka', 'popelnice'] as const) { pridej(this.tvary[d], this.predmety[d], 'drobnost'); pridej(TVARY[`${d}Dal`](), this.predmety[d], 'drobnostDal'); }
  }

  // Do jaké vzdálenosti se vejde nejvýš STROMU celých stromů
  private stromu(kam: THREE.Vector3, sx: number, sz: number, kuzelu: number) {
    const v: [number, number][] = [], nej = this.blizko * 0.62; for (const z of this.stromy) for (const c of z.ctverce) { const dx = c.x - kam.x, dz = c.z - kam.z, d = Math.hypot(dx, dz); if (d < nej && !(d > z.kus * 1.3 && (dx * sx + dz * sz) / d < kuzelu - z.kus / d)) v.push([d, c.pocet]); }
    v.sort((a, b) => a[0] - b[0]); let n = 0; for (const [d, p] of v) { n += p; if (n > this.nejvicStromu && d > 24) return d; } return nej;
  }
  nejvicStromu = 110;

  obnov(oko: THREE.PerspectiveCamera, vzdy = false) {
    oko.getWorldDirection(this.smer);
    const d = Math.hypot(this.smer.x, this.smer.z), svisle = d < 0.45;      // při pohledu shora bereme vše kolem
    const sx = this.smer.x / (d || 1), sz = this.smer.z / (d || 1);
    const pulUhlu = Math.atan(Math.tan(oko.fov * Math.PI / 360) * Math.max(1, oko.aspect)) + 0.16;
    if (this.trava) { if (this.prepocitej) this.trava.prepocitej = true; this.trava.obnov(oko.position, this.smer, pulUhlu, this.novy ? this.travaDo : 0); }
    if (!vzdy && !this.prepocitej && oko.position.distanceToSquared(this.minule) < 16 && sx * this.staryX + sz * this.staryZ > 0.992) return;
    this.prepocitej = false; this.minule.copy(oko.position); this.staryX = sx; this.staryZ = sz;
    const kuzelu = svisle ? -2 : Math.cos(Math.min(3, pulUhlu / Math.max(0.5, d)));
    // Nové stromy mají v dálce hezčí náhradu, stačí je kreslit celé blíž. V lese ještě blíž, aby jich nebylo moc naráz.
    const mez = this.novy ? this.stromu(oko.position, sx, sz, kuzelu) : this.blizko;
    for (const { d: druh, jak, vzhled } of this.druhy) {
      if (vzhled !== undefined && (vzhled === 1) !== this.novy) { druh.sit.visible = false; continue; }
      if (jak === 'blizko') druh.vyber(oko.position, sx, sz, kuzelu, 0, vzhled ? mez : this.blizko);
      else if (jak === 'daleko') druh.vyber(oko.position, sx, sz, kuzelu, vzhled ? mez : this.blizko, this.daleko);
      else if (jak === 'drobnost') druh.vyber(oko.position, sx, sz, kuzelu, 0, 38);
      else druh.vyber(oko.position, sx, sz, kuzelu, 38, this.blizko * 1.9);
    }
  }
}

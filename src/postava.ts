// Panáček složený z jednoduchých tvarů. Chůze, běh i šlapání se počítají, nejsou to hotové animace.
import * as THREE from 'three';
import { TRVA, type Hraje } from './gesta-pohyb';
import { OBLEK, sesij, tvarHlavy, tvarNohy, tvarRuky, tvarTrupu, type Kosti, type Vzhled, zdalky } from './postava-tvary';
import { hladka } from './tvary';

export { OBLEK, type Vzhled };

export type Naradi = 'florbalka' | 'baterka' | 'megafon' | 'selfie' | 'kosik' | 'salek';

// Klouby postavy. Model je jeden kus, ohýbá ho grafická karta podle nich (říká se tomu kostra).
const HLAVA = 0.72, KOLENO = 0.38, KOTNIK = 0.74, LOKET = 0.24, KOSTI = { trup: 0, hlava: 1, oci: 2, pusa: 3, oboci: 4, noha: 5, lytko: 7, chodidlo: 9, ruka: 11, predlokti: 13 };
const prechod = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const kloub = (kam: THREE.Object3D, x: number, y: number, z: number) => { const b = new THREE.Bone(); b.position.set(x, y, z); kam.add(b); return b; };

// Měkký kulatý stín pod nohama, jeden obrázek pro všechny postavy
let stinovy: THREE.CanvasTexture | null = null;
const mekky = () => { if (stinovy) return stinovy; const p = document.createElement('canvas'); p.width = p.height = 64; const c = p.getContext('2d')!, g = c.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, '#fff'); g.addColorStop(0.45, '#999'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); return stinovy = new THREE.CanvasTexture(p); };
// Všechny postavy, které jsou zrovna ve scéně. Když někdo promluví, najde se podle místa a hýbe pusou.
const vsechny = new Set<Postava>();
export function promluv(kde: { x: number; y: number; z: number }, cas: number, krome?: Postava, dal = 1.1) {
  let nej: Postava | null = null, d = dal; for (const p of vsechny) { if (p === krome || !p.telo.visible) continue; const q = p.telo.position, v = Math.hypot(q.x - kde.x, q.z - kde.z); if (Math.abs(q.y - kde.y) < 2.5 && v < d) { d = v; nej = p; } } if (nej) nej.mluvi = Math.max(nej.mluvi, cas);
}
// Opravdový stín mají jen lidé poblízku, dál stačí tmavý flíček pod nohama.
export function stinyLidi(kde: THREE.Vector3) { for (const p of vsechny) { const d = p.telo.position.distanceToSquared(kde); p.vrhej(d < 26 ** 2); p.daleko = d > (p.daleko ? 27 : 30) ** 2; } }

export class Postava {
  readonly telo = new THREE.Group();
  readonly trup = new THREE.Bone(); readonly hlava: THREE.Bone; drzi = false; gesto: Hraje | null = null; mluvi = 0; private nohy: THREE.Bone[] = []; private ruce: THREE.Bone[] = []; private lytka: THREE.Bone[] = []; private chodidla: THREE.Bone[] = []; private predlokti: THREE.Bone[] = [];
  // Nástroj: drzak je v pravé ruce a drží vodorovně, hul (florbalka) visí na těle a dá se s ní švihnout.
  readonly drzak = new THREE.Group(); readonly hul = new THREE.Group(); naradi: Naradi | null = null; svih = 0; zvednuto = 0;
  readonly stin: THREE.Mesh; private faze = 0; private lezi = 0; private oci: THREE.Bone; private pusa: THREE.Bone; private oboci: THREE.Bone; private mrk = Math.random() * 4; private vzhled = OBLEK; private sestavit = true; private jenTrup = false;
  private sit: THREE.SkinnedMesh;

  constructor(o: Vzhled = OBLEK) {
    this.trup.position.y = 0.82; this.telo.add(this.trup); this.hlava = kloub(this.trup, 0, HLAVA, 0); this.oci = kloub(this.hlava, 0, 0.9 - HLAVA, -0.17); this.pusa = kloub(this.hlava, 0, 0.805 - HLAVA, -0.178); this.oboci = kloub(this.hlava, 0, 0.955 - HLAVA, -0.17);
    for (const s of [-1, 1]) {
      const n = kloub(this.telo, 0.11 * s, 0.84, 0), l = kloub(n, 0, -KOLENO, 0), r = kloub(this.trup, 0.28 * s, 0.6, 0); r.rotation.z = 0.12 * s;
      this.nohy.push(n); this.lytka.push(l); this.chodidla.push(kloub(l, 0, KOLENO - KOTNIK, 0)); this.ruce.push(r); this.predlokti.push(kloub(r, 0, -LOKET, 0));
    }
    this.sit = new THREE.SkinnedMesh(new THREE.BufferGeometry(), hladka); this.sit.castShadow = this.sit.receiveShadow = true; this.sit.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 2.3); this.telo.add(this.sit);
    this.telo.updateMatrixWorld(true); this.sit.bind(new THREE.Skeleton([this.trup, this.hlava, this.oci, this.pusa, this.oboci, ...this.nohy, ...this.lytka, ...this.chodidla, ...this.ruce, ...this.predlokti]), new THREE.Matrix4());
    this.oblec(o);
    this.drzak.position.y = LOKET - 0.52; this.predlokti[1].add(this.drzak); this.trup.add(this.hul);
    this.stin = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.05).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: '#000', alphaMap: mekky(), transparent: true, opacity: 0.34, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    this.stin.renderOrder = 2;
  }
  // Převlékne postavu: tvary se vymění, pohyb a věci v rukou zůstanou. Model se sešije, až když je postava opravdu vidět.
  oblec(o: Vzhled) { this.vzhled = o; this.sestavit = true; this.telo.scale.set(o.sirka * o.vyska, o.vyska, o.sirka * o.vyska); }
  bezNohou() { this.jenTrup = this.sestavit = true; }
  // Zblízka podrobný model, zdálky jednoduchý. Oba se sešijí, až když jsou potřeba.
  private modely: [THREE.BufferGeometry | null, THREE.BufferGeometry | null] = [null, null]; private ukazuje = -1; daleko = false;
  private zahod() { this.sit.geometry.dispose(); for (const g of this.modely) g?.dispose(); this.modely = [null, null]; this.ukazuje = -1; }
  sestav() {
    const d = this.daleko ? 1 : 0; if (this.sestavit) { this.sestavit = false; this.zahod(); } if (this.ukazuje === d) return; this.ukazuje = d; if (this.modely[d]) { this.sit.geometry = this.modely[d]!; return; }
    zdalky.ano = this.daleko; const o = this.vzhled, K = KOSTI, stoji: [number, number, number] = [K.trup, K.trup, 0], sukne = o.triko === 'saty' || o.kalhoty === 'sukne';
    // Trup: sukně se trochu veze s nohama
    const telo = tvarTrupu(o).map((g) => ({ g, m: new THREE.Matrix4().makeTranslation(0, 0.82, 0), kosti: ((x: number, y: number, z: number) => (sukne && y < -0.03 ? [K.noha, K.noha + 1, prechod(-0.12, 0.12, x), K.trup, 1 - prechod(-0.03, -0.24, y) * (0.62 - 0.33 * Math.sign(z) * Math.min(1, Math.abs(z) * 8))] : stoji)) as Kosti }));
    const kostHlavy: Record<string, number> = { o: K.oci, p: K.pusa, b: K.oboci }, hlava = tvarHlavy(o).map((g, i) => { const k = kostHlavy[g.userData.kloub as string] ?? K.hlava; return { g, m: new THREE.Matrix4().makeTranslation(0, 0.82, 0), kosti: ((_x: number, y: number) => (i ? [k, k, 0] : [K.hlava, K.trup, prechod(0.75, 0.66, y)])) as Kosti }; });
    const koncetiny = [0, 1].flatMap((i) => { const s = i ? 1 : -1; return [
      ...(this.jenTrup ? [] : tvarNohy(o)).map((g) => ({ g, m: new THREE.Matrix4().makeTranslation(0.11 * s, 0.84, 0), kosti: ((_x: number, y: number) => (y < -0.6 ? [K.lytko + i, K.chodidlo + i, prechod(-0.70, -0.76, y)] : [K.noha + i, K.lytko + i, prechod(-0.31, -0.45, y)])) as Kosti })),
      ...tvarRuky(o, s).map((g) => ({ g, m: new THREE.Matrix4().makeRotationZ(0.12 * s).setPosition(0.28 * s, 1.42, 0), kosti: ((_x: number, y: number) => [K.ruka + i, K.predlokti + i, prechod(-0.18, -0.30, y)]) as Kosti }))]; });
    this.sit.geometry = this.modely[d] = sesij([...telo, ...hlava, ...koncetiny]); zdalky.ano = false;
  }
  // Čepice, helma nebo závoj: drží na hlavě, i když se otočí
  naHlavu(o: THREE.Object3D) { o.position.y -= HLAVA; this.hlava.add(o); }
  // Ohne nohu nebo ruku tak, aby konec dosáhl na dané místo (výška a hloubka od kyčle nebo ramene).
  private dosah(horni: THREE.Bone, dolni: THREE.Bone, dy: number, dz: number, L1: number, L2: number, koleno: boolean, odecti = 0) {
    const d = Math.max(Math.abs(L1 - L2) + 0.02, Math.min(L1 + L2 - 0.004, Math.hypot(dy, dz))), smer = Math.atan2(-dz, -dy), a = Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)), k = Math.PI - Math.acos((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2));
    horni.rotation.x = smer + (koleno ? a : -a) - odecti; dolni.rotation.x = koleno ? -k : k;
  }
  // Mrkání, pohled kolem sebe a pusa při řeči
  private zije(dt: number, klid: number) {
    this.mrk -= dt; if (this.mrk < -0.13) this.mrk = 1.6 + Math.random() * 3.6; const z = this.mrk < 0 ? Math.max(0.08, Math.abs(this.mrk + 0.065) / 0.065) : 1; this.oci.scale.y = z; const t = performance.now() / 1000 + this.telo.id;
    this.mluvi = Math.max(0, this.mluvi - dt); const m = this.mluvi > 0 ? Math.abs(Math.sin(t * 11) * Math.sin(t * 5.3)) : 0; this.pusa.scale.set(1 - m * 0.2, 1 + m * 2.4, 1); this.oboci.position.y = 0.955 - HLAVA + m * 0.008 + 0.008 * Math.max(0, Math.sin(t * 0.61)) ** 8;
    this.hlava.rotation.y += (klid * 0.34 * Math.sin(t * 0.37) * Math.sin(t * 0.83) - this.trup.rotation.y * 0.6 - this.hlava.rotation.y) * Math.min(1, dt * 5); this.hlava.rotation.x = klid * 0.05 * Math.sin(t * 0.53) + m * 0.04 - this.trup.rotation.x * 0.75;
  }
  vrhej(ano: boolean) { this.sit.castShadow = ano; }
  pridejDo(scena: THREE.Scene) { vsechny.add(this); scena.add(this.telo, this.stin); }
  odeber() { vsechny.delete(this); this.zahod(); this.telo.removeFromParent(); this.stin.removeFromParent(); this.telo.traverse((m) => { if (m instanceof THREE.Mesh) m.geometry.dispose(); }); this.sit.skeleton.dispose(); this.stin.geometry.dispose(); (this.stin.material as THREE.Material).dispose(); }
  ukaz(ano: boolean) { this.telo.visible = this.stin.visible = ano; }

  // rychlost v m/s, zeme = výška země pod nohama
  obnov(dt: number, kde: THREE.Vector3, natoceni: number, rychlost: number, naZemi: boolean, zeme: number, plave = false, veVode = false) {
    this.sestav(); this.lezi += ((plave && rychlost > 0.35 ? 1 : 0) - this.lezi) * Math.min(1, dt * 5);      // plavání: tělo se položí na hladinu, na místě se jen šlape voda
    this.trup.rotation.y = 0; this.nohy[0].rotation.z = this.nohy[1].rotation.z = 0; this.ruce[0].rotation.z = -0.12; this.ruce[1].rotation.z = 0.12;      // zbytky po gestu
    const l = this.lezi, vzad = 0.95 * l;
    this.telo.position.set(kde.x + Math.sin(natoceni) * vzad, kde.y + 0.05 + 0.72 * l, kde.z + Math.cos(natoceni) * vzad); this.telo.rotation.set(-1.3 * l, natoceni, 0, 'YXZ');
    const beh = Math.min(1, rychlost / 7), hyb = Math.min(1, rychlost / 1.6);
    this.faze += dt * (rychlost > 0.1 ? 4.5 + rychlost * 1.25 : 0);
    const cil = (o: THREE.Object3D, x: number) => { o.rotation.x += (x - o.rotation.x) * Math.min(1, dt * 18); };
    const f = this.faze, kyv = Math.sin(f) * hyb * (0.45 + beh * 0.42), [l0, l1] = this.lytka, [c0, c1] = this.chodidla, [p0, p1] = this.predlokti;
    // Noha, která jde dopředu, se pokrčí v koleni a zvedne špičku; ta druhá se odrazí.
    const koleno = (q: number) => -(0.06 + hyb * (0.1 + (0.62 + beh * 0.85) * Math.max(0, Math.cos(q + 0.25)) ** 1.4)), spicka = (q: number) => hyb * (0.22 * Math.sin(q + 0.5) - 0.35 * Math.max(0, -Math.sin(q + 0.9)));
    this.ruce[0].rotation.y = this.ruce[1].rotation.y = 0;
    if (plave) {
      const t = performance.now() / 1000, kop = Math.sin(t * 11) * (0.15 + 0.15 * l); this.nohy[0].rotation.x = kop; this.nohy[1].rotation.x = -kop; l0.rotation.x = -0.25 - kop * 0.5; l1.rotation.x = -0.25 + kop * 0.5; c0.rotation.x = c1.rotation.x = -0.7 * l; p0.rotation.x = p1.rotation.x = 0.35;
      const zaber = t * 4.2 % (Math.PI * 2); this.ruce[0].rotation.x = l * zaber + (1 - l) * (1.1 + Math.sin(t * 4) * 0.4); this.ruce[1].rotation.x = l * ((zaber + Math.PI) % (Math.PI * 2)) + (1 - l) * (1.1 - Math.sin(t * 4) * 0.4);
      // Kraul: nad vodou se loket ohne, tělo se kolébá a hlava se vytočí k nádechu
      const nad = (q: number) => Math.max(0, Math.sin(q - 2.6)), z1 = (zaber + Math.PI) % (Math.PI * 2); p0.rotation.x = l * (0.15 + 1.25 * nad(zaber)) + (1 - l) * 0.5; p1.rotation.x = l * (0.15 + 1.25 * nad(z1)) + (1 - l) * 0.5; this.trup.rotation.y = l * Math.sin(zaber) * 0.3; this.ruce[0].rotation.z = -0.12 - 0.25 * (1 - l) - 0.2 * l * nad(zaber); this.ruce[1].rotation.z = 0.12 + 0.25 * (1 - l) + 0.2 * l * nad(z1);
    } else if (naZemi) {
      cil(this.nohy[0], kyv + 0.05 * hyb); cil(this.nohy[1], -kyv + 0.05 * hyb); cil(l0, koleno(f)); cil(l1, koleno(f + Math.PI)); cil(c0, spicka(f)); cil(c1, spicka(f + Math.PI));
      cil(this.ruce[0], -kyv * 0.85); cil(this.ruce[1], kyv * 0.85); cil(p0, 0.16 + hyb * 0.18 + beh * 1.15 - kyv * 0.35); cil(p1, 0.16 + hyb * 0.18 + beh * 1.15 + kyv * 0.35); this.trup.rotation.y = kyv * 0.16;
    } else { cil(this.nohy[0], 0.7); cil(this.nohy[1], -0.35); cil(this.ruce[0], 2.1); cil(this.ruce[1], 2.1); cil(l0, -1.1); cil(l1, -0.5); cil(c0, -0.4); cil(c1, -0.4); cil(p0, 0.5); cil(p1, 0.5); }
    this.trup.rotation.x = -beh * 0.2 * (1 - l);
    this.trup.position.y = 0.82 + Math.sin(performance.now() / 600) * 0.006; this.telo.position.y += Math.abs(Math.cos(f)) * (0.03 + 0.05 * beh) * hyb - 0.025 * hyb; this.zije(dt, 1 - hyb); if (l > 0.05) { this.hlava.rotation.x = 0.55 * l; this.hlava.rotation.y = 0.5 * l * Math.max(0, Math.sin(performance.now() / 1000 * 4.2)); }
    if (veVode) this.stin.visible = false;      // pod hladinou stín na zemi není vidět
    const nad = Math.max(0, kde.y - zeme);
    this.stin.position.set(kde.x, zeme + 0.06, kde.z); this.stin.scale.setScalar(Math.max(0.35, 1 - nad * 0.25));
  }

  // Stojí na místě: mává, drží krabici, nebo jen přešlapuje.
  stoj(dt: number, kde: THREE.Vector3, natoceni: number, mava: boolean, zeme: number) {
    this.obnov(dt, kde, natoceni, 0, true, zeme); this.telo.position.y = kde.y + 0.05; const t = performance.now() / 1000;
    if (this.drzi) { this.ruce[0].rotation.x = this.ruce[1].rotation.x = 0.5; this.predlokti[0].rotation.x = this.predlokti[1].rotation.x = 1.0; } else if (mava) { this.ruce[1].rotation.x = 2.55; this.predlokti[1].rotation.x = 0.35; }
    this.ruce[1].rotation.z = !this.drzi && mava ? 0.35 + Math.sin(t * 9) * 0.35 : 0.12;
  }

  // Sedí na židli. zvedni = pravá ruka jde s hrnkem k puse (0 až 1).
  sedni(dt: number, kde: THREE.Vector3, natoceni: number, zvedni: number) {
    this.obnov(dt, kde, natoceni, 0, true, kde.y); const t = performance.now() / 1000; this.telo.position.y = kde.y - 0.27; this.trup.rotation.x = -0.06 - 0.1 * zvedni; this.nohy[0].rotation.x = 1.46; this.nohy[1].rotation.x = 1.42; this.lytka[0].rotation.x = -1.5; this.lytka[1].rotation.x = -1.42 + Math.sin(t * 1.3) * 0.07; this.chodidla[0].rotation.x = this.chodidla[1].rotation.x = 0;
    this.ruce[0].rotation.x = 0.32; this.predlokti[0].rotation.x = 0.85; this.ruce[1].rotation.x = 0.32 + 0.75 * zvedni; this.predlokti[1].rotation.x = 0.85 + 1.0 * zvedni; this.ruce[1].rotation.z = 0.12 - 0.5 * zvedni; this.stin.visible = false;
  }

  // Ruce s nástrojem se kreslí přes běžnou chůzi, ale pod gestem.
  drzNastroj(dt: number) {
    const [r0, r1] = this.ruce, [p0, p1] = this.predlokti, n = this.naradi; if (!n) return; p1.rotation.x = n === 'megafon' ? 0.5 * this.zvednuto : 0.12;
    if (n === 'florbalka') { this.svih = Math.max(0, this.svih - dt * 3.2); const s = this.svih; r0.rotation.x = 0.7; p0.rotation.x = 0.5; r0.rotation.z = 0.35; r1.rotation.x = 0.55; p1.rotation.x = 0.3; this.hul.rotation.y = this.zvednuto * -1.1 + Math.sin(Math.min(1, s * 1.3) * Math.PI) * 0.9; this.trup.rotation.y = this.hul.rotation.y * 0.45; return; }
    r0.rotation.z = -0.12;
    if (n === 'kosik') { r1.rotation.x *= 0.25; r1.rotation.z = 0.3; } else if (n === 'baterka' || n === 'salek') r1.rotation.x = 1.15; else if (n === 'selfie') { r1.rotation.x = 1.62; r1.rotation.z = -0.1; } else { const k = this.zvednuto; r1.rotation.x = 0.35 + 1.85 * k; r1.rotation.z = 0.12 - 0.6 * k; }
    this.drzak.quaternion.copy(r1.quaternion).multiply(p1.quaternion).invert();
  }

  // Skrčený běžec na startu
  naStart() { const [n0, n1] = this.nohy, [r0, r1] = this.ruce; this.telo.position.y -= 0.2; this.trup.rotation.x = -1.05; n0.rotation.x = 1.25; n1.rotation.x = 0.1; this.lytka[0].rotation.x = -1.2; this.lytka[1].rotation.x = -1.0; r0.rotation.x = r1.rotation.x = 1.15; this.predlokti[0].rotation.x = this.predlokti[1].rotation.x = 0.08; }
  drzHadici() { const [r0, r1] = this.ruce; r0.rotation.x = r1.rotation.x = 0.85; this.predlokti[0].rotation.x = this.predlokti[1].rotation.x = 0.6; r0.rotation.z = 0.32; r1.rotation.z = -0.32; }

  // Gesto se kreslí přes běžný pohyb: zamávání, placák nebo tanec.
  zagestikuluj(dt: number) {
    const g = this.gesto; if (!g) return; g.t += dt; if (g.t < 0) return; if (g.t > TRVA[g.typ]) { this.gesto = null; return; }
    const [n0, n1] = this.nohy, [r0, r1] = this.ruce;
    const [p0, p1] = this.predlokti, [l0, l1] = this.lytka;
    if (g.typ === 'mavani') { r1.rotation.x = 2.55; p1.rotation.x = 0.35; r1.rotation.z = 0.35 + Math.sin(g.t * 9) * 0.35; }
    else if (g.typ === 'placak') { r1.rotation.x = 2.3 * Math.min(1, g.t * 6, (TRVA.placak - g.t) * 5); p1.rotation.x = 0.2; this.trup.rotation.y = 0.25 * Math.min(1, g.t * 6); }
    else {
      const b = g.t * 7.5, s = Math.sin(b); this.trup.rotation.y = Math.sin(b / 2) * 0.5; this.trup.position.y += Math.abs(s) * 0.08; this.telo.rotation.y += Math.sin(b / 4) * 0.7;
      r0.rotation.x = 1.5 + s * 1.2; r1.rotation.x = 1.5 - s * 1.2; n0.rotation.x = Math.max(0, s) * 0.8; n1.rotation.x = Math.max(0, -s) * 0.8; l0.rotation.x = -Math.max(0, s) * 1.1; l1.rotation.x = -Math.max(0, -s) * 1.1; p0.rotation.x = 0.7 - s * 0.6; p1.rotation.x = 0.7 + s * 0.6;
    }
  }

  // Sedí na motorce: nohy na stupačkách, v zatáčce je vidět náklon, ve skoku se zvedne ze sedla.
  naMotorce(motorka: THREE.Object3D, zeme: number, vzduch: number, rejd = 0, naklon = 0) {
    this.sestav(); this.zije(0.016, 0);
    this.telo.quaternion.copy(motorka.quaternion); this.telo.position.set(0, 0.17 + 0.16 * vzduch, 0.22 + 0.08 * vzduch).applyQuaternion(motorka.quaternion).add(motorka.position);
    this.trup.rotation.set(-0.34 - 0.12 * vzduch, 0, 0); this.trup.position.y = 0.82; this.ruce[0].rotation.z = -0.3; this.ruce[1].rotation.z = 0.3; const y = 0.17 + 0.16 * vzduch, z = 0.22 + 0.08 * vzduch, s = Math.sin(this.trup.rotation.x), c = Math.cos(this.trup.rotation.x);
    for (const i of [0, 1]) { this.dosah(this.nohy[i], this.lytka[i], 0.42 - y - 0.84, 0.10 - z, KOLENO, KOTNIK - KOLENO, true); this.chodidla[i].rotation.x = -this.nohy[i].rotation.x - this.lytka[i].rotation.x; this.nohy[i].rotation.z = i ? 0.12 : -0.12; this.dosah(this.ruce[i], this.predlokti[i], 1.17 - y - 0.82 - 0.6 * c, -0.42 - z - 0.6 * s - (i ? 0.36 : -0.36) * Math.sin(rejd), LOKET, 0.27, false, this.trup.rotation.x); this.nohy[i].rotation.z += (i ? 1 : -1) * Math.max(0, (i ? -1 : 1) * naklon) * 0.5; }      // v zatáčce vystrčí vnitřní koleno
    this.trup.rotation.z = naklon * 0.25; this.hlava.rotation.set(0.24, 0, -naklon * 0.7);
    this.stin.position.set(motorka.position.x, zeme + 0.06, motorka.position.z); this.stin.scale.setScalar(1.2);
  }

  // Sedí na kole: tělo drží s kolem, nohy šlapou podle ujeté dráhy.
  naKole(kolo: THREE.Object3D, draha: number, slape: boolean, zeme: number, rejd = 0, naklon = 0) {
    this.telo.quaternion.copy(kolo.quaternion); this.telo.position.set(0, 0.13, 0.2).applyQuaternion(kolo.quaternion).add(kolo.position);
    this.sestav(); this.zije(0.016, 0); void slape; const f = draha * 1.7; this.trup.rotation.set(-0.5, 0, 0); this.trup.position.y = 0.82; const s = Math.sin(-0.5), c = Math.cos(-0.5); this.ruce[0].rotation.z = -0.02; this.ruce[1].rotation.z = 0.02;
    // Chodidla opisují kruh kolem šlapek, ruce drží řídítka.
    for (const i of [0, 1]) { const q = f + i * Math.PI; this.dosah(this.nohy[i], this.lytka[i], 0.36 + 0.17 * Math.cos(q) + 0.1 - 0.13 - 0.84, 0.05 - 0.17 * Math.sin(q) - 0.2, KOLENO, KOTNIK - KOLENO, true); this.chodidla[i].rotation.x = -this.nohy[i].rotation.x - this.lytka[i].rotation.x - 0.12 + 0.2 * Math.sin(q); this.nohy[i].rotation.z = 0; this.dosah(this.ruce[i], this.predlokti[i], 1.03 - 0.13 - 0.82 - 0.6 * c, -0.3 - 0.2 - 0.6 * s - (i ? 0.24 : -0.24) * Math.sin(rejd), LOKET, 0.27, false, -0.5); }
    this.trup.rotation.z = Math.sin(f) * (slape ? 0.025 : 0); this.hlava.rotation.set(0.3, 0, -naklon * 0.7);
    this.stin.position.set(kolo.position.x, zeme + 0.06, kolo.position.z); this.stin.scale.setScalar(1);
  }
}

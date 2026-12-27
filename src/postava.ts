// Panáček složený z jednoduchých tvarů. Chůze, běh i šlapání se počítají, nejsou to hotové animace.
import * as THREE from 'three';
import { TRVA, type Hraje } from './gesta-pohyb';
import { OBLEK, tvarHlavy, tvarNohy, tvarRuky, tvarTrupu, type Vzhled } from './postava-tvary';
import { dil, slep } from './tvary';

export { OBLEK, type Vzhled };

export type Naradi = 'florbalka' | 'baterka' | 'megafon' | 'selfie' | 'kosik' | 'salek';

export class Postava {
  readonly telo = new THREE.Group();
  readonly trup = new THREE.Group(); drzi = false; gesto: Hraje | null = null; private nohy: THREE.Mesh[] = []; private ruce: THREE.Mesh[] = [];
  // Nástroj: drzak je v pravé ruce a drží vodorovně, hul (florbalka) visí na těle a dá se s ní švihnout.
  readonly drzak = new THREE.Group(); readonly hul = new THREE.Group(); naradi: Naradi | null = null; svih = 0; zvednuto = 0;
  readonly stin: THREE.Mesh; private faze = 0; private lezi = 0;

  private hlavni = dil(new THREE.BufferGeometry());

  constructor(o: Vzhled = OBLEK) {
    this.trup.add(this.hlavni);
    for (const s of [-1, 1]) {
      const noha = dil(new THREE.BufferGeometry()), ruka = dil(new THREE.BufferGeometry()); noha.position.set(0.11 * s, 0.84, 0); ruka.position.set(0.28 * s, 0.6, 0); ruka.rotation.z = 0.12 * s;
      this.nohy.push(noha); this.ruce.push(ruka); this.telo.add(noha); this.trup.add(ruka);
    }
    this.oblec(o);
    this.drzak.position.y = -0.52; this.ruce[1].add(this.drzak); this.trup.add(this.hul);
    this.trup.position.y = 0.82; this.telo.add(this.trup);
    this.stin = new THREE.Mesh(new THREE.CircleGeometry(0.42, 16).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.15, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    this.stin.renderOrder = 2;
  }
  // Převlékne postavu: tvary se vymění, pohyb a věci v rukou zůstanou.
  oblec(o: Vzhled) {
    const [n, r] = [tvarNohy(o), tvarRuky(o)]; for (const m of [this.hlavni, ...this.nohy, ...this.ruce]) m.geometry.dispose();
    this.hlavni.geometry = slep(...tvarTrupu(o), ...tvarHlavy(o)); for (const m of this.nohy) m.geometry = n; for (const m of this.ruce) m.geometry = r; this.telo.scale.set(o.sirka * o.vyska, o.vyska, o.sirka * o.vyska);
  }
  pridejDo(scena: THREE.Scene) { scena.add(this.telo, this.stin); }
  odeber() { this.telo.removeFromParent(); this.stin.removeFromParent(); this.telo.traverse((m) => { if (m instanceof THREE.Mesh) m.geometry.dispose(); }); this.stin.geometry.dispose(); (this.stin.material as THREE.Material).dispose(); }
  ukaz(ano: boolean) { this.telo.visible = this.stin.visible = ano; }

  // rychlost v m/s, zeme = výška země pod nohama
  obnov(dt: number, kde: THREE.Vector3, natoceni: number, rychlost: number, naZemi: boolean, zeme: number, plave = false, veVode = false) {
    this.lezi += ((plave && rychlost > 0.35 ? 1 : 0) - this.lezi) * Math.min(1, dt * 5);      // plavání: tělo se položí na hladinu, na místě se jen šlape voda
    this.trup.rotation.y = 0; this.ruce[0].rotation.z = -0.12; this.ruce[1].rotation.z = 0.12;      // zbytky po gestu
    const l = this.lezi, vzad = 0.95 * l;
    this.telo.position.set(kde.x + Math.sin(natoceni) * vzad, kde.y + 0.05 + 0.72 * l, kde.z + Math.cos(natoceni) * vzad); this.telo.rotation.set(-1.3 * l, natoceni, 0, 'YXZ');
    const beh = Math.min(1, rychlost / 7), hyb = Math.min(1, rychlost / 1.6);
    this.faze += dt * (rychlost > 0.1 ? 4.5 + rychlost * 1.25 : 0);
    const cil = (o: THREE.Object3D, x: number) => { o.rotation.x += (x - o.rotation.x) * Math.min(1, dt * 18); };
    const kyv = Math.sin(this.faze) * hyb * (0.45 + beh * 0.5);
    if (plave) {
      const t = performance.now() / 1000, kop = Math.sin(t * 11) * (0.15 + 0.15 * l); this.nohy[0].rotation.x = kop; this.nohy[1].rotation.x = -kop;
      const zaber = t * 4.2 % (Math.PI * 2); this.ruce[0].rotation.x = l * zaber + (1 - l) * (1.1 + Math.sin(t * 4) * 0.4); this.ruce[1].rotation.x = l * ((zaber + Math.PI) % (Math.PI * 2)) + (1 - l) * (1.1 - Math.sin(t * 4) * 0.4);
    } else if (naZemi) {
      cil(this.nohy[0], kyv); cil(this.nohy[1], -kyv);
      cil(this.ruce[0], -kyv * 0.9 + beh * 0.3); cil(this.ruce[1], kyv * 0.9 + beh * 0.3);
    } else { cil(this.nohy[0], 0.7); cil(this.nohy[1], -0.35); cil(this.ruce[0], 2.3); cil(this.ruce[1], 2.3); }
    this.trup.rotation.x = -beh * 0.2 * (1 - l);
    this.trup.position.y = 0.82 + Math.abs(Math.cos(this.faze)) * 0.05 * hyb + Math.sin(performance.now() / 600) * 0.008;
    if (veVode) this.stin.visible = false;      // pod hladinou stín na zemi není vidět
    const nad = Math.max(0, kde.y - zeme);
    this.stin.position.set(kde.x, zeme + 0.06, kde.z); this.stin.scale.setScalar(Math.max(0.35, 1 - nad * 0.25));
  }

  // Stojí na místě: mává, drží krabici, nebo jen přešlapuje.
  stoj(dt: number, kde: THREE.Vector3, natoceni: number, mava: boolean, zeme: number) {
    this.obnov(dt, kde, natoceni, 0, true, zeme); this.telo.position.y = kde.y + 0.05; const t = performance.now() / 1000;
    if (this.drzi) this.ruce[0].rotation.x = this.ruce[1].rotation.x = 1.15; else if (mava) this.ruce[1].rotation.x = 2.7;
    this.ruce[1].rotation.z = !this.drzi && mava ? 0.35 + Math.sin(t * 9) * 0.35 : 0.12;
  }

  // Sedí na židli. zvedni = pravá ruka jde s hrnkem k puse (0 až 1).
  sedni(dt: number, kde: THREE.Vector3, natoceni: number, zvedni: number) {
    this.obnov(dt, kde, natoceni, 0, true, kde.y); const t = performance.now() / 1000; this.telo.position.y = kde.y - 0.27; this.trup.rotation.x = -0.06 - 0.1 * zvedni; this.nohy[0].rotation.x = 1.42; this.nohy[1].rotation.x = 1.36 + Math.sin(t * 1.3) * 0.05;
    this.ruce[0].rotation.x = 0.75; this.ruce[1].rotation.x = 0.75 + 1.35 * zvedni; this.ruce[1].rotation.z = 0.12 - 0.5 * zvedni; this.stin.visible = false;
  }

  // Ruce s nástrojem se kreslí přes běžnou chůzi, ale pod gestem.
  drzNastroj(dt: number) {
    const [r0, r1] = this.ruce, n = this.naradi; if (!n) return;
    if (n === 'florbalka') { this.svih = Math.max(0, this.svih - dt * 3.2); const s = this.svih; r0.rotation.x = 0.95; r0.rotation.z = 0.35; r1.rotation.x = 0.7; this.hul.rotation.y = this.zvednuto * -1.1 + Math.sin(Math.min(1, s * 1.3) * Math.PI) * 0.9; this.trup.rotation.y = this.hul.rotation.y * 0.45; return; }
    r0.rotation.z = -0.12;
    if (n === 'kosik') { r1.rotation.x *= 0.25; r1.rotation.z = 0.3; } else if (n === 'baterka' || n === 'salek') r1.rotation.x = 1.15; else if (n === 'selfie') { r1.rotation.x = 1.62; r1.rotation.z = -0.1; } else { const k = this.zvednuto; r1.rotation.x = 0.35 + 1.85 * k; r1.rotation.z = 0.12 - 0.6 * k; }
    this.drzak.quaternion.copy(r1.quaternion).invert();
  }

  // Skrčený běžec na startu
  naStart() { const [n0, n1] = this.nohy, [r0, r1] = this.ruce; this.telo.position.y -= 0.2; this.trup.rotation.x = -1.05; n0.rotation.x = 0.95; n1.rotation.x = -0.55; r0.rotation.x = r1.rotation.x = 1.15; }
  drzHadici() { const [r0, r1] = this.ruce; r0.rotation.x = r1.rotation.x = 1.2; r0.rotation.z = 0.32; r1.rotation.z = -0.32; }

  // Gesto se kreslí přes běžný pohyb: zamávání, placák nebo tanec.
  zagestikuluj(dt: number) {
    const g = this.gesto; if (!g) return; g.t += dt; if (g.t < 0) return; if (g.t > TRVA[g.typ]) { this.gesto = null; return; }
    const [n0, n1] = this.nohy, [r0, r1] = this.ruce;
    if (g.typ === 'mavani') { r1.rotation.x = 2.7; r1.rotation.z = 0.35 + Math.sin(g.t * 9) * 0.35; }
    else if (g.typ === 'placak') { r1.rotation.x = 2.3 * Math.min(1, g.t * 6, (TRVA.placak - g.t) * 5); this.trup.rotation.y = 0.25 * Math.min(1, g.t * 6); }
    else {
      const b = g.t * 7.5, s = Math.sin(b); this.trup.rotation.y = Math.sin(b / 2) * 0.5; this.trup.position.y += Math.abs(s) * 0.08; this.telo.rotation.y += Math.sin(b / 4) * 0.7;
      r0.rotation.x = 1.5 + s * 1.2; r1.rotation.x = 1.5 - s * 1.2; n0.rotation.x = Math.max(0, s) * 0.7; n1.rotation.x = Math.max(0, -s) * 0.7;
    }
  }

  // Sedí na motorce: nohy na stupačkách, v zatáčce je vidět náklon, ve skoku se zvedne ze sedla.
  naMotorce(motorka: THREE.Object3D, zeme: number, vzduch: number) {
    this.telo.quaternion.copy(motorka.quaternion); this.telo.position.set(0, 0.17 + 0.16 * vzduch, 0.22 + 0.08 * vzduch).applyQuaternion(motorka.quaternion).add(motorka.position);
    this.nohy[0].rotation.x = this.nohy[1].rotation.x = 0.62 - 0.2 * vzduch; this.ruce[0].rotation.x = this.ruce[1].rotation.x = 1.12; this.ruce[0].rotation.z = -0.3; this.ruce[1].rotation.z = 0.3; this.trup.rotation.set(-0.34 - 0.12 * vzduch, 0, 0); this.trup.position.y = 0.82;
    this.stin.position.set(motorka.position.x, zeme + 0.06, motorka.position.z); this.stin.scale.setScalar(1.2);
  }

  // Sedí na kole: tělo drží s kolem, nohy šlapou podle ujeté dráhy.
  naKole(kolo: THREE.Object3D, draha: number, slape: boolean, zeme: number) {
    this.telo.quaternion.copy(kolo.quaternion); this.telo.position.set(0, 0.13, 0.2).applyQuaternion(kolo.quaternion).add(kolo.position);
    const f = draha * 1.7, k = slape ? 1 : 0.35;
    this.nohy[0].rotation.x = 0.72 + Math.sin(f) * 0.42 * k; this.nohy[1].rotation.x = 0.72 - Math.sin(f) * 0.42 * k;
    this.ruce[0].rotation.x = this.ruce[1].rotation.x = 1.25; this.trup.rotation.x = -0.42; this.trup.position.y = 0.82;
    this.stin.position.set(kolo.position.x, zeme + 0.06, kolo.position.z); this.stin.scale.setScalar(1);
  }
}

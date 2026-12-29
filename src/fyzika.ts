// Fyzika (knihovna Rapier): hlídá, aby postava stála na zemi a neprošla domem.
import RAPIER from '@dimforge/rapier3d-compat';
import type { Mapa } from './mapa';

export const POLOMER = 0.35, PUL_VYSKY = 0.55;      // postava je pro fyziku kapsle vysoká 1,8 m
// Kmeny mají vlastní skupinu, aby kamera kolem stromů neposkakovala.
const JEN_KMEN = 0x0002ffff, BEZ_KMENU = 0xffff0001;
// Pohyblivé věci (postava, vozidla, strážník) si navzájem nepřekážejí, vidí jen svět kolem.
const POHYBLIVE = 0x0004ffff, JEN_SVET = 0xffff0003;
const PRES_SPARU = 0.3;      // o kolik metrů se kolo nadzvedne, když ověřuje, jestli v cestě opravdu něco je
export const STRED_NAD_ZEMI = POLOMER + PUL_VYSKY;

export class Fyzika {
  private svet!: RAPIER.World; private ovladac!: RAPIER.KinematicCharacterController;
  private kapsle!: RAPIER.Collider; private nactene = new Map<number, RAPIER.Collider[]>();
  private kmeny = new Map<number, number[]>();    // stromy a lampy v každé dlaždici
  private zmena = false;
  private ovladacVozu!: RAPIER.KinematicCharacterController; private koule = new Map<number, RAPIER.Collider>(); private stojici = new Map<string, RAPIER.Collider>();

  constructor(private mapa: Mapa, private tvary: { body: Float32Array; indexy: Uint32Array }[]) {}

  private pripravKmeny() {
    const { x0, y0, dilek, sloupcu } = this.mapa.h;
    for (const [pole, r] of [[this.mapa.stromy, 0.24], [this.mapa.lampy, 0.12]] as const) for (let i = 0; i < pole.length; i += 4) {
      const x = pole[i] / 10, y = pole[i + 1] / 10, k = Math.floor((y - y0) / dilek) * sloupcu + Math.floor((x - x0) / dilek);
      let s = this.kmeny.get(k); if (!s) this.kmeny.set(k, s = []);
      s.push(x, pole[i + 2] / 10, -y, r);
    }
  }

  async spust() {
    this.pripravKmeny();
    await RAPIER.init();
    this.svet = new RAPIER.World({ x: 0, y: 0, z: 0 });
    this.ovladac = this.svet.createCharacterController(0.03);
    this.ovladac.enableAutostep(0.5, 0.15, false);     // sám vykročí na obrubník a schod
    this.ovladac.enableSnapToGround(0.5);              // z kopce neposkakuje
    this.ovladac.setMaxSlopeClimbAngle(52 * Math.PI / 180);
    this.ovladac.setMinSlopeSlideAngle(60 * Math.PI / 180);
    this.kapsle = this.svet.createCollider(RAPIER.ColliderDesc.capsule(PUL_VYSKY, POLOMER).setCollisionGroups(POHYBLIVE));
    this.ovladacVozu = this.svet.createCharacterController(0.03);
    this.ovladacVozu.enableAutostep(0.35, 0.1, false);
    this.ovladacVozu.setMaxSlopeClimbAngle(50 * Math.PI / 180); this.ovladacVozu.setMinSlopeSlideAngle(65 * Math.PI / 180);
  }

  // Posune jednu nápravu vozidla (svislá kapsle s poloměrem r). drz = přilepit k zemi, aby pomalé vozidlo neposkakovalo.
  posunNapravu(r: number, pul: number, p: { x: number; y: number; z: number }, d: { x: number; y: number; z: number }, drz: boolean) {
    let k = this.koule.get(r); if (!k) this.koule.set(r, k = this.svet.createCollider(RAPIER.ColliderDesc.capsule(pul, r).setCollisionGroups(POHYBLIVE)));
    k.setTranslation({ x: p.x, y: p.y + r + pul + 0.04, z: p.z });
    if (drz) this.ovladacVozu.enableSnapToGround(0.4); else this.ovladacVozu.disableSnapToGround();
    this.ovladacVozu.computeColliderMovement(k, d, undefined, JEN_SVET);
    const m = this.ovladacVozu.computedMovement(), v = { x: m.x, y: m.y, z: m.z, naZemi: this.ovladacVozu.computedGrounded() }, chce = Math.hypot(d.x, d.z);
    // Kolo se někdy „chytne“ o spáru mezi dvěma ploškami vozovky, i když v cestě nic není. Když ho něco zdrželo, zkusí se
    // stejný posun kousek nad zemí a pak zase dolů. Opravdová zeď ho zastaví i tam, spára nebo nízká hrana ne.
    if (chce > 0.01 && d.y <= 0.05 && m.x * d.x + m.z * d.z < chce * chce * 0.9) {
      const krok = (q: { x: number; y: number; z: number }) => { const t = k.translation(); this.ovladacVozu.computeColliderMovement(k, q, undefined, JEN_SVET); const w = this.ovladacVozu.computedMovement(), o = { x: w.x, y: w.y, z: w.z }; k.setTranslation({ x: t.x + o.x, y: t.y + o.y, z: t.z + o.z }); return o; };
      this.ovladacVozu.disableSnapToGround(); const a = krok({ x: 0, y: PRES_SPARU, z: 0 }), b = krok({ x: d.x, y: 0, z: d.z });
      if (b.x * d.x + b.z * d.z > (m.x * d.x + m.z * d.z) + chce * chce * 0.08) { const c = krok({ x: 0, y: Math.min(d.y, 0) - a.y - b.y, z: 0 }); return { x: a.x + b.x + c.x, y: a.y + b.y + c.y, z: a.z + b.z + c.z, naZemi: this.ovladacVozu.computedGrounded() || v.naZemi }; }
    }
    return v;
  }
  // Zaparkované auto je pevná překážka. Bez rozměrů se překážka odstraní. clonaKamere = kamera nesmí dovnitř (autobus).
  zaparkuj(jmeno: string, p?: { x: number; y: number; z: number; uhel: number; sirka: number; vyska: number; delka: number }, clonaKamere = false) {
    const s = this.stojici.get(jmeno); if (s) { this.svet.removeCollider(s, false); this.stojici.delete(jmeno); }
    if (p) this.stojici.set(jmeno, this.svet.createCollider(RAPIER.ColliderDesc.cuboid(p.sirka / 2, p.vyska / 2, p.delka / 2)
      .setTranslation(p.x, p.y + p.vyska / 2, p.z).setRotation({ x: 0, y: Math.sin(p.uhel / 2), z: 0, w: Math.cos(p.uhel / 2) }).setCollisionGroups(clonaKamere ? 0xffffffff : JEN_KMEN)));
    this.svet.step();
  }
  pridejTvar(body: Float32Array, indexy: Uint32Array) { const k = this.svet.createCollider(RAPIER.ColliderDesc.trimesh(body, indexy)); this.zmena = true; return { zapni: (ano: boolean) => { k.setEnabled(ano); this.svet.step(); } }; }

  // Pevné tvary držíme jen kolem hráče. Naráz přidá všechny, jinak po jedné za snímek, aby hra neškubla.
  nactiOkoli(x: number, z: number, naraz = false) {
    const { x0, y0, dilek, sloupcu, radku } = this.mapa.h;
    const s = Math.floor((x - x0) / dilek), r = Math.floor((-z - y0) / dilek), chci: number[] = [];
    // Nejdřív dlaždice pod hráčem, potom sousedi.
    for (const [dr, ds] of [[0, 0], [0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      if (r + dr >= 0 && r + dr < radku && s + ds >= 0 && s + ds < sloupcu) chci.push((r + dr) * sloupcu + s + ds);
    }
    for (const [k, c] of this.nactene) {
      if (chci.includes(k)) continue;
      for (const q of c) this.svet.removeCollider(q, false);
      this.nactene.delete(k); this.zmena = true;
    }
    for (const k of chci) {
      if (this.nactene.has(k)) continue;
      const t = this.tvary[k];
      const tvary = [this.svet.createCollider(RAPIER.ColliderDesc.trimesh(t.body, t.indexy))], m = this.kmeny.get(k) ?? [];
      for (let i = 0; i < m.length; i += 4) tvary.push(this.svet.createCollider(RAPIER.ColliderDesc.capsule(1.5, m[i + 3]).setTranslation(m[i], m[i + 1] + 1.2, m[i + 2]).setCollisionGroups(JEN_KMEN)));
      this.nactene.set(k, tvary);
      this.zmena = true;
      if (!naraz) break;
    }
    if (this.zmena) { this.svet.step(); this.zmena = false; }
  }

  // Zkusí posunout postavu. Vrátí, kam se opravdu dostala a jestli stojí na zemi.
  posun(p: { x: number; y: number; z: number }, d: { x: number; y: number; z: number }) {
    this.kapsle.setTranslation({ x: p.x, y: p.y + STRED_NAD_ZEMI, z: p.z });
    this.ovladac.computeColliderMovement(this.kapsle, d, undefined, JEN_SVET);
    const m = this.ovladac.computedMovement();
    return { x: p.x + m.x, y: p.y + m.y, z: p.z + m.z, naZemi: this.ovladac.computedGrounded(), dy: m.y };
  }

  // Jak daleko je volno daným směrem (pro kameru).
  volno(o: { x: number; y: number; z: number }, smer: { x: number; y: number; z: number }, max: number) {
    const z = this.svet.castRay(new RAPIER.Ray(o, smer), max, true, undefined, BEZ_KMENU, this.kapsle);
    return z ? z.timeOfImpact : max;
  }

  // První pevná věc v cestě i s tím, kam se její stěna dívá (pro odraz míčku).
  paprsek(o: { x: number; y: number; z: number }, smer: { x: number; y: number; z: number }, max: number) {
    const z = this.svet.castRayAndGetNormal(new RAPIER.Ray(o, smer), max, true, undefined, JEN_SVET, this.kapsle);
    return z ? { d: z.timeOfImpact, n: z.normal } : null;
  }

  // Je na tomhle místě dost prostoru pro postavu?
  jeVolno(x: number, y: number, z: number) {
    const k = this.svet.intersectionWithShape({ x, y: y + STRED_NAD_ZEMI + 0.25, z }, { x: 0, y: 0, z: 0, w: 1 },
      new RAPIER.Capsule(PUL_VYSKY - 0.1, POLOMER), undefined, JEN_SVET, this.kapsle);
    return k === null;
  }
}

// Doplňky na průčelích náměstí: vývěsní štíty, sgrafita na č. p. 215 a hodiny na radnici a na kostele, které ukazují herní čas.
import * as THREE from 'three';
import sgrafitoUrl from '../data/sgrafito.webp';
import type { Mapa, Misto, Napis } from './mapa';
import { ocaruj } from './svetlo';

// Natočení a místo na zdi. Zeď se dívá směrem u, rovná deska se ve výchozí poloze dívá k +z.
const naZed = (m: Misto, posun = 0) => new THREE.Matrix4().makeRotationY(m.u + Math.PI / 2).setPosition(m.x + Math.cos(m.u) * posun, m.z, -(m.y + Math.sin(m.u) * posun));

function stity(mapa: Mapa) {
  const S = 2048, RADEK = 72, platno = document.createElement('canvas'), c = platno.getContext('2d')!, body: number[] = [], uv: number[] = [];
  const pismo = () => { c.font = `800 ${RADEK * 0.62}px "Arial Narrow", system-ui, sans-serif`; c.textBaseline = 'middle'; }, klic = (n: Napis) => `${n.t}|${n.b}|${n.p}`;
  // Nejdřív se každému nápisu najde místo (první řádek, kam se vejde), teprve pak se ví, jak velký obrázek je potřeba. Stejný nápis se kreslí jen jednou.
  const radky: number[] = [], hotove = new Map<string, { x: number; y: number; w: number; n: Napis }>(); pismo();
  for (const n of mapa.h.napisy) if (!hotove.has(klic(n))) {
    const w = Math.ceil(c.measureText(n.t).width) + 34; let r = radky.findIndex((plno) => plno + w <= S); if (r < 0) r = radky.push(4) - 1;
    hotove.set(klic(n), { x: radky[r], y: 4 + r * (RADEK + 6), w, n }); radky[r] += w + 6;
  }
  const V = 4 + radky.length * (RADEK + 6); platno.width = S; platno.height = V; pismo();
  for (const { x, y, w, n } of hotove.values()) { c.fillStyle = n.p ?? n.b; if (n.p) c.fillRect(x, y, w, RADEK); c.fillStyle = n.b; c.fillText(n.t, x + 17, y + RADEK * 0.54); }
  for (const n of mapa.h.napisy) {
    const { x: X, y: Y, w } = hotove.get(klic(n))!, s = n.v * w / RADEK / 2, v = n.v / 2, m = naZed(n), q = [[-s, -v, X, Y + RADEK], [s, -v, X + w, Y + RADEK], [s, v, X + w, Y], [-s, v, X, Y]];
    for (const i of [0, 1, 2, 0, 2, 3]) { const b = new THREE.Vector3(q[i][0], q[i][1], 0).applyMatrix4(m); body.push(b.x, b.y, b.z); uv.push(q[i][2] / S, 1 - q[i][3] / V); }
  }
  if (location.search.includes('ladeni')) console.info(`nápisy: ${hotove.size}, obrázek ${S} × ${V}`);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(body, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
  const t = new THREE.CanvasTexture(platno); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const latka = new THREE.MeshLambertMaterial({ map: t, transparent: true, alphaTest: 0.04, depthWrite: false }); ocaruj(latka, 'bezne'); return new THREE.Mesh(g, latka);
}

function sgrafito(mapa: Mapa) {
  const s = mapa.h.sgrafito, t = new THREE.TextureLoader().load(sgrafitoUrl); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const latka = new THREE.MeshLambertMaterial({ map: t }); ocaruj(latka, 'bezne');
  const o = new THREE.Mesh(new THREE.PlaneGeometry(s.s, s.v), latka); o.applyMatrix4(naZed(s)); o.receiveShadow = true; return o;
}

export class Pruceli {
  readonly skupina = new THREE.Group(); private rucicky: THREE.InstancedMesh; private zdi: THREE.Matrix4[]; private mista: Misto[]; private minule = -1; private pom = new THREE.Matrix4();
  constructor(mapa: Mapa) {
    this.mista = mapa.h.hodiny; this.zdi = mapa.h.hodiny.map((m) => naZed(m, 0.02));
    this.rucicky = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 0.03).translate(0, 0.42, 0), new THREE.MeshBasicMaterial({ color: '#e8c262' }), this.zdi.length * 2); this.rucicky.frustumCulled = false;
    this.skupina.add(stity(mapa), sgrafito(mapa), this.rucicky);
  }
  obnov(hodina: number, oko: THREE.Vector3) {
    this.rucicky.visible = this.mista.some((m) => Math.hypot(oko.x - m.x, oko.z + m.y) < 300); if (!this.rucicky.visible || Math.abs(hodina - this.minule) < 0.004) return;
    this.minule = hodina;
    this.zdi.forEach((z, i) => [[hodina / 12, 0.1, 0.46], [hodina % 1, 0.07, 0.72]].forEach(([k, s, v], j) =>
      this.rucicky.setMatrixAt(i * 2 + j, this.pom.makeRotationZ(-k * 2 * Math.PI).multiply(new THREE.Matrix4().makeScale(s, v, 1)).premultiply(z))));
    this.rucicky.instanceMatrix.needsUpdate = true;
  }
}

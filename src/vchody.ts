// Vchody do budov: tenký bílý obrys, který přesně kopíruje dveře na domě. Tvary dveří píše nastroje/priprav-mapu.mjs do data/vchody.json.
import * as THREE from 'three';
import data from '../data/vchody.json';

interface Dvere { prah: number[]; u: number; w: number; v: number; oblouk?: number; obrys?: number[][] }
const LINKA = 0.055, ZARE = 0.2, DOHLED = 70, BILA = [1, 0.99, 0.95];      // šířka čáry a měkké záře kolem ní, odkud je obrys vidět

// Obrys jedněch dveří zleva od prahu nahoru a zase dolů. Oblouk je stejný, jaký kreslí nastroje/mapa/pruceli.mjs.
export function obrysDveri(d: Dvere): number[][] {
  if (d.obrys) return d.obrys; const r = d.w / 2; if (!d.oblouk) return [[-r, 0], [-r, d.v], [r, d.v], [r, 0]];
  const V = d.v - r * 0.75; return [[-r, 0], ...Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (1 - i / 8); return [r * Math.cos(a), V + r * 0.75 * Math.sin(a)]; }), [r, 0]];
}

export class Vchody {
  readonly skupina = new THREE.Group(); readonly tvary = data.vchody as unknown as Record<string, Dvere>; private latka: THREE.ShaderMaterial;
  constructor(dvere: { id: string }[]) {
    this.skupina.userData.bezOdrazu = true;      // v zrcadle hotelu by mátly
    const p: number[] = [], sila: number[] = [], stred: number[] = [];
    for (const { id } of dvere) {
      const d = this.tvary[id]; if (!d) continue; const [x, y, z] = d.prah, c = Math.cos(d.u), s = Math.sin(d.u), t = obrysDveri(d);
      // Kolmo ven z obrysu v každém rohu, aby čára držela stejnou šířku i v zatáčce
      const ven = t.map((b, i) => { const a = t[Math.max(0, i - 1)], e = t[Math.min(t.length - 1, i + 1)], n = (q: number[], w: number[]) => { const D = Math.hypot(w[0] - q[0], w[1] - q[1]) || 1; return [-(w[1] - q[1]) / D, (w[0] - q[0]) / D]; }, k = i ? n(a, b) : n(b, e), m = i < t.length - 1 ? n(b, e) : k, o = [k[0] + m[0], k[1] + m[1]], q = 2 / Math.max(0.6, o[0] ** 2 + o[1] ** 2); return [o[0] * q, o[1] * q]; });
      const bod = (i: number, o: number) => { const a = -(t[i][0] + ven[i][0] * o), b = t[i][1] + ven[i][1] * o; return [x + a * c, y + b, z - a * s]; };
      // Pruhy zevnitř ven: ostrá čára a dvakrát měkká záře
      for (const [o0, o1, s0, s1] of [[0, LINKA, 1, 1], [LINKA, LINKA + ZARE, 0.34, 0], [-0.1, 0, 0, 0.34]]) for (let i = 0; i + 1 < t.length; i++) {
        const [a, b, e, f] = [bod(i, o0), bod(i + 1, o0), bod(i + 1, o1), bod(i, o1)]; p.push(...a, ...b, ...e, ...a, ...e, ...f); sila.push(s0, s0, s1, s0, s1, s1); for (let k = 0; k < 6; k++) stred.push(x, y + 1, z);
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('sila', new THREE.Float32BufferAttribute(sila, 1)); g.setAttribute('stred', new THREE.Float32BufferAttribute(stred, 3));
    this.latka = new THREE.ShaderMaterial({
      uniforms: { kryti: { value: 1 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
      vertexShader: `attribute float sila; attribute vec3 stred; varying float vS; void main() { float d = distance(cameraPosition, stred); vS = sila * smoothstep(${DOHLED.toFixed(1)}, ${(DOHLED * 0.55).toFixed(1)}, d); gl_Position = vS <= 0.0 && d > ${DOHLED.toFixed(1)} ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform float kryti; varying float vS; void main() { gl_FragColor = vec4(${BILA.join(', ').replace(/\b1\b/, '1.0')}, vS * kryti); #include <colorspace_fragment>\n }`.replace('#include', '\n#include'),
    });
    const sit = new THREE.Mesh(g, this.latka); sit.frustumCulled = false; sit.renderOrder = 4; this.skupina.add(sit);
  }
  // smi = false (běží mise): obrys skoro zmizí, dovnitř se teď nejde
  obnov(je: boolean, smi: boolean) { this.skupina.visible = je; this.latka.uniforms.kryti.value = smi ? 0.86 + 0.08 * Math.sin(performance.now() / 900) : 0.16; }
}

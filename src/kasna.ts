// Kašna z roku 1646 podle fotek: kamenná nádrž, sloup s jehlancem a zlatým praporkem, voda. Je to samostatný předmět, protože se v misi vydá na procházku (kasna-ziva.ts).
import * as THREE from 'three';
import type { Fyzika } from './fyzika';
import type { Mapa } from './mapa';
import { spolecne } from './svetlo';
import { vecZBlenderu } from './stroje';
import { pevny, kvadr, slep } from './tvary';

const KAMEN = '#bdb4a1', HLADINA = 0.98, A = 1.92, B = 1.83, V = 1.25;
export const KASNA = { x: 0, z: 0.6, uhel: 0.157 };

export class Kasna {
  readonly skupina = new THREE.Group(); readonly dlazba = new THREE.Group(); private hladina: THREE.Mesh<THREE.PlaneGeometry>; private proudy: THREE.Mesh; private tvar: { zapni: (ano: boolean) => void };
  constructor(mapa: Mapa, fyzika: Fyzika) {
    // Neviditelný jednoduchý tvar pro narážení, to pěkné je z Blenderu (nastroje/blender/kasna.py)
    const zed = (s: number, h: number, x: number, z: number) => kvadr(s, V, h, x, V / 2, z, KAMEN);
    const pevne = slep(kvadr(2 * A + 0.8, 0.46, 2 * B + 0.8, 0, -0.1, 0, KAMEN), zed(2 * A, 0.3, 0, B - 0.15), zed(2 * A, 0.3, 0, -B + 0.15), zed(0.3, 2 * B - 0.6, A - 0.15, 0), zed(0.3, 2 * B - 0.6, -A + 0.15, 0),
      kvadr(2 * A - 0.4, 0.2, 2 * B - 0.4, 0, 0.72, 0, KAMEN), kvadr(0.62, 1.95, 0.62, 0, 0.98, 0, KAMEN));
    this.skupina.add(pevny(vecZBlenderu('kasna')));
    this.skupina.position.set(KASNA.x, mapa.vyska(KASNA.x, KASNA.z), KASNA.z); this.skupina.rotation.y = KASNA.uhel; this.skupina.updateMatrixWorld(true);

    // Kostky kolem kašny zůstanou na místě, když se kašna vydá na procházku
    const dlazba = pevny(vecZBlenderu('kasnaDlazba')); dlazba.castShadow = false; dlazba.position.copy(this.skupina.position); dlazba.rotation.copy(this.skupina.rotation); dlazba.updateMatrixWorld(true); this.dlazba.add(dlazba);
    const q = dlazba.geometry.getAttribute('position'), bod = new THREE.Vector3(); for (let i = 0; i < q.count; i++) { bod.fromBufferAttribute(q, i).applyMatrix4(dlazba.matrixWorld); q.setY(i, q.getY(i) + mapa.vyska(bod.x, bod.z) - dlazba.position.y + 0.045); }
    // Hladina: hloubka uprostřed tmavší, odraz oblohy, kruhy a pěna tam, kam dopadá voda
    const vlna = new THREE.MeshPhongMaterial({ color: '#4f9aa8', shininess: 120, specular: '#b5d3dc' }); vlna.onBeforeCompile = (h) => {
      h.uniforms.uCas = spolecne.uCas; h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vMisto;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMisto = position.xz;');
      h.fragmentShader = h.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vMisto; uniform float uCas;').replace('#include <normal_fragment_maps>', `
        vec2 m = abs(vMisto); float d = min(length(m - vec2(1.12, 0.0)), length(m - vec2(0.0, 1.12))); vec2 sm = normalize(m.x > m.y ? m - vec2(1.12, 0.0) : m - vec2(0.0, 1.12)) * sign(vMisto);
        float kruh = sin(d * 26.0 - uCas * 8.0) * exp(-d * 2.2), a = sin(vMisto.x * 9.0 + uCas * 1.3 + sin(vMisto.y * 7.0 - uCas)), b = sin(vMisto.y * 11.0 - uCas * 1.1 + sin(vMisto.x * 6.0 + uCas * 0.7));
        normal = normalize(normal + (viewMatrix * vec4(sm.x * kruh * 0.35 + a * 0.05, 0.0, sm.y * kruh * 0.35 + b * 0.05, 0.0)).xyz);
        vec3 vz = normalize(vViewPosition); float odraz = pow(1.0 - max(0.0, dot(vz, normal)), 2.5); float okraj = smoothstep(1.35, 1.66, max(m.x, m.y * 1.05));
        diffuseColor.rgb = mix(diffuseColor.rgb * (0.72 + 0.4 * okraj + 0.10 * a * b), vec3(0.72, 0.86, 0.95), odraz * 0.75);
        float pena = smoothstep(0.24, 0.05, d + 0.05 * sin(uCas * 9.0 + atan(sm.y, sm.x) * 5.0)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 0.98, 1.0), clamp(pena * 0.85 + max(0.0, kruh) * 0.22, 0.0, 1.0));`);
    };
    this.hladina = new THREE.Mesh(new THREE.PlaneGeometry(2 * A - 0.5, 2 * B - 0.5, 9, 9).rotateX(-Math.PI / 2), vlna);
    this.hladina.position.y = HLADINA; this.skupina.add(this.hladina);
    // Čtyři tenké proudy vody ze sloupu
    const proud = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 6 }, (_, i) => { const t = i / 5; return new THREE.Vector3(0, 1.6 - 0.66 * t * t, 0.5 + 0.62 * t); })), 7, 0.022, 4);
    const vse = new THREE.InstancedMesh(proud, new THREE.MeshPhongMaterial({ color: '#d8eef5', emissive: '#5d7f8c', transparent: true, opacity: 0.75 }), 4);
    for (let i = 0; i < 4; i++) vse.setMatrixAt(i, new THREE.Matrix4().makeRotationY(i * Math.PI / 2));
    this.proudy = vse; this.skupina.add(vse);

    const g = pevne.clone().applyMatrix4(this.skupina.matrixWorld), p = g.getAttribute('position');
    this.tvar = fyzika.pridejTvar(new Float32Array(p.array), Uint32Array.from({ length: p.count }, (_, i) => i));
  }
  // Když se kašna vydá na procházku (mise „kasna“), nesmí na náměstí zůstat neviditelná zeď.
  pevna(ano: boolean) { this.tvar.zapni(ano); }
  obnov(oko: THREE.Vector3) {
    const blizko = oko.distanceToSquared(this.skupina.position) < 60 ** 2; this.proudy.visible = blizko; if (!blizko) return;
    const p = this.hladina.geometry.getAttribute('position'), t = spolecne.uCas.value;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.min(Math.hypot(Math.abs(x) - 1.12, z), Math.hypot(x, Math.abs(z) - 1.12)); p.setY(i, 0.02 * Math.sin(d * 9 - t * 7) * Math.exp(-d) + 0.008 * Math.sin(x * 4 + t * 1.7) * Math.cos(z * 5 - t)); }
    p.needsUpdate = true; this.proudy.scale.setScalar(1 + 0.02 * Math.sin(t * 11));
  }
}

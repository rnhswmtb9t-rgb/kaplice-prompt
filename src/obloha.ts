// Den a noc: slunce, měsíc, obloha s hvězdami, mraky a barvy celého světa. Jeden den trvá 20 minut.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import mrakyUrl from '../data/vzhled/mraky.webp?url';
import { spolecne } from './svetlo';

const HODIN_ZA_VTERINU = 24 / (20 * 60);

// hodina, barva nahoře, barva u obzoru, světlo slunce, síla slunce, světlo z oblohy, odraz od země, síla oblohy, noc
type Radek = [number, string, string, string, number, string, string, number, number];
const DEN: Radek[] = [
  [0, '#0c1738', '#22335c', '#93aeea', 0.75, '#7489c4', '#3b4568', 0.95, 1],
  [4.6, '#0f1c42', '#2c3c66', '#93aeea', 0.6, '#7489c4', '#3b4568', 0.95, 1],
  [5.6, '#4b6aa3', '#e8a98c', '#ff9e66', 0, '#b7bfe0', '#8d8292', 1.4, 0.75],
  [6.8, '#6aa0d0', '#f7d3a8', '#ffc48a', 1.7, '#e6ecf5', '#c9b79a', 1.8, 0],
  [9, '#4f9fdb', '#c3e2f2', '#ffefd0', 2.1, '#eef5ff', '#d8cdb2', 2.2, 0],
  [16.5, '#4f9fdb', '#d2e7ee', '#ffedca', 2.1, '#eef5ff', '#d8cdb2', 2.2, 0],
  [18.6, '#5d8fc4', '#f8c48c', '#ffb066', 2.0, '#f1e3dc', '#cfae8c', 1.7, 0],
  [20, '#3b4d8a', '#ec8a68', '#ff8a52', 0, '#a9a3cf', '#80708a', 1.35, 0.7],
  [21, '#17265a', '#4a4d80', '#93aeea', 0.45, '#8391c8', '#474e74', 1.05, 1],
  [24, '#0c1738', '#22335c', '#93aeea', 0.75, '#7489c4', '#3b4568', 0.95, 1],
];
const plynule = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Nadýchané mraky z Blenderu: obrázky na obloze, které slunce barví podle denní doby.
function noveMraky(barva: THREE.IUniform, nahore: THREE.IUniform, obzor: THREE.IUniform) {
  const N = 17, g = new THREE.InstancedBufferGeometry(), k = new THREE.PlaneGeometry(2, 1); g.index = k.index; g.setAttribute('position', k.getAttribute('position')); g.setAttribute('uv', k.getAttribute('uv')); let z = 11; const nah = () => (z = (z * 16807) % 2147483647) / 2147483647, m = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) { const vys = 0.10 + 0.42 * nah() ** 1.5; m.set([(i + nah() * 0.7) / N * 6.283, vys, 0.16 + vys * 0.42 + nah() * 0.09, Math.floor(nah() * 4) + (nah() > 0.5 ? 10 : 0)], i * 4); }
  g.setAttribute('kde', new THREE.InstancedBufferAttribute(m, 4)); g.instanceCount = N; const mapa = { value: null as THREE.Texture | null };
  const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false, uniforms: { mapa, barva, nahore, obzor, cas: spolecne.uCas, noc: spolecne.uNoc, sila: { value: 0 } },
    vertexShader: /* glsl */`attribute vec4 kde; uniform float cas; varying vec2 u; varying float vys;
      void main() { float a = kde.x + cas * 0.0011, c = cos(kde.y), druh = mod(kde.w, 10.0); vec3 d = vec3(sin(a) * c, sin(kde.y), cos(a) * c), p = normalize(vec3(d.z, 0.0, -d.x)), n = cross(d, p); vys = kde.y;
        u = (vec2(kde.w > 9.0 ? 1.0 - uv.x : uv.x, uv.y) + vec2(mod(druh, 2.0), 1.0 - floor(druh * 0.5))) * 0.5;
        gl_Position = projectionMatrix * modelViewMatrix * vec4((d + (p * position.x + n * position.y) * kde.z) * 900.0, 1.0); gl_Position.z = gl_Position.w * 0.99999; }`,
    fragmentShader: /* glsl */`uniform sampler2D mapa; uniform vec3 barva, nahore, obzor; uniform float noc, sila; varying vec2 u; varying float vys;
      void main() { vec4 t = texture2D(mapa, u); vec3 stin = mix(nahore, obzor, 0.6) * mix(0.82, 0.55, noc), c = mix(stin, mix(mix(vec3(dot(barva, vec3(0.34))), barva, 0.45) * 1.04, obzor, noc * 0.75), smoothstep(0.35, 0.92, t.r)); c = mix(obzor, c, smoothstep(0.02, 0.24, vys));
        gl_FragColor = vec4(c, t.a * sila * mix(0.96, 0.5, noc) * smoothstep(0.0, 0.16, vys)); 
        #include <colorspace_fragment>
      }` }));
  o.renderOrder = -0.5; o.frustumCulled = false; o.visible = false; return { o, nacti: async () => { const t = await new THREE.TextureLoader().loadAsync(mrakyUrl); t.anisotropy = 2; mapa.value = t; } };
}

export class Obloha {
  sila = 0; private noveMraky!: ReturnType<typeof noveMraky>;      // sila = jak moc platí nový vzhled tam, kde stojí hráč
  nactiMraky() { return this.noveMraky.nacti(); }
  hodina = 8.2; stoji: number | null = null; dosahStinu = 70;
  readonly slunce = new THREE.DirectionalLight(); private kopule = new THREE.HemisphereLight(); readonly mlha = new THREE.Fog('#fff', 380, 1500);
  private nebe: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; private mraky: THREE.InstancedMesh; private b = new THREE.Color(); private smer = new THREE.Vector3();

  constructor(scena: THREE.Scene) {
    scena.fog = this.mlha; scena.add(this.kopule, this.slunce, this.slunce.target);
    const s = this.slunce.shadow; s.bias = -0.0013; s.camera.near = 10; s.camera.far = 420;
    this.nebe = new THREE.Mesh(new THREE.SphereGeometry(1000, 24, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { nahore: { value: new THREE.Color() }, obzor: { value: new THREE.Color() }, slunce: { value: new THREE.Vector3() }, barva: { value: new THREE.Color() }, noc: spolecne.uNoc },
      vertexShader: 'varying vec3 s; void main() { s = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w * 0.999999; }',      // úplně vzadu
      fragmentShader: /* glsl */`
        varying vec3 s; uniform vec3 nahore, obzor, slunce, barva; uniform float noc;
        float nah(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
        void main() {
          vec3 d = normalize(s); float v = max(d.y, 0.0), k = max(dot(d, slunce), 0.0);
          vec3 c = mix(obzor, nahore, pow(v, 0.55));
          c += barva * (pow(k, 6.0) * 0.16 * (1.0 - noc) + pow(k, 90.0) * 0.3);
          c = mix(c, mix(vec3(1.0, 0.96, 0.84), vec3(0.92, 0.95, 1.0), noc), smoothstep(0.9990, 0.9993, k));
          vec3 m = floor(d * 170.0); float h = nah(m);
          c += noc * step(0.9965, h) * smoothstep(0.55, 0.1, length(fract(d * 170.0) - 0.5)) * smoothstep(0.02, 0.25, d.y) * (0.5 + 0.5 * fract(h * 977.0));
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    }));
    this.nebe.renderOrder = 2;      // až nakonec: počítá se jen tam, kde nic nestojí
    this.nebe.frustumCulled = false; scena.add(this.nebe);
    const un = this.nebe.material.uniforms; this.noveMraky = noveMraky(un.barva, un.nahore, un.obzor); scena.add(this.noveMraky.o);

    const chomac = (r: number, x: number, y: number, z: number) => new THREE.IcosahedronGeometry(r, 1).scale(1, 0.5, 0.8).translate(x, y, z);
    const g = mergeGeometries([chomac(1, 0, 0, 0), chomac(0.7, 1.05, -0.08, 0.15), chomac(0.62, -1, -0.1, -0.1), chomac(0.55, 0.3, 0.25, -0.35)]);
    this.mraky = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ color: '#fff', emissive: '#8c98a8', flatShading: true, fog: false }), 34);
    const o = new THREE.Object3D(); let z = 5; const nah = () => (z = (z * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 34; i++) {
      o.position.set(nah() * 3400 - 1500, 270 + nah() * 90, nah() * 2800 - 1400); o.scale.setScalar(45 + nah() * 75); o.rotation.y = nah() * 0.8 - 0.4; o.updateMatrix(); this.mraky.setMatrixAt(i, o.matrix);
    }
    this.mraky.frustumCulled = false; scena.add(this.mraky);
  }

  obnov(dt: number, oko: THREE.Vector3, kolem: THREE.Vector3) {
    if (this.stoji === null) this.hodina = (this.hodina + dt * HODIN_ZA_VTERINU) % 24;
    else {                                                  // pevná denní doba: plynule k ní dojedeme
      const r = ((this.stoji - this.hodina + 36) % 24) - 12; this.hodina = (this.hodina + r * Math.min(1, dt * 1.5) + 24) % 24;
    }
    const t = this.hodina; let i = 0; while (DEN[i + 1][0] < t) i++;
    const a = DEN[i], c = DEN[i + 1], k = (t - a[0]) / (c[0] - a[0]);
    const barva = (n: 1 | 2 | 3 | 5 | 6, kam: THREE.Color) => kam.set(a[n]).lerp(this.b.set(c[n]), k), cislo = (n: 4 | 7 | 8) => a[n] + (c[n] - a[n]) * k;
    const u = this.nebe.material.uniforms;
    barva(1, u.nahore.value); barva(2, u.obzor.value); this.mlha.color.copy(u.obzor.value); barva(3, this.slunce.color); u.barva.value.copy(this.slunce.color);
    this.slunce.intensity = cislo(4); barva(5, this.kopule.color); barva(6, this.kopule.groundColor); this.kopule.intensity = cislo(7);
    spolecne.uNoc.value = cislo(8); spolecne.uObloha.value.copy(u.nahore.value).lerp(u.obzor.value, 0.45);
    // Nový vzhled: slunce je silnější a teplejší, stíny hlubší a do modra.
    const n = this.sila * (1 - spolecne.uNoc.value * 0.8); this.slunce.intensity *= 1 + 0.62 * n; this.kopule.intensity *= 1 - 0.36 * n; this.slunce.color.lerp(this.b.set('#ffdfae'), 0.2 * n * (1 - spolecne.uNoc.value)); this.kopule.color.lerp(this.b.set('#cfe2ff'), 0.6 * n); this.kopule.groundColor.lerp(this.b.set('#cdb48f'), 0.5 * n);
    // Večer se svítí hodně, po půlnoci už jen někde.
    spolecne.uOkna.value = t > 12 ? 0.62 - 0.45 * plynule(21.5, 24, t) : 0.17 + 0.25 * plynule(4.6, 5.8, t);

    // Slunce vychází na východě a přes jih putuje na západ. V noci svítí měsíc.
    const den = t > 5.6 && t < 20, uh = (t - 5.6) / 14.4 * Math.PI;
    if (den) this.smer.set(Math.cos(uh), Math.max(0.16, Math.sin(uh) * 1.1), 0.55); else this.smer.set(-0.45, 0.8, 0.5);
    this.smer.normalize(); u.slunce.value.copy(this.smer);
    (this.mraky.material as THREE.MeshLambertMaterial).emissiveIntensity = 0.75 * (1 - spolecne.uNoc.value * 0.93);
    const nove = spolecne.uNovyVsude.value, nm = this.noveMraky.o; nm.visible = nove > 0.02; nm.material.uniforms.sila.value = nove; nm.position.copy(oko); this.mraky.visible = nove < 0.98;
    this.nebe.position.copy(oko); this.mraky.position.x = Math.sin(spolecne.uCas.value * 0.004) * 220;

    // Stíny počítáme jen kolem hráče. Zaokrouhlení brání tomu, aby se jejich okraje chvěly.
    const s = this.slunce.shadow, krok = Math.max(20, this.dosahStinu) * 2 / s.mapSize.x * 8;
    const x = Math.round(kolem.x / krok) * krok, y = Math.round(kolem.y / krok) * krok, z = Math.round(kolem.z / krok) * krok;
    this.slunce.target.position.set(x, y, z); this.slunce.position.set(x, y, z).addScaledVector(this.smer, 200);
  }

  nastavStiny(velikost: number, dosah: number) {
    this.slunce.castShadow = velikost > 0; this.dosahStinu = dosah;
    const s = this.slunce.shadow; if (velikost) s.mapSize.set(velikost, velikost);
    s.map?.dispose(); s.map = null;
    Object.assign(s.camera, { left: -dosah, right: dosah, top: dosah, bottom: -dosah }); s.camera.updateProjectionMatrix();
  }
}

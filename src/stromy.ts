// Nové stromy, tráva a kytky z Blenderu: listy jsou obrázky na malých kartách, vítr s nimi hýbe a slunce jimi prosvítá.
import * as THREE from 'three';
import listiUrl from '../data/vzhled/listi.webp?url';
import travaUrl from '../data/vzhled/trava-mesto.webp?url';
import { ocaruj, spolecne } from './svetlo';

export const uTravaDo = { value: 40 };      // jak daleko od kamery ještě roste tráva
export const uListi = { value: null as THREE.Texture | null };
export async function nactiListi(anizotropie: number) {
  const t = await new THREE.TextureLoader().loadAsync(listiUrl); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = anizotropie; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.premultiplyAlpha = false; t.needsUpdate = true; uListi.value = t;
}

// tvar = strom z karet, dalka = fotka stromu, která se točí za kamerou, tráva = trs u země
export const LISTI_V = `attribute vec4 misto; attribute float uhel; uniform float uCasV, uDruhL, uTravaDo; varying vec2 vList; varying vec4 vDil; varying float vKus;\n#ifdef KERE\nattribute vec4 odstin; varying vec3 vOdstin;\n#endif\n`;
const VITR = /* glsl */`
#ifdef KERE                                                  // keře a kytky slepené na svých místech: stačí je rozechvět
  vKus = odstin.a; vOdstin = odstin.rgb; vList = uv; vDil = color; vec3 transformed = position, listN = normal;
  transformed.xz += vec2(0.8, 0.6) * color.b * 0.035 * (sin(uCasV * 1.3 + position.x * 0.21 + position.z * 0.13) + 0.5 * sin(uCasV * 2.7 + position.x * 0.4));
  transformed += color.r * color.b * 0.012 * vec3(sin(uCasV * 3.1 + position.x * 7.0 + position.y * 9.0), sin(uCasV * 3.7 + position.z * 8.0), cos(uCasV * 2.9 + position.y * 9.0));
#else
  float us = sin(uhel), uc = cos(uhel); vKus = fract(misto.x * 0.731 + misto.z * 0.317); vList = uv; vDil = color; vec3 transformed, listN = normal;
  float vlna = sin(uCasV * 1.3 + misto.x * 0.21 + misto.z * 0.13) + 0.5 * sin(uCasV * 2.7 + misto.x * 0.4);      // poryv jde přes náměstí
  if (uDruhL > 0.5 && uDruhL < 1.5) {                        // daleký strom: obrázek otočený ke kameře
    vec2 k = normalize(cameraPosition.xz - misto.xz); vec3 vpravo = vec3(k.y, 0.0, -k.x); float zr = vKus > 0.5 ? 1.0 : -1.0;
    transformed = (vpravo * position.x * zr + vec3(0.0, position.y, 0.0)) * misto.w; listN = vpravo * position.x * zr * 1.5 + vec3(0.0, 0.25 + 0.5 * position.y, 0.0) + vec3(k.x, 0.0, k.y) * 0.7;
  } else {
    vec3 q = position * misto.w * (uDruhL > 1.5 ? vec3(smoothstep(uTravaDo, uTravaDo * 0.7, distance(cameraPosition.xz, misto.xz))) : vec3(0.92 + 0.2 * vKus, 1.0, 0.92 + 0.2 * vKus)); transformed = vec3(q.x * uc + q.z * us, q.y, q.z * uc - q.x * us); listN = vec3(normal.x * uc + normal.z * us, normal.y, normal.z * uc - normal.x * us);
    float vys = uDruhL > 1.5 ? 2.5 * vDil.b : position.y * position.y; transformed.xz += vec2(0.8, 0.6) * vlna * 0.012 * misto.w * vys;
    float tr = uDruhL > 1.5 ? 0.0 : vDil.r * vDil.b; transformed += tr * 0.0065 * misto.w * vec3(sin(uCasV * 3.1 + position.x * 37.0 + position.y * 51.0 + uhel), sin(uCasV * 3.7 + position.z * 43.0 + uhel), cos(uCasV * 2.9 + position.y * 47.0));
  }
  transformed += misto.xyz;
#endif`;
const BARVA = /* glsl */`
  bool list = vDil.r > 0.5; vec4 lt = texture2D(uListi, vList); float al = 1.0;
  if (list) {
    vec2 ld = fwidth(vList) * vec2(2048.0, 1024.0); al = lt.a * (1.0 + 0.22 * max(0.0, log2(max(ld.x, ld.y))));      // v dálce by listy řídly, tak je zesílíme
    al = clamp((al - 0.45) / max(fwidth(al), 0.06) + 0.5, 0.0, 1.0); if (al < 0.05) discard; if (uDruhL < 1.5) vyrez(1.7);
    diffuseColor.rgb = lt.rgb * mix(vec3(0.72, 0.84, 0.72), vec3(0.98, 0.9, 0.66), vKus) * (0.36 + 0.68 * vDil.g);
    #ifdef KERE
    diffuseColor.rgb *= vOdstin * 2.0;
    #endif
  } else {                                                   // kůra: hnědá rozpraskaná, bříza bílá s tmavými proužky
    vec2 u = vec2(vList.x * 1.0, vList.y * 3.2); 
    #ifdef KERE
    vec3 kura = vOdstin; if (uDruhL < 1.5) vyrez(1.7);
    #else
    vec3 kura = uKura;
    #endif
    diffuseColor.rgb = pow(kura, vec3(2.2)) * povrch(u, 6.0, 0.9) * (0.35 + 0.65 * vDil.g);
    if (kura.g > 0.7) diffuseColor.rgb *= 1.0 - 0.8 * step(0.86, nah(floor(vec2(vList.x * 3.0 + 7.0, vList.y * 60.0)))) * step(0.3, fract(vList.y * 60.0));
  }
  diffuseColor.a = al;`;
const NORMALA = '#include <normal_fragment_maps>\nif (vDil.r > 0.5) normal = normalize((viewMatrix * vec4(vListN, 0.0)).xyz);';
const PROSVIT = /* glsl */`
  if (vDil.r > 0.5) {
    #if NUM_DIR_LIGHTS > 0
      vec3 kL = directionalLights[0].direction; float zezadu = max(0.0, -dot(normal, kL)), proti = pow(max(0.0, dot(normalize(vViewPosition), -kL)), 4.0);
      reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.15, 1.2, 0.55) * directionalLights[0].color * (0.10 * zezadu + 0.10 * proti) * vDil.g;
    #endif
  }
`;

export function latkaListi(druh: 0 | 1 | 2, kura: string, kere = false) {
  const c = new THREE.Color().setStyle(kura, THREE.LinearSRGBColorSpace), uniformy = { uCasV: spolecne.uCas, uDruhL: { value: druh }, uTravaDo, uListi, uKura: { value: new THREE.Vector3(c.r, c.g, c.b) } };
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }); m.defines = kere ? { USE_UV: '', KERE: '' } : { USE_UV: '' }; m.userData.uniformy = uniformy; ocaruj(m, 'listi');
  const zaklad = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    zaklad.call(m, s, r);
    s.vertexShader = 'varying vec3 vListN; attribute vec4 color;\n' + LISTI_V + s.vertexShader.replace('#include <begin_vertex>', `${VITR}\nvListN = listN;`);
    s.fragmentShader = '#ifdef KERE\nvarying vec3 vOdstin;\n#endif\nvarying vec3 vListN; varying vec2 vList; varying vec4 vDil; varying float vKus; uniform sampler2D uListi; uniform vec3 uKura; uniform float uDruhL;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n${BARVA}`).replace('#include <normal_fragment_maps>', NORMALA).replace('//PROSVIT', PROSVIT);
  };
  const d = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); d.defines = kere ? { USE_UV: '', KERE: '' } : { USE_UV: '' };
  d.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniformy); s.vertexShader = 'attribute vec4 color;\n' + LISTI_V + s.vertexShader.replace('#include <begin_vertex>', VITR);
    s.fragmentShader = 'varying vec2 vList; varying vec4 vDil; uniform sampler2D uListi;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vDil.r > 0.5 && texture2D(uListi, vList).a < 0.4) discard;');
  };
  d.customProgramCacheKey = () => 'listi-stin'; return { m, d };
}

// Vzdálený strom = jeden obdélník s fotkou z Blenderu (pole 4–6)
export function dalkovy(pole: number) {
  const g = new THREE.BufferGeometry(), X = pole % 4, u0 = X / 4, u1 = (X + 1) / 4, p = 0.51;
  g.setAttribute('position', new THREE.Float32BufferAttribute([-p, -0.01, 0, p, -0.01, 0, p, 1.01, 0, -p, 1.01, 0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([u0 + 0.001, 0.999, u1 - 0.001, 0.999, u1 - 0.001, 0.502, u0 + 0.001, 0.502], 2)); g.setAttribute('color', new THREE.Uint8BufferAttribute(new Array(16).fill(255), 4, true)); g.setIndex([0, 1, 2, 0, 2, 3]); return g;
}
// Trs ze dvou zkřížených karet. u0…v1 = výřez v obrázku, w = šířka, v = výška
export function trs(u0: number, v0: number, u1: number, v1: number, w: number, v: number, dolu = 0) {
  const g = new THREE.BufferGeometry(), P: number[] = [], N: number[] = [], U: number[] = [], C: number[] = [], I: number[] = [];
  for (const [i, a] of [0.4, 0.4 + Math.PI / 2].entries()) { for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { P.push(Math.cos(a) * x * w / 2, y * v - dolu, Math.sin(a) * x * w / 2); N.push(Math.cos(a) * x * 0.3, 1, Math.sin(a) * x * 0.3); U.push(x < 0 ? u0 : u1, y ? v0 : v1); C.push(255, y ? 255 : 120, y ? 255 : 0, 255); } I.push(...[0, 1, 2, 0, 2, 3].map((k) => k + i * 4)); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Uint8BufferAttribute(C, 4, true)); g.setIndex(I); return g;
}
export const TRSY = { trava: () => trs(0.752, 0.002, 0.998, 0.249, 0.95, 0.42, 0.04), kopretiny: () => trs(0.751, 0.252, 0.874, 0.499, 0.5, 0.5, 0.03), kvetiny: () => trs(0.876, 0.252, 0.999, 0.499, 0.5, 0.48, 0.03) };

// Kde všude roste tráva (čtverečky po metru přes celé město, 1 = zelená plocha). Rozměry musí sedět s nastroje/blender/plochy.mjs.
export const PLOCHA = { x: -1260, z: -1210, w: 2650, h: 2630 };
export async function nactiTravu() {
  const o = await fetch(travaUrl), b = await createImageBitmap(await o.blob()), p = document.createElement('canvas'), w = p.width = b.width, h = p.height = b.height, k = p.getContext('2d', { willReadFrequently: true })!; k.drawImage(b, 0, 0); b.close(); const bity = new Uint8Array(w * h);
  for (let y = 0; y < h; y += 256) { const v = Math.min(256, h - y), d = k.getImageData(0, y, w, v).data; for (let i = 0; i < w * v; i++) bity[y * w + i] = d[i * 4] > 127 ? 1 : 0; await new Promise((r) => setTimeout(r)); }
  p.width = p.height = 1; return (x: number, z: number) => { const i = Math.floor(x - PLOCHA.x), j = Math.floor(z - PLOCHA.z); return i >= 0 && j >= 0 && i < w && j < h && bity[j * w + i] === 1; };
}

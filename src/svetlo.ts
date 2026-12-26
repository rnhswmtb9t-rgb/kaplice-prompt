// Společná kouzla pro grafickou kartu (shadery): okna na stěnách, svítící lampy, voda, výřez v domě před kamerou.
// Shader je malý program, který grafická karta spustí pro každý bod obrazu.
import * as THREE from 'three';
import type { Mapa } from './mapa';

export const spolecne = {
  uCas: { value: 0 },                              // vteřiny od startu, pro pohyb vody a větru
  uNoc: { value: 0 },                              // 0 = den, 1 = noc
  uOkna: { value: 0 },                             // jaká část oken svítí
  uObloha: { value: new THREE.Color() },           // odraz oblohy ve skle a vodě
  uLampy: { value: null as THREE.Texture | null }, // mapa světla od lamp
  uMapa: { value: new THREE.Vector4() },
  uHrac: { value: new THREE.Vector3() },
  uReflektor: { value: new THREE.Vector4() },      // kde je auto (x, y, z) a jak moc svítí
  uReflSmer: { value: new THREE.Vector2(0, -1) },  // kam svítí
  uVyrez: { value: 0 },                            // 1 = zprůhledni domy mezi kamerou a hráčem
};

const HLAVICKA_V = 'varying vec3 vSvet;\n';
const HLAVICKA_F = /* glsl */`
varying vec3 vSvet;
uniform float uCas, uNoc, uOkna, uVyrez; uniform vec3 uObloha, uHrac; uniform sampler2D uLampy; uniform vec4 uMapa, uReflektor; uniform vec2 uReflSmer;
float sviti = 0.0; float vyskaNad = 0.0;
float nah(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void vyrez(float nejmin) {
  float r = max(4.5 * uVyrez, nejmin);
  if (r < 0.05 || vSvet.y < uHrac.y + 0.4) return;
  if (nejmin > 0.0 && distance(vSvet, cameraPosition) < 2.6) discard;
  vec3 k = uHrac + vec3(0.0, 1.0, 0.0) - cameraPosition, f = vSvet - cameraPosition;
  float t = dot(f, k) / dot(k, k); if (t > 1.0) return;
  float d = length(f - k * t);
  if (d < r * (0.75 + 0.25 * nah(floor(gl_FragCoord.xy)))) discard;
}
`;
const KONEC_F = /* glsl */`
  float lampa = texture2D(uLampy, (vSvet.xz - uMapa.xy) / uMapa.zw).r * exp(-max(0.0, vyskaNad - 2.5) * 0.35);
  outgoingLight += diffuseColor.rgb * vec3(1.0, 0.74, 0.42) * lampa * uNoc * 1.5;
  if (uReflektor.w * uNoc > 0.01) {                          // kužel světlometů
    vec3 k = vSvet - uReflektor.xyz; float a = dot(k.xz, uReflSmer), b = abs(k.x * uReflSmer.y - k.z * uReflSmer.x);
    outgoingLight += diffuseColor.rgb * vec3(1.0, 0.92, 0.72) * smoothstep(1.5, 4.0, a) * exp(-a * 0.06) * smoothstep(a * 0.5 + 1.4, a * 0.2, b) * smoothstep(6.0, 1.5, abs(k.y)) * uNoc * uReflektor.w * 1.7;
  }
  outgoingLight = mix(outgoingLight, vec3(1.0, 0.72, 0.34), sviti);
  #include <opaque_fragment>`;

type Druh = 'mesto' | 'naZemi' | 'rozsev' | 'bezne' | 'dil' | 'lide';      // dil = obarvený předmět, lide = chodci

// Kreslení na stěny. vOkna = (kde na stěně, výška, šířka stěny, výška po okap), vDruh = (druh, náhoda, štít, dveře).
const STENY = /* glsl */`
  float typ = floor(vDruh.x + 0.5);
  if (typ > 0.5) vyrez(0.0);
  vec2 p = vOkna.xy; float W = vOkna.z, H = vOkna.w, zrno = floor(vDruh.y + 0.5); vec2 px = fwidth(p); float aa = max(px.x, px.y);
  vyskaNad = p.y;
  if (typ < 0.5 && W < 0.01) {                               // tráva a pole: jemná nepravidelnost
    float skvrna = nah(floor(vSvet.xz * 0.7)) * 0.5 + nah(floor(vSvet.xz * 0.13 + 7.0)) * 0.5;
    diffuseColor.rgb *= 0.95 + 0.1 * skvrna * smoothstep(1.2, 0.1, fwidth(vSvet.x) + fwidth(vSvet.z));
    vyskaNad = 0.0;
  } else if (typ > 8.5 && typ < 9.5) {                       // řady tašek na střeše
    diffuseColor.rgb *= 1.0 - 0.13 * smoothstep(0.55, 0.95, fract(p.y / 0.24)) * smoothstep(0.16, 0.05, px.y);
  } else if (typ > 5.5 && typ < 6.5) {                       // okno nebo výloha domu podle fotek (barva stěny = barva rámu)
    vyskaNad = 3.4; float a = max(aa, 0.008), vyl = step(0.5, vDruh.w), nahoda = nah(vec2(zrno * 1.7, floor(vSvet.y)));
    float kraj = min(min(p.x, W - p.x), min(p.y, H - p.y)) - 0.06;
    float pricka = vyl > 0.5 ? abs(mod(p.x, W / max(1.0, floor(W / 1.3 + 0.5))) - 0.02) - 0.03 : min(abs(p.x - W * 0.5) - 0.035, abs(p.y - H * 0.64) - 0.03);
    float s = smoothstep(-a, a, kraj) * mix(0.9, smoothstep(-a, a, pricka), smoothstep(0.12, 0.03, a));
    vec3 sklo = mix(vec3(0.055, 0.085, 0.12), uObloha * 0.75, 0.2 + 0.35 * clamp(p.y / H, 0.0, 1.0));
    vec2 zb = vec2(floor(p.x * 3.0), floor(p.y * 2.2)); float vec_ = nah(zb + zrno);       // zboží za výlohou
    sklo = mix(sklo, mix(vec3(0.45, 0.2, 0.12), vec3(0.2, 0.35, 0.4), nah(zb + zrno + 9.0)), vyl * step(vDruh.w, 1.5) * step(0.55, vec_) * step(p.y, H * 0.62) * 0.55);
    diffuseColor.rgb = mix(diffuseColor.rgb, sklo, s);
    sviti = s * uNoc * (vyl > 0.5 ? 0.62 * step(0.12, uOkna) : step(nahoda, uOkna) * (0.6 + 0.3 * fract(nahoda * 91.0)));
  } else if (typ > 6.5 && typ < 7.5) {                       // cihly pod opadanou omítkou
    vec2 q = vec2(p.x / 0.29, p.y / 0.085); q.x += step(1.0, mod(q.y, 2.0)) * 0.5; vec2 f = fract(q); float k = smoothstep(0.05, 0.012, aa);
    float spara = max(step(0.94, f.x), step(0.84, f.y));
    diffuseColor.rgb *= mix(0.95, mix(0.72 + 0.55 * nah(floor(q)), 1.0, spara), k); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.36, 0.29), spara * k * 0.75);
    vyskaNad = p.y - 5.0;
  } else if (typ > 0.5 && typ < 8.5) {
    vec3 omitka = diffuseColor.rgb;
    bool dum = typ < 1.5, panel = typ > 1.5 && typ < 2.5, hala = typ > 2.5 && typ < 3.5, garaz = typ > 3.5 && typ < 4.5, kostel = typ > 4.5;
    float patra = max(1.0, floor(H / 2.95 + 0.25)), fh = H / patra, roztec = 2.6, w = 1.05, h = 1.4, para = 0.9;
    if (panel) { roztec = 3.2; w = 1.75; h = 1.45; para = 0.85; }
    if (hala) { roztec = 3.4; w = 2.7; h = 0.95; patra = 1.0; fh = H; para = max(1.2, H - 1.9); }
    if (kostel) { roztec = 4.4; w = 1.25; patra = 1.0; fh = H; h = H * 0.5; para = H * 0.28; }
    if (fh < 2.45) { h = 0.8; para = 1.1; }
    float n = max(1.0, floor((W - 0.6) / roztec)), cw = W / n, sl = floor(p.x / cw), rada = floor(p.y / fh);
    vec2 o = vec2((fract(p.x / cw) - 0.5) * cw, p.y - rada * fh);
    float blizko = smoothstep(0.55, 0.16, aa), nahoda = nah(vec2(sl + zrno * 1.7, rada + zrno * 0.37));
    bool jeRada = rada > -0.5 && rada < patra - 0.5, dvere = vDruh.w > 0.5 && rada > -0.5 && rada < 0.5 && abs(sl - floor(n * 0.5)) < 0.5;
    float hranice = clamp(aa * 0.7, 0.012, 0.3);
    #define UVNITR(d) smoothstep(hranice, -hranice, d)

    if (!hala && !garaz) omitka *= mix(0.74, 1.0, smoothstep(0.42 - hranice, 0.42 + hranice, p.y));      // sokl
    if (panel) omitka *= 1.0 - 0.12 * blizko * max(UVNITR(abs(abs(o.x) - cw * 0.5) - 0.03), UVNITR(abs(o.y) - 0.04));
    if (hala) omitka *= 1.0 - 0.07 * step(0.5, fract(p.x * 1.6)) * smoothstep(0.35, 0.1, px.x);
    if (dum && fract(zrno * 0.137) > 0.5) omitka = mix(omitka, vec3(0.93, 0.9, 0.82), UVNITR(abs(p.y - H + 0.16) - 0.13) * 0.8);  // římsa
    vec3 sklo = mix(vec3(0.055, 0.085, 0.12), uObloha * 0.75, 0.25 + 0.35 * clamp((o.y - para) / h, 0.0, 1.0));
    vec3 barva = omitka; float zare = 0.0;
    float sviceni = step(nahoda, uOkna) * (hala ? 0.25 : 1.0) * uNoc;

    if (garaz) {
      if (vDruh.w > 0.5) {
        float g = max(abs(p.x - W * 0.5) - min(W * 0.5 - 0.25, 1.35), abs(p.y - 1.05) - 1.05);
        vec3 vrata = mix(vec3(0.16, 0.24, 0.2), vec3(0.32, 0.2, 0.13), step(0.5, fract(zrno * 0.31)));
        barva = mix(barva, vrata * (1.0 - 0.25 * step(0.82, fract(p.y * 2.4)) * blizko), UVNITR(g));
      }
    } else if (dvere) {
      vec2 rozmer = hala ? vec2(1.8, 1.7) : panel ? vec2(0.95, 1.15) : vec2(0.55, 1.08);
      float d = max(abs(o.x) - rozmer.x, abs(o.y - rozmer.y) - rozmer.y);
      vec3 drevo = mix(vec3(0.22, 0.11, 0.06), mix(vec3(0.07, 0.17, 0.12), vec3(0.3, 0.07, 0.05), step(0.66, fract(zrno * 0.71))), step(0.4, fract(zrno * 0.23)));
      barva = mix(barva, vec3(0.8, 0.77, 0.7), UVNITR(d - 0.12) * blizko);
      barva = mix(barva, hala ? vec3(0.35, 0.38, 0.4) : drevo, UVNITR(d));
      float okenko = max(abs(o.x) - rozmer.x * 0.6, abs(o.y - rozmer.y * 1.65) - 0.16);
      barva = mix(barva, sklo, UVNITR(okenko)); zare = UVNITR(okenko) * uNoc * 0.7;
    } else if (jeRada) {
      bool lodzie = panel && W > 14.0 && rada > 0.5 && mod(sl + floor(zrno * 0.1), 3.0) < 0.5;
      vec2 q = vec2(abs(o.x), abs(o.y - para - h * 0.5));
      float d = max(q.x - w * 0.5, q.y - h * 0.5);
      if (kostel) { float ob = para + h - w * 0.5; d = o.y > ob ? length(vec2(o.x, o.y - ob)) - w * 0.5 : max(q.x - w * 0.5, para - o.y); }
      if (lodzie) {
        float l = max(abs(o.x) - cw * 0.5 + 0.14, abs(o.y - fh * 0.5) - fh * 0.5 + 0.12);
        barva = mix(barva, omitka * 0.5, UVNITR(l) * blizko);
        vec3 zabradli = mix(vec3(0.75, 0.45, 0.2), vec3(0.3, 0.5, 0.55), step(0.5, fract(zrno * 0.19)));
        barva = mix(barva, zabradli, UVNITR(max(l, o.y - 1.15)) * blizko * 0.9);
        if (o.y < 1.15) d = 1.0;
      }
      float ram = dum ? 0.15 : 0.07;
      barva = mix(barva, dum ? mix(omitka * 1.12, vec3(0.92, 0.9, 0.85), 0.6) : vec3(0.85), UVNITR(d - ram) * blizko);
      float s = UVNITR(d) * (1.0 - blizko * UVNITR(q.x - 0.035) * (kostel ? 0.0 : 1.0));
      vec3 prumer = mix(omitka, sklo, clamp(w * h / (cw * fh), 0.0, 0.6));
      barva = mix(prumer, mix(barva, sklo, s), blizko);
      zare = mix(clamp(w * h / (cw * fh), 0.0, 0.6), s, blizko) * sviceni * (0.65 + 0.35 * fract(nahoda * 91.0));
      if (kostel) zare *= 0.35;
    } else if (dum && vDruh.z > 21.0) {                      // půdní okno ve štítu
      float d = max(abs(p.x - W * 0.5) - 0.42, abs(p.y - H - 1.0) - 0.5);
      barva = mix(barva, vec3(0.9, 0.88, 0.82), UVNITR(d - 0.12) * blizko); barva = mix(barva, sklo, UVNITR(d) * blizko);
      zare = UVNITR(d) * blizko * step(nahoda, uOkna * 0.5) * uNoc;
    }
    diffuseColor.rgb = barva; sviti = zare * 0.9;
  }
`;
const ZEM = /* glsl */`
  float a = vColor.a; float dal = fwidth(vSvet.x) + fwidth(vSvet.z);
  if (a < 0.2) {                                             // voda
    vec2 q = vSvet.xz; float vlna = sin(q.x * 0.9 + uCas * 1.1 + sin(q.y * 0.6 + uCas * 0.7) * 1.6) * sin(q.y * 1.1 - uCas * 0.8 + sin(q.x * 0.35) * 2.0);
    diffuseColor.rgb = mix(diffuseColor.rgb * 0.8, uObloha, 0.35) + 0.12 * smoothstep(0.55, 0.95, vlna) * smoothstep(1.5, 0.1, dal) * (1.0 - uNoc * 0.7);
  } else if (a < 0.5) {                                      // dlažba
    vec2 q = vSvet.xz * 1.6; q.x += step(1.0, mod(q.y, 2.0)) * 0.5; vec2 f = abs(fract(q) - 0.5);
    float k = smoothstep(0.35, 0.08, dal);
    diffuseColor.rgb *= 1.0 + k * (0.09 * (nah(floor(q)) - 0.5) - 0.1 * smoothstep(0.44, 0.48, max(f.x, f.y)));
  } else if (a < 0.8) diffuseColor.rgb *= 1.0 + 0.1 * (nah(floor(vSvet.xz * 5.0)) - 0.5) * smoothstep(0.25, 0.05, dal);
`;

export function ocaruj(m: THREE.Material, druh: Druh) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, spolecne, m.userData.uniformy);
    let v = HLAVICKA_V + s.vertexShader, f = HLAVICKA_F + s.fragmentShader;
    v = v.replace('#include <project_vertex>', `#include <project_vertex>
      vSvet = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
    // Barvy jsou uložené jako na obrazovce, grafická karta počítá s „lineárními“. Tady se převedou.
    if (druh !== 'bezne') v = v.replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb = pow(vColor.rgb, vec3(2.2));');
    if (druh === 'mesto') {
      v = 'attribute vec4 okna; attribute vec4 druhy; varying vec4 vOkna; varying vec4 vDruh;\n' + v.replace('#include <begin_vertex>', '#include <begin_vertex>\nvOkna = okna * 0.01; vDruh = druhy;');
      f = 'varying vec4 vOkna; varying vec4 vDruh;\n' + f.replace('#include <color_fragment>', `#include <color_fragment>\n${STENY}`);
    }
    if (druh === 'naZemi') {
      // Ulice leží těsně na zemi. Posuneme je o chlup blíž ke kameře, aby v dálce neproblikávaly.
      v = v.replace('#include <project_vertex>', `#include <project_vertex>
        vec4 blize = projectionMatrix * vec4(mvPosition.xyz * 0.994, 1.0);
        gl_Position.z = blize.z / blize.w * gl_Position.w;`);
      f = f.replace('#include <color_fragment>', `#include <color_fragment>\n${ZEM}`);
    }
    if (druh === 'rozsev') {
      v = ROZSEV_V + v.replace('#include <begin_vertex>', ROZSEV_BOD);
      v = v.replace('vColor.rgb = pow(', 'vColor.rgb *= 1.0 - uVitr * 0.24 * fract(misto.x * 7.31 + misto.z * 3.17);\nvColor.rgb = pow(');
      f = 'uniform float uKoruna;\n' + f.replace('#include <color_fragment>', '#include <color_fragment>\nif (uKoruna > 0.5) vyrez(1.7);        // koruna stromu nesmí zakrýt hráče\nif (vColor.a < 0.5) sviti = uNoc;');
    }
    if (druh === 'dil') f = f.replace('#include <color_fragment>', '#include <color_fragment>\nif (vColor.a < 0.5) sviti = uNoc;');
    if (druh === 'lide') v = LIDE_V + v.replace('#include <begin_vertex>', LIDE_BOD).replace('vColor.rgb = pow(', 'vColor.rgb = udel.y < 0.5 ? bKuze : udel.y < 1.5 ? bVrch : udel.y < 2.5 ? bSpodek : bVlasy;\nvColor.rgb = pow(');
    s.vertexShader = v; s.fragmentShader = f.replace('#include <opaque_fragment>', KONEC_F);
  };
  m.customProgramCacheKey = () => druh;
}

// Rozsev = stejný tvar na mnoha místech (stromy, lampy, lavičky). Místo každého kusu je v „misto“ a „uhel“.
export const ROZSEV_V = 'attribute vec4 misto; attribute float uhel; uniform float uVitr, uCasV;\n';
export const ROZSEV_BOD = /* glsl */`
  vec3 q = position * misto.w; float us = sin(uhel), uc = cos(uhel);
  vec3 transformed = vec3(q.x * uc + q.z * us, q.y, q.z * uc - q.x * us);
  transformed.x += uVitr * sin(uCasV * 1.4 + misto.x * 0.3 + misto.z * 0.2) * 0.012 * q.y * position.y;
  transformed += misto.xyz;`;

// Chodci: jeden panáček nakreslený najednou na mnoha místech. Ruce a nohy ohýbá grafická karta.
// udel = (která končetina, která barva), stav = (fáze kroku, rozkyv, ruce nahoru, přemet)
export const LIDE_V = `attribute vec4 misto; attribute float uhel; attribute vec2 udel; attribute vec4 stav;
attribute vec3 bKuze, bVrch, bSpodek, bVlasy;
vec3 ohni(vec3 p, float u, float y) { p.y -= y; float s = sin(u), c = cos(u); return vec3(p.x, p.y * c - p.z * s + y, p.y * s + p.z * c); }\n`;
export const LIDE_BOD = /* glsl */`
  vec3 q = position; float kyv = sin(stav.x) * stav.y;
  if (udel.x > 2.5) q = ohni(q, (udel.x < 3.5 ? -kyv : kyv) * 0.9 + (stav.z < 0.0 ? (udel.x > 3.5 ? -stav.z * 2.7 : 0.0) : stav.z * 2.5), 1.42);
  else if (udel.x > 0.5) q = ohni(q, (udel.x < 1.5 ? kyv : -kyv) + max(0.0, stav.z) * (udel.x < 1.5 ? 0.6 : -0.5), 0.84);
  if (udel.x > 3.5 && stav.z < -0.9) q.x += (0.5 + sin(stav.x) * 0.5) * max(0.0, q.y - 1.42) * 0.7;      // zamávání jednou rukou
  q.y += abs(cos(stav.x)) * 0.05 * min(1.0, stav.y * 2.0);
  q = ohni(q, stav.w, 0.9) * misto.w; float us = sin(uhel), uc = cos(uhel);
  vec3 transformed = vec3(q.x * uc + q.z * us, q.y, q.z * uc - q.x * us) + misto.xyz;`;

// Upeče mapu světla: kolem každé lampy měkký světlý kruh.
export function upecSvetloLamp(mapa: Mapa) {
  const { x0, y0, dilek, sloupcu, radku } = mapa.h, M = 2, w = sloupcu * dilek / M, h = radku * dilek / M, z0 = -(y0 + radku * dilek);
  const data = new Uint8Array(w * h), R = 15;
  const L = mapa.lampy;
  for (let i = 0; i < L.length; i += 4) {
    const cx = (L[i] / 10 - x0) / M, cz = (-L[i + 1] / 10 - z0) / M, r = R / M;
    for (let z = Math.max(0, Math.floor(cz - r)); z <= Math.min(h - 1, cz + r); z++) for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(w - 1, cx + r); x++) {
      const d = Math.hypot(x + 0.5 - cx, z + 0.5 - cz) / r; if (d >= 1) continue;
      const k = z * w + x; data[k] = Math.min(255, data[k] + 255 * (1 - d) ** 1.7);
    }
  }
  const t = new THREE.DataTexture(data, w, h, THREE.RedFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true;
  spolecne.uLampy.value = t; spolecne.uMapa.value.set(x0, z0, w * M, h * M);
}

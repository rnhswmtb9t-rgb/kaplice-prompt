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
  uNovy: { value: 0 },                             // 0 = původní vzhled, 1 = nový vzhled z Blenderu 
  uNovyVsude: { value: 0 },                        // totéž pro oblohu, která je společná celému městu
  uJemne: { value: 1 },                            // 1 = světlo reaguje i na nerovnosti povrchu (vypnuto na slabších mobilech)
  uPovrchy: { value: null as THREE.Texture | null }, // osm povrchů: omítka, tašky, dlaždice, kostky, asfalt, tráva, kůra, žula
  uSvetlo: { value: null as THREE.Texture | null },  // kolik oblohy je vidět u země, ve výšce očí a oken; čtvrtý kanál = výška země
  uSvetloD: { value: null as THREE.Texture | null }, // totéž hruběji pro celé město (u země, u oken)
  uVnitr: { value: 0 },                            // 1 = hráč je uvnitř domu
  uPokoj: { value: new THREE.Vector3() }, uPokojM: { value: new THREE.Vector2(1, 1) },      // střed a poloviční rozměry místnosti
  uKontakt: { value: null as THREE.Texture | null }, // stíny pod nábytkem
  uSvit: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) },      // lampy v místnosti: x, y, z, síla
  uSvetloDM: { value: new THREE.Vector4(0, 0, 1, 1) },
  uSvetloM: { value: new THREE.Vector4(1, 0, 0, 1) },
};

const HLAVICKA_V = 'varying vec3 vSvet;\n';
const HLAVICKA_F = /* glsl */`
varying vec3 vSvet;
uniform float uCas, uNoc, uOkna, uVyrez; uniform vec3 uObloha, uHrac; uniform sampler2D uLampy; uniform vec4 uMapa, uReflektor; uniform vec2 uReflSmer;
float sviti = 0.0; float vyskaNad = 0.0;
uniform highp sampler2DArray uPovrchy; uniform sampler2D uSvetlo, uSvetloD; uniform float uNovy, uNovyVsude, uJemne; uniform vec4 uSvetloM, uSvetloDM;
uniform float uVnitr; uniform vec3 uPokoj; uniform vec2 uPokojM; uniform sampler2D uKontakt; uniform vec4 uSvit[6]; float lesk = 0.12;
float novy = 0.0, voda = 0.0, skloM = 0.0, naZemi = 0.0; vec2 naklon = vec2(0.0);
// Vezme povrch z obrázku: vrátí světlost a zapamatuje si, kam se ploška naklání.
float povrch(vec2 uv, float vrstva, float hloubka) { vec3 t = texture(uPovrchy, vec3(uv, vrstva)).rgb; naklon = (t.gb * 2.0 - 1.0) * hloubka * novy; return mix(1.0, t.r * 2.0, novy); }
// Bledá zeleň z mapy dostane barvu skutečného trávníku.
vec3 travnik(vec3 c) { float l = dot(c, vec3(0.3, 0.6, 0.1)); return mix(c, mix(c, l * vec3(0.72, 1.06, 0.34), 0.78) * 0.8, novy * smoothstep(0.0, 0.02, c.g - c.r)); }
float skvrny(vec2 q) { return novy > 0.0 ? (textureLod(uPovrchy, vec3(q * 0.7, 0.0), 2.0).r - 0.5) * 11.0 * novy : 0.0; }
vec2 naStene() { vec3 n = abs(cross(dFdx(vSvet), dFdy(vSvet))); return n.y > max(n.x, n.z) * 1.2 ? vSvet.xz : vec2(n.x > n.z ? vSvet.z : vSvet.x, -vSvet.y); }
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
// Nerovnosti povrchu natočí plochu ke světlu nebo od něj.
const NEROVNOSTI = /* glsl */`#include <normal_fragment_maps>
  if (uJemne > 0.5 && novy > 0.0 && dot(naklon, naklon) > 1e-6) {
    vec3 N = normalize(normal * mat3(viewMatrix)), T = vec3(1.0, 0.0, 0.0), B = vec3(0.0, 0.0, -1.0);
    if (N.y < 0.97) { T = normalize(cross(vec3(0.0, 1.0, 0.0), N)); B = cross(N, T); }
    normal = normalize(mat3(viewMatrix) * (N + T * naklon.x + B * naklon.y));
  }`;
const KONEC_F = /* glsl */`
  //PROSVIT
  if (uVnitr > 0.5) {
    vec3 L = vSvet - uPokoj, N = normalize(normal * mat3(viewMatrix)); vec2 kraj = uPokojM - abs(L.xz);
    if (uNovyVsude > 0.0 && min(kraj.x, kraj.y) > -0.6 && L.y > -0.5) {
      kraj = max(kraj, 0.0); float y = max(L.y, 0.0), ao = (1.0 - 0.32 * exp(-kraj.x * 3.0) * (1.0 - abs(N.x))) * (1.0 - 0.32 * exp(-kraj.y * 3.0) * (1.0 - abs(N.z))) * (1.0 - 0.36 * exp(-y * 3.4) * (1.0 - abs(N.y))); vec2 k = texture2D(uKontakt, L.xz / (uPokojM * 2.0) + 0.5).rg;
      ao *= y < 0.06 ? 1.0 - 0.6 * max(k.r, k.g * 0.55) : 1.0 - 0.34 * k.g * smoothstep(0.8, 0.15, y) * (1.0 - max(0.0, N.y));
      vec3 V = normalize(cameraPosition - vSvet); float sv = 0.0, le = 0.0;
      for (int i = 0; i < 6; i++) { if (uSvit[i].w <= 0.0) break; vec3 d = uSvit[i].xyz - L; float q = dot(d, d), u = uSvit[i].w / (1.0 + q * 0.5); d /= sqrt(q); sv += u * (0.3 + 0.7 * max(0.0, dot(N, d))); le += u * pow(max(0.0, dot(N, normalize(d + V))), 70.0); }
      if (skloM > 0.01) lesk = 0.7; float F = pow(1.0 - max(0.0, dot(N, V)), 4.0);
      vec3 noveS = reflectedLight.directDiffuse * mix(1.0, ao, 0.4) * 0.95 + reflectedLight.indirectDiffuse * ao * 0.84 + diffuseColor.rgb * sv * mix(0.55, 1.0, ao) * vec3(1.0, 0.8, 0.56) + (le * vec3(1.0, 0.86, 0.66) * 2.2 + F * vec3(0.5, 0.48, 0.44)) * lesk * ao + totalEmissiveRadiance;
      outgoingLight = mix(outgoingLight, noveS, uNovyVsude);
    }
  } else if (novy > 0.0) {
    // Měkké stíny z Blenderu: v koutech, pod okapy a mezi domy je vidět míň oblohy, proto je tam tmavěji.
    vec3 N = normalize(cross(dFdx(vSvet), dFdy(vSvet))); float ob = 1.0, jemne = clamp((188.0 - max(abs(vSvet.x), abs(vSvet.z))) / 14.0, 0.0, 1.0);
    if (jemne < 1.0) { vec2 o = texture2D(uSvetloD, (vSvet.xz + N.xz * 0.9 - uSvetloDM.xy) * uSvetloDM.zw).rg; float h = naZemi > 0.5 ? 0.0 : max(MIN_VYSKA, vyskaNad); ob = mix(mix(o.r, o.g, min(1.0, h * 0.25)), 1.0, smoothstep(4.0, 9.0, h)); }
    if (jemne > 0.0) {
      vec4 o = texture2D(uSvetlo, (vSvet.xz + N.xz * 0.5) * uSvetloM.y + 0.5);
      float h = max(MIN_VYSKA, vSvet.y - uSvetloM.z - o.a * uSvetloM.w); if (naZemi > 0.5) h = 0.0;
      ob = mix(ob, h < 2.2 ? mix(o.r, o.g, h / 2.2) : mix(mix(o.g, o.b, min(1.0, (h - 2.2) / 3.8)), 1.0, smoothstep(6.0, 10.0, h)), jemne);
    }
    ob = mix(1.0, max(ob, 0.42), novy);                      // ani v průjezdu není úplná tma
    outgoingLight = reflectedLight.directDiffuse * mix(1.0, ob, 0.3) + reflectedLight.indirectDiffuse * ob * mix(vec3(1.0), vec3(1.06, 1.0, 0.93), 1.0 - ob) + totalEmissiveRadiance;
    if (skloM > 0.01) {                                      // sklo zrcadlí oblohu a domy naproti, proti slunci se zableskne
      vec3 V = normalize(vSvet - cameraPosition), G = normalize(normal * mat3(viewMatrix)); G.xz += 0.012 * sin(vSvet.yy * 4.0 + vSvet.xz * 3.0);
      vec3 R = reflect(V, G); float cel = -dot(V, G), lak = step(skloM, 0.45), F = mix(0.1 + 0.8 * pow(1.0 - max(0.0, cel), 3.0), (0.06 + 0.5 * pow(1.0 - max(0.0, cel), 4.0)) * smoothstep(-0.05, 0.3, cel), lak);
      vec3 odraz = mix(mix(mix(vec3(0.3, 0.25, 0.19), vec3(0.17, 0.22, 0.15), voda), vec3(0.02), uNoc), uObloha * 1.25, smoothstep(0.02, mix(0.3, 0.1, voda), R.y + 0.05 * (1.0 - lak) * sin(floor(R.x * 14.0) * 2.7)));
      outgoingLight = mix(outgoingLight, odraz, skloM * novy * F);
      #if NUM_DIR_LIGHTS > 0
        outgoingLight += directionalLights[0].color * pow(max(dot(R, directionalLights[0].direction * mat3(viewMatrix)), 0.0), 420.0) * skloM * novy * mix(0.3, 0.35, lak);
      #endif
    }
  }
  float lampa = texture2D(uLampy, (vSvet.xz - uMapa.xy) / uMapa.zw).r * exp(-max(0.0, vyskaNad - 2.5) * 0.35);
  outgoingLight += diffuseColor.rgb * vec3(1.0, 0.74, 0.42) * lampa * uNoc * 1.5;
  if (uReflektor.w * uNoc > 0.01) {                          // kužel světlometů
    vec3 k = vSvet - uReflektor.xyz; float a = dot(k.xz, uReflSmer), b = abs(k.x * uReflSmer.y - k.z * uReflSmer.x);
    outgoingLight += diffuseColor.rgb * vec3(1.0, 0.92, 0.72) * smoothstep(1.5, 4.0, a) * exp(-a * 0.06) * smoothstep(a * 0.5 + 1.4, a * 0.2, b) * smoothstep(6.0, 1.5, abs(k.y)) * uNoc * uReflektor.w * 1.7;
  }
  outgoingLight = mix(outgoingLight, vec3(1.0, 0.72, 0.34), sviti);
  #include <opaque_fragment>`;

type Druh = 'mesto' | 'naZemi' | 'rozsev' | 'bezne' | 'dil' | 'pevne' | 'lide' | 'listi' | 'veci' | 'stena' | 'podlaha';      // dil = obarvený předmět, pevne = předmět, který se nehýbe, lide = chodci

// Kreslení na stěny. vOkna = (kde na stěně, výška, šířka stěny, výška po okap), vDruh = (druh, náhoda, štít, dveře).
const STENY = /* glsl */`
  float typ = floor(vDruh.x + 0.5);
  if (typ > 0.5) vyrez(0.0);
  vec2 p = vOkna.xy; float W = vOkna.z, H = vOkna.w, zrno = floor(vDruh.y + 0.5); vec2 px = fwidth(p); float aa = max(px.x, px.y);
  vyskaNad = p.y; float spina = 0.0;
  if (novy > 0.0) {                                          // nový vzhled: skutečná tráva, tašky a omítka
    if (typ < 0.5 && W < 0.01) { naZemi = 1.0; diffuseColor.rgb = travnik(diffuseColor.rgb) * povrch(vSvet.xz / 1.9, 5.0, 0.7); diffuseColor.rgb *= 1.0 + 0.2 * skvrny(vSvet.xz * 0.021); }
    else if (typ > 8.5 && typ < 9.5) { diffuseColor.rgb *= povrch(vec2(p.x / 1.6, -p.y * max(1.0, W) / 1.42), 1.0, 0.9); diffuseColor.rgb *= 1.0 + 0.16 * skvrny(vSvet.xz * 0.05); }
    else if (typ < 5.5 || typ > 9.5) { vec2 q = naStene(); diffuseColor.rgb *= povrch(q / 2.4, typ > 2.5 && typ < 3.5 ? 7.0 : 0.0, 0.85); spina = skvrny(q * 0.06); diffuseColor.rgb *= 1.0 + 0.1 * spina; }
  }
  if (typ < 0.5 && W < 0.01) {                               // tráva a pole: jemná nepravidelnost
    float skvrna = nah(floor(vSvet.xz * 0.7)) * 0.5 + nah(floor(vSvet.xz * 0.13 + 7.0)) * 0.5;
    diffuseColor.rgb *= mix(0.95 + 0.1 * skvrna * smoothstep(1.2, 0.1, fwidth(vSvet.x) + fwidth(vSvet.z)), 1.0, novy);
    vyskaNad = 0.0;
  } else if (typ > 8.5 && typ < 9.5) {                       // řady tašek na střeše
    vyskaNad = 10.0;
    diffuseColor.rgb *= 1.0 - (1.0 - novy) * 0.13 * smoothstep(0.55, 0.95, fract(p.y / 0.24)) * smoothstep(0.16, 0.05, px.y);
  } else if (typ > 5.5 && typ < 6.5) {                       // okno nebo výloha domu podle fotek (barva stěny = barva rámu)
    vyskaNad = 3.4; float a = max(aa, 0.008), vyl = step(0.5, vDruh.w), nahoda = nah(vec2(zrno * 1.7, floor(vSvet.y)));
    float kraj = min(min(p.x, W - p.x), min(p.y, H - p.y)) - 0.06;
    float pricka = vyl > 0.5 ? abs(mod(p.x, W / max(1.0, floor(W / 1.3 + 0.5))) - 0.02) - 0.03 : min(abs(p.x - W * 0.5) - 0.035, abs(p.y - H * 0.64) - 0.03);
    float s = smoothstep(-a, a, kraj) * mix(0.9, smoothstep(-a, a, pricka), smoothstep(0.12, 0.03, a));
    vec3 sklo = mix(vec3(0.055, 0.085, 0.12), uObloha * 0.75, 0.2 + 0.35 * clamp(p.y / H, 0.0, 1.0));
    vec2 zb = vec2(floor(p.x * 3.0), floor(p.y * 2.2)); float vec_ = nah(zb + zrno);       // zboží za výlohou
    sklo = mix(sklo, mix(vec3(0.45, 0.2, 0.12), vec3(0.2, 0.35, 0.4), nah(zb + zrno + 9.0)), vyl * step(vDruh.w, 1.5) * step(0.55, vec_) * step(p.y, H * 0.62) * 0.55);
    if (novy > 0.0) {                                        // záclony po stranách a stín, který do okna vrhá zapuštěný rám
      float zac = (1.0 - vyl) * step(0.35, fract(nahoda * 57.0)) * smoothstep(W * 0.2, W * 0.24, abs(p.x - W * 0.5) + 0.03 * sin(p.y * 5.0));
      sklo = mix(sklo, vec3(0.62, 0.6, 0.55) * (0.85 + 0.15 * sin(p.x * 60.0)), zac * 0.6 * novy); sklo *= 1.0 - novy * 0.55 * max(smoothstep(H - 0.3, H - 0.06, p.y), 0.7 * smoothstep(0.2, 0.06, p.x)); skloM = s * (1.0 - 0.4 * zac);
    }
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
    if (novy > 0.0 && !garaz) omitka *= 1.0 - novy * (0.2 * exp(-max(0.0, p.y) * 1.8) * (0.7 + 0.5 * spina) + 0.2 * smoothstep(H - 0.8, H, p.y) * step(p.y, H + 0.05));      // ošlapaná u země, ve stínu pod okapem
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
      if (novy > 0.0 && !lodzie) {
        float zac = kostel ? 0.0 : step(0.4, fract(nahoda * 57.0)) * smoothstep(w * 0.2, w * 0.24, q.x + 0.03 * sin(o.y * 5.0));
        sklo = mix(sklo, vec3(0.62, 0.6, 0.55) * (0.85 + 0.15 * sin(o.x * 60.0)), zac * 0.6 * novy);
        sklo *= 1.0 - novy * 0.6 * max(smoothstep(para + h - 0.26, para + h - 0.02, o.y), 0.7 * smoothstep(-w * 0.5 + 0.16, -w * 0.5, o.x));
        float par = max(q.x - w * 0.5 - 0.14, abs(o.y - para + 0.08) - 0.05); barva *= 1.0 - novy * blizko * (1.0 - s) * 0.4 * UVNITR(max(q.x - w * 0.5 - 0.12, abs(o.y - para + 0.21) - 0.09));      // parapet a stín pod ním
        barva = mix(barva, vec3(0.62, 0.6, 0.56), UVNITR(par) * blizko * novy * 0.8); skloM = s * blizko * (1.0 - 0.4 * zac);
      }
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
  naZemi = 1.0;
  float a = vColor.a; float dal = fwidth(vSvet.x) + fwidth(vSvet.z), stary = 1.0 - novy;
  if (novy > 0.0 && a > 0.2) {                               // nový vzhled: chodník z kostek, velké dlaždice, asfalt, tráva nebo udusaná hlína
    bool zelen = a > 0.8 && vColor.g > vColor.r;
    if (zelen) diffuseColor.rgb = travnik(diffuseColor.rgb);
    diffuseColor.rgb *= a < 0.3 ? povrch(vSvet.xz / 1.5, 3.0, 0.75) : a < 0.5 ? povrch(vSvet.xz / 2.4, 2.0, 0.8) : zelen ? povrch(vSvet.xz / 1.9, 5.0, 0.7) : povrch(vSvet.xz / 2.0, 4.0, 0.6);
    diffuseColor.rgb *= 1.0 + (zelen ? 0.2 : a < 0.5 ? 0.09 : 0.16) * skvrny(vSvet.xz * 0.031);
  }
  if (a < 0.2) {                                             // voda
    vec2 q = vSvet.xz; float vlna = sin(q.x * 0.9 + uCas * 1.1 + sin(q.y * 0.6 + uCas * 0.7) * 1.6) * sin(q.y * 1.1 - uCas * 0.8 + sin(q.x * 0.35) * 2.0);
    vec3 stara = mix(diffuseColor.rgb * 0.8, uObloha, 0.35) + 0.12 * smoothstep(0.55, 0.95, vlna) * smoothstep(1.5, 0.1, dal) * (1.0 - uNoc * 0.7);
    if (novy > 0.0) {                                        // vlnky naklánějí hladinu, ta zrcadlí oblohu a proti slunci se třpytí
      vec3 v1 = texture(uPovrchy, vec3(q * 0.13 + uCas * vec2(0.012, 0.021), 0.0)).rgb, v2 = texture(uPovrchy, vec3(q.yx * 0.31 - uCas * vec2(0.027, 0.014), 0.0)).rgb, v3 = texture(uPovrchy, vec3(q * 0.021 + uCas * 0.0023, 0.0)).rgb;
      naklon = ((v1.gb + v2.gb - 1.0) * 1.3 + (v3.gb - 0.5) * 0.7) * novy * smoothstep(9.0, 0.4, dal); skloM = novy; voda = 1.0; bool bazen = vColor.b > 0.5 && vColor.r < 0.09;
      vec3 nova = bazen ? diffuseColor.rgb * (0.78 + 0.5 * smoothstep(0.03, 0.0, abs(v1.r + v2.r - 1.0)) * smoothstep(0.3, 0.02, dal)) : mix(vec3(0.035, 0.075, 0.06), uObloha * 0.35, 0.3) * (0.8 + 0.5 * (v1.r + v2.r - 0.5));
      diffuseColor.rgb = mix(stara, nova, novy);
    } else diffuseColor.rgb = stara;
  } else if (a < 0.5) {                                      // dlažba
    vec2 q = vSvet.xz * 1.6; q.x += step(1.0, mod(q.y, 2.0)) * 0.5; vec2 f = abs(fract(q) - 0.5);
    float k = smoothstep(0.35, 0.08, dal) * stary;
    diffuseColor.rgb *= 1.0 + k * (0.09 * (nah(floor(q)) - 0.5) - 0.1 * smoothstep(0.44, 0.48, max(f.x, f.y)));
  } else if (a < 0.8) diffuseColor.rgb *= 1.0 + 0.1 * stary * (nah(floor(vSvet.xz * 5.0)) - 0.5) * smoothstep(0.25, 0.05, dal);
`;

// Kresba materiálu podle barvy věci: šedá = kámen nebo beton, hnědá = dřevo, ostatní = natřený povrch
const MATERIAL = /* glsl */`
  if (novy > 0.0 && vColor.a > 0.95) {
    vec2 q = naStene(); vec3 c = diffuseColor.rgb; float nej = max(c.r, max(c.g, c.b)), sat = (nej - min(c.r, min(c.g, c.b))) / max(nej, 0.001), blizko = smoothstep(0.03, 0.004, fwidth(q.x) + fwidth(q.y));
    if (sat < 0.38 && nej > 0.12) diffuseColor.rgb *= mix(1.0, povrch(q / 0.9, 7.0, 0.6), 0.75);
    else if (c.r > c.g * 1.25 && c.g > c.b * 1.15 && nej < 0.55) { float l = sin((q.y + 0.004 * sin(q.x * 9.0)) * 260.0 + 3.0 * sin(q.x * 2.3)); diffuseColor.rgb *= povrch(q.yx * vec2(1.6, 0.35), 6.0, 0.25) * 0.35 + 0.68 + 0.05 * l * blizko; }
    else diffuseColor.rgb *= mix(1.0, povrch(q / 1.3, 0.0, 0.35), 0.5);
    diffuseColor.rgb *= 1.0 + 0.09 * skvrny(q * 0.11);
  }`;

// Vnitřky: dřevo má léta, dlaždice jsou každá trochu jiná a lesknou se, na zdi je jemná omítka
const UVNITR_VECI = /* glsl */`
  if (vColor.a < 0.95 && vColor.a > 0.5) skloM = vColor.a < 0.86 ? 1.0 : 0.42;
  else if (novy > 0.0 && vColor.a > 0.95) {
    vec2 q = naStene(); vec3 c = diffuseColor.rgb; float nej = max(c.r, max(c.g, c.b)), sat = (nej - min(c.r, min(c.g, c.b))) / max(nej, 0.001), blizko = smoothstep(0.02, 0.003, fwidth(q.x) + fwidth(q.y));
    if (c.r > c.g * 1.25 && c.g > c.b * 1.15 && nej < 0.62) { diffuseColor.rgb *= (povrch(q.yx * vec2(1.5, 0.32) + floor(vSvet.y * 1.3) * 0.37, 6.0, 0.16) * 0.42 + 0.6) * (1.0 + 0.06 * blizko * sin((q.y + 0.006 * sin(q.x * 7.0)) * 210.0 + 3.0 * sin(q.x * 2.1))); lesk = 0.22; }
    else if (sat < 0.12 && nej > 0.12 && nej < 0.42) lesk = 0.45;                 // kov
    else { diffuseColor.rgb *= mix(1.0, povrch(q / 0.8, 0.0, 0.18), 0.28); lesk = 0.12; }
  }`;
const UVNITR_STENA = /* glsl */`
  if (novy > 0.0) { vec2 q = naStene(); float dole = step(vSvet.y - uPokoj.y, 1.05); diffuseColor.rgb *= mix(1.0, povrch(q / 1.5, 0.0, 0.3 - 0.18 * dole), 0.55 - 0.3 * dole) * (1.0 + 0.035 * skvrny(q * 0.16)); lesk = 0.05 + 0.13 * dole; }`;
const UVNITR_PODLAHA = /* glsl */`
  if (novy > 0.0) {
    vec2 q = vSvet.xz - uPokoj.xz + uPokojM; float i = floor(q.x / uPrkno);
    if (uPrkno < 0.9) { float j = nah(vec2(i, 3.0)), usek = floor((q.y + j * 2.4) / 2.4), kus = nah(vec2(i, usek + 7.0)); vec2 f = abs(fract(vec2(q.y + j * 2.4, 0.0) / 2.4) - 0.5); diffuseColor.rgb *= (povrch(vec2(q.x * 1.7 + kus * 5.0, q.y * 0.3 + kus * 3.0), 6.0, 0.14) * 0.4 + 0.62) * (0.88 + 0.24 * kus) * (1.0 - 0.45 * smoothstep(0.4965, 0.499, f.x)); lesk = 0.3; }
    else { float kus = nah(vec2(i, floor(q.y) + 11.0)); diffuseColor.rgb *= mix(1.0, povrch(q / 1.1 + kus * 4.0, 7.0, 0.1), 0.35) * (0.94 + 0.12 * kus); lesk = 0.5; }
  }`;

export function ocaruj(m: THREE.Material, druh: Druh) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, spolecne, m.userData.uniformy);
    let v = HLAVICKA_V + s.vertexShader, f = HLAVICKA_F + s.fragmentShader;
    v = v.replace('#include <project_vertex>', `#include <project_vertex>
      vSvet = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
    // Barvy jsou uložené jako na obrazovce, grafická karta počítá s „lineárními“. Tady se převedou.
    if (druh !== 'bezne' && druh !== 'listi') v = v.replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb = pow(vColor.rgb, vec3(2.2));');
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
      v = v.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(normal.x * cos(uhel) + normal.z * sin(uhel), normal.y, normal.z * cos(uhel) - normal.x * sin(uhel));');
      v = v.replace('vColor.rgb = pow(', 'vColor.rgb *= 1.0 - uVitr * 0.24 * fract(misto.x * 7.31 + misto.z * 3.17);\nvColor.rgb = pow(');
      f = 'uniform float uKoruna;\n' + f.replace('#include <color_fragment>', '#include <color_fragment>\nif (uKoruna > 0.5) vyrez(1.7);        // koruna stromu nesmí zakrýt hráče\nif (vColor.a < 0.5) sviti = uNoc; else if (uKoruna < 0.5 && vColor.a < 0.95) skloM = vColor.a < 0.86 ? 1.0 : 0.42;');
    }
    if (druh === 'pevne') f = f.replace('#include <color_fragment>', `#include <color_fragment>\n${MATERIAL}`);
    if (druh === 'dil' || druh === 'pevne') f = f.replace('#include <color_fragment>', '#include <color_fragment>\nif (vColor.a < 0.5) sviti = uNoc; else if (vColor.a < 0.95) skloM = vColor.a < 0.86 ? 1.0 : 0.42;      // sklo a lak se lesknou');
    if (druh === 'lide') v = '#define S_NORMALOU\n' + LIDE_V + v.replace('#include <begin_vertex>', LIDE_BOD).replace('vColor.rgb = pow(', 'vColor.rgb *= udel.y < 0.5 ? bKuze : udel.y < 1.5 ? bVrch : udel.y < 2.5 ? (udel.x > 0.5 && mod(floor(varianta / 4.0 + 0.01), 2.0) > 0.5 ? bKuze : bSpodek) : udel.y < 3.5 ? bVlasy : vec3(1.0);\nvColor.rgb = pow(');
    if (druh === 'veci' || druh === 'stena' || druh === 'podlaha') f = f.replace('#include <color_fragment>', `#include <color_fragment>\n${{ veci: UVNITR_VECI, stena: UVNITR_STENA, podlaha: UVNITR_PODLAHA }[druh]}`).replace('varying vec3 vSvet;', 'varying vec3 vSvet; uniform float uPrkno;');
    if (druh !== 'bezne') f = f.replace('#include <color_fragment>', `#include <color_fragment>\nnovy = ${druh === 'veci' || druh === 'stena' || druh === 'podlaha' ? 'uNovyVsude' : 'uNovy'};`);
    s.vertexShader = v; s.fragmentShader = `#define MIN_VYSKA ${druh === 'mesto' ? '0.0' : '1.6'}\n` + f.replace('#include <normal_fragment_maps>', NEROVNOSTI).replace('#include <opaque_fragment>', KONEC_F);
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

// Chodci: jeden panáček nakreslený najednou na mnoha místech. Klouby (kyčel, koleno, rameno, loket) ohýbá grafická karta.
// udel = (která část těla, která barva, jen pro koho), stav = (fáze kroku, rozkyv, ruce nahoru, přemet)
export const LIDE_V = `attribute vec4 misto; attribute float uhel, varianta; attribute vec3 udel; attribute vec4 stav; uniform float uCas;
attribute vec3 bKuze, bVrch, bSpodek, bVlasy;
void ohni(inout vec3 p, inout vec3 n, float u, float y) { float s = sin(u), c = cos(u); p.y -= y; p = vec3(p.x, p.y * c - p.z * s + y, p.y * s + p.z * c); n = vec3(n.x, n.y * c - n.z * s, n.y * s + n.z * c); }\n`;
export const LIDE_BOD = /* glsl */`
  vec3 q = position, nn = vec3(0.0, 1.0, 0.0);
  #ifdef S_NORMALOU
    nn = normal;
  #endif
  float kyv = sin(stav.x) * stav.y; if (udel.z > 0.5 && mod(floor(varianta / exp2(udel.z - 1.0) + 0.01), 2.0) < 0.5) q = vec3(0.0, 1.0, 0.0);
  if (udel.x > 4.5) q.y = 1.72 + (q.y - 1.72) * (1.0 - 0.92 * step(0.965, fract(uCas * 0.27 + uhel * 0.13 + varianta * 0.37)));      // mrknutí
  else if (udel.x > 2.5) {
    float s = udel.x < 3.5 ? -1.0 : 1.0, mava = stav.z < 0.0 ? 1.0 : 0.0; ohni(q, nn, (0.18 + stav.y * 0.5 + s * kyv * 0.4 + max(0.0, stav.z) * 0.4) * (1.0 - mava * step(0.0, s) * 0.5) * smoothstep(1.24, 1.12, q.y), 1.18);
    ohni(q, nn, s * kyv * 0.9 + (mava > 0.5 ? (s > 0.0 ? -stav.z * 2.6 : 0.0) : stav.z * 2.5), 1.42); q.x += s * 0.05 * max(0.0, 1.42 - q.y);
  } else if (udel.x > 0.5) {
    float f = stav.x + (udel.x < 1.5 ? 0.0 : 3.14159), z = max(0.0, stav.z); ohni(q, nn, (0.1 + 0.25 * sin(f)) * stav.y * smoothstep(0.14, 0.08, q.y), 0.1);
    ohni(q, nn, -(0.05 + stav.y * (0.25 + 1.5 * pow(max(0.0, cos(f + 0.25)), 1.4)) + z * 0.8) * smoothstep(0.53, 0.39, q.y), 0.46); ohni(q, nn, sin(f) * stav.y + z * (udel.x < 1.5 ? 0.9 : -0.3), 0.84);
  } else { float t = kyv * 0.18 * smoothstep(0.8, 1.4, q.y) * step(q.y, 1.5); float c = cos(t), s = sin(t); q.xz = vec2(q.x * c + q.z * s, q.z * c - q.x * s); }
  if (udel.x > 3.5 && udel.x < 4.5 && stav.z < -0.9) q.x += (0.5 + sin(stav.x) * 0.5) * max(0.0, q.y - 1.42) * 0.7;      // zamávání jednou rukou
  q.y += abs(cos(stav.x)) * 0.045 * min(1.0, stav.y * 2.0) - 0.02 * min(1.0, stav.y * 2.0);
  ohni(q, nn, stav.w, 0.9); q *= misto.w; float us = sin(uhel), uc = cos(uhel); nn = vec3(nn.x * uc + nn.z * us, nn.y, nn.z * uc - nn.x * us);
  #ifdef S_NORMALOU
    vNormal = normalize(normalMatrix * nn);
  #endif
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

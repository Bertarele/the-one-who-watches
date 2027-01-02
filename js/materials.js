// Texturas procedurais, materiais e as lâmpadas da casa.
import * as THREE from 'three';
import { BLOCOS } from '../shared/house.js';
import { noise, fbm, h2, mix, sm, calcula, DEFS } from './texturas.js';
export { noise, fbm };

const imagem = (size, aniso, srgb, larg = 1) => { const c = document.createElement('canvas'); c.width = size * larg; c.height = size; const x = new THREE.CanvasTexture(c); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = aniso; if (srgb) x.colorSpace = THREE.SRGBColorSpace; return x; };
const grava = (l, q) => l.forEach((x, i) => { const { width: n, height: m } = x.image; x.image.getContext('2d').putImageData(new ImageData(q[i], n, m), 0, 0); x.needsUpdate = true; });
const trio = (size, aniso = 8, larg = 1) => [imagem(size, aniso, true, larg), imagem(size, aniso, false, larg), imagem(size, aniso, false, larg)];
export function paint(size, fn, d, aniso = 8) { const l = trio(size, aniso); grava(l, calcula(size, fn, d)); return { map: l[0], normal: l[1], orm: l[2] }; }
// as texturas grandes são feitas em paralelo; sem isso, a casa demora o dobro para abrir
const fila = [], espera = new Map(), livres = []; let quantos = 0, avisa = null;
const feita = (n, q) => { const l = espera.get(n); if (!l) return; espera.delete(n); grava(l, q); if (!espera.size) avisa?.(); };
const aqui = (n) => feita(n, calcula(DEFS[n].px || 512, DEFS[n].f, DEFS[n]));
function anda() {
  while (fila.length) {
    let w = livres.pop();
    if (!w) {
      if (quantos >= Math.min(8, Math.max(1, (navigator.hardwareConcurrency || 4) - 1))) return;
      try { w = new Worker(new URL('./fabrica.js', import.meta.url), { type: 'module' }); } catch { while (fila.length) aqui(fila.shift()); return; }
      quantos++; w.onmessage = ({ data: [n, q] }) => { w.n = null; feita(n, q); if (fila.length) { livres.push(w); anda(); } else w.terminate(); };
      w.onerror = () => { const n = w.n; w.terminate(); if (n) aqui(n); while (fila.length) aqui(fila.shift()); };
    }
    w.n = fila.shift(); w.postMessage(w.n);
  }
}
export const prontas = () => new Promise((r) => { if (espera.size) avisa = r; else r(); });

// ruído contínuo para poças, névoa e reflexos: R e G = manchas, BA = inclinação de pequenas ondas
export const noiseTex = () => {
  const s = 256, d = new Uint8Array(s * s * 4), w = new Float32Array(s * s), M = s - 1;
  for (let y = 0, i = 0; y < s; y++) for (let x = 0; x < s; x++, i++) { const u = x / s, v = y / s; w[i] = fbm(u, v, 8, 3); d[i * 4] = Math.min(255, Math.max(0, (fbm(u, v, 4, 5) - 0.5) * 1.9 + 0.5) * 255); d[i * 4 + 1] = Math.min(255, Math.max(0, (fbm(u + 0.5, v + 0.2, 7, 4) - 0.5) * 1.9 + 0.5) * 255); }
  for (let y = 0, i = 0; y < s; y++) for (let x = 0; x < s; x++, i++) { const q = (a, b) => w[(b & M) * s + (a & M)]; d[i * 4 + 2] = Math.min(255, Math.max(0, 0.5 + (q(x - 1, y) - q(x + 1, y)) * 6) * 255); d[i * 4 + 3] = Math.min(255, Math.max(0, 0.5 + (q(x, y - 1) - q(x, y + 1)) * 6) * 255); }
  const t = new THREE.DataTexture(d, s, s); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
};
const tapetes = [
  ['#4a1512', '#8a6a3a', '#1d1a22'], ['#3a1a14', '#6e4a2c', '#17120f'], ['#26202e', '#7a5a34', '#4a1a1a'], ['#29323d', '#6d7280', '#1a1c22'], ['#6a3f4a', '#c9a58e', '#3b2430'],
];

// ------------------------------------------------------------ lâmpadas com paredes
// Cada lâmpada ilumina só o próprio cômodo e o que passa pelas aberturas dele.
export const MAX_LAMPS = 10, OPENINGS = 4;
export const U = {
  uLP: { value: Array.from({ length: MAX_LAMPS }, () => new THREE.Vector4(0, -99, 0, 0.001)) },
  uLC: { value: Array.from({ length: MAX_LAMPS }, () => new THREE.Vector3()) },
  uL0: { value: Array.from({ length: MAX_LAMPS }, () => new THREE.Vector3()) },
  uL1: { value: Array.from({ length: MAX_LAMPS }, () => new THREE.Vector3()) },
  uLO: { value: Array.from({ length: MAX_LAMPS * OPENINGS }, () => new THREE.Vector4(-1, 0, 0, 0)) },
  uAmb: { value: new THREE.Color(0.010, 0.012, 0.018) },
  uTime: { value: 0 },
  // céu lá fora: direção e cor da lua (ou do sol), mapa de sombra dela e claridade do ar
  uMD: { value: new THREE.Vector3(-0.42, 0.62, -0.66).normalize() }, uMC: { value: new THREE.Color(0.3, 0.4, 0.58) }, uMA: { value: new THREE.Color(0.030, 0.042, 0.066) }, uMM: { value: new THREE.Matrix4() }, uMS: { value: null },
  // luar (ou sol) que entra pelas janelas: centro + meia largura, direção + meia altura, eixo, limites do cômodo
  uWP: { value: Array.from({ length: 3 }, () => new THREE.Vector4(0, -99, 0, 0)) }, uWD: { value: Array.from({ length: 3 }, () => new THREE.Vector4(0, 1, 0, 0)) }, uWN: { value: [0, 0, 0] },
  uW0: { value: Array.from({ length: 3 }, () => new THREE.Vector3(0, -99, 0)) }, uW1: { value: Array.from({ length: 3 }, () => new THREE.Vector3(0, -98, 0)) }, uWC: { value: new THREE.Color(0.2, 0.3, 0.46) },
  // lanternas: posição + alcance, direção + cosseno de fora, cor × intensidade
  uSP: { value: Array.from({ length: 3 }, () => new THREE.Vector4(0, -99, 0, 1)) }, uSD: { value: Array.from({ length: 3 }, () => new THREE.Vector4(0, 0, -1, 0.9)) }, uSC: { value: Array.from({ length: 3 }, () => new THREE.Vector3()) },
};

// usado pelos materiais, pela névoa e pela poeira
export const LUZ = `
uniform vec3 uMD, uMC, uMA; uniform mat4 uMM; uniform sampler2D uMS;
// 1 = ao ar livre, 0 = dentro de algum bloco da casa
float fora(vec3 p) {
  if (p.y < -0.12) return 0.0;
${BLOCOS.filter((b) => b[1] < 6).map((b) => `  if (p.x > ${b[0].toFixed(2)} && p.x < ${b[3].toFixed(2)} && p.y < ${b[4].toFixed(2)} && p.z > ${b[2].toFixed(2)} && p.z < ${b[5].toFixed(2)}) return 0.0;`).join('\n')}
  if (p.x > 0.0 && p.x < 10.0 && p.z > 0.0 && p.z < 12.0 && p.y < 10.02 - abs(p.x - 5.0) * 0.376) return 0.0;
  return 1.0;
}
float lua(vec3 p, bool macio) {
  vec3 q = (uMM * vec4(p, 1.0)).xyz; if (any(lessThan(q, vec3(0.0))) || any(greaterThan(q, vec3(1.0)))) return 1.0;
  float z = q.z - 0.0011; if (!macio) return step(z, textureLod(uMS, q.xy, 0.0).r);
  float s = 0.0; for (int i = 0; i < 5; i++) { vec2 o = i == 0 ? vec2(0.0) : (i < 3 ? vec2(float(i) * 2.0 - 3.0, 0.45) : vec2(-0.45, float(i) * 2.0 - 7.0)); s += step(z, textureLod(uMS, q.xy + o / 1500.0, 0.0).r); } return s * 0.2;
}
uniform vec4 uLP[${MAX_LAMPS}]; uniform vec3 uLC[${MAX_LAMPS}]; uniform vec3 uL0[${MAX_LAMPS}]; uniform vec3 uL1[${MAX_LAMPS}];
uniform vec4 uLO[${MAX_LAMPS * OPENINGS}]; uniform vec3 uAmb;
float lampVis(int i, vec3 f, vec3 p) {
  vec3 a = uL0[i], b = uL1[i];
  if (all(greaterThan(f, a - vec3(0.0, 0.09, 0.0))) && all(lessThan(f, b + vec3(0.0, 0.005, 0.0)))) return 1.0; // até o meio da parede: rodapé, batente e porta do outro lado não pegam esta luz
  vec3 d = f - p;
  vec3 t3 = vec3(d.x > 0.0 ? (b.x - p.x) / d.x : (a.x - p.x) / d.x, d.y > 0.0 ? (b.y - p.y) / d.y : (a.y - p.y) / d.y, d.z > 0.0 ? (b.z - p.z) / d.z : (a.z - p.z) / d.z);
  float t = min(t3.x, min(t3.y, t3.z));
  if (t3.y <= t) return 0.0;
  vec3 q = p + d * t;
  float side = t3.x <= t ? (d.x > 0.0 ? 1.0 : 0.0) : (d.z > 0.0 ? 3.0 : 2.0);
  float lat = side < 1.5 ? q.z : q.x;
  float v = 0.0, soft = 0.03 + 0.10 * (1.0 - t);
  for (int k = 0; k < ${OPENINGS}; k++) {
    vec4 o = uLO[i * ${OPENINGS} + k];
    if (abs(o.x - side) > 0.1) continue;
    v = max(v, smoothstep(soft, -soft, abs(lat - o.y) - o.z) * smoothstep(soft, -soft, q.y - o.w));
  }
  return v;
}
uniform vec4 uWP[3], uWD[3]; uniform float uWN[3]; uniform vec3 uW0[3], uW1[3], uWC; uniform sampler2D uNz; uniform float uTime;
float janela(int i, vec3 p) {
  if (any(lessThan(p, uW0[i] - 0.1)) || any(greaterThan(p, uW1[i] + 0.1))) return 0.0;
  vec3 c = uWP[i].xyz, m = uWD[i].xyz; bool ax = uWN[i] > 0.5;
  float d = ax ? (c.z - p.z) / m.z : (c.x - p.x) / m.x; if (d < 0.0) return 0.0;
  vec3 q = p + m * d - c; float u = ax ? q.x : q.z, s = 0.012 + d * 0.028;
  float k = smoothstep(s, -s, abs(u) - uWP[i].w) * smoothstep(s, -s, abs(q.y) - uWD[i].w); if (k <= 0.0) return 0.0;
  float barra = uWN[i] > 1.5 ? 0.0 : min(1.0, 0.03 / s); k *= 1.0 - barra * (1.0 - smoothstep(0.0, 0.022 + s, abs(u))); k *= 1.0 - barra * (1.0 - smoothstep(0.0, 0.022 + s, abs(q.y - 0.08)));
  float g = textureLod(uNz, vec2(u * 0.42 + sin(uTime * 0.31 + q.y) * 0.012, q.y * 0.17 + 0.3), 0.0).g; return k * mix(1.0, smoothstep(0.36, 0.56, g), uWN[i] > 1.5 ? 0.0 : 0.62); // galhos
}`;
const FRAG_HEAD = 'varying vec3 vWP;\n' + LUZ;
// Luz das lâmpadas com o mesmo modelo físico (GGX) dos materiais.
const FRAG_LIGHT = `
{
  vec3 wn = transformDirectionByInverseViewMatrix(normal, viewMatrix);
  vec3 V = normalize(cameraPosition - vWP);
  vec3 alb = diffuseColor.rgb * (1.0 - metalnessFactor * 0.8), f0 = mix(vec3(0.04), diffuseColor.rgb, metalnessFactor);
  float oc = 1.0, nv = max(dot(wn, V), 0.001);
  #ifdef USE_AOMAP
    oc = texture2D(aoMap, vAoMapUv).r;
  #endif
  for (int i = 0; i < ${MAX_LAMPS}; i++) {
    vec3 L = uLP[i].xyz - vWP; float d = length(L), r = uLP[i].w;
    if (d > r) continue;
    float w = 1.0 - (d / r) * (d / r);
    float att = w * w / (0.35 + d * d);
    L /= d;
    float nl = dot(wn, L);
    float dif = max(0.0, nl * 0.85 + 0.15);
    if (dif <= 0.0) continue;
    float vis = lampVis(i, vWP + wn * 0.02, uLP[i].xyz);
    if (vis <= 0.0) continue;
    reflectedLight.directDiffuse += uLC[i] * att * vis * dif * alb * mix(1.0, oc, 0.75);
    if (nl <= 0.0) continue;
    vec3 H = normalize(L + V); float nh = max(dot(wn, H), 0.0), vh = max(dot(V, H), 0.0);
    float a = max(material.roughness * material.roughness, 0.004); a = min(1.0, a + 0.03 / d); // o tamanho da lâmpada abre o brilho
    float q = nh * nh * (a * a - 1.0) + 1.0, D = a * a / (q * q), G = 0.5 / mix(2.0 * nl * nv, nl + nv, a);
    vec3 F = f0 + (1.0 - f0) * pow(1.0 - vh, 5.0);
    reflectedLight.directSpecular += uLC[i] * att * vis * nl * min(D * G, 60.0) * F * oc;
  }
  for (int i = 0; i < 3; i++) {
    float nl = dot(wn, uWD[i].xyz); if (nl <= 0.0) continue; float k = janela(i, vWP + wn * 0.02); if (k <= 0.0) continue;
    vec3 H = normalize(uWD[i].xyz + V); float a = max(material.roughness * material.roughness, 0.02), nh = max(dot(wn, H), 0.0), q = nh * nh * (a * a - 1.0) + 1.0;
    reflectedLight.directDiffuse += uWC * k * nl * alb; reflectedLight.directSpecular += uWC * k * nl * min(a * a / (q * q) * 0.25 / mix(nl * nv, 0.5 * (nl + nv), a), 20.0) * f0;
  }
  if (fora(vWP + wn * 0.03) > 0.5) {
    float nl = dot(wn, uMD); reflectedLight.indirectDiffuse += uMA * alb * (0.6 + 0.4 * wn.y) * oc;
    if (nl > 0.0) { float k = lua(vWP + wn * 0.05, true); if (k > 0.0) { vec3 H = normalize(uMD + V); float a = max(material.roughness * material.roughness, 0.02), nh = max(dot(wn, H), 0.0), q = nh * nh * (a * a - 1.0) + 1.0; reflectedLight.directDiffuse += uMC * k * nl * alb; reflectedLight.directSpecular += uMC * k * nl * min(a * a / (q * q) * 0.25 / mix(nl * nv, 0.5 * (nl + nv), a), 20.0) * f0; } }
  }
  reflectedLight.indirectDiffuse += uAmb * alb * (0.7 + 0.3 * wn.y);
}`;

// ------------------------------------------------------------ água no chão
// Goteiras: ondas que se abrem na poça a cada gota. O mesmo cálculo serve ao reflexo (post.js).
export const DRIPS = 6;
U.uDrip = { value: Array.from({ length: DRIPS }, () => new THREE.Vector4(0, -99, 0, 9)) };
U.uWetK = { value: 1 };
U.uNz = { value: null };
export const RIPPLE = `
uniform vec4 uDrip[${DRIPS}]; uniform float uWetK;
vec2 ripple(vec3 p) {
  vec2 g = (texture2D(uNz, p.xz * 0.9 + uTime * vec2(0.011, 0.007)).ba - 0.5) * 0.05;
  for (int i = 0; i < ${DRIPS}; i++) {
    vec3 q = p - uDrip[i].xyz; float d = length(q.xz);
    if (abs(q.y) > 0.3 || d > 1.5) continue;
    for (int k = 0; k < 2; k++) { float a = uDrip[i].w + float(k) * 0.16, e = d - a * 0.5; g += q.xz / max(d, 0.02) * sin(e * 70.0) * exp(-e * e * 130.0) * exp(-a * 2.2) * 0.32; }
  }
  return g;
}`;
const WET_FRAG = `
float wetR = 0.0;
#ifdef USE_WET
{
  vec4 z1 = texture2D(uNz, vWP.xz * 0.13), z2 = texture2D(uNz, vWP.xz * 0.47 + 0.3);
  float n = z1.r * 0.68 + z2.r * 0.32 + (roughnessFactor - 0.6) * 0.04, k = vWet * uWetK;
  for (int i = 0; i < ${DRIPS}; i++) { vec3 q = vWP - uDrip[i].xyz; if (abs(q.y) < 0.3) n += 0.42 * exp(-dot(q.xz, q.xz) * 1.5) * step(0.001, k); }
  float th = 1.0 - k, pu = k > 0.0 ? smoothstep(th, th + 0.05, n) : 0.0, mo = k > 0.0 ? smoothstep(th - 0.2, th + 0.04, n) : 0.0;
  vec3 up = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
  float face = smoothstep(0.8, 0.95, dot(normal, up) + 0.15);
  pu *= face; mo *= face;
  diffuseColor.rgb *= mix(1.0, 0.5, mo) * mix(1.0, 0.55, pu); roughnessFactor = mix(roughnessFactor, 0.3, mo * 0.7); roughnessFactor = mix(roughnessFactor, 0.035, pu); metalnessFactor *= 1.0 - pu;
  if (pu > 0.0) { vec2 g = ripple(vWP); normal = normalize(mix(normal, normalize((viewMatrix * vec4(-g.x, 1.0, -g.y, 0.0)).xyz), pu)); }
  float gloss = 1.0 - roughnessFactor; wetR = max(pu, max(mo * 0.35, gloss * gloss * 0.1) * face);
}
#endif
`;

// ------------------------------------------------------------ relevo, quinas gastas e manchas
// RELEVO: fundura, em metros, entre o ponto mais alto e o mais baixo da textura. De perto, a junta do tijolo afunda e o reboco que sobrou fica à frente dele
export const RELEVO = { paredeVelha: 0.036, tijolo: 0.016, tabua: 0.01, fachada: 0.015, telha: 0.02, terra: 0.03, casca: 0.022 };
// GASTO: a cor que aparece onde a quina perdeu o verniz ou a tinta, e quanto aparece
const GASTO = { movel: [[0.3, 0.2, 0.115], 0.75], madeira: [[0.27, 0.18, 0.1], 0.7], tabua: [[0.24, 0.18, 0.115], 0.6], liso: [[0.02, 0.012, 0.006], 0.8], metal: [[0.3, 0.26, 0.21], 0.45] };
// MANCHA: paredes e tetos ganham manchas grandes que seguem de uma parede à outra, projetadas pelo mundo e não pelo desenho que se repete
const MANCHA = ['papelVerde', 'papelBege', 'papelVinho', 'papelAzul', 'papelRosa', 'reboco', 'teto', 'concreto'];
U.uRelK = { value: 1 };
const REL_PARS = `
#ifdef USE_RELEVO
uniform float uRel, uRelK; vec2 pUv, pDx, pDy;
#define tx(t) textureGrad(t, pUv, pDx, pDy)
void relevo() {
  pUv = vMapUv; pDx = dFdx(vMapUv); pDy = dFdy(vMapUv); vec3 D = cameraPosition - vWP, dp1 = dFdx(vWP), dp2 = dFdy(vWP); float d = length(D), f = uRelK * smoothstep(5.0, 2.4, d); if (f <= 0.0) return;
  vec3 N = transformDirectionByInverseViewMatrix(normalize(vNormal), viewMatrix), V = D / d; float nv = dot(N, V); if (nv < 0.0) { N = -N; nv = -nv; }
  vec3 a = cross(dp2, N), b = cross(N, dp1); float det = dot(dp1, a); if (abs(det) < 1e-12) return;
  vec3 S = (N * nv - V) * (uRel * f / max(nv, 0.24)); vec2 st = vec2(dot(a, S) * pDx.x + dot(b, S) * pDy.x, dot(a, S) * pDx.y + dot(b, S) * pDy.y) / det;
  float n = floor(mix(18.0, 7.0, nv)), dh = 1.0 / n, z = 1.0, ha = 1.0, za = 1.0; vec2 u = pUv, ua = u;
  for (int i = 0; i < 18; i++) { float h = textureGrad(roughnessMap, u, pDx, pDy).b; if (h >= z || z <= 0.0) { float q = za - ha, w = h - z; u = mix(ua, u, q + w > 0.0001 ? clamp(q / (q + w), 0.0, 1.0) : 1.0); break; } ha = h; za = z; ua = u; z -= dh; u += st * dh; }
  pUv = u;
}
#endif
#ifdef USE_QUINA
varying vec3 vQ; flat varying vec3 vQh; uniform vec3 uGasto; uniform float uGastoK, uEsc;
#endif
#ifdef USE_FIOS
uniform vec4 uSP[3], uSD[3]; uniform vec3 uSC[3]; uniform float uFioK;
// na cabeça dela, pele e cabelo dividem a mesma pintura: isto diz onde é cabelo
float cabelo(vec2 u) {
  #ifdef USE_FIOS_PELE
    float v = u.y; if (v < 0.12) return 1.0; if (v < 0.53) { float e = mix(0.37, 0.205, (v - 0.12) / 0.4), d = v < 0.33 ? mix(0.63, 0.71, (v - 0.12) / 0.21) : mix(0.71, 0.88, (v - 0.33) / 0.18); return max(smoothstep(e, e - 0.02, u.x), smoothstep(d, d + 0.02, u.x)); }
    if (v < 0.64) return 0.0; return v < 0.86 ? step(mix(0.115, 0.22, (v - 0.64) / 0.22), u.x) : step(0.335, u.x);
  #else
    return 1.0;
  #endif
}
#endif
`;
const GASTO_FRAG = `
#ifdef USE_SECO
// cabelo que não vê água faz tempo: fosco, com os fios separados, poeira presa em manchas e as pontas mais claras, queimadas
{ vec2 u = vMapUv; float w = cabelo(u), m = texture2D(uNz, u * 2.3 + 0.17).r, fio = smoothstep(0.002, 0.02, dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11))), po = smoothstep(0.42, 0.72, m); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * (0.55 + 0.9 * fio) + vec3(0.034, 0.029, 0.023) * fio * (0.35 + 0.9 * po), w); roughnessFactor = mix(roughnessFactor, 1.0, w); }
#endif
#ifdef USE_MANCHA
{ vec3 N = abs(transformDirectionByInverseViewMatrix(nonPerturbedNormal, viewMatrix)); vec2 p = N.x > 0.7 ? vWP.zy : N.z > 0.7 ? vWP.xy + 3.7 : vWP.xz + 8.1; float m = texture2D(uNz, p * vec2(0.115, 0.09)).r, q = texture2D(uNz, p * 0.31 + 0.4).g, alto = fract((vWP.y + 3.0) / 3.0);
  float k = 1.0 + (m - 0.5) * 0.42 + (q - 0.5) * 0.16; if (N.y < 0.5) k *= 1.0 - 0.3 * smoothstep(0.15, 0.0, alto - (q - 0.5) * 0.09) - 0.3 * smoothstep(0.84, 0.97, alto + (m - 0.5) * 0.12);
  diffuseColor.rgb *= k; }
#endif
#ifdef USE_QUINA
if (vQh.x > 0.0) {
  vec3 e = vQh - abs(vQ); float mi = min(e.x, min(e.y, e.z)), ma = max(e.x, max(e.y, e.z)), me = e.x + e.y + e.z - mi - ma, fino = min(vQh.x, min(vQh.y, vQh.z));
  float w = 0.0125 * smoothstep(0.002, 0.016, fino);
  if (me < w * 1.6) {
    vec2 p = vMapUv * uEsc; float n = (texture2D(uNz, p * 1.9).r + texture2D(uNz, p * 4.3 + 0.37).g) * 0.5, onde = texture2D(uNz, p * 0.83 + 0.13).r;
    float k = smoothstep(w * 0.62, w * 0.2, me + (0.5 - n) * w * 2.4 - 0.35 * w * smoothstep(0.06, 0.0, ma)) * smoothstep(0.5, 0.8, onde + 0.12 * smoothstep(0.06, 0.0, ma)) * uGastoK, l = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb * 1.9, uGasto, 0.5) * (0.6 + 0.6 * n), k); roughnessFactor = mix(roughnessFactor, 0.82, k * (1.0 - metalnessFactor)); }
}
#endif
`;
// o brilho do cabelo corre atravessado aos fios: dois anéis, um claro e outro com a cor do cabelo. Na outra Ashley quase não existe: o cabelo dela é seco e sujo (USE_SECO)
const FIOS_FRAG = `
#ifdef USE_FIOS
float cab = cabelo(vMapUv); if (cab > 0.0) {
  vec3 wn = transformDirectionByInverseViewMatrix(normal, viewMatrix), V = normalize(cameraPosition - vWP), T = normalize(vec3(0.0, 1.0, 0.0) - wn * wn.y * 0.9); float l0 = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)); cab *= smoothstep(0.2, 0.09, l0); float sh = clamp((l0 - 0.025) * 3.5, -0.08, 0.16);
  vec3 T1 = normalize(T + wn * (sh + 0.34)), T2 = normalize(T + wn * (sh + 0.14)), c2 = diffuseColor.rgb * 3.0, s = vec3(0.0);
  for (int i = 0; i < ${MAX_LAMPS} + 3; i++) {
    vec3 L, c; if (i < ${MAX_LAMPS}) { L = uLP[i].xyz - vWP; float d = length(L), r = uLP[i].w; if (d > r) continue; L /= d; float w = 1.0 - (d / r) * (d / r); w *= w / (0.35 + d * d); w *= lampVis(i, vWP + wn * 0.02, uLP[i].xyz); if (w <= 0.0) continue; c = uLC[i] * w * 2.5; }
    else { int j = i - ${MAX_LAMPS}; if (uSC[j].x <= 0.0) continue; L = uSP[j].xyz - vWP; float d = length(L), r = uSP[j].w; if (d > r) continue; L /= d; float co = uSD[j].w, e = smoothstep(co, mix(co, 1.0, 0.55), dot(-L, uSD[j].xyz)), w = 1.0 - (d / r) * (d / r); if (e <= 0.0) continue; c = uSC[j] * e * w * w / max(0.5, d * d) * 0.06; }
    vec3 H = normalize(L + V); float a = dot(T1, H), b = dot(T2, H), nl = smoothstep(-0.25, 0.5, dot(wn, L)); s += c * nl * (pow(max(0.0, 1.0 - a * a), 160.0) * 0.3 * vec3(0.8, 0.9, 1.0) + pow(max(0.0, 1.0 - b * b), 40.0) * 0.45 * c2);
  }
  reflectedLight.directSpecular += s * cab * uFioK;
}
#endif
`;

export function lit(material) {
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, material.userData.un);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;\n#ifdef USE_WET\nattribute float aWet; varying float vWet;\n#endif\n#ifdef USE_QUINA\nattribute vec3 aQ; varying vec3 vQ; flat varying vec3 vQh;\n#endif')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;\n#ifdef USE_WET\nvWet = aWet;\n#endif\n#ifdef USE_QUINA\nvQ = aQ * 4.0; vQh = abs(aQ) * 4.0;\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG_HEAD + '\n#ifdef USE_WET\nvarying float vWet;' + RIPPLE + '\n#endif')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + GASTO_FRAG + WET_FRAG)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + FRAG_LIGHT + (material.defines?.USE_FIOS === undefined ? '' : FIOS_FRAG))
      .replace('#include <clipping_planes_pars_fragment>', '#include <clipping_planes_pars_fragment>\n' + REL_PARS)
      // o alfa da imagem guarda quanto o ponto reflete (1 = nada)
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\n#ifdef OPAQUE\ngl_FragColor.a = 1.0 - clamp(wetR, 0.0, 1.0);\n#endif');
    // com relevo, cor, aspereza, inclinação e sombra são lidas no ponto onde o olhar bate de verdade
    if (material.defines?.USE_RELEVO !== undefined) { const C = THREE.ShaderChunk, t = (n, a, b) => { s.fragmentShader = s.fragmentShader.replace(`#include <${n}>`, C[n].replace(a, b)); }; t('map_fragment', 'texture2D( map, vMapUv )', 'tx( map )'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', C.normal_fragment_maps.replaceAll('texture2D( normalMap, vNormalMapUv )', 'tx( normalMap )')); t('roughnessmap_fragment', 'texture2D( roughnessMap, vRoughnessMapUv )', 'tx( roughnessMap )'); t('aomap_fragment', 'texture2D( aoMap, vAoMapUv )', 'tx( aoMap )'); s.fragmentShader = s.fragmentShader.replace('oc = texture2D(aoMap, vAoMapUv).r', 'oc = tx(aoMap).r').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nrelevo();'); }
  };
  material.customProgramCacheKey = () => 'lit';
  return material;
}

U.uNz.value = noiseTex();
const cache = {}, WET_MATS = ['madeira', 'ladrilho', 'tabua', 'concreto', 'terra', 'asfalto'];
export const LARG = Object.fromEntries(Object.entries(DEFS).filter(([, d]) => d.larg).map(([k, d]) => [k, d.larg]));
export const SCALE = Object.fromEntries(Object.entries(DEFS).map(([k, d]) => [k, d.s]));
export function mat(name) {
  if (cache[name]) return cache[name];
  const d = DEFS[name];
  const l = trio(d.px || 512, 8, d.larg), t = { map: l[0], normal: l[1], orm: l[2] }; espera.set(name, l); fila.push(name); anda();
  const m = lit(new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normal, roughnessMap: t.orm, metalnessMap: d.m ? t.orm : null, aoMap: t.orm, roughness: 1, metalness: d.m ? 1 : 0, vertexColors: true }));
  if (WET_MATS.includes(name)) m.defines.USE_WET = ''; const un = (m.userData.un = {});
  if (RELEVO[name]) { m.defines.USE_RELEVO = ''; un.uRel = { value: RELEVO[name] }; } if (MANCHA.includes(name)) m.defines.USE_MANCHA = '';
  if (GASTO[name]) { m.defines.USE_QUINA = ''; un.uGasto = { value: new THREE.Vector3(...GASTO[name][0]) }; un.uGastoK = { value: GASTO[name][1] }; un.uEsc = { value: d.s }; }
  m.name = name;
  return (cache[name] = m);
}
export const MAT_NAMES = Object.keys(DEFS);

export const simple = (color, o = {}) => lit(new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o }));
export const glow = (color, k = 1) => { const m = new THREE.MeshBasicMaterial({ color }); m.color.multiplyScalar(k); m.toneMapped = false; return m; };

// ------------------------------------------------------------ desenhos em canvas
export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
// a sujeira se repete a cada volta: calcula uma vez e reaproveita em todos os desenhos
let mancha = null; const manchar = () => { const S = new Float32Array(512 * 512); for (let y = 0, i = 0; y < 512; y++) for (let x = 0; x < 512; x++, i++) S[i] = fbm(x / 512, y / 512, 4, 5); return S; };
export function grime(g, w, h, a = 0.35, seed = 0) {
  const im = g.getImageData(0, 0, w, h), d = im.data, S = (mancha ||= manchar()), M = 511, ox = Math.floor(seed * 512);
  for (let y = 0, i = 0; y < h; y++) {
    const v = (y / h) * 512, j = Math.floor(v), fy = v - j, r0 = (j & M) << 9, r1 = ((j + 1) & M) << 9;
    for (let x = 0; x < w; x++, i += 4) {
      const u = (x / w) * 512, k = Math.floor(u), fx = u - k, c0 = (k + ox) & M, c1 = (c0 + 1) & M, n = (S[r0 | c0] * (1 - fx) + S[r0 | c1] * fx) * (1 - fy) + (S[r1 | c0] * (1 - fx) + S[r1 | c1] * fx) * fy;
      const l = 1 - a + n * a * 1.6 - a * 0.3 + (Math.random() - 0.5) * 0.05; d[i] *= l; d[i + 1] *= l * 0.99; d[i + 2] *= l * 0.95;
    }
  }
  g.putImageData(im, 0, 0);
}
// passadeira de corredor: um padrão que se repete no comprimento
export const passadeira = (n) => { const rt = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#5c2320'; c.fillRect(0, 0, w, h); c.fillStyle = '#2a1512'; c.fillRect(0, 0, 14, h); c.fillRect(w - 14, 0, 14, h); c.fillStyle = '#9a7a48'; c.fillRect(20, 0, 5, h); c.fillRect(w - 25, 0, 5, h); for (const [y, r, f] of [[128, 88, '#7d5a36'], [128, 70, '#3a1614'], [128, 40, '#8a6a42'], [128, 24, '#5c2320'], [0, 34, '#3a1614'], [256, 34, '#3a1614'], [0, 18, '#8a6a42'], [256, 18, '#8a6a42']]) { c.fillStyle = f; c.beginPath(); c.moveTo(128, y - r); c.lineTo(128 + r * 0.9, y); c.lineTo(128, y + r); c.lineTo(128 - r * 0.9, y); c.fill(); } for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(${i % 2 ? '10,6,4' : '170,140,110'},.07)`; c.fillRect((i * 97.3) % 256, (i * 41.7) % 256, 2, 1); } }); rt.wrapS = rt.wrapT = THREE.RepeatWrapping; rt.repeat.set(1, n); return rt; };
export const tapeteTex = (i) => canvasTex(512, 512, (g, w, h) => {
  const [a, b, c] = tapetes[i];
  g.fillStyle = a; g.fillRect(0, 0, w, h);
  g.strokeStyle = b; g.lineWidth = 7; g.strokeRect(24, 24, w - 48, h - 48); g.lineWidth = 3; g.strokeRect(44, 44, w - 88, h - 88);
  g.fillStyle = c; g.fillRect(56, 56, w - 112, h - 112);
  g.translate(w / 2, h / 2);
  for (let r = 0; r < 4; r++) for (let k = 0; k < 16; k++) {
    g.save(); g.rotate((k / 16) * Math.PI * 2); g.translate(0, 38 + r * 46);
    g.fillStyle = (k + r) % 2 ? a : b; g.globalAlpha = 0.85; g.beginPath(); g.ellipse(0, 0, 7 + r * 4, 20, 0, 0, 7); g.fill(); g.restore();
  }
  g.setTransform(1, 0, 0, 1, 0, 0); grime(g, w, h, 0.5, i * 0.1);
});

// Retratos: na segunda metade do jogo todos passam a encarar o jogador.
export function bilheteTex(text, o = {}) {
  return canvasTex(512, 640, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.beginPath(); g.moveTo(14, 20);
    for (let x = 14; x <= w - 14; x += 22) g.lineTo(x, 16 + h2(x, 3) * 9);
    for (let y = 20; y <= h - 14; y += 24) g.lineTo(w - 12 - h2(y, 5) * 8, y);
    for (let x = w - 14; x >= 14; x -= o.rasgado ? 14 : 22) g.lineTo(x, (o.rasgado ? h * 0.7 + h2(x, 9) * 46 - x * 0.12 : h - 16 - h2(x, 7) * 9));
    g.closePath(); g.save(); g.clip();
    g.fillStyle = '#cfc3a2'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(70,90,130,.18)'; g.lineWidth = 2; for (let y = 90; y < h; y += 46) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.fillStyle = o.cor || '#1c1712'; g.font = `${o.px || 54}px Reenie, cursive`; g.textBaseline = 'alphabetic';
    const tl = text.split('\n'), lg = Math.max(...tl.map((l) => g.measureText(l).width)); if (lg > w - 70) g.font = `${((o.px || 54) * (w - 70)) / lg}px Reenie, cursive`;
    tl.forEach((l, i) => { g.save(); g.translate(44 + h2(i, 4) * 10, 96 + i * 46); g.rotate((h2(i, 8) - 0.5) * 0.03); g.fillText(l, 0, 0); g.restore(); });
    grime(g, w, h, 0.32, 0.4); g.restore();
  });
}

export function escritaTex(text, cor = '#3d0906', w = 1024, h = 256, px = 150) {
  return canvasTex(w, h, (g) => {
    g.fillStyle = cor; g.font = `${px}px Reenie, cursive`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const ls = text.split('\n'), largo = Math.max(...ls.map((l) => g.measureText(l).width)); if (largo > w * 0.96) { px *= (w * 0.96) / largo; g.font = `${px}px Reenie, cursive`; }
    ls.forEach((l, i) => { for (let k = 0; k < 4; k++) g.fillText(l, w / 2 + (h2(k, i) - 0.5) * 5, h / 2 + (i - (ls.length - 1) / 2) * px * 0.72 + (h2(i, k) - 0.5) * 5); });
    const im = g.getImageData(0, 0, w, h).data;
    for (let k = 0; k < 90; k++) {
      const x = Math.floor(h2(k, 21) * w), y0 = Math.floor(h * 0.3 + h2(k, 22) * h * 0.4);
      if (im[(y0 * w + x) * 4 + 3] < 200) continue;
      const L = 14 + h2(k, 23) * h * 0.34; g.globalAlpha = 0.9; g.fillRect(x, y0, 2.5 + h2(k, 24) * 2, L); g.beginPath(); g.arc(x + 2, y0 + L, 3, 0, 7); g.fill();
    }
  });
}

// Corpo com esqueleto: uma pele contínua cujos vértices seguem até dois ossos ao mesmo tempo.
import * as THREE from 'three';
import { noise } from './materials.js';

const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const X = [1, 0, 0], Z = [0, 0, 1], Y = [0, 1, 0];

class Pele {
  constructor(ossos) { this.ix = Object.fromEntries(ossos.map((n, i) => [n, i])); this.P = []; this.U = []; this.C = []; this.I = []; this.si = []; this.sw = []; this.g = []; }
  material(i) { const n = this.I.length, u = this.g[this.g.length - 1]; if (u) u.count = n - u.start; this.g.push({ start: n, count: 0, materialIndex: i }); }
  // anéis: { c: centro, r: [raio em U, raio em W], w: [[osso, peso]…], f: ondulação(ângulo), k: cor }
  tubo(an, seg, o = {}) {
    const U = o.U || X, W = o.W || Z, b = this.P.length / 3, [ru, rv] = o.uv || [1, 1], u0 = o.u0 || 0, v0 = o.v0 || 0; let s = 0; const L = [0]; for (let i = 1; i < an.length; i++) { s += Math.hypot(...[0, 1, 2].map((k) => an[i].c[k] - an[i - 1].c[k])); L.push(s); }
    an.forEach((q, i) => { for (let j = 0; j <= seg; j++) { const a = (j / seg) * Math.PI * 2, m = q.f ? q.f(a) : 1, x = Math.cos(a) * q.r[0] * m, y = Math.sin(a) * q.r[1] * m; for (let k = 0; k < 3; k++) this.P.push(q.c[k] + U[k] * x + W[k] * y); this.U.push(u0 + (j / seg) * ru, v0 + (o.metros ? L[i] : L[i] / s) * rv); this.C.push(...(q.k || [1, 1, 1])); const w = q.w; this.si.push(this.ix[w[0][0]], w[1] ? this.ix[w[1][0]] : 0, 0, 0); this.sw.push(w[1] ? w[0][1] : 1, w[1] ? w[1][1] : 0, 0, 0); } });
    const d = [0, 1, 2].map((k) => an[an.length - 1].c[k] - an[0].c[k]), n = [U[1] * W[2] - U[2] * W[1], U[2] * W[0] - U[0] * W[2], U[0] * W[1] - U[1] * W[0]], inv = n[0] * d[0] + n[1] * d[1] + n[2] * d[2] < 0, t = (p, q, r) => (inv ? this.I.push(p, r, q) : this.I.push(p, q, r));
    for (let i = 0; i < an.length - 1; i++) for (let j = 0; j < seg; j++) { const a = b + i * (seg + 1) + j, c = a + seg + 1; t(a, a + 1, c + 1); t(a, c + 1, c); }
  }
  geometria() {
    this.material(0); this.g.pop(); const g = new THREE.BufferGeometry(), F = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); F('position', this.P, 3); F('uv', this.U, 2); F('color', this.C, 3); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); F('skinWeight', this.sw, 4); g.setIndex(this.I); for (const q of this.g) if (q.count) g.addGroup(q.start, q.count, q.materialIndex);
    // normais somadas por posição: a costura dos tubos some
    const P = this.P, N = new Float32Array(P.length), m = new Map(), key = (i) => `${Math.round(P[i * 3] * 2e4)},${Math.round(P[i * 3 + 1] * 2e4)},${Math.round(P[i * 3 + 2] * 2e4)}`, id = Array.from({ length: P.length / 3 }, (_, i) => { const k = key(i); if (!m.has(k)) m.set(k, m.size); return m.get(k); }), S = new Float32Array(m.size * 3);
    for (let i = 0; i < this.I.length; i += 3) { const [a, b, c] = [this.I[i] * 3, this.I[i + 1] * 3, this.I[i + 2] * 3], u = [0, 1, 2].map((k) => P[b + k] - P[a + k]), v = [0, 1, 2].map((k) => P[c + k] - P[a + k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const q of [a, b, c]) for (let k = 0; k < 3; k++) S[id[q / 3] * 3 + k] += n[k]; }
    for (let i = 0; i < id.length; i++) { const q = id[i] * 3, l = Math.hypot(S[q], S[q + 1], S[q + 2]) || 1; for (let k = 0; k < 3; k++) N[i * 3 + k] = S[q + k] / l; } g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); return g;
  }
}

const dedos = []; for (const n of ['L', 'R']) { for (let i = 0; i < 4; i++) dedos.push(`da${n}${i}`, `db${n}${i}`); dedos.push('po' + n); }
// cria os ossos dos dedos; os outros já vêm em J
export function ossosDaMao(J, k) {
  for (const n of ['L', 'R']) { const h = J['ha' + n], b = (nome, pai, x, y, z) => { const o = new THREE.Bone(); o.position.set(x, y, z); pai.add(o); return (J[nome] = o); }; for (let i = 0; i < 4; i++) { const a = b(`da${n}${i}`, h, 0, -0.074, -0.0255 + i * 0.017); b(`db${n}${i}`, a, 0, -0.036 * k, 0); } b('po' + n, h, 0, -0.028, 0.026); }
}

// mats: { pele, blusa, calca, sapato, vestido }
export function montar(root, J, o) {
  const { evil, k, km, mats, fem } = o, nomes = Object.keys(J), S = new Pele(nomes), lista = [], idx = {}; for (const n in mats) { idx[n] = lista.length; lista.push(mats[n]); }
  const e = evil ? 0 : 0.012, mistura = (y, j, l, cima, baixo) => { const t = ss(j + l, j - l, y); return t <= 0.001 ? [[cima, 1]] : t >= 0.999 ? [[baixo, 1]] : [[cima, 1 - t], [baixo, t]]; }, art = (t) => (evil ? [1 - 0.24 * t, 1 - 0.36 * t, 1 - 0.26 * t] : [1 - 0.03 * t, 1 - 0.1 * t, 1 - 0.1 * t]);
  const ruga = (y, s) => (a) => 1 + (evil ? 0 : 0.045 * (noise(a / 6.2832 + s, y * 2.1 + 0.5, 6, 34) - 0.5) * 2);

  // braços, do ombro ao punho
  const La = 0.27 * k, Lb = 0.245 * k, oy = 1.39, sx = evil ? 0.155 : fem ? 0.152 : 0.17, bf = fem ? 0.9 : 1;
  for (const [s, n] of [[1, 'L'], [-1, 'R']]) {
    S.material(evil ? idx.pele : idx.blusa); const x = s * sx, A = [[-0.05, 0.008], [-0.042, 0.026], [-0.022, 0.04], [0.01, 0.0445], [0.05, 0.0425], [0.1, 0.039], [0.15, 0.0365], [0.2, 0.033], [0.235, 0.0305], [0.258, 0.031], [0.275, 0.0315], [0.295, 0.031], [0.33, 0.033], [0.375, 0.031], [0.42, 0.0265], [0.465, 0.022], [0.495, 0.0195], [0.515, 0.0185]].map(([d, r]) => (fem && d < 0 ? [d * 0.72, r] : [d, r])), y = (d) => oy - d * k;
    const peso = (d) => (d < 0.06 ? mistura(-d, -0.005, 0.05, 'chest', 'sh' + n) : d < 0.4 ? mistura(-d, -0.27, 0.045, 'sh' + n, 'el' + n) : mistura(-d, -0.51, 0.018, 'el' + n, 'ha' + n));
    S.tubo(A.map(([d, r], i) => ({ c: [x, y(d), 0], r: i ? [(r * bf + e) * (d > 0.44 ? 0.86 : 1), (r * bf + e) * (d > 0.44 ? 1.12 : 1)] : [0.001, 0.001], w: peso(d), f: ruga(d, s), k: evil ? art(Math.exp(-(((d - 0.27) / 0.03) ** 2))) : undefined })), 16, { uv: [1, evil ? 1 : 1.1] });
    if (!evil) S.tubo([[0.5, 0.03], [0.505, 0.0345], [0.522, 0.0345], [0.527, 0.024]].map(([d, r]) => ({ c: [x, y(d), 0], r: [r, r], w: [['el' + n, 1]] })), 16, { uv: [1, 0.1] }); // punho
    // mão
    S.material(idx.pele); const hy = oy - La - Lb, H = 'ha' + n, m = (d) => mistura(-d, 0.004, 0.016, 'el' + n, H);
    S.tubo([[-0.02, 0.0165, 0.02], [0, 0.0155, 0.0215], [0.02, 0.0155, 0.028], [0.045, 0.0165, 0.0355], [0.066, 0.0145, 0.037], [0.08, 0.0105, 0.034], [0.086, 0.004, 0.026]].map(([d, a, b]) => ({ c: [x, hy - d, 0], r: [a, b], w: m(d), k: art(d > 0.06 ? 0.4 : 0) })), 16);
    for (let i = 0; i < 4; i++) { const z = -0.0255 + i * 0.017, l = 0.036 * km, l2 = (0.04 + (i === 1 || i === 2 ? 0.005 : 0)) * km, a = `da${n}${i}`, b = `db${n}${i}`, h0 = hy - 0.074, R = [[-0.014, 0.0055, H], [-0.004, 0.0085, a], [0.008, 0.0082, a], [l * 0.6, 0.0072, a], [l - 0.004, 0.0077, a, b], [l + 0.004, 0.0074, a, b], [l + l2 * 0.4, 0.0062, b], [l + l2 * 0.68, 0.0058, b], [l + l2 * 0.86, 0.0046, b], [l + l2, 0.0012, b]]; S.tubo(R.map(([d, r, p, q]) => ({ c: [x, h0 - d, z], r: [r, r], w: q ? [[p, 0.5], [q, 0.5]] : [[p, 1]], k: evil ? (d > l + l2 * 0.6 ? [0.2, 0.13, 0.13] : art(q ? 0.8 : 0.15)) : art(q ? 0.7 : 0) })), 9); }
    const p0 = [x, hy - 0.028, 0.026], lp = 0.056 * km; S.tubo([[-0.012, 0.006], [0, 0.0105], [0.016, 0.0098], [lp * 0.55, 0.0082], [lp * 0.62, 0.0084], [lp * 0.88, 0.0062], [lp, 0.0014]].map(([d, r]) => ({ c: [p0[0], p0[1] - d, p0[2]], r: [r, r], w: d < 0 ? [[H, 0.6], ['po' + n, 0.4]] : [['po' + n, 1]], k: evil && d > lp * 0.7 ? [0.2, 0.13, 0.13] : art(0.2) })), 9);

    // pernas, do quadril ao tornozelo
    S.material(evil ? idx.pele : idx.calca); const px = s * 0.083, P = [[1.0, 0.05], [0.975, 0.068], [0.93, 0.076], [0.86, 0.0755], [0.78, 0.07], [0.69, 0.063], [0.6, 0.054], [0.54, 0.0485], [0.505, 0.0485], [0.475, 0.049], [0.445, 0.0465], [0.4, 0.049], [0.35, 0.05], [0.28, 0.0445], [0.2, 0.036], [0.13, 0.0305], [0.085, 0.029], [0.055, 0.0295]];
    S.tubo(P.map(([h, r]) => ({ c: [px, h, h < 0.45 && h > 0.2 ? -0.006 : 0], r: [r + e * (h < 0.2 ? 1.7 : 1), r + e * (h < 0.2 ? 1.7 : 1)], w: h > 0.8 ? mistura(h, 0.925, 0.075, 'hips', 'th' + n) : h > 0.3 ? mistura(h, 0.49, 0.05, 'th' + n, 'kn' + n) : mistura(h, 0.06, 0.02, 'kn' + n, 'ft' + n), f: ruga(h, s + 3), k: evil ? art(Math.exp(-(((h - 0.49) / 0.04) ** 2))) : undefined })), 18, { uv: [1, evil ? 1 : 1.8] });
    // pés
    S.material(evil ? idx.pele : idx.sapato); const F = 'ft' + n, g = evil ? 1 : 1.16; if (!evil) S.tubo([[0.095, 0.03], [0.09, 0.043], [0.06, 0.045], [0.035, 0.043]].map(([h, r]) => ({ c: [px, h, 0], r: [r, r], w: [[F, 1]] })), 16);
    S.tubo([[-0.062, 0.006, 0.006, 0.028], [-0.055, 0.024, 0.022, 0.03], [-0.03, 0.033, 0.034, 0.036], [0.0, 0.034, 0.04, 0.042], [0.04, 0.035, 0.034, 0.036], [0.08, 0.04, 0.025, 0.027], [0.115, 0.043, 0.019, 0.021], [0.14, 0.04, 0.0165, 0.0175], [0.16, evil ? 0.034 : 0.036, 0.013, 0.015], [0.178, evil ? 0.01 : 0.022, 0.006, 0.013]].map(([z, a, b, h]) => ({ c: [px + s * 0.004 * (z > 0.1 ? 1 : 0), h * g, z * g], r: [a * g, b * g], w: [[F, 1]], k: art(z > 0.12 ? 0.5 : 0) })), 14, { U: X, W: Y });
    if (evil) for (let i = 0; i < 5; i++) { const tx = px + s * (-0.027 + i * 0.0145), tr = i ? 0.0074 - i * 0.0005 : 0.0105, tz = 0.198 - i * 0.0075; S.tubo([[0.145, tr * 0.8], [0.165, tr], [tz - 0.008, tr], [tz, tr * 0.3]].map(([z, r]) => ({ c: [tx, 0.0115, z], r: [r, r], w: [[F, 1]], k: z > tz - 0.012 ? [0.25, 0.16, 0.15] : art(0.4) })), 8, { U: X, W: Y }); }
  }

  // tronco
  const tronco = (h) => (h < 1.1 ? mistura(-h, -1.055, 0.035, 'hips', 'spine') : h < 1.3 ? mistura(-h, -1.19, 0.07, 'spine', 'chest') : mistura(-h, -1.445, 0.03, 'chest', 'neck'));
  if (evil) {
    S.material(idx.vestido); S.tubo([[1.012, 0.121], [1.03, 0.1175], [1.07, 0.1145], [1.11, 0.1155], [1.16, 0.12], [1.21, 0.1265], [1.26, 0.133], [1.31, 0.139], [1.35, 0.143], [1.38, 0.141], [1.405, 0.121], [1.42, 0.1], [1.432, 0.075], [1.438, 0.066]].map(([h, r]) => ({ c: [0, h, 0], r: [r, r * 0.7], w: tronco(h), f: (a) => 1 + 0.018 * Math.sin(a * 13 + h * 9) * ss(1.2, 1.02, h) + 0.012 * (noise(a / 6.2832, h * 3 + 0.5, 9, 30) - 0.5) })), 34, { uv: [2, 0.27], v0: 0.72 });
    for (const [s, n] of [[1, 'L'], [-1, 'R']]) S.tubo([[-0.055, 0.001], [-0.046, 0.034], [-0.025, 0.0505], [0.01, 0.056], [0.05, 0.056], [0.09, 0.058], [0.125, 0.062], [0.15, 0.066]].map(([d, r]) => ({ c: [s * sx, oy - d * k, 0], r: [r, r * 0.95], w: d < 0.06 ? mistura(-d, -0.005, 0.05, 'chest', 'sh' + n) : [['sh' + n, 1]], f: (a) => 1 + 0.07 * Math.sin(a * 7 + s) * ss(0.02, 0.15, d) })), 20, { uv: [0.6, 0.2], v0: 0.74 });
  } else {
    S.material(idx.calca); S.tubo([[0.835, 0.012], [0.845, 0.075], [0.87, 0.118], [0.91, 0.139], [0.95, 0.138], [0.98, 0.128], [1.03, 0.118]].map(([h, r]) => ({ c: [0, h, 0], r: [r, r * 0.75], w: h > 1.0 ? mistura(-h, -1.055, 0.035, 'hips', 'spine') : [['hips', 1]], f: ruga(h, 5) })), 24, { uv: [2, 0.5] });
    if (fem) { // blusa solta de pijama, com cintura e busto discretos
      const an = (a, c, l) => { const d = Math.atan2(Math.sin(a - c), Math.cos(a - c)); return Math.exp(-((d / l) ** 2)); };
      S.material(idx.blusa); S.tubo([[0.9, 0.137], [0.905, 0.157], [0.925, 0.162], [0.95, 0.158], [1.0, 0.148], [1.06, 0.137], [1.12, 0.133], [1.18, 0.139], [1.23, 0.146], [1.28, 0.152], [1.33, 0.161], [1.365, 0.17], [1.388, 0.17], [1.404, 0.158], [1.418, 0.136], [1.43, 0.11], [1.44, 0.086], [1.447, 0.07], [1.444, 0.064]].map(([h, r]) => ({ c: [0, h, 0], r: [r, r * 0.69], w: h < 0.97 ? [['hips', 1]] : tronco(h), f: (a) => ruga(h, 7)(a) + (h < 1.02 ? 0.03 * Math.sin(a * 9 + 1) : 0) + 0.2 * Math.exp(-(((h - 1.265) / 0.055) ** 2)) * (an(a, 1.05, 0.42) + an(a, 2.09, 0.42)) })), 34, { uv: [2.4, 1.4] });
    } else { S.material(idx.blusa); S.tubo([[0.94, 0.13], [0.945, 0.15], [0.965, 0.155], [0.985, 0.149], [1.03, 0.143], [1.09, 0.139], [1.15, 0.143], [1.21, 0.153], [1.26, 0.163], [1.31, 0.173], [1.35, 0.18], [1.378, 0.182], [1.4, 0.168], [1.42, 0.138], [1.438, 0.1], [1.455, 0.068], [1.475, 0.05]].map(([h, r]) => ({ c: [0, h, 0], r: [r, r * 0.69], w: tronco(h), f: (a) => ruga(h, 7)(a) + (h < 1.02 ? 0.02 * Math.sin(a * 9) : 0) })), 30, { uv: [2.4, 1.3] }); }
  }
  S.material(idx.pele); S.tubo([[1.39, 0.052], [1.42, 0.0445], [1.445, 0.0405], [1.475, 0.0385], [1.505, 0.0378], [1.54, 0.0385], [1.575, 0.041], [1.6, 0.036]].map(([h, r]) => ({ c: [0, h, h > 1.5 ? 0.0 : -0.006], r: [r, r], w: h < 1.5 ? mistura(-h, -1.44, 0.035, 'chest', 'neck') : mistura(-h, -1.55, 0.04, 'neck', 'head'), k: art(0.1) })), 18);

  root.updateMatrixWorld(true); const m = new THREE.SkinnedMesh(S.geometria(), lista); m.name = 'corpo'; root.add(m); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(nomes.map((n) => J[n]))); m.castShadow = true; m.normalizeSkinWeights(); return m;
}
export { dedos };

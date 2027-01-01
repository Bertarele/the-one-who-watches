// Pia da cozinha, lavatório e louça: cuba funda de esmalte lascado, torneira de ponte, pratos com borda e restos de comida.
import * as THREE from 'three';
import { noise } from './materials.js';

const PI = Math.PI, ESMALTE = '#d3cdbd', LATAO = '#a98a4c', CROMO = '#a9a8a2';
const c3 = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), lim = (v) => Math.max(0, Math.min(1, v));
// pinta cada vértice. f(x, y, z) devolve a cor
function tinge(g, f) { const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c.set(f(p.getX(i), p.getY(i), p.getZ(i)), i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; }
// ponto da borda de um retângulo de cantos redondos, na direção a
function borda(hx, hz, r, a) { const c = Math.cos(a), s = Math.sin(a), t = Math.min(hx / Math.max(1e-6, Math.abs(c)), hz / Math.max(1e-6, Math.abs(s))); let x = c * t, z = s * t; const qx = Math.abs(x) - (hx - r), qz = Math.abs(z) - (hz - r); if (qx > 0 && qz > 0) { const ux = (hx - r) * Math.sign(c), uz = (hz - r) * Math.sign(s), b = c * ux + s * uz, d = b * b - ux * ux - uz * uz + r * r, k = b + Math.sqrt(Math.max(0, d)); x = c * k; z = s * k; } return [x, z]; }
// casca lisa que passa por vários anéis: [meia largura, meia fundura, raio do canto, altura]. Sobe por fora, vira na borda e desce por dentro
function casca(aneis, n = 72) {
  const P = [], I = [], U = []; for (const [hx, hz, r, y] of aneis) for (let i = 0; i < n; i++) { const [x, z] = borda(hx, hz, Math.min(r, hx, hz), (i / n) * PI * 2 + 0.0001); P.push(x, y, z); U.push(x * 3, z * 3 + y * 3); }
  for (let a = 0; a < aneis.length - 1; a++) for (let i = 0; i < n; i++) { const q = a * n + i, w = a * n + ((i + 1) % n); I.push(q, q + n, w, w, q + n, w + n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
// esmalte velho: amarelado, encardido no fundo, ferrugem embaixo da torneira e lascas na borda
function esmalte(fundo, topo, fio) {
  const a = c3(ESMALTE), suja = c3('#8f7f5c'), ferro = c3('#6e4322'), lasca = c3('#26221f'); return (x, y, z) => {
    const h = lim((topo - y) / (topo - fundo)), n = noise(x * 0.9 + 3, z * 0.9 + y * 0.8 + 5, 12), d = Math.hypot(x, z); let c = mix(a, suja, lim(h * h * 0.34 + (n - 0.55) * 0.55 * h + (y < fundo + 0.02 ? lim(1 - d / 0.17) * 0.55 : 0)));
    const e = Math.abs(x - fio) * 26 + noise(y * 7, 0.3, 24) * 0.6; if (z < 0.04 && h > 0.05) c = mix(c, ferro, lim(1 - e) * 0.62); if (y < fundo + 0.012) c = mix(c, ferro, lim(1 - d / 0.075) * 0.8); if (h < 0.03 && noise(x * 1.7 + 1, z * 1.7 + 2, 40) > 0.88) c = mix(c, lasca, 0.7); return c;
  };
}
function cano(k, m, pts, r, cor, seg = 34) { k.geo(m, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, 12), k.M(0, 0, 0), cor); }
function volante(k, x, y, z, cor, gira = 0) { k.cyl('metal', 0.0085, 0.011, 0.034, x, y - 0.012, z, cor, 0, 0, 0, 14); for (let i = 0; i < 4; i++) { const a = gira + (i * PI) / 2, c = Math.cos(a), s = Math.sin(a); k.cyl('metal', 0.0048, 0.0062, 0.032, x + c * 0.02, y + 0.008, z + s * 0.02, cor, 0, -a, -PI / 2, 10); k.sph('metal', 0.0078, x + c * 0.037, y + 0.008, z + s * 0.037, cor); } k.sph('metal', 0.0125, x, y + 0.008, z, cor, 1, 0.8, 1); k.cyl('liso', 0.0075, 0.0085, 0.004, x, y + 0.018, z, '#e2ddd0', 0, 0, 0, 14); }
// torneira de ponte: dois registros em cruz e um bico em pescoço de cisne. (x, y, z) = o meio dela, na pedra
export function torneira(k, x, y, z, o = {}) {
  const v = o.vao || 0.1, alto = o.alto || 0.3, cor = o.cor || LATAO, yb = y + 0.074, zb = o.bico || 0.2; for (const s of [-1, 1]) { k.lathe('metal', [[0, 0], [0.024, 0], [0.024, 0.005], [0.015, 0.012], [0.0105, 0.022], [0.0105, 0.06], [0.0155, 0.066], [0.0155, 0.084], [0.011, 0.09], [0, 0.091]], x + s * v, y, z, cor, 22); volante(k, x + s * v, y + 0.112, z, cor, s > 0 ? 0.35 : 0.78); }
  k.cyl('metal', 0.0085, 0.0085, v * 2, x, yb, z, cor, 0, 0, PI / 2, 14); k.sph('metal', 0.0165, x, yb, z, cor); k.lathe('metal', [[0.012, 0], [0.015, 0.006], [0.011, 0.014], [0.011, 0.024]], x, yb + 0.008, z, cor, 18);
  cano(k, 'metal', [[x, yb + 0.01, z], [x, y + alto * 0.62, z], [x, y + alto * 0.94, z + zb * 0.16], [x, y + alto, z + zb * 0.5], [x, y + alto * 0.92, z + zb * 0.86], [x, y + alto * 0.7, z + zb], [x, y + alto * 0.62, z + zb]], 0.0088, cor); k.cyl('metal', 0.0115, 0.0115, 0.016, x, y + alto * 0.62, z + zb, cor, 0, 0, 0, 16); k.cyl('liso', 0.0075, 0.0075, 0.002, x, y + alto * 0.62 - 0.0082, z + zb, '#0c0b0a', 0, 0, 0, 14);
}
function ralo(k, x, y, z) { k.lathe('metal', [[0, 0.001], [0.021, 0.001], [0.024, 0.004], [0.03, 0.005], [0.034, 0.001]], x, y, z, '#7d776a', 26); for (let i = 0; i < 7; i++) { const a = (i * PI) / 3, r = i < 6 ? 0.013 : 0; k.cyl('liso', 0.0035, 0.0035, 0.001, x + Math.cos(a) * r, y + 0.0018, z + Math.sin(a) * r, '#0a0908', 0, 0, 0, 10); } }
// cuba de fazenda: de esmalte, funda, com a frente à mostra. x, z = meio dela; topo = altura da borda
export function cuba(k, x, topo, z, w, d, fundo = 0.2) {
  const X = w / 2, Z = d / 2, b = topo - fundo, g = casca([[X - 0.004, Z - 0.004, 0.012, topo - fundo - 0.05], [X, Z, 0.014, topo - fundo - 0.044], [X, Z, 0.014, topo - 0.014], [X - 0.0035, Z - 0.0035, 0.016, topo - 0.004], [X - 0.011, Z - 0.011, 0.02, topo], [X - 0.024, Z - 0.024, 0.032, topo], [X - 0.032, Z - 0.032, 0.04, topo - 0.004], [X - 0.036, Z - 0.036, 0.045, topo - 0.014], [X - 0.04, Z - 0.04, 0.05, topo - fundo * 0.45], [X - 0.045, Z - 0.045, 0.055, topo - fundo * 0.78], [X - 0.053, Z - 0.053, 0.06, b + 0.018], [X - 0.069, Z - 0.069, 0.07, b + 0.005], [X - 0.1, Z - 0.1, 0.08, b + 0.001], [0.12, 0.1, 0.1, b - 0.001], [0.033, 0.033, 0.033, b - 0.003], [0.001, 0.001, 0.001, b - 0.003]]);
  k.geo('liso', tinge(g, esmalte(b, topo, 0)), k.M(x, 0, z), '#ffffff'); ralo(k, x, b - 0.002, z);
}
// lavatório oval de encaixe
export function lavabo(k, x, topo, z, hx, hz, fundo = 0.13) {
  const b = topo - fundo, g = casca([[hx, hz, hz, topo - 0.004], [hx - 0.003, hz - 0.003, hz, topo + 0.007], [hx - 0.012, hz - 0.012, hz, topo + 0.012], [hx - 0.024, hz - 0.024, hz, topo + 0.009], [hx - 0.032, hz - 0.032, hz, topo - 0.004], [hx - 0.05, hz - 0.046, hz, topo - fundo * 0.45], [hx - 0.085, hz - 0.07, hz, topo - fundo * 0.82], [hx * 0.42, hz * 0.42, hz, b + 0.004], [0.026, 0.026, 0.026, b], [0.001, 0.001, 0.001, b]]); k.geo('liso', tinge(g, esmalte(b, topo, 0)), k.M(x, 0, z), '#ffffff'); ralo(k, x, b, z);
}
// prato de borda azul. sujo: de 0 a 1
const PRATO = [[0, 0.003], [0.055, 0.003], [0.06, 0], [0.066, 0.002], [0.078, 0.01], [0.1, 0.017], [0.1235, 0.0225], [0.125, 0.0245], [0.123, 0.0262], [0.115, 0.0238], [0.108, 0.0222], [0.1, 0.0205], [0.08, 0.0145], [0.068, 0.0075], [0.05, 0.0062], [0.025, 0.006], [0, 0.006]];
export function prato(k, x, y, z, o = {}) {
  const e = o.r || 1, s = o.sujo || 0, n = (o.n || 0) * 7.31, perfil = s ? PRATO.flatMap((p, i) => { const q = PRATO[i + 1], m = q ? Math.max(1, Math.ceil(Math.abs(q[0] - p[0]) / 0.009)) : 1; return Array.from({ length: m }, (_, j) => (q ? [p[0] + ((q[0] - p[0]) * j) / m, p[1] + ((q[1] - p[1]) * j) / m] : p)); }) : PRATO, a = c3(o.cor || '#d6d1c2'), azul = c3(o.faixa || '#3d5478'), m1 = c3('#5b3a1c'), m2 = c3('#7d1f12'), g = new THREE.LatheGeometry(perfil.map(([r, h]) => new THREE.Vector2(r * e, h * e)), s ? 48 : 40);
  tinge(g, (px, py, pz) => { const r = Math.hypot(px, pz) / e, cima = py / e > (r < 0.066 ? 0.005 : 0.0045 + (r - 0.066) * 0.32); let c = a; if (cima && r > 0.106 && r < 0.117) c = azul; if (cima && s) { const q = noise(px * 1.1 + n, pz * 1.1 + n * 0.7, 20) * 0.62 + noise(px * 2.6 + n, pz * 2.6, 32) * 0.38; if (r < 0.105) c = mix(c, noise(px * 0.9 + n, pz * 0.9 + 0.4, 20) > 0.56 ? m2 : m1, lim((q - 0.56) * 6.5) * 0.8 * s); c = mix(c, m1, 0.1 * s); } return mix(c, m1, noise(px * 0.8 + n, pz * 0.8, 16) * 0.12); });
  k.geo('liso', g, k.M(x, y, z, o.rx || 0, o.ry || 0, o.rz || 0), '#ffffff');
}
function tigela(k, x, y, z, r, cor, rx = 0, rz = 0) { const p = [[0, 0.004], [0.38, 0.004], [0.42, 0], [0.46, 0.05], [0.7, 0.2], [0.92, 0.42], [1, 0.62], [0.985, 0.64], [0.955, 0.62], [0.87, 0.43], [0.64, 0.22], [0.36, 0.1], [0, 0.08]]; const g = new THREE.LatheGeometry(p.map(([a, h]) => new THREE.Vector2(a * r, h * r)), 44), c = c3(cor), m = c3('#5b3a1c'); tinge(g, (px, py, pz) => mix(c, m, lim((noise(px * 1.4 + 4, pz * 1.4 + py * 1.2, 20) - 0.45) * 2.4) * (Math.hypot(px, pz) < r * 0.8 ? 0.7 : 0.15))); k.geo('liso', g, k.M(x, y, z, rx, 0, rz), '#ffffff'); }
export function caneca(k, x, y, z, cor, o = {}) { const W = k.M(x, y, z, o.rx || 0, o.ry || 0, o.rz || 0), g = new THREE.LatheGeometry([[0, 0], [0.034, 0], [0.037, 0.004], [0.038, 0.05], [0.039, 0.086], [0.0375, 0.0885], [0.0355, 0.086], [0.0345, 0.05], [0.032, 0.007], [0, 0.006]].map(([a, h]) => new THREE.Vector2(a, h)), 34), c = c3(cor), cafe = c3('#3a2212'); tinge(g, (px, py, pz) => mix(c, cafe, Math.hypot(px, pz) < 0.0365 && py < 0.045 && py > 0.005 ? 0.75 : noise(px * 14, py * 14 + pz * 9, 16) * 0.15)); k.geo('liso', g, W, '#ffffff'); k.geo('liso', new THREE.TorusGeometry(0.024, 0.0052, 10, 22, PI * 1.15), W.clone().multiply(new THREE.Matrix4().makeRotationZ(-PI * 0.575).setPosition(0.036, 0.045, 0)), cor); }
// talher: 'g' garfo, 'c' colher, 'f' faca de mesa
export function talher(k, t, x, y, z, ry = 0, rx = 0) {
  const W = k.M(x, y, z, rx, ry, 0), c = '#b4b2aa', add = (g, px, py, pz, ax = 0, ay = 0) => k.geo('metal', g, W.clone().multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(ax, ay, 0)).setPosition(px, py, pz)), c); const cabo = new THREE.SphereGeometry(1, 14, 8); cabo.scale(0.0055, 0.0018, 0.05); add(cabo, 0, 0.002, 0.052); add(new THREE.CylinderGeometry(0.0019, 0.0026, 0.05, 8), 0, 0.002, -0.012, PI / 2);
  if (t === 'c') { const g = new THREE.SphereGeometry(1, 18, 10, 0, PI * 2, PI / 2, PI / 2); g.scale(0.0145, 0.0065, 0.022); add(g, 0, 0.0065, -0.056); const h = g.clone(); h.index.array.reverse(); add(h, 0, 0.0068, -0.056); } else if (t === 'g') { add(new THREE.BoxGeometry(0.019, 0.0018, 0.016), 0, 0.0025, -0.043); for (let i = 0; i < 4; i++) add(new THREE.BoxGeometry(0.0026, 0.0018, 0.03), -0.0082 + i * 0.00545, 0.0042, -0.065, -0.1); } else { const g = new THREE.SphereGeometry(1, 12, 8); g.scale(0.0085, 0.0009, 0.052); add(g, 0, 0.002, -0.076); }
}
// a louça de dias, dentro da cuba. y = fundo dela
export function loucaSuja(k, x, y, z) {
  prato(k, x - 0.13, y, z + 0.03, { n: 1, sujo: 0.9, r: 1.02 }); prato(k, x - 0.126, y + 0.0125, z + 0.026, { n: 2, sujo: 1, rx: 0.03, rz: 0.05 }); prato(k, x - 0.134, y + 0.028, z + 0.034, { n: 3, sujo: 0.8, rx: -0.05, rz: -0.03 }); prato(k, x - 0.118, y + 0.043, z + 0.024, { n: 4, sujo: 1, rx: 0.05, rz: -0.1, r: 0.96 }); tigela(k, x - 0.125, y + 0.064, z + 0.02, 0.066, '#c9b99a', 0.06, -0.12);
  prato(k, x + 0.075, y + 0.085, z - 0.115, { n: 5, sujo: 1, rx: 1.12, ry: 0.12, r: 0.88 }); tigela(k, x + 0.185, y + 0.004, z + 0.07, 0.075, '#7e8b86', 0.1, 0.16); caneca(k, x + 0.075, y + 0.039, z + 0.13, '#b8432f', { rz: PI / 2 - 0.05, ry: 0.5 });
  talher(k, 'g', x - 0.105, y + 0.071, z + 0.115, 1.35, -0.06); talher(k, 'c', x + 0.0, y + 0.004, z + 0.03, 0.3); talher(k, 'f', x + 0.02, y + 0.004, z + 0.09, 1.1); talher(k, 'g', x + 0.13, y + 0.004, z - 0.02, -0.7);
}
// escorredor de arame com a louça limpa
export function escorredor(k, x, y, z, w = 0.36, d = 0.27) {
  const c = CROMO, X = w / 2, Z = d / 2, fio = (a, b, r = 0.0021) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), m = A.clone().add(B).multiplyScalar(0.5), g = new THREE.CylinderGeometry(r, r, A.distanceTo(B), 7); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())); k.geo('metal', g, k.M(m.x, m.y, m.z), c); };
  k.box('liso', w + 0.05, 0.006, d + 0.05, x, y + 0.003, z, '#9aa39a'); for (const h of [0.022, 0.1]) { const e = h > 0.05 ? 0.012 : 0; for (const s of [-1, 1]) { fio([x - X - e, y + h, z + s * (Z + e)], [x + X + e, y + h, z + s * (Z + e)], 0.0032); fio([x + s * (X + e), y + h, z - Z - e], [x + s * (X + e), y + h, z + Z + e], 0.0032); } }
  for (let i = 0; i <= 12; i++) { const px = x - X + (i * w) / 12; fio([px, y + 0.022, z - Z], [px, y + 0.022, z + Z]); for (const s of [-1, 1]) fio([px, y + 0.022, z + s * Z], [px + (px - x) * 0.06, y + 0.1, z + s * (Z + 0.012)]); } for (const s of [-1, 1]) for (const t of [-1, 1]) fio([x + s * X, y + 0.004, z + t * Z], [x + s * X, y + 0.022, z + t * Z], 0.0032);
  for (let i = 0; i < 5; i++) prato(k, x - X + 0.055 + i * 0.034, y + 0.024 + 0.122, z + 0.004 * (i % 2), { n: 20 + i, rz: -PI / 2 - 0.13 + 0.02 * (i % 3), r: i % 2 ? 0.94 : 0.98 }); caneca(k, x + X - 0.06, y + 0.114, z - 0.06, '#5d7a78', { rx: PI, ry: 0.7 }); caneca(k, x + X - 0.065, y + 0.114, z + 0.05, '#cfc7b2', { rx: PI, ry: 2.4 });
}

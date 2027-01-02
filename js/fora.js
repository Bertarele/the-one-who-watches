// O lado de fora: fachada, telhados, varanda, vidros, quintal, árvores, céu e a sombra da lua.
import * as THREE from 'three';
import * as H from '../shared/house.js';
import { U, SCALE, canvasTex, lit, noise, fbm, grime } from './materials.js';
import { Builder } from './builder.js';

const T = H.WALL_T / 2, G = H.TERRENO;
let sd = 4177; const R = (a = 0, b = 1) => { sd = (sd * 16807) % 2147483647; return a + (sd / 2147483647) * (b - a); };
const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const LUA = V(-0.42, 0.62, -0.66).normalize(), SOL = V(0.12, 0.3, 0.95).normalize();

// onde as cordas do balanço dão a volta no galho, e o comprimento delas
export const BALANCO = { x: 12.3, y: 2.92, z: -9.4, l: 2.49 };

export class Fora {
  constructor(world, B) {
    this.w = world; this.g = new THREE.Group(); world.g.add(this.g); this.vidros = [];
    this.oitoes(B); this.telhados(B); this.varanda(B); this.chao(B); this.cercas(B); this.rua(B); this.ceu(); this.horizonte(); this.capim();
  }

  // ------------------------------------------------------------ casa vista de fora
  // paredes triangulares do sótão, em faixas que acompanham o telhado
  oitoes(B) {
    B.zone = 'fora'; const k = SCALE.fachada, alt = (x) => 10 - Math.abs(x - 5) * 0.376;
    for (const [z, s] of [[-T, -1], [12 + T, 1]]) {
      const jan = H.WALLS.find((w) => w.l === 2 && w.ext && w.z1 === w.z2 && Math.abs(w.z1 - z) < 0.2)?.o.find((o) => o.k === 'janela');
      const cortes = [0, 5, 10, ...(jan ? [jan.c - jan.w / 2, jan.c + jan.w / 2] : [])].sort((a, b) => a - b).filter((v, i, a) => !i || v > a[i - 1]);
      for (let i = 0; i < cortes.length - 1; i++) {
        const a = cortes[i], b = cortes[i + 1], q = (y0a, y0b, y1a, y1b) => { const P = s > 0 ? [[a, y0a, z], [b, y0b, z], [b, y1b, z], [a, y1a, z]] : [[b, y0b, z], [a, y0a, z], [a, y1a, z], [b, y1b, z]]; B.quad('fachada', P, P.map((p) => [p[0] / k, p[1] / k])); };
        if (jan && a >= jan.c - jan.w / 2 - 0.01 && b <= jan.c + jan.w / 2 + 0.01) { q(6, 6, 6 + jan.y0, 6 + jan.y0); q(6 + jan.y1, 6 + jan.y1, alt(a), alt(b)); } else q(6, 6, alt(a), alt(b));
      }
    }
    // triângulo da ala leste e da biblioteca
    const tri = (a, b, c, m = 'fachada') => { const f = (p) => [(p[0] + p[2]) / k, p[1] / k]; B.quad(m, [a, b, c, c], [f(a), f(b), f(c), f(c)]); };
    tri([23 + T, 6, 12], [23 + T, 6, 0], [23 + T, 8, 6]); tri([-7 - T, 3, 5], [-7 - T, 3, 12], [-7 - T, 4.4, 8.5]);
    for (const [x, z0, z1, h] of [[4.6 - T, -4.6, 0, 0], [15 - T, -11, -7.5, 0]]) void [x, z0, z1, h];
    // cantoneiras brancas nas quinas
    const canto = (x, z, y0, y1) => { B.box('movel', 0.13, y1 - y0, 0.13, x, (y0 + y1) / 2, z, '#8c8b80'); };
    for (const [x, z, a, b] of [[-T, -T, 0, 8.1], [-T, 12 + T, 3, 8.1], [23 + T, -T, 0, 6], [23 + T, 12 + T, 0, 6], [10, -T, 6, 8.1], [10, 12 + T, 6, 8.1], [-7 - T, 5 - T, 0, 3], [-7 - T, 12 + T, 0, 3]]) canto(x, z, a, b);
    const base = (x0, z0, x1, z1) => { const X = z0 === z1; B.box('concreto', X ? x1 - x0 : 0.08, 0.34, X ? 0.08 : z1 - z0, (x0 + x1) / 2, 0.1, (z0 + z1) / 2, '#a09c92'); };
    base(-T, -T - 0.03, 4.55, -T - 0.03); base(5.95, -T - 0.03, 7.5, -T - 0.03); base(8.5, -T - 0.03, 23.1, -T - 0.03); base(23 + T + 0.03, 0, 23 + T + 0.03, 2.5); base(23 + T + 0.03, 3.5, 23 + T + 0.03, 12); base(-7 - T - 0.03, 5, -7 - T - 0.03, 12); base(-7, 12 + T + 0.03, 7.45, 12 + T + 0.03); base(8.55, 12 + T + 0.03, 18.6, 12 + T + 0.03); base(-5.1, 5 - T - 0.03, 0, 5 - T - 0.03); base(-T - 0.03, 0, -T - 0.03, 5);
  }

  telhados(B) {
    B.zone = 'fora'; const k = SCALE.telha;
    // água de telhado: 4 pontos (beiral → cumeeira), com espessura e testeira
    const agua = (a, b, c, d) => { const L = Math.hypot(...[0, 1, 2].map((i) => b[i] - a[i])), S = Math.hypot(...[0, 1, 2].map((i) => d[i] - a[i])); B.quad('telha', [a, b, c, d], [[0, 0], [L / k, 0], [L / k, S / k], [0, S / k]]); const u = (p) => [p[0], p[1] - 0.1, p[2]]; B.quad('tabua', [u(d), u(c), u(b), u(a)], [[0, 0], [0, L / 2], [S / 2, L / 2], [S / 2, 0]], '#6a6258'); B.quad('movel', [u(a), u(b), b, a], [[0, 0], [L, 0], [L, 0.1], [0, 0.1]], '#77756a'); for (const [p, q] of [[b, c], [d, a]]) B.quad('movel', [u(p), u(q), q, p], [[0, 0], [S, 0], [S, 0.1], [0, 0.1]], '#77756a'); };
    const y = 0.12, e = 0.45, o = 0.35;
    agua([-e, 10 + y - (5 + e) * 0.376, -o], [-e, 10 + y - (5 + e) * 0.376, 12 + o], [5, 10 + y, 12 + o], [5, 10 + y, -o]);
    agua([10 + e, 10 + y - (5 + e) * 0.376, 12 + o], [10 + e, 10 + y - (5 + e) * 0.376, -o], [5, 10 + y, -o], [5, 10 + y, 12 + o]);
    B.box('metal', 0.22, 0.04, 12 + 2 * o, 5, 10 + y + 0.02, 6, '#3a3a3c');
    agua([23 + o, 6 + y - e * 0.333, -e], [10, 6 + y - e * 0.333, -e], [10, 8 + y, 6], [23 + o, 8 + y, 6]); agua([10, 6 + y - e * 0.333, 12.3], [23 + o, 6 + y - e * 0.333, 12.3], [23 + o, 8 + y, 6], [10, 8 + y, 6]);
    B.box('metal', 13.3, 0.04, 0.2, 16.7, 8 + y + 0.02, 6, '#3a3a3c');
    agua([0, 3 + y - 0.1, 5 - e], [-7 - o, 3 + y - 0.1, 5 - e], [-7 - o, 4.45 + y, 8.5], [0, 4.45 + y, 8.5]); agua([-7 - o, 3 + y - 0.1, 12 + e], [0, 3 + y - 0.1, 12 + e], [0, 4.45 + y, 8.5], [-7 - o, 4.45 + y, 8.5]);
    agua([4.35, 2.42, -4.9], [4.35, 2.42, 0], [5.25, 2.95, 0], [5.25, 2.95, -4.9]); agua([6.15, 2.42, 0], [6.15, 2.42, -4.9], [5.25, 2.95, -4.9], [5.25, 2.95, 0]);
    const kk = SCALE.fachada; for (const [a, b, c] of [[[5.9, 2.5, -4.6 - T], [4.6, 2.5, -4.6 - T], [5.25, 2.88, -4.6 - T]], [[19.5, 2.6, -11 - T], [15, 2.6, -11 - T], [17.25, 3.45, -11 - T]], [[15, 2.6, -7.5 + T], [19.5, 2.6, -7.5 + T], [17.25, 3.45, -7.5 + T]]]) B.quad('fachada', [a, b, c, c], [a, b, c, c].map((p) => [p[0] / kk, p[1] / kk]));
    agua([14.6, 2.5, -11.35], [14.6, 2.5, -7.15], [17.25, 3.5, -7.15], [17.25, 3.5, -11.35]); agua([19.9, 2.5, -7.15], [19.9, 2.5, -11.35], [17.25, 3.5, -11.35], [17.25, 3.5, -7.15]);
    // chaminé, calhas e canos
    const ch = H.FURNITURE.find((f) => f.t === 'chamine'); if (ch) { B.box('tijolo', ch.w, 2.2, ch.d, ch.x, 10.0, ch.z); B.box('concreto', ch.w + 0.16, 0.12, ch.d + 0.16, ch.x, 11.1, ch.z); }
    for (const [x, z, h] of [[-0.16, -0.2, 8], [23.2, -0.2, 5.9], [23.2, 12.2, 5.9]]) B.cyl('metal', 0.045, 0.045, h, x, h / 2, z, '#6a6c6a', 0, 0, 0, 8);
    B.box('metal', 13.4, 0.1, 0.13, 16.7, 5.93, -e - 0.05, '#6a6c6a'); B.box('metal', 0.13, 0.1, 12.6, -e - 0.05, 8.02, 6, '#6a6c6a');
  }

  varanda(B) {
    B.zone = 'fora'; const c = '#7d7a6c', k = SCALE.tabua, kt = SCALE.telha;
    // piso e teto da varanda de baixo, colunas e o telhadinho de cima
    B.quad('tabua', [[6.3, 0.012, 14.05], [23.1, 0.012, 14.05], [23.1, 0.012, 12], [6.3, 0.012, 12]], [[0, 0], [0, 16.8 / k], [2 / k, 16.8 / k], [2 / k, 0]], '#8a8378');
    B.quad('tabua', [[6.3, 2.88, 12], [23.1, 2.88, 12], [23.1, 2.88, 13.7], [6.3, 2.88, 13.7]], [[0, 0], [0, 16.8 / k], [1.7 / k, 16.8 / k], [1.7 / k, 0]], '#7a7468');
    B.box('movel', 16.9, 0.24, 0.06, 14.7, 2.92, 13.72, c); for (const x of [6.3, 23.1]) B.box('movel', 0.06, 0.24, 1.7, x, 2.92, 12.87, c);
    for (const x of [6.55, 10.65, 14.75, 18.85, 22.95]) {
      B.box('movel', 0.15, 2.8, 0.15, x, 1.4, 13.62, c); B.box('movel', 0.24, 0.22, 0.24, x, 0.11, 13.62, c); B.box('movel', 0.22, 0.1, 0.22, x, 2.76, 13.62, c);
      B.box('movel', 0.12, 2.35, 0.12, x, 4.18, 13.62, c); for (const s of [-1, 1]) { B.box('movel', 0.05, 0.42, 0.05, x + s * 0.17, 2.58, 13.62, c, 0, 0, s * 0.8); B.box('movel', 0.05, 0.36, 0.05, x + s * 0.15, 5.16, 13.62, c, 0, 0, s * 0.8); }
    }
    B.box('movel', 16.9, 0.16, 0.12, 14.7, 5.4, 13.62, c);
    const a = [6.2, 5.42, 14], b = [23.3, 5.42, 14], d = [23.3, 5.9, 12.05], e = [6.2, 5.9, 12.05]; B.quad('telha', [a, b, d, e], [[0, 0], [17 / kt, 0], [17 / kt, 2 / kt], [0, 2 / kt]]); const u = (p) => [p[0], p[1] - 0.07, p[2]]; B.quad('tabua', [u(e), u(d), u(b), u(a)], [[0, 0], [0, 17 / k], [2 / k, 17 / k], [2 / k, 0]], '#7a7468'); B.box('movel', 17.1, 0.1, 0.03, 14.75, 5.38, 14, c);
    // degraus da frente e dos fundos, capacho
    B.box('concreto', 2.2, 0.05, 0.6, 8, 0.0, 14.3); B.box('concreto', 1.5, 0.05, 0.9, 8, 0.0, -0.55); B.box('concreto', 1.4, 0.05, 0.9, -5.6, 0.0, 4.45); B.box('concreto', 0.9, 0.05, 1.4, 23.55, 0, 3); B.box('tecido', 0.8, 0.015, 0.45, 8, 0.03, 12.55, '#3a3026');
    // portão da garagem visto de fora
    for (let i = 0; i < 5; i++) { B.box('metal', 3.2, 0.44, 0.05, 20.3, 0.24 + i * 0.46, 12 + T + 0.02, '#7f8078'); for (let j = 0; j < 4; j++) B.box('metal', 0.66, 0.28, 0.02, 19.1 + j * 0.8, 0.24 + i * 0.46, 12 + T + 0.05, '#74756e'); }
    for (const s of [-1, 1]) B.box('movel', 0.14, 2.45, 0.08, 20.3 + s * 1.68, 1.22, 12 + T + 0.03, c); B.box('movel', 3.5, 0.14, 0.08, 20.3, 2.4, 12 + T + 0.03, c);
    // luminária da entrada
    B.box('metal', 0.1, 0.18, 0.06, 9.1, 2.0, 12 + T + 0.03, '#2a2a28'); B.cyl('metal', 0.02, 0.09, 0.07, 9.1, 2.17, 12.24, '#2a2a28', 0, 0, 0, 10);
  }

  // moldura de fora e vidro de cada janela
  janela(B, o, X, p, y, inn) {
    B.zone = 'fora'; const cy = (o.y0 + o.y1) / 2, hh = o.y1 - o.y0, c = '#8c8b80', s = -inn, b = (len, h, dep, u, yy, off) => (X ? B.box('movel', len, h, dep, u, y + yy, p + off * s, c) : B.box('movel', dep, h, len, p + off * s, y + yy, u, c));
    for (const q of [-1, 1]) b(0.11, hh + 0.12, 0.035, o.c + q * (o.w / 2 + 0.055), cy, T + 0.018); b(o.w + 0.34, 0.13, 0.05, o.c, o.y1 + 0.065, T + 0.025); b(o.w + 0.3, 0.05, 0.13, o.c, o.y0 - 0.02, T + 0.06);
    // caixilhos: a folha de cima e a de baixo, uma um pouco à frente da outra
    for (const [y0, y1, d] of [[o.y0, cy + 0.03, 0.012], [cy - 0.01, o.y1, -0.022]]) { for (const q of [-1, 1]) b(0.045, y1 - y0, 0.03, o.c + q * (o.w / 2 - 0.03), (y0 + y1) / 2, -d); for (const yy of [y0 + 0.022, y1 - 0.02]) b(o.w - 0.02, 0.042, 0.03, o.c, yy, -d); b(0.022, y1 - y0, 0.022, o.c, (y0 + y1) / 2, -d); }
    const v = new THREE.Mesh(new THREE.PlaneGeometry(o.w, hh), this.vidro()); v.position.set(X ? o.c : p, y + cy, X ? p : o.c); v.rotation.y = X ? (inn > 0 ? 0 : Math.PI) : (inn * Math.PI) / 2; const uv = v.geometry.attributes.uv, k = R(); for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * o.w * 0.5 + k, uv.getY(i) * hh * 0.5 + k * 3); v.renderOrder = 3; v.userData.fixo = 1; this.g.add(v); this.vidros.push(v);
  }
  // vidro velho: poeira nos cantos, escorridos de chuva e um reflexo fraco que cresce de lado
  vidro() {
    if (this._v) return this._v;
    const t = canvasTex(1024, 1024, (g, W, h) => {
      const im = g.createImageData(W, h), d = im.data;
      for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < W; x++, i += 4) { const u = x / W, v = y / h, p = fbm(u, v, 5, 5), r = noise(u, v, 70, 3) * noise(u + 0.3, v, 30, 6), c = noise(u, v, 200), a = Math.max(0, p - 0.5) * 0.4 + Math.max(0, r - 0.5) * 0.4 + (c > 0.9 ? 0.05 : 0); d[i] = 176; d[i + 1] = 178; d[i + 2] = 172; d[i + 3] = Math.min(1, 0.018 + a) * 255; }
      g.putImageData(im, 0, 0);
      for (let i = 0; i < 260; i++) { const x = R(0, W), y = R(0, h), r = R(1, 4.5), q = g.createRadialGradient(x, y - r * 0.3, 0, x, y, r); q.addColorStop(0, 'rgba(210,216,220,.5)'); q.addColorStop(0.7, 'rgba(150,160,170,.16)'); q.addColorStop(1, 'rgba(150,160,170,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); if (i % 6 === 0) { g.fillStyle = 'rgba(190,196,200,.07)'; g.fillRect(x - r * 0.5, y - R(30, 220), r, 220); } }
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    const m = lit(new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.09, metalness: 0 })), base = m.onBeforeCompile;
    m.onBeforeCompile = (s) => { base(s); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '{ float c = 1.0 - abs(dot(normalize(cameraPosition - vWP), transformDirectionByInverseViewMatrix(normal, viewMatrix))); float f = 0.05 + 0.6 * c * c * c * c; outgoingLight += uMC * 0.045 * f; diffuseColor.a = clamp(diffuseColor.a + f * 0.55 + dot(reflectedLight.directSpecular, vec3(0.4)), 0.0, 1.0); }\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'vidro';
    return (this._v = m);
  }

  // ------------------------------------------------------------ terreno
  chao(B) {
    B.zone = 'fora'; const buracos = H.BLOCOS.filter((b) => b[1] <= 0).map((b) => ({ x0: b[0], z0: b[2], x1: b[3], z1: b[5] }));
    let rs = [[-46, -42, 62, 24]]; for (const h of buracos) rs = rs.flatMap(([a, b, c, d]) => { if (h.x0 >= c || h.x1 <= a || h.z0 >= d || h.z1 <= b) return [[a, b, c, d]]; const o = []; if (h.x0 > a) o.push([a, b, h.x0, d]); if (h.x1 < c) o.push([h.x1, b, c, d]); const s = Math.max(a, h.x0), e = Math.min(c, h.x1); if (h.z0 > b) o.push([s, b, e, h.z0]); if (h.z1 < d) o.push([s, h.z1, e, d]); return o; });
    const k = SCALE.grama; for (const [a, b, c, d] of rs) { const v = [[a, -0.02, d], [c, -0.02, d], [c, -0.02, b], [a, -0.02, b]]; B.quad('grama', v, v.map((q) => [q[0] / k, q[2] / k]), '#b9b6a4'); }
    const faixa = (m, x0, z0, x1, z1, y, wet, col) => { const q = SCALE[m], v = [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]]; B.quad(m, v, v.map((p) => [p[0] / q, p[2] / q]), col, wet); };
    // caminho de pedra até o portão, entrada do carro, corredores do lado da casa e trilha do quintal
    faixa('terra', 18.4, 14.05, 22.2, 24, -0.012, 0.26, '#a8a296'); faixa('concreto', 23.1, -1.6, 24.7, 14.05, -0.01, 0.24, '#8f8c84'); faixa('concreto', -1.7, -1.4, -0.08, 5, -0.01, 0.24, '#8f8c84'); faixa('concreto', -0.1, -1.4, 23.1, 0, -0.011, 0.24, '#8f8c84'); faixa('terra', 7.4, -8.4, 8.8, -1.4, -0.012, 0.26, '#9a9286'); faixa('terra', 8.8, -8.4, 16.8, -7.2, -0.013, 0.26, '#9a9286');
    for (let i = 0; i < 15; i++) { const z = 14.75 + i * 0.53, w = R(0.7, 1.0); B.box('concreto', w, 0.05, 0.42, 8 + R(-0.09, 0.09), -0.008, z, ['#9b978c', '#8b887f', '#a5a094'][i % 3], R(-0.012, 0.012), R(-0.07, 0.07), R(-0.012, 0.012)); }
    // folhas secas
    for (let i = 0; i < 620; i++) { const x = R(G.x0, G.x1), z = R(G.z0, G.z1); if (H.dentro(x, 0.5, z) || (z > 11.9 && z < 14 && x > 6)) continue; const s = R(0.03, 0.075), a = R(0, 6.3), c = Math.cos(a) * s, d = Math.sin(a) * s, h = R(0.004, 0.02), v = [[x - c, h, z - d], [x - d * 0.6, h + R(0, 0.02), z + c * 0.6], [x + c, h, z + d], [x + d * 0.6, h + R(0, 0.02), z - c * 0.6]]; B.quad('papelao', v, [[0, 0], [0.1, 0], [0.1, 0.1], [0, 0.1]], ['#6a4420', '#7a5a2a', '#54341a', '#4a3a1e'][i % 4]); }
  }

  cercas(B) {
    B.zone = 'fora'; const c = ['#6a6258', '#5e574e', '#746b5e', '#58524a'];
    const tabuas = (X, a, b, p) => { for (let u = a; u < b; u += 0.17) { const h = 1.95 + R(-0.05, 0.05), t = R(-0.012, 0.012); if (R() < 0.012) continue; X ? B.box('tabua', 0.155, h, 0.022, u + 0.08, h / 2, p, c[Math.floor(R(0, 4))], 0, 0, t) : B.box('tabua', 0.022, h, 0.155, p, h / 2, u + 0.08, c[Math.floor(R(0, 4))], t); } for (const y of [0.45, 1.55]) X ? B.box('tabua', b - a, 0.08, 0.05, (a + b) / 2, y, p + 0.035, c[0]) : B.box('tabua', 0.05, 0.08, b - a, p + 0.035, y, (a + b) / 2, c[0]); for (let u = a; u <= b; u += 2.4) X ? B.box('tabua', 0.1, 2.05, 0.1, u, 1.02, p + 0.06, c[1]) : B.box('tabua', 0.1, 2.05, 0.1, p + 0.06, 1.02, u, c[1]); };
    tabuas(true, G.x0, G.x1, G.z0); tabuas(false, G.z0, G.z1, G.x0); tabuas(false, G.z0, G.z1, G.x1);
    // frente: pilares de tijolo e grade de ferro
    const f = '#26272a'; for (const x of [G.x0, -4, 2, 7.2, 8.8, 14, 18.1, 22.5, G.x1]) { B.box('tijolo', 0.42, 2.0, 0.42, x, 1, G.z1); B.box('concreto', 0.52, 0.1, 0.52, x, 2.05, G.z1); }
    for (let x = G.x0 + 0.3; x < G.x1; x += 0.15) { if (x > 7.05 && x < 8.95) continue; B.cyl('metal', 0.009, 0.009, 1.7, x, 0.95, G.z1, f, 0, 0, 0, 5); B.cyl('metal', 0, 0.018, 0.08, x, 1.84, G.z1, f, 0, 0, 0, 5); }
    for (const [a, b] of [[G.x0, 7.1], [8.9, G.x1]]) for (const y of [0.25, 1.62]) B.box('metal', b - a, 0.035, 0.03, (a + b) / 2, y, G.z1, f);
  }

  rua(B) {
    B.zone = 'fora'; const q = SCALE.asfalto, v = [[-46, -0.03, 31], [62, -0.03, 31], [62, -0.03, 24], [-46, -0.03, 24]]; B.quad('asfalto', v, v.map((p) => [p[0] / q, p[2] / q]), '#aaaaaa', 0.32); B.box('concreto', 108, 0.12, 0.2, 8, 0.0, 24); B.box('concreto', 108, 0.12, 0.2, 8, 0.0, 31);
    const k = SCALE.grama, w = [[-46, 0.0, 52], [62, 0.0, 52], [62, 0.0, 31], [-46, 0.0, 31]]; B.quad('grama', w, w.map((p) => [p[0] / k, p[2] / k]), '#9a9888');
    B.cyl('metal', 0.05, 0.08, 5.4, 13.5, 2.7, 24.4, '#3a3c3c', 0, 0, 0, 10); B.cyl('metal', 0.03, 0.03, 1.3, 13.5, 5.35, 25.0, '#3a3c3c', 1.35); B.box('metal', 0.24, 0.1, 0.5, 13.5, 5.5, 25.6, '#4a4c4c');
  }

  // ------------------------------------------------------------ plantas
  arvore(B, o) {
    B.zone = 'fora'; sd = 991 + o.seed * 7717; const eixo = V(0, 1, 0), q = new THREE.Quaternion(), e = new THREE.Euler();
    let pega = null; const ramo = (p, d, L, r, n) => {
      const f = p.clone().addScaledVector(d, L); if (o.galho && n === 6) pega = p.clone().lerp(f, Math.max(0, Math.min(1, (2.62 - p.y) / (f.y - p.y)))); const m = p.clone().add(f).multiplyScalar(0.5), r1 = r * (n ? 0.66 : 0.25); q.setFromUnitVectors(eixo, d); e.setFromQuaternion(q);
      B.geo('casca', new THREE.CylinderGeometry(r1, r, L * 1.03, r > 0.09 ? 9 : r > 0.03 ? 6 : 4, 1, true), B.M(m.x, m.y, m.z, e.x, e.y, e.z), '#cfc6ba', Math.max(1, Math.round(r * 9)), L * 1.2); if (!n) return;
      const k = n > 5 ? 1 : n > 1 ? 2 + (R() < 0.5 ? 1 : 0) : 3; for (let i = 0; i < k; i++) { const g = n > 5 ? 0.16 : n > 3 ? 0.46 : 0.6, x = V(R(-1, 1), R(-0.3, 0.6), R(-1, 1)).normalize(), nd = d.clone().multiplyScalar(1 - g * 0.5).addScaledVector(x, g * 1.5 * R(0.7, 1.1)); nd.y += n > 2 ? 0.12 : -0.04; ramo(f, nd.normalize(), L * R(n > 3 ? 0.76 : 0.62, 0.95), r1 * (i ? 0.74 : 0.96), n - 1); }
    };
    ramo(V(o.x, -0.1, o.z), V(R(-0.08, 0.08), 1, R(-0.08, 0.08)).normalize(), o.h * 0.22, o.w * 0.42, 7);
    for (let i = 0; i < 5; i++) { const a = i * 1.26 + R(0, 0.5); B.cyl('casca', 0.03, o.w * 0.2, 0.7, o.x + Math.cos(a) * o.w * 0.5, 0.08, o.z + Math.sin(a) * o.w * 0.5, '#cfc6ba', Math.sin(a) * 1.15, 0, -Math.cos(a) * 1.15, 6); }
    // o galho grosso do balanço: sai do tronco, fica quase deitado onde as cordas dão a volta e termina em galhos finos
    if (pega) {
      const { x, y, z } = BALANCO, c = new THREE.CatmullRomCurve3([pega, V(pega.x + 0.42, 2.79, (pega.z + z) / 2), V(11.55, 2.9, z - 0.05), V(x - 0.3, y, z), V(x + 0.3, y, z), V(13.0, 2.97, z + 0.05), V(13.6, 3.14, z + 0.2), V(14.1, 3.42, z + 0.3)]), N = 40, L = c.getLength(), raio = (k) => 0.027 + 0.083 * (1 - k) ** 0.8 + 0.085 * Math.exp(-k * 16), g = new THREE.TubeGeometry(c, N, 1, 11), q = g.attributes.position, m = V(0, 0, 0);
      for (let i = 0; i <= N; i++) { c.getPointAt(i / N, m); for (let j = 0; j <= 11; j++) { const n = i * 12 + j, a = (j % 11) * 1.7, r = raio(i / N) * (1 + 0.07 * Math.sin(a * 2 + i * 0.9) + 0.05 * Math.sin(a + i * 2.3)); q.setXYZ(n, m.x + (q.getX(n) - m.x) * r, m.y + (q.getY(n) - m.y) * r, m.z + (q.getZ(n) - m.z) * r); } } g.computeVertexNormals(); B.geo('casca', g, B.M(0, 0, 0), '#cfc6ba', L * 1.2, 2);
      const em = (k) => c.getPointAt(k), d = (a, b, e) => V(a, b, e).normalize(); ramo(em(1), d(0.9, 0.5, 0.25), 0.42, 0.027, 3); ramo(em(0.86), d(0.5, 0.35, -0.8), 0.46, 0.026, 3); ramo(em(0.74), d(0.35, 0.9, 0.35), 0.5, 0.03, 3); ramo(em(0.3), d(0.3, 0.85, -0.5), 0.52, 0.034, 3);
      for (const s of [-1, 1]) for (const [u, t] of [[-0.022, 0.08], [0, -0.05], [0.022, 0.1]]) B.geo('papelao', new THREE.TorusGeometry(0.083, 0.0115, 7, 22), B.M(x + s * 0.23 + u, y, z, 0, PI / 2 + t, 0), '#a08a60', 12, 1);
    }
  }

  // ------------------------------------------------------------ balanço
  // um pêndulo preso no galho: o vento mexe de leve, e quem encosta no assento empurra. gente: até onde vai com alguém sentado
  balanco() {
    const { x, y, z, l } = BALANCO, K = new Builder(); for (const s of [-1, 1]) { K.cyl('papelao', 0.0145, 0.0145, l - 0.07, s * 0.23, -0.07 - (l - 0.07) / 2, 0, '#a08a60', 0, 0, 0, 7); K.soft('papelao', 0.045, 0.06, 0.045, s * 0.23, -0.1, 0.0, '#8f7a52', 0, 0, 0, 3); K.soft('papelao', 0.042, 0.05, 0.042, s * 0.23, -l - 0.045, 0, '#8f7a52', 0, 0, 0, 3); K.cyl('papelao', 0.011, 0.004, 0.07, s * 0.23, -l - 0.1, 0, '#a08a60', 0, 0, s * 0.1, 6); }
    K.box('tabua', 0.6, 0.034, 0.21, 0, -l, 0, '#6b5d4a'); const g = K.build(); g.position.set(x, y, z); this.g.add(g); this.bal = { g, a: 0.02, v: 0, maior: 0 }; this.gente = 0;
  }
  balanca(dt, t, corpos, vendo) {
    const q = this.bal; if (!q) return; q.g.visible = vendo; const h = Math.min(dt, 0.05), { x, z, l } = BALANCO; let f = -Math.sin(q.a) * (9.81 / l) - q.v * 0.085 + (Math.sin(t * 0.61) * Math.sin(t * 0.23 + 1) + 0.5 * Math.sin(t * 1.9)) * 0.055;
    if (this.gente) f += Math.sign(q.v || 1) * clamp((this.gente - q.maior) * 3.2, -0.3, 0.9); for (const [cx, cy, cz] of corpos) { const d = z - l * Math.sin(q.a) - cz, e = Math.abs(cx - x); if (e < 0.5 && Math.abs(d) < 0.42 && cy < 1.2) f -= Math.sign(d || 1) * (1 - Math.abs(d) / 0.42) * 15; }
    const v0 = q.v; q.v += f * h; q.a = clamp(q.a + q.v * h, -0.9, 0.9); q.g.rotation.x = q.a; if (v0 * q.v < 0) { q.maior = Math.abs(q.a); if (q.maior > 0.085) this.aoRanger?.(q.maior); }
  }

  // capim de verdade, em quadras que somem quando estão fora da vista
  capim() {
    this.grama = new THREE.Group(); this.g.add(this.grama); const Q = 6;
    const m = lit(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.9 })), base = m.onBeforeCompile;
    m.onBeforeCompile = (s) => { base(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; attribute float aH;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float w = sin(uTime * 1.3 + transformed.x * 0.7 + transformed.z * 0.5) + 0.5 * sin(uTime * 2.9 + transformed.x * 2.1); transformed.x += w * aH * 0.10; transformed.z += w * aH * 0.05; }'); }; m.customProgramCacheKey = () => 'capim';
    const livre = (x, z) => { if (H.dentro(x, 0.5, z)) return 0; if (z > 11.8 && z < 14.1 && x > 6.1) return 0; if (x > 18.4 && x < 22.2 && z > 14) return 0.03; if (Math.abs(x - 8) < 0.55 && z > 14) return 0.12; if (x > 23 && x < 24.7 && z > -1.6 && z < 14) return 0.03; if (x > -1.7 && x < 0 && z > -1.4 && z < 5) return 0.03; if (z > -1.4 && z < 0 && x > -0.2 && x < 23.2) return 0.04; if (x > 7.4 && x < 8.8 && z > -8.4 && z < 0) return 0.1; if (z > -8.4 && z < -7.2 && x > 8.8 && x < 16.8) return 0.1; return 1; };
    for (let gx = G.x0; gx < G.x1; gx += Q) for (let gz = G.z0; gz < G.z1 + 2; gz += Q) {
      const P = [], N = [], C = [], A = [];
      for (let i = 0; i < Q * Q * 34; i++) {
        const x = R(gx, gx + Q), z = R(gz, gz + Q); if (z > 23.8 || R() > livre(x, z)) continue; const t = noise((x + 40) / 64, (z + 40) / 64, 24), borda = Math.min(x - G.x0, G.x1 - x, z - G.z0, Math.abs(G.z1 - z)), h = (0.05 + t * t * 0.2 + (borda < 0.5 ? 0.16 : 0)) * R(0.6, 1.25), a = R(0, 6.3), w = R(0.006, 0.012), l = R(0.15, 0.6) * h, b = R(0, 6.3), k = R(0.6, 1.15), s = t > 0.55 ? 1 : 0.75;
        const c = R() < 0.3 ? [0.16 * k, 0.125 * k, 0.05 * k] : [0.055 * k * s, 0.085 * k * s, 0.028 * k]; P.push(x - Math.cos(a) * w, -0.02, z - Math.sin(a) * w, x + Math.cos(a) * w, -0.02, z + Math.sin(a) * w, x + Math.cos(b) * l, h, z + Math.sin(b) * l); for (let q = 0; q < 3; q++) { N.push(Math.cos(b) * 0.35, 0.93, Math.sin(b) * 0.35); const d = q < 2 ? 0.4 : 1.25; C.push(c[0] * d, c[1] * d, c[2] * d); A.push(q < 2 ? 0 : h * 2.4); }
      }
      if (!P.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aH', new THREE.Float32BufferAttribute(A, 1)); const q = new THREE.Mesh(g, m); q.receiveShadow = true; q.userData.sem = 1; this.grama.add(q);
    }
  }

  // ------------------------------------------------------------ céu
  ceu() {
    this.uc = { t: U.uTime, L: { value: LUA.clone() }, dia: { value: 0 }, uNz: U.uNz };
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, toneMapped: false, uniforms: this.uc, vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position = p; }',
      fragmentShader: `varying vec3 d; uniform float t, dia; uniform vec3 L; uniform sampler2D uNz; float h(vec3 p){ p = fract(p * vec3(.1031, .103, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
      void main(){ vec3 v = normalize(d); float y = max(v.y, 0.), m = max(dot(v, L), 0.); vec2 p = v.xz / (y + .16);
        float n = textureLod(uNz, p * .045 + t * .0011, 0.).r * .62 + textureLod(uNz, p * .13 - t * .0017, 0.).g * .38, nv = smoothstep(.44, .78, n) * smoothstep(.0, .22, v.y);
        vec3 c = mix(vec3(.028, .04, .066), vec3(.006, .010, .021), smoothstep(0., .6, y)); c += vec3(.07, .05, .028) * exp(-y * 13.) * .55;
        vec3 q = floor(v * 190.); float s = h(q), e = step(.9972, s) * smoothstep(.62, .1, length(fract(v * 190.) - .5)); c += e * (.25 + .6 * fract(s * 913.)) * (.7 + .3 * sin(t * 2.6 + s * 6000.)) * (1. - nv) * smoothstep(.05, .3, y);
        float disco = smoothstep(.99935, .99955, m); vec3 lu = vec3(.92, .95, 1.); vec2 mp = (v - L * m).xz * 42.; float cr = textureLod(uNz, mp * .19 + .37, 0.).r; c = mix(c, lu * (.95 + .9 * cr), disco * (1. - nv * .75)); c += lu * (exp((m - 1.) * 900.) * .34 + exp((m - 1.) * 60.) * .055) * (1. - nv * .45);
        vec3 cl = mix(vec3(.014, .019, .03), vec3(.20, .24, .32), exp((m - 1.) * 9.) * (.35 + .65 * smoothstep(.9, .5, n))); c = mix(c, cl, nv * .86);
        vec3 a = mix(vec3(1.5, 1.05, .74), vec3(.52, .72, 1.05), smoothstep(0., .5, y)); a += vec3(2.6, 1.7, .9) * (exp((m - 1.) * 24.) * .8 + exp((m - 1.) * 900.) * 6.); a = mix(a, vec3(1.35, 1.16, 1.02), nv * .55); gl_FragColor = vec4(mix(c, a, dia), 1.); }` });
    this.cupula = new THREE.Mesh(new THREE.SphereGeometry(60, 48, 24), m); this.cupula.frustumCulled = false; this.cupula.renderOrder = -10; this.cupula.userData.sem = 1; this.g.add(this.cupula);
  }

  // mata e casas distantes, recortadas contra o céu
  horizonte() {
    const faz = (seed, casas) => canvasTex(4096, 512, (g, W, h) => {
      sd = seed; g.clearRect(0, 0, W, h); g.fillStyle = '#fff'; const topo = (x) => h * (0.62 - 0.1 * noise(x / W, 0.3, 9) - 0.06 * noise(x / W, 0.7, 40)); g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= W; x += 6) g.lineTo(x, topo(x) + R(-5, 5)); g.lineTo(W, h); g.fill(); g.strokeStyle = '#fff';
      const br = (x, y, a, l, t) => { if (l < 5) return; const x1 = x + Math.cos(a) * l, y1 = y + Math.sin(a) * l; g.lineWidth = t; g.beginPath(); g.moveTo(x, y); g.lineTo(x1, y1); g.stroke(); br(x1, y1, a - R(0.2, 0.55), l * R(0.62, 0.8), t * 0.66); br(x1, y1, a + R(0.2, 0.55), l * R(0.62, 0.8), t * 0.66); };
      for (let i = 0; i < 62; i++) { const x = R(20, W - 20); if (i % 3 === 0) { const y = topo(x) + 60, H2 = R(130, 230); g.beginPath(); g.moveTo(x, y - H2); for (let k = 0; k < 9; k++) { g.lineTo(x + (k + 1) * R(3.4, 5.4), y - H2 + ((k + 1) * H2) / 9); g.lineTo(x + k * 3, y - H2 + ((k + 1) * H2) / 9 - 6); } g.lineTo(x, y); for (let k = 8; k >= 0; k--) { g.lineTo(x - (k + 1) * R(3.4, 5.4), y - H2 + ((k + 1) * H2) / 9); g.lineTo(x - k * 3, y - H2 + ((k + 1) * H2) / 9 - 6); } g.fill(); } else br(x, topo(x) + 40, -1.57 + R(-0.1, 0.1), R(34, 62), R(5, 9)); }
      if (casas) for (const x of [620, 1750, 3300]) { const y = topo(x) + 20; g.fillRect(x - 70, y - 70, 140, 120); g.beginPath(); g.moveTo(x - 86, y - 66); g.lineTo(x, y - 130); g.lineTo(x + 86, y - 66); g.fill(); }
    });
    const luzes = canvasTex(4096, 512, (g, W, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, W, h); const topo = (x) => h * (0.62 - 0.1 * noise(x / W, 0.3, 9) - 0.06 * noise(x / W, 0.7, 40)); for (const [x, w] of [[620, 1], [1750, 0], [3300, 1]]) { const y = topo(x) + 20; g.fillStyle = '#ffb45a'; if (w) g.fillRect(x - 40, y - 34, 22, 28); g.fillRect(x + 20, y - 34, 22, 28); g.fillStyle = '#000'; for (const u of [-29, 31]) g.fillRect(x + u - 1, y - 34, 3, 28); } });
    this.mata = [[56, 15, '#080c14', 4171, 1], [47, 11, '#05080d', 911, 0]].map(([r, h, c, s, k]) => { const t = faz(s, k); t.wrapS = THREE.RepeatWrapping; const m = new THREE.MeshBasicMaterial({ map: t, color: c, alphaTest: 0.5, side: THREE.BackSide, toneMapped: false }); if (k) m.onBeforeCompile = (q) => { q.uniforms.lz = { value: luzes }; q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D lz;').replace('#include <opaque_fragment>', 'outgoingLight += texture2D(lz, vMapUv).rgb * .9;\n#include <opaque_fragment>'); }; const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 64, 1, true), m); o.position.set(8, h / 2 - (k ? 3.2 : 2.6), 4); o.rotation.y = s; o.userData.sem = 1; this.g.add(o); return o; });
  }

  // ------------------------------------------------------------ sombra do céu
  // um único mapa de profundidade, visto da lua, refeito só quando o céu muda
  sombra(r, scene) {
    const N = 2048, d = this.uc.L.value, c = V(8, 2, 4), R0 = 27; this.cs ||= new THREE.OrthographicCamera(-R0, R0, R0, -R0, 1, 90); if (!this.rs) { this.rs = new THREE.WebGLRenderTarget(N, N); const t = new THREE.DepthTexture(N, N, THREE.UnsignedIntType); t.minFilter = t.magFilter = THREE.NearestFilter; this.rs.depthTexture = t; }
    const k = this.cs; k.position.copy(c).addScaledVector(d, 45); k.up.set(0, 1, 0); k.lookAt(c); k.updateMatrixWorld(true); k.updateProjectionMatrix();
    const vis = [], some = (o) => { if (o.visible) { vis.push(o); o.visible = false; } }; this.sm ||= new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
    // só entra na sombra o que está do lado de fora
    scene.children.forEach((o) => { if (o !== this.w.g) some(o); }); this.w.g.children.forEach((o) => { if (o !== this.g && o !== this.w.casa && !this.w.portasFora.includes(o)) some(o); }); this.w.casa.children.forEach((m) => { if (!m.name.endsWith('@fora')) some(m); else if (!m.visible) { m.visible = true; } }); this.g.traverse((o) => { if (o.userData.sem || o.userData.fixo) some(o); });
    const ant = r.getRenderTarget(), au = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; scene.overrideMaterial = this.sm; r.setRenderTarget(this.rs); r.clear(); r.render(scene, k); scene.overrideMaterial = null; r.setRenderTarget(ant); r.shadowMap.autoUpdate = au; vis.forEach((o) => { o.visible = true; });
    U.uMS.value = this.rs.depthTexture; U.uMM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(k.projectionMatrix).multiply(k.matrixWorldInverse); this.suja = false;
  }
  dia(on) {
    if (this.manha === on) return; this.manha = on; this.uc.dia.value = on ? 1 : 0; this.uc.L.value.copy(on ? SOL : LUA); U.uMD.value.copy(this.uc.L.value); U.uMC.value.setRGB(...(on ? [3.4, 2.7, 1.9] : [0.30, 0.41, 0.60])); U.uMA.value.setRGB(...(on ? [0.5, 0.55, 0.66] : [0.030, 0.042, 0.066]));
    this.mata.forEach((m, i) => m.material.color.set(on ? (i ? '#5a5a44' : '#8a8a80') : i ? '#05080d' : '#080c14')); this.suja = true;
  }
  update(cam) { this.cupula.position.set(cam.x, 0, cam.z); const l = H.levelOf(cam.y - 1.2); this.grama.visible = l >= 0 && this.w.vendoFora; }
}
export { grime };

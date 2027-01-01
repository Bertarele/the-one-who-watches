// Simulação de tecido: pontos com massa ligados por fios (integração de Verlet).
import * as THREE from 'three';
import { mat, lit, noise } from './materials.js';

const STEP = 1 / 60;

// Grade de cols × rows pontos. `fecha` une a última coluna à primeira (saia).
export class Pano {
  constructor(cols, rows, fecha, o = {}) {
    this.c = cols; this.r = rows; this.fecha = fecha; this.o = { grav: 9.8, atrito: 0.985, iter: 6, ...o };
    const n = (this.n = cols * rows); this.p = new Float32Array(n * 3); this.q = new Float32Array(n * 3); this.fix = new Uint8Array(n); this.acc = 0; this.t = Math.random() * 50; this.L = []; this.col = []; this.chao = -1e9; this.vento = null;
    const ligs = [], add = (a, b, k) => ligs.push(a, b, k), C = fecha ? cols : cols - 1;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const i = y * cols + x, d = y * cols + ((x + 1) % cols), ok = x < C;
      if (y < rows - 1) add(i, i + cols, 1); if (ok) add(i, d, 1);
      if (y < rows - 1 && ok) { add(i, d + cols, 0.4); add(d, i + cols, 0.4); }
      if (y < rows - 2) add(i, i + cols * 2, 0.12); if (x < C - 1 || fecha) add(i, y * cols + ((x + 2) % cols), fecha ? 0.3 : 0.12); // resistência à dobra
      if (fecha && y > 1) { add(i, y * cols + ((x + 5) % cols), 0.16); if (x < cols / 2) add(i, y * cols + ((x + (cols >> 1)) % cols), 0.05); } // a barra tende a ficar aberta
    }
    this.lig = ligs; this.m = ligs.length / 3; this.rest = new Float32Array(this.m); this.cai = new Float32Array(n);
  }
  // guarda o tamanho dos fios a partir da forma `f` (Float32Array), vezes a escala
  medir(f, s = 1) {
    const d = (a, b) => Math.hypot(f[a * 3] - f[b * 3], f[a * 3 + 1] - f[b * 3 + 1], f[a * 3 + 2] - f[b * 3 + 2]);
    for (let i = 0; i < this.m; i++) this.rest[i] = d(this.lig[i * 3], this.lig[i * 3 + 1]) * s;
    for (let x = 0; x < this.c; x++) { let l = 0; for (let y = 1; y < this.r; y++) { l += d((y - 1) * this.c + x, y * this.c + x) * s; this.cai[y * this.c + x] = l * 1.02; } }
  }
  por(f) { this.p.set(f); this.q.set(f); this.acc = 0; }
  passo() {
    const { p, q, fix, n, c, rest, lig, m, col, cai } = this, { grav, atrito, iter } = this.o, h2 = STEP * STEP; this.t += STEP; const w = this.vento;
    for (let i = 0; i < n; i++) {
      if (fix[i]) continue; const a = i * 3; let ax = 0, az = 0, ay = -grav;
      if (w) { const s = w(this.t, p[a], p[a + 1], p[a + 2], i); ax = s[0]; ay += s[1]; az = s[2]; }
      for (let k = 0; k < 3; k++) { const v = p[a + k], d = Math.max(-0.09, Math.min(0.09, (v - q[a + k]) * atrito)); q[a + k] = v; p[a + k] = v + d + (k === 0 ? ax : k === 1 ? ay : az) * h2; }
    }
    for (let it = 0; it < iter; it++) {
      for (let i = 0; i < m; i++) {
        const A = lig[i * 3], B = lig[i * 3 + 1], a = A * 3, b = B * 3, fa = fix[A], fb = fix[B]; if (fa && fb) continue;
        const x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], l = Math.sqrt(x * x + y * y + z * z) || 1e-6, e = ((l - rest[i]) / l) * lig[i * 3 + 2], ka = fa ? 0 : fb ? 1 : 0.5, kb = fb ? 0 : fa ? 1 : 0.5;
        p[a] += x * e * ka; p[a + 1] += y * e * ka; p[a + 2] += z * e * ka; p[b] -= x * e * kb; p[b + 1] -= y * e * kb; p[b + 2] -= z * e * kb;
      }
      if (it & 1 || it === iter - 1) this.bater();
    }
    // nada estica além do comprimento do pano
    for (let i = c; i < n; i++) { if (fix[i]) continue; const a = i * 3, b = (i % c) * 3, x = p[a] - p[b], y = p[a + 1] - p[b + 1], z = p[a + 2] - p[b + 2], l = Math.sqrt(x * x + y * y + z * z), L = cai[i]; if (l > L) { const k = L / l; p[a] = p[b] + x * k; p[a + 1] = p[b + 1] + y * k; p[a + 2] = p[b + 2] + z * k; } }
    void col;
  }
  // cápsulas: [ax, ay, az, bx, by, bz, raio]
  bater() {
    const { p, q, fix, n, col, chao } = this;
    for (const C of col) {
      const [ax, ay, az, bx, by, bz, r] = C, dx = bx - ax, dy = by - ay, dz = bz - az, dd = dx * dx + dy * dy + dz * dz || 1e-9;
      const x0 = Math.min(ax, bx) - r, x1 = Math.max(ax, bx) + r, y0 = Math.min(ay, by) - r, y1 = Math.max(ay, by) + r, z0 = Math.min(az, bz) - r, z1 = Math.max(az, bz) + r;
      for (let i = 0; i < n; i++) {
        const a = i * 3, x = p[a], y = p[a + 1], z = p[a + 2]; if (fix[i] || x < x0 || x > x1 || y < y0 || y > y1 || z < z0 || z > z1) continue;
        const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / dd)), ex = x - ax - dx * t, ey = y - ay - dy * t, ez = z - az - dz * t, l = Math.sqrt(ex * ex + ey * ey + ez * ez);
        if (l < r && l > 1e-6) { const k = r / l - 1; p[a] += ex * k; p[a + 1] += ey * k; p[a + 2] += ez * k; for (let j = 0; j < 3; j++) q[a + j] += (p[a + j] - q[a + j]) * 0.25; } // o atrito arrasta o pano junto
      }
    }
    for (let i = 0; i < n; i++) { const a = i * 3; if (!fix[i] && p[a + 1] < chao) { p[a + 1] = chao; q[a] += (p[a] - q[a]) * 0.5; q[a + 2] += (p[a + 2] - q[a + 2]) * 0.5; } }
  }
  andar(dt) { this.acc = Math.min(this.acc + dt, STEP * 3); let k = 0; while (this.acc >= STEP) { this.acc -= STEP; this.passo(); k++; } return k; }

  // malha: com `fecha`, a costura repete a primeira coluna para a textura dar a volta
  malha(material, ru = 1, rv = 1) {
    const { c, r } = this, W = this.fecha ? c + 1 : c, g = new THREE.BufferGeometry(), uv = [], ix = [];
    for (let y = 0; y < r; y++) for (let x = 0; x < W; x++) { uv.push((x / (W - 1)) * ru, (1 - y / (r - 1)) * rv); if (y < r - 1 && x < W - 1) { const o = y * W + x; ix.push(o, o + W, o + 1, o + 1, o + W, o + W + 1); } }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(W * r * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(W * r * 3), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    g.attributes.position.usage = g.attributes.normal.usage = THREE.DynamicDrawUsage; this.W = W; this.geo = g; const m = new THREE.Mesh(g, material); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m;
  }
  // leva os pontos para a malha; M converte do mundo para o espaço dela
  desenhar(M) {
    const { c, r, W, p, fecha } = this, P = this.geo.attributes.position.array, N = this.geo.attributes.normal.array, e = M?.elements;
    for (let y = 0; y < r; y++) for (let x = 0; x < W; x++) { const a = (y * c + (x % c)) * 3, o = (y * W + x) * 3, X = p[a], Y = p[a + 1], Z = p[a + 2]; if (e) { P[o] = e[0] * X + e[4] * Y + e[8] * Z + e[12]; P[o + 1] = e[1] * X + e[5] * Y + e[9] * Z + e[13]; P[o + 2] = e[2] * X + e[6] * Y + e[10] * Z + e[14]; } else { P[o] = X; P[o + 1] = Y; P[o + 2] = Z; } }
    for (let y = 0; y < r; y++) for (let x = 0; x < W; x++) {
      const l = fecha ? (x - 1 + c) % c : Math.max(0, x - 1), d = fecha ? (x + 1) % c : Math.min(W - 1, x + 1), u = Math.max(0, y - 1), b = Math.min(r - 1, y + 1), A = (y * W + d) * 3, B = (y * W + l) * 3, C = (b * W + x) * 3, D = (u * W + x) * 3, o = (y * W + x) * 3;
      const ax = P[A] - P[B], ay = P[A + 1] - P[B + 1], az = P[A + 2] - P[B + 2], bx = P[C] - P[D], by = P[C + 1] - P[D + 1], bz = P[C + 2] - P[D + 2], nx = by * az - bz * ay, ny = bz * ax - bx * az, nz = bx * ay - by * ax, k = 1 / (Math.hypot(nx, ny, nz) || 1); N[o] = nx * k; N[o + 1] = ny * k; N[o + 2] = nz * k;
    }
    this.geo.attributes.position.needsUpdate = this.geo.attributes.normal.needsUpdate = true;
  }
}

// ------------------------------------------------------------ cortinas
const panos = {};
const tecido = (cor) => { if (panos[cor]) return panos[cor]; const m = mat('tecido').clone(); m.vertexColors = false; m.color = new THREE.Color(cor); m.side = THREE.DoubleSide; return (panos[cor] = lit(m)); };

export class Cortina {
  // eixo: direção da parede; dentro: para onde fica o cômodo; topo preso no varão
  constructor(pai, { x, y, z, larg, alt, eixo, dentro, cor, nivel }) {
    const C = 15, R = 13, pn = (this.pano = new Pano(C, R, false, { iter: 5, atrito: 0.98 })), f = new Float32Array(C * R * 3); Object.assign(this, { x, y, z, nivel, dentro, eixo, ativa: false });
    const fr = Math.random() * 9;
    for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) { const u = (i / (C - 1) - 0.5) * larg, dobra = Math.sin(i * 1.9 + fr) * 0.05, a = (j * C + i) * 3; f[a] = x + eixo[0] * u + dentro[0] * dobra; f[a + 1] = y - (j / (R - 1)) * alt; f[a + 2] = z + eixo[1] * u + dentro[1] * dobra; }
    pn.medir(f, 1); pn.por(f); for (let i = 0; i < C; i++) pn.fix[i] = 1; pn.chao = y - alt - 0.02;
    pn.vento = (t, px, py, pz) => { const k = this.sopro * (0.35 + 0.65 * ((y - py) / alt)), g = Math.max(0, noise(t * 0.021 + x * 0.1 + z * 0.13, 0.37, 64) - 0.42) * 8 * k, b = Math.sin(t * 2.7 + px * 5 + pz * 4 + py * 3) * 0.9 * k; return [dentro[0] * (g + b), 0, dentro[1] * (g + b)]; };
    this.sopro = 0.5; const s = 1 / 0.5; this.mesh = pn.malha(tecido(cor), larg * 1.6 * s, alt * s); this.mesh.frustumCulled = true; pai.add(this.mesh); for (let i = 0; i < 40; i++) pn.passo(); pn.desenhar(); this.mesh.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, y - alt / 2, z), alt * 0.75);
  }
  // corpos: [x, y do chão, z] de quem pode esbarrar
  update(dt, cam, corpos, sopro) {
    const d = Math.hypot(cam.x - this.x, cam.z - this.z); if (Math.abs(cam.y - this.y) > 2.6 || d > 8.5) { this.ativa = false; return; }
    this.sopro = sopro; const D = this.dentro, col = this.pano.col; col.length = 0; for (const [x, y, z, r = 0.27] of corpos) if (Math.abs(x - this.x) < 1.6 && Math.abs(z - this.z) < 1.6) col.push([x, y, z, x, y + 1.5, z, r]);
    if (this.pano.andar(dt)) { // a parede fica atrás
      const { p, n, c } = this.pano; for (let i = c; i < n; i++) { const a = i * 3, k = (p[a] - this.x) * D[0] + (p[a + 2] - this.z) * D[1]; if (k < -0.06) { p[a] -= D[0] * (k + 0.06); p[a + 2] -= D[1] * (k + 0.06); } } this.pano.desenhar();
    } this.ativa = true;
  }
}

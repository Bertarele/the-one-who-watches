// Junta milhares de peças simples em poucas malhas (uma por material e cômodo).
import * as THREE from 'three';
import { mat, SCALE } from './materials.js';
import { peca } from './modelos.js';

const _c = new THREE.Color();
const colCache = {};
export function rgb(c) {
  if (Array.isArray(c)) return c;
  if (!c) return [1, 1, 1];
  return (colCache[c] ||= (_c.set(c), [_c.r, _c.g, _c.b]));
}
const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _e = new THREE.Euler(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _nm = new THREE.Matrix3();

// Índices das 12 tiras e dos 8 cantos do chanfro, achados uma vez a partir das 24 pontas das faces.
const BEVEL = (() => {
  const F = [[2, 1, [[-1, -1], [1, -1], [1, 1], [-1, 1]], 0, 1], [2, -1, [[1, -1], [-1, -1], [-1, 1], [1, 1]], 0, 1], [0, 1, [[1, -1], [-1, -1], [-1, 1], [1, 1]], 2, 1], [0, -1, [[-1, -1], [1, -1], [1, 1], [-1, 1]], 2, 1], [1, 1, [[-1, 1], [1, 1], [1, -1], [-1, -1]], 0, 2], [1, -1, [[-1, -1], [1, -1], [1, 1], [-1, 1]], 0, 2]];
  const at = {}, P = [], E = 0.2; F.forEach(([ax, s, cs, u, v], f) => cs.forEach(([a, b], i) => { const p = [0, 0, 0], q = [0, 0, 0]; p[ax] = q[ax] = s; p[u] = a; p[v] = b; q[u] = a * (1 - E); q[v] = b * (1 - E); at[f + p.join()] = f * 4 + i; P[f * 4 + i] = q; }));
  const out = [], tri = (a, b, c) => { const [p, q, r] = [P[a], P[b], P[c]], m = [0, 1, 2].map((i) => q[i] - p[i]), n = [0, 1, 2].map((i) => r[i] - p[i]), x = [m[1] * n[2] - m[2] * n[1], m[2] * n[0] - m[0] * n[2], m[0] * n[1] - m[1] * n[0]], fora = x[0] * (p[0] + q[0] + r[0]) + x[1] * (p[1] + q[1] + r[1]) + x[2] * (p[2] + q[2] + r[2]); out.push(...(fora > 0 ? [a, b, c] : [a, c, b])); };
  const face = (ax, s) => F.findIndex((f) => f[0] === ax && f[1] === s);
  for (let a = 0; a < 3; a++) for (let b = a + 1; b < 3; b++) for (const s of [-1, 1]) for (const t of [-1, 1]) { const c = 3 - a - b, v = (k) => { const p = [0, 0, 0]; p[a] = s; p[b] = t; p[c] = k; return p.join(); }, f = face(a, s), g = face(b, t), [p, q, r, w] = [at[f + v(-1)], at[f + v(1)], at[g + v(1)], at[g + v(-1)]]; tri(p, q, r); tri(p, r, w); }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) { const v = [x, y, z].join(); tri(at[face(0, x) + v], at[face(1, y) + v], at[face(2, z) + v]); }
  return out;
})();

export class Builder {
  constructor() { this.b = new Map(); this.pecas = []; this.vidros = []; this.zone = 'z'; this.base = new THREE.Matrix4(); }

  buf(m) {
    const k = `${m}|${this.zone}|${this.dono || ''}`;
    let b = this.b.get(k);
    if (!b) this.b.set(k, (b = { m, zone: this.zone, dono: this.dono, p: [], n: [], u: [], c: [], i: [], w: null }));
    return b;
  }

  // pontos em ordem anti-horária vistos de frente
  // wet: quanto de água aquele piso junta (0 a 1)
  quad(m, pts, uv, col, wet = 0) {
    const b = this.buf(m), o = b.p.length / 3, c = rgb(col);
    const [a, q, d] = pts;
    const nx = (q[1] - a[1]) * (d[2] - a[2]) - (q[2] - a[2]) * (d[1] - a[1]), ny = (q[2] - a[2]) * (d[0] - a[0]) - (q[0] - a[0]) * (d[2] - a[2]), nz = (q[0] - a[0]) * (d[1] - a[1]) - (q[1] - a[1]) * (d[0] - a[0]);
    const l = Math.hypot(nx, ny, nz) || 1;
    for (let i = 0; i < 4; i++) { b.p.push(...pts[i]); b.n.push(nx / l, ny / l, nz / l); b.u.push(uv[i][0], uv[i][1]); b.c.push(...c); }
    if (wet) { b.w ||= []; for (let i = 0; i < 4; i++) b.w[o + i] = wet; }
    b.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }

  geo(m, g, M, col, su = 1, sv = 1) {
    const b = this.buf(m), o = b.p.length / 3, c = rgb(col);
    const P = g.attributes.position, N = g.attributes.normal, Uv = g.attributes.uv, K = g.attributes.color;
    const W = M.clone().premultiply(this.base); _nm.getNormalMatrix(W);
    for (let i = 0; i < P.count; i++) {
      _v.fromBufferAttribute(P, i).applyMatrix4(W); _n.fromBufferAttribute(N, i).applyMatrix3(_nm).normalize();
      b.p.push(_v.x, _v.y, _v.z); b.n.push(_n.x, _n.y, _n.z); b.u.push(Uv ? Uv.getX(i) * su : 0, Uv ? Uv.getY(i) * sv : 0); if (K) b.c.push(c[0] * K.getX(i), c[1] * K.getY(i), c[2] * K.getZ(i)); else b.c.push(...c);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) b.i.push(o + g.index.getX(i)); else for (let i = 0; i < P.count; i++) b.i.push(o + i);
  }

  // móvel baixado: entra inteiro, com a malha e o material dele
  peca(n, tam, x = 0, y = 0, z = 0, ry = 0, cor = null) { this.pecas.push({ n, tam, W: this.M(x, y, z, 0, ry).premultiply(this.base), cor, zone: this.zone, dono: this.dono }); }

  // gaveta ou porta que se abre (gavetas.js). faz: a frente, que fechada entra na malha da casa; caixa: o resto, só visto aberto. so: nunca entra na malha
  abrivel(o) { const era = new Map(); for (const [k, b] of this.b) era.set(k, b.i.length); if (!o.so) o.faz(this); const faixas = []; for (const [k, b] of this.b) { const a = era.get(k) || 0; if (b.i.length > a) faixas.push({ b, a, n: b.i.length - a }); } (this.abriveis ||= []).push({ ...o, faixas, W: this.base.clone(), zone: this.zone, id: `${this.movel}_${o.id ?? (this.nAbre = (this.nAbre ?? -1) + 1)}` }); }

  // vidro de espelho (reflexos.js). forma: [largura, altura] ou o contorno, a partir do centro
  vidro(forma, x, y, z) { this.vidros.push({ forma, W: this.M(x, y, z).premultiply(this.base), zone: this.zone }); }

  M(x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    return new THREE.Matrix4().compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
  }

  // x,y,z = centro da peça
  box(m, w, h, d, x, y, z, col, rx, ry, rz) {
    const k = SCALE[m] || 1, W = this.M(x, y, z, rx, ry, rz).premultiply(this.base);
    const b = this.buf(m), c = rgb(col); _nm.getNormalMatrix(W);
    const X = w / 2, Y = h / 2, Z = d / 2, off = (x * 3.7 + z * 5.3 + y * 2.1) % 1, o0 = b.p.length / 3;
    // quinas chanfradas: cada face recua um pouco e tiras inclinadas ligam as faces, pegando a luz
    const e = Math.min(0.007, Math.min(w, h, d) * 0.22), x1 = X - e, y1 = Y - e, z1 = Z - e;
    const f = (n, a, q, g2, i2, uw, uh) => {
      const o = b.p.length / 3; _n.set(...n).applyMatrix3(_nm).normalize();
      const long = uw >= uh; // veio no sentido do comprimento
      const uv = [[0, 0], [uw, 0], [uw, uh], [0, uh]];
      [a, q, g2, i2].forEach((p, i) => { (b.q ||= [])[o + i] = [p[0] < 0 ? -X : X, p[1] < 0 ? -Y : Y, p[2] < 0 ? -Z : Z]; _v.set(...p).applyMatrix4(W); b.p.push(_v.x, _v.y, _v.z); b.n.push(_n.x, _n.y, _n.z); b.c.push(...c); b.u.push((long ? uv[i][0] : uv[i][1]) / k + off, (long ? uv[i][1] : uv[i][0]) / k + off * 2); });
      b.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
    };
    f([0, 0, 1], [-x1, -y1, Z], [x1, -y1, Z], [x1, y1, Z], [-x1, y1, Z], w, h);
    f([0, 0, -1], [x1, -y1, -Z], [-x1, -y1, -Z], [-x1, y1, -Z], [x1, y1, -Z], w, h);
    f([1, 0, 0], [X, -y1, z1], [X, -y1, -z1], [X, y1, -z1], [X, y1, z1], d, h);
    f([-1, 0, 0], [-X, -y1, -z1], [-X, -y1, z1], [-X, y1, z1], [-X, y1, -z1], d, h);
    f([0, 1, 0], [-x1, Y, z1], [x1, Y, z1], [x1, Y, -z1], [-x1, Y, -z1], w, d);
    f([0, -1, 0], [-x1, -Y, -z1], [x1, -Y, -z1], [x1, -Y, z1], [-x1, -Y, z1], w, d);
    for (const i of BEVEL) b.i.push(o0 + i);
  }

  cyl(m, rt, rb, h, x, y, z, col, rx, ry, rz, seg = 14, open = false) {
    const k = SCALE[m] || 1; this.geo(m, new THREE.CylinderGeometry(rt, rb, h, seg, 1, open), this.M(x, y, z, rx, ry, rz), col, Math.max(0.3, (rb * 6.28) / k), h / k);
  }
  sph(m, r, x, y, z, col, sx = 1, sy = 1, sz = 1, rx, ry, rz) { this.geo(m, new THREE.SphereGeometry(r, 18, 12), this.M(x, y, z, rx, ry, rz, sx, sy, sz), col, 1, 1); }
  // almofada: caixa com cantos macios
  // travesseiro: cheio no meio, fino na costura, cantos um pouco puxados e pregas que saem deles
  almofada(m, w, h, d, x, y, z, col, rx, ry, rz) {
    const nu = 26, nv = 18, g = new THREE.BufferGeometry(), P = [], U = [], I = [], s = x * 7 + z * 3;
    for (const f of [1, -1]) { const o = P.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = Math.sin(((i / nu) * 2 - 1) * Math.PI / 2), v = Math.sin(((j / nv) * 2 - 1) * Math.PI / 2), e = Math.max(0, (1 - Math.abs(u) ** 2.8) * (1 - Math.abs(v) ** 2.8)) ** 0.44, c = Math.abs(u * v), a = Math.atan2(1 - Math.abs(v), 1 - Math.abs(u) + 1e-4);
      P.push((w / 2) * u * (1 - 0.045 * (1 - v * v)), f * (h / 2) * e * (1 + 0.05 * Math.sin(u * 3.1 + s) * Math.cos(v * 2.3 - s)) + f * 0.0045 * c * e * Math.sin(a * 13 + s), (d / 2) * v * (1 - 0.06 * (1 - u * u))); U.push((u + 1) * w, (v + 1) * d);
      if (i < nu && j < nv) { const q = o + j * (nu + 1) + i, r = q + nu + 1; f > 0 ? I.push(q, r, q + 1, q + 1, r, r + 1) : I.push(q, q + 1, r, q + 1, r + 1, r); }
    } }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return this.geo(m, g, this.M(x, y, z, rx, ry, rz), col);
  }
  soft(m, w, h, d, x, y, z, col, rx, ry, rz, e = 4) {
    const g = new THREE.BoxGeometry(w, h, d, 6, 4, 6), p = g.attributes.position, X = w / 2, Y = h / 2, Z = d / 2;
    for (let i = 0; i < p.count; i++) {
      const a = p.getX(i) / X, b = p.getY(i) / Y, c = p.getZ(i) / Z;
      const l = Math.pow(Math.abs(a) ** e + Math.abs(b) ** e + Math.abs(c) ** e, 1 / e), k = l > 1 ? 1 / l : 1;
      p.setXYZ(i, a * k * X, b * k * Y, c * k * Z);
    }
    g.computeVertexNormals();
    this.geo(m, g, this.M(x, y, z, rx, ry, rz), col, w / (SCALE[m] || 1), h / (SCALE[m] || 1));
  }
  lathe(m, prof, x, y, z, col, seg = 18) { this.geo(m, new THREE.LatheGeometry(prof.map(([a, b]) => new THREE.Vector2(a, b)), seg), this.M(x, y, z), col, 2, 1); }

  build(shadow = true) {
    const out = new THREE.Group();
    for (const b of this.b.values()) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3));
      if (b.w) { const w = new Float32Array(b.p.length / 3); b.w.forEach((v, i) => { w[i] = v; }); g.setAttribute('aWet', new THREE.BufferAttribute(w, 1)); }
      // onde cada ponto está dentro da caixa dele: o material acha as quinas por aqui
      if (b.q) { const w = new Int16Array((b.p.length / 3) * 4); b.q.forEach((v, i) => { for (let e = 0; e < 3; e++) w[i * 4 + e] = Math.max(-1, Math.min(1, v[e] / 4)) * 32767; }); g.setAttribute('aQ', new THREE.BufferAttribute(w, 4, true)); }
      g.setIndex(b.i);
      const me = new THREE.Mesh(g, mat(b.m));
      me.castShadow = me.receiveShadow = shadow; me.name = b.m + '@' + b.zone; me.userData.dono = b.dono; me.matrixAutoUpdate = true;
      b.mesh = me; out.add(me);
    }
    for (const q of this.pecas) for (const me of peca(q.n, q.tam, q.W, q.cor)) { me.name = q.n + '@' + q.zone; me.userData.dono = q.dono; me.userData.eixo = q.W; out.add(me); }
    return out;
  }
}

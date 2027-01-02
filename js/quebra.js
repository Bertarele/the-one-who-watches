// Vidro que quebra de verdade. A peça é repartida em células de Voronoi, miúdas em volta da pancada e grandes longe dela; cada célula vira um corpo que voa, bate no chão, quica e assenta.
// A mesma semente dá sempre a mesma quebra: quem volta ao jogo encontra os cacos onde eles pararam.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as H from '../shared/house.js';
import { lit } from './materials.js';

const PI = Math.PI, CIMA = new THREE.Vector3(0, 1, 0), sorte = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

// os tapetes ficam um pouco acima do piso: caco nenhum pode assentar por baixo deles
const TAPETES = H.FURNITURE.filter((f) => f.t === 'tapete').map((f) => { const [w, d] = f.r % 2 ? [f.d, f.w] : [f.w, f.d]; return [f.l * 3, f.x - w / 2, f.x + w / 2, f.z - d / 2, f.z + d / 2]; });
const altura = (x, y, z) => (TAPETES.some(([l, a, b, c, d]) => Math.abs(y - l) < 0.5 && x > a && x < b && z > c && z < d) ? 0.0126 : 0);

// contorno convexo, ponto da pancada e quantos cacos → uma lista de polígonos
export function celulas(borda, px, py, n, semente) {
  const R = sorte(semente), L = Math.max(...borda.map(([x, y]) => Math.hypot(x - px, y - py))), S = []; for (let i = 0; i < n; i++) { const a = i * 2.39996 + R() * 0.9, r = L * ((i + 0.4) / n) ** 0.95 * (0.75 + R() * 0.5); S.push([px + Math.cos(a) * r, py + Math.sin(a) * r]); }
  const out = []; for (let i = 0; i < n; i++) {
    let p = borda; for (let j = 0; j < n && p.length > 2; j++) if (j !== i) {
      const nx = S[j][0] - S[i][0], ny = S[j][1] - S[i][1], c = (nx * (S[j][0] + S[i][0]) + ny * (S[j][1] + S[i][1])) / 2, d = ([x, y]) => x * nx + y * ny - c, q = [];
      for (let k = 0; k < p.length; k++) { const a = p[k], b = p[(k + 1) % p.length], da = d(a), db = d(b); if (da <= 0) q.push(a); if (da * db < 0) { const t = da / (da - db); q.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } p = q;
    }
    if (p.length < 3) continue; let A = 0, cx = 0, cy = 0; for (let k = 0; k < p.length; k++) { const [x0, y0] = p[k], [x1, y1] = p[(k + 1) % p.length], w = x0 * y1 - x1 * y0; A += w; cx += (x0 + x1) * w; cy += (y0 + y1) * w; } if (Math.abs(A) < 4e-7) continue; out.push({ p, x: cx / (3 * A), y: cy / (3 * A), perto: Math.hypot(cx / (3 * A) - px, cy / (3 * A) - py) / L });
  } return out;
}
export const oval = (a, b, n = 40) => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * 2 * PI) * a, Math.sin((i / n) * 2 * PI) * b]);
// o espelho de mão: meia largura e meia altura do vidro, e onde ele bateu
export const ESPELHO = { a: 0.0515, b: 0.0665 }, cacosEspelho = () => celulas(oval(ESPELHO.a, ESPELHO.b), -0.004, 0.0091, 30, 77);

const lasca = (c, e) => { const s = new THREE.Shape(); c.p.forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo']((x - c.x) * 0.985, (y - c.y) * 0.985)); return new THREE.ExtrudeGeometry(s, { depth: e, bevelEnabled: false }).translate(0, 0, -e / 2); };

class Cacos {
  constructor(semente) { this.g = new THREE.Group(); this.l = []; this.R = sorte(semente); this.t = 0; this.sobra = 0; }
  // geo: a forma em volta do próprio centro; n: para onde aponta a face dela
  junta(geo, mat, x, y, z, n, e, fica) { const m = new THREE.Mesh(geo, mat), P = geo.attributes.position, pts = [], k = Math.max(1, Math.floor(P.count / 14)); for (let i = 0; i < P.count; i += k) pts.push(new THREE.Vector3().fromBufferAttribute(P, i)); m.castShadow = false; m.receiveShadow = true; m.position.set(x, y, z); this.g.add(m); this.l.push({ m, n, e, fica, pts, v: new THREE.Vector3(), w: new THREE.Vector3(), c: 0, r: Math.max(0.004, ...pts.map((p) => p.length())) }); }
  chao(x, z) { const g = this.g.position, a = this.g.rotation.y, s = Math.sin(a), c = Math.cos(a); return altura(g.x + c * x + s * z, g.y, g.z - s * x + c * z); }
  // a pancada: cada caco sai para longe do ponto onde o vidro bateu
  solta(x, z, forca = 1, alto = 1) { const { R } = this, y0 = Math.min(...this.l.map((o) => o.m.position.y)); for (const o of this.l) { if (o.fica) continue; const h = Math.min(1, (o.m.position.y - y0) / 0.1) /* o que estava no alto ainda vem descendo */, a = Math.atan2(o.m.position.z - z, o.m.position.x - x) + (R() - 0.5) * 1.5, k = forca * (0.15 + R() ** 1.7 * 1.25); o.v.set(Math.cos(a) * k, alto * (0.35 + R() * 1.15) * (1 - h) - 1.7 * h, Math.sin(a) * k); o.w.set((R() - 0.5) * 34, (R() - 0.5) * 20, (R() - 0.5) * 34); } return this; }
  passo(dt) {
    this.sobra += Math.min(dt, 0.1); const h = 1 / 120, v = this._v || (this._v = new THREE.Vector3()), f = this._f || (this._f = new THREE.Vector3()), q = this._q || (this._q = new THREE.Quaternion()); let vivos = 0;
    while (this.sobra >= h) {
      this.sobra -= h; this.t += h; vivos = 0;
      for (const o of this.l) {
        if (o.fica) continue; vivos++; const p = o.m.position, Q = o.m.quaternion; o.v.y -= 9.8 * h; p.addScaledVector(o.v, h); const g = o.w.length(); if (g > 0.01) Q.premultiply(q.setFromAxisAngle(f.copy(o.w).divideScalar(g), g * h)).normalize();
        const piso = p.y < 0.06 ? this.chao(p.x, p.z) : 0; let baixo = 1, qx = 0, qz = 0; for (const c of o.pts) { v.copy(c).applyQuaternion(Q); if (p.y + v.y - piso < baixo) { baixo = p.y + v.y - piso; qx = v.x; qz = v.z; } }
        if (baixo < 0) { p.y -= baixo; const s = o.v.y + o.w.z * qx - o.w.x * qz; if (s < 0) { const J = -1.3 * s * 0.5; o.v.y += J; o.w.x -= (qz * J) / (0.5 * o.r * o.r); o.w.z += (qx * J) / (0.5 * o.r * o.r); } o.v.x *= 0.93; o.v.z *= 0.93; o.w.multiplyScalar(0.88).clampLength(0, 30); o.c += h;
          // perto de parar, deita: caco de vidro não fica em pé
          f.copy(o.n).applyQuaternion(Q); v.copy(CIMA); if (f.y < 0) v.negate(); q.setFromUnitVectors(f, v); Q.premultiply(q.slerp(this._i || (this._i = new THREE.Quaternion()), 1 - Math.min(1, o.c * 1.6) * 0.22)); if (o.c > 0.55 || (o.c > 0.25 && o.v.lengthSq() < 0.002)) { f.copy(o.n).applyQuaternion(Q); v.copy(CIMA); if (f.y < 0) v.negate(); Q.premultiply(q.setFromUnitVectors(f, v)); let b = 1; for (const c of o.pts) b = Math.min(b, v.copy(c).applyQuaternion(Q).y); p.y = piso - b + 0.0004; o.fica = 1; } }
      }
      if (!vivos) break;
    }
    if (this.t > 4) vivos = 0; if (!vivos) this.assenta(); return !!vivos;
  }
  // parados, viram uma malha só
  assenta() { if (this.pronto) return this; this.pronto = 1; const M = new Map(); for (const o of this.l) { o.m.updateMatrix(); const g = o.m.geometry.applyMatrix4(o.m.matrix); this.g.remove(o.m); if (!M.has(o.m.material)) M.set(o.m.material, []); M.get(o.m.material).push(g.index ? g.toNonIndexed() : g); } for (const [m, l] of M) { const q = new THREE.Mesh(mergeGeometries(l), m); q.receiveShadow = true; this.g.add(q); } return this; }
  ja() { while (!this.pronto && this.passo(0.1)); return this.assenta(); }
}

// o vidro do espelho de mão, já no chão com a face para cima. y, z: onde fica o vidro no espelho; metade fica presa na moldura
export function espelhoPartido(material, y, z, [px, py, pz], giro) {
  const K = new Cacos(4711); K.g.position.set(px, py, pz); K.g.rotation.y = giro; for (const c of cacosEspelho()) { const g = lasca(c, 0.0016), P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, ((P.getX(i) + c.x) / ESPELHO.a + 1) / 2, ((P.getY(i) + c.y) / ESPELHO.b + 1) / 2); g.rotateX(-PI / 2); const fica = c.perto > 0.34 + K.R() * 0.5; K.junta(g, material, c.x, y, z - c.y, new THREE.Vector3(0, 1, 0), 0.0016, fica); if (fica) K.l.at(-1).m.rotation.set((K.R() - 0.5) * 0.09, 0, (K.R() - 0.5) * 0.09); } return K.solta(-0.004, z - 0.0091, 0.62, 0.95);
}
let vidro = null, agua = null;
const materia = () => { vidro ||= lit(new THREE.MeshStandardMaterial({ color: '#cfe0e0', roughness: 0.07, transparent: true, vertexColors: true, side: THREE.DoubleSide, depthWrite: false })); agua ||= lit(new THREE.MeshStandardMaterial({ color: '#20242a', roughness: 0.04, transparent: true, opacity: 0.42, depthWrite: false })); };
// o copo: boca mais larga que o fundo, parede fina. O alfa de cada ponto diz quanto o vidro aparece: a borda cortada e o fundo grosso brilham, a parede quase some
const ALTO = 0.105, R0 = 0.031, RAIO = (y) => 0.028 + 0.006 * (y / ALTO), tinge = (g, f) => { const P = g.attributes.position, C = new Float32Array(P.count * 4); for (let i = 0; i < P.count; i++) C.set([1, 1, 1, f(P.getY(i))], i * 4); g.setAttribute('color', new THREE.BufferAttribute(C, 4)); g.deleteAttribute('uv'); return g; };
// inteiro e vazio, com o centro no meio da altura
export function copoInteiro() {
  materia(); const h = ALTO / 2, e = 0.0017, f = 0.009 - h, p = [[0.0001, -h], [0.028, -h], [0.028, -h], [0.034, h], [0.034, h], [0.034 - e, h], [0.034 - e, h], [0.0285 - e, f], [0.0285 - e, f], [0.0001, f]].map(([x, y]) => new THREE.Vector2(x, y));
  return new THREE.Mesh(tinge(new THREE.LatheGeometry(p, 30).toNonIndexed(), (y) => (y > h - 0.001 ? 0.85 : y < f + 0.001 ? 0.55 : 0.3)), vidro);
}
// quanto o copo, girado assim, desce abaixo do próprio centro
export const fundoDoCopo = (Q) => { const u = new THREE.Vector3(0, 1, 0).applyQuaternion(Q).y; return (ALTO / 2) * Math.abs(u) + 0.034 * Math.sqrt(Math.max(0, 1 - u * u)); };
// escondida na cena desde o começo: o vidro e a água já chegam prontos para desenhar, e a quebra não engasga
export const amostraDeVidro = () => { const g = new THREE.Group(); g.add(copoInteiro(), new THREE.Mesh(new THREE.PlaneGeometry(0.01, 0.01), agua)); g.visible = false; return g; };
// um caco da parede: o polígono (x em volta do copo, y na altura) é fatiado em tiras e dobrado, com a luz da curva. Sem isso ele vira um monte de triângulos planos
function cacoCurvo(c, e) {
  const pos = [], nor = [], cor = [], a0 = c.x / R0, O = [Math.sin(a0) * RAIO(c.y), c.y, Math.cos(a0) * RAIO(c.y)], pt = ([x, y], d) => { const a = x / R0, k = RAIO(y) + d; return [Math.sin(a) * k - O[0], y - O[1], Math.cos(a) * k - O[2]]; }, poe = (p, n, f) => { pos.push(...p); nor.push(...n); cor.push(1, 1, 1, f); };
  const meia = (p, x, s) => { const q = []; for (let k = 0; k < p.length; k++) { const a = p[k], b = p[(k + 1) % p.length], da = (a[0] - x) * s, db = (b[0] - x) * s; if (da <= 0) q.push(a); if (da * db < 0) { const t = da / (da - db); q.push([x, a[1] + (b[1] - a[1]) * t]); } } return q; };
  const p = c.p.map(([x, y]) => [c.x + (x - c.x) * 0.985, c.y + (y - c.y) * 0.985]), X = p.map((q) => q[0]), m = Math.min(...X), L = Math.max(...X) - m, n = Math.max(1, Math.ceil(L / (R0 * 0.28))), perto = (u, v) => Math.abs(u - v) < 1e-7;
  for (let i = 0; i < n; i++) {
    const a = m + (L * i) / n, b = m + (L * (i + 1)) / n, q = meia(meia(p, b, 1), a, -1); if (q.length < 3) continue;
    for (let k = 1; k < q.length - 1; k++) for (const s of [1, -1]) for (const v of s > 0 ? [q[0], q[k], q[k + 1]] : [q[0], q[k + 1], q[k]]) poe(pt(v, (s * e) / 2), [Math.sin(v[0] / R0) * s, 0, Math.cos(v[0] / R0) * s], 0.34);
    for (let k = 0; k < q.length; k++) {
      const u = q[k], v = q[(k + 1) % q.length]; if (perto(u[0], v[0]) && ((i && perto(u[0], a)) || (i < n - 1 && perto(u[0], b)))) continue; /* corte entre duas tiras do mesmo caco: não é borda */
      const A = pt(u, e / 2), B = pt(v, e / 2), C = pt(v, -e / 2), D = pt(u, -e / 2), r = [0, 1, 2].map((w) => D[w] - A[w]), t = [0, 1, 2].map((w) => B[w] - A[w]), N = [r[1] * t[2] - r[2] * t[1], r[2] * t[0] - r[0] * t[2], r[0] * t[1] - r[1] * t[0]], l = Math.hypot(...N) || 1, z = N.map((w) => w / l); for (const w of [A, D, B, B, D, C]) poe(w, z, 0.9);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 4)); return g;
}
// o copo d'água que quebra: cacos curvos, o fundo inteiro, os respingos e a água que se espalha. Q: como ele estava virado na hora da batida.
// alto: quanto ele ainda cai, inteiro e rodando, antes de bater. Nunca aparece montado com os cacos: no primeiro quadro da quebra eles já se abriram
export function copoPartido(semente, [px, py, pz], alto = 0, Q = null) {
  materia(); const W = PI * R0, K = new Cacos(semente * 131 + 7), { R } = K; K.g.position.set(px, py, pz); const piso = K.chao(0, 0), lado = Q || new THREE.Quaternion().setFromEuler(new THREE.Euler(0.5 + R() * 0.7, R() * 6, 0.9 + R() * 0.8));
  for (const c of celulas([[-W, 0], [W, 0], [W, ALTO], [-W, ALTO]], 0.3 * W, 0.012, 48, semente + 20)) { const a = c.x / R0; K.junta(cacoCurvo(c, 0.0017), vidro, Math.sin(a) * RAIO(c.y), c.y, Math.cos(a) * RAIO(c.y), new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), 0.0017, 0); }
  K.junta(tinge(new THREE.CylinderGeometry(0.0273, 0.0275, 0.009, 22).toNonIndexed(), () => 0.55), vidro, 0, 0.005, 0, new THREE.Vector3(0, 1, 0), 0.009, 0);
  for (let i = 0; i < 16; i++) { const r = 0.0016 + R() ** 2 * 0.0036, a = R() * 6.283, d = R() * 0.024, g = new THREE.SphereGeometry(r, 7, 5).toNonIndexed(); g.scale(1, 0.55, 1); g.deleteAttribute('uv'); K.junta(g, agua, Math.sin(a) * d, 0.02 + R() * 0.05, Math.cos(a) * d, new THREE.Vector3(0, 1, 0), r, 0); }
  const w = new THREE.Shape(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * 2 * PI, q = 0.17 + 0.06 * Math.sin(a * 3 + semente) + 0.035 * Math.sin(a * 5) + 0.02 * Math.sin(a * 9 + 2); w[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q * 1.25, Math.sin(a) * q); } const poca = new THREE.Mesh(new THREE.ShapeGeometry(w), agua); poca.rotation.x = -PI / 2; poca.position.y = 0.004 + piso; K.g.add(poca); K.poca = poca; poca.scale.setScalar(0.15);
  const parte = (q) => { const y = piso + fundoDoCopo(q); for (const o of K.l) { const p = o.m.position; p.y -= ALTO / 2; p.applyQuaternion(q); p.y += y; o.m.quaternion.copy(q); o.m.visible = true; } K.solta(0.02, 0.01, 1.25, 1); poca.visible = true; };
  K.alto = alto; if (!alto) { parte(lado); K.passo(0.034); return K; }
  const c = copoInteiro(), passo = K.passo, gira = new THREE.Quaternion(), eixo = new THREE.Vector3(0.82, 0.1, 0.56).normalize(); let t = 0; c.position.y = alto + ALTO / 2; K.g.add(c); poca.visible = false; for (const o of K.l) o.m.visible = false;
  K.passo = (dt) => { t += dt; c.position.y = alto + ALTO / 2 - 4.9 * t * t; c.quaternion.premultiply(gira.setFromAxisAngle(eixo, 5.2 * dt)); if (c.position.y - fundoDoCopo(c.quaternion) > piso) return true; K.g.remove(c); K.passo = passo; K.bateu?.(); parte(c.quaternion); return K.passo(0.034); };
  return K;
}
// move os cacos enquanto eles se mexem; a água se abre até o tamanho dela
export function* voa(K, h) { let u = h.t, t = 0; for (;;) { yield null; const dt = h.t - u; u = h.t; const vivo = !K.pronto && K.passo(dt); if (K.poca?.visible) { t += dt; K.poca.scale.setScalar(0.15 + 0.85 * (1 - Math.exp(-t * 3.2))); } if (!vivo && t > 1.8) { K.poca?.scale.setScalar(1); return; } if (!vivo && !K.poca) return; } }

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
  solta(x, z, forca = 1, alto = 1) { const { R } = this; for (const o of this.l) { if (o.fica) continue; const a = Math.atan2(o.m.position.z - z, o.m.position.x - x) + (R() - 0.5) * 1.5, k = forca * (0.15 + R() ** 1.7 * 1.25); o.v.set(Math.cos(a) * k, alto * (0.35 + R() * 1.15), Math.sin(a) * k); o.w.set((R() - 0.5) * 34, (R() - 0.5) * 20, (R() - 0.5) * 34); } return this; }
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
// o copo d'água: cilindro repartido em cacos curvos, o fundo inteiro e a água que se espalha
export function copoPartido(semente, [px, py, pz], alto = 0) {
  vidro ||= lit(new THREE.MeshStandardMaterial({ color: '#c8d4d6', roughness: 0.08, transparent: true, opacity: 0.46, side: THREE.DoubleSide })); agua ||= lit(new THREE.MeshStandardMaterial({ color: '#20242a', roughness: 0.04, transparent: true, opacity: 0.42, depthWrite: false }));
  const r = 0.033, H = 0.104, W = PI * r, K = new Cacos(semente * 131 + 7); K.g.position.set(px, py, pz); for (const c of celulas([[-W, 0], [W, 0], [W, H], [-W, H]], 0.3 * W, 0.012, 48, semente + 20)) { const g = lasca(c, 0.0017), P = g.attributes.position, a0 = c.x / r, n = new THREE.Vector3(Math.sin(a0), 0, Math.cos(a0)), x0 = n.x * r, z0 = n.z * r; for (let i = 0; i < P.count; i++) { const a = (P.getX(i) + c.x) / r, k = r + P.getZ(i); P.setXYZ(i, Math.sin(a) * k - x0, P.getY(i), Math.cos(a) * k - z0); } g.computeVertexNormals(); K.junta(g, vidro, x0, c.y, z0, n, 0.0017, 0); }
  const f = new THREE.CylinderGeometry(0.0325, 0.031, 0.011, 20).toNonIndexed(); K.junta(f, vidro, 0, 0.006, 0, new THREE.Vector3(0, 1, 0), 0.011, 0);
  const w = new THREE.Shape(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * 2 * PI, q = 0.17 + 0.06 * Math.sin(a * 3 + semente) + 0.035 * Math.sin(a * 5) + 0.02 * Math.sin(a * 9 + 2); w[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q * 1.25, Math.sin(a) * q); } const poca = new THREE.Mesh(new THREE.ShapeGeometry(w), agua); poca.rotation.x = -PI / 2; poca.position.y = 0.004 + K.chao(0, 0); K.g.add(poca); K.poca = poca;
  // inteiro, cai da mão; no chão, parte
  K.alto = alto; if (!alto) { K.solta(0.02, 0.01, 1.25, 1); return K; } poca.visible = false; for (const o of K.l) o.m.position.y += alto; const passo = K.passo; let t = 0; K.passo = (dt) => { const a = 4.9 * t * t; t += dt; const b = Math.min(alto, 4.9 * t * t); for (const o of K.l) o.m.position.y -= b - a; if (b < alto) return true; K.passo = passo; K.bateu?.(); K.solta(0.02, 0.01, 1.25, 1); poca.visible = true; poca.scale.setScalar(0.15); return true; };
  return K;
}
// move os cacos enquanto eles se mexem; a água se abre até o tamanho dela
export function* voa(K, h) { let u = h.t, t = 0; for (;;) { yield null; const dt = h.t - u; u = h.t; const vivo = !K.pronto && K.passo(dt); if (K.poca?.visible) { t += dt; K.poca.scale.setScalar(0.15 + 0.85 * (1 - Math.exp(-t * 3.2))); } if (!vivo && t > 1.8) { K.poca?.scale.setScalar(1); return; } if (!vivo && !K.poca) return; } }

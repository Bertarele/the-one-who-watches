// Ethan comendo à mesa: a mão desce até o prato, fecha os dedos no croissant, leva à boca, arranca um pedaço, mastiga e devolve ao prato.
import * as THREE from 'three';
import { modelo, peca } from './modelos.js';
import { lit } from './materials.js';
import { braco, dedos, giroMao, naMao } from './pegar.js';

const V3 = THREE.Vector3, Q = THREE.Quaternion, PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), S = (k) => ((k = clamp(k, 0, 1)), k * k * (3 - 2 * k)), M = (k) => ((k = clamp(k, 0, 1)), k * k * k * (k * (k * 6 - 15) + 10));
// onde cada mordida termina, medido da ponta que vai à boca
const MORDIDAS = [0.033, 0.064, 0.098], CENTRO = 0.006;
const sorte = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); }, ruido = (y, z, f) => { const a = y * f, b = z * f, i = Math.floor(a), j = Math.floor(b), u = S(a - i), v = S(b - j), m = (p, q, k) => p + (q - p) * k; return m(m(sorte(i, j), sorte(i, j + 1), v), m(sorte(i + 1, j), sorte(i + 1, j + 1), v), u) * 2 - 1; };
// até onde o pão vai nesta altura: o arco da mordida, a marca de cada dente e os farelos
const corte = (x, y, z) => x - 0.011 * (1 - ((z - CENTRO) / 0.036) ** 2) - 0.0022 * Math.abs(Math.sin(((z - CENTRO) * PI) / 0.0085)) * (0.5 + 0.5 * Math.cos((y - 0.03) * 150)) + 0.0008 * ruido(y + z * 0.4, z, 620) + 0.0016 * ruido(y + z * 0.3, z * 0.6, 210);

// a massa por dentro: folhas finas e buracos de ar
let _miolo = null; function miolo() {
  if (_miolo) return _miolo; const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), R = (a, b) => a + Math.random() * (b - a); g.fillStyle = '#f0dcae'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1500; i++) { const x = R(-8, 264), y = R(-8, 264), buraco = i % 9 === 0, w = buraco ? R(8, 22) : R(5, 30), h = buraco ? R(3, 8) : R(1, 2.6), a = Math.sin(x * 0.03 + 1) * 0.45 + R(-0.2, 0.2); g.globalAlpha = buraco ? R(0.1, 0.24) : R(0.12, 0.3); g.fillStyle = buraco ? '#c79a5c' : i % 2 ? '#dfbd80' : '#fbf1d2'; g.beginPath(); g.ellipse(x, y, w / 2, h / 2, a, 0, 6.3); g.fill(); } g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return (_miolo = lit(new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, metalness: 0 })));
}

// o croissant. morde() tira o próximo pedaço; ponta: onde ele termina agora, do lado da boca
export function croissant3D() {
  const m = modelo('croissant'), g = m.partes[0].g, A = g.attributes, I = g.index, P = [], U = [], Nn = [], ant = new Map(), x1 = m.max[0]; for (let i = 0; i < A.position.count; i++) { P.push([0, 1, 2].map((e) => m.min[e] + A.position.getComponent(i, e) * m.tam[e] - (e === 1 ? m.min[1] : 0))); U.push([A.uv.getX(i), A.uv.getY(i)]); const n = new V3(A.normal.getX(i) / m.tam[0], A.normal.getY(i) / m.tam[1], A.normal.getZ(i) / m.tam[2]).normalize(); Nn.push([n.x, n.y, n.z]); }
  // a ponta que vai à boca ganha mais triângulos: é onde os dentes marcam
  const meio = (a, b) => { const k = a < b ? `${a},${b}` : `${b},${a}`; let n = ant.get(k); if (n === undefined) { ant.set(k, (n = P.length)); for (const L of [P, U, Nn]) L.push(L[a].map((v, i) => (v + L[b][i]) / 2)); } return n; };
  let T = []; for (let i = 0; i < I.count; i += 3) T.push([I.getX(i), I.getX(i + 1), I.getX(i + 2)]); for (let q = 0; q < 2; q++) T = T.flatMap(([a, b, c]) => { const d = meio(a, b), e = meio(b, c), f = meio(c, a); return [[a, d, f], [d, b, e], [f, e, c], [d, e, f]]; });
  const malha = new THREE.Group(), casca = peca('croissant', null, new THREE.Matrix4())[0].material, pao = new THREE.Mesh(new THREE.BufferGeometry(), casca), dentro = new THREE.Mesh(new THREE.BufferGeometry(), miolo()); for (const o of [pao, dentro]) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; malha.add(o); }
  let n = 0; const faz = () => {
    const X = n ? x1 - MORDIDAS[n - 1] : 9, mord = P.map(([x, y, z]) => x > corte(X, y, z)), pos = P.map(([x, y, z], i) => (mord[i] ? [corte(X, y, z), y, z] : [x, y, z])), por = (o, tri, extra) => { const G = o.geometry; G.setIndex(tri.flat()); G.setAttribute('position', new THREE.Float32BufferAttribute(pos.flat(), 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(extra.n.flat(), 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(extra.u.flat(), 2)); o.visible = tri.length > 0; };
    por(pao, T.filter((t) => !t.every((i) => mord[i])), { n: Nn, u: U }); const e = 0.0022; por(dentro, n ? T.filter((t) => t.every((i) => mord[i])).map(([a, b, c]) => { const [, ya, za] = P[a], [, yb, zb] = P[b], [, yc, zc] = P[c]; /* amassados no corte, metade dos triângulos fica do avesso */ return (yb - ya) * (zc - za) - (zb - za) * (yc - ya) > 0 ? [a, b, c] : [a, c, b]; }) : [], { n: pos.map(([, y, z]) => { /* o relevo miúdo vem da textura: aqui a luz segue só o arco da mordida, senão o corte fica todo manchado de preto */ const a = corte(X, y, z), v = new V3(1, 0.16 * ((a - corte(X, y + e, z)) / e) + 0.55, 0.16 * ((a - corte(X, y, z + e)) / e) - ((z - CENTRO) / 0.036) * 0.35).normalize(); return [v.x, v.y, v.z]; }), u: P.map(([, y, z]) => [z * 14, y * 14]) });
  }; faz();
  malha.morde = () => { n = Math.min(MORDIDAS.length, n + 1); faz(); }; Object.defineProperty(malha, 'ponta', { get: () => x1 - (n ? MORDIDAS[n - 1] : 0) }); Object.defineProperty(malha, 'proxima', { get: () => x1 - MORDIDAS[Math.min(n, MORDIDAS.length - 1)] }); return malha;
}

// como ele segura: a palma por cima, o polegar do lado que vai à boca
const PEGADA = { g: [-0.042, 0.032, CENTRO], r: 0.027, eixo: [1, 0, 0], palma: [0, 1, 0], f: 0.4 };
// [para onde os dedos apontam, para onde a palma olha], em direita, cima, frente
const POSE = { prato: [[-0.62, -0.2, 0.76], [0.02, -0.98, -0.24]], peito: [[-0.66, 0.2, 0.72], [-0.58, -0.76, -0.3]], boca: [[-0.8, 0.23, 0.53], [-0.47, -0.83, -0.25]] };
export class Refeicao {
  // m: o croissant já no prato
  constructor(h, m) { this.h = h; this.m = m; this.k = this.fecha = this.a = this.b = this.longe = this.nod = this.torce = 0; this.alto = 1; this.segura = false; m.updateWorldMatrix(true, false); this.p0 = m.position.clone(); this.q0 = m.quaternion.clone(); this.g0 = m.localToWorld(new V3(...PEGADA.g)); this.rel = naMao(PEGADA, 'R', new Q()); this.olho = new V3(); }
  // a cada quadro, depois da pose do corpo
  passa(corpo, me) {
    const { h, m } = this, p = corpo.p, t = h.t, ha = p.j.haR, cam = h.cam, B = me.yawBase ?? me.yaw, d0 = new V3(Math.cos(B), 0, -Math.sin(B)), f0 = new V3(-Math.sin(B), 0, -Math.cos(B)), c0 = new V3(0, 1, 0), pi = me.pitch * 0.75, f = new V3(-Math.sin(me.yaw) * Math.cos(pi), Math.sin(pi), -Math.cos(me.yaw) * Math.cos(pi)), d = new V3(Math.cos(me.yaw), 0, -Math.sin(me.yaw)), c = new V3().crossVectors(d, f);
    // os olhos dele, sem o tremor da câmera
    this.olho.lerp(cam.position, this.novo ? 0.25 : 1); this.novo = 1; const vivo = (a, v, s) => Math.sin(t * v + s) * a;
    const qa = giroMao(POSE.prato, d0, c0, f0, 1, new Q()), qb = giroMao(POSE.peito, d, c, f, 1, new Q()), qc = giroMao(POSE.boca, d, c, f, 1, new Q()); qc.multiply(new Q().setFromAxisAngle(new V3(0, 0, 1), this.torce)); const giro = qa.slerp(qb, this.a).slerp(qc, this.b);
    // na boca quem manda é a ponta do pão: ela chega aos lábios, e a mão fica onde o resto do pão a deixar
    const boca = new V3().copy(this.olho).addScaledVector(f, 0.05).addScaledVector(c, -0.076), eixo = new V3(1, 0, 0).applyQuaternion(new Q().copy(qc).multiply(this.rel)), L = m.proxima - PEGADA.g[0] + this.longe; boca.addScaledVector(eixo, -L);
    const peito = new V3().copy(this.olho).addScaledVector(f, 0.36).addScaledVector(c, -0.2).addScaledVector(d, 0.1); peito.y += vivo(0.004, 1.5, 0) + vivo(0.002, 3.7, 1); peito.addScaledVector(d, vivo(0.003, 1.1, 2));
    const alvo = new V3().copy(this.g0); alvo.y += 0.075 * this.alto * (1 - this.fecha) + 0.05 * Math.sin(PI * clamp(this.a, 0, 1)) * (1 - this.b); alvo.lerp(peito, this.a).lerp(boca, this.b);
    dedos(p, 'R', PEGADA, this.fecha); ha.updateWorldMatrix(true, true); const C = new V3(0.021 + PEGADA.r, -0.079, -0.004); braco(p, 'R', alvo, giro, C, this.k); ha.updateWorldMatrix(true, true); if (this.nod) h.cata.off[1] = this.nod;
    if (!this.segura) return; const qm = ha.getWorldQuaternion(new Q()).multiply(this.rel), w = S(this.a * 3.2), pos = ha.localToWorld(C); m.quaternion.copy(this.q0).slerp(qm, w); pos.lerpVectors(this.g0, pos, S(this.a * 9)); m.position.copy(pos).sub(new V3(...PEGADA.g).applyQuaternion(m.quaternion));
  }
}

export const COMER = {
  // come o croissant m. fala(): o que acontece enquanto ele mastiga o último pedaço
  async come(m, fala) {
    const r = (this.comendo = new Refeicao(this, m)), { audio } = this, aos = (s, f) => this.aos(s, f);
    await aos(1.05, (k) => { r.k = M(k); r.alto = 1 - S((k - 0.45) / 0.55); }); await aos(0.24, (k) => { r.fecha = S(k); }); r.segura = true; audio.play('pano', { vol: 0.16 });
    const mastiga = async (s) => { const t0 = this.t; await this.ate(() => { const q = this.t - t0; r.nod = 0.0075 * Math.sin(q * PI * 2 * 1.55) * S(q / 0.3) * S((s - q) / 0.3) || 1e-6; return q >= s; }, s + 1); r.nod = 0; };
    for (let i = 0; i < 2; i++) {
      r.longe = 0.05; if (i) await aos(0.85, (k) => { r.b = M(k); }); else await aos(1.25, (k) => { r.a = M(k / 0.82); r.b = M((k - 0.34) / 0.66); }); await aos(0.26, (k) => { r.longe = 0.05 * (1 - S(k)); r.nod = -0.014 * S(k); });
      audio.play('morde', { vol: 0.55 }); await aos(0.16, (k) => { r.torce = 0.05 * S(k); }); m.morde(); { const o = r.olho, y = this.me.yaw; for (let j = 0; j < 9; j++) this.api.po?.add({ x: o.x - Math.sin(y) * 0.1 + (Math.random() - 0.5) * 0.05, y: o.y - 0.1, z: o.z - Math.cos(y) * 0.1 + (Math.random() - 0.5) * 0.05, vx: -Math.sin(y) * 0.25 * Math.random(), vy: 0.1 - Math.random() * 0.2, vz: -Math.cos(y) * 0.25 * Math.random(), g: 7, vida: 0.5, tam: 0.0016 + Math.random() * 0.0022, cor: [0.75, 0.48, 0.2], a: 0, piso: r.p0.y }); }
      await aos(0.3, (k) => { r.longe = 0.07 * S(k); r.torce = 0.05 + 0.16 * Math.sin(PI * k); r.nod = -0.014 * (1 - S(k)) || 1e-6; }); await aos(0.75, (k) => { r.b = 1 - M(k); r.torce = 0.05 * (1 - k); }); r.torce = 0; const fim = i && fala ? fala() : null; await mastiga(i ? 1.1 : 1.9); void fim; if (i) this.falaComendo = fim;
    }
    r.alto = 0; await aos(1.15, (k) => { r.a = 1 - M(k); }); r.segura = false; m.position.copy(r.p0); m.quaternion.copy(r.q0); audio.play('click', { vol: 0.05, rate: 0.6 }); await aos(0.25, (k) => { r.fecha = 1 - S(k); }); await aos(0.95, (k) => { r.alto = S(k * 2); r.k = 1 - M(k); }); this.comendo = null; await this.falaComendo; this.falaComendo = null;
  },
};

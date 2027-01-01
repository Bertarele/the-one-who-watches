// Pegar e guardar: Ethan chega perto, se debruça ou se agacha, a mão vai até o objeto, fecha os dedos, traz para perto dos olhos,
// ele olha por um instante e guarda no bolso. O objeto só entra no inventário quando some no bolso.
import * as THREE from 'three';
import * as H from '../shared/house.js';
import { PEGA } from './characters.js';

const V3 = THREE.Vector3, Q = THREE.Quaternion, PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), S = (k) => ((k = clamp(k, 0, 1)), k * k * (3 - 2 * k)), M = (k) => ((k = clamp(k, 0, 1)), k * k * k * (k * (k * 6 - 15) + 10)), volta = (a) => Math.atan2(Math.sin(a), Math.cos(a)), UP = new V3(0, 1, 0), FR = new V3(0, 0, 1);

// como a mão fica, em [para onde os dedos apontam, para onde a palma olha], no espaço de quem vê: direita, cima, frente
const MAO = {
  aperto: [[-0.5, 0.16, 0.85], [-0.8, 0.05, -0.6]], // de lado, polegar para cima: copo, urso, cabo de ferramenta
  palma: [[-0.5, 0.2, 0.84], [-0.1, 0.9, -0.42]], // palma para cima, a coisa em cima dela
  alca: [[-0.3, -0.12, 0.95], [-0.05, -1, -0.1]], // palma para baixo e a coisa pendurada nos dedos
  pinca: [[-0.52, 0.5, 0.69], [-0.72, 0.1, -0.69]], // entre o polegar e o indicador
  frente: [[-0.12, -0.84, 0.52], [-1, 0.06, -0.1]], // lanterna apontada para a frente
  bolso: [[0.02, -1, -0.12], [-1, 0, 0.12]],
  mostra: [[-0.2, 0.08, 0.97], [-0.97, 0, -0.2]], // de lado, os dedos para a frente: o espelho virado para quem está na frente dele
};
const CHEGA = { cima: [[-0.12, -0.5, 0.86], [-0.15, -0.9, -0.5]], lado: [[-0.22, -0.34, 0.9], [-0.92, -0.3, -0.25]], parede: [[-0.2, 0.25, 0.94], [-0.95, -0.1, -0.2]] };
// g: onde se segura, r: grossura ali, eixo: o lado do objeto que fica para o polegar, palma: de que lado a palma encosta, f: quanto os dedos fecham, mao: pose ao olhar, longe e baixo: onde ele fica na frente dos olhos
// sim: o eixo em que o objeto é igual dos dois lados; a mão esquerda pega o espelho da direita
const de = (o) => ({ r: 0.02, eixo: [0, 1, 0], palma: [1, 0, 0], f: 0.5, mao: 'aperto', vem: 'lado', longe: 0.4, baixo: 0.15, lado: 0.03, olha: 0.34, ...o }), cabo = (o) => de({ eixo: [0, 0, -1], r: 0.01, f: 0.82, vem: 'cima', ...o });
export const COISAS = {
  chave: de({ g: [0, 0.004, -0.004], r: 0, eixo: [1, 0, 0], palma: [0, 1, 0], mao: 'pinca', pinca: 1, vem: 'cima', longe: 0.33, baixo: 0.11, som: 'chaves', olha: 0.04 }),
  nota: de({ g: [0.075, -0.05, 0], r: 0.004, mao: 'aperto', f: 0.6, vem: 'cima', longe: 0.34, baixo: 0.05, lado: 0.06, olha: 0.06, som: 'paper', fim: 'usa' }),
  lanterna: cabo({ g: [0, 0.0245, 0.02], r: 0.0145, mao: 'frente', longe: 0.42, baixo: 0.24, lado: 0.13, olha: 0.3, fim: 'fica' }),
  alicate: cabo({ g: [0, 0.016, 0.1], r: 0.032, f: 0.46, longe: 0.46, baixo: 0.24, lado: 0.05, olha: 0.45 }),
  bola: de({ g: [0, 0.11, 0], r: 0.1, f: 0.16, mao: 'palma', longe: 0.5, baixo: 0.32 }), urso: de({ g: [0, 0.1, 0], r: 0.05, f: 0.32, longe: 0.44, baixo: 0.2, olha: 0.5 }), boneca: de({ g: [0, 0.075, 0], r: 0.034, f: 0.42, longe: 0.42, baixo: 0.18, olha: 0.5 }),
  relogio: de({ g: [0, 0.007, 0], r: 0.007, eixo: [1, 0, 0], palma: [0, -1, 0], sim: [1, 0, 0], f: 0.3, mao: 'palma', vem: 'cima', longe: 0.34, baixo: 0.17 }), tesoura: cabo({ g: [0, 0.007, 0.045], r: 0.012 }), lupa: cabo({ g: [0, 0.0105, 0.09], r: 0.01, baixo: 0.18 }), espelho: cabo({ g: [0, 0.012, 0.085], r: 0.009, longe: 0.43, baixo: 0.19, lado: 0.02, olha: 0.75 }), escova: cabo({ g: [0, 0.0115, 0.05], r: 0.01, baixo: 0.18 }),
  xicara: de({ g: [0, 0.045, 0], r: 0.036, f: 0.4, longe: 0.36 }), geleia: de({ g: [0, 0.038, 0], r: 0.034, f: 0.42, longe: 0.36 }), perfume: de({ g: [0, 0.032, 0], r: 0.026, f: 0.48, longe: 0.34 }), piao: de({ g: [0.02, 0.031, 0], r: 0.034, f: 0.42, mao: 'palma', longe: 0.36, baixo: 0.18 }),
  musica: de({ g: [0.042, 0.034, 0], r: 0.033, f: 0.3, longe: 0.42, baixo: 0.18 }), retrato: de({ g: [0.066, 0.075, 0], r: 0.009, f: 0.62, longe: 0.4, baixo: 0.14, lado: 0.07, olha: 0.5 }), sapatilha: de({ g: [0, 0.028, -0.02], r: 0.034, eixo: [0, 0, -1], f: 0.4, vem: 'cima' }),
  ferro: cabo({ g: [0, 0.1, 0.008], r: 0.012, palma: [0, 1, 0], sim: [1, 0, 0], mao: 'alca', longe: 0.44, baixo: 0.14, lado: 0.07 }), lamparina: cabo({ g: [0, 0.243, 0], r: 0.004, eixo: [1, 0, 0], palma: [0, 1, 0], sim: [1, 0, 0], mao: 'alca', longe: 0.46, baixo: 0.07, lado: 0.06 }), regador: cabo({ g: [0, 0.206, 0], r: 0.006, eixo: [0, 0, 1], palma: [0, 1, 0], sim: [1, 0, 0], mao: 'alca', longe: 0.48, baixo: 0.1, lado: 0.08 }),
  sino: de({ g: [0, 0.118, 0], r: 0.011, f: 0.75, longe: 0.38, baixo: 0.1 }), pregadores: de({ g: [0.05, 0.04, 0], r: 0.026, f: 0.3, longe: 0.44, baixo: 0.2 }),
};

const MOSTRA = { ...COISAS.espelho, palma: [-1, 0, 0], mao: 'mostra', longe: 0.42, baixo: 0.2, lado: 0.09 };

const _a = new V3(), _b = new V3(), _c = new V3(), _x = new V3(), _y = new V3(), _z = new V3(), _m = new THREE.Matrix4(), q0 = new Q(), q1 = new Q(), q2 = new Q(), q3 = new Q(), _W = new V3(), _P = new V3(), _C = new V3();
const pw = (o, q) => o.getWorldQuaternion(q);
// giro da mão no mundo para uma pose acima. d, c, f: direita, cima e frente de quem vê; s: +1 mão direita, -1 esquerda
export function giroMao(pose, d, c, f, s, out) {
  const v = (a, t) => t.set(0, 0, 0).addScaledVector(d, a[0] * s).addScaledVector(c, a[1]).addScaledVector(f, a[2]); v(pose[0], _y).normalize().negate(); v(pose[1], _x).multiplyScalar(s); _x.addScaledVector(_y, -_x.dot(_y)).normalize(); _z.crossVectors(_x, _y); return out.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
}
// giro do objeto dentro da mão
const espelho = (a) => { const [x, y, z] = a; return new THREE.Matrix4().set(1 - 2 * x * x, -2 * x * y, -2 * x * z, 0, -2 * x * y, 1 - 2 * y * y, -2 * y * z, 0, -2 * x * z, -2 * y * z, 1 - 2 * z * z, 0, 0, 0, 0, 1); };
export function naMao(c, n, out) { const Z = new V3(...c.eixo), X = new V3(...c.palma).negate(), Y = new V3().crossVectors(Z, X), R = new THREE.Matrix4().makeBasis(X, Y, Z).transpose(); if (n === 'L') R.premultiply(espelho([1, 0, 0])).multiply(espelho(c.sim || c.palma)); return out.setFromRotationMatrix(R); }

// leva a palma até o ponto alvo com a mão virada para q. C: onde o objeto fica, no espaço da mão. k: quanto (0 a 1)
export function braco(p, n, alvo, giro, C, k) {
  const J = p.j, sh = J['sh' + n], el = J['el' + n], ha = J['ha' + n], s = n === 'L' ? 1 : -1, L1 = -el.position.y, L2 = -ha.position.y, b = [sh, el, ha].map((o) => o.quaternion.clone()); sh.parent.updateWorldMatrix(true, false); const P = pw(sh.parent, q0).clone(), Qh = giro.clone(), E = new Q();
  for (let i = 0; i < 4; i++) {
    _W.copy(C).applyQuaternion(Qh).negate().add(alvo); const T = sh.parent.worldToLocal(_W).sub(sh.position), D = clamp(T.length(), 0.14, (L1 + L2) * 0.995), t = T.normalize(), al = Math.acos(clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1)), fl = PI - Math.acos(clamp((L1 * L1 + L2 * L2 - D * D) / (2 * L1 * L2), -1, 1));
    _a.set(s * 0.5, -1, -0.3).addScaledVector(t, -t.dot(_a.set(s * 0.5, -1, -0.3))).normalize(); const u = _b.copy(t).multiplyScalar(Math.cos(al)).addScaledVector(_a, Math.sin(al)); _y.copy(u).negate(); _z.copy(t).addScaledVector(u, -t.dot(u)).normalize(); _x.crossVectors(_y, _z); sh.quaternion.setFromRotationMatrix(_m.makeBasis(_x, _y, _z)); el.quaternion.setFromAxisAngle(_c.set(1, 0, 0), -fl);
    // a virada da palma é dividida entre o antebraço e o punho; o que passa do que um punho dobra fica de fora
    E.copy(P).multiply(sh.quaternion).multiply(el.quaternion); q1.copy(E).invert().multiply(giro); const tw = clamp(volta(2 * Math.atan2(q1.y, q1.w)), -2, 2), A = q2.setFromAxisAngle(UP, tw); q3.copy(q1).multiply(A.clone().invert()); { const a = 2 * Math.acos(clamp(Math.abs(q3.w), 0, 1)); if (a > 1.05) q3.slerp(new Q(), 1 - 1.05 / a); }
    el.quaternion.multiply(q1.setFromAxisAngle(UP, tw * 0.55)); ha.quaternion.copy(q1.invert()).multiply(q3).multiply(A); Qh.copy(P).multiply(sh.quaternion).multiply(el.quaternion).multiply(ha.quaternion);
  }
  if (k < 1) [sh, el, ha].forEach((o, i) => o.quaternion.copy(b[i].slerp(o.quaternion, k)));
}
// fecha os dedos: k de 0 (aberta, pronta para pegar) a 1 (segurando)
const JUNTAS = ['da', 'db', 'dc'], dedosDe = (J, n) => [...JUNTAS.flatMap((a) => [0, 1, 2, 3].map((i) => J[a + n + i])), J['po' + n], J['pp' + n], J['pq' + n]];
export function dedos(p, n, c, k) {
  const J = p.j, D = dedosDe(J, n), s = n === 'L' ? -1 : 1; p.mao(c.pinca ? 0.3 : Math.min(0.16, c.f * 0.5), n); const a = D.map((o) => [o.rotation.x, o.rotation.y, o.rotation.z]);
  if (c.pinca) { const { d, po } = PEGA.chave; for (let i = 0; i < 4; i++) { J['da' + n + i].rotation.set(d[i * 4 + 3], 0, s * d[i * 4]); J['db' + n + i].rotation.set(0, 0, s * d[i * 4 + 1]); J['dc' + n + i].rotation.set(0, 0, s * d[i * 4 + 2]); } J['po' + n].rotation.set(po[0], s * po[1], s * po[2]); J['pp' + n].rotation.set(0, 0, s * po[3]); J['pq' + n].rotation.set(0, 0, s * po[4]); } else p.mao(c.f, n);
  D.forEach((o, i) => o.rotation.set(...['x', 'y', 'z'].map((q, j) => a[i][j] + (o.rotation[q] - a[i][j]) * k)));
}

export class Pegada {
  constructor(world) { this.world = world; this.q = null; this.off = [0, 0]; this.cam = new V3(); this.debruca = this.frente = this.cai = 0; /* um resto de claridade para ver o que está na mão */ this.luz = { x: 0, y: 0, z: 0, r: 0.95, c: [1, 0.88, 0.7], cur: 0, box: [-99, -99, -99, 99, 99, 99], ops: [] }; }
  get prende() { const q = this.q; return !!this.exame?.a || !!q && (q.volta ? q.u > q.pega * 0.45 : q.u < q.livre); }
  // c: a coisa da história (m = o modelo, pega = nome em COISAS). use(): guarda de verdade
  // exame: { abre(q) } quando dá para olhar de perto antes de guardar. so: a bolsa está cheia, só dá para olhar e devolver
  comeca(c, me, use, { pressa, mao, som, olhar, so }) {
    if (this.q) return; const m = c.m, e = COISAS[c.pega] || COISAS.perfume, n = mao || 'R', G = new V3(...e.g); if (n === 'L') G.applyMatrix4(espelho(e.sim || e.palma)); m.updateWorldMatrix(true, false);
    const alvo = G.clone().applyMatrix4(m.matrixWorld), dx = alvo.x - me.x, dz = alvo.z - me.z, d = Math.hypot(dx, dz) || 1e-3, alt = alvo.y - me.y, baixo = alt < 0.42, perto = baixo ? 0.4 : alt < 1.1 ? 0.42 : alt > 1.5 ? 0.36 : 0.46, v = pressa ? 1.75 : 1; let a = [me.x, me.z];
    // o passo até o objeto: para onde os móveis deixam chegar
    if (d > perto) { let [x, z] = a; const N = Math.ceil((d - perto) / 0.05); for (let i = 0; i < N; i++) { const r = Math.hypot(alvo.x - x, alvo.z - z); if (r <= perto) break; const w = Math.min(0.05, r - perto); [x, z] = H.collide(x + ((alvo.x - x) / r) * w, z + ((alvo.z - z) / r) * w, me.y, H.PLAYER_R - 0.03, this.world.passa); } a = [x, z]; }
    const L = Math.hypot(a[0] - me.x, a[1] - me.z), T = clamp(L / 1.9, 0.12, 0.85), dd = Math.hypot(alvo.x - a[0], alvo.z - a[1]);
    // quanto o tronco precisa dobrar para o braço alcançar
    // o que está do ombro para cima ele alcança de pé, só esticando o braço: dobrar o tronco o afastaria
    const dobraMax = alt > 1.3 ? 0.09 : 1.05; let b = 0; for (; b < dobraMax; b += 0.03) { const x = 0.34 * Math.sin(b), y = (baixo ? 0.76 : 1.42) - 0.45 * (1 - Math.cos(b)); if (Math.hypot(dd - x, y - alt, 0.15) < 0.54) break; }
    const pega = Math.max(T * 0.9 + 0.16, baixo ? 0.8 : 0.46) + b * 0.12, sobe = pega + 0.15, alto = sobe + (baixo ? 0.72 : 0.56), fim = alto + e.olha, guarda = fim + (e.fim ? 0.3 : 0.55);
    this.q = { c, m, e, n, G, alvo, use, som, v, T, a, b, baixo, pega, sobe, alto, fim, guarda, livre: e.fim === 'usa' ? guarda : fim + 0.08, u: 0, de: [me.x, me.z], era: me.crouch, p0: m.position.clone(), q0: m.quaternion.clone(), w0: m.getWorldQuaternion(new Q()), rel: naMao(e, n, new Q()), brilho: m.children.filter((o) => o.isSprite), luzinha: m.userData.realce, luz0: m.userData.realce?.value, olhar: !pressa && !e.fim && olhar, so, k: 0, yaw: Math.atan2(-dx, -dz), dir: new V3(dx / d, 0, dz / d) };
  }
  // o contrário: tira do bolso, olha, se abaixa e deixa no lugar onde o modelo já está. sai(): desfaz se for interrompido
  poe(c, me, use, o = {}) { this.comeca(c, me, use, o); const q = this.q; if (!q || q.volta) return; q.volta = 1; q.pegou = true; q.sai = o.sai; q.t = 0; q.u = q.guarda; q.m.visible = false; }
  // a mão sobe do bolso com o objeto e fica com ele na frente até baixa(). fim(): quando a mão já desceu
  exibe(m, me, n, fim) { this.larga(); const e = MOSTRA; this.q = { exibe: 1, c: { m }, m, e, n, G: new V3(...e.g), alvo: new V3(me.x, me.y + 1.1, me.z), T: 0.01, pega: 0.02, sobe: 0.03, alto: 0.04, fim: 0.05, guarda: 1.05, livre: -1, u: 1.05, vai: -1 / 0.3, pegou: true, b: 0, a: [me.x, me.z], de: [me.x, me.z], dir: new V3(-Math.sin(me.yaw), 0, -Math.cos(me.yaw)), rel: naMao(e, n, new Q()), w0: new Q(), falta: new V3(), brilho: [], acaba: fim }; }
  baixa() { if (this.q?.exibe) this.q.vai = 1 / 0.45; }
  // o que ele exibia escapa da mão, no lugar em que está
  escapa() { const q = this.q; if (!q?.exibe) return null; this.q = null; return q.m; }
  // interrompido: se já estava na mão, fica com ele
  larga(usa) { const q = this.q; if (!q) return; if (q.olhando) this.exame.corta(); this.q = null; if (q.exibe) { q.acaba(); return; } if (q.baixou && !q.ergueu && q.meu) { q.meu.crouch = q.era; q.meu.abaixa = 0; } if (q.volta) { if (!q.foi) q.sai?.(); return; } if (usa && q.pegou && !q.foi && !q.so) { q.foi = 1; q.use(); return; } if (!q.foi) { q.m.position.copy(q.p0); q.m.quaternion.copy(q.q0); this.reluz(q, 1); } }
  reluz(q, on) { for (const s of q.brilho) s.visible = !!on; if (q.luzinha) q.luzinha.value = on ? q.luz0 : 0; }
  // acabou de olhar: segue para o bolso, ou faz o caminho de volta e deixa onde estava
  depois(como, me) { const q = this.q; if (!q) return; q.viu = 1; if (como !== 'devolve') return; Object.assign(q, { volta: 1, devolve: 1, t: 9, u: q.fim, baixou: 0, ergueu: 0, falta: null, de: [me.x, me.z], a: [me.x, me.z], era: me.crouch, foi: 0 }); const poe = () => { q.m.position.copy(q.p0); q.m.quaternion.copy(q.q0); this.reluz(q, 1); }; q.use = () => { poe(); q.som?.('pano', q.alvo, 0.35); }; q.sai = poe; }
  update(dt, me, ok) {
    const q = this.q, o = this.off, mola = (k, v, r) => k + (v - k) * (1 - Math.exp(-dt * r)); if (q && !ok && !q.exibe) this.larga(me.status !== undefined);
    if (!this.q) { const c = this.curva, b = c?.b || 0; /* curva: uma cena pede o tronco dobrado */ this.luz.cur *= Math.exp(-dt * 12); o[0] = mola(o[0], 0, 7); o[1] = mola(o[1], 0, 7); this.debruca = mola(this.debruca, b, 9); this.frente = mola(this.frente, 0.45 * Math.sin(b), 9); this.cai = mola(this.cai, 0.45 * (1 - Math.cos(b)), 9); const s = Math.exp(-dt * 9); this.cam.multiplyScalar(s); if (c) { this.cam.x += c.x * 0.45 * Math.sin(b) * (1 - s); this.cam.z += c.z * 0.45 * Math.sin(b) * (1 - s); this.cam.y -= 0.45 * (1 - Math.cos(b)) * (1 - s); } return false; }
    if (q.exibe) { q.u = clamp(q.u + dt * q.vai, 0.05, 1.05); const s = Math.exp(-dt * 9); o[0] *= s; o[1] *= s; this.cam.multiplyScalar(s); if (q.vai > 0 && q.u >= 0.8) { this.q = null; q.acaba(); } return true; }
    // com o objeto na frente dos olhos o tempo da mão para, e o braço desce enquanto ele gira a coisa
    if (q.olhar && !q.viu && !q.volta && q.u >= q.alto + 0.06) { if (!q.olhando) { q.olhando = 1; q.olhar(q); } } else q.u += dt * q.v * (q.volta ? -1 : 1); const u = q.u, r = q.v; q.meu = me;
    if (q.volta) q.t += dt * q.v; if (q.volta ? q.t < q.guarda - q.alto : u < q.T) { const k = S(q.volta ? q.t / (q.guarda - q.alto - 0.05) : u / q.T); me.vx = me.vz = 0; [me.x, me.z] = H.collide(q.de[0] + (q.a[0] - q.de[0]) * k, q.de[1] + (q.a[1] - q.de[1]) * k, me.y, H.PLAYER_R - 0.03, this.world.passa); me.y = H.groundY(me.x, me.z, me.y); }
    if (q.volta ? q.baixo && !q.baixou && u < q.alto - 0.08 : q.baixo && !q.baixou && u > q.T * 0.3) { q.baixou = 1; me.crouch = true; me.abaixa = 0.14; } if (q.baixou && !q.ergueu && (q.volta ? u < q.pega * 0.6 : u > q.sobe + 0.1)) { q.ergueu = 1; me.crouch = q.era; me.abaixa = 0; }
    if (u >= q.pega && !q.pegou) { q.pegou = 1; this.reluz(q, 0); q.som?.(q.e.som || 'pickup', q.alvo); }
    // o tronco dobra na ida e volta a ficar reto enquanto a mão sobe
    const w = M((u - q.T * 0.3) / (q.pega - q.T * 0.3)) * (1 - M((u - q.sobe) / (q.alto - q.sobe))), b = q.b * w; this.debruca = b; this.frente = 0.45 * Math.sin(b); this.cai = 0.45 * (1 - Math.cos(b)); this.cam.copy(q.dir).multiplyScalar(this.frente); this.cam.y = -this.cai;
    // o olhar: desce até o objeto, acompanha ele subindo e volta
    const ox = me.x + this.cam.x, oz = me.z + this.cam.z, oy = me.y + me.eye + this.cam.y, hx = q.alvo.x - ox, hz = q.alvo.z - oz, ida = S(u / Math.max(0.3, q.pega * 0.8)), sobe = M((u - q.sobe) / (q.alto - q.sobe)), vai = 1 - S((u - q.fim) / 0.45), ph = clamp(me.pitch, -0.5, 0.1) - 0.1, y0 = volta(q.yaw - me.yaw) * 0.9 * (1 - sobe), p0 = clamp((-Math.atan2(oy - q.alvo.y, Math.max(0.2, Math.hypot(hx, hz))) - me.pitch) * 0.88, -1.25, 1);
    o[0] = mola(o[0], clamp(y0, -1.2, 1.2) * ida * vai, 11 * r); o[1] = mola(o[1], (p0 + (ph - me.pitch - p0) * sobe) * ida * vai, 11 * r);
    { const l = this.luz; l.x = ox + Math.sin(me.yaw) * 0.12; l.y = oy + 0.12; l.z = oz + Math.cos(me.yaw) * 0.12; l.cur = 0.55 * S((u - q.pega) / 0.3) * (1 - S((u - q.fim) / 0.4)); }
    if (q.volta) { if (u <= q.pega && !q.foi) { q.foi = 1; q.use(); } if (u <= 0) { this.q = null; return false; } return true; }
    if (u >= q.fim + (q.e.fim === 'fica' ? 0.02 : q.e.fim === 'usa' ? 0 : 0.36) && !q.foi) { q.foi = 1; if (!q.e.fim) q.som?.('pano', q.alvo, 0.5); q.use(); } if (u >= q.guarda + (q.e.fim ? 0.1 : 0)) { this.q = null; return false; }
    return true;
  }
  // depois da pose do corpo: a mão vai ao lugar deste instante e o objeto vai com ela. cam: a câmera deste quadro
  braco(corpo, me) {
    const q = this.q; if (!q) return; const p = corpo.p, e = q.e, n = q.n, s = n === 'R' ? 1 : -1, u = q.u, J = p.j, ha = J['ha' + n], ida = clamp((u - q.T * 0.25) / (q.pega - q.T * 0.25), 0, 1), sobe = M((u - q.sobe) / (q.alto - q.sobe)), desce = e.fim === 'usa' ? 0 : S((u - q.fim) / (q.guarda - q.fim)), k = M(ida) * (1 - (e.fim === 'fica' ? S((u - q.fim) / 0.3) : S((desce - 0.62) / 0.38))) * (1 - S((q.olhando && !q.viu ? this.exame.x : 0) * 1.5));
    // direita, cima e frente: primeiro de quem anda até o objeto, depois do olhar
    const yaw = me.yaw + this.off[0], pi = (me.pitch + this.off[1]) * 0.85, f = new V3(-Math.sin(yaw) * Math.cos(pi), Math.sin(pi), -Math.cos(yaw) * Math.cos(pi)), d = new V3(Math.cos(yaw), 0, -Math.sin(yaw)), c = new V3().crossVectors(d, f), d1 = new V3().crossVectors(q.dir, UP), olho = new V3(me.x, me.y + me.eye, me.z).add(this.cam), jeito = e.vem !== 'lado' && q.alvo.y - me.y > 1.05 ? 'parede' : e.vem;
    const A = giroMao(CHEGA[jeito], d1, UP, q.dir, s, new Q()), B = giroMao(MAO[e.mao], d, c, f, s, new Q()), F = new V3(f.x, 0, f.z).normalize(), Z = giroMao(MAO.bolso, d, UP, F, s, new Q()), giro = A.slerp(B, S(sobe * 1.15)).slerp(Z, desce);
    // de onde a mão vem, onde ele olha o objeto e onde guarda
    const x = Math.sin((u - q.alto) * 2.2) * 0.012, mostra = _P.copy(olho).addScaledVector(f, e.longe).addScaledVector(c, -e.baixo).addScaledVector(d, s * (e.lado + x)), bolso = new V3(me.x, me.y + me.eye - 0.74, me.z).addScaledVector(d, s * 0.25).addScaledVector(F, 0.02), alvo = new V3().copy(q.alvo).lerp(mostra, sobe); alvo.y += Math.sin(PI * sobe) * 0.035 + 0.07 * (1 - S(ida * 1.02)); alvo.lerp(bolso, desce); alvo.addScaledVector(F, Math.sin(PI * desce) * 0.05);
    const fecha = S((u - q.pega + 0.05) / 0.17) * (e.fim === 'usa' ? 1 : 1); dedos(p, n, e, fecha); ha.updateWorldMatrix(true, true);
    if (e.pinca) { _C.copy(J['pq' + n].getWorldPosition(_a)).add(J['db' + n + 3].getWorldPosition(_b)).add(J['dc' + n + 3].getWorldPosition(_c)).multiplyScalar(1 / 3); ha.worldToLocal(_C); } else _C.set(s * (0.021 + e.r), -0.079, -0.004);
    braco(p, n, alvo, giro, _C, k); ha.updateWorldMatrix(true, true); if (!q.pegou || q.foi || (q.olhando && !q.viu)) return;
    // dentro da mão: começa como estava no móvel e se ajeita enquanto sobe
    const hw = pw(ha, q0).clone(); q.r0 ||= hw.clone().invert().multiply(q.w0); const rel = q.r0.clone().slerp(q.rel, S(sobe * 1.7)), Qi = hw.multiply(rel), pos = ha.localToWorld(_a.copy(_C)); if (q.volta) { Qi.copy(pw(ha, q0)).multiply(q.rel).slerp(q.w0, 1 - S(sobe * 1.7)); q.m.visible = u < q.fim + 0.36; q.falta = q.alvo.clone().sub(pos); } q.falta ||= q.alvo.clone().sub(pos); const sol = 1 - S((u - q.pega) / 0.16); pos.addScaledVector(q.falta, sol); q.m.quaternion.copy(Qi); q.m.position.copy(pos).sub(_b.copy(q.G).applyQuaternion(Qi));
  }
}

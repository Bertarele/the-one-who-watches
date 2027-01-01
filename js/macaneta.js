// A mão de Ethan numa porta: a chave que entra na fechadura e gira, e o tranco da maçaneta que não cede. Abrir e fechar é com o mouse (arrasta.js).
import * as THREE from 'three';
import * as H from '../shared/house.js';
import { chave3D } from './objetos.js';

const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), S = (k) => ((k = clamp(k, 0, 1)), k * k * (3 - 2 * k)), volta = (a) => Math.atan2(Math.sin(a), Math.cos(a)), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4();
const CHAVE = 0.72, PONTA = 0.064 * CHAVE; // a chave tem 5,7 cm; a ponta fica a esta distância do centro da argola

// batidas de cada som de porta trancada, em segundos, com a força de cada uma (saem de tools/corta-sons.py), e a duração
export const TRANCADA = {calma: [['tranca_calma1', [[0.03, 0.72], [0.15, 1.0], [0.26, 0.6], [0.37, 0.38], [0.47, 0.74], [0.58, 0.61], [0.68, 0.64]], 1.09], ['tranca_calma2', [[0.04, 0.99], [0.16, 0.56], [0.27, 1.0], [0.4, 0.31], [0.53, 0.68], [0.79, 0.62]], 1.09], ['tranca_calma3', [[0.07, 1.0], [0.18, 0.86], [0.28, 0.5], [0.47, 0.36]], 0.65]], pressa: [['tranca_pressa1', [[0.04, 0.98], [0.23, 1.0], [0.33, 0.46]], 0.86], ['tranca_pressa2', [[0.08, 0.63], [0.21, 1.0], [0.37, 0.83], [0.47, 0.39]], 1.02], ['tranca_pressa3', [[0.12, 0.98], [0.24, 0.31], [0.37, 1.0], [0.63, 0.48]], 1.1]]};

export class Macaneta {
  constructor(world) { this.world = world; this.q = null; this.k = 0; this.off = [0, 0, 0]; }
  get prende() { return !!this.q && this.q.t < this.q.livre; } // enquanto a mão vai, os pés não obedecem ao teclado
  larga() { this.q = this.volta = null; if (this.chave) this.chave.visible = false; }
  // onde está a maçaneta deste lado da folha
  punho(P, x, z) { let b = null; P.o.updateWorldMatrix(true, false); for (const s of [-1, 1]) { _v.set(P.d.w - 0.12, 1.0, s * 0.085); P.o.localToWorld(_v); const d = Math.hypot(_v.x - x, _v.z - z); if (!b || d < b.d) b = { d, x: _v.x, y: _v.y, z: _v.z, s }; } return b; }

  // porta trancada no mouse: a mão não aparece, mas o corpo sente cada tranco
  tranca(id, me, pressa) { const P = this.world.doors[id]; if (P && !this.prende) this.q = { id, P, pressa, t: 0, livre: 0 }; }

  // porta trancada com a chave certa no bolso: tira a chave, encaixa na fechadura, gira e só então pega na maçaneta.
  // h: som(velocidade), vira() quando a lingueta corre, abre() quando a mão já está na maçaneta
  chaveia(id, me, h, pressa, n, mao) {
    if (this.prende) return; const P = this.world.doors[id], d = P.d, X = d.axis === 'x', n0 = X ? me.z - d.z : me.x - d.x, eu = Math.sign(n0) || 1, u = (X ? P.o.position.x : P.o.position.z) - d.hinge * (d.w - 0.12), dir = X ? eu : -eu, a = [u - dir * 0.1 + d.hinge * 0.03, eu * clamp(Math.abs(n0), 0.38, 0.43)], L = Math.hypot((X ? me.x : me.z) - a[0], n0 - a[1]);
    this.volta = null; this.chave?.removeFromParent(); const c = (this.chave = new THREE.Group()); c.add(chave3D(1)); for (let i = 1; i < n; i++) { const o = chave3D(1); o.rotation.y = 1.3 + i * 0.32; o.position.y = (i - 1.5) * 0.007; c.add(o); } c.visible = false; c.scale.setScalar(CHAVE); this.world.g.add(c);
    this.q = { id, usa: h, pressa, mao, t: 0, T: clamp(L / (pressa ? 3.6 : 2), 0.12, 0.6), v: pressa ? 1.5 : 1, de: [me.x, me.z], a: X ? [a[0], d.z + a[1]] : [d.x + a[1], a[0]], furo: new THREE.Vector3(X ? u : d.x + eu * 0.0245, d.y + 0.913, X ? d.z + eu * 0.0245 : u), N: new THREE.Vector3(X ? 0 : eu, 0, X ? eu : 0), dir: new THREE.Vector3(X ? eu : 0, 0, X ? 0 : -eu), livre: 1e9, k: 0, m: { n: 'R', k: 0, pinca: 1, giro: 0, p: new THREE.Vector3(), alvo: new THREE.Vector3() } };
  }
  // guarda: a chave já saiu; a mão direita volta para o bolso enquanto a esquerda abre a porta
  gira(dt, me, guarda) {
    const q = guarda || this.q, c = this.chave, o = this.off, m = q.m; q.t += dt; if (!guarda && q.t < q.T) { const k = S(q.t / q.T); me.vx = me.vz = 0; [me.x, me.z] = H.collide(q.de[0] + (q.a[0] - q.de[0]) * k, q.de[1] + (q.a[1] - q.de[1]) * k, me.y, H.PLAYER_R - 0.02, this.world.passa); }
    // o som bate com a mão: 0,2 s a chave encosta, 0,5 s está toda dentro, 0,8 s a lingueta corre
    const u = Math.max(0, q.t - q.T * 0.55) * q.v, e = (a, b) => S((u - a) / (b - a)); if (u > 0.5 && !q.s) { q.s = 1; q.usa.som(q.v); } if (u > 1.24 && !q.f) { q.f = 1; q.usa.vira(); }
    const sobe = e(0, 0.55), fora = 0.05 - 0.05 * e(0.5, 0.7) - 0.021 * e(0.74, 1.0) + 0.085 * e(1.62, 1.82), roda = 1.5 * e(1.05, 1.31) - 1.5 * e(1.4, 1.6), desce = e(1.72, 2.12), acha = Math.sin(clamp((u - 0.52) / 0.2, 0, 1) * PI) * 0.006;
    c.position.copy(q.furo).addScaledVector(q.N, fora + PONTA).addScaledVector(q.dir, acha); c.position.y += acha * 0.7; _s.set(me.x, me.y + 0.86, me.z).addScaledVector(q.N, -0.24).addScaledVector(q.dir, 0.2); c.position.lerp(_s, 1 - sobe + desce * sobe);
    const z = _z.copy(q.N).negate(), x = _x.set(0, -1, 0); _m.makeBasis(x, _y.crossVectors(z, x), z); c.quaternion.setFromRotationMatrix(_m).multiply(_q.setFromAxisAngle(_y.set(0, 0, 1), roda)).multiply(_q.setFromAxisAngle(_y.set(0, 1, 0), 0.7 * (1 - sobe) + 0.5 * desce)); c.visible = u > 0.05 && desce < 0.9;
    q.k += ((desce > 0.9 ? 0 : e(0, 0.3)) - q.k) * (1 - Math.exp(-dt * 16)); m.k = q.k; m.giro = -roda * 0.72; m.alvo.copy(c.position); m.p.copy(m.alvo).add(m.erro || _s.set(0, 0, 0));
    if (guarda) { if (u >= 2.3) { this.volta = null; c.visible = false; } return m.k > 0.004 ? m : null; }
    // o olhar desce até a fechadura
    const mola = (i, v, k) => { o[i] += (v - o[i]) * (1 - Math.exp(-dt * k)); }, dx = q.furo.x - me.x, dz = q.furo.z - me.z, w = e(0, 0.4) * (1 - 0.5 * e(1.5, 2)); mola(0, clamp(volta(Math.atan2(-dx, -dz) - me.yaw), -1.3, 1.3) * 0.92 * w, 9); mola(1, clamp((-Math.atan2(me.y + me.eye - q.furo.y, Math.hypot(dx, dz)) - me.pitch) * 0.9, -1.05, 0.4) * w, 9); mola(2, 0, 10);
    if (u >= 1.66) { this.q = null; this.volta = q; q.usa.abre(); } return m.k > 0.004 ? m : null;
  }

  // devolve para onde vai a mão neste quadro, quando há uma
  update(dt, me, ok) {
    this.mao2 = null; if (this.q?.usa) { if (ok) return this.gira(dt, me); this.larga(); } if (this.volta) { if (ok) this.mao2 = this.gira(dt, me, this.volta); else this.larga(); } const q = this.q, o = this.off, mola = (i, v, k) => { o[i] += (v - o[i]) * (1 - Math.exp(-dt * k)); };
    if (q && !ok) this.q = null; let puxa = 0; if (q && ok) {
      q.t += dt; if (q.P.tranco) q.b = q.P.tranco; if (!q.b || q.t > q.b.dura + 0.3) this.q = null;
      else for (const [t, f] of q.b.b) { const u = q.t - t + 0.05; if (u > 0 && u < 0.4) puxa += f * Math.sin(Math.min(1, u / (q.pressa ? 0.16 : 0.2)) * PI * 1.5) * Math.exp(-u * 5); }
    }
    mola(0, 0, 7); mola(1, 0, 7); mola(2, clamp(puxa, -1.1, 1.1) * (q?.pressa ? 0.055 : 0.01), puxa ? 22 : 12); return null;
  }
}

// no multiplayer: a mão dos amigos e da Ashley também vai à maçaneta quando a porta anda. m: { id, t, k }
export function maoNaPorta(world, p, m, x, z, yaw, dt) {
  const P = world.doors[m.id]; m.t += dt; if (!P || !p.malhas || m.t > 0.9) { p.pega = null; return; } let b = null; P.o.updateWorldMatrix(true, false); for (const s of [-1, 1]) { _v.set(P.d.w - 0.12, 1.0, s * 0.085); P.o.localToWorld(_v); const d = Math.hypot(_v.x - x, _v.z - z); if (!b || d < b[0]) b = [d, _v.x, _v.y, _v.z]; }
  const s = Math.sin(yaw), c = Math.cos(yaw), dx = b[1] - x, dz = b[3] - z, fr = dx * s + dz * c; m.n ||= dx * c - dz * s > 0 ? 'L' : 'R'; const e = (m.t < 0.5 ? 1 : 0) * clamp(fr / 0.2, 0, 1) * clamp((1.05 - b[0]) / 0.25, 0, 1); m.k += (e - m.k) * Math.min(1, dt * 15); if (m.k > 0.01) { p.root.updateMatrixWorld(true); p.alcanca(m.n, _v.set(b[1], b[2], b[3]), S(m.k)); }
}

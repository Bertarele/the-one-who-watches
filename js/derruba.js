// A chave que cai do bolso da Ashley no ateliê, quando ela passa correndo com a tesoura.
import { CHAVES } from './roteiro.js';

export const DERRUBA = {
  // a mesma chave, já no chão
  chaveDaPassagem() { if (!this.E.chaves.includes('passagem') && !this.coisas.has('chave_passagem')) this.chave('passagem').then(() => this.salva(1), () => {}); },
  // ela passa correndo e a chave pula do bolso: cai, quica e para sempre no mesmo lugar, à vista de quem está no chão
  derrubaChave(id, x, y, z) {
    if (this.E.chaves.includes(id) || this.coisas.has('chave_' + id)) return; this.chave(id, 1).then(() => this.salva(1), () => {}); const c = this.coisas.get('chave_' + id), g = c.m, K = CHAVES[id], nome = c.label, t0 = this.t, yaw = g.rotation.y; c.label = null; g.position.set(x, y, z);
    this.fundo((function* (h) {
      // cada pulo: quanto dura, de onde até onde e a altura
      const mx = x + (K.x - x) * 0.72, mz = z + (K.z - z) * 0.72, P = [[0.4, [x, y, z], [mx, K.y, mz], 0], [0.2, [mx, K.y, mz], [x + (K.x - x) * 0.94, K.y, z + (K.z - z) * 0.94], 0.09], [0.12, [x + (K.x - x) * 0.94, K.y, z + (K.z - z) * 0.94], [K.x, K.y, K.z], 0.025]]; let t = t0;
      for (const [n, [d, a, b, alto]] of P.entries()) { for (let k = 0; k < 1; ) { k = Math.min(1, (h.t - t) / d); const e = n ? k : k * k; g.position.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * e + alto * 4 * k * (1 - k), a[2] + (b[2] - a[2]) * k); const s = n === 2 ? 1 - k : 1; g.rotation.set(Math.sin(h.t * 21) * 0.9 * s * (n ? 0.4 : 1), yaw - (n === 2 ? 1 - k : 2 - n + (1 - k)) * 1.7, Math.cos(h.t * 17) * 0.7 * s * (n ? 0.4 : 1)); yield null; } t += d; h.sfx('chaves', b[0], b[1] + 0.05, b[2], [1, 0.45, 0.2][n], { ref: 2.6, rate: 1.1 + n * 0.12 }); }
      g.position.set(K.x, K.y, K.z); g.rotation.set(0, yaw, 0); c.label = nome;
    })(this));
  },
};

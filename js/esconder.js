// Entrar e sair dos esconderijos: o caminho dos olhos, a porta que se abre e a mão que puxa.
// f = quanto se está para fora do móvel, l = para o lado direito de quem olha para fora, y = altura dos olhos, giro = quanto falta virar.
import * as H from '../shared/house.js';

const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), volta = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const suave = (a, b, t) => { const k = clamp((t - a) / (b - a), 0, 1); return k * k * k * (k * (k * 6 - 15) + 10); };
const CHAO = { tile: 'tile1', conc: 'conc1', grass: 'grass1' };

// curva que passa por todos os pontos sem parar em nenhum. K: [[tempo, ...valores]…]
export function curva(K, t) {
  const n = K.length - 1; if (t <= K[0][0]) return K[0].slice(1); if (t >= K[n][0]) return K[n].slice(1); let i = 0; while (t > K[i + 1][0]) i++;
  const a = K[i], b = K[i + 1], h = b[0] - a[0], u = (t - a[0]) / h, u2 = u * u, u3 = u2 * u, tg = (j, k) => { if (!j || j === n) return 0; const p = K[j - 1], q = K[j], r = K[j + 1], d0 = (q[k] - p[k]) / (q[0] - p[0]), d1 = (r[k] - q[k]) / (r[0] - q[0]); return d0 * d1 <= 0 ? 0 : (3 * d0 * d1) / (d0 + d1 + Math.sign(d0) * Math.max(Math.abs(d0), Math.abs(d1))); };
  return a.slice(1).map((v, k) => (2 * u3 - 3 * u2 + 1) * v + (u3 - 2 * u2 + u) * h * tg(i, k + 1) + (-2 * u3 + 3 * u2) * b[k + 1] + (u3 - u2) * h * tg(i + 1, k + 1));
}

export class Passagem {
  // olhos: { x, y, z, yaw, pitch } de onde se parte. sai: 1 = saindo do esconderijo; maior que 1 = de um salto, tantas vezes mais rápido
  // baixo: na história, no carro, ele não fica sentado: escorrega e se deita no banco. Os giros abaixo são contados dessa posição
  constructor(h, olhos, sai, som, piso, baixo) {
    this.h = h; this.sai = sai; this.t = 0; const rit = (this.rit = Math.max(1, +sai || 1)); const y0 = (this.y0 = h.l * 3), carro = h.n === 'carro', L = Math.hypot(h.ex - h.x, h.ez - h.z) || 1;
    this.o = carro ? [Math.sign(h.ex - h.x), 0] : [-Math.sin(h.yaw), -Math.cos(h.yaw)]; this.d = [-this.o[1], this.o[0]]; void L;
    const loc = (x, z) => [(x - h.x) * this.o[0] + (z - h.z) * this.o[1], (x - h.x) * this.d[0] + (z - h.z) * this.d[1]], [fe, le] = loc(h.ex, h.ez), [f0, l0] = loc(olhos.x, olhos.z), lp = h.cx === undefined ? 0 : loc(h.cx, h.cz)[1], lado = lp < 0 ? -1 : 1, yo = olhos.y - y0, eye = H.EYE;
    const B = (this.baixo = baixo), yaw0 = B?.yaw ?? h.yaw, pit0 = B?.pitch ?? 0, [fb, lb] = B ? loc(B.x, B.z) : [0, 0], dentro = volta(Math.atan2(this.o[0], this.o[1]) - yaw0), tipo = (this.tipo = h.olho ? 'olho' : { mesa: 'mesa', cama: 'cama', banheira: 'banheira', carro: 'carro' }[h.n] || 'armario'), vira = tipo === 'olho' ? 0 /* ele já está de frente para a porta */ : tipo === 'armario' ? -lado * PI : tipo === 'carro' ? dentro : dentro || PI, ini = sai ? 0 : vira + volta(olhos.yaw - yaw0 - vira), p0 = sai ? 0 : olhos.pitch - pit0;
    const S = (t, n, v, o = {}) => som(n, h.x, y0 + (o.y ?? 1), h.z, v, { ...o, delay: t / rit }), pe = (t, v = 0.22) => som(CHAO[piso] || 'wood' + (1 + Math.floor(Math.random() * 4)), h.ex, y0, h.ez, v, { delay: t / rit, rate: 0.95 + Math.random() * 0.12 }), tras = (rit > 1 ? [0] : [0.3, 0.2, 0.1, 0]).find((q) => !q || H.isFree(h.x + this.o[0] * (fe + q) + this.d[0] * le, h.z + this.o[1] * (fe + q) + this.d[1] * le, y0)), a = sai ? 0 : clamp(Math.hypot(f0 - fe - tras, l0 - le) / 2.6, 0.32, 0.75);
    const vr = () => ({ rate: 0.95 + Math.random() * 0.1 }); this.mao = null; this.porta = null; this.luz = () => 1; this.corpo = () => true;
    if (tipo === 'olho') { this.K = sai ? [[0, 0, 0, h.y, 0, 0, 0], [0.4, fe, le, eye, 0, 0, 0]] : [[0, f0, l0, yo, ini, p0, 0], [0.45, 0, 0, h.y, 0, 0, 0]]; this.fim = this.dura = sai ? 0.4 : 0.45; if (sai) this.K = this.K.map((k) => k); this.corpo = () => false; return; }
    if (tipo === 'armario') {
      const abre = 1.5; if (!sai) {
        // chega perto, fecha a mão no puxador, puxa a porta recuando um passo, entra e fecha por dentro
        this.K = [[0, f0, l0, yo, ini, p0, 0], [a, fe - 0.04, le - lado * 0.05, 1.56, vira, -0.36, 0], [a + 0.16, fe - 0.03, le - lado * 0.05, 1.56, vira, -0.36, 0], [a + 0.54, fe + tras * 0.95, le + lado * 0.03, 1.6, vira, -0.26, 0], [a + 0.9, 0.45, lp * 0.8, 1.5, vira * 0.92, -0.16, lado * 0.03], [a + 1.21, 0.06, lp, h.y - 0.05, vira * 0.42, -0.12, lado * 0.04], [a + 1.45, 0.1, lp, h.y - 0.02, 0, -0.3, 0], [a + 1.75, 0.07, lp, h.y, 0, -0.2, 0], [a + 1.97, 0, lp, h.y, 0, 0, 0]];
        this.dura = this.fim = a + 1.97; const troca = a + 1.23; this.porta = { id: h.id, lado, a: 0, dentro: false }; this.portas = (t) => { this.porta.a = abre * (suave(a + 0.12, a + 0.62, t) - suave(a + 1.37, a + 1.85, t)); this.porta.dentro = t > troca; }; this.luz = (t) => 1 - suave(a + 1.45, a + 1.8, t);
        this.mao = (t) => (t < a + 0.95 ? { n: 'L', k: suave(a - 0.34, a - 0.02, t) - suave(a + 0.46, a + 0.7, t) } : { n: lado > 0 ? 'R' : 'L', k: suave(a + 1.21, a + 1.41, t) - suave(a + 1.81, a + 1.97, t) });
        pe(a * 0.5); S(a + 0.05, 'arm_abre', 0.6, vr()); pe(a + 0.34, 0.16); pe(a + 0.76, 0.18); pe(a + 1.04, 0.16); S(a + 1.78, 'arm_fecha', 0.55, vr());
      } else {
        this.K = [[0, 0, lp, h.y, 0, 0, 0], [0.24, 0.08, lp, h.y, 0, -0.1, 0], [0.56, 0.42, lp * 0.7, 1.49, 0, -0.08, 0], [0.96, fe + tras * 0.7, le, eye, 0, 0, 0]]; this.fim = 0.96; this.dura = 1.4; this.porta = { id: h.id, lado, a: 0, dentro: true }; this.portas = (t) => { this.porta.a = abre * (suave(0.02, 0.4, t) - suave(0.92, 1.36, t)); this.porta.dentro = t < 0.86; };
        this.mao = (t) => ({ n: lado > 0 ? 'R' : 'L', k: suave(0, 0.1, t) - suave(0.34, 0.56, t) }); this.luz = (t) => suave(0.6, 0.95, t); if (rit > 1) this.corpo = (f) => f > 0.6; /* no salto os ombros dele passam colados na câmera */ S(0, 'arm_abre', 0.55, vr()); pe(0.45, 0.16); pe(0.74); S(1.29, 'arm_fecha', 0.45, vr());
      }
    } else if (tipo === 'mesa') {
      if (!sai) { this.K = [[0, f0, l0, yo, ini, p0, 0], [a, fe - 0.02, le, 1.2, vira, -0.42, 0], [a + 0.36, 1.5, 0, 0.5, vira, -0.12, 0.03], [a + 0.66, 1.0, 0, 0.4, vira, 0.02, -0.04], [a + 0.98, 0.4, 0, 0.45, vira * 0.72, 0, 0.05], [a + 1.34, 0, 0, h.y, 0, 0, 0]]; this.dura = this.fim = a + 1.34; pe(a * 0.5); S(a + 0.1, 'sob', 0.0001); S(a + 0.3, 'creak3', 0.14, { y: 0.3 }); pe(a + 0.62, 0.12); pe(a + 0.95, 0.12); this.luz = (t) => 1 - suave(a + 0.5, a + 1.1, t); }
      else { this.K = [[0, 0, 0, h.y, 0, 0, 0], [0.42, 0.75, 0, 0.41, 0, 0.04, 0.03], [0.74, 1.35, le * 0.5, 0.5, 0, 0.06, -0.03], [1.16, fe, le, eye, 0, 0, 0]]; this.dura = this.fim = 1.16; pe(0.2, 0.12); pe(0.5, 0.12); S(0.8, 'creak3', 0.14, { y: 0.3 }); this.luz = (t) => suave(0.5, 1, t); }
      this.corpo = () => false; /* abaixado, a roupa dele passaria na frente da câmera */
    } else if (tipo === 'cama') {
      // ajoelha, espia embaixo, deita e escorrega de lado para dentro, até ficar de frente para o quarto
      if (!sai) { this.K = [[0, f0, l0, yo, ini, p0, 0], [a, fe + 0.04, le, 1.3, vira, -0.75, 0], [a + 0.42, fe + 0.02, le, 0.6, vira, -0.42, 0.04], [a + 0.78, fe - 0.02, le * 0.8, 0.26, vira * 0.86, -0.02, 0.24], [a + 1.3, 0.42, le * 0.3, 0.21, vira * 0.5, 0.02, 0.2], [a + 1.85, 0, 0, h.y, 0, 0, 0]]; this.dura = this.fim = a + 1.85; pe(a * 0.5); S(a + 0.3, 'creak3', 0.12, { y: 0.3 }); S(a + 0.5, 'pano', 0.5, { y: 0.2, rate: 0.9 }); S(a + 1.05, 'pano', 0.5, { y: 0.2, rate: 1.1 }); this.luz = (t) => 1 - suave(a + 0.6, a + 1.2, t); }
      else { this.K = [[0, 0, 0, h.y, 0, 0, 0], [0.55, 0.5, le * 0.4, 0.21, 0.1, 0.04, 0.12], [0.95, fe - 0.06, le, 0.34, 0.04, 0.02, 0.06], [1.3, fe, le, 0.85, 0, -0.1, 0], [1.65, fe, le, eye, 0, 0, 0]]; this.dura = this.fim = 1.65; S(0.05, 'pano', 0.45, { y: 0.2 }); pe(0.95, 0.14); pe(1.3, 0.18); this.luz = (t) => suave(0.7, 1.3, t); }
      this.corpo = () => false;
    } else if (tipo === 'banheira') {
      if (!sai) { this.K = [[0, f0, l0, yo, ini, p0, 0], [a, fe, 0.6, 1.6, vira, -0.46, 0], [a + 0.42, 0.42, 0.62, 1.69, vira * 0.9, -0.42, 0.05], [a + 0.8, 0.04, 0.42, 1.52, vira * 0.55, -0.24, -0.03], [a + 1.4, 0, 0, h.y, 0, 0, 0]]; this.dura = this.fim = a + 1.4; pe(a * 0.5); pe(a + 0.36, 0.24); pe(a + 0.7, 0.24); S(a + 1.05, 'sob', 0.0001); this.luz = (t) => 1 - suave(a + 0.8, a + 1.3, t); }
      else { this.K = [[0, 0, 0, h.y, 0, 0, 0], [0.42, 0.02, 0.4, 1.44, 0, -0.12, 0.02], [0.82, 0.42, 0.6, 1.69, 0, -0.24, -0.03], [1.22, fe, 0.45, eye, 0, 0, 0]]; this.dura = this.fim = 1.22; pe(0.62); pe(0.98); this.luz = (t) => suave(0.4, 0.9, t); }
      this.corpo = (f) => f > 0.62;
    } else {
      const abre = 1.15; this.porta = { id: h.id, lado: -1, a: 0, dentro: true };
      if (!sai) { this.K = [[0, f0, l0, yo, ini, p0, 0], [a, fe + 0.1, le + 0.12, 1.55, vira, -0.52, 0], [a + 0.3, fe - 0.02, le + 0.1, 1.42, vira * 0.98, -0.28, 0.02], [a + 0.62, 0.6, -0.26, 1.07, vira * 0.9, -0.14, 0.1], [a + 0.98, 0.14, -0.12, 1.03, vira * 0.45, -0.05, 0.04], [a + 1.36, 0, 0, h.y, 0, 0, 0]]; if (B) this.K = [this.K[0], ...this.K.slice(1, 5).map(([t, f, l, y, g, p, r]) => [t, f, l, y, g, p - pit0, r]), [a + 1.3, fb + 0.12, lb * 0.6, 1.0, vira * 0.12, -pit0 * 0.7, 0.1], [a + 1.95, fb, lb, B.y, 0, 0, B.rola]]; this.dura = this.fim = a + (B ? 2.05 : 1.55); this.portas = (t) => { this.porta.a = abre * (suave(a - 0.1, a + 0.32, t) - suave(a + 1.02, a + 1.42, t)); }; this.mao = (t) => ({ n: 'L', k: suave(a - 0.28, a - 0.06, t) - suave(a + 0.2, a + 0.42, t) }); this.luz = (t) => 1 - suave(a + 0.6, a + 1.1, t); pe(a * 0.5); S(a - 0.1, 'gaveta', 0.5, { rate: 0.8 }); S(a + 0.75, 'creak1', 0.12); S(a + 1.36, 'door_slam', 0.3, { rate: 1.5 }); if (B) { S(a + 1.35, 'pano', 0.5, { y: 0.7, rate: 0.9 }); S(a + 1.75, 'creak3', 0.1, { y: 0.5 }); } }
      else if (B) { this.K = [[0, fb, lb, B.y, 0, 0, B.rola], [0.4, fb + 0.05, lb * 0.6, 1.0, 0, -pit0 * 0.7, 0.08], [0.78, 0.62, -0.26, 1.1, 0, -pit0, 0.03], [1.25, fe, le, eye, 0, -pit0, 0]]; this.fim = 1.25; this.dura = 1.67; this.portas = (t) => { this.porta.a = abre * (suave(0.1, 0.47, t) - suave(1.19, 1.59, t)); }; this.luz = (t) => suave(0.5, 1, t); S(0, 'pano', 0.4, { y: 0.7 }); S(0.05, 'gaveta', 0.5, { rate: 0.8 }); pe(1.1); S(1.51, 'door_slam', 0.3, { rate: 1.5 }); }
      else { this.K = [[0, 0, 0, h.y, 0, 0, 0], [0.42, 0.14, -0.12, 1.04, dentro + PI > PI ? -0.7 : 0.7, 0, 0.04], [0.78, 0.62, -0.26, 1.08, 0.9 * -Math.sign(dentro), -0.04, 0.06], [1.2, fe, le, eye, 0, 0, 0]]; this.fim = 1.2; this.dura = 1.62; this.portas = (t) => { this.porta.a = abre * (suave(0.05, 0.42, t) - suave(1.14, 1.54, t)); }; this.luz = (t) => suave(0.5, 1, t); S(0, 'gaveta', 0.5, { rate: 0.8 }); pe(1.05); S(1.46, 'door_slam', 0.3, { rate: 1.5 }); }
      this.corpo = (f) => f > 1.25;
    }
  }
  // onde se fica de pé ao sair
  get chao() { const { h, o, d } = this, [f, l] = this.K[this.K.length - 1].slice(1); return [h.x + o[0] * f + d[0] * l, h.z + o[1] * f + d[1] * l]; }
  get acabou() { return this.t >= this.dura; }
  get solta() { return this.t >= this.fim; } // a partir daqui quem joga já manda
  passa(dt) { this.t += dt * this.rit; this.portas?.(this.t); }
  // { x, y, z, giro, pitch, roll, f } dos olhos agora
  olhos() { const [f, l, y, giro, pitch, roll] = curva(this.K, this.t), { h, o, d } = this; return { x: h.x + o[0] * f + d[0] * l, y: this.y0 + y, z: h.z + o[1] * f + d[1] * l, giro, pitch, roll, f }; }
}

// A mão de quem joga nunca fica parada: respira, treme um pouco, balança com o passo, atrasa quando ele vira o rosto e reajeita os dedos.
// Sai daqui um deslocamento em metros e um giro em radianos, no espaço da câmera: x direita, y cima, z para trás.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), volta = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// ondas que nunca se repetem juntas: um passeio lento e suave entre -1 e 1
const vaga = (t, k) => 0.5 * Math.sin(t * 0.83 + k) + 0.3 * Math.sin(t * 1.37 + k * 2.1) + 0.2 * Math.sin(t * 2.11 + k * 3.7);
// mola: passa um pouco do ponto e volta, como um braço de verdade
class Mola {
  constructor(w, z) { this.w = w; this.z = z; this.x = this.v = 0; }
  vai(a, dt) { const n = Math.ceil(dt / 0.012) || 1, h = dt / n; for (let i = 0; i < n; i++) { this.v += ((a - this.x) * this.w * this.w - 2 * this.z * this.w * this.v) * h; this.x += this.v * h; } return this.x; }
}

export class MaoViva {
  constructor() {
    this.t = Math.random() * 50; this.s = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, a: 0, b: 0 }; this.m = { x: new Mola(9, 0.5), y: new Mola(9.5, 0.5), z: new Mola(8, 0.6), g: new Mola(11, 0.42), p: new Mola(11, 0.42) };
    this.anda = this.corre = this.v = 0; this.prox = 4; this.ajeita = -1; this.lado = 1;
  }
  // um tapa na lanterna, um tranco no braço
  bate(f = 1) { this.m.p.v -= 2.6 * f; this.m.g.v += 1.5 * f * (this.lado = -this.lado); this.m.y.v -= 0.16 * f; this.aperto = 0.35; }
  // me: quem joga. fase: a do passo, a mesma que balança a câmera. nervo: 0 calmo, 1 apavorado ou sem fôlego
  passa(dt, me, fase, nervo = 0) {
    if (!(dt > 0)) return this.s; const { m, s } = this, t = (this.t += dt); if (!this.era) this.era = { ...this.pega(me) };
    const e = this.era, dx = me.x - e.x, dz = me.z - e.z, d = Math.hypot(dx, dz), salto = d > 0.6, gy = volta(me.yaw - e.yaw), gp = me.pitch - e.pitch, corte = salto || Math.abs(gy) > 0.7, yr = corte ? 0 : clamp(gy / dt, -5, 5), pr = corte ? 0 : clamp(gp / dt, -4, 4), sobe = salto ? 0 : clamp((me.y - e.y) / dt, -2.5, 2.5), v0 = this.v; this.era = this.pega(me);
    this.v += ((salto ? 0 : Math.min(6, d / dt)) - this.v) * Math.min(1, dt * 10); const v = this.v, arranca = clamp((v - v0) / dt, -9, 9); this.anda += (clamp(v / 1.9, 0, 1) - this.anda) * Math.min(1, dt * 6); this.corre += ((me.run && v > 2.4 ? 1 : 0) - this.corre) * Math.min(1, dt * 5);
    // o braço fica para trás quando ele vira, sobe escada ou arranca
    const px = m.x.vai(clamp(yr * 0.013, -0.034, 0.034), dt), py = m.y.vai(clamp(-pr * 0.011 - sobe * 0.006, -0.03, 0.03), dt), pz = m.z.vai(clamp(arranca * 0.0035, -0.022, 0.022), dt), g = m.g.vai(clamp(-yr * 0.045, -0.13, 0.13), dt), p = m.p.vai(clamp(-pr * 0.035, -0.1, 0.1), dt);
    // passo: um vaivém por pisada. Correndo, o braço inteiro trabalha. Nenhum passo sai igual ao outro
    const w = this.anda * (1 + 0.28 * vaga(t * 0.9, 4)) * (me.crouch ? 0.6 : 1), c = this.corre, A = w * (1 + 1.1 * c), f1 = Math.cos(fase + 0.55), f2 = Math.sin(fase * 2 + 0.7), f3 = Math.sin(fase + 0.2);
    // parado: a respiração levanta a mão, ela passeia devagar e o músculo treme de leve
    const ar = Math.sin(t * (1.55 + 1.5 * nervo) + 0.3 * Math.sin(t * 0.37)), fi = 0.00042 * (1 + 3.2 * nervo), tr = (k) => Math.sin(t * 47 + k) * Math.sin(t * 5.3 + k * 2) + 0.6 * Math.sin(t * 61 + k * 3);
    // de tempos em tempos ele reajeita o aparelho na mão: o pulso gira e os dedos soltam e fecham, um depois do outro
    if (this.ajeita < 0 && (this.prox -= dt) < 0) { this.ajeita = 0; this.lado = Math.random() < 0.5 ? -1 : 1; this.prox = 5 + Math.random() * 8; } let q = 0, d1 = 0, d2 = 0; if (this.ajeita >= 0) { const k = (this.ajeita += dt) / 0.95, onda = (a, b) => { const u = clamp((k - a) / (b - a), 0, 1); return Math.sin(u * Math.PI) ** 2; }; q = onda(0, 1); d1 = onda(0.02, 0.6); d2 = onda(0.25, 0.95); if (k >= 1) this.ajeita = -1; } this.aperto = Math.max(0, (this.aperto || 0) - dt);
    s.x = px + f1 * 0.0105 * A + vaga(t, 1) * 0.0032 + tr(1) * fi + q * 0.003 * this.lado; s.y = py + f2 * 0.0075 * A + f3 * 0.014 * c * w + ar * (0.0026 + 0.003 * nervo) + vaga(t, 7) * 0.0022 + tr(5) * fi; s.z = pz + f3 * (0.004 * A + 0.02 * c * w) + vaga(t, 3) * 0.002;
    s.rx = p + f2 * 0.02 * A + f3 * 0.05 * c * w + ar * 0.009 + vaga(t, 9) * 0.011 + tr(2) * fi * 4 + q * 0.03; s.ry = g * 0.7 + f1 * 0.018 * A + vaga(t, 5) * 0.014 + tr(8) * fi * 4; s.rz = g + f1 * 0.03 * A + vaga(t, 2) * 0.013 + q * 0.075 * this.lado;
    const solta = 0.16 + 0.16 * vaga(t * 0.8, 6) - 0.14 * w; s.a = clamp(solta + d1 * 0.75, 0, 1) * (this.aperto ? 0.1 : 1); s.b = clamp(solta + 0.1 * vaga(t, 11) + d2 * 0.8, 0, 1) * (this.aperto ? 0.1 : 1); return s;
  }
  pega(me) { return { x: me.x, y: me.y, z: me.z, yaw: me.yaw, pitch: me.pitch }; }
}

// O fôlego de Ethan: ofega enquanto corre, mais forte conforme a energia acaba, e demora a se acalmar depois que para.
// caca: ela está atrás dele. calado: escondido, ele prende a respiração, a não ser que o medo seja maior (me.ofega)
export class Folego {
  constructor() { this.k = 0; this.r = 1; }
  passa(dt, me, audio, on, caca, calado) {
    me.arfa = Math.max(0, (me.arfa || 0) - dt); const e = me.stamina; let a = 0; if (on) a = Math.max(me.run ? 0.42 + (1 - e) * 0.62 : 0, me.tired ? 0.9 : clamp((0.62 - e) * 1.7, 0, 0.95), caca ? 0.5 : 0, Math.min(0.95, (me.arfa || 0) * 0.16)) * (calado && !me.ofega ? 0.35 : 1);
    this.k += (a - this.k) * (1 - Math.exp(-dt / (!on ? 0.15 : a > this.k ? 0.45 : 1.3))); if (!audio.buf.ofego) return;
    const v = Math.round(this.k * 25) / 25; if (v < 0.04) { if (audio.loops.ofego) audio.end('ofego', 0.5); return; }
    const h = audio.loop('ofego', 'ofego', v * 0.85, { fade: 0.25 }), r = Math.round((0.94 + (1 - e) * 0.16) * 50) / 50; if (h && (r !== this.r || h !== this.h)) { this.r = r; this.h = h; h.rate(r); }
  }
}

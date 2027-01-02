// O mouse que vira a câmera. Com o cursor preso, o navegador às vezes inventa um salto: um aviso só, enorme, sem embalo antes nem depois.
// Aqui esse aviso espera um instante. Se o próximo for para o mesmo lado, era um giro rápido de verdade e os dois valem; se não, ele é jogado fora.
const LIVRE = 70, NADA = [0, 0];

export class Mira {
  constructor() { this.zera(); this.cego = 0; }
  zera() { this.v = 0; this.t = 0; this.duvida = null; this.y = this.p = 0; }
  // o cursor acabou de ser preso ou a janela voltou: os primeiros avisos não são da mão
  espera(agora, ms = 90) { this.zera(); this.cego = agora + ms; }
  // um aviso do navegador, em pontos. Devolve quanto a mão andou de verdade
  ouve(dx, dy, agora) {
    if (agora < this.cego) return NADA; const m = Math.hypot(dx, dy), passo = Math.min(4, Math.max(1, (agora - this.t) / 17)), d = this.duvida; this.t = agora; this.duvida = null;
    if (d && agora - d.t < 90 && m > d.m * 0.2 && d.dx * dx + d.dy * dy > 0.4 * d.m * m) { this.v = Math.max(m, d.m); return [d.dx + dx, d.dy + dy]; }
    if (m > (LIVRE + this.v * 4) * passo) { this.duvida = { dx, dy, m, t: agora }; this.v *= 0.6; return NADA; }
    this.v = Math.max(m, this.v * 0.7); return [dx, dy];
  }
  // a câmera gira: um empurrão grande se espalha por alguns quadros, um pequeno vale na hora
  gira(y, p) { this.y += y; this.p += p; }
  passa(olhar) { const m = Math.hypot(this.y, this.p); if (!m) return; const k = m < 0.14 ? 1 : 0.6; olhar(this.y * k, this.p * k); this.y *= 1 - k; this.p *= 1 - k; }
}

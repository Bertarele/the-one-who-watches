// Quem anda pela casa no modo história: Ashley seguindo o roteiro e, depois, Ashley caçando.
import { CORRIDA } from './cacadas.js';
import { RUA } from './paranoia.js';
import * as H from '../shared/house.js';
import { CatmullRomCurve3, Vector3 } from 'three';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), volta = (a) => Math.atan2(Math.sin(a), Math.cos(a)), R = (a, b) => a + Math.random() * (b - a), um = (l) => l[Math.floor(Math.random() * l.length)];

export class Ator {
  constructor(p, h) { this.p = p; p.historia = true; this.h = h; this.x = this.z = this.y = this.yaw = 0; this.on = false; this.anim = 'idle'; this.face = 'neutro'; this.vel = 1.25; this.sa = 0; this.vol = 0.5; this.encara = false; this.chegou = true; this.va = this.vy = this.rx = this.rz = 0; p.root.visible = false; p.chao = (x, z) => H.pisoY(x, z, this.y) - this.y; }
  por(x, y, z, yaw = this.yaw) { this.x = x; this.y = y; this.z = z; this.yaw = yaw; this.on = true; this.rota = null; this.chegou = true; this.va = this.vy = this.rx = this.rz = 0; this.mao = null; this.alvoYaw = undefined; this.corta = true; return this; }
  faz(anim, face) { this.anim = anim; if (face) this.face = face; return this; }
  get dist() { const m = this.h.me; return Math.hypot(this.x - m.x, (this.y - m.y) * 1.6, this.z - m.z); }
  some() { this.on = false; this.rota = null; this.chegou = true; this.p.root.visible = false; }
  // toca uma gravação do Mixamo, do segundo de ao segundo ate. raiz: quanto do chão que a gravação anda vale aqui (1 = tudo). Acaba quando ela termina ou quando outra pose entra
  grava(id, o = {}) { const p = this.p, m = (p.mx = { id, de: o.de || 0, vel: o.vel ?? 1, raiz: o.raiz ?? 1, sobe: o.sobe || 0, rosto: o.rosto || null }), ate = o.ate ?? 99; this.faz('mx', o.face); return this.h.ate(() => this.anim !== 'mx' || p.mx !== m || (p.mov.mx0 === m && p.mov.gt >= Math.min(ate, p.mov.g.dur) - 0.01), 30); }
  virar(x, z) { this.alvoYaw = Math.atan2(x - this.x, z - this.z); }
  // o caminho dá a volta nas folhas abertas e nas que a própria pessoa vai abrir (sempre para longe dela)
  traca(x, y, z) {
    const w = this.h.world, de = { x: this.x, y: this.y, z: this.z }, barra = (id) => this.h.trancas.has(id) || (this.h.ilhado && (id === 'frente' || id === 'fundos')), vao = new Map(); let r = null;
    for (let i = 0; i < 4; i++) { r = H.findPath(de, { x, y, z }, barra, w.folhas(vao)); if (!r) break; let novas = 0; for (let k = 1; k < r.length; k++) for (const p of H.DOORS) { const q = w.doors[p.id]; if (vao.has(p.id) || !q || q.open || q.cur > 0.3 || Math.min(Math.abs(r[k].y - p.y), Math.abs(r[k - 1].y - p.y)) > 0.7) continue; const a = r[k - 1], b = r[k], X = p.axis === 'x', n0 = X ? a.z - p.z : a.x - p.x, n1 = X ? b.z - p.z : b.x - p.x; if (n0 * n1 > 0 || n0 === n1) continue; const t = n0 / (n0 - n1), l = X ? a.x + (b.x - a.x) * t - p.x : a.z + (b.z - a.z) * t - p.z; if (Math.abs(l) < p.w / 2 + 0.1) { vao.set(p.id, n1 > n0 ? 1 : -1); novas++; } } if (!novas) break; }
    this.ri = 1; this.rota = r && r.length > 1 ? r : null; return !!r; }
  // anda até um ponto; a promessa termina quando chega. ja: a cena corta para quem já vinha andando
  ir(x, y, z, o = {}) { this.vel = o.vel ?? 1.25; this.anda = o.anim || 'walk'; this.fim = o.fim || 'idle'; const ok = this.traca(x, y, z); if (o.ja) this.va = this.vel; this.chegou = !this.rota; if (this.rota) this.anim = this.anda; else if (!ok) { this.x = x; this.y = y; this.z = z; } return this.h.ate(() => this.chegou, o.lim || 90); }
  // um caminho desenhado à mão, para as cenas: passa por lugares onde o jogador não passa
  trilha(pts, o = {}) { this.vel = o.vel ?? 1.25; this.anda = o.anim || 'walk'; this.fim = o.fim || 'idle'; this.rota = [{ x: this.x, z: this.z }, ...pts.map(([x, z]) => ({ x, z }))]; this.ri = 1; this.chegou = false; this.anim = this.anda; if (o.ja) this.va = this.vel; return this.h.ate(() => this.chegou, o.lim || 20); }
  para() { this.rota = null; this.chegou = true; }
  // corrida em curva, num impulso só. pts: [x, z, velocidade]. Ela freia antes da curva, deita o corpo para dentro e arranca na saída
  curva(pts, o = {}) {
    this.vel = o.vel ?? 5; this.anda = o.anim || 'run'; this.fim = o.fim || this.anda; const P = [[this.x, this.z, this.vel], ...pts], c = new CatmullRomCurve3(P.map(([x, z]) => new Vector3(x, 0, z)), false, 'centripetal'), n = P.length - 1, v = new Vector3(), l = []; for (let i = 0; i <= n * 24; i++) { const u = i / 24, k = Math.min(n - 1, Math.floor(u)), f = u - k; c.getPoint(u / n, v); l.push({ x: v.x, z: v.z, v: P[k][2] + (P[k + 1][2] - P[k][2]) * f }); }
    this.rota = l; this.ri = 1; this.chegou = false; this.anim = this.anda; this.va = this.vel; this.alvoYaw = this.yaw = Math.atan2(l[1].x - this.x, l[1].z - this.z); return this.h.ate(() => this.chegou, o.lim || 12);
  }
  // mudou de ideia correndo: em vez de virar no lugar, faz a volta num arco, se houver espaço para ele
  suaviza() {
    const r = this.rota; if (!r || this.va < 2 || r.length < 2) return; const s0 = Math.sin(this.yaw), c0 = Math.cos(this.yaw), livre = (x, z) => { const [a, b] = H.collide(x, z, this.y, 0.22, this.h.world.isOpen); return Math.hypot(a - x, b - z) < 0.03; }, q = r.find((w, i) => i && Math.hypot(w.x - this.x, w.z - this.z) > 0.9) || r.at(-1), a = volta(Math.atan2(q.x - this.x, q.z - this.z) - this.yaw); if (Math.abs(a) < 0.7) return;
    for (const lado of Math.abs(a) > 2.6 ? [Math.sign(a), -Math.sign(a)] : [Math.sign(a)]) for (const R0 of [0.75, 0.55, 0.4]) {
      const cx = this.x + c0 * lado * R0, cz = this.z - s0 * lado * R0, arco = []; let ok = true; for (let t = 0.12; t < 4.4; t += 0.12) { const y = this.yaw + lado * t, x = cx - Math.cos(y) * lado * R0, z = cz + Math.sin(y) * lado * R0; if (!livre(x, z)) { ok = false; break; } arco.push({ x, z, v: Math.min(this.vel, 1.6 + R0 * 1.6) }); const falta = volta(Math.atan2(q.x - x, q.z - z) - y) * lado; if (falta < 0.1 && falta > -1.2) break; }
      const f = arco.at(-1); if (!ok || !f || !H.los({ x: f.x, y: this.y, z: f.z }, { x: q.x, y: this.y, z: q.z }, this.h.world.isOpen)) continue; this.rota = [{ x: this.x, z: this.z }, ...arco, ...r.slice(r.indexOf(q))]; this.ri = 1; return;
    }
  }
  // o que vem pela frente no caminho: quanto falta, a próxima porta fechada e a próxima curva fechada
  adiante() {
    let x = this.x, z = this.z, L = 0, porta = null, curva = null, ux = 0, uz = 0; for (let i = this.ri; i < this.rota.length; i++) {
      const q = this.rota[i], dx = q.x - x, dz = q.z - z, d = Math.hypot(dx, dz); if (d < 1e-4) continue; const vx = dx / d, vz = dz / d; if (!curva && (ux || uz) && L < 1.6) { const a = Math.acos(clamp(ux * vx + uz * vz, -1, 1)); if (a > 0.5) curva = [L, a]; } ux = vx; uz = vz;
      if (!porta && L < 2.6) for (const p of H.DOORS) { if (Math.abs(p.y - this.y) > 0.7 || (this.h.world.doors[p.id]?.cur ?? 1) > 0.75) continue; const X = p.axis === 'x', n0 = X ? z - p.z : x - p.x, n1 = X ? q.z - p.z : q.x - p.x; if (n0 * n1 > 0 || n0 === n1) continue; const t = n0 / (n0 - n1), l = X ? x + dx * t - p.x : z + dz * t - p.z; if (Math.abs(l) < p.w / 2 + 0.12 && (!porta || L + d * t < porta[0])) porta = [L + d * t, p.id]; }
      L += d; x = q.x; z = q.z;
    }
    return { L, porta, curva };
  }
  // acelera, freia antes de chegar e nas curvas, e abre a porta com a mão sem precisar congelar na frente dela
  segue(dt) {
    if (!this.rota) { this.va = Math.max(0, this.va - dt * 9); return 0; } const caca = this.modo === 'caca', vc = this.rota[this.ri]?.v, q = vc === undefined ? this.adiante() : { L: 9 }, corre = this.vel > 2.4, degrau = (this.p.degrau = !!H.stairAt(this.x, this.z, this.y)); let v = this.vel * (degrau ? (corre ? 0.86 : 0.7) : 1);
    if (vc !== undefined) v = vc; else if (!caca && !this.semFreio) v = Math.min(v, 0.16 + Math.sqrt(2 * (corre ? 4.6 : 1.7) * Math.max(0, q.L - 0.02))); if (q.curva) v = Math.min(v, this.vel * (1 - (caca ? 0.16 : 0.42) * Math.sin(Math.min(q.curva[1], 2.4) / 2) ** 2) + q.curva[0] * 2.4);
    if (q.porta) {
      const [d, id] = q.porta, P = this.h.world.doors[id]; if (this.arromba) { /* fugindo a toda: a porta se escancara na frente dela, sem ela diminuir */ if (!P.open && d < 1.9) { const D = H.DOOR_BY_ID[id]; this.h.world.setDoor(id, true, 'burst', { x: this.x, z: this.z }); this.h.sfx('door_burst', D.x, D.y + 1, D.z, 0.8); } q.porta = null; }
    }
    if (q.porta) {
      const [d, id] = q.porta, P = this.h.world.doors[id], solta = (d - 0.42) * (corre ? 3.6 : 1.9), abrindo = P?.open && P.mao === undefined; if (!abrindo && d < (corre ? 0.98 : 0.86) + this.va * 0.05 && (!this.mao || this.mao.id !== id)) this.mao = { id, t: 0, forte: this.pressa, k: 0 };
      v = Math.min(v, Math.max(0, solta) + (P.cur > 0.5 ? 0.7 : 0.05)); if (d < 0.36 && P.cur < 0.55) v = 0;
    }
    this.va = v > this.va ? Math.min(v, this.va + dt * (this.arromba ? 20 : corre ? 6.5 : 3.2)) : Math.max(v, this.va - dt * (q.porta ? 12 : 9)); let falta = this.va * dt, d0 = 0;
    while (falta > 0 && this.rota) {
      const w = this.rota[this.ri], dx = w.x - this.x, dz = w.z - this.z, d = Math.hypot(dx, dz); if (d < 0.03) { if (++this.ri >= this.rota.length) { this.rota = null; this.chegou = true; this.anim = this.fim ?? 'idle'; } continue; }
      const m = Math.min(d, falta); this.x += (dx / d) * m; this.z += (dz / d) * m; this.y = H.groundY(this.x, this.z, this.y); this.alvoYaw = Math.atan2(dx, dz); falta -= m; d0 += m;
    }
    return d0;
  }
  // a mão vai à maçaneta (ou empurra a folha, com pressa), a porta cede e o braço volta
  abrePorta(dt) {
    const m = this.mao; if (!m) return; m.t += dt; const P = this.h.world.doors[m.id], toca = m.forte ? 0.1 : 0.32, fica = m.forte ? 0.12 : 0.26; if (!P) { this.mao = null; return; } if (m.t >= toca && !m.foi) { m.foi = 1; if (m.fecha) this.h.fecha(m.id, m.how); else this.h.abre(m.id, m.forte ? 'burst' : null, this); } const k = m.t < toca ? m.t / toca : 1 - (m.t - toca - fica) / 0.36; if (k <= 0) { this.mao = null; return; }
    if (!this.p.malhas || this.livre || this.p.pisa > 1) return; const d = P.d, lado = Math.sign(d.axis === 'x' ? this.z - d.z : this.x - d.x) || 1; P.o.updateWorldMatrix(true, false); const v = (this._m ||= this.h.cam.position.clone()), p = this.p, s = Math.sin(this.yaw), c = Math.cos(this.yaw); let best = null;
    for (const zl of [-1, 1]) { v.set(d.w - (m.forte ? 0.24 : 0.12), m.forte ? 1.22 : 1.0, zl * 0.07); P.o.localToWorld(v); const n = Math.hypot(v.x - this.x, v.z - this.z); if (!best || n < best[0]) best = [n, v.x, v.y, v.z]; } v.set(best[1], best[2], best[3]); const dx = v.x - this.x, dz = v.z - this.z, fr = dx * s + dz * c, sd = dx * c - dz * s; void lado; m.n ||= p.naMao || (sd > 0) ? 'L' : 'R';
    const e = clamp(k, 0, 1) * clamp((fr - 0.05) / 0.2, 0, 1) * clamp((1.15 - best[0]) / 0.3, 0, 1); m.k += (e - m.k) * Math.min(1, dt * 16); if (m.k > 0.01) { p.root.updateMatrixWorld(true); p.alcanca(m.n, v, m.k * m.k * (3 - 2 * m.k)); }
  }
  // fecha com a mão: vira para a porta, segura a maçaneta e só então a folha anda
  async fechaPorta(id, how, pronta) { const P = this.h.world.doors[id]; if (!P?.open && P?.mao === undefined) return; if (how === 'slam' && this.p.malhas && P.cur > 0.95) return this.batePorta(id, P, pronta); await pronta; const [, , , x, z] = this.h.world.ponta(P); this.virar(x, z); await this.h.w(how === 'slam' ? 0.18 : 0.4); this.mao = { id, t: 0, k: 0, fecha: 1, how, forte: how === 'slam' }; await this.h.ate(() => !P.open, 1.2); if (P.open) this.h.fecha(id, how); }
  // bate com raiva: a mão vai até a maçaneta, segura, e o braço puxa. A folha só começa a andar com a mão nela. Se a folha abre para o lado de quem bate, a mão
  // solta no meio do caminho, antes de ficar do outro lado, e o embalo termina; se abre para fora, a mão vai até o fim. pronta: espera por isto já com a mão na maçaneta
  async batePorta(id, P, pronta) {
    const h = this.h, d = P.d, X = d.axis === 'x', lado = Math.sign(X ? this.z - d.z : this.x - d.x) || 1, dentro = P.lado === lado, gira = (k) => { P.cur = k; P.o.rotation.y = P.a0 + (P.a1 - P.a0) * k; };
    const v = P.o.localToWorld(this.h.cam.position.clone().set(d.w - 0.07, 1, 0)), dx = v.x - this.x, dz = v.z - this.z, n = dx * Math.cos(this.yaw) - dz * Math.sin(this.yaw) > 0 ? 'L' : 'R'; this.para(); this.alvoYaw = this.yaw + clamp(volta(Math.atan2(dx, dz) - this.yaw), -0.32, 0.32);
    P.mao = undefined; const t = (this.toque = this.naMacaneta(id, n, { vai: 2.4, dedos: 0.8, cot: [0.75, -0.8, -0.2] })); P.espera = 1e9; P.how = ''; await h.w(0.5); await pronta;
    this.p.bate = 0; this.p.bateLado = n === 'L' ? 1 : -1; this.faz('batePorta', 'brava'); await h.aos(0.2, (k) => { this.p.bate = -0.3 * k * k * (3 - 2 * k); }); h.sfx('door_open', d.x, d.y + 1, d.z, 0.5, { rate: 1.9 });
    const x0 = this.x, z0 = this.z, p = dentro ? 0.24 : -0.55, px = X ? 0 : -lado * p, pz = X ? -lado * p : 0;
    await h.aos(0.5, (k) => { const q = Math.min(1, k * 1.15), m = q * q * (3 - 2 * q), a = dentro ? 0.3 * m + 0.7 * clamp((k - 0.55) / 0.45, 0, 1) ** 2 : m; gira(1 - k ** 2.1); this.p.bate = -0.3 + 1.3 * m; this.x = x0 + px * a; this.z = z0 + pz * a; if (k > (dentro ? 0.62 : 0.94) && !t.solta) Object.assign(t, { solta: 1, vai: 8 }); });
    gira(0); P.espera = 0; P.open = false; h.sfx('door_slam', d.x, d.y + 1, d.z, 1.5); h.fx.shake(0.45); t.solta = 1;
    h.fundo((function* (A) { const b0 = A.p.bate, t0 = h.t; while (h.t - t0 < 0.5 && A.anim === 'batePorta') { const k = (h.t - t0) / 0.5; A.p.bate = b0 * (1 - k * k * (3 - 2 * k)); yield null; } if (A.anim === 'batePorta') A.faz('idle'); })(this));
  }
  // as duas mãos num alvo que se mexe, como os ombros de alguém
  agarra(dt) { const q = this.toque, p = this.p, v = (this._m ||= this.h.cam.position.clone()); q.k = clamp(q.k + dt * (q.vai || 4) * (q.solta ? -1 : 1), 0, 1); if (q.solta && q.k <= 0) { this.toque = null; return; } const k = q.k * q.k * (3 - 2 * q.k); p.root.updateMatrixWorld(true); for (const n of ['L', 'R']) if (q[n]) p.alcanca(n, q[n](v), k, q.cot, q); }
  // uma mão na maçaneta do lado em que ela está, acompanhando a folha enquanto a porta anda
  naMacaneta(id, n, o = {}) { const P = this.h.world.doors[id]; let z = 0; return { [n]: (v) => { P.o.updateWorldMatrix(true, false); if (!z) { const d = (s) => { P.o.localToWorld(v.set(P.d.w - 0.12, 1, s * 0.09)); return Math.hypot(v.x - this.x, v.z - this.z); }; z = d(1) < d(-1) ? 1 : -1; } return P.o.localToWorld(v.set(P.d.w - 0.12, 1.02, z * 0.1)); }, k: 0, vai: 2.6, dedos: 0.62, cot: [0.7, -1, -0.2], ...o }; }
  // as mãos na cintura, com os cotovelos para fora, acompanhando a bacia
  cinta() { const J = this.p.j, lado = (s) => (v) => J.hips.localToWorld(v.set(s * CINTA[0], CINTA[1], CINTA[2])); return { L: lado(1), R: lado(-1), k: 0, vai: 3.4, cinta: 1, cot: [1, -0.12, -0.4], dedos: 0.22, punho: PUNHO }; }
  update(dt) {
    if (!this.on) { this.p.root.visible = false; return; } const p = this.p, r = p.root, x0 = this.x, z0 = this.z, anima = !(this.rota || this.livre), d1 = this.segue(dt); dt = Math.max(dt, 1e-4);
    // o corpo corta as quinas do caminho: segue um pouco atrás do ponto exato, sem trancos
    const ax = this.rx, az = this.rz, f = this.livre || this.corta ? 0 : Math.exp(-dt * 13); if (d1) { this.rx -= this.x - x0; this.rz -= this.z - z0; } this.rx *= f; this.rz *= f; const mx = (d1 ? this.x - x0 : 0) + this.rx - ax, mz = (d1 ? this.z - z0 : 0) + this.rz - az, d = this.parede ? this.parede * dt /* no teto e na parede quem conta o passo é a cena */ : this.corta ? d1 : Math.hypot(mx, mz); void anima;
    if (this.anim === 'mx' && p.mx?.raiz && p.mov) { const v = p.mov.andou(dt, (this._r ||= new Vector3())).multiplyScalar(p.mx.raiz), s = Math.sin(this.yaw), c = Math.cos(this.yaw); [this.x, this.z] = H.collide(this.x + v.x * c + v.z * s, this.z - v.x * s + v.z * c, this.y, 0.22, this.h.world.isOpen); } p.noTeto = !!this.parede || this.vel > 4.3; p.rasteira = this.gatinha || this.vel < 1.3 ? 1 : 0;
    if (d / dt > 0.35 && this.rota) this.alvoYaw = Math.atan2(mx, mz);
    if (this.alvoYaw !== undefined && !this.livre) { const g = this.rota ? this.giro || 7 : Math.min(this.giro || 4.2, 9), k = volta(this.alvoYaw - this.yaw), w = clamp(k * 9, -g, g); this.vy += (w - this.vy) * (1 - Math.exp(-dt * 20)); this.yaw += Math.abs(this.vy * dt) > Math.abs(k) && Math.sign(this.vy) === Math.sign(k) ? k : this.vy * dt; if (Math.abs(k) < 0.01 && !this.rota) { this.alvoYaw = undefined; this.vy = 0; } } else this.vy = 0;
    this.deita(dt); r.visible = !this.oculta; r.position.set(this.x + this.rx, this.y + (this.dy || 0), this.z + this.rz); if (!this.livre) r.rotation.set(0, this.yaw, 0); p.speed = d / dt;
    const an = this.anim; p.step(d * p.ritmo(p.speed, this.vel > 2.4));
    p.setFace(this.face); if (this.parada && !this.corta) return; const J = p.j, v = (this.vo ||= [0, 0]); J.neck.rotation.y -= v[0]; J.head.rotation.y -= v[0]; J.head.rotation.x -= v[1] + (v[2] || 0); const c = this.corta; if (c) { p.pose(an, 0.02, true); this.corta = false; } else p.pose(an, dt); this.abrePorta(dt); if (an === 'cintura' ? !this.toque : this.toque?.cinta) { if (an === 'cintura') this.toque = this.cinta(); else this.toque.solta = 1; } if (this.toque) this.agarra(dt);
    r.updateMatrixWorld(true); this.vira(c ? 1 : 1 - Math.exp(-dt * 7)); p.look(this.olho ? (this._o ||= this.h.cam.position.clone()).copy(this.olho) : this.h.cam.position); this.sa += d; if (p.malhas ? p.pisou && d > 0 : this.sa > (this.vel > 2.4 ? 1.05 : 0.7)) { this.sa = 0; this.h.passo(this.x, this.y, this.z, this.vol * clamp(p.speed / 1.3, 0.4, 1.7)); if (this.anim === 'quatro') this.palmas = 0.045; }
    // de quatro, as mãos batem no chão logo depois dos pés
    if (this.palmas > 0 && (this.palmas -= dt) <= 0) this.h.passo(this.x, this.y, this.z, this.vol * 1.1);
  }
  // correndo, o corpo inclina para dentro da curva, para trás ao frear e para a frente ao arrancar
  deita(dt) {
    const t = (this.p.tomba ||= { r: 0, f: 0 }), corre = this.rota && !this.livre && this.vel > 2.4 && this.anim !== 'quatro', k = 1 - Math.exp(-dt * 8), v = this.va, a = clamp((v - (this.vb ?? v)) / dt, -12, 9); this.vb = v; this.ac = (this.ac || 0) + (a - (this.ac || 0)) * (1 - Math.exp(-dt * 12));
    t.r += ((corre ? clamp(Math.atan((v * this.vy) / 9.8) * 0.48, -0.25, 0.25) : 0) - t.r) * k; t.f += ((corre ? clamp(this.ac * 0.026, -0.2, 0.12) : 0) - t.f) * k; if (this.corta) t.r = t.f = 0;
  }
  // de ponta-cabeça: a conta é feita no espaço do corpo
  viraNoTeto(k) { const J = this.p.j, v = this.vo, o = this.p.root.worldToLocal((this._t ||= this.h.cam.position.clone()).copy(this.h.cam.position)), on = this.olhaEu; v[0] += ((on ? clamp(Math.atan2(o.x, o.z), -1.5, 1.5) * 0.5 : 0) - v[0]) * k; v[1] += ((on ? clamp(Math.atan2(0.75 - o.y, Math.hypot(o.x, o.z)), -0.8, 0.9) * 0.5 : 0) - v[1]) * k; v[2] = 0; J.neck.rotation.y += v[0]; J.head.rotation.y += v[0]; J.head.rotation.x += v[1]; this.p.root.updateMatrixWorld(true); }
  // a cabeça acompanha quem ela olha
  vira(k) { if (this.parede) { this.viraNoTeto(k); return; } const o = this.olho || this.h.cam.position, v = this.vo, J = this.p.j, on = this.encara && !this.p.cama?.corpo3, a = on ? clamp(volta(Math.atan2(o.x - this.x, o.z - this.z) - this.p.root.rotation.y), -1.3, 1.3) * 0.46 : 0, e = on ? clamp(Math.atan2(this.y + (this.dy || 0) + (OLHOS[this.anim] || 1.55) - o.y, Math.hypot(o.x - this.x, o.z - this.z)), -0.7, 0.7) * 0.75 : 0; v[0] += (a - v[0]) * k; v[1] += (e - v[1]) * k; J.neck.rotation.y += v[0]; J.head.rotation.y += v[0]; v[2] = this.p.aceno || 0; J.head.rotation.x += v[1] + v[2]; this.p.root.updateMatrixWorld(true); }
}

export const CINTA = [0.165, 0.1, 0.035], PUNHO = [0, 0, 0.45];
const OLHOS = { quatro: 0.8, colo: 0.95, sit: 0.95, ajoelhada: 1.0, encolhe: 0.8, crouch: 0.92, espreita: 0.62 }; // altura dos olhos quando não está de pé (já descontado o tronco inclinado)
// cômodos com uma porta só: é neles que ela se tranca para subir no duto
const FUGAS = { lavanderia: 'lavanderia', banheiro: 'banheiro', despensa: 'despensa', quarto: 'quarto', escritorio: 'escritorio', infancia: 'infancia', banheiro2: 'banheiro2', biblioteca: 'biblioteca', garagem: 'garagem', oficina: 'oficina', hospedes: 'hospedes', caldeira: 'caldeira', adega: 'adega', cozinha: 'cozinha' };
export class Cacadora extends Ator {
  constructor(p, h) { super(p, h); this.modo = 'fora'; this.t = 0; this.aviso = 0; this.vol = 0.75; this.visto = 0; this.durou = 0; this.sala = 'sotao'; this.giro = 9; }
  // fora: segue o roteiro. cena: paranoia.js manda nela. dutos: rastejando por dentro das paredes. ronda, procura, caca, foge, sobe (entrando no duto).
  desliga() { this.vez = (this.vez || 0) + 1; this.furia = this.rua = 0; this.bicho = this.de4 = false; this.parede = 0; this.modo = 'fora'; this.contou = this.livre = false; this.some(); this.h.fimCaca(); }
  comeca(t = 6) { this.furia = this.rua = 0; this.bicho = this.de4 = false; this.contou = this.livre = false; this.some(); this.modo = 'dutos'; this.t = t; this.rasto = null; }
  solta(x, y, z, seg = 24, espera) { this.h.novaCaca(); this.por(x, y, z); this.cacar(seg, espera); }
  fala(ids, chance = 1) { if (Math.random() < chance && this.h.t > (this.ft || 0)) { this.ft = this.h.t + 9; this.h.fala(um(ids), this, 1); } }
  cacar(seg, espera = 1.9) { this.modo = 'caca'; this.larga = espera; this.brincou = !!this.furia || this.contou; /* furiosa, ou depois de contar até dez, ela não deixa passar */ if (this.h.nivel > 1) this.bicho = this.de4 = false; /* perto do fim ela corre de pé, mais rápida que de quatro */ this.berroAte = 0; this.bt = R(0.8, 2.2); this.para(); this.pressa = true; this.limite = seg ?? R(14, 20) + this.h.nivel * 2.5; this.durou = 0; this.visto = 0; this.rt = 0; this.aviso = 1; if (!this.de4) this.p.segura('faca'); this.face = this.furia ? 'grito' : 'riso'; this.h.inicioCaca(this); }
  // te alcançou cedo demais: matar agora não teria graça. Ela ri e deixa você passar, uma vez por perseguição
  brinca() { const h = this.h; this.brincou = true; this.larga = this.durou + 2.3; this.para(); this.p.segura('faca'); this.face = 'riso'; h.fx.shake(0.7); h.fx.hit(0.4); h.audio.play('sting4', { vol: 0.6 }); h.sfx('riscafaca', this.x, this.y + 1.1, this.z, 0.8); this.ft = 0; this.fala(['k9']); }
  escolhe(l) { return l.map((q) => [q, Math.random()]).sort((a, b) => a[1] - b[1]).map((q) => q[0]); }

  pensa(dt) {
    const h = this.h, m = h.me; this.t -= dt; this.durou += dt; if (this.modo === 'fora' || this.modo === 'cena') return;
    if (this.modo === 'dutos') { // vai pelo duto até a grade de um cômodo perto do jogador
      if (h.querMenina()) return; // a menina vem primeiro: ela fica quieta no duto
      if (!this.rasto) { const aqui = H.roomAt(m.x, m.z, m.y)?.id, de = H.DUTOS.find((d) => d.room === this.sala) || H.DUTOS[0], ops = this.escolhe(H.DUTOS).filter((d) => d.room !== aqui && d.room !== this.sala && d.room !== 'casinha' && !h.salaFechada(d.room)).map((d) => [Math.abs(Math.hypot(d.x - m.x, (d.y - m.y - 2.4) * 2.2, d.z - m.z) - (h.sagaz ? 7 : 10)), d]).sort((a, b) => a[0] - b[0]); const para = ops[Math.floor(Math.random() * Math.min(3, ops.length))]?.[1]; if (!para) { this.t = 5; return; } const L = Math.hypot(de.x - para.x, de.y - para.y, de.z - para.z); this.rasto = { de, para, d: clamp(L / 2, 5, 13), t: 0, s: 0 }; this.espera = Math.max(0, this.t); }
      const q = this.rasto; if (this.espera > 0) { this.espera -= dt; return; } if (!q.t && !h.calmo(h.folga)) return; /* ele acabou de levar um susto: ela espera o coração dele baixar */ q.t += dt; q.s -= dt; const k = Math.min(1, q.t / q.d), pos = { x: q.de.x + (q.para.x - q.de.x) * k, y: q.de.y + (q.para.y - q.de.y) * k, z: q.de.z + (q.para.z - q.de.z) * k }; if (q.s <= 0) { q.s = 2.3; h.audio.play('duto' + (1 + (q.n = ((q.n ?? Math.floor(Math.random() * 6)) + 1) % 6)), { vol: 0.95, pos, ref: 2.6, rate: R(0.94, 1.06) }); const g = H.DUTOS.find((d) => Math.hypot(d.x - pos.x, d.y - pos.y, d.z - pos.z) < 3); if (g) h.world.grade(g.room, false, 1); }
      if (k >= 1) { const d = q.para; if (h.veVoce(d.x + d.nx, d.y - 1, d.z + d.nz) || H.roomAt(m.x, m.z, m.y)?.id === d.room) { this.rasto = null; this.sala = d.room; this.t = 3; return; } h.world.grade(d.room, true, 1); h.sfx('grade', d.x, d.y, d.z, 0.9); this.sala = d.room; this.rasto = null; const y = d.l * 3; let [x, z] = H.collide(d.x + d.nx * 0.7, d.z + d.nz * 0.7, y, 0.3, h.world.isOpen); if (!H.isFree(x, z, y)) for (let r = 0.6; r < 2.6; r += 0.2) { const px = d.x + d.nx * r, pz = d.z + d.nz * r; if (H.isFree(px, pz, y)) { x = px; z = pz; break; } } this.por(x, y, z, Math.atan2(d.nx, d.nz)); this.p.segura('faca'); this.modo = 'ronda'; this.gatinha = h.E.cap > 4 && Math.random() < 0.4; if (this.gatinha) this.p.segura(null); this.pressa = false; this.aviso = 0; this.t = R(26, 40); this.ponto = null; h.chegou(this); }
      return;
    }
    const D = this.dist, ve = h.ve(this), morto = h.escondido;
    if (this.modo === 'caca') {
      // a velocidade vem de quantos objetos certos ele já tem (VEL, em cacadas.js)
      this.visto = ve ? 0 : this.visto + dt; if (ve) this.ultimo = { x: m.x, y: m.y, z: m.z }; const cansou = this.durou > this.limite; const V = h.velCaca(this); this.vel = V * (this.durou < this.larga + 0.6 ? 0.65 : cansou ? 0.6 : 1); /* de quatro ela só se levanta para o bote */ if (this.bicho) { const q = this.de4 ? D > 2.9 : D > 5.5 && ve; if (q !== this.de4) { this.de4 = q; this.p.segura(q ? null : 'faca'); if (!q) h.sfx('puxafaca', this.x, this.y + 1, this.z, 0.8); } } this.anda = this.bicho && this.de4 ? 'quatro' : 'correFaca'; this.fim = this.de4 && this.bicho ? 'quatro' : 'andaFaca'; if (D < 0.98 && !morto && this.durou >= this.larga && Math.abs(this.y - m.y) < 1.2) { if (this.durou < 3.2 && !this.brincou) this.brinca(); else h.morre(this); return; }
      if (morto) { if (this.viuEsconder) { const e = m.hide; /* viu onde ele entrou: nem para. Abre e arranca */ if (Math.hypot(this.x - e.ex, this.z - e.ez) < 1.25 && Math.abs(this.y - e.l * 3) < 0.6 && H.los({ x: this.x, y: this.y, z: this.z }, { x: e.ex, y: e.l * 3, z: e.ez }, h.world.isOpen)) { if (m.entra) { this.para(); this.anim = this.fim; this.virar(e.cx ?? e.x, e.cz ?? e.z); return; } h.achada = (h.achada || 0) + 1; h.morre(this, 'escondido'); return; } this.ultimo = { x: e.ex, y: e.l * 3, z: e.ez }; } else if (this.visto > 1.2) { this.procura(); return; } }
      if (this.durou < this.larga) { this.rota = null; this.anim = this.fim; this.virar(m.x, m.z); return; } // para, ri e puxa a faca: é a chance de correr
      h.berra(this, dt); if ((this.rt -= dt) <= 0) { this.rt = 0.28; const a = this.visto < 1.8 && !morto ? m : this.ultimo || m; this.traca(a.x, a.y, a.z); if (this.rota) this.anim = this.anda; }
      if (cansou && D > 1.7 && !(morto && this.viuEsconder)) { this.foge(); return; } if (this.visto > 5) { this.procura(); return; } if (this.durou > 5) this.fala(['k3', 'k9', 'k8'], dt * 0.16); return;
    }
    if (this.modo === 'vasculha') { this.vasculhaPasso(dt, D, ve, morto); return; }
    if (this.modo === 'sobe') { this.sobe(dt); return; }
    if (this.modo === 'foge' && this.rua) { // no quintal não há porta para fechar: ela corre até sumir atrás da casa, de uma árvore ou no escuro
      this.sumida = h.aVista(this) && D < 17 ? 0 : (this.sumida || 0) + dt; if (this.sumida < 0.5) { if (this.chegou || this.t < 0) this.fogeRua(); return; } h.fimCaca(); if (h.ilhado) this.desliga(); else this.comeca(h.sagaz ? R(14, 26) : R(24, 40)); h.sumiu(); return;
    }
    if (this.modo === 'foge') { // entra num cômodo e fecha a porta na sua cara
      if (this.chegou || this.t < 0) { const id = FUGAS[this.sala], d = H.DOOR_BY_ID[id]; if (d) h.fecha(id, 'slam'); h.ri(this, 0.9); h.fimCaca(); const g = (this.gr = H.DUTOS.find((q) => q.room === this.sala)); this.modo = 'sobe'; this.fase = 0; this.t = 6; this.para(); if (g) { const [x, z] = H.collide(g.x + g.nx * 0.5, g.z + g.nz * 0.5, g.l * 3, 0.28, h.world.isOpen); this.vel = 3.3; this.anda = 'correFaca'; this.fim = 'idle'; this.chegou = !this.traca(x, g.l * 3, z) || !this.rota; if (this.rota) this.anim = this.anda; } } return;
    }
    // ainda não viu: percebe aos poucos, ou ouve
    const perto = clamp(1.5 - D / 12, 0.25, 1.5); this.aviso = clamp(this.aviso + (ve ? dt * perto * (m.crouch ? 0.7 : 1.5) * (m.light ? 1.25 : 0.8) : -dt * 0.25), 0, 1); if (this.aviso >= 1 || (ve && D < 2)) { if (!this.contou) { h.visita('conta', this, { aqui: 1 }); return; } /* toda caçada começa com ela contando até dez */ if (this.gatinha) this.bicho = this.de4 = true; this.fala(['k1']); this.cacar(); return; }
    if (h.ruido > 0 && this.t > 0) { const r = h.ondeRuido; if (Math.hypot(r.x - this.x, (r.y - this.y) * 2, r.z - this.z) < h.ruido) { this.ponto = { ...r }; h.ruido = 0; this.vel = 2.1; this.traca(r.x, r.y, r.z); this.modo = 'procura'; this.tp = 0; this.t = Math.max(this.t, 14); } }
    if (this.naRua && this.modo === 'ronda') { this.foge(1); return; }
    { const a = this.gatinha ? 'quatro' : 'andaFaca'; if (this.anda !== a) this.p.segura(this.gatinha ? null : 'faca'); this.anda = this.fim = a; if (this.rota) this.anim = a; }
    if ((this.modo === 'procura' || this.modo === 'ronda') && morto && h.deveConferir(this)) { h.visita('confere', this, { achar: h.vaiAchar(m.hide) }); return; }
    if (this.modo === 'procura') { this.face = 'sorriso'; if (!this.rota) { this.tp = (this.tp || 0) + dt; this.anim = this.gatinha ? 'quatro' : 'idle'; if (this.tp < 0.1 + dt) this.fala(morto && D < 3.5 ? ['k5', 'k6', 'k7'] : ['k4', 'k7'], 0.9); this.alvoYaw = (this.alvoYaw ?? this.yaw) + Math.sin(this.tp * 1.7) * dt * 2.2; if (this.tp > 2.3) { this.voltas = (this.voltas || 0) + 1; this.tp = 0; if (this.voltas > 2) { this.voltas = 0; this.modo = 'ronda'; if (morto) this.fala(['k10', 'k9'], 0.7); return; } const r = H.roomAt(this.x, this.z, this.y); this.vaiPerto(r); } } return; }
    this.face = this.gatinha ? 'riso' : 'sorriso'; this.vel = this.gatinha ? 0.88 : 1.42; if (this.gatinha && !this.rota) { this.anim = 'quatro'; this.alvoYaw = (this.alvoYaw ?? this.yaw) + Math.sin((this.tp || 0) * 2.4) * dt * 1.9; } /* fareja para um lado e para o outro */ if (this.t < 0 && D > 4 && !ve) { this.foge(1); return; }
    if (!this.rota) { this.tp = (this.tp || 0) + dt; if (this.tp > (this.prox || 1.2)) { this.tp = 0; this.prox = R(0.8, 2.6); const l = this.escolhe([...H.WANDER, ...H.WANDER2]).filter(([x, y, z]) => !h.salaFechada(H.roomAt(x, z, y)?.id) && Math.hypot(x - m.x, (y - m.y) * 1.8, z - m.z) < (h.sagaz ? 9 : 13)); for (const [x, y, z] of l.slice(0, 4)) if (this.traca(x, y, z) && this.rota) break; this.fala(['t3', 'k9', 'k4'], 0.12); if (Math.random() < 0.3) h.sfx('riscafaca', this.x, this.y + 1.1, this.z, 0.5); } }
  }
  // atravessa o cômodo, abre a grade e entra no duto. Quem abrir a porta a tempo vê
  sobe(dt) {
    const h = this.h, g = this.gr, p = this.p; if (!g) { this.modo = 'ronda'; this.t = R(20, 30); return; }
    if (!this.fase) { if (!this.chegou && this.t > 0) return; this.fase = 1; this.k = 0; this.para(); this.livre = true; p.segura(null); this.yaw = Math.atan2(-g.nx, -g.nz); this.x0 = this.x; this.z0 = this.z; h.world.grade(g.room, true, 1); h.sfx('grade', g.x, g.y, g.z, 1); h.sfx('duto1', g.x, g.y, g.z, 0.8, { delay: 0.7 }); }
    // agacha, salta, agarra a borda, puxa o corpo com os braços e escorrega para dentro, os pés por último
    const f0 = g.room === 'sotao' ? 0.004 : H.WALL_T / 2 + 0.004, b = g.y - 0.21, y = g.l * 3, q = p.hq * 0.93, S = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, e = (a, z) => S((t - a) / (z - a)), t = (this.k += dt), d = (p.salto ||= { T: 0, pe: q, L: [0, 0], kn: [0, 0], mao: [0, 0], solta: 1, baixa: 0 }); this.face = 'sorriso'; this.anim = 'escala';
    const D0 = Math.max(0.3, (this.x0 - g.x) * g.nx + (this.z0 - g.z) * g.nz - f0), fora = D0 + (0.36 - D0) * e(0, 0.3), lado = [(this.x0 - g.x) * Math.abs(g.nz) * (1 - e(0, 0.3)), (this.z0 - g.z) * Math.abs(g.nx) * (1 - e(0, 0.3))]; let D = fora, Y;
    if (t < 0.24) { Y = y + q * (1 - 0.3 * e(0, 0.24)); d.pe = Y - y; d.T = 0.5 * e(0, 0.24); d.solta = 1; } else if (t < 0.52) { const k = (t - 0.24) / 0.28; Y = y + q * 0.7 + (b - 0.96 - y - q * 0.7) * (1 - (1 - k) ** 2); d.pe = k < 0.25 ? Y - y : null; d.T = 0.5 - 0.45 * S(k); d.solta = 1 - S(k * 1.5); }
    else if (t < 1.1) { const k = e(0.6, 1.1); Y = b - 0.96 + 0.42 * k - 0.05 * Math.sin(clamp((t - 0.52) / 0.16, 0, 1) * Math.PI); d.T = 0.05 + 0.45 * k; d.pe = null; d.solta = 0; D = 0.36 - 0.06 * k; } else { const k = e(1.1, 1.75), m = e(1.45, 2.25); d.T = 0.5 + 1.02 * k; D = 0.3 - 0.22 * k - 1.25 * m; Y = b + 0.13 - Math.max(0, D) / Math.tan(d.T) - 0.12 * (1 - e(1.1, 1.3)); d.solta = 0; }
    { const den = Math.max(0, 0.06 - D), arr = den > 0 ? Math.atan(den / 0.12) : 0, ch = t > 0.5 ? Math.sin(t * 11) * 0.3 * (1 - e(1.3, 1.8)) : 0, base = t < 0.52 ? 0.1 : 0.05 + 0.45 * e(1.0, 1.5); for (const i of [0, 1]) { const c = i ? ch : -ch; d.L[i] = Math.max(arr, base + c * 0.7); d.kn[i] = Math.max(0.05, (0.45 + c) * (1 - e(1.5, 1.95))); } }
    d.mao[0] = b - Y + (t < 0.6 ? -0.02 : 0.05 * e(0.9, 1.2)); d.mao[1] = D - 0.05 + 0.03 * e(0.9, 1.2) + 0.5 * e(1.5, 2); d.baixa = 0.55 * e(0.8, 1.3); this.x = g.x + g.nx * (f0 + D) + lado[0]; this.z = g.z + g.nz * (f0 + D) + lado[1]; this.y = Y;
    p.root.rotation.set(0, this.yaw, 0); if (t < 2.25) return; p.salto = null; h.world.grade(g.room, false, 1); h.sfx('grade', g.x, g.y, g.z, 0.8); h.sfx('duto2', g.x - g.nx, g.y, g.z - g.nz, 0.9, { delay: 0.5 }); this.livre = false; this.furia = 0; this.contou = false; this.modo = 'dutos'; this.some(); this.rasto = null; this.t = R(h.sagaz ? 15 : 25, h.sagaz ? 27 : 42) * [1.15, 1, 0.85, 0.7][h.certos]; h.sumiu(this.sala);
  }
  vaiPerto(r) { if (!r) return; if (r.fora) { for (const p of this.escolhe(RUA).filter((q) => Math.hypot(q[0] - this.x, q[2] - this.z) < 9).slice(0, 3)) if (this.traca(...p) && this.rota) { this.vel = 1.9; return; } return; } for (let i = 0; i < 12; i++) { const x = R(r.x0 + 0.5, r.x1 - 0.5), z = R(r.z0 + 0.5, r.z1 - 0.5); if (r.fora || !H.isFree(x, z, this.y)) continue; if (this.traca(x, this.y, z)) { this.vel = 1.5; return; } } }
  procura() { this.gatinha = this.h.E.cap > 4 && !this.naRua && Math.random() < 0.45; this.bicho = this.de4 = false; this.p.segura(this.gatinha ? null : 'faca'); this.modo = 'procura'; this.pressa = false; this.voltas = 0; this.tp = 0; this.vel = 2.3; this.t = R(14, 20); this.aviso = 0.35; const u = this.ultimo || this.h.me; this.traca(u.x, u.y, u.z); this.h.fimCaca(); }
  // do lado de fora: corre para trás de alguma coisa e some. Nunca entra na casa pela porta que ela mesma trancou
  get naRua() { return this.y < 1 && this.y > -1 && (!H.dentro(this.x, this.y + 1, this.z) || H.roomAt(this.x, this.z, this.y)?.id === 'galpao'); }
  fogeRua(calma) {
    const h = this.h, m = h.me, l = RUA.filter(([x, , z]) => Math.hypot(x - m.x, z - m.z) > 7).map((p) => [Math.hypot(p[0] - this.x, p[2] - this.z) + (h.veVoce(p[0], 1.3, p[2], 3.15, 60) ? 14 : 0) + R(0, 2), p]).sort((a, b) => a[0] - b[0]); this.sala = null; this.rua = 1; this.modo = 'foge'; this.bicho = this.de4 = this.gatinha = false; this.fim = 'idle'; this.vel = calma ? 3 : 4.6; this.anda = 'run'; this.p.segura(null); this.pressa = true; this.t = 9; this.sumida = 0;
    for (const [, p] of l.slice(0, 6)) if (this.traca(...p) && this.rota) break; this.chegou = !this.rota; if (!this.rota) { this.procura(); return; } /* sem saída: volta a procurar */ this.anim = this.anda; h.ri(this, 0.9);
  }
  foge(calma) {
    if (this.naRua) { this.fogeRua(calma); return; }
    const h = this.h, m = h.me, aqui = H.roomAt(m.x, m.z, m.y)?.id, meu = H.roomAt(this.x, this.z, this.y)?.id, l = Object.keys(FUGAS).filter((r) => r !== aqui && !h.salaFechada(r)).map((r) => { const q = H.ROOMS.find((k) => k.id === r), c = { x: (q.x0 + q.x1) / 2, y: q.l * 3, z: (q.z0 + q.z1) / 2 }; return [Math.hypot(c.x - this.x, (c.y - this.y) * 2.4, c.z - this.z) + (r === meu ? -3 : 0) - Math.min(5, Math.hypot(c.x - m.x, c.z - m.z)) * 0.7, r, c]; }).sort((a, b) => a[0] - b[0]);
    for (const [, r, c] of l.slice(0, 5)) { const d = H.DOOR_BY_ID[FUGAS[r]]; if (!d) continue; const s = Math.sign(d.axis === 'x' ? c.z - d.z : c.x - d.x) || 1, px = d.axis === 'x' ? d.x : d.x + s * 0.95, pz = d.axis === 'x' ? d.z + s * 0.95 : d.z; if (!this.traca(px, d.y, pz)) continue; this.sala = r; this.modo = 'foge'; this.bicho = this.de4 = false; this.chegou = !this.rota; this.fim = 'idle'; this.vel = calma ? 1.8 : 4.3; this.anda = calma ? 'andaFaca' : 'correFaca'; this.anim = this.anda; this.pressa = !calma; this.t = 14; if (!calma) this.fala(['k9', 'k3'], 0.5); return; }
    if (h.escondido) { this.modo = 'ronda'; this.t = R(8, 14); this.para(); this.ponto = null; this.tp = 9; return; } /* sem saída à vista: segue andando, nunca plantada na frente dele */ this.procura();
  }
}
Object.assign(Cacadora.prototype, CORRIDA);

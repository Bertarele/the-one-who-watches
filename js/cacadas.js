// As caçadas: ela conta até dez de dentro da parede e sai correndo atrás de Ethan, de pé, de quatro, ou pelo teto.
// Quanto mais objetos certos estão com ele ou no tabuleiro, mais seguidas e mais rápidas. A busca furiosa depois do espelho usa a mesma corrida.
import * as THREE from 'three';
import * as H from '../shared/house.js';
import { legendaDe } from './i18n.js';
import { QUADRO } from './roteiro.js';
import { RUA } from './paranoia.js';

const PI = Math.PI, V3 = THREE.Vector3, R = (a, b) => a + Math.random() * (b - a), um = (l) => l[Math.floor(Math.random() * l.length)], S = (k) => ((k = Math.max(0, Math.min(1, k))), k * k * (3 - 2 * k)), hip = Math.hypot;
// por quantidade de objetos certos (0 a 3): segundos livres até a próxima, e o máximo que falta logo depois de pegar mais um
const ESPERA = [[95, 140], [80, 115], [52, 78], [34, 52]], LOGO = [[95, 140], [50, 80], [24, 42], [12, 24]], ANTES = [135, 195]; /* ANTES: no capítulo 5 */
// quatro velocidades, em metros por segundo: nenhum objeto certo, um, dois, os três. Ethan corre a 4,5: só com os três ela é um pouco mais rápida do que ele
export const VEL = [3.0, 3.6, 4.15, 4.7], BUSCA = [24, 26, 32, 38]; /* BUSCA: quantos segundos ela corre a casa procurando */
// o que ela grita cega, e depois, correndo atrás dele
export const XINGA = { cega: ['x3', 'x2', 'x1', 'x5', 'x4'], busca: ['x1', 'x2', 'x6', 'x7', 'x8', 'x4'], corre: ['x4', 'x1', 'x8'], /* na frente do esconderijo: farejando baixo, ou antes de abrir */ fareja: ['x5', 'x8', 'x1'], abre: ['x6', 'x1', 'x4'] };
const JANELAS = H.WALLS.flatMap((w) => w.o.filter((o) => o.k === 'janela').map((o) => (w.z1 === w.z2 ? { l: w.l, x: o.c, z: w.z1, w: o.w || 1.4 } : { l: w.l, x: w.x1, z: o.c, w: o.w || 1.4 })));
const M = new THREE.Matrix4(), TETO = H.WALL_H, RAIO = 0.75;

export const CACADAS = {
  get nivel() { const { E } = this; return Math.min(3, (E?.certos || []).filter((o) => E.itens.includes(o) || this.mesa?.includes(o)).length); },
  get certos() { return this.E.cap < 6 ? 0 : this.nivel; },
  // depois de se ver no espelho ela corre um pouco mais. De quatro, só o bastante para dar para ver o movimento
  velCaca(C) { const v = VEL[this.nivel] + (C.furia ? 0.5 : 0); return Math.min(v, C.bicho && C.de4 ? 3.4 : 4.8); },
  // toda caçada começa igual: um berro, o aviso de que vai contar, e a contagem. É aqui que se sorteia se desta vez ela acerta onde ele está
  async avisaCaca(C, voz, ate, sai = {}) {
    this.novaCaca(); C.contou = true; const b = um(['caca_grito1', 'caca_grito2', 'caca_grito3']); this.sfx(b, voz.x, voz.y, voz.z, 1.35, { ref: 4.5, livre: 1 }); if (C.on) this.grita(C, b); this.audio.play('sting2', { vol: 0.7 }); this.fx.shake(0.45); this.fx.hit(0.15); sai.berro?.(); await ate(Math.min(2.2, Math.max(1.1, this.audio.fim(b) || 1.4)));
    sai.fala?.(); await Promise.race([this.fala('c3b', voz), ate(5)]); await ate(0.15);
  },
  // conta só o tempo em que ele está solto pela casa. Pegar um objeto certo encurta a espera
  async cacadas() {
    if (this.cacando) return; this.cacando = true; const { E, cac: C, cel } = this;
    for (;;) {
      let n = this.certos, falta = R(...(E.cap < 6 ? ANTES : ESPERA[n])), u = this.t; const pode = () => this.barulho && !E.f.saiu === (E.cap < 6) && this.livrePara() && !this.falando && !cel.aberto && !this.naLinha && !this.naPorta && !this.palmando && !this.exame?.a && !this.cata?.q && !this.emCaca && !this.jogando() && !this.querMenina();
      await this.ate(() => { const dt = this.t - u; u = this.t; if (this.certos > n) { n = this.certos; falta = Math.min(falta, R(...LOGO[n])); } n = this.certos; if (pode() || this.escondido) falta -= dt; return falta <= 0 && pode() && this.calmo(n > 1 ? 20 : 32) && !this.empurrando && (C.modo === 'dutos' || (C.modo === 'ronda' && C.dist > 7 && !this.aVista(C))); });
      this.visita('cacada', C, { n }); await this.ate(() => C.modo !== 'cena' && C.modo !== 'vasculha' && C.modo !== 'caca' && C.modo !== 'procura', 150);
    }
  },
  // de onde a voz vem: uma grade perto, fora do cômodo dele
  grade(perto, longe, dentro) { const { me } = this, aqui = this.sala; return H.DUTOS.filter((d) => d.room !== 'casinha' && !this.salaFechada(d.room) && (dentro ? d.room === aqui : d.room !== aqui) && Math.abs(d.l * 3 - me.y) < 1).map((d) => [hip(d.x - me.x, d.z - me.z), d]).filter(([q]) => q > perto && q < longe).sort((a, b) => a[0] - b[0]).map((q) => q[1]); },
  async v_cacada(C, { n = 0, como } = {}) {
    const { E, me, audio, fx, world } = this, ate = this.turno(C); C.some(); C.encara = false; let D = this.grade(3, 16)[0] || H.DUTOS.find((d) => d.room === 'corredor'); this.valendo = C.vez; E.f.cacs = (E.f.cacs || 0) + 1;
    // a contagem vem de dentro da parede. Uma pancada na grade a cada três números
    const voz = this.vozDe({ x: D.x, y: D.y - 1.5, z: D.z }); await this.avisaCaca(C, voz, ate); this.api.warn('Ela está contando até dez. Corra ou se esconda.', 4); audio.loop('sobe', 'sobe', 0.32, { fade: 4 });
    try { await this.contaDez(voz, ate, (i) => { if (i % 3 === 0) { world.grade(D.room, false, 1); this.sfx('batida2', D.x, D.y, D.z, 0.5, { ref: 3, livre: 1, rate: 0.8 }); } }); } finally { audio.end('sobe', 0.3); }
    // dez. Às vezes a chave geral cai junto
    const modos = ['quatro', 'teto', 'pe'], m = como || (E.f.cacs <= 3 ? modos[E.f.cacs - 1] : um(['quatro', 'quatro', 'teto', 'teto', 'pe'])); this.ruido = 0; if (n > 1 && E.luz && Math.random() < 0.4) { this.energia(false); this.sfx('apaga', QUADRO.x, QUADRO.y, QUADRO.z, 1.5, { ref: 7, livre: 1, muf: me.y < -2 ? 0 : 1500 }); }
    fx.shake(0.35); this.sfx(um(['caca_grito1', 'caca_grito3']), voz.x, voz.y, voz.z, 1, { ref: 4, livre: 1 }); audio.play('sting2', { vol: 0.7 });
    const alvo = { x: me.x, y: me.y, z: me.z };
    if (m === 'teto') { const T = this.grade(2.6, 30, true).concat(this.grade(2, 14)).map((d) => [d, this.trilhaTeto(d)]).find((q) => q[1]); if (T) { await this.peloTeto(C, ate, ...T, n); C.vasculha({ n, quatro: 1, alvo }); return; } }
    // sai correndo da grade mais perto em que ele não está olhando
    D = this.grade(3, 20).find((d) => !this.veVoce(d.x + d.nx, d.y - 1, d.z + d.nz, 1, 20)) || D; this.pelaGrade(C, D); C.vasculha({ n, quatro: m !== 'pe', alvo });
  },
  // no chão, logo abaixo de uma grade, sem ninguém vendo
  pelaGrade(C, d) { const y = d.l * 3; this.world.grade(d.room, true, 1); this.sfx('grade', d.x, d.y, d.z, 1.1); let x = d.x + d.nx * 0.7, z = d.z + d.nz * 0.7; for (let r = 0.6; r < 2.6; r += 0.2) { const px = d.x + d.nx * r, pz = d.z + d.nz * r; if (H.isFree(px, pz, y)) { x = px; z = pz; break; } } C.por(x, y, z, Math.atan2(d.nx, d.nz)); C.sala = d.room; },

  // ------------------------------------------------------------ pelo teto
  // da grade até uma parede livre por onde descer: sem porta, janela, quadro nem móvel. Devolve o pé da parede e para onde ela olha
  trilhaTeto(d) {
    const r = H.ROOMS.find((q) => q.id === d.room), y = d.l * 3, { me, world } = this; if (!r || d.l > 1 || d.l < 0 || r.x1 - r.x0 < 2.2 || r.z1 - r.z0 < 2.2) return null; const A = [d.x + d.nx * 0.9, d.z + d.nz * 0.9], op = [];
    const perto = (q, x, z, w) => Math.abs((q.y ?? y) - y) < 2 && hip(q.x - x, q.z - z) < w, limpo = (x, z) => !H.DOORS.some((q) => Math.abs(q.y - y) < 1 && hip(q.x - x, q.z - z) < q.w / 2 + 0.72) && !JANELAS.some((q) => q.l === d.l && hip(q.x - x, q.z - z) < q.w / 2 + 0.45) && !world.portraits.some((q) => perto(q.g.position, x, z, 0.62));
    for (const [nx, nz, L, f] of [[1, 0, r.z1 - r.z0, (t) => [r.x0, r.z0 + t]], [-1, 0, r.z1 - r.z0, (t) => [r.x1, r.z0 + t]], [0, 1, r.x1 - r.x0, (t) => [r.x0 + t, r.z0]], [0, -1, r.x1 - r.x0, (t) => [r.x0 + t, r.z1]]]) for (let t = 0.6; t < L - 0.5; t += 0.3) {
      let [x, z] = f(t); x += nx * (H.WALL_T / 2 + 0.01); z += nz * (H.WALL_T / 2 + 0.01); if (!limpo(x, z) || ![0.36, 0.6, 0.9, 1.2].every((k) => H.isFree(x + nx * k, z + nz * k, y))) continue;
      const bx = x + nx * RAIO, bz = z + nz * RAIO, L0 = hip(bx - A[0], bz - A[1]), vai = L0 < 0.3 ? 1 : ((bx - A[0]) * -nx + (bz - A[1]) * -nz) / L0; if (L0 < 0.8 || L0 > 6 || vai < 0.25) continue; if (world.lamps.some((l) => l.room === d.room && l.y - y > 1.7 && dist(l.x, l.z, A[0], A[1], bx, bz) < 0.42)) continue; if (hip(x + nx * 0.8 - me.x, z + nz * 0.8 - me.z) < 1.8) continue; op.push([Math.abs(L0 - 3) + R(0, 1.2), { A, B: [bx, bz], x, z, nx, nz, y }]);
    }
    return op.sort((a, b) => a[0] - b[0])[0]?.[1] || null;
  },
  // sai da grade de barriga para cima, corre pelo teto, para e vira a cabeça para ele, e desce a parede de cabeça para baixo
  async peloTeto(C, ate, d, T, n = 1) {
    const { world, me, audio, fx } = this, c = T.y + TETO - 0.012, r = C.p.root, pos = new V3(), up = new V3(0, -1, 0), fr = new V3(d.nx, 0, d.nz), lado = new V3(), q = new THREE.Quaternion(), vel = [2, 2, 2.5, 2.9][n], visto = () => this.escondido ? false : this.veVoce(C.x, C.y, C.z, 0.7, 12);
    const poe = () => { lado.crossVectors(up, fr).normalize(); M.makeBasis(lado, up, fr); q.setFromRotationMatrix(M); C.x = pos.x; C.y = pos.y; C.z = pos.z; C.dy = 0; r.quaternion.copy(q); C.yaw = Math.atan2(fr.x, fr.z); }, gira = (alvo, s) => { const a = Math.atan2(fr.x, fr.z); let k = Math.atan2(alvo.x, alvo.z) - a; k = Math.atan2(Math.sin(k), Math.cos(k)); return ate((() => { const t0 = this.t; return () => { const u = S((this.t - t0) / s), b = a + k * u; fr.set(Math.sin(b), 0, Math.cos(b)); poe(); return this.t - t0 >= s; }; })()); };
    C.p.segura(null); C.sala = d.room; C.por(d.x - d.nx * 0.95, c, d.z - d.nz * 0.95).faz('quatro', 'sorriso'); C.livre = true; C.parede = 0.01; C.olhaEu = 0; C.corta = true; pos.set(d.x - d.nx * 0.95, c + 0.16, d.z - d.nz * 0.95); poe(); world.grade(d.room, true, 1); this.sfx('grade', d.x, d.y, d.z, 1.2, { ref: 3 }); this.ilumina(C, 0.3, [0.62, 0.76, 1]);
    const anda = async (x, z, v, alto = 0) => { const x0 = pos.x, z0 = pos.z, y0 = pos.y, L = hip(x - x0, z - z0), t0 = this.t; C.parede = v; await ate(() => { const k = Math.min(1, ((this.t - t0) * v) / L); pos.set(x0 + (x - x0) * k, y0 + (c + alto - y0) * S(k), z0 + (z - z0) * k); poe(); return k >= 1; }); C.parede = 0.01; };
    try {
      await ate(0.35); await anda(d.x + d.nx * 0.25, d.z + d.nz * 0.25, 1.1, 0.07); C.olhaEu = 1; await ate(0.42); this.sfx('risobaixo', C.x, c - 0.5, C.z, 0.9, { ref: 2.4, livre: 1 }); await ate(0.25); C.olhaEu = 0; await anda(...T.A, 1.7);
      // corre pelo teto. No meio do caminho para e olha para ele de ponta-cabeça
      const B = T.B, dx = B[0] - T.A[0], dz = B[1] - T.A[1], L = hip(dx, dz) || 1; await gira({ x: dx, z: dz }, 0.28); C.face = 'grito'; if (L > 2.4) { await anda(T.A[0] + dx * 0.5, T.A[1] + dz * 0.5, vel); C.olhaEu = 1; if (visto()) { audio.play('jumpscare5', { vol: 0.9 }); fx.hit(0.2); this.anotaSusto?.(); } await ate(0.5); C.olhaEu = 0; } await anda(...B, vel); await gira({ x: -T.nx, z: -T.nz }, 0.22);
      // dobra no canto e desce a parede; dobra de novo e pisa no chão já virada para o cômodo
      const nn = new V3(T.nx, 0, T.nz), arco = async (cx, cy, cz, u0, u1, f0, f1, v) => { const t0 = this.t, s = (RAIO * PI) / 2 / v; C.parede = v; await ate(() => { const k = Math.min(1, (this.t - t0) / s), a = (k * PI) / 2; up.copy(u0).multiplyScalar(Math.cos(a)).addScaledVector(u1, Math.sin(a)); fr.copy(f0).multiplyScalar(Math.cos(a)).addScaledVector(f1, Math.sin(a)); pos.set(cx, cy, cz).addScaledVector(up, -RAIO); poe(); return k >= 1; }); }, Y = new V3(0, 1, 0), X = new V3(0, -1, 0), menos = nn.clone().negate();
      await arco(T.x + T.nx * RAIO, c - RAIO, T.z + T.nz * RAIO, X, nn, menos, X, vel * 0.85); { const y0 = pos.y, y1 = T.y + RAIO, t0 = this.t; C.parede = vel * 0.8; await ate(() => { const k = Math.min(1, ((this.t - t0) * vel * 0.8) / (y0 - y1)); pos.y = y0 + (y1 - y0) * k; poe(); return k >= 1; }); } await arco(T.x + T.nx * RAIO, T.y + RAIO, T.z + T.nz * RAIO, nn, Y, X, nn, vel * 0.85);
      this.sfx('batida2', C.x, T.y, C.z, 0.7, { ref: 2.6 });
    } finally { C.livre = false; C.parede = 0; C.olhaEu = 0; world.grade(d.room, false, 0.4); this.ilumina(); }
    C.por(T.x + T.nx * RAIO, T.y, T.z + T.nz * RAIO, Math.atan2(T.nx, T.nz)); C.faz('quatro', 'grito');
  },

  // ------------------------------------------------------------ depois do espelho
  // um palavrão por vez. Enquanto a fala não foi gravada fica a legenda, com um berro no lugar da voz
  // uma ofensa ao acaso, sem repetir nenhuma até passar por todas. null: nenhuma foi gravada
  ofensa(l) { const g = this.gravadas(l), ja = (this.xJa ||= []); if (!g.length) return null; let o = g.filter((q) => !ja.includes(q)); if (!o.length) { const u = ja.at(-1); this.xJa = ja.filter((q) => !g.includes(q)); o = g.length > 1 ? g.filter((q) => q !== u) : g; } const id = um(o); this.xJa.push(id); return id; },
  xinga(l, C, folga = 0.4) {
    if (this.falando || this.t < (this.xT || 0)) return false; const g = this.ofensa(l), id = g || um(l); if (g) { this.fala(id, this.vozDe(C), 1); this.xT = this.t + (this.audio.buf['f_' + id]?.duration || 2.5) + folga; } else { this.legenda('O', legendaDe(id), 2.8); this.sfx(um(['caca_grito1', 'caca_grito2', 'caca_grito3']), C.x, C.y + 1.4, C.z, 1.1, { ref: 4, livre: 1, rate: R(0.9, 1.02) }); this.xT = this.t + 3.1 + folga; } return true;
  },
  // cega: uma mão nos olhos, a outra cortando o ar. Ela anda para onde ouve barulho. Encostar nela acaba com a cegueira
  async cegaDeRaiva(C, lado, seg = 8) {
    const { me, fx } = this, ate = this.turno(C), fim = this.t + seg, toca = () => !this.escondido && C.dist < 0.72; this.valendo = C.vez; this.ruido = 0; C.encara = false; C.giro = 5; let golpe = this.t + 0.6, passo = 0, n = 0;
    while (this.t < fim) {
      this.xinga(XINGA.cega, C, 0.25); if (toca()) break;
      if (this.t > passo) { passo = this.t + R(1.2, 1.9); const o = this.ruido > 0 ? this.ondeRuido : null, a = o ? Math.atan2(o.x - C.x, o.z - C.z) + R(-0.3, 0.3) : C.yaw + R(-2.2, 2.2); this.ruido = 0; for (let L = o ? 1.9 : R(0.7, 1.4), i = 0; i < 6; i++) { const b = a + (i % 2 ? -1 : 1) * i * 0.5, x = C.x + Math.sin(b) * L, z = C.z + Math.cos(b) * L; if (H.isFree(x, z, C.y) && H.los({ x: C.x, y: C.y, z: C.z }, { x, y: C.y, z }, this.world.isOpen)) { C.ir(x, C.y, z, { vel: o ? 1.5 : 1.05, anim: 'andaFaca', fim: 'andaFaca' }).catch(() => {}); break; } } }
      if (this.t > golpe) { golpe = this.t + R(1.5, 2.4); const volta = C.rota; C.rota = null; const estoca = n++ % 2 === 0; if (estoca) C.grava('facada', { de: 0.5, vel: 1.2, raiz: 0, face: 'grito' }).catch(() => {}); else { C.faz('golpe', 'grito'); C.p.tp = 0; } this.sfx('pano', C.x, C.y + 1.3, C.z, 0.9, { rate: 1.5 }); this.sfx('riscafaca', C.x, C.y + 1.2, C.z, 0.6, { ref: 2.4 }); if (C.dist < 2.4) fx.shake(0.25); await ate(toca, estoca ? 0.68 : 0.42); C.faz('andaFaca', 'grito'); if (volta) passo = 0; }
      await ate(toca, 0.12);
    }
    // a vista volta: tira a mão do rosto, respira, e berra
    const achou = toca(); C.para(); if (C.toque) { C.toque.solta = 1; C.toque.vai = 3; } C.faz('idle', 'brava'); C.virar(me.x, me.z); if (!achou) await ate(0.5); C.furia = 1; this.sfx('scream', C.x, C.y + 1.5, C.z, 1.3, { ref: 5, livre: 1, rate: 0.94 }); fx.shake(0.5); void lado;
    this.novaCaca(); C.contou = true; if (achou) { C.cacar(R(12, 16), 1.5); return; } /* quem se escondeu enquanto ela não enxergava está mesmo escondido: ela não sabe onde */ const cego = this.escondido; C.vasculha({ n: Math.max(2, this.nivel), furia: 1, cego, quatro: Math.random() < 0.5, alvo: cego ? null : { x: me.x, y: me.y, z: me.z } });
  },
};
// distância de um ponto a um segmento
function dist(px, pz, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, k = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1))); return hip(px - ax - dx * k, pz - az - dz * k); }

// ------------------------------------------------------------ a corrida pela casa (modo 'vasculha' da Cacadora)
export const CORRIDA = {
  // alvo: onde ela acha que ele está. Cada parada é um canto de um cômodo perto dele
  vasculha({ n = 1, furia = 0, quatro = 0, cego = 0, alvo } = {}) { const h = this.h; this.vez = (this.vez || 0) + 1; this.modo = 'vasculha'; this.livre = false; this.furia = furia; this.pressa = true; this.visto = 0; this.durou = 0; this.aviso = 0; this.para(); this.vas = { t: 0, p: 0, pausa: 0.05, seg: furia ? R(24, 32) : BUSCA[n], n, furia, toca: cego ? h.me.hide : null, alvo, ja: [], i: 0, conf: Math.random() < 0.6 }; this.deQuatro(quatro); this.face = 'grito'; h.aprendeCorrer(); h.audio.loop('chase', 'caca_trilha', 0.5, { fade: 1.2 }); },
  deQuatro(on) { this.bicho = this.de4 = !!on; this.p.segura(on ? null : 'faca'); this.anda = on ? 'quatro' : 'correFaca'; this.fim = on ? 'quatro' : 'andaFaca'; },
  vasculhaPasso(dt, D, ve, morto) {
    const h = this.h, q = this.vas, m = h.me; q.t += dt; q.vel = this.de4 ? Math.min(3, h.velCaca(this)) : h.velCaca(this) * 0.84; const certa = morto && h.achaEsta && !m.entra; /* desta vez ela sabe onde ele está */ this.aviso = Math.max(0, Math.min(1, this.aviso + (ve ? dt * (m.crouch ? 1.6 : 2.8) : -dt * 0.3))); if (ve && (D < 3.5 || this.aviso >= 1)) { h.fala('k1', this, 1); this.cacar(q.furia ? R(12, 16) : undefined, D < 3.2 ? 0.8 : 0.35); return; }
    if (morto && (q.conf || certa) && h.deveConferir(this)) { this.deQuatro(0); this.bicho = false; h.visita('confere', this, { achar: h.vaiAchar(m.hide) }); h.fimCaca(); return; }
    if (q.furia) h.xinga(XINGA.busca, this, R(1.2, 2.6)); else { h.berra(this, dt); if (q.t > 4) this.fala(['k4', 'k7', 'k5', 't3', 'k8'], dt * 0.14); }
    if (h.ruido > 0) { const r = h.ondeRuido; if (hip(r.x - this.x, (r.y - this.y) * 2, r.z - this.z) < h.ruido * 1.2) { q.alvo = { ...r }; q.p = 9; this.rota = null; } h.ruido = 0; }
    if (this.rota) { this.anim = this.anda; this.vel = q.vel; return; } q.p += dt; this.anim = this.fim; if (q.p < 0.1 + dt && Math.random() < 0.5) h.sfx(this.de4 ? 'scrape' : 'riscafaca', this.x, this.y + 0.6, this.z, 0.5, { ref: 2.2 }); this.alvoYaw = this.yaw + Math.sin(q.t * 2.6) * 0.9 * dt * 4; if (q.p < q.pausa) return; q.p = 0; q.pausa = R(0.35, 1.1);
    q.conf = Math.random() < 0.65; if (q.t > q.seg && !ve && D > 2.4) { this.foge(); return; }
    // fora da vista dele, às vezes ela muda de jeito de correr
    if (q.i++ && !ve && D > 6 && Math.random() < 0.28) this.deQuatro(!this.de4); if (certa && !q.indo) { q.indo = 1; q.alvo = { x: m.hide.ex, y: m.hide.l * 3, z: m.hide.ez }; } const a = q.alvo; q.alvo = null; if (a && this.traca(a.x, a.y, a.z) && this.rota) { this.vel = q.vel; this.anim = this.anda; return; }
    const l = (h.fora || this.naRua ? (h.ilhado ? [...RUA, H.WANDER2.at(-1)] : [...RUA, ...H.WANDER, ...H.WANDER2]) : [...H.WANDER, ...H.WANDER2]).filter(([x, y, z]) => (RUA.some((p) => p[0] === x && p[2] === z) || !h.salaFechada(H.roomAt(x, z, y)?.id)) && !q.ja.includes(x + '|' + z)).map((p) => [hip(p[0] - m.x, (p[1] - m.y) * 1.9, p[2] - m.z) * (h.sagaz ? 0.9 : 0.7) + hip(p[0] - this.x, p[2] - this.z) * 0.25 + R(0, 6), p]).sort((x, y) => x[0] - y[0]); for (const [, p] of l.slice(0, 5)) if (this.traca(...p) && this.rota) { q.ja.push(p[0] + '|' + p[2]); if (q.ja.length > 7) q.ja.shift(); this.vel = q.vel; this.anim = this.anda; return; } q.ja.length = 0;
  },
};

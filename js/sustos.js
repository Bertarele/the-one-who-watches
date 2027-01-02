// Os sustos de cena: os momentos em que Ashley encosta em Ethan ou chega perto demais. Cada função é um método de Historia.
import * as THREE from 'three';
import * as H from '../shared/house.js';
import { BUSCA } from './roteiro.js';
import { vultoLencol, MODELOS } from './objetos.js';
import { makeCandle, makeFlame } from './world.js';
import { PEGA } from './characters.js';
import { caiSentado, CHAO, caiEmpurrado, TOMBO } from './cama.js';
const PI = Math.PI, R = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), S = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };

const VITORIA = {
  ela: [4.9, 6, 7.86, Math.PI], ele: [5.62, 6, 7.56, Math.PI / 2], olha: { x: 4.95, y: 6.2, z: 7.0 }, ergue: 7.5, titulo: 4.2,
  velas: [[3.5, 6.5, 1.1], [3.85, 6.1, 0.8], [3.2, 7.2, 0.9], [3.35, 7.9, 1.2], [6.9, 6.7, 1.1], [6.6, 6.2, 0.8], [7.1, 7.4, 0.9], [6.8, 8.1, 1.2], [4.35, 5.95, 0.7], [5.8, 5.9, 0.9], [4.0, 8.5, 1], [6.1, 8.6, 0.9], [2.9, 6.7, 0.7], [7.4, 6.2, 0.8], [3.9, 7.5, 0.8], [4.1, 9.1, 0.9], [5.9, 9.3, 0.8], [6.5, 8.7, 0.7], [3.4, 8.8, 0.8], [2.6, 8.0, 1.1], [7.6, 8.8, 1.1], [4.9, 6.25, 0.6], [4.6, 6.35, 0.75], [5.3, 6.3, 0.7]],
  luzes: [[3.7, 6.55, 6.6, 3.6, [1, 0.56, 0.24], 1.2], [6.5, 6.55, 6.5, 3.6, [1, 0.56, 0.24], 1.2], [4.75, 6.75, 6.35, 2.3, [1, 0.62, 0.32], 1.0], [5.0, 7.9, 10.6, 5.5, [0.5, 0.64, 1], 1.5]],
  cam: [[4.95, 7.05, 6.0], [4.9, 6.72, 7.6], [4.74, 7.3, 4.3], [4.98, 6.1, 7.6], 15, 42],
};
export const SUSTOS = {
  // f(k) com k de 0 a 1 em `seg` segundos, segurando a cena
  aos(seg, f) { const t0 = this.t; return this.ate(() => { const k = Math.min(1, (this.t - t0) / seg); f(k); return k >= 1; }, seg + 1); },
  // de onde ela surge: o mais de frente possível, com chão livre atrás dele para a queda
  palco(d = 0.8) {
    const { me, world } = this; let b = null; const livre = (x, z, r, m) => { const [cx, cz] = H.collide(x, z, me.y, r, world.isOpen); return Math.hypot(cx - x, cz - z) < m; };
    for (const a of [0, 0.3, -0.3, 0.6, -0.6, 0.95, -0.95, 1.35, -1.35, 1.8, -1.8, 2.4, -2.4, PI]) {
      const ux = -Math.sin(me.yaw + a), uz = -Math.cos(me.yaw + a), x = me.x + ux * d, z = me.z + uz * d; if (!livre(x, z, 0.2, 0.05) || !H.los(me, { x, y: me.y, z }, world.isOpen)) continue;
      let L = 0; for (; L < 1.3; L += 0.1) if (!livre(me.x - ux * (L + 0.1), me.z - uz * (L + 0.1), H.PLAYER_R, 0.04)) break; const n = Math.abs(a) * 0.35 + (1.3 - L) * 0.9; if (!b || n < b[0]) b = [n, x, z];
    }
    return b ? [b[1], b[2]] : this.diante(d);
  },
  // ela está cara a cara com ele e empurra com as duas mãos no peito. Ele cai de costas, para longe dela, sem tirar os olhos dela
  async empurraEu(C, encara = 0.4) {
    const { me, audio, fx, world, cam } = this; let dx = me.x - C.x, dz = me.z - C.z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L; me.preso = true; me.crouch = false; C.para(); C.livre = false; C.encara = true; C.yaw = Math.atan2(dx, dz); C.alvoYaw = undefined; C.vol = 0;
    this.forca = { get x() { return C.x; }, get y() { return C.y + 1.5; }, get z() { return C.z; }, k: 24 }; await this.w(encara);
    const peito = (l) => (v) => { const c = cam.position; return v.set(c.x - dx * 0.24 + dz * 0.12 * l, c.y - 0.27, c.z - dz * 0.24 - dx * 0.12 * l); }, cx = C.x, cz = C.z; C.faz('empurra', 'grito'); C.toque = { L: peito(1), R: peito(-1), k: 0, vai: 10 }; await this.aos(0.13, (k) => { C.x = cx + dx * 0.12 * S(k); C.z = cz + dz * 0.12 * S(k); });
    // a queda inteira: de costas, sentado, e ainda se arrastando para longe dela antes de se levantar. Quem acaba é o corpo dele, não a cena
    const frente = me.yaw + PI + Math.atan2(Math.sin(Math.atan2(-dx, -dz) - me.yaw - PI), Math.cos(Math.atan2(-dx, -dz) - me.yaw - PI)), vai = (m, x, z) => H.desliza(x, z, dx, dz, m, me.y, 0.26, world.isOpen), [x1, z1] = vai(1.15, me.x, me.z), [x2, z2] = vai(0.95, x1, z1), Q = caiEmpurrado(me.x, me.z, x1, z1, frente, Math.hypot(x2 - x1, z2 - z1) > 0.85 ? 0.8 : 0), t0 = this.t, b = (me.cama = { t: 0, k: 0, linhas: Q, luz: me.light }); 
    audio.play('empurrao', { vol: 1.7 }); audio.play('impacto', { vol: 0.7 }); audio.play('arfada', { vol: 0.8, delay: 0.06 }); fx.hit(0.6); fx.shake(1.5);
    this.fundo((function* (h) { for (;;) { const t = h.t - t0; b.k = Math.min(1, t / 0.1); b.t = Math.min(Q.fim, t); b.tomba = 0.16 * S((t - 0.1) / 0.3) * (1 - S((t - 0.66) / 0.5)); h.olhos = t > TOMBO.bate && t < 1.7 ? { fecha: 0, turva: 0.5 * (1 - S((t - TOMBO.bate) / 1.1)) } : null; if (t >= Q.fim || me.cama !== b) break; yield null; } if (me.cama !== b) return; h.olhos = null; me.eye = H.EYE; b.solta = true; me.preso = false; })(this)); if (x2 !== x1 || z2 !== z1) this.sfx('pano', me.x + dx, me.y + 0.2, me.z + dz, 0.6, { delay: 1.35 }); this.sfx('pano', me.x + dx, me.y + 0.5, me.z + dz, 0.5, { delay: Q.sobe + 0.2 });
    await this.aos(TOMBO.bate, (k) => { const p = 0.12 + 0.26 * S(k * 1.6); C.x = cx + dx * p; C.z = cz + dz * p; if (k > 0.3 && C.toque && !C.toque.solta) Object.assign(C.toque, { solta: 1, vai: 5 }); });
    audio.play('fall', { vol: 1.4 }); fx.shake(1.7); C.toque = null; C.faz('idle', 'riso'); this.forca.k = 9;
  },
  // ele se vira da porta da frente e ela já vem correndo com a faca. Ele perde o controle, recua e cai sentado; em cima dele,
  // ela freia, faz a curva olhando para ele e arranca para a sala de jantar
  async vemEDesvia(C) {
    const { me, audio, fx, cam, cel, world } = this, zf = clamp(me.z + 0.42, 10.5, 11.45), xf = clamp(me.x, 7.55, 8.3), cz = zf - 1.9, v = cam.position.clone(), cabeca = () => C.p.cara.getWorldPosition(v);
    audio.some(0.04, 0.25); me.preso = true; me.crouch = me.run = false; cel.mostra(false); this.obj(''); C.vez = (C.vez || 0) + 1; C.livre = false; C.vol = 1.3; C.pressa = true; const z0 = [3.4, 2.2, 1.0].find((z) => !this.veVoce(7.2, 1.3, z, 1.0, 40)) ?? 1.0;
    C.por(7.2, 0, z0, 0).faz('correFaca', 'grito'); C.p.segura('faca'); C.encara = true; C.olho = null; C.curva([[7.2, 5.4, 5.7], [7.28, 7.4, 5.7], [7.62, cz, 3.7], [8.35, cz + 0.8, 2.2], [9.45, clamp(cz + 0.2, 9.2, 9.7), 3.9], [10.3, 8.7, 5], [10.45, 7.5, 5.3]], { vel: 5.7, anim: 'correFaca' }).catch(() => {});
    this.ilumina(C, me.light ? 0.3 : 0.55); const olha = (this.forca = { get yaw() { cabeca(); return Math.atan2(-(v.x - cam.position.x), -(v.z - cam.position.z)); }, get pitch() { cabeca(); return clamp(Math.atan2(v.y - 0.12 - cam.position.y, Math.hypot(v.x - cam.position.x, v.z - cam.position.z)), -0.5, 0.75); }, x: 0, y: 0, z: 0, k: 13 });
    await this.ate(() => this.veAtor(C, 0.75, 20), 0.35); audio.play('jumpscare4', { vol: 2 }); audio.play('scream', { vol: 1.1 }); fx.hit(0.7); fx.shake(1.4); this.api.fov(64);
    // a queda: o corpo inteiro, com a câmera nos olhos dele
    await this.ate(() => C.dist < 3.3, 1.4); const t0 = this.t, L = caiSentado(me.x, me.z, xf, zf, me.yaw + PI, PI + Math.round((me.yaw + PI - PI) / (2 * PI)) * 2 * PI), b = (me.cama = { t: 0, k: 0, linhas: L, luz: me.light }); let vai = 0; audio.play('arfada', { vol: 1.1 }); this.sfx('pano', me.x, 0.8, me.z, 0.7);
    const larga = this.fundo((function* () { for (;;) { const t = this.t - t0; b.k = Math.min(1, t / 0.14); b.t = vai ? Math.min(CHAO.fim, CHAO.fica + this.t - vai) : Math.min(CHAO.fica, t); yield null; } }).call(this));
    await this.w(CHAO.bate); audio.play('fall', { vol: 1.6 }); fx.shake(1.8); this.api.fov(74); this.sfx('riscafaca', C.x, 1.3, C.z, 1, { ref: 3 });
    // no meio da curva ela ainda encara ele; na saída a cabeça vira primeiro para onde ela vai
    await this.ate(() => C.x > 8.45 || C.chegou, 1.6); C.face = 'riso'; this.sfx('gargalhada', C.x, C.y + 1.5, C.z, 1.1, { ref: 3 }); C.olho = { x: 10.6, y: 1.5, z: 8.2 }; olha.k = 7; await this.w(0.5); C.encara = false; C.olho = null;
    await this.ate(() => C.chegou || !this.aVista(C), 3); if (this.aVista(C)) await this.corre(C, null, { vel: 5.3, anim: 'correFaca', quieta: 1 }); this.ilumina(); C.some(); if (world.isOpen('jantar')) this.fecha('jantar', 'slam'); else this.sfx('door_slam', 11.2, 1, 6.6, 1.3, { ref: 3 }); C.pressa = false; C.vol = 0.75; C.p.segura(null);
    // sozinho no chão, tentando respirar. Depois ele se levanta
    const reto = Math.round(me.yaw / (2 * PI)) * 2 * PI; this.forca = { yaw: me.yaw, pitch: 0.02, k: 3 }; audio.play('ofego', { vol: 1 }); await this.w(0.7); this.forca = { yaw: reto - 0.1, pitch: -0.62, k: 3.4 }; await this.w(1.3); this.forca = { yaw: reto, pitch: -0.1, k: 2 }; vai = this.t; this.sfx('pano', me.x, 0.5, me.z, 0.5, { delay: 0.4 }); audio.play('ofego', { vol: 0.7, delay: 1.2 }); await this.w(CHAO.fim - CHAO.fica);
    larga(); this.forca = null; me.eye = H.EYE; b.solta = true; me.preso = false; audio.loop('peito', 'heart', 0.25, { fade: 2 }); this.fundo((function* () { yield 4; audio.end('peito', 2); })());
  },
  // A porta do banheiro é a que fica de frente para quem entra na lavanderia. De costas para ela, a câmera vira num tranco; de frente, nem isso.
  // Ashley já sai correndo: as duas mãos no peito dele, e ele cai de costas. A câmera volta para quem joga assim que ele bate no chão
  async sustoPorta(A) {
    const { me, audio, fx, world, cam, cel } = this, D = H.DOOR_BY_ID.banheiro, porta = world.doors.banheiro, v = cam.position.clone(), dentro = () => this.sala === 'lavanderia' && me.x > 10.25 && me.status === 'alive', maquina = () => Math.hypot(me.x - 11.05, me.z - 0.9) < 1.9, longe = () => me.x > 10.6 && me.x < 11.8; /* encostado na porta, a folha abriria em cima dele */ let desde = null;
    await this.ate(() => { if (!dentro()) { desde = null; return false; } desde ??= this.t; const t = this.t - desde; return longe() && ((t > 1.1 && maquina()) || (t > 9 && me.z < 3)); });
    // x, z: onde o empurrão pega, com chão livre atrás para o corpo inteiro. Ele chega lá num passo enquanto ela vem. A porta do corredor fica toda aberta ou toda fechada, nunca no caminho da queda
    const pc = world.doors.lavanderia; if (pc.cur > 0.02 && pc.cur < 0.9) world.setDoor('lavanderia', pc.cur > 0.5, 3);
    me.preso = true; me.crouch = me.run = false; cel.mostra(false); const x = clamp(me.x, 11.05, 11.55), z = clamp(me.z, 1.38, 1.6), PZ = D.z - 0.13; /* ela passa do lado do trinco, longe da folha que bate e volta */
    const dx = x - D.x, dz = z - PZ, dl = Math.hypot(dx, dz), ux = dx / dl, uz = dz / dl, falta = () => Math.hypot(A.x - me.x, A.z - me.z), cabeca = () => A.p.cara.getWorldPosition(v), y = this.lampada(12, 2.2, 1.6, 3, [1, 0.86, 0.7], 0.7), vol0 = A.vol, ang = () => { const a = Math.atan2(me.x - D.x, me.z - D.z) - me.yaw; return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); }; let baixo = 0.1, t0 = Infinity;
    const peito = (l) => (q) => { const c = cam.position, k = S((1.55 - falta()) / 0.75), ax = A.x + ux * 0.56, az = A.z + uz * 0.56, s = 0.15 * l; return q.set(ax + (c.x - ux * 0.24 - ax) * k + uz * s, 1.22 + (c.y - 0.3 - 1.22) * k, az + (c.z - uz * 0.24 - az) * k - ux * s); };
    // o pescoço: a cabeça cai para a frente com o tranco no peito, chicoteia para trás quando ele bate no chão e só então acha o rosto dela
    const tranco = () => { const t = this.t - t0; return t < 0 || t > 1.3 ? 0 : -0.3 * S(t / 0.09) * (1 - S((t - 0.12) / 0.2)) + 0.62 * S((t - 0.34) / 0.3) * (1 - S((t - 0.72) / 0.42)); };
    const olha = { get yaw() { cabeca(); return Math.atan2(-(v.x - cam.position.x), -(v.z - cam.position.z)); }, get pitch() { cabeca(); return clamp(Math.atan2(v.y - baixo - cam.position.y, Math.hypot(v.x - cam.position.x, v.z - cam.position.z)) + tranco(), -0.6, 1.05); }, x: 0, y: 0, z: 0, k: 17 };
    audio.some(0.02, 0.1); if (ang() > 0.9) { this.forca = { x: D.x, y: 1.4, z: D.z, k: 17 }; porta.treme = 0.2; this.sfx('tranca_pressa1', D.x, 1, D.z, 0.8, { ref: 3 }); await this.ate(() => ang() < 0.9, 0.2); }
    A.vol = 0; A.por(14.3, 0, PZ, -PI / 2).faz('run', 'grito'); A.encara = true; A.toque = { L: peito(1), R: peito(-1), k: 0.4, vai: 7 }; this.ilumina(A, 0.5); this.forca = olha; if (Math.hypot(x - me.x, z - me.z) > 0.06) this.levaEu(x, z, 2.6).catch(() => {});
    world.setDoor('banheiro', true, 'burst', { x: 14.3, z: D.z }); this.sfx('door_burst', D.x, 1, D.z, 0.45); audio.play('jumpscare', { vol: 0.38 }); audio.assustou = true; fx.hit(0.6); fx.shake(1);
    A.semFreio = true; A.trilha([[D.x, PZ], [x - ux * 0.74, z - uz * 0.74]], { vel: 5.2, anim: 'run', fim: 'empurra', ja: 1, lim: 1.4 }).catch(() => {}); await this.ate(() => A.chegou || falta() < 1.4, 1.4); this.fala('c2d', A, 0, 0.8).catch(() => {}); /* o grito sai junto com as mãos */ await this.ate(() => A.chegou || falta() < 0.78, 1);
    // o empurrão e a queda andam na mesma linha: ela para, ele vai para trás
    A.para(); A.semFreio = false; A.faz('empurra', 'grito'); A.alvoYaw = Math.atan2(ux, uz); audio.play('empurrao', { vol: 0.85 }); audio.play('arfada', { vol: 0.7, delay: 0.05 }); this.sfx('pano', me.x, 0.9, me.z, 0.7); fx.shake(1.2); t0 = this.t;
    const recuo = clamp((me.x - 10.28) / Math.abs(ux), 0.7, 1.02), frente = me.yaw + PI + Math.atan2(Math.sin(Math.atan2(-ux, -uz) - me.yaw - PI), Math.cos(Math.atan2(-ux, -uz) - me.yaw - PI)), [x1, z1] = H.desliza(me.x, me.z, ux, uz, recuo, me.y, H.PLAYER_R, world.isOpen), b = (me.cama = { t: 0, k: 0, linhas: caiEmpurrado(me.x, me.z, x1, z1, frente), luz: me.light }), ax = A.x, az = A.z;
    const larga = this.fundo((function* () { for (;;) { const t = this.t - t0; b.k = Math.min(1, t / 0.1); b.t = Math.min(TOMBO.fim, t); b.tomba = 0.2 * S((t - 0.1) / 0.3) * (1 - S((t - 0.66) / 0.5)); /* a cabeça cai de lado */ this.olhos = t > TOMBO.bate && t < 1.7 ? { fecha: 0, turva: 0.55 * (1 - S((t - TOMBO.bate) / 1.1)) } : null; yield null; } }).call(this));
    await this.aos(TOMBO.bate, (k) => { const e = S(k * 1.7) * 0.3; A.x = ax + ux * e; A.z = az + uz * e; if (k > 0.3 && A.toque) (Object.assign(A.toque, { solta: 1, vai: 4 }), (A.face = 'sorriso')); }); A.faz('idle', 'sorriso'); audio.play('fall', { vol: 0.95 }); fx.shake(1.5); olha.k = 11; baixo = 0.4; A.vol = 0.5;
    await this.w(TOMBO.deita - TOMBO.bate); this.sfx('pano', me.x, 0.1, me.z, 0.6); audio.play('arfada', { vol: 0.55, delay: 0.25 }); const disse = this.fala('c2e', A); await this.w(0.4); this.forca = null; this.murcha((k) => { y.cur = 0.7 * (1 - k); }, 2);
    // a cabeça vira primeiro, ela corre para o banheiro, puxa a porta e gira a chave. Ele se levanta nesse meio tempo
    await this.w(0.85); this.sfx('pano', me.x, 0.5, me.z, 0.5); A.encara = false; A.olho = { x: 14, y: 1.4, z: 1.9 }; await this.w(0.2); A.olho = null; A.giro = 7; A.vol = 0.9; A.trilha([[12.7, 1.72], [D.x + 0.1, 1.78], [14.15, 1.85]], { vel: 4, anim: 'run', lim: 4 }).catch(() => {});
    await this.ate(() => A.x > D.x + 0.22, 4); A.toque = A.naMacaneta('banheiro', 'L', { vai: 9 }); await this.ate(() => A.x > D.x + 0.45, 1); world.setDoor('banheiro', false, 4.5); this.sfx('door_slam', D.x, 1, D.z, 1, { delay: 0.16 }); await this.ate(() => porta.cur < 0.01, 1); fx.shake(0.4); A.toque = null; this.sfx('chave_gira', D.x, 1, D.z, 1.1, { ref: 2.5, delay: 0.4 }); this.ilumina();
    await this.ate(() => this.t - t0 >= TOMBO.fim, 3); larga(); this.olhos = null; me.eye = H.EYE; b.solta = true; me.preso = false; this.extras = this.extras.filter((q) => q !== y);
    // ele responde, e ela ainda chama de trás da porta trancada, com o jogo já na mão de quem joga
    (async () => { await disse; await this.fala('c2l', null, 0, 1); await this.w(0.3); await this.fala('c2f', A); A.some(); A.vol = vol0; A.giro = undefined; })().catch(() => {});
  },
  // o maior susto da casa. Ethan chega ao guarda-roupa, guarda o celular e a lanterna no bolso e puxa as duas portas. Não tem nada, e o jogo volta para a mão do jogador.
  // No primeiro movimento que ele fizer, seja qual for, os olhos sobem sozinhos, e ela cai em cima dele do alto do armário
  async caiDoGuarda(A, G) {
    const { me, fx, audio, world, cel, cam } = this, M = world.aberto, S = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, ate = (seg, f) => { const t0 = this.t; return this.ate(() => { const k = Math.min(1, (this.t - t0) / seg); f(k); return k >= 1; }, seg + 1); }, TOPO = 5.17;
    me.preso = true; me.crouch = false; this.obj(''); let olha = (this.forca = { x: G.x, y: 4.45, z: 11.3, k: 3 });
    await this.levaEu(G.x, 10.8, 1.05); audio.loop('peito', 'heart', 0.5, { fade: 1 }); audio.loop('susp', 'tensao', 0.32, { fade: 2.5 }); await this.w(0.3); audio.end('linha', 0.1); audio.play('ocupado', { vol: 0.3 }); cel.poe('fim', { nome: 'Ash' }); await this.w(0.9);
    // ela desligou. Primeiro o celular vai para o bolso, depois a lanterna: ele precisa das duas mãos
    const tinhaLuz = me.light; olha.y = 4.2; cel.mostra(false, 1); this.sfx('pano', me.x, 3.9, me.z, 0.5, { delay: 0.3, livre: 1 }); await this.ate(() => cel.k < 0.2, 1.5); if (tinhaLuz) { me.light = false; audio.play('lant_desliga', { vol: 0.9 }); this.sfx('pano', me.x, 3.9, me.z, 0.5, { delay: 0.45, livre: 1 }); await this.w(0.95); } olha.y = 4.45; this.sfx('knock', G.x, 4.1, 11.5, 0.45, { muf: 1500 }); await this.w(1.3);
    // as duas mãos nas duas portas. Primeiro uma fresta
    const mao = (this.maosEu = { k: 0, p: (q, v) => M.punho(q, v) }); await ate(0.85, (k) => { mao.k = S(k); }); audio.loop('peito', 'heart', 0.95, { fade: 1 }); await this.w(0.45); this.sfx('creak1', G.x, 4.3, 11.3, 1, { rate: 0.8 }); await ate(1.3, (k) => M.abre(0.17 * S(k))); await this.w(0.7);
    this.sfx('arm_abre', G.x, 4.3, 11.3, 1.3, { rate: 0.8 }); this.sfx('creak3', G.x, 4.3, 11.3, 0.8, { rate: 0.75, delay: 0.9 }); const z0 = me.z; await ate(2.4, (k) => { M.abre(0.17 + 1.75 * S(k)); mao.k = 1 - S((k - 0.36) / 0.26); me.z = z0 - 0.38 * S(k / 0.62) + 0.08 * S((k - 0.7) / 0.3); }); // recua um passo, puxando as duas folhas
    // vazio. O controle é de quem joga, até o primeiro movimento: do mouse ou das teclas
    this.maosEu = null; this.forca = null; me.preso = false; const t1 = this.t; let p0 = null; await this.ate(() => { const q = [me.yaw, me.pitch, me.x, me.z]; if (this.t - t1 < 0.35) { p0 = q; return false; } return Math.abs(q[0] - p0[0]) + Math.abs(q[1] - p0[1]) > 0.025 || Math.hypot(q[2] - p0[2], q[3] - p0[3]) > 0.03 || me.crouch || this.t - t1 > 9; });
    me.preso = true; me.crouch = me.run = false; me.light = false; cel.mostra(false); olha = this.forca = { x: G.x, y: 4.45, z: 11.3, k: 9 };
    // ela já está deitada lá no alto, o rosto e os dedos para fora da borda. É a primeira vez que aparece mudada
    A.oculta = false; A.p.segura(null); A.some(); const C = this.cac, p = C.p, cab = p.j.head, v = cam.position.clone(), BORDA = 11.29, d = (p.duto = { borda: 0.46, m: [1, 1], larga: 0, ergue: 1, olha: [0, 0.9], tomba: 0, cai: 0 });
    const encara = (r) => { cab.getWorldPosition(v); const c = cam.position, a = clamp(Math.atan2(v.y + 0.05 - c.y, Math.hypot(c.x - v.x, c.z - v.z)), -0.2, 1.35); d.olha[1] += (a - d.olha[1]) * r; };
    C.modo = 'fora'; C.livre = true; C.vol = 0; C.dy = 0; C.encara = false; C.olho = null; p.segura(null); C.por(G.x, TOPO - 0.01, BORDA + d.borda, PI).faz('duto', 'riso'); p.root.rotation.set(0, PI, 0); C.t = 0;
    const luz = this.lampada(G.x - 0.4, 4.85, 10.7, 2, [0.85, 0.92, 1], 0); luz.box = [G.x - 0.9, 5.05, 10.9, G.x + 0.9, 5.98, 11.98];
    // o som morre e a cabeça sobe. Ele a vê e ela já está caindo
    this.semSom = true; audio.end('peito', 0.06); audio.end('susp', 0.06); audio.dip(0, 0.06); await ate(0.16, () => encara(0.5)); olha.k = 13; await ate(0.52, (k) => { encara(0.5); olha.x = G.x; olha.y = 4.45 + 1.08 * S(k); luz.cur = 0.62 * S(k / 0.6); });
    // mergulha em cima dele, de braços abertos, e os dois vão para o chão: a mesma queda do empurrão
    const de = [C.x, C.y, C.z], z1 = me.z, b0 = Math.max(9.35, z1 - 0.95), alvo = { get yaw() { return Math.hypot(v.x - cam.position.x, v.z - cam.position.z) < 0.06 ? PI : Math.atan2(-(v.x - cam.position.x), -(v.z - cam.position.z)); }, get pitch() { return clamp(Math.atan2(v.y + 0.02 - cam.position.y, Math.hypot(v.x - cam.position.x, v.z - cam.position.z)), -0.6, 1.25); }, x: 0, y: 0, z: 0, k: 30 }, giro = me.yaw + PI + Math.atan2(Math.sin(-me.yaw - PI), Math.cos(-me.yaw - PI)), b = (me.cama = { t: 0, k: 0, linhas: caiEmpurrado(me.x, z1, G.x, b0, giro), luz: false }), t0 = this.t; let chao = 0, sai = 0, turvo = 0, foi = 0; cab.getWorldPosition(v); this.forca = alvo;
    const garra = (l) => (q) => { const c = cam.position; q.set(c.x - (0.24 + 0.06 * chao) * l, c.y - 0.05, c.z + 0.16); q.y += (3.07 - q.y) * chao; return q; };
    // deitado, ele só se levanta quando ela já foi. A vista turva no tranco, clareia no rosto dela e turva de novo
    const larga = this.fundo((function* () { for (;;) { const t = this.t - t0; b.k = Math.min(1, t / 0.1); b.t = sai ? Math.min(TOMBO.fim, TOMBO.fica + this.t - sai) : Math.min(foi ? Math.min(TOMBO.fica, 0.95 + this.t - foi) : 0.95, t * (TOMBO.bate / 0.34)); b.tomba = 0.22 * S((t - 0.1) / 0.25) * (1 - S((t - 0.8) / 0.5)) + (sai ? 0.1 * Math.sin((this.t - sai) * 2.1) * (1 - S((this.t - sai) / 2)) : 0); this.olhos = turvo > 0.01 ? { fecha: 0, turva: turvo } : null; yield null; } }).call(this));
    // o rosto dela fica um palmo acima do dele, onde quer que a cabeça dele pare
    const segue = (r) => { encara(0.6); cab.getWorldPosition(v); const c = cam.position; C.x += (c.x - v.x) * r; C.y = Math.max(3.23, C.y + (c.y + 0.4 - v.y) * r); C.z += (c.z + 0.2 - v.z) * r; luz.x = c.x + 0.3; luz.y = c.y + 0.12; luz.z = c.z + 0.1; };
    luz.box = [G.x - 1.2, 3.12, 8.0, G.x + 1.2, 5.98, 11.98]; luz.r = 1.7; luz.cur = 0.6; audio.dip(1, 0.01); audio.play('jumpscare', { vol: 1.9 }); audio.play('boo', { vol: 1 }); audio.assustou = true; C.face = 'grito'; C.toque = { L: garra(1), R: garra(-1), k: 0, vai: 6 }; fx.hit(0.9); fx.shake(1.5); this.rosto = 0.1; this.api.fov(60);
    await ate(0.3, (k) => { const c = cam.position; C.x = de[0] + (c.x - de[0]) * k; C.y = de[1] + (3.35 - de[1]) * k ** 1.6; C.z = de[2] + (c.z + 1.02 - de[2]) * k; d.tomba = 0.2 * (1 - k); segue(0); });
    audio.play('fall', { vol: 1.3 }); audio.play('arfada', { vol: 0.9, delay: 0.12 }); fx.shake(1.8); me.arfa = 15; await ate(0.85, (k) => { chao = S(k / 0.2); turvo = 0.6 * (1 - S((k - 0.1) / 0.5)); d.tomba = Math.sin(this.t * 43) * 0.07 * (1 - k); segue(0.25); }); C.face = 'riso'; await ate(0.7, (k) => { d.tomba = 0.36 * S(k * 1.6); segue(0.25); });
    // e vai embora de quatro, numa corrida que dá para acompanhar com os olhos: a vista dele clareia enquanto ela atravessa o quarto e só embaça de novo quando ela some
    p.duto = null; foi = this.t; alvo.k = 9; fx.shake(1.1); this.sfx('pano', me.x, 3.4, me.z, 1); turvo = 0.45; C.toque = null; C.livre = false; C.vol = 1; C.giro = 8; this.rosto = 0; this.api.fov(74); audio.loop('peito', 'heart', 0.9, { fade: 0.2 }); this.fundo((function* (h) { const t = h.t; for (let k = 1; k > 0; ) { k = 1 - (h.t - t) / 0.9; luz.cur = Math.max(0, 0.9 * k); yield null; } h.extras = h.extras.filter((q) => q !== luz); })(this));
    C.arromba = C.semFreio = true; /* sai de cima dele pelo lado, entre o rosto dele e a folha aberta da porta */ C.trilha([[5.56, 9.42], [5.98, 9.2], [6.6, 9.1]], { vel: 2.1, anim: 'quatro', fim: 'quatro', lim: 3 }).catch(() => {}).then(() => this.corre(C, null, { quieta: 1, vel: 2.1, anim: 'quatro' })).then(() => { C.vol = 0.75; C.arromba = C.semFreio = false; }, () => {}); const segueEla = () => { cab.getWorldPosition(v); v.y -= 0.1; }; this.ilumina(C, 0.4, [0.66, 0.78, 1]); await ate(0.6, (k) => { turvo = 0.45 - 0.37 * S(k); segueEla(); }); await this.ate(() => { segueEla(); return !C.on || !this.aVista(C); }, 5); this.ilumina(); const t2 = turvo; await ate(0.35, (k) => { turvo = t2 + (0.65 - t2) * S(k); }); this.forca = { yaw: me.yaw, pitch: 0.1, k: 1.6 }; this.murcha((k) => { turvo = 0.65 * (1 - S(k)); }, 3.6); await this.w(0.5); sai = this.t; this.sfx('pano', me.x, 3.3, me.z, 0.5); await this.w(TOMBO.fim - TOMBO.fica - 0.1); this.forca = null; await this.ate(() => b.t >= TOMBO.fim, 1);
    larga(); this.murcha((k) => { this.olhos = k < 1 ? { fecha: 0, turva: turvo } : null; }, 1.8); me.eye = H.EYE; b.solta = true; this.semSom = false; audio.end('peito', 7); C.giro = 9; me.preso = false; if (tinhaLuz) { await this.w(0.6); if (!me.light) { me.light = true; audio.play('lant_liga', { vol: 0.9 }); } }
  },
  // o susto da tubulação, com a câmera conduzida desde que Ethan atende. Ele para embaixo da grade e olha para cima: a grade está aberta e não tem ninguém.
  // A ligação cai com ele olhando para o telefone. Quando ergue os olhos, o rosto dela já está lá, e o braço dela puxa a grade e fecha
  tubo(C, o = {}) {
    const { me, cam, world, audio, fx } = this, p = C.p, S = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, g = H.DUTOS.find((q) => q.room === this.sala) || H.DUTOS.find((q) => q.room === 'infancia'), lugar = o.aqui ? [0, me.x, me.z] : this.embaixo(g), alto = (h) => g.l * 3 + h, som = (n, v, q) => this.sfx(n, g.x, g.y, g.z, v, q), olho = { x: g.x, y: alto(1.3), z: g.z, k: 4 }; let foi = null, luz, nela;
    const rumo = async (y, seg) => { const y0 = olho.y, t0 = this.t; await this.ate(() => { const k = Math.min(1, (this.t - t0) / seg); olho.y = y0 + (y - y0) * S(k); return k >= 1; }, seg + 1); };
    return {
      atende: () => { me.preso = true; me.crouch = false; this.forca = olho; foi = lugar && this.levaEu(lugar[1], lugar[2], 1.15); rumo(alto(1.02), 2.2); },
      olha: async () => {
        await foi; olho.k = 5; await this.w(0.5); audio.loop('susp', 'tensao', 0.34, { fade: 1.5 }); som('creak3', 0.5, { rate: 0.7 }); world.grade(g.room, true, 0.35); await this.w(0.7); await rumo(alto(2.4), 1.7); await this.w(1.1);
        this.sfx('duto1', g.x - g.nx * 3.2, g.y, g.z - g.nz * 3.2, 0.7, { livre: 1, muf: 1400 }); await this.w(1.5); // alguém se arrasta para longe: parece que acabou
      },
      baixa: () => { audio.end('susp', 1.2); rumo(alto(0.98), 1.1); },
      susto: async () => {
        // a casa se cala enquanto ele ergue o rosto. Ela já está lá, com a cara na boca do duto
        const f0 = g.room === 'sotao' ? 0.004 : H.WALL_T / 2 + 0.004, px = g.x + g.nx * f0, pz = g.z + g.nz * f0, yaw = Math.atan2(g.nx, g.nz), d = (p.duto = { borda: 0.56, m: [1, 0.3], larga: 0, ergue: 1, olha: [0, 0.5], tomba: 0, cai: 0 }), cab = p.j.head, v = cam.position.clone(), G = world.grades[g.room], aba = (q) => { G.o.updateWorldMatrix(true, false); return G.o.localToWorld(q.set(-0.06, -0.4, 0.03)); };
        C.livre = true; C.encara = false; C.olho = null; C.toque = null; p.segura(null); C.por(g.x, 0, g.z, yaw).faz('duto', 'neutro'); C.vol = 0; world.grade(g.room, true, 0); world.fundura(g.room, p.root, 1); luz = this.lampada(g.x + g.nx * 1.2 + g.nz * 0.3, g.y - 0.62, g.z + g.nz * 1.2 - g.nx * 0.3, 2.1, [0.92, 0.95, 1], 0.5);
        { const a = [g.x + g.nx * (f0 + 0.045), g.z + g.nz * (f0 + 0.045)], f = [g.x - g.nx * 0.9, g.z - g.nz * 0.9], b = [g.x + g.nx * 1.6, g.z + g.nz * 1.6], w = [0.5 * Math.abs(g.nz), 0.5 * Math.abs(g.nx)], e = [0.56 * w[0], 0.56 * w[1]]; luz.box = [Math.min(a[0], b[0]) - w[0], g.y - 1.1, Math.min(a[1], b[1]) - w[1], Math.max(a[0], b[0]) + w[0], g.y + 0.24, Math.max(a[1], b[1]) + w[1]]; /* a mesma luz, continuada para dentro da tubulação: sem ela o corpo some no escuro a partir da boca */ nela = this.lampada(luz.x, luz.y, luz.z, 2.1, [0.92, 0.95, 1], 0.4); nela.dentro = true; nela.peso = luz.peso = 0.05; nela.box = [Math.min(a[0], f[0]) - e[0], g.y - 0.118, Math.min(a[1], f[1]) - e[1], Math.max(a[0], f[0]) + e[0], g.y + 0.205, Math.max(a[1], f[1]) + e[1]]; }
        const quadro = () => {
          C.x = px - g.nx * d.borda; C.y = g.y - 0.21; C.z = pz - g.nz * d.borda; p.root.rotation.set(0, yaw, 0); cab.getWorldPosition(v); const c = cam.position, x = c.x - v.x, z = c.z - v.z, l = clamp(Math.atan2(x * g.nz - z * g.nx, x * g.nx + z * g.nz), -1.1, 1.1), a = clamp(Math.atan2(v.y + 0.05 - c.y, Math.hypot(x, z)), -0.3, 1.15); d.olha[0] += (l - d.olha[0]) * 0.35; d.olha[1] += (a - d.olha[1]) * 0.35; olho.x = v.x; olho.z = v.z;
        }, passa = async (seg, f) => { const t0 = this.t; await this.ate(() => { const k = Math.min(1, (this.t - t0) / seg); f(k); quadro(); return k >= 1; }, seg + 1); };
        quadro(); world.furo?.tom(0.5); audio.some(0.05, 0.5); const y0 = olho.y; olho.k = 16; if (o.aqui) await passa(0.12, () => {}); else await passa(0.46, (k) => { olho.y = y0 + (v.y + 0.02 - y0) * S(k); });
        // os olhos dos dois se encontram: é o susto
        C.face = 'riso'; audio.play('jumpscare2', { vol: 1.75 }); audio.play('impacto', { vol: 0.7 }); fx.hit(0.8); fx.shake(1.4); this.api.fov(36); /* com a lanterna na cara dela, a pele e a roupa estouravam de branco */ world.furo?.tom(me.light ? 0.42 : 1); luz.cur = me.light ? 0.2 : 2.3; nela.cur = me.light ? 0.2 : 1.5; this.rosto = 0.12; await passa(0.46, (k) => { olho.y = v.y + 0.02; d.tomba = 0.42 * S(k * 2.2); d.borda = 0.56 - 0.14 * S(k * 3); });
        // o braço sai, agarra a grade e puxa: a tubulação se fecha na cara dele
        C.toque = { R: aba, k: 0, vai: 9 }; som('duto3', 0.8, { rate: 1.5 }); await passa(0.24, () => { olho.y = v.y + 0.02; }); C.face = 'grito'; G.alvo = G.cur; let bateu = false; await passa(0.3, (k) => { G.cur = G.alvo = 1 - k * k; d.borda = 0.42 + 0.34 * S(k); if (k > 0.92 && !bateu) { bateu = true; } });
        G.cur = G.alvo = 0; G.tremor = 1; som('empurrao', 1.3, { rate: 1.2 }); som('grade', 1.6); audio.play('batida1', { vol: 0.8 }); fx.shake(1.3); C.toque = null; C.some(); p.duto = null; C.livre = false; C.vol = 0.75; world.fundura(null); this.extras = this.extras.filter((q) => q !== luz && q !== nela); this.rosto = 0; this.api.fov(74);
        this.sfx('risobaixo', g.x - g.nx * 0.6, g.y, g.z - g.nz * 0.6, 0.9, { delay: 0.45, livre: 1, muf: 1600 }); this.sfx('duto2', g.x - g.nx * 2.6, g.y, g.z - g.nz * 2.6, 1, { delay: 1.0, rate: 1.25, livre: 1 }); audio.play('ofego', { vol: 0.8, delay: 0.25 });
        if (o.aqui) { this.forca = null; return; } olho.x = g.x; olho.y = g.y - 0.1; olho.z = g.z; olho.k = 5; await this.w(1.3); await rumo(alto(1.6), 0.7); this.forca = null; me.preso = false;
      },
    };
  },
  // ------------------------------------------------------------ a busca do capítulo 2
  // dois cômodos trancados, e cada um conta uma parte: a chave do escritório está no prato dele, a do quarto de criança está na escrivaninha.
  // Ninguém diz onde procurar. Só se passar muito tempo ela manda uma mensagem, provocando
  async procura() {
    const { E, cel } = this; /* cansado de procurar, ele ameaça: ainda acha que é brincadeira */ if (!E.f.ameaca) this.fundo((function* (h) { yield 75; yield () => h.me.status === 'alive' && !h.S.reading && !h.toca && !h.cel.aberto && !h.falando && !h.me.preso && !h.exame?.a && !h.revelando; if (h.tem(3) || h.f.ligou) return; E.f.ameaca = 1; h.pensou = h.t + 45; h.fala('la3', null, 1); })(this)); for (const c of BUSCA) if (!E.chaves.includes(c)) { const p = this.chave(c); this.alvoBusca(); const cala = this.fundo((function* (h) { yield 300; yield () => !h.S.reading && !h.toca && !h.cel.aberto && !h.falando; cel.msg(c === 'escritorio' ? 'Sua comida esfriou.' : 'Você ainda anota os sustos no seu caderninho?'); h.api.warn('Mensagem nova. T abre o celular.', 4); })(this)); await p; cala(); this.salva(1); }
    this.alvoBusca();
  },
  alvoBusca() { const { E } = this; if (this.f.ligou || this.tem(3)) return; this.obj(!E.chaves.includes('escritorio') ? 'Ela trancou os quartos. Ache as chaves.' : !E.chaves.includes('infancia') ? 'Veja o que mudou no seu escritório.' : 'Entre no quarto de criança.'); },
  // espera a hora de ela ligar: ele já viu o quarto de criança, ou tempo demais procurando, e está no térreo
  async sossego() {
    const { E, me, S } = this, t0 = this.t; let t1 = null; const calmo = () => me.status === 'alive' && !S.reading && !this.fora && !this.nor.on && !this.empurrando && !this.falando && me.y > -0.5;
    await this.ate(() => { const t = this.t - t0; if (E.f.h_inf) t1 ??= this.t; return calmo() && ((t > 118 && t1 !== null && this.t - t1 > 6) || t > 420); });
    // está lá em cima: um barulho no térreo, sem nenhum aviso na tela. Ele desce quando quiser, e só então o telefone toca
    if (me.y >= 2.2) { this.sfx('door_close', 5.4, 1, 6.4, 1.1, { rate: 0.85, ref: 6 }); await this.w(1.6); this.sfx('creak1', 4.2, 0.4, 7.4, 0.8, { rate: 0.8, ref: 5 }); await this.ate(() => calmo() && me.y < 0.4, 240); await this.w(2.5); await this.ate(calmo, 30); }
  },
  // ------------------------------------------------------------ o ateliê
  // Um vulto a mais no canto escuro, debaixo de um lençol. Quando Ethan chega perto dele ou do bilhete, preso na máquina de costura,
  // a lâmpada estoura e o canto está vazio. O som vai embora aos poucos, junto com as faíscas
  async manequins() {
    const { me, audio, fx, world, S } = this, x = 22.32, z = 0.72, L = world.lamps.find((q) => q.id === 'atelie'), v = vultoLencol(), C = this.cac, q = C.p; this.esconde = false; L.antes ??= [L.k, L.forte]; L.k = [0.5, 0, 0.4]; L.forte = 0.5; v.rotation.y = Math.atan2(19.5 - x, 5.3 - z); this.poe('vulto', v, x, 3, z);
    // do corpo dela só aparecem os pés descalços, embaixo da barra do pano
    C.livre = false; C.encara = false; C.vol = 0; C.por(x, 3, z, v.rotation.y).faz('idle', 'neutro'); q.soPes(true); const lido = this.bilhete(4), nota = this.coisas.get('nota4'), rot = nota.label;
    // respira de leve, e vira o rosto para ele só quando ele não está olhando
    const vive = this.fundo((function* (h) { for (;;) { v.respira(h.t); if (h.sala === 'atelie' && !h.veVoce(x, 4.4, z, 0.95, 12)) C.yaw = v.rotation.y = Math.atan2(me.x - x, me.z - z); yield null; } })(this)), some = () => { vive(); this.tira('vulto'); v.geometry.dispose(); C.some(); q.soPes(false); C.vol = 0.75; };
    // o papel só se lê de perto: de longe não aparece nem o aviso
    nota.r = 1.35; await this.ate(() => this.sala === 'atelie' || this.tem(4)); const fala = this.fundo((function* (h) { yield 1.6; h.fala('c2k'); })(this)); const perto = () => this.sala === 'atelie' && (Math.hypot(me.x - x, me.z - z) < 2.15 || Math.hypot(me.x - 19.5, me.z - 0.55) < 1.75); await this.ate(() => perto() || this.tem(4));
    fala(); if (this.tem(4)) some();
    else {
      nota.label = null; this.obj(''); L.acesa = 3.4; audio.play('estoura', { vol: 1.35 }); audio.play('jumpscare7', { vol: 1.4 }); await this.w(0.13); L.acesa = 0; some(); this.luzes(world.lamps.map((q) => q.id).filter((i) => i !== 'atelie')); fx.hit(0.55); fx.shake(1.2); this.breu = 1; for (let i = 0; i < 46; i++) { const a = Math.random() * 6.28, s = 0.4 + Math.random() * 2.1; this.api.po?.add({ x: L.x, y: L.y, z: L.z, vx: Math.cos(a) * s, vy: Math.random() * 1.6 - 0.4, vz: Math.sin(a) * s, g: 6.5, vida: 0.35 + Math.random() * 0.9, tam: 0.006 + Math.random() * 0.012, cor: [1.6, 0.85, 0.3], quente: 1, a: 0, piso: 3.01 }); }
      await this.w(0.16); this.breu = 0; audio.play('arfada', { vol: 0.8 }); await this.w(2.2); nota.label = rot; this.obj('Leia o bilhete na máquina de costura.');
    }
    this.esconde = true; await lido; this.obj('');
  },
  // a tesoura de costura na mão dela: cabos no punho, lâminas para fora
  daTesoura(p) { if (p.tesoura) return; const g = new THREE.Group(), m = MODELOS.tesoura(0.15); m.rotation.set(0, -PI / 2, 0); m.scale.setScalar(1.45); m.position.set(0.082, 0, 0); m.traverse((o) => { if (o.isMesh) o.castShadow = true; }); g.add(m); g.visible = false; g.position.set(...PEGA.tesoura.p); g.quaternion.set(...PEGA.tesoura.q); p.j.haR.add(g); p.tesoura = g; },
  // NÃO OLHE PARA TRÁS. Ele larga o papel e vai embora. Quando está chegando na porta, ela bate e não abre mais: só resta se virar.
  // Ashley está atrás dele com a tesoura. Ela corre para cima dele e não encosta: ele cai sentado, ela passa do lado, arromba a porta e some
  async naoOlhe() {
    const { me, audio, fx, world, cam, cac: C, cel } = this, D = H.DOOR_BY_ID.atelie, v = cam.position.clone(), cabeca = () => C.p.cara.getWorldPosition(v), dentro = () => this.sala === 'atelie' && me.status === 'alive', daPorta = () => Math.hypot(me.x - D.x, me.z - D.z), travas = this.fechadas;
    this.esconde = false; this.obj(''); await this.ate(() => dentro() && !this.S.reading && !me.preso && !this.exame?.a && !this.revelando); await this.w(0.3);
    if (!world.isOpen('atelie')) { world.setDoor('atelie', true, 0.9, { x: D.x, z: D.z - 1 }); this.sfx('creak2', D.x, 4, D.z, 1, { ref: 3 }); } // ele tinha fechado: ela se abre devagar
    // a câmera é dele o tempo todo. Ele lê, larga o papel e anda até a porta: ela só bate quando ele está chegando
    audio.loop('peito', 'heart', 0.3, { fade: 2 }); await this.ate(() => dentro() && !this.S.reading && !this.exame?.a && daPorta() < 1.85 && me.z < D.z - 0.3);
    // a porta
    this.fechadas = new Set([...(travas || []), 'atelie']); this.fecha('atelie', 'slam'); audio.play('impacto', { vol: 0.45 }); audio.play('arfada', { vol: 0.7, delay: 0.1 }); fx.hit(0.35); fx.shake(1); this.luzes([]); world.setMood(1); audio.loop('peito', 'heart', 0.7, { fade: 0.4 });
    // enquanto ele não olha, ela está sempre atrás dele, e a tesoura abre e fecha
    this.daTesoura(C.p); C.livre = false; C.vol = 0; C.encara = false; C.olho = null; C.some(); C.p.segura('tesoura'); const aqui = (x, z) => x > 16.4 && x < 22.6 && z > 0.5 && z < 5.1, livre = (x, z, r = 0.27) => { if (!aqui(x, z)) return false; const [i, j] = H.collide(x, z, me.y, r, world.isOpen); return Math.hypot(i - x, j - z) < 0.01; };
    const lugar = () => { for (const r of [2.9, 2.5, 3.3, 2.1, 1.8]) for (const a of [0, 0.3, -0.3, 0.6, -0.6, 0.95, -0.95]) { const x = me.x + Math.sin(me.yaw + a) * r, z = me.z + Math.cos(me.yaw + a) * r; if (livre(x, z) && !this.veVoce(x, 4.3, z, 1.15, 20) && H.los(me, { x, y: me.y, z }, world.isOpen)) return [x, z]; } return null; };
    const t2 = this.t; let corta = t2 + 1.7, n = 0, fora = 0; await this.ate(() => {
      if (this.sala !== 'atelie') { if (++fora > 45) return true; } else fora = 0; // ficou do lado de fora: a porta destranca e a cena acaba sem ela
      if (!C.on || !this.veAtor(C, 1.15, 20)) { const d = Math.hypot(C.x - me.x, C.z - me.z); if (!C.on || d > 3.4 || d < 1.7 || !H.los(me, C, world.isOpen)) { const p = lugar(); if (p) C.por(p[0], 3, p[1]).faz('idle', 'neutro'); } } if (C.on) C.yaw = Math.atan2(me.x - C.x, me.z - C.z);
      if (this.t > corta && C.on) { n++; this.sfx('tesoura', C.x, 4.2, C.z, 0.8 + n * 0.12, { ref: 2.4, rate: R(0.94, 1.05) }); corta = this.t + Math.max(0.75, 1.9 - n * 0.2); if (n === 3) this.fala('c3a', C).catch(() => {}); }
      return C.on && dentro() && (this.veAtor(C, 0.6, 20) || this.t - t2 > 22);
    });
    if (!dentro() || !C.on) { this.fechadas = travas; C.some(); C.p.segura(null); C.vol = 0.75; this.luzes(null); audio.end('peito', 3); this.esconde = true; return; }
    // onde ele vai cair (fora do caminho dela) e por onde ela passa até a porta
    const ux = me.x - C.x, uz = me.z - C.z, L = Math.hypot(ux, uz) || 1, lados = []; for (let x = me.x - 1.2; x <= me.x + 1.21; x += 0.2) for (let z = me.z - 1.2; z <= me.z + 1.21; z += 0.2) { const d = Math.hypot(x - me.x, z - me.z), tras = ((x - me.x) * ux + (z - me.z) * uz) / L; if (d > 1.25 || !livre(x, z, 0.42) || (Math.abs(x - D.x) < 0.95 && z > 3.5)) continue; lados.push([Math.abs(d - 0.45) + (tras < 0 ? -tras * 1.5 : 0) + (z > 4.6 ? 0.5 : 0), x, z]); } lados.sort((a, b) => a[0] - b[0]);
    const [, fx1, fz1] = lados[0] || [0, me.x, me.z], frente = Math.atan2(C.x - fx1, C.z - fz1), de = [C.x, C.z]; let rota = null; for (const s of [1, -1]) for (const k of [0.78, 0.95, 1.15]) { const q = [fx1 + Math.cos(frente) * k * s + Math.sin(frente) * 0.3, fz1 - Math.sin(frente) * k * s + Math.cos(frente) * 0.3]; if (!livre(...q, 0.2)) continue; let custo = Math.hypot(q[0] - de[0], q[1] - de[1]) + Math.hypot(D.x - q[0], D.z - q[1]); for (let i = 1; i < 8; i++) { const a = i / 8, x = q[0] + (D.x - q[0]) * a, z = q[1] + (4.8 - q[1]) * a; if (Math.hypot(x - fx1, z - fz1) < 0.55) custo += 1; if (!livre(x, z, 0.2) && z < 4.7) custo += 0.6; } if (!rota || custo < rota[0]) rota = [custo, q]; }
    const lado = rota?.[1] || [(de[0] + D.x) / 2, (de[1] + 4.8) / 2];
    // os olhos dos dois se encontram, e ela já vem
    me.preso = true; me.crouch = me.run = false; cel.mostra(false); const olha = (this.forca = { get yaw() { cabeca(); return Math.atan2(-(v.x - cam.position.x), -(v.z - cam.position.z)); }, get pitch() { cabeca(); return clamp(Math.atan2(v.y - 0.1 - cam.position.y, Math.hypot(v.x - cam.position.x, v.z - cam.position.z)), -0.5, 0.95); }, x: 0, y: 0, z: 0, k: 15 }), luz = this.lampada(me.x, 4.9, me.z, 3.2, [0.86, 0.92, 1], 0.5); this.ilumina(C, me.light ? 0.3 : 0.6);
    C.face = 'riso'; C.encara = true; await this.ate(() => this.veAtor(C, 0.3, 20), 0.35); await this.w(0.16); audio.play('jumpscare3', { vol: 1.5 }); audio.play('scream', { vol: 1 }); audio.assustou = true; fx.hit(0.7); fx.shake(1.3); this.api.fov(64); C.face = 'grito'; C.vol = 1.2; C.pressa = true;
    C.curva([[...lado, 5.2], [D.x, 4.75, 4.6], [D.x, 6.0, 5.6], [18.7, 7.2, 5.8], [17.7, 8.6, 5.8]], { vel: 3.6, anim: 'correFaca' }).catch(() => {}); this.fundo((function* (h) { yield () => C.z > 3.9 || C.chegou; h.derrubaChave('passagem', C.x, 3.95, C.z); })(this)); await this.ate(() => C.dist < 2.3, 0.3);
    const t0 = this.t, giro = me.yaw + PI + Math.atan2(Math.sin(frente - me.yaw - PI), Math.cos(frente - me.yaw - PI)), b = (me.cama = { t: 0, k: 0, linhas: caiSentado(me.x, me.z, fx1, fz1, me.yaw + PI, giro), luz: me.light }); let vai = 0; audio.play('arfada', { vol: 1.1 }); this.sfx('pano', me.x, 3.8, me.z, 0.7);
    const larga = this.fundo((function* () { for (;;) { const t = this.t - t0; b.k = Math.min(1, t / 0.14); b.t = vai ? Math.min(CHAO.fim, CHAO.fica + (this.t - vai) * 1.3) : Math.min(CHAO.fica, t); b.tomba = 0.16 * S((t - 0.2) / 0.3) * (1 - S((t - 0.9) / 0.9)); this.olhos = t > CHAO.bate && t < CHAO.bate + 2.8 ? { fecha: 0, turva: 0.55 * (1 - S((t - CHAO.bate) / 2.8)) } : null; yield null; } }).call(this));
    // a porta se escancara quando ela chega nela
    this.fundo((function* (h) { yield () => C.z > D.z - 1.05 || C.chegou; h.fechadas = travas; world.setDoor('atelie', true, 'burst', { x: D.x, z: D.z - 1 }); h.sfx('door_burst', D.x, 4, D.z, 0.8); fx.shake(0.8); })(this));
    await this.w(CHAO.bate); audio.play('fall', { vol: 1.5 }); fx.shake(1.7); this.api.fov(74); this.sfx('tesoura', C.x, 4.3, C.z, 1.5, { ref: 3, rate: 0.85 }); await this.ate(() => Math.hypot(C.x - lado[0], C.z - lado[1]) < 0.4 || C.z > lado[1] || C.chegou, 1); C.face = 'riso'; olha.k = 8; await this.w(0.3); C.encara = false; me.arfa = 15;
    await this.ate(() => C.chegou || C.z > 6.6, 2.5); this.sfx('gargalhada', C.x, 4.5, C.z, 0.9, { ref: 3.2 }); this.corre(C, null, { vel: 5.4, anim: 'correFaca', quieta: 1 }).then(() => { C.p.segura(null); C.pressa = false; C.vol = 0.75; }, () => {}); this.murcha((k) => { luz.cur = 0.5 * (1 - k); }, 1.6);
    // sozinho no chão. Ele ainda olha a porta balançando, e se levanta
    this.forca = { x: D.x, y: 4.2, z: D.z, k: 3.4 }; await this.w(0.7); this.ilumina(); vai = this.t; audio.play('ofego', { vol: 0.85 }); audio.loop('peito', 'heart', 0.85, { fade: 0.4 }); this.sfx('pano', me.x, 3.4, me.z, 0.6, { delay: 0.2 }); fx.shake(0.25); await this.w(0.4); this.forca = { yaw: me.yaw, pitch: -0.12, k: 2 }; await this.w((CHAO.fim - CHAO.fica) / 1.3 - 0.4); larga(); this.olhos = null; this.forca = null; me.eye = H.EYE; b.solta = true; me.preso = false; me.arfa = 15; this.extras = this.extras.filter((q) => q !== luz); this.aprendeCorrer(); /* logo ela conta até dez: dali em diante ele pode correr */
    this.fundo((function* (h) { yield () => h.contando || h.sala !== 'atelie'; h.luzes(null); })(this)); this.fundo((function* () { yield 9; audio.end('peito', 4); })()); await this.ate(() => !C.on, 6); this.esconde = true; await this.w(1.5);
  },
  // ------------------------------------------------------------ ela venceu
  // Uma imagem parada no tempo: o sótão cheio de velas, a lua na janela, e Ashley de joelhos com a cabeça de Ethan no colo,
  // fazendo carinho no cabelo dele. A câmera se afasta devagar, e ela levanta os olhos para quem está olhando
  async vitoria() {
    const { cac: C, fx, audio, world } = this, E = (this.hom ||= this.homem()), K = VITORIA; audio.endAll(0.6); this.semSom = true; this.luzes([]); this.extras = []; this.breu = 0; const chamas = [];
    for (const [i, [x, z, s]] of K.velas.entries()) { const g = new THREE.Group(), c = makeCandle(s), f = makeFlame(); f.position.y = 0.118; f.scale.setScalar(0.9 + s * 0.2); g.add(c, f); this.poe('vela' + i, g, x, 6.0, z); chamas.push([f, i * 1.7]); }
    this.fundo((function* (h) { for (;;) { for (const [f, o] of chamas) { f.rotation.y = Math.atan2(h.cam.position.x - f.parent.position.x, h.cam.position.z - f.parent.position.z); f.scale.y = 1 + Math.sin(h.t * 9 + o) * 0.08 + Math.sin(h.t * 23 + o * 3) * 0.05; } yield null; } })(this));
    for (const l of K.luzes) this.lampada(...l); E.p.veste(this.roupa || 'dia'); E.encara = false; C.encara = true; E.por(...K.ele).faz('noColo', 'neutro'); E.p.olhosFechados = true; C.livre = false; C.p.segura(null); C.por(...K.ela).faz('colo', 'sorriso'); C.p.olhosFechados = false; C.olho = K.olha; C.vol = 0;
    const cab = (v) => E.p.j.head.getWorldPosition(v), t0 = this.t; C.toque = { k: 1, vai: 9, R: (v) => { E.p.j.chest.getWorldPosition(v); v.y += 0.16; v.x -= 0.04; v.z += 0.04; return v; }, L: (v) => { const u = (this.t - t0) * 0.9, a = 0.5 - 0.5 * Math.cos(u); cab(v); v.x += -0.07 - 0.07 * a; v.y += 0.19 - 0.05 * a; v.z += 0.03 - 0.05 * a; return v; } };
    this.plano(...K.cam); audio.loop('trilha', 'calma', 0.4, { fade: 5 }); fx.unfade(3.2); this.fundo((function* () { yield K.ergue; C.olho = null; yield 1.1; C.face = 'riso'; })()); await this.w(K.titulo);
  },
};

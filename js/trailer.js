// O trailer do jogo, feito com o próprio jogo: cenas com os personagens, um trecho jogado e mais cenas.
// Abre em /?trailer. As vozes são as mesmas da história: trocou o áudio, o trailer acompanha.
import * as H from '../shared/house.js';
import { tr, aoMudar } from './i18n.js';
import { caiSentado, CHAO } from './cama.js';

const PI = Math.PI, volta = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const tecla = (c, on) => dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: c }));
const GANHO = { c2a: 1.8, k7: 1.25, k5: 1.9, c2g: 1.5, ct8: 1.3, ct9: 1.3, ct10: 1.3, po8: 2.1, po9: 1.9, po10: 2.1, po11: 1.9, po12: 1.45, po13: 1.45, b6: 1.6, me2: 1.5, u3: 1.3 };
export const CENAS_TRAILER = ['casa', 'sofa', 'esconde', 'grita', 'ri', 'serio', 'cama', 'vez', 'telefone', 'corredor', 'quadro', 'armario', 'palmas', 'menina', 'policia', 'cortes', 'agora', 'titulo', 'fim'];

export const TRAILER = {
  async trailer(so) {
    const { fx, audio } = this; this.salva = () => {}; this.hom ||= this.homem(); this.hom.p.recebe('fone', this.cac.p); this.semSom = false; await audio.carrega(['drone', 'pulso', 'sobe', 'braam', 'corte', 'fim', 'caixinha', 'grito1', 'grito2', 'medo'].map((n) => 'tr_' + n)); fx.fade(1);
    for (const c of so || CENAS_TRAILER) { this.tLimpa(); this.veste(CENAS_TRAILER.indexOf(c) < 6 ? 'dia' : 'pijama'); await this['t_' + c](); } this.tLimpa(); this.trailerFim = true; await this.ate(() => false);
  },
  tLimpa() {
    const { nor: A, cac: C, hom: E, me } = this; tecla('KeyW', 0); tecla('ShiftLeft', 0); this.tvai = null; this.piloto?.(); this.piloto = null; for (const a of [A, C, E]) { a.some(); a.dy = 0; a.encara = false; a.olho = null; a.toque = null; a.pressa = false; a.livre = false; a.p.segura(null); a.p.olhosFechados = false; a.p.voz = null; a.p.calma = a.p.brando = a.p.riDe = 0; a.vol = a === E ? 0.45 : 0.6; } this.cri?.some(); this.nomes = false; C.modo = 'fora'; C.p.duto = null; this.armarioAberto = null; this.forca = null; this.extras = []; this.ilumina(); this.breu = 0; this.rosto = 0;
    for (const k of ['cacos1', 'copoCai']) this.tira(k); this.quedaAlvo = undefined; this.cauda = 0; this.claro = false; Object.assign(me, { hide: null, entra: null, cama: null, queda: 0, status: 'alive', light: false, crouch: false, preso: false, stamina: 1, tired: false }); this.cel.mostra(false); this.cel.k = 0; this.obj(''); this.mira = null; this.api.warn?.('', 0); this.world.setDoor('quarto', true, 'now');
  },
  // as vozes ficam sempre na frente da música, seja qual for o volume da gravação. GANHO iguala as que foram gravadas mais baixo
  fala(id, a, solta, vol = 1, atraso) { const p = Object.getPrototypeOf(this).fala.call(this, id, a, solta, vol * (GANHO[id] || 1), atraso); this.audio.abaixa(this.falando + 0.1, this.musBaixa || 0.36); return p; },
  // música do trailer
  mus(n, vol = 1, o = {}) { return this.audio.play('tr_' + n, { vol, ...o }); },
  pancada(vol = 1) { this.mus('corte', vol); this.fx.shake(0.25); },
  // cena filmada, com as cores do começo (1) ou do pesadelo (5)
  filme(cap = 1) { this.E.cap = cap; this.world.setMood(0); this.fx.fade(0); if (this.S.mode !== 'cine') this.filma(true); },
  // Ethan recua e cai sentado, com o corpo inteiro e a câmera nos olhos dele. Resolve na batida no chão
  async caiDeSusto(C, depois) {
    const { me, audio, fx, cam } = this, v = cam.position.clone(), t0 = this.t, s = Math.sin(me.yaw), c = Math.cos(me.yaw), L = caiSentado(me.x, me.z, me.x + s * 0.72, me.z + c * 0.72, me.yaw + PI, me.yaw + PI), b = (me.cama = { t: 0, k: 0, linhas: L, luz: me.light }); me.preso = true; me.vx = me.vz = 0;
    const alvo = () => (C.on ? C.p.cara.getWorldPosition(v) : v.set(depois.x, depois.y, depois.z)); this.forca = { get yaw() { alvo(); return Math.atan2(-(v.x - cam.position.x), -(v.z - cam.position.z)); }, get pitch() { alvo(); return clamp(Math.atan2(v.y - 0.1 - cam.position.y, Math.hypot(v.x - cam.position.x, v.z - cam.position.z)), -0.4, 0.5) - 0.1; }, x: 0, y: 0, z: 0, k: 11 };
    this.fundo((function* (h) { while (me.cama === b) { const t = h.t - t0; b.k = Math.min(1, t / 0.14); b.t = Math.min(CHAO.fica, t); yield null; } })(this)); await this.w(CHAO.bate); audio.play('fall', { vol: 1.6 }); fx.shake(1.8);
  },
  // abaixa o corpo aos poucos, sem mexer na pose
  desceEla(a, dy, seg) { const t0 = this.t; this.fundo((function* (h) { for (;;) { const k = Math.min(1, (h.t - t0) / seg); a.dy = dy * k * k * (3 - 2 * k); if (k >= 1) return; yield null; } })(this)); },
  // trecho jogado: a câmera é a do jogador, com as mãos dele, e um piloto aperta as teclas
  jogo(x, y, z, yaw, o = {}) {
    this.E.cap = 5; this.E.lanterna = true; this.E.f.corre = 1; const { fx } = this; fx.fade(1); fx.fadeV = 1; this.fundo((function* () { yield 0.075; fx.fade(0); fx.fadeV = 0; })()); if (this.S.mode !== 'play') this.filma(false); this.eu(x, y, z, yaw); Object.assign(this.me, { light: !!o.luz, pitch: o.pitch || 0, status: 'alive', bob: 0 }); this.mira = { yaw, pitch: o.pitch || 0, w: 6 }; let vy = 0, vp = 0, ta = this.t;
    this.piloto = this.fundo((function* (h) { const { me } = h; for (;;) { const dt = Math.min(0.05, h.t - ta), m = h.mira; ta = h.t; if (m && !me.preso) { let a = m.yaw, b = m.pitch || 0; if (m.at) { const q = typeof m.at === 'function' ? m.at() : m.at, dx = q.x - me.x, dz = q.z - me.z; a = Math.atan2(-dx, -dz); b = Math.atan2(q.y - me.y - me.eye, Math.hypot(dx, dz)); } const w = m.w || 6, t = h.t; a += Math.sin(t * 1.3) * 0.012 + Math.sin(t * 2.9) * 0.005; b += Math.sin(t * 1.7) * 0.01; for (let i = 0; i < 4; i++) { const d = dt / 4; vy += (volta(a - me.yaw) * w * w - vy * 1.9 * w) * d; vp += ((b - me.pitch) * w * w - vp * 1.9 * w) * d; me.yaw += vy * d; me.pitch += vp * d; } } yield null; } })(this));
  },
  // anda (ou corre) por uma lista de pontos, olhando um pouco adiante no caminho, como quem conhece a casa
  vai(pts, o = {}) {
    const { me } = this, P = [[me.x, me.z], ...pts], C = [0]; for (let i = 1; i < P.length; i++) C.push(C[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const L = C.at(-1), frente = o.frente || (o.corre ? 1.25 : 0.95); let s = 0, fim = false; const tok = (this.tvai = {}); this.mira = { w: o.w || 7, pitch: o.pitch || 0, yaw: me.yaw };
    const em = (q) => { let i = 1; while (i < P.length - 1 && C[i] < q) i++; const k = (q - C[i - 1]) / Math.max(1e-6, C[i] - C[i - 1]); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * k, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * k]; };
    this.fundo((function* (h) { for (;;) { if (h.tvai !== tok) return; let m = 9e9, b = s; for (let q = s; q < Math.min(L, s + 1.6); q += 0.04) { const e = em(q), d = Math.hypot(e[0] - me.x, e[1] - me.z); if (d < m) { m = d; b = q; } } s = b; if (s > L - (o.corre ? 0.3 : 0.14) || o.para?.()) { fim = true; break; } let e = em(s + frente); if (s + frente > L) { const [u, v] = [P.at(-2), P.at(-1)], n = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1, q = s + frente - L; e = [v[0] + ((v[0] - u[0]) / n) * q, v[1] + ((v[1] - u[1]) / n) * q]; } const a = Math.atan2(-(e[0] - me.x), -(e[1] - me.z)), erro = Math.abs(volta(a - me.yaw)); if (h.mira && !h.mira.at) h.mira.yaw = a; tecla('KeyW', erro < 1.15); tecla('ShiftLeft', !!o.corre && erro < 0.8); yield null; } if (!o.segue) { tecla('KeyW', 0); tecla('ShiftLeft', 0); } })(this)); return this.ate(() => fim, o.lim || 12);
  },
  // ------------------------------------------------------------ primeira parte: como tudo começou
  async t_casa() {
    const { fx } = this; this.filme(5); this.luzes(null); fx.fade(1); this.plano([-5.4, 1.5, 21.4], [7.5, 3.3, 10], [-3.0, 1.85, 19.7], [8, 3.2, 10], 6.6, 46); this.mus('caixinha', 0.17); fx.unfade(2.2); await this.w(1.5); await this.fala('pr1'); await this.w(0.5);
  },
  async t_sofa() {
    const { nor: A, hom: E } = this; this.filme(); this.tv(1); A.p.assento = E.p.assento = 0.53; A.p.curva = -0.12; E.p.curva = -0.2; A.por(3.37, 0, 8.2, -PI / 2).faz('sit', 'triste'); E.por(3.37, 0, 9.0, -PI / 2).faz('sit', 'neutro'); A.encara = E.encara = true; A.olho = { x: 0.6, y: 1, z: 8.6 }; E.olho = { x: 0.6, y: 1.0, z: 8.6 };
    this.lampada(1.9, 1.7, 7.5, 3.4, [1, 0.8, 0.55], 1.1); const tv = this.lampada(1.7, 1.0, 8.7, 2.8, [0.62, 0.76, 1], 0.7); this.fundo((function* (h) { for (;;) { tv.cur = 0.5 + 0.22 * Math.sin(h.t * 7.3) * Math.sin(h.t * 3.1) + 0.16 * Math.sin(h.t * 17); yield null; } })(this));
    this.plano([1.5, 1.2, 9.5], [3.35, 1.0, 8.55], [1.72, 1.2, 9.2], [3.35, 1.02, 8.58], 5, 38); this.fala('pr2'); await this.w(2.0); E.olho = { x: 3.3, y: 1.2, z: 8.2 }; await this.w(0.45); E.face = 'sorriso'; await this.w(1.9);
  },
  tCorredor() { this.extras = []; this.lampada(7.5, 5.4, 4.2, 5.5, [1, 0.74, 0.46], 0.75); this.lampada(8.1, 4.9, 10.4, 3.2, [0.62, 0.72, 1], 0.3); },
  // "Eu me escondia." Ele colado no armário; ela vem pelo corredor sem saber
  async t_esconde() {
    const { hom: E } = this; this.filme(); this.extras = []; this.lampada(7.5, 5.4, 4.2, 5.5, [1, 0.74, 0.46], 0.5); this.tArmario(0.72, [1, 0.8, 0.58]); E.face = 'neutro'; this.plano([8.42, 4.54, 7.74], [6.86, 4.53, 7.66], [8.22, 4.54, 7.73], [6.86, 4.53, 7.68], 1.6, 24); this.vPr3 = this.fala('pr3'); this.sfx('wood2', 8.6, 3, 5.2, 0.5); this.sfx('wood1', 8.4, 3, 6.2, 0.6, { delay: 0.55 }); await this.w(0.6); E.face = 'sorriso'; await this.w(0.8);
  },
  // uma luz que acompanha alguém, como a de um estúdio
  segueLuz(a, d, r, c, k) { const l = this.lampada(a.x + d[0], a.y + d[1], a.z + d[2], r, c, k); this.fundo((function* () { for (;;) { l.x = a.x + d[0]; l.y = a.y + (a.dy || 0) + d[1]; l.z = a.z + d[2]; yield null; } })()); return l; },
  // Ethan dentro do guarda-roupa do corredor, com a porta entreaberta
  tArmario(a, cor, k = 1.3) { const { hom: E } = this; this.armarioAberto = { id: 'h_corredor2', lado: -1, a, dentro: false }; this.lampada(7.95, 4.75, 7.1, 1.7, cor, k); E.por(6.86, 3, 7.72, PI / 2).faz('idle', 'neutro'); E.vol = 0; E.encara = true; E.olho = { x: 8.7, y: 4.5, z: 7.25 }; /* quase de frente: virado para o lado, parecia que o pescoço estava ao contrário */ },
  // "Ela gritava."
  async t_grita() {
    const { nor: A, hom: E, audio } = this; this.filme(); this.tCorredor(); this.lampada(8.25, 4.6, 10.1, 2.0, [0.86, 0.86, 1], 0.6); A.p.segura('copo'); A.por(7.42, 3, 9.2, 0).faz('levacopo', 'neutro'); E.por(7.12, 3, 8.72, 0.2).faz('idle', 'grito'); this.plano([7.62, 4.5, 10.4], [7.38, 4.46, 9.2], [7.55, 4.5, 10.15], [7.38, 4.46, 9.2], 0.9, 32); const ombro = (n) => (v) => { A.p.j['sh' + n].getWorldPosition(v); v.y += 0.03; v.z -= 0.03; return v; }; E.toque = { L: ombro('L'), R: ombro('R'), k: 0, vai: 9 };
    await this.w(0.14); E.p.falando = 0.4; audio.play('impacto', { vol: 0.5 }); this.fx.shake(0.6); await this.w(0.06); A.p.segura(null); this.pula3(A); this.sfx('susto3', A.x, A.y + 1.5, A.z, 0.75, { ref: 3 }); this.grita(A, 'susto3'); await this.w(0.42); E.face = 'riso'; await this.w(0.58);
  },
  // "E a gente ria." Só ele ri
  async t_ri() {
    const { nor: A, hom: E } = this; this.filme(); this.extras = []; this.lampada(7.5, 5.4, 4.2, 5.5, [1, 0.74, 0.46], 0.5); this.lampada(8.7, 4.9, 9.6, 2.6, [1, 0.86, 0.7], 1.0); A.por(7.45, 3, 10.15, PI).faz('cintura', 'brava'); E.p.riDe = 3.5; /* o trecho da gravação em que ele ri de cabeça erguida */ E.por(7.36, 3, 8.72, 0.42).faz('rindo', 'riso'); A.toque = A.cinta(); A.toque.k = 1; A.encara = true; A.olho = { x: 7.36, y: 4.35, z: 8.72 }; this.plano([8.95, 4.5, 9.95], [7.4, 4.34, 9.38], [8.82, 4.5, 9.86], [7.4, 4.36, 9.36], 3, 46); await this.vPr3; await this.w(0.75);
  },
  // o rosto dela, falando sério
  async t_serio() {
    const { nor: A, hom: E } = this; this.filme(); this.extras = []; this.lampada(7.5, 5.3, 4.4, 5.2, [1, 0.74, 0.46], 0.6); this.lampada(8.3, 4.75, 9.0, 2.0, [1, 0.84, 0.68], 0.62); this.lampada(6.95, 5.0, 11.2, 2.0, [0.5, 0.64, 1], 0.6); A.por(7.42, 3, 9.95, PI).faz('posa', 'triste'); E.por(7.3, 3, 8.62, 0).faz('posa', 'sorriso'); E.vol = 0; A.encara = E.encara = true; A.olho = { x: 7.32, y: 4.62, z: 8.62 }; E.olho = { x: 7.42, y: 4.55, z: 9.95 };
    this.plano([7.72, 4.6, 8.5], [7.41, 4.53, 9.95], [7.63, 4.58, 8.78], [7.41, 4.545, 9.95], 4.4, 25); await this.w(0.25); await this.fala('n2c', A); await this.w(0.25);
    this.extras.length = 0; this.lampada(7.5, 5.3, 4.4, 5.2, [1, 0.74, 0.46], 0.6); this.lampada(6.7, 4.8, 9.6, 2.0, [1, 0.84, 0.68], 0.55); this.plano([7.06, 4.62, 9.9], [7.3, 4.6, 8.62], [7.09, 4.62, 9.8], [7.3, 4.6, 8.62], 2, 27); const v = this.fala('n2d', A); await this.w(0.55); E.face = 'neutro'; await this.w(0.85);
    this.extras.length = 0; this.lampada(7.5, 5.3, 4.4, 5.2, [1, 0.74, 0.46], 0.6); this.lampada(8.3, 4.75, 9.0, 2.0, [1, 0.84, 0.68], 0.62); this.lampada(6.95, 5.0, 11.2, 2.0, [0.5, 0.64, 1], 0.6); this.plano([7.6, 4.58, 8.95], [7.41, 4.55, 9.95], [7.57, 4.57, 9.1], [7.41, 4.55, 9.95], 3, 22); await v; A.face = 'brava'; await this.w(0.75);
  },
  // uma noite dessas
  async t_cama() {
    const { nor: A, hom: E, audio, fx } = this; this.filme(); this.luzes([]); const L = this.lampada(2.9, 5.0, 8.7, 5.5, [0.5, 0.64, 1], 1.1), M = this.lampada(2.2, 4.9, 9.9, 1.9, [0.6, 0.74, 1], 1.0); E.por(1.25, 3.52, 9.35, PI / 2).faz('dorme', 'neutro'); E.p.olhosFechados = true; E.p.setLids(1); this.cobreDormindo(E); A.por(1.55, 3, 10.62, PI).faz('idle', 'neutro'); A.encara = true; A.olho = { x: 0.95, y: 4.05, z: 9.2 }; this.plano([3.3, 4.75, 7.9], [1.3, 3.95, 9.9], [2.85, 4.7, 8.2], [1.4, 4.1, 10.2], 5, 44); this.mus('drone', 0.4, { fade: 1.5 }); audio.play('creak2', { vol: 0.35, delay: 0.5 }); await this.w(0.9); await this.fala('pr6'); await this.w(0.2);
    this.mus('sobe', 0.55, { rate: 1.9 }); L.cur = 0.6; M.cur = 0; this.lampada(2.15, 4.8, 9.85, 1.5, [0.7, 0.82, 1], 1.9); this.lampada(0.8, 4.4, 10.1, 1.3, [0.5, 0.62, 1], 0.5); A.faz('posa', 'neutro'); this.plano([1.5, 4.5, 9.6], [1.55, 4.52, 10.6], [1.52, 4.5, 9.98], [1.55, 4.53, 10.6], 4.2, 32); await this.w(0.9); A.olho = { x: 1.52, y: 4.47, z: 9.98 }; await this.w(0.85); A.p.calma = 2.3; A.face = 'sorriso'; await this.w(1.75); fx.fade(1); this.tira('cobertor'); this.mus('braam', 0.9);
  },
  async t_vez() { this.fx.fade(1); await this.w(0.55); await this.fala('b6', null, 0, 1.5); await this.w(0.7); },
  // ------------------------------------------------------------ segunda parte: jogando
  async t_telefone() {
    const { cel, cac: C, audio, fx, me } = this; this.luzes([]); this.jogo(7.4, 0, 4.25, PI, { pitch: -0.06 }); this.lampada(8.3, 2.35, 9.3, 3.4, [0.6, 0.72, 1], 1.35); this.lampada(7.4, 2.4, 5.6, 3, [0.6, 0.7, 1], 0.45); this.lampada(4.6, 1.9, 9.2, 2.6, [0.5, 0.62, 1], 0.5); cel.poe('ligacao', { nome: 'Ash', mal: 1 }); cel.mostra(true); cel.k = 1; this.obj('Descubra de que lugar ela está falando.'); audio.loop('linha', 'linha', 0.1, { fade: 0.2 }); audio.loop('trp', 'tr_pulso', 0.55, { fade: 0.4 }); this.vai([[7.5, 7.6]], { pitch: -0.05 }); await this.w(0.3); const v = this.fala('c2a'); await this.w(2.12);
    // mal ela termina de falar, passa correndo na frente dele com o celular na mão. O som bate no quadro em que ela aparece
    C.por(10.9, 0, 9.42, -PI / 2).faz('correFone', 'riso'); C.p.segura('fone'); C.vol = 1.5; C.trilha([[8.0, 9.3], [5.0, 9.15]], { vel: 6.3, anim: 'correFone', ja: 1 }).catch(() => {}); this.segueLuz(C, [-0.72, 1.25, -0.35], 1.2, [0.66, 0.82, 1], 1.1); this.segueLuz(C, [0.3, 1.6, -1.2], 1.9, [0.5, 0.64, 1], 0.7); await this.ate(() => this.veAtor(C, 0.5, 9), 0.5); audio.play('jumpscare2', { vol: 1.1 }); fx.shake(1.3); fx.hit(0.45); this.tvai = null; this.piloto?.(); this.piloto = this.mira = null; tecla('KeyW', 0);
    // o susto joga ele para trás: larga o celular, recua e cai sentado, sem tirar os olhos dela
    const bate = this.caiDeSusto(C, { x: 6.9, y: 0.62, z: 9.6 }); cel.k = Math.min(cel.k, 0.6); cel.mostra(false); this.sfx('pano', me.x, 1, me.z, 0.7); audio.play('arfada', { vol: 1.1, delay: 0.05 }); const chao = this.lampada(me.x + 0.42, 0.14, me.z + 0.3, 0.9, [0.62, 0.8, 1], 0); await bate; chao.cur = 0.9; this.sfx('wood4', me.x + 0.4, 0.1, me.z + 0.3, 1.1, { rate: 1.5 });
    await this.ate(() => C.chegou || C.x < 5.3, 1.5); C.some(); this.sfx('ri2', 4.2, 1.5, 9.4, 1.3, { ref: 3, livre: 1 }); audio.play('ofego', { vol: 0.9, delay: 0.3 }); await v; await this.w(1.5); audio.end('linha', 0.1);
  },
  async t_corredor() {
    const { cac: C, audio, fx, me } = this; this.luzes([]); this.pancada(0.7); this.jogo(8.05, 3, 11.0, 0, { luz: 1 }); this.obj(''); this.lampada(7.8, 5.2, 2.4, 3.0, [0.5, 0.62, 1], 0.3); C.por(7.75, 3, 2.6, PI).faz('idle', 'neutro'); C.p.segura('faca'); this.vai([[7.95, 7.6]], { pitch: -0.03 }); await this.w(1.45); C.virar(me.x, me.z); C.encara = true; audio.play('sting2', { vol: 0.7 }); await this.w(0.7); C.face = 'grito'; const g = audio.play('tr_grito2', { vol: 1 }); fx.shake(0.7); await this.w(0.12); C.trilha([[7.95, 6.4]], { vel: 5.6, anim: 'correFaca' }); await this.ate(() => C.z > me.z - 2.3, 2); fx.fade(1); this.mus('braam', 0.8); g?.stop(0.5); await this.w(0.7); /* a tela apaga antes de ela chegar nele */
  },
  async t_quadro() {
    this.feitoT = 0; this.luzes(null); this.energia(false); this.E.cap = 5; this.jogo(11.0, -3, 4.75, PI / 2, { luz: 1, pitch: -0.12 }); this.obj('Ligue a luz no quadro do porão, na sala da caldeira.'); this.mira.at = { x: 9.72, y: -1.55, z: 4.6 }; tecla('KeyW', 1); await this.w(0.32); tecla('KeyW', 0); await this.w(0.75); this.usar('geral'); this.feitoT = 1; this.fx.shake(0.2); this.obj(''); await this.w(1.25);
  },
  async t_armario() {
    const { cac: C, me, audio, fx, world } = this; this.luzes([]); this.pancada(0.7); this.jogo(6.15, 3, 9.0, PI / 2, { luz: 1 }); this.lampada(3.4, 5.1, 9.0, 4.4, [0.55, 0.68, 1], 0.8); this.obj('Esconda-se antes que ela termine de contar.'); this.fala('ct8', { x: 7.4, y: 4.4, z: 7.6 }); await this.vai([[5.75, 9.1], [5.4, 9.7], [5.4, 10.75]], { corre: 1, w: 9 }); this.mira = { at: { x: 5.4, y: 4.3, z: 11.7 }, w: 10 }; await this.w(0.15); this.fala('ct9', { x: 7.0, y: 4.4, z: 8.4 }); await this.w(0.3); this.usar('hide:h_quarto'); this.obj(''); await this.ate(() => !me.entra, 3); me.light = false; audio.loop('trp', 'tr_pulso', 0.14, { fade: 0.5 }); this.fala('ct10', { x: 7.2, y: 4.4, z: 8 }); this.mira = { yaw: 0.05, pitch: -0.03, w: 5 }; await this.w(1.0); audio.play('ofego', { vol: 0.55 }); await this.w(0.9);
    const luz = (...l) => { this.extras.length = 0; for (const q of l) this.lampada(...q); }, azul = [0.55, 0.68, 1];
    // do corredor: ela chega, põe a mão na maçaneta, gira e empurra a porta devagar
    this.filme(5); world.setDoor('quarto', false, 'now'); luz([7.9, 4.9, 9.9, 2.1, [0.7, 0.8, 1], 1.3], [7.35, 4.5, 8.25, 1.4, [0.66, 0.78, 1], 1.0], [6.82, 4.35, 8.5, 0.8, [0.8, 0.86, 1], 0.9], [3.6, 4.7, 8.2, 3.2, azul, 1.0]); C.vol = 0.5; C.livre = false; C.p.segura(null); C.por(7.62, 3, 8.86, -PI / 2).faz('andaFaca', 'neutro'); C.encara = true; C.olho = { x: 6.5, y: 4.2, z: 8.7 }; C.trilha([[7.06, 8.88]], { vel: 0.62, anim: 'andaFaca', fim: 'posa', ja: 1 }).catch(() => {}); this.plano([7.86, 4.36, 8.02], [6.72, 4.14, 8.78], [7.7, 4.32, 8.1], [6.62, 4.1, 8.74], 2.6, 44); this.mus('drone', 0.4, { fade: 1 });
    await this.w(0.5); C.toque = C.naMacaneta('quarto', 'R'); await this.w(0.5); this.sfx('chave_gira', 6.5, 4, 8.65, 0.5, { ref: 2, rate: 0.9 }); await this.w(0.22); this.sfx('creak2', 6.5, 4.2, 9, 1.2, { ref: 4, rate: 0.85 }); world.setDoor('quarto', true, 0.24, { x: 8, z: 9 }); { const q = world.doors.quarto, m = C.toque; this.fundo((function* () { while (q.cur < 0.52) yield null; if (C.toque === m) Object.assign(m, { solta: 1, vai: 2.2 }); })()); } /* empurra até a metade e larga */ C.trilha([[6.84, 8.95]], { vel: 0.3, anim: 'andaFaca', fim: 'posa' }).catch(() => {}); await this.w(0.75);
    // de dentro: a porta vem abrindo com a mão dela na maçaneta, e ela espia um canto, depois o outro
    luz([5.5, 4.72, 8.5, 1.8, [0.7, 0.8, 1], 1.7], [7.7, 5.1, 9.4, 2.6, [0.62, 0.76, 1], 1.2], [1.6, 4.9, 8.4, 3.0, azul, 1.1], [5.2, 5.1, 10.9, 1.8, azul, 0.7]); this.plano([4.1, 4.42, 8.12], [6.5, 4.36, 9.0], [4.3, 4.44, 8.2], [6.42, 4.38, 9.0], 4.4, 36); C.olho = { x: 3.0, y: 4.2, z: 7.4 }; C.trilha([[6.36, 8.95]], { vel: 0.44, anim: 'andaFaca', fim: 'posa' }).catch(() => {}); await this.w(0.95); this.fala('k7', C, 0, 1.5); C.olho = { x: 2.6, y: 4.0, z: 9.8 }; await this.w(1.0); C.olho = { x: 4.6, y: 4.3, z: 11.6 }; await this.w(0.85);
    if (C.toque) C.toque.solta = 1; C.trilha([[5.7, 8.9], [4.9, 8.35]], { vel: 0.85, anim: 'andaFaca', fim: 'andaFaca' }).catch(() => {}); await this.w(0.25); C.olho = { x: 1.6, y: 3.5, z: 9.0 }; await this.w(0.75);
    // embaixo da cama: os pés descalços chegam, ela se abaixa de uma vez, espia rápido e já volta
    luz([2.6, 4.3, 7.2, 2.6, [0.62, 0.75, 1], 1.1], [1.15, 3.32, 8.5, 1.0, [0.66, 0.8, 1], 0.95], [4.2, 4.2, 8.0, 2.2, azul, 0.7]); C.toque = null; C.por(3.1, 3, 7.9, -PI / 2).faz('andaFaca', 'neutro'); C.encara = false; C.olho = null; C.trilha([[1.6, 7.6]], { vel: 1.15, anim: 'andaFaca', fim: 'posa', ja: 1 }).catch(() => {}); this.plano([1.02, 3.13, 9.08], [1.6, 3.26, 7.8], [1.1, 3.13, 9.0], [1.46, 3.31, 7.8], 3.2, 56); await this.w(0.2); this.fala('k4', C, 0, 1.6); await this.ate(() => C.chegou, 3); C.virar(1.6, 9.6); await this.w(0.5);
    C.p.brando = 0.075; C.faz('espreita', 'neutro'); C.encara = true; C.olho = { x: 1.1, y: 3.12, z: 9.0 }; C.toque = { L: (v) => v.set(2.05, 3.05, 7.95), R: (v) => v.set(1.1, 3.05, 8.0), k: 0, vai: 6, dedos: 0.15, cot: [1, 0.25, -0.3] }; this.sfx('pano', 1.6, 3.5, 7.9, 0.8); this.sfx('wood3', 1.6, 3, 8.1, 0.9, { delay: 0.12 }); await this.w(0.5); C.olho = { x: 0.5, y: 3.1, z: 9.2 }; await this.w(0.34); C.olho = { x: 2.0, y: 3.1, z: 9.3 }; await this.w(0.42);
    // nada. E então um barulhinho dentro do guarda-roupa
    audio.loop('trp', 'tr_pulso', 0.03, { fade: 0.2 }); this.sfx('creak1', 5.4, 4.2, 11.5, 0.9, { ref: 4, rate: 1.25, livre: 1 }); await this.w(0.22); C.olho = { x: 5.4, y: 3.9, z: 11.6 }; await this.w(0.5);
    // ela se levanta olhando para o armário
    luz([3.9, 4.75, 9.3, 1.9, [0.7, 0.82, 1], 2.1], [1.6, 4.9, 7.2, 2.4, azul, 1.5]); C.p.brando = 0; C.toque = null; C.dy = 0; C.por(2.95, 3, 8.35, 0.35).faz('crouch', 'neutro'); C.p.segura('faca'); C.encara = true; C.olho = { x: 5.4, y: 4.45, z: 11.6 }; this.plano([4.35, 4.15, 10.35], [2.98, 4.0, 8.35], [4.2, 4.4, 10.1], [3.0, 4.42, 8.4], 2.4, 34); C.p.brando = 0.5; await this.w(0.18); C.anim = 'idle'; this.mus('sobe', 0.5, { rate: 1.5 }); await this.w(0.75); C.virar(5.4, 11.6); await this.w(1.05); C.p.brando = 0;
    // de dentro do armário: ela vem até a fresta
    luz([4.75, 4.75, 11.0, 1.5, [0.7, 0.8, 1], 0.9], [4.6, 5.3, 9.4, 1.8, [0.6, 0.72, 1], 0.5]); this.filma(false); this.mira = { yaw: 0.05, pitch: -0.03, w: 5 }; audio.loop('peito', 'heart', 0.5, { fade: 0.3 }); audio.play('ofego', { vol: 0.85 }); C.por(4.7, 3, 9.5, 0.6).faz('andaFaca', 'neutro'); C.p.segura('faca'); C.encara = true; C.olho = { x: 5.42, y: 4.47, z: 11.7 }; C.trilha([[5.56, 10.5]], { vel: 0.85, anim: 'andaFaca', fim: 'idle', ja: 1 }).catch(() => {}); await this.ate(() => C.chegou, 3); C.virar(5.4, 11.7); await this.w(0.35); C.p.calma = 3; C.face = 'sorriso'; await this.w(0.25); await this.fala('k5', C); await this.w(0.1); fx.fade(1); this.mus('corte', 0.7); audio.end('peito', 0.5); await this.w(0.75); audio.loop('trp', 'tr_pulso', 0.55, { fade: 0.5 });
  },
  // é a vez dela de se esconder: ele segue as palmas até o porão, e da porta só saem as mãos
  async t_palmas() {
    const { audio, fx } = this; this.luzes([]); this.pancada(0.6); audio.loop('trp', 'tr_pulso', 0.1, { fade: 0.5 }); this.lampada(8.9, -0.7, 7.9, 2.6, [0.55, 0.68, 1], 0.55); this.entreabre(); this.jogo(8.85, H.groundY(8.85, 3.6, -0.6), 3.6, PI, { luz: 1, pitch: -0.3 }); this.obj('Siga as palmas.'); const desce = this.vai([[8.85, 7.0], [9.05, 7.8], [10.14, 8.84]], { pitch: -0.16 }); await this.w(0.55);
    const o = { ref: 4, livre: 1, muf: 6500, cauda: 0.9 }; this.sfx('palma1', 10.6, -1.7, 7.6, 4, o); this.sfx('palma2', 10.6, -1.7, 7.6, 4.4, { ...o, delay: 0.56 }); await desce; this.obj(''); audio.loop('trp', 'tr_pulso', 0, { fade: 0.4 });
    // a porta bate e a cena corta ali mesmo. No escuro, só a risada dela
    await this.palmasNaPorta({ corte: 1 }); await this.w(0.3); fx.fade(1); fx.fadeV = 1; audio.end('peito', 0.2); this.mus('braam', 0.55); audio.play('ri2', { vol: 0.5, cauda: 0.8 }); this.escondePorta(); audio.dip(1, 0.3); await this.w(1.25);
  },
  // a menina no fundo do quarto: a mesma cena do jogo
  async t_menina() {
    const { me, audio } = this; audio.loop('trp', 'tr_pulso', 0.28, { fade: 0.4 }); this.luzes([]); this.jogo(7.8, 3, 9.2, -PI / 2, { luz: 0 }); this.mira = null; me.light = false; this.obj(''); this.lampada(7.6, 5.4, 6.0, 4, [0.5, 0.62, 1], 0.28); await this.portaDaMenina(); this.mus('braam', 1); this.caixa?.stop(1.4); await this.w(0.75); this.api.fov(74); this.forca = null; audio.dip(1);
  },
  // ------------------------------------------------------------ terceira parte: agora é ela quem brinca
  async t_policia() {
    const { cac: C, hom: E, audio, fx } = this; this.filme(5); this.nomes = true; audio.end('trp', 0.3); fx.fade(1); this.luzes([]); this.mus('drone', 0.55, { fade: 1 }); const brilho = this.lampada(7.72, 1.72, 9.55, 1.1, [0.62, 0.8, 1], 0.75); this.lampada(8.9, 1.9, 10.3, 2.2, [0.55, 0.66, 1], 0.42); this.lampada(7.4, 2.3, 7.4, 2.4, [0.45, 0.55, 0.9], 0.4); this.lampada(8.0, 2.4, 3.2, 3.2, [0.5, 0.62, 1], 0.24); E.por(8.0, 0, 9.3, 0.12).faz('aoFone', 'triste'); E.p.segura('fone'); E.encara = true; E.olho = { x: 8.75, y: 1.45, z: 12.2 }; E.vol = 0; this.plano([8.42, 1.62, 10.75], [8.02, 1.58, 9.2], [8.34, 1.61, 10.5], [8.02, 1.58, 9.2], 9, 34); fx.unfade(0.5); audio.loop('linha', 'linha', 0.12, { fade: 0.2 });
    await this.w(0.6); await this.fala('po8'); await this.w(0.1); await this.fala('po9', E); await this.w(0.3); await this.fala('po10'); E.olho = { x: 8.3, y: 1.6, z: 12 }; E.face = 'confuso'; await this.w(0.75); await this.fala('po11', E); await this.w(0.2); E.face = 'confuso'; await this.interfere(brilho);
    // ela desce a escada atrás dele, falando no telefone
    C.por(8.85, 1.3, 5.05, 0.05).faz('aoFone', 'neutro'); C.p.segura('fone'); C.vol = 0.5; C.encara = true; C.olho = { x: 8.1, y: 1.6, z: 9.3 }; this.extras = []; this.lampada(7.75, 1.72, 9.75, 1.0, [0.62, 0.8, 1], 0.55); this.lampada(8.35, 2.5, 7.2, 2.3, [0.62, 0.78, 1], 1.1); this.lampada(9.0, 3.6, 4.4, 2.4, [0.5, 0.64, 1], 0.8); E.face = 'confuso'; E.faz('aoFone'); E.olho = { x: 7.85, y: 1.56, z: 12 };
    this.plano([8.36, 1.6, 10.5], [8.42, 1.62, 7.0], [8.38, 1.58, 10.42], [8.46, 1.56, 7.0], 4.5, 27); C.trilha([[8.8, 7.0]], { vel: 0.62, anim: 'aoFone', fim: 'aoFone', ja: 1 }); this.mus('sobe', 0.6, { rate: 1.45 }); await this.w(1.75); const v = this.fala('po12', C, 0, 1.3); await this.w(0.55); E.face = 'susto'; E.olho = { x: 7.95, y: 1.6, z: 12 }; await v; C.face = 'sorriso'; await this.w(0.6);
  },
  // cortes rápidos, cada vez mais curtos
  async t_cortes() {
    const { cac: C, nor: A, hom: E, audio } = this; this.filme(5); this.luzes([]); this.mus('sobe', 0.5); audio.loop('trc', audio.buf.tr_medo ? 'tr_medo' : 'chase', audio.buf.tr_medo ? 4.2 : 0.42, { fade: 0.08 }); audio.play('heart', { vol: 0.8 }); const B = H.BOARD, nova = (v = 0.8) => { this.tLimpa(); this.filme(5); this.pancada(v); };
    // de quatro pelo corredor de cima
    nova(); this.lampada(7.8, 5.2, 2.6, 2.6, [0.5, 0.64, 1], 0.7); C.por(7.95, 3, 3.6, 0).faz('quatro', 'grito'); this.segueLuz(C, [-0.7, 1.05, 1.1], 2.0, [0.66, 0.78, 1], 1.2); C.trilha([[7.8, 9.0]], { vel: 4.5, anim: 'quatro', ja: 1 }); this.plano([8.3, 3.42, 9.3], [7.85, 3.5, 5], [8.2, 3.38, 9.1], [7.85, 3.45, 6.5], 1, 40); await this.w(1.1);
    // os dois correndo
    nova(); this.lampada(8.0, 2.4, 3.6, 2.6, [0.5, 0.64, 1], 0.7); E.por(7.85, 0, 6.4, 0).faz('run', 'susto'); this.segueLuz(E, [0.7, 1.6, 0.9], 2.1, [0.68, 0.8, 1], 1.1); E.trilha([[8.0, 11.5]], { vel: 4.2, anim: 'run', ja: 1 }); C.por(7.5, 0, 4.9, 0).faz('correFaca', 'grito'); this.segueLuz(C, [-0.6, 1.7, 0.9], 2.0, [0.6, 0.74, 1], 1.1); C.p.segura('faca'); C.trilha([[7.5, 11.0]], { vel: 4.5, anim: 'correFaca', ja: 1 }); this.plano([6.98, 1.5, 11.7], [7.75, 1.3, 7.5], [6.98, 1.48, 11.7], [7.8, 1.28, 9], 1.0, 44); await this.w(1.05);
    // a faca
    nova(); C.por(7.6, 0, 7.4, 0).faz('andaFaca', 'neutro'); this.segueLuz(C, [-0.75, 1.15, 0.75], 1.5, [0.78, 0.87, 1], 1.1); this.lampada(8.6, 2.2, 6.4, 2.4, [0.5, 0.64, 1], 0.8); C.p.segura('faca'); C.trilha([[7.6, 9.8]], { vel: 0.95, anim: 'andaFaca', ja: 1 }); this.plano([6.85, 0.98, 8.5], [7.4, 0.88, 7.7], [6.85, 0.98, 9.15], [7.4, 0.88, 8.4], 0.9, 34); await this.w(0.85);
    // ele escondido no armário, prendendo a respiração. No corte seguinte a luz chega ao fundo, e ela está lá dentro, atrás dele
    const dentro = (a, k, z = 7.86) => { this.tArmario(a, [0.62, 0.74, 1], 0); this.armarioAberto.lado = 0; this.extras.length = 0; this.lampada(8.1, 4.95, 8.05, 1.6, [0.62, 0.74, 1], k); E.por(7.0, 3, z, PI / 2).faz('posa', 'susto'); E.olho = { x: 9, y: 4.5, z: 7.72 }; };
    nova(); dentro(0.74, 1.1, 7.72); this.plano([8.34, 4.55, 7.72], [6.95, 4.53, 7.72], [8.2, 4.55, 7.72], [6.95, 4.53, 7.72], 1.2, 19); audio.play('arfada', { vol: 0.7 }); await this.w(0.95);
    nova(0.5); dentro(1, 0.8); C.livre = true; C.por(6.8, 3, 7.5, PI / 2).faz('posa', 'sorriso'); C.vol = 0; C.encara = true; C.olho = { x: 7.06, y: 4.55, z: 7.84 }; const ld = this.lampada(7.34, 4.66, 7.42, 0.72, [0.72, 0.84, 1], 0); this.murcha((k) => { ld.cur = 1.3 * k; }, 0.55); this.plano([7.9, 4.55, 7.7], [6.9, 4.53, 7.68], [7.78, 4.55, 7.69], [6.9, 4.53, 7.67], 1.5, 34); await this.w(0.7); C.olho = { x: 8.4, y: 4.55, z: 7.7 }; C.face = 'riso'; await this.w(0.65);
    // o ritual no sótão
    nova(); C.por(B.x, 6, B.z - 0.95, 0).faz('ajoelhada', 'sorriso'); C.encara = true; this.plano([B.x - 0.85, 6.52, B.z + 0.5], [B.x + 0.02, 6.98, B.z - 0.8], [B.x - 0.72, 6.55, B.z + 0.34], [B.x + 0.02, 7.0, B.z - 0.8], 0.7, 44); await this.w(0.62);
    // os rostos
    nova(); this.lampada(8.35, 1.75, 10.0, 1.6, [1, 0.8, 0.62], 0.8); A.por(8.0, 0, 9.3, 0).faz('assustada', 'susto'); this.plano([8.12, 1.55, 10.15], [8, 1.53, 9.3], [8.1, 1.55, 10.05], [8, 1.53, 9.3], 0.5, 28); await this.w(0.42);
    nova(); this.lampada(7.6, 1.75, 10.0, 1.6, [0.62, 0.74, 1], 0.85); E.por(8.0, 0, 9.3, 0).faz('idle', 'grito'); this.plano([8.1, 1.62, 10.2], [8, 1.6, 9.3], [8.08, 1.62, 10.1], [8, 1.6, 9.3], 0.4, 30); await this.w(0.34);
    nova(1); this.lampada(8.3, 1.45, 9.95, 1.4, [0.62, 0.74, 1], 0.9); C.por(8.0, 0, 9.3, 0).faz('idle', 'riso'); this.plano([8.04, 1.55, 9.95], [8, 1.54, 9.3], [8.02, 1.55, 9.75], [8, 1.54, 9.3], 0.4, 32); audio.end('trc', 0.35); audio.play('gargalhada', { vol: 0.8, cauda: 0.9 }); await this.w(0.62); this.fx.fade(1); this.fx.fadeV = 1; /* a tela apaga e a risada continua até o fim, sumindo no eco */ await this.w(3.1);
  },
  // o rosto dela no escuro
  async t_agora() {
    const { cac: C, fx } = this; this.filme(5); this.luzes([]); const l = this.lampada(8.55, 1.7, 9.85, 1.5, [0.66, 0.78, 1], 0); C.por(8.0, 0, 9.3, 0).faz('idle', 'neutro'); C.encara = true; C.olho = null; this.plano([8.1, 1.56, 10.3], [8.0, 1.545, 9.3], [8.06, 1.555, 10.02], [8.0, 1.545, 9.3], 5, 26); fx.unfade(0.3); this.murcha((k) => { l.cur = 0.75 * k; }, 1.3); await this.w(1.5); await this.fala('b6', C); C.face = 'riso'; await this.w(0.6); l.cur = 0; fx.fade(1); fx.fadeV = 1; await this.w(0.15);
  },
  async t_titulo() { this.fx.fade(1); this.mus('fim', 1); await this.w(0.75); this.tTitulo = { t: this.t }; await this.w(4.9); this.tTitulo = null; await this.w(0.7); },
  // depois do nome, uma última coisa
  async t_fim() {
    const { cac: C, audio, fx } = this; await this.w(0.2); await this.fala('u3'); await this.w(0.25); this.filme(5); this.luzes([]); this.lampada(8.35, 1.35, 9.9, 1.3, [0.66, 0.78, 1], 1); C.por(8.0, 0, 9.35, 0).faz('idle', 'grito'); C.encara = true; this.plano([8.02, 1.55, 9.98], [8, 1.55, 9.35], [8.0, 1.55, 9.72], [8, 1.55, 9.35], 0.3, 40); fx.fadeV = 0; fx.fade(0); fx.fadeTarget = 0; audio.play('jumpscare', { vol: 1 }); const g = audio.play('tr_grito1', { vol: 0.8 }); fx.shake(1); await this.w(0.42); g?.stop(0.5); fx.fade(1); fx.fadeV = 1; await this.w(1.6);
  },
};

// ------------------------------------------------------------ o que vai por cima da imagem: faixas de cinema, legendas, ação da tecla e o nome do jogo
const $ = (s) => document.querySelector(s), LETRA = 'Fell, Georgia, serif', CORPO = 'Barlow, sans-serif';
export class Tela {
  constructor(h, menu) { this.h = h; this.menu = menu; this.faixa = 1; this.lt = ''; this.la = 0; this.ot = ''; this.oa = 0; this.aa = 0; this.at = ''; menu.falha = 0; menu.g = 0; menu.t = 0; menu.piscar = 9; }
  quebra(g, t, larg) { const l = []; let a = ''; for (const p of t.split(' ')) { const q = a ? a + ' ' + p : p; if (a && g.measureText(q).width > larg) { l.push(a); a = p; } else a = q; } l.push(a); if (l.length === 2) { const ps = t.split(' '); let m = null; for (let i = 1; i < ps.length; i++) { const u = ps.slice(0, i).join(' '), v = ps.slice(i).join(' '), w = Math.max(g.measureText(u).width, g.measureText(v).width); if (!m || w < m[0]) m = [w, u, v]; } return [m[1], m[2]]; } return l; }
  pinta(g, W, H, dt) {
    const { h } = this, cine = h.S.mode === 'cine' || h.tTitulo, u = H / 1080, ap = (v, a, s) => v + clamp(a - v, -dt / s, dt / s); this.faixa = ap(this.faixa, cine ? 1 : 0, 0.0001); const b = Math.round(((H - W / 2.39) / 2) * this.faixa); g.save(); g.fillStyle = '#000'; if (b > 0) { g.fillRect(0, 0, W, b); g.fillRect(0, H - b, W, b); }
    const sombra = (k) => { g.shadowColor = 'rgba(0,0,0,.95)'; g.shadowBlur = k * u; g.shadowOffsetY = 1.5 * u; }; g.textBaseline = 'alphabetic'; g.letterSpacing = '0px';
    // legenda
    const L = $('#legenda'), quem = L.querySelector('b')?.textContent || '', t = L.textContent.slice(quem.length), cor = L.className === 'qO' ? '#d9705f' : L.className === 'qA' ? '#9fb8c4' : '#c9b98f'; if (t) { this.lt = t; this.lq = quem; this.lc = cor; } this.la = ap(this.la, t ? 1 : 0, 0.12);
    if (this.la > 0.01 && this.lt) { g.globalAlpha = this.la; g.font = `400 ${40 * u}px ${CORPO}`; const nome = h.nomes && this.lq, fn = `600 ${40 * u}px ${CORPO}`, fc = g.font; let wn = 0; if (nome) { g.font = fn; wn = g.measureText(nome).width + 18 * u; g.font = fc; } const ls = this.quebra(g, this.lt, W * 0.6 - wn), y0 = H - 178 * u - (ls.length - 1) * 50 * u; sombra(9); ls.forEach((l, i) => { const n = nome && !i, x = W / 2 + (n ? wn / 2 : 0), y = y0 + i * 50 * u; if (n) { const a = x - g.measureText(l).width / 2 - wn; g.font = fn; g.textAlign = 'left'; g.fillStyle = this.lc; for (let q = 0; q < 2; q++) g.fillText(nome, a, y); g.font = fc; } g.textAlign = 'center'; g.fillStyle = '#f0ebe0'; for (let q = 0; q < 2; q++) g.fillText(l, x, y); }); }
    // objetivo e tecla, só no trecho jogado
    if (!cine) {
      const o = $('#objetivo').textContent; if (o !== this.ot) { this.oa = ap(this.oa, 0, 0.15); if (this.oa <= 0) this.ot = o; } else this.oa = ap(this.oa, o ? 1 : 0, 0.3); if (this.ot && this.oa > 0.01) { g.globalAlpha = this.oa; g.textAlign = 'left'; g.font = `400 ${31 * u}px ${LETRA}`; g.fillStyle = '#e9e2d2'; sombra(8); this.quebra(g, this.ot, 560 * u).forEach((l, i) => { g.fillText(l, 48 * u, (74 + i * 40) * u); g.fillText(l, 48 * u, (74 + i * 40) * u); }); }
      const A = $('#acao'), on = A.classList.contains('on') && !h.me.hide && !(h.feitoT && !h.objTxt) && !h.me.preso && h.fx.fadeV < 0.5; if (on) this.at = A.lastElementChild.textContent; this.aa = ap(this.aa, on ? 1 : 0, 0.12); if (this.aa > 0.01) { g.globalAlpha = this.aa; g.font = `400 ${29 * u}px ${CORPO}`; g.textAlign = 'left'; const w = g.measureText(this.at).width, k = 40 * u, x = W / 2 - (w + k + 14 * u) / 2, y = H * 0.57; sombra(6); g.strokeStyle = '#e9e2d2'; g.lineWidth = 2 * u; g.beginPath(); g.roundRect(x, y - 29 * u, k, k, 6 * u); g.stroke(); g.fillStyle = '#e9e2d2'; g.textAlign = 'center'; g.fillText('E', x + k / 2, y); g.textAlign = 'left'; g.fillText(this.at, x + k + 14 * u, y); }
      if (h.fx.fadeV < 0.5 && !h.me.preso) { g.globalAlpha = 0.75; g.shadowBlur = 4 * u; g.fillStyle = '#e9e2d2'; g.beginPath(); g.arc(W / 2, H / 2, 2.6 * u, 0, 7); g.fill(); }
    } else { this.oa = 0; this.ot = ''; this.aa = 0; }
    // o nome: aparece com a pancada, o olho abre depois, procura e encara
    if (h.tTitulo) {
      const m = this.menu, s = h.t - h.tTitulo.t; m.t += dt; g.shadowColor = 'transparent'; g.globalAlpha = 1; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); const olha = s < 1.6 ? [-1, 0.2] : s < 2.35 ? [1, 0.1] : [0, 0]; m.box = { left: 0, top: 0, width: m.c.width, height: m.c.height }; m.bt = 9; m.rato = [m.olhoX + olha[0] * 400, m.olhoY + olha[1] * 400]; m.piscar = s < 0.95 ? -0.08 : s < 1.03 ? -0.08 - (s - 0.95) : s > 2.3 && s < 2.44 ? -(s - 2.3) - 0.01 : 9; m.g = s > 2.42 ? 1 : 0; m.falha = s < 0.16 ? 0.7 : s > 4.72 ? 0.8 : (s > 2.36 && s < 2.46 ? 0.35 : 0); m.pinta(dt);
      const k = 1 + s * 0.012, w = W * 0.52 * k, hh = (w * m.c.height) / m.c.width; g.globalAlpha = clamp(s / 0.05, 0, 1) * clamp((4.9 - s) / 0.12, 0, 1); g.drawImage(m.c, (W - w) / 2, H * 0.44 - hh / 2, w, hh); if (s > 2.9) { g.globalAlpha *= clamp((s - 2.9) / 0.5, 0, 1); g.font = `italic 400 ${42 * u}px ${LETRA}`; g.letterSpacing = `${3 * u}px`; g.textAlign = 'center'; g.fillStyle = '#b9ae97'; g.fillText(this.fecho || tr('Em breve'), W / 2, H * 0.755); g.letterSpacing = '0px'; }
    }
    g.restore();
  }
}

// prepara a história para rodar só o trailer
export function prepara(hist, menu, so) {
  Object.assign(hist, TRAILER); hist.salva = () => {}; hist.roda = async function () { const tok = (this.tok = {}); try { await this.audio.ready; await this.audio.rh; if (tok === this.tok) await this.trailer(so); } catch (e) { if (e?.constructor?.name !== 'Parou') console.error(e); } }; hist.tela = new Tela(hist, menu); return hist.tela;
}
// assistir no navegador, em /?trailer
export function assiste({ hist, menu, sair }) {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'forte'; b.id = 'vetrailer'; const nome = () => { b.textContent = tr('Assistir ao trailer'); }; nome(); aoMudar(nome); document.body.append(b);
  b.onclick = () => {
    b.remove(); const T = prepara(hist, menu), c = document.createElement('canvas'), g = c.getContext('2d'); c.id = 'telatrailer'; document.body.append(c); document.body.classList.add('trailer'); dispatchEvent(new Event('resize')); if (menu.on) menu.sai(); hist.inicia(hist.noCapitulo(1)); let a = performance.now(), chega = false;
    // quem assiste não joga: mouse e teclado ficam de fora, e Esc termina
    for (const n of ['keydown', 'keyup', 'mousedown', 'mousemove', 'click']) addEventListener(n, (e) => { if (!e.isTrusted) return; if (e.code === 'Escape') chega = true; e.stopImmediatePropagation(); }, true);
    const passo = (t) => { if (chega || hist.trailerFim || !hist.on) { c.remove(); document.body.classList.remove('trailer'); history.replaceState(null, '', '/'); sair(); location.reload(); return; } const alt = Math.round(Math.min(innerHeight, (innerWidth * 9) / 16)); if (c.width !== innerWidth || c.height !== alt) { c.width = innerWidth; c.height = alt; } g.clearRect(0, 0, c.width, c.height); T.pinta(g, c.width, c.height, Math.min(0.05, (t - a) / 1000)); a = t; requestAnimationFrame(passo); }; requestAnimationFrame(passo);
  };
}

// As três primeiras noites: Ethan assusta Ashley. Em todas vale a mesma regra: ela só aparece quando ele já está no lugar certo,
// ele não consegue sair antes da hora, e o E vem com um relógio em volta. Se o tempo acaba, ele assusta do mesmo jeito.
import * as H from '../shared/house.js';
import { tr } from './i18n.js';
import { QUADRO } from './roteiro.js';
import { cobertor3D } from './objetos.js';
import { croissant3D } from './comer.js';
import { meiaVolta } from './corpo3.js';
import { FASES } from './cama.js';
import { ELA, BOCEJO } from './acordar.js';

const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), suave = (x, y, t) => { const k = clamp((t - x) / (y - x), 0, 1); return k * k * (3 - 2 * k); };
const ARMARIO = { x: 13.0, y: -1.7, z: 9.2 }, GUARDA = { x: 6.95, y: 4.2, z: 7.75 }, VEM = 5.8, FOI = 8.5; /* o trecho do corredor em que dá para assustar: de quando ela aparece pelas ripas do armário até já ter passado por ele */

export const NOITES = {
  // ------------------------------------------------------------ o que as três noites têm em comum
  // até onde Ethan pode ir enquanto a cena espera por ele. aviso = o que ele pensa quando tenta passar
  prende(f, aviso) { this.limite = f; this.avisoLimite = aviso; },
  barrado() { if (this.avisoLimite && this.t > (this.tb || 0)) { this.tb = this.t + 4.5; this.api.warn(this.avisoLimite, 4); } },
  // no começo, só estas portas abrem para quem joga. Ashley passa por todas
  soPortas(...ids) { this.fechadas = new Set(H.DOORS.map((d) => d.id).filter((id) => !ids.includes(id))); },
  // ele desceu o primeiro degrau: para, dá meia-volta e sobe sozinho, falando consigo mesmo. No topo, virado para onde interessa, quem joga volta a mandar. Se insistir, a fala muda
  voltaDaEscada(falas, olha) {
    const { me } = this; let vale = true, n = 0; const x = 8.6, z = 1.85, gira = (f, a, s) => { const de = f.yaw, d = Math.atan2(Math.sin(a - de), Math.cos(a - de)); return this.aos(s, (k) => { f.yaw = de + d * k * k * (3 - 2 * k); }); };
    (async () => {
      for (;;) {
        await this.ate(() => !vale || (me.y < 2.74 && !me.preso && !me.hide)); if (!vale) return;
        me.preso = true; me.crouch = false; const f = (this.forca = { yaw: me.yaw, pitch: me.pitch, k: 24 }), p = me.pitch, disse = this.fala(falas[n++ % falas.length]); this.fundo((function* (h) { const t = h.t; while (h.forca === f && h.t - t < 1) { f.pitch = p + (-0.06 - p) * suave(0, 1, h.t - t); yield null; } })(this));
        await this.w(0.3); await gira(f, 0, 1.05); const sobe = this.levaEu(x, z, 1.15); await this.ate(() => me.z < 2.45, 6); await gira(f, Math.atan2(x - olha.x, z - olha.z), 0.95); await sobe; await this.w(0.1); this.forca = null; me.preso = false; await disse;
      }
    })().catch(() => {});
    return () => { vale = false; };
  },
  get relogio() { const p = this.prazo; return p ? clamp(p.falta ? p.falta() : 1 - (this.t - p.t0) / p.s, 0, 1) : null; },
  // o E com o relógio em volta. O coração dele acelera conforme o círculo se fecha. falta: quanto resta (1 a 0) quando quem manda no relógio é a cena, e não o tempo
  async aperte(s = 6, falta) {
    const p = (this.prazo = { t0: this.t, s, falta }); this.feito.susto = false; this.susto = () => true; this.fundo((function* (h) { while (h.prazo === p) { yield 0.32 + 0.62 * h.relogio; if (h.prazo === p) h.audio.play('heart', { vol: 0.55 + 0.45 * (1 - h.relogio) }); } })(this));
    let foi = false; await this.ate(() => (foi = !!this.feito.susto) || falta?.() <= 0, s); this.prazo = this.susto = null; this.feito.susto = false; return foi;
  },
  // Ethan acompanha alguém com os olhos; quando perde de vista, fica olhando para o último lugar
  acompanha(A, k = 4, alt = 1.42) { const u = (this.forca = { x: A.x, y: A.y + alt, z: A.z, k }); const { me } = this; let px = me.x, pz = me.z; this.fundo((function* (h) { while (h.forca === u) { const vx = me.x - px, vz = me.z - pz, v = Math.hypot(vx, vz); px = me.x; pz = me.z; if (h.aVista(A)) { u.x = A.x; u.y = A.y + alt; u.z = A.z; } else if (v > 0.008) { u.x = me.x + (vx / v) * 3; u.y = me.y + 1.45; u.z = me.z + (vz / v) * 3; } yield null; } })(this)); return u; },
  // dentro do armário, os olhos dele vão com ela
  espia(A) { const e = this.me.hide, c = e.cx ?? e.x, d = e.cz ?? e.z; this.forca = { x: 0, y: 0, z: 0, k: 2.6, get yaw() { return Math.atan2(c - A.x, d - A.z); }, get pitch() { return Math.atan2(A.y + 1.35 - e.l * 3 - e.y, Math.hypot(A.x - c, A.z - d)); } }; },
  // com o pulo do susto, ela se afasta de quem a assustou até sobrar este espaço entre os dois
  recua(A, folga) {
    this.fundo((function* (h) { yield 0.22; const { me } = h, x0 = A.x, z0 = A.z, dx = x0 - me.x, dz = z0 - me.z, L = Math.hypot(dx, dz) || 1, m = clamp(folga - L, 0.12, 0.6), [x1, z1] = H.collide(x0 + (dx / L) * m, z0 + (dz / L) * m, A.y, 0.26, h.world.isOpen), t0 = h.t; for (;;) { const k = Math.min(1, (h.t - t0) / 0.34), s = k * (2 - k); A.x = x0 + (x1 - x0) * s; A.z = z0 + (z1 - z0) * s; if (k >= 1) return; yield null; } })(this));
  },
  // vira parada, sem passinhos: primeiro os olhos e a cabeça, depois o peito, e o corpo gira sobre um pé só. lento = quantas vezes mais devagar
  async viraPara(A, x, z, { lento = 1, segura = 0, fone = 0 } = {}) {
    const alvo = Math.atan2(x - A.x, z - A.z), J = A.p.j, v = this.cam.position.clone(), pe = (n) => { J['ft' + n].getWorldPosition(v); return [v.x, v.z]; }, T = meiaVolta(A.x, A.z, A.yaw, alvo, A.p.hq, { segura, fone, alto: J.hips.position.y, pes: { L: pe('L'), R: pe('R') } }), t0 = this.t, y = A.y; A.para(); A.encara = false; A.alvoYaw = undefined; A.faz('cama');
    const por = (t) => { const d = (A.p.cama = T(t)); A.x = d.P[0]; A.z = d.P[2]; A.y = y; A.yaw = d.yaw[0]; A.alvoYaw = undefined; }; por(0); await this.ate(() => { por(Math.min(T.fim, (this.t - t0) / lento)); return (this.t - t0) / lento >= T.fim; }, T.fim * lento + 1);
    // virou: continua ali, respirando e trocando o peso de pé, até outra pose começar
    const d = A.p.cama; this.fundo((function* (h) { const t1 = h.t; while (A.on && A.anim === 'cama' && A.p.cama === d) { const y0 = A.y; T(T.fim + h.t - t1); A.x = d.P[0]; A.z = d.P[2]; A.y = y0; yield null; } })(this));
  },
  // a pose de quem virou se desfaz sozinha na próxima
  solta3(A, anim = 'idle', face) { A.p.cama = null; A.faz(anim, face); },

  // ============================================================ noite 1: o guarda-roupa
  async noite1() {
    const { nor: A, me, fx, audio } = this; this.luzes(['quarto', 'corr2A', 'corr2B', 'corredor', 'corredorF', 'cozinha', 'entrada', 'fundosLuz']);
    // os dois na cama. Ela levanta, sai e só então ele fala e se levanta
    const cabeca = this.cabecaDe(A), porta = { x: 6.5, y: 4.3, z: 9 }; me.light = false; fx.fade(1); this.deitaEu(0.2, -7); this.naCama(A, 0, 0); A.p.olhosFechados = true; const cob = this.poe('cobertor', cobertor3D(), 0, 0, 0); this.extras = []; await this.w(0.3); this.cobreEu(cob, [-7, -4.6, -2.3, 0]); cob.molda('a', A.p, undefined, ['shR']); this.forca = { ...cabeca(), k: 14 }; const sono = this.desperta(cob), quando = (s) => this.ate(() => sono.t >= s, 20);
    // ele acorda com ela se mexendo. Os olhos seguem a cabeça dela, no começo devagar
    this.fundo((function* (h) { for (;;) { if (!me.cama || me.cama.mao) return; const c = cabeca(); c.y += sono.olha; h.forca = A.x < 6.6 && A.on ? { ...c, k: sono.t < 9 ? 2.6 : 4 } : { ...porta, k: 3 }; yield null; } })(this)); this.fundo((function* (h) { yield BOCEJO[0]; if (h.audio.buf.bocejo) h.audio.play('bocejo', { vol: 0.8 }); })(this)); this.sfx('pano', 1.2, 3.6, 8.8, 0.35, { delay: 1.1 }); await quando(2.9); A.p.olhosFechados = false; await quando(ELA);
    // ela puxa a coberta, vira de lado, se apoia no colchão, senta na beira, se espreguiça e olha para ele por cima do ombro
    const sons = [[0.35, 'pano', 0.6], [2.5, 'creak1', 0.25], [4.3, 'pano', 0.3], [5.1, 'creak3', 0.3], [5.25, 'pe', 0.35], [7.9, 'bocejo_a', 0.9], [13.95, 'creak3', 0.35], [15.9, 'pe', 0.4]]; let puxa = 0; A.encara = false; A.toque = { k: 0, vai: 3.2, R: (v) => { const [z, y] = cob.borda(-1, 8.66, puxa); return v.set(1.17, y + 0.04 + 0.07 * Math.sin(PI * puxa / 0.82), Math.min(z, 9.12)); } };
    const quadro = (t) => { sono.puxa = puxa = suave(0.4, 1.6, t) * 0.82; sono.a = 1 - suave(1.6, 2.5, t); if (t > 1.5 && A.toque) A.toque.solta = 1; A.p.bocejo = suave(7.7, 8.7, t) * (1 - suave(9.7, 10.6, t)); while (sons[0] && t >= sons[0][0]) { const [, n, v] = sons.shift(); if (n === 'pe') this.passo(1.25, 3, 8, v); else if (n[0] !== 'b' || this.audio.buf[n]) this.sfx(n, 1.2, 3.6, 8.5, v); } };
    await this.naCama(A, 0, FASES.espreguica, quadro); A.p.bocejo = 0; const vira = this.naCama(A, FASES.espreguica, FASES.conversa); await this.w(0.75); const falou = this.fala('n1a', A); await vira; await falou; await this.w(0.15); await this.fala('n1b'); await this.w(0.15); await this.naCama(A, FASES.conversa, FASES.levanta, quadro); this.solta3(A); this.ilumina();
    // ela desce para beber água e fica lá embaixo até ele estar escondido
    let saiu = false, naCozinha = false; const dentro = () => this.escondido && !me.entra, longe = () => H.levelOf(me.y) === 1 && !this.aVista(A);
    this.fundo((function* (h) {
      A.ir(7.78, 3, 9.02, { vel: 1.15 }); yield () => A.x > 7.1; A.ir(3.05, 0, 1.0, { vel: 1.15 }); yield () => A.z < 8.2; saiu = true; yield () => A.chegou || (A.y < 0.4 && longe());
      A.por(3.05, 0, 1.0, PI).faz('idle'); audio.loop('agua', 'agua', 0.8, { pos: { x: 3, y: 1, z: 0.4 }, ref: 1.6 }); yield 2.6; audio.end('agua', 0.2); A.p.segura('copo'); A.faz('bebe'); yield 2.4; A.faz('levacopo'); naCozinha = true;
    })(this));
    // o quarto não fica no breu: a luz do corredor entra pela porta que ela deixou aberta, e a lua, pela janela
    this.claridade(); await this.ate(() => saiu, 16); await this.w(0.9); const disse = this.fala('n1c', null, 0, 0.6); await this.w(0.7); await this.levantaEu(cob); await disse; this.acende(); me.preso = false; this.api.warn('WASD anda · C agacha · E usa', 8);
    this.soEsconde = ['h_corredor2']; this.soPortas('quarto'); const fica = this.voltaDaEscada(['n1h', 'n1j', 'n1k', 'n1l', 'n1m'], { x: 7, z: 2.6 }); this.obj('Esconda-se no armário do corredor antes que Ashley volte.');
    await this.ate(dentro); fica(); this.travado = 'Espere ela passar na sua frente'; this.soEsconde = null; this.obj('Fique quieto. Ashley está voltando.'); await this.w(1.4); await this.ate(() => naCozinha, 2.5); this.fundos.clear();
    // só agora ela volta. A luz fraca no rosto já vem com ela da escada: nada acende nem apaga por causa do susto
    A.por(8.85, H.groundY(8.85, 6.1, 0), 6.1, PI); A.p.segura('copo'); audio.end('agua', 0.1); this.ilumina(A, 0.26); ['creak2', 'creak3', 'creak1'].forEach((n, i) => this.sfx(n, 8.85, 1.8, 5, 0.5, { delay: 0.3 + 1.2 * i, livre: 1 }));
    // ela vai para o quarto e não para no corredor: sobe, passa na frente do armário e segue para a porta. Os olhos dele vão junto
    A.curva([[8.85, 2.6, 0.72], [8.45, 1.8, 0.8], [7.85, 2.5, 0.95], [7.8, 4, 1], [7.86, 5.6, 0.88], [8.2, 7, 0.82], [8.4, 7.8, 0.82], [8.1, 8.55, 0.86], [7.2, 9, 0.9], [5.4, 9, 0.9]], { vel: 0.72, anim: 'levacopo', fim: 'levacopo', lim: 40 }).catch(() => {});
    await this.ate(() => A.y > 2.9 && A.z > 4.7, 20); this.espia(A);
    // o botão aparece com ela chegando e o relógio anda com os passos dela: acaba quando ela já passou. Apertou cedo, ele pula na frente dela; tarde, nas costas
    await this.ate(() => A.z > VEM, 20); this.obj(''); await this.aperte(9, () => 1 - (A.z - VEM) / (FOI - VEM));
    this.travado = this.limite = null; this.salto = 1.75; this.usar('unhide'); this.salto = 0; me.preso = true; this.forca = { get x() { return A.x; }, get y() { return A.y + 1.4; }, get z() { return A.z; }, k: 9 };
    await this.w(0.4); A.giro = 12; this.sustoNela(A, 'susto5'); this.recua(A, 1.25); await this.w(1.45); this.fundo((function* () { yield 1.5; A.encara = true; A.faz('brava', 'brava'); })());
    await this.fala('n1s', A); await this.w(0.4); await this.fala('n1r'); await this.w(0.1); await this.fala('n1i', A); await this.w(0.7); A.faz('cintura', 'brava'); await this.fala('n1f', A); await this.w(0.5); await this.fala('n1g', A); this.emenda(A, 1);
  },
  // Ashley entra no quarto andando, dá a volta com os próprios passos e para de frente para o corredor, com a maçaneta ao alcance da mão.
  // antes: por onde ela vem. A folha tem de estar aberta para dentro do quarto
  entraNoQuarto(A, antes, v = 1.4) { return A.curva([...antes, [6.5, 8.94, v], [5.75, 8.72, v * 0.95], [5.12, 8.56, v * 0.75], [4.74, 8.7, 0.8], [4.76, 8.96, 0.72], [5.02, 9.04, 0.6], [5.24, 9.02, 0.35]], { vel: v, anim: 'walk', fim: 'idle', lim: 14 }); },
  quartoParaDentro() { const w = this.world, P = w.doors.quarto; if (P.open && P.lado === -1 && P.mao === undefined) return; w.setDoor('quarto', false, 'now'); w.setDoor('quarto', true, 'now', { lado: -1 }); },
  // luz fraca dos dois lados da porta do quarto, para dar para ver a porta
  claridade() { this.lampada(4.7, 4.35, 9.15, 4.2, [1, 0.84, 0.66], 0.85).box = [3.2, 3, 7.2, 6.5, 5.9, 12]; this.lampada(7.75, 4.4, 8.2, 4.6, [1, 0.82, 0.6], 0.6).box = [6.5, 3, 0, 9.5, 5.9, 12]; },

  // ela vai pelo corredor, e não por dentro do quarto de criança: de onde ele estiver, dá para ver Ashley entrar no banheiro
  peloCorredor(A, vel) { const { me } = this, volta = A.z > me.z - 0.3 && me.z > 6.9 && Math.abs(A.y - me.y) < 1 ? [[8.55, Math.max(me.z + 0.45, Math.min(A.z, me.z + 0.9))], [8.5, me.z - 0.45]] : []; /* dá a volta em Ethan, se ele estiver no caminho */ const [x, z] = volta.at(-1) || [A.x, A.z], r = H.findPath({ x, y: A.y, z }, { x: 7.75, y: 3, z: 1.75 }, (id) => this.trancas.has(id), this.world.folhas()) || []; return A.trilha([...volta, ...r.slice(1).map((p) => [p.x, p.z]), [8.3, 1.3], [9.5, 1.25], [10.3, 1.35], [11.3, 3.1], [11.4, 4.12]], { vel, lim: 40 }).catch(() => {}); },

  // sai do quarto, atravessa o corredor e desce a escada: passos cada vez mais perto, e um "Ethan?" mais alto já no térreo
  desceChamando(fim) {
    const r = H.findPath({ x: 5.4, y: 3, z: 9 }, { x: 8.85, y: 0, z: 7.9 }, null, this.world.folhas()) || [], p = [...r, { x: 7.9, y: 0, z: 7.9 }, { x: 7.75, y: 0, z: 4.6 }, { x: 7.9, y: 0, z: 1.6 }, { x: 8.85, y: 0, z: 1.5 }];
    this.fundo((function* (h) { yield 0.7; let falta = 0, disse = false; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], L = Math.hypot(b.x - a.x, b.z - a.z); for (let s = falta; s < L; s += 0.72) { const k = s / L, x = a.x + (b.x - a.x) * k, z = a.z + (b.z - a.z) * k, y = H.groundY(x, z, a.y + (b.y - a.y) * k + 0.3), cima = y > 1.2; h.passo(x, y, z, cima ? 0.5 : 0.62); if (!disse && y < 0.1) { disse = true; const q = { x, y: 1.5, z }, l = h.longeDe(q), v = h.sfx('f_n3c', x, 1.5, z, 1.6 * l.g, { ref: 6, livre: 1, muf: l.hz }); h.legenda('A', tr('Ethan?'), 1.3); h.fundo((function* () { yield 0.72; v?.stop(0.06); })()); } yield 0.36; } falta = 0.3; } yield 0.5; fim(); })(this));
  },

  // ============================================================ noite 2: o banheiro
  async noite2() {
    const { nor: A, me, fx, audio } = this, segue = this.segue; this.segue = false; const esc = () => audio.loop('escova', 'escova', 0.8, { pos: { x: 11.4, y: 4.5, z: 4.5 }, ref: 1.5, fade: 0.2 }), salaDela = () => H.roomAt(A.x, A.z, A.y)?.id;
    if (segue) {
      // ela vai embora reclamando e ele fica parado, olhando. O jogo só volta para quem joga quando ela já está no banheiro
      me.preso = true; this.acompanha(A, 3.4); this.peloCorredor(A, 1.55); this.fundo((function* (h) { yield () => !h.aVista(A) && A.x > 6.7; A.vel = 2.3; yield () => salaDela() === 'banheiro2'; A.vel = 1.5; })(this)); await this.ate(() => salaDela() === 'banheiro2', 30); this.mudas.delete('banheiro2'); this.energia(true); this.sfx('luz_liga', 9.6, 4.2, 1.9, 0.9, { livre: 1 }); await this.ate(() => A.chegou, 12); A.virar(11.4, 4.9); await this.w(0.7); this.ilumina(A, 0.34); A.faz('escova', 'escovando'); A.p.segura('escova'); await this.w(0.5); esc(); await this.w(0.7); this.forca = null; me.preso = false; this.soEsconde = ['h_corredor2']; this.soPortas('quarto', 'banheiro2'); await this.fala('n2a');
    } else {
      this.luzes(['banheiro2', 'corr2B', 'quarto']); this.claridade(); this.deitaEu(-1.45); me.light = false; const cob = this.poe('cobertor', cobertor3D(), 0, 0, 0); this.world.setDoor('quarto', true, 'now'); A.por(11.4, 3, 4.12, 0).faz('escova', 'escovando'); this.ilumina(A, 0.34); A.p.segura('escova'); this.world.setDoor('banheiro2', true, 'now'); await this.w(0.5); this.cobreEu(cob, [0]); cob.corpo(0, 1, 0.82, 0); fx.unfade(2); esc(); await this.w(2.4); await this.fala('n2a'); await this.levantaEu(cob); me.preso = false;
    }
    this.soEsconde = ['h_corredor2']; this.soPortas('quarto', 'banheiro2'); const fica = this.voltaDaEscada(['n2h', 'n2i'], { x: 9.5, z: 1.25 }); this.obj('Vá até o banheiro e assuste Ashley.');
    await this.ate(() => this.sala === 'banheiro2'); fica(); this.prende((x, z, y) => H.roomAt(x, z, y)?.id === 'banheiro2'); this.obj('Chegue por trás de Ashley.'); await this.aperte(4);
    // de onde estiver, ele chega até as costas dela e grita
    this.quartoParaDentro();
    this.limite = null; this.obj(''); me.preso = true; me.crouch = false; this.forca = { x: A.x, y: A.y + 1.4, z: A.z, k: 7 }; { const d = Math.hypot(me.x - A.x, me.z - A.z); if (d > 1.3 || me.z > A.z - 0.2) { const l = [[11.4, 3.12], [10.75, 3.3], [12.05, 3.3]].filter(([x, z]) => H.isFree(x, z, 3)).sort((a, b) => Math.hypot(a[0] - me.x, a[1] - me.z) - Math.hypot(b[0] - me.x, b[1] - me.z))[0]; if (l) await this.levaEu(l[0], l[1], 1.9); } }
    audio.end('escova', 0.05); this.sustoNela(A, 'susto2'); A.giro = 12; await this.w(0.9); A.encara = true; this.fundo((function* () { yield 1.1; A.faz('brava', 'brava'); })()); await this.fala('n2s', A); await this.w(0.5); await this.fala('n2b'); await this.w(0.7); A.faz('idle', 'triste'); await this.fala('n2c', A); await this.w(0.6); await this.fala('n2d', A); await this.w(0.5);
    // ela vai para o quarto e ele vai atrás, rindo da cara dela. Ela entra, se vira, avisa que ele fica de fora já com a mão na maçaneta, bate a porta e tranca as duas entradas
    A.encara = false; this.acompanha(A, 3.6); let la = false; A.semFreio = true; A.ir(7.75, 3, 8.4, { vel: 1.55 }).then(() => { A.semFreio = false; return this.entraNoQuarto(A, [[7.45, 8.82, 1.5]], 1.45); }).then(() => { la = true; }, () => {}); await this.w(1.3); const zoa = this.fala('n2j'); await this.w(0.2); const vou = this.levaEu(7.72, 9.02, 1.5); this.fundo((function* (h) { yield () => (A.z > 6.4 || A.x < 9) && (me.z > 6.3 || me.x < 9); h.fecha('ligacao2'); yield () => A.x < 8.8 && me.x < 8.75; h.fecha('infancia'); })(this)); /* eles cortam caminho pelo quarto de criança, e ele fecha as portas ao passar: o quarto continua trancado */ await this.ate(() => la || A.x < 5.3, 18); A.encara = true; A.face = 'triste'; await this.ate(() => la, 6); await vou; await zoa; const disse = this.fala('n2e', A); await this.w(0.7); const bate = A.fechaPorta('quarto', 'slam', disse.then(() => this.w(0.15))); await disse; A.encara = false; await bate; this.world.setDoor('ligacao', false, 'now'); this.trancas.add('quarto').add('ligacao'); await this.w(0.6); this.sfx('destranca', 6.4, 4, 9, 0.7); await this.w(1.2); this.emenda(A); this.sfx('destranca', 1.6, 4, 6, 0.55, { muf: 1500, livre: 1 }); A.ir(3.4, 3, 8.6, { vel: 1.1 }).catch(() => {});
  },

  // ============================================================ noite 3: o porão
  async noite3() {
    const { nor: A, me, fx, audio } = this, acesas = ['quarto', 'corr2A', 'corredor', 'corredorF', 'porao', 'jantar'], segue = this.segue, embaixo = () => H.levelOf(me.y) < 0; this.segue = false; this.soPortas('quarto', 'banheiro2', 'porao', 'caldeira'); /* o resto da casa só se abre depois do susto lá embaixo */ this.E.luz = true;
    if (segue) { for (const l of acesas) this.mudas.delete(l); this.energia(true); await this.w(1.8); await this.fala('n3a'); await this.w(0.3); await this.fala('n3b'); } else {
      this.trancas.add('quarto').add('ligacao'); this.luzes(acesas); this.pousa(12.08, 0, 8.7, -PI / 2, 1.17); me.pitch = -0.45; me.light = false; A.some(); const pao = this.poe('lanche', croissant3D(), 12.6, 0.8, 8.7); pao.rotation.y = 0.3; await this.w(0.5); fx.unfade(2); await this.w(1.2); await this.come(pao, async () => { await this.w(0.9); await this.fala('n3a'); await this.w(0.3); await this.fala('n3b'); }); await this.w(0.3); await this.deCima(11.62, 8.3, 1.5); this.acende(); me.preso = false;
    }
    this.obj('Desça ao porão e desligue a chave geral, na sala da caldeira.');
    // sem prazo: a luz só cai pela mão dele, e Ashley só sai do quarto quando ele já está escondido
    this.dyn = () => [{ id: 'quadro', label: 'Desligar a luz da casa', ...QUADRO, r: 1.4, raio: 0.35 }]; await this.ate(() => this.feito.quadro); this.dyn = null; this.energia(false); audio.play('apaga', { vol: 0.9 }); this.obj('');
    // os olhos se acostumam com o escuro: dá para achar o armário
    const olhos = this.lampada(11.3, -1.25, 9.3, 5, [0.6, 0.7, 0.92], 0); this.murcha((k) => { olhos.cur = 0.62 * k; }, 3.5); this.claro = true; await this.w(1.9); await this.fala('n3c', { x: 4.9, y: 4.4, z: 9.1 });
    let la = embaixo(); this.soEsconde = ['h_porao']; this.prende((x, z, y) => { if (y < -2.9) la = true; return !la || y < -2.4; }, 'Se eu subir agora, ela me vê. O armário é aqui embaixo.'); this.obj('Esconda-se no armário do porão antes que Ashley desça.');
    await this.ate(() => this.escondido && !me.entra); this.travado = 'Espere ela passar na sua frente'; this.soEsconde = null; this.obj('Fique quieto. Ashley está descendo.'); let chegou = false; await this.w(0.8); this.desceChamando(() => { chegou = true; }); await this.ate(() => chegou, 30);
    // ela desce iluminando os degraus com o celular
    this.trancas.delete('quarto'); this.trancas.delete('ligacao'); A.por(8.85, 0, 1.5, 0).faz('idle', 'neutro'); A.vol = 0.8; A.p.segura('fone'); A.luz = { x: 0, y: 0, z: 0, r: 2.4, c: [0.75, 0.86, 1], cur: 0.16, box: [-99, -99, -99, 99, 99, 99], ops: [] }; A.facho = { k: 13, baixa: 0.62, alvo: 0.62 }; this.passo(8.85, 0, 1.6, 0.9); await this.w(0.5);
    const desce = A.ir(8.85, -3, 8.0, { vel: 1.12 }); await this.ate(() => A.y < -0.75, 8); const chama = this.fala('n3d', A, 0, 1.25); await desce; A.facho.alvo = 0.3; await chama;
    // procura com a luz: o corredor do porão, depois o lado do armário
    await this.viraPara(A, 7.2, 9.6, { fone: 1, lento: 0.9 }); await this.w(0.9); await this.viraPara(A, 10.6, 10.7, { fone: 1, lento: 0.9 }); await this.fala('n3e', A, 0, 1.25); this.solta3(A); await A.ir(10.7, -3, 10.55, { vel: 0.95 }); await A.ir(11.3, -3, 9.05, { vel: 0.85 }); A.virar(A.x - 0.35, A.z - 1); this.espia(A); await this.w(1.3); this.forca = null; this.obj(''); await this.aperte(6);
    // o susto que não assusta
    this.travado = this.limite = null; me.light = false; this.usar('unhide'); me.preso = true; const olha = (this.forca = { x: A.x, y: A.y + 1.5, z: A.z, k: 7 }); await this.w(0.35); this.fala('bu'); audio.play('impacto', { vol: 0.35 }); audio.endAll(0.8); this.semSom = true; await this.w(2.3);
    // primeiro só a cabeça vira e olha para ele. Depois o corpo, devagar, sem um passo
    this.sfx('creak1', A.x, A.y, A.z, 0.35, { rate: 0.7, delay: 1 }); this.fundo((function* (h) { while (h.forca === olha) { olha.x = A.x; olha.z = A.z; yield null; } })(this)); await this.viraPara(A, me.x, me.z, { lento: 1.5, segura: 0.9, fone: 1 }); await this.w(0.9); await this.fala('n3f', A); await this.w(1.1); A.face = 'sorriso'; await this.w(1.5); await this.fala('b6', A); await this.w(0.5);
    /* ela só apaga a lanterna do celular: a chave geral já estava desligada, então nada faz barulho */ A.facho = A.luz = null; this.murcha((k) => { olhos.cur = 0.62 - 0.54 * k; }, 0.35); this.breu = 1; await this.w(0.7); A.p.segura(null); A.vol = 1; A.giro = 9; this.solta3(A); A.pressa = true; const foi = this.corre(A, [7.4, 0, 9.0], { quieta: 1, vel: 4.2 }); await this.w(1.6); this.forca = null; await this.fala('n3h'); await this.ate(() => !A.on || !this.aVista(A), 5); this.breu = 0; this.acende(); this.murcha((k) => { olhos.cur = 0.3 * k; }, 2.5); this.claro = false; me.preso = false; await foi; A.pressa = false; A.vol = 0.5; this.passosCima(4, 1); await this.w(1.6); this.sfx('creak2', me.x + 1, 0.8, me.z - 2, 1, { ref: 4 }); this.fechadas = null; this.sfx('destranca', me.x - 1.5, 0.9, me.z - 3, 0.9, { ref: 4, delay: 1.3 }); /* lá em cima, alguém destranca a casa */ await this.w(2.2); this.semSom = false; A.some(); this.emenda(A); this.extras = [olhos]; this.fundo((function* (h) { yield () => h.E.luz || !embaixo(); h.murcha((k) => { olhos.cur = 0.3 * (1 - k); }, 2); yield 2.2; h.extras = h.extras.filter((q) => q !== olhos); })(this));
  },
};

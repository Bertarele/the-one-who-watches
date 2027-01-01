// A ligação de Ryan, o irmão de Ethan, no último capítulo, quando Ethan já procura as coisas do ritual. Só toca com ele escondido, e ele não tem como não atender:
// depois de 6 segundos o celular atende sozinho. Ryan está numa festa, não acredita, sai para a rua e promete vir com dois amigos.
// Ethan não sai do esconderijo até Ashley, que procura por ele e chama, passar e ir embora.
import * as H from '../shared/house.js';

const CHEIA = 1.1, RUA = 1.3, NOME = { nome: 'Ryan' }, PRESO = 'Fique escondido';

export const AMIGO = {
  // ------------------------------------------------------------ quando o celular vibra
  async ryan() {
    const { me, E, S, cel, cac: C } = this, ini = this.t, noEsc = () => this.escondido && !me.entra, vale = () => E.cap === 6 && S.mode === 'play' && !this.plan && !this.morte && !this.forca && !this.mesa.every((q) => q);
    const quieta = () => !C.on && (C.modo === 'fora' || (C.modo === 'dutos' && !C.rasto?.t)) /* ela ainda não começou a vir */, livre = () => vale() && noEsc() && quieta() && !this.travado && !cel.aberto && cel.estado === 'inicio' && !this.falando && !this.toca && !this.falha && !S.reading && !this.exame?.a && !this.quebra.aberto;
    // quem quase não se esconde recebe uma visita em que ela conta até dez, e aí ele precisa se esconder
    this.fundo((function* (h) { for (;;) { yield 150; if (E.f.ryan) return; if (!h.naLinha && h.saco?.[0] !== 'jogo') h.saco = ['jogo', ...(h.saco || [])]; } })(this));
    for (let desde = null, de = null; !E.f.ryan; ) {
      desde = null; await this.ate(() => { if (!livre()) desde = null; else desde ??= this.t; return desde !== null && this.t - desde > 2.5 && this.t - ini > 15; }); de = this.porOnde(me.hide); if (!de) { await this.w(4); continue; } // dali ela não teria por onde passar
      const bar = this.barulho; C.desliga(); this.barulho = false; this.naLinha = true; this.travado = PRESO; await this.vibra(); await this.conversa(de); E.f.ryan = 1; this.naLinha = false; this.travado = null; this.fundo((function* (h) { yield () => !h.escondido; yield 7; yield () => !h.S.reading && !h.emCaca; h.cel.msg('Seu irmão está vindo? Que bom. Vou arrumar a casa.'); h.api.warn('Mensagem nova. T abre o celular.', 4); })(this)); /* ela ouviu tudo */ this.barulho = bar; if (C.modo === 'fora') C.comeca(30);
      const p = [me.x, me.z], h = me.hide; if (h) [me.x, me.z] = [h.ex, h.ez]; this.salva(); [me.x, me.z] = p;
    }
  },
  // vibra na mão dele. Se ele não aperta E, atende sozinho
  async vibra() {
    const { cel, audio } = this; cel.poe('recebendo', NOME); cel.mostra(true); this.toca = true; let on = true; this.fundo((function* (h) { while (on && !h.morte) { audio.play('vibra', { vol: 0.5 }); yield 1.9; } })(this)); await this.ate(() => !this.toca, 6); on = this.toca = false;
  },

  // ------------------------------------------------------------ a conversa
  async conversa(de) {
    const { cel, audio, cac: C } = this; let fundo = 'festa_t', cheio = CHEIA; const ruido = (k, s) => audio.loop('festa', fundo, cheio * k, { fade: s, orelha: 1 });
    audio.play('click', { vol: 0.4, rate: 1.5 }); cel.poe('ligacao', NOME); ruido(0.16, 0.1); /* longe da orelha, a festa é só um chiado */ await this.w(0.42); cel.orelha(true); audio.loop('linha', 'linha', 0.07, { fade: 0.4, orelha: 1 }); await this.w(0.3); ruido(1, 0.35);
    // o microfone dele abre para a voz e fecha o resto: a festa baixa quando Ryan fala e volta nas pausas
    const r = async (id, pausa) => { ruido(0.58, 0.15); await this.fala(id, null, 0, /[1-4]$/.test(id) ? 0.74 : 1); /* na festa ele grita */ ruido(1, 0.6); await this.w(pausa); }, e = async (id, pausa) => { ruido(0.5, 0.3); await this.fala(id); ruido(1, 0.5); await this.w(pausa); };
    await this.w(0.45); await r('ry1', 0.3); await e('ra1', 0.15); await r('ry2', 0.35); await e('ra2', 0.5); await r('ry3', 0.3); await e('ra3', 0.9); await r('ry4', 0.2);
    // ele atravessa a festa, abre a porta e sai. Ela se fecha atrás dele, e a música fica do outro lado
    ruido(1.25, 0.5); await this.w(1.1); audio.play('por_abre1', { vol: 0.5, orelha: 1 }); await this.w(0.75); audio.play('por_fecha1', { vol: 0.9, orelha: 1 }); await this.w(0.12); fundo = 'festa_f'; cheio = RUA; audio.loop('festa', fundo, cheio, { fade: 0.22, orelha: 1 }); await this.w(0.9);
    await r('ry5', 0.4); await e('ra4', 0.9); await r('ry6', 0.35); await e('ra5', 1.0); await r('ry7', 0.1); await e('ra6', 0.4); await r('ry8', 0.5);
    // alguém anda do lado de fora, e a voz dela chega antes
    this.sfx('creak2', de[0], de[1] + 1, de[2], 1, { ref: 2.6 }); await e('ra7', 0.3); C.por(...de); const o = { fim: false }; this.visita('procurando', C, o); await r('ry9', 0.1); ruido(0.4, 0.3); await this.fala('k4', this.vozDe(C), undefined, 1.9); await this.w(0.25);
    await this.fala('ra8'); /* tira da orelha e desliga */ cel.orelha(false); ruido(0.16, 0.25); await this.w(0.42); audio.play('click', { vol: 0.3, rate: 1.3 }); audio.end('festa', 0.06); audio.end('linha', 0.06); cel.poe('fim', NOME); await this.w(0.3); cel.mostra(false); this.fundo((function* () { yield 0.6; cel.poe('inicio', {}); })()); await this.ate(() => o.fim, 45);
  },
  // ela passa pelo cômodo procurando: cruza a frente do esconderijo, para, olha em volta, chama por ele e vai embora
  async v_procurando(C, o) {
    const { me } = this, e = me.hide, ate = this.turno(C), d = (p) => Math.hypot(C.x - p[0], C.z - p[1]); try {
      const y = e.l * 3, F = this.frenteDe(e), cx = e.cx ?? e.x, cz = e.cz ?? e.z; C.p.segura('faca'); C.encara = false; C.olho = null; C.pressa = false; C.face = 'sorriso'; C.vol = 0.9; this.conferido = this.t;
      C.ir(F[0], y, F[1], { vel: 1.4, anim: 'andaFaca', fim: 'andaFaca' }).catch(() => {}); await ate(() => C.chegou || d(F) < 1.4, 16); const P = this.depoisDe(e, F, [C.x, C.z]); this.audio.loop('peito', 'heart', 0.38, { fade: 1 }); this.sfx('riscafaca', C.x, y + 1.1, C.z, 0.6, { rate: 0.9 }); this.ilumina(C, 0.3, [0.6, 0.76, 1]); if (e.y < 0.7) { const L = this.lampada(C.x, y + 0.5, C.z, 1.7, [0.6, 0.76, 1], 0); this.fundo((function* (h) { while (h.extras.includes(L) && !h.morte) { L.x = C.x + (e.ex - e.x) * 0.1; L.z = C.z + (e.ez - e.z) * 0.1; L.cur += ((o.fim ? 0 : 0.5) - L.cur) * 0.04; if (o.fim && L.cur < 0.01) break; yield null; } h.extras = h.extras.filter((q) => q !== L); })(this)); } /* de baixo da mesa só se veem as pernas dela */ C.trilha([F, ...(P ? [P] : [])], { vel: 1.05, anim: 'andaFaca', fim: 'idle' }).catch(() => {}); await ate(() => C.chegou, 7);
      C.para(); C.faz('idle', 'neutro'); C.giro = 1.8; const a = C.yaw; for (const g of [0.9, -0.7]) { C.virar(C.x + Math.sin(a + g), C.z + Math.cos(a + g)); await ate(0.95); } C.face = 'sorriso'; await Promise.race([this.fala(this.gravadas(['ra9']).length ? 'ra9' : 'k7', C), ate(4)]); await ate(0.4);
      // por um instante ela olha direto para o esconderijo. Aí desiste
      C.virar(cx, cz); C.olho = { x: cx, y: y + (e.y < 0.7 ? 0.3 : e.y), z: cz }; await ate(1.5); C.face = 'riso'; await ate(0.6); C.olho = null; C.giro = 9; this.sfx('risobaixo', C.x, y + 1.5, C.z, 0.8, { ref: 2.2 }); C.face = 'sorriso'; await this.corre(C, null, { vel: 1.5, anim: 'andaFaca', quieta: 1 }); await ate(0.01); this.fimVisita(C);
    } finally { o.fim = true; this.ilumina(); this.audio.end('peito', 1.5); }
  },
  // de onde ela vem: fora da vista, no mesmo andar, com caminho até o esconderijo
  porOnde(e) {
    if (!e || e.id === 'h_galpao') return null; const y = e.l * 3, alvo = { x: e.ex, y, z: e.ez }; let b = null; for (const [x, yy, z] of [...H.WANDER, ...H.WANDER2]) {
      if (Math.abs(yy - y) > 0.5 || this.salaFechada(H.roomAt(x, z, yy)?.id) || this.veVoce(x, y + 1.3, z, 3.15, 60) || H.los(alvo, { x, y, z }, this.world.isOpen)) continue; const r = H.findPath({ x, y, z }, alvo, (id) => this.trancas.has(id)); if (!r) continue;
      let L = 0, q = { x, z }; for (const p of r) { L += Math.hypot(p.x - q.x, p.z - q.z); q = p; } if (L < 5 || L > 16) continue; const n = Math.abs(L - 9); if (!b || n < b[0]) b = [n, [x, y, z]];
    } return b?.[1] || null;
  },
};

// Os nervos de Ethan: a lanterna que falha sozinha, o que Ashley grita enquanto corre atrás dele e o que ela sussurra com o jogo parado.
import * as H from '../shared/house.js';
import { FALAS, QUEIXAS, RESMUNGOS, NA_PAUSA } from './roteiro.js';
import { legendaDe, tr } from './i18n.js';

const R = (a, b) => a + Math.random() * (b - a), um = (l) => l[Math.floor(Math.random() * l.length)], $ = (q) => document.querySelector(q);
// quanto a luz dá e por quantos segundos
const TREME = [[0.55, 0.06], [1, 0.32], [0.3, 0.05], [0.9, 0.12], [0.15, 0.08], [0.8, 0.36], [0.4, 0.05], [1, 0.42], [0.2, 0.06], [0.7, 0.05], [0.05, 0.12], [0.5, 0.05], [0.1, 0.07], [0.35, 0.04]], VOLTA = [[0.25, 0.05], [0, 0.13], [0.5, 0.06], [0.1, 0.05], [1, 0.1], [0.55, 0.05], [1, 0]];
// gritos e risadas da perseguição: [som, volume, rosto, quanto do eco longo]
const BERROS = [['caca_grito1', 1.5, 'grito', 0.25], ['risada2', 0.42, 'riso', 0.5], ['caca_grito2', 1.5, 'grito', 0.25], ['ri2', 1.5, 'riso', 0.35], ['caca_grito3', 1.5, 'grito', 0.25], ['gargalhada', 0.4, 'riso', 0.5]];

export const AGONIA = {
  // ------------------------------------------------------------ o que ele resmunga sozinho
  // depois que ela vai embora, ou quando ele está escondido e a casa fica quieta: uma vez a cada vários minutos, e nunca mais de três por fala
  resmunga(dt) {
    if ((this.rT = (this.rT ?? 1) - dt) > 0) return; this.rT = 1; const { me, E, S } = this; if (E.cap < 3 || this.t < (this.resmungou ?? 45) || this.falando || this.falha || this.toca || this.naLinha || this.emCaca || this.cel.aberto || this.plan || this.forca || me.preso || me.entra || me.deita || S.reading || this.exame?.a || this.quebra.aberto || this.jogando() || this.seg) return;
    const susto = this.t - (this.sustoEm ?? -1e9), c = this.cac, longe = !c.on || c.modo === 'fora' || c.dist > 9, q = this.escondido ? (longe ? 'escondido' : null) : me.status === 'alive' && longe && susto > 5 && susto < 20 ? 'depois' : null; this.quieto = this.escondido && longe ? (this.quieto || 0) + 1 : 0; if (!q || (q === 'escondido' && this.quieto < 5)) return;
    const n = (E.f.resm ||= {}), l = this.gravadas(RESMUNGOS[q]).filter((id) => (n[id] || 0) < 3).sort((a, b) => (n[a] || 0) - (n[b] || 0)); this.resmungou = this.t + 15; if (!l.length || Math.random() < 0.4) return; n[l[0]] = (n[l[0]] || 0) + 1; this.resmungou = this.t + R(260, 420); this.fala(l[0], null, 1);
  },

  // só as falas que já foram gravadas
  gravadas(l) { return (l || []).filter((id) => FALAS[id] && this.audio.buf['f_' + id]); },
  // uma fala por vez, sem repetir até passar por todas. Parte delas ele diz com a luz já piscando, o resto quando ela apaga
  reclama(q) { if (!this.sacoQ?.length) { this.sacoQ = this.gravadas([...QUEIXAS.pisca, ...QUEIXAS.apagou]); if (this.sacoQ[0] === this.queixa) this.sacoQ.push(this.sacoQ.shift()); } const id = this.sacoQ[0]; if (!id || !QUEIXAS[q].includes(id)) return; this.sacoQ.shift(); this.queixa = id; this.fala(id, null, 1); },

  // ------------------------------------------------------------ a lanterna
  podeFalhar() { const { me, E, S } = this; return !!(E.lanterna && E.cap > 1 && me.light && !this.mau && S.mode === 'play' && me.status === 'alive' && !me.preso && !me.entra && !me.hide && !me.deita && !this.plan && !this.forca && !this.morte && !this.emCaca && !this.toca && !S.reading && !this.quebra.aberto && !this.exame?.a && !this.cel.aberto && !this.falando && this.calmo(25)); },
  falhas(dt) { if (this.falha || !this.podeFalhar()) return; this.falT ??= R(50, 85); if ((this.falT -= dt) > 0) return; this.falT = R(95, 190); this.falhaLuz(); },
  // pisca, apaga, fica uns 2 segundos no escuro enquanto ele bate nela, e volta. Apertar F no meio guarda a lanterna e acaba com a falha
  falhaLuz() {
    const eu = (this.falha = {}), { me, audio } = this, vale = () => this.falha === eu && me.light && !this.mau && !this.morte; this.fundo((function* (h) {
      const pisca = function* (l) { for (const [k, s] of l) { if (!vale()) return; if (k > h.luzK && k > 0.25) audio.play('static', { vol: 0.05 }); h.luzK = k; yield s * R(0.8, 1.25); } }, espera = (s) => { const f = h.t + s; return () => !vale() || h.t > f; }, tapa = (r) => { audio.play('click', { vol: 0.55, rate: r }); h.api.bate?.(1.1); };
      yield* pisca(TREME.slice(0, 6)); if (vale()) h.reclama('pisca'); yield* pisca(TREME.slice(6)); if (vale()) {
        h.luzK = 0; audio.play('click', { vol: 0.25, rate: 0.7 }); const volta = h.t + R(1.8, 2.3); yield espera(0.35); if (vale()) h.reclama('apagou'); if (vale() && Math.random() < 0.5) h.atrasDele();
        yield espera(0.4); if (vale()) tapa(0.72); yield espera(0.5); if (vale()) tapa(0.66); yield () => !vale() || h.t > volta; yield* pisca(VOLTA);
      }
      if (h.falha === eu) h.falha = null; if (!h.mau) h.luzK = 1;
    })(this));
  },
  // no escuro, dois passos no assoalho atrás dele. Não há ninguém lá
  atrasDele() { const { me } = this, a = me.yaw + R(-0.6, 0.6); for (const [d, t] of [[3.4, 0.25], [2.7, 0.85]]) { const [x, z] = H.collide(me.x + Math.sin(a) * d, me.z + Math.cos(a) * d, me.y, 0.2, this.world.isOpen), n = this.piso(x, z, me.y); this.sfx(n + (1 + Math.floor(Math.random() * 3)), x, me.y + 0.05, z, 1.1, { ref: 2, rate: 0.86, delay: t }); } },

  // ------------------------------------------------------------ a perseguição
  // de tempos em tempos ela grita ou ri enquanto corre. O saco embaralhado não deixa repetir
  berra(C, dt) {
    C.rosto0 = C.furia ? 'grito' : 'riso'; if (C.berroAte) { if (this.t < C.berroAte) { C.face = C.berroFace; return; } C.berroAte = 0; C.face = C.rosto0; } if ((C.bt -= dt) > 0 || this.falando) return;
    if (!C.saco2?.length) { C.saco2 = BERROS.map((q) => [q, Math.random()]).sort((a, b) => a[1] - b[1]).map((q) => q[0]); if (C.saco2[0] === C.berrou) C.saco2.push(C.saco2.shift()); } const q = (C.berrou = C.saco2.shift()), [n, vol, face, cauda] = q, b = this.audio.buf[n]; C.bt = R(2.6, 5); if (!b) return;
    const boca = () => this.bocaDe(C), h = this.sfx(n, ...Object.values(boca()), vol, { ref: 3.2, rate: R(0.95, 1.05), cauda }); if (h) this.vozes.add({ h, boca, ate: this.t + b.duration }); const d = this.audio.fim(n); C.p.falando = d; C.berroFace = face; C.berroAte = this.t + d; C.bt += d; C.ft = Math.max(C.ft || 0, this.t + d + 1.5);
  },

  // ------------------------------------------------------------ o jogo em pausa
  // t: o relógio da página, em milissegundos, porque o da história está parado
  pausada(t) {
    const p = (this.pz ||= { prox: t + R(9e3, 15e3) }), l = $('#sussurro'); if (p.some && t > p.some) { p.some = 0; l.classList.remove('on'); } if (!this.on || this.E.cap < 2 || t < p.prox) return;
    let ids = this.gravadas(NA_PAUSA.dela); const novas = ids.length > 0; if (!novas) ids = this.gravadas(this.E.cap > 2 ? NA_PAUSA.antes : NA_PAUSA.cedo); const outras = ids.filter((id) => id !== this.sussurrou); if (!ids.length) return; const id = (this.sussurrou = um(outras.length ? outras : ids)), d = this.audio.sussurra('f_' + id, novas); if (!d) { p.prox = t + 4e3; return; }
    p.prox = t + d * 1e3 + R(26e3, 45e3) * (ids.length > 1 ? 1 : 2); p.some = t + d * 1e3 + 900; const b = document.createElement('b'); b.textContent = tr('Ashley'); l.replaceChildren(b, legendaDe(id)); l.classList.add('on');
  },
  despausa() { if (!this.pz) return; this.pz = null; $('#sussurro').classList.remove('on'); this.audio.calaSussurro(); },
};

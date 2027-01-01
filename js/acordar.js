// O começo da primeira noite, pelos olhos de Ethan. Ele acorda com Ashley se mexendo do lado: a pálpebra pesa, a imagem
// vem embaçada e dobrada, ele pisca, ergue a cabeça no travesseiro enquanto ela se senta, e boceja depois que ela se espreguiça.
import { cobertor3D } from './objetos.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), suave = (x, y, t) => { const k = clamp((t - x) / (y - x), 0, 1); return k * k * (3 - 2 * k); };
// [segundo, valor]. ABRE: quanto o olho está aberto. TURVA: quanto a imagem está embaçada. TOMBA: quanto a cabeça pende para o lado
const ABRE = [[0, 0], [1.7, 0], [2.6, 0.25], [3.1, 0.28], [3.6, 0.03], [3.75, 0], [4.2, 0], [4.95, 0.42], [5.7, 0.38], [5.95, 0], [6.2, 0], [6.6, 0.62], [7.6, 0.6], [7.75, 0], [7.87, 0], [8.15, 0.85], [9.25, 0.9], [9.35, 0], [9.41, 0], [9.6, 1], [12.8, 1], [13.55, 0.34], [14.3, 0.26], [14.8, 0.8], [14.9, 0], [14.98, 0], [15.15, 1], [15.5, 1], [15.58, 0], [15.64, 0], [15.8, 1]];
const TURVA = [[0, 1], [3.7, 1], [5.7, 0.84], [6.6, 0.68], [8.2, 0.42], [9.6, 0.24], [11, 0.13], [12.8, 0.1], [13.8, 0.5], [14.9, 0.42], [15.3, 0.15], [17, 0]], TOMBA = [[0, 0.42], [6.4, 0.4], [10.2, 0], [12.8, 0], [13.8, 0.05], [15.2, 0]];
export const ELA = 3.7, BOCEJO = [12.7, 15]; // segundo em que Ashley começa a se mexer; quando Ethan boceja
const SOBE = [7.2, 10], FIM = 17; // quando ele ergue o tronco no travesseiro; quando a vista está limpa
const em = (L, t) => { let i = 0; while (i < L.length - 2 && t > L[i + 1][0]) i++; return L[i][1] + (L[i + 1][1] - L[i][1]) * suave(L[i][0], L[i + 1][0], t); };

export const ACORDAR = {
  // o cobertor no volume do corpo de Ethan, em cada pose da linha do tempo que ele faz ainda coberto
  cobreEu(cob, ts) { const c = this.api.corpo(), { me } = this, x = me.x, z = me.z; for (const t of ts) { c.naCama(1 / 60, me, { t }); cob.molda('b', c.p, t); } me.x = x; me.z = z; me.cama.vivo = false; cob.t = me.cama.t; },
  // alguém dormindo na cama, visto de fora, coberto até o peito. vazio = quanto o lado de quem saiu está puxado
  cobreDormindo(E, vazio = 0.5) { const p = E.p, cob = this.poe('cobertor', cobertor3D(), 0, 0, 0); p.root.position.set(E.x, E.y, E.z); p.root.rotation.set(0, E.yaw, 0); p.pose(E.anim, 1 / 60, true); cob.topo = [1.06, 0.93]; cob.molda('b', p); cob.corpo(0, 1, vazio, 0); return cob; },
  // abre os olhos devagar. Devolve o estado que a cena usa: a = o corpo dela embaixo do pano, puxa = quanto ela já puxou
  desperta(cob) {
    const { me } = this, t0 = this.t, b = me.cama, q = { a: 1, puxa: 0, olha: 0, get t() { return 0; } }, s = () => this.t - t0; Object.defineProperty(q, 't', { get: s }); this.olhos = { fecha: 1, turva: 1 }; this.fx.fade(0); const l = this.lampada(0.9, 4.75, 9.9, 2.2, [1, 0.8, 0.6], 0.5); /* um pouco de luz do lado dele, para o travesseiro não virar um vulto preto */
    this.fundo((function* (h) { for (;;) { const t = s(); if (me.cama !== b || b.mao) { h.olhos = null; return; } if (t < FIM) { h.olhos = { fecha: 1 - em(ABRE, t), turva: em(TURVA, t) }; b.t = cob.t = Math.min(0, -7 + 7 * clamp((t - SOBE[0]) / (SOBE[1] - SOBE[0]), 0, 1)); b.tomba = em(TOMBA, t); l.cur = 0.5 * (1 - suave(9, 15, t)); q.olha = 0.16 * suave(BOCEJO[0], BOCEJO[0] + 1, t) * (1 - suave(BOCEJO[1] - 0.8, BOCEJO[1], t)); } else if (h.olhos) { h.olhos = null; h.extras = h.extras.filter((x) => x !== l); b.t = cob.t = 0; b.tomba = 0; } cob.folego = 0.006 * Math.sin(t * 1.5); cob.corpo(q.a, 1, q.puxa, 0); yield null; } })(this));
    return q;
  },
};

// Modo história: motor (tempo, falas, objetos, save) e os seis capítulos.
import * as THREE from 'three';
import * as H from '../shared/house.js';
import { Esquecidas } from '../shared/portas.js';
import { FALAS, BILHETES, ENIGMAS, CHAVES, BUSCA, OBJETOS, LUGARES, LANTERNA, CAPITULOS, MORTES, QUADRO } from './roteiro.js';
import { Ator, Cacadora } from './atores.js';
import { Celular } from './celular.js';
import { Inventario } from './inventario.js';
import { Quebra, cadeado3D, cofre3D, gaveta3D } from './enigmas.js';
import { tr, legendaDe } from './i18n.js';
import { MAX_LAMPS } from './materials.js';
import { TRANCADA } from './macaneta.js';
import { folhaTela, folha3D, chave3D, panelas3D, brilho, realce } from './objetos.js';
import { lanterna3D } from './lanterna.js';
import { ashleyNormal, ashleyOutra } from './characters.js';
import { faixa } from './labios.js';
import { CENAS } from './capitulos.js';
import { NOITES } from './noites.js';
import { SUSTOS } from './sustos.js';
import { PARANOIA } from './paranoia.js';
import { JANELA } from './janela.js';
import { MENINA } from './menina.js';
import { CASINHA } from './casinha.js';
import { PROCURA } from './busca.js';
import { RITUAL } from './ritual.js';
import { ESPELHO } from './espelho.js';
import { MORTE } from './morte.js';
import { PALMAS } from './palmas.js';
import { DERRUBA } from './derruba.js';
import { FACAS } from './facas.js';
import { GALPAO } from './galpao.js';
import { amostraDeVidro, copoPartido } from './quebra.js';
import { ACORDAR } from './acordar.js';
import { AGONIA } from './agonia.js';
import { AMIGO } from './amigo.js';
import { COMER } from './comer.js';
import { COMODOS } from './comodos.js';
import { CACADAS } from './cacadas.js';
import { formas, peca } from './modelos.js';

formas().then(() => peca('croissant', null, new THREE.Matrix4())); // a textura já chega pronta à cena da mesa

const $ = (s) => document.querySelector(s), PI = Math.PI;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), volta = (a) => Math.atan2(Math.sin(a), Math.cos(a)), R = (a, b) => a + Math.random() * (b - a), um = (l) => l[Math.floor(Math.random() * l.length)], ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const baralha = (l) => { const o = [...l]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };
class Parou extends Error {}
const _mira = new THREE.Vector3();
const guarda = { le(k, d) { try { return JSON.parse(localStorage.getItem('towa.' + k)) ?? d; } catch { return d; } }, poe(k, v) { try { localStorage.setItem('towa.' + k, JSON.stringify(v)); } catch { /* sem armazenamento */ } } };
const SEMPRE = new Set(['velas', 'fornalha', 'caldeira', 'poste']), CAUDA = { E: 0.75, A: 1.0, O: 1.6, P: 0.2, M: 0.9, C: 0.6, R: 0.3 };
const RECADOS = ['Tá frio aí?', 'Eu te vi agora.', 'Não vale se trancar.', 'Você respira muito alto.', 'Olha a janela.', 'Tô mais perto do que você pensa.', 'Lembra quando era você que se escondia?', 'Não cansa, amor.'];

// estas ficam no canto enquanto valem: o tempo está correndo
const COM_PRESSA = new Set(['Esconda-se antes que ela termine de contar.', 'Saia do armário e ache outro esconderijo.', 'Esconda-se no armário do porão antes que Ashley desça.', 'Esconda-se no armário do corredor antes que Ashley volte.', 'Fique quieto. Ashley está voltando.', 'Fique quieto. Ashley está descendo.']);
export class Historia {
  constructor(api) {
    Object.assign(this, { api, me: api.me, cam: api.cam, audio: api.audio, world: api.world, fx: api.fx, S: api.S, scene: api.scene });
    this.g = new THREE.Group(); this.scene.add(this.g); this.g.add(amostraDeVidro()); this.t = 0; this.luzK = 1; this.esperas = new Set(); this.fundos = new Set(); this.vozes = new Set(); this.coisas = new Map(); this.trancas = new Set(); this.esquecidas = new Esquecidas({ aberta: (id) => (this.world.isOpen(id) || this.entreaberta(id)) && !(id === 'infancia' && this.temMenina()) /* a da menina espera por ele aberta */, lado: (id) => this.world.doors[id].lado, fecha: (id) => this.fecha(id, 'leve') }); this.mudas = new Set(); this.on = false; this.falando = 0; this.prog = 0; this.medo = 0; this.extras = []; this.ruido = 0; this.ondeRuido = { x: 0, y: 0, z: 0 }; this.brasa = 0; this.f = {};
    this.nor = new Ator(ashleyNormal(), this); this.cac = new Cacadora(ashleyOutra(), this); for (const a of [this.nor, this.cac]) { this.scene.add(a.p.root); a.p.root.visible = false; } this.cel = new Celular(this.cam, this.audio); this.bolsa = new Inventario(this); this.quebra = new Quebra(this); this.E = this.novo();
  }
  // ------------------------------------------------------------ estado e save
  novo() {
    const lug = this.sorteiaLugares(), sala = (o) => H.roomAt(LUGARES[o][lug[o]][0], LUGARES[o][lug[o]][2], LUGARES[o][lug[o]][1]), certos = this.sorteiaCertos(sala), notas = baralha(BILHETES.filter((b) => b.d).map((b) => b.id)).slice(0, 3);
    return { v: 1, cap: 1, notas: [], itens: [], chaves: [], alicate: false, lanterna: false, abertas: ['porao'], certos, desenhos: Object.fromEntries(notas.map((n, i) => [n, certos[i]])), lug, soltos: {}, mesa: [null, null, null], f: {}, pos: null, luz: true, tv: 0, msgs: [] };
  }
  // em qual dos seus lugares cada coisa da casa está. Duas nunca ficam uma em cima da outra
  sorteiaLugares() { const lug = {}, usados = []; for (const o of baralha(Object.keys(LUGARES))) { const l = LUGARES[o], i = baralha(l.map((_, k) => k)).find((k) => usados.every((q) => Math.hypot(q[0] - l[k][0], q[1] - l[k][1], q[2] - l[k][2]) > 0.3)) ?? 0; lug[o] = i; usados.push(l[i]); } return lug; }
  // as três do ritual: cada uma num cômodo, e nunca todas no mesmo andar
  sorteiaCertos(sala) { for (;;) { const c = baralha(Object.keys(OBJETOS)).slice(0, 3), s = c.map(sala); if (new Set(s.map((q) => q?.id)).size === 3 && new Set(s.map((q) => q?.l)).size > 1) return c; } }
  // estado de quem já passou pelos capítulos anteriores
  noCapitulo(cap) {
    const E = this.novo(); E.cap = cap; E.f.prologo = 1; const p = (n, ...k) => { if (cap > n) k.forEach((f) => f()); }, chave = (id) => { E.chaves.push(id); E.abertas.push(...CHAVES[id].abre); };
    p(2, () => E.notas.push(1, 2, 3), () => [...BUSCA, 'cima'].forEach(chave)); p(3, () => E.notas.push(4, 5)); p(4, () => E.notas.push(6), () => chave('garagem')); p(5, () => E.notas.push(7, 8, 9), () => ['oficina', 'biblioteca', 'frente', 'sotao'].forEach(chave), () => { E.alicate = true; }); E.lanterna = E.casa = cap > 4; return E;
  }
  salvo() { const e = guarda.le('hist', null); if (!(e?.v === 1 && e.cap >= 1 && e.cap <= 6)) return null; if (!e.lug) { e.lug = this.sorteiaLugares(); delete e.spots; } /* jogo salvo antes dos lugares por cômodo */ return e; }
  get liberado() { return guarda.le('cap', 0); }
  salva(quieto) {
    this.avanco = this.t;
    if (this.cac.modo !== 'fora' && this.cac.modo !== 'dutos') { this.pendente = true; return; } this.pendente = false; const { me, E } = this; E.pos = [me.x, me.y, me.z, me.yaw].map((n) => +n.toFixed(2)); E.msgs = this.cel.msgs.slice(-40); guarda.poe('hist', E); guarda.poe('cap', Math.max(this.liberado, E.cap)); if (!quieto) { const s = $('#salvo'); s.classList.add('on'); clearTimeout(this.ts); this.ts = setTimeout(() => s.classList.remove('on'), 2200); }
  }

  // ------------------------------------------------------------ tempo: tudo o que espera para quando se sai ou morre
  w(s) { return this.ate(() => false, s); }
  ate(cond, lim = Infinity) { let e; const p = new Promise((res, rej) => { e = { cond, fim: this.t + lim, res, rej }; }); p.catch(() => {}); this.esperas.add(e); return p; }
  fundo(g) { const r = { g, e: null }; this.fundos.add(r); return () => this.fundos.delete(r); }
  corta(erro) { const l = [...this.esperas]; this.esperas.clear(); this.fundos.clear(); for (const e of l) e.rej(erro); }
  para() {
    this.cata?.larga(); this.world.quarta(false); this.world.gavetas.zera(); for (const a of [this.nor, this.cac, this.hom]) if (a) { a.toque = a.olho = null; a.semFreio = a.encara = a.arromba = false; } this.palmando = this.esperaMenina = this.naLinha = this.pingando = this.contando = this.revelando = this.abrindoMala = this.cacando = this.vigiando = this.vigiaEmps = this.empurrando = this.noConto = this.buzinando = this.nemFoi = false; this.avanco = 0; this.achaEsta = this.subindo = false; this.cacaN = this.plantada = 0; this.olhouN = this.revistando = this.tocou = this.entrouEm = undefined; for (const a of [this.nor, this.cac]) a.avulso = false; this.xT = 0; this.pags = null; this.pensou = this.ouvido = this.escapou = undefined; this.me.arfa = 0; this.comendo = this.falaComendo = null; this.falha = this.pz = null; if (this.negro?.parent) this.escondePorta(); this.world.guarda(null); this.world.geral = true; this.world.fundura(null); this.cac.p.duto = null; this.nor.oculta = false; this.world.acesas = null; this.world.ints = {}; this.world.semForca = this.corte = false; for (const l of this.world.lamps) { l.muda = false; if (l.antes) { [l.k, l.forte] = l.antes; l.antes = null; } } this.tok = null; this.corta(new Parou()); this.on = false; for (const v of this.vozes) v.h?.stop(0.1); this.vozes.clear(); this.falando = 0; this.legenda(); this.nor.some(); this.cac.modo = 'fora'; this.cac.some(); this.hom?.some(); this.semSom = this.sagaz = this.esconde = this.pulavel = false; this.maosEu = null; this.me.levado = false; this.audio.dip(1, 0.1); this.seg = null; this.quedaAlvo = undefined; for (const a of [this.nor, this.cac]) { a.encara = a.livre = a.parada = a.oculta = false; a.olho = a.luz = null; a.dy = 0; a.giro = a === this.cac ? 9 : 7; a.p.olhosFechados = false; a.p.soPes(false); a.p.segura(null); } this.foco = null; this.dyn = null; this.susto = this.prazo = this.limite = this.travado = this.soEsconde = null; this.claro = false; this.nor.p.cama = null; this.nor.facho = this.cac.facho = null; this.api.facho(null); this.barulho = false; this.morte = null; this.toca = false; this.podeDiscar = false; this.plan = this.armarioAberto = this.rumos = null; this.forca = null; this.rosto = 0; this.breu = 0; this.empurrao = null; this.mistura = null; this.espEm = null; this.ultimaSala = null; this.cac.toque = null; this.cac.furia = 0; this.brasa = 0; this.olhos = this.fechadas = this.mau = null; this.luzK = 1; this.fogos = this.giz = null; this.cata && (this.cata.curva = null); this.world.board.rotation.y = 0.12; this.extras = []; this.medo = 0; this.cel.mostra(false); this.cel.k = 0; this.bolsa.fecha(); this.quebra.fecha(1);
    for (const id of [...this.coisas.keys()]) this.tira(id); for (const l of this.world.lamps) { l.apagada = false; l.acesa = 0; } this.world.tvMat.uniforms.k.value = 1; Object.assign(this.me, { preso: false, queda: 0, deita: 0, cama: null, hide: null, status: 'alive' }); this.api.paper(null); this.api.fov(74);
  }
  sair() { this.para(); this.S.solo = false; this.world.vagas = 0; $('#objetivo').classList.remove('some'); }

  inicia(E) {
    E.lanterna ??= E.cap > 4 || !!E.f.religou; E.chaves = E.chaves.filter((k) => CHAVES[k]); E.notas = E.notas.filter((n) => BILHETES.some((b) => b.id === n)); // histórias salvas por versões antigas
    this.para(); const { S, me, world, audio } = this; this.E = E; this.t = 0; this.sustoEm = this.conferido = undefined; this.objVistos = new Set(); this.objT = 0; this.f = {}; this.feito = {}; this.on = true; S.solo = true; world.vagas = MAX_LAMPS; S.phase = 'solo'; S.ended = false; S.reading = false; audio.start(); audio.endAll(0.6); audio.historia(Object.keys(FALAS).map((k) => 'f_' + k)); this.veste(E.f.prologo ? 'pijama' : 'dia'); world.setMorning(false); world.showNote(null); world.showItems({}); world.dishTarget = 0; world.ringing = false; world.surge = 1;
    for (const d of H.DOORS) world.setDoor(d.id, false, 'now'); this.esquecidas.zera(); this.trancas = new Set(H.DOORS.filter((d) => d.locked && !E.abertas.includes(d.id)).map((d) => d.id)); if (E.cap === 2) this.trancaBusca(); this.cel.msgs = [...(E.msgs || [])]; this.cel.novas = 0; this.cel.poe('inicio', {}); this.ultimoEv = ''; this.prox = 20; this.somT = 0; this.obj(''); this.quebra.mem = {}; for (const [k, G] of Object.entries(ENIGMAS)) if (E.chaves.includes(G.chave)) E.f['e_' + k] = 1; this.cenario(1);
    Object.assign(me, { crouch: false, light: E.cap > 2 && E.lanterna, stamina: 1, tired: false, pitch: 0, vx: 0, vz: 0, moving: false }); this.api.setMode('play'); this.api.show(null); this.fx.fade(1); this.luzes(null); this.roda();
  }
  async roda() {
    const tok = (this.tok = {}); try { await this.audio.ready; await this.audio.rh; if (tok !== this.tok) return; if (!this.E.f.prologo) { await this.prologo(); this.E.f.prologo = 1; } for (;;) { if (this.cenCap !== this.E.cap) this.viraCapitulo(); this.soltas(); await this['cap' + this.E.cap](); } } catch (e) { if (!(e instanceof Parou)) { console.error(e); } }
  }

  // ------------------------------------------------------------ textos
  // o idioma mudou no meio do jogo
  traduz() { const some = $('#objetivo').classList.contains('some'), vale = [...$('#objetivo').children].map((d) => d.hidden); this.pintaObj(this.objTxt || ''); $('#objetivo').classList.toggle('some', some); [...$('#objetivo').children].forEach((d, i) => { d.hidden = !!vale[i]; }); this.legenda(); if (this.S.reading && this.lendo) this.api.folha(folhaTela(...this.lendo, 2)); if (this.bolsa.aberto) this.bolsa.pinta(); if (this.quebra.aberto) this.quebra.abre(this.quebra.id); }
  // ela vai até você, onde você estiver. Para usar com yield* dentro de um fundo
  *vemAte(A, d, vel = 1.2, lim = 45) {
    const { me } = this, fim = this.t + lim, onde = () => (me.hide ? { x: me.hide.ex, y: me.hide.l * 3, z: me.hide.ez } : me), perto = () => { const p = onde(); return Math.abs(A.y - p.y) < 1.1 && Math.hypot(A.x - p.x, A.z - p.z) < d; };
    while (!perto() && this.t < fim) { const p = onde(), y = H.levelOf(p.y) * 3; if (H.findPath({ x: A.x, y: A.y, z: A.z }, { x: p.x, y, z: p.z }, (id) => this.trancas.has(id))) A.ir(p.x, y, p.z, { vel }).catch(() => {}); const t = this.t + 1.4; yield () => perto() || this.t > t; }
    A.para(); A.faz('idle'); if (perto()) return; this.fx.fade(1); yield 0.5; const q = this.atras(1.1) || [me.x, me.z]; A.por(q[0], H.levelOf(me.y) * 3, q[1]); this.fx.unfade(0.8);
  }
  obj(t) { const R = this.rumos; if (R?.era.has(t)) t = R.agora; const o = $('#objetivo'), antes = this.objTxt || ''; if (this.objTxt !== t || (t && !o.textContent)) { if (t) this.avanco = this.t; this.objTxt = t; this.pintaObj(o.textContent ? antes : ''); this.mostraObj(); } }
  // Cada dica aparece uma vez no canto, por alguns segundos, e se apaga. Depois só quem aperta Tab lê de novo. Com o tempo correndo contra ele, ela fica
  mostraObj() { const l = (this.objTxt || '').split('\n').filter(Boolean), novas = l.filter((t) => !this.objVistos.has(t)); this.objT = l.some((t) => COM_PRESSA.has(t)) ? Infinity : novas.length ? 5.5 + novas.join('').length * 0.045 : 0; for (const t of l) this.objVistos.add(t); $('#objetivo').classList.toggle('some', !this.objT); [...$('#objetivo').children].forEach((d, i) => { d.hidden = !novas.includes(l[i]) && !COM_PRESSA.has(l[i]); }); }
  // um objetivo por linha. Só a linha nova chama a atenção
  pintaObj(antes) { const v = antes.split('\n'); $('#objetivo').replaceChildren(...(this.objTxt || '').split('\n').filter(Boolean).map((t) => { const d = document.createElement('div'); d.textContent = tr(t); if (!v.includes(t)) d.className = 'novo'; return d; })); }
  // dois objetivos ao mesmo tempo. Um acontecimento pode cobrir os dois por um instante; quando ele devolve o que estava escrito, entra o que vale agora
  rumo(id, t) { const R = (this.rumos ||= { l: { garagem: '', piano: '' }, era: new Set(['']), agora: '' }), livre = R.era.has(this.objTxt || ''); R.l[id] = t; R.agora = Object.values(R.l).filter(Boolean).join('\n'); R.era.add(R.agora); if (livre) this.obj(R.agora); }
  legenda(q, t, s) { const l = $('#legenda'); this.api.say(t || '', s || 0); l.className = q ? 'q' + q : ''; if (q && q !== 'E') { const b = document.createElement('b'); b.textContent = tr({ A: 'Ashley', O: 'Ashley', P: 'Polícia', M: 'Voz na porta', C: 'Menina', R: 'Ryan' }[q]); l.prepend(b); } }

  // ------------------------------------------------------------ sons
  sfx(n, x, y, z, vol = 1, o = {}) { return this.audio.play(n, { pos: { x, y, z }, vol, ref: 2, ...o }); }
  // com a casa às escuras a voz dela diz onde ela está: baixa e abafada lá no quarto, cada vez mais alta e clara conforme ela chega
  longeDe(p) { const { me } = this, d = Math.hypot(p.x - me.x, (p.y - me.y - 1.4) * 1.6, p.z - me.z), k = clamp((d - 2.5) / 9.5, 0, 1); return { g: 0.24 + 0.76 * (1 - k) ** 1.4, hz: 20000 * 0.042 ** k }; }
  // fala com legenda. a = quem fala (ator ou ponto); solta = não espera e não atropela outra fala
  fala(id, a, solta, vol = 1, atraso = 0) { // vol também vale para a voz que sai da boca de alguém. atraso negativo pula o silêncio do começo da gravação
    const [q, , , e0, calada] = FALAS[id], ef = a?.p && solta && e0 === 't' ? 'n' : e0 /* quem está ali fala com a própria boca, não pelo telefone */, txt = legendaDe(id); if (solta && this.falando > 0.3) return Promise.resolve();
    if (!solta && q === 'E' && this.avulsa && this.falando > 0) return this.ate(() => !this.avulsa || this.falando <= 0, 6).then(() => this.w(0.3)).then(() => this.fala(id, a, solta, vol, atraso)); /* ele estava pensando em voz alta: termina a frase antes de dizer a da história */
    this.avulsa = !!solta && q === 'E'; const b = this.audio.buf['f_' + id], fv = b ? this.audio.fim('f_' + id) : 0, d = Math.max(1, b ? clamp(b.duration - CAUDA[q], fv, fv + 0.5) : 0.6 + txt.length * 0.065); this.falando = d; if (calada) this.legenda('', ''); else this.legenda(q, txt, d + 0.5); const quem = a?.p || (q === 'A' && this.nor.on ? this.nor.p : q === 'O' && this.cac.on ? this.cac.p : null); if (quem && (ef !== 'v' || a?.p)) { quem.falando = d; const f = b && faixa(id, b); quem.voz = f ? { f, x: this.audio.ctx, t0: this.audio.ctx.currentTime + atraso } : null; }
    const som = a?.som ? () => { const q = a.som(); return { vol: 1.6 * vol * q.g, hz: q.hz }; } : null /* quem fala diz como a voz chega, e isso muda enquanto ele anda */, boca = () => (ef === 's' || (ef === 'n' && !a) ? this.nuca(0.5) : a.p ? this.bocaDe(a) : a), pos = ef === 'n' || ef === 's' || ef === 'p' ? boca() : null, L = pos && this.claro ? this.longeDe(pos) : null, longe = ef === 'p' && Math.hypot(pos.x - this.me.x, (pos.y - this.me.y - 1.5) * 1.6, pos.z - this.me.z) > 7, h = this.audio.play('f_' + id, pos ? { pos, vol: som ? som().vol : (ef === 's' ? 1.5 : ef === 'p' ? 2 : 1.6) * vol * (L?.g ?? 1), ref: ef === 'p' || this.claro || a?.livre === 1 ? 6 : 2.3, livre: ef !== 'n' || this.claro || a?.livre === 1, muf: som ? som().hz : L ? L.hz : longe ? 1500 : 0, cauda: this.cauda, de: Math.max(0, -atraso) } : { vol: (ef === 't' ? 0.85 : 0.9) * vol, tel: ef === 't' && !this.cel.naOrelha, orelha: ef === 't' && this.cel.naOrelha, delay: Math.max(0, atraso), de: Math.max(0, -atraso), cauda: this.cauda }); if (h && pos) this.vozes.add({ h, boca, ate: this.t + (b?.duration || 4), cresce: L && !som ? 1.6 * vol : 0, som, u: this.t }); return this.w(d);
  }
  // a boca de quem grita acompanha o grito
  grita(a, som) { const b = this.audio.buf[som], f = b && faixa(som, b); if (f) { a.p.voz = { f, x: this.audio.ctx, t0: this.audio.ctx.currentTime }; a.p.falando = b.duration; a.p.fl = 0.85; } }
  // de onde sai a voz: a cabeça de verdade, deitada, sentada ou em pé, sempre no andar em que a pessoa está. Acima disso o som sairia abafado, como se viesse do andar de cima
  bocaDe(a) { const v = (this._bo ||= this.cam.position.clone()), r = a.p.root, y0 = H.stairAt(a.x, a.z, a.y) ? 1e9 : H.levelOf(a.y) * 3 + 1.45; if (a.p.cara && r.visible && Math.hypot(r.position.x - a.x, r.position.z - a.z) < 0.6 && Math.abs(r.position.y - a.y) < 0.6) a.p.cara.getWorldPosition(v); else v.set(a.x, a.y + 1.5, a.z); return { x: v.x, y: Math.min(v.y, y0), z: v.z }; }
  nuca(d) { const { me } = this; return { x: me.x + Math.sin(me.yaw + 0.5) * d, y: me.y + me.eye, z: me.z + Math.cos(me.yaw + 0.5) * d }; }
  // a risada na voz dela, em duas partes: o riso contido e, depois de tomar ar, a risada aberta, que morre com eco. parte: toca só uma
  risada(a, vol = 1, o = {}) { const { parte, ...q } = { ref: 3, ...o }; for (const n of parte ? [parte] : [1, 2]) this.sfx('risada' + n, a.x, a.y, a.z, vol, { ...q, delay: (q.delay || 0) + (n === 2 && !parte ? 1.16 : 0), cauda: n === 2 ? 0.6 : 0.25 }); }
  ri(a, vol = 1) { this.sfx(um(['ri2', 'ri3', 'risobaixo', 'gargalhada']), a.x, a.y + 1.5, a.z, vol, { ref: 2.6 }); }
  piso(x, z, y) { const r = H.roomAt(x, z, y); return !r || (r.fora && r.id !== 'varanda') ? 'grass' : r.floor === 'ladrilho' ? 'tile' : r.floor === 'concreto' ? 'conc' : 'wood'; }
  // a roupa de todos de uma vez: 'dia' ou 'pijama'. Descalço, o passo é mais abafado
  veste(r) { this.roupa = r; for (const a of [this.nor, this.cac, this.hom]) a?.p.veste(r); this.cel.veste(r); this.api.veste(r); }
  get descalco() { return this.roupa === 'pijama'; }
  passo(x, y, z, vol) {
    const { me } = this, l = H.levelOf(y), eu = H.levelOf(me.y); if (l === eu + 1 && H.dentro(me.x, me.y + 1, me.z)) { if (Math.hypot(x - me.x, z - me.z) < 13) this.audio.play('cima' + (1 + Math.floor(Math.random() * 8)), { vol: vol * 1.9, pos: { x, y, z }, ref: 2.6, livre: 1, rate: R(0.93, 1.07) }); return; }
    const n = this.piso(x, z, y); this.sfx(n + (1 + Math.floor(Math.random() * (n === 'tile' ? 3 : n === 'wood' ? 7 : 4))), x, y + 0.05, z, vol * (this.descalco ? 0.8 : 1), { ref: 1.7, rate: R(0.86, 1) * (this.descalco ? 0.93 : 1), ...(this.descalco && n !== 'grass' ? { muf: 1700 } : {}) });
  }
  // alguém anda no outro andar: em cima dele ou, com d = -1, embaixo
  passosCima(seg = 5, corre, d = 1) {
    const { me } = this, l = H.levelOf(me.y) + d; if (l > 2) return; const p = [...H.WANDER, ...H.WANDER2].filter(([x, y, z]) => y === l * 3 && Math.hypot(x - me.x, z - me.z) < 8 && !this.salaFechada(H.roomAt(x, z, y)?.id)), a = um(p), b = p.length > 1 ? um(p.filter((q) => q !== a)) : null; if (!b) return; const s = this, dt = corre ? 0.27 : 0.56, N = Math.min(Math.round(seg / dt), Math.ceil(Math.hypot(a[0] - b[0], a[2] - b[2]) / (corre ? 1.05 : 0.68)));
    this.fundo((function* () { for (let i = 0; i <= N; i++) { const k = i / Math.max(1, N); if (d > 0) s.passo(a[0] + (b[0] - a[0]) * k, l * 3, a[2] + (b[2] - a[2]) * k, corre ? 0.85 : 0.6); else s.sfx('wood' + (1 + Math.floor(Math.random() * 7)), a[0] + (b[0] - a[0]) * k, l * 3 + 0.05, a[2] + (b[2] - a[2]) * k, 1.5, { ref: 3, livre: 1, muf: 850, rate: R(0.8, 0.9) }); yield dt * R(0.93, 1.08); } })());
  }

  // ------------------------------------------------------------ casa
  // luzes([]) é corte: nem os interruptores funcionam. Cada cena nova esquece o que foi mexido antes
  luzes(ids) { this.corte = !!ids && !ids.length; if (ids?.includes('corredor')) ids = [...ids, 'corredorE']; this.world.ints = !ids && this.E.casa ? this.todas() : {}; this.mudas = new Set(ids ? this.world.lamps.map((l) => l.id).filter((i) => !ids.includes(i)) : []); this.energia(this.E.luz); }
  // quando a força volta, a casa inteira acende. E.casa guarda isso até ela cair de novo
  todas() { return Object.fromEntries(H.INTERRUPTORES.map((s) => [s.room, 1])); }
  energia(on) { if (on && !this.E.luz) { this.E.casa = true; this.world.ints = this.todas(); } else if (!on) this.E.casa = false; this.E.luz = this.world.geral = on; this.world.semForca = !on || this.corte; for (const l of this.world.lamps) l.muda = this.mudas.has(l.id); for (const l of this.world.lamps) if (l.id !== 'tv' && !(SEMPRE.has(l.id))) l.apagada = !on || this.mudas.has(l.id); this.tv(on ? this.E.tv : 0, 1); }
  tv(m, manter) { if (!manter) this.E.tv = m; this.world.tvMat.uniforms.k.value = m ? 1 : 0; const l = this.world.lamps.find((q) => q.id === 'tv'); l.apagada = !m; if (m) this.audio.loop('tv', m > 1 ? 'tvalta' : 'static', m > 1 ? 0.9 : 0.2, { pos: { x: 0.6, y: 1, z: 8.6 }, ref: m > 1 ? 3 : 0.8, fade: 0.2 }); else this.audio.end('tv', 0.08); }
  // capítulo 2: os cômodos cuja chave ainda não apareceu ficam trancados, em todas as portas deles
  trancaBusca() { const { E, world } = this; if (E.notas.includes(3)) return; for (const c of BUSCA) for (const id of CHAVES[c].abre) if (!E.abertas.includes(id)) { world.setDoor(id, false, 'now'); this.trancas.add(id); } }
  salaFechada(id) { const { trancas: T } = this; return !id || id === 'casinha' || id.startsWith('escada') ? true : { biblioteca: T.has('biblioteca'), garagem: T.has('garagem'), oficina: T.has('oficina') || T.has('garagem'), hospedes: T.has('hospedes'), atelie: T.has('atelie') || T.has('hospedes'), sotao: T.has('sotao'), quartinho: T.has('quartinho'), galpao: T.has('galpao') || T.has('frente'), varanda: T.has('varanda'), despensa: T.has('despensa'), banheiro: T.has('banheiro'), escritorio: T.has('escritorio') && T.has('ligacao'), infancia: T.has('infancia') && T.has('ligacao2') }[id] || false; }
  // de: quem está abrindo. A folha vai para o lado oposto ao dessa pessoa
  entreaberta(id) { return this.world.doors[id]?.mao !== undefined; }
  abre(id, how, de, vol = 0.8) { if (this.world.isOpen(id) && !this.entreaberta(id)) return; const d = H.DOOR_BY_ID[id]; this.world.setDoor(id, true, how, de); this.sfx(how === 'burst' ? 'door_burst' : id === 'portao' ? 'portao' : um(['por_abre1', 'por_abre2']), d.x, d.y + 1, d.z, how === 'burst' ? 1.3 : vol, { rate: how === 'burst' || id === 'portao' ? 1 : R(0.95, 1.05) }); }
  fecha(id, how) { if (!this.world.isOpen(id) && !this.entreaberta(id)) return; const d = H.DOOR_BY_ID[id]; this.world.setDoor(id, false, how); if (how === 'slam') { this.sfx('door_slam', d.x, d.y + 1, d.z, 1.4); return; }
    // a folha range no caminho e a batida sai no instante em que ela encosta no batente. leve: fecha sozinha, devagar
    const q = this.world.doors[id], leve = how === 'leve', sp = +how || { ligeira: 2.7, leve: 0.8 }[how] || 1.5; if (how !== 'ligeira') this.sfx(um(['por_range1', 'por_range2']), d.x, d.y + 1, d.z, leve ? 0.7 : 0.4, { rate: leve ? 0.85 : 1.1 });
    this.fundo((function* (h) { yield () => q.open || q.mao !== undefined || q.cur <= sp * 0.13; if (!q.open && q.mao === undefined) h.sfx(um(['por_fecha1', 'por_fecha2']), d.x, d.y + 1, d.z, leve ? 0.5 : how === 'ligeira' ? 1 : 0.75, { rate: R(0.96, 1.04) }); })(this));
  }
  destranca(...ids) { for (const id of ids) { this.trancas.delete(id); if (!this.E.abertas.includes(id)) this.E.abertas.push(id); } }
  portaNoCaminho(a, dx, dz) { for (const d of H.DOORS) { if (Math.abs(d.y - a.y) > 0.7 || this.world.isOpen(d.id)) continue; const X = d.axis === 'x', l = X ? a.x - d.x : a.z - d.z, n = X ? d.z - a.z : d.x - a.x, v = X ? dz : dx; if (Math.abs(l) < d.w / 2 + 0.12 && Math.abs(n) < 0.72 && n * v > 0) return d.id; } return null; }
  get sala() { const { me } = this; return H.roomAt(me.x, me.z, me.y)?.id; }
  // do lado de fora, com a casa trancada por dentro: o fim do capítulo 5
  get ilhado() { return this.E.cap === 5 && !!this.E.f.saiu; }
  get fora() { const { me } = this; return !H.dentro(me.x, me.y + 1, me.z); }

  // ------------------------------------------------------------ coisas que se usam
  poe(id, m, x, y, z, label, use, o = {}) { this.tira(id); if (m) { m.position.set(x, y, z); this.g.add(m); } const c = { id, m, x, y: y + (o.dy ?? 0.03), z, label, use, ...o }; this.coisas.set(id, c); if (m && o.pega && !o.ja && !o.em && this.olhando(c)) { c.oculta = true; m.visible = false; } return m; }
  // bilhete, chave ou objeto nunca surge na frente dele: fica guardado até ele virar o rosto ou sair do cômodo. Com a tela preta pode
  olhando(c) { return this.fx.fadeV < 0.97 && this.veVoce(c.x, c.y, c.z, 1.15, 24); }
  surge() { for (const c of this.coisas.values()) if (c.oculta && !this.olhando(c)) { c.oculta = false; c.m.visible = true; } }
  // ele está plantado olhando para o lugar: um barulho atrás dele. Se nem assim ele vira, a luz falha, e quando volta já está lá
  chamaOlhar(c) {
    if (!c?.oculta) return; this.fundo((function* (h) { const { me } = h, some = () => !c.oculta || h.coisas.get(c.id) !== c; for (const n of ['creak2', 'batida1', 'creak1']) { const f = h.t + (n === 'creak2' ? 2.5 : 6); yield () => some() || h.t > f; if (some()) return; h.sfx(n, me.x + Math.sin(me.yaw) * 2.6, me.y + 1, me.z + Math.cos(me.yaw) * 2.6, 1.1, { ref: 3, livre: 1 }); }
      const f = h.t + 7; yield () => some() || h.t > f; if (some()) return; h.api.pisca(0.8); h.sfx('static', c.x, c.y, c.z, 0.35, { ref: 2 }); yield 0.3; c.oculta = false; c.m.visible = true; })(this));
  }
  tira(id) { const c = this.coisas.get(id); if (c?.m) this.g.remove(c.m); this.coisas.delete(id); }
  tem(n) { return this.E.notas.includes(n); }
  // desabafos: aparecem no capítulo certo e ficam lá, lendo ou não
  soltas() { for (const n of BILHETES) if (n.livre && this.E.cap >= n.livre && !this.tem(n.id) && !this.coisas.has('nota' + n.id)) this.poeNota(n); if (!this.E.lanterna) this.poeLanterna(); if (this.E.cap > 1) for (const o of Object.keys(OBJETOS)) if (!this.E.itens.includes(o) && !this.coisas.has('obj_' + o)) this.poeObjeto(o); this.montaComodos(); this.montaQuebrados(); }
  poeLanterna() {
    const m = realce(lanterna3D()); m.rotation.y = 0.7; this.lz = { r: 1.7, c: [1, 0.8, 0.5], cur: 0, box: [-99, -99, -99, 99, 99, 99], ops: [], x: LANTERNA.x - Math.sin(0.7) * 0.2, y: LANTERNA.y + 0.22, z: LANTERNA.z - Math.cos(0.7) * 0.2 }; this.poe('lanterna', m, LANTERNA.x, LANTERNA.y, LANTERNA.z, 'Pegar a lanterna', () => { this.tira('lanterna'); this.E.lanterna = true; this.acende(); this.api.warn('Lanterna no inventário. F acende e apaga.', 5); if (this.cel.aberto && this.cel.estado === 'inicio') this.cel.mostra(false); }, { bias: -0.1, pega: 'lanterna' });
  }
  poeNota(n) {
    const { id } = n, m = realce(folha3D(n, this.E.desenhos[id]), '#ffe2b0', 0.42); if (n.parede !== undefined) m.rotation.y = (n.parede * PI) / 2; else { m.rotation.x = n.virado ? PI / 2 : -PI / 2; m.rotation.z = n.gira ?? (n.grande ? 0 : id * 0.7 - 1); if (n.capo) m.rotation.x -= 0.05; }
    this.poe('nota' + id, m, n.x, n.y + (n.parede === undefined ? 0.012 : 0), n.z, 'Ler o bilhete', () => this.le(id), { bias: -0.12, r: 2.3, pega: 'nota' });
  }
  bilhete(id) { if (this.tem(id)) return Promise.resolve(); const n = BILHETES.find((b) => b.id === id), k = 'nota' + id; if (this.coisas.has(k)) this.coisas.get(k).label = 'Ler o bilhete'; else this.poeNota(n); this.chamaOlhar(this.coisas.get(k)); return this.ate(() => this.tem(id) && !this.S.reading); }
  // enigma: põe o objetivo e espera ele resolver. ENIGMAS está em roteiro.js
  async enigma(id, diz = (t) => this.obj(t)) {
    const G = ENIGMAS[id], { E } = this, k = 'e_' + id; if (E.f[k]) return; diz(G.o);
    this.poe('enigma_' + id, null, G.x, G.y, G.z, G.usa, () => { if (this.emCaca || this.jogando()) this.api.warn('Agora não. Ela está atrás de você.'); else this.quebra.abre(id); }, { bias: -0.05, r: 2.3 }); await this.ate(() => E.f[k] && !this.quebra.aberto); this.tira('enigma_' + id); this.cenario();
  }
  // o que muda na casa conforme os enigmas: baú, gaveta do piano e cofre
  // o capítulo virou no meio da partida: o que só existe a partir dele entra agora, sem depender de sair e voltar
  viraCapitulo() { const cap = (this.cenCap = this.E.cap); if (cap === 6) this.montaRitual(); if (cap === 5) this.fundo((function* (h) { yield () => h.sala !== 'cozinha'; h.poeFacas(); })(this)); }
  cenario(ja) {
    const { E, world } = this, g = (id, m, x, y, z) => this.poe('cen_' + id, m, x, y, z), move = (f) => { if (ja) f(1); else this.fundo((function* () { for (let k = 0; k < 1; k = Math.min(1, k + 0.03)) { f(ease(k)); yield null; } f(1); })()); }, abriu = (id) => { const era = (this.vis ||= {})[id]; this.vis[id] = !!E.f['e_' + id]; return !ja && !era && this.vis[id]; };
    if (ja && E.f.baba) this.baba();
    if (!E.f.e_bau) { g('cadeado', cadeado3D(), 11.0, 3.29, 5.655); world.tampa.rotation.x = 0; } else { this.tira('cen_cadeado'); if (abriu('bau')) move((k) => { world.tampa.rotation.x = -1.08 * k; }); else world.tampa.rotation.x = -1.08; } this.vis ||= {}; this.vis.bau = !!E.f.e_bau;
    const gv = g('gaveta', gaveta3D(), 14.9, 0.68, 7.198), z = 7.198; if (E.f.e_piano) { if (abriu('piano')) move((k) => { gv.position.z = z + 0.14 * k; }); else gv.position.z = z + 0.14; } g('cofre', cofre3D(!!E.f.e_cofre), -2.72, 0.782, 5.42); this.montaCasinha(); this.montaRitual(); this.poeFacas(); world.quarta(true); this.cenCap = E.cap;
  }
  le(id) { const n = BILHETES.find((b) => b.id === id); this.tira('nota' + id); this.E.notas.push(id); this.S.reading = true; this.lendo = [n, this.E.desenhos[id]]; this.api.folha(folhaTela(...this.lendo, 2)); this.audio.play('paper', { vol: 0.8 }); }
  chave(id, ja) { // ja: está dentro de alguma coisa que acabou de abrir
    if (this.E.chaves.includes(id)) return Promise.resolve(); if (this.coisas.has('chave_' + id)) return this.ate(() => this.E.chaves.includes(id)); const c = CHAVES[id], k = realce(chave3D(id === 'cima' ? 3 : 1), '#ffdf9e', 1.15), g = new THREE.Group(); g.add(k); if (c.prego !== undefined) { k.rotation.x = PI / 2; g.rotation.y = (c.prego * PI) / 2; } else g.rotation.y = id.length; g.userData.realce = k.userData.realce;
    this.poe('chave_' + id, g, c.x, c.y, c.z, 'Pegar ' + (id === 'cima' ? 'as chaves' : 'a chave'), () => { this.tira('chave_' + id); this.E.chaves.push(id); this.trancou = 0; this.audio.play('chaves', { vol: 0.5, rate: 0.9 }); this.api.warn(tr('{o} no inventário.', { o: tr(c.n) }), 3); this.comenta('ch2', 1.1); }, { bias: -0.1, pega: 'chave', nome: c.n, ja, em: c.em }); if (c.em) this.world.gavetas.entreabre(c.em); this.chamaOlhar(this.coisas.get('chave_' + id)); return this.ate(() => this.E.chaves.includes(id));
  }
  alvos() {
    const { me, world } = this, o = []; if (!this.on || this.morte) return o; for (const c of this.coisas.values()) if (c.label && !c.oculta && !(c.em && !world.gavetas.aberta(c.em)) && Math.abs(c.y - me.y - 1) < 2.2) o.push({ id: 'c:' + c.id, label: typeof c.label === 'function' ? c.label() : c.label, x: c.x, y: c.y, z: c.z, r: c.r, bias: c.bias, hold: c.hold, mute: c.mute, item: !!c.pega, ...(c.pega && c.m && this.miraEm(c)) });
    if (!this.emCaca && !this.plan && me.status === 'alive') o.push(...world.gavetas.alvos(me, this.cam)); if (this.dyn) o.push(...this.dyn()); const baixo = this.debaixo; if (this.esconde) for (const h of H.HIDES) if (Math.abs(h.l * 3 - me.y) < 1 && (baixo || (h.n !== 'mesa' && h.n !== 'cama')) && (h.n !== 'carro' || this.E.f.h_gar) && (!this.soEsconde || this.soEsconde.includes(h.id))) o.push({ id: 'hide:' + h.id, label: { mesa: 'Se esconder embaixo da mesa', cama: 'Se esconder embaixo da cama', banheira: 'Se esconder na banheira', carro: 'Se esconder no carro' }[h.n] || `Se esconder no ${h.n}`, x: h.x, y: h.l * 3 + ({ mesa: 0.5, cama: 0.45, banheira: 0.6 }[h.n] || 1.2), z: h.z, r: 2.1, bias: 0.04 });
    H.INTERRUPTORES.forEach((s, i) => { if (Math.abs(s.l * 3 - me.y) < 1.2 && Math.hypot(s.x - me.x, s.z - me.z) < 2) o.push({ id: 'int:' + i, label: world.acesaEm(s.room) ? 'Apagar a luz' : 'Acender a luz', x: s.x + s.nx * 0.02, y: s.y, z: s.z + s.nz * 0.02, r: 1.6, raio: 0.1, bias: -0.1 }); });
    if (this.E.cap > 1 && me.y < -2 && !this.corte && !this.dyn && (this.E.cap !== 4 || this.E.f.ligou)) o.push({ id: 'geral', label: this.E.luz ? 'Desligar a luz da casa' : 'Ligar a luz da casa', ...QUADRO, r: 1.4, raio: 0.35 });
    if (Math.hypot(me.x - 8, me.z - 11.84) < 2 && this.podeOlhar()) o.push({ id: 'olho', label: 'Olhar pelo olho mágico', x: 8, y: 1.52, z: 11.9, r: 1.5, raio: 0.16, bias: -0.2 });
    if (!this.emCaca && !this.plan && me.status === 'alive') world.portraits.forEach((q, i) => { const p = q.g.position; if (Math.abs(p.y - me.y - 1.6) < 1 && Math.hypot(p.x - me.x, p.z - me.z) < 1.9) o.push({ id: 'quadro:' + i, label: 'Pegar o quadro', x: p.x + Math.sin(q.g.rotation.y) * 0.03, y: p.y, z: p.z + Math.cos(q.g.rotation.y) * 0.03, r: 1.6, raio: 0.3, bias: 0.06 }); });
    if (world.tvMat.uniforms.k.value && this.E.cap > 1) o.push({ id: 'tv', label: 'Desligar a TV', x: 0.6, y: 1, z: 8.6 }); return o;
  }
  // o que se pega na mão só aparece com o cursor em cima, ou quase: o meio do objeto e o tamanho dele
  miraEm(c) {
    if (!c.alvo) { const cx = new THREE.Box3(), b = new THREE.Box3(), { m } = c; m.updateWorldMatrix(true, true); const inv = m.matrixWorld.clone().invert(); m.traverse((q) => { if (!q.isMesh || q.userData.sem || q.userData.marca) return; q.geometry.boundingBox || q.geometry.computeBoundingBox(); b.copy(q.geometry.boundingBox).applyMatrix4(inv.clone().multiply(q.matrixWorld)); cx.union(b); }); if (cx.isEmpty()) return null; const t = cx.getSize(new THREE.Vector3()); c.alvo = cx.getCenter(new THREE.Vector3()); c.folga = Math.min(0.24, t.length() * 0.42); }
    const p = c.m.localToWorld(_mira.copy(c.alvo)), d = p.distanceTo(this.cam.position); return { x: p.x, y: p.y, z: p.z, raio: c.folga + Math.max(0.03, 0.032 * d) };
  }
  // seco: sem a animação de entrar e sair (cenas que já têm a sua)
  usar(id, seco) {
    const { me } = this; if (id.startsWith('gav:')) { this.world.gavetas.clica(id.slice(4), this); return; } if (id.startsWith('int:')) { this.interruptor(+id.slice(4)); return; } if (id === 'geral') { const on = !this.E.luz; this.energia(on); this.audio.play(on ? 'acende' : 'apaga', { vol: 0.9 }); return; } if (id.startsWith('door:')) { this.porta(id.slice(5)); return; } if (id.startsWith('c:')) { this.coisas.get(id.slice(2))?.use(); return; }
    if (id.startsWith('hide:')) { const h = H.HIDES.find((q) => q.id === id.slice(5)), c = this.cac; c.viuEsconder = ['caca', 'vasculha', 'procura', 'ronda'].includes(c.modo) && ((this.ve(c) && c.dist < 9) || (c.modo === 'caca' && c.visto < 0.5 && c.dist < 3.5)); if (c.viuEsconder && c.modo !== 'caca') c.cacar(undefined, 0); this.entrouEm = this.t; /* ela viu: vem direto e o arranca de lá */ if (seco) this.sfx('arm_fecha', h.x, h.l * 3 + 1, h.z, 0.7); else this.api.esconde(h, 0); this.entradas = (this.entradas || 0) + 1; me.status = 'hidden'; me.hide = h; me.yaw = h.baixo?.yaw ?? h.yaw; me.pitch = h.baixo?.pitch ?? 0; me.crouch = false; return; }
    if (id === 'unhide') { if (this.travado || !me.hide) return; const h = me.hide, como = seco || h.olho || me.preso ? null : this.aoSair(h); if (como === 'preso') return; const p = seco ? null : this.api.esconde(h, this.salto || (como === 'salto' ? 1.6 : 1)); me.status = 'alive'; me.hide = null; [me.x, me.z] = p && !h.olho ? p.chao : [h.ex, h.ez]; me.y = h.l * 3; if (h.olho) { this.api.fov(74); this.audio.play('click', { vol: 0.25, rate: 0.7 }); return; } if (seco) this.sfx('arm_abre', h.x, h.l * 3 + 1, h.z, 0.7); return; }
    if (id === 'olho' && !this.naPorta) { this.espiaFora().catch(() => {}); return; }
    if (id === 'tv') { this.audio.play('click', { vol: 0.7 }); this.tv(0); this.feito.tv = true; return; } this.feito[id] = true;
  }
  // embaixo da mesa e da cama só dá para se esconder depois que Ashley contou até dez pela primeira vez
  get debaixo() { const { E } = this; return !!(E.f.conta || E.f.v3 || E.cap > 3); }
  // não cede: trancada, ou a porta da frente depois que ele saiu
  presa(id) { return this.trancada(id) || (this.naPorta && !this.world.isOpen(id) && (id === 'frente' || id === 'fundos')) || !!(this.E.cap === 5 && this.E.f.saiu && (id === 'frente' || id === 'fundos')); }
  // trancada só vale para porta fechada: a que alguém deixou aberta ainda se empurra, e aí sim o trinco prende
  trancada(id) { return (this.trancas.has(id) || !!this.fechadas?.has(id)) && !this.world.isOpen(id) && !this.entreaberta(id); }
  // a chave do bolso que serve nesta porta trancada
  // ele só sai de casa depois de ver quem bateu na porta: até lá a chave da frente não gira
  get faltaPolicia() { const { E } = this; return E.cap === 5 && !E.f.policia && !E.f.saiu; }
  chaveDe(id) { return this.trancas.has(id) && !(this.E.cap === 5 && (this.E.f.saiu || this.faltaPolicia) && (id === 'frente' || id === 'fundos')) ? Object.keys(CHAVES).find((c) => CHAVES[c].abre.includes(id) && this.E.chaves.includes(c)) : null; }
  gira(id, k) { this.destranca(id); this.api.warn(tr('Você usou: {o}.', { o: tr(CHAVES[k].n).toLowerCase() }), 2.6); }
  porta(id) {
    const d = H.DOOR_BY_ID[id], w = this.world; if (this.E.cap === 5 && this.E.f.saiu && (id === 'frente' || id === 'fundos')) { this.forca_(d); this.api.warn('Trancada por dentro.'); return; }
    if (this.naPorta && !w.isOpen(id) && !this.trancada(id) && (id === 'frente' || id === 'fundos')) { this.api.warn('Melhor ver quem é antes de abrir.', 3); return; }
    if (this.trancada(id)) {
      const k = this.chaveDe(id); if (k) { this.sfx('destranca', d.x, d.y + 1, d.z, 1); this.gira(id, k); return; }
      if (this.faltaPolicia && this.E.chaves.includes('frente') && (id === 'frente' || id === 'fundos')) { this.forca_(d); if (!this.naPorta) this.feito.mexeuPorta = true; this.api.warn(this.naPorta ? 'Melhor ver quem é antes de abrir.' : 'A chave não gira. Alguém segura a maçaneta do lado de fora.', 3.5); return; }
      this.feito['tentou_' + id] = true; this.trancou = (this.trancou || 0) + 1; this.comenta(this.trancou > 3 ? 'ch3' : 'ch1', 1.2); this.forca_(d); if (id === 'portao') this.api.warn('Uma corrente prende o portão.'); else if (['oficinaFora', 'lateral', 'ligacao3'].includes(id)) this.api.warn('Emperrada. Não abre por aqui.'); else this.api.placa(this.nomeDaPorta(d), 'Trancada'); return;
    }
    const li = this.me.pressa ? 'ligeira' : null; if (w.isOpen(id)) this.fecha(id, li); else this.abre(id, li, this.me, 0.8); this.ouviu(d.x, d.y, d.z, 3.5);
  }
  // o nome do cômodo que fica do outro lado da porta
  nomeDaPorta(d) { const X = d.axis === 'x', s = (k) => H.roomAt(d.x + (X ? 0 : k), d.z + (X ? k : 0), d.y), l = [s(0.6), s(-0.6)], q = l.find((r) => r && r.id !== this.sala && !/^corredor|^tunel/.test(r.id)) || l.find((r) => r && r.id !== this.sala); if (d.id === 'frente') return 'Porta da frente'; if (d.id === 'fundos') return 'Porta dos fundos'; return !q ? 'Porta' : q.id === 'infancia' ? 'Quarto de criança' : q.id.startsWith('escada') && d.id === 'sotao' ? 'Sótão' : q.n; }
  // porta que não abre: andando ele testa a maçaneta com calma; correndo, sacode com força. A mão e a folha seguem as batidas do som (macaneta.js)
  forca_(d) { if (Math.abs(this.t - (this.tf ?? -9)) < 0.5) return; this.tf = this.t; const jeito = this.me.pressa ? 'pressa' : 'calma', [som, bate, dura] = um(TRANCADA[jeito]); const { me, world } = this, X = d.axis === 'x', s = Math.sign(X ? me.z - d.z : me.x - d.x) || 1, x = d.x + (X ? d.hinge * -0.35 : s * 0.12), z = d.z + (X ? s * 0.12 : d.hinge * -0.35); if (d.id === 'portao') this.sfx('corrente', x, d.y + 1, z, 0.9, { ref: 3, livre: 1 }); this.sfx(som, x, d.y + 1, z, jeito === 'calma' ? 1.25 : 1.5, { ref: 3, livre: 1 }); world.doors[d.id].tranco = { t: 0, b: bate, dura, f: jeito === 'calma' ? 0.006 : 0.017 }; if (jeito === 'pressa') this.ouviu(d.x, d.y, d.z, 7); }
  interruptor(i) {
    const { world, E } = this, s = H.INTERRUPTORES[i]; world.ints[s.room] = world.acesaEm(s.room) ? 0 : 1; this.sfx(world.ints[s.room] ? 'luz_liga' : 'luz_desliga', s.x, s.y, s.z, 1, { ref: 2, livre: 1, rate: R(0.98, 1.02) }); if (world.ints[s.room] && world.semForca && this.t > (this.ti || 0)) { this.ti = this.t + 20; this.api.warn(E.luz ? 'A luz não acende.' : 'Sem energia. Quem manda é a chave geral, no porão.', 4); }
  }
  // ele só tem lanterna depois de achar uma, no porão
  acende() { if (!this.E.lanterna) return; this.mau = null; this.luzK = 1; this.me.light = true; this.audio.play('lant_liga', { vol: 0.8 }); }
  // mau contato: a lanterna morre junto com a luz da casa. luzK é quanto ela ilumina, de 0 a 1
  morreLanterna() {
    if (!this.E.lanterna) return; const mau = (this.mau = { liga: 0 }), { me, audio } = this; this.fundo((function* (h) {
      if (me.light) { audio.play('static', { vol: 0.12 }); for (const [k, s] of [[0.3, 0.07], [0.95, 0.05], [0.1, 0.1], [0.6, 0.05], [0.04, 0.13], [0.35, 0.07], [0, 0.05]]) { h.luzK = k; yield s; } } if (h.mau !== mau) return; me.light = false; h.luzK = 1; const f = h.t + 9; yield () => h.mau !== mau || mau.liga || h.t > f; if (h.mau === mau && !mau.liga) h.api.warn('A lanterna apagou. F tenta acender de novo.', 6);
    })(this));
  }
  // ele aperta o botão e bate no cabo: um clarão fraco, nada, pisca de novo, e só depois a luz firma
  insiste() {
    const { mau, me, audio } = this, clique = (r) => { audio.play('lant_liga', { vol: 0.75, rate: r }); this.api.bate?.(1); }; if (mau.liga) { if (this.t > mau.liga + 0.25) { mau.liga = this.t; clique(1.1); } return; } mau.liga = this.t; me.light = true; this.luzK = 0; const vale = () => this.mau === mau && me.light;
    this.fundo((function* (h) {
      for (const tenta of [[[0, 0.3], [0.16, 0.07], [0, 0.8]], [[0.3, 0.06], [0, 0.09], [0.42, 0.05], [0, 0.95]], [[0.2, 0.12], [0.08, 0.1], [0.5, 0.06], [0, 0.16], [0.3, 0.22], [0.1, 0.1], [0, 0.75]], [[0.35, 0.08], [0, 0.1], [0.6, 0.06], [0.15, 0.12], [0.85, 0.07], [0.3, 0.1], [1, 0.3], [0.5, 0.06], [1, 0.1]]]) { clique(0.9 + Math.random() * 0.2); for (const [k, s] of tenta) { if (!vale()) break; if (k > h.luzK && k > 0.1) audio.play('static', { vol: 0.05 }); h.luzK = k; yield s * R(0.85, 1.2); } if (!vale()) break; }
      if (h.mau !== mau) return; if (!me.light) { mau.liga = 0; h.luzK = 1; return; } h.mau = null; h.luzK = 1; /* ainda falha umas vezes, cada vez menos */ for (let i = 0; i < 3; i++) { yield R(5, 9) * (1 + i * 0.5); if (h.mau || !me.light) break; for (const [k, s] of [[0.35, 0.05], [1, 0.07], [0.2, 0.08], [1, 0]]) { h.luzK = k; yield s; } } if (!h.mau) h.luzK = 1;
    })(this));
  }
  segura(id) { this.seg = id; this.prog = id === 'ritual' ? this.ritK || 0 : 0; }
  solta(o) { const { me, E } = this, i = E.itens.indexOf(o); if (i < 0) return; E.itens.splice(i, 1); const [x, z] = H.collide(me.x - Math.sin(me.yaw) * 0.6, me.z - Math.cos(me.yaw) * 0.6, me.y, 0.2, this.world.isOpen); E.soltos[o] = [x, H.groundY(x, z, me.y) + 0.005, z]; this.poeObjeto(o, 1); this.audio.play('click', { vol: 0.5, rate: 0.7 }); }
  tecla(c) {
    if (c === 'KeyE' && this.podeReagir) { this.mostraEspelho().catch(() => {}); return true; } const { cel } = this; if (this.toca && (c === 'KeyE' || c === 'KeyT')) { this.toca = false; return true; } if (c === 'KeyT') { if (this.podeDiscar) { this.podeDiscar = false; this.feito.discou = true; this.api.warn('', 0); cel.poe('teclado', { num: '' }); cel.mostra(true); } else if (cel.estado === 'inicio') { cel.mostra(!cel.aberto); this.api.warn('', 0); if (cel.aberto && !this.E.f.rola && cel.contatos.length > 1) { this.E.f.rola = 1; this.api.warn('A roda do mouse troca de conversa.', 4); } this.audio.play('click', { vol: 0.3, rate: 1.6 }); } return true; }
    return false;
  }

  // ------------------------------------------------------------ quem vê e quem ouve
  ve(a, ang = a.modo === 'caca' ? 2.1 : 1.12, max = 14) { const { me } = this; if (me.status !== 'alive' || !a.on) return false; const dx = me.x - a.x, dz = me.z - a.z, d = Math.hypot(dx, dz); if (d > (me.crouch && !me.light ? max * 0.55 : max) || Math.abs(me.y - a.y) > 1.7) return false; if (d > 0.9 && Math.abs(volta(Math.atan2(dx, dz) - a.yaw)) > ang) return false; return H.los({ x: a.x, y: a.y, z: a.z }, { x: me.x, y: me.y, z: me.z }, this.world.isOpen); }
  veVoce(x, y, z, ang = 0.75, max = 16) { const { cam, me } = this, dx = x - cam.position.x, dy = y - cam.position.y, dz = z - cam.position.z, d = Math.hypot(dx, dy, dz); if (d > max) return false; const f = this.frente(); if ((dx * f.x + dy * f.y + dz * f.z) / d < Math.cos(ang)) return false; if (this.fora && !H.dentro(x, y, z)) { const p = cam.position; for (let i = 1; i < 12; i++) if (H.dentro(p.x + (dx * i) / 12, p.y + (dy * i) / 12, p.z + (dz * i) / 12)) return false; return true; } return H.los({ x: me.hide?.ex ?? me.x, y: me.y, z: me.hide?.ez ?? me.z }, { x, y: H.levelOf(y - 0.3) * 3, z }, this.world.isOpen); }
  veAtor(a, ang, max) { return a.on && this.veVoce(a.x, a.y + 1.3, a.z, ang, max); }
  frente() { return this.cam.getWorldDirection((this._f ||= new THREE.Vector3())); }
  ouviu(x, y, z, raio) { if (raio > this.ruido) { this.ruido = raio; this.ondeRuido = { x, y, z }; } }
  passoMeu(corre, agacha) { const { me } = this; if (!agacha) this.ouviu(me.x, me.y, me.z, corre ? 7.5 : 2.6); }

  // ------------------------------------------------------------ caça
  get escondido() { return this.me.status === 'hidden' && !this.me.hide?.olho; }
  get emCaca() { return this.cac.modo === 'caca' || this.cac.modo === 'vasculha'; }
  // Ethan só anda pela casa. Ele descobre que consegue correr na primeira vez em que ela vem atrás dele de verdade
  get podeCorrer() { const { E } = this; return !!(E.f.corre || E.f.caca1 || E.cap > 5); }
  // antes da primeira caçada ele só apressa o passo. Com ela atrás, corre com tudo
  get trota() { const { E } = this; return E.cap < 4 && !this.emCaca; }
  aprendeCorrer() { if (this.podeCorrer) return; this.E.f.corre = 1; const { me } = this; this.fundo((function* (h) { let u = h.t, n = 0; for (const f = h.t + 9; h.t < f && n < 0.7; ) { h.api.warn('Segure Shift para correr!', 1.2); yield 0.25; if (me.run) n += h.t - u; u = h.t; } })(this)); }
  inicioCaca(a) { this.aprendeCorrer(); this.audio.loop('chase', 'caca_trilha', 0.7, { fade: 0.25 }); this.sfx('puxafaca', a.x, a.y + 1.2, a.z, 1.1); this.sfx('gargalhada', a.x, a.y + 1.5, a.z, 0.9, { delay: 0.3 }); this.audio.play('sting2', { vol: 0.8 }); this.fx.hit(0.3); this.fx.shake(0.4); this.feito.cacou = true; }
  fimCaca() { this.audio.end('chase', 5.5); /* a música vai embora aos poucos */ this.anotaSusto(); }
  sumiu() { this.feito.fugiu = true; this.escapou = this.t; if (this.pendente) this.fundo((function* (h) { yield 2; if (h.pendente) h.salva(); })(this)); }
  // na perseguição, quem é visto entrando num esconderijo é arrancado de lá; quem é achado na busca, também
  morre(a, como) {
    if (this.morte || !this.on) return; const { me, audio, fx, cac } = this; const puxa = como === 'escondido' && me.hide; this.morte = { t: 0, puxa }; this.api.paper(null); this.S.reading = false; cac.modo = 'fora'; cac.livre = true; cac.oculta = false; cac.on = false; me.preso = true; if (me.hide && !puxa) { me.x = me.hide.ex; me.z = me.hide.ez; me.hide = null; } me.status = 'alive'; audio.end('chase', 0.3); this.barulho = false; this.cel.mostra(false); this.ilumina(); for (const v of this.vozes) v.h?.stop(0.1); this.vozes.clear(); if (puxa) { this.sfx('door_burst', puxa.x, puxa.l * 3 + 1, puxa.z, 1.3, { livre: 1 }); audio.play('jumpscare2', { vol: 1, delay: 0.08 }); this.morte.sons = [[0.5, 'empurrao', 1], [0.95, 'impacto', 0.6], [1.2, 'puxafaca', 0.9]]; fx.hit(0.5); fx.shake(1); return; } audio.play('jumpscare', { vol: 1.1 }); fx.hit(0.8); fx.shake(1); this.barulho = false; this.cel.mostra(false);
  }
  uMorte(dt) {
    const M = this.morte, a = this.cac, k = Math.min(1, M.t / 0.14); dt = this.reage(M, dt); M.t += dt; /* seguem o tempo da cena, que o espelho deixa mais lento */ while (M.sons?.[0] && M.t >= M.sons[0][0]) { const [, n, v] = M.sons.shift(); this.audio.play(n, { vol: v }); } if (M.chao && !M.fim) { if (!this.noChao(M, a, dt)) return; M.t = 0; } else if (M.puxa) { this.arranca(M, a, dt); return; } else if (!M.fim && M.t >= 0.55) { this.cai(M, a); return; } if (!M.fim && !M.chao) { a.p.root.visible = true; a.p.setFace('grito'); a.p.segura('faca'); this.api.faceCam(a.p, 0.92 - k * 0.5, dt); this.rosto = 0.55; return; }
    if (!M.fim) { M.fim = 1; a.p.root.visible = a.p.crava = false; a.p.cama = null; a.livre = false; this.rosto = 0; this.me.hide = this.me.cama = null; this.extras = this.extras.filter((q) => q !== M.luz); this.fx.fade(1); this.olhos = null; this.audio.endAll(0.4); this.audio.dip(1, 0.5); this.audio.play('risobaixo', { vol: 0.6, delay: 0.5 }); this.api.phrase(this.E.cap > 4 && Math.random() < 0.4 ? 'Ela nunca se olha no espelho.' : um(MORTES)); } if (M.t > 3.5 && M.fim === 1) { M.fim = 2; this.api.phrase(''); } if (M.t > 4.3) this.inicia(this.salvo() || this.noCapitulo(this.E.cap));
  }

  // ------------------------------------------------------------ aparições
  // ela fica parada em algum lugar até ser vista; depois sai correndo
  async vulto(o) {
    const c = this.cac; await this.ate(() => !this.veVoce(o.x, o.y + 1.3, o.z, 0.95, 40), 25); if (c.modo !== 'fora' || c.on || this.veVoce(o.x, o.y + 1.3, o.z, 0.95, 40)) return; c.por(o.x, o.y, o.z, o.yaw ?? Math.atan2(this.me.x - o.x, this.me.z - o.z)).faz(o.anim || 'idle', o.face || 'sorriso'); c.p.segura(o.mao || null); c.encara = o.encara !== false; let v = 0; const viu = await this.ate(() => { if (o.gira) c.virar(this.me.x, this.me.z); if (this.veAtor(c, 0.62, o.max || 20)) v += 1 / 60; return v > (o.seg ?? 0.9) || Math.hypot(this.me.x - c.x, this.me.z - c.z) < (o.dist ?? 2.6); }, o.lim || 40);
    if (viu && o.visto) await o.visto(); await this.corre(c, o.foge); return viu;
  }
  // Ashley é de carne e osso: sai correndo e só deixa a cena quando há parede ou porta entre vocês
  aVista(a) { return this.veAtor(a, 3.15, 60); }
  async corre(a, para, o = {}) {
    const vez = a.vez, outra = () => a.vez !== vez; a.encara = false; a.olho = null; const vai = (p) => { const f = a.ir(...p, { vel: 4.4, anim: 'run', ...o }).catch(() => {}); a.suaviza(); return f; }; let p = para || this.refugio(a); if (p) vai(p); if (!o.quieta) this.ri(a, 0.8); await this.w(0.4);
    for (let i = 0; i < 5; i++) { await this.ate(() => outra() || !this.aVista(a) || a.chegou, 14); if (outra()) return; if (!this.aVista(a)) break; if ((p = this.refugio(a))) vai(p); else break; } await this.ate(() => outra() || !this.aVista(a), 15); if (!outra()) a.some();
  }
  // o canto mais perto dela que você não vê
  refugio(a) {
    const { me } = this, aqui = this.sala, l = [...H.WANDER, ...H.WANDER2].map(([x, y, z]) => ({ x, y, z, r: H.roomAt(x, z, y)?.id })).filter((q) => q.r !== aqui && !this.salaFechada(q.r) && Math.hypot(q.x - me.x, (q.y - me.y) * 2, q.z - me.z) > 3 && !this.veVoce(q.x, q.y + 1.3, q.z, 3.15, 60)).map((q) => [Math.hypot(q.x - a.x, (q.y - a.y) * 2, q.z - a.z), [q.x, q.y, q.z]]).sort((u, v) => u[0] - v[0]);
    for (const [, q] of l.slice(0, 8)) if (H.findPath({ x: a.x, y: a.y, z: a.z }, { x: q[0], y: q[1], z: q[2] }, (id) => this.trancas.has(id))) return q; return null;
  }
  // encerra a ronda sem que ela suma na sua frente
  async retira() { const c = this.cac; if (c.modo === 'cena') await this.ate(() => c.modo !== 'cena', 45); if (c.modo !== 'fora' && c.on && this.aVista(c)) { if (c.modo !== 'sobe') c.foge(); await this.ate(() => !c.on || !this.aVista(c), 25); } c.desliga(); }
  atras(d = 1) { const { me } = this; for (const r of [d, d * 0.8, d * 1.25]) for (const a of [0, 0.4, -0.4, 0.8, -0.8]) { const x = me.x + Math.sin(me.yaw + a) * r, z = me.z + Math.cos(me.yaw + a) * r; if (H.isFree(x, z, me.y) && H.los(me, { x, y: me.y, z }, this.world.isOpen)) return [x, z]; } return null; }

  // ------------------------------------------------------------ celular
  async ligacao(o) {
    const { cel, audio } = this; await this.ate(() => !this.S.reading && !this.emCaca && !this.empurrando && this.me.status === 'alive'); cel.poe('recebendo', { nome: o.nome || 'Ash', mal: o.mal }); cel.mostra(true); this.toca = true; this.fundo((function* (h) { while (h.toca) { audio.play('toque', { vol: 0.5 }); audio.play('vibra', { vol: 0.5 }); yield 2.4; } })(this)); await this.ate(() => !this.toca); audio.play('click', { vol: 0.5, rate: 1.5 }); cel.poe('ligacao', { nome: o.nome || 'Ash', mal: o.mal }); audio.loop('linha', 'linha', 0.1, { fade: 0.2 }); await this.w(0.9); for (const f of o.falas) { if (typeof f === 'number') await this.w(f); else if (typeof f === 'function') await f(); else { await this.fala(f); await this.w(0.35); } } if (cel.estado !== 'fim') { audio.end('linha', 0.1); audio.play('ocupado', { vol: 0.3 }); cel.poe('fim', { nome: o.nome || 'Ash', mal: o.mal }); await this.w(1.1); } cel.mostra(false); await this.w(0.5); cel.poe('inicio', {});
  }
  // o celular aceso na mão dela: o feixe sai da mão, vai um pouco à frente dos pés e balança com o passo
  ilumina3(dt) {
    for (const a of [this.nor, this.cac]) {
      const f = a.on && a.facho, p = a.p; if (!f) { if (a._gl) a._gl.visible = false; continue; } const o = (a._fo ||= new THREE.Vector3()), d = (a._fd ||= new THREE.Vector3()); f.baixa += (f.alvo - f.baixa) * (1 - Math.exp(-dt * 1.6)); f.yaw ??= a.yaw; const q = p.cama?.corpo3 ? Math.atan2(p.cama.f2[0], p.cama.f2[2]) : a.yaw; f.yaw += volta(q - f.yaw) * (1 - Math.exp(-dt * 9));
      p.root.updateMatrixWorld(true); p.j.haR.getWorldPosition(o); const s = this.t, y = f.yaw + 0.05 * Math.sin(s * 1.7) + 0.03 * Math.sin(s * 2.9), b = f.baixa + 0.035 * Math.sin(s * 2.3 + 1) + 0.02 * Math.min(1, p.speed) * Math.sin(s * 8.4); d.set(Math.sin(y) * Math.cos(b), -Math.sin(b), Math.cos(y) * Math.cos(b)); o.addScaledVector(d, 0.1); o.y += 0.03; this.api.facho(o, d, f.k);
      if (!a._gl) { a._gl = brilho(); this.scene.add(a._gl); } a._gl.visible = p.root.visible; a._gl.position.copy(o); a._gl.scale.setScalar(0.16);
    }
  }
  // luz suave no rosto de quem fala, para a expressão aparecer
  // luz fraca de apoio nas cenas no escuro: sobe e desce devagar, nunca acende nem apaga de uma vez
  ilumina(a, k = 0.3, c) { if (a) this.foco = { a, k, c, v: this.foco?.v || 0 }; else if (this.foco) this.foco.k = 0; }

  // ------------------------------------------------------------ barulhos da casa enquanto ela se esconde
  evento() {
    const { me, audio } = this, aqui = this.sala, longe = (x, y, z, d = 4.5) => Math.hypot(x - me.x, (y - me.y) * 1.5, z - me.z) > d && !this.veVoce(x, y + 0.6, z, 1.2);
    const L = {
      panelas: () => { if (aqui === 'cozinha' || !longe(4.7, 0, 1.9)) return 0; this.sfx('panelas', 4.7, 0.2, 1.9, 1.25, { ref: 3 }); if (!this.coisas.has('panelas')) this.poe('panelas', panelas3D(), 4.6, 0.01, 1.7); return 1; },
      louca: () => { if (aqui === 'jantar') return 0; this.sfx('louca', 15.2, 0.9, 9.4, 1.1, { ref: 2.6 }); return 1; },
      copo: () => { const [x, y, z] = um([[2.0, 0, 1.4], [10.9, 0, 1.6], [12.4, 0, 8.0], [10.6, 3, 1.3], [3.0, 3, 6.9]]); if (!longe(x, y, z)) return 0; this.sfx('vidro', x, y + 0.1, z, 1.1, { ref: 2.6 }); const n = Math.floor(R(0, 3)); this.poe('cacos' + n, copoPartido(n + 1, [x, y, z]).ja().g, x, y, z); return 1; },
      porta: () => { const d = um(H.DOORS.filter((q) => !this.trancas.has(q.id) && !['frente', 'fundos', 'portao', 'sotao'].includes(q.id) && longe(q.x, q.y, q.z) && Math.hypot(q.x - me.x, (q.y - me.y) * 1.5, q.z - me.z) < 14)); if (!d) return 0; if (this.world.isOpen(d.id)) this.fecha(d.id, 'slam'); else { this.abre(d.id); this.esquecidas.falta[d.id] = 40; } return 1; }, // a que ela abre para assustar fica aberta mais tempo
      pianada: () => { if (aqui === 'jantar') return 0; this.sfx('pianada', 14.4, 1, 6.9, 1, { ref: 3 }); return 1; },
      tv: () => { if (this.E.tv || !this.E.luz || aqui === 'sala') return 0; this.tv(2); return 1; },
      // ela apaga a luz de um cômodo vazio, de preferência uma que você acendeu
      lampada: () => { if (this.world.semForca) return 0; const l = baralha(H.INTERRUPTORES.map((q, i) => [q, i]).filter(([q]) => q.room !== aqui && Math.abs(q.y - me.y - 1.15) < 1 && this.world.acesaEm(q.room) && longe(q.x, q.y - 1, q.z, 3) && Math.hypot(q.x - me.x, q.z - me.z) < 12)).sort((a, b) => (this.world.ints[b[0].room] || 0) - (this.world.ints[a[0].room] || 0))[0]; if (!l) return 0; const [q] = l; this.world.ints[q.room] = 0; this.sfx('luz_desliga', q.x, q.y, q.z, 1.3, { ref: 2.6, rate: 0.94 }); return 1; },
      passos: () => { if (H.levelOf(me.y) > 1 || this.fora) return 0; this.passosCima(6, Math.random() < 0.3); return 1; },
      duto: () => { const p = H.DUTOS.filter((d) => Math.abs(d.y - me.y - 2.4) < 1.5 && Math.hypot(d.x - me.x, d.z - me.z) < 9); if (p.length < 2) return 0; const [a, b] = baralha(p), h = this; this.fundo((function* () { for (let i = 0; i < 4; i++) { const k = i / 3; h.sfx('duto' + (1 + i), a.x + (b.x - a.x) * k, a.y, a.z + (b.z - a.z) * k, 1, { ref: 2.6, livre: 1 }); yield 1.9; } h.world.grade(b.room, false, 1); h.sfx('grade', b.x, b.y, b.z, 0.5); })()); return 1; },
      riso: () => { const d = H.DUTOS.find((q) => q.room === aqui); if (!d) return 0; this.sfx(um(['risobaixo', 'ri2', 'giggle2']), d.x, d.y, d.z, 0.75, { ref: 1.6 }); return 1; },
      treme: () => { const d = H.DOORS.filter((q) => !this.world.isOpen(q.id) && Math.abs(q.y - me.y) < 1 && !['portao', 'galpao'].includes(q.id)).sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))[0]; if (!d || Math.hypot(d.x - me.x, d.z - me.z) > 6) return 0; this.sfx('treme', d.x, d.y + 1, d.z, 1.1, { ref: 2.2 }); return 1; },
      gaveta: () => { const d = um(H.DUTOS.filter((q) => q.room !== aqui && Math.abs(q.y - me.y) < 4 && Math.hypot(q.x - me.x, q.z - me.z) < 9)); if (!d) return 0; this.sfx('gav_abre', d.x, d.y - 1.6, d.z, 1); this.sfx('gav_fim', d.x, d.y - 1.6, d.z, 0.9, { delay: 1.2 }); return 1; },
      recado: () => { this.rec = (this.rec ?? Math.floor(R(0, 8))) + 1; this.cel.msg(RECADOS[this.rec % RECADOS.length]); return 1; },
    };
    for (const k of baralha(Object.keys(L))) if (k !== this.ultimoEv && L[k]()) { this.ultimoEv = k; this.ouvido = { k, t: this.t }; return k; } return null;
  }

  // ------------------------------------------------------------ a cada quadro
  update(dt) {
    if (!this.on) return; this.t += dt; if (this.audio.assustou) { this.audio.assustou = false; this.anotaSusto(); } if (!this.E.lanterna) this.me.light = false; this.quebra.update(dt); const { me, audio, S } = this, jogo = S.mode === 'play';
    for (const e of [...this.esperas]) { let ok = false; try { ok = e.cond(); } catch (x) { console.error(x); } if (ok || this.t >= e.fim) { this.esperas.delete(e); e.res(!!ok); } }
    for (const r of [...this.fundos]) if (!r.e || r.e()) { let n; try { n = r.g.next(); } catch (x) { console.error(x); this.fundos.delete(r); continue; } /* um acontecimento que quebra sai sozinho, sem parar os outros */ const v = n.value; if (n.done) this.fundos.delete(r); else if (typeof v === 'number') { const f = this.t + v; r.e = () => this.t >= f; } else r.e = typeof v === 'function' ? v : null; }
    if (jogo && me.status === 'alive' && !me.preso && !me.hide && !me.entra && !me.deita && !this.plan && !this.morte && !this.emCaca && !S.reading) this.esquecidas.passo(dt, [me], [me, ...[this.nor, this.cac, this.hom].filter((a) => a?.on).map((a) => ({ x: a.x, y: a.y, z: a.z, anda: !!a.rota }))]);
    if (this.objT > 0 && this.objT < 99 && S.mode === 'play' && !S.reading && !this.bolsa.aberto && (this.objT -= dt) <= 0) { this.objT = 0; $('#objetivo').classList.add('some'); }
    this.falando = Math.max(0, this.falando - dt); for (const v of this.vozes) if (this.t > v.ate) this.vozes.delete(v); else { const p = v.boca(); v.h.move(p); if (v.so && v.so() !== v.era) { v.era = v.so(); v.h.vol(v.era, 0.15); } if (v.som && this.t - v.u > 0.1) { v.u = this.t; const q = v.som(); v.h.vol(q.vol, 0.2); v.h.muf(q.hz); } if (v.cresce && this.t - v.u > 0.12) { v.u = this.t; const l = this.longeDe(p); v.h.vol(v.cresce * l.g, 0.25); v.h.muf(l.hz); } } this.surge(); if (this.morte) { this.uMorte(dt); return; }
    if (jogo && this.cac.modo !== 'fora' && !S.reading) { this.cac.pensa(dt); if (this.morte || !this.on) return; } this.ruido = Math.max(0, this.ruido - dt * 9); this.nor.update(dt); this.ilumina3(dt); this.hom?.update(dt); this.cri?.update(dt); if (!S.reading || this.cac.modo === 'fora') this.cac.update(dt); if (jogo) this.naoPlanta(dt);
    if (this.seg && jogo) { const a = this.alvos().find((q) => q.id === this.seg); if (a?.hold) { this.prog += dt / a.hold; if (this.prog >= 1) { this.prog = 0; const id = this.seg; this.seg = null; this.usar(id); } } } else if (!this.seg) this.prog = 0;
    if (this.empurrao) { const e = this.empurrao; e.t -= dt; [me.x, me.z] = H.collide(me.x + e.x * dt, me.z + e.z * dt, me.y, H.PLAYER_R, this.world.isOpen); if (e.t <= 0) this.empurrao = null; } if (this.quedaAlvo !== undefined) { me.queda += clamp(this.quedaAlvo - me.queda, -dt * 0.75, dt * 3.4); if (me.queda === this.quedaAlvo) this.quedaAlvo = undefined; }
    if (this.forca) { const f = this.forca, dx = f.x - me.x, dz = f.z - me.z, y = f.yaw ?? Math.atan2(-dx, -dz), p = f.pitch ?? Math.atan2(f.y - (me.deita || me.queda > 0 ? this.cam.position.y : me.y + me.eye), Math.hypot(dx, dz)), k = 1 - Math.exp(-dt * (f.k || 10)); me.yaw += volta(y - me.yaw) * k; me.pitch += (p - me.pitch) * k; }
    this.world.gavetas.update(dt, this);
    // medo: perto dela a imagem e o som apertam
    const c = this.cac, D = c.on && c.modo !== 'fora' ? c.dist : 99; this.medo += (clamp(1 - (D - 1) / 9, 0, 1) * (this.emCaca ? 1 : 0.75) - this.medo) * (1 - Math.exp(-dt * 4)); if (jogo && this.barulho && !this.emCaca && !this.jogando() && (this.prox -= dt) < 0 && !S.reading) { this.evento(); this.prox = R(13, 30); }
    if (jogo) { this.passaEspelho(); this.falhas(dt); this.resmunga(dt); this.pensaAlto(dt); this.luzVolta(dt); } if ((this.somT -= dt) <= 0) { this.somT = 0.4; this.ambiente(); } if (this.E.cap === 6 && jogo) this.sussurra(dt); this.cel.forte = !this.E.lanterna; this.cel.perto = me.status === 'hidden'; this.cel.colado = me.entra?.tipo === 'olho' ? 1 : me.hide?.olho ? 2 : 0; this.cel.fala = this.falando && this.cel.estado === 'ligacao'; this.cel.update(dt, this.cam, me.light && !this.breu && this.luzK > 0.1);
  }
  ambiente() {
    const { audio, me, E } = this, cine = this.S.mode === 'cine', p = this.cam.position, fora = !H.dentro(p.x, p.y, p.z), r = H.roomAt(p.x, p.z, p.y - 1.4), l = H.levelOf(p.y - 1.4), mal = E.cap > 2 && !this.world.morning; audio.lugar(fora ? 'fora' : l < 0 ? 'porao' : l > 1 ? 'sotao' : r?.floor === 'ladrilho' ? 'duro' : r?.id?.startsWith('corredor') ? 'corredor' : 'quarto');
    if (!this.semSom) { audio.loop('amb', mal ? 'amb_dark' : 'amb_house', fora ? 0.12 : mal ? 0.42 : 0.34); audio.loop('noite', 'noite', this.world.morning ? 0 : fora ? 0.55 : l < 0 ? 0 : 0.07); audio.loop('wind', 'wind', fora ? 0.22 : l > 1 ? 0.2 : mal ? 0.09 : 0.05); } if (cine) return;
    audio.loop('gel', 'geladeira', E.luz ? 0.5 : 0, { pos: { x: 5.6, y: 1, z: 0.4 }, ref: 0.9 }); audio.loop('clock', 'clock', E.cap > 1 ? 0 : 0.55, { pos: { x: 6.8, y: 1.6, z: 7.35 }, ref: 0.9 }); if (l < 1) audio.loop('forn', 'fornalha', 0.9, { pos: { x: 14.6, y: -2, z: 2 }, ref: 1.6 }); else audio.end('forn'); if (mal) audio.loop('tens', 'tensao', this.medo > 0.1 ? 0.15 + this.medo * 0.7 : 0, { fade: 1 }); else audio.end('tens'); 
    const b = this.cac.on && this.cac.modo !== 'fora' ? audio.loop('breath', 'breath', 1, { fade: 0.3, pos: { x: this.cac.x, y: this.cac.y + 1.5, z: this.cac.z }, ref: 1.2, roll: 1.8 }) : void audio.end('breath', 0.3); b?.move({ x: this.cac.x, y: this.cac.y + 1.5, z: this.cac.z });
    if (Math.random() < 0.006) { const a = R(0, 6.28); this.sfx(um(mal ? ['coruja', 'galho', 'trovao', 'cachorro'] : ['coruja', 'cachorro']), 8 + Math.cos(a) * 24, 4, 6 + Math.sin(a) * 24, 0.8, { ref: 9 }); }
  }
  sussurra(dt) { if ((this.sT = (this.sT || 0) - dt) > 0) return; this.sT = 1; const { me, E } = this; if (this.emCaca || this.falando) return; for (const o of Object.keys(OBJETOS)) { const c = this.coisas.get('obj_' + o); if (!c || this.f['s_' + o] || Math.abs(c.y - me.y - 0.8) > 1.6 || Math.hypot(c.x - me.x, c.z - me.z) > 2.6) continue; this.f['s_' + o] = 1; if (Math.random() < 0.65) { this.fala(E.certos.includes(o) ? 't5' : 't4', null, 1); this.sT = 8; } return; } }
  lamps() { const o = [...this.extras]; if (this.lz && this.coisas.has('lanterna') && !this.coisas.get('lanterna').oculta) { this.lz.cur = 0.3 + 0.12 * Math.sin(this.t * 2.1); o.push(this.lz); } /* a lanterna no chão, com a pilha fraca, ilumina um pouco em volta dela */ if (this.cata?.luz.cur > 0.01) o.push(this.cata.luz); if (this.exame?.luz.cur > 0.01) o.push(this.exame.luz); if (this.cel.lamp.cur > 0.01) o.push(this.cel.lamp); for (const a of [this.nor, this.cac]) if (a.on && a.luz) { const l = a.luz; l.x = a.x + Math.sin(a.yaw) * 0.45; l.y = a.y + 1.25; l.z = a.z + Math.cos(a.yaw) * 0.45; o.push(l); }
    if (this.foco) { const f = this.foco, d = clamp(this.t - (this.tL ?? this.t), 0, 0.1); f.v += clamp(f.k - f.v, -d * 0.07, d * 0.16); if (f.k === 0 && f.v < 0.004) this.foco = null; } this.tL = this.t;
    if (this.foco?.a.on) { const { a, v: k } = this.foco, p = this.cam.position, l = (this.lf ||= { r: 2.6, c: [1, 0.9, 0.8], cur: 0, box: [-99, -99, -99, 99, 99, 99], ops: [] }), dx = p.x - a.x, dz = p.z - a.z, d = Math.hypot(dx, dz) || 1, q = Math.min(0.8, d * 0.6); l.x = a.x + (dx / d) * q - (dz / d) * 0.25; l.y = a.y + 1.8; l.z = a.z + (dz / d) * q + (dx / d) * 0.25; l.cur = k; l.c = this.foco.c || [1, 0.9, 0.8]; o.push(l); } return o; }
  lampada(x, y, z, r, c, cur) { const l = { x, y, z, r, c, cur, box: [-99, -99, -99, 99, 99, 99], ops: [] }; this.extras.push(l); return l; }

  // ------------------------------------------------------------ cenas filmadas
  plano(a, at, b, bt, d, fov = 48) { this.plan = { a, at, b: b || a, bt: bt || at, d: d || 1, t: 0 }; this.api.fov(fov); this.cena(0); }
  cena(dt) { const p = this.plan; if (!p) return; p.t += dt; const k = ease(p.t / p.d), m = (u, v, i) => u[i] + (v[i] - u[i]) * k, s = Math.sin(this.t * 0.9) * 0.006, q = Math.sin(this.t * 0.63) * 0.006; this.cam.position.set(m(p.a, p.b, 0) + s, m(p.a, p.b, 1) + q, m(p.a, p.b, 2)); this.cam.lookAt(m(p.at, p.bt, 0) + q, m(p.at, p.bt, 1), m(p.at, p.bt, 2)); }
  filma(on) { this.api.setMode(on ? 'cine' : 'play'); if (!on) { this.plan = null; this.api.fov(74); } }
  eu(x, y, z, yaw = 0) { Object.assign(this.me, { entra: null, cama: null, x, y, z, yaw, pitch: 0, vx: 0, vz: 0, eye: H.EYE }); }
  aqui(x, y, z, yaw) { const p = this.E.pos; if (p) this.eu(...p); else this.eu(x, y, z, yaw); this.E.pos = null; }
}
for (const m of [CENAS, NOITES, SUSTOS, PARANOIA, JANELA, MENINA, CASINHA, PROCURA, RITUAL, ESPELHO, MORTE, PALMAS, DERRUBA, FACAS, GALPAO, ACORDAR, AGONIA, AMIGO, COMER, COMODOS, CACADAS]) Object.defineProperties(Historia.prototype, Object.getOwnPropertyDescriptors(m)); // com os getters

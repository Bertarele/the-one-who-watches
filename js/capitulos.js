// As cenas do modo história, na ordem em que acontecem. Cada função é um método de Historia.
import * as THREE from 'three';
import { tr } from './i18n.js';
import * as H from '../shared/house.js';
import { BILHETES, ALICATE, LANTERNA, CHAVES, OBJETOS, LUGARES, FINAIS, QUADRO } from './roteiro.js';
import { Ator } from './atores.js';
import { alicate3D, faca3D, panelas3D, realce, MODELOS } from './objetos.js';
import { makePlayer } from './characters.js';
import { ASHLEY } from './cama.js';
import { quadrilMx } from './movimento.js';
import { partitura } from './corpo3.js';
import { MARCAS } from './ritual.js';
import { copoInteiro, copoPartido, fundoDoCopo, voa } from './quebra.js';

export class Pulou extends Error {}
const PI = Math.PI, $ = (s) => document.querySelector(s), B = Object.fromEntries(BILHETES.map((b) => [b.id, b])), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), um = (l) => l[Math.floor(Math.random() * l.length)];
const PORTA = { x: 8, y: 1.1, z: 11.9 };

export const CENAS = {
  pula() { if (this.pulavel) this.corta(new Pulou()); },
  async pulando(f) { this.pulavel = true; $('#pular').hidden = false; $('#pular span').textContent = ''; try { await f(); } catch (e) { if (!(e instanceof Pulou)) throw e; } this.pulavel = false; $('#pular').hidden = true; this.legenda(); this.api.phrase(''); for (const v of this.vozes) v.h?.stop(0.1); this.vozes.clear(); this.falando = 0; },

  // ============================================================ abertura
  async prologo() {
    const { audio, fx, world, nor: A } = this, E = (this.hom ||= this.homem()); world.setMood(0); this.E.tv = 1; this.luzes(null); this.filma(true); fx.fade(1); const limpa = () => { A.some(); E.some(); A.dy = E.dy = 0; A.p.riForte = E.p.riForte = E.p.ouve = 0; A.p.jeito = E.p.jeito = null; E.p.dose = undefined; A.p.brando = 0; A.p.segura(null); E.toque = null; E.vol = 0.45; this.armarioAberto = null; for (const k of ['cacos1', 'cacos2', 'copoCai', 'cobertor']) this.tira(k); };
    await this.pulando(async () => {
      this.plano([1.5, 1.7, 20.9], [7, 3.4, 12], [4.6, 1.9, 19.6], [8, 3.3, 12], 9, 52); fx.unfade(2.5); await this.w(1.8); await this.fala('pr1'); await this.w(0.9);
      // os dois no sofá
      A.p.assento = E.p.assento = 0.53; A.p.curva = -0.12; E.p.curva = -0.2; A.por(3.37, 0, 8.2, -PI / 2).faz('sit', 'tedio'); E.por(3.07, 0, 9.0, -PI / 2).grava('espera', { sobe: 0.08, raiz: 0, face: 'tedio' }); A.encara = E.encara = true; A.olho = { x: 0.6, y: 1, z: 8.6 }; E.olho = null; E.encara = false; this.extras = []; this.lampada(1.6, 1.8, 7.4, 4, [1, 0.8, 0.55], 0.7); this.plano([1.15, 1.2, 7.5], [3.35, 1.0, 8.6], [1.5, 1.22, 7.7], [3.35, 1.02, 8.6], 8, 42); await this.w(0.4); this.fundo((function* () { yield 2.5; E.face = 'sorriso'; yield 0.7; E.encara = true; E.olho = { x: 2.75, y: 1.25, z: 8.1 }; yield 0.5; A.face = 'contente'; })()); /* o tédio dos dois, até ele ter a ideia */ await this.fala('pr2'); await this.w(0.75);
      // "Eu me escondia." ainda no sofá; "Ela gritava." nos sustos; "E a gente ria." com os dois rindo
      this.fala('pr3'); await this.w(0.95);
      // a brincadeira: sustos pequenos pela casa, vistos por ele, e os dois rindo
      E.some(); E.encara = false; E.olho = null; A.olho = null; const corte = async (x, y, z, yaw, cam, s, som, vol, como) => { const at = [x, y + 1.42, z], baixa = como?.baixa; A.p.voz = null; A.p.falando = 0; A.por(x, y, z, yaw).faz('idle', 'neutro'); A.encara = true; this.extras = []; this.lampada(cam[0], cam[1] + 0.5, cam[2], 3.4, [1, 0.8, 0.56], 0.6); if (baixa) { /* ela se encolhe: a câmera desce junto e dá espaço */ const em = [x + Math.sin(yaw) * 0.3, y + 1.0, z + Math.cos(yaw) * 0.3]; this.plano(cam, at, cam.map((c, i) => (i === 1 ? y + 1.25 : c - (at[i] - c) * 0.14)), em, 0.75, 46); } else this.plano(cam, at, cam.map((c, i) => c + (at[i] - c) * 0.2), at, 0.4, 40); await this.w(0.14); if (como?.pavor) this.apavora(A, como.pavor); else if (como) this.tropeca(A, como); else this.pula3(A); audio.play(som, { vol }); this.grita(A, som); this.fx.shake(0.35); await this.w(s); };
      await corte(3.3, 0, 1.25, 0, [2.7, 1.6, 2.7], 1.45, 'susto1', 0.62, { recua: 0.34 }); await corte(12.4, 0, 8.0, PI / 2, [13.9, 1.6, 8.3], 1.05, 'susto4', 0.55, { pavor: 0.9, baixa: 1 }); await corte(11.3, 3, 2.4, PI, [11.0, 4.6, 0.9], 0.95, 'susto2', 0.6, { pavor: 0.28 });
      this.extras = []; this.lampada(7.7, 2.2, 10.4, 4, [1, 0.78, 0.5], 0.7); this.lampada(7.2, 1.75, 9.7, 2.6, [1, 0.82, 0.6], 0.8); A.encara = false; A.p.riForte = 0.7; E.p.riForte = 0.8; A.por(7.78, 0, 8.3, -0.8).faz('rindo', 'sorriso'); E.por(6.98, 0, 8.05, 0.75).grava('riM', { raiz: 0, face: 'sorriso', rosto: 'ri2' }); this.plano([7.36, 1.48, 10.2], [7.4, 1.34, 8.2], [7.4, 1.46, 9.95], [7.4, 1.32, 8.2], 3, 38); await this.w(2.6);
      // aquele grito: dentro do armário do corredor de cima, ele espera ela passar
      for (const v of this.vozes) v.h?.stop(0.1); const M = (this.armarioAberto = { id: 'h_corredor2', lado: 0, a: 0, dentro: true }), corredor = () => { this.extras = []; this.lampada(7.5, 5.4, 4.2, 5.5, [1, 0.74, 0.46], 0.75); this.lampada(8.1, 4.9, 10.4, 3.2, [0.62, 0.72, 1], 0.3); };
      corredor(); E.some(); A.p.voz = null; A.p.falando = 0; A.p.segura('copo'); A.por(7.62, 3, 5.7, 0).faz('levacopo', 'neutro'); A.trilha([[7.56, 9.4]], { vel: 0.95, anim: 'levacopo', fim: 'levacopo', ja: 1 }); this.plano([6.84, 4.47, 7.98], [8.0, 4.42, 7.35], [6.88, 4.45, 7.98], [8.0, 4.4, 8.3], 2.9, 62); audio.play('ofego', { vol: 0.28 }); audio.play('heart', { vol: 0.5 }); await this.w(2.9);
      // ela passa; atrás dela as duas portas se abrem e ele sai pelo meio do vão, reto, e só depois contorna a folha aberta
      M.dentro = false; corredor(); A.por(7.5, 3, 8.3, 0).faz('levacopo', 'neutro'); A.trilha([[7.45, 9.35]], { vel: 0.95, anim: 'levacopo', fim: 'levacopo', ja: 1 }); E.por(6.87, 3, 7.75, PI / 2).faz('idle', 'sorriso'); E.vol = 0; E.dy = 0.07; this.plano([7.95, 4.5, 11.4], [7.15, 4.1, 8.4], [7.8, 4.5, 11.05], [7.52, 4.02, 8.4], 3, 41); this.sfx('creak3', 6.9, 4, 7.7, 0.5, { rate: 0.85, delay: 0.35 });
      this.murcha((k) => { M.a = 1.5 * k; }, 1.15); await this.w(1.0); E.p.jeito = 'pontas'; E.p.dose = 0.5; E.trilha([[7.78, 7.75], [8.02, 7.95], [8.04, 8.5]], { vel: 0.92, anim: 'walk', fim: 'idle' }); this.fundo((function* () { yield () => E.x > 7.12; const t0 = this.t; for (;;) { const k = (this.t - t0) / 0.3; if (k >= 1) break; E.dy = 0.07 * (1 - k * k * (3 - 2 * k)); yield null; } E.dy = 0; }).call(this)); await this.w(1.6);
      // o rosto dela. Ela sente que tem alguém. Ele continua de onde estava, ainda abaixado, e se ergue devagar por cima do ombro dela
      this.plano([7.5, 4.5, 10.45], [7.56, 4.46, 9.2], [7.47, 4.5, 10.3], [7.55, 4.46, 9.2], 1.6, 32); this.extras = []; this.lampada(8.25, 4.6, 10.1, 2.0, [0.8, 0.84, 1], 0.6); this.lampada(7.5, 5.4, 4.2, 5.5, [1, 0.74, 0.46], 0.7); E.dy = 0; E.trilha([[7.8, 8.76]], { vel: 0.62, anim: 'walk', ja: 1 }); this.fundo((function* (h) { yield 0.25; const t0 = h.t; for (;;) { const k = Math.min(1, (h.t - t0) / 0.9); E.p.dose = 0.5 * (1 - k * k * (3 - 2 * k)); if (k >= 1 || E.p.jeito !== 'pontas') break; yield null; } })(this)); this.sfx('creak1', 7.1, 3.1, 8.4, 0.4); await this.w(0.7); A.encara = true; A.olho = { x: 6.4, y: 4.35, z: 9.9 }; await this.w(0.75); E.para(); E.p.jeito = null; E.p.dose = undefined;
      const ombro = (n) => (v) => { A.p.j['sh' + n].getWorldPosition(v); v.y += 0.03; v.z -= 0.03; return v; }; E.faz('idle', 'grito'); E.p.falando = 0.5; E.toque = { L: ombro('L'), R: ombro('R'), k: 0, vai: 10 }; /* as mãos chegam, e no mesmo instante se ouve o Bu. Ela leva um nada para entender: aí pula, grita e larga o copo */ this.fala('bu', null, 0, 1, -0.12); await this.w(0.08); audio.play('impacto', { vol: 0.5 }); this.fx.shake(0.7); await this.w(0.13); const vidro = copoInteiro(), solto = A.p.copo.getWorldPosition(this.cam.position.clone()); A.p.copo.getWorldQuaternion(vidro.quaternion); vidro.visible = true; A.p.segura(null); this.poe('copoCai', vidro, solto.x, solto.y, solto.z); const cai = (y0, v0, para) => { const t0 = this.t, r0 = vidro.rotation.x; return this.ate(() => { const t = this.t - t0; vidro.position.y = y0 - v0 * t - 4.9 * t * t; vidro.rotation.x = r0 + t * 6; vidro.rotation.z += 0.05; return t > 0 && para(t); }, 1); }; A.olho = null; A.encara = false; this.pula3(A); this.sfx('susto3', A.x, A.y + 1.5, A.z, 1.3, { ref: 3 }); this.grita(A, 'susto3'); await cai(solto.y, -0.3, (t) => t > 0.46);
      // o copo cai e quebra
      const cx = 7.62, cz = 9.78; vidro.position.set(cx, 3.6, cz); vidro.rotation.set(0.5, 0.4, 0.7); this.extras = []; this.lampada(8.1, 4.3, 10.2, 2.8, [0.9, 0.88, 0.95], 0.8); this.plano([cx + 0.34, 3.27, cz + 0.6], [cx, 3.12, cz], [cx + 0.31, 3.24, cz + 0.54], [cx, 3.07, cz - 0.02], 0.8, 38); await cai(3.52, 1.4, () => vidro.position.y - fundoDoCopo(vidro.quaternion) < 3.0126); this.tira('copoCai'); const K = copoPartido(3, [cx, 3, cz], 0, vidro.quaternion); this.poe('cacos1', K.g, cx, 3, cz); this.fundo(voa(K, this)); this.sfx('vidro', 7.6, 3.1, 9.6, 1.3, { ref: 3 }); this.fx.shake(0.2); await this.w(0.75);
      // ele se assusta com o vidro; ela está brava
      E.toque = null; corredor(); this.lampada(8.6, 4.9, 9.9, 3, [1, 0.86, 0.7], 0.5); A.olho = null; A.por(7.42, 3, 9.72, PI).faz('assustada', 'susto'); this.tropeca(A, { recua: 0.23, de: 0.44 }); E.por(7.36, 3, 8.72, 0).faz('idle', 'susto'); E.p.ouve = 1; A.encara = true; A.olho = { x: 7.36, y: 4.5, z: 8.72 }; this.plano([9.2, 4.5, 9.75], [7.4, 4.12, 9.45], [9.05, 4.48, 9.7], [7.4, 4.15, 9.4], 6, 50); await this.w(0.8); E.face = 'neutro'; await this.w(0.2); A.grava('grita', { raiz: 0, face: 'brava' }); await this.w(0.25); await this.fala('pr7', A); E.p.ouve = 0;
      // ela vai embora e bate a porta; ele fica com o sorriso
      A.encara = false; A.olho = null; A.faz('idle', 'brava'); A.pressa = true; this.fundo((function* () { yield 1.05; E.grava('ombros', { raiz: 0 }); yield 2; if (E.anim === 'mx') E.faz('idle'); })()); /* ela já passou: ele dá de ombros, com cara de inocente */ E.encara = true; E.olho = { get x() { return A.x; }, y: 4.4, get z() { return A.z; } }; this.quartoParaDentro(); const entrou = this.entraNoQuarto(A, [[7.3, 9.45, 1.5], [7.05, 9.08, 1.7]], 1.75); this.fala('pr4'); await entrou; await A.fechaPorta('quarto', 'slam'); this.fx.shake(0.15); A.pressa = false; this.plano([8.6, 4.5, 9.9], [7.36, 4.38, 8.8], [8.35, 4.5, 9.75], [7.36, 4.4, 8.8], 4, 34); await this.w(0.5); E.face = 'sorriso'; await this.w(1.4); E.face = 'neutro'; await this.w(1.0);
      this.armarioAberto = null; E.vol = 0.45; E.encara = false; E.olho = null; this.tira('cacos1'); E.some(); A.p.segura(null);
      // sozinha
      this.extras = []; this.luzes(['quarto']); this.lampada(3.0, 4.7, 7.2, 4.4, [0.9, 0.75, 0.6], 0.4); A.encara = false; A.p.assento = 0.57; A.p.curva = 0.16; A.por(1.5, 3, 8.1, PI).grava('desespera', { de: 0.55, vel: 0.6, sobe: 0.08, raiz: 0, face: 'triste' }); this.plano([3.5, 4.2, 6.7], [1.5, 3.9, 8.45], [3.05, 4.15, 7.0], [1.5, 3.92, 8.45], 6, 44); await this.w(1.1); await this.fala('pr5'); await this.w(1.4);
      // uma noite dessas
      this.veste('pijama'); this.luzes([]); this.tv(0, 1); this.extras = []; const L = this.lampada(2.7, 4.9, 8.5, 5.5, [0.5, 0.64, 1], 1.1); E.por(1.25, 3.52, 9.35, PI / 2).faz('dorme', 'neutro'); E.p.olhosFechados = true; E.p.setLids(1); this.cobreDormindo(E); A.por(1.55, 3, 10.62, PI).faz('idle', 'neutro'); A.encara = true; A.olho = { x: 0.95, y: 4.05, z: 9.2 }; this.plano([3.3, 4.75, 7.9], [1.3, 3.95, 9.9], [2.8, 4.7, 8.2], [1.4, 4.1, 10.2], 7, 46); audio.play('creak2', { vol: 0.35, delay: 0.8 }); await this.w(1.5); await this.fala('pr6'); await this.w(0.5);
      audio.play('sobe', { vol: 0.7, rate: 1.7 }); L.cur = 0.55; this.lampada(1.2, 4.8, 9.5, 2.2, [0.6, 0.72, 1], 0.6); this.plano([1.5, 4.5, 9.55], [1.55, 4.52, 10.6], [1.52, 4.5, 9.95], [1.55, 4.53, 10.6], 4.5, 34); await this.w(1.7); A.face = 'sorriso'; await this.w(1.4); A.olho = null; await this.w(1.0); fx.fade(1); audio.play('sting2', { vol: 1 }); limpa(); this.api.phrase('The One Who Watches', 1); await this.w(4.2); this.api.phrase(''); await this.w(1.2);
    });
    fx.fade(1); limpa(); this.veste('pijama'); E.p.olhosFechados = false; this.extras = []; A.encara = false; A.olho = null; this.filma(false);
  },
  // o corpo leva o susto: encolhe, sai do chão e cai com o peso
  pula3(A) { A.faz('assustada', 'susto'); A.p.setFace('susto'); this.fundo((function* (h) { const t0 = h.t; for (;;) { const k = (h.t - t0) / 0.36; if (k >= 1) break; A.dy = Math.sin(k * PI) * 0.11; yield null; } A.dy = 0; })(this)); },
  // e este é o pavor: ela se encolhe toda, com os braços na frente do rosto
  apavora(A, vel = 1.5) { A.p.setFace('susto'); A.p.brando = 0.05; /* o corpo reage junto com o grito */ A.grava('apavora', { de: 0.34, vel, raiz: 0, face: 'susto' }).catch(() => {}); this.fundo((function* (h) { const t0 = h.t; for (;;) { const k = (h.t - t0) / 0.3; if (k >= 1) break; A.dy = Math.sin(k * PI) * 0.06; yield null; } A.dy = 0; A.p.brando = 0; })(this)); },
  // o mesmo susto, gravado com gente de verdade: ela dá de cara com ele, tropeça para trás com os braços no ar e se segura antes de cair. folga: o espaço que sobra entre os dois
  tropeca(A, { folga, recua, de = 0.36, ate = 0.82 } = {}) {
    const q = (t) => quadrilMx('ashley', 'cai', t)[2], { me } = this, m = recua ?? clamp(folga - Math.hypot(A.x - me.x, A.z - me.z), 0.14, 0.55); A.p.setFace('susto'); this.seSegura(A, A.grava('cai', { de, ate, vel: 1.05, raiz: clamp(m / Math.abs(q(ate) - q(de)), 0.3, 1.5), face: 'susto' }));
  },
  // pegaram ela pelas costas: o corpo inteiro se torce para ver quem é e, com um pulo, termina de frente para ele
  viraNoSusto(A) {
    const { me } = this, alvo = Math.atan2(me.x - A.x, me.z - A.z), y0 = A.yaw; let d = alvo - y0; while (d > 0) d -= 2 * PI; while (d < -2 * PI) d += 2 * PI; if (d > -1.7 || d < -3.65) { A.virar(me.x, me.z); A.giro = 12; this.pula3(A); return; } /* a gravação vira pela direita: se ele está do outro lado, fica o pulo */
    A.alvoYaw = undefined; A.giro = 12; A.p.setFace('susto'); const foi = A.grava('empurrada', { de: 0.3, ate: 0.62, vel: 1.2, raiz: 0, face: 'susto' });
    this.seSegura(A, foi, (function* (h) { const t0 = h.t; for (;;) { const k = Math.min(1, (h.t - t0) / 0.42); A.yaw = y0 + d * k * (2 - k); A.alvoYaw = undefined; A.dy = Math.sin(k * PI) * 0.06; if (k >= 1) break; yield null; } A.dy = 0; }));
  },
  // do tropeço para a pose de susto, sem emenda: as molas do corpo demoram mais a assentar
  seSegura(A, foi, junto) { foi.then(() => { if (A.anim !== 'mx') return; A.p.brando = 0.17; A.faz('assustada', 'susto'); if (junto) this.fundo(junto(this)); this.fundo((function* () { yield 0.6; A.p.brando = 0; })()); }).catch(() => {}); },
  homem() { const a = new Ator(makePlayer('ethan', 0), this); a.p.veste(this.roupa || 'dia'); this.scene.add(a.p.root); a.vol = 0.45; return a; },
  // a escova voa da mão dela, quica no ladrilho e fica lá
  caiEscova(A) {
    const o = A.p.escova.clone(), v = { x: -0.5, y: 1.5, z: -0.35 }; A.p.escova.updateWorldMatrix(true, false); A.p.escova.matrixWorld.decompose(o.position, o.quaternion, o.scale); o.visible = true; this.g.add(o); const chao = A.y + 0.008; let n = 0, u = this.t;
    this.fundo((function* (h) { while (n < 4) { yield null; const dt = h.t - u; u = h.t; v.y -= 9.8 * dt; o.position.x += v.x * dt; o.position.y += v.y * dt; o.position.z += v.z * dt; if (n < 2) { o.rotation.x += 9 * dt; o.rotation.z += 6 * dt; } if (o.position.y < chao && v.y < 0) { o.position.y = chao; if (n < 3) h.sfx('tile1', o.position.x, chao, o.position.z, 0.5 - 0.14 * n, { rate: 2.6 + n * 0.3 }); n++; v.y *= -0.34; v.x *= 0.5; v.z *= 0.5; if (n > 1) { o.rotation.x = 0; o.rotation.z = 0; } } } })(this));
  },
  // Ashley leva o susto: pula, solta o copo, grita
  sustoNela(A, som, como) {
    const { audio } = this; if (como !== 'vira') A.virar(this.me.x, this.me.z); A.para(); this.fala('bu', null, 0, 1, -0.18); const copo = A.p.naMao === 'copo'; if (A.p.naMao === 'escova') this.caiEscova(A);
    // o copo solta da mão dela, cai e parte no chão
    if (copo) { const o = A.p.copo.getWorldPosition(this.cam.position.clone()), K = copoPartido(5, [o.x, A.y, o.z], Math.max(0.3, o.y - A.y - 0.05)); K.bateu = () => this.sfx('vidro', o.x, A.y + 0.1, o.z, 1.1, { ref: 3 }); this.poe('cacos1', K.g, o.x, A.y, o.z); this.fundo(voa(K, this)); } A.p.segura(null); this.fundo((function* (h) { yield 0.14; if (como === 'vira') h.viraNoSusto(A); else if (como) h.tropeca(A, como); else h.pula3(A); h.sfx(som, A.x, A.y + 1.5, A.z, 1.2, { ref: 3 }); h.grita(A, som); })(this)); audio.play('impacto', { vol: 0.35 });
  },

  // ============================================================ 1. a brincadeira
  async cap1() { const f = this.E.f; this.world.setMood(0); this.E.tv = 0; this.E.luz = true; this.esconde = true; if (!f.n1) { await this.noite1(); f.n1 = 1; this.salva(); this.E.pos = null; } if (!f.n2) { await this.noite2(); f.n2 = 1; this.salva(); this.E.pos = null; } if (!f.n3) { await this.noite3(); f.n3 = 1; } this.esconde = false; this.E.cap = 2; const luz = this.E.luz; this.E.luz = true; this.salva(1); this.E.luz = luz || !this.segue; this.E.pos = null; },
  // a noite continua: solta o jogador e a cena seguinte começa de onde todos estão, sem escurecer
  // de uma noite para a outra sem corte. A luz fraca que acompanha Ashley só some, devagar, quando ninguém está olhando para ela
  emenda(A, segura) { this.segue = true; const luz = this.foco; if (luz) this.fundo((function* (h) { let t = 0, u = h.t; while (t < 1.2) { yield null; t = h.aVista(A) ? 0 : t + h.t - u; u = h.t; } if (h.foco === luz) h.ilumina(); })(this)); A.encara = false; A.giro = 7; A.p.segura(null); this.extras = []; this.forca = this.susto = null; this.f.notou = this.f.obs = 0; this.limite = this.travado = this.soEsconde = null; Object.assign(this.me, { preso: !!segura, deita: 0 }); this.tira('cobertor'); },

  // onde está a cabeça de alguém, em qualquer pose
  cabecaDe(A) { const v = this.cam.position.clone(); return () => { A.p.root.updateMatrixWorld(true); A.p.cara.getWorldPosition(v); return { x: v.x, y: v.y + 0.06, z: v.z }; }; },
  // f(k) com k de 0 a 1 em s segundos, sem segurar a cena
  murcha(f, s) { const t0 = this.t; this.fundo((function* (h) { for (;;) { const k = Math.min(1, (h.t - t0) / s); f(k * k * (3 - 2 * k)); if (k >= 1) return; yield null; } })(this)); },
  // Ashley na cama do casal, do segundo `de` ao `ate` da linha do tempo (cama.js): deitada, sentando na beira, levantando. f(t) acompanha
  naCama(A, de, ate, f) {
    const T = (A.trilho ||= partitura(ASHLEY)), t0 = this.t, por = (t) => { const d = (A.p.cama = T(t)); A.x = d.P[0]; A.y = 3; A.z = d.P[2]; A.yaw = d.yaw[0]; A.alvoYaw = undefined; f?.(t); };
    if (de === ate) { A.por(1.25, 3, 8.8); por(de); A.faz('cama'); return; } return this.ate(() => { const t = Math.min(ate, de + this.t - t0); por(t); return t >= ate; }, ate - de + 1);
  },
  // Ethan deitado, com o próprio corpo à vista
  deitaEu(yaw, t = 0) { this.eu(0.6, 3, 9.62, yaw); Object.assign(this.me, { preso: true, deita: 1, altura: 0.93, yawBase: yaw, cama: { t, k: 1 } }); },
  // a mão puxa a coberta para o lado, ele senta, põe as pernas para fora, fica um instante na beira e só então levanta
  async levantaEu(cob) {
    const { me } = this, b = me.cama, t0 = this.t, [a, , da] = cob.est, V = this.cam.position.clone(), PI2 = PI / 2, ss = (x, y, t) => { const k = clamp((t - x) / (y - x), 0, 1); return k * k * (3 - 2 * k); };
    // para onde ele olha em cada momento: [segundo, giro, altura]
    const O = [[0, -PI2 - 0.1, -0.22], [0.5, -PI2 - 0.12, -0.42], [1.6, -PI2 + 0.2, -0.4], [2.5, -PI2 - 0.1, -0.4], [3.5, -PI2 - 0.55, -0.6], [4.5, -PI + 0.35, -0.72], [5.2, -PI + 0.6, -0.3], [6.2, -PI + 0.75, -0.38], [7.5, -PI + 1.55, -0.05]], olha = (t, n) => { let i = 0; while (i < O.length - 2 && t > O[i + 1][0]) i++; return O[i][n] + (O[i + 1][n] - O[i][n]) * ss(O[i][0], O[i + 1][0], t); };
    this.forca = { get yaw() { return olha(b.t, 1); }, get pitch() { return olha(b.t, 2); }, x: 0, y: 0, z: 0, k: 7 }; b.mao = { n: 'R', p: V, k: 0 }; const X0 = cob.topo[1], J = this.api.corpo().p.j, mp = [0, 1, 2, 3, 4, 5].map(() => V.clone()); const sons = [[0.75, 'pano', 1, 9.7, 0.6], [2.2, 'creak2', 0.9, 9.7, 0.25], [4.2, 'creak1', 1.1, 9.9, 0.3], [6.3, 'creak3', 1.1, 10, 0.3]];
    await this.ate(() => { const t = (b.t = Math.min(7.8, this.t - t0)), k = ss(0.8, 1.95, t) * 0.82; cob.t = t; if (t < 0.62) { ['haR', 'daR1', 'daR2', 'dcR1', 'dcR2', 'elR'].forEach((n, i) => J[n].getWorldPosition(mp[i])); cob.bojo = { p: mp, k: 1 - ss(0.5, 0.62, t) }; } else cob.bojo = null; cob.corpo(a, 1 - ss(1.95, 2.75, t), da, k);
      // a mão recua por baixo do pano até sair pela barra, passa por cima, segura e leva a coberta por cima do corpo
      const [z, y] = cob.borda(1, 9.84, k, X0 + 0.05), yb = cob.sup(X0 + 0.02, 9.95), s2 = ss(0.44, 0.6, t), s3 = ss(0.57, 0.8, t); V.set(X0 - 0.17, yb - 0.07 + 0.13 * s2, 9.95); V.x += (X0 + 0.05 - V.x) * s3; V.y += (y + 0.035 - V.y) * s3; V.z += (Math.max(z, 9.36) - V.z) * s3; V.x += 0.08 * ss(0.85, 1.9, t); V.y += 0.05 * Math.sin(PI * ss(0.8, 1.95, t)); b.mao.k = ss(0.02, 0.44, t) * (1 - ss(1.85, 2.45, t)); while (sons[0] && t >= sons[0][0]) { const [, n, x, zz, v] = sons.shift(); this.sfx(n, x, 3.6, zz, v); } return t >= 7.8; }, 9);
    this.forca = null; me.deita = 0; me.eye = H.EYE; b.solta = true;
  },
  // Ethan começa a cena deitado ou sentado. alt = altura dos olhos. deCima é ele se levantando
  pousa(x, y, z, yaw, alt, assento = 0.45) { this.eu(x, y, z, yaw); Object.assign(this.me, { preso: true, deita: 1, altura: alt, yawBase: yaw, assento }); },
  deCima(x, z, s = 1.7) { const { me } = this, a = [me.x, me.z], t0 = this.t; this.sfx('creak2', me.x, me.y + 0.5, me.z, 0.3); return this.ate(() => { const k = Math.min(1, (this.t - t0) / s), e = k * k * (3 - 2 * k); me.x = a[0] + (x - a[0]) * e; me.z = a[1] + (z - a[1]) * e; me.deita = Math.max(0.001, 1 - k); if (k >= 1) me.deita = 0; return k >= 1; }, s + 1); },

  // ============================================================ 2. a vez dela
  // ela deixou o bilhete na geladeira antes de ligar. Ele só consegue ler depois que ela desliga
  notaGeladeira() { if (this.tem(1)) return; this.poeNota(BILHETES.find((b) => b.id === 1)); this.coisas.get('nota1').label = null; },
  async cap2() {
    const { nor: A, cac: C, me, E, cel, audio, fx } = this, segue = this.segue; this.segue = false; this.world.setMood(0); cel.hora = '22:05'; for (const id of ['quarto', 'ligacao']) this.trancas.delete(id); this.trancaBusca(); this.esconde = true;
    if (segue) {
      // continua no escuro em que ela sumiu: religar a chave, ouvir a TV ligar sozinha lá em cima e atender
      E.f.c2 = 1; this.luzes(null); this.notaGeladeira(); if (!E.luz) { /* religar é escolha dele. Sem isso a história segue no escuro, e mais tarde a luz volta sozinha */ await this.w(0.6); this.api.warn('Sempre que a chave geral cair, dá para religar a luz na sala da caldeira, no porão.', 10); let t1 = null; const t0 = this.t; await this.ate(() => { if (me.y > -1) t1 ??= this.t; else t1 = null; return E.luz || this.t - t0 > 90 || (t1 !== null && this.t - t1 > 7); }); } this.obj(''); await this.w(1.4); this.tv(1); this.sfx('static', 0.6, 1, 8.6, 0.9, { ref: 5, livre: 1 }); await this.ate(() => me.y > -1, 14); await this.w(2.2); await this.ligacao({ falas: ['c2a', 'c2b', 'c2c'] });
    } else {
      E.luz = true; E.tv = E.f.c2 ? E.tv : 1; this.luzes(null); if (this.tem(1)) this.aqui(4.9, 0, 10.5, 1.15); else { E.pos = null; this.pousa(3.3, 0, 8.6, PI / 2, 1.2, 0.53); me.light = false; } this.notaGeladeira(); if (!E.f.c2) { await this.w(0.5); E.f.c2 = 1; } fx.unfade(1.8);
      if (!this.tem(1)) { await this.w(3.2); await this.ligacao({ falas: ['c2a', 'c2b', 'c2c'] }); await this.deCima(2.6, 8.6, 1.2); this.acende(); me.preso = false; }
    }
    if (!this.tem(1)) { this.obj('Vá até a cozinha e olhe a geladeira.'); this.api.warn('T abre o celular · Tab mostra o que fazer e o que você carrega', 7); await this.bilhete(1); this.salva(); }
    if (!this.tem(2)) {
      // o bilhete em cima da máquina só pode ser lido depois do susto
      this.obj(B[1].o); const lido = this.bilhete(2), nota = this.coisas.get('nota2'), rot = nota.label; if (!E.f.lav) { nota.label = null; await this.sustoPorta(A); E.f.lav = 1; nota.label = rot; } await lido; this.salva();
    }
    this.empurroes().catch(() => {});
    if (!this.tem(3)) {
      // depois que ela foge, uns dois minutos sem nada: só a casa, as portas trancadas e as chaves. Ela só liga quando ele está no térreo, procurando
      this.esconde = true; const busca = this.procura(); busca.catch(() => {}); if (!E.f.mano) this.fundo((function* (h) { /* o irmão dele, na festa para onde os dois iam: é ele quem liga no último capítulo */ for (const m of ['Mano, cadê você e a Ash? A festa já começou!', 'A mãe mandou um beijo pra vocês dois. Mais tarde eu te ligo.']) { yield m[1] === 'a' ? 30 : 16; yield () => !h.S.reading && !h.emCaca && !h.toca && !h.falando && !h.exame?.a && h.cel.estado === 'inicio'; if (h.f.ligou || h.tem(3)) return; h.cel.msg(m, 0, 'Ryan'); if (m[1] === 'a') h.api.warn('Mensagem nova. T abre o celular.', 4); E.f.mano = 1; } })(this)); if (!E.f.eco) { await this.sossego(); this.f.ligou = 1; this.obj(''); this.esconde = false; await this.eco(); this.esconde = true; E.f.eco = 1; this.f.ligou = 0; this.salva(); this.alvoBusca(); }
      await busca; this.fundo((function* (h) { yield () => h.sala === 'corredor2'; yield 0.8; h.sfx('kid_steps', 12.4, 3.2, 8.5, 0.9); })(this)); this.obj('Entre no quarto de criança.'); await this.bilhete(3);
    }
    if (!E.chaves.includes('cima')) { await this.enigma('bau'); this.obj(''); await this.chave('cima', 1); this.salva(); }
    if (!E.f.grade) {
      this.obj(''); await this.ate(() => me.status === 'alive'); this.esconde = false; await this.w(1.1); const tubo = {}; await this.ligacao({ falas: [() => { Object.assign(tubo, this.tubo(C)); tubo.atende(); }, 'c2g', () => tubo.olha(), 'c2h', () => tubo.baixa(), 'c2i'] }); await tubo.susto(); this.esconde = true; E.f.grade = 1; this.salva();
    }
    this.obj(B[3].o);
    E.cap = 3; this.salva(1);
  },
  // a mesma fala, duas vezes: da boca dela e um instante depois no aparelho. Fora do quarto em que ela está só se ouve o aparelho. Se ele entra no meio da frase, a voz de verdade aparece
  dupla(id, perto) {
    const a = this.nor, aqui = H.roomAt(a.x, a.z, a.y)?.id, junto = () => this.sala === aqui, P = { x: a.x, y: a.y + 1.45, z: a.z }, h = this.audio.play('f_' + id, { pos: P, vol: junto() ? 2.1 : 0.0001, ref: 2.4, muf: perto ? 0 : 1500 }); if (h) this.vozes.add({ h, boca: () => P, so: () => (junto() ? 2.1 : 0.0001), ate: this.t + (this.audio.buf['f_' + id]?.duration || 4) }); return this.fala(id, null, 0, perto ? 0.8 : 1, 0.11);
  },
  // Ela liga e manda você procurar. Está dentro do guarda-roupa de vocês dois, com o telefone na orelha.
  async eco() {
    const { nor: A, me, cel, audio, world } = this, G = H.HIDES.find((q) => q.id === 'h_quarto'), Q = { x: G.ex, y: 3, z: G.ez }; let desiste = false, abriu = false;
    const zona = () => { if (this.sala === 'quarto') return 3; if (H.levelOf(me.y) !== 1) return 0; const r = H.findPath(me, Q); let L = r ? 0 : 99; for (let i = 1; r && i < r.length; i++) L += Math.hypot(r[i].x - r[i - 1].x, r[i].z - r[i - 1].z); return L < 7.5 ? 2 : 1; };
    world.guarda('h_quarto'); const casal = [0, 3, 6, 6.5, 6, 12], abajur = this.lampada(0.5, 4.05, 8.05, 7.5, [1, 0.7, 0.4], 2); abajur.box = casal; this.lampada(G.x - 0.35, 4.75, 9.55, 3.8, [1, 0.76, 0.5], 2.1).box = casal; A.por(G.x, 3.297, 11.67, PI).faz('aoFone', 'sorriso'); A.oculta = true; A.encara = false; A.p.segura('fone');
    await this.ligacao({ falas: ['e1', 'e2', 'e3', async () => {
      // dali em diante o celular fica na mão, no viva-voz, até ela desligar
      cel.vivaVoz(true); this.obj('Siga a voz da Ashley.'); this.api.warn('Viva-voz ligado.', 4); const t0 = this.t; let z = -1, ult = -99, dica = false, pausa = 13;
      for (let n; (n = zona()) !== 3; await this.w(0.3)) {
        const q = this.t - t0; if (q > 150) { desiste = true; break; } if (!dica && q > 45) { dica = true; await this.dupla('e11'); this.obj('Siga a voz da Ashley.'); ult = this.t; continue; }
        if (this.t - ult < (n === z ? pausa : 2)) continue; pausa = n === z ? pausa + 9 : 13; const id = z >= 0 && n > z ? (n === 2 ? 'e7' : 'e6') : n < z ? 'e5' : n === 2 ? 'e6' : 'e4'; z = n; await this.dupla(id); ult = this.t;
      }
      if (!desiste) {
        await this.w(0.4); await this.dupla('e8'); cel.vivaVoz(false); await this.w(0.6); await this.fala('e9'); await this.w(0.4); await this.dupla('e10'); cel.vivaVoz(true);
        this.poe('guarda', null, G.x, 4.1, 11.3, 'Abrir o guarda-roupa', () => { abriu = true; }); this.obj('Siga a voz da Ashley.'); const t1 = this.t; let r = t1 + 5, chama = false;
        await this.ate(() => { if (this.t > r) { r = this.t + 7; if ((chama = !chama)) this.dupla('e11').catch(() => {}); else if (this.sala === 'quarto') this.sfx('knock', G.x, 4.3, 11.6, 0.8, { muf: 1800 }); } return abriu || (this.t - t1 > 30 && this.sala === 'quarto') || this.t - t1 > 90; }); this.tira('guarda'); desiste = !abriu && this.sala !== 'quarto';
      }
      this.obj(''); if (desiste) { await this.dupla('e13'); A.oculta = false; A.p.segura(null); A.some(); return; } await this.caiDoGuarda(A, G);
    }] }); this.fundo((function* (h) { yield () => h.sala !== 'quarto' && !h.veVoce(G.x, 4.3, 11.3, 1.3, 30); h.world.guarda(null); h.extras = h.extras.filter((q) => q.box !== casal); })(this));
  },
  // leva Ethan andando até um ponto, com o corpo e os passos dele
  levaEu(x, z, vel = 1.2) {
    const { me } = this, r = H.findPath({ x: me.x, y: me.y, z: me.z }, { x, y: me.y, z }, null, this.world.folhas()) || [], pts = [...r.slice(1, -1), { x, z }]; let v = 0, u = this.t; me.levado = true;
    return this.ate(() => { const dt = this.t - u; u = this.t; let p = pts[0]; if (!p) return true; let L = 0, q = me; for (const w of pts) { L += Math.hypot(w.x - q.x, w.z - q.z); q = w; } v = Math.min(vel, v + dt * 2.6, 0.12 + Math.sqrt(2.4 * L)); const dx = p.x - me.x, dz = p.z - me.z, d = Math.hypot(dx, dz); if (d < 0.02) { pts.shift(); return !pts.length; } const m = Math.min(d, v * dt); me.x += (dx / d) * m; me.z += (dz / d) * m; return false; }, 14).then(() => { me.levado = false; });
  },
  // pula até ficar a esta distância do seu rosto
  bote(A, perto, seg = 0.2) {
    const { me } = this, x0 = A.x, z0 = A.z, t0 = this.t, dx = x0 - me.x, dz = z0 - me.z, d = Math.hypot(dx, dz) || 1; let L = perto; for (; L < d; L += 0.1) { const x = me.x + (dx / d) * L, z = me.z + (dz / d) * L, [cx, cz] = H.collide(x, z, me.y, 0.2, this.world.passa); if (Math.hypot(cx - x, cz - z) < 0.04) break; } if (L >= d) return Promise.resolve();
    const x1 = me.x + (dx / d) * L, z1 = me.z + (dz / d) * L; return this.ate(() => { const k = Math.min(1, (this.t - t0) / seg), e = k * (2 - k); A.x = x0 + (x1 - x0) * e; A.z = z0 + (z1 - z0) * e; return k >= 1; }, 1);
  },
  // um ponto livre logo abaixo da grade, de onde Ethan fica de frente para ela
  embaixo(g) {
    const { me, world } = this, y = g.l * 3; let b = null;
    for (const d of [1.36, 1.46, 1.26, 1.16]) for (const s of [0, 0.15, -0.15, 0.3, -0.3, 0.5, -0.5]) {
      const x = g.x + g.nx * d + g.nz * s, z = g.z + g.nz * d - g.nx * s, [cx, cz] = H.collide(x, z, y, H.PLAYER_R, world.passa), n = Math.abs(s) * 1.6 + Math.abs(d - 1.36); if (Math.hypot(cx - x, cz - z) > 0.02 || (b && b[0] <= n)) continue; if (H.findPath({ x: me.x, y: me.y, z: me.z }, { x, y, z }, null, world.folhas())) b = [n, x, z];
    }
    return b;
  },

  // ============================================================ 3. não olhe para trás
  async cap3() {
    const { me, E, fx, audio, cac: C } = this; this.barulho = false; E.luz = true; this.world.guarda(null); this.empurroes().catch(() => {});
    if (!E.f.empurrou) {
      this.world.setMood(0); this.luzes(E.f.pano ? this.world.lamps.map((q) => q.id).filter((i) => i !== 'atelie') : null); if (this.tem(4)) this.aqui(19.5, 3, 2.1, 0); else this.aqui(17.6, 3, 7.2, 0); fx.unfade(1.2); this.esconde = true; if (!E.f.pano && !this.tem(4)) { this.obj(B[3].o); await this.manequins(); E.f.pano = 1; this.salva(1); }
      await this.bilhete(4); await this.naoOlhe(); E.f.empurrou = 1; this.salva();
    }
    else { this.world.setMood(1); this.luzes(null); this.aqui(19.6, 3, 3.6, 0); fx.unfade(1.6); }
    this.chaveDaPassagem(); // se ele saiu antes da hora, ou se o jogo foi retomado daqui
    if (!E.f.conta && !E.f.v3 && !this.tem(5)) { await this.contagem(); E.f.conta = 1; this.salva(); await this.w(1.2); await this.fala('c3c'); await this.w(1); await this.fala('c3f'); }
    me.light = true; this.obj('Saia da casa.'); this.esconde = true;
    if (!E.f.v3) { this.fundo((function* (h) { yield () => h.sala === 'corredor2' && !h.S.reading; E.f.v3 = 1; h.vulto({ x: 7.35, y: 3, z: 1.1, anim: 'espia', face: 'riso', seg: 0.8, dist: 5 }).catch(() => {}); })(this)); }
    if (!this.tem(5)) { const p = this.bilhete(5); await this.ate(() => this.feito.tentou_frente || this.tem(5)); if (!this.tem(5)) { await this.w(0.6); await this.fala('c3d'); this.obj('Leia o bilhete.'); } await p; this.salva(); }
    this.obj(''); await this.ate(() => !C.on, 4); await this.w(1.2); this.sfx('panelas', 4.7, 0.2, 1.9, 1.4, { ref: 3.4 }); this.poe('panelas', panelas3D(), 4.6, 0.01, 1.7); await this.w(3.4); this.tv(2); fx.hit(0.15); await this.w(3); this.passosCima(5, 1); await this.w(2.6); await this.fala('c3g'); E.cap = 4; this.salva();
  },
  // ela conta até dez de cara na parede do quarto de hóspedes, ao lado do ateliê. Depois do três e do sete ela provoca; no oito a voz
  // começa a mudar; no dez ela grita, a casa inteira apaga e ela vem procurar. Quem chega perto demais adianta a conta.
  async contagem() {
    const { me, world, audio, fx, cac: C } = this, dentro = () => this.escondido, longe = () => Math.hypot(me.x - C.x, me.z - C.z) + Math.abs(me.y - C.y), colou = (d = 1.5) => !dentro() && longe() < d && H.los(me, C, world.isOpen);
    const voz = { livre: 1, get x() { return me.x + (C.x - me.x) * this.k; }, get y() { return me.y + 1.5 + (C.y - me.y) * this.k; }, get z() { return me.z + (C.z - me.z) * this.k; }, get k() { return Math.min(1, 6 / Math.max(0.1, longe())); } }; // a casa leva a voz dela até você, mesmo longe
    // de perto a voz dela enche o ouvido. De longe chega baixa, mas chega em qualquer canto da casa. Quando ela se transforma, sobe só um pouco
    let piso = 0.19; const perto = () => 1 - Math.min(1, Math.max(0, longe() - 2) / 10); voz.som = () => { const k = perto() ** 1.5; return { g: piso + (0.95 - piso) * k, hz: 2600 + 17400 * k * k }; };
    let cedo = false, facil = false; const noAtelie = () => dentro() && me.hide.id === 'h_atelie', espera = async (s) => { cedo ||= !!(await this.ate(colou, s)) && colou(); }; C.livre = false; C.p.segura(null); await this.ate(() => !this.veVoce(22.25, 4.4, 6.0, 1.25, 20) && Math.hypot(me.x - 22.25, me.z - 6) > 3, 30); C.por(22.25, 3, 6.0, PI).faz('conta', 'neutro'); C.vol = 0.6; this.esconde = true; this.obj(''); if (!this.E.luz) this.energia(true); world.ints = {}; world.acesas = { atelie: 1.6, hospedes: 1.7, corr2A: 1.2, corredorF: 1 };
    await this.fala('c3b', voz); this.obj('Esconda-se antes que ela termine de contar.'); await espera(1.4);
    for (let i = 1; i < 8 && !cedo; i++) {
      await this.fala('ct' + i, voz); await espera(i === 3 || i === 7 ? 0.8 : 1.3); if (cedo) continue;
      // ela acabou de sair de perto desse armário: avisa que não vale. Quem ficar lá é achado
      if (i > 2 && !facil && noAtelie()) {
        facil = true; C.encara = true; C.face = 'sorriso'; await this.fala('ct3c', voz); C.encara = false; C.face = 'neutro'; if (noAtelie()) { this.obj('Saia do armário e ache outro esconderijo.'); this.fundo((function* (h) { yield () => !noAtelie(); if (h.breu !== 1 && C.anim === 'conta') h.obj('Esconda-se antes que ela termine de contar.'); })(this)); } await espera(2.4); continue;
      }
      if (i !== 3 && i !== 7) continue;
      C.encara = true; C.face = 'sorriso'; await this.fala(i === 3 ? 'ct3b' : dentro() ? 'ct7b' : 'ct7c', voz); C.encara = false; C.face = 'neutro'; await espera(1);
    }
    C.faz('idle', 'neutro'); if (cedo) await this.w(0.9); audio.play('glitch', { vol: 0.35 }); const pisca = this.fundo((function* () { for (;;) { world.surge = 0.15 + Math.random() * 0.95; yield 0.04 + Math.random() * 0.17; } })()); piso = 0.28; await this.fala('ct8', voz); await this.w(1); C.face = 'riso'; C.giro = 1.5; C.virar(me.x, me.z); piso = 0.21; /* o nove e o dez já foram gravados mais fortes */ await this.fala('ct9', voz); C.encara = true; await this.w(1.3);
    piso = 0.18; this.fala('ct10', voz); C.faz('freeze', 'grito'); await this.w(0.22); this.sfx('scream', voz.x, voz.y, voz.z, 0.3 + 0.9 * perto(), { ref: 3 }); fx.shake(1); fx.hit(0.5); await this.w(0.3); pisca(); world.surge = 1; this.luzes([]); audio.play('apaga', { vol: 1 }); me.light = false; this.breu = 1; this.obj(''); await this.w(2.2); this.breu = 0;
    // vem procurar, no escuro
    C.giro = 9; C.pressa = true; C.encara = false; C.vol = 0.9; const pego = facil && noAtelie(); let achou = !dentro() || pego;
    if (!achou) {
      const e = me.hide, vai = (vel, anim) => { C.ir(e.ex, e.l * 3, e.ez, { vel, anim }).catch(() => {}); }, d = () => Math.hypot(C.x - e.ex, C.z - e.ez) + Math.abs(C.y - e.l * 3); C.face = 'riso'; if (d() > 7) { vai(4.2, 'run'); await this.ate(() => d() < 4 || C.chegou || !dentro(), 25); } vai(1.15, 'stalk'); await this.ate(() => C.chegou || !dentro(), 12);
      if (dentro()) {
        C.virar(e.cx ?? e.x, e.cz ?? e.z); C.faz('idle', 'riso'); C.encara = true; this.ilumina(C, 0.26, [0.6, 0.76, 1]); me.ofega = 1; me.arfa = 15; /* ele não consegue prender a respiração, e é ela que o entrega: a mesma de quando ela cai do alto do armário */
        await this.ate(() => !dentro(), 2.6); if (dentro()) await this.fala('k5', C); await this.ate(() => !dentro(), 2); if (dentro()) await this.fala('ct11', C); me.ofega = 0; this.ilumina(); if (dentro()) { C.giro = 5; await this.corre(C, null); }
      }
      achou = !dentro() && C.on;
    }
    if (achou) {
      if (!dentro()) this.aprendeCorrer(); C.face = 'riso'; for (const f = this.t + 12; this.t < f && !(longe() < 1.7 && (dentro() || colou(1.7))); ) { C.ir(me.hide?.ex ?? me.x, me.y, me.hide?.ez ?? me.z, { vel: 5, anim: 'run' }).catch(() => {}); await this.ate(() => longe() < 1.6, 0.35); }
      if (dentro()) { this.sfx('door_burst', me.hide.x, me.hide.l * 3 + 1, me.hide.z, 1); this.usar('unhide', 1); } this.breu = 1; audio.some(0.05, 0.2); await this.w(0.24); const p = this.diante(0.86); C.para(); C.por(p[0], me.y, p[1], Math.atan2(me.x - p[0], me.z - p[1])).faz('freeze', 'riso'); C.encara = true; me.preso = true; this.breu = 0; this.rosto = 0.5; this.forca = { x: p[0], y: me.y + 1.47, z: p[1], k: 24 }; audio.play('jumpscare2', { vol: 1 }); me.arfa = 15; fx.hit(0.6); fx.shake(0.7); await this.w(0.8);
      await this.fala('k1', C); C.faz('rindo', 'riso'); this.sfx('gargalhada', C.x, C.y + 1.5, C.z, 1, { ref: 3 }); await this.w(1.5); this.forca = null; this.rosto = 0; me.preso = false; await this.corre(C, null, { quieta: 1 });
    }
    C.some(); C.pressa = C.encara = false; C.vol = 0.75; await this.ate(() => !dentro(), 5); await this.w(0.8); audio.play('acende', { vol: 0.6 }); this.luzes(null);
  },
  diante(d) { const { me } = this; for (const r of [d, d * 0.8]) for (const a of [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.6, -1.6, 2.2, -2.2, PI]) { const x = me.x - Math.sin(me.yaw + a) * r, z = me.z - Math.cos(me.yaw + a) * r, [cx, cz] = H.collide(x, z, me.y, 0.2, this.world.isOpen); if (Math.hypot(cx - x, cz - z) < 0.06 && H.los(me, { x, y: me.y, z }, this.world.isOpen)) return [x, z]; } return [me.x - Math.sin(me.yaw) * 0.5, me.z - Math.cos(me.yaw) * 0.5]; },

  // ============================================================ 4. 190
  async cap4() {
    const { me, E, cel, audio, fx, cac: C } = this; this.world.setMood(1); this.esconde = true; this.barulho = false; this.luzes(null); this.chaveDaPassagem(); this.empurroes().catch(() => {}); this.aqui(7.9, 0, 10.6, PI); fx.unfade(1.6);
    if (!E.f.ligou) {
      this.obj('Pegue o celular (T) e ligue para a polícia.'); cel.mostra(false); this.podeDiscar = true; this.fundo((function* (h) { for (;;) { yield 25; if (!h.feito.discou && !h.S.reading) h.api.warn('T abre o celular.', 5); } })(this)); await this.ate(() => this.feito.discou); this.fundos.clear(); this.obj(''); await this.policia(); E.f.ligou = 1; await this.fala('so5'); await this.w(0.6); await this.fala('c4a'); this.salva();
    } else { this.energia(false); }
    this.torneira().catch(() => {}); // a água começa a correr na cozinha quando a casa se acalma
    this.fundo((function* (h) { yield () => H.levelOf(me.y) < 0; yield 1.5; h.passosCima(5); yield 8; h.sfx('panelas', 4.7, 0.2, 1.9, 1.2, { ref: 3, livre: 1, muf: 700 }); })(this));
    // a chave da garagem já está no lugar quando a mão dele chega ao bilhete: ele está de costas para ela
    this.fundo((function* (h) { yield () => h.tem(6) || h.cata?.q?.c?.id === 'nota6'; h.chave('garagem', 1).catch(() => {}); })(this));
    // a ordem é livre: quem chega ao quadro no escuro, só com o celular, também liga a luz
    const lanterna = async (chega) => { this.obj('Você precisa de luz. Ache uma lanterna.'); const para = this.fundo((function* (h) { while (!E.lanterna) { if (!cel.aberto && !h.S.reading) h.api.warn('T abre o celular. A tela ilumina um pouco.', 5); yield 30; } })(this)); await this.ate(() => E.lanterna || chega?.()); para(); if (E.lanterna) this.salva(); };
    if (!E.f.religou) {
      this.bilhete(6).catch(() => {}); if (!E.lanterna && !E.luz) await lanterna(() => E.luz);
      if (!E.luz) { this.obj('Religue a chave geral.'); const para = this.fundo((function* (h) { for (;;) { yield 45; if (!h.S.reading) h.api.warn('Chegue na frente do quadro de luz e aperte E.', 5); } })(this)); await this.ate(() => E.luz); para(); }
      this.obj(''); E.f.religou = 1; await this.w(1.1); this.tv(2); if (me.y < -2) await this.vulto({ x: 11.5, y: -3, z: 7.9, yaw: PI, face: 'riso', seg: 1.1, dist: 1.6, lim: 16, foge: [8.85, 0, 8.0] });
    }
    if (!E.lanterna) await lanterna();
    if (!this.tem(6)) { this.obj('Leia o bilhete ao lado do quadro de luz.'); await this.bilhete(6); } if (!E.chaves.includes('garagem')) { this.obj('Ela mandou esquentar a mão. Onde?'); await this.chave('garagem'); } E.cap = 5; this.salva();
  },
  // a janela do quarto acesa, com ela na frente da luz
  // a ligação do quintal. Na janela está a Ashley de verdade: acende a luz, chega ao vidro com o celular no ouvido e chora enquanto fala. Encosta a mão no
  // vidro, põe a mão no peito e olha para trás, com medo de ser ouvida. Quando desliga ela não some: fica olhando, vai embora andando, apaga a luz e sai do quarto
  async daJanela() {
    const { nor: A, me } = this, J = A.p.j, luz = [6.43, 4.15, 8.3], dele = () => A.virar(A.x + clamp(me.x - A.x, -5, 5), A.z + Math.max(5, me.z - A.z)), larga = () => { if (A.toque) A.toque.solta = 1; }, mao = (L, o) => { A.toque = { L, k: 0, vai: 1.7, dedos: 0.06, cot: [0.8, -1, -0.1], ...o }; };
    const vidro = () => mao((v) => v.set(A.x + 0.46, 4.08, 11.89), { punho: [-0.75, 0, 0] }), choro = () => mao((v) => J.head.localToWorld(v.set(0.05, -0.01, 0.1)), { dedos: 0.35, cot: [1, -0.6, 0.3], vai: 1.3 }), peito = () => mao((v) => J.chest.localToWorld(v.set(-0.03, 0.06, 0.155)), { dedos: 0.2, cot: [1, -0.5, 0.1] });
    A.por(5.9, 3, 8.5, -0.6).faz('idle', 'triste'); A.oculta = false; A.encara = false; A.olho = null; A.vol = 0.3; A.p.segura('fone'); A.p.ouve = 1; this.sfx('luz_liga', ...luz, 0.7, { ref: 5 }); this.naJanela(1, 3); await A.ir(3.2, 3, 11.45, { vel: 1.15, fim: 'foneTriste', lim: 9 }); dele(); A.encara = true;
    let saiu = null; await this.ligacao({ falas: [() => { dele(); vidro(); }, 'g1', larga, 0.5, peito, 'g2', larga, 0.6, () => { this.fundo((function* () { A.olho = { x: 6.2, y: 4.5, z: 8.4 }; yield 1.5; A.olho = null; yield 0.9; choro(); })()); }, 'g3', () => { saiu = this.saiDaJanela(luz); }] }); await saiu;
  },
  async saiDaJanela(luz) {
    const { nor: A } = this; A.face = 'triste'; A.p.ouve = 0; await this.w(0.5); if (A.toque) Object.assign(A.toque, { solta: 1, vai: 1.1 }); A.faz('idle', 'triste'); await this.w(1.1); A.encara = false; await A.ir(5.95, 3, 8.45, { vel: 0.8, lim: 10 }); A.virar(luz[0] + 1, luz[2]); A.toque = { R: (v) => v.set(...luz), k: 0, vai: 3.2, dedos: 0.5 }; await this.w(0.42); this.sfx('luz_desliga', ...luz, 0.7, { ref: 5 }); this.naJanela(0); A.toque.solta = 1;
    (async () => { await this.w(0.5); await A.ir(8, 3, 9, { vel: 1, lim: 8 }); A.some(); A.p.segura(null); A.toque = null; })();
  },
  // rosto: uma luz fraca junto do vidro, para dar para ver quem está ali
  naJanela(on, rosto) { this.extras = []; const q = [0, 3, 6, 6.5, 6, 12.4]; if (on) this.lampada(2.6, 4.0, 10.6, 4.5, [1, 0.72, 0.42], rosto ? 4 : 14).box = q; if (on && rosto) this.lampada(2.55, 4.75, 11.8, 2.4, [1, 0.8, 0.58], rosto).box = q; },
  // a ligação falha por um instante. Quando a linha volta, quem está do outro lado é ela. luz: o brilho do celular, nas cenas filmadas
  async interfere(luz) {
    const { cel, audio, fx } = this, P = { nome: '190', sinal: 0 }, Q = { nome: 'Ash', mal: 1, sinal: 4 }, k0 = luz?.cur, s0 = cel.dur, tela = (d) => { if (luz) luz.cur = k0 * (d === Q ? 0.12 : 1.35); else { cel.poe('ligacao', d); cel.dur = s0; } };
    audio.end('linha', 0.03); audio.play('interfere', { vol: 0.95 }); fx.hit(0.35); for (const [d, s] of [[Q, 0.06], [P, 0.12], [Q, 0.05], [P, 0.09], [Q, 0.07], [P, 0.1], [Q, 0.05], [P, 0.06]]) { tela(d); await this.w(s); } if (luz) luz.cur = k0; else tela(Q); await this.w(0.18);
  },
  async policia() {
    this.pensou = this.t + 150; (this.E.f.pens ||= {}).so5 = 2; /* o "só respira" fica guardado para o fim desta cena */ const { cel, audio, fx, me } = this, P = { nome: '190' }, f = async (id, p = 0.35) => { await this.fala(id); await this.w(p); }; /* ele digita o número e aperta o botão verde */ cel.poe('teclado', { num: '' }); cel.mostra(true); await this.w(0.75); await cel.digita('190', (s) => this.w(s)); cel.poe('discando', P); await this.w(1.3); for (let i = 0; i < 2; i++) { audio.play('chamando', { vol: 0.5 }); await this.w(2.6); } cel.poe('ligacao', P); audio.loop('linha', 'linha', 0.12, { fade: 0.2 }); await this.w(0.5);
    await f('po1'); await f('po2'); await f('po3'); await f('po4'); await f('po5'); const emCima = H.levelOf(me.y) > 0; this.passosCima(5, 0, emCima ? -1 : 1); await this.w(0.8); await f(emCima ? 'po6b' : 'po6'); audio.play('teclado', { vol: 0.35 }); await this.w(1.2); await f('po7', 0.7); audio.play('teclado', { vol: 0.35 }); await this.w(0.9); await f('po8'); await f('po9', 0.9); await f('po10', 1.5); audio.end('linha', 0.05); this.tv(0); await f('po11', 1.4);
    await this.interfere(); await f('po12', 0.3); audio.play('risada_t', { vol: 0.9 }); this.risada({ x: me.x + 1.5, y: me.y + 3.6, z: me.z - 1.5 }, 0.9, { ref: 4, livre: 1, muf: 1500, delay: 0.12 }); await this.w(3.9); await f('po13', 0.4); await f('po14', 0.7); await f('po15', 0.2); /* sem luz na casa não há chave para cair: só a lanterna dele se apaga */ if (this.E.luz) { this.energia(false); audio.play('apaga', { vol: 1 }); fx.shake(0.3); } this.morreLanterna(); cel.poe('fim', { nome: 'Ash', mal: 1 }); audio.play('ocupado', { vol: 0.35 }); await this.w(2); cel.mostra(false); await this.w(0.6); cel.poe('inicio', {});
  },

  // ============================================================ 5. a faca
  async cap5() {
    this.torneira().catch(() => {});
    const { me, E, cel, audio, fx, cac: C, S } = this; this.world.setMood(1); this.esconde = true; this.barulho = true; this.prox = 12; this.destranca('ligacao3'); this.tira('chave_passagem'); this.luzes(null); this.aqui(10.3, -3, 5.0, PI); fx.unfade(1.6); const ronda = (t) => { if (C.modo === 'fora') C.comeca(t); };
    if (!E.f.c5) { E.f.c5 = 1; this.fundo((function* (h) { yield 3; cel.msg('Adivinha o que eu peguei na cozinha.'); h.api.warn('Mensagem nova. T abre o celular.', 4); })(this)); }
    this.poeFacas(); this.contaFacas().catch(() => {}); this.empurroes().catch(() => {}); this.vigiaQuintal().catch(() => {});
    // dois caminhos abertos ao mesmo tempo: a garagem, que dá o alicate, e o piano, que dá a chave da frente. A ordem é de quem joga, e o portão pede os dois
    const ra = (t) => this.rumo('garagem', t), rb = (t) => this.rumo('piano', t); let soltou = false, bateu = false;
    const sustos = () => { if (soltou || E.f.saiu) return; soltou = true; if (!E.f.menina) this.menina().catch(() => {}); if (!E.f.palmas) this.palmas().catch(() => {}); }, porta = () => { if (bateu || E.f.policia || E.f.saiu) return; bateu = true; this.batida().catch(() => {}); }, tensao = (t) => { ronda(t); this.cacadas().catch(() => {}); };
    if (E.f.caca1 || E.chaves.includes('biblioteca')) tensao(16);
    const garagem = async () => {
      if (!this.tem(7)) { ra(B[6].o); await this.bilhete(7); } sustos();
      if (!E.chaves.includes('oficina')) { ra('Qual é a menor casa desta casa?'); const cx = this.fundo((function* (h) { for (;;) { yield () => h.sala === 'infancia' && !h.emCaca && !h.E.f.casinha; h.sfx('knock', 15.5, 3.6, 6.1, 0.5, { ref: 1.6, rate: 1.7 }); yield 9; } })(this)); await this.chaveDaCasinha(); cx(); ra(''); const g = H.DUTOS.find((q) => q.room === 'infancia'); await this.w(0.7); this.world.grade('infancia', false, 1); this.ri({ x: g.x, y: g.y - 1, z: g.z }, 0.9); this.salva(); } porta();
      if (!E.alicate) { ra('Descubra o que o avô dela guardava na oficina.'); this.poe('alicate', realce(alicate3D(), '#ffd79a', 0.5), ALICATE.x, ALICATE.y, ALICATE.z, 'Pegar o alicate', () => { this.tira('alicate'); E.alicate = true; this.api.warn('Alicate de corte no inventário.', 3); }, { bias: -0.1, pega: 'alicate', nome: 'Alicate de corte' }); this.coisas.get('alicate').m.rotation.y = 1.3; await this.ate(() => E.alicate); ra(''); this.salva(); }
      if (E.f.caca1) return;
      // ela espera na garagem enquanto ele está na oficina. Se ele já saiu de lá, a caçada vem de outro jeito
      const perto = () => this.sala === 'oficina' || this.sala === 'garagem', solta = () => !this.naPorta && !this.palmando && !this.emCaca && !this.jogando() && !['cena', 'vasculha', 'procura'].includes(C.modo); await this.ate(() => solta() || !perto(), 90); const bar = this.barulho; if (perto()) { this.barulho = false; await this.w(0.8); await this.ate(() => (this.calmo(35) && this.sala === 'oficina') || !perto(), 40); }
      if (perto() && (!E.f.h_gar || this.buzinando)) await this.ate(() => (E.f.h_gar && !this.buzinando) || !perto(), 60); /* o carro é o esconderijo dali, e só abre depois do susto */
      if (this.sala === 'oficina' && E.f.h_gar) {
        C.desliga(); C.por(22.2, 0, 9.6, -PI / 2).faz('crouch', 'sorriso'); C.p.segura('faca'); this.sfx('riscafaca', 22, 1.0, 9.6, 1.2, { ref: 3 }); await this.ate(() => this.sala === 'garagem' && me.z > 5.75 && me.status === 'alive' && !S.reading); this.feito.fugiu = false; this.visita('jogo', C, { aqui: 1, vem: [21.3, 0, 6.6] }); this.fundo((function* (h) { yield () => C.modo === 'procura'; yield 6; if (C.modo === 'procura' || C.modo === 'ronda') C.foge(); })(this)); await this.ate(() => this.feito.fugiu, 150); await this.w(1); this.prox = 9;
      }
      E.f.caca1 = 1; this.barulho = bar; tensao(12);
    };
    const piano = async () => {
      if (!this.tem(8)) { await this.w(E.f.toca ? 2 : 9); E.f.toca = 1; rb(B[7].o); const pn = this.fundo((function* (h) { for (let n = 0; ; n++) { yield () => h.sala !== 'jantar' && !h.emCaca && !h.S.reading && h.barulho; h.pn = h.sfx('piano', 14.4, 1, 6.7, 1.25, { ref: 3.4 }); const f = h.t + 15; yield () => h.sala === 'jantar' || h.t > f; if (h.sala === 'jantar') { h.pn?.stop(0.1); h.sfx('pianada', 14.4, 1, 6.7, 0.5); } yield Math.min(70, 16 + n * 12); } })(this)); await this.bilhete(8); pn(); }
      if (!E.chaves.includes('biblioteca')) { await this.enigma('piano', rb); rb(''); await this.chave('biblioteca', 1); this.salva(); } sustos(); porta(); if (!E.f.caca1) tensao(20);
      if (!this.tem(9)) { rb(B[8].o); await this.bilhete(9); }
      if (!E.chaves.includes('frente')) { await this.enigma('cofre', rb); rb(''); await this.chave('frente', 1); this.salva(); }
      // com a chave e sem o alicate, ele pode ir até o portão e ver o que falta
      if (!E.alicate) { rb(B[9].o); this.fundo((function* (h) { yield () => E.alicate || (h.fora && me.y < 1 && (h.feito.tentou_portao || Math.hypot(me.x - 8, me.z - 22) < 2.6)); if (!E.alicate) { h.api.warn('Uma corrente prende o portão.'); rb('Corte a corrente do portão.'); h.feito.viuPortao = 1; } yield () => E.alicate; if (!h.feito.viuPortao) rb(''); })(this)); }
    };
    await Promise.all([garagem(), piano()]); this.rumos = null;
    if (this.faltaPolicia) { this.obj(this.feito.viuPortao ? 'Corte a corrente do portão.' : B[9].o); porta(); await this.ate(() => !this.faltaPolicia && !this.naPorta); await this.w(2.5); }
    if (!E.f.saiu) {
      this.obj(this.feito.viuPortao ? 'Corte a corrente do portão.' : B[9].o); await this.ate(() => !this.emCaca && !this.naPorta && !this.palmando); await this.retira(); this.barulho = false; await this.w(0.6); audio.loop('sobe', 'sobe', 0.35, { fade: 4 }); const la = () => this.fora && me.y < 1; for (let i = 1; i <= 10 && !la(); i++) { cel.msg(String(i)); await this.ate(la, 2.1); } audio.end('sobe', 0.4);
      if (!la()) { cel.msg('Lá vou eu.'); const q = [[2, 0, 2.2], [14.9, 0, 11.2], [8.8, 3, 9.5], [12.3, 0, 5.4]].filter(([x, y, z]) => Math.hypot(x - me.x, z - me.z) > 6 && !this.veVoce(x, y + 1, z, 1.4))[0] || [8.8, 3, 9.5]; C.solta(...q, 60); this.fala('u3', C, 1); /* a mesma coisa que ela escreveu no celular, agora na voz dela */ await this.ate(la); }
      await this.ate(() => la() && Math.hypot(me.x - 8, me.z - 12) > 2.4); if (C.on && this.aVista(C)) { C.modo = 'fora'; this.fimCaca(); C.livre = false; C.pressa = false; await C.ir(8, 0, 11.1, { vel: 4.2, anim: 'correFaca', fim: 'idle', lim: 7 }); C.virar(me.x, me.z); C.encara = true; this.ri(C, 1); await this.w(1.1); C.encara = false; } else if (C.modo !== 'fora') this.ri({ x: 8, y: 0, z: 11.4 }, 1); for (const d of ['frente', 'fundos']) this.fecha(d, 'slam'); C.desliga(); this.sfx('crava', 7.8, 1.3, 12.2, 1.2, { ref: 4, delay: 0.12 }); E.f.saiu = 1; this.salva();
    } else { C.desliga(); }
    // a faca na porta segura a chave do sótão desde que ela se trancou
    this.barulho = false; const fc = faca3D(); fc.rotation.set(0.1, 0, 1.2); this.poe('faca', fc, 7.74, 1.33, 12.16); const doSotao = this.chave('sotao');
    if (!E.f.corrente) { this.obj('Corte a corrente do portão.'); this.dyn = () => this.emCaca || this.jogando() ? [] : [{ id: 'corrente', hold: 4, label: 'Segure para cortar a corrente', x: 8, y: 1.15, z: 21.95, r: 2.4 }]; this.fundo((function* (h) { for (;;) { yield () => h.seg === 'corrente'; h.sfx('corrente', 8, 1.1, 22, 0.8); yield 1.6; } })(this)); await this.ate(() => this.feito.corrente); this.dyn = null; this.sfx('corta', 8, 1.1, 22, 1.1); this.sfx('corrente', 8, 0.4, 22, 1, { delay: 0.3 }); E.f.corrente = 1; this.salva(); this.obj(''); await this.w(1.2); }
    if (!E.f.escolha) {
      await this.ate(() => !C.on || !['cena', 'caca', 'vasculha', 'procura', 'foge'].includes(C.modo)); C.desliga(); C.encara = false; await this.daJanela(); this.obj('Vá embora pelo portão, ou volte para a casa.');
      this.dyn = () => [{ id: 'ir', hold: 2.6, label: 'Segure para ir embora sem ela', x: 8, y: 1.15, z: 21.95, r: 2.4 }]; await this.ate(() => this.feito.ir || me.z < 16.4); this.dyn = null; if (this.feito.ir) { this.nor.some(); this.abre('portao'); await this.w(1.4); await this.fimFuga(); } E.f.escolha = 1; await this.fala('g4'); await this.w(1.2); this.sfx('destranca', 8, 1.1, 12, 1.3, { ref: 4 });
    }
    if (!E.chaves.includes('sotao')) this.obj('Volte para a casa.'); await doSotao; E.cap = 6; this.destranca(...H.DOORS.map((d) => d.id)); this.salva();
  },

  // ============================================================ 6. o tabuleiro
  async cap6() {
    const { me, E, cel, fx, cac: C } = this; this.world.setMood(2); this.esconde = true; this.destranca(...H.DOORS.map((d) => d.id)); if (!E.f.c6) E.casa = false; this.luzes(null); this.sagaz = true; this.aqui(8, 0, 13.6, 0); fx.unfade(1.6);
    if (!E.f.c6) { E.f.c6 = 1; this.fundo((function* (h) { yield 3; cel.msg('Destranquei tudo. Agora é justo.'); })(this)); } if (!E.f.menina) this.menina().catch(() => {}); /* quem escapou dela no capítulo 5 ainda a encontra, mesmo antes de subir ao sótão */
    if (!this.tem(10)) { this.obj('Suba até o sótão.'); this.barulho = true; this.prox = 14; const p = this.bilhete(10); await this.ate(() => this.tem(10) || (H.levelOf(me.y) === 2 && this.veVoce(5, 6.5, 10, 0.6, 9))); if (!this.tem(10)) await this.fala('t1'); await p; await this.w(0.4); this.salva(); }
    for (const o of Object.keys(OBJETOS)) if (!E.itens.includes(o)) this.poeObjeto(o); this.barulho = true; if (!C.on || C.modo === 'fora') C.comeca(E.f.r6 ? 34 : 45); E.f.r6 = 1; this.cacadas().catch(() => {}); this.vigiaQuintal().catch(() => {}); this.empurroes().catch(() => {}); if (!E.f.ryan) this.ryan().catch(() => {});
    this.dyn = () => this.alvosRitual(); if (await this.ritual()) await this.fimVolta(); else await this.fimVence();
  },
  poeObjeto(o, ja) {
    const { E } = this, i = this.mesa.indexOf(o), [x, y, z, em] = i >= 0 ? MARCAS[i].slice(0, 3) : E.soltos[o]?.slice(0, 3) || LUGARES[o][E.lug[o]], m = MODELOS[o](), pode = () => { if (E.itens.length < 3) return true; this.api.warn('Você já carrega três. Solte um no inventário (Tab).', 4); this.comenta('ch4', 0.5, 2); return false; }; if (i < 0) realce(m, '#ffd79a', 0.3); m.rotation.y = i >= 0 ? this.giroDe(x, z) : x * 2.3; this.poe('obj_' + o, m, x, y, z, () => tr('Pegar: {o}', { o: tr(OBJETOS[o]).toLowerCase() }), () => { if (!pode()) return; this.tira('obj_' + o); delete E.soltos[o]; if (i >= 0) this.mesa[i] = null; E.itens.push(o); this.api.warn(tr('{o} no inventário ({n} de 3).', { o: tr(OBJETOS[o]), n: E.itens.length }), 3); if (E.cap > 5) this.salva(1); }, { bias: -0.1, dy: 0.07, pega: o, objeto: 1, nome: OBJETOS[o], pode, ja, em });
  },

  // ============================================================ finais
  async final(k) { const { audio } = this, f = JSON.parse(localStorage.getItem('towa.finais') || '[]'); if (!f.includes(k)) { f.push(k); try { localStorage.setItem('towa.finais', JSON.stringify(f)); if (k !== 'vence') localStorage.setItem('towa.hist', 'null'); } catch { /* sem armazenamento */ } } else if (k !== 'vence') try { localStorage.setItem('towa.hist', 'null'); } catch { /* idem */ } audio.endAll(2); this.api.fimSolo(k, FINAIS[k]); await this.w(1e9); },

  // os três objetos certos
  async fimVolta() {
    const { nor: A, cac: C, fx, audio, world } = this; this.obj(''); this.filma(true); audio.endAll(0.5); audio.loop('fogo', 'fire', 0.9); this.brasa = 1; audio.play('impacto', { vol: 0.8 }); this.semSom = true; this.plano([5.3, 7.45, 8.5], [5, 6.5, 10], [5.2, 7.2, 8.8], [5, 6.5, 10], 1.8, 56); await this.w(1.1); /* ela já estava nas costas dele */
    C.livre = false; C.por(4.9, 6, 3.4, 0).faz('freeze', 'grito'); C.encara = true; C.p.segura('faca'); this.extras = []; this.lampada(5, 7.9, 5.2, 4.5, [1, 0.5, 0.2], 0.9); this.plano([5.05, 7.5, 9.2], [4.9, 7.3, 3.4], [5.0, 7.45, 8.8], [4.9, 7.3, 4.6], 2.6, 46); this.fala('f0', C); audio.play('scream', { vol: 0.7, rate: 0.9 }); fx.shake(0.8); C.ir(4.95, 6, 7.3, { vel: 3.4, anim: 'correFaca', fim: 'freeze' }); await this.ate(() => C.chegou, 1.5); C.faz('agoniza', 'grito'); C.p.segura(null); this.sfx('impacto', 5, 6.5, 7.3, 0.9); fx.white(1); fx.unwhite(2.4); audio.end('fogo', 1.5); this.brasa = 0; C.some(); C.encara = false;
    // ela, de novo
    A.por(4.7, 6, 7.1, 0.35).faz('lie', 'neutro'); A.p.olhosFechados = true; world.setMood(0); this.luzes([]); world.lamps.find((l) => l.id === 'velas').acesa = 1.2; this.extras = []; this.lampada(4.35, 7.3, 7.1, 3.8, [1, 0.76, 0.5], 1.1); this.plano([4.0, 7.3, 9.0], [4.7, 6.2, 7.1], [4.3, 6.85, 8.5], [4.75, 6.3, 7.2], 7, 46); audio.loop('trilha', 'calma', 0.35, { fade: 5 }); await this.w(4.2); A.p.olhosFechados = false; await this.w(1); A.faz('ajoelhada', 'triste'); A.encara = true; A.olho = null; this.extras = []; this.lampada(4.2, 7.55, 8.1, 3.2, [1, 0.8, 0.56], 1.0); this.plano([4.45, 7.02, 8.3], [4.72, 6.98, 7.1], [4.55, 7.02, 8.0], [4.72, 7.02, 7.1], 9, 42); await this.w(1.3);
    await this.fala('f1', A); await this.w(0.5); await this.fala('f2'); await this.w(0.6); await this.fala('f3', A); await this.w(0.7); fx.fadeTo(1, 0.5); await this.w(0.7);
    // o abraço: ele de costas para a câmera, o rosto dela por cima do ombro
    const E = (this.hom ||= this.homem()); A.encara = false; A.por(4.7, 6, 7.32, 0).faz('abraca', 'triste'); A.p.olhosFechados = true; E.encara = false; E.por(4.7, 6, 7.68, PI).faz('abraca', 'triste'); this.extras = []; this.lampada(5.7, 7.9, 7.9, 3.4, [1, 0.8, 0.56], 1.1); this.plano([6.9, 7.3, 7.7], [4.7, 7.15, 7.5], [6.5, 7.35, 7.6], [4.7, 7.2, 7.5], 7, 40); fx.unfade(0.6); await this.w(1.2); await this.fala('f4'); await this.w(1.2);
    A.por(4.62, 6, 7.32, 0).faz('abraca', 'triste'); A.encara = true; E.por(4.78, 6, 7.68, PI); this.extras = []; this.lampada(5.3, 7.9, 8.3, 3, [1, 0.8, 0.56], 1.0); this.plano([5.05, 7.7, 8.7], [4.6, 7.5, 7.3], [4.93, 7.64, 8.4], [4.6, 7.53, 7.3], 9, 36); A.olho = { x: 4.0, y: 7.2, z: 8.6 }; await this.w(0.5); A.p.olhosFechados = false; await this.fala('f5', A); await this.w(1.1); await this.fala('f6'); await this.w(0.7); A.face = 'sorriso'; await this.w(1.5); A.olho = null; await this.w(1.7); fx.fadeTo(1, 1.6); await this.w(2.2); A.some(); E.some(); A.encara = false; world.lamps.find((l) => l.id === 'velas').acesa = 0;
    // alguns dias depois
    this.api.phrase('Três semanas depois'); await this.w(3.2); this.api.phrase(''); await this.w(1); world.setMorning(true); this.extras = []; this.lampada(4.6, 2.3, 10.7, 7.5, [1, 0.88, 0.68], 7); this.lampada(2.3, 2.5, 7.2, 5.5, [0.82, 0.9, 1], 3); audio.end('trilha', 1); audio.loop('amb', 'morning', 0.5, { fade: 2 }); this.tv(0, 1); this.plano([3.3, 1.18, 8.6], [2.2, 0.75, 8.75], [3.3, 1.18, 8.6], [2.25, 0.8, 8.7], 6, 58); fx.unfade(2.2); await this.w(3.4); this.cel.hora = '10:12'; this.cel.msgs = []; this.cel.poe('inicio', { status: 'online' }); this.cel.mostra(true); await this.w(1.2); this.cel.msg('Oi, amor'); await this.w(2.6); this.cel.msg('Adivinha onde eu tô'); await this.w(2.8); audio.end('amb', 0.3);
    // ela não aparece: o som some, ele olha a sala vazia e a tela escurece
    await this.w(0.8); this.plano([3.3, 1.18, 8.6], [2.25, 0.8, 8.7], [3.3, 1.22, 8.6], [1.72, 1.3, 8.6], 4.5, 58); await this.w(5); fx.fadeTo(1, 2); await this.w(2.8); this.cel.mostra(false); await this.final('volta');
  },

  // um objeto errado
  async fimVence() {
    const { cac: C, fx, audio, E, me } = this; this.obj(''); this.filma(true); audio.endAll(0.5); this.semSom = true; audio.loop('fogo', 'fire', 0.8); this.brasa = 1; this.plano([5.3, 7.45, 8.5], [5, 6.5, 10], [5.2, 7.2, 8.8], [5, 6.5, 10], 1.8, 56); await this.w(1.1); audio.play('scream', { vol: 0.8 }); fx.white(0.8); fx.unwhite(2); await this.w(0.4);
    C.livre = false; C.por(4.8, 6, 6.6, 0.2).faz('agoniza', 'triste'); C.encara = false; C.p.segura(null); this.brasa = 0.35; this.luzes([]); this.extras = []; this.lampada(4.2, 7.3, 8.2, 3.8, [1, 0.62, 0.36], 1.5); this.plano([4.5, 7.35, 9.3], [4.8, 6.6, 6.6], [4.65, 7.0, 8.3], [4.8, 6.75, 6.6], 7, 46); await this.w(1.4); await this.fala('b1', C); await this.w(0.8); await this.fala('b2'); C.faz('lie', 'neutro'); C.p.olhosFechados = true; audio.play('fall', { vol: 0.6 }); audio.end('fogo', 2); this.brasa = 0; await this.w(3.6);
    // silêncio. De olhos fechados, ela ri baixinho; para; e toma ar já olhando para ele, rindo de verdade
    this.risada({ x: C.x, y: C.y + 0.4, z: C.z }, 1, { parte: 1 }); await this.w(2.3); C.p.olhosFechados = false; C.faz('ajoelhada', 'riso'); C.encara = true; this.extras = []; this.lampada(4.35, 7.0, 7.7, 2.6, [1, 0.66, 0.42], 0.9); this.risada({ x: C.x, y: C.y + 1, z: C.z }, 1.2, { parte: 2 }); this.plano([4.65, 7.0, 8.3], [4.8, 6.95, 6.6], [4.72, 7.02, 7.9], [4.8, 7.0, 6.6], 6, 42); await this.w(2.8); await this.fala('b3', C); await this.w(0.3); C.faz('idle', 'sorriso'); this.extras = []; this.lampada(4.3, 7.62, 7.7, 2.6, [1, 0.66, 0.42], 0.9); this.plano([4.72, 7.3, 8.2], [4.8, 7.45, 6.6], [4.76, 7.42, 7.75], [4.8, 7.48, 6.6], 9, 42); this.api.pisca(0.3); await this.w(0.9); await this.fala('b4', C); await this.w(0.5); await this.fala('b5', C); C.p.segura('faca'); this.sfx('puxafaca', C.x, C.y + 1, C.z, 1.1); await this.w(1.2); C.face = 'riso'; await this.fala('b6', C); await this.w(0.25);
    C.faz('golpe', 'grito'); C.p.tp = 0; audio.play('jumpscare', { vol: 1.1 }); this.plano([4.76, 7.42, 7.75], [4.8, 7.48, 6.6], [4.8, 7.46, 7.2], [4.8, 7.5, 6.6], 0.3, 46); fx.shake(1); await this.w(0.3); audio.play('facada', { vol: 1 }); fx.fade(1); await this.w(0.5); audio.play('facada', { vol: 0.9 }); await this.w(1.8); C.some(); C.encara = false;
    E.itens = []; E.soltos = {}; E.mesa = null; for (const o of Object.keys(OBJETOS)) this.tira('obj_' + o); Object.assign(me, { x: 7.6, y: 6, z: 10.4, yaw: PI / 2 }); this.cac.modo = 'fora'; this.salva(1); await this.vitoria(); await this.final('vence');
  },

  // foi embora sem ela
  async fimFuga() {
    const { fx, audio, cac: C, cel } = this; fx.fadeTo(1, 1.2); await this.w(1.4); this.filma(true); this.obj(''); audio.endAll(1); this.semSom = false; this.naJanela(1); C.por(3.2, 3, 11.45, 0).faz('acena', 'sorriso'); this.plano([5.5, 1.7, 23.5], [6.2, 3.4, 12], [3.2, 1.7, 28.5], [5.6, 3.6, 12], 13, 44); fx.unfade(1.6); this.fundo((function* (h) { for (let i = 0; i < 16; i++) { h.audio.play('conc' + (1 + (i % 4)), { vol: 0.35, rate: 1.05 }); yield 0.62; } })(this)); await this.w(1.6); await this.fala('u1'); await this.w(1.4); await this.fala('u2'); await this.w(1.2); fx.fadeTo(1, 1.8); await this.w(3); C.some(); this.naJanela(0);
    audio.endAll(1); this.semSom = true; await this.w(1.2); cel.msgs = []; for (let i = 0; i < 2; i++) { audio.play('vibra', { vol: 0.8 }); await this.w(1.7); } audio.play('click', { vol: 0.5 }); await this.w(0.8); await this.fala('u3'); audio.play('sting2', { vol: 0.8 }); await this.w(1.6); await this.final('fuga');
  },
};

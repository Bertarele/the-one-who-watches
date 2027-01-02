// O que Ashley apronta entre uma missão e outra: o esconde-esconde, as aparições e a batida na porta.
import * as H from '../shared/house.js';
import { legendaDe } from './i18n.js';

const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), R = (a, b) => a + Math.random() * (b - a);
const baralha = (l) => l.map((q) => [q, Math.random()]).sort((a, b) => a[1] - b[1]).map((q) => q[0]);
class Fim extends Error {} // a cena foi interrompida pela história
// cantos do lado de fora: de onde ela aparece, e para onde foge quando a caçada é no terreno
export const RUA = [[-6, 0, -4], [-6.5, 0, -11.2], [9.5, 0, -12.2], [3.5, 0, -2], [12.5, 0, -3.5], [20, 0, -5], [20.5, 0, -11.5], [14, 0, -11.8], [24.3, 0, -8], [24.4, 0, 2], [24.4, 0, 9], [-8.6, 0, 2], [24.4, 0, 15], [2, 0, 16.5], [14, 0, 18], [-6, 0, 16], [20, 0, 18]];
const PRIMEIRAS = ['cruza', 'conta', 'espia', 'jogo', 'ronda'], VISITAS = { 5: ['jogo', 'cruza', 'conta', 'espia', 'ronda', 'cruza'], 6: ['jogo', 'conta', 'cruza', 'ronda', 'conta', 'ronda', 'espia', 'jogo'] };
const PORTA = { x: 8, y: 1.3, z: 12 };
const comprimento = (r) => { let s = 0; for (let i = 1; i < r.length; i++) s += Math.hypot(r[i].x - r[i - 1].x, r[i].z - r[i - 1].z) + Math.abs(r[i].y - r[i - 1].y); return s; };

export const PARANOIA = {
  // ela saiu de um duto perto de você: ronda com a faca ou inventa alguma coisa
  chegou(C) {
    const l = VISITAS[this.E.cap]; if (!l) return; this.novaCaca();
    if (!this.saco?.length) { this.saco = this.E.f.visitas ? baralha(l) : [...PRIMEIRAS]; this.E.f.visitas = 1; if (this.saco[0] === this.ultimaV) this.saco.push(this.saco.shift()); }
    this.visita(this.saco.shift(), C);
  },
  visita(v, C = this.cac, o) {
    this.ultimaV = v; if (v === 'ronda') return; C.modo = 'cena'; C.tm = this.t - 2; C.para(); const vez = (this.vezV = C.vez = (C.vez || 0) + 1);
    this['v_' + v](C, o).catch((e) => { if (e instanceof Fim) return; if (e.constructor.name !== 'Parou') console.error(e); if (C.vez === vez && C.modo === 'cena' && this.on) this.fimVisita(C); });
  },
  // espera que só vale enquanto a cena é dela; se a história assumir, a cena acaba ali
  turno(C) { const vez = C.vez, vivo = () => C.vez === vez && C.modo === 'cena'; return async (cond, lim) => { const r = await this.ate(() => !vivo() || (typeof cond === 'function' && cond()), typeof cond === 'number' ? cond : lim); if (!vivo()) throw new Fim(); return r; }; },
  fimVisita(C) { C.some(); C.encara = C.pressa = false; C.vol = 0.75; C.giro = 9; C.p.segura(null); if (C.avulso) { C.avulso = false; C.modo = 'fora'; if (C === this.nor) { C.vol = 0.5; C.giro = undefined; } if (this.pendente) this.salva(); return; } /* veio só para isso: a ronda ainda não começou */ const d = H.DUTOS.map((q) => [Math.hypot(q.x - C.x, (q.y - 2.4 - C.y) * 2, q.z - C.z), q.room]).sort((a, b) => a[0] - b[0])[0]; C.sala = d[1]; C.comeca(this.sagaz ? R(14, 26) : R(24, 40)); if (this.pendente) this.salva(); },
  // dá para mexer com você agora: nada aberto na tela, de pé e fora da escada
  livrePara() { const { me } = this; return !this.S.reading && !this.subindo && !this.quebra.aberto && !me.preso && !this.toca && me.status === 'alive' && !this.fora && !H.roomAt(me.x, me.z, me.y)?.id?.startsWith('escada') && Math.abs(me.y - H.levelOf(me.y) * 3) < 0.05; },
  // o esconde-esconde está valendo
  jogando() { return this.cac.modo === 'cena' && this.valendo === this.cac.vez; },
  // a voz dela chega até você mesmo de outro cômodo
  vozDe(C) { const { me } = this, k = () => Math.min(1, 5 / Math.max(0.1, Math.hypot(me.x - C.x, me.z - C.z) + Math.abs(me.y - C.y))); return { get x() { return me.x + (C.x - me.x) * k(); }, get y() { return me.y + 1.5 + (C.y - me.y) * k(); }, get z() { return me.z + (C.z - me.z) * k(); } }; },

  // ------------------------------------------------------------ esconde-esconde
  // ela berra, tampa os olhos e conta até dez, um número a cada meio segundo. Depois abre dois esconderijos.
  async v_jogo(C, o = {}) {
    const { me, audio, fx } = this, ate = this.turno(C), dentro = () => this.escondido, voz = this.vozDe(C), diz = (t) => (o.aqui ? this.obj(t) : this.api.warn(t, 4)), perto = () => Math.abs(C.y - me.y) < 1 && Math.hypot(C.x - me.x, C.z - me.z) < 6.5 && H.los(me, C, this.world.isOpen);
    if (!o.aqui) {
      if (dentro()) { C.modo = 'ronda'; C.t = R(20, 30); return; }
      await ate(() => this.livrePara() || dentro(), 45); if (dentro()) { C.modo = 'ronda'; C.t = R(20, 30); return; } C.p.segura('faca'); C.face = 'sorriso'; const q0 = C.dist > 9 && this.pontos(4, 8, 0)[0]; if (q0) this.desliza(C, q0); for (const f = this.t + 22; this.t < f && !(perto() && this.livrePara()); ) { C.ir(me.x, me.y, me.z, { vel: 2.1, anim: 'andaFaca', fim: 'andaFaca' }).catch(() => {}); await ate(() => perto() && this.livrePara(), 0.5); } if (dentro()) { C.modo = 'ronda'; C.t = R(20, 30); return; }
    }
    this.valendo = C.vez; C.encara = true; if (perto()) this.ilumina(C, 0.2); if (o.vem) { C.face = 'grito'; C.ir(...o.vem, { vel: 2.5, anim: 'andaFaca' }).catch(() => {}); } else { C.para(); C.virar(me.x, me.z); } await this.avisaCaca(C, voz, ate, { berro: () => { if (!o.vem) this.berroDe(C); }, fala: () => { C.face = 'riso'; if (!o.vem) C.faz('idle', 'riso'); } }); if (o.vem) await ate(() => C.chegou, 2); C.para(); C.virar(me.x, me.z);
    C.encara = false; C.p.segura(null); C.faz('conta', 'riso'); diz('Esconda-se antes que ela termine de contar.');
    await this.contaDez(voz, ate);
    // dez
    this.ilumina();
    C.faz('idle', 'riso'); C.p.segura('faca'); this.sfx('puxafaca', C.x, C.y + 1.2, C.z, 1); fx.shake(0.3); const q = dentro() ? me.hide : null, achar = this.vaiAchar(q);
    const { viu, larga, mudou } = this.sentidos(C, diz);
    this.ruido = 0; if (await ate(viu, 0.5)) { mudou(); return; } diz('Não saia até ela ir embora.');
    const bloq = (id) => this.trancas.has(id), lista = baralha(H.HIDES.filter((e) => e !== q && !this.salaFechada(H.roomAt(e.ex, e.ez, e.l * 3)?.id)).map((e) => { const r = H.findPath({ x: C.x, y: C.y, z: C.z }, { x: e.ex, y: e.l * 3, z: e.ez }, bloq); return r && [comprimento(r), e]; }).filter((e) => e && e[0] < 34).sort((a, b) => a[0] - b[0]).slice(0, 6).map((e) => e[1])).slice(0, achar ? 1 : 2); if (achar) lista.splice(Math.random() < 0.5 ? 0 : 1, 0, q); this.busca = lista.map((e) => e.id);
    this.fala('k4', voz, 1); let n = 0;
    for (const e of lista) {
      const d = () => Math.hypot(C.x - e.ex, C.z - e.ez) + Math.abs(C.y - e.l * 3), meu = () => dentro() && me.hide === e, vai = (vel, anim) => { C.ir(e.ex, e.l * 3, e.ez, { vel, anim, fim: 'andaFaca' }).catch(() => {}); }; C.face = 'sorriso';
      if (d() > 6) { vai(3.3, 'correFaca'); if (await ate(() => d() < 4.5 || C.chegou || larga(), 22) && mudou()) return; }
      if (meu()) { // passa reto, para, volta. Ainda dá tempo de sair correndo
        const r = await this.revista(C, e, { ate, larga, achar: true }); if (r === 'pego') { this.achada = (this.achada || 0) + 1; this.morre(C, 'escondido'); return; } if (await ate(larga, 0.5)) { mudou(); return; } if (C.dist < 4.5) { this.fala('k1', C, 1); C.cacar(undefined, 0.45); diz('Corra. Ela só desiste se perder você de vista.'); return; } continue;
      }
      const bicho = this.E.cap > 4 && Math.random() < 0.4; if (bicho) { C.p.segura(null); C.ir(e.ex, e.l * 3, e.ez, { vel: 1.15, anim: 'quatro', fim: 'quatro' }).catch(() => {}); } else vai(1.5, 'andaFaca'); if (!bicho && Math.random() < 0.6) this.sfx('riscafaca', C.x, C.y + 1.1, C.z, 0.7); if (await ate(() => C.chegou || larga(), 14) && mudou()) return; C.giro = 5; C.virar(e.cx ?? e.x, e.cz ?? e.z); if (await ate(larga, 0.6) && mudou()) return;
      const baixo = ['mesa', 'cama', 'banheira', 'carro'].includes(e.n), folha = !['mesa', 'cama', 'banheira'].includes(e.n); if (bicho) C.p.segura('faca'); C.faz(baixo ? 'crouch' : 'empurra', 'sorriso'); this.sfx(!folha ? 'creak2' : e.n === 'carro' ? 'door_open' : 'arm_abre', e.x, e.l * 3 + 1, e.z, 1, { rate: 0.85 }); if (await ate(larga, baixo ? 1.1 : 0.55) && mudou()) return; C.faz('idle', 'neutro'); if (await ate(larga, 0.7) && mudou()) return; this.sfx(!folha ? 'wood5' : e.n === 'carro' ? 'door_slam' : 'arm_fecha', e.x, e.l * 3 + (folha ? 1 : 0.2), e.z, 0.8, { rate: 1.2 }); if (!n++) this.fala('k12', voz, 1); if (await ate(larga, 1.1) && mudou()) return; C.giro = 9;
    }
    this.fala('k10', voz, 1); C.face = 'sorriso'; if (await ate(larga, 1.4) && mudou()) return; C.foge(1);
  },

  // a contagem na voz dela, um número por vez na legenda. tique(i): o que mais acontece a cada número
  // lenta: um número de cada vez, com as gravações do quarto de hóspedes. Dá tempo de ele entender e correr
  async contaDez(voz, ate, tique, lenta) {
    const { audio } = this; if (lenta && audio.buf.f_ct1 && audio.buf.f_ct10) {
      for (let i = 1; i <= 10; i++) { const id = 'f_ct' + i, d = audio.fim(id) || 0.8; this.legenda('O', legendaDe('ct' + i), d + 0.5); const s = audio.play(id, { pos: { x: voz.x, y: voz.y, z: voz.z }, vol: i > 8 ? 1.2 : 1.55, ref: 3.2, livre: 1 }); if (s) this.vozes.add({ h: s, boca: () => ({ x: voz.x, y: voz.y, z: voz.z }), ate: this.t + d + 0.6 }); tique?.(i); await ate(i === 10 ? Math.min(d, 0.9) : Math.max(0.62, d) + 0.16); }
      return;
    }
    const h = audio.play('f_k13', { pos: { x: voz.x, y: voz.y, z: voz.z }, vol: 1.6, ref: 2.6, livre: 1 }), passo = audio.buf.f_k13 ? clamp((audio.fim('f_k13') - 0.85) / 9, 0.35, 1) : 0.7; if (h) this.vozes.add({ h, boca: () => ({ x: voz.x, y: voz.y, z: voz.z }), ate: this.t + 8 });
    for (let i = 1; i <= 10; i++) { this.legenda('O', legendaDe('ct' + i), passo + (i === 10 ? 0.8 : 0.1)); tique?.(i); await ate(passo); }
  },
  // contar até dez é a deixa para ele correr. No dez ela ergue a cabeça, puxa a faca e vem com tudo
  async v_conta(C, { p, aqui } = {}) {
    const { me, audio, fx, E } = this, ate = this.turno(C), voz = this.vozDe(C), rua = !!p; C.avulso = false;
    if (rua) { C.por(...p, Math.atan2(me.x - p[0], me.z - p[2])); E.f.rua = (E.f.rua || 0) + 1; } else if (!aqui && (!C.on || C.dist > 9 || Math.abs(C.y - me.y) > 1)) { await ate(() => this.livrePara() || this.escondido, 45); if (this.escondido) { C.modo = 'ronda'; C.t = R(20, 30); return; } const q = this.pontos(3.5, 9, 1)[0] || this.pontos(3, 9, 0)[0]; if (q) this.desliza(C, q); }
    this.valendo = C.vez; C.para(); C.virar(me.x, me.z); C.encara = true; C.p.segura(null); this.ilumina(C, rua ? 0.5 : 0.25, [0.62, 0.76, 1]); await this.avisaCaca(C, voz, ate, { berro: () => this.berroDe(C), fala: () => C.faz('idle', 'riso') });
    C.encara = false; C.faz('conta', 'riso'); audio.loop('sobe', 'sobe', 0.32, { fade: 4 }); this.api.warn('Ela está contando até dez. Corra ou se esconda.', 4); try { await this.contaDez(voz, ate, (i) => { C.face = i > 7 ? 'grito' : 'riso'; }, true); } finally { audio.end('sobe', 0.3); }
    C.p.segura('faca'); C.faz('idle', 'grito'); C.encara = true; C.virar(me.x, me.z); this.sfx('puxafaca', C.x, C.y + 1.2, C.z, 1); this.sfx(Math.random() < 0.5 ? 'caca_grito1' : 'caca_grito3', voz.x, voz.y, voz.z, 1, { ref: 4, livre: 1 }); fx.shake(0.4); await ate(0.45); this.ilumina(); C.encara = false; this.ruido = 0;
    if (!this.escondido && this.veria(C)) C.cacar(R(15, 22), 0.25); else C.vasculha({ n: this.nivel, quatro: Math.random() < 0.4, alvo: { x: me.x, y: me.y, z: me.z } });
  },
  // o corpo inteiro grita junto com ela
  berroDe(C) { C.p.brando = 0.18; C.grava('grita', { raiz: 0, face: 'grito' }).catch(() => {}); this.fundo((function* () { yield 0.6; C.p.brando = 0; })()); },
  // dá para ela enxergar Ethan de onde está, para qualquer lado que olhe
  veria(C) { return this.ve(C, PI, 18); },

  // ------------------------------------------------------------ atrás da casa
  // ele está do lado de fora, nos fundos: ela aparece num canto do quintal e começa a contar
  async vigiaQuintal() {
    if (this.vigiando) return; this.vigiando = true; const { me, E, cac: C, S } = this; let u = this.t, falta = E.f.rua ? R(30, 55) : 4.5;
    const la = () => this.fora && me.y < 1 && me.z < -0.8, livre = () => la() && me.status === 'alive' && !me.preso && !S.reading && !this.falando && !this.cel.aberto && !this.exame?.a && !this.cata?.q && !this.noConto && !this.plan && !this.emCaca && !this.jogando() && !this.empurrando && (C.modo === 'fora' ? !C.on : C.modo === 'dutos' || (C.modo === 'ronda' && C.dist > 9 && !this.aVista(C)));
    for (;;) {
      await this.ate(() => { const dt = this.t - u; u = this.t; if (livre()) falta -= dt; return falta <= 0 && livre() && this.calmo(16); }); const p = this.canto(); if (!p) { falta = 1.5; continue; }
      C.desliga(); this.visita('conta', C, { p }); await this.ate(() => !['cena', 'caca', 'vasculha', 'procura', 'foge'].includes(C.modo), 120); falta = this.sagaz ? R(45, 80) : R(60, 100);
    }
  },
  // um canto do terreno de onde ela o vê, fora do que ele está olhando
  canto() { const { me, world } = this, l = baralha(RUA).filter(([x, , z]) => { const d = Math.hypot(x - me.x, z - me.z); return d > 6.5 && d < 18 && !this.veVoce(x, 1.3, z, 0.9, 40); }), y = 0; return l.find(([x, , z]) => H.los(me, { x, y, z }, world.isOpen)) || l[0]; },

  // ------------------------------------------------------------ empurrões
  // vêm quando ninguém espera, quase sempre quando ele está há tempo demais sem avançar. Depois de um, o próximo demora
  async empurroes() {
    if (this.vigiaEmps) return; this.vigiaEmps = true; const { E, me, cel } = this; let u = this.t, falta = E.f.emps ? R(190, 300) : R(100, 160);
    const quem = () => (E.cap < 3 ? this.nor : this.cac), pode = () => { const C = quem(); return this.livrePara() && !this.naPorta && !this.palmando && !this.naLinha && !this.falando && !cel.aberto && !this.exame?.a && !this.cata?.q && !this.forca && !this.plan && !this.emCaca && !this.jogando() && !this.noConto && !this.querMenina() && !this.limite && !this.nor.on && this.calmo(40) && (E.cap < 3 ? !!E.f.lav && this.tem(2) && !this.f.ligou && !this.cac.on : (E.cap > 3 || !!E.f.conta) && (C.modo === 'fora' ? !C.on : C.modo === 'dutos' && !C.rasto)); };
    for (;;) {
      await this.ate(() => { const dt = this.t - u; u = this.t; if (!me.preso && !this.emCaca && !this.S.reading) falta -= dt * (this.t - (this.avanco || 0) > 75 ? 2.4 : 1); return falta <= 0 && pode(); });
      const C = quem(); E.f.emps = (E.f.emps || 0) + 1; C.avulso = C.modo !== 'dutos'; this.empurrando = true; try { this.visita('empurra', C); await this.ate(() => C.modo !== 'cena', 90); } finally { this.empurrando = false; } falta = R(320, 480);
    }
  },

  // a porta se abre, ela te agarra, te joga no chão e termina o que começou
  arranca(M, a, dt) {
    const { me, fx } = this, e = M.puxa, t = M.t, L = Math.hypot(e.ex - e.x, e.ez - e.z) || 1, ox = (e.ex - e.x) / L, oz = (e.ez - e.z) / L, y = e.l * 3, lim = (v) => clamp(v, 0, 1), s = (v) => v * v * (3 - 2 * v);
    if (!M.ini) { M.ini = 1; if (Math.hypot(a.x - e.ex, a.z - e.ez) < 1.7 && Math.abs(a.y - y) < 1) M.de = [a.x, a.z, a.yaw]; M.rente = M.de && a.anim === 'rasteja'; M.dy = a.dy || 0; const vai = (d) => { for (; d > 0.05; d -= 0.1) if (H.isFree(e.ex + ox * d, e.ez + oz * d, y) && H.los({ x: e.ex, y, z: e.ez }, { x: e.ex + ox * d, y, z: e.ez + oz * d }, this.world.isOpen)) return d; return 0.05; }; M.d1 = vai(0.85); M.d0 = Math.min(0.1, M.d1); M.luz = this.lampada(e.ex + oz * 0.5, y + 1.9, e.ez - ox * 0.5, 3, [0.86, 0.9, 1], 0.9); a.livre = true; }
    const k = s(lim((t - 0.42) / 0.6)), d = M.d0 + (M.d1 - M.d0) * k; if (t < 2.45) {
      me.x = e.ex; me.z = e.ez; const p = a.p; const ck = M.rente && t < 0.46, g = M.de ? s(lim(M.rente ? (t - 0.4) / 0.5 : t / 0.34)) : 1, yw = Math.atan2(-ox, -oz), dy = M.de ? Math.atan2(Math.sin(yw - M.de[2]), Math.cos(yw - M.de[2])) : 0; a.x = e.ex + ox * d; a.y = y; a.z = e.ez + oz * d; if (M.de) { a.x = M.de[0] + (a.x - M.de[0]) * g; a.z = M.de[1] + (a.z - M.de[1]) * g; } p.root.visible = true; p.root.position.set(a.x, y + (M.rente ? M.dy * (1 - s(lim((t - 0.4) / 0.3))) : 0), a.z); p.root.rotation.set(0, M.de ? M.de[2] + dy * g : yw, 0); p.setFace(t < 1.1 ? 'grito' : 'riso'); p.segura(t > 1.15 ? 'faca' : null); p.speed = 0; p.pose(ck ? 'rasteja' : t < 1.1 ? 'empurra' : 'golpe', dt, t < 0.05 && !M.de); if (t > 1.1) { const g = Math.abs(Math.sin((t - 1.15) * 3.9)); p.j.shR.rotation.x = -2.7 + g * g * 1.7; p.j.spine.rotation.x = 0.25 + g * 0.35; } p.root.updateMatrixWorld(true); p.look(this.cam.position); this.rosto = 0.4; M.luz.x = a.x + oz * 0.7 - ox * 0.4; M.luz.z = a.z - ox * 0.7 - oz * 0.4;
      if (t > 1.8 && !M.g1) { M.g1 = 1; fx.hit(0.7); fx.shake(1); } if (t > 2.2 && !M.g2) { M.g2 = 1; fx.hit(0.8); fx.shake(1); } return; }
    M.puxa = null; M.t = 1.25; this.extras = this.extras.filter((q) => q !== M.luz); me.hide = null;
  },
  camMorte(cam) {
    const M = this.morte, e = M.puxa, a = this.cac, t = M.t, L = Math.hypot(e.ex - e.x, e.ez - e.z) || 1, ox = (e.ex - e.x) / L, oz = (e.ez - e.z) / L, y = e.l * 3, s = (v) => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); }, k = s((t - 0.42) / 0.6), q = s((t - 0.1) / 0.25), hx = e.cx ?? e.x, hz = e.cz ?? e.z, tr = (i) => Math.sin(t * (41 + i * 7) + i) * 0.012 * (1.2 - k);
    cam.position.set(hx + (e.ex - ox * 0.12 - hx) * k + tr(1), y + e.y + (0.36 - e.y) * k + Math.sin(k * PI) * 0.12 + tr(2), hz + (e.ez - oz * 0.12 - hz) * k + tr(3)); const h = a.p.cara.getWorldPosition((this._mh ||= cam.position.clone())); cam.lookAt(h.x, h.y - 0.02 - 0.25 * (1 - q), h.z); cam.rotateZ(k * 0.32);
  },

  // ------------------------------------------------------------ aparições
  // Ela anda pela casa sem você ver. Só troca de lugar fora da sua vista, e só até onde daria tempo de ter andado.
  desliza(C, p) {
    if (C.on && this.aVista(C)) return false; const L = Math.hypot(p[0] - C.x, (p[1] - C.y) * 2.5, p[2] - C.z); if (L > 4 + 4.2 * (this.t - (C.tm ?? -99)) || this.veVoce(p[0], p[1] + 1.3, p[2], 1.12, 40)) return false; C.tm = this.t; C.por(...p, Math.atan2(this.me.x - p[0], this.me.z - p[2])); return true;
  },
  // pontos perto de você, no mesmo andar. visao: 1 = de lá ela te enxerga, 0 = há parede no meio
  pontos(dmin, dmax, visao) { const { me, world } = this; return baralha([...H.WANDER, ...H.WANDER2].filter(([x, y, z]) => { const d = Math.hypot(x - me.x, z - me.z); return Math.abs(y - me.y) < 1 && d > dmin && d < dmax && !this.salaFechada(H.roomAt(x, z, y)?.id) && H.los(me, { x, y, z }, world.isOpen) === !!visao && !this.veVoce(x, y + 1.3, z, 1.12, 40); })); },
  // chega por trás sem fazer barulho e empurra. Se você se vira antes, ela ri e foge
  async v_empurra(C) {
    const { me, audio, fx } = this, ate = this.turno(C); C.p.segura(null); C.vol = 0.03; C.face = 'sorriso'; let pegou = false, viu = false, t0 = null; const visto = () => { if (this.veAtor(C, 0.7, 14) && C.dist > 1.5) { t0 ??= this.t; return this.t - t0 > 0.3; } t0 = null; return false; };
    for (const f = this.t + 60; this.t < f && !pegou && !viu; ) {
      if (this.escondido && !me.entra) { await this.desiste(C, ate); return; } if (!this.livrePara()) { if (C.dist < 9 && C.on) { await ate(() => this.livrePara() || this.escondido || visto(), 3); if (!this.livrePara() && !this.escondido) { viu = visto(); if (!viu) { await this.corre(C, null, { vel: 1.7, anim: 'walk', quieta: 1 }); await ate(0); this.fimVisita(C); return; } } } else await ate(0.5); continue; } if (C.dist > 7 || Math.abs(C.y - me.y) > 1) { const p = [...this.pontos(2.5, 6.5, 0), ...this.pontos(3, 7, 1)][0]; if (!p || !this.desliza(C, p)) { viu = !!(await ate(visto, 0.5)); continue; } }
      const p = this.atras(0.9) || [me.x, me.z]; C.ir(p[0], me.y, p[1], { vel: C.dist > 3 ? 3.7 : 3.1, anim: 'walk' }).catch(() => {}); const ok = await ate(() => visto() || (C.dist < 1.25 && this.livrePara()), 0.3); if (ok) { pegou = C.dist < 1.35; viu = !pegou; }
    }
    if (!pegou) { C.para(); if (this.aVista(C)) { C.virar(me.x, me.z); C.encara = true; C.faz('idle', 'riso'); audio.play('sting1', { vol: 0.6 }); await ate(0.45); C.encara = false; } C.vol = 0.8; C.pressa = true; await this.corre(C, null, { vel: 4.8, quieta: !viu }); await ate(0); this.fimVisita(C); return; }
    // ele se vira num susto e ela já está de frente, colada nele
    await this.deFrente(C, ate);
  },
  // ele se escondeu: ela confere o lugar se estiver ali perto, ou vai embora. Nunca fica esperando do lado
  async desiste(C, ate) { const { me } = this; C.encara = false; C.vol = 0.9; if (!C.avulso && C.on && C.dist < 8 && Math.abs(C.y - me.y) < 1) { await this.v_confere(C, { achar: this.vaiAchar(me.hide) }); return; } if (C.on && this.aVista(C)) await this.corre(C, null, { vel: 1.7, anim: 'walk', quieta: 1 }); await ate(0); this.fimVisita(C); },
  async deFrente(C, ate) {
    const { me, audio, fx } = this; C.para(); C.virar(me.x, me.z); audio.some(0.06, 0.18); await ate(0.18); me.preso = true; C.faz('idle', 'riso'); this.ilumina(C, me.light ? 0.2 : 0.42); audio.play('jumpscare3', { vol: 1.3 }); fx.hit(0.5); fx.shake(0.7); await this.empurraEu(C, 0.36); await ate(0.25); this.forca.k = 6; this.sfx('gargalhada', C.x, C.y + 1.5, C.z, 1.1, { ref: 3 }); C.faz('rindo', 'riso'); await ate(0.9); C.vol = 0.9; C.encara = false; this.forca = null; C.pressa = true; const canto = this.refugio(C), bicho = this.E.cap > 2 && canto && Math.abs(canto[1] - C.y) < 1 && Math.random() < 0.5, foi = this.corre(C, bicho ? canto : null, { vel: 4.8, quieta: 1, ...(bicho && { anim: 'quatro' }) }); await foi; await ate(0); this.fimVisita(C);
  },
  // passa correndo na sua frente, de um cômodo para outro
  async v_cruza(C) {
    const { fx, audio } = this, ate = this.turno(C); C.vol = 0.04; C.face = 'riso'; C.some();
    for (const f = this.t + 60; this.t < f; ) {
      await ate(0.2); const r = this.livrePara() && this.travessia(); if (!r || !this.desliza(C, r[0])) continue; // às vezes ela passa de quatro, feito bicho. A primeira travessia da segunda metade é sempre assim, e só quando ela passa perto
      const E = this.E, bicho = E.cap > 2 && r[2] < 5 && (!E.f.bicho || Math.random() < 0.35), faca = !bicho && Math.random() < 0.6; if (bicho) E.f.bicho = 1; C.p.segura(faca ? 'faca' : null);
      C.vol = 1; C.pressa = true; if (bicho) { C.encara = true; C.face = 'grito'; this.ilumina(C, 0.42, [0.62, 0.76, 1]); } C.ir(...r[1], { vel: bicho ? 4.9 : 5.2, anim: bicho ? 'quatro' : faca ? 'correFaca' : 'run' }).catch(() => {}); if (await ate(() => this.veAtor(C, 0.85, 14) || C.chegou, 5) && !C.chegou) { if (bicho) { audio.play('jumpscare5', { vol: 1.35 }); fx.hit(0.35); fx.shake(0.6); } else { audio.play('jumpscare6', { vol: 0.8 }); fx.hit(0.15); } this.ri(C, 1); } await ate(() => { if (C.dist < 0.75 && C.vol) { C.vol = 0; audio.play('impacto', { vol: 1 }); fx.shake(0.9); } return C.chegou && !this.aVista(C); }, 5); C.vol = 0.8; if (this.aVista(C)) await this.corre(C, null, { quieta: 1, vel: 5 }); await ate(0); C.encara = false; this.ilumina(); this.fimVisita(C); return;
    }
    this.fimVisita(C);
  },
  // um trajeto curto, escondido nas duas pontas e à vista no meio. Os trajetos ficam guardados: são sempre os mesmos
  travessia() {
    const { me, world } = this, nivel = H.levelOf(me.y); this.trajetos ||= {}; const T = (this.trajetos[nivel] ||= { l: [], fila: null }); T.fila ||= (() => { const P = [...H.WANDER, ...H.WANDER2].filter(([, y]) => H.levelOf(y) === nivel), o = []; for (const a of P) for (const b of P) { const d = Math.hypot(a[0] - b[0], a[2] - b[2]); if (a !== b && d > 2.2 && d < 8) o.push([a, b]); } return baralha(o); })();
    for (let n = 0; n < 8 && T.fila.length; n++) { const [a, b] = T.fila.pop(), r = H.findPath({ x: a[0], y: a[1], z: a[2] }, { x: b[0], y: b[1], z: b[2] }); if (!r || comprimento(r) > 10) continue; const s = []; for (let i = 1; i < r.length; i++) { const p = r[i - 1], q = r[i], k = Math.max(1, Math.round(Math.hypot(q.x - p.x, q.z - p.z) / 0.4)); for (let j = 1; j <= k; j++) s.push({ x: p.x + ((q.x - p.x) * j) / k, y: a[1], z: p.z + ((q.z - p.z) * j) / k }); } T.l.push([a, b, s, H.DOORS.filter((d) => Math.abs(d.y - a[1]) < 1 && s.some((q) => Math.hypot(q.x - d.x, q.z - d.z) < 0.45)).map((d) => d.id)]); }
    const f = this.frente(), fl = Math.hypot(f.x, f.z) || 1, cone = (p) => { const dx = p.x - me.x, dz = p.z - me.z, d = Math.hypot(dx, dz); return d > 1.4 && d < 9.5 && (dx * f.x + dz * f.z) / (d * fl) > 0.8; }, livre = (p) => H.los(me, p, world.isOpen); let melhor = null, nota = 0;
    for (const [a, b, s, portas] of T.l) { let n = 0; for (const p of s) if (cone(p)) n++; if (n < 3 || portas.some((d) => this.trancas.has(d))) continue; const A = { x: a[0], y: a[1], z: a[2] }, B = { x: b[0], y: b[1], z: b[2] }; if (livre(A) || livre(B)) continue; let v = 0, perto = 99, antes = 0; for (const p of s) { const d = Math.hypot(p.x - me.x, p.z - me.z); perto = Math.min(perto, d); if (cone(p) && livre(p)) v++; else if (!v) antes++; } if (v < 3 || perto < 1.3 || antes > 9) continue; const q = Math.min(v, 9) - Math.abs(perto - 3.2) * 0.7 - antes * 0.25; if (!melhor || q > nota) { melhor = [a, b, perto]; nota = q; } } return melhor;
  },
  // fica parada te olhando, onde você não esperava ninguém, até você perceber
  async v_espia(C) {
    const { me, world, audio, fx } = this, ate = this.turno(C); C.p.segura(null); C.vol = 0.04; let visto = false, soma = 0; const nota = () => { if (this.veAtor(C, 0.7, 14)) soma += 1 / 60; return soma > 0.55 || (C.dist < 2.2 && this.aVista(C)); };
    for (const f = this.t + 70; this.t < f && !visto; ) {
      await ate(0.25); if (this.escondido && !me.entra) { await this.desiste(C, ate); return; } if (!this.livrePara()) continue; const p = [...this.pontos(3, 8, 1), ...this.pontos(2.5, 6, 0)].find((q) => this.desliza(C, q)); if (!p) continue; C.encara = true; C.faz('idle', 'sorriso'); let longe = 0, tv = this.t, ti = 0, sons = 0, entrou = false; const ini = this.t;
      visto = !!(await ate(() => { if (this.escondido && !me.entra) { entrou = true; return true; } if (nota()) return true; if (this.t > ti) { ti = this.t + 0.5; C.virar(me.x, me.z); } if (H.los(me, C, world.isOpen) && Math.abs(C.y - me.y) < 1) tv = this.t; longe = this.t - tv; const e = this.t - ini; if (!longe && e > [2.6, 7.5, 12][sons]) { sons++; C.chama = this.t; if (sons === 2) this.sfx('risobaixo', C.x, C.y + 1.5, C.z, 1, { ref: 2.6 }); else this.sfx(sons > 2 ? 'treme' : 'creak2', C.x, C.y + 0.4, C.z, 1, { ref: 2.6 }); } return longe > 5; }, 12)) && soma > 0.5; if (entrou) { await this.desiste(C, ate); return; } if (!visto && this.t - ini > 11) break;
    }
    if (visto) { C.para(); C.face = 'riso'; audio.play('sting2', { vol: 0.55 }); fx.hit(0.2); await ate(0.4); } C.encara = false; C.vol = 0.8; C.pressa = true; if (C.on) await this.corre(C, null, { vel: 4.8, quieta: !visto }); await ate(0); this.fimVisita(C);
  },

  // ------------------------------------------------------------ "Polícia, alguém em casa?"
  // acontece sempre, em qualquer das duas ordens do capítulo: enquanto não acontece, ele não consegue sair pela porta da frente
  async batida() {
    const { me, E, cac: C, feito } = this, chave = () => E.chaves.includes('frente'), quieta = () => (!C.on && (C.modo === 'fora' || (C.modo === 'dutos' && !C.rasto))) || (chave() && !this.emCaca && !this.jogando() && !['caca', 'vasculha', 'procura'].includes(C.modo) && (!C.on || feito.mexeuPorta || (C.dist > 5 && !this.aVista(C))));
    // vem em qualquer cômodo da casa. Com a chave da frente na mão, quase sem esperar; se ele já tentou girar a chave, na hora. A menina do andar de cima tem a vez dela
    const pode = () => this.faltaPolicia && !this.world.isOpen('frente') && !this.naPorta && !this.palmando && quieta() && !(this.temMenina() && H.levelOf(me.y) === 1) && (chave() || Math.hypot(me.x - 8, me.z - 12) > 4) && this.livrePara() && this.calmo(feito.mexeuPorta ? 0 : chave() ? 6 : 25);
    while (this.faltaPolicia) { do { await this.ate(pode); await this.w(feito.mexeuPorta ? 0.9 : 1.4); } while (!pode()); if (await this.naPortaDaFrente()) { E.f.policia = 1; this.salva(); await this.w(5); this.cel.msg('Eu tirei a voz dele de um vídeo. Você acreditou de novo.'); this.api.warn('Mensagem nova. T abre o celular.', 4); } else await this.w(chave() ? 10 : 30); }
  },
  // o olho mágico é um esconderijo de mentira: a câmera vai para o lado de fora da porta. Não esconde ninguém
  noOlho(ez = 11.35) { const { me } = this, h = { id: 'olho', olho: 1, n: 'olho', x: 8, y: 1.52, z: 12.07, yaw: PI, giro: 0.045, ex: 8, ez, l: 0 }; this.api.esconde(h, 0); Object.assign(me, { status: 'hidden', hide: h, yaw: PI, pitch: 0, crouch: false }); this.audio.play('click', { vol: 0.3, rate: 0.6 }); return () => me.status === 'alive'; },
  // fora da cena da batida: dá para olhar a qualquer hora, desde o começo
  podeOlhar() { const { me } = this; return !this.naPorta && !this.emCaca && !this.jogando() && !this.plan && !this.forca && me.y < 0.5 && me.z < 12 && !this.world.isOpen('frente'); },
  async espiaFora() { const saiu = this.noOlho(), L = this.lampada(8.5, 2.2, 13.2, 3, [0.8, 0.88, 1], 0.5); while (!saiu()) { if (await this.ate(saiu, 0.1)) break; if (!this.podeOlhar() || this.me.preso) this.usar('unhide'); } this.extras = this.extras.filter((q) => q !== L); },
  // ninguém na varanda. Ele estranha, sem fôlego e com medo, e se afasta da porta
  async varandaVazia() {
    const { me, audio } = this, saiu = this.noOlho(11.1), L = this.lampada(8.5, 2.2, 13.2, 3, [0.8, 0.88, 1], 0.5); me.preso = true; audio.loop('peito', 'heart', 0.55, { fade: 1.5 }); const ar = audio.play('ofego', { vol: 0.6 }); await this.w(1.5); ar?.stop(0.12); await this.w(0.4);
    await this.fala('pm4'); await this.w(0.45); if (!saiu()) this.usar('unhide'); this.extras = this.extras.filter((q) => q !== L); await this.ate(() => !me.entra || me.entra.livre, 1); me.preso = false;
  },
  async naPortaDaFrente() {
    const { me, audio, fx, world, cac: C } = this, OBJ = 'Veja quem está batendo na porta da frente.', antes = { t: this.objTxt }, bar = this.barulho, tinha = C.modo === 'dutos', dyn = this.dyn; C.desliga(); this.naPorta = true; this.barulho = false; this.feito.olho = false;
    const boca = { x: PORTA.x, y: 1.55, z: 12.05 }, bate = (f) => { const longe = me.y > 2 || Math.hypot(me.x - 8, me.z - 12) > 9; this.sfx(f ? 'batida2' : 'batida1', 8, 1.3, 11.95, f ? 1.7 : 1.4, { ref: 6, livre: 1, muf: f ? 9000 : longe ? 1100 : 4200 }); this.fundo((function* () { for (let i = 0; i < 3; i++) { world.doors.frente.treme = f ? 0.5 : 0.25; yield f ? 0.34 : 0.44; } })()); }, perto = () => me.y < 1 && Math.hypot(me.x - 8, me.z - 12) < 2.6;
    const fim = (ok) => { this.dyn = dyn || null; this.naPorta = false; this.barulho = bar; if (this.objTxt === OBJ) this.obj(antes.t || ''); if (tinha && C.modo === 'fora') C.comeca(R(14, 24)); return ok; };
    try {
      bate(); await this.w(2.2); await this.fala('pm1', boca); await this.w(0.5); this.obj(OBJ);
      this.dyn = () => (this.livrePara() ? [{ id: 'olho', label: 'Olhar pelo olho mágico', x: 8, y: 1.5, z: 11.84, r: 1.7, bias: -0.25 }] : []); let desceu = false, prox = this.t + 14, fora = 0;
      for (const f = this.t + 95; this.t < f && !this.feito.olho && !this.querMenina(); ) { await this.ate(() => this.feito.olho || (!desceu && me.y < 2.3) || this.t > prox, 5); if (this.feito.olho) break; if (!desceu && me.y < 2.3) { desceu = true; this.fala('pm1', boca); prox = this.t + 13; } else if (this.t > prox) { prox = this.t + 15; bate(); if (++fora % 2) this.fundo((function* (h) { yield 2; if (!h.feito.olho) h.fala('pm1', boca, 1); })(this)); } }
      if (!this.feito.olho) { if (!this.querMenina() && !this.nemFoi) { this.nemFoi = true; this.cel.msg('Nem foi abrir a porta. Que feio, Ethan.'); } return fim(false); }
      for (const v of this.vozes) v.h?.stop(0.08); this.vozes.clear(); this.falando = 0; this.legenda(); await this.varandaVazia(); this.dyn = dyn || null;
      // ele se vira (ou anda, ou ouve a madeira estalar atrás dele) e ela já vem
      const virou = () => Math.cos(me.yaw - PI) < 0.42 || Math.hypot(me.x - 8, me.z - 11.1) > 0.7; if (!(await this.ate(virou, 4.5))) { this.sfx('creak1', 7.4, 0.1, 6.5, 1.2, { ref: 4 }); await this.ate(virou, 0.9); }
      await this.vemEDesvia(C); return fim(true);
    } catch (e) { this.naPorta = false; throw e; }
  },
};

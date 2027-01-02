// A menina no quarto de infância. Desde que Ethan pega o espelho, a porta dela fica aberta, e o quarto, vazio. Só quando ele passa na frente, no fundo do quarto,
// uma menina de roupa rosa suja, abraçada num urso, pede ajuda. Ele pergunta quem ela é, e a porta começa a se fechar.
// Quando falta pouco, ela corre; no instante em que a porta fecha, quem abre é Ashley, e só o espelho tira as mãos dela do pescoço dele. Por isso a cena
// espera Ethan estar com o espelho. Depois ela fica cega, xinga, caça de raiva, e outro espelho aparece na casa. O trailer usa a mesma cena, com corte no fim.
import * as H from '../shared/house.js';
import { Ator } from './atores.js';
import { crianca } from './crianca.js';
import { rostos } from './pessoas.js';
const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), S = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const PORTA = 'infancia', D = H.DOOR_BY_ID[PORTA], FORA = { x: 14, z: D.z }, /* quem abre está dentro do quarto: a folha vem para o corredor */ LUGAR = [7.8, D.z - 0.8], FUNDO = 13.7, MIRA = 0.246, linha = (x) => LUGAR[1] + (x - LUGAR[0]) * MIRA, TRILHO = linha(FUNDO), /* ela corre na linha dos olhos dele: pela fresta que sobra, dá para vê-la vindo */ VEM = [[13.2, 7.2], [12.6, 7.0], [13.7, 7.4], [12.2, 7.4], [11.8, 7.0]], /* de onde ela vem quando ele já olha para dentro */ FALTA = 0.363; // abertura da porta (antes da suavização) em que ainda falta 30% do giro

export const MENINA = {
  // ela é outra pessoa, com corpo, roupa e urso próprios. Só existe a partir daqui
  async pequena() { if (!this.cri) { const a = (this.cri = new Ator(crianca(), this)); a.vol = 0; a.livre = false; this.scene.add(a.p.root); } await Promise.all([rostos(), this.audio.carrega(['tr_caixinha', 'tr_grito1'])]); return this.cri; },
  // espera o momento certo: ele com o espelho, de pé no corredor de cima, perto da porta. A cena não pode ser perdida: se Ashley só ronda longe dali,
  // ela some da ronda, e se ele fugia há pouco, bastam alguns segundos de calma
  // temMenina: ele já tem o espelho e a cena ainda não aconteceu. querMenina: além disso, está de pé perto da porta dela. Aí a cena passa na frente de
  // qualquer outra aparição: Ashley não sai do duto, e palmas, empurrões e caçadas esperam
  temMenina() { const { E } = this; return !!this.esperaMenina && !!E.espelho && !E.f.menina && (E.cap === 6 || (E.cap === 5 && !E.f.saiu)); },
  querMenina() { const { me } = this; return this.temMenina() && this.sala === 'corredor2' && Math.hypot(me.x - D.x, me.z - D.z) < 4.2; },
  async menina() {
    const { me, E, cac: C, cel } = this, longe = () => C.modo === 'ronda' && (C.dist > 7 || Math.abs(C.y - me.y) > 1) && !this.aVista(C), sumida = () => !C.on && (C.modo === 'fora' || C.modo === 'dutos' || (C.modo === 'cena' && C.vez === this.vezV && !this.jogando() && (this.ultimaV === 'cruza' || this.ultimaV === 'espia'))) /* no duto, ou só procurando de onde aparecer */, pode = () => this.querMenina() && !this.naPorta && !this.palmando && !cel.aberto && !this.exame?.a && !this.cata?.q && !this.falando && (sumida() || longe()) && this.livrePara() && this.calmo(9) && Math.abs(me.z - D.z) < 1.35 /* na frente da porta */;
    await this.pequena(); this.esperaMenina = true; const chama = this.fundo(this.caixinhaChama()), deixa = this.fundo(this.portaDela()); await this.ate(pode); this.esperaMenina = false; chama(); deixa(); this.chamando?.stop(0.6); const antes = { t: this.objTxt }, bar = this.barulho, luz = me.light; C.desliga(); Object.assign(C, { vol: 0.75, giro: 9, encara: false, pressa: false }); C.p.segura(null); this.salva(1); /* quem não usar o espelho a tempo volta daqui */ this.barulho = false; this.esconde = false;
    const q = this.world.doors[PORTA], aberta = q.open && q.mao === undefined && q.cur > 0.95 && q.lado === -1;
    if (!aberta && q.cur > 0.02) { me.preso = true; this.forca = { x: D.x, y: 4.32, z: D.z, k: 4 }; this.sfx('creak3', D.x, 4.2, D.z, 1, { ref: 3, livre: 1, rate: 0.8 }); this.world.setDoor(PORTA, false, 0.9); await this.ate(() => this.world.doors[PORTA].cur <= 0.001, 2.5); await this.w(0.5); } /* ele mexeu nela: ela se fecha, e depois abre sozinha */
    await this.portaDaMenina({ antes: 1, aberta });
    // as mãos dela já estão no pescoço dele. É a captura de sempre, só que com mais tempo para reagir: ou ele mostra o espelho, ou morre
    this.forca = null; this.api.fov(74); me.light = luz; this.esconde = true; this.morre(C, 'porta'); this.morte.lenta = 1; this.api.warn('Mostre o espelho para ela! Aperte E.', 3.4, 'ouro'); await this.ate(() => !this.morte);
    // ele escapou: ela fica cega, xinga e vem com tudo (espelho.js). O próximo espelho não demora, e nasce longe dele
    E.f.menina = 1; this.espEm = this.t + 30; this.caixa?.rate(0.45); this.caixa?.stop(3); this.obj(antes.t || ''); this.barulho = bar; await this.ate(() => !this.emCaca && C.modo !== 'cena', 90); this.salva(1);
    await this.ate(() => this.sala === 'infancia' && this.calmo(10) && !this.falando && !C.on); await this.w(1.2); this.fala('me3', null, 1); // quando ele tem coragem de entrar, o quarto está vazio
  },
  // a porta dela fica aberta para o corredor, sem que ele veja abrir. Até ele passar na frente não há ninguém no quarto, por qualquer porta que ele entre
  *portaDela() {
    const { me, world } = this, q = world.doors[PORTA], perto = () => Math.hypot(me.x - D.x, me.z - D.z) < 1.9;
    for (;;) {
      yield 0.2; if (!this.temMenina()) continue;
      if (q.mao === undefined && !(q.open && q.lado === -1) && !perto() && !this.veVoce(D.x, 4.2, D.z, 1.3, 30)) { world.setDoor(PORTA, false, 'now'); world.setDoor(PORTA, true, 'now', FORA); }
    }
  },
  fundoDoQuarto(M) { M.por(FUNDO, 3, TRILHO, -PI / 2).faz('abraca', 'triste'); M.alvoYaw = undefined; M.encara = false; M.olho = { x: 12.6, y: 3.2, z: TRILHO + 0.1 }; M.p.urso(0); },
  // ele já está olhando para o fundo do quarto: ela não surge do nada. Vem andando do lado escuro, com o urso no braço, para e se vira para ele
  async chegaNoFundo(M) {
    const ve = (x, z) => this.veVoce(x, 3.8, z, 1.05, 30), y = 3, de = ve(FUNDO, TRILHO) && VEM.find(([x, z]) => !ve(x, z) && H.isFree(x, z, y)); this.fundoDoQuarto(M); if (!de) return;
    M.por(de[0], y, de[1], Math.atan2(FUNDO - de[0], TRILHO - de[1])); M.p.urso(1); M.p.brando = 0.35; this.sfx('kid_steps', de[0], y + 0.2, de[1], 0.9, { ref: 3 }); await M.trilha([[FUNDO, TRILHO]], { vel: 1.05, anim: 'walk', fim: 'abraca' }).catch(() => {}); M.p.urso(0); M.faz('abraca', 'triste'); M.virar(D.x, D.z); await this.w(0.7); M.p.brando = 0;
  },
  // com o espelho no bolso, a caixinha de música toca sozinha no quarto de criança, de tempos em tempos. Ninguém manda ele subir
  *caixinhaChama() {
    const { me, E, cac: C } = this; yield 12; for (;;) {
      yield () => E.espelho && !this.emCaca && !this.falando && !this.S.reading && !this.fora && this.sala !== 'infancia' && C.modo !== 'cena' && this.calmo(8) && Math.hypot(me.x - D.x, me.z - D.z) > 4.2;
      const perto = this.sala === 'corredor2'; if (perto) this.sfx('kid_steps', 12.4, 3.2, 8.8, 0.9); this.chamando = this.sfx('tr_caixinha', 12.6, 3.9, 9.2, perto ? 1.3 : 2, { ref: perto ? 2.6 : 5 }); const f = this.t + 11; yield () => this.t > f || this.emCaca; this.chamando?.stop(2.5); this.chamando = null; yield 34 + Math.random() * 30;
    }
  },
  // a parte encenada. No trailer termina no escuro; no jogo, com ela em cima dele. A porta abre para o corredor: a folha fica à direita de quem olha de fora
  async portaDaMenina(o = {}) {
    const { me, audio, fx, world, cac: C, cam } = this, M = await this.pequena(), q = world.doors[PORTA], y = 3, vol0 = C.vol;
    me.preso = true; me.crouch = false; const olho = (this.forca = { x: D.x, y: y + 1.32, z: D.z, k: o.antes ? 3.4 : 9 }); audio.dip(0.6, 0.5);
    const sala = this.lampada(14.9, y + 2.2, D.z + 0.4, 4.2, [0.62, 0.76, 1], 0), chao = this.lampada(D.x + 0.3, y + 1.5, D.z, 2.7, [0.55, 0.7, 1], 0); sala.box = [D.x + 0.06, y, 5, 16, y + 3, 12]; chao.box = [6.5, y, 7.4, D.x + 0.02, y + 3, 11.6]; const frente = this.lampada(FUNDO - 1.1, y + 1.5, TRILHO - 0.15, 1.9, [1, 0.86, 0.78], 0); frente.box = sala.box; sala.peso = frente.peso = 0.05; let brilho = 0; const fio = this.fundo((function* () { for (;;) { sala.cur = brilho * 0.7; frente.cur = brilho * (M.on ? 1.25 : 0.7); frente.x = M.on ? Math.max(D.x + 0.6, M.x - 1.1) : FUNDO - 1.1; if (M.on) frente.z = M.z - 0.15; chao.cur = brilho * 0.5 * q.cur; yield null; } })());
    C.para(); C.some(); C.livre = false; C.vol = 0; C.toque = null; C.p.segura(null); if (!o.aberta) this.fundoDoQuarto(M); if (!o.aberta) world.setDoor(PORTA, false, 'now');
    // a porta já estava aberta: ele estaca, e a luz do quarto cresce devagar em volta dela. Se ele a tinha fechado, ela range e abre sozinha, para o lado dele
    const clareia = () => this.fundo((function* (h) { const t = h.t; for (;;) { brilho = 0.85 * S((h.t - t) / 1.6); if (h.t - t > 1.7) return; yield null; } })(this));
    if (o.aberta) { const vem = this.chegaNoFundo(M), indo = this.levaEu(...LUGAR, 1.25); this.sfx('creak1', D.x + 1.5, y, D.z, 1, { ref: 3, livre: 1, delay: 0.15 }); clareia(); await indo; await vem; await this.w(0.25); } else if (o.antes) { const indo = this.levaEu(...LUGAR, 1.25); await this.w(0.35); this.sfx('creak2', D.x, y + 1.2, D.z, 1.3, { ref: 3, livre: 1 }); world.setDoor(PORTA, true, 0.42, FORA); clareia(); await indo; await this.ate(() => q.cur > 0.98, 3); } else { [me.x, me.z] = LUGAR; world.setDoor(PORTA, true, 'now', FORA); brilho = 0.85; }
    if (me.light) { me.light = false; audio.play('click', { vol: 0.35 }); } const caixa = (this.caixa = audio.play('tr_caixinha', { pos: { x: 13.2, y: y + 0.8, z: D.z }, vol: o.antes ? 1.5 : 1.15, ref: 3.2, livre: 1, muf: 3000, firme: 1 })); olho.x = FUNDO; olho.y = y + 0.82; olho.z = TRILHO + 0.03; olho.k = 4;
    // ela pede ajuda chorando, parada, com o urso no colo. A câmera chega devagar enquanto ela fala
    const zoom = this.aos(o.antes ? 3.2 : 2.6, (k) => { this.api.fov(74 - 38 * S(k)); }); await this.w(o.antes ? 0.9 : 0.35); caixa?.vol(o.antes ? 0.66 : 0.48, 0.4); /* a caixinha continua, mais baixa, para as duas vozes ficarem na frente */ const voz = this.fala('me1', M, 0, 5.2); await this.w(1.5); M.olho = null; M.encara = true; await voz; await zoom;
    // "Quem... quem é você?" Ele puxa o ar tremendo antes de falar. Ela não responde, e a porta começa a se fechar devagar. Ela continua parada, olhando para ele
    await this.w(0.05); await this.fala('me2', null, 0, 1.7); caixa?.vol(o.antes ? 1.5 : 1.15, 0.9); await this.w(o.antes ? 0.45 : 0.2); M.face = 'neutro'; const FECHA = o.antes ? 5.4 : 4.3, t0 = this.t; world.setDoor(PORTA, false, 1 / FECHA); this.sfx('creak3', D.x, y + 1.2, D.z, 1.1, { ref: 3, livre: 1, rate: 0.62 }); this.sfx('creak2', D.x, y + 1.2, D.z, 0.8, { ref: 3, livre: 1, rate: 0.6, delay: FECHA * 0.48 });
    olho.k = 3; this.aos(FECHA * 0.6, (k) => { const e = S(k); this.api.fov(36 + 6 * e); olho.y = y + 0.82 + 0.1 * e; olho.z = TRILHO + 0.03 + 0.25 * e; }); await this.ate(() => q.cur <= FALTA, FECHA + 1);
    // faltam uns 30% para fechar: aí ela corre, com o urso no braço. Cada passo bate mais forte na madeira
    const t1 = this.t, TUDO = Math.max(0.6, t0 + FECHA - t1); M.p.urso(1); M.trilha([[D.x + 0.72, linha(D.x + 0.72)]], { vel: ((FUNDO - D.x - 0.72) / TUDO) * 1.02, anim: 'run', fim: 'run', ja: 1, lim: 3 }).catch(() => {}); caixa?.rate(0.86);
    const passos = this.fundo((function* (h) { for (let i = 0; ; i++) { const k = clamp((h.t - t1) / TUDO, 0, 1); h.sfx('pisao' + (1 + (i % 5)), Math.max(D.x + 0.3, M.x), y + 0.1, D.z, 1.0 + 1.6 * k * k, { ref: 4.5, livre: 1, rate: 1.1 - 0.2 * k }); fx.shake(0.1 + 0.42 * k * k); yield 0.25 - 0.05 * k; } })(this)); this.aos(TUDO, (k) => { const e = S(k); this.api.fov(42 + 14 * e); olho.x = FUNDO + (D.x + 0.5 - FUNDO) * e; olho.y = y + 0.92 + 0.46 * e; olho.z = TRILHO + 0.28 + (D.z - 0.1 - TRILHO - 0.28) * e; });
    await this.ate(() => q.cur <= 0.001, TUDO + 1); passos?.(); M.some(); brilho = 0;
    // no instante em que a porta encosta, ela estoura de volta, bate no fim do curso, e quem vem é Ashley, com as duas mãos no pescoço dele
    const x0 = D.x + 0.5, dx = me.x - D.x, dz = me.z - D.z, dl = Math.hypot(dx, dz), ux = dx / dl, uz = dz / dl, fx1 = () => me.x - ux * 0.56, fz1 = () => me.z - uz * 0.56, falta = () => Math.hypot(C.x - me.x, C.z - me.z), perto = (v, l, dy) => { const k = S((1.35 - falta()) / 0.75), s = l * (0.16 - 0.085 * k), ax = C.x + ux * 0.62, az = C.z + uz * 0.62; return v.set(ax + (cam.position.x - ux * 0.07 - ax) * k + uz * s, y + 1.4 + (cam.position.y + dy - y - 1.4) * k, az + (cam.position.z - uz * 0.07 - az) * k - ux * s); };
    C.por(x0, y, D.z - 0.04, -PI / 2).faz('run', 'grito'); C.alvoYaw = undefined; C.encara = true; C.livre = false; C.toque = { L: (v) => perto(v, 1, -0.19), R: (v) => perto(v, -1, -0.17), k: 1, vai: 8, dedos: 0.3 }; brilho = 1.35;
    const cara = this.lampada(D.x, y + 1.9, D.z + 0.3, 1.9, [0.86, 0.92, 1], 0.9), fim = this.fundo((function* () { for (;;) { cara.x = Math.max(me.x + 0.25, C.x - 0.8); yield null; } })()); world.setDoor(PORTA, true, 11, FORA); this.sfx('batida1', D.x - 0.8, y + 1, D.z + 0.5, 1.1, { ref: 4, livre: 1, delay: 0.1 }); audio.dip(1, 0.01); caixa?.rate(0.62); caixa?.vol(o.antes ? 2 : 1.7, 0.1); audio.play('jumpscare3', { vol: 1.7 }); const grito = audio.play('tr_grito1', { vol: 1.15, rate: 0.95 }); this.sfx('door_burst', D.x, y + 1, D.z, 1.6, { ref: 5, livre: 1 }); fx.hit(0.6); fx.shake(1.3); this.rosto = 0.3; Object.assign(olho, { x: C.x, y: y + 1.5, z: D.z, k: 22 });
    // corre de verdade até ele: as pernas acompanham o chão, e cada passo bate na madeira
    let pe = this.t + 0.1; C.semFreio = true; C.trilha([[D.x - 0.1, D.z - 0.08], [fx1(), fz1()]], { vel: 4.7, anim: 'run', fim: 'empurra', ja: 1, lim: 1.4 }).catch(() => {});
    const t2 = this.t; await this.ate(() => { olho.x = Math.min(C.x, D.x + 2); olho.z = C.z; this.api.fov(56 + 10 * S((this.t - t2) / 0.4)); if (this.t > pe) { pe = this.t + 0.2; this.sfx('pisao' + (1 + Math.floor(Math.random() * 5)), C.x, y + 0.1, C.z, 2.2, { ref: 5, livre: 1, rate: 0.95 }); } return C.chegou || falta() <= 0.59; }, 1.4);
    const limpa = () => { grito?.stop(0.9); fio?.(); fim?.(); this.extras = this.extras.filter((l) => l !== sala && l !== frente && l !== chao && l !== cara); this.rosto = 0; C.toque = null; C.encara = false; C.vol = vol0; }; if (o.antes) { C.para(); C.semFreio = false; fx.shake(1.8); audio.play('empurrao', { vol: 1.1 }); audio.play('arfada', { vol: 0.9, delay: 0.05 }); limpa(); return; }
    // as mãos fecham no pescoço; ele é empurrado para trás, sem ar, e a cena corta
    C.para(); C.semFreio = false; fx.shake(1.8); C.faz('empurra', 'grito'); C.toque.dedos = 0.55; audio.play('empurrao', { vol: 1.1 }); audio.play('arfada', { vol: 0.9, delay: 0.05 }); C.alvoYaw = Math.atan2(ux, uz); const xf = C.x, zf = C.z, mx = me.x, mz = me.z; await this.aos(0.55, (k) => { const e = S(k); me.x = mx + ux * 0.16 * e; me.z = mz + uz * 0.16 * e; C.x = xf + ux * 0.27 * e; C.z = zf + uz * 0.27 * e; olho.x = C.x; olho.z = C.z; olho.y = y + 1.5 + 0.03 * Math.sin(k * 40) * (1 - k); });
    fx.fade(1); fx.fadeV = 1; limpa(); C.some(); C.face = 'neutro';
  },
};

// A história de cada cômodo trancado: o que há para ver lá dentro e o que acontece depois que Ethan vê.
// escritório: o caderno de sustos e a foto tirada por alguém na grade; quarto de criança: a amiga da parede; ateliê: o molde; garagem: a mala dela;
// oficina: a planta das passagens; biblioteca: o diário da avó. Cada acontecimento vem uma vez só (E.f.h_*); os papéis ficam lá para serem vistos de novo.
import * as THREE from 'three';
import * as H from '../shared/house.js';
import { Builder } from './builder.js';
import { canvasTex, lit } from './materials.js';
import { plane } from './world.js';
import { comTexto } from './i18n.js';
import { realce } from './objetos.js';
import { croissant3D } from './comer.js';
import { polaroid, mural, caderno, desenho, molde, passagem, planta, diario } from './papeis.js';

const PI = Math.PI, R = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), S = (k) => ((k = Math.max(0, Math.min(1, k))), k * k * (3 - 2 * k));
// uma folha 3D com o desenho de um canvas
const folha = (faz, w, h, o = {}) => comTexto(plane(textura(faz(), w, h), w, h, { r: 0.92, ...o }), () => textura(faz(), w, h));
function textura(c, w, h) { const W = w >= h ? 768 : Math.round((768 * w) / h), Hh = Math.round((W * h) / w); return canvasTex(W, Hh, (g) => g.drawImage(c, 0, 0, W, Hh)); }
// as fotos: onde ela estava, para que lado, de onde ele fotografou, a roupa e a pose
const FOTOS = [
  { l: '31', a: [5.3, 0, 7.2, 0], de: [5.05, 1.62, 8.3], r: 'dia', p: 'assustada' }, { l: '32', a: [14.2, 0, 1.4, 0], de: [13.75, 1.7, 2.35], r: 'dia', p: 'assustada' }, { l: '33', a: [3.4, 3, 10.8, PI], de: [3.2, 4.5, 9.6], r: 'pijama', p: 'assustada' },
  { l: '35', a: [11.0, 3, 2.2, 0.5], de: [11.5, 4.66, 3.1], r: 'pijama', p: 'assustada' }, { l: '36', a: [11.6, -3, 9.6, PI], de: [11.4, -1.4, 8.45], r: 'pijama', p: 'assustada' },
];
const MALA = { x: 18.45, y: 0, z: 9.5, r: -PI / 2 + 0.24 }, GRADE = { x: 4, y: 5.42, z: 6 }, CARRO = { x: 20.64, y: 0.34, z: 8.97 };

function caderno3D() { const B = new Builder(); B.box('tecido', 0.17, 0.014, 0.22, 0, 0.007, 0, '#27405c'); B.box('movel', 0.162, 0.012, 0.212, 0.003, 0.008, 0, '#d9d2bd'); B.box('tecido', 0.17, 0.003, 0.22, 0, 0.0155, 0, '#27405c'); B.box('movel', 0.09, 0.001, 0.05, 0.01, 0.0176, -0.045, '#d9d2bd'); for (let i = 0; i < 12; i++) B.cyl('metal', 0.0042, 0.0042, 0.006, -0.083, 0.012, -0.095 + i * 0.0172, '#9a9c9f', PI / 2); return B.build(); }
function diario3D() { const B = new Builder(); B.soft('tecido', 0.18, 0.034, 0.24, 0, 0.017, 0, '#4a1f1b', 0, 0, 0, 4); B.box('movel', 0.166, 0.024, 0.226, 0.009, 0.017, 0, '#cdbb92'); B.box('metal', 0.02, 0.036, 0.03, 0.086, 0.018, 0, '#a8894a'); B.box('tecido', 0.006, 0.0015, 0.1, 0.02, 0.018, 0.15, '#7d2622'); return B.build(); }
// a mala: a tampa é um grupo à parte, com a dobradiça atrás
function mala3D() {
  const g = new THREE.Group(), C = '#5a3a24', E = '#2e1c10', L = '#b08a3e', B = new Builder(), w = 0.66, h = 0.15, d = 0.44, t = 0.012; B.box('tecido', w, t, d, 0, t / 2, 0, C); for (const s of [-1, 1]) { B.box('tecido', w, h, t, 0, h / 2, s * (d / 2 - t / 2), C); B.box('tecido', t, h, d, s * (w / 2 - t / 2), h / 2, 0, C); for (const q of [-1, 1]) B.soft('tecido', 0.05, 0.05, 0.05, s * (w / 2 - 0.018), 0.022, q * (d / 2 - 0.018), E, 0, 0, 0, 3); B.box('tecido', 0.035, h + 0.002, 0.004, s * 0.19, h / 2, d / 2 + 0.002, E); B.box('metal', 0.045, 0.03, 0.008, s * 0.19, h - 0.018, d / 2 + 0.006, L); }
  B.box('tecido', w - 0.03, 0.006, d - 0.03, 0, 0.018, 0, '#8d7f68'); const roupa = (x, z, a, b, n, c) => { for (let i = 0; i < n; i++) B.soft('tecido', a, 0.022, b, x + (i % 2) * 0.004, 0.032 + i * 0.02, z, c[i % c.length], 0, (i % 3 - 1) * 0.03, 0, 4); }; roupa(-0.19, 0.0, 0.23, 0.36, 5, ['#6d7f90', '#8a4a50', '#c7bda6']); roupa(0.1, -0.09, 0.26, 0.18, 4, ['#39424e', '#b9a98c']); roupa(0.1, 0.1, 0.26, 0.16, 3, ['#a04a5a', '#d2c8b4']); B.cyl('liso', 0.02, 0.02, 0.11, 0.285, 0.07, -0.1, '#8fa6a0', PI / 2, 0, 0, 12); g.add(B.build());
  const T = new THREE.Group(), K = new Builder(), h2 = 0.07; K.box('tecido', w, t, d, 0, h2 - t / 2, d / 2, C); for (const s of [-1, 1]) { K.box('tecido', w, h2, t, 0, h2 / 2, d / 2 + s * (d / 2 - t / 2), C); K.box('tecido', t, h2, d, s * (w / 2 - t / 2), h2 / 2, d / 2, C); for (const q of [-1, 1]) K.soft('tecido', 0.05, 0.05, 0.05, s * (w / 2 - 0.018), h2 - 0.02, d / 2 + q * (d / 2 - 0.018), E, 0, 0, 0, 3); K.box('tecido', 0.035, 0.004, d + 0.004, s * 0.19, h2 + 0.002, d / 2, E); } K.box('tecido', w - 0.03, 0.004, d - 0.03, 0, h2 - t - 0.002, d / 2, '#8d7f68'); K.box('tecido', 0.13, 0.02, 0.022, 0, h2 / 2, d + 0.03, E); for (const s of [-1, 1]) K.box('metal', 0.014, 0.024, 0.03, s * 0.07, h2 / 2, d + 0.014, L); T.add(K.build()); T.position.set(0, h, -d / 2); g.add(T);
  const bil = folha(passagem, 0.2, 0.132); bil.rotation.x = -PI / 2; bil.rotation.z = 0.2; bil.position.set(0.1, 0.108, 0.02); g.add(bil); bil.visible = false; g.rotation.y = MALA.r; return { g, abre: (k) => { T.rotation.x = -1.88 * S(k); bil.visible = k > 0.1; } };
}

export const COMODOS = {
  // mostra uma coisa escrita ou desenhada, uma página por vez. Termina quando ele guarda
  async mostra(folhas, som = 'paper') { const { S: s } = this; this.lendo = null; this.pags = folhas.slice(1); s.reading = true; this.api.folha(folhas[0], this.pags.length, 1); this.audio.play(som, { vol: 0.8 }); await this.ate(() => !s.reading); },
  vira() { if (!this.pags?.length) return false; const c = this.pags.shift(); this.api.folha(c, this.pags.length, 1); this.audio.play('paper', { vol: 0.6, rate: 1.1 }); return true; },
  // livre para uma cena: nada na mão, ninguém falando, e Ashley em nenhum lugar
  // longe: também serve se ela só ronda em outra parte da casa, sem dar para ver
  sossegado(sala, longe) { const { me, cac: C, cel } = this, fora = longe && C.modo === 'ronda' && (C.dist > 7 || Math.abs(C.y - me.y) > 1) && !this.aVista(C); return this.sala === sala && this.livrePara() && !this.falando && !cel.aberto && !this.exame?.a && !this.cata?.q && !this.naPorta && !this.palmando && !this.empurrando && (fora || (!C.on && (C.modo === 'fora' || (C.modo === 'dutos' && !C.rasto)))) && !me.entra && !me.hide; },

  // ------------------------------------------------------------ o que fica em cada cômodo
  montaComodos() {
    const { E } = this; if (E.cap < 2) return; const ver = (id, m, x, y, z, label, f, o) => { if (!this.coisas.has(id)) this.poe(id, m, x, y, z, label, () => { if (this.emCaca || this.jogando()) this.api.warn('Agora não. Ela está atrás de você.'); else f().catch(() => {}); }, { ja: 1, bias: -0.05, ...o }); };
    // o prato dele: a última mordida não foi Ethan quem deu
    if (!this.coisas.has('lanche')) { const p = this.poe('lanche', croissant3D(), 12.6, 0.8, 8.7); p.rotation.y = 0.3; for (let i = 0; i < 3; i++) p.morde(); }
    // escritório
    const cd = caderno3D(); cd.rotation.y = PI / 2 + 0.2; ver('caderno', cd, 0.52, 3.765, 4.32, 'Abrir o caderno', async () => { await this.mostra([caderno()]); E.f.caderno = 1; }); this.fotos ||= []; this.penduraFotos(); if (!this.revelando) this.fundo(this.revela());
    // quarto de criança
    ver('desenhos', null, 9.66, 4.1, 7, 'Olhar os desenhos', async () => { await this.mostra([0, 1, 2].map(desenho)); E.f.desenhos = 1; }, { r: 2.2 });
    // ateliê
    const mo = folha(molde, 0.62, 0.45); mo.rotation.z = -0.03; ver('molde', mo, 21.0, 4.42, 0.075, 'Olhar o molde', () => this.mostra([molde()]), { r: 2.1 });
    // garagem
    if (!this.coisas.has('mala')) { const M = (this.mala = mala3D()); M.abre(E.f.mala ? 1 : 0); const passa = () => this.mostra([passagem()]).then(() => { E.f.passagem = 1; }); ver('mala', M.g, MALA.x, MALA.y, MALA.z, () => (E.f.mala ? 'Ver a passagem' : 'Abrir a mala'), async () => { if (E.f.mala) { await passa(); return; } if (this.abrindoMala) return; this.abrindoMala = true; this.sfx('click', MALA.x, 0.2, MALA.z, 0.9, { livre: 1, rate: 0.8 }); this.sfx('creak2', MALA.x, 0.2, MALA.z, 0.5, { livre: 1, delay: 0.2, rate: 1.3 }); await this.aos(0.95, (k) => M.abre(k)); this.abrindoMala = false; E.f.mala = 1; }, { dy: 0.16, r: 2.1 }); }
    // oficina
    const pl = folha(planta, 0.66, 0.44); pl.rotation.x = -PI / 2; pl.rotation.z = -0.09; ver('planta', pl, 20.0, 0.933, 0.53, 'Abrir a planta', async () => { await this.mostra([planta()]); E.f.planta = 1; });
    // biblioteca
    const di = diario3D(); di.rotation.y = 0.5; ver('diario', di, -5.3, 0.47, 11.1, 'Ler o diário', async () => { await this.mostra(diario()); E.f.diario = 1; });
    this.montaGalpao(); if (!this.contando) { this.contando = true; this.contaGalpao(); for (const f of ['contoEscritorio', 'contoCrianca', 'contoGaragem', 'contoOficina', 'contoBiblioteca']) this[f]().catch(() => {}); }
  },

  // ------------------------------------------------------------ escritório
  penduraFotos() { const faz = () => mural([...FOTOS.map((q, i) => polaroid(this.fotos[i], 'n.º ' + q.l)), this.fotoDele && this.E.f.h_esc ? polaroid(this.fotoDele, 'n.º 1', '#8c1610') : null]), m = folha(faz, 0.96, 0.64); m.rotation.y = PI; this.poe('mural', m, 3.02, 4.5, 5.925, 'Olhar as fotos', () => { this.mostra([faz()]).catch(() => {}); }, { ja: 1, r: 2.2 }); },
  // as fotos são tiradas de verdade, uma por vez, dentro da casa, quando ninguém está olhando para aqueles cômodos
  *revela() {
    this.revelando = true; const { nor: A, E } = this; for (let i = 0; i < FOTOS.length; i++) { if (this.fotos[i]) continue; yield 0.35; yield () => !A.on && !this.S.reading; this.fotos[i] = this.fotoDela(FOTOS[i]); } if (E.f.h_esc && !this.fotoDele) { yield 0.3; this.fotoDele = this.fotografaEle(); } yield () => this.sala !== 'escritorio'; if (this.coisas.has('mural')) this.penduraFotos(); this.revelando = false;
  },
  // na foto o chão é o de onde a pessoa foi posta, não o da última cena dela: sem isso o pé afundava no assoalho
  fotoDela({ a: [x, y, z, yaw], de, r, p }) { const { nor: A } = this, q = A.p, chao = q.chao; return this.api.foto(de, [x, y + 1.42, z], { fov: 44, monta: () => { q.chao = null; q.veste(r); q.root.visible = true; q.root.position.set(x, y, z); q.root.rotation.set(0, yaw, 0); q.setFace('grito'); q.pose(p, 0.02, true); for (let i = 0; i < 4; i++) q.pose(p, 0.2); q.root.updateMatrixWorld(true); q.look(new THREE.Vector3(...de)); q.root.updateMatrixWorld(true); }, desmonta: () => { q.chao = chao; q.root.visible = false; q.veste(this.roupa || 'pijama'); } }); },
  // Ethan visto de cima, por trás, da grade do teto. Sem ele no cômodo (jogo salvo), é ele sentado à escrivaninha
  fotografaEle() { const { me } = this, E = (this.hom ||= this.homem()), q = E.p, chao = q.chao, aqui = this.sala === 'escritorio', x = aqui ? me.x : 1.35, z = aqui ? me.z : 4.1, yaw = (aqui ? me.yaw : PI / 2) + PI; return this.api.foto([GRADE.x, GRADE.y - 0.06, GRADE.z - 0.14], [x, 4.15, z], { fov: 46, exp: 1.9, monta: () => { q.chao = null; q.root.visible = true; q.root.position.set(x, 3, z); q.root.rotation.set(0, yaw, 0); q.setFace('neutro'); q.pose('idle', 0.02, true); q.root.updateMatrixWorld(true); }, desmonta: () => { q.chao = chao; q.root.visible = false; } }); },
  async contoEscritorio() {
    const { E, me, audio, world } = this; if (E.f.h_esc) return; await this.ate(() => (E.f.caderno || E.chaves.includes('infancia')) && this.sossegado('escritorio')); await this.w(1.3); await this.ate(() => this.sossegado('escritorio') && me.x < 3.6);
    // o clarão vem da grade, atrás dele. Alguém guardou a câmera e foi embora pela parede
    const L = this.lampada(GRADE.x, GRADE.y - 0.12, GRADE.z - 0.3, 9, [1, 0.97, 0.92], 0); this.fotoDele = this.fotografaEle(); this.sfx('flash', GRADE.x, GRADE.y, GRADE.z, 1.5, { ref: 3, livre: 1 }); L.cur = 6.5; await this.w(0.07); this.murcha((k) => { L.cur = 6.5 * (1 - k) ** 2; }, 0.3); world.grades.escritorio && (world.grades.escritorio.tremor = 0.9);
    const p = folha(() => polaroid(this.fotoDele, 'n.º 1', '#8c1610'), 0.088, 0.106, { both: 1 }), x0 = GRADE.x, z0 = GRADE.z - 0.22; realce(p, '#ffe2b0', 0.5); await this.w(1.45); this.poe('foto', p, x0, 5.2, z0); const t0 = this.t; this.sfx('risobaixo', GRADE.x, GRADE.y, GRADE.z + 0.4, 0.8, { ref: 1.8, livre: 1 });
    await this.ate(() => { const t = this.t - t0, y = Math.max(3.012, 5.2 - 0.95 * t); p.position.set(x0 + Math.sin(t * 3.4) * 0.17, y, z0 - 0.16 * t + Math.cos(t * 2.3) * 0.08); p.rotation.set(-PI / 2 + Math.sin(t * 5.2) * 0.5 * (y > 3.02 ? 1 : 0), 0, t * 1.1); return y <= 3.012; }, 4); p.rotation.set(-PI / 2, 0, 2.5); this.sfx('paper', p.position.x, 3.05, p.position.z, 0.5, { rate: 1.3 });
    this.fundo((function* (h) { for (let i = 0; i < 3; i++) { h.sfx('duto' + (1 + i), GRADE.x + i * 1.1, GRADE.y, GRADE.z + 0.4, 1.1, { ref: 2.6, livre: 1 }); yield 1.3; } })(this)); this.fundo((function* (h) { yield 0.7; h.fala('ba2', null, 1); })(this)); this.extras = this.extras.filter((q) => q !== L);
    this.poe('foto', p, p.position.x, 3.014, p.position.z, 'Pegar a foto', () => { this.tira('foto'); this.mostra([polaroid(this.fotoDele, 'n.º 1', '#8c1610')]).then(() => { E.f.h_esc = 1; this.salva(1); }).catch(() => {}); }, { ja: 1, pega: 'nota', bias: -0.1, r: 2.3 }); await this.ate(() => E.f.h_esc || this.sala !== 'escritorio' && this.t - t0 > 40); E.f.h_esc = 1; await this.ate(() => this.sala !== 'escritorio'); this.penduraFotos();
  },

  // ------------------------------------------------------------ quarto de criança
  async contoCrianca() {
    const { E, me } = this; if (E.f.h_inf) return; await this.ate(() => E.f.desenhos && this.sossegado('infancia')); const P = { x: 9.42, y: 4.0, z: 6.1 }, parede = (de) => this.audio.play('par_parede', { vol: 3.2, cru: 1, de }); // a gravação já gira em volta da cabeça: toca inteira, como veio, bem mais alta. A batida dela é mais forte que a dele
    await this.w(1.2); parede(3.7); /* antes disso o arquivo é só silêncio */ await this.w(11.4); this.fala('ba1', null, 1); await this.w(1.5); let bati = false; this.poe('bater', null, 9.58, 4.15, 6.1, 'Bater de volta', () => { bati = true; }, { r: 1.9, bias: -0.08 }); await this.ate(() => bati || this.sala !== 'infancia', 16); this.tira('bater');
    if (bati) {
      // ela responde do mesmo jeito, ri, e sobe raspando por dentro da parede até a grade
      await this.bateDeVolta(P); await this.w(1.3); parede(11.1); await this.w(4.6); this.sfx('giggle3', P.x, P.y, P.z, 0.9, { ref: 2, muf: 1500, livre: 1 }); await this.w(1.5);
      for (const [n, x, y, z] of [['duto1', 9.5, 4.7, 5.5], ['duto2', 10.9, 5.4, 5], ['duto3', 12.4, 5.42, 4.9]]) { this.sfx(n, x, y, z, 1.2, { ref: 2.6, livre: 1 }); await this.w(1.15); } const g = this.world.grades.infancia; if (g) g.tremor = 0.8; this.sfx('grade', 12.4, 5.42, 5, 0.35, { rate: 1.3 }); await this.w(1.6); this.sfx('risobaixo', 12.4, 5.42, 4.8, 0.8, { ref: 1.8, livre: 1 });
    } else { await this.w(1); parede(13.7); }
    E.f.h_inf = 1; void me; this.salva(1);
  },
  // ele chega perto da parede, fecha a mão esquerda e bate três vezes: cada encontro do punho com a parede cai em cima de uma batida do áudio
  async bateDeVolta(P) {
    const { me, audio, fx } = this, TOCA = [0.02, 0.42, 0.9], X = 9.68, mao = { k: 0, livre: 1, soco: { dedos: 1, punho: [0.5, 0, 0] }, p: (q, v) => (q === 'E' ? v.set(X + longe, P.y + 0.3 + longe * 0.25, P.z + 0.1) : null) }; let longe = 0.16; me.preso = true; me.crouch = false; const facho = !this.mau && !this.falha, luz = (a, b) => facho && this.aos(0.6, (k) => { this.luzK = a + (b - a) * S(k); }).catch(() => {}); luz(1, 0.3); /* tão perto da parede, o facho inteiro estouraria de branco */ this.forca = { x: 9.5, y: P.y + 0.24, z: P.z + 0.06, k: 5 };
    await this.levaEu(10.2, P.z + 0.02, 1.2); this.maosEu = mao; audio.play('pano', { vol: 0.35, rate: 1.2 }); await this.aos(0.5, (k) => { mao.k = S(k); }); await this.w(0.25); await this.aos(0.14, (k) => { longe = 0.16 * (1 - k * k); });
    audio.play('par_ethan', { vol: 0.6 }); const t0 = this.t; let n = 0; await this.ate(() => { const t = this.t - t0; while (n < 3 && t >= TOCA[n]) { fx.shake(0.16); n++; } const i = n - 1, a = TOCA[i] ?? 0, b = TOCA[i + 1], u = b ? clamp((t - a) / (b - a), 0, 1) : Math.min(1, (t - a) / 0.5); longe = i < 0 ? 0 : b ? 0.14 * 4 * u * (1 - u) : 0.1 * S(u); return !b && u >= 1; }, 3);
    await this.w(0.25); await this.aos(0.45, (k) => { mao.k = 1 - S(k); longe = 0.1 + 0.1 * k; }); this.maosEu = null; luz(0.3, 1); this.forca = null; me.preso = false;
  },

  // ------------------------------------------------------------ garagem
  // a buzina estoura, a luz do teto do carro acende, e ela está ao volante. A luz pisca, e ela já está no banco do lado dele, com as mãos no vidro.
  // No escuro seguinte ela se abaixa e o carro fica vazio. Só depois disso dá para se esconder nele
  async contoGaragem() {
    const { E, me, audio, fx, cac: C } = this; if (E.f.h_gar) return; let ja = 0; // dispara na primeira vez que ele passa pelo carro. Até lá não dá para se esconder nele
    await this.ate(() => { const ok = E.cap >= 5 && !(E.cap === 5 && E.f.saiu) && this.sossegado('garagem', 1) && Math.hypot(me.x - 20.3, me.z - clamp(me.z, 6.9, 11)) < 2.6; if (!ok) ja = 0; else ja ||= this.t; return ok && this.t - ja > 0.7; }); E.f.h_gar = 1; this.buzinando = true; const bar = this.barulho, tinha = C.modo !== 'fora'; C.desliga(); this.barulho = false; this.esconde = false; if (E.f.passagem) { this.fala('so8', null, 1); await this.w(2.2); }
    C.por(CARRO.x, CARRO.y, CARRO.z, 0); C.livre = false; C.encara = true; C.oculta = true; C.p.assento = 0.12; C.p.pe = 0.66; C.p.curva = -0.14; C.faz('sit', 'riso'); C.toque = { L: (v) => v.set(20.77, 0.9, 9.28), R: (v) => v.set(20.5, 0.9, 9.28), k: 1, vai: 9 }; /* as duas mãos no volante */ const L = this.lampada(20.3, 1.24, 9.05, 2.6, [1, 0.84, 0.6], 0), F = [0.62, -0.62].map((s) => this.lampada(20.3 + s, 0.68, 11.5, 3.6, [1, 0.9, 0.72], 0)); await this.w(0.1); C.oculta = false; L.cur = 0.8; for (const f of F) f.cur = 2.2; const bz = this.sfx('buzina', 20.3, 0.9, 10.4, 1.7, { ref: 4, livre: 1 }); audio.play('jumpscare7', { vol: 0.55, delay: 0.05 }); audio.assustou = true; fx.shake(0.9); fx.hit(0.3); void bz;
    // de pé, o teto do carro esconderia o rosto dela: no susto ele recua um passo e se encolhe, na altura do vidro
    me.preso = true; me.run = false; me.crouch = true; me.abaixa = 0; audio.play('arfada', { vol: 0.9, delay: 0.1 }); const olho = (this.forca = { x: CARRO.x, y: 1.1, z: CARRO.z + 0.05, k: 11 }); const dele = me.x < 19.3; if (dele) this.levaEu(17.75, 9.8, 2.1).catch(() => {}); /* dali o rosto dela aparece inteiro na janela da frente */
    audio.loop('radio', 'musicbox', 0.5, { pos: { x: 20.3, y: 1, z: 9.3 }, ref: 2, fade: 0.1 }); await this.w(1.15); L.cur = 0; this.sfx('apaga', 20.3, 1, 9, 0.5, { rate: 1.3 }); await this.w(0.16); if (dele) { C.por(19.9, CARRO.y, 9.05, 0); C.faz('sit', 'grito'); C.toque = { L: (v) => v.set(19.53, 1.02, 9.42), R: (v) => v.set(19.52, 1.04, 9.16), k: 1, vai: 30 }; /* pernas para a frente, dentro do carro: só a cabeça e as mãos viram para ele */ L.x = 19.65; olho.x = 19.9; olho.z = 9.1; olho.y = 1.14; } await this.w(0.08); L.cur = 1.1; audio.play('sting1', { vol: 1 }); audio.play('vidraca', { vol: 0.7 }); fx.shake(0.8); fx.hit(0.25); await this.w(0.55); C.face = 'riso'; await this.w(0.5); this.ri({ x: CARRO.x, y: 0, z: CARRO.z }, 0.9); await this.w(0.9); this.api.pisca(0.9); audio.end('radio', 0.15); this.sfx('apaga', 20.3, 1, 9, 0.6); L.cur = 0; for (const f of F) f.cur = 0; const d0 = C.dy || 0; await this.aos(0.4, (k) => { C.dy = d0 - 0.85 * S(k); }); C.some(); C.dy = 0; C.encara = false; C.toque = null; C.p.pe = undefined; C.p.curva = undefined; C.p.assento = 0.45; this.extras = this.extras.filter((q) => q !== L && !F.includes(q));
    this.forca = null; me.crouch = false; me.preso = false; this.sfx('por_abre1', 21.3, 0.8, 8.7, 0.9, { rate: 1.3 }); this.sfx('corridinha', 21.8, 0.1, 7.4, 0.9, { delay: 0.5 }); this.sfx('grade', 20.8, 2.42, 5.5, 1, { delay: 1.5 }); const g = this.world.grades.garagem; if (g) this.fundo((function* () { yield 1.5; g.tremor = 1; })()); audio.play('ofego', { vol: 0.7, delay: 0.4 }); this.esconde = true; this.buzinando = false; this.salva(1); await this.w(5); this.fundo((function* (h) { yield () => E.f.passagem && !h.S.reading && !h.falando && !h.emCaca; yield 1; h.fala('so7', null, 1); })(this)); await this.w(6); this.barulho = bar; if (tinha && C.modo === 'fora') C.comeca(20);
  },

  // ------------------------------------------------------------ oficina
  // ele acabou de ver por onde ela anda. Ela passa agora, por cima da cabeça dele
  async contoOficina() {
    const { E } = this; if (E.f.h_ofi) return; await this.ate(() => E.f.planta && this.sossegado('oficina')); E.f.h_ofi = 1; await this.w(1.5); const P = [[22.6, 1.0], [21.4, 2.6], [20.2, 3.9], [18.4, 4.6], [16.4, 5.0]];
    for (let i = 0; i < P.length; i++) { const [x, z] = P[i]; this.sfx('duto' + (1 + i), x, 2.72, z, 1.5, { ref: 2.8, livre: 1, muf: 2600 }); for (let k = 0; k < 16; k++) this.api.po?.add({ x: x + R(-0.4, 0.4), y: 2.7, z: z + R(-0.4, 0.4), vx: R(-0.06, 0.06), vy: -0.1, vz: R(-0.06, 0.06), g: 0.5, vida: 1.6, tam: R(0.004, 0.011), cor: [0.5, 0.45, 0.38], a: 0, piso: 0.01 }); await this.w(0.95); }
    await this.w(0.7); this.sfx('risobaixo', 16.3, 2.6, 5.1, 0.8, { ref: 2, livre: 1, muf: 2200 }); await this.w(1.2); this.fala('so5', null, 1);
  },

  // ------------------------------------------------------------ biblioteca
  // o relógio parado bate três vezes sozinho
  async contoBiblioteca() {
    const { E, world } = this; if (E.f.h_bib) return; await this.ate(() => E.f.diario && this.sossegado('biblioteca')); E.f.h_bib = 1; await this.w(1.8); for (let i = 0; i < 3; i++) { this.sfx('sino', 6.8, 1.6, 7.35, 2.2, { ref: 7, livre: 1 }); if (i === 1) this.api.pisca(0.35); await this.w(2.5); }
    await this.w(0.8); this.sfx('batida2', -3.4, 0.4, 8.85, 1.1, { ref: 2.4 }); await this.w(1.4); this.fala('ba1', null, 1); void world;
  },
};

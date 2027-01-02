// A busca: como Ashley confere o lugar onde Ethan está escondido. Ela entra no cômodo, passa reto, para, e a casa fica quieta.
// A cabeça vira antes do corpo, ela volta devagar e só então abre a porta (ou se abaixa) e pega. Ela nunca aparece do nada.
// Também é aqui que fica o tempo de respirar entre um susto e outro.
import * as H from '../shared/house.js';
import { XINGA } from './cacadas.js';
const R = (a, b) => a + Math.random() * (b - a);
const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), S = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, hip = Math.hypot;
// a sorte de quem se esconde. Em cada caçada ela tem 1 chance em 6 de acertar onde ele está. Achado, ele tem 1 em 3 de atordoá-la ao sair
export const ACERTA = 1 / 6, ATORDOA = 1 / 3;
const RENTE = new Set(['mesa', 'cama']), SEM_PORTA = new Set(['mesa', 'cama', 'banheira']);

export const PROCURA = {
  // ------------------------------------------------------------ tempo de respirar
  // audio.js avisa quando toca um susto; o fim de uma perseguição também conta
  anotaSusto() { this.sustoEm = this.t; this.prox = Math.max(this.prox || 0, 16); },
  // faz pelo menos `seg` segundos que nada o assusta
  calmo(seg) { return !this.emCaca && !this.empurrando && this.t - (this.sustoEm ?? -1e9) > seg; },
  // quanto ela espera antes de voltar a mexer com ele
  get folga() { return this.sagaz ? 30 : 48; },

  // ------------------------------------------------------------ o que ela percebe enquanto procura
  sentidos(C, diz = () => {}) {
    const { me } = this; let t0 = null; const fora = () => !this.escondido, viu = () => { if (this.ve(C, 1.5)) { t0 ??= this.t; return this.t - t0 > 0.22; } t0 = null; return false; }, ouviu = () => fora() && this.ruido > 0 && hip(this.ondeRuido.x - C.x, (this.ondeRuido.y - C.y) * 2, this.ondeRuido.z - C.z) < this.ruido, larga = () => viu() || ouviu();
    // você apareceu: acabou a brincadeira. Se ela só ouviu, vai olhar
    const mudou = () => {
      if (viu() || (this.ve(C, 1.5) && C.dist < 3)) { this.fala('k1', C, 1); C.cacar(undefined, 0.45); C.virar(me.x, me.z); diz('Corra. Ela só desiste se perder você de vista.'); return true; }
      if (ouviu()) { const r = this.ondeRuido; C.modo = 'procura'; C.voltas = 1; C.tp = 0; C.t = 14 + Math.random() * 6; C.aviso = 0.35; C.vel = 2.3; C.pressa = false; C.anda = C.fim = 'andaFaca'; C.traca(r.x, r.y, r.z); this.ruido = 0; return true; } return false;
    };
    return { viu, ouviu, larga, mudou };
  },
  // um sorteio só por caçada, feito quando ela começa. Não importa o esconderijo nem quantas vezes ele já foi usado
  novaCaca() { this.cacaN = (this.cacaN || 0) + 1; this.achaEsta = Math.random() < ACERTA; },
  vaiAchar(e) { return !!e && !!this.achaEsta; },
  // ele mexe na porta do esconderijo. Com ela ali, ela nota: uma vez em três a folha a acerta e a atordoa; nas outras ela o arranca de lá.
  // Devolve 'preso' (não saiu), 'salto' (sai com força) ou nada
  aoSair(e) {
    const { cac: C } = this, d = hip(C.x - e.ex, C.z - e.ez), y = e.l * 3; if (this.morte) return 'preso';
    if (C.on && C.anim !== 'conta' && d < 3 && Math.abs(C.y - y) < 0.8 && (d < 0.3 || H.los({ x: C.x, y, z: C.z }, { x: e.ex, y, z: e.ez }, this.world.isOpen))) {
      const frente = d < 1.5 || Math.abs(Math.atan2(Math.sin(Math.atan2(e.ex - C.x, e.ez - C.z) - C.yaw), Math.cos(Math.atan2(e.ex - C.x, e.ez - C.z) - C.yaw))) < 1.5;
      if (this.procurandoEle || this.jogando() || this.emCaca || (frente && (C.modo === 'procura' || C.modo === 'ronda'))) { if (Math.random() < ATORDOA) { this.visita('atordoada', C, { e }); return 'salto'; } this.achada = (this.achada || 0) + 1; this.morre(C, 'escondido'); return 'preso'; }
    }
    if (this.querTocaia(e)) this.tocaia(e);
  },
  get procurandoEle() { return this.revistando !== undefined && this.revistando === this.cac.vez && this.cac.modo === 'cena'; },
  // a porta bate nela. Ela cambaleia, berra, xinga, e dois segundos depois começa outra caçada, sem contar
  async v_atordoada(C, { e }) {
    const { me, audio, fx, world } = this, ate = this.turno(C), y = e.l * 3, [ox, oz] = this.saidaDe(e); this.novaCaca(); C.contou = true; this.tocou = this.t; this.largaBusca?.(); this.largaBusca = null; this.armarioAberto = null; this.ilumina(); audio.dip(1, 0.2); audio.end('peito', 2);
    C.para(); C.olho = null; C.encara = false; C.dy = 0; C.vol = 1; C.bicho = C.de4 = false; C.p.segura('faca'); if (C.toque) Object.assign(C.toque, { solta: 1, vai: 9 }); C.p.brando = 0.1; C.yaw = Math.atan2(-ox, -oz); C.alvoYaw = undefined; C.grava('empurrada', { de: 0.3, vel: 1.05, raiz: 0, face: 'grito' }).catch(() => {});
    audio.play('empurrao', { vol: 1.1 }); this.sfx('batida2', e.x, y + 1.2, e.z, 1.2, { ref: 3, livre: 1 }); fx.shake(0.9); this.api.warn('Você atordoou Ash. Corra!', 3);
    const x0 = C.x, z0 = C.z, lados = [0, 0.7, -0.7, 1.3, -1.3].map((a) => { const s = Math.sin(a), c = Math.cos(a); return H.desliza(x0, z0, ox * c + oz * s, oz * c - ox * s, 1.25, y, 0.26, world.isOpen); }).sort((a, b) => hip(b[0] - e.ex, b[1] - e.ez) - hip(a[0] - e.ex, a[1] - e.ez)), [x1, z1] = lados[0]; this.fundo((function* (h) { const t0 = h.t, vez = C.vez; for (;;) { const k = Math.min(1, (h.t - t0) / 0.5), q = 1 - (1 - k) * (1 - k); if (C.vez !== vez) return; C.x = x0 + (x1 - x0) * q; C.z = z0 + (z1 - z0) * q; if (k >= 1) return; yield null; } })(this));
    await ate(0.95); C.p.brando = 0.2; this.berroDe(C); C.virar(me.x, me.z); C.encara = true; this.sfx('scream', C.x, y + 1.5, C.z, 1.5, { ref: 6, livre: 1, rate: 0.96 }); this.grita(C, 'scream'); fx.shake(0.8); await ate(1.15);
    this.xT = 0; this.falando = 0; this.xinga(XINGA.corre, C, 0); C.p.brando = 0.2; C.faz('idle', 'grito'); await ate(2); C.p.brando = 0; C.encara = false; C.giro = 9; this.ruido = 0;
    if (!this.escondido && this.veria(C)) C.cacar(R(15, 22), 0.1); else C.vasculha({ n: this.nivel, alvo: { x: me.hide?.ex ?? me.x, y: me.y, z: me.hide?.ez ?? me.z } });
  },

  // ------------------------------------------------------------ o susto de quem acha que já pode sair
  // só com a casa quieta há um tempo, ela longe, e nunca dois em pouco tempo. É mais comum logo depois de ela ter desistido da busca
  querTocaia(e) {
    const { cac: C, E } = this; if (E.cap < 3 || !(this.barulho || this.sagaz) || this.t - (this.tocou ?? -1e9) < 260 || this.t - (this.entrouEm ?? this.t) < 12 || !this.calmo(9) || this.querMenina() || this.naPorta || this.palmando || this.naLinha || this.noConto || this.plan || this.forca || this.falando || this.cel.aberto || this.nor.on || !this.cantoDe(e)) return false;
    if (!(C.modo === 'dutos' || (C.modo === 'fora' && !C.on && E.cap > 3) || (['ronda', 'procura'].includes(C.modo) && !this.aVista(C)))) return false; return Math.random() < ((this.escapou ?? -1) > this.entrouEm ? 0.4 : 0.1);
  },
  // colada na parede, do lado do esconderijo: quem sai olhando para a frente não a vê
  cantoDe(e) { const [ox, oz] = this.saidaDe(e), y = e.l * 3; for (const a of [1.75, -1.75, 1.5, -1.5, 2.05, -2.05, 1.3, -1.3]) for (const d of [1.1, 0.95, 1.3]) { const s = Math.sin(a), c = Math.cos(a), x = e.ex + (ox * c + oz * s) * d, z = e.ez + (oz * c - ox * s) * d; if (this.chaoLivre(x, z, y, 0.26) && H.los({ x: e.ex, y, z: e.ez }, { x, y, z }, this.world.isOpen)) return [x, z]; } return null; },
  tocaia(e) { const { cac: C } = this; this.tocou = this.t; C.avulso = C.modo === 'fora'; this.visita('tocaia', C, { e }); },
  async v_tocaia(C, { e }) {
    const { me } = this, ate = this.turno(C), [x, z] = this.cantoDe(e), y = e.l * 3; C.some(); C.p.segura(null); C.vol = 0.02; await ate(() => !me.entra || me.entra.t / (me.entra.dura || 1) > 0.5, 1.5); C.por(x, y, z, Math.atan2(e.ex - x, e.ez - z)).faz('idle', 'sorriso');
    await ate(() => !me.entra || me.entra.solta || me.entra.livre, 1.5); await ate(R(0.05, 0.4)); if (this.escondido || C.dist > 3.2 || !this.livrePara()) { await this.corre(C, null, { vel: 4.8, quieta: 1 }); await ate(0); this.fimVisita(C); return; }
    if (C.dist > 1.3) { C.ir(me.x, me.y, me.z, { vel: 3.7, anim: 'walk' }).catch(() => {}); await ate(() => C.dist < 1.2, 1); } await this.deFrente(C, ate);
  },

  // ela nunca fica plantada ao lado do esconderijo esperando ele sair: se parou ali sem estar procurando, vai embora
  naoPlanta(dt) { const { cac: C } = this; if (!this.escondido || !C.on || C.rota || C.dist > 4 || this.procurandoEle || this.travado || this.morte || C.modo === 'fora' || C.modo === 'sobe' || C.anim === 'conta' || this.falando) { this.plantada = 0; return; } this.plantada = (this.plantada || 0) + dt; if (this.plantada < 3.5) return; this.plantada = 0; if (C.modo === 'cena') { C.vez = (C.vez || 0) + 1; C.encara = false; C.olho = null; C.avulso = false; C.vol = 0.75; } C.modo = 'ronda'; C.foge(1); },

  // ------------------------------------------------------------ o suspense
  // para que lado o esconderijo se abre
  saidaDe(e) { const L = hip(e.ex - e.x, e.ez - e.z) || 1; return [(e.ex - e.x) / L, (e.ez - e.z) / L]; },
  chaoLivre(x, z, y, r = 0.24) { const [a, b] = H.collide(x, z, y, r, this.world.isOpen); return hip(a - x, b - z) < 0.03; },
  reto(a, b, y) { const d = hip(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(d / 0.2)); for (let i = 1; i <= n; i++) if (!this.chaoLivre(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n, y)) return false; return H.los({ x: a[0], y, z: a[1] }, { x: b[0], y, z: b[1] }, this.world.isOpen); },
  // um passo à frente do esconderijo, por onde ela cruza a fresta
  frenteDe(e) { const [ox, oz] = this.saidaDe(e), y = e.l * 3; for (const d of [0.7, 0.5, 0.3, 0.12]) { const p = [e.ex + ox * d, e.ez + oz * d]; if (this.reto([e.ex, e.ez], p, y)) return p; } return [e.ex, e.ez]; },
  // onde ela se ajoelha para olhar embaixo: longe o bastante para o rosto caber no vão
  joelhoDe(e) { const [ox, oz] = this.saidaDe(e), y = e.l * 3, L = hip(e.ex - e.x, e.ez - e.z); for (let d = clamp(1.62 - L, 0, 0.7); d > 0; d -= 0.12) { const p = [e.ex + ox * d, e.ez + oz * d]; if (this.reto([e.ex, e.ez], p, y)) return p; } return [e.ex, e.ez]; },
  // onde ela para depois de passar reto: do outro lado de onde veio e, se der, ainda à vista da fresta
  depoisDe(e, F, de) {
    const [ox, oz] = this.saidaDe(e), y = e.l * 3, L = hip(F[0] - de[0], F[1] - de[1]) || 1, ux = (F[0] - de[0]) / L, uz = (F[1] - de[1]) / L, cx = e.cx ?? e.x, cz = e.cz ?? e.z; let b = null;
    for (let a = 0; a < 2 * PI; a += 0.2) { const sx = Math.sin(a), sz = Math.cos(a); if (sx * ox + sz * oz < -0.45) continue; for (const d of [2.3, 1.9, 1.5, 1.1, 0.8]) { const p = [F[0] + sx * d, F[1] + sz * d]; if (!this.reto(F, p, y)) continue; const vx = p[0] - cx, vz = p[1] - cz, v = (vx * ox + vz * oz) / (hip(vx, vz) || 1), n = (sx * ux + sz * uz) * 0.9 + d * 0.35 + (v > 0.9 ? 2.6 : v > 0.8 ? 1.4 : 0); if (!b || n > b[0]) b = [n, p]; break; } }
    return b?.[1] || null;
  },
  // o.ate: a espera da cena (turno). o.larga: ela percebeu que você saiu. o.achar: vai abrir
  // devolve 'saiu' (você largou o esconderijo), 'pego' ou 'foi'
  async revista(C, e, o) {
    const { me, audio, world, fx } = this, { ate } = o, y = e.l * 3, cx = e.cx ?? e.x, cz = e.cz ?? e.z, rente = RENTE.has(e.n), F = this.frenteDe(e), meu = () => this.escondido && me.hide === e, sai = () => !meu() || o.larga?.(), d = (p) => hip(C.x - p[0], C.z - p[1]) + Math.abs(C.y - y), alvo = { x: cx, y: y + (rente ? 0.3 : e.y), z: cz };
    const passa = async (seg, f) => { const t0 = this.t; return ate(() => { const k = Math.min(1, (this.t - t0) / seg); f(k); return k >= 1 || sai(); }, seg + 0.5); };
    const fim = (r) => { this.revistando = undefined; if (r !== 'pego') o.solta?.(); if (C.toque) Object.assign(C.toque, { solta: 1, vai: 5 }); C.olho = null; C.encara = false; C.giro = 9; C.p.brando = 0; if (r !== 'pego') { C.dy = 0; this.armarioAberto = null; if (rente) C.faz('idle'); } this.ilumina(); audio.dip(1, 0.8); audio.end('peito', 1.5); return r; };
    C.encara = false; C.olho = null; C.pressa = false; C.face = 'sorriso'; C.vol = 0.9; this.revistando = C.vez; this.olhouN = this.cacaN; this.largaBusca = null;
    {
      // entra devagar e cruza a frente dele sem parar
      if (C.furia) this.xinga(XINGA.busca, C);
      if (d(F) > 1.5) { C.ir(F[0], y, F[1], { vel: 1.5, anim: 'andaFaca', fim: 'andaFaca' }).catch(() => {}); if (await ate(() => C.chegou || d(F) < 1.5 || sai(), 18) && sai()) return fim('saiu'); }
      const P = this.depoisDe(e, F, [C.x, C.z]); audio.loop('peito', 'heart', 0.55, { fade: 1 }); if (d(F) > 0.9 && Math.random() < 0.7) this.sfx('riscafaca', C.x, y + 1.1, C.z, 0.7, { rate: 0.9 });
      C.trilha([F, ...(P ? [P] : [])], { vel: 1.1, anim: 'andaFaca', fim: 'idle' }).catch(() => {}); await ate(() => C.chegou || sai(), 7); if (sai()) return fim('saiu');
      // para. A casa se cala e só sobra o coração dele
      C.para(); C.faz('idle', 'neutro'); audio.dip(0.28, 0.5); audio.loop('peito', 'heart', 0.95, { fade: 0.4 }); if (await ate(sai, 1.35)) return fim('saiu');
      // a cabeça vira primeiro, por cima do ombro
      C.encara = true; C.olho = alvo; this.sfx('wood' + (1 + Math.floor(Math.random() * 4)), C.x, y, C.z, 0.5); if (await ate(sai, 1.0)) return fim('saiu'); C.giro = 2.2; C.virar(cx, cz); this.ilumina(C, 0.34, [0.6, 0.76, 1]); if (await ate(sai, 0.85)) return fim('saiu');
    }
    // volta até ele, olhando
    const sussurra = (id, x) => { this.falando = 0; this.fala((C.furia && x && this.ofensa(x)) || id, C, 1); }; /* com raiva do espelho, ela xinga em vez de chamar */
    { C.face = 'sorriso'; C.trilha([...(d(F) > 0.5 && o.achar ? [F] : []), o.achar ? (rente ? this.joelhoDe(e) : [e.ex, e.ez]) : F], { vel: 0.95, anim: 'andaFaca', fim: 'idle' }).catch(() => {}); await ate(() => C.chegou || sai(), 6); if (sai()) return fim('saiu'); C.para(); C.virar(cx, cz); }
    if (!o.achar) {
      // encosta na fresta, escuta, e desiste. Ou finge que desiste
      if (rente) { C.p.brando = 0.3; C.faz('crouch', 'neutro'); } await ate(sai, 0.5); if (sai()) return fim('saiu'); sussurra(Math.random() < 0.5 ? 'k5' : 'k7', XINGA.fareja); if (await ate(sai, Math.max(2.6, this.falando))) return fim('saiu'); C.face = 'riso'; if (await ate(sai, 0.9)) return fim('saiu'); C.encara = false; C.olho = null; if (rente) { C.faz('idle', 'sorriso'); await ate(sai, 0.5); } this.sfx('risobaixo', C.x, y + 1.5, C.z, 0.9, { ref: 2.2 }); return fim('foi');
    }
    if (rente) {
      // ela se abaixa devagar: primeiro os joelhos, depois as mãos, depois o rosto
      const [ox, oz] = this.saidaDe(e), L = this.lampada(cx + ox * 0.55 + oz * 0.2, y + 0.2, cz + oz * 0.55 - ox * 0.2, 1.3, [0.62, 0.78, 1], 0); this.fundo((function* (h) { while (h.extras.includes(L) && !h.morte) { L.cur += ((C.anim === 'rasteja' ? 0.85 : 0) - L.cur) * 0.05; if (C.anim !== 'rasteja' && L.cur < 0.01 && !C.on) break; yield null; } })(this)); this.largaBusca = o.solta = () => { this.extras = this.extras.filter((q) => q !== L); };
      C.p.brando = 0.3; C.faz('crouch', 'neutro'); this.sfx('pano', C.x, y + 0.5, C.z, 0.6); if (await ate(sai, 0.75)) return fim('saiu'); C.faz('rasteja', 'sorriso'); this.sfx('wood3', C.x, y, C.z, 0.8); await passa(0.5, (k) => { C.dy = -0.1 * S(k); }); if (sai()) return fim('saiu'); sussurra('k1'); C.face = 'riso'; await ate(sai, 0.75); if (sai()) return fim('saiu'); return fim('pego');
    }
    if (!SEM_PORTA.has(e.n)) {
      // a mão vai à porta, e a folha range alguns dedos. Dali, ele já vê a cara dela
      const lado = e.n === 'carro' ? -1 : (e.cx !== undefined ? ((cx - e.x) * Math.cos(e.yaw) - (cz - e.z) * Math.sin(e.yaw) < 0 ? -1 : 1) : 1), A = (this.armarioAberto = { id: e.id, lado, a: 0, dentro: true }), v = this.cam.position.clone(); await ate(sai, 0.05); const pega = (q) => { const a = world.alca; if (!a) return q.set(cx, y + 1.1, cz); a.g.updateWorldMatrix(true, false); return q.copy(a.g.localToWorld(v.set(a.p[0], a.p[1], a.p[2] < -0.5 ? a.p[2] : 0.05))); }; C.toque = { [lado > 0 ? 'L' : 'R']: pega, k: 0, vai: 2.2 }; if (await ate(sai, 0.6)) return fim('saiu');
      sussurra('k7', XINGA.abre); this.sfx('creak1', cx, y + 1.3, cz, 1, { rate: 0.75, ref: 3 }); await passa(1.35, (k) => { A.a = (e.n === 'carro' ? 0.25 : 0.3) * S(k); }); if (sai()) return fim('saiu'); C.face = 'riso'; await ate(sai, 0.5); if (sai()) return fim('saiu');
    } else { sussurra('k1'); C.face = 'riso'; if (await ate(sai, 0.9)) return fim('saiu'); }
    fx.hit(0.2); return fim('pego');
  },
  // ela confere o esconderijo em que ele está. o.achar: como em revista
  async v_confere(C, o = {}) {
    const { me } = this, e = me.hide, ate = this.turno(C), s = this.sentidos(C); this.conferido = this.t; if (!e || !this.escondido) { C.modo = 'ronda'; C.t = 20; return; } C.p.segura('faca');
    const r = await this.revista(C, e, { ate, larga: s.larga, achar: o.achar });
    if (r === 'pego') { this.achada = (this.achada || 0) + 1; this.morre(C, 'escondido'); return; }
    if (r === 'saiu') { await ate(s.larga, 0.7); if (!this.escondido && C.dist < 1.3) { C.encara = true; await ate(() => !me.entra, 2.2); if (!this.escondido && !me.entra && C.dist < 1.15) { this.morre(C); return; } } /* saiu bem nos braços dela */ if (s.mudou()) return; if (C.dist < 4.5) { this.fala('k1', C, 1); C.cacar(undefined, 0.45); return; } }
    C.face = 'sorriso'; C.foge(1);
  },
  // ele está escondido num cômodo em que ela acabou de entrar: ela confere
  deveConferir(C) { const e = this.me.hide; if (!this.escondido || this.me.entra || !e || Math.abs(C.y - e.l * 3) > 0.6 || this.t - (this.conferido ?? -99) < 20 || (this.olhouN === this.cacaN && this.cacaN)) return false; /* uma vez por caçada */ const a = H.roomAt(C.x, C.z, C.y)?.id, b = H.roomAt(e.ex, e.ez, e.l * 3)?.id; return (a === b || (b === 'galpao' && a === 'quintal')) && hip(C.x - e.ex, C.z - e.ez) < 7; }, /* do quintal ela desconfia do barracão */
};

// As palmas. É a vez de Ashley se esconder: ela bate duas palmas, longe, e Ethan segue o som pela casa até o porão.
// A porta da caldeira está entreaberta e escura. Só as mãos dela saem, batem duas palmas e puxam a porta com força.
// Quando ele abre, não tem ninguém: ela saiu pelo duto, e a grade ainda balança. O trailer usa a mesma cena.
import * as THREE from 'three';
import * as H from '../shared/house.js';
const PORTA = 'caldeira', D = H.DOOR_BY_ID[PORTA], Y = -3, ABERTA = 0.84, VE = [10.14, 8.84], GRADE = [13.4, -1, 6.6];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), S = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
// a folha num ângulo certo, em radianos, a partir de fechada
const gira = (q, a) => { const f = a / Math.abs(q.a1 - q.a0); q.cur = 0.5 - Math.sin(Math.asin(1 - 2 * f) / 3); if (a <= 0) q.cur = 0; q.o.rotation.y = q.a0 + (q.a1 - q.a0) * f; };
// meio: onde as palmas se encontram, no centro do vão entre o batente e a folha. avanca: quanto o corpo vem para a frente, se inclina e gira o ombro para alcançar a maçaneta
export const MAOS = { meio: [11.285, 1.4, 7.43], corpo: [11.38, 6.84], yaw: -0.1, punho: [-0.45, 0.3, 0], dedos: 0.06, abre: 0.25, fecha: 0.04, avanca: [0.02, 0.16, 1.0], baixa: 0.1 };

// o escuro atrás da porta: fechado no fundo e cada vez mais ralo para fora, para o braço sair dele aos poucos.
// Cada camada vai do batente até a folha, e encolhe com ela quando a porta se fecha
const escuro = () => { const g = new THREE.Group(), p = new THREE.PlaneGeometry(1, 2.12); for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(p, new THREE.MeshBasicMaterial({ color: 0, fog: false, transparent: i > 0, opacity: i ? 0.27 - 0.014 * i : 1, depthWrite: !i })); m.position.z = 0.075 + 0.016 * i; m.renderOrder = 5 + i; g.add(m); } g.ajusta = (a) => { for (const m of g.children) { const w = Math.min(0.9, D.w - m.position.z / Math.tan(Math.max(a, 1e-3)) - 0.012); m.visible = w > 0.01; m.scale.x = Math.max(w, 0.01); m.position.x = (w - D.w) / 2; } }; return g; };

export const PALMAS = {
  // ------------------------------------------------------------ o jogo inteiro, no capítulo da faca
  async palmas() {
    const { me, E, audio, cac: C, cel, world } = this, livre = () => E.cap === 5 && !E.f.palmas && !E.f.saiu && !this.naPorta && !cel.aberto && !this.falando && !C.on && (C.modo === 'fora' || (C.modo === 'dutos' && !C.rasto)), pode = () => livre() && !this.temMenina() && me.y > 2.9 && this.livrePara() && this.calmo(70);
    do { await this.ate(pode); await this.w(2); } while (!pode()); const antes = { t: this.objTxt }, bar = this.barulho, tinha = C.modo === 'dutos', OBJ = 'Siga as palmas.'; this.palmando = true; C.desliga(); this.barulho = false; this.trancas.add(PORTA); this.entreabre();
    const fim = () => { this.palmando = false; this.trancas.delete(PORTA); this.barulho = bar; if (tinha && C.modo === 'fora' && !E.f.saiu) C.comeca(22); }, volta = () => { if (this.objTxt === OBJ || this.objTxt === ABRA) this.obj(antes.t || ''); }, ABRA = 'Abra a porta da sala da caldeira.';
    cel.msg('Minha vez de me esconder. Siga as palmas.'); this.api.warn('Mensagem nova. T abre o celular.', 4); await this.w(2.6); this.obj(OBJ);
    // na escada do porão as palmas param: quem está ali desce no silêncio
    const bate = this.fundo((function* (h) { for (let n = 0; ; n++) { yield () => me.y > -0.25 && !h.S.reading && !cel.aberto && !h.falando; h.palmasAoLonge(); if (!n) { yield 1.9; h.fala('pa1'); } yield Math.min(8.5, 5 + n * 0.25); } })(this)), desceu = () => me.y < Y + 0.05 && me.z > 7.15 && this.livrePara(), pronto = () => this.fora || (E.alicate && E.chaves.includes('frente')) /* ele já tem tudo para ir embora: a brincadeira não segura ninguém */; await this.ate(() => desceu() || pronto() || this.querMenina(), 260); const chegou = desceu(); bate?.();
    if (!chegou && !pronto() && this.querMenina()) { this.escondePorta(); world.setDoor(PORTA, false, 'now'); volta(); fim(); await this.ate(() => E.f.menina && this.calmo(40)); return this.palmas(); } /* a menina vem antes; as palmas recomeçam depois */
    if (!chegou) { E.f.palmas = 1; this.escondePorta(); world.setDoor(PORTA, false, 'now'); cel.msg('Cansei de te esperar. Fica pra próxima.'); this.api.warn('Mensagem nova. T abre o celular.', 4); volta(); fim(); this.salva(); return; }
    this.obj(''); await this.palmasNaPorta({ antes: 1 }); E.f.palmas = 1; await this.w(2.2); this.forca = null; me.preso = false; audio.dip(0.5, 1); this.trancas.delete(PORTA); this.obj(ABRA); const q = world.doors[PORTA];
    // do outro lado não tem ninguém. A grade do duto ainda balança, e alguma coisa se arrasta para longe
    const abriu = await this.ate(() => q.open && q.cur > 0.45, 75); if (abriu) { await this.vazia(); } audio.end('peito', 2); audio.dip(1, 2); volta(); await this.w(3.2); cel.msg('Tava quente... quente... Esfriou.'); this.api.warn('Mensagem nova. T abre o celular.', 4); fim(); this.salva();
  },
  // a porta fica entreaberta para o lado do porão, com o escuro por trás
  entreabre() { const q = this.world.doors[PORTA]; this.world.setDoor(PORTA, true, 'now', { x: D.x, z: D.z - 2 }); q.open = false; q.how = ''; q.espera = 1e9; gira(q, ABERTA); const b = (this.negro ||= escuro()); b.position.set(D.x, Y + 1.06, D.z); b.ajusta(ABERTA); this.scene.add(b); return q; },
  escondePorta() { this.negro?.removeFromParent(); this.world.doors[PORTA].espera = 0; },
  // o som chega pelo caminho que leva até ela: mais alto e mais claro a cada cômodo
  palmasAoLonge() {
    const { me } = this, r = H.findPath({ x: me.x, y: me.y, z: me.z }, { x: D.x - 0.3, y: Y, z: D.z + 0.8 }) || [{ x: D.x, y: Y, z: D.z }]; let L = 0, q = me, p = null;
    for (const w of r) { const d = Math.hypot(w.x - q.x, w.z - q.z); if (!p && L + d > 3.4) { const k = (3.4 - L) / d; p = { x: q.x + (w.x - q.x) * k, z: q.z + (w.z - q.z) * k }; } L += d; q = w; } p ||= q; const k = clamp(1 - L / 32, 0, 1), o = { ref: 4, livre: 1, muf: 1100 + 6500 * k * k, cauda: 0.55 }, v = 0.75 + 1.7 * k, y = me.y + (L > 6 && me.y > -2 ? 0.2 : 1.2);
    this.sfx('palma1', p.x, y, p.z, v, o); this.sfx('palma2', p.x, y, p.z, v * 1.1, { ...o, delay: 0.56 });
  },
  // a parte encenada: as mãos, as duas palmas e a porta
  async palmasNaPorta(o = {}) {
    const { me, audio, fx, world, cac: C } = this, q = world.doors[PORTA], vol0 = C.vol, [mx, my, mz] = MAOS.meio, olho = (this.forca = { x: mx, y: Y + 1.28, z: mz - 0.1, k: 3 }); me.preso = true; me.crouch = false; audio.dip(0.3, 0.5); audio.loop('peito', 'heart', 0.5, { fade: 0.7 });
    const luz = me.light, F = luz ? 0.8 : 1.9, frio = this.lampada(mx - 0.6, Y + 1.9, mz + 0.85, 2.1, [0.66, 0.8, 1], 0); this.aos(0.8, (k) => { frio.cur = F * k; }); C.para(); C.some(); C.livre = false; C.vol = 0; C.p.segura(null); C.por(MAOS.corpo[0], Y, MAOS.corpo[1], MAOS.yaw).faz('posa', 'neutro'); C.dy = -MAOS.baixa; C.alvoYaw = undefined; C.encara = false;
    if (o.antes) await this.levaEu(...VE, 0.95); await this.w(o.antes ? 1.1 : 0.45);
    // as duas mãos saem do escuro, devagar, pelo meio do vão, e param no ar
    let sai = 0, vao = MAOS.abre, some = 0; const [bx, bz] = MAOS.corpo, cx = Math.cos(MAOS.yaw), sx = Math.sin(MAOS.yaw), mao = (l) => (v) => v.set(mx + cx * l * vao * 0.5 + (bx - mx) * (1 - sai), Y + my - 0.1 * (1 - sai) - 0.25 * (l > 0 ? some : 0), mz - 0.6 * (1 - sai) - sx * l * vao * 0.5 - 0.62 * (l > 0 ? some : 0)); C.toque = { L: mao(1), R: mao(-1), k: 1, vai: 9, dedos: MAOS.dedos, punho: MAOS.punho };
    this.sfx('pano', mx, Y + 1.2, mz, 0.5, { livre: 1 }); const fov = this.aos(1.3, (k) => this.api.fov(74 - 30 * S(k))); await this.aos(0.95, (k) => { sai = S(k); }); await this.w(0.4);
    for (const n of [1, 2]) { await this.aos(0.1, (k) => { vao = MAOS.abre + (MAOS.fecha - MAOS.abre) * k * k; }); this.sfx('palma' + n, mx, Y + my, mz, 4.4, { ref: 6, livre: 1, cauda: 0.7 }); fx.shake(0.16); await this.aos(0.2, (k) => { vao = MAOS.fecha + (MAOS.abre * 0.8 - MAOS.fecha) * S(k); }); if (n < 2) await this.w(0.26); } await fov; await this.w(0.36);
    // uma mão volta para o escuro. A outra vai até a maçaneta, fecha os dedos nela e puxa a porta com toda a força
    const pega = C.naMacaneta(PORTA, 'R').R, v0 = new THREE.Vector3(), a = mao(-1), T = C.toque, [p0, p1, p2] = MAOS.punho; let g = 0; T.R = (v) => { a(v0); pega(v); const e = S(g); v.lerpVectors(v0, v.clone(), e); v.y += 0.05 * Math.sin(Math.PI * e); return v; }; T.punho = [p0, p1, p2];
    await this.aos(0.5, (k) => { g = k; some = S(k * 1.1); C.z = bz + MAOS.avanca[0] * S(k); C.dy = -MAOS.baixa - MAOS.avanca[1] * S(k); C.yaw = MAOS.yaw + MAOS.avanca[2] * S(k); T.dedos = k < 0.7 ? MAOS.dedos + 0.2 * S(k / 0.7) : 0.26 + 0.5 * S((k - 0.7) / 0.3); T.punho[0] = p0 * (1 - S(k)); T.punho[1] = p1 * (1 - S(k)); }); await this.w(0.14);
    this.sfx('creak2', D.x, Y + 1.2, D.z, 0.9, { ref: 4, livre: 1, rate: 1.7 }); await this.aos(0.17, (k) => { const r = ABERTA * (1 - 0.13 * S(k)); gira(q, r); this.negro.ajusta(r); }); const z1 = C.z; await this.aos(0.23, (k) => { const e = k ** 1.9; const r = ABERTA * 0.87 * (1 - e); gira(q, r); this.negro.ajusta(r); C.z = z1 - 0.42 * e; if (k > 0.8) { this.escondePorta(); C.some(); } });
    gira(q, 0); q.espera = 0; q.how = ''; this.escondePorta(); C.toque = null; C.dy = 0; C.some(); C.vol = vol0; this.sfx('door_slam', D.x, Y + 1, D.z, 2.4, { ref: 6, livre: 1, cauda: 0.8 }); audio.play('impacto', { vol: 0.8 }); this.sfx('batida1', D.x, Y + 1, D.z, 1.6, { ref: 5, livre: 1 }); world.grade(PORTA, true, 0); fx.shake(1.5); fx.hit(0.3); audio.play('arfada', { vol: 0.8, delay: 0.1 }); if (o.corte) return;
    // silêncio. A luz falha, e ele fica olhando para a porta fechada
    audio.dip(0.16, 0.2); olho.k = 5; olho.x = D.x - 0.1; olho.y = Y + 1.3; this.fundo((function* () { for (const [c, s] of [[0.1, 0.09], [1, 0.05], [0, 0.4], [0.7, 0.06], [0.05, 0.55]]) { frio.cur = F * c; me.light = luz && c > 0.5; yield s; } frio.cur = 0.3 * F; if (luz) { me.light = true; audio.play('click', { vol: 0.5 }); } })()); await this.w(0.7); this.aos(1.8, (k) => this.api.fov(44 + 30 * S(k))); audio.loop('peito', 'heart', 0.85, { fade: 0.4 }); this.aos(5, (k) => { if (k > 0.3) frio.cur = 0.43 * F * (1 - k); }).then(() => { this.extras = this.extras.filter((l) => l !== frio); }, () => {});
  },
  // a sala vazia
  async vazia(cai = 0.9) {
    const { me } = this, [x, y, z] = GRADE; this.sfx('duto1', x, y + 0.3, z + 1, 1.5, { ref: 4, livre: 1, delay: 0.35 }); await this.ate(() => me.z < 6.2, 14); this.sfx('duto2', x + 1.5, y + 2, z + 2, 1.1, { ref: 4, livre: 1, muf: 2400 }); await this.w(cai); this.world.grade(PORTA, false, 1); this.sfx('grade', x, y, z, 1.7, { ref: 4, livre: 1, cauda: 0.6 }); this.fx.shake(0.25); this.sfx('ri2', x + 2, y + 3, z + 2, 0.9, { ref: 4, livre: 1, delay: 1.3, muf: 1500, cauda: 0.8 });
  },
};

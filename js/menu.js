// Tela inicial: a sala vista de trás do sofá, só com a luz da TV. Muda conforme a história anda.
import { creditos } from './creditos.js';
import { CAPITULOS, FINAIS } from './roteiro.js';
import { tr, lingua, IDIOMAS } from './i18n.js';
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)], PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const SOFA = 3.36, TV = { x: 0.4, y: 0.95, z: 8.6 }, ELE = { x: SOFA, y: 1.25, z: 9.02 };
// onde ela aparece: posição, para onde vira o corpo (v) e a luz do rosto (l, k)
const LUGAR = { canto: { x: 0.75, z: 10.05, v: [SOFA, 9.16], l: [1.5, 1.7, 9.6], k: 0.2 }, atras: { x: 4.35, z: 9.35, v: [SOFA, 9.16], l: [4.7, 1.75, 8.6], k: 0.2 }, perto: { x: 4.75, z: 8.75, v: [5.6, 8.0], l: [4.9, 1.7, 8.1], k: 0.16 } };

// por onde ela vem agachada: de fora da imagem até as costas dele
const ENTRA = [[4.5, 6.75], [4.5, 7.9], [4.42, 8.7], [4.35, 9.3]];

export class Menu {
  constructor(api, hist, o) { // o: { jogar(estado) }
    Object.assign(this, { api, hist, o, world: api.world, audio: api.audio, fx: api.fx }); this.t = 0; this.on = false; this.g = 0; this.rosto = { x: 4.35, y: 1.5, z: 8.15, r: 2.1, c: [0.62, 0.78, 1], cur: 0, box: [-99, -99, -99, 99, 99, 99], ops: [] }; const luz = (x, y, z, r, c) => ({ x, y, z, r, c, cur: 0, box: [0, 0, 6, 6.5, 3, 12], ops: [] }); this.abajur = luz(0.55, 1.5, 11.3, 4.2, [1, 0.62, 0.32]); this.noite = luz(5.5, 1.9, 9.7, 4.6, [0.5, 0.64, 0.95]); this.luzes = [this.rosto, this.abajur, this.noite]; this.rato = [0.6, 0.5]; this.titulo(); this.botoes();
    addEventListener('mousemove', (e) => { this.rato = [e.clientX, e.clientY]; });
    addEventListener('pointerdown', () => { if (this.on) this.som(); });
  }
  // ------------------------------------------------------------ telas e botões
  get mal() { const e = this.hist.salvo(); return !!e && e.cap > 2; }
  botoes() {
    const { hist } = this; $('#continuar').onclick = () => { const e = hist.salvo(); if (e) this.o.jogar(e); }; $('#nova').onclick = () => (hist.salvo() ? this.vai('nova') : this.o.jogar(hist.novo())); $('#novasim').onclick = () => this.o.jogar(hist.novo());
    $('#irCred').onclick = () => { if (this.audio.ctx) this.audio.play('click', { vol: 0.35, rate: 0.8 }); creditos().then(() => $('#irCred').focus({ preventScroll: true })); };
    for (const b of $$('#menu [data-vai]')) b.onclick = () => this.vai(b.dataset.vai);
    for (const b of $$('#inicio button')) { b.addEventListener('mousemove', (e) => { if (e.movementX || e.movementY) this.marca(b); }); b.addEventListener('focus', () => this.marca(b)); }
    addEventListener('keydown', (e) => {
      if (!this.on || $('#menu').hidden) return; const t = this.tela; if (e.code === 'Escape' && !['inicio', 'idioma'].includes(t)) { e.preventDefault(); this.vai('inicio'); return; } if (!['ArrowDown', 'ArrowUp'].includes(e.code) || /^(INPUT|SELECT)$/.test(document.activeElement?.tagName)) return;
      const l = $$(`#menu .tela[data-t="${t}"] button`).filter((b) => !b.hidden && !b.disabled), i = l.indexOf(document.activeElement); e.preventDefault(); l[(i + (e.code === 'ArrowDown' ? 1 : -1) + l.length) % l.length]?.focus();
    });
  }
  // destaca um item e mostra o que ele faz
  marca(b) {
    if (!b || this.sel === b) return; this.sel = b; for (const q of $$('#inicio button')) q.classList.toggle('sel', q === b);
    $('#dica').textContent = b.dataset.d || ''; if (document.activeElement !== b) b.focus({ preventScroll: true });
  }
  vai(t) {
    const de = this.tela; this.tela = t; for (const s of $$('#menu .tela')) s.hidden = s.dataset.t !== t; $('#menu').dataset.t = t; if (t === 'opcoes') $('#menuopcoes').prepend($('#opcoes')); if (t === 'capitulos') this.capitulos(); if (this.audio.ctx && de && de !== t) this.audio.play('click', { vol: 0.35, rate: 0.8 });
    if (t === 'inicio') { this.atualiza(); this.sel = null; this.marca((de && $(`#inicio [data-vai="${de}"]`)) || $$('#inicio button').find((b) => !b.hidden)); } else if (t === 'multi') $(!$('#nome').value ? '#nome' : $('#codigo').value.length === 4 ? '#irsala' : '#criar').focus(); else { const l = $$(`#menu .tela[data-t="${t}"] button`).filter((b) => !b.disabled && (t !== 'capitulos' || b.closest('li'))); l[l.length - 1]?.focus(); }
  }
  atualiza() {
    const { hist } = this, e = hist.salvo(), c = $('#continuar'); c.hidden = !e; if (e) c.dataset.d = tr('Capítulo {n}: {t}.', { n: e.cap, t: tr(CAPITULOS[e.cap - 1].n) }); $('#nova').dataset.d = tr(e ? 'Recomeça do prólogo e apaga o jogo salvo.' : 'Como tudo começou. Para uma pessoa.'); $('#irCap').hidden = hist.liberado < 2;
    let f = []; try { f = JSON.parse(localStorage.getItem('towa.finais') || '[]'); } catch { /* sem armazenamento */ } $('#finais').textContent = f.length ? tr('Finais vistos, {n} de {t}: {l}.', { n: f.length, t: Object.keys(FINAIS).length, l: f.map((k) => tr(FINAIS[k]?.n)).filter(Boolean).join(', ') }) : '';
  }
  capitulos() {
    const o = $('#capitulos'), max = Math.max(1, this.hist.liberado); o.replaceChildren(...CAPITULOS.map((c) => { const li = document.createElement('li'), b = document.createElement('button'), n = document.createElement('b'), d = document.createElement('span'), ok = c.id <= max; b.type = 'button'; b.disabled = !ok; n.textContent = ok ? `${c.id}. ${tr(c.n)}` : `${c.id}.`; d.textContent = tr(ok ? c.d : 'Ainda não.'); b.append(n, d); b.onclick = () => this.o.jogar(this.hist.noCapitulo(c.id)); li.append(b); return li; }));
  }
  traduz() { this.atualiza(); if (this.tela === 'capitulos') this.capitulos(); if (this.sel) $('#dica').textContent = this.sel.dataset.d || ''; }
  // na primeira vez o jogo pergunta o idioma; o do navegador já vem marcado
  idioma() { const bs = Object.entries(IDIOMAS).map(([k, n]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.lang = k; b.onclick = () => { this.o.idioma(k); this.abre(); }; return [k, b]; }); $('#idiomas').replaceChildren(...bs.map((q) => q[1])); this.vai('idioma'); bs.find((q) => q[0] === lingua.id)[1].focus(); }
  abre() { if (lingua.novo) { this.idioma(); return; } this.vai(new URLSearchParams(location.search).get('sala') && !this.visto || $('#erro').textContent ? 'multi' : 'inicio'); this.visto = true; }

  // ------------------------------------------------------------ o título, com um olho no lugar do O
  titulo() {
    const c = (this.c = $('#titulo')), H = (c.height = 560); let W = (c.width = 1240); this.g2 = c.getContext('2d'); const a = (this.letras = document.createElement('canvas')); a.width = W; a.height = H; const g = a.getContext('2d'), desenha = () => {
      g.letterSpacing = '-6px'; g.font = '262px Fell, Georgia, serif'; W = c.width = a.width = Math.ceil(g.measureText('Who Watches').width) + 34; // a tela tem a largura da linha de baixo
      g.clearRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#ded4bd'; g.textBaseline = 'alphabetic'; g.letterSpacing = '-6px'; g.font = '262px Fell, Georgia, serif'; g.fillText('The', 14, 236); const x = 14 + g.measureText('The ').width - 10; g.fillText('ne', x + 214, 236); g.fillText('Who Watches', 10, 486); this.olhoX = x + 108; this.olhoY = 146;
      // gasto: lascas e riscos, como tinta velha
      g.globalCompositeOperation = 'destination-out'; let s = 7; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 1500; i++) { const X = R() * W, Y = R() * H, r = R() ** 3 * 7 + 0.7; g.globalAlpha = 0.35 + R() * 0.65; g.beginPath(); g.ellipse(X, Y, r, r * (0.4 + R()), R() * 3, 0, 7); g.fill(); } for (let i = 0; i < 46; i++) { g.globalAlpha = 0.5 + R() * 0.5; g.lineWidth = 0.6 + R() * 2.2; g.beginPath(); let X = R() * W, Y = R() * H * 0.7; g.moveTo(X, Y); for (let k = 0; k < 7; k++) { X += (R() - 0.5) * 9; Y += 12 + R() * 34; g.lineTo(X, Y); } g.stroke(); } g.globalAlpha = 1;
    }; desenha(); document.fonts?.load('40px Fell').then(desenha); this.piscar = 3; this.ix = this.iy = 0;
  }
  pinta(dt) {
    const g = this.g2, { width: W, height: H } = this.c, t = this.t, gl = this.falha || 0; g.clearRect(0, 0, W, H); g.globalAlpha = 0.9 + Math.sin(t * 37) * 0.03 + Math.sin(t * 11.3) * 0.05 - gl * 0.2;
    if (gl > 0.02) { for (let y = 0; y < H; y += 14) { const d = Math.random() < gl ? (Math.random() - 0.5) * 90 * gl : 0; g.drawImage(this.letras, 0, y, W, 14, d, y, W, 14); } } else g.drawImage(this.letras, 0, 0);
    // o olho segue o ponteiro e pisca
    const b = (this.box = !this.box || (this.bt = (this.bt || 0) - dt) < 0 ? ((this.bt = 0.5), this.c.getBoundingClientRect()) : this.box), k = W / Math.max(1, b.width), px = (this.rato[0] - b.left) * k - this.olhoX, py = (this.rato[1] - b.top) * k - this.olhoY, d = Math.hypot(px, py) || 1, m = Math.min(1, d / 260), viu = this.g > 0.7; this.ix += ((px / d) * 27 * m - this.ix) * Math.min(1, dt * 9); this.iy += ((py / d) * 15 * m - this.iy) * Math.min(1, dt * 9); this.piscar -= dt; if (this.piscar < -0.16) this.piscar = 2 + Math.random() * 6; const ab = this.piscar < 0 ? Math.abs(this.piscar + 0.08) / 0.08 : 1, X = this.olhoX, Y = this.olhoY, w = 98, h = 86;
    g.save(); g.lineWidth = 1; g.fillStyle = '#ded4bd'; g.beginPath(); g.ellipse(X, Y, w, h + 6, -0.12, 0, 7); g.ellipse(X, Y, w - 25, h - 8, -0.12, 0, 7, true); g.fill('evenodd');
    const A = 50 * ab + 1; g.beginPath(); g.moveTo(X - 74, Y + 3); g.quadraticCurveTo(X, Y - A * 1.15, X + 74, Y - 3); g.quadraticCurveTo(X, Y + A, X - 74, Y + 3); g.closePath(); g.fillStyle = '#cfc5b0'; g.fill(); g.clip(); const ex = X + this.ix, ey = Y + this.iy; let q = g.createRadialGradient(ex, ey, 2, ex, ey, 29); q.addColorStop(0, '#050303'); q.addColorStop(viu ? 0.18 : 0.42, '#050303'); q.addColorStop(viu ? 0.26 : 0.5, viu ? '#8f2a1e' : '#5d6a63'); q.addColorStop(0.9, viu ? '#3d0f0a' : '#28302e'); q.addColorStop(1, '#0c0a08'); g.fillStyle = q; g.beginPath(); g.arc(ex, ey, 29, 0, 7); g.fill(); q = g.createLinearGradient(0, Y - 44, 0, Y + 10); q.addColorStop(0, 'rgba(8,5,4,.9)'); q.addColorStop(1, 'rgba(8,5,4,0)'); g.fillStyle = q; g.fillRect(X - 80, Y - 60, 160, 90); g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(ex - 9, ey - 10, 4.2, 0, 7); g.fill(); g.restore(); g.globalAlpha = 1;
  }

  // ------------------------------------------------------------ a sala
  entra() {
    const { hist, world } = this; this.on = true; this.t = 0; this.g = this.gg = 0; this.falha = 0; this.eraMal = this.mal; const A = (this.A = this.eraMal ? hist.cac : hist.nor); world.setMood(this.eraMal ? 1 : 0); world.setMorning(false); for (const l of world.lamps) { l.apagada = l.id !== 'tv'; l.acesa = 0; } for (const d of Object.keys(world.doors)) world.setDoor(d, false, 'now');
    hist.nor.some(); hist.cac.some(); hist.nor.vol = hist.cac.vol = 0; const E = (this.E = hist.hom ||= hist.homem()); hist.veste('dia'); E.p.assento = 0.53; E.p.curva = -0.2; E.por(SOFA, 0, 9.02, -PI / 2).faz('sit', 'neutro'); E.encara = true; E.olho = TV; this.senta(); this.abre(); if (this.audio.ctx) this.som();
  }
  senta() { const { A } = this; A.livre = false; A.p.assento = 0.53; A.p.curva = -0.12; A.por(SOFA, 0, this.eraMal ? 8.44 : 8.36, -PI / 2).faz('sit', this.eraMal ? 'sorriso' : 'neutro'); A.p.segura(null); A.encara = true; A.olho = TV; this.onde = 'sofa'; }
  // de pé num canto da sala: k = quem ela olha
  fica(onde, face, faca) { const { A } = this, q = LUGAR[onde]; A.livre = false; A.por(q.x, 0, q.z, Math.atan2(q.v[0] - q.x, q.v[1] - q.z)).faz('idle', face); A.p.segura(faca ? 'faca' : null); A.encara = true; A.olho = ELE; this.onde = onde; }
  sai() { const { hist, world, audio } = this; this.on = false; if (this.apaga > 0) { this.apaga = 0; this.fx.unfade(0.3); } for (const a of [hist.nor, hist.cac, hist.hom]) if (a) { a.some(); a.encara = false; a.olho = null; } hist.nor.vol = 0.5; hist.cac.vol = 0.75; for (const l of world.lamps) { l.apagada = false; l.acesa = 0; } world.tvMat.uniforms.k.value = 1; audio.end('menu', 0.6); audio.end('menutv', 0.4); if (!hist.on) world.setMood(0); this.tocando = false; }
  som() { if (this.tocando) return; this.tocando = true; const { audio } = this; audio.start(); audio.ready.then(() => { if (!this.on) return; audio.lugar('quarto'); audio.loop('menu', this.eraMal ? 'amb_dark' : 'amb_house', 0.5, { fade: 2 }); audio.loop('menutv', 'static', 0.3, { fade: 1, pos: { x: 0.6, y: 1, z: 8.6 }, ref: 2 }); }); }
  // ela entra agachada pelo lado do sofá, sem corte de luz, e para nas costas dele
  rasteira(faca) { const { A } = this, [x, z] = ENTRA[0]; A.livre = false; A.por(x, 0, z, 0).faz('crouch', 'sorriso'); A.p.segura(faca ? 'faca' : null); A.encara = true; A.olho = ELE; A.giro = 2.4; Object.assign(A, { vel: 0.62, anda: 'crouch', fim: 'crouch', anim: 'crouch', rota: ENTRA.map(([a, b]) => ({ x: a, z: b })), ri: 1, chegou: false }); this.onde = 'atras'; }
  corte(s = 0.45) { this.apaga = s; this.falha = 1; this.fx.fadeTo(0.86, 0.05); if (this.tocando) this.audio.play('power', { vol: 0.35 }); }
  cena(dt, cam) {
    if (!this.on) this.entra(); this.t += dt; const { world, A, hist } = this, t = this.t, mal = this.eraMal, T = mal ? 56 : 53, u = t % T; if (this.apaga > 0 && (this.apaga -= dt) <= 0) this.fx.unfade(0.3); /* sem a TV, a tela quase some */ const k = this.apaga > 0 ? 0 : 1; world.tvMat.uniforms.k.value = k; world.lamps.find((l) => l.id === 'tv').apagada = !k; this.falha = Math.max(0, (this.falha || 0) - dt * 1.6); if (Math.random() < dt * 0.12) this.falha = 0.35;
    const s = Math.sin(t * 0.21); cam.position.set(5.62 + s * 0.1, 1.42 + Math.sin(t * 0.34) * 0.015, 8.02 + s * 0.06); cam.lookAt(0.4, 1.12 + Math.sin(t * 0.27) * 0.01, 10.35);
    // Ethan não sai do sofá. É ela que troca de lugar: no escuro de quando a TV falha, ou agachada por trás dele
    const { E } = this, fase = (n, f) => { if (u >= n && u - dt < n) f(); }, troca = (n, f) => { fase(n, () => this.corte(0.75)); fase(n + 0.35, f); };
    troca(9, () => { A.some(); this.onde = ''; }); fase(12.6, () => { E.olho = { x: SOFA - 0.2, y: 1.1, z: 8.3 }; }); fase(16.2, () => { E.olho = TV; });
    troca(18.5, () => this.fica('canto', mal ? 'sorriso' : 'neutro')); fase(22.5, () => { A.olho = null; }); troca(26, () => { A.some(); this.onde = ''; });
    fase(28.4, () => this.rasteira(mal)); fase(33.9, () => { A.alvoYaw = Math.atan2(ELE.x - A.x, ELE.z - A.z); A.giro = 1.6; }); fase(34.6, () => { A.p.calma = 0.72; A.faz('levanta'); if (this.tocando) this.audio.play('creak1', { vol: 0.16, rate: 0.8 }); }); fase(38.1, () => A.faz('idle')); fase(40, () => { A.olho = null; A.alvoYaw = Math.atan2(cam.position.x - A.x, cam.position.z - A.z) + 0.5; A.giro = 1.3; }); if (mal) fase(42.6, () => { A.face = 'riso'; this.falha = 0.6; if (this.tocando) this.audio.play('risobaixo', { vol: 0.35 }); });
    if (mal) { troca(44.4, () => this.fica('perto', 'sorriso')); fase(44.8, () => { A.olho = null; }); } troca(mal ? 47.6 : 45, () => { A.giro = 7; this.senta(); });
    const te = A.on && !A.olho, q = LUGAR[this.onde], L = this.rosto; this.g += ((te ? 1 : 0) - this.g) * Math.min(1, dt * 1.6); if (q) { L.x = q.l[0]; L.y = q.l[1]; L.z = q.l[2]; } const sombra = /^(crouch|levanta)$/.test(A.anim) ? 0.3 : 1; this.lk = k ? (this.lk ?? 1) + (sombra - (this.lk ?? 1)) * Math.min(1, dt * 1.1) : sombra; if (!A.on) this.lk = 0.3; L.cur = k && q && A.on ? q.k * 2.4 * this.lk : 0; this.abajur.cur = k * (mal ? 0.22 : 0.75) * (0.94 + 0.06 * Math.sin(t * 7.3)) * (1 - this.falha * 0.5); this.noite.cur = k * (mal ? 0.6 : 0.55); A.update(dt); E.update(dt); if (te) { A.p.root.updateMatrixWorld(true); A.p.look(cam.position); } this.pinta(dt);
  }
}

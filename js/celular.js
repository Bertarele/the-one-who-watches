// O celular de Ethan: um aparelho na mão, com tela que acende, ligações e mensagens.
import * as THREE from 'three';
import { Builder } from './builder.js';
import { maoParada } from './characters.js';
import { tr } from './i18n.js';

const ELA = 'Ash', PARENTE = { Ryan: 'Irmão' }; // o que está anotado no contato
const ORELHA = [0.3, -1.8, -0.3, 0.99, -0.03, -0.155]; // o aparelho na orelha: giros, quanto da meia largura da tela ele fica para o lado, altura e distância
const TOPO = 124, BASE = 24; // onde a lista de mensagens começa e quanto sobra embaixo
// o teclado: centro de cada tecla na tela, e o botão verde
const TECLAS = Object.fromEntries('123456789*0#'.split('').map((t, i) => [t, [96 + (i % 3) * 84, 384 + Math.floor(i / 3) * 72]])), VERDE = [180, 672], LETRAS = { 2: 'ABC', 3: 'DEF', 4: 'GHI', 5: 'JKL', 6: 'MNO', 7: 'PQRS', 8: 'TUV', 9: 'WXYZ', 0: '+' };
const W = 360, A = 720, NIT = 2; // NIT: nitidez da tela
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const EM = 0.0168, PXE = 88, LARG = 0.19, luzB = new THREE.Vector3(-0.45, 0.75, 0.5).normalize(); // balões: tamanho da letra em metros, pontos por letra, largura do texto

// a mão direita de Ethan em volta do aparelho: palma por trás, dedos numa borda, polegar na outra (toque: polegar no botão)
const PEGA_TELA = { d: [0.12, 0.47, 0.3, 0, 0.17, 0.51, 0.29, -0.02, 0.12, 0.41, 0.25, 0, 0, 0.34, 0.22, 0], po: [0.04, -0.23, 0.14, 0.19, 0.25], p: [0.0393, -0.0794, 0.0106], q: [0.6568, 0.3668, 0.6007, 0.2707], toque: [0.18, 1.2, 0.56, -0.09, -0.3] };
// os dedos aliviam o aperto em pares: indicador e médio, depois anelar e mínimo. Só abrem, então nunca entram no aparelho
const alivia = (q) => PEGA_TELA.d.map((v, i) => ((i >> 3) === q ? v - [0.15, 0.13, 0.08, 0][i % 4] : v)), SOLTOS = [{ d: alivia(0) }, { d: alivia(1), po: [0.04, -0.17, 0.11, 0.13, 0.17] }];
// o polegar em cima do teclado e encostado em cada tecla que ele disca; anda: quanto a mão escorrega no aparelho para alcançar, em metros
const DISCA = [[0, { po: [0.168, 1.072, 0.274, 0.098, 0.393] }], ['1', { po: [0.041, 1.203, -0.06, 0.095, 0.582], anda: [-0.01, 0.005] }], ['9', { po: [0.196, 1.339, 0.736, -0.35, -0.401], anda: [0.003, 0.004] }], ['0', { po: [0.031, 1.365, 0.435, 0.06, -0.043], anda: [-0.003, -0.004] }], ['liga', { po: [0.147, 1.393, 0.423, 0.079, 0.003], anda: [-0.006, -0.01] }]];

// Balão de mensagem em 3D. A origem é a ponta que encosta no celular; o corpo fica à esquerda dela.
function balao(m, quebra) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), F = (p, t) => { g.font = `${t} ${p}px Barlow, sans-serif`; }, K = PXE / EM; F(PXE, 600); const ls = quebra(g, tr(m.t), LARG * K), tw = Math.max(...ls.map((l) => g.measureText(l).width), PXE * 2.6);
  const px = 0.0125, w = tw / K + px * 2, h = ls.length * EM * 1.2 + EM * 0.8 + 0.017, r = 0.0125, x0 = -0.021 - w, x1 = -0.021, y0 = -h * 0.42, y1 = y0 + h, s = new THREE.Shape();
  s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.quadraticCurveTo(x1, y0, x1, y0 + r); s.lineTo(x1, -0.007); s.quadraticCurveTo(x1 + 0.009, -0.006, 0, 0); s.quadraticCurveTo(x1 + 0.008, 0.004, x1, 0.0065); s.lineTo(x1, y1 - r); s.quadraticCurveTo(x1, y1, x1 - r, y1); s.lineTo(x0 + r, y1); s.quadraticCurveTo(x0, y1, x0, y1 - r); s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.0022, bevelSize: 0.0022, bevelSegments: 4, curveSegments: 10 }), n = geo.attributes.normal, p = geo.attributes.position, cor = new Float32Array(n.count * 3), base = new THREE.Color(m.meu ? '#2c6b57' : '#34506b'), v = new THREE.Vector3();
  for (let i = 0; i < n.count; i++) { v.fromBufferAttribute(n, i); const frente = v.z > 0.95, k = frente ? 0.5 + 0.14 * (p.getY(i) - y0) / h : 0.3 + 1.5 * Math.max(0, v.dot(luzB)) ** 1.5; cor.set([base.r * k, base.g * k, base.b * k], i * 3); } geo.setAttribute('color', new THREE.BufferAttribute(cor, 3));
  const corpo = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true })); c.width = Math.ceil(w * K); c.height = Math.ceil(h * K); g.textBaseline = 'alphabetic'; F(PXE * 0.6, 600); g.fillStyle = '#8fb6d6'; g.fillText(m.de || ELA, px * K, PXE * 0.98); const wa = g.measureText(m.de || ELA).width; F(PXE * 0.56, 400); g.fillStyle = '#9fb0bf'; g.fillText(m.h || '', px * K + wa + PXE * 0.35, PXE * 0.98); F(PXE, 600); g.fillStyle = '#f2f5f7'; ls.forEach((l, i) => g.fillText(l, px * K, PXE * (2.12 + i * 1.2)));
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; const txt = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })); txt.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0.0106); txt.renderOrder = 9;
  const o = new THREE.Group(); o.add(corpo, txt); return { o, m, w, h, y0, k: 0, y: 0, s: 1, fim() { o.removeFromParent(); geo.dispose(); corpo.material.dispose(); txt.geometry.dispose(); txt.material.dispose(); tex.dispose(); } };
}

export class Celular {
  constructor(cam, audio) {
    this.audio = audio; this.g = new THREE.Group(); cam.add(this.g); this.g.visible = false; this.k = 0; this.alvo = 0; this.t = 0; this.msgs = []; this.estado = 'inicio'; this.hora = '22:05'; this.novas = 0; this.baloes = []; this.aba = null; this.desl = 0; this.naoLidas = new Set();
    const c = document.createElement('canvas'); c.width = W * NIT; c.height = A * NIT; this.x = c.getContext('2d'); this.x.scale(NIT, NIT); this.tex = new THREE.CanvasTexture(c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    const B = new Builder(); B.box('liso', 0.076, 0.156, 0.0088, 0, 0, 0, '#0e0f12'); for (const [y, h] of [[0.032, 0.012], [0.012, 0.012]]) B.box('metal', 0.0016, h, 0.003, -0.0386, y, 0, '#3a3c40'); const corpo = B.build(false); this.g.add(corpo);
    const m = new THREE.MeshBasicMaterial({ map: this.tex }); m.toneMapped = false; this.tela = new THREE.Mesh(new THREE.PlaneGeometry(0.0705, 0.146), m); this.tela.position.z = 0.0047; this.g.add(this.tela);
    // mão que segura o aparelho
    this.maos = ['dia', 'pijama'].map((r) => maoParada('ethan', 'ethan', PEGA_TELA, [0.6, 0, 0.2], PEGA_TELA.toque, r, [...SOLTOS, ...DISCA.map((q) => q[1])])); this.mao = this.maos[0]; this.maos[1].visible = false; this.claros = this.maos.map((m) => { this.g.add(m); m.material.color.setScalar(0.84); return [m.material, m.material.color.clone()]; }); this.dedo = 0; this.toca = 0;
    this.foto = new Image(); this.foto.onload = () => this.pinta(); this.foto.src = 'fotos/ash.webp';
    this.lamp = { x: 0, y: 0, z: 0, r: 2.4, c: [0.5, 0.68, 1], cur: 0, box: [-99, -99, -99, 99, 99, 99], ops: [] }; this.pinta();
  }
  veste(r) { const i = r === 'pijama' ? 1 : 0; this.maos.forEach((m, k) => { m.visible = k === i; }); this.mao = this.maos[i]; }
  // bolso: em vez de só baixar o braço, ele leva o aparelho até o bolso da calça
  mostra(on, bolso) { this.alvo = on ? 1 : 0; this.noBolso = on ? 0 : bolso || 0; if (!on) { this.viva = this.ouve = this.perto2 = 0; this.dedoEm = null; } if (on) { if (this.k < 0.1) { this.aba = this.de; this.desl = 0; } this.naoLidas.delete(this.atual); /* abre na conversa de quem escreveu por último */ if (!this.vendo) this.solta(); this.novas = 0; this.pinta(); this.enche(); } }
  // viva-voz: o aparelho continua na mão, mais baixo e de lado, para ele andar e ver o caminho. Sobe um pouco quando ela fala
  vivaVoz(on) { this.viva = on ? 1 : 0; if (on) this.mostra(true); }
  // na orelha direita: ele leva o aparelho até o lado do rosto. Sobram na beirada da vista a mão, as costas do aparelho e um resto da luz da tela
  orelha(on) { this.ouve = on ? 1 : 0; }
  get naOrelha() { return !!this.ouve; }
  get aberto() { return this.alvo > 0; }
  // de: quem mandou, quando não foi ela
  msg(t, meu = 0, de = ELA) { this.msgs.push({ t, meu, h: this.hora, de }); if (this.msgs.length > 40) this.msgs.shift(); if (!meu) { if (!this.aberto) this.novas++; this.naoLidas.add(de); this.audio.play('mensagem', { vol: 0.6 }); this.audio.play('vibra', { vol: 0.35 }); } if (this.aberto) this.vaiPara(de); else this.pinta(); }
  poe(estado, d = {}) { if (estado === 'discando' || (estado === 'ligacao' && this.estado === 'recebendo')) this.toca = 0.3; this.estado = estado; this.d = d; this.dur = 0; this.pinta(); this.enche(); }
  // quem escreveu por último, e as mensagens da conversa que está na tela
  get de() { return this.msgs.at(-1)?.de || ELA; }
  get conversa() { const q = this.atual; return this.msgs.filter((m) => (m.de || ELA) === q); }
  get atual() { return this.contatos.includes(this.aba) ? this.aba : this.de; }
  // quem já escreveu para ele, na ordem em que as abas ficam
  get contatos() { return [...new Set(this.msgs.map((m) => m.de || ELA))]; }
  // passa para a conversa de alguém: a outra sai por um lado e esta entra pelo outro
  vaiPara(de, seco) { const l = this.contatos, a = this.aba; this.aba = de; this.naoLidas.delete(de); if (!seco && a && a !== de) { this.sai = a; this.desl = l.indexOf(de) > l.indexOf(a) ? 1 : -1; } this.solta(); this.pinta(); this.enche(); }
  // a roda do mouse troca de aba. Um empurrão da roda, ou do touchpad, troca uma vez só. Devolve se havia outra conversa
  roda(dy) {
    if (!this.aberto || this.estado !== 'inicio') return false; const l = this.contatos; if (l.length < 2) return false; const t = performance.now(); if (t - (this.rodou || 0) > 260) this.giro = 0; this.rodou = t; if (t < (this.espera || 0)) return true;
    this.giro += dy; if (Math.abs(this.giro) < 30) return true; const i = l.indexOf(this.atual) + Math.sign(this.giro); this.giro = 0; this.espera = t + 320; this.vaiPara(l[(i + l.length) % l.length]); this.audio.play('click', { vol: 0.14, rate: 2 }); return true;
  }
  // as mensagens de uma conversa, com a mais nova embaixo
  lista(de) { const g = this.x, o = []; g.font = '400 26px Barlow, sans-serif'; let y = 0; for (const m of this.msgs) { if ((m.de || ELA) !== de) continue; const ls = this.quebra(tr(m.t), 250), h = ls.length * 32 + 22; o.push({ y, h, ls, w: Math.max(...ls.map((t) => g.measureText(t).width)) + 28, meu: m.meu }); y += h + 9; } return { o, h: y }; }
  // disca com o polegar: o dedo vai até a tecla, encosta, ela acende e apita, e ele solta
  async digita(num, w) {
    this.poe('teclado', { num: '' }); this.perto2 = 1; this.dedoEm = 0; for (const t of [...num, 'liga']) { this.dedoEm = t; await w(t === 'liga' ? 0.42 : 0.3); this.tecla = t; if (t === 'liga') this.audio.play('click', { vol: 0.5, rate: 1.5 }); else { this.d.num += t; this.audio.play('tom' + t, { vol: 0.5 }); } this.audio.play('click', { vol: 0.12, rate: 2.2 }); this.pinta(); await w(0.14); this.tecla = null; this.pinta(); this.dedoEm = 0; await w(t === 'liga' ? 0.05 : 0.16); }
    this.dedoEm = null; this.perto2 = 0;
  }
  // os balões que saem do aparelho: a última mensagem e a anterior a ela
  solta() { for (const b of this.baloes) b.fim(); this.baloes = []; }
  get vendo() { return this.baloes.length > 0 && this.k > 0.02; }
  enche() {
    const l = this.aberto && this.estado === 'inicio' ? this.conversa.slice(-2) : []; for (const b of this.baloes) b.sai = !l.includes(b.m);
    l.forEach((m, i) => { if (this.baloes.some((b) => b.m === m && !b.sai)) return; const b = balao(m, (g, t, w) => this.quebra(t, w, g)); b.k = -(0.25 + i * 0.22); b.o.scale.setScalar(0.001); this.g.add(b.o); this.baloes.push(b); });
  }
  traduz() { this.pinta(); this.solta(); this.enche(); }
  move(dt, cam) {
    const vivos = this.baloes.filter((b) => !b.sai), a = cam.aspect < 1.2 ? 0.72 : 1; let y = 0;
    for (const b of [...this.baloes]) {
      const i = vivos.length - 1 - vivos.indexOf(b); if (b.sai || !this.aberto) { b.k = Math.min(b.k, 1) - dt * 5; if (b.k <= 0) { b.fim(); this.baloes.splice(this.baloes.indexOf(b), 1); continue; } } else b.k = Math.min(1, b.k + dt * 2.6);
      const nova = vivos[vivos.length - 1], alvo = b.sai ? b.y : i > 0 && nova.k > 0 ? nova.h + nova.y0 - b.y0 * 0.8 + 0.009 : 0; b.y += (alvo - b.y) * Math.min(1, dt * 9); b.s += ((i > 0 && nova.k > 0 ? 0.8 : 1) - b.s) * Math.min(1, dt * 9); y = b.y;
      const t = Math.max(0, b.k), e = b.sai || !this.aberto ? t : 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2; b.o.scale.setScalar(Math.max(0.001, e * b.s * a)); b.o.position.set(-0.034, 0.034 + y + Math.sin(this.t * 1.7 + i) * 0.0012, 0.012 + 0.012 * t); b.o.rotation.set(0.33, 0.3 + Math.sin(this.t * 1.1) * 0.012, -0.05);
    }
  }
  // ------------------------------------------------------------ tela
  // a foto dela, redonda
  retrato(g, x, y, r) { g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = '#3a4650'; g.fill(); g.clip(); if (this.foto.naturalWidth) g.drawImage(this.foto, x - r, y - r, r * 2, r * 2); g.restore(); }
  // contato sem foto: a inicial
  inicial(g, n, x, y, r) { g.save(); g.fillStyle = '#4a6a5a'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#e6efe9'; g.textAlign = 'center'; g.font = `600 ${r * 1.04}px Barlow, sans-serif`; g.fillText(n[0], x, y + r * 0.37); g.restore(); }
  quebra(t, w, g = this.x) { const o = []; for (const l of t.split('\n')) { let a = ''; for (const p of l.split(' ')) { const b = a ? a + ' ' + p : p; if (g.measureText(b).width > w && a) { o.push(a); a = p; } else a = b; } o.push(a); } return o; }
  pinta() {
    const g = this.x, F = (px, p = 400) => { g.font = `${p} ${px}px Barlow, sans-serif`; }, d = this.d || {}; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    const fundo = g.createLinearGradient(0, 0, 0, A); if (['inicio', 'discando', 'teclado'].includes(this.estado)) { fundo.addColorStop(0, '#0d1218'); fundo.addColorStop(1, '#141c24'); } else { fundo.addColorStop(0, d.mal ? '#3a0f0d' : '#1b2a38'); fundo.addColorStop(1, '#0a0e13'); } g.fillStyle = fundo; g.fillRect(0, 0, W, A);
    g.fillStyle = '#dfe6ec'; F(19, 600); g.fillText(this.hora, 20, 32); for (let i = 0; i < 4; i++) { g.globalAlpha = i < (d.sinal ?? 2) ? 1 : 0.25; g.fillRect(W - 92 + i * 7, 32 - 5 - i * 4, 5, 5 + i * 4); } g.globalAlpha = 1; g.strokeStyle = '#dfe6ec'; g.lineWidth = 2; g.strokeRect(W - 52, 17, 28, 14); g.fillRect(W - 49, 20, 9, 8);
    if (this.estado === 'inicio') {
      const aba = this.atual, l = this.contatos.length ? this.contatos : [ELA], u = this.desl || 0; g.save(); g.beginPath(); g.rect(0, TOPO - 8, W, A - TOPO + 8); g.clip();
      for (const [de, dx] of u ? [[aba, u * W], [this.sai, (u - Math.sign(u)) * W]] : [[aba, 0]]) { const { o, h } = this.lista(de), cima = A - BASE - h; for (const m of o) { const y = cima + m.y; if (y + m.h < TOPO - 12) continue; F(26); const x = dx + (m.meu ? W - 16 - m.w : 16); g.fillStyle = m.meu ? '#255a4a' : '#26313c'; g.beginPath(); g.roundRect(x, y, m.w, m.h, 14); g.fill(); g.fillStyle = '#e8edf1'; m.ls.forEach((t, i) => g.fillText(t, x + 14, y + 35 + i * 32)); } }
      g.restore(); g.fillStyle = '#18222c'; g.fillRect(0, 50, W, TOPO - 58); const sub = (de) => (de === ELA ? tr(d.status || 'online') : tr(PARENTE[de] || '')), cara = (de, x, r) => { if (de === ELA) this.retrato(g, x, 83, r); else this.inicial(g, de, x, 83, r); };
      if (l.length < 2) { F(26, 600); g.fillStyle = '#dfe6ec'; g.fillText(aba, 76, 84); F(15); g.fillStyle = '#8b98a5'; g.fillText(sub(aba), 76, 104); cara(aba, 44, 23); } else { const w = W / l.length; l.forEach((de, i) => { const on = de === aba, x = i * w; g.globalAlpha = on ? 1 : 0.5; if (on) { g.fillStyle = '#243240'; g.fillRect(x, 50, w, TOPO - 58); g.fillStyle = '#7fb2dc'; g.fillRect(x, TOPO - 12, w, 4); } cara(de, x + 32, 20); F(23, 600); g.fillStyle = '#dfe6ec'; g.fillText(de, x + 60, 82); F(15); g.fillStyle = '#9aa7b3'; g.fillText(sub(de), x + 60, 102); g.globalAlpha = 1; if (this.naoLidas.has(de)) { g.fillStyle = '#58b6ff'; g.beginPath(); g.arc(x + w - 20, 74, 6, 0, 7); g.fill(); } }); }
    } else if (this.estado === 'teclado') {
      g.textAlign = 'center'; g.fillStyle = '#fff'; F(64, 600); g.fillText([...(d.num || '')].join('\u2009'), W / 2, 214); g.fillStyle = 'rgba(223,230,236,.14)'; g.fillRect(60, 244, W - 120, 1.5);
      for (const [t, [x, y]] of Object.entries(TECLAS)) { const on = this.tecla === t; g.fillStyle = on ? '#5d7285' : '#26313c'; g.beginPath(); g.arc(x, y, on ? 33 : 31, 0, 7); g.fill(); g.fillStyle = '#fff'; F(34, 600); g.fillText(t === '*' ? '∗' : t, x, y + (LETRAS[t] ? 7 : 12)); if (LETRAS[t]) { F(11, 600); g.fillStyle = '#9fb0bf'; g.fillText(LETRAS[t], x, y + 22); } }
      const on = this.tecla === 'liga'; g.fillStyle = on ? '#4fc07c' : '#2f8f57'; g.beginPath(); g.arc(...VERDE, on ? 34 : 32, 0, 7); g.fill(); g.save(); g.translate(...VERDE); g.rotate(-0.9); g.strokeStyle = '#fff'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.arc(0, -9, 16, 0.5, Math.PI - 0.5); g.stroke(); g.lineWidth = 11; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 15, -3); g.lineTo(s * 12, -1.5); g.stroke(); } g.restore();
    } else {
      g.textAlign = 'center'; const nome = d.nome || 'Ash', pol = nome === '190'; g.fillStyle = '#fff'; F(46, 600); g.fillText(tr(nome), W / 2, 168); F(20); g.fillStyle = '#a9b6c2'; const s = Math.floor(this.dur || 0); g.fillText({ recebendo: tr('chamada recebida'), discando: tr('chamando'), ligacao: `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`, fim: tr('chamada encerrada') }[this.estado], W / 2, 202);
      if (pol) { g.fillStyle = '#2a3a4a'; g.beginPath(); g.arc(W / 2, 330, 78, 0, 7); g.fill();  const X = W / 2, e = (k) => { g.beginPath(); g.moveTo(X, 330 - 50 * k); g.quadraticCurveTo(X + 22 * k, 330 - 36 * k, X + 40 * k, 330 - 37 * k); g.quadraticCurveTo(X + 44 * k, 330 + 26 * k, X, 330 + 52 * k); g.quadraticCurveTo(X - 44 * k, 330 + 26 * k, X - 40 * k, 330 - 37 * k); g.quadraticCurveTo(X - 22 * k, 330 - 36 * k, X, 330 - 50 * k); g.fill(); }; g.fillStyle = '#d9e2ea'; e(1); g.fillStyle = '#2f5a86'; e(0.84); g.fillStyle = '#e9d9a0'; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 9.5 : 24, q = i * Math.PI / 5; g.lineTo(X + Math.sin(q) * r, 328 - Math.cos(q) * r); } g.closePath(); g.fill(); } else if (nome === 'Ash') this.retrato(g, W / 2, 336, 92); else { this.inicial(g, nome, W / 2, 350, 92); if (PARENTE[nome]) { F(22); g.fillStyle = '#a9b6c2'; g.fillText(tr(PARENTE[nome]), W / 2, 234); } }
      if (this.estado === 'recebendo') { for (const [x, c, t] of [[W * 0.28, '#a8392c', ''], [W * 0.72, '#2f8f57', 'E']]) { g.fillStyle = c; g.beginPath(); g.arc(x, A - 140, 42, 0, 7); g.fill(); g.fillStyle = '#fff'; F(34, 600); g.fillText(t || '×', x, A - 128); } F(18); g.fillStyle = '#a9b6c2'; g.fillText(tr('Atender'), W * 0.72, A - 76); }
      else { g.fillStyle = this.estado === 'fim' ? '#3a2826' : '#a8392c'; g.beginPath(); g.arc(W / 2, A - 130, 42, 0, 7); g.fill(); g.fillStyle = '#fff'; F(40, 600); g.fillText('×', W / 2, A - 117); }
    }
    this.tex.needsUpdate = true;
  }
  // da frente dos olhos até a orelha, num arco: o aparelho gira, a tela vira para o rosto e a parte de baixo aponta para a boca
  noRosto(cam) {
    const k = this.ok * this.ok * (3 - 2 * this.ok), e = this.perto ? 0.4 : 1, g = this.g, [rx, ry, rz, lado, alto, z] = ORELHA, x = Math.min(0.26, -z * Math.tan((cam.fov * Math.PI) / 360) * cam.aspect * lado), u = this.vida, q = (this._q ||= new THREE.Quaternion()), p = (this._pe ||= new THREE.Vector3());
    q.setFromEuler((this._e ||= new THREE.Euler()).set(rx + (u?.rx || 0) * 0.5, ry + (u?.ry || 0) * 0.5, rz + (u?.rz || 0) * 0.5)); p.set(x + (u?.x || 0) * 0.4, alto + (u?.y || 0) * 0.4, z).multiplyScalar(e); g.position.lerp(p, k); g.position.z -= Math.sin(k * Math.PI) * 0.05 * e; g.position.x += Math.sin(k * Math.PI) * 0.03 * e; g.quaternion.slerp(q, k);
  }
  update(dt, cam, lanterna) {
    if (this.lan !== !!lanterna) { this.lan = !!lanterna; for (const [q, c] of this.claros) { q.color.copy(c).multiplyScalar(lanterna ? 0.05 : 1); if (q.map && !q.emissiveMap) { q.emissiveMap = q.map; q.needsUpdate = true; } q.emissive?.set('#a8c4ea').multiplyScalar(lanterna ? 0.15 : 0); } } // com a lanterna acesa, quem mostra os dedos é o brilho da tela // a lanterna está colada na mão: sem isto ela estoura
   
    this.toca = Math.max(0, this.toca - dt); { const a = this.toca > 0 ? 1 : this.estado === 'recebendo' ? 0.45 : 0; this.dedo += (a - this.dedo) * Math.min(1, dt * (a > this.dedo ? 14 : 7)); this.mao.morphTargetInfluences[0] = this.dedo; const u = this.vida; const M = this.mao.morphTargetInfluences; let disca = 0; DISCA.forEach(([t], i) => { const e = this.dedoEm === t ? 1 : 0; M[3 + i] += (e - M[3 + i]) * (1 - Math.exp(-dt * (this.dedoEm == null ? 7 : t === 0 ? 11 : 15))); disca += M[3 + i]; }); if (u) { M[1] = u.a * (1 - disca); M[2] = u.b * (1 - this.dedo) * (1 - disca); } }
    this.t += dt; this.k += this.noBolso ? Math.max(-this.k, -dt / 0.62) : ((this.colado ? 0 : this.alvo) - this.k) * Math.min(1, dt * (this.colado ? 15 : 7)); if (this.colado === 2) this.k = 0; /* colado: com o rosto na porta não cabe o aparelho na frente, e pela lente nem aparece */ this.bk = this.noBolso ? Math.min(1, (this.bk || 0) + dt * 5) : this.k < 0.05 || this.alvo ? 0 : this.bk || 0; this.vk = (this.vk || 0) + ((this.viva || 0) - (this.vk || 0)) * Math.min(1, dt * 4.5); this.fk = (this.fk || 0) + ((this.fala ? 1 : 0) - (this.fk || 0)) * Math.min(1, dt * 3); const on = this.k > 0.02; this.g.visible = on; this.lamp.cur = 0; this.lk = (this.lk || 0) + ((this.perto2 ? 1 : 0) - (this.lk || 0)) * Math.min(1, dt * 5); if (this.desl) { const s = Math.sign(this.desl); this.desl = Math.abs(this.desl) < 0.01 ? 0 : s * Math.max(0, Math.abs(this.desl) - dt * (0.6 + 6 * Math.abs(this.desl))); this.pinta(); } if (this.estado === 'ligacao') { const s = Math.floor(this.dur); this.dur += dt; if (Math.floor(this.dur) !== s) this.pinta(); } if (!on) return;
    const q = this.k * this.k * (3 - 2 * this.k), v = this.estado === 'recebendo' ? Math.sin(this.t * 95) * 0.0012 * (this.t % 1.5 < 0.9 ? 1 : 0) : 0, a = cam.aspect < 1.2 ? 0.7 : 1; const w = this.vk, f = this.fk; this.g.position.set((0.07 + w * (0.088 - f * 0.012)) * a + v, -0.4 + q * 0.29 - w * (0.093 - f * 0.028), -0.355 - w * 0.03); { const e = this.perto ? 0.4 : 1; this.g.position.multiplyScalar(e); this.g.scale.setScalar(e); } this.g.rotation.set(-0.36 - (1 - q) * 0.7 - w * 0.2, -0.1 - w * 0.26, -0.06 + v * 4 - w * 0.1); if (this.bk) { const e = this.perto ? 0.4 : 1, b = this.bk * Math.sin(Math.min(1, 1 - q) * Math.PI * 0.5); this.g.position.x += 0.085 * b * e; this.g.position.z += 0.1 * b * e; this.g.position.y += 0.05 * b * (1 - b) * e; this.g.rotation.y -= 0.5 * b; this.g.rotation.z -= 0.55 * b; } { const l = this.lk * this.lk * (3 - 2 * this.lk), e = this.perto ? 0.4 : 1; this.g.position.x += -0.016 * l * a * e; this.g.position.y += 0.052 * l * e; this.g.position.z += 0.085 * l * e; this.g.rotation.x += 0.16 * l; this.g.rotation.y += 0.05 * l; } /* discando, ele traz o aparelho para perto */ { const u = this.vida, e = this.perto ? 0.4 : 1; if (u) { this.g.position.x += u.x * e; this.g.position.y += u.y * e; this.g.position.z += u.z * e; this.g.rotation.x += u.rx; this.g.rotation.y += u.ry; this.g.rotation.z += u.rz; } } /* vida.js */
    this.ok = (this.ok || 0) + clamp((this.ouve || 0) - (this.ok || 0), -dt / 0.5, dt / 0.62); if (this.ok > 0.001) this.noRosto(cam); this.tela.material.color.setScalar(1 - 0.975 * clamp(((this.ok || 0) - 0.6) / 0.3, 0, 1)); /* encostada no rosto, a tela se apaga, como num celular de verdade */
    const p = this.g.getWorldPosition(this._p ||= new THREE.Vector3()); this.lamp.x = p.x; this.lamp.y = p.y + 0.05; this.lamp.z = p.z; this.lamp.r = this.forte ? 5 : 2.4; this.lamp.cur = (this.forte ? 0.5 : 0.1 + 0.14 * this.vk) * q * (1 - 0.8 * (this.ok || 0)); this.move(dt, cam);
  }
}

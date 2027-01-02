// Os enigmas da casa: cadeado de letras, piano e cofre. Cada um abre algo que a história precisa.
// Sem dicas. Quem errar muito ou demorar demais pode forçar, fazendo barulho.
import { Builder } from './builder.js';
import { tr } from './i18n.js';
import { ENIGMAS } from './roteiro.js';

const el = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt !== undefined) e.textContent = txt; return e; };
const seta = (b) => `<svg viewBox="0 0 24 12" aria-hidden="true"><path d="${b ? 'M3 2l9 8 9-8' : 'M3 10l9-8 9 8'}"/></svg>`;

// quando entra cada nota do assobio dela, em segundos (tools/sons2.py)
const ASSOBIO = [0.25, 0.89, 1.52, 2.17, 2.93, 3.59, 4.31];

const LATAO = '#a8843c';
// cadeado com três letras, preso na frente do baú
export function cadeado3D() { const B = new Builder(); B.box('metal', 0.11, 0.075, 0.03, 0, 0, 0, LATAO); for (const s of [-1, 1]) B.cyl('metal', 0.007, 0.007, 0.05, s * 0.034, 0.06, 0, '#8d8f90'); B.box('metal', 0.075, 0.013, 0.013, 0, 0.088, 0, '#8d8f90'); for (let i = -1; i < 2; i++) { B.box('liso', 0.024, 0.036, 0.008, i * 0.031, 0, 0.015, '#d8cba0'); B.box('liso', 0.011, 0.018, 0.002, i * 0.031, 0, 0.02, '#2a2018'); } return B.build(); }
// cofre de mesa: fechado mostra a porta; aberto, o vão onde ela guardou a chave
export function cofre3D(aberto) {
  const B = new Builder(), c = '#39413c', w = 0.36, h = 0.3, d = 0.3, e = 0.02; B.box('metal', w, e, d, 0, e / 2, 0, c); B.box('metal', w, e, d, 0, h - e / 2, 0, c); for (const s of [-1, 1]) B.box('metal', e, h, d, s * (w / 2 - e / 2), h / 2, 0, c); B.box('metal', w, h, e, 0, h / 2, -d / 2 + e / 2, '#1a1d1b');
  if (aberto) { B.box('metal', e, h - 0.03, w - 0.03, w / 2 + 0.012, h / 2, d / 2 + w / 2 - 0.03, c); B.cyl('metal', 0.03, 0.03, 0.012, w / 2 - 0.004, h / 2, d / 2 + w / 2 - 0.03, '#8d8f90', 0, 0, 1.57); } else { B.box('metal', w - 0.03, h - 0.03, e, 0, h / 2, d / 2 - 0.006, '#454e48'); for (let i = 0; i < 4; i++) B.box('liso', 0.026, 0.036, 0.008, -0.066 + i * 0.034, h / 2 + 0.03, d / 2 + 0.006, '#d8cba0'); B.cyl('metal', 0.028, 0.028, 0.02, 0.1, h / 2 + 0.03, d / 2 + 0.01, '#8d8f90', 1.57); B.box('metal', 0.075, 0.012, 0.012, 0.1, h / 2 + 0.03, d / 2 + 0.024, '#a9abaa'); }
  return B.build();
}

// gavetinha escondida embaixo do teclado do piano; a frente fica quase igual à madeira
export function gaveta3D() { const B = new Builder(), c = '#1c1210'; B.box('movel', 0.2, 0.058, 0.014, 0, 0, 0, '#2a1a15'); B.sph('metal', 0.007, 0, 0, 0.012, LATAO); B.box('movel', 0.18, 0.006, 0.17, 0, -0.024, -0.09, c); for (const s of [-1, 1]) B.box('movel', 0.006, 0.044, 0.17, s * 0.088, -0.004, -0.09, c); return B.build(); }

export class Quebra {
  constructor(h) { this.h = h; this.r = document.querySelector('#enigma'); this.id = null; this.mem = {}; }
  get aberto() { return !!this.id; }
  abre(id) {
    const G = ENIGMAS[id]; this.id = id; this.fim = 0; this.sel = 0; const m = (this.m = this.mem[id] ||= { n: 0, s: 0, v: (G.rodas || []).map((l) => (l.length > 8 ? 0 : 5)) }); this.seq = []; this.h.S.reading = true; this.h.api.solta(); this.h.audio.dip(0.6);
    const r = this.r, c = el('div', 'peca ' + G.visual), dentro = el('div', 'dentro'); r.className = ''; r.replaceChildren(c); c.append(el('h2', '', tr(G.t)), dentro); this.pista = el('p', 'pista', tr(G.q)); c.append(this.pista); this.pe = el('p', 'teclas'); c.append(this.pe); r.hidden = false; document.body.classList.add('enigma'); this[G.tipo](dentro, G, m); this.tenta(); if (G.tipo === 'piano') this.afina();
  }
  fecha(sem) { if (!this.id) return; this.cala(); this.id = null; this.r.hidden = true; document.body.classList.remove('enigma'); this.h.S.reading = false; if (!sem) { this.h.audio.dip(1); this.h.api.lock(); } }
  // ------------------------------------------------------------ as peças
  rodas(o, G, m) {
    const f = el('div', 'rodas'); this.pecas = G.rodas.map((l, i) => { const d = el('div', 'roda'), a = el('button'), v = el('div', 'v'), b = el('button'); a.type = b.type = 'button'; a.innerHTML = seta(0); b.innerHTML = seta(1); a.setAttribute('aria-label', tr('Letra de cima')); b.setAttribute('aria-label', tr('Letra de baixo')); a.onclick = () => { this.sel = i; this.gira(-1); }; b.onclick = () => { this.sel = i; this.gira(1); }; d.append(a, v, b); f.append(d); return v; }); const t = el('button', 'usa', tr('Tentar abrir')); t.type = 'button'; t.onclick = () => this.confere(); o.append(f, t); this.mostra(); this.teclas([['A', 'D', 'escolher'], ['W', 'S', 'girar'], ['E', 'tentar']]);
  }
  gira(d) { if (this.fim) return; const l = ENIGMAS[this.id].rodas[this.sel]; this.m.v[this.sel] = (this.m.v[this.sel] + d + l.length) % l.length; this.som('click', 0.45, 1.5); this.mostra(); }
  mostra() { const G = ENIGMAS[this.id]; this.pecas.forEach((v, i) => { const l = G.rodas[i], k = this.m.v[i], q = (d) => l[(k + d + l.length) % l.length]; v.replaceChildren(el('i', '', q(-1)), el('b', '', q(0)), el('i', '', q(1))); v.parentNode.classList.toggle('sel', i === this.sel); }); }
  confere() { if (this.fim) return; const G = ENIGMAS[this.id]; if (G.certo.includes(G.rodas.map((l, i) => l[this.m.v[i]]).join(''))) this.resolve(); else this.errou(); }
  marca() { this.pecas.forEach((b, i) => { b.classList.toggle('sel', i === this.sel); }); }
  piano(o) {
    const s = el('div', 'partitura'); for (const n of '3212') s.append(el('b', '', n)); for (let i = 0; i < 3; i++) s.append(el('b', 'riscado', '')); const f = el('div', 'teclado'); this.pecas = [...'1234567'].map((n, i) => { const b = el('button', 'tecla', n); b.type = 'button'; b.onclick = () => { this.sel = i; this.toca(i); }; f.append(b); return b; }); for (const x of [1, 2, 4, 5, 6]) { const p = el('span', 'preta'); p.style.left = `${(x / 7) * 100}%`; f.append(p); } this.casas = [...s.children]; o.append(s, f); this.marca(); this.teclas([['1–7', 'tocar'], ['A', 'D', 'escolher'], ['E', 'tocar a escolhida']]);
  }
  toca(i) {
    if (this.fim) return; this.cala(); const G = ENIGMAS[this.id]; this.som('nota' + (i + 1), 1); const b = this.pecas[i]; b.classList.add('baixo'); setTimeout(() => b.classList.remove('baixo'), 160); this.seq.push(String(i + 1)); this.casas.forEach((c, k) => c.classList.toggle('feita', this.seq[k] !== undefined && this.seq.slice(0, k + 1).join('') === G.certo.slice(0, k + 1)));
    const t = this.seq.join(''); if (t === G.certo) { this.resolve(); return; } if (!G.certo.startsWith(t)) { this.seq = []; if (t.length > 3) this.som('pianada', 0.35); this.casas.forEach((c) => c.classList.remove('feita')); this.errou(1); this.m.e = (this.m.e || 0) + (t.length > 4 ? 3 : 1); if (this.m.e >= 3) { this.m.e = 0; this.responde(); } if (G.certo.startsWith(String(i + 1))) { this.seq = [String(i + 1)]; this.casas[0].classList.add('feita'); } } this.marcaTecla(i);
  }
  // ele tocou errado, e ela não aguenta: de trás da grade, colada no piano, assobia a música inteira, com o fim que riscou. As cordas do piano
  // vibram junto com o assobio e as teclas tremem. Na primeira vez só nas notas que ele já conhece: o resto é de ouvido. Qualquer tecla a faz parar
  responde() { if (this.h.emCaca) return; this.m.r = (this.m.r || 0) + 1; this.ela = { t: -1.1, i: 0 }; }
  cala() { const e = this.ela; if (!e) return; this.ela = null; e.h?.stop(0.12); for (const b of this.pecas) b.classList.remove('treme'); }
  assobia(dt) {
    const e = this.ela, h = this.h, C = h.cac, q = { x: 13.72, y: 2.3, z: 6.72 }; if (h.emCaca) { this.cala(); return; } const era = e.t; e.t += dt; if (era < 0 && e.t >= 0) { const p = C.on ? { x: C.x, y: C.y + 1.45, z: C.z } : q; e.h = h.sfx('assobio', p.x, p.y, p.z, 0.3, { ref: 2.4, livre: 1, muf: 5200 }); }
    if (e.i < 7 && e.t >= ASSOBIO[e.i]) { const n = ENIGMAS[this.id].certo[e.i] - 1, b = this.pecas[n]; if (e.i < 4 || this.m.r > 1) { b.classList.remove('treme'); void b.offsetWidth; b.classList.add('treme'); this.som('nota' + (n + 1), 0.11); } e.i++; }
    if (e.t > 6.8) { if (!C.on && this.m.r === 1) h.sfx('duto2', q.x - 0.4, q.y, q.z - 1.2, 0.5, { ref: 2, livre: 1, muf: 1800 }); this.cala(); }
  }
  marcaTecla(i) { this.sel = i; this.pecas.forEach((b, k) => b.classList.toggle('sel', k === i)); }
  // sete notas de piano feitas na hora: corda com harmônicos que somem cada um no seu tempo
  afina() { const { audio } = this.h, c = audio.ctx; if (!c || audio.buf.nota1) return; [261.63, 293.66, 329.63, 349.23, 392, 440, 493.88].forEach((f, n) => { const N = Math.round(c.sampleRate * 1.9), b = c.createBuffer(1, N, c.sampleRate), d = b.getChannelData(0); for (let h = 1; h < 8; h++) { const w = (2 * Math.PI * f * h * Math.sqrt(1 + 0.0004 * h * h)) / c.sampleRate, a = 0.34 / h ** 1.25, q = (1.6 + h * 1.1) / c.sampleRate; for (let i = 0; i < N; i++) d[i] += Math.sin(w * i) * a * Math.exp(-q * i); } for (let i = 0; i < N; i++) d[i] *= Math.min(1, i / 90) * Math.min(1, (N - i) / 3000); audio.buf['nota' + (n + 1)] = b; }); }
  // ------------------------------------------------------------ teclado e fim
  teclas(l) { this.pe.replaceChildren(); for (const q of [...l, ['Esc', 'sair']]) { const t = q.pop(), s = el('span'); q.forEach((k) => s.append(el('kbd', '', k), ' ')); s.append(tr(t)); this.pe.append(s); } }
  tecla(c) {
    const G = ENIGMAS[this.id]; if (['Escape', 'Tab', 'KeyI'].includes(c)) { this.fecha(); return; } if (this.fim) return; const n = this.pecas.length, d = c === 'KeyD' || c === 'ArrowRight' ? 1 : c === 'KeyA' || c === 'ArrowLeft' ? -1 : 0, v = c === 'KeyS' || c === 'ArrowDown' ? 1 : c === 'KeyW' || c === 'ArrowUp' ? -1 : 0, k = /^(?:Digit|Numpad)(\d)$/.exec(c)?.[1], usa = c === 'KeyE' || c === 'Enter' || c === 'Space'; if (c === 'KeyF' && this.forca) { this.arromba(); return; }
    if (d) { this.sel = (this.sel + d + n) % n; if (G.tipo === 'rodas') this.mostra(); else this.marcaTecla(this.sel); return; }
    if (G.tipo === 'rodas') { if (v) this.gira(v); else if (usa) this.confere(); else if (k !== undefined && G.rodas[0][0] === '0') { this.m.v[this.sel] = +k; this.sel = Math.min(n - 1, this.sel + 1); this.som('click', 0.45, 1.5); this.mostra(); } } else if (usa) this.toca(this.sel); else if (k >= 1 && k <= n) this.toca(k - 1);
  }
  som(n, vol, rate = 1) { this.h.audio.play(n, { vol, rate }); }
  errou(quieto) { this.m.n++; if (!quieto) this.som('door_locked', 0.7, 1.2); const p = this.r.firstChild; p.classList.remove('erro'); void p.offsetWidth; p.classList.add('erro'); this.tenta(); }
  tenta() {
    const { m } = this;
    this.forca = m.n >= 9 || m.s > 150; if (this.forca && !this.r.querySelector('.forca')) { const b = el('button', 'forca'); b.type = 'button'; b.append(el('kbd', '', 'F'), ' ', tr('Forçar. Faz muito barulho.')); b.onclick = () => this.arromba(); this.pista.after(b); }
  }
  arromba() { if (this.fim) return; const G = ENIGMAS[this.id]; this.h.ouviu(G.x, Math.round(G.y - 0.9), G.z, 16); this.som('door_burst', 0.9); this.resolve(); }
  resolve() { const G = ENIGMAS[this.id]; this.h.E.f['e_' + this.id] = 1; this.fim = G.tipo === 'piano' ? 1.6 : 0.9; this.r.firstChild.classList.add('certo'); this.som(G.abre, 0.9); this.pista.textContent = ''; }
  update(dt) { if (!this.id) return; if (this.fim) { this.fim -= dt; if (this.fim <= 0) this.fecha(); return; } this.m.s += dt; this.tenta(); if (this.ela) this.assobia(dt); }
}

// A torneira da cozinha aberta sozinha e Ashley do lado de fora da janela, com a boca aberta colada no vidro.
import * as THREE from 'three';
import * as H from '../shared/house.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), S = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, PI = Math.PI;
// a janela em cima da pia, em metros, e onde a boca encosta: do começo ao fim do escorregão
const J = { x: 3.0, y: 1.625, w: 1.3, h: 0.95 }, BOCA = { x: 3.305, de: 1.455, ate: 1.295 }, PX = 780, BICO = [3.0, 1.082, 0.345], FUNDO = 0.724, REGISTRO = [3.1, 1.03, 0.137];
const semente = (n) => { let a = n; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; };
const ondeBoca = (k) => [BOCA.x + Math.sin(k * 5.2) * 0.008 + k * 0.014, BOCA.de + (BOCA.ate - BOCA.de) * k];
const px = (x) => (x - (J.x - J.w / 2)) * PX, py = (y) => (J.y + J.h / 2 - y) * PX;

// desenha a marca inteira: o bafo, as mãos, o rastro da boca até k e os fios escorrendo (gota de 0 a 1)
function marca(g, k, gota, bafo) {
  const { width: w, height: h } = g.canvas; g.clearRect(0, 0, w, h); const R = semente(77), fim = ondeBoca(k); g.lineCap = g.lineJoin = 'round';
  if (bafo > 0.01) for (const [r, a] of [[0.2, 0.34], [0.12, 0.3]]) { const [x, y] = ondeBoca(k * 0.7), d = g.createRadialGradient(px(x), py(y), 4, px(x), py(y), r * PX * (0.6 + 0.4 * bafo)); d.addColorStop(0, `rgba(214,224,228,${a * bafo})`); d.addColorStop(0.55, `rgba(206,218,224,${a * 0.6 * bafo})`); d.addColorStop(1, 'rgba(206,218,224,0)'); g.fillStyle = d; g.fillRect(0, 0, w, h); }
  // as mãos: a gordura da palma e das juntas dos dedos, falhada, com um arrasto curto
  g.filter = 'blur(2.2px)'; for (const [mx, my, s] of [[3.13, 1.46, 1], [3.49, 1.44, -1]]) for (const [dx, dy, rx, ry, a] of [[-0.013, -0.018, 0.017, 0.022, 0.3], [0.015, -0.014, 0.018, 0.024, 0.26], [0.002, 0.016, 0.029, 0.011, 0.28], [-0.03, 0.034, 0.0072, 0.009, 0.24], [-0.034, 0.055, 0.007, 0.009, 0.32], [-0.01, 0.043, 0.0075, 0.01, 0.22], [-0.011, 0.069, 0.0072, 0.01, 0.34], [0.011, 0.042, 0.0075, 0.01, 0.2], [0.013, 0.067, 0.0072, 0.01, 0.32], [0.031, 0.032, 0.0068, 0.009, 0.2], [0.036, 0.052, 0.0066, 0.009, 0.3], [0.049, -0.004, 0.0085, 0.013, 0.3]]) {
    const x = px(mx + dx * s), y = py(my + dy), L = (0.012 + R() * 0.045) * k * PX, d = g.createLinearGradient(0, y, 0, y + ry * PX + L); d.addColorStop(0, `rgba(206,214,214,${a})`); d.addColorStop(1, 'rgba(200,208,208,0)'); g.fillStyle = `rgba(206,214,214,${a * 0.8})`; g.beginPath(); g.ellipse(x, y, rx * PX, ry * PX, 0, 0, PI * 2); g.fill(); g.fillStyle = d; g.fillRect(x - rx * PX * 0.7, y, rx * PX * 1.4, ry * PX + L);
  }
  // o rastro da boca: riscos soltos de saliva, que se juntam na beirada e falham no meio
  const risco = (o, q0, q1, lar, cor) => { g.strokeStyle = cor; g.lineWidth = lar; g.beginPath(); for (let i = 0; i <= 8; i++) { const [x, y] = ondeBoca(Math.min(k, q0 + ((q1 - q0) * i) / 8)), a = px(x + o + Math.sin(i * 1.3 + o * 900) * 0.0012), b = py(y); if (i) g.lineTo(a, b); else g.moveTo(a, b); } g.stroke(); };
  g.filter = 'blur(5px)'; for (let i = 0; i < 26; i++) { const q = R() * 0.9, o = (R() + R() - 1) * 0.031; if (q < k) risco(o, q, q + 0.12 + R() * 0.3, 8 + R() * 16, `rgba(205,214,213,${0.05 + R() * 0.08})`); }
  g.filter = 'blur(0.8px)'; for (let i = 0; i < 74; i++) { const q = R() * 0.94, b = R() < 0.4, o = b ? (R() < 0.5 ? -1 : 1) * (0.026 + R() * 0.009) : (R() - 0.5) * 0.056, e = R() < 0.3, l = 0.06 + R() * R() * 0.5, a = (b ? 0.16 : 0.08) + R() * 0.2, w = 0.7 + R() * R() * 4.6; if (q < k) risco(o, q, q + l, w, e ? `rgba(22,29,31,${a})` : `rgba(236,243,242,${a})`); }
  // onde a boca está agora: a saliva se junta embaixo do lábio
  g.filter = 'blur(1.6px)'; { const [x, y] = fim; for (let i = 0; i < 9; i++) { const a = 0.35 + (i / 8) * (PI - 0.7), rx = 0.031 * PX, ry = 0.017 * PX, X = px(x) + Math.cos(a) * rx, Y = py(y) + Math.sin(a) * ry, r = 2.5 + R() * 5; g.fillStyle = 'rgba(20,26,28,.28)'; g.beginPath(); g.ellipse(X, Y + 1.5, r * 1.35, r, 0, 0, PI * 2); g.fill(); g.fillStyle = 'rgba(222,231,229,.42)'; g.beginPath(); g.ellipse(X, Y, r * 1.2, r * 0.8, 0, 0, PI * 2); g.fill(); } }
  g.filter = 'none'; for (let i = 0; i < 40; i++) { const q = 1 - R() * R(), [x, y] = ondeBoca(q * k), r = 0.7 + R() * R() * 2.6, a = px(x + (R() + R() - 1) * 0.034), b = py(y + (R() - 0.5) * 0.03); g.strokeStyle = 'rgba(18,24,26,.28)'; g.lineWidth = 0.8; g.beginPath(); g.arc(a, b, r, 0, PI * 2); g.stroke(); g.fillStyle = 'rgba(248,252,252,.42)'; g.beginPath(); g.arc(a - r * 0.3, b - r * 0.3, r * 0.38, 0, PI * 2); g.fill(); }
  // os fios que escorrem, cada um no seu tempo
  if (gota > 0) for (const [o, q, len, lar, at] of [[-0.021, 0.98, 0.075, 3.6, 0], [0.004, 1, 0.042, 2.6, 0.2], [0.019, 0.93, 0.1, 4.4, 0.05], [0.029, 0.7, 0.055, 2.2, 0.35], [-0.03, 0.62, 0.035, 2, 0.4]]) {
    const t = clamp((gota - at) / (1 - at), 0, 1), L = len * (1 - (1 - t) ** 1.7); if (L < 0.002) continue; const [x, y] = ondeBoca(q * k), X = px(x + o), y0 = py(y - 0.008), y1 = Math.min(py(J.y - J.h / 2 + 0.047), y0 + L * PX), tor = (v) => X + Math.sin(v * 0.05 + o * 700) * 1.6;
    for (const [w, c] of [[lar + 1.6, 'rgba(16,22,24,.26)'], [lar * 0.8, 'rgba(218,228,226,.36)']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(tor(y0), y0); for (let v = y0; v < y1; v += 6) g.lineTo(tor(v), v); g.lineTo(tor(y1), y1); g.stroke(); }
    const X1 = tor(y1); g.fillStyle = 'rgba(16,22,24,.34)'; g.beginPath(); g.ellipse(X1, y1 + 1, lar * 1.05 + 1, lar * 1.7 + 1, 0, 0, PI * 2); g.fill(); g.fillStyle = 'rgba(220,230,228,.5)'; g.beginPath(); g.ellipse(X1, y1, lar, lar * 1.6, 0, 0, PI * 2); g.fill(); g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(X1 - lar * 0.3, y1 - lar * 0.5, lar * 0.3, 0, PI * 2); g.fill();
  }
}
// o fio de água: dois canudos translúcidos que tremem
function fioDagua() { const g = new THREE.Group(), L = BICO[1] - FUNDO; for (const [r, c, o] of [[0.0054, '#4d5f68', 0.36], [0.0024, '#9fb2b8', 0.42]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.72, L, 9, 12, true), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false })); m.position.y = -L / 2; g.add(m); } const p = new THREE.Mesh(new THREE.CircleGeometry(0.05, 22), new THREE.MeshBasicMaterial({ color: '#6d8089', transparent: true, opacity: 0.22, depthWrite: false })); p.rotation.x = -PI / 2; p.position.y = -L + 0.004; g.add(p); g.poca = p; return g; }

export const JANELA = {
  // a marca no vidro. k: até onde a boca desceu; gota: quanto já escorreu; bafo: o embaçado
  baba(k = 1, gota = 1, bafo = 0.35) {
    let b = this.coisas.get('baba')?.m; if (!b) { const c = document.createElement('canvas'); c.width = Math.round(J.w * PX); c.height = Math.round(J.h * PX); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; b = new THREE.Mesh(new THREE.PlaneGeometry(J.w, J.h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, color: '#8c979b' })); b.renderOrder = 4; b.ctx = c.getContext('2d'); this.poe('baba', b, J.x, J.y, 0.004); }
    marca(b.ctx, k, gota, bafo); b.material.map.needsUpdate = true;
  },
  // ela deixou a água correndo. Ethan fecha o registro, a casa fica muda, ele levanta os olhos, e ela está ali
  async torneira() {
    const { me, audio, fx, cac: C } = this; await this.ate(() => this.livrePara() && !this.veVoce(3, 1, 0.3, 1.1, 9), 9); const fio = fioDagua(); this.poe('fio', fio, ...BICO); const P = { x: BICO[0], y: 0.8, z: BICO[2] }, agua = audio.play('agua', { pos: P, vol: 1.15, ref: 2.6, loop: 1, livre: 1, fade: 0.5 }); this.sfx('registro', ...REGISTRO, 0.9, { ref: 2.4 }); let corre = 1, fechou = false;
    this.fundo((function* (h) { let s = 0; for (;;) { const m = Math.max(0.001, corre); fio.visible = corre > 0.01; for (const [i, c] of fio.children.entries()) if (c !== fio.poca) { c.scale.set(m * (0.9 + 0.16 * Math.sin(h.t * (31 + i * 9))), 1, m * (0.9 + 0.16 * Math.cos(h.t * (27 + i * 7)))); } fio.poca.scale.setScalar(m * (0.9 + 0.14 * Math.sin(h.t * 19))); if (corre > 0.2 && h.t > s && Math.hypot(me.x - P.x, me.z - P.z) < 4) { s = h.t + 0.045; const a = Math.random() * 6.28, q = 0.1 + Math.random() * 0.22; h.api.po?.add({ x: P.x, y: FUNDO + 0.01, z: P.z, vx: Math.cos(a) * q, vy: 0.35 + Math.random() * 0.4, vz: Math.sin(a) * q, g: 9, vida: 0.16, tam: 0.0032, cor: [0.5, 0.6, 0.65], a: 0 }); } yield null; } })(this));
    await this.w(1.4); this.obj('Feche a torneira da cozinha.', { x: 3, y: 1, z: 0.9 }); this.poe('torneira', null, ...REGISTRO, 'Fechar a torneira', () => { fechou = true; }, { r: 1.9 }); await this.ate(() => fechou);
    // daqui em diante o jogo leva os olhos e a mão dele
    this.tira('torneira'); this.obj(''); this.esconde = false; me.preso = true; me.crouch = false; const olho = (this.forca = { x: 3.06, y: 0.95, z: 0.26, k: 5 }); await this.levaEu(3.04, 1.02, 1.1); const z0 = me.z, mao = (this.maosEu = { k: 0, giro: 0, p: (q, v) => (q === 'D' ? v.set(REGISTRO[0] + 0.012, REGISTRO[1] + 0.012, REGISTRO[2] + 0.022) : null) });
    await this.aos(0.55, (k) => { me.z = z0 + (0.8 - z0) * S(k); mao.k = S(k * 1.15); }); await this.w(0.12); this.sfx('registro', ...REGISTRO, 1.1, { ref: 2.4 }); await this.aos(0.7, (k) => { mao.giro = -0.75 * S(k); corre = 1 - S(k * 1.08); }); corre = 0; agua?.stop(0.08);
    // um segundo sem nada
    audio.dip(0, 0.15); this.semSom = true; const C0 = C.vol; C.vol = 0; C.livre = false; C.p.segura(null); await this.aos(0.95, (k) => { mao.k = 1 - S((k - 0.3) / 0.6); }); this.maosEu = null;
    // ele olha para cima, e ela já está colada no vidro
    let dz = -0.2, alvo = ondeBoca(0), solta = false; C.por(BOCA.x, H.groundY(BOCA.x, -0.5, 0), -0.42, 0).faz('vidraca', 'grito'); C.alvoYaw = undefined; C.yaw = 0; C.dy = 0; C.encara = false; C.olho = null; C.toque = { L: (v) => v.set(3.49, 1.47, -0.05), R: (v) => v.set(3.13, 1.49, -0.05), k: 1, vai: 30 };
    const luz = this.lampada(3.2, 1.5, 0.12, 1.1, [0.9, 0.95, 1], 0.42), rua = this.lampada(3.9, 2.0, -0.9, 2.2, [0.6, 0.75, 1], 0.2); luz.box = rua.box = [1.8, 0.6, -2.2, 4.8, 2.9, 0.14];
    const cola = this.fundo((function* () { const p = new THREE.Vector3(); for (;;) { yield null; if (solta) return; C.p.cara.getWorldPosition(p); C.x += (alvo[0] - p.x) * 0.5; C.z += (-0.052 + dz - p.z) * 0.5; C.dy = (C.dy || 0) + (alvo[1] + 0.052 - p.y) * 0.5; } })());
    Object.assign(olho, { x: 3.27, y: 1.47, z: -0.02, k: 30 }); this.api.fov(47); await this.w(0.07); audio.dip(1, 0.01); audio.play('jumpscare2', { vol: 1.7 }); audio.play('vidraca', { vol: 1.3 }); fx.hit(0.85); fx.shake(1.6); this.rosto = 0.3; await this.aos(0.07, (k) => { dz = -0.2 * (1 - k); }); dz = 0; this.baba(0.02, 0, 0.3); await this.aos(0.3, (k) => { me.z = 0.8 + 0.07 * S(k); }); fx.shake(0.6);
    // a boca escorrega, e a baba fica
    this.sfx('boca', BOCA.x, 1.4, 0.1, 1.4, { ref: 1.6, livre: 1 }); const bafo = audio.play('breath', { pos: { x: BOCA.x, y: 1.4, z: 0.05 }, vol: 1.1, ref: 1, loop: 1, livre: 1, fade: 0.3 }); olho.k = 6; await this.aos(2.1, (k) => { const q = S(k); alvo = ondeBoca(q); olho.y = 1.47 - 0.14 * q; this.baba(0.02 + 0.98 * q, S((k - 0.55) / 0.45) * 0.35, 0.3 + 0.7 * Math.min(1, k * 1.6)); });
    // desencosta, sorri para ele e some correndo
    bafo?.stop(0.2); C.face = 'riso'; C.encara = true; C.toque.solta = 1; C.toque.vai = 5; await this.aos(0.5, (k) => { dz = -0.13 * S(k); alvo = [BOCA.x, BOCA.ate + 0.17 * S(k)]; olho.y = 1.33 + 0.13 * S(k); this.baba(1, 0.35 + 0.25 * k, 1); }); audio.play('risobaixo', { vol: 0.9 }); await this.aos(1.15, (k) => { this.baba(1, 0.6 + 0.4 * k, 1 - 0.25 * k); });
    solta = true; cola?.(); C.toque = null; C.encara = false; C.dy = 0; const g0 = H.groundY(BOCA.x, -0.6, 0); C.y = g0; C.trilha([[3.9, -0.95], [6.4, -1.9], [12.5, -3.4]], { vel: 5.2, anim: 'run', ja: 1, lim: 4 }).catch(() => {}); for (let i = 0; i < 7; i++) this.sfx('grass' + (1 + (i % 4)), 3.6 + i * 0.95, 0, -0.9 - i * 0.25, 1.1 - i * 0.1, { delay: 0.12 + i * 0.2, ref: 3, livre: 1 }); this.fundo((function* () { yield 1.9; C.some(); C.vol = C0; })());
    olho.x = 3.9; olho.k = 3.2; await this.aos(0.75, (k) => { luz.cur = 0.42 * (1 - k); this.baba(1, 1, 0.75 - 0.2 * k); }); this.rosto = 0; this.api.fov(74); audio.play('ofego', { vol: 0.8 }); await this.aos(0.9, (k) => { me.z = 0.87 + 0.25 * S(k); this.baba(1, 1, 0.55 - 0.2 * k); }); this.extras = this.extras.filter((l) => l !== luz && l !== rua); this.forca = null; this.tira('fio'); me.preso = false; this.semSom = false; this.esconde = true; this.E.f.baba = 1; this.salva(); await this.w(2.4);
  },
};

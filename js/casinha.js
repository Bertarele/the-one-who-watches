// A casa de bonecas do quarto de infância: a fachada abre em duas folhas e a base tem uma gavetinha, onde está a chave da oficina.
import * as THREE from 'three';
import { Builder } from './builder.js';
import { CHAVES } from './roteiro.js';

const PI = Math.PI, S = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
const CASA = { x: 15.55, y: 3, z: 6.3, r: 3 }, FOLHA = { x: 0.446, z: 0.284, w: 0.443 }, PUXA = { dx: 0.416, y: 0.455, z: 0.03 }, GAVETA = { y: 0.17, z: 0.256, sai: 0.19 };
const TINTA = '#b3a08a', FRISO = '#7d6b58', VERDE = '#4c5a4a', VIDRO = '#161b21';

// s: -1 esquerda, 1 direita de quem olha. A origem fica na dobradiça
function folha(s) {
  const B = new Builder(), c = -s * FOLHA.w / 2, janela = (x, y, w, h) => { B.box('movel', w + 0.03, h + 0.03, 0.006, x, y, 0.009, '#d8cfbd'); B.box('liso', w, h, 0.004, x, y, 0.0115, VIDRO); B.box('movel', 0.007, h, 0.004, x, y, 0.0135, '#d8cfbd'); B.box('movel', w, 0.007, 0.004, x, y, 0.0135, '#d8cfbd'); for (const q of [-1, 1]) B.box('movel', 0.03, h + 0.024, 0.006, x + q * (w / 2 + 0.033), y, 0.011, VERDE); };
  B.box('movel', FOLHA.w, 0.765, 0.014, c, 0.415, 0, TINTA); for (let i = 0; i < 15; i++) B.box('movel', FOLHA.w - 0.004, 0.004, 0.002, c, 0.375 + i * 0.028, 0.0075, '#9c8a75'); for (const y of [0.345, 0.575]) B.box('movel', FOLHA.w, 0.018, 0.012, c, y, 0.01, FRISO); B.box('movel', 0.022, 0.765, 0.01, -s * 0.011, 0.415, 0.01, FRISO);
  janela(c, 0.69, 0.11, 0.13); janela(c - s * 0.02, 0.462, 0.1, 0.13);
  // o térreo: de um lado a porta, do outro a janela e o canteiro
  for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) { const w = 0.07, px = -s * (0.05 + x * 0.073 + (y % 2) * 0.02); if (Math.abs(px) < FOLHA.w - 0.04) B.box('movel', w, 0.05, 0.004, px, 0.07 + y * 0.057, 0.008, (x + y) % 3 ? '#6b4a40' : '#5d3e36'); }
  if (s > 0) { B.box('movel', 0.16, 0.25, 0.01, c, 0.165, 0.011, '#d8cfbd'); B.box('movel', 0.13, 0.23, 0.006, c, 0.158, 0.017, '#5a2c2a'); for (const [x, y] of [[-0.03, 0.21], [0.03, 0.21], [-0.03, 0.1], [0.03, 0.1]]) B.box('movel', 0.045, 0.085, 0.004, c + x, y, 0.021, '#6b3a36'); B.sph('metal', 0.006, c - 0.05, 0.15, 0.024, '#b08a3e'); } else { janela(c, 0.2, 0.13, 0.12); B.box('movel', 0.17, 0.03, 0.026, c, 0.11, 0.018, '#4a3326'); for (let i = 0; i < 7; i++) B.sph('tecido', 0.011, c - 0.066 + i * 0.022, 0.133, 0.022, i % 2 ? '#7a3a44' : '#5b6b46'); }
  B.cyl('metal', 0.006, 0.006, 0.02, -s * PUXA.dx, PUXA.y, 0.016, '#8a6a30', PI / 2); B.sph('metal', 0.0115, -s * PUXA.dx, PUXA.y, PUXA.z, '#b08a3e'); return B.build();
}
function gaveta() {
  const B = new Builder(), m = '#6f5b4b', d = '#4b3a2f'; B.box('movel', 0.36, 0.135, 0.011, 0, 0, 0, m); B.box('movel', 0.31, 0.088, 0.004, 0, 0, 0.0065, '#7d6857'); B.cyl('metal', 0.005, 0.005, 0.01, 0, 0, 0.01, '#8a6a30', PI / 2); B.sph('metal', 0.0085, 0, 0, 0.0155, '#b08a3e');
  B.box('movel', 0.33, 0.006, 0.23, 0, -0.056, -0.12, d); for (const s of [-1, 1]) B.box('movel', 0.006, 0.1, 0.23, s * 0.162, -0.01, -0.12, d); B.box('tecido', 0.31, 0.003, 0.22, 0, -0.0515, -0.12, '#5c2a30'); return B.build();
}
export function casinha3D() {
  const g = new THREE.Group(), L = [-1, 1].map((s) => { const o = new THREE.Group(); o.add(folha(s)); o.position.set(s * FOLHA.x, 0, FOLHA.z); g.add(o); return o; }), G = gaveta(); g.add(G); g.rotation.y = (CASA.r * PI) / 2;
  const ponto = (o, v, x, y, z) => { o.updateWorldMatrix(true, false); return o.localToWorld(v.set(x, y, z)); };
  const c = { g, abre(k) { L[0].rotation.y = -1.95 * k; L[1].rotation.y = 1.87 * k; }, puxa(k) { G.position.set(0, GAVETA.y, GAVETA.z + GAVETA.sai * k); }, folha: (q, v) => { const s = q === 'E' ? -1 : 1; return ponto(L[s < 0 ? 0 : 1], v, -s * PUXA.dx, PUXA.y, PUXA.z + 0.012); }, puxador: (v) => ponto(G, v, 0, 0.004, 0.026) };
  c.abre(0); c.puxa(0); return c;
}

export const CASINHA = {
  // como ela está: fechada, aberta ou com a gaveta puxada
  montaCasinha() { const { E } = this, tem = E.chaves.includes('oficina'); this.casinha = casinha3D(); this.poe('cen_casinha', this.casinha.g, CASA.x, CASA.y, CASA.z); this.casinha.abre(tem || E.f.casinha ? 1 : 0); this.casinha.puxa(tem || E.f.gavetinha ? 1 : 0); },
  // Ethan se abaixa na frente dela. f faz o movimento com as mãos
  async naCasinha(x, baixo, f) {
    const { me } = this; if (this.emCaca || this.jogando()) { this.api.warn('Agora não. Ela está atrás de você.'); return; } if (me.preso || this.forca || this.plan) return;
    me.preso = true; const olha = (this.forca = { x: 15.24, y: 3.42, z: CASA.z, k: 5 }); await this.levaEu(x, CASA.z, 1); me.crouch = true; me.abaixa = baixo; await this.w(0.45); await f(olha); this.maosEu = null; this.forca = null; me.abaixa = 0; me.preso = false;
  },
  abreCasinha() {
    return this.naCasinha(14.82, 0.22, async () => {
      const { me, casinha: M } = this, mao = (this.maosEu = { k: 0, p: (q, v) => M.folha(q, v) }), x0 = me.x; await this.aos(0.5, (k) => { mao.k = S(k); }); this.sfx('click', 15.2, 3.45, CASA.z, 0.8, { ref: 2, livre: 1, rate: 0.8 }); this.sfx('creak2', 15.2, 3.45, CASA.z, 0.9, { ref: 2, livre: 1, rate: 1.35 });
      await this.aos(1.5, (k) => { M.abre(S(k)); mao.k = 1 - S((k - 0.42) / 0.28); me.x = x0 - 0.26 * S(k / 0.6); }); this.E.f.casinha = 1;
    });
  },
  puxaGavetinha() {
    return this.naCasinha(14.86, 0.36, async (olha) => {
      const { casinha: M } = this; olha.y = 3.17; const mao = (this.maosEu = { k: 0, p: (q, v) => (q === 'D' ? M.puxador(v) : null) }); await this.aos(0.5, (k) => { mao.k = S(k); }); this.sfx('gav_abre', 15.2, 3.17, CASA.z, 0.9, { ref: 2, livre: 1, rate: 1.25 }); /* a chave já está lá dentro e vem junto com a gaveta */ this.chave('oficina', 1).catch(() => {}); const c = this.coisas.get('chave_oficina'), nome = c?.label, leva = (k) => { if (c) c.m.position.x = CHAVES.oficina.x + GAVETA.sai * (1 - k); }; if (c) c.label = null; leva(0); const x0 = this.me.x; await this.aos(0.75, (k) => { M.puxa(S(k)); leva(S(k)); this.me.x = x0 - 0.12 * S(k); }); if (c) c.label = nome; this.sfx('chaves', 15.2, 3.17, CASA.z, 0.5, { ref: 2, livre: 1, rate: 1.2 }); this.E.f.gavetinha = 1; /* larga o puxador e ergue a cabeça para ver o fundo dela */ await this.aos(0.4, (k) => { mao.k = 1 - S(k); this.me.abaixa = 0.36 - 0.3 * S(k); this.me.x = x0 - 0.12 + 0.07 * S(k); olha.x = 15.24 - 0.02 * k; olha.y = 3.17 - 0.06 * k; });
    });
  },
  // capítulo 5: abrir a casinha, puxar a gaveta e só então pegar a chave
  async chaveDaCasinha() {
    const { E } = this; const passo = async (f, y, label, faz) => { if (E.f[f]) return; this.poe('casinha_' + f, null, 15.25, y, CASA.z, label, () => { faz().catch(() => {}); }, { bias: -0.1 }); await this.ate(() => E.f[f]); this.tira('casinha_' + f); };
    await passo('casinha', 3.45, 'Abrir a casinha', () => this.abreCasinha()); await passo('gavetinha', 3.17, 'Abrir a gavetinha', () => this.puxaGavetinha()); await this.chave('oficina', 1);
  },
};

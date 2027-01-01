// Móveis baixados (modelos.js) no lugar dos que eram feitos por código. As medidas de colisão continuam em shared/house.js.
// k.peca(nome, [largura, altura, fundo], x, y, z, giro, cor); fundo e largura nulos seguem a altura.
import { PROPS, R, W, shade, livros, semente, alca, ALCA, gavetaMovel } from './props.js';

const cod = { ...PROPS }, ESC = '#8a7868', VELHA = '#a89a8a';
const PRATELEIRAS = [0.08, 0.4, 0.68, 0.96, 1.28, 1.66]; // alturas das tábuas da estante, no tamanho original (2,06 m)
const estantes = (k, o, cor, d) => { const n = Math.max(1, Math.round(o.w / 1.4)), w = o.w / n; for (let i = 0; i < n; i++) k.peca('estante', [w, o.h, d], -o.w / 2 + (i + 0.5) * w, 0, (d - o.d) / 2, 0, cor); k.box('movel', o.w - 0.06, o.h - 0.1, 0.014, 0, o.h / 2, -o.d / 2 + 0.012, '#2c1c12'); return { n, w, y: PRATELEIRAS.map((v) => (v * o.h) / 2.06 + 0.012) }; };
// o contorno do vidro dentro da moldura do espelho baixado
const ARCO = (w, h) => [[0.073, 0.049], [0.927, 0.049], [0.925, 0.77], [0.875, 0.843], [0.814, 0.882], [0.717, 0.916], [0.538, 0.939], [0.253, 0.908], [0.163, 0.87], [0.097, 0.814], [0.073, 0.755]].map(([x, y]) => [(x - 0.5) * w, (y - 0.5) * h]);
const roupaDeCama = (k, w, d, y, c1, c2, casal) => {
  k.soft('lencol', w, 0.17, d, 0, y - 0.05, 0, '#a39c8a', 0, 0, 0, 12); for (const s of casal ? [-1, 1] : [0]) k.almofada('lencol', casal ? w * 0.44 : 0.58, 0.16, 0.43, s * w * 0.235, y + 0.08, -d / 2 + 0.26, '#b0a996', 0.15, s * 0.05, 0);
  k.soft('lencol', w + 0.06, 0.16, d - 0.62, 0, y - 0.01, 0.3, c1, 0, 0.01, 0, 9); k.soft('lencol', w * 0.55, 0.1, 0.55, w * 0.16, y + 0.08, 0.06, c2, 0.1, 0.45, 0.05, 3);
};

// as gavetas e portas dos móveis baixados são pedaços deles mesmos (tools/gavetas.py). n: o modelo, t: tamanho final, T: tamanho original
const pedaco = (k, n, t, T, id, o) => { const f = t.map((v, i) => v / T[i]), P = (p) => p.map((v, i) => v * f[i]), c = P(o.c), base = { id, so: 1, w: o.w * f[0], h: o.h * f[1], tem: o.tem, puxa: o.pux.map(P), faz: (b) => b.peca(`${n}:${id}`, t) }; if (o.lado) k.abrivel({ ...base, t: 'porta', x: c[0] - (o.lado * base.w) / 2, y: c[1], z: c[2], lado: o.lado, vao: { x0: c[0] - base.w / 2 + 0.02, x1: c[0] + base.w / 2 - 0.02, y: o.piso * f[1], prat: (o.prat || []).map((v) => v * f[1]), z0: -t[2] / 2 + 0.05, z1: c[2] - 0.06 } }); else k.abrivel({ ...base, t: 'gaveta', x: c[0], y: c[1], z: c[2], d: o.d * f[2], sai: 0.25, piso: o.piso * f[1] }); };
const gavetoes = (k, o) => { [[0.3565, 0.256, 0.282], [0.667, 0.256, 0.262], [0.9865, 0.315, 0.272]].forEach(([y, x, z], i) => pedaco(k, 'comoda', [o.w, o.h, o.d + 0.02], [1.201, 1.212, 0.581], 'g' + i, { c: [0, y, 0.25], w: 1, h: 0.256, d: 0.5, piso: y - 0.11, pux: [[-x, y, z], [x, y, z]], tem: 'roupa' })); };
const balcao = (k, o) => {
  const t = [o.w, o.h, o.d + 0.02], T = [1.1947, 1.1819, 0.6166]; for (const [id, s, z] of [['gE', -1, 0.277], ['gD', 1, 0.221]]) pedaco(k, 'balcao', t, T, id, { c: [s * 0.275, 1.022, z], w: 0.51, h: 0.219, d: 0.36, piso: 0.925, pux: [[s * 0.278, 1.05, z + 0.032]], tem: s < 0 ? 'miudezas' : 'papeis' });
  pedaco(k, 'balcao', t, T, 'pE', { c: [-0.283, 0.517, 0.184], w: 0.566, h: 0.726, lado: 1, piso: 0.17, pux: [[-0.03, 0.514, 0.212]], tem: 'roupa' }); pedaco(k, 'balcao', t, T, 'pD', { c: [0.2815, 0.517, 0.184], w: 0.559, h: 0.726, lado: -1, piso: 0.17, pux: [[0.034, 0.514, 0.24]], tem: 'roupa' });
};
const vitrine = (k, o) => {
  const t = [o.w + 0.05, 2.1, o.d + 0.05], T = [2.0218, 2.2351, 0.6698]; for (const [i, x, s] of [[0, -0.69, 1], [1, -0.24, 1], [2, 0.24, -1], [3, 0.69, -1]]) pedaco(k, 'cristaleira', t, T, 'p' + i, { c: [x, 0.488, 0.27], w: i % 3 ? 0.418 : 0.383, h: 0.69, lado: s, piso: 0.106, prat: [0.37, 0.636], pux: [[x + s * 0.155, 0.488, 0.338]], tem: 'louca' });
  for (const [i, x, w, s, p] of [[0, -0.61, 0.568, 1, -0.37], [1, 0, 0.578, -1, -0.241], [2, 0.61, 0.568, -1, 0.369]]) pedaco(k, 'cristaleira', t, T, 'v' + i, { c: [x, 1.63, 0.048], w, h: 0.65, lado: s, piso: 1, pux: [[p, 1.629, 0.108]] });
};

Object.assign(PROPS, {
  sofa(k, o) { k.peca('sofa', [2.2, 1.1, o.d]); },
  poltrona(k, o) { k.peca('poltrona', [o.w, 1.07, o.d]); },
  mesaCozinha(k, o) {
    k.peca('mesa', [o.w, o.h, o.d]); k.cyl('liso', 0.12, 0.08, 0.02, -0.35, o.h + 0.01, 0.15, '#c0b8a2'); k.cyl('liso', 0.12, 0.08, 0.02, 0.5, o.h + 0.01, -0.12, '#c0b8a2'); k.cyl('liso', 0.04, 0.035, 0.1, -0.15, o.h + 0.05, 0.22, '#8f9a92'); k.box('metal', 0.012, 0.004, 0.18, 0.3, o.h + 0.004, -0.1, '#aaaaaa', 0, 0.3);
  },
  cama(k, o) { k.peca('cama', [o.w + 0.06, 1.5, o.d + 0.04]); roupaDeCama(k, o.w - 0.2, o.d - 0.26, 0.5, '#4c5560', '#566070', 1); },
  camaInfantil(k, o) {
    k.peca('camaFerro', [o.w, 1.1, o.d]); roupaDeCama(k, o.w - 0.1, o.d - 0.14, 0.46, '#7d5058', '#8a6068');
    k.sph('tecido', 0.1, -0.28, 0.64, -0.35, '#6a5238'); k.sph('tecido', 0.075, -0.28, 0.79, -0.35, '#6a5238'); for (const s of [-1, 1]) k.sph('tecido', 0.03, -0.28 + s * 0.055, 0.855, -0.35, '#6a5238');
  },
  criado(k, o) {
    k.peca('criado', [o.w + 0.06, o.h, o.d]); gavetaMovel(k, { x: 0, y: o.h * 0.795, z: o.d / 2 - 0.036, w: o.w * 0.82, h: o.h * 0.29, d: o.d - 0.08, c: '#4a2c1a', tem: 'miudezas' }); if (o.abajur) k.lathe('liso', [[0, 0], [0.07, 0], [0.08, 0.05], [0.03, 0.14], [0.012, 0.2]], 0, o.h + 0.015, 0, '#7a6a5a'); else k.box('papelao', 0.13, 0.03, 0.19, 0.05, o.h + 0.016, 0, '#3a2430', 0, 0.3);
  },
  comoda(k, o) {
    k.peca(o.pintada ? 'balcao' : 'comoda', [o.w, o.h, o.d + 0.02]); (o.pintada ? balcao : gavetoes)(k, o); if (o.espelho) { k.peca('espelho', [0.62, 0.92, 0.04], 0, o.h + 0.12, -o.d / 2 + 0.03); k.vidro(ARCO(0.62, 0.92), 0, o.h + 0.12 + 0.46, -o.d / 2 + 0.0225); }
    for (let i = 0; i < 5; i++) k.cyl('liso', R(0.015, 0.03), 0.03, R(0.06, 0.14), R(-0.5, 0.5), o.h + 0.05, R(-0.05, 0.1), ['#4a2c34', '#6a5c3e', '#34424a'][i % 3]);
  },
  espelhoParede(k, o) { k.peca('espelho', [o.w + 0.1, o.h + 0.06, 0.05]); k.vidro(ARCO(o.w + 0.1, o.h + 0.06), 0, (o.h + 0.06) / 2, -0.0095); },
  // fechado por fora. Quem se esconde vê pelas frestas das portas de ripas (World.frestas)
  armario(k, o) { k.peca('armario', [o.w + 0.08, o.h + 0.04, o.d + 0.05], 0, 0, 0.01, 0, o.velho ? '#8c8478' : null); for (const e of [-1, 1]) alca(k, e * ALCA.dx, ALCA.y, 0.01 + (0.3981 * (o.d + 0.05)) / 1.0156, o.velho); },
  estante(k, o) {
    semente(o.seed * 991); const e = estantes(k, o, ESC, 0.42); for (let i = 0; i < e.n; i++) for (const y of e.y) { const x = -o.w / 2 + i * e.w; if (R() < 0.86) livros(k, x + 0.07, x + e.w - 0.07, y, 0.03, 0.24); else { k.cyl('liso', 0.03, 0.07, 0.2, x + e.w * 0.3, y + 0.1, 0.03, '#6a5a50'); k.sph('liso', 0.06, x + e.w * 0.66, y + 0.07, 0.03, '#b0a48c', 1, 1.2, 1); } }
  },
  prateleira(k, o) {
    semente(77); const e = estantes(k, o, VELHA, 0.42); for (const y of e.y) for (let x = -o.w / 2 + 0.14; x < o.w / 2 - 0.12; x += R(0.12, 0.26)) {
      const t = R(), b = ((x + o.w / 2) % e.w); if (t < 0.2 || b < 0.09 || b > e.w - 0.09) continue; if (t < 0.6) { k.cyl('liso', 0.045, 0.045, 0.14, x, y + 0.07, R(-0.06, 0.08), ['#7a5a2a', '#5a2a1a', '#3a4a2a', '#8a7a50'][Math.floor(R(0, 4))]); k.cyl('metal', 0.046, 0.046, 0.02, x, y + 0.15, 0, '#6a6458'); } else if (t < 0.85) k.cyl('metal', 0.05, 0.05, 0.12, x, y + 0.06, R(-0.05, 0.08), ['#8a3a2a', '#9a9a8a', '#4a5a6a'][Math.floor(R(0, 3))]); else k.box('papelao', 0.14, 0.2, 0.12, x, y + 0.1, 0, '#b08a5a');
    }
  },
  cristaleira(k, o) {
    const s = 2.1 / 2.24; k.peca('cristaleira', [o.w + 0.05, 2.1, o.d + 0.05]); vitrine(k, o);
    for (const [i, v] of [0.92, 1.36, 1.6, 1.82].entries()) for (let j = 0; j < 8; j++) { if (R() < 0.25) continue; const x = -o.w / 2 + 0.17 + j * 0.165; if (i % 2) k.cyl('liso', 0.065, 0.065, 0.012, x, v * s + 0.075, -0.1, '#b4ab96', 1.35); else k.cyl('liso', 0.035, 0.025, 0.09, x, v * s + 0.05, -0.03, '#9aa6a2'); }
  },
  mesaJantar(k, o) {
    k.peca('mesaJantar', [o.w, 0.845, o.d + 0.06]); const y = o.h + 0.022;
    /* dois lugares postos, e a louça do chá no meio */ for (const [x, z, g] of [[0.7, -0.3, 0.4], [0.62, 0.3, 2.6], [-0.7, 0.3, 1.2]]) { k.peca('prato', [0.25, 0.022, 0.25], x, y - 0.006, z, g); if (x < 0) continue; k.peca('pires', [0.15, 0.016, 0.15], x - 0.25, y - 0.006, z * 0.8, g); k.peca('xicara', [0.106, 0.068, 0.133], x - 0.25, y + 0.001, z * 0.8, g + 0.8); } k.peca('bule', [0.164, 0.163, 0.268], -0.28, y - 0.006, 0.12, 0.9); k.peca('acucareiro', [0.102, 0.1, 0.142], -0.3, y - 0.006, -0.2, 2.1); k.lathe('metal', [[0, 0], [0.07, 0], [0.02, 0.03], [0.015, 0.22], [0.03, 0.25]], 0, y - 0.008, 0, '#8a7440');
  },
  cadeira(k, o) { if (o.pintada) k.peca('cadeiraPintada', [0.48, 0.96, 0.5]); else k.peca('cadeira', [0.45, 0.97, 0.52]); },
  bancada(k, o) { cod.bancada(k, o); },
  tv(k, o) {
    k.box('movel', o.w, 0.06, o.d, 0, 0.52, 0, W.escura); k.box('movel', o.w, 0.05, o.d, 0, 0.09, 0, W.escura); k.box('movel', o.w - 0.04, 0.4, 0.02, 0, 0.3, -o.d / 2 + 0.02, W.preta); for (const x of [-o.w / 2 + 0.03, 0.2, o.w / 2 - 0.03]) k.box('movel', 0.04, 0.5, o.d, x, 0.27, 0, W.escura);
    livros(k, -0.68, 0.1, 0.12, 0.05, 0.2); k.box('metal', 0.38, 0.09, 0.28, 0.45, 0.17, 0, '#222222'); k.peca('tv', [0.84, 0.64, 0.46], 0, 0.55, -0.01); k.cyl('metal', 0.004, 0.004, 0.6, -0.1, 1.46, -0.05, '#777777', 0, 0, 0.5, 5); k.cyl('metal', 0.004, 0.004, 0.6, 0.12, 1.46, -0.05, '#777777', 0, 0, -0.4, 5);
  },
  relogio(k, o) { k.peca('relogio', [0.58, 2.12, 0.4], 0, 0, 0, 0, '#8a8175'); },
  cadeiraBalanco(k) { k.peca('balanco', [0.66, 1.02, 0.8]); },
});
// portas de ripas do guarda-roupa, vistas só por quem está dentro
// so: 'c' = o corpo do móvel, -1 ou 1 = uma das portas
export const frestas = (k, o, so) => cod[o.t](k, o, so);

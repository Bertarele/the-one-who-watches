// O que está escrito atrás ou embaixo das coisas: só se lê pegando e virando com o mouse (examinar.js).
// Nas três que são de Ashley nesta partida, a marca é dela; nas outras, de quem usou. Atrás dos quadros há recados, e alguns ajudam.
import * as THREE from 'three';
import { plane } from './world.js';
import { lit, canvasTex, grime, noise } from './materials.js';
import { tr, comTexto } from './i18n.js';

const PI = Math.PI, ATRAS = [0, PI, 0], BAIXO = [PI / 2, 0, 0];
// dela: a frase quando o objeto é um dos três de Ashley; outra: nos demais. p: lugar; r: giro; w, h: tamanho; e: estilo; curva: [raio de baixo, raio de cima, abertura] para o que é redondo
export const MARCAS = {
  urso: { dela: 'Da Ash.\nNão empresto.', outra: 'Do primo Léo.\nLavar à mão.', p: [0, 0.092, -0.0695], r: ATRAS, w: 0.078, h: 0.05, e: 'pano' },
  boneca: { dela: 'Ash costurou.\nNove anos.', outra: 'Bazar da igreja.\nMesa 3.', p: [0, 0.052, -0.063], r: [0.36, PI, 0], w: 0.062, h: 0.042, e: 'pano' },
  piao: { dela: 'ASH', outra: 'LÉO', giro: [0, 0, 1.06, 0.02, 0.031, 0], p: [0, -0.0222, 0], h: 0.0215, curva: [0.0207, 0.0343, 1.9], e: 'raspado' },
  bola: { dela: 'ASH\ncamisa 9', outra: 'Time da rua', p: [0, 0.11, 0], bolha: [0.1112, 0.92, 0.5], e: 'papel' },
  musica: { dela: 'Para a Ash dormir.', outra: 'Lembrança do casamento.\n1961', p: [0, 0.034, -0.0562], r: ATRAS, w: 0.13, h: 0.048, e: 'papel' },
  perfume: { dela: 'A Ash passou\nescondido.', outra: 'Da vovó.\nSó aos domingos.', p: [0, 0.031, -0.0212], r: ATRAS, w: 0.046, h: 0.036, e: 'papel' },
  retrato: { dela: 'Foto da Ash com ele.\nEla beija antes\nde dormir.', outra: 'Revelar duas cópias.', giro: [-0.16, 0, 0, 0, 0, 0], p: [0, 0.155, -0.0088], r: ATRAS, w: 0.112, h: 0.05, e: 'papel' },
  relogio: { dela: 'Para a Ash.\nDo vovô.', outra: 'Quarenta anos\nde ferrovia.', p: [0, 0.0012, 0], r: BAIXO, w: 0.056, h: 0.038, e: 'gravado' },
  lupa: { dela: 'Detetive Ash', outra: 'Para ler a bula', p: [0, -0.0004, 0.088], r: [PI / 2, 0, PI / 2], w: 0.082, h: 0.024, e: 'papel' },
  xicara: { dela: 'Xícara da Ash', outra: 'Jogo de seis.\nFaltam cinco.', p: [0, 0.0034, 0], r: BAIXO, w: 0.08, h: 0.046, e: 'tinta' },
  sino: { dela: 'A Ash toca,\na vovó vem.', outra: 'Capela de\nSanto Antônio', p: [0, 0.035, 0], h: 0.03, curva: [0.0418, 0.0336, 1.7], e: 'gravado' },
  geleia: { dela: 'Amora.\nÉ da Ash, não abrir.', outra: 'Figo.\nMarço.', p: [0, 0.037, 0], h: 0.036, curva: [0.0364, 0.0364, 1.6], e: 'papel' },
  ferro: { dela: 'A Ash se queimou\naqui. Seis anos.', outra: 'Não encostar.', p: [0, 0.0001, 0.02], r: BAIXO, w: 0.078, h: 0.05, e: 'gravado' },
  pregadores: { dela: 'A Ash conta até cem\ncom eles.', outra: 'São vinte e quatro.\nDevolver todos.', p: [0, 0.0034, 0], r: BAIXO, w: 0.092, h: 0.05, e: 'papel' },
  escova: { dela: 'Ash.\nCem\nescovadas.', outra: 'Mamãe', p: [0, -0.0003, -0.055], r: BAIXO, w: 0.05, h: 0.036, e: 'raspado' },
  tesoura: { dela: 'A Ash cortou a\nfranja com esta.', outra: 'Só para tecido!', p: [0, 0.0006, 0.05], r: BAIXO, w: 0.064, h: 0.034, e: 'papel' },
  sapatilha: { dela: 'Ash,\nprimeira aula', outra: 'Número 36.\nTrocar.', p: [-0.035, -0.0012, 0.0], r: [PI / 2, 0, PI / 2 + 0.05], w: 0.11, h: 0.04, e: 'tinta' },
  lamparina: { dela: 'A Ash não tem medo\ndo escuro.', outra: 'Querosene novo.', p: [0, -0.0006, 0], r: BAIXO, w: 0.084, h: 0.044, e: 'papel' },
  regador: { dela: 'As flores\nsão da Ash.', outra: 'É do jardim.\nNão levar.', p: [0, 0.0022, 0], r: BAIXO, w: 0.12, h: 0.06, e: 'papel' },
};
// atrás dos quadros, pelo número da arte na planta
export const VERSOS = {
  1: 'Primeira noite na casa.\n\nEle pulou de trás\nda porta.\nEu ri.\n\nEu ri?', 2: 'A vovó só dormia\ncom a música.\n\nEla termina como começa:\na mesma nota,\ntrês vezes.', 3: 'A hora que parou\nabre o que\na vovó fechou.', 4: 'Presente do Ryan,\no irmão do Ethan.\n\nA moldura vale mais\nque a pintura.',
  5: 'A vovó dizia:\n\nesconderijo bom\né o que você\nsó usa uma vez.', 6: 'Ele prometeu\nque ia parar.\n\nMarço.', 7: 'O nome inteiro\né para quando eu apronto.\n\nO curto é para quem\neu perdoo.', 8: 'A casinha tem gaveta.\n\nA vovó nunca soube.',
  9: 'Três sustos.\nTrês risadas.\n\nFaz a conta direito.', 10: 'A chave do sótão\nnunca dorme\ndentro de casa.', 11: 'Encosta o ouvido\nna parede.\n\nÀs vezes\nela anda.',
};

const COR = { pano: '#2a2018', papel: '#2b2119', tinta: '#15121a', gravado: '#1c130a', raspado: '#e2cfa6', costas: '#170f09' };
// atrás do quadro as linhas se quebram onde a letra pode ficar maior
function reparte(g, t, W, Hh) {
  const ps = t.split('\n\n').map((p) => p.split(/\s+/)); g.font = '100px Reenie, cursive'; let b = null; for (let m = 260; m < 1500; m += 40) {
    const ls = []; ps.forEach((p, i) => { if (i) ls.push(''); let a = ''; for (const w of p) { const n = a ? a + ' ' + w : w; if (a && g.measureText(n).width > m) { ls.push(a); a = w; } else a = n; } ls.push(a); });
    const px = Math.min((W * 100) / Math.max(...ls.map((l) => g.measureText(l).width)), (Hh / ls.length) * 1.1); if (!b || px > b.px + 0.5) b = { px, ls }; } return b.ls; }
// o texto sempre cabe: a letra diminui até a linha mais longa e a altura caberem
function pinta(g, W, Hh, t, e, s) {
  const ls = e === 'costas' ? reparte(g, tr(t), W * 0.8, Hh * 0.72) : tr(t).split('\n'), liso = e === 'tinta' || e === 'gravado' || e === 'raspado', m = Math.min(W, Hh); if (liso) g.clearRect(0, 0, W, Hh); else {
    g.fillStyle = e === 'pano' ? '#d9cdb0' : e === 'costas' ? '#6e5638' : '#d6c69c'; g.fillRect(0, 0, W, Hh); const q = W * Hh / 900; for (let i = 0; i < q; i++) { g.fillStyle = `rgba(${i % 3 ? '60,40,20' : '255,240,210'},.07)`; g.fillRect(noise(i * 0.713, 0.3, 64) * W * 1.4 - W * 0.2, noise(0.2, i * 0.517, 64) * Hh * 1.4 - Hh * 0.2, e === 'costas' ? 26 : 9, 1.6); }
    if (e === 'pano') { g.strokeStyle = '#7c2f28'; g.lineWidth = m * 0.016; g.setLineDash([m * 0.06, m * 0.045]); g.strokeRect(m * 0.05, m * 0.05, W - m * 0.1, Hh - m * 0.1); g.setLineDash([]); } else if (e === 'costas') { /* a madeira da moldura em volta do papel grampeado */ const b = m * 0.075; for (const [x, y, w, h, d] of [[0, 0, W, b, 0], [0, Hh - b, W, b, 0], [0, 0, b, Hh, 1], [W - b, 0, b, Hh, 1]]) { g.fillStyle = '#3a2817'; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(255,214,160,.05)'; for (let i = 0; i < 9; i++) { const q = noise(i * 0.43, d + 0.2, 32) * b; if (d) g.fillRect(x + q, 0, 1.5, Hh); else g.fillRect(0, y + q, W, 1.5); } } g.strokeStyle = 'rgba(12,7,3,.75)'; g.lineWidth = 5; g.strokeRect(b, b, W - 2 * b, Hh - 2 * b); g.fillStyle = '#a3a5a8'; for (let i = 0; i < 6; i++) for (const y of [b * 0.9, Hh - b * 1.04]) g.fillRect(b * 1.6 + ((W - b * 4) * i) / 5, y, 22, 4); }
  }
  const px0 = (Hh * (e === 'costas' ? 0.72 : 0.86)) / ls.length; let px = Math.min(px0 * 1.3, Hh * 0.66); g.font = `${px}px Reenie, cursive`; const largo = Math.max(...ls.map((l) => g.measureText(l).width)), cabe = W * (liso ? 0.97 : e === 'costas' ? 0.8 : 0.91); if (largo > cabe) px *= cabe / largo; g.font = `${px}px Reenie, cursive`; const lh = Math.min(px0, px * 1.02); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  ls.forEach((l, i) => { g.save(); g.translate(W / 2 + (noise(i * 0.7, s, 32) - 0.5) * px * 0.3, Hh / 2 + (i - (ls.length - 1) / 2) * lh); g.rotate((noise(i * 0.9, s + 0.4, 32) - 0.5) * 0.05); if (e === 'gravado') { g.strokeStyle = g.fillStyle = 'rgba(255,236,190,.35)'; g.lineWidth = px * 0.035; g.strokeText(l, px * 0.02, px * 0.028); } g.fillStyle = g.strokeStyle = COR[e]; g.lineWidth = px * (e === 'gravado' ? 0.06 : 0.05); g.strokeText(l, 0, 0); g.fillText(l, 0, 0); g.restore(); });
  if (!liso) grime(g, W, Hh, 0.22, s);
}
const tex = (t, e, w, h, s) => { const k = e === 'costas' ? 900 : 640, W = w >= h ? k : Math.round((k * w) / h), Hh = w >= h ? Math.round((k * h) / w) : k; return canvasTex(W, Hh, (g) => pinta(g, W, Hh, t, e, s)); };
// um pouco de luz própria, para dar para ler no escuro da casa. luz(k) sobe enquanto ele olha
function folha(t, e, w, h, s, geo) { const faz = () => tex(t, e, w, h, s), m = comTexto(plane(faz(), w, h, { alpha: 1, r: 0.9 }), faz); if (geo) { m.geometry.dispose(); m.geometry = geo; } m.material.emissive = new THREE.Color(0, 0, 0); m.material.emissiveMap = m.material.map; m.castShadow = m.receiveShadow = false; m.userData.marca = t; return m; }

// prega a marca no modelo. Devolve { m, n: para onde ela está virada, no espaço do modelo, t }
export function marca(modelo, o, dela) {
  const q = MARCAS[o]; if (!q) return null; const t = dela ? q.dela : q.outra, s = o.length * 0.37 + o.charCodeAt(1) * 0.01; let geo = null, { w, h } = q;
  if (q.curva) { const [b, c, a] = q.curva; w = ((b + c) / 2) * a; geo = new THREE.CylinderGeometry(c + 0.0005, b + 0.0005, h, 24, 1, true, PI - a / 2, a); } else if (q.bolha) { const [r, a, b] = q.bolha; w = r * a; h = r * b; geo = new THREE.SphereGeometry(r, 24, 14, -PI / 2 - a / 2 + PI, a, PI / 2 - b / 2, b); geo.rotateY(PI); }
  const m = folha(t, q.e, w, h, s, geo), g = new THREE.Group(); m.position.set(...q.p); if (q.r) m.rotation.set(...q.r); if (q.giro) { g.rotation.set(...q.giro.slice(0, 3)); g.position.set(...q.giro.slice(3)); } g.add(m); modelo.add(g);
  g.updateMatrix(); m.updateMatrix(); const n = new THREE.Vector3(0, 0, geo ? -1 : 1).transformDirection(new THREE.Matrix4().multiplyMatrices(g.matrix, m.matrix)); return { m, n, t };
}
// o que fica na parede quando o quadro sai: o papel mais claro, a poeira em volta e o prego
let pe; export function rastro(q, mundo) {
  pe ||= canvasTex(160, 200, (g, W, Hh) => { g.clearRect(0, 0, W, Hh); g.filter = 'blur(3px)'; g.strokeStyle = 'rgba(16,10,6,.5)'; g.lineWidth = 7; g.strokeRect(14, 14, W - 28, Hh - 28); g.filter = 'none'; g.fillStyle = 'rgba(255,238,205,.13)'; g.fillRect(16, 16, W - 32, Hh - 32); });
  const g = new THREE.Group(), p = plane(pe, q.w * 1.12, q.h * 1.1, { alpha: 1, r: 0.95 }), n = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.02, 8), lit(new THREE.MeshStandardMaterial({ color: '#6d6a66', roughness: 0.4, metalness: 0.6 }))); p.position.z = -0.006; n.rotation.x = PI / 2 - 0.25; n.position.set(0, q.h * 0.34, 0.004); g.add(p, n); g.position.copy(q.g.position); g.rotation.y = q.g.rotation.y; mundo.add(g); return g;
}
// o verso de um quadro: papel pardo grampeado na moldura, com o arame e o recado
export function verso(q, arte, w, h) {
  const t = VERSOS[arte]; if (!t) return null; const g = new THREE.Group(), p = folha(t, 'costas', w - 0.016, h - 0.016, arte * 0.31), fio = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(-w * 0.4, h * 0.3, -0.004), new THREE.Vector3(0, h * 0.37, -0.012), new THREE.Vector3(w * 0.4, h * 0.3, -0.004)), 16, 0.0014, 5), lit(new THREE.MeshStandardMaterial({ color: '#8b8f96', roughness: 0.4, metalness: 0.7 })));
  p.rotation.y = PI; p.position.z = -0.001; p.material.transparent = false; p.material.depthWrite = true; g.add(p, fio); q.g.add(g); return { m: p, n: new THREE.Vector3(0, 0, -1), t, g };
}

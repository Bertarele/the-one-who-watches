// O que cada cômodo guarda para ser visto de perto: o caderno e as fotos de Ethan, os desenhos de Ashley, o molde e o diário da avó,
// a planta das passagens do avô e a passagem só de ida. Cada função devolve um canvas pronto para api.folha.
import * as H from '../shared/house.js';
import { noise, grime } from './materials.js';
import { tr } from './i18n.js';

const PI = Math.PI, N = (i, s) => noise(i * 0.713 + 0.11, s * 0.37 + 0.2, 64);
const tela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.lineCap = g.lineJoin = 'round'; return [c, g]; };
const mao = (g, px) => { g.font = `${px}px Reenie, cursive`; };
// escreve à mão, quebrando a linha onde não cabe mais. Devolve onde parou
function escreve(g, t, x, y, larg, px, o = {}) {
  const lh = (o.lh || 0.92) * px; mao(g, px); g.fillStyle = o.cor || '#1c1814'; let i = 0; for (const p of tr(t).split('\n')) {
    let a = ''; const solta = () => { g.save(); g.translate(x + (N(i, 3) - 0.5) * px * 0.16, y); g.rotate((N(i, 7) - 0.5) * (o.torto ?? 0.02)); g.fillText(a, 0, 0); if (o.forte) g.fillText(a, 0.9, 0.5); g.restore(); y += lh; i++; a = ''; };
    for (const w of p.split(/\s+/)) { const n = a ? a + ' ' + w : w; if (a && g.measureText(n).width > larg) { solta(); a = w; } else a = n; } solta();
  }
  return y;
}
function papel(g, W, Hh, cor, sujo, s) {
  g.fillStyle = cor; g.fillRect(0, 0, W, Hh); for (let i = 0; i < (W * Hh) / 2600; i++) { g.fillStyle = i % 2 ? 'rgba(80,54,20,.05)' : 'rgba(255,250,230,.06)'; g.fillRect(N(i, s) * W * 1.3 - W * 0.15, N(i + 900, s + 1) * Hh * 1.3 - Hh * 0.15, 22 * N(i, s + 2), 1.4); }
  const q = g.createRadialGradient(W / 2, Hh / 2, Math.min(W, Hh) * 0.3, W / 2, Hh / 2, Math.hypot(W, Hh) * 0.56); q.addColorStop(0, 'rgba(70,40,10,0)'); q.addColorStop(1, `rgba(60,34,10,${sujo})`); g.fillStyle = q; g.fillRect(0, 0, W, Hh);
}
// traço de giz de cera: várias passadas que não coincidem
function cera(g, pts, cor, w, s = 1) { g.strokeStyle = cor; for (let v = 0; v < 3; v++) { g.globalAlpha = [0.85, 0.5, 0.35][v]; g.lineWidth = w * [1, 0.6, 1.5][v]; g.beginPath(); pts.forEach(([x, y], i) => { const a = x + (N(i + v * 31, s) - 0.5) * w * 1.1, b = y + (N(i + v * 17, s + 4) - 0.5) * w * 1.1; if (i) g.lineTo(a, b); else g.moveTo(a, b); }); g.stroke(); } g.globalAlpha = 1; }
const roda = (x, y, r, k = 1, n = 26) => Array.from({ length: n + 2 }, (_, i) => [x + Math.cos((i / n) * 2 * PI - 1.4) * r, y + Math.sin((i / n) * 2 * PI - 1.4) * r * k]);
function pinta(g, x, y, w, h, cor, e = 11, s = 1) { const p = []; for (let i = 0; i <= w / e; i++) p.push([x + i * e + N(i, s) * 5, i % 2 ? y + N(i, s + 1) * 9 : y + h - N(i, s + 2) * 9]); cera(g, p, cor, 7, s); }

// ------------------------------------------------------------ o escritório de Ethan
export function polaroid(img, legenda = '', cor = '#23262e') {
  const [c, g] = tela(440, 530); papel(g, 440, 530, '#e6e1d2', 0.22, 4); g.fillStyle = '#0c0c0e'; g.fillRect(34, 34, 372, 372); if (img) { g.save(); g.filter = 'contrast(1.08) saturate(.78) sepia(.16)'; g.drawImage(img, 34, 34, 372, 372); g.restore(); }
  const b = g.createLinearGradient(34, 34, 406, 406); b.addColorStop(0, 'rgba(255,240,210,.16)'); b.addColorStop(0.4, 'rgba(255,240,210,0)'); b.addColorStop(1, 'rgba(0,0,0,.18)'); g.fillStyle = b; g.fillRect(34, 34, 372, 372); g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 2; g.strokeRect(34, 34, 372, 372);
  let px = 66; mao(g, px); const t = tr(legenda), w = g.measureText(t).width; if (w > 376) { px *= 376 / w; mao(g, px); } g.fillStyle = cor; g.textAlign = 'center'; g.fillText(t, 220, 480); return c;
}
// o quadro de cortiça com as fotos. A última é a dele
export function mural(fotos) {
  const [c, g] = tela(1500, 1000); g.fillStyle = '#9a6f43'; g.fillRect(0, 0, 1500, 1000); for (let i = 0; i < 9000; i++) { g.fillStyle = ['#7e5631', '#b58a59', '#6b4526', '#c19a68'][i % 4]; g.globalAlpha = 0.45; g.fillRect(N(i, 2) * 1900 - 200, N(i + 77, 5) * 1400 - 200, 3 + N(i, 9) * 9, 2 + N(i, 11) * 5); } g.globalAlpha = 1;
  const L = [[170, 90], [590, 60], [1010, 95], [150, 540], [585, 560], [1030, 530]]; fotos.slice(0, 6).forEach((f, i) => { if (!f) return; g.save(); const [x, y] = L[i]; g.translate(x + 160, y + 20); g.rotate((N(i, 13) - 0.5) * 0.17); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 22; g.shadowOffsetY = 12; g.drawImage(f, -160, -20, 320, 385); g.shadowColor = 'transparent'; g.fillStyle = ['#a8231c', '#c9a53a', '#2f5f8a'][i % 3]; g.beginPath(); g.arc(0, 0, 11, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(-3, -4, 3.4, 0, 7); g.fill(); g.restore(); });
  const b = 34; for (const [x, y, w, h, v] of [[0, 0, 1500, b, 0], [0, 1000 - b, 1500, b, 0], [0, 0, b, 1000, 1], [1500 - b, 0, b, 1000, 1]]) { const q = v ? g.createLinearGradient(x, 0, x + w, 0) : g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, '#5a3b22'); q.addColorStop(0.5, '#4a2f1a'); q.addColorStop(1, '#2c1b0e'); g.fillStyle = q; g.fillRect(x, y, w, h); } grime(g, 1500, 1000, 0.3, 0.3); return c;
}
export function caderno() {
  const W = 960, Hh = 1240, [c, g] = tela(W, Hh); papel(g, W, Hh, '#ddd6c0', 0.3, 7); g.strokeStyle = 'rgba(70,100,150,.26)'; g.lineWidth = 2; for (let y = 210; y < Hh - 30; y += 62) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } g.strokeStyle = 'rgba(170,60,50,.34)'; g.beginPath(); g.moveTo(132, 0); g.lineTo(132, Hh); g.stroke();
  for (let y = 46; y < Hh; y += 66) { g.fillStyle = 'rgba(20,14,8,.85)'; g.beginPath(); g.arc(46, y, 13, 0, 7); g.fill(); g.strokeStyle = '#8d8f92'; g.lineWidth = 7; g.beginPath(); g.arc(20, y - 8, 30, -0.5, 1.3); g.stroke(); }
  const azul = '#20304f'; escreve(g, 'Caderno de sustos', 170, 132, 760, 106, { cor: azul, forte: 1 }); let y = 268; for (const t of ['31. Atrás da porta. Nota 6.', '32. Dentro do box. Nota 8.', '33. Embaixo da cama. Nota 9. Ela chorou, mas depois riu.', '34. Armário do corredor. Hoje!', '35. Escova de dente. Nota 10.', '36. Porão, no escuro. RECORDE.']) y = escreve(g, t, 160, y, 760, 66, { cor: azul, lh: 0.94 }) + 2;
  g.strokeStyle = azul; g.lineWidth = 4; g.beginPath(); g.moveTo(700, y - 50); g.lineTo(890, y - 58); g.stroke(); escreve(g, 'Agora eu também tenho um caderno.\n1. Você.', 168, y + 92, 740, 88, { cor: '#8c1610', forte: 1, torto: 0.05, lh: 1 }); grime(g, W, Hh, 0.24, 0.6); return c;
}

// ------------------------------------------------------------ o quarto de criança
// figura de giz: cabeça, vestido, braços e pernas. alto: o tamanho
function boneco(g, x, y, k, cor, o = {}) {
  const e = 9 * (o.g || 1); cera(g, roda(x, y, 34 * k), cor, e, x); if (o.vestido) { cera(g, [[x - 8 * k, y + 36 * k], [x - 52 * k, y + 150 * k], [x + 52 * k, y + 150 * k], [x + 8 * k, y + 36 * k]], o.vestido, e, x + 1); pinta(g, x - 32 * k, y + 88 * k, 64 * k, 54 * k, o.vestido, 10, x); } else cera(g, [[x, y + 36 * k], [x, y + 150 * k]], cor, e, x);
  const b = o.braco || 0; cera(g, [[x - 14 * k, y + 64 * k], [x - 66 * k, y + (100 - b) * k]], cor, e, x + 2); cera(g, [[x + 14 * k, y + 64 * k], [x + 66 * k, y + (100 - (o.braco2 ?? b)) * k]], cor, e, x + 3); for (const s of [-1, 1]) cera(g, [[x + s * 18 * k, y + 150 * k], [x + s * 24 * k, y + 214 * k], [x + s * 42 * k, y + 216 * k]], cor, e, x + 4 + s);
  if (o.cabelo) for (let i = 0; i < 11; i++) cera(g, [[x - 34 * k + i * 6.8 * k, y - 22 * k - Math.sin((i / 10) * PI) * 16 * k], [x - 46 * k + i * 9.2 * k, y + (o.longo || 20) * k * (Math.abs(i - 5) > 2 ? 1 : 0.1)]], o.cabelo, e * 0.9, i);
  g.fillStyle = cor; for (const s of [-1, 1]) { g.beginPath(); g.arc(x + s * 12 * k, y - 5 * k, (o.olho || 4.5) * k, 0, 7); g.fill(); } const r = o.riso ?? 0.4; cera(g, Array.from({ length: 9 }, (_, i) => [x + (i / 4 - 1) * 20 * k * (r > 1 ? 1.35 : 1), y + (12 + r * 12 * (1 - (i / 4 - 1) ** 2)) * k]), o.boca || '#8c1c18', e * 0.7, x + 9);
}
export function desenho(i) {
  const W = 1280, Hh = 930, [c, g] = tela(W, Hh); papel(g, W, Hh, '#dcd3ba', 0.3, 20 + i); const nome = (t, x = 90, y = 850, l = 1120) => escreve(g, t, x, y, l, 96, { cor: '#2a2340', forte: 1, torto: 0.05 });
  if (i === 0) { // ela e a avó
    for (let k = 0; k < 15; k++) { const a = k * 0.42; cera(g, [[1100 + Math.cos(a) * 84, 140 + Math.sin(a) * 84], [1100 + Math.cos(a) * 132, 140 + Math.sin(a) * 132]], '#d8a21c', 10, k); } cera(g, roda(1100, 140, 66), '#d8a21c', 12); pinta(g, 1054, 96, 94, 90, '#d8a21c', 12, 3);
    cera(g, [[110, 640], [110, 330], [300, 190], [490, 330], [490, 640], [110, 640]], '#7a4a2c', 11, 5); cera(g, [[110, 330], [490, 330]], '#9c2f26', 11, 6); cera(g, [[260, 640], [260, 500], [345, 500], [345, 640]], '#33537d', 10, 7); for (const x of [150, 385]) cera(g, [[x, 390], [x + 66, 390], [x + 66, 456], [x, 456], [x, 390], [x + 33, 390], [x + 33, 456]], '#33537d', 8, x);
    for (let k = 0; k < 34; k++) cera(g, [[40 + k * 36, 720], [50 + k * 36, 672 + N(k, 2) * 26]], '#3f7a3a', 9, k); boneco(g, 690, 420, 1.28, '#5d4632', { vestido: '#5c7c9c', cabelo: '#a9a49a', longo: 8 }); boneco(g, 930, 500, 0.92, '#5d4632', { vestido: '#c9566a', cabelo: '#4a2a1a', longo: 62, braco: 40, riso: 1 }); nome('eu e a vovó');
  } else if (i === 1) { // alguém na grade
    cera(g, [[60, 690], [1220, 690]], '#6a5a48', 9, 2); cera(g, [[110, 690], [110, 470], [420, 470], [420, 690]], '#7a4a2c', 11, 3); pinta(g, 120, 520, 292, 110, '#7f9cc0', 13, 4); cera(g, [[120, 520], [410, 520]], '#7f9cc0', 10, 5); boneco(g, 640, 430, 0.95, '#5d4632', { vestido: '#c9566a', cabelo: '#4a2a1a', longo: 62, braco: 10, braco2: 120, riso: 1 });
    g.fillStyle = '#16130f'; g.fillRect(820, 110, 350, 210); pinta(g, 826, 116, 340, 200, '#16130f', 9, 8); for (let k = 0; k <= 5; k++) cera(g, [[820, 110 + k * 42], [1170, 110 + k * 42]], '#8a8378', 8, k); cera(g, [[820, 110], [820, 320], [1170, 320], [1170, 110]], '#8a8378', 11, 9);
    for (const x of [930, 1060]) { g.fillStyle = '#ece6d2'; g.beginPath(); g.ellipse(x, 196, 34, 24, 0, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(x - 9, 200, 11, 0, 7); g.fill(); } cera(g, Array.from({ length: 13 }, (_, k) => [890 + k * 17.5, 240 + Math.sin((k / 12) * PI) * 44]), '#ece6d2', 9, 12); nome('minha amiga mora na parede');
  } else { // a outra no lugar dela
    cera(g, [[60, 700], [1220, 700]], '#6a5a48', 9, 2); cera(g, [[100, 690], [100, 500], [430, 500], [430, 690]], '#7a4a2c', 13, 3); boneco(g, 262, 585, 0.42, '#5d4632', { vestido: '#c9566a', cabelo: '#4a2a1a', longo: 50, riso: -0.6, g: 0.8 }); boneco(g, 700, 210, 2.05, '#15110f', { vestido: '#15110f', cabelo: '#15110f', longo: 92, riso: 1.9, olho: 6, boca: '#a81d16', g: 1.3 }); boneco(g, 1060, 390, 1.24, '#4a3c2e', { braco: 130, riso: 0.9 });
    for (const [x, y] of [[950, 320], [1170, 330], [1010, 290]]) cera(g, [[x, y], [x + (x - 1060) * 0.4, y - 46]], '#c77a1e', 9, x); nome('ela leva os sustos por mim');
  }
  for (const [x, a] of [[W / 2 - 70, -0.05]]) { g.save(); g.translate(x, -6); g.rotate(a); g.fillStyle = 'rgba(226,214,170,.72)'; g.fillRect(0, 0, 150, 44); g.restore(); } grime(g, W, Hh, 0.3, 0.2 + i * 0.3); return c;
}

// ------------------------------------------------------------ o ateliê da avó
export function molde() {
  const W = 1280, Hh = 930, [c, g] = tela(W, Hh); papel(g, W, Hh, '#b58f5e', 0.36, 31); g.strokeStyle = 'rgba(60,36,14,.16)'; g.lineWidth = 2; for (const x of [420, 850]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, Hh); g.stroke(); } g.beginPath(); g.moveTo(0, 470); g.lineTo(W, 470); g.stroke();
  const vest = (x, y, s) => [[-46, 0], [-16, 26], [16, 26], [46, 0], [104, 44], [82, 96], [56, 78], [62, 190], [132, 440], [-132, 440], [-62, 190], [-56, 78], [-82, 96], [-104, 44], [-46, 0]].map(([a, b]) => [x + a * s, y + b * s]);
  for (const x of [330, 950]) { const p = vest(x, 96, 1.16), q = vest(x, 84, 1.24); g.strokeStyle = '#2b1c10'; g.lineWidth = 4; g.beginPath(); p.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.stroke(); g.setLineDash([14, 11]); g.lineWidth = 2.6; g.beginPath(); q.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.stroke(); g.setLineDash([]); g.fillStyle = '#3a2614'; g.textAlign = 'center'; mao(g, 54); g.fillText('132 cm', x, 420); g.textAlign = 'left'; g.beginPath(); g.moveTo(x, 200); g.lineTo(x, 560); g.lineWidth = 2; g.strokeStyle = 'rgba(43,28,16,.5)'; g.stroke(); }
  escreve(g, 'O vestido da Ash', 170, 730, 480, 88, { cor: '#2a1a10', forte: 1 }); escreve(g, 'O da outra. Igual, para ela parar de pedir o da menina.', 700, 730, 510, 76, { cor: '#2a1a10', forte: 1 }); for (let i = 0; i < 9; i++) { const x = 80 + N(i, 5) * W * 0.9, y = 40 + N(i, 8) * 560; g.strokeStyle = '#c9ccd0'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 26, y + 20); g.stroke(); g.fillStyle = '#b3282a'; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); } grime(g, W, Hh, 0.34, 0.45); return c;
}

// ------------------------------------------------------------ a mala dela, na garagem
export function passagem() {
  const W = 1240, Hh = 820, [c, g] = tela(W, Hh); g.save(); g.translate(60, 110); g.rotate(-0.03); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 30; g.shadowOffsetY = 16; g.fillStyle = '#cfd6c9'; g.fillRect(0, 0, 1040, 470); g.shadowColor = 'transparent'; g.beginPath(); g.rect(0, 0, 1040, 470); g.clip(); papel(g, 1040, 470, '#cbd3c6', 0.24, 41); g.fillStyle = '#3d6a57'; g.fillRect(0, 0, 1040, 92); g.fillStyle = '#e6ebe0'; g.font = '600 46px Barlow, sans-serif'; g.fillText(tr('PASSAGEM RODOVIÁRIA'), 40, 62);
  const campo = (r, v, x, y) => { g.fillStyle = '#55645a'; g.font = '24px Barlow, sans-serif'; g.fillText(tr(r), x, y); g.fillStyle = '#17201b'; g.font = '600 46px Barlow, sans-serif'; g.fillText(tr(v), x, y + 50); }; campo('Passageiro', 'ASHLEY', 40, 146); campo('Trecho', 'SÓ IDA', 480, 146); campo('Data', 'SEXTA', 40, 262); campo('Saída', '23:40', 300, 262); campo('Poltrona', '13', 560, 262); g.strokeStyle = 'rgba(30,50,40,.5)'; g.lineWidth = 3; g.setLineDash([10, 10]); g.beginPath(); g.moveTo(780, 92); g.lineTo(780, 470); g.stroke(); g.setLineDash([]);
  for (let i = 0, x = 830; x < 1000; i++) { const w = 3 + Math.floor(N(i, 6) * 9); g.fillStyle = '#17201b'; g.fillRect(x, 130, w, 290); x += w + 3 + Math.floor(N(i, 9) * 8); } g.fillStyle = '#17201b'; g.font = '30px Barlow, sans-serif'; g.fillText(tr('1 adulto'), 40, 430); grime(g, 1040, 470, 0.2, 0.7); g.restore();
  g.save(); g.translate(610, 380); g.rotate(0.07); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 20; g.shadowOffsetY = 10; g.fillStyle = '#cf8f96'; g.fillRect(0, 0, 400, 400); g.shadowColor = 'transparent'; g.fillStyle = '#bb777f'; g.fillRect(0, 0, 400, 56); const q = g.createLinearGradient(0, 290, 0, 400); q.addColorStop(0, 'rgba(255,230,230,0)'); q.addColorStop(0.7, 'rgba(255,235,232,.34)'); q.addColorStop(1, 'rgba(120,50,60,.4)'); g.fillStyle = q; g.fillRect(0, 56, 400, 344); escreve(g, 'Depois do filme eu conto pra ele.', 34, 158, 340, 88, { cor: '#1f1713', forte: 1, lh: 0.9 }); g.restore(); return c;
}

// ------------------------------------------------------------ a planta das passagens, na oficina
export function planta() {
  const W = 1560, Hh = 1040, [c, g] = tela(W, Hh); papel(g, W, Hh, '#1d3f66', 0.42, 51); g.strokeStyle = 'rgba(200,220,240,.1)'; g.lineWidth = 1; for (let x = 0; x < W; x += 26) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, Hh); g.stroke(); } for (let y = 0; y < Hh; y += 26) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  const E = 22.6, ox = [212, 838], oy = 250, lugar = (l, x, z) => [ox[l] + (x - (l ? 0 : 0)) * E, oy + z * E * 1.5]; g.textAlign = 'center';
  for (const l of [0, 1]) {
    g.fillStyle = '#d6e4f0'; g.font = '600 34px Barlow, sans-serif'; g.fillText(tr(l ? 'ANDAR DE CIMA' : 'TÉRREO'), ox[l] + 8 * E + (l ? 60 : 0), oy - 46); for (const r of H.ROOMS) { if (r.l !== l || r.fora || r.z0 < 0 || r.z1 > 13) continue; const [x0, y0] = lugar(l, r.x0, r.z0), [x1, y1] = lugar(l, r.x1, r.z1); g.strokeStyle = '#d6e4f0'; g.lineWidth = 3.4; g.strokeRect(x0, y0, x1 - x0, y1 - y0); }
    const d = H.DUTOS.filter((q) => q.l === l).map((q) => [...lugar(l, q.x, q.z), q]), sobra = d.slice(1), rota = [d[0]]; while (sobra.length) { const u = rota.at(-1); sobra.sort((a, b) => Math.hypot(a[0] - u[0], a[1] - u[1]) - Math.hypot(b[0] - u[0], b[1] - u[1])); rota.push(sobra.shift()); } g.strokeStyle = '#e08a78'; g.lineWidth = 6; g.setLineDash([17, 11]); g.beginPath(); rota.forEach(([x, y], i) => (i ? (g.lineTo(x, rota[i - 1][1]), g.lineTo(x, y)) : g.moveTo(x, y))); g.stroke(); g.setLineDash([]); for (const [x, y] of d) { g.fillStyle = '#1d3f66'; g.strokeStyle = '#e08a78'; g.lineWidth = 5; g.beginPath(); g.rect(x - 11, y - 11, 22, 22); g.fill(); g.stroke(); }
  }
  g.textAlign = 'left'; g.fillStyle = '#d6e4f0'; g.font = '600 40px Barlow, sans-serif'; g.fillText(tr('PASSAGENS DE SERVIÇO DENTRO DAS PAREDES'), 70, 92); g.font = '28px Barlow, sans-serif'; g.fillText(tr('Largura: 50 cm. Altura: 60 cm.'), 70, 136); g.strokeStyle = '#d6e4f0'; g.lineWidth = 3; g.strokeRect(28, 28, W - 56, Hh - 56);
  escreve(g, 'Uma criança passa.', 84, 800, 500, 78, { cor: '#dfe8f0' }); escreve(g, 'Uma mulher também.\nDe qualquer quarto pra qualquer quarto.', 600, 790, 900, 92, { cor: '#e4502f', forte: 1, torto: 0.05, lh: 0.96 }); grime(g, W, Hh, 0.34, 0.15); return c;
}

// ------------------------------------------------------------ o diário da avó, na biblioteca
const DIARIO = ['Ela tinha nove anos.\n\nO primo pulou de trás do relógio e ela gritou até perder a voz.\n\nEram onze e quarenta. O relógio parou junto. Nunca mais dei corda.', 'Ela acordou rindo.\n\nNão era a risada dela. Anda por dentro da parede, come escondido e só me chama de vó quando quer alguma coisa.\n\nOntem pediu um vestido.', 'O tabuleiro pediu três coisas que a minha neta amava. A outra dormiu, e a menina voltou.\n\nMas não foi embora. Está só esperando outra noite.\n\nSão sempre três sustos.'];
export const diario = () => DIARIO.map((t, i) => {
  const W = 940, Hh = 1220, [c, g] = tela(W, Hh); papel(g, W, Hh, '#d2c29a', 0.44, 61 + i); const q = g.createLinearGradient(i % 2 ? W : 0, 0, i % 2 ? W - 130 : 130, 0); q.addColorStop(0, 'rgba(40,22,8,.55)'); q.addColorStop(1, 'rgba(40,22,8,0)'); g.fillStyle = q; g.fillRect(0, 0, W, Hh); g.strokeStyle = 'rgba(90,60,30,.18)'; g.lineWidth = 2; for (let y = 176; y < Hh - 60; y += 74) { g.beginPath(); g.moveTo(90, y); g.lineTo(W - 80, y); g.stroke(); }
  escreve(g, t, 110, 168, W - 220, 80, { cor: '#2e2038', lh: 0.925, torto: 0.012 }); for (let k = 0; k < 5; k++) { g.fillStyle = 'rgba(70,40,12,.1)'; g.beginPath(); g.arc(N(k, i + 3) * W, N(k, i + 9) * Hh, 30 + N(k, i) * 70, 0, 7); g.fill(); } grime(g, W, Hh, 0.36, 0.1 + i * 0.27); return c;
});

// Ashley e os jogadores: corpo articulado, rostos pintados e poses.
import { galope, meioCiclo } from './galope.js';
import * as THREE from 'three';
import { lit, canvasTex, grime, noise, simple, mat, paint, fbm } from './materials.js';
import { lanternaMalha } from './lanterna.js';
import { articula } from './corpo3.js';
import { pessoa, materiais, CARAS, CARAS_OUTRA, peleSolta } from './pessoas.js';
import { montar, ossosDaMao } from './corpo.js';
import { boca } from './labios.js';
import { Movimento, usaPasso, gravado, passadaMx } from './movimento.js';
import { Pano } from './pano.js';

const _q = new THREE.Quaternion(), _g = new THREE.Vector3();
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const G = (a, b, c, s) => Math.exp(-((a - b) ** 2 + (c || 0)) / (s * s));
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ------------------------------------------------------------ rosto
const FW = 0.17, FH = 0.25, FP = 1024, px = (x) => (x / FW + 0.5) * FP, py = (y) => (0.5 - y / FH) * FP, S = FP / FW;

// linha do cabelo: couro cabeludo escuro acima da testa, com os fios nascendo dele
function raizes(g, c, alto = 0.082) {
  let sd = 9; const R = () => ((sd = (sd * 16807) % 2147483647) / 2147483647), y = (a) => alto - 2.6 * a * a - 0.032 * (Math.abs(a) / 0.07) ** 6, cor = (k, al) => `rgba(${c.map((v) => Math.min(255, Math.round(v * k))).join(',')},${al})`;
  g.save(); g.lineCap = 'round'; for (const [d, al] of [[0.0015, 0.3], [0.004, 0.45], [0.007, 0.75], [0.0105, 1]]) { g.fillStyle = cor(0.62, al); g.beginPath(); g.moveTo(px(-0.085), py(0.13)); for (let i = -40; i <= 40; i++) { const x = i * 0.0021; g.lineTo(px(x), py(y(x) + d)); } g.lineTo(px(0.085), py(0.13)); g.fill(); }
  for (let i = 0; i < 620; i++) { const x = (R() * 2 - 1) * 0.074, y0 = y(x) + (R() ** 2) * 0.012 - 0.0015, l = 0.016 + R() * 0.03; g.strokeStyle = cor(0.45 + R() * 0.95, 0.5 + R() * 0.5); g.lineWidth = 1 + R() * 2.4; g.beginPath(); g.moveTo(px(x), py(y0)); g.quadraticCurveTo(px(x * 0.94), py(y0 + l * 0.6), px(x * 0.66), py(y0 + l)); g.stroke(); }
  g.restore();
}

function faceTex(kind, skin, vivo, cabelo) {
  return canvasTex(FP, FP, (g) => {
    g.fillStyle = skin; g.fillRect(0, 0, FP, FP);
    const blob = (x, y, rx, ry, c, r = 0) => { g.save(); g.translate(px(x), py(y)); g.rotate(r); g.scale(rx * S, ry * S); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, c); q.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); };
    const evil = !vivo;
    blob(0, 0.07, 0.07, 0.04, 'rgba(255,245,230,.16)');
    for (const s of [-1, 1]) {
      blob(s * 0.033, 0.011, 0.036, 0.03, evil ? 'rgba(38,14,22,.92)' : 'rgba(90,50,45,.35)'); blob(s * 0.033, 0.0, 0.03, 0.022, evil ? 'rgba(60,18,26,.75)' : 'rgba(120,60,55,.25)'); blob(s * 0.033, 0.012, 0.019, 0.015, evil ? 'rgba(8,2,5,.95)' : 'rgba(40,20,18,.5)');
      blob(s * 0.044, -0.045, 0.022, 0.034, evil ? 'rgba(52,36,48,.5)' : 'rgba(110,60,50,.18)'); if (vivo) blob(s * 0.043, -0.022, 0.022, 0.018, 'rgba(190,80,70,.22)');
      blob(s * 0.009, -0.026, 0.006, 0.004, 'rgba(20,8,8,.85)'); blob(s * 0.012, -0.02, 0.012, 0.02, 'rgba(60,40,40,.22)');
      g.strokeStyle = evil ? 'rgba(40,28,24,.45)' : 'rgba(45,28,18,.75)'; g.lineCap = 'round'; g.lineWidth = evil ? 7 : 15; g.beginPath(); g.moveTo(px(s * 0.017), py(0.034)); g.quadraticCurveTo(px(s * 0.034), py(evil ? 0.045 : 0.041), px(s * 0.053), py(0.031)); g.stroke();
    }
    if (evil) { // veias
      g.lineCap = 'round';
      const veia = (x, y, a, l, w) => { if (l < 0.004) return; const x1 = x + Math.cos(a) * l, y1 = y + Math.sin(a) * l; g.strokeStyle = `rgba(62,44,86,${0.16 + w * 0.04})`; g.lineWidth = w; g.beginPath(); g.moveTo(px(x), py(y)); g.lineTo(px(x1), py(y1)); g.stroke(); const k = noise(x * 9 + 0.5, y * 9 + 0.5, 32) - 0.5; veia(x1, y1, a + k * 1.6, l * 0.86, w * 0.88); if (k > 0.05) veia(x1, y1, a - 0.7, l * 0.6, w * 0.6); };
      for (const s of [-1, 1]) for (let i = 0; i < 7; i++) veia(s * (0.03 + i * 0.004), -0.008 - i * 0.002, s > 0 ? -0.2 - i * 0.32 : Math.PI + 0.2 + i * 0.32, 0.012, 4); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) veia(s * (0.05 - i * 0.012), 0.035, s > 0 ? 0.7 + i * 0.3 : 2.4 - i * 0.3, 0.012, 3.6);
    }
    const teeth = (path, n, y0, y1, w0) => { g.save(); path(); g.clip(); g.fillStyle = '#0a0304'; g.fillRect(0, 0, FP, FP); for (const [yy, dir] of [[y0, 1], [y1, -1]]) for (let i = -n; i <= n; i++) { const f = i / n, x = f * w0, cur = kind === 'grito' ? -f * f * 0.006 * dir : f * f * 0.021, h = 0.0085 * (1 - Math.abs(f) * 0.35) * (0.85 + noise(i * 0.13 + 0.5, dir * 0.2 + 0.5, 16) * 0.4); g.fillStyle = `rgb(${188 - Math.abs(f) * 60},${174 - Math.abs(f) * 64},${138 - Math.abs(f) * 60})`; g.beginPath(); g.roundRect(px(x - w0 / n * 0.46), dir > 0 ? py(yy + cur) : py(yy + cur + h), (w0 / n) * 0.9 * S, h * S, 5); g.fill(); } g.restore(); };
    if (kind === 'sorriso') { // sorriso fechado, largo demais
      blob(0, -0.055, 0.05, 0.016, 'rgba(96,34,40,.4)'); g.strokeStyle = '#1c0609'; g.lineWidth = 11; g.beginPath(); g.moveTo(px(-0.047), py(-0.034)); g.quadraticCurveTo(px(-0.03), py(-0.062), px(0), py(-0.063)); g.quadraticCurveTo(px(0.03), py(-0.062), px(0.047), py(-0.034)); g.stroke();
      g.strokeStyle = 'rgba(128,52,56,.75)'; g.lineWidth = 15; g.beginPath(); g.moveTo(px(-0.026), py(-0.0675)); g.quadraticCurveTo(px(0), py(-0.0735), px(0.026), py(-0.0675)); g.stroke(); for (const s of [-1, 1]) blob(s * 0.049, -0.032, 0.01, 0.012, 'rgba(26,6,10,.8)');
    } else if (kind === 'riso') {
      const p = () => { g.beginPath(); g.moveTo(px(-0.05), py(-0.03)); g.quadraticCurveTo(px(0), py(-0.062), px(0.05), py(-0.03)); g.quadraticCurveTo(px(0.03), py(-0.088), px(0), py(-0.088)); g.quadraticCurveTo(px(-0.03), py(-0.088), px(-0.05), py(-0.03)); g.closePath(); };
      blob(0, -0.062, 0.062, 0.036, 'rgba(60,10,16,.75)'); teeth(p, 8, -0.046, -0.084, 0.046); p(); g.strokeStyle = '#3a0c10'; g.lineWidth = 9; g.stroke(); for (const s of [-1, 1]) { g.strokeStyle = 'rgba(40,14,20,.6)'; g.lineWidth = 7; g.beginPath(); g.moveTo(px(s * 0.022), py(-0.02)); g.quadraticCurveTo(px(s * 0.056), py(-0.026), px(s * 0.058), py(-0.05)); g.stroke(); }
    } else if (kind === 'grito') {
      const p = () => { g.beginPath(); g.ellipse(px(0), py(-0.062), 0.034 * S, 0.03 * S, 0, 0, 7); g.closePath(); };
      blob(0, -0.06, 0.056, 0.05, 'rgba(50,8,14,.85)'); teeth(p, 6, -0.036, -0.0905, 0.03); p(); g.strokeStyle = '#2a070a'; g.lineWidth = 12; g.stroke();
      for (let i = 0; i < 9; i++) { const a = i * 0.7; g.strokeStyle = 'rgba(50,16,22,.4)'; g.lineWidth = 5; g.beginPath(); g.moveTo(px(Math.cos(a) * 0.037), py(-0.062 + Math.sin(a) * 0.033)); g.lineTo(px(Math.cos(a) * 0.055), py(-0.062 + Math.sin(a) * 0.048)); g.stroke(); }
    } else { blob(0, -0.058, 0.026, 0.011, 'rgba(158,76,72,.75)'); g.strokeStyle = 'rgba(70,24,24,.8)'; g.lineWidth = 5; g.beginPath(); g.moveTo(px(-0.022), py(-0.0575)); g.quadraticCurveTo(px(0), py(-0.061), px(0.022), py(-0.0575)); g.stroke(); }
    if (kind === 'grito' || kind === 'riso') for (let i = 0; i < 26; i++) { g.fillStyle = 'rgba(58,8,12,.6)'; const x = (noise(i * 0.17 + 0.3, 0.4, 32) - 0.5) * 0.11, y = -0.075 - noise(i * 0.31 + 0.2, 0.8, 32) * 0.04; g.beginPath(); g.arc(px(x), py(y), 2 + (i % 5) * 1.6, 0, 7); g.fill(); }
    grime(g, FP, FP, evil ? 0.3 : 0.13, 0.3); if (vivo && cabelo) raizes(g, cabelo, 0.078);
  });
}

// O rosto de Ashley. som = 0: ela, normal. som = 1: a mesma pessoa, sem dormir, sem piscar.
function faceAsh(kind, som) {
  return canvasTex(FP, FP, (g) => {
    g.fillStyle = som ? '#b8a698' : '#cda78f'; g.fillRect(0, 0, FP, FP); g.lineCap = 'round'; g.lineJoin = 'round';
    const blob = (x, y, rx, ry, c, r = 0) => { g.save(); g.translate(px(x), py(y)); g.rotate(r); g.scale(rx * S, ry * S); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, c); q.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); };
    const linha = (c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(px(p[0]), py(p[1])); if (p.length === 6) g.quadraticCurveTo(px(p[2]), py(p[3]), px(p[4]), py(p[5])); else g.bezierCurveTo(px(p[2]), py(p[3]), px(p[4]), py(p[5]), px(p[6]), py(p[7])); g.stroke(); };
    blob(0, 0.07, 0.07, 0.04, som ? 'rgba(235,235,230,.12)' : 'rgba(255,240,225,.2)'); blob(0, -0.005, 0.012, 0.04, 'rgba(255,240,228,.18)'); blob(0, -0.09, 0.03, 0.02, 'rgba(255,235,220,.12)');
    const B = { neutro: [0, 0, 0], sorriso: [0.001, 0, 0], riso: [0.004, 0.001, 0], brava: [-0.004, -0.0075, 0.002], susto: [0.009, 0.007, 0.001], grito: [0.007, 0.006, 0], triste: [0.0, 0.007, -0.004] }[kind] || [0, 0, 0];
    for (const s of [-1, 1]) {
      blob(s * 0.033, 0.013, 0.031, 0.023, som ? 'rgba(74,34,46,.62)' : 'rgba(126,74,62,.34)'); blob(s * 0.033, 0.004, 0.027, 0.014, som ? 'rgba(84,30,48,.66)' : 'rgba(140,84,76,.2)'); blob(s * 0.033, 0.012, 0.0185, 0.0135, som ? 'rgba(26,8,12,.8)' : 'rgba(52,26,22,.5)'); if (som) { blob(s * 0.036, -0.004, 0.022, 0.009, 'rgba(70,24,44,.5)'); linha('rgba(66,30,42,.45)', 5, s * 0.018, -0.004, s * 0.034, -0.0125, s * 0.05, -0.002); }
      blob(s * 0.044, -0.024, 0.024, 0.018, som ? 'rgba(120,70,76,.13)' : 'rgba(206,92,84,.3)'); blob(s * 0.046, -0.05, 0.02, 0.03, som ? 'rgba(66,42,48,.36)' : 'rgba(140,84,70,.16)'); blob(s * 0.0085, -0.026, 0.0055, 0.0036, 'rgba(44,16,14,.8)'); blob(s * 0.012, -0.018, 0.011, 0.02, som ? 'rgba(70,46,46,.24)' : 'rgba(120,72,60,.2)');
      // cílios e sobrancelhas
      linha('rgba(24,12,10,.95)', 9, s * 0.0165, 0.0105, s * 0.03, 0.0285, s * 0.0515, 0.014); linha('rgba(24,12,10,.7)', 4, s * 0.047, 0.0175, s * 0.052, 0.018, s * 0.056, 0.0205); linha('rgba(60,30,26,.55)', 4, s * 0.02, 0.003, s * 0.034, -0.0035, s * 0.05, 0.006);
      const c = som ? 'rgba(34,22,18,.8)' : 'rgba(58,36,24,.82)'; for (let k = 0; k < 3; k++) linha(c, 9 - k * 2, s * 0.0165, 0.0335 + B[1] + k * 0.0004, s * 0.034, 0.0435 + B[0], s * (0.05 + k * 0.003), 0.0335 + B[0] * 0.6 + B[2]);
      if (kind === 'brava') { linha('rgba(96,48,40,.5)', 5, s * 0.005, 0.03, s * 0.0065, 0.038, s * 0.0055, 0.046); } if (kind === 'riso' || kind === 'sorriso') linha(som ? 'rgba(62,30,36,.5)' : 'rgba(140,80,66,.42)', 6, s * 0.021, -0.028, s * 0.034, -0.036, s * (kind === 'riso' ? 0.039 : 0.034), -0.053);
    }
    for (let i = 0; i < 46; i++) { const x = (noise(i * 0.17 + 0.1, 0.4, 32) - 0.5) * 0.1, y = -0.004 - noise(i * 0.31 + 0.2, 0.8, 32) * 0.028; if (Math.abs(x) < 0.012) continue; g.fillStyle = `rgba(136,78,52,${0.1 + (i % 4) * 0.05})`; g.beginPath(); g.arc(px(x), py(y), 1.6 + (i % 3) * 0.8, 0, 7); g.fill(); } // sardas
    if (som) { // maquiagem escorrida, veias e marcas
      for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const x = s * (0.021 + i * 0.0052), L = 0.012 + noise(i * 0.7 + s, 0.3, 32) * 0.036; linha(`rgba(20,12,16,${0.16 + (i % 3) * 0.07})`, 3 + (i % 3) * 1.6, x, -0.001, x + s * 0.002, -0.001 - L * 0.5, x + s * 0.0012, -0.001 - L); }
      const veia = (x, y, a, l, w) => { if (l < 0.004) return; const x1 = x + Math.cos(a) * l, y1 = y + Math.sin(a) * l; g.strokeStyle = 'rgba(78,60,104,.26)'; g.lineWidth = w; g.beginPath(); g.moveTo(px(x), py(y)); g.lineTo(px(x1), py(y1)); g.stroke(); const k = noise(x * 9 + 0.5, y * 9 + 0.5, 32) - 0.5; veia(x1, y1, a + k * 1.6, l * 0.84, w * 0.86); }; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) veia(s * 0.056, 0.035 + i * 0.008, s > 0 ? 0.9 + i * 0.35 : 2.2 - i * 0.35, 0.011, 3.2);
      linha('rgba(96,20,18,.8)', 4, 0.041, -0.03, 0.045, -0.037, 0.047, -0.046); linha('rgba(96,20,18,.6)', 3, -0.02, 0.058, -0.012, 0.062, -0.006, 0.061); for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(78,12,12,.62)'; g.beginPath(); g.arc(px(-0.045 + noise(i * 0.4, 0.2, 32) * 0.05), py(-0.02 - noise(i * 0.3, 0.7, 32) * 0.05), 1.6 + (i % 4), 0, 7); g.fill(); }
    }
    const lab = som ? 'rgba(122,62,66,.92)' : 'rgba(178,82,80,.92)', lab2 = som ? 'rgba(134,74,76,.85)' : 'rgba(196,102,96,.88)', esc = 'rgba(58,16,18,.92)';
    // boca fechada: canto (w, y), meio do sorriso, lábio de cima e de baixo
    const fechada = (w, yc, ym) => { g.fillStyle = lab; g.beginPath(); g.moveTo(px(-w), py(yc)); g.bezierCurveTo(px(-w * 0.55), py(ym + 0.0068), px(-w * 0.16), py(ym + 0.0095), px(0), py(ym + 0.0062)); g.bezierCurveTo(px(w * 0.16), py(ym + 0.0095), px(w * 0.55), py(ym + 0.0068), px(w), py(yc)); g.quadraticCurveTo(px(0), py(ym * 2 - yc), px(-w), py(yc)); g.fill(); g.fillStyle = lab2; g.beginPath(); g.moveTo(px(-w * 0.94), py(yc)); g.quadraticCurveTo(px(0), py(ym * 2 - yc), px(w * 0.94), py(yc)); g.bezierCurveTo(px(w * 0.5), py(ym - 0.0125), px(-w * 0.5), py(ym - 0.0125), px(-w * 0.94), py(yc)); g.fill(); linha(esc, som ? 6 : 4.5, -w, yc, 0, ym * 2 - yc, w, yc); blob(0, ym - 0.006, w * 0.4, 0.003, 'rgba(255,220,210,.32)'); for (const s of [-1, 1]) blob(s * (w + 0.002), yc, 0.004, 0.004, 'rgba(70,28,26,.45)'); };
    const dentes = (p, n, w, linhas) => { g.save(); p(); g.clip(); g.fillStyle = '#14060a'; g.fillRect(0, 0, FP, FP); for (const [y0, dir, h, arc] of linhas) for (let i = -n; i <= n; i++) { const f = i / n, q = 1 - Math.abs(f) * 0.3; g.fillStyle = som ? `rgb(${196 - Math.abs(i) * 7},${184 - Math.abs(i) * 8},${154 - Math.abs(i) * 8})` : `rgb(${236 - Math.abs(i) * 8},${229 - Math.abs(i) * 9},${216 - Math.abs(i) * 9})`; const x = px(f * w), y = py(y0 + f * f * arc), hh = h * S * q * (som ? 0.9 + noise(i * 0.13 + 0.5, dir + 0.5, 16) * 0.3 : 1), ww = ((w / n) * S) * 0.94; g.beginPath(); g.roundRect(x - ww / 2, dir > 0 ? y : y - hh, ww, hh, 3); g.fill(); } g.restore(); };
    switch (kind) {
      case 'sorriso': if (som) { fechada(0.043, -0.042, -0.0565); for (const s of [-1, 1]) linha('rgba(70,26,30,.6)', 6, s * 0.041, -0.036, s * 0.0475, -0.041, s * 0.046, -0.05); } else fechada(0.028, -0.0515, -0.0575); break;
      case 'riso': { const w = som ? 0.05 : 0.031, yc = som ? -0.034 : -0.048, b = som ? -0.087 : -0.076, p = () => { g.beginPath(); g.moveTo(px(-w), py(yc)); g.quadraticCurveTo(px(0), py(yc - 0.0165), px(w), py(yc)); g.bezierCurveTo(px(w * 0.72), py(b), px(-w * 0.72), py(b), px(-w), py(yc)); g.closePath(); }; blob(0, (yc + b) / 2, w * 1.25, 0.034, som ? 'rgba(66,16,22,.55)' : 'rgba(150,70,64,.25)'); dentes(p, som ? 8 : 6, w * 0.94, som ? [[yc - 0.0075, 1, 0.0115, 0.0085], [b + 0.0125, -1, 0.0085, 0.016]] : [[yc - 0.0078, 1, 0.0098, 0.0072]]); p(); g.strokeStyle = lab; g.lineWidth = som ? 10 : 13; g.stroke(); break; }
      case 'brava': fechada(0.0215, -0.0615, -0.0565); blob(0, -0.071, 0.014, 0.004, 'rgba(110,56,48,.4)'); break;
      case 'triste': fechada(0.021, -0.0625, -0.0575); for (const s of [-1, 1]) for (const k of [0, 1]) { linha('rgba(226,232,240,.5)', 5, s * (0.028 + k * 0.012), -0.002, s * (0.034 + k * 0.01), -0.03, s * (0.03 + k * 0.008), -0.055 + k * 0.012); } break;
      case 'susto': case 'grito': { const q = kind === 'grito', w = som ? (q ? 0.036 : 0.02) : q ? 0.025 : 0.0155, h = som ? (q ? 0.031 : 0.02) : q ? 0.024 : 0.0145, p = () => { g.beginPath(); g.ellipse(px(0), py(-0.0625), w * S, h * S, 0, 0, 7); g.closePath(); }; blob(0, -0.062, w * 1.5, h * 1.5, som ? 'rgba(50,10,16,.7)' : 'rgba(130,60,54,.3)'); dentes(p, som ? 6 : 5, w * 0.86, som ? [[-0.0625 + h * 0.93, 1, 0.011, -0.006], [-0.0625 - h * 0.93, -1, 0.009, 0.006]] : [[-0.0625 + h * 0.94, 1, 0.006, -0.005]]); p(); g.strokeStyle = lab; g.lineWidth = 12; g.stroke(); break; }
      default: fechada(som ? 0.026 : 0.0225, som ? -0.0565 : -0.0575, -0.058);
    }
    grime(g, FP, FP, som ? 0.24 : 0.09, 0.3); raizes(g, som ? [40, 25, 18] : [64, 40, 26]);
  });
}

// mapa emissivo dos olhos dela: um anel de brilho em volta da pupila
const olhoLuz = () => canvasTex(256, 256, (g) => { g.fillStyle = '#1a1916'; g.fillRect(0, 0, 256, 256); g.save(); g.translate(64, 128); g.scale(0.62, 1); const q = g.createRadialGradient(0, 0, 4, 0, 0, 34); q.addColorStop(0, '#000'); q.addColorStop(0.2, '#ffffff'); q.addColorStop(0.45, '#b9b2a0'); q.addColorStop(0.6, '#3a3630'); q.addColorStop(1, '#1a1916'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 34, 0, 7); g.fill(); g.restore(); });

function headGeo() {
  const g = new THREE.SphereGeometry(1, 60, 48), p = g.attributes.position, uv = g.attributes.uv, mo = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const f = ss(-0.1, 0.5, z);
    let X = x * 0.075, Y = y * 0.115, Z = z * 0.094; const low = ss(0.05, -0.95, y);
    X *= 1 - 0.4 * low * (0.6 + 0.4 * f); if (z < 0) Z *= 1 - 0.38 * low; if (y > 0) { X *= 1 + 0.03 * y; }
    if (f > 0) {
      const a = Math.abs(X); let d = 0;
      d -= 0.017 * G(a, 0.033, (Y - 0.012) ** 2 * 1.5, 0.018); d += 0.0045 * G(Y, 0.037, 0, 0.012) * ss(0.065, 0.03, a);
      d += 0.021 * Math.exp(-((X / 0.0095) ** 2)) * ss(0.026, -0.018, Y) * ss(-0.036, -0.024, Y); d += 0.006 * G(a, 0.01, (Y + 0.023) ** 2, 0.008);
      d += 0.005 * G(a, 0.046, (Y + 0.014) ** 2, 0.018); d -= 0.008 * G(a, 0.044, (Y + 0.052) ** 2, 0.02); d += 0.005 * G(a, 0, (Y + 0.058) ** 2 * 2, 0.024); d += 0.010 * G(a, 0, (Y + 0.1) ** 2, 0.022);
      Z += d * f;
    }
    p.setXYZ(i, X, Y, Z);
    uv.setXY(i, z > -0.15 ? 0.5 + X / FW : 0.5 + Math.sign(X || 1) * 0.46, 0.5 + Y / FH);
    const w = ss(-0.05, -0.075, Y) * (0.35 + 0.65 * ss(-0.5, 0.4, z)); mo[i * 3 + 1] = -0.042 * w; mo[i * 3 + 2] = -0.010 * w; mo[i * 3] = -X * 0.12 * w;
  }
  g.computeVertexNormals(); g.morphAttributes.position = [new THREE.BufferAttribute(mo, 3)]; g.morphTargetsRelative = true; return g;
}

const eyeTex = (iris, evil) => canvasTex(256, 256, (g) => {
  g.fillStyle = evil ? '#cfc8ba' : '#d9d3c8'; g.fillRect(0, 0, 256, 256); const cx = 64, cy = 128; // frente (+z) da esfera
  g.strokeStyle = 'rgba(140,30,26,.6)'; for (let i = 0; i < 40; i++) { const a = i * 0.37, r = 30 + (i % 7) * 6; g.lineWidth = 1 + (i % 3) * 0.5; g.beginPath(); g.moveTo(cx + Math.cos(a) * r * 0.62, cy + Math.sin(a) * r); g.lineTo(cx + Math.cos(a + 0.15) * 50, cy + Math.sin(a + 0.15) * 84); g.stroke(); }
  const r = evil ? 15 : 24; g.save(); g.translate(cx, cy); g.scale(0.62, 1); g.fillStyle = '#17100c'; g.beginPath(); g.arc(0, 0, r + 4, 0, 7); g.fill(); g.fillStyle = iris; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.fillStyle = '#020101'; g.beginPath(); g.arc(0, 0, evil ? 6 : 11, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(6, -8, 4, 0, 7); g.fill(); g.restore();
});

// ------------------------------------------------------------ cabelo
function hairTex(c) {
  return canvasTex(128, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    for (let i = 0; i < 150; i++) { const x = noise(i * 0.137, 0.3, 64) * w, l = h * (0.72 + noise(i * 0.31, 0.7, 64) * 0.34), k = 0.55 + noise(i * 0.71, 0.1, 64) * 0.9; g.strokeStyle = `rgb(${c.map((v) => Math.min(255, v * k)).join(',')})`; g.lineWidth = 1.2 + (i % 4) * 0.8; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 5, l * 0.3, x - 7, l * 0.6, x + (noise(i * 0.5, 0.5, 64) - 0.5) * 22, l); g.stroke(); }
  });
}
function hair(style, c, rng = 5) {
  const pos = [], uv = [], ix = [], nor = [], cor = [], fem = style === 'solto' || style === 'baguncado'; let sd = rng; const R = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  const strip = (pts, wid, out) => {
    const o = pos.length / 3, jn = fem ? (R() - 0.5) * 1.5 : 0, tom = fem ? 0.55 + R() * 0.6 : 1; pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], tg = b.clone().sub(a).normalize(), n = out(p, i).normalize(), sde = tg.clone().cross(n).normalize(), ww = wid * (i < 1 ? 0.7 : 1 - 0.35 * (i / pts.length) ** 3); for (const s of [-1, 1]) { const q = p.clone().addScaledVector(sde, (s * ww) / 2); pos.push(q.x, q.y, q.z); const m = n.clone().addScaledVector(sde, s * 0.5 + jn).normalize(), kk = tom * (fem ? 0.62 + 0.38 * Math.min(1, i / 4) : 1); nor.push(m.x, m.y, m.z); cor.push(kk, kk, kk); uv.push(s < 0 ? 0 : 1, 1 - i / (pts.length - 1)); } });
    for (let i = 0; i < pts.length - 1; i++) { const a = o + i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  };
  const L = { longo: 0.40, solto: 0.33, baguncado: 0.36, chanel: 0.13, rabo: 0.03, curto: -0.02 }[style], N = style === 'curto' ? 90 : fem ? 340 : 120, comprido = L > 0.3, ar = style === 'baguncado' ? 0.034 : style === 'solto' ? 0.009 : 0.012;
  for (let k = 0; k < N; k++) {
    const lay = k % 3, front = style === 'longo' ? 0.62 : style === 'solto' ? 0.86 : style === 'baguncado' ? 0.7 : 0.95, ph = (front + (Math.PI - front) * ((k + R() * 0.7) / N) * 1.02) * (k % 2 ? 1 : -1), pts = [], th1 = style === 'curto' ? 1.35 + R() * 0.25 : 1.62, e = 1.035 + lay * 0.022, len = L * (0.82 + R() * 0.3);
    for (let i = 0; i <= 5; i++) { const th = 0.1 + (th1 - 0.1) * (i / 5); let sx = Math.sin(ph) * Math.sin(th), sz = Math.cos(ph) * Math.sin(th); pts.push(V(sx * 0.081 * e, Math.cos(th) * 0.12 * e + 0.002, sz * 0.1 * e - 0.004)); }
    if (len > 0) { const p0 = pts[5], n = comprido ? 8 : 4; for (let i = 1; i <= n; i++) { const t = i / n, fr = Math.max(0, Math.cos(ph)), back = Math.max(0, -Math.cos(ph)); pts.push(V(p0.x * (1 + 0.34 * t - 0.4 * t * t) + (R() - 0.5) * ar, p0.y - len * t, p0.z + fr * 0.03 * t - back * 0.028 * Math.sin(t * 2.6) + (R() - 0.5) * ar)); } }
    strip(pts, fem ? 0.013 + R() * 0.017 : 0.036 + R() * 0.02, (p) => V(p.x, 0.01, p.z + 0.01));
  }
  // mechas soltas ao lado do rosto
  if (style === 'solto' || style === 'baguncado') for (let k = 0; k < (style === 'solto' ? 26 : 34); k++) { const s = k % 2 ? 1 : -1, b = style === 'baguncado', cai = b && k > 27, pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8, q = Math.sin(Math.min(1, t * 1.9) * 1.57); pts.push(V(s * (0.008 + (cai ? 0.03 : 0.06 + R() * 0.016) * q) + (b ? (R() - 0.5) * 0.008 : 0), 0.112 - t * (0.27 + R() * 0.04), 0.05 + (cai ? 0.056 : 0.026) * q - 0.028 * t)); const u = pts[i]; if (u.y > -0.02) { const k = Math.hypot(u.x / 0.081, u.y / 0.12, (u.z + 0.004) / 0.1) / (1.055 + 0.02 * R()); if (k < 1) { u.x /= k; u.y /= k; u.z = (u.z + 0.004) / k - 0.004; } } } strip(pts, cai ? 0.005 : 0.009 + R() * 0.006, () => V(s * 0.6, 0.1, 1)); }
  if (style === 'longo') for (let k = 0; k < 11; k++) { const s = k % 2 ? 1 : -1, x0 = s * (0.012 + R() * 0.02), pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push(V(x0 + s * (0.036 + R() * 0.006) * Math.sin(Math.min(1, t * 1.7) * 1.57) + (k > 7 ? -s * 0.03 * t : 0), 0.108 - t * (0.24 + R() * 0.03) - 0.02 * t * t, 0.045 + 0.064 * Math.sin(Math.min(1, t * 2.1) * 1.57) - 0.014 * t)); } strip(pts, k > 7 ? 0.008 : 0.017, () => V(s * 0.3, 0.1, 1)); }
  if (style === 'rabo') for (let k = 0; k < 16; k++) { const a = k * 0.4, pts = []; for (let i = 0; i <= 6; i++) { const t = i / 6; pts.push(V(Math.cos(a) * 0.018 * (1 + t), 0.05 - 0.26 * t * t - 0.02 * t, -0.1 - 0.06 * Math.sin(t * 2.4) + Math.sin(a) * 0.018)); } strip(pts, 0.03, (p) => V(p.x, 0, p.z + 0.12)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3)); g.setIndex(ix);
  const m = lit(new THREE.MeshStandardMaterial({ map: hairTex(c), alphaTest: 0.35, side: THREE.DoubleSide, roughness: style === 'solto' ? 0.62 : fem ? 0.78 : 0.5, vertexColors: true })), o = new THREE.Group(), base = m.onBeforeCompile;
  // abaixo da orelha, os fios seguem a gravidade em vez da cabeça
  m.onBeforeCompile = (s) => { base(s); s.uniforms.uG = o.grav; s.uniforms.uPeito = { value: style === 'solto' || style === 'baguncado' ? 0.108 : 0 }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uG; uniform float uPeito;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float L = max(0.0, 0.01 - transformed.y); transformed.y += L; float F = smoothstep(-0.03, 0.012, transformed.z); transformed += uG * L; transformed.z += uPeito * F * smoothstep(0.06, 0.18, L); }'); }; m.customProgramCacheKey = () => 'cabelo'; o.grav = { value: V(0, -1, 0) }; const h = new THREE.Mesh(g, m); h.castShadow = true;
  const cap = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18, 0, 6.2832, 0, 1.5), simple(new THREE.Color(...c.map((v) => (v / 255) ** 2.2 * 0.7)), { roughness: 0.7, side: THREE.DoubleSide })); cap.scale.set(0.08, 0.119, 0.098); cap.rotation.x = -0.42; cap.position.set(0, 0.001, -0.004); o.add(h, cap); return o;
}

// ------------------------------------------------------------ corpo
const skinTex = (c, evil) => canvasTex(256, 512, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); if (evil) { for (let i = 0; i < 30; i++) { g.strokeStyle = 'rgba(66,48,88,.25)'; g.lineWidth = 1 + (i % 3); g.beginPath(); let x = noise(i * 0.3, 0.2, 32) * w, y = 0; g.moveTo(x, y); while (y < h) { x += (noise(x * 0.01, y * 0.01, 32) - 0.5) * 22; y += 16; g.lineTo(x, y); } g.stroke(); } for (let i = 0; i < 18; i++) { const x = noise(i * 0.7, 0.4, 32) * w, y = noise(i * 0.2, 0.9, 32) * h, q = g.createRadialGradient(x, y, 0, x, y, 34); q.addColorStop(0, 'rgba(62,36,58,.35)'); q.addColorStop(1, 'rgba(62,36,58,0)'); g.fillStyle = q; g.fillRect(x - 40, y - 40, 80, 80); } } grime(g, w, h, evil ? 0.35 : 0.12, 0.2); });
// poros, rugas finas e umidade da pele
let _poros; const poros = (n) => { _poros ||= paint(256, (u, v) => { const p = noise(u, v, 64), q = noise(u + 0.3, v, 110), l = Math.abs(noise(u, v, 18, 40) - 0.5); return [255, 255, 255, p * 0.35 + q * 0.4 + Math.min(0.12, l) * 1.6, 0.72 + fbm(u, v, 6, 3) * 0.55]; }, { r: 0.9, b: 1.1 }); const c = (t) => { const q = t.clone(); q.repeat.set(n, n); q.needsUpdate = true; return q; }; return { normalMap: c(_poros.normal), roughnessMap: c(_poros.orm) }; };

// como a mão direita segura cada coisa: dobra dos dedos (3 juntas e abertura, do mínimo ao indicador), polegar, lugar e giro do objeto
export const PEGA = {
  copo: { d: [0.24, 0.58, 0.22, 0, 0.43, 0.75, 0.14, -0.14, 0.55, 0.67, 0.25, -0.08, 0.49, 0.53, 0.3, -0.01], po: [-0.23, -0.1, 0.43, 0.17, 0.24], p: [0.0533, -0.0817, 0.0058], q: [0.7482, 0.005, -0.0044, 0.6634] },
  fone: { d: [0.87, 0.91, 0.51, 0.01, 0.68, 0.78, 0.46, 0, 0.43, 0.61, 0.36, 0, 0.14, 0.47, 0.27, 0.12], po: [0.05, -0.53, 0.21, 0.21, 0.25], p: [0.0427, -0.0904, 0.0355], q: [0.6611, 0.2784, 0.675, 0.1727] },
  lanterna: { d: [0.52, 0.66, 0.4, 0, 0.67, 0.89, 0.45, -0.06, 0.77, 0.94, 0.52, -0.01, 0.53, 0.88, 0.53, 0.01], po: [0.06, 0, 0.13, -0.02, 0.26], p: [0.0388, -0.0739, -0.0081], q: [0.7705, 0.0247, 0.0564, 0.6344] },
  // a lanterna de quem joga: atravessada na palma, os quatro dedos fechados em volta do cabo e o polegar por cima, perto do botão
  tocha: { d: [1.12, 0.44, 0.27, 0.05, 0.78, 0.71, 0.39, 0.01, 0.41, 0.82, 0.46, 0.11, 0.76, 1.47, 0.99, -0.14], po: [0.16, 0.48, -0.2, 0.37, 0.25], p: [0.0465, -0.0903, 0.0164], q: [0.6816, 0.2898, 0.642, 0.1982] },
  faca: { d: [0.69, 1.03, 0.68, 0.01, 0.87, 1.15, 0.73, -0.01, 0.85, 1.39, 0.84, 0.02, 0.62, 1.14, 0.82, 0.01], po: [0.1, -0.04, 0.14, -0.02, 0.22], p: [0.0306, -0.0809, -0.0008], q: [0.7058, 0.0178, 0.6799, -0.1983] },
  chave: { d: [0.95, 1.25, 0.8, 0.01, 0.95, 1.25, 0.8, -0.01, 0.85, 1.3, 0.85, 0.02, 0.5, 1.2, 0.8, 0.03], po: [0.1, 0.05, 0.2, 0.05, 0.15], p: [0.03, -0.08, 0], q: [0, 0, 0, 1] },
  escova: { d: [0.8, 1.18, 0.75, 0.01, 0.95, 1.25, 0.8, -0.01, 0.95, 1.42, 0.88, 0.02, 0.72, 1.2, 0.85, 0.01], po: [0.1, -0.04, 0.2, 0.02, 0.26], p: [0.0306, -0.0809, -0.0008], q: [0.7058, 0.0178, 0.6799, -0.1983] },
};
PEGA.tesoura = PEGA.faca; // a tesoura de costura vai no punho, como a faca
// quanto a fala tira da expressão em cada forma que também mexe na boca
const DA_BOCA = { abre: 0.92, fecha: 1, bico: 1, estica: 0.7, dentesB: 0.75, dentesC: 0.6, desce: 0.35, sorri: 0.38 };
const PERNAS = new Set(['thL', 'thR', 'knL', 'knR', 'ftL', 'ftR', 'hips']);
// no corpo baixado, os braços que levam a mão ao rosto: [ombro, cotovelo, punho]
const NA_CAMA = new Set(['cama', 'camaEstica', 'camaBoceja', 'camaAlto']);
const BRACOS_ELE = { aoFone: { R: [[-1.317, 0.6, -0.471], [-2.54, -0.703, -0.043], [0.604, -0.05, -0.858]] } }; // o Ethan tem outras medidas
// escovando: quanto cada junta do braço anda para a escova correr 2,4 cm ao longo dos dentes
const VAIVEM = [[-0.139, 0.047, 0.036], [-0.041, 0.149, 0.015], [-0.046, 0.132, 0.037]];
export const BRACOS = {
  foneTriste: { R: [[-1.13, 0.53, -0.31], [-2.59, -0.33, -0.05], [0.45, -0.15, -0.63]] },
  aoFone: { R: [[-1.13, 0.53, -0.31], [-2.59, -0.33, -0.05], [0.45, -0.15, -0.63]] }, bebe: { R: [[-1.32, 0.59, -0.45], [-2.01, -0.57, 0.05], [0.43, -0.13, -0.12]] }, silencio: { R: [[-0.6, 0.48, 0], [-2.45, 0.58, 0.05], [0.01, 0.04, -0.04]] },
  assustada: { L: [[-0.42, -0.3, 0.02], [-2.2, 0.5, -0.03], [-0.28, 0.14, 0.1]], R: [[-0.56, 0.4, 0.02], [-2.12, -0.62, 0.05], [-0.34, -0.11, -0.1]] },
  escova: { R: [[-0.968, 0.355, -0.349], [-2.41, 1.042, 0.064], [0.295, 0.33, -0.835]] }, /* as cerdas nos dentes */
  rindo: { L: [[0.48, -0.76, 1.13], [-1.72, 0.31, 0], [-0.12, 0.14, -0.49]], R: [[-1.06, 0.44, 0.34], [-2.22, -0.63, 0], [0.19, -0.15, 0.15]] },
  conta: { L: [[-0.98, -0.28, -0.66], [-2.26, 0.5, -0.05], [0.45, 0.15, 0.19]], R: [[-0.98, 0.27, 0.68], [-2.26, -0.49, 0.05], [0.45, -0.15, -0.17]] },
};
const _y = new THREE.Vector3();
// o jeito de andar do corpo baixado. passo: comprimento (fixo + por m/s). apoio: parte do ciclo com o pé no chão. alto: quanto o pé sobe na volta.
// quadril: altura; bob: sobe e desce; ponta: quanto o calcanhar levanta; braco/cot: balanço e dobra; tronco: giro do peito; leva: o braço direito está ocupado
// As medidas do pé e do joelho foram ajustadas até a perna dobrar como a de gente de verdade, em graus, em cada parte do passo
const PISADA = { fase: 0.26, ini: 0.863, sobe: 0.7, exp: 2.4, r0: 0.4, r1: 0.4, pico: 0.527, forma: 2, cai: -0.33, chuta: 0.04, desce: 0.014 }, CORRIDA = { fase: 2.3, ini: 0.725, sobe: 0.45, exp: 2.3, r0: 1.17, r1: 0.526, pico: 0.893, forma: 1.18, cai: -0.12, chuta: -0.37, desce: 0.011 }, BAIXO = { ...PISADA, sobe: 0.6, exp: 2, pico: 0.6, forma: 1.6, cai: -0.14, desce: 0 };
const ANDAR = {
  walk: { ...PISADA, passo: [0.385, 0.2], apoio: 0.59, alto: 0.069, quadril: 1, bob: 0.013, ponta: 0.99, braco: 0.36, cot: 0.2, tronco: 0.13, incl: 0.03 },
  levacopo: { ...PISADA, passo: [0.37, 0.185], apoio: 0.61, alto: 0.06, quadril: 0.998, bob: 0.009, ponta: 0.9, braco: 0.26, cot: 0.2, tronco: 0.05, incl: 0.02, leva: 1 },
  andaFaca: { ...PISADA, passo: [0.36, 0.19], apoio: 0.62, alto: 0.055, quadril: 0.985, bob: 0.011, ponta: 0.85, braco: 0.14, cot: 0.16, tronco: 0.1, incl: 0.1, leva: 1 },
  stalk: { ...PISADA, passo: [0.34, 0.2], apoio: 0.64, alto: 0.05, quadril: 0.955, bob: 0.012, ponta: 0.7, cai: -0.2, braco: 0, cot: 0, tronco: 0.12, incl: 0.2, leva: 2 },
  run: { ...CORRIDA, passo: [0.45, 0.205], apoio: 0.34, alto: 0.22, quadril: 1, bob: 0.0045, ponta: 0.95, braco: 0.78, cot: 1.35, tronco: 0.26, incl: 0.26 },
  correFaca: { ...CORRIDA, passo: [0.45, 0.205], apoio: 0.347, alto: 0.226, quadril: 1, bob: 0.0045, ponta: 0.876, braco: 0.85, cot: 1.35, tronco: 0.24, incl: 0.34, leva: 1 },
  crouch: { ...BAIXO, passo: [0.3, 0.14], apoio: 0.66, alto: 0.06, quadril: 0.72, bob: 0.01, ponta: 0.7, braco: 0.12, cot: 0.7, tronco: 0.08, incl: 0.4 },
};
// quem joga agacha bem mais: os olhos ficam a menos de um metro do chão
const AGACHA = { ...BAIXO, passo: [0.26, 0.12], apoio: 0.68, alto: 0.05, quadril: 0.42, bob: 0.008, ponta: 0.85, braco: 0.1, cot: 0.75, tronco: 0.06, incl: 0.34 };
// poses em que o peso está nos pés
// o rosto de quem ri: a mandíbula, o canto da boca e a bochecha vêm da gravação. A outra ri de olhos arregalados
// a risada da Ashley: a boca abre pouco, quem ri é o canto da boca, a bochecha e o olho apertado. Com a boca toda aberta ela parecia gritar
const riLeve = (n, x, R) => { const a = Math.min(1, R[0]), s = Math.min(1, 0.55 + R[2] * 0.6); switch (n) { case 'abre': return 0.05 + a * 0.22; case 'sorri': return 1.05 + s * 0.45; case 'sorriE': return 0.5; case 'estica': return 0.3; case 'bochecha': return 0.85 + s * 0.35; case 'aperta': return 0.5 + s * 0.35; case 'dentesC': return 0.22 + a * 0.16; case 'dentesB': case 'desce': case 'nariz': case 'sobDesce': return 0; case 'sobDentro': return 0.24; case 'sobFora': return 0.3; } return x; };
const rindo = (n, x, R, som) => { switch (n) { case 'abre': return Math.max(x * (som ? 0.3 : 0.7), R[0] * 0.82); case 'sorri': return Math.max(x * (som ? 0.75 : 0.9), R[2] * (som ? 1.7 : 1.3)); case 'estica': return Math.max(x * 0.5, R[2] * 0.32 + R[0] * 0.25); case 'bochecha': return som ? x : Math.max(x * 0.6, R[3] * 1.65); case 'aperta': return som ? x : Math.max(x * 0.6, R[3] * 1.15); case 'dentesC': return som ? Math.max(x * 0.6, 0.3 + R[0] * 0.65) : Math.max(x * 0.85, 1 + R[0] * 0.5); /* sem isto a boca abre e os dentes ficam escondidos atrás do lábio */ case 'sobDentro': return som ? x : x + R[0] * 0.3; } return x; };
const DE4 = { correQuatro: [2.05, 0.4, 0.75, 1.15], engatinha: [0.46, 0.3, 0.8, 1.25] }; // velocidade natural da gravação, e quanto a passada estica ou encurta com a velocidade
const NO_CHAO = new Set(['idle', 'posa', 'walk', 'run', 'stalk', 'freeze', 'crouch', 'espreita', 'levanta', 'bebe', 'levacopo', 'assustada', 'brava', 'cintura', 'rindo', 'conta', 'acena', 'silencio', 'aoFone', 'foneTriste', 'escova', 'batePorta', 'empurra', 'andaFaca', 'correFaca', 'correFone', 'golpe', 'espia', 'abraca']), _v = new THREE.Vector3(), _z = new THREE.Vector3(), _pq = new THREE.Quaternion();
const CAMPOS = ['apoio', 'alto', 'quadril', 'bob', 'ponta', 'braco', 'cot', 'tronco', 'incl', 'fase', 'ini', 'sobe', 'exp', 'r0', 'r1', 'pico', 'forma', 'cai', 'chuta', 'desce'], _ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export class Person {
  constructor(o) {
    if (o.modelo) { this.monta(o); return; }
    this.o = o; const root = (this.root = new THREE.Group()), J = (this.j = {}), evil = o.evil, skin = lit(new THREE.MeshStandardMaterial({ map: skinTex(o.skin, evil), roughness: evil ? 0.52 : 0.72, vertexColors: true, ...poros(4) })); this.skin = skin;
    const add = (n, par, x, y, z) => { const g = new THREE.Bone(); g.position.set(x, y, z); (par ? J[par] : root).add(g); return (J[n] = g); };
    const cloth = (c) => { const m = mat('tecido').clone(); m.vertexColors = false; m.color = new THREE.Color(c); return lit(m); };
    const k = evil ? 1.12 : o.fem ? 0.985 : 1; this.k = k;
    add('hips', null, 0, 0.93, 0); add('spine', 'hips', 0, 0.06, 0); add('chest', 'spine', 0, 0.2, 0); add('neck', 'chest', 0, 0.255, -0.01); add('head', 'neck', 0, 0.115, 0.012);
    for (const [s, n] of [[1, 'L'], [-1, 'R']]) {
      add('sh' + n, 'chest', s * (evil ? 0.155 : o.fem ? 0.152 : 0.17), 0.2, 0); add('el' + n, 'sh' + n, 0, -0.27 * k, 0); add('ha' + n, 'el' + n, 0, -0.245 * k, 0); add('th' + n, 'hips', s * 0.083, 0, 0); add('kn' + n, 'th' + n, 0, -0.44, 0); add('ft' + n, 'kn' + n, 0, -0.43, 0);
    }
    const km = evil ? 1.35 : 1; ossosDaMao(J, km); const mats = evil ? { pele: skin, vestido: (this.pano = this.vestido()) } : { pele: skin, blusa: o.fem ? pijama(o.blusa, o.som, 0) : cloth(o.blusa), calca: o.fem ? pijama(o.calca, o.som, 1) : cloth(o.calca), sapato: o.fem ? cloth(o.som ? '#6e675a' : '#b9b2a4') : simple('#1c1a18', { roughness: 0.45 }) };
    this.corpo = montar(root, J, { evil, k, km, mats, fem: o.fem }); this.garra = 0; this.mao(0);
    // cabeça
    this.faces = {}; const fm = (this.faceMat = lit(new THREE.MeshStandardMaterial({ map: this.face0('neutro'), roughness: evil || o.som ? 0.5 : 0.62, ...poros(3), normalScale: new THREE.Vector2(0.6, 0.6) }))); this.headMesh = new THREE.Mesh(headGeo(), fm); this.headMesh.castShadow = true; J.head.add(this.headMesh);
    this.eyes = []; this.lids = []; const em = lit(new THREE.MeshStandardMaterial({ map: eyeTex(o.iris, evil), roughness: 0.15 })); if (evil || o.som) { em.emissiveMap = olhoLuz(); em.emissive = evil ? new THREE.Color(0.32, 0.3, 0.26) : new THREE.Color(0.1, 0.095, 0.08); } this.eyeMat = em;
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.0138, 20, 14), em); e.geometry.rotateY(-Math.PI / 2 + Math.PI / 2); const q = new THREE.Group(); q.position.set(s * 0.032, 0.0115, 0.0655); q.add(e); e.rotation.y = 0; J.head.add(q); this.eyes.push(q); const l = new THREE.Mesh(new THREE.SphereGeometry(0.0152, 18, 10, 0, 6.2832, 0, 1.45), lit(new THREE.MeshStandardMaterial({ color: evil ? 0x4a3436 : o.som ? 0x6e4e50 : o.fem ? 0xb98a76 : 0xa07a66, roughness: 0.7 }))); l.position.copy(q.position); J.head.add(l); this.lids.push(l); if (o.fem) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.0149, 18, 10, 0, 6.2832, 0, 1.4), l.material); b.position.copy(q.position); b.rotation.x = Math.PI + (o.som ? 0.52 : 0.34); J.head.add(b); } }
    this.lidBase = evil ? 0 : o.som ? 0.3 : o.fem ? 0.58 : 0.42; this.setLids(this.lidBase); J.head.add((this.hair = hair(o.cabelo, o.corCabelo, o.seed || 5)));
    if (evil) this.dress(); else if (o.capuz) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.034, 10, 22, 4.4), mats.blusa); h.position.set(0, 0.235, -0.03); h.rotation.set(1.35, 0, 2.45); h.castShadow = true; J.chest.add(h); }
    this.cara = J.head; if (o.lanterna) this.lanterna();
    if (o.fem) this.objetos();
    this.comeca();
  }
  lanterna() {
    if (this.o.lanterna === 2) { const f = (this.torch = lanternaMalha()); this.lens = f.userData.lente; this.j.haR.add(f); this.mao(1.25, 'R'); return; }
    { const J = this.j, f = new THREE.Group(), m = simple('#26262a', { metalness: 0.5, roughness: 0.4 }), a = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.13, 12), m), b = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.018, 0.05, 14), m); b.position.y = 0.085; this.lens = new THREE.Mesh(new THREE.CircleGeometry(0.025, 16), new THREE.MeshBasicMaterial({ color: 0xfff0d0 })); this.lens.rotation.x = -Math.PI / 2; this.lens.position.y = 0.111; f.add(a, b, this.lens); f.rotation.x = Math.PI; f.position.set(-0.016, -0.066, 0.004); J.haR.add(f); this.mao(1.25, 'R'); this.torch = f; }
  }
  comeca() {
    const { root } = this, { evil } = this.o; this.anim = 'idle'; this.tp = 0; this.t = Math.random() * 9; this.cur = {}; this.phase = 0; this.q = 0; root.traverse((m) => { if (m.isMesh) { m.receiveShadow = true; m.frustumCulled = false; } }); this.setFace(evil ? 'sorriso' : 'neutro'); this.pose('idle', 1, true);
  }
  // ------------------------------------------------------------ corpo baixado (pessoas.js): as mesmas juntas, com as medidas dele
  monta(o) {
    this.o = o; const D = pessoa(o.modelo), root = (this.root = new THREE.Group()), J = (this.j = {}), pos = {}, inv = []; this.k = 1; this.lids = []; this.pele = o.pele || o.modelo;
    for (const q of D.juntas) { const b = new THREE.Bone(), d = pos[q.pai] || [0, 0, 0]; pos[q.n] = q.p; b.position.set(q.p[0] - d[0], q.p[1] - d[1], q.p[2] - d[2]); (q.pai ? J[q.pai] : root).add(b); J[q.n] = b; inv.push(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion(...q.q)).multiply(new THREE.Matrix4().makeTranslation(-q.o[0], -q.o[1], -q.o[2]))); }
    const esq = new THREE.Skeleton(D.juntas.map((q) => J[q.n]), inv), m = materiais(this.pele, o.modelo), eu = new THREE.Matrix4(); this.malhas = D.partes.map((p) => { const s = new THREE.SkinnedMesh(p.g, m[p.mat]); s.castShadow = p.mat !== 'fios' || this.pele !== 'ethan'; s.name = p.mat; root.add(s); s.bind(esq, eu); s.formas = p.formas; return s; });
    this.formas = D.partes[1].formas; this.fv = new Float32Array(this.formas.length); this.caras = o.som ? CARAS_OUTRA : CARAS; this.eyes = [J.olhoL, J.olhoR]; this.eu = {}; for (const n in J) this.eu[n] = new THREE.Euler(); this.om = {}; for (const n of ['L', 'R']) this.om[n] = J.busto.position.clone().add(J['cl' + n].position).add(J['sh' + n].position); this.hq = J.hips.position.y / 0.93; this.hy = J.hips.position.y; this.apoio = 1; this.sola = J.ftL.position.y + J.knL.position.y + J.thL.position.y + J.hips.position.y;
    const e = J.olhoL.position; this.cara = new THREE.Object3D(); this.cara.position.set(0, e.y - 0.0115, e.z - 0.0655); J.head.add(this.cara); this.lidBase = 0; this.fecha = 0; this.garra = 0; this.falando = 0; this.boca = 0; this.mao(0);
    if (o.lanterna) { this.lanterna(); this.torch.position.set(...PEGA.lanterna.p); this.torch.quaternion.set(...PEGA.lanterna.q); } if (o.fem) { this.objetos(); this.naPalma(); } this.mov = new Movimento(this); this.comeca();
  }
  // troca a roupa: 'dia' ou 'pijama' (com os pés descalços). O esqueleto e o rosto são os mesmos
  veste(roupa) {
    const D = this.malhas && pessoa(this.o.modelo); if (!D?.pijama || (this.roupa || 'dia') === roupa) return; this.roupa = roupa; const m = materiais(this.pele, this.o.modelo), c = this.malhas[0], [corpo, pes] = D.pijama, pj = roupa === 'pijama'; c.geometry = pj ? corpo.g : D.partes[0].g; c.material = pj ? m.corpoPijama : m.corpo;
    if (!this.pes) { const s = (this.pes = new THREE.SkinnedMesh(pes.g, m.pes)); s.castShadow = c.castShadow; s.receiveShadow = true; s.frustumCulled = false; s.name = 'pes'; this.root.add(s); s.bind(c.skeleton, new THREE.Matrix4()); } this.pes.visible = pj;
  }
  // debaixo do lençol: do corpo só aparecem os pés
  soPes(on) { for (const m of this.malhas || []) m.visible = !on; }
  // leva a mão n ('L' ou 'R') até um ponto do mundo, com o cotovelo para baixo e para fora. k = quanto (0 a 1). Chamar depois da pose
  // cot: para onde o cotovelo aponta (x para fora, y para cima, z para a frente)
  // o: { dedos: 0 aberta a 1 fechada, punho: [giro da mão em x, y, z, para a esquerda] }
  alcanca(n, alvo, k, cot, o) {
    const J = this.j, sh = J['sh' + n], el = J['el' + n]; this._al = [...(this._al || []), ...['sh', 'el', 'ha'].map((q) => { const r = J[q + n].rotation; return [r, r.x, r.y, r.z]; })]; const L1 = -el.position.y, L2 = -J['ha' + n].position.y + 0.07, s = n === 'L' ? 1 : -1; sh.parent.updateWorldMatrix(true, false); const T = sh.parent.worldToLocal(_v.copy(alvo)).sub(sh.position), D = Math.min((L1 + L2) * 0.995, Math.max(0.12, T.length())), t = T.clone().normalize();
    const al = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + D * D - L2 * L2) / (2 * L1 * D)))), fl = Math.PI - Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + L2 * L2 - D * D) / (2 * L1 * L2)))), polo = cot ? new THREE.Vector3(s * cot[0], cot[1], cot[2]) : new THREE.Vector3(s * 0.55, -1, -0.25); polo.addScaledVector(t, -polo.dot(t)).normalize();
    const u = t.clone().multiplyScalar(Math.cos(al)).addScaledVector(polo, Math.sin(al)), y = u.clone().negate(), z = t.clone().addScaledVector(u, -t.dot(u)).normalize(), x = new THREE.Vector3().crossVectors(y, z), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)), e = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -fl);
    sh.quaternion.slerp(q, k); el.quaternion.slerp(e, k); J['ha' + n].rotation.x *= 1 - k; J['ha' + n].rotation.z *= 1 - k; if (o?.punho) { const r = J['ha' + n].rotation, [a, b, c] = o.punho; r.x += a * k; r.y += s * b * k; r.z += s * c * k; } this.mao(0.2 + ((o?.dedos ?? 0.65) - 0.2) * k, n);
  }
  // põe o pé de apoio no chão e deita a sola: o quadril sobe ou desce o que faltar
  firma(k) {
    const J = this.j, liga = NO_CHAO.has(this.anim) && !this.pisa ? 1 : 0; this.apoio += (liga - this.apoio) * k; if (this.apoio < 0.01) { J.hips.position.y = this.hy; return; }
    const pe = (n, x, y, z) => { _v.set(x, y, z); for (const o of [J['ft' + n], J['kn' + n], J['th' + n], J.hips]) _v.applyQuaternion(o.quaternion).add(o === J.hips ? _z : o.position); return _v.y; }, hl = pe('L', 0, 0, 0), hr = pe('R', 0, 0, 0), m = Math.min(hl, hr);
    for (const [n, h] of [['L', hl], ['R', hr]]) { const f = J['ft' + n].rotation, w = this.apoio * (1 - Math.min(1, Math.max(0, (h - m - 0.02) / 0.09))), chata = Math.max(-0.42, Math.min(0.75, -(J.hips.rotation.x + J['th' + n].rotation.x + J['kn' + n].rotation.x))); f.x += (chata - f.x) * w; }
    let b = 9; for (const n of ['L', 'R']) b = Math.min(b, pe(n, 0, -this.sola, -0.045), pe(n, 0, -this.sola, 0.135)); J.hips.position.y = this.hy + (-b - this.hy) * this.apoio;
  }
  rosto3D(dt, ja) {
    const c = this.caras[this.fk] || {}, F = this.formas, v = this.fv, k = ja ? 1 : 1 - Math.exp(-dt * (this.fk === 'susto' || this.fk === 'grito' ? 26 : this.fk === 'sorriso' ? this.calma || 5 : 9)); const V = this.voz, tv = V ? V.x.currentTime - V.t0 : 0, B = (this.bo ||= {}); let fl = 0; if (V && tv > V.f.N / 100 + 0.1) this.voz = null; else if (V) { boca(V.f, tv, B); fl = B.tem; } this.fl = (this.fl || 0) + ((V ? 1 : 0) - (this.fl || 0)) * (1 - Math.exp(-dt * 9)); const en = V ? B.forca || 0 : 0; this.em = (this.em || 0) + (en - (this.em || 0)) * (1 - Math.exp(-dt * 7)); this.aceno = this.fl * (0.075 * (this.em - 0.45) + 0.012 * Math.sin(this.t * 2.3)); if (V) { this.falando = Math.max(0, this.falando - dt); this.boca *= Math.exp(-dt * 14); } else if (this.falando > 0) { this.falando -= dt; const t = this.t; this.boca = Math.max(0, 0.5 + 0.5 * Math.sin(t * 19.3 + Math.sin(t * 7.1) * 2.2)) * (0.55 + 0.45 * Math.sin(t * 4.7)); } else this.boca *= Math.exp(-dt * 14);
    const R = (this.anim === 'rindo' || (this.anim === 'mx' && this.mx?.rosto)) && this.mov?.vivo ? this.mov.rosto : null; for (let i = 0; i < F.length; i++) { const n = F[i]; let a = c[n] || 0; if (n === 'abre') a = Math.max(a, this.jaw > 0.01 && this.fk !== 'grito' ? this.jaw : 0); v[i] += (a - v[i]) * k; let x = v[i]; if (n[0] === 'v') x = fl ? B[n] || 0 : 0; else if (this.fl > 0.01 && DA_BOCA[n]) x *= 1 - this.fl * DA_BOCA[n]; if (n === 'sobDentro' || n === 'sobFora') x += this.fl * 0.32 * Math.max(0, this.em - 0.5); if (R && !V) x = this.o.fem && !this.o.som ? riLeve(n, x, R) : rindo(n, x, R, this.o.som); if (this.bocejo && n === 'pisca') x = Math.max(x, this.bocejo); if (this.bocejo && n === 'abre') x = Math.max(x, this.bocejo * 0.8); if (n === 'abre') x += this.boca * 0.42; else if (n === 'bico') x += this.boca * 0.25 * (0.5 + 0.5 * Math.sin(this.t * 11)); else if (n === 'pisca') x = Math.max(x, this.fecha, R && !this.o.som ? R[1] * 0.6 : 0); else if (n === 'arregala') x *= 1 - this.fecha; for (const m of this.malhas) if (m.formas.length) m.morphTargetInfluences[i] = x; }
  }
  face0(k) { return (this.faces[k] ||= this.o.fem ? faceAsh(k, this.o.som) : faceTex(k, this.o.skin, !this.o.evil, this.o.corCabelo)); }
  setFace(k, jaw = k === 'grito' ? 1 : 0) { if (this.malhas) { this.fk = k; this.jaw = jaw; return; } if (this.fk !== k) { this.fk = k; this.faceMat.map = this.face0(k); } this.jaw = jaw; }
  setLids(c) { if (this.malhas) { this.fecha = c < 0.02 ? 0 : c; return; } for (const l of this.lids) l.rotation.x = -1.15 + c * 1.55; }

  // faca, copo, celular e escova de dentes que ela pode segurar na mão direita
  objetos() {
    const J = this.j.haR, g = (n, f) => { const q = new THREE.Group(); f(q); q.visible = false; J.add(q); this[n] = q; }, M = (q, geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; q.add(o); return o; };
    g('faca', (q) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0.2, 0.002); s.quadraticCurveTo(0.17, 0.03, 0.1, 0.037); s.lineTo(0, 0.037); s.lineTo(0, 0); const aco = simple('#c9cdd2', { metalness: 0.9, roughness: 0.22 }), l = new THREE.ExtrudeGeometry(s, { depth: 0.0022, bevelEnabled: false }); M(q, l, aco, 0.062, -0.018, -0.001); M(q, new THREE.BoxGeometry(0.115, 0.028, 0.019), simple('#1c1412', { roughness: 0.5 }), 0.005, 0, 0); for (const x of [-0.03, 0.005, 0.04]) M(q, new THREE.CylinderGeometry(0.0035, 0.0035, 0.021, 8), aco, x, 0, 0, Math.PI / 2); q.position.set(-0.014, -0.07, 0.004); q.rotation.set(0, -Math.PI / 2, 0); });
    g('copo', (q) => { M(q, new THREE.CylinderGeometry(0.034, 0.028, 0.105, 20, 1, true), lit(new THREE.MeshStandardMaterial({ color: 0xbfd0d4, transparent: true, opacity: 0.34, roughness: 0.06, side: THREE.DoubleSide })), 0, 0, 0); M(q, new THREE.CylinderGeometry(0.031, 0.0275, 0.06, 20), lit(new THREE.MeshStandardMaterial({ color: 0x9fb6bc, transparent: true, opacity: 0.4, roughness: 0.03 })), 0, -0.018, 0); q.position.set(-0.038, -0.075, 0.012); q.rotation.set(-1.57, 0, 0); });
    g('fone', (q) => { M(q, new THREE.BoxGeometry(0.074, 0.15, 0.009), simple('#111215', { roughness: 0.25 }), 0, 0, 0); const t = M(q, new THREE.PlaneGeometry(0.066, 0.136), new THREE.MeshBasicMaterial({ color: 0x5a86a8 }), 0, 0, 0.0052); t.castShadow = false; q.position.set(-0.03, -0.07, 0.012); q.rotation.set(0.2, 1.57, 0); });
    g('espuma', (q) => { const m = simple('#eef3f2', { roughness: 0.55 }); for (const [x, y, z, r] of [[0.006, 0.0185, 0.0785, 0.0036], [0.0005, 0.0175, 0.079, 0.003], [0.011, 0.02, 0.0765, 0.0028], [-0.006, 0.0185, 0.078, 0.0024], [0.0045, 0.0135, 0.078, 0.0022], [0.0155, 0.0225, 0.0735, 0.0022]]) M(q, new THREE.SphereGeometry(r, 10, 8), m, x, y, z); }); this.j.head.add(this.espuma); g('escova', (q) => { const c = simple('#b9d3d6', { roughness: 0.35 }); M(q, new THREE.CapsuleGeometry(0.0048, 0.1, 3, 8), c, 0.012, 0, 0, 0, 0, Math.PI / 2); M(q, new THREE.CapsuleGeometry(0.0028, 0.03, 3, 8), c, 0.08, 0, 0, 0, 0, Math.PI / 2); M(q, new THREE.BoxGeometry(0.024, 0.011, 0.004), c, 0.105, 0, 0); M(q, new THREE.BoxGeometry(0.021, 0.009, 0.009), simple('#e9ecec', { roughness: 0.9 }), 0.105, 0, 0.006); });
  }
  // no corpo baixado a palma da mão direita olha para o meio do corpo
  naPalma() { for (const n of ['faca', 'copo', 'fone', 'escova']) { this[n].position.set(...PEGA[n].p); this[n].quaternion.set(...PEGA[n].q); } }
  pega(n, m = 'R') { const J = this.j, { d, po } = PEGA[n], s = m === 'L' ? -1 : 1; for (let i = 0; i < 4; i++) { J[`da${m}${i}`].rotation.set(d[i * 4 + 3], 0, s * d[i * 4]); J[`db${m}${i}`].rotation.set(0, 0, s * d[i * 4 + 1]); J[`dc${m}${i}`].rotation.set(0, 0, s * d[i * 4 + 2]); } J['po' + m].rotation.set(po[0], s * po[1], s * po[2]); J['pp' + m].rotation.set(0, 0, s * po[3]); J['pq' + m].rotation.set(0, 0, s * po[4]); }
  diagonal(a, s = -1) { const { q } = PEGA[this.cabo || 'lanterna']; this.torch.quaternion.set(q[0], s * q[1], s * q[2], q[3]).premultiply(_q.setFromAxisAngle(_v.set(1, 0, 0), a)); }
  // com o celular na direita, a lanterna passa para a esquerda
  lanternaNa(esq) { if (!!this.esq === !!esq) return; this.esq = !!esq; const { p, q } = PEGA[this.cabo || 'lanterna'], s = esq ? -1 : 1, f = this.torch; this.j[esq ? 'haL' : 'haR'].add(f); f.position.set(s * p[0], p[1], p[2]); f.quaternion.set(q[0], s * q[1], s * q[2], q[3]); }
  // correndo ou golpeando ela gira a faca na mão: a lâmina sai pelo lado do mindinho e, com o braço no alto, aponta para a frente
  viraFaca(dt, ja) { const f = this.naMao === 'tesoura' ? this.tesoura : this.faca, a = this.arma && (this.crava || this.anim === 'correFaca' || this.anim === 'golpe' || (this.anim === 'mx' && this.mx.id === 'facada')) ? 1 : 0; this.giro = ja ? a : Math.max(0, Math.min(1, (this.giro || 0) + (a ? 1 : -1) * dt / 0.26)); if (!this.arma) return; const k = this.giro * this.giro * (3 - 2 * this.giro); f.quaternion.set(...PEGA.faca.q).multiply(_q.setFromAxisAngle(_v.set(0, 0, 1), Math.PI * k)); f.position.set(...PEGA.faca.p); f.position.addScaledVector(_v.set(1, 0, 0).applyQuaternion(f.quaternion), -0.012 * k); }
  get arma() { return this.naMao === 'faca' || this.naMao === 'tesoura'; }
  // empresta a este corpo um objeto que só a Ashley carrega
  recebe(n, de) { if (this[n]) return; this[n] = de[n].clone(); this[n].visible = false; this.j.haR.add(this[n]); this[n].position.set(...PEGA[n].p); this[n].quaternion.set(...PEGA[n].q); }
  segura(n) { for (const k of ['faca', 'copo', 'fone', 'escova', 'tesoura']) if (this[k]) this[k].visible = k === n; if (this.espuma) this.espuma.visible = n === 'escova'; this.naMao = n || null; }

  // fecha os dedos: 0 = soltos, 1 = punho
  // os dedos aliviam e voltam a fechar no cabo, um par depois do outro
  afrouxa(u) { const J = this.j, m = this.esq ? 'L' : 'R', s = this.esq ? -1 : 1; if (!J.dcR0) return; for (let i = 0; i < 4; i++) { const a = s * (i < 2 ? u.a : u.b); J[`da${m}${i}`].rotation.z -= 0.16 * a; J[`db${m}${i}`].rotation.z -= 0.2 * a; J[`dc${m}${i}`].rotation.z -= 0.08 * a; } J['po' + m].rotation.z -= 0.09 * s * u.a; J['pq' + m].rotation.z -= 0.16 * s * u.b; }
  mao(k, so) { if (this.malhas) { for (const n of so ? [so] : ['L', 'R']) { const s = n === 'L' ? 1 : -1, J = this.j; for (let i = 0; i < 4; i++) { J[`da${n}${i}`].rotation.set((i - 1.5) * 0.05 * (1 - k), 0, -s * (k * 1.05 + (3 - i) * 0.05 * k)); J[`db${n}${i}`].rotation.set(0, 0, -s * k * 1.2); J[`dc${n}${i}`].rotation.set(0, 0, -s * k * 0.75); } { const q = Math.max(0, k * 1.6 - 0.6); J['po' + n].rotation.set(k * 0.1 + q * 0.7, s * q * 0.4, -s * (k * 0.3 - q * 0.6)); J['pp' + n].rotation.set(0, 0, -s * (k * 0.25 + q * 0.35)); J['pq' + n].rotation.set(0, 0, -s * (k * 0.3 + q * 0.75)); } } return; } for (const n of so ? [so] : ['L', 'R']) { const s = n === 'L' ? 1 : -1, J = this.j; for (let i = 0; i < 4; i++) { const q = i * 0.05 - 0.06; J[`da${n}${i}`].rotation.set(q * (1 - k), 0, -s * (0.16 + k * 0.95 + i * 0.03)); J[`db${n}${i}`].rotation.set(0, 0, -s * (0.34 + k * 1.05)); } J['po' + n].rotation.set(-0.62 + k * 0.35, 0, -s * (0.1 + k * 0.7)); } }

  vestido() {
    const t = canvasTex(512, 1024, (g, w, h) => {
      g.fillStyle = '#a9a294'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 5) { g.fillStyle = `rgba(60,52,44,${0.05 + 0.08 * noise(x / w, 0.4, 64)})`; g.fillRect(x, 0, 2, h); }
      const q = g.createLinearGradient(0, h * 0.55, 0, h); q.addColorStop(0, 'rgba(44,32,22,0)'); q.addColorStop(1, 'rgba(30,20,14,.88)'); g.fillStyle = q; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 26; i++) { const x = noise(i * 0.37, 0.6, 32) * w, y = h * (i % 3 ? 0.3 + noise(i * 0.53, 0.2, 32) * 0.65 : 0.03 + noise(i * 0.53, 0.2, 32) * 0.3), r = 14 + noise(i * 0.9, 0.7, 32) * 70, z = g.createRadialGradient(x, y, r * 0.2, x, y, r); z.addColorStop(0, i % 4 ? 'rgba(70,52,34,.38)' : 'rgba(62,14,10,.55)'); z.addColorStop(1, 'rgba(60,40,26,0)'); g.fillStyle = z; g.fillRect(x - r, y - r, r * 2, r * 2); } for (let i = 0; i < 70; i++) { const x = noise(i * 0.41, 0.9, 64) * w, l = 30 + noise(i * 0.23, 0.1, 64) * 190; g.strokeStyle = i % 2 ? 'rgba(48,40,32,.16)' : 'rgba(226,218,200,.13)'; g.lineWidth = 2 + (i % 4) * 2; g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + 14 * Math.sin(i), l * 0.5, x + 6, l); g.stroke(); } for (let i = 0; i < 9; i++) { const x = noise(i * 0.77, 0.5, 32) * w, l = 24 + noise(i * 0.61, 0.3, 32) * 150; g.strokeStyle = 'rgba(54,10,8,.5)'; g.lineWidth = 2.5 + (i % 3) * 1.6; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 3, l); g.stroke(); } g.fillStyle = 'rgba(120,110,92,.55)'; g.fillRect(0, h * 0.268, w, h * 0.014); grime(g, w, h, 0.45, 0.6);
    });
    const f = mat('tecido').normalMap.clone(); f.repeat.set(5, 9); f.needsUpdate = true;
    return lit(new THREE.MeshStandardMaterial({ map: t, normalMap: f, roughness: 0.93, side: THREE.DoubleSide }));
  }

  // saia: um tubo de tecido simulado, preso na cintura e empurrado pelas pernas
  dress() {
    const A = 30, R = 13, p = (this.saia = new Pano(A, R, true, { iter: 7, atrito: 0.978 })), f = new Float32Array(A * R * 3); this.sf = new Float32Array(A * R * 3);
    for (let r = 0; r < R; r++) for (let i = 0; i < A; i++) { const t = r / (R - 1), a = (i / A) * Math.PI * 2, o = (r * A + i) * 3, m = 1 + t * 0.08 * Math.sin(a * 7 + 0.8); f[o] = Math.cos(a) * (0.12 + t * 0.15) * m; f[o + 1] = 0.085 - t * 0.7; f[o + 2] = Math.sin(a) * (0.0845 + t * 0.16) * m; }
    this.cint = f.slice(0, A * 3); this.sr = f; for (let i = 0; i < A; i++) p.fix[i] = 1; p.medir(f, 1); this.se = 1; p.vento = (t, x, y, z, i) => { const k = 0.5 * (i / (A * R)); return [Math.sin(t * 1.9 + z * 6 + i * 0.1) * k, 0, Math.cos(t * 1.5 + x * 6) * k]; };
    this.skirt = p.malha(this.pano, 2, 0.74); this.j.hips.add(this.skirt); this.hp = V(0, -99, 0);
  }
  // onde o pano começa quando ela aparece ou muda de lugar de repente: um tubo em volta das pernas
  saiaInicial() {
    const J = this.j, X = V(1, 0, 0), A = this.saia.c, Rn = this.saia.r, pt = (n) => { const h = J['th' + n], k = J['kn' + n], a = h.position.clone(), b = V(0, -0.44, 0).applyEuler(h.rotation).add(a), c = V(0, -0.43, 0).applyEuler(k.rotation).applyEuler(h.rotation).add(b); return [a, b, c]; }, L = pt('L'), Rr = pt('R'), at = (q, s) => (s < 0.44 ? q[0].clone().lerp(q[1], s / 0.44) : q[1].clone().lerp(q[2], (s - 0.44) / 0.43)), P = this.sf, len = 0.7; let last = null;
    for (let r = 0; r < Rn; r++) {
      const t = r / (Rn - 1), s = Math.max(0, t * (len + 0.09) - 0.09), a = at(L, s), b = at(Rr, s), c = a.clone().add(b).multiplyScalar(0.5); if (t * (len + 0.09) < 0.09) c.y += 0.09 - t * (len + 0.09);
      const nx = at(L, Math.min(0.87, s + 0.05)).add(at(Rr, Math.min(0.87, s + 0.05))).multiplyScalar(0.5), tg = nx.sub(c); if (tg.lengthSq() < 1e-6 || t < 0.12) tg.set(0, -1, 0); tg.normalize(); if (last) tg.lerp(last, 0.45).normalize(); last = tg.clone(); const Z = X.clone().cross(tg).normalize().multiplyScalar(-1), d = a.clone().sub(b), rx = Math.max(0.118 + t * 0.105, Math.abs(d.dot(X)) / 2 + 0.062 + t * 0.03), rz = Math.max(0.09 + t * 0.105, Math.abs(d.dot(Z)) / 2 + 0.058 + t * 0.03);
      for (let i = 0; i < A; i++) { const an = (i / A) * Math.PI * 2, f = 1 + t * 0.07 * Math.sin(an * 7 + 0.8), cx = Math.cos(an) * rx * f, cz = Math.sin(an) * rz * f, j = (r * A + i) * 3; P[j] = c.x + X.x * cx + Z.x * cz; P[j + 1] = c.y + Z.y * cz; P[j + 2] = c.z + Z.z * cz; }
    }
    return P;
  }
  simular(dt) {
    if (!this.root.visible) { this.hp.y = -99; return; }
    const p = this.saia, J = this.j; this.root.updateWorldMatrix(true, true); const M = J.hips.matrixWorld, e = M.elements, s = this.root.scale.x, W = (n, x = 0, y = 0, z = 0) => V(x, y, z).applyMatrix4(J[n].matrixWorld), h = W('hips'), novo = h.distanceTo(this.hp) > 0.4 || s !== this.se || this.novaPose; this.hp.copy(h); this.novaPose = false;
    if (s !== this.se) { this.se = s; p.medir(this.sr, s); }
    const mundo = (F, D, n) => { for (let i = 0; i < n; i++) { const a = i * 3, x = F[a], y = F[a + 1], z = F[a + 2]; D[a] = e[0] * x + e[4] * y + e[8] * z + e[12]; D[a + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; D[a + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; } };
    if (novo) { const F = this.saiaInicial(), D = new Float32Array(F.length); mundo(F, D, p.n); p.por(D); }
    mundo(this.cint, p.p, p.c); p.chao = this.anim === 'carried' ? -1e9 : this.root.getWorldPosition(_g).y + 0.012;
    const C = p.col; C.length = 0; const cap = (a, b, r) => C.push([a.x, a.y, a.z, b.x, b.y, b.z, r * s]), q = {}; for (const n of ['L', 'R']) { const a = W('th' + n), b = W('kn' + n), c = W('ft' + n), d = W('ft' + n, 0, -0.03, 0.13); q[n] = [a, b, c]; cap(a, b, 0.079); cap(b, c, 0.056); cap(c, d, 0.045); } cap(W('hips', -0.045, 0, 0), W('hips', 0.045, 0, 0), 0.092); const meio = (i) => q.L[i].clone().lerp(q.R[i], 0.5); cap(meio(0), meio(1), 0.088); cap(meio(1), meio(2), 0.06); cap(q.L[1], q.R[1], 0.055); cap(q.L[0].clone().lerp(q.L[1], 0.5), q.R[0].clone().lerp(q.R[1], 0.5), 0.07);
    if (novo) for (let i = 0; i < 14; i++) p.passo(); else p.andar(dt); this.inv ||= new THREE.Matrix4();
    this.inv.copy(M).invert(); p.desenhar(this.inv);
  }

  // cada pose devolve ângulos-alvo das juntas
  target(a, t, sp) {
    const s = Math.sin, c = Math.cos, w = this.phase, o = { y: 0.93, hips: [0, 0, 0], spine: [0.02, 0, 0], chest: [0.02 + s(t * 1.6) * 0.012, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], shL: [0.03, 0, 0.1], shR: [0.03, 0, -0.1], elL: [-0.12, 0, 0], elR: [-0.12, 0, 0], haL: [0, 0, 0], haR: [0, 0, 0], thL: [0, 0, 0.02], thR: [0, 0, -0.02], knL: [0.02, 0, 0], knR: [0.02, 0, 0], ftL: [0, 0, 0], ftR: [0, 0, 0] };
    const anda = (A, kn, b = 0) => { o.thL[0] = -s(w) * A - b; o.thR[0] = s(w) * A - b; o.knL[0] = Math.max(0, c(w)) * kn + 0.08 + b; o.knR[0] = Math.max(0, -c(w)) * kn + 0.08 + b; o.y = 0.93 - Math.abs(s(w)) * A * 0.055 - b * 0.06; o.hips[1] = s(w) * 0.08; o.ftL[0] = s(w) * 0.2; o.ftR[0] = -s(w) * 0.2; };
    const agacha = () => { o.y = 0.25; for (const [n, k] of [['L', 1], ['R', -1]]) { o['th' + n] = [-2.35, 0, k * 0.34]; o['kn' + n] = [2.45, 0, 0]; o['ft' + n] = [0.12, 0, 0]; } };
    switch (a) {
      case 'idle': if (this.o.evil) { o.head = [0.05, s(t * 0.4) * 0.05, 0.24 + s(t * 0.7) * 0.03]; o.spine[2] = s(t * 0.8) * 0.02; o.shL[2] = 0.07; o.shR[2] = -0.07; } break;
      case 'walk': anda(0.38, 0.75); if (this.o.evil) { o.spine[0] = 0.14; o.head = [0.12, 0, 0.3]; o.shL[0] = s(w) * 0.12; o.shR[0] = -s(w) * 0.12; } else { o.shL[0] = s(w) * 0.4; } break;
      case 'run': anda(0.95, 1.5, 0.15); if (this.o.evil) { o.spine[0] = 0.5; o.chest[0] = 0.18; o.neck[0] = -0.35; o.head = [-0.3, s(t * 21) * 0.13, 0.32 + s(t * 17) * 0.16]; o.shL = [-1.75 + s(t * 13) * 0.2, 0, 0.22]; o.shR = [-1.6 + s(t * 15 + 2) * 0.24, 0, -0.26]; o.elL[0] = -0.4 + s(t * 19) * 0.2; o.elR[0] = -0.55 + s(t * 16) * 0.2; o.haL[0] = -0.5; o.haR[0] = -0.4; } else { o.spine[0] = 0.18; o.shL[0] = s(w) * 0.85; o.elL[0] = -1.3; } break;
      case 'stalk': anda(0.3, 0.55, 0.12); o.spine[0] = 0.24; o.spine[2] = s(w) * 0.1; o.chest[1] = s(w) * 0.12; o.head = [-0.1, 0.1 * s(t * 3.1), 0.5 + 0.1 * s(t * 9)]; o.shL = [-0.35 + s(w) * 0.1, 0, 0.16]; o.shR = [-0.15, 0, -0.2]; o.elL[0] = -0.75; o.elR[0] = -0.3; o.haL[0] = 0.6; break;
      case 'freeze': o.thL[0] = -0.3; o.knL[0] = 0.35; o.spine[0] = 0.3; o.head = [-0.2, 0, 0.55]; o.shL = [-1.2, 0, 0.2]; o.shR = [-0.9, 0, -0.3]; o.elL[0] = -0.5; o.elR[0] = -0.8; o.haL[0] = -0.5; o.haR[0] = -0.5; break;
      case 'perch': agacha(); o.spine = [0.62, 0, 0]; o.chest[0] = 0.42; o.neck[0] = -0.5; o.head = [-0.5, 0.12 * s(t * 0.9), 0.55 + 0.05 * s(t * 1.3)]; o.shL = [-1.0, 0, 0.12]; o.shR = [-1.0, 0, -0.12]; o.elL[0] = -0.1; o.elR[0] = -0.1; o.haL[0] = -0.7; o.haR[0] = -0.7; break;
      case 'cry': agacha(); o.y = 0.2; o.spine = [0.75 + s(t * 7) * 0.02, 0, 0]; o.chest[0] = 0.45 + s(t * 7) * 0.03; o.neck[0] = 0.3; o.head = [0.35, 0, 0]; o.shL = [-0.55, 0, 0.1]; o.shR = [-0.55, 0, -0.1]; o.elL = [-1.7, 0, -0.7]; o.elR = [-1.7, 0, 0.7]; break;
      case 'dish': agacha(); o.y = 0.2; for (const n of ['L', 'R']) { o['th' + n][0] = -2.55; o['kn' + n][0] = 2.62; } o.spine = [0.42, 0, 0]; o.chest[0] = 0.62; o.neck[0] = -0.45; o.head = [-0.62, 0, 0.75]; o.shL = [-0.7, 0, 0.05]; o.shR = [-0.8, 0, -0.05]; o.elL = [-0.9, 0, -0.35]; o.elR = [-0.7, 0, 0.3]; o.haL[0] = -0.5; o.haR[0] = -0.6; break;
      case 'crouch': o.y = 0.6; o.thL = [-1.5, 0, 0.1]; o.knL[0] = 1.75; o.thR = [-0.7, 0, -0.1]; o.knR[0] = 1.65; o.spine[0] = 0.4; o.neck[0] = -0.2; if (sp > 0.3) { o.thL[0] += s(w) * 0.3; o.thR[0] -= s(w) * 0.3; } break;
      case 'sit': o.y = 0.46; for (const n of ['L', 'R']) { o['th' + n][0] = -1.5; o['kn' + n][0] = 1.5; } o.spine[0] = 0.12; o.shL = [-0.85, 0, -0.25]; o.shR = [-0.85, 0, 0.25]; o.elL[0] = -0.75; o.elR[0] = -0.75; o.neck[0] = 0.04; break;
      case 'lie': o.y = 0.14; o.hips = [-1.5, 0, 0.1]; o.shL = [0.08, 0, 1.0]; o.shR = [0.06, 0, -0.5]; o.elL[0] = -0.12; o.elR[0] = -0.04; o.thL = [-0.3, 0, 0.2]; o.knL[0] = 0.6; o.head = [0, 0.5, 0]; break;
      // ---- a história
      case 'bebe': { const q = 0.5 + 0.5 * s(t * 0.9), b = q > 0.55 ? 1 : q / 0.55; o.shR = [-0.55 - b * 0.55, 0, 0.12]; o.elR = [-1.15 - b * 0.85, 0, 0.35 + b * 0.2]; o.haR = [0.1, 0, 0]; o.head = [-0.05 - b * 0.16, 0, 0]; break; }
      case 'levacopo': anda(0.34, 0.68); o.shL[0] = s(w) * 0.35; o.shR = [-0.5, 0, 0.05]; o.elR = [-1.1, 0, 0.2]; o.head = [0.06, 0, 0]; break;
      case 'assustada': o.y = 0.9; o.hips = [-0.06, 0, 0]; o.spine[0] = -0.1; o.chest[0] = 0.02; o.neck = [0.06, 0, 0]; o.head = [0.1, s(t * 23) * 0.02, 0]; o.clL = [0, 0, 0.2]; o.clR = [0, 0, -0.2]; o.shL = [-0.95, 0, 0.42]; o.shR = [-0.95, 0, -0.42]; o.elL = [-1.95, 0, -0.35]; o.elR = [-1.95, 0, 0.35]; o.haL[0] = -0.5; o.haR[0] = -0.5; o.thL[0] = -0.34; o.knL[0] = 0.5; o.thR[0] = 0.18; o.knR[0] = 0.22; break;
      case 'brava': o.spine[0] = 0.06; o.shL = [0.12, 0, 0.62]; o.elL = [-0.5, 0, -1.55]; o.shR = [-1.2 + s(t * 9) * 0.09, 0, 0.1]; o.elR = [-0.65 + s(t * 9 + 1) * 0.13, 0, 0]; o.haR[0] = -0.1; o.head = [0.05 + s(t * 7) * 0.03, s(t * 3.1) * 0.06, 0]; o.thL[2] = 0.1; o.thR[2] = -0.07; break;
      case 'cintura': if (!this.malhas) { o.shL = [0.12, 0, 0.62]; o.elL = [-0.5, 0, -1.55]; o.shR = [0.12, 0, -0.62]; o.elR = [-0.5, 0, 1.55]; o.hips[2] = 0.05; o.thL[2] = 0.08; o.thR[2] = -0.1; } /* no corpo de verdade, atores.js põe as mãos na cintura */ o.head = [0.05, 0, 0.07]; break;
      case 'rindo': { const r = Math.abs(s(t * 9.5)); o.spine[0] = 0.32 + r * 0.05; o.chest[0] = 0.16 + r * 0.05; o.head = [-0.18 + r * 0.05, 0, 0.12]; o.shL = [-0.62, 0, -0.12]; o.elL = [-1.5, 0, -0.75]; o.shR = [-0.7, 0, 0.1]; o.elR = [-1.6, 0, 0.7]; o.knL[0] = 0.2; o.knR[0] = 0.14; break; }
      case 'conta': { const q = s(t * 1.1) * 0.02; o.spine[0] = 0.12 + q; o.neck[0] = 0.16; o.head = [0.2, 0, 0]; o.shL = [-1.5 + q, 0, 0.14]; o.elL = [-2.05, 0, -0.62]; o.shR = [-1.5 + q, 0, -0.14]; o.elR = [-2.05, 0, 0.62]; o.haL[0] = -0.3; o.haR[0] = -0.3; break; } // de cara na parede, com as mãos nos olhos
      case 'acena': o.shR = [-0.35, 0, -2.35]; o.elR = [-0.5, 0, -0.35 + s(t * 7.5) * 0.42]; o.head = [0, 0, 0.16]; break;
      case 'silencio': o.shR = [-0.95, 0, 0.32]; o.elR = [-2.1, 0, 0.3]; o.haR = [-0.2, 0, 0]; o.head = [0.12, 0, 0.2]; break;
      case 'foneTriste': { const q = Math.max(0, s(t * 0.9)) * s(t * 15) * 0.012; /* o soluço sacode o peito */ o.spine[0] = 0.07 + q; o.chest[0] = 0.09 + q; o.head = [0.05, 0, -0.1]; o.shL = [0.06, 0, 0.1]; break; }
      case 'aoFone': o.shR = [-0.55, 0, -0.32]; o.elR = [-2.28, 0, -0.18]; o.haR = [0.1, 0, 0]; o.head = [0.04, 0, -0.16 + s(t * 0.8) * 0.03]; o.shL = [0.1, 0, 0.12]; break;
      // de cara no vidro: o tronco inclinado para a frente, o queixo erguido
      case 'vidraca': o.y = 0.96; o.spine[0] = 0.16; o.chest[0] = 0.1; o.neck[0] = -0.06; o.head = [-0.3 + s(t * 2.1) * 0.015, s(t * 0.9) * 0.03, s(t * 1.3) * 0.03]; o.thL[0] = -0.24; o.knL[0] = 0.3; o.thR[0] = 0.1; o.knR[0] = 0.12; break;
      case 'batePorta': { const b = this.bate || 0, l = this.bateLado || 1; o.spine = [0.05 + 0.2 * Math.max(0, b), l * (0.18 - 0.5 * b), 0]; o.chest[1] = l * (0.1 - 0.28 * b); o.neck[1] = -l * (0.14 - 0.4 * b); o.head[0] = -0.08 * Math.max(0, b); const f = l > 0 ? 'R' : 'L', p = l > 0 ? 'L' : 'R'; o['sh' + f] = [0.35 * Math.max(0, b), 0, l * -0.18]; o['el' + f][0] = -0.35 - 0.5 * Math.max(0, b); o['th' + p][0] = -0.3 * Math.max(0, b); o['kn' + p][0] = 0.22 * Math.max(0, b); o['th' + f][0] = 0.22 * Math.max(0, b); o['kn' + f][0] = 0.14 * Math.max(0, b); break; }
      case 'empurra': { /* o empurrão sai das pernas: ela recolhe os braços, o tronco vai inteiro para a frente com o pé de trás empurrando, passa do ponto e volta devagar */ const t = this.tp || 0, e = _ss(0.02, 0.13, t), p = _ss(0.13, 0.3, t), v = _ss(0.5, 1.15, t), q = 1 - 0.55 * v; o.y = 0.95 - (0.075 * e + 0.025 * p) * q; o.hips[0] = (0.1 * e + 0.06 * p) * q; o.spine = [0.04 + (0.3 * e + 0.1 * p) * q, 0.09 * p * q, 0]; o.chest = [-0.06 + (0.2 * e + 0.08 * p) * q, 0.12 * p * q, 0]; o.neck[0] = -0.1 - 0.2 * e * q; o.head = [-0.08 - 0.22 * e * q, -0.16 * p * q, 0]; o.shL = [-1.05 - 0.55 * e * q, 0, 0.12 - 0.2 * e]; o.shR = [-1.05 - 0.62 * e * q, 0, -0.12 + 0.2 * e]; o.elL[0] = -1.35 + 1.25 * e - 0.5 * v; o.elR[0] = -1.35 + 1.25 * e - 0.6 * v; o.haL[0] = -0.7 - 0.5 * e * q; o.haR[0] = -0.7 - 0.5 * e * q; o.thL[0] = -0.3 - (0.5 * e + 0.1 * p) * q; o.knL[0] = 0.35 + (0.4 * e + 0.12 * p) * q; o.ftL = [-0.05 - 0.05 * e * q, 0, 0]; o.thR[0] = 0.06 + (0.21 * e + 0.03 * p) * q; o.knR[0] = 0.2 - 0.14 * e * q; o.ftR = [0.1 + 0.5 * e * q, 0, 0]; break; }
      case 'andaFaca': anda(0.3, 0.55, 0.05); o.spine[0] = 0.1; o.spine[2] = s(w) * 0.05; o.head = [0.12, 0.05 * s(t * 1.3), 0.26 + 0.04 * s(t * 2.1)]; o.shL[0] = s(w) * 0.16; o.shR = [-0.12, 0, -0.16]; o.elR = [-0.42, 0, 0]; break;
      case 'correFone': anda(0.98, 1.5, 0.14); o.spine[0] = 0.3; o.chest[0] = 0.08; o.neck[0] = -0.2; o.head = [-0.1, 0, 0]; o.shR = [-0.42 + s(w * 2) * 0.1, 0, -0.16]; o.elR = [-1.72 + s(w * 2) * 0.08, 0, 0.1]; o.haR = [0.1, 0, 0]; break; /* corre com o celular na altura do peito */
      case 'correFaca': anda(0.98, 1.5, 0.14); o.spine[0] = 0.3; o.chest[0] = 0.08; o.neck[0] = -0.2; o.head = [-0.14, 0.05 * s(t * 11), 0.12]; o.shL[0] = s(w) * 0.9; o.elL[0] = -1.35; if (this.malhas) { o.shR = [-2.3 + s(w * 2) * 0.12, 0, -0.38]; o.elR = [-1.4, 0, 0]; o.haR = [0.2, 0, 0]; } else { o.shR = [-2.25 + s(w * 2) * 0.2, 0, -0.32]; o.elR = [-1.15, 0, 0.1]; o.haR = [0.2, 0, 0]; } break;
      case 'golpe': { const q = Math.min(1, (this.tp || 0) * 3.4); o.spine[0] = 0.1 + q * 0.4; o.shR = [-2.75 + q * 2.0, 0, -0.1 + q * 0.25]; o.elR = [-0.9 + q * 0.6, 0, 0]; if (this.malhas) { o.shR = [-2.6 + q * 1.35, 0, -0.2 + q * 0.3]; o.elR = [-1.2 + q * 0.75, 0, 0]; } o.shL = [-1.3, 0, 0.1]; o.elL[0] = -0.4; o.head = [-0.15, 0, 0.1]; o.thL[0] = -0.5; o.knL[0] = 0.5; o.thR[0] = 0.3; break; }
      case 'espia': o.spine = [0.1, 0, -0.42]; o.chest[2] = -0.18; o.neck[2] = 0.12; o.head = [0, 0, 0.42]; o.shL = [-0.9, 0, 0.5]; o.elL = [-1.3, 0, -0.3]; o.shR = [0.05, 0, -0.1]; break;
      case 'rasteja': o.y = 0.28; o.hips = [1.42, 0, s(w) * 0.1]; o.spine[0] = -0.12; o.chest[0] = -0.2; o.neck[0] = -0.55; o.head = [-0.6, 0, 0.2]; o.shL = [-2.3 + s(w) * 0.5, 0, 0.3]; o.shR = [-2.3 - s(w) * 0.5, 0, -0.3]; o.elL = [-0.9, 0, 0]; o.elR = [-0.9, 0, 0]; o.thL = [-0.5 - s(w) * 0.5, 0, 0.35]; o.thR = [-0.5 + s(w) * 0.5, 0, -0.35]; o.knL[0] = 1.1; o.knR[0] = 1.1; break;
      case 'escala': o.y = 0.94; o.spine[0] = -0.06; o.head = [-0.55, 0, 0]; o.shL = [-2.95, 0, 0.12]; o.shR = [-2.95, 0, -0.12]; o.elL[0] = -0.5 - 0.35 * s(t * 5); o.elR[0] = -0.5 + 0.35 * s(t * 5); o.thL[0] = -0.9 - 0.4 * s(t * 5); o.knL[0] = 1.3; o.thR[0] = -0.35 + 0.4 * s(t * 5); o.knR[0] = 0.8; break;
      case 'agoniza': { const q = s(t * 13) * 0.07; o.y = 0.47; o.thL = [0.1, 0, 0.14]; o.thR = [0.1, 0, -0.14]; o.knL[0] = 1.5; o.knR[0] = 1.5; o.ftL[0] = 0.9; o.ftR[0] = 0.9; o.spine = [0.4 + q, 0, q]; o.chest = [0.3 - q, 0, 0]; o.neck[0] = -0.35; o.head = [-0.75 + q * 2, q, 0.2]; o.shL = [-0.7, 0, 0.3]; o.shR = [-0.7, 0, -0.3]; o.elL = [-1.9, 0, -0.55]; o.elR = [-1.9, 0, 0.55]; break; }
      // sentada sobre os calcanhares, com alguém deitado no colo. E quem está deitado ali
      case 'colo': o.y = 0.27; o.thL = [-1.36, 0, 0.1]; o.thR = [-1.36, 0, -0.1]; o.knL[0] = 2.6; o.knR[0] = 2.6; o.ftL[0] = 0.75; o.ftR[0] = 0.75; o.spine[0] = 0.12 + s(t * 0.7) * 0.012; o.chest[0] = 0.08; o.head = [0.1, 0, 0.06]; o.shL = [-0.6, 0, 0.1]; o.shR = [-0.6, 0, -0.1]; o.elL[0] = -0.6; o.elR[0] = -0.6; break;
      case 'noColo': o.y = 0.13; o.hips = [-1.52, 0, 0]; o.spine[0] = 0.2; o.chest[0] = 0.12; o.neck[0] = -0.08; o.head = [-0.12, 0.3, 0]; o.shL = [0.02, 0, 0.32]; o.elL = [-0.15, 0, -0.1]; o.shR = [0.05, 0, -0.35]; o.elR = [-0.2, 0, 0.1]; o.thL = [0.02, 0, 0.06]; o.thR = [0, 0, -0.1]; o.knL[0] = 0.06; break;
      case 'encolhe': o.y = 0.45; o.knL[0] = 1.62; o.knR[0] = 1.62; o.thL[0] = -0.12; o.thR[0] = -0.12; o.ftL[0] = 0.9; o.ftR[0] = 0.9; o.spine[0] = 0.52 + s(t * 1.9) * 0.05; o.chest[0] = 0.3; o.neck[0] = 0.3; o.head = [0.34 + s(t * 21) * 0.012, s(t * 1.3) * 0.12, s(t * 17) * 0.012]; o.shL = [-0.8, 0, 0.05]; o.shR = [-0.8, 0, -0.05]; o.elL[0] = -1.9; o.elR[0] = -1.9; break;
      case 'ajoelhada': o.y = 0.47; o.knL[0] = 1.5; o.knR[0] = 1.5; o.ftL[0] = 0.9; o.ftR[0] = 0.9; o.spine[0] = 0.16; o.head = [0.14, 0, 0]; o.shL = [-0.3, 0, 0.05]; o.shR = [-0.3, 0, -0.05]; o.elL[0] = -0.5; o.elR[0] = -0.5; break;
      case 'abraca': o.spine[0] = 0.12; o.shL = [-1.42, 0, 0.12]; o.elL = [-0.3, 0, -1.5]; o.shR = [-0.98, 0, -0.12]; o.elR = [-0.3, 0, 1.45]; o.haL = [0, 0, -0.35]; o.haR = [0, 0, 0.35]; o.head = [0.1, 0, 0.25]; break;
      case 'dorme': o.y = 0.14; o.hips = [-1.5, 0, 0]; o.shL = [0.1, 0, 0.3]; o.elL = [-0.12, 0, -0.1]; o.shR = [0.1, 0, -0.25]; o.elR = [-0.12, 0, 0.1]; o.head = [0.1, 0.35, 0]; o.knL[0] = 0.25; break;
      case 'carried': o.y = 0; o.hips = [0, 0, 0]; o.spine[0] = 0.18; o.chest[0] = 0.1; o.neck = [0.1, -0.2, 0]; o.head = [0.05, -0.55, -0.12]; o.thL[0] = -0.85; o.thR[0] = -0.75; o.knL[0] = 1.45; o.knR[0] = 1.5; o.shL = [-0.3, 0, -0.02]; o.elL = [-0.35, 0, -0.75]; o.haL = [0.35, 0, 0]; o.shR = [-0.35, 0, 0.0]; o.elR = [-0.4, 0, 0.6]; o.haR = [0.4, 0, 0]; break;
    }
    if (this.o.som && (a === 'idle' || a === 'walk')) { o.head = [0.1, s(t * 0.4) * 0.05, 0.2 + s(t * 0.7) * 0.03]; o.shL[2] = 0.05; o.shR[2] = -0.05; o.chest[0] += 0.05; if (a === 'walk') { o.shL[0] *= 0.35; o.shR[0] *= 0.35; } }
    if (this.naMao && ['idle', 'walk', 'run'].includes(a)) { if (this.arma) { o.shR = [-0.1, 0, -0.14]; o.elR = [-0.35, 0, 0]; } }
    const G = this.malhas && gravado(a), e = G && { spine: [o.spine[0] - 0.02, o.spine[1], o.spine[2]], chest: [o.chest[0] - 0.02 - s(t * 1.6) * 0.012, o.chest[1], o.chest[2]], neck: [...o.neck], head: [...o.head] };
    if (this.malhas) { this.gente(a, o, t); this.anda(a, o, sp); if (G) Object.assign(o, e); }
    // na mão de quem joga: o braço vai um pouco à frente e o pulso é que aponta para o chão
    if (this.o.lanterna && this.euMesmo) { const p = this.pitch || 0, k = Math.max(0, Math.min(1, -p / 0.9)), sh = -0.35 - 0.2 * k, ha = 0.22 + 0.3 * k, dir = this.esq && ['sh', 'el', 'ha'].map((n) => o[n + 'R']); o.shR = [sh, 0, -0.06]; o.elR = [Math.min(-0.06, -p * 0.55 - 0.5 - sh - ha), 0, 0]; o.haR = [ha, 0, 0]; const u = this.vida; if (u) { o.shR = [sh - u.y * 2.6 + u.z * 2.4, u.ry * 0.5, -0.06 - u.x * 3]; o.elR[0] = Math.min(-0.06, o.elR[0] - u.y * 3.4 + u.rx * 0.4); o.elR[1] = u.x * 1.6; o.haR = [ha + u.rx * 1.3, u.ry * 1.2, u.rz * 1.3]; } if (dir) ['sh', 'el', 'ha'].forEach((n, i) => { const v = o[n + 'R']; o[n + 'L'] = [v[0], -v[1], -v[2]]; o[n + 'R'] = dir[i]; }); } else if (this.o.lanterna && this.malhas && a !== 'lie') { const p = this.pitch || 0; o.shR = [-0.12 - p * 0.45, 0, -0.1]; o.elR = [-0.6 - p * 0.45, 0, 0]; o.haR = [0.22, 0, 0]; } else if (this.o.lanterna && a !== 'lie') { o.shR = [-0.75 - (this.pitch || 0) * 0.6, 0, -0.05]; o.elR = [-0.75, 0, 0.05]; o.haR = [0, 0, 0]; }
    if (this.malhas && BRACOS[a]) { const q = 0.5 + 0.5 * s(t * 0.9), b = a !== 'bebe' || q > 0.55 ? 1 : q / 0.55, B = (!this.o.fem && BRACOS_ELE[a]) || BRACOS[a]; for (const n in B) ['sh', 'el', 'ha'].forEach((k, i) => { const v = B[n][i], w = [[-0.55, 0, 0.12], [-1.15, 0, 0.35], [0.1, 0, 0]][i]; o[k + n] = b === 1 ? [...v] : v.map((x, j) => w[j] + (x - w[j]) * b); }); if (a === 'escova') { const q = (0.5 + 0.5 * s(t * 20)) * (0.55 + 0.45 * Math.abs(s(t * 0.9))); ['sh', 'el', 'ha'].forEach((k, i) => { o[k + 'R'] = o[k + 'R'].map((v, j) => v + VAIVEM[i][j] * q); }); o.head = [0.12, 0, -0.05]; } }
    if (this.torce) { o.spine[1] = (o.spine[1] || 0) + this.torce * 0.45; o.chest[1] = (o.chest[1] || 0) + this.torce * 0.55; } if (this.debruca) { o.spine[0] += this.debruca * 0.55; o.chest[0] += this.debruca * 0.45; }
    return o;
  }
  // poses que no corpo baixado pedem outros ângulos: ombros mais largos, braços e mãos com o tamanho de gente
  gente(a, o, t) {
    const s = Math.sin, r = s(t * 1.6), lados = [['L', 1], ['R', -1]];
    switch (a) {
      case 'idle': o.hips = [0, 0, s(t * 0.45) * 0.012]; o.spine[2] -= s(t * 0.45) * 0.016; for (const [n, k] of lados) { o['sh' + n] = [0.04 + r * 0.008, 0, k * (0.09 + r * 0.006)]; o['el' + n] = [-0.2, 0, 0]; o['ha' + n] = [0, 0, k * -0.06]; } o.head[1] += s(t * 0.31) * 0.05; break;
      case 'sit': this.sentada(o, r); break;
      // no duto: de bruços, apoiada nos antebraços, um cotovelo de cada vez
      case 'rasteja': { const w = this.phase, b = s(w) * 0.3; o.y = 0.16; o.hips = [1.44, 0, s(w) * 0.09]; o.spine = [-0.26, 0, -s(w) * 0.1]; o.chest = [-0.32, 0, -s(w) * 0.08]; o.neck = [-0.42, 0, 0]; o.head = [-0.5 + s(t * 0.9) * 0.03, 0, 0.12]; for (const [n, k] of lados) { const e = b * k; o['sh' + n] = [-1.12 - e, 0, k * 0.14]; o['el' + n] = [-1.32 + e * 0.9, k * -1.25, 0]; o['ha' + n] = [0, 0, k * 0.12]; o['th' + n] = [0.06 - Math.max(0, -e) * 0.5, 0, k * 0.17]; o['kn' + n] = [0.12 + Math.max(0, -e) * 1.6, 0, 0]; o['ft' + n] = [1.05, 0, 0]; } break; }
      case 'espreita': o.thL = [-2.1, 0, 0.5]; o.knL[0] = 2.15; o.thR = [-0.9, 0, -0.2]; o.knR[0] = 2.45; o.spine = [1.4, 0, 0.1]; o.chest = [1.05, 0, 0.3]; o.neck = [-1.1, 0, 0.3]; o.head = [-1.45, 0, 0.6]; o.shL = [-1.9, 0, 0.3]; o.shR = [-1.9, 0, -0.3]; o.elL[0] = -0.3; o.elR[0] = -0.3; break; // um joelho no chão, o tronco dobrado e a cabeça de lado, para olhar embaixo de um móvel
      case 'crouch': o.thL = [-1.62, 0, 0.12]; o.knL[0] = 1.72; o.thR = [-0.42, 0, -0.08]; o.knR[0] = 1.98; o.spine[0] = 0.3; o.chest[0] = 0.12; o.neck[0] = -0.18; o.head[0] = -0.12; o.shL = [-0.62, 0, -0.02]; o.elL = [-0.95, -0.9, 0]; o.haL = [0, 0, 0.2]; o.shR = [-0.35, 0, -0.1]; o.elR = [-0.8, 0.5, 0]; break;
    }
  }
  // quantos radianos do ciclo (2π = dois passos) cada metro andado vale. Devagar, o passo encurta até quase nada
  ritmo(v, corre) { if (!this.malhas) return corre ? 2.5 : 3.5; { const p = usaPasso(this.anim) || (this.anim === 'idle' && usaPasso('walk')); if (p) return (Math.PI * 2) / this.mov.passada(p, this.vs || 0); } if (this.anim === 'quatro') { this.vq = this.vq > 0.2 ? this.vq + (v - this.vq) * 0.08 : v; if (this.solo4) { const [nat, e, a, b] = DE4[this.solo4]; return (Math.PI * 2) / (passadaMx(this.o.modelo, this.solo4) * Math.max(a, Math.min(b, (Math.max(0.05, this.vq) / nat) ** e))); } return Math.PI / meioCiclo(this.vq); } return Math.PI / this.compasso(this.gp || ANDAR[this.anim]?.quadril && ANDAR[this.anim] || ANDAR.walk); }
  compasso(g) { const v = this.vs || 0; return (this.perna ||= -(this.j.knL.position.y + this.j.ftL.position.y) / 0.803) * Math.max(0.17, g.passo[0] * Math.min(1, v / 0.75) ** 0.7 + g.passo[1] * Math.min(4.3, v)); }
  // o jeito de andar de agora. Entre parar, andar e correr nada muda de repente: a velocidade e as medidas do passo escorregam de uma para outra
  // De quatro: devagar ela engatinha, no trote é a corrida gravada, e acima disso (e no teto) o galope. Com folga entre um e outro, para não ficar trocando
  escolhe4() { const v = this.vq || this.vs || 0, s = this.solo4; if (this.noTeto || !passadaMx(this.o.modelo, 'correQuatro') || v > (s ? 4.2 : 3.7)) return null; const lim = this.rasteira ? 1.3 : 0.62; return v < (s === 'engatinha' ? lim + 0.14 : lim) ? 'engatinha' : 'correQuatro'; }
  passada(a, dt, snap) {
    const v = this.speed || 0; this.vs = snap ? v : (this.vs || 0) + (v - (this.vs || 0)) * (1 - Math.exp(-dt * 13)); if (this.vs < 0.004) this.vs = 0; const alvo = this.euMesmo && a === 'crouch' ? AGACHA : ANDAR[a]; if (!alvo?.quadril) return;
    const L = { run: ANDAR.walk, correFaca: ANDAR.andaFaca }[a] || alvo, q = L === alvo ? 1 : _ss(1.2, 2.7, this.vs), k = snap || !this.gp ? 1 : 1 - Math.exp(-dt * 7), g = (this.gp ||= { passo: [0, 0] }); for (const n of CAMPOS) { const x = L[n] + (alvo[n] - L[n]) * q; g[n] = (g[n] ?? x) + (x - (g[n] ?? x)) * k; } for (const i of [0, 1]) { const x = L.passo[i] + (alvo.passo[i] - L.passo[i]) * q; g.passo[i] += (x - g.passo[i]) * k; }
  }
  // andar e correr com o pé preso no chão: calcula onde cada pé pisa e dobra quadril, joelho e tornozelo para chegar lá
  anda(a, o, sp) {
    this.pisa = 0; this.lx = 0; this.solo4 = a === 'quatro' && this.malhas ? this.escolhe4() : null; if (a === 'quatro' && this.malhas) { this.pisa = 2; galope(this, o); return; } if (a === 'duto' && this.duto) { this.noDuto(o, this.duto); return; } if (a === 'escala' && this.salto) { this.noSalto(o, this.salto); return; } if (NA_CAMA.has(a) && this.cama) { if (this.cama.corpo3) this.pisa = 2; else this.naCama(o, this.cama); return; } if (!ANDAR[a] || (a === 'crouch' && sp < 0.25 && !this.euMesmo)) return;
    const g = this.gp, leva = ANDAR[a].leva, J = this.j, s = Math.sin, c = Math.cos, w = this.phase, L1 = -J.knL.position.y, L2 = -J.ftL.position.y, ha = this.sola, D = g.apoio, v = this.vs || 0, ciclo = 2 * this.compasso(g), co = _ss(0.56, 0.44, D), m = Math.min(1, v / 0.6), M = m * m * (3 - 2 * m), forca = Math.min(1.2, 0.5 + v * 0.42) * M; this.pisa = 1;
    // o quadril cai para o lado da perna que está no ar, vai para cima da que apoia e gira com o passo; o peito faz o contrário
    const cn = ciclo / this.perna, y = this.hq * 0.93 * (g.quadril + (1 - g.quadril) * 0.5 * (1 - M) - g.desce * cn * cn) - c(2 * w - g.fase) * g.bob * cn * cn * M, giro = g.tronco * c(w - 0.25) * M, cai0 = s(w - 0.6) * (0.045 + 0.02 * co) * M, inc = g.incl * (0.35 + 0.65 * M); this.lx = s(w - 0.6) * (0.021 - 0.006 * co) * M; o.y = y / this.hq;
    o.hips = [inc * 0.12, -giro * 0.6, cai0]; o.spine = [inc * 0.6, giro * 0.85, -cai0 * 0.75]; o.chest = [inc * 0.28 + s(this.t * 1.6) * 0.01, giro * 0.95, -cai0 * 0.45]; const passoCabeca = -c(2 * w + 0.2) * 0.014 * M;
    if (!this.o.som && a !== 'stalk') { o.neck = [-inc * 0.4 + passoCabeca, -giro * 0.55, cai0 * 0.1]; o.head = [(o.head[0] || 0) - inc * 0.4 + 0.03 * (1 - co), -giro * 0.65 + (o.head[1] || 0), (o.head[2] || 0) + cai0 * 0.1]; } else { o.neck[1] = -giro * 0.55; o.head = [o.head[0] + passoCabeca, (o.head[1] || 0) - giro * 0.65, o.head[2]]; }
    for (const [n, f0, lado] of [['L', 0, 1], ['R', 0.5, -1]]) {
      const f = (((w / (2 * Math.PI) + f0) % 1) + 1) % 1, bola = 0.115, calc = 0.05; let z, h, p;
      // tornozelo com o pé inclinado: gira na ponta (p > 0) ou no calcanhar (p < 0)
      const pe = (q, pp) => (pp > 0 ? [q + bola - bola * c(pp) + ha * s(pp), bola * s(pp) + ha * c(pp)] : [q - calc + calc * c(pp) + ha * s(pp), ha * c(pp) - calc * s(pp)]), cai = g.cai * M, solta = g.ponta * M, ini = ciclo * D * 0.5 * (g.ini + (1 - g.ini) * (1 - M)), fimZ = ini - ciclo * D;
      if (f < D) { const u = f / D, q = Math.min(1, u / 0.16); p = u < 0.16 ? cai * (1 - q * q * (3 - 2 * q)) : u > g.sobe ? solta * ((u - g.sobe) / (1 - g.sobe)) ** g.exp : 0; [z, h] = pe(ini - ciclo * f, p); }
      else { const u = (f - D) / (1 - D), u2 = u * u, u3 = u2 * u, e = 3 * u2 - 2 * u3, r = -ciclo * (1 - D), [z0, h0] = pe(fimZ, solta), [z1, h1] = pe(ini, cai); z = (1 - e) * z0 + e * z1 + ((u3 - 2 * u2 + u) * g.r0 + (u3 - u2) * g.r1) * r; h = h0 + (h1 - h0) * e + g.alto * M * Math.sin(Math.PI * Math.min(1, u ** g.pico)) ** g.forma; p = solta * (1 - u) ** 1.5 * (1 + g.chuta * u) + cai * e; } // o pé sai e volta quase na velocidade do chão
      // a perna nunca estica de uma vez: perto do limite ela vai cedendo
      const hy = y + J['th' + n].position.y, dy = hy - h, L = L1 + L2, d0 = Math.hypot(z, dy), d1 = L * 0.984, d = d0 < d1 ? Math.max(d0, Math.abs(L1 - L2) + 0.02) : d1 + L * 0.0152 * (1 - Math.exp((d1 - d0) / (L * 0.0152))), al = Math.atan2(z, dy), be = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)))), kn = Math.PI - Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2)))), th = -(al + be);
      o['th' + n] = [th - o.hips[0], giro * 0.6 + lado * 0.075, -cai0 - this.lx / L + lado * (0.012 - 0.036 * M)]; o['kn' + n] = [kn, 0, 0]; o['ft' + n] = [Math.max(-0.75, Math.min(0.95, p - th - kn)), 0, 0];
      // os braços vêm atrasados: primeiro o ombro, depois o cotovelo e por último a mão. O esquerdo balança um pouco mais
      if (leva === 2 || (leva && n === 'R')) continue; const A = g.braco * forca * (n === 'L' ? 1.04 : 0.93), b = lado * c(w - 0.32), at = lado * c(w - 0.85), am = lado * c(w - 1.3), sobe = Math.max(0, -b), solto = 0.09 * (1 - co) + 0.15 * co;
      o['sh' + n] = [A * (b > 0 ? b * 0.86 : b * (1.05 - 0.3 * co)) + 0.05 + 0.07 * co - inc * 0.25, -lado * sobe * A * (0.35 - 0.17 * co), lado * (solto - sobe * A * 0.14)]; o['el' + n] = [-g.cot - Math.max(0, -at) * A * (0.75 - 0.52 * co) - Math.max(0, at) * A * 0.12, 0, -lado * 0.05 * co]; o['ha' + n] = [am * A * 0.16, 0, lado * am * A * 0.12];
    }
  }
  // deitada dentro do duto: as mãos agarram a borda da abertura e a cabeça sai entre elas.
  // cai = o tronco passa da borda e pende para fora;
  // d: borda = distância da raiz até a parede; m = quanto cada mão já saiu e agarrou; larga = mãos recolhendo; ergue = levanta a cabeça; olha = [lado, altura]; tomba = inclina a cabeça
  noDuto(o, d) {
    this.pisa = 2; this.tp = 9; const J = this.j, s = Math.sin, c = Math.cos, PI = Math.PI, ar = s(this.t * 1.9) * 0.012, lim = (v) => Math.max(-1, Math.min(1, v)), gira = (yy, z, a) => [yy * c(a) - z * s(a), yy * s(a) + z * c(a)], y = 0.12, q = d.cai || 0, H = 1.56 + 0.16 * q, S = -0.05 + ar + 0.2 * q, C = -0.1 - ar + 0.1 * q, T = H + S + C, u = d.ergue; o.y = y / this.hq;
    o.hips = [H, 0, 0]; o.spine = [S, 0, 0]; o.chest = [C, 0, 0]; const nw = 1.28 - u * 0.5, hw = 0.7 + (d.olha[1] - 0.7) * u; o.neck = [nw - T, d.olha[0] * 0.3 * u, d.tomba * 0.35]; o.head = [hw - nw, d.olha[0] * 0.7 * u, d.tomba * 0.65]; o.thL = [0.02 - 0.16 * q, 0, 0.05]; o.thR = [0.02 - 0.16 * q, 0, -0.05]; o.knL = [0.1, 0, 0]; o.knR = [0.1, 0, 0]; o.ftL = [1.1, 0, 0]; o.ftR = [1.1, 0, 0];
    let [sy, sz] = gira(J.spine.position.y, J.spine.position.z, H); { const [a, b] = gira(J.chest.position.y, J.chest.position.z, H + S); sy += a; sz += b; }
    for (const [n, k, i] of [['L', 1, 0], ['R', -1, 1]]) {
      const m = d.m[i], a1 = Math.min(1, m / 0.6), a2 = Math.max(0, (m - 0.6) / 0.4), q0 = this.om[n], [ay, az] = gira(q0.y, q0.z, T), oy = y + sy + ay, oz = sz + az, L1 = -J['el' + n].position.y, L2 = -J['ha' + n].position.y;
      const z = d.borda - 0.36 + 0.4 * a1 - 0.075 * a2 - 0.42 * d.larga - oz, h = 0.05 + 0.1 * s(a1 * PI * 0.62) * (1 - a2) + 0.006 * a2, dy = oy - h, D = Math.min((L1 + L2) * 0.998, Math.max(0.09, Math.hypot(z, dy))), al = Math.atan2(z, dy), be = Math.acos(lim((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D))), el = -(PI - Math.acos(lim((L1 * L1 + L2 * L2 - D * D) / (2 * L1 * L2)))), up = be - al, F = up + el;
      o['sh' + n] = [up - T, 0, k * 0.1]; o['el' + n] = [el, k * -1.45, 0]; o['ha' + n] = [0, 0, k * Math.max(-0.7, Math.min(1.2, PI / 2 + F - 0.1 - 0.25 * a2))];
    }
  }
  // subindo para o duto: a raiz é o quadril. d: T = tronco; pe = pés no chão (altura do quadril) ou null; L, kn = coxas e joelhos soltos; mao = [altura, frente] dos pulsos na borda; solta = braços livres
  noSalto(o, d) {
    this.pisa = 2; const J = this.j, s = Math.sin, c = Math.cos, PI = Math.PI, lim = (v) => Math.max(-1, Math.min(1, v)), gira = (yy, z, a) => [yy * c(a) - z * s(a), yy * s(a) + z * c(a)], ik = (z, dy, L1, L2) => { const D = Math.min((L1 + L2) * 0.998, Math.max(0.09, Math.hypot(z, dy))); return [Math.atan2(z, dy), Math.acos(lim((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D))), PI - Math.acos(lim((L1 * L1 + L2 * L2 - D * D) / (2 * L1 * L2)))]; }, T = d.T, H = T * 0.8, S = T * 0.12, C = T * 0.08; o.y = 0; o.hips = [H, 0, 0]; o.spine = [S, 0, 0]; o.chest = [C, 0, 0]; o.neck = [-0.25 - T * 0.3, 0, 0]; o.head = [-0.3 - T * 0.2 + d.baixa, 0, 0];
    let [sy, sz] = gira(J.spine.position.y, J.spine.position.z, H); { const [a, b] = gira(J.chest.position.y, J.chest.position.z, H + S); sy += a; sz += b; }
    for (const [n, k, i] of [['L', 1, 0], ['R', -1, 1]]) {
      if (d.pe) { const [ty, tz] = gira(J['th' + n].position.y, J['th' + n].position.z, H), [al, be, kn] = ik(0.02 + i * 0.05 - tz, d.pe + ty - this.sola, -J['kn' + n].position.y, -J['ft' + n].position.y); const th = -(al + be); o['th' + n] = [th - H, 0, k * 0.08]; o['kn' + n] = [kn, 0, 0]; o['ft' + n] = [Math.max(-0.75, -th - kn), 0, 0]; } else { o['th' + n] = [d.L[i] - H, 0, k * 0.05]; o['kn' + n] = [d.kn[i], 0, 0]; o['ft' + n] = [0.75, 0, 0]; }
      const q0 = this.om[n], [ay, az] = gira(q0.y, q0.z, T), [al, be, fl] = ik(d.mao[1] - sz - az, sy + ay - d.mao[0], -J['el' + n].position.y, -J['ha' + n].position.y), up = be - al, F = up - fl, w = d.solta; o['sh' + n] = [(up - T) * (1 - w) + 0.6 * w, 0, k * 0.1]; o['el' + n] = [-fl * (1 - w) - 0.7 * w, k * -1.45 * (1 - w), 0]; o['ha' + n] = [0, 0, k * Math.max(-0.75, Math.min(1.2, PI / 2 + F - 0.2)) * (1 - w)];
    }
  }
  // deitando, sentando e levantando da cama: tudo vem de uma linha do tempo (cama.js). A raiz fica no chão, embaixo do quadril
  naCama(o, d) {
    this.pisa = 2; this.tp = 9; const J = this.j, s = Math.sin, c = Math.cos, PI = Math.PI, r = s(this.t * 1.6), lim = (v) => Math.max(-1, Math.min(1, v)), gira = (yy, z, a) => [yy * c(a) - z * s(a), yy * s(a) + z * c(a)], ik = (z, dy, L1, L2) => { const D = Math.min((L1 + L2) * 0.997, Math.max(0.09, Math.hypot(z, dy))); return [Math.atan2(z, dy), Math.acos(lim((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D))), PI - Math.acos(lim((L1 * L1 + L2 * L2 - D * D) / (2 * L1 * L2)))]; };
    const H = d.T - d.c, S = d.c * 0.6 + r * 0.006, C = d.c * 0.4 + r * 0.01, T = d.T + r * 0.016, w = Math.max(-0.95, Math.min(0.95, d.cab - T)); o.y = d.q / this.hq; o.hips = [H, 0, 0]; o.spine = [S, 0, 0]; o.chest = [C, 0, 0]; o.neck = [w * 0.5, 0, 0]; o.head = [w * 0.5, 0, 0];
    let [sy, sz] = gira(J.spine.position.y, J.spine.position.z, H); { const [a, b] = gira(J.chest.position.y, J.chest.position.z, H + S); sy += a; sz += b; }
    for (const [n, k] of [['L', 1], ['R', -1]]) {
      const p = n === 'L' ? d.e : d.d, m = n === 'L' ? d.me : d.md, [ty, tz] = gira(J['th' + n].position.y, J['th' + n].position.z, H), [al, be, kn] = ik(p[0] - tz, d.q + ty - this.sola - p[1], -J['kn' + n].position.y, -J['ft' + n].position.y), th = -(al + be), alto = Math.min(1, p[1] / 0.45); o['th' + n] = [th - H, 0, k * d.abre]; o['kn' + n] = [kn, 0, 0]; o['ft' + n] = [Math.max(-0.7, Math.min(0.8, -1.15 * alto - th - kn)), 0, 0]; // no ar ou deitado, a ponta do pé aponta para cima
      const q0 = this.om[n], [ay, az] = gira(q0.y, q0.z, T), [aa, bb, fl] = ik(m[1] - sz - az, d.q + sy + ay - m[0], -J['el' + n].position.y, -J['ha' + n].position.y), up = bb - aa, F = up - fl; o['sh' + n] = [up - T, 0, k * m[2]]; o['el' + n] = [-fl, k * -1.2, 0]; o['ha' + n] = [0, 0, k * Math.max(-0.5, Math.min(1.1, F + PI / 2)) * Math.max(0, Math.min(1, (0.72 - m[0]) / 0.06))];
    }
  }
  // sentada de verdade: `assento` é a altura de onde se senta, `pe` o quanto os pés vão à frente. O quadril apoia ali, os pés alcançam o chão e as mãos descansam nas coxas
  sentada(o, r) {
    const J = this.j, s = Math.sin, c = Math.cos, PI = Math.PI, lim = (v) => Math.max(-1, Math.min(1, v)), gira = (yy, z, a) => [yy * c(a) - z * s(a), yy * s(a) + z * c(a)], ik = (z, dy, L1, L2) => { const D = Math.min((L1 + L2) * 0.998, Math.max(0.09, Math.hypot(z, dy))); return [Math.atan2(z, dy), Math.acos(lim((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D))), PI - Math.acos(lim((L1 * L1 + L2 * L2 - D * D) / (2 * L1 * L2)))]; };
    const y = (this.assento ?? 0.45) + 0.09, incl = this.curva ?? -0.06, H = incl, S = 0.03 + incl * 0.5 + r * 0.006, C = 0.06 + r * 0.01, T = H + S + C, abre = this.o.fem ? 0.02 : 0.15; o.y = y / this.hq; o.hips = [H, 0, 0]; o.spine = [S, 0, 0]; o.chest = [C, 0, 0]; o.neck[0] = 0.02 - T * 0.5; o.head[0] -= T * 0.5; let [sy, sz] = gira(J.spine.position.y, J.spine.position.z, H); { const [a, b] = gira(J.chest.position.y, J.chest.position.z, H + S); sy += a; sz += b; }
    for (const [n, k, i] of [['L', 1, 0], ['R', -1, 1]]) {
      const [ty, tz] = gira(J['th' + n].position.y, J['th' + n].position.z, H), L1 = -J['kn' + n].position.y, L2 = -J['ft' + n].position.y, [al, be, kn] = ik((this.pe ?? 0.39) + (i ? 0.05 : -0.02) - tz, y + ty - this.sola, L1, L2), th = -(al + be); o['th' + n] = [th - H, 0, k * abre]; o['kn' + n] = [kn, 0, 0]; o['ft' + n] = [Math.max(-0.75, Math.min(0.6, -th - kn)), 0, 0];
      const q = 0.27 + i * 0.03, py = ty + q * -c(th) + 0.085 + (this.o.fem ? 0 : 0.012), pz = tz + q * -s(th), q0 = this.om[n], [ay, az] = gira(q0.y, q0.z, T), [aa, bb, fl] = ik(pz - sz - az, sy + ay - py, -J['el' + n].position.y, -J['ha' + n].position.y), up = bb - aa, F = up - fl; o['sh' + n] = [up - T, 0, k * (this.o.fem ? -0.1 : 0.02)]; o['el' + n] = [-fl, k * -1.3, 0]; o['ha' + n] = [0, 0, k * Math.max(-0.5, Math.min(1.1, F - th))];
    }
  }
  pose(a, dt, snap) {
    // de uma pose comum para um movimento por apoios (corpo3): guarda onde estava e chega nele aos poucos
    if (this.malhas && a === 'cama' && this.cama?.corpo3 && this.anim !== a) this.de3 = snap ? null : { t: 0, p: this.j.hips.position.clone(), q: Object.keys(this.eu).map((n) => [n, this.j[n].quaternion.clone()]) };
    if (snap && a !== this.anim) this.novaPose = true; if (a !== this.anim) this.tp = 0; this.tp += dt; this.anim = a; this.t += dt; if (this._al) { if (!this.malhas) for (const [r, x, y, z] of this._al) r.set(x, y, z); this._al = null; } if (this.malhas) this.passada(a, dt, snap);
    const o = this.target(a, this.t, this.speed || 0), k = snap ? 1 : 1 - Math.exp(-dt * (a === 'run' || a === 'golpe' ? 26 : a === 'empurra' || a === 'assustada' ? 20 : 13));
    const kp = this.pisa ? Math.max(k, Math.min(1, (this.tp - 0.08) / 0.3)) : k; if (this.malhas) this.hy += (o.y * this.hq - this.hy) * kp; else this.j.hips.position.y += (o.y - this.j.hips.position.y) * k; for (const n in o) if (n !== 'y') { const r = this.malhas ? this.eu[n] : this.j[n].rotation, v = o[n]; const kk = this.pisa && (this.pisa > 1 || PERNAS.has(n)) ? kp : k; r.x += (v[0] - r.x) * kk; r.y += (v[1] - r.y) * kk; r.z += (v[2] - r.z) * kk; }
    if (this.malhas) { for (const n in this.eu) if (o[n] || /^(busto|cl|de)/.test(n)) this.j[n].rotation.copy(this.eu[n]); const h = this.j.hips.position, lx = this.pisa === 1 || a === 'quatro' ? this.lx : 0; this.lxs = (this.lxs || 0) + (lx - (this.lxs || 0)) * kp; h.x = this.lxs; h.z = this.quadZ || 0; if (this.quadZ !== undefined && a !== 'quatro') { /* ombros, peito e dedos do pé voltam para o lugar depois do galope */ for (const n of ['clL', 'clR', 'deL', 'deR', 'busto']) { const e = this.eu[n]; e.x *= 1 - k; e.y *= 1 - k; e.z *= 1 - k; } this.quadZ *= 1 - k; if (snap || Math.abs(this.eu.clL.z) + Math.abs(this.quadZ) < 1e-3) { for (const n of ['clL', 'clR', 'deL', 'deR', 'busto']) { this.eu[n].set(0, 0, 0); this.j[n].rotation.set(0, 0, 0); } this.quadZ = undefined; } } this.firma(k); this.maos(dt, snap); this.mov.compoe(a, dt, snap); if (this.mov.andando) this.pisou = this.tocou === 1; if (a === 'cama' && this.cama?.corpo3) { articula(this, this.cama, Math.sin(this.t * 1.6), this.root.rotation.y); const d = this.de3; if (d) { d.t += dt; const u = Math.min(1, d.t / 0.6), e = u * u * (3 - 2 * u), sobe = this.cama.ergue ?? e /* o braço do celular tem o próprio tempo: sobe junto com o corpo que vira */; for (const [n, q] of d.q) if (!/^(d|p[opq])/.test(n)) { _pq.copy(this.j[n].quaternion); this.j[n].quaternion.copy(q).slerp(_pq, /^(cl|sh|el|ha)R$/.test(n) ? sobe : e); this.eu[n].setFromQuaternion(this.j[n].quaternion, 'XYZ'); } this.j.hips.position.lerpVectors(d.p, this.j.hips.position, e); if (u >= 1 && sobe >= 1) this.de3 = null; } } } this.extras(dt, snap);
  }
  // dedos e o que está na mão: entram antes da mistura, para abrir e fechar sem estalo
  maos(dt, ja) {
    if (this.o.fem) { this.mao({ brava: 0.55, assustada: 0.35, abraca: 0.1, empurra: 0.05, dorme: 0.3 }[this.anim] ?? 0.22); if (this.anim === 'duto' && this.duto) { this.mao(0.12 + 0.36 * Math.max(0, (this.duto.m[0] - 0.55) / 0.45), 'L'); this.mao(0.12 + 0.36 * Math.max(0, (this.duto.m[1] - 0.55) / 0.45), 'R'); } if (this.naMao) { this.pega(this.naMao); this.viraFaca(dt, ja); } if (this.anim === 'silencio') { this.mao(1.05, 'R'); this.j.daR3.rotation.set(0, 0, 0.1); this.j.dbR3.rotation.set(0, 0, 0.1); this.j.dcR3?.rotation.set(0, 0, 0.06); } }
    if (this.anim === 'escala' && this.salto) this.mao(0.2 + 0.35 * (1 - this.salto.solta));
    if (!this.o.fem) { this.mao(this.o.lanterna ? 0.3 : 0.2); if (this.o.lanterna) { this.pega(this.cabo || 'lanterna', this.esq ? 'L' : 'R'); if (this.euMesmo && this.vida) this.afrouxa(this.vida); } else if (this.naMao) this.pega(this.naMao); }
  }
  extras(dt, ja) {
    if (this.malhas) { this.piscar(dt); this.rosto3D(dt, ja); return; }
    if (this.o.evil) { const g = { run: 0.62, stalk: 0.5, freeze: 0.55, perch: 0.25, dish: 0.45, cry: 0.7 }[this.anim] ?? 0.12; this.garra += (g + 0.08 * Math.sin(this.t * 2.3) - this.garra) * Math.min(1, dt * 8); this.mao(this.garra); this.simular(dt); }
    else if (this.o.fem) { this.mao({ brava: 0.55, assustada: 0.35, abraca: 0.1, empurra: 0.05, dorme: 0.3 }[this.anim] ?? 0.22); if (this.naMao) this.mao(this.naMao === 'copo' ? 0.62 : this.naMao === 'fone' ? 0.6 : 1.1, 'R'); if (this.anim === 'silencio' || (this.anim === 'brava' && !this.naMao)) { this.mao(1.05, 'R'); this.j.daR3.rotation.set(0, 0, 0.1); this.j.dbR3.rotation.set(0, 0, 0.1); this.j.dcR3?.rotation.set(0, 0, 0.06); } this.piscar(dt); }
    const m = this.headMesh.morphTargetInfluences; if (m) m[0] += ((this.jaw || 0) - m[0]) * 0.4;
    this.j.head.getWorldQuaternion(_q).invert(); const g = _g.set(Math.sin(this.t * 1.9) * 0.05, -1, Math.cos(this.t * 1.4) * 0.04).applyQuaternion(_q); if (g.y > -0.25) g.y = -0.25; this.hair.grav.value.lerp(g.normalize(), 0.25);
  }
  // a Ashley normal pisca; a outra quase nunca
  piscar(dt) { if (this.olhosFechados) { this.setLids(1); return; } this.pk = (this.pk ?? 2) - dt; if (this.pk < -0.16) this.pk = this.o.som ? 9 + Math.random() * 14 : 1.8 + Math.random() * 3.4; const q = this.pk < 0 ? Math.sin((-this.pk / 0.16) * Math.PI) : 0; this.setLids(this.lidBase + (1 - this.lidBase) * q - (this.fk === 'susto' || this.fk === 'grito' ? 0.26 : 0) + (this.fk === 'riso' && !this.o.som ? 0.2 : 0)); }
  step(d) { const a = Math.floor(this.phase / Math.PI); this.phase += d; this.pisou = Math.floor(this.phase / Math.PI) !== a; }
  look(p) { // olhos e cabeça seguem um ponto do mundo
    const q = this.j.head.worldToLocal(p.clone()), r = this.anim === 'rindo' ? 0.35 : 1; /* rindo, a cabeça balança e os olhos não grudam no alvo */ for (const e of this.eyes) { const d = q.clone().sub(e.position); e.rotation.set(Math.max(-0.45, Math.min(0.45, -Math.atan2(d.y, Math.hypot(d.x, d.z)))) * r, Math.max(-0.5, Math.min(0.5, Math.atan2(d.x, d.z))) * r, 0); }
  }
}

// pijama: tecido com estampa; o dela, depois, manchado e rasgado na barra
function pijama(c, som, xadrez) {
  const t = canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = c; g.fillRect(0, 0, w, h);
    if (xadrez) { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? 'rgba(40,44,62,.42)' : 'rgba(200,190,176,.28)'; g.fillRect(i * 64, 0, i % 2 ? 26 : 5, h); g.fillRect(0, i * 64, w, i % 2 ? 26 : 5); } } else { for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) { const px0 = x * 114 + (y % 2) * 57, py0 = y * 114 + 30; g.fillStyle = 'rgba(120,70,76,.5)'; for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(px0 + Math.cos(k * 1.257) * 7, py0 + Math.sin(k * 1.257) * 7, 5, 3.4, k * 1.257, 0, 7); g.fill(); } g.fillStyle = 'rgba(190,150,80,.7)'; g.beginPath(); g.arc(px0, py0, 3, 0, 7); g.fill(); } }
    for (let i = 0; i < 5200; i++) { g.fillStyle = i % 2 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.05)'; g.fillRect((i * 97.3) % w, (i * 41.7) % h, 3, 1); }
    if (som) { for (let i = 0; i < 34; i++) { const x = noise(i * 0.37, 0.6, 32) * w, y = noise(i * 0.53, 0.2, 32) * h, r = 30 + noise(i * 0.9, 0.7, 32) * 120, q = g.createRadialGradient(x, y, r * 0.15, x, y, r); q.addColorStop(0, i % 5 ? 'rgba(58,44,30,.5)' : 'rgba(84,14,12,.72)'); q.addColorStop(0.75, i % 5 ? 'rgba(58,44,30,.28)' : 'rgba(70,12,10,.4)'); q.addColorStop(1, 'rgba(50,34,24,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); } for (let i = 0; i < 26; i++) { const x = noise(i * 0.77, 0.5, 32) * w, y = noise(i * 0.47, 0.8, 32) * h; g.strokeStyle = 'rgba(74,12,10,.6)'; g.lineWidth = 3 + (i % 3) * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4, y + 40 + (i % 7) * 22); g.stroke(); } }
    grime(g, w, h, som ? 0.5 : 0.12, xadrez ? 0.2 : 0.5);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; const n = mat('tecido').normalMap.clone(); n.repeat.set(3, 3); n.needsUpdate = true; return lit(new THREE.MeshStandardMaterial({ map: t, normalMap: n, roughness: 0.94 }));
}
const ASH = { fem: 1, cabelo: 'solto', corCabelo: [64, 40, 26], seed: 11, skin: '#cda78f', iris: '#5f7a5c', blusa: '#a9bccb', calca: '#6b6f86' };
// A mão direita do corpo baixado, parada, já fechada em volta de um objeto e nas medidas dele (o celular da tela).
// punho: giro da mão em relação ao antebraço. toque: outro lugar para o polegar, guardado como morph
export function maoParada(modelo, pele, g, punho, toque, roupa = 'dia', soltos = []) { // soltos: outras posições dos dedos, cada uma vira uma forma depois da do toque
  const p = new Person({ modelo }), J = (p.veste(roupa), p.j), m = p.malhas[0], q = m.geometry, n = q.attributes.position.count, bones = m.skeleton.bones, braco = new Set(['haR', 'elR', 'poR', 'ppR', 'pqR', ...[0, 1, 2, 3].flatMap((i) => [`daR${i}`, `dbR${i}`, `dcR${i}`])].map((k) => bones.indexOf(J[k]))), v = new THREE.Vector3(), w = new THREE.Vector3(), M = new THREE.Matrix4();
  const si = q.attributes.skinIndex, sw = q.attributes.skinWeight, usa = new Uint8Array(n); for (let i = 0; i < n; i++) { let s = 0; for (let k = 0; k < 4; k++) if (braco.has(si.getComponent(i, k))) s += sw.getComponent(i, k); usa[i] = s > 0.5 ? 1 : 0; }
  const dedosEm = (d) => { for (let i = 0; i < 4; i++) { J[`daR${i}`].rotation.set(d[i * 4 + 3], 0, d[i * 4]); J[`dbR${i}`].rotation.set(0, 0, d[i * 4 + 1]); J[`dcR${i}`].rotation.set(0, 0, d[i * 4 + 2]); } }; J.haR.rotation.set(...punho);
  const assa = (po, d = g.d, anda = [0, 0]) => { dedosEm(d); J.poR.rotation.set(po[0], po[1], po[2]); J.ppR.rotation.set(0, 0, po[3]); J.pqR.rotation.set(0, 0, po[4]); p.root.updateMatrixWorld(true); m.skeleton.update(); M.compose(v.set(...g.p), new THREE.Quaternion(...g.q), w.set(1, 1, 1)).invert().multiply(J.haR.matrixWorld.clone().invert()); const P = new Float32Array(n * 3), N = new Float32Array(n * 3), P0 = q.attributes.position, N0 = q.attributes.normal; for (let i = 0; i < n; i++) if (usa[i]) { m.applyBoneTransform(i, v.fromBufferAttribute(P0, i)).applyMatrix4(M); w.fromBufferAttribute(P0, i).addScaledVector(_y.fromBufferAttribute(N0, i), 0.01); m.applyBoneTransform(i, w).applyMatrix4(M); w.sub(v).normalize(); P.set([v.x + anda[0], v.y + anda[1], v.z], i * 3); N.set([w.x, w.y, w.z], i * 3); } return [P, N]; };
  const [A, NA] = assa(g.po), geo = new THREE.BufferGeometry(), ix = []; for (let i = 0; i < q.index.count; i += 3) { const t = [0, 1, 2].map((k) => q.index.getX(i + k)); if (t.every((k) => usa[k])) ix.push(...t); }
  geo.setIndex(ix); geo.setAttribute('position', new THREE.BufferAttribute(A, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(NA, 3)); geo.setAttribute('uv', q.attributes.uv); if (toque) { geo.morphTargetsRelative = true; const F = [assa(toque), ...soltos.map((q) => assa(q.po || g.po, q.d, q.anda))]; for (const [B, NB] of F) for (let i = 0; i < B.length; i++) { B[i] -= A[i]; NB[i] -= NA[i]; } geo.morphAttributes.position = F.map((q) => new THREE.BufferAttribute(q[0], 3)); geo.morphAttributes.normal = F.map((q) => new THREE.BufferAttribute(q[1], 3)); }
  const o = new THREE.Mesh(geo, peleSolta(pele, modelo, roupa === 'dia' ? 'corpo' : roupa)); o.frustumCulled = false; return o;
}
export const ashleyNormal = () => new Person({ modelo: 'ashley', fem: 1 });
export const ashleyOutra = () => new Person({ modelo: 'ashley', pele: 'outra', fem: 1, som: 1 });

export const makeAshley = () => new Person({ evil: 1, skin: '#a8a096', iris: '#8f938a', cabelo: 'longo', corCabelo: [26, 19, 16], seed: 11 });
export const OUTFITS = {
  ethan: { skin: '#b58d74', iris: '#4a5a44', cabelo: 'curto', corCabelo: [62, 42, 28], blusa: '#4a5566', calca: '#2c3038', capuz: 1, seed: 7 },
  megan: { skin: '#a87e64', iris: '#4a3220', cabelo: 'chanel', corCabelo: [38, 22, 18], blusa: '#7a2f2a', calca: '#26262c', seed: 21 },
  claire: { skin: '#c09c86', iris: '#4c6474', cabelo: 'rabo', corCabelo: [128, 92, 52], blusa: '#8a6f36', calca: '#39414e', seed: 33 },
};
export const makePlayer = (role, lanterna = 1) => new Person(role === 'ethan' ? { modelo: 'ethan', lanterna } : { ...OUTFITS[role], lanterna });

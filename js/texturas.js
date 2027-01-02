// Matemática das texturas procedurais. Sem Three.js, para poder rodar também em segundo plano (fabrica.js).
// ------------------------------------------------------------ ruído que se repete
const P = new Uint8Array(65536);
{ let s = 1234567; for (let i = 0; i < 65536; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; P[i] = s >> 16; } }
export const h2 = (x, y) => P[((x & 255) * 256 + (y & 255)) & 65535] / 255;
// o mesmo que h2, já dividido: noise roda milhões de vezes quando a casa abre
const F = new Float64Array(65536); for (let i = 0; i < 65536; i++) F[i] = P[i] / 255;
export function noise(u, v, px, py = px) {
  const x = u * px, y = v * py, xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  let x0 = xi % px, y0 = yi % py, x1 = (xi + 1) % px, y1 = (yi + 1) % py; if (x0 < 0) x0 += px; if (y0 < 0) y0 += py; if (x1 < 0) x1 += px; if (y1 < 0) y1 += py;
  x0 = (x0 & 255) << 8; x1 = (x1 & 255) << 8; y0 &= 255; y1 &= 255; const a = F[x0 | y0], b = F[x1 | y0], c = F[x0 | y1], d = F[x1 | y1];
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
export function fbm(u, v, p, o = 4) { let s = 0, a = 0.5, t = 0; for (let i = 0; i < o; i++) { s += noise(u + i * 0.37, v + i * 0.71, p, p) * a; t += a; a /= 2; p *= 2; } return s / t; }
export const mix = (a, b, t) => a + (b - a) * t;
export const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// De uma função (u,v) → [r, g, b, altura, aspereza×, metal×] saem os mapas PBR:
// cor, normal (inclinação da altura) e ORM (oclusão, aspereza, metal num só arquivo).
export function calcula(size, fn, d) {
  if (d.larg > 1) return calculaLarga(size, fn, d);
  const N = size * size, H = new Float32Array(N), [D1, D2, D3] = [0, 1, 2].map(() => new Uint8ClampedArray(N * 4)), M = size - 1;
  for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i++) {
    const [r, g, b, h, ro = 1, me = 1] = fn(x / size, y / size), o = i * 4; H[i] = h;
    D1[o] = r; D1[o + 1] = g; D1[o + 2] = b; D1[o + 3] = 255; D3[o + 1] = Math.min(1, Math.max(0.04, d.r * ro)) * 255; D3[o + 2] = (d.m || 0) * me * 255; D3[o + 3] = 255;
  }
  // altura média da vizinhança: o que está abaixo dela fica na sombra
  const T1 = new Float32Array(N), T2 = new Float32Array(N), R = 7, W = 2 * R + 1;
  for (let y = 0; y < size; y++) { let a = 0; for (let x = -R; x <= R; x++) a += H[y * size + (x & M)]; for (let x = 0; x < size; x++) { T1[y * size + x] = a / W; a += H[y * size + ((x + R + 1) & M)] - H[y * size + ((x - R) & M)]; } }
  for (let x = 0; x < size; x++) { let a = 0; for (let y = -R; y <= R; y++) a += T1[(y & M) * size + x]; for (let y = 0; y < size; y++) { T2[y * size + x] = a / W; a += T1[((y + R + 1) & M) * size + x] - T1[((y - R) & M) * size + x]; } }
  // a altura vai no canal azul (livre em quem não é metal): é dela que sai o relevo de verdade (materials.js, RELEVO)
  if (!d.m) for (let i = 0; i < N; i++) D3[i * 4 + 2] = H[i] * 255;
  const k = d.b * 1.5;
  for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i++) {
    const nx = (H[y * size + ((x - 1) & M)] - H[y * size + ((x + 1) & M)]) * k, ny = (H[((y + 1) & M) * size + x] - H[((y - 1) & M) * size + x]) * k, l = 1 / Math.hypot(nx, ny, 1), o = i * 4;
    D2[o] = (nx * l * 0.5 + 0.5) * 255; D2[o + 1] = (ny * l * 0.5 + 0.5) * 255; D2[o + 2] = (l * 0.5 + 0.5) * 255; D2[o + 3] = 255;
    D3[o] = Math.min(1, Math.max(0.3, 1 - Math.max(0, T2[i] - H[i]) * (0.6 + d.b * 0.35))) * 255;
  }
  return [D1, D2, D3];
}

// o mesmo, para uma textura mais larga do que alta (potências de dois)
function calculaLarga(size, fn, d) {
  const X = size * d.larg, Y = size, N = X * Y, MX = X - 1, MY = Y - 1, H = new Float32Array(N), [D1, D2, D3] = [0, 1, 2].map(() => new Uint8ClampedArray(N * 4));
  for (let y = 0, i = 0; y < Y; y++) for (let x = 0; x < X; x++, i++) {
    const [r, g, b, h, ro = 1] = fn(x / X, y / Y), o = i * 4; H[i] = h;
    D1[o] = r; D1[o + 1] = g; D1[o + 2] = b; D1[o + 3] = 255; D3[o + 1] = Math.min(1, Math.max(0.04, d.r * ro)) * 255; D3[o + 2] = h * 255; D3[o + 3] = 255;
  }
  const T1 = new Float32Array(N), T2 = new Float32Array(N), R = 9, W = 2 * R + 1;
  for (let y = 0; y < Y; y++) { let a = 0; for (let x = -R; x <= R; x++) a += H[y * X + (x & MX)]; for (let x = 0; x < X; x++) { T1[y * X + x] = a / W; a += H[y * X + ((x + R + 1) & MX)] - H[y * X + ((x - R) & MX)]; } }
  for (let x = 0; x < X; x++) { let a = 0; for (let y = -R; y <= R; y++) a += T1[(y & MY) * X + x]; for (let y = 0; y < Y; y++) { T2[y * X + x] = a / W; a += T1[((y + R + 1) & MY) * X + x] - T1[((y - R) & MY) * X + x]; } }
  for (let y = 0, i = 0; y < Y; y++) for (let x = 0; x < X; x++, i++) {
    const nx = (H[y * X + ((x - 1) & MX)] - H[y * X + ((x + 1) & MX)]) * d.b, ny = (H[((y + 1) & MY) * X + x] - H[((y - 1) & MY) * X + x]) * d.b, l = 1 / Math.hypot(nx, ny, 1), o = i * 4;
    D2[o] = (nx * l * 0.5 + 0.5) * 255; D2[o + 1] = (ny * l * 0.5 + 0.5) * 255; D2[o + 2] = (l * 0.5 + 0.5) * 255; D2[o + 3] = 255;
    D3[o] = Math.min(1, Math.max(0.25, 1 - Math.max(0, T2[i] - H[i]) * 2.4)) * 255;
  }
  return [D1, D2, D3];
}

const papel = (a, b, st) => (u, v) => {
  // listras com um motivo floral repetido
  const s = Math.sin(u * Math.PI * 8) > 0 ? 1 : 0;
  const cu = ((u * 4) % 1) - 0.5, cv = ((v * 3 + (Math.floor(u * 4) % 2) * 0.5) % 1) - 0.5;
  const an = Math.atan2(cv, cu), r = Math.hypot(cu * 1.2, cv);
  const flor = sm(0.03, 0, Math.abs(r - 0.2 - 0.1 * Math.cos(an * 4))) * 0.9 + sm(0.02, 0, Math.abs(r - 0.09 - 0.03 * Math.cos(an * 6)));
  let k = s * 0.16 + Math.min(1, flor) * 0.5;
  const dirt = fbm(u, v, 3, 5), drip = sm(0.5, 0.95, noise(u, v, 26, 2) * 0.7 + noise(u, v, 60, 3) * 0.3) * sm(0.35, 0.7, dirt);
  const l = 0.62 + dirt * 0.5 - drip * 0.25 + (noise(u, v, 200) - 0.5) * 0.08;
  const y = sm(0.55, 0.8, fbm(u + 0.3, v, 4, 4)) * st;
  return [mix(a[0], b[0], k) * l * (1 - y * 0.2), mix(a[1], b[1], k) * l * (1 - y * 0.35), mix(a[2], b[2], k) * l * (1 - y * 0.55), 0.5 + flor * 0.15 + noise(u, v, 128) * 0.12, 1 - Math.min(1, flor) * 0.3 - drip * 0.4 + y * 0.06];
};
const tabuas = (cols, n, cor, gap) => (u, v) => {
  const row = Math.floor(v * n), off = h2(row, 7), lenu = u + off;
  const pc = Math.floor(lenu * cols), id = h2((pc % cols) + row * 13, row);
  const eu = Math.min((lenu * cols) % 1, 1 - ((lenu * cols) % 1)) / cols, ev = Math.min((v * n) % 1, 1 - ((v * n) % 1)) / n;
  const e = sm(0, gap, Math.min(eu, ev));
  const g = noise(u + id, v, 5, 110) * 0.55 + noise(u + id * 3, v, 14, 240) * 0.45;
  const veio = Math.abs(Math.sin((noise(u + id, v, 3, 14) * 9 + v * n * 3) * 3));
  const l = (0.55 + id * 0.35 + g * 0.35 - (1 - veio) * 0.08) * (0.25 + 0.75 * e) * (0.75 + fbm(u, v, 3, 3) * 0.5);
  return [cor[0] * l, cor[1] * l, cor[2] * l, e * 0.75 + g * 0.2, (0.7 + sm(0.35, 0.7, fbm(u + 0.4, v, 4, 4)) * 0.6 + g * 0.15) * (1.5 - 0.5 * e)];
};
const ladrilho = (n, a, b, xadrez) => (u, v) => {
  const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y);
  const e = sm(0, 0.035, Math.min(x - i, 1 - x + i, y - j, 1 - y + j));
  const c = xadrez && (i + j) % 2 ? b : a, id = h2(i, j + 31), d = fbm(u, v, 4, 5);
  const crack = sm(0.012, 0, Math.abs(noise(u, v, 7) - 0.5)) * (id > 0.7 ? 1 : 0);
  const l = (0.75 + id * 0.18) * (0.62 + d * 0.62) * (0.35 + 0.65 * e) * (1 - crack * 0.6);
  const m = sm(0.58, 0.8, d) * 0.35;
  return [c[0] * l * (1 - m * 0.3), c[1] * l * (1 - m * 0.45), c[2] * l * (1 - m * 0.8), e * 0.8 - crack * 0.4 + 0.1, (0.55 + d * 0.7) * (2 - e) + m * 0.8];
};
const reboco = (c, forte) => (u, v) => {
  const d = fbm(u, v, 4, 6), cr = sm(0.01, 0, Math.abs(fbm(u + 0.2, v, 5, 3) - 0.5)) * forte;
  const m = sm(0.55, 0.78, fbm(u, v + 0.5, 3, 4)) * forte;
  const l = 0.62 + d * 0.55 - cr * 0.35 + (noise(u, v, 180) - 0.5) * 0.1;
  return [c[0] * l * (1 - m * 0.25), c[1] * l * (1 - m * 0.33), c[2] * l * (1 - m * 0.5), d * 0.6 + noise(u, v, 90) * 0.25 - cr * 0.3];
};
export const DEFS = {
  papelVerde: { s: 1.4, r: 0.93, b: 1.2, f: papel([86, 96, 72], [138, 142, 104], 1) },
  papelBege: { s: 1.4, r: 0.93, b: 1.2, f: papel([128, 112, 82], [164, 146, 108], 1) },
  papelVinho: { s: 1.4, r: 0.92, b: 1.2, f: papel([92, 42, 38], [140, 82, 60], 0.8) },
  papelAzul: { s: 1.4, r: 0.93, b: 1.2, f: papel([72, 84, 100], [116, 126, 136], 1) },
  papelRosa: { s: 1.4, r: 0.93, b: 1.2, f: papel([140, 104, 100], [178, 146, 128], 1) },
  azulejo: { s: 1.2, r: 0.42, b: 2, f: ladrilho(8, [176, 182, 168], [120, 140, 130], false) },
  ladrilho: { s: 1.6, r: 0.5, b: 2, f: ladrilho(4, [150, 146, 132], [58, 62, 60], true) },
  reboco: { s: 2.4, r: 0.96, b: 2.5, f: reboco([142, 136, 122], 1) },
  teto: { s: 2.8, r: 0.97, b: 1.5, f: reboco([138, 132, 120], 0.55) },
  madeira: { s: 1.8, r: 0.6, b: 2, f: tabuas(1, 12, [138, 98, 62], 0.004) },
  tabua: { s: 2.0, r: 0.92, b: 4, f: tabuas(1, 9, [132, 104, 74], 0.007) },
  movel: { s: 1.1, r: 0.55, b: 1, f: tabuas(1, 1, [235, 215, 190], 0.0001) },
  lencol: { s: 0.9, r: 0.96, b: 1.6, f: (u, v) => { const n = fbm(u, v, 3, 4), l = 214 * (0.8 + n * 0.3); return [l, l, l, n]; } },
  tecido: { s: 0.5, r: 0.98, b: 2, f: (u, v) => { const w = (Math.sin(u * 402) * Math.sin(v * 402)) * 0.12, l = 200 * (0.72 + fbm(u, v, 5, 4) * 0.4 + w); return [l, l, l, 0.5 + w * 3]; } },
  liso: { s: 1.5, r: 0.35, b: 0.6, f: (u, v) => { const d = fbm(u, v, 5, 5), l = 225 * (0.7 + d * 0.4); return [l, l * 0.985, l * 0.95, d, 0.6 + d * 0.9]; } },
  metal: { s: 1.2, r: 0.38, m: 0.75, b: 0.8, f: (u, v) => { const d = fbm(u, v, 5, 5), rr = sm(0.6, 0.8, d), l = 200 * (0.7 + noise(u, v, 4, 160) * 0.3); return [l, l * (1 - rr * 0.35), l * (1 - rr * 0.6), d * 0.5 + rr * noise(u, v, 90) * 0.5, 0.7 + d * 0.5 + rr * 1.1, 1 - rr * 0.75]; } },
  papelao: { s: 0.9, r: 0.97, b: 1, f: (u, v) => { const l = 0.7 + fbm(u, v, 5, 4) * 0.4 + Math.sin(u * 500) * 0.03; return [186 * l, 146 * l, 98 * l, 0.5 + Math.sin(u * 500) * 0.2]; } },
  tijolo: { s: 1.2, r: 0.95, b: 4, f: (u, v) => { const j = Math.floor(v * 12), x = u * 5 + (j % 2) * 0.5, i = Math.floor(x), fx = x - i, fy = v * 12 - j, e = sm(0, 0.09, Math.min(fx * 2.4, (1 - fx) * 2.4, fy, 1 - fy)), id = h2(i % 5, j), l = (0.55 + id * 0.4 + fbm(u, v, 9, 3) * 0.3) * mix(0.55, 1, e); return [mix(104, 118, e) * l, mix(100, 74, e) * l, mix(94, 62, e) * l, e]; } },
};
Object.assign(DEFS, {
  // parede de fora: tábuas pintadas há muito tempo, descascando
  fachada: { s: 1.6, r: 0.86, b: 4, f: (u, v) => { const n = 10, y = v * n, j = Math.floor(y), fy = y - j, id = h2(j, 5), g = noise(u + id, v, 6, 160), e = sm(0, 0.12, fy), desc = sm(0.6, 0.72, noise(u + id * 3.1, v, 12, 90) * 0.5 + fbm(u + id * 0.7, v, 4, 5) * 0.62) * (0.55 + 0.45 * noise(u, v, 60)), l = (0.66 + id * 0.12 + g * 0.18) * (0.35 + 0.65 * e) * (0.7 + fbm(u, v, 3, 4) * 0.5), t = [mix(136, 98, desc), mix(141, 90, desc), mix(134, 78, desc)]; return [t[0] * l, t[1] * l, t[2] * l, fy * 0.7 + (1 - desc) * 0.14 + g * 0.08, 1 + desc * 0.2]; } },
  telha: { s: 1.8, r: 0.9, b: 4, f: (u, v) => { const j = Math.floor(v * 10), x = u * 8 + (j % 2) * 0.5, i = Math.floor(x), fx = x - i, fy = v * 10 - j, id = h2(i % 8, j + 3), e = sm(0, 0.05, Math.min(fx, 1 - fx)) * sm(0, 0.1, fy), m = sm(0.55, 0.75, fbm(u, v, 4, 5)), l = (0.5 + id * 0.4 + noise(u, v, 90) * 0.2) * (0.3 + 0.7 * e); return [mix(66, 60, m) * l, mix(62, 74, m) * l, mix(64, 44, m) * l, fy * 0.6 + e * 0.3 + id * 0.1]; } },
  grama: { s: 3.2, r: 0.97, b: 3, f: (u, v) => { const a = fbm(u, v, 5, 5), t = sm(0.42, 0.66, fbm(u + 0.3, v, 4, 5)), g = noise(u, v, 128) * 0.5 + noise(u, v, 60) * 0.5, l = 0.45 + a * 0.6 + g * 0.35; return [mix(64, 88, t) * l, mix(74, 70, t) * l, mix(40, 48, t) * l, g * 0.6 + a * 0.4]; } },
  terra: { s: 2.6, r: 0.95, b: 3, f: (u, v) => { const a = fbm(u, v, 6, 5), p = sm(0.62, 0.7, noise(u, v, 34)) * 0.6 + sm(0.66, 0.74, noise(u + 0.2, v, 70)) * 0.4, l = 0.5 + a * 0.6 + p * 0.35; return [92 * l, 78 * l, 60 * l, a * 0.5 + p * 0.5]; } },
  concreto: { s: 2.6, r: 0.9, b: 2, f: (u, v) => { const d = fbm(u, v, 4, 6), cr = sm(0.008, 0, Math.abs(fbm(u + 0.4, v, 4, 4) - 0.5)), m = sm(0.55, 0.75, fbm(u, v + 0.3, 3, 4)), l = 0.6 + d * 0.5 + (noise(u, v, 160) - 0.5) * 0.14 - cr * 0.4; return [118 * l * (1 - m * 0.3), 114 * l * (1 - m * 0.32), 106 * l * (1 - m * 0.38), d * 0.6 - cr * 0.4 + noise(u, v, 100) * 0.15, 1 - m * 0.45]; } },
  asfalto: { s: 3, r: 0.85, b: 2, f: (u, v) => { const g = noise(u, v, 150), d = fbm(u, v, 4, 5), l = 0.5 + d * 0.4 + g * 0.3; return [58 * l, 60 * l, 64 * l, g * 0.6 + d * 0.2, 1 - sm(0.5, 0.7, d) * 0.5]; } },
  casca: { s: 0.9, r: 0.97, b: 5, f: (u, v) => { const g = Math.abs(noise(u, v, 14, 5) - 0.5) * 2, q = noise(u, v, 40, 12), l = 0.35 + g * 0.6 + q * 0.25; return [84 * l, 72 * l, 58 * l, g * 0.8 + q * 0.2]; } },
});

// ------------------------------------------------------------ parede velha de porão
// Tijolo maciço antigo, com a argamassa comida, e por cima o que sobrou de um reboco caiado.
// Ocupa 6 m de largura por 3 m de altura (a parede inteira), então v = 0 é mesmo o pé da parede: a umidade sobe do chão.
const fb = (u, v, a, b, o) => { let s = 0, k = 0.5, t = 0; for (let i = 0; i < o; i++) { s += noise(u + i * 0.37, v + i * 0.71, a, b) * k; t += k; k /= 2; a *= 2; b *= 2; } return s / t; };
const BARRO = [[112, 75, 60], [100, 67, 55], [120, 85, 67], [88, 62, 53], [106, 80, 66], [76, 59, 53], [126, 94, 75], [96, 71, 62]];
const paredeVelha = (u, v) => {
  const C = 24, L = 38;
  // as fiadas não são retas: o pedreiro errou e a casa cedeu
  const tu = (noise(u, v, 60, 30) - 0.5) * 0.0032 + (noise(u, v, 190, 95) - 0.5) * 0.0016, tv = (noise(u, v, 12, 5) - 0.5) * 0.006 + (noise(u + 0.3, v, 120, 60) - 0.5) * 0.0045;
  const y = (v + tv) * L, j = Math.floor(y), x = (u + tu) * C + (j & 1) * 0.5 + (h2(j & 255, 91) - 0.5) * 0.16, i = Math.floor(x), ii = ((i % C) + C) % C, jj = ((j % L) + L) % L, fx = x - i, fy = y - j;
  const id = h2(ii + 3, jj + 17), id2 = h2(ii + 71, jj + 5), id3 = h2(ii + 29, jj + 143);
  const bx = Math.min(fx, 1 - fx) * 0.25, by = Math.min(fy, 1 - fy) * 0.079, fino = noise(u, v, 512, 256), medio = fb(u, v, 48, 24, 4), grao = fb(u, v, 160, 80, 3);
  // quina arredondada e lascada, cada tijolo com a sua
  const junta = 0.0052 + id2 * 0.0026, d = Math.min(bx, by) - (bx < 0.012 && by < 0.012 ? 0.0035 * (1 - Math.max(bx, by) / 0.012) : 0) - (medio - 0.5) * 0.011 - (grao - 0.5) * 0.005;
  let e = sm(junta - 0.0022, junta + 0.0042, d);
  const lasca = sm(0.6, 0.68, fb(u + id * 0.2, v, 34, 17, 4)) * (id3 > 0.55 ? 1 : 0.25);
  // poros e fuligem na cara do tijolo
  const poro = sm(0.7, 0.8, noise(u + 0.13, v, 340, 170)) * 0.5 + sm(0.66, 0.78, fb(u + 0.31, v, 120, 60, 2)) * 0.7, fuli = sm(0.42, 0.7, fb(u + 0.37, v + 0.7, 18, 9, 5));
  const c = BARRO[Math.floor(id * 7.99)], queima = id3 > 0.86 ? 0.62 : 1;
  const lb = (0.66 + id2 * 0.3) * queima * (0.68 + medio * 0.42 + grao * 0.26 + (fino - 0.5) * 0.3) * (1 - lasca * 0.12) * (1 - poro * 0.3) * (1 - fuli * 0.4);
  // argamassa de cal: clara, esfarelada, funda em alguns trechos
  const funda = sm(0.45, 0.7, fb(u + 0.5, v + 0.2, 10, 5, 3)), la = (0.62 + grao * 0.5 + (fino - 0.5) * 0.2) * (1 - funda * 0.42);
  let r = mix(122 * la, mix(c[0], c[0] * 1.12, lasca) * lb, e), g = mix(113 * la, mix(c[1], c[1] * 1.08, lasca) * lb, e), b = mix(99 * la, c[2] * lb, e);
  let h = mix(0.12 - funda * 0.12 + grao * 0.1, 0.42 + id2 * 0.07 + (grao - 0.5) * 0.12 - lasca * 0.13 - poro * 0.1 + (fino - 0.5) * 0.06, e), ro = mix(1.05, 0.98, e);
  // salitre: o pó branco que a umidade deixa
  const sal = sm(0.5, 0.74, fb(u + 0.11, v, 14, 7, 5)) * sm(0.05, 0.2, v) * sm(0.72, 0.34, v) * (0.35 + 0.65 * grao);
  r = mix(r, 164, sal * 0.6); g = mix(g, 160, sal * 0.6); b = mix(b, 148, sal * 0.6);
  // o reboco que ainda segura: mais em cima, quase nada no pé
  const cobre = fb(u + 0.23, v + 0.4, 6, 3, 6) + (fb(u, v, 40, 20, 3) - 0.5) * 0.09 + sm(0.1, 0.85, v) * 0.13 - sm(0.2, 0.0, v) * 0.16, corte = 0.553;
  const reb = sm(corte - 0.004, corte + 0.006, cobre), casca = sm(corte + 0.05, corte + 0.006, cobre) * reb;
  if (cobre > corte - 0.05) {
    const sombra = sm(corte - 0.03, corte - 0.002, cobre) * (1 - reb); r *= 1 - sombra * 0.34; g *= 1 - sombra * 0.35; b *= 1 - sombra * 0.36; // o pó que caiu e a sombra da borda
    if (reb > 0) {
      const n = fb(u + 0.6, v, 8, 4, 6), tr1 = Math.abs(fb(u + 0.15, v + 0.3, 7, 4, 5) - 0.5), tr2 = Math.abs(fb(u + 0.7, v + 0.1, 16, 8, 4) - 0.5), gr = sm(0.4, 0.62, fb(u + 0.9, v + 0.35, 9, 5, 3)), tr = Math.max(sm(0.0044, 0.0006, tr1) * gr, sm(0.006, 0.001, tr2) * 0.5 * sm(0.5, 0.62, n)), suja = sm(0.4, 0.72, fb(u + 0.27, v + 0.81, 14, 7, 6)), pinta = sm(0.8, 0.94, noise(u + 0.4, v, 380, 190));
      const cal = sm(0.46, 0.6, fb(u + 0.42, v + 0.17, 12, 6, 5)), colher = noise(u + v * 0.05, v, 30, 22) - 0.5; // restos de caiação e as marcas da colher
      const lr = (0.72 + n * 0.42 + (grao - 0.5) * 0.18 + (fino - 0.5) * 0.09 + colher * 0.07) * (1 - tr * 0.55) * (1 - suja * 0.32) * (1 - pinta * 0.12), q = casca * 0.4;
      const cr = mix(mix(136, 158, cal), 116, q) * lr, cg = mix(mix(128, 153, cal), 104, q) * lr, cb = mix(mix(112, 140, cal), 88, q) * lr;
      r = mix(r, cr, reb); g = mix(g, cg, reb); b = mix(b, cb, reb);
      h = mix(h, 0.86 + (n - 0.5) * 0.12 + colher * 0.05 + (grao - 0.5) * 0.06 + cal * 0.03 - tr * 0.3 - casca * 0.1 - pinta * 0.05 + (fino - 0.5) * 0.025, reb); ro = mix(ro, 1.02 - cal * 0.06, reb);
    }
  }
  // umidade: a faixa escura que sobe do chão com a borda amarelada, e o que escorre do teto
  const linha = 0.2 + (fb(u, 0.3, 10, 3, 4) - 0.5) * 0.36, um = sm(linha + 0.05, linha - 0.07, v), anel = sm(0.045, 0.0, Math.abs(v - linha - 0.015)) * 0.55;
  const esc = sm(0.6, 0.8, noise(u, v, 70, 2) * 0.62 + noise(u, v, 170, 3) * 0.38) * sm(0.35, 1, v + (noise(u, 0.5, 36, 2) - 0.5) * 0.9);
  const mofo = sm(0.53, 0.72, fb(u + 0.8, v + 0.6, 12, 6, 5)) * Math.max(sm(0.45, 0.05, v), sm(0.78, 1, v) * 0.8) * (0.4 + 0.6 * medio);
  const esc2 = (1 - um * 0.42) * (1 - esc * 0.34) * (1 - sm(0.9, 1, v) * 0.22) * (1 - sm(0.05, 0, v) * 0.35);
  r *= esc2 * (1 - anel * 0.12); g *= esc2 * (1 - anel * 0.2); b *= esc2 * (1 - anel * 0.38);
  r = mix(r, 40, mofo * 0.62); g = mix(g, 44, mofo * 0.6); b = mix(b, 34, mofo * 0.62);
  return [r, g, b, h, ro * (1 - um * 0.34 - esc * 0.18)];
};
Object.assign(DEFS, { paredeVelha: { s: 3, larg: 2, px: 1024, r: 0.94, b: 7, f: (u, v) => paredeVelha(u, 1 - v) } });

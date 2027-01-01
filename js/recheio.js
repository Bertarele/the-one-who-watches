// O que tem dentro das gavetas e dos armários: papéis, talheres, roupa dobrada, panelas, mantimentos...
// p: a peça (gavetas.js). livre: lugares [x, z] em que alguma coisa da história pode estar, sempre com espaço em volta
const PI = Math.PI;
const sorte = (s) => { let a = 7; for (const c of s) a = (Math.imul(a, 31) + c.charCodeAt(0)) >>> 0; return (x = 0, y = 1) => { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; return x + (a / 4294967296) * (y - x); }; };
const um = (r, l) => l[Math.floor(r(0, l.length - 1e-6))];

const DENTRO = {
  papeis(k, r, A, ok) {
    for (let i = 0; i < 9; i++) { const x = r(A.x0 + 0.11, A.x1 - 0.11), z = r(A.z0 + 0.13, A.z1 - 0.13); if (ok(x, z, 0.19)) k.box('papelao', 0.16, 0.0016, 0.22, x, A.y + 0.002 + i * 0.0017, z, um(r, ['#cfc5aa', '#c2b694', '#d6cfbb', '#b3a684']), 0, r(-0.35, 0.35)); }
    for (let i = 0; i < 3; i++) { const x = r(A.x0 + 0.07, A.x1 - 0.07), z = r(A.z0 + 0.05, A.z1 - 0.05); if (ok(x, z, 0.1)) { const a = r(0, PI); k.cyl('movel', 0.0036, 0.0036, 0.15, x, A.y + 0.022, z, um(r, ['#8a3a22', '#b08a2a', '#27324a']), PI / 2, 0, a, 6); } } const x = A.x0 + 0.08, z = A.z0 + 0.1; if (ok(x, z, 0.15)) k.box('papelao', 0.11, 0.022, 0.16, x, A.y + 0.03, z, '#4a2024', 0, 0.12);
  },
  miudezas(k, r, A, ok) {
    for (let i = 0; i < 9; i++) { const x = r(A.x0 + 0.05, A.x1 - 0.05), z = r(A.z0 + 0.05, A.z1 - 0.05), a = r(0, PI), t = i % 6; if (!ok(x, z, 0.1)) continue; if (t === 0) { k.box('papelao', 0.052, 0.014, 0.034, x, A.y + 0.008, z, '#7c2a1e', 0, a); k.box('papelao', 0.04, 0.0006, 0.024, x, A.y + 0.0155, z, '#c9b27a', 0, a); } else if (t === 1) k.cyl('liso', 0.011, 0.0115, 0.085, x, A.y + 0.012, z, '#cdc3a6', PI / 2, 0, a, 10); else if (t === 2) { const c = um(r, ['#6a2230', '#2c3a52', '#4f5b3a']); k.cyl('tecido', 0.0125, 0.0125, 0.024, x, A.y + 0.016, z, c, 0, 0, 0, 12); for (const s of [0.002, 0.03]) k.cyl('movel', 0.016, 0.016, 0.004, x, A.y + s, z, '#8a6a42', 0, 0, 0, 12); } else if (t === 3) k.cyl('metal', 0.011, 0.011, 0.002, x, A.y + 0.002, z, '#9a8a5a', 0, 0, 0, 14); else if (t === 4) k.box('papelao', 0.085, 0.0012, 0.06, x, A.y + 0.0015, z, '#b9ae92', 0, a); else k.cyl('metal', 0.0045, 0.0045, 0.13, x, A.y + 0.006, z, '#2e3238', PI / 2, 0, a, 8); }
    const x = A.x0 + 0.07, z = A.z0 + 0.07; if (ok(x, z, 0.12)) k.box('movel', 0.09, 0.045, 0.07, x, A.y + 0.023, z, '#4a2f1d', 0, -0.1);
  },
  roupa(k, r, A, ok) {
    const n = Math.max(1, Math.round((A.x1 - A.x0) / 0.3)), w = (A.x1 - A.x0) / n, d = A.z1 - A.z0, C = ['#8d8a7e', '#5a4a52', '#77806f', '#a39a86', '#4b5464', '#8a6a5c'];
    for (let i = 0; i < n; i++) { const x = A.x0 + (i + 0.5) * w; if (!ok(x, (A.z0 + A.z1) / 2, 0.2)) { k.soft('tecido', w * 0.86, 0.018, d * 0.84, x, A.y + 0.008, (A.z0 + A.z1) / 2, '#6b665a', 0, 0, 0, 14); continue; } const h = Math.max(1, Math.round(r(1, A.alto > 0.14 ? 3.4 : 1.6))); for (let j = 0; j < h; j++) { const c = um(r, C); k.soft('tecido', w * r(0.8, 0.88), 0.034, d * r(0.72, 0.82), x + r(-0.008, 0.008), A.y + 0.018 + j * 0.03, (A.z0 + A.z1) / 2 + r(-0.01, 0.01), c, 0, r(-0.04, 0.04), 0, 12); k.soft('tecido', w * 0.8, 0.018, d * 0.36, x, A.y + 0.03 + j * 0.03, (A.z0 + A.z1) / 2 + d * 0.16, c, 0, 0, 0, 12); } }
  },
  talher(k, r, A, ok) {
    const n = Math.max(2, Math.round((A.x1 - A.x0) / 0.1)), w = (A.x1 - A.x0) / n, zc = (A.z0 + A.z1) / 2, L = Math.min(0.2, A.z1 - A.z0 - 0.03); for (let i = 1; i < n; i++) k.box('movel', 0.006, 0.03, A.z1 - A.z0 - 0.01, A.x0 + i * w, A.y + 0.015, zc, '#6a5038');
    for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const x = A.x0 + (i + 0.5) * w + r(-0.012, 0.012), y = A.y + 0.004 + j * 0.0045, a = r(-0.07, 0.07); if (!ok(x, zc, 0.1)) continue; k.box('metal', 0.009, 0.0025, L * 0.62, x, y, zc + L * 0.16, '#8f9292', 0, a); if (i % 3 === 0) k.sph('metal', 0.015, x - a * 0.06, y + 0.001, zc - L * 0.3, '#8f9292', 1, 0.28, 1.6); else if (i % 3 === 1) { k.box('metal', 0.022, 0.0022, L * 0.14, x, y, zc - L * 0.2, '#8f9292', 0, a); for (const s of [-1, 0, 1]) k.box('metal', 0.0035, 0.002, L * 0.2, x + s * 0.008, y, zc - L * 0.36, '#8f9292', 0, a); } else k.box('metal', 0.017, 0.0015, L * 0.42, x, y, zc - L * 0.3, '#9da0a0', 0, a); }
  },
  panelas(k, r, A, ok) {
    const w = A.x1 - A.x0; for (const [i, y] of [A.y, ...A.prat].entries()) { const x = A.x0 + w * r(0.34, 0.6), z = (A.z0 + A.z1) / 2 + r(-0.03, 0.03), R = Math.min(w * 0.34, r(0.1, 0.135)), c = um(r, ['#5c5f60', '#3c3e40', '#6b4a34', '#7b7f80']); if (!ok(x, z, R + 0.09)) continue; if (i % 2 === 0) { k.cyl('metal', R, R * 0.94, 0.12, x, y + 0.061, z, c, 0, 0, 0, 22); k.cyl('metal', R * 1.03, R * 1.03, 0.008, x, y + 0.125, z, c, 0, 0, 0, 22); k.sph('metal', 0.014, x, y + 0.142, z, '#1d1d1d'); k.box('movel', 0.022, 0.014, 0.15, x + R * 0.4, y + 0.1, z + R + 0.05, '#1c1a19', 0, 0.35); } else for (let j = 0; j < 3; j++) k.cyl('liso', R * (1 - j * 0.1), R * (0.55 - j * 0.05), 0.05, x, y + 0.026 + j * 0.022, z, um(r, ['#a9a491', '#7c8d8c', '#b59a74']), 0, 0, 0, 20); }
  },
  mantimentos(k, r, A, ok) {
    for (const y of [A.y, ...A.prat]) for (let x = A.x0 + 0.06; x < A.x1 - 0.04; x += r(0.085, 0.14)) { const z = r(A.z0 + 0.07, A.z1 - 0.09), t = r(); if (!ok(x, z, 0.11) || t < 0.16) continue; if (t < 0.5) { k.cyl('metal', 0.034, 0.034, 0.1, x, y + 0.051, z, '#8c8d88', 0, 0, 0, 16); k.cyl('papelao', 0.0347, 0.0347, 0.076, x, y + 0.051, z, um(r, ['#8a2f22', '#b08b34', '#3d5a44', '#b9a884']), 0, 0, 0, 16, true); } else if (t < 0.72) { k.cyl('liso', 0.036, 0.036, 0.11, x, y + 0.056, z, um(r, ['#8a5a24', '#6a2a1c', '#a2946a']), 0, 0, 0, 16); k.cyl('metal', 0.037, 0.037, 0.016, x, y + 0.118, z, '#6c675a', 0, 0, 0, 16); } else k.box('papelao', 0.075, r(0.15, 0.2), 0.045, x, y + 0.1, z, um(r, ['#a8793c', '#7a3a2c', '#c0b28e', '#4c5f6a']), 0, r(-0.25, 0.25)); }
  },
  limpeza(k, r, A, ok) {
    for (let x = A.x0 + 0.06; x < A.x1 - 0.04; x += r(0.1, 0.15)) { const z = r(A.z0 + 0.06, A.z1 - 0.1); if (!ok(x, z, 0.11) || r() < 0.2) continue; const c = um(r, ['#3f6a73', '#b5b09c', '#7b5a2a', '#5d3340']), h = r(0.13, 0.2); k.cyl('liso', 0.032, 0.034, h, x, A.y + h / 2, z, c, 0, 0, 0, 14); k.cyl('liso', 0.011, 0.03, 0.035, x, A.y + h + 0.017, z, c, 0, 0, 0, 14); k.cyl('liso', 0.013, 0.013, 0.022, x, A.y + h + 0.043, z, '#2b2b2b', 0, 0, 0, 12); } const x = (A.x0 + A.x1) / 2; if (ok(x, A.z1 - 0.07, 0.12)) k.soft('tecido', 0.1, 0.03, 0.07, x, A.y + 0.016, A.z1 - 0.07, '#8f8340', 0, 0.3);
  },
  louca(k, r, A, ok) {
    for (const y of [A.y, ...A.prat]) { const x = (A.x0 + A.x1) / 2 + r(-0.03, 0.03), z = (A.z0 + A.z1) / 2 - 0.02, R = Math.min(0.1, (A.x1 - A.x0) * 0.36); if (!ok(x, z, R + 0.06)) continue; if (r() < 0.55) for (let j = 0; j < 6; j++) k.cyl('liso', R, R * 0.66, 0.011, x + r(-0.003, 0.003), y + 0.006 + j * 0.0095, z, j % 2 ? '#b5ab95' : '#aaa089', 0, 0, 0, 24); else { k.lathe('liso', [[0, 0], [R * 0.55, 0], [R * 0.6, 0.012], [R, 0.07], [R * 0.98, 0.1], [R * 0.7, 0.13], [0.012, 0.142], [0.018, 0.158], [0, 0.166]], x, y, z, '#b3aa94', 24); for (const s of [-1, 1]) k.sph('liso', 0.016, x + s * R * 1.02, y + 0.078, z, '#b3aa94', 1.3, 0.6, 0.8); } }
  },
};
export function recheio(k, p, livre) {
  const r = sorte(p.id), ok = (x, z, d) => livre.every((q) => Math.hypot(q[0] - x, q[1] - z) > d), A = p.gav ? { x0: p.x - p.w / 2 + 0.045, x1: p.x + p.w / 2 - 0.045, y: p.piso, z0: p.z - p.d + 0.035, z1: p.z - 0.025, alto: p.h, prat: [] } : { prat: [], ...p.vao }; DENTRO[p.tem]?.(k, r, A, ok);
}

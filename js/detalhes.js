// Detalhes procedurais da casa: goteiras, manchas, teias, papel descascado, entulho e objetos que emitem luz.
import { tr, aoMudar } from './i18n.js';
import * as THREE from 'three';
import * as H from '../shared/house.js';
import { mat, lit, canvasTex, noise, noiseTex, simple, SCALE, U, DRIPS } from './materials.js';

let sd = 4242; const R = (a = 0, b = 1) => { sd = (sd * 16807) % 2147483647; return a + (sd / 2147483647) * (b - a); };
const T = H.WALL_T / 2, PH = H.WALL_H;

// quanto o piso acumula água: só uma poça pequena onde pinga, o resto da casa é seco
export const AGUA = { lavanderia: 0.3, banheiro: 0.24, banheiro2: 0.28 };
// onde pinga: x, z, nível, intervalo
const GOTEIRAS = [[11.7, 1.8, 0, 3.4], [14.2, 1.7, 0, 5.1], [12.9, 2.7, 1, 4.2]];
export const teto = (x, l) => (l === 2 ? 8.12 + (1 - Math.abs(x - 5) / 5) * 1.88 - 0.05 : l * 3 + PH);

export class Detalhes {
  constructor(world, B) {
    this.w = world; this.g = world.g; this.t = 0; this.gotas = GOTEIRAS.map(([x, z, l, cada]) => { const top = teto(x, l); return { x, z, l, y: l * 3, top, cada, cai: Math.sqrt((2 * (top - l * 3)) / 9.8), t: R(0, cada), bate: 9 }; });
    this.descascado(B); this.entulho(B); this.manchas(); this.teias(); this.brilhos();
  }

  // tiras de papel de parede que se soltam e enrolam, com o reboco aparecendo por baixo
  descascado(B) {
    for (const r of H.ROOMS) {
      if (!r.wall.startsWith('papel')) continue; B.zone = r.id;
      for (let k = 0; k < 7; k++) {
        const lado = k % 4, X = lado < 2, a0 = X ? r.x0 : r.z0, a1 = X ? r.x1 : r.z1, p = lado === 0 ? r.z0 + T : lado === 1 ? r.z1 - T : lado === 2 ? r.x0 + T : r.x1 - T, s = lado % 2 ? -1 : 1, larg = R(0.14, 0.42), u = R(a0 + 0.4, a1 - 0.4);
        const livre = H.WALLS.every((w) => { if (w.l !== r.l) return true; const wx = w.z1 === w.z2; if (wx !== X || Math.abs((X ? w.z1 : w.x1) - (p - s * T)) > 0.05) return true; if (u - larg < (X ? w.x1 : w.z1) || u + larg > (X ? w.x2 : w.z2)) return false; return !w.rail && w.o.every((o) => Math.abs(o.c - u) > o.w / 2 + larg / 2 + 0.45); });
        if (!livre || H.STAIRS.some((q) => q.l === r.l - 1 && (X ? u > q.x0 && u < q.x1 && p > q.z0 - 1 && p < q.z1 : u > q.z0 && u < q.z1 && p > q.x0 - 0.2))) continue;
        const topo = R(2.45, 2.66), alt = R(0.35, 0.8), y0 = r.l * 3 + topo - alt, N = 12, giro = R(2.2, 4.2), at = (du, n, y) => (X ? [u + du, y, p + s * n] : [p + s * n, y, u + du]), dir = X ? s : -s;
        const L = [], uvY = []; { let y = y0, n = 0.004, a = 0; for (let i = 0; i <= N; i++) { L.push([y, n]); uvY.push((topo - alt + (i / N) * alt) / SCALE[r.wall]); a = giro * (i / N) ** 1.8; y += Math.cos(a) * (alt / N); n += Math.sin(a) * (alt / N); } }
        const e = (i) => larg / 2 * (1 - 0.35 * (i / N) * R(0.4, 1)), wd = L.map((_, i) => [e(i), e(i)]), k0 = SCALE[r.wall], kr = SCALE.reboco;
        for (let i = 0; i < N; i++) { const [y1, n1] = L[i], [y2, n2] = L[i + 1], [l1, r1] = wd[i], [l2, r2] = wd[i + 1], q = dir > 0 ? [at(-l1, n1, y1), at(r1, n1, y1), at(r2, n2, y2), at(-l2, n2, y2)] : [at(r1, n1, y1), at(-l1, n1, y1), at(-l2, n2, y2), at(r2, n2, y2)]; B.quad(r.wall, q, [[(u - l1) / k0, uvY[i]], [(u + r1) / k0, uvY[i]], [(u + r2) / k0, uvY[i + 1]], [(u - l2) / k0, uvY[i + 1]]], '#d8d2c0'); B.quad('papelao', [q[1], q[0], q[3], q[2]], [[0, uvY[i]], [larg, uvY[i]], [larg, uvY[i + 1]], [0, uvY[i + 1]]], '#d9cba8'); }
        const M = 9, bo = (j) => larg / 2 + 0.03 * noise(j / M + u, 0.4, 8) - 0.01; // ferida na parede, de borda irregular
        for (let j = 0; j < M; j++) { const y1 = y0 + (alt * j) / M, y2 = y0 + (alt * (j + 1)) / M, b1 = bo(j), b2 = bo(j + 1), q = dir > 0 ? [at(-b1, 0.002, y1), at(b1, 0.002, y1), at(b2, 0.002, y2), at(-b2, 0.002, y2)] : [at(b1, 0.002, y1), at(-b1, 0.002, y1), at(-b2, 0.002, y2), at(b2, 0.002, y2)]; B.quad('reboco', q, [[(u - b1) / kr, y1 / kr], [(u + b1) / kr, y1 / kr], [(u + b2) / kr, y2 / kr], [(u - b2) / kr, y2 / kr]], '#8d8574'); }
      }
    }
  }

  // lascas de reboco e papel no chão, mais juntas sob as goteiras
  entulho(B) {
    const livre = (x, z, l) => { const r = H.ROOMS.find((q) => q.l === l && x > q.x0 + 0.15 && x < q.x1 - 0.15 && z > q.z0 + 0.15 && z < q.z1 - 0.15); if (!r || r.id === 'escadaSotao') return null; for (const s of H.STAIRS) if ((s.l === l || s.l + 1 === l) && x > s.x0 - 0.1 && x < s.x1 + 0.1 && z > s.z0 - 0.1 && z < s.z1 + 0.1) return null; for (const it of H.FURNITURE) { if (it.l !== l || !it.w) continue; const o = Math.round(it.r) % 2, w = (o ? it.d : it.w) / 2 + 0.03, d = (o ? it.w : it.d) / 2 + 0.03; if (Math.abs(x - it.x) < w && Math.abs(z - it.z) < d && it.t !== 'quadro') return null; } return r; };
    const lasca = (x, z, l, s) => { const r = livre(x, z, l); if (!r) return; B.zone = r.id; const m = l === 2 ? 'tabua' : 'reboco', g = new THREE.DodecahedronGeometry(1, 0), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const a = P.getX(i), b = P.getY(i), c = P.getZ(i), k = 0.75 + 0.5 * noise(a * 0.31 + 0.5 + x, b * 0.27 + c * 0.19 + 0.5 + z, 16); P.setXYZ(i, a * k, b * k, c * k); } g.computeVertexNormals(); const h = s * R(0.18, 0.4); B.geo(m, g, B.M(x, l * 3 + h * 0.55, z, R(-0.3, 0.3), R(0, 6.28), R(-0.3, 0.3), s, h, s * R(0.6, 1)), ['#b8b09e', '#9d9584', '#8a7f6c'][Math.floor(R(0, 3))], 0.12, 0.12); };
    for (const g of this.gotas) for (let i = 0; i < 9; i++) { const a = R(0, 6.28), d = R(0.12, 0.75); lasca(g.x + Math.cos(a) * d, g.z + Math.sin(a) * d, g.l, R(0.008, 0.034)); }
    for (let i = 0; i < 260; i++) { const r = H.ROOMS[Math.floor(R(0, H.ROOMS.length))], borda = R() < 0.7, x = borda && R() < 0.5 ? (R() < 0.5 ? r.x0 + R(0.16, 0.4) : r.x1 - R(0.16, 0.4)) : R(r.x0, r.x1), z = borda ? (R() < 0.5 ? r.z0 + R(0.16, 0.4) : r.z1 - R(0.16, 0.4)) : R(r.z0, r.z1); lasca(x, z, r.l, R(0.006, 0.022)); }
    for (let i = 0; i < 46; i++) { const r = H.ROOMS[Math.floor(R(0, H.ROOMS.length))], x = R(r.x0, r.x1), z = R(r.z0, r.z1); if (!livre(x, z, r.l)) continue; B.zone = r.id; const w = R(0.05, 0.13), g = new THREE.PlaneGeometry(w, w * R(0.7, 1.5), 4, 4), P = g.attributes.position; for (let k = 0; k < P.count; k++) P.setZ(k, noise(P.getX(k) * 3 + 0.5 + i * 0.1, P.getY(k) * 3 + 0.5, 32) * 0.022); g.computeVertexNormals(); B.geo('papelao', g, B.M(x, r.l * 3 + 0.004, z, -Math.PI / 2, 0, R(0, 6.28)), '#cfc4a6', 0.2, 0.2); }
  }

  // infiltração no teto, em volta de cada goteira
  manchas() {
    const tex = canvasTex(512, 512, (g, w) => { const im = g.createImageData(w, w), d = im.data; for (let y = 0, i = 0; y < w; y++) for (let x = 0; x < w; x++, i += 4) { const u = x / w - 0.5, v = y / w - 0.5, n = noise(x / w, y / w, 6) * 0.6 + noise(x / w, y / w, 17) * 0.4, r = Math.hypot(u, v) * 2 + (n - 0.5) * 0.75, dentro = Math.max(0, Math.min(1, (0.78 - r) * 5)), anel = Math.exp(-(((r - 0.72) / 0.055) ** 2)) * 0.9 + Math.exp(-(((r - 0.45) / 0.05) ** 2)) * 0.5; d[i] = 62; d[i + 1] = 42; d[i + 2] = 20; d[i + 3] = Math.min(1, dentro * (0.32 + n * 0.3) + anel * 0.6 * (r < 0.95 ? 1 : 0)) * 235; } g.putImageData(im, 0, 0); });
    const m = lit(new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: 0.35, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    for (const q of this.gotas) { if (q.l === 2) continue; const s = R(1.1, 2.0), p = new THREE.Mesh(new THREE.PlaneGeometry(s, s), m); p.rotation.set(Math.PI / 2, 0, R(0, 6)); p.position.set(q.x, q.top - 0.004, q.z); p.receiveShadow = true; this.g.add(p); }
  }

  teias() {
    const tex = canvasTex(512, 512, (g, w) => { g.lineCap = 'round'; const raios = [0.02, 0.27, 0.5, 0.78, 1.02, 1.29, 1.55], f = (a, r) => [Math.cos(a) * r * w, Math.sin(a) * r * w]; g.strokeStyle = 'rgba(214,214,208,.75)'; g.lineWidth = 1.6; for (const a of raios) { g.beginPath(); g.moveTo(0, 0); g.lineTo(...f(a, 1.05 - 0.12 * Math.sin(a * 7))); g.stroke(); } g.lineWidth = 1.1; for (let k = 1; k < 15; k++) { const r = 0.06 + k * 0.062; g.strokeStyle = `rgba(210,210,205,${0.62 - k * 0.018})`; for (let i = 0; i < raios.length - 1; i++) { if (noise(k * 0.13 + 0.2, i * 0.17 + 0.3, 32) > 0.77) continue; const a = f(raios[i], r), b = f(raios[i + 1], r), m = f((raios[i] + raios[i + 1]) / 2, r * 0.9); g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(...m, ...b); g.stroke(); } } for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(190,186,176,.5)'; const q = f(noise(i * 0.31, 0.2, 64) * 1.57, noise(i * 0.17, 0.8, 64) * 0.9); g.beginPath(); g.arc(q[0], q[1], 1.5 + (i % 3), 0, 7); g.fill(); } });
    const P = [], N = [], Uv = [], I = [], Q = 7;
    const teia = (x, y, z, sx, sz, L) => { const o = P.length / 3, cai = R(0.35, 0.75); for (let j = 0; j <= Q; j++) for (let i = 0; i <= Q; i++) { const a = i / Q, b = j / Q; P.push(x + sx * a * L, y - (1 - Math.max(a, b)) * L * cai - Math.sin(a * 3.1) * Math.sin(b * 3.1) * L * 0.16 - 0.01, z + sz * b * L); N.push(-sx * 0.4, -0.7, -sz * 0.4); Uv.push(a, 1 - b); if (i < Q && j < Q) { const k = o + j * (Q + 1) + i; I.push(k, k + 1, k + Q + 2, k, k + Q + 2, k + Q + 1); } } };
    for (const r of H.ROOMS) { if (r.id === 'escadaSotao') continue; for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { if (R() < 0.3) continue; const x = sx > 0 ? r.x0 + T : r.x1 - T, z = sz > 0 ? r.z0 + T : r.z1 - T; teia(x, r.l === 2 ? 8.06 : r.l * 3 + PH, z, sx, sz, R(0.35, r.l === 2 ? 1.1 : 0.7)); } }
    for (const [x, z, sx, sz] of [[2.66, 3.6, 1, 1], [7.33, 6.9, -1, -1], [6.9, 5.9, 1, 1]]) teia(x, 8.6, z, sx, sz, 1.1);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(Uv, 2)); g.setIndex(I);
    const m = new THREE.Mesh(g, lit(new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.55 }))); m.receiveShadow = true; m.renderOrder = 3; this.g.add(m);
  }

  // ------------------------------------------------------------ mapas emissivos
  tela(tex, w, h, x, y, z, ry, k, cor = '#0a0b0a') { const m = lit(new THREE.MeshStandardMaterial({ color: cor, roughness: 0.18, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: k })), p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.y = ry; this.g.add(p); return m; }
  brilhos() {
    const visor = (txt, cor, w = 256, h = 96) => canvasTex(w, h, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `bold ${h * 0.74}px "Courier New", monospace`; g.shadowColor = cor; g.shadowBlur = 16; g.fillStyle = cor; for (let i = 0; i < 2; i++) g.fillText(txt, w / 2, h * 0.54); });
    // relógio do criado-mudo, visor do fogão e monitor do escritório
    const caixa = (w, h, d, x, y, z, cor) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), simple(cor, { roughness: 0.4 })); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; this.g.add(b); };
    caixa(0.12, 0.075, 0.2, 0.3, 3.605, 10.42, '#191512'); this.relogio = this.tela(visor('3:33', '#ff2a12'), 0.17, 0.06, 0.362, 3.607, 10.42, Math.PI / 2, 2.2); const olha = () => visor(tr('OLHA'), '#ff2a12'); this.rel = [this.relogio.emissiveMap, olha()];
    this.fogao = this.tela(visor('12:00', '#46ff9a'), 0.13, 0.045, 1.1, 0.962, 0.105, 0, 1.6);
    const term = (ls, cor) => canvasTex(512, 384, (g, w, h) => { g.fillStyle = '#020604'; g.fillRect(0, 0, w, h); g.font = '26px "Courier New", monospace'; g.fillStyle = cor; g.shadowColor = cor; g.shadowBlur = 9; ls.forEach((l, i) => g.fillText(l, 28, 48 + i * 34)); g.shadowBlur = 0; g.fillStyle = 'rgba(0,0,0,.35)'; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 2); });
    const terms = () => [term(['C:\\ASHLEY> dir', '', tr('DIARIO   TXT   3.333'), tr('FOTOS    <DIR>'), tr('ELA      ???   0'), '', 'C:\\ASHLEY> _'], '#58e08a'), term(Array.from({ length: 10 }, (_, i) => '  '.repeat(i % 3) + (i % 4 === 3 ? tr('OLHA PRA MIM') : tr('EU TE VEJO'))), '#e0483a')]; this.term = terms(); aoMudar(() => { this.rel[1] = olha(); this.term = terms(); this.mood(this.humor || 0); }); this.monitor = this.tela(this.term[0], 0.33, 0.24, 0.5525, 3.99, 4.0, Math.PI / 2, 0.55);
    // brasa do aquecedor, atrás da grade
    const br = canvasTex(256, 256, (g, w) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, w); for (let i = 0; i < 90; i++) { const x = noise(i * 0.17, 0.3, 64) * w, y = w * (0.45 + noise(i * 0.29, 0.7, 64) * 0.5), r = 12 + (i % 7) * 6, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,170,60,.5)'); q.addColorStop(0.5, 'rgba(230,70,10,.35)'); q.addColorStop(1, 'rgba(120,10,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); } g.fillStyle = '#000'; for (let i = 0; i < 7; i++) g.fillRect(0, i * 38 + 8, w, 15); });
    this.brasa = this.tela(br, 0.13, 0.16, 12.7, 0.35, 0.779, 0, 3);
    // rachaduras em brasa no tabuleiro, que crescem enquanto ele queima
    const rac = canvasTex(512, 350, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.lineCap = 'round'; const racha = (x, y, a, l, t) => { if (l < 7) return; const x1 = x + Math.cos(a) * l, y1 = y + Math.sin(a) * l; for (const [c, k] of [['rgba(190,30,0,.35)', 4], ['rgba(255,120,20,.8)', 1.6], ['rgba(255,226,150,1)', 0.6]]) { g.strokeStyle = c; g.lineWidth = t * k; g.beginPath(); g.moveTo(x, y); g.lineTo(x1, y1); g.stroke(); } const v = noise(x * 0.013 + 0.1, y * 0.017 + 0.2, 32) - 0.5; racha(x1, y1, a + v * 2.4, l * 0.9, t * 0.9); if (v > 0.08) racha(x1, y1, a - 1.1, l * 0.7, t * 0.7); }; for (let i = 0; i < 13; i++) racha(w / 2 + Math.cos(i) * 26, h / 2 + Math.sin(i) * 18, i * 0.49, 34, 4); });
    this.w.board.traverse((o) => { if (o.isMesh && o.material.map) { o.material.emissive = new THREE.Color(1, 1, 1); o.material.emissiveMap = rac; o.material.emissiveIntensity = 0; this.tab = o.material; } });
    // água parada na banheira de cima
    const ag = new THREE.PlaneGeometry(0.62, 1.52); ag.setAttribute('aWet', new THREE.BufferAttribute(new Float32Array(4).fill(1), 1)); const am = new THREE.MeshStandardMaterial({ color: '#120f0b', roughness: 0.3 }); am.defines.USE_WET = ''; const a = new THREE.Mesh(ag, lit(am)); a.rotation.x = -Math.PI / 2; a.position.set(15.5, 3.36, 1.5); a.receiveShadow = true; this.g.add(a);
  }

  mood(m) { this.humor = m; this.relogio.emissiveMap = this.rel[m > 0 ? 1 : 0]; this.monitor.emissiveMap = this.term[m > 0 ? 1 : 0]; }

  update(dt, cam, fogo) {
    const t = (this.t += dt), s = Math.min(1, this.w.surge), cl = H.levelOf(cam.y - 1.2);
    this.relogio.emissiveIntensity = 2.2 * s; this.fogao.emissiveIntensity = t % 1.2 < 0.7 ? 1.6 * s : 0.03; this.monitor.emissiveIntensity = (0.55 + 0.05 * Math.sin(t * 40)) * s; this.brasa.emissiveIntensity = 2.4 + Math.sin(t * 5.3) * 0.5 + Math.sin(t * 13) * 0.25; if (this.tab) this.tab.emissiveIntensity = fogo * (3.2 + Math.sin(t * 11) * 0.7);
    for (const q of this.gotas) { q.t += dt; q.bate += dt; const f = q.t - (q.cada - q.cai); q.gota = f > 0 ? q.top - 4.9 * f * f : f > -0.5 ? q.top : null; if (q.t >= q.cada) { q.t = R(-0.4, 0); q.bate = 0; q.bateu = true; } }
    const perto = this.gotas.map((q) => [q.l === cl ? Math.hypot(q.x - cam.x, q.z - cam.z) : 50 + Math.abs(q.l - cl), q]).sort((a, b) => a[0] - b[0]).slice(0, DRIPS); this.perto = perto.map((p) => p[1]);
    for (let i = 0; i < DRIPS; i++) { const q = perto[i]?.[1]; if (q) U.uDrip.value[i].set(q.x, q.y, q.z, q.bate); }
  }
}

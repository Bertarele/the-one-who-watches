// Monta a casa a partir da planta em shared/house.js.
import * as THREE from 'three';
import * as H from '../shared/house.js';
import { Builder } from './builder.js';
import { PROPS, alca, ALCA } from './props.js';
import { Gavetas } from './gavetas.js';
import { frestas } from './moveis.js';
import { peca, modelo } from './modelos.js';
import { muralTex } from './props2.js';
import { quadro } from './quadros.js';
import { Fora } from './fora.js';
import { Cortina } from './pano.js';
import { Detalhes, AGUA } from './detalhes.js';
import { Reflexos } from './reflexos.js';
import { tr, comTexto } from './i18n.js';
import { mat, U, MAX_LAMPS, OPENINGS, simple, glow, lit, canvasTex, tapeteTex, passadeira, escritaTex, bilheteTex, SCALE, LARG, grime, noise } from './materials.js';

const T = H.WALL_T / 2;
// o fundo da abertura do duto: um plano que mostra, em perspectiva, as paredes de metal sumindo no escuro
const fundoDoDuto = (w, h) => new THREE.ShaderMaterial({ uniforms: { m: { value: new THREE.Vector2(w / 2, h / 2) } },
  vertexShader: 'varying vec3 p,d; void main(){ p=position; vec3 c=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz; d=position-c; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: 'varying vec3 p,d; uniform vec2 m; void main(){ vec3 r=normalize(d); if(r.z>-.001){ gl_FragColor=vec4(0.,0.,0.,1.); return; } vec2 t=(sign(r.xy)*m-p.xy)/(abs(r.xy)+1e-4)*1.; float k=min(t.x*sign(r.x),t.y*sign(r.y)); vec3 q=p+r*k; float z=-q.z, junta=smoothstep(.02,.0,abs(fract(z*2.6+.1)-.5)*.38); float luz=exp(-z*5.5)*(t.x*sign(r.x)<t.y*sign(r.y)?.75:(r.y<0.?1.:.4)); gl_FragColor=vec4(vec3(.030,.031,.030)*luz*(1.-junta*.7),1.); }' });
// empurra para trás a profundidade de tudo o que se vê pela boca do duto, sem mudar a imagem: abre espaço para alguém lá dentro
const afunda = () => new THREE.ShaderMaterial({ colorWrite: false, depthFunc: THREE.AlwaysDepth, stencilWrite: true, stencilFunc: THREE.EqualStencilFunc, stencilRef: 1, fragmentShader: 'void main(){ gl_FragColor=vec4(0.); }',
  vertexShader: 'void main(){ vec4 q=modelViewMatrix*vec4(position,1.); q.xyz*=1.+3./length(q.xyz); gl_Position=projectionMatrix*q; }' });
const LAMBRI = { corredor: '#4d3322', corredor2: '#4d3322', jantar: '#3a2218', biblioteca: '#33201a' };
const BRUTO = new Set(['reboco', 'tijolo', 'paredeVelha', 'fachada', 'tabua', 'azulejo']); // paredes sem rodapé de madeira
const ROOM_AT = (x, z, l) => H.ROOMS.find((r) => r.l === l && x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1);
const clampAbs = (v, m) => Math.max(-m, Math.min(m, v));
// dois segmentos [andar, x0, z0, x1, z1] se cruzam no plano do chão, com uma folga de um palmo
const cruza = (p, q, f = 0.1) => { for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) if (Math.hypot(p[1] + ((p[3] - p[1]) * i) / 8 - q[1] - ((q[3] - q[1]) * j) / 8, p[2] + ((p[4] - p[2]) * i) / 8 - q[2] - ((q[4] - q[2]) * j) / 8) < f) return true; return false; };
const LIVRE = [-99, -99, -99, 99, 99, 99], PH = H.WALL_H, PORTA_SOL = new THREE.Vector3(0.12, 0.3, 0.95).normalize();

export function plane(tex, w, h, o = {}) {
  const m = lit(new THREE.MeshStandardMaterial({ map: tex, transparent: !!o.alpha, depthWrite: !o.alpha, roughness: o.r ?? 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: o.both ? THREE.DoubleSide : THREE.FrontSide }));
  m.forceSinglePass = true; const me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); me.receiveShadow = true; return me;
}

// a partitura aberta em cima do teclado: duas páginas gastas, de longe só se vê que é música
const pautaTex = () => canvasTex(512, 406, (g, W, Hh) => {
  g.fillStyle = '#9c8f70'; g.fillRect(0, 0, W, Hh); const r = (i) => noise(i * 0.617, 0.37, 64); g.strokeStyle = g.fillStyle = '#241c14';
  for (const x0 of [22, 274]) for (let s = 0; s < 5; s++) { const y = 38 + s * 72; g.lineWidth = 1.1; for (let l = 0; l < 5; l++) { g.beginPath(); g.moveTo(x0, y + l * 7); g.lineTo(x0 + 216, y + l * 7); g.stroke(); } for (const q of [0, 72, 144, 216]) { g.beginPath(); g.moveTo(x0 + q, y); g.lineTo(x0 + q, y + 28); g.stroke(); }
    for (let n = 0; n < 11; n++) { const i = x0 + s * 31 + n * 7, x = x0 + 18 + n * 18.5, h = Math.round(r(i) * 11 - 1.5) * 3.5; g.save(); g.translate(x, y + h); g.rotate(-0.35); g.beginPath(); g.ellipse(0, 0, 4.4, 3.2, 0, 0, 7); g.fill(); g.restore(); g.lineWidth = 1.3; const c = h > 14 ? -1 : 1; g.beginPath(); g.moveTo(x - c * 4, y + h); g.lineTo(x - c * 4, y + h + c * 21); g.stroke(); } }
  const d = g.createLinearGradient(236, 0, 276, 0); d.addColorStop(0, 'rgba(20,12,6,0)'); d.addColorStop(0.5, 'rgba(20,12,6,.55)'); d.addColorStop(1, 'rgba(20,12,6,0)'); g.fillStyle = d; g.fillRect(236, 0, 40, Hh); grime(g, W, Hh, 0.3, 0.4);
});

const _gira = new THREE.Matrix4(), _volta = new THREE.Matrix4();

export class World {
  constructor(scene) {
    this.scene = scene; this.g = new THREE.Group(); scene.add(this.g);
    this.doors = {}; this.lamps = []; this.portraits = []; this.evil = new THREE.Group(); this.g.add(this.evil);
    this.cortinas = []; this.corpos = []; this.vaos = []; this.vendoFora = true; this.fogo = 0; this.dark = 0; this.mood = 0; this.t = 0; this.surge = 1;
    const B = (this.B = new Builder());
    H.WALLS.forEach((w) => this.wall(B, w));
    this.floors(B); this.stairs(B); this.attic(B); this.fora = new Fora(this, B); for (const j of this.vaos) this.fora.janela(B, ...j);
    this.portasFora = []; H.DOORS.forEach((d) => this.door(d));
    for (const it of H.FURNITURE) this.furniture(B, it);
    this.dutos(B);
    this.things(); this.det = new Detalhes(this, B);
    this.espelhinhos(B); this.casa = B.build(); this.vidros = B.vidros.map((v) => Reflexos.vidro(v)); for (const v of this.vidros) this.casa.add(v); this.g.add(this.casa); this.dono = {}; for (const m of this.casa.children) if (m.userData.dono) (this.dono[m.userData.dono] ||= []).push(m); this.frestas = {}; this.zonas = {}; for (const m of this.casa.children) { const z = m.name.split('@')[1]; (this.zonas[H.ROOMS.find((r) => r.id === z)?.fora ? 'fora' : z] ||= []).push(m); } this.ligar(); this.gavetas = new Gavetas(this, B.abriveis); // varanda conta como lado de fora
    this.roupas = this.casa.children.filter((m) => /^roupa_(?!toalha)/.test(m.name)).map((m, i) => { const W = m.userData.eixo, p = new THREE.Vector3().setFromMatrixPosition(W); return { m, p, base: m.matrix.clone(), i, a: 0, v: 0 }; });
    this.contact(); this.lights(); this.writings();
  }

  // roupas no varal: pêndulos presos na corda, que o ar mexe de leve e quem passa empurra
  balancar(dt, cam, sopro) {
    if (!this.roupas.length || (this.vis && !this.vis.has('lavanderia'))) return; const h = Math.min(dt, 0.05);
    for (const r of this.roupas) {
      let f = -r.a * 16 - r.v * 1.7 + (Math.sin(this.t * 1.3 + r.i * 1.9) + Math.sin(this.t * 0.53 + r.i * 0.8)) * 0.16 * sopro; for (const [x, y, z] of this.corpos) { const dx = r.p.x - x, dz = r.p.z - z; if (Math.abs(dx) < 0.4 && Math.abs(dz) < 0.55 && Math.abs(r.p.y - y - 1.6) < 1.2) f += Math.sign(dx || 1) * (1 - Math.abs(dx) / 0.4) * (1 - Math.abs(dz) / 0.55) * 34; }
      r.v += f * h; r.a = Math.max(-0.85, Math.min(0.85, r.a + r.v * h)); _gira.makeRotationZ(r.a).setPosition(r.p); r.m.matrix.multiplyMatrices(_gira, _volta.makeTranslation(-r.p.x, -r.p.y, -r.p.z)).multiply(r.base); r.m.matrixWorldNeedsUpdate = true;
    }
  }

  // ------------------------------------------------------------ paredes
  wall(B, w) {
    const X = w.z1 === w.z2, a0 = X ? w.x1 : w.z1, a1 = X ? w.x2 : w.z2, p = X ? w.z1 : w.x1, y = w.l * H.FLOOR_H;
    if (w.cerca || w.grade) return; // desenhadas em fora.js
    if (w.rail) return this.rail(B, X, a0, a1, p, y);
    const top = w.top || (w.l === 2 ? (X ? 4.1 : 2.2) : H.FLOOR_H);
    const at = (u, off, yy) => (X ? [u, y + yy, p + off] : [p + off, y + yy, u]);
    const cuts = new Set();
    for (const r of H.ROOMS) if (r.l === w.l) for (const v of X ? [r.x0, r.x1] : [r.z0, r.z1]) if (v > a0 && v < a1) cuts.add(v);
    // quina virada para fora: cada face segue até a espessura da outra parede, senão fica um vão aberto no canto
    const quina = (u, dir, sd) => { let vira = 0; if (w.l > 1) return 0; for (const q of H.WALLS) { if (q === w || q.l !== w.l || q.rail || q.cerca || q.grade) continue; const Y = q.z1 === q.z2, b0 = Y ? q.x1 : q.z1, b1 = Y ? q.x2 : q.z2, pp = Y ? q.z1 : q.x1; if (Y === X) { if (Math.abs(pp - p) < 0.02 && b0 < u + dir * 0.1 && b1 > u + dir * 0.1) return 0; } else if (Math.abs(pp - u) < 0.02 && b0 < p + 0.02 && b1 > p - 0.02) { if (sd > 0 ? b1 > p + 0.1 : b0 < p - 0.1) return 0; vira = 1; } } return vira ? T : 0; };
    const piece = (s, e, y0, y1) => {
      const c = [s, ...[...cuts].filter((v) => v > s + 0.01 && v < e - 0.01).sort((m, n) => m - n), e];
      for (let i = 0; i < c.length - 1; i++) for (const sd of [-1, 1]) {
        const q0 = !i && s === a0 ? quina(a0, -1, sd) : 0, q1 = i === c.length - 2 && e === a1 ? quina(a1, 1, sd) : 0, u0 = c[i] - q0, u1 = c[i + 1] + q1, mid = (c[i] + c[i + 1]) / 2, r = ROOM_AT(X ? mid : p + sd * 0.3, X ? p + sd * 0.3 : mid, w.l);
        if (!r && !(w.ext && !(w.l === 2 && X))) continue;
        B.zone = r ? r.id : 'fora'; const par = r ? r.wall : 'fachada';
        const flip = X ? sd < 0 : sd > 0, k = SCALE[par];
        const face = (f0, f1, off, m, col) => {
          const a = at(flip ? u1 : u0, sd * off, f0), b = at(flip ? u0 : u1, sd * off, f0), d = at(flip ? u0 : u1, sd * off, f1), g = at(flip ? u1 : u0, sd * off, f1), kk = SCALE[m];
          const lg = LARG[m] || 1, sal = lg > 1 ? p * 0.23 + sd * 0.31 : 0, ua = ((flip ? -u1 : u0) / kk + sal) / lg, ub = ((flip ? -u0 : u1) / kk + sal) / lg;
          B.quad(m, [a, b, d, g], [[ua, f0 / kk], [ub, f0 / kk], [ub, f1 / kk], [ua, f1 / kk]], col);
        };
        void k;
        face(y0, y1, T, par); if (!r) continue;
        const bx = (h, d, cy, m, col) => { const v0 = u0 - (q0 && X ? d : 0), v1 = u1 + (q1 && X ? d : 0), L = v1 - v0, me = (v0 + v1) / 2; X ? B.box(m, L, h, d, me, y + cy, p + sd * (T + d / 2), col) : B.box(m, d, h, L, p + sd * (T + d / 2), y + cy, me, col); };
        const lam = LAMBRI[r.id];
        if (y0 < 0.05 && w.l < 2) {
          if (lam && y1 > 1) {
            bx(0.92, 0.018, 0.46, 'movel', lam); bx(0.05, 0.045, 0.94, 'movel', lam); bx(0.14, 0.03, 0.07, 'movel', lam);
            const n = Math.max(1, Math.round((u1 - u0) / 0.42)), st = (u1 - u0) / n;
            for (let q = 0; q <= n; q++) { const v = u0 + q * st + (!q && q0 ? (X ? -0.003 : 0.025) : q === n && q1 ? (X ? 0.003 : -0.025) : 0); X ? B.box('movel', 0.05, 0.8, 0.012, v, y + 0.5, p + sd * (T + 0.022), lam) : B.box('movel', 0.012, 0.8, 0.05, p + sd * (T + 0.022), y + 0.5, v, lam); }
          } else if (!BRUTO.has(r.wall)) bx(0.13, 0.022, 0.065, 'movel', '#5a4632');
        }
        if (y1 > 2.7 && w.l < 2 && r.wall.startsWith('papel')) bx(0.07, 0.05, PH - 0.035, 'movel', '#6a5a44');
      }
    };
    let cur = a0;
    for (const o of [...w.o].sort((m, n) => m.c - n.c)) {
      const s = o.c - o.w / 2, e = o.c + o.w / 2;
      piece(cur, s, 0, top);
      if (o.k === 'janela') { piece(s, e, 0, o.y0); piece(s, e, o.y1, top); this.window(B, w, o, X, p, y); } else { piece(s, e, o.h, top); this.frame(B, w, o, X, p, y); }
      cur = e;
    }
    piece(cur, a1, 0, top);
    // ponta solta: a parede acaba no meio do cômodo e ganha um remate de madeira, senão fica oca
    for (const [u, dir] of [[a0, -1], [a1, 1]]) {
      const x = X ? u : p, z = X ? p : u; if (H.WALLS.some((q) => q !== w && q.l === w.l && !q.rail && !q.cerca && !q.grade && x > q.x1 - 0.12 && x < q.x2 + 0.12 && z > q.z1 - 0.12 && z < q.z2 + 0.12)) continue;
      const r = ROOM_AT(X ? u + dir * 0.3 : p, X ? p : u + dir * 0.3, w.l); if (!r) continue; B.zone = r.id; const h = w.l < 2 ? PH : top, L = 2 * T + 0.05, bx = (len, alt, dep, yy, off, col) => (X ? B.box('movel', dep, alt, len, u + dir * off, y + yy, p, col) : B.box('movel', len, alt, dep, p, y + yy, u + dir * off, col));
      bx(L, h, 0.05, h / 2, 0.02, '#4d3322'); bx(L + 0.05, 0.16, 0.08, 0.08, 0.02, '#4d3322'); bx(L + 0.05, 0.08, 0.08, h - 0.04, 0.02, '#5a4632');
    }
  }

  rail(B, X, a0, a1, p, y) {
    B.zone = y > 4 ? 'sotao' : (X ? p : a0) > 11.9 ? 'fora' : 'corredor2'; const L = a1 - a0, m = (a0 + a1) / 2, c = '#3d2416', b = (w, h, u, yy, s = w) => (X ? B.box('movel', w, h, s, u, y + yy, p, c) : B.box('movel', s, h, w, p, y + yy, u, c));
    b(L, 0.06, m, 0.98, 0.08); b(L, 0.05, m, 0.06, 0.06);
    const n = Math.round(L / 0.14); for (let i = 0; i <= n; i++) b(0.028, 0.9, a0 + (i / n) * L, 0.5);
    for (const u of [a0, a1]) b(0.1, 1.15, u, 0.57);
  }

  // cada lado do batente pertence ao cômodo daquele lado: com a porta fechada o jogo não desenha o outro lado
  frame(B, w, o, X, p, y) {
    const col = o.k === 'arco' ? '#4a3422' : '#5a4430', D = T + 0.015;
    const b = (len, h, dep, u, yy, off = 0) => (X ? B.box('movel', len, h, dep, u, y + yy, p + off, col) : B.box('movel', dep, h, len, p + off, y + yy, u, col));
    for (const f of [-1, 1]) {
      const r = ROOM_AT(X ? o.c : p + f * 0.3, X ? p + f * 0.3 : o.c, w.l); B.zone = !r || r.fora ? 'fora' : r.id;
      for (const s of [-1, 1]) { b(0.035, o.h, D, o.c + s * (o.w / 2 - 0.012), o.h / 2, (f * D) / 2); b(0.09, o.h + 0.08, 0.025, o.c + s * (o.w / 2 + 0.04), (o.h + 0.08) / 2, f * (T + 0.012)); }
      b(o.w, 0.035, D, o.c, o.h - 0.012, (f * D) / 2); b(o.w + 0.2, 0.1, 0.03, o.c, o.h + 0.05, f * (T + 0.014));
    }
  }

  window(B, w, o, X, p, y) {
    const q0 = ROOM_AT(X ? o.c : p + 0.3, X ? p + 0.3 : o.c, w.l), inn = q0 && !q0.fora ? 1 : -1, cy = (o.y0 + o.y1) / 2, hh = o.y1 - o.y0, r = ROOM_AT(X ? o.c : p + inn * 0.3, X ? p + inn * 0.3 : o.c, w.l); B.zone = r.id;
    const b = (m, len, h, dep, u, yy, off, col) => (X ? B.box(m, len, h, dep, u, y + yy, p + off * inn, col) : B.box(m, dep, h, len, p + off * inn, y + yy, u, col));
    const c = '#6a5d48';
    for (const s of [-1, 1]) { b('movel', 0.07, hh + 0.1, 0.1, o.c + s * o.w / 2, cy, 0.06, c); b('movel', o.w + 0.1, 0.06, s < 0 ? 0.2 : 0.1, o.c, s < 0 ? o.y0 : o.y1, s < 0 ? 0.1 : 0.06, c); }
    this.vaos.push([o, X, p, y, inn]);
    // facho de luar que entra pela janela
    { const k = r.id === 'sotao' ? 1 : { sala: 1, cozinha: 1, quarto: 1, infancia: 1, jantar: 1, escritorio: 1, biblioteca: 1, hospedes: 1, atelie: 1 }[r.id] ? 0.74 : 1, d = new THREE.Vector3(X ? 0.24 : -inn * 0.86, 0.5, X ? -inn * 0.86 : 0.24).normalize(); (this.janelas ||= []).push({ c: [X ? o.c : p, y + cy, X ? p : o.c], hw: (o.w / 2) * k - 0.02, hh: hh / 2 - 0.02, d, ax: X ? 1 : 0, b0: [r.x0, y, r.z0], b1: [r.x1, y + (r.l === 2 ? 4.2 : 3), r.z1], l: w.l }); }
    // cortinas
    const cor = { sala: '#5a3a34', cozinha: '#8a8468', quarto: '#4a5260', infancia: '#8a6a6c', jantar: '#4a2020', escritorio: '#3e4a3c', biblioteca: '#3a1c1c', hospedes: '#6a6450', atelie: '#8a8272' }[r.id];
    if (cor) {
      const L = o.w * 0.36, h = r.id === 'cozinha' ? hh + 0.15 : o.y1 + 0.02, y0 = r.id === 'cozinha' ? o.y0 - 0.1 : 0.12;
      for (const s of [-1, 1]) { const u = o.c + s * (o.w / 2 + 0.06), off = p + inn * (T + 0.09); this.cortinas.push(new Cortina(this.g, { x: X ? u : off, y: y + y0 + h, z: X ? off : u, larg: L, alt: h, eixo: X ? [1, 0] : [0, 1], dentro: X ? [0, inn] : [inn, 0], cor, nivel: w.l })); }
      X ? B.cyl('metal', 0.013, 0.013, o.w + 0.6, o.c, y + y0 + h, p + inn * (T + 0.09), '#5a4a2a', 0, 0, 1.57, 8) : B.cyl('metal', 0.013, 0.013, o.w + 0.6, p + inn * (T + 0.09), y + y0 + h, o.c, '#5a4a2a', 1.57, 0, 0, 8);
    }
    this.lamps.push({ id: 'lua', x: X ? o.c : p + inn * 0.35, y: y + o.y1 - 0.15, z: X ? p + inn * 0.35 : o.c, r: 4.2, c: [0.30, 0.42, 0.62], k: [0.55, 0.4, 0.4], room: r.id, moon: 1 });
  }

  // ------------------------------------------------------------ chão, teto, escadas
  floors(B) {
    const slab = (m, x0, z0, x1, z1, y, up, holes, col, wet = 0) => {
      let rs = [[x0, z0, x1, z1]];
      for (const h of holes) rs = rs.flatMap(([a, b, c, d]) => {
        if (h.x0 >= c || h.x1 <= a || h.z0 >= d || h.z1 <= b) return [[a, b, c, d]];
        const o = []; if (h.x0 > a) o.push([a, b, h.x0, d]); if (h.x1 < c) o.push([h.x1, b, c, d]);
        const s = Math.max(a, h.x0), e = Math.min(c, h.x1); if (h.z0 > b) o.push([s, b, e, h.z0]); if (h.z1 < d) o.push([s, h.z1, e, d]); return o;
      });
      const k = SCALE[m];
      for (const [a, b, c, d] of rs) {
        const v = up ? [[a, y, d], [c, y, d], [c, y, b], [a, y, b]] : [[a, y, b], [c, y, b], [c, y, d], [a, y, d]];
        B.quad(m, v, v.map((q) => [q[2] / k, q[0] / k]), col, wet);
      }
    };
    const hole = (l) => H.STAIRS.filter((s) => s.l + 1 === l).map((s) => (s.id === 'alcapao' ? { ...s, z1: -0.1 } : s));
    for (const r of H.ROOMS) {
      B.zone = r.id;
      if (r.id !== 'escadaSotao') slab(r.floor, r.x0, r.z0, r.x1, r.z1, r.l * 3, true, hole(r.l), undefined, AGUA[r.id]); else slab('tabua', 5.2, 0, 6.5, 1.3, 3, true, []);
      if (r.escada) { if (r.id === 'escadaAlcapao') { slab('concreto', r.x0, -0.1, r.x1, r.z1, -0.25, false, []); B.box('concreto', r.x1 - r.x0 + 0.1, 0.32, 0.16, (r.x0 + r.x1) / 2, -0.12, -0.03, '#8f8b82'); } continue; }
      if (r.l < 2 && !r.fora) slab(r.l < 0 || r.h ? 'tabua' : 'teto', r.x0, r.z0, r.x1, r.z1, r.l * 3 + (r.h || PH), false, hole(r.l + 1), r.wall === 'azulejo' ? '#c8ccc4' : r.l < 0 ? '#6a5f52' : undefined);
    }
    // bordas dos vãos das escadas, entre o teto de baixo e o piso de cima
    for (const s of H.STAIRS) {
      if (s.l < 0) continue; B.zone = s.l ? 'escadaSotao' : 'corredor'; const y = s.y1 - 0.125, w = s.x1 - s.x0, d = s.z1 - s.z0, cx = (s.x0 + s.x1) / 2, cz = (s.z0 + s.z1) / 2;
      B.box('movel', w, 0.26, 0.04, cx, y, s.z0 + 0.0, '#4a3422'); B.box('movel', w, 0.26, 0.04, cx, y, s.z1, '#4a3422'); B.box('movel', 0.04, 0.26, d, s.x0, y, cz, '#4a3422'); B.box('movel', 0.04, 0.26, d, s.x1, y, cz, '#4a3422');
    }
  }

  stairs(B) {
    for (const s of H.STAIRS) {
      B.zone = s.l < 0 ? (s.id === 'porao' ? 'escadaPorao' : 'escadaAlcapao') : s.l ? 'escadaSotao' : 'corredor'; const pedra = s.id === 'alcapao', n = s.steps, run = Math.abs(s.to - s.from) / n, sg = Math.sign(s.to - s.from), rise = (s.y1 - s.y0) / n, m = pedra ? 'concreto' : s.l ? 'tabua' : 'movel', col = pedra ? '#b8b4aa' : s.l ? '#c9b8a0' : '#6a4426', wid = s.axis === 'z' ? s.x1 - s.x0 : s.z1 - s.z0;
      for (let i = 0; i < n; i++) {
        const u = s.from + sg * (i + 0.5) * run, y = s.y0 + (i + 1) * rise - 0.02, c = s.axis === 'z' ? (s.x0 + s.x1) / 2 : (s.z0 + s.z1) / 2;
        if (s.axis === 'z') { B.box(m, wid, 0.04, run + 0.05, c, y, u - sg * 0.02, col); B.box(m, wid, rise, 0.025, c, y - rise / 2, u - sg * run / 2, s.l ? '#8a7a64' : '#4a3222'); } else { B.box(m, run + 0.05, 0.04, wid, u - sg * 0.02, y, c, col); B.box(m, 0.025, rise, wid, u - sg * run / 2, y - rise / 2, c, '#8a7a64'); }
        if (!s.l) B.soft('tecido', 0.72, 0.012, run + 0.04, c, y + 0.024, u - sg * 0.02, '#43201c', 0, 0, 0, 30);
      }
    }
  }

  attic(B) {
    // corrimão da escada do porão
    B.zone = 'escadaPorao'; B.cyl('movel', 0.022, 0.022, 5.35, 9.38, -0.62, 4.75, '#4a3222', 0.98 , 0, 0, 8);
    B.zone = 'sotao'; const y = 6, k = SCALE.tabua, r = 4.0, e = 2.12;
    B.quad('tabua', [[0, y + e, 0], [5, y + r, 0], [5, y + r, 12], [0, y + e, 12]], [[0, 0], [5.3 / k, 0], [5.3 / k, 12 / k], [0, 12 / k]], '#7a6a58');
    B.quad('tabua', [[5, y + r, 0], [10, y + e, 0], [10, y + e, 12], [5, y + r, 12]], [[0, 0], [5.3 / k, 0], [5.3 / k, 12 / k], [0, 12 / k]], '#7a6a58');
    const a = Math.atan2(r - e, 5), L = Math.hypot(5, r - e);
    for (let z = 0.6; z < 12; z += 1.2) { for (const s of [-1, 1]) B.box('tabua', L, 0.16, 0.08, 5 + s * 2.5, y + (r + e) / 2 - 0.09, z, '#8a7660', 0, 0, -s * a); if (Math.round(z * 10) % 24 === 6) B.box('tabua', 4.4, 0.13, 0.08, 5, y + 3.15, z, '#8a7660'); }
    B.box('tabua', 0.14, 0.24, 12, 5, y + r - 0.14, 6, '#8a7660');
    for (const [x, z] of [[2.6, 3.6], [7.4, 6.9]]) B.box('tabua', 0.13, 3.1, 0.13, x, y + 1.55, z, '#8a7660');
  }

  // ------------------------------------------------------------ portas
  door(d) {
    const B = new Builder(), w = d.w - 0.05, h = d.h - 0.04, bruta = ['galpao', 'alcapao', 'porao', 'caldeira', 'adega', 'quartinho'].includes(d.id), c = { frente: '#33251a', sotao: '#54402e', infancia: '#8d7a6c', fundos: '#3e4a44', lateral: '#3e4a44', oficinaFora: '#3e4a44', varanda: '#8a8578', hospedes: '#8a8578', galpao: '#5e574e', alcapao: '#5a5248', porao: '#4e3c2c' }[d.id] || '#6b4c33';
    if (d.id === 'portao') { const f = '#26272a'; for (let x = 0.06; x < w; x += 0.12) { B.cyl('metal', 0.01, 0.01, 1.78, x, 0.95, 0, f, 0, 0, 0, 6); B.cyl('metal', 0, 0.02, 0.09, x, 1.88, 0, f, 0, 0, 0, 6); } for (const y of [0.12, 1.0, 1.7]) B.box('metal', w, 0.04, 0.03, w / 2, y, 0, f); for (const x of [0.02, w - 0.02]) B.box('metal', 0.04, 1.85, 0.04, x, 0.95, 0, f); }
    else if (bruta) { const n = Math.round(w / 0.16); B.box('tabua', w + 0.008, h + 0.006, 0.01, w / 2 + 0.004, h / 2 + 0.013, 0, '#1a1510'); for (let i = 0; i < n; i++) B.box('tabua', w / n - 0.006, h, 0.032, ((i + 0.5) * w) / n, h / 2 + 0.01, 0, i % 2 ? c : '#625849'); for (const s of [-1, 1]) { for (const y of [0.3, 1.72]) { B.box('tabua', w - 0.06, 0.13, 0.022, w / 2, y, s * 0.026, c); if (s > 0) B.box('metal', 0.4, 0.035, 0.008, 0.2, y, 0.042, '#2e2a26'); } } }
    else B.box('movel', w + 0.008, h + 0.006, 0.04, w / 2 + 0.004, h / 2 + 0.013, 0, c);
    if (!bruta && d.id !== 'portao') for (const s of [-1, 1]) {
      for (const [x, y, pw, ph] of [[0.27, 1.5, 0.3, 0.86], [0.73, 1.5, 0.3, 0.86], [0.27, 0.55, 0.3, 0.72], [0.73, 0.55, 0.3, 0.72]]) { B.box('movel', w * pw + 0.05, ph + 0.05, 0.012, w * x, y, s * 0.022, c); B.box('movel', w * pw, ph, 0.012, w * x, y, s * 0.026, '#4e3726'); }
      if (d.id === 'frente') { B.cyl('metal', 0.017, 0.017, 0.02, w / 2, 1.52, s * 0.028, '#8a6a30', 1.57); B.cyl('metal', 0.009, 0.009, 0.022, w / 2, 1.52, s * 0.029, '#0b0c10', 1.57); }
      B.box('metal', 0.044, 0.17, 0.006, w - 0.07, 0.958, s * 0.0215, '#6f5a30'); B.cyl('metal', 0.0045, 0.0045, 0.004, w - 0.07, 0.915, s * 0.0235, '#0b0a09', 1.57, 0, 0, 10); B.box('metal', 0.0045, 0.016, 0.004, w - 0.07, 0.906, s * 0.0235, '#0b0a09'); for (const y of [0.886, 1.031]) B.cyl('metal', 0.004, 0.004, 0.004, w - 0.07, y, s * 0.0235, '#3c3220', 1.57, 0, 0, 8);
      B.sph('movel', 0.03, w - 0.07, 1.0, s * 0.065, '#a8843c'); B.cyl('movel', 0.012, 0.012, 0.05, w - 0.07, 1.0, s * 0.04, '#8a6a30', 1.57);
    }
    // portas de tábua e portão: espelho de ferro com fechadura e a mesma maçaneta das outras, no mesmo lugar, para a mão achar
    if (bruta || d.id === 'portao') for (const s of [-1, 1]) { const e = s * 0.02; B.box('metal', 0.052, 0.19, 0.008, w - 0.07, 0.97, e, '#4a443b'); B.box('metal', 0.007, 0.022, 0.003, w - 0.07, 0.915, s * 0.0255, '#0b0a09'); B.cyl('metal', 0.013, 0.013, 0.05, w - 0.07, 1.0, s * 0.045, '#7d6233', 1.57); B.sph('metal', 0.031, w - 0.07, 1.0, s * 0.073, '#a5803a'); for (const y of [0.895, 1.045]) B.cyl('metal', 0.005, 0.005, 0.004, w - 0.07, y, s * 0.0255, '#8b7d62', 1.57, 0, 0, 8); }
    const g = B.build(); const o = new THREE.Group(); o.add(g); if (['frente', 'fundos', 'lateral', 'oficinaFora', 'varanda', 'hospedes', 'galpao', 'alcapao', 'portao'].includes(d.id)) this.portasFora.push(o);
    const X = d.axis === 'x', hz = d.c + d.hinge * d.w / 2 - d.hinge * 0.02;
    o.position.set(X ? hz : d.p, d.y, X ? d.p : hz);
    const ang = (dx, dz) => Math.atan2(-dz, dx), a0 = X ? ang(-d.hinge, 0) : ang(0, -d.hinge); o.rotation.y = a0; this.g.add(o); const meia = (s) => { const a = (X ? ang(0, s) : ang(s, 0)) - a0; return a0 + Math.atan2(Math.sin(a), Math.cos(a)) * 0.985; };
    this.doors[d.id] = { d, o, a0, para: { [-1]: meia(-1), 1: meia(1) }, a1: meia(d.swing), lado: d.swing, ant: a0, open: false, v: 0, cur: 0, leaf: g };
  }
  // de: quem abre ({x, z}) ou o lado já decidido ({lado}). A folha sempre se afasta de quem abre e fica desse lado até fechar
  gira(q, de) { const d = q.d, X = d.axis === 'x', n = !de || de.lado ? 0 : X ? de.z - d.z : de.x - d.x; q.lado = de?.lado || (Math.abs(n) > 0.02 ? -Math.sign(n) : d.swing); q.a1 = q.para[q.lado]; }
  ponta(q, a = q.o.rotation.y) { const L = q.d.w - 0.045, x = q.o.position.x, z = q.o.position.z; return [q.d.l, x, z, x + Math.cos(a) * L, z - Math.sin(a) * L]; }
  // por onde passam as folhas abertas e as que ainda vão abrir (vao: porta → lado): quem anda dá a volta nelas
  folhas(vao) { const s = []; for (const q of Object.values(this.doors)) { const v = vao?.get(q.d.id); if (v === undefined && !q.open && q.cur < 0.3) continue; s.push(this.ponta(q, v === undefined ? q.a1 : q.para[v])); } return s.length ? H.celulas(s) : null; }
  passa = (id) => { const q = this.doors[id]; return !!q && (q.open || q.cur > 0.12); };
  // ninguém atravessa a folha de uma porta: ela empurra e segura quem encosta
  encosta(x, z, y, r) {
    for (const q of Object.values(this.doors)) {
      if (q.cur < 0.02 || Math.abs(q.d.y - y) > 1.2) continue; const L = q.d.w - 0.045, a = q.o.rotation.y, px = x - q.o.position.x, pz = z - q.o.position.z; if (px * px + pz * pz > (L + r + 0.1) ** 2) continue; const c = Math.cos(a), s = -Math.sin(a), t = clampAbs(px * c + pz * s - L / 2, L / 2) + L / 2, dx = px - c * t, dz = pz - s * t, R = r + 0.022; const n = px * -s + pz * c, m = px * Math.sin(q.ant) + pz * Math.cos(q.ant);
      if (t > 0.001 && t < L - 0.001) { const f = Math.sign(m) || 1, k = f * n; /* m: de que lado estava antes de a folha andar */ if (k < R && q.mao !== undefined && !q.presa && t > 0.25 && f * (q.a1 - q.a0) > 0 && q.mao < 1) this.puxa(q, Math.min(1, q.mao + Math.min((R - k) / t, 0.05) / Math.abs(q.a1 - q.a0))); /* entreaberta, ela cede a quem entra */ else if (k < R) { x += -s * f * (R - k); z += c * f * (R - k); } } else { const d = Math.hypot(dx, dz); if (d < R && d > 1e-5) { x += (dx / d) * (R - d); z += (dz / d) * (R - d); } }
    }
    return [x, z];
  }
  // no modo história o corpo e a folha se empurram de verdade. Cada porta lembra de que lado ele está, e daí ele só sai dando a volta nela.
  // e: { x, z, y }. Devolve as folhas que continuaram apertando-o
  folhaCorpo(e, r, dt) {
    const R = r + 0.022, lim = 3.2 * dt, aperta = [];
    for (const q of Object.values(this.doors)) {
      const L = q.d.w - 0.045, px = e.x - q.o.position.x, pz = e.z - q.o.position.z; if (q.cur < 0.02 || Math.abs(q.d.y - e.y) > 1.2 || px * px + pz * pz > (L + R + 0.3) ** 2) { q.dele = 0; continue; }
      const mede = (a) => { const c = Math.cos(a), s = -Math.sin(a); return [px * c + pz * s, px * -s + pz * c, c, s]; }; let [t, n, c, s] = mede(q.o.rotation.y);
      if (t <= 0 || t >= L) { if (t < -R || t > L + R || !q.solta && q.how !== 'slam') q.dele = 0; const u = t <= 0 ? 0 : L, dx = px - c * u, dz = pz - s * u, d = Math.hypot(dx, dz); if (d < R && d > 1e-5) { const k = Math.min(R - d, lim) / d; e.x += dx * k; e.z += dz * k; } continue; }
      q.dele ||= Math.sign(mede(q.ant)[1]) || 1; let falta = R - q.dele * n; if (falta <= 0) continue; const abre = q.a1 - q.a0, w = Math.abs(abre);
      // entreaberta, ela cede a quem entra, no passo dele
      if (q.mao !== undefined && !q.presa && t > 0.25 && q.dele * abre > 0 && q.mao < 1) { this.puxa(q, Math.min(1, q.mao + Math.min(falta / t, 7 * dt) / w)); [t, n, c, s] = mede(q.o.rotation.y); falta = R - q.dele * n; if (falta <= 0) continue; }
      const k = Math.min(falta, lim); e.x += -s * q.dele * k; e.z += c * q.dele * k; aperta.push(q);
    }
    return aperta;
  }
  // a folha arrombada anda um palmo por quadro: antes de passar por dentro de quem joga, para encostada nele. a: o ângulo para onde ela iria
  gira1(q, a) {
    const e = this.corpoEu, a0 = q.o.rotation.y; if (e && Math.abs(e.y - q.d.y) < 1.2) {
      const px = e.x - q.o.position.x, pz = e.z - q.o.position.z, L = q.d.w - 0.045, mede = (b) => [px * Math.cos(b) - pz * Math.sin(b), px * Math.sin(b) + pz * Math.cos(b)], [t0, n0] = mede(a0), g = Math.sign(n0) || 1, bate = (b) => { const [t, n] = mede(b); return t > 0.06 && t < L + 0.02 && n * g < 0.1; };
      let b = a; const N = Math.ceil(Math.abs(a - a0) / 0.04); if (t0 > 0) for (let i = 1; i <= N; i++) if (bate(a0 + ((a - a0) * i) / N)) { b = a0 + ((a - a0) * (i - 1)) / N; break; }
      if (b !== a) { const r = Math.max(0, Math.min(1, (b - q.a0) / (q.a1 - q.a0))); q.cur = 0.5 - Math.sin(Math.asin(1 - 2 * r) / 3); q.solta = null; q.trava = 0.1; a = b; }
    }
    q.o.rotation.y = a;
  }
  esqueceLado() { for (const q of Object.values(this.doors)) q.dele = 0; }
  // ele ficou entre a folha e a parede: a folha para de encontro a ele
  folhaPara(q, e, r) {
    const a = q.o.rotation.y, px = e.x - q.o.position.x, pz = e.z - q.o.position.z, t = px * Math.cos(a) - pz * Math.sin(a); if (t > q.d.w) return; const falta = r - q.dele * (px * Math.sin(a) + pz * Math.cos(a)), w = Math.abs(q.a1 - q.a0); if (!q.dele || falta < 0.012 || t < 0.12) return;
    if (q.mao === undefined) { if (q.solta && falta > 0.06) q.solta = null; if (!q.solta) q.trava = 0.08; return; } /* nem batida com força a folha passa por dentro dele */ const sai = Math.sign(q.dele * (q.a1 - q.a0)); this.puxa(q, Math.max(0, Math.min(1, q.mao + (sai * Math.min(falta / t, 0.12)) / w)));
  }
  // fecha as folhas abertas por onde a desta vai passar. Devolve se havia alguma
  abreCaminho(q) { const f = this.ponta(q, q.a1); let s = false; for (const o of Object.values(this.doors)) if (o !== q && (o.open || o.mao !== undefined) && Math.abs(o.d.y - q.d.y) < 1) { const g = this.ponta(o, o.a1); if (cruza(this.ponta(q, q.a0 + (q.a1 - q.a0) * 0.3), g) || cruza(this.ponta(q, q.a0 + (q.a1 - q.a0) * 0.65), g) || cruza(f, g)) { o.mao = undefined; o.open = false; o.how = ''; s = true; } } return s; }
  // na mão de quem joga, a folha para onde ele deixar (arrasta.js). r: quanto do curso já abriu, de 0 a 1
  puxa(q, r) { q.ant = q.o.rotation.y; q.mexeu = true; q.mao = r; q.solta = q.tranco = null; q.cur = r <= 0 ? 0 : r >= 1 ? 1 : 0.5 - Math.sin(Math.asin(1 - 2 * r) / 3); q.open = r > (q.open ? 0.42 : 0.5); q.o.rotation.y = q.a0 + (q.a1 - q.a0) * r; }
  // chegou ao fim do curso: volta a ser uma porta aberta ou fechada como as outras
  larga(q, r) { this.puxa(q, r); q.mao = undefined; q.open = r > 0.5; q.how = ''; }
  setDoor(id, open, how, de) {
    const q = this.doors[id]; if (!q) return; q.mao = undefined; if (open && q.cur < 0.02) { this.gira(q, de); q.espera = 0; if (how !== 'now' && this.abreCaminho(q)) q.espera = 0.42; }
    q.open = open; q.how = how; if (q.solta) { q.cur = 0.5 - Math.sin(Math.asin(1 - 2 * clampAbs(q.cur, 1)) / 3); q.solta = null; } if (open && (how === 'burst' || +how >= 7) && q.cur < 0.9) q.solta = { v: how === 'burst' ? 7 : +how, n: 0 }; if (how === 'now') { q.cur = open ? 1 : 0; q.o.rotation.y = open ? q.a1 : q.a0; } }
  isOpen = (id) => !!this.doors[id]?.open;

  // ------------------------------------------------------------ móveis e objetos
  furniture(B, it) {
    const y = it.l * 3; B.zone = (ROOM_AT(it.x, it.z, it.l) || { id: 'fora' }).id; if (it.t === 'arvore') return this.fora.arvore(B, it); if (it.t === 'balanco') return this.fora.balanco();
    if (it.t === 'mural') { const p = comTexto(plane(muralTex(), it.w, it.h, { alpha: 1, r: 0.9 }), muralTex); p.position.set(it.x, y + it.y + it.h / 2, it.z + 0.004); p.renderOrder = 2; this.g.add(p); return; }
    if (it.t === 'tapete') { const fx = it.d / it.w > 4, p = plane(fx ? passadeira(Math.round(it.d)) : ((this.tap ||= {})[it.cor] ||= tapeteTex(it.cor)), it.w, it.d, { r: 1 }); p.rotation.x = -Math.PI / 2; p.rotation.z = (it.r * Math.PI) / 2; p.position.set(it.x, y + 0.012, it.z); this.g.add(p); return; }
    if (it.t === 'quadro') {
      const q = quadro(it.arte, it.w, it.h); q.g.position.set(it.x, y + it.y + it.h / 2, it.z); q.g.rotation.y = (it.r * Math.PI) / 2; q.g.translateZ(-0.009); this.g.add(q.g); this.portraits.push(Object.assign(q, { arte: it.arte, w: it.w, h: it.h })); return;
    }
    if (it.t === 'desenhos') { const p = plane(this.desenhos(), it.w, it.h, { r: 1 }); p.position.set(it.x + 0.004, y + it.y + it.h / 2, it.z); p.rotation.y = (it.r * Math.PI) / 2; this.g.add(p); return; }
    B.base = new THREE.Matrix4().makeRotationY((it.r * Math.PI) / 2).setPosition(it.x, y + (it.y || 0), it.z);
    B.dono = it.t.startsWith('armario') ? it.hide : null; { const n = `${B.zone}_${it.t}`, q = ((this.nMov ||= {})[n] = (this.nMov[n] || 0) + 1); B.movel = q > 1 ? n + q : n; B.nAbre = -1; } PROPS[it.t](B, it); B.dono = null; if (it.t === 'piano') { const g = new THREE.Group(), p = plane(pautaTex(), 0.285, 0.226, { r: 0.95 }); p.rotation.x = -0.25; p.position.set(0, 0.921, 0.0445); g.position.set(it.x, y + (it.y || 0), it.z); g.rotation.y = (it.r * Math.PI) / 2; g.add(p); this.g.add(g); } B.base = new THREE.Matrix4();
  }
  // de dentro do guarda-roupa: some a peça fechada e aparecem as portas de ripas
  // porta: { id, lado, a: abertura, dentro } enquanto alguém entra ou sai (esconder.js)
  espia(id) {
    const p = this.entrando, q = p?.id || id, M = q && this.movel(q); for (const m of Object.values(this.frestas)) if (m) { m.dentro.visible = m === M && (!p || p.dentro || !m.fora); if (m.fora) m.fora.visible = m === M && !!p && !p.dentro; }
    if (M) { const a0 = p?.a || 0, a = this.arromba ? a0 + (1.75 - a0) * this.arromba : a0, s = this.arromba ? 0 : p?.lado ?? 1; for (const g of [M.dentro, M.fora]) if (g) { g.E.rotation.y = s >= 0 ? -a : 0; g.D.rotation.y = s <= 0 ? a : 0; } M.alca = (p && !p.dentro && M.fora ? M.fora : M.dentro)[s >= 0 ? 'E' : 'D']; } this.alca = M?.alca && { g: M.alca, p: M.pega || (p?.dentro === false ? [M.alca.lado * M.L, ALCA.y, ALCA.z] : [M.alca.lado * M.w, 1.12, -0.03]) };
    for (const q2 of [M && q, this.aberto?.id]) if (q2) for (const m of this.dono[q2] || []) m.visible = false;
  }
  // o mesmo móvel com portas que giram: visto de fora (o modelo) e de dentro (portas de ripas). E = porta da esquerda de quem está de frente
  movel(id) {
    if (id in this.frestas) return this.frestas[id]; const it = H.FURNITURE.find((q) => q.hide === id); if (!it || !(it.t.startsWith('armario') || it.t === 'carro')) return (this.frestas[id] = null);
    const poe = (g) => { g.position.set(it.x, it.l * 3, it.z); g.rotation.y = (it.r * Math.PI) / 2; g.visible = false; this.g.add(g); return g; }, faz = (g, f, x = 0, z = 0) => { const k = new Builder(); k.base = new THREE.Matrix4().makeTranslation(-x, 0, -z); f(k); const o = k.build(); o.position.set(x, 0, z); g.add(o); return o; }, dentro = new THREE.Group();
    if (it.t === 'carro') { dentro.E = new THREE.Group(); dentro.D = faz(dentro, (k) => k.peca('carroPorta'), -0.79, 0.87); return (this.frestas[id] = { dentro: poe(dentro), pega: [-0.09, 0.76, -0.9] }); }
    faz(dentro, (k) => frestas(k, it, 'c')); for (const [n, s] of [['E', -1], ['D', 1]]) { dentro[n] = faz(dentro, (k) => frestas(k, it, s), s * (it.w / 2 - 0.01), it.d / 2); dentro[n].lado = -s; } poe(dentro); let fora = null;
    if (it.t === 'armario' && modelo('armarioCorpo')) { const a = this.portasDe(it); fora = poe(a.g); fora.L = a.L - ALCA.dx; fora.E = a.E; fora.D = a.D; a.E.lado = 1; a.D.lado = -1; } return (this.frestas[id] = { dentro, fora: fora || null, w: it.w / 2 - 0.06, L: fora?.L ?? it.w / 2 - 0.06 });
  }

  // troca um guarda-roupa fechado por um igual, de portas que se abrem. Sem id, volta tudo ao normal
  guarda(id) {
    if (this.aberto) { this.g.remove(this.aberto.g); for (const m of this.dono[this.aberto.id] || []) m.visible = true; this.aberto = null; } if (!id || !modelo('armarioCorpo')) return null;
    const it = H.FURNITURE.find((q) => q.hide === id), { g, E, D, L } = this.portasDe(it); g.position.set(it.x, it.l * 3, it.z); g.rotation.y = (it.r * Math.PI) / 2; this.g.add(g); for (const m of this.dono[id] || []) m.visible = false;
    return (this.aberto = { id, g, abre(a) { E.rotation.y = -a; D.rotation.y = a * 0.94; }, punho(q, v) { const o = q === 'E' ? E : D; o.updateWorldMatrix(true, false); return o.localToWorld(v.set((q === 'E' ? 1 : -1) * (L - ALCA.dx), ALCA.y, ALCA.z)); } });
  }
  portasDe(it) {
    const T = modelo('armario'), s = [(it.w + 0.08) / T.tam[0], (it.h + 0.04) / T.tam[1], (it.d + 0.05) / T.tam[2]], c = [(T.min[0] + T.max[0]) / 2, T.min[1], (T.min[2] + T.max[2]) / 2 - 0.01 / s[2]], g = new THREE.Group(), cor = it.velho ? '#8c8478' : null;
    const poe = (n, eixo) => { const m = modelo(n), o = new THREE.Group(), e = eixo || [0, 0, 0]; o.position.set(...e); for (const q of peca(n, m.tam.map((v, i) => v * s[i]), new THREE.Matrix4().makeTranslation(((m.min[0] + m.max[0]) / 2 - c[0]) * s[0] - e[0], (m.min[1] - c[1]) * s[1] - e[1], ((m.min[2] + m.max[2]) / 2 - c[2]) * s[2] - e[2]), cor)) o.add(q); g.add(o); return o; };
    poe('armarioCorpo'); const z = (0.4486 - c[2]) * s[2], E = poe('armarioPortaE', [(-0.7087 - c[0]) * s[0], 0, z]), D = poe('armarioPortaD', [(0.7087 - c[0]) * s[0], 0, z]);
    // o modelo não tem forro: fundo, lados e um cabide vazio, para não se ver a parede através dele
    { const k = new Builder(), c = it.velho ? '#4a4136' : '#4a3222', w = it.w - 0.06, d = it.d - 0.1; k.box('movel', w, it.h - 0.12, 0.012, 0, it.h / 2, -d / 2, c); for (const e of [-1, 1]) k.box('movel', 0.012, it.h - 0.12, d, e * (w / 2), it.h / 2, 0, c); k.box('movel', w, 0.012, d, 0, 0.13, 0, c); k.box('movel', w, 0.012, d, 0, it.h - 0.1, 0, c); k.cyl('metal', 0.011, 0.011, w, 0, it.h - 0.26, 0, '#77777a', 0, 0, 1.57); g.add(k.build()); }
    const L = 0.7087 * s[0]; for (const [o, e] of [[E, 1], [D, -1]]) { const k = new Builder(); alca(k, e * (L - ALCA.dx), ALCA.y, 0, it.velho); o.add(k.build()); }
    return { g, E, D, L };
  }

  desenhos() { // desenhos infantis: a família e "ela"
    return canvasTex(1024, 614, (g, W, h) => {
      g.fillStyle = '#a9857c'; g.fillRect(0, 0, W, h);
      const pal = ['#2a2a6a', '#7a1f1a', '#1f5a2a', '#1a1a1a'];
      for (let i = 0; i < 4; i++) {
        g.save(); g.translate(130 + (i % 4) * 250, h / 2 + (i % 2 ? 40 : -30)); g.rotate((i % 2 ? 1 : -1) * 0.07); g.fillStyle = '#d2c7ac'; g.fillRect(-105, -145, 210, 290); g.lineWidth = 5; g.lineCap = 'round';
        const boneco = (x, y, s, c, big) => { g.strokeStyle = c; g.beginPath(); g.arc(x, y, 20 * s, 0, 7); g.moveTo(x, y + 20 * s); g.lineTo(x, y + 75 * s); g.moveTo(x - 32 * s, y + (big ? 92 : 42) * s); g.lineTo(x, y + 34 * s); g.lineTo(x + 32 * s, y + (big ? 92 : 42) * s); g.moveTo(x - 20 * s, y + 118 * s); g.lineTo(x, y + 75 * s); g.lineTo(x + 20 * s, y + 118 * s); g.stroke(); };
        if (i < 2) { boneco(-50, -30, 0.9, pal[i], 0); boneco(20, -10, 0.7, pal[i + 1], 0); }
        if (i === 2) { boneco(-55, 20, 0.6, pal[0], 0); boneco(35, -85, 1.5, '#111', 1); g.strokeStyle = '#111'; for (let k = 0; k < 40; k++) { g.beginPath(); g.moveTo(35 + Math.sin(k * 7) * 30, -115); g.lineTo(35 + Math.sin(k * 5) * 46, -20 + (k % 9) * 8); g.stroke(); } }
        if (i === 3) { for (let k = 0; k < 16; k++) { const x = -75 + (k % 4) * 50, y = -110 + Math.floor(k / 4) * 68; g.strokeStyle = '#111'; g.beginPath(); g.ellipse(x, y, 18, 11, 0, 0, 7); g.stroke(); g.fillStyle = '#7a1f1a'; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); } }
        g.restore();
      }
      grime(g, W, h, 0.35, 0.7);
    });
  }

  // sombra de contato nos cantos do chão, do teto e sob os móveis
  contact() {
    const tex = canvasTex(4, 64, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.6, 'rgba(0,0,0,.28)'); gr.addColorStop(1, 'rgba(0,0,0,.72)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    const p = [], u = [], ix = [];
    const strip = (a, b, c, d) => { const o = p.length / 3; p.push(...a, ...b, ...c, ...d); u.push(0, 0, 1, 0, 1, 1, 0, 1); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); };
    for (const r of H.ROOMS) {
      if (r.id === 'escadaSotao' || r.escada || r.fora) continue; const g = 0.42;
      for (const [y, f] of r.l < 2 ? [[r.l * 3 + 0.008, 0], [r.l * 3 + (r.h || PH) - 0.006, 1]] : [[r.l * 3 + 0.008, 0]]) {
        const { x0, x1, z0, z1 } = r, e = T;
        const q = [[[x0, z0 + e], [x1, z0 + e], [x1, z0 + g], [x0, z0 + g]], [[x1, z1 - e], [x0, z1 - e], [x0, z1 - g], [x1, z1 - g]], [[x0 + e, z1], [x0 + e, z0], [x0 + g, z0], [x0 + g, z1]], [[x1 - e, z0], [x1 - e, z1], [x1 - g, z1], [x1 - g, z0]]];
        for (const [a, b, c, d] of q) { const v = (n) => [n[0], y, n[1]]; if (r.id.startsWith('corredor') && r.id === 'corredor2' && f === 0 && a[0] === x1 - e) continue; strip(v(a), v(b), v(c), v(d)); }
      }
    }
    for (const it of H.FURNITURE) {
      if (!it.s || it.t === 'arvore' || it.t === 'poco') continue; const odd = Math.round(it.r) % 2, w = (odd ? it.d : it.w) / 2 - 0.03, d = (odd ? it.w : it.d) / 2 - 0.03, y = it.l * 3 + 0.016, g = 0.16, a = (sx, sz, k) => [it.x + sx * (w + k), y, it.z + sz * (d + k)];
      const C = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (let i = 0; i < 4; i++) { const m = C[i], n = C[(i + 1) % 4]; strip(a(...m, 0), a(...n, 0), a(...n, g), a(...m, g)); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, color: 0x000000 })); m.renderOrder = 1; this.g.add(m);
  }

  // ------------------------------------------------------------ coisas interativas
  things() {
    // televisão
    this.tvMat = new THREE.ShaderMaterial({
      uniforms: { t: U.uTime, k: { value: 1 }, face: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 v; uniform float t,k,face; float h(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5); }
      void main(){ vec2 p=v; p.x+=sin(p.y*40.+t*9.)*.004; float n=h(floor(p*vec2(170.,130.))+floor(t*24.)); float b=smoothstep(.08,.0,abs(fract(p.y-t*.13)-.5)-.02); vec2 q=(p-.5)*vec2(1.3,1.);
      float e=smoothstep(.055,.03,length((q-vec2(-.13,.07))*vec2(1.,1.4)))+smoothstep(.055,.03,length((q-vec2(.13,.07))*vec2(1.,1.4))); float m=smoothstep(.028,.0,abs(q.y+.2-q.x*q.x*1.6))*step(abs(q.x),.26);
      float f=smoothstep(.34,.2,length(q*vec2(1.,.8)))*.5; vec3 c=vec3(n*.55+b*.25); c=mix(c,vec3(f+n*.22)*(1.-clamp(e+m,0.,1.)),face); float g=smoothstep(.75,.3,length((v-.5)*vec2(1.,1.1))); gl_FragColor=vec4(c*vec3(.75,.88,1.)*k*g*.8,1.); }`,
    });
    const tv = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.4, 1, 1), this.tvMat); tv.position.set(0.567, 0.915, 8.655); tv.rotation.y = Math.PI / 2; this.g.add(tv);

    // porta da lava-louças
    const B = new Builder(); B.box('liso', 0.6, 0.66, 0.03, 0, 0.33, 0, '#a9a491'); B.box('metal', 0.4, 0.03, 0.03, 0, 0.6, 0.03, '#8a8a88'); B.box('metal', 0.54, 0.6, 0.01, 0, 0.33, -0.02, '#7a7a78');
    const Tp = new Builder(); Tp.geo('tabua', new THREE.CylinderGeometry(0.25, 0.25, 0.95, 18, 1, false, 0, Math.PI), Tp.M(0, 0, 0.25, 0, 0, Math.PI / 2), '#5d4a38'); Tp.box('tabua', 0.95, 0.012, 0.5, 0, 0.004, 0.25, '#4a3a2c'); for (const q of [-1, 1]) Tp.geo('metal', new THREE.CylinderGeometry(0.255, 0.255, 0.04, 18, 1, false, 0, Math.PI), Tp.M(q * 0.304, 0, 0.25, 0, 0, Math.PI / 2), '#4a3a20'); Tp.box('metal', 0.09, 0.09, 0.012, 0, -0.01, 0.506, '#6a5426'); this.tampa = new THREE.Group(); this.tampa.add(Tp.build()); this.tampa.position.set(11.0, 3.352, 5.13); this.g.add(this.tampa);
    // a alavanca da chave geral: para cima liga a casa, para baixo desliga
    const Al = new Builder(); for (const q of [-1, 1]) Al.box('metal', 0.012, 0.02, 0.15, q * 0.045, 0, 0.075, '#8d8f90'); Al.cyl('liso', 0.016, 0.016, 0.13, 0, 0, 0.15, '#7d1f18', 0, 0, Math.PI / 2, 12); this.alavanca = Al.build(); this.geral = true; const qd = new THREE.Group(); qd.position.set(9.72, -1.45, 4.6); qd.rotation.y = Math.PI / 2; this.sinal = new THREE.Mesh(new THREE.CircleGeometry(0.008, 14), new THREE.MeshBasicMaterial()); this.sinal.position.set(0.075, 0.13, 0.0); this.alavanca.rotation.x = -1.1; qd.add(this.alavanca, this.sinal); this.g.add(qd);
    this.dish = new THREE.Group(); this.dish.add(B.build()); this.dish.position.set(4.0, 0.1, 0.68); this.g.add(this.dish); this.dishOpen = 0; this.dishTarget = 0;

    // telefone
    const F = new Builder(); F.soft('movel', 0.2, 0.1, 0.2, 0, 0.05, 0, '#1a1614', 0, 0, 0, 4); F.cyl('liso', 0.055, 0.06, 0.02, 0, 0.105, 0.03, '#b8ae94', 0.35); F.box('movel', 0.14, 0.03, 0.03, 0, 0.115, -0.05, '#1a1614');
    this.phone = new THREE.Group(); this.phone.add(F.build()); this.phone.position.set(H.PHONE.x, 0.69, H.PHONE.z); this.phone.rotation.y = -Math.PI / 2;
    const G = new Builder(); G.soft('movel', 0.24, 0.035, 0.045, 0, 0, 0, '#1a1614', 0, 0, 0, 5); for (const s of [-1, 1]) G.sph('movel', 0.034, s * 0.105, -0.012, 0, '#1a1614', 1, 0.8, 1); this.handset = new THREE.Group(); this.handset.add(G.build()); this.handset.position.set(0, 0.15, -0.05); this.phone.add(this.handset); this.g.add(this.phone);

    // tabuleiro
    this.board = makeBoard(); this.board.position.set(H.BOARD.x, 6 + 0.375, H.BOARD.z); this.board.rotation.y = 0.12; this.g.add(this.board);

    // bilhete no chão
    this.note = comTexto(plane(bilheteTex('', {}), 0.2, 0.25, { alpha: 1, both: 1 }), () => bilheteTex(this.noteN ? tr(H.NOTES[this.noteN].t) : '', {})); this.note.rotation.x = -Math.PI / 2; this.note.visible = false; this.note.castShadow = false; this.g.add(this.note);

    this.items = { vela: makeCandle(), bilhete: makeTorn(), boneca: makeDoll() };
    for (const m of Object.values(this.items)) { m.visible = false; this.g.add(m); }
  }

  showNote(n) { this.note.visible = !!n; this.noteN = n?.n; if (!n) return; this.note.userData.redesenha(); this.note.position.set(n.x, n.y + 0.02, n.z); this.note.rotation.z = n.n * 0.7; }
  showItems(items) { for (const [k, m] of Object.entries(this.items)) { const s = items[k]; m.visible = !!s; if (s) { m.position.set(s.x, s.y, s.z); m.rotation.y = s.x * 3; } } }

  // ------------------------------------------------------------ dutos de ar
  dutos(B) {
    this.grades = {}; const Q = (this.afunda = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.42), afunda())); Q.visible = Q.frustumCulled = false; Q.renderOrder = 6; this.g.add(Q);
    for (const d of H.DUTOS) {
      B.zone = d.room; const X = d.nz !== 0, off = d.room === 'sotao' ? 0 : T, px = d.x + d.nx * (off + 0.004), pz = d.z + d.nz * (off + 0.004), ry = X ? (d.nz > 0 ? 0 : Math.PI) : (d.nx * Math.PI) / 2, w = 0.62, h = 0.42;
      const M = new THREE.Mesh(new THREE.PlaneGeometry(w, h), (this.breu ||= fundoDoDuto(w, h))); M.position.set(px, d.y, pz); M.rotation.y = ry; this.g.add(M);
      const K = new Builder(), c = '#8d8a80'; for (const s of [-1, 1]) { K.box('metal', w + 0.08, 0.045, 0.022, 0, -h / 2 + s * (h / 2 + 0.012), 0.008, c); K.box('metal', 0.045, h, 0.022, s * (w / 2 + 0.012), -h / 2, 0.008, c); for (const t of [-1, 1]) K.sph('metal', 0.007, s * (w / 2 + 0.012), -h / 2 + t * h * 0.42, 0.021, '#3a3834'); }
      for (let i = 0; i < 9; i++) K.box('metal', w, 0.03, 0.004, 0, -0.03 - i * 0.045, 0.004, '#77746a', 0.75); const o = new THREE.Group(); o.add(K.build()); o.position.set(px, d.y + h / 2, pz); o.rotation.order = 'YXZ'; o.rotation.y = ry; this.g.add(o); this.grades[d.room] = { o, d, M, cur: 0, alvo: 0, tremor: 0 };
      // mancha escura embaixo, de onde ela sai
      const m = plane((this.suj ||= canvasTex(128, 256, (g, W, hh) => { for (let i = 0; i < 22; i++) { const x = 14 + ((i * 53) % 100), L = 40 + ((i * 97) % 190), q = g.createLinearGradient(0, 0, 0, L); q.addColorStop(0, 'rgba(20,16,12,.34)'); q.addColorStop(1, 'rgba(20,16,12,0)'); g.fillStyle = q; g.fillRect(x, 0, 3 + (i % 4) * 2, L); } void W; void hh; })), w, 0.9, { alpha: 1 }); m.position.set(px, d.y - h / 2 - 0.45, pz); m.rotation.y = ry; m.renderOrder = 1; this.g.add(m);
    }
  }
  // a boca de um duto vira um buraco de verdade: quem está lá dentro só aparece através dela. Sem cômodo, volta ao normal
  fundura(room, raiz, sai) { // sai: ela põe o corpo para fora da boca. O que já passou da parede aparece inteiro, sem a borda do buraco cortar
    if (this.furo) { const { M, l } = this.furo; M.material = this.breu; M.renderOrder = 0; this.afunda.visible = false; for (const [m, o, c] of l) { m.renderOrder = o; m.material.stencilWrite = false; m.material.color.copy(c); } this.furo = null; } const M = this.grades[room]?.M; if (!M) return;
    M.material = this.breuF ||= Object.assign(this.breu.clone(), { stencilWrite: true, stencilRef: 1, stencilZPass: THREE.ReplaceStencilOp }); M.renderOrder = 5; const Q = this.afunda, l = []; Q.position.copy(M.position); Q.rotation.copy(M.rotation); Q.visible = true;
    raiz.traverse((m) => { if (!m.isMesh) return; l.push([m, m.renderOrder, l.find((q) => q[0].material === m.material)?.[2] || m.material.color.clone()]); m.renderOrder = 7; if (!sai) Object.assign(m.material, { stencilWrite: true, stencilFunc: THREE.EqualStencilFunc, stencilRef: 1 }); }); this.furo = { M, l, room, tom: (k) => { for (const [m, , c] of l) m.material.color.copy(c).multiplyScalar(k); } };
  }
  grade(room, aberta, tremor = 0) { const q = this.grades[room]; if (!q) return; q.alvo = aberta ? 1 : 0; q.tremor = Math.max(q.tremor, tremor); }

  // ------------------------------------------------------------ o que dá para ver de cada cômodo
  ligar() {
    this.lig = {}; const L = (a, b, p) => { (this.lig[a] ||= []).push([b, p]); (this.lig[b] ||= []).push([a, p]); }, id = (x, z, l) => { const r = ROOM_AT(x, z, l); return r && !r.fora ? r.id : l >= 0 ? 'fora' : null; };
    for (const w of H.WALLS) { if (w.rail || w.cerca || w.grade) continue; const X = w.z1 === w.z2, p = X ? w.z1 : w.x1; for (const o of w.o) { const a = X ? id(o.c, p - 0.3, w.l) : id(p - 0.3, o.c, w.l), b = X ? id(o.c, p + 0.3, w.l) : id(p + 0.3, o.c, w.l); if (a && b) L(a, b, o.k === 'porta' ? o.id : null); } }
    for (const [a, b] of [['corredor', 'corredor2'], ['escadaSotao', 'sotao'], ['escadaPorao', 'porao'], ['escadaPorao', 'corredor'], ['escadaAlcapao', 'casinha'], ['escadaAlcapao', 'adega'], ['escadaSotao', 'corredor2']]) if (!(this.lig[a] || []).some((q) => q[0] === b)) L(a, b, a === 'escadaPorao' && b === 'corredor' ? 'porao' : a === 'escadaSotao' && b === 'corredor2' ? 'sotao' : null);
  }
  visiveis(cam) {
    const l = H.levelOf(Math.max(cam.y - 1.2, this.piso ?? -99)), r = ROOM_AT(cam.x, cam.z, l) || ROOM_AT(cam.x + 0.03, cam.z + 0.03, l) || ROOM_AT(cam.x - 0.03, cam.z - 0.03, l) || ROOM_AT(cam.x, cam.z, l + 1), s0 = r && !r.fora ? r.id : cam.y < -0.4 ? null : 'fora'; if (this.livre) { for (const v of Object.values(this.zonas)) for (const m of v) m.visible = true; this.vendoFora = true; return; }
    const vis = new Set(), fila = [[s0, 0]]; if (s0) vis.add(s0); /* dentro ou no pé de uma escada do porão se vê o poço inteiro, com a porta fechada ou não */ for (const [id, x0, x1, z0, z1, ...v] of POCOS) if (cam.y < 1.95 && cam.x > x0 && cam.x < x1 && cam.z > z0 && cam.z < z1) for (const q of v) if (!vis.has(q)) { vis.add(q); if (id !== q) fila.push([q, 4]); } while (fila.length) { const [a, n] = fila.shift(); if (n > 5 || !a) continue; if (a === 'fora' && n > 0) continue; for (const [b, p] of this.lig[a] || []) { if (vis.has(b) || (p && this.doors[p].cur < 0.01)) continue; vis.add(b); fila.push([b, n + 1]); } }
    this.vendoFora = !s0 || vis.has('fora'); this.vis = vis; for (const [z, v] of Object.entries(this.zonas)) { const on = !s0 || vis.has(z); for (const m of v) m.visible = on; } for (const o of this.fora.vidros) o.visible = this.vendoFora;
  }

  // ------------------------------------------------------------ lâmpadas
  // até onde a luz de um cômodo chega: as paredes dele e as portas por onde ela passa
  caixa(id) {
    this.caixas ||= {}; if (this.caixas[id]) return this.caixas[id]; const F = { rua: { l: 0, x0: -30, z0: 12.0, x1: 50, z1: 50 }, patio: { l: 0, x0: -10, z0: -14, x1: 26, z1: 0 } }[id], r = H.ROOMS.find((q) => q.id === id) || { ...F, id, h: 8 }, ops = [];
    for (const q of H.WALLS) {
      if (q.l !== r.l || q.rail || q.cerca || q.grade) continue; const X = q.z1 === q.z2, p = X ? q.z1 : q.x1;
      const side = X ? (Math.abs(p - r.z0) < 0.01 ? 2 : Math.abs(p - r.z1) < 0.01 ? 3 : -1) : Math.abs(p - r.x0) < 0.01 ? 0 : Math.abs(p - r.x1) < 0.01 ? 1 : -1; if (side < 0) continue;
      for (const o of q.o) if (o.k !== 'janela' && (X ? o.c > r.x0 && o.c < r.x1 : o.c > r.z0 && o.c < r.z1)) ops.push({ side, c: o.c, hw: o.w / 2, h: r.l * 3 + o.h, id: o.id });
    }
    return (this.caixas[id] = { r, box: [r.x0, r.l * 3 - (F ? 0.2 : 0), r.z0, r.x1, r.l * 3 + (F ? 9 : r.l === 2 ? 4.2 : 3), r.z1], ops });
  }
  // luzes que andam (celular, cenas, rosto): ficam presas ao cômodo onde estão
  prende(l) { const r = ROOM_AT(l.x, l.z, Math.max(-1, Math.min(2, Math.floor((l.y + 0.05) / 3)))), id = r && !r.fora ? r.id : l.y > -0.2 && l.z >= 12 ? 'rua' : l.y > -0.2 && l.z <= 0 ? 'patio' : null; if (id) { const c = this.caixa(id); l.box = c.box; l.ops = c.ops; } else { l.box = LIVRE; l.ops = []; } }
  lights() {
    const w = [1.0, 0.62, 0.32], A = (id, x, y, z, r, c, k, room, o = {}) => this.lamps.push({ id, x, y, z, r, c, k, room, ...o });
    A('sala', 0.45, 1.5, 11.5, 6.5, w, [3.2, 0.7, 0], 'sala', { bulb: 0.05, fl: 1, cup: [0.13, 0.22, 0.28, 1.52] });
    A('tv', 0.85, 1.0, 8.55, 5.0, [0.5, 0.66, 0.95], [1.5, 2.2, 1.6], 'sala', { fl: 3 });
    A('cozinha', 3.3, 2.15, 3.6, 6.0, [1.0, 0.78, 0.46], [3.0, 0, 0], 'cozinha', { shade: 1, fl: 1 });
    A('corredor', 7.35, 2.45, 9.6, 6.5, w, [2.2, 0.9, 0.7], 'corredor', { dome: 1, fl: 1 });
    A('corredorF', 7.35, 2.45, 1.9, 5.0, w, [1.5, 0.5, 0], 'corredor', { dome: 1, fl: 2 });
    A('corredorE', 9.5 - T - 0.13, 2.05, 6.7, 4.6, w, [1.3, 0.5, 0.35], 'corredor', { arandela: -1, fl: 1, caixa: [8.2, 0, 2.5, 9.5, 5.6, 12] }); // arandela da escada: sem ela a parede do corrimão some no escuro
    A('jantar', 12.9, 1.95, 9.4, 6.0, [1.0, 0.55, 0.26], [1.7, 0, 0.5], 'jantar', { lustre: 1, fl: 1 });
    A('lavanderia', 11.3, 2.4, 2.4, 5.5, [0.72, 0.86, 0.8], [1.8, 0.9, 0.9], 'lavanderia', { bulb: 0.04, fio: 1, fl: 2 });
    A('banheiro', 14.6, 2.1, 1.7, 4.0, [0.8, 0.86, 0.75], [0.9, 0, 0], 'banheiro', { dome: 1, fl: 2 });
    A('quarto', 0.32, 3.9, 8.05, 6.5, w, [3.0, 0.8, 0.8], 'quarto', { bulb: 0.04, fl: 1, cup: [0.08, 0.15, 0.18, 3.84] });
    A('caldeira', 12.7, 0.4, 1.0, 2.4, [1.0, 0.36, 0.1], [0.4, 0.5, 0.5], 'lavanderia', { fl: 4 });
    A('escritorio', 0.6, 4.05, 3.55, 5.0, [0.75, 0.95, 0.6], [1.9, 0, 0], 'escritorio', { bulb: 0.03, fl: 1, solta: 1 }); A('escritorioTeto', 3.2, 5.45, 3.7, 6.2, w, [0, 0, 0], 'escritorio', { dome: 1, fl: 1 }); // solta: o abajur não está ligado no interruptor
    A('corr2A', 7.35, 5.45, 3.4, 5.5, w, [1.7, 0, 0.5], 'corredor2', { dome: 1, fl: 2 });
    A('corr2B', 7.35, 5.45, 9.6, 5.5, w, [1.3, 0.6, 0], 'corredor2', { dome: 1, fl: 1 });
    A('banheiro2', 11.4, 5.25, 4.65, 5.5, [0.8, 0.92, 0.86], [2.0, 0, 0.8], 'banheiro2', { bulb: 0.045, fl: 2, braco: 5 - T });
    A('infancia', 15.78, 3.75, 9.35, 5.5, [1.0, 0.45, 0.42], [1.7, 1.2, 1.4], 'infancia', { luinha: 1, fl: 1 }); A('infanciaTeto', 12.9, 5.45, 8.6, 6.4, w, [0, 0, 0], 'infancia', { dome: 1, fl: 1 }); // luinha: a luz de dormir, presa na parede ao lado da cama
    A('sotao', 5.0, 8.35, 5.0, 8.5, [1.0, 0.68, 0.36], [1.5, 0, 0.4], 'sotao', { bulb: 0.045, fio: 1, fl: 2 });
    A('velas', 5.0, 6.72, 10.0, 4.5, [1.0, 0.48, 0.18], [1.5, 0, 1.6], 'sotao', { fl: 4 });
    A('biblioteca', -3.4, 2.05, 7.3, 6.0, w, [2.0, 0, 0.5], 'biblioteca', { shade: 1, fl: 1 });
    A('garagem', 18.3, 2.45, 8.6, 6.8, [0.86, 0.95, 0.9], [2.1, 0, 0.7], 'garagem', { tubo: 1, fl: 2 });
    A('oficina', 19.5, 2.2, 1.9, 5.6, w, [1.8, 0, 0.6], 'oficina', { shade: 1, fl: 1 });
    A('hospedes', 22.7, 3.85, 8.75, 5.6, w, [1.8, 0, 0.6], 'hospedes', { bulb: 0.04, fl: 1, cup: [0.08, 0.15, 0.18, 3.84] });
    A('atelie', 19.5, 5.25, 2.6, 5.6, [1.0, 0.8, 0.55], [1.7, 0, 0.6], 'atelie', { bulb: 0.045, fio: 1, fl: 2 });
    A('porao', 9.9, -0.62, 9.5, 6.4, w, [1.5, 0, 0.8], 'porao', { bulb: 0.045, fio: 1, fl: 2 });
    A('caldeiraTeto', 11.8, -0.6, 4.6, 6.6, w, [0, 0, 0], 'caldeira', { bulb: 0.04, fio: 1, fl: 2, max: 3.8 }); A('tunel', 7.35, -0.6, 4.2, 4.4, w, [0, 0, 0], 'tunel', { bulb: 0.035, fio: 1, fl: 1 });
    // luz de teto dos cômodos que só tinham abajur: acende só pelo interruptor
    A('salaTeto', 3.4, 2.45, 9.4, 6.4, w, [0, 0, 0], 'sala', { dome: 1, fl: 1 }); A('quartoTeto', 3.6, 5.45, 8.9, 6.4, w, [0, 0, 0], 'quarto', { dome: 1, fl: 1 }); A('hospedesTeto', 19.6, 5.45, 8.8, 6.4, w, [0, 0, 0], 'hospedes', { dome: 1, fl: 2 });
    A('despensa', 14.5, 2.4, 4.9, 4.2, w, [0, 0, 0], 'despensa', { bulb: 0.035, fio: 1, fl: 1 });
    A('fornalha', 14.6, -2.3, 2.75, 5.0, [1.0, 0.36, 0.1], [1.1, 0.9, 1.3], 'caldeira', { fl: 4 });
    A('adega', 3.2, -0.6, 4.2, 5.4, w, [1.1, 0, 0.4], 'adega', { bulb: 0.04, fio: 1, fl: 1 });
    A('quartinho', 4.0, -0.65, 9.3, 5.4, [1.0, 0.5, 0.3], [0.8, 0, 0.8], 'quartinho', { bulb: 0.04, fio: 1, fl: 1 });
    A('entrada', 9.1, 2.08, 12.3, 7.0, w, [1.7, 0, 0], 'rua', { bulb: 0.05, fl: 1 });
    A('poste', 13.5, 5.35, 25.6, 17, [1.0, 0.62, 0.3], [7.5, 7.5, 6], 'rua', { bulb: 0.09, fl: 2 });
    A('fundosLuz', 8.9, 2.2, -0.35, 6.0, w, [1.4, 0, 0], 'patio', { bulb: 0.045, fl: 1, braco: -T });
    A('galpao', 17.2, 2.05, -9.2, 4.6, w, [0, 0, 0], 'galpao', { bulb: 0.04, fio: 1, fl: 1 });
    for (const l of this.lamps) {
      const c = this.caixa(l.room), r = c.r; l.box = l.caixa || c.box; l.ops = l.caixa ? [] : c.ops; l.level = r.l; l.cur = 0; l.chave = !l.moon && !l.solta && !['tv', 'caldeira', 'fornalha', 'velas', 'poste', 'entrada', 'fundosLuz'].includes(l.id); l.forte = Math.max(...(l.k || [])) || l.max || 2.2;
      if (l.moon) continue;
      const add = (geo, m, x, y, z) => { const e = new THREE.Mesh(geo, m); e.position.set(x, y, z); this.g.add(e); return e; };
      if (l.bulb || l.shade || l.dome) l.glow = glow(new THREE.Color(...l.c), 1);
      if (l.bulb) add(new THREE.SphereGeometry(l.bulb, 12, 8), l.glow, l.x, l.y, l.z);
      const metal = (this.lampMetal ||= simple('#3a2e1c', { roughness: 0.45, metalness: 0.5 })), top = r.l * 3 + (r.h || PH);
      if (l.fio) add(new THREE.CylinderGeometry(0.004, 0.004, (l.level === 2 ? 9.9 : top) - l.y, 5), metal, l.x, ((l.level === 2 ? 9.9 : top) + l.y) / 2, l.z);
      if (l.dome) { l.glow.map = this.globoTex(); add(new THREE.SphereGeometry(0.14, 22, 10, 0, 6.3, 1.57, 1.57), l.glow, l.x, top - 0.06, l.z); add(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 20), metal, l.x, top - 0.03, l.z); }
      if (l.arandela) { const X = l.x - l.arandela * 0.13; l.glow = glow(new THREE.Color(...l.c), 1); l.glow.map = this.globoTex(); const p = add(new THREE.CylinderGeometry(0.055, 0.055, 0.02, 20), metal, X + l.arandela * 0.01, l.y - 0.08, l.z); p.rotation.z = Math.PI / 2; const b = add(new THREE.CylinderGeometry(0.009, 0.009, 0.12, 8), metal, X + l.arandela * 0.07, l.y - 0.08, l.z); b.rotation.z = Math.PI / 2; add(new THREE.CylinderGeometry(0.035, 0.02, 0.05, 16), metal, l.x, l.y - 0.07, l.z); add(new THREE.CylinderGeometry(0.075, 0.035, 0.13, 20, 1, true), l.glow, l.x, l.y + 0.015, l.z); add(new THREE.SphereGeometry(0.028, 10, 8), l.glow, l.x, l.y, l.z); }
      if (l.shade) { add(new THREE.CylinderGeometry(0.004, 0.004, top - l.y - 0.1, 5), metal, l.x, (top + l.y + 0.1) / 2, l.z); add(new THREE.CylinderGeometry(0.05, 0.26, 0.2, 22, 1, true), simple('#4b5a44', { side: THREE.DoubleSide }), l.x, l.y + 0.08, l.z); add(new THREE.SphereGeometry(0.055, 12, 8), l.glow, l.x, l.y + 0.02, l.z); }
      if (l.cup) { const [rt, rb, h, y] = l.cup, m = (l.cupMat = lit(new THREE.MeshStandardMaterial({ map: this.cupTex(), emissiveMap: this.cupLuz(), emissive: new THREE.Color(1, 0.62, 0.3), roughness: 0.95, side: THREE.DoubleSide }))); add(new THREE.CylinderGeometry(rt, rb, h, 26, 1, true), m, l.x, y, l.z); for (const [r2, yy] of [[rt, h / 2], [rb, -h / 2]]) { const a = add(new THREE.TorusGeometry(r2, 0.004, 6, 26), metal, l.x, y + yy, l.z); a.rotation.x = Math.PI / 2; } }
      if (l.braco !== undefined) { /* braço de ferro saindo da parede (em z), com o bocal por cima da lâmpada */
        const s = Math.sign(l.z - l.braco), a = l.y + l.bulb + 0.02, c = new THREE.CatmullRomCurve3([[l.braco, a + 0.02], [l.braco + s * 0.05, a + 0.035], [(l.braco + l.z) / 2, a + 0.085], [l.z - s * 0.03, a + 0.07], [l.z, a + 0.03]].map(([z, y]) => new THREE.Vector3(l.x, y, z)));
        add(new THREE.TubeGeometry(c, 20, 0.008, 7), metal, 0, 0, 0); add(new THREE.CylinderGeometry(0.045, 0.05, 0.02, 24), metal, l.x, a + 0.02, l.braco + s * 0.01).rotation.x = Math.PI / 2; add(new THREE.CylinderGeometry(0.02, 0.026, 0.055, 16), metal, l.x, a, l.z); if (l.room === 'patio') add(new THREE.CylinderGeometry(0.03, 0.13, 0.07, 24, 1, true), simple('#3c4038', { side: THREE.DoubleSide, roughness: 0.7 }), l.x, a + 0.005, l.z);
      }
      if (l.luinha) { /* lua de plástico leitoso presa na parede, com o fio até a tomada */
        const X = r.x1 - T, s = new THREE.Shape(); s.absarc(0, 0, 0.1, 0.75, Math.PI * 2 - 0.75, false); s.absarc(0.0588, 0, 0.0696, -1.363, 1.363, true); l.glow = glow(new THREE.Color(...l.c), 1); l.glow.map = this.globoTex();
        const meia = add(new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 3, curveSegments: 28 }), l.glow, X - 0.028, l.y, l.z); meia.rotation.set(0, -Math.PI / 2, 0.45, 'YXZ');
        add(new THREE.BoxGeometry(0.03, 0.07, 0.05), simple('#d8cdb8', { roughness: 0.6 }), X - 0.015, l.y - 0.03, l.z - 0.045); add(new THREE.CylinderGeometry(0.003, 0.003, 0.46, 5), simple('#d8cdb8'), X - 0.006, l.y - 0.28, l.z - 0.045); add(new THREE.BoxGeometry(0.014, 0.075, 0.05), simple('#d8cdb8', { roughness: 0.6 }), X - 0.007, l.y - 0.53, l.z - 0.045);
      }
      if (l.tubo) { l.glow = glow(new THREE.Color(...l.c), 1); for (const s of [-1, 1]) add(new THREE.CylinderGeometry(0.018, 0.018, 1.2, 8), l.glow, l.x + s * 0.05, top - 0.09, l.z).rotation.x = Math.PI / 2; add(new THREE.BoxGeometry(0.2, 0.05, 1.3), metal, l.x, top - 0.03, l.z); }
      if (l.lustre) { add(new THREE.CylinderGeometry(0.012, 0.012, top - l.y, 6), metal, l.x, (top + l.y) / 2, l.z); l.glow = glow(new THREE.Color(...l.c), 1); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283, x = l.x + Math.cos(a) * 0.32, z = l.z + Math.sin(a) * 0.32; const arm = add(new THREE.CylinderGeometry(0.009, 0.009, 0.33, 5), metal, (x + l.x) / 2, l.y - 0.02, (z + l.z) / 2); arm.rotation.set(0, -a, Math.PI / 2); add(new THREE.CylinderGeometry(0.014, 0.014, 0.1, 6), simple('#c8bfa0'), x, l.y + 0.04, z); add(new THREE.SphereGeometry(0.018, 8, 6), l.glow, x, l.y + 0.11, z).scale.y = 1.8; } }
      if (l.id === 'velas') { l.flames = []; for (const [dx, dz] of [[-0.33, -0.32], [0.34, -0.3], [0.33, 0.33]]) { const c = makeCandle(0.8); c.position.set(l.x + dx, 6.36, l.z + dz); this.g.add(c); const f = makeFlame(); f.position.set(l.x + dx, 6.36 + 0.125, l.z + dz); this.g.add(f); l.flames.push(f); } this.velas = l.flames; const g = (this.vela4 = new THREE.Group()), c = makeCandle(0.8), f = makeFlame(), x = l.x - 0.34, z = l.z + 0.34; c.position.set(x, 6.36, z); f.position.set(x, 6.36 + 0.125, z); g.add(c, f); g.visible = false; this.g.add(g); this.quarta = (v) => { g.visible = v; const i = l.flames.indexOf(f); if (v && i < 0) l.flames.push(f); else if (!v && i >= 0) l.flames.splice(i, 1); }; } /* a quarta vela do tabuleiro é só da história */
    }
  }

  // mapas dos abajures: pano manchado por fora, e por dentro a lâmpada brilhando através dele
  cupTex() { return (this._ct ||= canvasTex(512, 128, (g, w, h) => { g.fillStyle = '#b89a68'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 4) { g.fillStyle = `rgba(70,50,26,${0.05 + (x % 32 ? 0.05 : 0.3)})`; g.fillRect(x, 0, 2, h); } grime(g, w, h, 0.5, 0.2); })); }
  cupLuz() { return (this._cl ||= canvasTex(512, 128, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#5a5a5a'); q.addColorStop(0.55, '#ffffff'); q.addColorStop(1, '#8a8a8a'); g.fillStyle = q; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 32) { g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(x, 0, 4, h); } for (const [x, y, r] of [[90, 80, 30], [300, 40, 22], [420, 96, 38]]) { const z = g.createRadialGradient(x, y, r * 0.3, x, y, r); z.addColorStop(0, 'rgba(0,0,0,.55)'); z.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = z; g.fillRect(x - r, y - r, r * 2, r * 2); } grime(g, w, h, 0.4, 0.7); })); }
  globoTex() { return (this._gt ||= canvasTex(256, 128, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#8a8a8a'); q.addColorStop(0.6, '#ffffff'); q.addColorStop(1, '#d8c8b0'); g.fillStyle = q; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { g.fillStyle = 'rgba(16,8,4,.8)'; g.beginPath(); g.ellipse((i * 97) % w, h * (0.66 + ((i * 37) % 30) / 100), 2 + (i % 3) * 1.4, 1.6, i, 0, 7); g.fill(); } grime(g, w, h, 0.3, 0.1); })); }

  writings() {
    const S = '#4a0906', C = '#15100d';
    const put = (t, w, h, x, y, z, ry, cor, px, cw = 1024, ch = 256) => { const f = () => escritaTex(tr(t), cor, cw, ch, px), p = comTexto(plane(f(), w, h, { alpha: 1, r: 0.35 }), f); p.position.set(x, y, z); p.rotation.y = ry; p.renderOrder = 2; this.evil.add(p); if (cor === S) { const m = p.material; m.emissiveMap = m.map; m.emissive = new THREE.Color(1, 0.35, 0.25); (this.pulsa ||= []).push(m); } };
    put('ELA ESTÁ\nTE VENDO', 1.44, 0.8, 6.5 + T + 0.004, 4.5, 5.38, Math.PI / 2, S, 330, 1024, 569); // cada escrita fica num trecho livre da parede
    put('não se despediram', 1.24, 0.31, 3.17, 1.7, 6 + T + 0.004, 0, C, 150);
    put('OLHA PRA MIM', 1.6, 0.4, 9.5 - T - 0.004, 4.6, 11.0, -Math.PI / 2, S, 180);
    put('brinca comigo\nbrinca comigo\nbrinca comigo', 1.5, 1.1, 16 - T - 0.004, 4.75, 6.3, -Math.PI / 2, C, 150, 1024, 760);
    put('A - S - S - I - S - T - I - R', 1.7, 0.425, 14.97, 1.7, 12 - T - 0.004, Math.PI, S, 120);
    put('está atrás de você', 1.4, 0.35, 8.0, 2.45, T + 0.004, 0, S, 150);
    put('ela cabe em qualquer lugar', 1.7, 0.42, 16 - T - 0.004, 1.75, 1.2, -Math.PI / 2, C, 110);
    const olhos = canvasTex(1024, 1024, (g, W) => { for (let i = 0; i < 46; i++) { const x = ((i * 397) % 900) + 60, y = ((i * 613) % 900) + 60, s = 18 + ((i * 71) % 40); g.save(); g.translate(x, y); g.rotate(((i * 13) % 10) * 0.05 - 0.25); g.strokeStyle = 'rgba(16,10,8,.92)'; g.lineWidth = 4; g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(0, -s * 0.9, s, 0); g.quadraticCurveTo(0, s * 0.9, -s, 0); g.stroke(); g.fillStyle = 'rgba(16,10,8,.95)'; g.beginPath(); g.arc(0, 0, s * 0.3, 0, 7); g.fill(); g.restore(); } void W; });
    for (const [x, y, z, ry, s] of [[0 + T + 0.004, 4.6, 10.9, Math.PI / 2, 1.9], [9.5 + T + 0.004, 4.4, 11.0, Math.PI / 2, 1.66], [10 - T - 0.004, 7.15, 9.8, -Math.PI / 2, 1.9], [16 - T - 0.004, 1.5, 11.05, -Math.PI / 2, 1.6]]) { const p = plane(olhos, s, s, { alpha: 1 }); p.position.set(x, y, z); p.rotation.y = ry; p.renderOrder = 2; this.evil.add(p); }
    this.evil.visible = false;
  }

  // ------------------------------------------------------------ interruptores
  // ints: o que o jogador (ou ela) escolheu em cada cômodo; sem escolha, vale o que a cena pede. semForca: a chave geral manda em todos
  espelhinhos(B) {
    this.ints = {}; this.semForca = false; const pino = new THREE.BoxGeometry(0.013, 0.03, 0.02), mp = simple('#d9d0b8', { roughness: 0.35 }), brasa = new THREE.MeshBasicMaterial({ color: '#33543c' }), vista = new THREE.CircleGeometry(0.0032, 10);
    this.pinos = H.INTERRUPTORES.map((s) => {
      const ry = Math.atan2(s.nx, s.nz), r = H.ROOMS.find((q) => q.id === s.room); B.zone = r.id; const p = (d) => [s.x + s.nx * d, s.z + s.nz * d]; B.base = new THREE.Matrix4().makeRotationY(ry).setPosition(s.x, s.y, s.z); B.box('liso', 0.078, 0.122, 0.007, 0, 0, 0.0035, '#b9ae92'); B.box('liso', 0.066, 0.11, 0.004, 0, 0, 0.008, '#cdc3a8'); B.box('liso', 0.019, 0.036, 0.004, 0, 0, 0.0105, '#4a4436'); for (const y of [-0.042, 0.042]) B.cyl('metal', 0.0036, 0.0036, 0.003, 0, y, 0.0105, '#7a705a', 1.57); B.base = new THREE.Matrix4();
      const g = new THREE.Group(), a = new THREE.Mesh(pino, mp), v = new THREE.Mesh(vista, brasa), [x, z] = p(0.0125); a.position.z = 0.006; g.add(a); g.position.set(x, s.y, z); g.rotation.set(0, ry, 0, 'YXZ'); this.g.add(g); const [vx, vz] = p(0.0106); v.position.set(vx, s.y - 0.029, vz); v.rotation.y = ry; this.g.add(v); return { g, v, s, on: null, id: r.id };
    });
  }
  acesaEm(room) { const i = this.ints[room]; if (i !== undefined) return !!i; return this.lamps.some((l) => l.chave && l.room === room && !l.muda && Math.max(l.k[this.mood] || 0, this.acesas?.[l.id] || 0, l.acesa || 0) > 0.05); }

  setMood(m) {
    this.mood = m; this.evil.visible = m > 0; this.det.mood(m); this.tvMat.uniforms.face.value = m > 0 ? 1 : 0;
    this.portraits.forEach((p, i) => { p.p.material.map = m > 0 ? p.b : p.a; p.g.rotation.z = m > 0 ? Math.sin(i * 7.3) * 0.16 : 0; });
  }
  setMorning(on) { this.morning = on; this.fora.dia(!!on); }

  // ------------------------------------------------------------ a cada quadro
  update(dt, cam) {
    this.t += dt; U.uTime.value = this.t; const t = this.t;
    for (const q of Object.values(this.doors)) {
      if (q.mexeu) { q.mexeu = false; if (q.mao !== undefined) continue; } else q.ant = q.o.rotation.y; if (q.mao !== undefined) continue; const target = q.open ? 1 : 0; if (q.espera > 0) { q.espera -= dt; continue; } if (q.trava > 0) { q.trava -= dt; continue; } if (q.tranco) { const k = q.tranco; k.t += dt; if (k.t > k.dura) { q.tranco = null; q.o.rotation.y = q.cur ? q.a1 : q.a0; } else { let r = 0; for (const [t, f] of k.b) if (k.t > t && k.t < t + 0.35) r += f * Math.sin((k.t - t) * 62) * Math.exp(-(k.t - t) * 15); q.o.rotation.y = (q.cur ? q.a1 : q.a0) + r * k.f; } } if (q.treme > 0) { q.treme -= dt; q.o.rotation.y = (q.cur ? q.a1 : q.a0) + (q.treme > 0 ? Math.sin(q.treme * 58) * 0.0085 * Math.min(1, q.treme * 2) * Math.max(0, Math.sin(q.treme * 13)) : 0); } if (q.cur === target) continue;
      if (q.solta) { const k = q.solta; k.v += dt * (k.n ? 6.5 : 0); q.cur += k.v * dt; if (q.cur >= 1) { q.cur = 1 - Math.max(0.002, Math.min(0.3, (q.cur - 1) * 0.3)); k.v *= -(k.n ? 0.34 : Math.min(0.3, 1.75 / k.v)); if (++k.n > 3 || k.v > -0.3) { q.cur = 1; q.solta = null; } } this.gira1(q, q.a0 + (q.a1 - q.a0) * q.cur); continue; } /* estourada: bate no fim do curso, volta um palmo e para */
      const sp = +q.how || q.how === 'slam' ? +q.how || 9 : q.how === 'burst' ? 7 : q.how === 'ligeira' ? 2.7 : q.how === 'leve' ? 0.8 : q.open ? 1.25 : 1.5, d = target - q.cur; q.cur = Math.abs(d) < sp * dt ? target : q.cur + Math.sign(d) * sp * dt;
      const e = q.cur * q.cur * (3 - 2 * q.cur); this.gira1(q, q.a0 + (q.a1 - q.a0) * e);
    }
    for (const q of Object.values(this.grades)) { if (q.cur === q.alvo && !q.tremor) continue; q.cur += clampAbs(q.alvo - q.cur, dt * 5); q.tremor = q.tremor < 0.02 ? 0 : q.tremor * Math.exp(-dt * 2.4); q.o.rotation.x = -q.cur * 1.9 + Math.sin(t * 57) * q.tremor * 0.05; }
    if (this.dishOpen !== this.dishTarget) { this.dishOpen += Math.sign(this.dishTarget - this.dishOpen) * Math.min(Math.abs(this.dishTarget - this.dishOpen), dt * 2.6); this.dish.rotation.x = this.dishOpen * 1.5; }
    if (this.ringing) { const on = this.t % 4 < 1.6; this.handset.position.y = 0.15 + (on ? Math.abs(Math.sin(t * 60)) * 0.006 : 0); this.handset.rotation.z = on ? Math.sin(t * 71) * 0.03 : 0; }

    this.det.update(dt, cam, this.fogo); if (this.evil.visible) for (const m of this.pulsa) m.emissiveIntensity = 0.5 + 0.45 * Math.sin(t * 1.7) * Math.sin(t * 0.63 + 1);
    const sopro = this.morning ? 0.35 : this.mood > 0 ? 1.0 : 0.6; for (const c of this.cortinas) c.update(dt, cam, this.corpos, sopro); this.balancar(dt, cam, sopro); this.fora.balanca(dt, t, this.corpos, this.vendoFora);

    this.visiveis(cam); this.espia(this.dentroDe); this.alavanca.rotation.x += ((this.geral ? -1.1 : 1.1) - this.alavanca.rotation.x) * Math.min(1, dt * 18); this.sinal.material.color.set(this.geral ? '#4fd07a' : '#d0382a'); for (const p of this.pinos) { const on = this.acesaEm(p.id); if (on !== p.on) { p.on = on; p.g.rotation.x = on ? -0.42 : 0.42; } p.g.visible = p.v.visible = !this.vis || this.vis.has(p.id); } this.fora.update(cam); const cl = H.levelOf(cam.y - 1.2);
    for (const l of this.lamps) {
      let k = Math.max(l.k[this.mood] || 0, this.acesas?.[l.id] || 0); // acesas: lâmpadas que a cena pede, mesmo com a casa às escuras
      const int = l.chave ? this.ints[l.room] : undefined; if (int === 0) k = 0; else if (int === 1) k = Math.max(k, l.forte * (this.mood > 0 ? 0.8 : 1)); // com ela solta a luz da casa é mais fraca
      l.alc = l.r * (int === 1 ? 1.35 : 1); // acesa pelo interruptor, a luz precisa chegar até a porta
      if (this.morning) k = l.moon ? 5 : 0;
      if (l.apagada && (int !== 1 || this.semForca)) k = 0; else if (l.acesa) k = Math.max(k, l.acesa);
      if (l.fl === 1) k *= 0.93 + 0.07 * Math.sin(t * 13 + l.x) * Math.sin(t * 7.7);
      if (l.fl === 2) { const n = Math.sin(t * 1.7 + l.x * 3) + Math.sin(t * 2.9 + l.z); if (n > 1.25) k *= Math.sin(t * 61) > 0 ? 0.12 : 0.9; }
      if (l.fl === 3) k *= 0.6 + 0.4 * Math.abs(Math.sin(t * 9.1) * Math.sin(t * 23.7));
      if (l.fl === 4) k *= 0.8 + 0.12 * Math.sin(t * 11) + 0.08 * Math.sin(t * 27);
      if (!l.moon) k *= l.id === 'velas' ? Math.max(this.surge, 0.5) : this.surge;
      l.cur = k; if (l.glow) l.glow.color.setRGB(l.c[0] * (k * 0.9 + 0.01), l.c[1] * (k * 0.9 + 0.01), l.c[2] * (k * 0.9 + 0.01));
      if (l.cupMat) l.cupMat.emissiveIntensity = k * 0.42;
      if (l.flames) l.flames.forEach((f, i) => { f.visible = k > 0.05; f.scale.set(1, 1 + 0.18 * Math.sin(t * 17 + i * 2), 1); f.lookAt(cam.x, f.position.y, cam.z); });
      if (l.c2) l.c = l.c2;
      /* só disputam vaga as luzes dos cômodos que dá para ver daqui; as do cômodo em que se está vêm primeiro. Sem isso, apagar uma lâmpada abria vaga e outra acendia no cômodo ao lado */ const la = this.vis && !this.vis.has(l.room) && !(this.vendoFora && (l.room === 'rua' || l.room === 'patio')); l.sc = k < 0.02 ? 1e9 : la && !this.livre ? 40 + Math.hypot(l.x - cam.x, l.z - cam.z) + Math.abs(l.level - cl) * 6 : Math.hypot(l.x - cam.x, l.z - cam.z) * (cam.x > l.box[0] && cam.x < l.box[3] && cam.z > l.box[2] && cam.z < l.box[5] && l.level === cl ? 0.3 : 1) + Math.abs(l.level - cl) * 6 + (l.moon ? 1.5 : 0);
    }
    this.extra?.forEach((l) => { if ((l.anda ??= l.box[0] === -99)) this.prende(l); l.sc = l.cur < 0.02 ? 1e9 : Math.hypot(l.x - cam.x, l.y - cam.y, l.z - cam.z) * (l.peso ?? 1); }); /* peso menor que 1: luz de cena que não pode ficar de fora, mesmo longe */
    if (this.sol) for (const l of [this.sol]) U.uWC.value.setRGB(...l); else U.uWC.value.setRGB(...(this.morning ? [3.0, 2.4, 1.7] : [0.26, 0.37, 0.56]));
    const jan = this.janelas.map((j) => [Math.hypot(j.c[0] - cam.x, j.c[2] - cam.z) + (j.l === cl ? 0 : 20), j]).sort((a, b) => a[0] - b[0]);
    if (this.morning && this.doors.frente.cur > 0.05) jan.unshift([0, { c: [8, 1.04, 12], hw: 0.46 * this.doors.frente.cur, hh: 1.03, d: PORTA_SOL, ax: 2, b0: [6.5, 0, 0], b1: [9.5, 3, 12] }]);
    for (let i = 0; i < 3; i++) { const j = jan[i][1]; U.uWP.value[i].set(...j.c, j.hw); U.uWD.value[i].set(j.d.x, j.d.y, j.d.z, j.hh); U.uWN.value[i] = j.ax; U.uW0.value[i].set(...j.b0); U.uW1.value[i].set(...j.b1); }
    const gd = this.furo && this.grades[this.furo.room]?.d, atras = gd && [gd.x - gd.nx * 0.5, gd.y, gd.z - gd.nz * 0.5]; /* com alguém dentro do duto, a lâmpada do cômodo de trás não pode acender o corpo */
    // na história cada cômodo à vista tem a sua lâmpada garantida: acender uma não pode tirar a vaga de outra. A segunda lâmpada e o luar de quem já está aceso esperam
    if (this.vagas && this.vis) { const um = {}; for (const l of this.lamps) if (!l.moon && l.sc < 24 && this.vis.has(l.room) && !(um[l.room]?.sc <= l.sc)) um[l.room] = l; for (const l of this.lamps) if (l.moon && um[l.room]) l.sc += 12; for (const l of Object.values(um)) l.sc *= 0.5; }
    const near = [...this.lamps, ...(this.extra || [])].filter((l) => l.sc < 24 && !(atras && !l.dentro && l.box[0] < atras[0] && l.box[3] > atras[0] && l.box[1] < atras[1] && l.box[4] > atras[1] && l.box[2] < atras[2] && l.box[5] > atras[2])).sort((a, b) => a.sc - b.sc).slice(0, this.vagas || 8);
    for (let i = 0; i < MAX_LAMPS; i++) {
      const l = near[i]; if (!l) { U.uLP.value[i].set(0, -99, 0, 0.001); continue; }
      U.uLP.value[i].set(l.x, l.y, l.z, l.alc || l.r); U.uLC.value[i].set(l.c[0] * l.cur, l.c[1] * l.cur, l.c[2] * l.cur); U.uL0.value[i].set(l.box[0], l.box[1], l.box[2]); U.uL1.value[i].set(l.box[3], l.box[4], l.box[5]);
      let n = 0; for (const o of l.ops || []) { if (n >= OPENINGS) break; const c = o.id ? this.doors[o.id].cur : 1; if (c < 0.03) continue; U.uLO.value[i * OPENINGS + n++].set(o.side, o.c, o.hw * Math.min(1, c * 7), o.h); /* a folha que já passou da parede continua iluminada */ }
      while (n < OPENINGS) U.uLO.value[i * OPENINGS + n++].set(-1, 0, 0, 0);
    }
  }
}

// ------------------------------------------------------------ objetos do ritual
const POCOS = [['escadaPorao', 6.5, 9.7, 2.3, 11, 'escadaPorao', 'corredor', 'porao', 'tunel'], ['escadaAlcapao', 4.4, 6.1, -4.7, 5, 'escadaAlcapao', 'casinha', 'adega']];
export function makeCandle(s = 1) {
  const B = new Builder(); B.cyl('liso', 0.026 * s, 0.03 * s, 0.1, 0, 0.05, 0, '#b9ab86'); B.lathe('liso', [[0, 0], [0.07 * s, 0], [0.066 * s, 0.008], [0.04 * s, 0.014], [0.031 * s, 0.03]], 0, 0, 0, '#a89a78');
  for (let i = 0; i < 6; i++) { const a = i * 1.1; B.sph('liso', 0.011, Math.cos(a) * 0.028 * s, 0.03 + (i % 3) * 0.022, Math.sin(a) * 0.028 * s, '#c4b690', 0.7, 2.4, 0.7); } B.cyl('liso', 0.002, 0.002, 0.018, 0, 0.108, 0, '#111111', 0.2); return B.build();
}
export function makeFlame() {
  const t = canvasTex(64, 128, (g, w, h) => { const r = g.createRadialGradient(32, 88, 2, 32, 74, 52); r.addColorStop(0, 'rgba(255,250,220,1)'); r.addColorStop(0.25, 'rgba(255,190,80,.95)'); r.addColorStop(0.6, 'rgba(240,90,20,.35)'); r.addColorStop(1, 'rgba(200,40,0,0)'); g.fillStyle = r; g.beginPath(); g.moveTo(32, 2); g.quadraticCurveTo(62, 80, 32, 124); g.quadraticCurveTo(2, 80, 32, 2); g.fill(); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.045, 0.09), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); m.geometry.translate(0, 0.03, 0); return m;
}
export function makeTorn() { const f = () => bilheteTex(tr('Ash, desculpa.\nEu soltei a mão\nantes da gente\nse despedir.\n\nSe ela ainda\nestiver aí'), { rasgado: 1, px: 62 }), g = new THREE.Group(), p = comTexto(plane(f(), 0.17, 0.21, { alpha: 1, both: 1 }), f); p.rotation.x = -Math.PI / 2; p.position.y = 0.006; g.add(p); return g; }
export function makeDoll() {
  const B = new Builder(), q = '#241a14'; B.lathe('tecido', [[0.075, 0], [0.06, 0.06], [0.035, 0.13], [0.03, 0.16]], 0, 0, 0, '#3a2420'); B.sph('liso', 0.045, 0, 0.2, 0, '#8a7462', 1, 1.1, 0.95); B.sph('tecido', 0.047, 0, 0.215, -0.01, q, 1, 0.95, 0.95);
  for (const s of [-1, 1]) { B.sph('liso', 0.011, s * 0.017, 0.2, 0.038, '#050404'); B.cyl('liso', 0.01, 0.012, 0.1, s * 0.055, 0.1, 0.02, s > 0 ? q : '#7a6454', 0.5, 0, s * 0.5); B.cyl('liso', 0.012, 0.012, 0.09, s * 0.03, 0.015, 0.07, s > 0 ? '#7a6454' : q, 1.4); }
  for (let i = 0; i < 12; i++) B.cyl('tecido', 0.004, 0.002, 0.09, Math.cos(i) * 0.036, 0.17, -0.02 + Math.sin(i) * 0.02, q, 0, 0, Math.cos(i) * 0.25, 4); return B.build();
}
export const BOARD_LETTERS = {};
export function boardTexture() {
  return canvasTex(1024, 700, (g, w, h) => {
    g.fillStyle = '#8a6a40'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1c120a'; g.fillStyle = '#1c120a'; g.lineWidth = 6; g.strokeRect(20, 20, w - 40, h - 40); g.lineWidth = 2; g.strokeRect(34, 34, w - 68, h - 68); g.textAlign = 'center'; g.textBaseline = 'middle';
    const put = (s, x, y, px, r = 0) => { g.save(); g.translate(x, y); g.rotate(r); g.font = `${px}px Fell, Georgia, serif`; g.fillText(tr(s), 0, 0); g.restore(); BOARD_LETTERS[s] = [x / w - 0.5, y / h - 0.5]; };
    put('SIM', 170, 120, 62); put('NÃO', w - 170, 120, 62);
    'ABCDEFGHIJKLM'.split('').forEach((c, i) => { const a = (i - 6) * 0.135; put(c, w / 2 + Math.sin(a) * 560, 830 - Math.cos(a) * 560, 78, a); });
    'NOPQRSTUVWXYZ'.split('').forEach((c, i) => { const a = (i - 6) * 0.145; put(c, w / 2 + Math.sin(a) * 510, 910 - Math.cos(a) * 510, 78, a); });
    '1234567890'.split('').forEach((c, i) => put(c, 290 + i * 49, 535, 50)); put('ADEUS', w / 2, 622, 66);
    for (const [x, s] of [[w / 2, 1]]) { g.beginPath(); g.ellipse(x, 130, 70, 36, 0, 0, 7); g.lineWidth = 5; g.stroke(); g.beginPath(); g.arc(x, 130, 20 * s, 0, 7); g.fill(); for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283; g.beginPath(); g.moveTo(x + Math.cos(a) * 82, 130 + Math.sin(a) * 48); g.lineTo(x + Math.cos(a) * 104, 130 + Math.sin(a) * 64); g.stroke(); } }
    grime(g, w, h, 0.55, 0.2);
  });
}
export function makeBoard(s = 1) {
  const g = new THREE.Group(), b = new THREE.Mesh(new THREE.BoxGeometry(0.56 * s, 0.016, 0.38 * s), simple('#5a4024', { roughness: 0.6 })), p = comTexto(plane(boardTexture(), 0.55 * s, 0.372 * s, { r: 0.45 }), boardTexture); p.rotation.x = -Math.PI / 2; p.position.y = 0.0095; b.castShadow = true;
  const sh = new THREE.Shape(); sh.moveTo(0, -0.07); sh.quadraticCurveTo(0.055, 0.0, 0.045, 0.035); sh.quadraticCurveTo(0, 0.075, -0.045, 0.035); sh.quadraticCurveTo(-0.055, 0, 0, -0.07); const ho = new THREE.Path(); ho.absarc(0, 0.0, 0.019, 0, 6.29, true); sh.holes.push(ho);
  const pl = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.01, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 2, curveSegments: 14 }), simple('#c0a878', { roughness: 0.45 })); pl.rotation.x = Math.PI / 2; pl.position.y = 0.032; pl.scale.setScalar(s); pl.castShadow = true;
  g.add(b, p, pl); g.planchette = pl; return g;
}

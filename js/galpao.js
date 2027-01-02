// O galpão: uma mesa de chá posta para dois. O convidado é um boneco de palha com a roupa de Ethan, amarrado na cadeira; a xícara dela ainda solta fumaça.
// Depois que ele lê o papel, alguém balança e assobia lá fora. Quando ele sai, o balanço ainda vai e vem, vazio.
import * as THREE from 'three';
import * as H from '../shared/house.js';
import { Builder } from './builder.js';
import { canvasTex, lit } from './materials.js';
import { makePlayer } from './characters.js';
import { MODELOS } from './objetos.js';
import { BALANCO } from './fora.js';

const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z), CAD = H.FURNITURE.find((f) => f.t === 'cadeira' && f.boneco), MESA = H.FURNITURE.find((f) => f.t === 'mesinha' && f.cha), TAMPO = MESA.h + 0.015;
let sd = 1; const R = (a = 0, b = 1) => { sd = (sd * 16807) % 2147483647; return a + (sd / 2147483647) * (b - a); };

// o pano do saco: trama grossa, encardido, com um rosto riscado a carvão e a boca costurada
function sacoTex(relevo) {
  return canvasTex(1024, 512, (g) => {
    sd = 4242; g.fillStyle = relevo ? '#808080' : '#8f7650'; g.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 256; i++) for (const X of [0, 1]) { const a = R(0.1, 0.5), c = R() < 0.5; g.fillStyle = relevo ? (c ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`) : c ? `rgba(186,158,112,${a * 0.42})` : `rgba(58,42,22,${a * 0.45})`; X ? g.fillRect(i * 4, 0, 2, 512) : g.fillRect(0, i * 4, 1024, 2); }
    if (!relevo) for (let i = 0; i < 46; i++) { const x = R(0, 1024), y = R(0, 512), r = R(20, 110), d = g.createRadialGradient(x, y, 2, x, y, r); d.addColorStop(0, `rgba(44,28,14,${R(0.05, 0.3)})`); d.addColorStop(1, 'rgba(44,28,14,0)'); g.fillStyle = d; g.fillRect(x - r, y - r, r * 2, r * 2); }
    // o rosto fica no meio da folha, que é a frente do saco
    const risco = (pts, w, n = 5) => { for (let k = 0; k < n; k++) { g.lineWidth = w * R(0.5, 1); g.lineCap = 'round'; g.strokeStyle = relevo ? 'rgba(0,0,0,.5)' : `rgba(18,12,10,${R(0.5, 0.85)})`; g.beginPath(); pts.forEach(([x, y], i) => { const a = 512 + x + R(-3, 3), b = 166 + y + R(-3, 3); i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.stroke(); } };
    for (const s of [-1, 1]) { const c = s * 62; for (let k = 0; k < 9; k++) { g.beginPath(); g.ellipse(512 + c + R(-3, 3), 160 + R(-3, 3), R(15, 27), R(17, 30), R(0, 3), 0, PI * 2); g.lineWidth = R(2, 5); g.strokeStyle = relevo ? 'rgba(0,0,0,.45)' : `rgba(16,10,8,${R(0.45, 0.8)})`; g.stroke(); } g.fillStyle = relevo ? '#303030' : '#0e0907'; g.beginPath(); g.arc(512 + c + 2, 164, 8, 0, 7); g.fill(); }
    const boca = []; for (let i = 0; i <= 16; i++) { const k = i / 16 - 0.5; boca.push([k * 190, 92 + (0.25 - k * k) * 74 - 8]); } risco(boca, 6, 5); for (let i = 1; i < 16; i += 1.5) { const k = i / 16 - 0.5, y = 92 + (0.25 - k * k) * 74 - 8; risco([[k * 190 - 3, y - 17], [k * 190 + 3, y + 17]], 5, 3); }
  }, !relevo);
}
function saco() {
  const perfil = [[0.002, 0.178], [0.05, 0.174], [0.093, 0.153], [0.117, 0.108], [0.126, 0.05], [0.124, -0.01], [0.115, -0.065], [0.096, -0.115], [0.073, -0.15], [0.067, -0.166], [0.084, -0.186], [0.106, -0.212], [0.118, -0.24]], c = new THREE.CatmullRomCurve3(perfil.map(([x, y]) => V(x, y, 0))), g = new THREE.LatheGeometry(c.getPoints(54).map((p) => new THREE.Vector2(Math.max(0.001, p.x), p.y)), 72), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const a = Math.atan2(x, z), no = Math.exp(-(((y + 0.16) / 0.055) ** 2)), k = 1 + 0.035 * Math.sin(a * 3 + y * 21 + 1) + 0.022 * Math.sin(a * 7 - y * 34) + no * 0.15 * Math.sin(a * 13 + 0.6); p.setXYZ(i, x * k, y + 0.006 * Math.sin(a * 2 + 0.7), z * k * 1.07); }
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, (p.getY(i) + 0.24) / 0.42); g.rotateY(PI); g.computeVertexNormals(); const m = lit(new THREE.MeshStandardMaterial({ map: sacoTex(0), bumpMap: sacoTex(1), bumpScale: 1.6, roughness: 1, side: THREE.DoubleSide })), o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o;
}
// um punhado de palha saindo de um lugar, para baixo
function palha(n, r, l, abre, seed) { const B = new Builder(); sd = seed; for (let i = 0; i < n; i++) { const a = R(0, 6.28), k = Math.sqrt(R()) * r, c = R(l * 0.45, l), t = R(0.1, abre), q = new THREE.Object3D(); q.position.set(Math.cos(a) * k, 0, Math.sin(a) * k); q.rotation.set(Math.sin(a) * t + R(-0.15, 0.15), 0, -Math.cos(a) * t + R(-0.15, 0.15)); q.updateMatrix(); B.geo('papelao', new THREE.BoxGeometry(R(0.0022, 0.0045), c, 0.0012), q.matrix.multiply(new THREE.Matrix4().makeTranslation(0, -c / 2, 0)), ['#c9a75a', '#b18d42', '#8f7030', '#d8bb74'][i % 4]); } return B.build(); }

export function boneco3D() {
  const p = makePlayer('ethan', 0), J = p.j, g = new THREE.Group(); p.veste('dia'); p.assento = 0.44; p.curva = -0.04; p.pe = 0.42; p.pose('sit', 0.02, true); g.add(p.root);
  // nada de gente: nem rosto, nem cabelo, nem mãos. Só a roupa dele, cheia de palha
  for (const m of p.malhas) { m.frustumCulled = false; if (!/corpo|pes/i.test(m.name)) m.visible = false; } J.head.rotation.x += 0.26; J.head.rotation.z += 0.2; J.chest.rotation.x += 0.07; const s = saco(); s.position.set(0, 0.015, 0.022); J.head.add(s); const no = new THREE.Mesh(new THREE.TorusGeometry(0.071, 0.0085, 8, 30), s.material); no.rotation.x = PI / 2; no.scale.set(1, 1.07, 1.6); no.position.set(0, -0.149, 0.022); J.head.add(no); const gola = palha(40, 0.07, 0.11, 1.15, 77); gola.position.set(0, -0.2, 0.02); J.head.add(gola);
  for (const [n, k] of [['L', 31], ['R', 59]]) { const ha = J['ha' + n]; ha.scale.setScalar(0.001); const q = palha(80, 0.03, 0.17, 0.6, k); q.position.copy(ha.position); q.position.y += 0.03; J['el' + n].add(q);
    // a manga é dobrada: do cotovelo ao punho, o braço é um canudo do mesmo saco, amarrado na ponta
    const L = -ha.position.y, t = new THREE.LatheGeometry([[0.05, 0.03], [0.058, -0.02], [0.057, -L * 0.35], [0.05, -L * 0.62], [0.043, -L * 0.86], [0.034, -L * 0.95], [0.043, -L * 1.03]].map(([x, y]) => new THREE.Vector2(x, y)), 26), w = t.attributes.position; for (let i = 0; i < w.count; i++) { const a = Math.atan2(w.getX(i), w.getZ(i)), e = 1 + 0.06 * Math.sin(a * 3 + w.getY(i) * 60) + 0.04 * Math.sin(a * 5 - w.getY(i) * 90); w.setX(i, w.getX(i) * e + ha.position.x * (-w.getY(i) / L)); w.setZ(i, w.getZ(i) * e + ha.position.z * (-w.getY(i) / L)); } t.computeVertexNormals(); const uvs = t.attributes.uv; for (let i = 0; i < uvs.count; i++) uvs.setXY(i, uvs.getX(i) * 0.3, uvs.getY(i) * 0.45); const man = new THREE.Mesh(t, s.material); man.castShadow = true; J['el' + n].add(man); const a = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.006, 7, 22), s.material); a.rotation.x = PI / 2; a.position.set(ha.position.x * 0.95, -L * 0.95, ha.position.z * 0.95); J['el' + n].add(a); }
  // a corda que prende o peito no encosto: três voltas e o nó
  const B = new Builder(), volta = (y, a, b, t) => { const pts = []; for (let i = 0; i < 22; i++) { const u = (i / 22) * PI * 2; pts.push(V(Math.cos(u) * a, y + Math.sin(u + t) * 0.014, -0.06 + Math.sin(u) * b)); } B.geo('papelao', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 70, 0.0085, 7, true), B.M(0, 0, 0), '#c4a878', 40, 2); }; volta(0.78, 0.262, 0.215, 0.4); volta(0.805, 0.264, 0.216, 2.1); volta(0.835, 0.262, 0.212, 3.9); B.soft('papelao', 0.05, 0.045, 0.035, 0.05, 0.806, 0.157, '#8f7a52', 0, 0, 0.5, 3); for (const [x, t] of [[0.035, 0.3], [0.068, -0.25]]) B.cyl('papelao', 0.0075, 0.007, 0.16, x, 0.725, 0.166, '#c4a878', 0.05, 0, t, 7); g.add(B.build());
  const solta = palha(46, 0.24, 0.13, 1.5, 913); solta.position.set(0, 0.03, 0.2); solta.rotation.z = 0.02; g.add(solta); return g;
}
function bule3D() { const B = new Builder(), c = '#d9d3c4'; B.lathe('liso', [[0, 0.004], [0.045, 0.004], [0.05, 0.012], [0.07, 0.04], [0.075, 0.075], [0.06, 0.112], [0.036, 0.13], [0.038, 0.134], [0.03, 0.142], [0.012, 0.152], [0.008, 0.158], [0.013, 0.168], [0, 0.174]], 0, 0, 0, c, 34); const t = (pts, r) => B.geo('liso', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => V(...q))), 20, r, 9), B.M(0, 0, 0), c); t([[0.06, 0.045, 0], [0.105, 0.065, 0], [0.118, 0.11, 0], [0.142, 0.13, 0]], 0.0115); t([[-0.055, 0.108, 0], [-0.108, 0.112, 0], [-0.115, 0.062, 0], [-0.064, 0.04, 0]], 0.006); B.geo('liso', new THREE.TorusGeometry(0.0595, 0.0018, 6, 34), B.M(0, 0.1125, 0, PI / 2), '#a8843f'); return B.build(); }

export const GALPAO = {
  montaGalpao() {
    if (this.coisas.has('cen_cha')) return; const b = (this._boneco ||= boneco3D()), cha = new THREE.Group(), xic = (x, z, r) => { const q = MODELOS.xicara(); q.position.set(x, 0, z); q.rotation.y = r; cha.add(q); }; b.rotation.y = (CAD.r * PI) / 2; this.poe('cen_boneco', b, CAD.x, 0.01, CAD.z); xic(-0.16, 0.06, 2.4); xic(0.17, -0.05, 0.3); const bu = bule3D(); bu.position.set(0.02, 0, -0.17); bu.rotation.y = 2.5; cha.add(bu); this.poe('cen_cha', cha, MESA.x, TAMPO, MESA.z);
  },
  // o boneco só é desenhado para quem está perto, e o chá dela solta fumaça enquanto ninguém mexeu em nada
  contaGalpao() {
    const { me, E, world } = this; world.fora.aoRanger = (f) => this.on && this.sfx('por_range' + (1 + (Math.random() < 0.5)), BALANCO.x, BALANCO.y, BALANCO.z, Math.min(1, 0.12 + f * 1.75), { ref: 2.6, livre: 1, rate: 1.16 + Math.random() * 0.1, muf: this.sala === 'galpao' ? 2300 : 0 });
    this.fundo((function* (h) { for (;;) { const c = h.coisas.get('cen_boneco'), d = Math.hypot(me.x - CAD.x, me.z - CAD.z); if (c) c.m.visible = d < 15 && me.y > -1 && me.y < 2; if (!E.f.h_gal && d < 7) h.api.po?.add({ x: MESA.x - 0.16, y: TAMPO + 0.085, z: MESA.z + 0.06, vx: (Math.random() - 0.5) * 0.02, vy: 0.085, vz: (Math.random() - 0.5) * 0.02, g: -0.02, ar: 0.5, vida: 1.8, tam: 0.03, cr: 0.04, mexe: 0.3, cor: [0.06, 0.062, 0.066], a: 0, f: 2 }); yield 0.11; } })(this));
    this.contoGalpao().catch(() => {});
  },
  // ele leu. Lá fora a corda range no galho e alguém assobia a música. Ela para no instante em que ele sai, e corre: só o balanço conta que havia alguém ali
  async contoGalpao() {
    const { E, cac: C, world } = this, F = world.fora; if (E.f.h_gal) return; await this.ate(() => this.tem(16) && this.sossegado('galpao')); E.f.h_gal = 1; this.noConto = true; const bar = this.barulho, tinha = C.modo === 'dutos'; C.desliga(); this.barulho = false; const la = () => this.sala === 'galpao'; await this.w(0.9); F.gente = 0.44; await this.w(1.7); this.api.pisca(0.35); await this.w(0.9); let a = null; if (la()) a = this.sfx('assobio', BALANCO.x, 1.3, BALANCO.z, 0.62, { ref: 3.4, livre: 1, muf: 1900 }); await this.ate(() => !la(), 16);
    a?.stop(0.25); F.gente = 0; this.sfx('corridinha', 10.6, 0.1, -11, 0.8, { delay: 0.25, ref: 3, livre: 1 }); await this.ate(() => !la(), 20); this.salva(1); await this.w(7); this.noConto = false; this.barulho = bar; if (tinha && C.modo === 'fora') C.comeca(14);
  },
};

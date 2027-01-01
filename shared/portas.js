// Portas esquecidas: a que ficou aberta e fora da vista de todos se fecha sozinha depois de um tempo.
import { DOORS, STAIRS, WALLS, EYE, BOXES, segBox } from './house.js';

const ESPERA = [10, 16]; // segundos sem ninguém ver a porta
const NUNCA = new Set(['portao']); // o portão da rua tem corrente e cena própria

// vidro não esconde nada: a linha que fura a parede no lugar de uma janela continua
const JANELAS = WALLS.flatMap((w) => w.o.filter((o) => o.k === 'janela').map((o) => (w.z1 === w.z2 ? { l: w.l, x: o.c, z: w.z1, mx: o.w / 2, mz: 0 } : { l: w.l, x: w.x1, z: o.c, mx: 0, mz: o.w / 2 })));
const vidro = (l, b, ax, az, bx, bz) => JANELAS.some((j) => j.l === l && j.x > b.x0 - 0.01 && j.x < b.x1 + 0.01 && j.z > b.z0 - 0.01 && j.z < b.z1 + 0.01 && segBox(ax, az, bx, bz, { x0: j.x - j.mx, x1: j.x + j.mx, z0: j.z - j.mz, z1: j.z + j.mz }));
const livre = (l, ax, az, bx, bz, isOpen) => { for (const b of BOXES[l] || []) if (b.tall && !(b.door && isOpen(b.door)) && segBox(ax, az, bx, bz, b) && (b.door || b.furn || !vidro(l, b, ax, az, bx, bz))) return false; return true; };
const noVao = (l, x, z) => STAIRS.some((s) => s.l + 1 === l && x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1);

// dos olhos até um ponto. Entre um andar e outro, só se enxerga pelo buraco da escada
function enxerga(ox, oy, oz, x, y, z, isOpen) {
  const sobe = y > oy, cortes = [0, 3, 6].filter((Y) => (Y - oy) * (Y - y) < 0).sort((a, b) => (sobe ? a - b : b - a)); let ax = ox, ay = oy, az = oz;
  for (const Y of [...cortes, null]) {
    let bx = x, by = y, bz = z; if (Y !== null) { const em = (h) => { const t = Math.min(1, Math.max(0, (h - oy) / (y - oy))); return [ox + (x - ox) * t, oz + (z - oz) * t]; }; [bx, bz] = em(Y); by = Y; if (!noVao(Y / 3, bx, bz) || !noVao(Y / 3, ...em(Y - 0.2))) return false; }
    if (!livre(Math.floor((ay + by) / 6), ax, az, bx, bz, isOpen)) return false; ax = bx; ay = by; az = bz;
  }
  return true;
}

// p = {x, y, z, yaw, pitch} (y = chão). Conta o vão e a folha aberta. A tela é medida com folga, para servir também às mais largas
const LARGA = 2.1, ALTA = 1.05, ALTURAS = [0.05, 0.55, 1.05, 1.55, 2.05];
export function portaAVista(p, d, lado, isOpen) {
  const X = d.axis === 'x', oy = p.y + (p.eye ?? EYE), a0 = p.pitch || 0, sy = Math.sin(p.yaw), cy = Math.cos(p.yaw), sp = Math.sin(a0), cp = Math.cos(a0), m = d.w / 2 - 0.06;
  const pontos = []; for (const a of [-m, 0, m]) for (const n of [-0.16, 0.16]) pontos.push([a, n]); for (const k of [0.35, 0.7, 1]) pontos.push([d.hinge * m, lado * (d.w - 0.05) * k]);
  const naTela = (dx, dy, dz) => { const r = dx * cy - dz * sy, h = -dx * sy - dz * cy, f = h * cp + dy * sp, u = dy * cp - h * sp; return f > 0 && Math.abs(r) < f * LARGA && Math.abs(u) < f * ALTA; };
  return pontos.some(([a, n]) => { const x = d.x + (X ? a : n), z = d.z + (X ? n : a), dx = x - p.x, dz = z - p.z, junto = Math.hypot(dx, dz) < 0.7; return ALTURAS.some((h) => (junto || naTela(dx, d.y + h - oy, dz)) && enxerga(p.x, oy, p.z, x, d.y + h, z, isOpen)); });
}

// a folha, ao fechar, encostaria em alguém? Quem está andando por um caminho conta de mais longe
function atrapalha(a, d, lado) {
  if (Math.abs(a.y - d.y) > 1.6) return false; const X = d.axis === 'x', l = X ? a.x - d.x : a.z - d.z, n = X ? a.z - d.z : a.x - d.x; if (a.anda) return Math.hypot(l, n) < 5;
  return (Math.abs(n) < 0.6 && Math.abs(l) < d.w / 2 + 0.3) || (n * lado > -0.1 && Math.hypot(l - (d.hinge * d.w) / 2, n) < d.w + 0.45);
}

export class Esquecidas {
  // ve: { aberta(id), lado(id), fecha(id) }
  constructor(ve) { this.ve = ve; this.zera(); }
  zera() { this.falta = {}; this.soma = 0; this.pausa = 0; }
  // olhos: quem enxerga. gente: quem pode estar no caminho da folha
  passo(dt, olhos, gente) {
    this.soma += dt; if (this.soma < 0.2) return; dt = this.soma; this.soma = 0; this.pausa -= dt; const { ve, falta } = this;
    for (const d of DOORS) {
      const s = ve.aberta(d.id) && !NUNCA.has(d.id) && ve.lado(d.id); if (!s) { delete falta[d.id]; continue; }
      if (falta[d.id] === undefined || olhos.some((p) => portaAVista(p, d, s, ve.aberta))) { falta[d.id] = Math.max(falta[d.id] > ESPERA[1] ? falta[d.id] : 0, ESPERA[0] + Math.random() * (ESPERA[1] - ESPERA[0])); continue; }
      if ((falta[d.id] -= dt) > 0 || this.pausa > 0 || gente.some((a) => atrapalha(a, d, s))) continue; delete falta[d.id]; this.pausa = 2.5; ve.fecha(d.id); // uma de cada vez
    }
  }
}

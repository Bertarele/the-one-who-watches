// Gavetas e portas de armário que Ethan abre para procurar, com o mouse (arrasta.js). Cada móvel descreve as suas em props.js e moveis.js (k.abrivel).
// Fechada, a frente faz parte da malha da casa; aberta, ela sai dali e vira uma peça que se mexe, com a caixa e o que tem dentro.
import * as THREE from 'three';
import * as H from '../shared/house.js';
import { Builder } from './builder.js';
import { recheio } from './recheio.js';
import { CHAVES, LUGARES } from './roteiro.js';

const V3 = THREE.Vector3, PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ANG = 1.5, _a = new V3(), _b = new V3(), _c = new V3(), _m = new THREE.Matrix4();
// onde alguma coisa da história pode estar guardada: ali não se põe mais nada em volta
const GUARDA = [...Object.values(CHAVES).filter((c) => c.em).map((c) => [c.x, c.y, c.z, c.em]), ...Object.values(LUGARES).flat().filter((l) => l[3])];

export class Gavetas {
  constructor(world, lista) {
    this.world = world; this.p = {};
    for (const o of lista) {
      const root = new THREE.Group(), piv = new THREE.Group(), b = new Builder(), gav = o.t === 'gaveta'; root.applyMatrix4(o.W); root.add(piv); if (!gav) { piv.position.set(o.x, o.y, o.z); b.base = new THREE.Matrix4().makeTranslation(-o.x, -o.y, -o.z); } o.faz(b); o.caixa?.(b); const m = b.build(); for (const q of m.children) q.castShadow = false; piv.add(m); root.updateMatrixWorld(true); world.g.add(root); (world.zonas[o.zone] ||= []).push(root);
      const n = _a.set(0, 0, 1).transformDirection(o.W), t = _b.set(1, 0, 0).transformDirection(o.W), c = [gav ? o.x : o.x + (o.lado * o.w) / 2, o.y, o.z], p = { ...o, root, piv, m, gav, k: 0, alvo: 0, repouso: 0, longe: 0, c, n: { x: n.x, z: n.z }, lat: { x: t.x, z: t.z }, W1: o.W.clone().invert() }, w = _c.set(...c).applyMatrix4(o.W); p.w0 = { x: w.x, y: w.y, z: w.z }; this.p[o.id] = p; this.mostra(p);
    }
  }
  // troca a frente fechada, que está na malha da casa, pela peça solta
  mostra(p) {
    const on = p.k > 0.001; p.piv.visible = on || !!p.so; if (p.on === on) return; p.on = on; if (p.dentro) p.dentro.visible = on; for (const q of p.m.children) q.castShadow = on;
    for (const f of p.faixas) { const ix = f.b.mesh.geometry.index; f.era ||= ix.array.slice(f.a, f.a + f.n); if (on) ix.array.fill(0, f.a, f.a + f.n); else ix.array.set(f.era, f.a); ix.needsUpdate = true; }
  }
  poe(p, k) { p.k = k; if (k > 0.001) this.enche(p); if (p.gav) p.piv.position.z = p.sai * k; else p.piv.rotation.y = -p.lado * ANG * k; p.root.updateMatrixWorld(true); this.mostra(p); }
  enche(p) { if (p.dentro) return; const b = new Builder(), L = GUARDA.filter((g) => g[3] === p.id).map(([x, y, z]) => { const v = new V3(x, y, z).applyMatrix4(p.W1); return [v.x, v.z - (p.gav ? p.sai : 0)]; }); recheio(b, p, L); p.dentro = b.build(); for (const q of p.dentro.children) q.castShadow = false; (p.gav ? p.piv : p.root).add(p.dentro); }
  aberta(id) { const p = this.p[id]; return !p || p.k > 0.4; }
  // um dedo aberta: alguém mexeu ali
  entreabre(id) { const p = this.p[id]; if (!p || p.k > 0.1) return; p.repouso = p.alvo = 0.14; this.poe(p, 0.14); }
  zera() { for (const p of Object.values(this.p)) { p.alvo = p.repouso = 0; if (p.k) this.poe(p, 0); } }
  // o puxador i, no mundo
  punho(p, i, v) { const a = p.puxa[i] || p.puxa[0]; return p.piv.localToWorld(v.set(a[0] - (p.gav ? 0 : p.x), a[1] - (p.gav ? 0 : p.y), a[2] - (p.gav ? 0 : p.z))); }

  // ------------------------------------------------------------ para onde ele olha
  alvos(me, cam) {
    const o = []; cam.getWorldDirection(_b); const C = cam.position;
    for (const p of Object.values(this.p)) {
      if (Math.abs(p.w0.x - me.x) > 1.9 || Math.abs(p.w0.z - me.z) > 1.9 || p.w0.y < me.y - 0.1 || p.w0.y > me.y + 2.4) continue; const ab = p.alvo > 0.5, aj = p.k > 0.03; let v, fora = 0; const mao = this.punho(p, 0, new V3()); if (p.puxa[1]) mao.add(this.punho(p, 1, _a)).multiplyScalar(0.5);
      if (!ab) { /* o ponto da frente para onde a mira aponta */ _m.copy(p.W1); const e = _a.copy(C).applyMatrix4(_m), d = _c.copy(_b).transformDirection(_m), z = p.c[2] + (aj && p.gav ? p.sai * p.k : 0); if (e.z < z + 0.05 || d.z > -0.05) continue; const t = (z - e.z) / d.z, X = e.x + d.x * t, Y = e.y + d.y * t, x = clamp(X, p.c[0] - p.w / 2, p.c[0] + p.w / 2), y = clamp(Y, p.c[1] - p.h / 2, p.c[1] + p.h / 2); fora = Math.hypot(X - x, Y - y); v = new V3(x, y, z).applyMatrix4(p.W); } else { v = this.naFolha(p, C, _b); if (!v) { v = this.punho(p, 0, new V3()); fora = 1; } }
      o.push({ id: 'gav:' + p.id, label: p.gav ? (ab ? 'Fechar a gaveta' : 'Abrir a gaveta') : ab ? 'Fechar o armário' : 'Abrir o armário', x: v.x, y: v.y, z: v.z, p: mao, ab, r: 1.5, raio: ab ? 0.3 : 0.05, bias: ab ? (fora ? 0.09 : -0.1) : fora * 2 - 0.08 });
    } return o;
  }

  // aberta, a mira só fecha quando aponta para a frente da gaveta, para a folha da porta ou para o puxador: o que se vê lá dentro vem antes
  naFolha(p, C, dir) {
    const h = this.punho(p, 0, new V3()), v = h.clone().sub(C), s = v.dot(dir); if (s > 0 && v.addScaledVector(dir, -s).length() < 0.07) return h;
    const M = _m.copy(p.piv.matrixWorld).invert(), e = C.clone().applyMatrix4(M), d = dir.clone().transformDirection(M), q = p.gav ? p.c : [p.c[0] - p.x, p.c[1] - p.y, p.c[2] - p.z]; if (Math.abs(d.z) < 0.05) return null; const t = (q[2] - e.z) / d.z, x = e.x + d.x * t, y = e.y + d.y * t; if (t < 0 || Math.abs(x - q[0]) > p.w / 2 || Math.abs(y - q[1]) > p.h / 2) return null; return new V3(x, y, q[2]).applyMatrix4(p.piv.matrixWorld);
  }

  // ------------------------------------------------------------ o gesto
  // abre ou fecha de uma vez, sem a mão: só as cenas usam. No jogo, arrasta.js mexe direto na peça
  clica(id, h) {
    const p = this.p[id]; if (!p) return; const abre = p.alvo < 0.5, { x, y, z } = p.w0, o = { ref: 2, livre: 1, rate: 0.95 + Math.random() * 0.1 }; p.vel = h.emCaca || h.me.run ? 4.2 : 2.6; p.alvo = abre ? 1 : 0;
    if (p.gav) this.corre(p, h); else h.sfx(abre ? 'arm_abre' : 'arm_fecha', x, y, z, 0.8, { ...o, delay: abre ? 0 : Math.max(0, 0.9 * p.k / p.vel - 0.05) }); h.ouviu(x, y, z, 2.5);
  }

  // a madeira corre no trilho até a gaveta parar; quem avisa o fim é update()
  corre(p, h, vol = 0.9) { const { x, y, z } = p.w0, abre = p.alvo > p.k; p.vel *= 0.72; p.som?.stop(0.05); p.som = h.sfx(abre ? 'gav_abre' : 'gav_fecha', x, y, z, vol, { ref: 2, livre: 1, rate: clamp(0.62 + 0.22 * p.vel, 0.9, 1.5) }); p.bate = vol; }

  // ------------------------------------------------------------ o resto da casa
  // pé: a distância de alguém até o que está para fora do móvel, e para que lado sair
  perto(p, a) {
    const L = _a.set(a.x, 0, a.z).applyMatrix4(p.W1), x = L.x, z = L.z; let qx, qz; if (p.gav) { qx = clamp(x, p.x - p.w / 2, p.x + p.w / 2); qz = clamp(z, p.z, p.z + p.sai * p.k); } else { const g = ANG * p.k, ux = p.lado * Math.cos(g), uz = Math.sin(g), t = clamp((x - p.x) * ux + (z - p.z) * uz, 0, p.w); qx = p.x + ux * t; qz = p.z + uz * t; }
    return { d: Math.hypot(x - qx, z - qz), x: x - qx, z: z - qz };
  }
  update(dt, h) {
    const { me } = h; const g = h.cata?.q?.m;
    for (const p of Object.values(this.p)) {
      if (p.k !== p.alvo) { const d = (p.vel || 2.4) * (0.45 + 0.9 * Math.sin(PI * clamp(p.k, 0, 1))) * dt; this.poe(p, Math.abs(p.alvo - p.k) <= d ? p.alvo : p.k + Math.sign(p.alvo - p.k) * d); if (p.bate && p.k === p.alvo) { p.som?.stop(0.05); h.sfx(p.k ? 'gav_fim' : 'gav_bate', p.w0.x, p.w0.y, p.w0.z, p.bate * (p.k ? 0.6 : 1), { ref: 2, livre: 1, rate: 0.96 + Math.random() * 0.08 }); p.som = null; p.bate = 0; } } if (p.k < 0.2) continue;
      // ninguém atravessa uma gaveta aberta: Ethan é desviado, e quando é ela que passa, ou uma cena o põe ali, a gaveta se fecha
      const mesmo = (a) => p.w0.y > a.y - 0.2 && p.w0.y < a.y + 1.9; if (mesmo(me) && me.status === 'alive' && !me.hide && !me.deita) { const r = this.perto(p, me); if (me.preso || h.plan) { if (r.d < 0.7) this.fecha(p, h, 5); } else if (!h.cata?.q && r.d < 0.21 && r.d > 1e-4 && p.w0.y < me.y + 1.3) { const f = (Math.min(0.21 - r.d, dt * 1.6)) / r.d, v = _b.set(r.x * f, 0, r.z * f).transformDirection(p.W), e = Math.hypot(r.x * f, r.z * f); [me.x, me.z] = H.collide(me.x + v.x * e, me.z + v.z * e, me.y, H.PLAYER_R - 0.03, this.world.passa); } }
      for (const a of [h.nor, h.cac, h.hom]) if (a?.on && mesmo(a) && this.perto(p, a).d < 0.42) this.fecha(p, h, 5);
      if (p.alvo > 0.16) { p.longe = Math.hypot(p.w0.x - me.x, p.w0.z - me.z) > 5 || !mesmo(me) ? p.longe + dt : 0; if (p.longe > 12) { p.longe = 0; p.alvo = 0; p.vel = 2; } }
    }
    // o que está guardado anda junto com a gaveta
    for (const c of h.coisas.values()) { if (!c.em || !c.m || c.m === g) continue; const p = this.p[c.em]; if (!p) continue; c.m.visible = p.k > 0.05; if (p.gav) { const s = p.sai * (p.k - 1); c.m.position.set(c.x + p.n.x * s, c.m.position.y, c.z + p.n.z * s); } }
  }
  fecha(p, h, vel) { if (p.alvo < 0.16) return; p.alvo = 0; p.vel = vel; if (p.gav) this.corre(p, h, 0.75); else h.sfx('arm_fecha', p.w0.x, p.w0.y, p.w0.z, 0.8, { ref: 2, livre: 1, rate: 1.2 }); }
}

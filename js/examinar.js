// Olhar de perto: o que ele pegou fica parado na frente dos olhos e gira com o mouse. A roda aproxima, E guarda e Q devolve.
// Serve para o que vem da mão (pegar.js), para os quadros, que saem da parede, e para o que já está no inventário.
import * as THREE from 'three';
import { tr } from './i18n.js';

const V3 = THREE.Vector3, Q = THREE.Quaternion, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), S = (k) => ((k = clamp(k, 0, 1)), k * k * (3 - 2 * k)), X = new V3(1, 0, 0), Y = new V3(0, 1, 0);
// tudo fica a menos de um palmo dos olhos, reduzido na mesma proporção: parece do tamanho certo e nunca entra numa parede ou num móvel
const FUNDO = 0.25, _p = new V3(), _q = new Q(), _n = new V3(), _c = new V3(), _d = new Q(), $ = (s) => document.querySelector(s);

export class Exame {
  constructor() { this.a = null; this.luz = { x: 0, y: 0, z: 0, r: 0.95, c: [1, 0.9, 0.74], cur: 0, box: [-99, -99, -99, 99, 99, 99], ops: [] }; this.tela = $('#exame'); }
  get x() { return this.a ? S(this.a.x) : 0; }
  // m: o modelo, solto no mundo. o: { frente: como ele se vira para quem olha; preso: true se a origem é um lugar do mundo (a parede) e não a mão;
  // de: de onde vem, no espaço da câmera, quando não está à vista; so: só dá para olhar; marcas: [{ n, t }]; nome; fim(como) }
  abre(m, o) {
    this.corta(); const cx = new THREE.Box3(), era = m.scale.x, g = m.quaternion.clone(), pos = m.position.clone(), sombras = []; m.position.set(0, 0, 0); m.quaternion.identity(); m.updateMatrixWorld(true);
    m.traverse((q) => { if (!q.isMesh) return; if (q.castShadow) { sombras.push(q); q.castShadow = false; } if (!q.userData.sem && !q.userData.marca && q.visible) cx.expandByObject(q); }); const inv = m.parent ? m.parent.matrixWorld.clone().invert() : null; if (inv) cx.applyMatrix4(inv); m.position.copy(pos); m.quaternion.copy(g);
    const meio = cx.getCenter(new V3()).divideScalar(era), R = Math.max(0.02, cx.getSize(new V3()).length() / 2), D = R * (o.longe || 2.5 - 0.5 * S((R - 0.03) / 0.12)), k = Math.min(1, FUNDO / (D + R));
    this.a = { m, o, meio, R, D, k, era, sombras, x: 0, vai: 1, gira: new Q(), pend: [0, 0], zoom: 1, zoomA: 1, t: 0, pos, g, lido: '' }; if (!m.visible) m.visible = true; this.pinta(); return this.a;
  }
  pinta() { const a = this.a, t = this.tela; if (!t) return; t.hidden = false; t.classList.remove('on'); t.querySelector('b').textContent = tr(a.o.nome || ''); t.querySelector('p').textContent = ''; t.querySelector('.q').hidden = !a.o.devolve; t.querySelector('.e').hidden = !!a.o.so && !!a.o.devolve; t.querySelector('.e span').textContent = tr(a.o.guarda || 'guarda'); document.body.classList.add('exame'); t.offsetWidth; t.classList.add('on'); }
  // dx, dy: pontos do mouse
  move(dx, dy, sens = 1) { const a = this.a; if (!a || a.vai < 0) return; a.pend[0] += dx * 0.0062 * sens; a.pend[1] += dy * 0.0062 * sens; a.mexeu = 1; }
  roda(d) { const a = this.a; if (a) a.zoomA = clamp(a.zoomA + Math.sign(d) * 0.08, a.o.perto || 0.74, 1.2); }
  // como: 'guarda' ou 'devolve'. pressa: a caçada começou
  fecha(como, pressa) { const a = this.a; if (!a || a.vai < 0) return; a.como = a.o.so && a.o.devolve ? 'devolve' : como === 'devolve' && !a.o.devolve ? 'guarda' : como; a.vai = pressa ? -2.4 : -1; this.some(); }
  some() { const t = this.tela; t?.classList.remove('on'); document.body.classList.remove('exame'); if (t) setTimeout(() => { if (!this.a || this.a.vai < 0) t.hidden = true; }, 260); }
  // a cena tirou o objeto dele no meio: volta ao tamanho e ao lugar de antes, sem chamar fim()
  corta() { const a = this.a; if (!a) return; this.a = null; this.solto(a); this.luz.cur = 0; this.some(); a.o.saiu?.(); }
  solto(a) { a.m.scale.setScalar(a.era); if (a.o.preso) { a.m.position.copy(a.pos); a.m.quaternion.copy(a.g); } for (const q of a.sombras) q.castShadow = true; for (const q of a.o.marcas || []) q.m.material.emissive.setScalar(0); }
  // depois da câmera deste quadro
  passa(dt, cam) {
    const a = this.a; if (!a) { if (this.luz.cur) this.luz.cur = Math.max(0, this.luz.cur - dt * 2); return; } const { m, o } = a; a.t += dt;
    if (!a.de) { if (o.preso) a.de = { p: a.pos, q: a.g }; else if (o.de) a.de = { p: new V3(...o.de), q: new Q().setFromAxisAngle(X, 0.9), cam: 1 }; else { _q.copy(cam.quaternion).invert(); a.de = { p: m.position.clone().sub(cam.position).applyQuaternion(_q), q: _q.clone().multiply(m.quaternion), cam: 1 }; } }
    a.x = clamp(a.x + (dt * a.vai) / 0.42, 0, 1); const x = S(a.x), e = 1 - Math.exp(-dt * 15), gx = a.pend[0] * e, gy = a.pend[1] * e; a.pend[0] -= gx; a.pend[1] -= gy; a.zoom += (a.zoomA - a.zoom) * (1 - Math.exp(-dt * 10));
    // o giro é sempre visto de quem olha: para o lado e para cima, sem importar como o objeto já está
    if (a.vai > 0) a.gira.premultiply(_d.setFromAxisAngle(Y, gx)).premultiply(_d.setFromAxisAngle(X, gy)).normalize();
    const k = a.k + (1 - a.k) * (1 - x), q = _q.copy(cam.quaternion).multiply(a.gira).multiply(o.frente || _d.identity()), D = a.D * a.zoom * a.k; _p.set(0, -a.R * 0.06 * a.k, -D).applyQuaternion(cam.quaternion).add(cam.position); _c.copy(a.meio).multiplyScalar(a.era * a.k).applyQuaternion(q); _p.sub(_c);
    const p0 = _n.copy(a.de.p), q0 = _d.copy(a.de.q); if (a.de.cam) { p0.applyQuaternion(cam.quaternion).add(cam.position); q0.premultiply(cam.quaternion); }
    m.scale.setScalar(a.era * k); m.position.copy(p0).lerp(_p, x); m.quaternion.copy(q0).slerp(q, x); m.updateMatrixWorld(true);
    // a luz fica do lado dos olhos, para dar para ler no escuro
    const l = this.luz; _p.set(-0.07, 0.11, 0.05).applyQuaternion(cam.quaternion).add(cam.position); l.x = _p.x; l.y = _p.y; l.z = _p.z; l.cur = 0.62 * (o.luz ?? 1) * x; for (const q of o.marcas || []) q.m.material.emissive.setScalar((o.preso ? 0.07 : 0.16) * x);
    // o que está escrito, quando ele vira o lado certo para os olhos
    let t = ''; if (a.x > 0.9 && a.vai > 0) for (const q of o.marcas || []) { _n.copy(q.n).applyQuaternion(m.quaternion); _c.copy(cam.position).sub(m.position).normalize(); if (_n.dot(_c) > 0.72) t = q.t; } if (t !== a.lido) { a.lido = t; const p = this.tela?.querySelector('p'); if (p) { if (t) p.textContent = tr(t).replace(/\n+/g, ' ').trim(); p.classList.toggle('on', !!t); } if (t) o.leu?.(t); }
    if (a.x <= 0 && a.vai < 0) { this.a = null; this.solto(a); this.some(); o.saiu?.(); o.fim?.(a.como); }
  }
}

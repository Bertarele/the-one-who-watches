// O corpo de quem joga, visto de dentro: o mesmo modelo de Ethan, sem a cabeça, embaixo da câmera.
// Os pés seguem o chão de verdade, o tronco vira antes das pernas e o som do passo sai quando o pé pisa.
import * as THREE from 'three';
import { makePlayer, PEGA } from './characters.js';
import * as H from '../shared/house.js';
import { LEVANTA, trilho } from './cama.js';
import { quadrilMx } from './movimento.js';

const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), volta = (a) => Math.atan2(Math.sin(a), Math.cos(a)), _n = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _t = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _f = new THREE.Vector3();
// a mão com a lanterna, com os números da esquerda; na direita é o espelho. onde: no espaço da câmera; dobra: quanto a lanterna deita na palma; palma: para onde ela olha; cot: o cotovelo
const LUVA = { onde: [-0.2, -0.27, -0.455], dobra: 0, palma: [1, 0.62, 0], cot: [1, -0.22, 0], sobe: 0.16 }; // sobe: a lente um pouco para cima, para o punho seguir a linha do antebraço
// como os outros a veem, e ele no espelho: o braço solto, o cotovelo junto do corpo e a mão na altura do quadril. segue: quanto a mão acompanha o olhar para cima e para baixo
const SOLTA = { onde: [-0.25, -0.64, -0.24], dobra: 0, palma: [1, 0, 0], cot: [0.2, -1, -0.6], segue: 0.3 };
// tras: quanto o pescoço fica atrás dos olhos; frente e baixo: quanto a cabeça avança e desce ao olhar para o chão
export const A = { tras: 0.1, frente: 0.11, baixo: 0.045 };
const ONDE = (id, t) => quadrilMx('ethan', id, t), ZERO = { x: 0, z: 0 };
const BOLSO = 0.24, VIRA = 0.62; // na metade de cima do gesto a lanterna vira na mão, ainda à vista; na de baixo ela desce para o bolso
export class Corpo {
  constructor(cena) {
    const p = (this.p = makePlayer('ethan', 2)); cena.add(p.root); for (const m of p.malhas) { m.castShadow = false; if (m !== p.malhas[0]) m.visible = false; } p.root.visible = false; p.torch.visible = false; p.o.lanterna = 0; this.p.euMesmo = this.p.historia = true; p.cabo = 'tocha'; p.torch.position.set(...PEGA.tocha.p); p.torch.quaternion.set(...PEGA.tocha.q); this.on = false; this.yaw = this.v = this.off = this.fase = 0; this.pisou = false; this.saca = this.encolhe = 0; this.brilho = 1; this.rebote = { x: 0, y: 0, z: 0, r: 0.8, c: [1, 0.86, 0.68], cur: 0, box: [-99, -99, -99, 99, 99, 99], ops: [] }; p.torch.traverse((o) => { o.castShadow = false; });
  }
  // de onde sai o facho: da lente. Com a mão ainda a caminho, sai de onde a lente vai ficar. cam: a câmera
  facho(o, cam) { if (!this.on) return false; const e = this.p.esq ? 1 : -1; o.set(-0.17 * e, -0.265, -0.47 + this.encolhe).applyQuaternion(cam.quaternion).add(cam.position); if (this.p.torch.visible && this.saca > 0.8) o.lerp(this.p.lens.getWorldPosition(_f), (this.saca - 0.8) / 0.2); return true; }
  // perto da parede o braço se encolhe, para a lanterna não entrar nela
  espaco(dt, me) { const e = this.p.esq ? 1 : -1, s = Math.sin(me.yaw), c = Math.cos(me.yaw); let q = 0; for (const d of [0.22, 0.3, 0.38, 0.46, 0.54]) { const X = me.x - s * d - c * e * 0.13, Z = me.z - c * d + s * e * 0.13, [i, j] = H.collide(X, Z, me.y, 0.06, this.aberta); if (Math.hypot(i - X, j - Z) > 1e-3) { q = Math.min(0.27, 0.54 - d); break; } } this.encolhe += (q - this.encolhe) * (1 - Math.exp(-dt * 11)); }
  // chave entre o polegar e o indicador: gira o pulso e mede onde a pinça ficou, para o quadro seguinte acertar o lugar
  pinca(m) {
    const p = this.p, J = p.j, h = J.haR; p.pega('chave'); h.rotation.y += m.giro; h.updateWorldMatrix(true, true); const a = J.pqR.getWorldPosition(_a), b = J.dbR3.getWorldPosition(_b); a.add(J.dcR3.getWorldPosition(_c)).add(b).multiplyScalar(1 / 3); const e = (m.erro ||= new THREE.Vector3()); e.x += (m.alvo.x - a.x) * 0.6; e.y += (m.alvo.y - a.y) * 0.6; e.z += (m.alvo.z - a.z) * 0.6; e.clampLength(0, 0.16);
  }
  // puxador: o que chega nele é o meio dos dedos, não o pulso. Mede onde a mão parou e corrige no quadro seguinte
  agarra(n, alvo, k) {
    const p = this.p, J = p.j, e = ((this.erro ||= {})[n] ||= new THREE.Vector3()); if (k < 0.05) e.set(0, 0, 0); _t.copy(alvo); p.alcanca(n, _b.copy(alvo).add(e), k); J['ha' + n].updateWorldMatrix(true, true); J['dc' + n + 2].getWorldPosition(_a).add(J['db' + n + 2].getWorldPosition(_c)).multiplyScalar(0.5); if (k > 0.85) { e.addScaledVector(_t.sub(_a), 0.3); e.clampLength(0, 0.16); }
  }
  // a lanterna na altura do peito, à vista, com a lente para onde ele olha. Com o celular na direita, ela vai na esquerda.
  // saca: 0 no bolso, 1 na frente. Até BOLSO a mão só vai e volta do bolso; dali em diante ela traz a lanterna
  tira(dt, me, e) {
    const p = this.p, quer = !!e.luz; if (quer && !this.tinha) this.acendendo = !this.clara && this.saca < 0.5; this.tinha = quer; this.clara = !!e.acesa; if (!quer && e.acesa) this.saca = 0; /* precisou da mão agora: nem chega a guardar */ const v0 = this.saca; this.saca = clamp(v0 + (quer ? dt / 0.42 : -dt / 0.72), 0, 1); if (this.saca > 0.8) this.acendendo = false; this.guardou = !quer && v0 > BOLSO && this.saca <= BOLSO; p.o.lanterna = this.saca > BOLSO ? 1 : 0; const esq = p.o.lanterna && (e.fone || (!quer && p.esq)); /* guarda com a mão em que ela já está */ if (!!p.esq !== !!esq) { if (p.o.lanterna) this.saca = Math.min(this.saca, BOLSO + 0.05); p.lanternaNa(esq); } p.torch.visible = !!p.o.lanterna;
  }
  ilumina(me) {
    const p = this.p, n = p.esq ? 'L' : 'R', e = p.esq ? 1 : -1, ha = p.j['ha' + n], f = p.torch, u = p.vida || {}, { onde: [x, y, z], dobra, palma, cot, segue = 0.9, sobe = 0.03, dentro = 0.1 } = this.luva || LUVA, t = me.pitch * segue, suave = (v) => { const q = clamp(v, 0, 1); return q * q * (3 - 2 * q); }, k = suave(this.saca / BOLSO), w = suave((this.saca - BOLSO) / (VIRA - BOLSO)), a = 1 - suave((this.saca - VIRA) / (1 - VIRA)), g = (x, y, z, o) => { const Y = y * Math.cos(t) - z * Math.sin(t), Z = y * Math.sin(t) + z * Math.cos(t), s = Math.sin(me.yaw), c = Math.cos(me.yaw); return o.set(x * c + Z * s, Y, -x * s + Z * c); };
    const r = this.rebote, acesa = clamp(this.brilho, 0, 1); g(p.esq ? 0 : x * e * 0.55, y + 0.2, z + this.encolhe + 0.1, _b); r.r = p.esq ? 1 : 0.8; /* com o celular, ela alcança as duas mãos */ r.x = me.x + _b.x; r.y = me.y + me.eye + _b.y; r.z = me.z + _b.z; r.cur = this.tinha && !this.acendendo ? 0.04 + 0.13 * acesa : 0.13 * k; /* a luz que volta das paredes e deixa ver a mão */
    g(x * e * (1 - 0.22 * a) + (u.x || 0), y + 0.03 * a + (u.y || 0), z + this.encolhe + 0.03 * a + (u.z || 0), _t); _t.x += me.x; _t.y += me.y + me.eye; _t.z += me.z;
    { const s = Math.sin(me.yaw), c = Math.cos(me.yaw); p.j['th' + n].getWorldPosition(_b); _b.x += -c * e * 0.075 - s * 0.05; _b.y += 0.03; _b.z += s * e * 0.075 - c * 0.05; _t.lerpVectors(_b, _t, w); _t.x -= s * 0.13 * Math.sin(w * PI); _t.z -= c * 0.13 * Math.sin(w * PI); } /* o bolso da calça, e o arco da mão até lá */
    p.alcanca(n, _t, k, cot); if (!p.o.lanterna) return; p.pega(p.cabo, n); if (p.vida) p.afrouxa(p.vida); ha.updateWorldMatrix(true, true);
    // a lente na direção do olhar, a palma para dentro. A lanterna fica na diagonal da palma, como quem segura de verdade
    p.diagonal(dobra, -e); _a.set(0, 1, 0).applyQuaternion(f.quaternion); _c.set(-e, 0, 0); _c.addScaledVector(_a, -_c.dot(_a)).normalize(); _m.makeBasis(_a, _c, _n.crossVectors(_a, _c)).transpose(); g(dentro * e - (u.ry || 0) * 0.6, sobe + (u.rx || 0) * 0.5, -1, _a).normalize(); if (a > 0) { g(0.3 * e, 0.75, -0.5, _b).normalize(); _a.lerp(_b, a).normalize(); } if (w < 1) { _a.multiplyScalar(w); _a.y += (1 - w) * 1.1; _a.normalize(); } g(palma[0] * e, palma[1], palma[2], _c); _c.addScaledVector(_a, -_c.dot(_a)).normalize(); _m2.makeBasis(_a, _c, _n.crossVectors(_a, _c)).multiply(_m); _q.setFromRotationMatrix(_m2); ha.quaternion.copy(ha.parent.getWorldQuaternion(_q2).invert().multiply(_q)); ha.updateWorldMatrix(true, true);
  }
  // só para o reflexo: troca o braço da lanterna pelo jeito natural. Devolve como desfazer
  reflete(me) {
    const p = this.p; if (!this.on || !p.o.lanterna || this.saca < 1 || me.cama || this.luva || p.anim === 'sit') return null; const n = p.esq ? 'L' : 'R', j = ['sh', 'el', 'ha'].map((q) => p.j[q + n]), q = j.map((o) => o.quaternion.clone()), r = { ...this.rebote }, e = this.encolhe, l = p._al?.length; this.luva = SOLTA; this.encolhe = Math.min(e, 0.1); this.ilumina(me); this.luva = null;
    return () => { j.forEach((o, i) => o.quaternion.copy(q[i])); Object.assign(this.rebote, r); this.encolhe = e; if (p._al) p._al.length = l || 0; };
  }
  // saindo da cama: quem manda é o corpo, e a câmera fica nos olhos dele (cama.js). b: { t = segundo da linha do tempo, mao }
  naCama(dt, me, b) {
    if (b.linhas?.em) return this.naQueda(dt, me, b);
    const p = this.p, d = (b.T ||= trilho(b.linhas || LEVANTA.ethan, p.hq * 0.93))(b.t), novo = !b.vivo, c = Math.cos, s = Math.sin; b.vivo = true; this.on = true; this.pisou = false; this.y = me.y; this.yaw = d.yaw - PI; p.lanternaNa(0); p.o.lanterna = this.saca = b.luz ? 1 : 0; this.tinha = !!b.luz; p.torch.visible = !!b.luz; p.speed = 0; p.volta = false; p.cama = d; p.torce = clamp(volta(me.yaw - this.yaw), -1, 1) * 0.35; p.pitch = clamp(me.pitch, -1.2, 0.7); p.j.elR.scale.setScalar(1);
    (p.mundo ||= {}).x = d.x; p.mundo.y = me.y; p.mundo.z = d.z; p.mundo.yaw = d.yaw; p.root.rotation.set(0, 0, 0); p.pose('cama', dt, novo); p.root.position.set(d.x, me.y, d.z); p.root.rotation.y = d.yaw; p.root.visible = true; p.root.updateMatrixWorld(true); if (b.mao?.k > 0.002) p.alcanca(b.mao.n, b.mao.p, b.mao.k);
    // os olhos: um pouco acima e à frente do pescoço, inclinando com o tronco
    _n.setFromMatrixPosition(p.j.neck.matrixWorld); const T = d.T * 0.5 - me.pitch * 0.5, fl = clamp((-me.pitch - d.T - 0.3) / 1.3, 0, 1), u = fl * fl * (3 - 2 * fl), n = d.T * 0.75, a = 0.135 * c(T) - A.tras * s(T) - A.frente * 1.25 * u * s(n), f = 0.135 * s(T) + A.tras * c(T) + A.frente * 1.25 * u * c(n); _a.set(_n.x + s(d.yaw) * f, _n.y + a, _n.z + c(d.yaw) * f); if (!b.olho) b.olho = _a.clone(); else b.olho.lerp(_a, 1 - Math.exp(-dt * 22)); b.rola = 0.07 * clamp(d.T + 0.25, -0.75, 0); this.off = 0; this.x = me.x = b.olho.x; this.z = me.z = b.olho.z; this.v = 0;
  }
  // as quedas: o corpo é o da gravação, e os olhos vão onde a cabeça dele for, sem entrar em parede nenhuma
  naQueda(dt, me, b) {
    const p = this.p, J = p.j, L = b.linhas, d = L.em(b.t, ONDE), novo = !b.vivo; /* levantando, o corpo se vira para onde ele olha */ if (b.t > L.sobe) { const k = clamp((b.t - L.sobe) / (L.fim - L.sobe) * 1.7, 0, 1), g = me.yaw + PI - d.yaw; d.yaw += Math.atan2(Math.sin(g), Math.cos(g)) * k * k * (3 - 2 * k); } const f = [Math.sin(d.yaw), Math.cos(d.yaw)]; b.vivo = true; b.par = b.t === b.t0 ? Math.min(0.5, (b.par || 0) + dt) : 0; b.t0 = b.t; this.on = true; this.pisou = false; this.y = me.y; this.yaw = d.yaw - PI; p.lanternaNa(0); p.o.lanterna = this.saca = b.luz ? 1 : 0; this.tinha = !!b.luz; p.torch.visible = !!b.luz; p.speed = 0; p.volta = false; p.cama = null; p.torce = 0; p.pitch = 0; J.elR.scale.setScalar(1);
    const pe = d.id === 'pe'; if (!pe && (novo || p.mx?.peca !== d.id)) p.mx = { id: d.id, peca: d.id, t: d.s, raiz: 1, r0: ZERO }; if (!pe) { p.mx.t = d.s; p.mx.sopro = b.par * 2; } (p.mundo ||= {}).x = d.x; p.mundo.y = me.y; p.mundo.z = d.z; p.mundo.yaw = d.yaw; p.root.rotation.set(0, 0, 0); p.brando = pe ? 0.17 : novo ? 0.07 : 0.11; p.pose(pe ? 'idle' : 'mx', dt, false); p.brando = 0; if (d.tranco) J.spine.rotation.x -= d.tranco; /* as mãos no peito: o tronco vai antes */
    p.root.position.set(d.x, me.y, d.z); p.root.rotation.y = d.yaw; p.root.visible = true; p.root.updateMatrixWorld(true); if (b.mao?.k > 0.002) p.alcanca(b.mao.n, b.mao.p, b.mao.k);
    _n.setFromMatrixPosition(J.neck.matrixWorld); _b.set(0, 1, 0).transformDirection(J.busto.matrixWorld); const T = clamp(Math.atan2(_b.x * f[0] + _b.z * f[1], Math.max(0.05, _b.y)), -1.3, 0.8), lado = _b.x * f[1] - _b.z * f[0], t = T * 0.5 - me.pitch * 0.5, a = 0.135 * Math.cos(t) - A.tras * Math.sin(t), e = 0.135 * Math.sin(t) + A.tras * Math.cos(t); _a.set(_n.x + f[0] * e, Math.max(me.y + 0.24, _n.y + a), _n.z + f[1] * e);
    { const dx = _a.x - d.x, dz = _a.z - d.z, m = Math.hypot(dx, dz); if (m > 0.02) { const [x, z] = H.desliza(d.x, d.z, dx / m, dz / m, m, me.y, 0.13, this.aberta); if (Math.hypot(x - d.x, z - d.z) < m - 0.04) { _a.x = x; _a.z = z; } } }
    if (!b.olho) b.olho = _a.clone(); else b.olho.lerp(_a, 1 - Math.exp(-dt * 20)); b.rola = 0.07 * clamp(T + 0.25, -0.75, 0) - 0.11 * clamp(lado, -1, 1); this.off = 0; this.x = me.x = b.olho.x; this.z = me.z = b.olho.z; this.v = 0;
  }
  // e: on, sentado (altura do assento ou null), fone (o braço direito já está na mão do celular), luz, preso
  update(dt, me, e) {
    const p = this.p; this.pisou = false; p.chao ||= (x, z) => H.pisoY(x, z, this.y) - this.y; if (!e.on) { this.on = p.root.visible = false; this.saca = e.luz && !e.guarda ? 1 : 0; /* saindo de um esconderijo a mão volta com a lanterna, não aparece de repente */ this.tinha = !!e.luz; this.clara = !!e.acesa; this.acendendo = this.guardou = false; return; }
    let dx = me.x - this.x, dz = me.z - this.z, d = Math.hypot(dx, dz); const novo = !this.on || d > 0.6 || Math.abs(me.y - this.y) > 1; this.on = true; this.x = me.x; this.y = me.y; this.z = me.z; if (novo) { dx = dz = d = this.v = 0; this.yaw = me.yaw; }
    this.v += (Math.min(6, d / Math.max(dt, 1e-3)) - this.v) * Math.min(1, dt * 14); const v = this.v, anda = v > 0.3 && !e.sentado, si = Math.sin(me.yaw), co = Math.cos(me.yaw), fr = -(dx * si + dz * co), sd = dx * co - dz * si, re = fr < -0.35 * d;
    // as pernas apontam para onde se anda, o tronco para onde se olha; parado, os pés só acompanham quando o giro é grande
    let alvo = this.yaw; if (e.sentado) alvo = this.yaw = me.yawBase ?? me.yaw; else if (anda && d > 1e-5) alvo = me.yaw - clamp(Math.atan2(re ? -sd : sd, Math.abs(fr)), -0.85, 0.85); else { const f = Math.abs(volta(me.yaw - this.yaw)); if (f > 0.75) this.gira = true; if (f < 0.05) this.gira = false; if (this.gira) alvo = me.yaw; }
    this.yaw += volta(alvo - this.yaw) * Math.min(1, dt * (anda ? 9 : 7)); if (!e.sentado) { const f = volta(me.yaw - this.yaw); if (Math.abs(f) > 1) this.yaw = me.yaw - Math.sign(f); }
    const an = e.sentado ? 'sit' : me.crouch ? 'crouch' : anda ? (me.run ? 'run' : 'walk') : 'idle'; p.torce = clamp(volta(me.yaw - this.yaw), -1, 1); p.pitch = clamp(me.pitch, -1.2, 0.7); p.debruca = e.debruca || 0; p.assento = e.sentado || 0.45; p.curva = -0.2; /* celular na direita: a lanterna vai na esquerda, a não ser que ela esteja ocupada */ const usaE = e.cata || e.maos?.k > 0.002 || [e.mao, e.mao2].some((m) => m?.k > 0.002 && m.n === 'L'); this.tira(dt, me, { luz: e.luz && !(e.fone && usaE), acesa: e.acesa, fone: e.fone }); p.lens.visible = (e.brilho ?? 1) > 0.05; p.lens.material.color.set(0xfff0d0).multiplyScalar(Math.min(1, 0.25 + (e.brilho ?? 1))); p.speed = v; p.volta = re;
    if (anda) p.step((re ? -1 : 1) * d * p.ritmo(v, me.run)); else p.pisou = false; (p.mundo ||= {}).x = me.x + Math.sin(this.yaw) * this.off; p.mundo.y = me.y; p.mundo.z = me.z + Math.cos(this.yaw) * this.off; p.mundo.yaw = this.yaw + PI; p.root.rotation.set(0, 0, 0); p.pose(an, dt, novo); this.pisou = anda && p.pisou; p.j.elR.scale.setScalar(e.fone ? 0.001 : 1);
    // o pescoço fica logo atrás dos olhos, em qualquer pose
    p.root.position.set(0, 0, 0); p.root.rotation.set(0, 0, 0); p.root.updateMatrixWorld(true); _n.setFromMatrixPosition(p.j.neck.matrixWorld); this.off += (_n.z + A.tras - (e.frente || 0) - this.off) * (novo ? 1 : Math.min(1, dt * 10)); this.pesc = _n.y; this.fase = p.phase;
    p.root.rotation.y = this.yaw + PI; p.root.position.set(me.x + Math.sin(this.yaw) * this.off, me.y - (me.crouch ? Math.max(0, H.EYE_CROUCH - me.eye) : 0), me.z + Math.cos(this.yaw) * this.off); p.root.visible = true;
    this.brilho = e.brilho ?? 1; this.rebote.cur = 0; if (e.acesa || this.saca > 0) this.espaco(dt, me); if (this.saca > 0) { p.root.updateMatrixWorld(true); this.ilumina(me); }
    if (e.maos?.k > 0.002) { p.root.updateMatrixWorld(true); for (const [n, q] of [['L', 'E'], ['R', 'D']]) { const a = e.maos.p(q, _n); if (!a) continue; if (e.maos.soco) p.alcanca(n, a, e.maos.k, [0.8, -0.8, 0.1], e.maos.soco); else this.agarra(n, a, e.maos.k); if (e.maos.giro) { p.j['ha' + n].rotation.y += e.maos.giro; } } }
    for (const m of [e.mao, e.mao2]) if (m?.k > 0.002) { p.root.updateMatrixWorld(true); if (m.cabo) this.agarra(m.n, m.p, m.k); else p.alcanca(m.n, m.p, m.k); if (m.pinca) this.pinca(m); }
    if (e.cata) { p.root.updateMatrixWorld(true); e.cata(); }
  }
}

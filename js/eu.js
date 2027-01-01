// O corpo de quem joga, visto de dentro: o mesmo modelo de Ethan, sem a cabeça, embaixo da câmera.
// Os pés seguem o chão de verdade, o tronco vira antes das pernas e o som do passo sai quando o pé pisa.
import * as THREE from 'three';
import { makePlayer } from './characters.js';
import * as H from '../shared/house.js';
import { LEVANTA, trilho } from './cama.js';

const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), volta = (a) => Math.atan2(Math.sin(a), Math.cos(a)), _n = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _t = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4();
// a mão esquerda com a lanterna. onde: no espaço da câmera; dobra: quanto a lanterna deita na palma; palma: para onde ela olha; cot: o cotovelo
const PEGA_L = { onde: [-0.18, -0.2, -0.38], dobra: 1.1, palma: [1, -0.3, 0], cot: [0.9, -1, -0.3] };
// tras: quanto o pescoço fica atrás dos olhos; frente e baixo: quanto a cabeça avança e desce ao olhar para o chão
export const A = { tras: 0.1, frente: 0.11, baixo: 0.045 };
export class Corpo {
  constructor(cena) {
    const p = (this.p = makePlayer('ethan', 1)); cena.add(p.root); for (const m of p.malhas) { m.castShadow = false; if (m !== p.malhas[0]) m.visible = false; } p.root.visible = false; p.torch.visible = false; p.o.lanterna = 0; this.p.euMesmo = true; this.on = false; this.yaw = this.v = this.off = this.fase = 0; this.pisou = false;
  }
  // chave entre o polegar e o indicador: gira o pulso e mede onde a pinça ficou, para o quadro seguinte acertar o lugar
  pinca(m) {
    const p = this.p, J = p.j, h = J.haR; p.pega('chave'); h.rotation.y += m.giro; h.updateWorldMatrix(true, true); const a = J.pqR.getWorldPosition(_a), b = J.dbR3.getWorldPosition(_b); a.add(J.dcR3.getWorldPosition(_c)).add(b).multiplyScalar(1 / 3); const e = (m.erro ||= new THREE.Vector3()); e.x += (m.alvo.x - a.x) * 0.6; e.y += (m.alvo.y - a.y) * 0.6; e.z += (m.alvo.z - a.z) * 0.6; e.clampLength(0, 0.16);
  }
  // puxador: o que chega nele é o meio dos dedos, não o pulso. Mede onde a mão parou e corrige no quadro seguinte
  agarra(n, alvo, k) {
    const p = this.p, J = p.j, e = ((this.erro ||= {})[n] ||= new THREE.Vector3()); if (k < 0.05) e.set(0, 0, 0); _t.copy(alvo); p.alcanca(n, _b.copy(alvo).add(e), k); J['ha' + n].updateWorldMatrix(true, true); J['dc' + n + 2].getWorldPosition(_a).add(J['db' + n + 2].getWorldPosition(_c)).multiplyScalar(0.5); if (k > 0.85) { e.addScaledVector(_t.sub(_a), 0.3); e.clampLength(0, 0.16); }
  }
  // celular na direita: a esquerda segura a lanterna na altura do peito, à vista, com a lente para onde ele olha
  ilumina(dt, me) {
    const p = this.p, ha = p.j.haL, f = p.torch, u = p.vida || {}, t = me.pitch * 0.9, { onde: [x, y, z], dobra, palma, cot } = PEGA_L, sobe = (this.sobeE = Math.min(1, (this.sobeE || 0) + dt / 0.5)), desce = 0.24 * (1 - sobe * sobe * (3 - 2 * sobe)), g = (x, y, z, o) => { const Y = y * Math.cos(t) - z * Math.sin(t), Z = y * Math.sin(t) + z * Math.cos(t), s = Math.sin(me.yaw), c = Math.cos(me.yaw); return o.set(x * c + Z * s, Y, -x * s + Z * c); };
    g(x + (u.x || 0), y - desce + (u.y || 0), z + (u.z || 0), _t); _t.x += me.x; _t.y += me.y + me.eye; _t.z += me.z; p.alcanca('L', _t, 1, cot); p.pega('lanterna', 'L'); if (p.vida) p.afrouxa(p.vida); ha.updateWorldMatrix(true, true);
    // a lente na direção do olhar, a palma para dentro. A lanterna fica na diagonal da palma, como quem segura de verdade
    p.diagonal(dobra); _a.set(0, 1, 0).applyQuaternion(f.quaternion); _c.set(-1, 0, 0); _c.addScaledVector(_a, -_c.dot(_a)).normalize(); _m.makeBasis(_a, _c, _n.crossVectors(_a, _c)).transpose(); g(0.1 - (u.ry || 0) * 0.6, 0.03 + (u.rx || 0) * 0.5, -1, _a).normalize(); g(...palma, _c); _c.addScaledVector(_a, -_c.dot(_a)).normalize(); _m2.makeBasis(_a, _c, _n.crossVectors(_a, _c)).multiply(_m); _q.setFromRotationMatrix(_m2); ha.quaternion.copy(ha.parent.getWorldQuaternion(_q2).invert().multiply(_q)); ha.updateWorldMatrix(true, true);
  }
  // saindo da cama: quem manda é o corpo, e a câmera fica nos olhos dele (cama.js). b: { t = segundo da linha do tempo, mao }
  naCama(dt, me, b) {
    const p = this.p, d = (b.T ||= trilho(b.linhas || LEVANTA.ethan, p.hq * 0.93))(b.t), novo = !b.vivo, c = Math.cos, s = Math.sin; b.vivo = true; this.on = true; this.pisou = false; this.y = me.y; this.yaw = d.yaw - PI; p.lanternaNa(0); p.o.lanterna = b.luz ? 1 : 0; p.torch.visible = !!b.luz; p.speed = 0; p.volta = false; p.cama = d; p.torce = clamp(volta(me.yaw - this.yaw), -1, 1) * 0.35; p.pitch = clamp(me.pitch, -1.2, 0.7); p.j.elR.scale.setScalar(1);
    (p.mundo ||= {}).x = d.x; p.mundo.y = me.y; p.mundo.z = d.z; p.mundo.yaw = d.yaw; p.root.rotation.set(0, 0, 0); p.pose('cama', dt, novo); p.root.position.set(d.x, me.y, d.z); p.root.rotation.y = d.yaw; p.root.visible = true; p.root.updateMatrixWorld(true); if (b.mao?.k > 0.002) p.alcanca(b.mao.n, b.mao.p, b.mao.k);
    // os olhos: um pouco acima e à frente do pescoço, inclinando com o tronco
    _n.setFromMatrixPosition(p.j.neck.matrixWorld); const T = d.T * 0.5 - me.pitch * 0.5, fl = clamp((-me.pitch - d.T - 0.3) / 1.3, 0, 1), u = fl * fl * (3 - 2 * fl), n = d.T * 0.75, a = 0.135 * c(T) - A.tras * s(T) - A.frente * 1.25 * u * s(n), f = 0.135 * s(T) + A.tras * c(T) + A.frente * 1.25 * u * c(n); _a.set(_n.x + s(d.yaw) * f, _n.y + a, _n.z + c(d.yaw) * f); if (!b.olho) b.olho = _a.clone(); else b.olho.lerp(_a, 1 - Math.exp(-dt * 22)); b.rola = 0.07 * clamp(d.T + 0.25, -0.75, 0); this.off = 0; this.x = me.x = b.olho.x; this.z = me.z = b.olho.z; this.v = 0;
  }
  // e: on, sentado (altura do assento ou null), fone (o braço direito já está na mão do celular), luz, preso
  update(dt, me, e) {
    const p = this.p; this.pisou = false; p.chao ||= (x, z) => H.pisoY(x, z, this.y) - this.y; if (!e.on) { this.on = p.root.visible = false; return; }
    let dx = me.x - this.x, dz = me.z - this.z, d = Math.hypot(dx, dz); const novo = !this.on || d > 0.6 || Math.abs(me.y - this.y) > 1; this.on = true; this.x = me.x; this.y = me.y; this.z = me.z; if (novo) { dx = dz = d = this.v = 0; this.yaw = me.yaw; }
    this.v += (Math.min(6, d / Math.max(dt, 1e-3)) - this.v) * Math.min(1, dt * 14); const v = this.v, anda = v > 0.3 && !e.sentado, si = Math.sin(me.yaw), co = Math.cos(me.yaw), fr = -(dx * si + dz * co), sd = dx * co - dz * si, re = fr < -0.35 * d;
    // as pernas apontam para onde se anda, o tronco para onde se olha; parado, os pés só acompanham quando o giro é grande
    let alvo = this.yaw; if (e.sentado) alvo = this.yaw = me.yawBase ?? me.yaw; else if (anda && d > 1e-5) alvo = me.yaw - clamp(Math.atan2(re ? -sd : sd, Math.abs(fr)), -0.85, 0.85); else { const f = Math.abs(volta(me.yaw - this.yaw)); if (f > 0.75) this.gira = true; if (f < 0.05) this.gira = false; if (this.gira) alvo = me.yaw; }
    this.yaw += volta(alvo - this.yaw) * Math.min(1, dt * (anda ? 9 : 7)); { const f = volta(me.yaw - this.yaw); if (Math.abs(f) > 1) this.yaw = me.yaw - Math.sign(f); }
    const an = e.sentado ? 'sit' : me.crouch ? 'crouch' : anda ? (me.run ? 'run' : 'walk') : 'idle'; p.torce = clamp(volta(me.yaw - this.yaw), -1, 1); p.pitch = clamp(me.pitch, -1.2, 0.7); p.debruca = e.debruca || 0; p.assento = e.sentado || 0.45; p.curva = -0.2; /* celular na direita: a lanterna vai na esquerda, a não ser que ela esteja ocupada */ const usaE = e.cata || e.maos?.k > 0.002 || [e.mao, e.mao2].some((m) => m?.k > 0.002 && m.n === 'L'); p.o.lanterna = e.luz && !(e.fone && usaE) ? 1 : 0; p.lanternaNa(p.o.lanterna && e.fone); p.torch.visible = !!p.o.lanterna; p.lens.visible = (e.brilho ?? 1) > 0.05; p.lens.material.color.set(0xfff0d0).multiplyScalar(Math.min(1, 0.25 + (e.brilho ?? 1))); p.speed = v; p.volta = re;
    if (anda) p.step((re ? -1 : 1) * d * p.ritmo(v, me.run)); else p.pisou = false; (p.mundo ||= {}).x = me.x + Math.sin(this.yaw) * this.off; p.mundo.y = me.y; p.mundo.z = me.z + Math.cos(this.yaw) * this.off; p.mundo.yaw = this.yaw + PI; p.root.rotation.set(0, 0, 0); p.pose(an, dt, novo); this.pisou = anda && p.pisou; p.j.elR.scale.setScalar(e.fone ? 0.001 : 1);
    // o pescoço fica logo atrás dos olhos, em qualquer pose
    p.root.position.set(0, 0, 0); p.root.rotation.set(0, 0, 0); p.root.updateMatrixWorld(true); _n.setFromMatrixPosition(p.j.neck.matrixWorld); this.off += (_n.z + A.tras - (e.frente || 0) - this.off) * (novo ? 1 : Math.min(1, dt * 10)); this.pesc = _n.y; this.fase = p.phase;
    p.root.rotation.y = this.yaw + PI; p.root.position.set(me.x + Math.sin(this.yaw) * this.off, me.y - (me.crouch ? Math.max(0, H.EYE_CROUCH - me.eye) : 0), me.z + Math.cos(this.yaw) * this.off); p.root.visible = true;
    if (p.esq && p.o.lanterna) { p.root.updateMatrixWorld(true); this.ilumina(dt, me); } else this.sobeE = 0;
    if (e.maos?.k > 0.002) { p.root.updateMatrixWorld(true); for (const [n, q] of [['L', 'E'], ['R', 'D']]) { const a = e.maos.p(q, _n); if (!a) continue; this.agarra(n, a, e.maos.k); if (e.maos.giro) { p.j['ha' + n].rotation.y += e.maos.giro; } } }
    for (const m of [e.mao, e.mao2]) if (m?.k > 0.002) { p.root.updateMatrixWorld(true); if (m.cabo) this.agarra(m.n, m.p, m.k); else p.alcanca(m.n, m.p, m.k); if (m.pinca) this.pinca(m); }
    if (e.cata) { p.root.updateMatrixWorld(true); e.cata(); }
  }
}

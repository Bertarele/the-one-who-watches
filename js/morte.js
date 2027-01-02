// A morte, pelos olhos de Ethan: Ashley o derruba de costas, sobe em cima dele e esfaqueia dali. Ele tenta segurar o braço dela e perde a força.
// É o acordar ao contrário: a vista começa limpa e, a cada facada, embaça, as pálpebras pesam e tudo fica preto.
import * as THREE from 'three';
import * as H from '../shared/house.js';
import { partitura } from './corpo3.js';

const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), S = (k) => ((k = clamp(k, 0, 1)), k * k * (3 - 2 * k));
const em = (L, t) => { let i = 0; while (i < L.length - 2 && t > L[i + 1][0]) i++; return L[i][1] + (L[i + 1][1] - L[i][1]) * S((t - L[i][0]) / (L[i + 1][0] - L[i][0])); };
// segundos contados da queda: quando as costas batem no chão, quando ela senta em cima dele, cada facada, e quando não se vê mais nada
const BATE = 0.5, SENTA = 0.98, GOLPES = [1.55, 2.15, 2.75, 3.4, 4.1], PRETO = 5.1;
// [segundo, valor]. ABRE: quanto o olho está aberto. TURVA: quanto a imagem está embaçada. Os mesmos efeitos do começo do jogo, de trás para a frente
const ABRE = [[0, 1], [1.55, 1], [1.63, 0.3], [1.85, 1], [2.15, 1], [2.23, 0.12], [2.5, 0.9], [2.75, 0.86], [2.84, 0], [2.95, 0], [3.2, 0.7], [3.4, 0.66], [3.5, 0], [3.68, 0], [3.95, 0.48], [4.1, 0.46], [4.2, 0.08], [4.5, 0.3], [PRETO - 0.1, 0]], TURVA = [[0, 0], [1.55, 0], [1.75, 0.34], [2.1, 0.22], [2.35, 0.52], [2.7, 0.44], [2.95, 0.72], [3.35, 0.68], [3.6, 0.88], [4.05, 0.86], [4.3, 1], [PRETO, 1]];

// O corpo dela, com o quadril dele em (0, 0) e a cabeça dele para +z. Mesmas letras de cama.js. Cada facada sai do quadril: ela ergue o corpo e cai com ele
const MONTA = (() => {
  const C = {
    yaw: [[0, 0]], P: [[0, 0, 0.87, -0.1], [0.34, 0, 0.87, -0.05], [0.62, 0, 0.73, -0.02], [0.92, 0, 0.45, 0], [SENTA, 0, 0.42, 0.01]], u: [[0, 0, 1, 0.05], [0.62, 0, 0.94, 0.3], [SENTA, 0, 0.98, 0.16]], f: [[0, 0, 0, 1]], u2: [[0, 0, 1, 0.2], [0.5, 0, 0.9, 0.42], [SENTA, 0, 0.93, 0.36]], f2: [[0, 0, -0.1, 1], [SENTA, 0, -0.25, 1]],
    u3: [[0, 0, 0.95, 0.3], [0.6, 0, 0.72, 0.7], [PRETO, 0, 0.6, 0.8]], f3: [[0, 0, -0.35, 1], [0.6, 0, -0.75, 0.72], [PRETO, 0, -0.84, 0.54]],
    mL: [[0, 0.15, 1.14, 0.4], [0.16, 0.15, 1.2, 0.52], [0.6, 0.26, 0.9, 0.3], [SENTA, 0.13, 0.42, 0.36], [1.15, 0.12, 0.34, 0.37], [PRETO, 0.12, 0.33, 0.38]], mR: [[0, -0.15, 1.14, 0.4], [0.16, -0.15, 1.2, 0.52], [0.6, -0.34, 1.0, 0.16], [SENTA, -0.34, 1.1, 0.04]],
    eL: [[0, 0.8, -0.5, -0.2], [PRETO, 0.9, -0.1, -0.4]], eR: [[0, -0.8, -0.5, -0.2], [SENTA, -1, -0.15, -0.2], [PRETO, -1, 0.1, -0.1]], oL: [[0, 0, 1, 0.2, 0, 0, 1], [0.5, 0.1, 0.2, 1, 0, -1, 0.3], [PRETO, 0.1, -0.05, 1, 0, -1, 0]], oR: [[0, 0, 1, 0.2, 0, 0, 1]], wL: [[0, 0.8], [0.4, 0.2], [SENTA, 1], [PRETO, 1]], wR: [[0, 0.8], [0.3, 0]], gL: [[0, 0.1], [SENTA, 0.3], [PRETO, 0.42]], gR: [[0, 1]],
    pL: [[0, 0.2, 0.1, -0.04], [0.3, 0.23, 0.1, -0.02], [0.62, 0.24, 0.17, -0.14], [0.92, 0.22, 0.09, -0.35]], pR: [[0, -0.12, 0.1, -0.3], [0.16, -0.18, 0.2, -0.16], [0.36, -0.23, 0.1, -0.03], [0.66, -0.24, 0.17, -0.15], [0.94, -0.22, 0.09, -0.35]], jL: [[0, 0.2, 0, 1], [0.92, 0.42, -0.35, 1]], jR: [[0, -0.2, 0, 1], [0.92, -0.42, -0.35, 1]], tL: [[0, 0.1, 0, 1], [0.4, 0.1, -0.2, 1]], tR: [[0, -0.1, 0, 1], [0.4, -0.1, -0.2, 1]], kL: [[0, 1], [0.4, 1], [0.7, 0]], kR: [[0, 1], [0.4, 1], [0.7, 0]],
  };
  GOLPES.forEach((t, i) => { const a = t - 0.21, z = i % 2 ? 0.04 : 0, x = i % 2 ? 0.05 : -0.04; C.P.push([a, 0, 0.52, -0.02], [t, 0, 0.43, 0.05], [t + 0.13, 0, 0.43, 0.05]); C.u.push([a, 0, 1, -0.02], [t, 0, 0.92, 0.38], [t + 0.13, 0, 0.92, 0.38]); C.u2.push([a, 0.07, 1, -0.05], [t, -0.04, 0.8, 0.6], [t + 0.13, -0.04, 0.8, 0.6]); C.f2.push([a, -0.32, 0.02, 1], [t, 0.24, -0.5, 0.9], [t + 0.13, 0.22, -0.5, 0.9]); C.mR.push([a, -0.25, 1.44, 0], [t, x, 0.47, 0.3 + z], [t + 0.07, x, 0.43, 0.3 + z], [t + 0.16, x, 0.45, 0.3 + z]); });
  // por fim ela se debruça para ver de perto
  C.P.push([PRETO - 0.2, 0, 0.44, 0.09]); C.u.push([PRETO - 0.2, 0, 0.84, 0.54]); C.u2.push([PRETO - 0.2, 0.05, 0.66, 0.75]); C.f2.push([PRETO - 0.2, 0.05, -0.75, 0.66]); C.mR.push([PRETO - 0.2, -0.2, 0.42, 0.36]); return C;
})();

const _c = new THREE.Vector3(), _d = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);

export const MORTE = {
  // onde cabe um corpo deitado: o quadril e para onde vão os pés. (fx, fz) é a direção preferida, a dela. rente: a cabeça já está no chão, em (x, z)
  ondeCai(x, z, y, fx, fz, rente) {
    const ab = this.world.isOpen, y0 = Math.atan2(fx, fz), livre = (px, pz, r) => { const [qx, qz] = H.collide(px, pz, y, r, ab); return Math.hypot(qx - px, qz - pz) < 0.02 && Math.abs(H.groundY(px, pz, y) - y) < 0.12; }, ve = (px, pz) => H.los({ x, y, z }, { x: px, y, z: pz }, ab); let melhor = null;
    for (let i = 0; i < 25; i++) { const a = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (PI / 12), yw = y0 + a, s = Math.sin(yw), c = Math.cos(yw); for (const k of rente ? [0.66] : [-0.35, -0.15, 0.05, 0.25, 0.45, 0.65]) { const X = x + s * k, Z = z + c * k; let custo = Math.abs(a) * 0.9 + Math.abs(k + 0.15) * (rente ? 0 : 0.7); for (const [d, l, r, p] of [[-0.72, 0, 0.14, 9], [-0.4, 0, 0.18, 7], [0, 0, 0.2, 8], [0, 0.26, 0.08, 3], [0, -0.26, 0.08, 3], [0.42, 0, 0.12, 1.4], [0.8, 0, 0.08, 0.8]]) { const px = X + s * d + c * l, pz = Z + c * d - s * l; if (!livre(px, pz, r)) custo += p; } if (!ve(X, Z) || !ve(X - s * 0.7, Z - c * 0.7)) custo += 12; if (!melhor || custo < melhor.custo) melhor = { x: X, z: Z, yaw: yw, custo }; } }
    return melhor;
  },
  // começa a queda. e: o esconderijo de onde ela o arrancou, com ele já no chão
  cai(M, a, e) {
    const { me, audio, fx, cam } = this, r = a.p.root, y = e ? e.l * 3 : me.y; let L; if (e) { const l = Math.hypot(e.ex - e.x, e.ez - e.z) || 1, ox = (e.ex - e.x) / l, oz = (e.ez - e.z) / l; L = this.ondeCai(e.ex - ox * 0.12, e.ez - oz * 0.12, y, ox, oz, 1); } else { const dx = r.position.x - me.x, dz = r.position.z - me.z, d = Math.hypot(dx, dz); L = d > 0.05 ? this.ondeCai(me.x, me.z, y, dx / d, dz / d) : this.ondeCai(me.x, me.z, y, -Math.sin(me.yaw), -Math.cos(me.yaw)); }
    const x0 = e ? L.x : me.x, z0 = e ? L.z : me.z, yw0 = e ? L.yaw : me.yaw + PI, gira = Math.atan2(Math.sin(L.yaw - yw0), Math.cos(L.yaw - yw0)); me.y = y; me.pitch = 0; me.crouch = false; this.forca = null; this.olhos = null;
    me.cama = { t: 0, k: 1, luz: false, linhas: { fim: 99, sobe: 98, em: (t) => { const k = e ? 1 : S(t / 0.55); return { id: 'cai', s: e ? 1.72 : 0.5 + 1.22 * clamp(t / 0.66, 0, 1), x: x0 + (L.x - x0) * k, z: z0 + (L.z - z0) * k, yaw: yw0 + gira * S(t / 0.3), tranco: e ? 0 : 0.42 * S(t / 0.07) * (1 - S((t - 0.12) / 0.3)) }; } } };
    M.chao = { s: e ? 0.3 : 0, e, L, y, de: [r.position.x, r.position.y, r.position.z, r.rotation.y], cam: cam.position.clone(), q: cam.quaternion.clone(), t: 0, n: 0, bate: e ? 1 : 0, tranco: 0 }; M.T ||= partitura(MONTA); M.luz ||= this.lampada(L.x, y + 1.3, L.z, 3, [0.86, 0.9, 1], 0.8); a.p.crava = true; a.p.segura('faca'); M.luz.de = [M.luz.x, M.luz.y, M.luz.z]; if (!e) { audio.play('empurrao', { vol: 1 }); fx.shake(0.9); }
  },
  // um quadro da cena: ela, o corpo dele e a câmera, nesta ordem
  noChao(M, a, dt) {
    const c = M.chao, { me, audio, fx, cam } = this, { L, y } = c, p = a.p, r = p.root, b = me.cama; c.s += dt; c.t += dt; const s = c.s, yw = L.yaw + PI, sn = Math.sin(yw), cs = Math.cos(yw), d = M.T(Math.min(s, PRETO)), vai = S((c.t - (c.e ? 0 : 0.2)) / 0.6);
    // ela
    const wx = L.x + d.P[0] * cs + d.P[2] * sn, wz = L.z - d.P[0] * sn + d.P[2] * cs, gira = Math.atan2(Math.sin(yw - c.de[3]), Math.cos(yw - c.de[3])), perto = GOLPES.find((g) => s > g - 0.24 && s < g + 0.2); p.cama = d; p.speed = 0; p.setFace(s < 0.8 || perto ? 'grito' : 'riso'); r.rotation.set(0, 0, 0); p.pose('cama', dt, false); p.pega('faca'); r.position.set(c.de[0] + (wx - c.de[0]) * vai, c.de[1] + (y - c.de[1]) * vai, c.de[2] + (wz - c.de[2]) * vai); r.rotation.y = c.de[3] + gira * vai; r.visible = true; r.updateMatrixWorld(true); a.x = r.position.x; a.y = y; a.z = r.position.z;
    // ele: cai de costas e fica. As mãos dele buscam o braço da faca e o ombro dela, e vão soltando
    const eu = this.api.corpo(), pulso = S((s - 0.85) / 0.35), forca = S((c.t - (c.e ? 0.28 : 0)) / (c.e ? 0.3 : 0.16)) * (1 - 0.35 * S((s - GOLPES[1]) / 0.3)) * (1 - S((s - GOLPES[2] - 0.05) / 0.6)); b.t = c.t; if (eu) { eu.naCama(dt, me, b); if (forca > 0.01) { p.j.haR.getWorldPosition(_c); _c.y -= 0.05; p.j.shR.getWorldPosition(_d); _d.y -= 0.08; _c.lerpVectors(_d, _c, pulso); eu.p.alcanca('L', _c, forca, [0.5, -0.6, 0.3], { dedos: 0.75 }); p.j.shL.getWorldPosition(_d); _d.y -= 0.1; eu.p.alcanca('R', _d, forca * 0.95, [0.7, -0.6, 0.2], { dedos: 0.3 }); eu.p.root.updateMatrixWorld(true); } if (c.e && c.t < 0.26) eu.p.root.visible = false; /* a câmera ainda está chegando na cabeça dele */ }
    // os sons, no tempo de cada coisa
    if (!c.bate && s >= BATE) { c.bate = 1; audio.play('fall', { vol: 1.6 }); audio.play('arfada', { vol: 1.1, delay: 0.1 }); fx.shake(1.8); fx.hit(0.3); } if (!c.sentou && s >= SENTA - 0.05) { c.sentou = 1; this.sfx('pano', L.x, y + 0.4, L.z, 0.9, { livre: 1 }); audio.play('impacto', { vol: 0.55 }); fx.shake(0.8); audio.play('puxafaca', { vol: 0.8, delay: 0.12 }); }
    if (c.n < GOLPES.length && s >= GOLPES[c.n]) { const k = 1 - c.n * 0.13; audio.play('facada', { vol: 1.05 * k }); fx.hit(0.65 * k); fx.shake(1.1 * k); c.tranco = 1; if (c.n < 3) audio.play(c.n % 2 ? 'arfada' : 'ofego', { vol: 0.7 - c.n * 0.15, delay: 0.06, rate: 0.94 }); audio.dip([0.8, 0.6, 0.42, 0.28, 0.16][c.n], 0.25); c.n++; if (c.n === 4) this.sfx('gargalhada', a.x, y + 1, a.z, 0.5, { ref: 2, livre: 1, rate: 0.92 }); }
    if (c.n && (c.peito = (c.peito ?? 0.2) - dt) <= 0) { c.peito = 0.5 + 0.13 * c.n; audio.play('heart', { vol: 1.3 - 0.12 * c.n }); }
    // os olhos dele: no rosto dela; no fim a cabeça pende e a vista escorrega
    c.tranco *= Math.exp(-dt * 7); const fraco = S((s - GOLPES[2]) / 2.1), e0 = b.olho || cam.position, k = S(c.t / (c.e ? 0.4 : 0.22)); p.cara.getWorldPosition(_c); _d.copy(e0); _d.y = Math.max(_d.y - 0.05 * fraco, y + 0.17); { /* na queda a cabeça vai na frente dos braços */ const g = c.e ? 0 : S((c.t - 0.2) / 0.2) * (1 - S((c.t - 0.62) / 0.3)); _d.x += sn * 0.13 * g; _d.z += cs * 0.13 * g; _d.y += 0.03 * g; } cam.position.lerpVectors(c.cam, _d, k);
    _c.y -= 0.03; _c.x += cs * 0.05 * fraco; _c.z -= sn * 0.05 * fraco; _m.lookAt(cam.position, _c, Y); _q.setFromRotationMatrix(_m); c.mira ||= c.q.clone(); c.mira.slerp(_q, 1 - Math.exp(-dt * (c.t < 0.5 ? 13 : 9))); cam.quaternion.copy(c.mira); cam.rotateZ(0.1 * k + 0.34 * fraco + 0.07 * c.tranco * (c.n % 2 ? 1 : -1)); cam.rotateX(-0.06 * c.tranco); cam.updateMatrixWorld(true); p.look(cam.position);
    { /* caindo, as mãos dele passam rente à câmera: a luz só volta com ele no chão */ const q = M.luz, w = c.e ? S(c.t / 0.45) : 1, v = [L.x - cs * 0.3 + sn * 0.85, y + 0.62, L.z + sn * 0.3 + cs * 0.85]; ['x', 'y', 'z'].forEach((n, i) => { q[n] = q.de[i] + (v[i] - q.de[i]) * w; }); q.cur = c.e ? 0.9 - 0.15 * w : 0.75 * S((c.t - 0.5) / 0.4); this.rosto = c.e ? 0.4 : 0.4 - 0.33 * S(c.t / 0.2) * (1 - S((c.t - 0.55) / 0.3)); } this.olhos = { fecha: 1 - em(ABRE, s), turva: em(TURVA, s) };
    return s >= PRETO;
  },
};

// Corpo inteiro por pontos de apoio. Cada parte (quadril, peito, cabeça, mãos, pés) tem a sua própria linha do tempo no mundo;
// o resto (coluna, ombros, cotovelos, joelhos, punhos) é calculado para chegar lá. Mão e pé que não mudam de lugar ficam presos onde tocam.
import * as THREE from 'three';
const V3 = () => new THREE.Vector3(), Q4 = () => new THREE.Quaternion(), M = new THREE.Matrix4(), PI = Math.PI, X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), lim = (v, a, b) => Math.max(a, Math.min(b, v)), acos = (v) => Math.acos(lim(v, -1, 1));

// uma linha do tempo: [[segundo, valores...], ...] vira f(t, saida), contínua e sem passar do ponto
function canal(l) {
  const n = l[0].length - 1, N = l.length, h = [], m = l.map(() => new Float64Array(n)); for (let i = 0; i < N - 1; i++) h.push(l[i + 1][0] - l[i][0]);
  for (let i = 1; i < N - 1; i++) for (let k = 0; k < n; k++) { const a = (l[i][k + 1] - l[i - 1][k + 1]) / h[i - 1], b = (l[i + 1][k + 1] - l[i][k + 1]) / h[i]; if (a * b > 0) { const p = 2 * h[i] + h[i - 1], q = h[i] + 2 * h[i - 1]; m[i][k] = (p + q) / (p / a + q / b); } }
  return (t, o) => { let i = 0; while (i < N - 2 && t > l[i + 1][0]) i++; if (N === 1) { for (let k = 0; k < n; k++) o[k] = l[0][k + 1]; return; } const H = h[i], s = lim((t - l[i][0]) / H, 0, 1), s2 = s * s, s3 = s2 * s; for (let k = 0; k < n; k++) o[k] = (2 * s3 - 3 * s2 + 1) * l[i][k + 1] + (s3 - 2 * s2 + s) * H * m[i][k] + (3 * s2 - 2 * s3) * l[i + 1][k + 1] + (s3 - s2) * H * m[i + 1][k]; };
}
export function partitura(C) { const F = {}, d = { corpo3: 1 }; for (const k in C) { F[k] = canal(C[k]); d[k] = new Float64Array(C[k][0].length - 1); } return (t) => { for (const k in F) F[k](t, d[k]); d.t = t; return d; }; }

const a = V3(), b = V3(), c = V3(), T = V3(), U = V3(), W = V3(), S = V3(), q0 = Q4(), q1 = Q4(), q2 = Q4();
// giro de quem tem "para cima" = u (manda) e "para a frente" = f
const base = (o, ux, uy, uz, fx, fy, fz) => { b.set(ux, uy, uz).normalize(); c.set(fx, fy, fz).addScaledVector(b, -(fx * b.x + fy * b.y + fz * b.z)).normalize(); a.crossVectors(b, c); return o.setFromRotationMatrix(M.makeBasis(a, b, c)); };
const parte = (o, q, k) => o.identity().slerp(q, k);

// põe o corpo p (Person) na pose d. r = respiração (-1 a 1)
export function articula(p, d, r, raizYaw) {
  const J = p.j, R = Q4().setFromAxisAngle(Y, raizYaw), Ri = R.clone().invert(), Qp = base(Q4(), ...d.u, ...d.f), Qc = base(Q4(), d.u2[0], d.u2[1], d.u2[2], d.f2[0], d.f2[1] + r * 0.02, d.f2[2]), Qh = base(Q4(), ...d.u3, ...d.f3), pos = V3().set(d.P[0], d.P[1], d.P[2]);
  J.hips.position.set(0, d.P[1], 0); p.hy = d.P[1]; J.hips.quaternion.copy(Ri).multiply(Qp);
  // a coluna divide o que falta entre o quadril e o peito; pescoço e cabeça, entre o peito e o olhar
  const D = Qp.clone().invert().multiply(Qc); if (D.w < 0) D.set(-D.x, -D.y, -D.z, -D.w); const qs = parte(Q4(), D, 0.34), qc = parte(Q4(), D, 0.38), qb = qs.clone().multiply(qc).invert().multiply(D), Qs = Qp.clone().multiply(qs), Qk = Qs.clone().multiply(qc), Qb = Qk.clone().multiply(qb);
  J.spine.quaternion.copy(qs); J.chest.quaternion.copy(qc); J.busto.quaternion.copy(qb); const E = Qb.clone().invert().multiply(Qh); if (E.w < 0) E.set(-E.x, -E.y, -E.z, -E.w); const ang = 2 * acos(E.w); if (ang > 1.45) E.copy(parte(Q4(), E, 1.45 / ang)); parte(J.neck.quaternion, E, 0.45); J.head.quaternion.copy(J.neck.quaternion).invert().multiply(E);
  const B = pos.clone().add(a.copy(J.spine.position).applyQuaternion(Qp)).add(a.copy(J.chest.position).applyQuaternion(Qs)).add(a.copy(J.busto.position).applyQuaternion(Qk));
  for (const [n, k] of [['L', 1], ['R', -1]]) {
    // braço: a clavícula sobe junto quando a mão passa do ombro
    const m = d['m' + n], e = d['e' + n], w = d['w' + n][0], o = d['o' + n], L1 = -J['el' + n].position.y, L2 = -J['ha' + n].position.y; W.set(m[0], m[1], m[2]); S.copy(J['cl' + n].position).add(J['sh' + n].position).applyQuaternion(Qb).add(B); T.copy(W).sub(S).normalize().applyQuaternion(q0.copy(Qb).invert()); const sobe = lim((T.y + 0.35) / 1.3, 0, 1) ** 1.5 * 0.5 + r * 0.012, frente = lim(T.z, -0.6, 1) * 0.16; J['cl' + n].quaternion.setFromAxisAngle(Z, k * sobe).premultiply(q0.setFromAxisAngle(Y, -k * frente));
    const Qcl = Q4().copy(Qb).multiply(J['cl' + n].quaternion); S.copy(J['sh' + n].position).applyQuaternion(Qcl).add(a.copy(J['cl' + n].position).applyQuaternion(Qb)).add(B); T.copy(W).sub(S); const D1 = lim(T.length(), 0.1, (L1 + L2) * 0.996); T.normalize(); U.set(e[0], e[1], e[2]); U.addScaledVector(T, -U.dot(T)).normalize();
    const al = acos((L1 * L1 + D1 * D1 - L2 * L2) / (2 * L1 * D1)), fl = PI - acos((L1 * L1 + L2 * L2 - D1 * D1) / (2 * L1 * L2)), u = V3().copy(T).multiplyScalar(Math.cos(al)).addScaledVector(U, Math.sin(al)), y = u.clone().negate(), z = T.clone().addScaledVector(u, -T.dot(u)).normalize(), x = V3().crossVectors(y, z), Qu = Q4().setFromRotationMatrix(M.makeBasis(x, y, z)), Qf = Qu.clone().multiply(q1.setFromAxisAngle(X, -fl));
    J['sh' + n].quaternion.copy(Qcl).invert().multiply(Qu); J['el' + n].quaternion.setFromAxisAngle(X, -fl); J['ha' + n].quaternion.identity();
    if (w > 0.001) { // mão pousada: o que gira em torno do antebraço fica metade no antebraço, metade no punho
      b.set(-o[0], -o[1], -o[2]).normalize(); a.set(-k * o[3], -k * o[4], -k * o[5]); a.addScaledVector(b, -a.dot(b)).normalize(); c.crossVectors(a, b); q2.setFromRotationMatrix(M.makeBasis(a, b, c)); q0.copy(Qf).invert().multiply(q2); if (q0.w < 0) q0.set(-q0.x, -q0.y, -q0.z, -q0.w); const tw = lim(2 * Math.atan2(q0.y, q0.w), -2.4, 2.4) * 0.55 * w; q1.setFromAxisAngle(Y, tw); J['el' + n].quaternion.multiply(q1); q0.premultiply(q1.invert()); J['ha' + n].quaternion.slerp(q0, w);
    }
    p.mao(d['g' + n][0], n);
    // perna: três voltas para acertar o tornozelo, porque o joelho fica um pouco atrás da linha do osso
    const A = d['p' + n], g = d['j' + n], tn = d['t' + n], kp = d['k' + n][0], th = J['th' + n], kn = J['kn' + n], ft = J['ft' + n], H1 = kn.position.length(), H2 = ft.position.length(), Hq = V3().copy(th.position).applyQuaternion(Qp).add(pos), alvo = V3().set(A[0], A[1], A[2]), Qt = Q4(), Qn = Q4();
    for (let i = 0; i < 3; i++) {
      T.copy(alvo).sub(Hq); const D2 = lim(T.length(), 0.14, (H1 + H2) * 0.9985); T.normalize(); U.set(g[0], g[1], g[2]); U.addScaledVector(T, -U.dot(T)).normalize(); const be = acos((H1 * H1 + D2 * D2 - H2 * H2) / (2 * H1 * D2)), fj = PI - acos((H1 * H1 + H2 * H2 - D2 * D2) / (2 * H1 * H2)), v = V3().copy(T).multiplyScalar(Math.cos(be)).addScaledVector(U, Math.sin(be)); b.copy(v).negate(); c.copy(U).multiplyScalar(Math.cos(be)).addScaledVector(T, -Math.sin(be)); a.crossVectors(b, c); Qt.setFromRotationMatrix(M.makeBasis(a, b, c)); Qn.copy(Qt).multiply(q1.setFromAxisAngle(X, fj)); kn.quaternion.copy(q1);
      S.copy(kn.position).applyQuaternion(Qt).add(Hq).add(a.copy(ft.position).applyQuaternion(Qn)); alvo.add(a.set(A[0], A[1], A[2]).sub(S));
    }
    th.quaternion.copy(Qp).invert().multiply(Qt); q2.copy(Qn).multiply(q1.setFromAxisAngle(X, 0.42)); if (kp > 0.001) { c.set(tn[0], tn[1], tn[2]).normalize(); b.set(0, 1, 0).addScaledVector(c, -c.y).normalize(); a.crossVectors(b, c); q0.setFromRotationMatrix(M.makeBasis(a, b, c)); q2.slerp(q0, kp); } ft.quaternion.copy(Qn).invert().multiply(q2); if (J['de' + n]) J['de' + n].quaternion.setFromAxisAngle(X, kp * Math.min(0, tn[1]) * 0.9);
  }
  // quem vier depois (parada, andando) parte daqui, sem salto
  for (const n in p.eu) if (/^(hips|spine|chest|busto|neck|head|cl|sh|el|ha|th|kn|ft)/.test(n)) p.eu[n].setFromQuaternion(J[n].quaternion, 'XYZ');
}

// Virar parada, sem passinhos: os olhos e a cabeça vão primeiro, depois o peito, e o corpo gira sobre um pé enquanto o outro dá a volta de uma vez.
// segura = quanto tempo fica só olhando por cima do ombro antes de o corpo ir. fone = a mão direita leva o celular na frente
// alto e pes: a altura da bacia e o lugar dos pés agora. Ela vira dali, sem subir nem escorregar
export function meiaVolta(x, z, de, para, hq, { segura = 0, fone = 0, alto, pes } = {}) {
  const G = Math.atan2(Math.sin(para - de), Math.cos(para - de)), s = Math.sign(G) || 1, g = Math.abs(G), S = (u, v, t) => { const k = lim((t - u) / (v - u), 0, 1); return k * k * k * (k * (k * 6 - 15) + 10); }, H0 = alto ?? hq * 0.985, cab = Math.min(g, 1.42), pt = Math.min(g * 0.24, 0.42), t1 = 0.62 + 0.25 * lim(g / 2, 0, 1), t2 = t1 + segura, dur = 0.62 + 0.42 * lim(g / PI, 0, 1), fim = t2 + dur + 0.3;
  // rx, rz: gira no chão um ponto dito em (esquerda, frente) de quem olha para a. O pé do lado para onde ela vira é o eixo
  const rx = (l, f, q) => l * Math.cos(q) + f * Math.sin(q), rz = (l, f, q) => -l * Math.sin(q) + f * Math.cos(q), px = x + rx(s * 0.1, -0.03, de), pz = z + rz(s * 0.1, -0.03, de), fx = px - rx(s * 0.1, -0.03, de + G), fz = pz - rz(s * 0.1, -0.03, de + G), d = { corpo3: 1, P: [0, 0, 0], u: [0, 1, 0], f: [0, 0, 1], u2: [0, 1, 0], f2: [0, 0, 1], u3: [0, 1, 0], f3: [0, 0, 1], yaw: [de] }, E = s > 0 ? 'L' : 'R', O = s > 0 ? 'R' : 'L'; for (const n of ['L', 'R']) Object.assign(d, { ['m' + n]: [0, 0, 0], ['e' + n]: [0, 0, 0], ['o' + n]: [0, -1, 0, 0, 0, 1], ['w' + n]: [0], ['g' + n]: [n === 'R' && fone ? 0.45 : 0.22], ['p' + n]: [0, 0, 0], ['j' + n]: [0, 0, 1], ['t' + n]: [0, 0, 1], ['k' + n]: [1] });
  // onde cada pé está de verdade, em relação ao lugar previsto
  const dE = pes ? [pes[E][0] - px, pes[E][1] - pz] : [0, 0], dO = pes ? [pes[O][0] - px - rx(-s * 0.2, 0, de), pes[O][1] - pz - rz(-s * 0.2, 0, de)] : [0, 0];
  const T = (t) => {
    const qd = de + s * (pt * 0.25 * S(0.3, t1, t) + (g - pt * 0.25) * S(t2 + 0.05, t2 + dur, t)), qp = de + s * (pt * S(0.18, t1, t) + (g - pt) * S(t2, t2 + dur * 0.9, t)), qc = de + s * (cab * S(0, t1 * 0.92, t) + (g - cab) * S(t2 - 0.05, t2 + dur * 0.72, t)), qe = de + s * g * S(t2 + dur * 0.16, t2 + dur + 0.12, t), kv = S(t2 + dur * 0.1, t2 + dur * 0.98, t), qo = de + s * g * kv, passo = Math.sin(PI * kv), F = (o, q, y = 0) => { o[0] = Math.sin(q); o[1] = y; o[2] = Math.cos(q); };
    // o peso vai para o pé de apoio antes de o outro sair do chão
    /* parada ela também vive: o peso balança de um pé para o outro, o peito e a cabeça acompanham */ const viva = S(0, 0.8, t), bal = viva * (Math.sin(t * 0.83) * 0.0065 + Math.sin(t * 1.9 + 1) * 0.002), bax = viva * Math.sin(t * 0.61 + 0.7) * 0.004, gir = viva * (Math.sin(t * 0.52 + 2) * 0.016 + Math.sin(t * 1.3) * 0.006); const m = S(t2, t2 + dur, t), peso = Math.sin(PI * m); d.P[0] = x + (fx - x) * m + (px - (x + (fx - x) * m)) * 0.5 * peso; d.P[1] = H0 - 0.006 * peso; d.P[2] = z + (fz - z) * m + (pz - (z + (fz - z) * m)) * 0.5 * peso; d.P[0] += rx(bal, bax, qd); d.P[2] += rz(bal, bax, qd); F(d.f, qd); F(d.f2, qp + gir * 0.5, -0.02); F(d.f3, qc + gir, -0.05 * (1 - m) + bax * 2); d.yaw[0] = qd; const inc = s * 0.05 * S(0, t1, t) * (1 - m); d.u3[0] = rx(-inc, 0, qc); d.u3[2] = rz(-inc, 0, qc);
    const pe = (n, X, Z, q, y, lado) => { const p = d['p' + n], a = 0.03; p[0] = X; p[1] = 0.097 * (hq / 0.9) + y; p[2] = Z; F(d['t' + n], q + (n === 'L' ? 0.14 : -0.14), y ? -0.25 * (y / 0.035) : 0); F(d['j' + n], (q + qd) / 2 + (n === 'L' ? 0.06 : -0.06), 0); void a; void lado; };
    pe(E, px + dE[0], pz + dE[1], qe, 0); pe(O, px + rx(-s * 0.2, 0, qo) + dO[0] * (1 - kv), pz + rz(-s * 0.2, 0, qo) + dO[1] * (1 - kv), qo, 0.035 * passo); d['k' + O][0] = 1; d['k' + E][0] = 1;
    for (const [n, l] of [['L', 1], ['R', -1]]) { const o = d['m' + n], e = d['e' + n], q = qp - s * 0.1 * peso, up = fone && n === 'R'; const L = up ? -0.17 : l * 0.245, f = up ? 0.25 : -0.02 + 0.03 * peso, y = up ? d.P[1] + 0.13 : d.P[1] - 0.055; o[0] = d.P[0] + rx(L, f, q); o[1] = y; o[2] = d.P[2] + rz(L, f, q); e[0] = rx(l * (up ? 0.6 : 0.35), -1, q); e[1] = up ? -0.7 : 0; e[2] = rz(l * (up ? 0.6 : 0.35), -1, q); }
    if (fone) d.ergue = segura ? S(t2 - 0.15, t2 + dur * 0.95, t) : S(0.05, 0.95, t);
    return d;
  };
  T.fim = fim; return T;
}

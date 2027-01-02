// A corrida de quatro: o galope de um cachorro no corpo de uma pessoa.
// O ciclo tem duas batidas e dois voos. As mãos pisam uma logo depois da outra; o corpo se enrola no ar; os pés entram por baixo do peito,
// pisam um depois do outro e empurram até a perna esticar; o corpo se abre inteiro no segundo voo e as mãos alcançam o chão lá na frente.
// O tronco é calculado primeiro e depois cada braço e cada perna dobra para a palma e a ponta do pé ficarem presas no chão enquanto apoiam.
import * as THREE from 'three';
const V3 = THREE.Vector3, Q = THREE.Quaternion, E = THREE.Euler, PI = Math.PI, cos = Math.cos, sin = Math.sin, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), S = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, onda = (f, pico) => cos(2 * PI * (f - pico)), frac = (x) => x - Math.floor(x), volta = (x) => Math.atan2(sin(x), cos(x));
// passo: metade do ciclo em metros (fixo + por m/s). mao e pe: quando cada um toca o chão e por quanto tempo fica, em partes do ciclo; onde toca, contado do ombro e do quadril
export const GALOPE = { passo: [0.45, 0.13], teto: 4.6, mao: { toca: [0, 0.1], apoio: 0.205, frente: 0.215, x: 0.13 }, pe: { toca: [0.43, 0.52], apoio: 0.345, frente: 0.13, x: 0.115 } };
// devagar ela não galopa: engatinha. Mão esquerda com pé direito, sempre três apoios no chão, passos curtos e o corpo baixo balançando de lado
export const RASTRO = { passo: 0.33, mao: { toca: [0, 0.5], apoio: 0.66 }, pe: { toca: [0.55, 1.05], apoio: 0.68 } };
const rastro = (v) => 1 - S((v - 1.35) / 0.75);
export const meioCiclo = (v) => { const k = rastro(v); return (GALOPE.passo[0] + GALOPE.passo[1] * Math.min(GALOPE.teto, v)) * (1 - k) + RASTRO.passo * k; };
const X = new V3(1, 0, 0), a = new V3(), b = new V3(), c = new V3(), t = new V3(), t0 = new V3(), q1 = new Q(), q2 = new Q(), q3 = new Q(), e1 = new E(), quad = new V3(), pos = new V3(), R = { hips: new Q(), spine: new Q(), chest: new Q(), busto: new Q() }, rot = (q, x, y, z) => q.setFromEuler(e1.set(x, y, z));
// dobra um membro de duas partes até a ponta chegar em alvo (no espaço do pai). s: +1 joelho, -1 cotovelo. gira: para que lado a dobra aponta. Devolve [x, z, dobra]
const res = [0, 0, 0];
function dobra(raiz, p1, p2, alvo, s, gira) {
  const L1 = p1.length(), L2 = p2.length(), L = L1 + L2; t0.copy(alvo).sub(raiz); { const d = t0.length(), m = L * 0.965; if (d > m) t0.multiplyScalar((m + L * 0.03 * (1 - Math.exp((m - d) / (L * 0.03)))) / d); } t.copy(t0);
  for (let i = 0; i < 6; i++) {
    const r = clamp(t.length(), Math.abs(L1 - L2) + 0.03, L * 0.9995), k = clamp((r * r - L1 * L1 - L2 * L2) / (2 * L1 * L2), -0.97, 1), f = Math.acos(k), vy = -(L1 + L2 * k), vz = -s * L2 * sin(f), wx = (t.x - vz * sin(gira)) / cos(gira), z = Math.asin(clamp(-wx / vy, -0.95, 0.95)), uy = vy * cos(z), uz = -wx * sin(gira) + vz * cos(gira), x = Math.atan2(t.z, t.y) - Math.atan2(uz, uy);
    res[0] = Math.atan2(sin(x), cos(x)); res[1] = z; res[2] = s * f; rot(q1, res[0], gira, z); a.copy(p2).applyQuaternion(q2.setFromAxisAngle(X, res[2])).add(p1).applyQuaternion(q1); b.copy(t0).sub(a); if (b.lengthSq() < 1e-8) break; t.add(b);
  }
  return res;
}
// a volta pelo ar: sai e chega na velocidade do chão, e a ponta vai além e recua antes de pisar
const voa = (u, ini, fim, r, k0, k1) => { const u2 = u * u, u3 = u2 * u, e = 3 * u2 - 2 * u3; return (1 - e) * fim + e * ini + ((u3 - 2 * u2 + u) * k0 + (u3 - u2) * k1) * r; };

// p: a pessoa (characters.js). o: a pose que ele monta. Escreve os giros de cada junta em o
export function galope(p, o) {
  const J = p.j, v = p.vq || p.vs || 0, f = frac(p.phase / (2 * PI)), ciclo = 2 * meioCiclo(v), m = S((v - 0.3) / 2.6), K = rastro(v), L = (a, b) => a + (b - a) * K, G = K > 0 ? { mao: { toca: GALOPE.mao.toca.map((q, i) => L(q, RASTRO.mao.toca[i])), apoio: L(GALOPE.mao.apoio, RASTRO.mao.apoio), x: GALOPE.mao.x }, pe: { toca: GALOPE.pe.toca.map((q, i) => L(q, RASTRO.pe.toca[i])), apoio: L(GALOPE.pe.apoio, RASTRO.pe.apoio), x: GALOPE.pe.x } } : GALOPE, M = (0.25 + 0.75 * m) * (1 - 0.72 * K), N = K * Math.min(1, v / 0.35);
  // ------------------------------------------------------------ o tronco
  const yh = 0.635 + 0.04 * onda(f, 0.96) * M, ys = 0.497 + 0.058 * onda(f, 0.72) * M, enrola = 0.2 + 0.52 * onda(f, 0.38) * M, incl = PI / 2 + Math.asin(clamp((yh - ys) / 0.445, -0.6, 0.6)), rola = 0.1 * onda(f, 0.72) * M + 0.075 * N * onda(f, 0.3), desvia = 0.06 * onda(f, 0.5) * M + 0.11 * N * onda(f, 0.05);
  const H = incl - enrola * 0.62, sp = enrola * 0.42, ch = enrola * 0.36, bu = enrola * 0.22, T = H + sp + ch + bu; quad.set(0.012 * onda(f, 0.6) * M, yh, 0.07 * onda(f, 0.82) * M);
  o.y = quad.y / p.hq; p.quadZ = quad.z; p.lx = quad.x; o.hips = [H, rola, desvia]; o.spine = [sp, -rola * 0.7, -desvia]; o.chest = [ch, -rola * 0.9, -desvia * 0.7]; o.busto = [bu, -rola * 0.2, 0];
  // a cabeça fica quase parada no ar, apontada para a presa, e só acena um pouco
  const ergue = -1.72 * Math.tanh((T - 0.1) / 1.72 * 1.3); o.neck = [ergue * 0.5, 0, desvia * 0.3]; o.head = [ergue * 0.5, 0.05 * onda(f, 0.2), 0.07 + 0.04 * onda(f, 0.65)];
  rot(R.hips, ...o.hips); R.spine.copy(R.hips).multiply(rot(q3, ...o.spine)); R.chest.copy(R.spine).multiply(rot(q3, ...o.chest)); R.busto.copy(R.chest).multiply(rot(q3, ...o.busto));
  pos.copy(quad).add(a.copy(J.spine.position).applyQuaternion(R.hips)).add(a.copy(J.chest.position).applyQuaternion(R.spine)).add(a.copy(J.busto.position).applyQuaternion(R.chest));
  // ------------------------------------------------------------ as pernas: pisam na ponta do pé
  { const g = G.pe, anda = ciclo * g.apoio, ini = L(GALOPE.pe.frente * (0.35 + 0.65 * m), anda * 0.5), fim = ini - anda; q1.copy(R.hips).invert(); const inv = q1.clone();
    for (let i = 0; i < 2; i++) {
      const n = i ? 'R' : 'L', k = i ? -1 : 1, x = frac(f - g.toca[i] + 1), de = J['de' + n].position; let z, h = 0.014, pe, ponta;
      if (x < g.apoio) { const u = x / g.apoio; z = ini - ciclo * x; pe = 0.55 - 0.2 * sin(PI * Math.min(1, u * 1.5)) * (u < 0.667 ? 1 : 0) + 0.8 * S((u - 0.5) / 0.5); ponta = -Math.min(pe, 0.95); }
      else { const u = (x - g.apoio) / (1 - g.apoio); z = voa(u, ini, fim, -ciclo * (1 - g.apoio), 0.95, 1.0); h += (0.17 * sin(PI * u ** 0.82) ** 1.25) * (M + 0.3 * N); pe = 1.35 + 0.35 * sin(PI * Math.min(1, u * 1.7)) * (u < 0.59 ? 1 : 0) - 0.8 * S((u - 0.35) / 0.65); ponta = -0.95 * (1 - S(u / 0.3)) - 0.55 * S((u - 0.7) / 0.3); }
      // por cima das mãos os pés passam abertos
      const abre = g.x + 0.03 * Math.max(0, onda(f, 0.4)) * M; c.set(k * abre, h, z); q3.setFromAxisAngle(X, pe); c.sub(a.copy(de).applyQuaternion(q3)).sub(quad).applyQuaternion(inv);
      const gira = k * (0.06 + 0.07 * Math.max(0, onda(f, 0.42)) * M), r = dobra(J['th' + n].position, J['kn' + n].position, J['ft' + n].position, c, 1, gira); o['th' + n] = [r[0], gira, r[1]]; o['kn' + n] = [r[2], 0, 0];
      q2.copy(R.hips).multiply(rot(q1, r[0], gira, r[1])).multiply(q1.setFromAxisAngle(X, r[2])).invert().multiply(q3.setFromAxisAngle(X, pe)); e1.setFromQuaternion(q2, 'XYZ'); o['ft' + n] = [clamp(e1.x, -0.75, 1.25), clamp(e1.y, -0.5, 0.5), clamp(e1.z, -0.5, 0.5)]; o['de' + n] = [ponta, 0, 0];
    } }
  // ------------------------------------------------------------ os braços: palma aberta, dedos para a frente, cotovelo para trás
  { const g = G.mao, anda = ciclo * g.apoio, ini = L(GALOPE.mao.frente * (0.35 + 0.65 * m), anda * 0.52), fim = ini - anda;
    for (let i = 0; i < 2; i++) {
      const n = i ? 'R' : 'L', k = i ? -1 : 1, x = frac(f - g.toca[i] + 1); let z, h, mao, peso;
      if (x < g.apoio) { const u = x / g.apoio; z = ini - ciclo * x; mao = 0.95 * S((u - 0.45) / 0.55); h = 0; peso = sin(PI * u); }
      else { const u = (x - g.apoio) / (1 - g.apoio); z = voa(u, ini, fim, -ciclo * (1 - g.apoio), 0.6, 1.25); h = 0.16 * sin(PI * u ** 0.8) ** 1.2 * (M + 0.38 * N); mao = 0.95 + 0.5 * sin(PI * Math.min(1, u * 2)) * (u < 0.5 ? 1 : 0) - 1.05 * S((u - 0.3) / 0.6) + 0.1 * S((u - 0.9) / 0.1); peso = 0; }
      // a escápula: vai com a mão para a frente e sobe quando o peso cai em cima dela
      const alc = clamp(z / 0.25, -1, 1); o['cl' + n] = [0, k * 0.3 * peso, k * (0.1 + 0.22 * alc)]; q3.copy(R.busto); const cl = a.copy(J['cl' + n].position).applyQuaternion(q3).add(pos).clone(); q3.multiply(rot(q1, ...o['cl' + n])); const inv = q3.clone().invert(), ombroZ = 0.4;
      c.set(k * g.x, 0.034 + h + 0.085 * sin(mao), ombroZ + z - 0.085 * cos(mao)).sub(cl).applyQuaternion(inv); const gira = -k * 0.4, r = dobra(J['sh' + n].position, J['el' + n].position, J['ha' + n].position, c, -1, gira); o['sh' + n] = [r[0], gira, r[1]]; q3.multiply(rot(q1, r[0], gira, r[1])).multiply(q1.setFromAxisAngle(X, r[2]));
      // a palma no chão com os dedos para a frente: o antebraço torce o que for preciso e o punho dobra o resto
      q2.setFromAxisAngle(X, mao).multiply(rot(q1, 0, -k * PI / 2, 0)).multiply(rot(q1, 0, 0, k * PI / 2)); q3.invert().multiply(q2); const tw = k * clamp(k * volta(2 * Math.atan2(q3.y, q3.w)), -2.2, -0.5); q3.premultiply(rot(q1, 0, -tw, 0)); e1.setFromQuaternion(q3, 'XYZ'); o['el' + n] = [r[2], tw, 0]; o['ha' + n] = [clamp(e1.x, -0.5, 0.5), clamp(e1.y, -0.3, 0.3), k * clamp(k * e1.z, -0.6, 1.45)];
    } }
  return f;
}

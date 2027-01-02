// Movimentos gravados com gente de verdade (Microsoft Rocketbox, MIT) no corpo da Ashley e do Ethan.
// Os ciclos de andar e correr se misturam pela velocidade; os gestos entram e saem sem salto; e o pé que pisou fica preso no chão.
// Dados em modelos/movimentos.bin, feitos por tools/movimentos.mjs. Quem chama é Person.pose, em characters.js.
// As quedas, os golpes e o resto que se toca inteiro vêm do Mixamo: modelos/mixamo.bin, feito por tools/mixamo.mjs. A pose é 'mx' e quem diz qual é p.mx = { id, de, vel, t }
import * as THREE from 'three';

const Q = THREE.Quaternion, V3 = THREE.Vector3, PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, volta = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const D = {};
const baixa = (n) => Promise.all([fetch(`modelos/${n}.json`).then((r) => r.json()), fetch(`modelos/${n}.bin`).then((r) => r.arrayBuffer())]);
export const movimentos = Promise.all([baixa('movimentos'), baixa('mixamo')]).then((A) => { for (const [J, bin] of A)
  for (const [nome, m] of Object.entries(J)) { const nb = m.corpo.length, nd = m.dedos.length, f = (c) => ({ ...c, q: new Int16Array(bin, c.q, c.n * nb * 3), d: new Int16Array(bin, c.d, Math.ceil(c.n / c.pd) * nd * 3), h: new Int16Array(bin, c.h, c.n * 3), pe: new Uint8Array(bin, c.pe, c.n * 2), r: c.r === undefined ? null : new Uint8Array(bin, c.r, c.n * 5), nb, nd }), mapa = (o) => Object.fromEntries(Object.entries(o).map(([k, c]) => [k, f(c)])); if (D[nome]) { D[nome].mx = mapa(m.gestos); Object.assign(D[nome].passos, mapa(m.passos || {})); } else D[nome] = { nomes: [...m.corpo, ...m.dedos], nb, N: m.N, passos: mapa(m.passos), gestos: mapa(m.gestos) }; }
});

// de que parte do corpo é cada junta
const PARTE = (n) => (/^(hips|th|kn|ft|de)/.test(n) ? 'pernas' : /^(spine|chest|busto)/.test(n) ? 'tronco' : /^(neck|head)/.test(n) ? 'cabeca' : /^(cl|sh|el|ha)[LR]/.test(n) ? 'braco' + n.at(-1) : 'mao' + n.match(/[LR]/)[0]);
// ciclos por velocidade: [nome, velocidade em que ele aparece puro]
const ANDA = [['passeio', 0.5], ['devagar', 0.87], ['anda', 1.3], ['depressa', 1.5], ['depressa2', 1.92]], CORRE = [['devagar', 0.8], ['anda', 1.25], ['trota', 2.0], ['corre', 3.05], ['dispara', 5.3]], TONTA = [['tonta', 0.9], ['depressa', 1.6], ['depressa2', 1.92]], FACA = [['passeio', 0.5], ['devagar', 0.87], ['brava', 1.3], ['depressa2', 1.92]];
// No modo história (p.historia) alguns ciclos dão lugar aos do Mixamo. jeito: um andar só para uma cena (p.jeito), do quase parado até a velocidade em que foi gravado. p.dose: quanto dele entra, de 0 a 1, seja qual for a velocidade
const TROCA = { ashley: new Map([[CORRE, [['devagar', 0.8], ['anda', 1.25], ['trota', 2.0], ['correM', 3.5], ['correM', 4.6]]]]), ethan: new Map([[ANDA, [['passeio', 0.5], ['andaM', 0.95], ['anda', 1.35], ['depressa', 1.5], ['depressa2', 1.92]]], [CORRE, [['devagar', 0.8], ['anda', 1.25], ['trota', 2.0], ['correM', 3.4], ['correM', 4.2]]]]) };
const JEITO = { pontas: [['anda', 0.3], ['pontas', 1.6]] };
// O que vem da gravação e o que continua sendo a pose do jogo. 1: a parte segue a pose; 2: a pose soma por cima da gravação
const SO = { pernas: 1, tronco: 1, cabeca: 1, bracoL: 1, bracoR: 1, maoL: 1, maoR: 1 }, SEG = { bracoR: 1, maoR: 1 }, DOIS = { bracoL: 1, bracoR: 1, maoL: 1, maoR: 1 };
const COMO = {
  idle: { g: 'fica', cabeca: 2, tronco: 2 }, posa: { g: 'respira', cabeca: 0, tronco: 0 }, walk: { p: ANDA, cabeca: 2, tronco: 2 }, run: { p: CORRE, cabeca: 2, tronco: 2 }, stalk: { p: TONTA, cabeca: 2, tronco: 2 }, andaFaca: { p: FACA, cabeca: 2, tronco: 2, maoR: 1 }, correFaca: { p: CORRE, cabeca: 2, tronco: 2, ...SEG }, correFone: { p: CORRE, cabeca: 2, tronco: 2, ...SEG }, levacopo: { p: ANDA, cabeca: 2, tronco: 2, ...SEG },
  crouch: { g: 'agacha' }, levanta: { g: 'levantaAgacha' }, sit: { g: 'senta', pernas: 1 }, camaEstica: { g: 'estica', pernas: 1 }, camaBoceja: { g: 'boceja', pernas: 1 }, camaAlto: { g: 'esticaPe', pernas: 1 }, rindo: { g: 'ri', cabeca: 0, tronco: 0 }, brava: { g: 'brava' }, aoFone: { g: 'fone' }, foneTriste: { g: 'fica', ...SEG, cabeca: 2, tronco: 2 }, acena: { g: 'acena' }, cintura: { g: 'respira', cabeca: 2, tronco: 2 },
  bebe: { g: 'fica', ...SEG, cabeca: 2, tronco: 2 }, silencio: { g: 'fica', ...SEG, cabeca: 2, tronco: 2 }, escova: { g: 'fica', ...SEG, cabeca: 2, tronco: 2 }, assustada: { g: 'respira', ...DOIS, cabeca: 2, tronco: 2, baixa: 0.05 }, conta: { g: 'respira', ...DOIS, cabeca: 2, tronco: 2 }, abraca: { g: 'respira', ...DOIS, cabeca: 2, tronco: 2 }, espia: { g: 'respira', ...DOIS, cabeca: 2, tronco: 2 }, freeze: { g: 'medo', ...DOIS, cabeca: 2, tronco: 2 }, mx: { g: 'mx' },
};
// de quatro, a gravação inteira; só a cabeça sobe, para encarar a presa (em radianos)
const QUATRO = { g: 'quatro' }, ERGUE = { correQuatro: 0.95, engatinha: 1.05 };
const DESCE = { ashley: 0.35, ethan: 0.8 };
// quanto o braço que segura alguma coisa ainda balança com o passo
const BALANCA = { correFaca: 0.42, run: 0.3, levacopo: 0.1 };
const _q = new Q(), _r = new Q(), _s = new Q(), _v = new V3(), _w = new V3(), _u = new V3(), _y = new V3(0, 1, 0), _e = new THREE.Euler(), AR = 'spine chest busto neck head clL clR'.split(' ');
// lê um giro guardado em três números
const le = (a, o, q) => { const x = a[o] / 32767, y = a[o + 1] / 32767, z = a[o + 2] / 32767; q.set(x, y, z, Math.sqrt(Math.max(0, 1 - x * x - y * y - z * z))); return q; };
const mix = (a, b, k) => { const s = a.dot(b) < 0 ? -1 : 1, j = 1 - k; a.set(a.x * j + b.x * k * s, a.y * j + b.y * k * s, a.z * j + b.z * k * s, a.w * j + b.w * k * s); return a.normalize(); };

export class Movimento {
  constructor(p) {
    this.p = p; const M = (this.M = D[p.o.modelo]); this.J = M.nomes.map((n) => p.j[n]); this.i = Object.fromEntries(M.nomes.map((n, i) => [n, i])); this.parte = M.nomes.map(PARTE); const novo = () => M.nomes.map(() => new Q());
    this.alvo = novo(); this.b = novo(); this.sai = novo(); this.ant = novo(); this.fim = novo(); this.x = M.nomes.map(() => new V3()); this.v = M.nomes.map(() => new V3()); this.h = new V3(); this.hb = new V3(); this.hs = new V3(); this.ha = new V3(); this.hx = new V3(); this.hv = new V3(); this.con = [1, 1]; this.cb = [1, 1]; this.rosto = [0, 0, 0, 0]; this.rb = [0, 0, 0, 0];
    this.pes = ['L', 'R'].map((n) => ({ n, preso: false, lx: 0, lz: 0, ly: 0, ox: 0, oz: 0, oy: 0, k: -1, esp: 0, kc: 1, th: this.i['th' + n], kn: this.i['kn' + n], ft: this.i['ft' + n], de: this.i['de' + n], pt: p.j['th' + n].position.clone(), pk: p.j['kn' + n].position.clone(), pf: p.j['ft' + n].position.clone(), pd: p.j['de' + n].position.clone(), alvo: new V3(), bola: new V3(), pe: new Q() })); this.t = Math.random() * 5; this.baixa = 0; this.chave = ''; this.dado = Math.random; this.g = null; this.vivo = false;
  }
  // quantos radianos do ciclo (2π = dois passos) cada metro andado vale, na velocidade v
  ciclos(p) { const q = this.p; if (q.historia) p = (p === ANDA && JEITO[q.jeito]) || TROCA[q.o.modelo]?.get(p) || p; return p.map(([n, v]) => [this.M.passos[n], v]).filter((q) => q[0]); }
  onde(p, v) { const l = this.ciclos(p); let i = 0; while (i < l.length - 2 && v > l[i + 1][1]) i++; return [l[i][0], l[i + 1][0], p === ANDA && JEITO[this.p.jeito] && this.p.dose >= 0 ? this.p.dose : clamp((v - l[i][1]) / (l[i + 1][1] - l[i][1]), 0, 1), v / l.at(-1)[1]]; }
  forca(v) { return ss(0.03, 0.5, v); }
  passada(p, v) { const [a, b, k, alem] = this.onde(p, v); return (this.p.degrau ? 0.74 : 1) * (a.C + (b.C - a.C) * k) * (0.32 + 0.68 * this.forca(v)) * (alem > 1 ? Math.sqrt(alem) : 1); }
  // quadro k (com fração) de uma gravação. gira: o ciclo fecha em si mesmo
  quadro(c, k, Qs, h, con, gira) {
    const { nb, nd, pd, n } = c; if (gira) k = ((k % n) + n) % n; else k = clamp(k, 0, n - 1); const i = Math.floor(k), j = gira ? (i + 1) % n : Math.min(n - 1, i + 1), f = k - i;
    for (let b = 0; b < nb; b++) { le(c.q, (i * nb + b) * 3, Qs[b]); if (f > 0.001) mix(Qs[b], le(c.q, (j * nb + b) * 3, _q), f); }
    const nq = Math.ceil(n / pd), a = k / pd, i2 = Math.min(nq - 1, Math.floor(a)), j2 = gira ? (i2 + 1) % nq : Math.min(nq - 1, i2 + 1), f2 = a - i2; for (let b = 0; b < nd; b++) { le(c.d, (i2 * nd + b) * 3, Qs[nb + b]); mix(Qs[nb + b], le(c.d, (j2 * nd + b) * 3, _q), Math.min(1, f2)); }
    for (let e = 0; e < 3; e++) h.setComponent(e, ((c.h[i * 3 + e] * (1 - f) + c.h[j * 3 + e] * f) / 32767) * 2); for (const e of [0, 1]) con[e] = (c.pe[i * 2 + e] * (1 - f) + c.pe[j * 2 + e] * f) / 255; return [i, j, f];
  }
  // a posição média de cada junta num ciclo
  meio(c) { if (c.meio) return c.meio; const s = this.J.map(() => new Q(0, 0, 0, 0)), t = this.J.map(() => new Q()), h = new V3(); for (let k = 0; k < c.n; k += 2) { this.quadro(c, k, t, h, [0, 0], true); for (let i = 0; i < s.length; i++) { const g = s[i].dot(t[i]) < 0 ? -1 : 1; s[i].set(s[i].x + t[i].x * g, s[i].y + t[i].y * g, s[i].z + t[i].z * g, s[i].w + t[i].w * g); } } for (const q of s) q.normalize(); return (c.meio = s); }
  // onde está o quadril da gravação no segundo t, no chão
  raizEm(c, t, o) { const k = clamp(t * c.fps, 0, c.n - 1), i = Math.floor(k), j = Math.min(c.n - 1, i + 1), f = k - i, v = (e) => ((c.h[i * 3 + e] * (1 - f) + c.h[j * 3 + e] * f) / 32767) * 2; return o.set(v(0), v(1), v(2)); }
  // quanto o corpo anda daqui a dt, quando quem manda no lugar dele é a gravação. Em metros, no espaço do corpo
  andou(dt, o) { const m = this.p.mx, c = this.M.mx[m.id], de = this.mx0 === m ? this.gt : m.de || 0, r = this.raizEm(c, de + dt * (m.vel ?? 1), o), z = this.raizEm(c, de, _v); return o.set(r.x - z.x, 0, r.z - z.z); }
  mistura(k) { if (k <= 0) return; for (let i = 0; i < this.alvo.length; i++) mix(this.alvo[i], this.b[i], k); this.h.lerp(this.hb, k); for (const e of [0, 1]) this.con[e] += (this.cb[e] - this.con[e]) * k; }
  // escolhe a gravação para a situação: parado, falando, ouvindo, com medo, com raiva, rindo
  gesto(g, a) {
    if (g === 'mx') { const m = this.p.mx; if (this.mx0 !== m || this.tipo !== 'mx') { this.mx0 = m; this.tipo = 'mx'; this.g = this.M.mx[m.id]; this.gid = m.id; this.gt = m.de || 0; this.vez = (this.vez || 0) + 1; } if (m.t !== undefined) this.gt = m.t; return this.g; } if (g === 'quatro') { const id = this.p.solo4, c = this.M.mx[id]; if (this.gid !== id) { this.gid = id; this.vez = (this.vez || 0) + 1; } this.tipo = g; this.gt = ((((this.p.phase / (2 * PI)) % 1) + 1) % 1) * (c.n / c.fps); return (this.g = c); }
    const p = this.p, G = this.M.gestos, f = p.fk, fala = p.falando > 0 && !p.o.som ? 1 : 0; if (fala) this.fala = 0.7; else if (this.fala > 0) this.fala -= this.dt; const f2 = this.fala > 0, um = (l) => { l = l.filter((q) => G[q]); return l[Math.floor(this.dado() * l.length)]; };
    let tipo = g; if (g === 'fica') tipo = f2 ? (f === 'brava' ? 'falaBrava' : f === 'susto' || f === 'grito' ? 'falaNervosa' : f === 'triste' ? 'falaTriste' : f === 'riso' || f === 'sorriso' ? 'falaAlegre' : 'fala') : p.ouve > 0 ? (f === 'susto' || f === 'triste' ? 'ouveNervosa' : 'ouve') : f === 'susto' || f === 'grito' ? 'medo' : 'fica'; else if (g === 'brava') tipo = f2 ? 'falaBrava' : 'irritada';
    if (this.tipo !== tipo) { this.tipo = tipo; this.g = null; }
    const LISTA = { fica: p.o.som ? ['respira'] : ['parado', 'parado2', 'respira', 'parado', 'respira', 'olha'], medo: ['ouveNervosa', 'nervosa'], ri: [p.riForte === 1 ? 'ri1' : p.riForte === 3 ? 'ri3' : 'ri2'], falaAlegre: ['falaAlegre', 'fala'], irritada: ['irritada', 'ouveNervosa'], respira: ['respira'], senta: ['senta', 'sentaRespira'] };
    if (!this.g || this.gt >= this.g.dur) { const novo = !this.g, id = tipo === 'agacha' && novo && this.vivo && G.desceAgacha ? 'desceAgacha' : um(LISTA[tipo] || [tipo]) || 'parado'; this.g = G[id]; this.gid = id; this.gt = novo && /^(fica|medo|fala|ouve|irritada|respira)/.test(tipo) ? this.dado() * this.g.dur * 0.6 : tipo === 'ri' ? p.riDe || 0.45 : 0; if (id === 'fone') this.gt = novo ? 5 : 3; if (id === 'acena') this.gt = 0.5; if (id === 'desceAgacha') this.gt = DESCE[p.o.modelo] || 0; this.vez = (this.vez || 0) + 1; }
    return this.g;
  }
  // a: pose pedida. As juntas em p.j já trazem a pose do jogo; daqui elas saem com a gravação por cima
  compoe(a, dt, corta) {
    const p = this.p, J = this.J, M = this.M, v = p.vs || 0; this.dt = dt; this.t += dt; if (dt > 0) this.dtr = dt; let C = COMO[a] || SO; if ((a === 'sit' && (p.euMesmo || p.naMao)) || (a === 'crouch' && (p.euMesmo || v > 0.05))) C = SO; if (a === 'quatro' && p.solo4) C = QUATRO; if (p.o.lanterna) C = { ...C, ...(a === 'mx' ? { maoR: 1 } : SEG) }; else if (p.naMao && C !== SO) C = { ...C, maoR: 1 }; if (p.euMesmo && a === 'idle') C = { ...C, g: 'respira' };
    if (p.arma && a !== 'correFaca' && p.o.fem && C.p) C = { ...C, maoR: 1 }; const m = C.p ? this.forca(v) : 0; this.quieto = m > 0 ? 0 : (this.quieto || 0) + dt; if (m > 0 && this.parou) { const [e, d] = this.pes, tras = (e.bola.z || 0) - (d.bola.z || 0); p.phase = (Math.floor(p.phase / (2 * PI)) + (tras <= 0 ? 0.6 : 0.1)) * 2 * PI; } this.parou = m <= 0 && this.quieto > 0.12; let chave = a in COMO || C === QUATRO ? (C.p ? 'p' + C.p.length + C.p[0][0] + (p.jeito || '') : 'g') : 'x' ; const F = this.rosto;
    // 1. a gravação
    if (C.p || C.g) {
      let c = null; if (m < 1 || !C.p) { c = this.gesto(C.g || 'fica', a); this.gt += dt * (a === 'levanta' ? p.calma || 1 : a === 'mx' ? (p.mx.t !== undefined ? 0 : p.mx.vel ?? 1) : C === QUATRO ? 0 : 1); const [i, j, f] = this.quadro(c, this.gt * c.fps, this.alvo, this.h, this.con, !!c.C); chave += C.p ? '' : this.gid + this.vez; if (a === 'mx' && p.mx.raiz) { const r = this.raizEm(c, this.gt, _w), z = (p.mx.r0 ||= this.raizEm(c, p.mx.de ?? p.mx.t ?? 0, new V3())); this.h.x -= r.x - z.x; this.h.z -= r.z - z.z; } if (a === 'mx' && p.mx.sobe) this.h.y += p.mx.sobe; if (C === QUATRO) { const k = ERGUE[this.gid]; this.alvo[this.i.neck].multiply(_r.setFromAxisAngle(_s1, -k * 0.45)); this.alvo[this.i.head].multiply(_r.setFromAxisAngle(_s1, -k * 0.55)); } if (a === 'mx' && p.mx.rosto) { const o = M.gestos[p.mx.rosto], k = Math.floor((this.gt % o.dur) * o.fps) % o.n; for (let e = 0; e < 4; e++) F[e] = o.r[k * 5 + e] / 255; } else for (let e = 0; e < 4; e++) { const x = c.r ? (c.r[i * 5 + e] * (1 - f) + c.r[j * 5 + e] * f) / 255 : 0; F[e] = x; } } else F[0] = F[1] = F[2] = F[3] = 0;
      if (m > 0) { const [g1, g2, k] = this.onde(C.p, v), f = ((((p.phase / (2 * PI)) % 1) + 1) % 1) * M.N, d1 = m < 1 ? this.b : this.alvo, h1 = m < 1 ? this.hb : this.h, c1 = m < 1 ? this.cb : this.con; this.quadro(g1, f, d1, h1, c1, true); if (k > 0.001) { const g = (this.c ||= { q: this.alvo.map(() => new Q()), h: new V3(), con: [0, 0] }); this.quadro(g2, f, g.q, g.h, g.con, true); for (let i = 0; i < d1.length; i++) mix(d1[i], g.q[i], k); h1.lerp(g.h, k); for (const e of [0, 1]) c1[e] += (g.con[e] - c1[e]) * k; } if (m < 1) { const c0 = [...this.con]; this.mistura(m); if (m > 0.25) for (const e of [0, 1]) this.con[e] = c1[e]; else for (const e of [0, 1]) this.con[e] = Math.max(c0[e], c1[e]); } }
    } else F[0] = F[1] = F[2] = F[3] = 0;
    (this.gh ||= new Q()).copy(this.alvo[this.i.hips]);
    // 2. a pose do jogo, inteira ou somada. O corpo nunca fica duro: a respiração gravada entra em todas
    const R = M.gestos.respira; this.ar ||= { a: J.map(() => new Q()), z: J.map(() => new Q()), h: new V3(), c: [0, 0] }; const ar = this.ar; if (!ar.pronto) { this.quadro(R, 0, ar.z, ar.h, ar.c); ar.pronto = 1; for (const q of ar.z) q.invert(); }
    const vivo = (C === SO || C.tronco === 1) && !/^(carried|lie|dorme|duto|quatro|escala|rasteja|golpe|cama)$/.test(a); if (vivo) { const T = R.dur * 2, t = this.t % T, k = (t < R.dur ? t : T - t) * R.fps; this.quadro(R, k, ar.a, ar.h, ar.c); }
    for (let i = 0; i < J.length; i++) { const c = C[this.parte[i]] || 0, j = J[i].quaternion; if (c === 1) { const n = M.nomes[i]; if (C.p && m > 0 && n.length === 3 && (n[2] === 'R' || n[2] === 'L') && /^(cl|sh|el)/.test(n)) { const g = this.onde(C.p, v)[2] > 0.5 ? this.onde(C.p, v)[1] : this.onde(C.p, v)[0]; _r.copy(this.meio(g)[i]).invert().multiply(this.alvo[i]); _s.set(0, 0, 0, 1); mix(_s, _r, (BALANCA[a] ?? 0.12) * m); this.alvo[i].copy(j).multiply(_s); continue; } this.alvo[i].copy(j); if (vivo && AR.includes(M.nomes[i])) this.alvo[i].multiply(_q.copy(ar.z[i]).multiply(ar.a[i])); } else if (c === 2) this.alvo[i].multiply(j); } if (C.baixa) this.h.y -= C.baixa;
    // de quatro parada, ou com a gravação já no fim: ela continua respirando
    { const k = C === QUATRO ? 1 - Math.min(1, v / 0.5) : a === 'mx' ? Math.max(ss(this.g.dur - 0.6, this.g.dur, this.gt), p.mx.sopro || 0) : 0; if (k > 0) { const T = R.dur * 2, t = this.t % T; this.quadro(R, (t < R.dur ? t : T - t) * R.fps, ar.a, ar.h, ar.c); for (const n of AR) { const i = this.i[n]; _s.set(0, 0, 0, 1); mix(_s, _r.copy(ar.z[i]).multiply(ar.a[i]), k); this.alvo[i].multiply(_s); } } }
    // sentada: a bacia inclina como na gravação e as coxas continuam onde a pose pôs
    if (/^(senta|estica|esticaPe|boceja)$/.test(C.g)) { const h = this.i.hips; _s.copy(this.gh); for (const f of this.pes) this.alvo[f.th].copy(_q.copy(_s).invert().multiply(J[h].quaternion).multiply(J[f.th].quaternion)); this.alvo[h].copy(_s); }
    const chao = !(C.pernas === 1); if (!chao) { this.h.copy(p.j.hips.position); this.con[0] = this.con[1] = 0; }
    for (const k of ['tronco', 'cabeca', 'bracoL', 'bracoR', 'maoL', 'maoR', 'pernas']) chave += C[k] || 0;
    // 3. a passagem: a diferença entre como o corpo estava e a gravação nova some aos poucos, levando junto a velocidade que ele tinha
    if (corta || !this.vivo) { for (let i = 0; i < J.length; i++) { this.x[i].set(0, 0, 0); this.v[i].set(0, 0, 0); this.sai[i].copy(this.alvo[i]); this.ant[i].copy(this.alvo[i]); } this.hx.set(0, 0, 0); this.hv.set(0, 0, 0); this.hs.copy(this.h); this.ha.copy(this.h); this.chave = chave; this.vivo = true; this.meia = 0.12; this.zera = 1; }
    else {
      const dd = Math.max(1e-3, this.dta || dt); if (chave !== this.chave) { const antes = this.chave; this.chave = chave; this.meia = p.brando || (/^(golpe|assustada|empurra|freeze)$/.test(a) ? 0.07 : /^cama/.test(a) || /estica|boceja/.test(antes) ? 0.3 : a === 'run' || a === 'correFaca' ? 0.1 : antes[0] === 'g' && chave[0] === 'g' ? 0.2 : 0.13); for (let i = 0; i < J.length; i++) { const s = this.sai[i]; this.log(_q.copy(s).multiply(_r.copy(this.alvo[i]).invert()), this.x[i]); this.log(_q.copy(s).multiply(_r.copy(this.ant[i]).invert()), _v).divideScalar(dd); this.v[i].copy(_v).clampLength(0, 9); } _v.copy(this.hs).sub(this.ha).divideScalar(dd).clampLength(0, 2); this.hx.copy(this.hs).sub(this.h); this.hv.copy(_v); }
      const y = (2 * 0.6931) / this.meia, e = Math.exp(-y * dt); for (let i = 0; i < J.length; i++) { const x = this.x[i], w = this.v[i]; this.ant[i].copy(this.sai[i]); if (x.lengthSq() + w.lengthSq() < 1e-8) { this.sai[i].copy(this.alvo[i]); continue; } this.mola(x, w, y, e, dt); this.exp(x, _q); this.sai[i].copy(_q.multiply(this.alvo[i])); } this.ha.copy(this.hs); this.mola(this.hx, this.hv, y, e, dt); this.hs.copy(this.h).add(this.hx);
    }
    this.dta = dt; for (let i = 0; i < J.length; i++) this.fim[i].copy(this.sai[i]); (this.quad ||= new V3()).copy(this.hs);
    // correndo numa curva: o corpo inteiro gira em volta dos pés, e a cabeça fica quase a prumo
    const tb = p.tomba; if (tb && chao && Math.abs(tb.r) + Math.abs(tb.f) > 0.002) { const F0 = this.fim; _s.setFromEuler(_e.set(tb.f, 0, -tb.r)); F0[this.i.hips].premultiply(_s); this.quad.applyQuaternion(_s); F0[this.i.neck].premultiply(_s.setFromEuler(_e.set(-tb.f * 0.6, 0, tb.r * 0.6))); }
    // 4. os pés no chão
    const r = p.root, reto = Math.abs(r.rotation.x) + Math.abs(r.rotation.z) < 1e-4 && Math.abs(r.scale.x - 1) < 1e-3; this.kp = (this.kp ?? 1) + ((chao && reto ? 1 : 0) - (this.kp ?? 1)) * (corta ? 1 : 1 - Math.exp(-dt * 12)); if (chao && reto) this.pisa(dt, corta || this.zera, !C.p || m < 0.08); else for (const f of this.pes) { f.preso = false; f.ox *= 0.8; f.oz *= 0.8; f.oy *= 0.8; f.k = -1; } this.zera = 0; this.andando = !!C.p && m > 0.08;
    for (let i = 0; i < J.length; i++) J[i].quaternion.copy(this.fim[i]); p.j.hips.position.copy(this.quad);
  }
  log(q, v) { if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); const s = Math.hypot(q.x, q.y, q.z), a = 2 * Math.atan2(s, q.w); return s < 1e-6 ? v.set(2 * q.x, 2 * q.y, 2 * q.z) : v.set((q.x / s) * a, (q.y / s) * a, (q.z / s) * a); }
  exp(v, q) { const a = v.length(); if (a < 1e-6) return q.set(v.x / 2, v.y / 2, v.z / 2, 1).normalize(); const s = Math.sin(a / 2) / a; return q.set(v.x * s, v.y * s, v.z * s, Math.cos(a / 2)); }
  mola(x, v, y, e, dt) { for (const k of ['x', 'y', 'z']) { const j1 = v[k] + x[k] * y; x[k] = e * (x[k] + j1 * dt); v[k] = e * (v[k] - j1 * y * dt); } }
  // Prende no chão o pé que apoia. Parado, se o corpo girou ou se afastou dos pés, eles dão um passinho, um de cada vez
  pisa(dt, corta, parado) {
    const p = this.p, o = p.mundo || p.root.position, yaw = p.mundo ? p.mundo.yaw : p.root.rotation.y, c = Math.cos(yaw), s = Math.sin(yaw), F = this.fim, H = this.quad, hq = F[this.i.hips]; if (corta || (this.mx !== undefined && Math.hypot(o.x - this.mx, o.z - this.mz) > 0.5)) for (const f of this.pes) { f.preso = false; f.ox = f.oz = f.oy = 0; f.k = -1; f.kc = 1; } this.mx = o.x; this.mz = o.z; let falta = 0; const outro = (f) => this.pes[f === this.pes[0] ? 1 : 0]; p.tocou = 0;
    for (const f of this.pes) {
      const i = f === this.pes[0] ? 0 : 1, O = _u.copy(f.pt).applyQuaternion(hq).add(H), qt = _q.copy(hq).multiply(F[f.th]), K = _v.copy(f.pk).applyQuaternion(qt).add(O); qt.multiply(F[f.kn]); const A = f.alvo.copy(f.pf).applyQuaternion(qt).add(K); f.pe.copy(qt).multiply(F[f.ft]); const B = f.bola.copy(f.pd).applyQuaternion(f.pe).add(A);
      const bx = o.x + B.x * c + B.z * s, bz = o.z - B.x * s + B.z * c, fr = _v.set(0, 0, 1).applyQuaternion(f.pe), py = yaw + Math.atan2(fr.x, fr.z), toca = f.preso ? this.con[i] > 0.35 : this.con[i] > 0.6; let sobe = 0;
      if (toca && !f.preso) { f.preso = true; f.lx = bx + f.ox; f.lz = bz + f.oz; f.ly = py + f.oy; f.esp = 0; if (!parado) p.tocou = 1; } else if (!toca && f.preso) { f.preso = false; f.k = -1; }
      if (f.preso && f.k < 0) { f.ox = f.lx - bx; f.oz = f.lz - bz; f.oy = volta(f.ly - py); const d = Math.hypot(f.ox, f.oz), M = parado ? 0.34 : 0.17, My = parado ? 1.1 : 0.55; if (d > M) { f.ox *= M / d; f.oz *= M / d; f.lx = bx + f.ox; f.lz = bz + f.oz; } if (Math.abs(f.oy) > My) { f.oy = Math.sign(f.oy) * My; f.ly = py + f.oy; }
        f.esp = parado && (d > 0.018 || Math.abs(f.oy) > 0.09) ? f.esp + dt : 0; const u = outro(f), erro = d / 0.075 + Math.abs(f.oy) / 0.42, eu = Math.hypot(u.ox, u.oz) / 0.075 + Math.abs(u.oy) / 0.42; if (parado && (u.k < 0 || u.k > 0.8) && (erro > 1 || f.esp > 0.45) && (erro >= eu || u.k > 0)) { f.k = 0; f.sx = f.ox; f.sz = f.oz; f.sy = f.oy; f.dur = clamp(0.24 + d * 0.5, 0.24, 0.36) * (erro > 2 ? 0.75 : 1); f.alt = clamp(0.018 + d * 0.16 + Math.abs(f.oy) * 0.022, 0.02, 0.06); } }
      else if (f.k >= 0) { f.k += dt / f.dur; const k = clamp(f.k, 0, 1), e = k * k * (3 - 2 * k); f.ox = f.sx * (1 - e); f.oz = f.sz * (1 - e); f.oy = f.sy * (1 - e); sobe = Math.sin(PI * k) ** 1.2 * f.alt; if (f.k >= 1) { f.k = -1; f.lx = bx; f.lz = bz; f.ly = py; f.esp = 0; p.tocou = 2; } }
      else { const q = Math.exp(-dt * 9); f.ox *= q; f.oz *= q; f.oy *= q; }
      // o alvo do tornozelo: em volta da base dos dedos, que é quem fica parada
      if (f.oy) f.pe.premultiply(_r.setFromAxisAngle(_y, f.oy)); _v.set(B.x + f.ox * c - f.oz * s, B.y, B.z + f.ox * s + f.oz * c); A.copy(f.pd).applyQuaternion(f.pe).negate().add(_v);
      // altura: a sola não entra no chão nem flutua quando apoia
      const y1 = _v.y, sola = p.sola, y2 = A.y + _w.set(0, -sola, -0.045).applyQuaternion(f.pe).y, y3 = y1 + _w.set(0, 0, 0.07).applyQuaternion(_r.copy(f.pe).multiply(F[f.de])).y, base = Math.min(y1, y2, y3), px = o.x + _v.x * c + _v.z * s, pz = o.z - _v.x * s + _v.z * c; let g = p.chao ? p.chao(px, pz) : 0; if (p.chao && !f.preso) { const w = this.con[i] < 0.1 ? 0.16 : 0.07, q = p.volta ? -w : w; g = Math.max(g, p.chao(px + s * q, pz + c * q)); } g = clamp(g, -0.46, 0.46); f.g = (f.g || 0) + (g - (f.g || 0)) * (corta ? 1 : 1 - Math.exp(-dt * (g > (f.g || 0) ? 30 : 14))); f.kc += ((f.preso && f.k < 0 ? 1 : 0) - f.kc) * (1 - Math.exp(-dt * 22)); A.y += f.g + sobe + (base < 0 ? -base : -base * f.kc); _w.copy(f.pt).applyQuaternion(hq).add(H); const d = _w.distanceTo(A), L = f.pk.length() + f.pf.length(); if (d > L * 0.996) falta = Math.max(falta, d - L * 0.996);
    }
    // se um pé não alcança, o quadril desce um pouco e vai para o lado de quem apoia
    const alvo = Math.min(0.3, falta * 1.15); this.baixa += (alvo - this.baixa) * (corta ? 1 : 1 - Math.exp(-dt * (alvo > this.baixa ? 22 : 7))); H.y -= this.baixa * this.kp; { let lx = 0, lz = 0; for (const f of this.pes) if (f.k >= 0) { const u = outro(f), k = Math.sin(PI * clamp(f.k, 0, 1)) * 0.16; lx = (u.alvo.x - H.x) * k; lz = (u.alvo.z - H.z) * k * 0.5; } this.lx = (this.lx || 0) + (lx - (this.lx || 0)) * (1 - Math.exp(-dt * 14)); this.lz = (this.lz || 0) + (lz - (this.lz || 0)) * (1 - Math.exp(-dt * 14)); H.x += this.lx; H.z += this.lz; }
    for (const f of this.pes) this.perna(f, hq, H);
  }
  // dobra quadril e joelho para o tornozelo chegar ao alvo, sem mudar para onde o joelho aponta
  perna(f, hq, H) {
    const F = this.fim, O = _u.copy(f.pt).applyQuaternion(hq).add(H), L1 = f.pk.length(), L2 = f.pf.length(), T = _v.copy(f.alvo).sub(O); let d = T.length(); const L = L1 + L2, d1 = L * 0.985; if (d > d1) d = d1 + L * 0.0145 * (1 - Math.exp((d1 - d) / (L * 0.0145))); T.normalize();
    const qt = _q.copy(hq).multiply(F[f.th]), at = _w.copy(f.pf).applyQuaternion(F[f.kn]).add(f.pk), d0 = at.length(), ang = (x) => Math.acos(clamp((L1 * L1 + L2 * L2 - x * x) / (2 * L1 * L2), -1, 1)), dl = ang(d0) - ang(d); F[f.kn].multiply(_r.setFromAxisAngle(_s1, dl)); at.copy(f.pf).applyQuaternion(F[f.kn]).add(f.pk).applyQuaternion(qt).normalize(); _r.setFromUnitVectors(at, T); qt.premultiply(_r); F[f.th].copy(_s.copy(hq).invert().multiply(qt)); qt.multiply(F[f.kn]); F[f.ft].copy(qt.invert().multiply(f.pe));
  }
}
const _s1 = new V3(1, 0, 0);
export const temMovimento = (n) => !!D[n];
export const usaPasso = (a) => COMO[a]?.p;
export const gravado = (a) => !!COMO[a];
// quanto dura uma gravação do Mixamo
export const duraMx = (modelo, id) => D[modelo].mx[id].dur;
// onde o quadril está, no corpo, no segundo t da gravação: [lado, altura, frente]
export const quadrilMx = (modelo, id, t) => { const c = D[modelo].mx[id], k = clamp(t * c.fps, 0, c.n - 1), i = Math.floor(k), j = Math.min(c.n - 1, i + 1), f = k - i; return [0, 1, 2].map((e) => ((c.h[i * 3 + e] * (1 - f) + c.h[j * 3 + e] * f) / 32767) * 2); };
export const passadaMx = (modelo, id) => D[modelo].mx?.[id]?.C;

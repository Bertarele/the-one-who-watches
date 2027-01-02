// O espelho de mão. O primeiro está na bancada da oficina. Depois só existe um na casa por vez, longe de Ethan, e ele troca de lugar a cada quatro minutos.
// Quem está com ele no bolso quando Ashley pega pode mostrar o reflexo dela: o espelho racha, cai no chão e não serve mais. Ela solta a faca, fica cega por uns
// segundos, xingando e cortando o ar, e depois corre a casa atrás dele.
import * as THREE from 'three';
import * as H from '../shared/house.js';
import { LUGARES } from './roteiro.js';
import { espelho3D, racha, realce, faca3D, prataDele, semVidro } from './objetos.js';
import { espelhoPartido, voa } from './quebra.js';

const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), S = (k) => ((k = clamp(k, 0, 1)), k * k * (3 - 2 * k)), R = (a, b) => a + Math.random() * (b - a), um = (l) => l[Math.floor(Math.random() * l.length)];
const DURA = 240, LONGE = 9, PRIMEIRO = [19.25, 0.933, 0.5], AVISO = 'Espelho de mão. Se Ash te pegar, aperte E. Ela fica atordoada uma única vez, e ele quebra.'; // segundos até trocar de lugar e distância mínima de Ethan, em metros
// o instante em que dá para reagir: começo e fim na cena da morte, e quanto o tempo anda mais devagar
const REAGE = { arrasta: [1.12, 1.74, 0.34], frente: [0.16, 0.5, 0.2], menina: [0.16, 0.5, 0.1] }; // na cena da menina sobram uns três segundos e meio
const PONTOS = Object.values(LUGARES).flat().filter((l) => !l[3]);

export const ESPELHO = {
  // ------------------------------------------------------------ onde ele está
  passaEspelho() {
    const { E, me } = this, c = this.coisas.get('espelho'); if (E.cap < 5 || this.morte || (c && !E.f.espelho1)) return; if (E.espelho) { this.espEm = this.t + DURA; return; } if (this.t < (this.espEm ?? 0)) return;
    if (c) { if (this.cata?.q?.c === c || Math.hypot(c.x - me.x, (c.y - me.y - 1) * 2, c.z - me.z) < 4 || this.veVoce(c.x, c.y, c.z, 1.1, 14)) { this.espEm = this.t + 4; return; } this.tira('espelho'); } this.poeEspelho();
  },
  poeEspelho() {
    const pega = () => { this.tira('espelho'); E.espelho = true; this.api.warn(E.f.espelho1 ? 'Espelho de mão. Se Ash te pegar, aperte E.' : AVISO, E.f.espelho1 ? 6 : 10, 'ouro'); E.f.espelho1 = 1; if (E.cap > 5) this.salva(1); }, { E } = this; if (!E.f.espelho1 && E.cap < 6) { const m = realce(espelho3D(), '#ffd79a', 0.5); m.rotation.y = 0.7; this.poe('espelho', m, ...PRIMEIRO, 'Pegar o espelho', pega, { bias: -0.1, dy: 0.07, pega: 'espelho', nome: 'Espelho de mão' }); return; }
    const { me } = this, ocupado = [...this.coisas.values()].filter((c) => c.m), vale = PONTOS.map(([x, y, z]) => ({ x, y, z, r: H.roomAt(x, z, y), d: Math.hypot(x - me.x, (y - me.y - 0.8) * 2.4, z - me.z) })).filter((q) => q.r && !this.salaFechada(q.r.id) && (q.r.id === 'varanda' || H.dentro(q.x, q.y, q.z)) && q.r.id !== this.ultimaSala && !ocupado.some((c) => Math.abs(c.y - q.y) < 0.4 && Math.hypot(c.x - q.x, c.z - q.z) < 0.34) && !this.veVoce(q.x, q.y + 0.1, q.z, 1.1, 14)).sort((a, b) => b.d - a.d), longe = vale.filter((q) => q.d > LONGE), l = (longe.length > 2 ? longe : vale.slice(0, 4)), p = um(l.slice(0, Math.max(3, Math.ceil(l.length * 0.7)))); if (!p) { this.espEm = this.t + 20; return; }
    const m = realce(espelho3D(), '#ffd79a', 0.5); m.rotation.y = p.x * 2.3; this.ultimaSala = p.r.id; this.espEm = this.t + DURA;
    this.poe('espelho', m, p.x, p.y, p.z, 'Pegar o espelho', pega, { bias: -0.1, dy: 0.07, pega: 'espelho', nome: 'Espelho de mão' });
  },

  // ------------------------------------------------------------ a hora de usar
  // o tempo anda devagar enquanto dá para reagir. Devolve quanto a cena da morte avança neste quadro
  reage(M, dt) {
    const a = M.lenta ? REAGE.menina : REAGE[M.puxa ? 'arrasta' : 'frente'], { audio } = this; if (M.esp === undefined && this.E.espelho && M.t >= a[0]) { M.esp = 1; M.janela = a; M.bate = 0; audio.dip(0.3, 0.08); }
    if (M.esp !== 1) return dt; if ((M.bate -= dt) <= 0) { M.bate = 0.42; audio.play('heart', { vol: 1.3 }); } if (M.t >= a[1]) { M.esp = 0; audio.dip(1, 0.1); return dt; } return dt * a[2];
  },
  get podeReagir() { return this.morte?.esp === 1; },
  get prazoReagir() { const M = this.morte; return clamp(1 - (M.t - M.janela[0]) / (M.janela[1] - M.janela[0]), 0, 1); },

  // a câmera passa da cena da morte para os olhos dele sem corte
  misturaCam(cam, dt) { const q = this.mistura; if (!q) return; q.t += dt; const k = S(q.t / q.s); if (k >= 1) { this.mistura = null; return; } q.a ||= new THREE.Vector3(); q.b ||= new THREE.Quaternion(); q.a.copy(cam.position); q.b.copy(cam.quaternion); cam.position.lerpVectors(q.p, q.a, k); cam.quaternion.slerpQuaternions(q.q, q.b, k); },

  async mostraEspelho() {
    const { me, audio, fx, cam, E, cac: C } = this, M = this.morte, e = M.puxa, r = C.p.root, f = cam.getWorldDirection(new THREE.Vector3()), y = e ? e.l * 3 : me.y; E.espelho = false; this.espEm = this.t + DURA;
    // larga a cena da morte do jeito que ela está: os dois ficam onde estavam
    this.mistura = { t: 0, s: e ? 0.5 : 0.3, some: e ? 0.22 : 0, p: cam.position.clone(), q: cam.quaternion.clone() }; this.extras = this.extras.filter((l) => l !== M.luz); this.morte = null; this.rosto = 0.4; audio.dip(1, 0.15);
    me.hide = me.entra = null; me.status = 'alive'; me.preso = true; if (e) { me.x = e.ex; me.z = e.ez; me.y = y; me.crouch = true; me.eye = 0.78; me.abaixa = 0.15; } me.yaw = Math.atan2(-f.x, -f.z); me.pitch = Math.asin(clamp(f.y, -1, 1)) * 0.8; me.vx = me.vz = 0;
    C.vez = (C.vez || 0) + 1; C.modo = 'cena'; C.on = true; C.livre = false; C.rota = null; C.chegou = true; C.x = r.position.x; C.z = r.position.z; C.y = y; C.dy = r.position.y - y; C.rx = C.rz = C.va = C.vy = 0; C.yaw = r.rotation.y; C.alvoYaw = undefined; C.encara = true; C.mao = null; C.vol = 0.75; C.faz('golpe', 'grito'); r.visible = true;
    const olho = C.p.cara, olha = (this.forca = { x: C.x, y: y + 1.5, z: C.z, k: 9 }), mira = new THREE.Vector3(), segue = this.fundo((function* () { for (;;) { olho.getWorldPosition(mira); olha.x = mira.x; olha.y = mira.y - 0.12; olha.z = mira.z; C.dy *= 0.86; yield null; } })());
    // a mão sobe com o espelho virado para ela
    const esp = espelho3D(); this.g.add(esp); const sobe = () => this.cata.exibe(esp, me, me.light ? 'L' : 'R', () => { this.g.remove(esp); }); esp.visible = false; this.sfx('pano', me.x, me.y + 1, me.z, 0.7, { livre: 1 });
    // ela já estranha o brilho e recua: meio passo enquanto o espelho sobe, o resto às cegas
    const dx = C.x - me.x, dz = C.z - me.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d, anda = (m, s) => this.fundo((function* (h) { const t0 = h.t; let foi = 0; for (;;) { const t = Math.min(1, (h.t - t0) / s), w = S(t) * m - foi; foi += w; [C.x, C.z] = H.collide(C.x + ux * w, C.z + uz * w, C.y, 0.24, h.world.isOpen); if (t >= 1) break; yield null; } })(this)); anda(e ? 0.12 : 0.34, 0.36); if (e) await this.w(0.22); esp.visible = true; sobe(); await this.w(0.34);
    // ela se vê
    const luz = this.lampada(me.x + ux * 0.45, y + (e ? 1.0 : 1.5), me.z + uz * 0.45, 3.4, [0.82, 0.92, 1], 0); let k = 0; racha(esp); audio.play('vidro', { vol: 1 }); audio.play('scream', { vol: 1.15, rate: 1.06 }); fx.hit(0.45); fx.shake(0.8); C.p.segura(null); C.grava('agonia', { de: 1.3, vel: 1.15, raiz: 0, face: 'grito' }).catch(() => {}); this.rosto = 0; C.virar(me.x, me.z);
    const lado = (s) => (v) => olho.localToWorld(v.set(0.034 * s, 0.012, 0.055)) /* junto dos olhos, para onde quer que a cabeça vire */, CARA = [0.35, -0.5, 1]; C.toque = { k: 0, vai: 7, L: lado(1), R: lado(-1), cot: CARA };
    // recua às cegas, com as mãos na cabeça, se dobra de dor e cai de joelhos; a faca fica no chão ao lado dela
    const [fx0, fz0] = [C.x, C.z]; anda(0.6, 0.85);
    this.fundo((function* (h) { const t0 = h.t; for (;;) { const t = h.t - t0; k = t < 0.1 ? 0.45 + 5.5 * t : 0.34 + 0.66 * Math.exp(-(t - 0.1) * 3.2); if (t > 4.6) k *= 1 - S((t - 4.6) / 1.4); luz.cur = 1.9 * k; if (t > 6) break; yield null; } h.extras = h.extras.filter((l) => l !== luz); })(this));
    const faca = faca3D(), cai = { x: fx0 + ux * 0.35 + uz * 0.42, z: fz0 + uz * 0.35 - ux * 0.42 }; [cai.x, cai.z] = H.collide(cai.x, cai.z, C.y, 0.12, this.world.isOpen); faca.rotation.set(0, r.rotation.y + 1.9, PI / 2); this.poe('cen_faca', faca, cai.x, C.y + 0.9, cai.z); this.fundo((function* (h) { const t0 = h.t; for (;;) { const t = h.t - t0, q = Math.min(1, t / 0.38); faca.position.y = C.y + 0.012 + 0.9 * (1 - q * q); faca.rotation.x = (1 - q) * 5; if (q >= 1) break; yield null; } h.sfx('puxafaca', cai.x, C.y, cai.z, 0.6, { rate: 1.7, livre: 1 }); })(this));
    await this.w(0.5); this.deixaCair(esp); await this.w(0.12); me.crouch = false; me.abaixa = 0; C.encara = false; await this.w(e ? 0.75 : 0.4);
    // ele volta a mandar: é a hora de correr
    segue(); this.forca = null; me.preso = false; this.api.warn('Ela não enxerga. Esconda-se!', 4); this.ensinaCorrer(); this.sfx('sob', C.x, C.y + 0.8, C.z, 1.2, { ref: 2.4, livre: 1, rate: 1.05 }); await this.w(0.9); C.faz('encolhe', 'grito'); this.sfx('pano', C.x, C.y + 0.3, C.z, 0.8, { ref: 2 }); await this.w(0.6); this.xT = 0; this.xJa = []; this.xinga(['x3'], C); await this.w(0.9);
    // procura a faca com a mão, sem ver, e levanta com a outra ainda nos olhos
    if (C.modo !== 'cena') return; C.toque = { k: 0, vai: 2.6, R: (v) => v.set(cai.x, C.y + 0.03, cai.z), L: lado(1), cot: [0.5, -0.4, 0.8] }; await this.w(0.75); this.tira('cen_faca'); C.p.segura('faca'); this.sfx('riscafaca', C.x, C.y + 0.2, C.z, 0.9, { ref: 3 }); C.toque = { k: 0.3, vai: 4, L: lado(1), cot: CARA }; C.faz('andaFaca', 'grito'); await this.w(0.5); if (C.modo !== 'cena') return;
    this.visita('cega', C);
  },
  async v_cega(C) { await this.cegaDeRaiva(C); },
  // o espelho escapa da mão, bate no chão e se parte. Fica lá, sem poder ser pego
  deixaCair(m) {
    const { me, E } = this; if (!this.cata.escapa()) return; const p0 = m.position.clone(), q0 = m.quaternion.clone(), a = me.yaw + 0.5, x = p0.x - Math.sin(me.yaw) * 0.22, z = p0.z - Math.cos(me.yaw) * 0.22, [fx_, fz] = H.collide(x, z, me.y, 0.1, this.world.isOpen), y = me.y + 0.012, q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, a, 0)), t0 = this.t, T = Math.sqrt((2 * Math.max(0.1, p0.y - y)) / 9.8), id = 'quebrado' + (E.quebrados ||= []).length; E.quebrados.push([+fx_.toFixed(2), +y.toFixed(3), +fz.toFixed(2), +a.toFixed(2)]); this.coisas.set(id, { id, m, x: fx_, y, z: fz, label: null });
    this.fundo((function* (h) { for (;;) { const t = Math.min(T, h.t - t0), k = t / T; m.position.set(p0.x + (fx_ - p0.x) * k, p0.y - 4.9 * t * t, p0.z + (fz - p0.z) * k); m.quaternion.slerpQuaternions(q0, q1, S(k)); if (k >= 1) break; yield null; } m.position.y = y; h.sfx('vidro', fx_, y, fz, 1.1, { livre: 1, rate: 1.2 }); h.sfx('scrape', fx_, y, fz, 0.3, { livre: 1, rate: 1.6 }); h.cacosDe(id, m, fx_, y, fz, a); })(this));
  },
  // metade do vidro fica na moldura; o resto salta e se espalha. ja: quem volta ao jogo acha os cacos parados
  cacosDe(id, m, x, y, z, a, ja) { const K = espelhoPartido(prataDele(), 0.0286, -0.052, [x, y - 0.012, z], a); semVidro(m); this.poe(id + 'c', K.g, x, y - 0.012, z); if (ja) K.ja(); else this.fundo(voa(K, this)); },
  montaQuebrados() { (this.E.quebrados || []).forEach(([x, y, z, a], i) => { const id = 'quebrado' + i; if (this.coisas.has(id)) return; const m = espelho3D(); racha(m); m.rotation.y = a; this.poe(id, m, x, y, z, null); this.cacosDe(id, m, x, y, z, a, 1); }); },
  ensinaCorrer() { if (!this.podeCorrer) this.aprendeCorrer(); },
};

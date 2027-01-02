// O ritual do sótão: um círculo de giz em volta do tabuleiro, com três marcas. Ethan põe uma coisa dela em cada marca e, de joelhos,
// leva o ponteiro pelas letras do nome dela até o adeus. As marcas pegam fogo uma por vez.
import * as THREE from 'three';
import * as H from '../shared/house.js';
import { tr } from './i18n.js';
import { OBJETOS } from './roteiro.js';
import { MODELOS } from './objetos.js';
import { canvasTex } from './materials.js';
import { plane, makeFlame, BOARD_LETTERS } from './world.js';

const PI = Math.PI, B = H.BOARD, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), S = (k) => ((k = clamp(k, 0, 1)), k * k * (3 - 2 * k)), CHAO = 6, LADO = 2.5;
export const MARCAS = [[-0.86, -0.46], [0.86, -0.46], [0, 0.94]].map(([x, z]) => [B.x + x, CHAO + 0.004, B.z + z]);
const LUGAR = [B.x, 9.27], NOME = [...'ASHLEY'], PASSOS = [...NOME, 'ADEUS'], DURA = 7.5;

// giz riscado à mão: dois anéis, três marcas, traços até a mesa
const gizTex = () => canvasTex(1024, 1024, (g, w) => {
  g.clearRect(0, 0, w, w); const e = w / LADO, c = w / 2; let s = 7; const r = () => ((s = (s * 16807) % 2147483647), s / 2147483647), traco = (f, n, larg = 5, a = 0.5) => { for (let v = 0; v < 3; v++) { const d1 = r() * 6, d2 = r() * 6; for (let i = 0; i < n; i++) { if (r() < 0.1) continue; const k = i / n, [x0, y0] = f(k), [x1, y1] = f((i + 1) / n), q = Math.sin(k * 9 + d1) * 2.4 + Math.sin(k * 23 + d2) * 1.3; g.strokeStyle = `rgba(214,206,190,${(a * (0.35 + r() * 0.65)).toFixed(3)})`; g.lineWidth = larg * (0.4 + r() * 0.7); g.beginPath(); g.moveTo(x0 + q, y0 - q); g.lineTo(x1 + q, y1 - q); g.stroke(); } } };
  const anel = (x, y, R, n, l, a) => { const o = r() * 6.28; traco((k) => [x + Math.cos(o + k * 6.36) * R, y + Math.sin(o + k * 6.36) * R], n, l, a); }, reta = (x0, y0, x1, y1, l, a) => traco((k) => [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k], 40, l, a); g.lineCap = 'round';
  anel(c, c, 1.16 * e, 260, 5.5, 0.5); anel(c, c, 1.08 * e, 240, 2.6, 0.34); const P = MARCAS.map(([x, , z]) => [c + (x - B.x) * e, c + (z - B.z) * e]);
  for (const [i, [x, y]] of P.entries()) { g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.beginPath(); g.arc(x, y, 0.2 * e, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; anel(x, y, 0.2 * e, 90, 5.5, 0.62); anel(x, y, 0.165 * e, 70, 2, 0.3); const [u, v] = P[(i + 1) % 3], d = Math.hypot(u - x, v - y), k = (0.2 * e) / d; reta(x + (u - x) * k, y + (v - y) * k, u - (u - x) * k, v - (v - y) * k, 3.4, 0.36); }
  /* duas marcas de joelho, gastas, de frente para as letras */ for (const s of [-1, 1]) { anel(c + s * 0.15 * e, c + (LUGAR[1] - B.z) * e, 0.085 * e, 46, 9, 0.2); anel(c + s * 0.15 * e, c + (LUGAR[1] - B.z) * e, 0.045 * e, 30, 12, 0.14); }
  // riscos curtos entre os dois anéis, como os dias contados por ela
  for (let i = 0; i < 66; i++) { const a = (i / 66) * 6.283 + r() * 0.03, q = i % 5 === 4 ? 0.5 : 0; reta(c + Math.cos(a - q * 0.06) * 1.09 * e, c + Math.sin(a - q * 0.06) * 1.09 * e, c + Math.cos(a + q * 0.1) * 1.15 * e, c + Math.sin(a + q * 0.1) * 1.15 * e, 2.2, 0.3); }
  for (let i = 0; i < 2600; i++) { const a = r() * 6.283, R = (0.9 + r() * 0.34) * e; g.fillStyle = `rgba(214,206,190,${(r() * 0.16).toFixed(3)})`; g.fillRect(c + Math.cos(a) * R, c + Math.sin(a) * R, 1.6, 1.6); }
});

export const RITUAL = {
  get mesa() { return (this.E.mesa ||= [null, null, null]); },
  // o círculo só existe na história, a partir do último capítulo. O tabuleiro fica virado para quem se ajoelha
  montaRitual() {
    const { world } = this; if (this.E.cap < 6) return; const t = gizTex(), m = plane(t, LADO, LADO, { alpha: 1 }); m.rotation.x = -PI / 2; m.castShadow = false; m.material.emissive = new THREE.Color('#ff5a14'); m.material.emissiveMap = t; m.material.emissiveIntensity = 0; this.poe('cen_giz', m, B.x, CHAO + 0.006, B.z); this.giz = m.material; world.board.rotation.y = PI + 0.05;
    this.fogos = MARCAS.map(([x, y, z], i) => { const g = new THREE.Group(); for (let j = 0; j < 7; j++) { const f = makeFlame(), a = j * 2.4 + i, r = j ? 0.05 + 0.045 * Math.sqrt(j) : 0; f.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); f.userData = { k: 1.5 + ((j * 5) % 4) * 0.5, p: j * 1.9 + i }; g.add(f); } g.visible = false; this.poe('cen_fogo' + i, g, x, y, z); return { g, k: 0, v: 0 }; });
  },
  // o fogo das marcas: v é onde cada um quer chegar
  ardeMarcas(dt) {
    const c = this.cam.position, t = this.t; let soma = 0; for (const q of this.fogos || []) { q.k += clamp(q.v - q.k, -dt * 1.2, dt * 1.8); soma += q.k; q.g.visible = q.k > 0.01; if (q.g.visible) for (const f of q.g.children) { const d = f.userData, h = q.k * d.k; f.scale.set(h, h * (1 + 0.25 * Math.sin(t * 13 + d.p)), h); f.lookAt(c.x, f.getWorldPosition(new THREE.Vector3()).y, c.z); } } if (this.giz) this.giz.emissiveIntensity = (soma / 3) * (2.2 + Math.sin(t * 9) * 0.4);
  },
  // o que Ethan pode pôr na marca i: cada marca livre mostra uma das coisas que ele carrega
  paraPor(i) { const { E } = this, livres = [0, 1, 2].filter((k) => !this.mesa[k]), k = livres.indexOf(i); return k < 0 || !E.itens.length ? null : E.itens[k % E.itens.length]; },
  // usado por main.js com a mão que tira do bolso e coloca (pegar.js)
  paraMarca(i) {
    const o = this.paraPor(i); if (!o) return null; const m = MODELOS[o](), [x, y, z] = MARCAS[i], sai = () => this.tira('pondo'); m.rotation.y = this.giroDe(x, z); m.visible = false; this.poe('pondo', m, x, y, z);
    return { c: { m, pega: o }, sai, use: () => { const { E } = this; sai(); const n = E.itens.indexOf(o); if (n < 0) return; E.itens.splice(n, 1); this.mesa[i] = o; this.poeObjeto(o, 1); this.sfx('click', x, y, z, 0.7, { ref: 2, livre: 1, rate: 0.62 }); this.ouviu(x, y, z, 5); this.salva(1); } };
  },
  // o ritual só se faz do lado em que as letras ficam de pé
  ladoCerto() { const { me } = this; return me.z < B.z - 0.3 && Math.abs(me.x - B.x) < 0.35 + (B.z - me.z) * 1.1; },
  giroDe: (x, z) => Math.atan2(B.x - x, LUGAR[1] - z),
  alvosRitual() {
    const { me, E } = this, M = this.mesa, o = []; if (H.levelOf(me.y) < 2) return o; const faltam = M.filter((q) => !q).length, b = { x: B.x, y: B.y, z: B.z, r: 2.2 };
    if (!faltam) { if (this.ladoCerto()) o.push({ id: 'ritual', hold: DURA, label: 'Segure para fazer o ritual', ...b, bias: -0.3 }); else o.push({ id: 'falta', mute: 1, label: 'Vá para o lado em que dá para ler as letras', ...b }); return o; }
    MARCAS.forEach(([x, y, z], i) => { if (M[i]) return; const q = this.paraPor(i); o.push(q ? { id: 'marca:' + i, label: tr('Colocar: {o}', { o: tr(OBJETOS[q]).toLowerCase() }), x, y: y + 0.05, z, r: 2, bias: -0.06 } : { id: 'falta', mute: 1, label: 'Falta uma coisa dela aqui', x, y: y + 0.05, z, r: 2 }); });
    o.push({ id: 'falta', mute: 1, label: E.itens.length ? 'Coloque uma coisa em cada marca do círculo' : tr('Faltam {n} de 3 em volta do tabuleiro', { n: faltam }), ...b }); return o;
  },
  // procurar, colocar, fazer o ritual. Devolve se as três são as certas
  async ritual() {
    const { me, E, cac: C, audio, world } = this, M = this.mesa, pronto = () => M.every((q) => q), L = world.board.planchette, casa = L.position.clone(), giro0 = L.rotation.z; let era; this.ritK = 0;
    this.fundo((function* (h) { for (;;) { const p = pronto(); if (p !== era) { era = p; if (p) h.obj('Faça o ritual no tabuleiro.'); else h.obj('Ache três coisas de Ashley e coloque em volta do tabuleiro.'); } yield 0.2; } })(this));
    const em = (l) => [BOARD_LETTERS[l][0] * 0.55, BOARD_LETTERS[l][1] * 0.372], alvo = (p) => { const u = p * PASSOS.length, i = Math.min(PASSOS.length - 1, Math.floor(u)), a = i ? em(PASSOS[i - 1]) : [0, 0], b = em(PASSOS[i]), k = S((u - i) / 0.62); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, i, k]; }, v = new THREE.Vector3();
    const curva = { b: 0, x: 0, z: 1 }, mao = { k: 0, p: (q, o) => { L.getWorldPosition(v); const s = q === 'D' ? -1 : 1; return o.set(v.x + s * 0.045, v.y + 0.018, v.z - 0.05); } }; let olha = null, k = 0, letra = -1, x0 = null, t = this.t, coracao = 0;
    this.fundo((function* (h) {
      for (;;) {
        const dt = Math.min(0.05, h.t - t), on = h.seg === 'ritual' && !h.morte; t = h.t; k = clamp(k + (on ? dt / 0.7 : -dt / 0.45), 0, 1); const e = S(k);
        if (on && !olha) { olha = h.forca = { x: B.x, y: B.y, z: B.z + 0.05, k: 5 }; x0 = [me.x, me.z]; me.crouch = true; me.abaixa = 0.1; h.maosEu = mao; h.cata.curva = curva; audio.loop('fogo', 'fire', 0.02, { fade: 0.6 }); audio.loop('peito', 'heart', 0.5, { fade: 1 }); coracao = 1; }
        if (!on && olha) { if (h.forca === olha) h.forca = null; olha = null; if (!h.feito.ritual && !h.morte) h.api.warn('Segure até o ponteiro chegar ao adeus.', 4); me.crouch = false; me.abaixa = 0; }
        if (on && k < 1) { [me.x, me.z] = H.collide(x0[0] + (LUGAR[0] - x0[0]) * e, x0[1] + (LUGAR[1] - x0[1]) * e, me.y, H.PLAYER_R - 0.05, world.passa); }
        mao.k = S((k - 0.35) / 0.65); curva.b = 0.62 * e; if (k === 0 && h.maosEu === mao) { h.maosEu = null; h.cata.curva = null; }
        // solto, o ritual volta para a última letra
        const p = on ? h.prog : h.ritK; if (on && k > 0.6) { const [x, z, i, q] = alvo(p); olha.x = B.x - x * 0.5; olha.z = B.z + 0.02 - z * 0.5; L.position.x += (x - L.position.x) * (1 - Math.exp(-dt * 9)); L.position.z += (z - L.position.z) * (1 - Math.exp(-dt * 9)); L.rotation.z = giro0 - L.position.x * 0.8;
          if (i !== letra && q > 0.05) { letra = i; h.ritK = i / PASSOS.length; h.sfx('scrape', B.x, B.y, B.z, 0.9, { ref: 2, livre: 1, rate: 1.1 }); h.api.phrase(i < NOME.length ? NOME.slice(0, i + 1).join(' ') : 'ADEUS'); if (i === 3) h.ouviu(B.x, B.y, B.z, 16); if (i % 2 && i < 6) { h.fogos[(i - 1) / 2].v = 1; h.sfx('ignite', ...MARCAS[(i - 1) / 2], 0.9, { ref: 2, livre: 1, rate: 0.9 + i * 0.05 }); } } }
        if (!on && k < 0.05 && letra >= 0) { letra = -1; h.api.phrase(''); L.position.lerp(casa, 1); } const acesas = h.fogos.reduce((s, q) => s + q.k, 0) / 3; h.brasa = on ? S((p - 0.84) / 0.16) * 0.7 : Math.max(0, h.brasa - dt); audio.loop('fogo', 'fire', Math.min(0.75, acesas * 0.6 + h.brasa * 0.3)); if (coracao && k === 0) { coracao = 0; audio.end('peito', 0.8); }
        const l = world.lamps.find((q) => q.id === 'velas'); l.acesa = Math.max(acesas * 1.5, 0); h.ardeMarcas(dt); yield null;
      }
    })(this));
    await this.ate(() => this.feito.ritual); this.fundos.clear(); C.desliga(); this.api.phrase(''); this.dyn = null; this.barulho = false; this.forca = null; this.maosEu = null; this.cata.curva = null; me.crouch = false; me.abaixa = 0; me.preso = true; audio.end('peito', 0.5); world.lamps.find((q) => q.id === 'velas').acesa = 0;
    for (const q of this.fogos) q.v = 1; let u = this.t; this.fundo((function* (h) { for (;;) { const dt = h.t - u; u = h.t; if (h.brasa < 0.3) for (const q of h.fogos) q.v = 0; h.ardeMarcas(dt); yield null; } })(this)); return E.certos.every((o) => M.includes(o));
  },
};

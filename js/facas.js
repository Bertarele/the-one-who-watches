// O jogo de facas da cozinha: cinco, penduradas num painel de madeira em cima da bancada. Do capítulo da faca em diante falta a do meio,
// a mesma que Ashley carrega. No lugar dela sobra a madeira clara que a lâmina cobriu por anos.
import * as THREE from 'three';
import * as H from '../shared/house.js';
import { Builder } from './builder.js';

const LUGAR = { x: 4.4, y: 1.208, z: 0.07 }, PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// c: comprimento da lâmina; l: largura; cabo: comprimento do cabo; ponta: 0 reta, como a do cutelo
const JOGO = [{ x: -0.245, c: 0.15, l: 0.074, cabo: 0.11, ponta: 0 }, { x: -0.125, c: 0.2, l: 0.03, cabo: 0.115, ponta: 0.25 }, { x: 0, c: 0.2, l: 0.045, cabo: 0.115, ponta: 1 }, { x: 0.118, c: 0.15, l: 0.024, cabo: 0.105, ponta: 1.3 }, { x: 0.222, c: 0.1, l: 0.021, cabo: 0.095, ponta: 1 }], LEVADA = 2;
// a lâmina de ponta para baixo, com o dorso reto e o fio curvo. f: folga em volta, para a marca na madeira
function lamina({ c, l, ponta }, f = 0) { const s = new THREE.Shape(), a = -l / 2 - f, b = l / 2 + f, t = -c - f; s.moveTo(a, f); s.lineTo(b, f); if (!ponta) { s.lineTo(b, t); s.lineTo(a, t); } else { const k = Math.min(0.62, 0.3 * ponta); s.lineTo(b, t * (1 - k)); s.quadraticCurveTo(b - l * 0.12, t * (1 - k * 0.3), a + l * 0.06, t); s.lineTo(a, t * 0.97); } s.lineTo(a, f); return s; }
function cabo({ cabo: c, l }, f = 0) { const w = Math.min(0.027, l * 0.5 + 0.009) / 2 + f, s = new THREE.Shape(); s.moveTo(-w, -f); s.lineTo(w, -f); s.quadraticCurveTo(w * 0.72, c * 0.45, w, c * 0.86); s.quadraticCurveTo(w, c + f, 0, c + f); s.quadraticCurveTo(-w, c + f, -w * 0.94, c * 0.86); s.quadraticCurveTo(-w * 0.8, c * 0.45, -w, -f); return s; }
export function facas3D(falta) {
  const B = new Builder(), ext = (s, d) => new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: 0.0006, bevelSize: 0.0006, bevelSegments: 1, curveSegments: 10 }), Y = 0.035;
  B.box('movel', 0.62, 0.38, 0.016, 0, 0, 0.008, '#3d2a1c'); for (const s of [-1, 1]) { B.box('movel', 0.644, 0.016, 0.024, 0, s * 0.19, 0.012, '#2a1b12'); B.box('movel', 0.016, 0.38, 0.024, s * 0.314, 0, 0.012, '#2a1b12'); }
  for (const [i, q] of JOGO.entries()) {
    // a sombra clara na madeira existe atrás de todas; só aparece inteira onde falta a faca
    for (const s of [lamina(q, 0.004), cabo(q, 0.004)]) B.geo('movel', new THREE.ShapeGeometry(s, 10), B.M(q.x, Y, 0.0166), i === LEVADA && falta ? '#c49a66' : '#8d6a45');
    if (i === LEVADA && falta) continue;
    B.geo('metal', ext(lamina(q), 0.0018), B.M(q.x, Y, 0.0245), '#c9cdd2'); B.geo('liso', ext(cabo(q), 0.015), B.M(q.x, Y + 0.002, 0.018), '#1c1412'); B.box('metal', Math.min(0.03, q.l + 0.003), 0.011, 0.019, q.x, Y + 0.002, 0.0255, '#9da1a5');
    for (const k of [0.25, 0.55, 0.82]) B.cyl('metal', 0.0032, 0.0032, 0.0012, q.x, Y + q.cabo * k, 0.0342, '#b9bdc1', PI / 2);
  }
  // as duas réguas de ferro que seguram as lâminas, e os ganchos de cada faca
  B.box('metal', 0.56, 0.012, 0.004, 0, Y - 0.03, 0.0215, '#55585a'); for (const q of JOGO) for (const s of [-1, 1]) B.cyl('metal', 0.0026, 0.0026, 0.016, q.x + s * (q.l / 2 + 0.006), Y - 0.012, 0.024, '#7d8083', PI / 2);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) B.cyl('metal', 0.0045, 0.0045, 0.003, sx * 0.288, sy * 0.168, 0.0172, '#6d7073', PI / 2); return B.build();
}

export const FACAS = {
  poeFacas() { this.poe('cen_facas', facas3D(this.E.cap >= 5), LUGAR.x, LUGAR.y, LUGAR.z); },
  // ele entra na cozinha depois da mensagem dela: o olhar vai sozinho até o painel, chega perto do espaço vazio, e ele entende
  async contaFacas() {
    const { me, E, api } = this, longe = () => Math.hypot(me.x - LUGAR.x, me.z - LUGAR.z), livre = () => this.sala === 'cozinha' && longe() < 4.4 && me.x < 5.35 && me.z > 0.7 && this.livrePara() && !this.emCaca && !this.jogando() && !this.falando && !this.forca && !this.exame?.a && !this.cel.aberto && !(this.cac.on && this.cac.dist < 7) && !H.barreiras(me, { ...LUGAR, z: 0.35 }, 0, this.world.isOpen);
    if (E.f.facaVista) return; let t = 0; await this.ate(() => { t = livre() ? t + 1 / 60 : 0; return t > 0.35; }); E.f.facaVista = 1; me.preso = true; me.run = me.crouch = false; this.forca = { x: LUGAR.x, y: LUGAR.y - 0.02, z: LUGAR.z, k: 4.6 }; await this.w(0.3); api.fov(clamp((2 * Math.atan(0.72 / longe()) * 180) / PI, 27, 58)); this.sfx('puxafaca', LUGAR.x, LUGAR.y, LUGAR.z, 0.18, { ref: 1.5, rate: 0.8 }); await this.w(0.75); await this.fala('c4b'); await this.w(0.25); this.forca = null; me.preso = false; api.fov(74); this.salva(1);
  },
};

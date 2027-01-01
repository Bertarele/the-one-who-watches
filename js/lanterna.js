// A lanterna de Ethan: alumínio preto, empunhadura recartilhada, aletas na cabeça, anel de latão, aro de aço e clipe.
// O eixo é o y, com a lente para cima; o meio da empunhadura fica perto do zero.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lit, canvasTex } from './materials.js';

const PI = Math.PI, v2 = (l) => l.map(([r, y]) => new THREE.Vector2(r, y));
// perfil girado, com as quinas vivas: cada trecho tem os próprios vértices
const torno = (l, n = 40) => mergeGeometries(l.slice(1).map((b, i) => new THREE.LatheGeometry(v2([l[i], b]), n)));
const geo = {}, G = (k, f) => (geo[k] ||= f());
// losangos do recartilho: a altura vai no relevo, e o fundo dos sulcos é mais escuro
let _rec; const recartilho = () => (_rec ||= [false, true].map((cor) => { const t = canvasTex(64, 64, (g) => { const im = g.createImageData(64, 64); for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const a = Math.abs((((x + y) / 64) % 1) - 0.5) * 2, b = Math.abs(((((x - y) / 64) % 1) + 1) % 1 - 0.5) * 2, h = Math.min(1, Math.min(1 - a, 1 - b) * 2.6), v = Math.round(255 * (cor ? 0.34 + 0.66 * h : h)); im.data.set([v, v, v, 255], (y * 64 + x) * 4); } g.putImageData(im, 0, 0); }, cor); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(18, 16); return t; }));
// o que se vê dentro da cabeça acesa: o ponto do led e os anéis do refletor em volta
let _luz; const clarao = () => (_luz ||= canvasTex(128, 128, (g) => { const q = g.createRadialGradient(64, 64, 2, 64, 64, 64); q.addColorStop(0, '#ffffff'); q.addColorStop(0.2, '#fffaf0'); q.addColorStop(0.34, '#e0c795'); q.addColorStop(0.55, '#f7e6bf'); q.addColorStop(0.82, '#c9ab74'); q.addColorStop(1, '#8a7046'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }));

export function lanternaMalha() {
  const o = new THREE.Group(), [alt, cor] = recartilho(), M = (q, rough = 0.42, metal = 0.55, e = {}) => lit(new THREE.MeshStandardMaterial({ color: q, roughness: rough, metalness: metal, ...e })), p = (g, m, sombra = true) => { const a = new THREE.Mesh(g, m); a.castShadow = sombra; a.receiveShadow = true; o.add(a); return a; };
  const preto = M('#2b2e33'), aco = M('#a4a9b0', 0.26, 0.7), latao = M('#b98d4c', 0.3, 0.65), borracha = M('#15161a', 0.85, 0), grafite = M('#3a3e45', 0.5, 0.5, { map: cor, bumpMap: alt, bumpScale: 1.6 });
  // tampa de trás com o botão de borracha, e a cabeça com as aletas
  p(G('preto', () => mergeGeometries([
    torno([[0.0098, -0.079], [0.0124, -0.079], [0.0139, -0.077], [0.0139, -0.0655], [0.0128, -0.0648], [0.0128, -0.0632], [0.0143, -0.0624], [0.0143, -0.0588], [0.0136, -0.058]]),
    torno([[0.0136, 0.011], [0.0144, 0.0118], [0.0144, 0.0328], [0.0136, 0.0336]]),
    torno([[0.0136, 0.0372], [0.0158, 0.0392], [0.0186, 0.0402], [0.0186, 0.0424], [0.0164, 0.043], [0.0164, 0.0448], [0.019, 0.0454], [0.019, 0.0476], [0.0168, 0.0482], [0.0168, 0.05], [0.0194, 0.0506], [0.0194, 0.0528], [0.0172, 0.0534], [0.0172, 0.0552], [0.0198, 0.0558], [0.0202, 0.0585], [0.0232, 0.0725], [0.0236, 0.0745], [0.0236, 0.0875]]),
  ])), preto);
  p(G('punho', () => new THREE.LatheGeometry(v2([[0.0141, -0.058], [0.0141, 0.011]]), 40)), grafite);
  p(G('borracha', () => mergeGeometries([torno([[0, -0.0812], [0.006, -0.0808], [0.0092, -0.0792], [0.0098, -0.0775]], 24), new THREE.SphereGeometry(0.0046, 18, 10).scale(1, 1.25, 0.5).translate(0, 0.0222, 0.0143)])), borracha);
  p(G('latao', () => mergeGeometries([torno([[0.0136, 0.0336], [0.0149, 0.0341], [0.0149, 0.0367], [0.0136, 0.0372]]), new THREE.TorusGeometry(0.0054, 0.0007, 8, 24).scale(1, 1.22, 1).translate(0, 0.0222, 0.0143)])), latao);
  // aro da lente, com os dentes, e o clipe de bolso
  p(G('aco', () => { const l = [torno([[0.0236, 0.0875], [0.0243, 0.0882], [0.0243, 0.0952], [0.0236, 0.096], [0.0208, 0.096], [0.0203, 0.0935]])]; for (let i = 0; i < 8; i++) { const a = new THREE.CylinderGeometry(0.0239, 0.0243, 0.0026, 5, 1, true, 0, 0.42), b = new THREE.CylinderGeometry(0.0209, 0.0209, 0.0026, 5, 1, true, 0, 0.42), c = new THREE.RingGeometry(0.0209, 0.0239, 5, 1, 0, 0.42); b.index.array.reverse(); b.attributes.normal.array.forEach((v, j, l) => { l[j] = -v; }); c.rotateX(-PI / 2).rotateY(-PI / 2).translate(0, 0.0013, 0); for (const q of [a, b, c]) l.push(q.translate(0, 0.0973, 0).rotateY((i * PI) / 4)); for (const s of [0, 1]) l.push(new THREE.PlaneGeometry(0.003, 0.0026).rotateY(s ? PI : 0).translate(0.0224, 0.0973, 0).rotateY(-PI / 2 + s * 0.42 + (i * PI) / 4)); }
    const s = new THREE.Shape(); s.moveTo(0.0134, -0.0575); s.lineTo(0.0178, -0.0575); s.quadraticCurveTo(0.0192, -0.0572, 0.0192, -0.055); s.lineTo(0.0162, -0.004); s.quadraticCurveTo(0.0162, 0.0005, 0.0188, 0.0035); s.lineTo(0.0178, 0.0042); s.quadraticCurveTo(0.015, 0.001, 0.0151, -0.004); s.lineTo(0.018, -0.055); s.lineTo(0.0176, -0.0562); s.lineTo(0.0134, -0.0562); l.push(new THREE.ExtrudeGeometry(s, { depth: 0.0066, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -0.0033).rotateY(PI / 2)); for (const q of l) { q.deleteAttribute('uv'); } return mergeGeometries(l.map((q) => (q.index ? q.toNonIndexed() : q))); }), aco);
  // refletor, led e vidro
  p(G('refletor', () => new THREE.LatheGeometry(v2([[0.0035, 0.0735], [0.0075, 0.0755], [0.0125, 0.0795], [0.0168, 0.0855], [0.0205, 0.0937]]).reverse(), 32)), M('#c9ced4', 0.16, 0.75, { side: THREE.DoubleSide }), false);
  p(G('led', () => new THREE.BoxGeometry(0.005, 0.0012, 0.005).translate(0, 0.0742, 0)), M('#d8c04a', 0.6, 0), false);
  p(G('vidro', () => new THREE.CircleGeometry(0.0206, 32).rotateX(-PI / 2).translate(0, 0.0941, 0)), lit(new THREE.MeshStandardMaterial({ color: '#9fb4bd', roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.16, depthWrite: false })), false);
  const lente = (o.userData.lente = new THREE.Mesh(G('lente', () => new THREE.CircleGeometry(0.0203, 32).rotateX(-PI / 2).translate(0, 0.0945, 0)), new THREE.MeshBasicMaterial({ color: 0xfff0d0, map: clarao() }))); lente.visible = false; o.add(lente); return o;
}
// no chão, deitada, com a lente para o -z e apoiada no aro
export function lanterna3D() { const g = new THREE.Group(), o = lanternaMalha(); o.remove(o.userData.lente); o.rotation.set(-PI / 2, 0, 0); o.position.y = 0.0245; o.rotation.z = 0; g.add(o); return g; }

// O círculo pequeno em tudo o que dá para usar e não sai do lugar: aparece quando Ethan chega perto e abre um anel no que está na mira.
// Fica no lugar da mão (maçaneta, puxador), na profundidade certa: o que está atrás de um móvel ou de uma parede não aparece.
import * as THREE from 'three';
import * as H from '../shared/house.js';

const N = 32, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), _v = new THREE.Vector3();
// quanto cada um vem para a frente na profundidade, em metros: o meio de um armário ou de uma cama fica dentro do móvel
const FRENTE = { door: 0.07, gav: 0.06, c: 0.09, int: 0.06, hide: 0.5 };

export class Pontos {
  constructor(scene) {
    const g = new THREE.BufferGeometry(); this.a = {}; for (const [n, q] of [['position', 3], ['d', 3]]) { this.a[n] = new THREE.BufferAttribute(new Float32Array(N * q), q).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, this.a[n]); }
    this.u = { alt: { value: 720 } }; this.l = new Map(); g.setDrawRange(0, 0);
    this.o = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, toneMapped: false,
      vertexShader: `uniform float alt; attribute vec3 d; varying vec2 k; varying float t;
        void main(){ vec4 m = viewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * m; vec4 f = projectionMatrix * vec4(m.xy, min(m.z + d.z, -.06), 1.); gl_Position.z = f.z / f.w * gl_Position.w;
          k = d.xy; t = max(11., alt * .032 * clamp(1.25 / max(-m.z, .1), .8, 1.2)); gl_PointSize = t; }`,
      // um ponto claro de beirada escura, para se ver no branco e no preto; na mira ele ganha o anel
      fragmentShader: `varying vec2 k; varying float t; void main(){ float r = length(gl_PointCoord - .5) * t, e = .7, R = t * .5, c = R * mix(.3, .25, k.y), a = mix(R * .36, R * .74, k.y), w = max(.55, R * .07);
          float p = smoothstep(c + e, c - e, r), anel = smoothstep(w + e, w - e, abs(r - a)) * k.y, luz = max(p, anel * .9), preto = max(smoothstep(c + e + R * .34, c + R * .1, r), smoothstep(w + e + R * .17, w + R * .05, abs(r - a)) * k.y) * .78, o = max(luz, preto);
          gl_FragColor = vec4(mix(vec3(0.), vec3(1., .95, .84), luz / max(o, .001)), o * k.x); }` }));
    this.o.frustumCulled = false; this.o.renderOrder = 30; this.o.visible = false; scene.add(this.o);
  }
  // onde fica o círculo de cada coisa
  lugar(t, tipo, me, maca, world) {
    if (t.p) return _v.copy(t.p); const id = t.id.slice(tipo.length + 1);
    if (tipo === 'door') { const P = world.doors[id]; if (P) { const q = maca.punho(P, me.x, me.z); return _v.set(q.x, q.y, q.z); } }
    if (tipo === 'hide') { const h = H.HIDES.find((q) => q.id === id), dx = h.ex - h.x, dz = h.ez - h.z, L = Math.hypot(dx, dz) || 1, s = Math.min(L * 0.5, { mesa: 0.5, cama: 0.55, banheira: 0.3, carro: 0.6 }[h.n] || 0.3); return _v.set(t.x + (dx / L) * s, t.y, t.z + (dz / L) * s); }
    return _v.set(t.x, t.y, t.z);
  }
  // alvos: o que dá para usar agora, ou null quando as mãos ou a cena não deixam. foco: o que está na mira
  passa(dt, alvos, foco, me, maca, world, alt) {
    for (const p of this.l.values()) p.on = false;
    if (alvos) for (const t of alvos) {
      if (!t.id || t.id === 'none' || t.item) continue; /* o que se pega não leva círculo: o próprio objeto brilha (realce, em objetos.js) */ const tipo = t.id.includes(':') ? t.id.slice(0, t.id.indexOf(':')) : t.id, v = this.lugar(t, tipo, me, maca, world), g = Math.hypot(v.x - me.x, v.z - me.z), R = t.r || 2, k = clamp((R + 0.3 - g) / 0.35, 0, 1); if (!k || !H.alcanca(me, t, world.isOpen, tipo === 'door' ? t.id.slice(5) : t.id === 'force' ? 'quarto' : '')) continue;
      let p = this.l.get(t.id); if (!p) { if (this.l.size >= N) continue; this.l.set(t.id, (p = { k: 0, f: 0, v: new THREE.Vector3() })); } p.on = true; p.a = k * (t.id.startsWith('gav:') && t.ab ? 0.45 : 0.8); p.v.copy(v); p.b = FRENTE[tipo] ?? 0.16; p.foco = foco?.id === t.id;
    }
    let n = 0; const A = this.a.position.array, D = this.a.d.array, e = (s) => 1 - Math.exp(-dt / s);
    for (const [id, p] of this.l) { p.k += ((p.on ? (p.foco ? 1 : p.a) : 0) - p.k) * e(p.on ? 0.16 : 0.08); p.f += ((p.on && p.foco ? 1 : 0) - p.f) * e(0.07); if (!p.on && p.k < 0.02) { this.l.delete(id); continue; } p.v.toArray(A, n * 3); D[n * 3] = p.k; D[n * 3 + 1] = p.f; D[n * 3 + 2] = p.b; n++; }
    this.o.visible = n > 0; this.o.geometry.setDrawRange(0, n); if (n) this.a.position.needsUpdate = this.a.d.needsUpdate = true; this.u.alt.value = alt;
  }
}

// Partículas: poeira no ar, brasas, fumaça, gotas, respingos e a cinza que acompanha Ashley.
import * as THREE from 'three';
import { LUZ, U } from './materials.js';

const MAXP = 420;
const R = (a = 0, b = 1) => a + Math.random() * (b - a);

export class Particulas {
  constructor(scene) {
    this.scene = scene; this.t = 0; this.alt = { value: 700 }; this.acs = 0; this.acf = 0; this.ac = 0;
    // poeira: uma nuvem que se repete em volta da câmera, iluminada pelas lâmpadas, janelas e lanternas
    const n = 1100, g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), s = new Float32Array(n * 2); for (let i = 0; i < n; i++) { p[i * 3] = Math.random(); p[i * 3 + 1] = Math.random(); p[i * 3 + 2] = Math.random(); s[i * 2] = Math.random(); s[i * 2 + 1] = Math.random(); }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('s', new THREE.BufferAttribute(s, 2));
    this.pu = { ...U, alt: this.alt, cai: { value: 0 }, forca: { value: 1 } };
    this.po = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.pu, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `${LUZ} uniform vec4 uSP[3], uSD[3]; uniform vec3 uSC[3]; uniform float alt, cai, forca; attribute vec2 s; varying vec3 c;
        void main(){ vec3 B = vec3(8., 3.4, 8.), o = position * B; float t = uTime * (.6 + s.x * .8); o += vec3(sin(t * .37 + s.y * 40.) * .35 + t * .025, sin(t * .23 + s.x * 30.) * .22 - uTime * (.012 + cai * (.12 + s.x * .1)), cos(t * .31 + s.y * 23.) * .35); vec3 p = cameraPosition + mod(o - cameraPosition, B) - B * .5; vec3 l = vec3(0.);
          for (int n = 0; n < 3; n++) { vec3 q = p - uSP[n].xyz; float r = length(q); if (r > uSP[n].w) continue; float e = smoothstep(uSD[n].w, mix(uSD[n].w, 1., .6), dot(q / max(r, .01), uSD[n].xyz)); l += uSC[n] * e / max(.5, r) * .34; }
          for (int n = 0; n < 8; n++) { float r = distance(uLP[n].xyz, p); if (r > uLP[n].w) continue; float w = 1. - r * r / (uLP[n].w * uLP[n].w); l += uLC[n] * lampVis(n, p, uLP[n].xyz) * w * w / (.35 + r * r) * .5; }
          for (int n = 0; n < 3; n++) l += uWC * janela(n, p) * 1.6;
          vec4 m = viewMatrix * vec4(p, 1.); float z = -m.z, f = smoothstep(.25, .8, z) * smoothstep(4., 2.8, z); f *= .55 + .45 * sin(uTime * (1. + s.x * 2.) + s.y * 60.); float tam = (.0022 + .0052 * s.x * s.x) * (1. + cai * .8) * alt / max(z, .1), k = min(1., tam / 1.4); gl_PointSize = max(1.4, tam); c = min(l, vec3(3.)) * f * k * k * forca * (.4 + s.y); gl_Position = projectionMatrix * m; if (dot(c, vec3(1.)) < .002) gl_Position = vec4(2., 2., 2., 1.); }`,
      fragmentShader: 'varying vec3 c; void main(){ float r = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(c, smoothstep(1., .25, r)); }' })); this.po.frustumCulled = false; this.po.renderOrder = 8; scene.add(this.po); this.n = n;

    // partículas com vida própria, calculadas uma a uma
    this.v = []; const a = (this.at = { position: 3, cor: 4, d: 2 }), h = (this.g2 = new THREE.BufferGeometry()); for (const k in a) { a[k] = new THREE.BufferAttribute(new Float32Array(MAXP * a[k]), a[k]); a[k].usage = THREE.DynamicDrawUsage; h.setAttribute(k, a[k]); }
    this.pt = new THREE.Points(h, new THREE.ShaderMaterial({ uniforms: { alt: this.alt }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: 'uniform float alt; attribute vec4 cor; attribute vec2 d; varying vec4 c; varying float f; void main(){ c = cor; f = d.y; vec4 m = modelViewMatrix * vec4(position, 1.); gl_PointSize = clamp(d.x * alt / max(.1, -m.z), 1.2, 260.); gl_Position = projectionMatrix * m; }',
      // f: 0 ponto macio, 1 risco em pé (gota caindo), 2 fumaça
      fragmentShader: 'varying vec4 c; varying float f; void main(){ vec2 p = (gl_PointCoord - .5) * 2.; if (f > .5 && f < 1.5) p.x *= 6.; float r = length(p), a = f > 1.5 ? pow(max(0., 1. - r), 1.6) : smoothstep(1., .2, r); gl_FragColor = vec4(c.rgb * a, c.a * a); }' })); this.pt.frustumCulled = false; this.pt.renderOrder = 9; scene.add(this.pt);
  }
  add(o) { if (this.v.length < MAXP) this.v.push({ vx: 0, vy: 0, vz: 0, g: 0, ar: 0, vida: 1, t: 0, tam: 0.01, cr: 0, f: 0, mexe: 0, a: 0, ...o }); }
  // quanto de luz chega num ponto (estimativa simples para gotas e fumaça)
  luz(x, y, z) { let l = 0.012; for (let i = 0; i < 8; i++) { const p = U.uLP.value[i], d2 = (p.x - x) ** 2 + (p.y - y) ** 2 + (p.z - z) ** 2; if (d2 > p.w * p.w) continue; const w = 1 - d2 / (p.w * p.w), c = U.uLC.value[i]; l += ((c.x + c.y + c.z) / 3) * w * w / (0.35 + d2); } for (let i = 0; i < 3; i++) { const p = U.uSP.value[i], c = U.uSC.value[i].x; if (c <= 0) continue; const d = U.uSD.value[i], X = x - p.x, Y = y - p.y, Z = z - p.z, r = Math.hypot(X, Y, Z) || 0.01, k = (X * d.x + Y * d.y + Z * d.z) / r; if (k > d.w) l += (c * Math.min(1, (k - d.w) / (1 - d.w) * 2)) / Math.max(0.6, r) * 0.25; } return l; }

  brasa(x, y, z, r = 0.2) { const a = R(0, 6.28), q = Math.sqrt(Math.random()) * r, k = R(0.6, 1); this.add({ x: x + Math.cos(a) * q, y, z: z + Math.sin(a) * q, vx: R(-0.15, 0.15), vy: R(0.5, 1.5), vz: R(-0.15, 0.15), g: -0.25, ar: 0.9, vida: R(0.8, 2.4), tam: R(0.004, 0.011), mexe: 2.6, cor: [5.5 * k, 1.9 * k, 0.35 * k], quente: 1 }); }
  fumaca(x, y, z, o = {}) { this.add({ x, y, z, vx: R(-0.03, 0.03), vy: R(0.12, 0.25), vz: R(-0.03, 0.03), ar: 0.4, vida: R(2, 3.6), tam: 0.03, cr: 0.09, f: 2, mexe: 0.35, a: 0.1, lit: 0.05, ...o }); }
  respingo(x, y, z) { const l = Math.min(1.2, this.luz(x, y + 0.1, z)); for (let i = 0; i < 9; i++) { const a = R(0, 6.28), v = R(0.2, 0.75); this.add({ x, y: y + 0.012, z, vx: Math.cos(a) * v, vy: R(0.7, 1.7), vz: Math.sin(a) * v, g: 9.8, vida: R(0.16, 0.34), tam: R(0.003, 0.008), cor: [l * 0.8, l * 0.9, l], piso: y }); } }

  // world: a casa · fogo: 0–1 · ash: {x,y,z,on} · cam
  update(dt, w, cam, o) {
    const t = (this.t += dt); this.pu.cai.value += ((o.cinza || 0) - this.pu.cai.value) * Math.min(1, dt); const V = this.v;
    if (o.casa) for (const q of w.det.perto || []) { if (Math.hypot(q.x - cam.x, q.z - cam.z) > 9) { q.bateu = false; continue; } if (q.bateu) { q.bateu = false; this.respingo(q.x, q.y, q.z); } }
    if (o.fogo > 0.01) { this.acf += dt * (14 + o.fogo * 70); while (this.acf > 1) { this.acf--; this.brasa(o.fx, o.fy, o.fz, 0.24); if (Math.random() < 0.16) this.fumaca(o.fx + R(-0.2, 0.2), o.fy + 0.25, o.fz + R(-0.14, 0.14), { tam: 0.09, cr: 0.22, a: 0.22 * o.fogo, vy: 0.55, lit: 0.09 }); } }
    this.acs += dt; if (this.acs > 0.16) { this.acs = 0; for (const f of o.velas || []) if (Math.hypot(f.x - cam.x, f.z - cam.z) < 5) this.fumaca(f.x, f.y + 0.09, f.z, { tam: 0.012, cr: 0.03, a: 0.07 }); }
    if (o.ash) { this.ac += dt * (o.ash.forte ? 46 : 16); while (this.ac > 1) { this.ac--; const a = R(0, 6.28), r = R(0.08, 0.34); if (Math.random() < 0.8) this.add({ x: o.ash.x + Math.cos(a) * r, y: o.ash.y + R(0.05, 1.5), z: o.ash.z + Math.sin(a) * r, vx: Math.cos(a) * 0.1, vy: R(0.05, 0.4), vz: Math.sin(a) * 0.1, ar: 0.5, vida: R(0.7, 1.9), tam: R(0.004, 0.012), mexe: 1.4, a: 0.95, cor: [0, 0, 0] }); else this.add({ x: o.ash.x + Math.cos(a) * r, y: o.ash.y + R(0.02, 0.5), z: o.ash.z + Math.sin(a) * r, vy: 0.12, ar: 0.6, vida: R(1, 2), tam: 0.12, cr: 0.16, f: 2, a: 0.3, cor: [0, 0, 0], mexe: 0.3 }); } }
    let n = 0; const P = this.at.position.array, C = this.at.cor.array, D = this.at.d.array;
    for (let i = V.length - 1; i >= 0; i--) {
      const q = V[i]; q.t += dt; if (q.t >= q.vida || (q.piso !== undefined && q.y < q.piso)) { V[i] = V[V.length - 1]; V.pop(); continue; }
      const e = Math.exp(-q.ar * dt); q.vx *= e; q.vy = q.vy * e - q.g * dt; q.vz *= e; if (q.mexe) { q.vx += Math.sin(t * 5.1 + i * 1.7 + q.y * 4) * q.mexe * dt; q.vz += Math.cos(t * 4.3 + i * 2.3 + q.y * 5) * q.mexe * dt; } q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
    }
    const put = (x, y, z, r, g, b, a, tam, f) => { if (n >= MAXP) return; P[n * 3] = x; P[n * 3 + 1] = y; P[n * 3 + 2] = z; C[n * 4] = r; C[n * 4 + 1] = g; C[n * 4 + 2] = b; C[n * 4 + 3] = a; D[n * 2] = tam; D[n * 2 + 1] = f; n++; };
    if (o.casa) for (const q of w.det.perto || []) if (q.gota !== null && q.gota !== undefined && q.gota > q.y && Math.hypot(q.x - cam.x, q.z - cam.z) < 9) { const l = Math.min(1.5, this.luz(q.x, q.gota, q.z)) + 0.03, cai = q.gota < q.top - 0.01; put(q.x, q.gota - 0.01, q.z, l * 0.9, l, l * 1.1, 0, cai ? 0.07 : 0.012, cai ? 1 : 0); }
    for (const q of V) { const u = q.t / q.vida, k = Math.min(1, u * 8) * (1 - u); let [r, g, b] = q.cor || [0, 0, 0]; if (q.quente) { const c = 1 - u * 0.7; r *= c; g *= c * c; b *= c * c * c; } if (q.lit) { const l = q.lit * Math.min(1.4, this.luz(q.x, q.y, q.z)) * q.a * 8; r = l; g = l * 0.95; b = l * 0.9; } put(q.x, q.y, q.z, r * k, g * k, b * k, q.a * k, q.tam + q.cr * q.t, q.f); }
    this.g2.setDrawRange(0, n); for (const k in this.at) this.at[k].needsUpdate = true;
  }
  nivel(q) { this.po.geometry.setDrawRange(0, q === 'baixa' ? 300 : q === 'alta' ? this.n : 700); }
}

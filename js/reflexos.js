// Os espelhos da casa refletem de verdade: antes de cada imagem, o cômodo é desenhado outra vez como o espelho o vê.
// Só um espelho de cada vez, o que está mais perto e à vista. No reflexo, quem joga tem a cabeça que não aparece para os próprios olhos.
import * as THREE from 'three';
import { U } from './materials.js';

const V3 = THREE.Vector3, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), LADO = { baixa: 420, media: 680, alta: 900 };
// forma do vidro: [largura, altura] ou o contorno, sempre a partir do centro
const VS = 'uniform mat4 uM; varying vec4 q; varying vec2 p; void main(){ p = position.xy; vec4 w = modelMatrix * vec4(position, 1.); q = uM * w; gl_Position = projectionMatrix * viewMatrix * w; }';
const FS = `uniform sampler2D t, uNz; uniform float on; uniform vec2 m; varying vec4 q; varying vec2 p;
void main(){ vec4 a = texture2D(uNz, p * .9 + m), b = texture2D(uNz, p * vec2(3.4, 2.6) + m.yx); vec2 h = q.xy / q.w; float e = .0016 + .003 * a.g; h += (b.ba - .5) * .0035;
  vec3 c = texture2D(t, h).rgb * .36; c += (texture2D(t, h + vec2(e, 0.)).rgb + texture2D(t, h - vec2(e, 0.)).rgb + texture2D(t, h + vec2(0., e)).rgb + texture2D(t, h - vec2(0., e)).rgb) * .16;
  /* a prata gasta na beira e as manchas de umidade */
  vec2 d = m * 0. + abs(p) / TAM; float beira = max(d.x, d.y), gasto = smoothstep(.8, 1.06, beira + (b.r - .5) * .34) * .68 + smoothstep(.64, .8, a.r * .7 + b.g * .3) * .2, po = .012 * smoothstep(.45, .8, a.b + b.r * .3);
  vec3 velho = vec3(.016, .019, .02); c = mix(velho * (.6 + a.g), c * vec3(.86, .93, .9) + velho * po * 8., on * (1. - clamp(gasto, 0., .86))); gl_FragColor = vec4(c, 1.); }`;

export class Reflexos {
  constructor(r) { this.r = r; this.cam = new THREE.PerspectiveCamera(); this.cam.matrixAutoUpdate = this.cam.matrixWorldAutoUpdate = false; this.l = []; this.q = 'media'; this.n = 0; this.ativo = null; this.lamp = { x: 0, y: -99, z: 0, r: 2.7, c: [1, 0.95, 0.86], cur: 0, box: [-99, -99, -99, 99, 99, 99], ops: [] }; }
  // cada vidro é preso ao cômodo onde está, e some com ele
  static vidro(v) {
    const pts = v.forma.length === 2 && !Array.isArray(v.forma[0]) ? [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [x * v.forma[0] / 2, y * v.forma[1] / 2]) : v.forma, w = Math.max(...pts.map((p) => Math.abs(p[0]))), h = Math.max(...pts.map((p) => Math.abs(p[1]))), s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
    const m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS.replace('TAM', `vec2(${w.toFixed(4)}, ${h.toFixed(4)})`), uniforms: { t: { value: null }, uNz: U.uNz, uM: { value: new THREE.Matrix4() }, on: { value: 0 }, m: { value: new THREE.Vector2(v.W.elements[12] * 0.37, v.W.elements[14] * 0.53) } }, toneMapped: false }), o = new THREE.Mesh(new THREE.ShapeGeometry(s), m);
    o.matrixAutoUpdate = false; o.matrix.copy(v.W); o.name = 'vidro@' + v.zone; const c = new V3().setFromMatrixPosition(v.W), n = new V3(0, 0, 1).transformDirection(v.W), X = new V3(1, 0, 0).transformDirection(v.W), Y = new V3(0, 1, 0).transformDirection(v.W); o.userData.esp = { c, n, raio: Math.hypot(w, h), cantos: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => c.clone().addScaledVector(X, a * w).addScaledVector(Y, b * h)) }; return o;
  }
  poe(l) { this.l = l; }
  // qual espelho está sendo visto agora
  escolhe(cam) {
    const P = (this.P ||= new V3()).setFromMatrixPosition(cam.matrixWorld), F = (this.F ||= new THREE.Frustum()).setFromProjectionMatrix((this.M ||= new THREE.Matrix4()).multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)), S = (this.S ||= new THREE.Sphere()), v = (this.v ||= new V3()); let best = null;
    for (const o of this.l) { const e = o.userData.esp, d = v.copy(P).sub(e.c).dot(e.n), D = v.length(); if (!o.visible || d < 0.06 || D > 8.5 || d / D < 0.06) continue; S.set(e.c, e.raio); if (!F.intersectsSphere(S)) continue; if (!best || D < best.D) best = { o, e, D, d }; } return best;
  }
  // a lanterna batendo no vidro volta e ilumina quem está na frente
  luz(cam, torch) { const a = this.ativo, L = this.lamp; L.cur = 0; if (!a || !(torch.intensity > 0.3)) return []; const f = (this.f ||= new V3()).set(0, 0, -1).transformDirection(cam.matrixWorld), e = a.e, de = (this.w ||= new V3()).copy(e.c).sub(cam.position).normalize(), k = clamp((f.dot(de) - 0.8) / 0.17, 0, 1) * clamp(torch.intensity / 11, 0, 1); if (k < 0.01) return []; L.x = e.c.x + e.n.x * 0.35; L.y = e.c.y + 0.05; L.z = e.c.z + e.n.z * 0.35; L.anda = undefined; L.box[0] = -99; L.cur = 0.5 * k * Math.min(1, 1.3 / a.D); return [L]; }
  // antes e depois: o que muda só para o reflexo (o corpo de quem joga ganha cabeça, o celular sai da frente da câmera)
  desenha(cena, cam, antes, depois) {
    const a = (this.ativo = this.escolhe(cam)); for (const o of this.l) if (o !== a?.o) o.material.uniforms.on.value = 0; if (!a) return; const { o, e } = a, u = o.material.uniforms; this.n++; if (a.D > 4 && u.on.value && this.n % 2) return;
    const r = this.r, L = LADO[this.q] || 680; if (!this.rt) this.rt = new THREE.WebGLRenderTarget(L, L, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); if (this.rt.width !== L) this.rt.setSize(L, L);
    // a câmera do outro lado do vidro
    const c = this.cam, n = e.n, k = 2 * e.c.dot(n), R = (this.R ||= new THREE.Matrix4()).set(1 - 2 * n.x * n.x, -2 * n.x * n.y, -2 * n.x * n.z, k * n.x, -2 * n.y * n.x, 1 - 2 * n.y * n.y, -2 * n.y * n.z, k * n.y, -2 * n.z * n.x, -2 * n.z * n.y, 1 - 2 * n.z * n.z, k * n.z, 0, 0, 0, 1);
    c.matrixWorld.multiplyMatrices(R, cam.matrixWorld).multiply((this.X ||= new THREE.Matrix4().makeScale(-1, 1, 1))); c.matrixWorld.decompose(c.position, c.quaternion, c.scale); c.matrix.copy(c.matrixWorld); c.matrixWorldInverse.copy(c.matrixWorld).invert(); c.near = cam.near; c.far = cam.far;
    // só o pedaço da imagem que o vidro ocupa
    const PV = (this.PV ||= new THREE.Matrix4()).multiplyMatrices(cam.projectionMatrix, c.matrixWorldInverse), q = (this.q4 ||= new THREE.Vector4()); let x0 = 1, x1 = -1, y0 = 1, y1 = -1; for (const p of e.cantos) { q.set(p.x, p.y, p.z, 1).applyMatrix4(PV); if (q.w < 0.05) { x0 = y0 = -1; x1 = y1 = 1; break; } x0 = Math.min(x0, q.x / q.w); x1 = Math.max(x1, q.x / q.w); y0 = Math.min(y0, q.y / q.w); y1 = Math.max(y1, q.y / q.w); }
    x0 = clamp(x0 - 0.03, -1, 1); x1 = clamp(x1 + 0.03, -1, 1); y0 = clamp(y0 - 0.03, -1, 1); y1 = clamp(y1 + 0.03, -1, 1); if (x1 - x0 < 0.01 || y1 - y0 < 0.01) return; const sx = 2 / (x1 - x0), sy = 2 / (y1 - y0); c.projectionMatrix.set(sx, 0, 0, -sx * (x0 + x1) / 2, 0, sy, 0, -sy * (y0 + y1) / 2, 0, 0, 1, 0, 0, 0, 0, 1).multiply(cam.projectionMatrix);
    u.uM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    // nada do que está atrás do vidro entra na imagem
    { const pl = (this.pl ||= new THREE.Plane()).setFromNormalAndCoplanarPoint(n, e.c).applyMatrix4(c.matrixWorldInverse), m = c.projectionMatrix.elements, C = q.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), Qx = (Math.sign(C.x) + m[8]) / m[0], Qy = (Math.sign(C.y) + m[9]) / m[5], Qw = (1 + m[10]) / m[14]; C.multiplyScalar(2 / (C.x * Qx + C.y * Qy - C.z + C.w * Qw)); m[2] = C.x; m[6] = C.y; m[10] = C.z + 1 - 0.002; m[14] = C.w; } c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    const s = r.shadowMap.autoUpdate, alvo = r.getRenderTarget(); r.shadowMap.autoUpdate = false; antes?.(c.position); o.visible = false; r.setRenderTarget(this.rt); r.clear(); r.render(cena, c); o.visible = true; depois?.(); r.shadowMap.autoUpdate = s; r.setRenderTarget(alvo); u.t.value = this.rt.texture; u.on.value = 1;
  }
}

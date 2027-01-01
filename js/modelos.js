// Móveis baixados (Poly Haven, CC0). Um arquivo só com as formas, texturas à parte. Feitos por tools/modelos.mjs e tools/modelos.py.
// A comida e a porcelana da mesa de jantar vêm em louca.bin, do mesmo jeito.
// O carro da garagem é o "Fairheaven LT '80" (CC BY 4.0), convertido por tools/carro.py.
// Roupas da lavanderia: formas do modelo "Laundry Clothesline" (CC BY 4.0), tecidos pintados por tools/roupas.py.
import * as THREE from 'three';
import { lit } from './materials.js';

const M = {}, mats = {}, pend = [];
const carga = Promise.all(['moveis', 'louca', 'roupas', 'carro'].map((f) => Promise.all([fetch(`modelos/${f}.json`).then((r) => r.json()), fetch(`modelos/${f}.bin`).then((r) => r.arrayBuffer())]).then(([J, bin]) => {
  for (const [nome, m] of Object.entries(J)) {
    const tam = m.max.map((v, i) => v - m.min[i]);
    const A = m.partes.map((q) => {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Uint16Array(bin, q.p, q.n * 4), 4), 3, 0, true)); g.setAttribute('normal', new THREE.BufferAttribute(normais(new Int8Array(bin, q.no, q.n * 4), q.n, tam), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(bin, q.u, q.n * 2), 2, true));
      return g;
    });
    // f: o trecho dos índices. Um móvel com gavetas vem em pedaços (tools/gavetas.py): 'comoda' é o corpo, 'comoda:g0' a primeira gaveta
    const parte = (q, i, f) => { const g = new THREE.BufferGeometry(); for (const [n, a] of Object.entries(A[i].attributes)) g.setAttribute(n, a); g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin, q.ix + f[0] * 2, f[1]), 1)); g.boundingBox = new THREE.Box3(new THREE.Vector3(), new THREE.Vector3(1, 1, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0.5, 0.5, 0.5), 0.87); return { g, mat: q.mat, uv: [...q.u0, q.u1[0] - q.u0[0], q.u1[1] - q.u0[1]] }; };
    const junta = (id) => ({ min: m.min, max: m.max, tam, partes: m.partes.flatMap((q, i) => { const f = q.c ? q.c[id] : [0, q.i]; return f ? [parte(q, i, f)] : []; }) }); M[nome] = junta(''); for (const id of new Set(m.partes.flatMap((q) => Object.keys(q.c || {})))) if (id) M[`${nome}:${id}`] = junta(id);
  }
})));
// a forma vem num cubo de lado 1; as normais acompanham, para a escala de cada peça devolvê-las certas
function normais(o, n, t) { const r = new Int16Array(n * 4); for (let i = 0; i < n * 4; i += 4) { const x = o[i] * t[0], y = o[i + 1] * t[1], z = o[i + 2] * t[2], l = 32767 / (Math.hypot(x, y, z) || 1); r[i] = x * l; r[i + 1] = y * l; r[i + 2] = z * l; } return r; }
export const formas = () => carga; // espera as formas; as texturas chegam enquanto o resto da casa é montado
export const pinturas = () => Promise.all(pend);
export const modelo = (n) => M[n];

function tex(n, uv, cor) {
  const t = new THREE.Texture(); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.offset.set(uv[0], uv[1]); t.repeat.set(uv[2], uv[3]); t.anisotropy = 4; if (cor) t.colorSpace = THREE.SRGBColorSpace;
  pend.push(fetch(`modelos/${n}.webp`).then((r) => r.blob()).then((b) => createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })).then((q) => { t.image = q; t.needsUpdate = true; }, (e) => console.error('textura', n, e))); return t;
}
// o que no carro não é só textura: a pintura gasta, os vidros, os faróis e a placa
const CARRO = { carro_pintura: { color: '#4b1719', roughness: 0.42, metalness: 0.1 }, carro_vidro: { color: '#0b100f', roughness: 0.09, metalness: 0, transparent: true, opacity: 0.2, depthWrite: false }, carro_luzes: { c: 1, roughness: 0.16, metalness: 0 }, carro_placa: { c: 1, roughness: 0.55, metalness: 0 } };
// cor: multiplica a textura, para escurecer ou envelhecer a mesma peça
function material(p, cor) {
  const k = p.mat + (cor || ''); if (mats[k]) return mats[k]; if (CARRO[p.mat]) { const { c, ...o } = CARRO[p.mat], m = lit(new THREE.MeshStandardMaterial({ ...o, side: THREE.DoubleSide, map: c ? tex(p.mat + '_c', p.uv, 1) : null })); m.name = p.mat; return (mats[k] = m); } const base = cor ? material(p) : null, franja = /fringe/.test(p.mat), pano = p.mat === 'roupas';
  const m = lit(new THREE.MeshStandardMaterial({ map: base?.map || tex(p.mat + '_c', p.uv, 1), normalMap: base?.normalMap || tex(p.mat + '_n', p.uv), roughnessMap: base?.roughnessMap || tex(p.mat + '_o', p.uv), roughness: 1, metalness: 1, color: cor || '#ffffff' })); m.metalnessMap = m.aoMap = m.roughnessMap; if (franja) { m.alphaTest = 0.4; } if (franja || pano || p.mat.startsWith('carro')) m.side = THREE.DoubleSide;
  m.name = p.mat; return (mats[k] = m);
}
// malhas do móvel `n` com o canto de baixo no chão: [lx, ly, lz] é o tamanho final, null mantém a proporção de ly
export function peca(n, tam, base, cor) {
  const m = M[n]; if (!tam) { base = base.clone().multiply(new THREE.Matrix4().makeTranslation((m.min[0] + m.max[0]) / 2, m.min[1], (m.min[2] + m.max[2]) / 2)); tam = m.tam; } // sem tamanho: o do próprio modelo, com a origem dele
  const [lx, ly, lz] = tam, e = ly / m.tam[1], L = [lx ?? m.tam[0] * e, ly, lz ?? m.tam[2] * e], W = base.clone().multiply(new THREE.Matrix4().makeTranslation(-L[0] / 2, 0, -L[2] / 2)).multiply(new THREE.Matrix4().makeScale(...L));
  return m.partes.map((p) => { const o = new THREE.Mesh(p.g, material(p, cor)); o.matrixAutoUpdate = false; o.matrix.copy(W); o.castShadow = o.receiveShadow = p.mat !== 'carro_vidro'; /* a luz atravessa o vidro */ o.name = p.mat; return o; });
}

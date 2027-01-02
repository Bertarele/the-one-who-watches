// As duas pessoas baixadas (Microsoft Rocketbox, MIT): Ashley e Ethan. Formas em pessoas.bin, texturas à parte.
// Feitas por tools/personagens.mjs e tools/personagens.py. Quem as move é a classe Person, em characters.js.
import * as THREE from 'three';
import { lit } from './materials.js';
import { movimentos } from './movimento.js';

const M = {}, texs = {}, mats = {}, pend = [];
// monta as peças de um arquivo. pijama.* é a roupa de dormir dos dois: corpo e pés descalços, feitos por tools/pijama.py
const pecas = (m, bin) => m.partes.map((q) => {
    const g = new THREE.BufferGeometry(), n = q.n, P = new Uint16Array(bin, q.p, n * 4), N = new Int8Array(bin, q.no, n * 4), U = new Float32Array(bin, q.uv, n * 2), p = new Float32Array(n * 3), no = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { for (let e = 0; e < 3; e++) { p[i * 3 + e] = m.min[e] + (P[i * 4 + e] / 65535) * (m.max[e] - m.min[e]); no[i * 3 + e] = N[i * 4 + e] / 127; } uv[i * 2] = U[i * 2]; uv[i * 2 + 1] = 1 - U[i * 2 + 1]; }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(no, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(bin, q.si, n * 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(bin, q.sw, n * 4), 4, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin, q.ix, q.i), 1));
    if (q.formas.length) { const le = (o, k) => { const a = new Int8Array(bin, o, n * 4), r = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let e = 0; e < 3; e++) r[i * 3 + e] = a[i * 4 + e] * k; return new THREE.BufferAttribute(r, 3); }; g.morphTargetsRelative = true; g.morphAttributes.position = q.formas.map((f) => le(f.p, f.e / 127)); g.morphAttributes.normal = q.formas.map((f) => le(f.n, 1 / 63.5)); }
    return { mat: q.mat, g, formas: q.formas.map((f) => f.k) };
});
const baixa = (n) => Promise.all([fetch(`modelos/${n}.json`).then((r) => r.json()), fetch(`modelos/${n}.bin`).then((r) => r.arrayBuffer())]);
export const pessoas = Promise.all([baixa('pessoas'), baixa('pijama'), movimentos]).then(([[J, bin], [Jp, binp]]) => {
  for (const [nome, m] of Object.entries(J)) M[nome] = { juntas: m.juntas, partes: pecas(m, bin), pijama: pecas(Jp[nome], binp) }; for (const q of M.ethan.partes) if (q.mat === 'fios') redondo(q.g);
});
export const rostos = () => Promise.all(pend);
export const pessoa = (n) => M[n];

function tex(n, cor) {
  if (texs[n]) return texs[n]; const t = new THREE.Texture(); t.flipY = false; t.anisotropy = 8; if (cor) t.colorSpace = THREE.SRGBColorSpace;
  pend.push(fetch(`modelos/${n}.webp`).then((r) => r.blob()).then((b) => createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })).then((q) => { t.image = q; t.needsUpdate = true; }, (e) => console.error('textura', n, e))); return (texs[n] = t);
}
// cabelo curto: as mechas recebem a luz como se fossem a própria cabeça, dos dois lados. Sem isso cada mecha vira uma faixa escura no alto
const semVerso = (m) => { const base = m.onBeforeCompile, k = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => { base.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); }; m.customProgramCacheKey = () => k + 'semVerso'; return m; };
function redondo(g) { const p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3(); g.computeBoundingBox(); const c = g.boundingBox.getCenter(new THREE.Vector3()); c.y -= 0.05; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).sub(c).normalize(); n.setXYZ(i, v.x, v.y, v.z); } }
// pele: qual pintura (ashley, outra, ethan). A outra usa o relevo da Ashley
export function materiais(pele, base) {
  if (mats[pele]) return mats[pele]; const seco = pele === 'outra' ? { USE_SECO: '' } : {}, m = (o) => lit(Object.assign(new THREE.MeshStandardMaterial(o), o.defines ? { userData: { un: { uFioK: { value: pele === 'outra' ? 0.05 : 0.3 } } } } : {})), k = new THREE.Vector2(1, -1);
  return (mats[pele] = {
    corpo: m({ map: tex(pele + '_corpo_c', 1), normalMap: tex(base + '_corpo_n'), normalScale: k, roughness: 0.86 }),
    rosto: m({ map: tex(pele + '_rosto_c', 1), normalMap: tex(base + '_rosto_n'), normalScale: k, roughnessMap: tex(base + '_rosto_r'), roughness: 1, ...(base === 'ashley' ? { defines: { STANDARD: '', USE_FIOS: '', USE_FIOS_PELE: '', ...seco } } : {}) }),
    fios: (pele === 'ethan' ? semVerso : (q) => q)(m({ map: tex(pele + '_fios_c', 1), alphaTest: 0.34, side: THREE.DoubleSide, roughness: 0.88, defines: { STANDARD: '', USE_FIOS: '', ...seco } })),
    corpoPijama: m({ map: tex(pele + '_pijama_c', 1), normalMap: tex(base + '_pijama_n'), normalScale: k, roughness: 0.92 }),
    pes: m({ map: tex(pele + '_pes_c', 1), roughness: 0.66 }),
  });
}

// a pele do corpo num material só dela, para a mão que segura o celular na tela
export const peleSolta = (pele, base, roupa = 'corpo') => lit(new THREE.MeshStandardMaterial({ map: tex(`${pele}_${roupa}_c`, 1), normalMap: tex(`${base}_${roupa}_n`), normalScale: new THREE.Vector2(1, -1), roughness: 0.8 }));

// expressões: quanto de cada forma do rosto
export const CARAS = {
  neutro: { sorri: 0.06 }, tedio: { sorri: 0.1, pisca: 0.2, fecha: 0.25, sobDentro: 0.12 }, contente: { sorri: 0.5, bochecha: 0.42, aperta: 0.3, fecha: 0.2, sobFora: 0.12 }, escovando: { abre: 0.2, estica: 0.32, dentesC: 0.9, dentesB: 0.5 }, sorriso: { sorri: 0.78, estica: 0.12, bochecha: 0.72, aperta: 0.55, sobDesce: 0.12 }, riso: { sorri: 1.2, sorriE: 0.3, estica: 0.6, bochecha: 1.1, aperta: 0.7, abre: 0.42, dentesC: 1.6, dentesB: 0.25, sobFora: 0.5, sobDentro: 0.15 }, confuso: { sobDentro: 0.85, sobDesce: 0.35, arregala: 0.5, abre: 0.2, desce: 0.3, estica: 0.2 }, brava: { sobDesce: 1, nariz: 0.45, fecha: 0.5, aperta: 0.5, desce: 0.3 }, triste: { sobDentro: 1, desce: 0.8, pisca: 0.14, bochecha: 0.2 },
  susto: { arregala: 1, sobDentro: 0.7, sobFora: 0.9, abre: 0.6, estica: 0.4 }, grito: { arregala: 0.9, sobDentro: 1, sobFora: 0.4, abre: 1.15, estica: 0.9, dentesB: 0.6, nariz: 0.3 },
};
export const CARAS_OUTRA = {
  neutro: { arregala: 0.45, sobDesce: 0.2 }, sorriso: { sorri: 1.2, estica: 0.55, arregala: 1, dentesC: 0.4, dentesB: 0.3, abre: 0.08, sobDentro: 0.35 }, riso: { sorri: 1.25, abre: 0.6, dentesC: 0.7, dentesB: 0.6, estica: 0.5, arregala: 1.1, sobDesce: 0.45, nariz: 0.3 }, brava: { sobDesce: 1.2, nariz: 0.9, dentesC: 0.6, dentesB: 0.5, arregala: 0.6 }, triste: { sobDentro: 1.1, desce: 1, arregala: 0.3 },
  susto: { arregala: 1.1, sobDentro: 0.8, sobFora: 0.8, abre: 0.7, estica: 0.5 }, grito: { arregala: 1.1, sobDesce: 0.9, abre: 1.35, estica: 1.1, dentesC: 0.9, dentesB: 1, nariz: 1 },
};

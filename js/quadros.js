// Os quadros da casa: fotos do casal, a avó dela e uns abstratos. Cada um tem a versão _b, que aparece quando a casa muda.
import * as THREE from 'three';
import { simple, lit } from './materials.js';

const COLECAO = { casal1: 'foto', casal2: 'foto', casal3: 'foto', avo1: 'oleo', avo2: 'foto', avo3: 'foto', abs1: 'tela', abs2: 'tela', abs3: 'tela', abs4: 'tela', casa: 'foto' };
// número do quadro na planta (shared/house.js) → imagem
const ARTE = { 1: 'casal1', 2: 'avo1', 3: 'abs2', 4: 'abs1', 5: 'avo3', 6: 'casal3', 7: 'avo2', 8: 'abs3', 9: 'casal2', 10: 'casa', 11: 'abs4', 21: 'avo1', 22: 'casal1', 23: 'abs3' };
const carga = new THREE.TextureLoader(), feitas = {};
export const pintura = (n) => (feitas[n] ||= Object.assign(carga.load(`fotos/${n}.webp`), { colorSpace: THREE.SRGBColorSpace, anisotropy: 8 }));
for (const n in COLECAO) { pintura(n); pintura(n + '_b'); }

// perfis da moldura, de fora para dentro: [distância da borda, altura]
const PERFIL = {
  foto: [[0, 0], [0, 0.02], [0.004, 0.025], [0.016, 0.025], [0.02, 0.021], [0.022, 0.012]],
  oleo: [[0, 0], [0, 0.026], [0.006, 0.034], [0.014, 0.036], [0.022, 0.03], [0.03, 0.02], [0.036, 0.019], [0.04, 0.023], [0.045, 0.021], [0.048, 0.012]],
  tela: [[0, 0], [0, 0.028], [0.012, 0.028], [0.014, 0.012]],
};
let M; const materiais = () => (M ||= { foto: simple('#2a1a10', { roughness: 0.38 }), oleo: simple('#8a6428', { roughness: 0.42, metalness: 0.55 }), tela: simple('#5e4226', { roughness: 0.6 }), papel: simple('#cfc4ac', { roughness: 0.95 }) });
const geos = {};
function moldura(w, h, tipo) { // quatro lados com o canto em 45°, seguindo o perfil
  return (geos[`${w} ${h} ${tipo}`] ||= (() => {
    const P = PERFIL[tipo], v = [], canto = ([d, z], i) => { const x = w / 2 - d, y = h / 2 - d; return [[-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]][i % 4]; };
    for (let k = 0; k + 1 < P.length; k++) for (let i = 0; i < 4; i++) { const a = canto(P[k], i), b = canto(P[k], i + 1), c = canto(P[k + 1], i + 1), d = canto(P[k + 1], i); v.push(...a, ...b, ...c, ...a, ...c, ...d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g;
  })());
}
export function quadro(arte, w, h) { // { g, p, a, b }: o grupo, o plano da imagem e as duas versões
  const n = ARTE[arte] || 'abs1', tipo = COLECAO[n], m = materiais(), g = new THREE.Group(), borda = PERFIL[tipo].at(-1)[0], a = pintura(n), b = pintura(n + '_b'), f = new THREE.Mesh(moldura(w, h, tipo), m[tipo]); f.castShadow = true; g.add(f);
  let L = w - borda * 2, A = h - borda * 2; if (tipo === 'foto') { const pp = new THREE.Mesh(new THREE.PlaneGeometry(L, A), m.papel); pp.position.z = 0.01; pp.receiveShadow = true; g.add(pp); const e = Math.min(w, h) * 0.075; L -= e * 2; A -= e * 2; }
  const p = new THREE.Mesh(new THREE.PlaneGeometry(L, A), lit(new THREE.MeshStandardMaterial({ map: a, roughness: tipo === 'foto' ? 0.32 : 0.62 }))); p.position.z = 0.0125; p.receiveShadow = true; g.add(p);
  // a imagem enche o espaço sem esticar: corta o que sobra
  const pr = n === 'casal3' || n === 'casa' ? 1.28 : 480 / 612, k = L / A / pr, u = p.geometry.attributes.uv; for (let i = 0; i < 4; i++) { if (k < 1) u.setX(i, 0.5 + (u.getX(i) - 0.5) * k); else u.setY(i, 0.5 + (u.getY(i) - 0.5) / k); } return { g, p, a, b };
}

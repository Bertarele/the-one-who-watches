// A menina do quarto de infância: outra pessoa, com roupa rosa suja, descalça e com um urso de pelúcia no braço.
import { Person } from './characters.js';
import { MODELOS } from './objetos.js';

export function crianca() {
  const p = new Person({ modelo: 'ashley', pele: 'menina', fem: 1 }), J = p.j; p.veste('pijama'); p.root.scale.setScalar(0.65); J.head.scale.setScalar(1.24); J.neck.scale.set(0.86, 1, 0.86);
  const u = MODELOS.urso(); u.scale.setScalar(1.15); u.traverse((m) => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; } }); J.busto.add(u);
  // 0: abraçado contra o peito, com os dois braços. 1: apertado num braço só, para correr
  p.urso = (correndo) => { if (correndo) { u.position.set(0.075, -0.2, 0.15); u.rotation.set(0.1, 0.35, -0.35); } else { u.position.set(0.01, -0.1, 0.155); u.rotation.set(0.1, 0, 0.12); } }; p.urso(0); return p;
}

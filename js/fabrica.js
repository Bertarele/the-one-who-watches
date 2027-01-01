// Calcula uma textura por vez, fora do fio principal.
import { calcula, DEFS } from './texturas.js';
onmessage = ({ data: n }) => { const q = calcula(DEFS[n].px || 512, DEFS[n].f, DEFS[n]); postMessage([n, q], q.map((x) => x.buffer)); };

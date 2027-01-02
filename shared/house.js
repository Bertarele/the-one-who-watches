// Planta da casa: usada pelo servidor (IA, colisão) e pelo cliente (3D, colisão).
// Unidades em metros. Casa: x -7..23 (oeste → leste), z 0..12 (fundos → frente), y: altura.
// Terreno: x -10..26, z -14..22. Andares: -1 porão, 0 térreo e quintal, 1 em cima, 2 sótão.

export const FLOOR_H = 3;
export const WALL_H = 2.75;
export const WALL_T = 0.14;
export const EYE = 1.62;
export const EYE_CROUCH = 0.95;
export const PLAYER_R = 0.27;

export const SPEED = { walk: 1.85, trote: 3.1, run: 4.5, crouch: 1.15 };

// ---------------------------------------------------------------- paredes
// [nível, x1, z1, x2, z2, aberturas]; abertura: { k: porta|arco|janela, c, w, id }
const porta = (id, c, w = 0.95, hinge = 1, swing = 1, locked = false) => ({ k: 'porta', id, c, w, h: 2.08, hinge, swing, locked });
const arco = (c, w) => ({ k: 'arco', c, w, h: 2.25 });
const janela = (c, w = 1.5, y0 = 0.85, y1 = 2.15) => ({ k: 'janela', c, w, y0, y1 });

export const WALLS = [
  // térreo
  { l: 0, x1: 0, z1: 0, x2: 16, z2: 0, ext: 1, o: [janela(3, 1.3, 1.15, 2.1), porta('fundos', 8, 0.95, 1, 1, true), janela(11.6, 1.0, 1.3, 2.1)] },
  { l: 0, x1: 0, z1: 12, x2: 16, z2: 12, ext: 1, o: [janela(3.2, 2.0), porta('frente', 8, 1.0, -1, -1, true), janela(13, 1.8)] },
  { l: 0, x1: 0, z1: 0, x2: 0, z2: 12, ext: 1, o: [janela(2.7, 1.2, 1.1, 2.1), porta('biblioteca', 7.1, 0.95, 1, -1, true)] },
  { l: 0, x1: 16, z1: 0, x2: 16, z2: 12, ext: 1, o: [porta('garagem', 7.4, 0.95, 1, 1, true)] },
  { l: 0, x1: 6.5, z1: 0, x2: 6.5, z2: 12, o: [porta('cozinha', 1.25, 0.95, 1, -1), arco(9, 1.6)] },
  { l: 0, x1: 0, z1: 6, x2: 6.5, z2: 6, o: [arco(4.6, 1.2)] },
  { l: 0, x1: 9.5, z1: 0, x2: 9.5, z2: 12, o: [porta('lavanderia', 1.25, 0.95, -1, 1), arco(9.5, 1.5)] },
  { l: 0, x1: 8.2, z1: 2.5, x2: 8.2, z2: 7, o: [] },
  { l: 0, x1: 8.2, z1: 2.5, x2: 9.5, z2: 2.5, o: [porta('porao', 8.85, 0.9, 1, -1, true)] },
  { l: 0, x1: 9.5, z1: 6.5, x2: 16, z2: 6.5, o: [porta('jantar', 11.2, 0.95, 1, -1)] },
  { l: 0, x1: 13.2, z1: 0, x2: 13.2, z2: 6.5, o: [porta('banheiro', 1.75, 0.88, 1, 1), porta('despensa', 4.9, 0.88, 1, 1)] },
  { l: 0, x1: 13.2, z1: 3.3, x2: 16, z2: 3.3, o: [] },
  // biblioteca (ala oeste)
  { l: 0, x1: -7, z1: 12, x2: 0, z2: 12, ext: 1, o: [janela(-3.5, 1.8)] },
  { l: 0, x1: -7, z1: 5, x2: 0, z2: 5, ext: 1, o: [porta('lateral', -5.6, 0.95, 1, 1, true)] },
  { l: 0, x1: -7, z1: 5, x2: -7, z2: 12, ext: 1, o: [janela(8.5, 1.6)] },
  // garagem e oficina (ala leste)
  { l: 0, x1: 16, z1: 0, x2: 23, z2: 0, ext: 1, o: [janela(19.5, 1.4, 1.1, 2.1)] },
  { l: 0, x1: 16, z1: 12, x2: 23, z2: 12, ext: 1, o: [] },
  { l: 0, x1: 23, z1: 0, x2: 23, z2: 12, ext: 1, o: [porta('oficinaFora', 3, 0.95, 1, 1, true), janela(7.6, 1.0, 1.2, 2.0)] },
  { l: 0, x1: 16, z1: 5.5, x2: 23, z2: 5.5, o: [porta('oficina', 18, 0.95, 1, -1, true)] },
  // casinha da escada do porão e galpão, no quintal
  { l: 0, x1: 4.6, z1: -4.6, x2: 4.6, z2: 0, ext: 1, top: 2.5, o: [] },
  { l: 0, x1: 5.9, z1: -4.6, x2: 5.9, z2: 0, ext: 1, top: 2.5, o: [] },
  { l: 0, x1: 4.6, z1: -4.6, x2: 5.9, z2: -4.6, ext: 1, top: 2.5, o: [porta('alcapao', 5.25, 0.9, 1, -1, true)] },
  { l: 0, x1: 15, z1: -11, x2: 19.5, z2: -11, ext: 1, top: 2.6, o: [] },
  { l: 0, x1: 15, z1: -7.5, x2: 19.5, z2: -7.5, ext: 1, top: 2.6, o: [porta('galpao', 16.5, 0.95, 1, 1, true), janela(18.4, 0.9, 1.1, 1.9)] },
  { l: 0, x1: 15, z1: -11, x2: 15, z2: -7.5, ext: 1, top: 2.6, o: [] },
  { l: 0, x1: 19.5, z1: -11, x2: 19.5, z2: -7.5, ext: 1, top: 2.6, o: [] },
  // cercas do terreno
  { l: 0, x1: -10, z1: -14, x2: 26, z2: -14, cerca: 1, o: [] },
  { l: 0, x1: -10, z1: -14, x2: -10, z2: 22, cerca: 1, o: [] },
  { l: 0, x1: 26, z1: -14, x2: 26, z2: 22, cerca: 1, o: [] },
  { l: 0, x1: -10, z1: 22, x2: 26, z2: 22, grade: 1, o: [porta('portao', 8, 1.3, -1, 1, true)] },
  // porão
  { l: -1, x1: 0, z1: 1, x2: 16, z2: 1, o: [arco(5.25, 1.26)] },
  { l: -1, x1: 0, z1: 7, x2: 16, z2: 7, o: [arco(7.35, 1.2), arco(8.85, 1.26), porta('caldeira', 11.5, 0.9, 1, -1)] },
  { l: -1, x1: 0, z1: 12, x2: 13.5, z2: 12, o: [] },
  { l: -1, x1: 0, z1: 1, x2: 0, z2: 12, o: [] },
  { l: -1, x1: 6.5, z1: 1, x2: 6.5, z2: 12, o: [porta('adega', 3.5, 0.9, 1, -1), porta('quartinho', 9.5, 0.9, 1, -1, true)] },
  { l: -1, x1: 13.5, z1: 7, x2: 13.5, z2: 12, o: [] },
  { l: -1, x1: 16, z1: 1, x2: 16, z2: 7, o: [] },
  { l: -1, x1: 8.2, z1: 1, x2: 8.2, z2: 7, o: [] },
  { l: -1, x1: 9.5, z1: 1, x2: 9.5, z2: 7, o: [] },
  { l: -1, x1: 8.2, z1: 2.5, x2: 9.5, z2: 2.5, o: [] },
  { l: -1, x1: 4.6, z1: -3.5, x2: 4.6, z2: 1, o: [] },
  { l: -1, x1: 5.9, z1: -3.5, x2: 5.9, z2: 1, o: [] },
  { l: -1, x1: 4.6, z1: -3.5, x2: 5.9, z2: -3.5, o: [] },
  // primeiro andar
  { l: 1, x1: 0, z1: 0, x2: 16, z2: 0, ext: 1, o: [janela(12, 0.9, 1.35, 2.1)] },
  { l: 1, x1: 0, z1: 12, x2: 16, z2: 12, ext: 1, o: [janela(3.2, 1.8), porta('varanda', 7.35, 0.95, -1, -1, true), janela(13.4, 1.5)] },
  { l: 1, x1: 0, z1: 0, x2: 0, z2: 12, ext: 1, o: [janela(4.1, 1.3)] },
  { l: 1, x1: 16, z1: 0, x2: 16, z2: 12, ext: 1, o: [porta('ligacao3', 8, 0.9, 1, 1, true)] },
  { l: 1, x1: 16, z1: 0, x2: 23, z2: 0, ext: 1, o: [janela(19.5, 1.4)] },
  { l: 1, x1: 16, z1: 12, x2: 23, z2: 12, ext: 1, o: [porta('hospedes', 17.6, 0.95, 1, -1, true), janela(21.2, 1.4)] },
  { l: 1, x1: 23, z1: 0, x2: 23, z2: 12, ext: 1, o: [janela(8.2, 1.4)] },
  { l: 1, x1: 16, z1: 5.5, x2: 23, z2: 5.5, o: [porta('atelie', 19.5, 0.95, 1, -1, true)] },
  { l: 1, x1: 6.5, z1: 13.6, x2: 23, z2: 13.6, rail: 1, o: [] },
  { l: 1, x1: 6.5, z1: 12, x2: 6.5, z2: 13.6, rail: 1, o: [] },
  { l: 1, x1: 23, z1: 12, x2: 23, z2: 13.6, rail: 1, o: [] },
  { l: 1, x1: 6.5, z1: 0, x2: 6.5, z2: 12, o: [porta('sotao', 0.66, 0.9, 1, 1, true), porta('escritorio', 4, 0.95, 1, -1), porta('quarto', 9, 0.95, 1, -1)] },
  { l: 1, x1: 0, z1: 1.3, x2: 6.5, z2: 1.3, o: [] },
  { l: 1, x1: 1.2, z1: 0, x2: 1.2, z2: 1.3, o: [] },
  { l: 1, x1: 0, z1: 6, x2: 6.5, z2: 6, o: [porta('ligacao', 1.6, 0.9, 1, -1)] },
  { l: 1, x1: 9.5, z1: 0, x2: 9.5, z2: 12, o: [porta('banheiro2', 1.25, 0.92, -1, 1), porta('infancia', 9.5, 0.95, 1, 1)] },
  { l: 1, x1: 9.5, z1: 5, x2: 16, z2: 5, o: [porta('ligacao2', 13.6, 0.9, 1, -1)] },
  { l: 1, x1: 8.2, z1: 2.5, x2: 8.2, z2: 7, rail: 1, o: [] },
  { l: 1, x1: 8.2, z1: 7, x2: 9.5, z2: 7, rail: 1, o: [] },
  // sótão
  { l: 2, x1: 0, z1: 0, x2: 10, z2: 0, ext: 1, o: [] },
  { l: 2, x1: 0, z1: 12, x2: 10, z2: 12, ext: 1, o: [janela(5, 1.1, 0.9, 2.0)] },
  { l: 2, x1: 0, z1: 0, x2: 0, z2: 12, ext: 1, o: [] },
  { l: 2, x1: 10, z1: 0, x2: 10, z2: 12, ext: 1, o: [] },
  { l: 2, x1: 1.2, z1: 1.3, x2: 5.2, z2: 1.3, rail: 1, o: [] },
  { l: 2, x1: 5.2, z1: 0, x2: 5.2, z2: 1.3, rail: 1, o: [] },
];

// ---------------------------------------------------------------- cômodos
export const ROOMS = [
  { id: 'sala', n: 'Sala', l: 0, x0: 0, z0: 6, x1: 6.5, z1: 12, wall: 'papelVerde', floor: 'madeira' },
  { id: 'cozinha', n: 'Cozinha', l: 0, x0: 0, z0: 0, x1: 6.5, z1: 6, wall: 'azulejo', floor: 'ladrilho' },
  { id: 'corredor', n: 'Corredor', l: 0, x0: 6.5, z0: 0, x1: 9.5, z1: 12, wall: 'papelBege', floor: 'madeira' },
  { id: 'jantar', n: 'Sala de jantar', l: 0, x0: 9.5, z0: 6.5, x1: 16, z1: 12, wall: 'papelVinho', floor: 'madeira' },
  { id: 'lavanderia', n: 'Lavanderia', l: 0, x0: 9.5, z0: 0, x1: 13.2, z1: 6.5, wall: 'reboco', floor: 'ladrilho' },
  { id: 'banheiro', n: 'Banheiro', l: 0, x0: 13.2, z0: 0, x1: 16, z1: 3.3, wall: 'azulejo', floor: 'ladrilho' },
  { id: 'despensa', n: 'Despensa', l: 0, x0: 13.2, z0: 3.3, x1: 16, z1: 6.5, wall: 'reboco', floor: 'ladrilho' },
  { id: 'quarto', n: 'Quarto do casal', l: 1, x0: 0, z0: 6, x1: 6.5, z1: 12, wall: 'papelAzul', floor: 'madeira' },
  { id: 'escritorio', n: 'Escritório', l: 1, x0: 0, z0: 1.3, x1: 6.5, z1: 6, wall: 'papelVerde', floor: 'madeira' },
  { id: 'escadaSotao', n: 'Escada do sótão', l: 1, x0: 0, z0: 0, x1: 6.5, z1: 1.3, wall: 'reboco', floor: 'tabua' },
  { id: 'corredor2', n: 'Corredor de cima', l: 1, x0: 6.5, z0: 0, x1: 9.5, z1: 12, wall: 'papelBege', floor: 'madeira' },
  { id: 'banheiro2', n: 'Banheiro de cima', l: 1, x0: 9.5, z0: 0, x1: 16, z1: 5, wall: 'azulejo', floor: 'ladrilho' },
  { id: 'infancia', n: 'Quarto de infância', l: 1, x0: 9.5, z0: 5, x1: 16, z1: 12, wall: 'papelRosa', floor: 'madeira' },
  { id: 'sotao', n: 'Sótão', l: 2, x0: 0, z0: 0, x1: 10, z1: 12, wall: 'tabua', floor: 'tabua' },
  { id: 'biblioteca', n: 'Biblioteca', l: 0, x0: -7, z0: 5, x1: 0, z1: 12, wall: 'papelVinho', floor: 'madeira' },
  { id: 'garagem', n: 'Garagem', l: 0, x0: 16, z0: 5.5, x1: 23, z1: 12, wall: 'reboco', floor: 'concreto' },
  { id: 'oficina', n: 'Oficina', l: 0, x0: 16, z0: 0, x1: 23, z1: 5.5, wall: 'reboco', floor: 'concreto' },
  { id: 'hospedes', n: 'Quarto de hóspedes', l: 1, x0: 16, z0: 5.5, x1: 23, z1: 12, wall: 'papelVerde', floor: 'madeira' },
  { id: 'atelie', n: 'Ateliê', l: 1, x0: 16, z0: 0, x1: 23, z1: 5.5, wall: 'papelBege', floor: 'madeira' },
  { id: 'varanda', n: 'Varanda', l: 1, x0: 6.5, z0: 12, x1: 23, z1: 13.6, wall: 'fachada', floor: 'tabua', fora: 1 },
  { id: 'casinha', n: 'Entrada do porão', l: 0, x0: 4.6, z0: -4.6, x1: 5.9, z1: 0, wall: 'tabua', floor: 'concreto', h: 2.45 },
  { id: 'galpao', n: 'Galpão', l: 0, x0: 15, z0: -11, x1: 19.5, z1: -7.5, wall: 'tabua', floor: 'tabua', h: 2.55 },
  { id: 'porao', n: 'Porão', l: -1, x0: 6.5, z0: 7, x1: 13.5, z1: 12, wall: 'paredeVelha', floor: 'concreto' },
  { id: 'caldeira', n: 'Sala da caldeira', l: -1, x0: 9.5, z0: 1, x1: 16, z1: 7, wall: 'paredeVelha', floor: 'concreto' },
  { id: 'tunel', n: 'Corredor do porão', l: -1, x0: 6.5, z0: 1, x1: 8.2, z1: 7, wall: 'paredeVelha', floor: 'concreto' },
  { id: 'adega', n: 'Adega', l: -1, x0: 0, z0: 1, x1: 6.5, z1: 7, wall: 'paredeVelha', floor: 'concreto' },
  { id: 'quartinho', n: 'Quartinho', l: -1, x0: 0, z0: 7, x1: 6.5, z1: 12, wall: 'reboco', floor: 'concreto' },
  { id: 'escadaPorao', n: 'Escada do porão', l: -1, x0: 8.2, z0: 2.5, x1: 9.5, z1: 7, wall: 'reboco', floor: 'concreto', escada: 1 },
  { id: 'escadaAlcapao', n: 'Escada do porão', l: -1, x0: 4.6, z0: -3.5, x1: 5.9, z1: 1, wall: 'paredeVelha', floor: 'concreto', escada: 1 },
];
export const TERRENO = { x0: -10, z0: -14, x1: 26, z1: 22 };
// blocos fechados da casa: serve para saber o que está do lado de fora
export const BLOCOS = [[0, -3, 0, 16, 6, 12], [16, 0, 0, 23, 6, 12], [-7, 0, 5, 0, 3, 12], [0, 6, 0, 10, 10, 12], [15, 0, -11, 19.5, 2.6, -7.5], [4.6, -3, -4.6, 5.9, 2.5, 0.1]];
const QUINTAL = { id: 'quintal', n: 'Quintal', l: 0, floor: 'grama', fora: 1, ...TERRENO }, JARDIM = { ...QUINTAL, id: 'jardim', n: 'Jardim da frente' };
export const dentro = (x, y, z) => BLOCOS.some((b) => x > b[0] && x < b[3] && y > b[1] - 0.2 && y < b[4] + 0.2 && z > b[2] && z < b[5]);

export function roomAt(x, z, y) {
  const l = levelOf(y);
  const q = ROOMS.find((r) => r.l === l && x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1); if (q) return q;
  return l === 0 && x > TERRENO.x0 && x < TERRENO.x1 && z > TERRENO.z0 && z < TERRENO.z1 ? (z > 6 ? JARDIM : QUINTAL) : null;
}

// ---------------------------------------------------------------- escadas
// Sobem ao longo de um eixo: from (coordenada de baixo) → to (coordenada do topo)
export const STAIRS = [
  { id: 'principal', x0: 8.2, x1: 9.5, z0: 2.5, z1: 7, axis: 'z', from: 7, to: 2.5, y0: 0, y1: 3, l: 0, steps: 15 },
  { id: 'sotao', x0: 1.2, x1: 5.2, z0: 0, z1: 1.3, axis: 'x', from: 5.2, to: 1.2, y0: 3, y1: 6, l: 1, steps: 14 },
  { id: 'porao', x0: 8.2, x1: 9.5, z0: 2.5, z1: 7, axis: 'z', from: 7, to: 2.5, y0: -3, y1: 0, l: -1, steps: 15 },
  { id: 'alcapao', x0: 4.6, x1: 5.9, z0: -3.5, z1: 1, axis: 'z', from: 1, to: -3.5, y0: -3, y1: 0, l: -1, steps: 15 },
];

export function levelOf(y) { return y > 4.5 ? 2 : y > 1.5 ? 1 : y > -1.5 ? 0 : -1; }

export function stairAt(x, z, y) {
  let m = null, md = 9; // duas escadas podem ficar uma sobre a outra: vale a mais próxima dos pés
  for (const s of STAIRS) {
    if (x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1) continue;
    if (y < s.y0 - 0.6 || y > s.y1 + 0.6) continue;
    const d = Math.abs(stairY(s, x, z) - y); if (d < md) { md = d; m = s; }
  }
  return m;
}

export function groundY(x, z, y) {
  const s = stairAt(x, z, y);
  if (s) {
    const v = s.axis === 'z' ? z : x;
    const t = Math.min(1, Math.max(0, (v - s.from) / (s.to - s.from)));
    return s.y0 + (s.y1 - s.y0) * t;
  }
  return levelOf(y) * FLOOR_H;
}

// a altura de verdade onde um pé pisa: na escada, o topo do degrau (groundY é a rampa por onde o corpo sobe)
export function pisoY(x, z, y) {
  const s = stairAt(x, z, y); if (!s) return levelOf(y) * FLOOR_H; const t = ((s.axis === 'z' ? z : x) - s.from) / (s.to - s.from);
  return s.y0 + ((s.y1 - s.y0) / s.steps) * Math.min(s.steps, Math.floor(Math.max(0, t) * s.steps + 0.06) + 1);
}

// ---------------------------------------------------------------- móveis
// r = quartos de volta; frente local = +z. s:0 = sem colisão
const f = (t, l, x, z, r, w, d, h, extra) => ({ t, l, x, z, r, w, d, h, s: 1, ...extra });
export const FURNITURE = [
  // sala
  f('tv', 0, 0.36, 8.6, 1, 1.5, 0.5, 0.55),
  f('sofa', 0, 3.5, 8.6, 3, 2.1, 0.95, 0.85),
  f('mesaCentro', 0, 1.95, 8.6, 1, 1.1, 0.6, 0.42),
  f('poltrona', 0, 1.5, 11.0, 2, 0.9, 0.85, 0.95),
  f('estante', 0, 1.6, 6.27, 0, 1.7, 0.36, 2.1, { seed: 3 }),
  f('mesaTelefone', 0, 6.12, 11.3, 3, 0.55, 0.42, 0.68),
  f('abajurPe', 0, 0.45, 11.5, 0, 0.35, 0.35, 1.6),
  f('tapete', 0, 2.4, 8.6, 1, 2.6, 2.9, 0, { s: 0, cor: 0 }),
  f('quadro', 0, 4.9, 11.92, 2, 0.6, 0.04, 0.75, { s: 0, y: 1.35, arte: 1 }),
  f('quadro', 0, 6.42, 7.2, 3, 0.5, 0.04, 0.62, { s: 0, y: 1.4, arte: 2 }),
  // cozinha
  f('bancada', 0, 1.85, 0.37, 0, 3.7, 0.6, 0.9, { pia: 1.15, fogao: -0.75 }),
  f('lavaLoucas', 0, 4.0, 0.37, 0, 0.6, 0.6, 0.9),
  f('bancada', 0, 4.75, 0.37, 0, 0.9, 0.6, 0.9),
  f('geladeira', 0, 5.6, 0.42, 0, 0.75, 0.7, 1.85),
  f('armarioAereo', 0, 1.2, 0.25, 0, 2.0, 0.36, 0.62, { s: 0, y: 1.42 }),
  f('armarioAereo', 0, 4.55, 0.25, 0, 1.2, 0.36, 0.62, { s: 0, y: 1.42 }),
  f('armarioAlto', 0, 0.38, 4.6, 1, 1.25, 0.6, 1.82, { hide: 'h_cozinha' }),
  f('mesaCozinha', 0, 3.3, 3.6, 0, 1.35, 0.85, 0.76),
  f('cadeira', 0, 2.9, 4.2, 2, 0.42, 0.42, 0.9, { s: 0, pintada: 1 }),
  f('cadeira', 0, 3.75, 3.0, 0, 0.42, 0.42, 0.9, { s: 0, pintada: 1 }),
  f('cadeira', 0, 4.35, 3.7, 3.3, 0.42, 0.42, 0.9, { s: 0, pintada: 1 }),
  f('lixeira', 0, 6.15, 3.4, 0, 0.35, 0.35, 0.6),
  // corredor
  f('aparador', 0, 6.76, 4.6, 1, 1.0, 0.32, 0.8),
  f('espelhoParede', 0, 6.6, 4.6, 1, 0.55, 0.05, 0.85, { s: 0, y: 1.15 }),
  f('relogio', 0, 6.8, 7.35, 1, 0.5, 0.38, 2.05),
  f('armario', 0, 9.15, 11.3, 3, 0.95, 0.6, 2.1, { hide: 'h_corredor' }),
  f('tapete', 0, 7.35, 4.9, 0, 0.95, 5.6, 0, { s: 0, cor: 1 }),
  f('quadro', 0, 9.42, 0.5, 3, 0.4, 0.04, 0.5, { s: 0, y: 1.4, arte: 3 }),
  f('quadro', 0, 9.0, 0.08, 0, 0.6, 0.04, 0.75, { s: 0, y: 1.35, arte: 4 }),
  // jantar
  f('mesaJantar', 0, 12.9, 9.4, 1, 2.3, 1.05, 0.77, { hide: 'h_mesa' }),
  f('cadeira', 0, 12.1, 8.7, 1, 0.42, 0.42, 0.95, { s: 0 }),
  f('cadeira', 0, 12.1, 10.0, 1.1, 0.42, 0.42, 0.95, { s: 0 }),
  f('cadeira', 0, 13.7, 8.8, 3, 0.42, 0.42, 0.95, { s: 0 }),
  f('cadeira', 0, 13.75, 10.1, 2.8, 0.42, 0.42, 0.95, { s: 0 }),
  f('cristaleira', 0, 15.7, 9.4, 3, 1.5, 0.45, 2.0),
  f('piano', 0, 14.4, 6.9, 0, 1.45, 0.6, 1.2),
  f('tapete', 0, 12.9, 9.4, 0, 2.6, 3.4, 0, { s: 0, cor: 2 }),
  f('quadro', 0, 9.58, 7.6, 1, 0.6, 0.04, 0.75, { s: 0, y: 1.35, arte: 5 }),
  // lavanderia
  f('lavadora', 0, 10.35, 0.42, 0, 0.62, 0.62, 0.88),
  f('lavadora', 0, 11.05, 0.42, 0, 0.62, 0.62, 0.88, { seca: 1 }),
  f('aquecedor', 0, 12.7, 0.5, 0, 0.55, 0.55, 1.7),
  f('armario', 0, 9.9, 4.4, 1, 0.95, 0.6, 2.1, { hide: 'h_lavanderia' }),
  f('cesto', 0, 12.75, 3.35, 0, 0.5, 0.45, 0.6),
  f('varal', 0, 11.4, 3.5, 0, 1.6, 0.1, 0, { s: 0 }),
  // banheiro térreo
  f('vaso', 0, 15.6, 1.3, 3, 0.4, 0.6, 0.75),
  f('pia', 0, 14.5, 0.32, 0, 0.7, 0.48, 0.85),
  f('banheira', 0, 15.05, 2.85, 2, 1.65, 0.75, 0.55),
  // despensa
  f('prateleira', 0, 15.78, 4.9, 3, 2.7, 0.36, 2.0, { seed: 5 }),
  f('caixas', 0, 14.1, 3.75, 0, 0.7, 0.6, 0.9, { seed: 1 }),
  // quarto do casal
  f('cama', 1, 1.15, 9.2, 1, 1.75, 2.1, 0.55),
  f('criado', 1, 0.32, 8.05, 1, 0.45, 0.42, 0.55, { abajur: 1 }),
  f('criado', 1, 0.32, 10.35, 1, 0.45, 0.42, 0.55),
  f('armario', 1, 5.4, 11.62, 2, 1.5, 0.62, 2.15, { hide: 'h_quarto' }),
  f('comoda', 1, 4.4, 6.32, 0, 1.25, 0.46, 1.0, { espelho: 1 }),
  f('tapete', 1, 3.3, 9.2, 0, 2.0, 2.6, 0, { s: 0, cor: 3 }),
  f('quadro', 1, 0.08, 9.2, 1, 0.75, 0.04, 0.6, { s: 0, y: 1.5, arte: 6 }),
  // escritório
  f('escrivaninha', 1, 0.48, 4.1, 1, 1.45, 0.7, 0.76),
  f('cadeira', 1, 1.15, 4.0, 3.2, 0.45, 0.45, 0.95, { s: 0 }),
  f('estante', 1, 2.1, 1.56, 0, 2.0, 0.36, 2.1, { seed: 8 }),
  f('armario', 1, 4.3, 1.68, 0, 1.0, 0.6, 2.1, { hide: 'h_escritorio' }),
  f('poltrona', 1, 4.9, 5.4, 2, 0.9, 0.85, 0.95),
  f('caixas', 1, 3.2, 5.6, 0, 0.8, 0.55, 0.7, { seed: 4 }),
  f('tapete', 1, 3.2, 3.8, 0, 2.6, 1.9, 0, { s: 0, cor: 1 }),
  // corredor de cima
  f('armario', 1, 6.9, 7.75, 1, 0.95, 0.6, 2.1, { hide: 'h_corredor2' }),
  f('mesinha', 1, 9.2, 11.5, 0, 0.45, 0.45, 0.65, { planta: 1 }),
  f('tapete', 1, 7.35, 6.0, 0, 0.95, 9.5, 0, { s: 0, cor: 1 }),
  f('quadro', 1, 6.58, 2.4, 1, 0.45, 0.04, 0.58, { s: 0, y: 1.4, arte: 7 }),
  f('quadro', 1, 6.58, 6.5, 1, 0.6, 0.04, 0.75, { s: 0, y: 1.35, arte: 8 }),
  f('quadro', 1, 9.42, 8.1, 3, 0.45, 0.04, 0.58, { s: 0, y: 1.4, arte: 9 }),
  // banheiro de cima
  f('banheira', 1, 15.5, 1.5, 3, 1.75, 0.82, 0.55, { cortina: 1, hide: 'h_banheira' }),
  f('vaso', 1, 13.4, 0.42, 0, 0.4, 0.6, 0.75),
  f('pia', 1, 11.4, 4.68, 2, 0.9, 0.48, 0.85, { espelho: 1 }),
  f('cesto', 1, 10.0, 4.6, 0, 0.5, 0.45, 0.6),
  // quarto de infância
  f('camaInfantil', 1, 15.35, 10.7, 2, 1.0, 1.85, 0.5),
  f('armario', 1, 11.2, 11.62, 2, 1.1, 0.62, 2.1, { hide: 'h_infancia' }),
  f('casaBonecas', 1, 15.55, 6.3, 3, 0.9, 0.5, 1.0),
  f('bau', 1, 11.0, 5.38, 0, 0.95, 0.5, 0.5, { oco: 1 }),
  f('cavalinho', 1, 12.4, 8.3, 0.6, 0.35, 0.95, 0.85),
  f('tapete', 1, 13.2, 8.6, 0, 2.6, 2.6, 0, { s: 0, cor: 4 }),
  f('desenhos', 1, 9.58, 7.0, 1, 1.5, 0.02, 0.9, { s: 0, y: 0.9 }),
  // sótão
  f('caixas', 2, 8.9, 1.2, 0, 1.6, 1.4, 1.5, { seed: 2 }),
  f('caixas', 2, 0.8, 4.0, 1, 1.9, 1.1, 1.2, { seed: 6 }),
  f('caixas', 2, 9.2, 4.6, 1, 1.4, 1.0, 1.0, { seed: 9 }),
  f('chamine', 2, 6.4, 5.4, 0, 1.0, 1.0, 3.5),
  f('manequim', 2, 2.9, 8.2, 0, 0.5, 0.5, 1.7),
  f('manequim', 2, 7.7, 8.3, 3.4, 0.5, 0.5, 1.75),
  f('armario', 2, 9.6, 7.4, 3, 1.0, 0.6, 2.0, { hide: 'h_sotao', velho: 1 }),
  f('bau', 2, 1.4, 11.3, 0, 1.0, 0.55, 0.55),
  f('cadeiraBalanco', 2, 1.3, 7.0, 0.7, 0.55, 0.7, 1.0),
  f('mesaOuija', 2, 5.0, 10.0, 0, 0.85, 0.85, 0.36),
  // biblioteca
  f('estante', 0, -6.74, 6.3, 1, 1.5, 0.36, 2.1, { seed: 21 }),
  f('estante', 0, -6.74, 10.7, 1, 2.0, 0.36, 2.1, { seed: 22 }),
  f('estante', 0, -1.35, 11.74, 2, 2.0, 0.36, 2.1, { seed: 23 }),
  f('estante', 0, -3.4, 8.85, 0, 2.6, 0.36, 2.1, { seed: 24 }),
  f('escrivaninha', 0, -2.3, 5.45, 0, 1.45, 0.7, 0.76),
  f('cadeira', 0, -2.3, 6.2, 2.1, 0.45, 0.45, 0.95, { s: 0 }),
  f('poltrona', 0, -5.3, 11.2, 2, 0.9, 0.85, 0.95),
  f('armario', 0, -0.38, 9.7, 3, 0.95, 0.6, 2.1, { hide: 'h_biblioteca' }),
  f('tapete', 0, -3.5, 10.6, 1, 2.0, 2.8, 0, { s: 0, cor: 0 }),
  f('quadro', 0, -0.08, 8.3, 3, 0.68, 0.04, 0.55, { s: 0, y: 1.42, arte: 10 }),
  // garagem
  f('carro', 0, 20.3, 8.9, 0, 1.78, 4.94, 1.35, { hide: 'h_carro' }),
  f('portaoGaragem', 0, 20.3, 11.9, 2, 3.2, 0.06, 2.35, { s: 0 }),
  f('prateleira', 0, 22.78, 10.4, 3, 2.2, 0.36, 2.0, { seed: 31 }),
  f('pneus', 0, 16.6, 11.4, 0, 0.7, 0.7, 0.85),
  f('caixas', 0, 16.6, 9.6, 1, 0.9, 0.7, 1.0, { seed: 33 }),
  // oficina
  f('bancadaFerr', 0, 19.5, 0.44, 0, 3.0, 0.7, 0.9),
  f('prateleira', 0, 16.26, 2.6, 1, 2.4, 0.36, 2.0, { seed: 35 }),
  f('armario', 0, 22.1, 5.1, 2, 1.0, 0.6, 2.0, { hide: 'h_oficina', velho: 1 }),
  f('caixas', 0, 22.4, 0.7, 0, 0.8, 0.7, 0.9, { seed: 36 }),
  // porão
  f('barril', -1, 12.95, 11.4, 0, 0.62, 0.62, 0.9),
  f('barril', -1, 12.2, 11.5, 0, 0.62, 0.62, 0.9),
  f('prateleira', -1, 10.3, 11.78, 2, 2.4, 0.36, 2.0, { seed: 41 }),
  f('caixas', -1, 7.0, 11.4, 0, 0.8, 0.8, 1.1, { seed: 42 }),
  f('armario', -1, 13.16, 9.2, 3, 1.0, 0.6, 2.0, { hide: 'h_porao', velho: 1 }),
  // sala da caldeira
  f('fornalha', -1, 14.6, 1.95, 0, 1.5, 1.5, 2.2),
  f('carvao', -1, 12.6, 1.55, 0, 1.3, 0.9, 0.5),
  f('disjuntor', -1, 9.64, 4.6, 1, 0.5, 0.14, 0.7, { s: 0, y: 1.2 }),
  f('prateleira', -1, 15.78, 5.2, 3, 2.0, 0.36, 2.0, { seed: 44 }),
  f('caixas', -1, 10.0, 6.45, 0, 0.7, 0.7, 0.9, { seed: 45 }),
  // adega
  f('adegaRack', -1, 0.27, 3.6, 1, 3.0, 0.4, 1.9),
  f('barril', -1, 0.6, 6.4, 0, 0.62, 0.62, 0.9),
  f('barril', -1, 1.35, 6.5, 0, 0.62, 0.62, 0.9),
  f('mesaCozinha', -1, 3.2, 4.2, 0, 1.2, 0.8, 0.76),
  f('caixas', -1, 2.2, 1.5, 0, 0.9, 0.7, 0.8, { seed: 47 }),
  // quartinho
  f('colchao', -1, 0.75, 10.8, 0, 0.95, 1.9, 0.2),
  f('criado', -1, 1.6, 11.65, 2, 0.45, 0.42, 0.55),
  f('caixas', -1, 5.9, 7.6, 0, 0.8, 0.7, 0.9, { seed: 49 }),
  f('cadeiraBalanco', -1, 4.6, 11.2, 2.6, 0.55, 0.7, 1.0),
  f('mural', -1, 3.2, 7.08, 0, 2.6, 0.02, 1.4, { s: 0, y: 0.85 }),
  f('desenhos', -1, 0.08, 8.9, 1, 1.5, 0.02, 0.9, { s: 0, y: 1.0 }),
  // quarto de hóspedes
  f('cama', 1, 21.85, 9.9, 3, 1.6, 2.1, 0.55),
  f('criado', 1, 22.7, 8.75, 3, 0.45, 0.42, 0.55, { abajur: 1 }),
  f('armario', 1, 19.3, 11.62, 2, 1.2, 0.62, 2.15, { hide: 'h_hospedes' }),
  f('comoda', 1, 17.3, 5.82, 0, 1.25, 0.46, 1.0, { espelho: 1, pintada: 1 }),
  f('tapete', 1, 19.4, 9.0, 0, 2.0, 2.6, 0, { s: 0, cor: 2 }),
  f('quadro', 1, 21.6, 5.58, 0, 0.6, 0.04, 0.75, { s: 0, y: 1.35, arte: 11 }),
  // ateliê
  f('maquinaCostura', 1, 19.5, 0.5, 0, 1.2, 0.55, 0.78),
  f('cadeira', 1, 19.5, 1.2, 2, 0.42, 0.42, 0.95, { s: 0, pintada: 1 }),
  f('manequim', 1, 17.0, 1.1, 0.4, 0.5, 0.5, 1.7),
  f('manequim', 1, 22.35, 2.35, 3.6, 0.5, 0.5, 1.68),
  f('manequim', 1, 16.8, 3.7, 1.2, 0.5, 0.5, 1.72),
  f('armario', 1, 22.62, 3.8, 3, 1.0, 0.6, 2.1, { hide: 'h_atelie' }),
  f('bau', 1, 17.0, 5.1, 2, 0.95, 0.5, 0.5),
  // varanda
  f('cadeiraBalanco', 1, 22.35, 12.62, 0.3, 0.55, 0.7, 1.0),
  // galpão
  f('bancadaFerr', 0, 17.6, -10.62, 0, 2.6, 0.6, 0.9),
  f('armario', 0, 15.42, -9.8, 1, 0.95, 0.6, 2.0, { hide: 'h_galpao', velho: 1 }),
  f('lenha', 0, 19.1, -8.7, 1, 1.4, 0.5, 0.9),
  f('mesinha', 0, 17.98, -9.3, 0, 0.56, 0.56, 0.62, { cha: 1 }),
  f('cadeira', 0, 18.58, -9.3, 3, 0.42, 0.42, 0.9, { boneco: 1 }),
  f('cadeira', 0, 17.3, -9.12, 1.2, 0.42, 0.42, 0.9),
  // quintal
  f('arvore', 0, -5.0, -6.0, 0, 0.6, 0.6, 7, { seed: 1 }),
  f('arvore', 0, 1.6, -10.4, 0, 0.6, 0.6, 7.6, { seed: 2 }),
  f('arvore', 0, 10.4, -9.4, 0, 0.7, 0.7, 8.2, { seed: 3, galho: 1 }),
  f('arvore', 0, 23.4, -11.4, 0, 0.6, 0.6, 7.2, { seed: 4 }),
  f('arvore', 0, -6.4, 17.2, 0, 0.7, 0.7, 7.8, { seed: 5 }),
  f('arvore', 0, 1.2, 18.4, 0, 0.6, 0.6, 6.8, { seed: 6 }),
  f('arvore', 0, 15.6, 17.8, 0, 0.7, 0.7, 8.4, { seed: 7 }),
  f('arvore', 0, 23.2, 16.6, 0, 0.6, 0.6, 7.4, { seed: 8 }),
  f('balanco', 0, 12.3, -9.4, 0, 0.6, 0.3, 0, { s: 0 }),
  f('poco', 0, -4.4, -11.2, 0, 1.5, 1.5, 0.85),
  f('casinhaCao', 0, -8.7, -2.6, 1, 0.9, 1.1, 0.9),
  f('varalFora', 0, 20.0, -4.2, 0, 4.0, 0.1, 0, { s: 0 }),
  f('lenha', 0, 25.4, 5.2, 3, 2.6, 0.5, 1.2),
  f('lixeiraFora', 0, 25.4, 8.4, 0, 0.6, 0.6, 1.05),
  f('lixeiraFora', 0, 25.4, 9.2, 0.2, 0.6, 0.6, 1.05),
  f('banco', 0, 12.4, 15.4, 2, 1.6, 0.5, 0.85),
  f('caixaCorreio', 0, 9.5, 21.3, 0, 0.3, 0.3, 1.2),
];

// ---------------------------------------------------------------- pontos de interesse
export const BOARD = { x: 5.0, y: 6.42, z: 10.0, l: 2 };
export const PHONE = { x: 6.1, y: 0.75, z: 11.3, l: 0 };
export const DISHWASHER = { x: 4.0, y: 0.45, z: 0.7, l: 0 };

// Esconderijos: posição da câmera, direção do olhar (yaw) e ponto de saída.
export const HIDES = [
  { id: 'h_corredor', n: 'armário', x: 9.2, z: 11.3, y: 1.45, yaw: Math.PI / 2, ex: 8.5, ez: 11.0, l: 0 },
  { id: 'h_mesa', n: 'mesa', x: 12.9, z: 9.6, y: 0.5, yaw: 0, ex: 12.9, ez: 7.75, l: 0 },
  { id: 'h_lavanderia', n: 'armário', x: 9.85, z: 4.4, y: 1.45, yaw: -Math.PI / 2, ex: 10.65, ez: 4.4, l: 0 },
  { id: 'h_corredor2', n: 'armário', x: 6.85, z: 7.75, y: 1.45, yaw: -Math.PI / 2, ex: 7.65, ez: 7.75, l: 1 },
  { id: 'h_quarto', n: 'guarda-roupa', x: 5.4, z: 11.68, y: 1.45, yaw: 0, ex: 5.4, ez: 10.9, l: 1 },
  { id: 'h_escritorio', n: 'armário', x: 4.3, z: 1.62, y: 1.45, yaw: Math.PI, ex: 4.3, ez: 2.45, l: 1 },
  { id: 'h_banheira', n: 'banheira', x: 15.55, z: 1.9, y: 0.85, yaw: Math.PI / 2, ex: 14.7, ez: 1.6, l: 1 },
  { id: 'h_infancia', n: 'guarda-roupa', x: 11.2, z: 11.68, y: 1.45, yaw: 0, ex: 11.2, ez: 10.9, l: 1 },
  { id: 'h_sotao', n: 'armário', x: 9.65, z: 7.4, y: 1.4, yaw: Math.PI / 2, ex: 8.85, ez: 7.4, l: 2 },
  { id: 'h_cozinha', n: 'armário', x: 0.36, z: 4.6, y: 1.4, yaw: -Math.PI / 2, ex: 1.15, ez: 4.6, l: 0, lado: -1 },
  { id: 'h_biblioteca', n: 'armário', x: -0.34, z: 9.7, y: 1.45, yaw: Math.PI / 2, ex: -1.15, ez: 9.7, l: 0 },
  { id: 'h_carro', n: 'carro', x: 19.96, z: 8.88, y: 1.1, yaw: Math.PI, ex: 18.85, ez: 8.95, l: 0, /* na história ele se deita no banco: os olhos ficam abaixo do vidro */ baixo: { x: 20.45, y: 0.68, z: 8.86, yaw: Math.PI / 2, pitch: 0.46, rola: 0.34, giro: 0.3, cima: 0.14 } },
  { id: 'h_oficina', n: 'armário', x: 22.1, z: 5.15, y: 1.4, yaw: 0, ex: 22.1, ez: 4.35, l: 0 },
  { id: 'h_porao', n: 'armário', x: 13.2, z: 9.2, y: 1.4, yaw: Math.PI / 2, ex: 12.4, ez: 9.2, l: -1 },
  { id: 'h_hospedes', n: 'guarda-roupa', x: 19.3, z: 11.68, y: 1.45, yaw: 0, ex: 19.3, ez: 10.9, l: 1 },
  { id: 'h_atelie', n: 'armário', x: 22.66, z: 3.8, y: 1.45, yaw: Math.PI / 2, ex: 21.85, ez: 3.8, l: 1 },
  // embaixo das camas: deitado de lado, com os olhos na altura do rodapé
  { id: 'h_cama', n: 'cama', x: 1.25, z: 9.72, y: 0.2, yaw: -2.62, ex: 1.6, ez: 10.6, l: 1 },
  { id: 'h_camaInfancia', n: 'cama', x: 15.25, z: 10.6, y: 0.2, yaw: Math.PI / 2, ex: 14.4, ez: 10.55, l: 1 },
  { id: 'h_camaHospedes', n: 'cama', x: 21.6, z: 9.5, y: 0.2, yaw: 0.5215, ex: 21.15, ez: 8.62, l: 1 },
  { id: 'h_galpao', n: 'armário', x: 15.38, z: -9.8, y: 1.4, yaw: -Math.PI / 2, ex: 16.2, ez: -9.8, l: 0 },
];

// dentro de um armário, os olhos ficam atrás de uma das portas, e não da trave do meio
for (const h of HIDES) { const m = FURNITURE.find((q) => q.hide === h.id); if (m?.t.startsWith('armario')) { const s = ((h.lado || 1) * m.w) / 4; h.cx = h.x + Math.cos(h.yaw) * s; h.cz = h.z - Math.sin(h.yaw) * s; } }

// Grades dos dutos de ar: uma por cômodo, no alto da parede. nx,nz = lado para onde a grade abre.
const vento = (room, l, x, z, nx, nz, alt = 2.42) => ({ room, l, x, z, nx, nz, y: l * 3 + alt });
export const DUTOS = [
  vento('sala', 0, 3.0, 6, 0, 1), vento('cozinha', 0, 2.6, 6, 0, -1), vento('corredor', 0, 6.5, 5.9, 1, 0), vento('jantar', 0, 13.7, 6.5, 0, 1), vento('lavanderia', 0, 13.2, 3.3, -1, 0),
  vento('banheiro', 0, 14.7, 3.3, 0, -1), vento('despensa', 0, 14.7, 3.3, 0, 1), vento('quarto', 1, 2.7, 6, 0, 1), vento('escritorio', 1, 4.0, 6, 0, -1), vento('corredor2', 1, 6.5, 5.3, 1, 0),
  vento('banheiro2', 1, 12.2, 5, 0, -1), vento('infancia', 1, 12.4, 5, 0, 1), vento('sotao', 2, 10, 2.9, -1, 0, 1.5), vento('biblioteca', 0, 0, 8.6, -1, 0), vento('garagem', 0, 20.8, 5.5, 0, 1),
  vento('oficina', 0, 20.8, 5.5, 0, -1), vento('hospedes', 1, 20.8, 5.5, 0, 1), vento('atelie', 1, 21.4, 5.5, 0, -1), vento('porao', -1, 12.6, 7, 0, 1), vento('caldeira', -1, 13.4, 7, 0, -1),
  vento('adega', -1, 6.5, 5.6, -1, 0), vento('quartinho', -1, 6.5, 11.2, -1, 0), vento('tunel', -1, 6.5, 5.6, 1, 0),
];

// Onde cada objeto do ritual pode aparecer.
export const ITEM_SPOTS = {
  vela: [
    { x: 12.9, y: 0.79, z: 9.9, l: 0, room: 'jantar' },
    { x: 14.75, y: 0.88, z: 0.34, l: 0, room: 'banheiro' },
    { x: 3.55, y: 0.78, z: 3.6, l: 0, room: 'cozinha' },
    { x: 11.75, y: 3.88, z: 4.66, l: 1, room: 'banheiro2' },
  ],
  bilhete: [
    { x: 0.5, y: 3.79, z: 4.45, l: 1, room: 'escritorio' },
    { x: 0.36, y: 3.58, z: 10.35, l: 1, room: 'quarto' },
    { x: 1.95, y: 0.45, z: 8.85, l: 0, room: 'sala' },
    { x: 14.4, y: 1.23, z: 6.85, l: 0, room: 'jantar' },
  ],
  boneca: [
    { x: 15.3, y: 3.56, z: 10.2, l: 1, room: 'infancia' },
    { x: 10.35, y: 0.91, z: 0.42, l: 0, room: 'lavanderia' },
    { x: 14.1, y: 0.95, z: 3.75, l: 0, room: 'despensa' },
    { x: 1.5, y: 0.52, z: 10.95, l: 0, room: 'sala' },
  ],
};

// Pontos por onde a Ashley ronda.
export const WANDER = [
  [5.2, 0, 10.6], [5.3, 0, 7.2], [2.5, 0, 7.2], [2.0, 0, 2.2], [5.4, 0, 4.8], [7.35, 0, 1.4], [7.4, 0, 10.5], [8.8, 0, 8.2],
  [10.8, 0, 8.0], [10.6, 0, 11.2], [14.9, 0, 11.2], [11.4, 0, 2.6], [12.3, 0, 5.4], [14.2, 0, 1.4], [14.3, 0, 5.3],
  [7.35, 3, 1.4], [7.35, 3, 6], [7.35, 3, 11], [8.8, 3, 9.5], [4.2, 3, 8.2], [3.4, 3, 10.8], [3.2, 3, 3.5], [5.6, 3, 3.2],
  [11.0, 3, 2.2], [14.0, 3, 3.4], [11.2, 3, 7.6], [14.0, 3, 9.8], [3.5, 6, 4.0], [8.0, 6, 2.8], [4.0, 6, 6.8], [8.4, 6, 10.4], [2.4, 6, 10.2],
];
// Pontos dos cômodos que só a história usa.
export const WANDER2 = [
  [-1.5, 0, 7.4], [-5.2, 0, 7.6], [-3.4, 0, 10.4], [17.6, 0, 8.4], [18.2, 0, 11.2], [18.4, 0, 3.2], [21.6, 0, 2.6], [8.0, -3, 9.4], [11.6, -3, 9.6], [11.6, -3, 4.2], [14.0, -3, 5.4], [7.35, -3, 2.2],
  [4.6, -3, 5.4], [2.4, -3, 2.9], [3.0, -3, 9.6], [18.2, 3, 8.4], [19.9, 3, 7.0], [19.6, 3, 3.0], [18.0, 3, 2.4], [9.0, 3, 12.9], [20.0, 3, 12.9], [16.5, 0, -8.7],
];

// ---------------------------------------------------------------- colisão
export const DOORS = [];
export const BOXES = { '-1': [], 0: [], 1: [], 2: [] };

function addWall(w) {
  const alongX = w.z1 === w.z2;
  const a0 = alongX ? w.x1 : w.z1;
  const a1 = alongX ? w.x2 : w.z2;
  const p = alongX ? w.z1 : w.x1;
  const t = w.rail ? 0.05 : WALL_T / 2;
  const put = (s, e, extra = {}) => {
    if (e - s < 0.01) return;
    const b = alongX
      ? { x0: s, x1: e, z0: p - t, z1: p + t }
      : { x0: p - t, x1: p + t, z0: s, z1: e };
    BOXES[w.l].push({ ...b, tall: !w.rail && !w.grade, ...extra });
  };
  let cur = a0;
  for (const o of [...w.o].sort((m, n) => m.c - n.c)) {
    if (o.k === 'janela') continue;
    put(cur, o.c - o.w / 2);
    if (o.k === 'porta') {
      const d = { ...o, l: w.l, axis: alongX ? 'x' : 'z', p, x: alongX ? o.c : p, z: alongX ? p : o.c, y: w.l * FLOOR_H };
      DOORS.push(d);
      put(o.c - o.w / 2, o.c + o.w / 2, { door: o.id });
    }
    cur = o.c + o.w / 2;
  }
  put(cur, a1);
}
WALLS.forEach(addWall);

for (const it of FURNITURE) {
  // cadeira em qualquer ângulo: um quadrado um pouco menor do que ela, para dar para passar rente
  if (it.t === 'cadeira') { BOXES[it.l].push({ x0: it.x - 0.18, x1: it.x + 0.18, z0: it.z - 0.18, z1: it.z + 0.18, tall: false, furn: 1 }); continue; }
  if (!it.s || it.h <= 0) continue;
  const odd = Math.round(it.r) % 2 === 1;
  const w = (odd ? it.d : it.w) / 2;
  const d = (odd ? it.w : it.d) / 2;
  BOXES[it.l].push({ x0: it.x - w, x1: it.x + w, z0: it.z - d, z1: it.z + d, tall: it.h > 1.5, furn: 1 });
}

// interruptores: sempre do lado de dentro, junto da passagem por onde se entra. n = para onde a placa olha
const PAREDE = WALL_T / 2, inter = (room, l, x, z, nx, nz) => ({ room, l, x: x + nx * PAREDE, y: l * FLOOR_H + 1.15, z: z + nz * PAREDE, nx, nz });
export const INTERRUPTORES = [
  inter('sala', 0, 6.5, 7.98, -1, 0), inter('cozinha', 0, 6.5, 1.95, -1, 0), inter('corredor', 0, 7.22, 12, 0, -1), inter('corredor', 0, 7.25, 0, 0, 1), inter('jantar', 0, 9.5, 8.52, 1, 0),
  inter('lavanderia', 0, 9.5, 1.95, 1, 0), inter('banheiro', 0, 13.2, 2.42, 1, 0), inter('despensa', 0, 13.2, 5.58, 1, 0), inter('biblioteca', 0, 0, 7.78, -1, 0), inter('garagem', 0, 16, 8.1, 1, 0), inter('oficina', 0, 18.7, 5.5, 0, -1), inter('galpao', 0, 17.2, -7.5, 0, -1),
  inter('quarto', 1, 6.5, 8.3, -1, 0), inter('escritorio', 1, 6.5, 3.3, -1, 0), inter('corredor2', 1, 9.5, 8.78, -1, 0), inter('corredor2', 1, 6.5, 3.3, 1, 0), inter('banheiro2', 1, 9.5, 1.93, 1, 0), inter('infancia', 1, 9.5, 8.8, 1, 0), inter('hospedes', 1, 18.3, 12, 0, -1), inter('atelie', 1, 20.2, 5.5, 0, -1),
  inter('sotao', 2, 5.9, 0, 0, 1), inter('porao', -1, 9.72, 7, 0, 1), inter('caldeira', -1, 12.18, 7, 0, -1), inter('tunel', -1, 6.5, 6.6, 1, 0), inter('adega', -1, 6.5, 4.2, -1, 0), inter('quartinho', -1, 6.5, 8.8, -1, 0),
];

export const DOOR_BY_ID = Object.fromEntries(DOORS.map((d) => [d.id, d]));

// Empurra um círculo para fora das caixas. isOpen(id) diz se a porta está aberta.
// anda m metros na direção (ux, uz) em passos curtos, encostando no que houver: nunca passa para o outro lado de uma grade nem muda de andar
export function desliza(x, z, ux, uz, m, y, r, isOpen) {
  const y0 = groundY(x, z, y + 0.3);
  for (let f = 0; f < m; f += 0.03) {
    const p = Math.min(0.03, m - f), [nx, nz] = collide(x + ux * p, z + uz * p, y, r, isOpen);
    if (Math.abs(groundY(nx, nz, y + 0.3) - y0) > 0.12) break;
    x = nx; z = nz;
  }
  return [x, z];
}

export function collide(x, z, y, r, isOpen) {
  const boxes = BOXES[levelOf(y)];
  for (let pass = 0; pass < 3; pass++) {
    let hit = false;
    for (const b of boxes) {
      if (b.door && isOpen(b.door)) continue;
      const nx = Math.max(b.x0, Math.min(x, b.x1));
      const nz = Math.max(b.z0, Math.min(z, b.z1));
      const dx = x - nx, dz = z - nz;
      const d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      hit = true;
      if (d2 > 1e-8) {
        const d = Math.sqrt(d2);
        x = nx + (dx / d) * r;
        z = nz + (dz / d) * r;
      } else {
        const l = x - b.x0, ri = b.x1 - x, u = z - b.z0, dn = b.z1 - z;
        const m = Math.min(l, ri, u, dn);
        if (m === l) x = b.x0 - r; else if (m === ri) x = b.x1 + r; else if (m === u) z = b.z0 - r; else z = b.z1 + r;
      }
    }
    if (!hit) break;
  }
  return [x, z];
}

export function segBox(ax, az, bx, bz, b) {
  let t0 = 0, t1 = 1;
  const dx = bx - ax, dz = bz - az;
  for (const [p, d, lo, hi] of [[ax, dx, b.x0, b.x1], [az, dz, b.z0, b.z1]]) {
    if (Math.abs(d) < 1e-9) { if (p < lo || p > hi) return false; continue; }
    let u = (lo - p) / d, v = (hi - p) / d;
    if (u > v) [u, v] = [v, u];
    t0 = Math.max(t0, u); t1 = Math.min(t1, v);
    if (t0 > t1) return false;
  }
  return true;
}

// Linha de visão entre dois pontos {x,y,z} (y = chão).
export function los(a, b, isOpen) {
  if (Math.abs(a.y - b.y) > 1.7) return false;
  const lv = levelOf(a.y), lw = levelOf(b.y);
  for (const l of lv === lw ? [lv] : [lv, lw]) {
    for (const bx of BOXES[l]) {
      if (!bx.tall) continue;
      if (bx.door && isOpen(bx.door)) continue;
      if (segBox(a.x, a.z, b.x, b.z, bx)) return false;
    }
  }
  return true;
}

// Som: passagens (portas e arcos) e quantas paredes há entre dois pontos do mesmo andar.
export const PASSAGENS = WALLS.flatMap((w) => w.o.filter((o) => o.k !== 'janela').map((o) => { const X = w.z1 === w.z2; return { id: o.id, l: w.l, x: X ? o.c : w.x1, z: X ? w.z1 : o.c }; }));
export function barreiras(a, b, l, isOpen) {
  let n = 0; for (const bx of BOXES[l]) { if (!bx.tall || bx.furn || (bx.door && isOpen(bx.door))) continue; if (segBox(a.x, a.z, b.x, b.z, bx)) n += bx.door ? 0.6 : 1; } return n;
}

// dá para usar o que está em t = {x, y, z} com os pés em `a`? Nada de atravessar parede, porta fechada, teto ou piso. porta: id da porta, quando o alvo é ela
export function alcanca(a, t, isOpen, porta) {
  const plano = Math.abs(a.y / FLOOR_H - Math.round(a.y / FLOOR_H)) < 0.02; if (plano ? t.y < a.y - 0.15 || t.y > a.y + FLOOR_H - 0.1 : Math.abs(t.y - a.y - 1) > 1.8) return false;
  const la = levelOf(a.y), niveis = new Set(plano ? [la] : [Math.floor((a.y + 0.02) / FLOOR_H), Math.ceil(a.y / FLOOR_H), levelOf(t.y)]), livre = (x, z) => { for (const l of niveis) for (const b of BOXES[l] || []) { if (!b.tall || b.furn || (b.door && (b.door === porta || isOpen(b.door)))) continue; if (segBox(a.x, a.z, x, z, b)) return false; } return true; };
  if (livre(t.x, t.z)) return true; if (!porta) return false; const d = DOOR_BY_ID[porta], X = d.axis === 'x', s = Math.sign(X ? a.z - d.z : a.x - d.x) * 0.2; return livre(d.x + (X ? 0 : s), d.z + (X ? s : 0));
}

// ---------------------------------------------------------------- navegação (A*)
const C = 0.25, OX = TERRENO.x0, OZ = TERRENO.z0, NX = (TERRENO.x1 - OX) / C, NZ = (TERRENO.z1 - OZ) / C, N = NX * NZ;
const NAV_R = 0.27, IX = (x) => Math.floor((x - OX) / C), IZ = (z) => Math.floor((z - OZ) / C), PX = (i) => OX + (i + 0.5) * C, PZ = (j) => OZ + (j + 0.5) * C, LV = (l) => (l + 1) * N;
let grid = null, links = null, alt = null, portas = null; // alt: altura do chão na célula; portas: célula → porta que passa por ela

function buildNav() {
  grid = new Uint8Array(N * 4); // 0 bloqueado, 1 livre, 2 perto de parede
  links = new Map(); portas = new Map(); alt = new Float32Array(N * 4);
  for (const b of DOORS) { const X = b.axis === 'x', h = b.w / 2; for (let j = IZ(b.z - (X ? 0.2 : h)); j <= IZ(b.z + (X ? 0.2 : h)); j++) for (let i = IX(b.x - (X ? h : 0.2)); i <= IX(b.x + (X ? h : 0.2)); i++) portas.set(LV(b.l) + j * NX + i, b.id); }
  const sala = (l, x, z) => l === 0 || ROOMS.some((r) => r.l === l && x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1);
  const free = (l, x, z, r) => {
    for (const b of BOXES[l]) {
      if (b.door) continue;
      const nx = Math.max(b.x0, Math.min(x, b.x1)), nz = Math.max(b.z0, Math.min(z, b.z1));
      if ((x - nx) ** 2 + (z - nz) ** 2 < r * r) return false;
    }
    return true;
  };
  for (let l = -1; l < 3; l++) for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const x = PX(i), z = PZ(j);
    if (!sala(l, x, z)) continue;
    let v = free(l, x, z, NAV_R) ? (free(l, x, z, NAV_R + 0.2) ? 1 : 2) : 0;
    for (const s of STAIRS) {
      if (x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1) continue;
      if (l === s.l) {
        const side = s.axis === 'z' ? Math.min(x - s.x0, s.x1 - x) : Math.min(z - s.z0, s.z1 - z);
        v = side > NAV_R + 0.05 ? 1 : 0;
      } else if (l === s.l + 1 && !STAIRS.some((q) => q.l === l && x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1)) v = 0;
    }
    grid[LV(l) + j * NX + i] = v; if (v) alt[LV(l) + j * NX + i] = cellPos(LV(l) + j * NX + i).y;
  }
  for (const s of STAIRS) {
    const sg = Math.sign(s.to - s.from);
    for (let k = 0; k < (s.axis === 'z' ? NX : NZ); k++) {
      const lat = s.axis === 'z' ? PX(k) : PZ(k);
      if (s.axis === 'z' ? lat < s.x0 || lat > s.x1 : lat < s.z0 || lat > s.z1) continue;
      const cell = (l, v) => {
        return s.axis === 'z' ? LV(l) + IZ(v) * NX + k : LV(l) + k * NX + IX(v);
      };
      const a = cell(s.l, s.to - sg * C * 0.5);
      if (!grid[a]) continue;
      const pt = DOORS.find((d) => d.l === s.l + 1 && Math.abs((s.axis === 'z' ? d.z : d.x) - s.to) < 0.3 && Math.abs((s.axis === 'z' ? d.x : d.z) - lat) < d.w)?.id;
      for (let q = 0; q < 5; q++) {
        const b = cell(s.l + 1, s.to + sg * C * (0.5 + q));
        if (grid[b]) {
          links.set(a, [...(links.get(a) || []), [b, pt]]);
          links.set(b, [...(links.get(b) || []), [a, pt]]);
          break;
        }
      }
    }
  }
}

function cellOf(x, z, y) {
  // Na escada, o nó pertence ao andar de baixo dela.
  const s = stairAt(x, z, y);
  const l = s ? s.l : levelOf(y);
  let i = Math.max(0, Math.min(NX - 1, IX(x)));
  let j = Math.max(0, Math.min(NZ - 1, IZ(z)));
  if (grid[LV(l) + j * NX + i]) return LV(l) + j * NX + i;
  for (let r = 1; r < 6; r++) {
    let best = -1, bd = 1e9;
    for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
      const a = i + di, b = j + dj;
      if (a < 0 || b < 0 || a >= NX || b >= NZ) continue;
      const n = LV(l) + b * NX + a;
      if (!grid[n]) continue;
      const d = (PX(a) - x) ** 2 + (PZ(b) - z) ** 2;
      if (d < bd) { bd = d; best = n; }
    }
    if (best >= 0) return best;
  }
  return -1;
}

function cellPos(n) {
  const l = Math.floor(n / N) - 1, m = n % N;
  const x = PX(m % NX), z = PZ(Math.floor(m / NX));
  const s = STAIRS.find((q) => q.l === l && x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1);
  const y = s ? groundY(x, z, (s.y0 + s.y1) / 2 + 0.0) : l * FLOOR_H;
  return { x, y: s ? stairY(s, x, z) : y, z, stair: !!s };
}
function stairY(s, x, z) {
  const v = s.axis === 'z' ? z : x;
  return s.y0 + (s.y1 - s.y0) * Math.min(1, Math.max(0, (v - s.from) / (s.to - s.from)));
}

function lineFree(a, b, folhas) {
  const l = levelOf(a.y);
  const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / 0.12);
  for (let i = 0; i <= n; i++) {
    const x = a.x + ((b.x - a.x) * i) / n, z = a.z + ((b.z - a.z) * i) / n;
    const n0 = LV(l) + IZ(z) * NX + IX(x); if (grid[n0] !== 1 || folhas?.has(n0)) return false;
  }
  return true;
}

// células por onde passam folhas de porta abertas: [andar, x0, z0, x1, z1]. Quem anda dá a volta nelas
export function celulas(segs, r = 0.26) {
  const s = new Set(); for (const [l, x0, z0, x1, z1] of segs) { const dx = x1 - x0, dz = z1 - z0, L = dx * dx + dz * dz || 1; for (let j = IZ(Math.min(z0, z1) - r); j <= IZ(Math.max(z0, z1) + r); j++) for (let i = IX(Math.min(x0, x1) - r); i <= IX(Math.max(x0, x1) + r); i++) { const x = PX(i), z = PZ(j), t = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / L)); if (Math.hypot(x - x0 - dx * t, z - z0 - dz * t) < r) s.add(LV(l) + j * NX + i); } } return s;
}
// barra(id): portas que não deixam passar (trancadas). folhas: células de celulas()
export function findPath(from, to, barra, folhas) {
  if (!grid) buildNav();
  const s = cellOf(from.x, from.z, from.y), g = cellOf(to.x, to.z, to.y);
  if (s < 0 || g < 0) return null;
  const gp = cellPos(g);
  const h = (n) => { const p = cellPos(n); return Math.hypot(p.x - gp.x, p.z - gp.z) + Math.abs(p.y - gp.y) * 1.5; };
  const dist = new Map([[s, 0]]), prev = new Map(), done = new Set();
  const heap = [[h(s), s]];
  const push = (e) => { heap.push(e); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => {
    const top = heap[0], last = heap.pop();
    if (heap.length) {
      heap[0] = last; let i = 0;
      for (;;) { let m = i; const a = 2 * i + 1, b = a + 1; if (a < heap.length && heap[a][0] < heap[m][0]) m = a; if (b < heap.length && heap[b][0] < heap[m][0]) m = b; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; }
    }
    return top;
  };
  while (heap.length) {
    const [, n] = pop();
    if (done.has(n)) continue;
    done.add(n);
    if (n === g) break;
    const l = Math.floor(n / N) - 1, m = n % N, i = m % NX, j = Math.floor(m / NX), dn = dist.get(n);
    const relax = (q, c) => { const nd = dn + c; if (nd < (dist.get(q) ?? 1e9)) { dist.set(q, nd); prev.set(q, n); push([nd + h(q), q]); } };
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue;
      const a = i + di, b = j + dj;
      if (a < 0 || b < 0 || a >= NX || b >= NZ) continue;
      const q = LV(l) + b * NX + a;
      if (!grid[q] || Math.abs(alt[q] - alt[n]) > 0.6) continue;
      if (di && dj && (!grid[LV(l) + j * NX + a] || !grid[LV(l) + b * NX + i])) continue;
      if (barra) { const p = portas.get(q); if (p && barra(p)) continue; }
      relax(q, (di && dj ? 1.414 : 1) * C * (grid[q] === 2 ? 1.8 : 1) * (folhas?.has(q) ? 7 : 1));
    }
    for (const [q, p] of links.get(n) || []) if (!(barra && p && barra(p))) relax(q, C * 3);
  }
  if (!prev.has(g) && s !== g) return null;
  const cells = [];
  for (let n = g; n !== undefined; n = prev.get(n)) cells.push(cellPos(n));
  cells.reverse();
  // suaviza trechos retos no mesmo andar
  const out = [cells[0]];
  let k = 0;
  while (k < cells.length - 1) {
    let m = k + 1;
    if (!cells[k].stair) {
      for (let q = Math.min(cells.length - 1, k + 40); q > k + 1; q--) {
        if (cells[q].stair || Math.abs(cells[q].y - cells[k].y) > 0.1) continue;
        let ok = true;
        for (let w = k; w <= q; w++) if (cells[w].stair) { ok = false; break; }
        if (ok && lineFree(cells[k], cells[q], folhas)) { m = q; break; }
      }
    }
    out.push(cells[m]);
    k = m;
  }
  return out;
}

export function isFree(x, z, y) {
  if (!grid) buildNav();
  const l = levelOf(y);
  const i = IX(x), j = IZ(z);
  if (i < 0 || j < 0 || i >= NX || j >= NZ) return false;
  return grid[LV(l) + j * NX + i] > 0;
}

export const ROLES = [
  { id: 'ethan', n: 'Ethan', d: 'O namorado. Só ele pode decidir o destino da Ashley.' },
  { id: 'megan', n: 'Megan', d: 'Amiga. Foi ela que levou o tabuleiro.' },
  { id: 'claire', n: 'Claire', d: 'Amiga. Soltou a mão antes da despedida.' },
];

export const NOTES = {
  1: { t: 'Vamos brincar?\nVocê sempre gostou.\n\nConta até dez.\n\n— A.', o: 'Uma porta bateu lá em cima. Procure no quarto do casal.' },
  2: { t: 'Quente... quente...\n\nVocê olhou pra mim\ne não me viu.\n\nAgora olha pra CIMA.\nOnde a gente toma café.', o: 'Ela falou da cozinha. Olhe para cima.' },
  3: { t: 'Aqui dentro é apertado.\nÉ escuro. É molhado.\n\nMas eu caibo.\n\nEu caibo em qualquer lugar agora.', o: 'Algo está batendo dentro da cozinha. Descubra de onde vem.' },
  4: { t: 'Você me achou!\n\nPega a chave. Sobe.\n\nEla quer te conhecer.', o: 'Você tem a chave do sótão. Suba até o fim do corredor de cima.' },
  5: { t: 'Não fui eu que escrevi\nos outros bilhetes.', o: 'Há um tabuleiro no meio do sótão. Toque nele.' },
  6: { t: 'A gente não se despediu.\nA regra era se despedir.\n\nA vela. Meu bilhete. A boneca.\nEnquanto isso existir na casa,\nela não sai da Ashley.\n\nQueima tudo com o tabuleiro.\nDesculpa.', o: '' },
};

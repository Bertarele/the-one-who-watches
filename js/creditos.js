// Os créditos que sobem no fim da história e no menu. Para mudar um nome, edite só as listas daqui.
import { tr } from './i18n.js';

// Os sons que você colocar no jogo: ['o que é o som', 'nome do canal ou autor', 'link ou licença']. Vazio, esta parte não aparece.
export const SONS = [
  ['Sustos', 'Alessandro Alcinesio (HAL9K), 99Sounds', '99sounds.org'],
  ['Risada da Ashley', 'Sound Treasures', 'YouTube'],
  ['Música da perseguição no trailer', 'NO ESCAPE ♪ Horror Terror Chase Music', 'YouTube'],
  ['Passos no andar de cima', 'EuroMatrixKung', 'YouTube'],
  ['Passos na madeira', 'NE sounds', 'YouTube'],
  ['Porta trancada', 'Tim C.', 'YouTube'],
  ['Porta aberta com a chave', 'Sonic FX Archive', 'YouTube'],
];
// Quem fez o jogo. Vazio, esta parte não aparece.
export const AUTOR = '';

const CREDITOS = () => [
  ...(AUTOR ? [[tr('Um jogo de'), [[AUTOR]]]] : []),
  [tr('Vozes'), [['ElevenLabs', 'Ashley, Ethan']]],
  [tr('Personagens e movimentos'), [['Microsoft Rocketbox', tr('Licença MIT, © 2020 Microsoft')], ['Mixamo (Adobe)', tr('Animações de cena, queda, passo e corrida')]]],
  [tr('Móveis'), [['Kirill Sannikov'], ['Fran Calvente'], ['Serhii Khromov'], ['Luca B'], ['Aron Łyczek'], ['James Ray Cock'], ['Rico Cilliers'], ['Ulan Cabanilla'], ['Kuutti Siitonen'], ['Gabriel Radić'], ['Yann Kervran'], ['Jorge Camacho'], ['Poly Haven', tr('Licença CC0')]]],
  [tr('Carro da garagem'), [['Daniel Zhabotinsky', tr('“Fairheaven LT \'80”, Sketchfab, CC BY 4.0. Cor, interior e emblemas modificados')]]],
  [tr('Roupas do varal'), [['Khoa Nguyen (ngdkh)', tr('“Laundry Clothesline”, Sketchfab, CC BY 4.0. Forma adaptada e tecidos refeitos')]]],
  ...(SONS.length ? [[tr('Efeitos sonoros'), SONS.map(([o, q, l]) => [q, [tr(o), l].filter(Boolean).join(', ')])]] : []),
  [tr('Tecnologia'), [['three.js', tr('Licença MIT')]]],
];

const $ = (q) => document.querySelector(q), el = (t, x, c) => { const e = document.createElement(t); if (x) e.textContent = x; if (c) e.className = c; return e; };

// Mostra os créditos subindo. A promessa termina quando eles acabam ou quando a pessoa pula
export function creditos() {
  const tela = $('#creditos'), rolo = tela.querySelector('div'), titulo = el('h2', 'The One Who Watches'), fim = el('p', tr('Obrigado por jogar.'), 'obrigado');
  rolo.replaceChildren(titulo, ...CREDITOS().map(([t, l]) => { const s = el('section'); s.append(el('h3', t), ...l.map(([n, d]) => { const p = el('p', n); if (d) p.append(el('small', d)); return p; })); return s; }), fim);
  tela.hidden = false; tela.focus({ preventScroll: true });
  return new Promise((pronto) => {
    const parado = matchMedia('(prefers-reduced-motion: reduce)').matches, alt = innerHeight, meio = fim.offsetTop + fim.offsetHeight / 2 - alt / 2, sobe = 46 * Math.max(1, alt / 900); // pixels por segundo
    // começa com o título no meio da tela, sobe até a última linha chegar ao meio e espera um pouco
    const ini = -(alt / 2 - titulo.offsetTop - titulo.offsetHeight / 2), T = Math.max(1, (meio - ini) / sobe), abre = performance.now(); let quadro = 0;
    const acaba = () => { cancelAnimationFrame(quadro); removeEventListener('keydown', tecla, true); tela.removeEventListener('pointerdown', acaba); tela.hidden = true; rolo.style.transform = ''; pronto(); };
    const tecla = (e) => { if (e.repeat || ['ShiftLeft', 'ShiftRight', 'ControlLeft', 'AltLeft', 'MetaLeft', 'F11', 'F12'].includes(e.code)) return; if (parado && /^(Arrow|Page|Home|End)/.test(e.code)) return; e.preventDefault(); e.stopImmediatePropagation(); acaba(); };
    addEventListener('keydown', tecla, true); tela.addEventListener('pointerdown', acaba); tela.classList.toggle('parado', parado); if (parado) { tela.scrollTop = 0; return; }
    const anda = () => { const t = (performance.now() - abre) / 1000, k = Math.min(Math.max(0, t - 2), T); rolo.style.transform = `translate3d(0,${(-(ini + (meio - ini) * (k / T))).toFixed(2)}px,0)`; if (t > T + 6) acaba(); else quadro = requestAnimationFrame(anda); }; anda();
  });
}

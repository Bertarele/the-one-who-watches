// O que Ethan carrega: bilhetes, os objetos do ritual, chaves e ferramenta.
import { BILHETES, CHAVES, OBJETOS } from './roteiro.js';
import { folhaTela, desenhoURL } from './objetos.js';
import { tr, lingua } from './i18n.js';

const el = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt !== undefined) e.textContent = tr(txt); return e; };
export class Inventario {
  constructor(h) { this.h = h; this.aberto = false; this.sel = 0; this.r = document.querySelector('#bolsa'); this.cache = {}; }
  folha(id, k = 1) { const d = this.h.E.desenhos[id], q = `${lingua.id}|${id}|${d}|${k}`; return (this.cache[q] ||= folhaTela(BILHETES.find((b) => b.id === id), d, k)); }
  abre() { this.aberto = true; this.sel = Math.max(0, this.h.E.notas.length - 1); this.r.hidden = false; this.pinta(); document.body.classList.add('bolsa'); }
  fecha() { this.aberto = false; this.r.hidden = true; document.body.classList.remove('bolsa'); }
  tecla(c) { const n = this.h.E.notas.length; if (!n) return; if (['ArrowRight', 'KeyD', 'ArrowDown', 'KeyS'].includes(c)) this.sel = (this.sel + 1) % n; else if (['ArrowLeft', 'KeyA', 'ArrowUp', 'KeyW'].includes(c)) this.sel = (this.sel + n - 1) % n; else return; this.h.audio.play('paper', { vol: 0.35, rate: 1.15 }); this.pinta(); }
  pinta() {
    const E = this.h.E, r = this.r, ns = E.notas; r.replaceChildren();
    const L = el('section', 'notas'), R = el('section', 'coisas'); r.append(L, R);
    if (ns.length) {
      const grande = el('figure', 'aberto'); grande.append(this.folha(ns[this.sel], 2)); L.append(grande);
      const tiras = el('div', 'tiras'); ns.forEach((id, i) => { const b = el('button', i === this.sel ? 'sel' : ''); b.type = 'button'; b.title = tr('Bilhete {n}', { n: i + 1 }); b.append(this.folha(id)); b.onclick = () => { this.sel = i; this.h.audio.play('paper', { vol: 0.35, rate: 1.15 }); this.pinta(); }; tiras.append(b); }); L.append(tiras);
    } else L.append(el('p', 'vazio', 'Nenhum bilhete ainda.'));
    const faz = (this.h.objTxt || '').split('\n').filter(Boolean); if (faz.length) { const q = el('div', 'agora'); q.append(el('h3', '', 'O que fazer')); for (const t of faz) q.append(el('p', '', t)); R.append(q); }
    if (E.espelho) { const q = el('div', 'espelho'), im = new Image(), t = el('div'); im.src = desenhoURL('espelho', '#ffc65a'); im.alt = ''; t.append(el('b', '', 'Espelho de mão'), el('span', '', 'Se Ash te pegar, aperte E. Atordoa uma vez e quebra.')); q.append(im, t); R.append(q); }
    const ho = el('h3', '', 'Objetos'); ho.append(el('small', '', `${E.itens.length}/3`)); R.append(ho); const g = el('div', 'vagas');
    for (let i = 0; i < 3; i++) { const o = E.itens[i], v = el('div', 'vaga'); if (o) { const im = new Image(); im.src = desenhoURL(o, '#e6dcc6'); im.alt = ''; const b = el('button', 'solta', 'Soltar'), x = el('button', 'solta', 'Examinar'); b.type = x.type = 'button'; b.onclick = () => { this.h.solta(o); this.pinta(); }; x.onclick = () => this.h.api.examina(o); v.append(im, el('b', '', OBJETOS[o]), x, b); } g.append(v); }
    R.append(g);
    R.append(el('h3', '', 'Chaves')); const ul = el('ul', 'chaves'); for (const c of E.chaves) ul.append(el('li', '', CHAVES[c].n)); if (E.lanterna) ul.append(el('li', '', 'Lanterna')); if (E.alicate) ul.append(el('li', '', 'Alicate de corte')); R.append(ul.children.length ? ul : el('p', 'vazio', 'Nenhuma chave.'));
    const p = el('p', 'dica'); p.innerHTML = `<kbd>Tab</kbd> ${tr('guardar')} <kbd>A</kbd> <kbd>D</kbd> ${tr('trocar de bilhete')}`; R.append(p);
  }
}

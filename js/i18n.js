// Idioma das legendas, dos bilhetes e dos menus. As vozes são sempre em inglês.
// O português é o texto de origem: cada idioma é um dicionário "texto em português" -> tradução, em idiomas/.
// Idioma novo: copie idiomas/en.js, traduza, e acrescente uma linha em IDIOMAS e outra em DIC. Confira com: node tools/teste-idiomas.js
import en from './idiomas/en.js';
import es from './idiomas/es.js';
import { FALAS } from './roteiro.js';

export const IDIOMAS = { pt: 'Português', en: 'English', es: 'Español' };
const DIC = { en, es }, HTML = { pt: 'pt-BR', en: 'en', es: 'es' };

export const lingua = { id: 'pt', faltam: new Set() };
const ouvintes = [];
export const aoMudar = (f) => { ouvintes.push(f); };

// tr('Pegar: {o}', { o: 'sino' }): devolve o texto no idioma escolhido. Sem tradução, tenta o inglês e depois o português.
export function tr(s, p) {
  if (!s) return s ?? ''; let r = s;
  if (lingua.id !== 'pt') { r = DIC[lingua.id][s]; if (r === undefined) { if (/[a-zà-ú]{3}/i.test(s)) lingua.faltam.add(s); r = en[s] ?? s; } }
  return p ? r.replace(/\{(\w+)\}/g, (m, k) => p[k] ?? m) : r;
}
// legenda de uma fala: em inglês é a própria fala
export const legendaDe = (id) => (lingua.id === 'en' ? FALAS[id][1] : tr(FALAS[id][2]));

// ------------------------------------------------------------ textos fixos da página
const ATTRS = ['aria-label', 'placeholder', 'data-d', 'content']; let fixos = null;
function colhe() {
  fixos = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) { if (n.parentElement.closest('script')) continue; const t = n.data.trim().replace(/\s+/g, ' '); if (/[a-zà-ú]{3}/i.test(t) && en[t] !== undefined) fixos.push({ n, t, a: n.data.match(/^\s*/)[0] && ' ', b: n.data.match(/\s*$/)[0] && ' ' }); }
  for (const e of document.querySelectorAll(ATTRS.map((a) => `[${a}]`).join(','))) for (const a of ATTRS) { const t = e.getAttribute(a); if (t && en[t] !== undefined) fixos.push({ e, at: a, t }); }
}
function pagina() {
  if (!fixos) colhe(); document.documentElement.lang = HTML[lingua.id];
  for (const f of fixos) if (f.n) f.n.data = f.a + tr(f.t) + f.b; else f.e.setAttribute(f.at, tr(f.t));
}

// Coisas 3D com texto pintado guardam em userData.redesenha como se pintar de novo
export const comTexto = (m, faz) => { m.userData.redesenha = () => { m.material.map?.dispose(); m.material.map = faz(); if (m.material.emissiveMap) m.material.emissiveMap = m.material.map; m.material.needsUpdate = true; }; return m; };

const guarda = { le: () => { try { return JSON.parse(localStorage.getItem('towa.idioma')); } catch { return null; } }, poe: (v) => { try { localStorage.setItem('towa.idioma', JSON.stringify(v)); } catch { /* sem armazenamento */ } } };
const doNavegador = () => { for (const l of navigator.languages || [navigator.language || '']) { const k = l.slice(0, 2).toLowerCase(); if (IDIOMAS[k]) return k; } return 'en'; };
export function mudaIdioma(id, cena) {
  if (!IDIOMAS[id]) return; lingua.id = id; lingua.novo = false; guarda.poe(id); pagina(); cena?.traverse((o) => o.userData.redesenha?.()); for (const f of ouvintes) f(id);
}
// chamada uma vez, antes de a casa ser montada
export function comecaIdioma() { const g = guarda.le(); lingua.novo = !IDIOMAS[g]; lingua.id = lingua.novo ? doNavegador() : g; pagina(); }

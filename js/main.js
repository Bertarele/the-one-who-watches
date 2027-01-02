// Cliente: rede, controles, interações, câmera e efeitos.
import * as THREE from 'three';
import * as H from '../shared/house.js';
import { World } from './world.js';
import { Post } from './post.js';
import { Particulas } from './particulas.js';
import { Sound } from './audio.js';
import { Loop } from './loop.js';
import { Cine } from './cine.js';
import { Historia } from './historia.js';
import { Menu } from './menu.js';
import { makeAshley, makePlayer } from './characters.js';
import { Corpo, A as CABECA } from './eu.js';
import { Macaneta, maoNaPorta } from './macaneta.js';
import { Arrasto } from './arrasta.js';
import { Mira } from './mira.js';
import { MaoViva, Folego } from './vida.js';
import { Reflexos } from './reflexos.js';
import { Pontos } from './pontos.js';
import { Pegada } from './pegar.js';
import { Exame } from './examinar.js';
import { marca, verso, rastro } from './marcas.js';
import { MODELOS } from './objetos.js';
import { OBJETOS } from './roteiro.js';
import { Passagem } from './esconder.js';
import { prontas, U } from './materials.js';
import { pessoas, rostos } from './pessoas.js';
import { formas, pinturas } from './modelos.js';
import { tr, IDIOMAS, lingua, mudaIdioma, comecaIdioma, aoMudar } from './i18n.js';
import { creditos } from './creditos.js';

const $ = (s) => document.querySelector(s);
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('towa.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('towa.' + k, JSON.stringify(v)); } catch { /* sem armazenamento */ } } };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const cfg = { vol: store.get('vol', 0.8), sens: store.get('sens', 1), qual: store.get('qual', 'media'), mov: store.get('mov', true), auto: store.get('auto', true) };
comecaIdioma();
const QUAL = { baixa: 0.55, media: 0.8, alta: 1 };

await Promise.all([formas(), pessoas, ...['20px Fell', '20px Reenie'].map((f) => document.fonts.load(f))]);
const canvas = $('#tela');
const renderer = new THREE.WebGLRenderer({ canvas, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.setPixelRatio(1);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(74, 1, 0.04, 130); cam.rotation.order = 'YXZ'; scene.add(cam);
const world = new World(scene), post = new Post(renderer), po = new Particulas(scene), audio = new Sound(); audio.vol = cfg.vol; for (const k of ['ef', 'voz', 'amb']) audio.vg[k] = store.get('vol.' + k, 1);

// ------------------------------------------------------------ estado
const me = { x: 5.3, y: 0, z: 10.3, yaw: 1.2, pitch: 0, eye: H.EYE, queda: 0, preso: false, stamina: 1, tired: false, light: true, crouch: false, run: false, moving: false, bob: 0, status: 'alive', hide: null };
const S = { id: 0, code: '', host: 0, phase: 'lobby', players: [], remote: new Map(), step: 0, note: null, items: {}, got: [], key: false, phone: false, doors: {}, ashData: 0, prog: [0, 0, 0, 0], reading: false, ended: false, mode: 'menu', dish: false, chasing: 0 };
let ws = null;
const send = (m) => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); };
const role = (id) => S.players.find((p) => p.id === id)?.role || 'ethan';
const nameOf = (id) => S.players.find((p) => p.id === id)?.name || tr('Alguém');

// ------------------------------------------------------------ luzes de mão
const mkSpot = (i, sh) => { const l = new THREE.SpotLight(0xfff0d8, 0, 19, 0.52, 0.6, 1.1); l.castShadow = sh; l.shadow.mapSize.set(sh === 1 ? 512 : 1024, sh === 1 ? 512 : 1024); l.shadow.bias = -0.0016; l.shadow.normalBias = 0.01; l.shadow.camera.near = 0.12; l.userData.i = i; scene.add(l, l.target); return l; };
const torch = mkSpot(0, 2), others = [mkSpot(1, 1), mkSpot(2, 1)];
post.spots = [torch, ...others];
const flash = new THREE.PointLight(0xffe9d8, 0, 3.2, 1.4); scene.add(flash); // ilumina o rosto dela nos sustos

// compila para a imagem intermediária, que é onde a cena é desenhada. Os da casa começam já, enquanto o resto é montado
renderer.debug.checkShaderErrors = location.search.includes('debug'); const compila = () => { renderer.setRenderTarget(post.a); const p = renderer.compileAsync(scene, cam); renderer.setRenderTarget(null); return p; };
compila();

const ash = makeAshley(); scene.add(ash.root); ash.root.visible = false;

// ------------------------------------------------------------ textos na tela
let sayT = 0, warnT = 0;
const say = (t, s = 3) => { $('#legenda').textContent = tr(t); sayT = t ? s : 0; };
const warn = (t, s = 2.4, cor = '') => { $('#aviso').classList.remove('placa'); $('#aviso').classList.toggle('ouro', cor === 'ouro'); $('#aviso').textContent = tr(t); $('#aviso').classList.toggle('on', !!t); warnT = s; };
// o nome do cômodo na porta que não abre
const placa = (nome, sub, s = 2.8) => { const a = $('#aviso'), b = document.createElement('b'), i = document.createElement('span'); b.textContent = tr(nome); i.textContent = tr(sub); a.replaceChildren(b, i); a.classList.remove('ouro'); a.classList.add('on', 'placa'); warnT = s; };
const phrase = (t, title) => { const e = $('#frase'); if (t) { e.textContent = tr(t); e.classList.toggle('titulo', !!title); } e.classList.toggle('on', !!t); };
function paper(t, verso) { const p = $('#papel'); p.hidden = t === null; if (t !== null) { p.querySelector('p').textContent = tr(t); p.querySelector('.folha').classList.toggle('verso', !!verso); } p.querySelector('.folha').hidden = false; p.querySelector('figure').hidden = true; p.querySelector('small').hidden = S.mode === 'cine'; }
function folha(c, mais, fica) { /* fica: está na parede ou no móvel, só dá para olhar */ const p = $('#papel'), f = p.querySelector('figure'); f.replaceChildren(c); f.style.setProperty('--r', (c.width / c.height).toFixed(4)); p.querySelector('small').lastChild.data = ' ' + tr(mais ? 'para virar a página' : fica ? 'para sair' : 'para guardar'); f.hidden = false; p.querySelector('.folha').hidden = true; p.querySelector('small').hidden = false; p.hidden = false; }

const fx = {
  shakeV: 0, dist: 0, lightK: 1, fadeV: 0, fadeTarget: 0, fadeSp: 4, whiteV: 0, whiteSp: 1, jumpT: 0, face: 0, cctvOn: false,
  shake(v) { this.shakeV = Math.max(this.shakeV, v); }, hit(v) { this.dist = Math.max(this.dist, v); }, light(k) { this.lightK = k; },
  fade(v) { this.fadeV = this.fadeTarget = v; }, unfade(s) { this.fadeTarget = 0; this.fadeSp = 1 / s; }, fadeTo(v, s) { this.fadeTarget = v; this.fadeSp = 1 / s; },
  white(v) { this.whiteV = v; }, unwhite(s) { this.whiteSp = 1 / s; }, jump(s) { this.jumpT = s; this.dist = 0.8; this.shakeV = 1; if (!cine.cur) audio.play('jumpscare', { vol: 1 }); }, cctv(on) { this.cctvOn = on; },
};
const api = { me, cam, audio, say, phrase, paper, fx, world, ash, roles: () => S.players.map((p) => p.role), end: showEnd };
// cola o rosto dela na frente da câmera
api.faceCam = (a, dist, dt) => { cam.updateMatrixWorld(true); const f = cam.getWorldDirection(new THREE.Vector3()); a.root.rotation.set(0, Math.atan2(-f.x, -f.z), 0); a.pose('freeze', dt); a.j.neck.rotation.set(-0.15, 0, 0); a.j.head.rotation.set(-0.12 + Math.random() * 0.05, (Math.random() - 0.5) * 0.12, 0.2 + (Math.random() - 0.5) * 0.14); a.root.updateMatrixWorld(true); const h = a.cara.getWorldPosition(new THREE.Vector3()), w = f.multiplyScalar(dist).add(cam.position); w.y += 0.03; a.root.position.add(w.sub(h)); a.root.updateMatrixWorld(true); a.look(cam.position); };
// uma foto: por um instante a casa é vista de outro lugar, com o clarão da câmera. Devolve um canvas; a tela não muda. monta() põe quem aparece nela e desmonta() tira
const camFoto = new THREE.PerspectiveCamera(56, 1, 0.05, 40); let alvoFoto = null;
function foto(de, para, { fov = 56, lado = 400, exp = 1.5, monta, desmonta } = {}) {
  alvoFoto ||= new THREE.WebGLRenderTarget(lado, lado, { type: THREE.HalfFloatType }); const c = camFoto; c.fov = fov; c.updateProjectionMatrix(); c.position.set(...de); c.lookAt(...para); c.updateMatrixWorld(true); const q = [torch.intensity, torch.position.clone(), torch.target.position.clone(), world.extra, flash.intensity, U.uAmb.value.clone(), world.corpos], eu_ = corpo?.p?.root, v0 = eu_?.visible; if (eu_) eu_.visible = false; const noCam = cam.visible; cam.visible = false;
  monta?.(); world.extra = [{ x: de[0], y: de[1] + 0.06, z: de[2], r: 6, c: [1, 0.96, 0.9], cur: 1.5, box: [-99, -99, -99, 99, 99, 99], ops: [] }]; world.update(0, c.position); torch.intensity = 5; torch.position.set(de[0], de[1] + 0.09, de[2]); torch.target.position.set(...para); torch.updateMatrixWorld(); torch.target.updateMatrixWorld(); torch.shadow.autoUpdate = true; U.uAmb.value.setRGB(0.05, 0.05, 0.055); post.antes?.(scene, c); renderer.setRenderTarget(alvoFoto); renderer.render(scene, c);
  const b = new Uint16Array(lado * lado * 4); renderer.readRenderTargetPixels(alvoFoto, 0, 0, lado, lado, b); renderer.setRenderTarget(null); desmonta?.(); if (eu_) eu_.visible = v0; cam.visible = noCam; torch.intensity = q[0]; torch.position.copy(q[1]); torch.target.position.copy(q[2]); world.extra = q[3]; flash.intensity = q[4]; U.uAmb.value.copy(q[5]); world.update(0, cam.position);
  const t = document.createElement('canvas'); t.width = t.height = lado; const g = t.getContext('2d'), im = g.createImageData(lado, lado), f = THREE.DataUtils.fromHalfFloat; for (let y = 0; y < lado; y++) for (let x = 0; x < lado; x++) { const i = (y * lado + x) * 4, o = ((lado - 1 - y) * lado + x) * 4; for (let e = 0; e < 3; e++) im.data[o + e] = 255 * (1 - Math.exp(-Math.max(0, f(b[i + e])) * exp)) ** 0.4545; im.data[o + 3] = 255; } g.putImageData(im, 0, 0); return t;
}
const loop = new Loop(scene, api), cine = new Cine(scene, api); let blinkT = (t) => { blink.t = t; };
Object.assign(api, { placa, foto, esconde: (h, sai) => esconde(h, sai), S, scene, warn, setMode, show, folha, po, fov: (v) => cine.fov(v), pisca: (t) => blinkT(t), fimSolo, corpo: () => corpo, solta: () => { keys.clear(); document.exitPointerLock?.(); }, lock });
api.veste = (r) => corpo?.p.veste(r);
// a lanterna do celular na mão de Ashley: usa uma das luzes da partida com amigos, com sombra e feixe na poeira
api.facho = (p, d, k) => { const l = others[0]; if (!p) { l.color.setHex(0xfff0d8); return; } l.color.setHex(0xdde8ff); l.position.copy(p); l.target.position.copy(p).addScaledVector(d, 4); l.intensity = k; l.shadow.autoUpdate = true; };
 const hist = new Historia(api);
// quanto cada som é abafado até chegar aqui: paredes, portas fechadas e pisos no caminho
audio.oclusao = (q) => {
  const o = audio.ouvido; if (!o || S.mode === 'loop') return null; const lo = H.levelOf(o.y - 1.3), lq = H.levelOf(q.y - 0.4), a = { x: o.x, z: o.z }, b = { x: q.x, z: q.z };
  if (lo !== lq) { const esc = H.STAIRS.some((s) => Math.min(lo, lq) === s.l && [a, b].some((p) => p.x > s.x0 - 0.6 && p.x < s.x1 + 0.6 && p.z > s.z0 - 1 && p.z < s.z1 + 1)); return Math.abs(lo - lq) > 1 ? { hz: 260, g: 0.28 } : esc ? { hz: 2600, g: 0.75 } : { hz: 520, g: 0.55 }; }
  const n = H.barreiras(a, b, lo, world.isOpen); if (!n) return null; let m = null, md = 1e9;
  for (const p of H.PASSAGENS) { if (p.l !== lo || (p.id && !world.isOpen(p.id))) continue; const da = Math.hypot(p.x - a.x, p.z - a.z), db = Math.hypot(p.x - b.x, p.z - b.z); if (da + db > md || da > 12 || da < 0.3) continue; if (H.barreiras(a, p, lo, world.isOpen) || H.barreiras(p, b, lo, world.isOpen)) continue; md = da + db; m = [p, da]; }
  if (m && md < Math.hypot(a.x - b.x, a.z - b.z) * 2.2 + 3) { const [p, da] = m, k = md / da; return { hz: 5200, g: 0.92, em: { x: a.x + (p.x - a.x) * k, y: q.y, z: a.z + (p.z - a.z) * k } }; }
  return n <= 1 ? { hz: 1500, g: 0.72 } : n <= 2 ? { hz: 820, g: 0.5 } : { hz: 480, g: 0.34 };
};

// ------------------------------------------------------------ telas
const screens = ['#menu', '#lobby', '#pausa', '#fim'];
function show(s) { audio.calaProva(); if (s !== '#pausa') hist?.despausa(); screens.forEach((q) => { $(q).hidden = q !== s; }); document.body.classList.toggle('pausado', s === '#pausa' || s === '#fim'); document.body.classList.toggle('solo', !!S.solo); if (s === '#pausa') { $('#pausaopcoes').append($('#opcoes')); $('#pausasub').textContent = tr(S.solo ? 'Tudo parado, inclusive ela. A história salva sozinha.' : 'O jogo continua para os outros. Ela também.'); $('#sair').textContent = tr(S.solo ? 'Sair para o menu' : 'Sair da partida'); } if (S.solo && audio.ctx) { if (s === '#pausa') audio.ctx.suspend(); else audio.ctx.resume(); } }
function setMode(m) {
  document.body.classList.toggle('jogando', m === 'play' || m === 'loop'); S.mode = m; const play = m === 'play' || m === 'loop' || m === 'watch'; $('#hud').hidden = !play; $('#pular').hidden = m !== 'cine' || !['intro', 'vision'].includes(S.phase); $('#assiste').hidden = m !== 'watch'; $('#mira').hidden = m === 'watch'; $('#objetivo').hidden = m === 'loop';
  if (m !== 'cine') { cam.rotation.z = 0; fx.cctvOn = false; }
}
// prende o mouse; onde o navegador não deixa, olha-se arrastando com o botão apertado.
// O Esc que fecha o cofre ou o inventário é a mesma tecla que solta o mouse no navegador: com ela ainda apertada, prender agora abriria a pausa. Espera a tecla subir
let teclaEsc = 0;
addEventListener('keydown', (e) => { if (e.code === 'Escape') teclaEsc ||= 1; }, true); addEventListener('keyup', (e) => { if (e.code !== 'Escape') return; const q = teclaEsc === 2; teclaEsc = 0; if (q) setTimeout(() => { if (['play', 'loop', 'watch', 'cine'].includes(S.mode) && $('#pausa').hidden && !hist.bolsa.aberto && !hist.quebra.aberto) lock(); }, 90); }, true); addEventListener('blur', () => { teclaEsc = 0; });
function lock() {
  if (teclaEsc) { teclaEsc = 2; return; }
  if (!canvas.requestPointerLock) { freeLook(); return; }
  const bad = (e) => { if (['WrongDocumentError', 'NotSupportedError'].includes(e?.name)) freeLook(); else if (S.mode !== 'cine') warn('Clique na tela para controlar a câmera', 3); };
  try { const r = canvas.requestPointerLock(); r?.catch?.(bad); } catch (e) { bad(e); }
}
function freeLook() { if (S.free) return; S.free = true; const avisa = () => (S.mode === 'cine' ? setTimeout(avisa, 500) : warn('Este navegador não prende o mouse. Arraste para olhar em volta, ou abra o jogo no Chrome ou no Edge.', 8)); avisa(); }
function showEnd(t, s, bad) { if (S.ended) return; S.ended = true; $('#fim').className = 'painel'; $('#fim h2').textContent = tr(t); $('#fim .sub').textContent = tr(s); const h = S.host === S.id; $('#denovo').hidden = !bad || !h; $('#aolobby').hidden = !h; $('#esperafim').hidden = h; $('#aolobby').textContent = tr('Voltar à sala'); document.exitPointerLock?.(); show('#fim'); }
function fimSolo(k, f) { S.ended = true; const p = $('#fim'); p.className = 'painel solo ' + k; p.querySelector('h2').textContent = tr(f.t); p.querySelector('.sub').textContent = tr(f.s); $('#denovo').hidden = k !== 'vence'; $('#aolobby').hidden = false; $('#aolobby').textContent = tr('Menu principal'); $('#esperafim').hidden = true; document.exitPointerLock?.(); show('#fim'); if (k !== 'vence') fx.fade(1); else audio.play('riscafaca', { vol: 0.45, rate: 1.5, delay: 3.45 }); /* quando ela vence, a cena continua atrás do texto */ setMode('fim'); clearTimeout(fimSolo.t); if (k !== 'vence') fimSolo.t = setTimeout(() => { if (!$('#fim').hidden && S.mode === 'fim') creditos().then(() => $('#aolobby').focus()); }, 5000); }
function jogar(E) { S.id = 0; ws?.close(); ws = null; if (menu.on) menu.sai(); hist.inicia(E); lock(); }
const menu = new Menu(api, hist, { jogar, idioma: (k) => { mudaIdioma(k, scene); $('#idioma').value = k; } });

function renderLobby() {
  $('#salacod').textContent = S.code; const h = S.host === S.id; $('#comecar').hidden = !h; $('#espera').hidden = h; const ul = $('#papeis'); ul.replaceChildren();
  for (const r of H.ROLES) { const p = S.players.find((q) => q.role === r.id), li = document.createElement('li'), b = document.createElement('button'), n = document.createElement('b'), e = document.createElement('em'), d = document.createElement('span'); b.type = 'button'; n.textContent = r.n; e.textContent = p ? p.name + (p.id === S.id ? ' ' + tr('(você)') : '') : tr('Livre'); d.textContent = tr(r.d); b.append(n, e, d); b.onclick = () => send({ t: 'role', role: r.id }); if (p?.id === S.id) li.className = 'eu'; li.append(b); ul.append(li); }
}

function join(code) {
  const name = $('#nome').value.trim(); if (!name) { $('#nome').focus(); $('#erro').textContent = tr('Escreva seu nome para entrar.'); return; }
  store.set('nome', name); audio.start(); $('#erro').textContent = ''; ws?.close();
  ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`); const w = ws;
  w.onopen = () => w.send(JSON.stringify({ t: 'join', name, code })); w.onmessage = (e) => { if (w === ws) onMsg(JSON.parse(e.data)); };
  w.onclose = () => { if (w !== ws) return; if (S.id) { leave(); $('#erro').textContent = tr('A conexão com a partida caiu. Entre de novo com o código da sala.'); $('#codigo').value = S.code; } else if (!$('#erro').textContent) $('#erro').textContent = tr('Não deu para conectar ao servidor. Tente de novo.'); };
}
function leave() { if (location.search.includes('sala=')) history.replaceState(null, '', '/'); const w = ws; ws = null; w?.close(); S.id = 0; hist.sair(); S.phase = 'lobby'; cine.stop(); loop.stop(); audio.endAll(); clearWorld(); setMode('menu'); fx.fade(0); show('#menu'); document.exitPointerLock?.(); }
function clearWorld() { for (const r of S.remote.values()) scene.remove(r.p.root); S.remote.clear(); ash.root.visible = false; S.ashData = 0; world.setMood(0); world.surge = 1; world.ringing = false; world.dishTarget = 0; S.dish = false; S.note = null; world.showNote(null); world.showItems({}); S.chasing = 0; me.status = 'alive'; me.hide = null; S.reading = false; S.ended = false; paper(null); phrase(''); say(''); }

// objetivo na tela. O servidor manda em português; a lista do que falta é traduzida item por item
function alvoTxt(t) {
  S.objetivo = t || ''; const q = /^Encontre (.+)\. \((\d)\/3\)$/.exec(S.objetivo); if (!q) { $('#objetivo').textContent = tr(S.objetivo); return; }
  const l = q[1].split(/, | e /).map((o) => tr(o)), u = l.pop(); $('#objetivo').textContent = tr('Encontre {o}. ({n}/3)', { o: l.length ? tr('{a} e {b}', { a: l.join(', '), b: u }) : u, n: q[2] });
}
// ------------------------------------------------------------ mensagens do servidor
function onMsg(m) {
  switch (m.t) {
    case 'joined': S.id = m.id; S.code = m.code; history.replaceState(null, '', '?sala=' + m.code); show('#lobby'); break;
    case 'err': $('#erro').textContent = tr(m.m); break;
    case 'lobby': S.players = m.players; S.host = m.host; S.code = m.code; renderLobby(); if (S.phase === 'lobby' && S.id) show('#lobby'); break;
    case 'snap': { clearWorld(); setPhase(m.phase); world.setMood(m.mood); for (const [id, d] of Object.entries(m.doors)) { S.doors[id] = d; world.setDoor(id, d.open, 'now', d.lado ? { lado: d.lado } : null); } S.note = m.note; world.showNote(m.note); setItems(m.items, m.got); S.step = m.step; S.key = m.key; S.phone = m.phone; alvoTxt(m.obj); Object.assign(me, { x: m.you.x, y: m.you.y, z: m.you.z, yaw: m.you.yaw, pitch: 0 }); break; }
    case 'phase': world.setMood(m.mood); if (m.items) setItems(m.items, []); setPhase(m.phase, m); break;
    case 'obj': alvoTxt(m.text); break;
    case 'door': { const d = S.doors[m.id] || (S.doors[m.id] = {}); d.open = m.open; d.locked = m.locked; const was = world.doors[m.id].cur > 0.5; world.setDoor(m.id, m.open, m.how, m.lado ? { lado: m.lado } : null); if (m.por) { const r = m.por === 'ash' ? ash : S.remote.get(m.por)?.p; if (r) r.pega = { id: m.id, t: 0.2, k: 0 }; } if (S.mode !== 'loop' && S.mode !== 'cine') { const g = H.DOOR_BY_ID[m.id], n = m.how === 'slam' ? 'door_slam' : m.how === 'burst' ? 'door_burst' : m.open ? 'door_open' : 'door_close'; if (m.how || was !== m.open) sfx(n, g.x, g.y + 1, g.z, m.how === 'slam' || m.how === 'burst' ? 1.3 : m.how === 'leve' ? 0.6 : 0.8, { delay: m.how === 'leve' ? 0.75 : 0 }); } break; }
    case 'note': S.note = m.note; world.showNote(m.note); break;
    case 'read': S.note = null; world.showNote(null); readPaper(m.n); break;
    case 'spawn': if (loop.on && m.force) loop.stop(); Object.assign(me, { x: m.x, y: m.y, z: m.z }); if (m.yaw !== undefined) { me.yaw = m.yaw; me.pitch = 0; } break;
    case 'chat': addChat(m.name, m.m); break;
    case 's': onState(m); break;
    case 'ev': onEvent(m); break;
  }
}
function setItems(items, got) { S.items = items || {}; S.got = got || []; world.showItems(S.items); $('#itens').classList.toggle('on', ['hunt'].includes(S.phase) || S.got.length > 0); document.querySelectorAll('#itens li').forEach((l) => l.classList.toggle('ok', S.got.includes(l.dataset.i))); }
function readPaper(n) { S.reading = true; paper(H.NOTES[n].t); audio.play('paper', { vol: 0.7 }); }

function setPhase(ph, m = {}) {
  const old = S.phase; S.phase = ph; cine.stop(); S.reading = false; paper(null);
  if (ph !== 'lobby') show(null); else { loop.stop(); clearWorld(); setMode('menu'); fx.fade(0); audio.endAll(); show(S.id ? '#lobby' : '#menu'); return; }
  S.ended = false; $('#itens').classList.toggle('on', ph === 'hunt');
  switch (ph) {
    case 'intro': setMode('cine'); cine.play('intro'); break;
    case 'act1': setMode('play'); world.surge = 1; fx.fade(1); fx.unfade(2.5); audio.loop('amb', 'amb_house', 0.45); audio.loop('tv', 'static', 0.22, { pos: { x: 0.6, y: 1, z: 8.6 }, ref: 0.8 }); audio.loop('clock', 'clock', 0.5, { pos: { x: 6.8, y: 1.6, z: 7.35 }, ref: 0.8 }); audio.loop('wind', 'wind', 0.1); if (old === 'intro') setTimeout(() => { if (S.phase === 'act1') warn('WASD anda, Shift corre, E usa, F acende a lanterna', 9); }, 2600); break;
    case 'vision': audio.endAll(0.4); audio.play('sting1', { vol: 0.9 }); fx.hit(1); setMode('cine'); cine.play('vision'); break;
    case 'loop': me.status = 'loop'; setMode('loop'); fx.fade(1); fx.unfade(1.6); loop.start(() => { S.doneAt = performance.now(); send({ t: 'loopDone' }); fx.fade(1); fx.unfade(3); setMode('play'); ambience(); world.setMood(1); alvoTxt(S.players.length > 1 ? 'A casa separou vocês. Espere os outros.' : ''); }); break;
    case 'call': loop.stop(); setMode('play'); me.status = 'alive'; if (old !== 'loop') { fx.fade(1); fx.unfade(2); } ambience(); break;
    case 'trap': fx.shake(0.6); audio.play('sting2', { vol: 0.8 }); break;
    case 'hunt': if (m.retry) { fx.fade(1); fx.unfade(2.5); } setMode('play'); me.status = 'alive'; fx.cctvOn = false; ambience(); break;
    case 'choice': setMode('cine'); cine.play('choice'); break;
    case 'bad': loop.stop(); S.chasing = 0; setMode('cine'); cine.play('bad', m.why); break;
    case 'good': S.chasing = 0; setMode('cine'); cine.play('good'); break;
  }
}
function ambience() { audio.loop('amb', 'amb_dark', 0.5); audio.loop('wind', 'wind', 0.16); audio.loop('whis', 'whispers', 0.05); audio.loop('tv', 'static', 0.2, { pos: { x: 0.6, y: 1, z: 8.6 }, ref: 0.8 }); audio.end('clock');  }

function sfx(n, x, y, z, vol = 1, o = {}) { return audio.play(n, { pos: { x, y, z }, vol, ...o }); }
const blink = { t: 0 };

function onEvent(e) {
  const busy = S.mode === 'loop' || S.mode === 'cine';
  switch (e.k) {
    case 'vanish': if (busy) return; blink.t = e.hunt ? 0.45 : 0.9; audio.play('vanish', { vol: 0.8 }); if (e.big) audio.play('giggle1', { vol: 0.9, delay: 0.5 }); ash.root.visible = false; if (S.chasing) endChase();
      if (e.step === 1) setTimeout(() => { phrase('Brincar com o medo dela sempre foi divertido... até o dia em que ela parou de ter medo — e eu virei a brincadeira.'); setTimeout(() => phrase(''), 7000); }, 1600);
      if (e.step === 2) audio.play('giggle2', { vol: 0.7, delay: 0.6 }); if (e.step === 3) { audio.play('laugh', { vol: 0.6, delay: 0.5 }); sfx('fall', 1, 0.3, 4.6, 0.8); } if (e.step === 5) audio.play('w_play', { vol: 1, delay: 0.8 }); break;
    case 'knock': S.step = 4; S.knock = 0.5; break;
    case 'cry': if (e.on) audio.loop('cry', 'sob', 1.1, { pos: { x: 8.8, y: 6.6, z: 11 }, ref: 1.8, roll: 1 }); else { audio.end('cry', 0.1); } break;
    case 'dish': S.dish = true; S.knock = 0; world.dishTarget = 1; audio.play('door_open', { vol: 0.5, rate: 1.5 }); audio.play('sting1', { vol: 1, delay: 0.25 }); audio.play('w_found', { vol: 1.3, delay: 0.5 }); say('Você me achou.', 2.5); fx.shake(0.5); break;
    case 'unlock': sfx('key', 6.5, 4, 0.66, 1); warn('Você usou a chave.'); break;
    case 'locked': { const g = H.DOOR_BY_ID[e.id]; sfx('door_locked', g.x, g.y + 1, g.z, 0.9); if (e.by === S.id) warn(e.id === 'sotao' ? 'Trancada. Falta a chave.' : e.id === 'frente' ? 'A porta da frente não abre.' : 'Trancada.'); break; }
    case 'ring': S.phone = true; world.ringing = true; S.ringT = 0; break;
    case 'call': S.phone = false; world.ringing = false; audio.play('call', { vol: 1 }); [[0, 'Ethan.', 1.9], [2.1, 'Sou eu.', 1.6], [3.8, 'Vem... fica comigo.', 3], [7.1, 'Eu estou no nosso quarto.', 2.1], [9.4, 'Eu estava te esperando.', 3]].forEach(([t, s, d]) => setTimeout(() => { if (S.phase === 'call') say(s, d); }, t * 1000)); break;
    case 'trapReveal': blink.t = 0.3; audio.play('laugh', { vol: 0.8 }); break;
    case 'chase': if (busy) return; S.chasing = e.id; sfx('scream', S.ashData ? S.ashData[0] : me.x, S.ashData ? S.ashData[1] + 1.5 : 1, S.ashData ? S.ashData[2] : me.z, 1.2); audio.loop('chase', 'chase', e.id === S.id ? 0.62 : 0.28, { fade: 0.25 }); if (e.id === S.id) { fx.hit(0.3); fx.shake(0.4); } break;
    case 'note6': { const open = () => { if (S.phase !== 'hunt') return; if (holding || me.status !== 'alive' || S.chasing) { setTimeout(open, 700); return; } readPaper(6); }; open(); } setTimeout(() => { phrase('Eu só queria que ela risse comigo... mas agora, cada risada dela me arrepia a espinha — porque sei que não é mais ela que está rindo.'); setTimeout(() => phrase(''), 7500); }, 7000); break;
    case 'amb': { if (busy || S.reading) return; const n = { steps: 'kid_steps', giggle: 'giggle' + (1 + Math.floor(Math.random() * 3)), knock: 'knock', whisper: ['w_behind', 'w_lookat', 'w_wesee', 'w_name', 'w_dontlook'][Math.floor(Math.random() * 5)], creak: 'creak' + (1 + Math.floor(Math.random() * 3)) }[e.s]; sfx(n, e.x, e.y, e.z, 0.9); break; }
    case 'item': delete S.items[e.v]; setItems(S.items, e.got); audio.play('pickup', { vol: 0.8 }); warn(tr(e.by === S.id ? 'Você pegou {o}.' : '{n} pegou {o}.', { n: nameOf(e.by), o: tr({ vela: 'a vela derretida', bilhete: 'o bilhete rasgado', boneca: 'a boneca queimada' }[e.v]) }), 3); break;
    case 'enraged': audio.play('d_here', { vol: 1.2 }); say('Vem cá, Ethan.', 4); fx.hit(0.6); fx.shake(0.6); audio.loop('whis', 'whispers', 0.22); break;
    case 'ritual': audio.loop('fire', 'fire', 0.5, { fade: 1, pos: { x: 5, y: 6.4, z: 10 }, ref: 1.2 }); audio.play('d_name', { vol: 1 }); say('Ethan.', 2.5); break;
    case 'ritualSpawn': sfx('creak' + (1 + Math.floor(Math.random() * 3)), e.x, 6.2, e.z, 1.4); audio.play('breath', { vol: 0.01 }); break;
    case 'caught': endChase(); if (e.id === S.id) { me.status = 'caught'; me.x = e.x; me.y = e.y; me.z = e.z; S.scare = 1.5; fx.jump(1.3); S.reading = false; paper(null); } else { sfx('scream', e.x, e.y + 1, e.z, 1.1); warn(tr('{n} foi pego. Vá soltar!', { n: nameOf(e.id) }), 4); } break;
    case 'rescued': if (e.id === S.id) { me.status = 'alive'; setMode('play'); fx.fade(1); fx.unfade(1); warn('Você foi solto. Corra.', 3); } else warn(tr('{n} está livre.', { n: nameOf(e.id) }), 3); break;
    case 'hide': { const h = H.HIDES.find((q) => q.id === e.h); sfx('door_close', h.x, h.l * 3 + 1, h.z, 0.6, { rate: 1.3 }); if (e.id === S.id) { me.status = 'hidden'; me.hide = h; me.yaw = h.yaw; me.pitch = 0; } break; }
    case 'unhide': { const h = H.HIDES.find((q) => q.id === e.h); sfx('door_open', h.x, h.l * 3 + 1, h.z, 0.5, { rate: 1.5 }); if (e.id === S.id) { me.status = 'alive'; me.hide = null; } break; }
    case 'busy': warn('Já tem alguém escondido aí.'); break;
    case 'left': warn(tr('{n} saiu da partida.', { n: e.name }), 3); { const r = S.remote.get(e.id); if (r) { scene.remove(r.p.root); S.remote.delete(e.id); } } break;
    case 'skipCount': $('#pular span').textContent = e.of > 1 ? tr('({n} de {t})', { n: e.n, t: e.of }) : ''; break;
  }
}
function endChase() { S.chasing = 0; audio.end('chase', 2.2); }

function onState(m) {
  S.prog = m.g; const seen = new Set();
  for (const [id, x, y, z, yaw, pitch, f, st] of m.p) {
    if (id === S.id) { if (st === 'alive' && me.status === 'hidden') { me.status = 'alive'; me.hide = null; } if (st === 'loop' && S.phase === 'loop' && !loop.on && performance.now() - (S.doneAt || 0) > 1000) { S.doneAt = performance.now(); send({ t: 'loopDone' }); } continue; }
    seen.add(id); let r = S.remote.get(id); const ro = role(id);
    if (!r || r.role !== ro) { if (r) scene.remove(r.p.root); r = { p: makePlayer(ro), role: ro, x, y, z, yaw, pitch: 0, d: 0 }; scene.add(r.p.root); S.remote.set(id, r); }
    r.to = { x, y, z, yaw, pitch }; r.f = f; r.st = st;
  }
  for (const [id, r] of S.remote) if (!seen.has(id)) { scene.remove(r.p.root); S.remote.delete(id); }
  const was = S.ashData; S.ashData = m.a; if (m.a && (!was || Math.hypot(was[0] - m.a[0], was[2] - m.a[2]) > 2)) S.ashSnap = true;
}

// ------------------------------------------------------------ interações
function targets() {
  const o = []; if (S.phase === 'lobby') return o;
  for (const q of Object.values(world.doors)) { const d = q.d; if (Math.abs(d.y - me.y) > 1.2 || (S.solo && d.id === 'portao' && hist.dyn)) continue; const c = q.mao ?? q.cur, a = q.a0 + (q.a1 - q.a0) * c, hx = q.o.position.x, hz = q.o.position.z, L = d.w * 0.6; if (S.phase === 'trap' && d.id === 'quarto') { o.push({ id: 'force', hold: 1, label: 'Segure para forçar a porta', x: d.x, y: d.y + 1.1, z: d.z }); continue; } o.push({ id: 'door:' + d.id, label: q.open ? 'Fechar' : 'Abrir', x: hx + Math.cos(a) * L, y: d.y + 1.1, z: hz - Math.sin(a) * L, bias: 0.05, r: 1.65 }); }
  if (S.solo) return [...o, ...hist.alvos()];
  if (S.note) o.push({ id: 'note', label: 'Ler o bilhete', x: S.note.x, y: S.note.y, z: S.note.z, r: 2.5, bias: -0.12 });
  if (S.phase === 'act1' && S.step === 4 && !S.dish) o.push({ id: 'dish', label: 'Abrir a lava-louças', x: 4, y: 0.5, z: 0.7 });
  if (S.phone) o.push({ id: 'phone', label: 'Atender', x: H.PHONE.x, y: H.PHONE.y, z: H.PHONE.z });
  const B = H.BOARD; if (S.phase === 'act1' && me.y > 5 && !S.note && !S.reading) o.push({ id: 'board', label: 'Tocar o tabuleiro', x: B.x, y: B.y, z: B.z, r: 2.4 });
  if (S.phase === 'hunt') {
    for (const [k, s] of Object.entries(S.items)) o.push({ id: 'item:' + k, label: 'Pegar ' + { vela: 'a vela derretida', bilhete: 'o bilhete rasgado', boneca: 'a boneca queimada' }[k], x: s.x, y: s.y + 0.06, z: s.z, bias: -0.1 });
    for (const h of H.HIDES) if (Math.abs(h.l * 3 - me.y) < 1) o.push({ id: 'hide:' + h.id, label: { mesa: 'Se esconder embaixo da mesa', cama: 'Se esconder embaixo da cama', banheira: 'Se esconder na banheira' }[h.n] || `Se esconder no ${h.n}`, x: h.x, y: h.l * 3 + ({ mesa: 0.5, cama: 0.45, banheira: 0.6 }[h.n] || 1.2), z: h.z, r: 2.1, bias: 0.04 });
    if (me.y > 5) { if (S.got.length === 3) o.push({ id: 'burn', hold: 1, label: 'Segure para queimar o tabuleiro', x: B.x, y: B.y, z: B.z, r: 2, alt: role(S.id) === 'ethan' ? { id: 'save', label: 'Segure para não queimar e chamar por Ashley' } : null }); else o.push({ id: 'none', label: 'Faltam objetos do ritual', x: B.x, y: B.y, z: B.z, r: 2, mute: 1 }); }
    for (const [id, r] of S.remote) if (r.st === 'caught') o.push({ id: 'rescue:' + id, hold: 1, label: tr('Segure para soltar {n}', { n: nameOf(id) }), x: r.x, y: r.y + 0.2, z: r.z, r: 2.1, bias: -0.1 });
  }
  return o;
}
let sustoOn = false;
const _f = new THREE.Vector3();
let aVista = null; // tudo o que dá para usar agora: sai daqui o círculo de cada coisa (pontos.js)
function pickTarget() {
  aVista = null;
  if (S.solo && hist.morte) return hist.podeReagir ? { id: 'espelho', label: 'Mostrar o espelho' } : null;
  if (maca.prende || cata.q || arrasto.q || exame.a) return null; // com a chave na mão, uma porta no mouse ou pegando um objeto não se usa outra coisa
  if (S.solo && hist.toca) return { id: 'atende', label: 'Atender' }; if (S.solo && hist.susto?.()) return { id: 'susto', label: 'Assustar!' }; if (me.preso) return null;
  if ((me.entra && !me.entra.solta) || (me.hide?.olho && me.preso)) return null; if (me.status === 'hidden' && S.solo && hist.travado) return { id: '', mute: 1, label: hist.travado }; if (me.status === 'hidden') return { id: 'unhide', label: me.hide?.olho ? 'Afastar o olho da porta' : 'Sair do esconderijo' }; if (me.status !== 'alive') return null;
  cam.getWorldDirection(_f); let best = null, bs = 1e9; const c = cam.position; aVista = targets();
  for (const t of aVista) { const dx = t.x - c.x, dy = t.y - c.y, dz = t.z - c.z, d = Math.hypot(dx, dy, dz), g = Math.hypot(dx, dz); if (g > (t.r || 2)) continue; const dot = (dx * _f.x + dy * _f.y + dz * _f.z) / d; if (dot < (d < 1.1 ? 0.62 : 0.84) || (t.raio && d * Math.sqrt(1 - dot * dot) > t.raio) || !H.alcanca(me, t, world.isOpen, t.id.startsWith('door:') ? t.id.slice(5) : t.id === 'force' ? 'quarto' : '')) continue; const s = 1 - dot + d * 0.04 + (t.bias || 0); if (s < bs) { bs = s; best = t; } }
  return best;
}

// ------------------------------------------------------------ controles
const keys = new Set(); let target = null, holding = null;
const typing = () => document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'SELECT';
function setHold(id) { if (holding === id) return; holding = id; if (S.solo) hist.segura(id); else send({ t: 'hold', id: id || '', on: !!id }); }
// a mão aparece na chave e na porta trancada (macaneta.js); abrir e fechar é no mouse (arrasta.js)
const maca = new Macaneta(world), cata = (hist.cata = new Pegada(world)), exame = (hist.exame = cata.exame = new Exame()), livre_ = () => S.mode === 'play' && me.status === 'alive' && !hist.morte && !me.preso && !me.entra && !me.hide && !me.deita;
const mira = new Mira(), arrasto = new Arrasto(world, { ouve: (x, y, z, r) => hist.ouviu(x, y, z, r), sfx: (...a) => hist.sfx(...a), dica: () => dica_('Segure o clique e puxe. Quanto mais você puxa, mais abre.') }), noMouse = (id) => S.solo && (id?.startsWith('door:') || id?.startsWith('gav:'));
// o que a mão pega também é no mouse, com um clique. A tecla E fica para se esconder, atender, olhar e segurar
const noClique = (id) => S.solo && !!(id?.startsWith('c:') && hist.coisas.get(id.slice(2))?.pega); let dicaEm = -99; const dica_ = (s) => { const t = performance.now() / 1000; if (t - dicaEm < 6 || hist.emCaca) return; dicaEm = t; warn(s, 4); };
// objetos que vão para o bolso: a mão pega, ele olha e guarda (pegar.js)
// deitado: o que fica de barriga para cima no móvel se vira para os olhos dele
const DEITA = new Set(['relogio', 'tesoura', 'lupa', 'escova', 'chave', 'alicate', 'espelho']), giro_ = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z)), frenteDe = (p) => (p === 'chave' ? giro_(Math.PI / 2 - 0.2, 0, 1.15) : DEITA.has(p) ? giro_(Math.PI / 2 - 0.22, 0, 0.3) : giro_(0.24, -0.42, 0));
const luzDe = (p) => ({ chave: 0.32, xicara: 0.6, lupa: 0.7, sapatilha: 0.75, bola: 0.75 })[p] ?? 1, marcaDe = (m, o) => (m.userData.mk ||= [marca(m, o, hist.E.certos.includes(o))].filter(Boolean));
function pega_(id) { const c = id.startsWith('c:') && hist.coisas.get(id.slice(2)); if (!c?.pega || !c.m || !livre_()) return false; const so = !!c.pode && !c.pode(); cata.comeca(c, me, () => hist.usar(id), { so, olhar: c.pega === 'chave' || c.pega === 'alicate' ? null /* o que a história pede vai direto para o bolso */ : (q) => exame.abre(c.m, { frente: frenteDe(c.pega), luz: luzDe(c.pega), so, devolve: true, nome: c.nome, marcas: c.objeto ? marcaDe(c.m, c.pega) : [], fim: (como) => cata.depois(como, me) }), pressa: hist.emCaca || me.run, mao: hist.cel?.k > 0.02 || me.light ? 'L' : 'R', som: (n, p, v = 0.8) => hist.sfx(n, p.x, p.y, p.z, v, { livre: 1, ref: 2 }) }); return true; }
// o quadro sai da parede, gira e volta para o prego
function quadro_(i) {
  const q = world.portraits[i]; if (!q || exame.a || !livre_() || hist.emCaca) return; q.v ||= verso(q, q.arte, q.w, q.h); q.rt ||= rastro(q, world.g); q.v.g.visible = q.rt.visible = true; const p = q.g.position, som = (n, v) => hist.sfx(n, p.x, p.y, p.z, v, { livre: 1, ref: 2 }); som('pano', 0.5); som('click', 0.25);
  exame.abre(q.g, { preso: true, perto: 0.5, frente: giro_(0, -0.12, 0), longe: 2.05, nome: 'Quadro', guarda: 'pendura', marcas: q.v.marcas, fim: () => { som('click', 0.4); som('pano', 0.25); }, saiu: () => { q.rt.visible = q.v.g.visible = false; } });
}
// o que já está no inventário
function examina_(o) { if (!livre_() || exame.a || cata.q) return; const m = MODELOS[o](); m.visible = false; world.g.add(m); exame.abre(m, { de: [0.05, -0.42, -0.34], frente: frenteDe(o), luz: luzDe(o), nome: OBJETOS[o], marcas: marcaDe(m, o), saiu: () => { world.g.remove(m); hist.sfx('pano', me.x, me.y + 0.9, me.z, 0.4, { livre: 1 }); } }); }
api.examina = (o) => { bolsa(false); setTimeout(() => examina_(o), 30); };
// no ritual a mão faz o contrário: tira do bolso e coloca na marca (ritual.js)
function poe_(id) { if (!id.startsWith('marca:') || !livre_()) return false; const q = hist.paraMarca(+id.slice(6)); if (q) cata.poe(q.c, me, q.use, { sai: q.sai, pressa: hist.emCaca || me.run, mao: hist.cel?.k > 0.02 || me.light ? 'L' : 'R' }); return true; }
const usar = (id) => { if (S.solo && id.startsWith('quadro:')) { quadro_(+id.slice(7)); return; } if (S.solo && (pega_(id) || poe_(id))) return; if (!S.solo) { send({ t: 'use', id }); return; } if (id.startsWith('door:') && S.mode === 'play' && me.status === 'alive' && !me.preso && !me.entra && !me.hide) { const p = id.slice(5), d = H.DOOR_BY_ID[p], ch = hist.chaveDe(p), pr = (me.pressa = !!(hist.emCaca || me.run)); if (ch) maca.chaveia(p, me, { som: (rate) => hist.sfx('chave_poe', d.x, d.y + 0.9, d.z, 0.9, { rate, livre: 1 }), vira: () => { hist.sfx('chave_gira', d.x, d.y + 0.9, d.z, 1.2, { livre: 1 }); hist.gira(p, ch); }, abre: () => { hist.sfx('chave_abre', d.x, d.y + 1, d.z, 1.3, { livre: 1 }); arrasto.fresta(p, pr); } }, pr, ch === 'cima' ? 3 : 1); else { if (hist.trancada(p)) maca.tranca(p, me, pr); hist.usar(id); } } else hist.usar(id); };
// segurou o botão em cima de uma porta ou de uma gaveta: ela vem com o mouse. Trancada, ele usa a chave ou força
function agarra() { if (!target || !livre_() || hist.plan || maca.prende) return; if (noClique(target.id)) { if (!target.hold && !target.mute) usar(target.id); return; } if (!noMouse(target.id)) return; const p = target.id.startsWith('door:') && target.id.slice(5); if (p && hist.presa(p)) { usar(target.id); return; } arrasto.pega(target.id, me); }
function bolsa(on) { if (on) { hist.bolsa.abre(); keys.clear(); document.exitPointerLock?.(); audio.dip(0.3); audio.play('paper', { vol: 0.5 }); } else { hist.bolsa.fecha(); audio.dip(1); lock(); } }
function closePaper() { if (S.solo && hist.vira()) return; S.reading = false; paper(null); audio.play('paper', { vol: 0.4, rate: 1.2 }); }
addEventListener('keydown', (e) => {
  const chat = $('#chat input'); if (e.code === 'Enter' && S.id && S.phase !== 'lobby' && $('#pausa').hidden && $('#fim').hidden) { if (chat.hidden) { chat.hidden = false; chat.focus(); keys.clear(); } else { if (chat.value.trim()) send({ t: 'chat', m: chat.value }); chat.value = ''; chat.hidden = true; canvas.focus(); } e.preventDefault(); return; }
  if (e.code === 'Escape' && S.free && !(S.solo && (hist.quebra.aberto || hist.bolsa.aberto)) && !typing() && ['play', 'loop', 'watch'].includes(S.mode) && $('#fim').hidden) { show($('#pausa').hidden ? '#pausa' : null); keys.clear(); return; }
  if (S.solo && hist.quebra.aberto) { e.preventDefault(); if (!e.repeat) hist.quebra.tecla(e.code); return; }
  if (S.solo && hist.bolsa.aberto) { e.preventDefault(); if (['Tab', 'KeyI', 'Escape', 'KeyE'].includes(e.code)) bolsa(false); else hist.bolsa.tecla(e.code); return; }
  if (S.solo && exame.a && S.mode === 'play' && e.code !== 'KeyF' && e.code !== 'Escape') { e.preventDefault(); keys.add(e.code); if (e.repeat) return; if (e.code === 'KeyE') exame.fecha('guarda'); else if (e.code === 'KeyQ') exame.fecha('devolve'); return; }
  if (typing()) { if (e.code === 'Escape' && !chat.hidden) { chat.hidden = true; canvas.focus(); } return; } if (S.mode === 'menu' || e.repeat) return;
  if (['Space', 'Tab', 'KeyS', 'KeyD', 'KeyF', 'Quote', 'Slash'].includes(e.code) && !e.ctrlKey) e.preventDefault(); keys.add(e.code);
  if (S.solo && S.mode === 'cine') { if (e.code === 'Space') hist.pula(); return; }
  if (e.code === 'Space' && S.mode === 'cine' && ['intro', 'vision'].includes(S.phase)) send({ t: 'skip' });
  if (S.mode !== 'play') { if (e.code === 'KeyF' && S.mode === 'loop') toggleLight(); return; }
  if (S.solo && !S.reading && hist.tecla(e.code)) return; if (S.solo && !S.reading && !hist.morte && (e.code === 'Tab' || e.code === 'KeyI')) { bolsa(true); return; }
  if (e.code === 'KeyE') { if (S.reading) { closePaper(); return; } if (noMouse(target?.id)) dica_('Segure o clique e puxe. Quanto mais você puxa, mais abre.'); else if (noClique(target?.id)) dica_('Pegue com o clique do mouse.'); else if (target && !target.hold && !target.mute) usar(target.id); }
  if (e.code === 'KeyF' && !me.preso) toggleLight(); if (e.code === 'KeyC') me.crouch = !me.crouch;
});
addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); arrasto.solta(1); });
function toggleLight() { if (S.solo && (me.status === 'hidden' || me.hide)) return; /* escondido, ele fica quieto: nem luz, nem clique */ if (S.solo && hist.mau && hist.E.lanterna) { hist.insiste(); return; } if (S.solo && !hist.E.lanterna) { warn('Você ainda não tem uma lanterna.', 3); return; } me.light = !me.light; const bolso = S.solo && corpo?.on; audio.play(!S.solo ? 'click' : me.light ? 'lant_liga' : 'lant_desliga', { vol: S.solo ? 0.8 : 0.6, delay: bolso && me.light ? 0.3 : 0 }); if (bolso) audio.play('pano', { vol: 0.22, rate: 1.5, delay: me.light ? 0 : 0.3 }); }
addEventListener('mousedown', (e) => { if (['menu', 'fim'].includes(S.mode) || e.target.closest('.painel, #chat, #bolsa, #enigma') || hist.quebra.aberto) return; if (S.reading) { closePaper(); return; } if (document.pointerLockElement !== canvas && !S.free) { lock(); return; } if (exame.a) return; if (e.button === 0) agarra(); });
addEventListener('wheel', (e) => { if (S.mode !== 'play') return; if (exame.a) exame.roda(e.deltaY); else if (S.solo && !S.reading && !hist.bolsa.aberto && !hist.quebra.aberto) hist.cel.roda(e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY); }, { passive: true });
addEventListener('mouseup', (e) => { if (e.button === 0) arrasto.solta(); });
addEventListener('mousemove', (e) => { const drag = S.free && e.buttons && !e.target.closest?.('.painel'); if ((document.pointerLockElement !== canvas && !drag) || S.mode === 'cine' || S.reading || hist.forca || (S.solo && (hist.bolsa.aberto || hist.quebra.aberto || hist.morte))) return; if (exame.a) { exame.move(clamp(e.movementX, -250, 250), clamp(e.movementY, -250, 250), cfg.sens); return; } const [ax, ay] = mira.ouve(e.movementX, e.movementY, e.timeStamp); if (!ax && !ay) return; const mx = clamp(ax, -300, 300), my = clamp(ay, -300, 300), pega = !!arrasto.q; if (pega) arrasto.move(mx, my, cfg.sens); /* puxando uma porta, a câmera continua solta: só vai um pouco mais devagar, com o peso dela */ const k = (drag && !pega ? 0.0042 : 0.0021) * cfg.sens; mira.gira(-mx * k * (pega ? 0.75 : 1), -my * k * (pega ? 0.55 : 1)); });
addEventListener('focus', () => mira.espera(performance.now(), 150));
// sentado ou deitado, só a cabeça vira: para no limite do pescoço, e quem já está além dele só pode voltar
const PESCOCO = 1.22;
function olhar(dy, dp) {
  if (S.solo && me.deita > 0 && me.yawBase !== undefined) { const L = PESCOCO + (1 - me.deita) * 2, a = Math.atan2(Math.sin(me.yaw - me.yawBase), Math.cos(me.yaw - me.yawBase)), b = clamp(a + dy, Math.min(-L, a), Math.max(L, a)); me.yaw += b - a; me.pitch = clamp(me.pitch + dp, Math.min(-1.05, me.pitch), Math.max(0.95, me.pitch)); return; }
  me.yaw += dy; me.pitch = clamp(me.pitch + dp, -1.45, 1.45);
}
document.addEventListener('pointerlockchange', () => { mira.espera(performance.now()); if (document.pointerLockElement) S.free = false; if (!document.pointerLockElement && !hist.bolsa.aberto && !hist.quebra.aberto && (['play', 'loop', 'watch'].includes(S.mode) || (S.solo && S.mode === 'cine')) && $('#chat input').hidden && $('#fim').hidden) { show('#pausa'); keys.clear(); } });

$('#nome').value = store.get('nome', ''); $('#codigo').value = (new URLSearchParams(location.search).get('sala') || '').slice(0, 4).toUpperCase();
$('#entrar').onsubmit = (e) => { e.preventDefault(); const c = $('#codigo').value.trim(); const a = document.activeElement; join(c.length === 4 && (a === $('#codigo') || a === $('#nome')) ? c : ''); };
$('#irsala').onclick = () => { const c = $('#codigo').value.trim(); if (c.length !== 4) { $('#erro').textContent = tr('O código tem 4 letras.'); $('#codigo').focus(); return; } join(c); };
$('#comecar').onclick = () => { send({ t: 'start' }); lock(); };
$('#copiar').onclick = async () => { const u = `${location.origin}/?sala=${S.code}`; try { await navigator.clipboard.writeText(u); $('#copiar').textContent = tr('Convite copiado'); } catch { $('#copiar').textContent = u; } setTimeout(() => { $('#copiar').textContent = tr('Copiar convite'); }, 2500); };
$('#voltar').onclick = () => { show(null); lock(); if (S.solo && !audio.ctx) audio.start(); }; $('#sair').onclick = leave;
$('#denovo').onclick = () => { if (S.solo) jogar(hist.salvo() || hist.noCapitulo(6)); else { send({ t: 'retry' }); lock(); } }; $('#aolobby').onclick = () => { if (S.solo) leave(); else send({ t: 'menu' }); };
$('#idioma').replaceChildren(...Object.entries(IDIOMAS).map(([k, n]) => new Option(n, k))); $('#idioma').value = lingua.id; $('#idioma').onchange = (e) => mudaIdioma(e.target.value, scene);
aoMudar(() => { if (S.solo) hist.traduz(); else alvoTxt(S.objetivo); if (!$('#pausa').hidden) show('#pausa'); if (!$('#lobby').hidden) renderLobby(); if (menu.on) menu.traduz(); hist.cel.traduz(); });
// volumes: vale na hora, no menu e na pausa, e ao soltar o controle toca um exemplo
for (const e of document.querySelectorAll('#som input')) {
  const k = e.dataset.k, n = e.parentElement.querySelector('output'), mostra = () => { n.textContent = Math.round(e.value * 100) + '%'; }; e.value = k === 'geral' ? cfg.vol : audio.vg[k]; mostra();
  e.oninput = () => { const v = +e.value; mostra(); if (k === 'geral') { cfg.vol = v; audio.setVolume(v); store.set('vol', v); } else { audio.setGrupo(k, v); store.set('vol.' + k, v); } }; e.onchange = () => audio.prova(k);
}
$('#sens').value = cfg.sens; $('#sens').oninput = (e) => { cfg.sens = +e.target.value; store.set('sens', cfg.sens); }; $('#qual').value = cfg.qual; $('#qual').onchange = (e) => { cfg.qual = e.target.value; store.set('qual', cfg.qual); size(); }; $('#autoop').checked = cfg.auto; $('#autoop').onchange = (e) => { cfg.auto = e.target.checked; store.set('auto', cfg.auto); if (!cfg.auto) { esc = 1; size(); } }; $('#mov').checked = cfg.mov; $('#mov').onchange = (e) => { cfg.mov = e.target.checked; store.set('mov', cfg.mov); post.blurOn = cfg.mov; };
function addChat(n, t) { const li = document.createElement('li'), b = document.createElement('b'); b.textContent = n + ': '; li.append(b, t); $('#chat ul').append(li); while ($('#chat ul').children.length > 6) $('#chat ul').firstChild.remove(); setTimeout(() => { li.style.opacity = 0; setTimeout(() => li.remove(), 1000); }, 9000); }

// esc: a resolução cai um pouco quando o computador não dá conta, e volta quando sobra
let esc = 1; function size() { const alt = document.body.classList.contains('trailer') ? Math.min(innerHeight, (innerWidth * 9) / 16) : innerHeight, k = (QUAL[cfg.qual] || 0.8) * esc, w = Math.max(320, Math.round(innerWidth * k)), h = Math.max(180, Math.round(alt * k)); renderer.setSize(w, h, false); post.nivel(cfg.qual); post.blurOn = cfg.mov; post.size(w, h); po.nivel(cfg.qual); po.alt.value = h / (2 * Math.tan((37 * Math.PI) / 180)); cam.aspect = innerWidth / alt; cam.updateProjectionMatrix(); }
addEventListener('resize', size); size();

// ------------------------------------------------------------ simulação
let stepAcc = 0;
// modo história: nem parede nem folha de porta tira o jogador do lugar de uma vez. O que empurra, empurra no passo de uma pessoa
const _e = { x: 0, y: 0, z: 0 };
function contraPortas(ox, oz, dt) {
  const anda = Math.hypot(me.vx, me.vz) * dt; _e.x = me.x; _e.y = me.y; _e.z = me.z; const aperta = world.folhaCorpo(_e, 0.23, dt);
  let [x, z] = H.collide(_e.x, _e.z, me.y, H.PLAYER_R - 0.02, world.passa); const dx = x - ox, dz = z - oz, d = Math.hypot(dx, dz), lim = anda + 3.2 * dt + 0.002; if (d > lim) { x = ox + (dx / d) * lim; z = oz + (dz / d) * lim; }
  me.x = x; me.z = z; me.y = H.groundY(x, z, me.y); if (!me.preso) for (const q of aperta) world.folhaPara(q, me, 0.23);
}
function move(dt) {
  if (S.solo && (me.x !== me.ux || me.z !== me.uz)) world.esqueceLado(); /* uma cena o levou a outro lugar */
  if (S.reading) { me.moving = me.run = false; me.vx = me.vz = 0; me.stamina = Math.min(1, me.stamina + dt / 5.5); if (me.stamina > 0.3) me.tired = false; return; } // lendo: parado onde está, sem escorregar do último passo
  const can = !maca.prende && !cata.prende && !S.reading && !me.preso && !(me.entra && !me.entra.solta) && !typing() && $('#pausa').hidden && (me.status === 'alive' || S.mode === 'loop'); let f = 0, s = 0; if (can) { f = (keys.has('KeyW') || keys.has('ArrowUp')) - (keys.has('KeyS') || keys.has('ArrowDown')); s = (keys.has('KeyD') || keys.has('ArrowRight')) - (keys.has('KeyA') || keys.has('ArrowLeft')); if (holding) f = s = 0; }
  const l = Math.hypot(f, s); me.moving = l > 0; me.run = me.moving && keys.has('ShiftLeft') && f > 0 && !me.tired && !me.crouch && (!S.solo || hist.podeCorrer); if (keys.has('ShiftLeft') && me.moving && me.crouch) me.crouch = false;
  if (me.run) { me.stamina -= dt / 9; if (me.stamina <= 0) { me.stamina = 0; me.tired = true; } } else { me.stamina = Math.min(1, me.stamina + dt / (me.moving ? 8.5 : 5.5)); if (me.stamina > 0.3) me.tired = false; }
  const sp = me.crouch ? H.SPEED.crouch : me.run ? (S.solo && hist.trota ? H.SPEED.trote : H.SPEED.run) : H.SPEED.walk * (me.tired ? 0.85 : 1); me.vx = (me.vx || 0); me.vz = (me.vz || 0); let tx = 0, tz = 0; if (l) { const si = Math.sin(me.yaw), co = Math.cos(me.yaw); tx = ((-si * f + co * s) / l) * sp; tz = ((-co * f - si * s) / l) * sp; } const k = 1 - Math.exp(-dt * 12); me.vx += (tx - me.vx) * k; me.vz += (tz - me.vz) * k;
  const ox = me.x, oz = me.z, n = Math.ceil((Math.hypot(me.vx, me.vz) * dt) / 0.1) || 1; for (let i = 0; i < n && !me.deita; i++) { const x = me.x + (me.vx * dt) / n, z = me.z + (me.vz * dt) / n; if (S.mode === 'loop') [me.x, me.z] = loop.collide(x, z); else { [me.x, me.z] = H.collide(x, z, me.y, H.PLAYER_R, world.passa); me.y = H.groundY(me.x, me.z, me.y); } }
  const naPorta = S.mode === 'play' && !me.deita && !me.hide && !me.entra && !maca.prende && !cata.q; if (S.solo) { if (naPorta) contraPortas(ox, oz, dt); else world.esqueceLado(); me.ux = me.x; me.uz = me.z; } else if (naPorta) { const [x, z] = world.encosta(me.x, me.z, me.y, 0.23); if (x !== me.x || z !== me.z) { [me.x, me.z] = H.collide(x, z, me.y, H.PLAYER_R - 0.02, world.passa); me.y = H.groundY(me.x, me.z, me.y); } }
  if (S.solo && S.mode === 'play' && hist.limite && !me.preso && !hist.limite(me.x, me.z, me.y)) { me.x = ox; me.z = oz; me.y = H.groundY(ox, oz, me.y); me.vx = me.vz = 0; hist.barrado(); }
  const d = Math.hypot(me.x - ox, me.z - oz); me.bob += d * (me.run ? 1.55 : 2.1); stepAcc += d; const meu = corpo?.on && S.solo; if (meu ? corpo.pisou && (d > 0 || me.levado) : stepAcc > (me.run ? 1.45 : me.crouch ? 0.75 : 0.98)) { stepAcc = 0; const n = S.mode === 'loop' ? 'wood' : hist.piso(me.x, me.z, me.y); if (S.solo) hist.passoMeu(me.run, me.crouch); audio.play(n + (1 + Math.floor(Math.random() * (n === 'tile' ? 3 : n === 'wood' ? 7 : 4))), { vol: (me.crouch ? 0.08 : me.run ? 0.5 : 0.25) * (n === 'grass' ? 1.3 : 1), rate: (0.92 + Math.random() * 0.16) * (S.solo && hist.descalco ? 0.93 : 1), eco: 0.25, ...(S.solo && hist.descalco && n !== 'grass' ? { muf: 1700 } : {}) }); }
  const e = (me.crouch ? H.EYE_CROUCH : H.EYE) - (me.abaixa || 0); /* abaixa: cenas em que ele chega perto do chão */ me.eye += (e - me.eye) * Math.min(1, dt * 9);
}

// espelhos: no reflexo o corpo de quem joga ganha a cabeça de volta, olha para o vidro, e o celular vai para a mão
const pontos = new Pontos(scene), reflexos = new Reflexos(renderer), guardado = []; reflexos.poe(world.vidros); post.antes = (s, c) => { reflexos.q = cfg.qual; reflexos.desenha(s, c, mostraEu, escondeEu); };
function mostraEu(olho) {
  guardado.length = 0; const g = (o, k, v) => { guardado.push([o, k, o[k]]); o[k] = v; }, p = S.solo ? (corpo?.on ? corpo.p : null) : amigoEu(); g(hist.cel.g, 'visible', false); g(pontos.o, 'visible', false); if (!p) return; const J = p.j;
  for (const m of p.malhas) g(m, 'visible', true); g(p.root, 'visible', true); if (J.elR.scale.x < 0.5) { J.elR.scale.setScalar(1); guardado.push([J.elR.scale, 'x', 0.001], [J.elR.scale, 'y', 0.001], [J.elR.scale, 'z', 0.001]); }
  for (const n of ['neck', 'head']) { const r = J[n].rotation; guardado.push([r, 'x', r.x], [r, 'y', r.y]); if (me.cama) continue; r.x -= clamp(me.pitch, -0.9, 0.8) * (n === 'neck' ? 0.3 : 0.45); r.y += clamp(Math.atan2(Math.sin(me.yaw - (corpo?.yaw ?? me.yaw)), Math.cos(me.yaw - (corpo?.yaw ?? me.yaw))) - (p.torce || 0), -0.6, 0.6) * 0.5; }
  p.root.updateMatrixWorld(true); desfazBraco = S.solo && corpo?.on ? corpo.reflete(me) : null; if (S.solo && hist.cel.k > 0.02) { { const o = hist.cel.ok || 0, f = 0.34 - 0.31 * o, l = 0.06 + 0.08 * o; /* na mão, ou na orelha */ p.alcanca('R', _t.set(me.x - Math.sin(me.yaw) * f + Math.cos(me.yaw) * l, me.y + me.eye - 0.36 + 0.31 * o, me.z - Math.cos(me.yaw) * f - Math.sin(me.yaw) * l), hist.cel.k); } if (!p.fone) p.recebe('fone', hist.nor.p); g(p.fone, 'visible', true); } p.look(olho); p.root.updateMatrixWorld(true);
}
let desfazBraco = null;
function escondeEu() { desfazBraco?.(); desfazBraco = null; while (guardado.length) { const [o, k, v] = guardado.pop(); o[k] = v; } if (corpo?.on) corpo.p.root.updateMatrixWorld(true); }
// jogando com amigos ninguém vê o próprio corpo: ele só existe para o espelho
let amigo = null; function amigoEu() {
  const ro = S.players.find((q) => q.id === S.id)?.role; if (S.mode !== 'play' || me.status !== 'alive' || !ro) return null; if (amigo?.ro !== ro) { if (amigo) scene.remove(amigo.p.root); amigo = { ro, p: makePlayer(ro), x: me.x, z: me.z, t: performance.now() }; amigo.p.root.visible = false; scene.add(amigo.p.root); }
  const a = amigo, p = a.p, t = performance.now(), dt = clamp((t - a.t) / 1000, 0.001, 0.05), d = Math.min(0.4, Math.hypot(me.x - a.x, me.z - a.z)), v = d / dt; a.t = t; a.x = me.x; a.z = me.z; p.root.position.set(me.x + Math.sin(me.yaw) * 0.1, me.y, me.z + Math.cos(me.yaw) * 0.1); p.root.rotation.y = me.yaw + Math.PI; p.pitch = me.pitch; p.speed = v; p.step(d * (p.malhas ? p.ritmo(v) : 3.4)); p.pose(me.crouch ? 'crouch' : v > 3.2 ? 'run' : v > 0.35 ? 'walk' : 'idle', dt); p.lens.visible = me.light; p.malhas ||= []; return p;
}

// o próprio corpo: some quando a câmera sai da cabeça de Ethan (cena, queda, deitado, esconderijo baixo)
let corpo = null, bobS = 0; const viva = new MaoViva(), folego = new Folego(); api.bate = (f) => viva.bate(f);
// entrar e sair dos esconderijos (esconder.js)
function esconde(h, sai) { const q = me.entra && me.entra.t < me.entra.dura ? me.entra.olhos() : null, o = q ? { x: q.x, y: q.y, z: q.z, yaw: me.yaw + q.giro, pitch: me.pitch + q.pitch } : { x: cam.position.x, y: cam.position.y, z: cam.position.z, yaw: me.yaw, pitch: me.pitch }; me.entra = new Passagem(h, o, sai, (n, x, y, z, v, op) => v > 0.001 && audio.play(n, { pos: { x, y, z }, vol: v, ref: 2, ...op }), hist.piso(h.ex, h.ez, h.l * 3), S.solo ? h.baixo : null); return me.entra; }
function passa(dt) { const e = me.entra; if (!e) return; if (S.mode !== 'play' || hist.morte || (e.sai ? me.status !== 'alive' : me.hide !== e.h)) { me.entra = null; return; } e.passa(dt); if (e.sai && e.solta && !e.livre) { e.livre = true; me.eye = H.EYE; if (e.baixo) me.pitch -= e.baixo.pitch; } if (e.acabou) me.entra = null; }
const _mao = new THREE.Vector3();
function naPorta(e) { const m = e.mao?.(e.t), a = world.alca; if (!m || !a || !(m.k > 0)) return null; a.g.updateWorldMatrix(true, false); return { n: m.n, k: m.k, cabo: true, p: a.g.localToWorld(_mao.set(...a.p)) }; }
function eu(dt) {
  if (!S.solo || S.mode !== 'play') { maca.larga(); cata.larga(); exame.corta(); arrasto.zera(); return; } if (exame.a) { if (hist.emCaca) exame.fecha('guarda', 1); if (!cata.q && (!livre_() || hist.plan || hist.forca || S.reading)) exame.corta(); } arrasto.update(dt, me, livre_() && !hist.plan && !hist.forca && !S.reading && !cata.q && $('#pausa').hidden); const mp = maca.update(dt, me, me.status === 'alive' && !me.preso && !me.entra && !me.hide && !me.deita && !hist.plan && !S.reading); cata.update(dt, me, livre_() && !hist.plan && !S.reading); if (!corpo) { corpo = new Corpo(scene); corpo.aberta = world.isOpen; corpo.p.veste(hist.roupa || 'dia'); } if (me.cama && !me.cama.solta) { corpo.naCama(dt, me, me.cama); return; } if (me.entra) { const e = me.entra, q = e.olhos(), on = !hist.plan && e.corpo(q.f); corpo.update(dt, { x: q.x, y: e.y0, z: q.z, eye: q.y - e.y0, yaw: me.yaw + q.giro, pitch: me.pitch + q.pitch }, { on, fone: hist.cel?.k > 0.02, luz: me.light && e.luz(e.t) > 0.5, acesa: me.light, mao: naPorta(e), guarda: 1 }); return; } const h = me.hide, sentado = me.deita > 0 && me.altura > 1, on = !hist.plan && !(hist.mistura?.t < hist.mistura?.some) && !(me.queda > 0.02) && !(me.deita > 0 && !sentado) && !h && me.status === 'alive'; /* dentro de um esconderijo o corpo não aparece: no aperto, a gola e as mangas entravam na câmera */
  corpo.p.vida = hist.cel.vida = viva.passa(dt, me, me.bob * 1.6, Math.max((1 - me.stamina) * 0.8, hist.emCaca ? 0.55 : 0)); corpo.update(dt, h ? { x: h.cx ?? h.x, y: h.l * 3, z: h.cz ?? h.z, yaw: me.yaw, pitch: me.pitch } : { ...me, yaw: me.yaw + maca.off[0] + cata.off[0], pitch: me.pitch + maca.off[1] + cata.off[1] }, { on, guarda: !!h, debruca: cata.debruca, frente: cata.frente, cata: h ? null : cata.q ? () => cata.braco(corpo, me) : hist.comendo ? () => hist.comendo.passa(corpo, me) : null, sentado: sentado ? me.assento || 0.45 : null, fone: hist.cel?.k > 0.02, brilho: !me.light || corpo.acendendo ? 0 : hist.luzK, acesa: me.light, luz: me.light && (!hist.maosEu || hist.maosEu.livre) && !mp?.pinca && !maca.mao2, mao: mp, mao2: maca.mao2, maos: hist.maosEu });
  if (corpo.on && !h) { const f = me.run ? 0.185 : -0.535; bobS += (f - bobS) * Math.min(1, dt * 4); me.bob = (corpo.fase + bobS) / 1.6; }
}
const CAMS = H.ROOMS.map((r) => ({ id: r.id, x: r.x1 - 0.4, y: r.l * 3 + 2.45, z: r.z1 - 0.4, tx: (r.x0 + r.x1) / 2, tz: (r.z0 + r.z1) / 2 }));
// lendo um bilhete ou mexendo num cadeado: a imagem de fundo fica parada, sem mouse, passo, respiração nem tremor
let parada = null;
function camera(dt) {
  if (parada) { cam.position.copy(parada.p); cam.quaternion.copy(parada.q); return; }
  updateCamera(dt); if (S.reading && me.status !== 'caught') parada = { p: cam.position.clone(), q: cam.quaternion.clone() };
}
function updateCamera(dt) {
  if (me.status === 'caught' && S.mode !== 'cine') {
    if (S.scare > 0) { // o rosto dela, colado no seu
      S.scare -= dt; const k = Math.min(1, (1.5 - S.scare) / 0.16); cam.position.set(me.x, me.y + 1.5, me.z); cam.rotation.set(0, me.yaw, 0); ash.root.visible = true; ash.setFace('grito'); api.faceCam(ash, 0.95 - k * 0.58, dt); flash.position.set(me.x, me.y + 1.7, me.z); flash.intensity = 0.5; if (S.scare <= 0) { flash.intensity = 0; ash.root.visible = false; setMode('watch'); fx.fade(1); fx.unfade(1.2); } return;
    }
    const a = S.ashData; if (a) { cam.position.set(ash.root.position.x + Math.sin(ash.root.rotation.y) * 0.16, ash.root.position.y + 1.55, ash.root.position.z + Math.cos(ash.root.rotation.y) * 0.16); cam.rotation.set(-0.08, ash.root.rotation.y + Math.PI, Math.sin(performance.now() / 900) * 0.05); } else { const r = [...S.remote.values()].find((q) => q.st === 'alive' || q.st === 'hidden'); if (r) { const c = CAMS.find((q) => q.id === H.roomAt(r.x, r.z, r.y)?.id) || CAMS[2]; cam.position.set(c.x, c.y, c.z); cam.lookAt(r.x, r.y + 1, r.z); } } return;
  }
  if (S.mode === 'watch') return;
  if (S.solo && hist.morte?.puxa && !hist.morte.fim) { hist.camMorte(cam); return; }
  if (me.entra && !me.entra.livre) { const e = me.entra, q = e.olhos(); if (!e.sai && !e.baixo) me.yaw = clamp(me.yaw, e.h.yaw - (e.h.giro ?? 0.7), e.h.yaw + (e.h.giro ?? 0.7)); cam.position.set(q.x, q.y, q.z); cam.rotation.set(clamp(me.pitch + q.pitch, -1.35, 1.35), me.yaw + q.giro, q.roll); return; }
  if (me.hide && S.solo && me.hide.baixo) { const h = me.hide, b = h.baixo, t = performance.now() / 1000; cam.position.set(b.x, h.l * 3 + b.y + Math.sin(t * 1.9) * 0.004, b.z); me.yaw = clamp(me.yaw, b.yaw - b.giro, b.yaw + b.giro); me.pitch = clamp(me.pitch, b.pitch - b.cima, b.pitch + b.cima); cam.rotation.set(me.pitch, me.yaw, b.rola + Math.sin(t * 0.95) * 0.006); return; } // deitado no banco, respirando
  if (me.hide) { cam.position.set(me.hide.cx ?? me.hide.x, me.hide.l * 3 + me.hide.y, me.hide.cz ?? me.hide.z); { const g = me.hide.giro ?? 0.7; me.yaw = clamp(me.yaw, me.hide.yaw - g, me.hide.yaw + g); if (g < 0.7) me.pitch = clamp(me.pitch, -g, g); } me.pitch = clamp(me.pitch, -0.5, 0.5); cam.rotation.set(me.pitch, me.yaw, 0); return; }
  const b = me.moving ? 1 : 0.0; me.ba = (me.ba || 0) + (b - (me.ba || 0)) * Math.min(1, dt * 8); const amp = me.ba * (me.run ? 0.045 : 0.022); cam.position.set(me.x + Math.cos(me.bob * 1.6) * amp * 0.5 * Math.cos(me.yaw), me.y + me.eye + Math.sin(me.bob * 3.2) * amp + Math.sin(performance.now() / 1500) * 0.004, me.z - Math.cos(me.bob * 1.6) * amp * 0.5 * Math.sin(me.yaw)); if (corpo?.on && S.solo) { const q = clamp((-me.pitch - 0.25) / 1.1, 0, 1), u = q * q * (3 - 2 * q); cam.position.x -= Math.sin(me.yaw) * CABECA.frente * u; cam.position.z -= Math.cos(me.yaw) * CABECA.frente * u; cam.position.y -= CABECA.baixo * u; } cam.rotation.set(me.pitch - (S.solo && hist.cel ? hist.cel.k * (1 - (hist.cel.vk || 0)) * 0.1 * clamp(1 + me.pitch, 0, 1) : 0) + maca.off[1] + cata.off[1], me.yaw + maca.off[0] + cata.off[0], maca.off[2] * 0.35 + Math.cos(me.bob * 1.6) * amp * 0.12); if (me.queda > 0) { const q = me.queda * me.queda * (3 - 2 * me.queda); cam.position.y += (me.y + 0.32 - cam.position.y) * q; cam.rotation.z += q * 0.09; cam.rotation.x += hist.forca ? 0 : q * 0.22; }
  cam.position.add(cata.cam); /* debruçado para alcançar um objeto */ /* só a cabeça para fora da porta */ if (S.solo) hist.misturaCam(cam, dt);
  if (maca.off[2]) { cam.position.x += Math.sin(me.yaw) * maca.off[2]; cam.position.z += Math.cos(me.yaw) * maca.off[2]; } // o corpo vai junto com o puxão
  if (me.cama?.olho) { const b = me.cama; if (b.solta && (b.k -= dt / 0.45) <= 0) me.cama = null; else { const k = b.k * b.k * (3 - 2 * b.k); cam.position.lerp(b.olho, k); cam.rotation.z += ((b.rola || 0) + (b.tomba || 0)) * k; } return; }
  if (me.deita > 0) { const q = me.deita * me.deita * (3 - 2 * me.deita); cam.position.y += (me.y + me.altura - cam.position.y) * q; if (me.altura < 1) cam.rotation.z -= q * 0.1; } // deitado ou sentado
}

function updateAshley(dt) {
  if (S.mode === 'loop' || S.mode === 'cine' || S.scare > 0) return; const a = S.ashData; if (!a || (me.status === 'caught' && S.mode === 'watch')) { if (!a) { ash.root.visible = false; audio.end('breath', 0.4); return; } }
  const [x, y, z, yaw, an, mode] = a, p = ash.root.position; if (S.ashSnap || !ash.root.visible) { p.set(x, y, z); ash.root.rotation.y = yaw; S.ashSnap = false; ash.pose(an, 0.02, true); } ash.root.visible = !(S.mode === 'watch') && blink.t <= 0;
  const k = 1 - Math.exp(-dt * 13), d = Math.hypot(x - p.x, z - p.z); p.x += (x - p.x) * k; p.y += (y - p.y) * k; p.z += (z - p.z) * k; ash.root.rotation.y += Math.atan2(Math.sin(yaw - ash.root.rotation.y), Math.cos(yaw - ash.root.rotation.y)) * k; ash.speed = (d * k) / dt; ash.step(d * k * (an === 'run' ? 2.5 : 3.6)); ash.root.scale.setScalar(an === 'dish' ? 0.86 : 1);
  ash.setFace(an === 'dish' ? 'riso' : mode === 'chase' ? 'grito' : S.phase === 'act1' ? 'sorriso' : mode === 'watch' || mode === 'ritual' || mode === 'trap' ? 'riso' : 'sorriso'); ash.pose(an, dt); if (ash.pega) maoNaPorta(world, ash, ash.pega, p.x, p.z, ash.root.rotation.y, dt); ash.root.updateMatrixWorld(true); if (an !== 'cry') ash.look(cam.position);
  const D = Math.hypot(p.x - me.x, p.y - me.y, p.z - me.z), br = audio.loop('breath', 'breath', S.phase === 'act1' ? 0 : 1.1, { fade: 0.4, pos: { x: p.x, y: p.y + 1.5, z: p.z }, ref: 1.3, roll: 1.8 }); br?.move({ x: p.x, y: p.y + 1.5, z: p.z });
  ash.sa = (ash.sa || 0) + d * k; if (ash.sa > (an === 'run' ? 1.1 : 0.72) && an !== 'freeze') { ash.sa = 0; sfx('wood' + (1 + Math.floor(Math.random() * 4)), p.x, p.y, p.z, an === 'run' ? 1.3 : 0.7, { rate: 0.8 }); } S.ashD = D;
}

function updateRemote(dt) {
  let i = 0; const hideAll = S.mode === 'loop' || S.mode === 'cine';
  for (const [, r] of S.remote) {
    const L = others[i++]; if (!r.to) continue; const k = 1 - Math.exp(-dt * 12), far = Math.hypot(r.to.x - r.x, r.to.z - r.z) > 3; const nx = far ? r.to.x : r.x + (r.to.x - r.x) * k, nz = far ? r.to.z : r.z + (r.to.z - r.z) * k, d = far ? 0 : Math.hypot(nx - r.x, nz - r.z); r.x = nx; r.z = nz; r.y += (r.to.y - r.y) * (far ? 1 : k); r.yaw += Math.atan2(Math.sin(r.to.yaw - r.yaw), Math.cos(r.to.yaw - r.yaw)) * k; r.pitch += (r.to.pitch - r.pitch) * k;
    const v = d / dt, p = r.p, vis = !hideAll && r.st !== 'loop' && r.st !== 'hidden'; p.root.visible = vis; p.root.position.set(r.x, r.y, r.z); p.root.rotation.y = r.yaw + Math.PI; p.pitch = r.pitch; p.speed = v; p.step(d * (p.malhas ? p.ritmo(v) : 3.4)); const an = r.st === 'caught' ? 'lie' : r.f & 2 ? 'crouch' : v > 3.2 ? 'run' : v > 0.35 ? 'walk' : 'idle'; if (vis) { p.pose(an, dt); if (an !== 'lie') p.j.neck.rotation.x = -r.pitch * 0.6; if (p.pega) maoNaPorta(world, p, p.pega, r.x, r.z, r.yaw + Math.PI, dt); }
    const on = vis && r.st === 'alive' && r.f & 1; p.lens.visible = !!on; L.intensity = on ? 9 * Math.max(0.15, 1 - Math.max(0, blink.t)) : 0; const s = Math.sin(r.yaw), c = Math.cos(r.yaw), cp = Math.cos(r.pitch); L.position.set(r.x - s * 0.42 + c * 0.17, r.y + (r.f & 2 ? 0.8 : 1.2), r.z - c * 0.42 - s * 0.17); L.target.position.set(L.position.x - s * cp * 4, L.position.y + Math.sin(r.pitch) * 4, L.position.z - c * cp * 4);
    r.sa = (r.sa || 0) + d; if (vis && r.sa > (v > 3.2 ? 1.4 : 0.95)) { r.sa = 0; if (!(r.f & 2)) sfx('wood' + (1 + Math.floor(Math.random() * 4)), r.x, r.y, r.z, v > 3.2 ? 0.8 : 0.4); }
  }
  for (; i < 2; i++) others[i].intensity = 0;
  // lanterna apagada não precisa de sombra nova, e longe de tudo a luz dela nem entra na conta
  for (const l of post.spots) { const on = l.intensity > 0.001; l.shadow.autoUpdate = on && (l === torch || cfg.qual !== 'baixa'); if (!on) l.position.y = l.target.position.y = -99; }
}

const _t = new THREE.Vector3(), ZERO = { x: 0, y: 0, rx: 0, ry: 0 }; let lagQ = new THREE.Quaternion(), heartT = 0, sendT = 0, perto = 1, vista = 0, apagada = 0, noEscuro = 1, ladoT = 1; // perto: a lanterna fecha quando ela está colada em você
function step(dt) {
  const now = performance.now() / 1000;
  if (!S.reading || hist.morte || me.status === 'caught' || !['play', 'loop'].includes(S.mode)) parada = null;
  if (S.reading || S.mode === 'cine') mira.y = mira.p = 0; if (S.mode === 'menu') { menu.cena(dt, cam); torch.intensity = 0; } else if (S.mode === 'cine' || S.mode === 'fim') { if (S.solo) hist.cena(dt); else cine.update(dt); torch.intensity = 0; } else if (hist.morte) { updateCamera(dt); } else { mira.passa(olhar); move(dt); if (S.mode === 'loop') loop.update(dt); passa(dt); eu(dt); camera(dt); exame.passa(dt, cam); } if (corpo && (S.mode !== 'play' || hist.morte)) corpo.update(dt, me, { on: false });
  if (menu.on && S.mode !== 'menu') menu.sai(); updateRemote(dt); if (S.solo) hist.update(dt); else if (S.mode !== 'menu') updateAshley(dt); if (hist.morte && S.mode === 'play' && !hist.morte.fim) cam.updateMatrixWorld(true);

  // clarões e apagões
  blink.t = Math.max(0, blink.t - dt); const playing = S.mode === 'play' || S.mode === 'loop' || S.mode === 'watch'; if (playing || S.solo) world.surge = blink.t > 0 ? (Math.sin(blink.t * 60) > 0.6 ? 0.5 : 0) : 1;
  const nearA = S.solo ? (S.mode === 'play' ? hist.medo : 0) : S.mode === 'play' && S.ashData && S.phase !== 'act1' ? clamp(1 - (S.ashD - 1) / 8, 0, 1) : 0;
  if (playing) { let k = me.light && me.status !== 'caught' && (me.status !== 'hidden' || me.entra) ? 1 : 0; if (me.entra) k *= me.entra.luz(me.entra.t); if (blink.t > 0) k *= Math.sin(blink.t * 50) > 0.7 ? 0.5 : 0; if (!S.solo && nearA > 0.3 && Math.sin(now * 37) + Math.sin(now * 23.3) > 1.75 - nearA * 0.9) k *= 0.25; k *= fx.lightK * (S.solo ? hist.luzK : 1); if (S.solo && corpo?.on && corpo.acendendo) k = 0; /* só acende quando sai do bolso */ if (S.solo && (hist.breu || hist.morte)) k = 0; if (S.mode !== 'loop') fx.lightK = 1; if (fx.jumpT > 0) k *= 0.12; { let d = 9; for (const q of S.solo ? [hist.nor, hist.cac] : [ash.root.visible ? ash.root.position : null]) if (q && q.on !== false && Math.abs(q.y - me.y) < 1.5) d = Math.min(d, Math.hypot(q.x - me.x, q.z - me.z)); perto += (Math.min(1, 0.2 + Math.max(0, d - 0.7) * 0.36) - perto) * Math.min(1, dt * 7); } torch.intensity = 11 * k * perto; lagQ.slerp(cam.quaternion, 1 - Math.exp(-dt * 14)); { const u = S.solo && corpo?.on ? viva.s : ZERO; ladoT += ((S.solo && corpo?.on && corpo.p.esq ? -1 : 1) - ladoT) * Math.min(1, dt * 7); _t.set(0.2 * ladoT + u.x, -0.2 + u.y, 0).applyQuaternion(cam.quaternion).add(cam.position); torch.position.copy(_t); if (S.solo && corpo?.facho(_t, cam)) torch.position.copy(_t); _t.set(-0.02 - u.ry * 2.6 + u.x * 9, 0.02 + u.rx * 2.6 + u.y * 9, -5); } /* o facho vai com a mão */ _t.applyQuaternion(lagQ).add(cam.position); torch.target.position.copy(_t); } else lagQ.copy(cam.quaternion);
  if (S.solo) cine.ember(hist.brasa, dt); else if (S.phase === 'hunt' && S.mode !== 'cine') cine.ember(S.prog[1] > 0 ? Math.max(0.08, S.prog[1]) : 0, dt); world.fogo = cine.fk || 0; world.dentroDe = S.mode === 'play' ? me.hide?.id : null; world.piso = S.mode === 'play' && me.hide ? me.hide.l * 3 : null; /* deitado embaixo da cama, os olhos ficam rente ao chão */ world.entrando = me.entra?.porta || (S.solo && hist.armarioAberto) || null; world.arromba = S.solo && (hist.morte?.puxa || hist.morte?.puxou) && !hist.morte.fim ? clamp(hist.morte.t / 0.15, 0.001, 1) : 0; world.corpoEu = S.solo && S.mode === 'play' && !me.hide && !me.entra && !me.preso && !me.deita ? me : null; world.corpos = [[cam.position.x, cam.position.y - 1.6, cam.position.z]]; if (ash.root.visible) world.corpos.push([ash.root.position.x, ash.root.position.y, ash.root.position.z]); if (S.solo) for (const a of [hist.nor, hist.cac]) if (a.on) world.corpos.push([a.x, a.y, a.z]); for (const r of S.remote.values()) if (r.p.root.visible) world.corpos.push([r.x, r.y, r.z]); world.extra = [...(loop.on ? loop.lamps : []), ...cine.lamps(), ...(S.solo && corpo?.on && corpo.rebote.cur > 0.01 ? [corpo.rebote] : []), ...(S.solo ? hist.lamps() : menu.on ? menu.luzes : []), ...reflexos.luz(cam, torch)]; world.update(dt, cam.position); if (world.fora.suja !== false) world.fora.sombra(renderer, scene); ash.root.updateMatrixWorld(true); if (S.mode !== 'cine' && !(S.scare > 0)) flash.intensity = 0; if (S.mode === 'cine' && (fx.jumpT > 0 || fx.face)) { flash.position.copy(cam.position).add(_t.set(0, 0.12, 0)); flash.intensity = fx.face || 1.6; } else if (S.mode === 'loop') { const on = loop.ash.root.visible && loop.n === 10; flash.position.copy(cam.position); flash.position.y += 0.1; flash.intensity = on ? (fx.jumpT > 0 ? 0.5 : 0.35) : 0; } else if (S.mode === 'cine') flash.intensity = 0; if (S.solo && hist.rosto > 0) { flash.position.copy(cam.position); flash.position.y += 0.12; flash.intensity = hist.rosto; }
  const eyes = S.mode === 'watch' && !(S.scare > 0); flash.distance = eyes ? 11 : 3.2; flash.decay = eyes ? 0.9 : 1.4; if (eyes) { flash.position.copy(cam.position); flash.intensity = 0.9; }

  // ar da casa: névoa, partículas e a cor de cada momento
  const vis = S.mode === 'cine' && cine.cur === 'vision', dia = !!world.morning, naVolta = S.mode === 'loop', caca = S.phase === 'hunt' || S.mode === 'watch' || (S.solo && hist.E.cap > 2), F = post.fog, lp = 1 - Math.exp(-dt * 1.5), alvo = dia ? 0.016 : naVolta ? 0.022 + loop.n * 0.0035 : vis ? 0.05 : caca ? 0.062 : S.mode === 'menu' ? 0.06 : 0.05; F.d += (alvo - F.d) * lp; post.agua = naVolta ? Math.min(1, (loop.n - 1) / 8) : 1; F.chao = H.levelOf(cam.position.y - 1.2) * 3; F.alc = !naVolta && world.vendoFora ? (H.dentro(cam.position.x, cam.position.y, cam.position.z) ? 22 : 40) : 15; F.amb = dia ? [0.03, 0.03, 0.034] : [0.004, 0.005, 0.007];
  const aP = ash.root.visible && ash.root.position, fogo = cine.fk || 0; po.update(dt, world, cam.position, { casa: !naVolta && !vis, fogo, fx: H.BOARD.x, fy: H.BOARD.y + 0.05, fz: H.BOARD.z, velas: vis ? cine.vf.filter((v) => v.visible).map((v) => v.position) : world.velas?.filter((v) => v.visible).map((v) => v.position), ash: S.solo ? null : aP && caca && S.mode !== 'cine' ? { x: aP.x, y: aP.y, z: aP.z, forte: S.ashData?.[5] === 'chase' } : null, cinza: naVolta ? loop.n / 10 : 0 });
  post.cor(S.mode === 'watch' || fx.cctvOn ? 'camera' : dia ? (S.solo ? 'sol' : 'manha') : vis ? 'visao' : naVolta ? (loop.n === 10 ? 'volta10' : 'volta') : S.mode === 'menu' ? 'menu' : caca || S.phase === 'choice' || S.phase === 'bad' ? 'caca' : 'ato1', fx.fadeV > 0.95 ? 1 : 1 - Math.exp(-dt * 2.2)); post.jump = fx.jumpT > 0 ? Math.min(1, fx.jumpT) : post.jump * Math.exp(-dt * 6);

  // sons que se repetem
  if (S.phone) { S.ringT = (S.ringT ?? 0) - dt; if (S.ringT <= 0) { S.ringT = 4; sfx('ring', H.PHONE.x, 0.8, H.PHONE.z, 1.4, { ref: 3 }); world.t = Math.ceil(world.t / 4) * 4; } }
  if (S.knock) { S.knock -= dt; if (S.knock <= 0) { S.knock = 3.4; sfx('knock', 4, 0.5, 0.5, 1.2, { ref: 2.4 }); } }
  const fear = Math.max(nearA, S.solo && hist.emCaca ? 0.8 : 0, S.chasing === S.id && S.chasing ? 0.8 : 0); if (fear > 0.15 && S.mode === 'play') { heartT -= dt; if (heartT <= 0) { heartT = 1.15 - fear * 0.62; audio.play('heart', { vol: 0.25 + fear * 0.5 }); } }

  // interação
  if (S.mode === 'play' && !S.reading) target = pickTarget(); else target = aVista = null; pontos.passa(dt, document.body.classList.contains('trailer') || document.body.classList.contains('enigma') ? null : aVista, target, me, maca, world, renderer.domElement.height); const A = $('#acao'), A2 = $('#acao2'); A.classList.toggle('on', !!target); A2.classList.toggle('on', !!target?.alt); { const r = noMouse(target?.id), puxa = r && !(target.id.startsWith('door:') && hist.presa(target.id.slice(5))); A.classList.toggle('rato', r || noClique(target?.id)); A.classList.toggle('puxa', puxa); if (puxa && !hist.E.f.rato && !hist.emCaca) { hist.E.f.rato = 1; dicaEm = performance.now() / 1000; warn('Segure o clique e puxe. Quanto mais você puxa, mais abre.', 7); } } const ja = target?.id === 'susto' || target?.id === 'espelho'; A.classList.toggle('susto', ja); if (ja && !sustoOn) audio.play('heart', { vol: 0.8 }); sustoOn = ja; { const q = S.solo && sustoOn ? (target.id === 'espelho' ? hist.prazoReagir : hist.relogio) : null; A.classList.toggle('prazo', q !== null); if (q !== null) A.style.setProperty('--k', q.toFixed(4)); A.classList.toggle('acaba', q !== null && q < 0.34); } if (target) { A.lastElementChild.textContent = tr(target.label); A.firstElementChild.hidden = !!target.mute; if (target.alt) A2.lastElementChild.textContent = tr(target.alt.label); }
  let h = null; if (target?.hold && keys.has('KeyE')) h = target.id; else if (target?.alt && keys.has('KeyQ')) h = target.alt.id; if (S.mode === 'play' || holding) setHold(h); const pr = S.prog, v = !holding ? 0 : S.solo ? hist.prog : holding === 'force' ? pr[0] : holding === 'burn' ? pr[1] : holding === 'save' ? pr[2] : pr[3]; $('#barra').classList.toggle('on', !!holding); $('#barra i').style.width = v * 100 + '%';
  $('#folego').classList.toggle('on', me.stamina < 0.98 && S.mode === 'play'); $('#folego i').style.width = me.stamina * 100 + '%'; folego.passa(dt, me, audio, S.mode === 'play' && me.status !== 'caught' && (!S.solo || (hist.on && !hist.morte)), S.solo ? hist.emCaca : S.chasing === S.id, me.status === 'hidden');
  if (sayT > 0) { sayT -= dt; if (sayT <= 0) $('#legenda').textContent = ''; } if (warnT > 0) { warnT -= dt; if (warnT <= 0) $('#aviso').classList.remove('on'); }

  // efeitos
  fx.fadeV += clamp(fx.fadeTarget - fx.fadeV, -fx.fadeSp * dt, fx.fadeSp * dt); fx.whiteV = Math.max(0, fx.whiteV - fx.whiteSp * dt); fx.dist *= Math.exp(-dt * 3.2); fx.jumpT = Math.max(0, fx.jumpT - dt); if (fx.shakeV > 0.01 && parada) fx.shakeV *= Math.exp(-dt * 4); else if (fx.shakeV > 0.01) { const s = fx.shakeV * 0.03; cam.position.x += (Math.random() - 0.5) * s; cam.position.y += (Math.random() - 0.5) * s; cam.rotation.z += (Math.random() - 0.5) * s * 1.2; fx.shakeV *= Math.exp(-dt * 4); }
  // sem lanterna a casa afunda no escuro: sobram as lâmpadas acesas, a lua nas janelas e os contornos, quase sem cor. Quem ainda não tem a lanterna vê um pouco mais
  { let c = 0, a = 0; if (S.solo && S.mode === 'play' && !(me.light && hist.luzK > 0.1) && !me.hide && !hist.breu && !hist.morte) { a = me.preso ? 0.35 : 1; /* nas cenas, a luz já foi medida */ const p = cam.position; for (const l of [...world.lamps, ...world.extra]) { if (l.cur < 0.02 || l.moon || Math.abs(l.y - p.y) > 2.6) continue; const b = l.box; if (p.x < b[0] - 0.4 || p.x > b[3] + 0.4 || p.z < b[2] - 0.4 || p.z > b[5] + 0.4) continue; const d = 1 - Math.hypot(l.x - p.x, l.z - p.z) / ((l.alc || l.r) * 1.15); if (d > 0) c += l.cur * d * d; } c = 1 - Math.min(1, c * 1.5); } vista += clamp(c - vista, -dt * 2.2, dt * 1.1); apagada += clamp(a - apagada, -dt * 2.2, dt * 1.1); noEscuro = S.solo && !hist.E.lanterna ? 0.3 : 1; U.uAmb.value.setRGB(0.010, 0.012, 0.018).multiplyScalar(1 + vista * (4 - 1.7 * noEscuro)); }
  const u = post.u, w = S.mode === 'watch' || fx.cctvOn; u.fade.value = fx.fadeV; u.white.value = fx.whiteV; u.dist.value = fx.dist + nearA * nearA * 0.07; u.grain.value = 1 + nearA * 1.6 + (w ? 1.6 : 0); u.vhs.value = w ? 2.4 : 0.3 + nearA; u.desat.value = w ? 0.6 : nearA * 0.3 + vista * 0.35; olhoMagico(dt, u); { const o = S.mode === 'play' && S.solo ? hist.olhos : null; u.palp.value = o ? o.fecha : 0; u.turvo.value = o ? o.turva : 0; } u.vig.value = 1 + nearA * 0.25 + (me.status === 'hidden' ? 0.5 : 0); u.red.value = S.mode === 'watch' && S.ashData ? 0.22 : 0; u.exp.value = w ? 2.3 : me.status === 'hidden' && S.mode === 'play' ? 2.3 : 1.55 + vista * (0.5 - (hist.fora ? 1.1 : 0.75) * noEscuro) - (1 - vista) * apagada * noEscuro * 0.58;
  cam.updateMatrixWorld(true); cam.getWorldDirection(_f); audio.listen(cam.position, _f, dt);
  sendT -= dt; if (sendT <= 0 && S.id && playing) { sendT = 0.05; const r3 = (n) => Math.round(n * 1000) / 1000; send({ t: 'p', x: r3(S.mode === 'loop' ? 5 : me.x), y: r3(me.y), z: r3(S.mode === 'loop' ? 10 : me.z), yaw: r3(me.yaw), pitch: r3(me.pitch), f: (me.light ? 1 : 0) | (me.crouch ? 2 : 0) | (me.run ? 4 : 0) | (me.moving ? 8 : 0) }); }
}
// olho mágico: a casa escurece quando o rosto encosta na porta e a imagem da lente abre do preto, já parada. Lá dentro não há rastro nem tremor
let noOlho = 0; function olhoMagico(dt, u) {
  const h = S.mode === 'play' && me.hide?.olho, e = me.entra, chega = h && e, dentro = h && !e ? 1 : 0; if (dentro !== noOlho) { noOlho = dentro; u.breu.value = 1; cine.fov(dentro ? 96 : 74); }
  const alvo = chega ? clamp((e.t / e.dura - 0.2) / 0.28, 0, 1) : 0; /* já é noite quando a câmera passa pela porta */ u.breu.value = chega ? Math.max(u.breu.value, alvo) : Math.max(0, u.breu.value - dt * (dentro ? 3.2 : 4.5)); u.olho.value = dentro; if (dentro) { u.dist.value = 0; u.vhs.value = 0; } post.blurOn = cfg.mov && !dentro && u.breu.value < 0.05;
}
let last = performance.now(), slow = 0, seen = 0, folga = 0, espera = 10, subiu = false;
function adapt(ms) {
  if (S.mode === 'menu' || document.hidden || ms > 250 || !cfg.auto) return; slow += ms; if (++seen < 60) return; const m = slow / seen; slow = seen = 0;
  if (m > 20.5) { if (subiu && folga < 6) espera = Math.min(80, espera * 1.6); subiu = false; folga = 0; if (esc > 0.65) { esc = Math.max(0.6, esc - (m > 30 ? 0.2 : 0.1)); size(); } else if (m > 26 && cfg.qual !== 'baixa' && !store.get('qual', null)) { cfg.qual = cfg.qual === 'alta' ? 'media' : 'baixa'; $('#qual').value = cfg.qual; esc = 0.9; size(); } } else if (m < 17.6 && esc < 1 && ++folga > espera) { folga = 0; subiu = true; esc = Math.min(1, esc + 0.1); size(); }
}
function frame(t) { requestAnimationFrame(frame); if (S.solo && (hist.bolsa.aberto || !$('#pausa').hidden)) { if (!$('#pausa').hidden) hist.pausada(t); last = t; post.render(scene, cam, t / 1000, 0.016); return; } const dt = Math.min(0.05, Math.max(0.001, (t - last) / 1000)); adapt(t - last); last = t; step(dt); post.render(scene, cam, t / 1000, dt); }
// compila os materiais antes de mostrar a tela
await prontas(); await pinturas(); await rostos();
step(0.016); ash.root.visible = true; await compila();
post.render(scene, cam, 0);
requestAnimationFrame(frame);
$('#carrega').classList.add('fim'); setTimeout(() => $('#carrega').remove(), 900);
if (new URLSearchParams(location.search).has('trailer')) (await import('./trailer.js')).assiste({ hist, menu, sair: leave });

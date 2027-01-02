// Sons: tocar, posicionar no espaço, abafar pelas paredes e ecoar conforme o cômodo.
const BASE = 'ofego amb_dark amb_house amb_loop breath call chase click clock creak1 creak2 creak3 d_gone d_here d_name door_burst door_close door_locked door_open door_slam fall fire giggle1 giggle2 giggle3 glitch heart ignite jumpscare jumpscare2 jumpscare3 jumpscare4 jumpscare5 jumpscare6 jumpscare7 boo key kid_steps knock laugh laugh_demon morning musicbox paper pickup power ring scrape scream sob static sting1 sting2 sting3 sting4 tile1 tile2 tile3 v_attic v_isyou vanish vis_v1 vis_v2 vis_v3 vis_v4 vis_v5 vis_v6 w_behind w_closer w_dontlook w_found w_lookat w_name w_play w_thanks w_watch w_wesee whispers wind wood1 wood2 wood3 wood4 wood5 wood6 wood7 grass1 grass2 grass3 grass4 conc1 conc2 conc3 conc4 menu'.split(' ');
const HIST = 'assobio tesoura lant_liga lant_desliga luz_liga luz_desliga par_parede par_ethan caca_trilha caca_grito1 caca_grito2 caca_grito3 acende agua apaga arfada arm_abre arm_fecha batida1 batida2 boca corridinha estoura grave registro vidraca cachorro calma chamando chave_abre chave_gira chave_poe chaves cima1 cima2 cima3 cima4 cima5 cima6 cima7 cima8 corrente corta coruja crava destranca disca duto1 duto2 duto3 duto4 duto5 duto6 empurrao escova facada fornalha festa_t festa_f galho morde gargalhada gav_abre gav_bate gav_fecha gav_fim gaveta geladeira grade impacto interfere linha louca mensagem noite ocupado palma1 palma2 panelas pano pianada piano pisao1 pisao2 pisao3 pisao4 pisao5 por_abre1 por_abre2 por_fecha1 por_fecha2 por_range1 por_range2 por_trinco portao puxafaca ri1 ri2 ri3 riscafaca risada1 risada2 risada_t risobaixo sobe susto1 susto2 susto3 susto4 susto5 teclado tensao tom0 tom1 tom9 flash sino buzina toque tranca_calma1 tranca_calma2 tranca_calma3 tranca_pressa1 tranca_pressa2 tranca_pressa3 treme trovao tvalta vibra vidro zumbido'.split(' ');
// eco de cada tipo de lugar: duração, brilho e quanto volta
const ECOS = { quarto: [0.4, 3200, 0.2], duro: [0.95, 7000, 0.36], corredor: [0.8, 4200, 0.28], porao: [2.0, 2300, 0.46], sotao: [0.7, 2800, 0.24], fora: [1.5, 1300, 0.05], longo: [4.2, 4200, 1] };
// volumes separados: vozes, música e ambiente, e todo o resto (efeitos e sustos). As vozes se reconhecem pelo começo do nome
const AMB = new Set('amb_dark amb_house amb_loop calma cachorro caca_trilha chase clock coruja fire fornalha geladeira menu morning musicbox noite static tensao trovao whispers wind zumbido'.split(' '));
const grupoDe = (n) => (/^(f|d|w|v|vis)_/.test(n) || n === 'call' ? 'voz' : AMB.has(n) || /^tr_(?!grito)/.test(n) ? 'amb' : 'ef');
// o que se ouve ao mexer em cada controle: som, volume no jogo e quanto dura
const PROVA = { geral: ['batida1', 0.9, 1.6], ef: ['sting1', 0.9, 2.2], voz: ['f_n1a', 1.2, 3.2], amb: ['amb_house', 0.8, 2.4] };
// sustos: saem por um caminho só deles, por fora do limitador que segura o resto da casa, já no máximo que a saída aguenta.
// O número iguala o volume de cada arquivo. Enquanto o susto bate, todo o resto baixa para a pancada aparecer inteira
// volume geral dos sustos. Fica depois do saturador, senão abaixar a entrada quase não muda o que se ouve
const SUSTO = 0.7;
const FORTE = { jumpscare: 2.4, jumpscare2: 3.4, jumpscare3: 3, jumpscare4: 3.8, jumpscare5: 3.4, jumpscare6: 3.2, jumpscare7: 3.4, boo: 3.4, scream: 2.5, impacto: 3, sting1: 9, sting2: 6, sting3: 4.4, sting4: 4.4, gargalhada: 3, risada1: 3, risada2: 3, facada: 2.4, estoura: 3, tr_grito1: 2.3, tr_grito2: 2.5, grave: 2.6, vidraca: 3.2 };
const CASA = 0.66; // volume de tudo o que não é susto. A distância entre os dois é o que dá o pulo
const satura = (x) => { const s = x.createWaveShaper(), c = new Float32Array(4097); for (let i = 0; i < 4097; i++) c[i] = Math.tanh(((i - 2048) / 2048) * 6) * 0.98; s.curve = c; s.oversample = '2x'; return s; };
const limite = (x) => { const c = x.createDynamicsCompressor(); c.threshold.value = -9; c.ratio.value = 7; c.connect(x.destination); return c; };

export class Sound {
  constructor() { this.buf = {}; this.loops = {}; this.vol = 0.8; this.vg = { ef: 1, voz: 1, amb: 1 }; this.vivos = new Set(); this.oclusao = null; this.eco = ''; this.ot = 0; }
  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const x = (this.ctx = new A()); this.master = x.createGain(); this.master.gain.value = this.vol; this.duck = x.createGain(); this.cala = x.createGain(); this.cala.gain.value = CASA; this.duck.connect(this.cala); this.cala.connect(this.master); this.firme = x.createGain(); this.firme.gain.value = CASA * this.vg.amb; this.firme.connect(this.master); /* música que segue inteira durante um susto */ this.master.connect(limite(x)); this.forte = x.createGain(); this.forte.gain.value = this.vg.ef / 6; this.alto = x.createGain(); this.alto.gain.value = SUSTO * Math.sqrt(this.vol); this.forte.connect(satura(x)).connect(this.alto); this.alto.connect(x.destination);
    this.molhado = x.createGain(); this.salas = [0, 1].map(() => { const v = x.createConvolver(), g = x.createGain(); v.normalize = true; g.gain.value = 0; this.molhado.connect(v); v.connect(g); g.connect(this.duck); return { v, g }; }); this.vez = 0; this.ir = {}; this.lugar('quarto');
    this.cauda = x.createGain(); this.cauda.gain.value = CASA * 2.6; this.cauda.connect(this.master); /* eco longo, de salão vazio: não baixa com a pancada, senão a risada some no meio */
    this.gr = {}; for (const k in this.vg) { const seco = x.createGain(), eco = x.createGain(); seco.gain.value = eco.gain.value = this.vg[k]; seco.connect(this.duck); eco.connect(this.molhado); this.gr[k] = { seco, eco }; }
    this.ready = this.carrega(BASE);
  }
  // de 16 em 16, para não afogar a conexão. Se a internet falha no meio, tenta de novo; som que não existe fica mudo
  carrega(l) {
    const fila = [...l], pega = async (n, vez = 1) => { if (this.buf[n]) return; try { const r = await fetch(`audio/${n}.mp3`); if (r.status === 404) return; if (!r.ok) throw new Error(r.status); this.buf[n] = await this.ctx.decodeAudioData(await r.arrayBuffer()); } catch (e) { if (vez > 3) { console.warn('som', n, e.message); return; } await new Promise((ok) => { setTimeout(ok, 500 * vez); }); await pega(n, vez + 1); } };
    return Promise.all(Array.from({ length: 16 }, async () => { while (fila.length) await pega(fila.shift()); }));
  }
  historia(falas) { return (this.rh ||= this.carrega([...HIST, ...falas])); }
  // segundo em que a voz acaba de verdade: serve para arquivos com eco no fim e para gravações cruas
  fim(n) {
    const b = this.buf[n]; if (!b) return 0; if (b.fimVoz) return b.fimVoz; const d = b.getChannelData(0), w = Math.round(b.sampleRate * 0.03), N = Math.floor(d.length / w), e = []; let m = 0; for (let i = 0; i < N; i++) { let s = 0; for (let j = i * w; j < (i + 1) * w; j++) s += d[j] * d[j]; e.push((s = Math.sqrt(s / w))); if (s > m) m = s; }
    let k = N - 1; while (k > 0 && e[k] < m * 0.09) k--; return (b.fimVoz = ((k + 1) * w) / b.sampleRate);
  }
  setVolume(v) { this.vol = v; if (this.master) { this.master.gain.value = v; this.alto.gain.value = SUSTO * Math.sqrt(v); } }
  // antes de um susto a casa some aos poucos; no susto ela fica lá embaixo e volta devagar
  some(k = 0.1, seg = 0.4) { if (this.ctx) { const g = this.cala.gain, t = this.ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(k * CASA, t, seg / 3); g.setTargetAtTime(CASA, t + seg + 3, 0.8); } }
  pancada(t, dura, k) { const g = this.cala.gain; g.cancelScheduledValues(t); g.setTargetAtTime(CASA * (1 - 0.8 * Math.min(1, k)), t, 0.012); g.setTargetAtTime(CASA, t + Math.min(1.15, Math.max(0.4, dura * 0.45)), 0.35); }
  // a música e o ambiente baixam enquanto alguém fala (usado no trailer)
  abaixa(seg, k = 0.42) { const g = this.gr?.amb, v = this.vg.amb, t = this.ctx.currentTime; for (const p of g ? [g.seco.gain, g.eco.gain] : []) { p.cancelScheduledValues(t); p.setTargetAtTime(v * k, t, 0.05); p.setTargetAtTime(v, t + seg, 0.22); } }
  setGrupo(k, v) { this.vg[k] = v; if (k === 'ef' && this.forte) this.forte.gain.value = v / 6; if (k === 'amb' && this.firme) this.firme.gain.value = CASA * v; const g = this.gr?.[k]; if (g) g.seco.gain.value = g.eco.gain.value = v; }
  // exemplo no volume escolhido. Tem saída própria porque na pausa a casa inteira está em silêncio
  async prova(k) {
    if (!this.ctx) this.start(); if (!this.ctx || (k === 'amb' && this.ctx.state === 'running')) return; const [n, vol, seg] = PROVA[k], vez = (this.pv = (this.pv || 0) + 1); await this.carrega([n]); if (vez !== this.pv || !this.buf[n]) return;
    const x = (this.px ||= new this.ctx.constructor()); x.resume(); this.ps?.stop(); const s = (this.ps = x.createBufferSource()), g = x.createGain(), t = x.currentTime, v = vol * this.vol * this.vg[grupoDe(n)]; s.buffer = this.buf[n]; g.gain.setValueAtTime(v, t); g.gain.setValueAtTime(v, t + seg - 0.5); g.gain.linearRampToValueAtTime(0, t + seg); s.connect(g); g.connect(this.pl ||= limite(x)); s.start(t); s.stop(t + seg);
  }
  // um sussurro com o jogo parado: bem baixo, perto do ouvido e com um eco longo atrás. gravada: a fala já foi sussurrada no estúdio. Devolve quanto dura
  sussurra(n, gravada) {
    const b = this.buf[n]; if (!b || this.ps) return 0; const x = (this.px ||= new this.ctx.constructor()); x.resume(); const s = x.createBufferSource(), g = x.createGain(), f = x.createBiquadFilter(), e = x.createConvolver(), w = x.createGain(), o = x.createStereoPanner?.(), t = x.currentTime, d = this.fim(n); s.buffer = b; g.gain.value = (gravada ? 0.5 : 0.3) * this.vol * this.vg.voz; f.type = 'lowpass'; f.frequency.value = gravada ? 9000 : 2600; f.Q.value = 0.3; e.buffer = this.impulso('longo'); w.gain.value = gravada ? 0.5 : 0.9; if (o) o.pan.value = Math.random() < 0.5 ? -0.55 : 0.55;
    s.connect(f); f.connect(g); const fim = (this.pl ||= limite(x)); if (o) { g.connect(o); o.connect(fim); } else g.connect(fim); g.connect(e); e.connect(w); w.connect(fim); s.start(t); this.sz = { s, g, x }; return d;
  }
  calaSussurro() { const q = this.sz; this.sz = null; if (q) { q.g.gain.setTargetAtTime(0, q.x.currentTime, 0.08); q.s.stop(q.x.currentTime + 0.4); } }
  calaProva() { this.pv = (this.pv || 0) + 1; this.ps?.stop(); this.ps = null; }
  impulso(k) {
    if (this.ir[k]) return this.ir[k]; const [d, hz] = ECOS[k], x = this.ctx, n = Math.floor(d * x.sampleRate), b = x.createBuffer(2, n, x.sampleRate);
    for (let c = 0; c < 2; c++) { const a = b.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const t = i / n, q = 1 - Math.exp((-2 * Math.PI * hz * (1 - 0.7 * t)) / x.sampleRate); y += ((Math.random() * 2 - 1) * Math.exp(-t * 5.5) - y) * q; a[i] = i < 90 ? 0 : y; } for (let r = 0; r < 7; r++) { const i = Math.floor((0.006 + r * r * 0.0016 + Math.random() * 0.004) * x.sampleRate); if (i < n) a[i] += (0.5 - r * 0.06) * (Math.random() < 0.5 ? -1 : 1); } }
    return (this.ir[k] = b);
  }
  // muda o eco quando se entra em outro tipo de cômodo
  lugar(k) { if (!this.ctx || k === this.eco) return; this.eco = k; const t = this.ctx.currentTime, a = this.salas[this.vez], b = this.salas[(this.vez ^= 1)]; b.v.buffer = this.impulso(k); a.g.gain.setTargetAtTime(0, t, 0.12); b.g.gain.setTargetAtTime(ECOS[k][2] * 3, t, 0.12); }
  // o aparelho colado na orelha: só o meio da voz, um pouco rachada no alto-falante pequeno, e de um lado só da cabeça
  fone(out) {
    const x = this.ctx; this.racha ||= Float32Array.from({ length: 1025 }, (_, i) => Math.tanh(2.6 * (i / 512 - 1)) / Math.tanh(2.6)); for (const [t, hz, Q, k] of [['highpass', 430, 0.8], ['highpass', 430, 0.7], ['peaking', 1900, 0.9, 6], ['lowpass', 2900, 0.9], ['lowpass', 3300, 0.7]]) { const q = x.createBiquadFilter(); q.type = t; q.frequency.value = hz; q.Q.value = Q; if (k) q.gain.value = k; out.connect(q); out = q; }
    const s = x.createWaveShaper(), g = x.createGain(), p = x.createStereoPanner?.(); s.curve = this.racha; g.gain.value = 0.62; out.connect(s).connect(g); if (!p) return g; p.pan.value = 0.62; return g.connect(p);
  }
  // cru: o arquivo exatamente como foi gravado (os dois canais, sem lugar no espaço, sem eco, sem filtro e sem baixar quando alguém fala). de: segundo onde começa
  play(n, o = {}) {
    if (!this.ctx) return null;
    if (!this.buf[n]) { if (o.loop && this.ready) { const h = { dead: false, stop() { h.dead = true; h.r?.stop(...arguments); }, move() {}, vol(v, t) { o.vol = v; h.r?.vol(v, t); } }; Promise.all([this.ready, this.rh]).then(() => { if (!h.dead && this.buf[n]) h.r = this.play(n, o); }); return h; } return null; }
    const x = this.ctx, G = this.gr[grupoDe(n)], t = x.currentTime + (o.delay || 0), s = x.createBufferSource(), g = x.createGain(), F = FORTE[n]; if (F) { if ((o.vol ?? 1) > 0.45 && /^(jumpscare|boo|scream|sting|tr_grito)/.test(n)) this.assustou = true; /* historia.js conta o tempo de respirar a partir daqui */ o = { ...o, vol: (o.vol ?? 1) * F }; if (!o.fade && o.vol / F > 0.45) this.pancada(t, this.buf[n].duration, o.vol / F); if (n.startsWith('jumpscare')) this.play('impacto', { vol: 0.75 * (o.vol / F), delay: o.delay }); } /* a batida grave por baixo do grito */ s.buffer = this.buf[n]; s.loop = !!o.loop; s.playbackRate.value = o.rate || 1; g.gain.value = o.fade ? 0 : o.vol ?? 1; if (o.fade) g.gain.linearRampToValueAtTime(o.vol ?? 1, t + o.fade); s.connect(g); let out = g, p, f, voz;
    if (o.tel) for (const [t, hz] of [['highpass', 320], ['lowpass', 3300]]) { const q = x.createBiquadFilter(); q.type = t; q.frequency.value = hz; out.connect(q); out = q; } // voz de telefone
    if (o.orelha) out = this.fone(out);
    if (o.pos || o.muf) { f = x.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 0.3; f.frequency.value = o.muf || 20000; out.connect(f); out = f; }
    if (o.pos) {
      p = x.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = o.ref || 1.6; p.rolloffFactor = o.roll || 1.3; const og = x.createGain(), w = x.createGain(); out.connect(og); og.connect(p); og.connect(w); w.connect(G.eco); out = p;
      voz = { q: { x: o.pos.x, y: o.pos.y, z: o.pos.z }, p, f, og, w, ref: o.ref || 1.6, muf: o.muf || 20000, livre: o.livre }; this.situa(voz, 0); this.vivos.add(voz); s.onended = () => { this.vivos.delete(voz); p.disconnect(); w.disconnect(); };
    } else if (o.eco) { const w = x.createGain(); w.gain.value = o.eco; out.connect(w); w.connect(G.eco); }
    if (o.cauda) { if (!this.longo) { this.longo = x.createConvolver(); this.longo.buffer = this.impulso('longo'); this.longo.connect(this.cauda); } const w = x.createGain(); w.gain.value = o.cauda * (F ? 0.4 : 1); g.connect(w); w.connect(this.longo); }
    if (o.cru) g.gain.value *= this.vg.ef; out.connect(F ? this.forte : o.cru ? this.master : o.firme ? this.firme : G.seco); s.start(t, o.de || 0);
    return { src: s, dur: s.buffer.duration, stop(d = 0.2) { try { g.gain.cancelScheduledValues(x.currentTime); g.gain.setTargetAtTime(0, x.currentTime, d / 3 + 0.001); s.stop(x.currentTime + d * 1.6 + 0.02); } catch { /* já parou */ } }, move(q) { if (voz) { voz.q.x = q.x; voz.q.y = q.y; voz.q.z = q.z; } }, muf(hz) { if (voz) voz.muf = hz; }, vol(v, d = 0.3) { g.gain.cancelScheduledValues(x.currentTime); g.gain.setTargetAtTime(v, x.currentTime, d / 3); }, rate(v) { s.playbackRate.setTargetAtTime(v, x.currentTime, 0.5); } };
  }
  // paredes, portas e andares entre a fonte e o ouvido; o som que passa por uma porta parece vir da porta
  situa(v, d) {
    const t = this.ctx.currentTime, o = this.oclusao && !v.livre ? this.oclusao(v.q) : null, P = o?.em || v.q, set = (a, k) => (d ? a.setTargetAtTime(k, t, d) : a.setValueAtTime(k, t)); set(v.p.positionX, P.x); set(v.p.positionY, P.y); set(v.p.positionZ, P.z);
    set(v.f.frequency, Math.min(v.muf, o?.hz || 20000)); set(v.og.gain, o?.g ?? 1); const D = this.ouvido ? Math.hypot(P.x - this.ouvido.x, P.y - this.ouvido.y, P.z - this.ouvido.z) : 1; set(v.w.gain, 0.34 * Math.min(1, v.ref / Math.max(v.ref, D * 0.55)));
  }
  // laços com nome: chamar de novo só muda o volume
  loop(k, n, vol, o = {}) { const l = this.loops[k]; if (l && l.n === n) { if (l.v !== vol) { l.h?.vol(vol, o.fade || 1.5); l.v = vol; } return l.h; } if (l) l.h?.stop(o.fade || 1.5); const h = this.play(n, { loop: 1, vol, fade: o.fade || 1.5, ...o }); this.loops[k] = { n, h, v: vol }; return h; }
  end(k, d = 1.2) { const l = this.loops[k]; if (l) { l.h?.stop(d); delete this.loops[k]; } }
  endAll(d = 0.8) { for (const k of Object.keys(this.loops)) this.end(k, d); }
  dip(v, t = 0.3) { if (this.ctx) { this.duck.gain.cancelScheduledValues(this.ctx.currentTime); this.duck.gain.setTargetAtTime(v, this.ctx.currentTime, t / 3); } }
  listen(c, f, dt = 0.016) {
    if (!this.ctx) return; const l = this.ctx.listener; this.ouvido = { x: c.x, y: c.y, z: c.z }; if (l.positionX) { l.positionX.value = c.x; l.positionY.value = c.y; l.positionZ.value = c.z; l.forwardX.value = f.x; l.forwardY.value = f.y; l.forwardZ.value = f.z; } else { l.setPosition(c.x, c.y, c.z); l.setOrientation(f.x, f.y, f.z, 0, 1, 0); }
    if ((this.ot -= dt) <= 0) { this.ot = 0.1; for (const v of this.vivos) this.situa(v, 0.06); }
  }
}

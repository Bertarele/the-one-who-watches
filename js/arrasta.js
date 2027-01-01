// Abrir e fechar com o mouse: portas da casa, gavetas e armários de guardar coisas. Segura o botão, arrasta e a folha acompanha.
// Um clique rápido abre ou fecha de uma vez. Devagar quase não faz barulho; batendo, a casa inteira escuta.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const CLIQUE = 0.3, SUSTO = 0.16, TREMIDA = 9; // segundos e pontos do mouse: abaixo disso foi um clique. Até SUSTO vale mesmo com a mão tremida
const CURSO = { porta: 290, armario: 230, gaveta: 170 }; // quantos pontos do mouse levam de fechada a toda aberta
const um = (l) => l[Math.floor(Math.random() * l.length)], LONGE = 1.95, FRESTA = 0.1; // até onde o braço alcança; quanto a porta cede ao ser destrancada

export class Arrasto {
  // api: ouve(x, y, z, raio), sfx(nome, x, y, z, volume, opções), usa(id)
  constructor(world, api) { this.world = world; this.api = api; this.q = null; this.embalo = new Map(); }
  get prende() { return !!this.q; }
  zera() { this.cala(this.q); for (const e of this.embalo.values()) this.cala(e); this.q = null; this.embalo.clear(); }

  // o que se abre, com a posição (0 fechada, 1 toda aberta), a direção em que a beirada anda e onde a mão seguraria
  peca(id) {
    const { world } = this, nome = id.slice(id.indexOf(':') + 1);
    if (id.startsWith('gav:')) {
      const G = world.gavetas, p = G.p[nome]; if (!p) return null; const v = world.g.position.clone(), c = p.gav ? [p.n.x, p.n.z] : [p.lado * -0.93 * p.lat.x + p.n.x, p.lado * -0.93 * p.lat.z + p.n.z];
      return { id, p, tipo: p.gav ? 'gaveta' : 'armario', r: p.k, c, onde: () => G.punho(p, 0, v), poe: (r) => { p.alvo = r; G.poe(p, r); }, fim: (r) => { p.alvo = r; G.poe(p, r); } };
    }
    const P = world.doors[nome]; if (!P || P.espera > 1) return null; const d = P.d, v = world.g.position.clone(), o = P.o.position;
    return { id, P, tipo: 'porta', r: P.mao ?? clamp((P.o.rotation.y - P.a0) / (P.a1 - P.a0), 0, 1), get c() { return [Math.cos(P.a1) - Math.cos(P.a0), Math.sin(P.a0) - Math.sin(P.a1)]; }, onde: () => { const a = P.o.rotation.y; return v.set(o.x + Math.cos(a) * (d.w - 0.1), d.y + 1, o.z - Math.sin(a) * (d.w - 0.1)); }, poe: (r) => world.puxa(P, r), fim: (r) => world.larga(P, r) };
  }

  pega(id, me) {
    const k = this.peca(id); if (!k || this.q) return false; const { P } = k; if (P && k.r < 0.02 && !P.open) this.world.gira(P, me); const e = this.embalo.get(id); if (e) { this.cala(e); this.embalo.delete(id); }
    // para onde a beirada anda, visto da câmera: para a direita e para a frente. Arrastar de lado ou para cima serve quase igual
    const [cx, cz] = k.c, s = Math.sin(me.yaw), c = Math.cos(me.yaw), lado = cx * c - cz * s, frente = -cx * s - cz * c, m = Math.max(Math.abs(lado), Math.abs(frente)) || 1, peso = (w) => (Math.abs(w) < 0.15 ? w : Math.sign(w) * Math.max(0.8, Math.abs(w)));
    this.q = { ...k, lado: peso(lado / m), frente: peso(frente / m), t: 0, mov: 0, alvo: k.r, v: 0, para: 0 }; return true;
  }
  move(dx, dy, sens = 1) { const q = this.q; q.mov += Math.abs(dx) + Math.abs(dy); if (q.mov < TREMIDA && !q.foi) return; q.foi = 1; q.alvo = clamp(q.alvo + ((dx * q.lado - dy * q.frente) * sens) / CURSO[q.tipo], 0, 1); }
  // soltou o botão. corta: a cena tirou a mão dele dali
  solta(corta) {
    const q = this.q; if (!q) return; this.q = null; if (!corta && ((q.t < CLIQUE && !q.foi) || (q.t < SUSTO && q.mov < 60))) { this.cala(q); this.api.usa(q.id); return; }
    if (!q.foi) return; if (q.p && q.r > 0.6) q.puxa = 1; else if (q.r < 0.06) q.puxa = 0; /* gaveta quase aberta termina de abrir; o que ficou a um dedo de fechar, fecha */ if (corta) q.v = 0; this.embalo.set(q.id, q);
  }
  // a porta que acabou de ser destrancada cede um palmo e espera
  fresta(id) { const k = this.peca('door:' + id); if (!k || k.r > 0.02) return; this.embalo.set(k.id, { ...k, v: 0.75, foi: 1, ate: FRESTA, mudo: 1 }); }

  // ok: as mãos dele estão livres
  update(dt, me, ok) {
    const q = this.q; if (q) {
      q.t += dt; const h = q.onde(); if (!ok || Math.hypot(h.x - me.x, h.z - me.z) > LONGE || Math.abs(h.y - me.y - 1.2) > 1.9) this.solta(1);
      else if (q.foi) { const r = q.r + (q.alvo - q.r) * (1 - Math.exp(-dt * 18)); q.v += ((r - q.r) / Math.max(dt, 1e-3) - q.v) * (1 - Math.exp(-dt * 22)); this.anda(q, r, dt); }
    }
    for (const [id, e] of this.embalo) {
      if (e.P ? e.P.mao === undefined && e.r > 0 && e.r < 1 : Math.abs(e.p.k - e.r) > 0.02) { this.cala(e); this.embalo.delete(id); continue; } // outra pessoa mexeu nela
      if (e.puxa !== undefined) e.v += ((e.puxa ? 2.6 : -1.1) - e.v) * (1 - Math.exp(-dt * 9)); else e.v *= Math.exp(-dt * 4.6); let r = e.r + e.v * dt; if (e.ate && r >= e.ate) { r = e.ate; e.v = 0; } this.anda(e, clamp(r, 0, 1), dt);
      if (Math.abs(e.v) < 0.05 || e.r <= 0 || e.r >= 1) { this.cala(e, 0.25); this.embalo.delete(id); }
    }
  }
  anda(q, r, dt) {
    const { api } = this, r0 = q.r, v = q.v; if (r < 0.001) r = 0; else if (r > 0.995) r = 1; q.r = r; const { x, y, z } = q.onde();
    if (!r0 && r > 0) { if (q.P) this.world.abreCaminho(q.P); if (!q.mudo) this.som(q, 1, v); }
    if (r <= 0 || r >= 1) { if (r0 !== r) q.fim(r); } else q.poe(r);
    const V = Math.abs(v); if (!r && r0 > 0) { // encostou no batente
      this.cala(q, 0.05); const f = clamp(V / 3, 0, 1), o = { ref: 2, livre: 1 }, bateu = q.P && V > 3.4; if (q.P) api.sfx(um(['por_fecha1', 'por_fecha2']), x, y, z, 0.22 + 0.95 * f, { ...o, rate: 1.06 - 0.12 * f }); else if (q.tipo === 'armario') api.sfx('arm_fecha', x, y, z, 0.35 + 0.6 * f, { ...o, rate: 0.96 + Math.random() * 0.08 }); else api.sfx('gav_bate', x, y, z, 0.3 + 0.7 * f, { ...o, rate: 0.96 + Math.random() * 0.08 }); api.ouve(x, y, z, bateu ? 9 : 1 + 4 * f);
    } else if (r >= 1 && r0 < 1 && V > (q.p?.gav ? 0.5 : 2.2)) { const g = q.p?.gav; api.sfx(g ? 'gav_fim' : 'click', x, y, z, g ? 0.25 + 0.2 * Math.min(V, 3) : 0.5, { ref: 2, livre: 1, rate: g ? 1 : 0.5 }); this.cala(q, g ? 0.05 : 0.3); }
    // o rangido acompanha: some quando a folha para e volta quando ela anda de novo
    q.para = V < 0.1 ? (q.para || 0) + dt : 0; if (q.som && q.para > 0.1) this.cala(q, 0.18); q.desde = (q.desde || 0) + dt; if (q.som && q.tipo === 'gaveta') { q.som.vol?.(0.25 + 0.3 * Math.min(V, 3), 0.1); if (q.desde > 0.95) this.cala(q, 0.15); } else if (q.som && q.P && q.desde > 0.95) q.som = null; if (!q.som && !q.mudo && q.tipo !== 'armario' && V > 0.16 && r > 0.03 && r < 0.97 && q.desde > 0.5) this.som(q, 0, v);
  }
  som(q, abre, v) {
    this.cala(q, 0.1); q.desde = 0; const { x, y, z } = q.onde(), V = clamp(Math.abs(v), 0, 3), o = { ref: 2, livre: 1 }; this.api.ouve(x, y, z, 0.9 + 1.2 * V);
    if (q.P && abre) { this.api.sfx('por_trinco', x, y, z, 0.45 + 0.15 * V, { ...o, rate: 0.96 + Math.random() * 0.08 }); q.desde = 0.25; /* o trinco solta e logo a folha range */ } else if (q.P) q.som = this.api.sfx(um(['por_range1', 'por_range2']), x, y, z, 0.3 + 0.28 * V, { ...o, rate: 0.72 + 0.2 * V + Math.random() * 0.1 });
    else if (q.tipo === 'armario') this.api.sfx('arm_abre', x, y, z, 0.45 + 0.15 * V, { ...o, rate: 0.95 + Math.random() * 0.1 }); else q.som = this.api.sfx(v < 0 ? 'gav_fecha' : 'gav_abre', x, y, z, 0.25 + 0.3 * V, { ...o, rate: 0.85 + 0.15 * V });
  }
  cala(q, s = 0.08) { q?.som?.stop?.(s); if (q) q.som = null; }
}

// O corredor que se repete dez vezes. Cada jogador vive o seu, sozinho.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { Builder } from './builder.js';
import { PROPS } from './props.js';
import { plane } from './world.js';
import { tr, comTexto } from './i18n.js';
import { mat, SCALE, escritaTex, canvasTex, simple, glow, noise, passadeira } from './materials.js';
import { quadro } from './quadros.js';
import { makeAshley } from './characters.js';

const X0 = 100, HW = 1.05, Z1 = 7, HT = 2.6;
const TABLE = { x0: X0 - 1.05, x1: X0 - 0.68, z0: 2.4, z1: 3.4 };

const _v = new THREE.Vector3();
export class Loop {
  constructor(scene, api) {
    this.api = api; this.g = new THREE.Group(); scene.add(this.g); this.g.visible = false; this.lamps = []; this.n = 0; this.on = false; this.failed = false;
    const B = new Builder(); B.zone = 'loop'; const L = X0 - HW, R = X0 + HW, q = (m, v, w, h, c, wet) => B.quad(m, v, [[0, 0], [w / SCALE[m], 0], [w / SCALE[m], h / SCALE[m]], [0, h / SCALE[m]]], c, wet), D = Z1 * 2;
    q('madeira', [[L, 0, Z1], [R, 0, Z1], [R, 0, -Z1], [L, 0, -Z1]], 2.1, D, undefined, 0.62); q('teto', [[L, HT, -Z1], [R, HT, -Z1], [R, HT, Z1], [L, HT, Z1]], 2.1, D);
    q('papelBege', [[L, 0, Z1], [L, 0, -Z1], [L, HT, -Z1], [L, HT, Z1]], D, HT); q('papelBege', [[R, 0, -Z1], [R, 0, Z1], [R, HT, Z1], [R, HT, -Z1]], D, HT); q('papelBege', [[L, 0, -Z1], [R, 0, -Z1], [R, HT, -Z1], [L, HT, -Z1]], 2.1, HT); q('papelBege', [[R, 0, Z1], [L, 0, Z1], [L, HT, Z1], [R, HT, Z1]], 2.1, HT);
    const c = '#4d3322'; for (const s of [-1, 1]) { const x = X0 + s * (HW - 0.012); B.box('movel', 0.024, 0.92, D, x, 0.46, 0, c); B.box('movel', 0.05, 0.05, D, x, 0.94, 0, c); B.box('movel', 0.035, 0.14, D, x, 0.07, 0, c); B.box('movel', 0.05, 0.07, D, x, HT - 0.035, 0, '#6a5a44'); for (let z = -Z1; z <= Z1; z += 0.42) B.box('movel', 0.014, 0.8, 0.05, X0 + s * (HW - 0.03), 0.5, z, c); }
    for (const e of [-1, 1]) for (const s of [-1, 1]) { B.box('movel', 0.1, 2.16, 0.05, X0 + s * 0.52, 1.08, e * (Z1 - 0.02), '#5a4430'); if (s > 0) B.box('movel', 1.14, 0.1, 0.05, X0, 2.13, e * (Z1 - 0.02), '#5a4430'); }
    B.base = new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(X0 - 0.87, 0, 2.9); PROPS.aparador(B, { w: 1, d: 0.32, h: 0.8 }); B.base = new THREE.Matrix4(); this.g.add(B.build());
    const rt = passadeira(11);
    const tp = plane(rt, 0.95, 11.5, { r: 1 }); tp.rotation.x = -Math.PI / 2; tp.position.set(X0, 0.012, 0); this.g.add(tp);
    this.doors = [-1, 1].map((e) => { const D2 = new Builder(); D2.box('movel', 0.94, 2.06, 0.04, 0.47, 1.03, 0, '#6b4c33'); for (const [x, y, w, h] of [[0.27, 1.5, 0.28, 0.86], [0.7, 1.5, 0.28, 0.86], [0.27, 0.55, 0.28, 0.72], [0.7, 0.55, 0.28, 0.72]]) for (const s of [-1, 1]) D2.box('movel', w, h, 0.012, x, y, s * 0.024, '#4e3726'); for (const s of [-1, 1]) D2.sph('movel', 0.03, 0.87, 1, s * 0.06, '#a8843c'); const o = new THREE.Group(); o.add(D2.build()); o.position.set(X0 - 0.47, 0, e * (Z1 - 0.03)); this.g.add(o); return o; });
    const back = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 2.06), new THREE.MeshBasicMaterial({ color: 0 })); back.position.set(X0, 1.03, -Z1 + 0.004); this.g.add(back);
    for (const [i, z] of [[0, 3.6], [1, -3.4]]) { const m = glow('#ffffff'), b = new THREE.Mesh(new THREE.SphereGeometry(0.14, 18, 9, 0, 6.3, 1.57, 1.57), m); b.position.set(X0, HT - 0.03, z); this.g.add(b); this.lamps.push({ i, x: X0, y: HT - 0.22, z, r: 7.5, c: [1, 0.66, 0.28], base: 2.3, cur: 0, m, box: [L, 0, -Z1, R, HT, Z1], ops: [] }); }
    // espelho
    const fr = new Builder(); for (const s of [-1, 1]) { fr.box('movel', 0.04, 1.36, 0.07, 0, 0, s * 0.42, '#6a5024'); fr.box('movel', 0.04, 0.07, 0.9, 0, s * 0.66, 0, '#6a5024'); } const fg = fr.build(); fg.position.set(X0 + HW - 0.02, 1.5, -1); this.g.add(fg);
    this.mirror = new Reflector(new THREE.PlaneGeometry(0.8, 1.28), { textureWidth: 640, textureHeight: 1024, color: 0x6d7270, multisample: 2 }); this.mirror.position.set(X0 + HW - 0.012, 1.5, -1); this.mirror.rotation.y = -Math.PI / 2; this.g.add(this.mirror);
    this.por = [[-3.2, 21], [0.6, 22], [5.2, 23]].map(([z, s]) => { const { g, p, a, b } = quadro(s, 0.5, 0.62); p.userData = { a, b }; g.position.set(X0 - HW + 0.002, 1.62, z); g.rotation.y = Math.PI / 2; this.g.add(g); return p; });
    // pegadas molhadas
    const ft = canvasTex(128, 256, (g) => { g.fillStyle = 'rgba(176,190,192,.62)'; g.beginPath(); g.ellipse(64, 170, 26, 52, 0, 0, 7); g.ellipse(62, 100, 34, 36, 0, 0, 7); g.fill(); for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(34 + i * 15, 52 + (i - 1) ** 2 * 3, 10 - i, 0, 7); g.fill(); } });
    this.feet = Array.from({ length: 26 }, (_, i) => { const p = plane(ft, 0.095, 0.19, { alpha: 1, r: 0.06 }); p.rotation.x = -Math.PI / 2; p.position.set(X0 + (i % 2 ? 0.13 : -0.13), 0.021, 5 - i * 0.44); p.scale.x = i % 2 ? 1 : -1; p.renderOrder = 3; this.g.add(p); return p; });
    // sangue que escorre
    const bt = canvasTex(1024, 1024, (g, w, h) => { for (let i = 0; i < 190; i++) { const x = noise(i * 0.173, 0.31, 64) * w, l = h * (0.15 + noise(i * 0.39, 0.77, 64) ** 2 * 0.95), t = 1.6 + noise(i * 0.7, 0.5, 64) * 7, q2 = g.createLinearGradient(0, 0, 0, l); q2.addColorStop(0, 'rgba(58,4,4,.98)'); q2.addColorStop(1, 'rgba(88,6,5,.95)'); g.fillStyle = q2; g.beginPath(); g.moveTo(x - t, 0); g.quadraticCurveTo(x - t * 0.3, l * 0.3, x - t * 0.32, l); g.ellipse(x, l, t * 0.42, t * 1.7, 0, Math.PI, 0, true); g.quadraticCurveTo(x + t * 0.3, l * 0.3, x + t, 0); g.fill(); } });
    this.blood = [-1, 1].map((s) => { const geo = new THREE.PlaneGeometry(10, HT - 0.05); geo.translate(0, -(HT - 0.05) / 2, 0); const p = new THREE.Mesh(geo, plane(bt, 1, 1, { alpha: 1, r: 0.12 }).material); p.position.set(X0 + s * (HW - 0.045), HT - 0.04, -1); p.rotation.y = -s * Math.PI / 2; p.renderOrder = 2; this.g.add(p); return p; });
    const pw = () => escritaTex(tr('NÃO DESVIE\nO OLHAR'), '#6a0a07', 1024, 512, 230); this.word = comTexto(plane(pw(), 1.9, 0.95, { alpha: 1, r: 0.2 }), pw); this.word.position.set(X0 - HW + 0.05, 1.62, -5.2); this.word.rotation.y = Math.PI / 2; this.word.renderOrder = 4; this.g.add(this.word);
    this.tally = Array.from({ length: 11 }, (_, n) => canvasTex(512, 128, (g) => { g.strokeStyle = 'rgba(14,9,7,.9)'; g.lineWidth = 7; g.lineCap = 'round'; for (let i = 0; i < n; i++) { const gr = Math.floor(i / 5), k = i % 5, x = 40 + gr * 210 + k * 34; g.beginPath(); if (k < 4) { g.moveTo(x, 24); g.lineTo(x + 5, 104); } else { g.moveTo(x - 150, 84); g.lineTo(x - 14, 36); } g.stroke(); } }));
    this.marks = plane(this.tally[1], 0.8, 0.2, { alpha: 1 }); this.marks.position.set(X0 + HW - 0.05, 1.45, 5.0); this.marks.rotation.y = -Math.PI / 2; this.marks.renderOrder = 2; this.g.add(this.marks);
    this.ash = makeAshley(); this.ash.root.visible = false; this.g.add(this.ash.root);
  }

  start(done) { this.on = true; this.done = done; this.g.visible = true; this.failed = false; this.enter(1); this.api.audio.loop('amb', 'amb_loop', 0.55); }
  stop() { this.on = false; this.g.visible = false; this.api.audio.end('box', 1); }

  enter(n) {
    const { me, audio } = this.api; this.n = n; this.t = 0; this.f = {}; me.x = X0; me.y = 0; me.z = Z1 - 0.75; if (n === 1) { me.yaw = 0; me.pitch = 0; }
    this.k = 1; this.red = 0; this.exit = 0; this.lock = false; this.doors.forEach((d) => { d.rotation.y = 0; }); this.marks.material.map = this.tally[n];
    this.feet.forEach((p) => { p.visible = false; }); this.blood.forEach((p) => { p.visible = n === 7; p.scale.y = 0.02; }); this.word.visible = n === 7; this.word.material.opacity = 0;
    this.por.forEach((p, i) => { p.material.map = n >= 5 || (n >= 3 && i === 1) ? p.userData.b : p.userData.a; p.parent.rotation.z = n > 3 ? Math.sin(n * 3 + i * 2) * 0.13 : 0; });
    const a = this.ash; a.root.visible = false; a.root.scale.setScalar(1); a.j.head.scale.setScalar(1); a.root.traverse((m) => m.layers.set(0)); a.setFace('sorriso');
    if (n === 6) { a.root.visible = true; a.root.traverse((m) => m.layers.set(2)); a.root.position.set(X0 - 0.25, 0, 0.35); a.root.rotation.y = 2.35; a.pose('idle', 0.02, true); }
    if (n === 7) audio.loop('box', 'musicbox', 0.03, { fade: 2 }); else if (n < 7 || n > 8) audio.end('box', 1.5);
    audio.loop('amb', 'amb_loop', n === 9 ? 0 : 0.5 + n * 0.03, { fade: 2 }); if (n === 2) { audio.play('giggle2', { pos: { x: X0, y: 1, z: -6 }, vol: 0.9, delay: 1.2 }); }
    this.api.say('');
  }

  collide(x, z) { const r = 0.27; x = Math.max(X0 - HW + r + 0.03, Math.min(X0 + HW - r - 0.03, x)); z = Math.max(-Z1 + 0.42, Math.min(Z1 - 0.42, z)); if (x - r < TABLE.x1 && z + r > TABLE.z0 && z - r < TABLE.z1) { const a = TABLE.x1 + r - x, b = z + r - TABLE.z0, c = TABLE.z1 + r - z; if (a < b && a < c) x += a; else if (b < c) z -= b; else z += c; } return [x, z]; }
  sees(p, cone) { const { me } = this.api, dx = p.x - me.x, dz = p.z - me.z, d = Math.hypot(dx, dz) || 1; return (-Math.sin(me.yaw) * dx - Math.cos(me.yaw) * dz) / d > cone; }
  once(k) { if (this.f[k]) return false; return (this.f[k] = true); }

  update(dt) {
    if (!this.on) return; const { me, audio, say, fx } = this.api, n = this.n; this.t += dt; const t = this.t, prog = (Z1 - me.z) / (2 * Z1); let k = 1; const a = this.ash; a.root.visible && a.look(this.api.cam.position);
    if (n === 2) { this.feet.forEach((p, i) => { if (!p.visible && t > 0.8 + i * 0.3) { p.visible = true; if (i % 2 === 0) audio.play('tile1', { pos: p.position, vol: 0.5, rate: 1.5 }); } }); if (prog > 0.5 && this.once('r')) audio.play('giggle1', { pos: { x: X0, y: 1, z: me.z + 3 }, vol: 1 }); }
    if (n === 3 && prog > 0.42 && this.once('o')) audio.play('fall', { pos: { x: X0, y: 0.2, z: me.z + 3.2 }, vol: 1.2 });
    if (n === 4) { k = Math.sin(t * 7.3) * Math.sin(t * 17.1) > 0.12 ? 0.1 : 1; if (Math.random() < dt * 1.4) audio.play('power', { vol: 0.16, rate: 1.4 }); }
    if (n === 5 && prog > 0.45 && this.once('w')) { audio.play('w_closer', { pos: { x: me.x + Math.cos(me.yaw) * 0.4, y: 1.6, z: me.z - Math.sin(me.yaw) * 0.4 + 0.2 }, vol: 1.5 }); say('Você está chegando perto...', 4); }
    if (n === 6) {
      this.mirror.getReflectionCamera(this.api.cam).layers.enable(2); const m = { x: X0 + HW, z: -1 }, d = Math.hypot(m.x - me.x, m.z - me.z);
      if (a.root.visible) { const ax = X0 - 0.55, r = (m.x - ax) / Math.max(0.3, m.x - me.x), az = Math.max(-5, Math.min(1.5, m.z + (m.z - me.z) * r + 0.2)); a.root.position.set(ax, 0, az); a.root.rotation.y = Math.atan2(2 * m.x - me.x - ax, me.z - az); a.pose('idle', dt); a.root.updateMatrixWorld(true); a.look(_v.set(2 * m.x - me.x, 1.6, me.z)); }
      if (a.root.visible && d < 2.4 && this.sees(m, 0.93)) { this.f.m = (this.f.m || 0) + dt; if (this.f.m > 0.55) { a.root.visible = false; audio.play('sting3', { vol: 0.9 }); audio.play('w_lookat', { vol: 0.8, delay: 0.3 }); fx.hit(0.35); this.f.b = t; } }
      if (this.f.b && t - this.f.b < 0.5) k = Math.sin(t * 70) > 0 ? 0 : 1;
    }
    if (n === 7) { this.blood.forEach((p) => { p.scale.y = Math.min(1, 0.02 + t * 0.075 + prog * 0.35); }); this.word.material.opacity = Math.min(1, Math.max(0, prog * 2.4 - 0.9)); audio.loop('box', 'musicbox', Math.round((0.05 + prog * 0.75) * 10) / 10, { fade: 1 }); k = 1 - prog * 0.35; this.red = prog * 0.7; }
    if (n === 8) {
      const f = this.f; if (!f.gone && !a.root.visible) { a.root.visible = true; a.root.position.set(X0, 0, -4.7); a.root.rotation.y = 0; a.pose('idle', 0.02, true); }
      a.pose('idle', dt); const d = Math.hypot(a.root.position.x - me.x, a.root.position.z - me.z), blink = (at) => t > at && t < at + 0.22, kid = (on) => { a.root.scale.setScalar(on ? 0.66 : 1); a.j.head.scale.setScalar(on ? 1.3 : 1); };
      if (blink(2.4)) { k = 0; if (this.once('k1')) { kid(true); audio.play('power', { vol: 0.4 }); audio.play('giggle3', { pos: { x: X0, y: 1, z: -5.5 }, vol: 0.9, delay: 0.3 }); } } if (blink(5.2)) { k = 0; if (this.once('k2')) { kid(false); audio.play('power', { vol: 0.4 }); } }
      if (!f.gone && (d < 3.3 || (d < 5 && !f.k2 && prog > 0.55))) { f.gone = t; a.root.visible = false; audio.play('vanish', { vol: 0.9 }); } if (f.gone && t - f.gone < 0.5) k = 0;
    }
    if (n === 10) this.last(dt, prog);
    const kk = n === 10 ? this.k : k; for (const l of this.lamps) { l.c = [1, 0.66 - this.red * 0.56, 0.28 - this.red * 0.24]; l.cur = l.base * kk * (1 + Math.sin(t * 13 + l.i) * 0.03); l.m.color.setRGB(l.c[0] * l.cur * 0.7, l.c[1] * l.cur * 0.7, l.c[2] * l.cur * 0.7); }
    fx.light(kk < 0.05 ? 0 : 1);
    // porta final
    if (me.z < -Z1 + 1.15 && Math.abs(me.x - X0) < 0.8 && !this.lock && !this.exit && n < 10) { if (n === 4) { if (this.once('d')) { this.f.dt = t; audio.play('door_locked', { vol: 0.8 }); audio.play('creak2', { vol: 0.8, delay: 1 }); audio.play('creak1', { vol: 0.8, delay: 2.8 }); say('A porta está emperrada.', 3); } if (t - this.f.dt > 4.6) this.leave(); } else this.leave(); }
    if (this.exit) { this.exit += dt; this.doors[0].rotation.y = Math.min(1, this.exit / 0.75) * 1.4; fx.fade(Math.min(1, Math.max(0, (this.exit - 0.35) / 0.4))); if (this.exit > 0.85) { const nx = this.n + 1; this.enter(nx); audio.play('door_close', { vol: 0.5, pos: { x: X0, y: 1, z: Z1 } }); fx.unfade(0.4); } }
  }
  leave() { this.exit = 0.0001; this.api.audio.play('door_open', { vol: 0.6 }); }

  last(dt, prog) { // volta 10: apagão, portas trancadas, ela vem
    const { me, audio, fx, say } = this.api, f = this.f, a = this.ash, t = this.t;
    if (!f.b) { this.k = 1; if (prog > 0.36) { f.b = t; this.lock = true; audio.play('power', { vol: 1 }); audio.play('door_locked', { vol: 0.7, pos: { x: X0, y: 1, z: -Z1 } }); audio.play('door_locked', { vol: 0.7, delay: 0.4, pos: { x: X0, y: 1, z: Z1 } }); audio.loop('amb', 'amb_loop', 0.05, { fade: 0.3 }); } return; }
    const u = t - f.b; if (u < 2) { this.k = 0; if (u > 0.9 && this.once('br')) audio.play('w_name', { vol: 1.2 }); return; }
    if (this.once('red')) { this.red = 1; me.z = Math.max(me.z, 2.6); /* no escuro, a casa devolve quem correu: ela sempre vem de frente */ a.root.visible = true; a.root.traverse((m) => m.layers.set(0)); a.root.position.set(X0, 0, -6.1); a.root.rotation.y = 0; a.setFace('riso'); a.pose('idle', 0.02, true); audio.play('sting2', { vol: 0.9 }); this.h = audio.play('laugh_demon', { vol: 0.8, pos: { x: X0, y: 1.6, z: -6 } }); }
    this.k = 0.75 + 0.25 * Math.sin(t * 31); fx.shake(0.25 + Math.max(0, u - 3) * 0.3); if (u < 3.3) { a.pose('freeze', dt); return; }
    if (this.once('go')) { a.setFace('grito'); audio.play('scream', { vol: 1.1, pos: { x: X0, y: 1.6, z: -5 } }); say('', 0); }
    const p = a.root.position, dx = me.x - p.x, dz = me.z - p.z, d = Math.hypot(dx, dz), sp = 5.4 * dt; a.step(dt * 13); a.speed = 5; a.pose('run', dt); a.root.rotation.y = Math.atan2(dx, dz); if (d > 0.8 && !f.end) { p.x += (dx / d) * Math.min(sp, d); p.z += (dz / d) * Math.min(sp, d); return; }
    if (!f.end) { f.end = t; f.ok = this.sees(p, 0.45) || this.failed; if (f.ok) fx.jump(0.75); else { fx.jump(0.75); say('Você desviou o olhar.', 4); } }
    this.api.faceCam(a, Math.max(0.4, 0.8 - (t - f.end) * 3), dt);
    if (t - f.end > 0.8) { a.root.visible = false; fx.hit(1); if (f.ok) { this.stop(); this.done(); } else { this.failed = true; this.lock = false; this.enter(1); } }
  }
}

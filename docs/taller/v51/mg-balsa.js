// Empujones en la balsa (todos contra todos o 1 contra 1): una balsa redonda se inclina con el peso y se va rompiendo por fuera.
// Se empuja a los demás para tirarlos al agua. Gana quien quede encima. Versión sorpresa «Balsa enjabonada» (mg.vr = 1): resbala muchísimo.
import * as THREE from './vendor/three.module.min.js';
import { bag, palmTree, tube, motes, paint, skin, D } from './mg-mates.js';
import { animateAnimal } from './scene.js';
import { sfx, tone, hiss } from './sfx.js';
import { rand, clamp, lerp, vibrate } from './mgkit.js';
import { css, splats, trot, giro, separa, mandoCorre, estado, aviso, pips } from './mgequipo.js';
import { SOL, lisa, mar, cielo, cosas, figuras, nivel, leeMando, partido, camara, flotadores, alAgua, nadando, letreros } from './mgisla.js';
import { decorado, cieloCoco, gaviotas, LUZ, PAL } from './decor.js';
import { performance } from './reloj.js';

const ANI = [[0, 2.7, 1], [2.75, 4.35, 8], [4.4, 6.1, 11]];   // anillos de la balsa: radio de dentro, de fuera y trozos
const VEL = 4.1, TOPE = 80, EMP = 0.26, DESC = 1.5, ALC = 1.3, FUERZA = 7.7, CUESTA = 5.8, TUMBA = 0.46;   // velocidad, segundos, duración del empujón, descanso, alcance, lo que lanza, lo que arrastra la cuesta y lo que se inclina como mucho
const SITIOS = [[-9, -3.4], [9, -3.4], [-4.6, -8.6], [4.8, -8.6]];

export async function play(stage, info) {
  css();
  const { pl, mg } = info, S = stage.scene, JABON = mg.vr === 1, lv = nivel(info), world = new THREE.Group(), bal = new THREE.Group(), clock = { value: 0 }, N = pl.length, splat = splats(stage), warn = aviso(stage), let3 = letreros(stage, world);
  S.background = new THREE.Color('#8fdcff'); S.add(world); world.add(bal);
  const OTRAS = [[-13, -10.6, 3.6], [13.4, -11, 3.6], [1.5, -18.4, 5.6], [-14.2, 5.2, 1.8], [14.2, 4.6, 1.8]]; { const m = mar(clock, 5.9, 5.9, 5.9, 0, OTRAS.map(([x, z, r]) => [x, z, r + 1.1])); m.position.set(0, -0.75, 0); world.add(m); }
  // ---------- La laguna: islotes con selva alrededor, el muelle del público, barcas y boyas ----------
  { const d = decorado(LUZ.dia, 9); for (const [x, z, r] of OTRAS) d.isla(x, z, r);
    d.selva(-13, -10.5, 2.6, 1.9, 8, { palm: 0.42 }).chiringuito(-12.4, -8.6, 0.75, 0.72, 'COCO BAR').selva(13.4, -11, 3, 2, 10, { palm: 0.4 }).totem(11.6, -8.8, -0.6, 0.8).selva(1.5, -18, 5.5, 1.8, 13, { palm: 0.4 }).penon(-1, -20.5, 9, 6, 5, 0, 7);
    d.pasarela(-5.6, -12.4, 5.6, -12.4, 2, -0.2, 0); for (let i = 0; i < 16; i++) d.publico(-4.9 + (i % 8) * 1.4, -12 - Math.floor(i / 8) * 0.85, 0, 1, -0.12); for (const s of [-1, 1]) d.mastil(s * 5.7, -11.3, 3, -0.6); d.banderines([-5.7, 2.5, -11.3], [5.7, 2.5, -11.3], 0.7, 16);
    d.palmera(-14.4, 4.6, 3.8, 1, 0.3, 1).roca(-13.6, 5.8, 0.9).mata(-15, 6, 0.8).palmera(14.6, 3.8, 4, 1, 2.8, 1).roca(13.4, 4.8, 1).hierba(14.2, 5.4, 1.2);
    d.barca(-10.8, -0.6, 0.9, 1.05, '#ff6a4d', -0.7).barca(11.2, -1.2, -0.6, 1.05, '#ffd23f', -0.7).barca(9.6, 7.4, 0.4, 0.95, '#3f9bff', -0.7); for (const [x, z] of [[-8.4, 4.8], [-9.4, 8.6], [8.6, 3.2], [-7, -10.2], [7.4, -10]]) d.boya(x, z, 0.6, -0.8);
    d.mete(world, clock); }
  if (JABON) world.add(motes(clock, { n: 46, box: [-6, 6, 0.4, 5, -6, 6], vel: [0.1, 0.5, 0], size: [0.05, 0.16], cols: ['#ffffff', '#c8f4ff', '#ffd6f4'], alpha: 0.75 }));
  // ---------- La balsa por trozos ----------
  const gajo = (r0, r1, a0, a1) => { const s = new THREE.Shape(), g = 0.02; if (r0 === 0) s.absarc(0, 0, r1, 0, Math.PI * 2); else { s.absarc(0, 0, r1, a0 + g, a1 - g, false); s.absarc(0, 0, r0, a1 - g * 1.5, a0 + g * 1.5, true); } return new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 1, curveSegments: 14 }).rotateX(Math.PI / 2).translate(0, -0.06, 0); };
  const MAD = ['#d99a5c', '#c98a4e', '#e3a969', '#bf7f45'], trozos = [];
  ANI.forEach(([r0, r1, n], k) => { for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2 + k * 0.2, a1 = ((i + 1) / n) * Math.PI * 2 + k * 0.2, B = bag({ ...SOL, seed: i + 1 }), am = (a0 + a1) / 2, rm = (r0 + r1) / 2; B.add(gajo(r0, r1, a0, a1), MAD[(i + k) % 4], [0, 0, 0], 1, null, { jit: 0.05 });
    if (k) { for (const f of [0.34, 0.68]) { const r = lerp(r0, r1, f); B.add(tube(Array.from({ length: 5 }, (_, q) => { const a = lerp(a0 + 0.04, a1 - 0.04, q / 4); return [Math.cos(a) * r, 0.005, Math.sin(a) * r]; }), 0.022, 8, 4), '#8a5530'); }
      for (const e of [a0 + 0.07, a1 - 0.07]) for (const r of [r0 + 0.18, r1 - 0.18]) B.add(D.dot, '#6b4226', [Math.cos(e) * r, 0.01, Math.sin(e) * r], [0.07, 0.04, 0.07]);
      B.add(D.cyl, k === 2 ? (i % 2 ? '#ff5f6e' : '#ffd23f') : '#7a8fa8', [Math.cos(am) * rm, -0.62, Math.sin(am) * rm], [0.4, 0.95, 0.4], [0, -am, Math.PI / 2], { low: '#3a4a60' }); if (k === 2) B.add(tube(Array.from({ length: 6 }, (_, q) => { const a = lerp(a0, a1, q / 5); return [Math.cos(a) * (r1 + 0.04), -0.1 - Math.sin((q / 5) * Math.PI) * 0.12, Math.sin(a) * (r1 + 0.04)]; }), 0.055, 10, 5), '#fff1d2'); }
    const m = B.mesh({ ink: 0.0028 }); m.matrixAutoUpdate = true; bal.add(m); trozos.push({ m, k, a0, a1, am, rm, r0, r1, est: 0, t: 0 }); } });
  const pinta0 = new THREE.Mesh(new THREE.CircleGeometry(2.55, 40).rotateX(-Math.PI / 2), skin(paint(512, 512, (c, w) => { c.translate(w / 2, w / 2); c.fillStyle = '#e8b072'; c.beginPath(); c.arc(0, 0, w / 2, 0, 7); c.fill(); c.strokeStyle = 'rgba(122,70,34,.5)'; c.lineWidth = 6; for (let i = -5; i <= 5; i++) { c.beginPath(); c.moveTo(i * 47, -256); c.lineTo(i * 47, 256); c.stroke(); } c.lineWidth = 16; c.strokeStyle = '#fff3dc'; c.beginPath(); c.arc(0, 0, 232, 0, 7); c.stroke(); c.fillStyle = '#ff5f6e'; for (let i = 0; i < 8; i++) { c.beginPath(); c.arc(0, 0, 150, (i / 8) * 6.283, ((i + 0.5) / 8) * 6.283); c.arc(0, 0, 74, ((i + 0.5) / 8) * 6.283, (i / 8) * 6.283, true); c.fill(); } }))); pinta0.position.y = 0.012; bal.add(pinta0);
  const palo = bag(SOL); palo.add(D.pole, '#a9764a', [0, 0.55, 0], [0.13, 1.1, 0.13], null, { low: '#6b4226' }).add(D.ball, '#ffd23f', [0, 1.2, 0], 0.2); bal.add(palo.mesh({ ink: 0.003 }));
  if (JABON) { const B = bag({ ...SOL, k: 0.5, gnd: '#cfe0ff' }), R = Math.random; for (let i = 0; i < 46; i++) { const a = R() * 6.28, r = 0.9 + R() * 5, s = 0.08 + R() * 0.17; B.add(D.ball, i % 4 ? '#ffffff' : '#c8f4ff', [Math.cos(a) * r, 0.02, Math.sin(a) * r], [s * 1.6, s * 0.5, s * 1.6]); } const e = B.mesh(); bal.add(e); stage.espuma = e; }
  // ---------- Animales ----------
  const rig = figuras(stage, info, bal), byPid = new Map(rig.map((r) => [r.p.id, r])); flotadores(rig); let inc = [0, 0], vinc = [0, 0], prox = 0, finT = 0, ola = 0, orden = [], cruje = false;
  const vivos = () => rig.filter((r) => r.alive), suelo = (x, z) => { const d = Math.hypot(x, z); if (d < ANI[0][1] + 0.05) return true; const a = Math.atan2(z, x); return trozos.some((q) => q.k && q.est < 2 && d >= q.r0 - 0.12 && d <= q.r1 + 0.14 && (((a - q.a0) % 6.2832) + 6.2832) % 6.2832 <= q.a1 - q.a0 + 0.05); }, radio = () => (trozos.some((q) => q.k === 2 && q.est < 2) ? 6 : trozos.some((q) => q.k === 1 && q.est < 2) ? 4.3 : 2.7);
  camara(stage, 1.42, 12.6, 12, [0, 0.25, -0.35], 1, 1.85);
  const J = {
    id: 'balsa', world, rig, T: TOPE, clock, titulo: JABON ? '¡Balsa enjabonada!' : 'Empujones en la balsa', sub: 'Tira a los demás al agua', ayuda: 'EMPUJA para lanzarte contra otro · La balsa se inclina con el peso: ¡corre cuesta arriba o te caes!', ya: '¡A empujar!',
    prepara() {
      trozos.forEach((q) => { q.est = 0; q.t = 0; q.m.visible = true; q.m.position.set(0, 0, 0); q.m.rotation.set(0, 0, 0); }); inc = [0, 0]; vinc = [0, 0]; prox = 11; finT = 0; ola = 0; warn(''); orden = []; for (const k of [2, 1]) orden.push(...trozos.filter((q) => q.k === k).map((q) => ({ q, r: Math.random() })).sort((a, b) => a.r - b.r).map((x) => x.q));
      rig.forEach((r, i) => { const a = Math.PI / 2 + (i / N) * Math.PI * 2 + (N === 3 ? 0 : Math.PI / 4); bal.add(r.a, r.sh); r.a.scale.setScalar(0.78); Object.assign(r, { x: Math.cos(a) * 3.5, z: Math.sin(a) * 3.5, y: 0, vx: 0, vz: 0, stun: 0, emp: 0, cd: 0, want: -1, alive: true, outT: 0, agua: 0, wd: [0, 0], nt: 0, por: null, gol: null, tir: 0 }); r.a.rotation.set(0, Math.atan2(-r.x, -r.z), 0); r.flo.visible = false; r.sh.visible = true; });
    },
    marca: () => info.teams.map((t) => { const r = byPid.get(t.ids[0]); return pips(r.alive ? 1 : 0, 1); }), reloj: () => { const n = vivos().length; return n > 1 ? `Quedan ${n}` : '¡Fin!'; }, lider: () => [],
    acaba: () => finT > 0 && J.E.t() > finT, rec: (r, f) => (r.alive ? f : r.outT), valor: (id) => { const r = byPid.get(id); return r.alive ? 1000 : r.outT; },
    vivo: () => ({ ba: rig.map((r) => [r.p.id, r.alive ? 1 : 0, r.stun > 0 ? 1 : 0, r.cd > 0 ? 1 : 0, r.tir]), ol: ola > 0 ? 1 : Math.hypot(inc[0], inc[1]) > 0.27 ? 2 : 0 }),
    final: (rank) => { const r = byPid.get(info.teams[rank[0]].ids[0]); return { big: rank.pos?.[1] === 1 ? '¡Tablas!' : `¡${r.p.nm} gana!`, sub: rank.pos?.[1] === 1 ? 'Habéis aguantado los mismos' : 'La balsa es toda suya' }; }, sim, pinta,
  };
  info.input = (pid, mi) => { const r = byPid.get(pid); if (r && !r.p.bot && mi?.k === 'ba') leeMando(r, mi); };
  info.onSeat = (pid) => { const r = byPid.get(pid); if (r) { r.ix = r.iz = 0; r.jn = null; } };
  // ---------- Bots ----------
  function piensa(r, dt) {
    r.nt -= dt; if (r.nt > 0) return; const L = lv(r.p), ot = vivos().filter((o) => o !== r), R = radio(), d = Math.hypot(r.x, r.z); r.nt = rand(0.1, 0.2) + [0.16, 0.06, 0][L];
    // Primero, no caerse: fuera de los trozos que tiemblan y contra la cuesta
    const mal = trozos.some((q) => q.est === 1 && Math.hypot(Math.cos(q.am) * q.rm - r.x, Math.sin(q.am) * q.rm - r.z) < 1.5); if (d > R - 0.95 || (mal && Math.random() < [0.6, 0.9, 1][L])) { r.wd = [-r.x / (d || 1), -r.z / (d || 1)]; return; }
    const il = Math.hypot(inc[0], inc[1]), lado = il > 0.01 ? (r.x * inc[0] + r.z * inc[1]) / il : 0; if (il > [0.3, 0.24, 0.19][L] && lado > R * 0.22 && Math.random() < [0.65, 0.88, 1][L]) { r.wd = [-inc[0] / il, -inc[1] / il]; return; }
    const t = ot.map((o) => ({ o, v: Math.hypot(o.x - r.x, o.z - r.z) - Math.hypot(o.x, o.z) * [0, 0.35, 0.6][L] + rand(0, 1.4) })).sort((a, b) => a.v - b.v)[0]?.o; if (!t) { r.wd = [0, 0]; return; }
    // Se coloca por el lado del centro, para empujar hacia fuera
    const td = Math.hypot(t.x, t.z) || 1, px = t.x - (t.x / td) * 1.1, pz = t.z - (t.z / td) * 1.1, buen = d < td - 0.1, x = (buen ? t.x : px) - r.x, z = (buen ? t.z : pz) - r.z, h = Math.hypot(x, z) || 1; r.wd = [x / h, z / h];
    if (r.cd <= 0 && Math.hypot(t.x - r.x, t.z - r.z) < 1.75 && (buen || Math.random() < 0.2) && Math.random() < [0.08, 0.16, 0.3][L]) { const q = Math.hypot(t.x - r.x, t.z - r.z) || 1; r.wd = [(t.x - r.x) / q, (t.z - r.z) / q]; r.want = performance.now(); }
  }
  // ---------- Física ----------
  function sim(dt, t) {
    const vv = vivos(), R = radio();
    if (!J.E.prac) { prox -= dt; if (prox <= 0) { const q = orden.find((o) => o.est === 0); if (q) { q.est = 1; q.t = 1.7; tone(150, 0.25, 'sawtooth', 0.08, 0, 90); } prox = Math.max(1.5, 3.6 - t * 0.04) * (N < 3 ? 0.85 : 1); } }
    for (const q of trozos) { if (q.est === 1) { q.t -= dt; if (q.t <= 0) { q.est = 2; q.t = 0; sfx.crash(); splat(Math.cos(q.am) * q.rm, 0.2, Math.sin(q.am) * q.rm, '#c98a4e', 12, 1.1); } } else if (q.est === 2) { q.t += dt; if (q.t > 1.1) q.m.visible = false; } }
    // Cuando solo queda el centro, vienen olas que la sacuden
    if (R < 3 && !J.E.prac) { ola -= dt; if (ola < -2.6) { ola = 0.9; warn('¡OLA!'); hiss(0.9, 0.2, 'lowpass', 500, 0, 1100); const a = rand(0, 6.28); vinc[0] += Math.cos(a) * 0.95; vinc[1] += Math.sin(a) * 0.95; J.envia?.(true); } else if (ola <= 0) warn(''); }
    let mx = 0, mz = 0; for (const r of vv) { mx += r.x; mz += r.z; } const k = 0.05 * (4 / Math.max(2, vv.length)) * (R < 3 ? 1.7 : R < 5 ? 1.25 : 1), vai = Math.min(0.11, 0.05 + t * 0.0012), ob = [mx * k + Math.cos(t * 0.8) * vai, mz * k + Math.sin(t * 0.8) * vai]; { const h = Math.hypot(ob[0], ob[1]); if (h > TUMBA) { ob[0] *= TUMBA / h; ob[1] *= TUMBA / h; } } for (const i of [0, 1]) { vinc[i] += ((ob[i] - inc[i]) * 9 - vinc[i] * 2.4) * dt; inc[i] = clamp(inc[i] + vinc[i] * dt, -0.54, 0.54); }
    { const h = Math.hypot(inc[0], inc[1]); if (h > 0.3 && Math.random() < dt * 9) { const a = Math.atan2(inc[1], inc[0]) + rand(-0.4, 0.4); splat(Math.cos(a) * R, -0.5, Math.sin(a) * R, '#ffffff', 5, 0.9); } if (h > 0.34 && !cruje) { cruje = true; tone(95, 0.4, 'sawtooth', 0.07, 0, 60); hiss(0.6, 0.12, 'lowpass', 500, 0, 1000); } else if (h < 0.24) cruje = false; }
    for (const r of rig) {
      for (const q of ['stun', 'emp', 'cd']) r[q] = Math.max(0, r[q] - dt); if (!r.alive) continue;
      if (r.p.bot) { piensa(r, dt); r.ix = r.wd[0]; r.iz = r.wd[1]; } const h = Math.hypot(r.ix, r.iz), m = Math.min(1, h);
      if (r.want > 0 && performance.now() - r.want < 220 && r.cd <= 0 && r.stun <= 0) { r.want = -1; r.emp = EMP; r.cd = DESC; const a = h > 0.2 ? Math.atan2(r.ix, r.iz) : r.a.rotation.y; r.ea = a; r.vx = Math.sin(a) * 7.4; r.vz = Math.cos(a) * 7.4; r.dio = null; sfx.whoosh(); }
      const ac = r.stun > 0 ? 1.7 : r.emp > 0 ? 0.6 : JABON ? 2.6 : 7.5, v = r.stun > 0 || r.emp > 0 ? 0 : VEL * (JABON ? 1.2 : 1); const cu = CUESTA * (JABON ? 1.15 : 1); r.vx += ((h > 0.05 ? (r.ix / h) * m * v : 0) + inc[0] * cu - r.vx) * (1 - Math.exp(-dt * ac)); r.vz += ((h > 0.05 ? (r.iz / h) * m * v : 0) + inc[1] * cu - r.vz) * (1 - Math.exp(-dt * ac));
      r.x += r.vx * dt; r.z += r.vz * dt; { const d = Math.hypot(r.x, r.z); if (d < 0.5) { r.x *= 0.5 / (d || 0.1); r.z *= 0.5 / (d || 0.1); } }
      if (r.emp > 0) for (const o of vv) if (o !== r && o !== r.dio && o.alive) { const dx = o.x - r.x, dz = o.z - r.z, d = Math.hypot(dx, dz) || 0.1; if (d < ALC && (dx * Math.sin(r.ea) + dz * Math.cos(r.ea)) / d > 0.25) { r.dio = o; const f = JABON ? 4.8 : FUERZA, ux = lerp(Math.sin(r.ea), dx / d, 0.45), uz = lerp(Math.cos(r.ea), dz / d, 0.45); o.vx = ux * f; o.vz = uz * f; o.stun = 0.36; o.emp = 0; o.por = r; o.gol = t; r.vx *= 0.25; r.vz *= 0.25; r.emp = 0; splat(o.x, 0.9, o.z, '#ffffff', 10); splat(o.x, 0.9, o.z, '#ffd23f', 6); sfx.punch(); sfx.boing(); J.envia?.(true); break; } }
    }
    separa(rig, 0.42);
    for (const r of rig) if (r.alive && !suelo(r.x, r.z)) {
      if (J.E.prac) { splat(r.x, 0, r.z, '#d8f8ff', 14); sfx.splash(); r.x = rand(-1.5, 1.5); r.z = rand(1, 2); r.vx = r.vz = 0; continue; }
      r.alive = false; r.outT = t; const por = r.por && t - r.gol < 2.2 && r.por !== r ? r.por : null; if (por) por.tir++; const l = SITIOS.filter((q) => !rig.some((o) => o !== r && !o.alive && o.sitio === q)).sort((a, b) => Math.hypot(a[0] - r.x, a[1] - r.z) - Math.hypot(b[0] - r.x, b[1] - r.z)); r.sitio = l[0]; world.add(r.a); alAgua(r, l[0][0], l[0][1], 0); sfx.fall(); let3.pon(por ? `¡${por.p.nm} lo tira!` : '¡Al agua!', r.x, 2.4, r.z, por ? por.p.co : '#ffffff'); J.envia?.(true);
      if (vivos().length <= 1) finT = t + 1.2;
    }
    if (t > TOPE - 1 && !finT) finT = t;
  }
  // ---------- Dibujo ----------
  function pinta(dt, t) {
    { const q = 0.72, i = Math.hypot(inc[0], inc[1]) * q; bal.rotation.set(inc[1] * q, 0, -inc[0] * q); bal.position.y = Math.sin(t * 1.3) * 0.05 + Math.max(0, Math.sin(i) * radio() - 0.62); }   // el lado que baja no llega a meterse en el agua
    let3.pinta(dt);
    for (const q of trozos) { if (q.est === 1) { q.m.position.set(rand(-0.035, 0.035), -0.04 + Math.sin(t * 34) * 0.035, rand(-0.035, 0.035)); } else if (q.est === 2) { const k = q.t; q.m.position.set(Math.cos(q.am) * k * 1.6, -k * k * 2.6, Math.sin(q.am) * k * 1.6); q.m.rotation.set(Math.sin(q.am) * k * 0.6, 0, -Math.cos(q.am) * k * 0.6); } }
    if (stage.espuma) stage.espuma.visible = radio() > 5;
    for (const r of rig) {
      const u = r.u, sp = Math.hypot(r.vx, r.vz); animateAnimal(r.a, t, 0, r.gana ? 2 : 0, 0); if (!r.alive) { nadando(r, t, dt, splat, -1.25, 2.4); continue; }
      r.star.visible = r.stun > 0; r.star.rotation.y = t * 8; r.a.position.set(r.x, 0, r.z); r.sh.position.set(r.x, 0.03, r.z); const quiere = Math.hypot(r.ix, r.iz);
      if (r.emp > 0) r.a.rotation.y = r.ea; else if (quiere > 0.15 && r.stun <= 0) r.a.rotation.y = giro(r.a.rotation.y, Math.atan2(r.ix, r.iz), dt * 12);
      r.a.rotation.x = r.emp > 0 ? 0.5 : r.stun > 0 ? -0.35 : 0; r.a.rotation.z = r.stun > 0 ? Math.sin(t * 22) * 0.14 : 0; trot(r, u, dt, r.stun > 0 ? 0 : JABON ? quiere * 5 : sp, false); if (r.emp > 0) u.arms[0].rotation.x = u.arms[1].rotation.x = -1.6;
    }
  }
  return partido(stage, info, J);
}

// ---------- Mando ----------
export function ctrl(c) {
  const { el, g, mine, lv } = c; css();
  if (c.first) { mandoCorre(c, 'ba', 'EMPUJA', 'Toca donde quieras y arrastra'); el.querySelector('#pqbt').style.setProperty('--g', 'radial-gradient(circle at 35% 30%,#ffc6d2,#ff3d7f 58%,#a3123f)'); }
  if (!lv) return; const y = (lv.ba || []).find((x) => x[0] === mine.id); if (!y) return; const [, viv, st, re, tir] = y, jug = lv.ph === 'go' || lv.ph === 'prac';
  if (st && !g.st) vibrate([80, 40, 80]); if (!viv && g.viv) vibrate([200, 60, 250]); if (tir > (g.tir || 0)) { vibrate([40, 30, 90]); sfx.good(); } g.st = st; g.viv = viv; g.tir = tir;
  el.querySelector('#pqbt').classList.toggle('vac', !!re || !viv);
  estado(el, lv.ph === 'end' ? 'Mira la pantalla' : !viv ? 'Al agua. ¡Anima a los demás!' : st ? '¡Te han dado!' : lv.ol === 1 ? '¡Ola! Agárrate al centro' : lv.ol ? '¡Se inclina! Corre cuesta arriba' : jug ? (tir ? `Has tirado a ${tir}` : 'Empuja hacia fuera') : '¡Preparados!', !viv || st ? 'mal' : tir ? 's' : '');
}

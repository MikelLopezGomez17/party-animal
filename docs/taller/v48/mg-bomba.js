// Coco bomba (todos contra todos o 1 contra 1): uno lleva un coco con la mecha encendida y lo pasa tocando a otro.
// A quien le explota pierde una vida. Gana quien quede en pie. Versión sorpresa «Dos cocos» (mg.vr = 1): hay dos a la vez.
import * as THREE from './vendor/three.module.min.js';
import { bag, palmTree, tube, glowTex, skin, paint, motes, D } from './mg-mates.js';
import { animateAnimal, toon, flat, mesh, G } from './scene.js';
import { sfx, tone, hiss } from './sfx.js';
import { rand, clamp, lerp, vibrate } from './mgkit.js';
import { css, splats, trot, giro, fuera, separa, mandoCorre, estado } from './mgequipo.js';
import { SOL, lisa, isla, cielo, pintaArena, cosas, figuras, nivel, leeMando, parpadea, partido, camara } from './mgisla.js';
import { decorado, cieloCoco, gaviotas, LUZ, PAL } from './decor.js';
import { performance, setInterval, clearInterval } from './reloj.js';

const R = 7, VEL = 4.25, CON = 1.13, TOCA = 1.45, PASMO = 1, LIBRE = 3, DASH = 0.3, DESC = 2.6, TOPE = 170;   // radio de la arena, velocidad, ventaja de quien lleva el coco, distancia para pasarlo (sin llegar a tocarse), s sin moverse de quien lo recibe, s sin que se lo puedan devolver a quien lo pasa, sprint y descanso
const ROCAS = [[-3.2, -1.7, 0.95], [3.2, -1.7, 0.95], [0, 2.9, 0.95]];
const AGUA = [[-9.1, -2.4], [9.1, -2.4], [-2.6, -8.7], [3.1, -8.7]];   // donde flotan los eliminados
// La mecha dura 10 segundos. A quien se lo pegan le queda siempre un mínimo para poder soltarlo, que baja en cada pase:
// si cada uno tuviera otra vez los 10 enteros, el coco no explotaría nunca. Con los 3 segundos de espera, al cuarto pase ya no da tiempo a soltarlo
const MECHA = 10, minimo = (n) => [0, 6, 5, 4][n] || 0;

export async function play(stage, info) {
  css();
  const { pl, mg } = info, S = stage.scene, DOS = mg.vr === 1, lv = nivel(info), world = new THREE.Group(), clock = { value: 0 }, VID = pl.length < 3 ? 3 : 2;
  S.background = new THREE.Color('#ffb98a'); S.add(world); const splat = splats(stage);
  for (const l of S.children) if (l.isDirectionalLight) l.color.set('#ffe0b0');
  // ---------- Islote al atardecer ----------
  const OTRAS = [[-12.6, -9.6, 3.6], [12.8, -9.8, 3.8], [1, -16, 5.4], [13.6, 5, 1.7], [-13.8, 5.6, 1.5]]; isla(world, clock, R, R, R, { otras: OTRAS });
  const suelo = new THREE.Mesh(new THREE.CircleGeometry(R, 56).rotateX(-Math.PI / 2), skin(paint(1024, 1024, (c, w) => {
    pintaArena(c, w, w, '#ffd994', 8); c.translate(w / 2, w / 2); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 12; c.setLineDash([46, 30]); c.beginPath(); c.arc(0, 0, w * 0.455, 0, 7); c.stroke(); c.setLineDash([]);
    c.strokeStyle = 'rgba(206,132,66,.55)'; c.lineWidth = 20; c.lineJoin = c.lineCap = 'round'; c.beginPath(); for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI * 2, q = i % 2 ? 84 : 158; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } c.stroke(); c.beginPath(); c.arc(0, 0, 46, 0, 7); c.stroke();
  }))); suelo.position.y = 0.005; world.add(suelo);
  // ---------- La cala de la hoguera: antorchas en corro, tótem, la isla de la fiesta con su pasarela y selva alrededor ----------
  { const d = decorado(LUZ.tarde, 4); for (const [x, z, r] of OTRAS) d.isla(x, z, r);
    for (const [x, z, s] of ROCAS) d.roca(x, z, s);
    for (const a of [2.75, 3.3, 3.85, 4.35, 5.07, 5.57, 6.12, 6.67]) d.antorcha(Math.cos(a) * 7.35, Math.sin(a) * 7.35, 1.6, -0.12);
    d.totem(0, -7.75, 0, 0.92, -0.2).palmera(-6.1, -6, 4.4, 1.2, 2.6, 1.15, -0.4).palmera(6.3, -5.9, 4.7, 1.1, 0.5, 1.15, -0.4); for (const [x, z] of [[-1.6, -7.5], [1.7, -7.4]]) d.mata(x, z, 0.8, -0.1, 2); d.hierba(-5.6, -5.4, 1.2).hierba(5.7, -5.3, 1.2).coco(-5.4, 0.2, -4.9).coco(5.3, 0.2, -5).coco(5.8, 0.18, -4.6, 0.24);
    d.sombrilla(-7.2, 2.6, '#ff4d6d', '#fff6e6', -0.15).toalla(-6.3, 3.9, 0.5).cubo(6.2, 3.6, '#2f9bff', -0.05).castillo(5.2, 5.1, 0.9, -0.02).estrella(-4.6, 5.7, 0.3, '#ffb347').estrella(2.6, 6.7, 0.3).conchas(-1.4, 6.7, 2.4, 8).conchas(6.7, 1.2, 0.6, 4);
    // La isla de la fiesta: hoguera, chiringuito y público; una pasarela la une con la arena
    d.pasarela(-7.4, -4.4, -10.4, -7.6, 1.5, 0.12).hoguera(-11.6, -9.2, 0.8).chiringuito(-14, -11, 0.75, 0.9, 'COCO BAR').palmera(-10.6, -12.6, 4.6, 0.9, 2, 1.1).mata(-15.4, -7.4, 0.9, 0, 1); for (let i = 0; i < 6; i++) d.publico(-11.6 + Math.cos(i * 0.62 - 0.6) * 1.9, -9.2 - Math.sin(i * 0.62 - 0.6) * 1.7, 0.6); d.banderines([-9.4, 3.2, -11.4], [-6.9, 2.5, -6.6], 0.5, 7);
    d.selva(12.8, -9.8, 3.5, 2.6, 13, { palm: 0.36 }).selva(1, -15.6, 5, 2.2, 13, { palm: 0.4 }).penon(1.5, -18.5, 9, 5.5, 5, 0, 7).totem(11.4, -7.6, -0.5, 0.75);
    d.palmera(13.6, 4.4, 3.8, 1, 2.6, 1).roca(12.6, 5.4, 0.9).mata(14.2, 5.6, 0.8).palmera(-14, 5, 3.6, 0.9, 0.4, 1).roca(-13.2, 6, 0.8).barca(-11.8, 0.6, 0.5, 1, '#ff6a4d').barca(10.9, 0.4, -0.7, 0.95, '#3f9bff').boya(-10.4, 7.6).boya(10.2, 8.2);
    d.mete(world, clock); }
  world.add(motes(clock, { n: 26, box: [-10, 10, 0.4, 6, -9, 8], vel: [0.2, 0.15, 0], cols: ['#fff0b8', '#ffd0a0'], alpha: 0.6 }));
  // ---------- Los cocos ----------
  // Cuenta atrás bien grande encima de cada coco: en rojo los tres últimos segundos
  const cif = new Map(), cifra = (n) => { if (!cif.has(n)) cif.set(n, paint(256, 256, (c) => { c.font = '400 196px "Lilita One", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 34; c.strokeStyle = '#1d1b3a'; c.strokeText(n, 128, 138); c.fillStyle = n > 3 ? '#ffffff' : '#ff3d4e'; c.fillText(n, 128, 138); })); return cif.get(n); };
  const halo = glowTex(), cocos = [0, 1].map(() => {
    const g = new THREE.Group(), cuerpo = new THREE.Group(), B = bag({ ...SOL }); B.add(D.ball, '#8a5530', [0, 0, 0], 0.5, null, { low: '#4a2c18' }); for (let i = 0; i < 9; i++) B.add(tube([[Math.cos(i * 0.7) * 0.2, 0.46, Math.sin(i * 0.7) * 0.2], [Math.cos(i * 0.7) * 0.47, 0.18, Math.sin(i * 0.7) * 0.47], [Math.cos(i * 0.7 + 0.2) * 0.48, -0.16, Math.sin(i * 0.7 + 0.2) * 0.48]], 0.022, 6, 4), '#c08a52');
    B.add(D.cyl, '#3a2a3e', [0, 0.5, 0], [0.17, 0.12, 0.17]).add(D.ball, '#ffffff', [-0.17, 0.08, 0.42], [0.13, 0.17, 0.09]).add(D.ball, '#ffffff', [0.17, 0.08, 0.42], [0.13, 0.17, 0.09]).add(D.dot, '#1d1b3a', [-0.14, 0.07, 0.5], [0.06, 0.09, 0.04]).add(D.dot, '#1d1b3a', [0.14, 0.07, 0.5], [0.06, 0.09, 0.04]).add(D.box, '#4a2c18', [-0.19, 0.29, 0.44], [0.24, 0.06, 0.06], [0, 0, -0.4]).add(D.box, '#4a2c18', [0.19, 0.29, 0.44], [0.24, 0.06, 0.06], [0, 0, 0.4]).add(D.box, '#1d1b3a', [0, -0.18, 0.47], [0.2, 0.05, 0.05]);
    const roja = mesh(G.sphere, lisa('#ff2a3a', 0.6), [0, 0, 0], 0.53); roja.material.transparent = true; cuerpo.add(B.mesh({ ink: 0.004 }), roja);
    const cuerda = Array.from({ length: 7 }, (_, i) => { const m = mesh(G.sphere, flat('#f0dcae'), [0.05 * i, 0.58 + 0.085 * i - 0.004 * i * i, 0], 0.062); cuerpo.add(m); return m; }), chis = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: '#ffb020', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })), nuc = mesh(D.dot, lisa('#fff6c8'), [0, 0, 0], 0.08); cuerpo.add(chis, nuc);
    const aro = new THREE.Mesh(new THREE.RingGeometry(0.72, 0.95, 30).rotateX(-Math.PI / 2), lisa('#ff2f4a', 0.75)), carga = new THREE.Mesh(new THREE.RingGeometry(0.72, 0.95, 30).rotateX(-Math.PI / 2), lisa('#ffffff', 0.95)), flecha = new THREE.Sprite(new THREE.SpriteMaterial({ map: cifra(10), transparent: true, depthTest: false, depthWrite: false })), som = new THREE.Mesh(new THREE.CircleGeometry(0.6, 24).rotateX(-Math.PI / 2), lisa('#3a2a20', 0.4));
    aro.position.y = 0.04; som.position.y = 0.045; g.visible = aro.visible = carga.visible = flecha.visible = som.visible = false; g.add(cuerpo); world.add(g, aro, carga, flecha, som); return { g, cuerpo, roja, cuerda, chis, nuc, aro, carga, flecha, som, h: null, t: 0, T: 1, cool: 0, cae: 0, a: null, on: false, tk: 0 };
  });
  // ---------- Animales ----------
  const rig = figuras(stage, info, world), byPid = new Map(rig.map((r) => [r.p.id, r])), N = rig.length; let ronda = 0, sig = [], tiembla = 0, finT = 0, fuego = [];
  rig.forEach((r) => { const f = new THREE.Group(), B = bag(SOL); cosas(B).flotador(0, 0, 0, 0.66, r.p.co); f.add(B.mesh({ ink: 0.003 })); f.position.y = 0.62; f.visible = false; r.a.add(f); r.flo = f; });
  const vivos = () => rig.filter((r) => r.alive), lleva = (r) => cocos.some((c) => c.on && c.h === r), cuantos = () => (DOS && vivos().length > 2 ? 2 : 1);
  camara(stage, 1.42, 13.4, 12.1, [0, 0.2, -0.45], 1, 1.85);
  const J = {
    id: 'bomba', world, rig, T: TOPE, clock, titulo: DOS ? '¡Dos cocos!' : 'Coco bomba', sub: 'Pasa el coco antes de que explote', ayuda: 'Joystick para moverse · CORRE para dar un acelerón · Se pasa tocando a otro', ya: '¡A correr!',
    prepara() {
      cocos.forEach((c) => { c.on = false; c.h = null; c.cae = 0; }); ronda = 0; finT = 0; sig = [0.5]; if (DOS && N > 2) sig.push(1.1); fuego.forEach((f) => f.m.removeFromParent()); fuego = [];
      rig.forEach((r, i) => { const a = Math.PI / 2 + (i / N) * Math.PI * 2 + (N === 3 ? 0 : Math.PI / 4); Object.assign(r, { x: Math.cos(a) * 4.6, z: Math.sin(a) * 4.6, y: 0, vx: 0, vz: 0, vy: 0, kx: 0, kz: 0, stun: 0, inv: 0, lib: 0, dash: 0, cd: 0, want: -1, vid: VID, alive: true, outT: 0, agua: 0, sitio: null, wd: [0, 0], nt: 0 }); r.a.rotation.set(0, Math.atan2(-r.x, -r.z), 0); r.flo.visible = false; r.sh.visible = true; parpadea(r, false); });
    },
    marca: () => info.teams.map((t) => { const r = byPid.get(t.ids[0]); return `<span class="pips">${Array.from({ length: VID }, (_, i) => `<i class="${i < r.vid ? 'on' : ''}"></i>`).join('')}</span>`; }), reloj: () => { const n = vivos().length; return n > 1 ? `Quedan ${n}` : '¡Fin!'; }, lider: () => [],
    acaba: () => finT > 0 && J.E.t() > finT, rec: (r, f) => (r.alive ? f : r.outT), valor: (id) => { const r = byPid.get(id); return r.alive ? 1000 + r.vid : r.outT; },
    vivo: () => ({ co: cocos.filter((c) => c.on && c.h).map((c) => [c.h.p.id, c.t / c.T > 0.55 ? 0 : c.t / c.T > 0.25 ? 1 : 2, Math.ceil(c.t), c.cool > 0.06 ? Math.ceil(c.cool) : 0]), vi: rig.map((r) => [r.p.id, r.vid]), re: rig.filter((r) => r.cd > 0).map((r) => r.p.id), st: rig.filter((r) => r.stun > 0).map((r) => r.p.id) }),
    final: (rank) => { const r = byPid.get(info.teams[rank[0]].ids[0]); return { big: rank.pos?.[1] === 1 ? '¡Tablas!' : `¡${r.p.nm} gana!`, sub: rank.pos?.[1] === 1 ? 'Habéis aguantado los mismos' : 'El único que no ha acabado en el agua' }; },
    sim, pinta,
  };
  info.input = (pid, mi) => { const r = byPid.get(pid); if (r && !r.p.bot && mi?.k === 'bo') leeMando(r, mi); };
  info.onSeat = (pid) => { const r = byPid.get(pid); if (r) { r.ix = r.iz = 0; r.jn = null; } };
  // Cae un coco del cielo encima de alguien (mejor si le quedan más vidas y si no acaba de explotarle)
  function cae(no) { const c = cocos.find((q) => !q.on); let l = vivos().filter((r) => !lleva(r) && !cocos.some((q) => q.on && q.a === r)); if (!c || !l.length) return; if (l.length > 1) l = l.filter((r) => r !== no); const m = Math.max(...l.map((r) => r.vid)), k = l.filter((r) => r.vid === m || Math.random() < 0.35); Object.assign(c, { on: true, h: null, a: k[Math.floor(Math.random() * k.length)], cae: 1.05, cool: 0 }); sfx.kwhoosh(); }
  function pasa(c, r) { const de = c.h; c.h = r; c.cool = de ? LIBRE : 0.35; if (de) { de.lib = LIBRE; r.pas = 0.35; r.stun = Math.max(r.stun, PASMO); c.n++; c.t = Math.max(c.t, minimo(c.n)); splat(r.x, 1.8, r.z, '#ffd23f', 8); sfx.kpass(); tone(520, 0.12, 'square', 0.1, 0, 900); } J.envia?.(true); }
  function explota(c) {
    const r = c.h; c.on = false; c.h = null; ronda++; tiembla = 0.6; sfx.crash(); hiss(0.7, 0.3, 'lowpass', 900, 0, 120); tone(70, 0.5, 'sine', 0.3, 0, 30);
    for (const [col, n, k] of [['#ffd23f', 16, 1.5], ['#ff7a2a', 16, 1.3], ['#6b4226', 14, 1.4], ['#ffffff', 10, 1]]) splat(r.x, 1.5, r.z, col, n, k); for (let i = 0; i < 7; i++) { const m = mesh(D.ball, lisa(['#fff3c0', '#ffb030', '#ff6a2a', '#7a6a78'][i % 4], 0.9), [r.x + rand(-0.6, 0.6), 1.2 + rand(-0.3, 0.8), r.z + rand(-0.6, 0.6)], 0.2); m.material.transparent = true; world.add(m); fuego.push({ m, t: 0, k: rand(0.8, 1.5) }); }
    for (const o of vivos()) if (o !== r) { const dx = o.x - r.x, dz = o.z - r.z, d = Math.hypot(dx, dz) || 1; if (d < 2.7) { o.kx = (dx / d) * 7; o.kz = (dz / d) * 7; o.stun = Math.max(o.stun, 0.25); } }
    if (!J.E.prac) r.vid--; r.vy = 8; r.stun = 1.35; r.inv = 2.2; r.kx = r.kz = 0; if (r.vid <= 0) { r.alive = false; r.outT = J.E.t(); r.agua = 0.001; const l = AGUA.filter((q) => !rig.some((o) => o !== r && o.sitio === q)).sort((a, b) => Math.hypot(a[0] - r.x, a[1] - r.z) - Math.hypot(b[0] - r.x, b[1] - r.z)); r.sitio = l[0]; [r.dx, r.dz] = l[0]; r.x0 = r.x; r.z0 = r.z; }
    stage.big(r.alive ? '¡BUUUM!' : `¡${r.p.nm}, fuera!`, 'pop'); J.cartel = true; J.borra = 1.2; if (vivos().length > 1) sig.push(1.5 + (r.alive ? 0 : 0.4)); else finT = J.E.t() + 1.3; J.no = r; J.envia?.(true);
  }
  // ---------- Bots ----------
  function piensa(r, dt) {
    r.nt -= dt; if (r.nt > 0) return; const L = lv(r.p), mio = cocos.find((c) => c.on && c.h === r); r.nt = rand(0.07, 0.15) + [0.12, 0.04, 0][L]; const ot = vivos().filter((o) => o !== r);
    if (mio) {
      const t = ot.filter((o) => !lleva(o)).map((o) => ({ o, d: Math.hypot(o.x - r.x, o.z - r.z) + (o.lib > 0.3 || o.inv > 0.4 ? 5 : 0) })).sort((a, b) => a.d - b.d)[0]; if (!t) { r.wd = [0, 0]; return; }
      const k = clamp(t.d / 6, 0, 0.6) * [0.3, 0.8, 1][L], x = t.o.x + t.o.vx * k - r.x, z = t.o.z + t.o.vz * k - r.z, d = Math.hypot(x, z) || 1; r.wd = [x / d, z / d]; if (t.d < 2.7 && mio.cool < 0.35 && r.cd <= 0 && Math.random() < [0.12, 0.3, 0.5][L]) r.want = performance.now(); return;
    }
    const am = cocos.filter((c) => c.on && (c.h || c.a)).map((c) => ({ q: c.h || c.a, sup: !c.h })), rd = [2.2, 1.1, 0.45][L]; let best = null;
    for (let i = -1; i < 14; i++) { const a = (i / 14) * Math.PI * 2, dx = i < 0 ? 0 : Math.cos(a), dz = i < 0 ? 0 : Math.sin(a), x = r.x + dx * 2.1, z = r.z + dz * 2.1, h = Math.hypot(x, z); let v = rand(0, rd) + (i < 0 ? 0.4 : 0) - Math.max(0, h - R + 1.5) * 1.9;
      for (const m of am) { const mx = m.q.x + m.q.vx * 0.25, mz = m.q.z + m.q.vz * 0.25, d = Math.hypot(x - mx, z - mz); v += Math.min(d, 5.5) * 1.35 - (d < 1.5 ? 4 : 0); }
      for (const [cx, cz, s] of ROCAS) if (Math.hypot(x - cx, z - cz) < 1 + s * 0.4) v -= 1.8; for (const o of ot) if (Math.hypot(x - o.x, z - o.z) < 1) v -= 0.5; if (!best || v > best.v) best = { v, dx, dz }; }
    r.wd = [best.dx, best.dz]; const cer = am.find((m) => Math.hypot(m.q.x - r.x, m.q.z - r.z) < 2); if (cer && r.cd <= 0 && r.lib <= 0 && Math.random() < [0.05, 0.16, 0.34][L]) r.want = performance.now();
  }
  // ---------- Física ----------
  function sim(dt, t) {
    if (J.borra > 0) { J.borra -= dt; if (J.borra <= 0) { stage.big(''); J.cartel = false; } }
    if (vivos().length > 1) { sig = sig.map((x) => x - dt); while (sig.length && Math.min(...sig) <= 0) { sig.splice(sig.indexOf(Math.min(...sig)), 1); if (cocos.filter((c) => c.on).length < cuantos()) cae(J.no); } } if (t > TOPE - 2 && !finT) finT = t;
    for (const r of rig) {
      for (const k of ['stun', 'inv', 'lib', 'dash', 'cd', 'pas']) r[k] = Math.max(0, (r[k] || 0) - dt);
      if (!r.alive) { r.agua = Math.min(1, r.agua + dt / 1.15); continue; }
      if (r.p.bot) { piensa(r, dt); r.ix = r.wd[0]; r.iz = r.wd[1]; }
      if (r.want > 0 && performance.now() - r.want < 220 && r.cd <= 0 && r.stun <= 0 && Math.hypot(r.ix, r.iz) > 0.2) { r.dash = DASH; r.cd = DESC; r.want = -1; sfx.whoosh(); splat(r.x, 0.2, r.z, '#ffe6b0', 6, 0.7); }
      const v = r.stun > 0 ? 0 : VEL * (lleva(r) ? CON : 1) * (r.dash > 0 ? 1.95 : 1), m = Math.min(1, Math.hypot(r.ix, r.iz)) || 0, h = Math.hypot(r.ix, r.iz) || 1, ac = 1 - Math.exp(-dt * (r.dash > 0 ? 20 : 11));
      r.vx += ((r.ix / h) * m * v - r.vx) * ac; r.vz += ((r.iz / h) * m * v - r.vz) * ac; r.kx *= Math.exp(-dt * 5); r.kz *= Math.exp(-dt * 5); r.x += (r.vx + r.kx) * dt; r.z += (r.vz + r.kz) * dt; r.vy -= 20 * dt; r.y = Math.max(0, r.y + r.vy * dt); if (r.y === 0) r.vy = Math.max(0, r.vy);
      for (const [x, z, s] of ROCAS) fuera(r, x, z, 0.42 + 0.72 * s); const d = Math.hypot(r.x, r.z); if (d > R - 0.35) { r.x *= (R - 0.35) / d; r.z *= (R - 0.35) / d; }
    }
    separa(rig, 0.4);
    for (const c of cocos) {
      if (!c.on) continue; if (c.h && c.n && c.cool > 0 && c.cool <= dt) { sfx.alert(); splat(c.h.x, 0.3, c.h.z, '#ff5f6e', 7, 0.8); J.envia?.(true); } c.cool = Math.max(0, c.cool - dt);
      if (!c.h) { c.cae -= dt; if (!c.a.alive) { c.on = false; sig.push(0.3); continue; } if (c.cae <= 0) { const r = c.a; c.a = null; c.n = 0; c.T = c.t = MECHA; c.tk = 0; c.h = r; c.cool = 0.5; sfx.kbonk(); r.stun = Math.max(r.stun, 0.2); J.envia?.(true); } continue; }
      c.t -= dt; const f = c.t / c.T; c.tk -= dt; if (c.tk <= 0) { c.tk = f > 0.55 ? 0.62 : f > 0.25 ? 0.36 : 0.16; tone(f > 0.25 ? 900 : 1250, 0.035, 'square', 0.05); } if (c.t <= 0) { explota(c); continue; }
      if (c.cool <= 0 && c.h.stun <= 0) for (const o of rig) if (o !== c.h && o.alive && o.lib <= 0 && o.inv <= 0 && !lleva(o) && Math.hypot(o.x - c.h.x, o.z - c.h.z) < TOCA) { pasa(c, o); break; }
    }
  }
  // ---------- Dibujo ----------
  const cam0 = new THREE.Vector3(); let cam = null;
  function pinta(dt, t) {
    tiembla = Math.max(0, tiembla - dt); if (cam) stage.camera.position.sub(cam0); cam0.set(rand(-1, 1), rand(-1, 1), 0).multiplyScalar(tiembla * 0.35); stage.camera.position.add(cam0); cam = true;
    fuego = fuego.filter((f) => { f.t += dt * 1.8; if (f.t >= 1) { stage.free(f.m); return false; } f.m.scale.setScalar(f.k * (0.3 + 0.9 * Math.sqrt(f.t))); f.m.position.y += dt * 1.2; f.m.material.opacity = 0.9 * (1 - f.t); return true; });
    for (const r of rig) {
      const u = r.u, sp = Math.hypot(r.vx, r.vz), tiene = r.alive && lleva(r); animateAnimal(r.a, t, 0, r.gana ? 2 : 0, 0); r.star.visible = r.alive && r.stun > 0.3; r.star.rotation.y = t * 7;
      if (!r.alive) { // Vuela en arco hasta el agua y se queda flotando
        const k = r.agua, y = k < 1 ? Math.sin(k * Math.PI) * 4.2 + lerp(0.6, -1, k) : -1 + Math.sin(t * 2.2 + r.i) * 0.08; r.a.position.set(lerp(r.x0, r.dx, k), y, lerp(r.z0, r.dz, k)); if (k >= 1 && !r.flo.visible) { r.flo.visible = true; splat(r.dx, 0, r.dz, '#d8f8ff', 18, 1.1); sfx.splash(); } r.sh.visible = false; r.a.rotation.set(k < 1 ? k * 12 : 0, k < 1 ? 0 : giro(r.a.rotation.y, 0, dt * 4), k < 1 ? 0 : Math.sin(t * 1.7 + r.i) * 0.1); u.arms[0].rotation.set(0, 0, -2.3 - Math.sin(t * 6) * 0.3); u.arms[1].rotation.set(0, 0, 2.3 + Math.sin(t * 6 + 1) * 0.3); continue; }
      r.a.position.set(r.x, r.y, r.z); r.sh.position.set(r.x, 0.03, r.z); r.sh.scale.setScalar(clamp(0.46 - r.y * 0.08, 0.2, 0.46)); parpadea(r, r.inv > 0 && r.stun <= 0, t);
      if (sp > 0.4 && r.stun <= 0) r.a.rotation.y = giro(r.a.rotation.y, Math.atan2(r.vx, r.vz), dt * 13); r.a.rotation.x = r.y > 0.1 ? r.a.rotation.x + dt * 9 : r.dash > 0 ? 0.35 : 0; r.a.rotation.z = r.stun > 0 && r.y <= 0.1 ? Math.sin(t * 17) * 0.15 : 0;
      trot(r, u, dt, r.stun > 0 ? 0 : sp, false); if (tiene) { u.arms[0].rotation.set(0, 0, -2.75); u.arms[1].rotation.set(0, 0, 2.75); }
    }
    for (const c of cocos) {
      c.g.visible = c.on; c.aro.visible = c.flecha.visible = c.on && !!c.h; c.carga.visible = c.on && !!c.h && c.n > 0 && c.cool > 0; c.som.visible = c.on && !c.h; if (!c.on) continue; const r = c.h || c.a, f = c.h ? clamp(c.t / c.T, 0, 1) : 1;
      if (!c.h) { const k = clamp(c.cae / 1.05, 0, 1); c.g.position.set(r.x, 2.25 + k * k * 11, r.z); c.som.position.set(r.x, 0.05, r.z); c.som.scale.setScalar(1.5 - k); c.cuerpo.rotation.set(k * 9, 0, 0); } else { const s = 0.5 * Math.abs(Math.sin(t * 8)) * (Math.hypot(r.vx, r.vz) > 0.5 ? 0.3 : 0.1); c.g.position.set(r.x, r.y + 2.2 + s, r.z); c.cuerpo.rotation.set(0, Math.sin(t * 2) * 0.4, Math.sin(t * 9) * 0.06); }
      const ur = c.h ? (f > 0.55 ? 3 : f > 0.25 ? 6.5 : 14) : 2, la = Math.pow(0.5 + 0.5 * Math.sin(t * ur * 2), 3), inf = 1 + (1 - f) * 0.34 + la * 0.1 * (1.3 - f); c.cuerpo.scale.setScalar(1.12 * inf); c.roja.material.opacity = la * (0.15 + 0.6 * (1 - f)); c.roja.visible = !!c.h;
      const n = Math.max(1, Math.ceil(f * 7)); c.cuerda.forEach((m, i) => { m.visible = i < n; }); const p = c.cuerda[n - 1].position; c.nuc.position.copy(p); c.chis.position.copy(p); c.chis.scale.setScalar(0.75 + 0.35 * Math.sin(t * 31) + (1 - f) * 0.4); if (c.h && Math.random() < dt * 14) splat(c.g.position.x + p.x, c.g.position.y + p.y, c.g.position.z, '#ffd23f', 1, 0.45);
      if (c.h) { c.aro.position.set(r.x, 0.045, r.z); { const es = c.carga.visible; c.aro.material.color.set(es ? '#2b3a6b' : '#ff2f4a'); c.aro.scale.setScalar(es ? 1.1 : 1 + 0.14 * Math.sin(t * ur)); if (es) { c.carga.position.set(r.x, 0.05, r.z); c.carga.scale.setScalar(1.1); c.carga.geometry.setDrawRange(0, 6 * Math.round(30 * (1 - c.cool / LIBRE))); } } const s = Math.max(1, Math.ceil(c.t)), b = 1 - (Math.ceil(c.t) - c.t), gr = (s > 3 ? 1.9 : 2.5) * (1 + 0.28 * Math.pow(b, 6)); if (c.s !== s) { c.s = s; c.flecha.material.map = cifra(s); } const la2 = clamp((-1.6 - r.z) / 1.4, 0, 1); c.lado = lerp(c.lado ?? 1, r.x > 1.5 ? -1 : r.x < -1.5 ? 1 : Math.sign(c.lado || 1), 0.12); c.flecha.position.set(r.x + la2 * 1.7 * c.lado, r.y + 4.1 - la2 * 1.7 + gr * 0.12, r.z); c.flecha.scale.set(gr, gr, 1); }
    }
  }
  return partido(stage, info, J);
}

// ---------- Mando ----------
const estilo = () => { if (document.getElementById('bocss')) return; const e = document.createElement('style'); e.id = 'bocss'; e.textContent = (self.PAz || String)('#cmg .cmgc.quema{background:radial-gradient(circle at 50% 40%,#ff7a2a,#c3183a 75%);animation:boq var(--v,.7s) infinite alternate}@keyframes boq{to{filter:brightness(1.35)}}#cmg .quema .pqst{font-size:clamp(20px,7cqmin - 2px,36px)}@container cmg (min-aspect-ratio:1/1){#cmg .cmgc .bon{top:56%}}#cmg .bon{position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);z-index:2;font:400 clamp(88px,42cqmin - 2px,228px)/1 "Lilita One",sans-serif;color:#fff;-webkit-text-stroke:10px #1d1b3a;paint-order:stroke fill;pointer-events:none}#cmg .bon.ya{color:#ffe14d}#cmg .pips{display:flex;gap:8px;justify-content:center;margin:0 0 .4em}#cmg .pips i{width:20px;height:20px;border-radius:50%;border:3px solid #fff;background:transparent}#cmg .pips i.on{background:#2fcf76}'); document.head.appendChild(e); };
export function ctrl(c) {
  const { el, g, mine, lv } = c; css(); estilo();
  if (c.first) { mandoCorre(c, 'bo', 'CORRE', 'Toca donde quieras y arrastra', '<div class="pips" id="bovi"></div><b class="bon" id="bon"></b>'); el.querySelector('#pqbt').style.setProperty('--g', 'radial-gradient(circle at 35% 30%,#ffe9a0,#ff9a2a 58%,#b8500c)'); g.pu = setInterval(() => { if (!g.mio) return; const n = performance.now(), q = [620, 360, 170][g.ca || 0]; if (n - (g.lv0 || 0) >= q) { g.lv0 = n; vibrate([45, 60, 80][g.ca || 0]); } }, 60); c.onLeave(() => { clearInterval(g.pu); el.classList.remove('quema'); }); }
  if (!lv) return; const mio = (lv.co || []).find((x) => x[0] === mine.id), vid = ((lv.vi || []).find((x) => x[0] === mine.id) || [0, 0])[1], fin = lv.ph === 'end', jug = lv.ph === 'go' || lv.ph === 'prac', tot = (lv.vi || []).length < 3 ? 3 : 2;
  g.mio = !!mio && jug; g.ca = mio ? mio[1] : 0; el.classList.toggle('quema', g.mio); el.style.setProperty('--v', ['.7s', '.4s', '.16s'][g.ca]);
  if (g.mio && !g.ant) { vibrate([60, 40, 120]); sfx.alert(); } if (g.ant && !g.mio && jug) { if (vid < g.vid || (lv.st || []).includes(mine.id)) vibrate([250, 60, 250]); else sfx.good(); } g.ant = g.mio; g.vid = vid;
  { const b = el.querySelector('#bon'), s = g.mio ? String(mio[2] || '') : ''; if (b.textContent !== s) { b.textContent = s; b.classList.toggle('ya', Number(s) <= 3); } }
  const k = `${vid}|${tot}`; if (g.pk !== k) { g.pk = k; el.querySelector('#bovi').innerHTML = Array.from({ length: tot }, (_, i) => `<i class="${i < vid ? 'on' : ''}"></i>`).join(''); }
  el.querySelector('#pqbt').classList.toggle('vac', (lv.re || []).includes(mine.id) || (vid <= 0 && lv.ph === 'go'));
  estado(el, fin ? 'Mira la pantalla' : vid <= 0 && lv.ph === 'go' ? 'Al agua. ¡Anima a los demás!' : g.mio ? (mio[3] ? `Podrás pasarlo en ${mio[3]}` : '¡TIENES EL COCO! Acércate a alguien') : (lv.st || []).includes(mine.id) ? '¡Ay!' : jug ? 'Huye de quien lleve el coco' : '¡Preparados!', vid <= 0 && lv.ph === 'go' ? 'mal' : g.mio ? 's' : '');
}

// El galeón y la balsa (1 contra todos): quien va solo dispara cocos desde un galeón y los demás llevan tablas a su balsa para escapar antes de que se
// acabe el tiempo. Un coco que cae cerca aturde y manda la tabla volando de vuelta al barco. Con el botón se rueda, y rodando no te dan. Versión sorpresa «Cocos
// rodantes» (mg.vr = 1): al caer, los cocos siguen rodando hacia la balsa y tiran a quien pillen.
import * as THREE from './vendor/three.module.min.js';
import { bag, turned, tube, cbox, motes, paint, skin, D } from './mg-mates.js';
import { animateAnimal } from './scene.js';
import { sfx, tone, hiss } from './sfx.js';
import { rand, clamp, lerp, vibrate } from './mgkit.js';
import { css, splats, trot, giro, fuera, separa, mandoCorre, estado, conBarra, carga } from './mgequipo.js';
import { SOL, lisa, disco, isla, pintaArena, cosas, figuras, nivel, suelta, leeMando, partido, camara, letreros, barritas, parpadea } from './mgisla.js';
import { decorado, cieloCoco, gaviotas, LUZ, PAL } from './decor.js';
import { hacia, sigue } from './mgmalo.js';
import { mandoDedo, vistaFija, VACIO, cinta, aro, r2, lee } from './mguno.js';
import { performance } from './reloj.js';

const HX = 8, Z0 = -4.2, Z1 = 4.7, BX = 1.8, BZ = 7.5, GZ = -10.1;   // medio ancho del campo, fondo y orilla, medio ancho de la balsa, dónde está ella y dónde el galeón
const TOT = { 1: 4, 2: 6, 3: 7 }, CARGA = { 1: 1.38, 2: 0.84, 3: 0.7 }, VUELO = 0.95, RAD = 1.25, TOPE = 60;   // tablas y segundos entre disparos según cuántos corren, lo que tarda en caer un coco y a cuánto alcanza
const VEL = 4, CON = 2.65, ATUR = 1.5, INV = 1, RUEDA = 0.32, DESC = 2.6, BOCA = [0, 3.15, GZ + 1.5];   // velocidad sin tabla y con ella, aturdido, sin que te den después, lo que dura rodar, lo que se tarda en poder repetirlo y la boca del cañón
const MONT = [[-6, -3.3], [0, -3.6], [6, -3.3]], ROCAS = [[-3.1, -1, 0.72], [3.1, -1, 0.72], [-5.2, 2.4, 0.6], [5.2, 2.4, 0.6], [0, 1, 0.66]];

// ---------- El galeón, de lado, con sus velas, su castillo y sus cañones ----------
function galeon() {
  const g = new THREE.Group(), B = bag(SOL), F = bag(SOL), M = '#9a5f34', O = '#6b3d20', N = 26;
  const ancho = (u) => (u < 0 ? 1.5 * (1 - 0.3 * u * u) : 1.5 * Math.sqrt(Math.max(0, 1 - u ** 2.6))), alto = (u) => 2.05 + 0.75 * u * u, pan = (u, k) => { const w = ancho(u) * (0.42 + 0.58 * Math.sin(k * 1.45)), y = -0.75 + (alto(u) + 0.75) * k; return [u * (5.2 + k * 1.1), y, w]; };
  const cols = [O, '#7d4826', M, '#a96c3c', '#c9473f', M, '#b87a45', '#ffcf4a'], ks = [0, 0.2, 0.34, 0.48, 0.62, 0.72, 0.86, 0.96, 1];
  for (const s of [1, -1]) for (let j = 0; j < 8; j++) { const L = []; for (let i = 0; i <= N; i++) { const u = -1 + (2 * i) / N, a = pan(u, ks[j]), b = pan(u, ks[j + 1]), f = j === 7 ? 0.06 : 0; L.push(s > 0 ? [[a[0], a[1], a[2] + f], [b[0], b[1], b[2] + f]] : [[a[0], a[1], -a[2] - f], [b[0], b[1], -b[2] - f]].reverse()); } B.add(cinta(L), cols[j], [0, 0, 0], 1, null, { jit: 0.05 }); }
  B.add(cbox(9.2, 0.1, 2.5, 0.03), '#d9a766', [-0.6, 1.86, 0], 1, null, { jit: 0.06 }); for (let i = -4; i <= 4; i++) B.add(D.box, '#b98349', [-0.6, 1.93, i * 0.29], [9.1, 0.02, 0.03]);
  // Castillo de popa con ventanas y farol, y el de proa con el mascarón
  B.add(cbox(2.9, 1.25, 2.5, 0.08), M, [-4.7, 3.1, 0], 1, null, { low: O }).add(cbox(3.1, 0.18, 2.7, 0.05), '#ffcf4a', [-4.7, 3.78, 0]).add(cbox(1.7, 0.8, 1.9, 0.08), '#a96c3c', [4.35, 2.9, 0], 1, null, { low: O }).add(cbox(1.85, 0.14, 2.05, 0.05), '#ffcf4a', [4.35, 3.34, 0]);
  for (let i = 0; i < 3; i++) B.add(cbox(0.56, 0.62, 0.1, 0.03), '#ffcf4a', [-5.6 + i * 0.9, 3.12, 1.27]).add(D.box, '#7fe0ff', [-5.6 + i * 0.9, 3.12, 1.33], [0.4, 0.46, 0.04], null, { glow: 1 }).add(D.box, '#6b3d20', [-5.6 + i * 0.9, 3.12, 1.36], [0.04, 0.46, 0.03]);
  for (let i = 0; i < 7; i++) B.add(D.cyl, '#e0b07a', [-6 + i * 0.44, 4.05, 1.26], [0.045, 0.4, 0.045]); B.add(D.box, '#ffcf4a', [-4.7, 4.28, 1.26], [2.95, 0.09, 0.1]);
  B.add(D.cyl, O, [-6.1, 4.45, 0], [0.06, 1.4, 0.06]).add(D.ball, '#ffe28a', [-6.1, 5.25, 0], [0.26, 0.34, 0.26], null, { glow: 1.15 }).add(D.cone, '#c9473f', [-6.1, 5.66, 0], [0.32, 0.26, 0.32]);
  B.add(D.cyl, '#7d4826', [6.5, 3.5, 0], [0.12, 2.9, 0.12], [0, 0, -1.02]).add(D.ball, '#8a5a34', [5.95, 2.45, 0], [0.42, 0.44, 0.42]).add(D.dot, '#2e1a0e', [6.3, 2.55, 0.12], 0.08).add(D.dot, '#2e1a0e', [6.3, 2.55, -0.12], 0.08);
  // Portillas con cañones de adorno (el de verdad va arriba, en el centro)
  for (const x of [-3.1, -1.7, 1.7, 3.1]) B.add(cbox(0.62, 0.56, 0.08, 0.03), '#3a2114', [x, 1.02, 1.42]).add(cbox(0.66, 0.1, 0.34, 0.03), '#c9473f', [x, 1.36, 1.55], 1, [-0.5, 0, 0]).add(D.cyl, '#4a4f63', [x, 1.0, 1.62], [0.15, 0.42, 0.15], [Math.PI / 2, 0, 0]).add(D.ring, '#5d6380', [x, 1.0, 1.84], [0.15, 0.15, 0.15]);
  // Palos, vergas y velas hinchadas, con el coco en la mayor
  const vela = (w, h, b) => { const q = new THREE.PlaneGeometry(w, h, 10, 7), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / (w / 2), v = p.getY(i) / (h / 2); p.setZ(i, b * (1 - u * u) * (1 - 0.55 * v * v)); p.setX(i, p.getX(i) * (1 - 0.1 * (v + 1) * 0.5)); } q.computeVertexNormals(); return q; };
  for (const [x, h, w, k] of [[-2.7, 6.4, 3, 0], [0.55, 7.6, 3.7, 1], [3.5, 5.8, 2.6, 0]]) {
    B.add(D.cyl, '#7d4826', [x, 1.9 + h / 2, -0.35], [0.14, h, 0.14], null, { low: O }); for (const [y, q] of [[1.9 + h * 0.36, w * 1.08], [1.9 + h * 0.74, w * 0.86], [1.9 + h * 0.97, w * 0.62]]) B.add(D.cyl, O, [x, y, -0.2], [0.075, q, 0.075], [0, 0, Math.PI / 2]);
    for (const [a, b, q] of [[0.36, 0.74, w], [0.74, 0.97, w * 0.78]]) { const e = h * (b - a) - 0.18, y = 1.9 + h * (a + b) * 0.5; F.add(vela(q, e, 0.5), '#fff4dc', [x, y, -0.1], 1, null, { low: '#e6cfa4' }); for (const s of [-0.62, 0.62]) F.add(vela(q * 0.13, e, 0.1), '#ff6f61', [x + s * q * 0.5, y, 0.24], 1); }
    if (k) { const y = 1.9 + h * 0.55; B.add(D.ball, '#8a5a34', [x, y, 0.42], [0.72, 0.72, 0.12], null, { low: '#5f381e' }); for (const [a, b] of [[-0.24, 0.14], [0.24, 0.14], [0, -0.2]]) B.add(D.ball, '#2e1a0e', [x + a, y + b, 0.55], [0.13, 0.15, 0.05]); }
    F.add(cinta([[[0, 0, 0], [0, 0.42, 0]], [[0.5, 0.05, 0.08], [0.5, 0.4, 0.08]], [[1, 0.13, -0.05], [1, 0.32, -0.05]]]), k ? '#ff3d7f' : '#3f8cff', [x, 1.9 + h + 0.02, -0.35], 1);
  }
  for (const [a, b] of [[[-2.7, 7.6, -0.35], [-5.9, 3.9, 0]], [[0.55, 8.9, -0.35], [-2.7, 5, -0.35]], [[0.55, 8.9, -0.35], [3.5, 5, -0.35]], [[3.5, 7.2, -0.35], [7.4, 4.2, 0]]]) B.add(tube([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.2, (a[2] + b[2]) / 2], b], 0.022, 10, 4), '#3a2a20');
  B.add(turned([[0, 0], [0.5, 0], [0.62, 0.42], [0.56, 0.5], [0, 0.42]], 12), '#a96c3c', [0.55, 6.1, -0.35]); g.add(B.mesh({ ink: 0.0032 }), F.mesh({ ink: 0.003, two: true })); return g;
}
const canon = () => { const g = new THREE.Group(), pie = bag(SOL), tub = bag(SOL), t = new THREE.Group(); pie.add(cbox(0.9, 0.42, 1, 0.06), '#a96c3c', [0, 0.36, -0.15], 1, null, { low: '#6b3d20' }); for (const s of [-1, 1]) for (const z of [-0.45, 0.25]) pie.add(D.cyl, '#6b3d20', [s * 0.5, 0.2, z], [0.2, 0.1, 0.2], [0, 0, Math.PI / 2]).add(D.dot, '#ffcf4a', [s * 0.56, 0.2, z], 0.07); tub.add(turned([[0, -0.6], [0.3, -0.56], [0.36, -0.3], [0.3, 0.5], [0.27, 1], [0.35, 1.02], [0.35, 1.2], [0.22, 1.2], [0.2, 0.7], [0, 0.7]], 14).rotateX(Math.PI / 2), '#565c78', [0, 0, 0], 1, null, { low: '#343950' }).add(D.ring, '#ffcf4a', [0, 0, 0.42], [0.31, 0.31, 0.5]).add(D.ball, '#ffcf4a', [0, 0, -0.68], 0.13); t.add(tub.mesh({ ink: 0.0032 })); t.position.y = 0.72; g.add(pie.mesh({ ink: 0.0032 }), t); return { g, t }; };

export async function play(stage, info) {
  css();
  const { mg } = info, S = stage.scene, RODAN = mg.vr === 1, ESP = info.espejo, lv = nivel(info), world = new THREE.Group(), clock = { value: 0 }, splat = splats(stage), let3 = letreros(stage, world), SOLO = mg.tm[0][0], NC = mg.tm[1].length, N = TOT[NC] || 7, REC = (CARGA[NC] || 0.7) * (RODAN ? 1.34 : 1);
  S.background = new THREE.Color('#9fe3ff'); S.add(world); isla(world, clock, 10.4, 5.2, 2.8); cieloCoco(world, 'dia', { y: 13 });
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(19.6, 10).rotateX(-Math.PI / 2), skin(paint(1568, 800, (c, w, h) => { pintaArena(c, w, h, '#ffe2a0', 21); const px = (x) => ((x + 9.8) / 19.6) * w, pz = (z) => ((z + 5) / 10) * h; for (const [x, z] of MONT) { c.fillStyle = 'rgba(214,160,86,.45)'; c.beginPath(); c.ellipse(px(x), pz(z), 108, 62, 0, 0, 7); c.fill(); } c.fillStyle = '#f6c878'; c.beginPath(); c.moveTo(px(-1.1), pz(5)); c.quadraticCurveTo(px(-1.6), pz(1.6), px(-0.7), pz(-0.2)); c.lineTo(px(0.7), pz(-0.2)); c.quadraticCurveTo(px(1.6), pz(1.6), px(1.1), pz(5)); c.fill(); c.fillStyle = '#ff7f5a'; for (let i = 0; i < 3; i++) { const y = pz(2.6 + i * 0.7), q = 34 + i * 6; c.beginPath(); c.moveTo(px(0) - q, y); c.lineTo(px(0), y + 26); c.lineTo(px(0) + q, y); c.lineTo(px(0) + q, y + 15); c.lineTo(px(0), y + 41); c.lineTo(px(0) - q, y + 15); c.fill(); } }))); m.position.y = 0.004; world.add(m); }
  // ---------- La cala: palmeras, restos de un naufragio, barriles y banderines ----------
  { const d = decorado(LUZ.dia, 31), { B } = d; for (const s of [-1, 1]) { d.prado(s * 10.2, -1.4, 1.5, 2.6); d.palmera(s * 10.3, -3, 4.8, 1.2, s > 0 ? 0.3 : 2.8, 1.25).palmera(s * 10.7, 0.8, 4, 1, s > 0 ? 0.5 : 2.6, 1.1).mata(s * 9.6, -2, 0.7, 0, 2).helecho(s * 10, 1.9, 0.8).flores(s * 9.7, 0.2, 0.6, 6).roca(s * 10.6, 3.2, 0.9).barril(s * 9.2, -4, 0.85).caja(s * 8.7, -4.6, 0.7, 0.3 * s).cubo(s * 9.1, 3.8, s > 0 ? '#2f9bff' : '#ff5f6e').estrella(s * 7.4, 4.9, 0.28).antorcha(s * 2.6, 4.9, 1.5); }
    for (const [x, z] of MONT) { for (let i = -1; i <= 1; i += 2) B.add(D.cyl, PAL.corteza, [x + i * 0.95, 0.42, z - 0.72], [0.1, 0.9, 0.1], [0.1, 0, i * 0.16], { low: PAL.cortezaBaja }); B.add(D.cyl, PAL.corteza, [x, 0.12, z - 0.62], [0.1, 1.9, 0.1], [0, 0, Math.PI / 2], { low: PAL.cortezaBaja }); }
    for (const [x, z, s] of ROCAS) cosas(B).roca(x, z, s * 1.35); d.conchas(-7, 4.1, 1.4, 6).conchas(7, 3.9, 1.4, 6).barca(-13.4, 5.4, 0.6, 1.1, '#3f9bff').boya(12.6, 6.6, 0.6).boya(-8.4, 8.2, 0.5).horizonte(-46, 1); d.mete(world, clock); }
  const barco = galeon(), can = canon(), nave = new THREE.Group(); can.g.position.set(0, 1.95, 1.05); nave.add(barco, can.g); nave.position.set(0, 0, GZ); world.add(nave, gaviotas(world, clock, 8, -26));
  { const e = new THREE.Mesh(aro(0.9, 1), lisa('#ffffff', 0.55)); e.scale.set(6.7, 1, 1.9); e.position.set(0, -0.36, GZ); world.add(e); }
  world.add(motes(clock, { n: 18, box: [-9, 9, 0.6, 5, -5, 5], vel: [0.3, 0.04, 0], cols: ['#ffffff', '#fff1c9'], alpha: 0.7 }));
  // ---------- La balsa: troncos atados, el hueco de cada tabla y una vela que sube con cada una ----------
  const balsa = new THREE.Group(), velaB = new THREE.Group(), PASO = (BX * 2 - 0.2) / N; { const B = bag(SOL); for (let i = 0; i < 6; i++) B.add(D.cyl, i % 2 ? '#c08a50' : '#b07a42', [0, 0, -1.05 + i * 0.42], [0.2, BX * 2 + 0.5 + (i % 3) * 0.16, 0.2], [0, 0, Math.PI / 2], { low: '#7a4c26' }); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) B.add(D.ring, '#f3e2b8', [s * (BX + 0.02), 0, -1.05 + i * 0.42], [0.22, 0.22, 0.5], [0, Math.PI / 2, 0]); B.add(D.cyl, '#8a5a32', [-BX - 0.05, 1.3, -0.7], [0.075, 2.7, 0.075]).add(D.dot, '#ffd23f', [-BX - 0.05, 2.7, -0.7], 0.13); balsa.add(B.mesh({ ink: 0.003 })); const F = bag(SOL); F.add(cinta([[[0, 0, 0], [0, 1.3, 0]], [[0.5, 0.05, 0.12], [0.5, 1.12, 0.12]], [[1.05, 0.14, 0.02], [1.05, 0.9, 0.02]]]), '#ff6f61', [0, 0, 0], 1); velaB.add(F.mesh({ ink: 0.003, two: true })); velaB.position.set(-BX, 1.25, -0.7); balsa.add(velaB); }
  balsa.position.set(0, -0.28, BZ); world.add(balsa);
  const base = (() => { const B = bag(SOL); B.add(cbox(PASO * 0.86, 0.11, 2.2, 0.03), '#e8b46a', [0, 0, 0], 1, null, { jit: 0.05, low: '#b07a3c' }); for (const z of [-0.85, 0.85]) B.add(D.dot, '#6b4a30', [0, 0.06, z], [0.045, 0.02, 0.045]); return B.mesh({ ink: 0.003 }); })(), tabs = Array.from({ length: N }, (_, i) => { const m = suelta(i ? base.clone() : base); world.add(m); return { i, m, e: 0, x: 0, z: 0, r: -1, s: 0, k: 1 }; });
  const huecos = Array.from({ length: N }, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(PASO * 0.72, 2).rotateX(-Math.PI / 2), lisa('#ffffff', 0.34)); m.position.set((i - (N - 1) / 2) * PASO, 0.215, 0); m.renderOrder = 1; balsa.add(m); return m; });
  // ---------- Cocos disparados (con su sombra roja) y la mira de quien dispara, que solo ve su móvil ----------
  const MAR = lisa('#ff2f4e', 0.42), ARO = lisa('#ff2f4e', 0.95), gA = aro(0.86, 1), cocoM = (() => { const B = bag({ ...SOL, seed: 3 }); B.add(D.ball, '#8a5a34', [0, 0, 0], 0.36, null, { low: '#5a3820' }); for (const [x, y] of [[-0.11, 0.07], [0.11, 0.07], [0, -0.09]]) B.add(D.dot, '#2e1a0e', [x, y, 0.33], [0.06, 0.07, 0.04]); return B.mesh({ ink: 0.0032 }); })();
  const mira = new THREE.Group(), mAro = new THREE.Mesh(aro(0.86, 1), lisa('#ffd23f', 0.95)), mCar = new THREE.Mesh(disco, lisa('#ffd23f', 0.3)); mira.add(mAro, mCar); mira.position.y = 0.05; mira.visible = false; world.add(mira); mAro.material.depthTest = mCar.material.depthTest = false; mira.renderOrder = 6;
  const rig = figuras(stage, info, world, 0.8), byPid = new Map(rig.map((r) => [r.p.id, r])), jefe = byPid.get(SOLO), cor = rig.filter((r) => r !== jefe), T = { x: 0, z: 1, f: 0, s: null, cd: 0, n: 0, retro: 0, pend: 0 }; let tiros = [], ruedan = [], puestas = 0, huye = 0, ultHud = '';
  camara(stage, 1.62, 15.1, 18, [0, 0.2, -0.05], 1, 1.9); const bar1 = barritas(stage, world, NC);
  const J = {
    id: 'galeon', world, rig, T: TOPE, clock, ms: 80, titulo: RODAN ? '¡Cocos rodantes!' : 'El galeón y la balsa', sub: `Llevad ${N} tablas a la balsa`, ayuda: 'Coged las tablas y llevadlas a la balsa · RUEDA esquiva los cocos', ya: '¡Fuego!',
    prepara() {
      for (const s of [...tiros, ...ruedan]) quita(s); tiros = []; ruedan = []; puestas = 0; huye = 0; Object.assign(T, { x: 0, z: 1, f: 0, cd: 0.9, retro: 0 }); balsa.position.set(0, -0.28, BZ); balsa.rotation.set(0, 0, 0);
      tabs.forEach((t, i) => { const k = N === 7 ? [0, 0, 1, 1, 1, 2, 2][i] : N === 6 ? [0, 0, 1, 1, 2, 2][i] : [0, 1, 1, 2][i], n = tabs.slice(0, i).filter((o) => o.mo === k).length; Object.assign(t, { e: 0, mo: k, n, x: MONT[k][0], z: MONT[k][1], r: -1, s: 0, k: 1 }); }); 
      cor.forEach((r, i) => Object.assign(r, { x: (i - (NC - 1) / 2) * 2.6, z: 2.6, y: 0, vx: 0, vz: 0, ix: 0, iz: 0, stun: 0, inv: 0, rod: 0, dc: 0, want: -1, tb: null, nt: 0, ob: null, wd: [0, 0], an: 0, mira: Math.PI, ve: new Map() })); cor.forEach((r) => { r.a.rotation.set(0, Math.PI, 0); parpadea(r, false); });
    },
    marca: () => ['¡Fuego!', `${puestas}/${N}`], lider: () => [], acaba: () => puestas >= N, valor: (id) => { const v = puestas >= N; return id === SOLO ? (v ? 0 : 1) : v ? 1 : 0; },
    vivo: () => ({ ga: cor.map((r) => [r.p.id, r.tb ? 1 : 0, r.stun > 0 ? 1 : 0, Math.round(r.dc * 10)]), nt: [puestas, N], ...(jefe.p.bot && !info.dedo ? {} : { gc: cor.map((r) => [r2(r.x), r2(r.z), r.rod > 0 ? 1 : 0]), gt: tabs.map((t) => [t.e, r2(t.x0 || 0), r2(t.z0 || 0), t.r, t.s]), gs: tiros.map((s) => [s.n, r2(s.x), r2(s.z), Math.round((VUELO - s.t) * 100)]), gr: ruedan.map((s) => [s.n, r2(s.x), r2(s.z)]), cd: Math.round(T.cd * 100) }) }),
    final: () => (puestas >= N ? { big: '¡Han escapado!', sub: 'La balsa ya navega' } : { big: `¡${jefe.p.nm} gana!`, sub: N - puestas === 1 ? 'Faltaba una tabla' : `Faltaban ${N - puestas} tablas` }), sim, pinta,
    cierre: async () => { const t0 = performance.now(); while (stage.alive && performance.now() - t0 < (puestas >= N ? 2300 : 700)) await new Promise((r) => requestAnimationFrame(r)); },
  };
  info.input = (pid, mi) => { const r = byPid.get(pid); if (!r || r.p.bot || mi?.k !== 'ga') return; if (r !== jefe) return leeMando(r, mi); T.x = clamp(Number(mi.x) || 0, -HX, HX); T.z = clamp(Number(mi.z) || 0, Z0, BZ); T.f = mi.f ? 1 : 0; const s = Number(mi.s) || 0; if (T.s !== null && s !== T.s) T.pend = performance.now(); T.s = s; };
  info.onSeat = (pid) => { const r = byPid.get(pid); if (r) { r.ix = r.iz = 0; r.jn = null; } if (r === jefe) { T.f = 0; T.s = null; } };
  const quita = (s) => { if (s.m) world.remove(s.m); if (s.a) world.remove(s.a); if (s.c) world.remove(s.c); }, sitio = (i) => (i - (N - 1) / 2) * PASO;
  const nuevo = (n, x, z, t = 0) => { const s = { n, x, z, t, m: suelta(cocoM.clone()), a: new THREE.Mesh(gA, ARO), c: new THREE.Mesh(disco, MAR) }; s.a.position.set(x, 0.05, z); s.c.position.set(x, 0.045, z); s.a.scale.setScalar(RAD); world.add(s.m, s.a, s.c); tiros.push(s); T.retro = 1; return s; };
  function dispara(x, z) { T.cd = REC; T.pend = 0; nuevo(++T.n, x, z); tone(110, 0.2, 'sine', 0.34, 0, 46); hiss(0.22, 0.22, 'lowpass', 900, 0, 200); sfx.whoosh(); splat(0, 3.1, GZ + 2.6, '#ffffff', 7, 0.9); J.envia?.(true); }
  // Un coco le da a alguien: cae al suelo y suelta la tabla
  function dale(r, x, z) {
    if (r.inv > 0 || r.rod > 0 || r.stun > 0) return false; const dx = r.x - x, dz = r.z - z, d = Math.hypot(dx, dz) || 1; r.stun = ATUR; r.inv = ATUR + INV; r.vx = (dx / d) * 5; r.vz = (dz / d) * 3; if (r.tb) { Object.assign(r.tb, { e: 1, x0: r.x, z0: r.z, r: -1, k: 0 }); r.tb = null; r.ob = null; }
    sfx.kbonk(); let3.pon('¡Coco!', r.x, 2.2, r.z, '#ff8fa8'); J.envia?.(true); return true;
  }
  function cae(s) { quita(s); splat(s.x, 0.15, s.z, s.z > Z1 + 0.6 ? '#d8f8ff' : '#f2d28c', 14, 1); sfx.crash(); for (const r of cor) if (Math.hypot(r.x - s.x, r.z - s.z) < RAD + 0.12) dale(r, s.x, s.z); if (RODAN && s.z < Z1 - 0.8) { const dx = clamp(s.x * 0.35, -1.2, 1.2) - s.x, dz = Z1 + 1 - s.z, d = Math.hypot(dx, dz) || 1; ruedan.push({ n: s.n, x: s.x, z: s.z, vx: (dx / d) * 4.7, vz: (dz / d) * 4.7, t: 1.05, m: s.m }); world.add(s.m); } }
  // ---------- Bots ----------
  function apunta(dt) {
    const L = lv(jefe.p); T.esp = (T.esp ?? 0.6) - dt; if (T.cd > 0 || T.esp > 0) return; T.esp = [0.75, 0.32, 0.08][L] * rand(0.6, 1.5);
    const r = cor.filter((q) => q.stun <= 0 && q.inv <= 0.35).map((q) => ({ q, v: (q.tb ? 3 : 0) + q.z * 0.18 + rand(0, 2.2) - (tiros.some((s) => Math.hypot(s.x - q.x, s.z - q.z) < 1.4) ? 2 : 0) })).sort((a, b) => b.v - a.v)[0]?.q; if (!r) return;
    const k = [0.35, 0.72, 0.95][L], e = [1.5, 0.95, 0.5][L], x = clamp(r.x + r.vx * VUELO * k + rand(-e, e), -HX, HX), z = clamp(r.z + r.vz * VUELO * k + rand(-e, e), Z0, Z1 + 0.9); T.x = x; T.z = z; info.dedo?.sigue(jefe.p.id, [['mapa', '#unm', [x, z], [x, z], 150]]); dispara(x, z);
  }
  function corre(r, dt) {
    const L = lv(r.p); r.nt -= dt;
    if (r.nt <= 0) {
      r.nt = [0.4, 0.24, 0.13][L] * rand(0.7, 1.3); let tx, tz; if (r.tb) { tx = clamp(r.x, -BX * 0.7, BX * 0.7); tz = Z1 + 0.4; } else { const l = tabs.filter((t) => t.e < 1).map((t) => ({ t, d: Math.hypot(t.x - r.x, t.z - r.z) + (cor.some((o) => o !== r && !o.tb && o.ob === t) ? 3 : 0) })).sort((a, b) => a.d - b.d)[0]; if (l) { r.ob = l.t; tx = l.t.x; tz = l.t.z; } else { tx = r.i - 1.5; tz = 1.6; } }
      let dx = tx - r.x, dz = tz - r.z, d = Math.hypot(dx, dz); if (d < 0.15) { r.wd = [0, 0]; } else { dx /= d; dz /= d; for (const [x, z, q] of ROCAS) { const ax = x - r.x, az = z - r.z, al = ax * dx + az * dz, la = ax * dz - az * dx, an = q + 0.55; if (al > 0 && al < 1.9 && al < d && Math.abs(la) < an) { const s = la > 0 ? -1 : 1, w = 1.25 * (1 - al / 2.6); dx += dz * s * w; dz -= dx * s * w * 0.4; const h = Math.hypot(dx, dz) || 1; dx /= h; dz /= h; } } r.wd = [dx, dz]; }
      // Un coco que le va a caer encima: se aparta de lado, o rueda si ya no da tiempo
      for (const s of [...tiros, ...ruedan]) { const q = s.vx === undefined, t = q ? VUELO - s.t : 0.35, sx = q ? s.x : s.x + s.vx * 0.3, sz = q ? s.z : s.z + s.vz * 0.3, x = r.x + r.vx * t, z = r.z + r.vz * t, f = Math.hypot(sx - x, sz - z); if (!r.ve.has(s.n)) r.ve.set(s.n, Math.random() < [0.3, 0.6, 0.86][L]); if (f > RAD + 0.35 || t > [0.45, 0.6, 0.78][L] || !r.ve.get(s.n)) continue; let ax = r.x - sx, az = r.z - sz; const h = Math.hypot(ax, az); if (h < 0.2) { ax = -r.vz || 1; az = r.vx; } const m = Math.hypot(ax, az) || 1; r.wd = [ax / m, az / m]; if (t < 0.4 && h < RAD && r.dc <= 0 && Math.random() < [0.2, 0.5, 0.85][L]) r.want = performance.now(); break; }
    }
    r.ix = r.wd[0]; r.iz = r.wd[1];
  }
  // ---------- En el móvil de quien dispara ----------
  if (ESP) {
    const Z = 0.095; ESP.apunta = (x, z, f) => { T.x = x; T.z = z; T.f = f; mira.visible = true; };
    J.recibe = (l) => {
      (l.ga || []).forEach(([, , st, dc], i) => { const r = cor[i], q = l.gc?.[i]; if (!r || !q) return; hacia(r, lee(q[0]), lee(q[1]), 0, Z); if (st && !(r.stun > 0)) { let3.pon('¡Coco!', r.x, 2.2, r.z, '#ff8fa8'); vibrate([30, 30, 90]); } r.stun = st ? 0.4 : 0; r.inv = 0; if (q[2] && !(r.rod > 0)) r.rod = RUEDA; r.dc = dc / 10; });
      (l.gt || []).forEach(([e, x, z, q, s], i) => { const t = tabs[i]; if (!t) return; if (e === 1 && t.e !== 1) t.k = 0; if (e === 3 && t.e !== 3) t.k = 0; Object.assign(t, { e, x0: lee(x), z0: lee(z), r: q, s }); }); cor.forEach((r, i) => { r.tb = tabs.find((t) => t.e === 2 && t.r === i) || null; });
      if (l.nt) puestas = l.nt[0]; const vi = new Set((l.gs || []).map((s) => s[0])); for (const s of tiros) if (!vi.has(s.n) && s.t < VUELO - 0.3) s.t = VUELO - 0.05; for (const [n, x, z, q] of l.gs || []) if (!tiros.some((s) => s.n === n) && n > (T.vis || 0)) { T.vis = n; nuevo(n, lee(x), lee(z), VUELO - q / 100); }
      const vr = new Map((l.gr || []).map((s) => [s[0], s])); ruedan = ruedan.filter((s) => { if (vr.has(s.n)) return true; quita(s); return false; }); for (const [n, x, z] of l.gr || []) { let s = ruedan.find((q) => q.n === n); if (!s) { s = { n, x: lee(x), z: lee(z), t: 1, m: suelta(cocoM.clone()) }; world.add(s.m); ruedan.push(s); } hacia(s, lee(x), lee(z), 0, Z); } T.cd = (l.cd || 0) / 100;
    };
    J.sigue = (dt) => { for (const r of cor) { sigue(r, dt); r.rod = Math.max(0, r.rod - dt); r.stun = Math.max(0, r.stun - dt * 0.2); } T.cd = Math.max(0, T.cd - dt); tiros = tiros.filter((s) => { s.t += dt; if (s.t < VUELO) return true; quita(s); splat(s.x, 0.15, s.z, '#f2d28c', 12, 1); return false; }); for (const s of ruedan) sigue(s, dt); };
    const pre = J.prepara; J.prepara = () => { pre(); T.vis = 0; cor.forEach((r) => { r.e1 = null; }); }; vistaFija(stage, [[-HX, 0, Z0], [HX, 0, Z0], [-HX + 0.4, 0, Z1 + 0.4], [HX - 0.4, 0, Z1 + 0.4], [0, 0, BZ + 1.2], [0, 3.4, GZ + 1.6]], 46, VACIO);
  }
  // ---------- Lo que pasa ----------
  function sim(dt) {
    for (const t of tabs) if (t.e === 1 && t.k >= 1) t.e = 0;
    T.cd = Math.max(0, T.cd - dt); if (jefe.p.bot) apunta(dt); else if (T.cd <= 0 && (T.f || (T.pend && performance.now() - T.pend < 350))) dispara(T.x, T.z);
    tiros = tiros.filter((s) => { s.t += dt; if (s.t < VUELO) return true; cae(s); return false; });
    ruedan = ruedan.filter((s) => { s.t -= dt; s.x += s.vx * dt; s.z += s.vz * dt; for (const r of cor) if (Math.hypot(r.x - s.x, r.z - s.z) < 0.72) dale(r, s.x - s.vx * 0.2, s.z - s.vz * 0.2); if (s.t > 0 && s.z < Z1 + 0.7) return true; splat(s.x, 0.1, s.z, '#f2d28c', 6, 0.8); quita(s); return false; });
    cor.forEach((r, i) => {
      for (const k of ['stun', 'inv', 'rod', 'dc']) r[k] = Math.max(0, r[k] - dt); if (r.p.bot) corre(r, dt); const h = Math.hypot(r.ix, r.iz), m = Math.min(1, h);
      if (r.want > 0 && performance.now() - r.want < 200 && r.rod <= 0 && r.dc <= 0 && r.stun <= 0) { r.want = -1; r.rod = RUEDA; r.dc = DESC; r.dir = h > 0.15 ? [r.ix / h, r.iz / h] : [Math.sin(r.mira), Math.cos(r.mira)]; sfx.whoosh(); splat(r.x, 0.1, r.z, '#f2d28c', 5, 0.6); J.envia?.(true); }
      if (r.rod > 0) { const v = r.tb ? 6.2 : 8.2; r.vx = r.dir[0] * v; r.vz = r.dir[1] * v; } else { const v = r.stun > 0 ? 0 : r.tb ? CON : VEL, ac = 1 - Math.exp(-dt * (r.stun > 0 ? 5 : 12)); r.vx += ((h > 0.05 ? (r.ix / h) * m * v : 0) - r.vx) * ac; r.vz += ((h > 0.05 ? (r.iz / h) * m * v : 0) - r.vz) * ac; }
      r.x += r.vx * dt; r.z += r.vz * dt; for (const [x, z, q] of ROCAS) fuera(r, x, z, q + 0.36); r.x = clamp(r.x, -HX, HX); r.z = clamp(r.z, Z0, Z1); if (r.stun > 0) return;
      if (!r.tb) { const t = tabs.filter((o) => o.e < 1 && Math.hypot(o.x - r.x, o.z - r.z) < 0.95).sort((a, b) => b.n - a.n)[0]; if (t && r.rod <= 0) { t.e = 2; t.r = i; t.k = 0; r.tb = t; sfx.pop?.(); tone(520, 0.08, 'triangle', 0.1); J.envia?.(true); } }
      else if (r.z > Z1 - 0.7 && Math.abs(r.x) < BX + 0.2) { const t = r.tb; Object.assign(t, { e: 3, s: puestas, r: -1, k: 0, x0: r.x, z0: r.z }); puestas++; r.tb = null; r.ob = null; r.nt = 0; sfx.coin?.(); [523, 659, 784].forEach((f, q) => tone(f + puestas * 12, 0.1, 'triangle', 0.12, q * 0.06)); let3.pon(`${puestas}/${N}`, r.x, 2.3, r.z, '#ffd23f', 1.1); J.envia?.(true); }
    }); separa(cor.filter((r) => r.stun <= 0), 0.38);
  }
  // ---------- Dibujo ----------
  function pinta(dt, t) {
    let3.pinta(dt); cor.forEach((r, i) => bar1.pon(i, r.x, r.tag.position.y * 0.8 + 0.44, r.z, 1 - r.dc / DESC, huye <= 0 && J.E.ph !== 'end' && J.E.ph !== 'intro', dt)); const fin = J.E.ph === 'end', gana = puestas >= N; if (fin && gana) huye += dt; nave.position.y = Math.sin(t * 0.9) * 0.07; nave.rotation.z = Math.sin(t * 0.7) * 0.012;
    { const dx = T.x, dz = T.z - (GZ + 1.05), d = Math.hypot(dx, dz) || 1; can.g.rotation.y = giro(can.g.rotation.y, Math.atan2(dx, dz), dt * 9); T.retro = Math.max(0, T.retro - dt * 3.4); can.t.rotation.x = -0.18 - clamp(d / 26, 0, 0.5); can.g.position.z = 1.05 - Math.sin(T.retro * Math.PI) * 0.3; }
    if (ESP) { mira.visible = !!(J.E.go && (T.f || T.x)); mira.position.set(T.x, 0.06, T.z); const q = 1 - clamp(T.cd / REC, 0, 1); mAro.scale.setScalar(RAD); mCar.scale.setScalar(RAD * 0.86 * q); }
    for (const s of tiros) { const k = clamp(s.t / VUELO, 0, 1), y1 = s.z > Z1 + 0.6 ? 0 : 0.3; s.m.position.set(lerp(BOCA[0], s.x, k), lerp(BOCA[1], y1, k) + 4 * 3.3 * k * (1 - k), lerp(BOCA[2], s.z, k)); s.m.rotation.set(t * 9, t * 7, 0); s.c.scale.setScalar(RAD * (0.25 + 0.75 * k)); }
    for (const s of ruedan) { s.m.position.set(s.x, 0.34, s.z); s.m.rotation.x += dt * 13; }
    { const by = -0.28 + Math.sin(t * 1.3) * 0.05, e = Math.max(0, huye - 0.55); balsa.position.set(e * e * 1.5, by, BZ + e * 0.5); balsa.rotation.set(Math.sin(t * 1.1) * 0.02, -Math.min(0.35, e * 0.3), Math.sin(t * 0.9) * 0.025); velaB.scale.set(1, 0.08 + 0.92 * lerp(velaB.scale.y, puestas / N, 1 - Math.exp(-dt * 5)), 1); if (e > 0.1 && Math.random() < dt * 14) splat(balsa.position.x - 2, 0, BZ + rand(-0.8, 0.8), '#e8fbff', 3, 0.7); }
    huecos.forEach((h, i) => { h.visible = i >= puestas; h.material.opacity = 0.22 + 0.14 * Math.sin(t * 4); });
    for (const o of tabs) {
      o.k = Math.min(1, o.k + dt * (o.e === 1 ? 1.5 : 4.5)); const m = o.m, q = o.k;
      if (o.e === 0) { const a = o.mo * 1.7 + o.n * 0.5; m.position.set(o.x + Math.sin(a) * 0.1, 0.1 + o.n * 0.13, o.z); m.rotation.set(0, Math.PI / 2 + (o.n - 1) * 0.16, 0); } else if (o.e === 1) { m.position.set(lerp(o.x0, o.x, q), lerp(1.7, 0.2 + o.n * 0.13, q) + Math.sin(q * Math.PI) * 2.2, lerp(o.z0, o.z, q)); m.rotation.set(q * 6.28, Math.PI / 2 * q, (1 - q) * 9); }
      else if (o.e === 2) { const r = cor[o.r]; if (r) { m.position.set(r.x, 1.98 + Math.sin(t * 11 + r.i) * 0.04 * Math.min(1, Math.hypot(r.vx, r.vz)), r.z); m.rotation.set(0.04, r.a.rotation.y + Math.PI / 2, 0); } }
      else { const x = sitio(o.s), c = Math.cos(balsa.rotation.y), s = Math.sin(balsa.rotation.y), ex = balsa.position.x + x * c, ez = balsa.position.z - x * s; m.position.set(lerp(o.x0 ?? ex, ex, q), lerp(1.9, balsa.position.y + 0.26, q) + Math.sin(q * Math.PI) * 0.8, lerp(o.z0 ?? ez, ez, q)); m.rotation.set(balsa.rotation.x, balsa.rotation.y, balsa.rotation.z + (1 - q) * 3); }
    }
    { const r = jefe, u = r.u; animateAnimal(r.a, t, 0, r.gana ? 2 : 0, 0); r.sh.visible = false; r.a.position.set(1.15, nave.position.y + 1.95, GZ + 0.95); r.a.rotation.y = giro(r.a.rotation.y, r.gana ? 0 : Math.atan2(T.x - 1.15, T.z - GZ - 0.95) * 0.7, dt * 8); if (!r.gana) { u.arms[0].rotation.set(-1.25 - T.retro * 0.6, 0, -0.35); u.arms[1].rotation.set(-0.5, 0, 0.5); } }
    cor.forEach((r, i) => {
      const u = r.u, v = Math.hypot(r.vx, r.vz); if (huye > 0) { const k = clamp(huye * 1.9 - i * 0.12, 0, 1), s = (i - (NC - 1) / 2) * 1.05, x = balsa.position.x + s, z = balsa.position.z; if (r.hx === undefined) { r.hx = r.x; r.hz = r.z; } r.a.position.set(lerp(r.hx, x, k), lerp(0, balsa.position.y + 0.32, k) + Math.sin(k * Math.PI) * 1.5, lerp(r.hz, z, k)); r.sh.visible = false; r.star.visible = false; animateAnimal(r.a, t, 0, k >= 1 ? 2 : 0, 0); r.a.rotation.set(0, giro(r.a.rotation.y, 0, dt * 8), 0); parpadea(r, false); return; }
      r.hx = undefined; r.sh.visible = true; const cae1 = r.stun > 0; animateAnimal(r.a, t, 0, r.gana ? 2 : 0, 0); r.a.position.set(r.x, 0, r.z); r.sh.position.set(r.x, 0.03, r.z); r.star.visible = cae1; r.star.rotation.y = t * 7; if (v > 0.35 && !cae1) r.mira = Math.atan2(r.vx, r.vz); r.a.rotation.y = giro(r.a.rotation.y, fin ? 0 : r.mira, dt * 12); r.an = lerp(r.an, cae1 ? 1 : 0, 1 - Math.exp(-dt * 11));
      if (r.rod > 0) { const k = 1 - r.rod / RUEDA; r.a.rotation.x = k * Math.PI * 2; r.a.position.y = Math.sin(k * Math.PI) * 0.45 + 0.25; } else { r.a.rotation.x = -r.an * 1.35; r.a.position.y = r.an * 0.16; }
      if (!cae1) trot(r, u, dt, v, false); r.tag.position.y = lerp(r.tag.position.y, r.tb ? 3.05 : 2.5, 1 - Math.exp(-dt * 10)); if (r.tb && !cae1) { u.arms[0].rotation.set(0, 0, -2.75); u.arms[1].rotation.set(0, 0, 2.75); } parpadea(r, r.inv > 0 && !cae1 && !fin, t);
    });
  }
  return partido(stage, info, J);
}

// ---------- Mando ----------
export function ctrl(c) {
  const { el, g, mg, mine, lv } = c, solo = mg.tm[0][0] === mine.id; css();
  if (c.first) { if (solo) mandoDedo(c, 'ga', play, { lim: [-HX, HX, Z0, BZ], frase: 'Toca la arena para disparar. Si dejas el dedo, sigues disparando' }); else mandoCorre(c, 'ga', conBarra('RUEDA'), 'Toca donde quieras y arrastra'); }
  if (!lv) return; const jug = lv.ph === 'go' || lv.ph === 'prac', l = lv.ga || [], [n, tot] = lv.nt || [0, 7]; g.v3?.pon(lv);
  if (solo) { estado(el, lv.ph === 'end' ? 'Mira la pantalla' : !jug ? '¡Que no se escapen!' : tot - n === 1 ? 'Les falta una tabla' : `Les faltan ${tot - n} tablas`, jug && tot - n < 3 ? 's' : ''); return; }
  const y = l.find((x) => x[0] === mine.id); if (!y) return; const [, tb, st, dc] = y; if (st && !g.st) vibrate([180, 50, 120]); if (tb && !g.tb) vibrate(25); if (n > (g.n || 0) && g.tb && !tb) { vibrate([30, 30, 60]); sfx.good(); } g.st = st; g.tb = tb; g.n = n; carga(el, g, jug ? 1 - dc / 10 / DESC : 1, !!st);
  estado(el, lv.ph === 'end' ? 'Mira la pantalla' : !jug ? '¡Preparados!' : st ? '¡Te han dado!' : tb ? '¡Llévala a la balsa!' : 'Coge una tabla', st ? 'mal' : tb ? 's' : '');
}

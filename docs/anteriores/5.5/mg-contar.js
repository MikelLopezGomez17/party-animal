// El desfile (todos contra todos o 1 contra 1): por el paseo pasa un desfile de bichos y, al acabar, cada persona dice en secreto en su móvil cuántos cangrejos
// había. Luego salen los cangrejos y se cuentan en voz alta. Clavarlo vale 3 puntos y fallar por uno, 1. Son 4 rondas: cada vez pasan más bichos y más deprisa;
// desde la segunda van en dos filas y hay cangrejos pequeños o subidos encima de otros, en la tercera se cuelan langostas y en la cuarta las filas se cruzan.
// Si hay empate, gana quien menos se haya equivocado. Versión sorpresa «Pregunta sorpresa» (mg.vr = 1): no se sabe qué bicho hay que contar hasta que acaba el desfile.
import * as THREE from './vendor/three.module.min.js';
import { bag, tube, cbox, motes, paint, skin, D, LD } from './mg-mates.js';
import { animateAnimal } from './scene.js';
import { sfx, tone, hiss } from './sfx.js';
import { rand, clamp, lerp, gauss, vibrate, holdBtn } from './mgkit.js';
import { css, splats, giro, estado, aviso } from './mgequipo.js';
import { SOL, lisa, isla, pintaArena, figuras, nivel, partido, camara, letreros } from './mgisla.js';
import { decorado, cieloCoco, gaviotas, LUZ, PAL } from './decor.js';
import { performance, setInterval, clearInterval } from './reloj.js';

const RON = 4, DI = 8, SALE = 11.4, TOPE = 20;                       // rondas, segundos para contestar, desde dónde sale el desfile (y hasta dónde llega) y número más alto
// Por ronda: bichos, entre cuántos y cuántos cangrejos, metros por segundo y separación entre uno y otro
const PASO = [[11, 3, 5, 4.5, 1.75], [16, 4, 7, 5.1, 1.62], [21, 5, 9, 5.8, 1.55], [25, 6, 11, 6.1, 1.5]];
const PREG = ['¿Cuántos cangrejos había?', '¿Cuántas tortugas había?', '¿Cuántos loros había?', '¿Cuántos pulpos había?', '¿Cuántos monos había?', '¿Cuántos cerditos había?'];
const FALLO = [1.7, 0.95, 0.42];                                     // lo que se equivocan los bots (fácil, normal, difícil)

// ---------- Los bichos ---------- (miran hacia +x, menos los cangrejos y los pulpos, que miran al público)
const ojo = (B, x, y, z, s = 1, dx = 0, dz = 1) => B.add(D.ball, '#ffffff', [x, y, z], 0.1 * s).add(D.dot, '#1d1b3a', [x + dx * 0.075 * s, y, z + dz * 0.075 * s], 0.055 * s);
const BICHOS = [
  (B) => { B.add(D.ball, '#ff4a3d', [0, 0.42, 0], [0.56, 0.36, 0.42], null, { low: '#b81f2a' }).add(D.box, '#7a1020', [0, 0.36, 0.42], [0.22, 0.05, 0.04]); for (const s of [-1, 1]) { B.add(D.pole, '#ff6a4d', [s * 0.17, 0.8, 0.12], [0.045, 0.28, 0.045]); ojo(B, s * 0.17, 0.98, 0.14, 1.25); B.add(tube([[s * 0.44, 0.45, 0.12], [s * 0.74, 0.44, 0.18], [s * 0.86, 0.72, 0.2]], 0.075, 6, 5), '#ff5a47').add(D.ball, '#ff3b33', [s * 0.9, 0.9, 0.2], [0.2, 0.2, 0.14], null, { low: '#c4222c' }).add(D.cone, '#ff5a47', [s * 0.8, 1.13, 0.2], [0.09, 0.28, 0.08], [0, 0, s * -0.2]).add(D.cone, '#ff5a47', [s * 1.02, 1.1, 0.2], [0.08, 0.26, 0.08], [0, 0, s * -0.55]); for (const z of [-0.2, 0.02, 0.24]) B.add(tube([[s * 0.4, 0.34, z], [s * 0.7, 0.32, z * 1.5], [s * 0.84, 0, z * 1.8]], 0.05, 5, 4), '#e03a34'); } },
  (B) => { B.add(D.ball, '#3fae55', [0, 0.46, 0], [0.6, 0.42, 0.5], null, { low: '#2c7a44' }).add(D.ball, '#e8c27a', [0, 0.34, 0], [0.65, 0.15, 0.55]); for (const [x, y, z, s] of [[0, 0.84, 0, 0.19], [0.32, 0.72, 0.2, 0.14], [-0.32, 0.72, 0.2, 0.14], [0.02, 0.62, 0.42, 0.14], [0.36, 0.6, -0.2, 0.13], [-0.34, 0.62, -0.2, 0.13]]) B.add(D.ball, '#7bd66a', [x, y, z], [s, s * 0.5, s]); B.add(D.ball, '#a8e36a', [0.8, 0.56, 0], [0.21, 0.21, 0.19], null, { low: '#7cb84a' }).add(D.cone, '#a8e36a', [-0.72, 0.28, 0], [0.08, 0.24, 0.08], [0, 0, 1.2]); for (const s of [-1, 1]) { ojo(B, 0.87, 0.64, s * 0.13, 0.85, 0.7, s * 0.7); for (const x of [-0.4, 0.42]) B.add(D.ball, '#a8e36a', [x, 0.15, s * 0.36], [0.15, 0.17, 0.14]); } },
  (B) => { B.add(D.ball, '#2f9bff', [0, 0.58, 0], [0.32, 0.42, 0.29], null, { low: '#1f6fd0' }).add(D.ball, '#ffe27a', [0.14, 0.52, 0], [0.24, 0.32, 0.23]).add(D.ball, '#2f9bff', [0.05, 1.06, 0], 0.27).add(D.ball, '#ffffff', [0.17, 1.05, 0], [0.18, 0.18, 0.23]).add(D.cone, '#ffb020', [0.42, 1.0, 0], [0.12, 0.3, 0.11], [0, 0, -1.95]).add(D.box, '#2fcf76', [-0.4, 0.3, 0], [0.5, 0.08, 0.18], [0, 0, 0.75]).add(D.box, '#ffd23f', [-0.44, 0.22, 0], [0.44, 0.06, 0.1], [0, 0, 0.62]); for (const s of [-1, 1]) { ojo(B, 0.2, 1.13, s * 0.2, 0.85, 0.4, s * 0.9); B.add(D.ball, '#ffd23f', [-0.05, 0.62, s * 0.28], [0.21, 0.32, 0.07], [0, 0, 0.25], { low: '#e08a2a' }).add(D.pole, '#ffb020', [0.02, 0.09, s * 0.11], [0.04, 0.2, 0.04]); } for (const [x, a] of [[-0.02, 0.4], [-0.12, 0.8], [0.08, 0.05]]) B.add(D.cone, '#ffd23f', [x, 1.38, 0], [0.05, 0.24, 0.05], [0, 0, a]); },
  (B) => { B.add(D.ball, '#9b6bff', [0, 0.78, 0], [0.42, 0.48, 0.4], null, { low: '#6f3fd0' }).add(D.ball, '#c9a6ff', [0.16, 1.06, 0.2], [0.1, 0.07, 0.06]).add(D.box, '#3d1f80', [0, 0.6, 0.39], [0.16, 0.05, 0.04]); for (const s of [-1, 1]) ojo(B, s * 0.17, 0.82, 0.36, 1.25); for (let i = 0; i < 8; i++) { const a = (i + 0.5) * 0.785, x = Math.cos(a), z = Math.sin(a); B.add(tube([[x * 0.24, 0.48, z * 0.22], [x * 0.5, 0.16, z * 0.42], [x * 0.66, 0.06, z * 0.56], [x * 0.78, 0.2, z * 0.66]], 0.085, 7, 5), i % 2 ? '#8a58f0' : '#a678ff'); } },
  (B) => { B.add(D.ball, '#9a6236', [0, 0.56, 0], [0.29, 0.38, 0.27], null, { low: '#6d4224' }).add(D.ball, '#f0cfa0', [0.13, 0.52, 0], [0.2, 0.28, 0.2]).add(D.ball, '#9a6236', [0.04, 1.12, 0], 0.31).add(D.ball, '#f0cfa0', [0.2, 1.06, 0], [0.19, 0.22, 0.23]).add(D.box, '#5a3420', [0.37, 0.98, 0], [0.04, 0.04, 0.16]).add(tube([[-0.24, 0.4, 0], [-0.6, 0.42, 0], [-0.72, 0.78, 0], [-0.54, 0.94, 0]], 0.05, 10, 5), '#8a5530'); for (const s of [-1, 1]) { ojo(B, 0.3, 1.16, s * 0.11, 0.9, 0.95, s * 0.2); B.add(D.ball, '#e8b98a', [-0.02, 1.14, s * 0.32], [0.1, 0.12, 0.07]).add(D.pole, '#8a5530', [0.02, 0.14, s * 0.13], [0.07, 0.3, 0.07]).add(tube([[0, 0.76, s * 0.26], [0.2, 0.62, s * 0.4], [0.36, 0.78, s * 0.34]], 0.06, 6, 5), '#8a5530'); } B.add(tube([[0.3, 0.76, 0.3], [0.42, 0.98, 0.34], [0.36, 1.2, 0.36]], 0.075, 6, 6), '#ffdf4a'); },
  (B) => { B.add(D.ball, '#ffa8c9', [-0.04, 0.54, 0], [0.52, 0.38, 0.37], null, { low: '#e57aa4' }).add(D.ball, '#ffa8c9', [0.46, 0.72, 0], 0.29).add(D.cyl, '#ff86b2', [0.75, 0.68, 0], [0.13, 0.12, 0.13], [0, 0, Math.PI / 2]).add(tube([[-0.52, 0.62, 0], [-0.66, 0.7, 0.07], [-0.7, 0.58, 0], [-0.8, 0.66, -0.05]], 0.035, 8, 4), '#ff86b2'); for (const s of [-1, 1]) { ojo(B, 0.6, 0.82, s * 0.16, 0.85, 0.8, s * 0.6); B.add(D.dot, '#c94f7f', [0.82, 0.69, s * 0.05], 0.03).add(D.cone, '#ff86b2', [0.38, 1.0, s * 0.17], [0.09, 0.2, 0.06], [s * 0.25, 0, -0.3]); for (const x of [-0.32, 0.26]) B.add(D.pole, '#f58fb6', [x, 0.13, s * 0.19], [0.085, 0.28, 0.085]); } },
  (B) => { B.add(D.ball, '#d8452f', [0.24, 0.36, 0], [0.42, 0.26, 0.25], null, { low: '#8f1f22' }); [[-0.16, 0.23], [-0.38, 0.2], [-0.57, 0.17], [-0.73, 0.14]].forEach(([x, s], i) => B.add(D.ball, i % 2 ? '#e8604a' : '#c93a2a', [x, 0.32 + i * 0.015, 0], [0.16, s, s + 0.04])); for (const a of [-0.6, 0, 0.6]) B.add(D.ball, '#e8604a', [-0.94, 0.38, a * 0.24], [0.17, 0.05, 0.1], [0, a, 0]); for (const s of [-1, 1]) { ojo(B, 0.56, 0.54, s * 0.13, 0.75, 0.9, s * 0.3); B.add(tube([[0.5, 0.34, s * 0.2], [0.72, 0.3, s * 0.4], [0.92, 0.34, s * 0.4]], 0.06, 6, 5), '#d8452f').add(D.ball, '#c93a2a', [1.08, 0.36, s * 0.4], [0.24, 0.13, 0.14]).add(D.cone, '#e8604a', [1.34, 0.42, s * 0.36], [0.07, 0.24, 0.06], [0, 0, -1.45]).add(tube([[0.6, 0.5, s * 0.08], [0.9, 0.86, s * 0.2], [0.6, 1.16, s * 0.34]], 0.022, 9, 4), '#8f1f22'); for (const x of [0, 0.2, 0.4]) B.add(tube([[x, 0.28, s * 0.18], [x, 0.22, s * 0.4], [x - 0.04, 0, s * 0.5]], 0.035, 4, 4), '#b8322a'); } },
];
const LOMO = [0, 0.8, 0, 0, 0, 0.86, 0];                             // a qué altura se sube otro bicho (0: no se puede)

export async function play(stage, info) {
  css();
  const { mg } = info, S = stage.scene, SOR = mg.vr === 1, lv = nivel(info), world = new THREE.Group(), clock = { value: 0 }, splat = splats(stage), let3 = letreros(stage, world), warn = aviso(stage);
  S.background = new THREE.Color('#9fe3ff'); S.add(world); isla(world, clock, 17, 9.4, 5); cieloCoco(world, 'dia'); gaviotas(world, clock, 9, -24);
  // ---------- El paseo: arena, la calzada del desfile con sus bordillos, gradas con público, carpas y banderines ----------
  { const W = 36, H = 17, m = new THREE.Mesh(new THREE.PlaneGeometry(W, H).rotateX(-Math.PI / 2), skin(paint(1800, 850, (c, w, h) => {
    pintaArena(c, w, h, '#ffe0a0', 8); const pz = (z) => (z / H + 0.5) * h, y0 = pz(-3.9), y1 = pz(0.7); c.fillStyle = '#f7c98a'; c.fillRect(0, y0, w, y1 - y0); c.fillStyle = '#fbd9a4'; for (let i = 0; i < 46; i++) { const x = (i / 46) * w; c.beginPath(); c.moveTo(x, (y0 + y1) / 2 - 26); c.lineTo(x + 20, (y0 + y1) / 2); c.lineTo(x, (y0 + y1) / 2 + 26); c.lineTo(x - 20, (y0 + y1) / 2); c.fill(); }
    for (const y of [y0 - 9, y1 - 9]) for (let i = 0; i < 90; i++) { c.fillStyle = i % 2 ? '#ffffff' : '#ff5f7a'; c.fillRect((i / 90) * w, y, w / 90 + 1, 18); }
    for (let i = 0; i < 260; i++) { c.fillStyle = ['#ff4d6d', '#ffd23f', '#2fcf76', '#3f9bff', '#b07cff', '#ffffff'][i % 6]; c.save(); c.translate(rand(0, w), rand(y0 - 60, y1 + 60)); c.rotate(rand(0, 3)); c.fillRect(-5, -3, 10, 6); c.restore(); } }), { suelo: true })); m.position.y = 0.006; world.add(m); }
  { const d = decorado(LUZ.dia, 27), { B, F } = d; for (const [x, z, a, b] of [[-12.8, -7.6, 4.4, 2.2], [12.8, -7.6, 4.4, 2.2], [0, -8.8, 9, 1.6]]) d.prado(x, z, a, b);
    d.grada(-3.7, -5.8, 0, 6.4, 3).grada(3.7, -5.8, 0, 6.4, 3);
    for (const x of [-7.3, 0, 7.3]) d.mastil(x, -5, 4.3); d.banderines([-7.3, 4.2, -5], [0, 4.2, -5], 0.7, 13).banderines([0, 4.2, -5], [7.3, 4.2, -5], 0.7, 13);
    // Las dos carpas por donde sale y se va el desfile
    for (const s of [-1, 1]) { const x = s * (SALE + 0.7); for (let i = 0; i < 6; i++) { const c = i % 2 ? '#fff6e6' : s < 0 ? '#3f9bff' : '#ff5f7a', l = i % 2 ? '#e2cdb0' : s < 0 ? '#2467c4' : '#c23a5a'; B.add(D.box, c, [x - 1.75 + i * 0.7, 1.45, 1.05], [0.7, 2.9, 0.12], null, { low: l }).add(D.box, c, [x - 1.75 + i * 0.7, 1.45, -4.25], [0.7, 2.9, 0.12], null, { low: l }).add(D.box, c, [x - 1.75 + i * 0.7, 3.32, -0.2], [0.7, 0.12, 2.8], [0.42, 0, 0], { low: l }).add(D.box, c, [x - 1.75 + i * 0.7, 3.32, -2.95], [0.7, 0.12, 2.8], [-0.42, 0, 0], { low: l }); } B.add(D.box, '#4a2a55', [x + s * 2, 1.45, -1.6], [0.1, 2.9, 5.2]).add(D.ball, '#ffd23f', [x, 4, -1.58], 0.2); for (const z of [1.05, -4.25]) B.add(LD.cyl, PAL.cana[0], [x - s * 2.1, 1.6, z], [0.12, 3.2, 0.12]).add(D.ball, '#ffd23f', [x - s * 2.1, 3.26, z], 0.18); B.add(D.box, s < 0 ? '#2467c4' : '#c23a5a', [x - s * 2.08, 2.8, -1.6], [0.1, 0.5, 5.3]); }
    d.chiringuito(-13.8, -6.8, 0.5, 0.9).palmera(-8.8, -7.4, 5, 1, 2.4).palmera(9.2, -7.6, 5.2, 1.1, 0.5).palmera(14.8, -6, 4.6, 0.8, 0.4).palmera(-16, -5.4, 4.4, 0.9, 2.6).arbol(12.4, -8.2, 1.2, 0, 1).sombrilla(13.4, 4.4, '#3f9bff', '#fff6e6').toalla(12.2, 5.4, 0.3, '#ff8a5a').sombrilla(-13.2, 4.6, '#ff4d6d', '#fff6e6').toalla(-12, 5.5, -0.3, '#2fb8b0').pelota(10.2, 5.2).cubo(-10, 5.3, '#ffd23f').castillo(-14.8, 6, 0.9).flores(-8, 3, 0.7, 7).flores(8, 3, 0.7, 7).estrella(6.9, 5.9).conchas(-6, 5.8, 2, 6);
    for (const x of [-9.2, 9.2]) F.add(D.ball, '#ff4d6d', [x, 2.6, -4.9], [0.32, 0.38, 0.32]).add(D.ball, '#ffd23f', [x + 0.45, 2.9, -4.9], [0.32, 0.38, 0.32]).add(D.ball, '#3f9bff', [x - 0.42, 3, -4.9], [0.32, 0.38, 0.32]); d.horizonte(-40, 1, -0.4); d.mete(world, clock); }
  world.add(motes(clock, { n: 40, box: [-10, 10, 0.4, 5.5, -4, 2], vel: [0.2, -0.35, 0], cols: ['#ff4d6d', '#ffd23f', '#2fcf76', '#3f9bff', '#ffffff'], glow: false, alpha: 0.95 }));
  // ---------- Los bichos del desfile, sus sombras y las pizarras ----------
  const mod = BICHOS.map((f, i) => { const B = bag({ ...SOL, seed: 11 + i }); f(B); return B.mesh({ ink: 0.0034 }); }), cola = mod.map(() => []), MAX = 34;
  const pide = (k, n) => { const m = cola[k][n] ||= (() => { const o = new THREE.Mesh(mod[k].geometry, mod[k].material); o.layers.enable(4); o.visible = false; world.add(o); return o; })(); return m; };
  const som = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), lisa('#6a3f28', 0.26), MAX), MT = new THREE.Matrix4(); som.count = 0; som.frustumCulled = false; world.add(som);
  const rig = figuras(stage, info, world, 0.82), byPid = new Map(rig.map((r) => [r.p.id, r])), N = rig.length, SEP = N > 3 ? 2.65 : 3.4;
  rig.forEach((r, i) => {
    r.x = (i - (N - 1) / 2) * SEP; r.z = 4.5; r.gi = Math.PI; const c = document.createElement('canvas'); c.width = 224; c.height = 168; r.cv = c; r.tx = new THREE.CanvasTexture(c); r.tx.colorSpace = THREE.SRGBColorSpace;
    const g = new THREE.Group(), B = bag(SOL); B.add(cbox(1.36, 1.06, 0.1, 0.05), r.p.co, [0, 0, 0]).add(D.pole, PAL.madera[0], [0, -0.7, 0], [0.05, 0.5, 0.05]); const f = B.mesh({ ink: 0.0036 }), q = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.9), skin(r.tx, { luz: 1 })); q.position.z = 0.056; g.add(f, q); g.visible = false; world.add(g); r.piz = g; r.sube = 0;
  });
  const escribe = (r, txt, col = '#1d1b3a', fondo = '#ffffff') => { const x = r.cv.getContext('2d'); x.fillStyle = fondo; x.fillRect(0, 0, 224, 168); x.fillStyle = col; x.font = '400 132px "Lilita One",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 112, 92); r.tx.needsUpdate = true; };
  camara(stage, 1.62, 6, 12.6, [0, 1.25, -0.9], 1, 1.7);
  // ---------- Estado ----------
  const E = { f: '', t: 0, rd: 0, q: 0, n: 0, k: 0, fin: 0, L: [], ale: 0, dur: 1 }, ron = () => clamp(E.rd, 1, RON) - 1; let usa = [];
  const J = {
    id: 'contar', world, rig, E2: E, T: 999, sinT: true, clock, ms: 90, titulo: SOR ? '¡Pregunta sorpresa!' : 'El desfile', sub: SOR ? 'Fíjate en todos los bichos: no sabes cuál tendrás que contar' : 'Cuenta los cangrejos que pasan', ayuda: SOR ? 'Al acabar, di en tu móvil cuántos había · Clavarlo vale 3 puntos; fallar por uno, 1' : 'También cuentan los pequeños y los que van subidos en otros · Clavarlo vale 3 puntos; fallar por uno, 1', ya: '¡Que empiece!',
    prepara() { Object.assign(E, { f: '', t: 0, rd: 0, fin: 0, L: [], k: 0, n: 0 }); recoge(); warn(''); rig.forEach((r) => Object.assign(r, { pt: 0, err: 0, cla: 0, v: 5, ok: false, ga: 0, bt: 0, bv: 0, sube: 0 })); },
    marca: () => rig.map((r) => `${r.pt}`), lider: () => { const m = Math.max(...rig.map((r) => r.pt)); return m ? rig.map((r, i) => (r.pt === m ? i : -1)).filter((i) => i >= 0) : []; }, reloj: () => (E.f === 'di' ? `${Math.max(0, Math.ceil(DI - E.t))} s` : `${Math.max(1, E.rd)}/${RON}`), acaba: () => E.fin > 0, rec: (r) => r.pt, valor: (id) => byPid.get(id).pt, desempate: (id) => -byPid.get(id).err,
    vivo: () => ({ rd: E.rd, fa: E.f, q: E.f === 'di' || E.f === 'cuenta' || E.f === 'ver' ? E.q : -1, te: E.f === 'di' ? Math.round((1 - E.t / DI) * 100) : 0, ju: rig.map((r) => [r.p.id, r.ok ? 1 : 0, r.pt, E.f === 'ver' ? r.ga : -1]), cu: E.f === 'ver' ? E.n : -1 }),
    final: (rank) => { const r = byPid.get(info.teams[rank[0]].ids[0]), em = rank.pos && rank.pos.filter((x) => x === 1).length > 1; return em ? { big: '¡Empate!', sub: 'Con la misma vista' } : { big: `¡Gana ${r.p.nm}!`, sub: r.cla ? `Lo ha clavado ${r.cla} de ${RON} veces` : 'Por muy poco' }; }, sim, pinta,
  };
  info.input = (pid, mi) => { const r = byPid.get(pid); if (!r || r.p.bot || mi?.k !== 'co' || Number(mi.r) !== E.rd || E.f !== 'di') return; const a = r.ok; r.v = clamp(Math.round(Number(mi.v) || 0), 0, TOPE); if (mi.ok) listo(r); if (a !== r.ok) J.envia?.(true); };
  info.onSeat = () => {};
  function listo(r) { if (r.ok) return; r.ok = true; let3.pon('¡Listo!', r.x, 2.5, r.z, r.p.co, 0.8); tone(520 + r.i * 70, 0.09, 'triangle', 0.12, 0, 760); }
  function recoge() { for (const l of cola) for (const m of l) m.visible = false; usa = mod.map(() => 0); }
  const saca = (k) => { const m = pide(k, usa[k]++); m.visible = true; m.rotation.set(0, 0, 0); return m; };
  // Un desfile nuevo: qué bichos pasan, en qué orden, en qué fila y quién va subido en quién
  function monta() {
    recoge(); const i = ron(), [NB, a, b, v, sep] = PASO[i], F = i ? 2 : 1, otros = [1, 2, 3, 4, 5]; if (i > 1 && !SOR) otros.push(6, 6); let l = [];
    if (SOR) { const p = [0, 1, 2, 3, 4, 5]; for (let k = 0; k < NB; k++) l.push(k < 12 ? p[k % 6] : p[Math.floor(Math.random() * 6)]); E.q = p[Math.floor(Math.random() * 6)]; const m = a - 2 + Math.floor(rand(0, 3)); for (let k = 0, c = l.filter((x) => x === E.q).length; k < l.length && c < m; k++) if (l[k] !== E.q) { l[k] = E.q; c++; } } else { E.q = 0; const n = a + Math.floor(Math.random() * (b - a + 1)); for (let k = 0; k < NB; k++) l.push(k < n ? 0 : otros[Math.floor(Math.random() * otros.length)]); }
    l.sort(() => Math.random() - 0.5); E.L = []; const ho = []; let x = 0;
    l.forEach((k, j) => {
      // De paquete: un bicho pequeño encima de una tortuga o de un cerdito
      const h = i && !LOMO[k] && ho.length && Math.random() < 0.45 ? ho.pop() : null, s = h ? 0.62 : i && Math.random() < 0.26 ? 0.62 : 1; if (h) { E.L.push({ k, m: saca(k), en: h, s, f: rand(0, 6), a: j }); return; }
      const fi = F > 1 ? j % 2 : 0, dir = i === 3 && fi ? -1 : 1, e = { k, m: saca(k), s, f: rand(0, 6), z: F > 1 ? (fi ? -0.45 : -2.65) : -1.6, dir, x0: 0, a: j }; x += sep / F * (F > 1 ? 1 : 1); e.x0 = -(SALE + x + rand(-0.2, 0.2)); E.L.push(e); if (LOMO[k] && s === 1) ho.push(e);
    });
    E.v = v; E.n = l.filter((k) => k === E.q).length; E.dur = (SALE * 2 + x + 0.6) / v;
  }
  function pasa(f) { E.f = f; E.t = 0; J.envia?.(true); }
  function nueva() {
    E.rd++; monta(); rig.forEach((r) => { r.ok = false; r.ga = 0; const L = lv(r.p); r.bv = clamp(E.n + Math.round(gauss() * FALLO[L] * (0.55 + ron() * 0.25)), 0, TOPE); r.bt = rand(1.2, [4.8, 3.6, 2.6][L]); r.bc = 0; r.gi = Math.PI; });
    E.ale = 0.5; const o = E.rd === 2 ? '¡Ojo! Hay cangrejos pequeños y subidos en otros' : E.rd === 3 ? '¡Ojo! Las langostas no son cangrejos' : E.rd === 4 ? '¡Ojo! Ahora se cruzan' : ''; if (o && (!SOR || E.rd === 4)) { E.ale = 1.7; warn(o); sfx.alert(); } pasa('pasa');
  }
  function sim(dt) {
    if (E.fin) return; E.t += dt; const L = E.f;
    if (!L) { nueva(); return; }
    if (L === 'pasa') { if (E.t > E.ale + 0.4) warn(''); if (E.t > E.ale + E.dur) { recoge(); E.L = []; warn(PREG[E.q]); sfx.ask(); pasa('di'); } }
    else if (L === 'di') {
      for (const r of rig) if (r.p.bot && !r.ok) { if (info.dedo) { r.bc -= dt; if (r.v !== r.bv && E.t > 0.7 && r.bc <= 0) { const s = Math.sign(r.bv - r.v); r.v += s; r.bc = 0.3; info.dedo.toca(r.p.id, s > 0 ? '#ctp' : '#ctm', 130); } else if (r.v === r.bv && r.bc <= -0.5) { info.dedo.toca(r.p.id, '#ctok', 200); listo(r); J.envia?.(true); } } else if (E.t > r.bt) { r.v = r.bv; listo(r); J.envia?.(true); } }
      if (E.t > DI + 0.35 || (rig.every((r) => r.ok) && E.t > 1.1)) { warn(''); E.k = 0; E.L = []; rig.forEach((r) => { r.gi = 0; escribe(r, String(r.v)); }); sfx.whoosh(); pasa('cuenta'); }
    } else if (L === 'cuenta') {
      const c = Math.min(0.34, 3 / Math.max(1, E.n)); if (E.t > 0.6 + E.k * c) {
        if (E.k < E.n) { const n = E.n, m = n > 7 ? Math.ceil(n / 2) : n, f = E.k < m ? 0 : 1, q = f ? n - m : m; E.L.push({ k: E.q, m: saca(E.q), s: 0.95, f: E.k, cae: 0, X: ((f ? E.k - m : E.k) - (q - 1) / 2) * 1.75, z: n > 7 ? (f ? -0.5 : -2.6) : -1.6 }); E.k++; stage.big(String(E.k), 'pop'); tone(330 * 1.0595 ** Math.min(24, E.k * 1.5), 0.11, 'triangle', 0.17, 0); } else resuelve();
      }
    } else if (L === 'ver' && E.t > 2.9) { stage.big(''); recoge(); E.L = []; if (E.rd >= RON && !J.E.prac && !info.dedo) { E.fin = 1; return; } if (E.rd >= RON) E.rd = 0; nueva(); }
  }
  function resuelve() {
    let al = 0; for (const r of rig) { const e = Math.abs(r.v - E.n); r.ga = e ? (e === 1 ? 1 : 0) : 3; r.pt += r.ga; r.err += e; if (!e) r.cla++; if (r.ga) al = 1; escribe(r, String(r.v), '#ffffff', r.ga === 3 ? '#1f9e58' : r.ga ? '#e08a12' : '#c9304f'); if (r.ga) { let3.pon(r.ga === 3 ? '¡Clavado! +3' : '¡Casi! +1', r.x, 2.55, r.z, r.ga === 3 ? '#58e08c' : '#ffd23f', 1); splat(r.x, 1.6, r.z, r.ga === 3 ? '#ffd23f' : '#ffffff', r.ga * 6, 1); } }
    if (al) sfx.good(); else sfx.bad(); pasa('ver');
  }
  // ---------- Dibujo ----------
  function pinta(dt, t) {
    let3.pinta(dt); const L = E.f, fin = J.E.ph === 'end', x1 = SALE + 0.9; let n = 0; const pon = (x, z, s) => { if (n < MAX) som.setMatrixAt(n++, MT.makeScale(s, 1, s * 0.7).setPosition(x, 0.03, z)); };
    const av = L === 'pasa' ? Math.max(0, E.t - E.ale) * E.v : 0;
    for (const e of E.L) {
      const m = e.m; if (e.cae !== undefined) { e.cae = Math.min(1, e.cae + dt * 4.5); const k = e.cae, y = (1 - k * k) * 3.2 + (k >= 1 ? Math.abs(Math.sin(t * 7 + e.f)) * 0.16 : 0); m.position.set(e.X, y, e.z); m.scale.setScalar(e.s); m.rotation.set(0, e.k === 0 || e.k === 3 ? 0 : -0.7, k < 1 ? 0 : Math.sin(t * 7 + e.f) * 0.07); pon(e.X, e.z, 0.6 * e.s); continue; }
      if (e.en) continue; const x = (e.x0 + av) * e.dir, ve = Math.abs(x) < x1; m.visible = ve; e.x = x; e.y = 0; if (!ve) continue; const w = t * 9 + e.f; let y = 0, rz = 0, sy = 1;
      if (e.k === 0) { y = Math.abs(Math.sin(w * 1.25)) * 0.07; rz = Math.sin(w * 1.25) * 0.09; } else if (e.k === 1 || e.k === 6) { rz = Math.sin(w * 0.6) * 0.05; } else if (e.k === 2) { y = Math.abs(Math.sin(w * 0.75)) * 0.34; rz = -0.06; } else if (e.k === 3) { const q = Math.sin(w * 0.8); sy = 1 + q * 0.1; } else if (e.k === 4) { y = Math.abs(Math.sin(w * 0.8)) * 0.16; rz = Math.sin(w * 0.8) * 0.08; } else { y = Math.abs(Math.sin(w * 0.9)) * 0.1; rz = Math.sin(w * 0.9) * 0.06; }
      e.y = y; m.position.set(x, y, e.z); m.scale.set(e.s, e.s * sy, e.s); m.rotation.set(0, e.k === 0 || e.k === 3 ? 0 : e.dir > 0 ? -0.22 : Math.PI + 0.22, rz); pon(x, e.z, 0.6 * e.s);
    }
    for (const e of E.L) if (e.en) { const h = e.en, m = e.m, ve = h.m.visible && Math.abs(h.x) < x1; m.visible = ve; if (!ve) continue; m.position.set(h.x - 0.04 * h.dir, LOMO[h.k] + h.y - 0.03, h.z); m.scale.setScalar(e.s); m.rotation.set(0, e.k === 0 || e.k === 3 ? 0 : h.dir > 0 ? -0.22 : Math.PI + 0.22, Math.sin(t * 6 + e.f) * 0.06); }
    som.count = n; som.instanceMatrix.needsUpdate = true;
    for (const r of rig) {
      const u = r.u, bi = L === 'ver' && r.ga && !fin; animateAnimal(r.a, t + r.i, 0, r.gana || (bi && r.ga === 3) ? 2 : bi ? 1 : 0, 0); const sal = (bi && r.ga === 3) || r.gana ? Math.abs(Math.sin(t * 7 + r.i)) * 0.3 : 0; r.a.position.set(r.x, sal, r.z); r.sh.position.set(r.x, 0.03, r.z); r.a.rotation.y = giro(r.a.rotation.y, fin ? 0 : r.gi, dt * 7); r.star.visible = false;
      const v = L === 'cuenta' || L === 'ver'; r.sube = clamp(r.sube + (v ? dt * 4 : -dt * 6), 0, 1); r.piz.visible = r.sube > 0; if (r.sube > 0) { const k = r.sube * (2 - r.sube); r.piz.position.set(r.x, lerp(-0.4, 0.6, k) + sal, r.z + 0.62); r.piz.rotation.set(-0.16, 0, Math.sin(t * 2.4 + r.i) * 0.04); if (!r.gana && !bi) { u.arms[0].rotation.set(-1.1, 0, -0.2); u.arms[1].rotation.set(-1.1, 0, 0.2); } }
      if (L === 'pasa') { const e = E.L.filter((q) => !q.en && Math.abs(q.x || 99) < 7).sort((a, b) => Math.abs(a.x - r.x) - Math.abs(b.x - r.x))[0]; if (e) u.head.rotation.y = lerp(u.head.rotation.y, clamp((r.x - e.x) * -0.18, -0.6, 0.6), dt * 5); } else u.head.rotation.y = lerp(u.head.rotation.y, 0, dt * 6);
    }
  }
  return partido(stage, info, J);
}

// ---------- Mando: un número que se sube y se baja ----------
export function ctrl(c) {
  const { el, g, mg, mine, lv, send } = c; css();
  if (!document.getElementById('ctcss')) { const e = document.createElement('style'); e.id = 'ctcss'; e.textContent = (self.PAz || String)(`#cmg .ctn{flex:1;min-height:0;width:100%;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr) minmax(0,1fr);gap:clamp(8px,2.4cqw,20px);align-items:center;justify-items:center;transition:opacity .2s}#cmg .ctn button{width:100%;height:100%;max-height:min(46cqh,38cqw);display:grid;place-items:center;border:5px solid #1d1b3a;border-radius:clamp(16px,4cqmin,28px);background:#fff;box-shadow:0 6px 0 #1d1b3a;color:#1d1b3a;touch-action:none}#cmg .ctn button.dn{transform:translateY(5px);box-shadow:0 1px 0 #1d1b3a}#cmg .ctn button svg{width:min(56%,22cqmin);height:auto;pointer-events:none}#cmg .ctv{font:400 clamp(64px,32cqmin,190px)/1 "Lilita One",sans-serif;color:#ffd23f;-webkit-text-stroke:6px #1d1b3a;paint-order:stroke fill;min-width:1.2em;text-align:center}#cmg .ctok{flex:none;width:100%;max-width:640px;padding:.42em 1em .5em;border:5px solid #1d1b3a;border-radius:clamp(16px,4cqmin,28px);background:#2fcf76;box-shadow:0 6px 0 #1d1b3a;color:#fff;font:400 clamp(22px,7.5cqmin,44px)/1 "Lilita One",sans-serif;-webkit-text-stroke:4px #1d1b3a;paint-order:stroke fill;touch-action:none;margin:0 0 8px}#cmg .ctok.dn{transform:translateY(5px);box-shadow:0 1px 0 #1d1b3a}#cmg .ctno{opacity:.28;pointer-events:none}`); document.head.append(e); }
  if (c.first) {
    const ic = (d) => `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round"/></svg>`;
    el.innerHTML = `<div class="pqst" id="pqst">¡Mira la pantalla!</div><div class="ctn ctno" id="ctn"><button id="ctm" data-tecla="ArrowLeft ArrowDown KeyA KeyS" aria-label="Uno menos">${ic('M7 20h26')}</button><div class="ctv" id="ctv">5</div><button id="ctp" data-tecla="ArrowRight ArrowUp KeyD KeyW" aria-label="Uno más">${ic('M7 20h26M20 7v26')}</button></div><button class="ctok ctno" id="ctok" data-tecla="Space Enter NumpadEnter">LISTO</button>`;
    Object.assign(g, { v: 5, rd: 0, fa: '', ok: 0, tq: 0 }); const manda = (ok) => send({ g: mg.n, k: 'co', r: g.rd, v: g.v, ok }, true), pon = (d) => { if (g.fa !== 'di' || g.ok) return; const v = clamp(g.v + d, 0, TOPE); if (v === g.v) return; g.v = v; el.querySelector('#ctv').textContent = v; vibrate(12); manda(0); };
    // Si se deja pulsado, va pasando números
    for (const [i, d] of [['#ctm', -1], ['#ctp', 1]]) { let t0 = 0; holdBtn(el.querySelector(i), () => { pon(d); clearInterval(g.tq); t0 = performance.now(); g.tq = setInterval(() => { if (performance.now() - t0 > 420) pon(d); }, 130); }, () => clearInterval(g.tq)); }
    holdBtn(el.querySelector('#ctok'), () => { if (g.fa !== 'di' || g.ok) return; g.ok = 1; manda(1); vibrate(30); el.querySelector('#ctn').classList.add('ctno'); el.querySelector('#ctok').classList.add('ctno'); }, () => {}); c.onLeave(() => clearInterval(g.tq)); g.manda = manda;
  }
  if (!lv) return; const y = (lv.ju || []).find((x) => x[0] === mine.id); if (!y) return; const jug = lv.ph === 'go' || lv.ph === 'prac';
  if (lv.rd !== g.rd || lv.fa !== g.fa) { const nu = lv.rd !== g.rd || (lv.fa === 'di' && g.fa !== 'di'); g.rd = lv.rd; g.fa = lv.fa; if (nu) g.ok = 0; clearInterval(g.tq); if (lv.fa === 'di') { vibrate([30, 40, 30]); g.manda(0); } if (lv.fa === 'ver') vibrate(y[3] === 3 ? [40, 40, 90] : y[3] ? 60 : 160); }
  if (y[1] && lv.fa === 'di') g.ok = 1; const no = !jug || lv.fa !== 'di' || g.ok; el.querySelector('#ctn').classList.toggle('ctno', !!no); el.querySelector('#ctok').classList.toggle('ctno', !!no);
  estado(el, lv.ph === 'end' ? 'Mira la pantalla' : !jug ? '¡Preparados!' : lv.fa === 'di' ? (g.ok ? 'Dicho. ¡A ver si aciertas!' : PREG[lv.q] || PREG[0]) : lv.fa === 'cuenta' ? 'A contar…' : lv.fa === 'ver' ? (y[3] === 3 ? '¡Clavado! +3' : y[3] ? `¡Casi! Había ${lv.cu}: +1` : `No: había ${lv.cu}`) : mg.vr === 1 ? 'Fíjate en todos los bichos' : 'Cuenta los cangrejos', lv.fa === 'ver' ? (y[3] ? 's' : 'mal') : lv.fa === 'di' && !g.ok ? 's' : '');
}

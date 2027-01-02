// La vía loca (1 contra todos): una mina con cuatro vías rectas y un túnel en cada una. Quien va solo toca los túneles en su móvil y por cada toque sale una vagoneta: cada
// túnel tarda un segundo en volver a estar listo, así que puede mandar muchas seguidas. Los demás corren y saltan entre las vías recogiendo gemas para llenar la carretilla antes de que se acabe el tiempo; si te
// pilla una vagoneta sales volando y se pierde una. Por encima se salta, y si caes sobre ella, rebotas. Versión sorpresa «Doble sentido» (mg.vr = 1): también por la derecha.
import * as THREE from './vendor/three.module.min.js';
import { bag, turned, tube, cbox, motes, paint, skin, glowTex, D, glows } from './mg-mates.js';
import { animateAnimal } from './scene.js';
import { sfx, tone, hiss } from './sfx.js';
import { rand, clamp, lerp, vibrate } from './mgkit.js';
import { css, splats, trot, giro, separa, mandoCorre, estado } from './mgequipo.js';
import { figuras, nivel, leeMando, partido, camara, letreros, parpadea } from './mgisla.js';
import { decorado } from './decor.js';
import { hacia, sigue } from './mgmalo.js';
import { mandoDedo, vistaFija, VACIO, r2, lee } from './mguno.js';
import { performance } from './reloj.js';

const RZ = [-3.3, -1.1, 1.1, 3.3], TX = 8.5, HX = 7.5, HZ = 4.35;   // vías, bocas de los túneles y por dónde se corre
const VEL = 4.05, SAL = 7.3, GR = 18.4, PIE = 0.62, NV = 16, CAR = 1, AVI = 0.55, PAR = 1.25, INV = 1.3, META = { 2: 21, 3: 32, 1: 10 };   // correr, saltar, a qué altura libras la vagoneta, cuántas caben, lo que tarda en recargarse un túnel y lo que avisa antes de que salga
const COL = ['#ff5f9a', '#4fd8ff', '#7dff8a'], facetas = (g) => { const q = g.toNonIndexed(); q.deleteAttribute('normal'); q.computeVertexNormals(); return q; }, GEMA = [[[0, -0.46], [0.4, 0.06]], [[0.4, 0.06], [0.27, 0.27]], [[0.27, 0.27], [0, 0.3]]].map((p) => facetas(turned(p, 7))), CLA = ['#ff92ba', '#86e4ff', '#a6ffb0', '#ffe26a'], CIM = ['#ffc6dc', '#c8f3ff', '#d8ffdc', '#fff3b0'];

const gema = (B, c, p, s, r, l) => { const k = COL.indexOf(c); const i = k < 0 ? 3 : k; B.add(GEMA[0], c, p, s, r, { glow: l }).add(GEMA[1], CLA[i], p, s, r, { glow: l + 0.2 }).add(GEMA[2], CIM[i], p, s, r, { glow: l + 0.35 }); };

export async function play(stage, info) {
  css();
  const { mg } = info, S = stage.scene, VI = mg.vr === 1, ESP = info.espejo, lv = nivel(info), world = new THREE.Group(), clock = { value: 0 }, splat = splats(stage), let3 = letreros(stage, world), SOLO = mg.tm[0][0], NC = mg.tm[1].length, TOT = META[NC] || 24;
  stage.dentro = true; S.background = new THREE.Color('#1d1430'); S.add(world);
  const CUE = { key: [-0.3, 0.85, 0.45], keyCol: '#ffe2b4', sky: '#9c8ae2', gnd: '#6a4a5c', k: 0.84, lamps: [[-8, 2.6, -4.6, '#ffb45a', 6, 1], [8, 2.6, -4.6, '#ffb45a', 6, 1], [-3.6, 3, -5.2, '#ffb45a', 5, 0.9], [3.6, 3, -5.2, '#ffb45a', 5, 0.9]] };
  // ---------- La mina: suelo de tierra, vías, túneles con sus marcos, pared de roca, vigas y cristales ----------
  { const W = 26, H = 17, px = (x) => ((x + W / 2) / W) * 1300, pz = (z) => ((z + H / 2) / H) * 850, m = new THREE.Mesh(new THREE.PlaneGeometry(W, H).rotateX(-Math.PI / 2), skin(paint(1300, 850, (c, w, h) => {
    c.fillStyle = '#8d6a62'; c.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { const x = rand(0, w), y = rand(0, h), r = rand(18, 60); c.fillStyle = ['#97736a', '#82605b', '#9d7a6f', '#7a5956'][i % 4]; c.beginPath(); c.ellipse(x, y, r, r * 0.55, rand(0, 3), 0, 7); c.fill(); }
    const balasto = (P) => { c.lineCap = 'round'; c.lineJoin = 'round'; for (const [q, g] of [['#5f4650', 104], ['#a98f8a', 88]]) { c.strokeStyle = q; c.lineWidth = g; c.beginPath(); P.forEach(([x, z], i) => c[i ? 'lineTo' : 'moveTo'](px(x), pz(z))); c.stroke(); } };
    const L = RZ.map((z) => [[-TX - 1, z], [TX + 1, z]]); L.forEach(balasto); c.save(); c.globalAlpha = 0.8; for (const P of L) for (let i = 0; i < 90; i++) { const k = Math.random() * (P.length - 1), j = Math.min(P.length - 2, Math.floor(k)), u = k - j, x = lerp(P[j][0], P[j + 1][0], u), z = lerp(P[j][1], P[j + 1][1], u) + rand(-0.72, 0.72); c.fillStyle = ['#8a716f', '#c4aca4', '#75606a'][i % 3]; c.beginPath(); c.ellipse(px(x), pz(z), rand(3, 7), rand(2, 5), rand(0, 3), 0, 7); c.fill(); } c.restore();
    const g = c.createRadialGradient(w / 2, h * 0.5, h * 0.3, w / 2, h * 0.5, w * 0.56); g.addColorStop(0, 'rgba(24,12,40,0)'); g.addColorStop(1, 'rgba(24,12,40,.62)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  }), { suelo: true, L: CUE })); m.position.set(0, 0, 0); world.add(m); const f = new THREE.Mesh(new THREE.PlaneGeometry(70, 40).rotateX(-Math.PI / 2), skin(paint(8, 8, (c, w, h) => { c.fillStyle = '#4a3444'; c.fillRect(0, 0, w, h); }), { suelo: true, L: CUE })); f.position.set(0, -0.4, 6); world.add(f); }
  { const B = bag(CUE); for (const z of RZ) { for (let x = -TX - 0.4; x <= TX + 0.4; x += 0.66) B.add(D.box, '#93613a', [x, 0.05, z], [0.24, 0.08, 1.3], [0, rand(-0.04, 0.04), 0], { low: '#5d3a22' }); for (const s of [-1, 1]) B.add(D.box, '#c9cfe4', [0, 0.14, z + s * 0.4], [TX * 2 + 1.4, 0.1, 0.1], null, { low: '#7d83a4' }); }
    world.add(B.mesh({ ink: 0.0024 })); }
  { const d = decorado(CUE, 91), { B } = d, ROCA = ['#7a5f7e', '#876a88', '#6d5472', '#927392'], CR = ['#ff6fa8', '#57d8ff', '#8dff9a', '#c79bff'];
    B.add(D.box, '#5a4364', [0, 3.4, -7.4], [30, 9, 1.4], null, { low: '#35253f' }).add(D.box, '#33234a', [0, 14.6, -6.8], [46, 14, 3], null, { low: '#4a3560' }); for (let i = 0; i < 44; i++) B.add(D.rock, ROCA[i % 4], [-13 + (i % 22) * 1.24 + rand(-0.3, 0.3), i < 22 ? rand(4.4, 6.6) : rand(0.2, 1.1), -6.7], [rand(0.9, 1.6), rand(0.8, 1.4), 0.8], [rand(0, 3), rand(0, 3), 0], { low: '#432f50' });
    for (let i = 0; i < 13; i++) { const l = rand(0.7, 1.9); B.add(D.cone, ROCA[i % 4], [-11 + i * 1.8 + rand(-0.4, 0.4), 7.4 - l / 2, -6 + rand(-0.2, 0.7)], [0.36, l, 0.36], [Math.PI, 0, 0], { low: '#92759c' }); }
    // Los lados: roca con un túnel de madera en cada vía
    for (const s of [-1, 1]) { B.add(D.box, '#5f4768', [s * (TX + 1.9), 1.5, 0], [1.8, 3.2, 11.4], null, { low: '#38283f' }); for (let i = 0; i < 18; i++) B.add(D.rock, ROCA[(i * 3) % 4], [s * (TX + 1.25 + rand(-0.1, 0.8)), i % 2 ? rand(2.5, 3.4) : rand(2.9, 3.8), -5.6 + i * 0.66], [rand(0.7, 1.1), rand(0.6, 0.9), rand(0.7, 1)], [rand(0, 3), rand(0, 3), 0], { low: '#432f50' }); for (let i = 0; i < 5; i++) B.add(D.rock, ROCA[i % 4], [s * (TX + 0.95), rand(0.4, 1.7), -4.4 + i * 2.2], [0.55, rand(0.9, 1.3), 0.34], [0, rand(0, 3), 0], { low: '#432f50' });
      for (const z of RZ) { const x = s * (TX + 0.45); B.add(D.box, '#150d20', [x + s * 0.62, 0.95, z], [0.3, 1.9, 1.7]); for (const q of [-1, 1]) B.add(cbox(0.36, 1.95, 0.3, 0.05), '#a8713f', [x, 0.97, z + q * 0.88], 1, null, { low: '#6a4224' }); B.add(cbox(0.42, 0.34, 2.28, 0.06), '#b98048', [x, 2.02, z], 1, null, { low: '#7a4d2a' }).add(D.cyl, '#4a3a5a', [x - s * 0.24, 2.36, z], [0.13, 0.3, 0.13]); } }
    // Vigas, faroles, cristales, picos y barriles
    for (const x of [-9.4, -3.6, 3.6, 9.4]) { B.add(cbox(0.5, 5.4, 0.42, 0.07), '#a8713f', [x, 2.7, -6], 1, null, { low: '#6a4224' }).add(tube([[x, 3.2, -5.8], [x, 3.4, -5.35], [x, 3.05, -5.2]], 0.045, 8, 5), '#4a3a5a').add(D.cyl, '#4a3a5a', [x, 2.98, -5.2], [0.2, 0.08, 0.2]).add(D.ball, '#ffe08a', [x, 2.76, -5.2], [0.17, 0.2, 0.17], null, { glow: 1 }).add(D.cyl, '#4a3a5a', [x, 2.54, -5.2], [0.18, 0.06, 0.18]); } B.add(cbox(20, 0.46, 0.46, 0.07), '#b98048', [0, 5.3, -5.9], 1, null, { low: '#7a4d2a' });
    const crist = (x, z, k, y = 0) => { for (let i = 0; i < 6; i++) { const a = i * 1.05, l = rand(0.5, 1.15) * (i ? 0.8 : 1.25); B.add(new THREE.OctahedronGeometry(1, 0), CR[(k + (i > 3)) % 4], [x + (i ? Math.cos(a) * 0.36 : 0), y + l * 0.42, z + (i ? Math.sin(a) * 0.26 : 0)], [0.2, l * 0.6, 0.2], [Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35], { glow: 0.55 }); } };
    crist(-6.6, -5.5, 0); crist(6.7, -5.5, 1); crist(-10.9, 5.4, 2); crist(11, 5.2, 3); crist(-1.9, -6.1, 3, 2.7); crist(9.9, -5.6, 2, 1); d.caja(-8, -5.3, 0.8).barril(8.2, -5.2, 0.95).barril(-9.6, 5.7, 0.95).caja(9.3, 5.8, 0.85, 0.5).caja(5.2, -5.7, 0.7, 0.3).barril(-5.1, -5.6, 0.8).roca(-6.9, 6.4, 0.6, 0, 0, '#7a5f7e').roca(6.6, 6.3, 0.7, 0, 0, '#876a88').roca(0.6, 6.7, 0.5, 0, 0, '#7a5f7e');
    // La carretilla de las gemas: una vagoneta grande al fondo
    B.add(cbox(3, 1.05, 1.5, 0.12), '#e2553f', [0, 0.92, -5.35], 1, null, { low: '#93301f' }).add(cbox(3.24, 0.2, 1.74, 0.06), '#ffcf4a', [0, 1.46, -5.35], 1, null, { low: '#c98a1c' }).add(D.box, '#5a2417', [0, 1.562, -5.35], [2.86, 0.02, 1.36]).add(cbox(0.2, 1.1, 1.58, 0.04), '#ffcf4a', [-0.8, 0.94, -5.35]).add(cbox(0.2, 1.1, 1.58, 0.04), '#ffcf4a', [0.8, 0.94, -5.35]); for (const q of [-0.95, 0.95]) B.add(D.cyl, '#4d4a68', [q, 0.36, -4.62], [0.36, 0.16, 0.36], [Math.PI / 2, 0, 0]).add(D.cyl, '#c9cfe4', [q, 0.36, -4.53], [0.15, 0.04, 0.15], [Math.PI / 2, 0, 0]);
    d.mete(world, clock); }
  world.add(glows([[-9.4, 2.7, -4.9, 4.4, 4.4, '#ff9a3a', 0.5], [9.4, 2.7, -4.9, 4.4, 4.4, '#ff9a3a', 0.5], [-3.6, 2.7, -4.9, 3.6, 3.6, '#ff9a3a', 0.45], [3.6, 2.7, -4.9, 3.6, 3.6, '#ff9a3a', 0.45], [-6.6, 0.8, -5.1, 2.6, 2.6, '#ff6fa8', 0.4], [6.7, 0.8, -5.1, 2.6, 2.6, '#57d8ff', 0.4]]), motes(clock, { n: 30, box: [-9, 9, 0.3, 5, -4, 5], vel: [0.03, 0.12, 0], cols: ['#ffe9a0', '#ffc98a'], alpha: 0.6 }));
  const monton = (() => { const B = bag(CUE); for (let i = 0; i < 34; i++) { const a = i * 2.4, q = Math.sqrt(i / 34); gema(B, i % 7 === 3 ? '#ffd23f' : COL[i % 3], [Math.cos(a) * q * 1.25, 0.62 * (1 - q * q) + 0.04, Math.sin(a) * q * 0.55], [0.7, 0.75, 0.7], [rand(-0.5, 0.5), a, rand(-0.5, 0.5)], 0.6); } const m = B.mesh({ ink: 0.0024 }), g = new THREE.Group(); g.add(m); g.position.set(0, 1.42, -5.35); world.add(g); return g; })();
  // ---------- Vagonetas ----------
  const halM = (c) => new THREE.SpriteMaterial({ map: glowTex(), color: c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }), vago = (() => {
    const g = new THREE.Group(), B = bag(CUE); B.add(cbox(1.5, 0.52, 1.02, 0.1), '#5b6bd8', [0, 0.56, 0], 1, null, { low: '#34409a' }).add(cbox(1.66, 0.13, 1.16, 0.04), '#c9cfe4', [0, 0.84, 0], 1, null, { low: '#8a90b0' }).add(cbox(0.14, 0.56, 1.08, 0.03), '#c9cfe4', [0.4, 0.56, 0]).add(cbox(0.14, 0.56, 1.08, 0.03), '#c9cfe4', [-0.4, 0.56, 0]); for (let i = 0; i < 9; i++) B.add(D.rock, i % 3 ? '#4a4258' : '#3a3348', [-0.55 + (i % 5) * 0.27, 0.9 + (i % 2) * 0.08, i < 5 ? -0.2 : 0.22], [0.25, 0.2, 0.25], [i, i * 2, 0]); for (const x of [-0.46, 0.46]) for (const z of [-0.44, 0.44]) B.add(D.cyl, '#3d3a5c', [x, 0.28, z], [0.22, 0.13, 0.22], [Math.PI / 2, 0, 0]).add(D.cyl, '#ffd23f', [x, 0.28, z + Math.sign(z) * 0.07], [0.08, 0.03, 0.08], [Math.PI / 2, 0, 0]);
    B.add(D.cyl, '#ffcf4a', [0.8, 0.62, 0], [0.2, 0.16, 0.2], [0, 0, Math.PI / 2]).add(D.ball, '#fffbe0', [0.88, 0.62, 0], [0.08, 0.15, 0.15], null, { glow: 1 }); g.add(B.mesh({ ink: 0.003 })); const h = new THREE.Sprite(halM('#ffe08a')); h.scale.setScalar(2.2); h.position.set(1, 0.65, 0); g.add(h); h.material.opacity = 0.75; g.visible = false; return g;
  })(), VG = Array.from({ length: NV }, (_, k) => { const g = k ? vago.clone() : vago; world.add(g); return { g, on: 0, x: 0, z: 0, d: 1, a: 0, ri: 0, av: 0 }; });
  // Las placas delante de los túneles: rojas si están listos; grises mientras se recargan, con un disco rojo que crece hasta llenarlas
  const disco1 = () => turned([[0, 0], [0.66, 0], [0.68, 0.05], [0.58, 0.1], [0, 0.1]], 22), placas = (VI ? [-1, 1] : [-1]).map((s) => RZ.map((z) => {
    const g = new THREE.Group(), si = bag(CUE), no = bag(CUE), q = bag(CUE), borde = (B) => B.add(new THREE.TorusGeometry(0.61, 0.05, 5, 24).rotateX(Math.PI / 2), '#ffffff', [0, 0.1, 0], 1, null, { glow: 0.7 }); borde(si.add(disco1(), '#ff4d6d', [0, 0, 0], 1, null, { low: '#a82a48', glow: 0.55 })).add(new THREE.CylinderGeometry(0.36, 0.36, 0.06, 3).rotateY(Math.PI / 2), '#ffffff', [-s * 0.05, 0.13, 0], 1, [0, s > 0 ? Math.PI : 0, 0], { glow: 0.95 }); borde(no.add(disco1(), '#4b4668', [0, 0, 0], 1, null, { low: '#332f4e' })); q.add(D.cyl, '#ff4d6d', [0, 0.115, 0], [0.56, 0.03, 0.56], null, { glow: 0.6 });
    g.si = si.mesh(); g.no = no.mesh(); g.q = q.mesh(); g.no.visible = g.q.visible = false; g.add(g.si, g.no, g.q); g.position.set(s * (TX - 0.55), 0.1, z); world.add(g); return g;
  }));
  const bocas = [-1, 1].map((s) => RZ.map((z) => { const h = new THREE.Sprite(halM('#ffb03a')); h.scale.setScalar(3); h.position.set(s * (TX + 0.1), 1.3, z); world.add(h); return h; }));
  // ---------- Gemas ----------
  const NG = Math.max(2, NC), GE = Array.from({ length: NG }, (_, k) => { const g = new THREE.Group(), pon = (c) => { const B = bag(CUE); gema(B, c, [0, 0, 0], 1, null, 0.62); B.add(D.dot, '#ffffff', [-0.13, 0.2, 0.26], [0.06, 0.08, 0.04], null, { glow: 1 }); return B.mesh({ ink: 0.0035 }); }, n = pon(COL[k % 3]), o = pon('#ffd23f'), h = new THREE.Sprite(halM('#ffffff')); o.scale.setScalar(1.35); o.matrixAutoUpdate = true; h.scale.setScalar(2.1); h.material.opacity = 0.5; g.add(n, o, h); g.visible = false; world.add(g); return { k, g, n, o, h, on: 0, x: 0, z: 0, oro: 0, t: 0, cd: 0.3 + k * 0.45, fl: 0 }; });
  const rig = figuras(stage, info, world, 0.8), byPid = new Map(rig.map((r) => [r.p.id, r])), jefe = byPid.get(SOLO), cor = rig.filter((r) => r !== jefe);
  const T = { n: 0, cd: Array(8).fill(0), js: null, nt: 0, at: 0 }, tun = (v, d) => v + (d < 0 ? 4 : 0), libre = (v, d) => T.cd[tun(v, d)] <= 0 && !(VI && VG.some((q) => q.on && q.ri === v && q.d !== d)); let finT = 0;   // cd: lo que le falta a cada túnel (los cuatro de la izquierda y los cuatro de la derecha)
  camara(stage, 1.62, 13.2, 12.2, [0, 0, -0.62], 1, 1.9);
  const J = {
    id: 'via', world, rig, T: 60, clock, ms: 80, titulo: VI ? '¡Doble sentido!' : 'La vía loca', sub: 'Llenad la carretilla de gemas', ayuda: 'Entre vía y vía no hay peligro · Por encima de las vagonetas se salta', ya: '¡A por las gemas!',
    prepara() { Object.assign(T, { n: 0, nt: 0.8, at: 0 }); T.cd.fill(0); finT = 0; for (const c of VG) { c.on = 0; c.g.visible = false; } GE.forEach((q, i) => { Object.assign(q, { on: 0, fl: 0, cd: 0.2 + i * 0.4 }); q.g.visible = false; }); cor.forEach((r, i) => { Object.assign(r, { x: (i - (NC - 1) / 2) * 2.4, z: 0, y: 0, vx: 0, vy: 0, vz: 0, ix: 0, iz: 0, st: 0, inv: 1, want: -1, gt: 0, vs: {}, ge: null }); parpadea(r, false); r.a.visible = r.sh.visible = true; }); jefe.a.visible = jefe.sh.visible = false; if (jefe.tag) jefe.tag.visible = false; },
    marca: () => [`${T.at}`, `${T.n}/${TOT}`], lider: () => [], acaba: () => finT > 0 && J.E.t() > finT, valor: (id) => { const g = T.n >= TOT; return id === SOLO ? (g ? 0 : 1) : g ? 1 : 0; },
    vivo: () => ({ mq: cor.map((r) => [r.p.id, r.st > 0 ? 1 : 0]), nt: [T.n, TOT], tu: T.cd.map((q) => Math.ceil(q * 20)), ...(jefe.p.bot && !info.dedo ? {} : { mc: cor.map((r) => [r2(r.x), r2(r.z), r2(r.y), r.st > 0 ? 1 : 0]), vg: VG.map((c) => (c.on ? [r2(c.x), c.ri, c.d, c.av > 0 ? 1 : 0] : 0)), gm: GE.map((q) => (q.on ? [r2(q.x), r2(q.z), q.oro] : 0)) }) }),
    final: () => (T.n >= TOT ? { big: '¡Carretilla llena!', sub: 'Ni con vagonetas hay quien pare a la cuadrilla' } : { big: `¡${jefe.p.nm} gana!`, sub: `Gemas: ${T.n} de ${TOT}` }), sim, pinta,
  };
  info.input = (pid, mi) => { const r = byPid.get(pid); if (!r || r.p.bot || mi?.k !== 'vi') return; if (r !== jefe) return leeMando(r, mi); const s = Number(mi.s) || 0; if (T.js === null) { T.js = s; return; } if (s !== T.js) { T.js = s; toca(clamp(Number(mi.x) || 0, -12, 12), clamp(Number(mi.z) || 0, -8, 8)); } };
  info.onSeat = (pid) => { const r = byPid.get(pid); if (r) { r.ix = r.iz = 0; r.jn = null; if (r === jefe) T.js = null; } };
  // ---------- Lo que hace quien lleva las vías ----------
  // Vale tocar el túnel o cualquier sitio de su vía (en «Doble sentido», cada mitad es para el túnel de su lado)
  const via = (z) => RZ.reduce((b, q, i) => (Math.abs(q - z) < Math.abs(RZ[b] - z) ? i : b), 0), lado = (x) => (VI && x > 0 ? -1 : 1);
  function toca(x, z) { if (J.E.go) lanza(via(z), lado(x)); }
  function lanza(v, d) { const c = VG.find((q) => !q.on); if (!c || !libre(v, d)) return 0; T.cd[tun(v, d)] = CAR; Object.assign(c, { on: 1, ri: v, d, x: -d * (TX + 0.9), z: RZ[v], a: d > 0 ? 0 : Math.PI, av: AVI, ch: 0 }); tone(150, 0.22, 'sawtooth', 0.05, 0, 110); tone([660, 740, 830, 930][v], 0.1, 'triangle', 0.1); J.envia?.(true); return 1; }
  // ---------- Bots ----------
  function manda(dt, v) {
    const L = info.dedo ? 1 : lv(jefe.p); T.nt -= dt; if (T.nt > 0) return; T.nt = [0.46, 0.34, 0.26][L] * rand(0.6, 1.4); let b = null, m = [0.4, 0.22, 0.12][L];
    for (const d of VI ? [1, -1] : [1]) for (let k = 0; k < 4; k++) {
      if (!libre(k, d)) continue; let s = rand(0, [1.05, 0.7, 0.45][L]);
      for (const r of cor) { if (r.st || r.inv > 0.9) continue; const tt = AVI + ((r.x + d * TX) * d) / v, q = Math.abs(r.z + r.vz * Math.min(0.5, tt) * [0, 0.4, 0.7][L] - RZ[k]); if (q < 1) s += 1.1 - q * 0.6; for (const o of GE) if (o.on && Math.abs(o.z - RZ[k]) < 0.5) { const h = Math.hypot(o.x - r.x, o.z - r.z); if (h < 4) s += (0.6 - h * 0.12) * (o.oro ? 1.5 : 1); } }
      if (s > m) { m = s; b = [k, d]; }
    }
    if (b && lanza(...b)) { const x = -b[1] * (TX - 0.5), z = RZ[b[0]]; info.dedo?.sigue(SOLO, [['mapa', '#unm', [x, z], [x, z], 160]]); }
  }
  function busca(r, dt, v) {
    const L = lv(r.p); r.gt -= dt; if (r.gt <= 0 || (r.ge && !r.ge.on)) { r.gt = rand(0.5, 1); let m = 99; r.ge = null; for (const q of GE) { if (!q.on) continue; let d = Math.hypot(q.x - r.x, q.z - r.z) - (q.oro ? 2.5 : 0); for (const o of cor) if (o !== r && o.ge === q) d += 3.2; if (d < m) { m = d; r.ge = q; } } r.er = [rand(-1, 1), rand(-1, 1)]; }
    // Cuánto falta para que pase por aquí la próxima vagoneta de esa vía (de las que ha visto venir)
    const llega = (n) => { let m = 9; for (const c of VG) if (c.on && c.ri === n) { const q = ((r.x - c.x) * c.d) / v + Math.max(0, c.av), k = c.g.id; if (q < -0.26 || q > m) continue; if (r.vs[k] === undefined) r.vs[k] = Math.random() < [0.66, 0.8, 0.9][L] ? 1 : 0; if (r.vs[k]) m = q; } return m; };
    let dx = (r.ge ? r.ge.x : 0) - r.x, dz = (r.ge ? r.ge.z : 0) - r.z; const s = Math.sign(dz) || 1, en = RZ.findIndex((z) => Math.abs(z - r.z) < 0.92), sig = RZ.findIndex((z) => (z - r.z) * s > 0.1 && (z - r.z) * s < 1.5), l = Math.hypot(dx, dz) || 1, k = Math.min(1, l / 0.5) * [0.82, 0.92, 1][L]; dx = (dx / l) * k; dz = (dz / l) * k;
    if (en >= 0) { const q = llega(en), a = r.z - RZ[en]; if (q < 0.34 && q > 0.08) { if (r.y <= 0) r.want = performance.now(); } else if (q >= 0.34 && q < [0.6, 0.75, 0.9][L] && l > 0.5) { dz = Math.abs(a) > 0.15 ? Math.sign(a) : s; dx *= 0.35; } }   // en la vía: salta o se aparta
    else if (sig >= 0 && llega(sig) < 0.5) { const e = [-4.3, -2.2, 0, 2.2, 4.3].reduce((m, z) => (Math.abs(z - r.z) < Math.abs(m - r.z) ? z : m), 9); dz = clamp((e - r.z) * 3, -1, 1); }   // entre dos vías: espera a que pase
    r.ix = clamp(dx + r.er[0] * 0.08, -1, 1); r.iz = clamp(dz + r.er[1] * 0.06, -1, 1); for (const c of VG) if (!c.on) delete r.vs[c.g.id];
  }
  // ---------- En el móvil de quien lleva las vías ----------
  if (ESP) {
    // Al tocar, la placa se pone gris al momento, sin esperar a la pantalla
    const toq = []; let ant = 0; ESP.apunta = (x, z, f) => { if (f && !ant) { const i = tun(via(z), lado(x)); if (libre(via(z), lado(x))) { T.cd[i] = CAR; toq[i] = performance.now(); } } ant = f; };
    J.recibe = (l) => {
      (l.mc || []).forEach(([x, z, y, st], i) => { const r = cor[i]; if (!r) return; hacia(r, lee(x), lee(z), lee(y), 0.095); if (st && !r.st) { splat(r.x, 1, r.z, '#8fe3ff', 12, 1); vibrate([20, 30, 60]); } r.st = st; }); if (l.nt) T.n = l.nt[0]; (l.tu || []).forEach((q, i) => { const s = q / 20; if (!s && performance.now() - (toq[i] || -1e4) < 350) return; if (!s || Math.abs(s - T.cd[i]) > 0.22) T.cd[i] = s; });
      (l.vg || []).forEach((v, i) => { const c = VG[i]; if (!v) { c.on = 0; return; } if (!c.on) { c.e1 = null; c.on = 1; } c.ri = v[1]; c.d = v[2]; c.a = c.d > 0 ? 0 : Math.PI; c.av = v[3]; hacia(c, lee(v[0]), RZ[v[1]], 0, 0.095); });
      (l.gm || []).forEach((v, i) => { const q = GE[i]; if (v) { q.on = 1; q.x = lee(v[0]); q.z = lee(v[1]); q.oro = v[2]; q.t = 5; } else if (q.on) { q.on = 0; q.fl = 0.6; } });
    };
    J.sigue = (dt) => { for (const r of cor) sigue(r, dt); for (const c of VG) if (c.on) sigue(c, dt); T.cd.forEach((q, i) => { T.cd[i] = Math.max(0, q - dt); }); for (const q of GE) q.fl = Math.max(0, q.fl - dt); };
    const pre = J.prepara; J.prepara = () => { pre(); for (const r of cor) r.e1 = null; }; vistaFija(stage, [[-TX - 0.9, 0, -4], [TX + 0.9, 0, -4], [-TX - 0.9, 0, 4.1], [TX + 0.9, 0, 4.1], [0, 1.7, -5]], 47, VACIO);
  }
  // ---------- Lo que pasa ----------
  function gana(q, r) { q.on = 0; q.fl = 0.6; q.cd = rand(1.1, 2.1); T.n = Math.min(TOT, T.n + (q.oro ? 3 : 1)); if (q.oro) sfx.kgold?.(); else sfx.coin(); let3.pon(q.oro ? '+3' : '+1', q.x, 1.7, q.z, q.oro ? '#ffe066' : '#ffffff', q.oro ? 1.15 : 0.85); splat(q.x, 0.8, q.z, q.oro ? '#ffd23f' : COL[q.k % 3], q.oro ? 12 : 6, 0.8); r.pt = (r.pt || 0) + 1; if (T.n >= TOT) { if (info.dedo) T.n = 0; else if (!finT) finT = J.E.t() + 0.9; } J.envia?.(true); }
  function pilla(r, c) { const p = Math.min(1, T.n); if (!finT) T.n -= p; T.at++; r.st = PAR; r.inv = PAR + INV; const s = Math.sign(r.z - c.z) || (Math.random() < 0.5 ? -1 : 1); r.vx = c.d * 5.4; r.vz = s * 3.2; r.vy = 6.2; r.y = Math.max(r.y, 0.05); r.gd = 0; sfx.kbonk?.(); tone(180, 0.22, 'square', 0.1, 0, 90); splat(r.x, 0.9, r.z, '#8fe3ff', 14, 1.1); let3.pon(p ? `−${p}` : '¡Pum!', r.x, 2, r.z, '#ff8fa8', 1.2); J.envia?.(true); }
  function sim(dt, t) {
    const v = 6.2 + 1.2 * Math.min(1, t / 55); T.cd.forEach((q, i) => { T.cd[i] = Math.max(0, q - dt); }); if (jefe.p.bot) manda(dt, v);
    for (const c of VG) { if (!c.on) continue; if (c.av > 0) { c.av -= dt; if (c.av <= 0) hiss(0.5, 0.12, 'bandpass', 700, 0, 420); continue; } c.x += c.d * v * dt; if ((c.ch = (c.ch || 0) - dt) < 0) { c.ch = 0.34; splat(c.x, 0.2, c.z + 0.4, '#ffd98a', 2, 0.5); } if (Math.abs(c.x) > TX + 1 && c.x * c.d > 0) { c.on = 0; c.g.visible = false; } }
    for (const q of GE) { if (q.fl > 0) q.fl -= dt; if (q.on) { q.t -= dt; if (q.t <= 0) { q.on = 0; q.cd = rand(0.4, 0.9); } continue; } q.cd -= dt; if (q.cd > 0 || q.fl > 0) continue; for (let k = 0; k < 9; k++) { const x = rand(-6.7, 6.7), z = RZ[Math.floor(Math.random() * 4)]; if (GE.some((o) => o.on && Math.hypot(o.x - x, o.z - z) < 2.4) || cor.some((r) => Math.hypot(r.x - x, r.z - z) < 1.7)) continue; const oro = Math.random() < 0.17 && !GE.some((o) => o.on && o.oro); Object.assign(q, { on: 1, x, z, oro: oro ? 1 : 0, t: oro ? 6 : 10 }); if (oro) sfx.sparkle?.(); break; } }
    for (const r of cor) {
      r.inv = Math.max(0, r.inv - dt); if (r.st > 0) { r.st -= dt; if (r.st <= 0) r.st = 0; } else if (r.p.bot) busca(r, dt, v);
      const h = r.st > 0; if (!h && r.want > 0 && performance.now() - r.want < 240 && r.y <= 0) { r.want = -1; r.vy = SAL; r.y = 0.01; if (info.dedo && r.p.bot) info.dedo.toca(r.p.id, '#pqbt', 170); sfx.hop(); }
      const m = Math.hypot(r.ix, r.iz), q = m > 1 ? 1 / m : 1; if (h) { r.vx *= Math.exp(-dt * (r.y > 0 ? 0.6 : 6)); r.vz *= Math.exp(-dt * (r.y > 0 ? 0.6 : 6)); } else { const k = 1 - Math.exp(-dt * (r.y > 0 ? 5 : 13)); r.vx += (r.ix * q * VEL - r.vx) * k; r.vz += (r.iz * q * VEL - r.vz) * k; } r.x = clamp(r.x + r.vx * dt, -HX, HX); r.z = clamp(r.z + r.vz * dt, -HZ, HZ); if (r.y > 0 || r.vy > 0) { r.vy -= GR * dt; r.y += r.vy * dt; if (r.y <= 0) { r.y = 0; r.vy = 0; } }
      if (r.inv <= 0 && !finT) for (const c of VG) { if (!c.on || c.av > 0) continue; const dx = r.x - c.x, dz = r.z - c.z, ca = Math.cos(c.a), sa = Math.sin(c.a), lx = dx * ca - dz * sa, lz = dx * sa + dz * ca; if (Math.abs(lx) > 1.02 || Math.abs(lz) > 0.8) continue; if (r.y < PIE) { pilla(r, c); break; } if (r.vy < 0 && r.y < 1.05) { r.vy = 5.8; sfx.boing(); splat(r.x, 1, r.z, '#ffffff', 4, 0.6); } }
      if (!h && !finT) for (const o of GE) if (o.on && r.y < 1.35 && Math.hypot(o.x - r.x, o.z - r.z) < 0.78) gana(o, r);
    } separa(cor, 0.36);
  }
  // ---------- Dibujo ----------
  function pinta(dt, t) {
    let3.pinta(dt); const fin = J.E.ph === 'end', mk = clamp(T.n / TOT, 0, 1); monton.visible = T.n > 0; monton.scale.lerp(new THREE.Vector3(0.62 + mk * 0.42, 0.25 + mk * 1.35, 0.7 + mk * 0.4), 1 - Math.exp(-dt * 8));
    placas.forEach((l, s) => l.forEach((g, v) => { const d = s ? -1 : 1, cd = T.cd[tun(v, d)], ok = libre(v, d), k = clamp(1 - cd / CAR, 0.05, 1), e = lerp(g.scale.x, ok ? 1 + Math.sin(t * 5 + v) * 0.05 : 0.9, 1 - Math.exp(-dt * 16)); if (ok && !g.si.visible) g.scale.setScalar(1.28); else g.scale.set(e, 1, e); g.si.visible = ok; g.no.visible = !ok; g.q.visible = cd > 0; g.q.scale.set(k, 1, k); }));
    for (const l of bocas) for (const h of l) h.material.opacity = Math.max(0, h.material.opacity - dt * 3);
    for (const c of VG) { c.g.visible = !!c.on && c.av <= 0; if (!c.on) continue; if (c.av > 0) { const h = bocas[c.d > 0 ? 0 : 1][c.ri]; h.material.opacity = 0.55 + Math.sin(t * 34) * 0.35; continue; } c.g.position.set(c.x, 0.08 + Math.abs(Math.sin(t * 22 + c.g.id)) * 0.025, c.z); c.g.rotation.y = c.a; }
    for (const q of GE) { if (q.on) { const s = Math.min(1, ((q.ap = Math.min(1, (q.ap || 0) + dt * 4)) || 0.01)); q.g.visible = q.t > 2 || Math.floor(t * 9) % 2 === 0; q.g.position.set(q.x, 0.72 + Math.sin(t * 3 + q.k) * 0.09, q.z); q.g.rotation.y = t * 2 + q.k; q.g.scale.setScalar(s); q.n.visible = !q.oro; q.o.visible = !!q.oro; q.h.material.color.set(q.oro ? '#ffd23f' : COL[q.k % 3]); } else { q.ap = 0; if (q.fl > 0) { const u = 1 - q.fl / 0.6; q.g.visible = true; q.g.position.set(lerp(q.x, 0, u), lerp(0.9, 1.7, u) + Math.sin(u * Math.PI) * 2.4, lerp(q.z, -5.35, u)); q.g.rotation.y = t * 9; q.g.scale.setScalar(1 - u * 0.35); } else q.g.visible = false; } }
    for (const r of cor) {
      const u = r.u, v = Math.hypot(r.vx, r.vz), h = r.st > 0, air = r.y > 0.02; animateAnimal(r.a, t + r.i, 0, r.gana ? 2 : h ? -1 : 0, 0); r.a.position.set(r.x, r.y, r.z); r.sh.position.set(r.x, 0.09, r.z); r.sh.scale.setScalar(1 - Math.min(0.5, r.y * 0.2)); r.star.visible = h && !air; if (r.star.visible) r.star.rotation.y = t * 5; parpadea(r, r.inv > 0 && !h && J.E.go && !fin, t);
      if (h) { r.gd = (r.gd || 0) + dt; r.a.rotation.set(air ? -r.gd * 11 : 0, r.a.rotation.y, air ? 0 : Math.sin(t * 14) * 0.1); } else r.a.rotation.set(0, giro(r.a.rotation.y, v > 0.5 ? Math.atan2(r.vx, r.vz) : 0, dt * 13), 0); trot(r, u, dt, h || air ? 0 : v, air); if (air && !h) { u.arms[0].rotation.set(0, 0, -2.4); u.arms[1].rotation.set(0, 0, 2.4); }
    }
  }
  return partido(stage, info, J);
}

// ---------- Mando ----------
export function ctrl(c) {
  const { el, g, mg, mine, lv } = c, solo = mg.tm[0][0] === mine.id; css();
  if (c.first) { if (solo) mandoDedo(c, 'vi', play, { lim: [-TX - 1.2, TX + 1.2, -5, 5], frase: 'Toca los túneles: por cada toque sale una vagoneta' }); else mandoCorre(c, 'vi', 'SALTA', 'Toca donde quieras y arrastra'); }
  if (!lv) return; const jug = lv.ph === 'go' || lv.ph === 'prac', [n, tot] = lv.nt || [0, 30]; g.v3?.pon(lv);
  if (solo) { estado(el, lv.ph === 'end' ? 'Mira la pantalla' : !jug ? '¡Que no junten las gemas!' : tot - n <= 4 ? `¡Solo les faltan ${tot - n} gemas!` : `Tienen ${n} gemas de ${tot}`, jug && tot - n <= 4 ? 'mal' : ''); return; }
  const y = (lv.mq || []).find((x) => x[0] === mine.id); if (!y) return; if (y[1] && !g.st) vibrate([180, 40, 90]); g.st = y[1];
  estado(el, lv.ph === 'end' ? 'Mira la pantalla' : !jug ? '¡Preparados!' : y[1] ? '¡Te ha pillado! Se pierde 1 gema' : tot - n <= 4 ? `¡Solo faltan ${tot - n}!` : `Gemas: ${n} de ${tot}`, jug && y[1] ? 'mal' : tot - n <= 4 ? 's' : '');
}

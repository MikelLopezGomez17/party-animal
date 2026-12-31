// El topo del barco (1 contra todos, en secreto): la bodega hace agua y todo el mundo repara con el mismo gesto, pero una persona es el topo y sus tablas se rompen
// solas a los pocos segundos. Nadie sabe quién es (mg.sec): ni la presentación, ni el marcador, ni el mando lo dicen; cada cual mira su papel en su móvil dejando
// pulsado un botón (minigames.js). Si el agua llena la bodega gana el topo. Si el barco aguanta 45 segundos, se vota en los móviles: para pillar al topo hace falta que
// sea quien más votos se lleve; si hay empate, o se acusa a otra persona, se escapa. De vez en cuando también se rompe una tabla buena, para que nadie esté seguro del
// todo. Versión sorpresa «Tablas podridas» (mg.vr = 1): eso pasa mucho más.
import * as THREE from './vendor/three.module.min.js';
import { bag, turned, cbox, motes, paint, skin, glowTex, D } from './mg-mates.js';
import { animateAnimal, portrait } from './scene.js';
import { sfx, tone, hiss } from './sfx.js';
import { rand, clamp, lerp, vibrate, wait, esc, nameTag } from './mgkit.js';
import { css, splats, trot, giro, separa, mandoCorre, estado, aviso } from './mgequipo.js';
import { SOL, lisa, disco, figuras, nivel, suelta, leeMando, partido, camara, letreros } from './mgisla.js';
import { decorado } from './decor.js';
import { aro } from './mguno.js';
import { performance, setInterval, clearInterval } from './reloj.js';

const HX = 6.1, Z0 = -2.4, Z1 = 2.95, ZW = -3.3, REP = 45, VOTA = 17;   // medio ancho, fondo y frente de la bodega, dónde está el casco, segundos reparando y segundos para votar
const VEL = 4.2, DIST = 1.2, GG = 5, GA = 8;   // lo que se corre, desde dónde se llega a reparar, y golpes para tapar una grieta y un agujero
const NAT = { 2: 2.5, 3: 1.85 }, MAD = [3.4, 5], SAB = [3, 6], FLU = { 2: 2.25, 3: 1.95 }, ACH = 0.6, RUI = [0.14, 0.42];   // cada cuánto sale una grieta, lo que tarda en abrirse, lo que aguanta una tabla del topo, agua que entra por cada agujero, la que se achica sola y tablas buenas que se rompen
// Sitios por donde entra agua: [x, z, 1 si es en la pared]
const SITIO = [[-5.2, Z0, 1], [-2.6, Z0, 1], [0, Z0, 1], [2.6, Z0, 1], [5.2, Z0, 1], [-4.1, 0.05, 0], [-1.35, 0.7, 0], [1.5, 0, 0], [4.25, 0.75, 0], [-3, 2.35, 0], [0.35, 2.5, 0], [3.1, 2.45, 0]];
const suave = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };

export async function play(stage, info) {
  css();
  const { mg } = info, S = stage.scene, lv = nivel(info), world = new THREE.Group(), clock = { value: 0 }, splat = splats(stage), let3 = letreros(stage, world), SOLO = mg.tm[0][0], NC = clamp(mg.tm[1].length, 2, 3), PODR = mg.vr === 1, RUIDO = RUI[PODR ? 1 : 0], CADA = NAT[NC] * (PODR ? 1.35 : 1), ENTRA = FLU[NC] * (PODR ? 0.72 : 1);
  stage.dentro = true; S.background = new THREE.Color('#1b6db4'); S.add(world);
  // ---------- El fondo del mar, alrededor del barco ----------
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(52, 24), skin(paint(1300, 600, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#7fe3f7'); g.addColorStop(0.3, '#37a6df'); g.addColorStop(0.72, '#1a66ad'); g.addColorStop(1, '#123f7d'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.1)'; for (let i = 0; i < 9; i++) { const x = 30 + i * 150; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 56, 0); c.lineTo(x - 90, h); c.lineTo(x - 230, h); c.fill(); } c.fillStyle = '#0f3870'; for (let i = 0; i < 26; i++) { const x = i * 54, a = 40 + ((i * 37) % 60); c.beginPath(); c.ellipse(x, h, 60, a, 0, 0, 7); c.fill(); } c.strokeStyle = '#1f7f8f'; c.lineCap = 'round'; for (let i = 0; i < 34; i++) { const x = (i * 83) % w, a = 70 + ((i * 53) % 90); c.lineWidth = 9 + (i % 3) * 3; c.beginPath(); c.moveTo(x, h); c.bezierCurveTo(x - 26, h - a * 0.4, x + 30, h - a * 0.7, x + ((i % 2) * 20 - 10), h - a); c.stroke(); } }))); m.position.set(0, 1.5, -13); world.add(m); }
  world.add(motes(clock, { n: 34, box: [-15, 15, -4, 9, -9, -5], vel: [0.02, 0.75, 0], cols: ['#ffffff', '#c9f4ff'], alpha: 0.75 }));
  const peces = [['#ffb13d', '#ff7a2f'], ['#ff7fb0', '#e0467f'], ['#ffe066', '#e0a92f']].flatMap(([c, c2], k) => { const B = bag(SOL); B.add(D.ball, c, [0, 0, 0], [0.42, 0.27, 0.14], null, { low: c2 }).add(D.cone, c2, [-0.46, 0, 0], [0.2, 0.3, 0.06], [0, 0, -Math.PI / 2]).add(D.ball, '#ffffff', [0.24, 0.06, 0.11], 0.07).add(D.ball, '#1d1b3a', [0.27, 0.06, 0.16], 0.036); return [0, 1].map((j) => { const m = suelta(B.mesh({ ink: 0.0034 })), q = { m, d: j ? 1 : -1, x: rand(-14, 14), y: -1 + k * 2.1 + j * 1.2, z: -8 - k, v: 0.7 + k * 0.25, f: k * 2 + j }; m.scale.setScalar(1.35 - k * 0.12); world.add(m); return q; }); });
  // ---------- La bodega: suelo de tablas, casco con cuadernas, ojos de buey, faroles, barriles y cajas ----------
  const tablon = (c, w, h, n, cols, linea, clavo) => { for (let y = 0; y < n; y++) { const a = (y / n) * h, b = h / n; let x = -((y * 137) % 260); while (x < w) { const l = 230 + ((x * 7 + y * 91) % 150 + 150) % 150; c.fillStyle = cols[Math.abs(Math.round(x + y * 3)) % cols.length]; c.fillRect(x, a, l, b); c.fillStyle = 'rgba(60,30,14,.12)'; for (let k = 0; k < 3; k++) c.fillRect(x + 12, a + b * (0.24 + k * 0.24), l - 30 - k * 40, 2.5); c.fillStyle = linea; c.fillRect(x + l - 3, a, 4, b); c.fillStyle = clavo; for (const q of [0.26, 0.74]) { c.beginPath(); c.arc(x + 11, a + b * q, 3.4, 0, 7); c.fill(); c.beginPath(); c.arc(x + l - 14, a + b * q, 3.4, 0, 7); c.fill(); } x += l; } c.fillStyle = linea; c.fillRect(0, a, w, 4); } };
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(13.9, 7.1).rotateX(-Math.PI / 2), skin(paint(1390, 710, (c, w, h) => { tablon(c, w, h, 9, ['#c98d55', '#c0834b', '#d0965e', '#b97c46'], '#8a5630', '#7a4a2a'); const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(58,26,20,.42)'); g.addColorStop(0.3, 'rgba(58,26,20,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }))); m.position.set(0, 0, 0.2); world.add(m); }
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(14, 5.4), skin(paint(1400, 540, (c, w, h) => { tablon(c, w, h, 9, ['#9a6238', '#925b33', '#a26a3f'], '#5f371d', '#573119'); const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(36,14,30,.55)'); g.addColorStop(0.45, 'rgba(36,14,30,0)'); g.addColorStop(1, 'rgba(36,14,30,.3)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }))); m.position.set(0, 2.6, ZW); world.add(m); }
  const marT = paint(256, 128, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#b9f1ff'); g.addColorStop(0.42, '#6fd3f5'); g.addColorStop(0.44, '#2f9fe0'); g.addColorStop(1, '#176bb5'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.strokeStyle = '#ffffff'; c.lineWidth = 5; c.beginPath(); for (let x = 0; x <= w; x += 4) c.lineTo(x, h * 0.43 + Math.sin((x / w) * Math.PI * 4) * 5); c.stroke(); }); marT.wrapS = THREE.RepeatWrapping; marT.repeat.set(0.5, 1); const marM = skin(marT);
  const FAR = [-3.9, 0, 3.9].map((x) => ({ x, g: new THREE.Group() }));
  { const B = bag(SOL), d = decorado(SOL, 5), M = '#a8683b', MB = '#6b3d20', AM = '#ffd23f';
    for (const x of [-6.75, -3.9, -1.3, 1.3, 3.9, 6.75]) B.add(cbox(0.36, 5.4, 0.42, 0.07), M, [x, 2.6, ZW + 0.16], 1, null, { low: MB }).add(cbox(0.52, 0.3, 0.62, 0.06), MB, [x, 0.14, ZW + 0.24]);
    B.add(cbox(14.6, 0.46, 0.6, 0.08), M, [0, 5.1, ZW + 0.3], 1, null, { low: MB }).add(cbox(14.6, 0.22, 2.3, 0.05), MB, [0, 5.4, ZW + 1]);
    for (const x of [-5.2, -2.6, 2.6, 5.2]) { B.add(new THREE.TorusGeometry(0.62, 0.12, 8, 26), AM, [x, 3.35, ZW + 0.08], 1, null, { low: '#d99a1e' }); for (let i = 0; i < 6; i++) B.add(D.ball, '#b9801c', [x + Math.cos(i * 1.047) * 0.62, 3.35 + Math.sin(i * 1.047) * 0.62, ZW + 0.2], 0.05); const o = new THREE.Mesh(new THREE.CircleGeometry(0.6, 28), marM); o.position.set(x, 3.35, ZW + 0.05); world.add(o); }
    // Un timón viejo colgado en medio
    B.add(new THREE.TorusGeometry(0.5, 0.075, 8, 24), '#c98d55', [0, 3.45, ZW + 0.18], 1, null, { low: MB }).add(D.cyl, AM, [0, 3.45, ZW + 0.2], [0.13, 0.16, 0.13], [Math.PI / 2, 0, 0]); for (let i = 0; i < 8; i++) { const a = i * 0.7854; B.add(cbox(0.07, 0.62, 0.07, 0.02), '#b97c46', [Math.cos(a) * 0.42, 3.45 + Math.sin(a) * 0.42, ZW + 0.18], 1, [0, 0, a - Math.PI / 2]); }
    // Costados y frente: el barco está abierto por delante, como una casa de muñecas
    for (const s of [-1, 1]) B.add(cbox(0.3, 3.6, 7.2, 0.06), '#8d5631', [s * 7.05, 1.7, 0.2], 1, null, { low: MB }).add(cbox(0.56, 5.9, 0.6, 0.12), M, [s * 7.12, 2.3, 3.85], 1, null, { low: MB }).add(cbox(0.44, 0.26, 7.4, 0.06), M, [s * 7.05, 3.55, 0.2], 1, null, { low: MB });
    B.add(cbox(14.8, 0.66, 0.6, 0.12), M, [0, -0.36, 3.95], 1, null, { low: MB }).add(cbox(14.9, 0.14, 0.7, 0.04), AM, [0, -0.02, 3.95]).add(cbox(13.4, 0.9, 0.5, 0.14), '#d5564f', [0, -1.02, 3.86], 1, null, { low: '#9c3138' }).add(cbox(11.2, 0.9, 0.44, 0.14), '#c74a47', [0, -1.7, 3.78], 1, null, { low: '#8a2b33' }).add(cbox(8, 0.8, 0.4, 0.14), '#b8413f', [0, -2.36, 3.7], 1, null, { low: '#7c262e' });
    d.barril(-6.45, -2.55, 0.95); d.caja(6.4, -2.6, 0.95, 0.2); d.caja(6.42, -1.6, 0.7, -0.15); d.barril(6.5, 3, 0.8);
    world.add(B.mesh({ ink: 0.0032 })); d.mete(world, clock);
    for (const f of FAR) { const L = bag(SOL); L.add(D.cyl, '#4a3a4a', [0, -0.4, 0], [0.025, 0.8, 0.025]).add(turned([[0, -0.8], [0.2, -0.86], [0.24, -0.94], [0, -0.94]], 14), '#5a4a5e').add(D.ball, '#fff1b8', [0, -1.14, 0], [0.17, 0.2, 0.17], null, { glow: 1 }).add(turned([[0, -1.34], [0.22, -1.34], [0.24, -1.42], [0, -1.44]], 14), '#5a4a5e'); for (let i = 0; i < 4; i++) L.add(D.cyl, '#5a4a5e', [Math.cos(i * 1.571 + 0.78) * 0.2, -1.14, Math.sin(i * 1.571 + 0.78) * 0.2], [0.022, 0.4, 0.022]); const h = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glowTex(), color: '#ffcf6a', transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false })); h.scale.setScalar(3.1); h.position.set(0, -1.14, 0.1); f.g.add(suelta(L.mesh({ ink: 0.0032 })), h); f.g.position.set(f.x, 5.2, -1.95); world.add(f.g); } }
  // Dos barriles que flotan cuando sube el agua
  const flota = [[-6.35, 1.7, 0.4], [6.35, 1.2, 1.9]].map(([x, z, f]) => { const B = bag(SOL); B.add(turned([[0, -0.4], [0.3, -0.4], [0.38, 0], [0.3, 0.4], [0, 0.4]], 14), '#b97c46', [0, 0, 0], 1, null, { low: '#7a4a2a' }); for (const y of [-0.24, 0.24]) B.add(D.cyl, '#5a5570', [0, y, 0], [0.365, 0.07, 0.365]); const m = suelta(B.mesh({ ink: 0.0032 })); world.add(m); return { m, x, z, f }; });
  // El agua de dentro
  const agM = lisa('#2fa8ea', 0.5), agua = new THREE.Mesh(new THREE.PlaneGeometry(13.8, 7.1).rotateX(-Math.PI / 2), agM), olaT = paint(512, 256, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineCap = 'round'; for (let i = 0; i < 26; i++) { const x = (i * 97) % w, y = (i * 61) % h, l = 26 + ((i * 31) % 44); c.lineWidth = 3 + (i % 3) * 1.5; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l / 2, y - 9, x + l, y); c.stroke(); } }); olaT.wrapS = olaT.wrapT = THREE.RepeatWrapping; olaT.repeat.set(2, 1);
  const olas = new THREE.Mesh(new THREE.PlaneGeometry(13.8, 7.1).rotateX(-Math.PI / 2), skin(olaT, { transparent: true, opacity: 0.55, depthWrite: false })); agua.position.z = olas.position.z = 0.25; agua.renderOrder = 2; olas.renderOrder = 3; world.add(agua, olas);
  // ---------- Los sitios por donde entra: grieta, agujero, tabla, aro en el suelo y barra ----------
  const gri = skin(paint(256, 160, (c, w, h) => { c.clearRect(0, 0, w, h); c.lineJoin = 'round'; c.lineCap = 'round'; const tr = (g, col) => { c.strokeStyle = col; c.lineWidth = g; c.beginPath(); c.moveTo(16, 92); c.lineTo(62, 58); c.lineTo(88, 98); c.lineTo(132, 52); c.lineTo(160, 104); c.lineTo(200, 66); c.lineTo(242, 86); c.moveTo(88, 98); c.lineTo(78, 138); c.moveTo(132, 52); c.lineTo(142, 18); c.moveTo(160, 104); c.lineTo(180, 140); c.stroke(); }; tr(24, '#6fd3f5'); tr(13, '#1d1b3a'); }), { transparent: true, depthWrite: false });
  const anil = aro(0.52, 0.7), barF = lisa('#1d1b3a', 0.85), barV = lisa('#4be08a');
  const P = SITIO.map(([x, z, w], i) => {
    const q = { i, x, z, w, fx: x, fy: w ? 1.05 : 0.05, fz: w ? ZW + 0.1 : z, e: 0, t: 0, ma: 5, tab: 0, fal: 0, gr: 0, pr: 0, q: null, ap: 0, vu: 0, vt: 0, k: 0 }, g = new THREE.Group(); g.position.set(q.fx, q.fy, q.fz); if (!w) g.rotation.x = -Math.PI / 2; world.add(g);
    q.gm = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.06), gri); q.gm.position.z = 0.015; q.gm.renderOrder = 1; q.hm = new THREE.Mesh(new THREE.CircleGeometry(0.4, 9), lisa('#16233f')); q.hm.position.z = 0.02;
    const T = bag({ ...SOL, seed: i + 2 }); T.add(cbox(1.5, 0.34, 0.1, 0.04), '#e8b878', [0, 0.02, 0.07], 1, [0, 0, 0.42], { low: '#b9814d' }).add(cbox(1.5, 0.34, 0.1, 0.04), '#f0c68c', [0, 0, 0.15], 1, [0, 0, -0.36], { low: '#c08a55' }); for (const [a, b] of [[-0.58, 0.24], [0.58, -0.22], [-0.56, -0.26], [0.56, 0.28]]) T.add(D.ball, '#5a5570', [a, b, 0.2], 0.055); q.tm = suelta(T.mesh({ ink: 0.003 }));
    g.add(q.gm, q.hm, q.tm); q.ar = new THREE.Mesh(anil, lisa('#ffd23f', 0.95)); q.ar.position.set(x, 0.05, z); q.ba = new THREE.Group(); const b0 = new THREE.Mesh(new THREE.PlaneGeometry(1.34, 0.26), barF); q.bv = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 0.16).translate(0.62, 0, 0), barV); q.bv.position.set(-0.62, 0, 0.01); q.ba.add(b0, q.bv); q.ba.position.set(x, w ? 2.05 : 1.95, z + (w ? 0 : -0.3)); b0.renderOrder = 4; q.bv.renderOrder = 5; world.add(q.ar, q.ba); return q;
  });
  const NJ = 18, MA = new THREE.Matrix4(), CERO = new THREE.Matrix4().makeScale(0, 0, 0), chorro = new THREE.InstancedMesh(D.dot, lisa('#7fdcff', 0.95), P.length * NJ), espuma = new THREE.InstancedMesh(disco, lisa('#e9fbff', 0.8), P.length); for (const m of [chorro, espuma]) { m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); world.add(m); }
  // ---------- La tripulación, cada cual con su mazo ----------
  const rig = figuras(stage, { ...info, teams: info.teams.map((t) => ({ ...t, col: '' })) }, world, 0.8), byPid = new Map(rig.map((r) => [r.p.id, r])), topo = byPid.get(SOLO), nT = rig.length;
  rig.forEach((r) => { const B = bag(SOL); B.add(D.cyl, '#a8683b', [0, 0, 0.24], [0.05, 0.62, 0.05], [Math.PI / 2, 0, 0]).add(cbox(0.24, 0.46, 0.24, 0.05), '#8b93b0', [0, 0, 0.56], 1, null, { low: '#5a5f7e' }); r.mz = suelta(B.mesh({ ink: 0.0032 })); r.mz.position.set(0, -0.46, 0.04); r.mz.scale.setScalar(1.15); r.u.arms[1].add(r.mz); });
  // El disfraz del topo: casco de minero, gafas redondas, nariz de estrella y garras. No sale hasta el final
  const traje = new THREE.Group(), garras = []; { const B = bag(SOL); B.add(turned([[0, -0.07], [0.56, -0.07], [0.56, -0.02], [0.42, 0], [0.36, 0.2], [0.2, 0.33], [0, 0.36]], 20), '#ffd23f', [0, 0.46, -0.02], 1, null, { low: '#e09a1e' }).add(cbox(0.1, 0.34, 0.78, 0.04), '#ffb52a', [0, 0.68, -0.02], [1, 0.6, 1]).add(D.cyl, '#5a5570', [0, 0.6, 0.4], [0.16, 0.16, 0.16], [Math.PI / 2, 0, 0]).add(D.ball, '#fffbe0', [0, 0.6, 0.48], [0.13, 0.13, 0.05], null, { glow: 1 }); for (const s of [-1, 1]) B.add(new THREE.TorusGeometry(0.17, 0.035, 8, 20), '#1d1b3a', [s * 0.2, 0.14, 0.5]).add(D.ball, '#2b3a66', [s * 0.2, 0.14, 0.49], [0.15, 0.15, 0.04]); for (let i = 0; i < 9; i++) { const a = i * 0.698; B.add(D.ball, '#ff8fb0', [Math.cos(a) * 0.15, -0.09 + Math.sin(a) * 0.15, 0.62], [0.08, 0.08, 0.09]); } B.add(D.ball, '#ff5f8f', [0, -0.09, 0.66], 0.1); traje.add(suelta(B.mesh({ ink: 0.0034 }))); traje.visible = false; topo.u.head.add(traje);
    for (const s of [0, 1]) { const C = bag(SOL); C.add(D.ball, '#ff9dbb', [0, -0.52, 0.08], [0.2, 0.17, 0.2]); for (const k of [-1, 0, 1]) C.add(D.cone, '#fff4e0', [k * 0.11, -0.6, 0.26], [0.05, 0.2, 0.05], [1.3, 0, 0]); const m = suelta(C.mesh({ ink: 0.0034 })); m.visible = false; topo.u.arms[s].add(m); garras.push(m); } }
  // El foco de la votación
  const foco = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 1.15, 6.4, 26, 1, true), new THREE.MeshBasicMaterial({ color: '#fff3b0', transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })), foA = new THREE.Mesh(disco, lisa('#fff3b0', 0.4)); foco.visible = foA.visible = false; foco.renderOrder = 6; world.add(foco, foA);
  camara(stage, 1.62, 7.9, 12.9, [0, 1.35, -0.5], 1, 1.9);
  const T = { ag: 0, ve: 0, nx: 1, fin: 0, hun: 0, tem: 0, arr: 0, hk: 0 }, V = { on: 0, v: new Map(), fase: 0, a: null, fi: [], t: 0, res: '', x: 0 }, avisa = aviso(stage); let bip = 6;
  const J = {
    id: 'topo', world, rig, T: REP + VOTA, clock, ms: 90, titulo: PODR ? '¡Tablas podridas!' : 'El topo del barco', sub: 'Alguien estropea el barco. ¿Quién será?', ayuda: 'Reparad las grietas y fijaos en quién puso las tablas que se rompen', ya: '¡A reparar!',
    prepara() {
      Object.assign(T, { ag: 0, ve: 0, nx: 0.9, fin: 0, hun: 0, tem: 0, arr: 0, hk: 0, mx: 0 }); Object.assign(V, { on: 0, v: new Map(), fase: 0, a: null, t: 0, res: '' }); for (const f of V.fi) world.remove(f.m); V.fi = []; bip = 6; foco.visible = foA.visible = traje.visible = false; garras.forEach((m) => { m.visible = false; });
      for (const q of P) Object.assign(q, { e: 0, t: 0, tab: 0, fal: 0, gr: 0, pr: 0, q: null, ap: 0, vu: 0, vt: 20, k: 0 });
      rig.forEach((r, i) => { Object.assign(r, { x: (i - (nT - 1) / 2) * 2.3, z: 1.5, y: 0, vx: 0, vz: 0, mira: 0, go: 0, want: -1, sd: 0, ob: null, nt: 0, arr: 0, cer: 0, sos: new Map(), bt: 0, vo: 0, mx: (i - (nT - 1) / 2) * 2.75, wd: null }); r.mz.visible = true; });
    },
    marca: () => [`${Math.round(T.ag)} %`, String(T.arr)], lider: () => [], reloj: () => { if (J.E.ph !== 'end') V.rl = Math.max(0, Math.ceil((V.on ? V.t + VOTA : REP) - J.E.t())); return `${V.rl} s`; }, acaba: () => T.fin > 0 && J.E.t() > T.fin, valor: (id) => { const v = V.res === 'bien'; return id === SOLO ? (v ? 0 : 1) : v ? 1 : 0; },
    vivo: () => ({ ag: Math.round(T.ag), vt: V.on, vq: V.on ? [...V.v.keys()] : [], tp: rig.map((r) => [r.p.id, r.arr, r.cer]) }), sim, pinta, quita: () => avisa(''), dat: () => `${Math.round(T.mx)}% ${T.arr}t ${V.res}`,
    final: () => { const nm = topo.p.nm; return V.res === 'bien' ? { big: '¡Topo a la vista!', sub: `Era ${nm}, y no cuela` } : V.res === 'hundido' ? { big: '¡Al fondo del mar!', sub: `El topo era ${nm}` } : { big: '¡El topo se escapa!', sub: `Era ${nm}` }; }, cierre,
  };
  info.input = (pid, mi) => { const r = byPid.get(pid); if (!r || r.p.bot || mi?.k !== 'tp') return; if (mi.vo) { vota(pid, String(mi.vo)); return; } leeMando(r, mi); };
  info.onSeat = (pid) => { const r = byPid.get(pid); if (r) { r.ix = r.iz = 0; r.jn = null; } };
  // ---------- Lo que pasa ----------
  function grieta() { const L = P.filter((q) => q.e === 0 && !(q.fal > 0) && (!q.tab || q.vt > 11) && rig.every((r) => Math.hypot(r.x - q.x, r.z - q.z) > 0.9)); if (!L.length) return; const q = L.sort((a, b) => a.tab - b.tab || Math.random() - 0.5)[Math.floor(Math.random() * Math.min(4, L.length))]; Object.assign(q, { e: 1, t: 0, ma: rand(...MAD), tab: 0, pr: 0, gr: 0 }); tone(170, 0.12, 'square', 0.05, 0, 90); hiss(0.1, 0.05, 'bandpass', 1500, 0.02, 700); }
  function abre(q, gr) { Object.assign(q, { e: 2, t: 0, gr, pr: 0, tab: 0, fal: 0 }); splat(q.fx, q.fy + 0.2, q.fz + 0.1, '#9fe6ff', gr ? 14 : 8, gr ? 1 : 0.8); sfx.splash?.(); J.envia?.(); }
  function revienta(q) {
    const de = q.q; q.vu = 1; T.tem = 0.35; sfx.crash(); let3.pon('¡Crac!', q.fx, q.fy + 1.3, q.fz + 0.3, '#ff6a5f', 1.15); splat(q.fx, q.fy + 0.2, q.fz + 0.2, '#e8b878', 8, 0.9); abre(q, 1);
    // Los bots se fijan (unos más que otros) en quién había puesto esa tabla
    for (const r of rig) if (r.p.bot && r !== topo && de) { const L = lv(r.p), ve = Math.random() < [0.24, 0.4, 0.66][L], o = ve ? de : rig.filter((x) => x !== r)[Math.floor(Math.random() * (nT - 1))]; if (o !== r) r.sos.set(o.p.id, (r.sos.get(o.p.id) || 0) + (ve ? 1 : 0.6)); }
  }
  function golpe(r) {
    r.go = 1; const q = P.filter((o) => o.e > 0).map((o) => ({ o, d: Math.hypot(o.x - r.x, o.z - r.z) })).filter((o) => o.d < DIST).sort((a, b) => a.d - b.d)[0]?.o; if (!q) { hiss(0.06, 0.03, 'bandpass', 800, 0, 400); return; }
    r.mira = q.w ? Math.PI : Math.atan2(q.x - r.x, q.z - r.z + 0.001); q.gol = 0.9; q.pr += 1 / (q.e === 1 ? GG : GA); tone(260 + q.pr * 170, 0.06, 'square', 0.06); hiss(0.05, 0.05, 'bandpass', 1900, 0, 900); splat(q.fx, q.fy + 0.15, q.fz + 0.15, '#e8b878', 2, 0.55);
    if (q.pr >= 0.999) { Object.assign(q, { e: 0, tab: 1, ap: 1, pr: 0, vt: 0, q: r, fal: r === topo ? rand(...SAB) : Math.random() < RUIDO ? rand(5, 11) : 0 }); r.arr++; T.arr++; sfx.stamp(); tone(660, 0.09, 'triangle', 0.09, 0.05); splat(q.fx, q.fy + 0.2, q.fz + 0.2, '#fff1c9', 5, 0.7); J.envia?.(true); }
  }
  const hunde = () => { T.hun = 1; T.fin = J.E.t() + 1.5; V.res = 'hundido'; sfx.rumble(); sfx.splash?.(); avisa('¡El barco se hunde!'); J.envia?.(true); };
  function abreUrnas() {
    V.on = 1; V.t = J.E.t(); bip = 6; for (const q of P) { if (q.e) { q.tab = 1; q.ap = 1; } q.e = 0; q.fal = 0; q.pr = 0; } avisa('¿Quién es el topo? ¡A votar en el móvil!'); sfx.bell(); [523, 659, 784].forEach((f, i) => tone(f, 0.14, 'triangle', 0.12, 0.1 + i * 0.1));
    for (const r of rig) { r.ob = null; r.go = 0; r.want = -1; r.ix = r.iz = 0; r.bt = r.p.bot ? rand(2.6, 7.5) : 0; r.mz.visible = false; } J.envia?.(true);
  }
  function vota(de, a) { if (!V.on || T.fin || J.E.ph !== 'go' || V.v.has(de) || de === a || !byPid.has(a) || !byPid.has(de)) return; V.v.set(de, a); const r = byPid.get(de); r.vo = 1; sfx.pop(); let3.pon('¡Voto!', r.x, 2.5, r.z, '#4be08a'); if (V.v.size >= nT) T.fin = J.E.t() + 1; J.envia?.(true); }
  // ---------- Bots ----------
  function piensa(r, dt) {
    const L = info.dedo ? 1 : lv(r.p), mio = r === topo; r.nt -= dt; if (r.ob && r.ob.e === 0) { r.ob = null; r.nt = Math.min(r.nt, [0.7, 0.4, 0.2][L]); r.wd = null; }
    if (!r.ob && r.nt <= 0) { r.nt = [0.5, 0.35, 0.2][L] * rand(0.7, 1.3); r.ob = P.filter((q) => q.e > 0).map((q) => ({ q, v: Math.hypot(q.x - r.x, q.z - r.z) - (q.e === 2 ? 1.6 + q.gr : 0) + rig.filter((o) => o !== r && o.ob === q).length * 3.2 + (mio && q.e === 2 && q.gr ? 2 : 0) })).sort((a, b) => a.v - b.v)[0]?.q || null; if (r.ob) r.gx = rand(-0.35, 0.35); else if (!r.wd || Math.random() < 0.3) r.wd = [rand(-HX + 0.8, HX - 0.8), rand(-1, 2)]; }
    const o = r.ob ? [r.ob.x + r.gx, r.ob.w ? r.ob.z + 0.12 : r.ob.z + 0.55] : r.wd; if (!o) { r.ix = r.iz = 0; return; } const dx = o[0] - r.x, dz = o[1] - r.z, d = Math.hypot(dx, dz), v = r.ob ? 1 : 0.45; if (d > 0.3) { r.ix = (dx / d) * v; r.iz = (dz / d) * v; } else { r.ix = r.iz = 0; if (!r.ob) r.wd = null; }
    if (r.ob && Math.hypot(r.ob.x - r.x, r.ob.z - r.z) < DIST - 0.1 && (r.sd -= dt) <= 0) { r.sd = 1 / ([2.7, 4.1, 5.8][L] * rand(0.8, 1.2)); r.want = performance.now(); }
  }
  // ---------- Reglas ----------
  function sim(dt) {
    const t = J.E.t(), ya = performance.now(); T.tem = Math.max(0, T.tem - dt); { const l = Math.ceil((V.on ? V.t + VOTA : REP) - t); if (J.E.ph === 'go' && !T.fin && l < bip && l > 0) { bip = l; sfx.count(); } }
    if (T.hun) { T.hk = Math.min(1, T.hk + dt / 1.6); return; }
    if (V.on) {
      T.ag = Math.max(0, T.ag - dt * 55); for (const r of rig) { const dx = r.mx - r.x, dz = 1.35 - r.z, d = Math.hypot(dx, dz), v = Math.min(5.2, d * 7); if (d > 0.04) { r.x += (dx / d) * v * dt; r.z += (dz / d) * v * dt; r.vx = (dx / d) * v; r.vz = (dz / d) * v; r.mira = d > 0.3 ? Math.atan2(dx, dz) : 0; } else { r.vx = r.vz = 0; r.mira = 0; }
        if (r.bt > 0 && (r.bt -= dt) <= 0) { const l = rig.filter((o) => o !== r).map((o) => ({ o, v: r === topo ? rand(0, 1) + (rig.reduce((n, x) => n + (x.sos.get(o.p.id) || 0), 0)) * 0.5 : (r.sos.get(o.p.id) || 0) + rand(0, 0.7) })).sort((a, b) => b.v - a.v); vota(r.p.id, l[0].o.p.id); } }
      return;
    }
    if (T.fin) return; T.nx -= dt; if (T.nx <= 0) { T.nx = CADA * rand(0.75, 1.25); grieta(); }
    let f = 0; for (const q of P) { q.vt += dt; if (q.e) { q.t += dt; if (q.gol > 0) q.gol -= dt; else q.pr = Math.max(0, q.pr - dt * 0.25); if (q.e === 1 && q.t > q.ma) abre(q, 0); } if (q.fal > 0 && (q.fal -= dt) <= 0) { q.fal = 0; revienta(q); } if (q.e === 2) f += ENTRA * (q.gr ? 1.55 : 1); }
    T.ag = clamp(T.ag + (f - ACH) * dt, 0, 100); T.mx = Math.max(T.mx || 0, T.ag); if (T.ag >= 100 && J.E.ph === 'go') return hunde();
    for (const r of rig) {
      if (r.p.bot) piensa(r, dt); const tap = r.want > 0 && ya - r.want < 200; if (tap) { r.want = -1; golpe(r); }
      const h = Math.hypot(r.ix, r.iz), m = Math.min(1, h), v = VEL * (1 - 0.3 * (T.ag / 100)) * (r.go > 0.4 ? 0.35 : 1), k = 1 - Math.exp(-dt * 13); r.vx += ((h > 0.05 ? (r.ix / h) * m * v : 0) - r.vx) * k; r.vz += ((h > 0.05 ? (r.iz / h) * m * v : 0) - r.vz) * k; r.x = clamp(r.x + r.vx * dt, -HX, HX); r.z = clamp(r.z + r.vz * dt, Z0, Z1); if (Math.hypot(r.vx, r.vz) > 0.5 && r.go < 0.5) r.mira = Math.atan2(r.vx, r.vz); r.cer = P.some((q) => q.e > 0 && Math.hypot(q.x - r.x, q.z - r.z) < DIST) ? 1 : 0;
    }
    separa(rig, 0.4); for (const r of rig) { r.x = clamp(r.x, -HX, HX); r.z = clamp(r.z, Z0, Z1); } if (J.E.ph === 'go' && t >= REP) abreUrnas();
  }
  // ---------- El recuento: caen los votos, redoble y se descubre quién era ----------
  function descubre() { V.fase = 3; V.a = topo; V.x = 0; traje.visible = true; garras.forEach((m) => { m.visible = true; }); topo.mz.visible = false; sfx.kgold?.(); sfx.boing(); splat(topo.x, 1.5, topo.z, '#ffd23f', 14, 0.9); info.teams[0].nm = topo.p.nm; info.teams[0].col = topo.p.co; info.teams[1].nm = 'Equipo'; }
  async function cierre() {
    if (V.res === 'hundido') { V.fase = 4; await wait(1100); if (!stage.alive) return; avisa(''); descubre(); await wait(1700); return; }
    avisa(''); await wait(350); const n = new Map(); let k = 0; for (const [de, a] of V.v) { if (!stage.alive) return; const o = byPid.get(a), d = byPid.get(de), c = (n.get(a) || 0) + 1, m = nameTag(d.p.nm, d.p.co, 0.5); n.set(a, c); m.position.set(o.x, 6, o.z + 0.1); world.add(m); V.fi.push({ m, y: 2.35 + c * 0.46, t: 0 }); sfx.pop(); tone(440 + k++ * 90, 0.09, 'triangle', 0.1); await wait(480); }
    const L = [...n].sort((a, b) => b[1] - a[1]), emp = !L.length || (L[1] && L[1][1] === L[0][1]), ac = emp ? null : byPid.get(L[0][0]); V.res = ac === topo ? 'bien' : 'mal'; if (!stage.alive) return;
    V.fase = 2; V.a = ac; sfx.drum?.(); await wait(ac ? 1500 : 1100); if (!stage.alive) return; if (ac !== topo) { avisa(ac ? `${ac.p.nm} no era el topo` : '¡Empate a votos!'); sfx.bad(); V.fase = 5; await wait(1500); avisa(''); if (!stage.alive) return; } descubre(); await wait(1900);
  }
  // ---------- Dibujo ----------
  function pinta(dt, t) {
    let3.pinta(dt); const fin = J.E.ph === 'end', hk = T.hun ? (fin ? Math.min(1, (T.hk += dt / 1.6)) : T.hk) : 0; world.rotation.z = Math.sin(t * 0.8) * 0.009 + suave(hk) * 0.14; world.position.set(T.tem > 0 ? Math.sin(t * 70) * 0.06 * (T.tem / 0.35) : 0, -suave(hk) * 0.9, 0);
    T.ve = lerp(T.ve, T.hun ? 100 + hk * 45 : T.ag, 1 - Math.exp(-dt * 6)); const ya = -0.1 + (T.ve / 100) * 1.3; agua.visible = olas.visible = T.ve > 0.8; agua.position.y = ya + Math.sin(t * 1.6) * 0.012; olas.position.y = agua.position.y + 0.012; olaT.offset.set(t * 0.02, Math.sin(t * 0.5) * 0.06); marT.offset.set(t * 0.05, Math.sin(t * 0.9) * 0.09);
    for (const f of FAR) f.g.rotation.z = Math.sin(t * 1.3 + f.x) * 0.09 - world.rotation.z * 3; for (const f of flota) { const y = Math.max(0.4, ya + 0.12), k = y > 0.41 ? 1 : 0; f.m.position.set(f.x + Math.sin(t * 0.5 + f.f) * 0.12 * k, y + Math.sin(t * 2 + f.f) * 0.05 * k, f.z); f.m.rotation.set(k * (0.5 + Math.sin(t * 1.4 + f.f) * 0.2), t * 0.2 * k, k * Math.sin(t * 1.1 + f.f) * 0.25); }
    for (const f of peces) { f.x += f.d * f.v * dt; if (Math.abs(f.x) > 16) f.x = -f.d * 15.8; f.m.position.set(f.x, f.y + Math.sin(t * 1.2 + f.f) * 0.25, f.z); f.m.rotation.y = f.d < 0 ? Math.PI : 0; f.m.rotation.z = Math.sin(t * 6 + f.f) * 0.05; }
    for (const q of P) {
      q.k = lerp(q.k, q.e === 2 ? (q.gr ? 1.3 : 1) : 0, 1 - Math.exp(-dt * 9)); q.gm.visible = q.e > 0; if (q.e === 1) q.gm.scale.setScalar(0.55 + 0.45 * clamp(q.t / 1.2, 0, 1) + (q.t > q.ma - 1.2 ? Math.sin(t * 34) * 0.06 : 0)); else q.gm.scale.setScalar(1.12); q.hm.visible = q.e === 2; q.hm.scale.setScalar(Math.max(0.05, Math.min(1.15, q.k)));
      q.vu = Math.max(0, q.vu - dt * 1.5); q.ap = Math.max(0, q.ap - dt * 4); q.tm.visible = !!q.tab || q.vu > 0; if (q.vu > 0) { const k = 1 - q.vu; q.tm.position.set(k * 1.1, k * (q.w ? 0.4 : -0.6), Math.sin(k * Math.PI) * 2); q.tm.rotation.set(k * 7, k * 5, k * 4); q.tm.scale.setScalar(1 - k * 0.4); } else { q.tm.position.set(0, 0, 0); q.tm.rotation.set(0, 0, 0); q.tm.scale.setScalar(1 + Math.sin(q.ap * Math.PI) * 0.35); }
      q.ar.visible = q.e > 0; if (q.e) { q.ar.material.color.set(q.e === 2 ? '#ff4d5e' : '#ffd23f'); q.ar.scale.setScalar(1 + Math.sin(t * (q.e === 2 ? 9 : 5)) * 0.08); q.ar.position.y = Math.max(0.05, ya + 0.03); } q.ba.visible = q.e > 0 && q.pr > 0.01; if (q.ba.visible) q.bv.scale.x = clamp(q.pr, 0.02, 1);
      const on = q.k > 0.05; for (let i = 0; i < NJ; i++) { const n = q.i * NJ + i; if (!on) { chorro.setMatrixAt(n, CERO); continue; } const k = (i / NJ + t * 1.5) % 1, h = ((i * 0.618) % 1) * 6.283, s = (0.19 + 0.07 * Math.sin(i * 2.3)) * (1 - k * 0.25) * q.k; if (q.w) chorro.setMatrixAt(n, MA.makeScale(s, s, s).setPosition(q.fx + Math.sin(h) * 0.16 * k, q.fy + 0.35 * k - 1.35 * k * k, q.fz + 1.75 * k * q.k)); else { const al = i % 3 === 0 ? 0.35 : 1; chorro.setMatrixAt(n, MA.makeScale(s, s, s).setPosition(q.fx + Math.cos(h) * 0.62 * k * al, 0.05 + 4 * k * (1 - k) * 1.15 * q.k * (1.25 - 0.4 * al), q.fz + Math.sin(h) * 0.5 * k * al)); } }
      if (!on) espuma.setMatrixAt(q.i, CERO); else { const s = (0.92 + Math.sin(t * 11 + q.i) * 0.08) * q.k; espuma.setMatrixAt(q.i, MA.makeScale(s, 1, s * 0.8).setPosition(q.x, Math.max(0.035, ya + 0.02), q.w ? q.fz + 1.5 * q.k : q.fz)); }
    } chorro.instanceMatrix.needsUpdate = espuma.instanceMatrix.needsUpdate = true;
    const acu = V.fase === 2 || V.fase === 5 ? V.a : V.fase === 3 ? topo : null; foco.visible = foA.visible = fin && (V.fase === 2 || V.fase === 5 || V.fase === 3) && !T.hun; if (foco.visible) { const x = acu ? acu.x : Math.sin(t * 4.5) * ((nT - 1) / 2) * 2.75; V.x = V.fase === 2 && acu ? lerp(V.x, x, 1 - Math.exp(-dt * 5)) : lerp(V.x, x, 1 - Math.exp(-dt * 12)); foco.position.set(V.x, 3.1, 1.35); foA.position.set(V.x, 0.06, 1.35); foA.scale.setScalar(1.15); }
    for (const f of V.fi) { f.t += dt; const k = Math.min(1, f.t / 0.3); f.m.position.y = lerp(6, f.y, k * k); }
    for (const r of rig) {
      const u = r.u, v = J.E.go ? Math.hypot(r.vx, r.vz) : 0, es = r === topo; r.go = Math.max(0, r.go - dt * 6.5); animateAnimal(r.a, t + r.i, 0, r.gana || (V.fase === 3 && es && V.res !== 'bien') ? 2 : 0, 0); r.star.visible = false; const fl = T.hun ? suave(hk * 1.6) * Math.max(0, ya - 0.75) : 0; r.a.position.set(r.x, fl + (fl > 0 ? Math.sin(t * 3 + r.i) * 0.06 : 0), r.z); r.sh.position.set(r.x, 0.03, r.z); r.sh.visible = !T.hun; r.a.rotation.set(0, giro(r.a.rotation.y, fin ? 0 : r.mira, dt * 13), fl > 0 ? Math.sin(t * 2 + r.i) * 0.12 : 0); trot(r, u, dt, r.go > 0.4 ? 0 : v, false);
      if (T.hun) { u.arms[0].rotation.set(0, 0, -2.4 - Math.sin(t * 9 + r.i) * 0.3); u.arms[1].rotation.set(0, 0, 2.4 + Math.sin(t * 9 + r.i) * 0.3); } else if (r.go > 0) u.arms[1].rotation.set(-0.5 - Math.sin(r.go * Math.PI) * 2, 0, 0.1); else if (r.mz.visible) u.arms[1].rotation.set(-0.35 + (v > 0.4 ? u.arms[1].rotation.x * 0.5 : 0), 0, 0.12);
      u.head.rotation.y = V.fase === 5 && V.a === r ? Math.sin(t * 13) * 0.45 : 0; if (V.fase === 2 && V.a === r) r.a.position.x += Math.sin(t * 40) * 0.03;
      if (es && V.fase >= 3 && traje.visible) { r.tj = Math.min(1, (r.tj || 0) + dt * 2.6); const k = r.tj, s = k < 0.6 ? (k / 0.6) * 1.25 : lerp(1.25, 1, (k - 0.6) / 0.4); traje.scale.setScalar(Math.max(0.01, s)); if (!T.hun) { u.arms[0].rotation.set(-1.9 + Math.sin(t * 8) * 0.25, 0, -0.35); u.arms[1].rotation.set(-1.9 - Math.sin(t * 8) * 0.25, 0, 0.35); } } else if (es) r.tj = 0;
    }
  }
  return partido(stage, info, J);
}

// ---------- Mando: el mismo para todo el mundo. El papel de cada cual lo enseña el botón del ojo (minigames.js) ----------
const CSS = `#cmg .tpv{flex:1 1 auto;width:100%;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(8px,2.4cqh,18px);text-align:center}
#cmg .tpv h3{margin:0;font:400 clamp(20px,7.4cqmin,38px)/1.1 "Lilita One",sans-serif;color:#ffd23f}
#cmg .tpl{display:flex;flex-wrap:wrap;justify-content:center;gap:clamp(8px,2.6cqmin,18px);width:100%}
#cmg .tpl button{display:flex;flex-direction:column;align-items:center;gap:4px;width:clamp(92px,27cqmin,170px);padding:clamp(6px,1.8cqmin,12px);border:4px solid #1d1b3a;border-radius:20px;background:#fff;color:#1d1b3a;box-shadow:0 5px 0 #1d1b3a;font:400 clamp(14px,4.4cqmin,22px) "Lilita One",sans-serif;touch-action:manipulation}
#cmg .tpl button img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:13px;border:3px solid #1d1b3a;background:var(--c)}
#cmg .tpl button b{font-weight:400;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#cmg .tpl button:active{transform:translateY(4px);box-shadow:0 1px 0 #1d1b3a}
#cmg .tpl.ya button{opacity:.38;filter:grayscale(.7)}#cmg .tpl.ya button.si{opacity:1;filter:none;background:#ffd23f}
#cmg .tpe{font:800 clamp(12px,3.8cqmin,17px) Nunito,sans-serif;color:#fff}`;
export function ctrl(c) {
  const { el, g, mg, mine, lv, s, send, nmOf } = c; css();
  if (c.first) { if (!document.getElementById('tpcss')) { const st = document.createElement('style'); st.id = 'tpcss'; st.textContent = (self.PAz || String)(CSS); document.head.appendChild(st); } mandoCorre(c, 'tp', 'REPARA', 'Toca donde quieras y arrastra'); g.vo = ''; g.vt = 0; }
  if (!lv) return; const y = (lv.tp || []).find((x) => x[0] === mine.id) || [0, 0, 0], q = lv.vq || [], ya = q.includes(mine.id);
  if (lv.vt && !g.vt) {   // a votar: una ficha por cada persona, menos la propia
    g.vt = 1; el.innerHTML = `<div class="tpv"><h3>¿Quién es el topo?</h3><div class="tpl">${mg.tm.flat().map((id) => s.pl.find((p) => p.id === id)).filter((p) => p && p.id !== mine.id).sort((a, b) => s.pl.indexOf(a) - s.pl.indexOf(b)).map((p) => `<button type="button" data-v="${esc(p.id)}" style="--c:${esc(p.co)}"><img src="${portrait(p) || ''}" alt=""><b>${esc(p.nm)}</b></button>`).join('')}</div><div class="tpe"></div></div>`; vibrate([90, 60, 90]);
    const manda = () => { if (g.vo && g.vt === 1) send({ g: mg.n, k: 'tp', vo: g.vo }, true); }; el.querySelectorAll('[data-v]').forEach((b) => b.addEventListener('click', () => { if (g.vt !== 1 || g.vo) return; g.vo = b.dataset.v; b.classList.add('si'); el.querySelector('.tpl').classList.add('ya'); sfx.tap(); vibrate(25); manda(); })); g.rep = setInterval(manda, 400); c.onLeave(() => clearInterval(g.rep));
  }
  if (g.vt) { if (ya && g.vt === 1) { g.vt = 2; clearInterval(g.rep); el.querySelector('.tpl').classList.add('ya'); } const e = el.querySelector('.tpe'), f = mg.tm.flat().length - q.length, t = lv.ph === 'end' ? 'Mira la pantalla' : !g.vo && !ya ? 'Toca a quien creas que es' : f > 0 ? (f === 1 ? 'Falta un voto' : `Faltan ${f} votos`) : '¡Ya está todo votado!'; if (e.textContent !== t) e.textContent = t; return; }
  const jug = lv.ph === 'go' || lv.ph === 'prac'; if (y[1] > (g.n || 0) && jug) vibrate(35); g.n = y[1]; el.querySelector('#pqbt').classList.toggle('vac', jug && !y[2]);
  estado(el, lv.ph === 'end' ? 'Mira la pantalla' : !jug ? '¡Preparados!' : lv.ag > 70 ? '¡El barco se hunde!' : y[2] ? '¡Dale a REPARA!' : 'Acércate a una grieta', jug && lv.ag > 70 ? 'mal' : y[2] ? 's' : '');
}

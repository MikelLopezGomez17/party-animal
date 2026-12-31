// El coro de los loros (todos contra todos o 1 contra 1): cuatro loros, uno de cada color, cantan una canción y hay que repetirla en el móvil con cuatro
// botones de esos mismos colores. Cada ronda es la canción de antes con una nota más, y la cantan más deprisa. Quien se equivoca o no termina a tiempo
// pierde una vida (y le cae un coco en la cabeza); al perder las dos, se va al palco. Gana quien quede en pie.
// Versión sorpresa «Loros inquietos» (mg.vr = 1): cuando acaban de cantar, los loros cambian de sitio y los colores del móvil también.
// El móvil comprueba cada toque al momento y manda siempre la ronda y todo lo que lleva pulsado, así que da igual que un aviso se pierda o llegue dos veces.
import * as THREE from './vendor/three.module.min.js';
import { bag, cbox, tube, lump, glowTex, paint, D, LD } from './mg-mates.js';
import { animateAnimal } from './scene.js';
import { sfx, tone } from './sfx.js';
import { rand, clamp, lerp, ease, vibrate, holdBtn } from './mgkit.js';
import { SIM as PUESTOS } from './simbolos.js';
import { css, splats, pips, estado, giro } from './mgequipo.js';
import { lisa, disco, isla, figuras, nivel, partido, letreros, suelta } from './mgisla.js';
import { decorado, cieloCoco, mezcla, LUZ, PAL } from './decor.js';
import { performance } from './reloj.js';

const COL = ['#ff4d5e', '#3f9bff', '#ffd23f', '#2fcf76'], OSC = ['#c0203a', '#1f5fd0', '#d99400', '#128a4c'], CLA = ['#ff9aa6', '#9cc9ff', '#ffe88f', '#8af0ae'], NOTA = [392, 523.25, 659.25, 783.99], NM = ['Rojo', 'Azul', 'Amarillo', 'Verde'];
const INI = 3, MAX = 12, VID = 2, GRACIA = 0.35;   // notas de la primera ronda y de la última, vidas y margen para los toques que vienen de camino
const pasoDe = (n) => Math.max(0.32, 0.62 - 0.034 * (n - 1)), limite = (L) => 2.6 + L * 0.85;   // segundos por nota al cantar y tiempo para repetirla
// El dibujo de cada color (en un cuadro de 40 por 40), para quien no los distinga bien: corazón, gota, estrella y hoja
const SIM = ['M20 34.500C3 23.500 5.500 8 13.500 8q5 0 6.500 5 1.500-5 6.500-5c8 0 10.500 15.500-6.500 26.500z', 'M20 4.500q11.500 13.500 11.500 20a11.500 11.500 0 0 1-23 0q0-6.500 11.500-20z', 'M20 4l4.700 10.600 11.500 1.200-8.600 7.700 2.500 11.300L20 29l-10.100 5.800 2.500-11.300-8.600-7.700 11.500-1.200z', 'M7.500 33C4.500 14 16 6.500 33.500 6.500 34.500 25 25 35.500 7.500 33z'], VENA = 'M8 32.500L23 17.500';
const Z = LUZ.tarde, FINA = new THREE.SphereGeometry(1, 26, 18); FINA.userData.keep = true;

// ---------- Un loro, de pie con las patas en el 0,0 y mirando hacia +z: cuerpo, cabeza, pico de abajo y dos alas ----------
function loro(i) {
  const c = COL[i], os = mezcla(c, '#2a2050', 0.34), cl = mezcla(c, '#ffffff', 0.52), g = new THREE.Group(), mats = [], R = D.ball, L = { ...Z, k: 0.86 };
  const pieza = (B, p) => { const m = suelta(B.mesh({ ink: 0.0032 })); m.position.set(...p); mats.push(m.material); return m; };
  const cu = pieza(bag(L).add(FINA, c, [0, 1.02, 0], [0.74, 0.98, 0.64], null, { low: os }).add(FINA, cl, [0, 0.93, 0.3], [0.47, 0.68, 0.43], null, { low: mezcla(cl, os, 0.35) }).add(R, os, [0, -0.3, -0.42], [0.2, 0.86, 0.1], [0.3, 0, 0]).add(R, c, [-0.18, -0.16, -0.36], [0.13, 0.72, 0.09], [0.3, 0, 0.1]).add(R, c, [0.18, -0.16, -0.36], [0.13, 0.72, 0.09], [0.3, 0, -0.1]).add(R, '#ffb35a', [-0.25, 0.06, 0.22], [0.15, 0.1, 0.2]).add(R, '#ffb35a', [0.25, 0.06, 0.22], [0.15, 0.1, 0.2]), [0, 0, 0]);
  const C = bag(L).add(FINA, c, [0, 0.52, 0.04], [0.64, 0.6, 0.58], null, { low: os }); for (const q of [-1, 1]) C.add(R, '#ffffff', [q * 0.3, 0.6, 0.36], [0.24, 0.27, 0.19]).add(D.dot, '#1d1b3a', [q * 0.34, 0.65, 0.535], 0.095, null, { glow: 0.98 }).add(D.dot, '#ffffff', [q * 0.32, 0.69, 0.615], 0.034, null, { glow: 0.98 });
  C.add(R, '#4a4568', [0, 0.47, 0.6], [0.21, 0.24, 0.27], null, { low: '#2b2745' }).add(D.cone, '#3b3658', [0, 0.27, 0.77], [0.12, 0.3, 0.11], [Math.PI - 0.32, 0, 0]); for (const [x, a, h] of [[-0.17, 0.42, 0.24], [0, 0, 0.32], [0.17, -0.42, 0.24]]) C.add(R, x ? os : cl, [x, 1.12 + h * 0.2, -0.05], [0.09, h, 0.09], [-0.25, 0, a]);
  const ca = pieza(C, [0, 1.55, 0]), pi = suelta(bag(L).add(R, '#6a648c', [0, -0.03, 0.12], [0.14, 0.08, 0.17], null, { low: '#4a4568' }).mesh({ ink: 0.0032 })); pi.position.set(0, 0.33, 0.45); mats.push(pi.material); ca.add(pi);
  const al = [-1, 1].map((q) => pieza(bag(L).add(R, os, [q * 0.07, -0.5, -0.02], [0.17, 0.66, 0.42], null, { low: mezcla(os, '#1d1b3a', 0.3) }).add(R, cl, [q * 0.13, -0.78, -0.08], [0.1, 0.42, 0.28]).add(R, c, [q * 0.1, -0.2, 0.02], [0.17, 0.3, 0.34]), [q * 0.62, 1.52, 0]));
  // El cartel que cuelga de sus patas, con su dibujo
  const T = bag(L); for (const q of [-0.42, 0.42]) T.add(D.pole, '#e8d2a6', [q, -0.34, 0.24], [0.03, 0.56, 0.03]); T.add(cbox(1.36, 1.24, 0.14, 0.09), PAL.madera[1], [0, -1.17, 0.24], 1, null, { low: PAL.maderaBaja }); const ta = suelta(T.mesh({ ink: 0.003 }));
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 1.12), new THREE.MeshBasicMaterial({ transparent: true, map: paint(168, 168, (x) => { x.beginPath(); x.arc(84, 84, 76, 0, 7); x.fillStyle = c; x.fill(); x.lineWidth = 9; x.strokeStyle = '#1d1b3a'; x.stroke(); x.translate(84, 84); x.scale(2.75, 2.75); x.translate(-20, -20.5); const p = new Path2D(SIM[i]); x.lineJoin = 'round'; x.lineWidth = 5; x.stroke(p); x.fillStyle = '#ffffff'; x.fill(p); if (i === 3) { x.lineWidth = 2.6; x.lineCap = 'round'; x.stroke(new Path2D(VENA)); } }) }));
  sg.material.userData.outlineParameters = { visible: false }; sg.position.set(0, -1.17, 0.33); ta.add(sg);
  const cuerpo = new THREE.Group(); cuerpo.add(cu, ca, ...al); g.add(cuerpo, ta);
  const luz = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glowTex(), color: mezcla(c, '#ffffff', 0.25), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); luz.material.userData.outlineParameters = { visible: false }; luz.position.set(0, 1.4, -0.9); g.add(luz);
  return { i, g, cuerpo, cu, ca, pi, al, ta, sg, luz, mats, e: 0, t: 9, dur: 1, x: 0, y: 0, x0: 0, y0: 0 };
}

export async function play(stage, info) {
  css();
  const { mg } = info, S = stage.scene, SOR = mg.vr === 1, lv = nivel(info), world = new THREE.Group(), clock = { value: 0 }, N = info.pl.length, splat = splats(stage), let3 = letreros(stage, world);
  S.background = new THREE.Color('#ffc98f'); S.add(world); isla(world, clock, 15, 9.5, 5); cieloCoco(world, 'tarde', { y: 13 });
  // ---------- El escenario: selva al atardecer, dos ramas (una larga si la pantalla es ancha, dos cortas si está de pie) y tarima con farolillos ----------
  { const d = decorado(Z, 21), { B } = d; d.prado(0, -4.5, 13, 5.5).prado(-9, 1.5, 4.5, 4).prado(9, 1.5, 4.5, 4);
    for (let k = 0; k < 15; k++) { const x = -9.4 + k * 1.34, a = Math.abs(x) / 9.4; B.add(lump(k + 3, 1, 0.2), k % 2 ? '#2f8f55' : '#277d4b', [x, 1.5 + (k % 3) * 0.7 + a * 0.9, -5.4 - (k % 2) * 0.7], [1.5, 1.9 + (k % 3) * 0.55, 1], [0, k, 0], { low: '#1b5f3c', jit: 0.05 }); }
    for (let k = 0; k < 9; k++) { const x = -7.4 + k * 1.85; B.add(lump(k + 40, 1, 0.2), '#3aa65c', [x, 0.7, -4.2], [1.15, 1, 0.8], [0, k * 2, 0], { low: '#247048', jit: 0.05 }); if (k % 2) d.flores(x, -3.4, 0.7, 6); }
    for (const s of [-1, 1]) d.palmera(s * 8.6, -4.4, 6.4, 1.1, s > 0 ? 0.3 : 2.8, 1.35).palmera(s * 4.7, -7, 8.6, 0.8, s > 0 ? 0.6 : 2.5, 1.35).palmera(s * 11.6, -0.6, 5, 1, s > 0 ? 0.2 : 2.9, 1.2).arbol(s * 11, -5, 1.6, 0, s > 0 ? 0 : 2).pino(s * 13.6, -4, 1.4).antorcha(s * 7.5, 0.4, 1.8).antorcha(s * 9.6, 2.4, 1.4).mata(s * 8.6, -1.8, 1.1, 0, 2).helecho(s * 7.6, -2.6, 1.1).helecho(s * 9.4, 0.6, 0.9).seta(s * 8.4, 1.6, 0.8).roca(s * 10.6, 1.4, 1).hierba(s * 8.2, 3.2, 1).flores(s * 9.6, 3.6, 0.8, 7);
    d.banderines([-7.6, 5.6, -3.4], [0, 8.6, -4.4], 0.7, 12).banderines([0, 8.6, -4.4], [7.6, 5.6, -3.4], 0.7, 12);
    // Tarima
    for (let k = 0; k < 13; k++) B.add(cbox(1.02, 0.36, 3.7, 0.05), PAL.madera[k % 3], [-6.24 + k * 1.04, 0.2, 2.1], 1, null, { low: PAL.maderaBaja, jit: 0.04 }); B.add(cbox(13.7, 0.2, 0.24, 0.06), '#8a5a32', [0, 0.42, 3.96], 1);
    for (let k = 0; k < 10; k++) B.add(D.ball, ['#ffd23f', '#ff7a4d', '#ff5fa2', '#2fb8b0'][k % 4], [-6.3 + k * 1.4, 0.58, 4], 0.15, null, { glow: 0.9 });
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) d.publico(s * (7.6 + k * 1.05), 4.4 + (k % 2) * 0.5, s > 0 ? -2.3 : 2.3, 0.85); d.mete(world, clock); }
  const rama = (B, x0, x1, y) => { B.add(tube([[x0, y - 0.2, 0], [(x0 * 2 + x1) / 3, y - 0.26, 0.04], [(x0 + x1 * 2) / 3, y - 0.24, -0.04], [x1, y - 0.18, 0]], 0.24, 26, 9), PAL.corteza, [0, 0, 0], 1, null, { low: PAL.cortezaBaja }); for (let k = 0, n = Math.round((x1 - x0) / 1.5); k <= n; k++) B.add(LD.ball, PAL.mata[k % 2], [x0 + 0.1 + k * ((x1 - x0 - 0.2) / n), y - 0.42 + (k % 2) * 0.36, -0.16], [0.3, 0.17, 0.24], [k, k, 0], { low: PAL.copaBaja }); };
  const poste = (B, x, h) => { for (let k = 0, n = Math.round(h / 0.9); k < n; k++) B.add(D.cyl, PAL.madera[k % 2 ? 0 : 2], [x, (k + 0.5) * (h / n), 0], [0.3, h / n - 0.03, 0.3], null, { low: PAL.maderaBaja }); B.add(D.ball, '#ffd23f', [x, h + 0.16, 0], 0.3).add(LD.ball, PAL.mata[0], [x, 0.2, 0.2], [0.7, 0.45, 0.5], null, { low: PAL.copaBaja }); };
  const fila = new THREE.Group(), cuad = new THREE.Group(), RZ = -1.7; { const A = bag(Z); poste(A, -6.35, 5.2); poste(A, 6.35, 5.2); rama(A, -6.6, 6.6, 4.35); fila.add(A.mesh({ ink: 0.003 })); const B = bag(Z); poste(B, -3.35, 9.5); poste(B, 3.35, 9.5); rama(B, -3.6, 3.6, 4.05); rama(B, -3.6, 3.6, 8.75); cuad.add(B.mesh({ ink: 0.003 })); fila.position.z = cuad.position.z = RZ; world.add(fila, cuad); }
  // ---------- Loros, notas que suben y la barra del tiempo ----------
  const L4 = [0, 1, 2, 3].map(loro); for (const l of L4) { l.g.position.z = RZ; world.add(l.g); }
  const NG = bag({ ...Z, k: 1.05 }).add(D.ball, '#ffffff', [0, 0, 0], [0.17, 0.13, 0.12], [0, 0, 0.35]).add(D.pole, '#ffffff', [0.14, 0.3, 0], [0.032, 0.62, 0.032]).add(D.box, '#ffffff', [0.25, 0.54, 0], [0.24, 0.09, 0.05], [0, 0, -0.55]).mesh({ ink: 0.0034 }), notas = Array.from({ length: 12 }, (_, k) => { const m = suelta(k ? NG.clone() : NG); if (k) { m.material = NG.material.clone(); m.material.userData.outlineParameters = { ...NG.material.userData.outlineParameters }; } m.visible = false; world.add(m); return { m, t: 9 }; }); let nn = 0;
  const barra = new THREE.Group(), plana = (w, h, c, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lisa(c)); m.position.z = z; barra.add(m); return m; }; plana(4.5, 0.46, '#1d1b3a', 0); plana(4.26, 0.25, '#56577a', 0.01); const llena = plana(4.26, 0.25, '#ffd23f', 0.02); barra.position.set(0, 1.95, -0.4); barra.visible = false; world.add(barra);
  // ---------- Los jugadores: cada uno en su tambor, con una pizarra delante donde se van apuntando sus notas ----------
  const rig = figuras(stage, info, world), byPid = new Map(rig.map((r) => [r.p.id, r])), CB = new THREE.PlaneGeometry(2.36, 0.78), COCO = suelta(bag(Z).add(D.ball, '#8a5a34', [0, 0, 0], 0.36, null, { low: '#5a3820' }).add(D.dot, '#2f1a10', [-0.12, 0.1, 0.32], 0.05).add(D.dot, '#2f1a10', [0.12, 0.1, 0.32], 0.05).add(D.dot, '#2f1a10', [0, -0.07, 0.35], 0.06).mesh({ ink: 0.0034 }));
  for (const r of rig) {
    const g = new THREE.Group(), B = bag(Z); B.add(D.cyl, r.p.co, [0, 0.27, 0], [0.74, 0.5, 0.74], null, { low: mezcla(r.p.co, '#2a2050', 0.35) }).add(D.cyl, '#fff3dc', [0, 0.54, 0], [0.7, 0.05, 0.7]).add(D.ring, '#fff1d2', [0, 0.52, 0], [0.74, 0.74, 0.6], [Math.PI / 2, 0, 0]).add(D.ring, '#fff1d2', [0, 0.05, 0], [0.76, 0.76, 0.6], [Math.PI / 2, 0, 0]); for (let k = 0; k < 9; k++) { const a = (k / 9) * 6.283; B.add(D.pole, '#fff1d2', [Math.cos(a) * 0.76, 0.28, Math.sin(a) * 0.76], [0.026, 0.46, 0.026], [0, 0, 0.2 * (k % 2 ? 1 : -1)]); }
    B.add(cbox(2.56, 0.98, 0.13, 0.08), '#8a5a32', [0, 0.36, 1.22], 1, [-0.3, 0, 0], { low: '#5e3a22' }).add(D.pole, '#6b4226', [-0.8, 0.02, 1.14], [0.05, 0.5, 0.05]).add(D.pole, '#6b4226', [0.8, 0.02, 1.14], [0.05, 0.5, 0.05]); g.add(suelta(B.mesh({ ink: 0.003 })));
    const cv = document.createElement('canvas'); cv.width = 472; cv.height = 156; r.cx = cv.getContext('2d'); r.tex = new THREE.CanvasTexture(cv); r.tex.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(CB, new THREE.MeshBasicMaterial({ map: r.tex })); m.material.userData.outlineParameters = { visible: false }; m.position.set(0, 0.385, 1.3); m.rotation.x = -0.3; g.add(m); world.add(g); r.pue = g; r.coc = COCO.clone(); r.coc.visible = false; world.add(r.coc);
  }
  let n = 0, gen = 0, fase = 'pre', ft = 0, seq = [], orden = [0, 1, 2, 3], can = -1, finT = 0, lim = 5, susto = 0, cierre = 0, cuadro = false, primero = null, ult = -1;
  const vivos = () => rig.filter((r) => r.alive), P0 = { 4: [-4.25, -1.42, 1.42, 4.25], 3: [-3.4, 0, 3.4], 2: [-2.1, 2.1], 1: [0] }, P1 = { 3: [-1.75, 1.2, 4.15], 2: [0.6, 3.7], 1: [1.8] };
  // Dónde va cada loro y cada jugador: al irse alguien al palco (abajo a la izquierda), los demás se corren para dejarle sitio
  const casa = (p) => (cuadro ? [[-1.65, 8.75], [1.65, 8.75], [-1.65, 4.05], [1.65, 4.05]] : [[-4.65, 4.35], [-1.55, 4.35], [1.55, 4.35], [4.65, 4.35]])[p];
  const sitios = (ya) => { const v = vivos(), l = (v.length === N ? P0 : P1)[v.length] || [0]; v.forEach((r, k) => { r.tx = l[k] * (cuadro ? 0.635 : 1); if (ya) r.X = r.tx; }); }, coloca = () => { fila.visible = !cuadro; cuad.visible = cuadro; orden.forEach((c, p) => { const l = L4[c]; [l.x, l.y] = casa(p); }); };
  stage.onResize = (asp) => { const q = asp < 0.92; if (q !== cuadro) { cuadro = q; } coloca(); sitios(true); const d = Math.max((cuadro ? 3.95 : 7) / (0.364 * asp), (cuadro ? (asp > 0.7 ? 7.7 : 7.2) : 5) / 0.364), cy = cuadro ? (asp > 0.7 ? 6.15 : 5.65) : 3.45; stage.setCam(new THREE.Vector3(0, cy + d * 0.13, d), new THREE.Vector3(0, cy, 0)); barra.scale.setScalar(cuadro ? 0.9 : 1.1); barra.position.set(0, cuadro ? 1.95 : 7.85, cuadro ? -0.4 : RZ - 0.5); };
  const J = {
    id: 'loros', world, rig, T: 600, sinT: true, clock, ms: 90, titulo: SOR ? '¡Loros inquietos!' : 'El coro de los loros', sub: SOR ? 'Después de cantar, los colores cambian de sitio' : 'Escucha la canción y repítela en tu móvil', ayuda: 'Cada ronda, una nota más y más deprisa · Dos fallos y estás fuera', ya: '¡Silencio!',
    prepara() { n = 0; gen++; fase = 'pre'; ft = 0; seq = []; orden = [0, 1, 2, 3]; can = -1; finT = susto = 0; ult = -1; rig.forEach((r) => Object.assign(r, { vid: VID, alive: true, v: [], ok: 0, tp: 0, tot: 0, prog: 0, outR: 0, bien: 0, mal: 0, pul: 0, co: 0, va: 0, k: '', hx: 0 })); rig.forEach((r) => { r.pue.visible = r.a.visible = r.sh.visible = true; r.coc.visible = false; r.a.rotation.set(0, 0, 0); }); stage.onResize((stage.w || innerWidth) / (stage.h || innerHeight)); },
    marca: () => info.teams.map((t) => pips(byPid.get(t.ids[0]).vid, VID)), reloj: () => (n ? `Ronda ${n}` : '¡Silencio!'), lider: () => [],
    acaba: () => finT > 0 && J.E.t() > finT, rec: (r) => (r.alive ? n : r.outR - 1), valor: (id) => { const r = byPid.get(id); return r.alive ? 1e5 + r.vid * 1000 : r.outR * 100 + r.prog; }, desempate: (id) => -byPid.get(id).tot, sum: () => `r${n} ` + rig.map((r) => `${r.vid}/${r.outR}`).join(' ') + ' |',
    vivo: () => ({ f: fase === 'canta' || fase === 'pre' ? 0 : fase === 'repite' ? 1 : fase === 'juzga' ? 2 : fase === 'cierra' ? 4 : 3, r: gen * 100 + n, L: seq.length, ...(SOR ? { o: orden.join('') } : {}), ...(fase === 'repite' ? { s: seq.join(''), w: Math.max(0, Math.round((1 - ft / lim) * 100)) } : {}), ca: rig.map((r) => [r.p.id, r.vid, r.ok, r.v.length]) }),
    final: (rank) => { const r = byPid.get(info.teams[rank[0]].ids[0]); return rank.pos?.[1] === 1 ? { big: '¡Empate!', sub: 'Tenéis el mismo oído' } : { big: `¡${r.p.nm} gana!`, sub: r.alive ? 'Se sabe la canción entera' : 'Ha aguantado más notas que nadie' }; }, sim, pinta,
  };
  info.input = (pid, mi) => { const r = byPid.get(pid); if (!r || r.p.bot || mi?.k !== 'lo' || !r.alive || r.ok || (Number(mi.r) || 0) !== gen * 100 + n || !(fase === 'repite' || (fase === 'cierra' && ft < GRACIA))) return; const v = String(mi.v || ''); for (let k = r.v.length; k < v.length && !r.ok; k++) pulsa(r, clamp(Number(v[k]) || 0, 0, 3)); J.envia?.(true); };
  /** Una nota más en la pizarra de r. */
  function pulsa(r, d) { const k = r.v.length; if (r.ok || k >= seq.length) return; r.v.push(d); r.pul = 0.16; r.tp = Math.min(ft, lim); tone(950, 0.03, 'sine', 0.035); if (d !== seq[k]) { r.ok = -1; return; } r.prog = k + 1; if (r.v.length === seq.length) { r.ok = 1; primero ||= r; tone(988, 0.07, 'triangle', 0.09); tone(1319, 0.1, 'triangle', 0.09, 0.07); } }
  function canta(i, dur) { const l = L4[i], f = NOTA[i]; l.t = 0; l.dur = dur; tone(f, dur, 'triangle', 0.26); tone(f * 2, dur * 0.6, 'sine', 0.07, 0.01); tone(f * 0.96, 0.07, 'square', 0.05, 0, f * 1.06); for (let q = 0; q < 2; q++) { const m = notas[nn++ % notas.length]; Object.assign(m, { t: -q * 0.12, x: l.x + (q ? 0.7 : -0.35), y: l.y + 2.3, vx: (q ? 0.8 : -0.5) + rand(-0.2, 0.2) }); m.m.material.color.set(CLA[i]); } }
  function nueva() {
    n++; const L = INI + n - 1; while (seq.length < L) { let c = Math.floor(Math.random() * 4); if (seq.length && c === seq[seq.length - 1] && (seq.length < 3 || c === seq[seq.length - 2] || Math.random() < 0.5)) c = (c + 1 + Math.floor(Math.random() * 3)) % 4; seq.push(c); }
    fase = 'canta'; ft = -0.35; can = -1; primero = null; for (const r of rig) { r.v = []; r.ok = 0; r.prog = r.alive ? 0 : r.prog; r.bien = 0; } if (n < 4) stage.sub('¡Escucha!'); J.envia?.(true);
  }
  function abre() {
    fase = 'repite'; ft = 0; lim = limite(seq.length); if (n < 4) stage.sub('¡Ahora repetidla!'); tone(660, 0.08, 'square', 0.07); tone(990, 0.12, 'square', 0.07, 0.08); const L = seq.length;
    for (const r of vivos()) if (r.p.bot) { const V = lv(r.p), [a, b] = [[4.4, 5.2], [6.4, 6.8], [8.4, 7]][V], p = clamp((L - a + 1) / b, [0.06, 0.02, 0.005][V], 0.92) * (SOR ? 1.2 : 1); r.bf = Math.random() < p || (info.dedo && n === 2 && r.i === Math.min(2, N - 1)) ? Math.floor(rand(Math.max(1, L * 0.4), L)) : -1; r.bp = [0.6, 0.45, 0.32][V] * rand(0.88, 1.18); r.bt = rand(0.45, 0.85) + (SOR ? 0.25 : 0); }
    J.envia?.(true);
  }
  function sim(dt, t) {
    ft += dt; susto = Math.max(0, susto - dt); for (const r of rig) { r.bien = Math.max(0, r.bien - dt); r.mal = Math.max(0, r.mal - dt); r.pul = Math.max(0, r.pul - dt); }
    if (fase === 'pre') { if (ft > (n ? 0.25 : 0.6) && (vivos().length > 1 || J.E.prac)) nueva(); return; }
    if (fase === 'canta') { if (ft < 0) return; const pa = pasoDe(n), k = Math.floor(ft / pa); if (k > can && k < seq.length) { can = k; canta(seq[k], pa * 0.72); } if (ft > pa * seq.length + 0.12) { if (SOR) cambia(); else abre(); } return; }
    if (fase === 'cambia') { if (ft > 0.95) abre(); return; }
    if (fase === 'repite') {
      for (const r of vivos()) if (r.p.bot && !r.ok && ft >= r.bt) { const k = r.v.length, d = k === r.bf ? (seq[k] + 1 + Math.floor(Math.random() * 3)) % 4 : seq[k]; info.dedo?.toca(r.p.id, `[data-c="${d}"]`, 150); pulsa(r, d); r.bt += r.bp * rand(0.8, 1.25); J.envia?.(true); }
      if (ft >= lim || vivos().every((r) => r.ok)) { fase = 'cierra'; ft = vivos().every((r) => r.ok) ? GRACIA - 0.12 : 0; } return;
    }
    if (fase === 'cierra') { if (ft >= GRACIA) juzga(); return; }
    // Los cocos ya han caído: quien se ha quedado sin vidas se va, y si queda más de uno, otra ronda
    if (cierre === 1 && ft > 1.15) { cierre = 2; for (const r of vivos()) if (r.vid <= 0) { r.alive = false; r.outR = n; r.va = 0.001; r.x0 = r.X; } if (rig.some((r) => r.va > 0 && r.va < 0.01)) { sfx.fall(); sitios(); J.envia?.(true); } }
    if (ft > (cierre ? 1.9 : 1.05)) { if (!J.E.prac && (vivos().length <= 1 || seq.length >= MAX)) { if (!finT) finT = t + 0.2; return; } fase = 'pre'; ft = 0; }
  }
  function cambia() { fase = 'cambia'; ft = 0; const o = orden.slice(); do { for (let k = 3; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [orden[k], orden[j]] = [orden[j], orden[k]]; } } while (orden.filter((c, k) => c === o[k]).length > 1); for (const l of L4) { l.x0 = l.x; l.y0 = l.y; } sfx.whoosh(); if (n < 4) stage.sub('¡Cambian de sitio!'); J.envia?.(true); }
  function juzga() {
    fase = 'juzga'; ft = 0; cierre = 0; stage.sub(''); const l = vivos(), bien = l.filter((r) => r.ok === 1);
    for (const r of l) { r.tot += r.ok === 1 ? r.tp : lim; if (r.ok === 1) { r.bien = 0.9; let3.pon(r === primero && bien.length > 1 ? '¡Qué rapidez!' : '¡Bien!', r.X, 3.05, 2.1, r === primero && bien.length > 1 ? '#ffd23f' : '#8af0ae', cuadro ? 0.42 : 0.6); continue; } r.co = 0.001; r.hx = rand(-1, 1) < 0 ? -1 : 1; if (!r.ok) r.ok = -2; if (!J.E.prac) r.vid--; cierre = 1; }
    if (cierre) susto = 1; if (bien.length) sfx.good(); if (cierre) { for (let k = 0; k < 6; k++) tone(rand(500, 900), 0.09, 'sawtooth', 0.045, k * 0.09, rand(300, 500)); sfx.error(); } J.envia?.(true);
  }
  // ---------- La pizarra: un redondel por nota. Mientras se repite solo se ve cuántas lleva; al acabar, qué colores ha puesto ----------
  function pizarra(r) {
    const L = seq.length || INI, ve = fase === 'juzga' || fase === 'cierra' || (r.ok && fase === 'repite' && r.ok < 0), k = `${L}|${r.v.join('')}|${r.ok}|${ve}|${fase === 'canta' || fase === 'pre' ? 0 : 1}`; if (k === r.k) return; r.k = k; const c = r.cx, W = 472, H = 156; c.fillStyle = '#2d2752'; c.fillRect(0, 0, W, H); const f = L > 7 ? 2 : 1, por = Math.ceil(L / f), pa = Math.min(92, (W - 26) / por), ra = Math.min(f > 1 ? 27 : 38, pa * 0.41);
    for (let i = 0; i < L; i++) { const x = W / 2 + ((i % por) - ((i < por ? por : L - por) - 1) / 2) * pa, y = f > 1 ? (i < por ? 43 : 113) : 78, d = r.v[i]; c.beginPath(); c.arc(x, y, ra, 0, 7); c.lineWidth = 6; if (d === undefined) { c.fillStyle = '#1d1b3a'; c.fill(); c.strokeStyle = r.ok < 0 && ve ? '#ff6f86' : '#6f67a8'; c.stroke(); continue; } c.fillStyle = ve ? COL[d] : r.ok === 1 ? '#2fcf76' : '#ffffff'; c.fill(); c.strokeStyle = '#0e0c24'; c.stroke(); if (ve && PUESTOS.on) { c.save(); c.translate(x, y); c.scale(ra / 27, ra / 27); c.translate(-20, -20.5); const p = new Path2D(SIM[d]); c.lineJoin = 'round'; c.lineWidth = 5; c.strokeStyle = '#1d1b3a'; c.stroke(p); c.fillStyle = '#ffffff'; c.fill(p); c.restore(); } if (ve && d !== seq[i]) { c.lineCap = 'round'; for (const [w, q] of [[15, '#1d1b3a'], [7, '#ffffff']]) { c.lineWidth = w; c.strokeStyle = q; const a = ra * 0.55; c.beginPath(); c.moveTo(x - a, y - a); c.lineTo(x + a, y + a); c.moveTo(x + a, y - a); c.lineTo(x - a, y + a); c.stroke(); } } }
    r.tex.needsUpdate = true;
  }
  // ---------- Dibujo ----------
  function pinta(dt, t) {
    let3.pinta(dt); clock.value = t; const E = J.E, es = cuadro ? 0.62 : 0.84;
    if (fase === 'cambia') { const k = ease(clamp(ft / 0.85, 0, 1)); orden.forEach((c, p) => { const l = L4[c], [x, y] = casa(p); l.x = lerp(l.x0, x, k); l.y = lerp(l.y0, y, k) + Math.sin(k * Math.PI) * (0.5 + (c % 2) * 0.9); l.g.position.z = RZ + Math.sin(k * Math.PI) * (c % 2 ? 1.3 : -0.4); }); } else { orden.forEach((c, p) => { const l = L4[c]; [l.x, l.y] = casa(p); l.g.position.z = RZ; }); }
    for (const l of L4) {
      l.t += dt; const on = l.t < l.dur; l.e += ((on ? 1 : 0) - l.e) * Math.min(1, dt * (on ? 26 : 14)); const e = l.e, i = l.i, vu = fase === 'cambia' ? 1 : 0, cr = susto > 0 ? Math.abs(Math.sin(t * 26 + i)) * Math.min(1, susto * 2) : 0, ba = Math.sin(t * 2.3 + i * 1.7) * 0.03, mira = fase === 'repite' || fase === 'cierra';
      l.g.position.x = l.x; l.g.position.y = l.y; l.cuerpo.position.y = e * 0.14 + cr * 0.08; l.cuerpo.scale.set(1 - e * 0.06, 1 + e * 0.13 + ba, 1 - e * 0.04); l.cuerpo.rotation.z = vu ? Math.sin(t * 9) * 0.12 : Math.sin(t * 1.1 + i * 2) * 0.03;
      l.ca.position.y = 1.55 + e * 0.12; l.ca.rotation.set(-0.34 * e + (mira ? 0.2 : 0) + Math.sin(t * 1.7 + i) * 0.04, Math.sin(t * 0.8 + i * 1.9) * (mira ? 0.35 : 0.16) * (1 - e), Math.sin(t * (mira ? 1.9 : 0.9) + i * 2.4) * (mira ? 0.24 : 0.1) * (1 - e)); l.pi.rotation.x = 0.1 + e * 0.75 + cr * 0.7;
      const a = 0.1 + e * 1.15 + cr * 0.8 + (vu ? 1.1 + Math.sin(t * 34 + i) * 0.7 : 0); l.al[0].rotation.z = -a; l.al[1].rotation.z = a; l.ta.rotation.z = Math.sin(t * 1.5 + i) * 0.03 + (on ? Math.sin(t * 30) * 0.05 : 0); l.sg.scale.setScalar(1 + e * 0.2);
      const q = fase === 'canta' ? lerp(0.66, 1.12, e) : 1; for (const m of l.mats) m.color.setScalar(lerp(m.color.r, q, Math.min(1, dt * 18))); l.luz.material.opacity = e * 0.95; l.luz.scale.setScalar(3.2 + e * 3.2); l.luz.visible = e > 0.02;
    }
    for (const m of notas) { m.t += dt; const v = m.t > 0 && m.t < 1.1; m.m.visible = v; if (v) { m.m.position.set(m.x + m.vx * m.t + Math.sin(m.t * 7) * 0.12, m.y + m.t * 1.5, RZ + 0.9); m.m.scale.setScalar(Math.min(1, m.t * 9) * (1 - Math.max(0, m.t - 0.8) / 0.3) * 1.25); m.m.rotation.z = Math.sin(m.t * 6) * 0.25; } }
    barra.visible = fase === 'repite'; if (barra.visible) { const q = clamp(1 - ft / lim, 0.001, 1); llena.scale.x = q; llena.position.x = -2.13 * (1 - q); llena.material.color.set(q < 0.3 ? '#ff3d5a' : '#ffd23f'); }
    for (const r of rig) {
      const a = r.a, u = r.u; r.X = lerp(r.X, r.alive ? r.tx : r.X, Math.min(1, dt * 5)); pizarra(r); r.pue.scale.setScalar(es * (cuadro ? 1.06 : 1)); r.pue.position.set(r.X, r.alive ? 0.38 : lerp(r.pue.position.y, -3, dt * 5), 2); if (!r.alive && r.pue.position.y < -2.5) r.pue.visible = false; const y0 = 0.38 + 0.57 * es;
      if (r.va > 0) { r.va += dt / 0.95; const k = r.va; r.star.visible = r.sh.visible = r.coc.visible = false; if (k >= 1) { a.visible = false; continue; } a.position.set(lerp(r.x0, cuadro ? -4.6 : -8, k), y0 + Math.sin(k * Math.PI) * 2.6 - k * 2.2, 2 + k * 2); a.rotation.set(k * 11, 0, k * 5); u.arms[0].rotation.set(0, 0, -2.5); u.arms[1].rotation.set(0, 0, 2.5); continue; }
      let sq = 1; if (r.co > 0) { r.co += dt; const k = r.co / 0.4, al = y0 + 1.78 * es; r.coc.visible = r.co < 1.15; r.coc.scale.setScalar(es * 1.05); if (k < 1) r.coc.position.set(r.X, lerp(al + 6, al + 0.25, k * k), 2.05); else { if (!r.gol) { r.gol = true; r.mal = 1.5; sfx.kbonk?.(); splat(r.X, al, 2.2, '#fff3dc', 9, 0.8); } const q = (r.co - 0.4) / 0.75; r.coc.position.set(r.X + r.hx * q * 1.5 * es, al + 0.2 + Math.sin(Math.min(1, q) * 2.7) * 0.8 - q * q * 2.1, 2.05 + q * 0.6); r.coc.rotation.z = -r.hx * q * 7; sq = q < 0.5 ? lerp(0.62, 1, q * 2) : 1; } if (r.co > 1.2) { r.co = 0; r.gol = false; } }
      const espera = E.ph !== 'go' || fase === 'repite' || fase === 'juzga' || fase === 'cierra'; animateAnimal(a, t, r.bien > 0 ? r.bien / 0.9 : r.pul > 0 ? r.pul * 2 : 0, r.gana ? 2 : 0, 0.45); a.position.set(r.X + (r.mal > 0.6 ? Math.sin(t * 42) * 0.04 : 0), y0 + (r.bien > 0 ? Math.abs(Math.sin((0.9 - r.bien) * 7)) * 0.45 * es : 0) + (r.pul > 0 ? Math.sin((r.pul / 0.16) * Math.PI) * 0.12 : 0), 2); a.rotation.set(0, giro(a.rotation.y, espera ? 0 : Math.PI * (r.X > 0 ? -0.86 : 0.86), dt * 9), 0); a.scale.set(es * (2 - sq > 1 ? 1 + (1 - sq) * 0.6 : 1), es * sq, es);
      r.sh.position.set(r.X, y0 + 0.012, 2); r.sh.scale.setScalar(es); r.star.visible = r.mal > 0.1 && r.co > 0.4 || (r.mal > 0.1 && !r.co); r.star.rotation.y = t * 8; if (r.ok === 1 && fase === 'repite') { u.arms[0].rotation.set(0, 0, -2.6 + Math.sin(t * 8) * 0.12); u.arms[1].rotation.set(0, 0, 2.6 - Math.sin(t * 8) * 0.12); }
    }
  }
  void disco; return partido(stage, info, J);   // el palco, abajo a la izquierda
}

// ---------- Mando: cuatro botones grandes, uno por color. Suenan igual que los loros ----------
const DIB = (i) => `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="${SIM[i]}" fill="#fff" stroke="#1d1b3a" stroke-width="3.500" stroke-linejoin="round"/>${i === 3 ? `<path d="${VENA}" fill="none" stroke="#1d1b3a" stroke-width="2.600" stroke-linecap="round"/>` : ''}</svg>`;
function estilo() {
  if (document.getElementById('lrcss')) return; const e = document.createElement('style'); e.id = 'lrcss'; e.textContent = (self.PAz || String)(`#cmg .lrh{flex:none;display:flex;align-items:center;justify-content:center;gap:12px;min-height:26px;max-width:100%}#cmg .lrd{display:flex;flex-wrap:wrap;justify-content:center;gap:4px;min-width:0}#cmg .lrd i{width:clamp(18px,4.8cqmin,26px);height:clamp(18px,4.8cqmin,26px);border:3px solid #6f67a8;border-radius:50%;background:#1d1b3a}#cmg .lrd i.x{border-color:#fff;background:var(--q,#fff)}#cmg .lrd i.n{box-shadow:0 0 0 3px #ff3d5a}
#cmg .lrt{flex:none;width:min(94%,520px);height:16px;border:3px solid #fff;border-radius:10px;background:#2d2752;overflow:hidden}#cmg .lrt i{display:block;height:100%;width:0;background:linear-gradient(90deg,#ff8a1f,#ffd23f);transition:width .12s linear}
#cmg .lrp{flex:1;min-height:0;width:100%;display:grid;grid-template:1fr 1fr/1fr 1fr;gap:clamp(8px,2.6cqmin,18px)}#cmg .lrp button{display:grid;place-items:center;min-width:0;min-height:0;border:5px solid #fff;border-radius:28px;background:radial-gradient(circle at 50% 30%,var(--a),var(--b) 78%);box-shadow:0 8px 0 #0e0c24;touch-action:none;transition:transform .05s,box-shadow .05s,filter .12s}#cmg .lrp svg{width:min(56%,26cqmin,150px);height:auto;pointer-events:none}
#cmg .lrp button.dn{transform:translateY(6px) scale(.98);box-shadow:0 2px 0 #0e0c24,0 0 26px 6px var(--a);filter:brightness(1.35)}#cmg .lrp.no button{filter:saturate(.45) brightness(.62)}#cmg .lrp.mu button{animation:lrm .5s cubic-bezier(.3,1.6,.5,1)}@keyframes lrm{0%{transform:scale(.2) rotate(-25deg)}}`); document.head.append(e);
}
export function ctrl(c) {
  const { el, g, mg, mine, lv, send } = c; css(); estilo();
  if (c.first) {
    el.innerHTML = `<div class="pqst" id="pqst">¡Mira la pantalla!</div><div class="lrh"><span id="lrv"></span><span class="lrd" id="lrd"></span></div><div class="lrt"><i></i></div><div class="lrp no">${COL.map((q, i) => `<button data-c="${i}" style="--a:${CLA[i]};--b:${mezcla(COL[i], OSC[i], 0.45)};order:${i}" aria-label="${NM[i]}">${DIB(i)}</button>`).join('')}</div>`; Object.assign(g, { v: '', ok: 0, j: Date.now() % 1e9, r: -1, o: '0123', at: 0 });
    el.querySelectorAll('.lrp button').forEach((b) => { const d = +b.dataset.c; holdBtn(b, () => { if (g.f !== 1 || g.ok || g.v.length >= g.L) return; const k = g.v.length; g.v += d; tone(NOTA[d], 0.24, 'triangle', 0.22); if (g.s && g.s[k] !== String(d)) { g.ok = -1; vibrate([120, 50, 160]); } else if (g.v.length >= g.L) { g.ok = 1; vibrate([30, 40, 60]); } else vibrate(14); manda(); ver(); }, () => {}); });
  }
  function manda() { g.at = performance.now(); send({ g: mg.n, k: 'lo', r: g.r, v: g.v, j: ++g.j }, true); }
  function ver(h = 0) { const L = g.L || INI, k = `${L}|${g.v}|${h}|${g.ok}`; if (k !== g.dk) { g.dk = k; el.querySelector('#lrd').innerHTML = Array.from({ length: L }, (_, i) => { const d = g.v[i]; return `<i class="${d !== undefined || i < h ? 'x' : ''}${g.ok < 0 && i === g.v.length - 1 ? ' n' : ''}"${d !== undefined ? ` style="--q:${COL[d]}"` : ''}></i>`; }).join(''); } el.querySelector('.lrp').classList.toggle('no', g.f !== 1 || !!g.ok); }
  if (!lv) return; const y = (lv.ca || []).find((x) => x[0] === mine.id); if (!y) return; const [, vid, ok, hay] = y;
  if (g.r !== lv.r) { g.r = lv.r; g.v = ''; g.ok = 0; } g.L = lv.L || INI; g.s = lv.s || ''; const antes = g.f; g.f = lv.f;
  if (lv.o && lv.o !== g.o) { g.o = lv.o; el.querySelectorAll('.lrp button').forEach((b) => { b.style.order = lv.o.indexOf(b.dataset.c); }); const p = el.querySelector('.lrp'); p.classList.remove('mu'); void p.offsetWidth; p.classList.add('mu'); vibrate([30, 40, 30]); }
  if (lv.f === 1) { if (antes !== 1) vibrate(30); if (!g.ok && ok) g.ok = ok > 0 ? 1 : -1; if (g.v.length > hay && performance.now() - g.at > 350) manda(); } else if (lv.f === 2 && antes !== 2) g.ok = ok > 0 ? 1 : -1;
  if (g.vid !== vid) { if (g.vid !== undefined && vid < g.vid) vibrate([160, 60, 160]); g.vid = vid; el.querySelector('#lrv').innerHTML = pips(vid, VID); }
  el.querySelector('.lrt i').style.width = `${lv.f === 1 ? lv.w : 0}%`; ver(hay);
  const jug = lv.ph === 'go' || lv.ph === 'prac';
  estado(el, lv.ph === 'end' ? 'Mira la pantalla' : vid <= 0 && lv.ph === 'go' && lv.f !== 2 ? 'Al palco. ¡Anima a los demás!' : !jug ? 'Repite la canción de los loros' : lv.f === 1 || lv.f === 4 ? (g.ok > 0 ? '¡Bien! Espera a los demás' : g.ok < 0 ? '¡Te has equivocado!' : '¡Repite la canción!') : lv.f === 3 ? '¡Ojo! Cambian de sitio' : lv.f === 2 ? (ok === 1 ? '¡Bien!' : ok === -2 ? '¡Se acabó el tiempo!' : '¡Cuidado con el coco!') : 'Escucha y mira la pantalla', ((lv.f === 1 || lv.f === 4) && g.ok < 0) || (lv.f === 2 && ok !== 1 && jug) ? 'mal' : jug && lv.f && lv.f !== 3 ? 's' : '');
}

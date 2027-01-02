// El perro y las ovejas (1 contra todos): quien va solo hace de perro y tiene que meter a las ovejas en el corral antes de que se acabe el tiempo. A la oveja
// que toca, al corral (con dos ovejas hay que pillar a cada una dos veces y, si es una sola, tres: antes de eso solo pierden lana). LADRA suelta una onda que
// deja de piedra a quien pilla en el suelo y saca a quien esté en una mata. Las ovejas corren, saltan (la onda, al perro y las pacas de paja, que el perro
// tiene que rodear) y se esconden en las matas unos segundos; al salir, una barrita encima
// de cada una enseña lo que falta para poder volver a esconderse. Versión sorpresa «Barrizal» (mg.vr = 1): hay charcos de barro que frenan a quien los pisa.
import * as THREE from './vendor/three.module.min.js';
import { bag, turned, tube, cbox, motes, paint, skin, D } from './mg-mates.js';
import { animateAnimal } from './scene.js';
import { sfx, tone, hiss } from './sfx.js';
import { rand, clamp, lerp, vibrate } from './mgkit.js';
import { css, splats, trot, giro, fuera, separa, mandoCorre, estado, pips } from './mgequipo.js';
import { SOL, lisa, isla, cosas, figuras, nivel, suelta, leeMando, partido, camara, letreros, barritas, parpadea } from './mgisla.js';
import { decorado, cieloCoco, LUZ, PAL } from './decor.js';
import { hacia, sigue } from './mgmalo.js';
import { mandoVista, recarga, vistaFija, CON_MANDO, aro, r2, lee } from './mguno.js';
import { granero } from './mg-vacas.js';
import { performance } from './reloj.js';

const HX = 7.9, Z0 = -3, Z1 = 4.2, TOPE = 60, LANA = { 1: 3, 2: 2, 3: 1 };   // medio ancho del prado, fondo y frente, y cuántas veces hay que pillar a cada oveja según cuántas haya
const VP = { 1: 5.8, 2: 6.1, 3: 6 }, VO = 4.6, SALTO = 0.56, ALTO = 1.4, DESC = 0.5, TOCA = 0.85;   // lo que corren el perro y las ovejas, lo que dura un salto y lo que sube, lo que se tarda en poder repetirlo y a cuánto pilla el perro
const ONDA = 3.2, VONDA = 7, LADRA = 4, PIEDRA = 0.65, ESC = 4, NOMATA = 3;   // hasta dónde llega el ladrido, lo deprisa que va, lo que tarda en recargarse, lo que deja de piedra, lo que se aguanta en una mata y lo que se tarda en poder volver a una
const VALLAS = [[-5.1, -0.7, -2.3, -0.7], [2.3, -0.7, 5.1, -0.7], [-1.4, 1.75, 1.4, 1.75]], MATAS = [[-6.7, 1.5], [6.7, 1.5], [-3.9, 3.1], [3.9, 3.1], [0, -1.7]], BARRO = [[-6, -1.9, 1.25, 0.72], [6, -1.9, 1.25, 0.72], [-3.7, 1.1, 1.3, 0.66], [3.7, 1.1, 1.3, 0.66], [0, 0.1, 1.2, 0.6]];
// ¿Corta ese paso alguna fila de pacas? Devuelve cuál
const corta = (a, b, c, d) => VALLAS.findIndex(([x0, z0, x1, z1]) => { const s = (p, q, r, t, u, v) => (r - p) * (v - q) - (t - q) * (u - p); return s(x0, z0, x1, z1, a, b) * s(x0, z0, x1, z1, c, d) < 0 && s(a, b, c, d, x0, z0) * s(a, b, c, d, x1, z1) < 0; });
const enBarro = (x, z) => BARRO.some(([a, b, rx, rz]) => ((x - a) / rx) ** 2 + ((z - b) / rz) ** 2 < 1);

export async function play(stage, info) {
  css();
  const { mg } = info, S = stage.scene, BR = mg.vr === 1, ESP = info.espejo, lv = nivel(info), world = new THREE.Group(), clock = { value: 0 }, splat = splats(stage), let3 = letreros(stage, world), SOLO = mg.tm[0][0], NC = mg.tm[1].length, VID = LANA[NC] || 1, TOT = NC * VID;
  S.background = new THREE.Color('#9fe3ff'); S.add(world); isla(world, clock, 13.6, 9.4, 4.6); cieloCoco(world, 'dia', { y: 13 });
  { const W = 21, H = 13.4, OZ = -0.9, m = new THREE.Mesh(new THREE.PlaneGeometry(W, H).rotateX(-Math.PI / 2), skin(paint(1680, 1072, (c, w, h) => {
    const px = (x) => ((x + W / 2) / W) * w, pz = (z) => ((z - OZ + H / 2) / H) * h, el = (x, z, a, b, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(px(x), pz(z), (a * w) / W, (b * h) / H, 0, 0, 7); c.fill(); }; c.fillStyle = '#86d65c'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? '#93dd62' : '#8ad95e'; c.fillRect(px(-HX - 0.5 + i * ((HX * 2 + 1) / 9)), pz(Z0 - 0.7), ((HX * 2 + 1) / 9 / W) * w + 1, pz(Z1 + 0.7) - pz(Z0 - 0.7)); }
    // La tierra pisada: delante de la puerta del corral y dentro
    c.fillStyle = '#e6bd84'; c.fillRect(px(-2.3), pz(-6.4), px(2.3) - px(-2.3), pz(-3.7) - pz(-6.4)); el(0, -3.4, 1.9, 0.75, '#e0b67a'); el(0, -3.35, 1.4, 0.5, '#e9c58f'); for (let i = 0; i < 60; i++) { c.fillStyle = i % 2 ? '#d9a868' : '#f4d9a4'; c.fillRect(px(rand(-2.2, 2.2)), pz(rand(-6.3, -3.8)), 12, 4); }
    for (const [x0, z0, x1, z1] of VALLAS) el((x0 + x1) / 2, (z0 + z1) / 2 + 0.06, (x1 - x0) / 2 + 0.55, 0.62, 'rgba(230,190,110,.55)');
    if (BR) for (const [x, z, a, b] of BARRO) { el(x, z, a * 1.12, b * 1.16, '#6f9a3f'); el(x, z, a, b, '#7a4f2c'); el(x - 0.04, z + 0.05, a * 0.86, b * 0.82, '#8d5f37'); el(x - a * 0.3, z - b * 0.28, a * 0.3, b * 0.16, 'rgba(255,255,255,.3)'); el(x + a * 0.34, z + b * 0.2, a * 0.2, b * 0.1, 'rgba(255,255,255,.22)'); }
    for (let i = 0; i < 330; i++) { const x = px(rand(-W / 2, W / 2)), y = pz(rand(OZ - H / 2, OZ + H / 2)); if (BR && enBarro(((x / w) - 0.5) * W, (y / h - 0.5) * H + OZ)) continue; c.strokeStyle = i % 3 ? '#74c14d' : '#b6ee8a'; c.lineWidth = 4; c.beginPath(); c.moveTo(x - 6, y - 8); c.lineTo(x, y); c.lineTo(x + 6, y - 9); c.stroke(); } }))); m.position.set(0, 0.005, OZ); world.add(m); }
  // ---------- La granja: valla alrededor, corral, granero, molino, pacas y matas ----------
  const aspas = new THREE.Group(), puerta = new THREE.Group();
  { const d = decorado(LUZ.dia, 44), { B, Q } = d, L = HX + 0.75; for (const [x, z, a, b] of [[-7.4, -8.2, 5.4, 3], [7.4, -8.2, 5.4, 3], [0, -9, 6, 2.6], [-11.6, 0, 2.6, 7], [11.6, 0, 2.6, 7], [-6.8, 6.7, 5, 1.9], [6.8, 6.7, 5, 1.9], [0, 6.9, 4.4, 1.7]]) d.prado(x, z, a, b);
    d.valla(-L, Z0 - 0.75, -2.3, Z0 - 0.75).valla(2.3, Z0 - 0.75, L, Z0 - 0.75).valla(-L, Z0 - 0.75, -L, Z1 + 0.5).valla(L, Z0 - 0.75, L, Z1 + 0.5).valla(-2.3, Z0 - 0.75, -2.3, -6.4).valla(2.3, Z0 - 0.75, 2.3, -6.4).valla(-2.3, -6.4, 2.3, -6.4).valla(-2.3, Z0 - 0.75, -1.15, Z0 - 0.75).valla(1.15, Z0 - 0.75, 2.3, Z0 - 0.75);
    granero(d, -7.2, -7.8, 0.3); d.arbol(-11.4, -5.6, 1.25, 0, 1).arbol(11.6, -4.6, 1.2, 0, 2).arbol(3.6, -9.4, 1.15).arbol(-2.6, -9.8, 1.2, 0, 2).pino(12.6, -8, 1.3).pino(-12.8, -9, 1.35).arbol(-11.9, 2.6, 1.1).arbol(12, 2.4, 1.15, 0, 1);
    for (const s of [-1, 1]) d.mata(s * 9.9, -2.6, 0.8, 0, 2).flores(s * 9.7, 0.6, 0.8, 7).flores(s * 5.6, 5.7, 1, 8).hierba(s * 2.4, 5.5, 1).hierba(s * 7.6, 5.6, 1).roca(s * 9.8, 4.6, 0.8).seta(s * 9.3, 3, 0.8).flores(s * 3.6, -5.2, 0.8, 7).hierba(s * 5.2, -4.8, 1); d.barril(3.3, -4.6, 0.8).cubo(-3.1, -4.5, '#3f9bff').tronco(-8.8, 6.3, 0.3, 1.9);
    // Pacas de paja en fila, atadas con cuerda; las de los lados, un poco torcidas
    for (const [x0, z0, x1, z1] of VALLAS) { const n = 3, q = (x1 - x0) / n; for (let i = 0; i < n; i++) { const x = x0 + q * (i + 0.5), a = [0.05, -0.04, 0.06][i]; B.add(cbox(q * 0.98, 0.56, 0.66, 0.09), i % 2 ? '#f0c454' : '#e8b945', [x, 0.28, z0 + a], 1, [0, a, 0], { low: '#b8862c', jit: 0.1 }); for (const s of [-0.24, 0.24]) B.add(D.box, '#c9573f', [x + s, 0.29, z0 + a], [0.045, 0.59, 0.7], [0, a, 0]); d.sombra(x, z0 + 0.1, 0.75); } for (let i = 0; i < 6; i++) B.add(D.box, '#f7d873', [lerp(x0, x1, rand(0, 1)), 0.03, z0 + (i % 2 ? 0.52 : -0.5) + rand(-0.1, 0.1)], [0.26, 0.02, 0.03], [0, rand(0, 3), 0]); }
    // El comedero y la paja del corral
    B.add(cbox(1.7, 0.3, 0.46, 0.05), PAL.madera[1], [0, 0.3, -6], 1, null, { low: PAL.maderaBaja }).add(D.ball, '#f0c454', [0, 0.44, -6], [0.74, 0.14, 0.18], null, { low: '#b8862c', jit: 0.12 }); for (const s of [-0.7, 0.7]) B.add(D.box, PAL.maderaBaja, [s, 0.12, -6], [0.12, 0.26, 0.4]); Q.add(D.box, '#f7d873', [-1.4, 0.05, -4.7], [0.5, 0.04, 0.3], [0, 0.5, 0]).add(D.box, '#f0c454', [1.3, 0.05, -5.1], [0.6, 0.04, 0.3], [0, -0.4, 0]);
    // Molino de viento
    { const x = 7.4, z = -8; B.add(turned([[1.35, 0], [1.02, 2.4], [0.8, 4], [0, 4]], 12), '#fff3dc', [x, 0, z], 1, null, { low: '#e2c79c' }).add(D.cone, '#d9483b', [x, 4.55, z], [1.05, 1.2, 1.05], null, { low: '#a82e2c' }).add(cbox(0.62, 1.05, 0.1, 0.04), '#8a5a32', [x, 0.55, z + 1.28], 1, [-0.13, 0, 0]).add(D.box, '#7fe0ff', [x, 2.5, z + 1.02], [0.42, 0.42, 0.06], [-0.13, 0, 0], { glow: 0.95 }); d.sombra(x, z, 2, 0, 0.32);
      const A = bag(SOL); for (let i = 0; i < 4; i++) { const g = (i * Math.PI) / 2, u = Math.cos(g), v = Math.sin(g); A.add(D.box, '#8a5a32', [u * 1.15, v * 1.15, 0], [2.3, 0.09, 0.08], [0, 0, g]).add(D.box, '#fff8ea', [u * 1.35 - v * 0.24, v * 1.35 + u * 0.24, 0.02], [1.75, 0.46, 0.04], [0, 0, g], { low: '#f0d8ae' }); for (let k = 0; k < 4; k++) { const e = 0.62 + k * 0.48; A.add(D.box, '#c98a4e', [u * e - v * 0.24, v * e + u * 0.24, 0.05], [0.05, 0.48, 0.03], [0, 0, g]); } } A.add(D.ball, '#ffcf4a', [0, 0, 0.1], 0.2); aspas.add(suelta(A.mesh({ ink: 0.003 }))); aspas.position.set(x, 3.7, z + 1.1); world.add(aspas); }
    { const P = bag(SOL); for (const y of [0.32, 0.62]) P.add(D.box, '#ff8a5c', [0, y, 0], [2.1, 0.13, 0.09], null, { low: '#c9573f' }); for (const x of [-0.95, 0, 0.95]) P.add(D.box, '#ff8a5c', [x, 0.47, 0], [0.13, 0.62, 0.1], null, { low: '#c9573f' }); P.add(D.box, '#ff8a5c', [0, 0.47, 0.02], [2, 0.1, 0.05], [0, 0, 0.29]); puerta.add(suelta(P.mesh({ ink: 0.003 }))); puerta.position.set(0, 0, Z0 - 0.75); world.add(puerta); }
    d.horizonte(-38, 0.95, -0.4); d.mete(world, clock); }
  const matas = MATAS.map(([x, z], i) => { const B = bag({ ...SOL, seed: 20 + i }), g = new THREE.Group(); for (let k = 0; k < 6; k++) { const a = k * 1.05 + i, q = k === 5 ? 0 : 0.5; B.add(D.rock, PAL.mata[k % 2], [Math.cos(a) * q, k === 5 ? 0.92 : 0.5 + (k % 2) * 0.14, Math.sin(a) * q * 0.8], [0.62, 0.62, 0.56], [k, a, 0], { low: PAL.copaBaja, jit: 0.07 }); } for (let k = 0; k < 7; k++) { const a = k * 0.9; B.add(D.dot, PAL.flor[k % 4], [Math.cos(a) * 0.72, 0.62 + (k % 3) * 0.26, 0.3 + Math.sin(a) * 0.36], 0.085, null, { glow: 0.95 }); } g.add(suelta(B.mesh({ ink: 0.0034 }))); g.position.set(x, 0, z); world.add(g); const s = new THREE.Mesh(aro(0, 1.05, 24), lisa('#2c4a20', 0.3)); s.position.set(x, 0.02, z); s.scale.z = 0.8; world.add(s); return { g, x, z, r: null, t: 9 }; });
  world.add(motes(clock, { n: 22, box: [-9, 9, 0.4, 4, -6, 5], vel: [0.3, 0.05, 0], cols: ['#ffffff', '#fff1c9', '#ffd6f4'], alpha: 0.8 }));
  // ---------- Los disfraces: orejas y collar de perro, y lana ----------
  const rig = figuras(stage, info, world, 0.8), byPid = new Map(rig.map((r) => [r.p.id, r])), jefe = byPid.get(SOLO), cor = rig.filter((r) => r !== jefe), G = { cd: 0, n: 0, on: -1, x: 0, z: 0, ab: 0 };
  { const o = bag(SOL), c = bag(SOL); for (const s of [-1, 1]) o.add(D.ball, '#8a5a34', [s * 0.47, 0.1, 0.02], [0.12, 0.3, 0.17], [0, 0, s * 0.3], { low: '#5f381e' }).add(D.ball, '#c98a5c', [s * 0.51, 0.06, 0.09], [0.06, 0.2, 0.1], [0, 0, s * 0.3]); o.add(tube([[-0.46, 0.3, 0], [-0.26, 0.5, 0], [0, 0.56, 0], [0.26, 0.5, 0], [0.46, 0.3, 0]], 0.04, 16, 6), '#ff4d6d'); c.add(D.ring, '#ff4d6d', [0, 1.02, 0.02], [0.36, 0.36, 0.9], [Math.PI / 2, 0, 0]).add(D.ball, '#ffcf4a', [0, 0.9, 0.4], [0.1, 0.1, 0.05]); jefe.u.head.add(suelta(o.mesh({ ink: 0.0032 }))); jefe.u.rig.add(suelta(c.mesh({ ink: 0.0032 }))); }
  { const l = bag({ ...SOL, seed: 9 }), g = bag({ ...SOL, seed: 4 }), W = '#fffaf0', w = '#e4dcef'; for (let k = 0; k < 22; k++) { const y = 0.24 + 0.68 * ((k + 0.5) / 22), a = k * 2.4, q = Math.sqrt(Math.max(0, 1 - ((y - 0.57) / 0.46) ** 2)); if (Math.sin(a) > 0.72 && y > 0.5) continue; l.add(D.ball, W, [Math.cos(a) * 0.46 * q, y, Math.sin(a) * 0.42 * q], 0.19, null, { low: w }); } for (const [x, y, z, s] of [[0, 0.46, 0.08, 0.17], [-0.17, 0.42, 0.1, 0.14], [0.17, 0.42, 0.1, 0.14], [-0.1, 0.44, -0.12, 0.15], [0.12, 0.44, -0.12, 0.15]]) g.add(D.ball, W, [x, y, z], s, null, { low: w }); const L = l.mesh({ ink: 0.0032 }), H = g.mesh({ ink: 0.0032 }); cor.forEach((r, i) => { r.lana = suelta(i ? L.clone() : L); r.gor = suelta(i ? H.clone() : H); r.u.rig.add(r.lana); r.u.head.add(r.gor); }); }
  // La onda del ladrido
  const onda = [0, 1].map((k) => { const m = new THREE.Mesh(aro(k ? 0.8 : 0.9, 1, 48), lisa(k ? '#ffffff' : '#ffd23f', 1)); m.position.y = 0.05 + k * 0.01; m.visible = false; m.renderOrder = 3; world.add(m); return m; });
  camara(stage, 1.62, 13.4, 13.2, [0, 0, -1.45], 1, 1.9); let finT = 0;
  // El palco de quien ya no juega es el propio corral
  { const a = new THREE.Vector3(); info.palco = () => { stage.camera.updateMatrixWorld(); a.set(-2.3, 0, Z0 - 0.75).project(stage.camera); const x = ((a.x + 1) / 2) * stage.w, y = ((1 - a.y) / 2) * stage.h; return [x, y - 60 + stage.h * 0.035, stage.w - x * 2, 60]; }; }
  const bar = barritas(stage, world, NC), libres = () => cor.filter((r) => r.alive).length, pill = () => TOT - cor.reduce((a, r) => a + r.vid, 0);
  const J = {
    id: 'ovejas', world, rig, T: TOPE, clock, ms: 80, titulo: BR ? '¡Barrizal!' : 'El perro y las ovejas', sub: 'Que no os lleve a todas al corral', ayuda: 'Las ovejas corren, saltan las pacas y se esconden en las matas · El perro toca y LADRA', ya: '¡Guau!',
    prepara() {
      finT = 0; Object.assign(G, { cd: 1.2, on: -1, ab: 0 }); Object.assign(jefe, { x: 0, z: -2.1, y: 0, vx: 0, vz: 0, ix: 0, iz: 0, want: -1, mira: 0, nt: 0.4, ob: null, wd: [0, 0], gu: 0 }); for (const m of matas) { m.r = null; m.t = 9; }
      cor.forEach((r, i) => { Object.assign(r, { x: NC === 1 ? 0 : (i - (NC - 1) / 2) * 5.2, z: 3.2, y: 0, vx: 0, vz: 0, ix: 0, iz: 0, want: -1, alive: true, vid: VID, sal: 0, sc: 0, pie: 0, inv: 0, esc: -1, esT: 0, nm: 0, vu: 0, on: -1, wd: [0, 0], nt: rand(0, 0.2), mira: Math.PI, an: 0, sue: false, ves: null }); r.a.visible = true; parpadea(r, false); });
    },
    marca: () => [NC > 1 && VID < 2 ? `${NC - libres()}/${NC}` : `${pill()}/${TOT}`, VID < 2 ? `<span class="pips">${cor.map((r) => `<i class="${r.vid ? 'on' : ''}"></i>`).join('')}</span>` : `<span style="display:inline-flex;gap:.5em">${cor.map((r) => pips(r.vid, VID)).join(' ')}</span>`], lider: () => [], acaba: () => finT > 0 && J.E.t() > finT, valor: (id) => ((id === SOLO) === !libres() ? 1 : 0),
    vivo: () => ({ ov: cor.map((r) => [r.p.id, r.vid, r.alive ? 1 : 0, r.esc >= 0 ? Math.max(1, Math.ceil(ESC - r.esT)) : 0, r.pie > 0 ? 1 : 0, Math.round(r.sc * 10)]), li: libres(), cd: Math.round((G.cd / LADRA) * 100), ...(jefe.p.bot && !info.dedo ? {} : { oc: cor.map((r) => [r2(r.x), r2(r.z), Math.round(r.y * 20), r.vu > 0 ? 1 : 0, r.inv > 0 ? 1 : 0, Math.round(r.nm * 10)]), pe: [r2(jefe.x), r2(jefe.z)], on: [G.n, r2(G.x), r2(G.z)] }) }),
    final: () => (!libres() ? { big: `¡${jefe.p.nm} gana!`, sub: 'Todas las ovejas, al corral' } : { big: '¡No hay quien las pille!', sub: libres() === 1 ? 'Queda una oveja suelta' : `Quedan ${libres()} ovejas sueltas` }), sim, pinta,
  };
  info.input = (pid, mi) => { const r = byPid.get(pid); if (r && !r.p.bot && mi?.k === 'ov') leeMando(r, mi); }; info.onSeat = (pid) => { const r = byPid.get(pid); if (r) { r.ix = r.iz = 0; r.jn = null; } };
  function ladra() { G.cd = LADRA; G.n++; suena(); J.envia?.(true); }
  function suena() { Object.assign(G, { on: 0, x: jefe.x, z: jefe.z }); jefe.gu = 1; tone(210, 0.11, 'square', 0.2, 0, 120); tone(260, 0.13, 'square', 0.22, 0.14, 130); hiss(0.1, 0.12, 'bandpass', 900, 0, 500); }
  // Sale de la mata, por su pie o porque la han sacado de ella
  function fueraMata(r, dx, dz, susto) { const m = matas[r.esc]; if (!m) return; m.r = null; m.t = 0; r.esc = -1; r.nm = NOMATA; r.a.visible = true; const h = Math.hypot(dx, dz) || 1; r.dir = [dx / h, dz / h]; r.x = m.x + r.dir[0] * 0.95; r.z = m.z + r.dir[1] * 0.95; r.sal = SALTO; r.sc = SALTO + DESC; r.mira = Math.atan2(dx, dz); splat(m.x, 0.8, m.z, '#54bd5c', 12, 1); hiss(0.14, 0.12, 'highpass', 2600, 0, 1200); if (susto) let3.pon('¡Guau!', m.x, 2, m.z, '#ffd23f'); J.envia?.(true); }
  function pilla(r) {
    r.vid--; splat(r.x, 0.8, r.z, '#ffffff', 18, 1.1); sfx.kbonk(); tone(520, 0.16, 'sawtooth', 0.07, 0.05, 380); tone(480, 0.2, 'sawtooth', 0.07, 0.2, 330); Object.assign(r, { x0: r.x, z0: r.z, vu: 0.001, sal: 0, pie: 0, vx: 0, vz: 0 }); jefe.gu = 1;
    if (r.vid > 0) { const s = [[-6.6, 3.6], [6.6, 3.6], [-6.6, -2.4], [6.6, -2.4]].sort((a, b) => Math.hypot(b[0] - jefe.x, b[1] - jefe.z) - Math.hypot(a[0] - jefe.x, a[1] - jefe.z))[0]; [r.tx, r.tz] = s; let3.pon('¡Menos lana!', r.x, 2.2, r.z, '#ffffff'); } else { r.alive = false; r.tx = (cor.indexOf(r) - (NC - 1) / 2) * 1.25; r.tz = -4.9; G.ab = 1; let3.pon('¡Al corral!', r.x, 2.2, r.z, '#ff8fa8', 1.1); if (!libres() && !info.dedo) finT = J.E.t() + 1.5; }
    J.envia?.(true);
  }
  // ---------- Bots ----------
  const rodea = (r, dx, dz, d) => { for (const { x, z } of matas) { const ax = x - r.x, az = z - r.z, al = ax * dx + az * dz, la = ax * dz - az * dx; if (al > 0 && al < 2 && al < d - 0.4 && Math.abs(la) < 1.35) { const s = la > 0 ? -1 : 1, w = 1.3 * (1 - al / 2.7); dx += dz * s * w; dz -= dx * s * w * 0.4; const h = Math.hypot(dx, dz) || 1; dx /= h; dz /= h; } } return [dx, dz]; };
  function persigue(dt) {
    const L = info.dedo ? 1 : lv(jefe.p), r = jefe; r.nt -= dt; if (r.nt <= 0) {
      r.nt = [0.34, 0.2, 0.12][L] * rand(0.8, 1.2); const V = cor.filter((q) => q.alive && !(q.vu > 0)), l = V.map((q) => ({ q, d: Math.hypot(q.x - r.x, q.z - r.z) + (q.inv > 0 ? 5 : 0) + (q.esc >= 0 ? [5, 2.5, 1][L] : 0) - (q === r.ob ? 1.6 : 0) - (q.pie > 0 ? 3 : 0) })).sort((a, b) => a.d - b.d)[0]; if (!l) { r.wd = [0, 0]; } else {
        const q = r.ob = l.q, d0 = Math.hypot(q.x - r.x, q.z - r.z), t = Math.min(0.9, d0 / 5.5) * [0.25, 0.6, 0.85][L]; let tx = clamp(q.x + q.vx * t, -HX, HX), tz = clamp(q.z + q.vz * t, Z0, Z1); const k = corta(r.x, r.z, tx, tz); if (k >= 0) { const [x0, z0, x1, z1] = VALLAS[k], e = [[x0 - 1, z0], [x1 + 1, z1]].sort((a, b) => Math.hypot(a[0] - r.x, a[1] - r.z) + Math.hypot(a[0] - tx, a[1] - tz) - Math.hypot(b[0] - r.x, b[1] - r.z) - Math.hypot(b[0] - tx, b[1] - tz))[0]; [tx, tz] = e; }
        const dx = tx - r.x, dz = tz - r.z, d = Math.hypot(dx, dz) || 1; r.wd = q.esc >= 0 && d0 < 1.7 ? [0, 0] : rodea(r, dx / d, dz / d, d);
        if (G.cd <= 0 && Math.random() < [0.4, 0.75, 0.95][L] && (q.esc >= 0 ? d0 < 2.7 : d0 < [1.9, 2.4, 2.8][L] && q.y < 0.2 && q.inv <= 0 && q.pie <= 0)) { ladra(); info.dedo?.toca(r.p.id, '#pqbt', 200); }
      }
    }
    r.ix = r.wd[0]; r.iz = r.wd[1];
  }
  function huye(r, dt) {
    const L = lv(r.p), P = jefe, dx = r.x - P.x, dz = r.z - P.z, d = Math.hypot(dx, dz) || 1, suelo = r.sal <= 0 && r.sc <= 0; r.nt -= dt;
    if (r.esc >= 0) { if (r.esT > r.agu) { r.ix = dx / d; r.iz = dz / d; r.want = performance.now(); } else r.ix = r.iz = 0; return; }
    // La onda del ladrido: la salta si la ve venir a tiempo
    if (G.on >= 0 && r.ves !== G.n) { r.ves = G.n; r.ojo = Math.random() < [0.35, 0.62, 0.85][L]; } if (G.on >= 0 && r.ojo && suelo && G.on > d - 1.7 && G.on < d && d < ONDA + 0.5) r.want = performance.now();
    if (suelo && d < 1.6 && Math.random() < dt * [2, 5, 9][L]) r.want = performance.now();
    if (r.nt <= 0) {
      r.nt = [0.32, 0.2, 0.12][L] * rand(0.8, 1.2); if (d > 5.4) { if (!r.pas || Math.hypot(r.pas[0] - r.x, r.pas[1] - r.z) < 0.6 || Math.random() < 0.05) r.pas = [rand(-HX + 1, HX - 1), rand(Z0 + 0.8, Z1 - 0.6)]; const a = r.pas[0] - r.x, b = r.pas[1] - r.z, h = Math.hypot(a, b) || 1; r.wd = Math.random() < 0.3 ? [0, 0] : [(a / h) * 0.6, (b / h) * 0.6]; r.cz = corta(r.x, r.z, r.x + a / h, r.z + b / h) >= 0; } else {
        let m = -1e9; for (let k = 0; k < 16; k++) { const a = (k / 16) * 6.2832, ux = Math.cos(a), uz = Math.sin(a), px = clamp(r.x + ux * 2.3, -HX, HX), pz = clamp(r.z + uz * 2.3, Z0, Z1), c = corta(r.x, r.z, px, pz) >= 0, al = (ux * dx + uz * dz) / d; let s = Math.hypot(px - P.x, pz - P.z) + 0.7 * Math.hypot(px - P.x - P.vx * 0.5, pz - P.z - P.vz * 0.5) - Math.max(0, Math.abs(px) - HX + 1.7) * 0.9 - Math.max(0, Z0 + 1.2 - pz) * 0.9 - Math.max(0, pz - Z1 + 1.1) * 0.9 + 0.5 * (ux * r.wd[0] + uz * r.wd[1]) + rand(0, [1.6, 0.8, 0.3][L]);
          if (c) s += r.sc <= 0.2 ? 1.5 : -3; if (al < -0.3 && d < 3) s -= 2.5; if (BR && enBarro(r.x + ux * 1.3, r.z + uz * 1.3)) s -= 1.6; if (d > 2.3 && r.nm <= 0) for (const q of matas) { const ax = q.x - r.x, az = q.z - r.z, h = Math.hypot(ax, az); if (!q.r && h < 3.4 && (ax * ux + az * uz) / (h || 1) > 0.93) s += [0.8, 1.6, 2.2][L]; } if (s > m) { m = s; r.wd = [ux, uz]; r.cz = c; } }
      }
    }
    if (r.cz && suelo && corta(r.x, r.z, r.x + r.wd[0] * 1.05, r.z + r.wd[1] * 1.05) >= 0) r.want = performance.now(); r.ix = r.wd[0]; r.iz = r.wd[1];
  }
  // ---------- En el móvil del perro ----------
  if (ESP) {
    const Z = 0.095; J.recibe = (l) => {
      (l.ov || []).forEach(([, vid, al, es, pie], i) => { const r = cor[i], q = l.oc?.[i]; if (!r || !q) return; hacia(r, lee(q[0]), lee(q[1]), q[2] / 20, Z); if (vid < r.vid) { splat(r.x, 0.8, r.z, '#ffffff', 16, 1.1); vibrate([40, 30, 120]); if (!al) G.ab = 1; } r.vid = vid; r.alive = !!al; r.vu = q[3] ? 0.5 : 0; r.inv = q[4] ? 0.3 : 0; { const n = (q[5] || 0) / 10; if (!n || Math.abs(n - r.nm) > 0.25) r.nm = n; } if ((es > 0) !== (r.esc >= 0)) { splat(r.x, 0.8, r.z, '#54bd5c', 8, 0.9); } r.esc = es ? 0 : -1; r.pie = pie ? 0.3 : 0; });
      if (l.pe) hacia(jefe, lee(l.pe[0]), lee(l.pe[1]), 0, Z); if (l.on && l.on[0] !== G.n) { const v = G.n; G.n = l.on[0]; if (v || l.on[0] === 1) { suena(); G.x = lee(l.on[1]); G.z = lee(l.on[2]); } } G.cd = ((l.cd || 0) / 100) * LADRA;
    };
    J.sigue = (dt) => { for (const r of rig) { sigue(r, dt); r.pie = Math.max(0, (r.pie || 0) - dt * 0.3); r.nm = Math.max(0, (r.nm || 0) - dt); } if (G.on >= 0) { G.on += dt * VONDA; if (G.on > ONDA) G.on = -1; } G.ab = Math.max(0, G.ab - dt * 1.1); for (const m of matas) m.t += dt; };
    const pre = J.prepara; J.prepara = () => { pre(); G.n = 0; for (const r of rig) r.e1 = null; }; vistaFija(stage, [[-HX, 0, Z0], [HX, 0, Z0], [-HX + 0.3, 0, Z1], [HX - 0.3, 0, Z1], [0, 1, -5.6]], 50, CON_MANDO);
  }
  // ---------- Lo que pasa ----------
  function sim(dt) {
    const P = jefe; G.cd = Math.max(0, G.cd - dt); G.ab = Math.max(0, G.ab - dt * 1.1); for (const m of matas) m.t += dt; if (P.p.bot) persigue(dt); else if (P.want > 0 && performance.now() - P.want < 300 && G.cd <= 0) { P.want = -1; ladra(); }
    { const h = Math.hypot(P.ix, P.iz), m = Math.min(1, h), v = (VP[NC] || 5.6) * (BR && enBarro(P.x, P.z) ? 0.55 : 1), ac = 1 - Math.exp(-dt * 5.3);   // (derrapa al girar: así se le puede dar un quiebro; saltando sin parar, una oveja va a 5,6: el perro siempre corre algo más)
      P.vx += ((h > 0.05 ? (P.ix / h) * m * v : 0) - P.vx) * ac; P.vz += ((h > 0.05 ? (P.iz / h) * m * v : 0) - P.vz) * ac; P.x += P.vx * dt; P.z += P.vz * dt; for (const q of VALLAS) paca(P, q, 0.8); for (const q of matas) fuera(P, q.x, q.z, 1.12); P.x = clamp(P.x, -HX, HX); P.z = clamp(P.z, Z0, Z1); }
    if (G.on >= 0) { const a = G.on; G.on += dt * VONDA; for (const r of cor) { if (!r.alive || r.vu > 0) continue; const d = Math.hypot(r.x - G.x, r.z - G.z); if (d < a - 0.05 || d > G.on || d > ONDA) continue; if (r.esc >= 0) { const m = matas[r.esc]; fueraMata(r, m.x - G.x || 0.1, m.z - G.z, true); } else if (r.y < 0.3 && r.inv <= 0) { r.pie = PIEDRA; r.vx = r.vz = 0; let3.pon('¡De piedra!', r.x, 2.2, r.z, '#ffd23f', 0.85); sfx.boing?.(); J.envia?.(true); } } if (G.on > ONDA) G.on = -1; }
    for (const r of cor) {
      if (r.vu > 0) { r.vu = Math.min(1, r.vu + dt / 0.95); const k = r.vu; r.x = lerp(r.x0, r.tx, k); r.z = lerp(r.z0, r.tz, k); r.y = Math.sin(k * Math.PI) * 3; if (k >= 1) { r.vu = 0; r.y = 0; splat(r.x, 0.1, r.z, '#d9c08a', 8, 0.8); if (r.alive) { r.inv = 1.6; r.sc = 0.3; } } continue; }
      if (!r.alive && info.dedo && (r.dm = (r.dm || 0) + dt) > 3.5) Object.assign(r, { dm: 0, alive: true, vid: 1, vu: 0.001, x0: r.x, z0: r.z, tx: rand(-5, 5), tz: 3 });   // (en la explicación vuelven a salir, para que no se acabe)
      if (!r.alive) continue; for (const k of ['sc', 'pie', 'inv', 'nm']) r[k] = Math.max(0, r[k] - dt); if (r.p.bot) huye(r, dt); const h = Math.hypot(r.ix, r.iz), pide = r.want > 0 && performance.now() - r.want < 220;
      if (r.esc >= 0) { r.esT += dt; const m = matas[r.esc]; r.x = m.x; r.z = m.z; if (h < 0.3) r.sue = true; if ((pide && r.esT > 0.15) || r.esT > ESC || (r.sue && h > 0.55 && r.esT > 0.4)) { r.want = -1; const a = h > 0.2 ? [r.ix, r.iz] : [m.x - jefe.x || 0.1, m.z - jefe.z]; fueraMata(r, a[0], a[1]); } continue; }
      if (r.sal > 0) { r.sal = Math.max(0, r.sal - dt); const k = 1 - r.sal / SALTO; r.y = Math.sin(k * Math.PI) * ALTO; r.vx = r.dir[0] * VO * 1.4; r.vz = r.dir[1] * VO * 1.4; if (r.sal <= 0) { r.y = 0; splat(r.x, 0.05, r.z, '#b6ee8a', 4, 0.5); } }
      else if (pide && r.sc <= 0 && r.pie <= 0) { r.want = -1; r.sal = SALTO; r.sc = SALTO + DESC; r.dir = h > 0.15 ? [r.ix / h, r.iz / h] : [Math.sin(r.mira), Math.cos(r.mira)]; tone(420, 0.12, 'triangle', 0.14, 0, 720); J.envia?.(true); }
      else { const v = r.pie > 0 ? 0 : VO * (BR && enBarro(r.x, r.z) ? 0.42 : 1), m = Math.min(1, h), ac = 1 - Math.exp(-dt * 12); r.vx += ((h > 0.05 ? (r.ix / h) * m * v : 0) - r.vx) * ac; r.vz += ((h > 0.05 ? (r.iz / h) * m * v : 0) - r.vz) * ac; }
      r.x += r.vx * dt; r.z += r.vz * dt; if (r.y < 0.62) for (const q of VALLAS) paca(r, q, 0.66); r.x = clamp(r.x, -HX, HX); r.z = clamp(r.z, Z0, Z1);
      matas.forEach((m, i) => { const d = Math.hypot(r.x - m.x, r.z - m.z); if (d > 1) return; if (!m.r && r.nm <= 0 && r.pie <= 0 && r.y < 0.5) { if (d < 0.86) { m.r = r; m.t = 0; Object.assign(r, { esc: i, esT: 0, sal: 0, y: 0, vx: 0, vz: 0, sue: false, agu: rand(1.4, 3.8) }); splat(m.x, 0.8, m.z, '#54bd5c', 10, 0.9); hiss(0.16, 0.1, 'highpass', 2400, 0, 1300); J.envia?.(true); } } else fuera(r, m.x, m.z, 1); });
      if (r.esc < 0 && r.inv <= 0 && r.y < 0.62 && Math.hypot(r.x - P.x, r.z - P.z) < TOCA) pilla(r);
    }
    separa(cor.filter((r) => r.alive && r.vu <= 0 && r.esc < 0 && r.sal <= 0), 0.38);
  }
  function paca(r, [x0, z0, x1, z1], d) { const ux = x1 - x0, uz = z1 - z0, k = clamp(((r.x - x0) * ux + (r.z - z0) * uz) / (ux * ux + uz * uz), 0, 1); fuera(r, x0 + ux * k, z0 + uz * k, d); }
  // ---------- Dibujo ----------
  function pinta(dt, t) {
    let3.pinta(dt); aspas.rotation.z = -t * 0.8; const P = jefe, fin = J.E.ph === 'end'; puerta.rotation.y = 0; puerta.position.y = 0; puerta.rotation.x = -Math.sin(Math.min(1, G.ab * 1.4) * Math.PI) * 0.9;
    onda.forEach((m, k) => { const q = G.on - k * 0.35; m.visible = q > 0.1; if (m.visible) { m.position.x = G.x; m.position.z = G.z; m.scale.setScalar(q); m.material.opacity = (k ? 0.75 : 1) * clamp((ONDA - G.on) * 1.5, 0.15, 1); } });
    { const u = P.u, v = Math.hypot(P.vx, P.vz); P.gu = Math.max(0, P.gu - dt * 3.2); animateAnimal(P.a, t, 0, P.gana ? 2 : 0, 0); P.a.position.set(P.x, Math.sin(P.gu * Math.PI) * 0.25, P.z); P.sh.position.set(P.x, 0.03, P.z); if (v > 0.35) P.mira = Math.atan2(P.vx, P.vz); P.a.rotation.y = giro(P.a.rotation.y, fin ? 0 : P.mira, dt * 12); if (P.gu > 0) u.head.rotation.x = -0.55 * Math.sin(P.gu * Math.PI); trot(P, u, dt, v, false); P.a.scale.setScalar(0.92); }
    cor.forEach((r, i) => {
      const u = r.u, v = Math.hypot(r.vx, r.vz), dentro = !r.alive, esc = r.esc >= 0; r.a.visible = !esc; r.sh.visible = !esc && r.y < 2.4; r.star.visible = r.pie > 0; r.star.rotation.y = t * 7; animateAnimal(r.a, t, 0, r.gana ? 2 : dentro && r.vu <= 0 ? -1 : 0, 0); r.a.position.set(r.x, r.y, r.z); r.sh.position.set(r.x, 0.03, r.z); const l = VID < 2 ? 1 : [0, 0.62, 0.82, 1][Math.min(3, r.vid + 3 - VID)] || 0.62; r.lana.scale.setScalar(lerp(r.lana.scale.x, l, 1 - Math.exp(-dt * 6)));
      if (v > 0.35 && r.pie <= 0) r.mira = Math.atan2(r.vx, r.vz); r.a.rotation.y = giro(r.a.rotation.y, fin || dentro ? 0 : r.mira, dt * 12); r.a.rotation.x = r.vu > 0 ? r.vu * Math.PI * 4 : r.y > 0.05 ? 0.25 : 0; r.a.rotation.z = r.pie > 0 ? Math.sin(t * 46) * 0.05 : 0;
      if (r.y > 0.05 && r.vu <= 0) { u.arms[0].rotation.set(-1.2, 0, -1.1); u.arms[1].rotation.set(-1.2, 0, 1.1); } else if (r.pie > 0) { u.arms[0].rotation.set(0, 0, -1.7); u.arms[1].rotation.set(0, 0, 1.7); } else if (!dentro) trot(r, u, dt, v, false); parpadea(r, r.inv > 0 && r.alive && !fin, t);
      bar.pon(i, r.x, r.y + 2.44, r.z, 1 - r.nm / NOMATA, r.alive && !esc && r.vu <= 0 && !fin && J.E.ph !== 'intro', dt);
    });
    // La mata donde hay alguien se mueve un poco al entrar y, cuando está a punto de echarlo, tiembla
    matas.forEach((m, i) => { const e = Math.exp(-m.t * 5), q = m.r && m.r.esT > ESC - 1 ? 0.05 : 0; m.g.rotation.z = Math.sin(t * 34) * (0.12 * e + q); const k = 1 + 0.13 * e * Math.sin(m.t * 22); m.g.scale.set(1 / k, k, 1 / k); });
  }
  return partido(stage, info, J);
}

// ---------- Mando ----------
export function ctrl(c) {
  const { el, g, mg, mine, lv } = c, solo = mg.tm[0][0] === mine.id; css();
  if (c.first) { if (solo) mandoVista(c, 'ov', 'LADRA', 'Toca donde quieras y arrastra', play, 'radial-gradient(circle at 35% 30%,#ffe9a0,#ff9a2a 58%,#b8500c)'); else mandoCorre(c, 'ov', 'SALTA', 'Toca donde quieras y arrastra'); }
  if (!lv) return; const jug = lv.ph === 'go' || lv.ph === 'prac', l = lv.ov || []; g.v3?.pon(lv);
  if (solo) { recarga(el, jug ? (lv.cd || 0) / 100 : 0); estado(el, lv.ph === 'end' ? 'Mira la pantalla' : !jug ? '¡Todas al corral!' : lv.li === 1 ? 'Queda una oveja suelta' : `Quedan ${lv.li} ovejas sueltas`, jug && lv.li === 1 ? 's' : ''); return; }
  const y = l.find((x) => x[0] === mine.id); if (!y) return; const [, vid, al, es, pie, sc] = y; if (g.vid !== undefined && vid < g.vid) vibrate([200, 60, 200]); if (pie && !g.pie) vibrate([60, 30, 60, 30, 60]); if (es && !g.es) vibrate(25); g.vid = vid; g.pie = pie; g.es = es; el.querySelector('#pqbt').classList.toggle('vac', !al || !!pie || (sc > 0 && !es));
  estado(el, lv.ph === 'end' ? 'Mira la pantalla' : !jug ? '¡A correr!' : !al ? 'Al corral: mira la pantalla' : pie ? '¡De piedra!' : es ? `A cubierto: ${es} s` : '¡Que no te toque el perro!', pie || !al ? 'mal' : es ? 's' : '');
}

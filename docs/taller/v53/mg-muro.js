// El muro de la selva (todos contra todos o 1 contra 1): por una pasarela sobre el agua vienen muros de troncos con huecos y hay que meterse en uno a tiempo.
// A quien pilla un muro lo va empujando hacia el borde, pero todavía puede correr de lado hasta el hueco. Hay puertas (verdes: se pasa andando) y tramos bajos
// (amarillos: se saltan). Cada vez vienen más deprisa, más juntos y con menos sitio. Dos vidas; gana quien aguante. Versión sorpresa «Muros bailones»
// (mg.vr = 1): se mueven de lado a lado mientras se acercan.
import * as THREE from './vendor/three.module.min.js';
import { bag, tube, cbox, motes, paint, skin, planks, turned, D, LD } from './mg-mates.js';
import { animateAnimal } from './scene.js';
import { sfx, tone, hiss } from './sfx.js';
import { rand, clamp, lerp, gauss, vibrate } from './mgkit.js';
import { css, splats, trot, giro, separa, mandoCorre, estado, pips } from './mgequipo.js';
import { SOL, lisa, mar, figuras, flotadores, alAgua, nadando, nivel, suelta, leeMando, partido, camara, letreros, parpadea } from './mgisla.js';
import { decorado, cieloCoco, LUZ, PAL } from './decor.js';
import { performance } from './reloj.js';

const HX = 5.5, Z0 = -3.1, Z1 = 3.2, SALE = -25, TOPE = 70, VIDAS = 2;                  // medio ancho de la pasarela, desde dónde y hasta dónde se corre, de dónde salen los muros, tiempo y vidas
const U = 0.55, NT = 26, GRUESO = 0.3, ALTO = 2.3, PUERTA = 1.8, BAJO = 0.6;            // ancho de un tronco, troncos por muro, medio grosor, alto, alto de la puerta y del tramo que se salta
const VEL = 5.3, SALTO = 6.3, GRA = 17, RAD = 0.36;                                     // lo que se corre, el salto, la gravedad y lo que ocupa cada animal
const TONOS = [['#b9824c', '#a87240', '#c99258'], ['#7fae52', '#6f9c46', '#90be60'], ['#c98a5e', '#b5774e', '#d99c70'], ['#8f9a58', '#7f8a4c', '#a2ac68']], CARAS = ['#ff7a4d', '#2fb8b0', '#ffcf4a', '#b07cff'];
const deprisa = (t) => lerp(4.2, 10.4, t / 60), hueco = (t) => lerp(11.5, 7.8, t / 42);   // metros por segundo y metros entre un muro y el siguiente

export async function play(stage, info) {
  css();
  const { mg } = info, S = stage.scene, BR = mg.vr === 1, lv = nivel(info), world = new THREE.Group(), clock = { value: 0 }, splat = splats(stage), let3 = letreros(stage, world), LARGO = Z1 - SALE + 1.4, ZC = (Z1 + SALE - 1) / 2 + 0.1;
  S.background = new THREE.Color('#9fe3ff'); S.add(world); cieloCoco(world, 'dia');
  { const a = mar(clock, HX - 0.5, LARGO / 2 - 0.8, 0.3, 0.05, [[-15.5, -9 - ZC, 7.1], [15.5, -9 - ZC, 7.1], [0, -34 - ZC, 14.9], [-13.5, 6.5 - ZC, 3.6], [13.5, 6.5 - ZC, 3.6]]); a.position.z = ZC; world.add(a); }
  // ---------- La pasarela: tablones, la zona donde se juega y el borde de peligro ----------
  { const W = HX * 2 + 0.7, m = new THREE.Mesh(new THREE.PlaneGeometry(W, LARGO).rotateX(-Math.PI / 2), skin(paint(760, 1880, (c, w, h) => {
    const pz = (z) => ((z - (Z1 + 0.35 - LARGO)) / LARGO) * h; planks(c, w, h, 44, ['#c08a56', '#b57f4c', '#cb9661', '#ae7845'], 6, 1); c.fillStyle = 'rgba(60,36,20,.2)'; c.fillRect(0, 0, w, pz(Z0 - 0.25));
    c.fillStyle = 'rgba(255,226,160,.36)'; c.fillRect(0, pz(Z0 - 0.25), w, pz(Z1) - pz(Z0 - 0.25)); c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(0, pz(Z0 - 0.3), w, 7);
    // El borde por donde te tira: a rayas
    const y0 = pz(Z1 - 0.34), y1 = pz(Z1 + 0.35); c.save(); c.beginPath(); c.rect(0, y0, w, y1 - y0); c.clip(); c.fillStyle = '#fff6e6'; c.fillRect(0, y0, w, y1 - y0); c.fillStyle = '#ff4d5e'; for (let x = -60; x < w + 60; x += 62) { c.beginPath(); c.moveTo(x, y1); c.lineTo(x + 31, y1); c.lineTo(x + 61, y0); c.lineTo(x + 30, y0); c.fill(); } c.restore();
    for (let i = 0; i < 150; i++) { c.fillStyle = i % 2 ? 'rgba(110,170,70,.5)' : 'rgba(80,50,30,.3)'; const x = (i % 4 ? rand(0, 0.06) : rand(0, 1)) * w; c.beginPath(); c.ellipse(i % 8 < 4 ? x : w - x, rand(0, h), rand(4, 13), rand(3, 7), rand(0, 3), 0, 7); c.fill(); } }), { suelo: true })); m.position.set(0, 0.004, Z1 + 0.35 - LARGO / 2); world.add(m); }
  { const d = decorado(LUZ.dia, 61), { B, Q, F } = d, W = HX + 0.35;
    // Canto de tablones, vigas, pilotes y las dos guías por donde ruedan los muros
    B.add(D.box, '#a06a3c', [0, -0.2, Z1 + 0.33], [W * 2, 0.36, 0.1], null, { low: '#6d4526' }); for (const s of [-1, 1]) { B.add(D.box, '#a06a3c', [s * W, -0.2, ZC + 0.6], [0.1, 0.36, LARGO], null, { low: '#6d4526' }).add(LD.cyl, PAL.madera[0], [s * (W + 1.5), 0.02, ZC], [0.17, LARGO + 0.4, 0.17], [Math.PI / 2, 0, 0], { low: PAL.maderaBaja }); for (let z = Z1; z > SALE; z -= 3.4) B.add(LD.cyl, PAL.corteza, [s * W, -0.65, z], [0.2, 1.3, 0.2], null, { low: PAL.cortezaBaja }).add(LD.cyl, PAL.corteza, [s * (W + 1.5), -0.6, z], [0.15, 1.2, 0.15], null, { low: PAL.cortezaBaja }); }
    // Postes y cuerda a los lados de donde se juega
    for (const s of [-1, 1]) { const zs = [Z0 - 0.3, -1, 1.1, Z1 + 0.1]; zs.forEach((z, i) => { B.add(LD.cyl, PAL.cana[1], [s * (W - 0.05), 0.4, z], [0.09, 0.86, 0.09]).add(D.dot, '#ffd23f', [s * (W - 0.05), 0.86, z], 0.12); if (i) B.add(tube([[s * (W - 0.05), 0.72, zs[i - 1]], [s * (W - 0.05), 0.52, (z + zs[i - 1]) / 2], [s * (W - 0.05), 0.72, z]], 0.035, 6, 4), '#f0dcae'); }); }
    // El templo del fondo: dos torres con cara, dintel y la boca oscura de la que salen los muros
    const zt = SALE + 1.2, tw = NT * U / 2 + 1.7; Q.add(D.box, '#12332b', [0, 2.6, SALE - 0.5], [tw * 2, 5.6, 0.2]);
    for (const s of [-1, 1]) { for (let k = 0; k < 4; k++) B.add(cbox(2.7 - k * 0.12, 1.7, 2.4, 0.14), k % 2 ? '#a7a296' : '#b8b3a4', [s * tw, 0.55 + k * 1.68, zt], 1, [0, (k % 2 ? 0.04 : -0.03) * s, 0], { low: '#79786f', jit: 0.05 }); const x = s * tw, z = zt + 1.22; B.add(cbox(1.9, 2.4, 0.3, 0.1), s > 0 ? '#ff7a4d' : '#2fb8b0', [x, 3.3, z], 1, null, { low: s > 0 ? '#b8432a' : '#1c7a78' }).add(D.box, '#fff6e2', [x, 2.6, z + 0.17], [1.1, 0.36, 0.06]); for (const e of [-0.42, 0.42]) B.add(D.ball, '#ffffff', [x + e, 3.75, z + 0.16], [0.3, 0.3, 0.12]).add(D.dot, '#1d1b3a', [x + e, 3.72, z + 0.27], [0.13, 0.13, 0.06]).add(D.box, '#1d1b3a', [x + e * 0.5, 2.6, z + 0.2], [0.05, 0.36, 0.05]); B.add(D.box, '#1d1b3a', [x, 3.2, z + 0.17], [0.34, 0.16, 0.06]); }
    B.add(cbox(tw * 2 + 3.4, 1.5, 2.6, 0.16), '#b8b3a4', [0, 6.6, zt], 1, null, { low: '#79786f', jit: 0.04 }).add(cbox(tw * 1.3, 1.2, 2.2, 0.16), '#a7a296', [0, 7.9, zt], 1, null, { low: '#79786f' }); for (let i = -5; i <= 5; i++) B.add(D.box, i % 2 ? '#ffcf4a' : '#ff7a4d', [i * 1.62, 6.6, zt + 1.34], [0.86, 0.62, 0.1], [0, 0, i % 2 ? 0.785 : 0]);
    for (let i = 0; i < 15; i++) { const x = -tw - 1 + i * (tw * 2 + 2) / 14; F.add(D.rock, PAL.mata[i % 2], [x, 7.4 + (i % 3) * 0.3, zt + 0.9], [0.95, 0.5, 0.8], [i, 0, 0], { low: PAL.copaBaja }); if (i % 2) F.add(tube([[x, 7.2, zt + 1.5], [x + 0.1, 6, zt + 1.6], [x - 0.1, 4.7 + (i % 4) * 0.3, zt + 1.5]], 0.09, 6, 4), PAL.hoja[i % 3]); }
    d.isla(0, -34, 14, 1).isla(-15.5, -9, 6.2, 1).isla(15.5, -9, 6.2, 1).isla(-13.5, 6.5, 2.7, 1).isla(13.5, 6.5, 2.7, 1);
    d.selva(-15.8, -9.4, 4.4, 4.2, 9, { evita: (x) => x > -11.2 }).selva(15.8, -9.4, 4.4, 4.2, 9, { evita: (x) => x < 11.2 }).selva(-9.5, -33, 5, 4, 7).selva(9.5, -33, 5, 4, 7).penon(0, -40, 17, 13, 9, 0.1, 21); d.totem(-11.6, -6.2, 0.5, 1.05).totem(11.6, -6.2, -0.5, 1.05, 0, ['#2fb8b0', '#ff7a4d', '#ffd23f']); d.palmera(-13.8, 6, 3.8, 0.8, 0.5).palmera(13.9, 6, 3.6, 0.9, 2.4).mata(-12.6, 7.4, 0.8, 0, 2).mata(12.7, 7.3, 0.8, 0, 2).roca(-14.6, 7.6, 0.8).roca(14.7, 7.6, 0.8);
    for (const s of [-1, 1]) for (const z of [-7.5, -14, -20]) d.antorcha(s * (W + 0.25), z, 1.9); d.horizonte(-46, 1, -0.4); d.mete(world, clock); }
  world.add(motes(clock, { n: 26, box: [-8, 8, 0.4, 5, -14, 4], vel: [0.25, -0.1, 0.1], cols: ['#d8ff9a', '#fff1c9', '#9be05c'], leaf: true, glow: false, alpha: 0.9 }));

  // ---------- Los muros ----------
  const carril = paint(64, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,.85)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(29,27,58,.55)'; c.lineWidth = 7; c.lineCap = 'round'; for (const y of [54, 104, 154]) { c.globalAlpha = 1 - y / 220; c.beginPath(); c.moveTo(16, y); c.lineTo(32, y - 16); c.lineTo(48, y); c.stroke(); } });
  const PLANO = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5); PLANO.userData.keep = true;
  const mCar = ['#2fe07c', '#ffd23f'].map((c) => { const m = lisa(c, 0.8); m.map = carril; m.userData.keep = true; return m; });
  // Un muro: troncos en fila menos donde hay hueco, el marco de cada hueco, cuerdas, una cara y algo de selva por arriba
  function monta(hs, k) {
    const B = bag({ ...SOL, seed: 30 + k }), tono = TONOS[k % 4], g = new THREE.Group(), en = (x) => hs.find((q) => Math.abs(x - q.x) < q.w / 2), W = NT * U;
    for (let i = 0; i < NT; i++) { const x = (i - (NT - 1) / 2) * U, h = en(x), c = tono[(i * 5 + k) % 3], al = ALTO + ((i * 7 + k * 3) % 5) * 0.075, y0 = h && !h.bajo ? PUERTA : 0, y1 = h?.bajo ? BAJO : al; B.add(LD.cyl, c, [x, (y0 + y1) / 2, 0], [U * 0.52, y1 - y0, GRUESO * 0.92], null, { low: '#6d4a2c', lk: 0.5 }); if (!h?.bajo) B.add(LD.cone, '#e9c48c', [x, al + 0.17, 0], [U * 0.52, 0.36, GRUESO * 0.92]); }
    for (const h of hs) { const c = h.bajo ? '#ffd23f' : '#2fcf76', l = h.bajo ? '#c78a12' : '#13804a', al = h.bajo ? ALTO + 0.1 : PUERTA; for (const s of [-1, 1]) B.add(cbox(0.17, al, GRUESO * 2 + 0.2, 0.04), c, [h.x + s * (h.w / 2 + 0.03), al / 2, 0], 1, null, { low: l }); B.add(cbox(h.w + 0.24, 0.17, GRUESO * 2 + 0.2, 0.04), c, [h.x, h.bajo ? BAJO : PUERTA + 0.05, 0], 1, null, { low: l }); }
    // Tramos macizos: cuerdas y, en el más ancho, la cara
    const bordes = [-W / 2, ...hs.slice().sort((a, b) => a.x - b.x).flatMap((h) => [h.x - h.w / 2 - 0.1, h.x + h.w / 2 + 0.1]), W / 2], tr = []; for (let i = 0; i < bordes.length; i += 2) tr.push([bordes[i], bordes[i + 1]]);
    for (const [a, b] of tr) for (const y of [0.42, 1.62]) B.add(D.box, '#f0dcae', [(a + b) / 2, y, 0], [b - a, 0.11, GRUESO * 2 + 0.06], null, { low: '#b8955a' });
    const [a, b] = tr.slice().sort((p, q) => q[1] - q[0] - (p[1] - p[0]))[0], cx = clamp((a + b) / 2, -HX + 1, HX - 1), z = GRUESO + 0.1, cc = CARAS[k % 4];
    if (b - a > 1.7) { B.add(cbox(1.25, 1.35, 0.26, 0.12), cc, [cx, 1.06, z], 1, null, { low: '#7a3a3a' }).add(D.box, '#fff6e2', [cx, 0.68, z + 0.14], [0.76, 0.24, 0.05]).add(D.box, '#1d1b3a', [cx, 1.02, z + 0.14], [0.2, 0.12, 0.06]); for (const s of [-0.29, 0.29]) B.add(D.ball, '#ffffff', [cx + s, 1.32, z + 0.13], [0.21, 0.21, 0.09]).add(D.dot, '#1d1b3a', [cx + s, 1.29, z + 0.21], [0.09, 0.09, 0.05]).add(D.box, '#1d1b3a', [cx + s * 0.45, 0.68, z + 0.17], [0.04, 0.24, 0.04]).add(D.box, '#1d1b3a', [cx + s, 1.58, z + 0.12], [0.34, 0.08, 0.06], [0, 0, s > 0 ? 0.35 : -0.35]).add(LD.cone, '#ffcf4a', [cx + s * 1.5, 1.86, z], [0.12, 0.4, 0.1], [0, 0, s > 0 ? -0.4 : 0.4]); }
    for (let i = 0; i < 7; i++) { const x = -W / 2 + 0.7 + ((i * 2.05 + k * 0.7) % (W - 1.4)); if (!en(x)?.bajo) B.add(D.rock, PAL.mata[(i + k) % 2], [x, ALTO + 0.22, 0.05], [0.44, 0.26, 0.36], [i, k, 0], { low: PAL.copaBaja }); }
    for (const s of [-1, 1]) B.add(D.cyl, PAL.madera[1], [s * (W / 2 + 0.16), 0.4, 0], [0.42, 0.26, 0.42], [0, 0, Math.PI / 2], { low: PAL.maderaBaja }).add(D.cyl, '#ffd23f', [s * (W / 2 + 0.31), 0.4, 0], [0.13, 0.06, 0.13], [0, 0, Math.PI / 2]);
    g.add(suelta(B.mesh({ ink: 0.0036 }))); for (const h of hs) { const m = new THREE.Mesh(PLANO, mCar[h.bajo ? 1 : 0]); m.position.set(h.x, 0.03, GRUESO + 0.12); m.scale.set(h.w - 0.1, 1, 4.6); m.renderOrder = 2; g.add(m); } return g;
  }
  let muros = [], num = 0, sitio = 0;
  // Qué huecos trae el muro que toca: al principio, sitio de sobra; luego menos huecos, más justos y más tramos de saltar
  function huecos(t) {
    const V = Math.max(2, rig.filter((r) => r.alive).length), q = clamp(t / 42, 0, 1), n = q < 0.22 ? (V > 2 ? 3 : 2) : q < 0.62 ? 2 : num % 3 === 2 ? 1 : 2, L = HX - (BR ? 1.55 : 0.1), out = []; let salta = num < 2 ? 0 : 1;
    for (let i = 0; i < n; i++) {
      const k = q < 0.22 ? (i === 2 ? 2 : 3) : n === 1 ? (V > 2 ? 4 : 3) : Math.random() < 0.55 - q * 0.3 ? 3 : 2, w = k * U, bajo = salta && Math.random() < 0.42; if (bajo && n < 3) salta = 0;
      // Repartidos por la pasarela y a un sitio al que dé tiempo a llegar desde donde estaba el anterior
      const a = -L + (i / n) * L * 2, b = a + (L * 2) / n; let x = rand(a + w / 2 + 0.2, b - w / 2 - 0.2); if (n === 1) x = clamp(sitio + rand(-3.6, 3.6), -L + w / 2 + 0.2, L - w / 2 - 0.2);
      const off = k % 2 ? 0.5 : 0, c = Math.round(x / U - off) + off; out.push({ x: c * U, w, bajo: bajo ? 1 : 0 });
    }
    sitio = out[Math.floor(Math.random() * n)].x; return out;
  }
  function nace(z, t) { const hs = huecos(t), g = monta(hs, num); world.add(g); muros.push({ n: num++, z, hs, g, dx: 0, fase: rand(0, 6), doble: false }); }
  const quita = (m) => { stage.free(m.g); };
  const baila = (m) => (BR ? Math.sin(m.z * 0.34 + m.fase) * 1.5 * clamp((m.z - SALE) / 6, 0, 1) : 0);

  const rig = figuras(stage, info, world, 0.8), byPid = new Map(rig.map((r) => [r.p.id, r])), N = rig.length; flotadores(rig); let finT = 0, ultimo = 0;
  camara(stage, 1.62, 7.9, 12.2, [0, 0.35, -2.75], 1, 1.8);
  const vivos = () => rig.filter((r) => r.alive), jugando = (r) => r.alive && !(r.agua > 0);
  const J = {
    id: 'muro', world, rig, T: TOPE, clock, ms: 90, titulo: BR ? '¡Muros bailones!' : 'El muro de la selva', sub: 'Métete en un hueco antes de que te tire', ayuda: 'Hueco verde: pasa andando · Hueco amarillo: salta · Si te empuja, corre de lado', ya: '¡Que viene!',
    prepara() {
      muros.forEach(quita); muros = []; num = 0; finT = 0; sitio = 0; nace(-14.5, 0); nace(-14.5 - hueco(0), 0);
      rig.forEach((r, i) => { Object.assign(r, { x: (i - (N - 1) / 2) * 1.9, z: 0.4, y: 0, vx: 0, vz: 0, vy: 0, ix: 0, iz: 0, want: -1, alive: true, vid: VIDAS, agua: 0, inv: 0, emp: 0, vue: 0, fin: 0, mira: Math.PI, piso: 0, bw: -1, bh: null, bt: 0, zb: rand(-1.4, 0.7), pas: -1, sus: 0 }); r.flo.visible = false; r.a.visible = true; r.a.rotation.set(0, Math.PI, 0); parpadea(r, false); });
    },
    marca: () => info.teams.map((q) => pips(byPid.get(q.ids[0]).vid, VIDAS)), lider: () => [], reloj: () => `Muro ${Math.max(1, ultimo + 1)}`, acaba: () => finT > 0 && J.E.t() > finT, rec: (r) => (r.alive ? ultimo : r.mu), valor: (id) => { const r = byPid.get(id); return r.alive ? 1000 + r.vid * 100 : r.fin; },
    vivo: () => ({ ju: rig.map((r) => [r.p.id, r.vid, !r.alive ? 3 : r.agua > 0 ? 2 : r.emp > 0 ? 1 : 0]) }),
    final: (rank) => (rank.pos && rank.pos[1] === 1 ? { big: '¡Empate!', sub: 'Al agua a la vez' } : { big: `¡${info.teams[rank[0]].nm} gana!`, sub: `Ha aguantado ${Math.max(1, ultimo)} muros` }), sim, pinta, quita: () => muros.forEach(quita),
  };
  info.input = (pid, mi) => { const r = byPid.get(pid); if (r && !r.p.bot && mi?.k === 'mu') leeMando(r, mi); }; info.onSeat = (pid) => { const r = byPid.get(pid); if (r) { r.ix = r.iz = 0; r.jn = null; } };

  // ---------- Bots ----------
  function piensa(r, dt, v) {
    const L = lv(r.p), w = muros.find((m) => m.z < r.z + GRUESO + RAD); if (!w) { r.ix = r.iz = 0; return; }
    if (r.bw !== w.n) { r.bw = w.n; r.bh = null; r.bt = [0.55, 0.26, 0.06][L] * rand(0.6, 1.5); r.zb = [rand(-2.2, 0.8), rand(-2.8, -0.9), rand(-3, -2)][L]; }
    r.bt -= dt; const sig = muros[muros.indexOf(w) + 1], cx = (h) => h.x + w.dx, d = r.z - w.z - GRUESO - RAD, elige = (ruido) => { let m = null, c = 1e9; for (const h of w.hs) { const a = Math.abs(r.x - cx(h)), o = rig.filter((q) => q !== r && jugando(q) && Math.abs(q.x - cx(h)) < Math.min(a, h.w / 2 + 0.3)).length, k = a + o * (h.w < 1.2 ? 3.2 : h.w < 1.8 ? 1.3 : 0.5) + h.bajo * [1.3, 0.6, 0.2][L] + (sig ? Math.min(...sig.hs.map((e) => Math.abs(cx(h) - e.x - sig.dx))) * [0, 0.25, 0.5][L] : 0) + rand(0, ruido); if (k < c) { c = k; m = h; } } return m; };
    if (r.bt <= 0) { r.bh = r.emp > 0 ? elige(0.1) : elige([2.6, 1.2, 0.4][L]); r.be = gauss() * [0.28, 0.15, 0.06][L] * (r.emp > 0 ? 0.3 : 1); r.bj = [rand(-0.09, 0.2), rand(-0.02, 0.14), rand(0.02, 0.1)][L]; r.bt = r.emp > 0 ? 0.3 : [1.5, 0.75, 0.4][L] * rand(0.8, 1.3); }
    if (!r.bh) { r.ix *= 0.9; r.iz *= 0.9; return; }
    const dx = cx(r.bh) + r.be + (BR ? (baila(w) - w.dx) * 2 : 0) - r.x; r.ix = clamp(dx * 3, -1, 1); r.iz = clamp((r.zb - r.z) * 1.6, -0.9, 0.9);
    if (r.bh.bajo && Math.abs(dx) < r.bh.w / 2 + 0.1 && d < v * (0.15 + r.bj) && r.y <= r.piso + 0.02) r.want = performance.now();
  }
  // ---------- Lo que pasa ----------
  function cae(r, t) {
    if (!info.dedo) r.vid--; r.emp = 0; alAgua(r, clamp(r.x * 1.12, -HX, HX), Z1 + rand(1.15, 1.6), r.y); sfx.kbonk(); tone(620, 0.34, 'triangle', 0.13, 0, 170); let3.pon(r.vid > 0 ? '¡Al agua!' : '¡Fuera!', r.x, 2.1, Z1 - 0.4, r.vid > 0 ? '#ffffff' : '#ff8fa8');
    if (r.vid > 0) r.vue = 2.3; else { r.alive = false; r.mu = ultimo; r.fin = Math.round(t * 5) / 5; if (vivos().length < 2 && !finT) finT = t + 1.5; } J.envia?.(true);
  }
  function vuelve(r) { let m = 0, c = -1; for (let k = -3; k <= 3; k++) { const x = k * 1.4, e = Math.min(...rig.filter((q) => q !== r && jugando(q)).map((q) => Math.abs(q.x - x)), 9); if (e > c) { c = e; m = x; } } Object.assign(r, { agua: 0, x: m, z: -0.6, y: 5.4, vy: 0, vx: 0, vz: 0, inv: 2.2, bw: -1, bh: null, mira: Math.PI }); r.flo.visible = false; r.a.rotation.set(0, Math.PI, 0); r.sh.visible = true; sfx.whoosh?.(); J.envia?.(true); }
  function sim(dt, t) {
    const v = deprisa(t); let el = muros[muros.length - 1];
    if (el.z - SALE > el.sep || el.z > SALE + hueco(t)) nace(SALE, t);
    for (const m of muros) { m.z += v * dt; m.dx = baila(m); if (m.z > Z1 + 0.6 && m.n >= ultimo) ultimo = m.n + 1; } if (muros[0].z > Z1 + 4.6) quita(muros.shift());
    for (const r of rig) {
      if (r.agua > 0) { if (r.alive && (r.vue -= dt) <= 0 && r.agua >= 1) vuelve(r); continue; } if (!r.alive) continue;
      if (r.p.bot) piensa(r, dt, v); r.inv = Math.max(0, r.inv - dt); r.emp = Math.max(0, r.emp - dt); const h = Math.hypot(r.ix, r.iz), k = h > 1 ? VEL / h : VEL, ac = 1 - Math.exp(-dt * 11); r.vx += (r.ix * k - r.vx) * ac; r.vz += (r.iz * k - r.vz) * ac;
      if (r.want > 0 && performance.now() - r.want < 170 && r.y <= r.piso + 0.02 && r.vy <= 0) { r.want = -1; r.vy = SALTO; tone(420, 0.12, 'triangle', 0.13, 0, 720); }
      r.vy -= GRA * dt; r.y += r.vy * dt; r.x = clamp(r.x + r.vx * dt, -HX, HX); r.z = Math.max(Z0, r.z + r.vz * dt); r.piso = 0;
      for (const m of muros) {
        const d = r.z - m.z; if (Math.abs(d) > GRUESO + RAD) continue; if (r.inv > 0) { r.inv = Math.max(r.inv, 0.06); continue; }
        const q = m.hs.find((e) => Math.abs(r.x - e.x - m.dx) < e.w / 2 - RAD * 0.45 && (!e.bajo || r.y > BAJO - 0.14)); if (q) { const c = q.x + m.dx, l = q.w / 2 - RAD; r.x += (clamp(r.x, c - l, c + l) - r.x) * Math.min(1, dt * 16); if (q.bajo) r.piso = BAJO; if (r.pas !== m.n) { r.pas = m.n; if (!r.p.bot) sfx.tick?.(); } continue; }
        if (d < 0) { r.z = m.z - GRUESO - RAD; continue; }
        // Lo empuja; si roza el marco de un hueco, resbala hacia dentro
        r.z = m.z + GRUESO + RAD; if (r.emp <= 0) { splat(r.x, 0.9, r.z - 0.3, '#e9c48c', 7, 0.7); hiss(0.1, 0.14, 'lowpass', 700, 0, 260); tone(130, 0.12, 'square', 0.1, 0, 90); if (r.sus !== m.n) { r.sus = m.n; J.envia?.(true); } } r.emp = 0.25;
        const c = m.hs.map((e) => e.x + m.dx - r.x).find((e, i) => Math.abs(e) < m.hs[i].w / 2 + 0.24); if (c !== undefined) r.x += Math.sign(c) * Math.min(Math.abs(c), 2.3 * dt);
      }
      if (r.y <= r.piso) { r.y = r.piso; r.vy = 0; } if (r.z > Z1 + 0.16) cae(r, t);
    }
    separa(rig.filter((r) => jugando(r) && r.inv <= 0), 0.42);
  }
  // ---------- Dibujo ----------
  function pinta(dt, t) {
    let3.pinta(dt); const fin = J.E.ph === 'end';
    for (const m of muros) { const s = clamp((m.z - SALE) / 2.6, 0, 1), b = Math.max(0, m.z - Z1 - 0.55); m.g.position.set(m.dx, lerp(-2.9, 0, s * (2 - s)) - b * b * 0.55 - b * 0.35 + (J.E.go ? Math.abs(Math.sin(m.z * 2.4)) * 0.035 : 0), m.z); m.g.rotation.x = Math.min(0.9, b * 0.24); m.g.visible = s > 0.02; const l = Math.min(4.6, Z1 + 0.32 - m.z - GRUESO - 0.12); for (let i = 1; i < m.g.children.length; i++) { m.g.children[i].visible = l > 0.05 && s >= 1; m.g.children[i].scale.z = Math.max(0.05, l); } }
    for (const r of rig) {
      const u = r.u, v = Math.hypot(r.vx, r.vz); animateAnimal(r.a, t, 0, r.gana ? 2 : 0, 0); if (r.agua > 0) { nadando(r, t, dt, splat, -0.95, 2.2); continue; } if (!r.alive) continue;
      r.star.visible = false; r.a.position.set(r.x, r.y, r.z); r.sh.visible = true; r.sh.position.set(r.x, 0.035, r.z); r.sh.material.opacity = 0.3; if (v > 0.4 && r.emp <= 0) r.mira = Math.atan2(r.vx, r.vz); else if (v <= 0.4) r.mira = fin || r.gana ? 0 : giro(r.mira, Math.PI * 0.86, dt * 4); r.a.rotation.set(r.emp > 0 ? 0.26 : r.y > 0.1 ? 0.16 : 0, giro(r.a.rotation.y, r.gana ? 0 : r.mira, dt * 12), 0);
      if (r.emp > 0) { u.arms[0].rotation.set(0, 0, -2.1 + Math.sin(t * 26) * 0.5); u.arms[1].rotation.set(0, 0, 2.1 + Math.cos(t * 26) * 0.5); } else if (r.y > r.piso + 0.06) { u.arms[0].rotation.set(-0.6, 0, -1.9); u.arms[1].rotation.set(-0.6, 0, 1.9); } else trot(r, u, dt, v, false); parpadea(r, r.inv > 0 && !fin, t);
    }
  }
  return partido(stage, info, J);
}

// ---------- Mando ----------
export function ctrl(c) {
  const { el, g, mine, lv } = c; css(); if (c.first) mandoCorre(c, 'mu', 'SALTA', 'Toca donde quieras y arrastra');
  if (!lv) return; const jug = lv.ph === 'go' || lv.ph === 'prac', y = (lv.ju || []).find((x) => x[0] === mine.id); if (!y) return; const [, vid, es] = y;
  if (es !== g.es) { if (es === 1) vibrate(70); if (es >= 2) vibrate([200, 60, 200]); g.es = es; } el.querySelector('#pqbt').classList.toggle('vac', es >= 2);
  estado(el, lv.ph === 'end' ? 'Mira la pantalla' : !jug ? '¡Que viene el muro!' : es === 3 ? '¡Fuera! Mira la pantalla' : es === 2 ? '¡Al agua! Te queda una vida' : es === 1 ? '¡Te empuja! Corre hacia el hueco' : vid === 1 ? 'Última vida: métete en un hueco' : 'Métete en un hueco', es ? 'mal' : vid === 1 && jug ? 's' : '');
}

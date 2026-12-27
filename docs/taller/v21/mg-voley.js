// Vóley coco (2 contra 2 o 1 contra 1): vóley playa. El coco se recibe solo si llegas debajo; con el botón, a la vez que lo tienes encima, se remata.
// Tres toques por equipo como mucho. Gana quien antes llegue a 5 puntos. Versión sorpresa «Coco caliente» (mg.vr = 1): explota si tarda en pasar la red.
import * as THREE from './vendor/three.module.min.js';
import { bag, palmTree, tube, paint, skin, crowd, FUR, motes, D } from './mg-mates.js';
import { animateAnimal, mesh } from './scene.js';
import { sfx, tone, hiss } from './sfx.js';
import { rand, clamp, lerp, vibrate } from './mgkit.js';
import { css, splats, trot, giro, mandoCorre, estado } from './mgequipo.js';
import { SOL, lisa, isla, cielo, pintaArena, cosas, figuras, nivel, leeMando, partido, camara, letreros } from './mgisla.js';
import { decorado, cieloCoco, gaviotas, LUZ, PAL } from './decor.js';
import { performance } from './reloj.js';

const HX = 7, HZ = 3.3, RED = 2.15, GR = 10.5, VEL = 4.9, PUNTOS = 5, TOPE = 100, RAD = 0.42, ALC = 1.12, MECHA = 6.5;   // medio campo, red, gravedad del coco, velocidad, puntos para ganar, tiempo, radio del coco, alcance y mecha

export async function play(stage, info) {
  css();
  const { pl, mg } = info, S = stage.scene, HOT = mg.vr === 1, lv = nivel(info), world = new THREE.Group(), clock = { value: 0 }, splat = splats(stage), let3 = letreros(stage, world);
  S.background = new THREE.Color('#9fe3ff'); S.add(world); isla(world, clock, 14.4, 9.6, 4.6); cieloCoco(world, 'dia', { y: 13 }); const hop = { value: 0.15 };
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(21, 11.2).rotateX(-Math.PI / 2), skin(paint(1536, 820, (c, w, h) => { pintaArena(c, w, h, '#ffe2a0', 9); const px = (x) => ((x + 10.5) / 21) * w, pz = (z) => ((z + 5.6) / 11.2) * h; c.fillStyle = 'rgba(255,214,140,.75)'; c.fillRect(px(-HX), pz(-HZ), px(HX) - px(-HX), pz(HZ) - pz(-HZ)); info.teams.slice(0, 2).forEach((t, i) => { c.fillStyle = t.col; c.globalAlpha = 0.16; c.fillRect(px(i ? 0 : -HX), pz(-HZ), px(HX) - px(0), pz(HZ) - pz(-HZ)); c.globalAlpha = 1; c.strokeStyle = t.col; c.lineWidth = 13; c.strokeRect(px(i ? 0.08 : -HX), pz(-HZ), px(HX) - px(0.08), pz(HZ) - pz(-HZ)); }); c.strokeStyle = 'rgba(180,120,60,.4)'; c.lineWidth = 5; for (let i = 0; i < 40; i++) { const x = px(rand(-6.5, 6.5)), y = pz(rand(-3, 3)); c.beginPath(); c.arc(x, y, 7, 0.2, 2.6); c.stroke(); } }))); m.position.y = 0.005; world.add(m); }
  // ---------- El estadio de la playa: grada, chiringuito, torre del socorrista, focos de bambú y la selva detrás ----------
  { const d = decorado(LUZ.dia, 3), { B } = d; d.horizonte(-36, 0.95, -0.4);
    for (const [x, z, a, b] of [[-10.6, -7.4, 4, 2.4], [10.6, -7.4, 4, 2.4], [0, -9.2, 7, 1.7], [-12, 1, 2, 3.4], [12, 1, 2, 3.4]]) d.prado(x, z, a, b);
    d.grada(0, -5.2, 0, 10.6, 3); d.chiringuito(-9.4, -6.2, 0.42).torre(9.6, -6.4); for (const s of [-1, 1]) { d.palmera(s * 7, -8.6, 4.8, 0.9, s > 0 ? 0.6 : 2.5, 1.15).palmera(s * 12.6, -6.6, 5, 1.1, s > 0 ? 0.3 : 2.8, 1.2).palmera(s * 12, 1.4, 4, 1, s > 0 ? 0.3 : 2.8, 1.05).arbol(s * 4.2, -9, 1.1, 0, s > 0 ? 1 : 0).arbol(s * 10.6, -8.8, 1.15, 0, 0).mata(s * 6.4, -7, 0.9, 0, 2).mata(s * 11.2, -3.2, 1, 0, 3).mata(s * 11.6, 3.4, 0.8, 0, 1).roca(s * 11.2, -0.8, 0.9).flores(s * 11.6, 2.4, 0.9, 7).surf(s * 7.6, -6, s > 0 ? '#3fd0c8' : '#ffd23f', s > 0 ? '#ffffff' : '#ff4d6d').surf(s * 6.9, -6.3, s > 0 ? '#ff7fa8' : '#3f9bff', '#ffffff', -0.08).sombrilla(s * 9.2, 3.6, s > 0 ? '#22b8c4' : '#ff4d6d').toalla(s * 9.2, 5, 0.3 * s, s > 0 ? '#ff9a3d' : '#3fa9ff'); }
    d.arbol(0, -9.6, 1.2, 0, 2).banderines([-6.2, 3.7, -5], [6.2, 3.7, -5], 0.75, 20); for (const s of [-1, 1]) d.mastil(s * 6.2, -5, 3.8); d.cubo(-6.4, 5.2).castillo(6.4, 5.4, 0.8).pelota(-4.6, 5.4, 0.36).estrella(3.6, 5.2).conchas(0, 5.4, 3, 9).coco(-8.9, 0.2, -3.4).coco(8.6, 0.2, -3.7);
    // Postes, red y cinta
    for (const z of [-HZ - 0.45, HZ + 0.45]) { B.add(D.pole, '#ffffff', [0, 1.2, z], [0.11, 2.5, 0.11]).add(D.cyl, '#ff5f6e', [0, 0.5, z], [0.22, 1, 0.22]).add(D.ball, '#ffd23f', [0, 2.5, z], 0.17); d.sombra(0, z, 0.5); } B.add(D.box, '#ffffff', [0, RED, 0], [0.07, 0.16, HZ * 2 + 0.9]).add(D.box, '#ff5f6e', [0, 0.95, 0], [0.05, 0.1, HZ * 2 + 0.9]); d.mete(world, clock, { hop });
    const red = new THREE.Mesh(new THREE.PlaneGeometry(HZ * 2 + 0.9, RED - 0.95).rotateY(Math.PI / 2), skin(paint(512, 96, (c, w, h) => { c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 5; for (let x = 0; x <= w; x += 23) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 0; y <= h; y += 23) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } }), { transparent: true, side: THREE.DoubleSide, depthWrite: false })); red.position.set(0, (RED + 0.95) / 2, 0); world.add(red); }
  gaviotas(world, clock, 7.6, -24);
  world.add(motes(clock, { n: 16, box: [-9, 9, 0.6, 5, -5, 5], vel: [0.2, 0.05, 0], cols: ['#ffffff', '#fff1c9'], alpha: 0.7 }));
  // ---------- El coco de vóley ----------
  const bo = new THREE.Group(); { const B = bag(SOL); for (let i = 0; i < 6; i++) B.add(new THREE.SphereGeometry(RAD, 4, 12, (i / 6) * Math.PI * 2, Math.PI / 3), ['#a8683c', '#ffe9c0'][i % 2], [0, 0, 0], 1, null, { low: ['#6b3f22', '#e0b878'][i % 2] }); for (const [a, b] of [[-0.13, 0.06], [0.13, 0.06], [0, -0.13]]) B.add(D.dot, '#4a2c18', [a, b, RAD * 0.95], 0.07); bo.add(B.mesh({ ink: 0.004 })); } const brasa = mesh(D.ball, lisa('#ff3a1a', 0.5), [0, 0, 0], RAD * 1.06); brasa.visible = false; bo.add(brasa); world.add(bo);
  const som = new THREE.Mesh(new THREE.CircleGeometry(0.46, 24).rotateX(-Math.PI / 2), lisa('#3a2a20', 0.38)), dia = new THREE.Group(), dM = lisa('#ffffff', 0.9); dia.add(new THREE.Mesh(new THREE.RingGeometry(0.62, 0.78, 30).rotateX(-Math.PI / 2), dM)); for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.34).rotateX(-Math.PI / 2), dM); m.position.set(Math.cos(i * 1.571) * 0.7, 0, Math.sin(i * 1.571) * 0.7); m.rotation.y = -i * 1.571 + 1.571; dia.add(m); } som.position.y = 0.04; dia.position.y = 0.035; world.add(som, dia);
  const rig = figuras(stage, info, world, 0.86), byPid = new Map(rig.map((r) => [r.p.id, r])); rig.forEach((r) => { r.s = r.ti ? 1 : -1; r.k = info.teams[r.ti].ids.indexOf(r.p.id); r.so = info.teams[r.ti].ids.length === 1; });
  const pt = [0, 0], b = { x: 0, y: 6, z: 0, vx: 0, vy: 0, vz: 0, on: false, eq: 0, n: 0, ult: null, tx: 0, tz: 0, tt: 0, rem: false, he: 0, rally: 0 }; let saca = 0, esp = 1, finT = 0, ultG = -1, est = [], calor = 0;
  camara(stage, 1.72, 7.1, 12.7, [0, 1.35, -0.5], 1, 1.9);
  const J = {
    id: 'voley', world, rig, T: TOPE, clock, ms: 80, titulo: HOT ? '¡Coco caliente!' : 'Vóley coco', sub: `Gana quien llegue antes a ${PUNTOS} puntos`, ayuda: 'Ponte debajo del coco para recibirlo · GOLPEA cuando lo tengas encima para rematar', ya: '¡A jugar!',
    prepara() { pt[0] = pt[1] = 0; b.on = false; saca = Math.random() < 0.5 ? 0 : 1; esp = 0.9; finT = 0; est = []; coloca(true); },
    marca: () => pt.map((n) => String(n)), lider: () => (pt[0] === pt[1] ? [] : [pt[0] > pt[1] ? 0 : 1]), acaba: () => finT > 0 && J.E.t() > finT, valor: (id) => pt[info.team.get(id)],
    vivo: () => ({ vo: pt, mi: b.on ? (b.x < 0 ? 0 : 1) : -1, ce: rig.map((r) => [r.p.id, b.on && puede(r) ? 1 : 0, r.rem > 0 ? 1 : 0]), g: J.id, ho: HOT && b.on ? Math.round(clamp(1 - b.he / MECHA, 0, 1) * 100) : 0 }),
    final: (rank) => (rank.pos?.[1] === 1 ? { big: '¡Empate!', sub: `${pt[0]} a ${pt[1]}` } : { big: info.teams[rank[0]].ids.length > 1 ? `¡Gana el ${info.teams[rank[0]].nm.toLowerCase()}!` : `¡${info.teams[rank[0]].nm} gana!`, sub: `${Math.max(...pt)} a ${Math.min(...pt)}` }), sim, pinta,
  };
  info.input = (pid, mi) => { const r = byPid.get(pid); if (r && !r.p.bot && mi?.k === 'vo') leeMando(r, mi); };
  info.onSeat = (pid) => { const r = byPid.get(pid); if (r) { r.ix = r.iz = 0; r.jn = null; } };
  const sitio = (r) => [r.s * (r.so ? 3.6 : r.k ? 5 : 2.4), r.so ? 0 : r.k ? 1.3 : -1.3];
  function coloca(ya) { for (const r of rig) { const [x, z] = sitio(r); if (ya) Object.assign(r, { x, z, y: 0, vx: 0, vz: 0, vy: 0, want: -1, rem: 0, toc: 0, cel: 0, nt: 0, wd: [0, 0], dec: null, cae: 0 }); r.a.rotation.set(0, -r.s * Math.PI / 2, 0); } }
  const puede = (r) => (b.x < 0 ? 0 : 1) === r.ti && Math.hypot(b.x - r.x, b.z - r.z) < ALC + 0.35 && b.y < 3.4 && b.y > 0.5 && b.ult !== r.p.id;
  // Lanza el coco desde donde está hasta (x, z) subiendo hasta «alto»
  function lanza(x, z, alto) { const h = Math.max(alto, b.y + 0.35); b.vy = Math.sqrt(2 * GR * (h - b.y)); const T = b.vy / GR + Math.sqrt((2 * (h - RAD)) / GR); b.vx = (x - b.x) / T; b.vz = (z - b.z) / T; b.tx = x; b.tz = z; b.tt = T; b.rem = false; b.g = GR; }
  // Remate: baja recto en T segundos, pero siempre por encima de la red
  function remata(x, z, T) { for (;;) { const vx = (x - b.x) / T, vy = (RAD - b.y + 0.5 * GR * T * T) / T, tr = -b.x / vx, yr = b.y + vy * tr - 0.5 * GR * tr * tr; if (yr > RED + RAD * 0.55 || T > 2) { b.vx = vx; b.vy = vy; b.vz = (z - b.z) / T; break; } T += 0.05; } b.tx = x; b.tz = z; b.tt = T; b.rem = true; b.g = GR; }
  function toca(r, golpe) {
    const o = r.ti ? -1 : 1, comp = rig.find((q) => q !== r && q.ti === r.ti), rap = Math.min(1, b.rally * 0.08); if (b.eq !== r.ti) { b.eq = r.ti; b.n = 0; b.he = 0; } b.n++; b.ult = r.so ? null : r.p.id; b.rally++; r.toc = 0.32;
    const riv = rig.filter((q) => q.ti !== r.ti);
    if (golpe) { // Hacia donde apunta el joystick; sin apuntar, al hueco
      const ap = Math.hypot(r.ix, r.iz) > 0.35, q = [[2, -2.4], [2, 2.4], [5.6, -2.4], [5.6, 2.4], [4, 0]].map(([x, z]) => ({ x, z, d: Math.min(...riv.map((w) => Math.hypot(w.x - o * x, w.z - z))) + rand(0, r.p.bot ? [4, 2, 0.6][lv(r.p)] : 1.2) })).sort((a, c) => c.d - a.d)[0]; let x = o * q.x, z = q.z; if (ap && !r.p.bot) { x = o * clamp(3.8 + r.ix * o * 2.4, 1.5, HX - 0.7); z = clamp(r.iz * (HZ - 0.55), -HZ + 0.5, HZ - 0.5); }
      const alto = b.y > 2.3; remata(x, z, (alto ? 0.72 : 0.95) - rap * 0.2); r.rem = 0.45; b.fuerte = alto; sfx.punch(); hiss(0.18, 0.2); splat(b.x, b.y, b.z, '#ffffff', 9); splat(b.x, b.y, b.z, '#ffd23f', 7); if (alto) let3.pon('¡REMATE!', b.x, b.y + 0.7, b.z, '#ffd23f'); tone(180, 0.12, 'square', 0.16, 0, 90);
    } else if (r.so ? b.n >= 3 : b.n >= 3) lanza(o * rand(2.2, 5.6), rand(-2.3, 2.3), 4.3);
    else { if (r.so) lanza(-o * rand(1.4, 2.4), clamp(r.z + rand(-0.9, 0.9), -2.6, 2.6), 4.1); else lanza(-o * (b.n === 1 ? rand(1.2, 2.2) : rand(1, 1.8)), clamp(lerp(comp.z, 0, 0.35) + rand(-0.5, 0.5), -2.7, 2.7), b.n === 1 ? 4.4 : 4); sfx.kbonk(); tone(320 + b.n * 90, 0.09, 'triangle', 0.16); splat(b.x, b.y, b.z, '#fff1c9', 5, 0.6); }
    b.dec = null; for (const q of rig) q.dec = null; J.envia?.(true);
  }
  function punto(ti, txt) { b.on = false; saca = 1 - ti; if (!J.E.prac) pt[ti]++; esp = 1.75; hop.value = 1; est = rig.filter((r) => r.ti === ti); stage.big(txt, 'pop'); J.cartel = true; ultG = ti; sfx.good(); hiss(0.7, 0.12, 'bandpass', 900, 0, 1400); if (pt[ti] >= PUNTOS) finT = J.E.t() + 1.2; J.envia?.(true); }
  // ---------- Bots ----------
  function piensa(r, dt) {
    r.nt -= dt; const L = lv(r.p), mio = b.on && (b.tx < 0 ? 0 : 1) === r.ti, comp = rig.find((q) => q !== r && q.ti === r.ti); let [gx, gz] = sitio(r);
    if (mio && b.ult !== r.p.id && (!comp || b.ult === comp.p.id || Math.hypot(b.tx - r.x, b.tz - r.z) <= Math.hypot(b.tx - comp.x, b.tz - comp.z) + (comp.p.bot ? 0 : 0.6))) { if (!r.dec) { const er = [0.95, 0.5, 0.18][L] * (b.rem ? 1.35 : 0.55); r.dec = { x: b.tx + rand(-er, er), z: b.tz + rand(-er, er), re: Math.random() < [0.22, 0.42, 0.75][L] * (b.n ? 1 : 0.35), t: [0.46, 0.32, 0.16][L] * rand(0.7, 1.4) }; } r.dec.t -= dt; if (r.dec.t <= 0) { gx = r.dec.x; gz = r.dec.z; } else { gx = r.x; gz = r.z; } if (r.dec.re && puede(r) && b.vy < 0 && b.y < [2.3, 2.9, 3.3][L] && b.y > 1.4) { r.dec.re = false; r.want = performance.now(); } }
    const dx = gx - r.x, dz = gz - r.z, d = Math.hypot(dx, dz), v = d < 0.12 ? 0 : Math.min(1, d * 1.6); r.ix = d ? (dx / d) * v : 0; r.iz = d ? (dz / d) * v : 0;
  }
  // ---------- Física ----------
  function sim(dt, t) {
    hop.value += (0.12 - hop.value) * dt * 0.9; if (!b.on) { esp -= dt; if (esp < 0.7 && J.cartel) { stage.big(''); J.cartel = false; } if (esp <= 0 && !finT) { const s = saca ? 1 : -1; Object.assign(b, { x: s * 3.4, y: 7.6, z: rand(-1, 1), vx: 0, vy: 0, vz: 0, on: true, eq: saca, n: 0, ult: null, he: 0, rally: 0, rem: false, g: GR * 0.72 }); b.tx = b.x; b.tz = b.z; b.tt = 1.4; sfx.whoosh(); est = []; rig.forEach((r) => { r.dec = null; }); } }
    for (const r of rig) {
      for (const k of ['rem', 'toc', 'cel']) r[k] = Math.max(0, r[k] - dt); if (r.p.bot) piensa(r, dt); const h = Math.hypot(r.ix, r.iz), m = Math.min(1, h), ac = 1 - Math.exp(-dt * (r.y > 0 ? 3 : 12)); r.vx += ((h > 0.05 ? (r.ix / h) * m * VEL : 0) - r.vx) * ac; r.vz += ((h > 0.05 ? (r.iz / h) * m * VEL : 0) - r.vz) * ac; r.x += r.vx * dt; r.z += r.vz * dt;
      r.x = r.s < 0 ? clamp(r.x, -HX - 1.3, -0.5) : clamp(r.x, 0.5, HX + 1.3); r.z = clamp(r.z, -HZ - 0.8, HZ + 0.8); r.vy -= 19 * dt; r.y = Math.max(0, r.y + r.vy * dt); if (!r.y) r.vy = Math.max(0, r.vy);
      const w = r.want > 0 && performance.now() - r.want < 300; if (w && b.on && puede(r)) { r.want = -1; if (b.y > 1.5 && r.y === 0) { r.vy = 5.4; } toca(r, true); } else if (w && r.y === 0 && performance.now() - r.want < 60) { r.vy = 6; r.rem = 0.3; sfx.hop(); }
    }
    for (let i = 0; i < rig.length; i++) for (let j = i + 1; j < rig.length; j++) { const p = rig[i], q = rig[j]; if (p.ti !== q.ti) continue; const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || 0.1; if (d < 0.8) { const o = (0.8 - d) / 2 / d; p.x -= dx * o; p.z -= dz * o; q.x += dx * o; q.z += dz * o; } }
    if (!b.on) return; const x0 = b.x; b.vy -= (b.g || GR) * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.tt = Math.max(0, b.tt - dt);
    if (Math.sign(x0) !== Math.sign(b.x) && b.y < RED + RAD * 0.6 && b.y > 0.7) { b.x = x0; b.vx *= -0.25; b.tx = b.x + b.vx * 0.3; } if (HOT) { const lado = b.x < 0 ? 0 : 1; if (lado !== b.lado) { b.lado = lado; b.he = 0; } b.he += dt; calor = clamp(b.he / MECHA, 0, 1); if (b.he > MECHA) { sfx.crash(); for (const [c, n] of [['#ffd23f', 16], ['#ff7a2a', 16], ['#6b4226', 12]]) splat(b.x, b.y, b.z, c, n, 1.4); for (const r of rig) if (r.ti === lado && Math.hypot(r.x - b.x, r.z - b.z) < 2.6) r.vy = 6; punto(1 - lado, '¡BUUUM!'); return; } }
    // Recibir solo: basta con estar debajo cuando baja
    if (b.vy < 0 && b.y < 1.75 && b.y > 0.55) for (const r of rig) if (puede(r) && Math.hypot(b.x - r.x, b.z - r.z) < (b.rem ? 0.86 : ALC) && r.y < 0.5) { toca(r, false); return; }
    if (b.y <= RAD) { b.y = RAD; const den = Math.abs(b.x) <= HX + 0.25 && Math.abs(b.z) <= HZ + 0.25, lado = b.x < 0 ? 0 : 1; splat(b.x, 0.1, b.z, '#ffe6b0', 16); sfx.kthrow(); punto(den ? 1 - lado : 1 - b.eq, den ? '¡PUNTO!' : '¡FUERA!'); }
  }
  // ---------- Dibujo ----------
  function pinta(dt, t) {
    let3.pinta(dt); bo.visible = b.on || (esp > 1 && J.E.ph !== 'intro'); bo.position.set(b.x, b.y, b.z); const q = Math.hypot(b.vx, b.vz); bo.rotation.z -= b.vx * dt * 1.4; bo.rotation.x += b.vz * dt * 1.4 + dt * 0.6; som.visible = dia.visible = b.on; som.position.set(b.x, 0.04, b.z); som.scale.setScalar(clamp(1.5 - b.y * 0.13, 0.5, 1.4)); dia.position.set(b.tx, 0.035, b.tz); dia.rotation.y = t * 2; dia.scale.setScalar(1 + clamp(b.tt, 0, 1.5) * 0.45); dM.color.set(b.rem ? '#ff3d5a' : '#ffffff');
    if (b.on && b.rem && q > 5) splat(b.x, b.y, b.z, '#ffffff', 1, 0.5); brasa.visible = HOT && b.on; if (HOT) { brasa.material.opacity = calor * (0.35 + 0.3 * Math.sin(t * (6 + calor * 26))); bo.scale.setScalar(1 + calor * 0.3); if (b.on && Math.random() < dt * calor * 24) splat(b.x, b.y + 0.4, b.z, '#ffb030', 1, 0.5); }
    for (const r of rig) { const u = r.u, sp = Math.hypot(r.vx, r.vz), fes = est.includes(r) && !b.on; animateAnimal(r.a, t, fes ? (t * 1.8) % 1 : 0, r.gana || fes ? 2 : 0, 0.5); r.a.position.set(r.x, r.y, r.z); r.sh.position.set(r.x, 0.03, r.z); if (r.gana) { r.a.rotation.y = giro(r.a.rotation.y, 0, dt * 8); continue; }
      const mira = sp > 1.2 ? Math.atan2(r.vx, r.vz) : Math.atan2(b.x - r.x || -r.s, b.z - r.z); r.a.rotation.y = giro(r.a.rotation.y, fes ? 0 : mira, dt * 11); r.a.rotation.x = r.rem > 0 ? 0.3 : 0; if (!fes) { trot(r, u, dt, sp, false); if (r.rem > 0) { u.arms[0].rotation.set(-2.9 + (0.45 - r.rem) * 6, 0, 0); u.arms[1].rotation.set(-0.6, 0, 0.4); } else if (r.toc > 0) { u.arms[0].rotation.set(-1.9, 0, 0.35); u.arms[1].rotation.set(-1.9, 0, -0.35); } else if (b.on && puede(r)) { u.arms[0].rotation.set(-1.3, 0, 0.3); u.arms[1].rotation.set(-1.3, 0, -0.3); } } }
  }
  return partido(stage, info, J);
}

// ---------- Mando ----------
export function ctrl(c) {
  const { el, g, mg, mine, lv } = c; css();
  if (c.first) { mandoCorre(c, 'vo', 'GOLPEA', 'Ponte debajo del coco'); el.querySelector('#pqbt').style.setProperty('--g', 'radial-gradient(circle at 35% 30%,#ffe9a0,#ff9a2a 58%,#b8500c)'); }
  if (!lv) return; const ti = mg.tm.findIndex((t) => t.includes(mine.id)), y = (lv.ce || []).find((x) => x[0] === mine.id) || [0, 0, 0], p = lv.vo || [0, 0], jug = lv.ph === 'go' || lv.ph === 'prac';
  if (y[1] && !g.ce) vibrate(25); if (p[ti] > (g.pa ?? p[ti])) { vibrate([40, 40, 120]); sfx.good(); } else if (p[1 - ti] > (g.pb ?? p[1 - ti])) vibrate(150); g.ce = y[1]; g.pa = p[ti]; g.pb = p[1 - ti]; el.querySelector('#pqbt').style.filter = y[1] ? 'brightness(1.25)' : '';
  estado(el, lv.ph === 'end' ? 'Mira la tablet' : !jug ? '¡Preparados!' : lv.ho > 62 && lv.mi === ti ? '¡Quema! Pásalo ya' : y[1] ? '¡GOLPEA!' : lv.mi === ti ? 'Está en vuestro campo' : `${p[ti]} a ${p[1 - ti]}`, y[1] ? 's' : lv.ho > 62 && lv.mi === ti ? 'mal' : '');
}

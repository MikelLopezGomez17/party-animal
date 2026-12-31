// Vóley coco (2 contra 2 o 1 contra 1): vóley playa con dos botones. SALTA: quieto, salta (para rematar o para bloquear en la red) y, con la palanca, se
// tira a ese lado. GOLPE: manda el coco al otro campo. Cuando el coco está cerca sale un círculo que va de rojo a verde: en verde sale fuerte y donde se
// apunta, en naranja más flojo y en rojo a veces no pasa la red. En verde va tenso, casi recto y rozando la red; el resto, en globo. Si el coco choca con el cuerpo, siempre sube: así se salva y se prepara el golpe.
// Al tirarse se llega a más sitio que de pie (también tumbado en la arena) y el coco sube justo donde te vas a levantar, para poder seguir.
// No hay límite de toques, pero cada rebote seguido sale más torcido. Gana quien antes llegue a 5 puntos. Versión sorpresa «Coco caliente» (mg.vr = 1): explota si tarda en pasar la red.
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
const ALTO = 2.45, CERCA = 1.4, RECIBE = 1.35, SALTO = 6.2, V0 = 14.4, FR = 4.4, LARGA = 4.3, TUMBA = 0.62, LEVANTA = 0.28, TIR = 1.55;   // altura buena para pegarle, a cuánto se llega de pie, altura a la que rebota en el cuerpo, salto, y lo de tirarse: empuje, freno, hasta dónde se llega, lo que dura, lo que se tarda en levantarse y a cuánto del cuerpo se salva el coco
const GP = 12.5, TP = 1.12, TPR = 0.04, TPM = 0.74, ALN = 4.4;   // golpe en verde: gravedad (poca: va tenso), lo que tarda en llegar, lo que baja con cada golpe seguido y lo mínimo; y altura del globo en naranja
const VERDE = 0.17, NARANJA = 0.36, AVISO = 0.8, COL = ['#ff3d5a', '#ff9a2a', '#2fdc7e'];   // segundos que faltan para el momento justo: hasta dónde es verde, hasta dónde naranja y desde cuándo se ve el círculo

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
  const rig = figuras(stage, info, world, 0.86), byPid = new Map(rig.map((r) => [r.p.id, r])); rig.forEach((r) => { r.s = r.ti ? 1 : -1; r.k = info.teams[r.ti].ids.indexOf(r.p.id); r.so = info.teams[r.ti].ids.length === 1; r.a.rotation.order = 'YXZ'; });
  const pt = [0, 0], b = { x: 0, y: 6, z: 0, vx: 0, vy: 0, vz: 0, on: false, eq: 0, n: 0, ult: null, tx: 0, tz: 0, tt: 0, rem: false, he: 0, rally: 0 }; let saca = 0, esp = 1, finT = 0, largo = 0, est = [], calor = 0;
  // El círculo del golpe (rojo, naranja y verde), el aro fijo donde se cierra y la flecha de hacia dónde apunta cada uno
  const aro = new THREE.Group(), aM = lisa('#ff3d5a', 1), aB = lisa('#ffffff', 0.95), fijo = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.68, 40), aB), cir = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 44), aM), cirB = new THREE.Mesh(new THREE.RingGeometry(0.82, 1.045, 44), aB); for (const m of [aM, aB]) { m.transparent = true; m.depthTest = m.depthWrite = false; } cirB.renderOrder = 7; fijo.renderOrder = cir.renderOrder = 8; aro.add(cirB, cir, fijo); aro.visible = false; world.add(aro);
  const fG = new THREE.ShapeGeometry(new THREE.Shape([[0.7, -0.14], [1.35, -0.14], [1.35, -0.36], [1.95, 0], [1.35, 0.36], [1.35, 0.14], [0.7, 0.14]].map(([x, y]) => new THREE.Vector2(x, y)))).rotateX(-Math.PI / 2); rig.forEach((r) => { r.fl = new THREE.Mesh(fG, lisa(r.p.co, 0.95)); r.fl.visible = false; world.add(r.fl); });
  camara(stage, 1.72, 7.1, 12.7, [0, 1.35, -0.5], 1, 1.9);
  const J = {
    id: 'voley', b, cu: { tir: 0, v: 0, n: 0, r: 0, rec: 0, pla: 0, sal: 0, blo: 0, sb: 0, pun: 0, fue: 0, rem: 0, red: 0 }, world, rig, T: TOPE, clock, ms: 70, titulo: HOT ? '¡Coco caliente!' : 'Vóley coco', sub: `Gana quien llegue antes a ${PUNTOS} puntos`, ayuda: 'GOLPE: al otro campo; en verde sale fuerte · SALTA: con la palanca te tiras · Si te da en el cuerpo, el coco sube', ya: '¡A jugar!',
    prepara() { pt[0] = pt[1] = largo = 0; b.on = false; saca = Math.random() < 0.5 ? 0 : 1; esp = 0.9; finT = 0; est = []; coloca(true); },
    marca: () => pt.map((n) => String(n)), lider: () => (pt[0] === pt[1] ? [] : [pt[0] > pt[1] ? 0 : 1]), acaba: () => finT > 0 && J.E.t() > finT, rec: () => largo, valor: (id) => pt[info.team.get(id)],
    // ce: [quién, milisegundos que faltan para el verde (−1: el coco no está cerca), si hay que tirarse]
    vivo: () => ({ vo: pt, mi: b.on ? (b.x < 0 ? 0 : 1) : -1, ce: rig.map((r) => { const m = b.on && !r.arm && mide(r); return [r.p.id, m && m.t < 1.1 ? Math.round(clamp(m.t - VERDE, 0, 1.1) * 1000) : -1, m && m.pl ? 1 : 0]; }), g: J.id, ho: HOT && b.on ? Math.round(clamp(1 - b.he / MECHA, 0, 1) * 100) : 0 }),
    final: (rank) => (rank.pos?.[1] === 1 ? { big: '¡Empate!', sub: `${pt[0]} a ${pt[1]}` } : { big: info.teams[rank[0]].ids.length > 1 ? `¡Gana el ${info.teams[rank[0]].nm.toLowerCase()}!` : `¡${info.teams[rank[0]].nm} gana!`, sub: `${Math.max(...pt)} a ${Math.min(...pt)}` }), sim, pinta,
  };
  info.input = (pid, mi) => { const r = byPid.get(pid); if (!r || r.p.bot || mi?.k !== 'vo') return; leeMando(r, mi); const n = Number(mi.i) || 0; if (r.in === null) r.in = n; else if (n !== r.in) { r.in = n; r.wg = performance.now(); } };
  info.onSeat = (pid) => { const r = byPid.get(pid); if (r) { r.ix = r.iz = 0; r.jn = r.in = null; } };
  rig.forEach((r) => { r.in = null; });
  const sitio = (r) => [r.s * (r.so ? 3.6 : r.k ? 4.9 : 2.3), r.so ? 0 : r.k ? 1.2 : -1.2], apunta = (r) => Math.hypot(r.ix, r.iz) > 0.3;
  function coloca(ya) { for (const r of rig) { const [x, z] = sitio(r); if (ya) Object.assign(r, { x, z, y: 0, vx: 0, vz: 0, vy: 0, want: -1, wg: -1, rem: 0, toc: 0, aire: 0, pg: 0, pla: 0, tum: 0, arm: null, rec: 0, bq: 0, dec: null }); r.a.rotation.set(0, -r.s * Math.PI / 2, 0); } }
  const viaje = (d) => { const q = clamp(((d - 1.25) * FR) / V0, 0, 0.94); return -Math.log(1 - q) / FR; };
  // Cuánto falta para el momento justo de pulsar: GOLPE (pl 0), cuando el coco baja a la altura de pegarle; tirándose (pl 1), lo que tarda en llegar menos lo que se tarda en deslizarse
  function mide(r) {
    if (!b.on || r.pla > 0 || r.tum > 0) return null; let pl = null; const g = b.g || GR;
    for (let k = 0; k < 2.4; k += 0.02) { const y = b.y + b.vy * k - 0.5 * g * k * k; if (y < 0.5) break; const x = b.x + b.vx * k; if ((x < 0 ? 0 : 1) !== r.ti) continue; const z = b.z + b.vz * k, d = Math.hypot(x - r.x, z - r.z); if (b.vy - g * k > 0) continue; if (y < ALTO && d < CERCA) return { t: k, d, x, y, z, pl: 0 }; if (!pl && y < 1.15 && d < LARGA) pl = { t: k - viaje(d), d, x, y, z, pl: 1 }; }
    return pl;
  }
  // Dónde va a caer el coco si cae en su campo mientras dura el desliz: al tirarse se va hacia ahí, sin pasarse de largo
  const EMP = FR / (1 - Math.exp(-FR * TUMBA));
  function cae(r) { if (!b.on) return null; const g = b.g || GR, k = (b.vy + Math.sqrt(Math.max(0, b.vy * b.vy + 2 * g * (b.y - 0.9)))) / g, x = b.x + b.vx * k, z = b.z + b.vz * k; return k > 0 && k < 1.5 && (x < 0 ? 0 : 1) === r.ti ? { x, z, d: Math.hypot(x - r.x, z - r.z) } : null; }
  const cali = (t) => (t < VERDE ? 2 : t < NARANJA ? 1 : 0);
  // Lanza el coco desde donde está hasta (x, z) subiendo hasta «alto». g: la gravedad de ese vuelo
  function lanza(x, z, alto, g = GR) { const h = Math.max(alto, b.y + 0.35); b.vy = Math.sqrt(2 * g * (h - b.y)); const T = b.vy / g + Math.sqrt((2 * (h - RAD)) / g); b.vx = (x - b.x) / T; b.vz = (z - b.z) / T; b.tx = x; b.tz = z; b.tt = T; b.rem = b.fuerte = b.pasa = false; b.g = g; }
  const enRed = () => { const k = -b.x / b.vx; return b.y + b.vy * k - 0.5 * b.g * k * k; };   // altura a la que cruzará la red
  // Globo al otro campo: sube lo que haga falta para pasar la red de sobra. Lo que sale así (pasa) nunca se queda en la red
  function globo(x, z, alto, g) { do { lanza(x, z, alto, g); alto += 0.3; } while (enRed() < RED + RAD + 0.4 && alto < 7); b.pasa = true; }
  // En verde: tenso, casi recto, lo justo por encima de la red. T es lo que tarda en llegar
  function tenso(x, z, T) { b.g = GP; for (;; T += 0.03) { b.vx = (x - b.x) / T; b.vy = (RAD - b.y + 0.5 * GP * T * T) / T; if (enRed() > RED + RAD + 0.18 || T > 1.8) break; } b.vz = (z - b.z) / T; b.tx = x; b.tz = z; b.tt = T; b.rem = false; b.fuerte = b.pasa = true; }
  // Remate (solo saltando): más rápido, pero siempre por encima de la red
  function remata(x, z, T) { b.g = GR; for (;; T += 0.04) { b.vx = (x - b.x) / T; b.vy = (RAD - b.y + 0.5 * GR * T * T) / T; if (enRed() > RED + RAD + 0.15 || T > 2) break; } b.vz = (z - b.z) / T; b.tx = x; b.tz = z; b.tt = T; b.rem = b.fuerte = b.pasa = true; }
  // Se queda corto: da en la red o cae en el propio campo (si quedan toques, aún se puede salvar)
  function corto(o) { if (Math.abs(b.x) < 3.4) { const t = Math.abs(b.x) / rand(4.6, 6), h = rand(1.2, 1.85); b.vx = (o * Math.abs(b.x)) / t; b.vy = (h - b.y + 0.5 * GR * t * t) / t; b.vz = rand(-0.8, 0.8); b.tx = -o * 0.8; b.tz = b.z + b.vz * t; b.tt = 1; b.rem = b.fuerte = b.pasa = false; b.g = GR; } else lanza(b.x + o * rand(1.6, 2.6), clamp(b.z + rand(-1, 1), -2.9, 2.9), b.y + 0.9); }
  function cuentaToque(r) { if (b.eq !== r.ti) { b.eq = r.ti; b.n = 0; b.he = 0; } b.n++; b.rally++; largo = Math.max(largo, b.rally); r.toc = 0.32; b.dec = null; for (const q of rig) { q.dec = null; if (q !== r) q.arm = null; } }
  // GOLPE: siempre hacia el otro campo. q: 2 verde, 1 naranja, 0 rojo · pl: en plena estirada, solo por encima de la red
  function golpea(r, q, pl) {
    const o = r.ti ? -1 : 1, riv = rig.filter((w) => w.ti !== r.ti); cuentaToque(r); r.arm = null; r.rem = 0.45; let x, z; J.cu[pl ? 'sal' : ['r', 'n', 'v'][q]]++;
    if (r.p.bot) { const h = [[1.9, -2.5], [1.9, 2.5], [6, -2.6], [6, 2.6], [4, 0]].map(([a, c]) => ({ a, c, d: Math.min(...riv.map((w) => Math.hypot(w.x - o * a, w.z - c))) + rand(0, [4, 2, 0.6][lv(r.p)]) })).sort((a, c) => c.d - a.d)[0]; x = h.a; z = h.c; }
    else if (apunta(r)) { const m = Math.max(Math.abs(r.ix), Math.abs(r.iz)), k = Math.min(1, Math.hypot(r.ix, r.iz)) / m; x = clamp(3.9 + r.ix * k * o * 2.5, 1.5, HX - 0.6); z = clamp(r.iz * k * (HZ - 0.5), -HZ + 0.5, HZ - 0.5); } else { x = 4.2; z = clamp(r.z, -HZ + 0.6, HZ - 0.6); }
    const alto = r.bq && r.y > 0.3;   // saltó con SALTA: remate de verdad
    if (pl) { globo(o * clamp(x + rand(-0.6, 0.6), 1.6, HX - 0.8), z * 0.8, 4); let3.pon('¡Salvado!', b.x, b.y + 1.1, b.z, COL[2]); sfx.kbonk(); tone(300, 0.1, 'triangle', 0.16); splat(b.x, b.y, b.z, '#ffffff', 8); }
    else if (q === 2) { if (alto) { remata(o * x, z, 0.6 - Math.min(0.08, b.rally * 0.01)); J.cu.rem++; } else tenso(o * x, z, Math.max(TPM, TP - b.rally * TPR)); sfx.punch(); hiss(0.2, 0.24); tone(180, 0.12, 'square', 0.16, 0, 90); splat(b.x, b.y, b.z, '#ffffff', alto ? 18 : 12); splat(b.x, b.y, b.z, COL[2], 12, 1.2); let3.pon(alto ? '¡REMATE!' : '¡PERFECTO!', b.x, b.y + 0.8, b.z, alto ? '#ffd23f' : COL[2], alto ? 1.35 : 1.15); }
    else { const f = Math.random(), va = q ? 0.9 : 0.6; sfx.kbonk(); tone(q ? 260 : 190, 0.1, 'triangle', 0.16); splat(b.x, b.y, b.z, COL[q], 8); let3.pon(q ? 'Flojo' : '¡Mal!', b.x, b.y + 0.8, b.z, COL[q]); if (f < va) globo(o * (q ? x + rand(-0.7, 0.7) : rand(1.3, 4)), (q ? z : z * 0.5) + rand(-0.8, 0.8), q ? ALN : 3.8, q ? GR * 1.25 : GR); else if (q) globo(o * (HX + rand(0.6, 1.5)), z + rand(-0.6, 0.6), 4.4, GR); else corto(o); }
    J.envia?.(true);
  }
  // Choca con el cuerpo: siempre sube, cerca de quien lo salva, para poder pegarle después. Cada rebote seguido del mismo equipo sale más torcido
  function recibe(r, pl = 0) {
    const o = r.ti ? -1 : 1, seg = b.eq === r.ti ? b.n : 0, fue = b.fuerte, mal = (pl ? 0.35 : fue ? 1.2 : 0.25) + Math.max(0, seg - 1) * 0.4; r.rec = performance.now(); r.ant = { n: b.n, eq: b.eq }; cuentaToque(r); J.cu.rec++;
    // Tirándose, el coco sube donde va a acabar el desliz: al levantarse está ahí para darle otra vez
    const k = pl && r.pla > 0 ? (r.pv / FR) * (1 - Math.exp(-FR * r.pla)) : 0, x = pl ? clamp(r.x + Math.cos(r.pa) * k, -HX - 1.3, HX + 1.3) : r.x + o * rand(0, 0.7), z = pl ? r.z + Math.sin(r.pa) * k : r.z;
    lanza(clamp(x + rand(-mal, mal), r.s < 0 ? -HX : 0.8, r.s < 0 ? -0.8 : HX), clamp(z + rand(-mal, mal), -2.9, 2.9), pl ? 4.7 : 4.4); if (pl) J.cu.tir++;
    if (pl || fue) let3.pon('¡Salvado!', b.x, b.y + 1, b.z, '#8fe0ff'); sfx.kbonk(); tone(320 + Math.min(4, b.n) * 80, 0.09, 'triangle', 0.16); splat(b.x, b.y, b.z, '#fff1c9', pl ? 12 : 6, 0.7); J.envia?.(true);
  }
  function bloquea(r) { const s = r.s; J.cu.blo++; b.x = -s * 0.32; b.vx = -s * rand(2.4, 4.4); b.vy = rand(-1.4, 0.8); b.vz = b.vz * 0.3 + rand(-1.3, 1.3); b.g = GR; const T = (b.vy + Math.sqrt(b.vy * b.vy + 2 * GR * (b.y - RAD))) / GR; b.tx = b.x + b.vx * T; b.tz = b.z + b.vz * T; b.tt = T; b.rem = true; b.fuerte = b.pasa = false; b.eq = r.ti; b.n = 0; b.he = 0; b.rally++; largo = Math.max(largo, b.rally); r.bq = 0; r.toc = 0.3; for (const q of rig) q.dec = q.arm = null; sfx.punch(); hiss(0.18, 0.2); splat(b.x, b.y, b.z, '#ffffff', 14); let3.pon('¡BLOQUEO!', r.x, b.y + 0.8, b.z, '#ffd23f', 1.15); J.envia?.(true); }
  function punto(ti, txt) { b.on = false; saca = 1 - ti; if (!J.E.prac) pt[ti]++; esp = 1.75; hop.value = 1; est = rig.filter((r) => r.ti === ti); stage.big(txt, 'pop'); J.cartel = true; sfx.good(); hiss(0.7, 0.12, 'bandpass', 900, 0, 1400); if (pt[ti] >= PUNTOS) finT = J.E.t() + 1.2; J.envia?.(true); }
  // ---------- Los dos botones ----------
  function salta(r) { if (r.p.bot) info.dedo?.toca(r.p.id, '#pqbt');   // quieto, salta; con la palanca, se tira a ese lado
    if (r.pla > 0 || r.tum > 0) return;
    if (apunta(r) && !r.arm) { const m = cae(r); let a = Math.atan2(r.iz, r.ix), v = V0; if (m) { const w = Math.atan2(m.z - r.z, m.x - r.x), d = Math.atan2(Math.sin(w - a), Math.cos(w - a)); if (Math.abs(d) < (m.d < 1.4 ? 2.2 : 1.2)) { a += d * 0.85; v = clamp((m.d - 0.3) * EMP, V0 * 0.42, V0); } } J.cu.pla++; r.pla = TUMBA; r.pt = r.pg = 0; r.pa = a; r.pv = v; sfx.whoosh(); splat(r.x, 0.1, r.z, '#ffe6b0', 10); return; }
    if (r.y === 0) { r.vy = SALTO; r.bq = 1; sfx.hop(); }
  }
  function pega(r) { if (r.p.bot) info.dedo?.toca(r.p.id, '#pqb2');   // manda el coco al otro campo: si aún viene, el golpe espera a que llegue
    if (r.arm || r.tum > 0) return; if (r.pla > 0) { r.pg = 1; return; }
    if (r.rec && performance.now() - r.rec < 300 && b.on && b.vy > 0 && r.ant) { Object.assign(b, r.ant); r.rec = 0; golpea(r, 2, 0); if (r.y === 0) r.vy = SALTO * 0.6; return; }   // pulsó a la vez que le daba en el cuerpo: cuenta como golpe
    const m = mide(r); if (m && !m.pl && m.t < 1) { r.arm = { q: cali(m.t), j: Math.max(0, m.t - 0.3), t: m.t + 0.5, x: m.x, z: m.z, salta: m.y > 1.7 }; return; }
    if (r.aire <= 0) { r.aire = 0.4; r.rem = 0.4; hiss(0.1, 0.07); }   // al aire
  }
  // ---------- Bots ----------
  function piensa(r, dt) {
    const L = lv(r.p), mio = b.on && (b.tx < 0 ? 0 : 1) === r.ti, comp = rig.find((q) => q !== r && q.ti === r.ti); let [gx, gz] = sitio(r);
    const voy = mio && (!comp || comp.pla > 0 || comp.tum > 0 || Math.hypot(b.tx - r.x, b.tz - r.z) <= Math.hypot(b.tx - comp.x, b.tz - comp.z) - (comp.p.bot ? 0 : 0.6));
    if (voy) {
      if (!r.dec) { const er = b.fuerte ? [1.6, 1.1, 0.5][L] : [0.55, 0.3, 0.12][L], no = Math.random() < (b.fuerte ? [0.42, 0.24, 0.1] : [0.12, 0.04, 0.01])[L], an = rand(0, 6.28), le = no ? rand(1.9, 2.8) : 0, f = Math.random(), v = [0.16, 0.42, 0.76][L], n = [0.62, 0.88, 0.96][L], q = f < v ? 2 : f < n ? 1 : 0; r.dec = { x: b.tx + rand(-er, er) + Math.cos(an) * le, z: b.tz + rand(-er, er) + Math.sin(an) * le, t: [0.46, 0.32, 0.17][L] * rand(0.7, 1.4) * (b.fuerte ? 1.3 : 1), re: !no && Math.random() < [[0.2, 0.3, 0.35], [0.7, 0.75, 0.85], [1, 1, 1]][Math.min(2, b.eq === r.ti ? b.n : 0)][L], cu: [rand(0.42, 0.7), rand(0.2, 0.34), rand(0.02, 0.15)][q], ti: Math.random() < [0.3, 0.55, 0.82][L] * (no ? 0.5 : 1) }; }
      r.dec.t -= dt; if (r.dec.t <= 0) { gx = r.dec.x; gz = r.dec.z; } else { gx = r.x; gz = r.z; }
      const m = !r.arm && r.dec.t <= 0 ? mide(r) : null; if (m && !m.pl && r.dec.re && m.t <= r.dec.cu) { r.dec.re = false; pega(r); } else if (m && m.pl && r.dec.ti && m.t < rand(-0.02, 0.1) && Math.hypot(b.tx - r.x, b.tz - r.z) - ALC > b.tt * VEL * 0.9) { r.dec.ti = false; const a = Math.atan2(m.z - r.z, m.x - r.x) + rand(-1, 1) * [0.9, 0.6, 0.25][L]; r.ix = Math.cos(a); r.iz = Math.sin(a); salta(r); return; }
    } else if (b.on && !mio && b.eq !== r.ti && b.n && (r.so || !r.k)) { // El rival va a rematar cerca de la red: sube a bloquear
      if (!r.dec) r.dec = { bl: Math.random() < [0.12, 0.3, 0.5][L] && Math.abs(b.tx) < 3.6 }; if (r.dec.bl) { gx = r.s * 1; gz = clamp(b.tz, -HZ + 0.4, HZ - 0.4); }
    }
    if (b.on && r.y === 0 && Math.abs(r.x) < 1.6 && b.vx * r.s > 3 && Math.sign(b.x) !== r.s && Math.abs(b.x) < b.vx * r.s * 0.26 && r.bv !== b.rally) { r.bv = b.rally; const k = Math.abs(b.x / b.vx); if (Math.abs(b.z + b.vz * k - r.z) < 1 && b.y + b.vy * k < 3.4 && Math.random() < [0.35, 0.6, 0.85][L]) { r.ix = r.iz = 0; r.vy = SALTO; r.bq = 1; J.cu.sb++; } }
    const dx = gx - r.x, dz = gz - r.z, d = Math.hypot(dx, dz), v = d < 0.12 ? 0 : Math.min(1, d * 1.6); r.ix = d ? (dx / d) * v : 0; r.iz = d ? (dz / d) * v : 0;
  }
  // ---------- Física ----------
  function sim(dt, t) {
    hop.value += (0.12 - hop.value) * dt * 0.9; if (!b.on) { esp -= dt; if (esp < 0.7 && J.cartel) { stage.big(''); J.cartel = false; } if (esp <= 0 && !finT) { const s = saca ? 1 : -1; Object.assign(b, { x: s * 3.4, y: 7.6, z: rand(-1, 1), vx: 0, vy: 0, vz: 0, on: true, eq: saca, n: 0, he: 0, rally: 0, rem: false, fuerte: false, pasa: false, g: GR * 0.72 }); b.tx = b.x; b.tz = b.z; b.tt = 1.4; sfx.whoosh(); est = []; rig.forEach((r) => { r.dec = r.arm = null; r.rec = 0; }); } }
    for (const r of rig) {
      for (const k of ['rem', 'toc', 'tum', 'aire']) r[k] = Math.max(0, r[k] - dt); if (r.p.bot) piensa(r, dt); if (r.want > 0) { const q = performance.now() - r.want; r.want = -1; if (q < 400) salta(r); } if (r.wg > 0) { const q = performance.now() - r.wg; r.wg = -1; if (q < 400) pega(r); }
      if (r.pla > 0) { r.pla -= dt; r.pv *= Math.exp(-dt * FR); r.vx = Math.cos(r.pa) * r.pv; r.vz = Math.sin(r.pa) * r.pv; r.x += r.vx * dt; r.z += r.vz * dt; if (Math.random() < dt * 40) splat(r.x, 0.1, r.z, '#ffe6b0', 1, 0.6); if (r.pla <= 0) { r.pla = 0; r.tum = LEVANTA; r.vx = r.vz = 0; } }
      else { const h = r.tum > 0 ? 0 : Math.hypot(r.ix, r.iz), m = Math.min(1, h), ac = 1 - Math.exp(-dt * (r.y > 0 ? 3 : 12)); r.vx += ((h > 0.05 ? (r.ix / h) * m * VEL : 0) - r.vx) * ac; r.vz += ((h > 0.05 ? (r.iz / h) * m * VEL : 0) - r.vz) * ac; if (r.arm) { r.vx = clamp((r.arm.x - r.x) * 5, -4, 4); r.vz = clamp((r.arm.z - r.z) * 5, -4, 4); } r.x += r.vx * dt; r.z += r.vz * dt; }
      r.x = r.s < 0 ? clamp(r.x, -HX - 1.3, -0.5) : clamp(r.x, 0.5, HX + 1.3); r.z = clamp(r.z, -HZ - 0.8, HZ + 0.8); r.vy -= 19 * dt; r.y = Math.max(0, r.y + r.vy * dt); if (!r.y) { r.vy = Math.max(0, r.vy); if (r.vy === 0) r.bq = 0; }
      if (r.arm) { const a = r.arm; a.t -= dt; a.j -= dt; if (a.j <= 0 && a.salta && !a.ya) { a.ya = 1; if (r.y === 0) r.vy = SALTO * 0.86; } if (!b.on || a.t < 0) r.arm = null; else if ((b.x < 0 ? 0 : 1) === r.ti && b.y < ALTO + 0.45 && (b.vy < 0 || b.y < 1.6) && Math.hypot(b.x - r.x, b.z - r.z) < CERCA + 0.3) golpea(r, a.q, 0); }
      else if ((r.pla > 0 || r.tum > 0) && !r.pt && b.on && (b.vy < 0 || b.eq !== r.ti) && (b.x < 0 ? 0 : 1) === r.ti && b.y < (r.pla > 0 ? 2.05 : 1.25) && Math.hypot(b.x - r.x - Math.cos(r.pa) * 0.6, b.z - r.z - Math.sin(r.pa) * 0.6) < (r.pla > 0 ? TIR : TIR - 0.25)) { r.pt = 1; if (r.pg) golpea(r, 1, 1); else recibe(r, 1); }
    }
    for (let i = 0; i < rig.length; i++) for (let j = i + 1; j < rig.length; j++) { const p = rig[i], q = rig[j]; if (p.ti !== q.ti) continue; const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || 0.1; if (d < 0.8) { const o = (0.8 - d) / 2 / d; p.x -= dx * o; p.z -= dz * o; q.x += dx * o; q.z += dz * o; } }
    if (!b.on) return; const x0 = b.x; b.vy -= (b.g || GR) * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.tt = Math.max(0, b.tt - dt);
    // Bloqueo: quien salta quieto pegado a la red le corta el paso
    if (Math.abs(b.x) < 0.45 && Math.abs(b.vx) > 1.5) for (const r of rig) if (r.bq && r.y > 0.25 && b.vx * r.s > 0 && b.eq !== r.ti && Math.abs(r.x) < 1.6 && Math.abs(r.z - b.z) < 0.95 && b.y > RED - 0.3 && b.y < r.y + 2.75) { bloquea(r); return; }
    if (!b.pasa && Math.sign(x0) !== Math.sign(b.x) && b.y < RED + RAD * 0.6 && b.y > 0.7) { J.cu.red++; b.x = x0; b.vx *= -0.25; b.tx = b.x + b.vx * 0.3; b.rem = b.fuerte = false; sfx.kpop(); } if (HOT) { const lado = b.x < 0 ? 0 : 1; if (lado !== b.lado) { b.lado = lado; b.he = 0; } b.he += dt; calor = clamp(b.he / MECHA, 0, 1); if (b.he > MECHA) { sfx.crash(); for (const [c, n] of [['#ffd23f', 16], ['#ff7a2a', 16], ['#6b4226', 12]]) splat(b.x, b.y, b.z, c, n, 1.4); for (const r of rig) if (r.ti === lado && Math.hypot(r.x - b.x, r.z - b.z) < 2.6) r.vy = 6; punto(1 - lado, '¡BUUUM!'); return; } }
    // El cuerpo: de pie, en el aire o tumbado, si el coco le da, sube
    if (b.vy < 0) for (const r of rig) if ((b.x < 0 ? 0 : 1) === r.ti && !r.arm && r.toc <= 0 && r.pla <= 0 && b.y > r.y + 0.3 && b.y < (r.tum > 0 ? 0.95 : RECIBE + r.y) && Math.hypot(b.x - r.x, b.z - r.z) < (b.fuerte ? 0.9 : r.y > 0.3 ? 0.9 : ALC)) { recibe(r); return; }
    if (b.y <= RAD) { b.y = RAD; const den = Math.abs(b.x) <= HX + 0.25 && Math.abs(b.z) <= HZ + 0.25, lado = b.x < 0 ? 0 : 1; splat(b.x, 0.1, b.z, '#ffe6b0', 16); sfx.kthrow(); J.cu[den ? 'pun' : 'fue']++; punto(den ? 1 - lado : 1 - b.eq, den ? '¡PUNTO!' : '¡FUERA!'); }
  }
  // ---------- Dibujo ----------
  function pinta(dt, t) {
    let3.pinta(dt); bo.visible = b.on || (esp > 1 && J.E.ph !== 'intro'); bo.position.set(b.x, b.y, b.z); const q = Math.hypot(b.vx, b.vz); bo.rotation.z -= b.vx * dt * 1.4; bo.rotation.x += b.vz * dt * 1.4 + dt * 0.6; som.visible = dia.visible = b.on; som.position.set(b.x, 0.04, b.z); som.scale.setScalar(clamp(1.5 - b.y * 0.13, 0.5, 1.4)); dia.position.set(b.tx, 0.035, b.tz); dia.rotation.y = t * 2; dia.scale.setScalar(1 + clamp(b.tt, 0, 1.5) * 0.45); dM.color.set(b.rem ? '#ff3d5a' : '#ffffff');
    if (b.on && b.fuerte && q > 5) { splat(b.x, b.y, b.z, COL[2], 1, 0.5); splat(b.x, b.y, b.z, '#ffffff', 1, 0.4); } brasa.visible = HOT && b.on; if (HOT) { brasa.material.opacity = calor * (0.35 + 0.3 * Math.sin(t * (6 + calor * 26))); bo.scale.setScalar(1 + calor * 0.3); if (b.on && Math.random() < dt * calor * 24) splat(b.x, b.y + 0.4, b.z, '#ffb030', 1, 0.5); }
    // El círculo: lo marca quien tiene el coco más a mano
    let me = null, mr = null; if (b.on) for (const r of rig) { if (r.arm || r.pla > 0) continue; const m = mide(r); if (m && !m.pl && m.t < AVISO && (!me || m.d < me.d)) { me = m; mr = r; } } const arm = b.on && rig.find((r) => r.arm);
    aro.visible = !!(me || arm); if (aro.visible) { const c = arm ? arm.arm.q : cali(Math.max(0, me.t)), k = arm ? 0.72 : lerp(0.72, 1.75, clamp(me.t / AVISO, 0, 1)); aM.color.set(COL[c]); aro.position.copy(bo.position); aro.quaternion.copy(stage.camera.quaternion); cir.scale.setScalar(k * (c === 2 ? 1 + 0.05 * Math.sin(t * 40) : 1)); cirB.scale.copy(cir.scale); fijo.visible = c < 2; }
    for (const r of rig) { r.fl.visible = !r.p.bot && b.on && apunta(r) && (mr === r || !!r.arm); if (r.fl.visible) { r.fl.position.set(r.x, 0.06, r.z); r.fl.rotation.y = -Math.atan2(r.iz, r.ix); } }
    for (const r of rig) { const u = r.u, sp = Math.hypot(r.vx, r.vz), fes = est.includes(r) && !b.on && r.pla <= 0; animateAnimal(r.a, t, fes ? (t * 1.8) % 1 : 0, r.gana || fes ? 2 : 0, 0.5); r.a.position.set(r.x, r.y, r.z); r.sh.position.set(r.x, 0.03, r.z); r.a.rotation.z = 0; if (r.gana) { r.a.rotation.x = 0; r.a.rotation.y = giro(r.a.rotation.y, 0, dt * 8); continue; }
      const tu = r.pla > 0 ? clamp((TUMBA - r.pla) * 9, 0, 1) : r.tum > 0 ? clamp(r.tum / LEVANTA, 0, 1) : 0; if (r.pla > 0) r.a.rotation.y = Math.PI / 2 - r.pa; else { const mira = sp > 1.2 && !r.arm ? Math.atan2(r.vx, r.vz) : Math.atan2(b.x - r.x || -r.s, b.z - r.z); r.a.rotation.y = giro(r.a.rotation.y, fes ? 0 : r.bq ? -r.s * 1.57 : mira, dt * 11); } r.a.rotation.x = tu * 1.36; r.a.position.y += tu * 0.34;
      if (tu) { u.rig.position.y = 0; u.arms[0].rotation.set(-2.95, 0, 0.22); u.arms[1].rotation.set(-2.95, 0, -0.22); continue; } if (fes) continue; trot(r, u, dt, sp, false); if (r.y > 0.05 && (r.bq || r.arm)) { u.arms[0].rotation.set(-2.9, 0, 0.25); u.arms[1].rotation.set(-2.9, 0, -0.25); } else if (r.rem > 0) { u.arms[0].rotation.set(-2.9 + (0.45 - r.rem) * 6, 0, 0); u.arms[1].rotation.set(-0.6, 0, 0.4); } else if (r.toc > 0) { u.arms[0].rotation.set(-1.9, 0, 0.35); u.arms[1].rotation.set(-1.9, 0, -0.35); } else if (mr === r) { u.arms[0].rotation.set(-1.3, 0, 0.3); u.arms[1].rotation.set(-1.3, 0, -0.3); } }
  }
  return partido(stage, info, J);
}

// ---------- Mando ----------
const estilo = () => { if (document.getElementById('vocss')) return; const e = document.createElement('style'); e.id = 'vocss'; e.textContent = (self.PAz || String)(`#cmg .pqj.voc{transition:none;font-size:clamp(15px,4.6cqmin,30px)}#cmg .pqj.voc.c0{--g:radial-gradient(circle at 35% 30%,#ff9aa8,#ff3d5a 58%,#a3122c)!important}#cmg .pqj.voc.c1{--g:radial-gradient(circle at 35% 30%,#ffe0a0,#ff9a2a 58%,#b8500c)!important}#cmg .pqj.voc.c2{--g:radial-gradient(circle at 35% 30%,#c4ffdc,#2fdc7e 58%,#0f7d42)!important;box-shadow:0 0 0 7px rgba(47,220,126,.55),0 9px 0 #0e0c24}#cmg .pqj.voc.ya{box-shadow:0 0 0 7px rgba(143,224,255,.6),0 9px 0 #0e0c24}`); document.head.append(e); };
export function ctrl(c) {
  const { el, g, mg, mine, lv } = c; css();
  if (c.first) { // GOLPE se pone del color del círculo cuando el coco está cerca; SALTA dice lo que haría ahora
    estilo(); mandoCorre(c, 'vo', 'SALTA', 'Moverte y apuntar', '', false, 'GOLPE'); const sa = el.querySelector('#pqbt'), bt = el.querySelector('#pqb2'); for (const [q, d] of [[sa, 'radial-gradient(circle at 35% 30%,#b9e6ff,#3f9bff 58%,#1b4f9c)'], [bt, 'radial-gradient(circle at 35% 30%,#ffe9a0,#ffc02a 58%,#a86a08)']]) { q.classList.add('voc'); q.style.setProperty('--g', d); } g.tv = 0;
    const tic = setInterval(() => { const q = g.tv ? (g.tv - performance.now()) / 1000 : 9, ap = Math.hypot(g.x, g.y) > 0.3, cl = !g.tv || q < -0.45 ? -1 : q <= 0 ? 2 : q < NARANJA - VERDE ? 1 : 0, tx = ap ? 'TÍRATE' : 'SALTA', ur = g.tir ? 1 : 0; if (cl !== g.cl) { g.cl = cl; [0, 1, 2].forEach((i) => bt.classList.toggle(`c${i}`, i === cl)); bt.textContent = cl === 2 ? '¡DALE!' : 'GOLPE'; if (cl === 2) vibrate(20); } if (tx !== g.tx) { g.tx = tx; sa.textContent = tx; } if (ur !== g.ur) { g.ur = ur; sa.classList.toggle('ya', !!ur); } }, 25); c.onLeave(() => clearInterval(tic));
  }
  if (!lv) return; const ti = mg.tm.findIndex((t) => t.includes(mine.id)), [, ms, pl] = (lv.ce || []).find((x) => x[0] === mine.id) || [0, -1, 0], p = lv.vo || [0, 0], jug = lv.ph === 'go' || lv.ph === 'prac', cerca = ms >= 0 && !pl; g.tv = jug && cerca && ms < (AVISO - VERDE) * 1000 ? performance.now() + ms : !cerca || !jug ? 0 : g.tv; g.tir = jug && ms >= 0 && pl;
  if (p[ti] > (g.pa ?? p[ti])) { vibrate([40, 40, 120]); sfx.good(); } else if (p[1 - ti] > (g.pb ?? p[1 - ti])) vibrate(150); g.pa = p[ti]; g.pb = p[1 - ti];
  estado(el, lv.ph === 'end' ? 'Mira la pantalla' : !jug ? '¡Preparados!' : lv.ho > 62 && lv.mi === ti ? '¡Quema! Pásalo ya' : ms >= 0 && pl ? '¡Tírate a por él!' : cerca ? 'Apunta y dale en verde' : lv.mi === ti ? 'Está en vuestro campo' : 'Está en el otro campo', ms >= 0 ? 's' : lv.ho > 62 && lv.mi === ti ? 'mal' : '');
}

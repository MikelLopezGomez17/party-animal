// Paso de vacas (todos contra todos o 1 contra 1): una cañada llena de caminos que hay que cruzar a saltos, casilla a casilla, hasta el arco.
// Por los caminos pasan vacas (despacio), toros (deprisa) y avestruces (como un rayo; una luz avisa de que viene uno). Quien se lleva un golpe vuelve
// a la última hierba que pisó. La cámara va con el grupo: a quien se queda muy atrás lo recoge un globo y lo deja en la hierba más cercana que se vea.
// Gana quien llega antes; cuando llega alguien, los demás tienen 15 segundos. Versión sorpresa «Estampida» (mg.vr = 1): cada poco, los animales de un
// camino se asustan, patean el suelo y salen corriendo.
import * as THREE from './vendor/three.module.min.js';
import { bag, cbox, tube, rng, D, LD } from './mg-mates.js';
import { animateAnimal, mesh } from './scene.js';
import { sfx, tone, hiss } from './sfx.js';
import { rand, clamp, lerp, ease, vibrate, holdBtn } from './mgkit.js';
import { css, splats, estado, giro } from './mgequipo.js';
import { SOL, lisa, disco, figuras, nivel, partido, letreros, suelta, parpadea } from './mgisla.js';
import { decorado, mezcla, PAL } from './decor.js';
import { performance } from './reloj.js';

const MC = 5, LAR = 40, SAL = 0.17, DIR = [[1, 0], [0, -1], [-1, 0], [0, 1]], LETRA = ['u', 'l', 'd', 'r'];   // columnas a cada lado del centro, lo que mide la vuelta de un camino, lo que dura un salto y [filas, columnas] de cada flecha
// v: casillas por segundo · h: medio largo · sep: cada cuánto va uno · col: la tierra de su camino
const TIPO = {
  v: { v: [1.25, 1.75], h: 0.84, sep: [4.6, 6.4], col: '#cf9f68' },
  t: { v: [3, 3.8], h: 0.86, sep: [7.6, 10.4], col: '#d58d5e' },
  a: { v: [6, 7], h: 0.55, sep: [12, 16], col: '#efd596' },
};
const TRAMOS = ['vv', 'vvv', 'tv', 'tt', 'vtt', 'a', 'ta', 'ava', 'tta', 'aa', 'tava'];   // los caminos que hay entre una hierba y la siguiente
const MUESTRA = ['v', 't', 'a', 'vt', 'a', 'vv', 'ta', 'tt', 'va', 'tav', 'aa'];   // en la explicación, los tres animales desde el principio
const mod = (a, n) => ((a % n) + n) % n;

// ---------- Los animales, mirando hacia +x: cuerpo, dos juegos de patas y, los que corren, su polvo ----------
let HECHOS = null;
function bichos() {
  if (HECHOS) return HECHOS;
  const L = { ...SOL, k: 0.8 }, ojo = (B, x, y, z, s = 0.085) => { for (const q of [-1, 1]) B.add(D.dot, '#ffffff', [x, y, q * z], s, null, { glow: 0.98 }).add(D.dot, '#1d1b3a', [x + s * 0.62, y + 0.01, q * z * 1.03], s * 0.62, null, { glow: 0.98 }); };
  const patas = (l, col, casco, r = 0.11, h = 0.5) => { const B = bag(L); for (const [x, z] of l) B.add(D.pole, col, [x, h / 2 + 0.07, z], [r, h, r]).add(D.pole, casco, [x, 0.07, z], [r * 1.12, 0.14, r * 1.12]); return suelta(B.mesh({ ink: 0.003 })); };
  const vaca = (man, bajo) => {
    const B = bag(L);
    B.add(D.ball, '#ffffff', [-0.15, 0.86, 0], [0.8, 0.46, 0.47], null, { low: bajo }).add(D.ball, man, [-0.55, 1.04, 0.16], [0.32, 0.27, 0.3]).add(D.ball, man, [0.12, 1.12, -0.17], [0.31, 0.21, 0.27]).add(D.ball, man, [-0.12, 0.86, 0.36], [0.24, 0.24, 0.14]).add(D.ball, man, [-0.58, 0.84, -0.3], [0.24, 0.24, 0.2]);
    B.add(D.ball, '#ffffff', [0.5, 1.04, 0], [0.32, 0.33, 0.3], null, { low: bajo }).add(D.ball, '#ffffff', [0.78, 1.26, 0], [0.32, 0.31, 0.31]).add(D.ball, man, [0.78, 1.4, 0.15], [0.2, 0.17, 0.17]).add(D.ball, '#ff9fb4', [1.02, 1.12, 0], [0.18, 0.17, 0.23], null, { low: '#ef7f9c' });
    for (const q of [-1, 1]) B.add(D.dot, '#a8455f', [1.18, 1.16, q * 0.09], 0.032).add(D.ball, q > 0 ? man : '#ffffff', [0.68, 1.4, q * 0.36], [0.08, 0.1, 0.2], [q * 0.35, 0, 0]).add(D.cone, '#fff1c9', [0.7, 1.62, q * 0.15], [0.055, 0.2, 0.055], [q * 0.3, 0, 0]);
    ojo(B, 0.98, 1.36, 0.17); B.add(D.ring, '#d9443f', [0.6, 0.98, 0], [0.3, 0.3, 0.4], [0, Math.PI / 2, 0]).add(D.cyl, '#ffd23f', [0.76, 0.72, 0], [0.1, 0.15, 0.1]).add(D.dot, '#b98a10', [0.76, 0.63, 0], 0.05);
    B.add(D.ball, '#ff9fb4', [-0.5, 0.5, 0], [0.24, 0.16, 0.22]).add(tube([[-0.92, 1.06, 0], [-1.08, 0.82, 0.05], [-1.05, 0.5, 0.08]], 0.035, 6, 5), '#ffffff').add(D.ball, man, [-1.05, 0.44, 0.08], [0.07, 0.13, 0.07]);
    return { cu: suelta(B.mesh({ ink: 0.0034 })), pa: [patas([[0.32, 0.25], [-0.6, -0.25]], '#ffffff', man), patas([[0.32, -0.25], [-0.6, 0.25]], '#ffffff', man)] };
  };
  const toro = () => {
    const B = bag(L), a = '#7a4630', b = '#4d2b20';
    B.add(D.ball, a, [-0.3, 0.92, 0], [0.76, 0.46, 0.45], null, { low: '#4a281c' }).add(D.ball, b, [0.24, 1.1, 0], [0.52, 0.52, 0.52], null, { low: '#2f1912' }).add(D.ball, b, [0.78, 1.02, 0], [0.33, 0.32, 0.32]).add(D.ball, '#d9a892', [1.03, 0.88, 0], [0.18, 0.16, 0.22], null, { low: '#b57f6b' }).add(D.ring, '#ffd23f', [1.2, 0.76, 0], [0.1, 0.11, 0.1], [0, Math.PI / 2, 0]);
    for (const q of [-1, 1]) B.add(D.dot, '#5c2c22', [1.19, 0.92, q * 0.09], 0.035).add(tube([[0.72, 1.26, q * 0.2], [0.78, 1.36, q * 0.52], [0.98, 1.66, q * 0.6]], 0.075, 7, 6), '#fff1cf').add(D.cone, '#fff1cf', [1.04, 1.75, q * 0.6], [0.075, 0.22, 0.075], [0, 0, -0.5]).add(D.ball, a, [0.62, 1.16, q * 0.42], [0.08, 0.09, 0.18], [q * 0.5, 0, 0]).add(D.box, '#1d1016', [1.0, 1.25, q * 0.15], [0.06, 0.06, 0.2], [q * 0.55, 0, 0]);
    ojo(B, 0.99, 1.14, 0.16, 0.075); B.add(tube([[-1.02, 1.1, 0], [-1.24, 1.42, 0.03], [-1.42, 1.3, 0.05]], 0.035, 6, 5), a).add(D.ball, '#2f1912', [-1.46, 1.24, 0.05], [0.09, 0.13, 0.08]);
    return { cu: suelta(B.mesh({ ink: 0.0034 })), pa: [patas([[0.3, 0.27], [0.36, -0.27]], b, '#1d1016', 0.13), patas([[-0.72, 0.25], [-0.66, -0.25]], a, '#1d1016', 0.13)], po: 1 };
  };
  const avestruz = () => {
    const B = bag(L), n = '#35324a', p = '#ffb0a0';
    B.add(D.ball, n, [-0.05, 1.22, 0], [0.5, 0.36, 0.37], null, { low: '#1f1d30' }).add(D.ball, '#ffffff', [-0.52, 1.4, 0], [0.24, 0.24, 0.26], [0, 0, 0.6], { low: '#cfd4ee' }).add(D.ball, '#ffffff', [-0.6, 1.24, 0.12], [0.18, 0.15, 0.15], null, { low: '#cfd4ee' });
    for (const q of [-1, 1]) B.add(D.ball, '#4a4668', [-0.08, 1.27, q * 0.33], [0.36, 0.23, 0.12], [0, 0, -0.2]).add(D.ball, '#ffffff', [-0.4, 1.2, q * 0.35], [0.13, 0.13, 0.09]);
    B.add(tube([[0.32, 1.34, 0], [0.56, 1.62, 0], [0.56, 2, 0], [0.66, 2.26, 0]], 0.08, 10, 7), p).add(D.ball, p, [0.72, 2.34, 0], [0.19, 0.16, 0.16]).add(D.cone, '#ff8a2b', [0.98, 2.3, 0], [0.09, 0.26, 0.11], [0, 0, -Math.PI / 2]); ojo(B, 0.8, 2.4, 0.13, 0.085); for (const q of [-0.08, 0, 0.08]) B.add(D.cone, n, [0.64, 2.56, q], [0.03, 0.2, 0.03], [q * 4, 0, 0.35]);
    const pata = (q) => { const P = bag(L); P.add(D.ball, p, [0, -0.06, q], [0.13, 0.2, 0.12], null, { low: '#ef8f80' }).add(D.pole, p, [0, -0.52, q], [0.05, 0.86, 0.05]).add(D.box, '#e8806f', [0.08, -0.96, q], [0.28, 0.08, 0.15]); return suelta(P.mesh({ ink: 0.003 })); };
    return { cu: suelta(B.mesh({ ink: 0.0032 })), pa: [pata(0.16), pata(-0.16)], po: 1, alto: 1 };
  };
  const P = bag({ ...L, k: 0.3, sky: '#ffffff', gnd: '#e8d8c0' }); for (const [x, y, z, s] of [[-1.1, 0.16, 0.12, 0.2], [-1.42, 0.24, -0.1, 0.26], [-1.78, 0.18, 0.08, 0.17]]) P.add(LD.dot, '#fff3dc', [x, y, z], s);
  return (HECHOS = { v: [vaca('#33313f', '#d5d9ec'), vaca('#a0633c', '#eadccf')], t: [toro()], a: [avestruz()], polvo: suelta(P.mesh()) });
}
function monta(k, i) {
  const M = bichos(), m = M[k][i % M[k].length], g = new THREE.Group(), cu = m.cu.clone(), pa = m.pa.map((q) => q.clone()), sh = new THREE.Mesh(disco, SOMBRA); sh.scale.set(k === 'a' ? 0.5 : 0.98, 1, 0.46); sh.position.set(-0.05, 0.02, 0); g.add(cu, ...pa, sh);
  const po = m.po ? M.polvo.clone() : null; if (po) g.add(po); if (m.alto) pa.forEach((q) => { q.position.y = 1.02; });
  g.scale.setScalar(BI); return Object.assign(g, { cu, pa, po });
}
const BI = 0.84, SOMBRA = lisa('#3a2a20', 0.26);

export async function play(stage, info) {
  css();
  const { pl, mg } = info, S = stage.scene, EST = mg.vr === 1, lv = nivel(info), world = new THREE.Group(), clock = { value: 0 }, N = pl.length, splat = splats(stage), let3 = letreros(stage, world), rs = rng((Math.random() * 1e9) | 0);
  S.background = new THREE.Color('#69b954'); S.add(world);
  // ---------- La cañada: filas de hierba (h) y de camino (c). La fila 0 es la salida y la última, la meta ----------
  const F = [{ h: 1 }, { h: 1 }]; let sen = Math.random() < 0.5 ? 1 : -1;
  (info.dedo ? MUESTRA : TRAMOS).forEach((s, i) => { for (const k of s) { if (Math.random() < 0.75) sen = -sen; const T = TIPO[k], n = Math.round(LAR / rand(...T.sep)), paso = LAR / n, an = []; for (let q = 0; q < n; q++) { const o = (q + rand(-0.13, 0.13)) * paso; an.push(o); if (k === 'v' && paso > 5.5 && Math.random() < 0.3) an.push(o + 2); if (k === 'a' && Math.random() < 0.35) an.push(o + 1.7); } F.push({ k, d: sen, v: rand(...T.v) * (1 + i * 0.012), off: rand(0, LAR), mul: 1, av: 0, sus: 0, an: an.map((o, q) => ({ o, q })) }); } F.push({ h: 1 }); if (i === 2 || i === 6) F.push({ h: 1 }); });
  const R = F.length - 1; F[R].meta = 1;
  // En la hierba hay setos, pacas y piedras que cortan el paso: dos a cuatro por fila, y nunca más de dos seguidos
  F.forEach((f, i) => { f.tapa = new Map(); if (!f.h || i < 2 || i === R) return; const n = 2 + Math.floor(Math.random() * 3); for (let q = 0; q < 20 && f.tapa.size < n; q++) { const c = Math.round(rand(-MC, MC)); if (f.tapa.has(c) || (f.tapa.has(c - 1) && f.tapa.has(c - 2)) || (f.tapa.has(c + 1) && f.tapa.has(c + 2)) || (f.tapa.has(c - 1) && f.tapa.has(c + 1))) continue; f.tapa.set(c, Math.floor(Math.random() * 4)); } });
  // Desde cualquier hueco de una hierba se tiene que poder seguir: si la fila de encima lo cierra entero, se quita uno de los estorbos
  for (let i = 2; i < R; i++) if (F[i].h && F[i + 1].h) for (let c = -MC; c <= MC; c++) { if (F[i].tapa.has(c)) continue; let z = c; while (z < MC && !F[i].tapa.has(z + 1)) z++; let ok = false; for (let q = c; q <= z; q++) ok ||= !F[i + 1].tapa.has(q); if (!ok) F[i + 1].tapa.delete(c + Math.floor(Math.random() * (z - c + 1))); c = z; }
  const tapada = (f, c) => Math.abs(c) > MC || f < 0 || f > R || F[f].tapa.has(c);
  escenario(world, clock, F, R, rs);
  // ---------- Los animales de cada camino y la luz que avisa de los avestruces ----------
  const luzM = [lisa('#7d3440'), lisa('#ff3d5a')], caminos = F.map((f, i) => ({ f, i })).filter((q) => !q.f.h);
  for (const { f, i } of caminos) { f.g = new THREE.Group(); f.g.position.z = -i; for (const a of f.an) { a.g = monta(f.k, a.q); a.g.rotation.y = f.d > 0 ? 0 : Math.PI; f.g.add(a.g); } if (f.k === 'a') { f.luz = mesh(D.ball, luzM[0], [-f.d * 5.9, 1.18, 0.46], 0.17); f.g.add(f.luz); } world.add(f.g); }
  // ---------- Los jugadores ----------
  const rig = figuras(stage, info, world, 0.6), byPid = new Map(rig.map((r) => [r.p.id, r])), CO = N < 3 ? [-2, 2] : N < 4 ? [-3, 0, 3] : [-3, -1, 1, 3];
  for (const r of rig) { r.aro = new THREE.Mesh(ARO, lisa(r.p.co, 0.95)); r.aro.position.y = 0.035; world.add(r.aro); const g = new THREE.Group(), B = bag(SOL); B.add(D.ball, r.p.co, [0, 3.5, 0], [0.78, 0.9, 0.78], null, { low: mezcla(r.p.co, '#2a2050', 0.3) }).add(D.cone, r.p.co, [0, 2.58, 0], [0.12, 0.16, 0.12]).add(D.dot, '#ffffff', [-0.28, 3.9, 0.52], [0.16, 0.22, 0.1], null, { glow: 0.98 }); for (const q of [-0.3, 0.3]) B.add(D.pole, '#fff3dc', [q * 0.8, 2, 0], [0.018, 1.2, 0.018], [0, 0, q * 0.7]); g.add(B.mesh({ ink: 0.003 })); g.visible = false; r.a.add(g); r.glob = g; }
  let llegan = 0, finT = 0, est = null, estT = 0, muge = 1; const T0 = EST ? 85 : 75;
  // ---------- La cámara: inclinada, con las once columnas siempre dentro; con la pantalla de pie se aleja y se pone más alta ----------
  const cam = { f: 2.3, ini: 2.3, p: 0.98, d: 15, nb: 6, nf: 11 }, V = new THREE.Vector3(), A = new THREE.Vector3();
  stage.onResize = (asp) => { cam.p = lerp(1.14, 0.98, (asp - 0.5) / 0.75); cam.d = Math.max(15, 6.7 / (0.364 * asp)); const h = Math.sin(cam.p) * cam.d, q = 0.349, m = h / Math.tan(cam.p); cam.nb = m - h / Math.tan(cam.p + q); cam.nf = h / Math.tan(Math.max(0.25, cam.p - q)) - m; cam.ini = cam.nb - 2.7; };
  stage.onResize((stage.w || innerWidth) / (stage.h || innerHeight));
  const encuadra = () => { V.set(0, 0, -cam.f - 0.5); A.set(0, Math.sin(cam.p) * cam.d, Math.cos(cam.p) * cam.d).add(V); stage.setCam(A, V); };
  const enPantalla = (f) => { V.set(0, 0, -f); stage.camera.updateMatrixWorld(); return V.project(stage.camera).y; };
  const activos = () => rig.filter((r) => !r.fin);
  const J = {
    id: 'vacas', world, rig, T: T0, clock, ms: 80, titulo: EST ? '¡Estampida!' : 'Paso de vacas', sub: EST ? 'Si los animales de un camino patean el suelo, ¡sal de ahí!' : 'Cruza hasta el arco sin que te lleven por delante', ayuda: 'Un toque, un salto · Si te dan, vuelves a la hierba · Gana quien llega antes', ya: '¡A cruzar!',
    prepara() { llegan = 0; finT = 0; est = null; estT = rand(3, 4.5); J.T = T0; cam.f = J.E.ph === 'intro' ? R - 1 : cam.ini; for (const { f } of caminos) { f.mul = 1; f.av = f.sus = 0; } rig.forEach((r, i) => { Object.assign(r, { f: 0, c: CO[i], x: CO[i], y: 0, z: 0, seg: 0, segC: CO[i], max: 0, tmax: 0, fin: 0, pos: 0, sal: null, cola: [], man: -1, manT: 0, ko: 0, sube: 0, inv: 0, jn: null, ult: 0, rot: Math.PI, bt: rand(0.1, 0.5), fuera: 0, ta: 0, obj: null, pf: 0, golpes: 0 }); r.glob.visible = false; r.a.scale.setScalar(0.6); r.a.rotation.set(0, Math.PI, 0); }); },
    marca: () => info.teams.map((t) => { const r = byPid.get(t.ids[0]); return r.fin ? `${r.pos}.º` : `${r.max}/${R}`; }), lider: () => { const m = Math.max(...rig.map((r) => (r.fin ? 1000 - r.pos : r.max))); return m > 0 ? info.teams.map((t, i) => { const r = byPid.get(t.ids[0]); return (r.fin ? 1000 - r.pos : r.max) === m ? i : -1; }).filter((i) => i >= 0) : []; },
    acaba: () => finT > 0 && J.E.t() > finT, rec: (r) => r.fin || null, valor: (id) => { const r = byPid.get(id); return r.fin ? 1000 - r.pos : r.max; }, desempate: (id) => -byPid.get(id).tmax,
    sum: () => rig.map((r) => `${r.fin ? r.pos + 'º' + r.fin.toFixed(0) + 's' : r.max}/${r.golpes}`).join(' ') + ' |',
    vivo: () => ({ q: R, ca: rig.map((r) => [r.p.id, r.max, r.fin ? 3 : r.sube > 0 ? 2 : r.ko > 0 ? 1 : F[r.f].av > 0 || F[r.f].mul > 1.2 ? 4 : 0, r.pos]) }),
    final: (rank) => { const r = byPid.get(info.teams[rank[0]].ids[0]); return rank.pos?.[1] === 1 ? { big: '¡Empate!', sub: 'Habéis llegado igual de lejos' } : { big: `¡${r.p.nm} gana!`, sub: r.fin ? 'Ha cruzado toda la cañada' : 'Nadie ha llegado, pero se ha quedado más cerca' }; }, sim, pinta,
  };
  info.input = (pid, mi) => {
    const r = byPid.get(pid); if (!r || r.p.bot || mi?.k !== 'vc') return; const j = Number(mi.j) || 0, d = DIR[mi.d] ? mi.d : -1;
    if (mi.h && r.man !== d) r.manT = performance.now(); r.man = mi.h ? d : -1; if (r.jn === null) { r.jn = j; return; } if (j === r.jn) return; r.jn = j; if (d >= 0 && r.cola.length < 2) r.cola.push(d);
  };
  // ---------- Saltos ----------
  const puede = (r) => !r.sal && !r.fin && r.ko <= 0 && r.sube <= 0;
  function salta(r, d) {
    const [df, dc] = DIR[d], f = r.f + df, c = r.c + dc; r.rot = Math.atan2(dc, -df);
    if (tapada(f, c)) { r.topa = 0.16; if (!r.p.bot) tone(170, 0.06, 'square', 0.05); return; }
    r.sal = { f0: r.f, c0: r.c, k: 0 }; r.f = f; r.c = c; if (!r.p.bot || Math.random() < 0.4) tone(520 + rand(-30, 60), 0.05, 'sine', 0.07, 0, 760);
  }
  function cae(r, t) {
    r.sal = null; r.x = r.c; r.z = -r.f; r.ult = t; if (r.f > r.max) { r.max = r.f; r.tmax = t; } if (F[r.f].h) { r.seg = r.f; r.segC = r.c; }
    if (r.f === R && !J.E.prac) { r.fin = t || 0.01; r.pos = ++llegan; r.lx = [-1.6, 1.6, -4, 4][r.pos - 1]; r.lz = -R - 1.5; sfx.win(); let3.pon(`${r.pos}.º`, r.x, 2.2, r.z, '#ffd23f', 1.3); splat(r.x, 0.6, r.z, r.p.co, 20, 1.3); J.envia?.(true); if (activos().length <= (N > 1 ? 1 : 0)) finT = t + 1.4; else if (r.pos === 1) { J.T = Math.min(J.T, t + 15.5); stage.sub(`¡Ha llegado ${r.p.nm}! Quedan 15 segundos`); J.quitaSub = t + 3; } }
  }
  function golpe(r, k, d) {
    r.ko = r.kot = 1.25; r.kk = k; r.kd = d; r.kx = r.x; r.kz = r.z; r.sal = null; r.cola.length = 0; r.golpes++; r.f = r.seg; r.c = r.segC; if (k === 'v') { sfx.ksplat?.(); muu(1.15); } else if (k === 't') sfx.kbonk?.(); else sfx.spin?.();
    let3.pon({ v: '¡MUUU!', t: '¡Cornada!', a: '¡Zas!' }[k], r.x, 2, r.z, '#ff8fa8', 0.8); splat(r.x, 0.5, r.z, '#fff3dc', 10); J.envia?.(true);
  }
  const muu = (k = 1) => { tone(150 * k, 0.16, 'sawtooth', 0.05, 0, 205 * k); tone(205 * k, 0.5, 'sawtooth', 0.055, 0.14, 128 * k); };
  // Dónde está cada animal: a.x. El camino entero avanza a la vez (f.off), así que se sabe cuándo pasará cada uno por una casilla
  const donde = (f, a) => f.d * (mod(a.o + f.off, LAR) - LAR / 2);
  /** Cuántos segundos quedan hasta que pase alguien por la columna c de la fila i (0 si ya lo hay). */
  function queda(i, c) { const f = F[i]; if (!f || f.h) return 9; const h = TIPO[f.k].h + 0.3, v = f.v * f.mul; let m = 9; for (const a of f.an) { const q = mod(f.d * c - (mod(a.o + f.off, LAR) - LAR / 2) + h, LAR) - h; m = Math.min(m, q < h ? 0 : (q - h) / v); } return m; }
  function sim(dt, t) {
    if (J.quitaSub && t > J.quitaSub) { J.quitaSub = 0; stage.sub(''); }
    for (const { f } of caminos) { if (f.av > 0 && (f.av -= dt) <= 0) f.sus = 1.7; if (f.sus > 0) f.sus -= dt; f.mul = lerp(f.mul, f.sus > 0 ? { v: 4.6, t: 2.5, a: 1.8 }[f.k] : 1, dt * 5); f.off = mod(f.off + f.v * f.mul * dt, LAR); }
    if (EST) estampida(dt, t);
    for (const r of rig) {
      if (r.fin) { r.x = lerp(r.x, r.lx, dt * 3); r.z = lerp(r.z, r.lz, dt * 3); continue; }
      if (r.ko > 0) { r.ko -= dt; const k = 1 - Math.max(0, r.ko) / r.kot, q = clamp((k - 0.42) / 0.58, 0, 1), e = ease(q); r.x = r.kk === 'a' && q <= 0 ? r.kx + r.kd * k * 2.2 : lerp(r.kk === 'a' ? r.kx + r.kd * 0.92 : r.kx, r.c, e); r.z = lerp(r.kz, -r.f, e); r.y = r.kk === 't' ? Math.sin(Math.min(1, k * 1.02) * Math.PI) * 2.6 : Math.sin(q * Math.PI) * 1.2; if (r.ko <= 0) { r.y = 0; r.x = r.c; r.z = -r.f; r.inv = 0.5; r.ta = t + 0.15; sfx.pop(); } continue; }
      if (r.sube > 0) { r.sube -= dt; const k = 1 - Math.max(0, r.sube) / 1.7, e = ease(clamp((k - 0.2) / 0.6, 0, 1)); r.x = lerp(r.kx, r.c, e); r.z = lerp(r.kz, -r.f, e); r.y = Math.sin(k * Math.PI) * 2.4; if (r.sube <= 0) { r.y = 0; r.x = r.c; r.z = -r.f; r.glob.visible = false; r.inv = 0.5; r.ta = t + 0.15; J.envia?.(true); } continue; }
      r.inv = Math.max(0, r.inv - dt); r.topa = Math.max(0, (r.topa || 0) - dt);
      if (r.sal) { const s = r.sal; s.k += dt / SAL; r.x = lerp(s.c0, r.c, s.k); r.z = -lerp(s.f0, r.f, s.k); if (s.k >= 1) cae(r, t); }
      if (r.fin) continue;
      // Un golpe: el animal pisa la casilla en la que está (o en la que está cayendo)
      const i = Math.round(-r.z), f = F[i]; if (f && !f.h && r.inv <= 0) { const h = TIPO[f.k].h + 0.2; if (f.an.some((a) => Math.abs(donde(f, a) - r.x) < h)) { golpe(r, f.k, f.d); continue; } }
      if (puede(r)) { if (r.p.bot) { if (t >= r.ta) piensa(r, t); } else if (r.cola.length) salta(r, r.cola.shift()); else if (r.man >= 0 && performance.now() - r.manT > 280 && t - r.ult > 0.07) salta(r, r.man); }
    }
    // Quien se queda fuera de la pantalla por abajo: lo recoge un globo y lo deja en la primera hierba que se ve bien
    if (activos().length > 1) for (const r of activos()) { if (r.ko > 0 || r.sube > 0) { r.fuera = 0; continue; } r.fuera = enPantalla(r.f - 0.2) < -0.96 ? r.fuera + dt : 0; if (r.fuera < 0.8) continue; r.fuera = 0; let f = r.f + 1; while (f < R - 1 && !(F[f].h && enPantalla(f) > -0.7)) f++; if (f <= r.f || !F[f].h) continue; r.sal = null; r.cola.length = 0; r.sube = 1.7; r.kx = r.x; r.kz = r.z; let c = r.c; for (let q = 0; q < 2 * MC && tapada(f, c); q++) c = c >= MC ? -MC : c + 1; r.f = r.seg = f; r.c = r.segC = c; if (f > r.max) { r.max = f; r.tmax = t; } r.glob.visible = true; sfx.whoosh(); J.envia?.(true); }
  }
  // Estampida: un camino de los que se ven, cerca de alguien, avisa 1,2 segundos y sale corriendo
  function estampida(dt, t) {
    estT -= dt; if (estT > 0) return; const l = caminos.filter(({ f, i }) => f !== est?.f && f.av <= 0 && f.sus <= 0 && i > cam.f - 4.5 && i < cam.f + 6 && !rig.every((r) => r.fin)); estT = rand(3.8, 5.6); if (!l.length) return;
    const cerca = l.filter(({ i }) => activos().some((r) => i >= r.f && i <= r.f + 3)), q = (cerca.length && Math.random() < 0.8 ? cerca : l), e = q[Math.floor(Math.random() * q.length)]; e.f.av = 1.25; est = e; sfx.rumble?.(); for (let k = 0; k < 5; k++) tone(90 + (k % 2) * 30, 0.07, 'square', 0.07, k * 0.2); J.envia?.(true);
  }
  // ---------- Bots: planean los saltos hasta la siguiente hierba sabiendo por dónde irá cada animal. Los fáciles tardan más en decidirse y se la juegan más ----------
  /** ¿Está libre la columna c de la fila i entre los segundos a y b a partir de ahora? */
  function libre(i, c, a, b) {
    const f = F[i]; if (f.h) return true; if (f.av > 0 && b > f.av - 0.05) return false; const h = TIPO[f.k].h + 0.27, v = f.v * f.mul;
    for (const n of f.an) { const q = mod(f.d * c - (mod(n.o + f.off, LAR) - LAR / 2) + h, LAR) - h; if ((q - h) / v < b && (q + h) / v > a) return false; } return true;
  }
  /** El primer salto de un plan para llegar a la hierba siguiente (-1 = esperar); null si no lo hay. */
  function plan(r, H) {
    const visto = new Set(), K = 8, l = r.obj !== null && r.obj !== undefined && r.obj < r.c ? [0, 1, 3, -1] : [0, 3, 1, -1];
    const ve = (f, c, k, pri) => {
      if (k && F[f].h && f > r.f) return pri; if (k >= K) return null; const id = f * 1000 + (c + 9) * 20 + k; if (visto.has(id)) return null; visto.add(id);
      for (const d of l) { const f2 = d < 0 ? f : f + DIR[d][0], c2 = d < 0 ? c : c + DIR[d][1]; if (tapada(f2, c2) || !libre(f2, c2, k * H + (d < 0 ? 0 : SAL * 0.4), (k + 1) * H + SAL * 0.62)) continue; const o = ve(f2, c2, k + 1, k ? pri : d); if (o !== null) return o; }
      return null;
    };
    return ve(r.f, r.c, 0, null);
  }
  function piensa(r, t) {
    const L = lv(r.p), pa = [0.3, 0.24, 0.12][L], H = SAL + pa, h = F[r.f].h; if (h && r.f !== r.pf) { r.pf = r.f; r.ta = t + rand(0, [1.8, 1.5, 0.9][L]); return; }   // al llegar a una hierba, un respiro
    let d = null; r.ta = t + [0.24, 0.15, 0.08][L] * rand(0.7, 1.4); r.obj = r.c > 1 ? -MC : r.c < -1 ? MC : r.obj ?? (Math.random() < 0.5 ? -MC : MC);
    if (Math.random() < [0.16, 0.08, 0.02][L] && !tapada(r.f + 1, r.c) && libre(r.f + 1, r.c, 0, 0.12)) d = 0; else d = plan(r, H);   // a lo loco, o con cabeza
    if (d === null) { if (h || libre(r.f, r.c, 0, H + 0.2)) return; let m = 0; for (const [k, f, c] of [[2, r.f - 1, r.c], [1, r.f, r.c - 1], [3, r.f, r.c + 1], [0, r.f + 1, r.c]]) { if (tapada(f, c) || !libre(f, c, SAL * 0.4, H)) continue; const q = F[f].h ? 5 : queda(f, c) + Math.random() * 0.2; if (q > m) { m = q; d = k; } } }   // sin plan y con uno encima: a la casilla que más aguante
    if (d === null || d < 0) return; salta(r, d); r.ta = t + SAL + pa * rand(0.6, 1.4); info.dedo?.toca(r.p.id, `[data-d="${d}"]`, 90);
  }
  // ---------- Dibujo ----------
  function pinta(dt, t) {
    let3.pinta(dt); const E = J.E, ac = activos(); clock.value = t;
    if (E.ph === 'intro') cam.f = lerp(cam.f, cam.ini, dt * 1.15); else { const hi = Math.max(...(ac.length ? ac : rig).map((r) => r.f)), lo = Math.min(...(ac.length ? ac : rig).map((r) => r.f)), o = E.ph === 'end' || !ac.length ? R - 1.5 : Math.max(hi - cam.nf * 0.38, Math.min(lo + cam.nb - 2.2, hi + cam.nb - 4.2), cam.ini); cam.f = lerp(cam.f, Math.min(o, R - 1.5), dt * 2.4); }
    encuadra();
    if (E.go && (muge -= dt) < 0) { muge = rand(1.6, 3.4); if (Math.random() < 0.6) muu(rand(0.85, 1.15)); else hiss(0.22, 0.05, 'bandpass', 800, 0, 300); }
    for (const { f, i } of caminos) {
      const ve = i > cam.f - cam.nb - 2 && i < cam.f + cam.nf + 1; f.g.visible = ve; if (!ve) continue; const cor = f.v * f.mul, tem = f.av > 0, an = 0.364 * stage.camera.aspect * (cam.d + (i - cam.f) * Math.cos(cam.p) + 0.6) + 1.2;
      for (const a of f.an) {
        const x = donde(f, a), g = a.g; if (!(g.visible = Math.abs(x) < an)) continue; const ph = (a.o * 3 + f.off) * (f.k === 'v' ? 3.4 : f.k === 't' ? 2.5 : 1.75) + (tem ? t * 30 : 0); g.position.x = x; const s = Math.sin(ph), c = Math.cos(ph);
        if (f.k === 'a') { g.pa[0].rotation.z = s * 0.95; g.pa[1].rotation.z = -s * 0.95; g.cu.position.y = Math.abs(c) * 0.14; g.cu.rotation.z = s * 0.05 - 0.06; }
        else if (f.k === 't' || f.mul > 1.5 || tem) { const k = f.k === 't' ? 0.2 : 0.16; g.pa[0].position.set(s * k, Math.max(0, c) * 0.16, 0); g.pa[1].position.set(-s * k, Math.max(0, -c) * 0.16, 0); g.cu.position.y = Math.abs(s) * 0.09; g.cu.rotation.z = c * 0.07; }
        else { g.pa[0].position.set(s * 0.1, Math.max(0, c) * 0.07, 0); g.pa[1].position.set(-s * 0.1, Math.max(0, -c) * 0.07, 0); g.cu.position.y = Math.abs(c) * 0.03; g.cu.rotation.z = s * 0.025; }
        if (g.po) { const q = mod(ph * 0.5, 1); g.po.visible = cor > 2.4; g.po.scale.setScalar(0.55 + q * 0.7); g.po.position.x = -q * 0.35; }
        g.position.y = tem ? Math.abs(Math.sin(t * 22 + a.q)) * 0.12 : 0;
      }
      if (tem && Math.random() < dt * 26) splat(rand(-MC, MC), 0.1, -i + rand(-0.3, 0.3), '#fff3dc', 2, 0.8);
      if (f.luz) { const on = f.an.some((a) => { const q = -5.4 - f.d * donde(f, a); return q > -0.6 && q < cor * 0.95; }) || tem; f.luz.material = luzM[on && Math.sin(t * 26) > -0.3 ? 1 : 0]; f.luz.scale.setScalar(on ? 0.24 : 0.17); }
    }
    for (const r of rig) {
      const u = r.u, a = r.a, k = r.sal ? clamp(r.sal.k, 0, 1) : 0; animateAnimal(a, t, r.fin ? 0 : k, r.gana || r.fin ? 2 : 0, 0.75); a.position.set(r.x + (r.topa > 0 ? Math.sin(t * 60) * 0.04 : 0), r.y || 0, r.z);
      a.rotation.x = a.rotation.z = 0; let sy = 1; r.star.visible = r.ko > 0; r.star.rotation.y = t * 8;
      if (r.ko > 0) { const q = 1 - r.ko / r.kot; if (r.kk === 'v') sy = q < 0.42 ? 0.16 : lerp(0.16, 1, (q - 0.42) * 6); else if (r.kk === 't') a.rotation.x = q * 12.566; else a.rotation.y += dt * 24; }
      else { a.rotation.y = giro(a.rotation.y, r.fin ? 0 : r.rot, dt * 16); if (r.sube > 0) { a.rotation.z = Math.sin(t * 3) * 0.12; u.arms[0].rotation.set(0, 0, -2.7); u.arms[1].rotation.set(0, 0, 2.7); } }
      a.scale.set(0.6 * (sy < 1 ? 1.35 : 1), 0.6 * sy, 0.6 * (sy < 1 ? 1.35 : 1)); parpadea(r, r.inv > 0 && r.ko <= 0, t);
      r.sh.position.set(r.x, 0.03, r.z); r.sh.visible = true; r.aro.position.set(r.x, 0.028, r.z); r.aro.visible = !r.fin && r.ko <= 0 && r.sube <= 0;
    }
  }
  info.palco = 'a';
  return partido(stage, info, J);
}
const ARO = new THREE.RingGeometry(0.4, 0.52, 28).rotateX(-Math.PI / 2); ARO.userData.keep = true;

// ---------- El campo: hierba a cuadros, tierra con rodadas y, a los lados, vallas, árboles y la granja de la salida ----------
function escenario(world, clock, F, R, rs) {
  const P = [], C = [], c = new THREE.Color(), X = 26, tri = (x0, z0, x1, z1, x2, z2, y, col) => { P.push(x0, y, z0, x1, y, z1, x2, y, z2); c.set(col); for (let i = 0; i < 3; i++) C.push(c.r, c.g, c.b); }, q = (x0, x1, z0, z1, y, col) => { tri(x0, z1, x1, z1, x1, z0, y, col); tri(x0, z1, x1, z0, x0, z0, y, col); };
  const HA = ['#92da68', '#86d05e'], osc = (k) => mezcla(k, '#2f6b3f', 0.16), dos = (z0, z1, y, k) => { q(-X, -MC - 0.5, z0, z1, y, osc(k)); q(MC + 0.5, X, z0, z1, y, osc(k)); q(-MC - 0.5, MC + 0.5, z0, z1, y, k); };
  q(-70, 70, -R - 60, 40, -0.06, '#6cbb55'); dos(0.5, 26, 0, HA[1]); dos(-R - 34, -R - 0.5, 0, HA[0]);
  F.forEach((f, i) => {
    const z0 = -i - 0.5, z1 = -i + 0.5;
    if (f.h) { dos(z0, z1, 0, HA[i % 2]); for (let k = -MC; k <= MC; k++) if (mod(k + i, 2)) q(k - 0.5, k + 0.5, z0, z1, 0.004, mezcla(HA[i % 2], '#ffffff', 0.09)); return; }
    const t = TIPO[f.k].col, b = mezcla(t, '#7a4a2a', 0.2); dos(z0, z1, -0.02, t); q(-X, X, z0, z0 + 0.09, -0.012, mezcla(t, '#5a3420', F[i + 1].h ? 0.34 : 0.1)); for (const s of [-0.2, 0.24]) q(-X, X, z0 + 0.5 + s - 0.05, z0 + 0.5 + s + 0.05, -0.014, b);
    for (let k = 0; k < 26; k++) { const x = (rs() - 0.5) * 2 * X, z = z0 + 0.14 + rs() * 0.72, s = 0.04 + rs() * 0.06; q(x - s, x + s, z - s * 0.6, z + s * 0.6, -0.01, k % 3 ? b : mezcla(t, '#ffffff', 0.4)); }
    // El borde con la hierba, en dientes; entre dos caminos, matas sueltas
    for (const [j, z, s] of [[i - 1, z1, -1], [i + 1, z0, 1]]) { const h = F[j]?.h; for (let x = -X; x < X; x += h ? 0.42 : 1.3) { const w = h ? 0.21 : 0.13, l = h ? 0.08 + rs() * 0.09 : 0.05; if (!h && s < 0) continue; const g = Math.abs(x + w) > MC + 0.5 ? osc(HA[j % 2 || 0]) : HA[mod(j, 2)]; if (h) { if (s < 0) tri(x, z, x + w * 2, z, x + w, z - l, 0.002, g); else tri(x + w * 2, z, x, z, x + w, z + l, 0.002, g); } else q(x, x + w * 2, z - l, z + l, 0, mezcla(HA[1], t, 0.25)); } }
  });
  const cu = 0.55; for (let i = 0; i < 20; i++) for (let k = 0; k < 2; k++) q(-MC - 0.5 + i * cu, -MC - 0.5 + (i + 1) * cu, -R + 0.5 - (k + 1) * 0.3, -R + 0.5 - k * 0.3, 0.012, (i + k) % 2 ? '#ffffff' : '#1d1b3a');
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); const m = lisa('#ffffff'); m.vertexColors = true; const sue = new THREE.Mesh(g, m); sue.frustumCulled = false; world.add(sue);
  // Lo de encima, por trozos: así lo que no se ve no se dibuja
  const ob = [(d, x, z) => { for (let k = 0; k < 3; k++) d.B.add(D.rock, PAL.mata[k % 2], [x + [-0.2, 0.2, 0][k], 0.26 + (k === 2 ? 0.14 : 0), z + [0.06, 0.02, -0.1][k]], [0.3, 0.3, 0.27], [k, x, 0], { low: PAL.copaBaja, jit: 0.08 }); for (let k = 0; k < 4; k++) d.Q.add(D.dot, PAL.flor[(k + Math.abs(x)) % 4], [x + Math.cos(k * 1.6) * 0.3, 0.44 + (k % 2) * 0.12, z + 0.12 + Math.sin(k * 1.6) * 0.14], 0.055, null, { glow: 0.95 }); d.sombra(x, z, 0.6); },
    (d, x, z) => { d.B.add(cbox(0.86, 0.62, 0.62, 0.12), '#f2cf5b', [x, 0.32, z], 1, [0, 0.12, 0], { low: '#cf9f35', jit: 0.05 }); for (const s of [-0.2, 0.2]) d.B.add(D.box, '#d9584a', [x + s, 0.33, z - s * 0.12], [0.07, 0.65, 0.65], [0, 0.12, 0]); d.sombra(x, z, 0.6); }, (d, x, z) => d.roca(x - 0.08, z, 0.56),
    (d, x, z) => { d.B.add(D.cyl, PAL.corteza, [x, 0.2, z], [0.34, 0.42, 0.34], null, { low: PAL.cortezaBaja }).add(D.cyl, '#eac48c', [x, 0.42, z], [0.29, 0.04, 0.29]).add(D.ring, '#c99a5e', [x, 0.44, z], [0.16, 0.16, 0.05], [Math.PI / 2, 0, 0]).add(D.cone, '#ff5a5f', [x + 0.36, 0.2, z + 0.16], [0.13, 0.14, 0.13]).add(D.pole, '#fff4e0', [x + 0.36, 0.08, z + 0.16], [0.05, 0.16, 0.05]); d.sombra(x, z, 0.55); }];
  for (let a = 0; a <= R; a += 9) {
    const d = decorado(SOL, 11 + a);
    for (let i = a; i < Math.min(R + 1, a + 9); i++) { const f = F[i], z = -i; if (f.k === 'a') { const x = -f.d * 5.9; d.B.add(D.pole, '#ffffff', [x, 0.5, z + 0.46], [0.05, 1.05, 0.05]).add(cbox(0.5, 0.5, 0.08, 0.05), '#ffd23f', [x, 1.18, z + 0.4], 1, [0, 0, Math.PI / 4]); }
      if (!f.h) continue; f.tapa.forEach((k, x) => ob[k](d, x, z));
      for (const s of [-1, 1]) { const w = rs(); if (i && i < R) d.valla(s * 5.95, z + 0.06, s * (w < 0.5 ? 9.4 : 14), z + 0.06); const x = s * (7 + rs() * 1.6), k = Math.floor(rs() * 6); if (k < 2) d.arbol(x + s * 0.8, z, 0.72 + rs() * 0.2, 0, k ? 2 : 0); else if (k === 2) d.pino(x + s, z, 0.7 + rs() * 0.25); else if (k === 3) d.palmera(x + s * 1.2, z, 3.4, 0.7 * s, s > 0 ? 0 : 3, 0.82); else if (k === 4) { ob[1](d, x, z - 0.05); ob[1](d, x + s * 1.1, z - 0.05); } else d.mata(x, z, 0.62, 0, 1).flores(x + s * 1.6, z, 0.8, 5); if (rs() < 0.6) d.arbol(s * (11 + rs() * 2.5), z, 0.8 + rs() * 0.25, 0, rs() < 0.3 ? 2 : 0); if (rs() < 0.5) d.pino(s * (15 + rs() * 4), z, 0.9 + rs() * 0.3); } }
    if (!a) { // La granja de la salida
      granero(d, -8.4, 5.2, 0.35); for (const [x, z] of [[-5.2, 2.2], [-6.3, 2.5], [-5.7, 1.75], [5.4, 1.9], [6.5, 2.2]]) ob[1](d, x, z); d.arbol(8.2, 5.4, 1.15, 0, 2).arbol(10.6, 3.4, 1).pino(-12.4, 3, 1.1).pino(12.8, 6.4, 1.2).palmera(4.6, 6.2, 4, 0.8, 1, 0.95).tronco(1.9, 3.3, 0.3, 1.6).flores(0.2, 4.4, 1.6, 9).flores(3.4, 2.1, 1, 6).barril(-6.6, 2.4, 0.7).valla(-14, 1.15, -5.95, 1.15).valla(5.95, 1.15, 14, 1.15); d.valla(-5.95, 1.15, 5.95, 1.15); for (let k = 0; k < 7; k++) d.publico(-3.9 + k * 1.3 + (k % 2) * 0.2, 1.75 + (k % 2) * 0.5, Math.PI, 0.8); d.arbol(-14, 9, 1.3).pino(-4, 10, 1.3).arbol(2.5, 11, 1.2, 0, 2).pino(9, 11, 1.3).arbol(-9, 13, 1.3); }
    d.mete(world, clock);
  }
  // La meta: el arco con su coco, las banderas y la grada
  const d = decorado(SOL, 77), z = -R + 0.2, { B } = d; for (const s of [-1, 1]) { B.add(D.cyl, '#ffffff', [s * 5.9, 1.5, z], [0.2, 3, 0.2]); for (let k = 0; k < 4; k++) B.add(D.cyl, '#ff4d6d', [s * 5.9, 0.4 + k * 0.76, z], [0.215, 0.34, 0.215]); B.add(D.ball, '#ffd23f', [s * 5.9, 3.12, z], 0.3); d.bandera(s * 7, z - 0.6, 3.1, s > 0 ? '#ff4d6d' : '#3f9bff').antorcha(s * 5.4, z - 3.2, 1.5); }
  B.add(cbox(12, 0.9, 0.24, 0.08), '#ff4d6d', [0, 3.05, z], 1, null, { low: '#c22c55' }); for (let k = 0; k < 22; k++) for (let j = 0; j < 2; j++) B.add(D.box, (k + j) % 2 ? '#ffffff' : '#1d1b3a', [-5.25 + k * 0.5, 2.85 + j * 0.4, z + 0.13], [0.5, 0.4, 0.03]);
  B.add(D.ball, '#8a5a34', [0, 3.3, z + 0.16], 0.62, null, { low: '#5a3820' }); for (const [x, y, s] of [[-0.2, 3.44, 0.085], [0.2, 3.44, 0.085], [0, 3.16, 0.11]]) B.add(D.dot, '#2f1a10', [x, y, z + 0.74], s);
  d.banderines([-5.9, 3.1, z], [-5.4, 2.4, z - 4.2], 0.4, 7).banderines([5.9, 3.1, z], [5.4, 2.4, z - 4.2], 0.4, 7).grada(-3.4, z - 4.6, 0, 6, 3).grada(3.4, z - 4.6, 0, 6, 3).palmera(-9.4, z - 3, 4.4, 1, 3, 1.05).palmera(9.6, z - 2.6, 4.4, 1, 0, 1.05).arbol(-12.5, z - 5, 1.2).arbol(12.4, z - 5.4, 1.2, 0, 2).chiringuito(-9, z - 6.6, 0.3, 0.9).pino(8.6, z - 8, 1.3).pino(11.4, z - 9.4, 1.4).pino(-13, z - 9.6, 1.4).arbol(1.4, z - 10.4, 1.3).arbol(-4.6, z - 10.8, 1.2, 0, 2).pino(5, z - 11.5, 1.4); d.mete(world, clock);
}
export function granero(d, x, z, ry) {
  const { B } = d, ca = Math.cos(ry), sa = Math.sin(ry), at = (a, b, c) => [x + a * ca + c * sa, b, z + c * ca - a * sa], r = [0, ry, 0]; d.sombra(x, z, 3, 0, 0.35);
  B.add(cbox(4, 2.4, 3, 0.05), '#d9483b', at(0, 1.2, 0), 1, r, { low: '#a82e2c' }); for (const s of [-1, 1]) B.add(cbox(4.3, 0.18, 2.2, 0.05), '#7d8396', at(0, 3.02, s * 0.86), 1, [s * 0.68, ry, 0], { low: '#5c6278' }); for (const s of [-1, 1]) B.add(new THREE.CylinderGeometry(1.5, 1.5, 0.08, 3), '#d9483b', at(s * 1.96, 2.86, 0), [0.84, 1, 1.02], [0, ry + Math.PI / 2, Math.PI / 2]);
  B.add(D.box, '#fff3dc', at(0, 0.85, 1.52), [1.5, 1.7, 0.06], r).add(D.box, '#b8372f', at(0, 0.82, 1.55), [1.26, 1.5, 0.06], r); for (const s of [-1, 1]) B.add(D.box, '#fff3dc', at(0, 0.82, 1.59), [0.13, 1.9, 0.04], [0, ry, s * 0.7]); B.add(D.box, '#fff3dc', at(-1.3, 1.6, 1.52), [0.6, 0.6, 0.06], r).add(D.box, '#4a3550', at(-1.3, 1.6, 1.55), [0.42, 0.42, 0.06], r).add(D.box, '#fff3dc', at(1.3, 1.6, 1.52), [0.6, 0.6, 0.06], r).add(D.box, '#4a3550', at(1.3, 1.6, 1.55), [0.42, 0.42, 0.06], r);
}

// ---------- Mando: cuatro flechas grandes. Un toque, un salto; si se deja pulsada, sigue saltando ----------
const FLE = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 5.500L35.500 27.500q1.600 3.500-2.300 4H6.800q-3.900-.5-2.300-4z" fill="#fff" stroke="#1d1b3a" stroke-width="3.500" stroke-linejoin="round"/></svg>', NOM = ['Adelante', 'Izquierda', 'Atrás', 'Derecha'];
function estilo() {
  if (document.getElementById('vccss')) return; const e = document.createElement('style'); e.id = 'vccss'; e.textContent = (self.PAz || String)(`#cmg .vcp{flex:1;min-height:0;width:100%;display:grid;gap:clamp(8px,2.4cqmin,16px);grid-template:"u u u" minmax(0,1.35fr) "l d r" minmax(0,1fr) / 1fr 1fr 1fr}
#cmg .vcp button{display:grid;place-items:center;min-width:0;min-height:0;border:5px solid #fff;border-radius:26px;background:radial-gradient(circle at 50% 28%,#6cb0ff,#2f6fe0 72%);box-shadow:0 8px 0 #0e0c24;touch-action:none;transition:transform .04s,box-shadow .04s}#cmg .vcp button.dn{transform:translateY(6px);box-shadow:0 2px 0 #0e0c24;filter:brightness(1.15)}
#cmg .vcp .u{grid-area:u;background:radial-gradient(circle at 50% 28%,#8af0ae,#22b765 72%)}#cmg .vcp .l{grid-area:l}#cmg .vcp .d{grid-area:d;background:radial-gradient(circle at 50% 28%,#a9a3cf,#5a5290 72%)}#cmg .vcp .r{grid-area:r}#cmg .vcp svg{width:min(62%,20cqmin,110px);height:auto;pointer-events:none}#cmg .vcp .u svg{width:min(40%,26cqmin,140px)}#cmg .vcp .l svg{transform:rotate(-90deg)}#cmg .vcp .r svg{transform:rotate(90deg)}#cmg .vcp .d svg{transform:rotate(180deg)}
#cmg .vcp.no{filter:saturate(.35) brightness(.7)}#cmg .vcm{position:relative;flex:none;width:min(94%,520px);height:24px;border:3px solid #fff;border-radius:14px;background:#2d2752;overflow:hidden}#cmg .vcm i{position:absolute;inset:0 auto 0 0;width:0;background:linear-gradient(90deg,#2fcf76,#b6f04a);transition:width .18s}#cmg .vcm::after{content:"";position:absolute;inset:0 0 0 auto;width:22px;background:conic-gradient(#1d1b3a 25%,#fff 0 50%,#1d1b3a 0 75%,#fff 0) 0 0/9px 9px}
@container cmg (min-aspect-ratio:1/1){#cmg .vcp{grid-template:"l r u" minmax(0,1.7fr) "l r d" minmax(0,1fr) / 1fr 1fr 1.7fr}#cmg .vcp .u svg{width:min(36%,24cqmin,140px)}#cmg .vcp .d svg{width:min(26%,15cqmin,90px)}}`); document.head.append(e);
}
export function ctrl(c) {
  const { el, g, mg, mine, lv, send } = c; css(); estilo();
  if (c.first) {
    el.innerHTML = `<div class="pqst" id="pqst">¡Mira la pantalla!</div><div class="vcm"><i></i></div><div class="vcp">${LETRA.map((q, i) => `<button class="${q}" data-d="${i}" aria-label="${NOM[i]}">${FLE}</button>`).join('')}</div>`; g.j = Date.now() % 1e9; g.pu = [];
    const di = (d, h) => send({ g: mg.n, k: 'vc', d, j: g.j, h }, true);
    el.querySelectorAll('.vcp button').forEach((b) => { const d = +b.dataset.d; holdBtn(b, () => { g.pu = g.pu.filter((q) => q !== d).concat(d); g.j++; di(d, 1); vibrate(10); }, () => { g.pu = g.pu.filter((q) => q !== d); const q = g.pu[g.pu.length - 1]; di(q ?? d, q === undefined ? 0 : 1); }); });
    di(-1, 0);
  }
  if (!lv) return; const y = (lv.ca || []).find((x) => x[0] === mine.id); if (!y) return; const [, f, q, pos] = y;
  if (g.f !== f) { g.f = f; el.querySelector('.vcm i').style.width = `${Math.round((f / (lv.q || 1)) * 100)}%`; }
  if (g.q !== q) { if (q === 1) vibrate([140, 60, 140]); else if (q === 3) vibrate([60, 40, 60, 40, 220]); else if (q === 4) vibrate([50, 40, 50]); g.q = q; el.querySelector('.vcp').classList.toggle('no', q === 1 || q === 2 || q === 3); }
  const jug = lv.ph === 'go' || lv.ph === 'prac';
  estado(el, lv.ph === 'end' && q !== 3 ? 'Mira la pantalla' : q === 3 ? `¡Has llegado! ${pos}.º` : q === 1 ? '¡Ay! Vuelves a la hierba' : q === 2 ? 'Te lleva el globo' : q === 4 && jug ? '¡Estampida! ¡Sal de ahí!' : jug ? '¡Cruza hasta el arco!' : 'Un toque, un salto', q === 1 || (q === 4 && jug) ? 'mal' : q === 3 || jug ? 's' : '');
}

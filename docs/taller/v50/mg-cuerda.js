// Suelta el cofre (todos contra el cangrejo gigante): se quiere llevar al mar un cofre atado a una cuerda, y desde la playa se tira del otro cabo. Alrededor del cofre se van cerrando
// aros amarillos al compás de un tambor: hay que pulsar TIRA justo cuando se cierran. Con el aro rosa es él quien pega el estirón, y hay que dejar el botón pulsado hasta que se pase.
// Si todos aciertan de lleno a la vez, el tirón es más fuerte. Se le gana si el cofre llega al círculo verde de la arena antes de que acabe el tiempo.
//   · Cada toque cuenta con la hora que apunta el móvil (el reloj común), no con la de llegada: el retraso de la red no estropea el compás.
//   · Los aros caen siempre en los huecos de la canción, que va más deprisa según avanza la partida (sigueMusica).
import * as THREE from './vendor/three.module.min.js';
import { bag, motes, paint, skin, D } from './mg-mates.js';
import { animateAnimal, textSprite } from './scene.js';
import { sfx, tone, hiss, sigueMusica } from './sfx.js';
import { rand, clamp, lerp, gauss, vibrate, wait, holdBtn, nowMs, hostNow, toLocal, clockOk } from './mgkit.js';
import { css, splats, trot, estado, aviso } from './mgequipo.js';
import { SOL, lisa, disco, isla, pintaArena, figuras, nivel, partido, camara, suelta } from './mgisla.js';
import { decorado, cieloCoco, gaviotas, LUZ } from './decor.js';
import { css as cssJ, jefe, vida, barra, ponBarra, premio, ruge } from './mgjefe.js';
import { hacia } from './cangrejon.js';

const TOPE = 70, LARGO = 4.2, ORILLA = 1.3, BIEN = 0.34, CLAVA = 0.16;   // tiempo, lo que hay del centro al círculo verde, dónde empieza el agua, y a qué distancia del compás vale un toque o es perfecto (s)
const FUERZA = 0.0785, TODOS = 0.028, MAR = 0.03, ESTIRON = 0.13, HUECO = 1.62;   // lo que mueve el cofre (de -1 a 1) un tirón de todos, el añadido si lo clavan todos, y lo que se lo lleva el cangrejo por segundo, siempre y en sus estirones; y los metros que hay entre una persona y la siguiente
const COMPAS = ['tt', 'tt', 'tt', 'h', 'tt', 'td', 'tt', 'h', 'td', 'tt', 'td', 'h', 'td', 'td', 'tt', 'h'];   // compases: tt dos tirones, td tirón y doble tirón, h estirón del cangrejo
const suelo = (x) => { const k = clamp((x - ORILLA + 0.3) / 2.6, 0, 1); return -0.34 * k * k * (3 - 2 * k); };

export async function play(stage, info) {
  css(); cssJ();
  const S = stage.scene, lv = nivel(info), world = new THREE.Group(), clock = { value: 0 }, sp0 = splats(stage), splat = (x, ...q) => sp0(x + world.position.x, ...q), warn = aviso(stage), barraV = vida(stage), N = info.pl.length;
  S.background = new THREE.Color('#bfe6ff'); S.add(world); cieloCoco(world); gaviotas(world, clock, 9, -28);
  // ---------- La playa, a la izquierda, y el mar, a la derecha ----------
  const X0 = ORILLA - 13; { const g = new THREE.Group(); g.position.x = X0; world.add(g); isla(g, clock, 13, 6.4, 4.4); const m = new THREE.Mesh(new THREE.PlaneGeometry(21, 9.6).rotateX(-Math.PI / 2), skin(paint(1680, 768, (c, w, h) => { pintaArena(c, w, h, '#ffe2a0', 41); c.strokeStyle = 'rgba(186,120,62,.34)'; c.lineWidth = 6; c.lineCap = 'round'; for (const y of [0.43, 0.47, 0.53, 0.57]) { c.beginPath(); for (let x = 0.2; x < 0.98; x += 0.02) c.lineTo(x * w, (y + Math.sin(x * 40 + y * 90) * 0.006) * h); c.stroke(); } }), { suelo: true })); m.position.set(1.6, 0.004, 0.4); g.add(m); }
  { const d = decorado(LUZ.dia, 47); d.prado(-13, -4.4, 4.4, 2.6).palmera(-12.4, -4.6, 5.6, 1.1, 0.5, 1.2).palmera(-9.4, -5.2, 4.8, 1, 0.9, 1.05).palmera(-5.6, -4.9, 5.2, 0.9, 0.3, 1.1).totem(-10.8, -3.4, 0.5, 1).antorcha(-7.2, -3.6, 1.7).antorcha(0, -3.9, 1.7).mata(-11.2, -4.6, 1, 0, 2).mata(-6.6, -4.7, 0.9, 0, 1).roca(-4, -4.7, 1.2).barril(-8.2, -3.9, 0.9).caja(-8.9, -4.3, 0.8).flores(-10.2, -4.2, 0.9, 7);
    d.sombrilla(-11.4, 3.6, '#ff4d6d', '#fff6e6').toalla(-9.7, 4.2, 0.3).castillo(-3.4, 4.3, 0.9).cubo(-2.2, 4.1, '#2f9bff').conchas(-6.5, 4.4, 2.2, 9).estrella(-5.1, 3.9, 0.3, '#ff7f6a').estrella(-0.8, 3.7, 0.26, '#ffb347');
    d.isla(8, -17, 3.2).penon(8, -17.4, 5, 5.6, 3.6, 0, 5).penon(16, -12, 3.6, 4.4, 3, 0, 5).velero?.(1.6, -15, 0.9); d.boya(12.4, 3.6).boya(4.4, 4.6).horizonte(-46, 1, -0.4); d.mete(world, clock); }
  world.add(motes(clock, { n: 24, box: [-13, 12, 0.3, 6, -5, 4], vel: [0.35, 0.06, 0], cols: ['#fff6d8', '#ffffff'], alpha: 0.6 }));
  // Dónde hay que llevar el cofre, y dónde se pierde
  const meta = [['#2fcf76', -LARGO], ['#ff3b5c', LARGO]].map(([c, x], i) => { const g = new THREE.Group(), a = new THREE.Mesh(disco, lisa(c, 0.3)), b = new THREE.Mesh(new THREE.RingGeometry(0.88, 1, 40).rotateX(-Math.PI / 2), lisa(c, 0.95)); a.scale.setScalar(1.7); b.scale.setScalar(1.7); b.position.y = 0.015; g.add(a, b); g.position.set(x, i ? -0.36 : 0.03, 0); world.add(g); return { g, a, b }; });
  { const B = bag(SOL); for (const s of [-1, 1]) B.add(D.pole, '#c98a4a', [-LARGO + s * 0.2, 0.85, -1.9 + (s > 0 ? 0 : 3.8)], [0.07, 1.7, 0.07]).add(D.cone, '#2fcf76', [-LARGO + s * 0.2 + 0.4, 1.46, -1.9 + (s > 0 ? 0 : 3.8)], [0.3, 0.86, 0.05], [0, 0, -Math.PI / 2]); world.add(suelta(B.mesh({ ink: 0.003 }))); }
  // ---------- El tambor ----------
  const tam = new THREE.Group(), mazo = new THREE.Group(); tam.position.set(-2.4, 0, -3.5); world.add(tam); { const B = bag(SOL); B.add(D.cyl, '#b0582f', [0, 0.62, 0], [0.92, 1.2, 0.92], null, { low: '#7c3818' }).add(D.cyl, '#fff0d0', [0, 1.25, 0], [0.98, 0.1, 0.98]).add(D.cyl, '#2fb8b0', [0, 1.08, 0], [0.99, 0.14, 0.99]).add(D.cyl, '#ffd23f', [0, 0.18, 0], [0.97, 0.14, 0.97]); for (let i = 0; i < 8; i++) { const a = i * 0.785; B.add(D.pole, '#ffe9b8', [Math.cos(a) * 0.94, 0.64, Math.sin(a) * 0.94], [0.05, 0.86, 0.05], [0, 0, 0]); } tam.add(suelta(B.mesh({ ink: 0.003 }))); const M = bag(SOL); M.add(D.pole, '#8a5a34', [0, 0, 0.75], [0.07, 1.5, 0.07], [Math.PI / 2, 0, 0]).add(D.ball, '#ff5a6e', [0, 0, 0], 0.27); const mm = suelta(M.mesh({ ink: 0.003 })); mm.position.z = -1.5; mazo.add(mm); mazo.position.set(0, 1.5, 1.5); tam.add(mazo); }
  // ---------- El cofre, la cuerda y el cangrejo ----------
  const cof = new THREE.Group(), tapa = new THREE.Group(), oro = new THREE.Group(); world.add(cof); { const B = bag(SOL); B.add(D.box, '#a8622e', [0, 0.45, 0], [1.75, 0.9, 1.15], null, { low: '#7a4420' }); for (const x of [-0.62, 0, 0.62]) B.add(D.box, '#ffc83a', [x, 0.46, 0], [0.16, 0.95, 1.21]); B.add(D.box, '#ffc83a', [0, 0.86, 0], [1.81, 0.12, 1.21]).add(D.box, '#e0922a', [0, 0.72, 0.62], [0.34, 0.4, 0.1]).add(D.dot, '#3a2410', [0, 0.7, 0.68], 0.07); cof.add(suelta(B.mesh({ ink: 0.0032 }))); const T = bag(SOL), g = new THREE.CylinderGeometry(0.575, 0.575, 1.75, 14, 1, false, 0, Math.PI); T.add(g, '#b86d34', [0, 0, 0.575], 1, [0, 0, Math.PI / 2], { low: '#8a4f26' }); for (const x of [-0.62, 0, 0.62]) T.add(new THREE.CylinderGeometry(0.61, 0.61, 0.16, 14, 1, false, 0, Math.PI), '#ffc83a', [x, 0, 0.575], 1, [0, 0, Math.PI / 2]); const tm = suelta(T.mesh({ ink: 0.0032 })); tapa.add(tm); tapa.position.set(0, 0.92, -0.575); cof.add(tapa); const O = bag(SOL); for (let i = 0; i < 26; i++) O.add(D.cyl, i % 3 ? '#ffd23f' : '#ffb52a', [rand(-0.68, 0.68), 0.92 + rand(0, 0.24), rand(-0.4, 0.4)], [0.17, 0.06, 0.17], [rand(-0.6, 0.6), 0, rand(-0.6, 0.6)]); oro.add(suelta(O.mesh({ ink: 0.0024 }))); oro.visible = false; cof.add(oro); }
  const NS = 86, cuG = bag(SOL); cuG.add(D.pole, '#e8c07a', [0, 0, 0], [0.085, 0.3, 0.085], [0, 0, 0.5], { low: '#b98a48' }); const cuM = new THREE.MeshBasicMaterial({ vertexColors: true }); cuM.userData.outlineParameters = { thickness: 0.003, color: [0.114, 0.106, 0.227], alpha: 1, visible: true }; const cuI = new THREE.InstancedMesh(cuG.geo(), cuM, NS), O3 = new THREE.Object3D(); cuI.frustumCulled = false; world.add(cuI);
  const H = jefe(stage, world, { s: 1.2, y: -0.35, z: -0.9, ry: -0.72, splat }), K = H.K, AG = hacia(-0.93, 0.12, 0.35);
  // ---------- Los aros: el que marca dónde (blanco), los que se cierran y las cuentas de lo que falta por aguantar ----------
  const mira = new THREE.Group(), anillo = (r, g, c, o) => { const m = new THREE.Mesh(new THREE.RingGeometry(r - g, r, 56), lisa(c, o)); m.material.depthTest = false; m.renderOrder = 6; return m; }, blanco = anillo(1.5, 0.15, '#ffffff', 0.95), tinta = anillo(1.55, 0.25, '#1d1b3a', 0.9), aros = [0, 1, 2].map(() => { const m = anillo(1.5, 0.17, '#ffd23f', 1); m.visible = false; mira.add(m); return m; }), llena = new THREE.Mesh(new THREE.CircleGeometry(1.4, 40), lisa('#ffffff', 0)); llena.material.depthTest = false; llena.renderOrder = 5; tinta.renderOrder = 5; mira.add(tinta, blanco, llena); world.add(mira);
  const NB = 28, cuI2 = new THREE.InstancedMesh(new THREE.CircleGeometry(0.13, 12), lisa('#ff4fa0', 1), NB); cuI2.material.depthTest = false; cuI2.renderOrder = 7; cuI2.frustumCulled = false; cuI2.count = 0; mira.add(cuI2);
  // ---------- Quien tira ----------
  const rig = figuras(stage, info, world, 0.88), byPid = new Map(rig.map((r) => [r.p.id, r]));
  const TX = [['¡Perfecto!', '#ffd23f'], ['¡Bien!', '#ffffff'], ['¡Pronto!', '#ff9ab8'], ['¡Tarde!', '#ff9ab8'], ['¡Resbalas!', '#ff9ab8'], ['¡Aguantas!', '#7dffb0']], tx0 = TX.map(([t, c]) => textSprite(t, c, 0.62)); for (const r of rig) { r.tx = tx0.map((s) => { const q = s.clone(); q.visible = false; q.renderOrder = 9; q.userData.s = s.scale.clone(); world.add(q); return q; }); r.a.rotation.order = 'YXZ'; }
  camara(stage, 1.62, 6.6, 17.2, [-0.7, 1.9, -0.6], 1, 1.75);
  // ---------- Estado ----------
  const st = { p: 0, deb: 0, vis: 0, i: 0, ag: null, tq: 0, gol: 0, fin: false, todos: 0, na: 0, nt: 0 }; let notas = [];
  // Las notas de la partida: k 0, un tirón; k 1, un estirón que dura d segundos. h: en qué hueco de la canción cae
  function compone() { const L = []; let t = 2, h = 0; for (let b = 0; t < TOPE + 6; b++) { const e = lerp(0.158, 0.117, Math.min(1, b / 24)), q = COMPAS[b % COMPAS.length], pon = (s, k = 0, n = 0) => L.push({ t: t + s * e, k, d: n * e, h: h + s, dio: new Map(), plan: new Map(), ag: new Map(), ev: false }); if (q === 'h') pon(0, 1, 11); else { pon(0); pon(8); if (q === 'td') pon(12); } t += 16 * e; h += 16; } return L; }
  const J = {
    id: 'cuerda', world, rig, st, H, T: TOPE, clock, ms: 90, titulo: 'Suelta el cofre', sub: 'Todos contra el cangrejo gigante', ayuda: 'Pulsa ¡TIRA! justo cuando se cierra el aro · Con el aro rosa, deja el botón pulsado', ya: '¡A tirar!',
    prepara() {
      notas = compone(); J.notas = notas; Object.assign(st, { p: 0, deb: 0, vis: 0, i: 0, ag: null, tq: 0, gol: 0, fin: false, todos: 0, na: 0, nt: 0, ap: 0 }); warn(''); barraV.pon(0.5, false); H.pon(J.E?.ph === 'intro' || !J.E ? 'sale' : 'lucha'); tapa.rotation.x = 0; oro.visible = false;
      rig.forEach((r) => { Object.assign(r, { pts: 0, h: false, hp: 0, tir: 0, re: 0, sq: 0, lt: 0, lx: 0, ly: 0, pr: 0, fe: false, cl: 0, x: -3.2 - r.i * HUECO, z: r.i % 2 ? -0.36 : 0.36, vx: 0 }); r.a.rotation.set(0, Math.PI / 2, 0); r.tx.forEach((q) => { q.visible = false; }); });
    },
    sale() { if (!info.dedo) { const L = notas.slice(0, 200), T = []; for (const n of L) { T.push([n.t, n.h]); if (n.k) T.push([n.t + n.d, n.h + 11]); } sigueMusica({ n: T.length, faltan: (i) => T[i][0] - J.E.t(), hueco: T.map((q) => q[1]) }); } },
    marca: () => info.teams.map((t) => String(byPid.get(t.ids[0]).pts)), lider: () => { const m = Math.max(...rig.map((r) => r.pts)); return m ? rig.filter((r) => r.pts === m).map((r) => r.ti) : []; }, rec: (r) => r.pts, valor: (id) => byPid.get(id).pts,
    vence: () => st.p <= -1, acaba: () => { st.fi = J.E.t(); return Math.abs(st.p) >= 1; }, dat: () => `${st.p <= -1 ? 'vencido' : 'se escapa'} en ${(st.fi || 0).toFixed(0)} s, cofre ${st.p.toFixed(2)}, ${rig.map((r) => r.pts).join('-')}, clavados ${rig.map((r) => r.cl).join('-')}, todos ${st.na}/${st.nt}`,
    vivo: () => { const n = notas[st.i], t0 = nowMs() - J.E.t() * 1000; return { be: J.E.go && n ? [Math.round(t0 + n.t * 1000), n.k, Math.round(n.d * 1000)] : 0, vi: Math.round((st.p + 1) * 50), re: rig.map((r) => [r.p.id, r.sq, r.lt]) }; },
    final: (rank) => (rank.ok ? { big: '¡Cofre a salvo!', sub: 'Habéis podido con el cangrejo' } : { big: '¡Se lleva el cofre!', sub: st.p >= 1 ? 'Ha tirado más fuerte' : 'Se ha acabado el tiempo' }),
    async cierre() {
      sigueMusica(null); warn(''); st.fin = true; mira.visible = false; const ok = st.p <= -1; if (ok) { H.pon('ko'); sfx.kcheer(); for (const r of rig) r.fe = true; st.ap = 0.001; await wait(700); sfx.chest(); premio({ x: cof.position.x, z: -1 }, splat); await wait(2300); } else { H.pon('huye'); st.llev = 0.001; await wait(2700); }
    }, quita() { sigueMusica(null); }, sim, pinta,
  };
  const TIRON = (r, q) => { st.deb -= (FUERZA * (0.93 + 0.035 * N) * q) / N; r.tir = 1; };   // con más gente cuesta más ir a la vez
  function letra(r, i) { r.tx.forEach((q, k) => { q.visible = k === i; }); r.lx = 0.95; r.sq++; r.lt = i; }
  // Un toque: r tira en el segundo tt de la partida
  function toca(r, tt) {
    if (r.re > 0 || !J.E.go) return; let m = null; for (let i = Math.max(0, st.i - 2); i < notas.length && notas[i].t < tt + 1.4; i++) { const n = notas[i], d = Math.abs(n.t - tt); if (n.k === 0 && !n.ev && !n.dio.has(r) && d <= BIEN && (!m || d < m.d)) m = { n, d }; }
    if (m) { const ok = m.d <= CLAVA; m.n.dio.set(r, ok ? 3 : 2); r.pts += ok ? 3 : 2; if (ok) r.cl++; TIRON(r, ok ? 1 : 0.6); letra(r, ok ? 0 : 1); if (ok) tone(620 + r.i * 90, 0.09, 'triangle', 0.11, 0, 900 + r.i * 90); else tone(420, 0.07, 'triangle', 0.09, 0, 520); return; }
    const s = notas.find((n) => n.k === 1 && !n.ev && tt > n.t - 0.75 && tt < n.t + n.d); if (s) return;   // para el estirón del cangrejo vale con tenerlo pulsado
    const v = notas.find((n) => n.k === 0 && !n.dio.has(r) && n.t > tt); r.re = 0.5; st.deb += 0.006; letra(r, v && v.t - tt < 0.62 ? 2 : 3); tone(170, 0.12, 'square', 0.06, 0, 110);
  }
  info.input = (pid, mi) => {
    const r = byPid.get(pid); if (!r || r.p.bot || mi?.k !== 'cu' || !J.E.go) return; const s = Number(mi.s) || 0; if (s <= (r.vs || 0) && s > 1) return; r.vs = s; const n = nowMs(), at = Number(mi.t) || 0, hace = at > 0 ? clamp((n - at) / 1000, 0, 0.6) : 0.06;
    r.h = mi.e === 1; if (r.h) toca(r, J.E.t() - hace);
  };
  info.onSeat = (pid) => { const r = byPid.get(pid); if (r) { r.h = false; r.vs = 0; } };
  // Lo que hace un bot con cada aro: a qué hora toca (o si se le pasa)
  const plan = (r, n) => { const L = lv(r.p); if (!n.plan.has(r)) n.plan.set(r, Math.random() < [0.17, 0.1, 0.03][L] ? null : n.t + (n.k ? rand(0, [0.5, 0.3, 0.12][L]) : clamp(gauss() * [0.165, 0.12, 0.075][L], -0.33, 0.33))); return n.plan.get(r); };
  function sim(dt, t) {
    while (notas[st.i] && t > notas[st.i].t + notas[st.i].d + 0.05) st.i++;
    for (const r of rig) { r.re -= dt; r.hp -= dt; if (!r.p.bot) continue; r.h = r.hp > 0; for (let i = Math.max(0, st.i - 1); i < Math.min(notas.length, st.i + 3); i++) { const n = notas[i], q = plan(r, n); if (q === null || n.ev || t < q) continue; if (n.k === 0 && !n.dio.has(r) && !n.plan.dado?.has(r)) { (n.plan.dado ||= new Set()).add(r); r.hp = 0.15; toca(r, q); } else if (n.k === 1 && t < n.t + n.d) r.h = true; } }
    // Cada nota, cuando ya no puede llegar ningún toque más
    for (let i = Math.max(0, st.i - 3); i < notas.length && notas[i].t < t + 0.1; i++) {
      const n = notas[i]; if (n.ev) continue;
      if (n.k === 0) { if (t < n.t + BIEN + 0.14) continue; n.ev = true; st.nt++; for (const r of rig) if (!n.dio.has(r)) { if (r.re <= 0 && r.lx <= 0) letra(r, 3); r.tir = Math.min(r.tir, 0); } if (rig.every((r) => n.dio.get(r) === 3)) { st.na++; st.deb -= TODOS; st.todos = 1; warn(N > 1 ? '¡Todos a una!' : ''); sfx.sparkle(); H.sacude = 0.5; K.golpe(); J.envia?.(true); } else if (st.todos > 0) { st.todos = 0; warn(''); } continue; }
      if (t < n.t) continue;
      if (!n.sue) { n.sue = true; ruge(0.8); H.sacude = 1; st.ag = n; } if (t < n.t + n.d) { const pas = t - n.t; let h = 0; for (const r of rig) if (r.h) { n.ag.set(r, (n.ag.get(r) || 0) + dt); h++; } if (pas > 0.32) st.deb += ESTIRON * dt * (1 - h / N); continue; }
      if (t < n.t + n.d + 0.08) continue; n.ev = true; st.ag = null; warn(''); for (const r of rig) { const f = clamp(((n.ag.get(r) || 0) + 0.32) / n.d, 0, 1); if (f > 0.9) { r.pts += 3; letra(r, 5); tone(520, 0.12, 'triangle', 0.1, 0, 780); } else if (f > 0.55) { r.pts += 1; letra(r, 1); } else { letra(r, 4); r.re = 0.35; } } J.envia?.(true);
    }
    // Avisos: el estirón se anuncia un poco antes
    const s = notas.find((n) => n.k === 1 && !n.ev && n.t - t < 1.15 && t < n.t + n.d); if (s && !s.av) { s.av = true; st.todos = 0; warn('¡Aguantad! No soltéis el botón'); tone(330, 0.16, 'square', 0.1, 0, 250); tone(330, 0.16, 'square', 0.1, 0.2, 250); J.envia?.(true); }
    st.deb += MAR * (1 + 0.45 * Math.max(0, -st.p)) * dt; const m = st.deb * (1 - Math.exp(-dt * 7)); st.deb -= m; st.p = clamp(st.p + m, info.dedo ? -0.72 : -1, info.dedo ? 0.6 : 1); if (Math.abs(st.p) < 1) barraV.pon((st.p + 1) / 2, false); else barraV.pon(st.p > 0 ? 1 : 0);
    // El tambor
    for (let i = Math.max(0, st.i - 1); i < Math.min(notas.length, st.i + 2); i++) { const n = notas[i]; if (!n.tam && t >= n.t) { n.tam = true; st.tq = 1; tone(n.k ? 74 : 104, 0.24, 'sine', 0.34, 0, n.k ? 30 : 44); hiss(0.05, 0.1, 'lowpass', 1300); } }
  }
  // ---------- Dibujo ----------
  const V = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), D3 = new THREE.Vector3();
  function pinta(dt, t) {
    barraV.paso(dt); const T = J.E.t(), go = J.E.go; st.vis = lerp(st.vis, st.p, Math.min(1, dt * 12)); st.tq = Math.max(0, st.tq - dt * 4.5); let cx = st.vis * LARGO, hun = 0, abre = 0; world.position.x = -cx * 0.4;
    if (st.fin && st.ap) { st.ap += dt; abre = clamp((st.ap - 0.35) * 2.2, 0, 1); } if (st.fin && st.llev) { st.llev += dt; const k = clamp((st.llev - 1.5) / 0.9, 0, 1); cx += k * 3.4; hun = k * k * 3; }
    const cy = suelo(cx) - hun, agu = st.ag && go, tie = agu ? 1 : 0.4 + 0.6 * Math.max(...rig.map((r) => r.tir), 0); cof.position.set(cx, cy + Math.abs(Math.sin(cx * 5)) * 0.04, 0); cof.rotation.z = Math.sin(cx * 4) * 0.035 + (agu ? Math.sin(t * 34) * 0.02 : 0); cof.rotation.y = Math.sin(cx * 1.7) * 0.05; tapa.rotation.x = -abre * 1.9; oro.visible = abre > 0;
    H.x = cx + 7.3; if (H.fase === 'lucha') { K.vel = 14; K.furia = clamp(0.35 - st.p * 0.7 + (agu ? 0.5 : 0), 0, 1); K.boca = agu ? 0.9 + 0.1 * Math.sin(t * 20) : st.p < -0.5 ? 0.35 : 0; K.tiembla = agu ? 0.5 : 0; K.mira.set(cx, 1, 0.6); const q = Math.sin(t * 9) * 0.07 * tie; for (const i of [0, 1]) H.mano(i, cx + 3.2 + i * 0.95 + (agu ? 0.35 : 0), 1.32 + q - i * 0.12, i ? -0.34 : 0.42, AG, 0.06); H.rx += ((agu ? -0.26 : -0.08) - H.rx) * 0.1; } else K.tiembla = 0;
    if (H.fase === 'sale') { K.vel = 9; } H.paso(dt, t);
    // La cuerda: de la última persona al cofre y del cofre a las pinzas
    const xa = cx - 3.2 - (N - 1) * HUECO - 1.5, xb = H.fase === 'lucha' ? cx + 4.3 : cx + 1.9; let n = 0; const com = (1 - tie) * 0.24, pt = (x) => { const y1 = cy + 0.62; if (x < cx - 0.9) { const k = (x - xa) / (cx - 0.9 - xa), al = 1.02 + suelo(x) * 0.7; return [lerp(k < 0.12 ? lerp(0.05, al, k / 0.12) : al, y1, clamp((k - 0.72) / 0.28, 0, 1)) - com * Math.sin(Math.min(1, k) * Math.PI * 3) * 0.25, 0]; } if (x > cx + 0.9) { const k = (x - cx - 0.9) / Math.max(0.1, xb - cx - 0.9); return [H.fase === 'lucha' ? lerp(y1, 1.26, k) - com * Math.sin(k * Math.PI) * 0.8 : lerp(y1, suelo(x) + 0.05, Math.min(1, k * 1.5)), 0]; } return [y1, 0]; };
    for (let x = xa; x < xb && n < NS; x += 0.2) { if (x > cx - 0.88 && x < cx + 0.7) { x = cx + 0.75; continue; } const [y] = pt(x), [y2] = pt(x + 0.2); D3.set(0.2, y2 - y, 0).normalize(); O3.position.set(x + 0.1, (y + y2) / 2 + (st.tq + (agu ? 0.5 : 0)) * Math.sin(x * 9 + t * 60) * 0.018, 0); O3.quaternion.setFromUnitVectors(Y, D3); O3.scale.set(1, 1, 1); O3.updateMatrix(); cuI.setMatrixAt(n++, O3.matrix); } cuI.count = n; cuI.instanceMatrix.needsUpdate = true;
    // Quien tira
    for (const r of rig) {
      const u = r.u, x0 = r.a.position.x, x = cx - 3.2 - r.i * HUECO, fe = r.gana || r.fe, sien = r.re > 0 && go; r.tir = Math.max(0, r.tir - dt * 3); r.x = x; const y = suelo(x) * 0.8, v = dt > 0 ? (x - x0) / dt : 0; animateAnimal(r.a, t + r.i, 0, fe ? 2 : sien ? -1 : 0, 0); u.rig.position.y = 0;
      if (fe) { r.a.position.set(x, y + Math.abs(Math.sin(t * 8 + r.i)) * 0.4, r.z); r.a.rotation.set(0, lerp(r.a.rotation.y, 0.2, Math.min(1, dt * 6)), 0); } else if (st.fin) { const k = clamp(st.llev * 2.2, 0, 1); r.a.position.set(x + k * 0.9 - (cx - st.vis * LARGO), y, r.z); r.a.rotation.set(k * 1.35, Math.PI / 2, 0); } else {
        trot(r, u, dt, Math.min(3, Math.abs(v)) * (v < 0 ? 1 : 0.6)); const ag = agu && r.h, lean = sien ? 0.42 : ag ? -0.62 + Math.sin(t * 38 + r.i) * 0.03 : agu ? 0.22 : -0.2 - 0.5 * r.tir * r.tir; r.li = lerp(r.li || 0, lean, Math.min(1, dt * 16)); r.a.position.set(x + r.li * 0.28 - r.tir * 0.1, y, r.z); r.a.rotation.set(r.li, Math.PI / 2 + (r.z > 0 ? 0.24 : -0.02), 0); u.arms[0].rotation.set(-1.45 - r.li * 0.5, 0, 0.12); u.arms[1].rotation.set(-1.45 - r.li * 0.5, 0, -0.12);
        if (agu && !r.h && T > st.ag.t + 0.35) { r.pol = (r.pol || 0) - dt; if (r.pol <= 0) { r.pol = 0.12; splat(x + 0.4, 0.08, r.z, x > ORILLA ? '#d8f8ff' : '#f3cf86', 4, 0.7); } }
      }
      r.sh.position.set(r.a.position.x, y + 0.03, r.z); r.sh.visible = true; r.star.visible = sien; r.star.rotation.y = t * 7; r.tag.visible = r.lx <= 0; if (r.lx > 0) { r.lx -= dt; const k = 0.95 - r.lx, s = k < 0.12 ? k / 0.12 * 1.15 : Math.max(1, 1.15 - (k - 0.12) * 1.4), q = r.tx[r.lt]; q.position.set(x, 2.5 + k * 0.45 + (r.i % 2) * 0.34, r.z + 0.5); q.position.y += 0.3; q.scale.copy(q.userData.s).multiplyScalar(s * (N > 3 ? 0.9 : 1)); if (r.lx <= 0 || st.fin) q.visible = false; }
    }
    // Los aros alrededor del cofre
    if (!st.fin) mira.visible = go || J.E.ph === 'count'; mira.position.set(cx, cy + 0.75, 0.9); mira.quaternion.copy(stage.camera.quaternion); let na = 0; const lle = agu ? clamp(1 - (T - st.ag.t) / st.ag.d, 0, 1) : 0;
    for (const m of aros) m.visible = false; if (go) for (let i = Math.max(0, st.i - 1); i < notas.length && na < 3; i++) { const n2 = notas[i], f = n2.t - T; if (f > 1.15) break; if (f < 0) continue; const m = aros[na++]; m.visible = true; m.scale.setScalar(1 + f * 1.7); m.material.color.set(n2.k ? '#ff4fa0' : '#ffd23f'); m.material.opacity = clamp((1.15 - f) * 4, 0, 1); }
    blanco.material.color.set(agu ? '#ff9ac8' : '#ffffff'); llena.material.opacity = Math.max(st.tq * 0.45, 0); llena.material.color.set(agu ? '#ff4fa0' : '#fff3b0'); const b = Math.ceil(lle * NB); cuI2.count = b; for (let i = 0; i < b; i++) { const a = Math.PI / 2 + (i / NB) * Math.PI * 2; O3.position.set(Math.cos(a) * 1.92, Math.sin(a) * 1.92, 0); O3.quaternion.identity(); O3.scale.setScalar(1); O3.updateMatrix(); cuI2.setMatrixAt(i, O3.matrix); } if (b) cuI2.instanceMatrix.needsUpdate = true; mira.scale.setScalar(1 + st.tq * 0.06);
    // El tambor y su mazo: sube mientras se cierra el aro y baja justo al compás
    const px = notas[st.i], f = go && px ? clamp(px.t - T, 0, 0.6) : 0.4; mazo.rotation.x = f < 0.12 ? f * 5 : Math.min(0.95, 0.6 + (f - 0.12)); const e = st.tq * st.tq; tam.scale.set(1 + e * 0.07, 1 - e * 0.09, 1 + e * 0.07);
    meta.forEach((m, i) => { const k = 1 + Math.sin(t * 5 + i) * 0.035; m.b.scale.setScalar(1.7 * k); m.a.material.opacity = 0.22 + 0.12 * Math.sin(t * 5 + i) + (i ? Math.max(0, st.p) : Math.max(0, -st.p)) * 0.2; }); void V;
  }
  return partido(stage, info, J);
}

// ---------- Mando: un botón enorme con el mismo aro que se ve en la pantalla ----------
export function ctrl(c) {
  const { el, g, mg, mine, lv, send } = c; css(); cssJ();
  if (c.first) {
    el.innerHTML = `<div class="pqst" id="pqst">¡Mira la pantalla!</div>${barra('Fuerza del cangrejo')}<button class="pqbig" id="cubt" style="--a:#7ff0a0;--b:#138a48"><span class="pqr" id="cuar"></span><span id="cutx">¡TIRA!</span></button>`; g.s = 0;
    const da = (e, ev) => { const pn = performance.now(), at = ev && ev.timeStamp > 0 && pn - ev.timeStamp >= 0 && pn - ev.timeStamp < 250 ? pn - ev.timeStamp : 0; send({ g: mg.n, k: 'cu', s: ++g.s, e, t: clockOk() ? Math.round(hostNow() - at) : 0 }, true); };
    holdBtn(el.querySelector('#cubt'), (e) => { da(1, e); vibrate(14); }, (e) => da(0, e)); const ar = el.querySelector('#cuar');
    const tick = () => { g.raf = requestAnimationFrame(tick); const f = g.be ? (g.be[0] - nowMs()) / 1000 : 9; if (f > 1.15 || f < -0.12) { ar.style.opacity = 0; return; } ar.style.opacity = Math.min(1, (1.15 - f) * 3).toFixed(2); ar.style.borderColor = g.be[1] ? '#ff9ac8' : '#ffe27a'; ar.style.transform = `translate(-50%,-50%) scale(${(0.86 + Math.max(0, f) * 0.95).toFixed(3)})`; }; tick(); c.onLeave(() => cancelAnimationFrame(g.raf));
  }
  if (!lv) return; const jug = lv.ph === 'go' || lv.ph === 'prac', be = jug && Array.isArray(lv.be) && clockOk() ? [toLocal(lv.be[0]), lv.be[1], lv.be[2]] : null; g.be = be; ponBarra(el, (lv.vi ?? 50) / 100);
  const k1 = jug && Array.isArray(lv.be) && lv.be[1] === 1, bt = el.querySelector('#cubt'), tx = el.querySelector('#cutx'), t1 = k1 ? '¡AGUANTA!' : '¡TIRA!'; if (tx.textContent !== t1) { tx.textContent = t1; bt.style.setProperty('--a', k1 ? '#ff9ac8' : '#7ff0a0'); bt.style.setProperty('--b', k1 ? '#c21f6c' : '#138a48'); if (k1) vibrate([40, 40, 40]); }
  const m = (lv.re || []).find((q) => q[0] === mine.id) || [0, 0, 0]; if (m[1] !== g.sq) { g.sq = m[1]; g.lt = m[2]; g.ta = performance.now(); if (m[2] === 0 && jug) vibrate(24); }
  const re = performance.now() - (g.ta || -9e9) < 700 ? g.lt : -1, T = ['¡Perfecto!', '¡Bien!', '¡Pronto!', '¡Tarde!', '¡Resbalas!', '¡Aguantas!']; estado(el, !jug ? '¡Mira la pantalla!' : k1 ? 'Deja el botón pulsado' : re >= 0 ? T[re] : 'Pulsa cuando se cierre el aro', !jug ? '' : k1 || re === 0 || re === 1 || re === 5 ? 's' : re >= 2 ? 'mal' : '');
}

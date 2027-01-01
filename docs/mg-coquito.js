// Coquito inglés (todos contra todos o 1 contra 1): 30 metros hasta el coco dorado, a 1 metro por segundo pulsado. La tortuga tarda en girarse
// lo que le da la gana, de 1 a 6 segundos. Empieza a volverse y unas veces acaba de girarse y otras era un amago: las dos empiezan igual. Y de vez
// en cuando se gira de golpe, sin tiempo para reaccionar. Mientras mira, a quien se mueva lo echa 3 metros atrás. Gana quien antes toque su coco.
// Versión sorpresa «Dos tortugas» (mg.vr = 1): vigilan dos, y cada una se gira cuando quiere.
import * as THREE from './vendor/three.module.min.js';
import { bag, palmTree, turned, tube, motes, paint, skin, D } from './mg-mates.js';
import { animateAnimal, mesh } from './scene.js';
import { sfx, tone, hiss } from './sfx.js';
import { rand, clamp, lerp, vibrate, holdBtn } from './mgkit.js';
import { css, splats, trot, giro, estado, aviso } from './mgequipo.js';
import { SOL, lisa, isla, cielo, pintaArena, cosas, figuras, nivel, partido, letreros } from './mgisla.js';
import { decorado, cieloCoco, gaviotas, LUZ, PAL } from './decor.js';
import { setInterval, clearInterval } from './reloj.js';

const LARGO = 30, Z0 = 15, ZF = Z0 - LARGO, TOPE = 100, VEL = 1, ATRAS = 3;   // metros de recorrido (1 unidad = 1 metro), salida, meta, segundos, metros por segundo y metros que se retrocede
const GIRA = 0.2, GRACIA = 0.12, HX = 7.6, HZ = 19;   // lo que tarda en acabar de girarse, margen del aviso del móvil y medio lado de la isla
const DE_GOLPE = 0.2, AMAGO = 0.36;   // de cada giro, cuántas veces es de golpe y, de los demás, cuántas veces es un amago
// Lo que se queda de espaldas: a veces 1 segundo (y puede repetirlo), a veces 2 o 3 y a veces 5 o 6
const espera = (o) => { const q = Math.random(); if (q < (o.corta > 0 && o.corta < 3 ? 0.45 : 0.27)) { o.corta++; return rand(0.85, 1.2); } o.corta = 0; return q < 0.7 ? rand(2, 3.6) : rand(5, 6.2); };
// Lo que tarda en decidirse, ya medio girada: igual si luego se gira que si es un amago
const dudando = () => (Math.random() < 0.3 ? rand(0.8, 1.25) : rand(0.4, 0.55));

export async function play(stage, info) {
  css();
  const { pl, mg } = info, S = stage.scene, DOS = mg.vr === 1, lv = nivel(info), world = new THREE.Group(), clock = { value: 0 }, N = pl.length, splat = splats(stage), warn = aviso(stage), let3 = letreros(stage, world);
  S.background = new THREE.Color('#9fe3ff'); S.add(world); isla(world, clock, HX + 3.4, HZ + 2, 4); cieloCoco(world, 'dia', { y: 15, z: -72, w: 270, h: 84 });
  const AN = N < 3 ? 2.6 : 2.1, X = Array.from({ length: N }, (_, i) => (i - (N - 1) / 2) * AN), W = N * AN + 0.5;
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(HX * 2, HZ * 2).rotateX(-Math.PI / 2), skin(paint(1024, 2048, (c, w, h) => { pintaArena(c, w, h, '#ffe2a0', 6); const px = (x) => ((x + HX) / HX / 2) * w, pz = (z) => ((z + HZ) / HZ / 2) * h;
    X.forEach((x, i) => { c.fillStyle = i % 2 ? 'rgba(88,200,120,.5)' : 'rgba(124,220,140,.5)'; c.beginPath(); c.roundRect(px(x - AN / 2 + 0.08), pz(ZF + 0.3), px(AN / 2 - 0.08) - px(-AN / 2 + 0.08), pz(Z0 + 1) - pz(ZF + 0.3), 26); c.fill(); }); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 7; c.setLineDash([26, 22]); for (let i = 0; i <= N; i++) { const x = px((i - N / 2) * AN); c.beginPath(); c.moveTo(x, pz(ZF + 0.4)); c.lineTo(x, pz(Z0 + 1)); c.stroke(); } c.setLineDash([]);
    c.textAlign = 'center'; c.textBaseline = 'middle'; for (let q = 5; q < LARGO; q += 5) { const y = pz(Z0 - q); c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(px(-W / 2), y - 4, px(W / 2) - px(-W / 2), 8); c.font = '900 62px "Lilita One",Nunito,sans-serif'; for (const x of X) { c.save(); c.translate(px(x), y + 58); c.scale(1, 1.5); c.fillStyle = 'rgba(255,255,255,.62)'; c.fillText(`${q}`, 0, 0); c.restore(); } }
    for (const [z, a, b] of [[Z0 - 0.75, '#ffffff', '#ff5f6e'], [ZF + 0.55, '#ffffff', '#1d1b3a']]) for (let i = 0; i < 22; i++) for (let k = 0; k < 2; k++) { c.fillStyle = (i + k) % 2 ? a : b; c.fillRect(px(-W / 2) + (i / 22) * (px(W / 2) - px(-W / 2)), pz(z) + k * 13, (px(W / 2) - px(-W / 2)) / 22 + 1, 14); } }))); m.position.y = 0.005; world.add(m); }
  // ---------- El paseo de la tortuga: setos con flores, gradas con público, arcos de banderines y selva hasta el fondo ----------
  { const d = decorado(LUZ.dia, 12), { B } = d, BO = W / 2 + 0.55; d.horizonte(-46, 1.05, -0.4);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 7; i++) d.prado(s * (BO + 2.6), 14 - i * 5, 3, 3.3);
      for (let i = 0; i < 20; i++) { const z = Z0 - 0.2 - i * 1.52; d.mata(s * BO, z, 0.62, 0, i % 2 ? 1 + i : 0); }
      const q = s * (BO + 1.75); d.grada(q + s * 0.4, 8.2, -s * Math.PI / 2, 5.4, 2).grada(q + s * 0.4, -3.6, -s * Math.PI / 2, 5.4, 2);
      d.palmera(s * (BO + 3.4), 4.4, 4.4, 1, s > 0 ? 0.2 : 2.9, 1.1).palmera(s * (BO + 3.2), -8.4, 4.6, 1, s > 0 ? 0.2 : 2.9, 1.15).palmera(s * (BO + 2.4), 13.6, 4.2, 1, s > 0 ? 0.2 : 2.9, 1.05).arbol(s * (BO + 2.3), 1.2, 0.95, 0, s > 0 ? 1 : 0).arbol(s * (BO + 2.6), -11.2, 1, 0, s > 0 ? 0 : 1).arbol(s * (BO + 3.6), 11.6, 1, 0, s > 0 ? 2 : 0);
      d.roca(s * (BO + 1.4), 4, 0.7).roca(s * (BO + 1.6), -8, 0.75).flores(s * (BO + 1.3), 2.4, 0.7, 7).flores(s * (BO + 1.4), 12, 0.8, 7).flores(s * (BO + 1.3), -9.6, 0.7, 7).helecho(s * (BO + 1.2), -0.2, 0.7).tronco(s * (BO + 1.9), 14.8, 0.4 * s, 1.6).seta(s * (BO + 1.3), 5.2, 0.8);
      d.selva(s * 6.2, -16.4, 3.4, 2, 11, { palm: 0.34 }); for (const z of [Z0 + 0.9, 0.4]) d.mastil(s * (BO + 0.5), z, 3.9);
    }
    d.sombrilla(BO + 1.6, 16.8).toalla(BO + 1, 17.6, 0.3).cubo(-BO - 1.3, 17).banderines([-BO - 0.5, 3.7, 0.4], [BO + 0.5, 3.7, 0.4], 0.6, 16).chiringuito(-BO - 2.4, -14.4, 0.6, 0.85, 'COCO BAR').torre(BO + 2.2, -13.8);
    // Escalón de la tortuga y pedestal del coco dorado
    B.add(turned([[2.9, 0], [2.8, 0.42], [2.5, 0.5], [0.001, 0.5]], 26), PAL.madera[0], [0, 0, ZF - 2.7], [DOS ? 2.1 : 1.35, 1, 0.72], null, { low: PAL.maderaBaja }); d.antorcha(-W / 2 - 0.2, ZF - 1.7, 1.7).antorcha(W / 2 + 0.2, ZF - 1.7, 1.7); d.mete(world, clock); }
  gaviotas(world, clock, 9, -30);
  world.add(motes(clock, { n: 34, box: [-7, 7, 0.4, 5, -17, 17], vel: [0.2, 0.05, 0], cols: ['#ffffff', '#ffe9a0'], leaf: true, alpha: 0.8 }));
  const cocos = X.map((x) => { const g = new THREE.Group(), B = bag(SOL); B.add(D.cyl, '#e8c48a', [0, 0.35, 0], [0.32, 0.7, 0.32], null, { low: '#a87a48' }).add(D.ball, '#ffd23f', [0, 1.02, 0], 0.42, null, { low: '#e08a1a' }).add(D.dot, '#fff6c8', [-0.14, 1.2, 0.3], 0.09); for (const [a, b] of [[-0.1, 0.02], [0.1, 0.02], [0, -0.13]]) B.add(D.dot, '#8a5530', [a, 1.02 + b, 0.4], 0.055); g.add(B.mesh({ ink: 0.0034 })); g.position.set(x, 0, ZF - 0.35); world.add(g); return g; });
  // ---------- Tortugas ----------
  const luzG = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), tortuga = (x, col) => {
    const g = new THREE.Group(), cu = new THREE.Group(), cab = new THREE.Group(), B = bag(SOL), H = bag(SOL); g.position.set(x, 0.5, ZF - 2.8); g.scale.setScalar(DOS ? 1.4 : 1.65);
    B.add(D.ball, '#ffe9b8', [0, 1.05, 0.12], [0.98, 1.15, 0.78], null, { low: '#e0b878' }).add(D.ball, col, [0, 1.2, -0.38], [1.28, 1.42, 0.92], null, { low: '#1c6a44' }); for (const [a, b] of [[0, 0.1], [-0.72, 0.5], [0.72, 0.5], [-0.72, -0.4], [0.72, -0.4], [0, 0.95], [0, -0.75]]) B.add(D.cyl, '#ffd98a', [a * 0.95, 1.2 + b, -1.24 + Math.hypot(a, b) * 0.34], [0.3, 0.12, 0.3], [Math.PI / 2 - b * 0.5, a * 0.5, 0], { low: '#d8a850' });
    for (const s of [-1, 1]) B.add(D.ball, '#7fd08a', [s * 0.62, 0.18, 0.25], [0.42, 0.24, 0.58], null, { low: '#3f9a5c' }).add(D.ball, '#7fd08a', [s * 1.15, 1.05, 0.25], [0.26, 0.6, 0.26], [0, 0, s * 0.5], { low: '#3f9a5c' });
    H.add(D.ball, '#8fdc98', [0, 0.52, 0.08], [0.82, 0.78, 0.76], null, { low: '#4fae6c' }).add(D.ball, '#a8ecae', [0, 0.3, 0.6], [0.42, 0.3, 0.3]).add(D.dot, '#2f6a44', [-0.12, 0.42, 0.87], 0.045).add(D.dot, '#2f6a44', [0.12, 0.42, 0.87], 0.045); for (const s of [-1, 1]) H.add(D.ball, '#ffffff', [s * 0.36, 0.76, 0.56], [0.27, 0.32, 0.2]); H.add(D.ball, '#e8d6b0', [0, 1.2, -0.02], [0.78, 0.2, 0.7]).add(D.ball, '#e8d6b0', [0, 1.36, -0.05], [0.46, 0.34, 0.42]).add(D.cyl, '#ff5f6e', [0, 1.26, -0.04], [0.49, 0.1, 0.46]);
    cu.add(B.mesh({ ink: 0.0034 })); cab.add(H.mesh({ ink: 0.0034 })); const pup = [-1, 1].map((s) => { const m = mesh(D.ball, lisa('#1d1b3a'), [s * 0.34, 0.76, 0.73], [0.12, 0.17, 0.06]); cab.add(m); return m; }), roj = [-1, 1].map((s) => { const m = mesh(D.ball, lisa('#ff3d5a'), [s * 0.36, 0.76, 0.585], [0.28, 0.33, 0.2]); m.visible = false; cab.add(m); return m; }); cab.position.y = 2.05; cu.add(cab); g.add(cu); world.add(g);
    return { g, cu, cab, pup, roj, x, giro: 1, obj: 1, f: 'espalda', t: 0, d: 2, n: 0 }; };
  const tor = DOS ? [tortuga(-3, '#3a9e68'), tortuga(3, '#8a5fd0')] : [tortuga(0, '#3a9e68')], rojo = new THREE.Mesh(new THREE.PlaneGeometry(W, LARGO + 1.4).rotateX(-Math.PI / 2), lisa('#ff2f4a', 0.28)); rojo.position.set(0, 0.03, (Z0 + ZF) / 2 + 0.4); rojo.visible = false; world.add(rojo);
  const rig = figuras(stage, info, world, 0.8), byPid = new Map(rig.map((r) => [r.p.id, r])); let llegan = 0, finT = 0, alerta = 0;
  { const q = stage.el.querySelector('.pqwarn'); if (q) { q.style.left = '25%'; q.style.top = '15%'; } }   // al lado de la tortuga, sin taparle la cara
  // La cámara va detrás del último: así se ven todos y la tortuga, que se va haciendo grande
  let camZ = Z0, camK = 1; const ojo = new THREE.Vector3(), mirar = new THREE.Vector3(), pon = () => stage.setCam(ojo.set(0, 6.9 * camK, camZ + 11.2 * camK), mirar.set(0, 1, camZ - 11.4)); stage.onResize = (asp) => { camK = clamp(1.25 / asp, 1, 1.9); pon(); }; stage.onResize((stage.w || innerWidth) / (stage.h || innerHeight));
  const mirando = () => tor.some((o) => o.f === 'mira'), J = {
    id: 'coquito', world, rig, T: TOPE, clock, ms: 80, titulo: DOS ? '¡Dos tortugas!' : 'Coquito inglés', sub: 'Llega al coco dorado sin que te vean moverte', ayuda: 'Mantén pulsado para avanzar 1 metro por segundo · Si empieza a girarse, puede ser un amago · Si te ve moverte, 3 metros atrás', ya: '¡Un, dos, tres…!',
    prepara() { llegan = 0; finT = 0; alerta = 0; warn(''); tor.forEach((o, i) => Object.assign(o, { f: 'espalda', t: 0, d: 2.2 + i * 1.5, n: 0, corta: 0, seg: 0, obj: 1, giro: 1, pic: 0 })); rig.forEach((r, i) => { Object.assign(r, { x: X[i], z: Z0, v: 0, h: 0, stun: 0, fin: 0, ret: null, pil: 0, bot: 0, bpa: 0, esp: 0 }); r.a.rotation.set(0, Math.PI, 0); }); cocos.forEach((c) => { c.visible = true; }); camZ = Z0; pon(); },
    marca: () => info.teams.map((t) => { const r = byPid.get(t.ids[0]); return r.fin ? `${r.fin}.º` : `${Math.floor(clamp(Z0 - r.z, 0, LARGO) + 0.01)} m`; }), lider: () => { const m = Math.min(...rig.map((r) => r.z)); return m < Z0 - 0.5 && !llegan ? info.teams.map((_, i) => i).filter((i) => byPid.get(info.teams[i].ids[0]).z <= m + 0.01) : []; },
    acaba: () => finT > 0 && J.E.t() > finT, rec: (r) => (r.fin ? r.ft : null), valor: (id) => { const r = byPid.get(id); return r.fin ? 1000 - r.fin : (Z0 - r.z) / LARGO; },
    vivo: () => ({ mi: mirando() ? 2 : tor.some((o) => o.f !== 'espalda') ? 1 : 0, cq: rig.map((r) => [r.p.id, Math.round(clamp(Z0 - r.z, 0, LARGO) * 10) / 10, r.stun > 0 || r.ret ? 1 : 0, r.fin]) }),
    final: (rank) => { const r = byPid.get(info.teams[rank[0]].ids[0]); return { big: rank.pos?.[1] === 1 ? '¡Tablas!' : `¡${r.p.nm} gana!`, sub: r.fin ? 'Ha tocado el coco dorado' : 'Se ha quedado más cerca que nadie' }; }, sim, pinta,
  };
  info.input = (pid, mi) => { const r = byPid.get(pid); if (r && !r.p.bot && mi?.k === 'cq') r.h = mi.h ? 1 : 0; };
  info.onSeat = (pid) => { const r = byPid.get(pid); if (r) r.h = 0; };
  // ---------- Reglas ----------
  function sim(dt, t) {
    for (const o of tor) { o.t += dt; const otra = tor.some((q) => q !== o && q.f !== 'espalda');
      // de espaldas → empieza a volverse (y se lo piensa) → acaba de girarse y mira, o era un amago y sigue de espaldas. A veces, de golpe
      if (o.f === 'espalda') { if (o.t > o.d) { if (!DOS || !otra || Math.random() < 0.15) { o.t = 0; const golpe = o.n > 0 && !o.seg && Math.random() < DE_GOLPE; o.seg = golpe ? 1 : 0; o.am = !golpe && o.n > 0 && Math.random() < AMAGO; if (golpe) { o.f = 'gira'; o.obj = 0; sfx.whoosh(); } else { o.f = 'duda'; o.D = dudando(); o.obj = rand(0.5, 0.6); sfx.swish(); } J.envia?.(true); } else o.d += 0.6; } }
      else if (o.f === 'duda') { if (o.t >= o.D) { o.t = 0; if (o.am) { o.f = 'espalda'; o.obj = 1; o.d = Math.min(espera(o), 3.6); J.envia?.(true); } else { o.f = 'gira'; o.obj = 0; } } }
      else if (o.f === 'gira') { if (o.t > GIRA) { o.t = 0; o.n++; o.f = 'mira'; o.d = rand(0.85, 1.5); tone(150, 0.25, 'sawtooth', 0.1); tone(660, 0.12, 'square', 0.1); J.envia?.(true); } }
      else if (o.t > o.d) { o.f = 'espalda'; o.t = 0; o.obj = 1; o.d = espera(o) * (DOS ? 1.6 : 1); J.envia?.(true); } }
    const mira = tor.some((o) => o.f === 'mira' && o.t > GRACIA);
    for (const r of rig) {
      if (r.fin) { r.v = 0; continue; } r.stun = Math.max(0, r.stun - dt);
      if (r.ret) { r.ret.t += dt / 0.75; const k = Math.min(1, r.ret.t); r.z = lerp(r.ret.a, r.ret.b, k); r.y = Math.sin(k * Math.PI) * 2.3; if (k >= 1) { r.ret = null; r.y = 0; r.stun = 0.55; splat(r.x, 0.2, r.z, '#ffe6b0', 8, 0.8); sfx.kbonk(); } continue; }
      if (r.p.bot) bot(r, dt, t); const cor = r.h && r.stun <= 0; r.v = cor ? Math.min(VEL, r.v + 12 * dt) : Math.max(0, r.v - 9 * dt); r.z -= r.v * dt;
      if (mira && r.v > 0.3 && !J.E.prac) { r.pil++; r.v = 0; r.h = r.p.bot ? 0 : r.h; r.ret = { a: r.z, b: Math.min(Z0, r.z + ATRAS), t: 0 }; let3.pon('¡3 metros atrás!', r.x, 2.9, r.z, '#ff8fa8'); splat(r.x, 1, r.z, '#ffd23f', 9); sfx.error(); tone(200, 0.3, 'square', 0.12, 0, 90); J.envia?.(true); continue; }
      if (mira && r.v > 0.3 && J.E.prac && r.stun <= 0) { let3.pon('¡Te habría visto!', r.x, 2.9, r.z, '#ff8fa8'); r.stun = 0.9; r.v = 0; }
      if (r.z <= ZF + 0.35) { r.z = ZF + 0.35; if (J.E.prac) { r.z = Z0; r.v = 0; continue; } r.fin = ++llegan; r.ft = t; r.v = 0; cocos[r.i].visible = false; let3.pon(`¡${r.fin}.º!`, r.x, 3, r.z, '#ffd23f', 1.2); splat(r.x, 1.2, r.z, '#ffd23f', 18, 1.2); sfx.win(); J.envia?.(true); if (llegan >= N - 1) finT = t + 1.2; else if (llegan === 1) { finT = t + 9; } }
    }
  }
  function bot(r, dt, t) {
    r.bpa -= dt; const L = lv(r.p), pel = tor.some((o) => o.f !== 'espalda');
    // Sueltan cuando la ven moverse, sin saber si es un amago; a veces se la juegan
    if (pel) { if (!r.esp) { r.esp = 1; r.bpa = rand([0.32, 0.26, 0.2][L], [0.8, 0.58, 0.42][L]) + (Math.random() < [0.2, 0.12, 0.07][L] ? 0.6 : 0); } if (r.bpa <= 0) r.h = 0; return; }
    if (r.esp) { r.esp = 0; r.bpa = rand(0.1, 0.4) + [0.4, 0.18, 0.05][L]; } if (r.h && Math.random() < dt * [0.22, 0.1, 0.03][L]) { r.h = 0; r.bpa = rand(0.3, 0.8); } if (r.bpa <= 0) r.h = 1;
  }
  // ---------- Dibujo ----------
  function pinta(dt, t) {
    let3.pinta(dt); const mira = mirando(), avi = mira ? 2 : tor.some((o) => o.f === 'duda') ? 1 : 0; if (avi !== alerta) { alerta = avi; warn(['', '¿SE GIRA?', '¡QUIETOS!'][avi]); const q = stage.el.querySelector('.pqwarn'); if (q) q.style.background = avi === 1 ? '#ff9a2a' : ''; } { const q = rig.filter((r) => !r.fin), u = clamp(q.length ? Math.max(...q.map((r) => r.z)) : ZF + 4, ZF + 4, Z0); camZ = lerp(camZ, u, 1 - Math.exp(-dt * 2.2)); pon(); } rojo.visible = mira; rojo.material.opacity = 0.2 + 0.1 * Math.sin(t * 16);
    for (const o of tor) { o.giro = lerp(o.giro, o.obj, 1 - Math.exp(-dt * (o.f === 'duda' ? 9 : o.f === 'gira' ? 20 : 13))); const a = o.giro * Math.PI; o.cu.rotation.y = a; const ojo = o.f === 'mira'; o.roj.forEach((m) => { m.visible = ojo; }); o.pup.forEach((m, i) => { m.position.x = (i ? 0.34 : -0.34) + (ojo ? Math.sin(t * 5) * 0.09 : 0); m.scale.setScalar(ojo ? 0.12 : 0.13); m.scale.z = 0.06; m.scale.y = ojo ? 0.12 : 0.17; }); o.cab.position.y = 2.05 + (ojo ? 0.22 : 0) + Math.sin(t * 2.4) * 0.03; o.cab.rotation.z = o.f === 'espalda' ? Math.sin(t * 3) * 0.13 : 0; o.cu.scale.y = 1 + 0.02 * Math.sin(t * 2.4); }
    for (const c of cocos) c.rotation.y = Math.sin(t * 1.6 + c.position.x) * 0.5;
    for (const r of rig) {
      const u = r.u; animateAnimal(r.a, r.v > 0 || !mira || r.fin ? t : 0, r.fin && !r.gana ? (t * 1.4) % 1 : 0, r.gana ? 2 : 0, 0.35); r.star.visible = r.stun > 0 || !!r.ret; r.star.rotation.y = t * 8; r.a.position.set(r.x, r.ret ? r.y : 0, r.z + (r.fin ? 0.15 : 0)); r.sh.position.set(r.x, 0.035, r.z);
      r.a.rotation.x = r.ret ? r.a.rotation.x - dt * 9 : r.v > 0 ? 0.16 : 0; r.a.rotation.y = giro(r.a.rotation.y, r.gana || r.fin || J.E.ph === 'end' ? 0 : J.E.ph === 'intro' ? Math.PI * 0.86 : Math.PI, dt * 9); trot(r, u, dt, r.ret ? 0 : r.v * 3.4, !!r.ret);
      if (mira && !r.v && !r.fin && !r.ret) { u.arms[0].rotation.set(r.i % 2 ? -1.1 : 0.4, 0, r.i % 3 ? -1.2 : -0.4); u.arms[1].rotation.set(r.i % 2 ? 0.7 : -1.3, 0, r.i % 3 ? 0.5 : 1.4); }
      if (r.v > 0.5 && Math.random() < dt * 3) splat(r.x, 0.1, r.z + 0.4, '#fff1c9', 1, 0.6);
    }
  }
  return partido(stage, info, J);
}

// ---------- Mando ----------
export function ctrl(c) {
  const { el, g, mg, mine, lv, send } = c; css();
  if (c.first) {
    el.innerHTML = `<div class="pqst" id="pqst">¡Mira la pantalla!</div><div class="pqw"><div class="pqb" id="cqb" style="width:min(92%,calc(460*var(--bm,1px)))"><i></i><b>0 m</b></div><button class="pqbig" id="cqbt" style="--a:#7ff0a0;--b:#138a48"><span id="cqtx">CORRE</span><small id="cqsm">1 metro por segundo pulsado</small></button></div>`; g.h = 0;
    const out = () => send({ g: mg.n, k: 'cq', h: g.h }, true); holdBtn(el.querySelector('#cqbt'), () => { g.h = 1; out(); vibrate(10); }, () => { g.h = 0; out(); }); g.rep = setInterval(() => { if (g.h) out(); }, 350); c.onLeave(() => clearInterval(g.rep));
  }
  if (!lv) return; const y = (lv.cq || []).find((x) => x[0] === mine.id); if (!y) return; const [, pc, st, fin] = y, jug = lv.ph === 'go' || lv.ph === 'prac', b = el.querySelector('#cqbt'), tx = el.querySelector('#cqtx'), q = el.querySelector('#cqb');
  if (st && !g.st) vibrate([150, 60, 200]); if (lv.mi > (g.mi || 0) && jug) vibrate(lv.mi === 2 ? 40 : [80, 30, 80]); if (fin && !g.fin) { vibrate([60, 40, 60, 40, 160]); sfx.win(); } g.st = st; g.mi = lv.mi; g.fin = fin;
  const m = jug && !fin ? lv.mi : 0, est = m === 2 ? ['#ff8fa0', '#c3183a'] : m === 1 ? ['#ffe08a', '#d9820f'] : ['#7ff0a0', '#138a48']; b.style.setProperty('--a', est[0]); b.style.setProperty('--b', est[1]); b.classList.toggle('wt', !!st || !!fin || !jug); const a = fin ? `¡${fin}.º!` : m === 2 ? '¡QUIETO!' : m ? '¿SE GIRA?' : 'CORRE'; if (tx.textContent !== a) tx.textContent = a; q.firstChild.style.width = `${(pc / LARGO) * 100}%`; q.lastChild.textContent = `${Math.floor(pc)} de ${LARGO} m`;
  estado(el, lv.ph === 'end' ? 'Mira la pantalla' : fin ? '¡Has llegado!' : st ? '¡Te ha visto! 3 metros atrás' : !jug ? '¡Preparados!' : m === 2 ? 'Te está mirando' : m ? '¿Se gira o es un amago?' : 'Corre mientras no mire', st || m === 2 ? 'mal' : fin ? 's' : '');
}

// Coquito inglés (todos contra todos o 1 contra 1): se corre hacia la tortuga mientras está de espaldas. Si se gira y te mueves, vuelves atrás.
// Cuanto más se corre seguido, más rápido se va y más cuesta frenar. Gana quien antes toque el coco dorado.
// Versión sorpresa «Dos tortugas» (mg.vr = 1): vigilan dos, y cada una se gira cuando quiere.
import * as THREE from './vendor/three.module.min.js';
import { bag, palmTree, turned, tube, motes, paint, skin, D } from './mg-mates.js';
import { animateAnimal, mesh } from './scene.js';
import { sfx, tone, hiss } from './sfx.js';
import { rand, clamp, lerp, vibrate, holdBtn } from './mgkit.js';
import { css, splats, trot, giro, estado, aviso } from './mgequipo.js';
import { SOL, lisa, isla, cielo, pintaArena, cosas, figuras, nivel, partido, camara, letreros } from './mgisla.js';
import { setInterval, clearInterval } from './reloj.js';

const Z0 = 6.6, ZF = -6.2, LARGO = Z0 - ZF, TOPE = 75, VMIN = 0.95, VMAX = 2.35, SUBE = 0.75, FRENA = 9.5, GRACIA = 0.3, ATRAS = 4.2;   // salida, meta, velocidades, lo que coge por segundo, frenada, margen al girarse y lo que se retrocede

export async function play(stage, info) {
  css();
  const { pl, mg } = info, S = stage.scene, DOS = mg.vr === 1, lv = nivel(info), world = new THREE.Group(), clock = { value: 0 }, N = pl.length, splat = splats(stage), warn = aviso(stage), let3 = letreros(stage, world);
  S.background = new THREE.Color('#9fe3ff'); S.add(world); isla(world, clock, 7.6, 9.4, 3); cielo(world, ['#3fb2f5', '#9be3ff', '#eafcff'], -58, 10);
  const AN = N < 3 ? 2.6 : 2.1, X = Array.from({ length: N }, (_, i) => (i - (N - 1) / 2) * AN), W = N * AN + 0.5;
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(15.2, 18.8).rotateX(-Math.PI / 2), skin(paint(1024, 1280, (c, w, h) => { pintaArena(c, w, h, '#ffe2a0', 6); const px = (x) => ((x + 7.6) / 15.2) * w, pz = (z) => ((z + 9.4) / 18.8) * h;
    X.forEach((x, i) => { c.fillStyle = i % 2 ? 'rgba(88,200,120,.5)' : 'rgba(124,220,140,.5)'; c.beginPath(); c.roundRect(px(x - AN / 2 + 0.08), pz(ZF + 0.3), px(AN / 2 - 0.08) - px(-AN / 2 + 0.08), pz(Z0 + 1) - pz(ZF + 0.3), 26); c.fill(); }); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 7; c.setLineDash([26, 22]); for (let i = 0; i <= N; i++) { const x = px((i - N / 2) * AN); c.beginPath(); c.moveTo(x, pz(ZF + 0.4)); c.lineTo(x, pz(Z0 + 1)); c.stroke(); } c.setLineDash([]);
    for (const [z, a, b] of [[Z0 - 0.75, '#ffffff', '#ff5f6e'], [ZF + 0.55, '#ffffff', '#1d1b3a']]) for (let i = 0; i < 22; i++) for (let k = 0; k < 2; k++) { c.fillStyle = (i + k) % 2 ? a : b; c.fillRect(px(-W / 2) + (i / 22) * (px(W / 2) - px(-W / 2)), pz(z) + k * 13, (px(W / 2) - px(-W / 2)) / 22 + 1, 14); } }))); m.position.y = 0.005; world.add(m); }
  { const B = bag(SOL), F = bag({ ...SOL, k: 0.9 }), q = cosas(B);
    for (const [x, z, h, l, a, s] of [[-7, -6.8, 4.6, 1.2, 2.8, 1.2], [7.1, -6.6, 4.2, 1.2, 0.3, 1.2], [-7.6, 1.5, 3.8, 1, 2.9, 1], [7.7, 2.2, 4, 1, 0.2, 1.05]]) palmTree(B, F, x, z, h, l, a, s, -0.15);
    q.roca(-6.6, 5.6, 0.9); q.roca(6.9, -2, 1); q.roca(-6.7, -2.8, 0.7); q.sombrilla(6.6, 5.4, '#3fbdf0', '#ffffff'); q.toalla(6.2, 7, 0.3, '#ff8fa8', '#ffffff'); q.estrella(-5.9, 3.2, 0.3); q.concha(5.8, 0.8); q.concha(-6.2, 7.2, 0.22, '#fff1c9');
    // Arbustos con flores que cierran el camino
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const z = 6.4 - i * 1.5, x = s * (W / 2 + 0.55); B.add(D.ball, i % 2 ? '#3fb765' : '#58c878', [x, 0.16, z], [0.48, 0.42, 0.7], null, { low: '#1f7a4c' }); if (i % 2) B.add(D.dot, i % 4 === 1 ? '#ff8fd0' : '#ffd23f', [x - s * 0.2, 0.54, z], 0.13); }
    // Escalón de la tortuga y pedestal del coco dorado
    B.add(turned([[2.9, 0], [2.8, 0.42], [2.5, 0.5], [0.001, 0.5]], 26), '#c9a06a', [0, 0, -8.5], [DOS ? 1.75 : 1, 1, 0.62], null, { low: '#8a6238' }); world.add(B.mesh({ ink: 0.0026 }), F.mesh({ two: true, sway: clock, amp: 0.13 })); }
  world.add(motes(clock, { n: 20, box: [-7, 7, 0.4, 5, -8, 8], vel: [0.2, 0.05, 0], cols: ['#ffffff', '#ffe9a0'], leaf: true, alpha: 0.8 }));
  const cocos = X.map((x) => { const g = new THREE.Group(), B = bag(SOL); B.add(D.cyl, '#e8c48a', [0, 0.35, 0], [0.32, 0.7, 0.32], null, { low: '#a87a48' }).add(D.ball, '#ffd23f', [0, 1.02, 0], 0.42, null, { low: '#e08a1a' }).add(D.dot, '#fff6c8', [-0.14, 1.2, 0.3], 0.09); for (const [a, b] of [[-0.1, 0.02], [0.1, 0.02], [0, -0.13]]) B.add(D.dot, '#8a5530', [a, 1.02 + b, 0.4], 0.055); g.add(B.mesh({ ink: 0.0034 })); g.position.set(x, 0, ZF - 0.35); world.add(g); return g; });
  // ---------- Tortugas ----------
  const luzG = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), tortuga = (x, col) => {
    const g = new THREE.Group(), cu = new THREE.Group(), cab = new THREE.Group(), B = bag(SOL), H = bag(SOL); g.position.set(x, 0.5, -8.6);
    B.add(D.ball, '#ffe9b8', [0, 1.05, 0.12], [0.98, 1.15, 0.78], null, { low: '#e0b878' }).add(D.ball, col, [0, 1.2, -0.38], [1.28, 1.42, 0.92], null, { low: '#1c6a44' }); for (const [a, b] of [[0, 0.1], [-0.72, 0.5], [0.72, 0.5], [-0.72, -0.4], [0.72, -0.4], [0, 0.95], [0, -0.75]]) B.add(D.cyl, '#ffd98a', [a * 0.95, 1.2 + b, -1.24 + Math.hypot(a, b) * 0.34], [0.3, 0.12, 0.3], [Math.PI / 2 - b * 0.5, a * 0.5, 0], { low: '#d8a850' });
    for (const s of [-1, 1]) B.add(D.ball, '#7fd08a', [s * 0.62, 0.18, 0.25], [0.42, 0.24, 0.58], null, { low: '#3f9a5c' }).add(D.ball, '#7fd08a', [s * 1.15, 1.05, 0.25], [0.26, 0.6, 0.26], [0, 0, s * 0.5], { low: '#3f9a5c' });
    H.add(D.ball, '#8fdc98', [0, 0.52, 0.08], [0.82, 0.78, 0.76], null, { low: '#4fae6c' }).add(D.ball, '#a8ecae', [0, 0.3, 0.6], [0.42, 0.3, 0.3]).add(D.dot, '#2f6a44', [-0.12, 0.42, 0.87], 0.045).add(D.dot, '#2f6a44', [0.12, 0.42, 0.87], 0.045); for (const s of [-1, 1]) H.add(D.ball, '#ffffff', [s * 0.36, 0.76, 0.56], [0.27, 0.32, 0.2]); H.add(D.ball, '#e8d6b0', [0, 1.2, -0.02], [0.78, 0.2, 0.7]).add(D.ball, '#e8d6b0', [0, 1.36, -0.05], [0.46, 0.34, 0.42]).add(D.cyl, '#ff5f6e', [0, 1.26, -0.04], [0.49, 0.1, 0.46]);
    cu.add(B.mesh({ ink: 0.0034 })); cab.add(H.mesh({ ink: 0.0034 })); const pup = [-1, 1].map((s) => { const m = mesh(D.ball, lisa('#1d1b3a'), [s * 0.34, 0.76, 0.73], [0.12, 0.17, 0.06]); cab.add(m); return m; }), roj = [-1, 1].map((s) => { const m = mesh(D.ball, lisa('#ff3d5a'), [s * 0.36, 0.76, 0.585], [0.28, 0.33, 0.2]); m.visible = false; cab.add(m); return m; }); cab.position.y = 2.05; cu.add(cab); g.add(cu); world.add(g);
    return { g, cu, cab, pup, roj, x, giro: 1, obj: 1, f: 'espalda', t: 0, d: 2, n: 0 }; };
  const tor = DOS ? [tortuga(-2.4, '#3a9e68'), tortuga(2.4, '#8a5fd0')] : [tortuga(0, '#3a9e68')], rojo = new THREE.Mesh(new THREE.PlaneGeometry(W, LARGO + 1.4).rotateX(-Math.PI / 2), lisa('#ff2f4a', 0.28)); rojo.position.set(0, 0.03, (Z0 + ZF) / 2 + 0.4); rojo.visible = false; world.add(rojo);
  const rig = figuras(stage, info, world, 0.8), byPid = new Map(rig.map((r) => [r.p.id, r])); let llegan = 0, finT = 0, alerta = false;
  camara(stage, 1.42, 10.2, 16.2, [0, 1.05, -1.7], 1, 1.8);
  const mirando = () => tor.some((o) => o.f === 'mira'), J = {
    id: 'coquito', world, rig, T: TOPE, clock, ms: 80, titulo: DOS ? '¡Dos tortugas!' : 'Coquito inglés', sub: 'Llega al coco dorado sin que te vean moverte', ayuda: 'Mantén pulsado para correr · Suelta antes de que se gire · Cuanto más corres, más tardas en frenar', ya: '¡Un, dos, tres…!',
    prepara() { llegan = 0; finT = 0; alerta = false; warn(''); tor.forEach((o, i) => Object.assign(o, { f: 'espalda', t: 0, d: 1.8 + i * 1.3, n: 0, obj: 1, giro: 1, pic: 0 })); rig.forEach((r, i) => { Object.assign(r, { x: X[i], z: Z0, v: 0, h: 0, stun: 0, fin: 0, ret: null, pil: 0, bot: 0, bpa: 0, esp: 0 }); r.a.rotation.set(0, Math.PI, 0); }); cocos.forEach((c) => { c.visible = true; }); },
    marca: () => info.teams.map((t) => { const r = byPid.get(t.ids[0]); return r.fin ? `${r.fin}.º` : `${Math.round(clamp((Z0 - r.z) / LARGO, 0, 1) * 100)} %`; }), lider: () => { const m = Math.min(...rig.map((r) => r.z)); return m < Z0 - 0.5 && !llegan ? info.teams.map((_, i) => i).filter((i) => byPid.get(info.teams[i].ids[0]).z <= m + 0.01) : []; },
    acaba: () => finT > 0 && J.E.t() > finT, valor: (id) => { const r = byPid.get(id); return r.fin ? 1000 - r.fin : (Z0 - r.z) / LARGO; },
    vivo: () => ({ mi: mirando() ? 2 : tor.some((o) => o.f === 'gira') ? 1 : 0, cq: rig.map((r) => [r.p.id, Math.round(clamp((Z0 - r.z) / LARGO, 0, 1) * 100), r.stun > 0 || r.ret ? 1 : 0, r.fin, Math.round((r.v / VMAX) * 10)]) }),
    final: (rank) => { const r = byPid.get(info.teams[rank[0]].ids[0]); return { big: rank.pos?.[1] === 1 ? '¡Tablas!' : `¡${r.p.nm} gana!`, sub: r.fin ? 'Ha tocado el coco dorado' : 'Se ha quedado más cerca que nadie' }; }, sim, pinta,
  };
  info.input = (pid, mi) => { const r = byPid.get(pid); if (r && !r.p.bot && mi?.k === 'cq') r.h = mi.h ? 1 : 0; };
  info.onSeat = (pid) => { const r = byPid.get(pid); if (r) r.h = 0; };
  // ---------- Reglas ----------
  function sim(dt, t) {
    for (const o of tor) { o.t += dt; const otra = tor.some((q) => q !== o && q.f !== 'espalda');
      if (o.f === 'espalda') { if (o.t > o.d) { if (!DOS || !otra || Math.random() < 0.15) { o.f = 'gira'; o.t = 0; o.am = o.n > 1 && Math.random() < 0.22; o.obj = o.am ? 0.52 : 0; sfx.swish(); tone(330, 0.12, 'triangle', 0.14, 0, 520); J.envia?.(true); } else o.d += 0.6; } }
      else if (o.f === 'gira') { if (o.t > (o.am ? 0.42 : 0.34)) { o.t = 0; o.n++; if (o.am) { o.f = 'espalda'; o.obj = 1; o.d = rand(0.7, 1.7); } else { o.f = 'mira'; o.d = rand(0.95, 1.7); sfx.alert(); J.envia?.(true); } } }
      else if (o.t > o.d) { o.f = 'espalda'; o.t = 0; o.obj = 1; o.d = Math.max(0.95, rand(1.5, 3.4) - t * 0.012) * (DOS ? 1.9 : 1); J.envia?.(true); } }
    const mira = tor.some((o) => o.f === 'mira' && o.t > GRACIA);
    for (const r of rig) {
      if (r.fin) { r.v = 0; continue; } r.stun = Math.max(0, r.stun - dt);
      if (r.ret) { r.ret.t += dt / 0.75; const k = Math.min(1, r.ret.t); r.z = lerp(r.ret.a, r.ret.b, k); r.y = Math.sin(k * Math.PI) * 2.3; if (k >= 1) { r.ret = null; r.y = 0; r.stun = 0.55; splat(r.x, 0.2, r.z, '#ffe6b0', 8, 0.8); sfx.kbonk(); } continue; }
      if (r.p.bot) bot(r, dt, t); const cor = r.h && r.stun <= 0; r.v = cor ? Math.min(VMAX, Math.max(VMIN, r.v) + SUBE * dt) : Math.max(0, r.v - FRENA * dt); r.z -= r.v * dt;
      if (mira && r.v > 0.35 && !J.E.prac) { r.pil++; r.v = 0; r.h = r.p.bot ? 0 : r.h; r.ret = { a: r.z, b: Math.min(Z0, r.z + ATRAS), t: 0 }; let3.pon('¡Te he visto!', r.x, 2.9, r.z, '#ff8fa8'); splat(r.x, 1, r.z, '#ffd23f', 9); sfx.error(); tone(200, 0.3, 'square', 0.12, 0, 90); J.envia?.(true); continue; }
      if (mira && r.v > 0.35 && J.E.prac && r.stun <= 0) { let3.pon('¡Te habría visto!', r.x, 2.9, r.z, '#ff8fa8'); r.stun = 0.9; r.v = 0; }
      if (r.z <= ZF + 0.35) { r.z = ZF + 0.35; if (J.E.prac) { r.z = Z0; r.v = 0; continue; } r.fin = ++llegan; r.v = 0; cocos[r.i].visible = false; let3.pon(`¡${r.fin}.º!`, r.x, 3, r.z, '#ffd23f', 1.2); splat(r.x, 1.2, r.z, '#ffd23f', 18, 1.2); sfx.win(); J.envia?.(true); if (llegan >= N - 1) finT = t + 1.2; else if (llegan === 1) { finT = t + 9; } }
    }
  }
  function bot(r, dt, t) {
    r.bpa -= dt; const L = lv(r.p), pel = tor.some((o) => o.f !== 'espalda'), lle = Math.min(...tor.map((o) => (o.f === 'espalda' ? o.t : 0)));
    if (pel) { if (!r.esp) { r.esp = 1; r.bpa = [0.5, 0.36, 0.25][L] * rand(0.7, 1.35); } if (r.bpa <= 0) r.h = 0; return; }
    if (r.esp) { r.esp = 0; r.bpa = rand(0.12, 0.45) + [0.3, 0.1, 0][L]; r.cor = rand([1, 1.2, 1.35][L], [2.2, 2.3, 2.4][L]); } if (r.bpa > 0) return; r.h = lle < (r.cor || 1.8) ? 1 : 0;
  }
  // ---------- Dibujo ----------
  function pinta(dt, t) {
    let3.pinta(dt); const mira = mirando(), gira = tor.some((o) => o.f === 'gira'); if (mira !== alerta) { alerta = mira; warn(mira ? '¡QUIETOS!' : ''); } rojo.visible = mira; rojo.material.opacity = 0.2 + 0.1 * Math.sin(t * 16);
    for (const o of tor) { o.giro = lerp(o.giro, o.obj, 1 - Math.exp(-dt * 15)); const a = o.giro * Math.PI; o.cu.rotation.y = a; const ojo = o.f === 'mira'; o.roj.forEach((m) => { m.visible = ojo; }); o.pup.forEach((m, i) => { m.position.x = (i ? 0.34 : -0.34) + (ojo ? Math.sin(t * 5) * 0.09 : 0); m.scale.setScalar(ojo ? 0.12 : 0.13); m.scale.z = 0.06; m.scale.y = ojo ? 0.12 : 0.17; }); o.cab.position.y = 2.05 + (ojo ? 0.22 : 0) + Math.sin(t * 2.4) * 0.03; o.cab.rotation.z = o.f === 'espalda' ? Math.sin(t * 3) * 0.13 : 0; o.cu.scale.y = 1 + 0.02 * Math.sin(t * 2.4); }
    for (const c of cocos) c.rotation.y = Math.sin(t * 1.6 + c.position.x) * 0.5;
    for (const r of rig) {
      const u = r.u; animateAnimal(r.a, r.v > 0 || !mira || r.fin ? t : 0, r.fin && !r.gana ? (t * 1.4) % 1 : 0, r.gana ? 2 : 0, 0.35); r.star.visible = r.stun > 0 || !!r.ret; r.star.rotation.y = t * 8; r.a.position.set(r.x, r.ret ? r.y : 0, r.z + (r.fin ? 0.15 : 0)); r.sh.position.set(r.x, 0.035, r.z);
      r.a.rotation.x = r.ret ? r.a.rotation.x - dt * 9 : -r.v * 0.07 * 0 + (r.v > 0 ? 0.1 + r.v * 0.05 : 0); r.a.rotation.y = giro(r.a.rotation.y, r.gana || r.fin || J.E.ph === 'end' ? 0 : J.E.ph === 'intro' ? Math.PI * 0.86 : Math.PI, dt * 9); trot(r, u, dt, r.ret ? 0 : r.v * 1.55, !!r.ret);
      if (mira && !r.v && !r.fin && !r.ret) { u.arms[0].rotation.set(r.i % 2 ? -1.1 : 0.4, 0, r.i % 3 ? -1.2 : -0.4); u.arms[1].rotation.set(r.i % 2 ? 0.7 : -1.3, 0, r.i % 3 ? 0.5 : 1.4); }
      if (r.v > 2.2 && Math.random() < dt * 9) splat(r.x, 0.1, r.z + 0.4, '#fff1c9', 1, 0.6);
    }
  }
  return partido(stage, info, J);
}

// ---------- Mando ----------
export function ctrl(c) {
  const { el, g, mg, mine, lv, send } = c; css();
  if (c.first) {
    el.innerHTML = `<div class="pqst" id="pqst">¡Mira la tablet!</div><div class="pqw"><div class="pqb" id="cqb" style="width:min(92%,460px)"><i></i><b>0 %</b></div><button class="pqbig" id="cqbt" style="--a:#7ff0a0;--b:#138a48"><span id="cqtx">CORRE</span><small id="cqsm">Mantén pulsado</small></button></div>`; g.h = 0;
    const out = () => send({ g: mg.n, k: 'cq', h: g.h }, true); holdBtn(el.querySelector('#cqbt'), () => { g.h = 1; out(); vibrate(10); }, () => { g.h = 0; out(); }); g.rep = setInterval(() => { if (g.h) out(); }, 350); c.onLeave(() => clearInterval(g.rep));
  }
  if (!lv) return; const y = (lv.cq || []).find((x) => x[0] === mine.id); if (!y) return; const [, pc, st, fin] = y, jug = lv.ph === 'go' || lv.ph === 'prac', b = el.querySelector('#cqbt'), tx = el.querySelector('#cqtx'), q = el.querySelector('#cqb');
  if (st && !g.st) vibrate([150, 60, 200]); if (lv.mi && !g.mi && jug) vibrate(lv.mi === 2 ? [70, 30, 70] : 25); if (fin && !g.fin) { vibrate([60, 40, 60, 40, 160]); sfx.win(); } g.st = st; g.mi = lv.mi; g.fin = fin;
  const m = jug && !fin ? lv.mi : 0, est = m === 2 ? ['#ff8fa0', '#c3183a'] : m === 1 ? ['#ffe08a', '#d9820f'] : ['#7ff0a0', '#138a48']; b.style.setProperty('--a', est[0]); b.style.setProperty('--b', est[1]); b.classList.toggle('wt', !!st || !!fin || !jug); const a = fin ? `¡${fin}.º!` : m === 2 ? '¡QUIETO!' : m === 1 ? '¡SUELTA!' : 'CORRE'; if (tx.textContent !== a) tx.textContent = a; q.firstChild.style.width = `${pc}%`; q.lastChild.textContent = `${pc} %`;
  estado(el, lv.ph === 'end' ? 'Mira la tablet' : fin ? '¡Has llegado!' : st ? '¡Te ha visto! Vuelves atrás' : !jug ? '¡Preparados!' : m ? 'Suelta el botón' : 'Corre mientras no mire', st || m === 2 ? 'mal' : fin ? 's' : '');
}

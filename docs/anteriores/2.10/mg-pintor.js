// Cocos pintores (todos contra todos, por parejas o 1 contra 1): cada animal rueda encima de un coco de pintura y tiñe la arena.
// Gana quien tenga más arena de su color a los 45 segundos. Versión sorpresa «Cocos gigantes» (mg.vr = 1).
import * as THREE from './vendor/three.module.min.js';
import { bag, palmTree, turned, skin, noInk, motes, cbox, rng, D } from './mg-mates.js';
import { animateAnimal, toon, mesh, G } from './scene.js';
import { sfx, tone } from './sfx.js';
import { rand, clamp, lerp, wait, vibrate, TEAM_COL } from './mgkit.js';
import { css, splats, giro, fuera, mandoCorre, estado } from './mgequipo.js';
import { SOL, lisa, isla, cielo, pintaArena, cosas, figuras, nivel, leeMando, partido, camara } from './mgisla.js';

const HX = 8, HZ = 5, TIME = 45, CEL = 0.2, NX = Math.round((HX * 2) / CEL), NZ = Math.round((HZ * 2) / CEL), PX = 64;   // media arena, duración, celda para contar y píxeles por unidad
const VEL = 5.1, GASTA = 11, RELL = 4, BR = 0.62;                                                                        // velocidad, pintura por segundo, s que tarda en llenarse un barril y su radio
const BARR = [[-4.6, -2.5], [4.6, -2.5], [-4.6, 2.5], [4.6, 2.5]];

export async function play(stage, info) {
  css();
  const { mg, teams } = info, S = stage.scene, GIG = mg.vr === 1, lv = nivel(info), world = new THREE.Group(), clock = { value: 0 }, RAD = GIG ? 0.95 : 0.62, ANCHO = GIG ? 1.05 : 0.6, ACE = GIG ? 2.1 : 4.2;
  S.background = new THREE.Color('#8fd8ff'); S.add(world); const splat = splats(stage), cols = teams.map((t) => t.col);
  isla(world, clock, HX + 0.9, HZ + 0.9, 1.7, {}); cielo(world, ['#3fa4ee', '#8fd4ff', '#dff5ff'], -58, 10);
  // ---------- Decorado: marco de troncos, palmeras y sombrillas ----------
  { const B = bag(SOL), F = bag({ ...SOL, k: 0.95 }), q = cosas(B); for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) B.add(D.cyl, i % 2 ? '#c98a4c' : '#b8763a', [-HX + 0.9 + i * ((HX * 2 - 1.8) / 8), 0.1, s * (HZ + 0.22)], [0.2, (HX * 2) / 8.6, 0.2], [0, 0, Math.PI / 2], { low: '#8a5228' }); for (let i = 0; i < 6; i++) B.add(D.cyl, i % 2 ? '#c98a4c' : '#b8763a', [s * (HX + 0.22), 0.1, -HZ + 0.9 + i * ((HZ * 2 - 1.8) / 5)], [0.2, (HZ * 2) / 5.6, 0.2], [Math.PI / 2, 0, 0], { low: '#8a5228' }); for (const z of [-1, 1]) B.add(D.cyl, '#8a5228', [s * (HX + 0.2), 0.3, z * (HZ + 0.2)], [0.3, 0.75, 0.3]).add(D.ball, '#ffd23f', [s * (HX + 0.2), 0.75, z * (HZ + 0.2)], 0.24); }
    for (const [x, z, h, l, a, s] of [[-8.9, -6.1, 4.4, 1.1, 2.4, 1.15], [-6.6, -7, 3.6, 0.8, 1.7, 1], [8.9, -6.2, 4.7, 1.1, 0.6, 1.15], [6.4, -7.1, 3.7, 0.8, 1.3, 1]]) palmTree(B, F, x, z, h, l, a, s, -0.2);
    q.sombrilla(-1.8, -6.7, '#ffb020', '#ffffff', -0.1); q.toalla(0.1, -6.4, 0.1, '#ff5f9e', '#ffffff'); q.sombrilla(2.4, -6.8, '#3fbdf0', '#ffffff', -0.1); q.roca(-9.8, 3.4, 0.8, '#b0a49a', -0.35); q.roca(9.9, 0.6, 0.9, '#b0a49a', -0.35); q.estrella(-3, 6.1, 0.32); q.concha(4.4, 6.1); q.concha(-6.4, 6.2); world.add(B.mesh({ ink: 0.0026 }), F.mesh({ two: true, sway: clock, amp: 0.13 })); }
  world.add(motes(clock, { n: 18, box: [-11, 11, 0.6, 6, -8, 7], vel: [0.25, 0.1, 0], cols: ['#ffffff'], alpha: 0.4 }));
  // ---------- Arena que se pinta: un lienzo, y una rejilla para contar ----------
  const cv = document.createElement('canvas'); cv.width = HX * 2 * PX; cv.height = HZ * 2 * PX; const cx = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(HX * 2, HZ * 2).rotateX(-Math.PI / 2), skin(tex)); suelo.position.y = 0.012; world.add(suelo);
  const rej = new Int8Array(NX * NZ).fill(-1), cuenta = teams.map(() => 0); let sucio = true, veces = 0; const R = rng(5);
  const limpia = () => { rej.fill(-1); cuenta.fill(0); pintaArena(cx, cv.width, cv.height, '#ffe2a4', 4); sucio = true; };
  // Mancha redonda de color, con gotitas en el borde
  const px = (x) => (x + HX) * PX, pz = (z) => (z + HZ) * PX;
  function mancha(x, z, rad, ti, gotas) {
    cx.fillStyle = cols[ti]; cx.beginPath(); cx.arc(px(x), pz(z), rad * PX, 0, 7); cx.fill(); for (let i = 0; i < gotas; i++) { const a = R() * 6.3, d = rad * (1 + R() * 0.55); cx.beginPath(); cx.arc(px(x + Math.cos(a) * d), pz(z + Math.sin(a) * d), PX * (0.04 + R() * 0.09), 0, 7); cx.fill(); } sucio = true;
    const i0 = Math.max(0, Math.floor((x - rad + HX) / CEL)), i1 = Math.min(NX - 1, Math.floor((x + rad + HX) / CEL)), j0 = Math.max(0, Math.floor((z - rad + HZ) / CEL)), j1 = Math.min(NZ - 1, Math.floor((z + rad + HZ) / CEL));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = (i + 0.5) * CEL - HX - x, dz = (j + 0.5) * CEL - HZ - z; if (dx * dx + dz * dz > rad * rad) continue; const k = j * NX + i, a = rej[k]; if (a === ti) continue; if (a >= 0) cuenta[a]--; rej[k] = ti; cuenta[ti]++; }
  }
  // ---------- Barriles de pintura y bote dorado ----------
  const barriles = BARR.map(([x, z]) => { const g = new THREE.Group(), B = bag(SOL); B.add(turned([[0, 0], [0.5, 0], [0.62, 0.42], [0.52, 0.86], [0.44, 0.86], [0.44, 0.7], [0, 0.7]], 18), '#c98a4c', [0, 0, 0], 1, null, { low: '#8a5228' }); for (const y of [0.18, 0.66]) B.add(D.ring, '#8f97ad', [0, y, 0], [0.57, 0.57, 0.45], [Math.PI / 2, 0, 0]); const pin = new THREE.Mesh(new THREE.CircleGeometry(0.46, 20).rotateX(-Math.PI / 2), lisa('#ffffff')); pin.position.y = 0.76; const bub = [0, 1, 2].map((i) => mesh(D.ball, lisa('#ffffff'), [0, 0, 0], 0.12)); g.add(B.mesh({ ink: 0.003 }), pin, ...bub); g.position.set(x, 0, z); world.add(g); return { x, z, g, pin, bub, t: 0 }; });
  const oro = new THREE.Group(); { const B = bag(SOL); B.add(D.cyl, '#ffc21f', [0, 0.32, 0], [0.34, 0.6, 0.34], null, { low: '#c98a10' }).add(D.cyl, '#fff3b0', [0, 0.63, 0], [0.37, 0.07, 0.37]).add(D.ring, '#8a5a10', [0, 0.7, 0], [0.32, 0.36, 0.3]).add(cbox(0.36, 0.2, 0.05, 0.02), '#ffffff', [0, 0.34, 0.33]); oro.add(B.mesh({ ink: 0.0035 })); const h = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.8, 28).rotateX(-Math.PI / 2), lisa('#ffd23f', 0.8)); h.position.y = 0.05; oro.add(h); world.add(oro); oro.visible = false; } const bote = { on: false, t: 8, x: 0, z: 0 };
  // ---------- Cocos con su jinete ----------
  const rig = figuras(stage, info, world, 0.68), byPid = new Map(rig.map((r) => [r.p.id, r])), N = rig.length;
  rig.forEach((r) => {
    const col = cols[r.ti], B = bag({ ...SOL, k: 0.85 }); B.add(D.ball, col, [0, 0, 0], RAD); const cl = new THREE.Color(col).lerp(new THREE.Color('#ffffff'), 0.55).getStyle(), os = new THREE.Color(col).lerp(new THREE.Color('#1d1b3a'), 0.35).getStyle();
    for (const e of [[0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]]) B.add(D.ball, cl, e.map((v) => v * RAD * 0.9), RAD * 0.3); for (let i = 0; i < 8; i++) B.add(D.ball, os, [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1].map((v) => v * RAD * 0.545), RAD * 0.2);
    r.bola = new THREE.Group(); r.gir = B.mesh({ ink: 0.0036 }); r.gir.matrixAutoUpdate = true; r.bola.add(r.gir); world.add(r.bola); r.Q = new THREE.Quaternion(); r.sh.scale.setScalar(RAD * 0.95); const f = new THREE.Mesh(new THREE.RingGeometry(RAD + 0.1, RAD + 0.24, 32, 1, 0, Math.PI * 2).rotateX(-Math.PI / 2), lisa(col, 0.9)); f.position.y = 0.05; world.add(f); r.aro = f; r.col = col;
  });
  camara(stage, 1.5, 14.2, 10.6, [0, 0, -0.5], 1, 2.05);
  const pct = () => { const s = NX * NZ; return cuenta.map((c) => (c / s) * 100); }, oculto = () => J.E.ph === 'go' && !J.E.prac && J.E.t() > TIME - 10; let muestra = null;
  const J = {
    id: 'pintor', world, rig, T: TIME, clock, titulo: GIG ? '¡Cocos gigantes!' : 'Cocos pintores', sub: mg.mode === '2v2' ? 'Pintad más arena que la otra pareja' : 'Pinta más arena que nadie', ayuda: 'Joystick para rodar · Pasa por los barriles para llenarte de pintura · El bote dorado hace una mancha enorme', ya: '¡A pintar!',
    prepara() { limpia(); veces = 0; muestra = null; bote.on = false; oro.visible = false; bote.t = 7; barriles.forEach((b) => { b.t = 0; }); rig.forEach((r, i) => { const [x, z] = N === 2 ? [[-6, 0], [6, 0]][i] : [[-6.6, -3.9], [6.6, 3.9], [6.6, -3.9], [-6.6, 3.9]][i]; Object.assign(r, { x, z, vx: 0, vz: 0, pin: 100, lx: x, lz: z, golpe: 0, wd: [0, 0], nt: 0, meta: null }); r.a.rotation.set(0, Math.atan2(-x, -z), 0); }); },
    marca: () => (muestra ? muestra.map((v) => `${v.toFixed(1).replace('.', ',')} %`) : oculto() ? cuenta.map(() => '¿?') : pct().map((v) => `${Math.round(v)} %`)), lider: () => { if (oculto() && !muestra) return []; const m = Math.max(...cuenta); return m ? cuenta.map((c, i) => (c === m ? i : -1)).filter((i) => i >= 0) : []; },
    valor: (id) => cuenta[info.team.get(id)], vivo: () => ({ pi: rig.map((r) => [r.p.id, Math.round(r.pin)]), go: rig.filter((r) => r.golpe > 0.3).map((r) => r.p.id) }),
    // Recuento: los porcentajes suben a la vez
    async cierre() { const f = pct(); stage.big('¡Tiempo!', 'pop'); sfx.whoosh(); muestra = f.map(() => 0); await wait(900); stage.big('Contando…', 'pop'); for (let i = 1; i <= 20 && stage.alive; i++) { muestra = f.map((v) => v * (i / 20)); tone(300 + i * 30, 0.05, 'triangle', 0.1); await wait(70); } muestra = f; await wait(350); },
    final: (rank, vals) => { const t = teams[rank[0]], em = rank.pos?.[1] === 1; return { big: em ? '¡Empate!' : `¡${t.nm} gana!`, sub: em ? '' : `Ha pintado el ${((vals[rank[0]] / (NX * NZ)) * 100).toFixed(1).replace('.', ',')} % de la arena` }; },
    sim, pinta,
  };
  info.input = (pid, mi) => { const r = byPid.get(pid); if (r && !r.p.bot && mi?.k === 'pt') leeMando(r, mi); };
  info.onSeat = (pid) => { const r = byPid.get(pid); if (r) { r.ix = r.iz = 0; r.jn = null; } };
  // ---------- Bots: buscan la zona con menos arena suya ----------
  function piensa(r, dt) {
    r.nt -= dt; const L = lv(r.p), d0 = r.meta ? Math.hypot(r.meta.x - r.x, r.meta.z - r.z) : 0;
    if (!r.meta || d0 < 0.6 || r.nt <= 0) {
      r.nt = rand(1.4, 2.6); let best = null; const bar = r.pin < [18, 28, 36][L] ? barriles.filter((b) => b.t <= 0).sort((a, b) => Math.hypot(a.x - r.x, a.z - r.z) - Math.hypot(b.x - r.x, b.z - r.z))[0] : null;
      if (bar) best = { x: bar.x, z: bar.z }; else if (bote.on && Math.hypot(bote.x - r.x, bote.z - r.z) < [3, 5, 8][L]) best = { x: bote.x, z: bote.z }; else for (let i = 0; i < [4, 9, 16][L]; i++) {
        const x = rand(-HX + 0.6, HX - 0.6), z = rand(-HZ + 0.6, HZ - 0.6), d = Math.hypot(x - r.x, z - r.z); if (d < 1.5) continue; let v = 0; const n = Math.ceil(d / 0.5); for (let k = 1; k <= n; k++) { const a = rej[Math.floor((lerp(r.z, z, k / n) + HZ) / CEL) * NX + Math.floor((lerp(r.x, x, k / n) + HX) / CEL)]; v += a === r.ti ? 0 : a < 0 ? 1 : 1.35; } v = v / Math.max(3, n) - d * 0.012 + rand(0, 0.12); if (!best || v > best.v) best = { v, x, z }; }
      r.meta = best || { x: 0, z: 0 };
    }
    const dx = r.meta.x - r.x, dz = r.meta.z - r.z, d = Math.hypot(dx, dz) || 1, k = [0.72, 0.88, 1][L]; r.ix = (dx / d) * k; r.iz = (dz / d) * k;
  }
  // ---------- Física ----------
  function sim(dt) {
    for (const b of barriles) b.t = Math.max(0, b.t - dt);
    if (!bote.on) { bote.t -= dt; if (bote.t <= 0) { bote.on = true; for (let i = 0; i < 12; i++) { bote.x = rand(-HX + 1.6, HX - 1.6); bote.z = rand(-HZ + 1.4, HZ - 1.4); if (!BARR.some(([x, z]) => Math.hypot(x - bote.x, z - bote.z) < 1.7) && rig.every((r) => Math.hypot(r.x - bote.x, r.z - bote.z) > 2)) break; } sfx.sparkle(); } }
    for (const r of rig) {
      r.golpe = Math.max(0, r.golpe - dt); if (r.p.bot) piensa(r, dt); const h = Math.max(1, Math.hypot(r.ix, r.iz)), g = r.golpe > 0.3 ? 0.25 : 1, ac = 1 - Math.exp(-dt * ACE * g), V = VEL * (GIG ? 0.92 : 1);
      r.vx += ((r.ix / h) * V - r.vx) * ac; r.vz += ((r.iz / h) * V - r.vz) * ac; const x0 = r.x, z0 = r.z; r.x += r.vx * dt; r.z += r.vz * dt;
      const lx = HX - RAD * 0.55, lz = HZ - RAD * 0.55; if (Math.abs(r.x) > lx) { r.x = Math.sign(r.x) * lx; if (Math.abs(r.vx) > 2.5) tone(150, 0.06, 'sine', 0.12); r.vx *= -0.45; } if (Math.abs(r.z) > lz) { r.z = Math.sign(r.z) * lz; if (Math.abs(r.vz) > 2.5) tone(150, 0.06, 'sine', 0.12); r.vz *= -0.45; }
      for (const b of barriles) if (fuera(r, b.x, b.z, BR + RAD * 0.8)) { const nx = (r.x - b.x) / (BR + RAD * 0.8), nz = (r.z - b.z) / (BR + RAD * 0.8), q = r.vx * nx + r.vz * nz; if (q < 0) { r.vx -= 1.5 * q * nx; r.vz -= 1.5 * q * nz; } if (b.t <= 0 && r.pin < 92) { b.t = RELL; r.pin = 100; r.meta = null; sfx.splash(); splat(b.x, 0.9, b.z, r.col, 14, 1); if (r.p.bot) r.nt = 0; } }
      if (bote.on && Math.hypot(r.x - bote.x, r.z - bote.z) < RAD + 0.42) { bote.on = false; bote.t = rand(8, 11); for (let i = 0; i < 9; i++) { const a = i * 0.7, d = i ? 1 : 0; mancha(clamp(bote.x + Math.cos(a) * d, -HX, HX), clamp(bote.z + Math.sin(a) * d, -HZ, HZ), i ? 1 : 1.5, r.ti, 4); } splat(bote.x, 0.7, bote.z, r.col, 26, 1.5); sfx.ksplat(); r.pin = Math.min(100, r.pin + 40); r.meta = null; }
      // Rueda de verdad: el giro del coco sigue lo que avanza
      const mx = r.x - x0, mz = r.z - z0, m = Math.hypot(mx, mz); if (m > 1e-5) { const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(mz / m, 0, -mx / m), m / RAD); r.Q.premultiply(q).normalize(); }
      if (r.pin > 0) r.pin = Math.max(0, r.pin - GASTA * dt * Math.min(1, m / dt / VEL)); const s = Math.hypot(r.x - r.lx, r.z - r.lz); if (s > 0.09) { const w = ANCHO * (r.pin > 25 ? 1 : 0.3 + 0.7 * (r.pin / 25)), n = Math.ceil(s / 0.2); for (let i = 1; i <= n; i++) mancha(lerp(r.lx, r.x, i / n), lerp(r.lz, r.z, i / n), w, r.ti, Math.random() < 0.16 ? 1 : 0); r.lx = r.x; r.lz = r.z; }
    }
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) { const a = rig[i], b = rig[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 0.01, o = RAD * 2 - d; if (o <= 0) continue; const nx = dx / d, nz = dz / d; a.x -= nx * o * 0.5; a.z -= nz * o * 0.5; b.x += nx * o * 0.5; b.z += nz * o * 0.5; const q = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; if (q > 0) { const k = q * 0.95 + 1.6; a.vx -= nx * k; a.vz -= nz * k; b.vx += nx * k; b.vz += nz * k; if (q > 1.6) { a.golpe = b.golpe = 0.55; sfx.kbonk(); splat((a.x + b.x) / 2, RAD, (a.z + b.z) / 2, a.col, 7); splat((a.x + b.x) / 2, RAD, (a.z + b.z) / 2, b.col, 7); } } }
  }
  // ---------- Dibujo ----------
  function pinta(dt, t) {
    if (sucio && ++veces % 2 === 0) { tex.needsUpdate = true; sucio = false; }
    barriles.forEach((b, i) => { const on = b.t <= 0, c = on ? cols[Math.floor(t * 1.2 + i) % cols.length] : '#6d5a4a'; b.pin.material.color.set(c); b.pin.position.y = on ? 0.76 : 0.72 - 0.1 * (b.t / RELL); b.bub.forEach((m, k) => { m.visible = on; m.material.color.set(c); const q = (t * 0.9 + k / 3 + i * 0.2) % 1; m.position.set(Math.cos(k * 2.1 + i) * 0.24, 0.74 + q * 0.12, Math.sin(k * 2.1 + i) * 0.24); m.scale.setScalar(0.13 * Math.sin(q * Math.PI)); }); b.g.rotation.z = on ? 0 : Math.sin(t * 30) * 0.05 * Math.max(0, b.t - RELL + 0.4); });
    oro.visible = bote.on; oro.position.set(bote.x, 0.12 + Math.abs(Math.sin(t * 3)) * 0.28, bote.z); oro.rotation.y = t * 2;
    for (const r of rig) {
      const u = r.u, sp = Math.hypot(r.vx, r.vz), bo = Math.sin(t * 9 + r.i) * 0.03 * Math.min(1, sp); r.bola.position.set(r.x, RAD + 0.01, r.z); r.gir.quaternion.copy(r.Q); r.sh.position.set(r.x + 0.12, 0.03, r.z - 0.05); r.aro.position.set(r.x, 0.04, r.z);
      const k = clamp(r.pin / 100, 0, 1); r.aro.visible = J.E.ph !== 'end'; r.aro.geometry.setDrawRange(0, Math.max(0, Math.round(k * 32)) * 6); r.aro.material.color.set(k < 0.25 && Math.sin(t * 14) > 0 ? '#ff2f4a' : '#ffffff');
      animateAnimal(r.a, t, 0, r.gana ? 2 : 0, 0); r.a.position.set(r.x, RAD * 2 - 0.06 + bo, r.z); if (sp > 0.4) r.a.rotation.y = giro(r.a.rotation.y, Math.atan2(r.vx, r.vz), dt * 9); else if (J.E.ph === 'end') r.a.rotation.y = giro(r.a.rotation.y, 0, dt * 6);
      if (J.E.ph !== 'end') { const c = Math.sin(t * (4 + sp * 3) + r.i); u.arms[0].rotation.set(c * 0.5, 0, -1.35 - 0.25 * Math.sin(t * 7)); u.arms[1].rotation.set(-c * 0.5, 0, 1.35 + 0.25 * Math.sin(t * 7 + 1)); r.a.rotation.x = clamp(-sp * 0.03, -0.18, 0) + (r.golpe > 0.3 ? Math.sin(t * 26) * 0.3 : 0); r.a.rotation.z = r.golpe > 0 ? Math.sin(t * 22) * r.golpe * 0.6 : Math.sin(t * 5 + r.i) * 0.05; }
    }
  }
  return partido(stage, info, J);
}

// ---------- Mando ----------
export function ctrl(c) {
  const { el, g, mg, mine, lv, s } = c; css();
  if (c.first) { const ti = mg.tm.findIndex((t) => t.includes(mine.id)), co = mg.mode === '2v2' ? TEAM_COL[ti % 2] : (s.pl.find((q) => q.id === mine.id) || {}).co || '#ffd23f'; mandoCorre(c, 'pt', '', 'Toca donde quieras y arrastra para rodar', '<div class="pqb" id="ptb" style="width:min(92%,520px)"><i></i><b>Pintura</b></div>'); el.querySelector('#ptb i').style.background = co; }
  if (!lv) return; const p = ((lv.pi || []).find((x) => x[0] === mine.id) || [0, 100])[1], go = (lv.go || []).includes(mine.id), jug = lv.ph === 'go' || lv.ph === 'prac'; el.querySelector('#ptb i').style.width = `${p}%`;
  if (jug && p < 25 && !g.poca) { g.poca = 1; vibrate([40, 40, 40]); el.querySelector('#ptb').classList.add('no'); } if (p > 60 && g.poca) { g.poca = 0; vibrate(60); el.querySelector('#ptb').classList.remove('no'); } if (go && !g.go) vibrate([70, 30, 70]); g.go = go;
  estado(el, lv.ph === 'end' ? 'Mira la tablet' : !jug ? '¡Preparados!' : p < 25 ? '¡Te quedas sin pintura! Ve a un barril' : go ? '¡Choque!' : lv.left <= 10 && lv.ph === 'go' ? `¡Últimos ${lv.left} segundos!` : 'Pinta toda la arena que puedas', jug && p < 25 ? 'mal' : lv.left <= 10 ? 's' : '');
}

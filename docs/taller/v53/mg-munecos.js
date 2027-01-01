// Muñecos gigantes (2 contra 2): un ring redondo en medio de una piscina de bolas. Cada pareja lleva por dentro un muñeco: quien va en la boca mueve las piernas (joystick y
// PLANTA, sin soltarlo, para aguantar) y quien va arriba, los brazos (joystick para apuntar y EMPUJA). Quien cae a las bolas pierde el asalto; si se alarga, el borde del ring se
// hunde. En cada asalto se cambian los papeles y gana la pareja que gane antes tres. Dos empujones a la vez, cara a cara, rebotan. Versión sorpresa «Ring de gelatina»
// (mg.vr = 1): el suelo resbala y los empujones llegan más lejos.
import * as THREE from './vendor/three.module.min.js';
import { bag, turned, cbox, paint, skin, planks, D } from './mg-mates.js';
import { animateAnimal } from './scene.js';
import { sfx, tone, hiss } from './sfx.js';
import { rand, clamp, lerp, gauss, vibrate } from './mgkit.js';
import { css, mandoCorre, splats, giro, estado, pips, aviso } from './mgequipo.js';
import { SOL, lisa, isla, figuras, leeMando, nivel, partido, camara, letreros } from './mgisla.js';
import { decorado } from './decor.js';
import { recarga, estilo } from './mguno.js';

const GANA = 3, TOPE = 110, RS = [4, 3.25, 2.5], TB = [12, 20], Y0 = 0.95, PISC = 6, RAD = 0.98, VEL = 3.1, ALC = 2.95, EMP = 6.2, REC = 0.85;   // asaltos para ganar, segundos, radio del ring según se hunde y cuándo, altura del ring, radio de la piscina, del muñeco, lo que anda, hasta dónde llega el empujón, su fuerza y lo que tarda en volver
const BOLAS = ['#ff5f7a', '#ffd23f', '#3fb8ff', '#5fdc7a', '#ff9f3f', '#b07bff'], dif = (a, b) => { let d = (a - b) % 6.2832; if (d > Math.PI) d -= 6.2832; if (d < -Math.PI) d += 6.2832; return d; };

// ---------- El muñeco: una bola con la boca abierta (dentro van las piernas), ojos, corona (dentro van los brazos), botas y guantes ----------
function muneco(ti, col) {
  const g = new THREE.Group(), cu = new THREE.Group(), B = bag(SOL), osc = ti ? '#d92b6c' : '#2360c4', cla = ti ? '#ffb3cd' : '#a9d2ff', cu1 = ti ? '#ff5a94' : col, R = 1, Y = 1.42, esf = (a, b, c, d) => new THREE.SphereGeometry(R, 40, 26, a, b, c, d), H = 0.68, T0 = 0.98, T1 = 1.72;
  // La bola va en tres trozos para dejar abierta la boca (delante es +z)
  B.add(esf(0, 6.2832, 0, T0), cu1, [0, Y, 0]).add(esf(Math.PI / 2 + H, 6.2832 - H * 2, T0, T1 - T0), cu1, [0, Y, 0]).add(esf(0, 6.2832, T1, Math.PI - T1), cu1, [0, Y, 0], 1, null, { low: osc });
  { const P = [], n = 14, pt = (a, th) => [Math.sin(a) * Math.sin(th) * 1.0, Y + Math.cos(th) * 1.0, Math.cos(a) * Math.sin(th) * 1.0]; for (let i = 0; i <= n; i++) P.push(pt(-H + (i / n) * H * 2, T0)); for (let i = 1; i <= n; i++) P.push(pt(H - (i / n) * H * 2, T1)); for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d); B.add(D.ball, cla, m, [0.075, 0.075, Math.max(0.09, l * 0.62)], [-Math.asin(d[1] / l), Math.atan2(d[0], d[2]), 0]); } }
  B.add(D.ball, '#3a1838', [0, Y - 0.02, -0.12], [0.86, 0.8, 0.5]);
  for (const s of [-1, 1]) { B.add(D.ball, '#ffffff', [s * 0.35, Y + 0.76, 0.58], [0.25, 0.28, 0.2]).add(D.ball, '#1d1b3a', [s * 0.31, Y + 0.75, 0.75], [0.12, 0.15, 0.08]).add(D.ball, '#ffffff', [s * 0.31 + 0.04, Y + 0.81, 0.82], 0.035).add(D.ball, osc, [s * 0.99, Y + 0.02, 0], 0.26); if (ti) B.add(D.cone, cla, [s * 0.68, Y + 0.93, -0.12], [0.2, 0.5, 0.16], [0, 0, -s * 0.5]); else B.add(turned([[0, 0], [0.17, 0], [0.13, 0.2], [0.07, 0.4], [0, 0.5]], 10), '#ffe9b8', [s * 0.62, Y + 0.72, -0.1], 1, [0, 0, -s * 0.6]); }
  B.add(turned([[0.5, 0], [0.56, 0.02], [0.6, 0.34], [0.54, 0.36], [0.48, 0.06]], 22), '#ffd23f', [0, Y + 0.86, -0.1], 1, null, { low: '#c98a1a' }).add(D.cyl, '#5a2f52', [0, Y + 0.9, -0.1], [0.5, 0.1, 0.5]); for (let i = 0; i < 8; i++) { const a = i * 0.7854 + 0.39; B.add(D.ball, i % 2 ? '#ff5f7a' : '#7fe0ff', [Math.sin(a) * 0.6, Y + 1.06, Math.cos(a) * 0.6 - 0.1], 0.065); }
  for (let i = 0; i < 7; i++) { const a = rand(1.3, 5), h = rand(-0.75, 0.5), q = Math.sqrt(1 - h * h); B.add(D.ball, cla, [Math.sin(a) * q * 0.97, Y + h * 0.97, Math.cos(a) * q * 0.97], [0.16, 0.16, 0.08], [0, a, 0]); }
  cu.add(B.mesh({ ink: 0.0036 })); g.add(cu);
  const pieza = (f) => { const b = bag(SOL); f(b); const m = b.mesh({ ink: 0.0036 }); m.matrixAutoUpdate = true; return m; };
  const pies = [-1, 1].map((s) => { const m = pieza((b) => b.add(cbox(0.46, 0.34, 0.74, 0.12), '#ffffff', [0, 0.17, 0.08], 1, null, { low: '#c9cfe6' }).add(D.ball, osc, [0, 0.24, 0.32], [0.24, 0.18, 0.2]).add(D.cyl, cla, [0, 0.5, 0], [0.15, 0.4, 0.15])); m.position.x = s * 0.42; g.add(m); return m; });
  const guan = [-1, 1].map((s) => { const m = pieza((b) => b.add(D.ball, '#ffb52e', [0, 0, 0.05], [0.4, 0.38, 0.42], null, { low: '#d27a12' }).add(D.ball, '#ffb52e', [-s * 0.3, 0.12, 0.02], [0.16, 0.2, 0.2]).add(D.cyl, '#ffffff', [0, 0, -0.34], [0.27, 0.16, 0.27], [Math.PI / 2, 0, 0])); g.add(m); return m; });
  const mue = [-1, 1].map(() => { const m = pieza((b) => { for (let i = 0; i < 7; i++) b.add(D.cyl, i % 2 ? cla : osc, [0, 0, (i + 0.5) / 7], [0.15, 1 / 7, 0.15], [Math.PI / 2, 0, 0]); }); g.add(m); return m; });
  return { g, cu, pies, guan, mue, Y };
}

export async function play(stage, info) {
  css();
  const { mg } = info, S = stage.scene, GEL = mg.vr === 1, lv = nivel(info), world = new THREE.Group(), clock = { value: 0 }, splat = splats(stage), let3 = letreros(stage, world), warn = aviso(stage), EQ = info.teams.slice(0, 2);
  S.background = new THREE.Color('#9fe3ff'); S.add(world); isla(world, clock, 13.6, 9.4, 4.6);
  // ---------- La playa alrededor de la piscina de bolas ----------
  { const d = decorado(SOL, 71); d.palmera(-9.8, -4.4, 5.6, 1.2, 0.5).palmera(9.9, -4.2, 5.4, 1.1, 2.5).palmera(-11.6, 1.4, 4.8, 1, 0.2).palmera(11.7, 1.8, 5, 1.1, 3).mata(-8.2, -4.9, 1, 0, 1).mata(8.3, -5, 1, 0, 2).grada(0, -8.1, 0, 7.6, 2).sombrilla(-8.9, 3.9).toalla(-9.1, 4.9, 0.3).sombrilla(9, 4.1, '#3fa9ff').pelota(9.6, 5.4, 0.5).flotador(-10.2, 0.2, 2.9, 0.6).mastil(-6.6, -5.2, 4.8).mastil(6.6, -5.2, 4.8).banderines([-6.6, 4.7, -5.2], [6.6, 4.7, -5.2], 0.9, 19).conchas(-7.4, 6.1, 1).estrella(7.6, 6, 0.4);
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) d.publico(s * (7.7 + k * 0.5), 1.9 - k * 1.55, -s * (1.35 + k * 0.12), 0.95); d.mete(world, clock); }
  { const B = bag(SOL), N = 26; for (const [y, c] of [[0.34, ['#ffffff', '#ff7a9a']], [0.92, ['#ffd23f', '#ffffff']]]) for (let i = 0; i < N; i++) { const a0 = (i / N) * 6.2832; B.add(new THREE.TorusGeometry(PISC, 0.36, 10, 5, 6.2832 / N).rotateX(Math.PI / 2), c[i % 2], [0, y, 0], 1, [0, a0, 0], { low: i % 2 ? '#e0a8b8' : '#d0c8d8' }); } world.add(B.mesh({ ink: 0.003 })); }
  { const f = new THREE.Mesh(new THREE.CircleGeometry(PISC, 48).rotateX(-Math.PI / 2), skin(paint(700, 700, (c, w) => { c.fillStyle = '#5a4a9a'; c.fillRect(0, 0, w, w); for (let i = 0; i < 1500; i++) { c.fillStyle = BOLAS[i % 6]; c.globalAlpha = 0.8; c.beginPath(); c.arc(rand(0, w), rand(0, w), 15, 0, 7); c.fill(); } c.globalAlpha = 1; }), { suelo: true, L: SOL })); f.position.y = 0.12; world.add(f); }
  // Las bolas: una fila tras otra entre el ring y el borde
  const LB = []; for (let r = 2.75, k = 0; r < PISC - 0.42; r += 0.46, k++) { const n = Math.round((6.2832 * r) / 0.5); for (let i = 0; i < n; i++) LB.push({ x: Math.cos(((i + (k % 2) / 2) / n) * 6.2832) * r + rand(-0.09, 0.09), z: Math.sin(((i + (k % 2) / 2) / n) * 6.2832) * r + rand(-0.09, 0.09), b: rand(0.22, 0.42), y: 0, v: 0, r }); }
  const bol = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.27, 2), skin(null, { L: SOL }), LB.length), M4 = new THREE.Matrix4(), CC = new THREE.Color(); LB.forEach((b, i) => { M4.makeTranslation(b.x, b.b, b.z); bol.setMatrixAt(i, M4); bol.setColorAt(i, CC.set(BOLAS[(i * 7 + (i >> 3)) % 6])); }); world.add(bol);
  // ---------- El ring: un disco y dos anillos que se hunden ----------
  const tab = paint(900, 900, (c, w) => { if (GEL) { const g = c.createRadialGradient(w / 2, w / 2, 40, w / 2, w / 2, w / 2); g.addColorStop(0, '#b8ffcf'); g.addColorStop(1, '#4fd88a'); c.fillStyle = g; c.fillRect(0, 0, w, w); c.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 60; i++) { c.beginPath(); c.arc(rand(0, w), rand(0, w), rand(5, 20), 0, 7); c.fill(); } } else planks(c, w, w, 13, ['#f0c98c', '#e6bb7a', '#f6d49c'], 5, 1); c.lineWidth = 13; for (const [r, q] of [[RS[2] - 0.12, '#ffffff'], [RS[1] - 0.12, '#ffffff']]) { c.strokeStyle = q; c.globalAlpha = 0.75; c.beginPath(); c.arc(w / 2, w / 2, (r / RS[0]) * (w / 2), 0, 7); c.stroke(); } c.globalAlpha = 1; for (const [i, s] of [[0, -1], [1, 1]]) { c.fillStyle = EQ[i].col; c.globalAlpha = 0.85; c.beginPath(); c.arc(w / 2 + s * w * 0.2, w / 2, 34, 0, 7); c.fill(); } c.globalAlpha = 1; }), tabM = skin(tab, { suelo: true, L: SOL }), uvs = (geo) => { const p = geo.attributes.position, u = geo.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, 0.5 + p.getX(i) / RS[0] / 2, 0.5 - p.getZ(i) / RS[0] / 2); return geo; };
  const ani = RS.map((r, k) => { const g = new THREE.Group(), r0 = RS[k + 1] || 0, t = new THREE.Mesh(uvs((r0 ? new THREE.RingGeometry(r0, r, 56, 1) : new THREE.CircleGeometry(r, 56)).rotateX(-Math.PI / 2)), tabM), B = bag(SOL); t.position.y = Y0; t.userData.solo = 1; B.add(new THREE.CylinderGeometry(r, r, 0.8, 56, 1, true), GEL ? '#38b86c' : '#c98a4e', [0, Y0 - 0.42, 0], 1, null, { low: GEL ? '#1f8a4c' : '#8a5530' }).add(new THREE.TorusGeometry(r - 0.03, 0.09, 8, 60).rotateX(Math.PI / 2), k ? '#ffffff' : '#ff4d6d', [0, Y0 - 0.02, 0]); g.add(t, B.mesh({ ink: 0.003 })); world.add(g); return { g, y: 0, on: true }; });
  // ---------- Los muñecos y quien va dentro ----------
  const mun = EQ.map((t, ti) => { const m = muneco(ti, t.col); world.add(m.g); m.sh = new THREE.Mesh(new THREE.CircleGeometry(1.05, 30).rotateX(-Math.PI / 2), lisa('#3a2a20', 0.3)); world.add(m.sh); return Object.assign(m, { pa: 0, gi: 0 }); });
  const rig = figuras(stage, info, world, 0.8), byPid = new Map(rig.map((r) => [r.p.id, r])); rig.forEach((r) => { r.pu = EQ[r.ti].ids.indexOf(r.p.id); r.sh.visible = false; r.h = 0; mun[r.ti].cu.add(r.a); world.add(r.tag); r.tag.scale.multiplyScalar(0.8); });
  camara(stage, 1.62, 8, 11, [0, 1.75, -0.6], 1, 1.85);
  // ---------- Estado ----------
  const E = [0, 1].map((ti) => ({ ti, n: 0, x: 0, z: 0, vx: 0, vz: 0, a: 0, pl: false, en: 1, sec: false, cd: 0, pu: -1, st: 0, cae: 0, y: 0, res: 0, bt: 0, tx: 0, tz: 0, bp: 0 })), T = { r: 0, t: 0, fase: 0, k: 0, gan: -1, av: false }; let finT = 0; const de = (ti, rol) => rig.find((r) => r.ti === ti && r.rol === rol), radio = () => RS[T.r];
  const J = {
    id: 'munecos', world, rig, T: TOPE, clock, ms: 80, titulo: GEL ? '¡Ring de gelatina!' : 'Muñecos gigantes', sub: GEL ? 'El suelo resbala y los empujones llegan más lejos' : 'Echad al otro muñeco a las bolas', ayuda: 'Una persona mueve las piernas y la otra los brazos · En cada asalto os cambiáis', ya: '¡A empujar!',
    prepara() { finT = 0; warn(''); T.k = 0; T.gan = -1; for (const e of E) e.n = 0; rig.forEach((r) => Object.assign(r, { ix: 0, iz: 0, h: 0, want: -1 })); asalto(); },
    marca: () => E.map((e) => pips(e.n, GANA)), lider: () => (E[0].n === E[1].n ? [] : [E[0].n > E[1].n ? 0 : 1]), acaba: () => finT > 0 && J.E.t() > finT, rec: (r, f) => (E[r.ti].n >= GANA ? f - 2.2 : null), valor: (id) => E[info.team.get(id)].n,
    vivo: () => ({ ju: rig.map((r) => [r.p.id, r.ti, r.rol]), en: E.map((e) => Math.round(e.en * 100)), cd: E.map((e) => Math.round((Math.max(0, e.cd) / REC) * 100)), as: [T.k, T.fase, T.gan] }),
    final: (rank) => (rank.pos?.[1] === 1 ? { big: '¡Empate!', sub: 'Dos muñecos que no se caen' } : { big: `¡Gana el ${EQ[rank[0]].nm.toLowerCase()}!`, sub: E[rank[0]].n >= GANA ? 'Tres asaltos ganados' : 'Por muy poco' }), sim, pinta,
  };
  info.input = (pid, mi) => { const r = byPid.get(pid); if (!r || r.p.bot || mi?.k !== 'mu') return; leeMando(r, mi); r.h = mi.h ? 1 : 0; };
  info.onSeat = (pid) => { const r = byPid.get(pid); if (r) { r.ix = r.iz = 0; r.h = 0; r.jn = null; } };
  function asalto() { T.fase = 0; T.t = 0; T.r = 0; T.av = false; for (const a of ani) a.on = true; for (const e of E) Object.assign(e, { x: e.ti ? 1.85 : -1.85, z: 0, vx: 0, vz: 0, a: e.ti ? -Math.PI / 2 : Math.PI / 2, pl: false, en: 1, sec: false, cd: 0.7, pu: -1, st: 0, cae: 0, y: Y0, bt: 0, tx: 0, tz: 0, bp: rand(0.4, 0.9) }); rig.forEach((r) => { r.rol = (r.pu + mg.n + T.k) % 2; r.h = r.p.bot ? 0 : r.h; r.want = -1; r.ix = r.iz = 0; }); J.envia?.(true); }
  const salpica = (x, z, f) => { for (const b of LB) { const d = Math.hypot(b.x - x, b.z - z); if (d < 2.4) b.v += (f * (2.4 - d)) / 2.4 * rand(0.7, 1.3); } };
  function cae(e) {
    if (e.cae || T.fase) return; e.cae = 0.01; const o = E[1 - e.ti], d = Math.hypot(e.x, e.z) || 1; e.vx = (e.x / d) * 3.4; e.vz = (e.z / d) * 3.4; T.fase = 1; T.t = 0; T.gan = o.ti; o.n++; sfx.crash?.(); sfx.kcheer(); let3.pon(o.n >= GANA ? '¡Victoria!' : `¡${o.n} de ${GANA}!`, clamp(o.x, -2.6, 2.6), 5.2, o.z, '#ffd23f', 1.35); warn(''); if (o.n >= GANA) { if (info.dedo) o.n = 0; else if (J.E.ph === 'go') finT = J.E.t() + 2.2; else o.n = 0; } J.envia?.(true);
  }
  // ---------- El empujón ----------
  function empuja(e) {
    if (e.cd > 0 || e.cae || e.st > 0.22 || T.fase) return; e.cd = REC; e.pu = 0; e.gol = false; tone(300, 0.12, 'sawtooth', 0.07, 0, 620); sfx.whoosh?.();
  }
  function da(e) {
    const o = E[1 - e.ti], dx = o.x - e.x, dz = o.z - e.z, d = Math.hypot(dx, dz) || 1, ang = Math.atan2(dx, dz); e.gol = true; if (o.cae || d > ALC || Math.abs(dif(ang, e.a)) > 0.72) { if (!e.pl) { e.vx += Math.sin(e.a) * 1.5; e.vz += Math.cos(e.a) * 1.5; } return; }
    const px = Math.sin(e.a), pz = Math.cos(e.a), mx = e.x + dx / 2, mz = e.z + dz / 2;
    if (o.pu >= 0 && o.pu < 0.24 && Math.abs(dif(Math.atan2(-dx, -dz), o.a)) < 0.9) { for (const q of [e, o]) { const s = q === e ? -1 : 1; q.vx += s * px * 3.3; q.vz += s * pz * 3.3; q.st = 0.3; q.gol = true; } o.pu = Math.max(o.pu, 0.1); sfx.kbonk?.(); splat(mx, Y0 + 1.5, mz, '#ffd23f', 14, 1.2); let3.pon('¡Choque!', mx, 4.4, mz, '#ffffff', 1.05); return; }
    const f = EMP * (GEL ? 0.9 : 1) * (1 + 0.45 * clamp((T.t - 18) / 16, 0, 1)) * lerp(1.12, 0.84, clamp((d - 1.9) / 1.05, 0, 1)); if (o.pl) { o.vx += px * f * 0.26; o.vz += pz * f * 0.26; o.en = Math.max(0, o.en - 0.34); e.vx -= px * 2.1; e.vz -= pz * 2.1; tone(150, 0.2, 'square', 0.07, 0, 100); splat(mx, Y0 + 1.2, mz, '#a9d2ff', 8, 1); let3.pon('¡Aguanta!', o.x, 4.5, o.z, '#7dffb0', 1); } else { o.vx += px * f; o.vz += pz * f; o.st = 0.42; sfx.punch?.(); splat(mx, Y0 + 1.4, mz, '#ffffff', 10, 1.1); stage.shake?.(0.12); }
  }
  // ---------- Bots ----------
  function piernas(r, e, dt) {
    const L = lv(r.p), o = E[1 - e.ti]; e.bt -= dt; if (e.bt > 0) return; e.bt = [0.3, 0.2, 0.12][L] * rand(0.7, 1.3); const R = radio(), de_ = Math.hypot(e.x, e.z), dx = o.x - e.x, dz = o.z - e.z, d = Math.hypot(dx, dz) || 1, oo = Math.hypot(o.x, o.z) || 1, listo = e.cd < 0.3;
    // Se pone entre el otro y el centro, a la distancia justa para que lleguen los brazos; si no están listos, se aparta un poco
    const q = listo ? 2.35 : 3.05; let tx = o.x - (o.x / oo) * q, tz = o.z - (o.z / oo) * q; if (oo < 0.7) { tx = o.x - (dx / d) * q; tz = o.z - (dz / d) * q; } let vx = tx - e.x, vz = tz - e.z; const k = clamp((de_ - R * 0.42) / (R * 0.5), 0, 1) * [1.3, 2.2, 3][L]; vx -= e.x * k; vz -= e.z * k; const l = Math.hypot(vx, vz) || 1, m = Math.min(1, l * 0.9) * [0.78, 0.92, 1][L], er = gauss() * [0.6, 0.32, 0.14][L]; r.ix = ((vx * Math.cos(er) - vz * Math.sin(er)) / l) * m; r.iz = ((vz * Math.cos(er) + vx * Math.sin(er)) / l) * m;
    const pel = o.cd < 0.25 && d < ALC + 0.1 && Math.abs(dif(Math.atan2(-dx, -dz), o.a)) < 0.9; if (e.pb > 0) e.pb -= e.bt + dt; else if (pel && e.en > 0.35 && !e.sec && Math.random() < [0.13, 0.24, 0.36][L] * (0.6 + 1.1 * clamp(de_ / R, 0, 1))) e.pb = rand(0.3, 0.75); const h = e.pb > 0 ? 1 : 0; if (h !== r.h) { r.h = h; info.dedo?.pon(r.p.id, '#pqbt', !!h); }
  }
  function brazos(r, e, dt) {
    const L = lv(r.p), o = E[1 - e.ti], dx = o.x - e.x, dz = o.z - e.z, d = Math.hypot(dx, dz) || 1; r.na = (r.na || 0) - dt; if (r.na <= 0) { r.na = rand(0.25, 0.6); r.er = gauss() * [0.42, 0.26, 0.13][L]; } const a = Math.atan2(dx, dz) + (r.er || 0); r.ix = Math.sin(a); r.iz = Math.cos(a);
    if (d < ALC - 0.08 && Math.abs(dif(a, e.a)) < 0.4 && e.cd <= 0 && !o.cae && !(o.pl && Math.random() < [0.2, 0.75, 0.93][L] * (o.en > 0.2 ? 1 : 0))) { e.bp -= dt; if (e.bp <= 0) { e.bp = [0.62, 0.36, 0.2][L] * rand(0.5, 1.6); info.dedo?.toca(r.p.id, '#pqbt', 160); empuja(e); } }
  }
  // ---------- Lo que pasa ----------
  function sim(dt) {
    T.t += dt; if (finT) { mueve(dt); return; } if (T.fase) { mueve(dt); if (T.t > 2.5) { T.k++; T.gan = -1; asalto(); } return; }
    const ti = TB[T.r]; if (ti) { if (T.t > ti - 2 && !T.av) { T.av = true; warn('¡El borde se hunde!'); sfx.alert?.(); } if (T.t > ti) { ani[T.r].on = false; T.r++; T.av = false; warn(''); sfx.rumble?.(); salpica(0, RS[0], 3); } }
    for (const e of E) {
      const p = de(e.ti, 0), b = de(e.ti, 1); if (!p || !b) continue; if (p.p.bot) piernas(p, e, dt); if (b.p.bot) brazos(b, e, dt); else if (b.want > 0 && performance.now() - b.want < 300) { if (e.cd <= 0.02) { b.want = -1; e.cd = 0; empuja(e); } }
      if (Math.hypot(b.ix, b.iz) > 0.3) e.a += dif(Math.atan2(b.ix, b.iz), e.a) * (1 - Math.exp(-dt * (b.p.bot ? [6, 9, 13][lv(b.p)] : 16)));
      e.pl = !!p.h && !e.sec && e.st < 0.3; if (e.pl) { e.en = Math.max(0, e.en - dt / 1.7); if (e.en <= 0) e.sec = true; } else { e.en = Math.min(1, e.en + dt / 3); if (e.sec && e.en > 0.35) e.sec = false; }
      if (e.pl) { p.wx = p.wz = 0; } else { p.wx = p.ix * VEL; p.wz = p.iz * VEL; }
    }
    mueve(dt);
  }
  function mueve(dt) {
    for (const e of E) {
      const p = de(e.ti, 0), R = radio(); e.cd = Math.max(0, e.cd - dt); e.st = Math.max(0, e.st - dt); if (e.pu >= 0) { e.pu += dt; if (!e.gol && e.pu > 0.075) da(e); if (e.pu > 0.5) e.pu = -1; }
      if (e.cae) { e.cae += dt; e.x += e.vx * dt; e.z += e.vz * dt; const d = Math.hypot(e.x, e.z), M = PISC - 1.75; if (d > M) { e.x *= M / d; e.z *= M / d; } e.vx *= 1 - dt * 1.6; e.vz *= 1 - dt * 1.6; const y = Y0 + 1.1 * e.cae - 6.5 * e.cae * e.cae; if (y < -0.3 && e.y > -0.3) { salpica(e.x, e.z, 7); sfx.ksplat?.(); splat(e.x, 0.6, e.z, BOLAS[Math.floor(rand(0, 6))], 20, 1.6); } e.y = Math.max(-0.35, y); continue; }
      const go = J.E.go && !T.fase && !finT, wx = go ? p?.wx || 0 : 0, wz = go ? p?.wz || 0 : 0, A = (e.pl ? 34 : e.st > 0 ? 5.2 : 13) * (GEL ? (e.pl ? 0.36 : 0.52) : 1), dx = wx - e.vx, dz = wz - e.vz, l = Math.hypot(dx, dz); if (l > 0) { const k = Math.min(1, (A * dt) / l); e.vx += dx * k; e.vz += dz * k; }
      e.x += e.vx * dt; e.z += e.vz * dt; e.y = Y0; if (Math.hypot(e.x, e.z) > R + 0.04 && !T.fase) cae(e);
    }
    const [a, b] = E, dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1; if (!a.cae && !b.cae && d < RAD * 2) { const nx = dx / d, nz = dz / d, s = RAD * 2 - d, wa = a.pl ? 0.15 : b.pl ? 0.85 : 0.5; a.x -= nx * s * wa; a.z -= nz * s * wa; b.x += nx * s * (1 - wa); b.z += nz * s * (1 - wa); const v = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; if (v > 0) { a.vx -= nx * v * wa; a.vz -= nz * v * wa; b.vx += nx * v * (1 - wa); b.vz += nz * v * (1 - wa); } }
  }
  // ---------- Dibujo ----------
  const V = new THREE.Vector3(), W = new THREE.Vector3(), Q = new THREE.Vector3(); let act = false;
  function pinta(dt, t) {
    let3.pinta(dt); const fin = J.E.ph === 'end';
    ani.forEach((a, k) => { a.y = a.on ? lerp(a.y, 0, 1 - Math.exp(-dt * 6)) : Math.max(-1.5, a.y - dt * 1.5); const av = T.av && k === T.r && !T.fase; a.g.position.set(av ? Math.sin(t * 46) * 0.035 : 0, a.y + (av ? Math.sin(t * 38) * 0.025 : 0), 0); a.g.visible = a.y > -1.3; });
    // Las bolas que han saltado
    let hay = false; LB.forEach((b, i) => { if (b.v || b.y) { b.v -= dt * 19; b.y += b.v * dt; if (b.y < 0) { b.y = 0; b.v = b.v < -2.4 ? -b.v * 0.36 : 0; } hay = true; } const bajo = b.r < RS[T.r] + 0.2 && ani[T.r].on ? 1 : 0; if (hay || act) { M4.makeTranslation(b.x, b.b + b.y - (bajo ? 0.12 : 0), b.z); bol.setMatrixAt(i, M4); } }); if (hay || act) bol.instanceMatrix.needsUpdate = true; act = hay;
    mun.forEach((m, ti) => {
      const e = E[ti], v = Math.hypot(e.vx, e.vz), an = !e.cae && v > 0.35 && e.st <= 0, gana = fin ? rig.some((r) => r.ti === ti && r.gana) : T.fase && T.gan === ti; m.pa += dt * (an ? 4 + v * 2.6 : 0); m.g.position.set(e.x, e.y + (gana ? Math.abs(Math.sin(t * 7)) * 0.32 : 0), e.z); m.g.rotation.y = giro(m.g.rotation.y, e.a, 1); m.sh.visible = !e.cae; m.sh.position.set(e.x, Y0 + 0.015, e.z); m.sh.renderOrder = 1;
      const s = Math.sin(m.pa), ca = Math.cos(e.a), sa = Math.sin(e.a), lado = e.vx * ca - e.vz * sa, frente = e.vx * sa + e.vz * ca, bor = !e.cae && Math.hypot(e.x, e.z) > radio() - 0.55 && e.st > 0; m.cu.position.y = (an ? Math.abs(Math.cos(m.pa)) * 0.07 : Math.sin(t * 2.4 + ti) * 0.02) - (e.pl ? 0.16 : 0); m.cu.rotation.set((e.pu >= 0 && e.pu < 0.2 ? 0.2 : 0) - clamp(frente * 0.03, -0.3, 0.12) + (e.cae ? Math.min(1, e.cae * 1.7) * -0.55 : 0) + (bor ? Math.sin(t * 24) * 0.1 : 0), 0, (an ? s * 0.055 : 0) - clamp(lado * 0.03, -0.2, 0.2)); m.cu.rotation.order = 'YXZ'; m.cu.rotation.y = clamp(-dif(e.a, 0) * 0.36, -0.62, 0.62); m.cu.scale.set(e.pl ? 1.06 : 1, e.pl ? 0.94 : 1, e.pl ? 1.06 : 1);
      m.pies.forEach((q, i) => { const k = i ? 1 : -1, w = an ? s * k : 0; q.position.set(k * (e.pl ? 0.62 : 0.42), Math.max(0, w) * 0.24, an ? Math.cos(m.pa) * k * 0.26 : 0); q.rotation.set(an ? -Math.max(0, w) * 0.4 : 0, e.pl ? k * 0.5 : k * 0.12, 0); });
      // Los guantes salen disparados y vuelven; al esperar suben y bajan
      const p = e.pu, ex = p < 0 ? 0 : p < 0.075 ? p / 0.075 : p < 0.2 ? 1 : Math.max(0, 1 - (p - 0.2) / 0.3), z = 0.78 + ex * 1.35; m.guan.forEach((q, i) => { const k = i ? 1 : -1; V.set(k * lerp(gana ? 1.05 : 0.86, 0.42, ex), (gana ? 2.6 + Math.sin(t * 9 + i * 2) * 0.2 : 1.36 + Math.sin(t * 4 + i * 1.6) * 0.06 + (e.cae ? 0.9 : 0)) - (e.pl ? 0.16 : 0), gana ? 0.2 : z); q.position.copy(V); q.rotation.set(gana ? -1.4 : 0, 0, 0); const c = m.mue[i]; W.set(k * 0.98, 1.44 + m.cu.position.y, 0); c.position.copy(W); Q.copy(V).sub(W); c.scale.set(1, 1, Math.max(0.1, Q.length() - 0.3)); c.rotation.set(-Math.atan2(Q.y, Math.hypot(Q.x, Q.z)), Math.atan2(Q.x, Q.z), 0); });
    });
    for (const r of rig) { const e = E[r.ti], u = r.u, tr = e.cae > 0, fe = r.gana || (T.fase && T.gan === r.ti); r.star.visible = false; animateAnimal(r.a, t + r.i, 0, fe ? 2 : tr || e.st > 0 ? -1 : 0, 0); r.a.rotation.set(0, 0, 0); if (r.rol) r.tag.position.set(e.x, e.y + 4.12, e.z); else r.tag.position.set(e.x, e.y + 0.2, e.z + 1.35); if (r.rol) { r.a.position.set(0, 2.24, -0.1); if (!fe) { const p = e.pu >= 0 && e.pu < 0.22 ? 1 : 0; u.arms[0].rotation.set(-0.9 - p * 0.75, 0, 0.35); u.arms[1].rotation.set(-0.9 - p * 0.75, 0, -0.35); } } else { r.a.position.set(0, 0.62, 0.5); if (!fe) { u.arms[0].rotation.set(-1.2 + (e.pl ? -0.5 : Math.sin(mun[r.ti].pa) * 0.3), 0, 0.2); u.arms[1].rotation.set(-1.2 + (e.pl ? -0.5 : -Math.sin(mun[r.ti].pa) * 0.3), 0, -0.2); } } }
  }
  return partido(stage, info, J);
}

// ---------- Mando: las piernas o los brazos, que se cambian en cada asalto ----------
export function ctrl(c) {
  const { el, g, mine, lv } = c; css(); estilo(); const y = (lv?.ju || []).find((x) => x[0] === mine.id), rol = y ? y[2] : null;
  if (c.first) { g.rol = null; el.innerHTML = '<div class="pqst" id="pqst">¡Mira la pantalla!</div>'; }
  if (!y) return; const ti = y[1], jug = lv.ph === 'go' || lv.ph === 'prac', [k, fa, gan] = lv.as || [0, 0, -1];
  if (g.rol !== rol) { const nue = g.rol !== null; g.rol = rol; el.innerHTML = ''; if (rol) mandoCorre(c, 'mu', 'EMPUJA', 'Apunta con los brazos'); else mandoCorre(c, 'mu', 'PLANTA', 'Mueve las piernas'); const b = el.querySelector('#pqbt'); b.insertAdjacentHTML('beforeend', '<i class="uncd"></i>'); b.style.background = rol ? '#ff8a2a' : '#2fcf76'; if (nue) vibrate([40, 40, 40]); }
  const e = (lv.en || [])[ti] ?? 100; if (rol) recarga(el, ((lv.cd || [])[ti] || 0) / 100); else el.querySelector('#pqbt .uncd').style.setProperty('--p', 100 - e); if (g.fa !== fa) { g.fa = fa; if (fa) vibrate(gan === ti ? [50, 40, 120] : 260); }
  estado(el, lv.ph === 'end' ? 'Mira la pantalla' : !jug ? (rol ? 'Llevas los brazos' : 'Llevas las piernas') : fa ? (gan === ti ? '¡Asalto ganado! Ahora os cambiáis' : 'Asalto perdido. Ahora os cambiáis') : rol ? 'Llevas los brazos: apunta y empuja' : e < 25 ? '¡Suelta PLANTA para descansar!' : 'Llevas las piernas: anda y planta los pies', jug && fa ? (gan === ti ? 's' : 'mal') : '');
}

// El futbolín (2 contra 2): un futbolín de playa con un coco de pelota. En cada pareja, una persona lleva la defensa (el portero y los dos defensas) y la otra el
// ataque (los cuatro medios y los tres delanteros). Con el dedo se deslizan las barras arriba y abajo y con CHUTA los muñecos dan la vuelta. Según con qué parte
// del pie se le dé, el coco sale recto o en diagonal. Los muñecos propios dejan pasar el coco que viene de atrás, y si se queda muerto se le da un meneo a la mesa.
// Gana quien llegue antes a 5 goles; si se acaba el tiempo con empate, gol de oro. Versión sorpresa «Dos cocos» (mg.vr = 1): dos pelotas a la vez, a 7 goles.
import * as THREE from './vendor/three.module.min.js';
import { bag, planks, motes, paint, skin, D, LD } from './mg-mates.js';
import { animateAnimal } from './scene.js';
import { sfx, tone, hiss } from './sfx.js';
import { rand, clamp, gauss, vibrate, holdBtn, dpad, relXY, TEAM_COL } from './mgkit.js';
import { css, splats, giro, estado, aviso } from './mgequipo.js';
import { SOL, lisa, isla, figuras, nivel, partido, camara, letreros, suelta } from './mgisla.js';
import { decorado, cieloCoco, gaviotas, LUZ, PAL } from './decor.js';
import { PC } from './calidad.js';
import { performance } from './reloj.js';

const HX = 5.4, HZ = 2.6, TY = 1.12, BY = TY + 0.84, RB = 0.24, BOCA = 1.3, TOPE = 85, ORO = 25;   // medio campo a lo largo y a lo ancho, altura del césped y de las barras, radio del coco, media portería, tiempo y lo que dura el gol de oro
// Cada barra: dónde está, equipo, papel (0 defensa, 1 ataque), cuántos muñecos, separación entre ellos y cuánto se desliza
const BARRAS = [[-4.85, 0, 0, 1, 0, 1.12], [-3.5, 0, 0, 2, 1.9, 1.28], [-2.1, 1, 1, 3, 1.55, 0.74], [-0.7, 0, 1, 4, 1.22, 0.52], [0.7, 1, 1, 4, 1.22, 0.52], [2.1, 0, 1, 3, 1.55, 0.74], [3.5, 1, 0, 2, 1.9, 1.28], [4.85, 1, 0, 1, 0, 1.12]];
const FU = 12.8, ANG = 5.2, ALC = 0.76, ANC = 0.43, TAPA = 0.33;                     // fuerza del chut, cuánto se abre en diagonal hasta dónde llega el pie (a lo largo y a lo ancho) y cuánto tapa un muñeco quieto

export async function play(stage, info) {
  css();
  const { mg } = info, S = stage.scene, DOS = mg.vr === 1, GOLES = DOS ? 7 : 5, lv = nivel(info), world = new THREE.Group(), clock = { value: 0 }, splat = splats(stage), let3 = letreros(stage, world), warn = aviso(stage), EQ = info.teams.slice(0, 2);
  S.background = new THREE.Color('#9fe3ff'); S.add(world); isla(world, clock, 16.5, 9.6, 5); cieloCoco(world, 'dia', { y: 13 }); gaviotas(world, clock, 9, -26);
  // ---------- La terraza del chiringuito: tarima, barandilla, luces, barra, barriles y palmeras ----------
  { const W = 20, H = 11.6, m = new THREE.Mesh(new THREE.PlaneGeometry(W, H).rotateX(-Math.PI / 2), skin(paint(1600, 928, (c, w, h) => { planks(c, w, h, 24, ['#d9a56c', '#cf9a60', '#e2b07a', '#c98f56'], 9, 1); const g = c.createRadialGradient(w / 2, h * 0.52, h * 0.2, w / 2, h * 0.52, h * 0.62); g.addColorStop(0, 'rgba(70,36,20,.34)'); g.addColorStop(1, 'rgba(70,36,20,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }), { suelo: true })); m.position.set(0, 0.03, 0.2); world.add(m); }
  { const d = decorado(LUZ.dia, 61), { B, F } = d; for (const [x, z, a, b] of [[-12.6, -5.4, 3.6, 3], [12.6, -5.4, 3.6, 3], [0, -8.4, 9, 1.6]]) d.prado(x, z, a, b);
    B.add(D.box, PAL.maderaBaja, [0, -0.1, 0.2], [20.3, 0.24, 11.9]); for (let i = 0; i < 11; i++) B.add(LD.cyl, PAL.cana[i % 2], [-9.7 + i * 1.94, 0.62, -5.4], [0.15, 1.3, 0.15], null, { low: '#8a6428' }); for (const y of [0.55, 1.12]) B.add(D.pole, PAL.cana[0], [0, y, -5.4], [0.075, 19.6, 0.075], [0, 0, Math.PI / 2]); for (const s of [-1, 1]) for (const y of [0.55, 1.12]) B.add(D.pole, PAL.cana[1], [s * 9.75, y, -2.6], [0.075, 5.6, 0.075], [Math.PI / 2, 0, 0]);
    for (const s of [-1, 1]) { d.mastil(s * 9.7, -5.4, 5.2).mastil(s * 9.7, 0.4, 4.4).banderines([s * 9.7, 4.3, 0.4], [s * 9.7, 5.1, -5.4], 0.5, 9); d.palmera(s * 11.4, -6.4, 5.2, 1.1, s > 0 ? 0.4 : 2.7, 1.2).palmera(s * 13, -1.4, 4.4, 1, s > 0 ? 0.4 : 2.7, 1.1).mata(s * 11, -3, 1, 0, 2).mata(s * 11.4, 1.6, 0.9, 0, 1).flores(s * 11, 3.4, 0.8, 8).roca(s * 12.8, 1.4, 0.9); }
    d.banderines([-9.7, 5.1, -5.4], [0, 5, -5.7], 0.9, 15).banderines([0, 5, -5.7], [9.7, 5.1, -5.4], 0.9, 15).mastil(0, -5.7, 5.1); d.chiringuito(-7.6, -7.2, 0.16, 0.95).barril(8.4, -4.4, 1).barril(9, -3.4, 0.9).caja(7.4, -4.5, 0.8).coco(7.4, 0.94, -4.5, 0.26).coco(8.4, 1.18, -4.4, 0.26).sombrilla(-8.6, 3.4, '#ff4d6d', '#fff6e6').barril(-8.3, 2.6, 0.7).caja(8.8, 3.6, 0.8).pelota(8.7, 5, 0.34).arbol(4.6, -8.2, 1.15, 0, 1).arbol(-2.6, -8.6, 1.2, 0, 0).arbol(1.2, -9, 1.1, 0, 2); d.horizonte(-40, 1, -0.4);
    // La mesa: cajón, patas, bandas, esquinas y las dos porterías con el color de quien las defiende
    B.add(D.box, '#8a4f2a', [0, TY - 0.34, 0], [HX * 2 + 1.1, 0.62, HZ * 2 + 0.72], null, { low: '#5f3219' }).add(D.box, '#ffcf4a', [0, TY - 0.36, HZ + 0.375], [HX * 2 + 0.7, 0.3, 0.05]); for (let i = 0; i < 9; i++) F.add(D.ball, i % 2 ? '#ff5f7a' : '#3f9bff', [-4.4 + i * 1.1, TY - 0.36, HZ + 0.4], [0.11, 0.11, 0.05]);
    for (const x of [-1, 1]) for (const z of [-1, 1]) B.add(D.box, '#6a3a1c', [x * (HX - 0.3), (TY - 0.6) / 2, z * (HZ - 0.1)], [0.5, TY - 0.6, 0.5]).add(D.box, '#4a2a55', [x * (HX - 0.3), 0.1, z * (HZ - 0.1)], [0.62, 0.2, 0.62]);
    for (const z of [-1, 1]) B.add(D.box, '#a5602f', [0, TY + 0.22, z * (HZ + 0.19)], [HX * 2 + 1.1, 0.56, 0.38], null, { low: '#7a4220' }).add(D.box, '#ffe0a0', [0, TY + 0.52, z * (HZ + 0.19)], [HX * 2 + 1.14, 0.07, 0.42]);
    for (const x of [-1, 1]) { const col = EQ[x < 0 ? 0 : 1].col; for (const z of [-1, 1]) { const l = HZ - BOCA; B.add(D.box, '#a5602f', [x * (HX + 0.19), TY + 0.22, z * (BOCA + l / 2)], [0.38, 0.56, l], null, { low: '#7a4220' }).add(D.box, '#ffe0a0', [x * (HX + 0.19), TY + 0.52, z * (BOCA + l / 2)], [0.42, 0.07, l]).add(D.box, '#ffffff', [x * (HX - 0.02), TY + 0.27, z * BOCA], [0.12, 0.6, 0.12]).add(D.cone, '#2f9f5c', [x * (HX - 0.14), TY + 0.03, z * (HZ - 0.14)], [0.5, 0.1, 0.5]); } B.add(D.box, '#1d1b3a', [x * (HX + 0.36), TY + 0.16, 0], [0.06, 0.5, BOCA * 2]).add(D.box, '#2a1a30', [x * (HX + 0.18), TY - 0.02, 0], [0.4, 0.04, BOCA * 2]).add(D.box, col, [x * (HX + 0.19), TY + 0.58, 0], [0.46, 0.14, BOCA * 2 + 0.3]).add(D.box, '#ffffff', [x * (HX - 0.02), TY + 0.56, 0], [0.12, 0.1, BOCA * 2 + 0.12]); }
    d.mete(world, clock); }
  { const w = 1296, h = 624, m = new THREE.Mesh(new THREE.PlaneGeometry(HX * 2, HZ * 2).rotateX(-Math.PI / 2), skin(paint(w, h, (c) => {
    const px = (x) => ((x + HX) / (HX * 2)) * w, pz = (z) => ((z + HZ) / (HZ * 2)) * h; for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#3dbb69' : '#35ad5e'; c.fillRect((i / 12) * w, 0, w / 12 + 1, h); } EQ.forEach((t, i) => { c.globalAlpha = 0.2; c.fillStyle = t.col; c.fillRect(i ? w - 130 : 0, pz(-1.55), 130, pz(1.55) - pz(-1.55)); c.globalAlpha = 1; });
    c.strokeStyle = 'rgba(255,255,255,.88)'; c.lineWidth = 8; c.strokeRect(10, 10, w - 20, h - 20); c.beginPath(); c.moveTo(w / 2, 10); c.lineTo(w / 2, h - 10); c.stroke(); c.beginPath(); c.arc(w / 2, h / 2, 112, 0, 7); c.stroke(); for (const s of [0, 1]) c.strokeRect(s ? w - 140 : 10, pz(-1.55), 130, pz(1.55) - pz(-1.55));
    // El coco del centro
    c.fillStyle = 'rgba(29,27,58,.2)'; c.beginPath(); c.arc(w / 2, h / 2, 62, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.55)'; for (const [a, b] of [[-20, -12], [20, -12], [0, 22]]) { c.beginPath(); c.arc(w / 2 + a, h / 2 + b, 11, 0, 7); c.fill(); }
    const g = c.createLinearGradient(0, 0, 0, 70); g.addColorStop(0, 'rgba(10,40,26,.45)'); g.addColorStop(1, 'rgba(10,40,26,0)'); c.fillStyle = g; c.fillRect(0, 0, w, 70); }), { suelo: true })); m.position.y = TY; world.add(m); }
  world.add(motes(clock, { n: 22, box: [-9, 9, 0.6, 5, -5, 4], vel: [0.25, -0.1, 0], cols: ['#ffffff', '#fff0b0'], alpha: 0.6 }));
  // ---------- Quién lleva qué, las barras con sus muñecos, el coco y las sombras ----------
  const rig = figuras(stage, info, world, 0.98), byPid = new Map(rig.map((r) => [r.p.id, r])), ZA = -HZ - 1.62;
  rig.forEach((r) => { r.rol = (EQ[r.ti].ids.indexOf(r.p.id) + mg.n) % 2; r.x = (r.ti ? 1 : -1) * (r.rol ? 1.45 : 4.25); r.z = ZA; r.b = 0.5; r.jn = null; });
  { const B = bag(SOL); for (const r of rig) B.add(D.cyl, EQ[r.ti].col, [r.x, 0.26, ZA], [0.86, 0.5, 0.72], null, { low: '#4a2a55' }).add(D.cyl, '#fff0d0', [r.x, 0.5, ZA], [0.76, 0.05, 0.62]); world.add(B.mesh({ ink: 0.0032 })); }
  const muneco = (B, z, col, dir) => { B.add(D.box, '#2a2748', [0, -0.42, z], [0.17, 0.46, 0.26]).add(D.box, '#1d1b3a', [0.07 * dir, -0.67, z], [0.32, 0.16, 0.3]).add(D.cyl, col, [0, 0.0, z], [0.2, 0.52, 0.27], null, { low: '#2a2748' }).add(D.box, '#ffffff', [0.17 * dir, 0.02, z], [0.05, 0.2, 0.2]).add(D.ball, '#ffe3b8', [0, 0.42, z], [0.23, 0.23, 0.24]).add(D.ball, col, [-0.03 * dir, 0.5, z], [0.24, 0.19, 0.25]); for (const s of [-1, 1]) B.add(D.ball, col, [-0.02 * dir, 0.66, z + s * 0.17], [0.07, 0.11, 0.09]).add(D.dot, '#1d1b3a', [0.21 * dir, 0.42, z + s * 0.09], 0.04); };
  const bar = BARRAS.map(([x, ti, rol, k, sp, ra], i) => { const dir = ti ? -1 : 1, B = bag({ ...SOL, seed: 31 + i }), col = EQ[ti].col, L = HZ * 2 + 2.9; B.add(D.pole, '#dbe4f2', [0, 0, -0.5], [0.055, L, 0.055], [Math.PI / 2, 0, 0]).add(D.cyl, col, [0, 0, -HZ - 1.62], [0.15, 0.62, 0.15], [Math.PI / 2, 0, 0]).add(D.cyl, '#1d1b3a', [0, 0, -HZ - 1.28], [0.1, 0.08, 0.1], [Math.PI / 2, 0, 0]).add(D.ball, '#1d1b3a', [0, 0, HZ + 0.92], 0.1); for (let j = 0; j < k; j++) muneco(B, (j - (k - 1) / 2) * sp, col, dir); const m = suelta(B.mesh({ ink: 0.0032 })); m.position.set(x, BY, 0); world.add(m); return { x, ti, rol, k, sp, ra, dir, m, r: rig.find((r) => r.ti === ti && r.rol === rol), z: 0, vz: 0, kt: 0, gi: 1 }; });
  rig.forEach((r) => { r.ba = bar.filter((q) => q.r === r); });
  const cB = bag(SOL); cB.add(D.ball, '#c98a4e', [0, 0, 0], RB * 1.12, null, { low: '#8a5530' }); for (const [a, b] of [[-0.35, 0.2], [0.35, 0.2], [0, -0.35]]) cB.add(D.dot, '#2a160a', [a * RB, b * RB, RB * 1.02], 0.055); for (const [k, r] of [[[1, 0, 0], [0, 0, 0]], [[0, 0, 1], [Math.PI / 2, 0, 0]]]) cB.add(new THREE.TorusGeometry(RB * 1.11, 0.03, 6, 22), k[0] ? '#fff6e2' : '#8a5530', [0, 0, 0], 1, r);
  const cM = cB.mesh({ ink: 0.0036 }), bolas = [0, 1].slice(0, DOS ? 2 : 1).map((i) => { const m = i ? new THREE.Mesh(cM.geometry, cM.material) : cM; if (i) m.layers.enable(4); suelta(m); m.visible = false; world.add(m); return { i, m, x: 0, z: 0, vx: 0, vz: 0, y: 0, esp: 1, lento: 0, tq: 0, toca: null, q: new THREE.Quaternion(), est: [] }; });
  const NS = 20 + bolas.length, som = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 18).rotateX(-Math.PI / 2), lisa('#0f3a24', 0.3), NS), MT = new THREE.Matrix4(); som.frustumCulled = false; world.add(som);
  const aros = bolas.map((b) => { const m = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.44, 30).rotateX(-Math.PI / 2), lisa(b.i ? '#ffd23f' : '#ffffff', 0.9)); m.position.y = TY + 0.03; m.visible = false; world.add(m); return m; });
  const NE = 9, este = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2), lisa('#ffffff', 0.4), NE * bolas.length); este.frustumCulled = false; world.add(este);
  camara(stage, 1.62, 11.2, 9.3, [0, 0.75, -0.95], 1, 1.7);
  // ---------- Estado ----------
  const pt = [0, 0]; let finT = 0, oro = false, meneo = 0; const eje = new THREE.Vector3(), dq = new THREE.Quaternion();
  const J = {
    id: 'futbolin', world, rig, bar, bolas, T: TOPE, clock, ms: 90, titulo: DOS ? '¡Dos cocos!' : 'El futbolín', sub: DOS ? 'Dos cocos a la vez: gana quien llegue antes a 7 goles' : 'Gana quien llegue antes a 5 goles', ayuda: 'Desliza el dedo para mover tus barras · CHUTA para darle al coco · Dale con el borde del pie y sale en diagonal', ya: '¡A jugar!',
    prepara() { pt[0] = pt[1] = 0; finT = 0; oro = false; meneo = 0; J.T = TOPE; warn(''); rig.forEach((r) => Object.assign(r, { po: 0, pq: 0, v: 0, want: 0, cd: 0, rt: 0, go: 0, ch: 0 })); for (const q of bar) Object.assign(q, { z: 0, vz: 0, kt: 0, gi: 1 }); bolas.forEach((b, i) => Object.assign(b, { esp: 0.7 + i * 1.4, a: i ? 1 : -1, est: [], x: 0, z: 0, vx: 0, vz: 0 })); },
    marca: () => pt.map(String), lider: () => (pt[0] === pt[1] ? [] : [pt[0] > pt[1] ? 0 : 1]), acaba: () => finT > 0 && J.E.t() > finT, rec: (r, f) => (pt[r.ti] >= GOLES ? f - 1.7 : null), valor: (id) => pt[info.team.get(id)],
    vivo: () => ({ ju: rig.map((r) => [r.p.id, r.ti, r.rol, r.cd > 0 ? 1 : 0]), go: pt, or: oro ? 1 : 0 }),
    final: (rank) => (rank.pos?.[1] === 1 ? { big: '¡Empate!', sub: `${pt[0]} a ${pt[1]}` } : { big: `¡Gana el ${EQ[rank[0]].nm.toLowerCase()}!`, sub: oro ? 'Con un gol de oro' : `${Math.max(...pt)} a ${Math.min(...pt)}` }), sim, pinta,
  };
  info.input = (pid, mi) => { const r = byPid.get(pid); if (!r || r.p.bot || mi?.k !== 'fb') return; if (Number.isFinite(Number(mi.u)) && mi.u !== null) r.pq = clamp(Number(mi.u), -1, 1); r.v = clamp(Number(mi.v) || 0, -1, 1); const j = Number(mi.j) || 0; if (r.jn === null) r.jn = j; else if (j !== r.jn) { r.jn = j; r.want = 0.2; } };
  info.onSeat = (pid) => { const r = byPid.get(pid); if (r) { r.jn = null; r.v = 0; } };
  const toc = (f, v = 0.1) => { tone(f, 0.05, 'triangle', v, 0, f * 0.7); hiss(0.03, v * 0.6, 'bandpass', 1600, 0, 900); };
  // Saca desde el agujero de la banda, hacia quien acaba de encajar
  function saca(b) { b.x = rand(-0.12, 0.12); b.z = -HZ + 0.4; b.vx = (b.a || 1) * rand(1.3, 2); b.vz = rand(3.4, 4.4); b.y = 0.5; b.vy = 0; b.esp = 0; b.lento = 0; b.est = []; b.toca = null; sfx.whoosh(); toc(420, 0.14); }
  function gol(b) {
    const ti = b.x > 0 ? 0 : 1; b.esp = 1.6; b.a = b.x > 0 ? 1 : -1; b.dentro = 0; if (J.E.ph !== 'go' && J.E.ph !== 'prac') return; if (finT) return; pt[ti]++; meneo = 0.5; const x = Math.sign(b.x) * (HX + 0.3); splat(x, TY + 0.7, b.z, EQ[ti].col, 22, 1.5); splat(x, TY + 0.8, b.z, '#ffd23f', 14, 1.2); stage.big('¡GOOOL!', 'pop'); setTimeout(() => stage.alive && stage.big(''), 1100); sfx.good(); sfx.confetti?.(); let3.pon('¡Gol!', b.x * 0.86, 2.7, b.z, EQ[ti].col, 1.5); for (const r of rig) r.go = r.ti === ti ? 1.7 : -1.7;
    if (info.dedo) { if (pt[ti] >= GOLES) pt[0] = pt[1] = 0; } else if (J.E.ph === 'go' && (pt[ti] >= GOLES || oro)) finT = J.E.t() + 1.7; J.envia?.(true);
  }
  function golpe(b, q, dz) { b.vx = q.dir * FU * (q.rol ? 1 : 1.1) * rand(0.96, 1.05); b.vz = clamp(dz / ANC, -1, 1) * ANG + q.vz * 0.3 + rand(-0.3, 0.3); b.toca = q; b.tq = 0.24; b.lento = 0; toc(300, 0.2); sfx.tap?.(); splat(b.x, TY + 0.3, b.z, '#ffffff', 5, 0.7); q.r.bien = 0.3; }
  function paso(b, h) {
    b.x += b.vx * h; b.z += b.vz * h; const az = HZ - RB, en = Math.abs(b.z) < BOCA - RB * 0.5; if (Math.abs(b.z) > az) { b.z = Math.sign(b.z) * az; if (Math.abs(b.vz) > 1.4) toc(210, 0.09); b.vz *= -0.84; }
    if (Math.abs(b.x) > HX - RB) { if (!en) { b.x = Math.sign(b.x) * (HX - RB); if (Math.abs(b.vx) > 1.4) toc(190, 0.1); b.vx *= -0.72; } else if (Math.abs(b.x) > HX + 0.12) { gol(b); return; } }
    // Las esquinas tienen cuesta: el coco nunca se queda allí
    if (Math.abs(b.x) > HX - 0.8 && Math.abs(b.z) > HZ - 0.8) { b.vz -= Math.sign(b.z) * 9 * h; b.vx -= Math.sign(b.x) * 3 * h; }
    for (const q of bar) {
      const dx = b.x - q.x; if (Math.abs(dx) > ALC + 0.05) continue; const at = b.vx * q.dir > 0.5;
      for (let i = 0; i < q.k; i++) {
        const dz = b.z - q.z - (i - (q.k - 1) / 2) * q.sp; if (Math.abs(dz) > ANC + 0.05) continue;
        if (q.kt > 0) { const f = dx * q.dir; if (f > -0.34 && f < ALC && Math.abs(dz) < ANC && !(b.tq > 0 && b.toca === q)) { golpe(b, q, dz); return; } continue; }
        if (at) continue; const l = Math.hypot(dx, dz), R = TAPA; if (l >= R || l < 0.001) continue; const nx = dx / l, nz = dz / l; b.x = q.x + nx * R; b.z = q.z + (i - (q.k - 1) / 2) * q.sp + nz * R; const vn = b.vx * nx + b.vz * nz; if (vn < 0) { if (vn < -1.2) toc(260, 0.1); b.vx = (b.vx - 1.3 * vn * nx) * 0.72; b.vz = (b.vz - 1.3 * vn * nz) * 0.72 + q.vz * 0.5; }
      }
    }
  }
  const cubre = (x) => bar.some((q) => { const f = (x - q.x) * q.dir; return f > -0.24 && f < ALC - 0.12; });
  function rueda(b, dt) {
    if (b.esp > 0) { b.esp -= dt; if (b.esp <= 0 && !finT) saca(b); return; } b.tq -= dt; const v = Math.hypot(b.vx, b.vz), n = clamp(Math.ceil((v * dt) / 0.09), 1, 9); for (let i = 0; i < n && !(b.esp > 0); i++) paso(b, dt / n); if (b.esp > 0) return;
    const f = Math.exp(-dt * 0.27); b.vx *= f; b.vz *= f; if (b.y > 0) { b.vy -= 14 * dt; b.y = Math.max(0, b.y + b.vy * dt); if (!b.y) toc(240, 0.1); }
    // Si va muy despacio donde no llega nadie, rueda hacia la barra más cercana; y si se queda muerto, un meneo
    if (v < 1.7 && !cubre(b.x)) { let m = null; for (const q of bar) { const c = q.x + q.dir * 0.24; if (!m || Math.abs(c - b.x) < Math.abs(m - b.x)) m = c; } b.vx += Math.sign(m - b.x) * 3.2 * dt; } b.lento = v < 1.25 ? b.lento + dt : 0; if (b.lento > 3.4) { b.lento = 0; b.vx += rand(1.5, 3) * (Math.random() < 0.5 ? -1 : 1); b.vz += rand(-3.4, 3.4); meneo = 0.5; let3.pon('¡Meneo!', b.x, 2.6, b.z, '#ffd23f', 1); tone(80, 0.18, 'sine', 0.2, 0, 50); }
  }
  // ---------- Los bots: miran por dónde les va a pasar el coco, se ponen delante y chutan ----------
  const rebota = (z) => { const a = HZ - RB; let q = z; for (let i = 0; i < 3 && Math.abs(q) > a; i++) q = Math.sign(q) * 2 * a - q; return clamp(q, -a, a); };
  function piensa(r, dt) {
    const L = lv(r.p); r.rt -= dt;
    if (r.rt <= 0) {
      r.rt = [0.34, 0.24, 0.16][L] * rand(0.8, 1.25); let m = null, ms = 1e9; for (const b of bolas) { if (b.esp > 0) continue; for (const q of r.ba) { const dx = q.x + q.dir * 0.2 - b.x, vi = b.vx * dx > 0 && Math.abs(b.vx) > 0.7, t = vi ? dx / b.vx : 0.55 + Math.abs(dx) * 0.4, s = t + (b.vx * q.dir > 0.5 ? 0.5 : 0); if (s < ms) { ms = s; m = { q, z: rebota(b.z + (vi ? b.vz * Math.min(t, 1.2) : 0)), t }; } } }
      if (m) { const { q, z } = m, gz = rand(-0.75, 0.75), di = Math.max(1, q.dir * HX * q.dir - q.x * q.dir), ap = clamp((((gz - z) * FU) / di / ANG) * ANC, -0.27, 0.27) * [0, 0.6, 1][L], er = gauss() * [0.42, 0.27, 0.17][L]; let me = null; for (let i = 0; i < q.k; i++) { const u = (z - ap + er - (i - (q.k - 1) / 2) * q.sp) / q.ra, c = clamp(u, -1, 1), co = Math.abs(u - c) * q.ra * 6 + Math.abs(c - r.po); if (!me || co < me.co) me = { co, c }; } r.pq = me.c; }
    }
    if (r.cd <= 0) for (const b of bolas) if (!(b.esp > 0) && b.y < 0.2) for (const q of r.ba) { const f = (b.x - q.x) * q.dir; if (f > -0.2 && f < ALC - 0.1 && !(b.vx * q.dir > 5)) for (let i = 0; i < q.k; i++) if (Math.abs(b.z - q.z - (i - (q.k - 1) / 2) * q.sp) < 0.34 && Math.random() < [2.2, 4.6, 9][L] * dt) { r.want = 0.1; return; } }
  }
  function sim(dt) {
    meneo = Math.max(0, meneo - dt); if (J.E.ph === 'go' && !oro && !finT && !info.dedo && J.T - J.E.t() < 0.2 && pt[0] === pt[1]) { oro = true; J.T += ORO; warn('¡Gol de oro! El próximo gol gana'); sfx.alert(); setTimeout(() => warn(''), 2600); J.envia?.(true); }
    for (const r of rig) {
      r.cd -= dt; r.want -= dt; r.go = r.go > 0 ? Math.max(0, r.go - dt) : Math.min(0, r.go + dt); const bot = r.p.bot, L = lv(r.p); if (bot && !finT) piensa(r, dt); else if (r.v) r.pq = clamp(r.pq + r.v * dt * 3, -1, 1);
      const a = r.po, m = bot ? [1.5, 2.2, 3.1][L] : 7.5; r.po = clamp(r.po + clamp(bot ? r.pq - r.po : (r.pq - r.po) * Math.min(1, dt * 24), -m * dt, m * dt), -1, 1); for (const q of r.ba) { q.z = r.po * q.ra; q.vz = dt > 0 ? ((r.po - a) / dt) * q.ra : 0; q.kt -= dt; }
      if (info.dedo) info.dedo.mapa(r.p.id, '#fbz', 0, r.po, true); if (r.want > 0 && r.cd <= 0) { r.cd = 0.44; r.want = 0; for (const q of r.ba) { q.kt = 0.17; q.gi = 0; } hiss(0.09, 0.07, 'bandpass', 900, 0, 2200); info.dedo?.toca(r.p.id, '#pqbt', 170); }
    }
    for (const b of bolas) rueda(b, dt);
    if (DOS && !(bolas[0].esp > 0) && !(bolas[1].esp > 0)) { const [a, b] = bolas, dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz); if (l < RB * 2 && l > 0.001) { const nx = dx / l, nz = dz / l, o = (RB * 2 - l) / 2, k = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; a.x -= nx * o; a.z -= nz * o; b.x += nx * o; b.z += nz * o; if (k > 0) { a.vx -= k * nx; a.vz -= k * nz; b.vx += k * nx; b.vz += k * nz; toc(500, 0.1); } } }
  }
  // ---------- Dibujo ----------
  function pinta(dt, t) {
    let3.pinta(dt); const fin = J.E.ph === 'end'; let n = 0, e = 0; world.position.set(meneo > 0 ? Math.sin(t * 60) * meneo * 0.07 : 0, 0, 0); const pon = (x, z, s) => som.setMatrixAt(n++, MT.makeScale(s, 1, s).setPosition(x, TY + 0.012, z));
    for (const q of bar) { q.gi = Math.min(1, q.gi + dt / 0.32); const g = q.gi < 1 ? Math.PI * 2 * (1 - (1 - q.gi) ** 2) : 0; q.m.position.z = q.z; q.m.rotation.z = q.dir * g; for (let i = 0; i < q.k; i++) pon(q.x, q.z + (i - (q.k - 1) / 2) * q.sp, 0.25); }
    for (const b of bolas) {
      b.m.visible = !(b.esp > 0) || (b.esp > 1.3 && J.E.go); const ar = aros[b.i]; ar.visible = !(b.esp > 0); ar.position.x = b.x; ar.position.z = b.z; if (!b.m.visible) { pon(0, 0, 0); for (let i = 0; i < NE; i++) este.setMatrixAt(e++, MT.makeScale(0, 0, 0)); continue; } if (b.esp > 0) { b.x += b.vx * dt * 0.3; b.y = Math.max(-0.4, b.y - dt * 2); }
      b.m.position.set(b.x, TY + RB + b.y, b.z); const v = Math.hypot(b.vx, b.vz); if (v > 0.01 && dt > 0) { eje.set(b.vz / v, 0, -b.vx / v); b.m.quaternion.premultiply(dq.setFromAxisAngle(eje, (v * dt) / RB)); } pon(b.x, b.z, 0.26); b.est.unshift([b.x, b.z]); if (b.est.length > NE * 2) b.est.length = NE * 2; for (let i = 0; i < NE; i++) { const p = b.est[i * 2], s = p && v > 3.5 ? 0.2 * (1 - i / NE) : 0; este.setMatrixAt(e++, MT.makeScale(s, s, s).setPosition(p ? p[0] : 0, TY + 0.02 + i * 0.001, p ? p[1] : 0)); }
    }
    while (n < NS) pon(0, 0, 0); som.count = NS; som.instanceMatrix.needsUpdate = este.instanceMatrix.needsUpdate = true; let vb = bolas[0]; if (DOS && vb.esp > 0) vb = bolas[1];
    for (const r of rig) {
      const u = r.u, si = r.go > 0 || r.gana, no = r.go < 0 && !fin; animateAnimal(r.a, t + r.i, 0, si ? 2 : no ? -1 : 0, 0); r.a.position.set(r.x, r.b + (si ? Math.abs(Math.sin(t * 8 + r.i)) * 0.32 : 0), r.z + r.po * 0.12); r.sh.position.set(r.x, r.b + 0.03, r.z); r.star.visible = false; r.a.rotation.y = giro(r.a.rotation.y, fin || vb.esp > 0 ? 0 : clamp((vb.x - r.x) * 0.1, -0.5, 0.5), dt * 6);
      if (!si && !no && !fin) { const k = r.cd > 0.2 ? Math.sin((0.44 - r.cd) * 13) * 0.6 : 0, a = r.po; u.arms[0].rotation.set(-1.25 - a * 0.25 + k, 0, -0.12); u.arms[1].rotation.set(-1.25 - a * 0.25 - k, 0, 0.12); }
    }
  }
  return partido(stage, info, J);
}

// ---------- Mando: una guía por la que se desliza el dedo y CHUTA (en el ordenador, las flechas y el espacio) ----------
const MESA = (ti, rol, col) => `<svg viewBox="0 0 124 66" aria-hidden="true"><rect x="4" y="4" width="116" height="58" rx="7" fill="#2f9f5c" stroke="#1d1b3a" stroke-width="5"/><path d="M62 6v54" stroke="rgba(255,255,255,.5)" stroke-width="2"/>${BARRAS.map(([x, t, r, k, s]) => { const p = 62 + x * 10.4, m = t === ti && r === rol; return `<g opacity="${m ? 1 : 0.32}"><path d="M${p} 2v62" stroke="${m ? '#ffffff' : '#1d1b3a'}" stroke-width="${m ? 3 : 2}"/>${Array.from({ length: k }, (_, i) => `<circle cx="${p}" cy="${33 + (i - (k - 1) / 2) * s * 9.6}" r="${m ? 5.5 : 4}" fill="${m ? col : '#1d1b3a'}" stroke="#1d1b3a" stroke-width="2.200"/>`).join('')}</g>`; }).join('')}</svg>`;
export function ctrl(c) {
  const { el, g, mg, mine, lv, send } = c; css();
  if (!document.getElementById('fbcss')) { const e = document.createElement('style'); e.id = 'fbcss'; e.textContent = (self.PAz || String)(`#cmg .fbr{flex:1;min-height:0;width:100%;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,.9fr) auto;gap:clamp(10px,2.6cqw,26px);align-items:center;padding-bottom:8px}#cmg .fbz{position:relative;align-self:stretch;min-height:0;border:4px solid rgba(255,255,255,.28);border-radius:clamp(16px,4cqmin,28px);background:rgba(20,16,56,.5);touch-action:none;overflow:hidden}#cmg .fbz:before{content:"";position:absolute;left:50%;top:9%;bottom:9%;width:12px;margin-left:-6px;border-radius:9px;background:#dbe4f2;border:3px solid #1d1b3a}#cmg .fbz i{position:absolute;left:50%;top:50%;width:min(62%,150px);height:clamp(44px,17cqh,86px);transform:translate(-50%,-50%);border:4px solid #1d1b3a;border-radius:18px;background:var(--fc,#ffd23f);box-shadow:0 5px 0 #1d1b3a,inset 0 0 0 4px rgba(255,255,255,.3);pointer-events:none}#cmg .fbz i:after{content:"";position:absolute;left:26%;right:26%;top:50%;height:16px;margin-top:-8px;border:solid #1d1b3a;border-width:4px 0;opacity:.55}#cmg .fbz span{position:absolute;left:8px;right:8px;bottom:6px;text-align:center;font:800 12px/1.2 Nunito,sans-serif;color:rgba(255,255,255,.75);pointer-events:none}#cmg .fbz span.no{display:none}#cmg .fbm{display:grid;gap:6px;justify-items:center;text-align:center;font:400 clamp(15px,5cqmin,28px)/1.1 "Lilita One",sans-serif;color:#fff}#cmg .fbm svg{width:100%;max-width:330px;height:auto}#cmg .fbj{align-self:stretch;position:relative;min-width:0}@container cmg (max-aspect-ratio:1/1){#cmg .fbr{grid-template-columns:minmax(0,1fr) auto;grid-template-rows:auto minmax(0,1fr)}#cmg .fbm{grid-column:1/3;grid-row:1}#cmg .fbm svg{max-width:min(100%,46cqh)}#cmg .fbr>.rnd{align-self:end;margin-bottom:6cqh}}`); document.head.append(e); }
  if (c.first) {
    const ti = Math.max(0, mg.tm.findIndex((t) => t.includes(mine.id))), rol = (mg.tm[ti].indexOf(mine.id) + mg.n) % 2, raton = PC && !el.closest('.dmf'); Object.assign(g, { u: 0, v: 0, j: 1, at: 0, tm: 0, ti, rol });
    el.innerHTML = `<div class="pqst" id="pqst">¡Mira la pantalla!</div><div class="fbr">${raton ? '<div class="fbj" id="fbj"></div>' : '<div class="fbz" id="fbz"><i></i><span>Desliza arriba y abajo</span></div>'}<div class="fbm" id="fbm"></div><button class="rnd pqj" id="pqbt">CHUTA</button></div>`; g.pinta = (col) => { if (g.col === col) return; g.col = col; el.querySelector('#fbm').innerHTML = `${MESA(ti, rol, col)}<span>${rol ? 'Llevas el ataque' : 'Llevas la defensa'}</span>`; el.style.setProperty('--fc', col); };
    const out = (ya) => { clearTimeout(g.tm); const w = 34 - (performance.now() - g.at); if (!ya && w > 0) { g.tm = setTimeout(() => out(true), w); return; } g.at = performance.now(); send({ g: mg.n, k: 'fb', ...(raton ? { v: Math.round(g.v * 100) / 100 } : { u: Math.round(g.u * 200) / 200 }), j: g.j }, true); }, z = el.querySelector('#fbz');
    if (raton) dpad(el.querySelector('#fbj'), (x, y) => { g.v = y; out(!y); }, 'Desliza arriba y abajo');
    else { const k = z.querySelector('i'), M = 0.2, pon = (e) => { const [, v] = relXY(z, e); g.u = clamp((v - 0.5) / (0.5 - M), -1, 1); k.style.top = `${(0.5 + g.u * (0.5 - M)) * 100}%`; out(false); }; let id = null; z.donde = (_, u) => [0.5, 0.5 + u * (0.5 - M)]; z.addEventListener('pointerdown', (e) => { e.preventDefault(); if (id !== null) return; id = e.pointerId; try { z.setPointerCapture(id); } catch { /* */ } z.querySelector('span').classList.add('no'); pon(e); }); z.addEventListener('pointermove', (e) => { if (e.pointerId === id) pon(e); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) z.addEventListener(n, (e) => { if (e.pointerId === id) { id = null; out(true); } }); z.addEventListener('contextmenu', (e) => e.preventDefault()); }
    holdBtn(el.querySelector('#pqbt'), () => { g.j++; out(true); vibrate(15); }, () => {}); c.onLeave(() => clearTimeout(g.tm)); out(true); g.pinta('#ffd23f'); g.go = null;
  }
  g.pinta(TEAM_COL[g.ti]); if (!lv) return; const y = (lv.ju || []).find((x) => x[0] === mine.id); if (!y) return; const go = lv.go || [0, 0], k = go.join('-'); if (g.go !== null && g.go !== k) vibrate(go[g.ti] > Number(String(g.go).split('-')[g.ti]) ? [50, 40, 120] : 200); g.go = k;
  const jug = lv.ph === 'go' || lv.ph === 'prac'; estado(el, lv.ph === 'end' ? 'Mira la pantalla' : !jug ? '¡Preparados!' : lv.or ? '¡Gol de oro! El próximo gana' : g.rol ? 'Lleva a los medios y a los delanteros' : 'Lleva al portero y a los defensas', lv.or && jug ? 's' : '');
}

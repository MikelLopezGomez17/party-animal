// Sobre el caparazón (todos contra el cangrejo gigante): se juega encima de él, en alta mar. Se encienden tantos puntos como personas juegan y hay que pisarlos todos a la vez para que
// le duela. En la segunda mitad cada punto lleva el nombre y el color de una persona, y tiene que ir ella. Para quitarse a todos de encima barre el caparazón con una pinza, que se
// salta, y se sacude, que hace resbalar. Si se tarda mucho en pisar los puntos, se apaga uno de los que faltan: así no se queda parada la partida si alguien no está jugando.
import * as THREE from './vendor/three.module.min.js';
import { bag, motes, paint, skin, tube, rng, D } from './mg-mates.js';
import { animateAnimal } from './scene.js';
import { sfx, tone, hiss } from './sfx.js';
import { rand, clamp, lerp, gauss, vibrate, wait, nameTag } from './mgkit.js';
import { css, splats, trot, giro, mandoCorre, estado, aviso, separa } from './mgequipo.js';
import { SOL, lisa, disco, mar, figuras, nivel, leeMando, partido, camara, letreros, suelta, flotadores, alAgua, nadando } from './mgisla.js';
import { decorado, cieloCoco, gaviotas, LUZ } from './decor.js';
import { css as cssJ, mkL, vida, barra, ponBarra, premio, ruge, rie } from './mgjefe.js';
import { ojo, pinza, tramo, hacia, ROJO, ROJO2, CLARO, CREMA } from './cangrejon.js';
import { performance } from './reloj.js';

const SX = 7.7, SZ = 5.35, ALTO = 1.5, AX = 6.5, AZ = 4.35, TOPE = 70, VEL = 4.9, RP = 0.98, G = 17, V0 = 7.2;   // caparazón (medio ancho, medio fondo y altura), por dónde se corre, tiempo, velocidad, radio de un punto, y caída e impulso del salto
const VIDA = { 2: 17, 3: 16, 4: 15 }, CADA = [5.4, 4.5, 3.8], VB = [8, 9.2, 10.4], LEVANTA = 1.05, ANCHO = 0.95, LARGO = 9;   // golpes que aguanta, cada cuánto ataca y lo deprisa que barre (por fases), lo que avisa antes, media anchura de la pinza y de dónde a dónde va
export const alto = (x, z) => ALTO * Math.sqrt(Math.max(0, 1 - (x / SX) ** 2 - (z / SZ) ** 2));
const _n = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), tumba = (m, x, z, sube = 0.05) => { const y = alto(x, z); _n.set((ALTO * ALTO * x) / (SX * SX), y, (ALTO * ALTO * z) / (SZ * SZ)).normalize(); m.quaternion.setFromUnitVectors(UP, _n); m.position.set(x + _n.x * sube, y + _n.y * sube, z + _n.z * sube); };

export async function play(stage, info) {
  css(); cssJ();
  const S = stage.scene, lv = nivel(info), world = new THREE.Group(), lomo = new THREE.Group(), clock = { value: 0 }, sp0 = splats(stage), splat = (x, y, z, ...q) => sp0(x, y + lomo.position.y, z, ...q), let3 = letreros(stage, lomo), warn = aviso(stage), barraV = vida(stage), N = info.pl.length, mk = mkL(SOL);
  S.background = new THREE.Color('#8fdcf4'); S.add(world); world.add(lomo); cieloCoco(world); gaviotas(world, clock, 8, -14); { const a = mar(clock, SX - 0.2, SZ - 0.2, SZ - 0.2, 0.4, [[-16.5, -10, 2.3], [17, -9, 2.2]]); a.position.z = 0; world.add(a); }
  { const d = decorado(LUZ.dia, 83); d.isla(-16.5, -10, 2.3).palmera(-16.5, -10, 4.2, 1, 0.6, 1.1).roca(-15.2, -9.2, 0.9).mata(-17.6, -9.4, 0.8, 0, 1).isla(17, -9, 2.2).palmera(17.2, -9.2, 3.8, 0.9, 2.6, 1.05).cofre?.(16, -8, 0.8); d.penon(-9, -19, 3.6, 4.4, 3, 0, 5).penon(8.4, -20, 4.6, 5, 3.4, 0, 5).boya(-11.4, 4.4).boya(11.6, 5).roca(-12.4, -2, 1.3).roca(12.8, -1.4, 1.1).horizonte(-52, 1, -0.4); d.mete(world, clock); }
  world.add(motes(clock, { n: 26, box: [-11, 11, 0.4, 7, -9, 6], vel: [0.4, 0.05, 0.05], cols: ['#ffffff', '#d8f8ff'], alpha: 0.6 }));
  // ---------- El caparazón ----------
  { const P = [], U = [], I = [], NA = 72, NR = 14; P.push(0, ALTO, 0); U.push(0.5, 0.5); for (let k = 1; k <= NR; k++) { const q = Math.sin((k / NR) * Math.PI / 2); for (let i = 0; i < NA; i++) { const a = (i / NA) * Math.PI * 2, x = Math.cos(a) * q, z = Math.sin(a) * q; P.push(x * SX, ALTO * Math.sqrt(Math.max(0, 1 - q * q)), z * SZ); U.push(0.5 + x * 0.5, 0.5 - z * 0.5); } }
    for (let i = 0; i < NA; i++) { const j = (i + 1) % NA; I.push(0, 1 + j, 1 + i); for (let k = 0; k < NR - 1; k++) { const o = 1 + k * NA; I.push(o + i, o + j, o + NA + i, o + j, o + NA + j, o + NA + i); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
    const tex = paint(1540, 1070, (c, w, h) => { const R = rng(19), el = (x, y, a, b, r = 0) => { c.beginPath(); c.ellipse(w / 2 + x * w / 2, h / 2 + y * h / 2, a * w / 2, b * h / 2, r, 0, 7); }, gr = c.createRadialGradient(w / 2, h / 2, h * 0.1, w / 2, h / 2, w * 0.52); gr.addColorStop(0, '#ff7148'); gr.addColorStop(0.62, '#ff5a36'); gr.addColorStop(1, '#d53c2a'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(170,38,30,.36)'; c.lineWidth = 9; c.lineCap = 'round'; for (const k of [0.86, 0.93]) { el(0, 0, k, k); c.stroke(); } for (const s of [-1, 1]) { c.beginPath(); c.moveTo(w / 2 + s * w * 0.05, h * 0.16); c.bezierCurveTo(w / 2 + s * w * 0.2, h * 0.3, w / 2 + s * w * 0.1, h * 0.5, w / 2 + s * w * 0.15, h * 0.72); c.stroke(); c.beginPath(); c.moveTo(w / 2 + s * w * 0.15, h * 0.72); c.quadraticCurveTo(w / 2 + s * w * 0.26, h * 0.8, w / 2 + s * w * 0.37, h * 0.68); c.stroke(); c.beginPath(); c.moveTo(w / 2 + s * w * 0.16, h * 0.34); c.quadraticCurveTo(w / 2 + s * w * 0.29, h * 0.28, w / 2 + s * w * 0.4, h * 0.36); c.stroke(); }
      for (let i = 0; i < 46; i++) { const a = R() * 6.3, q = Math.sqrt(R()) * 0.9, r = 0.018 + R() * 0.045, x = Math.cos(a) * q, y = Math.sin(a) * q; c.fillStyle = 'rgba(190,46,34,.35)'; el(x + 0.004, y + 0.012, r * 1.1, r * 1.5, R()); c.fill(); c.fillStyle = i % 3 ? '#ff9468' : '#ffab7e'; el(x, y, r, r * 1.4, R()); c.fill(); }
      c.fillStyle = 'rgba(255,255,255,.16)'; el(-0.34, -0.42, 0.3, 0.13, -0.3); c.fill(); });
    const m = new THREE.Mesh(g, skin(tex, { suelo: true })); lomo.add(m); }
  { const L = [], cono = D.cone, bajo = new THREE.SphereGeometry(1, 40, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), borde = new THREE.TorusGeometry(1, 0.045, 9, 64).rotateX(Math.PI / 2), R = rng(5); L.push([bajo, ROJO2, [0, 0, 0], [SX, 1.7, SZ]], [borde, '#e8452f', [0, 0.02, 0], [SX, 5, SZ]]);
    for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2 + 0.12, x = Math.cos(a), z = Math.sin(a); if (z < -0.86) continue; L.push([cono, CREMA, [x * (SX + 0.2), 0.1, z * (SZ + 0.2)], [0.36, 1.05, 0.36], hacia(x, 0.35, z)]); }
    for (let i = 0; i < 12; i++) { const a = R() * 6.3, q = 0.93, x = Math.cos(a) * q * SX, z = Math.sin(a) * q * SZ; if (z < -4.4) continue; L.push([cono, i % 3 ? CREMA : '#cfe6d8', [x, alto(x, z) + 0.1, z], [0.22, 0.34, 0.22], hacia(x / SX, 1.4, z / SZ)]); }
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const z = -1.6 + i * 2; L.push([tube([[s * 6.9, -0.1, z], [s * 8.6, 0.9, z + 0.3], [s * 9.7, 0.2, z + 0.6]], 0.42, 14, 9), ROJO, [0, 0, 0], 1], [cono, CLARO, [s * 10.1, -0.62, z + 0.72], [0.42, 1.9, 0.42], hacia(s * 0.4, -1, 0.12)]); }
    lomo.add(mk(L, 1)); }
  // Los ojos asoman por delante y miran hacia atrás, a quien lleva encima
  const ojos = [-1, 1].map((s) => { const e = ojo(mk, s); e.position.set(s * 1.75, 0.5, -SZ - 0.25); e.scale.setScalar(1.5); lomo.add(e); return e; }), O = { fu: 0, l: 0, bl: 2, ko: false, m: new THREE.Vector3(0, 1, 2) };
  const brazos = [-1, 1].map((s) => { const a = mk([[D.cyl, ROJO, [0, 0, 0], [0.62, 1, 0.62], null, { low: ROJO2 }]], 1), b = mk([[D.cyl, ROJO, [0, 0, 0], [0.52, 1, 0.52]]], 1), c = mk([[D.ball, ROJO, [0, 0, 0], 0.72]], 1), p = pinza(mk, s); p.scale.set(1.3, 1.62, 0.62); lomo.add(a, b, c, p); return { s, a, b, c, p, W: new THREE.Vector3(s * 8.4, 2.4, -3.6), r: new THREE.Vector3(0, 0, -s * 0.2), qt: new THREE.Vector3(), rt: [0, 0, 0], ab: 0.3, vel: 8, H: new THREE.Vector3(s * 5.6, 0, -4.5), E: new THREE.Vector3() }; });
  // ---------- Los puntos ----------
  const marcas = Array.from({ length: 4 }, () => { const g = new THREE.Group(), a = new THREE.Mesh(disco, lisa('#ffe14d', 0.6)), b = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 40).rotateX(-Math.PI / 2), lisa('#ffffff', 0.95)), c = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 40).rotateX(-Math.PI / 2), lisa('#ffffff', 0.6)); a.scale.setScalar(RP * 0.9); b.scale.setScalar(RP); b.position.y = 0.012; c.position.y = 0.02; g.add(a, b, c); g.visible = false; lomo.add(g); return { g, a, b, c, on: false, x: 0, z: 0, de: null, q: 0, k: 0 }; });
  const flechas = Array.from({ length: 6 }, () => { const h = new THREE.Shape(); h.moveTo(-0.5, -0.9); h.lineTo(0.35, 0); h.lineTo(-0.5, 0.9); h.lineTo(0.05, 0.9); h.lineTo(0.9, 0); h.lineTo(0.05, -0.9); h.closePath(); const m = new THREE.Mesh(new THREE.ShapeGeometry(h).rotateX(-Math.PI / 2), lisa('#ffffff', 0.8)), g = new THREE.Group(); g.add(m); g.visible = false; lomo.add(g); return { g, m }; });
  const est = new THREE.Group(), eM = lisa('#ffd23f'); for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), eM); m.position.set(Math.cos(i * 0.898) * 2.9, Math.sin(i * 2.1) * 0.15, Math.sin(i * 0.898) * 1.1); est.add(m); } est.position.set(0, 4.6, -SZ); est.visible = false; lomo.add(est);
  const rig = figuras(stage, info, lomo, 0.74), byPid = new Map(rig.map((r) => [r.p.id, r])); flotadores(rig); const nom = new Map(rig.map((r) => { const t = nameTag(r.p.nm, r.p.co, 0.6); t.visible = false; t.renderOrder = 8; lomo.add(t); return [r, t]; }));
  camara(stage, 1.62, 11.4, 10.9, [0, 0.5, -1.15], 1, 1.85);
  // ---------- Estado ----------
  const st = { vi: 1, vt: 1, lu: 0, ne: 0, at: null, na: 0, sac: 0, sq: 0, col: false, sub: 1, gl: 0, fin: false, tem: 0, rol: 0 };
  const fase = () => (st.vi > st.vt * 0.67 ? 0 : st.vi > st.vt * 0.34 ? 1 : 2), vivas = () => marcas.filter((m) => m.on), encima = (r, m) => r.stun <= 0 && r.y < 0.3 && Math.hypot(r.x - m.x, r.z - m.z) < RP;
  const J = {
    id: 'caparazon', world, rig, st, marcas, brazos, T: TOPE, clock, ms: 90, titulo: 'Sobre el caparazón', sub: 'Todos contra el cangrejo gigante', ayuda: 'Pisad todos los puntos a la vez · SALTA cuando pase la pinza', ya: '¡Todos a una!',
    prepara() {
      Object.assign(st, { vt: VIDA[N] || 15, vi: VIDA[N] || 15, lu: 0.5, ne: 0, at: null, na: 5, sac: 0, sq: 0, col: false, sub: J.E?.ph === 'intro' || !J.E ? 1 : 0, gl: 0, fin: false, tem: 0, rol: 0, av: false }); O.ko = false; for (const m of marcas) m.on = false; warn(''); barraV.pon(1, false);
      rig.forEach((r, i) => { const a = Math.PI / 2 + ((i + 0.5) / N) * Math.PI * 2; Object.assign(r, { x: Math.cos(a) * 2.6, z: Math.sin(a) * 1.7 + 0.3, y: 0, vx: 0, vz: 0, vy: 0, stun: 0, inv: 0, pts: 0, want: -1, ix: 0, iz: 0, me: null, nt: 0, agua: 0, sa: null, fe: false, go: 0 }); r.a.rotation.set(0, 0, 0); r.flo.visible = false; });
    },
    marca: () => info.teams.map((t) => String(byPid.get(t.ids[0]).pts)), lider: () => { const m = Math.max(...rig.map((r) => r.pts)); return m ? rig.filter((r) => r.pts === m).map((r) => r.ti) : []; }, rec: (r) => r.pts, valor: (id) => byPid.get(id).pts,
    vence: () => st.vi <= 0, acaba: () => { st.fi = J.E.t(); return st.vi <= 0 && !info.dedo; }, dat: () => `${st.vi <= 0 ? 'vencido' : 'se escapa'} en ${(st.fi || 0).toFixed(0)} s, le quedan ${st.vi}/${st.vt}, ${rig.map((r) => r.pts).join('-')}, golpes ${rig.map((r) => r.go).join('-')}`,
    vivo: () => ({ vi: Math.round((st.vi / st.vt) * 100), en: rig.filter((r) => r.en).map((r) => r.p.id), au: rig.filter((r) => r.stun > 0).map((r) => r.p.id), ba: st.at && st.at.k === 0 ? 1 : st.sac > 0 ? 2 : 0, co: st.col ? 1 : 0, lu: vivas().length }),
    final: (rank) => (rank.ok ? { big: '¡Cangrejo vencido!', sub: 'No puede más con vuestros pisotones' } : { big: '¡Al agua!', sub: st.vi === 1 ? 'Le faltaba un pisotón' : `Le faltaban ${st.vi} pisotones` }),
    async cierre() {
      warn(''); st.fin = true; st.at = null; st.sac = 0; for (const m of marcas) m.on = false; const ok = st.vi <= 0; if (ok) { O.ko = true; st.sq = 1; tone(420, 1.1, 'triangle', 0.2, 0, 70); sfx.kcheer(); for (const r of rig) r.fe = true; await wait(1100); premio({ x: 0, z: -2 }, splat); await wait(1700); } else {
        rie(); await wait(900); st.sq = 1; ruge(0.7); rig.forEach((r, i) => { const a = Math.atan2(r.z + 0.3, r.x || 0.1) * 0.7 + 0.45 + i * 0.12; alAgua(r, Math.cos(a) * (SX + 2.4), Math.max(1.4, Math.sin(a) * (SZ + 1.5)), alto(r.x, r.z)); }); sfx.fall(); await wait(2100); }
    }, sim, pinta,
  };
  info.input = (pid, mi) => { const r = byPid.get(pid); if (r && !r.p.bot && mi?.k === 'cp') leeMando(r, mi); };
  info.onSeat = (pid) => { const r = byPid.get(pid); if (r) { r.ix = r.iz = 0; r.jn = null; } };
  // Enciende los puntos de una ronda: repartidos, y ninguno debajo de nadie
  function enciende() {
    st.col = st.vi <= Math.floor(st.vt / 2); const L = []; for (let k = 0; k < N; k++) { let mejor = null; for (let i = 0; i < 26; i++) { const a = rand(0, 6.283), q = Math.sqrt(rand(0.03, 0.86)), x = Math.cos(a) * q * AX, z = Math.sin(a) * q * AZ, d1 = Math.min(9, ...L.map((p) => Math.hypot(p[0] - x, p[1] - z))), d2 = Math.min(...rig.map((r) => Math.hypot(r.x - x, r.z - z))), v = Math.min(d1, 3.4) * 2 + Math.min(d2, 1.9) + rand(0, 0.8); if (d1 > 2.3 && (!mejor || v > mejor.v)) mejor = { v, x, z }; } if (!mejor) { const a = k * 1.57 + 0.6; mejor = { x: Math.cos(a) * 4, z: Math.sin(a) * 2.7 }; } L.push([mejor.x, mejor.z]); }
    const de = [...rig].sort(() => Math.random() - 0.5); marcas.forEach((m, i) => { m.on = i < N; if (!m.on) return; [m.x, m.z] = L[i]; m.de = st.col ? de[i] : null; m.q = 0; m.k = 0; m.pri = null; tumba(m.g, m.x, m.z); }); if (st.col && !st.av) { st.av = true; warn('¡Ahora buscad vuestro nombre!'); st.tav = 2.6; } st.tem = 0; for (const r of rig) { r.me = null; r.nt = rand(0.05, 0.2) + [1, 0.45, 0.14][lv(r.p)]; } tone(660, 0.1, 'triangle', 0.13, 0, 880); tone(880, 0.12, 'triangle', 0.11, 0.09, 1100); J.envia?.(true);
  }
  function duele() {
    st.gl++; st.vi = Math.max(info.dedo ? Math.ceil(st.vt * 0.3) : 0, st.vi - 1); barraV.pon(st.vi / st.vt); st.sq = 1; for (const m of vivas()) { m.on = false; const r = rig.find((o) => encima(o, m)); splat(m.x, alto(m.x, m.z) + 0.3, m.z, r ? r.p.co : '#ffe14d', 9, 1.1); splat(m.x, alto(m.x, m.z) + 0.3, m.z, '#ffffff', 4, 0.8); if (r) { r.pts += 1; if (m.pri === r && vivas().length >= 0) r.vy = 3.4, r.y = 0.02; } }
    const pr = marcas.filter((m) => m.pri).sort((a, b) => a.tp - b.tp)[0]; if (pr) { pr.pri.pts += 1; let3.pon('+1', pr.pri.x, alto(pr.pri.x, pr.pri.z) + 2, pr.pri.z, '#ffd23f', 1.2); } for (const m of marcas) m.pri = null; let3.pon('¡AU!', rand(-1.4, 1.4), 4.2, -SZ + 0.6, '#ffffff', 2); st.lu = 0.75; sfx.kbonk(); sfx.good(); tone(300, 0.28, 'sawtooth', 0.12, 0, 640); J.envia?.(true);
  }
  function golpeado(r, vx) { if (r.stun > 0 || r.inv > 0) return; r.go++; r.stun = 1.3; r.inv = 2; r.vx = Math.sign(vx) * 6.5; r.vz = rand(-1.5, 1.5); r.vy = 4; r.y = 0.05; sfx.kbonk(); J.envia?.(true); }
  // ---------- Los bots ----------
  function reparte() {   // a qué punto va cada cual: primero quien ya está encima o va directo a uno, y los bots a los que quedan
    const L = vivas(), libres = new Set(L); if (st.col) { for (const r of rig) r.me = L.find((m) => m.de === r) || null; return; } for (const r of rig) { const m = L.find((q) => libres.has(q) && encima(r, q)); r.me = m || null; if (m) libres.delete(m); }
    for (const r of rig) if (!r.p.bot && !r.me && r.stun <= 0) { let b = null; for (const m of libres) { const dx = m.x - r.x, dz = m.z - r.z, l = Math.hypot(dx, dz) || 1, c = l - 2 * ((dx * r.ix + dz * r.iz) / l); if (!b || c < b.c) b = { m, c }; } if (b) { r.me = b.m; libres.delete(b.m); } }
    const q = rig.filter((r) => r.p.bot && !r.me); while (q.length && libres.size) { let b = null; for (const r of q) for (const m of libres) { const d = Math.hypot(m.x - r.x, m.z - r.z); if (!b || d < b.d) b = { r, m, d }; } b.r.me = b.m; libres.delete(b.m); q.splice(q.indexOf(b.r), 1); }
  }
  function piensa(r, dt) {
    const L = lv(r.p); r.nt -= dt; let mx = 0, mz = 0; if (st.at && st.at.k === 0) { const a = st.at; if (r.sa !== a) { r.sa = a; r.sm = Math.random() < [0.2, 0.09, 0.03][L] ? 9 : 0.41 + gauss() * [0.1, 0.06, 0.03][L]; } const tc = ((r.x - a.x) * a.d) / a.v; if (a.t > LEVANTA && tc > 0 && tc < r.sm + ANCHO / a.v && r.y <= 0 && r.sm < 5) { r.want = performance.now(); r.sm = 9; } }
    if (r.nt <= 0 && r.me && r.me.on) { const dx = r.me.x - r.x, dz = r.me.z - r.z, l = Math.hypot(dx, dz); if (l > 0.22) { const k = Math.min(1, l * 1.5) * [0.8, 0.92, 1][L]; mx = (dx / l) * k; mz = (dz / l) * k; } } else if (!r.me) { const l = Math.hypot(r.x, r.z); if (l > 2) { mx = (-r.x / l) * 0.45; mz = (-r.z / l) * 0.45; } }
    r.ix = lerp(r.ix, mx, Math.min(1, dt * 11)); r.iz = lerp(r.iz, mz, Math.min(1, dt * 11));
  }
  function sim(dt, t) {
    const now = performance.now(), f = fase(); if (st.tav > 0 && (st.tav -= dt) <= 0) warn('');
    // Puntos
    if (vivas().length) {
      st.tem += dt; const L = vivas(); st.rp = (st.rp || 0) - dt; if (st.rp <= 0) { st.rp = 0.25; reparte(); }
      for (const m of L) { const r = m.de ? (encima(m.de, m) ? m.de : null) : rig.find((o) => encima(o, m)); if (r && !m.oc) { tone(520 + L.filter((q) => q.oc).length * 130, 0.09, 'triangle', 0.12, 0, 780); if (!m.pri) { m.pri = r; m.tp = st.tem; } } m.oc = r || null; } const n = L.filter((m) => m.oc).length; if (n !== st.ne) { st.ne = n; J.envia?.(true); }
      if (n === L.length) { st.jun = (st.jun || 0) + dt; if (st.jun > 0.2) { st.jun = 0; duele(); } } else st.jun = 0; if (st.tem > 7.5 && L.length > 1) { const q = L.find((m) => !m.oc); if (q) { q.on = false; st.tem = 3; tone(300, 0.14, 'sine', 0.1, 0, 160); } }
    } else if ((st.lu -= dt) <= 0 && st.vi > 0) { st.ne = 0; for (const m of marcas) m.oc = null; enciende(); }
    // Ataques: la pinza que barre y la sacudida
    if (!st.at && st.sac <= 0 && (st.na -= dt) <= 0 && t < TOPE - 1.5) {
      st.nn = (st.nn || 0) + 1; if (st.nn % 3 === 0 && f) { st.sac = 2.5; warn('¡Se sacude!'); st.tav = 1.6; ruge(0.6); } else { const i = Math.random() < 0.5 ? 0 : 1, d = i ? -1 : 1; st.at = { k: 0, i, d, x: -d * LARGO, v: VB[f] * rand(0.95, 1.05), t: 0, da: new Set() }; tone(240, 0.2, 'sawtooth', 0.08, 0, 420); hiss(0.4, 0.08, 'bandpass', 600, 0, 1500); } J.envia?.(true);
    }
    if (st.sac > 0) { st.sac -= dt; if (st.sac <= 0) st.na = CADA[f] * rand(0.85, 1.1); }
    const a = st.at; if (a) {
      a.t += dt; if (a.t > LEVANTA) { if (!a.zas) { a.zas = true; sfx.whoosh(); hiss(1.4, 0.16, 'bandpass', 500, 0, 900); } a.x += a.d * a.v * dt; for (const r of rig) if (!a.da.has(r) && Math.abs(r.x - a.x) < ANCHO + 0.25 && r.y < 0.72) { a.da.add(r); golpeado(r, a.d); } }
      if (a.x * a.d > LARGO) { const dob = f === 2 && !a.seg && Math.random() < 0.6; st.at = null; if (dob) { const i = a.i ? 0 : 1, d = i ? -1 : 1; st.at = { k: 0, i, d, x: -d * LARGO, v: a.v, t: 0.35, da: new Set(), seg: true }; } else st.na = CADA[f] * rand(0.85, 1.15); J.envia?.(true); }
    }
    const res = st.sac > 0 && st.sac < 1.9 ? Math.sin((1.9 - st.sac) * 5.2) * 3.5 * Math.min(1, st.sac * 2) : 0;
    // Quien juega
    for (const r of rig) {
      r.stun -= dt; r.inv -= dt; if (r.p.bot && r.stun <= 0) piensa(r, dt); const qu = r.stun > 0, k = 1 - Math.exp(-dt * (qu ? 3 : r.y > 0 ? 5 : 12)), m = Math.max(1, Math.hypot(r.ix, r.iz)); r.vx = lerp(r.vx, qu ? 0 : (r.ix / m) * VEL, k); r.vz = lerp(r.vz, qu ? 0 : (r.iz / m) * VEL, k); r.x += (r.vx + (r.y <= 0 ? res : 0)) * dt; r.z += r.vz * dt;
      if (r.want > 0 && now - r.want < 240 && !qu && r.y <= 0) { r.want = -1; r.vy = V0; r.y = 0.01; tone(300, 0.14, 'sine', 0.09, 0, 620); } if (r.y > 0) { r.vy -= G * dt; r.y += r.vy * dt; if (r.y <= 0) { r.y = 0; r.vy = 0; tone(150, 0.06, 'sine', 0.07, 0, 90); } }
    } separa(rig, 0.42); for (const r of rig) { const q = Math.hypot(r.x / AX, r.z / AZ); if (q > 1) { r.x /= q; r.z /= q; } r.en = vivas().some((m) => m.oc === r); }
  }
  // ---------- Dibujo ----------
  const ap = [0, 0];
  function pinta(dt, t) {
    let3.pinta(dt); barraV.paso(dt); const go = J.E.go, f = fase(), fin = st.fin; st.sq = Math.max(0, st.sq - dt * 2.8); if (st.sub > 0) { const a = st.sub; st.sub = Math.max(0, st.sub - dt / 1.15); if (a > 0.45 && st.sub <= 0.45) { for (let i = 0; i < 6; i++) sp0(rand(-7, 7), -0.2, rand(3, 5.4), i % 2 ? '#ffffff' : '#d8f8ff', 10, 1.6); sfx.splash(); ruge(0.8); } }
    // El balanceo de todo el caparazón
    const sac = st.sac > 0 && st.sac < 1.9 ? Math.sin((1.9 - st.sac) * 5.2 + 0.5) * 0.075 * Math.min(1, st.sac * 2) : 0; st.rol = lerp(st.rol, -sac + (O.ko ? 0.05 * Math.sin(t * 1.6) + 0.05 : 0), Math.min(1, dt * 12)); const q = Math.sin(st.sq * Math.PI); lomo.rotation.z = st.rol + Math.sin(t * 0.9) * 0.008; lomo.rotation.x = Math.sin(t * 0.7) * 0.008; lomo.position.y = Math.sin(t * 1.2) * 0.07 - q * 0.28 - st.sub * st.sub * 5 - (O.ko ? 0.25 : 0);
    // Los ojos
    O.fu = lerp(O.fu, fin ? 0 : [0.35, 0.7, 1][f], Math.min(1, dt * 5)); if ((O.bl -= dt) < 0) O.bl = rand(1.6, 4); O.l = lerp(O.l, st.sq > 0.35 && !O.ko ? 1 : O.bl < 0.14 && !O.ko ? 1 : 0, Math.min(1, dt * 24)); const ob = rig[Math.floor(t / 1.7) % N]; if (ob) O.m.lerp(_n.set(ob.x, 1.4, ob.z), Math.min(1, dt * 5));
    for (const e of ojos) { const u = e.userData; u.pu.visible = !O.ko; u.eq.visible = O.ko; e.rotation.z = -u.s * (0.16 + 0.05 * Math.sin(t * 1.7)) + Math.sin(t * 1.3 + u.s) * 0.04 - (O.ko ? u.s * 0.35 : 0); e.rotation.x = 0.16 + (O.ko ? Math.sin(t * 2 + u.s) * 0.14 : 0); const dx = O.m.x - e.position.x, dz = O.m.z - e.position.z; u.pu.rotation.y = clamp(Math.atan2(dx, Math.max(0.4, dz)), -0.8, 0.8); u.pu.rotation.x = 0.36; u.pa.rotation.set(lerp(lerp(-0.85, -0.14, O.ko ? 0 : O.fu), 1.35, O.l), 0, -u.s * 0.42 * (O.ko ? 0 : O.fu)); }
    est.visible = O.ko; est.rotation.y = t * 2.6;
    // Las pinzas: en reposo a los lados; la que barre va tumbada, con los dedos hacia la cámara
    const a = st.at; brazos.forEach((B, i) => {
      B.vel = 8; B.ab2 = 0.3 + 0.45 * Math.max(0, Math.sin(t * 4.2 + i * 2)); if (a && a.i === i) { const k = clamp(a.t / LEVANTA, 0, 1); if (k < 1) { B.qt.set(a.x * 0.93, 1.9 + Math.sin(k * Math.PI) * 1.3, -3.9 + k * 0.6); B.rt = [1.15, 0, B.s * -0.12]; B.ab2 = 0.8; } else { B.vel = 42; B.qt.set(a.x, alto(clamp(a.x, -6.6, 6.6), -2.6) + 0.5, -3.7); B.rt = [1.5, 0, 0]; B.ab2 = 0.1; } } else if (O.ko) { B.qt.set(B.s * 9.4, 0.2, -2.4); B.rt = [0.4, 0, -B.s * 1.5]; } else if (fin) { B.qt.set(B.s * 8.2, 4 + Math.sin(t * 9 + i) * 0.3, -3.4); B.rt = [0, 0, B.s * 0.1]; B.ab2 = 0.5 + 0.5 * Math.sin(t * 17 + i); } else { B.qt.set(B.s * (8.9 + 0.15 * Math.sin(t * 1.8 + i)), 1.7 + 0.25 * Math.sin(t * 2.2 + i * 2), -3.3); B.rt = [0.35, 0, -B.s * 0.32]; }
      const k = 1 - Math.exp(-B.vel * dt); B.W.lerp(B.qt, k); B.r.x += (B.rt[0] - B.r.x) * k; B.r.y += (B.rt[1] - B.r.y) * k; B.r.z += (B.rt[2] - B.r.z) * k; B.ab += (B.ab2 - B.ab) * (1 - Math.exp(-18 * dt)); B.p.position.copy(B.W); B.p.rotation.set(B.r.x, B.r.y, B.r.z, 'YXZ'); B.p.userData.gar.rotation.z = B.s * (0.06 + 0.62 * B.ab); B.E.copy(B.H).lerp(B.W, 0.5); B.E.y = Math.max(B.H.y, B.W.y) * 0.6 + 1.2; B.E.z -= 0.9; tramo(B.a, B.H, B.E); tramo(B.b, B.E, B.W); B.c.position.copy(B.E); ap[i] = B.W.x;
    });
    if (a && go && a.t > LEVANTA) { a.pol = (a.pol || 0) - dt; if (a.pol <= 0) { a.pol = 0.05; const z = rand(-3, 3.4); splat(a.x, alto(clamp(a.x, -7, 7), z) + 0.2, z, '#ffd2a8', 2, 0.7); } }
    flechas.forEach((F, i) => { F.g.visible = !!a && a.t < LEVANTA + 0.25; if (!F.g.visible) return; const x = a.d * (-5.2 + i * 2.1), w = (t * 5 - i) % 6; tumba(F.g, x, 0.4, 0.07); F.m.rotation.y = a.d > 0 ? 0 : Math.PI; F.m.scale.setScalar(0.62); F.m.material.opacity = (w < 0 ? w + 6 : w) < 2 ? 0.95 : 0.35; });
    // Los puntos
    for (const m of marcas) { m.k = lerp(m.k, m.on ? 1 : 0, Math.min(1, dt * 14)); m.g.visible = m.k > 0.03; if (!m.g.visible) continue; const c = m.de ? m.de.p.co : m.oc ? '#3fe08a' : '#ffe14d', p = (t * 1.5 + m.x) % 1; m.a.material.color.set(c); m.a.material.opacity = m.oc ? 0.95 : m.de ? 0.94 : 0.55 + 0.2 * Math.sin(t * 8); m.b.material.color.set(m.oc ? '#ffffff' : '#fff6c8'); m.g.scale.setScalar(m.k * (m.oc ? 0.95 : 1 + 0.04 * Math.sin(t * 8))); m.c.scale.setScalar(RP * (1 + p * 0.75)); m.c.material.opacity = m.oc ? 0 : 0.75 * (1 - p); }
    for (const [r, tg] of nom) { const m = marcas.find((q) => q.on && q.de === r); tg.visible = !!m && !m.oc; if (tg.visible) tg.position.set(m.x, alto(m.x, m.z) + 1.05 + Math.sin(t * 5) * 0.07, m.z); }
    // Quien juega
    for (const r of rig) {
      const u = r.u; if (r.agua) { const y0 = lomo.position.y; nadando(r, t, dt, (x, y, z, ...o) => sp0(x, -0.3, z, ...o), -0.95 - y0, 3.4); continue; } const sp = Math.hypot(r.vx, r.vz), qu = r.stun > 0, fe = r.gana || r.fe, y = alto(r.x, r.z); animateAnimal(r.a, t + r.i, 0, fe ? 2 : qu ? -1 : 0, 0); u.rig.position.y = 0; if (!fe && !qu) trot(r, u, dt, sp, r.y > 0.05); if (r.y > 0.05 && !qu) { u.arms[0].rotation.set(0, 0, -2.2); u.arms[1].rotation.set(0, 0, 2.2); }
      const jy = fe ? Math.abs(Math.sin(t * 8 + r.i)) * 0.4 : r.y; r.a.position.set(r.x, y + jy, r.z); tumba(r.sh, r.x, r.z, 0.03); r.sh.visible = true; r.star.visible = qu; r.star.rotation.y = t * 7; r.a.rotation.z = qu ? Math.sin(t * 9) * 0.12 : 0; r.a.visible = !(r.inv > 0 && !qu && !fin && Math.sin(t * 28) < -0.3); r.a.rotation.y = giro(r.a.rotation.y, fin || (sp < 0.5 && !go) ? 0 : sp > 0.6 ? Math.atan2(r.vx, r.vz) : r.a.rotation.y, dt * 11);
    }
  }
  return partido(stage, info, J);
}

// ---------- Mando ----------
export function ctrl(c) {
  const { el, g, mine, lv } = c; css(); cssJ(); if (c.first) mandoCorre(c, 'cp', 'SALTA', 'Toca donde quieras y arrastra', barra());
  if (!lv) return; const yo = mine.id, en = (lv.en || []).includes(yo), au = (lv.au || []).includes(yo), jug = lv.ph === 'go' || lv.ph === 'prac'; ponBarra(el, (lv.vi ?? 100) / 100);
  if (au && !g.au) vibrate([90, 40, 160]); g.au = au; if (en && !g.en) vibrate(22); g.en = en; if (lv.ba && !g.ba) vibrate([30, 40, 30]); g.ba = lv.ba;
  estado(el, !jug ? '¡Mira la pantalla!' : au ? '¡Menudo pinzazo!' : lv.ba === 1 ? '¡Salta cuando pase la pinza!' : lv.ba === 2 ? '¡Se sacude!' : en ? '¡Quédate ahí!' : lv.co ? 'Corre al punto con tu nombre' : 'Corre a un punto encendido', !jug ? '' : au || lv.ba ? 'mal' : en ? 's' : '');
}

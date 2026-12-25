// Pesca en el muelle (todos contra todos o 1 contra 1): se mantiene pulsado para bajar el anzuelo y se suelta para subirlo.
// Solo cuenta lo que llega arriba. Versión sorpresa «Tiburón a la vista» (mg.vr = 1): cruza y se come lo que lleves.
import * as THREE from './vendor/three.module.min.js';
import { bag, tube, turned, frond, skin, paint, noInk, motes, cbox, rng, D } from './mg-mates.js';
import { animateAnimal, textSprite, toon, mesh } from './scene.js';
import { sfx, tone, hiss } from './sfx.js';
import { rand, clamp, lerp, vibrate, holdBtn } from './mgkit.js';
import { css, splats, aviso } from './mgequipo.js';
import { SOL, cielo, figuras, nivel, partido } from './mgisla.js';
import { setInterval, clearInterval } from './reloj.js';

const TIME = 50, FONDO = -8, ARR = 0.75, BAJA = 4.4, SUBE = 4.1, PESO = 0.38, MAX = 3, CAL = 1.1, W = 9.4;   // duración, fondo, reposo del anzuelo, velocidades, lo que frena cada pez, peces por viaje y s de calambre
const TIPO = [
  { v: 1, y: [-1.4, -3.3], sp: [1, 1.8], r: 0.36 }, { v: 2, y: [-3.6, -5.6], sp: [1.5, 2.4], r: 0.42 }, { v: 5, y: [-6, -7.4], sp: [2.2, 3.1], r: 0.4 },
  { v: 0, mal: 1, y: [-1.7, -6.8], sp: [0.35, 0.75], r: 0.44 }, { v: 0, y: [-4, -7.4], sp: [0.4, 0.7], r: 0.36 },
];

export async function play(stage, info) {
  css();
  const { mg, pl } = info, S = stage.scene, TIB = mg.vr === 1, lv = nivel(info), world = new THREE.Group(), clock = { value: 0 }, N = pl.length, SEP = N === 2 ? 5 : 3.5, X = (i) => (i - (N - 1) / 2) * SEP + 0.55;
  S.background = new THREE.Color('#0f4f8f'); S.add(world); const splat = splats(stage), warn = aviso(stage);
  // ---------- Cielo, y el mar cortado por la mitad ----------
  cielo(world, ['#4aa9f0', '#9fdcff', '#eafaff'], -24, 21.6).scale.setScalar(0.62);
  const mar = new THREE.Mesh(new THREE.PlaneGeometry(64, 13), skin(paint(1280, 260, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#6fe6e6'); g.addColorStop(0.18, '#37bfe0'); g.addColorStop(0.5, '#1f86c8'); g.addColorStop(0.8, '#175aa0'); g.addColorStop(1, '#123f80'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 15; i++) { const x = (i * 97) % w, q = c.createLinearGradient(0, 0, 0, h * 0.8); q.addColorStop(0, 'rgba(200,255,250,.2)'); q.addColorStop(1, 'rgba(200,255,250,0)'); c.fillStyle = q; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 22 + (i % 4) * 10, 0); c.lineTo(x - 30 + (i % 3) * 20, h * 0.8); c.lineTo(x - 80, h * 0.8); c.fill(); }
    c.globalCompositeOperation = 'source-over'; const R = rng(9); for (const [col, y, a] of [['rgba(24,84,150,.75)', 0.74, 0.16], ['rgba(16,62,120,.85)', 0.86, 0.12]]) { c.fillStyle = col; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 10) c.lineTo(x, h * (y - a * Math.abs(Math.sin(x * 0.013 + y * 20)) * (0.6 + 0.4 * Math.sin(x * 0.05 + y)))); c.lineTo(w, h); c.fill(); } for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(220,255,255,.16)'; c.beginPath(); c.arc(R() * w, R() * h, 1 + R() * 3, 0, 7); c.fill(); }
  }))); mar.position.set(0, -6.5, -5); world.add(mar);
  // La superficie: una cinta con olas, delante y detrás del muelle
  const olaM = (col, op) => noInk(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: clock, uC: { value: new THREE.Color(col) }, uO: { value: op } }, vertexShader: 'uniform float uT; varying vec2 vU; void main() { vU = uv; vec3 p = position; p.y += (0.08 * sin(p.x * 1.3 + uT * 1.7) + 0.05 * sin(p.x * 2.9 - uT * 2.3)) * uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }', fragmentShader: 'uniform vec3 uC; uniform float uO; varying vec2 vU; void main() { float e = smoothstep(0.72, 0.8, vU.y); gl_FragColor = vec4(mix(uC, vec3(1.0), e * 0.95), max(e, uO * vU.y)); \n#include <colorspace_fragment>\n}' }));
  for (const [z, op, y] of [[-3.4, 0.55, 0.12], [1.5, 0.22, 0]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(64, 0.95, 160, 1), olaM('#7fe8ea', op)); m.position.set(0, y - 0.36, z); m.renderOrder = z > 0 ? 6 : 1; world.add(m); }
  { // Muelle, fondo de arena, rocas, corales y algas
    const B = bag(SOL), A = bag({ key: [-0.3, 0.9, 0.4], keyCol: '#c8fbff', sky: '#5fb8e0', gnd: '#1f4f8a', k: 0.75 }), F = bag({ key: [-0.3, 0.9, 0.4], keyCol: '#c8fbff', sky: '#5fb8e0', gnd: '#1f4f8a', k: 0.8 }), R = rng(21), L = (N - 1) * SEP / 2 + 2.6;
    for (let i = 0; i < 26; i++) B.add(cbox((L * 2) / 26 - 0.04, 0.16, 2.1, 0.03), ['#c98a4c', '#b8763a', '#d79c58'][i % 3], [-L + (i + 0.5) * ((L * 2) / 26), 1.02, -1.2]); B.add(cbox(L * 2, 0.2, 0.16, 0.04), '#8a5228', [0, 0.86, -0.25]); for (let i = 0; i <= N; i++) { const x = -L + 0.4 + i * ((L * 2 - 0.8) / N); for (const z of [-0.5, -2]) { B.add(D.cyl, '#9a6236', [x, 0.2, z], [0.17, 2.3, 0.17], null, { low: '#5a3a24' }); A.add(D.cyl, '#7a5a44', [x, -4.6, z], [0.17, 8, 0.17]); } B.add(D.cyl, '#ffffff', [x, 1.42, -0.5], [0.19, 0.12, 0.19]); }
    A.add(new THREE.SphereGeometry(1, 40, 10, 0, Math.PI * 2, 0, Math.PI / 2), '#ffd2a6', [0, -9.7, -1.5], [30, 1.5, 7]); for (const [x, z, s, c] of [[-8.4, -2, 1.3, '#6f7f9a'], [-3.4, -3, 0.9, '#7a6f92'], [3.2, -3, 1.1, '#6f7f9a'], [8.6, -1.6, 1.4, '#7a6f92'], [0.4, -3.4, 0.7, '#6f7f9a']]) { A.add(D.rock, c, [x, -8.35, z], [s * 1.1, s * 0.9, s], [0.2, x, 0.1], { jit: 0.25 }); A.add(D.rock, c, [x + s, -8.5, z + 0.4], s * 0.5, [1, x, 0], { jit: 0.25 }); }
    for (const [x, z, c] of [[-6.4, -1.6, '#ff6f91'], [-1.6, -2.4, '#ff9a4a'], [5.6, -2.2, '#ff6f91'], [2, -1.6, '#c77bff'], [7.4, -2.8, '#ff9a4a']]) for (let i = 0; i < 6; i++) { const a = i * 1.05 + x, l = 0.55 + (i % 3) * 0.28; A.add(tube([[0, 0, 0], [Math.cos(a) * 0.18, l * 0.5, Math.sin(a) * 0.14], [Math.cos(a) * 0.42, l, Math.sin(a) * 0.3]], 0.085, 6, 6), c, [x, -8.35, z]).add(D.dot, '#ffe3ec', [x + Math.cos(a) * 0.42, -8.35 + l, z + Math.sin(a) * 0.3], 0.12); }
    const hoja = frond(1, 0.1, 0, 5); for (let i = 0; i < 26; i++) { const x = -9 + i * 0.72 + R() * 0.4, h = 0.9 + R() * 1.7; F.add(hoja, ['#2fae74', '#3fcf7a', '#1f8f6a'][i % 3], [x, -8.5, -2.4 + R() * 1.6], [h, 1.6, 1.6], [0, 0, Math.PI / 2], { sw: (v) => Math.max(0, v.x) * 0.9 }); }
    A.add(cbox(1, 0.55, 0.7, 0.06), '#a8652e', [-4.7, -8.15, -0.9], 1, [0, 0.4, 0.08]).add(cbox(1.04, 0.3, 0.74, 0.1), '#c07a3a', [-4.72, -7.72, -0.98], 1, [-0.45, 0.4, 0.08]).add(D.ball, '#ffd23f', [-4.6, -7.86, -0.8], [0.4, 0.17, 0.26]); world.add(B.mesh({ ink: 0.0026 }), A.mesh({ ink: 0.002 }), F.mesh({ two: true, sway: clock, amp: 0.2 })); }
  world.add(motes(clock, { n: 46, box: [-11, 11, -8.4, -0.4, -3, 1], vel: [0, 0.55, 0], size: [0.03, 0.09], cols: ['#d8fbff'], alpha: 0.55, sway: 0.2 }));
  // ---------- Peces: cinco moldes que se comparten ----------
  const LUZ = { key: [-0.4, 0.8, 0.5], keyCol: '#ffffff', sky: '#bfeaff', gnd: '#4a86b8', k: 0.75 };
  const pez = (c, c2, l, a) => { const B = bag(LUZ); B.add(D.ball, c, [0, 0, 0], [l, a, 0.17], null, { low: c2 }).add(D.cone, c, [-l - 0.1, 0, 0], [0.24, 0.3, 0.07], [0, 0, -Math.PI / 2]).add(D.cone, c2, [0.02, a * 0.95, 0], [0.17, 0.24, 0.05], [0, 0, 0.5]).add(D.cone, c2, [0.02, -a * 0.85, 0.05], [0.12, 0.18, 0.05], [0, 0, 2.6]); for (const z of [1, -1]) B.add(D.ball, '#ffffff', [l * 0.58, a * 0.2, z * 0.12], 0.085).add(D.dot, '#1d1b3a', [l * 0.63, a * 0.2, z * 0.185], 0.048); return B; };
  const MOL = [pez('#7fd4ff', '#3f8fe0', 0.36, 0.17), pez('#ff9a4a', '#e0503a', 0.38, 0.26), pez('#ffd23f', '#e08a10', 0.42, 0.24), bag(LUZ), bag(LUZ)];
  for (const x of [-0.1, 0.14]) MOL[1].add(D.ball, '#ffffff', [x, 0, 0], [0.045, 0.24, 0.175]); MOL[2].add(D.cone, '#ff8a2a', [0.05, 0.3, 0], [0.12, 0.2, 0.06], [0, 0, 0.3]);
  MOL[3].add(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), '#ff7fd0', [0, 0, 0], [0.44, 0.42, 0.44], null, { low: '#b04ae0' }).add(D.cyl, '#d86ae8', [0, 0, 0], [0.4, 0.05, 0.4]).add(D.ball, '#ffffff', [-0.13, 0.15, 0.36], [0.07, 0.09, 0.05]).add(D.ball, '#ffffff', [0.13, 0.15, 0.36], [0.07, 0.09, 0.05]).add(D.dot, '#1d1b3a', [-0.13, 0.13, 0.41], 0.035).add(D.dot, '#1d1b3a', [0.13, 0.13, 0.41], 0.035); for (let i = 0; i < 6; i++) { const a = i * 1.05; MOL[3].add(tube([[Math.cos(a) * 0.26, 0, Math.sin(a) * 0.26], [Math.cos(a) * 0.32, -0.25, Math.sin(a) * 0.3], [Math.cos(a) * 0.22, -0.5, Math.sin(a) * 0.22], [Math.cos(a) * 0.32, -0.78, Math.sin(a) * 0.3]], 0.035, 8, 5), i % 2 ? '#ffb0ea' : '#e88af0', [0, 0, 0]); }
  MOL[4].add(cbox(0.3, 0.5, 0.26, 0.06), '#7a5a3a', [-0.08, 0.1, 0]).add(cbox(0.55, 0.2, 0.28, 0.07), '#7a5a3a', [0.08, -0.17, 0]).add(cbox(0.6, 0.08, 0.31, 0.02), '#3a2a22', [0.08, -0.28, 0]).add(D.ring, '#5a4028', [-0.08, 0.35, 0], [0.15, 0.13, 0.5], [Math.PI / 2, 0, 0]);
  const MO = MOL.map((B) => { const m = B.mesh({ ink: 0.0032 }); return { g: m.geometry, m: m.material }; });
  let peces = []; const nuevo = (k, dentro_) => { const q = TIPO[k], m = new THREE.Mesh(MO[k].g, MO[k].m), d = Math.random() < 0.5 ? 1 : -1, f = { k, ...q, m, d, x: dentro_ ? rand(-W, W) : -d * (W + rand(0, 2)), y0: rand(...q.y), v: rand(...q.sp) * (N === 2 ? 0.92 : 1), o: rand(0, 6), h: null, pts: q.v }; f.y = f.y0; f.z = k === 3 ? 0.5 : rand(0.1, 0.5); world.add(m); peces.push(f); return f; }, quita = (f) => { f.m.removeFromParent(); peces = peces.filter((q) => q !== f); };
  // Tiburón
  const tib = { on: false, t: 6, x: 0, y: -3, d: 1, g: new THREE.Group() }; if (TIB) { const B = bag(LUZ); B.add(D.ball, '#7f95b0', [0, 0, 0], [1.7, 0.55, 0.42], null, { low: '#e8f0f6', lk: 0.55 }).add(D.cone, '#6f86a4', [-0.1, 0.72, 0], [0.42, 0.75, 0.1], [0, 0, 0.45]).add(D.cone, '#6f86a4', [-1.85, 0.28, 0], [0.26, 0.85, 0.09], [0, 0, 0.75]).add(D.cone, '#6f86a4', [-1.8, -0.2, 0], [0.22, 0.6, 0.09], [0, 0, 2.4]).add(D.cone, '#6f86a4', [0.3, -0.42, 0.4], [0.24, 0.7, 0.08], [0.6, 0, 2.6]).add(D.ball, '#ffffff', [1.1, 0.16, 0.32], 0.11).add(D.dot, '#1d1b3a', [1.14, 0.16, 0.41], 0.06).add(D.ball, '#7a1f3a', [1.2, -0.2, 0.22], [0.34, 0.12, 0.17]); for (let i = 0; i < 5; i++) B.add(D.cone, '#ffffff', [1 + i * 0.11, -0.13, 0.36 - i * 0.03], [0.045, 0.11, 0.04], [Math.PI, 0, 0]); tib.g.add(B.mesh({ ink: 0.0034 })); tib.g.visible = false; world.add(tib.g); }
  // ---------- Pescadores, cañas y anzuelos ----------
  const rig = figuras(stage, info, world, 0.72, true), byPid = new Map(rig.map((r) => [r.p.id, r])), hilo = toon('#ffffff'), palo = toon('#8a5a30');
  rig.forEach((r) => {
    r.X = X(r.i); r.a.position.set(r.X - 0.75, 1.1, -0.7); r.cana = mesh(D.pole, palo, [0, 0, 0], [0.045, 1.55, 0.045]); r.hilo = mesh(D.pole, hilo, [r.X, 0, 0.45], [0.018, 1, 0.018]); r.anz = new THREE.Group(); const B = bag(LUZ); B.add(new THREE.TorusGeometry(0.16, 0.042, 7, 16, Math.PI * 1.25), '#e8edf5', [0, -0.12, 0], 1, [0, 0, Math.PI * 0.98]).add(D.cyl, '#e8edf5', [0.16, 0.03, 0], [0.04, 0.3, 0.04]).add(D.ball, r.p.co, [0.08, 0.3, 0], 0.15).add(D.ball, '#ffffff', [0.08, 0.38, 0], [0.1, 0.09, 0.1]); r.anz.add(B.mesh({ ink: 0.0034 })); world.add(r.cana, r.hilo, r.anz);
    const C = bag(SOL); C.add(turned([[0, 0], [0.24, 0], [0.32, 0.42], [0.28, 0.42], [0.22, 0.06], [0, 0.06]], 16), r.p.co, [r.X - 1.45, 1.1, -0.5]); world.add(C.mesh({ ink: 0.003 })); r.cubo = new THREE.Vector3(r.X - 1.45, 1.5, -0.5); r.car = [];
  });
  stage.onResize = (asp) => { const an = (N - 1) * SEP + 5.4, d = Math.max(13.7, an / asp) / 2 / Math.tan(Math.PI / 9); stage.setCam(new THREE.Vector3(0, -0.9, d + 0.6), new THREE.Vector3(0, -2.05, 0)); }; stage.onResize((stage.w || innerWidth) / (stage.h || innerHeight));
  let vuelan = [], carteles = []; const cartel = (txt, x, y, col) => { const s = textSprite(txt, col, 0.85); s.position.set(x, y, 1.2); world.add(s); carteles.push({ s, t: 0 }); };
  const llena = () => { peces.forEach((f) => f.m.removeFromParent()); peces = []; for (const [k, n] of [[0, 5], [1, 4], [2, 1], [3, 2], [4, 1]]) for (let i = 0; i < n; i++) { const f = nuevo(k, true); if (k === 3) for (const r of rig) if (Math.abs(f.x - r.X) < 1) f.x += 1.6; } }, cupo = (t) => [5, 4, t > 28 ? 2 : 1, t > 32 ? 5 : t > 14 ? 4 : 3, 1];
  const J = {
    id: 'pesca', world, rig, T: TIME, clock, ms: 80, titulo: TIB ? '¡Tiburón a la vista!' : 'Pesca en el muelle', sub: 'Solo cuenta lo que llega arriba', ayuda: 'Mantén pulsado para bajar el anzuelo y suelta para subirlo · ¡Cuidado con las medusas!', ya: '¡A pescar!',
    prepara() { llena(); vuelan.forEach((v) => v.m.removeFromParent()); vuelan = []; tib.on = false; tib.t = 6; tib.g.visible = false; warn(''); rig.forEach((r) => Object.assign(r, { y: ARR, h: 0, pts: 0, car: [], cal: 0, inm: 0, nt: 0, obj: null, prof: -4, tira: 0 })); },
    marca: () => info.teams.map((t) => `${byPid.get(t.ids[0]).pts}`), lider: () => { const m = Math.max(...rig.map((r) => r.pts)); return m ? rig.filter((r) => r.pts === m).map((r) => r.ti) : []; }, valor: (id) => byPid.get(id).pts,
    vivo: () => ({ pe: rig.map((r) => [r.p.id, r.pts, r.car.length, r.car.reduce((a, f) => a + f.pts, 0), r.cal > 0 ? 1 : 0, Math.round(((ARR - r.y) / (ARR - FONDO)) * 100)]), ti: tib.on || tib.av ? 1 : 0 }),
    final: (rank, vals) => { const em = rank.pos?.[1] === 1, r = byPid.get(info.teams[rank[0]].ids[0]), v = vals[rank[0]]; return { big: em ? '¡Empate!' : `¡${r.p.nm} gana!`, sub: `Con ${v} ${v === 1 ? 'punto' : 'puntos'} de pesca` }; }, sim, pinta,
  };
  info.input = (pid, mi) => { const r = byPid.get(pid); if (r && !r.p.bot && mi?.k === 'pe') r.h = mi.h ? 1 : 0; }; info.onSeat = (pid) => { const r = byPid.get(pid); if (r) r.h = 0; };
  function suelta(r, come) { for (const f of r.car) { f.h = null; if (come) quita(f); else { f.y0 = clamp(f.y, f.k === 4 ? -7.4 : -7.2, -1.2); f.x += rand(-0.3, 0.3); f.libre = 0.9; f.m.rotation.set(0, 0, 0); } } r.car = []; }
  // ---------- Bots ----------
  function piensa(r, dt) {
    r.nt -= dt; if (r.nt > 0) return; const L = lv(r.p); r.nt = rand(0.06, 0.12) + [0.18, 0.08, 0.02][L]; const val = r.car.reduce((a, f) => a + f.pts, 0), vs = SUBE - r.car.length * PESO, sale = (ARR - r.y) / vs, quedan = TIME - J.E.t();
    if (r.car.length >= MAX || (r.car.length && quedan < sale + 0.7) || quedan < sale * 0.9) { r.h = 0; r.vuelve = true; } else if (r.y > ARR - 0.1) { r.vuelve = false; r.prof = rand(...[[-3.4, -1.8], [-5.6, -2.4], [-7.4, -2.6]][L]); if (r.car.length === 0 && Math.random() < 0.3) { r.h = 0; return; } }
    let ob = null; if (!r.vuelve) for (const f of peces) { if (f.h || f.libre > 0 || !f.v || !f.pts || (L === 0 && f.k === 2)) continue; const ll = ((r.X - f.x) * f.d) / f.v; if (ll < 0.05 || ll > [1.6, 2.6, 3.4][L]) continue; const dy = f.y - r.y, tt = Math.abs(dy) / (dy < 0 ? BAJA : vs); if (tt > ll + 0.12) continue; const v = f.pts / (Math.max(ll, tt) + 0.7) * rand(0.8, 1.2); if (!ob || v > ob.v) ob = { v, f }; }
    if (val >= [2, 3, 5][L] && (!ob || ob.f.pts < 2) && Math.random() < 0.5) r.vuelve = true; const meta = r.vuelve ? ARR : ob ? ob.f.y : r.prof; let h = r.y > meta + 0.14 ? 1 : 0;
    // Medusas y tiburón en el camino
    if (Math.random() < [0.45, 0.86, 0.98][L]) { const yo = r.y + (h ? -1 : 1) * 0.75; for (const f of peces) if (f.mal && !f.h) { const dx = Math.abs(f.x + f.d * f.v * 0.3 - r.X); if (dx < f.r + 0.42 && Math.abs(yo - f.y) < 0.85 && (h ? f.y < r.y : f.y > r.y)) { h = Math.abs(r.y - f.y) < 0.95 ? 1 - h : h ? 0 : 1; break; } } if (tib.on && Math.abs(tib.x + tib.d * 2.2 - r.X) < 3 && Math.abs(yo - tib.y) < 1.4) h = r.y < tib.y ? 1 : 0; } r.h = h;
  }
  // ---------- Física ----------
  function sim(dt, t) {
    const q = cupo(t); for (let k = 0; k < 5; k++) if (peces.filter((f) => f.k === k && !f.h).length < q[k] && Math.random() < dt * 1.7) nuevo(k);
    for (const f of [...peces]) { if (f.h) continue; f.libre = Math.max(0, (f.libre || 0) - dt); f.x += f.d * f.v * dt * (f.libre > 0 ? 1.6 : 1); f.y = f.y0 + Math.sin(t * (f.k === 3 ? 1.6 : 2.2) + f.o) * (f.k === 3 ? 0.28 : 0.12); if (Math.abs(f.x) > W + 2.4 && Math.sign(f.x) === f.d) quita(f); }
    if (TIB) { if (!tib.on) { tib.t -= dt; if (tib.t < 1.6 && !tib.av) { tib.av = true; tib.d = Math.random() < 0.5 ? 1 : -1; tib.y = rand(-5.4, -2); warn(tib.d > 0 ? '¡TIBURÓN! ▶' : '◀ ¡TIBURÓN!'); sfx.alert(); J.envia(true); } if (tib.t <= 0) { tib.on = true; tib.av = false; tib.x = -tib.d * (W + 3.5); hiss(1.4, 0.14, 'lowpass', 400, 0, 900); } } else { tib.x += tib.d * 7.4 * dt; if (Math.abs(tib.x) > W + 3.6 && Math.sign(tib.x) === tib.d) { tib.on = false; tib.t = rand(5.5, 8); warn(''); } for (const r of rig) if (r.car.length && Math.abs(tib.x + tib.d * 0.9 - r.X) < 0.8 && Math.abs(r.y - tib.y) < 1) { splat(r.X, r.y, 0.6, '#ffffff', 12); sfx.crash(); cartel('¡Ñam!', r.X, r.y + 0.6, '#ff8fa8'); suelta(r, true); r.cal = 0.5; r.inm = 1; J.envia(true); } } }
    for (const r of rig) {
      r.cal = Math.max(0, r.cal - dt); r.inm = Math.max(0, r.inm - dt); if (r.p.bot) piensa(r, dt); if (r.cal > 0) continue; const y0 = r.y; r.y = clamp(r.y + (r.h ? -BAJA : SUBE - r.car.length * PESO) * dt, FONDO, ARR); if ((y0 > 0) !== (r.y > 0)) { splat(r.X, 0.05, 0.6, '#e6fbff', 6, 0.6); if (r.y < 0) tone(260, 0.08, 'sine', 0.08, 0, 140); }
      for (const f of peces) { if (f.h || f.libre > 0 || r.y > 0) continue; if (Math.abs(f.x - r.X) > f.r + 0.2 || Math.abs(f.y - (f.k === 3 ? 0.2 : 0) - r.y) > f.r * 0.75 + 0.2) continue;
        if (f.mal) { if (r.inm > 0) continue; r.cal = CAL; r.inm = CAL + 0.9; suelta(r); sfx.error(); tone(95, 0.4, 'sawtooth', 0.16); splat(r.X, r.y, 0.6, '#ffe14d', 12); J.envia(true); break; } if (r.car.length >= MAX) continue; f.h = r; r.car.push(f); sfx.pop(); tone(500 + 110 * r.car.length, 0.09, 'triangle', 0.14); J.envia(true); }
      // Arriba: los peces saltan al cubo
      if (r.y >= ARR && r.car.length) { const v = r.car.reduce((a, f) => a + f.pts, 0); r.pts += v; r.car.forEach((f, i) => { peces = peces.filter((o) => o !== f); vuelan.push({ m: f.m, t: -i * 0.12, a: f.m.position.clone(), b: r.cubo }); }); r.car = []; cartel(v ? `+${v}` : '¡Una bota!', r.X - 0.6, 3.5, v >= 5 ? '#ffd23f' : v ? '#ffffff' : '#c8b8a8'); if (v) { sfx.coin(); if (v >= 5) sfx.sparkle(); } else sfx.boing(); r.tira = 0.5; J.envia(true); }
    }
  }
  // ---------- Dibujo ----------
  const p0 = new THREE.Vector3(), p1 = new THREE.Vector3(), dv = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  function pinta(dt, t) {
    for (const f of peces) { if (f.h) { const r = f.h, i = r.car.indexOf(f); f.m.position.set(r.X + [0.05, -0.2, 0.3][i], r.y - 0.45 - i * 0.2, 0.5 + i * 0.05); f.m.rotation.set(0, 0, (f.k === 4 ? 0 : Math.PI / 2) + Math.sin(t * 16 + i * 2) * 0.25); f.m.scale.setScalar(1); } else { f.m.position.set(f.x, f.y, f.z); if (f.k === 3) { const q = 1 + 0.13 * Math.sin(t * 3.4 + f.o); f.m.scale.set(1 / Math.sqrt(q), q, 1); f.m.rotation.z = Math.sin(t * 1.1 + f.o) * 0.12; } else { f.m.scale.set(f.d, 1, 1); f.m.rotation.y = Math.sin(t * (5 + f.v * 2.4) + f.o) * (f.k === 4 ? 0.05 : 0.3); f.m.rotation.z = f.k === 4 ? Math.sin(t * 0.8 + f.o) * 0.4 : 0; } } f.m.updateMatrix(); }
    vuelan = vuelan.filter((v) => { v.t += dt * 1.9; if (v.t < 0) return true; const k = Math.min(1, v.t); v.m.position.lerpVectors(v.a, v.b, k); v.m.position.y += Math.sin(k * Math.PI) * 1.5; v.m.rotation.z += dt * 11; v.m.scale.setScalar(1 - k * 0.35); v.m.updateMatrix(); if (k >= 1) { v.m.removeFromParent(); return false; } return true; });
    carteles = carteles.filter((c) => { c.t += dt; c.s.position.y += dt * 0.9; c.s.material.opacity = clamp(2.6 - c.t * 2, 0, 1); if (c.t > 1.3) { stage.free(c.s); return false; } return true; });
    if (TIB) { tib.g.visible = tib.on; tib.g.position.set(tib.x, tib.y + Math.sin(t * 5) * 0.1, 0.7); tib.g.scale.set(tib.d, 1, 1); tib.g.rotation.y = Math.sin(t * 9) * 0.12; }
    for (const r of rig) {
      const u = r.u, mv = J.E.go && r.cal <= 0 && r.y < ARR && r.y > FONDO, vib = r.cal > 0 ? Math.sin(t * 60) * 0.07 : 0; r.tira = Math.max(0, r.tira - dt); animateAnimal(r.a, t, r.tira > 0 ? 1 - r.tira / 0.5 : 0, r.gana ? 2 : 0, 0.35); r.star.visible = r.cal > 0; r.star.rotation.y = t * 9; r.a.position.x = r.X - 0.75 + vib; r.a.rotation.y = lerp(r.a.rotation.y, r.gana ? 0 : 0.55, dt * 6); r.a.rotation.z = r.cal > 0 ? Math.sin(t * 50) * 0.08 : 0;
      if (!r.gana) { const c = mv ? Math.sin(t * 17) * 0.3 : 0; u.arms[0].rotation.set(-1.15 + c * 0.4, 0, -0.2); u.arms[1].rotation.set(-1.25 - c, 0, 0.25); }
      const car = r.car.length, tip = p1.set(r.X, 2.5 - car * 0.12 - (r.h && mv ? 0.12 : 0) + vib, 0.45); p0.set(r.X - 0.62 + vib, 1.72, 0); dv.copy(tip).sub(p0); r.cana.position.copy(p0).addScaledVector(dv, 0.5); r.cana.scale.y = dv.length(); r.cana.quaternion.setFromUnitVectors(UP, dv.normalize());
      const hy = r.y + 0.42; r.hilo.position.set(r.X + vib * 0.5, (tip.y + hy) / 2, 0.45); r.hilo.scale.y = Math.max(0.01, tip.y - hy); r.anz.position.set(r.X - 0.08 + vib, r.y, 0.45); r.anz.rotation.z = mv ? Math.sin(t * 6 + r.i) * 0.1 : 0;
    }
  }
  return partido(stage, info, J);
}

// ---------- Mando ----------
const FLE = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 6v30a12 12 0 1 1-24 0v-6M8 30l-5 7M8 30l6 6" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="32" cy="7" r="5" fill="#ff5f6e" stroke="#1d1b3a" stroke-width="2.500"/></svg>';
export function ctrl(c) {
  const { el, g, mg, mine, lv, send } = c; css();
  if (c.first) {
    el.innerHTML = `<div class="pqst" id="pqst">¡Mira la tablet!</div><div class="pqw"><button class="pqbig" id="pebt" style="--a:#5fd4ff;--b:#1f6fd0"><span id="petx">BAJA</span>${FLE}<small id="pesm">Mantén pulsado</small></button></div>`; g.h = 0;
    const out = () => send({ g: mg.n, k: 'pe', h: g.h }, true); holdBtn(el.querySelector('#pebt'), () => { g.h = 1; out(); vibrate(14); }, () => { g.h = 0; out(); }); g.rep = setInterval(() => { if (g.h) out(); }, 350); c.onLeave(() => clearInterval(g.rep));
  }
  if (!lv) return; const y = (lv.pe || []).find((x) => x[0] === mine.id) || [0, 0, 0, 0, 0, 0], [, pts, n, v, cal, pr] = y, jug = lv.ph === 'go' || lv.ph === 'prac';
  if (cal && !g.cal) vibrate([90, 30, 90, 30, 160]); else if (n > (g.n || 0)) vibrate([30, 30, 50]); else if (pts > (g.pts || 0)) { vibrate([40, 40, 120]); sfx.coin(); } g.cal = cal; g.n = n; g.pts = pts;
  el.querySelector('#pebt').classList.toggle('wt', !!cal || !jug); const tx = el.querySelector('#petx'), a = cal ? '¡ZAS!' : g.h ? 'BAJANDO' : pr > 3 && jug ? 'SUBIENDO' : 'BAJA'; if (tx.textContent !== a) tx.textContent = a; const sm = el.querySelector('#pesm'), b = g.h ? 'Suelta para subir' : 'Mantén pulsado para bajar'; if (sm.textContent !== b) sm.textContent = b;
  const st = el.querySelector('#pqst'), q = lv.ph === 'end' ? 'Mira la tablet' : !jug ? '¡Preparados!' : cal ? '¡Calambre! Se te ha soltado todo' : lv.ti && n ? '¡Tiburón! Sube ya' : n >= MAX ? `Anzuelo lleno (+${v}): ¡sube!` : n ? `Llevas ${n} (+${v}) · ${pts} puntos` : `${pts} ${pts === 1 ? 'punto' : 'puntos'}`; if (st.textContent !== q) st.textContent = q; st.className = `pqst ${cal ? 'mal' : n >= MAX ? 's' : ''}`;
}

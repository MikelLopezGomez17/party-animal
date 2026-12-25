// El tesoro enterrado (todos contra todos o 1 contra 1): hay tres cofres bajo la arena que nadie ve. El móvil de cada uno dice frío o caliente;
// los demás ven dónde cavas. Gana quien más cofres saque. Versión sorpresa «Mapa mentiroso» (mg.vr = 1): uno de los tres es una trampa, y el radar parpadea cerca de ella.
import * as THREE from './vendor/three.module.min.js';
import { bag, palmTree, motes, paint, skin, D } from './mg-mates.js';
import { animateAnimal } from './scene.js';
import { sfx, tone, hiss } from './sfx.js';
import { rand, clamp, lerp, vibrate } from './mgkit.js';
import { css, splats, trot, giro, separa, mandoCorre, estado } from './mgequipo.js';
import { SOL, isla, cielo, pintaArena, cosas, figuras, nivel, suelta, leeMando, partido, camara, letreros } from './mgisla.js';
import { performance, setInterval, clearInterval } from './reloj.js';

const HX = 6.6, HZ = 3.8, VEL = 4.2, CAVA = 0.9, RAD = 0.85, TOPE = 60, LEJOS = 6.5, MAXH = 34;   // arena, velocidad, lo que se tarda en cavar, a qué distancia vale, segundos, a partir de dónde está helado y hoyos que se guardan
const calorDe = (d) => clamp(1 - Math.max(0, d - 0.5) / LEJOS, 0, 1);

export async function play(stage, info) {
  css();
  const { pl, mg } = info, S = stage.scene, MIENTE = mg.vr === 1, lv = nivel(info), world = new THREE.Group(), clock = { value: 0 }, N = pl.length, splat = splats(stage), let3 = letreros(stage, world);
  S.background = new THREE.Color('#9fe3ff'); S.add(world); isla(world, clock, 8.7, 5.5, 3); cielo(world, ['#37aef5', '#93deff', '#eafcff'], -58, 9);
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(17.4, 11).rotateX(-Math.PI / 2), skin(paint(1392, 880, (c, w, h) => { pintaArena(c, w, h, '#ffe2a0', 18); const px = (x) => ((x + 8.7) / 17.4) * w, pz = (z) => ((z + 5.5) / 11) * h; c.strokeStyle = 'rgba(190,60,40,.55)'; c.lineWidth = 9; c.setLineDash([26, 22]); c.beginPath(); c.moveTo(px(-7.6), pz(3.6)); c.bezierCurveTo(px(-3), pz(-3.6), px(1.5), pz(5), px(4), pz(-0.6)); c.bezierCurveTo(px(5), pz(-3), px(6.4), pz(-2.4), px(7.4), pz(-3.8)); c.stroke(); c.setLineDash([]); // Rosa de los vientos
      c.save(); c.translate(px(-5.6), pz(-2.9)); c.globalAlpha = 0.5; for (let i = 0; i < 8; i++) { c.rotate(Math.PI / 4); c.fillStyle = i % 2 ? '#c98a4e' : '#be3c28'; c.beginPath(); c.moveTo(0, i % 2 ? -42 : -70); c.lineTo(11, -12); c.lineTo(-11, -12); c.fill(); } c.restore(); c.strokeStyle = 'rgba(160,100,50,.35)'; c.lineWidth = 6; for (let i = 0; i < 26; i++) { const x = px(rand(-7, 7)), y = pz(rand(-4, 4)); c.beginPath(); c.moveTo(x - 16, y); c.quadraticCurveTo(x, y - 12, x + 16, y); c.stroke(); } }))); m.position.y = 0.005; world.add(m); }
  { const B = bag(SOL), F = bag({ ...SOL, k: 0.9 }), q = cosas(B);
    for (const [x, z, h, l, a, s] of [[-8, -4.7, 4.7, 1.3, 2.8, 1.25], [8, -4.7, 4.4, 1.3, 0.3, 1.25], [-4.6, -6, 3.9, 0.9, 2.1, 1.1], [4.9, -6, 4.2, 0.9, 1, 1.1]]) palmTree(B, F, x, z, h, l, a, s, -0.15); q.roca(-8.3, 2.3, 0.9); q.roca(8.3, 2, 1); q.estrella(7, 4.7, 0.3); q.concha(-7, 4.7);
    // Barco pirata varado al fondo
    B.add(D.ball, '#8a5530', [0, 0.35, -5.7], [2.5, 1.05, 0.9], null, { low: '#4f2f1a' }).add(D.box, '#e3a969', [0, 1, -5.7], [4.4, 0.16, 1.2]).add(D.pole, '#c98a4e', [-0.3, 2.3, -5.7], [0.12, 2.9, 0.12], [0, 0, 0.12]).add(D.box, '#fff6e0', [-0.35, 2.5, -5.62], [2, 1.35, 0.06], [0, 0, 0.12]).add(D.box, '#ff5f6e', [-0.35, 2.5, -5.57], [2, 0.3, 0.05], [0, 0, 0.12]).add(D.cone, '#1d1b3a', [-0.72, 3.75, -5.7], [0.18, 0.7, 0.04], [0, 0, 1.6]); for (const x of [-1.2, 0, 1.2]) B.add(D.cyl, '#2d2752', [x, 0.55, -4.95], [0.18, 0.4, 0.18], [1.35, 0, 0]);
    for (const [x, z] of [[2.9, -5], [-3, -4.9]]) B.add(D.cyl, '#b8743c', [x, 0.42, z], [0.38, 0.84, 0.38], null, { low: '#6b4022' }).add(D.cyl, '#5a5570', [x, 0.62, z], [0.4, 0.08, 0.4]).add(D.cyl, '#5a5570', [x, 0.24, z], [0.4, 0.08, 0.4]); world.add(B.mesh({ ink: 0.0026 }), F.mesh({ two: true, sway: clock, amp: 0.13 })); }
  world.add(motes(clock, { n: 22, box: [-8, 8, 0.5, 5, -5, 5], vel: [0.25, 0.05, 0], cols: ['#ffffff', '#fff1c9', '#ffd23f'], alpha: 0.75 }));
  // ---------- Hoyos, cofres y palas ----------
  const HB = bag({ ...SOL, seed: 9 }); { HB.add(D.cyl, '#8a5a34', [0, 0.012, 0], [0.5, 0.02, 0.5]).add(D.cyl, '#5a3820', [0, 0.024, 0.05], [0.36, 0.02, 0.34]); for (let i = 0; i < 9; i++) { const a = i * 0.7; HB.add(D.ball, '#f2cb80', [Math.cos(a) * 0.54, 0.05, Math.sin(a) * 0.5], [0.19, 0.12, 0.17], null, { low: '#c99a55', jit: 0.05 }); } } const hMesh = HB.mesh({ ink: 0.0024 }); hMesh.visible = false; world.add(hMesh);
  const cofre = (malo) => { const B = bag(SOL), A = malo ? '#6a4a9a' : '#b8693a', L = malo ? '#3a2560' : '#7a3f1e', O = malo ? '#c9c4d8' : '#ffd23f'; B.add(D.box, A, [0, 0.2, 0], [0.8, 0.42, 0.54], null, { low: L }).add(D.cyl, A, [0, 0.42, 0], [0.27, 0.8, 0.27], [0, 0, Math.PI / 2], { low: L }); for (const x of [-0.3, 0.3]) B.add(D.box, O, [x, 0.24, 0], [0.1, 0.5, 0.58]).add(D.cyl, O, [x, 0.42, 0], [0.29, 0.1, 0.29], [0, 0, Math.PI / 2]); B.add(D.box, O, [0, 0.36, 0.28], [0.18, 0.2, 0.06]); if (malo) for (const s of [-1, 1]) B.add(D.ball, '#ff3d5a', [s * 0.16, 0.5, 0.25], [0.08, 0.1, 0.05]); else for (let i = 0; i < 6; i++) B.add(D.cyl, '#ffe36a', [Math.cos(i) * 0.3, 0.72 + (i % 2) * 0.05, Math.sin(i * 2) * 0.12], [0.13, 0.04, 0.13], [0.6, i, 0.4]); return B.mesh({ ink: 0.0036 }); }, cB = cofre(false), cM = cofre(true); cB.visible = cM.visible = false; world.add(cB, cM);
  const PB = bag(SOL); PB.add(D.pole, '#c98a4e', [0, 0.1, 0], [0.05, 0.95, 0.05]).add(D.box, '#d6dbe8', [0, -0.5, 0], [0.26, 0.36, 0.05], null, { low: '#8f97b0' }).add(D.box, '#ff5f6e', [0, 0.6, 0], [0.24, 0.07, 0.07]); const pMesh = PB.mesh({ ink: 0.0034 });
  const rig = figuras(stage, info, world, 0.8), byPid = new Map(rig.map((r) => [r.p.id, r])); rig.forEach((r, i) => { r.pala = suelta(i ? pMesh.clone() : pMesh); world.add(r.pala); r.cof = suelta(cB.clone()); r.cof.visible = false; r.cofM = suelta(cM.clone()); r.cofM.visible = false; world.add(r.cof, r.cofM); }); let hoyos = [], tes = [];
  camara(stage, 1.62, 10.1, 12, [0, 0.45, -0.75], 1, 1.9);
  const cerca = (r) => tes.reduce((a, q) => { const d = Math.hypot(q.x - r.x, q.z - r.z); return !a || d < a.d ? { q, d } : a; }, null);
  function entierra(malo) { let m = null; for (let i = 0; i < 40; i++) { const o = { x: rand(-HX + 0.6, HX - 0.6), z: rand(-HZ + 0.5, HZ - 0.5), malo }, d = Math.min(...tes.map((q) => Math.hypot(q.x - o.x, q.z - o.z)), ...rig.map((r) => Math.hypot(r.x - o.x, r.z - o.z) * 1.1), ...hoyos.map((h) => Math.hypot(h.x - o.x, h.z - o.z) * 2.6)); if (!m || d > m.d) m = { ...o, d }; if (d > 3.4) break; } tes.push(m); }
  const J = {
    id: 'tesoro', world, rig, T: TOPE, clock, titulo: MIENTE ? '¡Mapa mentiroso!' : 'El tesoro enterrado', sub: 'Tu móvil dice frío o caliente', ayuda: MIENTE ? 'Si el radar parpadea, ahí hay una trampa · CAVA donde queme' : 'Hay 3 cofres bajo la arena · CAVA donde queme', ya: '¡A buscar!',
    prepara() { hoyos.forEach((h) => stage.free(h.m)); hoyos = []; tes = []; rig.forEach((r, i) => { const a = (i / N) * Math.PI * 2 + 0.785; Object.assign(r, { x: Math.cos(a) * 1.7, z: Math.sin(a) * 1.4, vx: 0, vz: 0, pts: 0, cava: 0, stun: 0, sube: 0, want: -1, wd: [0, 0], nt: 0, alive: true, cal: 0, cd: 0, malo: 0, mem: null, vio: 0 }); r.a.rotation.set(0, Math.atan2(r.x, r.z), 0); }); for (let i = 0; i < 3; i++) entierra(MIENTE && !i); },
    marca: () => info.teams.map((t) => { return String(byPid.get(t.ids[0]).pts); }), lider: () => { const m = Math.max(...rig.map((r) => r.pts)); return m ? info.teams.map((_, i) => i).filter((i) => byPid.get(info.teams[i].ids[0]).pts === m) : []; }, valor: (id) => byPid.get(id).pts,
    vivo: () => ({ te: rig.map((r) => { const c = cerca(r), h = c ? Math.round(calorDe(c.d) * 100) : 0; return [r.p.id, r.pts, h, r.cava > 0 ? 1 : 0, r.stun > 0 ? 1 : 0, c?.q.malo && h > 74 ? 1 : 0]; }) }),
    final: (rank) => { const r = byPid.get(info.teams[rank[0]].ids[0]); return { big: rank.pos?.[1] === 1 ? '¡Empate!' : `¡${r.p.nm} gana!`, sub: `${r.pts} ${r.pts === 1 ? 'cofre' : 'cofres'} a la mochila` }; }, sim, pinta,
  };
  info.input = (pid, mi) => { const r = byPid.get(pid); if (r && !r.p.bot && mi?.k === 'te') leeMando(r, mi); };
  info.onSeat = (pid) => { const r = byPid.get(pid); if (r) { r.ix = r.iz = 0; r.jn = null; } };
  function saca(r) {
    r.cd = 0.25; const x = r.x + Math.sin(r.a.rotation.y) * 0.5, z = r.z + Math.cos(r.a.rotation.y) * 0.5, m = suelta(hMesh.clone()); m.visible = true; m.position.set(x, 0.01 + (hoyos.length % 7) * 0.0012, z); m.rotation.y = rand(0, 6); world.add(m); hoyos.push({ m, x, z, t: 0 }); if (hoyos.length > MAXH) stage.free(hoyos.shift().m);
    const c = tes.map((q) => ({ q, d: Math.min(Math.hypot(q.x - x, q.z - z), Math.hypot(q.x - r.x, q.z - r.z)) })).sort((a, b) => a.d - b.d)[0]; r.mem = null;
    if (c && c.d < RAD) { tes.splice(tes.indexOf(c.q), 1); if (c.q.malo) { r.stun = 2; r.malo = 1; r.sube = 1.2; if (!J.E.prac && r.pts > 0) { r.pts--; let3.pon('-1', r.x, 2.9, r.z, '#ff5f6e', 1.2); } else let3.pon('¡Trampa!', r.x, 2.9, r.z, '#ff8fa8', 1.1); sfx.crash(); tone(160, 0.4, 'sawtooth', 0.12, 0, 60); splat(x, 0.6, z, '#8a5fd0', 24, 1.3); } else { r.malo = 0; r.sube = 1.2; if (!J.E.prac) r.pts++; let3.pon('¡Cofre!', r.x, 3.1, r.z, '#ffd23f', 1.2); sfx.win(); splat(x, 0.6, z, '#ffd23f', 26, 1.3); } entierra(c.q.malo); rig.forEach((o) => { o.mem = null; }); }
    else { const h = c ? calorDe(c.d) : 0; let3.pon(c && c.d < 1.7 ? '¡Uy, casi!' : 'Nada', r.x, 2.6, r.z, '#ffffff', 0.85); sfx.error(); void h; } J.envia?.(true);
  }
  // ---------- Bots: van tanteando, como quien mira el radar ----------
  function piensa(r, dt) {
    const L = lv(r.p), c = cerca(r); r.nt -= dt; if (!c) return; if (!r.mem || r.nt <= 0) { r.nt = rand(0.5, 1.1); const er = [2.3, 1.75, 1.15][L] * Math.min(1, 0.4 + c.d / 3.5), a = Math.atan2(c.q.x - r.x, c.q.z - r.z) + rand(-1, 1) * er; r.mem = { a }; if (MIENTE && c.q.malo && c.d < 1.9) { r.vio += 1; if (Math.random() < [0.5, 0.75, 0.95][L]) { r.mem.a = a + Math.PI + rand(-0.8, 0.8); r.nt = 1.6; } } }
    r.wd = [Math.sin(r.mem.a), Math.cos(r.mem.a)]; if (c.d < [1.15, 1, 0.8][L] && Math.random() < dt * [1, 1.7, 3][L] && !(c.q.malo && Math.random() < [0.6, 0.85, 0.98][L])) r.want = performance.now(); else if (c.d < 2 && Math.random() < dt * [0.25, 0.12, 0.03][L]) r.want = performance.now();
  }
  function sim(dt, t) {
    for (const r of rig) {
      for (const k of ['stun', 'sube', 'cd']) r[k] = Math.max(0, r[k] - dt); if (r.p.bot && r.stun <= 0 && !r.cava) { piensa(r, dt); r.ix = r.wd[0]; r.iz = r.wd[1]; } const h = Math.hypot(r.ix, r.iz), m = Math.min(1, h);
      if (r.cava > 0) { r.cava -= dt; if (r.cava <= 0) { r.cava = 0; saca(r); } } else if (r.want > 0 && performance.now() - r.want < 220 && r.stun <= 0 && r.cd <= 0) { r.want = -1; r.cava = CAVA; hiss(0.25, 0.16, 'bandpass', 1400); }
      const v = r.cava > 0 || r.stun > 0 || r.sube > 0.75 ? 0 : VEL, ac = 1 - Math.exp(-dt * 11); r.vx += ((h > 0.05 ? (r.ix / h) * m * v : 0) - r.vx) * ac; r.vz += ((h > 0.05 ? (r.iz / h) * m * v : 0) - r.vz) * ac; r.x = clamp(r.x + r.vx * dt, -HX, HX); r.z = clamp(r.z + r.vz * dt, -HZ, HZ);
    } separa(rig, 0.4);
  }
  function pinta(dt, t) {
    let3.pinta(dt); for (const h of hoyos) { h.t += dt; h.m.scale.setScalar(Math.min(1, 0.4 + h.t * 5)); }
    for (const r of rig) { const u = r.u, sp = Math.hypot(r.vx, r.vz), cv = r.cava > 0; animateAnimal(r.a, t, 0, r.gana ? 2 : 0, 0); r.a.position.set(r.x, 0, r.z); r.sh.position.set(r.x, 0.03, r.z); r.star.visible = r.stun > 0; r.star.rotation.y = t * 8; r.pala.visible = !r.gana; if (r.gana) { r.cof.visible = r.cofM.visible = false; r.a.rotation.set(0, giro(r.a.rotation.y, 0, dt * 8), 0); continue; }
      if (sp > 0.4 && !cv) r.a.rotation.y = giro(r.a.rotation.y, Math.atan2(r.vx, r.vz), dt * 12); const a = r.a.rotation.y, fx = Math.sin(a), fz = Math.cos(a), k = cv ? Math.sin((1 - r.cava / CAVA) * Math.PI * 5) : 0; r.a.rotation.x = cv ? 0.28 + k * 0.12 : 0; r.a.rotation.z = r.stun > 0 ? Math.sin(t * 20) * 0.12 : 0; trot(r, u, dt, cv || r.stun > 0 ? 0 : sp, false);
      const arr = r.sube > 0; r.cof.visible = arr && !r.malo; r.cofM.visible = arr && !!r.malo; const cf = r.malo ? r.cofM : r.cof; if (arr) { const q = Math.min(1, (1.2 - r.sube) * 4); cf.position.set(r.x + fx * 0.5 * (1 - q), lerp(0, 1.95, q), r.z + fz * 0.5 * (1 - q)); cf.rotation.y = a + (r.malo ? Math.sin(t * 30) * 0.2 : 0); }
      if (cv) { u.arms[0].rotation.set(-1.1 - k * 0.4, 0, 0.3); u.arms[1].rotation.set(-1.1 - k * 0.4, 0, -0.3); r.pala.position.set(r.x + fx * 0.55, 0.62 + k * 0.16, r.z + fz * 0.55); r.pala.rotation.set(0.45 + k * 0.35, a, 0, 'YXZ'); if (Math.random() < dt * 26) splat(r.x + fx * 0.6, 0.25, r.z + fz * 0.6, '#f2cb80', 2, 0.7); } else { if (arr) { u.arms[0].rotation.set(0, 0, -2.7); u.arms[1].rotation.set(0, 0, 2.7); } r.pala.position.set(r.x - fx * 0.38, 1, r.z - fz * 0.38); r.pala.rotation.set(0, a, 2.6, 'YXZ'); } }
  }
  return partido(stage, info, J);
}

// ---------- Mando: el radar ----------
const NIV = [[0, 'Helado', '#4f7bff'], [38, 'Frío', '#37b6f0'], [58, 'Templado', '#ffd23f'], [76, 'Caliente', '#ff9a2a'], [91, '¡QUEMA!', '#ff3d5a']], estilo = () => { if (document.getElementById('tscss')) return; const e = document.createElement('style'); e.id = 'tscss'; e.textContent = `#cmg .tsr{position:relative;flex:0 0 clamp(40px,15cqh,78px);width:100%;border:5px solid #0e0c24;border-radius:18px;background:linear-gradient(90deg,#4f7bff,#37b6f0 35%,#ffd23f 58%,#ff9a2a 76%,#ff3d5a 92%);pointer-events:none}#cmg .tsr b{position:absolute;top:-9px;bottom:-9px;width:26px;margin-left:-13px;border-radius:12px;background:rgba(255,255,255,.28);border:5px solid #fff;box-shadow:0 0 0 3px #1d1b3a;left:0;transition:left .12s linear}#cmg .tsr.par{animation:tsp .16s infinite alternate steps(2)}@keyframes tsp{to{opacity:.2;filter:grayscale(1)}}#cmg .tsn{position:absolute;inset:0;z-index:1;display:grid;place-items:center;font:400 clamp(20px,9cqh,44px) "Lilita One",sans-serif;color:#fff;text-shadow:0 3px 0 #1d1b3a,0 0 6px #1d1b3a}`; document.head.appendChild(e); };
export function ctrl(c) {
  const { el, g, mine, lv } = c; css(); estilo();
  if (c.first) { mandoCorre(c, 'te', 'CAVA', 'Toca donde quieras y arrastra', '<div class="tsr" id="tsr"><span class="tsn" id="tsn"></span><b id="tsa"></b></div>'); el.querySelector('#pqbt').style.setProperty('--g', 'radial-gradient(circle at 35% 30%,#ffe9a0,#d9883a 58%,#8a4a18)'); g.cal = 0; g.paso = 0; g.rep = setInterval(() => { if (!g.jug || g.cal < 60) return; g.paso++; if (g.cal >= 91 ? g.paso % 2 === 0 : g.cal >= 76 ? g.paso % 5 === 0 : g.paso % 9 === 0) vibrate(g.cal >= 91 ? 30 : 14); }, 110); c.onLeave(() => clearInterval(g.rep)); }
  if (!lv) return; const y = (lv.te || []).find((x) => x[0] === mine.id); if (!y) return; const [, pts, cal, cav, stun, par] = y, jug = lv.ph === 'go' || lv.ph === 'prac', n = [...NIV].reverse().find((q) => cal >= q[0]); g.cal = cav || stun ? 0 : cal; g.jug = jug; el.querySelector('#tsa').style.left = `${jug ? clamp(cal, 3, 97) : 3}%`; const tx = el.querySelector('#tsn'), w = jug ? n[1] : 'Radar'; if (tx.textContent !== w) tx.textContent = w; el.querySelector('#tsr').classList.toggle('par', !!par && jug);
  if (pts > (g.pts ?? pts)) { vibrate([50, 40, 150]); sfx.good(); } if (stun && !g.stun) vibrate(350); g.pts = pts; g.stun = stun; el.querySelector('#pqbt').classList.toggle('vac', !!cav || !!stun);
  estado(el, lv.ph === 'end' ? 'Mira la tablet' : !jug ? '¡Preparados!' : stun ? '¡Era una trampa!' : cav ? 'Cavando…' : par ? 'El radar falla: ¿una trampa?' : cal >= 91 ? '¡CAVA aquí!' : `${pts} ${pts === 1 ? 'cofre' : 'cofres'}`, stun ? 'mal' : cal >= 91 && !par && jug ? 's' : '');
}

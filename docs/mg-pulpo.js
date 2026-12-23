// El pulpo del muelle (uno contra tres): los náufragos aguantan en una balsa y el que va solo maneja los tentáculos de un pulpo
// gigante. En el móvil tiene la balsa vista desde arriba: elige un ataque y toca dónde. Cada ataque gasta energía, que se recupera.
//   · Golpe: se ve la sombra un momento antes; aturde y rompe las tablas (al segundo golpe queda un agujero).
//   · Barrido: un tentáculo cruza la balsa de lado a lado; solo vale saltar.      · Tinta: mancha que resbala.
//   · Ola: inclina la balsa hacia un lado y todos resbalan.
// A los 45 segundos ganan los náufragos si queda alguno. Versión sorpresa «Mala mar» (mg.vr = 1): la balsa no para de balancearse.
import * as THREE from 'three';
import { bag, cbox, turned, glows, motes, paint, planks, skin, noInk, rng, D, sea, gulls, puff } from './mg-mates.js';
import { buildAnimal, animateAnimal, toon, flat, mesh, G, fuse } from './scene.js';
import { sfx, hiss } from './sfx.js';
import { esc, wait, rand, clamp, lerp, ease, confetti, stepFx, scoreHud, podium, nameTag, liveSender, vibrate, practice, relXY, MGDBG } from './mgkit.js';
import { css, splats, trot, giro, cuenta, aviso, separa, mandoCorre, estado, fichas } from './mgequipo.js';

const TIME = 45, NX = 6, NZ = 4, TS = 1.55, BX = (NX * TS) / 2, BZ = (NZ * TS) / 2;   // la balsa: 6 × 4 trozos
const RUN = 4.2, GRAV = 21, JUMP = 7.4, REGEN = 24.5, CD = 0.35;
const ATK = [{ nm: 'Golpe', e: 17, at: 0 }, { nm: 'Barrido', e: 32, at: 7 }, { nm: 'Tinta', e: 18, at: 13 }, { nm: 'Ola', e: 50, at: 21 }];
const INK = 'stroke="#1d1b3a" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"';
const ICON = [
  `<svg viewBox="0 0 64 64"><path d="M46 4c10 10 2 20-6 24s-8 10-6 16l-12-2c-3-12 4-19 12-24s6-10 2-13z" fill="#ff6fae" ${INK}/><path d="M12 52l8-6M32 60V50M52 52l-8-6" ${INK} fill="none"/><circle cx="37" cy="17" r="2.6" fill="#ffe1ee"/><circle cx="29" cy="29" r="2.8" fill="#ffe1ee"/></svg>`,
  `<svg viewBox="0 0 64 64"><path d="M8 20c14-8 30-4 38 6s4 20-4 20-9-8-4-10c-4-10-16-12-30-6z" fill="#ff6fae" ${INK}/><path d="M10 48h30M40 48l-7-6M40 48l-7 6" ${INK} fill="none"/></svg>`,
  `<svg viewBox="0 0 64 64"><path d="M32 6c4 12 20 18 20 34a20 18 0 0 1-40 0C12 24 28 18 32 6z" fill="#5b4bb0" ${INK}/><ellipse cx="25" cy="38" rx="4" ry="7" fill="#a99bff"/></svg>`,
  `<svg viewBox="0 0 64 64"><path d="M4 50c4-26 20-40 38-36 14 3 16 18 6 20-6 1-9-4-7-8-10 0-12 16 19 24z" fill="#3fbdf0" ${INK}/><path d="M6 56h52" ${INK}/></svg>`,
];

// ---------- Muelle al atardecer ----------
function harbor(S) {
  const clock = { value: 0 }, sun = { key: [0.45, 0.7, 0.4], keyCol: '#ffe2b8', sky: '#c3b6ee', gnd: '#5f6f9a', k: 0.75 }, B = bag(sun), F = bag({ ...sun, k: 0.9 });
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(150, 46), skin(paint(1024, 314, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#6a78e0'); g.addColorStop(0.45, '#c99af0'); g.addColorStop(0.72, '#ffb7a0'); g.addColorStop(1, '#ffe3a8'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(255,248,214,.5)'; c.beginPath(); c.arc(w * 0.68, h * 0.8, 62, 0, 7); c.fill(); c.fillStyle = '#fff8d6'; c.beginPath(); c.arc(w * 0.68, h * 0.8, 42, 0, 7); c.fill();
    for (const [x, y, s] of [[130, 84, 22], [390, 60, 17], [860, 74, 24], [560, 120, 14]]) puff(c, x, y, s, '#fff1f4', '#e6b6d8', 0.95);
    c.fillStyle = '#8a72c8'; c.beginPath(); c.moveTo(0, h); c.lineTo(0, h * 0.86); c.quadraticCurveTo(120, h * 0.66, 250, h * 0.88); c.quadraticCurveTo(330, h * 0.78, 420, h * 0.93); c.lineTo(w, h * 0.95); c.lineTo(w, h); c.fill();
  }), { depthWrite: false })); sky.position.set(0, 13, -62); sky.renderOrder = -5; S.add(sky);
  S.add(sea(clock, { near: 16, far: -62, y: -0.55, w: 170, cNear: '#36b8c8', cMid: '#2f86c8', cFar: '#7f8fe0', glint: '#ffe9b8', sunX: 120, sunW: 1 }));
  // Muelle de tablas a la izquierda y a la derecha, con faro, barriles, redes y farolillos
  const wood = ['#b9783f', '#a86a36', '#c98a4c'];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i++) B.add(cbox(5.4, 0.24, 1.05, 0.05), wood[(i + (s > 0 ? 1 : 0)) % 3], [s * 11.4, 0.42, -8 + i * 1.12]);
    for (let i = 0; i < 4; i++) B.add(D.cyl, '#7a4a2c', [s * 8.8, -0.2, -7.6 + i * 3], [0.24, 2.4, 0.24]).add(D.cyl, '#fff3df', [s * 8.8, 1.02, -7.6 + i * 3], [0.28, 0.12, 0.28]).add(D.ring, '#ffd9a0', [s * 8.8, 0.62, -7.6 + i * 3], [0.3, 0.3, 0.5], [Math.PI / 2, 0, 0]);
    B.add(turned([[0, 0], [0.42, 0], [0.54, 0.45], [0.42, 0.9], [0, 0.9]], 14), '#c0562f', [s * 10.4, 0.54, -2.4]).add(turned([[0, 0], [0.42, 0], [0.54, 0.45], [0.42, 0.9], [0, 0.9]], 14), '#d9703a', [s * 11.5, 0.54, -3]).add(cbox(1, 0.8, 1, 0.06), '#e0a45c', [s * 11.6, 0.94, 0.2], 1, [0, 0.3, 0]).add(D.pole, '#7a4a2c', [s * 9.4, 2, -6.4], [0.07, 3, 0.07]).add(turned([[0, -0.36], [0.2, -0.3], [0.3, 0], [0.2, 0.3], [0, 0.36]], 10), s < 0 ? '#ff8a4a' : '#ffd23f', [s * 9.4 - s * 0.5, 3.1, -6.4], 1, null, { glow: 1 }).add(cbox(0.9, 0.09, 0.09), '#7a4a2c', [s * 9.75 - s * 0.5, 3.5, -6.4]);
  }
  for (let i = 0; i < 5; i++) B.add(new THREE.CylinderGeometry(1.15 - i * 0.13, 1.28 - i * 0.13, 1.5, 18), i % 2 ? '#ff5f6e' : '#fff6ea', [-13, 1.2 + i * 1.5, -13]); B.add(new THREE.CylinderGeometry(0.85, 0.85, 0.2, 18), '#3a3560', [-13, 8, -13]).add(new THREE.CylinderGeometry(0.5, 0.5, 0.9, 14), '#fff3b0', [-13, 8.5, -13], 1, null, { glow: 1 }).add(D.cone, '#ff5f6e', [-13, 9.4, -13], [0.9, 0.9, 0.9]);
  B.add(new THREE.IcosahedronGeometry(1, 1), '#8a7fb0', [-13, 0, -13], [3, 1.2, 2.6]).add(new THREE.IcosahedronGeometry(1, 1), '#9c91c4', [13.5, -0.3, -12], [2.2, 1.6, 2]);
  S.add(B.mesh({ ink: 0.0025 })); S.add(glows([[-8.9, 3.1, -6.3, 3, 3, '#ff9a4a', 0.6], [8.9, 3.1, -6.3, 3, 3, '#ffd23f', 0.5], [-13, 8.5, -12, 7, 7, '#fff0b0', 0.6]]));
  const gl = gulls([[14, 9, -26, 0.22, 0.9], [10, 11, -34, -0.18, 1.1], [18, 8, -30, 0.15, 0.8]]); S.add(gl); S.add(motes(clock, { n: 26, box: [-9, 9, -0.3, 4, -8, 6], size: [0.03, 0.07], cols: ['#ffffff', '#ffe9c0'], alpha: 0.6 }));
  return { step(t) { clock.value = t; gl.step(t); } };
}
// Trozo de balsa entero (0) y agrietado (1)
const tileGeo = (bad) => { const B = bag({ key: [0.45, 0.7, 0.4], keyCol: '#ffe2b8', sky: '#cfc4f2', gnd: '#7a6a86', k: 0.75 }), n = 3, w = TS / n; for (let i = 0; i < n; i++) { const x = -TS / 2 + (i + 0.5) * w, c = ['#e0a35a', '#d3924a', '#e8b069'][i]; if (!bad) B.add(cbox(w - 0.05, 0.26, TS - 0.06, 0.08), c, [x, -0.13, 0]); else { const c2 = ['#b07a48', '#a06a3c', '#b98450'][i]; B.add(cbox(w - 0.06, 0.24, TS * 0.46, 0.07), c2, [x, -0.15 - (i % 2) * 0.05, -TS * 0.25], 1, [0.1 * (i - 1) + 0.09, 0, 0]).add(cbox(w - 0.06, 0.24, TS * 0.42, 0.07), c2, [x, -0.16, TS * 0.27], 1, [-0.12, 0.05 * (i - 1), 0]); } } B.add(cbox(TS, 0.12, 0.16, 0.03), '#fff0d0', [0, -0.02, 0]); return B.geo(); };

// ---------- Tentáculos: cadenas de bolas sobre una curva, con ventosas y contorno ----------
const SEG = 17, NT = 9;
function tentacles(S) {
  const body = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), toon('#ff6fae', { outline: false }), SEG * NT), hull = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), noInk(new THREE.MeshBasicMaterial({ color: '#1d1b3a', side: THREE.BackSide })), SEG * NT), suck = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 9, 6), flat('#ffd9ea', { outline: false }), SEG * NT);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), P2 = new THREE.Vector3(), T = new THREE.Vector3(), N = new THREE.Vector3(), s3 = new THREE.Vector3(), Z = new THREE.Matrix4().makeScale(0, 0, 0);
  for (const m of [body, hull, suck]) { m.frustumCulled = false; for (let i = 0; i < SEG * NT; i++) m.setMatrixAt(i, Z); S.add(m); }
  const at = (a, b, c, d, u, o) => { const v = 1 - u, k0 = v * v * v, k1 = 3 * v * v * u, k2 = 3 * v * u * u, k3 = u * u * u; return o.set(a[0] * k0 + b[0] * k1 + c[0] * k2 + d[0] * k3, a[1] * k0 + b[1] * k1 + c[1] * k2 + d[1] * k3, a[2] * k0 + b[2] * k1 + c[2] * k2 + d[2] * k3); };
  return {
    // Curva de cuatro puntos; r0 y r1: grosor en la base y en la punta; f: hacia dónde miran las ventosas
    pose(i, a, b, c, d, r0 = 0.55, r1 = 0.16, f = [0, -1, 0]) {
      const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) + Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]) + Math.hypot(d[0] - c[0], d[1] - c[1], d[2] - c[2]), sl = (len / SEG) * 0.62;
      for (let k = 0; k < SEG; k++) { const u = k / (SEG - 1), r = lerp(r0, r1, Math.pow(u, 0.8)), j = i * SEG + k; at(a, b, c, d, u, P); at(a, b, c, d, Math.min(1, u + 0.02), T); at(a, b, c, d, Math.max(0, u - 0.02), P2); T.sub(P2).normalize(); Q.setFromUnitVectors(UP, T);
        body.setMatrixAt(j, M.compose(P, Q, s3.set(r, Math.max(r, sl), r))); hull.setMatrixAt(j, M.compose(P, Q, s3.set(r + 0.045, Math.max(r, sl) + 0.045, r + 0.045)));
        N.set(...f).addScaledVector(T, -(f[0] * T.x + f[1] * T.y + f[2] * T.z)).normalize(); P2.copy(P).addScaledVector(N, r * 0.84); suck.setMatrixAt(j, M.compose(P2, Q, s3.setScalar(r * 0.42))); }
    },
    hide(i) { for (let k = 0; k < SEG; k++) for (const m of [body, hull, suck]) m.setMatrixAt(i * SEG + k, Z); },
    flush() { for (const m of [body, hull, suck]) m.instanceMatrix.needsUpdate = true; },
  };
}

export async function play(stage, info) {
  css();
  const { pl, teams, mg } = info, S = stage.scene, SWAY = mg.vr === 1, bossId = mg.tm[0][0], lv = [0, 2].includes(mg.lv) ? mg.lv : 1, lvOf = (p) => (!p.bot || p.away ? 1 : lv);
  S.background = new THREE.Color('#8f86e0');
  for (const l of S.children) if (l.isDirectionalLight) l.color.set('#ffe2bd'); else if (l.isHemisphereLight) { l.color.set('#f6ecff'); l.groundColor.set('#7f8fc0'); }
  const world = new THREE.Group(); S.add(world);
  const set = harbor(world), splat = splats(stage), warn = aviso(stage), ten = tentacles(world);
  // ---------- Pulpo, con quien lo maneja subido en la cabeza ----------
  const octo = new THREE.Group(); world.add(octo); const OZ = -7.6;
  { const B = bag({ key: [0.45, 0.7, 0.4], keyCol: '#ffe2b8', sky: '#dccaf2', gnd: '#a05a90', k: 0.75 }); B.add(new THREE.SphereGeometry(1, 26, 18), '#ff6fae', [0, 1.7, 0], [2.7, 2.5, 2.3], null, { low: '#d23f8a', lk: 0.6 }).add(new THREE.SphereGeometry(1, 22, 12), '#ff6fae', [0, 0.2, 0.5], [3, 1.3, 2.3], null, { low: '#c23580', lk: 0.9 }); for (const [x, y, z, r] of [[-1.6, 3.1, 0.9, 0.34], [1.5, 3.3, 0.8, 0.42], [2.2, 2.1, 1, 0.24], [-2.25, 1.9, 0.95, 0.26], [0.6, 3.95, 0.6, 0.24], [-0.7, 3.8, 0.8, 0.2]]) B.add(D.ball, '#ffa3cd', [x, y, z], [r, r, r * 0.5]); B.add(D.ball, '#ff9ac6', [-1.75, 1, 1.95], [0.42, 0.24, 0.16]).add(D.ball, '#ff9ac6', [1.75, 1, 1.95], [0.42, 0.24, 0.16]); octo.add(B.mesh({ ink: 0.0035 })); }
  const eyes = [-1, 1].map((s) => { const g = new THREE.Group(), pu = mesh(G.sphere, flat('#1d1b3a', { outline: false }), [0, 0, 0.5], [0.27, 0.32, 0.12]); g.add(mesh(G.sphere, toon('#ffffff'), [0, 0, 0], [0.62, 0.7, 0.5]), pu, mesh(G.sphere, toon('#ff6fae'), [0, 0.52, 0.08], [0.72, 0.34, 0.56], [0, 0, -s * 0.38])); pu.add(mesh(G.sphere, flat('#ffffff', { outline: false }), [-0.3, 0.35, 0.7], 0.3)); g.position.set(s * 0.95, 1.75, 1.95); octo.add(g); return { g, pu }; });
  const mouth = mesh(G.torus || new THREE.TorusGeometry(0.3, 0.09, 8, 20), toon('#8a1f5a'), [0, 0.75, 2.45], [0.8, 0.6, 0.6]); octo.add(mouth);
  const bossP = pl.find((p) => p.id === bossId), boss = buildAnimal({ ...bossP, h: 'no' });
  { const h = new THREE.Group(), n = toon('#2b2d62'); h.add(mesh(G.sphere, n, [0, 0.12, 0], [0.42, 0.24, 0.36]), mesh(G.sphere, n, [0, 0.1, 0.02], [0.66, 0.12, 0.3]), mesh(G.sphere, toon('#ffffff'), [0, 0.18, 0.32], [0.12, 0.12, 0.06]), mesh(G.sphere, toon('#ffd23f'), [0, 0.02, 0.05], [0.68, 0.05, 0.32])); h.position.set(0, 0.46, 0); h.rotation.x = -0.1; fuse(h); boss.userData.head.add(h); }
  boss.position.set(0, 3.95, 0.4); octo.add(boss); const bTag = nameTag(bossP.nm, '#ffd23f', 0.62); bTag.position.set(0, 2.55, 0); boss.add(bTag);
  // ---------- Balsa ----------
  const raft = new THREE.Group(); world.add(raft); const GEO = [tileGeo(0), tileGeo(1)], tm = new THREE.MeshBasicMaterial({ vertexColors: true }); tm.userData.outlineParameters = { thickness: 0.0032, color: [0.11, 0.1, 0.23], alpha: 1, visible: true };
  const tiles = []; for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const m = new THREE.Mesh(GEO[0], tm); m.position.set(-BX + (i + 0.5) * TS, 0, -BZ + (j + 0.5) * TS); raft.add(m); tiles.push({ i, j, x: m.position.x, z: m.position.z, hp: 2, m, y: 0, sh: 0 }); }
  const mast = new THREE.Group(); mast.visible = false; raft.add(mast);
  const tileAt = (x, z) => { const i = Math.floor((x + BX) / TS), j = Math.floor((z + BZ) / TS); return i < 0 || j < 0 || i >= NX || j >= NZ ? null : tiles[j * NX + i]; }, solid = (x, z) => { const t = tileAt(x, z); return !!t && t.hp > 0; };
  // Un pie de margen: solo se cae quien tiene el centro claramente fuera
  const holds = (x, z) => solid(x, z) || solid(x - 0.2, z) || solid(x + 0.2, z) || solid(x, z - 0.2) || solid(x, z + 0.2);
  // ---------- Náufragos ----------
  const shM = noInk(new THREE.MeshBasicMaterial({ color: '#1d1b3a', transparent: true, opacity: 0.32, depthWrite: false })), discG = new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2);
  const rig = mg.tm[1].map((id, i, l) => {
    const p = pl.find((q) => q.id === id), a = buildAnimal(p), tag = nameTag(p.nm, p.co, 0.5), sh = new THREE.Mesh(discG, shM); a.scale.setScalar(0.84); tag.position.y = 2.4; a.add(tag); raft.add(a, sh);
    const star = new THREE.Group(); for (let k = 0; k < 3; k++) star.add(mesh(G.sphere, flat('#ffd23f'), [Math.cos(k * 2.09) * 0.42, 0, Math.sin(k * 2.09) * 0.42], 0.085)); star.position.y = 2.05; star.visible = false; a.add(star);
    const ring = mesh(new THREE.TorusGeometry(0.62, 0.2, 10, 24).rotateX(Math.PI / 2), toon(i % 2 ? '#ffd23f' : '#ff5f6e'), [0, 0.55, 0]); ring.visible = false; a.add(ring);
    return { p, i, a, sh, star, ring, x0: (i - (l.length - 1) / 2) * 2.2, x: 0, y: 0, z: 0, vx: 0, vz: 0, vy: 0, kx: 0, kz: 0, ix: 0, iz: 0, jn: null, want: -1, stun: 0, inv: 0, ink: 0, alive: true, run: 0, fall: null, seen: new Map(), wd: { x: 0, z: 0 }, nt: 0 };
  });
  const byPid = new Map(rig.map((r) => [r.p.id, r])), place = (r) => { Object.assign(r, { x: r.x0, y: 0, z: 0.5, vx: 0, vz: 0, vy: 0, kx: 0, kz: 0, stun: 0, inv: 1, ink: 0, alive: true, fall: null }); r.a.rotation.set(0, 0, 0); r.ring.visible = false; r.sh.visible = true; };
  stage.onResize = (asp) => { const k = clamp(1.35 / asp, 1, 2); stage.setCam(new THREE.Vector3(0, 9 * k, 13.6 * k), new THREE.Vector3(0, 1.75, -1.8)); }; stage.onResize((stage.w || innerWidth) / (stage.h || innerHeight));
  // ---------- Estado ----------
  let phase = 'intro', prac = false, T0 = 0, go = false, atk = [], inks = [], hudK = '', beep = 9, endL = 0, tilt = 0, tiltG = 0, look = null, mad = 0;
  const C = { en: 45, cd: 0, seq: null, next: 1.4, save: 34, hits: 0, bot: () => bossP.bot }, tNow = () => (go ? (performance.now() - T0) / 1000 : 0), aliveN = () => rig.filter((r) => r.alive).length, unl = () => (prac ? 4 : ATK.filter((f) => tNow() >= f.at).length);
  const live = liveSender(info, 'pu', 100), rd = Math.round, sendLive = (force) => live({ ph: phase, left: Math.max(0, Math.ceil(TIME - tNow())), en: rd(C.en), un: unl(), ti: tiles.map((t) => t.hp).join(''), ru: rig.map((r) => [r.p.id, rd((r.x / BX) * 100), rd((r.z / BZ) * 100), r.alive ? 1 : 0, r.stun > 0 ? 1 : r.ink > 0 ? 2 : 0]), wn: atk.some((a) => a.k === 1 && !a.done) ? 1 : atk.some((a) => a.k === 3 && !a.done) ? 2 : 0 }, force);
  const drawHud = () => { const left = phase === 'go' ? Math.max(0, Math.ceil(TIME - tNow())) : phase === 'end' ? endL : TIME, n = aliveN(), key = `${left}|${n}|${phase}|${prac}`; if (key === hudK) return; hudK = key; scoreHud(stage, info, ['<span class="pqen"><i></i></span>', `<span class="pips">${rig.map((r) => `<i class="${r.alive ? 'on' : ''}"></i>`).join('')}</span>`], `<div class="sc clock${!prac && phase === 'go' && left <= 10 ? ' hurry' : ''}">${prac ? 'Ensayo' : `${left} s`}</div>`); };
  if (MGDBG.dbg) MGDBG.dbg.pulpo = { sum: () => `${aliveN() ? 'N' : 'P'}${aliveN()}/${rd((performance.now() - T0) / 1000)}s t${tiles.filter((t) => !t.hp).length}`, rig, C, tiles, atk: () => atk, phase: () => phase, now: tNow, attack };
  info.input = (pid, mi) => {
    if (!mi) return;
    if (pid === bossId) { if (mi.k !== 'pp' || C.bot()) return; const s = Number(mi.s) || 0; if (C.seq !== null && s <= C.seq) return; C.seq = s; attack(Math.floor(clamp(Number(mi.f) || 0, 0, 3)), clamp(Number(mi.x) || 0, -1, 1) * BX, clamp(Number(mi.z) || 0, -1, 1) * BZ); return; }
    const r = byPid.get(pid); if (!r || r.p.bot || mi.k !== 'pn') return; r.ix = clamp(Number(mi.x) || 0, -1, 1); r.iz = clamp(Number(mi.y) || 0, -1, 1); const j = Number(mi.j) || 0; if (r.jn === null) r.jn = j; else if (j !== r.jn) { r.jn = j; r.want = performance.now(); }
  };
  info.onSeat = (pid) => { const r = byPid.get(pid); if (r) { r.ix = r.iz = 0; r.jn = null; } else C.seq = null; };
  const aimM = noInk(new THREE.MeshBasicMaterial({ color: '#4a1240', transparent: true, opacity: 0.5, depthWrite: false })), inkM = noInk(new THREE.MeshBasicMaterial({ color: '#2b2064', transparent: true, opacity: 0.86, depthWrite: false })), inkG = (() => { const s = new THREE.Shape(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2, r = 1 + Math.sin(a * 5) * 0.09 + Math.sin(a * 3 + 1) * 0.08; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2); })();
  // Un ataque: 0 golpe en (x, z), 1 barrido desde el lado de x, 2 tinta en (x, z), 3 ola hacia el lado de x
  function attack(k, x, z) {
    if (!go || C.cd > 0 || k >= unl() || C.en < ATK[k].e || (k === 3 && atk.some((a) => a.k === 3)) || (k === 1 && atk.filter((a) => a.k === 1).length > 1)) return false;
    const used = new Set(atk.map((a) => a.id)); let id = 4; while (used.has(id) && id < NT) id++; if (id >= NT && k < 2) return false;
    C.en -= ATK[k].e; C.cd = CD; look = [x, z]; mad = 0.8; const a = { k, t: 0, id: k < 2 ? id : -1, x: clamp(x, -BX + 0.4, BX - 0.4), z: clamp(z, -BZ + 0.4, BZ - 0.4), s: x < 0 ? -1 : 1, hit: new Set() };
    if (k === 0) { a.T = 0.82; const e = [[BX - Math.abs(a.x), 'x'], [BZ + a.z + 0.4, 'z']].sort((p, q) => p[0] - q[0])[0][1]; a.b = e === 'x' ? [Math.sign(a.x || 1) * (BX + 2.2), -1.4, a.z - 0.6] : [a.x + (a.x < 0 ? -0.9 : 0.9), -1.4, -BZ - 2]; a.m = new THREE.Mesh(discG, aimM); a.m.position.set(a.x, 0.04, a.z); raft.add(a.m); sfx.kwhoosh(); } else if (k === 1) { a.T = 0.85; warn('¡BARRIDO! ¡Salta!'); sfx.alert(); } else if (k === 2) { a.T = 0.75; a.m = mesh(G.sphere, toon('#4b3aa0'), [0, 1.2, OZ + 2.6], 0.42); world.add(a.m); sfx.kthrow(); } else { a.T = 0.9; warn(a.s < 0 ? '◀ ¡OLA!' : '¡OLA! ▶'); sfx.gust(); }
    atk.push(a); if (k) sendLive(true); return true;
  }
  const end = (a) => { a.done = true; a.gone = true; if (a.id >= 0) ten.hide(a.id); if (a.m) { a.m.removeFromParent(); a.m = null; } };
  const shake = { v: 0 };
  function crack(x, z) { const t = tileAt(x, z); if (!t || t.hp <= 0) return; t.hp--; t.sh = 0.4; splat(t.x, 0.2, t.z, '#e0a35a', t.hp ? 7 : 14); if (t.hp) t.m.geometry = GEO[1]; else { t.sink = 0; sfx.crash(); } sendLive(true); }
  function bump(r, kx, kz, stun) { if (r.inv > 0 || !r.alive) return false; r.kx = kx; r.kz = kz; r.stun = stun; r.inv = stun + 0.6; if (r.y <= 0) r.vy = 3; sfx.kbonk(); C.hits++; return true; }
  function out(r) { r.alive = false; r.fall = { t: 0, vy: 1.5, done: false }; r.sh.visible = false; r.stun = 0; sfx.fall(); if (prac) return; if (aliveN()) { stage.big(`¡${r.p.nm} al agua!`, 'pop'); setTimeout(() => { if (stage.alive && phase === 'go') stage.big(''); }, 1100); } drawHud(); sendLive(true); }
  // ---------- Bots ----------
  function risk(r, x, z, u, L) { // cuánto peligro hay en (x, z) dentro de u segundos
    let v = 0; if (!solid(x, z)) return 60; for (const [a, b] of [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) if (!solid(x + a, z + b)) v += 5;
    for (const a of atk) { if (a.done || !r.seen.get(a)?.ok || a.t < r.seen.get(a).lag) continue; if (a.k === 0) { const d = Math.hypot(x - a.x, z - a.z), left = a.T - a.t; if (d < 1.45 && left > u - 0.45) v += 26 * (1.5 - d); } if (a.k === 2 && Math.hypot(x - a.x, z - a.z) < 1.5) v += 4; }
    for (const k of inks) if (Math.hypot(x - k.x, z - k.z) < 1.3) v += 3; const w = tileAt(x, z); if (w && w.hp < 2) v += 1.2; if (tiltG) v += Math.max(0, x * Math.sign(tiltG)) * 1.6; return v + Math.hypot(x, z * 1.2) * [0.2, 0.35, 0.5][L];
  }
  function botRun(r, t, dt) {
    const L = lvOf(r.p); for (const a of atk) if (!r.seen.has(a)) r.seen.set(a, { ok: Math.random() > [0.32, 0.17, 0.08][L], lag: rand(0.1, 0.3) + [0.16, 0.07, 0][L], jo: Math.random() > [0.34, 0.17, 0.08][L], je: rand(-1, 1) * [0.12, 0.07, 0.03][L] });
    r.nt -= dt; if (r.nt <= 0) { r.nt = rand(0.08, 0.16); let best = null; for (let i = -1; i < 12; i++) { const a = (i / 12) * Math.PI * 2, dx = i < 0 ? 0 : Math.cos(a), dz = i < 0 ? 0 : Math.sin(a), sp = RUN * 0.85; let v = risk(r, clamp(r.x + dx * sp * 0.22, -BX - 1, BX + 1), r.z + dz * sp * 0.22, 0.22, L) * 0.8 + risk(r, r.x + dx * sp * 0.5, r.z + dz * sp * 0.5, 0.5, L); v += rand(0, 1.6) + (i < 0 ? 0.2 : 0) + (rig.some((o) => o !== r && o.alive && Math.hypot(o.x - r.x - dx, o.z - r.z - dz) < 1) ? 2.5 : 0); let jp = 0;
        if (i >= 0 && v > 30 && r.y <= 0) { const x = r.x + dx * RUN * 0.66, z = r.z + dz * RUN * 0.66, q = risk(r, x, z, 0.7, L) * 1.5 + 9; if (q < v) { v = q; jp = 1; } } if (!best || v < best.v) best = { v, dx, dz, jp }; }
      r.wd = { x: best.dx, z: best.dz }; if (best.jp && Math.random() < [0.6, 0.85, 0.95][L]) r.want = performance.now(); }
    r.ix = r.wd.x; r.iz = r.wd.z;
    for (const a of atk) if (a.k === 1 && a.t > a.T && !a.done && !r.seen.get(a).jp) { const s = r.seen.get(a), d = (r.x - a.px) * -a.s, tt = d / a.v; if (tt > 0 && tt < 0.24 + s.je && r.y <= 0) { s.jp = 1; if (s.jo) r.want = performance.now(); } }
  }
  function botBoss(t, dt) {
    C.next -= dt; const al = rig.filter((r) => r.alive); if (C.next > 0 || !al.length || C.en < C.save) return;
    const L = lvOf(bossP), n = unl(), opt = [0, 1, 2, 3].filter((i) => i < n && C.en >= ATK[i].e), w = [2.4, 1.1, 0.6, 1.4]; let q = Math.random() * opt.reduce((a, i) => a + w[i], 0), k = opt[0]; for (const i of opt) { q -= w[i]; if (q <= 0) { k = i; break; } }
    const r = al[Math.floor(Math.random() * al.length)], e = [1.4, 0.75, 0.4][L], mx = al.reduce((a, b) => a + b.x, 0) / al.length;
    attack(k, k === 3 ? mx || 1 : k === 1 ? rand(-1, 1) : r.x + r.vx * [0, 0.3, 0.5][L] + rand(-e, e), r.z + r.vz * [0, 0.3, 0.5][L] + rand(-e, e)); C.next = rand(0.3, 1) * [1.5, 1, 0.75][L]; C.save = Math.random() < 0.3 ? rand(45, 80) : rand(17, 40);
  }
  // ---------- Física ----------
  function sim(dt) {
    const t = tNow(); if (go) { C.en = Math.min(100, C.en + REGEN * (prac ? 1.6 : rig.length < 3 ? 0.82 : 1) * dt); if (C.bot()) botBoss(t, dt); } C.cd = Math.max(0, C.cd - dt); tiltG = 0;
    for (const a of atk) {
      a.t += dt;
      if (a.k === 0) { if (!a.done && a.t >= a.T) { a.done = true; shake.v = 0.35; sfx.punch(); hiss(0.2, 0.12, 'lowpass', 500); crack(a.x, a.z); for (const r of rig) { const d = Math.hypot(r.x - a.x, r.z - a.z); if (r.alive && d < 1.3 && r.y < 1.1) bump(r, ((r.x - a.x) / (d || 1)) * 5.4, ((r.z - a.z) / (d || 1)) * 5.4, 0.75); } if (a.m) { a.m.removeFromParent(); a.m = null; } } if (a.t > a.T + 0.75) end(a); } else if (a.k === 1) {
        a.v = 6.4; a.px = -a.s * 0 + a.s * (BX + 0.9); if (a.t > a.T) { a.px = a.s * (BX + 0.9) - a.s * a.v * (a.t - a.T); for (const r of rig) if (r.alive && !a.hit.has(r) && Math.abs(r.x - a.px) < 0.5 && r.y < 0.55) { a.hit.add(r); bump(r, -a.s * 9.5, 0, 0.55); } } if (!a.off && a.t > a.T + 0.3) { a.off = 1; if (!atk.some((o) => o !== a && (o.k === 1 || o.k === 3) && !o.done)) warn(''); } if (Math.abs(a.px) > BX + 1 && a.t > a.T + 1) end(a);
      } else if (a.k === 2) { const u = Math.min(1, a.t / a.T); a.m.position.set(lerp(0, a.x, u), lerp(1.2, 0, u) + Math.sin(u * Math.PI) * 3.4, lerp(OZ + 2.6, a.z, u)); if (u >= 1) { splat(a.x, 0.3, a.z, '#4b3aa0', 14); sfx.ksplat(); const m = new THREE.Mesh(inkG, inkM); m.position.set(a.x, 0.03 + inks.length * 0.004, a.z); m.rotation.y = rand(0, 6); raft.add(m); inks.push({ x: a.x, z: a.z, t: 0, m }); end(a); } } else { const u = a.t - a.T; if (u > 0) tiltG = a.s * Math.sin(clamp(u / 2.3, 0, 1) * Math.PI); if (u > 0 && !a.w) { a.w = 1; sfx.splash(); warn(''); } if (u > 2.3) end(a); }
    }
    atk = atk.filter((a) => !a.gone); if (SWAY && phase !== 'intro' && phase !== 'end' && go) tiltG += Math.sin(t * 1.15) * 0.45;
    for (const k of inks) { k.t += dt; k.m.scale.setScalar(1.35 * Math.min(1, k.t * 5) * clamp((6 - k.t) * 1.5, 0.001, 1)); if (k.t > 6) k.m.removeFromParent(); } inks = inks.filter((k) => k.t <= 6);
    for (const r of rig) {
      if (!r.alive) { if (!r.fall.done) { r.fall.vy -= 13 * dt; r.y += r.fall.vy * dt; if (r.y < -0.9) { r.fall.done = true; r.fall.t = 0; splat(r.x, -0.3, r.z, '#c8f4ff', 16); sfx.splash(); r.ring.visible = true; const e = Math.max(BX + 1.1 - Math.abs(r.x), 0) < Math.max(BZ + 1.2 - r.z, 0); r.gx = e ? Math.sign(r.x || 1) * (BX + 1.3) : r.x; r.gz = e ? r.z : BZ + 1.25; } } else { r.fall.t += dt; r.x = lerp(r.x, r.gx, dt * 2); r.z = lerp(r.z, r.gz, dt * 2); if (prac && r.fall.t > 0.8) { place(r); r.x = 0; r.z = 0; const s = tiles.filter((q) => q.hp > 0); if (!solid(0, 0) && s.length) { r.x = s[0].x; r.z = s[0].z; } } } continue; }
      r.stun = Math.max(0, r.stun - dt); r.inv = Math.max(0, r.inv - dt); r.ink = Math.max(0, r.ink - dt); if (go && r.p.bot) botRun(r, t, dt);
      const can = go && r.stun <= 0, air = r.y > 0; if (can && !air && performance.now() - r.want < 160) { r.want = -1; r.vy = JUMP; r.y = 0.01; sfx.hop(); } if (air || r.vy > 0) { r.vy -= GRAV * dt; r.y += r.vy * dt; if (r.y <= 0 && holds(r.x, r.z)) { r.y = 0; r.vy = 0; } }
      if (r.y <= 0 && inks.some((k) => Math.hypot(r.x - k.x, r.z - k.z) < 1.25)) r.ink = 0.35;
      const g = r.ink > 0 ? 1.7 : 13, sp = can ? RUN * (r.ink > 0 ? 0.9 : 1) : 0; r.vx += (r.ix * sp - r.vx) * Math.min(1, dt * g); r.vz += (r.iz * sp - r.vz) * Math.min(1, dt * g); r.kx *= Math.exp(-dt * 4.6); r.kz *= Math.exp(-dt * 4.6);
      r.x += (r.vx + r.kx + (r.y <= 0.05 ? tiltG * 3.5 : tiltG * 1.2)) * dt; r.z += (r.vz + r.kz) * dt; if (go && r.y <= 0 && !holds(r.x, r.z)) out(r);
    }
    separa(rig);
  }
  let lastR = 0; const idle = [[-5.2, -5.6, 0.7], [5.2, -5.6, 1.9], [-6.6, -1.2, 3.1], [6.6, -1.2, 4.4]];
  stage.frame = (dt, t) => {
    const now = performance.now(); if (lastR) dt = clamp((now - lastR) / 1000, 0.001, 0.25); lastR = now; for (let left = dt; left > 0; left -= 0.017) sim(Math.min(0.017, left)); set.step(t);
    // La balsa flota, se inclina con la ola y tiembla con los golpes
    tilt = lerp(tilt, tiltG, dt * 8); shake.v = Math.max(0, shake.v - dt); raft.position.set(0, Math.sin(t * 1.5) * 0.06 + (shake.v ? Math.sin(t * 60) * shake.v * 0.12 : 0), 0); raft.rotation.set(Math.sin(t * 1.1) * 0.012, 0, -tilt * 0.2 + Math.sin(t * 0.9) * 0.014);
    for (const q of tiles) { q.sh = Math.max(0, q.sh - dt); if (q.hp > 0) q.m.position.y = q.sh ? Math.sin(t * 50) * q.sh * 0.12 : 0; else if (q.sink !== undefined && q.sink < 1.2) { q.sink += dt; q.m.position.y = -q.sink * q.sink * 2.4; q.m.rotation.x = q.sink * 0.8; q.m.visible = q.sink < 1.1; } }
    // Pulpo: mira a quien ataca, sube y baja; en reposo mueve cuatro tentáculos
    mad = Math.max(0, mad - dt); octo.position.set(0, Math.sin(t * 1.3) * 0.12 - (phase === 'end' && aliveN() ? 0.9 : 0), OZ); octo.rotation.z = Math.sin(t * 0.8) * 0.03; const lx = look ? clamp(look[0] / BX, -1, 1) : Math.sin(t * 0.6), al = rig.find((r) => r.alive); const ex = mad > 0 ? lx : al ? clamp(al.x / BX, -1, 1) : 0; for (const e of eyes) { e.pu.position.x = lerp(e.pu.position.x, ex * 0.22, dt * 8); e.pu.position.y = lerp(e.pu.position.y, -0.12, dt * 6); } mouth.scale.y = 0.6 + (mad > 0 ? 0.5 : 0);
    animateAnimal(boss, t, 0, phase === 'end' && !aliveN() ? 2 : 0, 0); if (mad > 0 && phase !== 'end') { boss.userData.arms[0].rotation.x = boss.userData.arms[1].rotation.x = -2.4 * Math.sin((mad / 0.8) * Math.PI); }
    idle.forEach(([x, z, o], i) => { const s = Math.sign(x), a = Math.sin(t * 1.4 + o), b = Math.sin(t * 1.9 + o * 1.7); ten.pose(i, [x, -1.4, z], [x + s * 0.5, 1 + a * 0.2, z], [x + s * (0.9 + b * 0.3), 2.6 + a * 0.3, z + 0.3 * b], [x - s * (0.1 - a * 0.5), 3 + b * 0.35, z + 0.4 + a * 0.3], 0.5, 0.15, [-s, 0, 0]); });
    for (const a of atk) if (a.id >= 0 && a.k < 2) {
      if (a.k === 0) { const u = a.t / a.T, up = ease(clamp(u / 0.55, 0, 1)), hit = ease(clamp((u - 0.84) / 0.16, 0, 1)), bk = ease(clamp((a.t - a.T - 0.28) / 0.45, 0, 1)), sx = a.b[0], sz = a.b[2], tx = a.x + Math.sin(a.t * 9) * 0.12 * (1 - hit), ty = lerp(lerp(-1, 5.2, up), 0.22, hit), ky = -4.5 * bk; ten.pose(a.id, [sx, a.b[1] + ky, sz], [sx, lerp(-1, 3.6, up) + ky, sz], [lerp(sx, a.x, 0.45), lerp(lerp(-1, 6.6, up), 2.6, hit) + ky, lerp(sz, a.z, 0.45)], [lerp(sx, tx, up), ty + ky, lerp(sz, a.z, up)], 0.62, 0.3); if (a.m) { a.m.scale.setScalar(0.5 + 0.7 * clamp(u, 0, 1)); a.m.visible = u < 1; } } else { const up = ease(clamp(a.t / a.T, 0, 1)), low = ease(clamp((a.t - a.T + 0.22) / 0.22, 0, 1)), y = lerp(3.2 * up - 1.4 * (1 - up), 0.36, low), x = a.px, z = lerp(-BZ - 1, BZ + 0.7, up); ten.pose(a.id, [x, -1.3, -BZ - 1.5], [x, lerp(1.6 * up, 0.6, low), -BZ - 0.9], [x, y + 0.1, lerp(-BZ, 0, up)], [x + Math.sin(a.t * 8) * 0.12, y, z], 0.55, 0.26, [-a.s, 0, 0]); }
    }
    ten.flush();
    for (const r of rig) {
      const u = r.a.userData, sp = Math.hypot(r.vx, r.vz); r.a.position.set(r.x, r.alive || !r.fall.done ? r.y : -1.15 + Math.sin(t * 2.4 + r.i) * 0.09, r.z); r.sh.position.set(r.x, 0.035, r.z); r.sh.scale.setScalar(clamp(0.46 - r.y * 0.1, 0.2, 0.46)); r.sh.visible = r.alive && solid(r.x, r.z); r.star.visible = r.alive && r.stun > 0; r.star.rotation.y = t * 7; animateAnimal(r.a, t, 0, phase === 'end' && r.alive ? 2 : 0, 0); r.a.visible = !(r.alive && r.inv > 0 && r.stun <= 0 && go && Math.floor(t * 14) % 2);
      if (!r.alive) { if (r.fall.done) { r.a.rotation.set(0, giro(r.a.rotation.y, 0, dt * 4), Math.sin(t * 1.8 + r.i) * 0.12); u.arms[0].rotation.set(0, 0, -2.3 - Math.sin(t * 7) * 0.4); u.arms[1].rotation.set(0, 0, 2.3 + Math.sin(t * 7 + 1) * 0.4); } else { r.a.rotation.x += dt * 5; } continue; }
      if (phase === 'end') { r.a.rotation.set(0, giro(r.a.rotation.y, 0, dt * 6), 0); u.arms[0].rotation.x = u.arms[1].rotation.x = 0; continue; } if (sp > 0.5) r.a.rotation.y = giro(r.a.rotation.y, Math.atan2(r.vx, r.vz), dt * 12); r.a.rotation.x = r.stun > 0 ? 0.3 : 0; r.a.rotation.z = r.stun > 0 ? Math.sin(t * 16) * 0.16 : r.ink > 0 ? Math.sin(t * 13) * 0.12 : 0; trot(r, u, dt, r.stun > 0 ? 0 : sp, r.y > 0.05);
    }
    stepFx(stage, dt); drawHud(); { const e = stage.hud.querySelector('.pqen i'); if (e) e.style.width = `${C.en}%`; } if (phase === 'go' && !prac) { const l = Math.ceil(TIME - tNow()); if (l <= 5 && l > 0 && l < beep) { beep = l; sfx.count(); } }
  };
  const reset = () => { atk.forEach(end); atk = []; inks.forEach((k) => k.m.removeFromParent()); inks = []; warn(''); tiles.forEach((q) => { q.hp = 2; q.sink = undefined; q.sh = 0; q.m.geometry = GEO[0]; q.m.visible = true; q.m.position.y = 0; q.m.rotation.x = 0; }); rig.forEach(place); C.en = 45; C.next = 1.4; C.hits = 0; };
  // ---------- Partida ----------
  const them = rig.length > 1 ? 'los náufragos' : rig[0].p.nm; reset(); drawHud(); stage.big(SWAY ? '¡Mala mar!' : 'El pulpo del muelle', 'pop'); stage.sub(`${bossP.nm} maneja el pulpo: ¡que no os tire al agua!`); stage.help('Náufragos: joystick para moverse y SALTA · Pulpo: elige un ataque y toca la balsa'); sendLive(true); await wait(3300);
  if (mg.prac && pl.some((p) => !p.bot) && !MGDBG.noprac) { stage.big(''); stage.sub(''); prac = go = true; T0 = performance.now(); phase = 'prac'; C.en = 60; sendLive(true); await practice(stage, info, () => sendLive()); prac = go = false; }
  reset(); phase = 'count'; hudK = ''; stage.sub(''); sendLive(true); await cuenta(stage, '¡Aguantad!'); go = true; T0 = performance.now(); phase = 'go'; sendLive(true); setTimeout(() => { if (stage.alive && phase === 'go') stage.big(''); }, 800);
  const tl = setInterval(() => sendLive(), 100); while (stage.alive && tNow() < TIME && aliveN()) await wait(50); clearInterval(tl); if (!stage.alive) return null;
  const n = aliveN(), rank = n ? [1, 0] : [0, 1]; endL = Math.max(0, Math.ceil(TIME - tNow())); go = false; phase = 'end'; atk.forEach(end); atk = []; warn(''); hudK = ''; drawHud(); sendLive(true);
  if (n) { stage.big('¡El pulpo se rinde!', 'pop go'); stage.sub(n === 1 ? `${rig.find((r) => r.alive).p.nm} sigue a bordo: ${rig.length > 1 ? 'ganan los náufragos' : 'gana la partida'}` : `Siguen ${n} a bordo: ganan ${them}`); for (const r of rig) if (r.alive) confetti(stage, new THREE.Vector3(r.x, 1.6, r.z), 26, 0.7); } else { stage.big('¡Todos al agua!', 'pop go'); stage.sub(`${bossP.nm} gana la partida`); confetti(stage, new THREE.Vector3(0, 6, OZ), 46, 0.9); } sfx.good(); await wait(2800);
  stage.big(''); stage.sub(''); world.visible = false; stage.onResize = null; stage.frame = (dt) => stepFx(stage, dt); await podium(stage, info, rank, new Map(pl.map((p) => [p.id, buildAnimal(p)]))); return rank;
}

// ---------- Mandos ----------
export function ctrl(c) {
  const { el, g, mg, mine, lv, send, s } = c, boss = mg.tm[0][0] === mine.id; css();
  if (c.first) {
    if (boss) {
      el.innerHTML = `<style>#cmg .pum{background:linear-gradient(#2f86c8,#36b8c8)}#cmg .pum .pub{position:absolute;inset:9% 6%;display:grid;grid-template-columns:repeat(${NX},1fr);grid-template-rows:repeat(${NZ},1fr);gap:3px}#cmg .pum .pub i{border-radius:7px;background:#e0a35a;border:2px solid #8a5a2c}#cmg .pum .pub i.a{background:repeating-linear-gradient(45deg,#a06a3c 0 7px,#7a4a28 7px 11px)}#cmg .pum .pub i.b{background:none;border:2px dashed rgba(255,255,255,.35)}#cmg .pum .pul{position:absolute;inset:9% 6%;pointer-events:none}</style>
        <div class="pqk"><div class="pqb" id="pqb"><i></i><b>Energía</b></div><div class="pqm pum" id="pqm"><div class="pub" id="pub">${'<i></i>'.repeat(NX * NZ)}</div><div class="pul">${fichas(mg, s, esc)}</div></div><div class="pqf">${ATK.map((f, i) => `<button data-f="${i}">${ICON[i]}<b>${f.nm}</b><small></small></button>`).join('')}</div></div>`;
      Object.assign(g, { f: 0, seq: Date.now() % 1e9, un: 0, en: 45, sig: '' }); const map = el.querySelector('#pqm'), grid = el.querySelector('#pub');
      g.paint = () => { const sig = `${g.f}|${g.un}|${ATK.map((f) => (g.en >= f.e ? 1 : 0)).join('')}|${g.left}`; if (sig === g.sig) return; g.sig = sig; el.querySelectorAll('[data-f]').forEach((b, i) => { const lk = i >= g.un; b.classList.toggle('on', i === g.f); b.classList.toggle('lk', lk); b.classList.toggle('po', !lk && g.en < ATK[i].e); b.querySelector('small').textContent = lk ? `en ${Math.max(1, ATK[i].at - (TIME - g.left))} s` : `gasta ${ATK[i].e}`; }); };
      el.querySelector('.pqf').addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-f]'); if (!b) return; e.preventDefault(); const i = +b.dataset.f; if (i >= g.un) { vibrate(40); return; } g.f = i; g.sig = ''; vibrate(10); sfx.tap(); g.paint(); });
      map.addEventListener('pointerdown', (e) => { e.preventDefault(); const [u, v] = relXY(map, e), [gu, gv] = relXY(grid, e), f = ATK[g.f]; if (g.en < f.e || g.f >= g.un) { const b = el.querySelector('#pqb'); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); vibrate([30, 30, 30]); return; }
        g.en -= f.e; g.hold = performance.now() + 350; g.paint(); const m = document.createElement('em'); m.style.left = `${u * 100}%`; m.style.top = `${v * 100}%`; map.appendChild(m); setTimeout(() => m.remove(), 520); send({ g: mg.n, k: 'pp', s: ++g.seq, f: g.f, x: Math.round((clamp(gu, 0, 1) * 2 - 1) * 100) / 100, z: Math.round((clamp(gv, 0, 1) * 2 - 1) * 100) / 100 }, true); vibrate(18); sfx.kwhoosh(); });
      map.addEventListener('contextmenu', (e) => e.preventDefault());
    } else mandoCorre(c, 'pn', 'SALTA', 'Esquiva y no te caigas');
  }
  if (!lv) return; const ru = Array.isArray(lv.ru) ? lv.ru : [];
  if (boss) {
    g.un = Number(lv.un) || 0; g.left = Number(lv.left) || 0; if (!g.hold || performance.now() > g.hold || Number(lv.en) < g.en) g.en = Number(lv.en) || 0; const b = el.querySelector('#pqb'); b.firstChild.style.width = `${g.en}%`; b.lastChild.textContent = lv.ph === 'end' ? 'Mira el podio en la tablet' : lv.ph === 'go' || lv.ph === 'prac' ? ['Toca dónde golpear', 'Toca el lado por el que empieza', 'Toca dónde echar la tinta', 'Toca hacia qué lado se inclina'][g.f] : '¡Prepara los tentáculos!';
    const ti = String(lv.ti || ''); if (ti !== g.ti) { g.ti = ti; [...el.querySelectorAll('#pub i')].forEach((i, k) => { i.className = ti[k] === '1' ? 'a' : ti[k] === '0' ? 'b' : ''; }); }
    for (const [id, x, z, al] of ru) { const u = [...el.querySelectorAll('[data-r]')].find((q) => q.dataset.r === id); if (u) { u.style.left = `${50 + (Number(x) || 0) / 2}%`; u.style.top = `${50 + (Number(z) || 0) / 2}%`; u.classList.toggle('out', !al); } } g.paint(); return;
  }
  const me = ru.find((q) => q[0] === mine.id); if (!me) return; const dead = !me[3], h = me[4], on = lv.ph === 'go' || lv.ph === 'prac', wn = on ? Number(lv.wn) || 0 : 0;
  estado(el, lv.ph === 'end' ? 'Mira el podio en la tablet' : dead ? '¡Al agua! Anima a los demás' : h === 1 ? '¡Menudo golpe!' : wn === 1 ? '¡Barrido! ¡Salta!' : wn === 2 ? '¡Ola! ¡Corre al otro lado!' : h === 2 ? '¡Tinta! Resbala' : lv.ph === 'go' ? `¡Aguanta! ${Number(lv.left) || 0} s` : lv.ph === 'prac' ? 'Prueba a correr y a saltar' : '¡Preparados!', dead || h || wn ? 'mal' : '');
  el.querySelector('#pqbt').classList.toggle('off', dead && lv.ph !== 'end'); if (h === 1 && g.wh !== 1) vibrate([90, 40, 90]); if (dead && !g.wd) vibrate([120, 60, 120, 60, 200]); if (wn && !g.ww) vibrate(40); g.wh = h; g.wd = dead; g.ww = wn;
}

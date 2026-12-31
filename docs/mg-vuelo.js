// El globo a medias (2 contra 2): dos globos vuelan a la vez sobre un archipiélago. En cada pareja, una persona lleva el fuego (pulsado, sube; suelto, baja) y la otra, la hélice, que
// mueve el globo a los lados. Los aros vienen de frente: el círculo fino dice por dónde va a pasar el siguiente. Los normales valen 1 y los dorados, más pequeños y a desmano, 3. Las
// gaviotas cruzan de lado a lado: si dan al globo, da vueltas y pierde altura. A mitad se cambian los papeles. Versión sorpresa «Día de viento» (mg.vr = 1): rachas que empujan a un lado.
import * as THREE from './vendor/three.module.min.js';
import { bag, turned, cbox, glowTex, motes, noInk, AGUA, FIN_AGUA, HORA, D } from './mg-mates.js';
import { animateAnimal } from './scene.js';
import { sfx, tone, hiss } from './sfx.js';
import { rand, clamp, lerp, gauss, vibrate, holdBtn } from './mgkit.js';
import { css, mandoCorre, splats, giro, estado, aviso } from './mgequipo.js';
import { SOL, lisa, figuras, leeMando, nivel, partido, camara, letreros } from './mgisla.js';
import { decorado, cieloCoco } from './decor.js';

const TOPE = 60, MIT = 30, CX = [-4.3, 4.3], HX = 2.5, YA = 1.95, YB = 6.2, V = 10, RA = [1.85, 1.5], TOL = [1, 0.74], YM = -5.2, NI = 6;   // segundos, cuándo se cambian, centro de cada calle, medio ancho, alturas, lo que avanza, radio de los aros y lo que perdonan, el mar y cuántas islas
const LLAMA = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M25 2c3 9 14 13 14 27a15 15 0 0 1-30 0c0-7 4-11 7-14 1 4 2 6 4 7 2-6 1-13 5-20Z" fill="#fff" stroke="#1d1b3a" stroke-width="3.4" stroke-linejoin="round"/><path d="M24 25c2 4 6 6 6 11a6 6 0 0 1-12 0c0-5 4-7 6-11Z" fill="#ffb347" stroke="#1d1b3a" stroke-width="2.6" stroke-linejoin="round"/></svg>';

// Los aros, iguales para las dos parejas: uno normal siempre al alcance y, a veces, uno dorado lejos de él
function ruta() {
  const L = []; let t = 4.6, x = 0, y = 4, i = 0; while (t < TOPE - 0.4) {
    if (t > MIT - 0.9 && t < MIT + 4.1) { t = MIT + 4.4; x = 0; y = 4; } const dt = lerp(2.75, 2.2, t / TOPE), a = []; let nx = 0, ny = 0, k = 0; do { nx = rand(-HX, HX); ny = rand(YA, YB); } while ((Math.abs(nx - x) > dt * 1.75 || ny - y > dt * 1.4 || y - ny > dt * 1.15 || Math.hypot(nx - x, ny - y) < 1.6) && k++ < 90); a.push([nx, ny, 0]);
    if (i > 1 && Math.random() < 0.55) { let gx, gy, j = 0; do { gx = rand(-HX, HX); gy = rand(YA, YB); } while ((Math.hypot(gx - nx, gy - ny) < 2.7 || Math.abs(gx - x) > dt * 2.2 || gy - y > dt * 1.8 || y - gy > dt * 1.5) && j++ < 160); if (j < 160) a.push([gx, gy, 1]); }
    L.push({ t, a, r: [0, 0] }); x = nx; y = ny; t += dt; i++;
  } return L;
}

export async function play(stage, info) {
  css();
  const { mg } = info, S = stage.scene, AIRE = mg.vr === 1, lv = nivel(info), world = new THREE.Group(), clock = { value: 0 }, splat = splats(stage), let3 = letreros(stage, world), warn = aviso(stage), EQ = info.teams.slice(0, 2), copia = (m) => { const o = new THREE.Mesh(m.geometry, m.material); o.layers.enable(4); o.matrixAutoUpdate = true; return o; };
  stage.solar = false; S.background = new THREE.Color('#a8e4ff'); S.add(world); cieloCoco(world);
  // ---------- El mar, con la espuma de las islas que van pasando ----------
  const uI = { value: Array.from({ length: NI }, () => new THREE.Vector3(0, 0, 1)) }, uA = { value: 0 }, agua = new THREE.Mesh(new THREE.PlaneGeometry(260, 190).rotateX(-Math.PI / 2), noInk(new THREE.ShaderMaterial({
    uniforms: { ...HORA, uT: clock, uI, uA }, vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uT; uniform float uA; uniform vec3 uI[${NI}]; varying vec3 vW;
${AGUA}void main() { float e = 60.0, z = -vW.z; for (int i = 0; i < ${NI}; i++) e = min(e, length((vW.xz - uI[i].xy) * vec2(1.0, 1.12)) - uI[i].z); vec3 c = aguaCoco(vec2(vW.x, vW.z - uA), e, uT, 9.0, 1.0 - smoothstep(16.0, 60.0, z)); gl_FragColor = vec4(mix(c, uHor, 0.75 * smoothstep(30.0, 120.0, z)), 1.0); ${FIN_AGUA}}` })));
  agua.position.set(0, YM, -78); world.add(agua); { const d = decorado(SOL, 12); d.horizonte(-108, 2.1, YM); const g = new THREE.Group(); d.mete(g, clock); world.add(g); }
  const islas = Array.from({ length: NI }, (_, i) => {
    const g = new THREE.Group(), d = decorado(SOL, 31 + i), { B } = d, r = [5.4, 3.6, 6.2, 3, 5, 4.2][i]; B.add(D.ball, '#ffe2a0', [0, -0.35, 0], [r, 0.75, r * 0.88], null, { low: '#e9bd76' }).add(D.ball, '#79cf58', [-r * 0.1, 0.05, -r * 0.12], [r * 0.7, 0.62, r * 0.58], null, { low: '#3f9a48' }); d.palmera(-r * 0.35, -r * 0.1, 4 + (i % 3) * 0.6, 1.1, 0.6 + i, 1, 0.5).palmera(r * 0.3, -r * 0.3, 3.5 + (i % 2), 1, 2.4 + i, 1, 0.4);
    if (i % 3 === 0) { d.arbol(0, -r * 0.35, 1.3, 0.6).arbol(-r * 0.5, 0.2, 1, 0.4).mata(r * 0.45, 0.5, 1, 0.3, 1); B.add(D.cone, '#8f7fb8', [r * 0.12, 1.7, -r * 0.1], [r * 0.4, 3, r * 0.36], null, { low: '#5f9a58' }).add(D.cone, '#ffffff', [r * 0.12, 2.75, -r * 0.1], [r * 0.14, 1, r * 0.125]); } else if (i % 3 === 1) d.roca(r * 0.4, 0.6, 0.9, 0.2).mata(0.2, 0.9, 1, 0.3, 2).coco(0.8, 0.6, 1.4, 0.25); else { d.chiringuito(0.3, 0.4, 0.3, 1.1, '', 0.45); d.mata(-r * 0.4, 1, 1, 0.3, 1).sombrilla(r * 0.45, r * 0.4, '#ff5f7a', undefined, 0.2); }
    d.mete(g, clock); world.add(g); return { g, r, z: 0, x: 0 };
  }), pon = (q, z) => { q.z = z; const c = Math.random(); q.x = c < 0.42 ? rand(8, 17) : c < 0.84 ? -rand(8, 17) : rand(-3, 3); }; islas.forEach((q, i) => { pon(q, -8 - i * 19); if (i < 2) q.x = i ? 10.5 : -10; });
  // Nubes, globos del festival a lo lejos y aire que pasa
  const NN = 15, cb = bag(SOL); for (const [x, y, z, s] of [[0, 0, 0, 1.2], [1.25, -0.2, 0.1, 0.9], [-1.25, -0.15, 0, 0.95], [0.5, 0.55, -0.1, 0.85], [-0.55, 0.5, 0.1, 0.8], [2.1, -0.4, 0, 0.55], [-2.15, -0.4, 0, 0.6]]) cb.add(D.ball, '#ffffff', [x, y, z], [s, s * 0.8, s], null, { low: '#c3d4f4' }); const cm = cb.mesh({}), nub = new THREE.InstancedMesh(cm.geometry, cm.material, NN), nubs = Array.from({ length: NN }, (_, i) => ({ z: -92 + i * 7, s: rand(0.9, 1.9), x: 0, y: 0 })), pn = (q) => { if (Math.random() < 0.62) { q.x = (Math.random() < 0.5 ? -1 : 1) * rand(11.5, 24); q.y = rand(-2.5, 9); } else { q.x = rand(-9, 9); q.y = rand(-4.2, -3.2); q.s = rand(0.7, 1.1); } }; nubs.forEach(pn); nub.frustumCulled = false; world.add(nub);
  const gajos = (B, P, a, b, y = 0, s = 1, n = 12) => { for (let i = 0; i < n; i++) B.add(new THREE.LatheGeometry(P.map(([r, h]) => new THREE.Vector2(r * s, h * s + y)), 3, (i * Math.PI * 2) / n, (Math.PI * 2) / n), i % 2 ? b : a, [0, 0, 0], 1, null, { low: i % 2 ? '#cfd6f0' : undefined }); }, PERF = [[0.3, -0.62], [0.42, -0.42], [0.72, 0], [0.94, 0.45], [1.0, 0.8], [0.94, 1.15], [0.76, 1.46], [0.44, 1.68], [0, 1.76]];
  const lej = [['#ffd23f', '#ff8a3d', -15, 7.4, -46, 1.5], ['#7dd87a', '#ffffff', 13.5, 8.6, -56, 1.6], ['#a77bff', '#ffe27a', 2.5, 9.6, -70, 1.7]].map(([a, b, x, y, z, s]) => { const B = bag(SOL); gajos(B, PERF, a, b); B.add(cbox(0.7, 0.42, 0.6, 0.06), '#b97f45', [0, -1.25, 0]); for (const k of [-1, 1]) B.add(D.pole, '#8a5a34', [k * 0.28, -0.82, 0], [0.025, 0.5, 0.025]); const g = new THREE.Group(); g.add(B.mesh({ ink: 0.0026 })); g.position.set(x, y, z); g.scale.setScalar(s); world.add(g); return { g, y }; });
  world.add(motes(clock, { n: 34, box: [-10, 10, 0, 9, -34, 7], vel: [0, 0, 9], cols: ['#ffffff'], size: [0.02, 0.05], alpha: 0.6 }));
  const rach = Array.from({ length: AIRE ? 14 : 0 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.06), lisa('#ffffff', 0)); m.material.userData.luz = 1; m.position.set(rand(-9, 9), rand(0, 8.4), rand(-3, 1.4)); m.renderOrder = 4; world.add(m); return m; });
  // ---------- Los dos globos ----------
  const halo = glowTex(), ani = (r0, r1, col, o) => { const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 56), lisa(col, o)); m.material.userData.luz = 1; m.material.side = THREE.DoubleSide; m.visible = false; m.renderOrder = 2; world.add(m); return m; }, glob = EQ.map((q, ti) => {
    const g = new THREE.Group(), b = bag(SOL); gajos(b, PERF, q.col, '#ffffff', 0.42); b.add(new THREE.TorusGeometry(0.31, 0.05, 8, 22).rotateX(Math.PI / 2), '#ffd23f', [0, -0.2, 0]).add(D.ball, '#ffd23f', [0, 2.2, 0], 0.09).add(cbox(1.42, 0.5, 0.82, 0.08), '#c98f4c', [0, -1.42, 0], 1, null, { low: '#8f5f2c' }).add(cbox(1.54, 0.12, 0.94, 0.05), '#8a5a34', [0, -1.14, 0]); for (const y of [-1.32, -1.5]) b.add(cbox(1.45, 0.045, 0.85, 0.02), '#a8733a', [0, y, 0]); for (const x of [-1, 1]) for (const z of [-1, 1]) b.add(D.pole, '#8a5a34', [x * 0.47, -0.66, z * 0.28], [0.025, 1.02, 0.025], [z * -0.17, 0, x * 0.4]); for (const x of [-1, 1]) b.add(D.ball, x > 0 ? '#ff8a3d' : '#7dd87a', [x * 0.8, -1.5, 0.1], [0.13, 0.17, 0.13], null, { low: '#8f5f2c' }); b.add(D.cyl, '#8a93b8', [0, -0.78, -0.12], [0.11, 0.2, 0.11]).add(D.pole, '#8a93b8', [0, -0.98, -0.12], [0.03, 0.34, 0.03]); g.add(b.mesh({ ink: 0.0034 }));
    const fue = new THREE.Group(), f1 = new THREE.Mesh(D.cone, lisa('#ff8a2d', 0.95)), f2 = new THREE.Mesh(D.cone, lisa('#ffe98a', 1)); f1.material.userData.luz = f2.material.userData.luz = 1; f1.scale.set(0.17, 0.8, 0.17); f1.position.y = 0.38; f2.scale.set(0.09, 0.5, 0.09); f2.position.set(0, 0.26, 0.09); fue.add(f1, f2); fue.position.set(0, -0.68, -0.12); g.add(fue); const luz = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: '#ffb35a', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 })); luz.scale.set(2.7, 2.9, 1); luz.position.set(0, 0.9, 1.05); g.add(luz);
    const hel = new THREE.Group(), hb = bag(SOL); for (let i = 0; i < 3; i++) { const a = i * 2.094; hb.add(cbox(0.13, 0.34, 0.04, 0.02), '#ffffff', [Math.sin(a) * 0.19, Math.cos(a) * 0.19, 0], 1, [0, 0.5, -a]); } hb.add(D.ball, '#ffd23f', [0, 0, 0.03], 0.085); const asp = copia(hb.mesh({ ink: 0.003 })), gb = bag(SOL); gb.add(new THREE.TorusGeometry(0.42, 0.04, 6, 26), q.col, [0, 0, 0]).add(D.pole, '#8a93b8', [0, 0, -0.14], [0.05, 0.28, 0.05], [Math.PI / 2, 0, 0]); hel.add(asp, gb.mesh({ ink: 0.003 })); hel.position.set(0, -1.42, 0.66); g.add(hel); world.add(g);
    const som = new THREE.Mesh(new THREE.CircleGeometry(1.5, 26).rotateX(-Math.PI / 2), lisa('#0c2f5c', 0.28)); som.position.y = YM + 0.06; som.renderOrder = 1; world.add(som);
    return { g, fue, luz, hel, asp, som, pre: [0, 1].map((k) => ({ a: ani(0.955, 1, k ? '#ffd23f' : '#ffffff', 0.85), d: ani(0, 0.95, k ? '#ffe27a' : '#ffffff', 0.12), c: ani(0.972, 1, k ? '#ffd23f' : '#ffffff', 0.5) })) };
  });
  // ---------- Los aros y las gaviotas ----------
  const NA = 12, aroM = [0, 1].map((k) => { const b = bag(SOL), n = k ? 16 : 14; for (let i = 0; i < n; i++) b.add(new THREE.TorusGeometry(RA[k], k ? 0.15 : 0.16, 9, 5, (Math.PI * 2) / n), k ? (i % 2 ? '#fff3b8' : '#ffd23f') : i % 2 ? '#ffffff' : '#ff7a4d', [0, 0, 0], 1, [0, 0, (i * Math.PI * 2) / n], { glow: 1 }); if (k) for (let i = 0; i < 8; i++) b.add(D.ball, '#fff8d8', [Math.cos(i * 0.785) * (RA[1] + 0.2), Math.sin(i * 0.785) * (RA[1] + 0.2), 0.02], 0.085, null, { glow: 1 }); const m = b.mesh({ ink: 0.0032 }), o = new THREE.InstancedMesh(m.geometry, m.material, NA); o.layers.enable(4); o.frustumCulled = false; for (let i = 0; i < NA; i++) o.setColorAt(i, new THREE.Color('#ffffff')); world.add(o); return o; });
  const gav = [0, 1].map(() => { const g = new THREE.Group(), b = bag(SOL); b.add(D.ball, '#ffffff', [0, 0, 0], [0.42, 0.25, 0.25], null, { low: '#cfd8ee' }).add(D.ball, '#ffffff', [0.38, 0.17, 0], 0.2).add(D.cone, '#ff9d2e', [0.64, 0.15, 0], [0.075, 0.24, 0.075], [0, 0, -Math.PI / 2]).add(D.ball, '#1d1b3a', [0.47, 0.24, 0.15], 0.04).add(D.ball, '#1d1b3a', [0.47, 0.24, -0.15], 0.04).add(cbox(0.3, 0.05, 0.26, 0.02), '#aeb9d8', [-0.45, 0.03, 0]); g.add(b.mesh({ ink: 0.0034 })); const al = [-1, 1].map((s) => { const w = bag(SOL); w.add(cbox(0.36, 0.05, 0.68, 0.02), '#dfe6f7', [0, 0, s * 0.34]).add(cbox(0.24, 0.05, 0.34, 0.02), '#6f7ca8', [-0.03, 0, s * 0.78]); const h = new THREE.Group(); h.add(w.mesh({ ink: 0.003 })); h.position.set(0, 0.12, s * 0.16); g.add(h); return h; }); g.visible = false; g.scale.setScalar(1.15); world.add(g); return { g, al }; });
  const rig = figuras(stage, info, world, 0.56), byPid = new Map(rig.map((r) => [r.p.id, r])); rig.forEach((r) => { r.pu = EQ[r.ti].ids.indexOf(r.p.id); r.sh.visible = false; glob[r.ti].g.add(r.a); world.add(r.tag); r.tag.scale.multiplyScalar(0.72); r.h = 0; });
  camara(stage, 1.62, 5.2, 15, [0, 4.05, 0], 1, 2);
  // ---------- Estado ----------
  let L = ruta(); const E = [0, 1].map((ti) => ({ ti, n: 0, o: 0, x: 0, y: 4, vx: 0, vy: 0, f: 0, fu: 0, ip: 0, ib: -1, ob: 0, ex: 0, ey: 0, gi: 0, inv: 0, esq: 1 })), T = { me: 0, k: 0, vi: 0, vd: 0, vt: 3, va: 0, gt: 8, ga: null, rev: -9, ut: 0 }, de = (ti, rol) => rig.find((r) => r.ti === ti && r.rol === rol), reparte = () => rig.forEach((r) => { r.rol = (r.pu + mg.n + T.me) % 2; r.ix = r.iz = 0; r.h = 0; r.q = 0; });
  const J = {
    id: 'vuelo', world, rig, T: TOPE, clock, ms: 100, titulo: AIRE ? '¡Día de viento!' : 'El globo a medias', sub: AIRE ? 'Las rachas os empujan hacia un lado' : 'Pasad por los aros: los dorados valen 3', ayuda: 'Una persona lleva el fuego y la otra, la hélice · A mitad os cambiáis', ya: '¡A volar!',
    prepara() { warn(''); L = ruta(); Object.assign(T, { me: 0, vi: 0, vd: 0, vt: 3, va: 0, gt: 8, ga: null, rev: -9 }); for (const e of E) Object.assign(e, { n: 0, o: 0, x: 0, y: 4, vx: 0, vy: 0, f: 0, ip: 0, ib: -1, gi: 0, inv: 0 }); reparte(); },
    marca: () => E.map((e) => String(e.n)), lider: () => (E[0].n === E[1].n ? [] : [E[0].n > E[1].n ? 0 : 1]), valor: (id) => E[info.team.get(id)].n, desempate: (id) => E[info.team.get(id)].o, rec: (r) => E[r.ti].n,
    vivo: () => ({ ju: rig.map((r) => [r.p.id, r.ti, r.rol]), gi: E.map((e) => (e.gi > 0 ? 1 : 0)), ai: T.vd }),
    final: (rank) => (rank.pos?.[1] === 1 ? { big: '¡Empate!', sub: 'Dos globos igual de finos' } : { big: `¡Gana el ${EQ[rank[0]].nm.toLowerCase()}!`, sub: E[0].n === E[1].n ? 'Empate a puntos: ha pasado por más aros dorados' : E[rank[0]].n === 1 ? 'Ha sumado 1 punto' : `Ha sumado ${E[rank[0]].n} puntos` }), sim, pinta,
  };
  info.input = (pid, mi) => { const r = byPid.get(pid); if (!r || r.p.bot) return; if (mi?.k === 'vu') leeMando(r, mi); else if (mi?.k === 'vf') r.h = mi.h ? 1 : 0; };
  info.onSeat = (pid) => { const r = byPid.get(pid); if (r) { r.ix = 0; r.h = 0; } };
  // ---------- Bots ----------
  function bots(e, t, dt) {
    const f = de(e.ti, 0), h = de(e.ti, 1), q = L[e.ip]; if (!f || !h || (!f.p.bot && !h.p.bot)) return; const l = Math.min(lv(f.p), lv(h.p));
    if (e.ib !== e.ip) { e.ib = e.ip; e.ob = q?.a[1] && Math.random() < [0.35, 0.6, 0.85][l] ? 1 : 0; const s = [0.72, 0.46, 0.24][l]; e.ex = gauss() * s; e.ey = gauss() * s; }
    if (q?.a[1] && f.p.bot !== h.p.bot && q.t - t < 1.9) { const d = (k) => (f.p.bot ? Math.abs(q.a[k][0] - e.x - e.vx * 0.35) : Math.abs(q.a[k][1] - e.y - e.vy * 0.35)); e.ob = d(1) < d(0) - 0.2 ? 1 : 0; }   // con una persona, el bot va al aro que ella busca
    const a = q && q.t - t < 3.6 ? q.a[e.ob] || q.a[0] : [0, 4], g = T.ga;
    if (f.p.bot) { const L1 = lv(f.p); f.q -= dt; if (f.q <= 0) { f.q = [0.24, 0.17, 0.1][L1] * rand(0.7, 1.3); let d = a[1] + e.ey - (e.y + e.vy * [0.2, 0.3, 0.38][L1]); if (g && e.esq && g.t > 0.3 && Math.abs(g.y - e.y) < 1.45 && (g.x - e.x) * g.s > -0.4 && Math.abs(g.x - e.x) < 3.4) d = g.y < e.y ? 1 : -1; const o = d > 0.1 ? 1 : d < -0.1 ? 0 : f.h; if (o !== f.h) { f.h = o; info.dedo?.pon(f.p.id, '#pqbt', !!o); } } }
    if (h.p.bot) { const L1 = lv(h.p), d = clamp((a[0] + e.ex - (e.x + (e.vx + T.vi * 0.6) * 0.3)) * 1.5, -1, 1); h.ix = lerp(h.ix, Math.abs(d) < 0.08 ? 0 : d, 1 - Math.exp(-dt * [4, 6.5, 10][L1])); h.iz = 0; }
  }
  // ---------- Lo que pasa ----------
  function sim(dt, t) {
    const me = t >= MIT ? 1 : 0; if (me !== T.me) { T.me = me; reparte(); rig.forEach((r) => r.p.bot && info.dedo?.pon(r.p.id, '#pqbt', false)); warn('¡Os cambiáis los papeles!'); T.rev = t; sfx.swap?.(); J.envia?.(true); } if (T.rev > 0 && t > T.rev + 2.6) { T.rev = -9; warn(''); }
    if (AIRE) { T.vt -= dt; if (T.vt <= 0) { if (T.vd) { T.vd = 0; T.vt = rand(1.8, 2.8); } else { T.va = T.vd = -Math.sign(T.va || (Math.random() < 0.5 ? 1 : -1)); T.vt = rand(2, 2.9); sfx.gust?.(); } J.envia?.(true); } T.vi = lerp(T.vi, T.vd * 1.75, 1 - Math.exp(-dt * 2)); }
    // Las gaviotas cruzan a la vez las dos calles, a la misma altura, con aviso
    if (!T.ga) { T.gt -= dt; if (T.gt <= 0 && Math.abs(t - MIT) > 3.4 && t < TOPE - 3) { const q = L.find((k) => k.t > t + 0.9), b = q ? q.a[0][1] : 4; let y = b + (Math.random() < 0.5 ? -1 : 1) * rand(1.5, 2.6); if (y < YA - 0.3 || y > YB + 0.3) y = clamp(2 * b - y, YA - 0.3, YB + 0.3); T.ga = { t: -0.95, s: Math.random() < 0.5 ? 1 : -1, y, x: 99, da: [0, 0] }; T.ga.x = T.ga.s * (HX + 1.9); sfx.loro?.(); for (const e of E) e.esq = Math.random() < [0.35, 0.6, 0.85][lv(de(e.ti, 0)?.p || {})] ? 1 : 0; } }
    else { const g = T.ga; g.t += dt; if (g.t > 0) g.x -= g.s * 3.9 * dt; if (Math.abs(g.x) > HX + 2.6 && g.t > 0.5) { T.ga = null; T.gt = rand(3.6, 6); } }
    for (const e of E) {
      bots(e, t, dt); const f = de(e.ti, 0), h = de(e.ti, 1); e.gi = Math.max(0, e.gi - dt); e.inv = Math.max(0, e.inv - dt); e.f = f?.h && e.gi <= 0 ? 1 : 0; if (e.f && !e.fa) { hiss(0.3, 0.05, 'bandpass', 420, 0, 900); e.fs = 0.25; } e.fa = e.f; if (e.f) { e.fs -= dt; if (e.fs <= 0) { e.fs = 0.25; hiss(0.32, 0.03, 'bandpass', 620); } }
      const vy = e.gi > 0 ? -2.5 : e.f ? 2.75 : -2.15, vx = e.gi > 0 ? 0 : clamp(h?.ix || 0, -1, 1) * 3.3; e.vy = lerp(e.vy, vy, 1 - Math.exp(-dt * (e.f ? 2.5 : 2))); e.vx = lerp(e.vx, vx, 1 - Math.exp(-dt * 3.1)); e.x += (e.vx + T.vi) * dt; e.y += e.vy * dt; if (Math.abs(e.x) > HX + 0.35) { e.x = Math.sign(e.x) * (HX + 0.35); e.vx *= -0.2; } if (e.y < YA - 0.4) { e.y = YA - 0.4; e.vy = Math.max(0.5, -e.vy * 0.35); } if (e.y > YB + 0.45) { e.y = YB + 0.45; e.vy = Math.min(0, e.vy); }
      const g = T.ga; if (g && g.t > 0 && e.inv <= 0 && Math.abs(g.x - e.x) < 1.15 && (Math.abs(g.y - e.y - 0.55) < 1.15 || Math.abs(g.y - e.y + 0.9) < 0.6)) { e.gi = 1.05; e.inv = 2.6; e.vx = -g.s * 2.2; g.da[e.ti] = 1; sfx.boing?.(); sfx.lose?.(); splat(CX[e.ti] + g.x, g.y, 0.6, '#ffffff', 14, 1.5); let3.pon('¡Gaviota!', CX[e.ti] + e.x, clamp(e.y + 2, 2, 7.2), 1.4, '#ff8fa4', 1); J.envia?.(true); }
      while (L[e.ip] && L[e.ip].t <= t) { const q = L[e.ip++]; let w = -1; q.a.forEach((a, k) => { if (Math.hypot(e.x - a[0], e.y - a[1]) < TOL[a[2]]) w = k; }); q.r[e.ti] = w < 0 ? -1 : w + 1; if (w >= 0) { const o = q.a[w][2], x = CX[e.ti] + q.a[w][0], y = q.a[w][1]; e.n += o ? 3 : 1; if (o) { e.o++; sfx.sparkle?.(); sfx.coin?.(); } else sfx.good(); let3.pon(o ? '+3' : '+1', x, clamp(y + 1.2, 1, 7.3), 1.6, o ? '#ffd23f' : '#7dffb0', o ? 1.7 : 1.3); splat(x, y, 0.6, o ? '#ffd23f' : '#ffffff', o ? 18 : 9, 1.6); for (const r of rig) if (r.ti === e.ti) r.fe = 0.7; } else tone(210, 0.16, 'triangle', 0.09, 0, 150); J.envia?.(true); }
    }
  }
  // ---------- Dibujo ----------
  const M4 = new THREE.Matrix4(), VP = new THREE.Vector3(), VQ = new THREE.Quaternion(), VE = new THREE.Euler(), VS = new THREE.Vector3(), CC = new THREE.Color(), BL = new THREE.Color('#ffffff'), VE1 = new THREE.Color('#7dffb0'), GR = new THREE.Color('#8f9ac0');
  function pinta(dt, t) {
    let3.pinta(dt); const fin = J.E.ph === 'end', go = J.E.go, te = go ? J.E.t() : T.ut; if (go) T.ut = te; T.k = lerp(T.k, fin ? 0.35 : go ? 1 : 0.4, 1 - Math.exp(-dt * 2)); const av = V * T.k * dt; uA.value += av;
    islas.forEach((q, i) => { q.z += av; if (q.z > 16) pon(q, q.z - NI * 19); q.g.position.set(q.x, YM, q.z); uI.value[i].set(q.x, q.z, q.r * 0.97); }); nubs.forEach((q, i) => { q.z += av * 1.05; if (q.z > 13) { q.z -= NN * 7; pn(q); } VP.set(q.x + T.vi * 0.5, q.y, q.z); VS.setScalar(q.s); M4.compose(VP, VQ.identity(), VS); nub.setMatrixAt(i, M4); }); nub.instanceMatrix.needsUpdate = true; lej.forEach((q, i) => { q.g.position.y = q.y + Math.sin(t * 0.6 + i * 2) * 0.4; });
    rach.forEach((m, i) => { m.position.x += T.vi * dt * (5 + (i % 4)); if (Math.abs(m.position.x) > 11) { m.position.x = -Math.sign(T.vi || 1) * 11; m.position.y = rand(0, 8.4); } m.material.opacity = clamp(Math.abs(T.vi) - 0.25, 0, 1) * 0.6; m.visible = m.material.opacity > 0.02; });
    // Aros que vienen de frente
    const nA = [0, 0]; for (const q of L) { const d = q.t - te; if (d > 4.6 || d < -0.45 || (!go && !fin)) continue; for (const ti of [0, 1]) for (const [k, a] of q.a.entries()) { const o = a[2]; if (nA[o] >= NA) continue; const ok = q.r[ti] === k + 1, u = d < 0 ? -d / 0.45 : 0, z = d < 0 ? (ok ? 0 : -d * V) : -d * V; VP.set(CX[ti] + a[0], a[1], z); VS.setScalar(d < 0 ? (ok ? 1 + Math.sin(u * Math.PI) * 0.3 : 1) * Math.max(0.01, 1 - u * u) : clamp((4.6 - d) * 2.4, 0.01, 1)); M4.compose(VP, VQ.setFromEuler(VE.set(0, 0, t * (o ? 0.9 : 0.35))), VS); aroM[o].setMatrixAt(nA[o], M4); aroM[o].setColorAt(nA[o], CC.copy(d >= 0 ? BL : ok ? (o ? BL : VE1) : GR)); nA[o]++; } }
    aroM.forEach((m, o) => { for (let i = nA[o]; i < NA; i++) { M4.makeScale(0.0001, 0.0001, 0.0001).setPosition(0, -60, 0); m.setMatrixAt(i, M4); } m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; });
    E.forEach((e, ti) => {
      const s = glob[ti], gana = fin && rig.some((r) => r.ti === ti && r.gana), x = CX[ti] + e.x, y = e.y + Math.sin(t * 1.7 + ti * 2) * 0.06 + (gana ? Math.abs(Math.sin(t * 4)) * 0.35 : 0); s.g.position.set(x, y, 0); s.g.rotation.set(0, e.gi > 0 ? (e.gi / 1.05) * Math.PI * 4 : 0, -(e.vx + T.vi * 0.7) * 0.055 + (e.gi > 0 ? Math.sin(t * 18) * 0.16 : 0)); s.som.position.set(x, YM + 0.06, 0.6);
      e.fu = lerp(e.fu, e.f || (gana && Math.sin(t * 6) > 0) ? 1 : 0, 1 - Math.exp(-dt * 16)); const fl = 0.22 + e.fu * (0.95 + Math.sin(t * 47) * 0.14); s.fue.scale.set(0.6 + e.fu * 0.6, fl, 0.6 + e.fu * 0.6); s.luz.material.opacity = 0.06 + e.fu * 0.42; const ix = de(ti, 1)?.ix || 0; s.asp.rotation.z -= dt * (3 + Math.abs(ix) * 30) * (ix < 0 ? -1 : 1); s.hel.rotation.y = lerp(s.hel.rotation.y, -ix * 0.75, 1 - Math.exp(-dt * 9));
      // Por dónde va a pasar el siguiente aro: un círculo quieto y otro que se va cerrando
      const q = go ? L[e.ip] : null, u = q ? q.t - te : 9; s.pre.forEach((p, k) => { const a = q?.a[k], v = !!a && u < 3.4; p.a.visible = p.d.visible = v; p.c.visible = v && u < 1.7; if (!v) return; const de0 = Math.hypot(e.x - a[0], e.y - a[1]) < TOL[a[2]], R = RA[a[2]], ap = clamp((3.4 - u) * 3, 0, 1); for (const m of [p.a, p.d]) { m.position.set(CX[ti] + a[0], a[1], 0); m.scale.setScalar(R * (0.7 + 0.3 * ap)); } p.a.material.opacity = 0.85 * ap; p.d.material.opacity = (de0 ? 0.3 : 0.1) * ap; const c = de0 ? '#5dffa0' : k ? '#ffd23f' : '#ffffff'; if (p.co !== c) { p.co = c; for (const m of [p.a, p.d, p.c]) m.material.color.set(c); } p.c.position.set(CX[ti] + a[0], a[1], 0.01); p.c.scale.setScalar(R * (1 + Math.max(0, u) * 0.75)); p.c.material.opacity = 0.75 * clamp((1.7 - u) * 2, 0, 1); });
      const g = T.ga, o = gav[ti]; o.g.visible = !!g && go; if (o.g.visible) { const w = Math.sin(t * 17) * 0.75, ca = g.da[ti] ? clamp((g.t || 0) * 0.2, 0, 1) : 0; o.g.position.set(CX[ti] + g.x + (g.t < 0 ? g.s * 0.3 * Math.sin(t * 20) : 0), g.y + Math.sin(t * 5) * 0.12 - ca, 0.35); o.g.rotation.y = g.s > 0 ? Math.PI : 0; o.al[0].rotation.x = w; o.al[1].rotation.x = -w; }
    });
    for (const r of rig) {
      const u = r.u, e = E[r.ti], z = r.rol ? 0.36 : -0.36, s = glob[r.ti].g; r.xx = r.xx === undefined ? z : lerp(r.xx, z, 1 - Math.exp(-dt * 5)); r.fe = Math.max(0, (r.fe || 0) - dt); r.star.visible = e.gi > 0; if (r.star.visible) r.star.rotation.y = t * 6; const fe = r.gana || (r.fe > 0 && !fin); animateAnimal(r.a, t + r.i, 0, fe ? 2 : e.gi > 0 ? -1 : 0, 0); r.a.position.set(r.xx, -1.62 + (fe ? Math.abs(Math.sin(t * 9 + r.i)) * 0.1 : 0) + Math.min(1, Math.abs(r.xx - z)) * 0.3, r.pu ? 0.02 : -0.02); r.a.rotation.y = giro(r.a.rotation.y, fin || fe ? 0 : r.rol ? 0.15 : -0.15, dt * 7);
      if (!fe && e.gi <= 0) { if (r.rol) { const g = clamp(r.ix, -1, 1); u.arms[0].rotation.set(-1 + g * 0.5, 0, 0.25); u.arms[1].rotation.set(-1 - g * 0.5, 0, -0.25); } else { u.arms[0].rotation.set(e.f ? -2.9 : -1.7, 0, 0.15); u.arms[1].rotation.set(e.f ? -2.9 : -1.7, 0, -0.15); } }
      r.tag.position.set(s.position.x + (r.rol ? 0.82 : -0.82), s.position.y - 2.08 - (r.rol ? 0.3 : 0), 0.7);
    }
  }
  return partido(stage, info, J);
}

// ---------- Mando: el fuego (un botón gigante) o la hélice (joystick) ----------
export function ctrl(c) {
  const { el, g, mg, mine, lv, send } = c; css();
  if (c.first) { g.k = null; el.innerHTML = '<div class="pqst" id="pqst">¡Mira la pantalla!</div>'; }
  if (!lv) return; const y = (lv.ju || []).find((x) => x[0] === mine.id); if (!y) return; const [, ti, rol] = y, jug = lv.ph === 'go' || lv.ph === 'prac', gi = lv.gi?.[ti];
  if (rol !== g.k) {
    const nue = g.k !== null; g.k = rol; if (nue) vibrate([60, 50, 60]);
    if (rol) mandoCorre(c, 'vu', '', 'Mueve la hélice a los lados');
    else { el.innerHTML = `<div class="pqst" id="pqst"></div><button type="button" class="pqbig" id="pqbt" style="--a:#ffb347;--b:#e2511f">${LLAMA}<span>FUEGO</span><small>Déjalo pulsado para subir</small></button>`; const b = el.querySelector('#pqbt'), di = (h) => send({ g: mg.n, k: 'vf', h }, true); holdBtn(b, () => { b.classList.add('dn'); vibrate(15); di(1); }, () => { b.classList.remove('dn'); di(0); }); }
  }
  if (gi && !g.gi) vibrate(260); g.gi = gi;
  estado(el, lv.ph === 'end' ? 'Mira la pantalla' : gi && jug ? '¡Os ha dado una gaviota!' : rol ? 'Llevas la hélice' : 'Llevas el fuego', gi && jug ? 'mal' : '');
}

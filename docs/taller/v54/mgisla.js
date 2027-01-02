// Piezas comunes de los minijuegos de playa (Coco bomba, Sube el cocotero y Pesca en el muelle):
// arena con orilla y mar, cielo, animales con su sombra y el orden de cada partida (presentación, ensayo, cuenta atrás, juego y podio).
import * as THREE from './vendor/three.module.min.js';
import { bag, turned, paint, skin, noInk, rng, D, AGUA, FIN_AGUA, HORA, LUZ, PAL } from './mg-mates.js';
import { relumbra, domo } from './luz.js';
import { buildAnimal, animateAnimal, flat, mesh, G } from './scene.js';
import { sfx } from './sfx.js';
import { wait, rand, clamp, confetti, stepFx, scoreHud, podium, nameTag, liveSender, practice, nombres, rankBy, teamAvg, setGhost, ghostOpacity, MGDBG } from './mgkit.js';
import { cuenta } from './mgequipo.js';
import { performance, setInterval, clearInterval } from './reloj.js';

export const SOL = LUZ.dia;
export const lisa = (c, o = 1) => noInk(new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: o >= 1 }));
export const disco = new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2); disco.userData.keep = true;

// Contorno de un rectángulo de esquinas redondas (con r = hx = hz es un círculo), separado d hacia fuera
const borde = (hx, hz, r, d, n = 12) => { const P = []; for (let q = 0; q < 4; q++) for (let i = 0; i <= n; i++) { const a = (q + i / n) * Math.PI / 2, c = Math.cos(a), s = Math.sin(a); P.push([(q === 0 || q === 3 ? 1 : -1) * (hx - r) + c * (r + d), (q < 2 ? 1 : -1) * (hz - r) + s * (r + d)]); } return P; };
export const dentro = (x, z, hx, hz, r) => { const a = Math.max(Math.abs(x) - (hx - r), 0), b = Math.max(Math.abs(z) - (hz - r), 0); return Math.hypot(a, b) - r; };   // < 0: dentro

// ---------- Mar plano alrededor de una isla de medio lado hx, hz y esquinas de radio r (el agua del juego, AGUA) ----------
// off = lo que la arena tapa; otras = más islas alrededor, en redondo: [x, z, radio]
export function mar(clock, hx, hz, r, off = 1, otras = []) {
  const n = otras.length, m = noInk(new THREE.ShaderMaterial({
    uniforms: { ...HORA, uT: clock, uB: { value: new THREE.Vector3(hx, hz, r) }, ...(n ? { uI: { value: otras.map(([x, z, q]) => new THREE.Vector3(x, z, q)) } } : {}) },
    vertexShader: 'varying vec3 vW; void main() { vW = position; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uT; uniform vec3 uB; ${n ? `uniform vec3 uI[${n}]; ` : ''}varying vec3 vW;
${AGUA}void main() { float d = length(max(abs(vW.xz) - (uB.xy - uB.z), 0.0)) - uB.z, e = d; ${n ? `for (int i = 0; i < ${n}; i++) e = min(e, length(vW.xz - uI[i].xy) - uI[i].z); ` : ''}vec3 c = aguaCoco(vW.xz, e - ${off.toFixed(2)}, uT, 22.0, 1.0 - smoothstep(12.0, 40.0, d)); gl_FragColor = vec4(mix(c, uHor, 0.28 * smoothstep(26.0, 66.0, d)), 1.0); ${FIN_AGUA}}` }));
  const x = new THREE.Mesh(new THREE.PlaneGeometry(170, 130).rotateX(-Math.PI / 2), m); x.position.y = -0.42; x.position.z = -18; return x;
}
// ---------- Agua dulce: charcas y arroyos, con la orilla y la corriente de verdad ----------
// aD: metros que hay hasta la orilla; corre: metros por segundo que baja el agua (el largo va en uv.y)
const dulce = (world, clock, P, U, A, I, y, corre) => {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('aD', new THREE.Float32BufferAttribute(A, 1)); g.setIndex(I);
  const m = new THREE.Mesh(g, noInk(new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...HORA, uT: clock }, vertexShader: 'attribute float aD; varying vec3 vW; varying float vD; varying vec2 vU; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vD = aD; vU = uv; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uT; varying vec3 vW; varying float vD; varying vec2 vU;
${AGUA}void main() { vec2 p = ${corre ? `vec2(vU.x, vU.y - uT * ${corre.toFixed(2)})` : 'vW.xz'}; vec3 c = aguaBase(p, clamp(vD * 0.42, 0.0, 0.6), uT, 2.4, 1.0, normalize(cameraPosition - vW)); gl_FragColor = vec4(mix(c, colEspuma(), espuma(p * 1.5, vD * 2.3 + 0.12, uT)), 1.0); ${FIN_AGUA}}` })));
  m.position.y = y; world.add(m); return m;
};
export function charca(world, clock, x, z, rx, rz, y = 0.02) {
  const P = [x, 0, z], U = [x, z], A = [Math.min(rx, rz)], I = [], N = 34;
  for (const k of [0.5, 0.8, 1]) for (let i = 0; i < N; i++) { const g = (i / N) * Math.PI * 2, a = x + Math.cos(g) * rx * k, b = z + Math.sin(g) * rz * k; P.push(a, 0, b); U.push(a, b); A.push((1 - k) * Math.min(rx, rz)); }
  for (let i = 0; i < N; i++) { const j = (i + 1) % N; I.push(0, 1 + j, 1 + i); for (const o of [1, 1 + N]) I.push(o + i, o + j, o + N + i, o + j, o + N + j, o + N + i); }
  return dulce(world, clock, P, U, A, I, y, 0);
}
/** L: por dónde va, de arriba abajo: [x de una orilla, x de la otra, z, y] */
export function arroyo(world, clock, L, corre = 0.9, y = 0.02) {
  const P = [], U = [], A = [], I = []; let s = 0;
  L.forEach(([a, b, z, h = 0], i) => { if (i) s += Math.hypot(z - L[i - 1][2], (a + b - L[i - 1][0] - L[i - 1][1]) / 2); for (let k = 0; k < 5; k++) { const q = k / 4; P.push(a + (b - a) * q, h, z); U.push((q - 0.5) * (b - a), s); A.push(Math.min(q, 1 - q) * (b - a)); if (i && k) { const n = i * 5 + k; I.push(n, n - 1, n - 6, n, n - 6, n - 5); } } });
  return dulce(world, clock, P, U, A, I, y, corre);
}
// ---------- Isla: arena plana de medio lado hx, hz con la orilla que baja al agua ----------
export function isla(world, clock, hx, hz, r, o = {}) {
  const P = [], C = [], I = [], anillos = o.anillos || [[0, 0, '#ffe2a0'], [0.7, -0.05, '#fbd68e'], [1.5, -0.24, '#e9bd76'], [2.3, -0.55, '#c9a46c']], N = borde(hx, hz, r, 0).length, c = new THREE.Color();
  P.push(0, 0, 0); c.set(o.centro || '#ffe2a0'); C.push(c.r, c.g, c.b);
  anillos.forEach(([d, y, col]) => borde(hx, hz, r, d).forEach(([x, z]) => { P.push(x, y, z); c.set(col); C.push(c.r, c.g, c.b); }));
  for (let i = 0; i < N; i++) { const j = (i + 1) % N; I.push(0, 1 + j, 1 + i); for (let k = 0; k < anillos.length - 1; k++) { const a = 1 + k * N + i, b = 1 + k * N + j, d = a + N, e = b + N; I.push(a, b, d, b, e, d); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
  const m = new THREE.Mesh(g, relumbra(noInk(new THREE.MeshBasicMaterial({ vertexColors: true })), LUZ.dia, { llano: true })); m.position.y = -0.02; world.add(m);
  const a = mar(clock, hx, hz, r, 1, o.otras); a.position.z = 0; world.add(a);
  return { arena: m, agua: a };
}
// Nubes de dibujo animado
export function nube(c, x, y, s, col = '#ffffff', som = '#cfe0f8') { for (const [q, k] of [[som, 0.16], [col, 0]]) { c.fillStyle = q; for (const [a, b, r] of [[-1.5, 0.25, 0.75], [-0.6, -0.25, 1.05], [0.5, -0.05, 0.95], [1.4, 0.3, 0.68], [0, 0.35, 1]]) { c.beginPath(); c.arc(x + a * s, y + (b + k) * s, r * s, 0, 7); c.fill(); } } }
export function cielo(world, cols, z = -60, y = 14, fn) {
  void cols; void z; void y; void fn; const m = domo(); world.add(m); return m;   // el cielo de la hora que sea (luz.js)
}
// Textura de arena con motas, ondas del viento y alguna concha
export function pintaArena(c, w, h, base = '#ffe0a0', seed = 3) {
  c.fillStyle = base; c.fillRect(0, 0, w, h); const R = rng(seed);
  c.lineWidth = Math.max(2, w / 380); c.strokeStyle = 'rgba(214,160,86,.28)';
  for (let i = 0; i < 26; i++) { const x = R() * w, y = R() * h, l = w * (0.05 + R() * 0.09); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l / 2, y - l * 0.16, x + l, y); c.stroke(); }
  for (let i = 0; i < 900; i++) { c.fillStyle = i % 3 ? 'rgba(206,150,78,.35)' : 'rgba(255,250,225,.7)'; const s = 1 + R() * w / 420; c.fillRect(R() * w, R() * h, s, s); }
}
// Cosas sueltas de playa para el saco de piezas
const ROCA = new THREE.DodecahedronGeometry(1, 0), CASQ = new THREE.SphereGeometry(1, 9, 4, 0, Math.PI * 2, 0, Math.PI / 2);
ROCA.userData.keep = CASQ.userData.keep = true;
export const cosas = (B) => ({
  roca: (x, z, s = 1, col = PAL.roca, y = 0) => { B.add(ROCA, col, [x, y + 0.27 * s, z], [0.82 * s, 0.62 * s, 0.76 * s], [0, x * 3, 0], { jit: 0.1, low: PAL.rocaBaja }).add(ROCA, col, [x + 0.66 * s, y + 0.1 * s, z + 0.28 * s], 0.4 * s, [0, z, 0], { jit: 0.1, low: PAL.rocaBaja }).add(CASQ, PAL.musgo, [x - 0.04 * s, y + 0.66 * s, z], [0.56 * s, 0.2 * s, 0.52 * s], [0, x, 0], { low: '#3f8f3a' }); },
  estrella: (x, z, s = 0.3, col = '#ff7f6a', y = 0.05) => { for (let i = 0; i < 5; i++) { const a = i * 1.257 + x; B.add(D.cone, col, [x + Math.cos(a) * s * 0.5, y, z + Math.sin(a) * s * 0.5], [s * 0.3, s * 1.1, s * 0.16], [0, -a, -Math.PI / 2]); } B.add(D.dot, '#ffb199', [x, y + 0.04, z], s * 0.26); },
  concha: (x, z, s = 0.22, col = '#ffd9e6') => { B.add(D.ball, col, [x, 0.06, z], [s, s * 0.45, s * 0.8], [0, x * 5, 0], { low: '#e59ab8' }); },
  coco: (x, y, z, s = 0.3) => { B.add(D.ball, '#8a5a34', [x, y, z], s, null, { low: '#5a3820' }); },
  sombrilla: (x, z, a, b, y = 0) => { B.add(D.pole, '#ffffff', [x, y + 1.2, z], [0.06, 2.4, 0.06], [0, 0, 0.1]); for (let i = 0; i < 8; i++) B.add(new THREE.SphereGeometry(1.35, 3, 5, (i / 8) * Math.PI * 2, Math.PI / 4, 0, 1.05), i % 2 ? a : b, [x - 0.12, y + 1.2, z], [1, 0.95, 1], [0, 0, 0.1]); },
  toalla: (x, z, a, col, col2) => { for (let i = -2; i <= 2; i++) B.add(D.box, i % 2 ? col : col2, [x + Math.cos(a) * i * 0.42, 0.03, z - Math.sin(a) * i * 0.42], [0.42, 0.05, 1.15], [0, a, 0]); },
  flotador: (x, y, z, s = 0.6, col = '#ff5f6e') => { for (let i = 0; i < 8; i++) B.add(new THREE.TorusGeometry(1, 0.34, 9, 4, Math.PI / 4), i % 2 ? '#ffffff' : col, [x, y, z], s, [Math.PI / 2, 0, (i * Math.PI) / 4]); },
});

// ---------- Animales de la partida ----------
export function figuras(stage, info, grp, k = 0.78, sin = false) {
  const shM = lisa('#3a2a20', 0.3), estr = flat('#ffd23f');
  return info.pl.map((p, i) => {
    const a = buildAnimal(p), sh = new THREE.Mesh(disco, shM), tag = nameTag(p.nm, info.teams[info.team.get(p.id)]?.col || p.co, 0.5), star = new THREE.Group();
    a.scale.setScalar(k); tag.position.y = 2.5; a.add(tag); sh.position.y = 0.03; sh.scale.setScalar(0.46 * k / 0.78); if (sin) sh.visible = false;
    for (let q = 0; q < 3; q++) star.add(mesh(G.sphere, estr, [Math.cos(q * 2.09) * 0.45, 0, Math.sin(q * 2.09) * 0.45], 0.09)); star.position.y = 2.1; star.visible = false; a.add(star);
    grp.add(a, sh);
    return { p, i, a, sh, tag, star, u: a.userData, ti: info.team.get(p.id), x: 0, y: 0, z: 0, vx: 0, vz: 0, ix: 0, iz: 0, jn: null, want: -1, alive: true, run: 0, st: {} };
  });
}
// Las piezas de bag() vienen fijas: las que se mueven solas hay que soltarlas
export const suelta = (m) => { m.traverse((o) => { o.matrixAutoUpdate = true; }); return m; };
export const nivel = (info) => { const lv = [0, 2].includes(info.mg.lv) ? info.mg.lv : 1; return (p) => (!p.bot || p.away ? 1 : lv); };
// Lee el mando «joystick y botón»: r.want es el momento de la última pulsación
export function leeMando(r, mi) { r.ix = clamp(Number(mi.x) || 0, -1, 1); r.iz = clamp(Number(mi.y) || 0, -1, 1); const j = Number(mi.j) || 0; if (r.jn === null) r.jn = j; else if (j !== r.jn) { r.jn = j; r.want = performance.now(); } }
export function parpadea(r, on, t) { setGhost(r.a, on); if (on) ghostOpacity(r.a, 0.35 + 0.3 * Math.abs(Math.sin(t * 9))); }

// ---------- El orden de una partida ----------
// J: { id, world, rig, T (segundos), titulo, sub, ayuda, ya (grito de salida), prepara(), sim(dt, t), pinta(dt, t), marca(): [html por equipo], lider(): [índices],
//      rec(r, s): la marca de cada persona para los récords (s: lo que ha durado), acaba(): true si termina antes, vivo(): lo que se manda a los móviles, valor(id): puntos (a los mismos puntos, el mismo puesto: se reparten el premio), final(rank): { big, sub }, reloj(): texto, cierre(): promesa antes del podio }
export async function partido(stage, info, J) {
  const { mg, pl } = info, clock = J.clock || { value: 0 }, E = J.E = { ph: 'intro', go: false, prac: false, T0: 0, t: () => (E.go ? (performance.now() - E.T0) / 1000 : 0) };
  const live = liveSender(info, J.id, J.ms || 100), envia = (f) => live({ ph: E.ph, left: Math.max(0, Math.ceil(J.T - E.t())), ...J.vivo() }, f); J.envia = envia;
  if (info.espejo) {   // el móvil del malo (mgmalo.js): nadie juega aquí; J.recibe apunta lo que cuenta la tablet y J.sigue lo mueve
    J.envia = () => {}; J.prepara(); stage.frame = (dt, t) => { clock.value = t; J.sigue(Math.min(dt, 0.1), t); J.pinta(dt, t); stepFx(stage, dt); };
    info.espejo.aplica = (lv) => { if (lv.ph !== E.ph) { E.ph = lv.ph; E.prac = lv.ph === 'prac'; E.go = E.prac || lv.ph === 'go'; if (E.go) E.T0 = performance.now(); if (lv.ph === 'count' || E.prac) J.prepara(); } J.recibe(lv); };
    return null;
  }
  info.fuera = () => (J.rig || []).filter((r) => r.alive === false).map((r) => r.p.id); info.figura = (id) => J.rig.find((r) => r.p.id === id);   // al palco (mgpalco.js)
  let hudK = '', beep = 6, fin = 0;
  const hud = () => { const l = E.ph === 'go' ? Math.max(0, Math.ceil(J.T - E.t())) : E.ph === 'end' ? fin : J.T, m = J.marca(), ld = J.lider ? J.lider() : [], rj = E.prac ? 'Ensayo' : J.reloj ? J.reloj() : `${l} s`, k = `${m.join('·')}|${ld}|${rj}`; if (k === hudK) return; hudK = k; scoreHud(stage, info, m, `<div class="sc clock${!E.prac && !J.reloj && E.ph === 'go' && l <= 10 ? ' hurry' : ''}">${rj}</div>`, ld); };
  if (MGDBG.dbg) MGDBG.dbg[J.id] = J;
  stage.frame = (dt, t) => {
    clock.value = t; if (E.go) { for (let q = dt; q > 1e-4; q -= 1 / 60) J.sim(Math.min(q, 1 / 60), E.t()); } J.pinta(dt, t); stepFx(stage, dt); hud();
    if (E.ph === 'go' && !J.reloj) { const l = Math.ceil(J.T - E.t()); if (l < beep && l > 0) { beep = l; sfx.count(); } }
  };
  J.prepara(); hud(); stage.big(J.titulo, 'pop'); stage.sub(J.sub); stage.help(J.ayuda); envia(true); await wait(J.trozos ? 2600 : 3200); if (J.trozos) await nombres(stage, J.trozos());
  if (mg.prac && pl.some((p) => !p.bot) && !MGDBG.noprac && stage.alive) { stage.big(''); stage.sub(''); E.prac = E.go = true; E.T0 = performance.now(); E.ph = 'prac'; envia(true); await practice(stage, info, () => envia()); E.prac = E.go = false; }
  if (!stage.alive) return null;
  J.prepara(); E.ph = 'count'; hudK = ''; stage.sub(''); envia(true); await cuenta(stage, J.ya || '¡YA!'); if (!stage.alive) return null;
  E.go = true; E.T0 = performance.now(); E.ph = 'go'; envia(true); J.sale?.(); const tq = setInterval(() => { clearInterval(tq); if (stage.alive && E.ph === 'go' && !J.cartel) stage.big(''); }, 800);
  const tl = setInterval(() => envia(), J.ms || 100); while (stage.alive && (J.sinT || E.t() < J.T) && !J.acaba?.()) await wait(50); clearInterval(tl); if (!stage.alive) return null;
  const dura = J.sinT ? E.t() : Math.min(J.T, E.t()); fin = Math.max(0, Math.ceil(J.T - E.t())); E.ph = 'end'; E.go = false; envia(true); if (J.cierre) await J.cierre(); if (!stage.alive) return null;
  const vals = teamAvg(info.teams, J.valor), rank = rankBy(vals); if (J.vence) rank.ok = !!J.vence();   // contra el cangrejo gigante: ¿lo han vencido?
  if (MGDBG.dbg) MGDBG.dbg.fin = { id: J.id, vals, rank: rank.slice(), pos: rank.pos, ok: rank.ok };
  if (J.rec) info.marcas(J.rig, (r) => J.rec(r, dura)); info.alFin?.(rank);   // para los récords (marcas.js)
  const f = J.final(rank, vals); stage.big(f.big, f.big.length > 9 ? 'pop' : 'pop go'); stage.sub(f.sub || ''); hud(); if (rank.ok === false) sfx.lose(); else sfx.good();
  for (const r of J.rig) if (rank.ok ?? (r.ti === rank[0] || (rank.pos && rank.pos[rank.indexOf(r.ti)] === 1))) { const q = new THREE.Vector3(); r.a.getWorldPosition(q); q.y += 1.6; confetti(stage, q, 30, 0.8); r.gana = true; }
  await wait(2700); if (!stage.alive) return null;
  if (rank.ok === false) return rank;   // se ha escapado: no hay podio
  stage.big(''); stage.sub(''); J.world.visible = false; J.quita?.(); stage.onResize = null; stage.frame = (dt) => stepFx(stage, dt); await podium(stage, info, rank, new Map(pl.map((p) => [p.id, buildAnimal(p)]))); return rank;
}
// Los eliminados: vuelan en arco hasta el agua (r.x0, r.z0 → r.dx, r.dz; r.agua va de 0 a 1) y se quedan flotando con su flotador
export function flotadores(rig) { rig.forEach((r) => { const f = new THREE.Group(), B = bag(SOL); cosas(B).flotador(0, 0, 0, 0.66, r.p.co); f.add(B.mesh({ ink: 0.003 })); f.position.y = 0.62; f.visible = false; r.a.add(f); r.flo = f; }); }
export function alAgua(r, x, z, y0 = 0) { r.agua = 0.001; r.x0 = r.x; r.z0 = r.z; r.y0 = y0; r.dx = x; r.dz = z; r.flo.visible = false; }
export function nadando(r, t, dt, splat, nivel = -1, alto = 3) {
  const u = r.u, k = r.agua = Math.min(1, r.agua + dt / 1.05), y = k < 1 ? Math.sin(k * Math.PI) * alto + (r.y0 + (nivel - r.y0) * k) : nivel + Math.sin(t * 2.2 + r.i) * 0.08;
  r.a.position.set(r.x0 + (r.dx - r.x0) * k, y, r.z0 + (r.dz - r.z0) * k); if (k >= 1 && !r.flo.visible) { r.flo.visible = true; splat(r.dx, 0, r.dz, '#d8f8ff', 18, 1.1); sfx.splash(); } r.sh.visible = false; r.star.visible = false;
  r.a.rotation.set(k < 1 ? k * 12 : 0, k < 1 ? r.a.rotation.y : r.a.rotation.y * 0.94, k < 1 ? 0 : Math.sin(t * 1.7 + r.i) * 0.1); u.arms[0].rotation.set(0, 0, -2.3 - Math.sin(t * 6) * 0.3); u.arms[1].rotation.set(0, 0, 2.3 + Math.sin(t * 6 + 1) * 0.3);
}
// Letrero que sale de un sitio y sube («+3», «¡Pillado!»…)
export function letreros(stage, world) {
  let l = [];
  return { pon: (txt, x, y, z, col = '#ffffff', s = 1) => { const m = nameTag(txt, col, 0.62 * s); m.position.set(x, y, z); world.add(m); l.push({ m, t: 0 }); return m; }, pinta: (dt) => { l = l.filter((c) => { c.t += dt; c.m.position.y += dt * 0.9; c.m.material.opacity = clamp(2.6 - c.t * 2, 0, 1); if (c.t > 1.3) { stage.free(c.m); return false; } return true; }); } };
}
// Barritas de recarga sobre las cabezas: salen al gastar un movimiento, se van llenando y, al llenarse, dan un destello verde. pon(cuál, x, y, z, lleno de 0 a 1, se ve, dt)
export function barritas(stage, world, n, w = 1.25, h = 0.2) {
  const tira = (a, b) => { const s = new THREE.Shape(), r = b / 2; s.absarc(a - r, 0, r, -Math.PI / 2, Math.PI / 2); s.absarc(r, 0, r, Math.PI / 2, Math.PI * 1.5); return new THREE.ShapeGeometry(s, 8); };
  const mat = (col) => { const m = lisa(col, 1); m.userData.luz = 1; m.depthTest = m.depthWrite = false; m.transparent = true; return m; }, gF = tira(w + 0.14, h + 0.14), gD = tira(w, h), tin = mat('#1d1b3a'), hue = mat('#5b5880');
  const L = Array.from({ length: n }, () => { const g = new THREE.Group(), mk = (geo, m, x, z, o) => { const q = new THREE.Mesh(geo, m); q.position.set(x, 0, z); q.renderOrder = o; q.frustumCulled = false; g.add(q); return q; }; mk(gF, tin, -w / 2 - 0.07, 0, 20); mk(gD, hue, -w / 2, 0.001, 21); const m = mat('#ffd23f'), d = mk(gD, m, -w / 2, 0.002, 22); g.visible = false; world.add(g); return { g, d, m, on: false, fin: 0 }; });
  return { pon(i, x, y, z, k, ve, dt) {
    const b = L[i]; if (!b) return; if (!ve) { b.g.visible = b.on = false; b.fin = 0; return; }
    if (k < 1) { if (!b.on) { b.on = true; b.m.color.set('#ffd23f'); } b.fin = 0.34; } else if (b.on) { b.on = false; b.m.color.set('#5cf08f'); } else b.fin = Math.max(0, b.fin - dt);
    b.g.visible = b.on || b.fin > 0; if (!b.g.visible) return; const p = b.on ? 1 : 1 + 0.35 * Math.sin((1 - b.fin / 0.34) * Math.PI);
    b.d.scale.x = Math.max(0.02, clamp(k, 0, 1)); b.g.scale.setScalar(p); b.g.position.set(x, y, z); b.g.quaternion.copy(stage.camera.quaternion);
  } };
}
// Cámara que encuadra la arena en tablet tumbada, cuadrada o de pie
export function camara(stage, w, alto, z, mira, min = 1, max = 1.9) { stage.onResize = (asp) => { const k = clamp(w / asp, min, Math.max(max, 3.75)); stage.setCam(new THREE.Vector3(0, alto * k, z * k), new THREE.Vector3(...mira)); }; stage.onResize((stage.w || innerWidth) / (stage.h || innerHeight)); }
export { animateAnimal, turned, rand };

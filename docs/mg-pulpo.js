// El pulpo del muelle (uno contra tres): los náufragos aguantan en una balsa y el que va solo maneja los tentáculos de un pulpo
// gigante. En el móvil tiene la balsa vista desde arriba: elige un ataque, apoya el dedo, arrastra para apuntar (se ve dónde caerá)
// y suelta para lanzar. Cada ataque gasta energía, que se recupera, y avisa en la balsa antes de llegar.
//   · Golpe: aturde y rompe las tablas (al segundo golpe queda un agujero). Hay cuatro agujeros como mucho: con el quinto vuelve el primero.
//   · Barrido: se desliza el dedo y un tentáculo cruza la balsa en esa dirección; solo vale saltar.
//   · Tinta: mancha grande que resbala mucho; tres a la vez como mucho.
//   · Ola: se elige hacia qué lado empuja; arrastra a todo el que no corra hacia el contrario.
// A los 45 segundos ganan los náufragos si queda alguno. Versión sorpresa «Mala mar» (mg.vr = 1): la balsa no para de balancearse.
import { TINTA } from './luz.js';
import * as THREE from './vendor/three.module.min.js';
import { bag, cbox, turned, tube, lump, glows, beams, motes, crowd, FUR, paint, skin, noInk, rng, D, SUELO, gulls, puff, AGUA, LUZ } from './mg-mates.js';
import { buildAnimal, animateAnimal, toon, flat, mesh, G, fuse } from './scene.js';
import { sfx, hiss } from './sfx.js';
import { vista, encuadra, hacia, sigue } from './mgmalo.js';
import { esc, wait, rand, clamp, lerp, ease, confetti, stepFx, scoreHud, podium, nameTag, liveSender, vibrate, practice, relXY, MGDBG } from './mgkit.js';
import { css, splats, trot, giro, cuenta, aviso, separa, mandoCorre, estado, fichas } from './mgequipo.js';
import { performance, setTimeout, setInterval, clearInterval } from './reloj.js';

const TIME = 45, NX = 4, NZ = 4, TS = 2.25, BX = (NX * TS) / 2, BZ = (NZ * TS) / 2, OZ = -BZ - 4.3;   // la balsa: 4 × 4 trozos
const RUN = 4.5, GRAV = 21, JUMP = 7.4, REGEN = 22, CD = 0.35, AG = 4, MANCHAS = 3, IR = 1.85, ITV = 13;   // agujeros y manchas como mucho, radio y duración de la tinta
const EMPUJE = 4.35, OLA = 2.1, BV = 6.6;                                                                    // ola: velocidad con la que arrastra y segundos; velocidad del barrido
const ATK = [{ nm: 'Golpe', e: 17, at: 0, T: 1.15 }, { nm: 'Barrido', e: 30, at: 6, T: 1.4 }, { nm: 'Tinta', e: 18, at: 11, T: 1.05 }, { nm: 'Ola', e: 44, at: 17, T: 1.5 }];
const INK = 'stroke="#1d1b3a" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"';
const ICON = [
  `<svg viewBox="0 0 64 64"><path d="M46 4c10 10 2 20-6 24s-8 10-6 16l-12-2c-3-12 4-19 12-24s6-10 2-13z" fill="#ff6fae" ${INK}/><path d="M12 52l8-6M32 60V50M52 52l-8-6" ${INK} fill="none"/><circle cx="37" cy="17" r="2.6" fill="#ffe1ee"/><circle cx="29" cy="29" r="2.8" fill="#ffe1ee"/></svg>`,
  `<svg viewBox="0 0 64 64"><path d="M8 20c14-8 30-4 38 6s4 20-4 20-9-8-4-10c-4-10-16-12-30-6z" fill="#ff6fae" ${INK}/><path d="M10 48h30M40 48l-7-6M40 48l-7 6" ${INK} fill="none"/></svg>`,
  `<svg viewBox="0 0 64 64"><path d="M32 6c4 12 20 18 20 34a20 18 0 0 1-40 0C12 24 28 18 32 6z" fill="#5b4bb0" ${INK}/><ellipse cx="25" cy="38" rx="4" ry="7" fill="#a99bff"/></svg>`,
  `<svg viewBox="0 0 64 64"><path d="M4 50c4-26 20-40 38-36 14 3 16 18 6 20-6 1-9-4-7-8-10 0-12 16 19 24z" fill="#3fbdf0" ${INK}/><path d="M6 56h52" ${INK}/></svg>`,
];

// ---------- Mar con olas de verdad: la malla sube y baja, hace espuma alrededor de la balsa y del pulpo, y la Ola es un lomo que la cruza ----------
function mar(clock) {
  const g = new THREE.PlaneGeometry(2, 1, 130, 74).rotateX(-Math.PI / 2), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const u = P.getX(i), v = 0.5 - P.getZ(i); P.setXYZ(i, 22 * u + 66 * u * u * u, 0, 15 - 30 * v - 50 * v * v * v); }
  const c = (x) => ({ value: new THREE.Color(x) }), U = { uT: clock, uW: { value: new THREE.Vector4(0, 0, 1, 0) }, cA: c('#3fd0cf'), cB: c('#2a8fcb'), cC: c('#8b93e6'), cD: c('#14559c'), cG: c('#ffeec2') };
  const m = noInk(new THREE.ShaderMaterial({ uniforms: U,
    vertexShader: `uniform float uT; uniform vec4 uW; varying vec3 vW; varying float vH;
void main() { vec3 p = position; float far = smoothstep(18.0, 60.0, abs(p.z) + abs(p.x) * 0.4);
  float h = 0.15 * sin(p.x * 0.55 + uT * 1.15) + 0.11 * sin(p.z * 0.8 - uT * 1.5 + p.x * 0.25) + 0.07 * sin((p.x + p.z) * 1.35 + uT * 2.2) + 0.05 * sin((p.x - p.z * 1.4) * 2.1 - uT * 2.6);
  float raft = 1.0 - smoothstep(0.0, 1.4, length(max(abs(p.xz) - vec2(${BX.toFixed(2)}, ${BZ.toFixed(2)}), 0.0)));
  float q = (p.x - uW.x) * uW.z, w = exp(-q * q * (q > 0.0 ? 0.42 : 0.16)) * uW.y; p.y = h * (1.0 - 0.85 * far) * (1.0 - 0.6 * raft) + w * mix(2.5, 1.15, raft); vH = h; vW = p;
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform float uT; uniform vec3 cA; uniform vec3 cB; uniform vec3 cC; uniform vec3 cD; uniform vec3 cG; uniform vec4 uW; varying vec3 vW; varying float vH;
${AGUA}float red(vec2 p) { return abs(sin(p.x * 1.5 + 1.2 * sin(p.y * 1.1 + uT * 0.7)) * sin(p.y * 1.8 + 1.3 * sin(p.x * 0.9 - uT * 0.55))); }
void main() { float lq = (vW.x - uW.x) * uW.z, vL = exp(-lq * lq * (lq > 0.0 ? 0.42 : 0.16)) * uW.y; float d = smoothstep(8.0, -58.0, vW.z); float cerca = 1.0 - smoothstep(14.0, 40.0, length(vW.xz)); float orilla = length(max(abs(vW.xz) - vec2(${BX.toFixed(2)}, ${BZ.toFixed(2)}), 0.0)); vec3 c = pow(aguaCoco(vW.xz, orilla + 2.4, uT, 30.0, cerca), vec3(2.2)); c = mix(c, cC, smoothstep(0.35, 1.0, d) * 0.75);
  c = mix(c, cD, 0.42 * smoothstep(0.02, -0.26, vH) * (1.0 - d)); c += vec3(0.05, 0.09, 0.09) * smoothstep(0.1, 0.3, vH); float l = red(vW.xz * 0.8);
  float a = atan(vW.z, vW.x), t1 = 0.16 * sin(a * 9.0 + uT * 1.7) + 0.1 * sin(a * 23.0 - uT * 2.3);
  float d0 = length(max(abs(vW.xz) - vec2(${(BX - 0.1).toFixed(2)}, ${(BZ - 0.3).toFixed(2)}), 0.0)); float db = d0 + t1; float dp = abs(length((vW.xz - vec2(0.0, ${OZ.toFixed(2)})) * vec2(0.86, 1.0)) - 3.0 + t1);
  float es = max(1.0 - smoothstep(0.28, 0.5, db), 1.0 - smoothstep(0.22, 0.42, dp)); es = max(es, 0.65 * (1.0 - smoothstep(0.03, 0.12, abs(db - 0.95 - 0.25 * sin(uT * 1.1))))); float bajo = 1.0 - smoothstep(0.0, 0.05, d0); c = mix(c, mix(cD, vec3(0.05, 0.16, 0.36), 0.55) + vec3(0.12, 0.3, 0.34) * (1.0 - smoothstep(0.0, 0.1, l)), bajo); c = mix(c, vec3(1.0), es * 0.92 * (1.0 - bajo));
  float sol = exp(-pow((vW.x - 17.0 + vW.z * 0.12) / (4.5 + d * 9.0), 2.0)) * smoothstep(-4.0, -34.0, vW.z); c = mix(c, cG, sol * (1.0 - smoothstep(0.05, 0.13, red(vec2(vW.x * 0.45, vW.z * 1.1)))) * 0.9); c = mix(c, cG, sol * 0.32);
  c = mix(c, vec3(0.75, 0.97, 1.0), smoothstep(0.12, 0.8, vL) * 0.5); c = mix(c, vec3(1.0), smoothstep(0.7, 0.86, vL + 0.1 * sin(vW.z * 5.0 + uT * 6.0) + 0.06 * sin(vW.z * 11.0 - uT * 9.0)));
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}` }));
  const x = new THREE.Mesh(g, m); x.position.y = -0.62; x.frustumCulled = false; return { x, U };
}
// ---------- Puerto al atardecer ----------
function harbor(S) {
  const clock = { value: 0 }, hop = { value: 0.25 }, sun = { ...LUZ.tarde, key: [0.45, 0.7, 0.4] }, B = bag(sun), F = bag({ ...sun, k: 0.9 });
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(190, 58), skin(paint(1280, 391, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5f6fdc'); g.addColorStop(0.4, '#c08ff0'); g.addColorStop(0.68, '#ff9fae'); g.addColorStop(0.86, '#ffcf96'); g.addColorStop(1, '#ffe9b4'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (const [q, a] of [[110, 0.22], [78, 0.35], [56, 0.55]]) { c.fillStyle = `rgba(255,248,214,${a})`; c.beginPath(); c.arc(w * 0.66, h * 0.82, q, 0, 7); c.fill(); } c.fillStyle = '#fffbe2'; c.beginPath(); c.arc(w * 0.66, h * 0.82, 46, 0, 7); c.fill();
    for (const [x, y, s] of [[150, 110, 26], [470, 74, 20], [1080, 96, 28], [700, 150, 16], [930, 190, 13], [300, 200, 14]]) puff(c, x, y, s, '#fff1f4', '#e0a9d6', 0.95); c.fillStyle = 'rgba(255,240,225,.5)'; for (let i = 0; i < 9; i++) c.fillRect((i * 173) % w, h * (0.6 + (i % 4) * 0.07), 120 + (i % 3) * 60, 4);
    for (const [col, y, a] of [['#a08ad6', 0.8, 0.13], ['#7d6cc2', 0.88, 0.09]]) { c.fillStyle = col; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 16) c.lineTo(x, h * (y - a * Math.max(0, Math.sin(x * 0.0075 + y * 9)) * (0.7 + 0.3 * Math.sin(x * 0.03)))); c.lineTo(w, h); c.fill(); }
  }), { depthWrite: false })); sky.position.set(0, 16, -66); sky.renderOrder = -5; S.add(sky); const agua = mar(clock); S.add(agua.x);
  // Los dos muelles, con sus pilotes, farolas, barriles, cajas, redes, flotadores y público
  const wood = ['#c2824a', '#b3743c', '#d09356', '#bb7c44'], barr = (x, y, z, c, k = 1) => B.add(turned([[0, 0], [0.42, 0], [0.54, 0.45], [0.42, 0.9], [0, 0.9]], 14), c, [x, y, z], k, null, { low: '#6d3322' }).add(D.ring, '#8f97ad', [x, y + 0.2 * k, z], [0.49 * k, 0.49 * k, 0.4 * k], [Math.PI / 2, 0, 0]).add(D.ring, '#8f97ad', [x, y + 0.7 * k, z], [0.49 * k, 0.49 * k, 0.4 * k], [Math.PI / 2, 0, 0]), caja = (x, y, z, k, a, c = '#e0a45c') => { B.add(cbox(k, k * 0.8, k, 0.04), c, [x, y + k * 0.4, z], 1, [0, a, 0], { low: '#a8703a' }); for (const q of [0.14, 0.66]) B.add(cbox(k * 1.05, 0.09, k * 1.05, 0.02), '#8a5a30', [x, y + k * q, z], 1, [0, a, 0]); };
  for (const s of [-1, 1]) {
    for (let i = 0; i < 15; i++) B.add(cbox(6.4, 0.24, 0.98, 0.05), wood[(i * 3 + (s > 0 ? 1 : 0)) % 4], [s * 11.9, 0.42 + (i % 3) * 0.012, -10 + i * 1.03]).add(D.dot, '#5a3a2a', [s * 8.95, 0.55, -10 + i * 1.03], 0.05).add(D.dot, '#5a3a2a', [s * 14.6, 0.55, -10 + i * 1.03], 0.05);
    B.add(cbox(0.24, 0.3, 15.4, 0.05), '#8a5a34', [s * 8.75, 0.3, -2.8]);
    for (let i = 0; i < 5; i++) { const z = -9.4 + i * 3.3; B.add(D.cyl, '#7a4a2c', [s * 8.72, -0.2, z], [0.25, 2.6, 0.25], null, { low: '#3f5a5a' }).add(D.cyl, '#fff3df', [s * 8.72, 1.12, z], [0.29, 0.12, 0.29]).add(D.ring, '#ffd9a0', [s * 8.72, 0.72, z], [0.3, 0.3, 0.5], [Math.PI / 2, 0, 0]); if (i < 4) B.add(tube([[s * 8.72, 0.95, z], [s * 8.66, 0.62, z + 1.65], [s * 8.72, 0.95, z + 3.3]], 0.05, 10, 5), '#ffe3b0'); if (i % 2) B.add(new THREE.TorusGeometry(0.34, 0.11, 9, 20), '#fff6ea', [s * 8.42, 0.42, z], 1, [0, Math.PI / 2, 0]).add(new THREE.TorusGeometry(0.345, 0.115, 9, 6, 1), '#ff5f6e', [s * 8.42, 0.42, z], 1, [0, Math.PI / 2, 0]).add(new THREE.TorusGeometry(0.345, 0.115, 9, 6, 1), '#ff5f6e', [s * 8.42, 0.42, z], 1, [Math.PI, Math.PI / 2, 0]); }
    barr(s * 9.9, 0.54, -8.6, '#c0562f'); barr(s * 10.9, 0.54, -9.1, '#d9703a'); barr(s * 10.4, 1.44, -8.9, '#c96a3a', 0.85); barr(s * 13.9, 0.54, 2.6, '#3f8cc8'); caja(s * 13.6, 0.54, -0.6, 1.1, 0.3); caja(s * 13.4, 0.54, 0.7, 0.8, -0.2, '#eab56c'); caja(s * 13.6, 1.42, -0.5, 0.75, 0.7, '#f0c078');
    for (let i = 0; i < 6; i++) B.add(D.dot, ['#8fb4d8', '#ff9aa8', '#b9c8e8'][i % 3], [s * 13.4 + (i % 3) * 0.2 - 0.2, 1.24, 0.6 + Math.floor(i / 3) * 0.2], [0.09, 0.08, 0.2]);
    B.add(new THREE.TorusGeometry(0.42, 0.1, 7, 18), '#e8c890', [s * 9.7, 0.62, 2.4], 1, [Math.PI / 2, 0, 0]).add(new THREE.TorusGeometry(0.32, 0.1, 7, 18), '#d9b476', [s * 9.7, 0.78, 2.4], 1, [Math.PI / 2, 0, 0]);
    for (const [z, c] of [[-6.6, '#ffb04a'], [0.8, '#ffd98a']]) B.add(D.pole, '#5a3a4a', [s * 9.5, 2.1, z], [0.08, 3.2, 0.08]).add(cbox(0.9, 0.09, 0.09), '#5a3a4a', [s * 9.15, 3.62, z]).add(turned([[0, -0.36], [0.2, -0.3], [0.3, 0], [0.2, 0.3], [0, 0.36]], 10), c, [s * 8.8, 3.22, z], 1, null, { glow: 1 }).add(D.cone, '#5a3a4a', [s * 8.8, 3.62, z], [0.3, 0.18, 0.3]);
    { const P = []; for (let i = 0; i <= 14; i++) { const u = i / 14, y = 3.66 - Math.sin(u * Math.PI) * 0.7, z = lerp(-6.6, 0.8, u); P.push([s * 9.5, y, z]); if (i % 2) B.add(D.dot, ['#ffd23f', '#ff7a9a', '#7de0ff', '#9af0a0'][(i >> 1) % 4], [s * 9.5, y - 0.13, z], 0.12, null, { glow: 1 }); } B.add(tube(P, 0.022, 24, 4), '#3a2a4a'); }
    // Casitas del puerto, al fondo
    for (let i = 0; i < 5; i++) { const x = s * (17 + i * 5.2), hh = 3 + ((i * 7) % 4) * 0.8, z = -30 - (i % 2) * 4, c = ['#ffb59a', '#ffe0a0', '#a8d8f0', '#ffc0d8', '#c8e8b0'][(i + (s > 0 ? 2 : 0)) % 5]; B.add(cbox(4, hh, 3, 0.08), c, [x, hh / 2 + 0.3, z], 1, null, { low: '#a87a9a' }).add(new THREE.CylinderGeometry(0.1, 2.9, 1.9, 4), ['#c9443c', '#5a6ac0', '#c96a3a'][i % 3], [x, hh + 1.2, z], [1, 1, 0.8], [0, Math.PI / 4, 0]).add(cbox(6, 0.8, 4.4, 0.1), '#8d86b0', [x, 0, z]); for (let k = 0; k < 4; k++) B.add(cbox(0.6, 0.74, 0.1), '#fff0a8', [x - 1 + (k % 2) * 2, hh * (k > 1 ? 0.74 : 0.36) + 0.3, z + 1.5], 1, null, { glow: 1 }); }
  }
  // Faro sobre su islote, con balcón, ventanas, puerta y la luz dando vueltas
  const LX = -12.6, LZ = -16; for (let i = 0; i < 7; i++) B.add(lump(i + 3, 1, 0.3), i % 2 ? '#9c91c4' : '#8579b2', [LX + Math.cos(i * 0.9) * 2.5, -0.1, LZ + Math.sin(i * 0.9) * 2.3], [1.5, 1.1 + (i % 3) * 0.3, 1.4], null, { low: '#4f5a92' }); B.add(new THREE.CylinderGeometry(2.4, 2.8, 0.8, 20), '#b6acd8', [LX, 0.7, LZ]);
  for (let i = 0; i < 7; i++) B.add(new THREE.CylinderGeometry(1.42 - i * 0.1, 1.52 - i * 0.1, 1.24, 24), i % 2 ? '#ff5468' : '#fffaf0', [LX, 1.6 + i * 1.24, LZ], 1, null, { low: i % 2 ? '#d23a5c' : '#e8d6e4' });
  B.add(new THREE.CylinderGeometry(1.25, 1.05, 0.26, 24), '#3a3560', [LX, 9.84, LZ]).add(new THREE.TorusGeometry(1.2, 0.05, 6, 28), '#ffd23f', [LX, 10.5, LZ], 1, [Math.PI / 2, 0, 0]).add(new THREE.CylinderGeometry(0.62, 0.62, 1.1, 16), '#fff6c0', [LX, 10.5, LZ], 1, null, { glow: 1 }).add(new THREE.CylinderGeometry(0.86, 0.86, 0.12, 18), '#3a3560', [LX, 11.1, LZ]).add(new THREE.ConeGeometry(0.95, 0.9, 18), '#ff5468', [LX, 11.6, LZ]).add(D.ball, '#ffd23f', [LX, 12.1, LZ], 0.14).add(cbox(0.8, 1.3, 0.2, 0.08), '#5a3a6a', [LX, 1.75, LZ + 1.5]).add(D.dot, '#ffd23f', [LX + 0.24, 1.7, LZ + 1.62], 0.06);
  for (let i = 0; i < 12; i++) B.add(D.pole, '#ffd23f', [LX + Math.cos(i * 0.524) * 1.2, 10.2, LZ + Math.sin(i * 0.524) * 1.2], [0.03, 0.6, 0.03]); for (const y of [4.1, 6.6, 8.6]) B.add(new THREE.SphereGeometry(0.26, 12, 8), '#fff0a8', [LX, y, LZ + 1.32 - (y - 3) * 0.07], [1, 1.3, 0.4], null, { glow: 1 });
  const faro = new THREE.Group(); faro.position.set(LX, 10.5, LZ); faro.add(beams([[[0, 0, 0], [24, -1.4, 0], 0.4, 2.4, '#fff3c0', 0.16]])); S.add(faro);
  // Barquitas y boyas que cabecean
  const barca = (c, vela) => { const b = bag(sun); b.add(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), c, [0, 0.62, 0], [1.9, 0.95, 0.85], null, { low: '#3f3f6a' }).add(new THREE.TorusGeometry(1, 0.06, 6, 28), '#fff6ea', [0, 0.62, 0], [1.9, 0.85, 1], [Math.PI / 2, 0, 0]).add(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), '#b5783f', [0, 0.52, 0], [1.8, 1, 0.78]); if (vela) b.add(D.pole, '#8a5a3a', [0, 2.2, 0], [0.06, 3.4, 0.06]).add(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(0.1, 0), new THREE.Vector2(1.7, 0.1), new THREE.Vector2(0.1, 2.8)]), { depth: 0.04, bevelEnabled: false }), '#fff6ea', [0, 1, 0]).add(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-0.1, 0), new THREE.Vector2(-1.2, 0.1), new THREE.Vector2(-0.1, 2.2)]), { depth: 0.04, bevelEnabled: false }), vela, [0, 1, 0]); else b.add(cbox(1, 0.8, 0.8, 0.08), '#fff6ea', [-0.5, 1.05, 0]).add(cbox(1.2, 0.12, 1, 0.04), '#ff8a4a', [-0.5, 1.5, 0]).add(cbox(0.5, 0.3, 0.05), '#6ac0f0', [-0.4, 1.1, 0.41]); const m = b.mesh({ ink: 0.0025 }); m.matrixAutoUpdate = true; S.add(m); return m; };
  const boya = (c) => { const b = bag(sun); b.add(new THREE.CylinderGeometry(0.42, 0.56, 0.5, 14), c, [0, 0.1, 0]).add(new THREE.ConeGeometry(0.34, 1, 12), '#fff6ea', [0, 0.8, 0]).add(D.dot, '#ffe06a', [0, 1.4, 0], 0.15, null, { glow: 1 }); const m = b.mesh({ ink: 0.0025 }); m.matrixAutoUpdate = true; S.add(m); return m; };
  const flota = [[barca('#ff6b7a', '#ffd23f'), 9.2, -15.5, 0.5, 1], [barca('#4aa8e0', null), -6.6, -17.5, -0.4, 0.95], [barca('#7ad08a', '#ff9ac0'), 20, -23, 2.6, 1.2], [boya('#ff5468'), 6.9, 3.6, 0, 0.75], [boya('#ffb020'), -7, 3.2, 1, 0.75], [boya('#ff5468'), 5.6, -12.5, 0, 0.8]];
  S.add(B.mesh({ ink: 0.0024 })); S.add(glows([[-8.8, 3.2, -6.4, 3, 3, '#ff9a4a', 0.6], [8.8, 3.2, -6.4, 3, 3, '#ff9a4a', 0.6], [-8.8, 3.2, 1, 3, 3, '#ffd23f', 0.5], [8.8, 3.2, 1, 3, 3, '#ffd23f', 0.5], [LX, 10.5, LZ + 0.8, 7, 7, '#fff0b0', 0.8]]));
  const at = [], R = rng(9); for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, k = i >> 1; at.push([s * (10.4 + (k % 3) * 1.15 + R() * 0.2), 0.56, -7.2 + Math.floor(k / 3) * 1.7 + (k % 3) * 0.4, -s * 1.05, 0.95 + R() * 0.2, FUR[i % FUR.length]]); } for (const m of crowd(clock, hop, at, { sky: '#d6c6f0', gnd: '#7a6a96', k: 0.65, keyCol: '#ffe2b8' })) S.add(m);
  const gl = gulls([[14, 9, -26, 0.22, 0.9], [10, 11, -34, -0.18, 1.1], [18, 8, -30, 0.15, 0.8], [7, 12, -20, 0.2, 0.7]]); S.add(gl); S.add(motes(clock, { n: 40, box: [-10, 10, -0.3, 4, -9, 7], vel: [0.2, 0.25, 0], size: [0.03, 0.07], cols: ['#ffffff', '#ffe9c0'], alpha: 0.6 }));
  return { hop, agua: agua.U, step(t) { clock.value = t; gl.step(t); faro.rotation.y = 0.5 + Math.sin(t * 0.5) * 0.42; flota.forEach(([m, x, z, a, k], i) => { m.scale.setScalar(k); m.position.set(x, -0.55 + Math.sin(t * 1.3 + i * 2) * 0.13, z); m.rotation.set(Math.sin(t * 1.1 + i) * 0.06, a, Math.sin(t * 1.4 + i * 1.7) * 0.09); }); } };
}
// Trozo de balsa: 0 y 1, entero (dos vetas distintas); 2, agrietado
const tileGeo = (kind) => {
  const B = bag({ key: [0.45, 0.7, 0.4], keyCol: '#ffe2b8', sky: '#cfc4f2', gnd: '#7a6a86', k: 0.75, seed: kind + 5 }), n = 4, w = TS / n, R = rng(kind * 13 + 4), bad = kind === 2;
  for (let i = 0; i < n; i++) {
    const x = -TS / 2 + (i + 0.5) * w, c = (bad ? ['#a8703f', '#946036', '#b07a48', '#9a683a'] : kind ? ['#e8b069', '#dba055', '#efbd7a', '#d3924a'] : ['#dba055', '#efbd7a', '#d3924a', '#e4aa62'])[i];
    if (!bad) { B.add(cbox(w - 0.035, 0.28, TS - 0.05, 0.05), c, [x, -0.14 + R() * 0.02, 0], 1, null, { low: '#9a6232' }); for (let k = 0; k < 3; k++) B.add(cbox(0.022, 0.012, 0.3 + R() * 0.6), '#a8703a', [x - 0.12 + k * 0.12, 0.012, (R() - 0.5) * 0.9]); if (R() < 0.6) B.add(new THREE.CylinderGeometry(0.06, 0.06, 0.012, 9), '#8a5a2c', [x + (R() - 0.5) * 0.12, 0.013, (R() - 0.5) * 1.1], [1, 1, 1.4]); }
    else { const q = (i % 2 ? 0.16 : -0.14) + R() * 0.1; B.add(cbox(w - 0.06, 0.24, TS * 0.5 + q - 0.06, 0.05), c, [x, -0.17 - (i % 2) * 0.05, -TS * 0.25 + q / 2], 1, [0.11 + 0.03 * i, 0, 0.03 * (i - 1)], { low: '#6a4224' }).add(cbox(w - 0.06, 0.24, TS * 0.5 - q - 0.08, 0.05), c, [x, -0.18, TS * 0.25 + q / 2], 1, [-0.13, 0.04 * (i - 1.5), 0], { low: '#6a4224' }); for (const g of [-1, 1]) B.add(D.cone, '#e8c088', [x + g * 0.07, -0.06, q + g * 0.03], [0.05, 0.26, 0.04], [g * 1.2, 0, 0]); }
  }
  // Travesaños con clavos y atadura de cuerda
  for (const z of [-0.62, 0.62]) { B.add(cbox(TS - 0.03, 0.09, 0.19, 0.03), bad ? '#c9a878' : '#fff0d0', [0, 0.03 - (bad ? 0.05 : 0), z * (TS / 1.8)], 1, bad ? [0.05, 0.02, z * 0.05] : null); for (let i = 0; i < n; i++) B.add(D.dot, '#6a5a70', [-TS / 2 + (i + 0.5) * w, 0.075 - (bad ? 0.05 : 0), z * (TS / 1.8)], [0.045, 0.025, 0.045]); }
  return B.geo();
};

// ---------- Tentáculos de una pieza: un tubo que se dobla, con su luz, sus manchas y dos filas de ventosas ----------
const SEG = 26, RAD = 12, NT = 9, VEN = 13;
function tentacles(S) {
  const idx = []; for (let k = 0; k < SEG - 1; k++) for (let j = 0; j < RAD; j++) { const a = k * RAD + j, b = k * RAD + ((j + 1) % RAD), c = a + RAD, d = b + RAD; idx.push(a, b, c, b, d, c); }
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true }); mat.userData.outlineParameters = { thickness: 0.0036, color: [0.16, 0.06, 0.2], alpha: 1, visible: true };
  const ms = Array.from({ length: NT }, () => { const g = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'color']) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(SEG * RAD * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.visible = false; S.add(m); return m; });
  const vg = new THREE.TorusGeometry(0.7, 0.34, 6, 12).rotateX(Math.PI / 2), ven = new THREE.InstancedMesh(vg, toon('#ffe3ee', { outline: false }), NT * VEN * 2), dot = new THREE.InstancedMesh(new THREE.SphereGeometry(0.45, 7, 5), flat('#e07aa8', { outline: false }), NT * VEN * 2); ven.frustumCulled = dot.frustumCulled = false; S.add(ven, dot);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), P2 = new THREE.Vector3(), T = new THREE.Vector3(), N = new THREE.Vector3(), Bn = new THREE.Vector3(), V = new THREE.Vector3(), s3 = new THREE.Vector3(), Z = new THREE.Matrix4().makeScale(0, 0, 0), key = new THREE.Vector3(0.45, 0.7, 0.4).normalize();
  const c1 = new THREE.Color('#ff5f9e'), c2 = new THREE.Color('#ffc3da'), c3 = new THREE.Color('#d63c86'), hide = (i) => { ms[i].visible = false; for (let k = 0; k < VEN * 2; k++) { ven.setMatrixAt(i * VEN * 2 + k, Z); dot.setMatrixAt(i * VEN * 2 + k, Z); } }; for (let i = 0; i < NT; i++) hide(i);
  const at = (a, b, c, d, u, o) => { const v = 1 - u, k0 = v * v * v, k1 = 3 * v * v * u, k2 = 3 * v * u * u, k3 = u * u * u; return o.set(a[0] * k0 + b[0] * k1 + c[0] * k2 + d[0] * k3, a[1] * k0 + b[1] * k1 + c[1] * k2 + d[1] * k3, a[2] * k0 + b[2] * k1 + c[2] * k2 + d[2] * k3); };
  return {
    hide,
    // Curva de cuatro puntos; r0 y r1: grosor en la base y en la punta; f: hacia dónde miran las ventosas
    pose(i, a, b, c, d, r0 = 0.55, r1 = 0.16, f = [0, -1, 0]) {
      const m = ms[i], p = m.geometry.attributes.position.array, n = m.geometry.attributes.normal.array, co = m.geometry.attributes.color.array; m.visible = true; let o = 0;
      for (let k = 0; k < SEG; k++) {
        const u = k / (SEG - 1), r = (lerp(r0, r1, Math.pow(u, 0.85)) * (u > 0.9 ? Math.sqrt(Math.max(0, 1 - Math.pow((u - 0.9) / 0.1, 2))) : 1) + 0.004) * (1 + 0.05 * Math.sin(k * 1.9)); at(a, b, c, d, u, P); at(a, b, c, d, Math.min(1, u + 0.02), T); at(a, b, c, d, Math.max(0, u - 0.02), P2); T.sub(P2).normalize();
        N.set(f[0], f[1], f[2]).addScaledVector(T, -(f[0] * T.x + f[1] * T.y + f[2] * T.z)); if (N.lengthSq() < 0.001) N.set(1, 0, 0); N.normalize(); Bn.crossVectors(T, N); const st = 0.9 + 0.1 * Math.sin(k * 1.35);
        for (let j = 0; j < RAD; j++, o += 3) { const h = (j / RAD) * Math.PI * 2, ch = Math.cos(h), sh = Math.sin(h); V.set(N.x * ch + Bn.x * sh, N.y * ch + Bn.y * sh, N.z * ch + Bn.z * sh); p[o] = P.x + V.x * r; p[o + 1] = P.y + V.y * r; p[o + 2] = P.z + V.z * r; n[o] = V.x; n[o + 1] = V.y; n[o + 2] = V.z; const q = ch > 0.45 ? c2 : ch < -0.6 && k % 4 < 2 ? c3 : c1, l = (0.6 + 0.2 * V.y + 0.42 * Math.max(0, V.dot(key))) * (ch > 0.45 ? 1 : st); co[o] = Math.min(1, q.r * l * 1.06); co[o + 1] = q.g * l; co[o + 2] = q.b * l * 1.03; }
        if (k > 0 && k <= VEN * 2 && k % 2) { const z = i * VEN * 2 + (k - 1); for (const q of [-1, 1]) { P2.copy(N).multiplyScalar(0.86).addScaledVector(Bn, q * 0.5).normalize(); Q.setFromUnitVectors(UP, P2); V.copy(P).addScaledVector(P2, r * 0.98); const e = z + (q > 0 ? 1 : 0); ven.setMatrixAt(e, M.compose(V, Q, s3.setScalar(r * 0.36))); dot.setMatrixAt(e, M.compose(V, Q, s3.setScalar(r * 0.3))); } }
      }
      for (const q of ['position', 'normal', 'color']) m.geometry.attributes[q].needsUpdate = true;
    },
    flush() { ven.instanceMatrix.needsUpdate = dot.instanceMatrix.needsUpdate = true; },
  };
}
// Flechas que corren por la balsa hacia donde va a ir el barrido o la ola
const chev = () => paint(256, 256, (c) => { c.clearRect(0, 0, 256, 256); c.beginPath(); for (const [i, [x, y]] of [[128, 44], [196, 122], [152, 122], [152, 208], [104, 208], [104, 122], [60, 122]].entries()) c[i ? 'lineTo' : 'moveTo'](x, y); c.closePath(); c.lineJoin = 'round'; c.strokeStyle = 'rgba(40,16,60,.85)'; c.lineWidth = 26; c.stroke(); c.fillStyle = c.strokeStyle = '#ffffff'; c.lineWidth = 8; c.stroke(); c.fill(); });

export async function play(stage, info) {
  css();
  const { pl, teams, mg } = info, S = stage.scene, SWAY = mg.vr === 1, ESP = info.espejo, bossId = mg.tm[0][0], lv = [0, 2].includes(mg.lv) ? mg.lv : 1, lvOf = (p) => (!p.bot || p.away ? 1 : lv);
  S.background = new THREE.Color('#8f86e0');
  for (const l of S.children) if (l.isDirectionalLight) l.color.set('#ffe2bd'); else if (l.isHemisphereLight) { l.color.set('#f6ecff'); l.groundColor.set('#7f8fc0'); }
  const world = new THREE.Group(); S.add(world);
  const set = harbor(world), splat = splats(stage), warn = aviso(stage), ten = tentacles(world);
  // ---------- Pulpo, con quien lo maneja subido en la cabeza ----------
  const octo = new THREE.Group(), OK = 0.84; world.add(octo);
  { // Cuerpo de una pieza con la piel pintada: brillo arriba, panza oscura, manchas con aro y pecas
    const g = new THREE.SphereGeometry(1, 44, 30), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), q = y < 0 ? 1 + 0.28 * y * y : 1 - 0.05 * y, b = 1 + 0.022 * Math.sin(x * 6 + y * 5) * Math.cos(z * 7); P.setXYZ(i, x * 2.85 * q * b, 1.75 + y * (y > 0 ? 2.75 : 2.1) * b, z * 2.45 * q * b - Math.max(0, y) * 0.35); } g.computeVertexNormals();
    const m = skin(paint(1024, 512, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#ffb3d0'); q.addColorStop(0.22, '#ff86b6'); q.addColorStop(0.55, '#ff5f9e'); q.addColorStop(0.8, '#d63c86'); q.addColorStop(1, '#8f2a78'); c.fillStyle = q; c.fillRect(0, 0, w, h); const k = c.createLinearGradient(0, 0, w, 0); k.addColorStop(0, 'rgba(90,20,110,.4)'); k.addColorStop(0.16, 'rgba(90,20,110,0)'); k.addColorStop(0.33, 'rgba(255,240,220,.22)'); k.addColorStop(0.5, 'rgba(90,20,110,.05)'); k.addColorStop(0.75, 'rgba(90,20,110,.5)'); k.addColorStop(1, 'rgba(90,20,110,.4)'); c.fillStyle = k; c.fillRect(0, 0, w, h);
      const R = rng(14); for (let i = 0; i < 54; i++) { const x = R() * w, y = h * (0.05 + R() * 0.6), z = 7 + R() * 20, sx = 1 / Math.max(0.35, Math.sin((y / h) * Math.PI)); if (Math.abs(x - w * 0.25) < 150 && y > h * 0.36) continue; c.fillStyle = 'rgba(200,45,120,.55)'; c.beginPath(); c.ellipse(x, y, z * sx, z, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,196,218,.9)'; c.beginPath(); c.ellipse(x, y, z * 0.66 * sx, z * 0.66, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,120,170,.8)'; c.beginPath(); c.ellipse(x, y, z * 0.3 * sx, z * 0.3, 0, 0, 7); c.fill(); } for (let i = 0; i < 260; i++) { c.fillStyle = i % 2 ? 'rgba(255,220,232,.5)' : 'rgba(180,40,110,.35)'; c.beginPath(); c.arc(R() * w, R() * h * 0.85, 1.5 + R() * 3, 0, 7); c.fill(); }
      c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(w * 0.31, h * 0.17, 60, 20, 0.25, 0, 7); c.fill(); c.beginPath(); c.ellipse(w * 0.37, h * 0.26, 14, 9, 0.25, 0, 7); c.fill(); })); m.userData.outlineParameters = { thickness: 0.0042, color: [0.16, 0.06, 0.2], alpha: 1, visible: true }; octo.add(new THREE.Mesh(g, m));
    // Faldón de patas, mofletes y sifón
    const B = bag({ key: [0.45, 0.7, 0.4], keyCol: '#ffe2b8', sky: '#dccaf2', gnd: '#a05a90', k: 0.75 }); for (let i = 0; i < 9; i++) { const a = -0.35 + (i / 8) * (Math.PI + 0.7), x = Math.cos(a), z = Math.sin(a) * 0.82; B.add(tube([[x * 2, 0.7, z * 2], [x * 2.9, 0.1, z * 2.9], [x * 3.7, -0.35, z * 3.7], [x * 4.3, -1.3, z * 4.2]], 0.62, 16, 10), '#ff5f9e', [0, 0, 0], 1, null, { low: '#b02f7c' }); } B.add(D.ball, '#ffa0c4', [-1.9, 0.95, 1.95], [0.46, 0.27, 0.18]).add(D.ball, '#ffa0c4', [1.9, 0.95, 1.95], [0.46, 0.27, 0.18]).add(new THREE.CylinderGeometry(0.42, 0.3, 0.8, 14), '#ff7fb2', [2.7, 1.5, 0.5], 1, [0, 0, -1.1], { low: '#c23580' }).add(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 14), '#8a1f5a', [3.03, 1.67, 0.5], 1, [0, 0, -1.1]); octo.add(B.mesh({ ink: 0.0038 }));
  }
  const eyes = [-1, 1].map((s) => {
    const g = new THREE.Group(), pu = new THREE.Group(); g.add(mesh(G.sphere, toon('#ffffff'), [0, 0, 0], [0.7, 0.78, 0.52]), pu); pu.add(mesh(G.sphere, flat('#ffb820', { outline: false }), [0, 0, 0.42], [0.4, 0.44, 0.13]), mesh(G.sphere, flat('#1d1b3a', { outline: false }), [0, 0, 0.5], [0.3, 0.2, 0.1]), mesh(G.sphere, flat('#ffffff', { outline: false }), [-0.13, 0.15, 0.57], [0.1, 0.1, 0.04]));
    const lid = mesh(G.half, toon('#ff6fa8'), [0, 0, 0], [0.76, 0.86, 0.6]), ceja = mesh(G.sphere, toon('#c23580'), [0, 0.74, 0.32], [0.66, 0.17, 0.22], [0, 0, s * 0.36]); g.add(lid, ceja); g.position.set(s * 1.0, 1.85, 2.1); octo.add(g); return { g, pu, lid, ceja, s };
  });
  const mouth = new THREE.Group(); mouth.add(mesh(G.sphere, toon('#8a1f5a'), [0, 0, 0], [0.62, 0.34, 0.2]), mesh(G.sphere, flat('#ff8fb4', { outline: false }), [0, -0.13, 0.12], [0.34, 0.14, 0.1])); for (const q of [-1, 1]) mouth.add(mesh(G.cone, toon('#ffffff'), [q * 0.26, 0.15, 0.16], [0.1, 0.24, 0.06], [Math.PI, 0, 0])); mouth.position.set(0, 0.72, 2.5); octo.add(mouth);
  const bossP = pl.find((p) => p.id === bossId), boss = buildAnimal({ ...bossP, h: 'no' });
  { const h = new THREE.Group(), n = toon('#2b2d62'); h.add(mesh(G.sphere, n, [0, 0.12, 0], [0.42, 0.24, 0.36]), mesh(G.sphere, n, [0, 0.1, 0.02], [0.66, 0.12, 0.3]), mesh(G.sphere, toon('#ffffff'), [0, 0.18, 0.32], [0.12, 0.12, 0.06]), mesh(G.sphere, toon('#ffd23f'), [0, 0.02, 0.05], [0.68, 0.05, 0.32])); h.position.set(0, 0.46, 0); h.rotation.x = -0.1; fuse(h); boss.userData.head.add(h); }
  boss.position.set(0, 4.2, 0.35); boss.scale.setScalar(1.12); octo.add(boss); const bTag = nameTag(bossP.nm, '#ffd23f', 0.62); bTag.position.set(1.5, 1.1, 0); boss.add(bTag);
  // ---------- Balsa ----------
  const raft = new THREE.Group(); world.add(raft); const GEO = [tileGeo(0), tileGeo(1), tileGeo(2)], tm = new THREE.MeshBasicMaterial({ vertexColors: true }); tm.userData.outlineParameters = { thickness: 0.0032, color: TINTA, alpha: 1, visible: true };
  const tiles = []; for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const ve = (i + j) % 2, m = new THREE.Mesh(GEO[ve], tm); m.rotation.y = ve ? 0 : Math.PI; m.position.set(-BX + (i + 0.5) * TS, 0, -BZ + (j + 0.5) * TS); raft.add(m); tiles.push({ i, j, x: m.position.x, z: m.position.z, hp: 2, m, ve, y: 0, sh: 0 }); }
  { // Barriles flotando en las esquinas y banderín del náufrago
    const B = bag({ key: [0.45, 0.7, 0.4], keyCol: '#ffe2b8', sky: '#cfc4f2', gnd: '#5f7a9a', k: 0.75 }); for (const x of [-1, 1]) for (const z of [-1, 1]) { B.add(D.cyl, '#d9583f', [x * (BX + 0.22), -0.34, z * (BZ - 0.75)], [0.42, 1.25, 0.42], [Math.PI / 2, 0, 0], { low: '#8a3030' }); for (const q of [-0.4, 0.4]) B.add(D.ring, '#ffe3b0', [x * (BX + 0.22), -0.34, z * (BZ - 0.75) + q], [0.44, 0.44, 0.6]); } raft.add(B.mesh({ ink: 0.0028 })); }
  // Tablas sueltas que se quedan flotando un rato
  const tablon = new THREE.InstancedMesh(new THREE.BoxGeometry(0.34, 0.12, 1.1), toon('#c98a4c'), 18), flot = []; tablon.frustumCulled = false; world.add(tablon); { const Z = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < 18; i++) tablon.setMatrixAt(i, Z); }
  const tileAt = (x, z) => { const i = Math.floor((x + BX) / TS), j = Math.floor((z + BZ) / TS); return i < 0 || j < 0 || i >= NX || j >= NZ ? null : tiles[j * NX + i]; }, solid = (x, z) => { const t = tileAt(x, z); return !!t && t.hp > 0; };
  // Un pie de margen: solo se cae quien tiene el centro claramente fuera
  const holds = (x, z) => solid(x, z) || solid(x - 0.2, z) || solid(x + 0.2, z) || solid(x, z - 0.2) || solid(x, z + 0.2);
  // ---------- Náufragos ----------
  const shM = noInk(new THREE.MeshBasicMaterial({ color: '#1d1b3a', transparent: true, opacity: 0.32, depthWrite: false })), discG = new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2);
  const rig = mg.tm[1].map((id, i, l) => {
    const p = pl.find((q) => q.id === id), a = buildAnimal(p), tag = nameTag(p.nm, p.co, 0.5), sh = new THREE.Mesh(discG, shM); a.scale.setScalar(0.78); tag.position.y = 2.45; a.add(tag); raft.add(a, sh);
    const star = new THREE.Group(); for (let k = 0; k < 3; k++) star.add(mesh(G.sphere, flat('#ffd23f'), [Math.cos(k * 2.09) * 0.42, 0, Math.sin(k * 2.09) * 0.42], 0.085)); star.position.y = 2.05; star.visible = false; a.add(star);
    const ring = mesh(new THREE.TorusGeometry(0.62, 0.2, 10, 24).rotateX(Math.PI / 2), toon(i % 2 ? '#ffd23f' : '#ff5f6e'), [0, 0.55, 0]); ring.visible = false; a.add(ring);
    return { p, i, a, sh, star, ring, x0: (i - (l.length - 1) / 2) * 2.5, x: 0, y: 0, z: 0, vx: 0, vz: 0, vy: 0, kx: 0, kz: 0, ix: 0, iz: 0, jn: null, want: -1, stun: 0, inv: 0, ink: 0, alive: true, run: 0, fall: null, seen: new Map(), wd: { x: 0, z: 0 }, nt: 0 };
  });
  const byPid = new Map(rig.map((r) => [r.p.id, r])), place = (r) => { Object.assign(r, { x: r.x0, y: 0, z: 0.5, vx: 0, vz: 0, vy: 0, kx: 0, kz: 0, stun: 0, inv: 1, ink: 0, alive: true, fall: null }); r.a.rotation.set(0, 0, 0); r.ring.visible = false; r.sh.visible = true; };
  stage.onResize = (asp) => { const k = clamp(1.4 / asp, 1, 1.72); stage.setCam(new THREE.Vector3(0, 13 * k, 15.6 * k), new THREE.Vector3(0, 1.25, -2.9)); }; stage.onResize((stage.w || innerWidth) / (stage.h || innerHeight));
  // ---------- Estado ----------
  let phase = 'intro', prac = false, T0 = 0, go = false, atk = [], inks = [], hudK = '', beep = 9, endL = 0, tilt = 0, tiltG = 0, look = null, mad = 0, blink = 2, huecos = [];
  const C = { en: 45, cd: 0, seq: null, next: 1.4, save: 34, hits: 0, bot: () => bossP.bot }, tNow = () => (go ? (performance.now() - T0) / 1000 : 0), aliveN = () => rig.filter((r) => r.alive).length, unl = () => (prac || MGDBG.dbg?.todo ? 4 : ATK.filter((f) => tNow() >= f.at).length);
  const live = liveSender(info, 'pu', 100), rd = Math.round, sendLive = (force) => live({ ph: phase, left: Math.max(0, Math.ceil(TIME - tNow())), en: rd(C.en), un: unl(), ti: tiles.map((t) => t.hp).join(''), ru: rig.map((r) => [r.p.id, rd((r.x / BX) * 100), rd((r.z / BZ) * 100), r.alive ? 1 : 0, r.stun > 0 ? 1 : r.ink > 0 ? 2 : 0, rd(r.y * 20)]), tt: rd(tNow() * 10), at: atk.filter((a) => a.t < a.T).map((a) => [a.n, a.k, rd((a.x / BX) * 100), rd((a.z / BZ) * 100), a.k === 1 ? rd(a.dx * 100) : a.s, a.k === 1 ? rd(a.dz * 100) : 0, rd(a.t * 100)]), ho: huecos.length, vu: huecos.length >= AG ? huecos[0].i + huecos[0].j * NX : -1, wn: atk.some((a) => a.k === 1 && a.t < a.T + 1.2) ? 1 : (atk.find((a) => a.k === 3)?.s || 0) * 2 }, force);
  const drawHud = () => { const left = phase === 'go' ? Math.max(0, Math.ceil(TIME - tNow())) : phase === 'end' ? endL : TIME, n = aliveN(), key = `${left}|${n}|${phase}|${prac}`; if (key === hudK) return; hudK = key; scoreHud(stage, info, ['<span class="pqen"><i></i></span>', `<span class="pips">${rig.map((r) => `<i class="${r.alive ? 'on' : ''}"></i>`).join('')}</span>`], `<div class="sc clock${!prac && phase === 'go' && left <= 10 ? ' hurry' : ''}">${prac ? 'Ensayo' : `${left} s`}</div>`); };
  if (MGDBG.dbg && !ESP) MGDBG.dbg.pulpo = { sum: () => `${aliveN() ? 'N' : 'P'}${aliveN()}/${rd((performance.now() - T0) / 1000)}s t${tiles.filter((t) => !t.hp).length}`, rig, C, tiles, atk: () => atk, phase: () => phase, now: tNow, attack };
  info.input = (pid, mi) => {
    if (!mi) return;
    if (pid === bossId) { if (mi.k !== 'pp' || C.bot()) return; const s = Number(mi.s) || 0; if (C.seq !== null && s <= C.seq) return; C.seq = s; attack(Math.floor(clamp(Number(mi.f) || 0, 0, 3)), clamp(Number(mi.x) || 0, -1, 1) * BX, clamp(Number(mi.z) || 0, -1, 1) * BZ, [clamp(Number(mi.dx) || 0, -1, 1), clamp(Number(mi.dz) || 0, -1, 1)]); return; }
    const r = byPid.get(pid); if (!r || r.p.bot || mi.k !== 'pn') return; r.ix = clamp(Number(mi.x) || 0, -1, 1); r.iz = clamp(Number(mi.y) || 0, -1, 1); const j = Number(mi.j) || 0; if (r.jn === null) r.jn = j; else if (j !== r.jn) { r.jn = j; r.want = performance.now(); }
  };
  info.fuera = () => rig.filter((r) => !r.alive).map((r) => r.p.id); info.figura = (id) => byPid.get(id);   // al palco
  info.onSeat = (pid) => { const r = byPid.get(pid); if (r) { r.ix = r.iz = 0; r.jn = null; } else C.seq = null; };
  // Avisos en la balsa: diana que se va llenando, sombra de la mancha y flechas que corren hacia donde va el ataque
  const lisa = (c, o) => noInk(new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false })), aroG = new THREE.RingGeometry(0.9, 1, 44).rotateX(-Math.PI / 2), marcoG = (() => { const q = new THREE.Shape(), h = new THREE.Path(), a = TS / 2; q.moveTo(-a, -a); q.lineTo(a, -a); q.lineTo(a, a); q.lineTo(-a, a); h.moveTo(-a + 0.12, -a + 0.12); h.lineTo(-a + 0.12, a - 0.12); h.lineTo(a - 0.12, a - 0.12); h.lineTo(a - 0.12, -a + 0.12); q.holes.push(h); return new THREE.ShapeGeometry(q).rotateX(-Math.PI / 2); })();
  const diana = [0, 1, 2, 3, 4].map(() => { const g = new THREE.Group(), so = new THREE.Mesh(discG, lisa('#3a0f3a', 0.4)), re = new THREE.Mesh(discG, lisa('#ff2f5a', 0.42)), ar = new THREE.Mesh(aroG, lisa('#ffffff', 0.95)), ma = new THREE.Mesh(marcoG, lisa('#ff2f5a', 0.9)); re.position.y = 0.01; ar.position.y = 0.02; g.position.y = 0.09; g.add(so, re, ar); g.visible = ma.visible = false; raft.add(g, ma); return { g, so, re, ar, ma, a: null }; });
  const guiaG = SUELO(NX * TS, NZ * TS), guias = [0, 1, 2].map(() => { const t = chev(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); t.center.set(0.5, 0.5); const m = new THREE.Mesh(guiaG, noInk(new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0, depthWrite: false }))), f = new THREE.Mesh(guiaG, lisa('#ff2f5a', 0)); m.position.y = 0.1; f.position.y = 0.085; m.visible = f.visible = false; raft.add(f, m); return { m, f, t, a: null }; });
  const guia = (a, dx, dz, col) => { const q = guias.find((o) => !o.a); if (!q) return; q.a = a; a.gu = q; q.t.rotation = Math.atan2(-dx, -dz); q.dx = dx; q.dz = dz; q.m.visible = q.f.visible = true; q.f.material.color.set(col); q.o = 0; };
  const pon = (a, x, z, rad, col, marco) => { const q = diana.find((o) => !o.a); if (!q) return; q.a = a; a.di = q; q.g.position.set(x, 0.09, z); q.rad = rad; q.re.material.color.set(col); q.ma.material.color.set(col); q.g.visible = true; const t = marco && tileAt(x, z); q.ma.visible = !!t; if (t) q.ma.position.set(t.x, 0.095, t.z); };
  // Ondas de choque y salpicaduras en corro
  const ondas = []; const onda = (x, z, col, rad = 2.6, dur = 0.45) => { const m = new THREE.Mesh(aroG, lisa(col, 0.9)); m.position.set(x, 0.12, z); raft.add(m); ondas.push({ m, t: 0, rad, dur }); }, corro = (x, z, col, n, k = 1) => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; splat(x + Math.cos(a) * k, 0.1, z + Math.sin(a) * k, col, 2, 0.8); } };
  const inkT = paint(256, 256, (c) => { const g = c.createRadialGradient(100, 96, 10, 128, 128, 126); g.addColorStop(0, '#6a4fd0'); g.addColorStop(0.45, '#3a2a8a'); g.addColorStop(1, '#1f1650'); c.fillStyle = g; const R = rng(6); c.beginPath(); for (let i = 0; i <= 60; i++) { const a = (i / 60) * Math.PI * 2, q = 104 + 12 * Math.sin(a * 5) + 9 * Math.sin(a * 3 + 1) + (i % 7 === 0 ? 8 : 0); c[i ? 'lineTo' : 'moveTo'](128 + Math.cos(a) * q, 128 + Math.sin(a) * q); } c.fill(); for (let i = 0; i < 12; i++) { const a = R() * 6.3, q = 112 + R() * 10; c.beginPath(); c.arc(128 + Math.cos(a) * q, 128 + Math.sin(a) * q, 3 + R() * 6, 0, 7); c.fill(); } c.strokeStyle = 'rgba(190,170,255,.55)'; c.lineWidth = 6; c.lineCap = 'round'; for (const [x, y, q, a, b] of [[128, 128, 78, 3.6, 4.7], [128, 128, 56, 3.8, 4.4], [150, 156, 26, 0.3, 1.4]]) { c.beginPath(); c.arc(x, y, q, a, b); c.stroke(); } c.fillStyle = 'rgba(255,255,255,.75)'; for (const [x, y, q] of [[84, 78, 9], [104, 64, 5], [172, 150, 5], [146, 182, 4]]) { c.beginPath(); c.ellipse(x, y, q * 1.5, q, -0.5, 0, 7); c.fill(); } });
  const inkM = noInk(new THREE.MeshBasicMaterial({ map: inkT, transparent: true, depthWrite: false })), inkG = SUELO(2.36, 2.36), OCHO = [[1, 0], [0.707, 0.707], [0, 1], [-0.707, 0.707], [-1, 0], [-0.707, -0.707], [0, -1], [0.707, -0.707]];
  // Un ataque: 0 golpe en (x, z), 1 barrido hacia d, 2 tinta en (x, z), 3 ola que empuja hacia el lado de x
  let na = 0;
  function attack(k, x, z, d) {
    if (!ESP && (!go || C.cd > 0 || k >= unl() || C.en < ATK[k].e || (k === 3 && atk.some((a) => a.k === 3)) || (k === 1 && atk.filter((a) => a.k === 1).length > 1))) return false;
    const used = new Set(atk.map((a) => a.id)); let id = 4; while (used.has(id) && id < NT) id++; if (id >= NT && k < 2) return false;
    C.en -= ATK[k].e; C.cd = CD; look = [x, z]; mad = 0.9; const a = { n: na = (na + 1) % 1000, k, t: 0, T: ATK[k].T, id: k < 2 ? id : -1, x: clamp(x, -BX + 0.4, BX - 0.4), z: clamp(z, -BZ + 0.4, BZ - 0.4), s: x < 0 ? -1 : 1, hit: new Set() };
    if (k === 0) {
      const e = [[BX - Math.abs(a.x), 'x'], [BZ + a.z + 0.4, 'z']].sort((p, q) => p[0] - q[0])[0][1]; a.b = e === 'x' ? [Math.sign(a.x || 1) * (BX + 2), -1.6, a.z - 0.6] : [a.x + (a.x < 0 ? -0.9 : 0.9), -1.6, -BZ - 1.8]; pon(a, a.x, a.z, 1.35, '#ff2f5a', true); sfx.kwhoosh(); splat(a.b[0], -0.3, a.b[2], '#e6fbff', 10); onda(a.b[0], a.b[2], '#e6fbff', 1.6, 0.6);
    } else if (k === 1) {
      const q = d && Math.hypot(d[0], d[1]) > 0.2 ? Math.round(Math.atan2(d[1], d[0]) / (Math.PI / 4)) : a.s < 0 ? 0 : 4; [a.dx, a.dz] = OCHO[((q % 8) + 8) % 8]; a.R = Math.abs(a.dx) * BX + Math.abs(a.dz) * BZ; const nx = -a.dz, nz = a.dx, g = Math.abs(nz) > 0.1 ? -Math.sign(nz) : Math.random() < 0.5 ? 1 : -1; a.nx = nx * g; a.nz = nz * g; a.L = Math.abs(nx) * BX + Math.abs(nz) * BZ; a.px = -a.R - 0.9; guia(a, a.dx, a.dz, '#ff2f5a'); warn('¡BARRIDO! ¡Salta!'); sfx.alert();
    } else if (k === 2) { a.m = mesh(G.sphere, toon('#4b3aa0'), [0, 1.2, OZ + 2.6], 0.5); world.add(a.m); pon(a, a.x, a.z, IR, '#5a3ad0', false); sfx.kthrow(); } else { guia(a, a.s, 0, '#2f7fff'); warn(a.s > 0 ? '◀ ¡OLA! ¡Corre a la izquierda!' : '¡OLA! ¡Corre a la derecha! ▶'); sfx.gust(); hiss(1.6, 0.12, 'lowpass', 300, 0, 900); }
    atk.push(a); if (k) sendLive(true); return a;
  }
  const suelta = (a) => { if (a.di) { a.di.g.visible = a.di.ma.visible = false; a.di.a = null; a.di = null; } if (a.gu) { a.gu.m.visible = a.gu.f.visible = false; a.gu.a = null; a.gu = null; } };
  const end = (a) => { a.done = true; a.gone = true; suelta(a); if (a.id >= 0) ten.hide(a.id); if (a.m) { a.m.removeFromParent(); a.m = null; } };
  const shake = { v: 0 };
  const entera = (t) => { t.hp = 2; t.sink = undefined; t.sube = 0; t.m.geometry = GEO[t.ve]; t.m.visible = true; t.m.rotation.x = 0; };
  // Cuatro agujeros como mucho: al abrirse otro, vuelve a flote el más antiguo
  function crack(x, z) {
    const t = tileAt(x, z); if (!t || t.hp <= 0) return; t.hp--; t.sh = 0.4; t.sube = undefined; splat(t.x, 0.2, t.z, '#e0a35a', t.hp ? 9 : 18); if (t.hp) t.m.geometry = GEO[2]; else { t.sink = 0; sfx.crash(); onda(t.x, t.z, '#e6fbff', 2, 0.7); for (let i = 0; i < 3; i++) flot.push({ x: t.x + rand(-0.5, 0.5), z: t.z + rand(-0.5, 0.5), a: rand(0, 3), w: rand(-1, 1), t: 0, o: rand(0, 6) }); while (flot.length > 18) flot.shift(); if (ESP) return; huecos.push(t); if (huecos.length > AG) { const v = huecos.shift(); entera(v); splat(v.x, 0, v.z, '#c8f4ff', 14); onda(v.x, v.z, '#9affc0', 1.8, 0.7); sfx.pop(); } } sendLive(true);
  }
  function bump(r, kx, kz, stun) { if (ESP || r.inv > 0 || !r.alive) return false; r.kx = kx; r.kz = kz; r.stun = stun; r.inv = stun + 0.6; if (r.y <= 0) r.vy = 3; sfx.kbonk(); C.hits++; return true; }
  function out(r) { r.alive = false; r.fall = { t: 0, vy: 1.5, done: false }; set.hop.value = 1; r.sh.visible = false; r.stun = 0; sfx.fall(); if (prac) return; if (aliveN()) { stage.big(`¡${r.p.nm} al agua!`, 'pop'); setTimeout(() => { if (stage.alive && phase === 'go') stage.big(''); }, 1100); } drawHud(); sendLive(true); }
  // ---------- Bots ----------
  function risk(r, x, z, u, L) { // cuánto peligro hay en (x, z) dentro de u segundos
    let v = 0; if (!solid(x, z)) return 60; for (const [a, b] of [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) if (!solid(x + a, z + b)) v += 5;
    for (const a of atk) { if (a.done || !r.seen.get(a)?.ok || a.t < r.seen.get(a).lag) continue; if (a.k === 0) { const d = Math.hypot(x - a.x, z - a.z), left = a.T - a.t; if (d < 1.6 && left > u - 0.45 && left < 0.95) v += 26 * (1.65 - d); } if (a.k === 2 && Math.hypot(x - a.x, z - a.z) < 2) v += 6; if (a.k === 3) v += Math.max(-2, x * a.s) * 3.2; }
    for (const k of inks) if (Math.hypot(x - k.x, z - k.z) < IR) v += 5; const w = tileAt(x, z); if (w && w.hp < 2) v += 1.2; if (tiltG) v += Math.max(0, x * Math.sign(tiltG)) * 1.6; return v + Math.hypot(x, z * 1.2) * [0.2, 0.35, 0.5][L];
  }
  function botRun(r, t, dt) {
    const L = lvOf(r.p); for (const a of atk) if (!r.seen.has(a)) r.seen.set(a, { ok: Math.random() > [0.3, 0.17, 0.08][L], lag: rand(0.25, 0.6) + [0.3, 0.12, 0][L], jo: Math.random() > [0.36, 0.2, 0.1][L], je: rand(-1, 1) * [0.12, 0.07, 0.03][L] });
    r.nt -= dt; if (r.nt <= 0) { r.nt = rand(0.08, 0.16); let best = null; for (let i = -1; i < 12; i++) { const a = (i / 12) * Math.PI * 2, dx = i < 0 ? 0 : Math.cos(a), dz = i < 0 ? 0 : Math.sin(a), sp = RUN * 0.85; let v = risk(r, clamp(r.x + dx * sp * 0.22, -BX - 1, BX + 1), r.z + dz * sp * 0.22, 0.22, L) * 0.8 + risk(r, r.x + dx * sp * 0.5, r.z + dz * sp * 0.5, 0.5, L); v += rand(0, 1.6) + (i < 0 ? 0.2 : 0) + (rig.some((o) => o !== r && o.alive && Math.hypot(o.x - r.x - dx, o.z - r.z - dz) < 1) ? 2.5 : 0); let jp = 0;
        if (i >= 0 && v > 30 && r.y <= 0) { const x = r.x + dx * RUN * 0.66, z = r.z + dz * RUN * 0.66, q = risk(r, x, z, 0.7, L) * 1.5 + 9; if (q < v) { v = q; jp = 1; } } if (!best || v < best.v) best = { v, dx, dz, jp }; }
      r.wd = { x: best.dx, z: best.dz }; if (best.jp && Math.random() < [0.6, 0.85, 0.95][L]) r.want = performance.now(); }
    r.ix = r.wd.x; r.iz = r.wd.z; const ol = atk.find((a) => a.k === 3 && a.t > a.T - 0.1); if (ol && r.seen.get(ol)?.ok && ol.t > ol.T + r.seen.get(ol).lag * 0.6) { r.ix = -ol.s; r.iz *= 0.35; if (!holds(r.x + r.ix * 0.6, r.z)) { r.ix = 0; if (r.x * ol.s < -BX + 1.4) r.ix = -ol.s * 0.5; } }
    for (const a of atk) if (a.k === 1 && a.t > a.T && !a.done && !r.seen.get(a).jp) { const s = r.seen.get(a), tt = (r.x * a.dx + r.z * a.dz - a.px) / BV; if (tt > 0 && tt < 0.24 + s.je && r.y <= 0) { s.jp = 1; if (s.jo) r.want = performance.now(); } }
  }
  function botBoss(t, dt) {
    C.next -= dt; const al = rig.filter((r) => r.alive); if (C.next > 0 || !al.length || C.en < C.save) return;
    const L = lvOf(bossP), n = unl(), opt = [0, 1, 2, 3].filter((i) => i < n && C.en >= ATK[i].e), w = [2.4, 1.1, 0.6, 1.4]; let q = Math.random() * opt.reduce((a, i) => a + w[i], 0), k = opt[0]; for (const i of opt) { q -= w[i]; if (q <= 0) { k = i; break; } }
    const r = al[Math.floor(Math.random() * al.length)], e = [1.4, 0.75, 0.4][L], mx = al.reduce((a, b) => a + b.x, 0) / al.length;
    const x = k === 3 ? mx || 1 : r.x + r.vx * [0, 0.3, 0.5][L] + rand(-e, e), z = r.z + r.vz * [0, 0.3, 0.5][L] + rand(-e, e), d = OCHO[Math.floor(Math.random() * 8)];
    if (!info.dedo) attack(k, x, z, d); else {   // en la explicación, primero se ve el dedo (elige el ataque y arrastra) y luego sale
      const v = k === 1 ? [[-d[0] * 1.6, -d[1] * 1.6], [d[0] * 1.6, d[1] * 1.6]] : k === 3 ? [[Math.sign(x) * 2.6, 0], [Math.sign(x) * 2.6, 0]] : [[x * 0.5, z * 0.5], [x, z]];
      info.dedo.sigue(bossId, [['toca', `[data-f="${k}"]`, 170], ['mapa', '#pqm', v[0], v[1], 420]]); setTimeout(() => { if (go) attack(k, x, z, d); }, 760);
    } C.next = rand(0.3, 1) * [1.5, 1, 0.75][L]; C.save = Math.random() < 0.3 ? rand(45, 80) : rand(17, 40);
  }
  // ---------- Física ----------
  function sim(dt) {
    const t = tNow(); if (go && !ESP) { C.en = Math.min(100, C.en + REGEN * (prac ? 1.6 : rig.length < 3 ? 0.82 : 1) * dt); if (C.bot()) botBoss(t, dt); } C.cd = Math.max(0, C.cd - dt); tiltG = 0;
    for (const a of atk) {
      a.t += dt;
      if (a.k === 0) { if (!a.done && a.t >= a.T) { a.done = true; shake.v = 0.4; suelta(a); onda(a.x, a.z, '#fff2c0', 2.7); corro(a.x, a.z, '#ffe0a8', 8, 0.5); sfx.punch(); hiss(0.2, 0.12, 'lowpass', 500); if (!ESP) crack(a.x, a.z); for (const r of rig) { const d = Math.hypot(r.x - a.x, r.z - a.z); if (r.alive && d < 1.35 && r.y < 1.1) bump(r, ((r.x - a.x) / (d || 1)) * 5.4, ((r.z - a.z) / (d || 1)) * 5.4, 0.75); } } if (a.t > a.T + 0.75) end(a); } else if (a.k === 1) {
        if (a.t > a.T) {
          a.px = -a.R - 0.9 + BV * (a.t - a.T); a.gt = (a.gt || 0) - dt; if (a.gt <= 0) { a.gt = 0.05; const q = rand(-a.L, a.L); splat(a.dx * a.px + a.nx * q, 0.15, a.dz * a.px + a.nz * q, '#d8f8ff', 2, 0.8); } if (!a.off) { a.off = 1; sfx.kwhoosh(); hiss(0.9, 0.12, 'bandpass', 700, 0, 1600); }
          for (const r of rig) if (r.alive && !a.hit.has(r) && Math.abs(r.x * a.dx + r.z * a.dz - a.px) < 0.55 && r.y < 0.55) { a.hit.add(r); bump(r, a.dx * 9.5, a.dz * 9.5, 0.55); }
          if (a.t > a.T + 0.7 && !a.of2) { a.of2 = 1; if (!atk.some((o) => o !== a && (o.k === 1 || o.k === 3) && o.t < o.T)) warn(''); } if (a.px > a.R + 1.2) end(a);
        }
      } else if (a.k === 2) {
        const u = Math.min(1, a.t / a.T); a.m.position.set(lerp(0, a.x, u), lerp(1.2, 0.1, u) + Math.sin(u * Math.PI) * 4.6, lerp(OZ + 2.6, a.z, u)); a.m.scale.setScalar(0.5 + 0.06 * Math.sin(a.t * 26)); a.gt = (a.gt || 0) - dt; if (a.gt <= 0) { a.gt = 0.05; splat(a.m.position.x, a.m.position.y, a.m.position.z, '#4b3aa0', 1, 0.8); }
        if (u >= 1) { for (let i = 0; i < 2; i++) splat(a.x, 0.3, a.z, i ? '#7a64e0' : '#3a2a8a', 13, 1.1); corro(a.x, a.z, '#4b3aa0', 10, 1.1); onda(a.x, a.z, '#8a74ff', 2.8, 0.5); sfx.ksplat(); const m = new THREE.Mesh(inkG, inkM); m.position.set(a.x, 0.065 + (inks.length % 4) * 0.006, a.z); m.rotation.y = rand(0, 6); raft.add(m); inks.push({ x: a.x, z: a.z, t: 0, m }); const viv = inks.filter((k) => k.t < ITV - 0.6); if (viv.length > MANCHAS) viv[0].t = ITV - 0.6; end(a); }
      } else { const u = a.t - a.T; if (u > 0) { tiltG = a.s * clamp(u / 0.12, 0, 1) * clamp((OLA - u) / 0.25, 0, 1); a.gt = (a.gt || 0) - dt; const wx = set.agua.uW.value.x; if (a.gt <= 0) { a.gt = 0.03; splat(wx + a.s * 0.4, 0.7, rand(-BZ - 1, BZ + 1), '#ffffff', 2, 0.9); } } if (u > 0 && !a.w) { a.w = 1; suelta(a); shake.v = 0.35; sfx.splash(); sfx.kwhoosh(); hiss(1.5, 0.2, 'lowpass', 900, 0, 300); } if (u > 0.9 && !a.of2) { a.of2 = 1; warn(''); } if (u > OLA) end(a); }
    }
    atk = atk.filter((a) => !a.gone); if (SWAY && phase !== 'intro' && phase !== 'end' && go) tiltG += Math.sin(t * 1.15) * 0.45;
    for (const k of inks) { k.t += dt; k.m.scale.setScalar(IR * Math.min(1, k.t * 6) * (1 + 0.06 * Math.sin(k.t * 9) * Math.exp(-k.t * 3)) * clamp((ITV - k.t) * 1.7, 0.001, 1)); if (k.t > ITV) k.m.removeFromParent(); } inks = inks.filter((k) => k.t <= ITV);
    for (const o of ondas) { o.t += dt; const u = Math.min(1, o.t / o.dur); o.m.scale.setScalar(0.3 + o.rad * (1 - (1 - u) * (1 - u))); o.m.material.opacity = 0.9 * (1 - u); if (u >= 1) { o.m.removeFromParent(); o.m.material.dispose(); o.fin = 1; } } for (let i = ondas.length - 1; i >= 0; i--) if (ondas[i].fin) ondas.splice(i, 1);
    for (const r of rig) {
      if (!r.alive) { if (!r.fall.done) { r.fall.vy -= 13 * dt; r.y += r.fall.vy * dt; if (r.y < -0.9) { r.fall.done = true; r.fall.t = 0; splat(r.x, -0.3, r.z, '#c8f4ff', 20, 1.2); sfx.splash(); r.ring.visible = true; r.gx = Math.sign(r.x || 1) * (BX + 1.5); r.gz = clamp(r.z, -BZ + 1, BZ - 1); } } else { r.fall.t += dt; r.x = lerp(r.x, r.gx, dt * 2); r.z = lerp(r.z, r.gz, dt * 2); if (prac && !ESP && r.fall.t > 0.8) { place(r); r.x = 0; r.z = 0; const s = tiles.filter((q) => q.hp > 0).sort((p, q) => Math.hypot(p.x, p.z) - Math.hypot(q.x, q.z)); if (!solid(0, 0) && s.length) { r.x = s[0].x; r.z = s[0].z; } } } continue; }
      r.stun = Math.max(0, r.stun - dt); r.inv = Math.max(0, r.inv - dt); r.ink = Math.max(0, r.ink - dt); if (ESP) { sigue(r, dt); continue; } if (go && r.p.bot) botRun(r, t, dt);
      const can = go && r.stun <= 0, air = r.y > 0; if (can && !air && performance.now() - r.want < 160) { r.want = -1; r.vy = JUMP; r.y = 0.01; sfx.hop(); } if (air || r.vy > 0) { r.vy -= GRAV * dt; r.y += r.vy * dt; if (r.y <= 0 && holds(r.x, r.z)) { r.y = 0; r.vy = 0; } }
      if (r.y <= 0 && inks.some((k) => Math.hypot(r.x - k.x, r.z - k.z) < IR - 0.12)) r.ink = 0.4;
      const g = r.ink > 0 ? 0.85 : 13, sp = can ? RUN * (r.ink > 0 ? 1.15 : 1) : 0; r.vx += (r.ix * sp - r.vx) * Math.min(1, dt * g); r.vz += (r.iz * sp - r.vz) * Math.min(1, dt * g); r.kx *= Math.exp(-dt * 4.6); r.kz *= Math.exp(-dt * 4.6);
      r.x += (r.vx + r.kx + (r.y <= 0.05 ? tiltG * EMPUJE : tiltG * 1.9)) * dt; r.z += (r.vz + r.kz) * dt; if (go && r.y <= 0 && !holds(r.x, r.z)) out(r);
    }
    if (!ESP) separa(rig);
  }
  let lastR = 0; const idle = [[-5.4, -7.6, 0.7], [5.4, -7.6, 1.9], [-6.7, -3.4, 3.1], [6.7, -3.4, 4.4]], TM = new THREE.Matrix4(), TQ = new THREE.Quaternion(), TE = new THREE.Euler(), TV = new THREE.Vector3(), TS1 = new THREE.Vector3(), HZ0 = new THREE.Matrix4().makeScale(0, 0, 0);
  stage.frame = (dt, t) => {
    const now = performance.now(); if (lastR) dt = clamp((now - lastR) / 1000, 0.001, 0.25); lastR = now; for (let left = dt; left > 0; left -= 0.017) sim(Math.min(0.017, left)); set.step(t); set.hop.value = Math.max(phase === 'end' ? 0.9 : 0.22, set.hop.value - dt * 0.4);
    { // El lomo de la ola nace lejos, cruza la balsa y se va
      const a = atk.find((q) => q.k === 3), w = set.agua.uW.value; if (a) { const u = a.t - a.T; w.set(-a.s * 15 + a.s * (u < 0 ? (a.t / a.T) * 8.4 : 8.4 + u * 11.5), clamp(a.t * 1.2, 0, 1) * clamp((OLA - u) * 3, 0, 1), a.s, 0); } else w.y = Math.max(0, w.y - dt * 3); }
    for (const q of diana) if (q.a) { const u = clamp(q.a.t / q.a.T, 0, 1), ti = q.a.k === 2; q.so.scale.setScalar(q.rad * (ti ? 0.25 + 0.6 * u : 0.3 + 0.7 * u)); q.re.scale.setScalar(Math.max(0.01, q.rad * u)); q.ar.scale.setScalar(q.rad * (1 + 0.05 * Math.sin(t * 16))); q.re.material.opacity = 0.3 + 0.35 * u; q.ma.material.opacity = 0.55 + 0.4 * Math.sin(t * (10 + 14 * u)); }
    for (const q of guias) if (q.a) { const b = q.a.k === 1, u = q.a.t / q.a.T; q.o = Math.min(1, q.o + dt * 5); q.t.offset.y = -(t * (b ? 1.5 : 1.9)) % 1; q.m.material.opacity = q.o * (u > 1 ? 0.35 : 0.72 + 0.2 * Math.sin(t * 12)); q.f.material.opacity = q.o * (u > 1 ? 0.12 : 0.26 + 0.1 * Math.sin(t * 12)); }
    flot.forEach((o, i) => { o.t += dt; const k = clamp(o.t * 4, 0, 1) * clamp((9 - o.t) * 0.7, 0, 1); o.x += Math.sign(o.x || 1) * dt * 0.22; o.a += o.w * dt * 0.3; tablon.setMatrixAt(i, TM.compose(TV.set(o.x, -0.5 + Math.sin(t * 1.7 + o.o) * 0.09, o.z), TQ.setFromEuler(TE.set(Math.sin(t * 1.3 + o.o) * 0.1, o.a, Math.sin(t * 1.6 + o.o) * 0.12)), TS1.setScalar(Math.max(0.001, k)))); }); for (let i = flot.length; i < 18; i++) tablon.setMatrixAt(i, HZ0); while (flot.length && flot[0].t > 9) flot.shift(); tablon.instanceMatrix.needsUpdate = true;
    // La balsa flota, se inclina con la ola y tiembla con los golpes
    tilt = lerp(tilt, tiltG, dt * 8); shake.v = Math.max(0, shake.v - dt); raft.position.set(0, Math.abs(tilt) * 0.5 + Math.sin(t * 1.5) * 0.06 + (shake.v ? Math.sin(t * 60) * shake.v * 0.12 : 0), 0); raft.rotation.set(Math.sin(t * 1.1) * 0.012, 0, -tilt * (SWAY && Math.abs(tilt) < 0.5 ? 0.2 : 0.16) + Math.sin(t * 0.9) * 0.014);
    for (const q of tiles) { q.sh = Math.max(0, q.sh - dt); if (q.hp > 0) { if (q.sube !== undefined) { q.sube += dt; const u = Math.min(1, q.sube / 0.45); q.m.position.y = -1.2 * (1 - u) * (1 - u) + Math.sin(u * Math.PI) * 0.14; if (u >= 1) q.sube = undefined; } else q.m.position.y = q.sh ? Math.sin(t * 50) * q.sh * 0.12 : 0; } else if (q.sink !== undefined && q.sink < 1.2) { q.sink += dt; q.m.position.y = -q.sink * q.sink * 2.4; q.m.rotation.x = q.sink * 0.8; q.m.visible = q.sink < 1.1; } }
    // Pulpo: mira a quien ataca, sube y baja; en reposo mueve cuatro tentáculos
    mad = Math.max(0, mad - dt); blink -= dt; if (blink < -0.16) blink = rand(1.6, 4.5); const rab = mad > 0 ? Math.sin((mad / 0.9) * Math.PI) : 0, res = Math.sin(t * 1.9) * 0.018; octo.position.set(0, -0.62 + Math.sin(t * 1.3) * 0.12 - (phase === 'end' && aliveN() ? 1.3 : 0) + rab * 0.25, OZ); octo.scale.set(OK * (1 - res - rab * 0.05), OK * (1 + res + rab * 0.08), OK * (1 - res)); octo.rotation.z = Math.sin(t * 0.8) * 0.03; const lx = look ? clamp(look[0] / BX, -1, 1) : Math.sin(t * 0.6), al = rig.find((r) => r.alive), ex = mad > 0 ? lx : al ? clamp(al.x / BX, -1, 1) : 0; octo.rotation.y = lerp(octo.rotation.y, ex * 0.2, dt * 5);
    for (const e of eyes) { e.pu.position.x = lerp(e.pu.position.x, ex * 0.2, dt * 8); e.pu.position.y = lerp(e.pu.position.y, -0.14, dt * 6); const c = blink < 0 ? 1.25 : phase === 'end' && !aliveN() ? 0.9 : 0.18 + rab * 0.35; e.lid.rotation.x = lerp(e.lid.rotation.x, -0.85 + c * 1.15, Math.min(1, dt * 22)); e.ceja.rotation.z = e.s * (0.32 + rab * 0.25); e.ceja.position.y = 0.76 - rab * 0.12; } mouth.scale.set(1 + rab * 0.25, 0.55 + rab * 0.9, 1); mouth.position.y = 0.72 - rab * 0.1;
    animateAnimal(boss, t, 0, phase === 'end' && !aliveN() ? 2 : 0, 0); if (mad > 0 && phase !== 'end') { boss.userData.arms[0].rotation.x = boss.userData.arms[1].rotation.x = -2.4 * Math.sin((mad / 0.8) * Math.PI); }
    idle.forEach(([x, z, o], i) => { const s = Math.sign(x), a = Math.sin(t * 1.4 + o), b = Math.sin(t * 1.9 + o * 1.7); ten.pose(i, [x, -1.4, z], [x + s * 0.5, 1 + a * 0.2, z], [x + s * (0.9 + b * 0.3), 2.6 + a * 0.3, z + 0.3 * b], [x - s * (0.35 - a * 0.5), 2.5 + b * 0.4, z + 0.5 + a * 0.3], 0.52, 0.1, [-s, 0, 0]); });
    for (const a of atk) if (a.id >= 0 && a.k < 2) {
      if (a.k === 0) {
        // Se levanta del agua, se queda arriba amenazando y cae de golpe
        const u = a.t / a.T, up = ease(clamp(u / 0.4, 0, 1)), hit = ease(clamp((a.T - a.t) / -0.001 > 0 ? 1 : (0.15 - (a.T - a.t)) / 0.15, 0, 1)), bk = ease(clamp((a.t - a.T - 0.28) / 0.45, 0, 1)), sx = a.b[0], sz = a.b[2], tx = a.x + Math.sin(a.t * 9) * 0.16 * (1 - hit), ty = lerp(lerp(-1, 4.9 + 0.35 * Math.sin(a.t * 7), up), 0.3, hit), ky = -4.5 * bk;
        ten.pose(a.id, [sx, a.b[1] + ky, sz], [sx, lerp(-1, 3.4, up) + ky, sz], [lerp(sx, a.x, 0.45), lerp(lerp(-1, 6, up), 2.4, hit) + ky, lerp(sz, a.z, 0.45)], [lerp(sx, tx, up), ty + ky, lerp(sz, a.z, up)], 0.72, 0.36);
      } else {
        // Sale por el borde de donde parte, se tumba a lo ancho y barre
        const up = ease(clamp(a.t / (a.T * 0.55), 0, 1)), low = ease(clamp((a.t - a.T + 0.3) / 0.28, 0, 1)), dn = ease(clamp((a.px - a.R) / 1.1, 0, 1)), at2 = (n, y, q = 0) => [a.dx * (a.px + q) + a.nx * n, y - 2.2 * dn, a.dz * (a.px + q) + a.nz * n], w = Math.sin(a.t * 6) * 0.5 * (1 - low);
        ten.pose(a.id, at2(a.L + 1.5, -1.5), at2(a.L + 1, lerp(lerp(-1.2, 2.4, up), 0.75, low)), at2(lerp(a.L * 0.7, 0, low), lerp(lerp(-1.2, 4.6, up), 0.42, low), -0.8 * (1 - low) + w * 0.5), at2(lerp(a.L * 0.2, -a.L - 0.5, low), lerp(lerp(-1.4, 4.2, up), 0.36, low), -1.5 * (1 - low) + w + 0.18 * Math.sin(a.t * 11) * low), 0.66, 0.24, [-a.dx * 0.4 * low, -1, -a.dz * 0.4 * low]);
      }
    }
    ten.flush();
    for (const r of rig) {
      const u = r.a.userData, sp = Math.hypot(r.vx, r.vz); r.a.position.set(r.x, r.alive || !r.fall.done ? r.y : -1.15 + Math.sin(t * 2.4 + r.i) * 0.09, r.z); r.sh.position.set(r.x, 0.035, r.z); r.sh.scale.setScalar(clamp(0.44 - r.y * 0.1, 0.2, 0.44)); r.sh.visible = r.alive && solid(r.x, r.z); r.star.visible = r.alive && r.stun > 0; r.star.rotation.y = t * 7; animateAnimal(r.a, t, 0, phase === 'end' && r.alive ? 2 : 0, 0); r.a.visible = !(r.alive && r.inv > 0 && r.stun <= 0 && go && Math.floor(t * 14) % 2);
      if (!r.alive) { if (r.fall.done) { r.a.rotation.set(0, giro(r.a.rotation.y, 0, dt * 4), Math.sin(t * 1.8 + r.i) * 0.12); u.arms[0].rotation.set(0, 0, -2.3 - Math.sin(t * 7) * 0.4); u.arms[1].rotation.set(0, 0, 2.3 + Math.sin(t * 7 + 1) * 0.4); } else { r.a.rotation.x += dt * 5; } continue; }
      if (phase === 'end') { r.a.rotation.set(0, giro(r.a.rotation.y, 0, dt * 6), 0); u.arms[0].rotation.x = u.arms[1].rotation.x = 0; continue; } if (sp > 0.5) r.a.rotation.y = giro(r.a.rotation.y, Math.atan2(r.vx, r.vz), dt * 12); r.a.rotation.x = r.stun > 0 ? 0.3 : 0; r.a.rotation.z = r.stun > 0 ? Math.sin(t * 16) * 0.16 : r.ink > 0 ? Math.sin(t * 13) * 0.12 : 0; trot(r, u, dt, r.stun > 0 ? 0 : sp, r.y > 0.05);
    }
    stepFx(stage, dt); drawHud(); { const e = stage.hud.querySelector('.pqen i'); if (e) e.style.width = `${C.en}%`; } if (phase === 'go' && !prac) { const l = Math.ceil(TIME - tNow()); if (l <= 5 && l > 0 && l < beep) { beep = l; sfx.count(); } }
  };
  const reset = () => { atk.forEach(end); atk = []; inks.forEach((k) => k.m.removeFromParent()); inks = []; warn(''); huecos = []; flot.length = 0; tiles.forEach((q) => { entera(q); q.sube = undefined; q.sh = 0; q.m.position.y = 0; }); rig.forEach(place); C.en = 45; C.next = 1.4; C.hits = 0; };
  // ---------- En el móvil del pulpo: la misma balsa, desde sus ojos ----------
  if (ESP) {
    octo.visible = false; reset(); for (const [i, x, z] of [[0, 5.9, -5.7], [1, -5.9, -5.7], [2, 7.2, -1.6], [3, -7.2, -1.6]]) { idle[i][0] = x; idle[i][1] = z; }
    const h = 0.1, pts = [-1, 1].flatMap((s) => [[s * (BX + 0.3), 0, BZ + 0.4], [s * (BX + 0.3), 1.2, BZ], [s * (BX + 0.3), 0, -BZ - 0.3]]);
    stage.onResize = (asp) => encuadra(stage.camera, asp, { cab: asp > 1 ? 44 : 54, fov: 46, pts, m: [0.03, 0.04, 0.03, 0.05] }); stage.onResize((stage.w || 3) / (stage.h || 2));
    // Lo que está apuntando y el agujero que se arreglará al abrir otro
    const pd = new THREE.Mesh(discG, lisa('#ff2f5a', 0.4)), pa = new THREE.Mesh(aroG, lisa('#ffffff', 0.95)), pm = new THREE.Mesh(marcoG, lisa('#ff2f5a', 0.95)), pt = chev(), pg = new THREE.Mesh(guiaG, noInk(new THREE.MeshBasicMaterial({ map: pt, transparent: true, opacity: 0.85, depthWrite: false }))), pf = new THREE.Mesh(guiaG, lisa('#ff2f5a', 0.24)), vm = new THREE.Mesh(marcoG, lisa('#7dffb0', 0.9));
    pt.wrapS = pt.wrapT = THREE.RepeatWrapping; pt.repeat.set(3, 3); pt.center.set(0.5, 0.5); pd.position.y = h; pa.position.y = h + 0.02; pm.position.y = h + 0.01; pf.position.y = h; pg.position.y = h + 0.03; vm.position.y = 0.02; const todos = [pd, pa, pm, pg, pf]; todos.forEach((m) => { m.visible = false; m.renderOrder = 4; raft.add(m); }); vm.visible = false; raft.add(vm);
    ESP.apunta = (a, k) => {
      todos.forEach((m) => { m.visible = false; }); if (!a || k === 3) return;
      if (k === 1) { if (!a.u) { pa.visible = true; pa.position.set(a.x0, h + 0.02, a.z0); pa.scale.setScalar(0.6); return; } pg.visible = pf.visible = true; pt.rotation = Math.atan2(-a.u[0], -a.u[1]); return; }
      const R = k ? IR : 1.35; pd.visible = pa.visible = true; pd.position.set(a.x, h, a.z); pa.position.set(a.x, h + 0.02, a.z); pd.scale.setScalar(R); pa.scale.setScalar(R); pd.material.color.set(k ? '#4b3aa0' : '#ff2f5a'); pd.material.opacity = k ? 0.65 : 0.35; const q = k === 0 && tileAt(clamp(a.x, -BX + 0.01, BX - 0.01), clamp(a.z, -BZ + 0.01, BZ - 0.01)); if (q) { pm.visible = true; pm.position.set(q.x, h + 0.01, q.z); }
    };
    const pinta = stage.frame; stage.frame = (dt, t) => { pinta(dt, t); pt.offset.y = -(t * 1.5) % 1; vm.material.opacity = 0.55 + 0.35 * Math.sin(t * 6); if (pa.visible && pd.visible) pa.scale.setScalar(pd.scale.x * (1 + 0.05 * Math.sin(t * 14))); };
    const vistos = new Set();
    ESP.aplica = (lv) => {
      if (lv.ph !== phase) { phase = lv.ph; if (phase === 'count' || phase === 'prac') { reset(); rig.forEach((r) => { r.e1 = null; }); vistos.clear(); } if (phase === 'end') { atk.forEach(end); atk = []; } }
      prac = phase === 'prac'; go = prac || phase === 'go'; const T = performance.now() - (Number(lv.tt) || 0) * 100; if (go && Math.abs(T - T0) > 350) T0 = T;
      for (const q of lv.ru || []) { const r = byPid.get(q[0]); if (!r) continue; if (!q[3]) { if (r.alive) out(r); continue; } if (!r.alive) { place(r); r.e1 = null; } hacia(r, (q[1] / 100) * BX, (q[2] / 100) * BZ, (q[5] || 0) / 20); if (q[4] === 1) r.stun = 0.25; if (q[4] === 2) r.ink = 0.25; }
      const ti = String(lv.ti || ''); tiles.forEach((q, i) => { const v = Number(ti[i] ?? 2); let n = 0; while (q.hp > v && n++ < 2) crack(q.x, q.z); if (q.hp < v) { entera(q); if (v === 1) { q.hp = 1; q.m.geometry = GEO[2]; } splat(q.x, 0, q.z, '#c8f4ff', 14); onda(q.x, q.z, '#9affc0', 1.8, 0.7); } });
      const v = tiles[lv.vu]; vm.visible = !!v && lv.vu >= 0; if (vm.visible) vm.position.set(v.x, 0.02, v.z);
      if (go) for (const [n, k, x, z, p, q, t] of lv.at || []) { if (vistos.has(n)) continue; vistos.add(n); if (vistos.size > 40) vistos.delete(vistos.values().next().value); const a = attack(k, k === 3 ? p : (x / 100) * BX, (z / 100) * BZ, [p / 100, q / 100]); if (a) a.t = t / 100; }
    };
    drawHud(); return null;
  }
  // ---------- Partida ----------
  const them = rig.length > 1 ? 'los náufragos' : rig[0].p.nm; reset(); drawHud(); stage.big(SWAY ? '¡Mala mar!' : 'El pulpo del muelle', 'pop'); stage.sub(`${bossP.nm} maneja el pulpo: ¡que no os tire al agua!`); stage.help('Náufragos: joystick para moverse y SALTA · Pulpo: elige un ataque, arrastra para apuntar y suelta'); sendLive(true); await wait(3300);
  if (mg.prac && pl.some((p) => !p.bot) && !MGDBG.noprac) { stage.big(''); stage.sub(''); prac = go = true; T0 = performance.now(); phase = 'prac'; C.en = 60; sendLive(true); await practice(stage, info, () => sendLive()); prac = go = false; }
  reset(); phase = 'count'; hudK = ''; stage.sub(''); sendLive(true); await cuenta(stage, '¡Aguantad!'); go = true; T0 = performance.now(); phase = 'go'; sendLive(true); setTimeout(() => { if (stage.alive && phase === 'go') stage.big(''); }, 800);
  const tl = setInterval(() => sendLive(), 100); while (stage.alive && tNow() < TIME && aliveN()) await wait(50); clearInterval(tl); if (!stage.alive) return null;
  stage.sub(''); const n = aliveN(), rank = n ? [1, 0] : [0, 1]; endL = Math.max(0, Math.ceil(TIME - tNow())); go = false; phase = 'end'; atk.forEach(end); atk = []; warn(''); hudK = ''; drawHud(); sendLive(true);
  if (n) { stage.big('¡El pulpo se rinde!', 'pop go'); stage.sub(n === 1 ? `${rig.find((r) => r.alive).p.nm} sigue a bordo: ${rig.length > 1 ? 'ganan los náufragos' : 'gana la partida'}` : `Siguen ${n} a bordo: ganan ${them}`); for (const r of rig) if (r.alive) confetti(stage, new THREE.Vector3(r.x, 1.6, r.z), 26, 0.7); } else { stage.big('¡Todos al agua!', 'pop go'); stage.sub(`${bossP.nm} gana la partida`); confetti(stage, new THREE.Vector3(0, 6, OZ), 46, 0.9); } sfx.good(); await wait(2800);
  stage.big(''); stage.sub(''); world.visible = false; stage.onResize = null; stage.frame = (dt) => stepFx(stage, dt); await podium(stage, info, rank, new Map(pl.map((p) => [p.id, buildAnimal(p)]))); return rank;
}

// ---------- Mandos ----------
const estilo = () => {
  if (document.getElementById('pucss')) return; const e = document.createElement('style'); e.id = 'pucss'; e.textContent = (self.PAz || String)(`
#cmg .pum{background:radial-gradient(circle at 30% 20%,#ffffff22 0 4%,transparent 5%),radial-gradient(circle at 78% 64%,#ffffff22 0 3%,transparent 4%),linear-gradient(#2a8fcb,#3fc4cf);background-size:90px 70px,120px 90px,100% 100%;animation:puag 7s linear infinite}@keyframes puag{to{background-position:90px 70px,-120px 90px,0 0}}
#cmg .pum .pub,#cmg .pum .pul{position:absolute;inset:7%}#cmg .pum .pub{display:grid;grid-template-columns:repeat(${NX},1fr);grid-template-rows:repeat(${NZ},1fr);gap:3px}#cmg .pum .pul{pointer-events:none}
#cmg .pum .pub i{border-radius:7px;background:repeating-linear-gradient(90deg,#e8b069 0 22%,#d79c50 22% 25%);border:2px solid #8a5a2c}#cmg .pum .pub i.a{background:repeating-linear-gradient(45deg,#a06a3c 0 7px,#7a4a28 7px 11px)}#cmg .pum .pub i.b{background:none;border:2px dashed rgba(255,255,255,.4)}#cmg .pum .pub i.v{border:3px dashed #9affc0;animation:puv .7s infinite alternate}@keyframes puv{to{background:rgba(154,255,192,.35)}}
#cmg .pum svg.pv{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none}#cmg .pum svg.pv .fl{animation:pufl .5s linear infinite}@keyframes pufl{to{stroke-dashoffset:-1.6}}
#cmg .pum .pht{position:absolute;left:50%;bottom:3%;transform:translateX(-50%);width:max-content;max-width:94%;padding:5px 14px 6px;border:3px solid #1d1b3a;border-radius:16px;background:#ffd23f;color:#1d1b3a;font:400 clamp(12px,4.4cqmin - 2px,20px)/1.1 "Lilita One",sans-serif;text-align:center;pointer-events:none}
#cmg .pum .pht.up{bottom:auto;top:3%}#cmg .pum .pdd{position:absolute;left:50%;top:50%;width:min(56%,240px);aspect-ratio:2.6;transform:translate(-50%,-50%) rotate(var(--r,0deg));pointer-events:none;opacity:.95}#cmg .pum .pdd::before{content:"";position:absolute;inset:32% 0;border-radius:40px;background:linear-gradient(90deg,transparent,#fff);clip-path:polygon(0 20%,82% 20%,82% 0,100% 50%,82% 100%,82% 80%,0 80%)}#cmg .pum .pdd::after{content:"";position:absolute;top:50%;width:20%;aspect-ratio:1;border:4px solid #1d1b3a;border-radius:50%;background:#ffd23f;box-shadow:0 0 0 7px rgba(255,210,63,.4);transform:translate(-50%,-50%);animation:pudd 1.2s ease-in-out infinite}@keyframes pudd{0%{left:8%;opacity:0}20%{opacity:1}80%{opacity:1}100%{left:84%;opacity:0}}
#cmg .pum .plo{position:absolute;inset:0;display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:7%;pointer-events:none}#cmg .pum .plo b{display:grid;place-content:center;justify-items:center;border:4px dashed #fff;border-radius:18px;background:rgba(47,127,255,.38);color:#fff;font:400 clamp(15px,6cqmin - 2px,32px)/1 "Lilita One",sans-serif;-webkit-text-stroke:3px #1d1b3a;paint-order:stroke fill}#cmg .pum .plo b::before{content:attr(data-a);font-size:2.1em}#cmg .pum .plo b.on{background:rgba(47,127,255,.8);border-style:solid;border-color:#ffd23f}
#cmg .pum.v3{background:#2a8fcb;animation:none}#cmg .pum.v3 .pub,#cmg .pum.v3 .pul{visibility:hidden}#cmg .pum .plo[hidden]{display:none}#cmg .pum.ko{outline:5px solid #ff3d5a;outline-offset:-5px}#cmg .pqb.enf i{background:linear-gradient(90deg,#ff4f9a,#ffb0d0)}`); document.head.appendChild(e);
};
export function ctrl(c) {
  const { el, g, mg, mine, lv, send, s } = c, boss = mg.tm[0][0] === mine.id; css(); estilo();
  if (c.first) {
    if (boss) {
      el.innerHTML = `<div class="pqk"><div class="pqb enf" id="pqb"><i></i><b>Energía</b></div><div class="pqm pum" id="pqm"><div class="pub" id="pub">${'<i></i>'.repeat(NX * NZ)}</div><div class="pul">${fichas(mg, s, esc)}<svg class="pv" id="pupv" viewBox="${-BX} ${-BZ} ${BX * 2} ${BZ * 2}" preserveAspectRatio="none"></svg></div><div class="plo" id="pulo" hidden><b data-a="◀">Izquierda</b><b data-a="▶">Derecha</b></div><div class="pdd" id="pudd" hidden></div><div class="pht" id="puht"></div></div><div class="pqf">${ATK.map((f, i) => `<button data-f="${i}">${ICON[i]}<b>${f.nm}</b><small></small></button>`).join('')}</div></div>`;
      Object.assign(g, { f: 0, seq: Date.now() % 1e9, un: 0, en: 45, sig: '', ap: null }); const map = el.querySelector('#pqm'), grid = el.querySelector('#pub'), pv = el.querySelector('#pupv'), ht = el.querySelector('#puht'), lo = el.querySelector('#pulo'), dd = el.querySelector('#pudd'), v3 = g.v3 = vista(c, map, play), E3 = v3?.E, izq = v3 ? (a) => a.x > 0 : (a) => a.x < 0;
      // Qué se le explica según el ataque elegido
      g.ayu = () => { const on = !!g.on && g.f < g.un, t = g.ap?.no ? 'Suelta aquí fuera para no lanzar' : g.f === 1 ? (g.ap ? '¡Suelta para barrer!' : 'Desliza el dedo hacia donde quieras barrer') : g.f === 3 ? (g.ap ? '¡Suelta para lanzar la ola!' : '¿Hacia qué lado empuja la ola?') : g.ap ? '¡Suelta para lanzar!' : 'Pulsa y arrastra para apuntar'; ht.hidden = !on; ht.classList.toggle('up', !!g.ap && g.f !== 3 && g.ap.z > 0.5); if (ht.textContent !== t) ht.textContent = t; dd.hidden = !(on && g.f === 1 && !g.ap); lo.hidden = !(on && g.f === 3); };
      g.gira = setInterval(() => { g.ro = ((g.ro || 0) + 45) % 360; dd.style.setProperty('--r', `${g.ro}deg`); }, 1200); c.onLeave(() => clearInterval(g.gira));
      g.paint = () => { const sig = `${g.f}|${g.un}|${ATK.map((f) => (g.en >= f.e ? 1 : 0)).join('')}|${g.left}|${g.on}`; if (sig === g.sig) return; g.sig = sig; el.querySelectorAll('[data-f]').forEach((b, i) => { const lk = i >= g.un; b.classList.toggle('on', i === g.f); b.classList.toggle('lk', lk); b.classList.toggle('po', !lk && g.en < ATK[i].e); b.querySelector('small').textContent = lk ? `en ${Math.max(1, ATK[i].at - (TIME - g.left))} s` : `gasta ${ATK[i].e}`; }); g.ayu(); };
      el.querySelector('.pqf').addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-f]'); if (!b) return; e.preventDefault(); const i = +b.dataset.f; if (i >= g.un) { vibrate(40); return; } g.f = i; g.sig = ''; g.ap = null; dibuja(); vibrate(10); sfx.tap(); g.paint(); });
      // Previsualización: se ve dónde caerá mientras no se suelte el dedo; si se suelta fuera del plano, no se lanza
      const barre = (a) => { if (Math.hypot(a.dx, a.dz) < 0.7) return null; const q = (Math.round(Math.atan2(a.dz, a.dx) / (Math.PI / 4)) * Math.PI) / 4; return [Math.cos(q), Math.sin(q)]; };
      const dibuja = () => {
        const a = g.ap; map.classList.toggle('ko', !!a?.no); lo.children[0].classList.toggle('on', !!a && !a.no && g.f === 3 && izq(a)); lo.children[1].classList.toggle('on', !!a && !a.no && g.f === 3 && !izq(a)); if (v3) { if (a && g.f === 1) a.u = barre(a); E3.apunta(a && !a.no ? a : null, g.f); return; } if (!a || a.no || g.f === 3) { pv.innerHTML = ''; return; } const st = 'stroke="#fff" stroke-width=".14"';
        if (g.f === 0) { const i = clamp(Math.floor((a.x + BX) / TS), 0, NX - 1), j = clamp(Math.floor((a.z + BZ) / TS), 0, NZ - 1); pv.innerHTML = `<rect x="${-BX + i * TS}" y="${-BZ + j * TS}" width="${TS}" height="${TS}" rx=".2" fill="#ff2f5a88" stroke="#ff2f5a" stroke-width=".16"/><circle cx="${a.x}" cy="${a.z}" r="1.35" fill="#ff2f5a33" ${st} stroke-dasharray=".5 .3" class="fl"/><path d="M${a.x - 0.4} ${a.z}h.8M${a.x} ${a.z - 0.4}v.8" ${st}/>`; } else if (g.f === 2) pv.innerHTML = `<circle cx="${a.x}" cy="${a.z}" r="${IR}" fill="#4b3aa0bb" ${st} stroke-dasharray=".5 .3" class="fl"/><circle cx="${a.x - 0.6}" cy="${a.z - 0.6}" r=".3" fill="#ffffffaa"/>`; else {
          const l = Math.hypot(a.dx, a.dz); if (l < 0.7) { pv.innerHTML = `<circle cx="${a.x0}" cy="${a.z0}" r=".5" fill="#ffffff66" ${st}/>`; return; } const q = (Math.round(Math.atan2(a.dz, a.dx) / (Math.PI / 4)) * Math.PI) / 4, ux = Math.cos(q), uz = Math.sin(q), R = Math.abs(ux) * BX + Math.abs(uz) * BZ, L = Math.abs(uz) * BX + Math.abs(ux) * BZ, P = (d, n) => `${(ux * d - uz * n).toFixed(2)} ${(uz * d + ux * n).toFixed(2)}`; a.u = [ux, uz];
          pv.innerHTML = `<path d="M${P(-R, -L)}L${P(-R, L)}" stroke="#ff6fae" stroke-width=".8" stroke-linecap="round"/><path d="M${P(-R + 0.5, -L)}L${P(-R + 0.5, L)}L${P(R, L)}L${P(R, -L)}Z" fill="#ff2f5a40"/>${[-0.55, 0, 0.55].map((n) => `<path d="M${P(-R + 0.9, n * L)}L${P(R - 1.2, n * L)}" ${st} stroke-dasharray=".9 .7" class="fl" fill="none"/><path d="M${P(R - 1.5, n * L - 0.5)}L${P(R - 0.7, n * L)}L${P(R - 1.5, n * L + 0.5)}" stroke="#fff" stroke-width=".26" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}`;
        }
      };
      let id = null; const donde = (e) => { if (!v3) return relXY(grid, e); const q = v3.suelo(e, 0.1); return [(q.x / BX + 1) / 2, (q.z / BZ + 1) / 2]; }, sit = (e) => { const [u, v] = donde(e), [mu, mv] = relXY(map, e), a = g.ap; a.x = (clamp(u, 0, 1) * 2 - 1) * BX; a.z = (clamp(v, 0, 1) * 2 - 1) * BZ; a.dx = (u * 2 - 1) * BX - a.x0; a.dz = (v * 2 - 1) * BZ - a.z0; if (v3 && g.f === 3) a.x = (mu < 0.5 ? 0.7 : -0.7) * BX; a.no = g.f !== 1 && (mu < -0.03 || mv < -0.03 || mu > 1.03 || mv > 1.03); dibuja(); g.ayu(); };
      const noPuede = () => { const b = el.querySelector('#pqb'); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); vibrate([30, 30, 30]); };
      map.addEventListener('pointerdown', (e) => { e.preventDefault(); if (id !== null) return; if (!g.on || g.f >= g.un) { noPuede(); return; } id = e.pointerId; try { map.setPointerCapture(id); } catch { /* */ } const [u, v] = donde(e); g.ap = { x0: (u * 2 - 1) * BX, z0: (v * 2 - 1) * BZ, dx: 0, dz: 0 }; sit(e); vibrate(8); });
      map.addEventListener('pointermove', (e) => { if (e.pointerId === id && g.ap) sit(e); });
      for (const n of ['pointerup', 'pointercancel']) map.addEventListener(n, (e) => {
        if (e.pointerId !== id) return; id = null; const a = g.ap; g.ap = null; dibuja(); g.ayu(); if (!a || a.no || n === 'pointercancel') return; const f = ATK[g.f]; if (g.f === 1 && (Math.hypot(a.dx, a.dz) < 0.7 || !a.u)) { vibrate([20, 30, 20]); return; } if (g.en < f.e) { noPuede(); return; }
        g.en -= f.e; g.hold = performance.now() + 350; g.sig = ''; g.paint(); const [u, v] = relXY(map, e), m = document.createElement('em'), r2 = (q) => Math.round(q * 100) / 100; m.style.left = `${clamp(u, 0, 1) * 100}%`; m.style.top = `${clamp(v, 0, 1) * 100}%`; map.appendChild(m); setTimeout(() => m.remove(), 520); send({ g: mg.n, k: 'pp', s: ++g.seq, f: g.f, x: r2(a.x / BX), z: r2(a.z / BZ), ...(g.f === 1 ? { dx: r2(a.u[0]), dz: r2(a.u[1]) } : {}) }, true); vibrate(22); sfx.kwhoosh();
      });
      map.addEventListener('contextmenu', (e) => e.preventDefault());
    } else mandoCorre(c, 'pn', 'SALTA', 'Esquiva y no te caigas');
  }
  if (!lv) return; const ru = Array.isArray(lv.ru) ? lv.ru : [], on = lv.ph === 'go' || lv.ph === 'prac';
  if (boss) {
    g.on = on; g.un = Number(lv.un) || 0; g.left = Number(lv.left) || 0; if (!g.hold || performance.now() > g.hold || Number(lv.en) < g.en) g.en = Number(lv.en) || 0; const b = el.querySelector('#pqb'), t = lv.ph === 'end' ? 'Mira el podio en la pantalla' : on ? `Energía · quedan ${ru.filter((q) => q[3]).length} a bordo${lv.ho ? ` · agujeros ${Number(lv.ho)} de ${AG}` : ''}` : '¡Prepara los tentáculos!'; b.firstChild.style.width = `${g.en}%`; if (b.lastChild.textContent !== t) b.lastChild.textContent = t;
    const ti = String(lv.ti || ''), vk = `${ti}|${lv.vu}`; if (vk !== g.ti) { g.ti = vk; [...el.querySelectorAll('#pub i')].forEach((i, k) => { i.className = ti[k] === '1' ? 'a' : ti[k] === '0' ? (k === lv.vu ? 'b v' : 'b') : ''; }); }
    for (const [id, x, z, al] of ru) { const u = [...el.querySelectorAll('[data-r]')].find((q) => q.dataset.r === id); if (u) { u.style.left = `${50 + (Number(x) || 0) / 2}%`; u.style.top = `${50 + (Number(z) || 0) / 2}%`; u.classList.toggle('out', !al); } } g.v3?.pon(lv); g.paint(); return;
  }
  const me = ru.find((q) => q[0] === mine.id); if (!me) return; const dead = !me[3], h = me[4], wn = on ? Number(lv.wn) || 0 : 0;
  estado(el, lv.ph === 'end' ? 'Mira el podio en la pantalla' : dead ? '¡Al agua! Anima a los demás' : h === 1 ? '¡Menudo golpe!' : wn === 1 ? '¡Barrido! ¡Salta!' : wn ? `¡Ola! ¡Corre a la ${wn > 0 ? 'izquierda' : 'derecha'}!` : h === 2 ? '¡Tinta! Resbala mucho' : lv.ph === 'go' ? '¡Aguanta!' : lv.ph === 'prac' ? 'Prueba a correr y a saltar' : '¡Preparados!', dead || h || wn ? 'mal' : '');
  el.querySelector('#pqbt').classList.toggle('off', dead && lv.ph !== 'end'); if (h === 1 && g.wh !== 1) vibrate([90, 40, 90]); if (dead && !g.wd) vibrate([120, 60, 120, 60, 200]); if (wn && !g.ww) vibrate(40); g.wh = h; g.wd = dead; g.ww = wn;
}

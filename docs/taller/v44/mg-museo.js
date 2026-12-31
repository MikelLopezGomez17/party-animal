// Robo en el museo (uno contra tres): de noche, los ladrones cogen joyas y las sacan por las alfombras verdes. El que va solo es el
// vigilante, y tiene dos armas:
//   · TODAS LAS LUCES de golpe, cada 10 segundos: avisan medio segundo antes y pillan a quien no esté en las alfombras ni hecho ESTATUA.
//   · TRAMPAS que solo ve él: las arrastra hasta el suelo. Guarda dos y cada una tarda 5 segundos en volver. Quien la pisa, pillado.
//   · ESTATUA (mantener pulsado): las luces no cuentan, pero no te mueves. Aguanta 5 segundos y de vacía a llena tarda 3.
//   · A quien pillan pierde la joya y vuelve a la entrada al cabo de un par de segundos.
// La sala tiene paredes: al fondo están casi todas las joyas. Ganan los ladrones si sacan las que piden antes de un minuto.
// Versión sorpresa «Joyas de oro» (mg.vr = 1): hay joyas doradas que valen el doble y el vigilante tiene además un ROBOT.
import * as THREE from './vendor/three.module.min.js';
import { bag, cbox, turned, tube, lump, glows, beams, motes, paint, skin, noInk, rng, D, SUELO } from './mg-mates.js';
import { buildAnimal, animateAnimal, toon, flat, mesh, G, fuse } from './scene.js';
import { sfx, tone } from './sfx.js';
import { vista, encuadra, hacia, sigue, manos } from './mgmalo.js';
import { esc, wait, rand, clamp, lerp, confetti, stepFx, scoreHud, podium, nameTag, liveSender, vibrate, practice, relXY, MGDBG } from './mgkit.js';
import { css, splats, trot, giro, cuenta, aviso, fuera, separa, mandoCorre, estado, fichas } from './mgequipo.js';
import { performance, setTimeout, clearTimeout, setInterval, clearInterval } from './reloj.js';

const TIME = 60, HX = 10, HZ = 6, RUN = 4.5, PESO = 0.58;                                            // duración, media sala, velocidad de los ladrones y lo que frena llevar una joya
const STAT = 5, SREC = 3, EXIT = 1.55, COOL = 10, WARN = 0.5, ON = 0.8, PILLA = 0.3;      // s de estatua y lo que tarda en recargarse, radio de las alfombras, luces: descanso, aviso, duración y lo que tardan en pillarte
const TMAX = 2, TCD = 5, TSTUN = 2, TVIV = 6, RBT = 7, RBC = 14;                         // trampas: guardadas, recarga y puestas a la vez; robot: mareo, s fuera y descanso
const EXITS = [[-8.6, 5.55], [8.6, 5.55]], STATUE = [0, 1.1, 1.3];
const SPOTS = [[-9, -4.9], [-6.7, -3.95], [-4.4, -5.1], [-2.2, -3.95], [0, -5.1], [2.2, -3.95], [4.4, -5.1], [6.7, -3.95], [9, -4.9], [-2.9, -0.7], [2.9, -0.7], [-9.2, -0.7], [9.2, -0.7], [-2.9, 4.2], [2.9, 4.2]];
const ZONA = (i) => (i < 9 ? 0 : i < 13 ? 1 : 2);                                        // al fondo, en medio o a la entrada
const WALLS = [[-8.95, -2.1, 2.1, 0.44], [-3.35, -2.1, 4.3, 0.44], [3.35, -2.1, 4.3, 0.44], [8.95, -2.1, 2.1, 0.44], [-4.95, 1.75, 0.44, 3], [4.95, 1.75, 0.44, 3]]; // x, z, ancho, fondo
const COLS = [[-7.4, 1.5], [7.4, 1.5]], GEMS = ['#3fd0ff', '#ff4d8d', '#5cf08a', '#ff8a2a', '#c48bff', '#ffd23f'], ORO = 5;
const BLOCK = [STATUE, ...COLS.map(([x, z]) => [x, z, 0.62]), ...SPOTS.map(([x, z]) => [x, z, 0.52])], PUERTAS = [[-6.7, -2.1], [0, -2.1], [6.7, -2.1], [-4.95, -0.7], [4.95, -0.7], [-6.2, 3.9], [6.2, 3.9], [-1.6, -2.9], [1.6, -2.9]];

// ---------- Caminos: rejilla de medio metro con lo que cuesta llegar a cada sitio, para que los bots y el robot rodeen paredes ----------
const CE = 0.5, NX = HX * 4, NZ = HZ * 4 + 1, cx = (i) => -HX + (i + 0.5) * CE, cz = (j) => -HZ + (j + 0.5) * CE;
const libre = (x, z, r = 0.36) => Math.abs(x) <= HX - 0.4 && z >= -HZ + 0.35 && z <= HZ + 0.15 && !BLOCK.some(([a, b, c]) => Math.hypot(x - a, z - b) < c + r) && !WALLS.some(([a, b, w, d]) => Math.hypot(Math.max(Math.abs(x - a) - w / 2, 0), Math.max(Math.abs(z - b) - d / 2, 0)) < r);
const LIB = Array.from({ length: NX * NZ }, (_, k) => libre(cx(k % NX), cz(Math.floor(k / NX))));
const VEC = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.41], [1, -1, 1.41], [-1, 1, 1.41], [-1, -1, 1.41]];
function mapa(x, z, R) {
  const D2 = new Float32Array(NX * NZ).fill(1e6), q = []; for (let k = 0; k < D2.length; k++) if (LIB[k] && Math.hypot(cx(k % NX) - x, cz(Math.floor(k / NX)) - z) < R) { D2[k] = 0; q.push(k); }
  for (let h = 0; h < q.length; h++) { const k = q[h], i = k % NX, j = Math.floor(k / NX); for (const [a, b, c] of VEC) { const u = i + a, v = j + b, n = v * NX + u; if (u < 0 || v < 0 || u >= NX || v >= NZ || !LIB[n] || (a && b && (!LIB[j * NX + u] || !LIB[v * NX + i]))) continue; if (D2[k] + c < D2[n] - 0.01) { D2[n] = D2[k] + c; q.push(n); } } }
  return D2;
}
const recta = (x, z, u, v) => { const d = Math.hypot(u - x, v - z), n = Math.ceil(d / 0.25); for (let i = 1; i <= n; i++) if (!libre(x + ((u - x) * i) / n, z + ((v - z) * i) / n, 0.3)) return false; return true; };
// Próximo punto del camino: el más lejano al que se llega en línea recta
function guia(o, D2) {
  let i = clamp(Math.floor((o.x + HX) / CE), 0, NX - 1), j = clamp(Math.floor((o.z + HZ) / CE), 0, NZ - 1), best = null;
  for (let n = 0; n < 7; n++) { let m = LIB[j * NX + i] ? D2[j * NX + i] : 1e6, t = null; for (const [a, b] of VEC) { const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= NX || v >= NZ) continue; const w = D2[v * NX + u]; if (w < m) { m = w; t = [u, v]; } } if (!t) break; [i, j] = t; const p = [cx(i), cz(j)]; if (!best || recta(o.x, o.z, p[0], p[1])) best = p; else break; }
  return best;
}
const empuja = (r, R) => { for (const [a, b, w, d] of WALLS) { const px = clamp(r.x, a - w / 2, a + w / 2), pz = clamp(r.z, b - d / 2, b + d / 2), dx = r.x - px, dz = r.z - pz, l = Math.hypot(dx, dz); if (l >= R) continue; if (l > 0.001) { r.x = px + (dx / l) * R; r.z = pz + (dz / l) * R; } else if (w < d) r.x = a + Math.sign(r.x - a || 1) * (w / 2 + R); else r.z = b + Math.sign(r.z - b || 1) * (d / 2 + R); } for (const [x, z, d] of BLOCK) fuera(r, x, z, d + R - 0.02); r.x = clamp(r.x, -HX + 0.45, HX - 0.45); r.z = clamp(r.z, -HZ + 0.4, HZ + 0.1); };

// ---------- Museo de noche: todo se pinta de día y un filtro lo deja a oscuras menos donde da la luz ----------
function museum(S) {
  const clock = { value: 0 }, U = { uL: { value: 0 }, uR: { value: 0 } };
  const noche = (m) => {
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U); s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      s.fragmentShader = 'uniform float uL; uniform float uR; varying vec3 vW;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
 vec3 dark = vec3(0.27, 0.30, 0.60) + vec3(0.36, 0.0, 0.0) * uR; diffuseColor.rgb *= mix(dark, vec3(1.05, 1.03, 0.98), uL);`);
    };
    m.customProgramCacheKey = () => 'museo'; return m;
  };
  const sun = { key: [-0.3, 0.8, 0.5], keyCol: '#fff4e0', sky: '#d4d2f0', gnd: '#8a7f98', k: 0.7 }, B = bag(sun);
  const fl = new THREE.Mesh(SUELO(HX * 2 + 0.8, HZ * 2 + 0.8), noche(skin(paint(1536, 945, (c, w, h) => {
    const k = w / (HX * 2 + 0.8), X = (x) => w / 2 + x * k, Z = (z) => h / 2 + z * k, R = rng(8), marm = (x, z, l, col) => { c.fillStyle = col; c.fillRect(X(x), Z(z), l * k + 1, l * k + 1); c.strokeStyle = 'rgba(90,70,110,.2)'; c.lineWidth = 2; c.beginPath(); c.moveTo(X(x) + 8, Z(z + l * 0.8)); c.bezierCurveTo(X(x + l * 0.3), Z(z + l * (0.2 + R() * 0.4)), X(x + l * 0.6), Z(z + l * 0.7), X(x + l) - 8, Z(z) + 8); c.stroke(); c.strokeStyle = 'rgba(60,40,80,.28)'; c.strokeRect(X(x), Z(z), l * k, l * k); };
    // Galería del fondo en azul, salón central en crema y salas de los lados con parqué
    for (let i = 0; i < 18; i++) for (let j = 0; j < 4; j++) marm(-10.4 + i * 1.16, -6.4 + j * 1.16, 1.16, (i + j) % 2 ? '#e6ecff' : '#8f9fdc');
    for (let i = 0; i < 9; i++) for (let j = 0; j < 8; j++) marm(-5 + i * 1.12, -2.1 + j * 1.12, 1.12, (i + j) % 2 ? '#fbf0dc' : '#d79a8c');
    for (const s of [-1, 1]) { const x0 = s < 0 ? -10.4 : 4.95; for (let i = 0; i < 12; i++) for (let j = 0; j < 7; j++) { c.fillStyle = ['#c98a52', '#b9783f', '#d79a5e', '#c17f47'][Math.floor(R() * 4)]; const y = -2.1 + j * 1.4 - (i % 2) * 0.7; c.fillRect(X(x0 + i * 0.4545), Math.max(Z(-2.1), Z(y)), 0.4545 * k, Math.max(0, Math.min(Z(y + 1.4), h) - Math.max(Z(-2.1), Z(y)))); c.strokeStyle = 'rgba(70,35,15,.45)'; c.lineWidth = 2; c.strokeRect(X(x0 + i * 0.4545), Math.max(Z(-2.1), Z(y)), 0.4545 * k, 1.4 * k); } }
    // Alfombras: la roja larga de la galería y la redonda de la Moneda Dorada
    const alf = (x, z, a, b) => { c.fillStyle = '#a8324f'; c.fillRect(X(x), Z(z), a * k, b * k); c.strokeStyle = '#ffd23f'; c.lineWidth = 6; c.strokeRect(X(x) + 9, Z(z) + 9, a * k - 18, b * k - 18); c.fillStyle = 'rgba(255,210,63,.55)'; for (let i = 0.6; i < Math.max(a, b) - 0.3; i += 0.9) { const u = a > b ? X(x + i) : X(x + a / 2), v = a > b ? Z(z + b / 2) : Z(z + i); c.beginPath(); c.moveTo(u, v - 11); c.lineTo(u + 11, v); c.lineTo(u, v + 11); c.lineTo(u - 11, v); c.fill(); } }; alf(-9.4, -3.3, 18.8, 0.9); alf(-0.75, 2.7, 1.5, 3.7);
    c.fillStyle = '#8a3b52'; c.beginPath(); c.arc(X(0), Z(STATUE[1]), 2.1 * k, 0, 7); c.fill(); c.strokeStyle = '#ffd23f'; c.lineWidth = 9; for (const q of [1.95, 1.6]) { c.beginPath(); c.arc(X(0), Z(STATUE[1]), q * k, 0, 7); c.stroke(); }
    // Sombra al pie de paredes, columnas y vitrinas
    for (const [x, z, a, b] of WALLS) { c.fillStyle = 'rgba(30,15,50,.32)'; c.fillRect(X(x - a / 2 - 0.12), Z(z - b / 2 - 0.05), (a + 0.3) * k, (b + 0.4) * k); } for (const [x, z, q] of BLOCK) { const g = c.createRadialGradient(X(x), Z(z), q * k * 0.6, X(x), Z(z), q * k * 1.45); g.addColorStop(0, 'rgba(30,15,50,.42)'); g.addColorStop(1, 'rgba(30,15,50,0)'); c.fillStyle = g; c.beginPath(); c.arc(X(x), Z(z), q * k * 1.45, 0, 7); c.fill(); }
    c.strokeStyle = '#8a3b52'; c.lineWidth = 16; c.strokeRect(10, 10, w - 20, h - 20); c.strokeStyle = '#ffd23f'; c.lineWidth = 4; c.strokeRect(24, 24, w - 48, h - 48);
  }))));
  S.add(fl);
  // Pared del fondo con cuadros de animales, balcón del vigilante y ventanal con luna
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(HX * 2 + 1.4, 3.1), noche(skin(paint(1730, 251, (c, w, h) => {
    c.fillStyle = '#7d4fae'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 44) { c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(x, 0, 22, h); } c.fillStyle = '#5a3387'; c.fillRect(0, h - 44, w, 44); c.fillStyle = '#ffd23f'; c.fillRect(0, h - 48, w, 5);
    const F = ['#8fd6ff', '#ffc97a', '#9be8a4', '#ff9fc0', '#d9c2ff', '#ffe58a'], face = (x, y, r, col, k) => { c.fillStyle = col; c.strokeStyle = '#1d1b3a'; c.lineWidth = 5; for (const s of [-1, 1]) { c.beginPath(); if (k % 3 === 0) c.ellipse(x + s * r * 0.85, y - r * 0.55, r * 0.3, r * 0.5, s * 0.5, 0, 7); else if (k % 3 === 1) { c.moveTo(x + s * r * 0.3, y - r * 0.8); c.lineTo(x + s * r * 0.8, y - r * 1.35); c.lineTo(x + s * r * 0.95, y - r * 0.4); } else c.arc(x + s * r * 0.7, y - r * 0.75, r * 0.32, 0, 7); c.fill(); c.stroke(); } c.beginPath(); c.ellipse(x, y, r, r * 0.92, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#1d1b3a'; for (const s of [-1, 1]) { c.beginPath(); c.arc(x + s * r * 0.36, y - r * 0.1, r * 0.11, 0, 7); c.fill(); } c.beginPath(); c.arc(x, y + r * 0.25, r * 0.13, 0, 7); c.fill(); };
    for (let j = 0; j < 7; j++) { const i = j % 6, x = 148 + j * 239, y = 104; c.fillStyle = '#d99a2b'; c.fillRect(x - 78, y - 84, 156, 168); c.fillStyle = '#ffe08a'; c.fillRect(x - 70, y - 76, 140, 152); c.fillStyle = F[i]; c.fillRect(x - 58, y - 64, 116, 128); c.save(); c.beginPath(); c.rect(x - 58, y - 64, 116, 128); c.clip(); c.fillStyle = ['#ff3d7f', '#3f8cff', '#9b5cff', '#2fcf76', '#ff8a2a', '#18c8c8'][i]; c.beginPath(); c.ellipse(x, y + 76, 50, 42, 0, 0, 7); c.fill(); face(x, y + 6, 38, ['#c9a26b', '#fff3df', '#8ad05a', '#b9bdd6', '#d9995a', '#ffffff'][i], i); c.restore(); }
  }))));
  wall.position.set(0, 1.55, -HZ - 0.4); S.add(wall);
  B.add(cbox(HX * 2 + 2.2, 0.26, 2.4, 0.08), '#fff0d6', [0, 3.2, -HZ - 1.5]).add(cbox(HX * 2 + 2.2, 0.16, 0.2, 0.05), '#ffd23f', [0, 4, -HZ - 0.5]);
  for (let i = -HX; i <= HX; i++) B.add(turned([[0.09, 0], [0.05, 0.1], [0.11, 0.32], [0.05, 0.56], [0.09, 0.66]], 8), '#fff0d6', [i, 3.33, -HZ - 0.5]);
  for (const s of [-1, 1]) {
    B.add(cbox(0.5, 1.5, HZ * 2 + 1.2, 0.1), '#7d4fae', [s * (HX + 0.55), 0.6, 0], 1, null, { low: '#4c2a78' }).add(cbox(0.66, 0.16, HZ * 2 + 1.3, 0.05), '#ffd23f', [s * (HX + 0.55), 1.4, 0]);
    B.add(turned([[0, 0], [0.42, 0], [0.42, 0.14], [0.2, 0.3], [0.5, 0.9], [0.56, 1.2], [0.4, 1.3], [0.42, 1.4], [0, 1.4]], 18), '#3fa7e8', [s * (HX - 0.5), 0, -HZ + 0.05]);
  }
  // Columnas con aro, vitrinas y la gran estatua de la Moneda Dorada
  for (const [x, z] of COLS) B.add(cbox(1.1, 0.24, 1.1, 0.06), '#e9dcc4', [x, 0.12, z]).add(new THREE.CylinderGeometry(0.4, 0.46, 1, 16), '#fff5e4', [x, 0.7, z]).add(D.ring, '#ffd23f', [x, 0.46, z], [0.46, 0.46, 0.9], [Math.PI / 2, 0, 0]).add(cbox(0.96, 0.2, 0.96, 0.06), '#e9dcc4', [x, 1.28, z]).add(D.ball, '#5cc46a', [x, 1.62, z], [0.44, 0.36, 0.44]);
  for (const [x, z] of SPOTS) B.add(turned([[0, 0], [0.5, 0], [0.5, 0.12], [0.34, 0.2], [0.3, 0.66], [0.46, 0.76], [0.46, 0.88], [0, 0.88]], 16), '#f3e6d0', [x, 0, z]).add(new THREE.CylinderGeometry(0.4, 0.4, 0.08, 16), '#c2325a', [x, 0.92, z]);
  B.add(new THREE.CylinderGeometry(1.15, 1.25, 0.5, 24), '#e9dcc4', [0, 0.25, STATUE[1]]).add(new THREE.CylinderGeometry(0.85, 0.95, 0.4, 24), '#fff5e4', [0, 0.7, STATUE[1]]).add(new THREE.CylinderGeometry(0.95, 0.95, 0.24, 30), '#ffc21f', [0, 1.85, STATUE[1]], 1, [Math.PI / 2, 0, 0]).add(new THREE.TorusGeometry(0.86, 0.09, 8, 30), '#ffe58a', [0, 1.85, STATUE[1] + 0.14]).add(new THREE.TorusGeometry(0.42, 0.08, 8, 24), '#e8971a', [0, 1.8, STATUE[1] + 0.15]).add(D.cone, '#e8971a', [-0.3, 2.28, STATUE[1] + 0.14], [0.13, 0.34, 0.08], [0, 0, 0.35]).add(D.cone, '#e8971a', [0.3, 2.28, STATUE[1] + 0.14], [0.13, 0.34, 0.08], [0, 0, -0.35]);
  // Paredes que dividen la sala, con cuadros, zócalo y remate dorado; en las puntas, bolas de latón
  for (const [x, z, w, d] of WALLS) {
    const ho = w > d, l = ho ? w : d; B.add(cbox(w, 0.78, d, 0.04), '#8f63c4', [x, 0.39, z], 1, null, { low: '#4c2a78' }).add(cbox(w + 0.1, 0.16, d + 0.1, 0.03), '#4a2a72', [x, 0.08, z]).add(cbox(w + 0.14, 0.11, d + 0.14, 0.04), '#ffd23f', [x, 0.82, z]);
    for (const q of [-1, 1]) B.add(D.ball, '#ffe58a', ho ? [x + q * (l / 2 - 0.16), 1, z] : [x, 1, z + q * (l / 2 - 0.16)], 0.17); const n = Math.max(1, Math.round(l / 1.15));
    for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * 1.15, col = ['#8fd6ff', '#ffc97a', '#9be8a4', '#ff9fc0'][(i + Math.round(Math.abs(x))) % 4]; if (ho) B.add(cbox(0.8, 0.5, 0.05, 0.02), '#d99a2b', [x + u, 0.44, z + d / 2 + 0.02]).add(cbox(0.64, 0.36, 0.05, 0.02), col, [x + u, 0.44, z + d / 2 + 0.04]).add(D.dot, '#5a3387', [x + u, 0.38, z + d / 2 + 0.07], [0.13, 0.12, 0.03]).add(D.cone, '#fff3df', [x + u + 0.15, 0.42, z + d / 2 + 0.07], [0.09, 0.2, 0.02]); else for (const q of [-1, 1]) B.add(cbox(0.05, 0.5, 0.8, 0.02), '#d99a2b', [x + q * (w / 2 + 0.02), 0.44, z + u]).add(cbox(0.05, 0.36, 0.64, 0.02), col, [x + q * (w / 2 + 0.04), 0.44, z + u]); }
  }
  // Cordones: alrededor de la Moneda Dorada y a lo largo de la entrada
  const cord = (P, cerr) => P.forEach(([x, z], i) => { B.add(D.pole, '#ffd23f', [x, 0.4, z], [0.045, 0.8, 0.045]).add(D.ball, '#ffe58a', [x, 0.84, z], 0.09).add(D.cyl, '#d99a2b', [x, 0.04, z], [0.16, 0.08, 0.16]); const n = P[i + 1] || (cerr && P[0]); if (n) B.add(tube([[x, 0.74, z], [(x + n[0]) / 2, 0.46, (z + n[1]) / 2], [n[0], 0.74, n[1]]], 0.05, 8, 5), '#c2325a'); });
  cord([0, 1, 2, 3, 4, 5].map((i) => { const a = Math.PI * 0.5 + 0.5 + (i / 5) * (Math.PI * 2 - 1); return [Math.cos(a) * 1.5, STATUE[1] + Math.sin(a) * 1.5]; })); cord([-6.6, -5, -3.4, -1.8].map((x) => [x, HZ + 0.36])); cord([1.8, 3.4, 5, 6.6].map((x) => [x, HZ + 0.36]));
  // Armaduras, jarrones, bancos, plantas y cajas de embalar pegados a las paredes
  for (const [x, col] of [[-7.9, '#c6cfe2'], [-3.2, '#e2c07a'], [3.2, '#c6cfe2'], [7.9, '#e2c07a']]) B.add(cbox(0.7, 0.16, 0.5, 0.04), '#4a2a72', [x, 0.08, -6.15]).add(D.ball, col, [x, 0.95, -6.15], [0.28, 0.36, 0.2]).add(D.ball, col, [x, 1.48, -6.13], [0.18, 0.21, 0.18]).add(cbox(0.24, 0.05, 0.05), '#1d1b3a', [x, 1.5, -5.95]).add(D.cone, '#ff3d7f', [x, 1.8, -6.18], [0.09, 0.34, 0.16]).add(D.pole, '#8a5a3a', [x + 0.4, 0.95, -6.05], [0.035, 1.9, 0.035]).add(D.cone, '#e4e9f5', [x + 0.4, 2, -6.05], [0.09, 0.3, 0.05]).add(D.cyl, col, [x - 0.11, 0.38, -6.15], [0.09, 0.5, 0.09]).add(D.cyl, col, [x + 0.11, 0.38, -6.15], [0.09, 0.5, 0.09]).add(D.ball, col, [x - 0.3, 1.18, -6.13], 0.12).add(D.ball, col, [x + 0.3, 1.18, -6.13], 0.12);
  for (const s of [-1, 1]) {
    B.add(cbox(0.42, 0.14, 2, 0.05), '#c2325a', [s * (HX - 0.02), 0.46, 1.6]); for (const z of [0.8, 2.4]) B.add(cbox(0.34, 0.4, 0.12, 0.03), '#d99a2b', [s * (HX - 0.02), 0.2, z]);
    B.add(turned([[0, 0], [0.34, 0], [0.42, 0.5], [0.36, 0.56], [0, 0.5]], 12), '#c9703f', [s * (HX - 0.1), 0, 3.7]); for (let i = 0; i < 9; i++) B.add(D.cone, i % 2 ? '#3fae62' : '#57c878', [s * (HX - 0.1) + Math.cos(i * 0.7) * 0.2, 0.95, 3.7 + Math.sin(i * 0.7) * 0.2], [0.09, 1, 0.05], [Math.sin(i * 0.7) * 0.6, 0, -Math.cos(i * 0.7) * 0.6]);
    for (const [x, z, k, a] of [[5.5, 5.9, 0.8, 0.2], [4.6, 6, 0.55, -0.3]]) B.add(cbox(k, k, k, 0.03), '#d6a05c', [s * x, k / 2, z + 0.25], 1, [0, a, 0]).add(cbox(k * 1.04, 0.1, k * 1.04, 0.02), '#a87238', [s * x, k * 0.5, z + 0.25], 1, [0, a, 0]);
  }
  // En el balcón: esqueleto de dinosaurio, sarcófago, bola del mundo y catalejo
  const N = bag({ ...sun, k: 0.8 }), bone = '#fff6e0', DX = -5.6, DZ = -HZ - 1.7; for (const [x, w] of [[DX, 5], [5.6, 4.4]]) N.add(cbox(w, 0.2, 1.3, 0.05), '#6a4bb0', [x, 3.42, DZ]).add(cbox(w + 0.12, 0.07, 1.42, 0.03), '#ffd23f', [x, 3.52, DZ]);
  N.add(tube([[DX - 2.4, 4.1, DZ], [DX - 1.4, 4.5, DZ], [DX - 0.2, 5, DZ], [DX + 0.8, 5.4, DZ], [DX + 1.3, 6.1, DZ]], 0.1, 22, 7), bone); for (let i = 0; i < 6; i++) N.add(new THREE.TorusGeometry(0.42 - Math.abs(i - 2) * 0.05, 0.045, 5, 12, Math.PI * 1.5), bone, [DX - 0.7 + i * 0.27, 4.55 + i * 0.09, DZ], 1, [0, Math.PI / 2, 0]); for (let i = 0; i < 6; i++) N.add(D.dot, bone, [DX - 2.2 + i * 0.3, 4.2 + i * 0.09, DZ], 0.13);
  N.add(cbox(0.95, 0.42, 0.44, 0.12), bone, [DX + 1.65, 6.32, DZ]).add(cbox(0.75, 0.13, 0.36, 0.05), bone, [DX + 1.72, 5.98, DZ], 1, [0, 0, -0.22]).add(D.dot, '#2d2a78', [DX + 1.6, 6.4, DZ + 0.22], [0.11, 0.12, 0.05]); for (let i = 0; i < 5; i++) N.add(D.cone, '#ffffff', [DX + 1.44 + i * 0.15, 6.1, DZ + 0.19], [0.05, 0.13, 0.05], [Math.PI, 0, 0]); for (const s of [-1, 1]) N.add(tube([[DX - 0.5, 4.8, DZ + s * 0.25], [DX - 0.1, 4.2, DZ + s * 0.35], [DX - 0.5, 3.6, DZ + s * 0.35], [DX - 0.1, 3.58, DZ + s * 0.35]], 0.09, 12, 6), bone).add(tube([[DX + 0.75, 5.1, DZ + s * 0.3], [DX + 1.05, 4.8, DZ + s * 0.35], [DX + 1.3, 4.9, DZ + s * 0.35]], 0.05, 6, 5), bone);
  N.add(cbox(1.05, 2.1, 0.55, 0.2), '#ffd23f', [4.6, 4.6, DZ]).add(cbox(0.86, 1.86, 0.56, 0.16), '#3f8cff', [4.6, 4.55, DZ + 0.05]).add(D.ball, '#ffe0a8', [4.6, 5.25, DZ + 0.3], [0.27, 0.3, 0.1]); for (let i = 0; i < 4; i++) N.add(cbox(0.9, 0.08, 0.06, 0.02), '#ffe58a', [4.6, 3.95 + i * 0.27, DZ + 0.33]); for (const s of [-1, 1]) N.add(D.dot, '#1d1b3a', [4.6 + s * 0.1, 5.29, DZ + 0.4], [0.035, 0.05, 0.02]);
  N.add(D.ball, '#4fb4e8', [6.5, 4.5, DZ], 0.5).add(D.dot, '#5cc46a', [6.38, 4.62, DZ + 0.36], [0.24, 0.18, 0.12]).add(D.dot, '#5cc46a', [6.72, 4.32, DZ + 0.36], [0.16, 0.18, 0.1]).add(new THREE.TorusGeometry(0.6, 0.05, 6, 24), '#d99a2b', [6.5, 4.5, DZ], 1, [0, 0, 0.4]).add(D.pole, '#8a5a3a', [6.5, 3.75, DZ], [0.07, 0.6, 0.07]); const nm = noInk(new THREE.MeshBasicMaterial({ vertexColors: true, color: '#8f96e6' })); nm.userData.outlineParameters = { thickness: 0.0024, color: [0.07, 0.06, 0.18], alpha: 1, visible: true }; const Nm = new THREE.Mesh(N.geo(), nm); Nm.matrixAutoUpdate = false; S.add(Nm);
  // Luz de luna por los ventanales y sirenas rojas que giran cuando avisan de las luces
  const haces = beams([[[-10.4, 4.2, -3], [-7.4, 0, 0.4], 0.35, 1.5, '#7f94ff', 0.12], [[10.4, 4.2, -3], [7.4, 0, 0.4], 0.35, 1.5, '#7f94ff', 0.12], [[-3, 9, -9], [-1, 0, -3.6], 0.6, 1.7, '#7f94ff', 0.08]]); S.add(haces, glows([[-7.4, 0.03, 0.4, 4.4, 3.4, '#6f86ff', 0.5], [7.4, 0.03, 0.4, 4.4, 3.4, '#6f86ff', 0.5], [-1, 0.03, -3.6, 4.6, 3, '#6f86ff', 0.4]], undefined, { floor: true }));
  const SIR = [[-HX - 0.5, -2.1], [HX + 0.5, -2.1], [-4.95, 0.3], [4.95, 0.3]]; for (const [x, z] of SIR) B.add(D.cyl, '#2b2560', [x, 1.58, z], [0.2, 0.14, 0.2]).add(new THREE.SphereGeometry(0.17, 12, 8, 0, 7, 0, Math.PI / 2), '#ff4b5c', [x, 1.65, z]); const sir = glows(SIR.map(([x, z]) => [x, 1.75, z + 0.2, 2.6, 2.6, '#ff2f4a', 0.9]), undefined, { op: 0 }); S.add(sir);
  // Ventanas de escape: alfombra verde con flecha y marco
  const rug = paint(256, 256, (c) => { c.fillStyle = '#1f9d5a'; c.beginPath(); c.arc(128, 128, 122, 0, 7); c.fill(); c.strokeStyle = '#d8ffe4'; c.lineWidth = 9; c.beginPath(); c.arc(128, 128, 106, 0, 7); c.stroke(); c.fillStyle = '#d8ffe4'; c.beginPath(); c.moveTo(128, 196); c.lineTo(66, 124); c.lineTo(104, 124); c.lineTo(104, 62); c.lineTo(152, 62); c.lineTo(152, 124); c.lineTo(190, 124); c.fill(); });
  const rm = noInk(new THREE.MeshBasicMaterial({ map: rug, transparent: true, depthWrite: false })); const rugs = EXITS.map(([x, z]) => { const m = new THREE.Mesh(SUELO(EXIT * 2, EXIT * 2), rm); m.position.set(x, 0.02, z - 0.1); S.add(m); return m; });
  for (const [x] of EXITS) { for (const s of [-1, 1]) B.add(cbox(0.22, 0.9, 0.3, 0.05), '#fff0d6', [x + s * 1.05, 0.4, HZ + 0.5]); }
  const m = noche(new THREE.MeshBasicMaterial({ vertexColors: true })); m.userData.outlineParameters = { thickness: 0.0028, color: [0.07, 0.06, 0.18], alpha: 1, visible: true };
  const st = new THREE.Mesh(B.geo(), m); st.matrixAutoUpdate = false; S.add(st);
  // Noche tras el balcón
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(56, 18.2), skin(paint(1024, 333, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0d1040'); g.addColorStop(1, '#2d2a78'); c.fillStyle = g; c.fillRect(0, 0, w, h); const R = rng(5); for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(255,255,255,${0.3 + R() * 0.7})`; c.beginPath(); c.arc(R() * w, R() * h * 0.8, 0.8 + R() * 1.6, 0, 7); c.fill(); } c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(w * 0.74, h * 0.3, 40, 0, 7); c.fill(); c.fillStyle = '#e8d79a'; for (const [x, y, r] of [[-12, -8, 9], [14, 10, 7], [4, -20, 5]]) { c.beginPath(); c.arc(w * 0.74 + x, h * 0.3 + y, r, 0, 7); c.fill(); } c.fillStyle = '#17164a'; for (let i = 0; i < 26; i++) { const x = i * 42, bh = 40 + R() * 90; c.fillRect(x, h - bh, 38, bh); c.save(); c.fillStyle = '#ffd98a'; for (let k = 0; k < 5; k++) if (R() < 0.5) c.fillRect(x + 6 + R() * 24, h - bh + 8 + R() * (bh - 16), 5, 7); c.restore(); } })));
  sky.position.set(0, 7.4, -HZ - 5); S.add(sky);
  S.add(motes(clock, { n: 34, box: [-HX, HX, 0.3, 3.4, -HZ, HZ], size: [0.02, 0.05], cols: ['#bcd4ff', '#ffffff'], alpha: 0.5 }));
  return { clock, U, rugs, rm, sir, st, fuera: [haces, wall, Nm, sky] };
}

export async function play(stage, info) {
  css(); estilo();
  const { pl, teams, mg } = info, S = stage.scene, VR = mg.vr === 1, ESP = info.espejo, TRES = mg.tm[1].length > 2, bossId = mg.tm[0][0], lv = [0, 2].includes(mg.lv) ? mg.lv : 1, lvOf = (p) => (!p.bot || p.away ? 1 : lv);
  stage.dentro = true; S.background = new THREE.Color('#14133a');
  const lights = S.children.filter((l) => l.isLight).map((l) => [l, l.intensity, l.color.clone(), l.groundColor?.clone()]);
  const world = new THREE.Group(); S.add(world);
  const set = museum(world), splat = splats(stage), warn = aviso(stage), hemi = lights.find(([l]) => l.isHemisphereLight)[0], dir = lights.find(([l]) => l.isDirectionalLight)[0];
  // ---------- Vigilante, en el balcón ----------
  const bossP = pl.find((p) => p.id === bossId), boss = buildAnimal({ ...bossP, h: 'no', au: 'no' });
  { const h = new THREE.Group(), n = toon('#2b3a86'); h.add(mesh(G.cyl, n, [0, 0.16, 0], [0.42, 0.2, 0.42]), mesh(G.cyl, toon('#1d1b3a'), [0, 0.05, 0.22], [0.36, 0.05, 0.34]), mesh(G.sphere, toon('#ffd23f'), [0, 0.18, 0.4], [0.1, 0.1, 0.05])); h.position.set(0, 0.42, 0); h.rotation.x = -0.08; fuse(h); boss.userData.head.add(h); }
  boss.position.set(0, 3.33, -HZ - 1.1); world.add(boss); const bTag = nameTag(bossP.nm, '#ffd23f', 0.62); bTag.position.set(0, 2.55, 0); boss.add(bTag);
  const X = { al: 5, st: 0, t: 0, seq: null, want: 0, tk: TMAX, tr: [], tw: 3, bot: () => bossP.bot };   // al: segundos hasta poder dar las luces; st: 0 nada, 1 aviso, 2 encendidas
  // ---------- Joyas ----------
  const gemG = new THREE.OctahedronGeometry(0.3, 0).scale(1, 1.15, 1), gemM = GEMS.map((c) => flat(c)), NEED = (TRES ? 14 : 10) + (VR ? (TRES ? 2 : 1) : 0), NG = TRES ? 6 : 5, PENA = TRES ? 3 : 2.2, MUERTE = 5;   // segundos fuera: si te pilla la luz y si caes en una trampa
  const halo = glows([[0, 0, 0, 1.7, 1.7, '#ffffff', 0.5]]).geometry, haloM = GEMS.map((c) => noInk(new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, map: glowMap() })));
  function glowMap() { return (glowMap.t ||= paint(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); })); }
  const raysG = glows([[0, 0, 0, 2.6, 2.6, '#ffd23f', 0.9]]).geometry;
  const cases = SPOTS.map(([x, z], i) => { const c = i % 5, g = new THREE.Group(), h = new THREE.Mesh(halo, haloM[c]); g.add(new THREE.Mesh(gemG, gemM[c]), h); g.position.set(x, 1.4, z); world.add(g); return { x, z, c, c0: c, g, on: false, t: 0, zo: ZONA(i), f: null }; });
  // Casi todas salen al fondo; en medio y a la entrada, una como mucho. En la sorpresa, algunas son de oro y valen el doble
  const refill = () => {
    let n = NG - cases.filter((c) => c.on).length;
    while (n-- > 0) {
      const z = [0, 1, 2].map((k) => cases.filter((c) => c.on && c.zo === k).length), off = cases.filter((c) => !c.on && c.t <= 0 && (c.zo === 0 || z[c.zo] < 1)); if (!off.length) return; const c = off[Math.floor(Math.random() * off.length)];
      const oro = VR && c.zo === 0 && cases.filter((q) => q.on && q.c === ORO).length < 2 && Math.random() < 0.45; c.c = oro ? ORO : c.c0; c.g.children[0].material = gemM[c.c]; c.g.children[0].scale.setScalar(oro ? 1.4 : 1); c.g.children[1].material = haloM[c.c]; c.g.children[1].geometry = oro ? raysG : halo; c.on = true; c.pop = 0;
    }
  };
  // ---------- Ladrones ----------
  const cepoB = bag({ k: 0.8, sky: '#d4d2f0', gnd: '#8a7f98' }); cepoB.add(new THREE.TorusGeometry(0.62, 0.09, 7, 22), '#8f97ad', [0, 0.1, 0], 1, [Math.PI / 2, 0, 0]); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; cepoB.add(D.cone, '#eef2fb', [Math.cos(a) * 0.56, 0.32, Math.sin(a) * 0.56], [0.1, 0.42, 0.1], [Math.sin(a) * -0.5, 0, Math.cos(a) * 0.5]); } cepoB.add(D.cyl, '#ff4b5c', [0, 0.05, 0], [0.42, 0.06, 0.42]); const cepoG = cepoB.geo(), cepoM = new THREE.MeshBasicMaterial({ vertexColors: true });
  const stone = toon('#b3abc9'), stoneD = toon('#8d86a8');
  const rig = mg.tm[1].map((id, i) => {
    const p = pl.find((q) => q.id === id), a = buildAnimal({ ...p, e: 'no', au: 'no' }), tag = nameTag(p.nm, p.co, 0.5); a.scale.setScalar(0.84); tag.position.y = 2.45; a.add(tag); world.add(a);
    const mk = new THREE.Group(); mk.add(mesh(G.sphere, toon('#1d1b3a'), [0, 0.12, 0.1], [0.5, 0.13, 0.44])); for (const s of [-1, 1]) mk.add(mesh(G.sphere, flat('#ffffff', { outline: false }), [s * 0.18, 0.13, 0.5], [0.09, 0.09, 0.05]), mesh(G.sphere, flat('#1d1b3a', { outline: false }), [s * 0.18, 0.13, 0.54], [0.045, 0.05, 0.03])); a.userData.head.add(mk);
    const base = mesh(G.cyl, stoneD, [0, 0.1, 0], [0.62, 0.22, 0.62]); base.visible = false; a.add(base);
    const mats = []; a.traverse((o) => { if (o.isMesh && o !== base) mats.push([o, o.material]); });
    const gem = new THREE.Mesh(gemG, gemM[0]); gem.position.set(0, 2.15, 0); gem.visible = false; a.add(gem);
    const bar = new THREE.Group(), bk = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.86, 28).rotateX(-Math.PI / 2), noInk(new THREE.MeshBasicMaterial({ color: '#1d1b3a', transparent: true, opacity: 0.6, depthWrite: false }))), fg = new THREE.Mesh(new THREE.BufferGeometry(), noInk(new THREE.MeshBasicMaterial({ color: '#ff3d5a', depthWrite: false, side: THREE.DoubleSide }))); bar.add(bk, fg); bar.visible = false; world.add(bar);
    // Barra de estatua encima de la cabeza, estrellas de mareo y cepo
    const est = new THREE.Group(), pla = (w, h, c, z) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(z ? w / 2 : 0, 0, 0), noInk(new THREE.MeshBasicMaterial({ color: c, depthTest: false, depthWrite: false, transparent: true }))); q.renderOrder = 20 + z; q.position.x = z ? -w / 2 : 0; est.add(q); return q; }; pla(1.32, 0.27, '#1d1b3a', 0); pla(1.2, 0.15, '#4a4478', 1); const ef = pla(1.2, 0.15, '#c9bcff', 2); est.visible = false; world.add(est);
    const st3 = new THREE.Group(); for (let k = 0; k < 3; k++) st3.add(mesh(G.sphere, flat('#ffd23f'), [Math.cos(k * 2.09) * 0.5, 0, Math.sin(k * 2.09) * 0.5], 0.1)); st3.position.y = 2.05; st3.visible = false; a.add(st3); const cepo = new THREE.Mesh(cepoG, cepoM); cepo.visible = false; world.add(cepo);
    return { p, i, a, base, mats, gem, bar, fg, est, ef, st3, cepo, mar: 0, fk: -1, x: 0, z: 0, vx: 0, vz: 0, ix: 0, iz: 0, h: 0, en: STAT, st: false, stk: 0, ex: 0, carry: -1, out: 0, inv: 0, run: 0, face: 0, got: 0, caught: 0, dec: null, tx: null, swt: 0 };
  });
  const byPid = new Map(rig.map((r) => [r.p.id, r])), animals = new Map([[bossId, boss], ...rig.map((r) => [r.p.id, r.a])]);
  info.quien = (id) => byPid.get(id);
  const place = (r, k = r.i % 2) => { const [x, z] = EXITS[k]; Object.assign(r, { x: x + (r.i === 2 ? (k ? -0.9 : 0.9) : 0), z: z - 0.5, vx: 0, vz: 0, ex: 0, carry: -1, out: 0, inv: 0.6, st: false, mar: 0, wp: null }); };
  // ---------- Robot vigilante (solo en la versión sorpresa) ----------
  const RB = { on: false, cd: 6, t: 0, x: 0, z: 0, vx: 0, vz: 0, d2: null, dt: 0, g: null }; if (VR) { const g = new THREE.Group(); g.add(mesh(G.cyl, toon('#3b3f66'), [0, 0.2, 0], [0.5, 0.3, 0.5]), mesh(G.cyl, toon('#e9eefc'), [0, 0.68, 0], [0.42, 0.72, 0.42]), mesh(G.half, toon('#8fb4ff'), [0, 1.04, 0], [0.42, 0.42, 0.42]), mesh(G.box, toon('#1d1b3a'), [0, 1.0, 0.3], [0.56, 0.24, 0.3]), mesh(G.sphere, flat('#ff3d5a'), [0, 1.0, 0.46], [0.13, 0.1, 0.06]), mesh(G.cyl, toon('#ffd23f'), [0, 0.52, 0], [0.44, 0.1, 0.44]), mesh(G.sphere, flat('#ff3d5a'), [0, 1.52, 0], [0.13, 0.15, 0.13]), mesh(G.cyl, toon('#8f97ad'), [0.52, 0.7, 0.16], [0.07, 0.5, 0.07], [0.9, 0, 0]), mesh(G.cyl, toon('#8f97ad'), [-0.52, 0.7, 0.16], [0.07, 0.5, 0.07], [0.9, 0, 0])); RB.luz = glows([[0, 1.5, 0, 2.2, 2.2, '#ff2f4a', 0.8]]); RB.luz.matrixAutoUpdate = true; g.add(RB.luz); g.visible = false; world.add(g); RB.g = g; }
  const reset = () => { rig.forEach((r) => { place(r); r.en = STAT; r.got = r.caught = 0; r.tx = null; }); cases.forEach((c) => { c.on = false; c.t = 0; }); refill(); got = 0; X.al = COOL; X.st = 0; X.t = 0; X.tk = TMAX; X.tr = []; X.tw = rand(3, 6); RB.on = false; RB.cd = 6; warn(''); };
  stage.onResize = (asp) => { const k = clamp(1.5 / asp, 1, 2.9); stage.setCam(new THREE.Vector3(0, 15.6 * k, 16 * k), new THREE.Vector3(0, 1.5, -1.5)); };
  stage.onResize((stage.w || innerWidth) / (stage.h || innerHeight));
  // ---------- Estado ----------
  let phase = 'intro', prac = false, T0 = 0, go = false, got = 0, hudK = '', beep = 9, endL = 0, lum = 0;
  const tNow = () => (go ? (performance.now() - T0) / 1000 : 0), safe = (r) => EXITS.some(([x, z]) => Math.hypot(r.x - x, r.z - z) < EXIT);
  reset();
  const live = liveSender(info, 'mu', 100), rd = (v) => Math.round(v);
  const sendLive = (force) => live({ ph: phase, left: Math.max(0, Math.ceil(TIME - tNow())), got, need: NEED, al: X.st ? -X.st : Math.max(0, Math.ceil(X.al)), tk: Math.floor(X.tk * 100) / 100, tr: X.tr.map((q) => [rd((q.x / HX) * 100), rd((q.z / HZ) * 100)]), rb: VR ? (RB.on ? -1 : Math.max(0, Math.ceil(RB.cd))) : null, rx: RB.on ? [rd((RB.x / HX) * 100), rd((RB.z / HZ) * 100)] : null, jo: cases.map((c) => (c.on ? c.c + 1 : 0)), ru: rig.map((r) => [r.p.id, rd((r.x / HX) * 100), rd((r.z / HZ) * 100), rd(r.ex * 100), rd((r.en / STAT) * 100), r.carry + 1, r.st ? 1 : 0, r.out > 0 ? (r.cep ? 2 : 1) : 0, r.mar > 0 ? 1 : 0]) }, force);
  // Tira de abajo: las joyas que llevan y lo que falta para que el vigilante pueda dar las luces
  const bot = document.createElement('div'); bot.className = 'mubo'; bot.innerHTML = `<b>Botín</b><span>${'<i></i>'.repeat(NEED)}</span><em><u></u><q>Luces</q></em>`; stage.el.insertBefore(bot, stage.hud); const pintaBotin = () => bot.querySelectorAll('i').forEach((e, i) => e.classList.toggle('on', i < got)), luzU = bot.querySelector('u'), luzE = bot.querySelector('em');
  const drawHud = () => { const left = phase === 'go' ? Math.max(0, Math.ceil(TIME - tNow())) : phase === 'end' ? endL : TIME, ct = rig.reduce((a, r) => a + r.caught, 0), key = `${left}|${got}|${ct}|${phase}|${prac}`; if (key === hudK) return; hudK = key; pintaBotin(); scoreHud(stage, info, [ct === 1 ? '1 pillado' : `${ct} pillados`, `${Math.min(got, NEED)} de ${NEED} joyas`], `<div class="sc clock${!prac && phase === 'go' && left <= 10 ? ' hurry' : ''}">${prac ? 'Ensayo' : `${left} s`}</div>`); };
  if (MGDBG.dbg && !ESP) MGDBG.dbg.museo = { sum: () => `${got >= NEED ? 'L' : 'V'}${got}/${Math.round(performance.now() - T0) / 1000 | 0}s p${rig.reduce((q, r) => q + r.caught, 0)}`, rig, X, RB, cases, trampa: (x, z) => trampa(x, z), robot: () => robot(), luces: () => lights1(), got: () => got, phase: () => phase, now: tNow };
  const lights1 = () => { if (!go || X.st || X.al > 0) return false; if (bossP.bot) info.dedo?.sigue(bossId, [['toca', '#mulu', 220]]); X.st = 1; X.t = WARN; warn('¡LUCES! ¡Todos estatuas!'); sfx.alert(); sendLive(true); return true; };
  // Trampa: solo la ve el vigilante en su mando. No se puede poner en las alfombras verdes ni encima de una vitrina
  function trampa(x, z) { if (!go || X.tk < 1) return false; if (bossP.bot) info.dedo?.sigue(bossId, [['lleva', '#mutp', '#pqm', [x, z], 480]]); const q = { x: clamp(x, -HX, HX), z: clamp(z, -HZ, HZ), t: 0.5 }; for (let i = 0; i < 3; i++) { for (const [ex, ez] of EXITS) fuera(q, ex, ez, EXIT + 0.8); empuja(q, 0.4); } X.tk -= 1; X.tr.push(q); if (X.tr.length > TVIV) X.tr.shift(); sendLive(true); return true; }
  function robot() { if (!VR || !go || RB.on || RB.cd > 0) return false; if (bossP.bot) info.dedo?.sigue(bossId, [['toca', '#muro', 220]]); Object.assign(RB, { on: true, t: RBT, x: 0, z: -0.75, vx: 0, vz: 0, tgt: null, dt: 0 }); sfx.alert(); stage.big('¡Robot vigilante!', 'pop'); setTimeout(() => { if (stage.alive && (phase === 'go' || phase === 'prac')) stage.big(''); }, 1000); splat(0, 0.8, -0.75, '#ff3d5a', 10); sendLive(true); return true; }
  const marea = (r, txt) => { r.mar = TSTUN; r.st = false; r.vx = r.vz = 0; r.inv = 0; sfx.trap(); splat(r.x, 0.8, r.z, '#ffd23f', 9); if (txt) { stage.sub(txt); setTimeout(() => { if (stage.alive && (phase === 'go' || phase === 'prac')) stage.sub(''); }, 1400); } sendLive(true); };
  info.input = (pid, mi) => {
    if (!mi) return;
    if (pid === bossId) {
      if (mi.k !== 'mv' || X.bot()) return; const s = Number(mi.s) || 0; if (X.seq !== null && s <= X.seq) return; X.seq = s;
      if (mi.a === 2) robot(); else if (mi.a) lights1(); else if (mi.t) trampa(clamp(Number(mi.x) || 0, -1, 1) * HX, clamp(Number(mi.z) || 0, -1, 1) * HZ); return;
    }
    const r = byPid.get(pid); if (!r || r.p.bot || mi.k !== 'ml') return; r.ix = clamp(Number(mi.x) || 0, -1, 1); r.iz = clamp(Number(mi.y) || 0, -1, 1); r.h = mi.h ? 1 : 0;
  };
  info.onSeat = (pid) => { const r = byPid.get(pid); if (r) r.ix = r.iz = r.h = 0; else X.seq = null; };
  function caught(r, txt) {
    r.caught++; r.pen = r.out = txt ? MUERTE : PENA; r.st = false; r.mar = 0; sfx.trap(); splat(r.x, 1, r.z, '#ffe9a8', 10); stage.big(txt || `¡Pillado ${r.p.nm}!`, 'pop'); setTimeout(() => { if (stage.alive && phase === 'go') stage.big(''); }, 900);
    if (r.carry >= 0) { r.carry = -1; refill(); } sendLive(true);
  }
  // ---------- Bots ----------
  const FX = EXITS.map(([x, z]) => mapa(x, z, 0.8)), dist = (o, D2) => { const v = D2[clamp(Math.floor((o.z + HZ) / CE), 0, NZ - 1) * NX + clamp(Math.floor((o.x + HX) / CE), 0, NX - 1)]; return v > 1e5 ? 30 : v * CE; };
  function botThief(r, t) {
    const L = lvOf(r.p);
    if (r.carry >= 0) { if (!Array.isArray(r.tx) || t > r.swt) { const v = EXITS.map((_, i) => dist(r, FX[i])); r.k = v[0] < v[1] ? 0 : 1; r.tx = EXITS[r.k]; r.swt = t + 1.5; r.wp = null; } }
    else if (!r.tx || Array.isArray(r.tx) || t > r.swt || !r.tx.on) { r.swt = t + rand(1.6, 3); r.wp = null; const l = cases.filter((c) => c.on); r.tx = l.length ? l.reduce((m, c) => { c.f ||= mapa(c.x, c.z, 1.05); const v = dist(r, c.f) + (rig.some((o) => o !== r && o.tx === c) ? 5 : 0) - (c.c === ORO ? 4 : 0) + rand(0, 2.5); return v < m[0] ? [v, c] : m; }, [1e9, null])[1] : null; }
    const D2 = !r.tx ? FX[0] : Array.isArray(r.tx) ? FX[r.k] : r.tx.f; if (!r.wp || t > r.wt || Math.hypot(r.wp[0] - r.x, r.wp[1] - r.z) < 0.35) { r.wp = guia(r, D2) || (r.tx ? (Array.isArray(r.tx) ? r.tx : [r.tx.x, r.tx.z]) : [r.x, r.z]); r.wt = t + 0.22; }
    let dx = r.wp[0] - r.x, dz = r.wp[1] - r.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
    if (RB.on) { const ux = r.x - RB.x, uz = r.z - RB.z, u = Math.hypot(ux, uz) || 1; if (u < 2.6) { dx += (ux / u) * (2.6 - u); dz += (uz / u) * (2.6 - u); } }
    const m = Math.hypot(dx, dz) || 1; r.ix = dx / m; r.iz = dz / m; const now = performance.now();
    // Estatua, como una persona: tarda en darse cuenta, no siempre acierta y se cansa de esperar
    if (X.st === 1 && r.dec?.k !== X.n) r.dec = { k: X.n, at: now + rand(180, 560) + [170, 70, 0][L], ok: Math.random() < [0.32, 0.5, 0.72][L] };
    r.h = X.st && !safe(r) && r.dec?.ok && now > r.dec.at ? 1 : 0;
  }
  function botGuard(t, dt) {
    const L = lvOf(bossP), al = rig.filter((r) => r.out <= 0 && !safe(r));
    // Las luces tardan 10 s en volver: no las gasta en cuanto las tiene, espera a pillar a alguien con una joya en la mano (y cada vez se conforma con menos)
    if (X.al <= 0 && !X.st) {
      X.want -= dt; const v = al.filter((r) => !r.st).reduce((a, r) => a + (r.carry >= 0 ? (r.carry === ORO ? 2.4 : 1.7) : 0.6), 0), pide = [0, 2.9, 3.3][L] * (rig.length > 2 ? 1 : 0.75) + Math.min(0, X.want) * 0.75;
      if (X.want <= 0 && v >= Math.max(pide, rig.length > 1 ? 1.2 : 0.6)) { lights1(); X.want = rand(0.2, [4.5, 0.9, 0.4][L]); }
    }
    // Trampas: por delante de un ladrón (mejor si lleva joya), junto a una vitrina del fondo o en un paso estrecho
    X.tw -= dt; if (X.tk >= 1 && X.tw <= 0) {
      X.tw = rand(1, 2.6) * [2.1, 1.15, 0.8][L]; const q = Math.random(), c = cases.filter((e) => e.on && e.zo === 0), v = al.filter((r) => !r.st && Math.hypot(r.vx, r.vz) > 1), e = [1.5, 0.95, 0.55][L];
      // Por dónde va a pasar quien lleva una joya, camino de su salida
      const lleva = v.filter((r) => r.carry >= 0);
      if (lleva.length && q < [0.25, 0.55, 0.8][L]) { const r = lleva[Math.floor(Math.random() * lleva.length)], o = { x: r.x, z: r.z }, D2 = FX[dist(r, FX[0]) < dist(r, FX[1]) ? 0 : 1]; for (let m = rand(2, 3.4); m > 0;) { const w = guia(o, D2); if (!w) break; const u = Math.hypot(w[0] - o.x, w[1] - o.z); if (u < 0.05) break; const s = Math.min(u, 0.4); o.x += ((w[0] - o.x) / u) * s; o.z += ((w[1] - o.z) / u) * s; m -= s; } trampa(o.x + rand(-e, e) * 0.5, o.z + rand(-e, e) * 0.5); }
      else if (v.length && q < [0.3, 0.45, 0.6][L]) { const r = v.reduce((m, o) => (o.carry >= 0 && m.carry < 0 ? o : m), v[Math.floor(Math.random() * v.length)]), k = rand(0.8, 1.3); trampa(r.x + r.vx * k + rand(-e, e), r.z + r.vz * k + rand(-e, e)); }
      else if (c.length && q < 0.75) { const o = c[Math.floor(Math.random() * c.length)], a = rand(0.3, 2.8); trampa(o.x + Math.cos(a) * 0.95, o.z + Math.sin(a) * 0.95); }
      else { const o = PUERTAS[Math.floor(Math.random() * PUERTAS.length)]; trampa(o[0] + rand(-0.6, 0.6), o[1] + rand(-0.4, 0.4)); }
    }
    if (VR && !RB.on && RB.cd <= 0 && al.length) { RB.want = (RB.want ?? 2) - dt; if (RB.want <= 0) { robot(); RB.want = rand(0.5, 4); } }
  }
  // ---------- Física ----------
  function sim(dt) {
    const t = tNow();
    if (ESP) { for (const r of rig) { if (r.out > 0) { r.out = Math.max(0.05, r.out - dt); continue; } sigue(r, dt); r.en = r.st ? Math.max(0, r.en - dt) : Math.min(STAT, r.en + (dt * STAT) / SREC); } if (RB.on) sigue(RB, dt); return; }
    if (go) {
      if (X.st) { X.t -= dt; if (X.t <= 0) { if (X.st === 1) { X.st = 2; X.t = ON; X.n = (X.n || 0) + 1; warn(''); tone(880, 0.25, 'square', 0.12, 0, 0); sendLive(true); } else { X.st = 0; X.al = COOL; sendLive(true); } } } else X.al = Math.max(0, X.al - dt * (prac ? 2 : 1));
      if (X.bot()) botGuard(t, dt);
      X.tk = Math.min(TMAX, X.tk + dt / TCD); for (const q of X.tr) q.t -= dt;
      // El robot sale del pedestal, persigue al ladrón más cercano que no sea estatua y, si lo toca, lo deja mareado y sin joya
      if (RB.on) {
        RB.t -= dt; RB.dt -= dt; const c = rig.filter((r) => r.out <= 0 && !r.st && !(r.mar > 0) && !safe(r)); if (RB.dt <= 0) { RB.dt = 0.25; RB.tgt = c.length ? c.reduce((m, r) => { const v = Math.hypot(r.x - RB.x, r.z - RB.z); return v < m[0] ? [v, r] : m; }, [1e9, null])[1] : null; RB.wp = RB.tgt ? guia(RB, mapa(RB.tgt.x, RB.tgt.z, 0.75)) || [RB.tgt.x, RB.tgt.z] : null; }
        const w = RB.wp, l = w ? Math.hypot(w[0] - RB.x, w[1] - RB.z) || 1 : 1, sp = w && l > 0.08 ? 3.05 : 0; RB.vx += (w ? ((w[0] - RB.x) / l) * sp - RB.vx : -RB.vx) * Math.min(1, dt * 8); RB.vz += (w ? ((w[1] - RB.z) / l) * sp - RB.vz : -RB.vz) * Math.min(1, dt * 8); RB.x += RB.vx * dt; RB.z += RB.vz * dt; empuja(RB, 0.4);
        for (const r of c) if (Math.hypot(r.x - RB.x, r.z - RB.z) < 0.95) { if (r.carry >= 0) { r.carry = -1; refill(); } marea(r, `¡El robot ha cazado a ${r.p.nm}!`); r.tx = null; } if (RB.t <= 0) { RB.on = false; RB.cd = RBC; splat(RB.x, 0.8, RB.z, '#8fb4ff', 9); sendLive(true); }
      } else RB.cd = Math.max(0, RB.cd - dt);
    }
    for (const c of cases) if (c.t > 0) { c.t -= dt; if (c.t <= 0) refill(); }
    for (const r of rig) {
      if (r.out > 0) { r.out -= dt; if (r.out <= 0) { place(r, Math.random() < 0.5 ? 0 : 1); r.inv = 0.4; sfx.pop(); } continue; }
      r.inv = Math.max(0, r.inv - dt); if (go && r.p.bot) botThief(r, t);
      if (r.mar > 0) { r.mar -= dt; if (r.mar <= 0) { r.mar = 0; r.tx = null; } } const was = r.st; r.st = !!(go && r.h && !r.mar && r.en > (was ? 0 : 0.7)); if (r.st) r.en = Math.max(0, r.en - dt); else r.en = Math.min(STAT, r.en + (dt * STAT) / SREC); if (r.st && !was) sfx.stamp();
      const l = Math.min(1, Math.hypot(r.ix, r.iz)), sp = go && !r.st && !r.mar ? RUN * (TRES ? 0.86 : 1) * (r.carry >= 0 ? PESO : 1) : 0, a = Math.atan2(r.iz, r.ix), k = Math.min(1, dt * (r.st ? 30 : 13)); r.vx += (Math.cos(a) * l * sp - r.vx) * k; r.vz += (Math.sin(a) * l * sp - r.vz) * k;
      r.x += r.vx * dt; r.z += r.vz * dt; empuja(r, 0.34);
      if (!go) continue;
      if (!r.mar && !r.st) { const q = X.tr.findIndex((e) => e.t <= 0 && Math.hypot(e.x - r.x, e.z - r.z) < 0.66); if (q >= 0) { X.tr.splice(q, 1); caught(r, `¡${r.p.nm} ha caído en la trampa!`); r.ex = 0; r.cep = 1; continue; } }
      const sf = safe(r), luz = !sf && r.inv <= 0 && X.st === 2, lit = luz && !r.st; r.ex = clamp(r.ex + (lit ? dt / PILLA : luz ? 0 : -dt / 0.8), 0, 1); r.lit = lit;
      if (r.ex >= 1) { caught(r); r.ex = 0; continue; }
      if (r.carry < 0 && !r.st && !r.mar) for (const c of cases) if (c.on && Math.hypot(r.x - c.x, r.z - c.z) < 1.12) { c.on = false; c.t = 4; r.carry = c.c; r.gem.material = gemM[c.c]; r.tx = null; sfx.sparkle(); splat(c.x, 1.4, c.z, GEMS[c.c], 6); refill(); break; }
      if (r.carry >= 0 && sf) { splat(r.x, 1.6, r.z, GEMS[r.carry], 9); const v = r.carry === ORO ? 2 : 1; if (v > 1) confetti(stage, new THREE.Vector3(r.x, 1.6, r.z), 18, 0.5); r.carry = -1; r.got += v; r.tx = null; got += v; sfx.kgold(); refill(); drawHud(); sendLive(true); }
    }
    separa(rig.filter((r) => r.out <= 0));
  }
  let lastR = 0; const V = new THREE.Vector3();
  stage.frame = (dt, t) => {
    const now = performance.now(); if (lastR) dt = clamp((now - lastR) / 1000, 0.001, 0.25); lastR = now;
    for (let left = dt; left > 0; left -= 0.017) sim(Math.min(0.017, left));
    set.clock.value = t; lum += ((X.st === 2 || phase === 'end' ? 1 : 0) - lum) * Math.min(1, dt * 16); set.U.uL.value = lum; set.U.uR.value = X.st === 1 ? 0.5 + 0.5 * Math.sin(t * 18) : 0; set.sir.material.opacity = X.st === 1 ? 0.6 + 0.4 * Math.sin(t * 20) : 0; luzU.style.width = `${X.st ? 100 : Math.round((1 - X.al / COOL) * 100)}%`; luzE.classList.toggle('ya', !X.st && X.al <= 0); if (RB.g) { RB.g.visible = RB.on; if (RB.on) { RB.g.position.set(RB.x, 0.04 * Math.abs(Math.sin(t * 16)), RB.z); if (Math.hypot(RB.vx, RB.vz) > 0.4) RB.g.rotation.y = giro(RB.g.rotation.y, Math.atan2(RB.vx, RB.vz), dt * 9); RB.luz.material.opacity = 0.55 + 0.45 * Math.sin(t * 16); } } set.rm.opacity = 0.75 + 0.25 * Math.sin(t * 4);
    hemi.color.set('#9aa6ff').lerp(WHITE, lum); hemi.intensity = lerp(1.05, 1.7, lum); dir.intensity = lerp(0.34, 1.6, lum);
    boss.rotation.y = Math.sin(t * 0.8) * 0.5; animateAnimal(boss, t, 0, phase === 'end' && got < NEED ? 2 : 0, 0); if (phase !== 'end') { const k = X.st === 1 ? 1 : 0; boss.userData.arms[1].rotation.x = -0.5 - 2.1 * k; boss.userData.arms[1].rotation.z = 0.15; }
    for (const c of cases) { c.pop = Math.min(1, (c.pop || 0) + dt * 4); c.g.visible = c.on; if (c.on) { c.g.children[0].rotation.y = t * 1.6 + c.c; c.g.position.y = 1.4 + Math.sin(t * 2.4 + c.c) * 0.06; c.g.scale.setScalar(c.pop); c.g.children[1].quaternion.copy(stage.camera.quaternion); } }
    for (const r of rig) {
      const u = r.a.userData, sp = Math.hypot(r.vx, r.vz), k = r.out > 0 ? clamp(1 - (r.pen - r.out) * 3, 0, 1) : 1; r.a.visible = k > 0.02; r.a.scale.setScalar(0.84 * Math.max(0.01, k)); r.a.position.set(r.x, r.st ? 0.18 : 0, r.z); if (r.out > 0) r.a.rotation.y += dt * 18; else if (sp > 0.4 && !r.st && !r.mar) r.a.rotation.y = giro(r.a.rotation.y, Math.atan2(r.vx, r.vz), dt * 12); else if (phase === 'end') r.a.rotation.y = giro(r.a.rotation.y, 0, dt * 6);
      if (r.st !== r.stk) { r.stk = r.st; r.base.visible = r.st; for (const [o, m] of r.mats) o.material = r.st ? stone : m; }
      if (r.st) { u.rig.scale.set(1, 1, 1); u.rig.position.y = 0; u.head.rotation.set(-0.1, 0, 0.08); u.arms[0].rotation.set(0, 0, -2.5); u.arms[1].rotation.set(-0.4, 0, 0.9); } else { animateAnimal(r.a, t, 0, phase === 'end' && got >= NEED ? 2 : 0, 0); if (phase !== 'end') { trot(r, u, dt, sp); u.rig.rotation.x = sp > 1 ? 0.16 : 0; } else u.arms[0].rotation.x = u.arms[1].rotation.x = 0; }
      r.st3.visible = r.mar > 0; r.st3.rotation.y = t * 8; if (r.mar > 0) { r.a.rotation.z = Math.sin(t * 14) * 0.12; u.arms[0].rotation.x = u.arms[1].rotation.x = -2.4; } else r.a.rotation.z = 0; if (r.out <= 0) r.cep = 0; r.cepo.visible = !!r.cep && r.out > r.pen - 1.5; if (r.cepo.visible) { r.cepo.position.set(r.x, 0, r.z); r.cepo.scale.setScalar(Math.min(1.05, (r.pen - r.out) * 9 + 0.2)); }
      r.est.visible = go && r.out <= 0 && (r.st || r.en < STAT - 0.05); if (r.est.visible) { r.est.position.set(r.x, 2.62, r.z); r.est.quaternion.copy(stage.camera.quaternion); r.ef.scale.x = Math.max(0.001, r.en / STAT); r.ef.material.color.set(r.en < 1.2 ? '#ff5f6e' : r.st ? '#ffffff' : '#c9bcff'); }
      r.gem.visible = r.carry >= 0; if (r.carry >= 0) r.gem.scale.setScalar(r.carry === ORO ? 1.35 : 1); r.gem.rotation.y = t * 3; r.bar.visible = r.ex > 0.02 && r.out <= 0; if (r.bar.visible) { r.bar.position.set(r.x, 0.05, r.z); const q = Math.ceil(r.ex * 24); if (q !== r.fk) { r.fk = q; r.fg.geometry.dispose(); r.fg.geometry = new THREE.RingGeometry(0.64, 0.84, 24, 1, Math.PI / 2, (q / 24) * Math.PI * 2).rotateX(-Math.PI / 2).translate(0, 0.01, 0); } }
    }
    stepFx(stage, dt); drawHud(); if (phase === 'go' && !prac) { const l = Math.ceil(TIME - tNow()); if (l <= 5 && l > 0 && l < beep) { beep = l; sfx.count(); } }
  };
  // ---------- En el móvil del vigilante: la misma sala, desde su balcón ----------
  if (ESP) {
    boss.visible = false; const pts = [-1, 1].flatMap((s) => [[s * (HX + 0.6), 0, HZ + 0.9], [s * (HX + 0.2), 0, -HZ]]);
    // La pared del fondo quedaría entre él y la sala: se corta y, en su lugar, está la barandilla
    set.fuera.forEach((o) => { o.visible = false; }); stage.renderer.localClippingEnabled = true; set.st.material.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 0, 1), HZ + 0.25)];
    world.add(mesh(G.box, toon('#5a3387'), [0, 0.1, -HZ - 0.55], [HX * 2 + 1.4, 0.7, 0.3]), mesh(G.box, toon('#ffd23f'), [0, 0.5, -HZ - 0.55], [HX * 2 + 1.5, 0.14, 0.42]));
    const M = manos(stage, boss, { k: 0.5, baja: 0.78 }), lleva = new THREE.Mesh(cepoG, cepoM); lleva.scale.setScalar(0.13); lleva.rotation.x = 0.7; M.cosa.add(lleva);
    stage.onResize = (asp) => encuadra(stage.camera, asp, { cab: asp > 1 ? 57 : 66, fov: 46, pts, m: [0.01, 0.03, 0.01, 0.05] }); stage.onResize((stage.w || 3) / (stage.h || 2));
    // Sus trampas (las suyas sí se las ve él) y la que está colocando
    const aroR = new THREE.RingGeometry(0.72, 0.9, 32).rotateX(-Math.PI / 2), luz2 = (c, o) => noInk(new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false })), rojo = luz2('#ff4b5c', 0.8), oro = luz2('#ffd23f', 0.95), cep = (m) => { const g = new THREE.Group(); g.add(new THREE.Mesh(cepoG, cepoM), new THREE.Mesh(aroR, m)); g.children[1].position.y = 0.04; g.visible = false; world.add(g); return g; }, tramp = Array.from({ length: TVIV }, () => cep(rojo)), pv = cep(oro);
    ESP.apunta = (x, z, ok) => { pv.visible = !!ok; if (!ok) return; const q = { x: clamp(x, -HX, HX), z: clamp(z, -HZ, HZ) }; for (let i = 0; i < 3; i++) { for (const [ex, ez] of EXITS) fuera(q, ex, ez, EXIT + 0.8); empuja(q, 0.4); } pv.position.set(q.x, 0, q.z); };
    const pinta = stage.frame; stage.frame = (dt, t) => { pinta(dt, t); M.paso(dt); lleva.visible = tk >= 1; pv.scale.setScalar(1.05 + 0.08 * Math.sin(t * 10)); for (const g of tramp) { g.userData.k = Math.min(1, (g.userData.k ?? 1) + dt * 4); g.scale.setScalar(g.userData.k * (1 + 0.25 * Math.sin(g.userData.k * Math.PI))); } rojo.opacity = 0.6 + 0.25 * Math.sin(t * 4); };
    let trk = '', tk = 0;
    ESP.aplica = (lv) => {
      if ((Number(lv.tk) || 0) < tk - 0.5) M.tira(); tk = Number(lv.tk) || 0;
      if (lv.ph !== phase) { phase = lv.ph; if (phase === 'count' || phase === 'prac') rig.forEach((r) => { r.out = 0; r.e1 = null; }); }
      prac = phase === 'prac'; go = prac || phase === 'go'; got = Number(lv.got) || 0; const al = Number(lv.al) || 0; X.st = al < 0 ? -al : 0; X.al = Math.max(0, al);
      (lv.jo || []).forEach((j, i) => { const c = cases[i]; if (!c) return; if (!j) { c.on = false; return; } if (!c.on || c.c !== j - 1) { c.c = j - 1; const o = c.c === ORO; c.g.children[0].material = gemM[c.c]; c.g.children[0].scale.setScalar(o ? 1.4 : 1); c.g.children[1].material = haloM[c.c]; c.g.children[1].geometry = o ? raysG : halo; c.on = true; c.pop = 0; } });
      for (const q of lv.ru || []) {
        const r = byPid.get(q[0]); if (!r) continue; const x = (q[1] / 100) * HX, z = (q[2] / 100) * HZ;
        if (q[7]) { if (!(r.out > 0)) { r.out = r.pen = q[7] === 2 ? MUERTE : PENA; r.cep = q[7] === 2; r.st = false; splat(r.x, 1, r.z, '#ffe9a8', 10); } continue; } if (r.out > 0) { r.out = 0; r.e1 = null; r.a.rotation.set(0, Math.PI, 0); }
        hacia(r, x, z); r.ex = q[3] / 100; r.en = (q[4] / 100) * STAT; if (q[5] && r.carry < 0) { r.gem.material = gemM[q[5] - 1]; splat(x, 1.4, z, GEMS[q[5] - 1], 6); } if (!q[5] && r.carry >= 0) splat(x, 1.6, z, GEMS[r.carry], 9); r.carry = q[5] - 1; r.st = !!q[6]; r.mar = q[8] ? 0.3 : 0;
      }
      const k = (lv.tr || []).join('|'); if (k !== trk) { const l = lv.tr || []; tramp.forEach((g, i) => { const p = l[i]; g.visible = !!p; if (!p) return; const nk = p.join(); if (g.userData.p !== nk && !trk.includes(nk)) g.userData.k = 0; g.userData.p = nk; g.position.set((p[0] / 100) * HX, 0, (p[1] / 100) * HZ); }); trk = k; }
      if (lv.rx) { if (!RB.on) { RB.on = true; RB.e1 = null; } hacia(RB, (lv.rx[0] / 100) * HX, (lv.rx[1] / 100) * HZ); } else RB.on = false;
    };
    drawHud(); return null;
  }
  // ---------- Partida ----------
  const them = rig.length > 1 ? 'los ladrones' : rig[0].p.nm; drawHud(); stage.big(VR ? '¡Joyas de oro!' : 'Robo en el museo', 'pop'); stage.sub(VR ? 'Las doradas valen el doble… pero hay un robot vigilante' : `${bossP.nm} vigila: ¡sacad ${NEED} joyas por las ventanas!`);
  stage.help('Ladrones: joyas a la alfombra verde y ESTATUA cuando suene la alarma · Vigilante: enciende las luces de golpe y arrastra trampas al suelo'); sendLive(true); await wait(3400);
  if (mg.prac && pl.some((p) => !p.bot) && !MGDBG.noprac) { stage.big(''); stage.sub(''); prac = go = true; T0 = performance.now(); phase = 'prac'; reset(); X.al = 3; RB.cd = 2; sendLive(true); await practice(stage, info, () => sendLive()); prac = go = false; }
  reset(); phase = 'count'; hudK = ''; stage.sub(''); sendLive(true); await cuenta(stage, '¡A robar!'); go = true; T0 = performance.now(); phase = 'go'; sendLive(true); setTimeout(() => { if (stage.alive && phase === 'go') stage.big(''); }, 800);
  const tl = setInterval(() => sendLive(), 100); while (stage.alive && tNow() < TIME && got < NEED) await wait(50); clearInterval(tl); if (!stage.alive) return null;
  const win = got >= NEED, rank = win ? [1, 0] : [0, 1]; endL = Math.max(0, Math.ceil(TIME - tNow())); go = false; phase = 'end'; X.st = 0; warn(''); bot.remove(); RB.on = false; stage.sub(''); hudK = ''; drawHud(); sendLive(true);
  if (win) { stage.big('¡Golpe perfecto!', 'pop go'); stage.sub(`${NEED} joyas: ganan ${them}`.replace('ganan ' + rig[0].p.nm, 'gana ' + rig[0].p.nm)); for (const r of rig) confetti(stage, new THREE.Vector3(r.x, 1.6, r.z), 26, 0.7); } else { stage.big('¡Se acabó el tiempo!', 'pop go'); stage.sub(`${got ? `Solo ${got}` : 'Ninguna'} de ${NEED} joyas: gana ${bossP.nm}`); confetti(stage, new THREE.Vector3(0, 5, -HZ), 46, 0.9); } sfx.good();
  await wait(2800);
  stage.big(''); stage.sub(''); world.visible = false; for (const [l, i, c, g] of lights) { l.intensity = i; l.color.copy(c); if (g) l.groundColor.copy(g); } for (const r of rig) { r.st = false; r.base.visible = r.gem.visible = r.est.visible = r.cepo.visible = false; for (const [o, m] of r.mats) o.material = m; r.a.visible = true; r.a.scale.setScalar(0.84); }
  stage.onResize = null; stage.frame = (dt) => stepFx(stage, dt); await podium(stage, info, rank, new Map(pl.map((p) => [p.id, buildAnimal(p)]))); return rank;
}
const WHITE = new THREE.Color('#ffffff');

const estilo = () => {
  if (document.getElementById('mucss')) return; const e = document.createElement('style'); e.id = 'mucss'; e.textContent = (self.PAz || String)(`
.mgx .mubo{position:absolute;left:50%;bottom:max(8px,1.6vh);transform:translateX(-50%);display:flex;align-items:center;gap:clamp(6px,1vw,14px);padding:5px 14px;border:4px solid #1d1b3a;border-radius:20px;background:rgba(255,246,226,.94);box-shadow:0 5px 0 rgba(29,27,58,.5);pointer-events:none;font:400 clamp(12px,2.6vmin - 2px,24px)/1 "Lilita One",sans-serif;color:#1d1b3a;white-space:nowrap}
.mgx .mubo b{font-weight:400}.mgx .mubo span{display:flex;gap:clamp(3px,.5vw,7px)}.mgx .mubo i{width:clamp(13px,2.4vmin,24px);aspect-ratio:1;transform:rotate(45deg) scale(.82);border:3px solid #1d1b3a;border-radius:5px;background:#cfc3b4}.mgx .mubo i.on{background:linear-gradient(135deg,#fff 0 18%,#ffd23f 20% 60%,#ff9a1f);animation:mub .4s cubic-bezier(.3,1.9,.5,1)}@keyframes mub{0%{scale:.3}60%{scale:1.6}}
.mgx .mubo em{position:relative;width:clamp(64px,10vw,130px);height:clamp(20px,3.4vmin,32px);border:3px solid #1d1b3a;border-radius:10px;background:#6a6292;overflow:hidden;display:grid;place-items:center;font-style:normal}.mgx .mubo em u{position:absolute;left:0;top:0;bottom:0;background:#b9a6ff}.mgx .mubo em.ya u{background:#ff3d7f}.mgx .mubo q{position:relative;quotes:none;color:#fff;font-size:.82em;-webkit-text-stroke:3px #1d1b3a;paint-order:stroke fill}
#cmg .mup{flex:0 1 84cqw;background:linear-gradient(#34438f 0 ${50 - 2.1 / HZ * 50}%,transparent 0),linear-gradient(90deg,#4a3560 0 ${50 - 4.95 / HX * 50}%,#5a3464 0 ${50 + 4.95 / HX * 50}%,#4a3560 0)}
#cmg .mup s{position:absolute;transform:translate(-50%,-50%);width:6.4%;aspect-ratio:1;border-radius:50%;background:#5a52a0;border:2px solid #8f86d8}#cmg .mup s.co{border-radius:6px;width:5%}#cmg .mup s.mu{aspect-ratio:auto;border:0;border-radius:4px;background:#ffd23f;box-shadow:0 0 0 2px #1d1b3a}#cmg .mup s.ex{width:14%;background:#1f9d5a;border-color:#d8ffe4}#cmg .mup s.gr{width:12%;background:#ffc21f;border-color:#fff}
#cmg .mup s b{position:absolute;inset:14%;border-radius:30%;transform:rotate(45deg);display:none}#cmg .mup s.j b{display:block}#cmg .mup s.or b{inset:-10%;background:#ffd23f!important;box-shadow:0 0 8px 2px #ffd23f}
#cmg .mup .tp{position:absolute;width:clamp(20px,7cqmin,34px);aspect-ratio:1;border-radius:50%;transform:translate(-50%,-50%);border:4px dotted #fff;background:#ff3d5a;pointer-events:none}#cmg .mup .tp.pv{opacity:.75;outline:3px solid #ffd23f;outline-offset:3px}#cmg .mup .rb{position:absolute;width:clamp(22px,8cqmin,38px);aspect-ratio:1;border-radius:9px;transform:translate(-50%,-50%);border:3px solid #1d1b3a;background:radial-gradient(circle,#ff3d5a 0 26%,#e9eefc 30%);pointer-events:none}
#cmg .mup.v3{background:#14133a;flex:0 1 112cqw}#cmg .mup.v3>:not(.mgx){visibility:hidden}#cmg .mup.ar{outline:5px solid #ffd23f;outline-offset:-5px}
#cmg .mub{display:grid;grid-template-columns:repeat(var(--n),1fr);gap:1.8cqw;flex:none}#cmg .mub button{position:relative;display:grid;justify-items:center;align-content:center;gap:2px;padding:.8cqh 4px;border:4px solid #fff;border-radius:18px;background:#4b4380;color:#fff;font:400 clamp(13px,4.4cqmin - 2px,23px)/1.05 "Lilita One",sans-serif;touch-action:none;overflow:hidden}
#cmg .mub svg{width:clamp(34px,11cqmin,64px);height:auto;pointer-events:none}#cmg .mub b,#cmg .mub small,#cmg .mub i{position:relative;pointer-events:none}#cmg .mub b{font-weight:400}#cmg .mub small{font:800 clamp(11px,2.7cqmin - 2px,12px)/1.1 Nunito,sans-serif}#cmg .mub em{position:absolute;inset:auto 0 0;height:100%;background:rgba(255,255,255,.17);width:var(--p,0%);pointer-events:none;transition:width .12s linear}#cmg .mub .ok{background:#ff3d7f}#cmg .mub .no{filter:saturate(.35) brightness(.72)}#cmg .mub .on{background:#ffd23f;color:#1d1b3a;border-color:#1d1b3a;box-shadow:0 0 0 3px #fff}
#cmg .mub i{display:flex;gap:4px}#cmg .mub i::before,#cmg .mub i::after{content:"";width:11px;height:11px;border-radius:50%;border:2px solid #1d1b3a;background:#ffffff40}#cmg .mub [data-k="1"] i::before,#cmg .mub [data-k="2"] i::before,#cmg .mub [data-k="2"] i::after{background:#ffd23f}
@container cmg (min-aspect-ratio:1/1){#cmg .mub{grid-area:f;grid-template-columns:1fr;grid-auto-rows:minmax(0,1fr);min-height:0}#cmg .mub svg{width:min(50%,13cqh)}}
#cmg .mest{width:100%}#cmg .mest i{background:linear-gradient(90deg,#8d7cff,#e4dcff)}#cmg .mest.poco i{background:#ff5f6e}`); document.head.appendChild(e);
};

// ---------- Mandos ----------
const IC = {
  luz: '<svg viewBox="0 0 64 64"><path d="M32 8c11 0 18 8 18 17 0 7-4 11-8 16v5H22v-5c-4-5-8-9-8-16C14 16 21 8 32 8z" fill="#fff0a8" stroke="#1d1b3a" stroke-width="4"/><path d="M24 52h16M27 58h10" stroke="#1d1b3a" stroke-width="5" stroke-linecap="round"/><path d="M26 26l6 8 6-8" fill="none" stroke="#e08a00" stroke-width="4" stroke-linejoin="round"/></svg>',
  tra: '<svg viewBox="0 0 64 64"><path d="M6 44a26 26 0 0 1 52 0z" fill="#c6cfe2" stroke="#1d1b3a" stroke-width="4"/><path d="M8 40l6-14 6 11 6-15 6 14 6-14 6 15 6-11 6 14z" fill="#fff" stroke="#1d1b3a" stroke-width="4" stroke-linejoin="round"/><path d="M4 48h56" stroke="#1d1b3a" stroke-width="7" stroke-linecap="round"/><circle cx="32" cy="48" r="7" fill="#ff3d5a" stroke="#1d1b3a" stroke-width="4"/></svg>',
  rob: '<svg viewBox="0 0 64 64"><path d="M32 14V6" stroke="#1d1b3a" stroke-width="4"/><circle cx="32" cy="7" r="5" fill="#ff3d5a" stroke="#1d1b3a" stroke-width="3"/><path d="M14 34a18 18 0 0 1 36 0v16H14z" fill="#e9eefc" stroke="#1d1b3a" stroke-width="4" stroke-linejoin="round"/><rect x="19" y="26" width="26" height="12" rx="6" fill="#1d1b3a"/><circle cx="32" cy="32" r="4.5" fill="#ff3d5a"/><rect x="10" y="48" width="44" height="11" rx="5.5" fill="#6a72a8" stroke="#1d1b3a" stroke-width="4"/></svg>',
};
export function ctrl(c) {
  const { el, g, mg, mine, lv, send, s } = c, boss = mg.tm[0][0] === mine.id, VR = mg.vr === 1; css(); estilo();
  if (c.first) {
    if (boss) {
      const at = ([x, z]) => `left:${50 + (x / HX) * 50}%;top:${50 + (z / HZ) * 50}%`;
      el.innerHTML = `<div class="pqk"><div class="pqb" id="pqb"><i></i><b>Arrastra una trampa hasta el suelo</b></div><div class="pqm mup" id="pqm">${EXITS.map((e) => `<s class="ex" style="${at(e)}"></s>`).join('')}<s class="gr" style="${at(STATUE)}"></s>${WALLS.map(([x, z, w, d]) => `<s class="mu" style="${at([x, z])};width:${(w / HX) * 50}%;height:${(d / HZ) * 50}%"></s>`).join('')}${COLS.map((e) => `<s class="co" style="${at(e)}"></s>`).join('')}${SPOTS.map((e, i) => `<s data-j="${i}" style="${at(e)}"><b style="background:${GEMS[i % 5]}"></b></s>`).join('')}<div id="mutr"></div>${fichas(mg, s, esc)}<div class="rb" id="murb" hidden></div><div class="tp pv" id="mupv" hidden></div></div>
        <div class="mub" style="--n:${VR ? 3 : 2}"><button id="mulu"><em></em>${IC.luz}<b>¡LUCES!</b><small></small></button><button id="mutp"><em></em>${IC.tra}<b>TRAMPA</b><i></i></button>${VR ? `<button id="muro"><em></em>${IC.rob}<b>ROBOT</b><small></small></button>` : ''}</div></div>`;
      Object.assign(g, { seq: Date.now() % 1e9, arm: false }); const map = el.querySelector('#pqm'), v3 = g.v3 = vista(c, map, play), E3 = v3?.E, pv = el.querySelector('#mupv'), bt = el.querySelector('#mutp'); let id = null;
      const c2 = (v) => Math.round((v * 2 - 1) * 100) / 100;
      // Trampa: se arrastra desde el botón hasta el plano, o se toca el plano directamente. Se pone al soltar
      const arma = (v) => { g.arm = v; bt.classList.toggle('on', v); map.classList.toggle('ar', v); if (!v) { pv.hidden = true; E3?.apunta(0, 0, false); } }, ver = (e) => { if (v3) { const q = v3.suelo(e); E3.apunta(q.x, q.z, !q.fuera); return q.fuera ? null : [clamp((q.x / HX + 1) / 2, 0, 1), clamp((q.z / HZ + 1) / 2, 0, 1)]; } const [u, v] = relXY(map, e), ok = u > -0.02 && v > -0.02 && u < 1.02 && v < 1.02; pv.hidden = !ok; if (ok) { pv.style.left = `${clamp(u, 0, 1) * 100}%`; pv.style.top = `${clamp(v, 0, 1) * 100}%`; } return ok ? [clamp(u, 0, 1), clamp(v, 0, 1)] : null; };
      const pon = (e) => { const p = ver(e); if (!p) return false; send({ g: mg.n, k: 'mv', s: ++g.seq, t: 1, x: c2(p[0]), z: c2(p[1]) }, true); vibrate([20, 30, 40]); sfx.tap(); arma(false); return true; };
      map.addEventListener('pointerdown', (e) => { e.preventDefault(); if (id !== null) return; if (!(g.tk >= 1)) { vibrate([30, 30, 30]); return; } id = e.pointerId; try { map.setPointerCapture(id); } catch { /* */ } arma(true); ver(e); }); map.addEventListener('pointermove', (e) => { if (e.pointerId === id) ver(e); });
      for (const n of ['pointerup', 'pointercancel']) map.addEventListener(n, (e) => { if (e.pointerId !== id) return; id = null; if (n !== 'pointerup' || !pon(e)) arma(false); }); map.addEventListener('contextmenu', (e) => e.preventDefault());
      let bid = null; bt.addEventListener('pointerdown', (e) => { e.preventDefault(); if (g.arm) { arma(false); return; } if (!(g.tk >= 1)) { vibrate([30, 30, 30]); return; } arma(true); vibrate(20); sfx.tap(); bid = e.pointerId; try { bt.setPointerCapture(bid); } catch { /* */ } }); bt.addEventListener('pointermove', (e) => { if (e.pointerId === bid && g.arm) ver(e); }); for (const n of ['pointerup', 'pointercancel']) bt.addEventListener(n, (e) => { if (e.pointerId !== bid) return; bid = null; if (g.arm && n === 'pointerup') pon(e); });
      const pide = (b, a, ok) => el.querySelector(b)?.addEventListener('pointerdown', (e) => { e.preventDefault(); if (!g[ok]) { vibrate([30, 30, 30]); return; } send({ g: mg.n, k: 'mv', s: ++g.seq, a }, true); vibrate(40); sfx.tap(); }); pide('#mulu', 1, 'ok'); pide('#muro', 2, 'okr');
    } else { mandoCorre(c, 'ml', 'ESTATUA', 'Coge joyas y a la alfombra verde', '<div class="pqb mest" id="mest"><i style="width:100%"></i><b>Estatua</b></div>'); el.querySelector('#pqbt').style.setProperty('--g', 'radial-gradient(circle at 35% 30%,#f3f0ff,#a59fd0 58%,#5f5894)'); }
  }
  if (!lv) return; const on = lv.ph === 'go' || lv.ph === 'prac', al = Number(lv.al) || 0, ru = Array.isArray(lv.ru) ? lv.ru : [];
  if (boss) {
    const b = el.querySelector('#pqb'), pone = (bt, ok, p, t) => { bt.classList.toggle('ok', ok); bt.classList.toggle('no', !ok); bt.style.setProperty('--p', `${clamp(p, 0, 1) * 100}%`); const e = bt.querySelector('small'); if (e && e.textContent !== t) e.textContent = t; };
    g.ok = on && al === 0; pone(el.querySelector('#mulu'), g.ok, al < 0 ? 1 : 1 - al / COOL, al === -1 ? '¡Ya van!' : al === -2 ? '¡Encendidas!' : al > 0 ? `en ${al} s` : '¡Lista!'); g.tk = on ? Number(lv.tk) || 0 : 0; const bt = el.querySelector('#mutp'); bt.dataset.k = Math.floor(g.tk); pone(bt, g.tk >= 1, g.tk >= TMAX ? 1 : g.tk % 1, '');
    const rb = lv.rb, br = el.querySelector('#muro'); if (br) { g.okr = on && rb === 0; pone(br, g.okr, rb < 0 ? 1 : 1 - rb / RBC, rb < 0 ? '¡Cazando!' : rb > 0 ? `en ${rb} s` : '¡Listo!'); const m = el.querySelector('#murb'); m.hidden = !lv.rx; if (lv.rx) { m.style.left = `${50 + lv.rx[0] / 2}%`; m.style.top = `${50 + lv.rx[1] / 2}%`; } }
    const tr = Array.isArray(lv.tr) ? lv.tr : [], tk = tr.join('|'); if (tk !== g.trk) { g.trk = tk; el.querySelector('#mutr').innerHTML = tr.map(([x, z]) => `<div class="tp" style="left:${50 + (Number(x) || 0) / 2}%;top:${50 + (Number(z) || 0) / 2}%"></div>`).join(''); }
    b.firstChild.style.width = `${clamp(((Number(lv.got) || 0) / (Number(lv.need) || 10)) * 100, 0, 100)}%`; const t = lv.ph === 'end' ? 'Mira el podio en la pantalla' : g.arm ? 'Suéltala donde quieras' : on ? `Se han llevado ${Number(lv.got) || 0} de ${Number(lv.need) || 0} joyas` : 'Arrastra una trampa hasta el suelo'; if (b.lastChild.textContent !== t) b.lastChild.textContent = t;
    if (Array.isArray(lv.jo)) lv.jo.forEach((j, i) => { const q = el.querySelector(`[data-j="${i}"]`); if (q) { q.classList.toggle('j', !!j); q.classList.toggle('or', j === ORO + 1); } });
    for (const [id, x, z, ex, , , , o, m] of ru) { const u = [...el.querySelectorAll('[data-r]')].find((q) => q.dataset.r === id); if (u) { u.style.left = `${50 + (Number(x) || 0) / 2}%`; u.style.top = `${50 + (Number(z) || 0) / 2}%`; u.classList.toggle('out', !!o); if (m && !(g.mm ||= {})[id]) vibrate([40, 40, 90]); (g.mm ||= {})[id] = m; } }
    g.v3?.pon(lv); return;
  }
  const me = ru.find((q) => q[0] === mine.id); if (!me) return; const [, , , ex, en, ca, st, o, m] = me;
  estado(el, lv.ph === 'end' ? 'Mira el podio en la pantalla' : o ? '¡Te han pillado!' : m ? '¡Mareado! No te puedes mover' : st ? '¡Chist! Eres una estatua' : al === -1 && on ? '¡LUCES! ¡Estatua, ya!' : ex > 25 ? '¡Te ve la luz!' : ca ? '¡Llévala a la alfombra verde!' : on ? '¡A por las joyas!' : '¡Preparados!', o || m || ex > 25 || (al === -1 && on) ? 'mal' : ca ? 's' : '');
  const bar = el.querySelector('#mest'); if (bar) { bar.firstChild.style.width = `${clamp(en, 0, 100)}%`; bar.classList.toggle('poco', en < 24); const t = `Estatua: ${((en / 100) * STAT).toFixed(1).replace('.', ',')} s`; if (bar.lastChild.textContent !== t) bar.lastChild.textContent = t; }
  const bt = el.querySelector('#pqbt'); bt.classList.toggle('vac', on && en < 15 && !st); if (o && !g.wo) vibrate([120, 60, 200]); if (m && !g.wm) vibrate([90, 40, 90]); if (ex > 25 && !g.wx) vibrate(60); if (al === -1 && on && !g.wa) vibrate([80, 50, 80]); if (ca && !g.wc) vibrate(20); g.wo = o; g.wm = m; g.wx = ex > 25; g.wa = al === -1; g.wc = ca;
}

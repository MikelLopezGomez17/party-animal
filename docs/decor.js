// La caja de decorados: las mismas plantas, rocas, casetas, barcos y trastos de playa para todos los minijuegos, con los modelos y
// los colores del tablero (PAL y LUZ, en mg-mates.js). Cada juego monta con ella un sitio distinto de la misma isla.
// Uso: const d = decorado(LUZ.dia); d.palmera(…); d.roca(…); …; const im = d.mete(world, clock);
import { CAL, cabe } from './calidad.js';
import * as THREE from './vendor/three.module.min.js';
import { bag, palmTree, frond, lump, tube, turned, cbox, rng, noInk, skin, paint, planks, thatch, parasol, beachBall, crowd, glows, gulls, motes, FUR, D, LD, PAL, LUZ } from './mg-mates.js';

import { relumbra, domo, farola, daSombra, LZ } from './luz.js';
import { mataGeo, reparte } from './plantas.js';

export { LUZ, PAL };
const fija = (g) => { g.userData.keep = true; return g; }, PI2 = Math.PI * 2;
const ICO = fija(new THREE.IcosahedronGeometry(1, 1)), ICO0 = fija(new THREE.IcosahedronGeometry(1, 0)), DODE = fija(new THREE.DodecahedronGeometry(1, 0)), CASQ = fija(new THREE.SphereGeometry(1, 9, 4, 0, PI2, 0, Math.PI / 2)), CONO7 = fija(new THREE.ConeGeometry(1, 1, 7)), CONO4 = fija(new THREE.ConeGeometry(1, 1, 4));
const BANDERA = fija(new THREE.BufferGeometry()); BANDERA.setAttribute('position', new THREE.Float32BufferAttribute([-0.27, 0, 0, 0, -0.6, 0, 0.27, 0, 0], 3)); BANDERA.computeVertexNormals();
const MATA = mataGeo(6, 0.05, 0.42, 3);
const TELA = fija(new THREE.PlaneGeometry(1, 0.62, 5, 1).translate(0.5, 0, 0));
const FIESTA = ['#ff4d6d', '#ffd23f', '#2fcf76', '#3f9bff', '#ff9a3d', '#b07cff', '#ffffff'];
export const mezcla = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();

// Matas de hierba por los óvalos verdes [x, z, rx, rz, y], de una sola vez y sin amontonarse
export function hierbas(zonas, luz = LUZ.dia, claro = null, R = rng(3), { junto = 0.62, max = CAL.agua > 1 ? 950 : 420, alto = 1, cols = [PAL.hierba, PAL.prado2, '#86d65c', PAL.mata[0]] } = {}) {
  const pts = [], area = zonas.reduce((s, z) => s + z[2] * z[3], 0) || 1;
  for (const [x, z, rx, rz, y] of zonas) for (const [u, v] of reparte(x - rx, z - rz, x + rx, z + rz, Math.ceil(max * rx * rz / area), (a, b) => (((a - x) / rx) ** 2 + ((b - z) / rz) ** 2 > 1 || claro?.(a, b) ? 0 : junto * (0.7 + 0.6 * R())), R, 4)) pts.push([u, y, v]);
  if (!pts.length) return null;
  const g = bag(luz).add(MATA, '#ffffff', [0, 0, 0], 1, null, { low: '#86a07c', lk: 1, sw: (v) => Math.max(0, v.y) * 0.9 }).geo(), m = relumbra(noInk(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })), luz, { liso: true, ...(CAL.viento ? { viento: LZ.uT, amp: 0.2 } : {}) });
  const im = new THREE.InstancedMesh(g, m, pts.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), c = new THREE.Color(), c2 = new THREE.Color();
  pts.forEach(([x, y, z], i) => { const s = alto * (0.75 + R() * 0.65); im.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromEuler(E.set(0, R() * 6.3, 0)), S.set(s * 1.1, s, s * 1.1))); im.setColorAt(i, c.set(cols[Math.floor(R() * cols.length)]).lerp(c2.set('#fff1a0'), R() * 0.12)); });
  im.frustumCulled = false; return im;
}

export function decorado(luz = LUZ.dia, semilla = 5) {
  let adorno = 0; const pocos = () => !cabe(adorno++);   // lo que es puro adorno (hierba, flores, setas…) se reparte según los gráficos
  const B = bag(luz), Q = bag(luz), F = bag({ ...luz, k: (luz.k || 0.78) + 0.12 }), R = rng(semilla), gente = [], llamas = [], sombras = [], sueltos = [], suelo = { P: [], C: [], I: [] }, c1 = new THREE.Color(), verdes = [];
  let capa = 0;
  // Un disco de tierra con los bordes algo irregulares: anillos [radio, altura, color]
  const plato = (x, z, rx, rz, anillos, ond = 0.05, y0 = 0) => {
    const n = 30, o = suelo.P.length / 3, f = R() * 6, w = (a) => 1 + ond * (Math.sin(a * 3 + f) * 0.6 + Math.sin(a * 5 + f * 2) * 0.4), [k0, yc, cc] = anillos[0]; void k0;
    suelo.P.push(x, y0 + yc, z); c1.set(cc); suelo.C.push(c1.r, c1.g, c1.b);
    for (const [k, y, c] of anillos) { c1.set(c); for (let i = 0; i < n; i++) { const a = (i / n) * PI2, q = w(a); suelo.P.push(x + Math.cos(a) * rx * k * q, y0 + y, z + Math.sin(a) * rz * k * q); suelo.C.push(c1.r, c1.g, c1.b); } }
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; suelo.I.push(o, o + 1 + j, o + 1 + i); for (let k = 0; k < anillos.length - 1; k++) { const a = o + 1 + k * n + i, b = o + 1 + k * n + j; suelo.I.push(a, b, a + n, b, b + n, a + n); } }
  };
  // Sombra blanda en el suelo, hacia donde cae la luz del sol
  const sombra = (x, z, r, y = 0, k = 0.3, dx = 0.35, dz = -0.28) => { if (y > -0.3) sombras.push([x + dx * r, y + 0.03, z + dz * r, r, r * 0.8, k]); };
  const d = {
    B, Q, F, R, gente, sueltos, sombra, claro: null,   // claro(x, z): donde no debe salir hierba
    // Hierba alta que mueve el viento, repartida por un óvalo (la llevan solas las islas verdes y los prados)
    cesped(x, z, rx, rz = rx, y = 0.02) { verdes.push([x, z, rx, rz, y]); return d; },
    // Farola de poste curvo, como las del tablero: de noche alumbra. ry: hacia dónde cuelga
    farol(x, z, ry = 0, y = 0, s = 1) {
      const ux = Math.cos(ry), uz = -Math.sin(ry), p = (a, b) => [x + ux * a * s, y + b * s, z + uz * a * s]; sombra(x, z, 0.4 * s, y);
      B.add(tube([p(0, -0.1), p(0.05, 1.2), p(-0.04, 2.2), p(0.16, 2.95), p(0.62, 3.12)], 0.085 * s, 10, 6), PAL.madera[0], [0, 0, 0], 1, null, { low: PAL.maderaBaja }).add(LD.cyl, PAL.roca, p(0, 0.08), [0.26 * s, 0.2 * s, 0.26 * s], null, { low: PAL.rocaBaja });
      const l = p(0.62, 2.68); B.add(D.pole, '#5a4038', p(0.62, 2.98), [0.02 * s, 0.24 * s, 0.02 * s]).add(CONO7, '#ff8f4a', [l[0], l[1] + 0.24 * s, l[2]], [0.3 * s, 0.2 * s, 0.3 * s], null, { low: '#c25a2a' }).add(D.ball, '#ffe9ae', l, [0.19 * s, 0.22 * s, 0.19 * s], null, { glow: 1 }).add(LD.cyl, '#5a4038', [l[0], l[1] - 0.22 * s, l[2]], [0.15 * s, 0.07 * s, 0.15 * s]); farola(l[0], l[1] + 0.3, l[2], 9 * s); return d;
    },
    // ---------- Tierra ----------
    // Isla redonda con su playa y, si se pide, hierba en medio. La espuma la pone el mar: hay que pasarle el mismo [x, z, r]
    isla(x, z, r, verde = 1) { const e = 1 / r; plato(x, z, r, r, verde ? [[0.3, -0.02, PAL.prado], [0.62, -0.02, PAL.prado2], [0.8, -0.02, PAL.arena], [1, -0.02, PAL.arena], [1 + 0.7 * e, -0.07, '#fbd68e'], [1 + 1.5 * e, -0.26, '#e9bd76'], [1 + 2.3 * e, -0.57, '#c9a46c']] : [[1, -0.02, PAL.arena], [1 + 0.7 * e, -0.07, '#fbd68e'], [1 + 1.5 * e, -0.26, '#e9bd76'], [1 + 2.3 * e, -0.57, '#c9a46c']], 0.02); if (verde) verdes.push([x, z, r * 0.72, r * 0.72, 0]); return d; },
    // Mancha de hierba que se funde con la arena
    prado(x, z, rx, rz = rx, y = 0.012) { capa += 0.0016; plato(x, z, rx, rz, [[0.4, 0, PAL.prado], [0.68, 0, PAL.prado2], [0.86, 0, mezcla(PAL.prado2, PAL.arena, 0.55)], [1, 0, PAL.arena]], 0.08, y + capa); verdes.push([x, z, rx * 0.84, rz * 0.84, y]); return d; },
    // ---------- Plantas ----------
    palmera(x, z, h = 4.4, inc = 1, giro = 0, s = 1.1, y = -0.1) { const t = palmTree(B, F, x, z, h, inc, giro, s, y); sombra(x, z, 0.62 * s, y + 0.1, 0.34); sombra(t[0] + 0.3 * h * s, t[2] - 0.25 * h * s, 1.7 * s, y + 0.1, 0.2, 0, 0); return d; },
    arbol(x, z, s = 1, y = 0, tono = 0) {
      const [t, l] = [[PAL.copa, PAL.copaBaja], [PAL.rosa, PAL.rosaBaja], [PAL.lima, PAL.limaBaja]][tono], a = R() * PI2, ca = Math.cos(a), sa = Math.sin(a), p = (u, v, w) => [x + (u * ca + w * sa) * s, y + v * s, z + (w * ca - u * sa) * s];
      B.add(tube([p(0, -0.2, 0), p(0.05, 0.8, 0), p(0.1, 1.7, 0)], 0.23 * s, 4, 6), PAL.corteza, [0, 0, 0], 1, null, { low: PAL.cortezaBaja });
      for (const [i, [u, v, w, k]] of [[0, 2.25, 0, 1.08], [0.72, 1.95, 0.3, 0.72], [-0.64, 1.9, -0.2, 0.78], [0.1, 2.85, 0.1, 0.68]].entries()) B.add(ICO, t[i % 2], p(u, v, w), k * s, [R() * 3, R() * 3, 0], { low: l, jit: 0.07 });
      sombra(x, z, 1.7 * s, y); if (!tono && R() < 0.4) for (let k = 0; k < 4; k++) B.add(D.dot, '#ff5a5f', p(Math.cos(k * 1.6) * 0.95, 2 + (k % 2) * 0.4, Math.sin(k * 1.6) * 0.95), 0.12 * s);
      return d;
    },
    pino(x, z, s = 1, y = 0) { sombra(x, z, 1.4 * s, y); B.add(LD.cyl, '#6e4226', [x, y + 0.4 * s, z], [0.2 * s, 0.9 * s, 0.2 * s]); for (let k = 0; k < 4; k++) B.add(CONO7, PAL.pino[k], [x, y + (1.2 + k * 0.72) * s, z], [(1.3 - k * 0.27) * s, 1.35 * s, (1.3 - k * 0.27) * s], [0, k * 0.4 + x, 0], { low: '#1b6038' }); return d; },
    mata(x, z, s = 0.8, y = 0, flor = 0) { if (CAL.mod < 0.5 && pocos()) return d; const a = R() * 6; sombra(x, z, 1.1 * s, y); for (let k = 0; k < 3; k++) B.add(ICO, PAL.mata[k % 2], [x + Math.cos(a + k * 2.1) * 0.42 * s, y + 0.34 * s, z + Math.sin(a + k * 2.1) * 0.42 * s], 0.56 * s, [k, a, 0], { low: PAL.copaBaja, jit: 0.07 }); if (flor) for (let k = 0; k < 6; k++) Q.add(D.dot, PAL.flor[(k + (flor | 0)) % 4], [x + Math.cos(a + k * 1.05) * 0.62 * s, y + (0.62 + (k % 3) * 0.14) * s, z + Math.sin(a + k * 1.05) * 0.62 * s], 0.11 * s, null, { glow: 0.95 }); return d; },
    hierba(x, z, s = 1, y = 0) { if (pocos()) return d; for (let k = 0; k < 2; k++) F.add(MATA, k % 2 ? PAL.hierba : PAL.mata[1], [x + (R() - 0.5) * 0.45 * s, y, z + (R() - 0.5) * 0.35 * s], (1.15 + R() * 0.5) * s, [0, R() * 6, 0], { low: PAL.copaBaja, lk: 0.9, sw: (v) => Math.max(0, v.y) * 0.9 }); return d; },
    flores(x, z, r = 0.9, n = 7, y = 0) { if (pocos()) return d; for (let k = 0; k < n; k++) { const a = x + z, u = x + (R() - 0.5) * 2 * r, v = z + (R() - 0.5) * 1.6 * r; Q.add(CONO4, '#3f9a45', [u, y + 0.14, v], [0.035, 0.3, 0.035]).add(ICO0, PAL.flor[(k + Math.abs(a | 0)) % 4], [u, y + 0.33, v], 0.12, null, { glow: 0.95 }); } return d; },
    helecho(x, z, s = 0.8, y = 0) { if (pocos()) return d; const g = frond(1.3, 0.34, 0.75, 4); for (let k = 0; k < 6; k++) F.add(g, PAL.hoja[k % 3], [x, y + 0.12 * s, z], s, [0, (k / 6) * PI2 + x, 0.5], { low: PAL.hojaBaja, sw: (v) => Math.max(0, v.x) * 0.35 }); return d; },
    seta(x, z, s = 0.7, y = 0) { if (pocos()) return d; sombra(x, z, 0.55 * s, y); B.add(LD.cyl, '#fff4e0', [x, y + 0.3 * s, z], [0.14 * s, 0.6 * s, 0.14 * s]).add(CASQ, '#ff4d5e', [x, y + 0.52 * s, z], [0.46 * s, 0.38 * s, 0.46 * s], null, { low: '#c7304a' }); for (let k = 0; k < 4; k++) Q.add(ICO0, '#ffffff', [x + Math.cos(k * 1.7) * 0.28 * s, y + 0.82 * s, z + Math.sin(k * 1.7) * 0.28 * s], 0.075 * s); return d; },
    tronco(x, z, a = 0, l = 2, y = 0) { const u = Math.cos(a), w = Math.sin(a); B.add(LD.cyl, PAL.corteza, [x, y + 0.26, z], [0.28, l, 0.28], [0, -a, Math.PI / 2], { low: PAL.cortezaBaja }); for (const s of [-1, 1]) B.add(LD.cyl, '#e6bd84', [x + u * s * l * 0.5, y + 0.26, z + w * s * l * 0.5], [0.24, 0.04, 0.24], [0, -a, Math.PI / 2]); B.add(CASQ, PAL.musgo, [x - u * 0.3, y + 0.46, z - w * 0.3], [0.5, 0.14, 0.26], [0, -a, 0]); return d; },
    // ---------- Rocas ----------
    roca(x, z, s = 1, y = 0, musgo = 1, col = PAL.roca) { sombra(x + 0.15 * s, z, 1.15 * s, y); B.add(DODE, col, [x, y + 0.27 * s, z], [0.82 * s, 0.62 * s, 0.76 * s], [0, x * 3, 0], { jit: 0.1, low: PAL.rocaBaja }).add(DODE, col, [x + 0.66 * s, y + 0.1 * s, z + 0.28 * s], 0.4 * s, [0, z, 0], { jit: 0.1, low: PAL.rocaBaja }); if (musgo) B.add(CASQ, PAL.musgo, [x - 0.04 * s, y + 0.66 * s, z], [0.56 * s, 0.2 * s, 0.52 * s], [0, x, 0], { low: '#3f8f3a' }); return d; },
    // Peñón con selva encima. lejos (0 a 1): cuánto azulea por la distancia
    penon(x, z, w, h, f = w * 0.7, lejos = 0, sd = 3, y = 0) {
      const m = (a, b) => mezcla(a, b, lejos), rk = m('#c9b9a4', '#8fc4e6'), lo = m('#85808c', '#6fb0dc'), g1 = m('#4fb85c', '#7cc2d6'), g2 = m('#2f8f55', '#5fa8cc'), K = lejos > 0.35 ? Q : B;
      K.add(lump(sd, 2, 0.34), rk, [x, y + h * 0.36, z], [w * 0.5, h * 0.66, f * 0.5], [0, sd, 0], { low: lo, lk: 0.8, jit: 0.14 }).add(lump(sd + 1, 1, 0.3), rk, [x + w * 0.38, y + h * 0.12, z + f * 0.1], [w * 0.3, h * 0.36, f * 0.42], [0, sd * 2, 0], { low: lo, jit: 0.14 });
      const ho = lejos < 0.2 ? { hoja: 1 } : {}; K.add(lump(sd + 2, 2, 0.24), g1, [x, y + h * 0.9, z], [w * 0.52, h * 0.2, f * 0.52], null, { low: g2, jit: 0.1, ...ho }).add(lump(sd + 3, 1, 0.24), g1, [x - w * 0.24, y + h * 0.8, z + f * 0.2], [w * 0.3, h * 0.16, f * 0.32], null, { low: g2, jit: 0.1, ...ho }).add(lump(sd + 4, 1, 0.24), g1, [x + w * 0.4, y + h * 0.42, z + f * 0.12], [w * 0.29, h * 0.12, f * 0.38], null, { low: g2, jit: 0.1, ...ho });
      return d;
    },
    // El horizonte de siempre: peñones con selva a los lados y a lo lejos, y dos veleros. z = a qué distancia empiezan
    horizonte(z = -40, k = 1, y = 0) {
      for (const [x, q, w, h, f, l, s] of [[-27, 0, 11, 12, 9, 0.12, 3], [-39, -12, 15, 17, 10, 0.4, 5], [-17, -20, 8, 7.5, 6, 0.55, 9], [28.5, -3, 9, 10, 8, 0.15, 13], [40, -10, 14, 15, 10, 0.38, 17], [17, -26, 9, 6, 6, 0.65, 21], [3, -32, 13, 4, 5, 0.78, 25]]) d.penon(x * k, z + q, w * k, h * k, f * k, l, s, y);
      d.velero(-9 * k, z + 6, 1.3 * k, '#ff6a4d', '#fff6e2', y); d.velero(12.5 * k, z - 6, 1.6 * k, '#3f7fd8', '#ffd23f', y); return d;
    },
    // ---------- Lo que se construye ----------
    caja(x, z, s = 0.8, a = 0, y = 0) { sombra(x, z, 0.85 * s, y); B.add(cbox(1, 1, 1, 0.06), PAL.madera[1], [x, y + 0.5 * s, z], s, [0, a, 0], { low: PAL.maderaBaja }); for (const q of [0.12, 0.88]) B.add(D.box, PAL.maderaBaja, [x, y + q * s, z], [1.06 * s, 0.12 * s, 1.06 * s], [0, a, 0]); return d; },
    barril(x, z, s = 0.8, y = 0) { sombra(x, z, 0.7 * s, y); B.add(turned([[0, 0], [0.36, 0], [0.45, 0.5], [0.36, 1], [0, 1]], 12), PAL.madera[0], [x, y, z], s, null, { low: PAL.maderaBaja }); for (const q of [0.2, 0.8]) B.add(LD.cyl, '#5a5570', [x, y + q * s, z], [0.43 * s, 0.09 * s, 0.43 * s]); return d; },
    // Antorcha de bambú con su llama
    antorcha(x, z, h = 1.7, y = 0) { sombra(x, z, 0.42, y); B.add(LD.cyl, PAL.cana[1], [x, y + h / 2, z], [0.085, h, 0.085], null, { low: '#8a6428' }); for (const q of [0.3, 0.62]) B.add(LD.cyl, PAL.cana[0], [x, y + h * q, z], [0.1, 0.06, 0.1]); B.add(turned([[0, 0], [0.13, 0], [0.24, 0.26], [0, 0.26]], 9), '#7a4a2c', [x, y + h, z]); d.llama(x, y + h + 0.24, z, 1); farola(x, y + h + 0.6, z, 7.5); return d; },
    llama(x, y, z, s = 1) { for (const [k, c, h] of [[0.21, '#ff7a1a', 0.62], [0.15, '#ffb52a', 0.48], [0.085, '#fff3a0', 0.3]]) F.add(CONO7, c, [x, y + h * 0.42 * s, z + (0.21 - k) * 0.8], [k * s, h * s, k * s], null, { glow: 1, sw: (v) => Math.max(0, v.y + 0.4) * 0.5 * s }); llamas.push([x, y + 0.2 * s, z + 0.1, 1.9 * s, 1.9 * s, '#ff9a3a', 0.45]); return d; },
    hoguera(x, z, s = 1, y = 0) { sombra(x, z, 1.5 * s, y); for (let i = 0; i < 9; i++) { const a = i * 0.698; B.add(DODE, PAL.roca, [x + Math.cos(a) * 0.95 * s, y + 0.12 * s, z + Math.sin(a) * 0.95 * s], 0.22 * s, [i, i, 0], { low: PAL.rocaBaja }); } for (let i = 0; i < 5; i++) { const a = i * 1.257; B.add(LD.cyl, PAL.corteza, [x + Math.cos(a) * 0.32 * s, y + 0.34 * s, z + Math.sin(a) * 0.32 * s], [0.1 * s, 0.95 * s, 0.1 * s], [Math.sin(a) * -0.75, 0, Math.cos(a) * 0.75], { low: '#4a2f1e' }); } for (const [u, v, k] of [[0, 0, 2.1], [0.24, 0.1, 1.4], [-0.24, 0.06, 1.5]]) d.llama(x + u * s, y + 0.3 * s, z + v * s, k * s); farola(x, y + 1.6 * s, z, 9 * s); return d; },
    // Banderines entre dos puntos
    banderines(a, b, cae = 0.8, n = 14) { const at = (u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - cae * (1 - (2 * u - 1) ** 2), a[2] + (b[2] - a[2]) * u], ry = -Math.atan2(b[2] - a[2], b[0] - a[0]); B.add(tube(Array.from({ length: 9 }, (_, i) => at(i / 8)), 0.03, 24, 4), '#9a6b3c'); for (let i = 0; i < n; i++) { const p = at((i + 0.5) / n); F.add(BANDERA, FIESTA[i % 7], p, 0.92, [0, ry, 0], { sw: (v) => -v.y * 0.8 }); } return d; },
    mastil(x, z, h = 3, y = 0, col = PAL.cana[0]) { sombra(x, z, 0.4, y); for (let i = 0, n = Math.round(h / 0.75); i < n; i++) B.add(LD.cyl, i % 2 ? col : PAL.cana[1], [x, y + (i + 0.5) * (h / n), z], [0.11, h / n, 0.11]).add(LD.cyl, '#a87c30', [x, y + (i + 1) * (h / n), z], [0.13, 0.05, 0.13]); B.add(D.dot, '#ffd23f', [x, y + h + 0.1, z], 0.18); return d; },
    bandera(x, z, h = 3, col = '#ff4d6d', y = 0, s = 1) { B.add(LD.cyl, '#ffffff', [x, y + h / 2, z], [0.055, h, 0.055]).add(D.dot, '#ffd23f', [x, y + h, z], 0.11); F.add(TELA, col, [x, y + h - 0.42 * s, z], [1.15 * s, 1.15 * s, 1], null, { sw: (v) => v.x * 0.55 }); return d; },
    // Chiringuito con tejado de paja, barra, cocos y camarero
    chiringuito(x, z, ry = 0, s = 1, txt = 'COCO BAR', y = 0) {
      const ca = Math.cos(ry), sa = Math.sin(ry), at = (a, b, c) => [x + (a * ca + c * sa) * s, y + b * s, z + (c * ca - a * sa) * s], rt = [0, ry, 0]; sombra(x, z - 0.8 * s, 3 * s, y, 0.3, 0.1, 0);
      const f = new THREE.Mesh(new THREE.PlaneGeometry(3.7 * s, 1.1 * s), skin(paint(512, 152, (c, w, h) => { planks(c, w, h, 12, ['#ff8f5a', '#ff9f6a', '#f5834e', '#ffaa74'], 5, 1); c.font = '66px "Lilita One", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 14; c.lineJoin = 'round'; c.strokeStyle = '#8a3a2a'; c.strokeText(txt, w / 2, h / 2 + 5, w - 30); c.fillStyle = '#fff3d0'; c.fillText(txt, w / 2, h / 2, w - 30); })));
      f.position.set(...at(0, 0.56, 0.02)); f.rotation.y = ry; sueltos.push(f);
      B.add(cbox(4, 0.14, 0.75, 0.04), '#e2b36c', at(0, 1.18, -0.15), s, rt).add(D.box, '#a8543a', at(0, 0.55, -0.34), [3.7 * s, 1.1 * s, 0.66 * s], rt).add(D.box, '#5a4038', at(0, 1.5, -2.1), [3.9 * s, 3 * s, 0.1 * s], rt);
      for (const [a, b] of [[-1.9, 0.1], [1.9, 0.1], [-1.9, -2.1], [1.9, -2.1]]) B.add(LD.cyl, PAL.cana[1], at(a, 1.55, b), [0.1 * s, 3.1 * s, 0.1 * s]);
      if (s === 1) thatch(F, at, 4.9, 3.02, 0.85, ry, 5); else for (let r = 0; r < 5; r++) for (let i = 0; i <= 11; i++) F.add(D.cone, ['#d9a655', '#e8bd6c', '#c78f45'][(i + r) % 3], at(-2.45 + (i * 4.9) / 11 + (r % 2) * 0.18, 3.02 + r * 0.27, 0.85 - r * 0.42), [0.3 * s, 0.85 * s, 0.12 * s], [-2.45, ry, 0], { sw: 0.05 });
      [['#4fc3a1', -1.5, 0.3], ['#ff6b8f', -1.2, 0.24], ['#ffd23f', 1.2, 0.34]].forEach(([c, a, h]) => B.add(turned([[0, 0], [0.09, 0], [0.09, 0.6], [0.03, 0.78], [0.03, 1], [0, 1]], 8), c, at(a, 1.25, -0.1), [s, h * 1.6 * s, s])); d.coco(...at(0.6, 1.4, -0.1), 0.2 * s); d.coco(...at(0.95, 1.38, -0.05), 0.18 * s);
      for (let i = 0; i < 7; i++) B.add(D.dot, i % 2 ? '#ffd76a' : '#fff0c0', at(-1.95 + i * 0.65, 2.78 - (i % 2) * 0.1, 1.02), 0.085 * s, null, { glow: 1 }); farola(...at(0, 2.6, 1.1), 5.5 * s); gente.push([...at(-0.3, 0.5, -1), ry, 1.15 * s, FUR[2]], [...at(1, 0.45, -1.1), ry, 1.1 * s, FUR[1]]); return d;
    },
    // Torre del socorrista
    torre(x, z, y = 0, s = 1) {
      const p = (a, b, c) => [x + a * s, y + b * s, z + c * s], e = (...v) => v.map((q) => q * s);
      for (const a of [-1, 1]) for (const b of [-1, 1]) B.add(D.pole, '#f3ead8', p(a * 0.85, 0.8, b * 0.7), e(0.08, 1.7, 0.08), [b * 0.1, 0, -a * 0.1]);
      B.add(cbox(2.2, 0.14, 1.9, 0.04), '#e9d3a8', p(0, 1.62, 0), s); for (let i = 0; i < 6; i++) B.add(D.box, i % 2 ? '#ffffff' : '#ff4d5e', p(-0.75 + i * 0.3, 2.35, -0.1), e(0.3, 1.34, 1.1));
      B.add(D.box, '#2a5f8a', p(-0.1, 2.5, 0.46), e(0.85, 0.5, 0.02)).add(new THREE.ConeGeometry(1, 1, 4, 1).rotateY(Math.PI / 4), '#ff4d5e', p(0, 3.36, -0.1), e(1.6, 0.75, 1.15)).add(D.pole, '#f3ead8', p(0, 4.1, -0.1), e(0.035, 1.2, 0.035)).add(new THREE.TorusGeometry(0.27, 0.09, 7, 16), '#ff7a3d', p(0.66, 1.95, 0.98), s);
      F.add(TELA, '#2fcf76', p(0, 4.45, -0.1), e(0.85, 0.8, 1), null, { sw: (v) => v.x * 0.7 }); for (let i = 0; i < 5; i++) B.add(D.box, '#f3ead8', p(-0.4, 0.28 + i * 0.3, 1.42 - i * 0.1), e(0.6, 0.06, 0.09)); return d;
    },
    // Pasarela de tablas de (x0, z0) a (x1, z1), con postes y cuerda
    pasarela(x0, z0, x1, z1, w = 1.7, y = 0.18, cuerda = 1) {
      const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L, n = Math.round(L / 0.46), po = [[], []];
      for (let i = 0; i < n; i++) { const q = (i + 0.5) / n; B.add(cbox(w, 0.12, L / n - 0.05, 0.03), PAL.madera[i % 3], [x0 + (x1 - x0) * q, y, z0 + (z1 - z0) * q], 1, [0, a, 0], { low: PAL.maderaBaja, jit: 0.05 }); }
      for (let i = 0, m = Math.max(1, Math.round(L / 2.3)); i <= m; i++) for (const s of [-1, 1]) { const q = i / m, px = x0 + (x1 - x0) * q + uz * s * w * 0.5, pz = z0 + (z1 - z0) * q - ux * s * w * 0.5; B.add(LD.cyl, PAL.corteza, [px, y + 0.05, pz], [0.13, 1.5, 0.13], null, { low: PAL.cortezaBaja }).add(LD.cyl, '#fff1d2', [px, y + 0.74, pz], [0.15, 0.1, 0.15]); po[s > 0 ? 1 : 0].push([px, y + 0.62, pz]); }
      if (cuerda) for (const l of po) for (let i = 0; i < l.length - 1; i++) { const p = l[i], q = l[i + 1]; B.add(tube([p, [(p[0] + q[0]) / 2, p[1] - 0.24, (p[2] + q[2]) / 2], q], 0.04, 6, 4), '#f0dcae'); } return d;
    },
    valla(x0, z0, x1, z1, y = 0) { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 1.1)), a = Math.atan2(x1 - x0, z1 - z0); for (let i = 0; i <= n; i++) { const q = i / n; B.add(D.box, PAL.madera[0], [x0 + (x1 - x0) * q, y + 0.42, z0 + (z1 - z0) * q], [0.15, 0.86, 0.15], [0, a, 0], { low: PAL.maderaBaja }); } for (const h of [0.32, 0.64]) B.add(D.box, PAL.madera[2], [(x0 + x1) / 2, y + h, (z0 + z1) / 2], [0.07, 0.12, L], [0, a, 0], { low: '#a8693a' }); return d; },
    // Grada de tablones con público. ry: hacia dónde miran
    grada(x, z, ry = 0, w = 6, filas = 3, y = 0, lleno = 0.9) {
      const ca = Math.cos(ry), sa = Math.sin(ry), at = (a, b, c) => [x + a * ca + c * sa, y + b, z + c * ca - a * sa];
      for (let k = 0; k < filas; k++) { B.add(D.box, PAL.madera[k % 3], at(0, 0.2 + k * 0.44, -k * 0.78), [w, 0.16, 0.72], [0, ry, 0], { low: PAL.maderaBaja }); for (let q = -w / 2 + 0.3; q <= w / 2; q += 2) B.add(LD.cyl, PAL.corteza, at(q, 0.1 + k * 0.22, -k * 0.78), [0.1, 0.24 + k * 0.44, 0.1]); for (let i = 0, n = Math.floor(w / 0.92); i < n; i++) if (R() < lleno) gente.push([...at(-w / 2 + (i + 0.5) * (w / n) + (R() - 0.5) * 0.16, 0.28 + k * 0.44, -k * 0.78), ry, 0.9 + R() * 0.18, FUR[Math.floor(R() * FUR.length)]]); } return d;
    },
    publico(x, z, ry = 0, s = 1, y = 0, c = Math.floor(R() * FUR.length)) { gente.push([x, y, z, ry, s * (0.92 + R() * 0.16), FUR[c]]); return d; },
    // Tótem de madera con cara de animal
    totem(x, z, ry = 0, s = 1, y = 0, cols = ['#ff7a4d', '#ffd23f', '#2fb8b0']) {
      const ca = Math.cos(ry), sa = Math.sin(ry), at = (a, b, c) => [x + (a * ca + c * sa) * s, y + b * s, z + (c * ca - a * sa) * s], r = [0, ry, 0], e = (...v) => v.map((q) => q * s);
      B.add(cbox(1.25, 0.3, 1.15, 0.06), PAL.roca, at(0, 0.15, 0), s, r, { low: PAL.rocaBaja });
      for (let k = 0; k < 3; k++) { const h = 0.3 + k * 0.98; B.add(cbox(0.98, 0.92, 0.9, 0.1), cols[k], at(0, h + 0.48, 0), s, r, { low: mezcla(cols[k], '#3a2040', 0.35) }); for (const q of [-1, 1]) B.add(D.ball, '#ffffff', at(q * 0.22, h + 0.62, 0.45), e(0.16, 0.18, 0.07), r).add(D.dot, '#1d1b3a', at(q * 0.2, h + 0.61, 0.51), e(0.07, 0.09, 0.04), r); B.add(D.box, k === 1 ? '#7a2f3a' : '#fff6e0', at(0, h + 0.25, 0.46), e(0.5, k === 1 ? 0.2 : 0.13, 0.05), r); }
      for (const q of [-1, 1]) B.add(D.box, cols[0], at(q * 0.82, 1.86, 0), e(0.72, 0.42, 0.14), [0, ry, q * 0.35]).add(CONO4, cols[1], at(q * 0.3, 3.45, 0), e(0.2, 0.5, 0.2), r); return d;
    },
    letrero(x, z, ry, txt, w = 2.4, y = 0, h = 1.5) { const ca = Math.cos(ry), sa = Math.sin(ry); for (const q of [-0.36, 0.36]) B.add(LD.cyl, PAL.corteza, [x + ca * q * w, y + h / 2, z - sa * q * w], [0.09, h, 0.09]); B.add(cbox(w, 0.78, 0.13, 0.05), PAL.madera[1], [x, y + h, z], 1, [0, ry, 0], { low: PAL.maderaBaja }); const f = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.14, 0.66), skin(paint(512, 150, (c, a, b) => { c.font = '92px "Lilita One", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 18; c.lineJoin = 'round'; c.strokeStyle = '#6b3a1e'; c.strokeText(txt, a / 2, b / 2 + 6, a - 40); c.fillStyle = '#fff3d0'; c.fillText(txt, a / 2, b / 2 + 2, a - 40); }), { transparent: true })); f.position.set(x + sa * 0.075, y + h, z + ca * 0.075); f.rotation.y = ry; sueltos.push(f); return d; },
    // ---------- En el agua ----------
    velero(x, z, s = 1, c = '#ff6a4d', v = '#fff6e2', y = 0) { B.add(cbox(2.6, 0.55, 0.9, 0.24), c, [x, y + 0.15 * s, z], s, null, { low: mezcla(c, '#2a2050', 0.3) }); Q.add(D.box, '#fff6e2', [x, y + 0.33 * s, z + 0.47 * s], [2.4 * s, 0.09, 0.02]); B.add(LD.cyl, PAL.corteza, [x - 0.06 * s, y + 2 * s, z], [0.05 * s, 3.3 * s, 0.05 * s]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.5, 0, 1.4, 0.5, 0, 0, 3.5, 0, -0.12, 3, 0, -1, 0.6, 0, -0.12, 0.6, 0], 3)); g.computeVertexNormals(); Q.add(g, v, [x, y + 0.1 * s, z + 0.02], s, null, { glow: 0.96 }); return d; },
    barca(x, z, ry = 0, s = 1, c = '#ff6a4d', y = -0.35) { const ca = Math.cos(ry), sa = Math.sin(ry), at = (a, b, q) => [x + (a * ca + q * sa) * s, y + b * s, z + (q * ca - a * sa) * s], r = [0, ry, 0], e = (...v) => v.map((q) => q * s); B.add(D.ball, c, at(0, 0.16, 0), e(1.5, 0.46, 0.66), r, { low: mezcla(c, '#2a2050', 0.35) }).add(D.ball, '#fff1d2', at(0, 0.34, 0), e(1.36, 0.3, 0.54), r).add(D.ball, PAL.madera[0], at(0, 0.44, 0), e(1.2, 0.22, 0.42), r); for (const q of [-0.55, 0.4]) B.add(D.box, PAL.madera[2], at(q, 0.63, 0), e(0.26, 0.07, 0.96), r); B.add(LD.cyl, PAL.madera[1], at(0.05, 0.75, 0.2), e(0.04, 2.1, 0.04), [0.2, ry + 0.4, 1.2]); return d; },
    boya(x, z, s = 0.6, y = -0.4) { B.add(turned([[0, 0], [0.6, 0.05], [0.62, 0.34], [0.36, 0.6], [0.12, 1.5], [0, 1.5]], 10), '#ff4d5e', [x, y, z], s, null, { low: '#c22c48' }).add(LD.cyl, '#fff6e0', [x, y + 0.86 * s, z], [0.31 * s, 0.24 * s, 0.31 * s]).add(D.dot, '#ffd23f', [x, y + 1.62 * s, z], 0.17 * s); return d; },
    coral(x, z, s = 1, y = 0, col = '#ff6f91') { for (let i = 0; i < 6; i++) { const a = i * 1.05 + x, l = 0.55 + (i % 3) * 0.28; B.add(tube([[0, 0, 0], [Math.cos(a) * 0.18, l * 0.5, Math.sin(a) * 0.14], [Math.cos(a) * 0.42, l, Math.sin(a) * 0.3]], 0.09, 5, 5), col, [x, y, z], s, null, { low: mezcla(col, '#3a2060', 0.4) }).add(D.dot, mezcla(col, '#ffffff', 0.45), [x + Math.cos(a) * 0.42 * s, y + l * s, z + Math.sin(a) * 0.3 * s], 0.13 * s); } return d; },
    // ---------- Trastos de playa ----------
    coco(x, y, z, s = 0.28) { B.add(D.ball, '#8a5a34', [x, y, z], s, null, { low: '#5a3820' }); return d; },
    sombrilla(x, z, a = '#ff4d6d', b = '#fff6e6', y = 0, r = 1.4) { parasol(B, x, y, z, r, a, b); sombra(x + 0.5, z - 0.4, r * 1.05, y, 0.26, 0, 0); return d; },
    toalla(x, z, a = 0, col = '#3fa9ff', y = 0) { B.add(cbox(1.05, 0.05, 2, 0.02), col, [x, y + 0.03, z], 1, [0, a, 0]); for (const k of [-0.62, 0, 0.62]) Q.add(D.box, '#fff6e6', [x + Math.sin(a) * k, y + 0.062, z + Math.cos(a) * k], [1, 0.012, 0.16], [0, a, 0]); return d; },
    surf(x, z, c = '#ffd23f', e = '#ff4d6d', a = 0.1, y = 0) { sombra(x, z, 0.5, y); B.add(D.ball, c, [x, y + 1.15, z], [0.36, 1.35, 0.08], [0.06, 0, a]).add(D.ball, e, [x, y + 1.15, z + 0.03], [0.09, 1.3, 0.075], [0.06, 0, a]); return d; },
    pelota(x, z, r = 0.42, y = 0) { sombra(x, z, 1.4 * r, y); beachBall(B, x, y, z, r); return d; },
    cubo(x, z, c = '#2f9bff', y = 0) { sombra(x, z, 0.55, y); B.add(turned([[0, 0], [0.22, 0], [0.31, 0.36], [0.35, 0.37], [0.35, 0.43], [0.3, 0.43], [0.26, 0.34], [0, 0.32]], 14), c, [x, y, z]).add(D.ball, '#eec987', [x, y + 0.36, z], [0.27, 0.12, 0.27]).add(cbox(0.55, 0.05, 0.07, 0.02), '#ffd23f', [x + 0.7, y + 0.05, z + 0.4], 1, [0, 0.6, 0]).add(cbox(0.24, 0.045, 0.2, 0.02), '#ffd23f', [x + 1, y + 0.05, z + 0.18], 1, [0, 0.6, 0]); return d; },
    castillo(x, z, s = 1, y = 0) { sombra(x, z, 1.2 * s, y); const t = (a, b, r, h) => { B.add(turned([[0, 0], [r * 1.12, 0], [r, h * 0.85], [r * 1.12, h * 0.88], [r * 1.12, h], [0, h]], 10), '#eec987', [x + a * s, y, z + b * s], s, null, { low: '#c99a5c' }); for (let i = 0; i < 5; i++) { const g = i * 1.257; B.add(D.box, '#eec987', [x + (a + Math.cos(g) * r * 0.92) * s, y + (h + 0.04) * s, z + (b + Math.sin(g) * r * 0.92) * s], 0.1 * s, [0, -g, 0]); } }; t(0, 0, 0.3, 0.72); t(0.62, 0.2, 0.22, 0.42); t(-0.55, 0.3, 0.24, 0.5); B.add(LD.cyl, '#9a6b3c', [x, y + 0.95 * s, z], [0.02 * s, 0.5 * s, 0.02 * s]); F.add(BANDERA, '#ff4d6d', [x + 0.01, y + 1.17 * s, z], 0.5 * s, [0, 0, Math.PI / 2], { sw: (v) => -v.y * 0.6 }); return d; },
    estrella(x, z, s = 0.3, col = '#ff7a59', y = 0.05) { B.add(D.ball, col, [x, y, z], [s * 0.5, s * 0.24, s * 0.5]); for (let i = 0; i < 5; i++) { const a = x + i * 1.257; B.add(D.cone, col, [x + Math.cos(a) * s * 0.66, y, z + Math.sin(a) * s * 0.66], [s * 0.33, s, s * 0.17], [Math.PI / 2, 0, a - Math.PI / 2]); } return d; },
    conchas(x, z, r = 2, n = 6) { if (pocos()) return d; for (let i = 0; i < n; i++) Q.add(i % 3 ? ICO0 : D.dot, ['#ffe9d6', '#ffc9d8', '#e2c79a', '#ffffff'][i % 4], [x + (R() - 0.5) * 2 * r, 0.03, z + (R() - 0.5) * 1.4 * r], [0.07 + R() * 0.07, 0.05, 0.07 + R() * 0.05], [0, R() * 6, 0]); return d; },
    flotador(x, y, z, s = 0.6, col = '#ff5f6e') { for (let i = 0; i < 8; i++) B.add(new THREE.TorusGeometry(1, 0.34, 8, 4, Math.PI / 4), i % 2 ? '#ffffff' : col, [x, y, z], s, [Math.PI / 2, 0, (i * Math.PI) / 4]); return d; },
    // Monte espeso repartido al azar en un óvalo. o: { y, s, palm, arb, tono, evita(x, z) }
    selva(x, z, rx, rz, n = 12, o = {}) {
      n = Math.max(2, Math.round(n * CAL.mod));
      for (let i = 0, k = 0; i < n && k < n * 6; k++) {
        const a = R() * PI2, q = Math.sqrt(R()), u = x + Math.cos(a) * rx * q, v = z + Math.sin(a) * rz * q, s = (o.s || 1) * (0.85 + R() * 0.35), t = R(), y = o.y || 0; if (o.evita && o.evita(u, v)) continue; i++;
        if (t < (o.palm ?? 0.3)) d.palmera(u, v, 3.6 + R() * 1.2, 0.5 + R() * 0.9, R() * PI2, s * 1.05, y - 0.1); else if (t < (o.palm ?? 0.3) + (o.arb ?? 0.22)) d.arbol(u, v, s * 0.95, y, o.tono ?? (R() < 0.18 ? 1 : R() < 0.2 ? 2 : 0)); else if (t < 0.76) d.mata(u, v, s, y, R() < 0.45 ? 1 + i : 0); else if (t < 0.86) d.roca(u, v, s * 0.8, y); else if (t < 0.94) d.helecho(u, v, s, y); else d.flores(u, v, 0.8, 7, y);
      } return d;
    },
    // ---------- A la escena ----------
    // Junta todo en tres o cuatro mallas. hop = saltos del público; luces = halo de las antorchas
    mete(world, clock, { hop = { value: 0.25 }, amp = 0.12, halo = 1, ink = 0.0028 } = {}) {
      const g = new THREE.Group();
      if (suelo.I.length) { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(suelo.P, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(suelo.C, 3)); q.setIndex(suelo.I); q.computeVertexNormals(); const m = new THREE.Mesh(q, relumbra(noInk(new THREE.MeshBasicMaterial({ vertexColors: true })), LUZ.dia, { llano: true })); m.matrixAutoUpdate = false; g.add(m); }
      if (verdes.length && CAL.agua) { const m = hierbas(verdes, luz, d.claro, R); if (m) g.add(m); }
      if (sombras.length) {
        const P = [], C = [], I = [], n = 14; for (const [x, y, z, rx, rz, k] of sombras) { const o = P.length / 3; P.push(x, y, z); C.push(0.2, 0.13, 0.22, k); for (const [q, a] of [[0.62, k * 0.82], [1, 0]]) for (let i = 0; i < n; i++) { const g1 = (i / n) * PI2; P.push(x + Math.cos(g1) * rx * q, y, z + Math.sin(g1) * rz * q); C.push(0.2, 0.13, 0.22, a); } for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = o + 1 + i, b = o + 1 + j; I.push(o, b, a, a, b, a + n, b, b + n, a + n); } }
        const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); q.setIndex(I); const m = new THREE.Mesh(q, noInk(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }))); m.matrixAutoUpdate = false; m.renderOrder = 1; g.add(m);
      }
      if (B.tris) g.add(B.mesh({ ink })); if (Q.tris) g.add(Q.mesh({ two: true })); if (F.tris) g.add(F.mesh({ two: true, sway: clock, amp }));
      if (gente.length) for (const m of crowd(clock, hop, gente, luz)) g.add(m);
      if (llamas.length && halo) { const m = glows(llamas); if (m) g.add(m); }
      g.traverse((o) => { if (o.layers.isEnabled(4)) daSombra(o); }); if (sueltos.length) g.add(...sueltos); g.hop = hop; g.tris = (B.tris + Q.tris + F.tris) | 0; world.add(g); return g;
    },
  };
  return d;
}

// ---------- Cielo del juego ----------
// El de la hora que sea (luz.js): con sus nubes, el sol o la luna y las estrellas. De noche salen luciérnagas
export function cieloCoco(world) { const m = domo(); m.add(luciernagas()); world.add(m); return m; }
export function luciernagas(n = Math.round(34 * CAL.fx), r = 15, y1 = 3.6) {
  const m = motes(LZ.uT, { n: Math.max(4, n), box: [-r, r, 0.3, y1, -r, r * 0.7], vel: [0.16, 0.05, 0.08], size: [0.045, 0.085], cols: ['#fff08a', '#d8ff8a', '#ffe0a0'], sway: 0.8, alpha: 1 }); m.material.uniforms.uA = LZ.uNoc; return m;
}
export const gaviotas = (world, clock, y = 8, z = -26) => { const g = gulls([[15, y, z, 0.18, 0.8], [20, y + 1.4, z - 6, 0.13, 0.9], [26, y + 3, z - 12, 0.1, 1]]); g.step(0); g.onBeforeRender = () => g.step(clock.value); world.add(g); return g; };

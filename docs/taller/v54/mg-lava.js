// Baile volcánico: una pista de baile de piedras pintadas, cada una con su forma y su dibujo, sobre la lava del volcán.
// Suena la música; cuando para, se encienden de 5 a 2 casillas seguras y hay unos segundos para subirse.
// Te mueves libre con la joystick y saltas con el botón: parado saltas en el sitio y corriendo das un salto largo.
// Si caes encima de otro, lo aturdes dos segundos. Las casillas que se van a hundir se agrietan, en el último medio segundo
// tiemblan, y al acabar el tiempo se rompen todas a la vez y los trozos caen a la lava: si estás en el aire, cuenta dónde caes.
import * as THREE from './vendor/three.module.min.js';
import { buildAnimal, animateAnimal, toon, G, flat } from './scene.js';
import { sfx, setMusic, musicCut, tone, hiss } from './sfx.js';
import { MGDBG, wait, rand, clamp, confetti, stepFx, scoreHud, podium, rankBy, teamAvg, liveSender, vibrate, nameTag, practice, dpad, holdBtn } from './mgkit.js';
import { performance, setTimeout, clearTimeout, setInterval, clearInterval } from './reloj.js';

const COLS = 6, ROWS = 5, N = COLS * ROWS, CELL = 2.1, R = 0.4, MAXR = 12;
const WALK = 4.2;                       // unidades por segundo andando
const LEAP_D = CELL * 1.25, LEAP_T = 0.5, LEAP_H = 1.15;   // salto largo: algo más de una casilla y más rápido que andar
const HOP_T = 0.5, HOP_H = 1.05;        // salto en el sitio
// Pisotón: 2 s aturdido; desde el pisotón, 3 s sin que te puedan volver a pisar (1 s libre al recuperarte)
const JUMP_CD = 0.25, STUN = 2, IMMUNE = 3, STOMP_R = 0.8, SHAKE = 0.5;
const WARN = 1.2;                       // desde aquí se ven agrietarse las que se van a hundir (solo es dibujo: las reglas no cambian)
// «Rocas heladas» (versión especial): se coge y se pierde velocidad poco a poco (por segundo: empujando y soltando) y del salto se sale patinando
const ICE = { push: 3.4, free: 2.3, land: 0.75, bounce: 0.35 };
// Bots por dificultad (0 fácil, 1 normal, 2 difícil): lo que tardan en salir al parar la música, cuánto fallan de casilla,
// cuánto buscan pisar, cuánto saltan para llegar antes y cuánto se despistan (y no van a una verde) según avanza la partida
const BOT = [
  { react: [0.8, 1.7], second: 0.45, stomp: 0.05, leap: 0.8, lost: [0.05, 0.035] },
  { react: [0.3, 0.85], second: 0.14, stomp: 0.22, leap: 3, lost: [0, 0] },
  { react: [0.12, 0.4], second: 0.03, stomp: 0.42, leap: 5, lost: [0, 0] },
];
const SAFE = [5, 5, 4, 4, 3, 3, 2, 2];
const cx = (c) => ((c % COLS) - (COLS - 1) / 2) * CELL;
const cz = (c) => (Math.floor(c / COLS) - (ROWS - 1) / 2) * CELL;
function cellOf(x, z) {
  const i = Math.round(x / CELL + (COLS - 1) / 2), j = Math.round(z / CELL + (ROWS - 1) / 2);
  return i < 0 || j < 0 || i >= COLS || j >= ROWS ? -1 : j * COLS + i;
}
export const roundSafe = (r) => SAFE[r - 1] ?? 2;
export const roundTime = (r) => Math.max(2, 5 - Math.floor((r - 1) / 2));

// ======================================================================
// Piezas del volcán. Todo se construye una vez al cargar el minijuego y se reutiliza:
// las losas van en mallas instanciadas (una por forma de trozo) y las partículas se mueven en la tarjeta gráfica.
// ======================================================================
const LAVA_Y = -3.2, TH = 0.62, TAU = Math.PI * 2;
const CRZ = -2.2, CRX = 11.7, CRD = 10.7;   // el cráter: centro en z y semiejes a ras de lava
const easeOut = (x) => 1 - (1 - x) * (1 - x) * (1 - x);
const easeBack = (x) => 1 + 2.70158 * (x - 1) * (x - 1) * (x - 1) + 1.70158 * (x - 1) * (x - 1);
// Azar con semilla: las rocas salen siempre iguales
function seeded(a) {
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const lin = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const mix3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const mul3 = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const INK = [0.035, 0.03, 0.075];
const ROCK = { top: lin('#6d7382'), top2: lin('#535968'), wall: lin('#3b3743'), hot: lin('#ff6418'), in0: lin('#8a3a22'), in1: lin('#ffab33') };

// Sopa de triángulos de caras planas con color por vértice. «out» dice hacia dónde mira la cara (así no hay que cuidar el orden).
class Soup {
  constructor() { this.p = []; this.c = []; }
  tri(a, b, c, ca, cb, cc, out) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    if (out && (uy * vz - uz * vy) * out[0] + (uz * vx - ux * vz) * out[1] + (ux * vy - uy * vx) * out[2] < 0) { [b, c] = [c, b]; [cb, cc] = [cc, cb]; }
    this.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    this.c.push(ca[0], ca[1], ca[2], cb[0], cb[1], cb[2], cc[0], cc[1], cc[2]);
  }
  // a-b-c-d seguidos alrededor de la cara
  quad(a, b, c, d, ca, cb, cc, cd, out) { this.tri(a, b, c, ca, cb, cc, out); this.tri(a, c, d, ca, cc, cd, out); }
  get n() { return this.p.length / 9; }
  // Contorno propio: las caras de [t0, t1) infladas y del revés, en tinta. Vale también en mallas instanciadas,
  // donde el contorno general del juego no sirve.
  hull(t0, t1, th) {
    const P = this.p, acc = new Map();
    const key = (i) => `${Math.round(P[i] * 400)},${Math.round(P[i + 1] * 400)},${Math.round(P[i + 2] * 400)}`;
    for (let t = t0; t < t1; t++) {
      const o = t * 9, ux = P[o + 3] - P[o], uy = P[o + 4] - P[o + 1], uz = P[o + 5] - P[o + 2], vx = P[o + 6] - P[o], vy = P[o + 7] - P[o + 1], vz = P[o + 8] - P[o + 2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      for (let k = 0; k < 3; k++) { const kk = key(o + k * 3), a = acc.get(kk) || [0, 0, 0]; a[0] += nx; a[1] += ny; a[2] += nz; acc.set(kk, a); }
    }
    for (let t = t0; t < t1; t++) {
      const o = t * 9, v = [];
      for (let k = 0; k < 3; k++) { const i = o + k * 3, a = acc.get(key(i)), l = Math.hypot(a[0], a[1], a[2]) || 1; v.push([P[i] + (a[0] / l) * th, P[i + 1] + (a[1] / l) * th, P[i + 2] + (a[2] / l) * th]); }
      this.p.push(...v[0], ...v[2], ...v[1]);
      this.c.push(...INK, ...INK, ...INK);
    }
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeVertexNormals();
    return g;
  }
}

// Una losa de roca: contorno irregular con las esquinas matadas, partida en un trozo central y M trozos alrededor.
// Devuelve la geometría de cada trozo (centrada en su centro, para que gire sobre sí mismo al caer) y la de las grietas.
// Formas de las piedras, por la distancia al borde en cada dirección: canto redondeado, de cinco lados, de tres lóbulos y de siete lados.
const FORMAS = [
  (a) => 1.1 / Math.pow(Math.pow(Math.abs(Math.cos(a)), 2.7) + Math.pow(Math.abs(Math.sin(a)), 2.7), 1 / 2.7) * 0.92,
  (a) => lados(a, 5, 0.3, 0.97), (a) => 1.07 + 0.1 * Math.cos(3 * a + 0.5), (a) => lados(a, 7, 0.1, 1.01),
];
function lados(a, n, giro, r) { const p = TAU / n, k = (((a - giro) % p) + p) % p - p / 2; return Math.min(1.17, r / Math.cos(k)); }
function tileVariant(seed, M, forma) {
  const rnd = seeded(seed), rr = (a, b) => a + (b - a) * rnd();
  const TOP = (CELL - 0.14) / 2 - 0.08;
  const shade = (x, z) => mix3(ROCK.top, ROCK.top2, clamp((Math.max(Math.abs(x), Math.abs(z)) / TOP - 0.35) / 0.65, 0, 1));
  const vert = (x, z, edge) => {
    const o = { t: [x, 0, z], ct: mul3(shade(x, z), rr(0.93, 1.07)) };
    if (edge) {
      const l = Math.hypot(x, z) || 1, rx = x * (1 + 0.085 / l), rz = z * (1 + 0.085 / l), tp = rr(0.74, 0.84);
      o.r = [rx, -0.085, rz]; o.b = [rx * tp, -TH + rr(-0.07, 0.07), rz * tp];
    } else o.b = [x * 0.8 + rr(-0.03, 0.03), -TH + rr(-0.08, 0.08), z * 0.8 + rr(-0.03, 0.03)];
    return o;
  };
  // Contorno de arriba, girando en sentido creciente del ángulo
  const B = [];
  for (let i = 0; i < 22; i++) {
    const a = -Math.PI + ((i + rr(-0.18, 0.18)) / 22) * TAU, c = Math.cos(a), s = Math.sin(a), tope = 1 / Math.max(Math.abs(c), Math.abs(s));   // nunca se sale de su casilla
    const d = TOP * Math.min(tope, forma(a)) - (rnd() < 0.2 ? rr(0.05, 0.09) : rr(0, 0.03));
    B.push(vert(c * d, s * d, true));
  }
  // Trozo central y grietas que salen de sus esquinas hasta el borde, en zigzag
  const c0 = [rr(-0.1, 0.1), rr(-0.1, 0.1)], ph = rr(0, TAU), nb = B.length;
  const angB = B.map((v) => Math.atan2(v.t[2], v.t[0]));
  const I = [], Mid = [], bi = [];
  for (let j = 0; j < M; j++) {
    const a = ph + ((j + rr(-0.2, 0.2)) / M) * TAU, r = rr(0.27, 0.42);
    const v = vert(c0[0] + Math.cos(a) * r, c0[1] + Math.sin(a) * r);
    const tg = Math.atan2(c0[1] + Math.sin(a) * 0.95, c0[0] + Math.cos(a) * 0.95);
    let best = 0, bd = 9;
    angB.forEach((b, i) => { const d = Math.abs(Math.atan2(Math.sin(b - tg), Math.cos(b - tg))); if (d < bd) { bd = d; best = i; } });
    const e = B[best], f = rr(0.42, 0.6), px = -(e.t[2] - v.t[2]), pz = e.t[0] - v.t[0], pl = Math.hypot(px, pz) || 1, off = rr(-0.1, 0.1);
    I.push(v); bi.push(best);
    Mid.push(vert(v.t[0] + (e.t[0] - v.t[0]) * f + (px / pl) * off, v.t[2] + (e.t[2] - v.t[2]) * f + (pz / pl) * off));
  }
  const polys = [I.slice()];
  for (let j = 0; j < M; j++) {
    const jn = (j + 1) % M, poly = [I[j], Mid[j]];
    for (let i = bi[j]; ; i = (i + 1) % nb) { poly.push(B[i]); if (i === bi[jn]) break; }
    poly.push(Mid[jn], I[jn]);
    polys.push(poly);
  }
  const chunks = polys.map((poly) => {
    const n = poly.length, S = new Soup();
    let mx = 0, mz = 0, bx = 0, by = 0, bz = 0;
    for (const v of poly) { mx += v.t[0] / n; mz += v.t[2] / n; bx += v.b[0] / n; by += v.b[1] / n; bz += v.b[2] / n; }
    const cen = [mx, -TH / 2, mz], L = (p) => [p[0] - mx, p[1] + TH / 2, p[2] - mz];
    const cTop = shade(mx, mz), cBot = mix3(ROCK.wall, ROCK.hot, 0.7), wHot = mix3(ROCK.wall, ROCK.hot, 0.55);
    // 1) Borde de fuera (bisel y pared): lo único que lleva contorno
    for (let i = 0; i < n; i++) {
      const p = poly[i], q = poly[(i + 1) % n];
      if (!p.r || !q.r) continue;
      const ox = (p.t[0] + q.t[0]) / 2, oz = (p.t[2] + q.t[2]) / 2;
      S.quad(L(p.t), L(q.t), L(q.r), L(p.r), mul3(p.ct, 1.14), mul3(q.ct, 1.14), mix3(ROCK.wall, q.ct, 0.45), mix3(ROCK.wall, p.ct, 0.45), [ox, 0.6, oz]);
      S.quad(L(p.r), L(q.r), L(q.b), L(p.b), ROCK.wall, ROCK.wall, wHot, wHot, [ox, 0, oz]);
    }
    const nOut = S.n;
    // 2) Cara de arriba, paredes de las grietas (al rojo por dentro) y cara de abajo
    for (let i = 0; i < n; i++) {
      const p = poly[i], q = poly[(i + 1) % n];
      S.tri([0, TH / 2, 0], L(p.t), L(q.t), cTop, p.ct, q.ct, [0, 1, 0]);
      S.tri(L([bx, by, bz]), L(p.b), L(q.b), cBot, cBot, cBot, [0, -1, 0]);
      if (p.r && q.r) continue;
      S.quad(L(p.t), L(q.t), L(q.b), L(p.b), ROCK.in0, ROCK.in0, ROCK.in1, ROCK.in1, [(p.t[0] + q.t[0]) / 2 - mx, 0, (p.t[2] + q.t[2]) / 2 - mz]);
    }
    S.hull(0, nOut, 0.036);
    return { geo: S.geo(), cen };
  });
  // Grietas: tiras finas sobre la cara de arriba. aN = (ancho hacia cada lado en x y z, distancia al centro 0..1, lado ±1)
  const cp = [], cn = [], ci = [];
  const seg = (p, q, d0, d1, w0, w1) => {
    const dx = q[0] - p[0], dz = q[2] - p[2], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l, o = cp.length / 3;
    for (const [v, d, w] of [[p, d0, w0], [q, d1, w1]]) for (const s of [1, -1]) { cp.push(v[0], 0.016, v[2]); cn.push(nx * s * w, nz * s * w, d, s); }
    ci.push(o, o + 2, o + 1, o + 1, o + 2, o + 3);
  };
  for (let j = 0; j < M; j++) {
    seg(I[j].t, I[(j + 1) % M].t, 0.04, 0.04, 1, 1);
    seg(I[j].t, Mid[j].t, 0.08, 0.5, 1, 0.8);
    seg(Mid[j].t, B[bi[j]].t, 0.5, 1, 0.8, 0.35);
  }
  const crackGeo = new THREE.BufferGeometry();
  crackGeo.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3));
  crackGeo.setAttribute('aN', new THREE.Float32BufferAttribute(cn, 4));
  crackGeo.setIndex(ci);
  return { chunks, crackGeo };
}

// La columna que sostiene cada losa y se hunde con ella
function pillarGeo() {
  const rnd = seeded(77), rr = (a, b) => a + (b - a) * rnd(), S = new Soup(), n = 7;
  const ys = [-0.5, -1.5, -2.6, -3.8], rs = [0.6, 0.55, 0.66, 0.92];
  const cols = [mul3(ROCK.wall, 0.95), mul3(ROCK.wall, 0.8), mix3(ROCK.wall, ROCK.hot, 0.4), mix3(ROCK.wall, ROCK.hot, 0.95)];
  const ring = ys.map((y, j) => Array.from({ length: n }, (_, i) => {
    const a = ((i + rr(-0.18, 0.18)) / n) * TAU, r = rs[j] * rr(0.9, 1.1);
    return [Math.cos(a) * r, y + (j === 1 || j === 2 ? rr(-0.15, 0.15) : 0), Math.sin(a) * r];
  }));
  for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) {
    const i2 = (i + 1) % n, a = ring[j][i], b = ring[j][i2];
    S.quad(a, b, ring[j + 1][i2], ring[j + 1][i], cols[j], cols[j], cols[j + 1], cols[j + 1], [a[0] + b[0], 0, a[2] + b[2]]);
  }
  const nSide = S.n;
  for (let i = 0; i < n; i++) S.tri([0, -0.5, 0], ring[0][i], ring[0][(i + 1) % n], cols[0], cols[0], cols[0], [0, 1, 0]);
  S.hull(0, nSide, 0.036);
  return S.geo();
}

// El interior del cráter: pared en anillos irregulares, dientes de roca en la orilla, islotes, la roca de los quemados
// y las cintas por donde baja la lava. Una sola malla para la roca y otra para las cascadas.
const FALL_SEG = [24, 28, 38, 41], CR_N = 44;
function craterParts(shameX) {
  const rnd = seeded(4242), rr = (a, b) => a + (b - a) * rnd(), S = new Soup();
  const prof = [[-4.2, -0.8, 0], [-2.85, 0.15, 0.3], [-1.4, 1.0, 0.55], [0.9, 2.4, 0.85], [4.4, 3.4, 1.1], [9.5, 6.2, 1.5]];   // [altura, cuánto se abre, irregularidad]
  const rock = lin('#4d3d48'), dark = lin('#2b202b'), hot = lin('#ff5a14'), warm = lin('#8f3d2b'), ledge = lin('#6e6672');
  const strata = [hot, mix3(warm, hot, 0.5), mix3(rock, warm, 0.5), rock, mix3(rock, dark, 0.55), dark];
  const colAt = (y) => mul3(y < -3 ? hot : y < -1.4 ? mix3(mix3(warm, hot, 0.5), rock, (y + 3) / 1.6) : y < 2 ? mix3(rock, mix3(rock, dark, 0.55), (y + 1.4) / 3.4) : dark, rr(0.86, 1.14));
  const calm = new Set();
  for (const f of FALL_SEG) { calm.add(f); calm.add((f + 1) % CR_N); }
  const ring = prof.map(([y, dr, amp], j) => Array.from({ length: CR_N }, (_, i) => {
    const still = calm.has(i), a = ((i + (j && !still ? rr(-0.3, 0.3) : 0)) / CR_N) * TAU, k = 1 + (dr + (still ? 0 : rr(-amp, amp))) / 11;
    return [Math.cos(a) * CRX * k, y + (j && j < 5 && !still ? rr(-0.35, 0.35) : 0), CRZ + Math.sin(a) * CRD * k];
  }));
  for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < CR_N; i++) {
    const i2 = (i + 1) % CR_N, a = ring[j][i], b = ring[j][i2], c = ring[j + 1][i2], d = ring[j + 1][i];
    const am = ((i + 0.5) / CR_N) * TAU, out = [-Math.cos(am), 0.5, -Math.sin(am)], lava = FALL_SEG.includes(i);
    const c0 = lava ? mix3(strata[j], hot, 0.65) : mul3(strata[j], rr(0.85, 1.15)), c1 = lava ? mix3(strata[j + 1], hot, 0.65) : mul3(strata[j + 1], rr(0.85, 1.15));
    if (lava || rnd() < 0.5) { S.tri(a, b, c, c0, c0, c1, out); S.tri(a, c, d, c0, c1, c1, out); } else { S.tri(a, b, d, c0, c0, c1, out); S.tri(b, c, d, c0, c1, c1, out); }
  }
  // Dientes de roca y montículos: una base, un anillo intermedio y la punta
  const spike = (x, z, r, h, y0, lx, lz) => {
    const n = 5 + Math.floor(rnd() * 3), a0 = rr(0, TAU), base = [], mid = [], tip = [x + lx, y0 + h, z + lz];
    for (let i = 0; i < n; i++) {
      const a = a0 + ((i + rr(-0.25, 0.25)) / n) * TAU, m = rr(0.45, 0.7), rb = r * rr(0.85, 1.15);
      base.push([x + Math.cos(a) * rb, y0, z + Math.sin(a) * rb]);
      mid.push([x + lx * 0.5 + Math.cos(a) * r * m, y0 + h * rr(0.4, 0.6), z + lz * 0.5 + Math.sin(a) * r * m]);
    }
    for (let i = 0; i < n; i++) {
      const i2 = (i + 1) % n, out = [(base[i][0] + base[i2][0]) / 2 - x, 0.3, (base[i][2] + base[i2][2]) / 2 - z];
      const cb = colAt(y0), cm = colAt(mid[i][1]), ct = colAt(y0 + h);
      S.quad(base[i], base[i2], mid[i2], mid[i], cb, cb, cm, cm, out);
      S.tri(mid[i], mid[i2], tip, cm, cm, ct, out);
    }
  };
  const fallA = FALL_SEG.map((f) => ((f + 0.5) / CR_N) * TAU);
  for (let k = 0; k < 20; k++) {
    const a = ((k + rr(-0.3, 0.3)) / 20) * TAU;
    if (fallA.some((f) => Math.abs(Math.atan2(Math.sin(a - f), Math.cos(a - f))) < 0.17) || Math.abs(Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI))) < 0.5) continue;
    const kk = 1 + rr(-0.2, 0.5) / 11;
    spike(Math.cos(a) * CRX * kk, CRZ + Math.sin(a) * CRD * kk, rr(0.8, 1.7), rr(2.4, 5.6), -4, Math.cos(a) * rr(0, 0.8), Math.sin(a) * rr(0, 0.8));
  }
  for (const [x, z, r, h] of [[-7.1, -8.7, 1.1, 1.5], [5.3, -10.5, 1.35, 1.7], [-1.5, -12.0, 0.9, 1.3], [7.7, 3.7, 1.0, 1.4], [8.7, -5.9, 0.8, 1.6]]) spike(x, z, r, h, -3.7, rr(-0.15, 0.15), rr(-0.15, 0.15));
  // Roca de los quemados: una repisa llana pegada a la pared de la izquierda
  {
    const n = 14, x0 = shameX - 0.55, hx = 2.15, hz = 3.3, top = [], rim = [], bot = [];
    for (let i = 0; i < n; i++) {
      const a = ((i + rr(-0.2, 0.2)) / n) * TAU, c = Math.cos(a), s = Math.sin(a), q = rr(0.93, 1) / Math.pow(Math.pow(Math.abs(c), 3) + Math.pow(Math.abs(s), 3), 1 / 3);
      top.push([x0 + c * hx * q, 0, s * hz * q]);
      rim.push([x0 + c * (hx * q + 0.13), -0.15, s * (hz * q + 0.13)]);
      bot.push([x0 + c * hx * q * 1.12 + rr(-0.2, 0.2), -4.1, s * hz * q * 1.1 + rr(-0.2, 0.2)]);
    }
    for (let i = 0; i < n; i++) {
      const i2 = (i + 1) % n, out = [top[i][0] + top[i2][0] - 2 * x0, 0, top[i][2] + top[i2][2]], c1 = mul3(ledge, rr(0.92, 1.08));
      S.tri([x0, 0, 0], top[i], top[i2], mul3(ledge, 0.8), c1, c1, [0, 1, 0]);
      S.quad(top[i], top[i2], rim[i2], rim[i], mul3(c1, 1.15), mul3(c1, 1.15), rock, rock, [out[0], 2, out[2]]);
      S.quad(rim[i], rim[i2], bot[i2], bot[i], rock, rock, hot, hot, out);
    }
  }
  // Cascadas: una cinta pegada a la franja lisa de la pared, de arriba hasta la lava
  const fp = [], fuv = [], fix = [], falls = [];
  for (const f of FALL_SEG) {
    const i2 = (f + 1) % CR_N, o = fp.length / 3, am = ((f + 0.5) / CR_N) * TAU, nx = -Math.cos(am) * 0.16, nz = -Math.sin(am) * 0.16;
    const kk = (ring[1][f][1] - (LAVA_Y - 0.12)) / (ring[1][f][1] - ring[0][f][1]);
    const path = [5, 4, 3, 2, 1].map((j) => [ring[j][f], ring[j][i2]]);
    path.push([mix3(ring[1][f], ring[0][f], kk), mix3(ring[1][i2], ring[0][i2], kk)]);
    let v = 0, prev = null;
    path.forEach(([a, b], k) => {
      const l = mix3(a, b, 0.17), r = mix3(a, b, 0.83), m = mix3(a, b, 0.5);
      if (prev) v += Math.hypot(m[0] - prev[0], m[1] - prev[1], m[2] - prev[2]);
      prev = m;
      fp.push(l[0] + nx, l[1] + 0.12, l[2] + nz, r[0] + nx, r[1] + 0.12, r[2] + nz); fuv.push(0, v, 1, v);
      if (k) fix.push(o + k * 2 - 2, o + k * 2 - 1, o + k * 2, o + k * 2 - 1, o + k * 2 + 1, o + k * 2);
    });
    falls.push({ x: prev[0] + nx * 4.5, z: prev[2] + nz * 4.5 });
  }
  const fallGeo = new THREE.BufferGeometry();
  fallGeo.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3));
  fallGeo.setAttribute('uv', new THREE.Float32BufferAttribute(fuv, 2));
  fallGeo.setIndex(fix);
  return { geo: S.geo(), fallGeo, falls };
}

// Textura de ruido repetible para la lava: R y A = manchas suaves, G = cercanía al borde de las placas, B = número de placa
export function noiseTex() {
  const n = 128, rnd = seeded(9), d = new Uint8Array(n * n * 4);
  const lattice = (m) => { const a = new Float32Array(m * m); for (let i = 0; i < a.length; i++) a[i] = rnd(); return a; };
  const sm = (t) => t * t * (3 - 2 * t);
  const vn = (L, m, x, y) => {
    const fx = x * m, fy = y * m, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = sm(fx - x0), ty = sm(fy - y0), xa = x0 % m, ya = y0 % m, xb = (x0 + 1) % m, yb = (y0 + 1) % m;
    const a = L[ya * m + xa], b = L[ya * m + xb], c = L[yb * m + xa], e = L[yb * m + xb];
    return a + (b - a) * tx + (c - a) * ty + (a - b - c + e) * tx * ty;
  };
  const LA = [4, 8, 16, 32].map(lattice), LB = [4, 8, 16, 32].map(lattice);
  const fbm = (L, x, y) => (vn(L[0], 4, x, y) * 8 + vn(L[1], 8, x, y) * 4 + vn(L[2], 16, x, y) * 2 + vn(L[3], 32, x, y)) / 15;
  const K = 6, px = lattice(K), py = lattice(K), id = lattice(K);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n, v = y / n, gx = Math.floor(u * K), gy = Math.floor(v * K);
    let d1 = 9, d2 = 9, who = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const ax = gx + i, ay = gy + j, k = ((ay + K) % K) * K + ((ax + K) % K), dd = Math.hypot((ax + px[k]) / K - u, (ay + py[k]) / K - v) * K;
      if (dd < d1) { d2 = d1; d1 = dd; who = id[k]; } else if (dd < d2) d2 = dd;
    }
    const o = (y * n + x) * 4;
    d[o] = fbm(LA, u, v) * 255; d[o + 1] = Math.min(1, (d2 - d1) * 1.1) * 255; d[o + 2] = who * 255; d[o + 3] = fbm(LB, u, v) * 255;
  }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

const noOutline = (m) => { m.userData.outlineParameters = { visible: false }; return m; };
const LAVA_COL = ['#3a0f0c', '#9c1f0a', '#ee520c', '#ffa01c', '#ffe36a'];
export const lavaUniforms = (tN) => ({ tN: { value: tN }, uT: { value: 0 }, c0: { value: new THREE.Color(LAVA_COL[0]) }, c1: { value: new THREE.Color(LAVA_COL[1]) }, c2: { value: new THREE.Color(LAVA_COL[2]) }, c3: { value: new THREE.Color(LAVA_COL[3]) }, c4: { value: new THREE.Color(LAVA_COL[4]) } });
export const BANDS = `
  vec3 col = c0;
  col = mix(col, c1, smoothstep(0.17, 0.21, heat));
  col = mix(col, c2, smoothstep(0.38, 0.42, heat));
  col = mix(col, c3, smoothstep(0.60, 0.64, heat));
  col = mix(col, c4, smoothstep(0.82, 0.86, heat));
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>`;
// Lago de lava: placas de costra oscura que derivan, vetas brillantes entre ellas, zonas fundidas que fluyen y laten.
function lavaMaterial(tN) {
  return noOutline(new THREE.ShaderMaterial({
    uniforms: lavaUniforms(tN),
    vertexShader: 'varying vec2 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `
uniform sampler2D tN; uniform float uT; uniform vec3 c0; uniform vec3 c1; uniform vec3 c2; uniform vec3 c3; uniform vec3 c4;
varying vec2 vP;
void main() {
  vec2 q = vP * 0.085;
  vec4 w = texture2D(tN, q * 0.45 + vec2(uT * 0.006, -uT * 0.004));
  vec2 warp = (w.ra - 0.5) * 0.3;
  vec4 a = texture2D(tN, q + warp + vec2(uT * 0.004, uT * 0.011));
  vec4 b = texture2D(tN, q * 2.6 - warp * 1.2 + vec2(-uT * 0.021, uT * 0.035));
  float e = length((vP - vec2(0.0, ${CRZ.toFixed(1)})) / vec2(${CRX.toFixed(1)}, ${CRD.toFixed(1)}));
  float vein = 1.0 - smoothstep(0.03, 0.15, a.g);
  float cool = smoothstep(0.50, 0.58, a.b * 0.75 + w.r * 0.35 + e * 0.2 + sin(uT * 0.25 + a.b * 20.0) * 0.04);
  float molten = 0.50 + (b.r - 0.5) * 0.75 + (w.a - 0.5) * 0.35 + 0.07 * sin(uT * 1.9 + w.r * 14.0);
  float crust = 0.08 + b.a * 0.16;
  float heat = mix(molten, crust, cool * (1.0 - vein));
  heat += vein * mix(0.2, 0.62, cool);
  heat += smoothstep(0.9, 1.02, e) * 0.25;
  ${BANDS}
}`,
  }));
}
// Cascadas: la misma lava bajando deprisa, con el borde mordido
export function fallMaterial(tN) {
  return noOutline(new THREE.ShaderMaterial({
    uniforms: lavaUniforms(tN), side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
uniform sampler2D tN; uniform float uT; uniform vec3 c0; uniform vec3 c1; uniform vec3 c2; uniform vec3 c3; uniform vec3 c4;
varying vec2 vU;
void main() {
  float v = vU.y - uT * 1.7;
  vec4 n1 = texture2D(tN, vec2(vU.x * 0.33, v * 0.2));
  vec4 n2 = texture2D(tN, vec2(vU.x * 0.8 + 0.3, v * 0.45 + 0.2));
  float edge = abs(vU.x - 0.5) * 2.0;
  if (edge + (n2.r - 0.5) * 0.55 > 0.93) discard;
  float heat = 0.62 + (1.0 - edge * edge) * 0.2 + (n1.r - 0.5) * 0.8 + (n2.a - 0.5) * 0.4;
  heat = max(heat, 0.3);
  ${BANDS}
}`,
  }));
}
// Grietas al rojo: crecen del centro al borde (aP.x) y se ensanchan y aclaran con el calor (aP.y)
function crackMaterial() {
  return noOutline(new THREE.ShaderMaterial({
    uniforms: { cA: { value: new THREE.Color('#ff5a10') }, cB: { value: new THREE.Color('#fff0a0') } },
    side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: `
attribute vec4 aN; attribute vec2 aP; varying vec2 vC;
void main() {
  float g = clamp((aP.x * 1.3 - aN.z) / 0.3, 0.0, 1.0);
  vec3 p = position; p.xz += aN.xy * (0.014 + 0.03 * aP.y) * g;
  vC = vec2(aN.w, aP.y);
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(p, 1.0);
}`,
    fragmentShader: `
uniform vec3 cA; uniform vec3 cB; varying vec2 vC;
void main() {
  gl_FragColor = vec4(mix(cA, cB, smoothstep(0.2, 0.8, 1.0 - abs(vC.x)) * min(1.0, vC.y)), 1.0);
  #include <colorspace_fragment>
}`,
  }));
}

// Partículas: cuadraditos que miran a la cámara y se mueven solos en la tarjeta gráfica (posición, velocidad, empuje y edad).
// Las primeras «loops» son fijas y se repiten sin fin (pavesas, humo, pie de las cascadas); el resto es una reserva circular
// para lo que pasa en la partida (salpicaduras, chispas, polvo). Solo se sube memoria cuando nace alguna.
const FX_VERT = `
attribute vec3 aBase; attribute vec3 aVel; attribute vec4 aPar; attribute vec4 aLook;
uniform float uT; uniform float uGrow; uniform float uFloor;
varying vec2 vQ; varying vec3 vK;
void main() {
  float t = uT - aPar.y;
  float age = aPar.x > 0.0 ? mod(t, aPar.x) : t;
  float k = age / aPar.z;
  vec3 p = aBase + aVel * age;
  p.y += 0.5 * aPar.w * age * age;
  float sw = aLook.z * min(1.0, age);
  p.x += sin(age * 1.7 + aLook.w * 40.0) * sw; p.z += cos(age * 1.3 + aLook.w * 23.0) * sw;
  float s = aLook.x * mix(1.0 - k * k, 0.45 + 1.15 * k, uGrow);
  if (age < 0.0 || k >= 1.0 || p.y < uFloor) s = 0.0;
  vec4 mv = viewMatrix * vec4(p, 1.0);
  mv.xy += position.xy * s;
  gl_Position = projectionMatrix * mv;
  vQ = position.xy * 2.0;
  vK = vec3(k, aLook.y, aLook.w);
}`;
// Gotas de lava y pavesas: disco de dos tonos; las gotas grandes llevan un borde oscuro (estilo dibujo)
const FX_HOT = `
uniform vec3 cA; uniform vec3 cB; uniform vec3 cC;
varying vec2 vQ; varying vec3 vK;
void main() {
  float d = length(vQ);
  if (d > 1.0) discard;
  float heat = vK.y * (1.0 - vK.x * 0.6), big = smoothstep(0.8, 0.9, vK.y);
  vec3 col = mix(cB, cC, (1.0 - smoothstep(0.25, 0.55, d)) * smoothstep(0.35, 0.8, heat));
  col = mix(col, cA, smoothstep(0.62, 0.74, d) * big);
  col = mix(cA, col, smoothstep(0.1, 0.45, heat));
  float a = (1.0 - smoothstep(0.86, 1.0, d)) * mix(0.65 + 0.35 * sin(vK.z * 60.0 + vK.x * 40.0), 1.0, big);
  gl_FragColor = vec4(col, a);
  #include <colorspace_fragment>
}`;
// Humo (vK.y = 0) y polvo de roca (vK.y = 1)
const FX_SMOKE = `
uniform vec3 cA; uniform vec3 cB; uniform float uAlpha;
varying vec2 vQ; varying vec3 vK;
void main() {
  float d = length(vQ);
  if (d > 1.0) discard;
  float a = (1.0 - smoothstep(0.45, 1.0, d)) * smoothstep(0.0, 0.12, vK.x) * (1.0 - smoothstep(0.4, 1.0, vK.x)) * uAlpha * mix(1.0, 1.7, vK.y);
  gl_FragColor = vec4(mix(cA, cB, vK.y), a);
  #include <colorspace_fragment>
}`;
function particles(n, loops, frag, uniforms) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, -0.5, 0.5, 0, 0.5, 0.5, 0], 3));
  g.setIndex([0, 1, 2, 2, 1, 3]);
  const base = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3), vel = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
  const par = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), look = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
  for (let i = 0; i < n; i++) par.setXYZW(i, 0, -999, 0.01, 0);   // apagadas
  g.setAttribute('aBase', base); g.setAttribute('aVel', vel); g.setAttribute('aPar', par); g.setAttribute('aLook', look);
  g.instanceCount = n;
  const mat = noOutline(new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, ...uniforms }, vertexShader: FX_VERT, fragmentShader: frag, transparent: true, depthWrite: false }));
  const m = new THREE.Mesh(g, mat);
  m.frustumCulled = false;
  let nl = 0, head = 0, dirty = true, now = 0;
  const put = (i, x, y, z, vx, vy, vz, period, t0, life, acc, size, heat, sway) => {
    base.setXYZ(i, x, y, z); vel.setXYZ(i, vx, vy, vz); par.setXYZW(i, period, t0, life, acc); look.setXYZW(i, size, heat, sway, Math.random());
    dirty = true;
  };
  return {
    m,
    loop(x, y, z, vx, vy, vz, period, life, acc, size, heat, sway = 0) { if (nl < loops) put(nl++, x, y, z, vx, vy, vz, period, -Math.random() * period, life, acc, size, heat, sway); },
    emit(x, y, z, vx, vy, vz, life, acc, size, heat, sway = 0) { put(loops + head, x, y, z, vx, vy, vz, 0, now, life, acc, size, heat, sway); head = (head + 1) % (n - loops); },
    step(t) { now = t; mat.uniforms.uT.value = t; if (dirty) { dirty = false; base.needsUpdate = vel.needsUpdate = par.needsUpdate = look.needsUpdate = true; } },
  };
}

// Marca de casilla segura: placa verde con borde blanco y un visto (se distingue también sin ver el color)
function plateParts() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const x = cv.getContext('2d');
  const box = (m, r) => { x.beginPath(); x.moveTo(m + r, m); x.arcTo(128 - m, m, 128 - m, 128 - m, r); x.arcTo(128 - m, 128 - m, m, 128 - m, r); x.arcTo(m, 128 - m, m, m, r); x.arcTo(m, m, 128 - m, m, r); x.closePath(); };
  const gr = x.createRadialGradient(64, 64, 8, 64, 64, 70);
  gr.addColorStop(0, 'rgba(170,255,205,0.97)'); gr.addColorStop(0.6, 'rgba(52,222,125,0.96)'); gr.addColorStop(1, 'rgba(22,165,86,0.94)');
  x.fillStyle = gr; box(5, 24); x.fill();
  x.lineWidth = 7; x.strokeStyle = 'rgba(255,255,255,0.96)'; box(12, 19); x.stroke();
  x.lineWidth = 13; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = 'rgba(255,255,255,0.62)';
  x.beginPath(); x.moveTo(38, 66); x.lineTo(56, 84); x.lineTo(91, 45); x.stroke();
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const p = [0, 0.03, 0], uv = [0.5, 0.5], ix = [], n = 24, h = 0.78;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, c = Math.cos(a), s = Math.sin(a), r = h / Math.pow(Math.pow(Math.abs(c), 5) + Math.pow(Math.abs(s), 5), 0.2);
    p.push(c * r, 0.03, s * r); uv.push(0.5 + (c * r) / (2 * h), 0.5 - (s * r) / (2 * h)); ix.push(0, 1 + ((i + 1) % n), 1 + i);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(ix);
  const mat = noOutline(new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  return { geo, mat };
}
// Haz de luz sobre la casilla segura y onda sobre la lava: brillo por vértice que se suma a lo que haya detrás
function glowParts() {
  const beam = new THREE.CylinderGeometry(0.74, 0.9, 1, 14, 1, true);
  beam.translate(0, 0.5, 0);
  const bp = beam.attributes.position, bc = new Float32Array(bp.count * 3);
  for (let i = 0; i < bp.count; i++) { const k = bp.getY(i) < 0.5 ? 1 : 0; bc[i * 3] = 0.3 * k; bc[i * 3 + 1] = 1 * k; bc[i * 3 + 2] = 0.55 * k; }
  beam.setAttribute('color', new THREE.Float32BufferAttribute(bc, 3));
  beam.deleteAttribute('normal');
  const rp = [], rc = [], ri = [], n = 28, rad = [0.7, 0.9, 1];
  for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) { const a = (i / n) * TAU; rp.push(Math.cos(a) * rad[j], 0, Math.sin(a) * rad[j]); const k = j === 1 ? 1 : 0; rc.push(k, k, k); }
  for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + ((i + 1) % n); ri.push(a, a + n, b, b, a + n, b + n); }
  const ring = new THREE.BufferGeometry();
  ring.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); ring.setAttribute('color', new THREE.Float32BufferAttribute(rc, 3)); ring.setIndex(ri);
  const add = () => noOutline(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  return { beam, ring, beamMat: add(), ringMat: add() };
}

function css() {
  if (document.getElementById('lvcss')) return;
  const st = document.createElement('style');
  st.id = 'lvcss';
  st.textContent = (self.PAz || String)(`
#cmg .lvst{font:400 clamp(18px,7cqmin - 2px,30px) "Lilita One",sans-serif;min-height:1.25em;flex:none}
#cmg .lvst.hot{color:#ffd23f}
#cmg .lvst.dead{color:#ff7a5a}
#cmg .lvrow{flex:1;min-height:0;width:100%;display:flex;gap:3cqw;align-items:stretch}
#cmg .lvrow .dpz{flex:1.5;min-width:0}
#cmg .lvj{align-self:center;width:min(34cqw,62cqh,200px);background:radial-gradient(circle at 35% 30%,#9affc0,#2fcf76 58%,#13804a)}
@container cmg (max-aspect-ratio:1/1){
  #cmg .lvrow{flex:1}
}
`);
  document.head.appendChild(st);
}

export async function play(stage, info) {
  css();
  const { pl, team, teams } = info;
  const S = stage.scene;
  stage.dentro = true; S.background = new THREE.Color('#2a0d14');
  S.fog = new THREE.Fog('#2a0d14', 26, 60);
  const ice = info.mg.vr === 1, lvBot = BOT[info.mg.lv] ? info.mg.lv : 1;
  const botLv = (p) => BOT[p.away || p.cid ? 1 : lvBot];   // el bot que sustituye a alguien desconectado juega como los normales
  const world = new THREE.Group();
  S.add(world);
  const shameX = -(COLS / 2) * CELL - 2.6;   // roca de los quemados, a la izquierda
  // ---------- Cráter, lago de lava y cascadas ----------
  const tN = noiseTex();
  const lavaMat = lavaMaterial(tN), fallMat = fallMaterial(tN);
  const texKeep = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ map: tN }));   // solo para que el escenario libere la textura de ruido al cerrar
  texKeep.visible = false;
  world.add(texKeep);
  const lava = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), lavaMat);
  lava.rotation.x = -Math.PI / 2; lava.position.set(0, LAVA_Y, -2);
  world.add(lava);
  const crater = craterParts(shameX);
  world.add(new THREE.Mesh(crater.geo, toon('#ffffff', { vc: true, fresh: true })));
  const fallMesh = new THREE.Mesh(crater.fallGeo, fallMat);
  fallMesh.frustumCulled = false;
  world.add(fallMesh);
  const glow = new THREE.PointLight('#ff6a2a', 40, 40, 1.4);
  glow.position.set(0, -1.5, 0);
  S.add(glow);

  // ---------- Partículas ----------
  const hot = particles(760, 200, FX_HOT, { uGrow: { value: 0 }, uFloor: { value: LAVA_Y - 0.06 }, cA: { value: new THREE.Color('#8f1708') }, cB: { value: new THREE.Color('#ff7a12') }, cC: { value: new THREE.Color('#fff3a6') } });
  const smoke = particles(150, 40, FX_SMOKE, { uGrow: { value: 1 }, uFloor: { value: -99 }, uAlpha: { value: 0.3 }, cA: { value: new THREE.Color('#2b181c') }, cB: { value: new THREE.Color('#8d7b78') } });
  smoke.m.renderOrder = 3; hot.m.renderOrder = 4;
  world.add(smoke.m, hot.m);
  const inLake = (x, z) => Math.hypot(x / CRX, (z - CRZ) / CRD) < 0.9 && !(x < -6.9 && Math.abs(z) < 4.9);
  // Pavesas que suben por todo el cráter (una de cada cinco, por las rendijas entre casillas)
  for (let i = 0; i < 150; i++) {
    let x, z;
    if (i % 5 === 0) {
      if (i % 2) { x = (Math.floor(rand(0, COLS + 1)) - COLS / 2) * CELL; z = rand(-5.2, 5.2); } else { x = rand(-6.3, 6.3); z = (Math.floor(rand(0, ROWS + 1)) - ROWS / 2) * CELL; }
    } else do { x = rand(-12, 12); z = rand(-13, 8.6); } while (Math.hypot(x / CRX, (z - CRZ) / CRD) > 0.97 || (Math.abs(x) < 6.5 && Math.abs(z) < 5.4));
    const life = rand(3.5, 6.5);
    hot.loop(x, LAVA_Y + rand(0.05, 0.4), z, rand(-0.2, 0.2), rand(0.9, 2.1), rand(-0.2, 0.2), life * rand(1, 1.5), life, 0.12, rand(0.07, 0.15), rand(0.5, 0.78), rand(0.15, 0.5));
  }
  // Pie de las cascadas: gotas que saltan y humo
  for (const f of crater.falls) {
    for (let i = 0; i < 12; i++) { const life = rand(0.6, 1); hot.loop(f.x + rand(-0.45, 0.45), LAVA_Y + 0.1, f.z + rand(-0.45, 0.45), rand(-1.3, 1.3), rand(2.2, 4.4), rand(-1.3, 1.3), life * rand(1.05, 1.5), life, -10, rand(0.13, 0.23), rand(0.92, 1)); }
    for (let i = 0; i < 3; i++) { const life = rand(4, 6.5); smoke.loop(f.x + rand(-0.6, 0.6), LAVA_Y + 0.4, f.z + rand(-0.6, 0.6), rand(-0.15, 0.15), rand(0.7, 1.2), rand(-0.15, 0.15), life * rand(1, 1.3), life, 0, rand(1.4, 2.3), 0.12, 0.2); }
  }
  // Humo que sube pegado a la pared
  for (let i = 0; i < 16; i++) {
    const a = rand(0, TAU), life = rand(5, 8);
    smoke.loop(Math.cos(a) * CRX * 0.97, LAVA_Y + rand(0.3, 1.5), CRZ + Math.sin(a) * CRD * 0.97, rand(-0.12, 0.12), rand(0.5, 1), rand(-0.12, 0.12), life * rand(1, 1.4), life, 0, rand(1.6, 2.8), 0, 0.25);
  }

  // ---------- Casillas: una columna y, encima, una losa hecha de trozos ----------
  const _p = new THREE.Vector3(), _s = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _c = new THREE.Color();
  const QI = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
  const put = (im, i, x, y, z, q, s) => { _p.set(x, y, z); _s.set(s, s, s); _m.compose(_p, q, _s); im.setMatrixAt(i, _m); };
  const rockMat = toon('#ffffff', { vc: true, outline: false, fresh: true });
  const VAR = [tileVariant(11, 5, FORMAS[0]), tileVariant(29, 5, FORMAS[1]), tileVariant(47, 5, FORMAS[2]), tileVariant(83, 5, FORMAS[3])];
  const TINTES = [[1.75, 1.02, 0.72], [0.66, 1.3, 1.62], [1.4, 0.86, 1.68], [0.84, 1.55, 0.74], [1.85, 1.45, 0.58]];   // piedras pintadas: barro, azul, malva, musgo y ocre
  const tiles = [];
  for (let c = 0; c < N; c++) {
    const col = c % COLS, row = Math.floor(c / COLS), v = (col * 3 + row * 2 + ((col * row) % 3)) % VAR.length, hu = TINTES[(col * 2 + row * 3 + ((col + row * 2) % 3)) % TINTES.length];
    const q = new THREE.Quaternion().setFromAxisAngle(UP, (((col * 7 + row * 3) % 4) * Math.PI) / 2);
    const home = VAR[v].chunks.map((ch) => { _p.set(ch.cen[0], 0, ch.cen[2]).applyQuaternion(q); return [_p.x, _p.z]; });
    tiles.push({
      c, x: cx(c), z: cz(c), v, i: tiles.filter((o) => o.v === v).length, q, pq: new THREE.Quaternion().setFromAxisAngle(UP, rand(0, TAU)), home, dim: 1, hu, dib: (col + row * 3) % 4,
      y: 0, vy: 0, state: 'up', shake: 0, vs: 'up', mode: '', tr: -1, tg: -1, tb: -1,
      ch: home.map(() => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, rz: 0, wx: 0, wy: 0, wz: 0, d: 0, wet: false, gone: false, sx: 0, sy: 0, sz: 0 })),
      pil: { y: 0, vy: 0, d: 0, tx: 0, tz: 0, gulp: false },
    });
  }
  const crackMat = crackMaterial();
  VAR.forEach((V, v) => {
    const n = tiles.filter((o) => o.v === v).length;
    V.im = V.chunks.map((ch) => { const im = new THREE.InstancedMesh(ch.geo, rockMat, n); im.frustumCulled = false; world.add(im); return im; });
    V.crackGeo.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2));
    V.crack = new THREE.InstancedMesh(V.crackGeo, crackMat, n);
    V.crack.frustumCulled = false; V.crack.visible = false;
    world.add(V.crack);
    V.dirty = V.dirtyK = V.dirtyC = false; V.nCrack = 0;
  });
  const pillars = new THREE.InstancedMesh(pillarGeo(), rockMat, N);
  pillars.frustumCulled = false;
  world.add(pillars);
  let pilDirty = false, kick = 0, anyShake = false;
  const holes = [];   // casillas hundidas ahora mismo: por ahí asoma la lava
  const COLD = ice ? [0.72, 1.02, 1.5] : [1, 1, 1.03];
  // Capa de hielo encima de cada losa (solo en «Rocas heladas»): una sola llamada de dibujo
  let glaze = null;
  if (ice) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const q = cv.getContext('2d'), gr = q.createLinearGradient(0, 0, 128, 128);
    gr.addColorStop(0, 'rgba(235,250,255,.72)'); gr.addColorStop(0.5, 'rgba(170,222,255,.4)'); gr.addColorStop(1, 'rgba(225,246,255,.66)');
    q.fillStyle = gr; q.beginPath(); q.roundRect(5, 5, 118, 118, 22); q.fill();
    q.strokeStyle = 'rgba(255,255,255,.9)'; q.lineWidth = 5; q.stroke();
    q.lineWidth = 7; q.lineCap = 'round'; q.beginPath(); q.moveTo(24, 62); q.lineTo(62, 24); q.moveTo(28, 84); q.lineTo(44, 68); q.stroke();
    q.lineWidth = 1.6; q.strokeStyle = 'rgba(255,255,255,.75)'; q.beginPath(); q.moveTo(118, 70); q.lineTo(88, 82); q.lineTo(74, 118); q.moveTo(88, 82); q.lineTo(64, 74); q.stroke();
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    const pg = new THREE.PlaneGeometry(CELL * 0.95, CELL * 0.95); pg.rotateX(-Math.PI / 2);
    glaze = new THREE.InstancedMesh(pg, noOutline(new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })), N);
    glaze.frustumCulled = false; glaze.name = 'hielo'; world.add(glaze);
  }
  // Dibujo tallado en cada piedra: huella, coco, sol o espiral. Una llamada de dibujo por figura
  const tallas = [0, 1, 2, 3].map((k) => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const q = cv.getContext('2d'); q.lineCap = q.lineJoin = 'round';
    const figura = (dx, col) => {
      q.save(); q.translate(64 + dx, 64 + dx); q.fillStyle = q.strokeStyle = col; q.lineWidth = 9;
      const o = (x, y, a, b, g = 0) => { q.beginPath(); q.ellipse(x, y, a, b, g, 0, 7); q.fill(); };
      if (k === 0) { o(0, 16, 24, 19); o(-30, -6, 9, 13, -0.5); o(-11, -26, 10, 14, -0.15); o(13, -26, 10, 14, 0.15); o(31, -6, 9, 13, 0.5); }
      else if (k === 1) { q.beginPath(); q.arc(0, 0, 38, 0, 7); q.stroke(); o(-13, -8, 6, 7); o(13, -8, 6, 7); o(0, 14, 7, 8); }
      else if (k === 2) { q.beginPath(); q.arc(0, 0, 19, 0, 7); q.stroke(); q.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; q.moveTo(Math.cos(a) * 31, Math.sin(a) * 31); q.lineTo(Math.cos(a) * 44, Math.sin(a) * 44); } q.stroke(); }
      else { q.beginPath(); for (let i = 0; i <= 60; i++) { const a = i * 0.24, r = 4 + i * 0.64; q[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } q.stroke(); }
      q.restore();
    };
    figura(2.5, 'rgba(255,255,255,.34)'); figura(0, 'rgba(24,18,34,.62)');
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    const pg = new THREE.PlaneGeometry(1.24, 1.24); pg.rotateX(-Math.PI / 2);
    const im = new THREE.InstancedMesh(pg, noOutline(new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })), N);
    im.frustumCulled = false; im.name = 'talla'; world.add(im);
    for (let c = 0; c < N; c++) put(im, c, 0, -9, 0, QI, 0.0001);
    return im;
  });
  const tallaSet = (tl, on) => { const im = tallas[tl.dib]; put(im, tl.c, tl.x, 0.01, tl.z, tl.gq || (tl.gq = new THREE.Quaternion().setFromAxisAngle(UP, ((tl.c * 7) % 5 - 2) * 0.22)), on ? 1 : 0.0001); im.instanceMatrix.needsUpdate = true; };
  const glazeSet = (tl, on) => {   // las verdes se dejan sin hielo encima, para que se vean bien
    put(glaze, tl.c, tl.x, 0.012, tl.z, QI, on ? 1 : 0.0001);
    glaze.instanceMatrix.needsUpdate = true;
  };
  const tint = (tl, r, g, b) => {
    if (tl.tr === r && tl.tg === g && tl.tb === b) return;
    tl.tr = r; tl.tg = g; tl.tb = b;
    _c.setRGB(r, g, b);
    for (const im of VAR[tl.v].im) im.setColorAt(tl.i, _c);
    VAR[tl.v].dirtyK = true;
  };
  const crackSet = (tl, p, heat, ox, oz) => {
    const V = VAR[tl.v];
    V.crackGeo.attributes.aP.setXY(tl.i, p, heat);
    put(V.crack, tl.i, tl.x + ox, 0, tl.z + oz, tl.q, 1);
    V.dirtyC = true;
  };
  const rest = (tl) => {
    const V = VAR[tl.v];
    for (let k = 0; k < V.im.length; k++) put(V.im[k], tl.i, tl.x + tl.home[k][0], -TH / 2, tl.z + tl.home[k][1], tl.q, 1);
    put(pillars, tl.c, tl.x, 0, tl.z, tl.pq, 1);
    V.dirty = pilDirty = true;
  };

  // ---------- Marcas de casilla segura, ondas y burbujas ----------
  const plateP = plateParts(), glowP = glowParts();
  const plates = new THREE.InstancedMesh(plateP.geo, plateP.mat, 6), beams = new THREE.InstancedMesh(glowP.beam, glowP.beamMat, 6);
  const RN = 36, ringMesh = new THREE.InstancedMesh(glowP.ring, glowP.ringMat, RN);
  const bubMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 5, 0, TAU, 0, Math.PI / 2), toon('#ffb02e', { outline: false, emissive: '#ff6a00', fresh: true }), 10);
  ringMesh.setColorAt(0, _c.setRGB(0, 0, 0));
  ringMesh.renderOrder = 1; plates.renderOrder = 2; beams.renderOrder = 5;
  for (const im of [plates, beams, ringMesh, bubMesh]) { im.frustumCulled = false; im.visible = false; im.count = 0; world.add(im); }
  const ringsP = Array.from({ length: RN }, () => ({ on: false, x: 0, z: 0, t0: 0, life: 1, r: 1 }));
  const bubs = Array.from({ length: 10 }, () => ({ w: rand(0.2, 2.5), x: 0, z: 0, a: 0, T: 1, r: 0.3 }));
  let ringHead = 0, tNow = 0, jetT = 1.5;
  const ringAt = (x, z, r, life) => { const o = ringsP[ringHead]; ringHead = (ringHead + 1) % RN; o.on = true; o.x = x; o.z = z; o.t0 = tNow; o.life = life; o.r = r; };
  // Salpicadura de lava: gotas que saltan y caen, y una onda
  function splash(x, z, k = 1, ringed = true) {
    const n = Math.round(4 * k) + 2, q = Math.sqrt(k);
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU), sp = rand(0.4, 1.6) * q;
      hot.emit(x + Math.cos(a) * 0.15, LAVA_Y + 0.08, z + Math.sin(a) * 0.15, Math.cos(a) * sp, rand(2.6, 5.2) * q, Math.sin(a) * sp, rand(0.55, 0.95), -11, rand(0.13, 0.25) * q, rand(0.9, 1));
    }
    if (ringed) ringAt(x, z, 0.5 + 0.9 * k, 0.7 + 0.2 * k);
  }
  // Chorro: un surtidor estrecho y alto
  function jet(x, z) {
    for (let i = 0; i < 9; i++) hot.emit(x + rand(-0.12, 0.12), LAVA_Y + 0.08, z + rand(-0.12, 0.12), rand(-0.6, 0.6), rand(4.2, 7.6), rand(-0.6, 0.6), rand(0.8, 1.25), -11, rand(0.15, 0.27), rand(0.92, 1));
    ringAt(x, z, 1.5, 1);
    smoke.emit(x, LAVA_Y + 0.3, z, rand(-0.2, 0.2), rand(0.9, 1.4), rand(-0.2, 0.2), rand(1.6, 2.4), 0, rand(0.9, 1.4), 0.2);
  }
  // Un sitio del lago que se vea: alrededor de la plataforma o por el hueco de una casilla hundida
  function lakeSpot() {
    for (let k = 0; k < 8; k++) {
      const u = Math.random();
      if (u < 0.45 && holes.length) { const c = holes[Math.floor(Math.random() * holes.length)]; return [cx(c) + rand(-0.6, 0.6), cz(c) + rand(-0.6, 0.6)]; }
      let x, z;
      if (u < 0.6) { x = rand(-9.5, 9.5); z = rand(-12.2, -9.6); } else if (u < 0.82) { x = rand(7.4, 11) * (Math.random() < 0.5 ? -1 : 1); z = rand(-9, 6.5); } else { x = rand(-7.5, 7.5); z = rand(5.9, 7.6); }
      if (inLake(x, z)) return [x, z];
    }
    return null;
  }
  function ambient(dt, t) {
    lavaMat.uniforms.uT.value = t; fallMat.uniforms.uT.value = t;
    glow.intensity = (40 + Math.sin(t * 3) * 7) * (1 + kick * 0.9);
    let nb = 0;
    for (const b of bubs) {
      if (b.w > 0) {
        b.w -= dt;
        if (b.w <= 0) { const s = lakeSpot(); if (s) { b.x = s[0]; b.z = s[1]; b.a = 0; b.T = rand(0.7, 1.4); b.r = rand(0.22, 0.5); } else b.w = 0.5; }
        continue;
      }
      b.a += dt;
      const k = b.a / b.T;
      if (k >= 1) { b.w = rand(0.3, 2.2); splash(b.x, b.z, b.r * 1.6); continue; }
      const s = b.r * (0.25 + 0.75 * easeOut(k)) * (1 + 0.05 * Math.sin(t * 22 + b.x));
      _p.set(b.x, LAVA_Y - 0.03, b.z); _s.set(s, s * (0.45 + 0.45 * k), s); _m.compose(_p, QI, _s);
      bubMesh.setMatrixAt(nb++, _m);
    }
    bubMesh.count = nb; bubMesh.visible = nb > 0;
    if (nb) bubMesh.instanceMatrix.needsUpdate = true;
    jetT -= dt;
    if (jetT <= 0) { jetT = rand(0.9, 2.4); const s = lakeSpot(); if (s) jet(s[0], s[1]); }
    let nr = 0;
    for (const o of ringsP) {
      if (!o.on) continue;
      const k = (t - o.t0) / o.life;
      if (k >= 1) { o.on = false; continue; }
      const s = o.r * (0.25 + 0.75 * (1 - (1 - k) * (1 - k))), f = (1 - k) * (1 - k);
      _p.set(o.x, LAVA_Y + 0.05, o.z); _s.set(s, 1, s); _m.compose(_p, QI, _s);
      ringMesh.setMatrixAt(nr, _m); ringMesh.setColorAt(nr, _c.setRGB(f, 0.72 * f, 0.3 * f));
      nr++;
    }
    ringMesh.count = nr; ringMesh.visible = nr > 0;
    if (nr) { ringMesh.instanceMatrix.needsUpdate = true; ringMesh.instanceColor.needsUpdate = true; }
  }

  // ---------- Animación de las casillas (solo dibujo: cuándo tiemblan y se hunden lo decide la ronda, como siempre) ----------
  function breakStart(tl) {
    crackSet(tl, 0, 0, 0, 0);
    tl.ch.forEach((ch, k) => {
      const h = tl.home[k], d = Math.hypot(h[0], h[1]), sp = rand(0.5, 1.9), ux = d > 0.05 ? h[0] / d : rand(-1, 1), uz = d > 0.05 ? h[1] / d : rand(-1, 1);
      ch.x = tl.x + h[0]; ch.y = -TH / 2; ch.z = tl.z + h[1];
      ch.vx = ux * sp + rand(-0.4, 0.4); ch.vz = uz * sp + rand(-0.4, 0.4); ch.vy = rand(-0.4, 2.1);
      ch.rx = ch.ry = ch.rz = 0; ch.wx = rand(-5, 5); ch.wy = rand(-2.5, 2.5); ch.wz = rand(-5, 5);
      ch.d = rand(0, 0.13); ch.wet = false; ch.gone = false;
    });
    const P = tl.pil;
    P.y = 0; P.vy = 0; P.d = rand(0.05, 0.25); P.gulp = false; P.tx = rand(-0.1, 0.1); P.tz = rand(-0.1, 0.1);
    for (let i = 0; i < 4; i++) hot.emit(tl.x + rand(-0.8, 0.8), 0.05, tl.z + rand(-0.8, 0.8), rand(-1.6, 1.6), rand(2, 4.5), rand(-1.6, 1.6), rand(0.4, 0.7), -9, rand(0.08, 0.13), 1);
    for (let i = 0; i < 2; i++) smoke.emit(tl.x + rand(-0.5, 0.5), -0.1, tl.z + rand(-0.5, 0.5), rand(-0.7, 0.7), rand(0.3, 1), rand(-0.7, 0.7), rand(0.6, 0.95), 0, rand(0.9, 1.4), 1);
    tint(tl, tl.dim * 1.25, tl.dim * 0.93, tl.dim * 0.82);
    if (glaze) glazeSet(tl, false);
    tallaSet(tl, false);
    kick = 1;
  }
  function fall(tl, dt) {
    const V = VAR[tl.v], n = V.im.length;
    let live = 0;
    for (let k = 0; k < n; k++) {
      const ch = tl.ch[k];
      if (ch.gone) continue;
      live++;
      if (ch.d > 0) ch.d -= dt;
      else if (!ch.wet) {
        ch.vy -= 24 * dt; ch.x += ch.vx * dt; ch.y += ch.vy * dt; ch.z += ch.vz * dt;
        ch.rx += ch.wx * dt; ch.ry += ch.wy * dt; ch.rz += ch.wz * dt;
        // Toca la lava: salpica, se frena y se va hundiendo despacio
        if (ch.y < LAVA_Y + 0.12) { ch.wet = true; ch.vx *= 0.25; ch.vz *= 0.25; ch.vy = -1.05; ch.wx *= 0.14; ch.wy *= 0.14; ch.wz *= 0.14; splash(ch.x, ch.z, 0.55, Math.random() < 0.4); }
      } else {
        ch.x += ch.vx * dt; ch.y += ch.vy * dt; ch.z += ch.vz * dt; ch.rx += ch.wx * dt; ch.rz += ch.wz * dt;
        if (ch.y < LAVA_Y - 0.8) { ch.gone = true; put(V.im[k], tl.i, ch.x, -9, ch.z, QI, 0.0001); continue; }
      }
      _q.setFromEuler(_e.set(ch.rx, ch.ry, ch.rz)).multiply(tl.q);
      put(V.im[k], tl.i, ch.x, ch.y, ch.z, _q, 0.94);
    }
    // La columna se hunde entera, un poco torcida
    const P = tl.pil;
    if (P.y > -3.4) {
      live++;
      if (P.d > 0) P.d -= dt; else { P.vy += 7 * dt; P.y -= P.vy * dt; }
      if (!P.gulp && P.y < -2.55) { P.gulp = true; splash(tl.x, tl.z, 1.3); }
      _q.setFromEuler(_e.set(P.tx * -P.y, 0, P.tz * -P.y)).multiply(tl.pq);
      put(pillars, tl.c, tl.x, P.y, tl.z, _q, P.y > -3.4 ? 1 : 0.0001);
      pilDirty = true;
    }
    V.dirty = true;
    tl.mode = live ? 'fall' : 'sunk';
  }
  const color = (tl) => tint(tl, tl.hu[0] * COLD[0], tl.hu[1] * COLD[1], tl.hu[2] * COLD[2]);
  function riseStart(tl) {
    tl.ch.forEach((ch, k) => {
      const h = tl.home[k];
      ch.sx = tl.x + h[0] * 1.7 + rand(-0.25, 0.25); ch.sy = LAVA_Y - 0.5 - rand(0, 0.5); ch.sz = tl.z + h[1] * 1.7 + rand(-0.25, 0.25);
      ch.rx = rand(-2.6, 2.6); ch.ry = rand(-1.5, 1.5); ch.rz = rand(-2.6, 2.6);
    });
    color(tl);
    ringAt(tl.x, tl.z, 1.3, 0.8);
  }
  // Vuelve: sube la columna y los trozos salen de la lava y encajan uno tras otro
  function rise(tl) {
    const V = VAR[tl.v], n = V.im.length, p = 1 + tl.y / 4.4;
    put(pillars, tl.c, tl.x, -3.4 * (1 - easeOut(clamp(p / 0.5, 0, 1))), tl.z, tl.pq, 1);
    for (let k = 0; k < n; k++) {
      const ch = tl.ch[k], h = tl.home[k], q = clamp((p - 0.15 - k * 0.03) / 0.62, 0, 1);
      if (q <= 0) { put(V.im[k], tl.i, ch.sx, -9, ch.sz, QI, 0.0001); continue; }
      const e = easeOut(q), r = 1 - e;
      _q.setFromEuler(_e.set(ch.rx * r, ch.ry * r, ch.rz * r)).multiply(tl.q);
      put(V.im[k], tl.i, ch.sx + (tl.x + h[0] - ch.sx) * e, ch.sy + (-TH / 2 - ch.sy) * easeBack(q), ch.sz + (tl.z + h[1] - ch.sz) * e, _q, 0.55 + 0.45 * e);
    }
    V.dirty = pilDirty = true;
    tl.mode = 'rise';
  }
  function tileVis(tl, dt, t, lf) {
    const st = tl.state, V = VAR[tl.v], n = V.im.length;
    if (st !== tl.vs) {
      if (st === 'down') breakStart(tl);
      else if (st === 'rise') riseStart(tl);
      else if (st === 'up' && tl.vs === 'rise') smoke.emit(tl.x, 0.05, tl.z, rand(-0.3, 0.3), rand(0.4, 0.8), rand(-0.3, 0.3), rand(0.5, 0.8), 0, rand(1, 1.5), 1);
      tl.vs = st; tl.mode = '';
    }
    const isSafe = (phase === 'stop' || phase === 'drop') && safe.includes(tl.c), dim = tl.dim;
    if (st === 'up') {
      if (phase === 'stop' && !isSafe && lf < WARN) {
        // Aviso: se abren las grietas del centro hacia el borde y los trozos se separan un pelo
        const p = clamp(1 - (lf - SHAKE) / (WARN - SHAKE), 0, 1), s = 1 - 0.04 * p;
        for (let k = 0; k < n; k++) put(V.im[k], tl.i, tl.x + tl.home[k][0], -TH / 2, tl.z + tl.home[k][1], tl.q, s);
        V.dirty = true; V.nCrack++;
        crackSet(tl, p, 0.3 + 0.7 * p, 0, 0);
        tint(tl, dim * (1 + 0.3 * p), dim * (1 - 0.1 * p), dim * (1 - 0.22 * p));
        tl.mode = 'crack';
      } else {
        const m = isSafe ? 'safe' : 'rest';
        if (tl.mode !== m) {
          if (tl.mode === 'crack') crackSet(tl, 0, 0, 0, 0);
          tl.mode = m;
          rest(tl);
          if (isSafe) tint(tl, ice ? 0.4 : 0.62, ice ? 1.3 : 1.2, ice ? 0.6 : 0.8); else color(tl);
          if (glaze) glazeSet(tl, !isSafe);
          tallaSet(tl, !isSafe);
        }
      }
    } else if (st === 'shake') {
      // Tiembla entera y cada trozo baila por su cuenta; las grietas, al rojo vivo
      const u = Math.min(1, tl.shake / SHAKE), amp = 0.03 + 0.06 * u, ox = Math.sin(tl.shake * 70) * amp, oz = Math.cos(tl.shake * 53) * amp * 0.75, s = 0.955 - 0.02 * u;
      for (let k = 0; k < n; k++) {
        _q.setFromEuler(_e.set(Math.sin(tl.shake * 47 + k * 1.3) * 0.06 * u, 0, Math.cos(tl.shake * 39 + k * 2.1) * 0.06 * u)).multiply(tl.q);
        put(V.im[k], tl.i, tl.x + ox + tl.home[k][0], -TH / 2 + Math.sin(tl.shake * 58 + k * 1.9) * (0.012 + 0.03 * u), tl.z + oz + tl.home[k][1], _q, s);
      }
      put(pillars, tl.c, tl.x + ox * 0.5, 0, tl.z + oz * 0.5, tl.pq, 1);
      V.dirty = pilDirty = true; V.nCrack++;
      crackSet(tl, 1, 1 + 0.45 * u + 0.2 * Math.sin(t * 31 + tl.c), ox, oz);
      const f = 0.5 + 0.5 * Math.sin(t * 26 + tl.c);
      tint(tl, dim * (1.3 + 0.35 * f), dim * 0.9, dim * 0.78);
      if (Math.random() < dt * 5) hot.emit(tl.x + rand(-0.8, 0.8), 0.06, tl.z + rand(-0.8, 0.8), rand(-1, 1), rand(1.6, 3.6), rand(-1, 1), rand(0.35, 0.65), -9, rand(0.07, 0.12), 1);
      if (Math.random() < dt * 1.6) smoke.emit(tl.x + rand(-0.7, 0.7), 0.1, tl.z + rand(-0.7, 0.7), rand(-0.3, 0.3), rand(0.5, 1.1), rand(-0.3, 0.3), rand(0.5, 0.8), 0, rand(0.5, 0.9), 1);
      anyShake = true; if (tl.mode !== 'shake') { if (glaze) glazeSet(tl, false); tallaSet(tl, false); } tl.mode = 'shake';
    } else if (st === 'down') {
      if (tl.mode !== 'sunk') fall(tl, dt);
    } else if (st === 'rise') rise(tl);
  }
  function flushTiles() {
    for (const V of VAR) {
      if (V.dirty) { V.dirty = false; for (const im of V.im) im.instanceMatrix.needsUpdate = true; }
      if (V.dirtyK) { V.dirtyK = false; for (const im of V.im) im.instanceColor.needsUpdate = true; }
      if (V.dirtyC) { V.dirtyC = false; V.crack.instanceMatrix.needsUpdate = true; V.crackGeo.attributes.aP.needsUpdate = true; }
      V.crack.visible = V.nCrack > 0;
    }
    if (pilDirty) { pilDirty = false; pillars.instanceMatrix.needsUpdate = true; }
  }
  // Casillas seguras: placa verde que aparece de golpe y haz de luz mientras dura la cuenta atrás
  let lastSafe = null, safeT = 0, markKey = '';
  function marks(t) {
    if (safe !== lastSafe) { lastSafe = safe; safeT = t; }
    const show = (phase === 'stop' || phase === 'drop') && safe.length > 0, e = t - safeT;
    const key = show ? `${safe.join(',')}|${phase}` : '';
    if (key !== markKey || (show && e < 0.7)) {
      markKey = key;
      const n = show ? Math.min(safe.length, 6) : 0;
      for (let i = 0; i < n; i++) {
        const c = safe[i], k = Math.max(0.001, easeBack(clamp((e - i * 0.04) / 0.3, 0, 1)));
        _p.set(cx(c), 0, cz(c)); _s.set(k, 1, k); _m.compose(_p, QI, _s); plates.setMatrixAt(i, _m);
        _s.set(1, 5.5 * clamp(e / 0.35, 0.01, 1), 1); _m.compose(_p, QI, _s); beams.setMatrixAt(i, _m);
      }
      plates.count = beams.count = n;
      plates.visible = n > 0; beams.visible = n > 0 && phase === 'stop';
      plates.instanceMatrix.needsUpdate = beams.instanceMatrix.needsUpdate = true;
    }
    if (show) { const b = 0.92 + 0.08 * Math.sin(t * 7); plateP.mat.color.setRGB(b, b, b); glowP.beamMat.opacity = 0.2 + 0.07 * Math.sin(t * 8); }
  }

  // Sonidos propios, montados con las piezas de sfx.js
  const snd = {
    crack: () => { for (const d of [0, 0.16, 0.3, 0.52]) { hiss(0.06, 0.1, 'highpass', 2400, d); tone(190 - d * 90, 0.05, 'square', 0.04, d + 0.01, -70); } },
    rumble: () => { hiss(0.6, 0.14, 'lowpass', 150, 0, 420, 0.8); tone(58, 0.55, 'sawtooth', 0.05, 0, 14); },
    crash: () => { hiss(0.4, 0.22, 'lowpass', 850, 0, 140, 0.7); tone(74, 0.42, 'sine', 0.2, 0, -26); hiss(1, 0.1, 'bandpass', 2400, 0.42, 650, 0.8); hiss(0.5, 0.14, 'lowpass', 700, 0.4, 200, 0.7); },
    sizzle: () => hiss(0.75, 0.12, 'bandpass', 3200, 0, 900, 0.8),
    rebuild: () => { hiss(0.75, 0.09, 'lowpass', 180, 0, 700, 0.8); tone(70, 0.6, 'sine', 0.1, 0, 50); tone(120, 0.1, 'sine', 0.12, 0.82, -40); },
  };

  // ---------- Animales ----------
  const n = pl.length;
  const startCells = [7, 10, 19, 22, 14, 15].slice(0, n);
  const shadowMat = flat('#000000', { transparent: true, opacity: 0.28, depthWrite: false });
  const rig = pl.map((p, i) => {
    const a = buildAnimal(p);
    a.scale.setScalar(0.6);
    const c = startCells[i];
    a.position.set(cx(c), 0, cz(c));
    S.add(a);
    const tag = nameTag(p.nm, '#ffffff', 0.42);
    S.add(tag);
    const sh = new THREE.Mesh(G.cyl, shadowMat);
    sh.scale.set(0.36, 0.01, 0.36);
    S.add(sh);
    return {
      p, a, tag, sh, c0: c, x: cx(c), z: cz(c), y: 0, ix: 0, iz: 0, face: 0, alive: true, outR: 0, fall: null,
      vx: 0, vz: 0, air: null, cd: 0, stun: 0, imm: 0, jn: null, wantAt: -9, stomps: 0, ph: rand(0, 6),
      bot: { at: rand(0.5, 1.5), goal: -1, tx: cx(c), tz: cz(c), react: 0, leap: false },
    };
  });
  const byPid = new Map(rig.map((r) => [r.p.id, r]));
  const animals = new Map(rig.map((r) => [r.p.id, r.a]));

  let phase = 'intro', round = 0, left = 0, safe = [], sunk = false;
  if (MGDBG.dbg) MGDBG.dbg.lava = { rig, tiles, holes, stage, safe: () => safe, phase: () => phase, stats: info.stats, left: () => left };   // solo para las pruebas

  // La cámara tiembla un poco con el derrumbe (es la cámara la que se mueve: animales y casillas siguen alineados)
  const camBase = new THREE.Vector3(), camLook = new THREE.Vector3(0, -0.9, -0.2);
  stage.onResize = (asp) => {
    const w = COLS * CELL + 6, k = Math.max(1, (w / 1.6) / (asp * 10.5));
    camBase.set(0, 14 * k, 12 * k);
    stage.setCam(camBase, camLook);
  };
  stage.onResize((stage.w || innerWidth) / (stage.h || innerHeight));

  const live = liveSender(info, 'lava', 120);
  const aliveN = () => rig.filter((r) => r.alive).length;
  const onSafe = (r) => r.alive && !r.fall && !r.air && safe.includes(cellOf(r.x, r.z));
  const sendLive = (force = false) => live({
    ph: phase, r: round, left: Math.ceil(left), ns: safe.length,
    ok: rig.filter((r) => onSafe(r)).map((r) => r.p.id),
    stn: rig.filter((r) => r.stun > 0).map((r) => r.p.id),
    out: rig.filter((r) => !r.alive).map((r) => r.p.id),
  }, force);
  const drawHud = () => {
    const vals = teams.map((tm) => tm.ids.filter((id) => byPid.get(id)?.alive).length);
    const txt = vals.map((v, i) => (teams[i].ids.length === 1 ? (v ? 'en pie' : 'fuera') : `${v} en pie`));
    const extra = `<div class="sc clock${phase === 'stop' && left <= 2 ? ' hurry' : ''}">${round ? `Ronda ${round}` : 'Lava'}${phase === 'stop' ? ` · <b>${Math.ceil(left)}</b>` : ''}</div>`;
    scoreHud(stage, info, txt, extra, vals.map((v, i) => (v ? i : -1)), vals.map((v, i) => `~${v}/${teams[i].ids.length}`));
  };
  const canMove = () => phase === 'prac' || phase === 'music' || phase === 'stop' || phase === 'intro';

  // Mando del móvil: joystick (x, y) y contador de saltos (j). La misma jugada puede llegar dos veces (vía rápida y normal): no pasa nada.
  info.fuera = () => rig.filter((r) => !r.alive).map((r) => r.p.id); info.figura = (id) => byPid.get(id);   // al palco
  info.onSeat = (pid) => { const r = byPid.get(pid); if (r) { r.jn = null; r.ix = r.iz = 0; r.vx = r.vz = 0; r.bot.goal = -1; r.bot.react = 0; } };
  info.input = (pid, mi) => {
    if (!mi || mi.k !== 'lv') return;
    const r = byPid.get(pid);
    if (!r || r.p.bot) return;
    const x = clamp(Number(mi.x) || 0, -1, 1), y = clamp(Number(mi.y) || 0, -1, 1);
    r.ix = x; r.iz = y;
    const j = Number(mi.j) || 0;
    if (r.jn === null) r.jn = j;
    else if (j !== r.jn) { r.jn = j; r.wantAt = performance.now(); }
  };

  function startFall(r, vy = 0.5) {
    if (!r.alive) return;
    r.alive = false; r.outR = round; r.air = null; r.stun = 0;
    r.a.visible = true;
    r.fall = { t: 0, y: r.y, vy };
    if (!r.p.bot) vibrate([120, 60, 120]);
    drawHud();
  }
  function jump(r) {
    const m = Math.hypot(r.ix, r.iz);
    if (m > 0.3) {
      const dx = r.ix / m, dz = r.iz / m;
      r.air = { t: 0, T: LEAP_T, vx: (dx * LEAP_D) / LEAP_T, vz: (dz * LEAP_D) / LEAP_T, h: LEAP_H };
      r.face = Math.atan2(dx, dz);
    } else r.air = { t: 0, T: HOP_T, vx: ice ? r.vx * 0.8 : 0, vz: ice ? r.vz * 0.8 : 0, h: HOP_H };
    r.wantAt = -9;
    sfx.hop();
  }
  function land(r) {
    if (ice) { r.vx = r.air.vx * ICE.land; r.vz = r.air.vz * ICE.land; }
    r.air = null; r.y = 0; r.cd = JUMP_CD;
    // ¿Sigue habiendo suelo donde cae?
    const c = cellOf(r.x, r.z);
    if (c < 0 || tiles[c].state === 'down') { startFall(r, -2); return; }
    // Polvo al caer
    smoke.emit(r.x, 0.08, r.z, rand(-0.3, 0.3), rand(0.2, 0.5), rand(-0.3, 0.3), rand(0.3, 0.45), 0, rand(0.5, 0.8), 1);
    // Pisotón: aturde 2 s a quien pille debajo (a los de su equipo, no)
    for (const o of rig) {
      if (o === r || !o.alive || o.fall || o.air || o.imm > 0 || team.get(o.p.id) === team.get(r.p.id)) continue;
      if (Math.hypot(o.x - r.x, o.z - r.z) > STOMP_R) continue;
      o.stun = STUN; o.imm = IMMUNE;
      sfx.pop();
      confetti(stage, new THREE.Vector3(o.x, 1.1, o.z), 10, 0.45);
      if (phase !== 'prac') { r.stomps++; (info.stats[r.p.id] ||= {}).st = r.stomps; }
      sendLive(true);
    }
  }

  // Bots: bailan por ahí, a veces saltan o intentan un pisotón, y al parar la música corren a la casilla segura más cercana.
  function botThink(r, dt) {
    const b = r.bot;
    b.at -= dt;
    if (phase === 'music' || phase === 'prac' || phase === 'intro') {
      if (b.at <= 0) {
        b.at = rand(0.9, 2.2);
        b.tx = rand(-(COLS / 2 - 0.5), COLS / 2 - 0.5) * CELL; b.tz = rand(-(ROWS / 2 - 0.5), ROWS / 2 - 0.5) * CELL;
        b.leap = Math.random() < 0.3;
        // De vez en cuando busca a un rival que tenga a tiro de salto
        if (phase !== 'intro' && Math.random() < botLv(r.p).stomp) {
          const v = rig.find((o) => o !== r && o.alive && !o.fall && team.get(o.p.id) !== team.get(r.p.id) && Math.abs(Math.hypot(o.x - r.x, o.z - r.z) - LEAP_D) < 0.7);
          if (v) { b.tx = v.x; b.tz = v.z; b.leap = true; }
        }
      }
    } else if (phase === 'stop') {
      b.react -= dt;
      if (b.react > 0) { r.ix = r.iz = 0; return; }
      const opts = safe.map((c) => ({ c, d: Math.hypot(cx(c) - r.x, cz(c) - r.z) })).sort((u, v) => u.d - v.d);
      if (!opts.length) return;
      if (b.goal === -2) { r.ix = r.iz = 0; return; }   // despistado: esta vez no se entera
      const L = botLv(r.p);
      if (b.goal < 0 || !safe.includes(b.goal)) {
        if (Math.random() < L.lost[0] + (L.lost[1] ? L.lost[1] * round : 0)) { b.goal = -2; return; }
        b.goal = Math.random() < L.second && opts.length > 1 ? opts[1].c : opts[0].c; b.ox = rand(-0.45, 0.45); b.oz = rand(-0.45, 0.45); }
      b.tx = cx(b.goal) + b.ox; b.tz = cz(b.goal) + b.oz;
      // Si está lejos, salta para llegar antes
      b.leap = Math.hypot(b.tx - r.x, b.tz - r.z) > CELL * (ice ? 2 : 1.5) && Math.random() < dt * L.leap;
    } else { r.ix = r.iz = 0; return; }
    // Sobre hielo cuentan con lo que van a patinar: apuntan descontando la velocidad que ya llevan
    const lead = ice ? 0.36 : 0, dx = b.tx - r.x - r.vx * lead, dz = b.tz - r.z - r.vz * lead, d = Math.hypot(dx, dz);
    if (d > 0.18) { const k = ice ? Math.min(1, d / 0.7) : 1; r.ix = (dx / d) * k; r.iz = (dz / d) * k; } else { r.ix = r.iz = 0; }
    if (b.leap && d > CELL * 0.9 && r.cd <= 0 && !r.air) { b.leap = false; r.wantAt = performance.now(); info.dedo?.toca(r.p.id, '#lvjump'); }
  }

  const tmp = new THREE.Vector3();
  const lim = [(COLS / 2) * CELL - R, (ROWS / 2) * CELL - R];
  let lastNow = performance.now();
  stage.frame = (sdt, t) => {
    // Tiempo real (no el del escenario, que va recortado): aunque la tablet vaya a pocos fotogramas, se anda igual de rápido
    const now = performance.now(), raw = (now - lastNow) / 1000, dt = clamp(raw, 0.001, 0.1);
    lastNow = now; tNow = t;
    // Si la tablet no puede con el dibujo, el escenario baja la finura por su cuenta (calidad automática de mgkit);
    // desde el nivel 2, aquí se quita además el humo, que es lo que más cuesta pintar
    if (stage.q && stage.q.lvl >= 2 && smoke.m.visible) smoke.m.visible = false;
    // Casillas: cuándo tiemblan, se hunden y vuelven lo decide la ronda; aquí avanza su altura y se dibujan
    anyShake = false;
    for (const V of VAR) V.nCrack = 0;
    for (const tl of tiles) {
      if (tl.state === 'shake') tl.shake += dt;
      else if (tl.state === 'down') { tl.vy += 30 * dt; tl.y = Math.max(-4.4, tl.y - tl.vy * dt); }
      else if (tl.state === 'rise') { tl.y = Math.min(0, tl.y + dt * 5); if (!tl.y) { tl.state = 'up'; tl.vy = 0; } }
      tileVis(tl, dt, t, left);
    }
    flushTiles();
    marks(t);
    ambient(dt, t);
    hot.step(t); smoke.step(t);
    kick = Math.max(0, kick - dt * 1.5);
    const shk = kick * kick * 0.2 + (anyShake ? 0.03 : 0);
    stage.camera.position.set(camBase.x + Math.sin(t * 63) * shk, camBase.y + Math.cos(t * 49) * shk, camBase.z);
    // Animales
    for (const r of rig) {
      if (r.fall) {
        const f = r.fall;
        f.t += dt;
        f.vy -= 16 * dt; f.y += f.vy * dt;
        if (f.y < LAVA_Y && !f.splash) {
          // Chapuzón: salpicón grande, humo y siseo
          f.splash = true; sfx.bad(); snd.sizzle();
          splash(r.x, r.z, 2.6);
          for (let i = 0; i < 4; i++) smoke.emit(r.x + rand(-0.3, 0.3), LAVA_Y + 0.3, r.z + rand(-0.3, 0.3), rand(-0.4, 0.4), rand(1, 1.8), rand(-0.4, 0.4), rand(1.1, 1.7), 0, rand(1, 1.6), 0.15, 0.2);
          kick = Math.max(kick, 0.55);
        }
        r.a.position.set(r.x, Math.max(-4.5, f.y), r.z);
        r.a.rotation.x += dt * 4;
        r.sh.visible = false;
        if (f.t > 1.6) {
          // A la roca de los quemados
          r.fall = null;
          const k = rig.filter((o) => !o.alive && !o.fall).indexOf(r);
          r.x = shameX; r.z = -1.6 + Math.max(0, k) * 1.1;
          r.a.rotation.set(0, Math.PI / 2, 0);
          r.a.position.set(r.x, 0, r.z);
        }
        continue;
      }
      if (!r.alive) {
        animateAnimal(r.a, t, 0, -1);
        // Chamuscado: echa humo un rato
        if (Math.random() < dt * 1.4) smoke.emit(r.x + rand(-0.15, 0.15), 1.0, r.z + rand(-0.15, 0.15), rand(-0.1, 0.1), rand(0.5, 0.9), rand(-0.1, 0.1), rand(0.8, 1.2), 0, rand(0.35, 0.55), 0.1, 0.1);
        continue;
      }
      if (r.p.bot) botThink(r, dt);
      r.cd = Math.max(0, r.cd - dt); r.imm = Math.max(0, r.imm - dt);
      if (r.stun > 0) r.stun = Math.max(0, r.stun - dt);
      const free = canMove() && r.stun <= 0;
      let moving = false;
      if (r.air) {
        const A = r.air;
        A.t += dt;
        r.x = clamp(r.x + A.vx * dt, -lim[0], lim[0]); r.z = clamp(r.z + A.vz * dt, -lim[1], lim[1]);
        r.y = Math.sin(Math.min(1, A.t / A.T) * Math.PI) * A.h;
        if (A.t >= A.T) land(r);
      } else if (free) {
        const m = Math.hypot(r.ix, r.iz);
        if (ice) {
          // Hielo: la velocidad va detrás de lo que pides; al soltar sigues patinando un buen trozo
          const k = Math.min(1, m), f = Math.min(1, dt * (m > 0.01 ? ICE.push : ICE.free)), tx = m > 0.01 ? (r.ix / m) * k * WALK : 0, tz = m > 0.01 ? (r.iz / m) * k * WALK : 0;
          r.vx += (tx - r.vx) * f; r.vz += (tz - r.vz) * f;
          if (m > 0.01) { r.face = Math.atan2(r.ix, r.iz); moving = true; }
        } else if (m > 0.01) {
          const k = Math.min(1, m);
          r.x += (r.ix / m) * k * WALK * dt; r.z += (r.iz / m) * k * WALK * dt;
          r.face = Math.atan2(r.ix, r.iz);
          moving = true;
        }
        if (r.cd <= 0 && now - r.wantAt < 220) jump(r);
      } else if (ice) { const f = Math.min(1, dt * ICE.free); r.vx -= r.vx * f; r.vz -= r.vz * f; }
      if (ice && !r.air && r.alive && (r.vx || r.vz)) {
        r.x += r.vx * dt; r.z += r.vz * dt;
        if (Math.abs(r.x) > lim[0]) r.vx *= -ICE.bounce;
        if (Math.abs(r.z) > lim[1]) r.vz *= -ICE.bounce;
        const sp = Math.hypot(r.vx, r.vz);
        if (sp > 1.6 && Math.random() < dt * 9) hot.emit(r.x, 0.06, r.z, -r.vx * 0.2 + rand(-0.3, 0.3), rand(0.3, 0.8), -r.vz * 0.2 + rand(-0.3, 0.3), rand(0.2, 0.35), -3, rand(0.05, 0.08), 1);
      }
      if (!r.alive) continue;
      // Pose
      if (r.air) {
        animateAnimal(r.a, t, 0, 2);
        r.a.rotation.set(r.air.h === LEAP_H ? 0.35 : 0, r.face, 0);
      } else if (r.stun > 0) {
        // Aturdido: se tambalea, parpadea y ve las estrellas
        r.a.rotation.set(0, r.face, Math.sin(t * 17) * 0.16);
        animateAnimal(r.a, t * 2, 0, -1);
        if (Math.random() < dt * 12) hot.emit(r.x + rand(-0.32, 0.32), 1.15 + rand(0, 0.25), r.z + rand(-0.32, 0.32), rand(-0.5, 0.5), rand(0.5, 1.1), rand(-0.5, 0.5), rand(0.3, 0.5), 0, rand(0.07, 0.11), 0.74);
      } else if (moving) {
        r.a.rotation.set(0, r.face, 0);
        animateAnimal(r.a, t, (t * 3.2 + r.ph) % 1, 0, 0.3);
      } else if (phase === 'music' || phase === 'intro' || phase === 'prac') {
        r.a.rotation.set(0, Math.sin(t * 4 + r.ph) * 0.9, 0);
        animateAnimal(r.a, t, (t * 2.3 + r.ph) % 1, 1, 0.45);
      } else { r.a.rotation.set(0, r.face, 0); animateAnimal(r.a, t * 2, 0, phase === 'won' ? 1 : 0); }
      r.a.visible = r.stun > 0 ? Math.sin(t * 46) > -0.35 : true;
    }
    // Choques entre los que están en el suelo: no os podéis atravesar
    for (let i = 0; i < rig.length; i++) for (let j = i + 1; j < rig.length; j++) {
      const A = rig[i], B = rig[j];
      if (!A.alive || !B.alive || A.fall || B.fall || A.air || B.air) continue;
      const dx = B.x - A.x, dz = B.z - A.z, d = Math.hypot(dx, dz);
      if (d < R * 2 && d > 1e-4) { const o = (R * 2 - d) / 2; A.x -= (dx / d) * o; A.z -= (dz / d) * o; B.x += (dx / d) * o; B.z += (dz / d) * o;
        // Sobre hielo, además, os empujáis
        if (ice) { const nx = dx / d, nz = dz / d, p = Math.max(0, (A.vx - B.vx) * nx + (A.vz - B.vz) * nz) * 0.85; A.vx -= nx * p; A.vz -= nz * p; B.vx += nx * p; B.vz += nz * p; } }
    }
    for (const r of rig) {
      if (r.alive && !r.fall) {
        r.x = clamp(r.x, -lim[0], lim[0]); r.z = clamp(r.z, -lim[1], lim[1]);
        const tl = tiles[cellOf(r.x, r.z)];
        // Si su casilla ya se ha roto y está en el suelo, cae con ella
        if (!r.air && tl && tl.state === 'down') startFall(r);
        else {
          // Con la casilla temblando, tiembla con ella
          const jig = !r.air && tl && tl.state === 'shake' ? Math.sin(tl.shake * 58 + r.ph) * 0.02 : 0;
          r.a.position.set(r.x, r.y + jig, r.z);
          r.sh.visible = true;
          r.sh.position.set(r.x, 0.03, r.z);
          r.sh.scale.setScalar(0.36 * (1 - Math.min(0.5, r.y * 0.3)));
          r.sh.scale.y = 0.01;
        }
      }
      tmp.set(r.a.position.x, r.a.position.y + 2.05, r.a.position.z);
      r.tag.position.copy(tmp);
      r.tag.visible = !r.fall;
    }
    stepFx(stage, dt);
  };

  function resetAll() {
    rig.forEach((r) => {
      Object.assign(r, { x: cx(r.c0), z: cz(r.c0), y: 0, vx: 0, vz: 0, air: null, cd: 0, stun: 0, imm: 0, wantAt: -9, face: 0 });
      if (r.p.bot) r.ix = r.iz = 0;
      r.a.visible = true;
    });
  }

  // ---------- Rondas ----------
  drawHud();
  stage.help('Joystick para moverte · botón para saltar · corriendo, el salto es largo');
  stage.big('Baile volcánico', 'pop'); stage.sub(ice ? 'Rocas heladas: ¡patinas y cuesta frenar!' : 'Cuando pare la música, ¡a una piedra verde!');
  phase = 'intro';
  sendLive(true);
  const liveT = setInterval(() => sendLive(), 200);
  await wait(2600);
  stage.sub('');
  if (info.mg.prac) {
    phase = 'prac';
    stage.big(''); sendLive(true);
    if (await practice(stage, info, () => sendLive())) resetAll();
    phase = 'intro'; sendLive(true);
  }
  const teamsAlive = () => new Set(rig.filter((r) => r.alive).map((r) => team.get(r.p.id))).size;
  for (round = 1; round <= MAXR; round++) {
    // Música
    phase = 'music'; safe = []; sunk = false;
    stage.big('¡A bailar!', 'pop'); stage.sub(`Ronda ${round}`);
    setMusic('lava', true);
    drawHud(); sendLive(true);
    const dur = round === 1 ? rand(5, 7.5) : rand(3.5, 7.5);
    const t0 = performance.now();
    while (performance.now() - t0 < dur * 1000) {
      await wait(100);
      if (performance.now() - t0 > 1200) stage.big(['♪', '♫', '♪ ♫'][Math.floor((performance.now() / 400) % 3)]);
    }
    // ¡STOP!
    musicCut();
    let k = roundSafe(round);
    if (round > SAFE.length) k = Math.max(1, Math.min(k, aliveN() - 1));
    k = Math.max(1, Math.min(k, N));
    safe = [...Array(N).keys()].sort(() => Math.random() - 0.5).slice(0, k);
    for (const r of rig) { r.bot.goal = -1; r.bot.react = rand(...botLv(r.p).react); }
    phase = 'stop';
    const tw = roundTime(round);
    left = tw;
    stage.big('¡STOP!', 'pop go'); stage.sub(`${k} ${k === 1 ? 'piedra' : 'piedras'} · ${tw} segundos`);
    sfx.go(); vibrate(80);
    drawHud(); sendLive(true);
    const s0 = performance.now();
    let lastSec = tw, shaking = false, cracking = false;
    while ((left = Math.max(0, tw - (performance.now() - s0) / 1000)) > 0) {
      await wait(30);
      const sec = Math.ceil(left);
      if (sec !== lastSec) { lastSec = sec; sfx.tick(); drawHud(); stage.big(String(sec), 'pop'); stage.sub(''); }
      // Poco antes del final se empiezan a agrietar las que se van a hundir (el dibujo lo hace tileVis)
      if (!cracking && left <= WARN) { cracking = true; snd.crack(); }
      // Último medio segundo: tiemblan
      if (!shaking && left <= SHAKE) {
        shaking = true;
        tiles.forEach((tl, c) => { if (!safe.includes(c)) { tl.state = 'shake'; tl.shake = 0; } });
        sfx.alert?.(); snd.rumble();
        sendLive(true);
      }
    }
    // Se rompen todas a la vez y los trozos caen a la lava. Quien esté en el aire se salva si cae en una segura.
    phase = 'drop'; left = 0; sunk = true;
    holes.length = 0;
    tiles.forEach((tl, c) => { if (!safe.includes(c)) { tl.state = 'down'; tl.vy = 2; holes.push(c); } });
    snd.crash();
    stage.big('');
    const before = aliveN();
    drawHud(); sendLive(true);
    await wait(1900);
    const lost = before - aliveN();
    const gone = rig.filter((r) => !r.alive && r.outR === round);
    stage.big(lost ? (lost === 1 ? `¡${gone[0].p.nm} a la lava!` : `¡${lost} a la lava!`) : '¡Todos a salvo!', 'pop');
    stage.sub(`Quedan ${aliveN()}`);
    sendLive(true);
    await wait(1500);
    if (aliveN() <= 1 || teamsAlive() <= 1) break;
    // Vuelven las casillas: sube la columna y los trozos salen de la lava y encajan
    phase = 'rise';
    holes.length = 0;
    tiles.forEach((tl) => { if (tl.state !== 'up') tl.state = 'rise'; });
    safe = [];
    snd.rebuild();
    stage.big(''); stage.sub('');
    sendLive(true);
    await wait(900);
  }
  musicCut();
  clearInterval(liveT);
  phase = 'won';
  const last = Math.min(round, MAXR);
  // Puntos: rondas aguantadas; quien queda en pie, una más.
  const score = (r) => (r.alive ? last + 1 : r.outR - 1);
  const winners = rig.filter((r) => r.alive);
  stage.big(winners.length ? (winners.length === 1 ? `¡${winners[0].p.nm} sobrevive!` : '¡Supervivientes!') : '¡Nadie se libra!', 'pop go');
  stage.sub('');
  for (const r of winners) confetti(stage, new THREE.Vector3(r.x, 2, r.z), 40, 0.9);
  sfx.good();
  phase = 'end';
  live({ ph: 'end', out: rig.filter((r) => !r.alive).map((r) => r.p.id) }, true);
  await wait(2600);
  const rank = rankBy(teamAvg(teams, (id) => score(byPid.get(id))));
  // Al podio: el volcán se apaga (ya no se dibuja) y se sueltan sus mallas instanciadas
  S.fog = null;
  world.visible = false; glow.visible = false;
  for (const r of rig) { r.sh.visible = false; r.a.visible = true; r.tag.visible = false; }
  world.traverse((o) => { if (o.isInstancedMesh) o.dispose(); });
  info.marcas(rig, score);
  await podium(stage, info, rank, animals);
  return rank;
}

// ---------- Mando del móvil: joystick a la izquierda y botón de salto a la derecha ----------
export function ctrl(c) {
  const { el, g, mg, mine, lv, send } = c;
  css();
  if (c.first) {
    el.innerHTML = `<div class="lvst" id="lvst">¡Mira la pantalla!</div>
      <div class="lvrow"><div id="lvjoy"></div>
      <button class="rnd lvj" id="lvjump" aria-label="Saltar">SALTA</button></div>`;
    Object.assign(g, { x: 0, y: 0, j: 1, sent: 0, tm: 0, lx: 0, ly: 0 });
    // fast: además de por la vía normal, la jugada sale como aviso directo (llega antes). Solo para lo que no puede esperar.
    const out = (fast) => { g.sent = performance.now(); g.lx = g.x; g.ly = g.y; send({ g: mg.n, k: 'lv', x: Math.round(g.x * 100) / 100, y: Math.round(g.y * 100) / 100, j: g.j }, !!fast); };
    // Hasta 30 envíos por segundo mientras mueves el joystick; el salto, soltar y los cambios bruscos salen al momento.
    const push = (now) => {
      clearTimeout(g.tm);
      const w = 33 - (performance.now() - g.sent);
      if (now || w <= 0) out(now); else g.tm = setTimeout(out, w);
    };
    dpad(el.querySelector('#lvjoy'), (x, y) => {
      // Brusco: soltar, empezar a moverse o cambiar mucho de rumbo desde lo último que se mandó
      const sudden = (x === 0 && y === 0) || (g.lx === 0 && g.ly === 0) || Math.hypot(x - g.lx, y - g.ly) > 0.7;
      g.x = x; g.y = y;
      push(sudden);
    }, 'Toca donde quieras y arrastra');
    holdBtn(el.querySelector('#lvjump'), () => { vibrate(12); g.j++; push(true); sfx.hop(); });
    c.onLeave(() => clearTimeout(g.tm));
    out();
  }
  const L = lv;
  if (!L) return;
  const st = el.querySelector('#lvst');
  const dead = Array.isArray(L.out) && L.out.includes(mine.id);
  const stunned = Array.isArray(L.stn) && L.stn.includes(mine.id);
  const ok = Array.isArray(L.ok) && L.ok.includes(mine.id);
  let txt = '', cls = 'lvst';
  if (dead) { txt = '¡Te has quemado! Anima a los demás'; cls += ' dead'; }
  else if (stunned) { txt = '¡Te han pisado!'; cls += ' dead'; }
  else if (L.ph === 'prac') txt = 'Prueba a moverte y a saltar';
  else if (L.ph === 'intro') txt = '¡Preparados!';
  else if (L.ph === 'music') txt = `¡A bailar! · Ronda ${Number(L.r) || 1}`;
  else if (L.ph === 'stop') { txt = ok ? '¡A salvo! Quédate ahí' : `¡A una verde! ${Number(L.left) || 0} s`; cls += ' hot'; }
  else if (L.ph === 'drop') { txt = ok ? '¡Te has salvado!' : '¡Se hunden!'; cls += ' hot'; }
  else if (L.ph === 'rise') txt = '¡Sigues en pie!';
  else if (L.ph === 'won' || L.ph === 'end') txt = 'Mira el podio en la pantalla';
  if (st.textContent !== txt) st.textContent = txt;
  st.className = cls;
  el.querySelector('#lvjump').classList.toggle('off', dead);
  if (g.lastPh !== L.ph) {
    if (L.ph === 'stop' && !dead) vibrate([100, 50, 100]);
    g.lastPh = L.ph;
  }
  if (stunned && !g.stun) vibrate([70, 40, 70, 40, 70]);
  g.stun = stunned;
}

// Tablero de CoCo Party: forma de la isla, alturas y grafo de casillas.
// Lógica pura (sin DOM ni Three.js): la usan las reglas y la escena 3D.

export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------- curvas ----------
// Catmull-Rom centrípeta en 2D, muestreada a distancias iguales.
function crPoint(p0, p1, p2, p3, t) {
  const d = (a, b) => Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1])) || 1e-4;
  const t1 = d(p0, p1), t2 = t1 + d(p1, p2), t3 = t2 + d(p2, p3), tt = t1 + (t2 - t1) * t;
  const L = (a, b, ta, tb) => { const k = (tt - ta) / (tb - ta); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
  const A1 = L(p0, p1, 0, t1), A2 = L(p1, p2, t1, t2), A3 = L(p2, p3, t2, t3);
  return L(L(A1, A2, 0, t2), L(A2, A3, t1, t3), t1, t2);
}
// Devuelve div + 1 puntos repartidos por igual a lo largo de la curva que pasa por pts.
export function spaced(pts, div) {
  const n = pts.length, dense = [];
  const ext = (a, b) => [2 * a[0] - b[0], 2 * a[1] - b[1]];
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[i - 1] || ext(pts[0], pts[1]), p3 = pts[i + 2] || ext(pts[n - 1], pts[n - 2]);
    for (let k = 0; k < 24; k++) dense.push(crPoint(p0, pts[i], pts[i + 1], p3, k / 24));
  }
  dense.push(pts[n - 1]);
  const len = [0];
  for (let i = 1; i < dense.length; i++) len.push(len[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
  const total = len[len.length - 1], out = [];
  let j = 0;
  for (let k = 0; k <= div; k++) {
    const s = total * k / div;
    while (j < len.length - 2 && len[j + 1] < s) j++;
    const f = (s - len[j]) / ((len[j + 1] - len[j]) || 1);
    out.push({ x: dense[j][0] + (dense[j + 1][0] - dense[j][0]) * f, z: dense[j][1] + (dense[j + 1][1] - dense[j][1]) * f });
  }
  return out;
}

// ---------- forma de la isla ----------
// El diseño está hecho en un espacio "de diseño" y el mundo es su reflejo en X:
// la salida queda abajo, la playa y el bosque a la derecha y el volcán a la izquierda,
// así la partida avanza de derecha a izquierda. Lo exportado ya está en coordenadas del mundo.
export const RX = 72, RZ = 52;
const V = { x: 24, z: -16, R: 30, H: 22, CR: 4.2 };
const LK = [{ x: -38, z: -4, rx: 7, rz: 5 }, { x: -10, z: 18, rx: 8.5, rz: 5.5 }];
const RIVER_PTS = [
  [[-44, -4], [-50, -7], [-57, -4], [-64, -1], [-78, 1]],
  [[40, -5], [46, -3], [52, 1], [59, 3], [78, 6]],
];
const mx = (o) => ({ ...o, x: -o.x });
export const VOL = mx(V);
export const LAKES = LK.map(mx);
export const RIVERS = RIVER_PTS.map((p) => spaced(p.map(([x, z]) => [-x, z]), 120));

function islandDd(x, z) {
  const a = Math.atan2(z, x);
  return Math.hypot(x / RX, z / RZ) + 0.035 * Math.sin(3 * a + 0.5) + 0.025 * Math.sin(5 * a + 1.3) + 0.012 * Math.sin(11 * a + 2);
}
// Perfil liso del volcán (sobre él se apoya el camino) con el cráter hundido.
const coneH = (r) => V.H * Math.pow(Math.max(0, 1 - r / V.R), 1.25);
function vBase(x, z) {
  const r = Math.hypot(x - V.x, z - V.z);
  if (r >= V.R) return 0;
  if (r < V.CR) return coneH(V.CR) - 3 * (1 - (r / V.CR) ** 2);
  return coneH(r);
}
// Relieve añadido: terrazas, crestas y borde del cráter irregular.
function vDetail(x, z) {
  const r = Math.hypot(x - V.x, z - V.z);
  if (r >= V.R) return 0;
  const a = Math.atan2(z - V.z, x - V.x);
  const rr = Math.max(r, V.CR), h = coneH(rr);
  const rim = (1.3 * Math.sin(3 * a + 1) + 0.8 * Math.sin(7 * a + 2.2) + 0.4 * Math.sin(13 * a)) * smooth(V.CR + 6, V.CR, rr) + 0.9 * smooth(V.CR + 4, V.CR, rr);
  if (r < V.CR) return rim;
  const step = 2.6, q = h / step, fl = Math.floor(q), fr = q - fl;
  const terr = ((fl + smooth(0.5, 0.92, fr)) * step - h) * 0.75;
  const mask = smooth(V.R, V.R - 7, r) * smooth(V.CR, V.CR + 5, r);
  const ridges = 1.0 * Math.sin(7 * a + 0.5 * Math.sin(r * 0.45)) + 0.5 * Math.sin(13 * a + r * 0.35) + 0.25 * Math.sin(23 * a - r * 0.6);
  return rim + (terr + ridges) * mask;
}
export const lakeE = (l, x, z) => ((x - l.x) / l.rx) ** 2 + ((z - l.z) / l.rz) ** 2;
// (Estas cuentas se repiten decenas de miles de veces al construir la isla: van con listas de números sueltos, que es lo que menos tarda.)
const RIO_X = Float64Array.from(RIVERS.flat(), (p) => p.x), RIO_Z = Float64Array.from(RIVERS.flat(), (p) => p.z), RIO = RIVERS.flat();
let rioD = 0;   // distancia (al cuadrado) del último punto pedido
function rioCerca(x, z) {
  let d = 1e9, k = 0;
  for (let i = 0; i < RIO_X.length; i++) { const a = RIO_X[i] - x, b = RIO_Z[i] - z, q = a * a + b * b; if (q < d) { d = q; k = i; } }
  rioD = d; return k;
}
export function riverD(x, z) { rioCerca(x, z); return Math.sqrt(rioD); }
function gBase(x, z) {
  const m = 1 - islandDd(x, z);
  const y = m < 0 ? -3 : -3 + 3.8 * smooth(0, 0.12, m);
  let hills = 0.55 * Math.sin(x * 0.13 + 1.1) * Math.sin(z * 0.11 + 0.4) + 0.3 * Math.sin(x * 0.27 + z * 0.21) + 0.15 * Math.sin(x * 0.6 - z * 0.5);
  hills *= smooth(0.12, 0.3, m) * (1 - smooth(26, 36, z));
  for (const l of LK) hills *= smooth(1.1, 2.6, lakeE(l, x, z));
  return y + Math.max(hills, -0.25) + vBase(x, z);
}
// Versiones en coordenadas del mundo.
export const islandD = (x, z) => islandDd(-x, z);
export const volcanoBase = (x, z) => vBase(-x, z);
export const volcanoDetail = (x, z) => vDetail(-x, z);
export const groundBase = (x, z) => gBase(-x, z);

// Altura del agua de cada río: el del volcán nace arriba y cae en cascada antes de llegar al llano
RIVERS.forEach((r) => r.forEach((p, i) => {
  const vb = volcanoBase(p.x, p.z), low = Math.max(groundBase(p.x, p.z) - vb - 0.35, 0.03);
  p.l = volcanoBase(r[0].x, r[0].z) > 1 ? low + (4.95 - low) * (1 - smooth(13, 19, i)) : low;
  p.f = p.l > low + 0.05;
}));
function riverN(x, z) { const p = RIO[rioCerca(x, z)]; return [Math.sqrt(rioD), p.l, p.f]; }

// ---------- casillas ----------
export const BIOMES = ['Playa', 'Bosque', 'Volcán', 'Bajada', 'Valle', 'Fondo marino'];
// Tipos de casilla de cada tramo, uno por casilla (ver SQ en rules.js).
// Ya no hay casillas de Fiesta: el minijuego para todos llega solo, cada dos rondas (ver endRound en rules.js).
// Donde estaban hay ahora más Retos (R), Monedas (L) y alguna casilla tranquila. Reparto del camino principal:
// Retos repartidos por toda la isla, nunca dos seguidos, y 8 tiendas (T), una cada 10 a 22 casillas; hay otra en el lago y otra en el valle.
const TPL = [
  'SLOLLRWLPNTGHWLNLCLRLATPFW',
  'LNLRLKLPLTLBIGLNLCLRLKTPLALNLRLGLBLFLKLN',
  'LPLYTRLVLGNPLYLFLVLTLRYL',
  'LDINLALGLPLDRCLTLHLALNLD',
  'NLRLLGLHLCLJTLRLGALINLCLRN',
];
const spiral = [[-12, -34]];
for (let i = 0; i <= 14; i++) {
  const t = i / 14, a = (-160 + 170 * t) * Math.PI / 180, r = 34 - 23 * t;
  spiral.push([V.x + r * Math.cos(a), V.z + r * Math.sin(a)]);
}
const summitPt = spiral[spiral.length - 1];
const MAIN = [
  { b: 0, n: 26, pts: [[14, 40], [4, 43], [-4, 37], [-12, 33], [-20, 38], [-28, 43], [-38, 37], [-46, 27]] },
  { b: 1, n: 40, pts: [[-46, 27], [-53, 19], [-47, 11], [-58, 2], [-52, -8], [-60, -18], [-48, -26], [-36, -30], [-30, -40], [-20, -43], [-12, -34]] },
  { b: 2, n: 24, pts: spiral },
  { b: 3, n: 20, pts: [summitPt, [44, -10], [40, 0], [50, 4], [60, 10], [57, 20]] },
  // Tramo submarino: sale de la orilla, baja por un túnel de cristal hasta el fondo del mar y vuelve a subir cerca de la salida
  { b: 5, n: 26, tpl: 4, pts: [[57, 20], [62, 33], [60, 46], [48, 55], [36, 53], [27, 46], [14, 40]] },
];
// Perfil del túnel: k es la casilla del tramo (con decimales). Baja de la 2 a la 8 y sube de la 15 a la 21.
export const DEEP = -8;
const SUB_DIV = 10;
const subS = (t) => { t = Math.min(1, Math.max(0, t)); return 0.55 * t + 0.45 * t * t * (3 - 2 * t); };
const subY = (k) => 0.35 + (DEEP - 0.35) * Math.min(subS((k - 2) / 6), subS((21 - k) / 6));
export const TILES = [];
export const EDGES = [];
for (const seg of MAIN) {
  const tp = TPL[seg.tpl ?? seg.b];
  seg.first = TILES.length;
  spaced(seg.pts, seg.n).slice(0, seg.n).forEach((p, i) => TILES.push({ x: p.x, z: p.z, b: seg.b, t: tp[i % tp.length], route: 'main', ...(seg.b === 5 ? { sub: i } : {}) }));
}
export const MAIN_N = TILES.length;
for (let i = 0; i < MAIN_N; i++) { TILES[i].nx = [(i + 1) % MAIN_N]; EDGES.push([i, (i + 1) % MAIN_N]); }
const nearestMain = ([x, z]) => {
  let b = 0, bd = 1e9;
  for (let i = 0; i < MAIN_N; i++) { const d = (TILES[i].x - x) ** 2 + (TILES[i].z - z) ** 2; if (d < bd) { bd = d; b = i; } }
  return b;
};
export const BRANCHES = [
  { id: 'muelle', nm: 'Atajo del muelle', b: 0, n: 8, from: [4, 43], to: [-30, 42], mid: [[-2, 50.5], [-12, 54], [-24, 50.5]], tpl: 'GJWRGJWL', pier: true },
  { id: 'lago', nm: 'Ruta del lago', b: 1, n: 16, from: [-53, 19], to: [-36, -30], mid: [[-45, 20], [-36, 12], [-30, 3], [-29, -10], [-32, -22]], tpl: 'LGNQRCLGTLQNLGLR' },
  { id: 'valle', nm: 'Camino del valle', b: 4, n: 23, from: [-12, -34], to: [45, 3], mid: [[-18, -27], [-10, -17], [-2, -6], [6, 4], [18, 10], [32, 13]], tpl: 'RNLGLELHLTLPRGLELARCLGL' },
];
for (const br of BRANCHES) {
  const a = nearestMain(br.from), z = nearestMain(br.to);
  br.ia = a; br.iz = z;
  TILES[a].t = 'X';
  const pts = [[TILES[a].x, TILES[a].z], ...br.mid, [TILES[z].x, TILES[z].z]];
  const s = spaced(pts, br.n + 1).slice(1, br.n + 1);
  const start = TILES.length;
  s.forEach((p, i) => TILES.push({ x: p.x, z: p.z, b: br.b, t: br.tpl[i % br.tpl.length], route: br.id, pier: !!br.pier, nx: [i < br.n - 1 ? start + i + 1 : z] }));
  TILES[a].nx.push(start);
  TILES[a].br = br.id;
  EDGES.push([a, start]);
  for (let i = 0; i < br.n - 1; i++) EDGES.push([start + i, start + i + 1]);
  EDGES.push([start + br.n - 1, z]);
  br.first = start; br.last = start + br.n - 1;
  br.saves = ((z - a + MAIN_N) % MAIN_N) - (br.n + 1);
}
// Camino flotante de la marea alta: tablas que cruzan por encima de la playa y el muelle inundados. Solo se usa mientras
// dura ese evento (ver nxOf en rules.js), por eso no está en EDGES ni marca sendero en el suelo.
export const TIDE = { n: 23, first: TILES.length, to: MAIN[0].n, pts: [[14, 40], [14.5, 45], [9.5, 49.5], [2, 49], [-4, 45], [-11, 41.5], [-17, 45], [-23, 47.5], [-33, 48], [-40, 45], [-46, 39], [-52, 33], [-46, 27]], tpl: 'LJLWGURLJUWGLUCWJGULBGL' };
spaced([[TILES[0].x, TILES[0].z], ...TIDE.pts.slice(1, -1), [TILES[TIDE.to].x, TILES[TIDE.to].z]], TIDE.n + 1).slice(1, TIDE.n + 1).forEach((p, k) => TILES.push({ x: p.x, z: p.z, b: 0, t: TIDE.tpl[k], route: 'marea', tide: k, nx: [k < TIDE.n - 1 ? TIDE.first + k + 1 : TIDE.to] }));
// Casillas que quedan bajo el agua con la marea alta: toda la playa y el muelle, menos la salida
export const flooded = (i) => i > 0 && TILES[i] && TILES[i].b === 0 && TILES[i].tide === undefined;
// Altura del agua de la marea en un punto (coordenadas de diseño): alta sobre la playa y el muelle, y baja con suavidad hacia fuera
export const TIDE_L = 1.42;
const tideLd = (x, z) => {
  let a = 1e9, b = 1e9, c = 1e9;
  for (let i = 0; i < TILES.length; i++) { const t = TILES[i], d = (t.x - x) ** 2 + (t.z - z) ** 2; if (i === 0 || i === TIDE.to) c = Math.min(c, d); else if (t.b === 0) { if (d < a) a = d; } else if (d < b) b = d; }
  return TIDE_L * smooth(19, 6, Math.sqrt(a)) * smooth(1.6, 7.5, Math.sqrt(b)) * smooth(1.5, 4.4, Math.sqrt(c));
};
export const tideL = (x, z) => tideLd(x, z);   // las casillas ya están en coordenadas del mundo cuando se usa desde fuera
export const SUMMIT = MAIN[0].n + MAIN[1].n + MAIN[2].n;
TILES[0].t = 'S';
TILES[SUMMIT].t = 'Z';
TILES[SUMMIT].zip = 0;
// Túnel: centro del suelo muestreado cada décima de casilla, ya en coordenadas del mundo. k: casilla; y: altura del suelo.
const SEG_SUB = MAIN[MAIN.length - 1];
export const SUB = spaced(SEG_SUB.pts, SEG_SUB.n * SUB_DIV).map((p, i) => { const k = i / SUB_DIV; return { x: -p.x, z: p.z, k, y: Math.max(subY(k), k < 2 || k > 21 ? Math.max(gBase(p.x, p.z), 0.35) : -99) }; });
export const SUB0 = SEG_SUB.first, SUB_N = SEG_SUB.n;
const SBOX = { x0: Math.min(...SUB.map((p) => p.x)) - 24, x1: Math.max(...SUB.map((p) => p.x)) + 24, z0: Math.min(...SUB.map((p) => p.z)) - 24, z1: Math.max(...SUB.map((p) => p.z)) + 24 };
export const SUB_BOX = SBOX;
// Distancia al túnel y altura de su suelo en el punto más cercano: [distancia, altura, casilla]
export function subD(x, z) {
  if (x < SBOX.x0 || x > SBOX.x1 || z < SBOX.z0 || z > SBOX.z1) return [99, 0, 0];
  let d = 1e9, i = 0;
  for (let k = 0; k < SUB.length; k += 2) { const q = (SUB[k].x - x) ** 2 + (SUB[k].z - z) ** 2; if (q < d) { d = q; i = k; } }
  return [Math.sqrt(d), SUB[i].y, SUB[i].k];
}
TILES.forEach((t) => { if (t.tide !== undefined) t.y = Math.max(tideLd(t.x, t.z), gBase(t.x, t.z)) + 0.12; });
TILES.forEach((t, i) => { t.id = i; t.y = t.tide !== undefined ? t.y : t.pier ? 0.75 : t.sub !== undefined ? SUB[t.sub * SUB_DIV].y : Math.max(gBase(t.x, t.z), 0.35); t.x = -t.x; });
for (const br of BRANCHES) { br.from = [-br.from[0], br.from[1]]; br.to = [-br.to[0], br.to[1]]; br.mid = br.mid.map(([x, z]) => [-x, z]); }

// Distancia al camino: [distancia, bioma del tramo, altura del camino en ese punto].
const TRAMOS = new Float64Array(EDGES.length * 5);   // de cada tramo: x, z, lo que avanza en x y en z, y su largo al cuadrado
EDGES.forEach(([i, j], k) => { const A = TILES[i], B = TILES[j], vx = B.x - A.x, vz = B.z - A.z; TRAMOS.set([A.x, A.z, vx, vz, vx * vx + vz * vz], k * 5); });
export function pathD(x, z) {
  let d = 1e9, e = 0, w = 0;
  for (let k = 0; k < TRAMOS.length; k += 5) {
    const ax = x - TRAMOS[k], az = z - TRAMOS[k + 1], vx = TRAMOS[k + 2], vz = TRAMOS[k + 3];
    let t = (ax * vx + az * vz) / TRAMOS[k + 4]; if (t < 0) t = 0; else if (t > 1) t = 1;
    const p = vx * t - ax, r = vz * t - az, q = p * p + r * r;
    if (q < d) { d = q; e = k; w = t; }
  }
  const [i, j] = EDGES[e / 5], A = TILES[i], B = TILES[j], b = w < 0.5 ? A.b : B.b;
  return [Math.sqrt(d), b === 5 ? 0 : b, A.y + (B.y - A.y) * w];   // los extremos del tramo submarino son playa
}

const TRAMO_B = Uint8Array.from(EDGES, ([i]) => (TILES[i].b === 5 ? 0 : TILES[i].b));
// Cuánto pesa cada zona (playa, bosque, volcán, bajada y valle) en un punto, para mezclar los colores del suelo sin cortes.
export function biomeW(x, z) {
  const d = [9801, 9801, 9801, 9801, 9801];
  for (let k = 0, i = 0; k < TRAMOS.length; k += 5, i++) {
    const p = TRAMOS[k] + TRAMOS[k + 2] / 2 - x, r = TRAMOS[k + 1] + TRAMOS[k + 3] / 2 - z, q = p * p + r * r, b = TRAMO_B[i];
    if (q < d[b]) d[b] = q;
  }
  for (let b = 0; b < 5; b++) d[b] = Math.sqrt(d[b]);
  const n = 2.4 * Math.sin(x * 0.31 + z * 0.17) * Math.cos(z * 0.27 - x * 0.11) + 1.1 * Math.sin(x * 0.9 - z * 0.7) + 0.7 * Math.sin(z * 1.7 + x * 1.1);
  let s = 0, m = Math.min(...d);
  const w = d.map((v, b) => { const e = Math.exp(-Math.max(0, v + n * (b % 2 ? 0.8 : -0.8) - m) / 1.7); s += e; return e; });
  return w.map((v) => v / s);
}

// Explanada de cada casilla: el terreno sube o baja con suavidad hasta su base, para que quede bien asentada.
const FLAT = new Map(), fk = (x, z) => Math.floor(x / 4) * 1000 + Math.floor(z / 4);
function flatten(x, z, g) {
  if (!FLAT.size) TILES.forEach((t, i) => {
    if (t.pier || t.tide !== undefined || t.y < 0.3 || riverD(t.x, t.z) < 3.2 || LAKES.some((l) => lakeE(l, t.x, t.z) < 1.9)) return;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const k = fk(t.x + a * 4, t.z + b * 4); if (!FLAT.has(k)) FLAT.set(k, []); FLAT.get(k).push(i); }
  });
  for (const i of FLAT.get(fk(x, z)) || []) { const t = TILES[i], d = Math.hypot(t.x - x, t.z - z); if (d < 3.1) g += (t.y + 0.1 - g) * smooth(3.1, 1.5, d); }
  return g;
}

// Altura final del terreno: relieve del volcán, camino tallado en la ladera, explanadas de las casillas, ríos y lagos.
export function ground(x, z) {
  let g = groundBase(x, z);
  const vb = volcanoBase(x, z);
  if (vb > 0) {
    g += volcanoDetail(x, z);
    const [pd, , py] = pathD(x, z);
    if (pd < 4.2) g += (py - g) * smooth(4.2, 2.0, pd) * smooth(0.2, 1.5, vb);
  }
  g = flatten(x, z, g);
  const [rd, rl, rf] = riverN(x, z);
  if (rd < 2.6) g -= 0.95 * smooth(2.6, 1.0, rd);
  if (rd < 3.2 && vb > 0.03) g += (Math.min(g, Math.max(rl - 0.5, 0.03)) - g) * smooth(3.2, 1.9, rd) * (rf && rl > 4.5 ? 0 : 1);
  for (const l of LAKES) { const e = lakeE(l, x, z); if (e < 1.7) g += (0 - g) * smooth(1.6, 0.8, e); }
  // Fondo del mar alrededor del túnel: zanja en la orilla y una hondonada de arena mar adentro
  const [sd, sy, sk] = subD(x, z);
  if (sd < 24 && sk > 1.2 && sk < 21.8) {
    const s = smooth(-0.8, -7, sy), t = sy - 0.45 - 2.3 * smooth(-0.5, -5, sy);
    const m = 1 - islandD(x, z), sea = smooth(0.05, -0.07, m);
    const w = Math.max(smooth(4.8, 3.1, sd) * smooth(0.2, -0.6, sy), smooth(6 + 15 * s, 3 + 7 * s, sd) * sea * smooth(-0.5, -3, sy));
    const dune = (0.38 * Math.sin(x * 0.42 + z * 0.18) + 0.28 * Math.sin(z * 0.55 - x * 0.2)) * smooth(3, 7, sd) * w * s;
    if (w > 0) g += (Math.min(g, t) - g) * w + dune;
  }
  return g;
}

// Ángulo desde el que la cámara mira un punto: desde el sur, salvo en el volcán, donde lo rodea por fuera.
export function viewAz(x, z) {
  // En el túnel submarino, desde fuera de la curva: así se ve el arrecife detrás y el túnel no se tapa a sí mismo
  const [sd, sy, sk] = subD(x, z), sw = sd < 4 ? smooth(1.5, 4, sk) * smooth(21.5, 19, sk) : 0;
  if (sw > 0) {
    const i = Math.round(sk * SUB_DIV), p = SUB[Math.max(0, i - 25)], q = SUB[Math.min(SUB.length - 1, i + 25)], l = Math.hypot(q.x - p.x, q.z - p.z) || 1;
    let nx = (q.z - p.z) / l, nz = -(q.x - p.x) / l;
    if (nx * (x + 45) + nz * (z - 40) < 0) { nx = -nx; nz = -nz; }
    return Math.atan2(nx * sw, nz * sw + 1 - sw);
  }
  const dx = x - VOL.x, dz = z - VOL.z, r = Math.hypot(dx, dz) || 1;
  const w = smooth(37, 27, r);
  const ax = (dx / r) * w, az = (1 - w) + (dz / r) * w;
  return Math.hypot(ax, az) < 0.05 ? 0 : Math.atan2(ax, az);
}
// ¿Taparía un objeto alto en (x, z) la vista de alguna casilla? (queda entre la casilla y la cámara)
const VIEW = TILES.filter((t) => t.tide === undefined).map((t) => { const a = viewAz(t.x, t.z); return [t.x, t.z, Math.sin(a), Math.cos(a)]; });
export function blocksView(x, z, reach = 8, half = 2.6) {
  for (const [tx, tz, sx, sz] of VIEW) {
    const dx = x - tx, dz = z - tz;
    if (Math.abs(dx) > reach + 3 || Math.abs(dz) > reach + 3) continue;
    const along = dx * sx + dz * sz;
    if (along > 0.5 && along < reach && Math.abs(dx * sz - dz * sx) < half) return true;
  }
  return false;
}

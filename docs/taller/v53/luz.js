// La luz del juego: qué hora es, de qué color se ve todo a esa hora y el acabado de la imagen (brillo suave, color y viñeta).
// La usan igual el tablero (scene.js, island.js) y los minijuegos (mgkit.js, mg-mates.js). Va por niveles (calidad.js): en Bajo solo
// cambian los colores de cada hora; en Medio se añaden detalle, nubes y las sombras del sol; en Alto, el brillo de lo que luce y la viñeta.
// Regla para que vaya fluido: lo que se pueda calcular una vez por fotograma no se calcula en cada punto, y lo que se pueda en cada punto, no en cada píxel.
import * as THREE from './vendor/three.module.min.js';
import { CAL } from './calidad.js';

const C = (h, k = 1) => new THREE.Color(h).multiplyScalar(k), V3 = (x, y, z) => new THREE.Vector3(x, y, z), mix = (a, b, k) => a + (b - a) * k;
export const suave = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

// ---------- El reloj: 10 minutos de día y 5 de noche ----------
export const CICLO = 900, DIA = 600;
const FIJAS = { alba: 0, dia: 280, tarde: 566, ocaso: 604, noche: 750 }, HF = /[?&]hora=(\w+)/.exec(location.search)?.[1]; let FIJA = FIJAS[HF] ?? (HF ? Number(HF) : null);   // (?hora=noche: solo para las pruebas)
export const fijaHora = (h) => { FIJA = h === null ? null : FIJAS[h] ?? Number(h); };
let t0 = Date.now() - 75e3;
/** Cuándo empezó el primer día (en milisegundos del reloj de este aparato). Cada partida empieza por la mañana. */
export const ponReloj = (ms) => { t0 = ms; };
/** Segundos que lleva el ciclo: de 0 a 600 es de día y de 600 a 900, de noche. */
export const fase = () => FIJA ?? ((((Date.now() - t0) / 1000) % CICLO) + CICLO) % CICLO;
/** Cuántos ciclos enteros han pasado (para que las tormentas no caigan siempre a la misma hora). */
export const vuelta = () => (FIJA !== null ? 0 : Math.max(0, Math.floor((Date.now() - t0) / 1000 / CICLO)));

// ---------- Los colores de cada hora ----------
// sol/si: luz directa y su fuerza · cie/tie/hi: luz que llega del cielo y del suelo · top/bot: tinte de lo que mira arriba y abajo · rim: borde de luz ·
// nieb/nc/nl: niebla · cen/hor: cielo arriba y en el horizonte · deep/mid/shal: agua honda, media y de la orilla · far: farolas · nube: sombra de las nubes ·
// est: estrellas · sat/gan/som: color final (viveza, luces y sombras) · bl: brillo de lo que luce · gen: brillo suave de todo · vig: viñeta ·
// mk/ms/mg: lo mismo para los minijuegos, que llevan la luz pintada (sol, cielo y suelo)
const HORAS = {
  alba: { tin: 0.85, sol: '#ffc896', si: 2.35, cie: '#d3c9f4', tie: '#8f8b9c', hi: 1.2, top: '#fff3e8', bot: '#c3bbe8', rim: '#ffd7a8', nieb: '#f3cdb9', nc: 120, nl: 430, cen: '#5f93e2', hor: '#ffd3b0', deep: '#2263b0', mid: '#4fa0d2', shal: '#b9e0d4', far: 0.3, nube: 0.12, est: 0.12, sat: 1.1, gan: [1.03, 0.99, 0.96], som: [0.95, 0.94, 1.1], bl: 0.7, gen: 0.3, vig: 0.17, mk: ['#ffd5a2', 0.76], ms: ['#c9c0f2', 0.95], mg: ['#98808c', 1] },
  manana: { tin: 1, sol: '#fff0d0', si: 2.65, cie: '#d6ecff', tie: '#86b77a', hi: 1.4, top: '#fffdf6', bot: '#cfdaf2', rim: '#fff3cf', nieb: '#c6e8f8', nc: 150, nl: 460, cen: '#3a8ee8', hor: '#d6f0f8', deep: '#1470c4', mid: '#22a6dc', shal: '#7fe6da', far: 0, nube: 0.18, est: 0, sat: 1.1, gan: [1.01, 1.0, 0.98], som: [0.94, 0.98, 1.08], bl: 0.6, gen: 0.22, vig: 0.12, mk: ['#fff4d8', 0.78], ms: ['#bcd6ff', 1], mg: ['#9a8468', 1] },
  dia: { tin: 1, sol: '#ffedc9', si: 2.75, cie: '#d9eeff', tie: '#86b77a', hi: 1.42, top: '#fffdf6', bot: '#cfdaf2', rim: '#fff3cf', nieb: '#bfe6fb', nc: 150, nl: 460, cen: '#2f86e6', hor: '#cdeefc', deep: '#1470c4', mid: '#22a6dc', shal: '#7fe6da', far: 0, nube: 0.2, est: 0, sat: 1.1, gan: [1.02, 1.0, 0.97], som: [0.93, 0.98, 1.1], bl: 0.6, gen: 0.22, vig: 0.12, mk: ['#fff2d2', 0.78], ms: ['#bcd6ff', 1], mg: ['#9a8468', 1] },
  dorada: { tin: 0.9, sol: '#ffc27c', si: 3.1, cie: '#d7cdf6', tie: '#a98a62', hi: 1.15, top: '#fff4e2', bot: '#beb2e4', rim: '#ffd596', nieb: '#f9d6ab', nc: 125, nl: 440, cen: '#5a86dc', hor: '#ffd9a0', deep: '#2262ae', mid: '#4d9fcc', shal: '#cfe0bd', far: 0.08, nube: 0.14, est: 0, sat: 1.13, gan: [1.05, 0.99, 0.93], som: [0.95, 0.93, 1.1], bl: 0.7, gen: 0.32, vig: 0.17, mk: ['#ffcf8c', 0.86], ms: ['#c9bcf0', 0.95], mg: ['#a07c70', 1] },
  tarde: { tin: 0.7, sol: '#ff9d52', si: 3.0, cie: '#cbbcf6', tie: '#a87664', hi: 1.22, top: '#fff4ea', bot: '#bcb2ea', rim: '#ffc27a', nieb: '#f7b893', nc: 110, nl: 420, cen: '#5b62c9', hor: '#ffb581', deep: '#2b4f9e', mid: '#5f7fc0', shal: '#f2b49a', far: 0.5, nube: 0.1, est: 0.1, sat: 1.06, gan: [1.06, 0.99, 0.96], som: [0.95, 0.92, 1.12], bl: 0.85, gen: 0.36, vig: 0.22, mk: ['#ffab66', 0.86], ms: ['#b7a4ec', 0.86], mg: ['#966a80', 0.95] },
  ocaso: { tin: 0.36, sol: '#d98ab4', si: 1.5, cie: '#8f8ada', tie: '#5a4a78', hi: 1.0, top: '#f2e6fb', bot: '#9d97e0', rim: '#f0a8c8', nieb: '#8a78ae', nc: 100, nl: 410, cen: '#2c3790', hor: '#d98fb0', deep: '#1c3a80', mid: '#3f5fa6', shal: '#a98cc0', far: 1.3, nube: 0.05, est: 0.5, sat: 1.1, gan: [1.01, 0.98, 1.02], som: [0.92, 0.92, 1.18], bl: 1.0, gen: 0.34, vig: 0.26, mk: ['#e2b0cc', 0.6], ms: ['#a79fe6', 0.9], mg: ['#76618f', 0.95] },
  noche: { tin: 0.13, sol: '#9fbcff', si: 1.2, cie: '#5a72c4', tie: '#26366a', hi: 1.0, top: '#dbe8ff', bot: '#8a9ae0', rim: '#a9c4ff', nieb: '#1c2b5c', nc: 90, nl: 400, cen: '#0b1440', hor: '#3a5098', deep: '#0c2152', mid: '#143a72', shal: '#2f7f93', far: 2.0, nube: 0.04, est: 1, sat: 1.07, gan: [0.98, 1.0, 1.07], som: [0.9, 0.95, 1.2], bl: 1.15, gen: 0.34, vig: 0.28, mk: ['#c3d4ff', 0.56], ms: ['#8ea2ee', 0.9], mg: ['#565a9a', 0.95] },
};
// Bajo techo: la luz es la del propio sitio y aquí solo se pone el acabado
const DENTRO = { ...HORAS.dia, top: '#ffffff', bot: '#e4e6f6', rim: '#fff3dc', nube: 0, far: 0, sat: 1.07, gan: [1.01, 1.0, 0.99], som: [0.95, 0.96, 1.08], bl: 0.95, gen: 0.17, vig: 0.2 };
const PASOS = [[0, 'alba'], [55, 'manana'], [150, 'dia'], [430, 'dia'], [512, 'dorada'], [566, 'tarde'], [606, 'ocaso'], [646, 'noche'], [858, 'noche'], [900, 'alba']];
const num = (h) => { const q = {}; for (const [k, v] of Object.entries(h)) q[k] = typeof v === 'string' ? C(v) : Array.isArray(v) && typeof v[0] === 'string' ? C(v[0], v[1]) : Array.isArray(v) ? new THREE.Color().setRGB(...v) : v; return q; };
const HN = Object.fromEntries(Object.entries(HORAS).map(([k, h]) => [k, num(h)])), DN = num(DENTRO);
const nueva = () => num(HORAS.dia), hoy = { ...nueva(), p: 0, noche: 0 };
let visto = -1;
/** Los colores de ahora mismo, mezclando la hora de antes y la de después. p: segundos del ciclo; noche: de 0 (día) a 1 (noche cerrada). */
export function ahora(p = fase()) {
  if (Math.abs(p - visto) < 0.05) return hoy;
  visto = p; let i = 0; while (i < PASOS.length - 2 && PASOS[i + 1][0] <= p) i++;
  const [a, x] = PASOS[i], [b, y] = PASOS[i + 1], k = suave(a, b, p), A = HN[x], B = HN[y];
  for (const q in A) { if (A[q].isColor) hoy[q].lerpColors(A[q], B[q], k); else hoy[q] = mix(A[q], B[q], k); }
  hoy.p = p; hoy.noche = suave(596, 640, p) * (1 - suave(862, 896, p));
  return hoy;
}
export const ahoraDia = () => HN.dia;
/** Pasa un color puesto para el día al de la hora: c, por lo que va de b (el del día) a a (el de ahora). */
export const tinta2 = (c, a, b) => c.setRGB(Math.min(1.2, c.r * a.r / Math.max(b.r, 0.02)), Math.min(1.2, c.g * a.g / Math.max(b.g, 0.02)), Math.min(1.2, c.b * a.b / Math.max(b.b, 0.02)));
/** De dónde viene la luz: el sol cruza de derecha a izquierda y la luna después, siempre por delante para que las caras se vean bien, y de lado para que haya sombras. */
export function sol(p = fase(), v = V3(0, 1, 0)) {
  const noche = p >= 604 && p < 893, u = noche ? (p - 604) / 289 : ((p + (p >= 893 ? 7 - 900 : 7)) / 611), az = noche ? mix(0.95, -0.85, suave(0.1, 0.9, u)) : u < 0.28 ? mix(0.95, 0.5, u / 0.28) : u < 0.46 ? mix(0.5, -0.5, suave(0.28, 0.46, u)) : mix(-0.5, -1.15, (u - 0.46) / 0.54), el = noche ? 0.6 + 0.42 * Math.sin(u * Math.PI) : 0.3 + 0.72 * Math.sin(u * Math.PI);
  return v.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).normalize();
}
/** Cuánto se marcan las sombras: se apagan un momento cuando el sol deja paso a la luna, y al revés. */
export const marca = (p = fase()) => (1 - suave(588, 602, p) + suave(608, 634, p) * 0.8) * (p < 893 ? 1 - suave(872, 891, p) : 0) * (p < 40 ? suave(-6, 26, p) : 1);

// ---------- Ruido: una sola textura para nubes, manchas, vetas y espuma ----------
// R y G: nubes de ruido · B: distancia al borde de unas celdas (redes de luz, grietas) · A: distancia al centro (piedrecitas)
let _ruido = null;
export function ruido() {
  if (_ruido) return _ruido;
  const N = 256, val = (f, s) => { const g = Float32Array.from({ length: f * f }, (_, i) => { const q = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return q - Math.floor(q); }), o = new Float32Array(N * N); for (let y = 0; y < N; y++) { const v = y * f / N, b = v | 0, q = suave(0, 1, v - b), b1 = ((b + 1) % f) * f, b0 = b * f; for (let x = 0; x < N; x++) { const u = x * f / N, a = u | 0, p = suave(0, 1, u - a), a1 = (a + 1) % f; o[y * N + x] = (g[b0 + a] * (1 - p) + g[b0 + a1] * p) * (1 - q) + (g[b1 + a] * (1 - p) + g[b1 + a1] * p) * q; } } return o; };
  const nubes = (s) => { const r = new Float32Array(N * N); let a = 0.5, t = 0; for (const [i, f] of [4, 8, 16, 32, 64].entries()) { const o = val(f, s + i); for (let j = 0; j < r.length; j++) r[j] += o[j] * a; t += a; a *= 0.5; } for (let j = 0; j < r.length; j++) r[j] /= t; return r; };
  const n1 = nubes(3), n2 = nubes(17), G = 8, pt = Array.from({ length: G * G }, (_, i) => { const h = (k) => { const q = Math.sin(i * 91.7 + k * 47.3) * 24634.63; return q - Math.floor(q); }; return [h(1), h(2)]; });
  const d = new Uint8Array(N * N * 4), c = (v) => Math.max(0, Math.min(255, Math.round(((v - 0.5) * 1.9 + 0.5) * 255)));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N * G, v = y / N * G, a = u | 0, b = v | 0, o = (y * N + x) * 4; let m = 9, n = 9;
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const q = pt[((b + j + G) % G) * G + ((a + i + G) % G)], l = Math.hypot(a + i + q[0] - u, b + j + q[1] - v); if (l < m) { n = m; m = l; } else if (l < n) n = l; }
    d[o] = c(n1[o / 4]); d[o + 1] = c(n2[o / 4]); d[o + 2] = Math.min(255, (n - m) * 380); d[o + 3] = Math.min(255, m * 380);
  }
  const t = _ruido = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}
// La rampa del dibujo animado: cinco pasos de luz con el borde algo suave
let _rampa = null;
export function RAMPA() {
  if (_rampa) return _rampa;
  const d = new Uint8Array(64), P = [[0, 78], [0.3, 88], [0.36, 160], [0.6, 172], [0.67, 238], [0.9, 246], [1, 255]];
  for (let i = 0; i < 64; i++) { const x = i / 63; let k = 0; while (k < P.length - 2 && P[k + 1][0] < x) k++; const [a, b] = [P[k], P[k + 1]]; d[i] = mix(a[1], b[1], Math.max(0, Math.min(1, (x - a[0]) / (b[0] - a[0])))); }
  _rampa = new THREE.DataTexture(d, 64, 1, THREE.RedFormat); _rampa.minFilter = _rampa.magFilter = THREE.LinearFilter; _rampa.needsUpdate = true; return _rampa;
}
/** Lo mismo que leería la tarjeta gráfica en ese sitio del ruido, para lo que se deja calculado al construir la isla. c: canal. */
export const leeRuido = (x, z, k, c = 0) => { const t = ruido().image.data, u = ((x * k) % 1 + 1) % 1 * 256 - 0.5, v = ((z * k) % 1 + 1) % 1 * 256 - 0.5, a = Math.floor(u), b = Math.floor(v), f = u - a, g = v - b, q = (i, j) => t[(((b + j) & 255) * 256 + ((a + i) & 255)) * 4 + c]; return ((q(0, 0) * (1 - f) + q(1, 0) * f) * (1 - g) + (q(0, 1) * (1 - f) + q(1, 1) * f) * g) / 255; };
export const valorRuido = (x, z, k = 0.05) => { const t = ruido().image.data, i = Math.floor((((x * k) % 1) + 1) % 1 * 256), j = Math.floor((((z * k) % 1) + 1) % 1 * 256); return t[(j * 256 + i) * 4] / 255; };

// ---------- Lo que comparten todos los materiales ----------
const u = (value) => ({ value });
const sinFoto = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType); sinFoto.compareFunction = THREE.LessEqualCompare; sinFoto.needsUpdate = true;   // lo que se lee cuando no hay foto de sombras
export const LZ = {
  uN: u(null), uM: u(null), uMk: u(0), uT: u(0), uTop: u(C('#fff')), uBot: u(C('#fff')), uRim: u(C('#fff', 0.35)), uSolD: u(V3(0, 1, 0)), uSolC: u(C('#fff')), uFar: u(C('#000')), uNube: u(0),
  uCen: u(C('#2f86e6')), uHor: u(C('#cdeefc')), uDeep: u(C('#1470c4')), uMid: u(C('#22a6dc')), uShal: u(C('#7fe6da')), uEst: u(0), uAst: u(V3(0.4, 0.3, -0.8)), uMoj: u(0), uLlu: u(0), uVi: u(1), uLuc: u(1), uMasc: u(0), uFin: u(1),
  uRl: u(0), uKeyC: u(C('#fff')), uCieC: u(C('#fff')), uTieC: u(C('#fff')), uSm: u(sinFoto), uSmM: u(new THREE.Matrix4()), uSmK: u(0), uSmC: u(C('#8d99cf')), uTin: u(C('#fff')), uNoc: u(0), uAzu: u(0), uAlt: u(0.62), uGra: u(new THREE.Matrix3()), uCol: u(new THREE.Matrix3()), uLs: u(C('#fff')), uLc: u(C('#fff')), uLt: u(C('#fff')), uNu: u(null), uS: u(null), uLam: u([0, 1, 2, 3].map(() => new THREE.Vector4(0, -99, 0, 0.001))),
};
/** El color de la tinta (los contornos): de noche se oscurece con todo lo demás. Es la misma lista para todos los materiales. */
export const TINTA = [0.11, 0.1, 0.23]; const entinta = (k) => { TINTA[0] = 0.11 * k; TINTA[1] = 0.1 * k; TINTA[2] = 0.23 * Math.min(1, k * 1.2); };
const FAROL = C('#ffb054'), FAROLM = C('#ffcb8e'), cop = (k, c) => LZ[k].value.copy(c);
// Los faroles de cada minijuego: el decorado los va apuntando y se encienden los tres que queden más cerca de donde se mira, además de una luz suave sobre la pista
let faros = []; export const sinFaroles = () => { faros = []; }; export const farola = (x, y, z, r = 8) => { if (!faros.some((f) => Math.hypot(f[0] - x, f[2] - z) < 1.2)) faros.push([x, y, z, r]); };
export const cercanas = (p, luna) => [luna, ...faros.slice().sort((a, b) => Math.hypot(a[0] - p.x, a[2] - p.z) - Math.hypot(b[0] - p.x, b[2] - p.z)).slice(0, 3)];
/** Cuánto cambia a esta hora la luz de un minijuego respecto a la de mediodía: sol, cielo y suelo (para las luces de los animales). */
const F0 = { sol: C('#fff'), cie: C('#fff'), tie: C('#fff') }, divi = (o, a, b) => o.setRGB(a.r / b.r, a.g / b.g, a.b / b.b);
export function factor(q) { divi(F0.sol, q.mk, HN.dia.mk); divi(F0.cie, q.ms, HN.dia.ms); divi(F0.tie, q.mg, HN.dia.mg); return F0; }
const nivelTin = (q, k) => 0.72 * (q.ms[k] * 0.75 + q.mg[k] * 0.25) + q.mk[k] * 0.75;
// El color final de la hora (viveza, tono cálido o frío y, en los materiales, el azul de la noche) es una sola cuenta: una matriz de color
const _mn = new THREE.Matrix3();
function gradua(q, azul) {
  const s = q.sat, n = 1 - s, a = mix(q.som.r, q.gan.r, 0.66), b = mix(q.som.g, q.gan.g, 0.66), c = mix(q.som.b, q.gan.b, 0.66), R = 0.2126 * n, G = 0.7152 * n, B = 0.0722 * n, m = LZ.uGra.value.set((R + s) * a, G * a, B * a, R * b, (G + s) * b, B * b, R * c, G * c, (B + s) * c), k = azul, j = 1 - k;
  LZ.uCol.value.multiplyMatrices(m, _mn.set(j + 0.16 * k, 0.265 * k, 0.075 * k, 0.2752 * k, j + 0.4558 * k, 0.129 * k, 0.624 * k, 1.0335 * k, j + 0.2925 * k));
}
/** Le pone a un color (la niebla, el fondo…) el tono de la hora que ya llevan los materiales. */
export const tono = (c) => c.applyMatrix3(LZ.uGra.value);
/** Prepara los colores para lo que se va a dibujar ahora. q: ahora() o DENTRO; mini: es un minijuego (su luz va pintada); cielo: está al aire libre. */
export function ponHora(q, { mini = false, cielo = true, t = 0, lamp = null, llu = 0, moj = 0, fino = CAL.agua } = {}) {
  LZ.uN.value ||= ruido(); LZ.uT.value = t; LZ.uFin.value = fino; cop('uTop', q.top); cop('uBot', q.bot); cop('uRim', q.rim); cop('uCen', q.cen); cop('uHor', q.hor); if (mini) LZ.uHor.value.lerp(q.cen, 0.2); cop('uDeep', q.deep); cop('uMid', q.mid); cop('uShal', q.shal);
  LZ.uSolC.value.copy(q.sol); LZ.uLs.value.copy(q.sol).multiplyScalar(q.si * 0.31831); LZ.uLc.value.copy(q.cie).multiplyScalar(q.hi * 0.31831); LZ.uLt.value.copy(q.tie).multiplyScalar(q.hi * 0.31831);
  LZ.uFar.value.copy(mini ? FAROLM : FAROL).multiplyScalar(q.far * (mini ? 0.55 : 1)); if (mini && cielo) LZ.uTin.value.setRGB(nivelTin(q, 'r') / nivelTin(HN.dia, 'r'), nivelTin(q, 'g') / nivelTin(HN.dia, 'g'), nivelTin(q, 'b') / nivelTin(HN.dia, 'b')); else LZ.uTin.value.set('#ffffff'); LZ.uAlt.value = mini ? 0.34 : 0.62; LZ.uNoc.value = mini && cielo ? Math.min(1, q.est * 1.2) : 0; LZ.uAzu.value = cielo ? (mini ? Math.min(1, q.est * 1.2) * 0.2 : q.noche * 0.3) : 0; LZ.uNube.value = q.nube; LZ.uEst.value = q.est; LZ.uMk.value = 0; LZ.uSmK.value = 0; LZ.uMoj.value = moj; LZ.uLlu.value = llu; LZ.uVi.value = CAL.viento ? 1 + llu * 1.1 : 0; LZ.uLuc.value = cielo ? 0.45 + 0.55 * Math.min(1, q.far) : 1;
  LZ.uRl.value = mini && cielo ? 1 : 0; if (mini) { cop('uKeyC', q.mk); cop('uCieC', q.ms); cop('uTieC', q.mg); }
  gradua(q, LZ.uAzu.value); for (const k of ['uCen', 'uHor', 'uDeep', 'uMid', 'uShal']) tono(LZ[k].value);
  entinta(cielo ? q.tin : 1); const p = q.p ?? 280; sol(p, LZ.uSolD.value); const v = p < 604 ? p / 604 : (p - 604) / 296; LZ.uAst.value.set(mix(0.75, -0.7, v), 0.07 + 0.5 * Math.sin(v * Math.PI), -0.72).normalize();
  ponLamparas(lamp);
}
export const ponLamparas = (lamp) => LZ.uLam.value.forEach((l, i) => { const a = lamp?.[i]; if (a) l.set(a[0], a[1], a[2], a[3] || 6); else l.set(0, -99, 0, 0.001); });
export const dentroQ = DN;
/** Sin hora: para lo que se dibuja aparte (el vestuario, el dado del móvil…). */
export function neutro() { entinta(1); LZ.uTin.value.set('#ffffff'); LZ.uTop.value.set('#ffffff'); LZ.uBot.value.set('#ffffff'); LZ.uRim.value.set('#fff3dc').multiplyScalar(0.5); LZ.uFar.value.set('#000000'); LZ.uNube.value = LZ.uAzu.value = LZ.uMk.value = LZ.uSmK.value = LZ.uMoj.value = LZ.uLlu.value = LZ.uMasc.value = LZ.uRl.value = 0; LZ.uSm.value = sinFoto; LZ.uGra.value.identity(); LZ.uCol.value.identity(); }

// Lo que se calcula en cada punto de la malla, y no en cada píxel: el sitio en la foto de las sombras (vSm), las nubes que pasan (vAm.x) y lo que alumbran los faroles (vAm.y)
const NUBE = 'float nubeSol(vec2 p) { return 1.0 - uNube * smoothstep(0.12, 0.45, sin(p.x * 0.043 + uT * 0.034 + 1.3 * sin(p.y * 0.037)) * sin(p.y * 0.051 - uT * 0.009 + 1.1 * sin(p.x * 0.029 + 1.0))); }\n';
const LAMP = 'float lamparas(vec3 p) { float s = 0.0; for (int i = 0; i < 4; i++) { float d = max(0.0, 1.0 - length(p - uLam[i].xyz) / uLam[i].w); s += d * d; } return s / (1.0 + s * 0.55); }\n';
const EN_MAPA = '(vPW.xz + vec2(80.0, 60.0)) * vec2(0.00625, 0.00833333)';
const V_DEC = () => `uniform float uT; uniform float uNube; uniform vec3 uFar; uniform float uMk; uniform sampler2D uM; uniform mat4 uSmM; uniform vec4 uLam[4]; varying vec3 vPW; varying vec2 vAm;${CAL.agua ? ' varying vec3 vSm;' : ''}\n${NUBE}${LAMP}`;
const V_SITIO = (am, sale = 0) => `#include <project_vertex>
{ vec4 q_ = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  q_ = instanceMatrix * q_;
#endif
  vPW = (modelMatrix * q_).xyz; ${CAL.agua ? `vSm = (uSmM * vec4(vPW${sale ? ` + uSolD * ${sale.toFixed(2)}` : ''}, 1.0)).xyz;` : ''} vAm = vec2(${am}); }`;
const FARO = `uFar.r > 0.004 ? (uMk > 0.5 ? textureLod(uM, ${EN_MAPA}, 0.0).g * exp(-max(vPW.y - 1.2, 0.0) * 0.28) : lamparas(vPW)) : 0.0`;
// La sombra del sol sale de una foto fija (SombraSol): una sola lectura por píxel, que la tarjeta ya suaviza ella sola; en Alto se hacen cuatro para que el borde quede blando
const F_DEC = () => `uniform sampler2D uN; uniform float uT; uniform float uFin; uniform float uMasc; uniform vec3 uFar; uniform mat3 uCol; uniform float uNube; varying vec3 vPW; varying vec2 vAm;
${CAL.agua ? `uniform float uSmK; uniform vec3 uSmC; uniform highp sampler2DShadow uSm; varying vec3 vSm;
float sombraSol() { if (uSmK < 0.01) return 1.0; ${CAL.agua > 1 ? 'const float e = 0.00036; return mix(1.0, 0.25 * (texture(uSm, vSm + vec3(e, e * 0.4, 0.0)) + texture(uSm, vSm + vec3(-e, -e * 0.4, 0.0)) + texture(uSm, vSm + vec3(-e * 0.4, e, 0.0)) + texture(uSm, vSm + vec3(e * 0.4, -e, 0.0))), uSmK);' : 'return mix(1.0, texture(uSm, vSm), uSmK);'} }
` : ''}`;
// Los tres tonos del dibujo animado (lo mismo que RAMPA(), con una cuenta en vez de leer un dibujo)
const TONOS = 'float tonos(float x) { return 0.306 + 0.17 * x + 0.265 * clamp((x - 0.3) * 16.7, 0.0, 1.0) + 0.25 * clamp((x - 0.6) * 14.3, 0.0, 1.0); }\n';
/** Los materiales de dibujo (animales y piezas): tinte de cielo y suelo, borde de luz, nubes que pasan, farolas, sombra del sol y el color de la hora.
 *  Hacia dónde mira cada punto respecto al sol, al cielo y a la cámara (vLn) se calcula en los puntos de la malla; al píxel solo le queda elegir el tono. Se ve igual que con las luces de three y cuesta mucho menos.
 *  extra: suelo · vd, v: lo suyo en los puntos · fd, f: lo suyo en el píxel · luz: retoque final · luce: cuánto brilla en el acabado · unaCara: las caras de atrás se iluminan como las de delante · nW: pide hacia dónde mira (nW) · rampa: usa su propio dibujo de tonos */
export function enciende(h, extra = {}) {
  LZ.uN.value ||= ruido(); Object.assign(h.uniforms, LZ); const q = CAL.agua, su = extra.suelo;
  h.vertexShader = V_DEC() + `varying vec3 vLn; ${extra.nW ? 'varying vec3 vNW; ' : ''}\n` + (extra.vd || '') + h.vertexShader.replace('#include <common>', `#include <common>
#include <lights_pars_begin>
#if NUM_POINT_LIGHTS > 0
varying vec3 vPu;
#endif
${TONOS}`).replace('#include <project_vertex>', V_SITIO(`${q ? 'nubeSol(vPW.xz)' : '1.0'}, ${su ? '0.0' : FARO}`) + `
{ vec3 n_ = normalize(transformedNormal); vLn = vec3(0.5, 0.5, dot(n_, normalize(-mvPosition.xyz)));${extra.nW ? ' vNW = inverseTransformDirection(n_, viewMatrix);' : ''}
#if NUM_DIR_LIGHTS > 0
  vLn.x = dot(n_, directionalLights[0].direction) * 0.5 + 0.5;
#endif
#if NUM_HEMI_LIGHTS > 0
  vLn.y = dot(n_, hemisphereLights[0].direction) * 0.5 + 0.5;
#else
  vLn.y = inverseTransformDirection(n_, viewMatrix).y * 0.5 + 0.5;
#endif
#if NUM_POINT_LIGHTS > 0
  vPu = vec3(0.0); IncidentLight pl_; for (int i = 0; i < NUM_POINT_LIGHTS; i++) { getPointLightInfo(pointLights[i], mvPosition.xyz, pl_); vPu += pl_.color * (tonos(dot(n_, pl_.direction) * 0.5 + 0.5) * RECIPROCAL_PI); }
#endif
}`); if (extra.v) h.vertexShader = extra.v(h.vertexShader);
  let f = h.fragmentShader; for (const k of ['bsdfs', 'lights_toon_pars_fragment', 'shadowmap_pars_fragment', 'bumpmap_pars_fragment', 'normalmap_pars_fragment', 'normal_pars_fragment', 'aomap_pars_fragment', 'lightmap_pars_fragment', ...(extra.rampa ? [] : ['gradientmap_pars_fragment'])]) f = f.replace(`#include <${k}>\n`, '');
  const a = f.indexOf('#include <normal_fragment_begin>'), b = f.indexOf('#include <opaque_fragment>');
  h.fragmentShader = F_DEC() + `uniform sampler2D uM; uniform float uMk; uniform vec3 uTop; uniform vec3 uBot; uniform vec3 uRim; uniform float uMoj; varying vec3 vLn; ${extra.nW ? 'varying vec3 vNW; ' : ''}\n#if NUM_POINT_LIGHTS > 0\nvarying vec3 vPu;\n#endif\n${extra.rampa ? '' : TONOS}` + (extra.fd || '') + f.slice(0, a) + `vec3 outgoingLight; { vec3 ln_ = vLn;${extra.unaCara ? '' : `
#ifdef DOUBLE_SIDED
  if (!gl_FrontFacing) ln_ = vec3(1.0 - vLn.xy, -vLn.z);
#endif`}
  vec3 l_ = vec3(0.0);
#if NUM_HEMI_LIGHTS > 0
  l_ += mix(hemisphereLights[0].groundColor, hemisphereLights[0].skyColor, ln_.y);
#endif
#if NUM_DIR_LIGHTS > 0
  l_ += directionalLights[0].color * ${extra.rampa ? 'texture2D(gradientMap, vec2(ln_.x, 0.0)).r' : 'tonos(ln_.x)'};
#endif
  l_ *= RECIPROCAL_PI;
#if NUM_POINT_LIGHTS > 0
  l_ += vPu;
#endif
  vec3 k_ = mix(uBot, uTop, ln_.y); ${su ? `vec4 mp = texture2D(uM, ${EN_MAPA}); k_ *= mix(vec3(1.0), vec3(0.46, 0.52, 0.72), mp.r * uMk);` : ''} ${q ? 'k_ *= vAm.x * mix(uSmC, vec3(1.0), sombraSol());' : ''}
#ifdef USE_EMISSIVEMAP
  vec3 e_ = totalEmissiveRadiance * texture2D(emissiveMap, vEmissiveMapUv).rgb; totalEmissiveRadiance = vec3(0.0);
#endif
  outgoingLight = (diffuseColor.rgb * l_ + totalEmissiveRadiance) * k_;
${q && !su ? `#if NUM_DIR_LIGHTS > 0
  float bo = 1.0 - clamp(ln_.z, 0.0, 1.0); outgoingLight += uRim * (bo * bo * bo * smoothstep(0.35, 0.85, ln_.x) * 0.9) * (diffuseColor.rgb * 0.8 + 0.1);
#endif
` : ''}  outgoingLight = uCol * outgoingLight;
#ifdef USE_EMISSIVEMAP
  outgoingLight += e_;
#endif
  outgoingLight += uFar * diffuseColor.rgb * ${su ? '(mp.g * uMk)' : 'vAm.y'}; ${extra.nW ? 'vec3 nW = normalize(vNW); ' : ''}${extra.luz || ''} }
` + f.slice(b); if (extra.f) h.fragmentShader = extra.f(h.fragmentShader);
  if (extra.luce) h.fragmentShader = h.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>\n gl_FragColor.a = mix(gl_FragColor.a, ${extra.luce}, uMasc);`);
}
// Todos los materiales de dibujo del juego se encienden solos; los que ya llevan lo suyo (el suelo, los karts) llaman ellos a enciende()
const DIBUJO = THREE.MeshToonMaterial.prototype, normal = DIBUJO.onBeforeCompile = function (h) { enciende(h, { rampa: !!this.gradientMap && this.gradientMap !== _rampa }); };
DIBUJO.customProgramCacheKey = function () { return this.onBeforeCompile === normal ? 'luz' + CAL.agua + (this.gradientMap && this.gradientMap !== _rampa ? 'r' : '') : 'luz' + CAL.agua + this.onBeforeCompile.toString(); };
// Los materiales lisos (marcas, carteles…) se oscurecen con la hora en los minijuegos, salvo lo que suma luz y lo que lleve userData.luz
const LISO = THREE.MeshBasicMaterial.prototype, tine = LISO.onBeforeCompile = function (h) { if (this.blending === THREE.AdditiveBlending || this.userData.luz) return; h.uniforms.uTin = LZ.uTin; h.uniforms.uGra = LZ.uGra; h.fragmentShader = 'uniform vec3 uTin; uniform mat3 uGra;\n' + h.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = uGra * (outgoingLight * uTin);\n#include <opaque_fragment>'); };
LISO.customProgramCacheKey = function () { return this.onBeforeCompile === tine ? 'tinte' + (this.blending === THREE.AdditiveBlending || this.userData.luz ? 0 : 1) : this.onBeforeCompile.toString(); };
/** Lo que luce por sí mismo (bombillas, lava, ventanas): brilla en el acabado y no se apaga de noche. k: cuánto brilla. */
export function luce(m, k = 1) { m.onBeforeCompile = (h) => { h.uniforms.uMasc = LZ.uMasc; h.uniforms.uLuc = LZ.uLuc; h.fragmentShader = 'uniform float uMasc; uniform float uLuc;\n' + h.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>\n gl_FragColor.a = mix(gl_FragColor.a, 1.0 - ${k.toFixed(2)} * uLuc, uMasc);`); }; m.customProgramCacheKey = () => 'luce' + k; return m; }

// ---------- Plantas: la luz se calcula en cada punto y al píxel solo le queda leer la hoja ----------
// Son muchas piezas pequeñas unas encima de otras: hacer la cuenta entera en cada píxel era de lo que más pesaba. m: un MeshBasicMaterial.
// o.clave: nombre para three · o.mapa: toma la sombra y los faroles del suelo que pisa · o.sale: metros hacia el sol desde donde mira si le da · o.vd, o.v: lo suyo en los puntos · o.fd, o.f: lo suyo en el píxel
export function planta(m, o = {}) {
  m.onBeforeCompile = (h) => {
    LZ.uN.value ||= ruido(); Object.assign(h.uniforms, LZ); const q = CAL.agua;
    h.vertexShader = `uniform float uT; uniform float uNube; uniform float uVi; uniform float uMk; uniform sampler2D uM; uniform vec3 uFar; uniform vec3 uSolD; uniform vec3 uLs; uniform vec3 uLc; uniform vec3 uLt; uniform vec3 uTop; uniform vec3 uBot; uniform mat4 uSmM; uniform float uSmK; uniform vec3 uSmC; uniform highp sampler2DShadow uSm; varying vec3 vLu; varying vec3 vFa;\n${NUBE}${o.vd || ''}` + h.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
{ vec4 q_ = vec4(${o.mapa ? '0.0, 0.0, 0.0' : 'transformed'}, 1.0); vec3 n_ = ${o.mapa ? 'vec3(0.0, 1.0, 0.0)' : 'normal'};
#ifdef USE_INSTANCING
  q_ = instanceMatrix * q_;
#endif
  vec3 p_ = (modelMatrix * q_).xyz; float w_ = n_.y * 0.5 + 0.5, d_ = dot(n_, uSolD) * 0.5 + 0.5, r_ = d_ < 0.33 ? 0.33 : d_ < 0.635 ? 0.65 : 0.95;
  vec4 m_ = textureLod(uM, (p_.xz + vec2(80.0, 60.0)) * vec2(0.00625, 0.00833333), 0.0); vec3 l_ = (uLs * r_ + mix(uLt, uLc, w_)) * mix(uBot, uTop, w_) ${o.mapa ? '* mix(vec3(1.0), vec3(0.46, 0.52, 0.72), m_.r * uMk)' : ''};
  ${q ? `l_ *= nubeSol(p_.xz); if (uSmK > 0.01) l_ *= mix(uSmC, vec3(1.0), mix(1.0, texture(uSm, (uSmM * vec4(p_ + uSolD * ${(o.sale ?? 0.15).toFixed(2)}, 1.0)).xyz), uSmK));` : ''}
  vLu = l_; vFa = uFar * (m_.g * uMk${o.mapa ? '' : ' * exp(-max(p_.y - 1.2, 0.0) * 0.28)'}); }`); if (o.v) h.vertexShader = o.v(h.vertexShader);
    h.fragmentShader = `uniform mat3 uCol; varying vec3 vLu; varying vec3 vFa;\n${o.fd || ''}` + h.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = uCol * (outgoingLight * vLu) + outgoingLight * vFa;\n#include <opaque_fragment>'); if (o.f) h.fragmentShader = o.f(h.fragmentShader);
  };
  m.customProgramCacheKey = () => 'planta' + o.clave + CAL.agua; return m;
}

// ---------- Detalle pintado del suelo y de las piezas, según su color ----------
// Hierba con briznas y manchas, arena con ondas y granos, roca con vetas y cantos gastados. Todo sale de dos lecturas del mismo ruido. c: color; p: sitio; n: hacia dónde mira
export const DETALLE = `vec3 detalle(vec3 c, vec3 p, vec3 n, float llano) { vec2 q = n.y > 0.6 || n.y < -0.6 ? p.xz : abs(n.x) > abs(n.z) ? p.zy : p.xy; vec4 a = texture2D(uN, q * 0.05), b = texture2D(uN, q * 0.27);
  float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), sa = (mx - mn) / (mx + 0.001), verde = smoothstep(0.02, 0.14, c.g - max(c.r, c.b)), gris = 1.0 - smoothstep(0.18, 0.42, sa), arena = (1.0 - verde) * (1.0 - gris) * smoothstep(0.42, 0.62, c.g) * smoothstep(0.02, 0.2, c.r - c.b), arriba = smoothstep(0.55, 0.85, n.y);
  c *= mix(1.0, 0.93 + 0.14 * smoothstep(0.3, 0.7, a.r), llano); c *= mix(vec3(1.0), mix(vec3(0.84, 0.96, 0.92), vec3(1.13, 1.06, 0.88), smoothstep(0.32, 0.68, a.g)), verde * llano); c *= mix(1.0, 0.88 + 0.24 * smoothstep(0.42, 0.52, b.g), verde * arriba * 0.5);
  c *= 1.0 - 0.07 * arena * arriba * smoothstep(0.12, 0.0, abs(fract(q.y * 0.55 + a.r * 1.7 + b.r * 0.4) - 0.5) - 0.02); c *= 1.0 + 0.13 * arena * arriba * smoothstep(0.62, 0.72, b.r) - 0.08 * arena * arriba * smoothstep(0.36, 0.28, b.g);
  float ve = fract(p.y * 0.62 + b.r * 0.6 + a.g * 0.8); c *= mix(1.0, mix(0.86, 1.1, smoothstep(0.0, 0.55, ve) - smoothstep(0.86, 1.0, ve)), gris * (1.0 - arriba) * 0.9); c *= 1.0 - 0.2 * gris * smoothstep(0.12, 0.03, b.b); c *= 1.0 + 0.12 * gris * arriba * smoothstep(0.5, 0.62, b.g); return c; }
`;
// ---------- Los minijuegos: su luz va pintada en los vértices; aquí se cambia por la de la hora que sea ----------
const LUZ0 = { key: [-0.5, 0.75, 0.42], keyCol: '#fff2d2', sky: '#bcd6ff', gnd: '#9a8468', k: 0.78 };
/** L: con qué luz se pintó. o: viento (reloj), amp, llano (es suelo: lleva más dibujo), liso (sin dibujo), tapa (fuera de la sombra del sol), agl (tiene piezas que lucen) */
export function relumbra(m, L = LUZ0, o = {}) {
  const K = { uK0: u(V3(...(L.key || LUZ0.key)).normalize()), uKC0: u(C(L.keyCol || LUZ0.keyCol, L.k ?? 0.72)), uCi0: u(C(L.sky || '#a9a6e0')), uTi0: u(C(L.gnd || '#6a4a5e')) }, det = !o.liso && (CAL.agua > 1 || (CAL.agua > 0 && o.llano)), ll = !!o.llano, som = !o.tapa && CAL.agua > 0;
  m.onBeforeCompile = (h) => {
    LZ.uN.value ||= ruido(); Object.assign(h.uniforms, LZ, K); if (o.viento) h.uniforms.uTv = o.viento;
    h.vertexShader = `${V_DEC()}uniform float uRl; uniform vec3 uKeyC; uniform vec3 uCieC; uniform vec3 uTieC; uniform vec3 uK0; uniform vec3 uKC0; uniform vec3 uCi0; uniform vec3 uTi0; ${det ? 'varying vec3 vNW; ' : ''}varying vec4 vLz; uniform vec3 uSolD;
${o.agl ? 'attribute float aGl;\n' : ''}${o.viento ? 'uniform float uTv; attribute float aSw;\n' : ''}` + h.vertexShader.replace('#include <project_vertex>', V_SITIO(ll ? '1.0, 0.0' : `uRl > 0.5 ${CAL.agua ? '? nubeSol(vPW.xz) : 1.0' : '? 1.0 : 1.0'}, uRl > 0.5 && uFar.r > 0.004 ? lamparas(vPW) : 0.0`, o.sesgo || 0) + `
{ vec3 n_ = normal;
#ifdef USE_INSTANCING
  n_ = mat3(instanceMatrix) * n_;
#endif
  n_ = mat3(modelMatrix) * n_; float l_ = length(n_); n_ = l_ > 0.001 ? n_ / l_ : vec3(0.0, 0.0, 1.0); ${det ? 'vNW = n_; ' : ''}float u_ = n_.y * 0.5 + 0.5;
  vec3 a0 = mix(uTi0, uCi0, u_) * 0.72 + uKC0 * clamp(dot(n_, uK0) * 1.5 + 0.12, 0.0, 1.0), a1 = mix(uTieC, uCieC, u_) * 0.72 + uKeyC * clamp(dot(n_, normalize(uK0 + uSolD * 0.9)) * 1.5 + 0.12, 0.0, 1.0);
  vLz = vec4(mix(vec3(1.0), a1 / max(a0, vec3(0.02)), uRl) * vAm.x, ${o.agl ? 'aGl' : '0.0'}); }`);
    if (o.viento) h.vertexShader = h.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  { float ph = position.x * 0.55 + position.z * 0.4;
#ifdef USE_INSTANCING
  ph += instanceMatrix[3][0] * 0.55 + instanceMatrix[3][2] * 0.4;
#endif
  float w = sin(uTv * 1.7 + ph) + 0.45 * sin(uTv * 3.9 + ph * 2.3); transformed += vec3(w, 0.5 * sin(uTv * 2.3 + ph * 1.7), 0.6 * w) * aSw * ${(o.amp ?? 0.16).toFixed(3)}; }`);
    h.fragmentShader = F_DEC() + `${ll ? 'uniform vec4 uLam[4];\n' + NUBE + LAMP : ''}${det ? 'varying vec3 vNW;\n' + DETALLE : ''}varying vec4 vLz; uniform float uRl; uniform float uLuc;\n` + h.fragmentShader.replace('#include <opaque_fragment>', `{ vec3 lu = vLz.rgb; ${det ? `if (uFin > 0.5) outgoingLight = ${o.agl ? 'mix(' : ''}detalle(outgoingLight, vPW, normalize(vNW), ${ll ? '1.0' : '0.0'})${o.agl ? ', outgoingLight, vLz.a)' : ''};` : ''} ${som ? 'lu *= mix(vec3(0.60, 0.66, 0.88), vec3(1.0), sombraSol());' : ''}
  ${ll ? `if (uRl > 0.5) { ${CAL.agua ? 'lu *= nubeSol(vPW.xz); ' : ''}if (uFar.r > 0.004) lu += uFar * lamparas(vPW); }` : 'lu += uFar * vAm.y;'} outgoingLight = uCol * (outgoingLight * ${o.agl ? 'mix(lu, vec3(1.0), vLz.a)' : 'lu'}); }
#include <opaque_fragment>`); if (o.agl) h.fragmentShader = h.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n if (vLz.a > 0.01) gl_FragColor.a = mix(gl_FragColor.a, 1.0 - vLz.a * 0.75 * uLuc, uMasc);');
  };
  const id = `rl${CAL.agua}${o.sesgo || 0}${det ? 1 : 0}${ll ? 1 : 0}${o.tapa ? 1 : 0}${o.agl ? 1 : 0}${o.viento ? 'v' + (o.amp ?? 0.16) : ''}`; m.customProgramCacheKey = () => id;
  return m;
}

// ---------- Cielo: degradado, nubes, sol o luna y estrellas ----------
// El dibujo de las nubes se prepara una vez en una imagen que da la vuelta entera (rojo: cuánta nube hay; verde: su luz) y luego solo se desliza
let _nubes = null;
function nubesTex() {
  if (_nubes) return _nubes;
  const t = ruido().image.data, W = 1024, H = 160, d = new Uint8Array(W * H * 4), lee = (x, y, k) => { x = (x - Math.floor(x)) * 256 - 0.5; y = (y - Math.floor(y)) * 256 - 0.5; const a = Math.floor(x), b = Math.floor(y), f = x - a, g = y - b, q = (i, j) => t[(((b + j) & 255) * 256 + ((a + i) & 255)) * 4 + k]; return ((q(0, 0) * (1 - f) + q(1, 0) * f) * (1 - g) + (q(0, 1) * (1 - f) + q(1, 1) * f) * g) / 255; }, w = (x, y) => lee(x, y * 1.9, 0) * 0.62 + lee(x * 8 / 3 + 0.3, y * 5.2 + 0.3, 1) * 0.38;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = (i + 0.5) / W * 3, y = (j + 0.5) / H * 0.64, a = w(x, y), o = (j * W + i) * 4; d[o] = Math.max(0, Math.min(255, (a - 0.35) * 2.5 * 255)); d[o + 1] = 255 * suave(0, 0.075, w(x + 0.012, y + 0.02) - a + 0.045); d[o + 3] = 255; }
  _nubes = new THREE.DataTexture(d, W, H, THREE.RGBAFormat); _nubes.wrapS = THREE.RepeatWrapping; _nubes.minFilter = _nubes.magFilter = THREE.LinearFilter; _nubes.needsUpdate = true; return _nubes;
}
const CIELO_FS = (q) => `uniform sampler2D uN; uniform sampler2D uNu; uniform float uT; uniform vec3 uCen; uniform vec3 uHor; uniform vec3 uAst; uniform vec3 uSolC; uniform float uEst; uniform float uMasc; uniform float uLlu; uniform float uAlt; varying vec3 vD; varying float vU;
float h2(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
void main() { vec3 d = normalize(vD); float y = max(d.y, 0.0); vec3 c = mix(uHor, uCen, pow(smoothstep(0.0, uAlt, y), uAlt > 0.5 ? 0.8 : 0.6)); float s = max(dot(d, uAst), 0.0), bri = 0.0;
  c += uSolC * (pow(s, 6.0) * 0.16 + pow(s, 48.0) * 0.3) * (1.0 - uEst * 0.55);
  if (uEst > 0.02) { vec2 g = vec2(vU * 164.0, d.y * 30.0), k = floor(g); float h = h2(k); if (h > 0.62) { vec2 e = fract(g) - 0.5 - (vec2(h2(k + 3.1), h2(k + 7.7)) - 0.5) * 0.6; float st = smoothstep(0.09 * h, 0.0, length(e)) * smoothstep(0.02, 0.2, d.y) * uEst * (0.65 + 0.35 * sin(uT * (1.0 + h * 2.0) + h * 40.0)); c += vec3(0.9, 0.95, 1.0) * st; bri = st * 0.6; } }
  if (s > 0.99) { float ds = smoothstep(mix(0.99880, 0.99915, uEst), mix(0.99895, 0.99930, uEst), s); vec3 as = mix(vec3(1.0, 0.97, 0.84), vec3(0.93, 0.96, 1.0), uEst); if (uEst > 0.5) as *= 1.0 - 0.16 * smoothstep(0.5, 0.62, textureLod(uN, d.xy * 6.0, 0.0).r); c = mix(c, as, ds); bri = max(bri, ds * 0.85); }
  { vec3 cl = mix(vec3(1.0), uHor, 0.12 + 0.5 * uEst) * mix(1.0, 0.42, uEst), so = mix(uCen, uHor, 0.62) * mix(1.02, 0.8, uEst); vec4 n = textureLod(uNu, vec2(uT * 0.000367 - vU, d.y * 1.953125), 0.0);
    float ba = smoothstep(0.0, 0.05, d.y) * (1.0 - smoothstep(0.24, 0.5, d.y)), k = smoothstep(0.545, 0.575, n.r * 0.4 + 0.295 + ba * 0.09 + uLlu * 0.12) * ba; c = mix(c, mix(cl, so, n.g * 0.72) * (1.0 - uLlu * 0.3), k * 0.94); bri *= 1.0 - k;
    ${q > 1 ? 'vec2 v = d.xz / (d.y + 0.2); float a = smoothstep(0.55, 0.78, texture2D(uN, v * vec2(0.05, 0.13) + uT * 0.0006).g) * smoothstep(0.3, 0.6, d.y); c = mix(c, cl, a * 0.3);' : ''} }
  gl_FragColor = vec4(c, mix(1.0, 1.0 - bri, uMasc));
#include <colorspace_fragment>
}`;
export function domo() {
  LZ.uN.value ||= ruido(); LZ.uNu.value ||= nubesTex();
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: LZ, vertexShader: 'varying vec3 vD; varying float vU; void main() { vD = position; vU = uv.x; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }', fragmentShader: CIELO_FS(CAL.agua) });
  m.userData.outlineParameters = { visible: false }; const o = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 14), m); o.frustumCulled = false; o.renderOrder = 40; o.matrixAutoUpdate = false; return o;
}

// ---------- El acabado de Alto: el brillo de lo que luce y la viñeta ----------
// El dibujo va directo a la pantalla. Al acabar se copia a una imagen, de ahí se saca el brillo en pequeño y se suma encima con un solo repaso. (En la 4.0 se
// dibujaba todo en un lienzo aparte con cuatro muestras por punto: en una tablet, mover tanta memoria en cada fotograma costaba más que la propia isla.)
const VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; qs.add(quad); qs.matrixWorldAutoUpdate = false;
const pase = (f, un, o = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 vUv;\n' + f, uniforms: un, depthTest: false, depthWrite: false, toneMapped: false, ...o });
const pB = pase('uniform sampler2D t; uniform vec2 d; uniform float gen; void main() { vec4 s = (texture2D(t, vUv + d * vec2(-1.0, -1.0)) + texture2D(t, vUv + d * vec2(1.0, -1.0)) + texture2D(t, vUv + d * vec2(-1.0, 1.0)) + texture2D(t, vUv + d)) * 0.25; s.rgb *= s.rgb; float l = max(s.r, max(s.g, s.b)); gl_FragColor = vec4(s.rgb * ((1.0 - s.a) * 1.5 + gen * smoothstep(0.62, 1.05, l)), 1.0); }', { t: u(null), d: u(new THREE.Vector2()), gen: u(0.2) });
const pD = pase('uniform sampler2D t; uniform vec2 d; void main() { vec3 c = texture2D(t, vUv).rgb * 0.227; c += (texture2D(t, vUv + d * 1.385).rgb + texture2D(t, vUv - d * 1.385).rgb) * 0.316; c += (texture2D(t, vUv + d * 3.23).rgb + texture2D(t, vUv - d * 3.23).rgb) * 0.0703; gl_FragColor = vec4(c, 1.0); }', { t: u(null), d: u(new THREE.Vector2()) });
const pF = pase('uniform sampler2D b1; uniform sampler2D b2; uniform float bl; uniform float vig; void main() { vec3 g = sqrt((texture2D(b1, vUv).rgb * 0.62 + texture2D(b2, vUv).rgb * 0.85) * bl); vec2 q = vUv - 0.5; float v = 1.0 - vig * smoothstep(0.25, 0.95, length(q) * 1.35); gl_FragColor = vec4(g * 0.8, v * (1.0 - 0.75 * max(g.r, max(g.g, g.b)))); }', { b1: u(null), b2: u(null), bl: u(0.5), vig: u(0) }, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor });
const tam = new THREE.Vector2(), _ta = new THREE.Vector2(), _vp = new THREE.Vector4(), CERO = new THREE.Vector2(), _cc = C('#000'), LIENZO = (w, h) => { const r = new THREE.WebGLRenderTarget(Math.max(2, Math.floor(w)), Math.max(2, Math.floor(h)), { depthBuffer: false }); r.texture.generateMipmaps = false; return r; };
export class Acabado {
  constructor(r) { this.r = r; this.on = false; this.n = 0; this.f = null; }
  /** 0: sin acabado · 1: con él */
  nivel(n) { if (this.n && !n) this.suelta(); this.n = n; }
  suelta() { for (const k of ['f', 'b', 'c', 'd', 'e']) { this[k]?.dispose(); this[k] = null; } }
  abre() { this.on = this.n > 0; LZ.uMasc.value = this.on ? 1 : 0; return this.on; }
  cierra(q, k = 1) {
    const r = this.r; if (!this.on) return; this.on = false; LZ.uMasc.value = 0; r.getDrawingBufferSize(tam); if (!tam.x || !tam.y) return; const st = r.getScissorTest(); r.getViewport(_vp); r.getSize(_ta); r.setScissorTest(false); r.setViewport(0, 0, _ta.x, _ta.y);
    if (!this.f || this.W !== tam.x || this.H !== tam.y) { this.suelta(); const W = this.W = tam.x, H = this.H = tam.y; this.f = new THREE.FramebufferTexture(W, H); this.f.minFilter = this.f.magFilter = THREE.LinearFilter; this.f.generateMipmaps = false; this.b = LIENZO(W / 4, H / 4); this.c = LIENZO(W / 4, H / 4); this.d = LIENZO(W / 16, H / 16); this.e = LIENZO(W / 16, H / 16); }
    r.copyFramebufferToTexture(this.f, CERO, 0);
    const au = r.autoClear, dib = (m, t) => { quad.material = m; r.setRenderTarget(t); r.render(qs, qc); }, bor = (o, a, b) => { pD.uniforms.t.value = o; pD.uniforms.d.value.set(1 / a.width, 0); dib(pD, b); pD.uniforms.t.value = b.texture; pD.uniforms.d.value.set(0, 1 / a.height); dib(pD, a); };
    r.autoClear = false; pB.uniforms.t.value = this.f; pB.uniforms.d.value.set(1 / this.W, 1 / this.H); pB.uniforms.gen.value = q.gen; dib(pB, this.b); bor(this.b.texture, this.b, this.c); bor(this.b.texture, this.d, this.e);
    const f = pF.uniforms; f.b1.value = this.b.texture; f.b2.value = this.d.texture; f.bl.value = q.bl * k; f.vig.value = q.vig; dib(pF, null);
    // Lo que luce se apuntó en la transparencia del lienzo: se deja otra vez opaco
    const ca = r.getClearAlpha(), gl = r.getContext(); r.getClearColor(_cc); r.setClearColor(0, 1); gl.colorMask(false, false, false, true); r.clear(true, false, false); gl.colorMask(true, true, true, true); r.setClearColor(_cc, ca); r.autoClear = au; r.setViewport(_vp); r.setScissorTest(st);
  }
}

// ---------- Sombra del sol ----------
// Una foto de lo que da sombra (lo que no se mueve) vista desde el sol. Se hace UNA vez y ya no se toca: el sol tiene tres sitios fijos para las sombras (mañana, tarde
// y luna) y, al pasar de uno a otro, se apagan un momento, como si pasara una nube. En la 4.0 se repetía cada pocos segundos y por eso iban a saltos.
const TURNOS = [[0, 218, 120], [218, 604, 470], [604, 748, 676], [748, 893, 820], [893, 900, 120]];
/** En qué tramo del día están las sombras: desde dónde vienen (dir) y cuánto se marcan (k), que es nada en el momento de cambiar. */
export function sombraDe(p, v) { const i = TURNOS.findIndex((t) => p < t[1]), t = TURNOS[i < 0 ? 0 : i], ini = t[0], fin = t[1]; sol(t[2], v); return { i: i === 4 ? 0 : i, k: marca(p) * (ini && ini < 893 ? suave(ini, ini + 7, p) : 1) * (fin < 893 && fin > 0 ? 1 - suave(fin - 7, fin, p) : 1) }; }
const NEGRO = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 2.5, polygonOffsetUnits: 6 }), PASO = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
export class SombraSol {
  constructor(r, scene, lado = 1024) { this.r = r; this.s = scene; this.lado = lado; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 160); this.cam.layers.set(3); this.dir = V3(0, 1, 0); this.foco = V3(0, 0, 0); this.rad = 24; this.i = -1; this.mat = new THREE.Matrix4(); const t = new THREE.DepthTexture(lado, lado, THREE.UnsignedShortType); t.compareFunction = THREE.LessEqualCompare; t.minFilter = t.magFilter = THREE.LinearFilter; this.t = new THREE.WebGLRenderTarget(lado, lado, { depthTexture: t, depthBuffer: true, format: THREE.RedFormat }); this.t.texture.generateMipmaps = false; this.vale = false; }
  haz(dir, foco, rx, ry = rx, prof = 70) {
    const c = this.cam, r = this.r, s = this.s, n = this.lado; for (const o of s.children) if (o.isLight) o.layers.enable(3);   // (con las mismas luces de siempre: si faltaran, three rehacía todos los materiales)
    this.dir.copy(dir); this.foco.copy(foco); this.rad = rx;
    // La foto se cuadra con sus propios puntos: si hay que repetirla en otro sitio (cámaras que avanzan), los bordes caen en el mismo lugar y no se nota
    c.position.copy(dir).multiplyScalar(prof); c.up.set(0, 0, -1); c.lookAt(0, 0, 0); c.updateMatrixWorld(); const q = V3(foco.x, foco.y, foco.z).applyMatrix4(c.matrixWorldInverse), tx = 2 * rx / n, ty = 2 * ry / n, x = Math.round(q.x / tx) * tx, y = Math.round(q.y / ty) * ty;
    c.left = x - rx; c.right = x + rx; c.bottom = y - ry; c.top = y + ry; c.near = -q.z - prof; c.far = -q.z + prof; c.updateProjectionMatrix();
    const o = s.overrideMaterial, b = s.background, f = r.getRenderTarget(), au = r.autoClear, fo = s.fog; s.overrideMaterial = NEGRO; s.background = null; s.fog = null; r.autoClear = false; this.t.scissorTest = false; r.setRenderTarget(this.t); r.clear(); this.t.scissor.set(1, 1, n - 2, n - 2); this.t.scissorTest = true; r.setRenderTarget(this.t); r.render(s, c); r.setRenderTarget(f); s.overrideMaterial = o; s.background = b; s.fog = fo; r.autoClear = au;
    this.mat.copy(PASO).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse); this.vale = true;
  }
  usa(k) { if (!this.vale || k < 0.01) { LZ.uSmK.value = 0; return; } LZ.uSm.value = this.t.depthTexture; LZ.uSmM.value.copy(this.mat); LZ.uSmK.value = k; }
  suelta() { this.t.depthTexture.dispose(); this.t.dispose(); this.vale = false; }
}
/** Da sombra: el decorado que no se mueve. Los animales y lo que se mueve llevan su mancha en el suelo. */
export const daSombra = (o) => { o.layers.enable(3); return o; };
neutro();

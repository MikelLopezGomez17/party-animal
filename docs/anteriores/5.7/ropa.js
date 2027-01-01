// CoCo Party: los dibujos 3D de lo que vende la tienda (ropa, cabeza, cuello, gafas y auras). Los animales están en animales.js.
// La ropa siempre deja ver bien el color de cada jugador (cl): en los minijuegos es lo que dice quién es quién.
import * as THREE from './vendor/three.module.min.js';
import { toon, flat, mesh, G } from './scene.js';
import { choca } from './animales.js';

const PI = Math.PI, TINTA = '#1d1b3a';
const lisa = (c, o) => toon(c, { outline: false, ...o }), lisaDe = (m) => lisa('#' + m.color.getHexString());
const mezcla = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
const osc = (c, k = 0.3) => mezcla(c, '#14122b', k), cla = (c, k = 0.35) => mezcla(c, '#ffffff', k);

// Brillos de cuatro puntas
let ROMBO = null;
function destello(g, l, col = '#ffffff') {
  if (!ROMBO) { const s = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = i * PI / 4, r = i % 2 ? 0.24 : 1; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } ROMBO = new THREE.ShapeGeometry(s); ROMBO.userData.keep = true; }
  for (const [x, y, z, r] of l) g.add(mesh(ROMBO, flat(col), [x, y, z], r));
}

// ---------- Ropa ----------
// El cuerpo es una bola achatada: todo lo cosido encima son gajos de esa misma bola, un poco más grandes
const CC = [0, 0.58, 0], CR = [0.48, 0.52, 0.44];
const bola = (mat, k = 1, th0 = 0, th1 = PI, medio = PI, centro = PI / 2) => mesh(new THREE.SphereGeometry(1, medio >= PI ? 28 : Math.max(6, Math.round(medio * 9)), Math.max(3, Math.round((th1 - th0) * 6)), centro - medio, medio * 2, th0, th1 - th0), mat, CC, CR.map((r) => r * k));
const _z = new THREE.Vector3(0, 0, 1), _n = new THREE.Vector3();
// Pega una pieza sobre el cuerpo: fi 0 = delante, + a su izquierda; th de arriba (0) abajo (π)
function pega(o, fi, th, k = 1.01, gira = 0) {
  const x = Math.sin(fi) * Math.sin(th), y = Math.cos(th), z = Math.cos(fi) * Math.sin(th);
  o.position.set(x * CR[0] * k, CC[1] + y * CR[1] * k, z * CR[2] * k);
  _n.set(x / CR[0], y / CR[1], z / CR[2]).normalize(); o.quaternion.setFromUnitVectors(_z, _n); if (gira) o.rotateZ(gira);
  return o;
}
// Lo mismo, pero siempre derecha, también por la espalda: x va a lo largo de la cintura e y hacia arriba
function cose(o, fi, th, k = 1.01, gira = 0) {
  pega(o, fi, th, k); const N = _n.clone(), T = new THREE.Vector3(Math.cos(fi) * CR[0], 0, -Math.sin(fi) * CR[2]); T.addScaledVector(N, -T.dot(N)).normalize();
  o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(T, N.clone().cross(T), N)); if (gira) o.rotateZ(gira); return o;
}
const cuello0 = (mat, r = 0.3, g = 0.6, y = 0.95, z = -0.12, inc = 0.25) => mesh(G.torus, mat, [0, y, z], [r, r, g], [PI / 2 - inc, 0, 0]);
/** Una tela hecha a medida: f(u, v) da el punto [x, y, z] para u y v de 0 a 1. Mira hacia donde se avanza en u × v. */
function malla(f, nu, nv, mat, uv) {
  const P = [], U = [], I = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { P.push(...f(i / nu, j / nv)); U.push(i / nu, j / nv); if (i < nu && j < nv) { const a = i * (nv + 1) + j, b = a + nv + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return mesh(g, mat);
}
// Lo que va por delante y sigue la forma de la prenda. B: las bolas que la forman, cada una [alto, rx, ry, rz]
const TORSO = (k = 1) => [[CC[1], CR[0] * k, CR[1] * k, CR[2] * k]];
const relieve = (B, x, y) => (B.length > 1 ? Math.max(alto(B, x, y), (alto(B, x, y - 0.035) + alto(B, x, y + 0.035)) / 2) : alto(B, x, y));   // con varios gajos, no se mete del todo en los pliegues
const alto = (B, x, y) => { let z = 0; for (const [cy, rx, ry, rz] of B) { const q = 1 - (x / rx) ** 2 - ((y - cy) / ry) ** 2; if (q > 0) z = Math.max(z, rz * Math.sqrt(q)); } return z; };
// Franja pegada entre las alturas y0 e y1; x0(y) y x1(y), sus bordes. Los bordes se hunden un pelo en la tela, así que nunca se despega.
function franja(mat, B, x0, x1, y0, y1, sal = 0.01, n = 24) {
  return malla((u, v) => { const y = y0 + (y1 - y0) * v, a = typeof x0 === 'function' ? x0(y) : x0, b = typeof x1 === 'function' ? x1(y) : x1, x = a + (b - a) * u, e = u < 0.01 || u > 0.99 ? -0.006 : sal; return [x, y, relieve(B, x, y) + e]; }, 4, n, mat);
}
/** Cremallera de verdad: cinta de tela, dientes y tirador, todo siguiendo las curvas de la prenda. */
function cremallera(g, B, y0, y1, tela, tira = '#ffd23f') {
  g.add(franja(lisa(tela), B, -0.042, 0.042, y0, y1, 0.007, 30)); g.add(franja(lisa('#c3cadb'), B, -0.02, 0.02, y0, y1, 0.013, 30));
  const n = Math.round((y1 - y0) / 0.034), m = lisa('#f6f8fd'); for (let i = 0; i < n; i++) { const y = y0 + (i + 0.5) * (y1 - y0) / n, s = i % 2 ? 1 : -1; g.add(franja(m, B, s > 0 ? -0.004 : -0.021, s > 0 ? 0.021 : 0.004, y - 0.01, y + 0.01, 0.019, 2)); }
  const y = y1 - 0.09, z = relieve(B, 0, y), a = Math.atan2(relieve(B, 0, y - 0.05) - relieve(B, 0, y + 0.05), 0.1), t = new THREE.Group(); t.position.set(0, y, z + 0.02); t.rotation.x = -a;
  t.add(mesh(G.box, toon(tira, { thick: 0.003 }), [0, 0, 0], [0.062, 0.05, 0.03])); t.add(mesh(G.box, toon(tira, { thick: 0.003 }), [0, -0.062, 0.012], [0.034, 0.085, 0.018])); g.add(t);
}
// La manga acaba en un hombro redondo que se funde con el cuerpo
export const manga = (arm, mat, r = 0.112, l = 0.36) => arm.add(mesh(G.sphere, mat, [0, 0, 0], [r * 1.12, r * 1.12, r * 1.12]), mesh(HOMBRO(), mat, [0, 0, 0], [r, l, r]));
let _ho = null; const HOMBRO = () => { if (!_ho) { _ho = new THREE.CylinderGeometry(1.1, 0.98, 1, 16); _ho.translate(0, -0.5, 0); _ho.userData.keep = true; } return _ho; };
const corta = (arm, mat, piel, fr) => { arm.add(mesh(G.cyl, piel, [0, -0.2, 0], [0.085, 0.32, 0.085])); arm.add(mesh(G.sphere, mat, [0, 0, 0], 0.135)); arm.add(mesh(G.cyl, mat, [0, -0.09, 0], [0.135, 0.19, 0.135])); if (fr) arm.add(mesh(G.cyl, fr, [0, -0.175, 0], [0.14, 0.035, 0.14])); };
/** Un coco con carita (o dorado entero) mirando hacia +z. */
function coco(g, x, y, z, r, oro) {
  const a = lisa(oro ? '#ffd23f' : '#8a5328'), b = lisa(oro ? '#ffefa8' : '#ffedcf'), n = flat(oro ? '#a86a08' : '#33180a');
  g.add(mesh(G.sphere, a, [x, y, z], [r, r, r * 0.45])); g.add(mesh(G.sphere, b, [x, y - r * 0.12, z + r * 0.13], [r * 0.76, r * 0.7, r * 0.4]));
  for (const [dx, dy] of [[-0.28, 0.08], [0.28, 0.08], [0, -0.28]]) g.add(mesh(G.sphere, n, [x + dx * r, y + dy * r, z + r * 0.5], [r * 0.13, r * 0.16, r * 0.07]));
}
const dosCocos = (r, oro) => { const g = new THREE.Group(), v = lisa(oro ? '#ffb020' : '#2f9e4f'); coco(g, r * 0.72, -r * 0.1, -r * 0.1, r * 0.82, oro); coco(g, -r * 0.5, 0, 0, r, oro); for (const [x, a] of [[-0.75, 0.9], [-0.4, 0.05], [0, -0.85]]) g.add(mesh(G.cone, v, [x * r, r * 1.12, 0], [r * 0.2, r * 0.75, r * 0.08], [0, 0, a])); return g; };
// Bolitas con pocos triángulos: de estas van muchas y se ven pequeñas
const bolita = (a, b) => { const g = new THREE.SphereGeometry(1, a, b); g.userData.keep = true; return g; };
let PET = null, ANI = null;
const petal = () => PET ||= bolita(8, 4), anillo = () => ANI ||= bolita(12, 6);
function flor(g, petalo, r, p = [0, 0, 0], centro = '#ffd23f') { const f = new THREE.Group(); for (let i = 0; i < 5; i++) { const a = i * 1.2566; f.add(mesh(petal(), petalo, [Math.sin(a) * r * 0.62, Math.cos(a) * r * 0.62, 0], [r * 0.46, r * 0.46, r * 0.2])); } f.add(mesh(petal(), lisa(centro), [0, 0, r * 0.12], r * 0.3)); f.position.set(...p); g.add(f); return f; }

const NUDO = ['pajarita', 'corbata', 'bufanda'];   // con esto puesto, el esmoquin deja su pajarita en casa
// Los faldones del frac nacen de la cintura, caen pegados al cuerpo y dejan en medio una raja a la medida de cada cola
const RAJA = { canguro: 0.235, dragon: 0.235, tiburon: 0.225, zorro: 0.19, mapache: 0.2, perro: 0.165, panda: 0.18, pato: 0.165, gato: 0.12, mono: 0.105, flamenco: 0.175, pinguino: 0.17 };
function faldon(s, raja) {
  const f0 = Math.asin(raja / CR[0]), f1 = f0 + 0.72, t = toon('#23222e', { side: THREE.DoubleSide });
  return malla((u, v) => {
    if (s < 0) u = 1 - u;
    const f = f0 + (f1 - f0) * u, fin = 0.045 + 0.4 * u * u, y = 0.64 + (fin - 0.64) * v, b = Math.sqrt(Math.max(0, 1 - ((y - CC[1]) / CR[1]) ** 2)), k = (y > CC[1] ? b : 1 - (1 - b) * 0.42) * 1.025 + 0.03 * v * v;
    return [s * Math.sin(f) * CR[0] * k, y, -Math.cos(f) * CR[2] * k];
  }, 7, 12, t);
}
// Un siete de camiseta, de dos trozos y con su borde
function siete(c, k) { const g = new THREE.Group(); for (const [m, e, z] of [[lisa(c), 0.022, 0], [lisa('#ffffff'), 0, 0.008]]) { g.add(mesh(G.box, m, [0, 0.105 * k, z * k], [0.2 * k + e * 2, 0.058 * k + e * 2, 0.016])); g.add(mesh(G.box, m, [0.012 * k, -0.03 * k, z * k], [0.06 * k + e * 2, 0.25 * k + e * 1.4, 0.016], [0, 0, -0.42])); } return g; }
let LEN = null; const lentej = () => { if (!LEN) { LEN = new THREE.CircleGeometry(1, 7); LEN.userData.keep = true; } return LEN; };
const ROPA = {
  // Jersey de lana: greca de rombos y zigzag por todo el pecho, y cuello y puños de canalé
  jersey(rig, arms, cl) {
    const P = toon(cl), B = toon('#fff6e6'), b = lisa('#fff6e6'), O = lisa(osc(cl, 0.32)), C = lisa(cl), R = lisa('#ff5d6c'), ca = lisa('#e6d4b6'), N = 14;
    rig.add(bola(P)); rig.add(bola(b, 1.012, 1.02, 1.66));
    for (let i = 0; i < N; i++) {
      const f = i / N * 2 * PI; rig.add(cose(mesh(G.box, C, [0, 0, 0], [0.098, 0.098, 0.014]), f, 1.34, 1.02, PI / 4)); rig.add(cose(mesh(G.box, R, [0, 0, 0], [0.043, 0.043, 0.014]), f, 1.34, 1.036, PI / 4));
      for (const [t, s] of [[1.11, 1], [1.575, -1]]) for (const k of [-1, 1]) rig.add(cose(mesh(G.box, O, [0, 0, 0], [0.128, 0.026, 0.014]), f + k * 0.112, t, 1.018, -k * s * 0.55));
    }
    rig.add(bola(B, 1.014, 2.24, 2.64)); for (let i = 0; i < 22; i++) rig.add(cose(mesh(G.box, ca, [0, 0, 0], [0.014, 0.15, 0.012]), i / 22 * 2 * PI, 2.42, 1.018));
    rig.add(cuello0(B, 0.285, 1.5, 0.975, -0.05, 0.14)); for (let i = 0; i < 7; i++) rig.add(cose(mesh(G.sphere, i % 2 ? b : lisa(cla(cl, 0.6)), [0, 0, 0], [0.018, 0.018, 0.01]), (i - 3) * 0.3, 0.86, 1.014));
    for (const a of arms) { manga(a, P, 0.118); a.add(mesh(G.cyl, b, [0, -0.15, 0], [0.13, 0.085, 0.13])); for (let i = 0; i < 6; i++) { const f = i / 6 * 2 * PI; a.add(mesh(G.box, C, [Math.sin(f) * 0.13, -0.15, Math.cos(f) * 0.13], [0.05, 0.05, 0.012], [0, f, PI / 4])); } a.add(mesh(G.cyl, B, [0, -0.31, 0], [0.126, 0.075, 0.126])); }
  },
  // Chaqueta de lentejuelas: cientos de brillos de cuatro tonos de su color, solapas de raso y vivo de oro
  lentejuelas(rig, arms, cl) {
    const n = toon('#262433'), P = toon(cl), S = [cla(cl, 0.2), osc(cl, 0.17), cl, cla(cl, 0.42), osc(cl, 0.08), cla(cl, 0.3), cla(cl, 0.8)].map((c) => lisa(c)), o = lisa('#ffd76a'), T = TORSO(1.03);
    rig.add(bola(P)); rig.add(bola(n, 1.014, 0, 2.6, 0.3)); for (const s of [-1, 1]) rig.add(bola(o, 1.022, 0.55, 2.6, 0.022, PI / 2 + s * 0.31));
    for (let i = 0, k = 0; i < 330; i++) { const y = 1 - (i + 0.5) / 330 * 2, th = Math.acos(y), fi = Math.atan2(Math.sin(i * 2.39996), Math.cos(i * 2.39996)); if (th < 0.6 || th > 2.7 || Math.abs(fi) < 0.37) continue; const q = cose(mesh(lentej(), S[(k++ * 5) % 13 % 7], [0, 0, 0], 0.047), fi, th, 1.018, i); q.rotateX(0.2 + 0.16 * Math.sin(i * 5)); rig.add(q); }
    for (const s of [-1, 1]) rig.add(franja(n, T, (y) => s * (0.12 + (y - 0.6) * 0.12), (y) => s * (0.12 + (y - 0.6) * 0.12 + 0.135 * Math.sin(Math.min(1, (y - 0.6) / 0.24) * PI / 2)), 0.6, 0.97, 0.014, 14));
    rig.add(cuello0(n, 0.29, 0.9, 0.96, -0.08)); for (const t of [1.42, 1.72, 2.02]) rig.add(pega(mesh(G.sphere, o, [0, 0, 0], [0.024, 0.024, 0.014]), 0, t, 1.03));
    for (const [f, t, r] of [[0.72, 1.25, 0.1], [-0.72, 1.7, 0.09], [0.95, 2.05, 0.06], [-0.85, 1.05, 0.06], [1.45, 1.6, 0.075], [-1.4, 1.35, 0.07], [2.5, 1.3, 0.1], [-2.5, 1.7, 0.09], [3.1, 1.6, 0.07]]) { const d = new THREE.Group(); destello(d, [[0, 0, 0.03, r]]); rig.add(cose(d, f, t, 1.03)); }
    for (const a of arms) { manga(a, P, 0.12); for (let j = 0; j < 3; j++) for (let i = 0; i < 8; i++) { const f = (i + j / 2) / 8 * 2 * PI, y = -0.03 - j * 0.085; a.add(mesh(lentej(), S[(i * 3 + j * 2) % 7], [Math.sin(f) * 0.138, y, Math.cos(f) * 0.138], 0.05, [0, f, i])); } a.add(mesh(G.cyl, n, [0, -0.31, 0], [0.128, 0.055, 0.128])); a.add(mesh(G.cyl, o, [0, -0.275, 0], [0.13, 0.016, 0.13])); }
  },
  // Camiseta del equipo: manga corta, costados blancos, el siete delante y detrás y pantalón corto
  equipo(rig, arms, cl, piel) {
    const P = toon(cl), B = toon('#ffffff'), b = lisa('#ffffff'), o = osc(cl, 0.45);
    rig.add(bola(P)); for (const c of [0, PI]) rig.add(bola(b, 1.012, 0.5, 2.2, 0.17, c)); rig.add(bola(B, 1.018, 2.13, PI)); rig.add(bola(lisa(o), 1.024, 2.09, 2.17));
    for (const c of [0, PI]) rig.add(bola(lisa(cl), 1.026, 2.17, 2.75, 0.07, c));
    rig.add(cuello0(B, 0.285, 0.5)); rig.add(cose(siete(o, 0.86), 0, 1.42, 1.03)); rig.add(cose(siete(o, 1.3), PI, 1.32, 1.045)); rig.add(cose(mesh(ESTR(), lisa('#ffd23f'), [0, 0, 0], 0.052), 0.6, 0.98, 1.02));
    for (const a of arms) corta(a, P, piel, b);
  },
  rayas(rig, arms, cl, piel) {
    const b = toon('#fbfaf2'), P = lisa(cl);
    rig.add(bola(b)); for (const t of [0.72, 1.16, 1.6, 2.04]) rig.add(bola(P, 1.012, t, t + 0.21));
    rig.add(cuello0(toon(cl), 0.29, 0.5));
    for (const a of arms) { corta(a, b, piel, P); a.add(mesh(G.cyl, P, [0, -0.09, 0], [0.139, 0.045, 0.139])); }
  },
  hawaiana(rig, arms, cl, piel) {
    const P = toon(cl), bl = lisa('#ffffff'), am = lisa('#fff0a8'), ho = lisa(osc(cl, 0.38));
    rig.add(bola(P)); const w = (y) => Math.max(0, (y - 0.7) * 0.62), T = TORSO(), bo = lisa(cla(cl, 0.45));   // cuello abierto en pico, con un vivo cosido a la tela
    rig.add(franja(lisaDe(piel), T, (y) => -w(y), w, 0.7, 1.05, 0.008)); for (const s of [-1, 1]) rig.add(franja(bo, T, (y) => s * w(y) - 0.018, (y) => s * w(y) + 0.018, 0.69, 1.05, 0.016)); rig.add(franja(bo, T, -0.014, 0.014, 0.1, 0.7, 0.012));
    const F = [[0.75, 1.35, 0.13], [-0.78, 1.02, 0.115], [-0.55, 1.85, 0.13], [0.5, 2.15, 0.1], [1.75, 1.05, 0.12], [1.6, 1.8, 0.13], [-1.7, 1.45, 0.14], [2.75, 1.4, 0.14], [-2.7, 0.95, 0.12], [-2.4, 1.95, 0.12], [3.1, 2.1, 0.11]];
    F.forEach(([fi, th, r], i) => { const g = new THREE.Group(); g.add(mesh(petal(), ho, [r * 0.85, -r * 0.5, -0.01], [r * 0.75, r * 0.26, 0.012], [0, 0, -0.5])); flor(g, i % 2 ? am : bl, r, [0, 0, 0], i % 2 ? '#ff6a3d' : '#ffd23f'); rig.add(pega(g, fi, th, 1.005, i)); });
    for (const t of [1.42, 1.72, 2.02]) rig.add(pega(mesh(G.sphere, bl, [0, 0, 0], [0.028, 0.028, 0.014]), 0, t, 1.03));
    arms.forEach((a, i) => { corta(a, P, piel); flor(a, bl, 0.085, [i ? 0.13 : -0.13, -0.09, 0.04]).rotation.y = i ? PI / 2 : -PI / 2; });
  },
  chandal(rig, arms, cl) {
    const P = toon(cl), bl = toon('#ffffff'), am = lisa('#ffd23f');
    rig.add(bola(P)); rig.add(bola(lisa('#ffffff'), 1.012, 0, 0.98)); rig.add(bola(am, 1.018, 0.95, 1.06));
    rig.add(cuello0(P, 0.27, 1.25, 0.99, -0.02, 0.12)); rig.add(bola(lisa(osc(cl, 0.25)), 1.012, 2.25, 2.5)); cremallera(rig, TORSO(1.018), 0.17, 0.95, osc(cl, 0.35));
    for (const a of arms) { manga(a, P); a.add(mesh(G.sphere, bl, [0, -0.02, 0], [0.13, 0.13, 0.13])); a.add(mesh(G.cyl, am, [0, -0.13, 0], [0.125, 0.03, 0.125])); a.add(mesh(G.cyl, lisa(osc(cl, 0.25)), [0, -0.31, 0], [0.118, 0.055, 0.118])); }
  },
  sudacoco(rig, arms, cl) {
    const P = toon(cl), O = toon(osc(cl, 0.2)), bl = lisa('#ffffff');
    rig.add(bola(P)); rig.add(mesh(G.sphere, P, [0, 0.95, -0.26], [0.34, 0.17, 0.26], [0.35, 0, 0])); rig.add(cuello0(O, 0.31, 0.9));
    const c = dosCocos(0.125); rig.add(pega(c, 0, 1.3, 1.02)); rig.add(bola(lisa(osc(cl, 0.2)), 1.018, 1.95, 2.35, 0.62));
    for (const s of [-1, 1]) { rig.add(mesh(G.cyl, bl, [s * 0.1, 0.86, 0.385], [0.013, 0.17, 0.013], [0.35, 0, s * 0.1])); rig.add(mesh(G.sphere, bl, [s * 0.108, 0.775, 0.425], 0.022)); }
    for (const a of arms) { manga(a, P); a.add(mesh(G.cyl, O, [0, -0.3, 0], [0.122, 0.07, 0.122])); }
  },
  chubasquero(rig, arms, cl) {
    const P = toon(cl), C = toon(cla(cl, 0.4)), pl = lisa('#eef1f6');
    rig.add(bola(P)); rig.add(mesh(new THREE.CylinderGeometry(0.44, 0.58, 0.42, 26, 1, true), toon(cl, { side: THREE.DoubleSide }), [0, 0.42, 0], [1, 1, 0.93]));
    rig.add(mesh(new THREE.TorusGeometry(0.58, 0.022, 6, 30), pl, [0, 0.24, 0], [1, 0.93, 1], [PI / 2, 0, 0]));
    rig.add(mesh(G.sphere, P, [0, 0.96, -0.27], [0.36, 0.2, 0.28], [0.35, 0, 0])); rig.add(cuello0(C, 0.31, 1.0, 0.96));
    for (const y of [0.78, 0.6, 0.42]) { rig.add(mesh(G.cyl, lisa('#8a5328'), [0, y, y > 0.7 ? 0.425 : 0.47], [0.028, 0.15, 0.028], [0, 0, PI / 2])); }
    for (const s of [-1, 1]) rig.add(mesh(G.box, C, [s * 0.26, 0.42, 0.435], [0.18, 0.05, 0.05], [0, s * 0.45, 0]));
    for (const a of arms) { manga(a, P, 0.125); a.add(mesh(G.cyl, pl, [0, -0.25, 0], [0.135, 0.04, 0.135])); }
  },
  vaquera(rig, arms, cl) {
    const d = toon('#4f7fc0'), D = toon('#3a629b'), hi = lisa('#ffc861'), P = lisa(cl);
    rig.add(bola(d)); rig.add(bola(P, 1.014, 0, 2.6, 0.42)); rig.add(cuello0(toon(cl), 0.26, 0.5, 0.96, -0.08));
    for (const s of [-1, 1]) {
      rig.add(bola(hi, 1.02, 0.5, 2.5, 0.02, PI / 2 + s * 0.44)); rig.add(pega(mesh(G.box, lisa('#3a629b'), [0, 0, 0], [0.15, 0.13, 0.02]), s * 0.85, 1.32, 1.01)); rig.add(pega(mesh(G.box, hi, [0, 0, 0], [0.15, 0.014, 0.026]), s * 0.85, 1.24, 1.012));
      for (const t of [1.2, 1.6, 2.0]) rig.add(pega(mesh(G.sphere, hi, [0, 0, 0], [0.024, 0.024, 0.014]), s * 0.53, t, 1.015));
    }
    rig.add(bola(D, 1.016, 2.2, 2.5, PI - 0.45, -PI / 2)); rig.add(bola(hi, 1.012, 0.98, 1.005, PI - 0.5, -PI / 2));   // pretina y costura del canesú
    for (const a of arms) { manga(a, d, 0.118); a.add(mesh(G.cyl, D, [0, -0.29, 0], [0.13, 0.075, 0.13])); a.add(mesh(G.cyl, lisa(cl), [0, -0.335, 0], [0.12, 0.03, 0.12])); }
  },
  plumas(rig, arms, cl) {
    const P = toon(cl), C = toon(cla(cl, 0.22));
    const F = [[0.86, 0.38, 0.13], [0.7, 0.49, 0.13], [0.53, 0.535, 0.135], [0.35, 0.5, 0.135], [0.2, 0.38, 0.11]]; for (const [y, r, h] of F) rig.add(mesh(G.sphere, y === 0.53 || y === 0.2 ? C : P, [0, y, 0], [r, h, r * 0.93]));
    rig.add(cuello0(P, 0.29, 1.7, 1.01, -0.01, 0.1)); cremallera(rig, F.map(([y, r, h]) => [y, r, h, r * 0.93]), 0.14, 0.95, osc(cl, 0.3));   // sube y baja por cada gajo
    for (const a of arms) { for (let i = 0; i < 3; i++) a.add(mesh(G.sphere, i === 1 ? C : P, [0, -0.04 - i * 0.115, 0], [0.155 - i * 0.008, 0.085, 0.155 - i * 0.008])); a.add(mesh(G.cyl, toon(osc(cl)), [0, -0.31, 0], [0.105, 0.04, 0.105])); }
  },
  cuero(rig, arms, cl) {
    const k = toon('#2c2b36'), K = toon('#3f3e4d'), pl = lisa('#dfe4ee'), P = lisa(cl);
    rig.add(bola(k)); rig.add(bola(P, 1.014, 0, 2.55, 0.36)); rig.add(cuello0(toon(cl), 0.26, 0.5, 0.96, -0.08));
    for (const s of [-1, 1]) { rig.add(bola(pl, 1.022, 0.55, 2.5, 0.022, PI / 2 + s * 0.38)); rig.add(pega(mesh(G.box, pl, [0, 0, 0], [0.15, 0.018, 0.02]), s * 0.9, 1.75, 1.012, s * 0.5)); }
    rig.add(bola(P, 1.02, 2.15, 2.4, PI - 0.4, -PI / 2)); rig.add(pega(mesh(G.box, pl, [0, 0, 0], [0.09, 0.075, 0.03]), 0.5, 2.28, 1.02));
    for (const a of arms) { manga(a, k, 0.12); a.add(mesh(G.cyl, P, [0, -0.145, 0], [0.134, 0.055, 0.134])); a.add(mesh(G.cyl, K, [0, -0.31, 0], [0.126, 0.05, 0.126])); a.add(mesh(G.sphere, K, [0, 0, 0], [0.14, 0.1, 0.14])); }
  },
  esmoquin(rig, arms, cl, piel, an, n0) {
    const n = toon('#23222e'), bl = lisa('#ffffff'), P = lisa(cl), Pt = toon(cl);
    rig.add(bola(n)); rig.add(bola(bl, 1.012, 0, 2.0, 0.36)); rig.add(bola(P, 1.022, 1.72, 2.12, 1.9));   // fajín, solo por delante: la espalda es del frac
    for (const s of [-1, 1]) { rig.add(bola(P, 1.026, 0.35, 1.72, 0.12, PI / 2 + s * 0.42)); rig.add(faldon(s, RAJA[an] ?? 0.13)); }
    rig.add(cuello0(toon('#ffffff'), 0.25, 0.8, 0.98, -0.03, 0.12));
    for (const t of [1.12, 1.4, 1.66]) rig.add(pega(mesh(G.sphere, lisa('#23222e'), [0, 0, 0], [0.024, 0.024, 0.012]), 0, t, 1.022));
    if (!NUDO.includes(n0)) { rig.add(mesh(G.cone, Pt, [-0.085, 0.9, 0.37], [0.075, 0.14, 0.05], [0, 0, -PI / 2])); rig.add(mesh(G.cone, Pt, [0.085, 0.9, 0.37], [0.075, 0.14, 0.05], [0, 0, PI / 2])); rig.add(mesh(G.sphere, toon(osc(cl)), [0, 0.9, 0.385], 0.04)); }
    const fl = new THREE.Group(); flor(fl, bl, 0.075); rig.add(pega(fl, 0.78, 1.12, 1.03));
    for (const a of arms) { manga(a, n, 0.115); a.add(mesh(G.cyl, bl, [0, -0.33, 0], [0.121, 0.055, 0.121])); a.add(mesh(G.sphere, lisa('#ffd23f'), [0, -0.325, 0.118], 0.022)); }
  },
  // Las botas son el pie entero: el animal no lleva otro debajo (DESCALZO), así que no asoma nada
  astro(rig, arms, cl) {
    const b = toon('#f4f6fb'), g = toon('#b9c2d6'), P = lisa(cl), Pt = toon(cl);
    rig.add(bola(b, 1.05)); rig.add(bola(P, 1.066, 1.72, 1.98)); rig.add(mesh(new THREE.TorusGeometry(0.36, 0.075, 10, 28), g, [0, 0.98, 0], [1, 0.95, 1], [PI / 2 - 0.06, 0, 0])); rig.add(mesh(new THREE.TorusGeometry(0.36, 0.035, 8, 28), P, [0, 1.055, 0], [1, 0.95, 1], [PI / 2 - 0.06, 0, 0]));
    const t = new THREE.Group(); t.add(mesh(G.box, toon('#dfe4ef'), [0, 0, 0], [0.34, 0.22, 0.07])); t.add(mesh(G.box, flat('#17344a'), [-0.07, 0.03, 0.04], [0.14, 0.09, 0.012]));
    t.add(mesh(G.box, flat('#5ff0c0'), [-0.09, 0.035, 0.05], [0.07, 0.018, 0.01])); t.add(mesh(G.box, flat('#5ff0c0'), [-0.075, 0.008, 0.05], [0.1, 0.012, 0.01]));
    for (const [x, y, c] of [[0.06, 0.05, '#ff3d7f'], [0.12, 0.05, '#ffd23f'], [0.06, -0.01, '#3f8cff'], [0.12, -0.01, '#2fcf76']]) t.add(mesh(G.sphere, flat(c), [x, y, 0.04], [0.023, 0.023, 0.014]));
    t.add(mesh(G.box, P, [0, -0.075, 0.037], [0.28, 0.03, 0.012])); rig.add(pega(t, 0, 1.38, 1.07));
    // Dos cohetes a los lados: por el medio cabe cualquier cola
    rig.add(mesh(G.box, g, [0, 0.62, -0.45], [0.42, 0.07, 0.06]));
    for (const s of [-1, 1]) { rig.add(mesh(G.cyl, b, [s * 0.29, 0.62, -0.45], [0.115, 0.36, 0.115])); rig.add(mesh(G.half, Pt, [s * 0.29, 0.8, -0.45], [0.115, 0.13, 0.115])); rig.add(mesh(G.cyl, P, [s * 0.29, 0.52, -0.45], [0.12, 0.05, 0.12])); rig.add(mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.1, 14), g, [s * 0.29, 0.39, -0.45])); rig.add(mesh(G.cyl, flat('#ff9a3d'), [s * 0.29, 0.335, -0.45], [0.075, 0.02, 0.075])); bota(rig, s, b, g, P); }
    for (const a of arms) { manga(a, b, 0.14, 0.32); a.add(mesh(G.sphere, b, [0, 0, 0], 0.16)); a.add(mesh(G.cyl, P, [0, -0.15, 0], [0.155, 0.05, 0.155])); a.add(mesh(G.cyl, g, [0, -0.29, 0], [0.145, 0.045, 0.145])); a.add(mesh(G.sphere, toon('#e4e8f2'), [0, -0.37, 0], 0.125)); }
  },
};
function bota(g, s, b, gr, P) {
  const x = s * 0.195; g.add(mesh(new THREE.CylinderGeometry(0.135, 0.15, 0.17, 18), b, [x, 0.2, 0.02])); g.add(mesh(G.sphere, b, [x, 0.12, 0.09], [0.168, 0.115, 0.235])); g.add(mesh(G.cyl, P, [x, 0.245, 0.02], [0.15, 0.045, 0.15]));
  g.add(mesh(G.sphere, gr, [x, 0.085, 0.21], [0.142, 0.085, 0.14])); g.add(mesh(G.cyl, gr, [x, 0.03, 0.09], [0.176, 0.06, 0.25])); g.add(mesh(G.cyl, P, [x, 0.062, 0.09], [0.179, 0.014, 0.253]));
}
/** Prendas que ya traen los pies puestos. */
export const DESCALZO = ['astro'];
let _es = null;
function ESTR() { if (!_es) { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * PI / 5, r = i % 2 ? 0.45 : 1; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } _es = new THREE.ShapeGeometry(s); _es.userData.keep = true; } return _es; }
/** Viste el cuerpo. Devuelve false si esa ropa no existe (y entonces lleva la sudadera de siempre). */
export function viste(ro, rig, arms, cl, piel, an, n) { const f = Object.hasOwn(ROPA, ro || '') && ROPA[ro]; if (!f) return false; f(rig, arms, cl, piel, an, n); return true; }
/** De qué color va el ribete del agujero de la cola en cada prenda. */
export const ribete = (ro, cl) => ({ rayas: '#ffffff', vaquera: '#ffc861', cuero: '#dfe4ee', esmoquin: '#4a4860', astro: '#b9c2d6', chandal: '#ffd23f' })[ro] || cla(cl, 0.45);

// ---------- Cabeza ----------
// Un grupo dentro del gorro, pero en las medidas de la cabeza: deshace el ajuste que le hace encaja (animales.js)
function encabeza(g, a) { const y0 = a.top - 0.14, [, cy, cz, rx, ry, rz] = a.cr, f = Math.sqrt(Math.max(0.1, 1 - ((y0 - cy) / ry) ** 2)), kx = Math.min(1.2, (rx * f + 0.035) / 0.47), kz = Math.min(1.2, (rz * f + 0.04) / 0.47), ky = (kx + kz) / 2, q = new THREE.Group(); q.scale.set(1 / kx, 1 / ky, 1 / kz); q.position.set(0, -y0 * (1 - ky) / ky, -cz / kz); g.add(q); return q; }
// Dónde está la piel de la cabeza a una altura, mirando hacia fi (0 = delante), con «sal» de separación
const craneo = (a) => { const [, cy, cz, rx, ry, rz] = a.cr; return (fi, y, sal) => { const R = Math.sqrt(Math.max(0.05, 1 - ((y - cy) / ry) ** 2)); return [Math.sin(fi) * (rx * R + sal), y, cz + Math.cos(fi) * (rz * R + sal)]; }; };
// Una pluma larga que nace en el origen y sube
function pluma(g, c, L, ojo = '#ffffff') { const e = L / 0.8; g.add(mesh(G.sphere, toon(c), [0, L * 0.55, 0], [0.105 * e, L * 0.47, 0.03])); g.add(mesh(G.sphere, lisa(cla(c, 0.45)), [0, L * 0.5, 0.011], [0.055 * e, L * 0.37, 0.026])); g.add(mesh(G.sphere, lisa(ojo), [0, L * 0.84, 0.014], [0.05 * e, 0.075 * e, 0.024])); g.add(mesh(G.cyl, lisa('#fff6e6'), [0, L * 0.4, 0.034], [0.008, L * 0.78, 0.008])); }
let _e3 = null; const ESTR3 = () => { if (!_e3) { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * PI / 5, r = i % 2 ? 0.5 : 1; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } _e3 = new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.16, bevelSize: 0.12, bevelSegments: 2, curveSegments: 1 }).translate(0, 0, -0.15); const n = _e3.attributes.position.count; if (!_e3.index) _e3.setIndex([...Array(n).keys()]); _e3.userData.keep = true; } return _e3; };
const GORROS = {
  // Gorro de lana con greca, orejeras, dos trenzas y un pompón bien gordo
  orejeras(g, y, a) {
    const t = toon('#1fa39b'), B = toon('#fff6e6'), b = lisa('#fff6e6'), R = lisa('#ff5d6c');
    g.add(mesh(G.half, t, [0, y - 0.17, 0], [0.505, 0.47, 0.505])); g.add(mesh(new THREE.CylinderGeometry(0.518, 0.535, 0.13, 28), B, [0, y - 0.13, 0]));
    const cap = (m, t0, t1, k) => g.add(mesh(new THREE.SphereGeometry(1, 28, 3, 0, 2 * PI, t0, t1 - t0), m, [0, y - 0.17, 0], [0.505 * k, 0.47 * k, 0.505 * k])); cap(R, 0.62, 0.74, 1.012); cap(b, 0.44, 0.5, 1.012);
    for (let i = 0; i < 12; i++) for (const k of [-1, 1]) { const w = (i + k * 0.25) / 12 * 2 * PI, h = 0.95; g.add(mesh(G.box, b, [Math.sin(w) * 0.51 * Math.sin(h), y - 0.17 + 0.474 * Math.cos(h), Math.cos(w) * 0.51 * Math.sin(h)], [0.135, 0.032, 0.02], [-0.6, w, -k * 0.62])); }
    g.add(mesh(G.sphere, B, [0, y + 0.37, 0], 0.12)); for (let i = 0; i < 18; i++) { const v = 1 - (i + 0.5) / 18 * 1.8, r = Math.sqrt(1 - v * v), w = i * 2.4; g.add(mesh(petal(), i % 5 ? B : toon('#ffe1c4'), [Math.cos(w) * r * 0.1, y + 0.37 + v * 0.1, Math.sin(w) * r * 0.1], 0.062)); }
    const q = encabeza(g, a), P = craneo(a), y0 = a.top - 0.17, w = (v) => 0.5 * Math.sqrt(Math.max(0, 1 - Math.max(0, (v - 0.35) / 0.65) ** 2)), al = (v) => y0 - 0.37 * v;
    for (const s of [-1, 1]) {
      q.add(malla((u, v) => P(s * PI / 2 + (u - 0.5) * 2 * w(v), al(v), 0.035 + 0.02 * Math.sin(u * PI)), 8, 9, toon('#1fa39b', DOS)));
      const bo = []; for (let i = 0; i <= 10; i++) { const v = i / 10; bo.push(P(s * PI / 2 - w(v), al(v), 0.04)); } for (let i = 9; i >= 0; i--) { const v = i / 10; bo.push(P(s * PI / 2 + w(v), al(v), 0.04)); }
      q.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bo.map((p) => V3(...p))), 36, 0.027, 6), B)); q.add(mesh(G.box, R, P(s * PI / 2, y0 - 0.17, 0.062), [0.075, 0.075, 0.02], [0, s * PI / 2, PI / 4]));
      const [x, , z] = P(s * PI / 2, y0 - 0.37, 0.05), X = Math.max(Math.abs(x), a.cr[3] * 0.9 + 0.05); for (let i = 0; i < 5; i++) q.add(mesh(G.sphere, i % 2 ? toon('#ff5d6c') : B, [s * X, y0 - 0.41 - i * 0.05, z], [0.036, 0.034, 0.036])); q.add(mesh(G.cone, t, [s * X, y0 - 0.71, z], [0.05, 0.11, 0.05]));
    }
  },
  // Corona de plumas de carnaval: diadema de oro con piedras y un abanico de plumas por detrás
  plumaje(g, y) {
    const o = toon('#ffcf33'), C = ['#ff3d8f', '#ff8a2b', '#ffd23f', '#2fd6a6', '#3f9bff', '#a45cff'];
    for (const [n, L, z, ab, k] of [[9, 0.86, -0.2, 1.3, 0], [8, 0.56, -0.08, 1.12, 3]]) for (let i = 0; i < n; i++) { const u = i / (n - 1) * 2 - 1, w = u * ab, p = new THREE.Group(); p.position.set(Math.sin(w) * 0.27, y - 0.08 + 0.05 * (1 - u * u), z - 0.05 * Math.abs(u)); p.rotation.set(-0.16, 0, -w); pluma(p, C[(i + k) % 6], L * (1 - 0.26 * u * u), i % 2 ? '#ffffff' : '#ffe27a'); g.add(p); }
    g.add(mesh(new THREE.CylinderGeometry(0.485, 0.478, 0.12, 30, 1, true), toon('#ffcf33', DOS), [0, y - 0.1, 0])); for (const d of [-0.16, -0.04]) g.add(mesh(new THREE.TorusGeometry(0.486, 0.022, 6, 30), toon('#f0a81e'), [0, y + d, 0], 1, [PI / 2, 0, 0]));
    g.add(mesh(G.cone, o, [0, y + 0.045, 0.455], [0.17, 0.27, 0.05], [-0.16, 0, 0])); g.add(mesh(G.sphere, lisa('#ff2f7d'), [0, y - 0.045, 0.505], [0.068, 0.085, 0.04])); g.add(mesh(G.sphere, flat('#ffffff'), [-0.024, y - 0.012, 0.541], [0.018, 0.024, 0.008])); g.add(mesh(G.sphere, lisa('#2fd6e8'), [0, y + 0.105, 0.462], [0.032, 0.036, 0.03]));
    for (const s of [-1, 1]) [[0.4, '#2fd6a6'], [0.75, '#a45cff'], [1.1, '#3f9bff'], [1.5, '#ff8a2b']].forEach(([f, c]) => g.add(mesh(G.sphere, lisa(c), [s * Math.sin(f) * 0.49, y - 0.1, Math.cos(f) * 0.49], [0.036, 0.042, 0.036])));
  },
  // Cinta de rizo para el sudor, con sus dos rayas
  cintapelo(g, y, a) {
    const q = encabeza(g, a), P = craneo(a), yb = a.top - 0.205, banda = (m, y0, h, sal, gordo) => q.add(malla((u, v) => P(u * 2 * PI, y0 + h * (v - 0.5), sal + gordo * Math.sqrt(Math.max(0, 1 - (2 * v - 1) ** 2))), 44, 6, m));
    banda(toon('#ffffff', DOS), yb, 0.17, 0.004, 0.036); banda(lisa('#ff3d7f', DOS), yb + 0.03, 0.032, 0.036, 0.004); banda(lisa('#3f8cff', DOS), yb - 0.03, 0.032, 0.036, 0.004);
  },
  // Diadema con dos muelles que acaban en estrella
  antenas(g, y, a) {
    const n = toon('#2b2d42'), R = a.r + 0.025; g.add(mesh(new THREE.TorusGeometry(1, 0.05, 7, 30, PI), n, [0, y - 0.5, -0.03], [R, 0.585, 0.9]));
    for (const s of [-1, 1]) {
      const p = []; for (let i = 0; i <= 50; i++) { const t = i / 50, w = t * 2 * PI * 6; p.push(V3(s * (0.19 + 0.15 * t) + Math.cos(w) * 0.044, y + 0.045 + 0.34 * t, -0.03 + Math.sin(w) * 0.044)); }
      g.add(mesh(G.cyl, n, [s * 0.19, y + 0.05, -0.03], [0.062, 0.05, 0.062])); g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 110, 0.014, 5), toon('#cfd6e6', { thick: 0.003 })));
      const e = new THREE.Group(); e.position.set(s * 0.355, y + 0.5, -0.03); e.rotation.z = -s * 0.24; e.add(mesh(ESTR3(), toon(s > 0 ? '#ffd93b' : '#ff6fc4'), [0, 0, 0], 0.125)); destello(e, [[s * 0.07, 0.09, 0.09, 0.062]]); g.add(e);
    }
  },
  pescador(g, y) {
    const t = toon('#d9b26a', { side: THREE.DoubleSide }), T = toon('#c0954c');
    g.add(mesh(new THREE.CylinderGeometry(0.33, 0.45, 0.34, 26), toon('#d9b26a'), [0, y + 0.06, -0.02])); g.add(mesh(new THREE.CylinderGeometry(0.45, 0.7, 0.17, 30, 1, true), t, [0, y - 0.17, -0.02]));
    g.add(mesh(new THREE.CylinderGeometry(0.435, 0.46, 0.08, 26), T, [0, y - 0.075, -0.02]));
    const a = new THREE.Group(); a.position.set(0.24, y - 0.04, 0.4); a.rotation.y = 0.5; a.add(mesh(G.sphere, lisa('#ff6a3d'), [0, 0, 0], [0.075, 0.045, 0.03])); a.add(mesh(G.cone, lisa('#ff6a3d'), [0.085, 0, 0], [0.04, 0.06, 0.02], [0, 0, PI / 2])); a.add(mesh(G.sphere, flat('#ffffff'), [-0.035, 0.01, 0.028], 0.013)); g.add(a);   // un pececito
  },
  vaquero(g, y) {
    const m = toon('#9a5f34'), M = toon('#6f4021');
    g.add(mesh(new THREE.CylinderGeometry(0.31, 0.42, 0.36, 24), m, [0, y + 0.08, -0.02], [1, 1, 0.92])); g.add(mesh(G.sphere, m, [-0.11, y + 0.25, -0.02], [0.17, 0.1, 0.28])); g.add(mesh(G.sphere, m, [0.11, y + 0.25, -0.02], [0.17, 0.1, 0.28]));
    g.add(mesh(new THREE.CylinderGeometry(0.4, 0.435, 0.08, 24), M, [0, y - 0.03, -0.02], [1, 1, 0.93])); g.add(mesh(G.sphere, m, [0, y - 0.1, 0], [0.7, 0.035, 0.56]));
    for (const s of [-1, 1]) g.add(mesh(G.sphere, m, [s * 0.62, y - 0.03, 0], [0.15, 0.045, 0.4], [0, 0, s * 0.9]));
    g.add(mesh(ESTR(), lisa('#ffd23f'), [0, y - 0.02, 0.385], 0.085, [-0.2, 0, 0]));
  },
  corflor(g, y, a0) {
    const C = ['#ff6fa5', '#ffffff', '#ffb020', '#c79bff', '#ff6a3d', '#7fd6ff'];
    g.add(mesh(new THREE.TorusGeometry(0.44, 0.04, 7, 28), toon('#3f9a45'), [0, y - 0.07, 0], [1, 1, 1], [PI / 2 + 0.12, 0, 0]));
    for (let i = 0; i < 11; i++) { const a = i / 11 * 2 * PI; if (choca(a0, new THREE.Vector3(Math.sin(a) * 0.46, y - 0.05, Math.cos(a) * 0.46), 0.07)) continue; const f = flor(g, toon(C[i % 6]), i % 2 ? 0.12 : 0.145, [Math.sin(a) * 0.46, y - 0.05 - Math.cos(a) * 0.05, Math.cos(a) * 0.46], i % 6 === 2 ? '#fff3c4' : '#ffd23f'); f.rotation.set(-0.45, a, 0, 'YXZ'); }
    for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * 2 * PI; if (!choca(a0, new THREE.Vector3(Math.sin(a) * 0.47, y, Math.cos(a) * 0.47), 0.07)) g.add(mesh(petal(), toon('#58b85c'), [Math.sin(a) * 0.47, y - 0.02, Math.cos(a) * 0.47], [0.05, 0.11, 0.03], [0, a, 0.7])); }
  },
  mediococo(g, y) {
    g.add(mesh(G.half, toon('#8a5328'), [0, y - 0.16, 0], [0.53, 0.44, 0.53])); g.add(mesh(new THREE.TorusGeometry(0.515, 0.045, 8, 30), toon('#fff3dc'), [0, y - 0.155, 0], [1, 1, 1], [PI / 2, 0, 0]));
    for (let i = 0; i < 12; i++) { const a = i * 2.4, u = 0.25 + (i % 5) * 0.14; g.add(mesh(G.box, lisa('#6b3d1b'), [Math.sin(a) * 0.53 * Math.sqrt(1 - u * u), y - 0.16 + u * 0.445, Math.cos(a) * 0.53 * Math.sqrt(1 - u * u)], [0.012, 0.09, 0.02], [-0.3, a, 0.35 * (i % 3 - 1)])); }
    const s = new THREE.Group(); s.position.set(0.2, y + 0.22, 0.05); s.rotation.z = -0.4; s.add(mesh(G.cyl, toon('#f3e2bf'), [0, 0.12, 0], [0.016, 0.36, 0.016]));
    for (let i = 0; i < 8; i++) s.add(mesh(new THREE.ConeGeometry(0.27, 0.13, 3, 1, true, i * PI / 4, PI / 4), toon(i % 2 ? '#ffffff' : '#ff3d7f', { side: THREE.DoubleSide }), [0, 0.3, 0])); s.add(mesh(G.sphere, toon('#ffd23f'), [0, 0.37, 0], 0.03)); g.add(s);   // sombrillita
    const p = new THREE.Group(); p.position.set(-0.22, y + 0.2, 0.08); p.rotation.z = 0.35; p.add(mesh(G.cyl, toon('#3fc3ff'), [0, 0.14, 0], [0.032, 0.34, 0.032])); p.add(mesh(G.cyl, toon('#ffffff'), [0, 0.12, 0], [0.034, 0.05, 0.034])); p.add(mesh(G.cyl, toon('#ffffff'), [0, 0.24, 0], [0.034, 0.05, 0.034])); g.add(p);
  },
  cascos(g, y, a) {
    const n = toon('#2b2d42'), c = toon('#ff3d7f'), R = a.r + 0.03;
    g.add(mesh(new THREE.TorusGeometry(1, 0.075, 8, 30, PI), n, [0, y - 0.5, -0.03], [R, 0.6, 0.9])); g.add(mesh(new THREE.TorusGeometry(1, 0.05, 8, 20, PI * 0.5), c, [0, y - 0.465, -0.03], [R * 0.98, 0.6, 1.5], [0, 0, PI * 0.25]));
    for (const s of [-1, 1]) { g.add(mesh(G.cyl, n, [s * (R + 0.03), y - 0.52, -0.03], [0.21, 0.13, 0.21], [0, 0, PI / 2])); g.add(mesh(G.cyl, c, [s * (R + 0.105), y - 0.52, -0.03], [0.15, 0.05, 0.15], [0, 0, PI / 2])); g.add(mesh(G.cyl, flat('#ffffff'), [s * (R + 0.135), y - 0.52, -0.03], [0.05, 0.012, 0.05], [0, 0, PI / 2])); }
  },
  pirata(g, y) {
    const n = toon('#2a2733'), o = toon('#ffd23f');
    g.add(mesh(G.half, n, [0, y - 0.14, -0.02], [0.44, 0.36, 0.44]));
    const s = new THREE.Shape(); s.moveTo(-0.72, 0); s.quadraticCurveTo(-0.5, 0.2, -0.3, 0.36); s.quadraticCurveTo(0, 0.56, 0.3, 0.36); s.quadraticCurveTo(0.5, 0.2, 0.72, 0); s.quadraticCurveTo(0, -0.14, -0.72, 0);
    const e = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false, curveSegments: 10 }), e2 = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false, curveSegments: 10 });
    g.add(mesh(e, n, [0, y - 0.06, 0.34], 1, [-0.22, 0, 0])); g.add(mesh(e2, o, [0, y - 0.075, 0.335], [1.06, 1.1, 1], [-0.22, 0, 0])); g.add(mesh(e, n, [0, y - 0.06, -0.42], [1, 0.85, 1], [0.25, 0, 0]));
    const c = new THREE.Group(); c.position.set(0, y + 0.13, 0.36); c.rotation.x = -0.22; for (const k of [-1, 1]) { c.add(mesh(G.cyl, lisa('#fffaf0'), [0, -0.035, 0.02], [0.022, 0.36, 0.022], [0, 0, k * 1.05])); for (const q of [-1, 1]) c.add(mesh(G.sphere, lisa('#fffaf0'), [k * q * 0.155, q * 0.09 - 0.035, 0.02], 0.036)); }
    coco(c, 0, 0, 0.05, 0.115); g.add(c);
  },
  vikingo(g, y, a) {
    const p = toon('#b4bfce'), o = toon('#e8b13a'), cu = toon('#fff1d6');
    g.add(mesh(G.half, p, [0, y - 0.17, 0], [0.51, 0.46, 0.51])); g.add(mesh(new THREE.CylinderGeometry(0.525, 0.535, 0.12, 28), o, [0, y - 0.13, 0])); g.add(mesh(G.torus, o, [0, y - 0.15, 0], [0.485, 0.42, 0.42], [0, PI / 2, 0])); g.add(mesh(G.sphere, o, [0, y + 0.29, 0], 0.06));
    for (let i = 0; i < 8; i++) { const w = i / 8 * 2 * PI + 0.39; g.add(mesh(petal(), lisa('#fff1b8'), [Math.sin(w) * 0.535, y - 0.13, Math.cos(w) * 0.535], 0.027)); }
    // Quien ya tiene cuernos no necesita los del casco; a quien le chocan con las orejas, se le adelantan
    if (!a.sale.some((q) => q.pts)) for (const s of [-1, 1]) {
      const w = new THREE.Group(), pon = (m) => { m.userData.adorno = 1; w.add(m); }; if (choca(a, new THREE.Vector3(s * 0.62, y + 0.1, 0), 0.08)) w.rotation.y = -s * 0.62; g.add(w);
      pon(mesh(G.cyl, o, [s * 0.5, y + 0.0, 0], [0.12, 0.07, 0.12], [0, 0, s * -1.1])); for (let i = 0; i < 7; i++) { const t = i / 6; pon(mesh(anillo(), cu, [s * (0.55 + Math.sin(t * 1.7) * 0.2), y + 0.02 + t * 0.44, 0], 0.105 * (1 - t * 0.74))); }
    }
  },
  mago(g, y) {
    const m = toon('#5b3fd6'), M = toon('#ffd23f'), e = lisa('#ffe27a');
    g.add(mesh(G.sphere, m, [0, y - 0.1, 0], [0.69, 0.045, 0.66])); g.add(mesh(new THREE.CylinderGeometry(0.29, 0.44, 0.34, 24), m, [0, y + 0.07, 0])); g.add(mesh(new THREE.CylinderGeometry(0.16, 0.29, 0.32, 20), m, [0.03, y + 0.37, -0.01], 1, [0, 0, -0.16])); g.add(mesh(G.cone, m, [0.15, y + 0.61, -0.02], [0.17, 0.34, 0.17], [0, 0, -0.75])); g.add(mesh(G.sphere, M, [0.29, y + 0.72, -0.02], 0.055));
    g.add(mesh(new THREE.CylinderGeometry(0.425, 0.45, 0.09, 24), M, [0, y - 0.035, 0]));
    for (const [a, h, r, k] of [[0.35, 0.14, 0.4, 0.075], [-0.5, 0.24, 0.355, 0.06], [0.1, 0.36, 0.27, 0.055], [2.2, 0.16, 0.4, 0.075], [3.6, 0.3, 0.32, 0.065], [4.6, 0.15, 0.4, 0.065], [1.35, 0.27, 0.35, 0.05]]) g.add(mesh(ESTR(), e, [Math.sin(a) * r + (h > 0.3 ? 0.03 : 0), y + h, Math.cos(a) * r], k, [-0.3, a, 0.2]));
  },
};
/** Gorro de la tienda, o null si no es de los de aquí. */
export function gorro(id, a) { const f = Object.hasOwn(GORROS, id) && GORROS[id]; if (!f) return null; const g = new THREE.Group(); f(g, a.top, a); return g; }

// ---------- Gafas ----------
/** Patillas (o la goma de esquiar): una tira que rodea la cabeza a la altura de los ojos desde (x0, z0) hasta el ángulo fin. */
export function tira(g, a, mat, x0, z0, alto, fin = 1.8, dy = 0.02) {
  const [, cy, cz, rx, ry, rz] = a.cr, y = a.eyeY + dy, f = Math.sqrt(Math.max(0.3, 1 - ((y - cy) / ry) ** 2)), ex = rx * f + 0.022, ez = rz * f + 0.022, f0 = Math.atan2(x0 / ex, Math.max(0.05, z0 - cz) / ez) + 0.22, N = 14;
  for (const s of [-1, 1]) {
    const cu = new THREE.CatmullRomCurve3([[x0, z0], ...Array.from({ length: 8 }, (_, i) => { const q = f0 + (Math.max(f0 + 0.2, fin) - f0) * i / 7; return [ex * Math.sin(q), cz + ez * Math.cos(q)]; })].map(([x, z]) => new THREE.Vector3(s * x, y, z)));
    const P = [], I = [], nn = [], p = new THREE.Vector3(), t = new THREE.Vector3();
    for (let i = 0; i <= N; i++) { cu.getPointAt(i / N, p); cu.getTangentAt(i / N, t); const h = alto / 2, m = Math.min(1, i / 4); for (const k of [1, -1]) { const e = 1 + m * (Math.sqrt(Math.max(0.2, 1 - ((y + k * h - cy) / ry) ** 2)) / f - 1); P.push(p.x * e, p.y + k * h, cz + (p.z - cz) * e); nn.push(-t.z * -s, 0, t.x * -s); } if (i < N) { const b = i * 2; I.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); } }
    if (s > 0) for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]];
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); geo.setIndex(I); g.add(mesh(geo, mat));
  }
}
const DOS = { side: THREE.DoubleSide }, a2 = (a) => ({ ...a, cr: a.cr.map((v, i) => (i > 2 ? v + 0.008 : v)) });
// Cristales de espejo: el reflejo es un dibujo que se hace una sola vez
const ESPEJOS = new Map();
function espejo(id, pinta) {
  let m = ESPEJOS.get(id); if (m) return m; const c = document.createElement('canvas'); c.width = 512; c.height = 256; pinta(c.getContext('2d'), 512, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.userData = { keep: true }; m = new THREE.MeshBasicMaterial({ map: t }); m.userData = { keep: true, outlineParameters: { visible: false } }; ESPEJOS.set(id, m); return m;
}
const grad = (q, l, ...p) => { const g = q.createLinearGradient(...p); l.forEach(([k, c]) => g.addColorStop(k, c)); return g; };
const brillo = (q, x, w, a, h = 256) => { q.fillStyle = `rgba(255,255,255,${a})`; q.beginPath(); q.moveTo(x, 0); q.lineTo(x + w, 0); q.lineTo(x + w - h * 0.55, h); q.lineTo(x - h * 0.55, h); q.fill(); };
// La curva por la que van unas gafas envolventes: pasa por delante de los ojos (a «sal» de ellos) y se ciñe a los lados de la cabeza
function envuelve(a, sal, lados = 0.04) { const [, cy, , rx, ry] = a.cr, f = Math.sqrt(Math.max(0.3, 1 - ((a.eyeY - cy) / ry) ** 2)), X = Math.max(rx * f + lados, a.eyeX + 0.16), Z = (a.eyeZ + sal) / Math.sqrt(1 - Math.min(0.75, (a.eyeX / X) ** 2)); return (fi, y, k = 0) => [Math.sin(fi) * (X + k), y, Math.cos(fi) * (Z + k)]; }
const GAFAS = {
  // Antifaz de carnaval: dos ojales de verdad, filo de oro y un penacho a un lado
  antifaz(g, x, y, z, a) {
    if (a.an === 'capibara') y += 0.05;   // que se le vea la nariz
    const S = envuelve(a, 0.05), X = S(PI / 2, 0)[0], fe = Math.asin(Math.min(0.85, Math.max(x, 0.17) / X)), w = 0.128 / (X * Math.cos(fe)), F = Math.min(1.3, fe + w + 0.34), H = 0.122, o = toon('#ffcf33', { thick: 0.003 });
    const ojal = (f) => { const q = (Math.abs(f) - fe) / w; return Math.abs(q) < 1 ? H * Math.sqrt(1 - q * q) : 0; }, ar = (f) => y + 0.165 + 0.06 * (f / F) ** 2 - 0.05 * Math.exp(-((f / 0.13) ** 2)), ab = (f) => y - 0.175 + 0.125 * Math.exp(-((f / 0.15) ** 2)) + 0.16 * Math.abs(f / F) ** 3;
    for (const s of [1, -1]) g.add(malla((u, v) => { const f = F * (2 * u - 1), b = y + s * ojal(f); return S(f, b + ((s > 0 ? ar(f) : ab(f)) - b) * v, 0); }, 66, 3, toon('#7b38ee', DOS)));
    const tubo = (p, r, c) => g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, c), 48, r, 6, c), o)), hilo = (e) => Array.from({ length: 25 }, (_, i) => { const f = F * (i / 12 - 1); return V3(...S(f, e(f), 0.004)); }); tubo([...hilo(ar), ...hilo(ab).reverse()], 0.016, true);
    for (const s of [-1, 1]) { tubo(Array.from({ length: 20 }, (_, i) => { const q = i / 20 * 2 * PI; return V3(...S(s * fe + w * Math.cos(q), y + H * Math.sin(q), 0.006)); }), 0.014, true); for (let i = 0; i < 3; i++) { const f = s * (fe + w + 0.1 + i * 0.075), p = S(f, y + 0.03 + i * 0.045, 0.012); if (Math.abs(f) < F - 0.03) g.add(mesh(petal(), lisa(['#ff6fc4', '#ffe27a', '#5ff0d8'][i]), p, 0.024)); } }
    g.add(mesh(new THREE.OctahedronGeometry(1), toon('#ff3d8f', { thick: 0.003 }), S(0, y + 0.075, 0.02), [0.04, 0.052, 0.026]));
    const p0 = S(F - 0.16, y + 0.15, -0.01); [['#2fd6a6', 0.3, 1.45], ['#ffd23f', 0.36, 1.1], ['#ff3d8f', 0.4, 0.74]].forEach(([c, L, r], i) => { const p = new THREE.Group(); p.position.set(p0[0], p0[1], p0[2] - 0.02 + i * 0.012); p.rotation.set(0, 0.5, -r, 'YXZ'); pluma(p, c, L); g.add(p); });
    const [px, , pz] = S(F, y + 0.09); tira(g, a, toon('#4a1fa8', DOS), px - 0.012, pz, 0.05, 2.4, 0.09);
  },
  // Visor espacial: una pantalla negra de lado a lado con dos ojos de luz
  visor(g, x, y, z, a) {
    const S = envuelve(a, 0.095, 0.05), F = 1.1, h = (q) => 0.158 * (1 - Math.abs(q) ** 7) ** 0.4, bl = toon('#f4f7ff');
    const l = malla((u, v) => { const q = Math.max(-0.999, Math.min(0.999, u * 2 - 1)); return S(q * F, y + 0.01 + h(q) * (v * 2 - 1), 0.022 * (1 - (v * 2 - 1) ** 2)); }, 36, 6, espejo('visor', (q, w, H) => {
      q.fillStyle = grad(q, [[0, '#050817'], [0.6, '#101a4a'], [1, '#24348c']], 0, H, 0, 0); q.fillRect(0, 0, w, H); q.fillStyle = 'rgba(90,150,255,.10)'; for (let i = 0; i < H; i += 12) q.fillRect(0, i, w, 4);
      q.lineCap = 'round'; for (const [c, g1, k] of [['#18bfff', 34, 34], ['#4df4ff', 14, 26], ['#eaffff', 0, 9]]) { q.strokeStyle = c; q.shadowColor = '#19d8ff'; q.shadowBlur = g1; q.lineWidth = k; for (const s of [-1, 1]) { q.save(); q.translate(w / 2 + s * w * 0.19, H * 0.74); q.scale(1, 2.5); q.beginPath(); q.arc(0, 0, 40, PI * 1.12, PI * 1.88); q.restore(); q.stroke(); } } q.shadowBlur = 0;   // (la pantalla es mucho más ancha que alta: el dibujo va estirado hacia arriba)
      q.fillStyle = '#ff5fa8'; for (const s of [-1, 1]) for (const d of [-9, 9]) q.fillRect(w / 2 + s * w * 0.315 + d - 3, H * 0.56, 7, 44); q.fillStyle = '#4df4ff'; for (let i = 0; i < 4; i++) q.fillRect(24 + i * 13, H * 0.2 - i * 6, 8, 12 + i * 6); q.fillRect(w - 78, H * 0.17, 46, 6); q.fillRect(w - 62, H * 0.17 + 13, 30, 6); brillo(q, 178, 30, 0.13); brillo(q, 222, 10, 0.12);
    }), 1); l.name = 'lente'; g.add(l);
    const bo = Array.from({ length: 48 }, (_, i) => { const q = i < 24 ? i / 12 - 1 : 1 - (i - 24) / 12, s = i < 24 ? 1 : -1; return V3(...S(Math.max(-0.995, Math.min(0.995, q)) * F, y + 0.01 + s * h(Math.max(-0.995, Math.min(0.995, q))), 0.004)); }); g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bo, true), 72, 0.024, 7, true), bl));
    const [px, , pz] = S(F * 1.02, y); tira(g, a, toon('#dfe6f5', DOS), px - 0.004, pz - 0.02, 0.15, PI + 0.02, 0.01);
    for (const s of [-1, 1]) { const c = new THREE.Group(); c.position.set(s * (px + 0.004), y + 0.01, pz - 0.03); c.rotation.y = s * 1.15; c.add(mesh(G.cyl, bl, [0, 0, 0], [0.115, 0.07, 0.115], [PI / 2, 0, 0])); c.add(mesh(G.cyl, toon('#ff7a2e'), [0, 0, 0.022], [0.078, 0.05, 0.078], [PI / 2, 0, 0])); c.add(mesh(G.cyl, lisa('#4df4ff'), [0, 0, 0.034], [0.04, 0.04, 0.04], [PI / 2, 0, 0])); if (s > 0) { c.add(mesh(G.cyl, toon('#8b95b5', { thick: 0.003 }), [0, 0.2, 0], [0.013, 0.2, 0.013])); c.add(mesh(G.sphere, toon('#ff3d5e'), [0, 0.315, 0], 0.036)); } g.add(c); }
  },
  corazon(g, x, y, z, a) {
    const m = toon('#ff2f6d'), b = flat('#ffb3cc');
    for (const s of [-1, 1]) { const c = new THREE.Group(); c.position.set(s * Math.max(x, 0.17), y, z + 0.05); c.rotation.y = s * 0.12; for (const k of [-1, 1]) c.add(mesh(G.cyl, m, [k * 0.062, 0.04, 0], [0.083, 0.045, 0.083], [PI / 2, 0, 0])); c.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.045, 4), m, [0, -0.026, 0], [1.32, 1, 1.32], [PI / 2, 0, 0])); c.add(mesh(G.sphere, b, [-0.065, 0.06, 0.028], [0.026, 0.02, 0.008], [0, 0, 0.6])); g.add(c); }
    g.add(mesh(G.box, m, [0, y + 0.03, z + 0.05], [0.12, 0.03, 0.03])); tira(g, a, toon('#ff2f6d', DOS), Math.max(x, 0.17) + 0.12, z + 0.04, 0.045);
  },
  tresd(g, x, y, z, a) {
    const b = toon('#fdfcf6'), w = Math.max(x, 0.17);
    g.add(mesh(G.box, b, [0, y, z + 0.055], [w * 2 + 0.34, 0.25, 0.03]));
    g.add(mesh(G.box, flat('#ff3b4a'), [-w, y, z + 0.075], [0.235, 0.155, 0.012])); g.add(mesh(G.box, flat('#27b6ff'), [w, y, z + 0.075], [0.235, 0.155, 0.012]));
    for (const s of [-1, 1]) { g.add(mesh(G.box, flat('#ffffff'), [s * w - 0.05, y + 0.02, z + 0.084], [0.022, 0.09, 0.004], [0, 0, -0.4])); }
    tira(g, a, toon('#fdfcf6', DOS), w + 0.165, z + 0.05, 0.1, 1.7, 0.03);
  },
  aviador(g, x, y, z, a) {
    const o = toon('#ffc93c', { thick: 0.003 }), l = flat('#3a5a78'), w = Math.max(x, 0.17);
    for (const s of [-1, 1]) { g.add(mesh(G.torus, o, [s * w, y - 0.015, z + 0.055], [0.142, 0.135, 0.16], [0, 0, 0])); g.add(mesh(G.sphere, l, [s * w, y - 0.015, z + 0.05], [0.135, 0.128, 0.022])); g.add(mesh(G.box, flat('#a9cfe8'), [s * w - 0.04, y + 0.03, z + 0.073], [0.028, 0.12, 0.004], [0, 0, -0.55])); }
    tira(g, a, toon('#ffc93c', DOS), w + 0.14, z + 0.05, 0.03, 1.8, 0.03);
    g.add(mesh(G.cyl, o, [0, y + 0.07, z + 0.06], [0.014, w * 1.5, 0.014], [0, 0, PI / 2])); g.add(mesh(G.cyl, o, [0, y + 0.01, z + 0.06], [0.013, 0.11, 0.013], [0, 0, PI / 2]));
  },
  // Gafas de trap: una sola lente de espejo, fina y afilada, con filo y patillas de oro llenas de brillantes
  trapero(g, x, y, z, a) {
    if (a.an === 'capibara') y -= 0.045;   // tiene los ojos caídos
    const S = envuelve(a, 0.075), F = 1.12, ar = (u) => y + 0.108 + 0.03 * Math.abs(u) ** 1.5, ab = (u) => y - 0.122 + 0.165 * Math.abs(u) ** 3.2 + 0.075 * Math.exp(-((u / 0.13) ** 2));
    const l = malla((u, v) => { const q = u * 2 - 1; return S(q * F, ab(q) + (ar(q) - ab(q)) * v, 0.018 * (1 - (v * 2 - 1) ** 2)); }, 34, 5, espejo('trap', (q, w, h) => {
      q.fillStyle = grad(q, [[0, '#ff7a3d'], [0.22, '#ff2f8e'], [0.5, '#8a3dff'], [0.78, '#2f7bff'], [1, '#22e0d0']], 0, 0, w, h * 0.35); q.fillRect(0, 0, w, h); q.fillStyle = grad(q, [[0, 'rgba(20,8,60,.62)'], [0.5, 'rgba(20,8,60,0)'], [1, 'rgba(255,255,255,.28)']], 0, h, 0, 0); q.fillRect(0, 0, w, h); brillo(q, 215, 46, 0.8); brillo(q, 285, 16, 0.65); brillo(q, 445, 26, 0.45);
    }), 1); l.name = 'lente'; g.add(l);
    const o = toon('#ffcf33', { thick: 0.003 }), pt = (e, k) => Array.from({ length: 23 }, (_, i) => { const q = i / 11 - 1; return new THREE.Vector3(...S(q * F, e(q), k)); });
    g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pt(ar, 0)), 44, 0.018, 6), o)); g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pt(ab, 0)), 44, 0.009, 5), o));
    const [px, , pz] = S(F, y), my = (ar(1) + ab(1)) / 2; tira(g, a, toon('#ffcf33', DOS), px - 0.012, pz, 0.078, 1.95, my - y);
    const br = new THREE.OctahedronGeometry(1), di = lisa('#eafaff'); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const p = S(F - 0.03 - i * 0.075, my, 0.016); g.add(mesh(br, di, [s * p[0], my, p[2]], [0.024, 0.03, 0.024])); }
  },
  // Gafas de esquí: pantalla grande y abombada con las montañas reflejadas, marco grueso, espuma contra la cara y goma ancha alrededor de la cabeza
  esqui(g, x, y, z, a) {
    const S = envuelve(a, 0.13, 0.075), H = Math.min(0.19, Math.max(0.15, a.top - 0.185 - y)), B = 0.185, F = 0.98, po = (v, e) => Math.sign(v) * Math.abs(v) ** e, yc = y + 0.01;
    const bor = (al, k = 1) => { const c = po(Math.cos(al), 0.5) * k, s = po(Math.sin(al), 0.62); return [c * F, yc + (s > 0 ? s * H : s * B + 0.085 * Math.exp(-((c / 0.2) ** 2)) * Math.min(1, -s * 1.6)) * k]; };
    const l = malla((u, v) => { const [fi, yy] = bor(u * 2 * PI, Math.max(0.001, 1 - v)); return S(fi, yy, 0.012 + 0.05 * (1 - (1 - v) ** 2)); }, 48, 8, espejo('esqui', (q, w, h) => {
      q.fillStyle = grad(q, [[0, '#5b2bd6'], [0.3, '#ff3d8f'], [0.55, '#ff8a2b'], [0.78, '#ffd84a']], 0, 0, 0, h * 0.74); q.fillRect(0, 0, w, h); q.fillStyle = '#fff3c0'; q.beginPath(); q.arc(w * 0.66, h * 0.5, 22, 0, 7); q.fill();
      const mon = (c, y0, l) => { q.fillStyle = c; q.beginPath(); q.moveTo(0, h); q.lineTo(0, y0); l.forEach(([a, b]) => q.lineTo(a * w, b * h)); q.lineTo(w, h); q.fill(); }; mon('#a93a9c', h * 0.66, [[0.1, 0.5], [0.2, 0.62], [0.33, 0.42], [0.46, 0.64], [0.58, 0.52], [0.7, 0.66], [0.84, 0.46], [1, 0.62]]); q.fillStyle = '#ffe3f2'; for (const [a, b] of [[0.33, 0.42], [0.84, 0.46], [0.1, 0.5]]) { q.beginPath(); q.moveTo(a * w, b * h); q.lineTo(a * w + 26, b * h + 26); q.lineTo(a * w + 8, b * h + 20); q.lineTo(a * w - 6, b * h + 30); q.lineTo(a * w - 24, b * h + 24); q.fill(); } mon('#4a1f7a', h * 0.8, [[0.14, 0.68], [0.3, 0.8], [0.5, 0.66], [0.66, 0.8], [0.88, 0.68], [1, 0.76]]);
      brillo(q, 170, 40, 0.62); brillo(q, 232, 14, 0.5); brillo(q, 470, 30, 0.35);
    }), 1); l.name = 'lente';
    const pp = l.geometry.attributes.position, uv = l.geometry.attributes.uv; for (let i = 0; i < pp.count; i++) uv.setXY(i, 0.5 + Math.asin(Math.max(-1, Math.min(1, pp.getX(i) / S(PI / 2, 0, 0.06)[0]))) / F / 2, (pp.getY(i) - yc + B) / (H + B)); g.add(l);
    const cu = (k, q) => new THREE.CatmullRomCurve3(Array.from({ length: 44 }, (_, i) => { const [fi, yy] = bor(i / 44 * 2 * PI, q); return new THREE.Vector3(...S(fi, yy, k)); }), true), neg = toon('#262a44');
    g.add(mesh(new THREE.TubeGeometry(cu(-0.045, 0.98), 60, 0.042, 7, true), neg)); g.add(mesh(new THREE.TubeGeometry(cu(0.004, 1.03), 60, 0.031, 8, true), toon('#ffffff')));
    const [px, , pz] = S(F * 1.02, y), t = [px + 0.004, pz - 0.02]; tira(g, a, toon('#ff6a3d', DOS), ...t, 0.17, PI + 0.02, 0.0); tira(g, a2(a), lisa('#ffffff', DOS), t[0] + 0.006, t[1], 0.05, PI + 0.02, 0.0);
    for (const s of [-1, 1]) { const c = new THREE.Group(); c.position.set(s * px, yc, pz - 0.01); c.rotation.y = s * 1.05; c.add(mesh(G.box, neg, [0, 0, 0], [0.1, 0.2, 0.05])); c.add(mesh(G.box, toon('#ffd23f'), [0, 0, 0.022], [0.034, 0.14, 0.03])); g.add(c); }
  },
};
export function gafas(id, a) { const f = Object.hasOwn(GAFAS, id) && GAFAS[id]; if (!f) return null; const g = new THREE.Group(); f(g, a.eyeX, a.eyeY, a.eyeZ, a); return g; }

// ---------- Cuello ----------
// Todo lo del cuello se apoya en la ropa que lleve puesta: se mide dónde está la tela con rayos y cada pieza se coloca encima, inclinada como ella.
const _ry = new THREE.Raycaster(), _o = new THREE.Vector3(), _d = new THREE.Vector3(), V3 = (x, y, z) => new THREE.Vector3(x, y, z), MEDIDAS = new Map();
const CAPUCHA = { sudacoco: 1, chubasquero: 1 };   // por detrás, lo del cuello va por dentro de la capucha
/** Devuelve f(fi, y): a qué distancia del centro está la tela en esa dirección (fi 0 = delante) y a esa altura. */
function medir(tela, ro, id) {
  const cl = !Object.hasOwn(ROPA, ro || '') ? '' : ro === 'esmoquin' && NUDO.includes(id) ? 'esmoquin2' : ro; let M = MEDIDAS.get(cl); if (!M) MEDIDAS.set(cl, (M = new Map())); let lista = 0;
  return (fi, y) => {
    fi = Math.atan2(Math.sin(fi), Math.cos(fi)); const k = Math.round(fi * 200) + '_' + Math.round(y * 200); let v = M.get(k); if (v !== undefined) return v;
    if (!lista) { tela.updateMatrixWorld(true); lista = 1; }
    const s = Math.sin(fi), c = Math.cos(fi), q = Math.sqrt(Math.max(0.05, 1 - ((y - CC[1]) / CR[1]) ** 2)), liso = q / Math.hypot(s / CR[0], c / CR[2]);
    if (CAPUCHA[cl] && Math.abs(fi) > 1.75) v = liso; else { _ry.set(_o.set(s * 1.5 + 0.0013, y + 0.0007, c * 1.5), _d.set(-s, 0, -c)); _ry.far = 1.5; const h = _ry.intersectObject(tela, true)[0]; v = h ? Math.max(liso, 1.5 - h.distance) : liso; }
    M.set(k, v); return v;
  };
}
const en = (fi, y, r) => V3(Math.sin(fi) * r, y, Math.cos(fi) * r);
/** Apoya un objeto (que mira a +z y mide a × b de lado a lado) sobre la tela, sin que se hunda por ningún lado. */
function apoya(g, D, o, fi, y, a, b, sal = 0.01, gira = 0) {
  const R0 = Math.max(0.2, D(fi, y)), df = a / R0, P = (i, j) => en(fi + i * df, y + j * b, D(fi + i * df, y + j * b)), T = P(1, 0).sub(P(-1, 0)).normalize(), B = P(0, 1).sub(P(0, -1)).normalize(), N = T.clone().cross(B).normalize(), c = P(0, 0); let mx = 0;
  for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) mx = Math.max(mx, P(i, j).sub(c).dot(N));
  B.copy(N).cross(T).normalize(); o.position.copy(c).addScaledVector(N, mx + sal); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(T, B, N)); if (gira) o.rotateZ(gira); g.add(o); return o;
}
/** Vuelta entera alrededor del cuello, tensa como una cadena de verdad: alto detrás, cae «cae» por delante. */
function vuelta(D, alto, cae, sal, pot = 1.7) {
  const N = 48, F = [], R = []; for (let i = 0; i < N; i++) { const f = i / N * 2 * PI, y = alto - cae * Math.max(0, (1 + Math.cos(f)) / 2) ** pot; F.push([f, y]); R.push(D(f, y) + sal); }
  for (let v = 0; v < 6; v++) for (let i = 0; i < N; i++) R[i] = Math.max(R[i], (R[(i + 1) % N] + R[(i + N - 1) % N]) / 2);   // salva los huecos en vez de meterse en ellos
  return new THREE.CatmullRomCurve3(F.map(([f, y], i) => en(f, y, R[i])), true);
}
/** Reparte n piezas por la vuelta; f(i, grupo) las dibuja: x va a lo largo, z hacia fuera. */
function engarza(g, cu, n, f) {
  const T = V3(0, 0, 0), N = V3(0, 0, 0), B = V3(0, 0, 0); for (let i = 0; i < n; i++) { const p = cu.getPointAt(i / n), o = new THREE.Group(); cu.getTangentAt(i / n, T); N.set(p.x, 0.12, p.z).normalize(); N.addScaledVector(T, -N.dot(T)).normalize(); B.copy(N).cross(T); o.position.copy(p); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(T, B, N)); f(i, o); g.add(o); }
}
/** Cinta que va de punto a punto [fi, y] pegada a la tela; ancho puede cambiar por el camino. */
function cinta(g, D, mat, pts, ancho, sal, n = 14, corre = 0) {
  const c = new THREE.CatmullRomCurve3(pts.map(([f, y]) => V3(f, y, 0))), Q = [], R = []; for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n); Q.push([p.x, p.y]); R.push(D(p.x, p.y) + sal); }
  for (let v = 0; v < 3; v++) for (let i = 1; i < n; i++) R[i] = Math.max(R[i], (R[i - 1] + R[i + 1]) / 2);
  const P = Q.map(([f, y], i) => en(f, y, R[i])), W = P.map((p, i) => { const t = (P[i + 1] || p).clone().sub(P[i - 1] || p).normalize(), N = V3(p.x, 0.1, p.z).normalize(); return [t.cross(N).normalize(), N]; });
  g.add(malla((u, v) => { const x = v * n, i = Math.min(n - 1, Math.floor(x)), k = x - i, a = (typeof ancho === 'function' ? ancho(v) : ancho) * (u - 0.5), p = P[i].clone().lerp(P[i + 1], k), w = W[i][0].clone().lerp(W[i + 1][0], k); p.addScaledVector(w, a + corre).addScaledVector(W[i][1], u < 0.01 || u > 0.99 ? -0.012 : 0); return [p.x, p.y, p.z]; }, 4, n, mat));
}
// Un cascabel que cuelga del origen
function cascabel(q, r) { const O = lisa('#7a4a05'); q.add(mesh(G.torus, toon('#e0a31c', { thick: 0.003 }), [0, -r * 0.1, r * 0.3], [r * 0.4, r * 0.4, r * 0.5])); q.add(mesh(G.sphere, toon('#ffcf33'), [0, -r * 1.05, r * 0.35], r)); q.add(mesh(G.cyl, lisa('#e39a12'), [0, -r * 0.98, r * 0.35], [r * 1.03, r * 0.16, r * 1.03])); q.add(mesh(G.box, O, [0, -r * 1.55, r * 1.13], [r * 0.2, r * 0.66, r * 0.3], [0.5, 0, 0])); q.add(mesh(G.sphere, O, [0, -r * 1.3, r * 1.25], [r * 0.2, r * 0.2, r * 0.12])); q.add(mesh(G.sphere, flat('#fff7cf'), [-r * 0.42, -r * 0.62, r * 1.12], [r * 0.2, r * 0.14, r * 0.1], [0, 0, 0.6])); }
const CUELLOS = {
  cascabeles(g, D) {
    const cu = vuelta(D, 0.975, 0.17, 0.03); g.add(mesh(new THREE.TubeGeometry(cu, 44, 0.036, 7, true), toon('#e5383b'))); engarza(g, cu, 11, (i, q) => { if (i) cascabel(q, 0.062); });
    const c = new THREE.Group(), v = toon('#2f9e4f'), V = toon('#1f7a3a'); cascabel(c, 0.105); for (const s of [-1, 1]) { c.add(mesh(G.cone, v, [s * 0.095, 0.015, 0.03], [0.08, 0.17, 0.05], [0, 0, s * PI / 2 + s * 0.2])); c.add(mesh(G.box, V, [s * 0.075, -0.085, 0.012], [0.05, 0.15, 0.02], [0, 0, s * 0.45])); } c.add(mesh(G.sphere, V, [0, 0.015, 0.055], [0.045, 0.05, 0.04])); apoya(g, D, c, 0, 0.785, 0.11, 0.06, 0.03);
  },
  silbato(g, D) {
    const k = toon('#262a44'), am = lisa('#ffd23f'), r = toon('#ff5a2e'), R = toon('#d63f12');
    for (const s of [-1, 1]) { const P = [[s * 1.05, 0.97], [s * 0.62, 0.87], [s * 0.24, 0.75], [s * 0.04, 0.68]], e = s > 0 ? 0.006 : 0; cinta(g, D, k, P, 0.06, 0.014 + e); cinta(g, D, am, P, 0.018, 0.021 + e); }
    const c = new THREE.Group(); c.add(mesh(G.cyl, r, [0.03, 0, 0], [0.112, 0.1, 0.112], [PI / 2, 0, 0])); c.add(mesh(G.box, r, [-0.105, 0.066, 0], [0.24, 0.088, 0.09])); c.add(mesh(G.box, R, [-0.21, 0.066, 0], [0.05, 0.1, 0.1])); c.add(mesh(G.cyl, R, [0.03, 0, 0.01], [0.072, 0.095, 0.072], [PI / 2, 0, 0])); c.add(mesh(G.sphere, lisa('#ffd23f'), [0.03, 0, 0.045], [0.034, 0.034, 0.02]));
    c.add(mesh(G.box, lisa('#3a120a'), [-0.052, 0.098, 0.012], [0.062, 0.03, 0.085])); c.add(mesh(G.box, flat('#ffd0b8'), [-0.1, 0.088, 0.047], [0.1, 0.016, 0.006])); c.add(mesh(G.torus, toon('#cfd6e6', { thick: 0.003 }), [0.085, 0.125, 0], [0.042, 0.042, 0.06])); c.rotation.z = 0; apoya(g, D, c, 0, 0.555, 0.15, 0.09, 0.055, -0.12);
  },
  planeta(g, D) {
    const A = toon('#e6ecfa', { thick: 0.003 }), B = toon('#aab6d4', { thick: 0.003 }); engarza(g, vuelta(D, 0.99, 0.26, 0.024), 30, (i, q) => q.add(mesh(petal(), i % 2 ? A : B, [0, 0, 0], 0.036)));
    const c = new THREE.Group(), p = new THREE.Group(); p.add(mesh(G.sphere, toon('#ff8f4d'), [0, 0, 0], 0.128)); for (const [h, w, k] of [[0.042, 0.034, '#ffc88a'], [-0.03, 0.022, '#e2662a'], [-0.075, 0.024, '#ffb26e']]) p.add(mesh(G.cyl, lisa(k), [0, h, 0], [Math.sqrt(0.128 ** 2 - h * h) + 0.0035, w, Math.sqrt(0.128 ** 2 - h * h) + 0.0035]));
    p.add(mesh(new THREE.TorusGeometry(0.205, 0.03, 6, 34), toon('#ffe59a'), [0, 0, 0], [1, 1, 0.32], [PI / 2, 0, 0])); p.rotation.set(0.42, 0, -0.38); c.add(p); c.add(mesh(G.sphere, toon('#b9c7ff'), [0.175, 0.15, 0.03], 0.036)); destello(c, [[-0.19, 0.15, 0.05, 0.055], [0.2, -0.13, 0.07, 0.04]]); apoya(g, D, c, 0, 0.565, 0.12, 0.1, 0.1);
  },
  cadena(g, D, fino) {
    const o = toon('#ffd23f'), O = toon('#e0a31c'), es = fino ? new THREE.TorusGeometry(0.05, 0.021, 4, 6) : new THREE.TorusGeometry(0.05, 0.021, 6, 12), cu = vuelta(D, 0.99, 0.27, 0.03);
    engarza(g, cu, 26, (i, q) => q.add(mesh(es, i % 2 ? O : o, [0, 0, 0], [1.25, i % 2 ? 1 : 0.95, 1], [i % 2 ? PI / 2 : 0, 0, 0])));
    const c = new THREE.Group(); c.add(mesh(G.cyl, o, [0, 0, 0], [0.142, 0.045, 0.142], [PI / 2, 0, 0])); c.add(mesh(G.cyl, O, [0, 0, 0.018], [0.108, 0.02, 0.108], [PI / 2, 0, 0])); coco(c, 0, 0, 0.028, 0.075, 1); c.add(mesh(es, o, [0, 0.155, 0.005], 0.8)); apoya(g, D, c, 0, 0.575, 0.11, 0.11, 0.028);
  },
  pajarita(g, D) {
    const R = toon('#e63946'), c = new THREE.Group(); for (const s of [-1, 1]) c.add(mesh(G.cone, R, [s * 0.09, 0, 0], [0.085, 0.16, 0.05], [0, 0, s * PI / 2])); c.add(mesh(G.sphere, toon('#b8232f'), [0, 0, 0.012], [0.045, 0.052, 0.045])); apoya(g, D, c, 0, 0.865, 0.1, 0.05, 0.04);
  },
  corbata(g, D) {
    const R = toon('#e63946'), o = lisa('#ffd23f'); g.add(new THREE.Mesh(new THREE.TubeGeometry(vuelta(D, 0.99, 0.1, 0.012, 1), 40, 0.03, 6, true), toon('#ffffff')));
    const w = (v) => (v < 0.86 ? 0.1 + 0.115 * v / 0.86 : 0.215 * (1 - (v - 0.86) / 0.14) + 0.004), P = [[0, 0.86], [0, 0.7], [0, 0.55], [0, 0.4]]; cinta(g, D, R, P, w, 0.036, 20);
    for (const y of [0.74, 0.63, 0.52]) { const k = (0.86 - y) / 0.46, m = w(k) / 2 - 0.006; cinta(g, D, o, [[-m / 0.45, y - 0.045], [0, y], [m / 0.45, y + 0.045]], 0.03, 0.054, 6); }
    const c = new THREE.Group(); c.add(mesh(new THREE.CylinderGeometry(0.082, 0.052, 0.1, 4), R, [0, 0, 0], [1, 1, 0.62], [0, PI / 4, 0])); apoya(g, D, c, 0, 0.875, 0.06, 0.04, 0.045);
  },
  bufanda(g, D) {
    const a = toon('#ff6a3d'), b = toon('#fff3dc'), cu = vuelta(D, 0.985, 0.035, 0.055, 1), cu2 = vuelta(D, 0.99, 0.035, 0.115, 1); g.add(mesh(new THREE.TubeGeometry(cu, 40, 0.1, 9, true), a)); g.add(mesh(new THREE.TubeGeometry(cu2, 40, 0.05, 7, true), b));
    for (let i = 0; i < 4; i++) { const c = new THREE.Group(); c.add(mesh(G.box, i % 2 ? b : a, [0, 0, 0], [0.18, 0.112, 0.06])); if (i === 3) for (let j = -1; j <= 1; j++) c.add(mesh(G.box, a, [j * 0.06, -0.085, 0], [0.036, 0.08, 0.036])); apoya(g, D, c, 0.5 + i * 0.012, 0.85 - i * 0.1, 0.08, 0.05, 0.034 + (i === 0 ? 0.015 : 0)); }
  },
  collar(g, D) { const C = ['#ff6fa5', '#ffd23f', '#ffffff', '#ff6a3d', '#c79bff']; engarza(g, vuelta(D, 0.97, 0.21, 0.022), 16, (i, q) => { const k = C[i % 5]; flor(q, toon(k), 0.098, [0, 0, 0], k === '#ffd23f' ? '#ff6a3d' : '#ffd23f').rotation.z = i; }); },
  medalla(g, D) {
    const az = toon('#2f6fe0'), bl = lisa('#ffffff'), o = toon('#ffd23f'), O = toon('#e39a12');
    for (const s of [-1, 1]) { const P = [[s * 1.05, 0.97], [s * 0.62, 0.85], [s * 0.2, 0.71], [s * 0.05, 0.645]]; cinta(g, D, az, P, 0.088, 0.014 + (s > 0 ? 0.006 : 0)); cinta(g, D, bl, P, 0.028, 0.022 + (s > 0 ? 0.006 : 0)); }
    const c = new THREE.Group(); c.add(mesh(G.cyl, o, [0, 0, 0], [0.15, 0.045, 0.15], [PI / 2, 0, 0])); c.add(mesh(G.cyl, O, [0, 0, 0.015], [0.115, 0.03, 0.115], [PI / 2, 0, 0])); coco(c, 0, 0.005, 0.03, 0.085, 1); apoya(g, D, c, 0, 0.53, 0.11, 0.11, 0.03);
  },
  pin(g, D) { const c = dosCocos(0.12, 1); destello(c, [[0.17, 0.12, 0.08, 0.075], [-0.14, -0.12, 0.08, 0.05]]); apoya(g, D, c, 0.5, 0.74, 0.12, 0.09, 0.035); },
  diamantes(g, D) {
    const d = toon('#dff6ff', { thick: 0.003 }), E = toon('#9fdcff', { thick: 0.003 }), geo = new THREE.OctahedronGeometry(1); engarza(g, vuelta(D, 0.99, 0.27, 0.03), 26, (i, q) => q.add(mesh(geo, i % 2 ? E : d, [0, 0, 0], [0.05, 0.056, 0.05])));
    const c = new THREE.Group(); c.add(mesh(new THREE.CylinderGeometry(0.1, 0.17, 0.07, 6), d, [0, 0.085, 0], [1, 1, 0.42])); c.add(mesh(new THREE.ConeGeometry(0.17, 0.19, 6), E, [0, -0.045, 0], [1, 1, 0.42], [PI, 0, 0])); c.add(mesh(G.box, flat('#ffffff'), [-0.045, 0.07, 0.075], [0.03, 0.04, 0.01], [0, 0, 0.3])); destello(c, [[0.17, 0.12, 0.1, 0.085], [-0.2, 0.16, 0.08, 0.055]]); apoya(g, D, c, 0, 0.56, 0.12, 0.09, 0.05);
  },
};
/** Lo que se cuelga del cuello, ya colocado encima de la ropa (tela) que lleva el animal. */
export function cuello(id, tela, ro, fino) { const f = Object.hasOwn(CUELLOS, id) && CUELLOS[id]; if (!f) return null; const g = new THREE.Group(); f(g, medir(tela, ro, id), fino); return g; }

// ---------- Auras ----------
// Cada aura es una sola malla: las partículas las mueve la tarjeta gráfica, así que cuesta un dibujo por jugador y nada de procesador.
let fija = -1;   // para los dibujos quietos de la tienda
const T = { get value() { return fija >= 0 ? fija : (performance.now() / 1000) % 3600; } };
/** Dibuja algo con las auras paradas siempre en el mismo instante. */
export function quieta(f, t = 7.3) { fija = t; try { return f(); } finally { fija = -1; } }
// Trozos de sombreador que comparten: cada aura escribe en «m» dónde va cada punto y pinta en «k» su color.
//   s: cuatro números al azar por pieza · q: x, y de -.5 a .5 dentro de la pieza, y z su número
//   PUNTO: papelitos que miran a la cámara (en c su sitio, e tamaño, g giro, f volteo), y se encogen al pasar por delante de la cara
//   CAPA: una lámina de pie que mira a la cámara; p es el punto en medidas del animal y h lo que se aleja (-) o se acerca (+)
const VER = `uniform float t;attribute vec4 s;varying vec2 u;varying vec3 z;varying float w;
float az(float x){return fract(sin(x)*437.585);}
vec4 punto(vec3 c,float e,float g,float f,vec2 q){vec4 m=modelViewMatrix*vec4(c,1.);float S=length(modelMatrix[1].xyz);vec4 o=modelViewMatrix*vec4(0.,c.y,0.,1.);e*=1.-step(o.z,m.z)*step(.8,c.y)*step(c.y,1.95)*(1.-smoothstep(.42,.7,abs(m.x-o.x)/S));vec2 p=q*e*S;p.x*=f;float sn=sin(g),cs=cos(g);m.xy+=vec2(p.x*cs-p.y*sn,p.x*sn+p.y*cs);return m;}
vec4 capa(vec2 p,float h){vec3 O=modelMatrix[3].xyz,U=modelMatrix[1].xyz;float S=length(U);U/=S;vec3 D=cameraPosition-O;D-=U*dot(D,U);D=normalize(D+vec3(0.,0.,1e-4));return viewMatrix*vec4(O+S*(cross(U,D)*p.x+U*p.y+D*h),1.);}`;
const PIN = `uniform float t;varying vec2 u;varying vec3 z;varying float w;
void borde(inout vec4 k,float d,float b){float a=min(fwidth(d),.08)+.001;k.rgb=mix(vec3(.114,.106,.227),k.rgb,smoothstep(b-a,b+a,d));k.a*=smoothstep(-a,a,d);}
float paso(float b,float d){float a=min(fwidth(d),.08)+.001;return smoothstep(b-a,b+a,d);}
float junta(float a,float b,float r){float h=clamp(.5+.5*(a-b)/r,0.,1.);return mix(b,a,h)+r*h*(1.-h);}
float corazon(vec2 u){vec2 p=u*.66+vec2(0.,.53);p.x=abs(p.x);vec2 a=p-vec2(.25,.75),b=p-vec2(0.,1.),c=p-.5*max(p.x+p.y,0.);return p.y+p.x>1.?.35355-length(a):-sqrt(min(dot(b,b),dot(c,c)))*sign(p.x-p.y);}`;
const PUNTO = (v) => `vec3 c;float e=0.,g=0.,f=1.;${v}m=punto(c,e,g,f,q.xy);`;
const AURAS = {
  // Copos de seis puntas que caen dando vueltas, y a los pies tres ráfagas de nieve en remolino
  nevada: { n: 42, k: 12, v: `if(q.z<2.5){w=2.;float v=q.x+.5,a=v*4.2+t*(1.+.18*q.z)+q.z*2.094,y=.08+.15*q.z+.5*v*v+.05*sin(v*9.+t*2.+q.z*2.),R=1.04-.14*v,b=.24*sin(3.14159*v);m=modelViewMatrix*vec4(cos(a)*R,y+q.y*b,sin(a)*R,1.);z=vec3(v,0.,0.);}
      else{w=0.;${PUNTO('float k=fract(t*(.1+.07*s.w)+s.x);float a=s.y*6.283+t*.35+.5*sin(t*.8+s.x*9.);float R=.62+.55*s.z;c=vec3(cos(a)*R,2.65-2.6*k,sin(a)*R);e=(.15+.24*s.w*s.w)*smoothstep(0.,.08,k)*(1.-smoothstep(.9,1.,k));g=t*(s.z-.5)*1.8+s.x*6.;z=vec3(s.w);')}}`,
    f: `if(w>1.5){float d=1.-abs(u.y);k=vec4(mix(vec3(.5,.8,1.),vec3(1.),smoothstep(.3,.7,d)),smoothstep(0.,.45,d)*.8);}
      else{float r=length(u),d;if(z.x>.38){float a=atan(u.x,u.y);a=abs(mod(a+.5236,1.0472)-.5236);vec2 p=r*vec2(sin(a),cos(a)),o=p-vec2(0.,.42);d=max(max(min(.115-p.x,.93-p.y),.27-r),min(.1-abs(dot(o,vec2(.5,-.866))),min(dot(o,vec2(.866,.5))+.05,.36-dot(o,vec2(.866,.5)))));}else d=.6-r;
        float q=min(fwidth(d),.08)+.001;k=vec4(mix(vec3(.2,.5,.93),vec3(1.),smoothstep(.045-q,.045+q,d)),smoothstep(-q,q,d));}` },
  // Cuatro cometas que dan vueltas a toda velocidad y dejan estela, con chispas que se quedan atrás
  estela: { n: 27, k: 22, v: `if(q.z<4.5){w=2.;float v=q.x+.5,i=q.z,o=mod(i,2.)<.5?1.:-1.,a=o*(t*(3.+.35*i)-(1.-v)*2.4)+i*1.9,y=.16+.27*i+step(3.5,i)*.96+.07*sin(a*2.+i*2.),R=1.-step(3.5,i)*.2,b=.25*pow(v,.8)*sqrt(max(0.,1.-pow(max(0.,(v-.62)/.38),2.)));vec4 O=modelViewMatrix*vec4(0.,y,0.,1.),M=modelViewMatrix*vec4(cos(a)*R,y,sin(a)*R,1.);b*=1.-smoothstep(-.1,.25,(M.z-O.z)/length(modelMatrix[1].xyz))*smoothstep(.82,1.05,y)*(1.-smoothstep(2.05,2.2,y));m=modelViewMatrix*vec4(cos(a)*R,y+q.y*b,sin(a)*R,1.);z=vec3(v,0.,0.);}
      else{w=0.;${PUNTO('float k=fract(t*(.8+.5*s.w)+s.x);float a=s.y*6.283-t*(.8+s.w);float R=.92+.3*s.z;c=vec3(cos(a)*R,.08+s.z*1.3+.2*k,sin(a)*R);e=(.12+.16*s.w)*(1.-k);z=vec3(k);g=k*2.+s.x*6.;')}}`,
    f: `if(w>1.5){float d=1.-abs(u.y),v=z.x;vec3 C=mix(vec3(1.,.2,.24),vec3(1.,.72,.12),smoothstep(.25,.95,v));k=vec4(mix(C,vec3(1.,.98,.8),smoothstep(.45,.75,d)*smoothstep(.45,1.,v)),smoothstep(0.,.35,d)*smoothstep(0.,.45,v));}
      else{vec2 p=abs(u);float d=.5-(sqrt(p.x)+sqrt(p.y))*.6;k=vec4(mix(vec3(1.,.55,.1),vec3(1.,1.,.8),smoothstep(.0,.2,d)),smoothstep(-.02,.05,d));}` },
  estrellas: { n: 20, v: PUNTO('float a=s.y*6.283+t*(s.z>.5?.45:-.3);c=vec3(cos(a)*(.78+.3*s.z),.15+s.w*2.15+.1*sin(t*1.7+s.x*9.),sin(a)*(.78+.3*s.z));e=(.24+.17*s.x)*(.45+.55*abs(sin(t*1.6+s.x*17.)));g=t*.6+s.x*6.;z=mix(vec3(1.,.82,.22),s.w>.66?vec3(1.):vec3(1.,.62,.85),step(.55,s.z));'),
    f: `float a=atan(u.x,u.y),r=length(u),q=abs(mod(a+.6283,1.2566)-.6283);float d=r*cos(q)+r*sin(q)*1.35;d=.62-d;k=vec4(z,1.);borde(k,d,.13);` },
  // Corazones pequeños que nacen del cuerpo, se separan de él y suben balanceándose
  amor: { n: 26, v: PUNTO('float k=fract(t*(.26+.1*s.w)+s.x);float a=s.y*6.283+.5*k*(s.z-.5);float o=1.-(1.-k)*(1.-k);float R=.5+(.36+.3*s.w)*o;c=vec3(cos(a)*R+.07*k*sin(t*2.2+s.x*20.),.42+s.z*.72+k*(.7+.65*s.w),sin(a)*R);e=(.2+.2*s.x)*smoothstep(0.,.18,k)*(1.-smoothstep(.76,1.,k));g=.32*sin(t*2.+s.x*9.);z=s.z>.6?vec3(1.,.62,.78):s.z>.3?vec3(1.,.2,.42):vec3(1.,.4,.6);'),
    f: `float d=corazon(u);k=vec4(length(u-vec2(-.4,.38))<.14?vec3(1.):z,1.);borde(k,d,.075);` },
  // Una llama en 3D que envuelve al animal entero (ver FUNDA), con llamitas que se sueltan por arriba
  fuego: { n: 16, funda: [0.21, 1.2, 0.1, 3], v: PUNTO('float k=fract(t*(.5+.35*s.w)+s.x);float a=s.y*6.283;float R=.92*(1.-.5*k);c=vec3(cos(a)*R+.08*sin(t*4.+s.x*20.),1.25+k*(1.15+.6*s.z),sin(a)*R);e=(.17+.2*s.z)*smoothstep(0.,.2,k)*(1.-k*k);g=.3*sin(t*5.+s.y*20.);z=vec3(k);'),
    f: `if(w>3.5){float v=z.y,d=1.-abs(z.x),l=lic(u.x*6.28319,v),L=l*(.35+.65*z.z),e=smoothstep(.0,.05,1.-l),h=d+.3*(L*e-.3)*smoothstep(.0,.35,d);
        k.rgb=mix(vec3(1.,.8,.24),vec3(1.,.93,.45),smoothstep(.1,.6,v));k.rgb=mix(k.rgb,vec3(1.,.74,.15),paso(.42,h));k.rgb=mix(k.rgb,vec3(1.,.51,.08),paso(.64,h));k.rgb=mix(k.rgb,vec3(.96,.25,.07),paso(.86,h));
        float F=l*(.25+.95*z.z),c=paso(.6,F)*(1.-smoothstep(.985,1.,l));
        k.a=w<4.5?mix(.52,.97,smoothstep(.2,.55,h)):mix(.0,.93,smoothstep(.4,.66,h));if(w>4.5&&c>0.){float q=c*(1.-smoothstep(.27,.36,v)*(1.-smoothstep(.66,.74,v)))*.62;k.rgb=mix(mix(vec3(1.,.55,.1),vec3(1.,.85,.25),paso(.74,F)),k.rgb,max(k.a,1.-c));k.a=max(k.a,q);}k.a*=smoothstep(.03,.24,v);}
      else{float y=(u.y+.8)/1.7,d=.62*sin(3.1416*pow(clamp(y,0.,1.),.55))-abs(u.x+.2*sin(y*4.)*y)-.02-.5*max(0.,abs(y-.5)-.5);k=vec4(mix(vec3(1.,.5,.1),vec3(.97,.24,.08),z.x),1.);if(length((u-vec2(0.,-.42))*vec2(1.,.62))<.33)k.rgb=mix(vec3(1.,.9,.4),vec3(1.,.66,.18),z.x);float a=min(fwidth(d),.08)+.001;k.rgb=mix(vec3(.45,.05,.08),k.rgb,smoothstep(.1-a,.1+a,d));k.a=smoothstep(-a,a,d);}` },
  // Electricidad que corre por encima del cuerpo: hilos que se quiebran sin parar siguiendo su forma, con chispas donde saltan
  rayos: { n: 22, k: 11, v: `float Q=t*(1.7+1.1*s.w)+s.x*7.,I=floor(Q),F=fract(Q)/.82;float r1=az(I*12.9+s.y*78.2),r2=az(I*39.3+s.z*11.7),r3=az(I*7.7+s.w*51.3);float lo=clamp(F*1.75-.75,0.,1.),hi=clamp(F*1.75,0.,1.);
        vec3 P[3];for(int i=0;i<3;i++){float x=(q.x+.5)*11.+float(i)-1.,v=mix(lo,hi,clamp(x/11.,-.09,1.09));float a=6.283*fract(s.y+I*.618)+(r3>.5?1.:-1.)*(1.+1.2*r1)*v,y=mix(.12+2.*fract(s.z+I*.37),.12+2.*az(r2*91.),v*.7);float T=floor(t*17.+s.x*9.),j=az(floor(x+.5)*3.1+T*1.7+s.y*40.)-.5,l=az(floor(x+.5)*5.3+T*2.9+s.z*40.)-.5;
          l*=min(1.,(hi-lo)*2.);y+=j*min(1.,(hi-lo)*2.)*.15*(mod(floor(x+.5),2.)<.5?1.:-1.)+.05*sin(v*9.+T);float R=.3+.42*sqrt(max(0.,1.-pow((y-.72)/.78,2.)));R=max(R,.74*sqrt(max(0.,1.-pow((y-1.72)/.72,2.))));P[i]=(modelViewMatrix*vec4(cos(a)*(R+.05+l*.09),y,sin(a)*(R+.05+l*.09),1.)).xyz;}
        vec2 T=P[2].xy-P[0].xy;T/=max(length(T),1e-4);float S=length(modelMatrix[1].xyz);m=vec4(P[1],1.);m.xy+=vec2(-T.y,T.x)*q.y*S*(.1+.07*s.y)*(1.-pow(abs(q.x*2.),3.)*.8)*step(F,1.)*(.55+.45*az(floor(t*21.)+s.x*30.));z=vec3(s.z>.42?1.:0.,q.x,0.);`,
    f: `float d=1.-abs(u.y);vec3 C=mix(vec3(.62,.35,1.),vec3(.1,.62,1.),z.x);k=vec4(mix(C*.62,C,smoothstep(.12,.3,d)),smoothstep(0.,.42,d)*.95);k.rgb=mix(k.rgb,mix(C,vec3(1.),.55),smoothstep(.42,.54,d));k.rgb=mix(k.rgb,vec3(1.),smoothstep(.62,.72,d));` },
  // Un remolino de billetes que se curvan al girar alrededor, con monedas que saltan entre ellos
  billetes: { n: 30, k: 5, v: `if(s.w>.3){w=0.;float h=fract(t*.085+s.x),y=.08+h*2.45,a=s.y*6.283+t*(1.15+.35*s.z)+h*3.;float R=.86+.16*s.z+.1*sin(h*9.),l=.2+.45*sin(t*1.3+s.x*20.),W=sin(q.x*5.5-t*7.+s.x*30.)*.045;vec4 O=modelViewMatrix*vec4(0.,y,0.,1.),M=modelViewMatrix*vec4(cos(a)*R,y,sin(a)*R,1.);float S=length(modelMatrix[1].xyz);
        float e=smoothstep(0.,.07,h)*(1.-smoothstep(.93,1.,h));e*=1.-step(O.z,M.z)*smoothstep(.72,.86,y)*(1.-smoothstep(1.98,2.1,y))*(1.-smoothstep(.5,.78,abs(M.x-O.x)/S));a+=q.x*.64*e/R;R+=W+q.y*.31*e*sin(l);m=modelViewMatrix*vec4(cos(a)*R,y+q.x*.2*e+q.y*.31*e*cos(l)+W*.5,sin(a)*R,1.);z=vec3(.86+W*3.2,0.,0.);}
      else{w=1.;${PUNTO('float k=fract(t*.62+s.x);float a=s.y*6.283+t*.5;c=vec3(cos(a)*.98,.12+2.6*k*(1.-k)*(.5+s.z),sin(a)*.98);e=.29*smoothstep(0.,.08,k)*(1.-smoothstep(.92,1.,k));f=cos(t*6.+s.x*30.);z=vec3(abs(f));')}}`,
    f: `if(w>.5){float r=length(u),d=1.-r;k=vec4(r<.62?vec3(1.,.87,.32):vec3(1.,.72,.13),1.);if(r<.62&&abs(u.x+.1)<.13&&abs(u.y)<.36)k.rgb=vec3(1.,.97,.75);borde(k,d,.13);}
      else{vec2 p=vec2(abs(u.x)*2.06,abs(u.y));float d=min(2.06-p.x,1.-p.y);k=vec4(vec3(.33,.79,.47)*z.x,1.);if(d>.2&&d<.29)k.rgb=vec3(.82,.98,.84)*z.x;vec2 o=vec2(u.x*2.06,u.y);if(length(o)<.52)k.rgb=vec3(.9,1.,.86)*z.x;if(length(o-vec2(.16,-.03))<.26)k.rgb=vec3(.5,.29,.14);if(length(o+vec2(.13,0.))<.3)k.rgb=vec3(.63,.38,.19);if(length(o-vec2(-.21,.07))<.06||length(o-vec2(-.05,.07))<.06||length(o-vec2(-.13,-.09))<.06)k.rgb=vec3(.2,.1,.04);if(p.x>1.28&&p.x<1.5&&p.y<.3)k.rgb=vec3(.82,.98,.84)*z.x;borde(k,d,.12);}` },
  // Un velo de energía en 3D que lo envuelve entero, dos cintas que lo recorren en espiral y destellos
  energia: { n: 26, k: 14, funda: [0.13, 1.6, 0.06, 3.7], v: `if(q.z<1.5){w=2.;float h=fract(t*.3+q.z*.5),v=clamp(h*1.5-.5+(q.x+.5)*.5,0.,1.),a=v*9.+t*1.2+q.z*3.1416,y=.05+v*2.35,R=.9-.16*v+.05*sin(v*20.+t*5.),b=.3*sin(3.14159*v)*max(0.,1.-pow(abs(q.x*2.),3.));vec4 O=modelViewMatrix*vec4(0.,y,0.,1.),M=modelViewMatrix*vec4(cos(a)*R,y,sin(a)*R,1.);b*=1.-smoothstep(-.1,.25,(M.z-O.z)/length(modelMatrix[1].xyz))*smoothstep(.82,1.05,y)*(1.-smoothstep(2.05,2.2,y));m=modelViewMatrix*vec4(cos(a)*R,y+q.y*b,sin(a)*R,1.);z=vec3(v,0.,0.);}
      else{w=0.;${PUNTO('float k=fract(t*(.35+.3*s.w)+s.x);float a=s.y*6.283;float R=.75+.4*s.z;c=vec3(cos(a)*R,.05+k*2.5,sin(a)*R);e=(.13+.13*s.w)*sin(k*3.1416);z=vec3(k);g=t+s.x*6.;')}}`,
    f: `vec3 A=vec3(.05,.80,.76),B=vec3(.70,1.,.28);if(w>3.5){float v=z.y,d=1.-abs(z.x),l=lic(u.x*6.28319,v),L=l*(.35+.65*z.z),e=smoothstep(.0,.05,1.-l),h=d+.26*(L*e-.3)*smoothstep(.0,.35,d);vec3 C=mix(A,B,smoothstep(.1,.85,v));
        k.rgb=mix(C,vec3(1.),.4);k.rgb=mix(k.rgb,vec3(1.),paso(.56,h)*(1.-paso(.68,h)));k.rgb=mix(k.rgb,C,paso(.68,h));k.rgb=mix(k.rgb,mix(vec3(.02,.52,.55),vec3(.28,.66,.12),v),paso(.9,h));
        float F=l*(.25+.95*z.z),c=paso(.62,F)*(1.-smoothstep(.985,1.,l));
        k.a=w<4.5?mix(.42,.92,smoothstep(.3,.66,h)):mix(.0,.93,smoothstep(.42,.66,h));if(w>4.5&&c>0.){float q=c*(1.-smoothstep(.27,.36,v)*(1.-smoothstep(.66,.74,v)))*.5;k.rgb=mix(mix(C,vec3(1.),paso(.78,F)*.7),k.rgb,max(k.a,1.-c));k.a=max(k.a,q);}k.a*=smoothstep(.03,.2,v);}
      else if(w>1.5){float d=1.-abs(u.y);k=vec4(mix(mix(A,B,z.x),vec3(1.),smoothstep(.45,.8,d)),smoothstep(0.,.35,d));}
      else{vec2 p=abs(u);float d=.5-(sqrt(p.x)+sqrt(p.y))*.6;k=vec4(mix(B,vec3(1.),smoothstep(.0,.2,d)),smoothstep(-.02,.05,d));}` },
};
// La funda: una superficie cerrada alrededor del animal, con lenguas que nacen pegadas al cuerpo y suben abriéndose hacia fuera.
// Se dibuja en dos mitades: la de detrás (w = 4) antes que las chispas y la de delante (w = 5) después, casi transparente por el centro.
//   X.x cuánto salen las lenguas · X.y lo deprisa que suben · X.z cuánto se mece la punta · X.w cuántas caben de abajo arriba
// Las filas de la malla suben con las lenguas (12 por lengua), así que sus filos salen siempre limpios.
const LENGUA = `uniform vec4 X;float fas(float a){return .42*sin(a*2.+.6+t*.2)+.24*sin(a*3.-1.3+t*.5);}float lic(float a,float v){return fract(v*X.w-t*X.y+fas(a));}`;
const FUNDA = `float gr(float a){float g=.5+.5*sin(a*4.+t*1.3+1.4*sin(a*2.-t*.6));return g*g;}
vec3 pie(float a,float v,float f,float K){float L=pow(max(f,1e-4)/.75,1.5);L=(f<.75?L:1.-smoothstep(.75,1.,f))*K;float x=max(1e-4,(v-.34)/.66);float r=mix(.62,1.,smoothstep(-.05,.4,v))*max(0.,1.-pow(max(x,1e-4),mix(1.8,2.2,step(3.3,X.w))));
float q=smoothstep(.05,.3,v)*(1.-smoothstep(.7,1.,v));r+=X.x*L*(.3+gr(a))*q;float y=.02+2.95*v+X.x*1.5*L*q+(.1*sin(t*5.3)+.06*sin(t*8.7+1.))*smoothstep(.75,1.,v);
return vec3(sin(a)*r+X.z*sin(t*3.1-v*5.)*v*v*v*1.6,y,cos(a)*r+X.z*cos(t*2.3-v*4.)*v*v*v*1.2);}`;
const auraMat = new Map(), auraGeo = new Map();
/** El aura, lista para colgar del animal, o null. */
export function aura(id) {
  const A = Object.hasOwn(AURAS, id || '') && AURAS[id]; if (!A) return null;
  let m = auraMat.get(id);
  if (!m) {
    m = new THREE.ShaderMaterial({
      uniforms: { t: T, X: { value: new THREE.Vector4(...(A.funda || [0, 0, 0, 0])) } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `${VER}${A.funda ? LENGUA + FUNDA : ''}void main(){vec3 q=position;u=q.xy*2.;z=vec3(0.);w=0.;vec4 m;${A.funda ? `if(q.z<-.5){float a=q.x*6.28319,T=t*X.y,B=floor(-T*8.),J=B/8.-.67+q.y,V=clamp((J-fas(a)+T)/X.w,0.,1.),v=min(V,.985);w=q.z>-1.5?4.:5.;vec3 P=pie(a,v,0.,0.),n=cross(pie(a+.03,v,0.,0.)-P,pie(a,v+.012,0.,0.)-P)+vec3(0.,1e-6,0.);float F=fract(J+1e-3);if(V<=0.||V>=1.)F=lic(a,V);m=modelViewMatrix*vec4(pie(a,V,F,1.),1.);n=normalize((modelViewMatrix*vec4(n*1e3,0.)).xyz);u=vec2(q.x,v);z=vec3(dot(n,normalize(-m.xyz)),V,gr(a));gl_Position=projectionMatrix*m;return;}` : ''}${A.v}gl_Position=projectionMatrix*m;}`,
      fragmentShader: `${PIN}${A.funda ? LENGUA : ''}float az2(float x){return fract(sin(x*12.7)*437.585);}void main(){vec4 k=vec4(0.);${A.funda ? 'if(w>3.5&&(w<4.5)==(z.x>0.))discard;' : ''}${A.f}if(!(k.a>.02))discard;gl_FragColor=k;}`,
    });
    m.userData = { keep: true, outlineParameters: { visible: false } }; auraMat.set(id, m);
  }
  // Las piezas: «n» rectángulos partidos en «k» tramos a lo largo, para que puedan doblarse
  const K = A.k || 1, cl = A.n + '-' + K + (A.funda || ''); let g = auraGeo.get(cl);
  if (!g) {
    const P = [], S = [], I = [], no = [], az = (i, j) => (0.5 + (i + 1) * [0.8566749, 0.7338919, 0.6287067, 0.5385973][j]) % 1;   // repartidas por igual
    const NA = 44, NV = A.funda ? Math.ceil((A.funda[3] + 1.4) * 8) + 1 : 0, funda = (n) => { if (!A.funda) return; const o = P.length / 3; for (let i = 0; i <= NA; i++) for (let j = 0; j <= NV; j++) { P.push(i / NA - 0.5, j / 8, n); no.push(0, 0, 1); S.push(0, 0, 0, 0); if (i < NA && j < NV) { const a = o + i * (NV + 1) + j, b = a + NV + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } } };
    funda(-1); const base = P.length / 3;
    for (let i = 0; i < A.n; i++) for (let j = 0; j <= K; j++) {
      for (const y of [-0.5, 0.5]) { P.push(j / K - 0.5, y, i); no.push(0, 0, 1); S.push(az(i, 0), az(i, 1), az(i, 2), az(i, 3)); }
      if (j < K) { const b = base + (i * (K + 1) + j) * 2; I.push(b, b + 2, b + 3, b, b + 3, b + 1); }
    }
    funda(-2);
    g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3)); g.setAttribute('s', new THREE.Float32BufferAttribute(S, 4)); g.setIndex(I);
    g.userData.keep = true; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.5, 0), 2.4); g.boundingBox = new THREE.Box3(new THREE.Vector3(-0.5, 0, -0.5), new THREE.Vector3(0.5, 2, 0.5)); auraGeo.set(cl, g);
  }
  const o = new THREE.Mesh(g, m); o.name = 'aura'; o.userData.aura = 1; o.renderOrder = 3; o.raycast = () => {};
  return o;
}
export { destello, TINTA, cremallera, TORSO, osc };

// CoCo Party: los animales (cabeza, orejas, cuernos, cola y alas) y los agujeros por donde salen de los gorros y de la ropa.
// Cada animal dice qué le sobresale; los agujeros se calculan solos con cualquier gorro o prenda (agujeros, abajo).
import * as THREE from './vendor/three.module.min.js';
import { toon, flat, mesh, G } from './scene.js';

const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z), lisa = (c) => toon(c, { outline: false });
const par = (f) => { for (const s of [-1, 1]) f(s); };

export const PELO = {
  perro: { fur: '#eba04c', lite: '#fff0d9', dark: '#2a1d14' },
  gato: { fur: '#9ba3ae', lite: '#f4f5f7', dark: '#2b2e35' },
  rana: { fur: '#6cc24a', lite: '#d8f5a4', dark: '#24501d' },
  pato: { fur: '#fbfbf4', lite: '#ffffff', dark: '#2b2b2b', beak: '#ff9f1c', pata: '#ff9f1c' },
  mapache: { fur: '#8d949c', lite: '#eef0f3', dark: '#2b2f37' },
  capibara: { fur: '#b07f52', lite: '#d2a878', dark: '#6b4629', mano: '#6b4629', brazo: 1 },
  cabra: { fur: '#f4ecdc', lite: '#e6d3bd', dark: '#2a2430', horn: '#cdb48d', horn2: '#9c7f55', beard: '#d9c4a4' },
  zorro: { fur: '#f0762e', lite: '#fff3e2', dark: '#3a211c', mano: '#3a211c' },
  panda: { fur: '#fbfbf8', lite: '#ffffff', dark: '#262833', mano: '#262833' },
  mono: { fur: '#8f5c3a', lite: '#f3cda2', dark: '#3b2417', mano: '#f3cda2', brazo: 1 },
  tiburon: { fur: '#5d8db3', lite: '#f1f7fb', dark: '#22384a' },
  dragon: { fur: '#22a384', lite: '#ffdf94', dark: '#0f4a3f', horn: '#fff1c9' },
  cabraoro: { fur: '#ffcb3d', lite: '#ffe7a3', dark: '#6b420a', horn: '#fff6d6', horn2: '#e0a31c', beard: '#ffb51f' },
  pinguino: { fur: '#33416b', lite: '#ffffff', dark: '#1b2340', beak: '#ff9f2e', pata: '#ff9f2e', oro: '#ffc93a' },
  flamenco: { fur: '#ff86ad', lite: '#ffd3e0', dark: '#2d2333', beak: '#ffe3b8', pata: '#f0608f', pluma: '#ff5f92' },
  canguro: { fur: '#cb8a58', lite: '#f8e1c4', dark: '#3b2519', mano: '#5d3a25', brazo: 1 },
  marciano: { fur: '#86dc5c', lite: '#cdf79f', dark: '#101526', luz: '#ffe14d', mancha: '#4fb04a' },
};

// ---------- Formas compartidas ----------
const HECHAS = new Map();
const forma = (k, f) => { let g = HECHAS.get(k); if (!g) { g = f(); g.userData.keep = true; HECHAS.set(k, g); } return g; };
const torno = (l, n = 18) => new THREE.LatheGeometry(l.map(([r, y]) => new THREE.Vector2(r, y)), n);
const OREJA = () => forma('oreja', () => torno([[0.8, -0.16], [0.97, 0], [1, 0.12], [0.9, 0.34], [0.7, 0.56], [0.43, 0.77], [0.2, 0.92], [0.07, 0.985], [0, 1]]));
const PUNTA = () => forma('punta', () => torno([[0, 0.6], [0.7, 0.6], [0.61, 0.69], [0.47, 0.79], [0.24, 0.93], [0.09, 1], [0, 1.02]]));
const ANILLO = () => forma('anillo', () => new THREE.SphereGeometry(1, 12, 6));
/** Cuerda que se estrecha, con las dos puntas redondas. */
export function cuerda(g, mat, pts, radios, nt = 18, nr = 9) {
  const cu = new THREE.CatmullRomCurve3(pts.map((p) => (Array.isArray(p) ? V(...p) : p))), geo = new THREE.TubeGeometry(cu, nt, 1, nr), P = geo.attributes.position, N = geo.attributes.normal;
  const r = (u) => { const x = u * (radios.length - 1), i = Math.min(radios.length - 2, Math.floor(x)); return radios[i] + (radios[i + 1] - radios[i]) * (x - i); };
  for (let i = 0; i <= nt; i++) { const c = cu.getPointAt(i / nt), k = r(i / nt); for (let j = 0; j <= nr; j++) { const o = i * (nr + 1) + j; P.setXYZ(o, c.x + N.getX(o) * k, c.y + N.getY(o) * k, c.z + N.getZ(o) * k); } }
  const a = cu.getPointAt(0), b = cu.getPointAt(1);
  g.add(mesh(geo, mat), mesh(G.sphere, mat, [a.x, a.y, a.z], radios[0] * 0.99), mesh(G.sphere, mat, [b.x, b.y, b.z], radios[radios.length - 1] * 0.99));
}
// Punto de delante de una bola achatada [cx, cy, cz, rx, ry, rz]
const cara = (e, x, y, d = 0) => e[2] + e[5] * Math.sqrt(Math.max(0, 1 - ((x - e[0]) / e[3]) ** 2 - ((y - e[1]) / e[4]) ** 2)) + d;
const linea = (h, mat, e, pts, r = 0.014) => cuerda(h, mat, pts.map(([x, y]) => V(x, y, cara(e, x, y, 0.004))), [r, r], 16, 6);
const bola = (h, mat, e, giro) => h.add(mesh(G.sphere, mat, e.slice(0, 3), e.slice(3), giro));

function ojo(g, x, y, z, sy = 1, r = 0.085) {
  g.add(mesh(G.sphere, lisa('#16161e'), [x, y, z], [r, r * 1.25 * sy, r * 0.6]));
  g.add(mesh(G.sphere, flat('#ffffff'), [x + r * 0.3, y + r * 0.45 * sy, z + r * 0.5], r * 0.32));
}
function mofletes(g, y, z, x = 0.34) {
  const m = flat('#ff9db5', { transparent: true, opacity: 0.75 });
  par((s) => g.add(mesh(G.sphere, m, [s * x, y, z], [0.085, 0.05, 0.03], [0, s * 0.5, 0])));
}

// ---------- Lo que sobresale ----------
// Oreja de pico: p, la base; r: [ancho, alto, fondo]; inc: cuánto se abre. Queda apuntada en sale: bajo un gorro se guarda.
function pico(h, sale, s, p, [rx, L, rz], inc, mats) {
  const o = new THREE.Group(); o.position.set(s * p[0], p[1], p[2]); o.rotation.set(-0.06, 0, -s * inc);
  o.add(mesh(OREJA(), mats[0], [0, 0, 0], [rx, L, rz]));
  if (mats[1]) o.add(mesh(OREJA(), mats[1], [0, L * 0.06, rz * 0.42], [rx * 0.62, L * 0.7, rz * 0.7]));
  if (mats[2]) o.add(mesh(PUNTA(), mats[2], [0, 0, 0], [rx * 1.05, L * 1.02, rz * 1.12]));
  h.add(o); sale.push({ o, L, oreja: 1, r: (t) => { const k = Math.max(0.12, 1 - Math.max(0, t / L) ** 1.35); return [rx * k, rz * k]; } });
}
// Oreja redonda: p, el centro
function redonda(h, sale, s, p, [rx, ry, rz], mats) {
  const o = new THREE.Group(); o.position.set(s * p[0], p[1], p[2]); o.rotation.z = -s * Math.atan2(p[0], p[1]);
  o.add(mesh(G.sphere, mats[0], [0, 0, 0], [rx, ry, rz])); if (mats[1]) o.add(mesh(G.sphere, mats[1], [0, -ry * 0.06, rz * 0.55], [rx * 0.6, ry * 0.6, rz * 0.62]));
  h.add(o); sale.push({ o, L: ry, oreja: 1, r: (t) => { const k = Math.sqrt(Math.max(0.06, 1 - (t / ry) ** 2)); return [rx * k, rz * k]; } });
}

const _r = new THREE.Raycaster(), _e = V(0, 0, 0), _p = V(0, 0, 0);
function golpe(obj, de, dir, lejos) { _r.set(de, dir); _r.ray.origin.x += 0.0031; _r.ray.origin.z += 0.0017;   // un pelín a un lado: justo en la costura de una bola el rayo se cuela
  _r.near = 0; _r.far = lejos; const h = _r.intersectObject(obj, true).find((x) => x.face && !x.object.userData.adorno); if (!h) return null; return { p: h.point, d: h.distance, n: h.face.normal.clone().transformDirection(h.object.matrixWorld) }; }
// ---------- Agujeros de los gorros y de la ropa ----------
// La tela se recorta de verdad alrededor de cada cuerno, aleta, cola o ala, por todos los sitios por donde pasa, y el borde se remata con un ribete.
// Distancia de un punto a lo que sobresale (negativa, si está dentro)
function lejos(q) {
  if (q.aleta) {
    q.o.updateMatrix(); const M = q.o.matrix.clone().invert(), p = V(0, 0, 0), cur = (a, b, c, t) => (1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * c, T = [];
    for (let i = 0; i <= 24; i++) { const y = -0.1 + 0.66 * i / 24, en = (Y, X) => { let a = 0, b = 1; for (let k = 0; k < 18; k++) { const m = (a + b) / 2; if ((cur(...Y, m) < y) === (Y[0] < Y[2])) a = m; else b = m; } return cur(...X, a); }; T.push([en([-0.1, 0.36, 0.56], [-0.25, -0.14, 0.24]), en([-0.1, 0.3, 0.56], [0.22, 0.1, 0.24])]); }
    return (x, y, z) => { p.set(x, y, z).applyMatrix4(M); const u = Math.min(24, Math.max(0, (p.y + 0.1) / 0.66 * 24)), i = Math.min(23, Math.floor(u)), k = u - i, f = T[i][0] + (T[i + 1][0] - T[i][0]) * k, b = T[i][1] + (T[i + 1][1] - T[i][1]) * k, X = -p.z, dx = Math.max(f - X, X - b) - 0.012, dz = Math.abs(p.x) - 0.047, dy = Math.max(0, p.y - 0.572, -0.1 - p.y); return dx > 0 || dz > 0 || dy > 0 ? Math.hypot(Math.max(dx, 0), Math.max(dz, 0), dy) : Math.max(dx, dz); };
  }
  const m = q.m ? q.m.position : V(0, 0, 0), P = q.pts.map((p) => p.clone().add(m)), R = q.r;
  return (x, y, z) => { let d = 9; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, t = Math.min(1, Math.max(0, ((x - a.x) * ux + (y - a.y) * uy + (z - a.z) * uz) / (ux * ux + uy * uy + uz * uz))), e = Math.hypot(x - a.x - ux * t, y - a.y - uy * t, z - a.z - uz * t) - R[i] - (R[i + 1] - R[i]) * t; if (e < d) d = e; } return d; };
}
// Quita de una malla lo que quede a menos de «mar» de la pieza. Devuelve la forma nueva y los trocitos de borde, o null si no la toca.
function muerde(c, dist, mar) {
  const g = c.geometry, P = g.attributes.position, N = g.attributes.normal, I = g.index, M = c.matrixWorld; if (!g.boundingSphere) g.computeBoundingSphere();
  const bs = g.boundingSphere.clone().applyMatrix4(M); if (dist(bs.center.x, bs.center.y, bs.center.z) - mar > bs.radius) return null;
  const e = M.elements, pos = [], nor = [], idx = [], seg = []; let tocado = false;
  const nuevo = (l) => { const [x, y, z] = l, W = [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]]; return { l, W, d: dist(...W) - mar, id: -1 }; };
  const V0 = []; for (let i = 0; i < P.count; i++) V0.push(nuevo([P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i)]));
  const entre = (a, b, t) => nuevo(a.l.map((v, i) => v + (b.l[i] - v) * t)), pon = (v) => { if (v.id < 0) { v.id = pos.length / 3; pos.push(v.l[0], v.l[1], v.l[2]); nor.push(v.l[3], v.l[4], v.l[5]); } idx.push(v.id); };
  const L = (a, b) => Math.hypot(a.W[0] - b.W[0], a.W[1] - b.W[1], a.W[2] - b.W[2]);
  const tri = (a, b, c, k) => {
    const la = L(b, c), lb = L(c, a), lc = L(a, b), lm = Math.max(la, lb, lc), dm = Math.min(a.d, b.d, c.d);
    if (dm > lm * 0.6) { pon(a); pon(b); pon(c); return; }
    if (lm > 0.045 && k < 14) { if (lm === la) { const m = entre(b, c, 0.5); tri(a, b, m, k + 1); tri(a, m, c, k + 1); } else if (lm === lb) { const m = entre(c, a, 0.5); tri(a, b, m, k + 1); tri(m, b, c, k + 1); } else { const m = entre(a, b, 0.5); tri(a, m, c, k + 1); tri(m, b, c, k + 1); } return; }
    const v = [a, b, c], q = [], s = []; if (dm >= 0) { pon(a); pon(b); pon(c); return; }
    tocado = true; for (let i = 0; i < 3; i++) { const x = v[i], y = v[(i + 1) % 3]; if (x.d >= 0) q.push(x); if ((x.d >= 0) !== (y.d >= 0)) { const m = entre(x, y, x.d / (x.d - y.d)); q.push(m); s.push(m.W); } }
    for (let i = 1; i < q.length - 1; i++) { pon(q[0]); pon(q[i]); pon(q[i + 1]); } if (s.length === 2) seg.push(s);
  };
  const n = I ? I.count : P.count; for (let i = 0; i < n; i += 3) tri(V0[I ? I.getX(i) : i], V0[I ? I.getX(i + 1) : i + 1], V0[I ? I.getX(i + 2) : i + 2], 0);
  if (!tocado) return null;
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); o.setIndex(idx); return { o, seg, r: bs.radius };
}
// Une los trocitos de borde en vueltas y hace con cada una un cordón
function cordones(seg, gr) {
  const S = seg.slice(), sal = [], cerca = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  while (S.length) {
    const l = [...S.pop()];
    for (const fin of [1, 0]) for (;;) { const p = fin ? l[l.length - 1] : l[0]; let b = -1, bd = 0.012, k = 0; S.forEach((s, i) => { for (const j of [0, 1]) { const d = cerca(p, s[j]); if (d < bd) { bd = d; b = i; k = j; } } }); if (b < 0) break; const o = S.splice(b, 1)[0][1 - k]; if (cerca(p, o) > 1e-5) fin ? l.push(o) : l.unshift(o); }
    let largo = 0; for (let i = 1; i < l.length; i++) largo += cerca(l[i], l[i - 1]); if (largo < 0.07) continue;
    const cierra = cerca(l[0], l[l.length - 1]) < 0.03 && largo > 0.15; let Q = [l[0]]; for (const p of l) if (cerca(p, Q[Q.length - 1]) > 0.03) Q.push(p); if (cierra && cerca(Q[0], Q[Q.length - 1]) < 0.02) Q.pop(); if (Q.length < 3) continue;
    for (let v = 0; v < 2; v++) Q = Q.map((p, i) => { const a = Q[i - 1] || (cierra ? Q[Q.length - 1] : p), b = Q[i + 1] || (cierra ? Q[0] : p); return p.map((x, j) => x * 0.5 + (a[j] + b[j]) * 0.25); });
    sal.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Q.map((p) => V(...p)), cierra), Math.min(40, Math.max(8, Math.round(largo / 0.035))), gr, 6, cierra));
  }
  return sal;
}
const CORTES = new Map();   // cada animal con cada gorro o prenda se recorta una sola vez
/** Abre en o (un gorro o una prenda) los agujeros de lo que sobresale (sale) y cuelga los ribetes de g. */
export function agujeros(g, sale, o, color, clave) {
  o.updateMatrixWorld(true); let C = CORTES.get(clave);
  if (!C) {
    C = { sube: [], geo: [], cor: [] };
    for (const q of sale) {   // lo que quedaría tapado por un gorro alto asoma un poco más
      let mas = 0; const s = V(0, 0, 0);
      if (q.o) { q.o.updateMatrix(); const eje = V(0, 1, 0).applyQuaternion(q.o.quaternion).normalize(), LL = q.L + 0.6, h = golpe(o, _p.copy(q.o.position).addScaledVector(eje, LL), _e.copy(eje).negate(), LL); if (h) mas = Math.min(0.24, Math.max(0, Math.min(q.L * 0.78, q.ve ?? 0.3) - (q.L - LL + h.d))); s.copy(eje).multiplyScalar(mas); q.o.position.add(s); }
      else if (q.m) { const n = q.pts.length - 1, eje = q.pts[n].clone().sub(q.pts[n - 3]).normalize(), h = golpe(o, _p.copy(q.pts[n]).addScaledVector(eje, 0.7), _e.copy(eje).negate(), 1.2); if (h) mas = Math.min(0.36, Math.max(0, 0.3 - (h.d - 0.7))); s.copy(eje).multiplyScalar(mas); q.m.position.add(s); }
      C.sube.push(s);
    }
    const D = sale.map(lejos), dist = (x, y, z) => { let d = 9; for (const f of D) d = Math.min(d, f(x, y, z)); return d; };
    o.traverse((c) => { if (!c.isMesh) return; const m = muerde(c, dist, 0.016); C.geo.push(m && m.o); if (m) { m.o.userData.keep = true; if (m.r > 0.2) for (const t of cordones(m.seg, 0.019)) { t.userData.keep = true; C.cor.push(t); } } });
    CORTES.set(clave, C);
  } else sale.forEach((q, i) => (q.o ? q.o.position : q.m ? q.m.position : V(0, 0, 0)).add(C.sube[i]));
  let i = 0; o.traverse((c) => { if (c.isMesh) { const x = C.geo[i++]; if (x) c.geometry = x; } });
  const mat = toon(color, { thick: 0.003 }); for (const t of C.cor) g.add(mesh(t, mat));
}

// ---------- Cabezas ----------
// Devuelven dónde se enganchan gorros y gafas. top: lo alto · cr: la bola del cráneo · sale: lo que sobresale · pelo: lo que se aplasta bajo un gorro
// lado: orejas de los lados (los cascos las tapan) · ab: tamaño y sitio de los gorros abiertos (corona, fiesta) · banda: hacia dónde se inclina la diadema de los cascos
const CABEZA = {
  perro(h, c, fur, lite, dark, sale) {
    bola(h, fur, [0, 0, 0, 0.62, 0.56, 0.56]); bola(h, lite, [0, -0.13, 0.4, 0.3, 0.2, 0.22]); bola(h, dark, [0, -0.06, 0.6, 0.075, 0.06, 0.06]);
    par((s) => { pico(h, sale, s, [0.285, 0.36, -0.03], [0.175, 0.33, 0.12], 0.36, [fur, lite]); bola(h, lite, [s * 0.17, 0.22, 0.49, 0.045, 0.045, 0.045]); ojo(h, s * 0.19, 0.07, 0.5); });
    mofletes(h, -0.08, 0.42);
    return { top: 0.52, eyeY: 0.07, eyeZ: 0.53, eyeX: 0.19, r: 0.62, cr: [0, 0, 0, 0.62, 0.56, 0.56], ab: [0.78, 0], banda: -0.42 };
  },
  gato(h, c, fur, lite, dark, sale) {
    bola(h, fur, [0, 0, 0, 0.66, 0.54, 0.56]); bola(h, toon('#ff8fa8'), [0, -0.06, 0.55, 0.05, 0.04, 0.04]);
    par((s) => { bola(h, lite, [s * 0.09, -0.14, 0.45, 0.14, 0.11, 0.12]); pico(h, sale, s, [0.33, 0.33, -0.02], [0.2, 0.34, 0.12], 0.32, [fur, toon('#ffc2cf')]); h.add(mesh(G.box, dark, [s * 0.2, 0.2, 0.5], [0.17, 0.035, 0.04], [0, 0, s * 0.35])); ojo(h, s * 0.2, 0.07, 0.5, 0.55); });
    return { top: 0.5, eyeY: 0.07, eyeZ: 0.53, eyeX: 0.2, r: 0.66, cr: [0, 0, 0, 0.66, 0.54, 0.56], ab: [0.8, 0], banda: -0.42 };
  },
  rana(h, c, fur, lite, dark, sale) {
    const J = [0, -0.07, 0, 0.6, 0.42, 0.53], P = [0, -0.165, 0.04, 0.535, 0.31, 0.5];
    bola(h, fur, J); bola(h, fur, [0, 0.12, -0.05, 0.48, 0.4, 0.45]); bola(h, lite, P);
    par((s) => { bola(h, fur, [s * 0.27, 0.33, 0.15, 0.195, 0.195, 0.19]); bola(h, toon('#ffffff'), [s * 0.275, 0.355, 0.265, 0.135, 0.135, 0.09]); ojo(h, s * 0.265, 0.355, 0.345, 0.9, 0.075); bola(h, lisa(c.dark), [s * 0.055, 0.045, cara(J, s * 0.055, 0.045), 0.018, 0.013, 0.012]); });
    // Sonrisa ancha, pegada a la cara y con los extremos hacia arriba
    const S = [[-0.335, 0.005], [-0.27, -0.062], [-0.15, -0.105], [0, -0.12], [0.15, -0.105], [0.27, -0.062], [0.335, 0.005]], z = (x, y) => Math.max(cara(J, x, y), cara(P, x, y));
    cuerda(h, lisa(c.dark), S.map(([x, y]) => V(x, y, z(x, y) + 0.003)), [0.013, 0.02, 0.013], 22, 6); mofletes(h, -0.02, 0.4, 0.42);
    return { top: 0.55, eyeY: 0.355, eyeZ: 0.37, eyeX: 0.27, r: 0.5, cr: [0, 0.42, -0.12, 0.47, 0.35, 0.43], ab: [0.72, -0.09], banda: -0.45, conGorro: { top: 0.66, lleno: [0, 0.2, -0.08, 0.49, 0.5, 0.46] } };
  },
  pato(h, c, fur, lite, dark, sale, pelo) {
    const pi = toon(c.beak); bola(h, fur, [0, 0, 0, 0.56, 0.56, 0.54]); bola(h, pi, [0, -0.1, 0.52, 0.25, 0.09, 0.2]); bola(h, pi, [0, -0.17, 0.48, 0.21, 0.07, 0.17]);
    for (const [x, l, g] of [[0.02, 0.24, -0.35], [-0.03, 0.17, 0.25]]) { const m = mesh(OREJA(), fur, [x, 0.52, 0], [0.065, l, 0.055], [0, 0, g]); h.add(m); pelo.push(m); }
    par((s) => ojo(h, s * 0.18, 0.12, 0.47)); mofletes(h, -0.02, 0.43, 0.3);
    return { top: 0.54, eyeY: 0.12, eyeZ: 0.5, eyeX: 0.18, r: 0.56, cr: [0, 0, 0, 0.56, 0.56, 0.54] };
  },
  mapache(h, c, fur, lite, dark, sale) {
    bola(h, fur, [0, 0, 0, 0.64, 0.55, 0.56]); bola(h, dark, [0, 0.07, 0.34, 0.46, 0.14, 0.26]); bola(h, lite, [0, -0.14, 0.42, 0.22, 0.16, 0.2]); bola(h, dark, [0, -0.09, 0.6, 0.06, 0.05, 0.05]);
    par((s) => { redonda(h, sale, s, [0.36, 0.45, -0.04], [0.165, 0.17, 0.075], [fur, dark]); bola(h, lite, [s * 0.18, 0.24, 0.48, 0.11, 0.04, 0.04]); ojo(h, s * 0.19, 0.08, 0.55); });
    return { top: 0.52, eyeY: 0.08, eyeZ: 0.58, eyeX: 0.19, r: 0.64, cr: [0, 0, 0, 0.64, 0.55, 0.56], ab: [0.85, 0], banda: -0.42 };
  },
  capibara(h, c, fur, lite, dark, sale) {
    // Hocico cuadrado y alto, nariz ancha, párpados tranquilos y dos dientes
    const B = [0, -0.15, 0.4, 0.35, 0.24, 0.345], ne = lisa('#2f1d12');
    bola(h, fur, [0, 0.02, -0.02, 0.55, 0.5, 0.56]); bola(h, toon('#966840'), [0, 0.2, -0.1, 0.42, 0.335, 0.42]);
    bola(h, fur, [0, -0.02, 0.38, 0.365, 0.29, 0.35]); bola(h, lite, B); bola(h, dark, [0, 0.1, 0.645, 0.155, 0.08, 0.09]);
    par((s) => {
      bola(h, ne, [s * 0.068, 0.1, 0.725, 0.03, 0.026, 0.016]); redonda(h, sale, s, [0.34, 0.42, -0.14], [0.1, 0.105, 0.06], [fur, dark]);
      bola(h, lisa('#16161e'), [s * 0.29, 0.175, 0.43, 0.08, 0.09, 0.048]); h.add(mesh(G.sphere, flat('#ffffff'), [s * 0.29 + 0.022, 0.165, 0.476], 0.022)); bola(h, fur, [s * 0.29, 0.25, 0.425, 0.105, 0.065, 0.075], [0, 0, -s * 0.12]); bola(h, lisa('#7d5432'), [s * 0.29, 0.2, 0.468, 0.095, 0.013, 0.026], [0, 0, -s * 0.12]);
      h.add(mesh(G.box, lisa('#fffdf5'), [s * 0.036, -0.232, cara(B, 0.03, -0.232, 0.0)], [0.062, 0.085, 0.03], [0.3, 0, 0]));
      linea(h, ne, B, [[0, -0.185], [s * 0.07, -0.2], [s * 0.15, -0.185], [s * 0.2, -0.145]], 0.012);
    });
    linea(h, ne, B, [[0, -0.05], [0, -0.12], [0, -0.185]], 0.011); mofletes(h, -0.03, 0.385, 0.4);
    return { top: 0.48, eyeY: 0.215, eyeZ: 0.59, eyeX: 0.27, r: 0.58, cr: [0, 0.02, -0.02, 0.55, 0.5, 0.56], ab: [0.85, 0], banda: -0.3 };
  },
  cabra(h, c, fur, lite, dark, sale, pelo, lado) {
    // Hocico largo hacia abajo, orejas caídas, cuernos grandes curvados hacia atrás y perilla que nace de la barbilla
    bola(h, fur, [0, 0.06, -0.04, 0.48, 0.48, 0.47]);
    const m = new THREE.Group(); m.position.set(0, -0.16, 0.3); m.rotation.x = 0.42;
    bola(m, fur, [0, 0, 0.04, 0.25, 0.24, 0.34]); bola(m, lite, [0, -0.02, 0.26, 0.2, 0.17, 0.14]);
    m.add(mesh(G.cone, dark, [0, 0.07, 0.37], [0.065, 0.05, 0.03], [PI / 2 + 0.1, 0, PI]), mesh(G.box, dark, [0, -0.06, 0.38], [0.018, 0.07, 0.018]), mesh(new THREE.TorusGeometry(0.075, 0.013, 6, 14, PI * 0.75), dark, [0.02, -0.06, 0.375], 1, [0, 0, PI + 0.55]));
    const ba = toon(c.beard);   // la base queda dentro de la barbilla, así que no hay hueco
    for (const [x, z, r, l, g, a] of [[0, 0.24, 0.105, 0.29, 0, -0.16], [-0.062, 0.2, 0.075, 0.21, 0.26, -0.05], [0.062, 0.2, 0.075, 0.21, -0.26, -0.05]]) m.add(mesh(OREJA(), ba, [x, -0.125, z], [r, l, r * 0.8], [PI - 0.42 + a, 0, g]));
    h.add(m);
    par((s) => {
      const o = new THREE.Group(); o.position.set(s * 0.4, 0.04, 0.02); o.rotation.set(0, s * -0.3, s * -0.5);
      bola(o, fur, [s * 0.18, 0, 0, 0.26, 0.08, 0.12]); bola(o, toon('#f4b6c2'), [s * 0.2, -0.004, 0.04, 0.17, 0.05, 0.075]); h.add(o); lado.push(o);
      const pts = [], r = [], N = 12;   // en anillos: sale por los lados, sube y se curva hacia atrás
      for (let i = 0; i < N; i++) { const t = i / (N - 1), a = t * 2.6, p = V(s * (0.27 + t * 0.2), 0.36 + Math.sin(a) * 0.34, 0.1 - (1 - Math.cos(a)) * 0.3); pts.push(p); r.push(0.13 * (1 - t * 0.7)); h.add(mesh(G.sphere, toon(i % 2 ? c.horn2 : c.horn), [p.x, p.y, p.z], r[i])); }
      sale.push({ pts, r }); ojo(h, s * 0.18, 0.12, 0.41);
    });
    mofletes(h, -0.02, 0.4, 0.32);
    return { top: 0.52, eyeY: 0.12, eyeZ: 0.44, eyeX: 0.18, r: 0.5, cr: [0, 0.06, -0.04, 0.48, 0.48, 0.47], ab: [0.5, 0], banda: -0.5, caen: 1 };
  },
  zorro(h, c, fur, lite, dark, sale) {
    bola(h, fur, [0, 0.02, 0, 0.535, 0.48, 0.51]);
    par((s) => {
      bola(h, lite, [s * 0.17, -0.145, 0.055, 0.3, 0.235, 0.425], [0, 0, s * 0.42]);   // mofletes finos, pegados a la cara
      for (const [x, y, z, r, l, g, m] of [[0.36, -0.06, 0.03, 0.14, 0.27, 1.95, fur], [0.33, -0.12, 0.08, 0.13, 0.25, 2.2, lite]]) h.add(mesh(OREJA(), m, [s * x, y, z], [r, l, r], [0, 0, -s * g]));
      pico(h, sale, s, [0.3, 0.3, -0.03], [0.195, 0.47, 0.12], 0.3, [fur, lite, dark]);
      ojo(h, s * 0.19, 0.08, 0.475);
    });
    bola(h, fur, [0, -0.05, 0.43, 0.165, 0.13, 0.235]); bola(h, lite, [0, -0.13, 0.44, 0.15, 0.085, 0.215]); bola(h, dark, [0, -0.035, 0.665, 0.062, 0.052, 0.048]);
    return { top: 0.48, eyeY: 0.08, eyeZ: 0.51, eyeX: 0.19, r: 0.54, cr: [0, 0.02, 0, 0.535, 0.48, 0.51], ab: [0.74, 0], banda: -0.42 };
  },
  panda(h, c, fur, lite, dark, sale) {
    bola(h, fur, [0, 0, 0, 0.67, 0.57, 0.57]);
    par((s) => {
      redonda(h, sale, s, [0.46, 0.43, -0.03], [0.18, 0.185, 0.1], [dark]); bola(h, dark, [s * 0.23, 0.05, 0.43, 0.15, 0.19, 0.12], [0, s * 0.3, s * 0.45]);
      h.add(mesh(G.sphere, flat('#ffffff'), [s * 0.21, 0.08, 0.545], [0.066, 0.075, 0.03]), mesh(G.sphere, flat('#16161e'), [s * 0.205, 0.075, 0.565], [0.042, 0.052, 0.025]), mesh(G.sphere, flat('#ffffff'), [s * 0.205 + 0.017, 0.1, 0.588], 0.016));
    });
    bola(h, lite, [0, -0.16, 0.44, 0.2, 0.14, 0.16]); bola(h, dark, [0, -0.09, 0.59, 0.065, 0.045, 0.04]); mofletes(h, -0.13, 0.42, 0.4);
    return { top: 0.53, eyeY: 0.07, eyeZ: 0.55, eyeX: 0.21, r: 0.67, cr: [0, 0, 0, 0.67, 0.57, 0.57], banda: -0.36 };
  },
  mono(h, c, fur, lite, dark, sale, pelo, lado) {
    const B = [0, -0.16, 0.38, 0.33, 0.22, 0.25]; bola(h, fur, [0, 0, 0, 0.58, 0.55, 0.54]);
    par((s) => {
      const o = new THREE.Group(); bola(o, fur, [s * 0.6, 0, -0.04, 0.2, 0.21, 0.08], [0, s * 0.35, 0]); bola(o, lite, [s * 0.615, -0.005, 0.02, 0.13, 0.14, 0.05], [0, s * 0.35, 0]); h.add(o); lado.push(o);
      bola(h, lite, [s * 0.155, 0.09, 0.36, 0.205, 0.215, 0.18]); bola(h, dark, [s * 0.045, -0.06, 0.635, 0.018, 0.026, 0.015]); ojo(h, s * 0.17, 0.1, 0.51);
    });
    bola(h, lite, B); linea(h, lisa('#7a2f2b'), B, [[-0.17, -0.155], [-0.1, -0.2], [0, -0.225], [0.1, -0.2], [0.17, -0.155]]);
    for (const [x, l, g] of [[0.03, 0.22, -0.4], [-0.05, 0.18, 0.42]]) { const m = mesh(OREJA(), fur, [x, 0.5, 0.05], [0.065, l, 0.06], [0.35, 0, g]); h.add(m); pelo.push(m); }
    return { top: 0.53, eyeY: 0.1, eyeZ: 0.53, eyeX: 0.17, r: 0.58, cr: [0, 0, 0, 0.58, 0.55, 0.54] };
  },
  tiburon(h, c, fur, lite, dark, sale) {
    const E = [0, -0.17, 0.1, 0.55, 0.35, 0.53];
    bola(h, fur, [0, 0.03, 0, 0.62, 0.53, 0.58]); bola(h, lite, E); bola(h, fur, [0, 0.03, 0.38, 0.35, 0.2, 0.35], [0.1, 0, 0]);
    // Sonrisa abierta: un gajo pegado a la cara, con lengua y dientes que siguen el borde
    const arr = (u) => -0.165 + 0.085 * u * u, aba = (u) => arr(u) - 0.165 * Math.sqrt(Math.max(0, 1 - u * u)), X = 0.355;
    h.add(mesh(forma('bocatib', () => gajo(E, X, arr, aba, 0.008)), lisa('#8c2439'))); h.add(mesh(forma('lengtib', () => gajo(E, 0.2, (u) => -0.262 - 0.0 * u, (u) => -0.262 - 0.062 * Math.sqrt(Math.max(0, 1 - u * u)), 0.012)), lisa('#ff7f95')));
    const di = lisa('#ffffff');
    for (let i = 0; i < 8; i++) { const u = (i - 3.5) / 4.15, x = u * X, y = arr(u) - 0.026; h.add(mesh(G.cone, di, [x, y, cara(E, x, y, 0.012)], [0.037, 0.072, 0.018], [PI + 0.12, 0, -u * 0.35])); }
    for (const u of [-0.42, -0.14, 0.14, 0.42]) { const x = u * X, y = aba(u) + 0.02; h.add(mesh(G.cone, di, [x, y, cara(E, x, y, 0.012)], [0.028, 0.045, 0.016], [-0.2, 0, u * 0.5])); }
    cuerda(h, lisa(c.dark), Array.from({ length: 9 }, (_, i) => { const u = (i - 4) / 3.85, x = u * X, y = arr(u); return V(x, y, cara(E, x, y, 0.006)); }), [0.008, 0.013, 0.008], 20, 6);
    par((s) => { for (let i = 0; i < 3; i++) h.add(mesh(G.box, dark, [s * (0.6 - i * 0.012), -0.02 - i * 0.004, 0.09 - i * 0.1], [0.03, 0.17, 0.022], [0, 0, s * 0.18])); bola(h, dark, [s * 0.08, 0.11, 0.715, 0.02, 0.016, 0.012]); ojo(h, s * 0.27, 0.23, 0.49); });
    const o = new THREE.Group(); o.position.set(0, 0.4, -0.2); o.rotation.x = -0.42; o.add(mesh(ALETA(), fur, [0.035, 0, 0], 1, [0, PI / 2, 0])); h.add(o); sale.push({ o, L: 0.56, ve: 0.36, aleta: 1, r: (t) => { const k = Math.max(0.15, 1 - t / 0.62); return [0.06, 0.23 * k]; } });
    return { top: 0.55, eyeY: 0.23, eyeZ: 0.53, eyeX: 0.26, r: 0.62, cr: [0, 0.03, 0, 0.62, 0.53, 0.58], ab: [0.8, 0.09], banda: 0.12 };
  },
  dragon(h, c, fur, lite, dark, sale, pelo) {
    const cu = toon(c.horn); bola(h, fur, [0, 0, 0, 0.6, 0.54, 0.54]); bola(h, fur, [0, -0.08, 0.42, 0.33, 0.21, 0.29]); bola(h, lite, [0, -0.2, 0.38, 0.29, 0.15, 0.26]);
    par((s) => {
      bola(h, dark, [s * 0.1, -0.01, 0.685, 0.032, 0.026, 0.02]); bola(h, fur, [s * 0.12, 0, 0.62, 0.085, 0.065, 0.075]);
      const pts = [], r = [], m = new THREE.Group(); h.add(m); for (let i = 0; i < 10; i++) { const t = i / 9, p = V(s * (0.26 + t * 0.14), 0.4 + t * 0.4, -0.12 - t * t * 0.22); pts.push(p); r.push(0.105 * (1 - t * 0.74)); m.add(mesh(ANILLO(), cu, [p.x, p.y, p.z], r[i])); } sale.push({ pts, r, m });
      for (let i = 0; i < 3; i++) h.add(mesh(G.cone, lite, [s * (0.58 + i * 0.01), 0.02 - i * 0.15, -0.1], [0.07, 0.26 - i * 0.05, 0.05], [0, 0, -s * (1.15 + i * 0.35)]));
      h.add(mesh(G.box, dark, [s * 0.21, 0.255, 0.47], [0.17, 0.035, 0.04], [0, 0, s * 0.3]), mesh(G.cone, lisa('#ffffff'), [s * 0.16, -0.2, 0.62], [0.03, 0.08, 0.03], [PI, 0, 0])); ojo(h, s * 0.21, 0.12, 0.47);
    });
    for (let i = 0; i < 4; i++) { const a = 0.25 + i * 0.5, m = mesh(G.cone, lite, [0, Math.cos(a) * 0.56, -Math.sin(a) * 0.55], [0.055, 0.2 - i * 0.02, 0.1], [-a, 0, 0]); h.add(m); if (i < 2) pelo.push(m); }
    return { top: 0.52, eyeY: 0.12, eyeZ: 0.5, eyeX: 0.21, r: 0.6, cr: [0, 0, 0, 0.6, 0.54, 0.54], ab: [0.66, 0.07], banda: 0.3 };
  },
  pinguino(h, c, fur, lite, dark, sale, pelo) {
    // Careta blanca en forma de corazón, manchas doradas a los lados y un flequillo de tres plumas
    const pi = toon(c.beak), oro = toon(c.oro); bola(h, fur, [0, 0, 0, 0.6, 0.56, 0.55]);
    par((s) => { bola(h, oro, [s * 0.36, -0.13, 0.15, 0.2, 0.2, 0.26], [0, 0, s * 0.5]); bola(h, lite, [s * 0.165, 0.03, 0.27, 0.235, 0.27, 0.3], [0, 0, -s * 0.12]); });
    bola(h, lite, [0, -0.17, 0.2, 0.39, 0.29, 0.365]);
    bola(h, pi, [0, -0.045, 0.545, 0.105, 0.052, 0.16]); bola(h, toon('#e07a14'), [0, -0.088, 0.525, 0.082, 0.036, 0.12]);
    for (const [x, l, g] of [[0, 0.21, 0], [-0.055, 0.15, 0.55], [0.055, 0.15, -0.55]]) { const m = mesh(OREJA(), fur, [x, 0.515, -0.02], [0.055, l, 0.045], [-0.25, 0, g]); h.add(m); pelo.push(m); }
    par((s) => ojo(h, s * 0.18, 0.1, 0.525)); mofletes(h, -0.075, 0.5, 0.265);
    return { top: 0.54, eyeY: 0.1, eyeZ: 0.55, eyeX: 0.18, r: 0.6, cr: [0, 0, 0, 0.6, 0.56, 0.55], ab: [0.85, 0] };
  },
  flamenco(h, c, fur, lite, dark, sale, pelo) {
    // El pico cae en gancho con la punta negra; detrás, un copete de plumas
    const pi = toon(c.beak), pl = toon(c.pluma); bola(h, fur, [0, 0, 0, 0.54, 0.56, 0.53]); bola(h, lite, [0, -0.02, 0.3, 0.32, 0.27, 0.27]);
    cuerda(h, pi, [[0, -0.05, 0.42], [0, -0.035, 0.6], [0, -0.085, 0.75], [0, -0.17, 0.815]], [0.15, 0.142, 0.12, 0.1], 14, 12);
    cuerda(h, dark, [[0, -0.135, 0.79], [0, -0.225, 0.828], [0, -0.33, 0.78]], [0.117, 0.092, 0.03], 12, 12);
    for (const [y, z, l, a, g] of [[0.52, -0.06, 0.24, -0.55, 0], [0.49, -0.16, 0.27, -0.95, 0.3], [0.49, -0.16, 0.27, -0.95, -0.3], [0.4, -0.3, 0.25, -1.35, 0]]) { const m = mesh(OREJA(), pl, [0, y, z], [0.085, l, 0.06], [a, 0, g]); h.add(m); pelo.push(m); }
    par((s) => { bola(h, toon('#ffffff'), [s * 0.2, 0.125, 0.41, 0.125, 0.135, 0.1], [0, s * 0.3, 0]); ojo(h, s * 0.195, 0.125, 0.5, 0.95, 0.07); }); mofletes(h, -0.075, 0.43, 0.32);
    return { top: 0.54, eyeY: 0.125, eyeZ: 0.53, eyeX: 0.195, r: 0.54, cr: [0, 0, 0, 0.54, 0.56, 0.53] };
  },
  canguro(h, c, fur, lite, dark, sale) {
    // Orejas largas y tiesas, hocico alargado y mirada despierta
    const M = [0, -0.12, 0.44, 0.2, 0.16, 0.33]; bola(h, fur, [0, 0.01, 0, 0.53, 0.52, 0.52]); bola(h, fur, [0, -0.035, 0.4, 0.225, 0.185, 0.34]); bola(h, lite, M);
    par((s) => {
      bola(h, lite, [s * 0.24, -0.17, 0.19, 0.24, 0.2, 0.28], [0, 0, s * 0.3]); pico(h, sale, s, [0.235, 0.38, -0.05], [0.16, 0.66, 0.1], 0.33, [fur, toon('#f6b7a4')]);
      ojo(h, s * 0.205, 0.095, 0.47, 1.05); });
    bola(h, dark, [0, -0.005, 0.735, 0.092, 0.064, 0.05]); par((s) => bola(h, lisa('#1c110b'), [s * 0.038, -0.012, 0.782, 0.015, 0.013, 0.008])); linea(h, lisa(c.dark), M, [[0, -0.1], [0, -0.17]], 0.01); linea(h, lisa(c.dark), M, [[-0.105, -0.155], [-0.05, -0.19], [0, -0.17], [0.05, -0.19], [0.105, -0.155]], 0.011); mofletes(h, -0.06, 0.42, 0.33);
    return { top: 0.51, eyeY: 0.095, eyeZ: 0.51, eyeX: 0.2, r: 0.53, cr: [0, 0.01, 0, 0.53, 0.52, 0.52], ab: [0.7, 0.06], banda: -0.42 };
  },
  marciano(h, c, fur, lite, dark, sale) {
    // Frente enorme, barbilla pequeña, ojos negros rasgados y dos antenas con bombilla
    const ma = toon(c.mancha), ne = lisa('#11131f'), lu = flat(c.luz), C = [0, 0.05, 0, 0.665, 0.545, 0.56]; bola(h, fur, C); bola(h, fur, [0, -0.2, 0.1, 0.42, 0.33, 0.42]);
    par((s) => {
      bola(h, ne, [s * 0.245, 0.02, 0.45, 0.165, 0.225, 0.095], [0.05, s * 0.36, s * 0.62]); bola(h, lisa('#46339a'), [s * 0.215, -0.045, 0.492, 0.105, 0.115, 0.065], [0.05, s * 0.36, s * 0.62]);
      h.add(mesh(G.sphere, flat('#ffffff'), [s * 0.245 + 0.035, 0.115, 0.537], [0.046, 0.056, 0.022]), mesh(G.sphere, flat('#ffffff'), [s * 0.215 + 0.045, 0.025, 0.557], 0.017));
      const pts = [], r = [], m = new THREE.Group(); h.add(m); for (let i = 0; i < 9; i++) { const t = i / 8; pts.push(V(s * (0.2 + 0.17 * t + 0.04 * Math.sin(t * PI)), 0.5 + 0.38 * t, -0.02 - 0.05 * Math.sin(t * PI))); r.push(0.034 - 0.008 * t); }
      cuerda(m, fur, pts, [0.036, 0.03, 0.026], 14, 8); const f = pts[8]; m.add(mesh(G.sphere, lu, [f.x, f.y + 0.05, f.z], 0.088)); h.add(mesh(ANILLO(), ma, [s * 0.2, 0.545, -0.02], [0.075, 0.035, 0.07], [0, 0, -s * 0.35])); sale.push({ pts, r, m });
      bola(h, ma, [s * 0.61, 0.08, -0.02, 0.085, 0.15, 0.1], [0, 0, s * 0.1]); bola(h, ma, [s * 0.035, -0.12, cara([0, -0.2, 0.1, 0.42, 0.33, 0.42], 0.035, -0.12), 0.014, 0.018, 0.01]);
    });
    for (const [x, y, z, r] of [[-0.16, 0.42, 0.28, 0.08], [0.05, 0.36, 0.39, 0.055], [0.24, 0.43, 0.22, 0.06], [-0.4, 0.32, 0.22, 0.05]]) bola(h, ma, [x, y, z, r, r * 0.8, r * 0.5], [-0.8, x, 0]);
    linea(h, ne, [0, -0.2, 0.1, 0.42, 0.33, 0.42], [[-0.12, -0.235], [-0.05, -0.27], [0.03, -0.272], [0.12, -0.225]], 0.013); h.add(mesh(G.box, lisa('#ffffff'), [0.035, -0.292, cara([0, -0.2, 0.1, 0.42, 0.33, 0.42], 0.035, -0.292, -0.004)], [0.05, 0.045, 0.02])); mofletes(h, -0.17, 0.445, 0.3);
    return { top: 0.555, eyeY: 0.04, eyeZ: 0.53, eyeX: 0.235, r: 0.665, cr: C, ab: [0.55, 0.05], banda: 0.3 };
  },
};
CABEZA.cabraoro = CABEZA.cabra;
// Trozo de cara entre dos curvas (arriba y abajo) sobre una bola achatada
function gajo(e, X, arr, aba, d, nx = 20, ny = 6) {
  const P = [], N = [], I = [], n = V(0, 0, 0);
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) { const u = -1 + 2 * i / nx, x = u * X, y = arr(u) + (aba(u) - arr(u)) * j / ny, z = cara(e, x, y, d); P.push(x, y, z); n.set((x - e[0]) / e[3] ** 2, (y - e[1]) / e[4] ** 2, (z - e[2]) / e[5] ** 2).normalize(); N.push(n.x, n.y, n.z); if (i < nx && j < ny) { const a = i * (ny + 1) + j, b = a + ny + 1; I.push(a, a + 1, b, b, a + 1, b + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
const plancha = (s, depth = 0.05, b = 0.012) => new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 1, curveSegments: 8 });
const conIndice = (g) => { const n = g.attributes.position.count; if (!g.index) g.setIndex([...Array(n).keys()]); return g; };
const ALETA = () => forma('aleta', () => { const s = new THREE.Shape(); s.moveTo(-0.25, -0.1); s.quadraticCurveTo(-0.14, 0.36, 0.24, 0.56); s.quadraticCurveTo(0.1, 0.3, 0.22, -0.1); return conIndice(plancha(s, 0.07).translate(0, 0, -0.07)); });
const CAUDAL = () => forma('caudal', () => { const s = new THREE.Shape(); s.moveTo(0, -0.07); s.quadraticCurveTo(0.12, -0.1, 0.24, -0.3); s.quadraticCurveTo(0.27, -0.12, 0.17, 0); s.quadraticCurveTo(0.24, 0.24, 0.42, 0.44); s.quadraticCurveTo(0.14, 0.36, 0, 0.09); return conIndice(plancha(s, 0.045).translate(0, 0, -0.0225)); });
const ALA = () => forma('ala', () => { const s = new THREE.Shape(); s.moveTo(0, 0.05); s.quadraticCurveTo(0.08, 0.3, 0.27, 0.42); s.quadraticCurveTo(0.52, 0.56, 0.8, 0.5); s.quadraticCurveTo(0.64, 0.34, 0.8, 0.1); s.quadraticCurveTo(0.6, 0.06, 0.55, -0.16); s.quadraticCurveTo(0.36, -0.02, 0.24, -0.2); s.quadraticCurveTo(0.14, -0.06, 0, -0.12); return conIndice(plancha(s, 0.016, 0.006).translate(0, 0, -0.008)); });

/** La cabeza de un animal: { h, a } con el grupo y los enganches. conGorro: '' o el gorro que va a llevar. */
export function cabeza(an, gorro = '') {
  const c = PELO[an], h = new THREE.Group(), sale = [], pelo = [], lado = [], a = CABEZA[an](h, c, toon(c.fur), toon(c.lite), toon(c.dark), sale, pelo, lado);
  Object.assign(a, { sale, lado, an });
  if (gorro && !['corona', 'cintapelo', ...DIADEMA].includes(gorro)) for (const m of pelo) m.removeFromParent();
  // Bajo un gorro cerrado, las orejas se guardan; los cuernos y la aleta siguen saliendo por su agujero
  if (gorro && !ABIERTO.includes(gorro)) { for (const q of sale) if (q.oreja) q.o.removeFromParent(); a.sale = sale.filter((q) => !q.oreja); }
  if (gorro === 'cascos' || gorro === 'orejeras') for (const o of lado) { if (a.caen) { o.position.x *= 0.96; o.position.y -= 0.14; o.rotation.z *= 2.5; } else o.removeFromParent(); }
  if (a.conGorro && gorro && (CERCO.includes(gorro) || !ABIERTO.includes(gorro))) { a.top = a.conGorro.top; bola(h, toon(c.fur), a.conGorro.lleno); }
  return { h, a };
}
const CERCO = ['corflor', 'plumaje', 'cintapelo'], DIADEMA = ['cascos', 'antenas'], ABIERTO = ['corona', 'fiesta', ...DIADEMA, ...CERCO];   // los que rodean la frente, las diademas y todos los que dejan las orejas fuera
const RIBETE = { gorra: '#4a5cae', gorro: '#ff8d94', atras: '#ffd23f', pescador: '#8f6a2c', vaquero: '#e0a765', mediococo: '#fff3dc', pirata: '#ffd23f', vikingo: '#e8b13a', mago: '#ffd23f', orejeras: '#fff6e6' };
/** Ajusta un gorro a la cabeza (a lo ancho y a lo hondo) y le abre los agujeros. g: donde cuelgan cabeza y gorro. */
export function encaja(g, gorro, id, a) {
  const o = new THREE.Group(); o.add(gorro); g.add(o);
  if (DIADEMA.includes(id)) { gorro.rotation.x = a.banda || 0; return; }
  if (ABIERTO.includes(id) && !CERCO.includes(id)) { const [k, z] = a.ab || [1, 0]; o.scale.setScalar(k); o.position.set(0, a.top * (1 - k), z); return; }
  const y0 = a.top - 0.14, [, cy, cz, rx, ry, rz] = a.cr, f = Math.sqrt(Math.max(0.1, 1 - ((y0 - cy) / ry) ** 2)), kx = Math.min(1.2, (rx * f + 0.035) / 0.47), kz = Math.min(1.2, (rz * f + 0.04) / 0.47), ky = (kx + kz) / 2;
  o.scale.set(kx, ky, kz); o.position.set(0, y0 * (1 - ky), cz);
  if (id === 'pescador' && a.an === 'capibara') o.position.y += 0.05;   // que el ala no roce los párpados
  if (CERCO.includes(id)) return;
  if (a.sale.length) { g.remove(o); agujeros(g, a.sale, o, RIBETE[id] || '#ffd23f', a.an + '|' + id); g.add(o); }
}
/** ¿Choca un punto de la cabeza con algo que sobresale? (para no poner ahí una flor o un cuerno del casco) */
export function choca(a, p, r) {
  return a.sale.some((q) => (q.pts ? q.pts.some((x, i) => x.distanceTo(p) < r + q.r[i]) : [0, 0.33, 0.66].some((t) => { const e = V(0, q.L * t, 0).applyEuler(q.o.rotation).add(q.o.position); return e.distanceTo(p) < r + Math.max(...q.r(q.L * t)) * 0.9; })));
}

// ---------- Colas y alas ----------
// Devuelven lo que atraviesa la ropa, para hacerle el agujero.
const COLA = {
  perro(g, c, fur, lite) {   // rosca peluda que se riza sobre la espalda
    const p = [[0, 0.4, -0.26], [0, 0.44, -0.52], [0, 0.6, -0.7], [0.01, 0.82, -0.7], [0.03, 0.92, -0.56], [0.06, 0.82, -0.47]]; cuerda(g, fur, p, [0.075, 0.1, 0.125, 0.13, 0.11, 0.075], 22, 10);
    g.add(mesh(G.sphere, lite, [0.055, 0.83, -0.49], [0.09, 0.09, 0.075])); return [{ pts: p.slice(0, 3).map((q) => V(...q)), r: [0.08, 0.1, 0.12] }];
  },
  gato(g, c, fur, lite, dark) { const p = [[0, 0.33, -0.24], [0, 0.36, -0.56], [0.03, 0.6, -0.8], [0.09, 0.92, -0.76], [0.2, 1.1, -0.6], [0.3, 1.06, -0.52]]; cuerda(g, fur, p, [0.07, 0.072, 0.07, 0.068, 0.064, 0.055], 26, 9); g.add(mesh(G.sphere, toon('#7c848f'), [0.3, 1.06, -0.52], [0.068, 0.066, 0.066])); return [{ pts: p.slice(0, 3).map((q) => V(...q)), r: [0.07, 0.072, 0.07] }]; },
  pato(g, c, fur) {   // una rabadilla redonda atraviesa la ropa, y las tres plumas nacen ya por fuera
    const p = [[0, 0.36, -0.22], [0, 0.42, -0.42], [0, 0.475, -0.55]]; cuerda(g, fur, p, [0.1, 0.105, 0.092], 10, 12);
    for (const [x, l, a] of [[0, 0.3, 0], [-0.045, 0.245, 0.62], [0.045, 0.245, -0.62]]) { const o = new THREE.Group(); o.position.set(x, 0.485, -0.555); o.rotation.set(-0.72, 0, 0); o.add(mesh(OREJA(), fur, [0, 0, 0], [0.085, l, 0.055], [0, 0, a])); g.add(o); }
    return [{ pts: p.map((q) => V(...q)), r: [0.1, 0.105, 0.092] }];
  },
  mapache(g, c, fur, lite, dark) { const k = [[0.34, -0.42, 0.13], [0.4, -0.56, 0.155], [0.5, -0.69, 0.17], [0.63, -0.79, 0.17], [0.78, -0.85, 0.15], [0.91, -0.87, 0.11]]; k.forEach(([y, z, r], i) => g.add(mesh(G.sphere, i % 2 ? dark : fur, [0, y, z], [r, r * 0.92, r]))); return [{ pts: [V(0, 0.32, -0.24), V(0, 0.34, -0.42), V(0, 0.42, -0.58)], r: [0.12, 0.13, 0.15] }]; },
  capibara(g, c, fur) { g.add(mesh(G.sphere, fur, [0, 0.36, -0.44], [0.085, 0.075, 0.08])); return [{ pts: [V(0, 0.36, -0.25), V(0, 0.36, -0.6)], r: [0.075, 0.075] }]; },
  cabra(g, c, fur) { g.add(mesh(OREJA(), fur, [0, 0.42, -0.36], [0.085, 0.3, 0.07], [-0.95, 0, 0])); return [{ pts: [V(0, 0.38, -0.26), V(0, 0.56, -0.56)], r: [0.08, 0.06] }]; },
  zorro(g, c, fur, lite) {
    const p = [[0, 0.33, -0.24], [0, 0.34, -0.5], [0, 0.46, -0.7], [0, 0.7, -0.82], [0, 0.93, -0.8]]; cuerda(g, fur, p, [0.075, 0.1, 0.18, 0.2, 0.14], 20, 12); g.add(mesh(OREJA(), lite, [0, 0.86, -0.81], [0.158, 0.3, 0.158], [0.16, 0, 0])); return [{ pts: p.slice(0, 3).map((q) => V(...q)), r: [0.075, 0.095, 0.16] }];
  },
  panda(g, c, fur) { g.add(mesh(G.sphere, fur, [0, 0.34, -0.47], 0.12)); return [{ pts: [V(0, 0.36, -0.24), V(0, 0.34, -0.6)], r: [0.1, 0.1] }]; },
  mono(g, c, fur) { const p = [[0, 0.32, -0.24], [0, 0.32, -0.6], [0.02, 0.6, -0.86], [0.08, 0.95, -0.82], [0.16, 0.98, -0.62], [0.13, 0.82, -0.6], [0.1, 0.84, -0.7]]; cuerda(g, fur, p, [0.055, 0.055, 0.053, 0.05, 0.047, 0.043, 0.04], 34, 8); return [{ pts: p.slice(0, 3).map((q) => V(...q)), r: [0.055, 0.055, 0.053] }]; },
  tiburon(g, c, fur) { const p = [[0, 0.36, -0.22], [0, 0.35, -0.5], [0, 0.38, -0.7], [0, 0.42, -0.82]]; cuerda(g, fur, p, [0.17, 0.13, 0.085, 0.06], 12, 10); g.add(mesh(CAUDAL(), fur, [0, 0.42, -0.76], 1, [0, PI / 2, 0])); return [{ pts: p.slice(0, 3).map((q) => V(...q)), r: [0.17, 0.13, 0.09] }]; },
  dragon(g, c, fur, lite, dark, alas) {
    const p = [[0, 0.32, -0.22], [0, 0.28, -0.52], [0, 0.27, -0.78], [0, 0.4, -1], [0, 0.58, -1.08]]; cuerda(g, fur, p, [0.17, 0.15, 0.11, 0.075, 0.045], 20, 10);
    g.add(mesh(OREJA(), lite, [0, 0.56, -1.08], [0.11, 0.24, 0.05], [-0.2, 0, 0])); for (const [y, z, l] of [[0.44, -0.55, 0.13], [0.39, -0.74, 0.11], [0.42, -0.9, 0.09]]) g.add(mesh(G.cone, lite, [0, y, z], [0.04, l, 0.06], [-0.5, 0, 0]));
    const cu = toon(c.horn), sale = [{ pts: p.slice(0, 3).map((q) => V(...q)), r: [0.17, 0.155, 0.12] }];
    par((s) => {   // alas de murciélago: brazo, tres dedos y piel entre ellos
      const a = new THREE.Group(); a.position.set(s * 0.13, 0.82, -0.36); a.scale.x = s; a.rotation.y = s * 0.42; a.add(mesh(ALA(), lite));
      cuerda(a, fur, [[-0.06, -0.06, 0.02], [0.1, 0.24, 0], [0.27, 0.43, 0]], [0.06, 0.05, 0.042], 8, 7);
      for (const [q, m] of [[[0.8, 0.5, 0], [0.54, 0.52, 0]], [[0.8, 0.1, 0], [0.58, 0.32, 0]], [[0.55, -0.16, 0], [0.43, 0.16, 0]]]) cuerda(a, fur, [[0.27, 0.43, 0], m, q], [0.036, 0.027, 0.013], 9, 6);
      a.add(mesh(OREJA(), cu, [0.26, 0.44, 0], [0.032, 0.15, 0.032], [0, 0, 0.25])); a.userData.s = s; alas.push(a); g.add(a);
      g.add(mesh(G.sphere, fur, [s * 0.112, 0.815, -0.41], [0.09, 0.095, 0.085]));   // el nacimiento del ala, que llena su agujero
      sale.push({ pts: [V(s * 0.05, 0.72, -0.18), V(s * 0.17, 0.9, -0.62)], r: [0.072, 0.072] });
    });
    return sale;
  },
  rana() { return []; },
  pinguino(g, c, fur) { g.add(mesh(OREJA(), fur, [0, 0.4, -0.33], [0.15, 0.34, 0.06], [-2.02, 0, 0])); return [{ pts: [V(0, 0.4, -0.24), V(0, 0.28, -0.62)], r: [0.12, 0.09] }]; },
  flamenco(g, c, fur, lite) {   // un plumero: la rabadilla atraviesa la ropa y las plumas nacen por fuera
    const p = [[0, 0.38, -0.22], [0, 0.43, -0.42], [0, 0.47, -0.54]], pl = toon(c.pluma); cuerda(g, fur, p, [0.11, 0.115, 0.1], 10, 12);
    for (const [x, l, a, i, m] of [[0, 0.44, 0, -0.55, pl], [-0.05, 0.38, 0.55, -0.7, fur], [0.05, 0.38, -0.55, -0.7, fur], [-0.03, 0.34, 0.28, -1.15, lite], [0.03, 0.34, -0.28, -1.15, lite], [-0.07, 0.3, 1.05, -0.9, pl], [0.07, 0.3, -1.05, -0.9, pl]]) { const o = new THREE.Group(); o.position.set(x, 0.48, -0.55); o.rotation.set(i, 0, 0); o.add(mesh(OREJA(), m, [0, 0, 0], [0.1, l, 0.06], [0, 0, a])); g.add(o); }
    return [{ pts: p.map((q) => V(...q)), r: [0.11, 0.115, 0.1] }];
  },
  canguro(g, c, fur, lite, dark) {   // gorda y apoyada en el suelo
    const p = [[0, 0.36, -0.2], [0, 0.29, -0.52], [0, 0.15, -0.82], [0, 0.105, -1.1], [0, 0.16, -1.34]]; cuerda(g, fur, p, [0.18, 0.165, 0.125, 0.09, 0.06], 22, 12); g.add(mesh(OREJA(), dark, [0, 0.14, -1.27], [0.066, 0.24, 0.066], [-1.18, 0, 0]));
    return [{ pts: p.slice(0, 3).map((q) => V(...q)), r: [0.18, 0.165, 0.13] }];
  },
  marciano() { return []; },
};
COLA.cabraoro = COLA.cabra;
/** Cuelga cola y alas de g. Devuelve { sale, alas }: lo que atraviesa la ropa y las alas, que se mueven aparte. */
export function cola(an, g) { const c = PELO[an], alas = []; return { sale: COLA[an](g, c, toon(c.fur), toon(c.lite), toon(c.dark), alas), alas }; }

// El cangrejo gigante, con su isla en el caparazón. El mismo muñeco sirve para la isla (cuando sale del mar), para sus tres minijuegos y para el final.
// Mira hacia +z y se apoya en y = 0; el caparazón mide unos 6,4 de lado a lado. mk(piezas, tinta) convierte una lista de piezas [forma, color, sitio, tamaño, giro, { low }]
// en una malla: los minijuegos ponen la suya (la luz va pintada) y la isla y el podio usan la de aquí (mkToon, con las luces de la escena).
import * as THREE from './vendor/three.module.min.js';
import { RAMPA } from './luz.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V3(0, 1, 0), lerp = (a, b, k) => a + (b - a) * k, sat = (x) => Math.max(0, Math.min(1, x));
export const ROJO = '#ff5a36', ROJO2 = '#c2302e', CLARO = '#ffb886', CLARO2 = '#e98650', CREMA = '#fff0d0', MANCHA = '#ff8a5c', TINTA = '#1d1b3a';
let F = null;
const formas = () => (F ||= {
  gor: new THREE.SphereGeometry(1, 30, 20), bola: new THREE.SphereGeometry(1, 16, 12), dot: new THREE.SphereGeometry(1, 9, 7), cil: new THREE.CylinderGeometry(1, 1, 1, 12), pata: new THREE.CylinderGeometry(0.72, 1, 1, 10),
  cono: new THREE.ConeGeometry(1, 1, 10), caja: new THREE.BoxGeometry(1, 1, 1), aro: new THREE.TorusGeometry(1, 0.12, 9, 34), borde: new THREE.TorusGeometry(1, 0.05, 8, 44).rotateX(Math.PI / 2), tapa: new THREE.SphereGeometry(1, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2), roca: new THREE.DodecahedronGeometry(1, 0),
});
// Giro (en el orden de las piezas: YXZ) que lleva el eje de arriba a una dirección
const _q = new THREE.Quaternion(), _e = new THREE.Euler();
export const hacia = (x, y, z) => { _e.setFromQuaternion(_q.setFromUnitVectors(UP, V3(x, y, z).normalize()), 'YXZ'); return [_e.x, _e.y, _e.z]; };

/** Malla con las luces de la escena: la de la isla y la del podio. */
export function mkToon(l, tinta) {
  const pos = [], nor = [], col = [], ix = [], M = new THREE.Matrix4(), N = new THREE.Matrix3(), v = V3(), c = new THREE.Color(), lo = new THREE.Color(), a = new THREE.Color();
  for (const [g, k, p = [0, 0, 0], s = 1, r = null, o = {}] of l) {
    const P = g.attributes.position, Q = g.attributes.normal, b = pos.length / 3; c.set(k); let y0 = 0, yh = 1;
    if (o.low) { g.computeBoundingBox(); y0 = g.boundingBox.min.y; yh = (g.boundingBox.max.y - y0) * (o.lk || 0.7) || 1; lo.set(o.low); }
    M.compose(V3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(r || [0, 0, 0]), 'YXZ')), Array.isArray(s) ? V3(...s) : V3(s, s, s)); N.getNormalMatrix(M);
    for (let i = 0; i < P.count; i++) {
      a.copy(c); if (o.low) a.copy(lo).lerp(c, sat((P.getY(i) - y0) / yh));
      v.fromBufferAttribute(P, i).applyMatrix4(M); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(Q, i).applyMatrix3(N).normalize(); nor.push(v.x, v.y, v.z); col.push(a.r, a.g, a.b);
    }
    if (g.index) for (const i of g.index.array) ix.push(b + i); else for (let i = 0; i < P.count; i++) ix.push(b + i);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix);
  const m = new THREE.MeshToonMaterial({ gradientMap: RAMPA(), vertexColors: true }); if (tinta !== undefined && !tinta) m.userData.outlineParameters = { visible: false };
  const x = new THREE.Mesh(g, m); x.castShadow = true; return x;
}

/** La cara del cangrejo gigante, en dibujo plano: para la barra de vida, la presentación y la ayuda. */
export const CARA = '<svg class="cgcara" viewBox="0 0 64 52" aria-hidden="true"><g stroke="#1d1b3a" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"><path d="M12 30C4 26 2 16 7 8l6 8 5-8c5 8 1 18-3 22M52 30c8-4 10-14 5-22l-6 8-5-8c-5 8-1 18 3 22" fill="#ff5a36"/><path d="M25 22V12M39 22V12" fill="none"/><ellipse cx="32" cy="34" rx="22" ry="15" fill="#ff5a36"/><circle cx="25" cy="11" r="6" fill="#fff"/><circle cx="39" cy="11" r="6" fill="#fff"/><path d="M22 36q10 8 20 0" fill="none"/></g><circle cx="26" cy="12" r="2.4" fill="#1d1b3a"/><circle cx="38" cy="12" r="2.4" fill="#1d1b3a"/></svg>';
/** Una pinza suelta, con los dedos hacia arriba. s: el lado (-1 izquierda, 1 derecha). Devuelve el grupo; g.userData.gar es el dedo que se mueve. */
export function pinza(mk, s) {
  const { bola, dot, cono, cil } = formas(), g = new THREE.Group(), gar = new THREE.Group(), L = [
    [bola, ROJO, [0, 0.86, 0], [0.98, 1.1, 0.74], null, { low: ROJO2 }], [cil, ROJO2, [0, -0.05, 0], [0.42, 0.34, 0.42]], [bola, ROJO, [s * 0.5, 1.95, 0], [0.5, 0.95, 0.46], [0, 0, s * 0.02]], [cono, '#ffd2a8', [s * 0.3, 3.0, 0], [0.4, 1.3, 0.36], [0, 0, s * 0.42]], [bola, ROJO, [s * 0.44, 2.55, 0], [0.42, 0.42, 0.4]],
    [dot, MANCHA, [-0.36, 0.95, 0.56], [0.24, 0.24, 0.14]], [dot, MANCHA, [0.2, 0.55, 0.6], [0.18, 0.18, 0.12]], [dot, MANCHA, [0.34, 1.28, 0.54], [0.15, 0.15, 0.1]],
  ];
  for (let i = 0; i < 3; i++) L.push([cono, CREMA, [s * (0.1 - i * 0.02), 1.72 + i * 0.42, 0], [0.13, 0.3, 0.13], [0, 0, s * 1.75]]);
  g.add(mk(L, 1)); gar.position.set(-s * 0.5, 1.42, 0);
  gar.add(mk([[bola, ROJO, [-s * 0.06, 0.52, 0], [0.38, 0.8, 0.38], null, { low: ROJO2 }], [cono, '#ffd2a8', [s * 0.12, 1.42, 0], [0.32, 1.05, 0.3], [0, 0, -s * 0.34]], [cono, CREMA, [s * 0.32, 0.55, 0], [0.11, 0.26, 0.11], [0, 0, -s * 1.7]], [cono, CREMA, [s * 0.34, 0.95, 0], [0.11, 0.26, 0.11], [0, 0, -s * 1.7]]], 1));
  g.add(gar); g.userData.gar = gar; return g;
}
/** Un ojo con su tallo. Devuelve el grupo; mira() gira la pupila, ko cambia la pupila por un aspa y lid baja el párpado (0 abierto, 1 cerrado). */
export function ojo(mk, s) {
  const { bola, dot, cil, caja, tapa } = formas(), g = new THREE.Group(), cab = new THREE.Group(), pu = new THREE.Group(), eq = new THREE.Group(), pa = new THREE.Group();
  g.add(mk([[cil, ROJO, [0, 0.32, 0], [0.25, 1.1, 0.25], null, { low: ROJO2 }], [bola, ROJO2, [0, -0.1, 0], [0.42, 0.26, 0.42]]], 1)); cab.position.y = 1.28; g.add(cab);
  cab.add(mk([[bola, '#ffffff', [0, 0, 0], 0.68, null, { low: '#cfd6f2' }]], 1));
  pu.add(mk([[bola, TINTA, [0, 0, 0.5], [0.3, 0.37, 0.22]], [dot, '#ffffff', [0.1, 0.14, 0.68], [0.1, 0.12, 0.07]], [dot, '#ffffff', [-0.09, -0.12, 0.69], 0.045]], 0)); cab.add(pu);
  eq.add(mk([[caja, TINTA, [0, 0, 0.62], [0.72, 0.15, 0.14], [0, 0, 0.785]], [caja, TINTA, [0, 0, 0.62], [0.72, 0.15, 0.14], [0, 0, -0.785]]], 0)); eq.visible = false; cab.add(eq);
  pa.add(mk([[tapa, ROJO, [0, 0, 0], 0.735, null, { low: ROJO2, lk: 0.35 }]], 1)); cab.add(pa);
  g.userData = { cab, pu, eq, pa, s }; return g;
}
// Tramo de brazo entre dos puntos: una pieza de largo 1 que se estira y se gira
const _d = V3();
export function tramo(m, a, b) { _d.subVectors(b, a); const l = Math.max(0.01, _d.length()); m.position.copy(a).addScaledVector(_d, 0.5); m.quaternion.setFromUnitVectors(UP, _d.divideScalar(l)); m.scale.set(1, l, 1); }

/**
 * El cangrejo entero. o.isla: con palmera en el caparazón; o.patas: con patas (si no, va metido en el agua).
 * Se maneja con: K.boca (0 cerrada, 1 abierta), K.furia (0 a 1), K.lid, K.ko, K.mira (punto al que mira, en su sitio) y K.mano[i] = { p: dónde, r: [x,y,z] giro, ab: abierta }.
 */
export function cangrejon(mk = mkToon, o = {}) {
  const { gor, bola, dot, cil, pata, cono, caja, aro, borde, roca } = formas(), g = new THREE.Group(), cu = new THREE.Group(), L = []; g.add(cu);
  const C = [0, 1.55, 0], R = [3.2, 1.9, 2.35], piel = (x, y, z, col, r, alto = 0.1, rx = r) => { const n = V3(x, y, z).normalize(), p = [C[0] + R[0] * n.x, C[1] + R[1] * n.y, C[2] + R[2] * n.z]; L.push([dot, col, p, [rx, alto, r], hacia(n.x / R[0], n.y / R[1], n.z / R[2])]); return p; };
  L.push([gor, ROJO, C, R, null, { low: ROJO2, lk: 0.6 }], [gor, CLARO, [0, 1.02, 0.5], [2.7, 1.24, 2.06], null, { low: CLARO2 }], [borde, '#e8452f', [0, 1.62, 0], [3.2, 3, 2.35]]);
  for (let i = 0; i < 17; i++) { const a = -0.86 + (i / 16) * (Math.PI + 1.72), x = Math.cos(a), z = -Math.sin(a) * 0.98, k = z > 0.3 ? 0.8 : 1; if (i !== 8) L.push([cono, CREMA, [x * 3.3, 1.74, z * 2.46], [0.21 * k, 0.66 * k, 0.21 * k], hacia(x, 0.42, z * 1.2)]); }
  for (const [x, y, z, r] of [[-0.75, 0.62, 0.5, 0.46], [0.8, 0.62, 0.42, 0.36], [-0.3, 0.9, 0.62, 0.3], [0.36, 0.7, 0.86, 0.26], [-0.95, 0.34, 0.1, 0.34], [1, 0.4, -0.1, 0.4], [-0.6, 0.6, -0.8, 0.44], [0.6, 0.55, -0.85, 0.36]]) piel(x, y, z, MANCHA, r, 0.09, r * 1.25);
  for (const [x, y, z, s] of [[-0.98, 0.52, 0.42, 0.2], [-0.86, 0.42, 0.6, 0.14], [1.02, 0.42, 0.34, 0.17]]) { const p = piel(x, y, z, '#e9e2f6', s, s * 1.5); L.push([dot, '#5a4a6e', [p[0] + x * s * 0.6, p[1] + y * s * 1.9, p[2] + z * s * 0.9], s * 0.42]); }   // bellotas de mar
  if (o.isla !== false) {
    // La isla que lleva a cuestas: arena, palmera, matas, una roca y una estrella de mar
    L.push([gor, '#ffe2a4', [0.15, 3.28, -0.35], [1.72, 0.42, 1.2], null, { low: '#e0b36c' }], [roca, '#a59cc0', [-0.85, 3.66, -0.75], [0.34, 0.3, 0.3], [0.3, 0.5, 0], { low: '#7a7196' }], [bola, '#4fbf52', [0.95, 3.74, -0.75], [0.42, 0.34, 0.38], null, { low: '#2c8a44' }], [bola, '#6bd257', [1.28, 3.62, -0.45], [0.28, 0.24, 0.26], null, { low: '#2c8a44' }]);
    let q = [0.05, 3.55, -0.5]; for (let i = 0; i < 6; i++) { const k = (i + 1) / 6, n = [0.05 + 0.72 * k * k, 3.55 + 2.25 * k, -0.5 - 0.1 * k], d = [n[0] - q[0], n[1] - q[1], n[2] - q[2]]; L.push([cil, i % 2 ? '#b9804a' : '#9a6538', [(q[0] + n[0]) / 2, (q[1] + n[1]) / 2, (q[2] + n[2]) / 2], [0.17 - i * 0.012, Math.hypot(...d) * 1.12, 0.17 - i * 0.012], hacia(...d)]); q = n; }
    for (let i = 0; i < 7; i++) { const a = i * 0.898 + 0.2, x = Math.cos(a), z = Math.sin(a), v = i % 2 ? '#3fae4c' : '#58c855', m = [q[0] + x * 0.72, q[1] + 0.26, q[2] + z * 0.72]; L.push([bola, v, [q[0] + x * 0.42, q[1] + 0.18, q[2] + z * 0.42], [0.2, 0.46, 0.09], hacia(x, 0.42, z)], [cono, v, [m[0] + x * 0.42, m[1] - 0.2, m[2] + z * 0.42], [0.19, 1.05, 0.08], hacia(x, -0.62, z)]); }
    for (const a of [0.6, 2.5, 4.4]) L.push([dot, '#7a4a28', [q[0] + Math.cos(a) * 0.17, q[1] - 0.05, q[2] + Math.sin(a) * 0.17], 0.15]);
    for (let i = 0; i < 5; i++) { const a = i * 1.2566 + 0.3; L.push([cono, '#ffb02e', [-0.42 + Math.cos(a) * 0.17, 3.68, 0.28 + Math.sin(a) * 0.17], [0.1, 0.34, 0.07], hacia(Math.cos(a), 0.1, Math.sin(a))]); }
  }
  if (o.patas) for (const s of [-1, 1]) for (const z of [0.95, 0, -0.95]) { const a = [s * 2.35, 1.05, z], b = [s * 4.05, 2.0, z * 1.5], c = [s * 5.0, 0.05, z * 1.85], d1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], d2 = [c[0] - b[0], c[1] - b[1], c[2] - b[2]]; L.push([pata, ROJO, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [0.36, Math.hypot(...d1), 0.36], hacia(...d1), { low: ROJO2 }], [bola, ROJO, b, 0.33], [cono, '#ffd2a8', [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2, (b[2] + c[2]) / 2], [0.28, Math.hypot(...d2), 0.28], hacia(...d2)]); }
  cu.add(mk(L, 1));
  // ---------- Ojos ----------
  const ojos = [-1, 1].map((s) => { const e = ojo(mk, s); e.position.set(s * 0.98, 2.92, 1.32); e.rotation.z = -s * 0.1; cu.add(e); return e; });
  // ---------- Boca: el hueco y el labio crecen y las dos filas de dientes se separan. Cerrada, es una sonrisa con todos los dientes ----------
  const bo = new THREE.Group(), hueco = new THREE.Group(), labio = new THREE.Group(), dS = new THREE.Group(), dI = new THREE.Group(), len = new THREE.Group(); bo.position.set(0, 1.06, 2.36); bo.rotation.x = -0.06; cu.add(bo);
  hueco.add(mk([[gor, '#4a1026', [0, 0, 0], [1.22, 0.92, 0.42]]], 0)); labio.add(mk([[aro, '#b3262a', [0, 0, 0.17], [1.25, 0.95, 1.5]]], 1)); len.add(mk([[bola, '#ff6f91', [0, 0, 0.24], [0.66, 0.3, 0.36], [0.3, 0, 0], { low: '#d8436c' }]], 0));
  const muela = (x, h) => [caja, CREMA, [x, 0, 0.36 - Math.abs(x) * 0.12], [0.36, h, 0.16], [0, x * 0.35, 0]]; dS.add(mk([-0.76, -0.38, 0, 0.38, 0.76].map((x) => muela(x, 0.36 - Math.abs(x) * 0.1)), 1)); dI.add(mk([-0.57, -0.19, 0.19, 0.57].map((x) => muela(x, 0.32 - Math.abs(x) * 0.08)), 1)); bo.add(hueco, labio, len, dS, dI);
  // ---------- Brazos: hombro, codo y pinza ----------
  const brazos = [-1, 1].map((s) => {
    const a = mk([[pata, ROJO, [0, 0, 0], [0.42, 1, 0.42], null, { low: ROJO2 }]], 1), b = mk([[pata, ROJO, [0, 0, 0], [0.34, 1, 0.34], [Math.PI, 0, 0], { low: ROJO2 }]], 1), co = mk([[bola, ROJO, [0, 0, 0], 0.46, null, { low: ROJO2 }], [cono, CREMA, [s * 0.2, 0.46, 0], [0.14, 0.4, 0.14], [0, 0, -s * 0.4]]], 1), p = pinza(mk, s); for (const m of [a, b, co]) m.matrixAutoUpdate = true; g.add(a, b, co, p);
    return { s, a, b, co, p, S: V3(s * 2.5, 1.7, 1.15), W: V3(s * 4.4, 2.6, 1.6), E: V3(), r: V3(0, 0, -s * 0.2), ab: 0.3 };
  });
  const K = {
    g, cu, ojos, bo, brazos, boca: 0, furia: 0, lid: 0, ko: false, mira: V3(0, 1, 12), sq: 0, tiembla: 0, vel: 9, largo: [2.1, 2.1],
    mano: [-1, 1].map((s) => ({ p: V3(s * 4.4, 2.7, 1.6), r: [0, 0, -s * 0.2], ab: 0.3 })), b: 0, l: 0, fu: 0, bl: 2, _t: 0,
    /** Le han dado: se encoge un momento. */
    golpe(k = 1) { K.sq = Math.max(K.sq, k); },
    paso(dt, t) {
      const k = 1 - Math.exp(-K.vel * dt), kb = 1 - Math.exp(-13 * dt); K.b += (sat(K.boca) - K.b) * kb; K.fu += (K.furia - K.fu) * k; K.sq = Math.max(0, K.sq - dt * 3.4);
      if ((K.bl -= dt) < 0) K.bl = 1.6 + ((t * 7.3) % 1) * 3; const gui = K.bl < 0.14 && !K.ko ? 1 : 0; K.l += (Math.max(K.lid, gui) - K.l) * (1 - Math.exp(-26 * dt));
      const re = Math.sin(t * 2.1) * 0.022, q = Math.sin(K.sq * Math.PI) * 0.13, tb = K.tiembla ? Math.sin(t * 57) * 0.07 * K.tiembla : 0; cu.scale.set(1 + q * 0.7 - re * 0.4, 1 - q + re, 1 + q * 0.7 - re * 0.4); cu.position.x = tb;
      const y = K.b; hueco.scale.set(1 - 0.08 * (1 - y), 0.3 + 0.7 * y, 1); labio.scale.set(1 - 0.08 * (1 - y), 0.36 + 0.64 * y, 1); dS.position.y = 0.15 + 0.52 * y; dI.position.y = -0.17 - 0.5 * y; len.position.set(0, -0.5 * y - 0.1, K.ko ? 0.36 : 0); len.visible = y > 0.25 || K.ko;
      for (const e of ojos) {
        const u = e.userData; u.pu.visible = !K.ko; u.eq.visible = K.ko; e.rotation.x = Math.sin(t * 1.3 + u.s) * 0.05 + (K.ko ? 0.5 * Math.sin(t * 2 + u.s * 2) * 0.3 : 0); e.rotation.z = -u.s * (0.1 + 0.05 * Math.sin(t * 1.7)) - (K.ko ? u.s * 0.35 : 0);
        _d.copy(K.mira); g.worldToLocal(_d); _d.sub(e.position); _d.y -= 1.2; const a = Math.atan2(_d.x, Math.max(0.4, _d.z)), b = Math.atan2(_d.y, Math.hypot(_d.x, _d.z)); u.pu.rotation.y += (Math.max(-0.75, Math.min(0.75, a)) - u.pu.rotation.y) * k; u.pu.rotation.x += (Math.max(-0.5, Math.min(0.5, -b)) - u.pu.rotation.x) * k;
        const an = K.ko ? 0 : K.fu; u.pa.rotation.set(lerp(lerp(-0.85, -0.12, an), 1.35, K.l), 0, -u.s * 0.42 * an);
      }
      for (let i = 0; i < 2; i++) {
        const B = brazos[i], M = K.mano[i]; B.W.lerp(M.p, k); B.r.x += (M.r[0] - B.r.x) * k; B.r.y += (M.r[1] - B.r.y) * k; B.r.z += (M.r[2] - B.r.z) * k; B.ab += (M.ab - B.ab) * (1 - Math.exp(-18 * dt));
        // El codo sale hacia fuera y hacia arriba; si no llega, el brazo se estira
        const [l1, l2] = K.largo; _d.subVectors(B.W, B.S); const d = _d.length(), dd = Math.min(d, (l1 + l2) * 0.98), x = (l1 * l1 - l2 * l2 + dd * dd) / (2 * dd), h = Math.sqrt(Math.max(0.02, l1 * l1 - x * x)), n = V3(B.s * 0.75, 0.8, -0.1); _d.divideScalar(d || 1); n.addScaledVector(_d, -n.dot(_d)).normalize(); B.E.copy(B.S).addScaledVector(_d, x * (d / dd)).addScaledVector(n, h);
        tramo(B.a, B.S, B.E); tramo(B.b, B.E, B.W); B.co.position.copy(B.E); B.p.position.copy(B.W); B.p.rotation.set(B.r.x, B.r.y, B.r.z, 'YXZ'); B.p.userData.gar.rotation.z = B.s * (0.06 + 0.62 * B.ab);
      }
    },
  };
  K.paso(0.5, 0); return K;
}

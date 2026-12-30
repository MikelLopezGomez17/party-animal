// CoCo Party: los dados. Un solo modelo para todo el juego: cubo de cantos redondos con los puntos hundidos de verdad y el 1 grande y rosa.
// El tablero lo pone en su escena (scene.js) y el mando del móvil lo dibuja en un lienzo pequeño encima del tapete (Tapete).
import * as THREE from './vendor/three.module.min.js';
import { MANO, CAL } from './calidad.js';

// ---------- El modelo ----------
const H = 0.5, R = 0.155, F = H - R;   // medio lado, radio de los cantos y medio lado de la parte plana
const A = 0.195, B = 0.222, P = 0.083;  // dónde van los puntos y cuánto miden
// Qué número hay en cada cara: siempre suman 7 con la de enfrente. n: hacia dónde mira · u, v: los ejes de la cara
const CARAS = [
  { v: 3, n: [1, 0, 0], u: [0, 0, -1], w: [0, 1, 0] }, { v: 4, n: [-1, 0, 0], u: [0, 0, 1], w: [0, 1, 0] },
  { v: 1, n: [0, 1, 0], u: [1, 0, 0], w: [0, 0, -1] }, { v: 6, n: [0, -1, 0], u: [1, 0, 0], w: [0, 0, 1] },
  { v: 2, n: [0, 0, 1], u: [1, 0, 0], w: [0, 1, 0] }, { v: 5, n: [0, 0, -1], u: [-1, 0, 0], w: [0, 1, 0] },
];
const PUNTOS = {
  1: [[0, 0]], 2: [[-A, A], [A, -A]], 3: [[-A, A], [0, 0], [A, -A]], 4: [[-A, A], [A, A], [-A, -A], [A, -A]],
  5: [[-A, A], [A, A], [0, 0], [-A, -A], [A, -A]], 6: [[-A, B], [A, B], [-A, 0], [A, 0], [-A, -B], [A, -B]],
};
const TINTE = { cara: '#fffdf6', canto: '#fff0c9', borde: '#cfc4ea', punto: '#262350', uno: '#ff3d7f', filo: '#b8174f' };

let geo = null;
/** La geometría del dado (1 de lado). Los colores van en los vértices: un solo material y una sola llamada de dibujo. */
export function geoDado() {
  if (geo) return geo;
  const pos = [], nor = [], col = [], C = {};
  for (const k in TINTE) { const c = new THREE.Color(TINTE[k]); C[k] = [c.r, c.g, c.b]; }
  const pinta = (p, n, c) => { pos.push(...p); nor.push(...n); col.push(...c); };
  // Un triángulo, siempre mirando hacia fuera (se le da la vuelta si hace falta)
  const tri = (a, b, c, na, nb, nc, ka, kb = ka, kc = ka) => {
    const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const x = e[1] * f[2] - e[2] * f[1], y = e[2] * f[0] - e[0] * f[2], z = e[0] * f[1] - e[1] * f[0];
    if (x * x + y * y + z * z < 1e-14) return;
    pinta(a, na, ka);
    if (x * (na[0] + nb[0] + nc[0]) + y * (na[1] + nb[1] + nc[1]) + z * (na[2] + nb[2] + nc[2]) >= 0) { pinta(b, nb, kb); pinta(c, nc, kc); } else { pinta(c, nc, kc); pinta(b, nb, kb); }
  };
  const malla = (n, m, f, c) => { for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = f(i, j), b = f(i + 1, j), d = f(i, j + 1), e = f(i + 1, j + 1); tri(a[0], b[0], e[0], a[1], b[1], e[1], c); tri(a[0], e[0], d[0], a[1], e[1], d[1], c); } };
  const S = 5, N = 22;
  for (const { v, n, u, w } of CARAS) {
    const en = (x, y, z) => [0, 1, 2].map((i) => n[i] * (H + z) + u[i] * x + w[i] * y), dir = (x, y, z) => [0, 1, 2].map((i) => n[i] * z + u[i] * x + w[i] * y);
    // La cara plana, con un agujero por punto
    const r = v === 1 ? 0.158 : P, aro = (cx, cy, q) => Array.from({ length: N }, (_, k) => new THREE.Vector2(cx + Math.cos(k / N * Math.PI * 2) * q, cy + Math.sin(k / N * Math.PI * 2) * q));
    const caja = [[-F, -F], [F, -F], [F, F], [-F, F]].map(([x, y]) => new THREE.Vector2(x, y)), hoyos = PUNTOS[v].map(([x, y]) => aro(x, y, r)), todos = [...caja, ...hoyos.flat()];
    for (const t of THREE.ShapeUtils.triangulateShape(caja, hoyos)) { const [a, b, c] = t.map((i) => en(todos[i].x, todos[i].y, 0)); tri(a, b, c, n, n, n, C.cara); }
    // Cada punto es un hoyito: primero un borde claro y luego el fondo de color
    const hondo = v === 1 ? 0.062 : 0.042, Rc = (r * r + hondo * hondo) / (2 * hondo), tm = Math.asin(r / Rc), K = 4;
    for (const [cx, cy] of PUNTOS[v]) {
      const f = (k, j) => { const t = tm * k, a = (j % N) / N * Math.PI * 2, s = Math.sin(t); return [en(cx + Math.cos(a) * Rc * s, cy + Math.sin(a) * Rc * s, -(hondo - Rc * (1 - Math.cos(t)))), dir(-Math.cos(a) * s, -Math.sin(a) * s, Math.cos(t))]; };
      const pasos = [1, 0.88, 0.6, 0.3, 0];
      for (let k = 0; k < K; k++) { const c = k ? (v === 1 ? C.uno : C.punto) : v === 1 ? C.filo : C.borde; malla(1, N, (i, j) => f(pasos[k + i], j), c); }
    }
  }
  // Los 12 cantos y las 8 esquinas
  const eje = (i, s) => [0, 1, 2].map((k) => (k === i ? s : 0));
  for (let i = 0; i < 3; i++) for (const s of [1, -1]) for (const t of [1, -1]) {
    const a = eje((i + 1) % 3, s), b = eje((i + 2) % 3, t), l = eje(i, 1);
    malla(1, S, (x, j) => { const o = j / S * Math.PI / 2, d = [0, 1, 2].map((k) => a[k] * Math.cos(o) + b[k] * Math.sin(o)); return [[0, 1, 2].map((k) => (a[k] + b[k]) * F + d[k] * R + l[k] * F * (x ? 1 : -1)), d]; }, C.canto);
  }
  for (const x of [1, -1]) for (const y of [1, -1]) for (const z of [1, -1]) malla(S, S, (i, j) => {
    const o = i / S * Math.PI / 2, q = j / S * Math.PI / 2, d = [Math.sin(o) * Math.cos(q) * x, Math.cos(o) * y, Math.sin(o) * Math.sin(q) * z];
    return [[x * F + d[0] * R, y * F + d[1] * R, z * F + d[2] * R], d];
  }, C.canto);
  geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return geo;
}
let mat = null; const matT = [];
/** Un dado para el tablero, con el material de dibujo animado del juego (escalones: su mapa de tonos). */
export function dado(escalones) {
  if (!mat) { mat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: escalones }); mat.userData.outlineParameters = { thickness: 0.006, color: [0.11, 0.1, 0.23], alpha: 1, visible: true }; }
  return new THREE.Mesh(geoDado(), mat);
}
/** Pone un dado del tablero de su color: 0, blanco; 1, morado (el trucado); 2, rosa (el extra). */
export function tinte(m, k) { if (k && !matT[k]) { matT[k] = mat.clone(); matT[k].color.set(k > 1 ? '#ffa3c6' : '#b7a2ff'); matT[k].userData.outlineParameters = mat.userData.outlineParameters; } m.material = k ? matT[k] : mat; }
/** Giro que deja cada número mirando hacia arriba (+y). */
export const CARA = {
  1: new THREE.Euler(0, 0, 0), 6: new THREE.Euler(Math.PI, 0, 0), 2: new THREE.Euler(-Math.PI / 2, 0, 0),
  5: new THREE.Euler(Math.PI / 2, 0, 0), 3: new THREE.Euler(0, 0, Math.PI / 2), 4: new THREE.Euler(0, 0, -Math.PI / 2),
};

// ---------- El tapete del mando ----------
const TOTAL = 1.62, LADEO = 0.44, VISTA = 15, V = (x, y, z) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
const QUIETO = !!self.matchMedia?.('(prefers-reduced-motion:reduce)').matches;
// Botes: cuándo empieza cada uno, cuánto dura y hasta dónde sube (en lados del dado)
const BOTES = [[0, 0.62, 1.25], [0.62, 0.4, 0.5], [1.02, 0.25, 0.18], [1.27, 0.15, 0.05]];
const bote = (t) => { for (const [a, d, h] of BOTES) if (t >= a && t < a + d) { const u = (t - a) / d; return 4 * u * (1 - u) * h; } return 0; };
const suave = (x) => x * x * (3 - 2 * x), lim = (x) => Math.min(1, Math.max(0, x));
let escalon = null, sombraT = null;
const tonos = () => { if (!escalon) { escalon = new THREE.DataTexture(new Uint8Array([118, 190, 255]), 3, 1, THREE.RedFormat); escalon.minFilter = escalon.magFilter = THREE.NearestFilter; escalon.needsUpdate = true; } return escalon; };
const mancha = () => {
  if (sombraT) return sombraT;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'); x.filter = 'blur(9px)'; x.fillStyle = '#052a19'; x.beginPath(); if (x.roundRect) x.roundRect(24, 24, 80, 80, 20); else x.rect(24, 24, 80, 80); x.fill();
  if (!('filter' in x)) { x.clearRect(0, 0, 128, 128); const g = x.createRadialGradient(64, 64, 18, 64, 64, 60); g.addColorStop(0, 'rgba(5,42,25,1)'); g.addColorStop(1, 'rgba(5,42,25,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }
  return (sombraT = new THREE.CanvasTexture(c));
};

/** Los dados del mando: dibuja en un lienzo lo que digan los botones .d3 de la caja (idle: esperando el toque · pre: recién tocado · hit: cayendo · data-v: su número). */
export class Tapete {
  constructor(caja) {
    this.caja = caja; this.l = []; this.t = 0; this.rueda = false;
    const cv = this.cv = document.createElement('canvas'); cv.className = 'dgl'; cv.setAttribute('aria-hidden', 'true');
    this.r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
    this.r.setPixelRatio(Math.min(devicePixelRatio || 1, MANO ? Math.max(1.5, CAL.dpr) : 2));
    this.e = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(VISTA, 1, 10, 9000);
    this.e.add(new THREE.HemisphereLight('#ffffff', '#b9c4e6', 1.55));
    const sol = new THREE.DirectionalLight('#fff4da', 2.3); sol.position.set(-0.55, 0.75, 1); this.e.add(sol);
    // El tapete se ve un poco desde delante: arriba queda el número y debajo asoma el canto
    this.mesa = new THREE.Group(); this.mesa.rotation.x = -LADEO; this.e.add(this.mesa);
    this.mat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: tonos() });
    this.mtr = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: tonos(), color: '#c9b8ff' });   // el trucado, morado como su dibujo; y el extra, rosa
    this.mex = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: tonos(), color: '#ffb3cf' });
    this.tinta = new THREE.MeshBasicMaterial({ color: '#1d1b3a', side: THREE.BackSide });
    this.base = Q().setFromAxisAngle(V(1, 0, 0), Math.PI / 2);   // del «arriba» del tablero (+y) al del tapete (+z)
    cv.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); this.quita(); });
    this.ojo = typeof ResizeObserver === 'function' ? new ResizeObserver(() => this.pide()) : null;
    this.ojo?.observe(caja);
  }
  // Pone el lienzo en la caja (los botones se vuelven a escribir en cada turno) y mira qué toca hacer con cada dado
  mira() {
    if (this.fin) return;
    const { caja, l } = this, bs = [...caja.querySelectorAll('.d3')];
    if (this.cv.parentNode !== caja) caja.append(this.cv);
    caja.classList.add('gl');
    while (l.length > bs.length) { const d = l.pop(); this.mesa.remove(d.g, d.s); }
    while (l.length < bs.length) {
      const g = new THREE.Group(), m = new THREE.Mesh(geoDado(), this.mat), o = new THREE.Mesh(geoDado(), this.tinta); o.scale.setScalar(1.062); g.add(o, m);
      const s = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshBasicMaterial({ map: mancha(), transparent: true, depthWrite: false, opacity: 0.5 }));
      s.renderOrder = -1; this.mesa.add(s, g);
      l.push({ g, s, q: this.cara(1, 0), k: '', t: 0, a: V(Math.random() - 0.5, Math.random() - 0.5, 1).normalize() });
    }
    bs.forEach((b, i) => {
      const d = l[i], c = b.classList, v = +b.dataset.v || 0, k = c.contains('hit') ? 'hit' + v : c.contains('pre') ? 'pre' : c.contains('idle') ? 'idle' : 'fijo' + v;
      d.g.children[1].material = b.dataset.tr ? this.mtr : b.dataset.ex ? this.mex : this.mat;
      if (d.k === k) return;
      d.de = d.q.clone(); d.z0 = d.z || 0; d.k = k; d.t = 0;
      if (k[0] === 'h') { d.a = V(i % 2 ? -1 : 1, 0.5 + Math.random() * 0.7, (Math.random() - 0.5) * 0.9).normalize(); d.w = (3 + Math.random()) * Math.PI * 2; d.fin = this.cara(v, (Math.random() - 0.5) * 0.7); d.dx = (bs.length > 3 ? 0 : (i - (bs.length - 1) / 2) * 0.14) + (Math.random() - 0.5) * 0.12; d.dy = 0.1 + Math.random() * 0.12; }
      if (k[0] === 'f') { d.q = this.cara(v || [4, 2, 5][i % 3], (i % 2 ? -1 : 1) * 0.22); d.z = 0; }
      if (QUIETO && k[0] === 'h') d.t = TOTAL;
    });
    this.pide();
  }
  cara(v, giro) { return Q().setFromAxisAngle(V(0, 0, 1), giro).multiply(this.base).multiply(Q().setFromEuler(CARA[v])); }
  pide() { if (!this.rueda && !this.fin) { this.rueda = true; this.ant = performance.now(); requestAnimationFrame((t) => this.paso(t)); } }
  paso(ahora) {
    this.rueda = false;
    if (this.fin || !this.cv.getClientRects().length) return;   // no se ve: se para y ya lo despertará mira()
    const dt = Math.min(0.05, Math.max(0, (ahora - this.ant) / 1000)); this.ant = ahora; this.t += dt;
    if (this.mide()) {
      let mas = false;
      this.l.forEach((d, i) => { mas = this.mueve(d, i, dt) || mas; });
      this.r.render(this.e, this.cam);
      if (mas) { this.rueda = true; requestAnimationFrame((t) => this.paso(t)); }
    }
  }
  // Un punto de la escena es un píxel: la cámara se pone a la distancia justa y cada dado va donde está su botón
  mide() {
    const c = this.cv.getBoundingClientRect(), bs = this.caja.querySelectorAll('.d3');
    if (c.width < 2 || c.height < 2) return false;
    if (this.w !== c.width || this.h !== c.height) {
      this.w = c.width; this.h = c.height; this.r.setSize(c.width, c.height, false);
      this.cam.aspect = c.width / c.height; this.cam.position.set(0, 0, c.height / 2 / Math.tan(THREE.MathUtils.degToRad(VISTA / 2))); this.cam.updateProjectionMatrix();
    }
    this.l.forEach((d, i) => { const b = bs[i]?.getBoundingClientRect(); if (b) { d.s0 = b.width * 0.8; d.x = b.left + b.width / 2 - c.left - c.width / 2; d.y = (c.top + c.height / 2 - b.top - b.height / 2 - d.s0 / 2 * Math.sin(LADEO)) / Math.cos(LADEO); } });
    return true;
  }
  mueve(d, i, dt) {
    d.t += dt;
    const k = d.k[0], s = d.s0 || 60, t = d.t;
    let x = 0, y = 0, z = 0, mas = true, e = 1;
    if (k === 'i') {   // esperando el toque: flota y da vueltas despacio, enseñando todas sus caras
      const u = suave(lim(t / 0.35));
      z = (0.2 + Math.sin(this.t * 2.3 + i * 1.7) * 0.09) * u + d.z0 * (1 - u); e = 1 + Math.sin(this.t * 4.6) * 0.022;
      d.q = Q().setFromAxisAngle(V(i % 2 ? -0.5 : 0.5, 1, 0.25).normalize(), dt * 0.95).multiply(d.q);
      if (QUIETO) { d.q = this.cara(1, i % 2 ? -0.25 : 0.2); mas = false; z = 0; }
    } else if (k === 'p') {   // recién tocado: salta y gira rápido mientras llega la tirada
      z = d.z0 + (0.95 - d.z0) * suave(lim(t / 0.2)); d.q = Q().setFromAxisAngle(d.a, dt * 15).multiply(d.q);
      if (QUIETO) mas = false;
    } else if (k === 'h') {   // cae: bota tres veces, cada vez más bajo, y se queda en su número
      const u = lim(t / 1.36), g = d.w * Math.pow(1 - u, 2.1), f = Q().setFromAxisAngle(d.a, g).multiply(d.fin), m = lim(t / 0.16);
      d.q = m < 1 ? d.de.clone().slerp(f, suave(m)) : f;
      z = bote(t) + d.z0 * (1 - suave(lim(t / 0.3)));
      const a = 1 - suave(lim(t / 1.3)); x = d.dx * (1 - a) + Math.sin(u * Math.PI) * d.dx * 0.8; y = d.dy * Math.sin(u * Math.PI) * 1.4;
      if (t >= TOTAL) { d.q = d.fin.clone(); z = 0; const p = lim((t - TOTAL) / 0.3); e = 1 + Math.sin(p * Math.PI) * 0.1; mas = p < 1; }
    } else mas = false;
    d.z = z;
    // Nunca atraviesa el tapete: se apoya en la esquina, el canto o la cara que tenga más baja
    const m = new THREE.Matrix4().makeRotationFromQuaternion(d.q).elements, apoyo = F * (Math.abs(m[2]) + Math.abs(m[6]) + Math.abs(m[10])) + R;
    d.g.quaternion.copy(d.q); d.g.scale.setScalar(s * e); d.g.position.set(d.x + x * s, d.y + y * s, (z + apoyo * e) * s);
    const alto = 1 / (1 + z * 1.1);
    d.s.position.set(d.x + (x + 0.07 + z * 0.3) * s, d.y + (y - 0.09 - z * 0.36) * s, 0.5); d.s.scale.setScalar(s * (0.98 + z * 0.22)); d.s.rotation.z = Math.atan2(m[1], m[0]) * (z < 0.05 ? 1 : 0); d.s.material.opacity = 0.62 * alto;
    return mas;
  }
  /** Sin 3D (o al salir de la partida): vuelven los dados sencillos y se suelta la memoria. */
  quita() {
    if (this.fin) return;
    this.fin = true; this.ojo?.disconnect(); this.caja.classList.remove('gl'); this.cv.remove();
    for (const d of this.l) { d.s.geometry.dispose(); d.s.material.dispose(); }
    this.mat.dispose(); this.mtr.dispose(); this.mex.dispose(); this.tinta.dispose(); this.r.dispose(); try { this.r.forceContextLoss(); } catch { /* ya estaba perdido */ }
  }
}

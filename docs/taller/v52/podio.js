// CoCo Party: el podio de cada uno (base, color y adorno) y los bailes. Solo dibujos y movimientos: qué hay y qué cuesta está en catalogo.js.
import * as THREE from './vendor/three.module.min.js';
import { toon, flat, mesh, G, fuse } from './scene.js';
import { partesPo } from './catalogo.js';

const PI = Math.PI, sen = Math.sin, cos = Math.cos;
const mezcla = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
const osc = (c, k = 0.3) => mezcla(c, '#14122b', k), cla = (c, k = 0.4) => mezcla(c, '#ffffff', k);
const liso = (c) => toon(c, { outline: false });
const corro = (n, r, f, de = 0) => { for (let i = 0; i < n; i++) { const a = de + (i / n) * PI * 2; f(sen(a) * r, cos(a) * r, a, i); } };

// ---------- Líquidos ----------
// Un dibujo que se repite sin costuras, a manchas planas. Corre moviendo su desplazamiento: es el mismo para todos los podios.
function manchas(cols, cortes, semilla, nx, ny) {
  const T = 128, cv = document.createElement('canvas'); cv.width = cv.height = T; const q = cv.getContext('2d'), im = q.createImageData(T, T), C = cols.map((c) => [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16)));
  const az = (x, y, o) => { const v = sen((x * 127.1 + y * 311.7 + o * 74.7 + semilla) * 0.7) * 43758.5453; return v - Math.floor(v); }, sua = (x) => x * x * (3 - 2 * x);
  const ruido = (u, v, a, b, o) => { const x = u * a, y = v * b, i = Math.floor(x), j = Math.floor(y), f = sua(x - i), g = sua(y - j), p = (m, n) => az((i + m) % a, (j + n) % b, o); return (p(0, 0) * (1 - f) + p(1, 0) * f) * (1 - g) + (p(0, 1) * (1 - f) + p(1, 1) * f) * g; };
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const u = x / T, v = y / T, n = 1 - Math.abs(ruido(u, v, nx, ny, 0) * 0.68 + ruido(u, v, nx * 2, ny * 2, 5) * 0.32 - 0.5) * 2; let k = 0; while (k < cortes.length && n > cortes[k]) k++;
    im.data.set([...C[k], 255], (y * T + x) * 4);
  }
  q.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.userData.keep = true; return t;
}
const LIQ = {}, liquido = (id) => LIQ[id] ||= (() => { const m = flat('#ffffff', { fresh: true }); m.map = id === 'lava' ? manchas(['#c22b12', '#f0501a', '#ff8a1f', '#ffd447'], [0.42, 0.68, 0.87], 3, 4, 3) : manchas(['#e08c0c', '#f7b21c', '#ffd23f', '#fff3b8'], [0.36, 0.62, 0.88], 9, 7, 2); m.side = THREE.DoubleSide; m.userData.keep = true; return m; })();
/** Una tira que sigue una curva: pt(v) da [radio, alto, medio ancho] de arriba (0) abajo (1) en el ángulo r. El dibujo corre hacia abajo. */
function chorro(r, pt, largo, bulto = 0.05, n = 12, m = 5) {
  const P = [], U = [], I = [], N = [];
  for (let i = 0; i <= n; i++) { const [R, y, w] = pt(i / n); for (let j = 0; j <= m; j++) { const k = j / m * 2 - 1, a = r + k * w / R, Q = R + bulto * (1 - k * k); P.push(sen(a) * Q, y, cos(a) * Q); N.push(sen(a), 0, cos(a)); U.push(k * w * 0.9, -i / n * largo * 0.7); if (i < n && j < m) { const b = i * (m + 1) + j; I.push(b, b + m + 1, b + 1, b + 1, b + m + 1, b + m + 2); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}
// Un anillo tumbado con el dibujo del líquido (el charco)
function charco(r0, r1, y) { const g = new THREE.RingGeometry(r0, r1, 40, 1), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) * 0.55, p.getY(i) * 0.55); g.rotateX(-PI / 2); g.translate(0, y, 0); return g; }
function uneGeo(l) {
  const P = [], N = [], U = [], I = []; let o = 0;
  for (const g of l) { P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); U.push(...g.attributes.uv.array); for (const x of g.index.array) I.push(x + o); o += g.attributes.position.count; g.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}
const correMalla = (g, id, geos) => { const m = new THREE.Mesh(uneGeo(geos), liquido(id)); m.castShadow = false; g.add(m); return m; };
const trocitos = (g, geo, mat, n) => { const q = new THREE.InstancedMesh(geo, mat, n); q.frustumCulled = false; q.castShadow = false; g.add(q); return q; };
const frac = (x) => x - Math.floor(x), azI = (i, k) => frac(sen(i * 12.9898 + k * 78.233) * 43758.5453);

// ---------- Bases ----------
// Todas miden 1 de radio (1,16 el borde), van de y = 0 a y = h, y arriba son planas. El color elegido se tiene que ver de lejos.
const BASE = {
  clasico(g, h, c) {
    g.add(mesh(G.cyl, toon('#ffffff'), [0, h / 2 - 0.04, 0], [1.02, h - 0.08, 1.02]), mesh(G.cyl, toon('#c9cfe8'), [0, 0.09, 0], [1.2, 0.18, 1.2]), mesh(G.cyl, toon(c), [0, h - 0.1, 0], [1.16, 0.2, 1.16]));
  },
  arena(g, h, c) {
    const a = toon('#f3cf8a'), b = toon('#dba95c');
    g.add(mesh(new THREE.CylinderGeometry(0.98, 1.14, 1, 24), a, [0, h / 2, 0], [1, h, 1]), mesh(G.cyl, b, [0, 0.07, 0], [1.24, 0.14, 1.24]), mesh(G.cyl, a, [0, h - 0.12, 0], [1.1, 0.24, 1.1]), mesh(G.cyl, toon(c), [0, h - 0.3, 0], [1.13, 0.13, 1.13]));
    corro(12, 1.03, (x, z, r) => { if (z < 0.75) g.add(mesh(G.box, a, [x, h + 0.09, z], [0.26, 0.2, 0.15], [0, r, 0])); });   // almenas, menos por delante
    if (h > 0.6) for (const s of [-1, 0, 1]) { const r = s * 0.62, y = h * 0.42; g.add(mesh(G.box, liso('#7a4f22'), [sen(r) * 1.04, y, cos(r) * 1.04], [0.2, Math.min(0.42, h * 0.4), 0.09], [0, r, 0]), mesh(G.half, liso('#7a4f22'), [sen(r) * 1.04, y + Math.min(0.21, h * 0.2), cos(r) * 1.04], [0.1, 0.1, 0.045], [0, r, 0])); }
    for (const [r, k] of [[-1.05, 0.13], [1.1, 0.12], [0.32, 0.1]]) g.add(mesh(G.half, toon(cla(c, 0.55)), [sen(r) * 1.2, 0.13, cos(r) * 1.2], [k, k, k], [0.5, r, 0]));
  },
  hielo(g, h, c) {
    const a = toon('#8fdcf7'), b = toon('#c9f1ff'), hex = new THREE.CylinderGeometry(0.98, 1.08, 1, 7);
    g.add(mesh(hex, a, [0, h / 2, 0], [1, h, 1]), mesh(G.cyl, toon('#ffffff'), [0, 0.07, 0], [1.24, 0.14, 1.24]), mesh(G.cyl, toon('#ffffff'), [0, h - 0.07, 0], [1.14, 0.14, 1.14]), mesh(G.cyl, toon(c), [0, h - 0.19, 0], [1.1, 0.1, 1.1]));
    corro(15, 1.06, (x, z, r, i) => { const l = Math.min(h * 0.55, 0.2 + 0.24 * Math.abs(sen(i * 2.3))); g.add(mesh(G.cone, b, [x, h - 0.2 - l / 2, z], [0.09, l, 0.09], [PI, 0, 0])); });
    if (h > 0.5) for (const [r, y, k] of [[-0.5, 0.36, 0.2], [0.34, 0.24, 0.15], [0.86, 0.42, 0.13]]) g.add(mesh(G.box, liso('#e6faff'), [sen(r) * 0.99, h * y, cos(r) * 0.99], [k * 0.4, k * 1.9, 0.05], [0, r, 0.5]));
    for (const [r, k] of [[-0.9, 0.24], [0.75, 0.2], [1.9, 0.26], [-2.1, 0.22]]) g.add(mesh(G.sphere, toon('#ffffff'), [sen(r) * 1.12, 0.1, cos(r) * 1.12], [k, k * 0.7, k]));
  },
  tarta(g, h, c) {
    const cr = toon('#fff6ea');
    g.add(mesh(G.cyl, toon('#d79a56'), [0, h / 2, 0], [1.02, h, 1.02]), mesh(G.cyl, toon('#eef1fb'), [0, 0.05, 0], [1.3, 0.1, 1.3]), mesh(G.cyl, toon(c), [0, h - 0.13, 0], [1.13, 0.26, 1.13]), mesh(G.cyl, cr, [0, h - 0.02, 0], [0.98, 0.05, 0.98]));
    if (h > 0.55) g.add(mesh(G.cyl, cr, [0, h * 0.42, 0], [1.06, Math.min(0.16, h * 0.2), 1.06]));
    corro(16, 1.05, (x, z, r, i) => { const l = 0.13 + 0.12 * Math.abs(sen(i * 1.9 + 0.6)); g.add(mesh(G.sphere, toon(c), [x, h - 0.26, z], [0.15, l, 0.12], [0, r, 0])); });   // el glaseado que chorrea
    corro(14, 1.12, (x, z) => g.add(mesh(G.sphere, cr, [x, 0.15, z], [0.15, 0.13, 0.15])));
    const co = ['#ffd23f', '#36c9ff', '#ffffff', '#2fcf76'];
    corro(18, 1.14, (x, z, r, i) => g.add(mesh(G.box, liso(co[i % 4]), [x, h - 0.08 - (i % 3) * 0.06, z], [0.1, 0.035, 0.03], [0, r, i * 1.3])));
    corro(6, 0.98, (x, z) => { if (z < 0.6) g.add(mesh(G.sphere, toon('#ff2f55'), [x, h + 0.07, z], 0.1)); }, PI / 6);
  },
  volcan(g, h, c, u, vivo) {
    // Roca oscura con el cráter rebosando: la lava baja en ríos hasta un charco que burbujea, y saltan ascuas
    const a = toon('#4a3440'), b = toon('#6b4a52'), roca = new THREE.DodecahedronGeometry(1, 0), Ry = (y) => 0.99 + 0.17 * (1 - y / h);
    g.add(mesh(new THREE.CylinderGeometry(0.98, 1.16, 1, 11), a, [0, h / 2, 0], [1, h, 1]), mesh(G.cyl, toon(c), [0, h - 0.2, 0], [1.06, 0.13, 1.06]), mesh(G.cyl, b, [0, h - 0.02, 0], [0.9, 0.05, 0.9]), mesh(G.cyl, toon('#3a2731'), [0, 0.04, 0], [1.42, 0.08, 1.42]));
    corro(15, 1.36, (x, z, r, i) => g.add(mesh(roca, i % 2 ? a : b, [x, 0.09, z], [0.13 + (i % 3) * 0.025, 0.12 + (i % 2) * 0.05, 0.13], [i, r, 0])));
    const rios = [[-0.95, 1, 0.13], [-0.32, 1, 0.2], [0.36, 0.62, 0.12], [0.86, 1, 0.17], [1.75, 1, 0.2], [2.7, 1, 0.22], [-2.5, 0.7, 0.14], [-1.75, 1, 0.18]], L = [charco(1.0, 1.32, 0.105)];
    L.push(uneGeo([charco(0.88, 1.06, h + 0.012)]));
    for (let i = 0; i < 24; i++) L.push(chorro(i / 24 * PI * 2, (v) => [1.045 + 0.02 * sen(v * PI), h + 0.012 - v * (0.1 + 0.05 * sen(i * 2.6)), 0.145], 0.2, 0, 3, 2));   // el borde que rebosa
    for (const [r, l, w] of rios) L.push(chorro(r, (v) => { const y = h - 0.02 - v * (h - 0.12) * l; return [Math.max(Ry(y), y > h - 0.28 ? 1.065 : 0) + 0.012, y, w * (0.72 + 0.32 * sen(v * 7 + r * 5)) * (l < 1 && v > 0.8 ? Math.sqrt(Math.max(0.02, (1 - v) / 0.2)) : 1) + (v > 0.86 && l === 1 ? (v - 0.86) * 0.9 : 0)]; }, h * l));
    correMalla(vivo, 'lava', L);
    const bur = trocitos(vivo, G.half, liso('#ffb52e'), 7), asc = trocitos(vivo, new THREE.OctahedronGeometry(0.045, 0), flat('#ffc23d'), 16);
    u.mueve = (t, M) => {
      for (let i = 0; i < 7; i++) { const f = frac(t * (0.45 + azI(i, 1) * 0.3) + azI(i, 2)), n = Math.floor(t * (0.45 + azI(i, 1) * 0.3) + azI(i, 2)), r = azI(i, 3 + n % 9) * PI * 2, k = f < 0.8 ? 0.11 * Math.sqrt(f / 0.8) * (0.6 + azI(i, 4) * 0.5) : 0.0001; bur.setMatrixAt(i, M.makeScale(k, k, k).setPosition(sen(r) * 1.17, 0.1, cos(r) * 1.17)); }
      for (let i = 0; i < 16; i++) { const f = frac(t * (0.3 + azI(i, 5) * 0.25) + azI(i, 6)), r = azI(i, 7) * PI * 2, R = 1.08 + 0.18 * f + 0.05 * sen(t * 3 + i), k = Math.sin(f * PI) * 1.15 + 0.001; asc.setMatrixAt(i, M.makeScale(k, k * 1.5, k).setPosition(sen(r + f * 0.5) * R, (i % 2 ? h : 0.1) + f * 0.95, cos(r + f * 0.5) * R)); }
      bur.instanceMatrix.needsUpdate = asc.instanceMatrix.needsUpdate = true;
    };
  },
  oro(g, h, c, u, vivo) {
    // Una fuente: por debajo del borde salen ocho caños de oro líquido que caen en la pila de abajo
    const a = toon('#ffc21f'), b = toon('#ffe98a'), d = toon('#e39a12'), N = 8, y0 = h - 0.3, yp = 0.2, sale = (i) => PI / N + i / N * PI * 2;
    g.add(mesh(G.cyl, a, [0, h / 2, 0], [0.86, h, 0.86]), mesh(G.cyl, b, [0, 0.3, 0], [0.95, 0.1, 0.95]), mesh(G.cyl, b, [0, h - 0.24, 0], [0.98, 0.08, 0.98]), mesh(G.cyl, a, [0, h - 0.09, 0], [1.13, 0.18, 1.13]), mesh(G.cyl, toon(c), [0, h + 0.005, 0], [0.97, 0.02, 0.97]));
    g.add(mesh(new THREE.LatheGeometry([[0, 0], [1.3, 0], [1.42, 0.1], [1.4, 0.27], [1.31, 0.27], [1.29, 0.12]].map(([x, y]) => new THREE.Vector2(x, y)), 40), d), mesh(new THREE.TorusGeometry(1.36, 0.045, 8, 44), b, [0, 0.27, 0], 1, [PI / 2, 0, 0]));
    if (h > 0.6) corro(16, 0.86, (x, z) => g.add(mesh(G.cyl, b, [x, h / 2, z], [0.06, h - 0.5, 0.06])));
    corro(N, 1.14, (x, z, r) => g.add(mesh(G.sphere, toon(c), [x, h - 0.09, z], [0.09, 0.09, 0.05], [0, r, 0])));
    for (let i = 0; i < N; i++) { const r = sale(i); g.add(mesh(G.cyl, d, [sen(r) * 0.98, y0 + 0.02, cos(r) * 0.98], [0.075, 0.2, 0.075], [PI / 2, r, 0, 'YXZ'])); }
    const L = [charco(0.86, 1.33, yp), charco(0.97, 1.12, h + 0.008)];
    for (let i = 0; i < N; i++) { const r = sale(i), f = (v) => [1.07 + 0.14 * Math.sqrt(v), y0 + 0.02 - v * v * (y0 - yp), 0.055 + 0.028 * v + (v > 0.9 ? (v - 0.9) * 0.8 : 0)]; L.push(chorro(r, f, h * 0.8, 0.055), chorro(r, f, h * 0.8, -0.04)); }
    correMalla(vivo, 'oro', L);
    const got = trocitos(vivo, G.sphere, liso('#ffdc55'), N * 3), ond = trocitos(vivo, new THREE.TorusGeometry(1, 0.13, 4, 18).rotateX(PI / 2), liso('#fff0a8'), N), br = trocitos(vivo, estrella(), flat('#ffffff'), 7);
    u.mueve = (t, M) => {
      for (let i = 0; i < N; i++) {
        const r = sale(i), x = sen(r) * 1.21, z = cos(r) * 1.21, o = frac(t * 0.9 + azI(i, 1)), k = 0.05 + 0.1 * o; ond.setMatrixAt(i, M.makeScale(k, 0.09 * (1 - o) + 0.001, k).setPosition(x, yp + 0.012, z));
        for (let j = 0; j < 3; j++) { const e = i * 3 + j, f = frac(t * 1.5 + azI(e, 2)), q = azI(e, 3 + Math.floor(t * 1.5 + azI(e, 2)) % 7) * PI * 2, w = 0.034 * (1 - f * 0.6); got.setMatrixAt(e, M.makeScale(w, w, w).setPosition(x + sen(q) * 0.12 * f, yp + 0.62 * f * (1 - f) * (0.5 + azI(e, 4)), z + cos(q) * 0.12 * f)); }
      }
      for (let i = 0; i < 7; i++) { const w = t * 0.55 + azI(i, 5), f = frac(w), r = -1.5 + 3 * azI(i, 6 + Math.floor(w) % 11), k = 0.12 * Math.max(0.001, sen(Math.min(1, f * 2) * PI)), arr = i % 2; M.makeRotationY(r); M.scale(new THREE.Vector3(k, k, k)); br.setMatrixAt(i, M.setPosition(sen(r) * (arr ? 1.17 : 1.42), arr ? h - 0.06 : 0.27, cos(r) * (arr ? 1.17 : 1.42))); }
      got.instanceMatrix.needsUpdate = ond.instanceMatrix.needsUpdate = br.instanceMatrix.needsUpdate = true;
    };
  },
};
let _es = null; const estrella = () => { if (!_es) { const s = new THREE.Shape(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 0.2 : 1, w = i / 8 * PI * 2; s[i ? 'lineTo' : 'moveTo'](sen(w) * r, cos(w) * r); } s.closePath(); _es = new THREE.ShapeGeometry(s); _es.userData.keep = true; } return _es; };

// ---------- Adornos ----------
// Una hoja de palmera: sale hacia +z, se arquea y cae, con las puntas dentadas y un pliegue en medio
let _pa = null; const palma = () => { if (!_pa) { const P = [], I = [], n = 11; for (let i = 0; i <= n; i++) { const v = i / n, w = 0.2 * (1 - 0.8 * v) * (0.6 + 0.7 * sen(v * PI)), z = v * 0.95, y = 0.42 * sen(v * 2.5) - v * v * 0.5; P.push(-w, y - w * 0.55, z, 0, y, z, w, y - w * 0.55, z); if (i < n) { const o = i * 3; I.push(o, o + 1, o + 3, o + 1, o + 4, o + 3, o + 1, o + 2, o + 4, o + 2, o + 5, o + 4); } } _pa = new THREE.BufferGeometry(); _pa.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); _pa.setIndex(I); _pa.computeVertexNormals(); _pa.userData.keep = true; } return _pa; };
// Van a los lados o detrás, dentro del ancho del podio: ni tapan al animal ni se meten en el de al lado.
const ADORNO = {
  flores(g, c) {
    const co = [c, '#ffffff', cla(c, 0.5)];
    corro(13, 1.03, (x, z, r, i) => {
      if (Math.abs(r - PI) < 0.3) return;
      const k = 0.075 + (i % 3) * 0.012, f = new THREE.Group();
      corro(5, k * 1.25, (a, b) => f.add(mesh(G.sphere, toon(co[i % 3]), [a, b, 0], [k, k, k * 0.55])));
      f.add(mesh(G.sphere, toon('#ffc21f'), [0, 0, k * 0.4], k * 0.75)); f.position.set(x, 0.07 + (i % 2) * 0.03, z); f.rotation.set(-0.35, r, 0); g.add(f);
      g.add(mesh(G.sphere, toon(i % 2 ? '#2fae56' : '#3ecb68'), [x * 0.985 + cos(r) * 0.14, 0.03, z * 0.985 - sen(r) * 0.14], [0.13, 0.05, 0.08], [0, r, 0]));
    }, 0.16);
  },
  globos(g, c, u) {
    const co = [c, '#ffd23f', cla(c, 0.55)];
    u.globos = [-1, 1].map((s) => {
      const q = new THREE.Group(); q.position.set(s * 0.86, 0, -0.5);
      [[0, 1.55, 0], [-s * 0.2, 1.98, -0.16], [s * 0.16, 2.08, 0.04]].forEach(([x, y, z], i) => {
        q.add(mesh(G.sphere, toon(co[(i + (s > 0)) % 3]), [x, y, z], [0.21, 0.26, 0.21]), mesh(G.cone, toon(co[(i + (s > 0)) % 3]), [x, y - 0.27, z], [0.05, 0.07, 0.05]), mesh(G.sphere, liso('#ffffff'), [x - 0.08, y + 0.1, z + 0.16], [0.04, 0.06, 0.03]));
        const l = Math.hypot(x, y - 0.3), m = mesh(G.cyl, liso('#fffdf7'), [x / 2, (y - 0.3) / 2, z / 2], [0.011, l, 0.011], [z / l, 0, -x / l]); m.castShadow = false; q.add(m);
      });
      q.add(mesh(G.sphere, toon('#8b5fd6'), [0, 0.07, 0], [0.12, 0.08, 0.12]));
      fuse(q); g.add(q); return q;
    });
  },
  antor(g, c, u) {
    u.llamas = [];
    for (const s of [-1, 1]) {
      const x = s * 0.9, z = -0.42;
      g.add(mesh(G.cyl, toon('#8a5a33'), [x, 0.55, z], [0.055, 1.1, 0.055]), mesh(G.cyl, toon(c), [x, 0.72, z], [0.075, 0.1, 0.075]), mesh(new THREE.CylinderGeometry(0.17, 0.09, 0.2, 12), toon('#4b4668'), [x, 1.14, z]));
      const f = new THREE.Group(); f.position.set(x, 1.2, z);
      f.add(mesh(G.sphere, flat('#ff6a1c'), [0, 0.15, 0], [0.16, 0.18, 0.16]), mesh(G.cone, flat('#ff6a1c'), [0, 0.36, 0], [0.135, 0.36, 0.135]), mesh(G.sphere, flat('#ffd23f'), [0, 0.13, 0.09], [0.1, 0.13, 0.09]), mesh(G.cone, flat('#ffd23f'), [0, 0.28, 0.075], [0.075, 0.2, 0.075]));
      f.traverse((o) => { o.castShadow = false; }); g.add(f); u.llamas.push(f);
    }
  },
  trono(g, c) {
    const a = toon('#ffc21f'), t = toon(c), z = -0.8;
    g.add(mesh(G.box, a, [0, 0.98, z], [1.36, 1.96, 0.16]), mesh(G.box, t, [0, 0.98, z + 0.07], [1.1, 1.7, 0.08]), mesh(G.cyl, a, [0, 1.96, z], [0.68, 0.16, 0.42], [PI / 2, 0, 0]), mesh(G.cyl, t, [0, 1.96, z + 0.06], [0.54, 0.1, 0.3], [PI / 2, 0, 0]));
    for (const s of [-1, 1]) g.add(mesh(G.cyl, a, [s * 0.72, 1.02, z], [0.09, 2.04, 0.09]), mesh(G.sphere, a, [s * 0.72, 2.14, z], 0.15), mesh(G.box, a, [s * 0.76, 0.52, z + 0.32], [0.13, 0.13, 0.6]), mesh(G.sphere, a, [s * 0.76, 0.52, z + 0.64], 0.12), mesh(G.cyl, a, [s * 0.76, 0.26, z + 0.58], [0.05, 0.5, 0.05]));
    g.add(mesh(G.cone, a, [0, 2.52, z], [0.12, 0.3, 0.1]), mesh(G.sphere, toon(cla(c, 0.3)), [0, 2.42, z + 0.03], 0.13));
  },
  copa(g, c) {
    const a = toon('#ffc21f'), b = toon('#ffe98a'), pie = toon(osc(c, 0.35)), vaso = new THREE.CylinderGeometry(0.21, 0.1, 0.34, 18);
    for (const s of [-1, 1]) {
      const q = new THREE.Group(); q.position.set(s * 0.86, 0, -0.3);
      q.add(mesh(G.cyl, pie, [0, 0.13, 0], [0.19, 0.26, 0.19]), mesh(G.cyl, toon(c), [0, 0.2, 0], [0.2, 0.06, 0.2]), mesh(G.cyl, a, [0, 0.36, 0], [0.05, 0.22, 0.05]), mesh(G.cyl, a, [0, 0.29, 0], [0.13, 0.05, 0.13]), mesh(vaso, a, [0, 0.62, 0]), mesh(G.cyl, b, [0, 0.79, 0], [0.235, 0.05, 0.235]), mesh(G.half, a, [0, 0.45, 0], [0.12, 0.12, 0.12], [PI, 0, 0]));
      for (const k of [-1, 1]) q.add(mesh(G.torus, a, [k * 0.21, 0.63, 0], [0.11, 0.12, 0.3]));
      const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = (i % 2 ? 0.045 : 0.1), w = i / 10 * PI * 2; st[i ? 'lineTo' : 'moveTo'](sen(w) * r, cos(w) * r); } st.closePath();
      q.add(mesh(new THREE.ExtrudeGeometry(st, { depth: 0.03, bevelEnabled: false }), liso('#ffffff'), [0, 0.64, 0.17], 1, [-0.3, 0, 0])); q.rotation.y = -s * 0.25; g.add(q);
    }
  },
  palmeras(g, c, u) {
    const tr = [toon('#b67a45'), toon('#96602f')], ho = [toon('#36b35a', { side: THREE.DoubleSide }), toon('#5fd06c', { side: THREE.DoubleSide })];
    u.palmas = [-1, 1].map((s) => {
      const q = new THREE.Group(), A = s < 0 ? 1.95 : 1.6; q.position.set(s * 0.84, 0, -0.46);
      const X = (v) => s * (0.02 + 0.24 * v * v), nudos = 9; for (let i = 0; i < nudos; i++) { const v = i / (nudos - 1); q.add(mesh(new THREE.CylinderGeometry(0.075 - v * 0.02, 0.06 - v * 0.02, A / nudos * 1.12, 9), tr[i % 2], [X(v), 0.08 + v * A, 0], 1, [0, 0, -s * 0.26 * v])); }
      const co = new THREE.Group(); co.position.set(X(1), A + 0.12, 0);
      for (let i = 0; i < 8; i++) { const w = i / 8 * PI * 2 + s * 0.3, m = mesh(palma(), ho[i % 2], [0, 0, 0], [0.62, 0.62 + (i % 3) * 0.12, 0.62], [0, w, 0]); m.castShadow = false; co.add(m); }
      for (const w of [0.4, 2.4, 4.4]) co.add(mesh(G.sphere, toon('#7a4319'), [sen(w) * 0.09, -0.07, cos(w) * 0.09], 0.075));
      q.add(co, mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.2, 14), toon(c), [0, 0.1, 0]), mesh(G.cyl, toon(cla(c, 0.45)), [0, 0.2, 0], [0.19, 0.05, 0.19])); fuse(q); g.add(q); return q;
    });
  },
};

/**
 * El podio de alguien. po: lo que lleva en el perfil; h: altura; co: el color de su animal, que es siempre el del podio.
 * Devuelve un grupo apoyado en y = 0 con userData.tic(t) para mover lo que se mueve.
 */
export function pedestal(po, h = 0.7, co = '#ff3d7f') {
  const p = partesPo(po), c = co, g = new THREE.Group(), fijo = new THREE.Group(), u = g.userData;
  BASE[p.pb](fijo, h, c, u, g);
  if (ADORNO[p.pa]) { const a = new THREE.Group(); a.position.y = h; ADORNO[p.pa](a, c, u); fijo.add(a); }
  // Lo que no se mueve se junta en pocas piezas, para que cuatro podios a la vez no frenen la tablet
  fuse(fijo, [...(u.globos || []), ...(u.llamas || []), ...(u.palmas || [])]);
  g.add(fijo);
  const M = new THREE.Matrix4();
  u.tic = (t) => {
    u.globos?.forEach((q, i) => { q.rotation.z = sen(t * 1.3 + i * 2) * 0.05; q.rotation.x = sen(t * 1.1 + i) * 0.03; });
    u.llamas?.forEach((q, i) => { q.scale.set(1 + 0.08 * sen(t * 13 + i * 3), 1 + 0.16 * sen(t * 9 + i * 2) + 0.06 * sen(t * 23), 1); q.rotation.z = 0.07 * sen(t * 7 + i); });
    u.palmas?.forEach((q, i) => { q.rotation.z = sen(t * 1.5 + i * 1.7) * 0.045; q.rotation.x = sen(t * 1.1 + i) * 0.025; });
    if (u.mueve) { if (LIQ.lava) LIQ.lava.map.offset.set(sen(t * 0.4) * 0.03, t * 0.2); if (LIQ.oro) LIQ.oro.map.offset.set(0, t * 0.95); u.mueve(t, M); }
  };
  u.tic(0.4);
  return g;
}

// ---------- Bailes ----------
// a: el animal de buildAnimal ya con su postura de reposo; x: segundos desde que empezó; cara: hacia dónde mira.
const paso = (x, d) => { const i = Math.floor(x / d), f = Math.min(1, (x / d - i) / 0.35); return [i, f * f * (3 - 2 * f)]; };
const sua = (q) => { q = Math.min(1, Math.max(0, q)); return q * q * (3 - 2 * q); };
const ROBOT = [[-1.57, 1.57, 0, 0, 0], [-2.9, 1.57, 0.45, 0.12, 0], [-1.57, 0.25, 0.45, -0.12, 0.16], [-0.25, 2.9, -0.45, 0.12, 0], [-1.57, 1.57, -0.45, 0, 0.16], [-2.4, 2.4, 0, 0.14, 0], [-0.7, 0.7, 0, -0.14, 0.2], [-2.4, 0.7, 0.3, 0, 0]];
const BAILE = {
  ola(a, u, x, c) {
    const w = x * 4.2;
    a.rotation.y = c + sen(w / 2) * 0.4; u.rig.rotation.z = sen(w) * 0.13; u.rig.position.x = sen(w) * 0.12; u.rig.position.y = Math.abs(cos(w)) * 0.07;
    u.arms[0].rotation.z = -1.7 - sen(w) * 0.75; u.arms[1].rotation.z = 1.7 - sen(w - 0.9) * 0.75; u.head.rotation.z = -sen(w) * 0.16;
  },
  cangrejo(a, u, x, c) {
    const w = x * 1.5, q = Math.abs(((w % 2) + 2) % 2 - 1) * 2 - 1, y = Math.abs(sen(x * 13)) * 0.09;
    a.rotation.y = c; u.rig.position.x = q * 0.3; u.rig.position.y = y; u.rig.scale.set(1.06, 0.9, 1.06); u.rig.rotation.z = -sen(x * 13) * 0.05;
    for (const i of [0, 1]) { u.arms[i].rotation.z = (i ? 1 : -1) * (2.35 + 0.28 * sen(x * 15 + i * 2)); u.arms[i].rotation.x = -0.35; }
    u.head.rotation.y = q * 0.25; u.head.rotation.z = sen(x * 6.5) * 0.09;
  },
  palmera(a, u, x, c) {
    const w = x * 2.5, s = sen(w), f = s * Math.abs(s);
    a.rotation.y = c; u.rig.rotation.z = -f * 0.3; u.rig.position.x = f * 0.05; u.head.rotation.z = -f * 0.24;
    u.arms[0].rotation.z = -2.55 - f * 0.4 + sen(x * 16) * 0.12 * Math.abs(s); u.arms[1].rotation.z = 2.55 - f * 0.4 + sen(x * 16 + 1) * 0.12 * Math.abs(s);
  },
  robot(a, u, x, c) {
    const [i, f] = paso(x, 0.42), A = ROBOT[i % 8], B = ROBOT[(i + 7) % 8], v = (k) => B[k] + (A[k] - B[k]) * f;
    u.arms[0].rotation.z = v(0); u.arms[1].rotation.z = v(1); a.rotation.y = c + v(2); u.head.rotation.z = 0; u.head.rotation.x = v(3); u.head.rotation.y = -v(2) * 0.8; u.rig.rotation.x = v(4); u.rig.scale.set(1, 1, 1); u.rig.position.y = f < 1 ? sen(f * PI) * 0.05 : 0;
  },
  peonza(a, u, x, c) {
    const w = x % 3.4, g = Math.min(1, w / 2.5), e = 1 - (1 - g) ** 2;   // seis vueltas cada vez más lentas y luego, mareo
    a.rotation.y = c + e * PI * 12; const l = w < 2.5 ? 0.1 + 0.12 * g : 0.2 * (1 - (w - 2.5) / 0.9);
    u.rig.rotation.z = sen(w * 7) * l; u.rig.rotation.x = cos(w * 7) * l; u.rig.position.y = w < 0.25 ? sen(w / 0.25 * PI) * 0.35 : 0;
    const b = w < 2.5 ? 1.65 - 0.35 * g : 0.9; u.arms[0].rotation.z = -b; u.arms[1].rotation.z = b; if (w >= 2.5) u.head.rotation.z = sen(w * 9) * 0.22;
  },
  voltereta(a, u, x, c) {
    const w = x % 2, r = u.rig; a.rotation.y = c; let y = 0, q = 0, s = 1, b = 0.5;
    if (w < 0.3) { s = 1 - 0.24 * sen(w / 0.3 * PI / 2); b = 0.5 + w; } else if (w < 1.05) { const v = (w - 0.3) / 0.75, e = v * v * (3 - 2 * v); y = 4 * v * (1 - v) * 1.35; q = -PI * 2 * e; s = 1.06; b = 2.5; } else if (w < 1.3) { const v = (w - 1.05) / 0.25; s = 1 - 0.22 * sen(v * PI); b = 2.4; } else { b = 2.3 + 0.35 * sen(x * 16); y = Math.abs(sen((w - 1.3) * PI / 0.35)) * 0.14; }
    r.rotation.x = q; r.position.y = y + 0.9 - 0.9 * cos(q); r.position.z = -0.9 * sen(q); r.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s)); u.arms[0].rotation.z = -b; u.arms[1].rotation.z = b;
  },
  // Se desliza de lado a lado como sobre hielo y remata con un giro
  patinaje(a, u, x, c) {
    const w = x % 4.8, r = u.rig;
    if (w < 3.2) { const p = w * PI / 1.6, s = sen(p), d = cos(p); a.rotation.y = c + d * 0.8; r.position.x = s * 0.4; r.position.y = 0.03 + 0.05 * Math.abs(d); r.scale.set(1, 1, 1); r.rotation.x = 0.17; r.rotation.z = -s * 0.2 + d * 0.05; for (const i of [0, 1]) { const o = i ? 1 : -1; u.arms[i].rotation.z = o * (1.15 + 0.3 * d * o); u.arms[i].rotation.x = 0.75 * sen(p * 2 + i * PI); } u.head.rotation.x = -0.12; u.head.rotation.z = -s * 0.12; }
    else { const v = (w - 3.2) / 1.6, e = v < 0.85 ? 1 - (1 - v / 0.85) ** 2.2 : 1, g = Math.min(1, v / 0.2) * (1 - Math.max(0, (v - 0.72) / 0.28)); a.rotation.y = c + 0.8 + e * PI * 8; r.position.x = 0; r.position.y = 0.06 + g * 0.1; r.scale.set(1 - 0.05 * g, 1 + 0.08 * g, 1 - 0.05 * g); r.rotation.x = 0.17 * (1 - g); r.rotation.z = 0; for (const i of [0, 1]) { u.arms[i].rotation.z = (i ? 1 : -1) * (1.3 + 1.6 * g); u.arms[i].rotation.x = 0; } u.head.rotation.x = -0.12 * (1 - g); u.head.rotation.z = 0; }
  },
  // Paso, paso, paso… ¡y patada!, a un lado y al otro, con las manos en quien va delante
  conga(a, u, x, c) {
    const [i, f] = paso(x, 0.36), n = i % 8, s = n < 4 ? 1 : -1, k = n % 4, v = (x / 0.36) % 1, r = u.rig, y = sen(v * PI), X = (j) => -0.27 + 0.18 * j;
    a.rotation.y = c + s * 0.32; r.position.x = s * (k < 3 ? X(k) + (X(k + 1) - X(k)) * f : 0.27);
    r.position.y = y * (k < 3 ? 0.08 : 0.17); r.rotation.z = k < 3 ? (k % 2 ? 0.09 : -0.09) * y : -s * 0.36 * y; u.head.rotation.z = k < 3 ? (k % 2 ? -0.1 : 0.1) * y : s * 0.22 * y;
    for (const q of [0, 1]) { const o = q ? 1 : -1; u.arms[q].rotation.x = -1.25 + 0.16 * sen(x * 17.45 + q * PI); u.arms[q].rotation.z = o * (k < 3 ? 0.28 : 0.28 + (o === s ? 1.5 : 0.2) * y); }
  },
  // Cuatro flexiones, arriba de un salto y a sacar músculo
  flexiones(a, u, x, c) {
    const w = x % 6.4, r = u.rig, baja = sua(w / 0.55) * (1 - sua((w - 4.25) / 0.4)), h = w > 0.6 && w < 4.2 ? 0.5 - 0.5 * cos((w - 0.6) / 0.9 * 2 * PI) : 0;
    r.rotation.z = 0; r.position.x = 0;
    if (baja > 0) { const th = (0.95 + 0.2 * h) * baja; a.rotation.y = c + 1.05 * baja; r.rotation.x = th; r.position.y = 0.13 * baja - 0.05 * h + (w > 4.2 ? sen(sua((w - 4.2) / 0.5) * PI) * 0.35 : 0); r.position.z = -0.72 * sen(th); r.scale.set(1, 1, 1); u.head.rotation.x = -0.85 * baja; u.head.rotation.z = 0; for (const i of [0, 1]) { u.arms[i].rotation.x = -th; u.arms[i].rotation.z = (i ? 1 : -1) * (0.5 - 0.25 * baja + 0.75 * h); } }
    else { const v = Math.max(0, w - 4.65), k = sua(v / 0.25) * (1 - sua((w - 6.15) / 0.25)), q = Math.floor(v / 0.6) % 2 ? 1 : -1, b = w > 4.65 ? Math.abs(sen(v / 0.6 * PI)) * k : 0; a.rotation.y = c + q * 0.3 * b; r.rotation.x = 0; r.position.z = 0; r.position.y = 0.06 * b; r.scale.set(1 + 0.05 * b, 1 - 0.03 * b, 1 + 0.05 * b); for (const i of [0, 1]) { const o = i ? 1 : -1; u.arms[i].rotation.z = o * (0.5 + k * 1.75 + (o === q ? 0.45 : 0) * b); u.arms[i].rotation.x = -0.5 * k; } u.head.rotation.x = 0; u.head.rotation.z = -q * 0.14 * b; }
  },
  // Flota, se balancea y da una voltereta lenta, como si no pesara nada
  ingravido(a, u, x, c) {
    const w = x % 7.2, r = u.rig, k = sua(w / 1.1) * (1 - sua((w - 6.4) / 0.8)), q = -2 * PI * sua((w - 2.6) / 2.6);
    a.rotation.y = c + 0.5 * k * sen(w * 0.87); r.rotation.x = q + k * 0.16 * sen(w * 1.7); r.rotation.z = k * 0.24 * sen(w * 1.3 + 0.4); r.position.x = k * 0.1 * sen(w * 0.9); r.position.y = k * (0.42 + 0.07 * sen(w * 2.1)) + 0.9 - 0.9 * cos(q); r.position.z = -0.9 * sen(q); r.scale.set(1, 1, 1);
    for (const i of [0, 1]) { u.arms[i].rotation.z = (i ? 1 : -1) * (0.5 + k * (1.15 + 0.42 * sen(w * 2.3 + i * 1.3))); u.arms[i].rotation.x = k * 0.55 * sen(w * 1.9 + i * 2); } u.head.rotation.x = 0; u.head.rotation.z = k * 0.16 * sen(w * 1.6); u.head.rotation.y = k * 0.25 * sen(w * 1.1 + 1);
  },
};
/** Segundos que dura cada baile antes de volver a empezar: se corta siempre en un buen sitio. */
export const DURA = { ola: 4 * PI / 4.2, cangrejo: 8 / 3, palmera: 2 * PI / 2.5, robot: 3.36, peonza: 3.4, voltereta: 4, patinaje: 4.8, conga: 2.88, flexiones: 6.4, ingravido: 7.2 };
export const esBaile = (k) => Object.hasOwn(BAILE, k || '');
export function baila(a, k, x, cara = 0) { if (esBaile(k)) BAILE[k](a, a.userData, Math.max(0, x), cara); }
/** Deja al animal como estaba: hay que llamarla al acabar un baile. */
export function quieto(a) { const u = a.userData; u.rig.rotation.set(0, 0, 0); u.rig.position.x = u.rig.position.z = 0; u.head.rotation.y = 0; for (const b of u.arms) b.rotation.x = 0; }

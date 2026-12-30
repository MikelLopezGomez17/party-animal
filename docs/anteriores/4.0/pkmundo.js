// Mundo de Parkour extremo: el cráter de un volcán por dentro. En medio, una torre de basalto con cabezas de animal que escupen
// lava; alrededor, la pared del cráter en terrazas; y la escalera de caracol de plataformas, agarrada a la torre con vigas.
// Todo lo quieto va fundido por sectores para que la tablet solo dibuje lo que ve.
// La simulación (pksim.js) trabaja con el camino desenrollado: aquí se enrolla. giro(s) = ángulo; lugar(x, y, s) = sitio de verdad.
import * as THREE from './vendor/three.module.min.js';
import { toon } from './scene.js';
import { ahora } from './luz.js';
import { noiseTex, lavaUniforms, BANDS, fallMaterial } from './mg-lava.js';

export const RA = 11, TR = 6.3;                // radio del camino y de la torre
export const RW = 35;                          // radio de la pared del cráter: la cámara va siempre por dentro
export const giro = (s) => s / RA;
export const lugar = (x, y, s, o = new THREE.Vector3()) => o.set((RA + x) * Math.sin(s / RA), y, (RA + x) * Math.cos(s / RA));
const noOut = (m) => { m.userData.outlineParameters = { visible: false }; return m; };
const MOONLAVA = ['#1a1040', '#43208c', '#8a3df0', '#d68bff', '#fbe2ff'];
const V1 = new THREE.Vector3(), N1 = new THREE.Vector3(), M1 = new THREE.Matrix4(), N3 = new THREE.Matrix3(), Q1 = new THREE.Quaternion(), E1 = new THREE.Euler(), S1 = new THREE.Vector3(), C1 = new THREE.Color(), C2 = new THREE.Color();

// Lago de lava con costra oscura que deriva y vetas brillantes; a lo lejos se pierde en la bruma
function lakeMaterial(tN, U, fog) {
  return noOut(new THREE.ShaderMaterial({
    uniforms: { ...U, cF: { value: new THREE.Color(fog) } },
    vertexShader: 'varying vec2 vP; varying float vD; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xz; vec4 mv = viewMatrix * w; vD = -mv.z; gl_Position = projectionMatrix * mv; }',
    fragmentShader: `
uniform sampler2D tN; uniform float uT; uniform vec3 c0; uniform vec3 c1; uniform vec3 c2; uniform vec3 c3; uniform vec3 c4; uniform vec3 cF;
varying vec2 vP; varying float vD;
void main() {
  vec2 q = vP * 0.075;
  vec4 w = texture2D(tN, q * 0.45 + vec2(uT * 0.006, -uT * 0.004));
  vec2 warp = (w.ra - 0.5) * 0.3;
  vec4 a = texture2D(tN, q + warp + vec2(uT * 0.004, uT * 0.011));
  vec4 b = texture2D(tN, q * 2.6 - warp * 1.2 + vec2(-uT * 0.021, uT * 0.035));
  float rr = length(vP), e = max(1.0 - (rr - 6.0) / 9.0, (rr - 21.0) / 9.0);
  float vein = 1.0 - smoothstep(0.03, 0.15, a.g);
  float cool = smoothstep(0.42, 0.50, a.b * 0.75 + w.r * 0.35 + sin(uT * 0.25 + a.b * 20.0) * 0.04);
  float molten = 0.46 + (b.r - 0.5) * 0.7 + (w.a - 0.5) * 0.35 + 0.06 * sin(uT * 1.9 + w.r * 14.0);
  float crust = 0.25 + b.a * 0.1;
  float heat = mix(molten, crust, cool * (1.0 - vein));
  heat += vein * mix(0.14, 0.36, cool);
  heat = mix(heat, 0.4, smoothstep(18.0, 52.0, vD) * 0.6);
  heat += smoothstep(0.8, 1.02, e) * 0.3;
  ${BANDS.replace('gl_FragColor = vec4(col, 1.0);', 'gl_FragColor = vec4(mix(col, cF, smoothstep(40.0, 95.0, vD)), 1.0);')}
}`,
  }));
}

// Saco de triángulos con el color ya puesto: luz de arriba y resplandor de la lava por abajo
class Bag {
  constructor(glow, dir = 1) { this.p = []; this.c = []; this.dir = dir; this.glow = new THREE.Color(glow); }
  add(geo, col, p, s = [1, 1, 1], r = [0, 0, 0], o = {}) {
    const g = geo.index ? (geo.userData.flat ||= geo.toNonIndexed()) : geo, pos = g.attributes.position, n = pos.count;
    M1.compose(V1.set(...p), Q1.setFromEuler(E1.set(...r)), S1.set(...s)); N3.getNormalMatrix(M1);
    C1.set(col);
    const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
    for (let i = 0; i < n; i += 3) {
      A.fromBufferAttribute(pos, i).applyMatrix4(M1); B.fromBufferAttribute(pos, i + 1).applyMatrix4(M1); C.fromBufferAttribute(pos, i + 2).applyMatrix4(M1);
      N1.subVectors(B, A).cross(V1.subVectors(C, A)).normalize();
      // Luz: la cara que mira a la cámara (hacia fuera en la torre, hacia dentro en la pared) y la de arriba, más claras
      const q = Math.hypot(A.x, A.z) || 1, rad = ((N1.x * A.x + N1.z * A.z) / q) * this.dir, tan = (N1.x * A.z - N1.z * A.x) / q, sh = o.lit ? 1 : 0.6 + 0.4 * Math.max(0, N1.y) + 0.17 * rad - 0.13 * tan;
      for (const v of [A, B, C]) {
        this.p.push(v.x, v.y, v.z);
        C2.copy(C1).multiplyScalar(sh);
        if (!o.lit) C2.lerp(this.glow, N1.y < -0.3 ? 0.3 : 0.06);
        this.c.push(C2.r, C2.g, C2.b);
      }
    }
  }
  mesh(mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    return new THREE.Mesh(g, mat);
  }
}

// Losa: piedra con el borde de arriba más ancho; la cara de arriba usa la mitad superior del dibujo y los lados la inferior
export function slabGeo(seg = 3) {
  const P = [], U = [], C = [], N = [];
  const box = (k, y1, y0, top) => {
    const g = new THREE.BoxGeometry(k, y1 - y0, k, 1, 1, seg).translate(0, (y1 + y0) / 2, 0).toNonIndexed(), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const ny = n.getY(i), up = ny > 0.5;
      P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), ny, n.getZ(i));
      U.push(up ? u.getX(i) : u.getX(i), up ? 0.25 + u.getY(i) * 0.75 : u.getY(i) * 0.12 + (top ? 0.12 : 0));
      const c = up ? (top ? 1 : 0.5) : ny < -0.5 ? 0.4 : top ? 0.82 : p.getY(i) > y1 - 0.01 ? 0.5 : 0.62;
      C.push(c, c * (up || top ? 1 : 0.86), c * (up || top ? 1 : 0.84));
    }
  };
  box(1, 0, -0.42, true); box(0.86, -0.42, -1, false);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  return g;
}

// La losa de una plataforma, doblada con la curva del camino. Sale colocada respecto a su centro, así que basta con ponerla en lugar(...)
const GS = {};
export function losa(p, more = 0) {
  const seg = p.d > 5 ? 9 : 3, src = (GS[seg] ||= slabGeo(seg)), g = src.clone(), P = g.attributes.position, N = g.attributes.normal, c = lugar(p.x, 0, p.s), v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) {
    const s = p.s - P.getZ(i) * (p.d + more); lugar(p.x + P.getX(i) * (p.w + more), P.getY(i) * (p.h + more) + more / 2, s, v).sub(c); P.setXYZ(i, v.x, v.y, v.z);
    const a = s / RA, nx = N.getX(i), nz = N.getZ(i); N.setXYZ(i, nx * Math.sin(a) - nz * Math.cos(a), N.getY(i), nx * Math.cos(a) + nz * Math.sin(a));
  }
  g.computeBoundingSphere();
  return g;
}

// Dibujo de cada tipo de plataforma (256×341: arriba la cara, abajo los lados)
function slabTex(k) {
  const W = 256, H = 341, T = 256, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const x = cv.getContext('2d'); let sd = 11 + k.length * 7 + k.charCodeAt(0);
  const r = (a, b) => { sd = (sd * 16807) % 2147483647; return a + (sd / 2147483647) * (b - a); };
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H);
  const line = (w, c, pts) => { x.lineWidth = w; x.strokeStyle = c; x.lineCap = x.lineJoin = 'round'; x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.stroke(); };
  const stone = k === 'fix' || k === 'br';
  if (stone) for (let i = 0; i < 46; i++) { x.fillStyle = i % 3 ? 'rgba(70,50,80,.10)' : 'rgba(255,255,255,.5)'; const s = r(5, 22); x.beginPath(); x.ellipse(r(0, W), r(0, T), s, s * r(0.4, 0.8), r(0, 3), 0, 7); x.fill(); }
  // Marco tallado
  x.lineWidth = 9; x.strokeStyle = stone ? 'rgba(60,42,72,.42)' : 'rgba(20,24,60,.34)'; x.strokeRect(24, 24, W - 48, T - 48);
  x.lineWidth = 4; x.strokeStyle = 'rgba(255,255,255,.75)'; x.strokeRect(31, 31, W - 62, T - 62);
  x.lineWidth = 12; x.strokeStyle = 'rgba(255,255,255,.55)'; x.strokeRect(4, 4, W - 8, T - 8);
  for (const [a, b] of [[24, 24], [W - 24, 24], [24, T - 24], [W - 24, T - 24]]) { x.fillStyle = stone ? '#ffcf5a' : '#ffffff'; x.beginPath(); x.arc(a, b, 11, 0, 7); x.fill(); x.lineWidth = 4; x.strokeStyle = 'rgba(40,28,60,.6)'; x.stroke(); }
  const ink = 'rgba(52,36,66,.42)';
  if (k === 'fix') {   // huella tallada
    x.fillStyle = ink; x.beginPath(); x.ellipse(128, 150, 34, 27, 0, 0, 7); x.fill();
    for (const [a, b, c] of [[84, 112, -0.5], [112, 88, -0.15], [144, 88, 0.15], [172, 112, 0.5]]) { x.beginPath(); x.ellipse(a, b, 12, 17, c, 0, 7); x.fill(); }
  } else if (k === 'br') {   // paso estrecho: tablones
    for (let i = 1; i < 6; i++) line(7, 'rgba(52,36,66,.5)', [[36, 24 + i * 34.6], [W - 36, 24 + i * 34.6]]);
    for (let i = 0; i < 6; i++) for (const a of [48, W - 48]) { x.fillStyle = 'rgba(52,36,66,.55)'; x.beginPath(); x.arc(a, 41 + i * 34.6, 5, 0, 7); x.fill(); }
  } else if (k === 'lat') {
    for (const s of [-1, 1]) for (const o of [0, 30]) { const q = [[128 + s * (30 + o), 92], [128 + s * (62 + o), 128], [128 + s * (30 + o), 164]]; line(24, 'rgba(24,22,52,.6)', q); line(13, '#ffffff', q); }
  } else if (k === 'ver') {
    for (const s of [-1, 1]) for (const o of [0, 30]) { const q = [[92, 128 + s * (30 + o)], [128, 128 + s * (62 + o)], [164, 128 + s * (30 + o)]]; line(24, 'rgba(24,22,52,.6)', q); line(13, '#ffffff', q); }
  } else { for (const q of [96, 66]) { x.lineWidth = 12; x.strokeStyle = q > 80 ? 'rgba(255,255,255,.55)' : ink; x.beginPath(); x.arc(128, 128, q, 0, 7); x.stroke(); } }
  // Lados: sillares, o franjas de aviso en las que se mueven
  if (stone) { x.fillStyle = 'rgba(52,36,66,.35)'; for (const y of [257, 298, 339]) x.fillRect(0, y, W, 4); for (let i = 0; i < 5; i++) { x.fillRect(i * 58 + 12, 257, 4, 42); x.fillRect(i * 58 + 40, 298, 4, 42); } }
  else { x.fillStyle = 'rgba(24,22,52,.55)'; for (let i = -1; i < 9; i++) { x.beginPath(); x.moveTo(i * 34, 300); x.lineTo(i * 34 + 17, 300); x.lineTo(i * 34 + 37, 257); x.lineTo(i * 34 + 20, 257); x.fill(); } }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2;
  return t;
}
export function slabMat(k) { const m = toon('#ffffff', { vc: true, outline: false, fresh: true }); m.map = slabTex(k); return m; }

// Levanta el volcán. Devuelve { paso(t, dt, lava, a, k) } → a: ángulo de la cámara; k: de 0 (abajo) a 1 (cima)
export function buildVolcan(S, { course, moon, seed }) {
  let sd = ((seed || 5) % 2147483646) + 1;
  const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }, rr = (a, b) => a + rnd() * (b - a), pick = (l) => l[Math.floor(rnd() * l.length)];
  const cima = course.plats[course.top], YT = cima.y, HT = YT + 9;
  const F0 = new THREE.Color(moon ? '#1b1450' : '#5a1f16'), F1 = new THREE.Color(moon ? '#4a5fc8' : '#ff9d5c'), F2 = new THREE.Color(moon ? '#7f9cff' : '#8fd8ff'), FC = F0.clone(); if (!moon) { const q = ahora(); F2.copy(q.hor).lerp(q.cen, 0.25); F1.lerp(q.hor, 0.55 * q.noche); }   // arriba se ve el cielo de la hora que sea
  S.background = FC; S.fog = new THREE.Fog(FC, 40, 95);
  const tN = noiseTex(), U = lavaUniforms(tN); if (moon) MOONLAVA.forEach((c, i) => U['c' + i].value.set(c));
  const lm = lakeMaterial(tN, U, '#000'), lake = new THREE.Mesh(new THREE.CircleGeometry(RW + 12, 48), lm); lm.uniforms.cF.value = FC; lake.rotation.x = -Math.PI / 2; lake.frustumCulled = false; S.add(lake);
  const fallM = fallMaterial(tN); for (const k of ['c0', 'c1', 'c2', 'c3', 'c4']) fallM.uniforms[k] = U[k]; fallM.uniforms.uT = U.uT;
  const HEX = new THREE.CylinderGeometry(0.93, 1, 1, 6, 1).translate(0, 0.5, 0), CAP = new THREE.CylinderGeometry(0.72, 0.78, 1, 6, 1).translate(0, 0.5, 0), BOX = new THREE.BoxGeometry(1, 1, 1), CRY = new THREE.CylinderGeometry(0, 1, 1, 5, 1).translate(0, 0.5, 0), CYL = new THREE.CylinderGeometry(1, 1, 1, 7), BOWL = new THREE.CylinderGeometry(1, 0.55, 1, 8), SPH = new THREE.IcosahedronGeometry(1, 1), BALL = new THREE.SphereGeometry(1, 26, 18);
  const ROCKS = moon ? ['#5a5fae', '#4a4f96', '#676dbd', '#41468c'] : ['#7d5058', '#6b4350', '#8d5e60', '#5e3a4a'], CAPS = moon ? '#9aa2ee' : '#a8787a', GOLD = moon ? '#cfd6ff' : '#ffc53d', BONE = '#f2e3c6', WOOD = moon ? '#6a6fb8' : '#a8683a', WOOD2 = moon ? '#4d5296' : '#7a4630';
  const CRYC = moon ? ['#6ff0ff', '#b48bff', '#ff9bf2'] : ['#ff7a3a', '#ffc04a', '#ff4f6a'], GLOW = moon ? '#a24bff' : '#ff6a1c';
  const mat = noOut(new THREE.MeshBasicMaterial({ vertexColors: true })), mete = (B) => { if (B.p.length) S.add(B.mesh(mat)); };
  const flP = [], flH = [], fallP = [], fallU = [];
  const flame = (x, y, z, s) => { for (let q = 0; q < 2; q++) { const a = q * Math.PI / 2 + 0.5, dx = Math.cos(a) * s * 0.42, dz = Math.sin(a) * s * 0.42; for (const [px, py] of [[-1, 0.18], [1, 0.18], [0, 1], [-1, 0.18], [0, -0.1], [1, 0.18]]) { flP.push(x + dx * px, y + py * s * 1.5, z + dz * px); flH.push(Math.max(0, py)); } } };
  // Cascada: sale del radio r0 al r1 en el ángulo a, y cae hasta el fondo
  const fall = (a, yT, r0, r1, w) => {
    const L = [[r0, yT + 0.1], [r1, yT], [r1 + (r1 - r0) * 0.35, yT - 1.1], [r1 + (r1 - r0) * 0.42, -8]], T = [Math.cos(a), -Math.sin(a)]; let v = 0;
    for (let i = 0; i < 3; i++) { const [ra, ya] = L[i], [rb, yb] = L[i + 1], v2 = v - Math.hypot(rb - ra, yb - ya) * 0.5; for (const [q, y, e, t] of [[ra, ya, -1, v], [rb, yb, -1, v2], [rb, yb, 1, v2], [ra, ya, -1, v], [rb, yb, 1, v2], [ra, ya, 1, v]]) { fallP.push(q * Math.sin(a) + T[0] * e * w / 2, y, q * Math.cos(a) + T[1] * e * w / 2); fallU.push(e * 0.5 + 0.5, -t); } v = v2; }
  };
  const polar = (a, q, y) => [q * Math.sin(a), y, q * Math.cos(a)];

  // ---------- La torre: pisos de columnas de basalto, con aros dorados, antorchas y cristales ----------
  const NT = 18, PIS = 3.1, NP = Math.ceil((YT + 7) / PIS);
  for (let sec = 0; sec < 3; sec++) {
    const B = new Bag(GLOW, 1);
    for (let k = sec * 6; k < sec * 6 + 6; k++) {
      const a = (k / NT) * Math.PI * 2;
      for (let j = 0; j < NP; j++) {
        const y = -6 + j * PIS, last = j === NP - 1, h = last ? YT + 0.7 - y - (k % 3) * 0.25 : PIS + 0.6 + (j % 2 ? 0.25 : -0.15) + rr(-0.45, 0.55), q = TR - 1.05 + ((k + j) % 2 ? 0.24 : 0) + rr(-0.08, 0.08), [x, , z] = polar(a + (j % 2) * (Math.PI / NT), q, 0);
        if (h <= 0.2) continue;
        B.add(HEX, pick(ROCKS), [x, y, z], [1.16, h, 1.16], [0, a, 0]); B.add(CAP, CAPS, [x, y + h - 0.06, z], [1.12, 0.12, 1.12], [0, a, 0]);
        if (j > 1 && rnd() < 0.1) { const cc = pick(CRYC); for (let n = 0; n < 3; n++) { const [cx, , cz] = polar(a + rr(-0.1, 0.1), TR + 0.1, 0); B.add(CRY, cc, [cx, y + h - 0.1, cz], [0.15, rr(0.5, 1), 0.15], [rr(-0.5, 0.5), 0, rr(-0.5, 0.5)], { lit: true }); } }
      }
    }
    mete(B);
  }
  // Aros de oro que suben con la torre y antorchas
  { const B = new Bag(GLOW, 1);
    for (let y = 4.6; y < YT; y += 7.2) { for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; B.add(BOX, k % 2 ? GOLD : '#e8912c', polar(a, TR + 0.16, y), [1.78, 0.42, 0.3], [0, a, 0]); if (k % 4 === 0) B.add(SPH, CRYC[1], polar(a, TR + 0.36, y), [0.2, 0.2, 0.12], [0, a, 0], { lit: true }); } }
    for (let k = 0; k < 20; k++) { const s = 4 + k * (course.plats[course.top].s / 20), a = s / RA, y = 0.15 * s + 2.5, [x, , z] = polar(a, TR + 0.62, 0); B.add(BOX, WOOD2, polar(a, TR + 0.3, y - 0.25), [0.16, 0.16, 0.8], [0, a, 0]); B.add(BOWL, GOLD, [x, y, z], [0.32, 0.3, 0.32]); flame(x, y + 0.15, z, 0.72); }
    mete(B); }
  // Cabezas de animal talladas en la torre que escupen lava (la cascada se pierde en el lago)
  { const B = new Bag(GLOW, 1), st = moon ? '#a3aaf0' : '#c79a78', st2 = moon ? '#8088d6' : '#a87a60';
    for (let k = 0; k < 7; k++) {
      const s = 11 + k * 22.5, a = s / RA, y = 0.15 * s + 4.6; if (y > YT - 1) break;
      const T = (g, c, p, e, rz = 0, o) => { const [x, , z] = polar(a, TR + p[2], 0); B.add(g, c, [x + p[0] * Math.cos(a), y + p[1], z - p[0] * Math.sin(a)], e, [0, a, rz], o); };
      T(BOX, st2, [0, 0, 0.1], [2.6, 2.5, 1]); T(BOX, st, [0, 0.35, 0.55], [2.2, 1.6, 0.9]); T(BOX, st2, [0, -0.72, 0.62], [1.7, 0.7, 1.1]); T(BOX, GOLD, [0, 1.2, 0.5], [2.4, 0.26, 1.05]);
      for (const e of [-1, 1]) {
        if (k % 3 === 0) T(CRY, st, [e * 0.85, 1.2, 0.35], [0.42, 1, 0.36]); else if (k % 3 === 1) T(SPH, st, [e * 1.05, 1.45, 0.3], [0.52, 0.52, 0.34]); else T(CYL, BONE, [e * 1.25, 1.35, 0.3], [0.2, 1.2, 0.2], -e * 0.7);
        T(BOX, '#2c1a28', [e * 0.55, 0.45, 1.0], [0.56, 0.5, 0.08]); T(BOX, moon ? '#7ff6ff' : '#ffe27a', [e * 0.55, 0.43, 1.05], [0.34, 0.32, 0.08], 0, { lit: true }); T(BOX, BONE, [e * 0.5, -0.62, 1.2], [0.2, 0.34, 0.1]);
      }
      T(BOX, '#2c1a28', [0, 0.02, 1.0], [0.5, 0.26, 0.12]); T(BOX, '#2c1a28', [0, -0.86, 1.16], [1.1, 0.4, 0.1]);
      if (k % 2 === 0) fall(a, y - 0.9, TR + 0.9, TR + 1.45, 0.9);
    }
    mete(B); }

  // ---------- Pared del cráter: cuatro terrazas de columnas que suben hacia fuera, con cascadas ----------
  const SEC = 8, CAS = Array.from({ length: 6 }, (_, i) => (i + rr(0.2, 0.8)) * (Math.PI / 3));
  for (let q = 0; q < SEC; q++) {
    const B = new Bag(GLOW, -1);
    for (let row = 0; row < 5; row++) {
      const R0 = RW + row * 2.1, n = Math.round((Math.PI * 2 * R0) / 2.45), i0 = Math.ceil((q / SEC) * n), i1 = Math.ceil(((q + 1) / SEC) * n);
      for (let i = i0; i < i1; i++) {
        const a = ((i + (row % 2) * 0.5) / n) * Math.PI * 2, near = CAS.some((c) => Math.abs(((a - c + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < 0.07), wave = Math.sin(a * 5 + row) * 1.3 + Math.sin(a * 11 + row * 2) * 0.8;
        const top = (near ? [2, 9.4, 9.6, 20, 28][row] : [3.5, 9.5, 16, 23, 31][row] + wave + rr(-0.9, 0.9)), y0 = row ? [0, -8, 1, 7, 13][row] : -8;
        B.add(HEX, pick(ROCKS), [...polar(a, R0, y0)], [1.38, top - y0, 1.38], [0, a, 0]); if (row < 4) B.add(CAP, CAPS, polar(a, R0, top - 0.05), [1.36, 0.14, 1.36], [0, a, 0]);
        if (!near && row < 4 && rnd() < 0.1) { const cc = pick(CRYC); for (let k = 0; k < 4; k++) B.add(CRY, cc, polar(a + rr(-0.02, 0.02), R0 + rr(-0.5, 0.5), top), [0.22, rr(0.7, 1.7), 0.22], [rr(-0.45, 0.45), 0, rr(-0.45, 0.45)], { lit: true }); }
        else if (!near && row < 4 && rnd() < 0.06) { const [x, , z] = polar(a, R0, 0); B.add(CYL, WOOD2, [x, top + 0.7, z], [0.12, 1.8, 0.12]); B.add(BOWL, GOLD, [x, top + 1.65, z], [0.44, 0.4, 0.44]); flame(x, top + 1.8, z, 0.95); }
      }
    }
    mete(B);
  }
  for (const c of CAS) { fall(c, 9.2, RW + 3, RW + 0.4, 3); fall(c + 0.02, 19.8, RW + 6.5, RW + 4.5, 2.4); }

  // ---------- Vigas que sujetan cada plataforma a la torre ----------
  const vig = new Map(), saco = (s) => { const k = Math.floor((s + 20) / 14); if (!vig.has(k)) vig.set(k, new Bag(GLOW, 1)); return vig.get(k); };
  const viga = (B, s, y, r0, r1, w = 0.42, c = WOOD) => { const a = s / RA; B.add(BOX, c, polar(a, (r0 + r1) / 2, y), [w, 0.34, r1 - r0], [0, a, 0]); B.add(BOX, GOLD, polar(a, r1 - 0.14, y), [w + 0.12, 0.46, 0.2], [0, a, 0]); };
  for (const p of course.plats) {
    const B = saco(p.s), a = p.s / RA, y = p.y - p.h;
    if (p.top) { for (const e of [-3.2, -1.1, 1.1, 3.2]) { viga(B, p.s + e, y - 0.18, TR - 0.6, RA + 2.6, 0.6); const b = (p.s + e) / RA; B.add(BOX, WOOD2, polar(b, TR + 1.7, y - 1.5), [0.4, 0.34, 4], [0.75, b, 0]); } continue; }
    if (p.k === 'lat') { for (const e of [-0.55, 0.55]) viga(B, p.s + e, y - 0.2, TR - 0.6, RA + p.ax + p.w * 0.42, 0.26, '#6c76a8'); continue; }
    if (p.k === 'ver') { viga(B, p.s, y - 0.32, TR - 0.6, RA + p.x + 0.5, 0.5, '#6c76a8'); continue; }
    viga(B, p.s, y - 0.12, TR - 0.6, RA + p.x + Math.min(1, p.w * 0.3)); B.add(BOX, WOOD2, polar(a, TR + 1.05, y - 1.0), [0.3, 0.28, 2.5], [0.72, a, 0]);
  }
  for (const f of course.fans) { const B = saco(f.s), y = f.k === 'side' ? f.y - 1.0 : f.y - 0.1; viga(B, f.s, y - 0.15, TR - 0.6, RA + f.x + 0.3, 0.36, '#6c76a8'); if (f.k === 'side') B.add(CYL, '#4d5578', polar(f.s / RA, RA + f.x, y + 0.3), [0.16, 1, 0.16]); }
  for (const B of vig.values()) mete(B);

  // ---------- La cima: arco de meta con su cartel, estandartes y un coco de oro gigante en lo alto de la torre ----------
  { const B = new Bag(GLOW, 1), s0 = cima.s - cima.d / 2 + 0.7, a0 = s0 / RA;
    for (const e of [-1, 1]) { const x = e * 3.3; B.add(CYL, WOOD, polar(a0, RA + x, YT + 1.9), [0.26, 3.8, 0.26]); B.add(CYL, GOLD, polar(a0, RA + x, YT + 3.85), [0.34, 0.26, 0.34]); B.add(CYL, GOLD, polar(a0, RA + x, YT + 0.2), [0.4, 0.4, 0.4]); const [fx, , fz] = polar(a0, RA + x, 0); flame(fx, YT + 4, fz, 0.8); }
    for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 + 0.2, [x, , z] = polar(a, TR - 1.2, 0); B.add(CYL, WOOD2, [x, YT + 1.6, z], [0.09, 2.6, 0.09]); B.add(BOX, ['#ff5f6e', '#3fa8ff', '#ffc21f', '#2fcf76', '#b06bff'][k % 5], polar(a, TR - 1.05, YT + 2.2), [0.9, 1.3, 0.06], [0, a, 0], { lit: true }); }
    B.add(CYL, GOLD, [0, YT + 0.9, 0], [3, 0.5, 3]); B.add(CYL, '#e8912c', [0, YT + 0.55, 0], [3.5, 0.4, 3.5]);
    mete(B);
    const co = new THREE.Group(), or = toon('#ffc21f'), os = toon('#7a3f0c', { outline: false }); co.add(new THREE.Mesh(BALL, or)); co.children[0].scale.setScalar(2.3);
    for (const [x, y] of [[-0.62, 0.45], [0.62, 0.45], [0, -0.55]]) { const m = new THREE.Mesh(SPH, os); m.position.set(x, y, 2.05); m.scale.set(0.34, 0.42, 0.24); co.add(m); }
    for (let k = 0; k < 5; k++) { const m = new THREE.Mesh(CRY, or), a = (k / 5) * Math.PI * 2; m.position.set(Math.sin(a) * 1.2, 1.9, Math.cos(a) * 1.2); m.scale.set(0.5, 1.5, 0.5); co.add(m); }
    co.position.set(0, YT + 3.3, 0); S.add(co); co.name = 'coco';
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const x = cv.getContext('2d'); x.fillStyle = '#ff3d7f'; x.strokeStyle = '#1d1b3a'; x.lineWidth = 12; x.beginPath(); x.roundRect(8, 8, 496, 112, 26); x.fill(); x.stroke(); x.font = '400 78px "Lilita One",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 14; x.strokeText('¡LA CIMA!', 256, 68); x.fillStyle = '#ffd23f'; x.fillText('¡LA CIMA!', 256, 68);
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; const ct = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 1.35), noOut(new THREE.MeshBasicMaterial({ map: tx, transparent: true, side: THREE.DoubleSide }))); lugar(3.3, YT + 3.7, cima.s + 0.4, ct.position); ct.rotation.y = (cima.s + 0.4) / RA; ct.name = 'cartel'; S.add(ct);
  }
  {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(fallP, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(fallU, 2)); fallM.side = THREE.DoubleSide; S.add(new THREE.Mesh(g, fallM));
    const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(flP, 3)); f.setAttribute('aH', new THREE.Float32BufferAttribute(flH, 1));
    S.add(new THREE.Mesh(f, noOut(new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uT: U.uT, a: { value: new THREE.Color(moon ? '#e6fbff' : '#fff2a8') }, b: { value: new THREE.Color(moon ? '#5ad8ff' : '#ff8a1e') } },
      vertexShader: 'attribute float aH; uniform float uT; varying float vH; void main(){ vH=aH; vec3 p=position; float k=aH*aH; p.x+=sin(uT*9.+p.z*3.)*0.16*k; p.z+=cos(uT*7.+p.z*2.)*0.12*k; p.y+=sin(uT*13.+p.z*5.)*0.14*k; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }',
      fragmentShader: 'uniform vec3 a,b; varying float vH; void main(){ gl_FragColor=vec4(mix(a,b,smoothstep(0.1,0.6,vH)),1.);\n#include <colorspace_fragment>\n}' }))));
  }
  // Burbujas que se hinchan y revientan
  const NB = 18, bub = new THREE.InstancedMesh(SPH, noOut(new THREE.MeshBasicMaterial({ color: moon ? '#e0a0ff' : '#ffb43a' })), NB), BB = Array.from({ length: NB }, () => ({ t: rnd() * 2, d: 1 + rnd() * 1.4, a: 0, q: 1e3, s: 0.3 }));
  bub.frustumCulled = false; S.add(bub);
  const coco = S.getObjectByName('coco');
  return { YT, HT, paso(t, dt, lava, a, k) {
    U.uT.value = t; lake.position.y = lava; coco.rotation.y = t * 0.5;
    if (k < 0.55) FC.copy(F0).lerp(F1, k / 0.55); else FC.copy(F1).lerp(F2, Math.min(1, (k - 0.55) / 0.4));
    S.fog.color.copy(FC);
    Q1.identity();
    BB.forEach((o, i) => {
      o.t += dt;
      if (o.t > o.d) { o.t = 0; o.d = 0.9 + Math.random() * 1.5; o.a = a + (Math.random() - 0.5) * 1.9; o.q = 8 + Math.random() * 12; o.s = 0.18 + Math.random() * 0.42; }
      const f = o.t / o.d, s = o.s * Math.min(1, f * 1.3) * (f > 0.93 ? 1.25 : 1);
      M1.compose(V1.set(o.q * Math.sin(o.a), lava, o.q * Math.cos(o.a)), Q1, S1.set(s, s * 0.8, s)); bub.setMatrixAt(i, M1);
    });
    bub.instanceMatrix.needsUpdate = true;
  } };
}

// Mundo de Parkour extremo: un cañón de columnas de basalto dentro del volcán, con cascadas de lava, tótems,
// costillas de dragón, antorchas y cristales. Todo va fundido en tramos de 36 m para que la tablet solo dibuje lo que ve.
import * as THREE from './vendor/three.module.min.js';
import { toon } from './scene.js';
import { noiseTex, lavaUniforms, BANDS, fallMaterial } from './mg-lava.js';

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
  float e = abs(vP.x) / 11.0;
  float vein = 1.0 - smoothstep(0.03, 0.15, a.g);
  float cool = smoothstep(0.42, 0.50, a.b * 0.75 + w.r * 0.35 + sin(uT * 0.25 + a.b * 20.0) * 0.04);
  float molten = 0.46 + (b.r - 0.5) * 0.7 + (w.a - 0.5) * 0.35 + 0.06 * sin(uT * 1.9 + w.r * 14.0);
  float crust = 0.08 + b.a * 0.16;
  float heat = mix(molten, crust, cool * (1.0 - vein));
  heat += vein * mix(0.2, 0.62, cool);
  heat += smoothstep(0.86, 1.02, e) * 0.35;
  ${BANDS.replace('gl_FragColor = vec4(col, 1.0);', 'gl_FragColor = vec4(mix(col, cF, smoothstep(30.0, 66.0, vD)), 1.0);')}
}`,
  }));
}

// Saco de triángulos con el color ya puesto: luz de arriba y resplandor de la lava por abajo
class Bag {
  constructor(y0, glow) { this.p = []; this.c = []; this.y0 = y0; this.glow = new THREE.Color(glow); }
  add(geo, col, p, s = [1, 1, 1], r = [0, 0, 0], o = {}) {
    const g = geo.index ? (geo.userData.flat ||= geo.toNonIndexed()) : geo, pos = g.attributes.position, n = pos.count;
    M1.compose(V1.set(...p), Q1.setFromEuler(E1.set(...r)), S1.set(...s)); N3.getNormalMatrix(M1);
    C1.set(col);
    const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
    for (let i = 0; i < n; i += 3) {
      A.fromBufferAttribute(pos, i).applyMatrix4(M1); B.fromBufferAttribute(pos, i + 1).applyMatrix4(M1); C.fromBufferAttribute(pos, i + 2).applyMatrix4(M1);
      N1.subVectors(B, A).cross(V1.subVectors(C, A)).normalize();
      const sh = o.lit ? 1 : 0.62 + 0.4 * Math.max(0, N1.y) + 0.14 * N1.z - 0.1 * N1.x * Math.sign(p[0] || 1);
      for (const v of [A, B, C]) {
        this.p.push(v.x, v.y, v.z);
        C2.copy(C1).multiplyScalar(sh);
        if (!o.lit) C2.lerp(this.glow, Math.max(0, 1 - (v.y - this.y0) / 2.6) * (N1.y > 0.7 ? 0.2 : 0.72));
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
export function slabGeo() {
  const P = [], U = [], C = [], N = [];
  const box = (k, y1, y0, top) => {
    const g = new THREE.BoxGeometry(k, y1 - y0, k).translate(0, (y1 + y0) / 2, 0).toNonIndexed(), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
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

// Levanta el cañón entero. Devuelve (t, cam) → mueve lava, llamas y burbujas
export function buildCanon(S, { course, LAVA, moon, seed }) {
  let sd = ((seed || 5) % 2147483646) + 1;
  const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }, rr = (a, b) => a + rnd() * (b - a), pick = (l) => l[Math.floor(rnd() * l.length)];
  const FOG = moon ? '#10123f' : '#4a1a12';
  S.background = new THREE.Color(FOG); S.fog = new THREE.Fog(FOG, 30, 66);
  const tN = noiseTex(), U = lavaUniforms(tN);
  if (moon) MOONLAVA.forEach((c, i) => U['c' + i].value.set(c));
  const lake = new THREE.Mesh(new THREE.PlaneGeometry(190, 190), lakeMaterial(tN, U, FOG));
  lake.rotation.x = -Math.PI / 2; lake.position.y = LAVA; S.add(lake);
  const fallM = fallMaterial(tN); for (const k of ['c0', 'c1', 'c2', 'c3', 'c4']) fallM.uniforms[k] = U[k]; fallM.uniforms.uT = U.uT;

  const HEX = new THREE.CylinderGeometry(0.93, 1, 1, 6, 1).translate(0, 0.5, 0), CAP = new THREE.CylinderGeometry(0.72, 0.78, 1, 6, 1).translate(0, 0.5, 0), BOX = new THREE.BoxGeometry(1, 1, 1), ROCK = new THREE.DodecahedronGeometry(1, 0), CRY = new THREE.CylinderGeometry(0, 1, 1, 5, 1).translate(0, 0.5, 0), CYL = new THREE.CylinderGeometry(1, 1, 1, 7), BOWL = new THREE.CylinderGeometry(1, 0.55, 1, 8), SPH = new THREE.IcosahedronGeometry(1, 1);
  const ROCKS = moon ? ['#4a4f96', '#3d4185', '#5a5fae', '#343874'] : ['#5b3b4a', '#4c3040', '#6b4650', '#41283a'], CAPS = moon ? '#8f97e6' : '#8a5f62', GOLD = moon ? '#cfd6ff' : '#ffc53d', BONE = '#f2e3c6';
  const CRYC = moon ? ['#6ff0ff', '#b48bff', '#ff9bf2'] : ['#ff7a3a', '#ffc04a', '#ff4f6a'], GLOW = moon ? '#a24bff' : '#ff6a1c';
  const mat = noOut(new THREE.MeshBasicMaterial({ vertexColors: true }));
  const flP = [], flH = [], fallP = [], fallU = [];
  const flame = (x, y, z, s) => { for (let q = 0; q < 2; q++) { const a = q * Math.PI / 2 + 0.5, dx = Math.cos(a) * s * 0.42, dz = Math.sin(a) * s * 0.42; for (const [px, py] of [[-1, 0.18], [1, 0.18], [0, 1], [-1, 0.18], [0, -0.1], [1, 0.18]]) { flP.push(x + dx * px, y + py * s * 1.5, z + dz * px); flH.push(Math.max(0, py)); } } };
  const fall = (x, yT, z, w, sg) => {   // cortina que asoma de un canal y cae al lago
    const L = [[x + sg * 1.2, yT + 0.12], [x, yT], [x - sg * 0.35, yT - 0.9], [x - sg * 0.45, LAVA]]; let v = 0;
    for (let i = 0; i < 3; i++) { const [xa, ya] = L[i], [xb, yb] = L[i + 1], v2 = v - Math.hypot(xb - xa, yb - ya) * 0.5, q = [[xa, ya, -1, v], [xb, yb, -1, v2], [xb, yb, 1, v2], [xa, ya, -1, v], [xb, yb, 1, v2], [xa, ya, 1, v]]; for (const [a, b, s, t] of q) { fallP.push(a, b, z + s * w / 2); fallU.push(s * 0.5 + 0.5, -t); } v = v2; }
  };
  const Z0 = 18, Z1 = -(course.len + 48), TR = 36;
  for (let a = Z0; a > Z1; a -= TR) {
    const B = new Bag(LAVA, GLOW), b = Math.max(Z1, a - TR);
    const FALLS = [-1, 1].map((sg) => ({ sg, z: rr(b + 6, a - 6) }));
    // Columnas: cuatro filas que van subiendo hacia la pared
    for (const sg of [-1, 1]) for (let row = 0; row < 5; row++) for (let z = a - (row % 2) * 0.85; z > b; z -= 1.72) {
      const f = FALLS.find((q) => q.sg === sg), near = Math.abs(z - f.z) < 1.5;
      const x = sg * (9.6 + row * 1.52 + rr(-0.12, 0.12)), wave = Math.sin(z * 0.23 + sg) * 0.8 + Math.sin(z * 0.071 + sg * 2) * 1.2;
      const h = near ? [0.25, 5.2, 5.4, 9, 13][row] : Math.max(0.3, [0.7, 2.2, 4.6, 8, 12.5][row] + wave * (0.35 + row * 0.35) + rr(-0.5, 0.7) * (1 + row * 0.3));
      const c = pick(ROCKS), w = 0.98;
      B.add(HEX, c, [x, LAVA - 0.2, z], [w, h, w], [0, Math.PI / 6, 0]);
      if (row < 4) B.add(CAP, CAPS, [x, LAVA - 0.2 + h - 0.05, z], [w, 0.12, w], [0, Math.PI / 6, 0]);
      if (!near && row < 3 && rnd() < 0.09) { const cc = pick(CRYC); for (let k = 0; k < 4; k++) B.add(CRY, cc, [x + rr(-0.35, 0.35), LAVA - 0.2 + h, z + rr(-0.35, 0.35)], [0.16, rr(0.5, 1.25), 0.16], [rr(-0.45, 0.45), 0, rr(-0.45, 0.45)], { lit: true }); }
      if (!near && row === 0 && rnd() < 0.1) { B.add(CYL, '#6a4630', [x, LAVA + h + 0.7, z], [0.1, 1.8, 0.1]); B.add(BOWL, GOLD, [x, LAVA + h + 1.65, z], [0.36, 0.34, 0.36]); flame(x, LAVA + h + 1.8, z, 0.72); }
    }
    for (const f of FALLS) fall(f.sg * 10.4, LAVA + 4.9, f.z, 2.7, f.sg);
    // Tótem de animal con los ojos encendidos, uno a cada lado por tramo
    for (const sg of [-1, 1]) {
      let z = rr(b + 4, a - 4); const f = FALLS.find((q) => q.sg === sg); if (Math.abs(z - f.z) < 4.5) z = f.z + (z > f.z ? 4.6 : -4.6);
      const x = sg * 9.0, y = LAVA, ry = -sg * 0.75, st = moon ? '#8c93dc' : '#a8856c', st2 = moon ? '#7279c6' : '#8c6a58';
      const T = (g, c, p, s, r = [0, 0, 0], o) => B.add(g, c, [x + p[0] * Math.cos(ry) + p[2] * Math.sin(ry), y + p[1], z - p[0] * Math.sin(ry) + p[2] * Math.cos(ry)], s, [r[0], ry, r[2] || 0], o);
      T(BOX, st2, [0, 0.4, 0], [2, 1.2, 1.7]); T(BOX, st, [0, 1.75, 0], [1.6, 1.6, 1.35]); T(BOX, st2, [0, 3.05, 0], [1.85, 1.1, 1.55]);
      T(BOX, GOLD, [0, 1.02, 0], [2.06, 0.16, 1.76]); T(BOX, GOLD, [0, 2.52, 0], [1.7, 0.14, 1.45]);
      for (const e of [-1, 1]) { T(CRY, st, [e * 0.62, 3.5, 0], [0.4, 0.85, 0.36]); T(BOX, moon ? '#7ff6ff' : '#ffe27a', [e * 0.42, 3.15, 0.8], [0.36, 0.3, 0.06], [0, 0, 0], { lit: true }); T(BOX, '#2c1a28', [e * 0.42, 1.95, 0.69], [0.34, 0.4, 0.05]); T(BOX, BONE, [e * 0.36, 1.28, 0.72], [0.16, 0.3, 0.08]); }
      T(BOX, '#2c1a28', [0, 2.78, 0.8], [0.4, 0.2, 0.06]); T(BOX, '#2c1a28', [0, 1.42, 0.69], [1, 0.22, 0.05]);
    }
    // Costillas de dragón que salen de la lava
    if (rnd() < 0.7) { const sg = pick([-1, 1]), z0 = rr(b + 5, a - 12); for (let k = 0; k < 5; k++) { const s = 1 - Math.abs(k - 2) * 0.16, z = z0 + k * 1.55; let px = sg * 8.5, py = LAVA - 0.3; for (let j = 0; j < 5; j++) { const an = 0.25 + j * 0.42, L = 1.15 * s, nx = px - sg * Math.sin(an - 0.55) * L, ny = py + Math.cos(an - 0.55) * L; B.add(CYL, BONE, [(px + nx) / 2, (py + ny) / 2, z], [0.21 * (1 - j * 0.16), L * 1.12, 0.21 * (1 - j * 0.16)], [0, 0, sg * (an - 0.55)]); px = nx; py = ny; } } }
    // Rocas sueltas en el lago
    for (let k = 0; k < 9; k++) { const x = pick([-1, 1]) * rr(5.6, 8.4), z = rr(b, a), s = rr(0.25, 0.75); B.add(ROCK, pick(ROCKS), [x, LAVA + s * 0.12, z], [s * 1.3, s * 0.75, s], [rr(0, 3), rr(0, 3), 0]); }
    // Guías de las plataformas que se mueven de lado a lado: raíl con topes sobre dos postes
    for (const p of course.plats) if (p.k === 'lat' && -p.s <= a && -p.s > b) {
      const y = p.y - p.h - 0.28, w = p.ax + p.w * 0.3;
      B.add(BOX, '#4d5578', [p.x, y, -p.s], [w * 2 + 0.5, 0.16, 0.34]);
      for (const e of [-1, 1]) { B.add(CYL, '#4d5578', [p.x + e * w, (y + LAVA) / 2, -p.s], [0.17, y - LAVA, 0.17]); B.add(BOX, GOLD, [p.x + e * (w + 0.25), y + 0.06, -p.s], [0.18, 0.4, 0.5]); }
    }
    const m = B.mesh(mat); S.add(m);
  }
  {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(fallP, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(fallU, 2)); S.add(new THREE.Mesh(g, fallM));
    const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(flP, 3)); f.setAttribute('aH', new THREE.Float32BufferAttribute(flH, 1));
    S.add(new THREE.Mesh(f, noOut(new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uT: U.uT, a: { value: new THREE.Color(moon ? '#e6fbff' : '#fff2a8') }, b: { value: new THREE.Color(moon ? '#5ad8ff' : '#ff8a1e') } },
      vertexShader: 'attribute float aH; uniform float uT; varying float vH; void main(){ vH=aH; vec3 p=position; float k=aH*aH; p.x+=sin(uT*9.+p.z*3.)*0.16*k; p.z+=cos(uT*7.+p.z*2.)*0.12*k; p.y+=sin(uT*13.+p.z*5.)*0.14*k; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }',
      fragmentShader: 'uniform vec3 a,b; varying float vH; void main(){ gl_FragColor=vec4(mix(a,b,smoothstep(0.1,0.6,vH)),1.);\n#include <colorspace_fragment>\n}' }))));
  }
  // Burbujas que se hinchan y revientan
  const NB = 14, bub = new THREE.InstancedMesh(SPH, noOut(new THREE.MeshBasicMaterial({ color: moon ? '#e0a0ff' : '#ffb43a' })), NB), BB = Array.from({ length: NB }, () => ({ t: rnd() * 2, d: 1 + rnd() * 1.4, x: 0, z: 1e3, s: 0.3 }));
  bub.frustumCulled = false; S.add(bub);
  let lt = 0;
  return (t, cam) => {
    const dt = Math.min(0.1, Math.max(0, t - lt)); lt = t;
    U.uT.value = t; lake.position.z = -(cam + 30);
    Q1.identity();
    BB.forEach((o, i) => {
      o.t += dt;
      if (o.t > o.d) { o.t = 0; o.d = 0.9 + Math.random() * 1.5; o.x = (Math.random() - 0.5) * 16; o.z = -(cam - 5 + Math.random() * 24); o.s = 0.16 + Math.random() * 0.34; }
      const k = o.t / o.d, s = o.s * Math.min(1, k * 1.3) * (k > 0.93 ? 1.25 : 1);
      M1.compose(V1.set(o.x, LAVA, o.z), Q1, S1.set(s, s * 0.8, s)); bub.setMatrixAt(i, M1);
    });
    bub.instanceMatrix.needsUpdate = true;
  };
}

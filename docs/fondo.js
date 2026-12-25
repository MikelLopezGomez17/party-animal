// Zona submarina del tablero: el túnel de cristal sobre un acueducto, el arrecife, los peces y el agua vista desde abajo.
// También construye los suelos de tablones de los puentes y del muelle (tablado).
import * as THREE from './vendor/three.module.min.js';
import { SUB, SUB_BOX, TILES, subD, ground, islandD, smooth } from './board.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const VW = 2.75, VH = 5.1, VP = 0.8;          // bóveda: media anchura, altura y forma
const K0 = 0.9, K1 = 22.1;                    // entre qué casillas del tramo hay cristal
const NK = SUB[SUB.length - 1].k;
// Punto del túnel en la casilla k (con decimales): centro, altura y dirección de la marcha
export function subAt(k) {
  const f = Math.max(0, Math.min(NK, k)) / NK * (SUB.length - 1), i = Math.min(SUB.length - 2, Math.floor(f)), u = f - i, a = SUB[i], b = SUB[i + 1];
  const p = SUB[Math.max(0, i - 2)], q = SUB[Math.min(SUB.length - 1, i + 3)], l = Math.hypot(q.x - p.x, q.z - p.z) || 1;
  return { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, y: a.y + (b.y - a.y) * u, tx: (q.x - p.x) / l, tz: (q.z - p.z) / l };
}
// Altura del suelo: llano en cada casilla y escalones entre una y otra
function stepY(k) {
  const j = Math.floor(k), f = k - j, A = SUB[Math.min(SUB.length - 1, j * 10)].y, B = SUB[Math.min(SUB.length - 1, (j + 1) * 10)].y;
  if (Math.abs(A - B) < 0.05) return A + (B - A) * f;
  const u = (f - 0.36) / 0.28;
  return A + (B - A) * Math.max(0, Math.min(1, Math.floor(u * 6 + 1) / 6));
}

// Junta trozos de geometría (posición y color) en una sola pieza
class Piece {
  constructor() { this.p = []; this.c = []; this._c = new THREE.Color(); }
  quad(a, b, c, d, col) { this._c.set(col); for (const v of [a, b, c, a, c, d]) { this.p.push(v.x, v.y, v.z); this.c.push(this._c.r, this._c.g, this._c.b); } }
  geo(g, col, m) {
    const s = g.index ? g.toNonIndexed() : g, a = s.attributes.position, v = V3(0, 0, 0);
    this._c.set(col);
    for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); if (m) v.applyMatrix4(m); this.p.push(v.x, v.y, v.z); this.c.push(this._c.r, this._c.g, this._c.b); }
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeVertexNormals();
    return g;
  }
}
const M4 = (x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) => new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V3(sx, sy, sz));
const BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(1, 1, 1, 7);

// Suelo de tablones que sigue una curva (puentes y muelle): vigas, tablones atravesados, postes y cuerda a los lados.
// pts: [{x, y, z}] seguidos; w: media anchura; leg(x, z): altura del suelo para las patas; gap: sitios sin barandilla
export function plankway(pts, { w = 1.35, plank = 0.46, rail = true, leg = null, arch = 0, stone = false, seed = 1 } = {}) {
  const P = new Piece(), len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
  const L = len[len.length - 1];
  const at = (s) => {
    s = Math.max(0, Math.min(L, s));
    let i = 0; while (i < len.length - 2 && len[i + 1] < s) i++;
    const u = (s - len[i]) / ((len[i + 1] - len[i]) || 1), a = pts[i], b = pts[i + 1], l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    return { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, y: a.y + (b.y - a.y) * u + arch * Math.sin(Math.PI * s / L), ry: Math.atan2(b.x - a.x, b.z - a.z), nx: (b.z - a.z) / l, nz: -(b.x - a.x) / l };
  };
  const rnd = () => { seed = (seed * 16807 + 7) % 2147483647; return seed / 2147483647; };
  const n = Math.max(3, Math.round(L / plank)), wood = ['#b9824a', '#a8743f', '#c08d55', '#9c6a3a', '#b07a44'];
  for (let k = 0; k < n; k++) {
    const q = at((k + 0.5) * L / n);
    P.geo(BOX, wood[Math.floor(rnd() * wood.length)], M4(q.x, q.y - 0.06, q.z, q.ry + (rnd() - 0.5) * 0.05, w * 2 + rnd() * 0.14, 0.13, L / n * 0.9));
  }
  // Vigas largas por debajo, a los dos lados
  const m = Math.max(2, Math.ceil(L / 1.2));
  for (let k = 0; k < m; k++) {
    const a = at(k * L / m), b = at((k + 1) * L / m), d = Math.hypot(b.x - a.x, b.z - a.z), ry = Math.atan2(b.x - a.x, b.z - a.z), rx = -Math.atan2(b.y - a.y, d);
    for (const s of [-1, 1]) P.geo(BOX, '#6e4226', M4((a.x + b.x) / 2 + a.nx * s * w * 0.78, (a.y + b.y) / 2 - 0.24, (a.z + b.z) / 2 + a.nz * s * w * 0.78, ry, 0.2, 0.24, d * 1.08, rx));
  }
  const np = Math.max(1, Math.round(L / 2.1));
  for (let k = 0; k <= np; k++) {
    const q = at(k * L / np);
    for (const s of [-1, 1]) {
      const x = q.x + q.nx * s * (w + 0.06), z = q.z + q.nz * s * (w + 0.06), low = leg ? Math.min(q.y - 0.3, leg(x, z) - 0.3) : q.y - 0.35, top = q.y + (rail ? 0.72 : 0.05);
      P.geo(CYL, '#7b4b2a', M4(x, (low + top) / 2, z, 0, 0.12, top - low, 0.12));
      if (rail) P.geo(CYL, '#f1e3c2', M4(x, top + 0.03, z, 0, 0.16, 0.1, 0.16));
      if (stone && (k === 0 || k === np)) P.geo(CYL, '#a9adb8', M4(x, q.y - 0.05, z, 0.4, 0.42, 0.9, 0.42));
    }
  }
  // Cuerda entre postes, con su comba
  if (rail) for (let k = 0; k < np; k++) for (const s of [-1, 1]) {
    const seg = 4;
    for (let j = 0; j < seg; j++) {
      const g = (u) => { const q = at((k + u) * L / np); return V3(q.x + q.nx * s * (w + 0.06), q.y + 0.62 - Math.sin(u * Math.PI) * 0.2, q.z + q.nz * s * (w + 0.06)); };
      const a = g(j / seg), b = g((j + 1) / seg), c = a.clone().add(b).multiplyScalar(0.5), d = b.clone().sub(a);
      P.geo(CYL, '#e9d3a0', new THREE.Matrix4().compose(c, new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.clone().normalize()), V3(0.05, d.length() * 1.05, 0.05)));
    }
  }
  return P.build();
}

// Mapa del agua: R, laguna clara encima del túnel; G, hueco donde la bóveda asoma por la superficie.
export function seaMap() {
  const B = SUB_BOX, W = 192, H = Math.round(W * (B.z1 - B.z0) / (B.x1 - B.x0)), d = new Uint8Array(W * H * 4);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = B.x0 + (i + 0.5) / W * (B.x1 - B.x0), z = B.z0 + (j + 0.5) / H * (B.z1 - B.z0), [sd, sy, sk] = subD(x, z), o = (j * W + i) * 4;
    const h = 0.05 - sy, inK = sk > K0 && sk < K1, sn = Math.pow(Math.min(1, Math.max(0, h / VH)), 1 / VP), hw = h > 0 && h < VH ? VW * Math.sqrt(1 - sn * sn) : 0;
    d[o] = 255 * smooth(17, 6, sd) * smooth(0.5, 4, sk) * smooth(22.5, 19, sk);
    d[o + 1] = inK && hw ? 255 * Math.min(1, Math.max(0, 0.5 + (hw - sd) * 0.45)) : 0;
    d[o + 3] = 255;
  }
  const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat);
  t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  return { tex: t, box: new THREE.Vector4(B.x0, B.z0, 1 / (B.x1 - B.x0), 1 / (B.z1 - B.z0)) };
}

// ctx: herramientas de island.js ({ scene, add, mesh, toon, glow, G, rr, rnd, pickR, time, sign, out })
export function buildDeep(ctx) {
  const { scene, add, mesh, toon, glow, G, rr, rnd, pickR, time, sign, out } = ctx;
  const vc = toon('#ffffff', { vertexColors: true }), vcNo = toon('#ffffff', { vertexColors: true, outline: false, side: THREE.DoubleSide });
  const still = (geo, mat, order) => { const m = new THREE.Mesh(geo, mat); m.matrixAutoUpdate = false; if (order) m.renderOrder = order; scene.add(m); return m; };
  const box = new THREE.Sphere(V3(-42, -5, 44), 34);

  // ---------- suelo del túnel ----------
  {
    const P = new Piece(), W = 2.35;
    const pt = (k, y, s) => { const q = subAt(k); return V3(q.x + q.tz * s, y, q.z - q.tx * s); };
    const ks = [];
    for (let k = 0.45; k < 23.3; k += 0.0467) ks.push(+k.toFixed(4));
    let y0 = stepY(ks[0]);
    for (let i = 1; i < ks.length; i++) {
      const a = ks[i - 1], b = ks[i], y1 = stepY(b), j = Math.floor(b * 3) % 2;
      if (Math.abs(y1 - y0) > 0.02) P.quad(pt(a, y0, W), pt(a, y1, W), pt(a, y1, -W), pt(a, y0, -W), '#8fa3ad'), P.quad(pt(a, y0, -W), pt(a, y1, -W), pt(a, y1, W), pt(a, y0, W), '#8fa3ad');
      P.quad(pt(a, y1, -W), pt(b, y1, -W), pt(b, y1, W), pt(a, y1, W), j ? '#dfe8e2' : '#c2d6d6');
      // Cenefa a los lados y canto de piedra
      for (const s of [-1, 1]) {
        const e = [pt(a, y1 + 0.02, s * W * 0.86), pt(a, y1 + 0.02, s * W), pt(b, y1 + 0.02, s * W), pt(b, y1 + 0.02, s * W * 0.86)];
        P.quad(...(s > 0 ? [e[0], e[3], e[2], e[1]] : [e[1], e[2], e[3], e[0]]), Math.floor(b * 6) % 2 ? '#2f9fc4' : '#f2c14e');
        const f = [pt(a, y1 + 0.02, s * W), pt(a, y1 - 0.7, s * W), pt(b, y1 - 0.7, s * W), pt(b, y1 + 0.02, s * W)];
        P.quad(...(s > 0 ? [f[3], f[2], f[1], f[0]] : f), '#9fb0b8');
      }
      y0 = y1;
    }
    // Arcos del acueducto: un vano por casilla, con su pilar
    const arch = (H) => {
      const L = 3.16, r = 1.12, s = new THREE.Shape();
      s.moveTo(-L / 2, 0); s.lineTo(L / 2, 0); s.lineTo(L / 2, -H); s.lineTo(r, -H); s.lineTo(r, -r - 0.42);
      s.absarc(0, -r - 0.42, r, 0, Math.PI, false); s.lineTo(-r, -H); s.lineTo(-L / 2, -H); s.closePath();
      return new THREE.ExtrudeGeometry(s, { depth: 3.2, bevelEnabled: false, curveSegments: 9 }).translate(0, 0, -1.6);
    };
    for (let j = 3; j <= 20; j++) {
      const q = subAt(j), y = SUB[j * 10].y, H = y - ground(q.x, q.z) + 1.2;
      if (H < 1.9) continue;
      const g = arch(H + 0.6), ry = Math.atan2(-q.tz, q.tx);
      P.geo(g, j % 2 ? '#a7b8bd' : '#b4c3c6', M4(q.x, y - 0.66, q.z, ry));
      const h = subAt(j + 0.5), yy = Math.min(y, stepY(j + 1));
      for (const s of [-1, 1]) P.geo(BOX, '#c9d5d5', M4(h.x + h.tz * s * 1.65, yy - 1.55, h.z - h.tx * s * 1.65, ry, 0.62, 0.26, 0.24));   // cornisa de cada pilar
    }
    still(P.build(), vc).receiveShadow = true;
  }

  // ---------- bóveda de cristal ----------
  const sect = (k, a, g = 0) => {
    const q = subAt(k), c = Math.cos(a) * (VW + g), y = Math.pow(Math.max(0, Math.sin(a)), VP) * (VH + g);
    return V3(q.x + q.tz * c, q.y - 0.15 + y, q.z - q.tx * c);
  };
  {
    const pos = [], uv = [], idx = [], NS = 14, NL = 84;
    for (let i = 0; i <= NL; i++) for (let j = 0; j <= NS; j++) { const v = sect(K0 + (K1 - K0) * i / NL, j / NS * Math.PI); pos.push(v.x, v.y, v.z); uv.push(i / NL * (K1 - K0), j / NS); if (i && j) { const a = i * (NS + 1) + j; idx.push(a - NS - 2, a - NS - 1, a, a - NS - 2, a, a - 1); } }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.ShaderMaterial({
      uniforms: { time }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec2 vUv; void main(){ vUv=uv; vec4 p=modelViewMatrix*vec4(position,1.); vV=normalize(-p.xyz); vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*p; }',
      fragmentShader: `uniform float time; varying vec3 vN; varying vec3 vV; varying vec2 vUv;
void main(){ float f=1.-abs(dot(normalize(vN),normalize(vV))); f=f*f;
  float u=vUv.x*0.5+vUv.y*1.6; float st=smoothstep(0.42,0.46,fract(u))*(1.-smoothstep(0.52,0.56,fract(u)))+smoothstep(0.6,0.62,fract(u))*(1.-smoothstep(0.64,0.66,fract(u)));
  st*=smoothstep(0.1,0.25,vUv.y)*(1.-smoothstep(0.75,0.9,vUv.y));
  gl_FragColor=vec4(mix(vec3(0.62,0.93,1.),vec3(1.),st), 0.07+f*0.34+st*0.13);
  #include <colorspace_fragment>
}`,
    });
    m.userData.outlineParameters = { visible: false };
    // Dos pasadas: una antes del agua (lo que queda debajo se ve a través de ella) y otra después (lo que asoma)
    still(g, m, 0.5); still(g, m, 3);
  }
  // Nervios, largueros y portales
  {
    const P = new Piece();
    const tube = (pts, r, n, col, seg = 5) => P.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, r, seg), col);
    // Cada arco apunta qué trozo de la pieza es el suyo, para poder quitarlo de en medio si tapa a la cámara
    const arcs = [], arcOf = (k, rad, f) => { const s = P.p.length / 3; f(); arcs.push({ s, n: P.p.length / 3 - s, rad, pts: Array.from({ length: 17 }, (_, i) => sect(k, i / 16 * Math.PI, 0.1)) }); };
    const rib = (k, r, col, g = 0) => tube(Array.from({ length: 13 }, (_, i) => sect(k, i / 12 * Math.PI, g)), r, 18, col);
    for (let k = 1.5; k < 22; k += 1) arcOf(k, 0.45, () => rib(k, 0.1, '#f4f8f6'));
    for (const a of [0.16, 0.84]) tube(Array.from({ length: 64 }, (_, i) => sect(K0 + (K1 - K0) * i / 63, a * Math.PI)), 0.07, 128, '#f2c14e', 4);
    for (const [k, d] of [[K0, 1], [K1, -1]]) arcOf(k, 0.85, () => {
      rib(k, 0.34, '#f2c14e', 0.18); rib(k + d * 0.12, 0.26, '#ff7f6e', 0.2);
      for (const a of [0, 1]) { const v = sect(k, a * Math.PI, 0.2); P.geo(CYL, '#9fb0b8', M4(v.x, v.y - 0.3, v.z, 0, 0.62, 2.2, 0.62)); P.geo(CYL, '#d8e3df', M4(v.x, v.y + 0.85, v.z, 0, 0.72, 0.22, 0.72)); }
      // Concha encima de la entrada
      const t = sect(k, Math.PI / 2, 0.35), q = subAt(k), ry = Math.atan2(q.tx, q.tz);
      for (let i = -3; i <= 3; i++) P.geo(new THREE.ConeGeometry(0.2, 1.15, 6), i % 2 ? '#ffd0dc' : '#ff9fb5', M4(t.x, t.y, t.z, ry, 1, 1, 0.6).multiply(new THREE.Matrix4().makeRotationZ(-i * 0.36)).multiply(new THREE.Matrix4().makeTranslation(0, 0.55, 0)).multiply(new THREE.Matrix4().makeRotationX(Math.PI)));
    });
    const gp = P.build(), ix = new Uint32Array(P.p.length / 3); for (let i = 0; i < ix.length; i++) ix[i] = i;
    gp.setIndex(new THREE.BufferAttribute(ix, 1));
    const mp = still(gp, vc);
    out.arcs = arcs.map((a) => ({ pts: a.pts, rad: a.rad, box: new THREE.Box3().setFromPoints(a.pts), parts: [{ m: mp, s: a.s, n: a.n }], off: false }));
    const q = subAt(K0), t = sect(K0, Math.PI / 2);
    sign('TÚNEL MARINO', '#8fe6ff', 4.4, q.x, t.y + 2, q.z);
    // Farolillos a los lados
    const L = new Piece();
    for (let k = 2; k < 22; k += 1) for (const s of [-1, 1]) { const h = subAt(k + 0.5); L.geo(new THREE.SphereGeometry(0.17, 7, 5), '#ffe9a8', M4(h.x + h.tz * s * 2.2, stepY(k + 0.5) + 0.42, h.z - h.tx * s * 2.2)); }
    const gm = new THREE.MeshBasicMaterial({ vertexColors: true }); gm.userData.outlineParameters = { visible: false };
    still(L.build(), gm);
  }

  // ---------- arrecife ----------
  // Lo del fondo va aparte: desde arriba se dibuja sin contornos (bajo el agua no se aprecian) y la vida del mar se apaga de lejos
  const bed = new THREE.Group(), sea = new THREE.Group(), bedMats = new Map(), bedAdd = (o) => { bed.add(o); return o; };
  scene.add(sea);
  const bedMat = (m) => {
    if (!m.isMeshToonMaterial || m.map || m.transparent || m.vertexColors) return null;
    const w = !!m.userData.wantOutline, k = `${w}|${m.side}`;
    if (!bedMats.has(k)) { const c = vc.clone(); c.side = m.side; c.userData = { wantOutline: w, outlineParameters: { ...vc.userData.outlineParameters, visible: w } }; bedMats.set(k, c); }
    return bedMats.get(k);
  };
  // Sitio libre alrededor del túnel: devuelve [x, y, z] o null
  const spot = (d0, d1, tries = 12) => {
    for (let n = 0; n < tries; n++) {
      const k = rr(3.5, 20), q = subAt(k), s = (rnd() < 0.5 ? -1 : 1) * rr(d0, d1), x = q.x + q.tz * s, z = q.z - q.tx * s, y = ground(x, z);
      if (subD(x, z)[0] < d0 - 0.2 || y > -2.2 || islandD(x, z) < 1.0) continue;
      return [x, y, z];
    }
    return null;
  };
  const CORAL = [['#ff7f6e', '#ff9d8c'], ['#ff6fa3', '#ff94bb'], ['#b07cff', '#c9a3ff'], ['#ffb13d', '#ffc766'], ['#3fd0c0', '#74e3d6'], ['#ff5a5f', '#ff8085']];
  const reef = (x, y, z, s) => {
    const g = new THREE.Group(), [a, b] = pickR(CORAL), t = rnd();
    g.position.set(x, y - 0.1, z); g.rotation.y = rr(0, 6.28); g.scale.setScalar(s);
    if (t < 0.34) {   // rama
      const arm = (p, d, l, r, n) => {
        const e = p.clone().addScaledVector(d, l), m = new THREE.Mesh(G.taper, toon(n ? a : b));
        m.position.copy(p).add(e).multiplyScalar(0.5); m.scale.set(r, l * 1.08, r); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d); g.add(m);
        if (n) for (const w of [-1, 1]) arm(e, d.clone().add(V3(w * rr(0.35, 0.7), 0.25, rr(-0.5, 0.5))).normalize(), l * 0.68, r * 0.74, n - 1);
        else g.add(mesh(G.bead, toon(b), [e.x, e.y, e.z], r * 1.3));
      };
      arm(V3(0, 0, 0), V3(rr(-0.15, 0.15), 1, 0).normalize(), 0.75, 0.2, 2);
    } else if (t < 0.52) { for (let i = 0; i < 4; i++) g.add(mesh(G.ico1, toon(i % 2 ? a : b), [Math.cos(i * 2.1) * 0.55 * (i ? 1 : 0), 0.3, Math.sin(i * 2.1) * 0.5 * (i ? 1 : 0)], i ? 0.45 : 0.72)); }
    else if (t < 0.72) { for (let i = 0; i < 6; i++) { const h = rr(0.5, 1.5), q = i * 1.05; g.add(mesh(G.cyl8, toon(a), [Math.cos(q) * 0.42, h / 2, Math.sin(q) * 0.42], [0.2, h, 0.2])); g.add(mesh(G.cyl8, toon('#5a3a5e', { outline: false }), [Math.cos(q) * 0.42, h + 0.01, Math.sin(q) * 0.42], [0.13, 0.03, 0.13])); } }
    else if (t < 0.88) { g.add(mesh(G.half, toon(b), [0, 0, 0], [0.5, 0.45, 0.5])); for (let i = 0; i < 11; i++) { const q = i * 0.57; g.add(mesh(G.cone7, toon(a), [Math.cos(q) * 0.32, 0.6, Math.sin(q) * 0.32], [0.09, 0.8, 0.09], [Math.sin(q) * 0.5, 0, -Math.cos(q) * 0.5])); } }
    else { for (let i = 0; i < 3; i++) g.add(mesh(G.cyl, toon(i % 2 ? a : b), [i * 0.3 - 0.3, 0.45 + i * 0.32, 0], [0.75 - i * 0.12, 0.1, 0.6 - i * 0.1])); g.add(mesh(G.cyl8, toon(b), [0, 0.5, 0], [0.16, 1, 0.16])); }
    bedAdd(g);
  };
  for (let i = 0; i < 52; i++) { const p = spot(3.9, i < 32 ? 7 : 12); if (p) reef(p[0], p[1], p[2], rr(0.75, 1.5)); }
  for (let i = 0; i < 30; i++) { const p = spot(4.2, 10.5); if (!p) continue; const g = new THREE.Group(), s = rr(0.6, 1.8); g.position.set(...p); g.rotation.y = rr(0, 6); g.add(mesh(G.rock, toon('#8c9aa0'), [0, s * 0.25, 0], [s, s * 0.7, s * 0.85])); g.add(mesh(G.half, toon('#4fb58a'), [0, s * 0.62, 0], [s * 0.62, s * 0.28, s * 0.55])); bedAdd(g); }
  for (let i = 0; i < 26; i++) {   // estrellas, conchas y erizos
    const p = spot(3.4, 9); if (!p) continue;
    if (i % 3 === 0) for (let k = 0; k < 5; k++) bedAdd(mesh(G.box, toon('#ff8a3d'), [p[0] + Math.cos(k * 1.256) * 0.28, p[1] + 0.1, p[2] + Math.sin(k * 1.256) * 0.28], [0.56, 0.14, 0.2], [0, -k * 1.256, 0]));
    else if (i % 3 === 1) { bedAdd(mesh(G.half, toon('#ffd0dc'), [p[0], p[1] + 0.05, p[2]], [0.45, 0.2, 0.38])); }
    else { bedAdd(mesh(G.sph, toon('#4a3a6a'), [p[0], p[1] + 0.2, p[2]], 0.28)); for (let k = 0; k < 7; k++) bedAdd(mesh(G.cone4, toon('#6a558f', { outline: false }), [p[0] + Math.cos(k * 0.9) * 0.3, p[1] + 0.3, p[2] + Math.sin(k * 0.9) * 0.3], [0.05, 0.4, 0.05], [Math.sin(k * 0.9) * 1.1, 0, -Math.cos(k * 0.9) * 1.1])); }
  }
  // Barco hundido, dentro de la curva del túnel
  {
    const wx = -47, wz = 44.5, wy = ground(wx, wz), s = new THREE.Shape(), g = new THREE.Group();
    s.moveTo(-3.6, 1.9); s.bezierCurveTo(-3.4, 0.4, -2.6, 0, -1.6, 0); s.lineTo(1.8, 0); s.bezierCurveTo(3, 0, 4, 1, 4.6, 2.3); s.lineTo(3.2, 1.9); s.lineTo(1.4, 1.75); s.lineTo(0.9, 0.9); s.lineTo(0.2, 1.7); s.lineTo(-3.6, 1.9);
    for (const z of [-1.15, 0.95]) g.add(mesh(new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: false, curveSegments: 5 }), toon('#7a5236'), [0, 0, z]));
    g.add(mesh(G.box, toon('#5e3d28'), [-0.2, 0.25, 0], [5.6, 0.3, 2.1]));
    for (let i = -3; i < 4; i++) g.add(mesh(G.box, toon(i % 2 ? '#8f6243' : '#6b4730'), [i * 0.9 - 0.2, 1.5 + (i > 1 ? 0.15 : 0), 0], [0.7, 0.14, 2.2]));
    g.add(mesh(G.box, toon('#8f6243'), [-2.9, 2.4, 0], [1.4, 1.1, 2.2]));
    for (const z of [-0.6, 0.6]) g.add(mesh(G.disc, toon('#2a1e22', { outline: false }), [-2.19, 2.45, z], 0.28, [0, Math.PI / 2, 0]));
    g.add(mesh(G.cyl8, toon('#a07650'), [0.6, 3.1, 0], [0.17, 4.2, 0.17], [0, 0, 0.22])); g.add(mesh(G.cyl8, toon('#a07650'), [0.25, 4.1, 0], [0.1, 2.6, 0.1], [Math.PI / 2, 0, 0.2]));
    g.add(mesh(new THREE.PlaneGeometry(2, 1.7, 1, 1), toon('#f3ead2', { side: THREE.DoubleSide }), [0.1, 3.15, 0.35], 1, [0, Math.PI / 2, 0.25]));
    g.position.set(wx, wy - 0.35, wz); g.rotation.set(0.16, 0.5, -0.13); g.scale.setScalar(1.25); bedAdd(g);
    // Cofre abierto con monedas a su lado
    const c = new THREE.Group(); c.position.set(wx + 3.2, ground(wx + 3.2, wz + 4) + 0.05, wz + 4); c.rotation.y = -0.4;
    c.add(mesh(G.box, toon('#8a5a32'), [0, 0.35, 0], [1.3, 0.7, 0.85])); c.add(mesh(G.box, toon('#8a5a32'), [0, 0.95, -0.5], [1.3, 0.2, 0.85], [-1.1, 0, 0])); c.add(mesh(G.half, toon('#ffd23f'), [0, 0.62, 0], [0.55, 0.32, 0.36]));
    for (const x of [-0.45, 0.45]) c.add(mesh(G.box, toon('#f2c14e'), [x, 0.36, 0.02], [0.14, 0.74, 0.88]));
    for (let i = 0; i < 6; i++) c.add(mesh(G.cyl, toon('#ffd23f'), [rr(-0.9, 0.9), 0.06, rr(0.6, 1.1)], [0.16, 0.05, 0.16], [rr(-0.3, 0.3), 0, 0])); bedAdd(c);
  }
  // Ruinas: columnas y un arco caídos, por fuera del túnel
  for (const [k, s] of [[8.6, 7.4], [9.6, 8.6], [10.4, 7], [15.6, 7.6], [16.4, 9]]) {
    const q = subAt(k), d = out0(q), x = q.x + d[0] * s, z = q.z + d[1] * s, y = ground(x, z), h = rr(1.6, 3.6), g = new THREE.Group();
    g.position.set(x, y, z); g.rotation.set(rr(-0.08, 0.08), rr(0, 3), rr(-0.1, 0.1));
    g.add(mesh(G.box, toon('#cfdcd8'), [0, 0.15, 0], [1.3, 0.35, 1.3])); g.add(mesh(G.cylT, toon('#dfe9e4'), [0, h / 2 + 0.3, 0], [0.42, h, 0.42])); g.add(mesh(G.box, toon('#cfdcd8'), [0, h + 0.4, 0], [1.1, 0.3, 1.1])); g.add(mesh(G.half, toon('#4fb58a'), [0.2, h + 0.52, 0], [0.4, 0.18, 0.35])); bedAdd(g);
  }
  function out0(q) { const c = q.tz * (q.x + 45) - q.tx * (q.z - 40) > 0 ? 1 : -1; return [q.tz * c, -q.tx * c]; }   // hacia fuera de la curva
  // Tienda: un submarino amarillo aparcado junto a su casilla
  for (const t of TILES.filter((q) => q.sub !== undefined && q.t === 'T')) {
    const q = subAt(t.sub), d = out0(q), x = q.x - d[0] * 6, z = q.z - d[1] * 6, y = t.y + 1.6, g = new THREE.Group();
    g.position.set(x, y, z); g.rotation.y = Math.atan2(-q.tz, q.tx) + 0.25;
    g.add(mesh(new THREE.SphereGeometry(1, 16, 10), toon('#ffd23f'), [0, 0, 0], [2.5, 1.35, 1.35])); g.add(mesh(G.cylT, toon('#ffc21f'), [0.2, 1.45, 0], [0.62, 0.9, 0.62])); g.add(mesh(G.cylT, toon('#ff5a5f'), [0.2, 1.95, 0], [0.7, 0.16, 0.7]));
    g.add(mesh(G.cyl8, toon('#ff5a5f'), [0.5, 2.4, 0], [0.09, 0.9, 0.09])); g.add(mesh(G.cyl8, toon('#ff5a5f'), [0.72, 2.8, 0], [0.1, 0.5, 0.1], [0, 0, Math.PI / 2]));
    for (const wx of [-1.1, 0.1, 1.3]) for (const s of [-1, 1]) { g.add(mesh(G.cylT, toon('#ff5a5f'), [wx, 0.15, s * 1.18], [0.4, 0.16, 0.4], [Math.PI / 2, 0, 0])); g.add(mesh(G.cylT, toon('#bff4ff', { outline: false }), [wx, 0.15, s * 1.22], [0.28, 0.16, 0.28], [Math.PI / 2, 0, 0])); }
    for (const r of [0, Math.PI / 2]) g.add(mesh(G.box, toon('#ff5a5f'), [-2.6, 0, 0], [0.12, 1.5, 0.34], [r, 0, 0])); g.add(mesh(G.box, toon('#ff5a5f'), [-2.0, 0.9, 0], [0.8, 0.9, 0.12], [0, 0, 0.3]));
    bedAdd(g);
    sign('Submarino', '#ffd84a', 3.8, x, y + 3.7, z);
    out.shops.push(V3(x, y + 3.7, z));
  }

  // ---------- algas (se mecen) ----------
  {
    const one = new THREE.PlaneGeometry(0.34, 1, 1, 6).translate(0, 0.5, 0), p = one.attributes.position;
    for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (1.15 - p.getY(i) * 0.75));
    one.computeVertexNormals();
    const km = new THREE.MeshToonMaterial({ color: '#ffffff', side: THREE.DoubleSide, gradientMap: vc.gradientMap });
    km.userData.outlineParameters = { visible: false };
    km.onBeforeCompile = (s) => {
      s.uniforms.time = time;
      s.vertexShader = 'uniform float time;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vec4 kw=instanceMatrix[3]; float kb=position.y*position.y; transformed.x+=sin(time*1.4+kw.x*0.9+position.y*3.)*0.34*kb; transformed.z+=cos(time*1.1+kw.z*0.8+position.y*2.4)*0.26*kb;');
    };
    const M = new THREE.Matrix4(), list = [];
    for (let i = 0; i < 46; i++) { const q = spot(3.8, 12); if (!q) continue; for (let k = 0; k < 5; k++) list.push([q[0] + rr(-0.7, 0.7), q[1] - 0.1, q[2] + rr(-0.7, 0.7), rr(1.2, 3.6)]); }
    const im = new THREE.InstancedMesh(one, km, list.length), C = new THREE.Color();
    list.forEach((q, i) => { M.compose(V3(q[0], q[1], q[2]), new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), rr(0, 3.1)), V3(1.3, q[3], 1)); im.setMatrixAt(i, M); im.setColorAt(i, C.set(pickR(['#2f9f6e', '#3fb87a', '#58c98a', '#8a5ad0', '#e0637a']))); });
    im.boundingSphere = box; sea.add(im);
  }

  // ---------- peces ----------
  // La cámara mira desde fuera de la curva: los animales nadan por el lado del arrecife (inn) o, si van por fuera, a la altura de los arcos
  const mid = subAt(12), inn = mid.tz * (-45 - mid.x) - mid.tx * (40 - mid.z) > 0 ? 1 : -1;
  const life = [];
  const fishGeo = (() => {
    const P = new Piece(), body = new THREE.SphereGeometry(1, 7, 6);
    P.geo(body, '#ffffff', M4(0, 0, 0, 0, 0.16, 0.3, 0.52));
    P.geo(BOX, '#fff6e0', M4(0, 0.02, 0.1, 0, 0.335, 0.5, 0.1)); P.geo(BOX, '#fff6e0', M4(0, 0.02, -0.18, 0, 0.27, 0.42, 0.08));
    const tail = new THREE.ConeGeometry(0.3, 0.42, 3);
    P.geo(tail, '#ffd9a0', M4(0, 0, -0.66, 0, 0.18, 1, 1, Math.PI / 2)); P.geo(new THREE.ConeGeometry(0.2, 0.4, 3), '#ffd9a0', M4(0, 0.32, -0.06, 0, 0.2, 1, 1, -0.7));
    for (const s of [-1, 1]) { P.geo(new THREE.OctahedronGeometry(0.085, 1), '#ffffff', M4(s * 0.12, 0.07, 0.34)); P.geo(new THREE.OctahedronGeometry(0.055, 0), '#1d1b3a', M4(s * 0.18, 0.075, 0.37)); }
    return P.build();
  })();
  {
    const cols = ['#ff8a1f', '#ffd23f', '#3f8cff', '#ff5a8a', '#3fd0c0', '#b07cff'], N = 48, im = new THREE.InstancedMesh(fishGeo, toon('#ffffff', { vertexColors: true, thick: 0.002 }), N), C = new THREE.Color();
    const fs = Array.from({ length: N }, (_, i) => { const g = Math.floor(i / 8), outer = g === 2 || g === 5, side = outer ? -inn : inn; return { g, k: 4 + g * 2.4 + rr(-0.5, 0.5), v: (g % 3 ? 1 : -1) * (0.42 + (g % 4) * 0.1), s: side * (3.9 + rr(0, 2.3) + (g > 3 ? 1.6 : 0)), y: outer ? rr(-1.5, 0.1) : rr(0.9, 4.2) + (g === 4 ? 1.8 : 0), z: rr(0.75, 1.25) * (g === 5 ? 1.5 : 1), p: rr(0, 6) }; });
    fs.forEach((f, i) => im.setColorAt(i, C.set(cols[f.g % 6])));
    im.boundingSphere = box; sea.add(im);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), S = V3(1, 1, 1), A = 4, B = 19;
    life.push((t) => {
      fs.forEach((f, i) => {
        const L = B - A, u = ((((f.k - A + f.v * t) % L) + L) % L), k = A + u, q = subAt(k), w = Math.sin(t * 0.7 + f.p) * 0.45, s = f.s + w;
        const edge = Math.min(1, u * 1.4, (L - u) * 1.4) * f.z;
        const y = Math.min(q.y + f.y + Math.sin(t * 1.1 + f.p) * 0.25, -0.75), dir = Math.sign(f.v);
        E.set(Math.sin(t * 0.8 + f.p) * 0.1, Math.atan2(q.tx * dir, q.tz * dir) + Math.sin(t * 9 + f.p) * 0.16, 0);
        im.setMatrixAt(i, M.compose(_p.set(q.x + q.tz * s, y, q.z - q.tx * s), Q.setFromEuler(E), S.setScalar(Math.max(0.001, edge))));
      });
      im.instanceMatrix.needsUpdate = true;
    });
  }
  const _p = V3(0, 0, 0);
  // Animales grandes que patrullan: manta, tortugas y un tiburón despistado
  const swim = (make, k0, v, s, y, sc, flap) => {
    const g = new THREE.Group(), parts = make(g); g.scale.setScalar(sc); g.traverse((o) => { o.castShadow = false; }); sea.add(g);
    life.push((t) => {
      const L = 17, u = ((k0 + v * t) % (2 * L) + 2 * L) % (2 * L), dir = u < L ? 1 : -1, k = 3.6 + (u < L ? u : 2 * L - u), q = subAt(k), near = Math.min(1, u / 1.2 % L, Math.abs(L - u) / 1.2, (2 * L - u) / 1.2);
      const off = inn * (Math.abs(s) + 1.2 * dir) + Math.sin(t * 0.3 + k0) * 0.6;
      g.position.set(q.x + q.tz * off, Math.min(q.y + y + Math.sin(t * 0.6 + k0) * 0.5, -1.1), q.z - q.tx * off);
      g.rotation.y = Math.atan2(q.tx * dir, q.tz * dir) + (1 - near) * 1.4; g.rotation.z = Math.sin(t * 0.5 + k0) * 0.12;
      flap(parts, t);
    });
  };
  const wing = (w, l, col) => { const s = new THREE.Shape(); s.moveTo(0, l * 0.5); s.quadraticCurveTo(w * 0.7, l * 0.25, w, -l * 0.15); s.quadraticCurveTo(w * 0.45, -l * 0.12, 0, -l * 0.5); s.closePath(); return new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: false, curveSegments: 6 }).rotateX(Math.PI / 2), toon(col)); };
  swim((g) => {   // manta
    g.add(mesh(G.sph, toon('#3d6f9e'), [0, 0, 0], [0.55, 0.22, 0.95])); g.add(mesh(G.sph, toon('#e8f4f8', { outline: false }), [0, -0.07, 0.05], [0.48, 0.18, 0.8]));
    const R = [wing(1.7, 1.5, '#3d6f9e'), wing(1.7, 1.5, '#3d6f9e')]; R[1].scale.x = -1; R[1].material = toon('#3d6f9e', { side: THREE.DoubleSide }); R[0].position.x = 0.3; R[1].position.x = -0.3; g.add(...R);
    g.add(mesh(G.cone7, toon('#2f5a84'), [0, 0, -1.6], [0.07, 1.6, 0.07], [-Math.PI / 2, 0, 0])); for (const s of [-1, 1]) { g.add(mesh(G.cone7, toon('#3d6f9e'), [s * 0.28, -0.02, 1], [0.1, 0.4, 0.1], [Math.PI / 2, 0, 0])); g.add(mesh(G.sph, toon('#1d1b3a', { outline: false }), [s * 0.42, 0.1, 0.62], 0.08)); }
    return R;
  }, 6, 0.5, 5.4, 4.6, 1.35, (R, t) => { const a = Math.sin(t * 1.7) * 0.4; R[0].rotation.z = a; R[1].rotation.z = -a; });
  for (const [k0, v, s, y, sc] of [[2, 0.36, -4.6, 2.8, 0.85], [20, 0.3, 6.6, 1.6, 1.15]]) swim((g) => {   // tortugas
    g.add(mesh(G.half, toon('#5a9a4a'), [0, 0, 0], [0.85, 0.5, 1])); g.add(mesh(G.half, toon('#e9d59a'), [0, 0.02, 0], [0.8, 0.2, 0.95], [Math.PI, 0, 0]));
    for (let i = 0; i < 6; i++) g.add(mesh(G.cyl6, toon('#3f7a3c', { outline: false }), [Math.cos(i * 1.047) * 0.42, 0.37, Math.sin(i * 1.047) * 0.5], [0.2, 0.06, 0.2]));
    g.add(mesh(G.sph, toon('#8fcf6a'), [0, 0.1, 1.2], [0.27, 0.25, 0.33])); for (const e of [-1, 1]) g.add(mesh(G.sph, toon('#1d1b3a', { outline: false }), [e * 0.2, 0.18, 1.34], 0.06));
    return [[1, 0.62], [-1, 0.62], [1, -0.7], [-1, -0.7]].map(([e, z]) => { const h = new THREE.Group(); h.position.set(e * 0.6, 0, z); h.add(mesh(G.sph, toon('#8fcf6a'), [e * 0.5, 0, 0], [0.62, 0.09, 0.26])); g.add(h); return h; });
  }, k0, v, s, y, sc, (h, t) => { const a = Math.sin(t * 2.1 + k0) * 0.55; h[0].rotation.z = a; h[1].rotation.z = -a; h[2].rotation.z = -a * 0.6; h[3].rotation.z = a * 0.6; });
  swim((g) => {   // tiburón
    g.add(mesh(new THREE.SphereGeometry(1, 12, 8), toon('#8aa4b8'), [0, 0, 0], [0.5, 0.52, 1.7])); g.add(mesh(new THREE.SphereGeometry(1, 10, 7), toon('#f0f6f8', { outline: false }), [0, -0.12, 0.12], [0.44, 0.42, 1.5]));
    g.add(mesh(G.cone4, toon('#7892a8'), [0, 0.68, -0.1], [0.1, 0.75, 0.42], [-0.45, 0, 0])); for (const e of [-1, 1]) { g.add(mesh(G.cone4, toon('#7892a8'), [e * 0.62, -0.2, 0.25], [0.3, 0.85, 0.08], [0.4, 0, -e * 1.9])); g.add(mesh(G.sph, toon('#ffffff'), [e * 0.33, 0.16, 1.12], 0.14)); g.add(mesh(G.sph, toon('#1d1b3a', { outline: false }), [e * 0.4, 0.15, 1.2], 0.075)); }
    for (let i = -2; i <= 2; i++) g.add(mesh(G.cone4, toon('#ffffff', { outline: false }), [i * 0.11, -0.2, 1.5 - Math.abs(i) * 0.05], [0.05, 0.13, 0.05], [Math.PI, 0, 0]));
    const h = new THREE.Group(); h.position.z = -1.5; h.add(mesh(G.cone4, toon('#7892a8'), [0, 0.35, -0.35], [0.09, 1, 0.3], [-0.7, 0, 0])); h.add(mesh(G.cone4, toon('#7892a8'), [0, -0.25, -0.3], [0.09, 0.7, 0.26], [-2.4, 0, 0])); g.add(h); return h;
  }, 25, 0.75, 8.2, 2.6, 1.3, (h, t) => { h.rotation.y = Math.sin(t * 3.4) * 0.5; });
  // Medusas
  {
    const P = new Piece(); P.geo(new THREE.SphereGeometry(1, 12, 6, 0, 6.29, 0, 1.75), '#ffffff', M4(0, 0, 0, 0, 0.5, 0.44, 0.5));
    for (let i = 0; i < 7; i++) for (let k = 0; k < 4; k++) P.geo(BOX, '#ffe0f2', M4(Math.cos(i * 0.9) * 0.3, -0.18 - k * 0.24, Math.sin(i * 0.9) * 0.3 + Math.sin(k * 1.4 + i) * 0.06, i, 0.07 - k * 0.012, 0.26, 0.03));
    const jm = new THREE.MeshToonMaterial({ vertexColors: true, transparent: true, opacity: 0.72, gradientMap: vc.gradientMap, side: THREE.DoubleSide, depthWrite: false }); jm.userData.outlineParameters = { visible: false };
    const N = 12, im = new THREE.InstancedMesh(P.build(), jm, N), C = new THREE.Color(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = V3(1, 1, 1);
    const js = Array.from({ length: N }, (_, i) => { const q = subAt(rr(5, 18.5)), out1 = i % 4 === 3, s = (out1 ? -inn : inn) * rr(4, 9); im.setColorAt(i, C.set(['#ff94d0', '#a3c4ff', '#c9a3ff', '#ffc0a0'][i % 4])); return { x: q.x + q.tz * s, z: q.z - q.tx * s, y: out1 ? rr(-1.2, 0.2) : rr(1.6, 5), b: q.y, p: rr(0, 6), z0: rr(0.8, 1.5) }; });
    im.boundingSphere = box; im.renderOrder = 0.6; sea.add(im);
    life.push((t) => { js.forEach((j, i) => { const b = Math.sin(t * 1.8 + j.p); S.set(j.z0 * (1 + b * 0.12), j.z0 * (1 - b * 0.12), j.z0 * (1 + b * 0.12)); im.setMatrixAt(i, M.compose(_p.set(j.x + Math.sin(t * 0.2 + j.p) * 0.8, Math.min(-1.2, j.b + j.y + Math.sin(t * 0.45 + j.p) * 0.9), j.z), Q, S)); }); im.instanceMatrix.needsUpdate = true; });
  }
  // Burbujas
  {
    const N = 110, pos = new Float32Array(N * 3), a = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) { const p = spot(3.4, 11, 20) || [-50, -10, 60]; pos.set([p[0] + rr(-0.4, 0.4), p[1], p[2] + rr(-0.4, 0.4)], i * 3); a.set([rnd(), rr(0.5, 1.5)], i * 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('a', new THREE.BufferAttribute(a, 2)); g.boundingSphere = box;
    const m = new THREE.ShaderMaterial({ uniforms: { time, sc: { value: 420 } }, transparent: true, depthWrite: false,
      vertexShader: 'uniform float time; uniform float sc; attribute vec2 a; varying float vA; void main(){ float u=fract(time*0.09*a.y+a.x); vec3 p=position; p.y=mix(position.y,-0.3,u); p.x+=sin(time*2.+a.x*40.)*0.18; vA=smoothstep(0.,0.08,u)*(1.-smoothstep(0.92,1.,u)); vec4 q=modelViewMatrix*vec4(p,1.); gl_PointSize=clamp(sc*0.2*a.y/-q.z,1.5,34.); gl_Position=projectionMatrix*q; }',
      fragmentShader: 'varying float vA; void main(){ vec2 p=gl_PointCoord-0.5; float r=length(p); if(r>0.5) discard; float e=smoothstep(0.32,0.46,r); float h=1.-smoothstep(0.05,0.12,length(p-vec2(-0.16,-0.16))); gl_FragColor=vec4(vec3(0.9,1.,1.),(0.16+e*0.6+h*0.8)*vA);\n#include <colorspace_fragment>\n}' });
    m.userData.outlineParameters = { visible: false };
    const p = new THREE.Points(g, m); p.renderOrder = 0.8; sea.add(p);
  }

  // ---------- lo que solo se ve con la cámara bajo el agua: la superficie desde abajo y los rayos de luz ----------
  const wet = new THREE.Group(); wet.visible = false; scene.add(wet);
  {
    const m = new THREE.ShaderMaterial({ uniforms: { time, cam: { value: V3(0, 0, 0) } }, transparent: true,
      vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `uniform float time; uniform vec3 cam; varying vec3 vW;
float ca(vec2 p){ float c=0.; for(int i=0;i<3;i++){ float f=float(i); p+=vec2(sin(p.y*0.9+time*0.7+f),cos(p.x*0.8-time*0.6+f*2.)); c+=abs(sin(p.x*0.55+f)+cos(p.y*0.6-f)); } return pow(clamp(1.-c*0.22,0.,1.),3.); }
void main(){ float d=distance(vW,cam); float c=ca(vW.xz*0.55); vec3 col=mix(vec3(0.24,0.74,0.9),vec3(0.92,1.,1.),c); gl_FragColor=vec4(mix(col,vec3(0.114,0.518,0.71),smoothstep(14.,58.,d)),mix(0.6+c*0.35,1.,smoothstep(6.,22.,d)));
  #include <colorspace_fragment>
}` });
    m.userData.outlineParameters = { visible: false };
    const s = new THREE.Mesh(new THREE.PlaneGeometry(170, 170), m); s.rotation.x = Math.PI / 2; s.position.set(-42, -0.08, 46); s.renderOrder = 6; wet.add(s);
    out.wetCam = m.uniforms.cam.value;
    const rm = new THREE.ShaderMaterial({ uniforms: { time }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform float time; varying vec2 vUv; void main(){ float e=smoothstep(0.,0.35,vUv.x)*(1.-smoothstep(0.65,1.,vUv.x)); gl_FragColor=vec4(vec3(0.65,0.95,1.),e*vUv.y*vUv.y*0.2); }' });
    rm.userData.outlineParameters = { visible: false };
    const P = [], uv = [];
    for (let i = 0; i < 16; i++) { const k = 5 + i * 0.85, q = subAt(k), s = (i % 2 ? 1 : -1) * rr(3.4, 9), x = q.x + q.tz * s, z = q.z - q.tx * s, w = rr(0.7, 1.8), a = rr(0, 3), dx = Math.cos(a) * w, dz = Math.sin(a) * w; const c = [[-1, 1], [1, 1], [1, 0], [-1, 1], [1, 0], [-1, 0]]; for (const [u, v] of c) { P.push(x + dx * u * (v ? 0.7 : 1.5) + (v ? 0 : 2.4), v ? -0.1 : -10.5, z + dz * u * (v ? 0.7 : 1.5)); uv.push((u + 1) / 2, v); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const r = new THREE.Mesh(g, rm); r.renderOrder = 7; wet.add(r);
  }
  out.bakeWith(bed, scene, bedMat);
  // t: segundos; cam: cámara (opcional). Los animales solo se mueven si la cámara puede verlos.
  let last = -1;
  out.deep = (t, cam) => {
    const under = !!cam && cam.position.y < -0.05;
    wet.visible = under;
    if (cam) out.wetCam.copy(cam.position);
    for (const m of bedMats.values()) m.userData.outlineParameters.visible = under && m.userData.wantOutline && vc.userData.outlineParameters.visible;
    sea.visible = under || !cam || Math.hypot(cam.position.x + 46, cam.position.y, cam.position.z - 46) < (vc.userData.outlineParameters.visible ? 72 : 0);   // en tabletas justas, la vida del mar solo se dibuja bajo el agua
    if (last >= 0 && !sea.visible) return under;
    last = t;
    for (const f of life) f(t);
    return under;
  };
}

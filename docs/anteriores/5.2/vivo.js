// La isla viva: la niebla que tapa el camino, el terremoto que cambia casillas de sitio, el desfile de cangrejos y los tréboles que brillan de noche.
// Aquí solo se dibuja: lo que pasa lo deciden las reglas (rules.js), y el tablero (scene.js) avisa de cada cambio.
import * as THREE from './vendor/three.module.min.js';
import { CAL } from './calidad.js';
import { LZ, RAMPA, suave } from './luz.js';
import { TILES, ground } from './board.js';
import { dibT, tapada } from './rules.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, sinTinta = (m) => { m.userData.outlineParameters = { visible: false }; return m; };
const azar = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const vuelve = (x) => { x = Math.max(0, Math.min(1, x)) - 1; return 1 + 2.7 * x * x * x + 1.7 * x * x; };   // llega, se pasa un poco y vuelve
// Junta varias piezas, cada una de su color, en una sola forma: [forma, color, sitio, tamaño, giro]
function funde(l) {
  const pos = [], nor = [], col = [], ix = [], M = new THREE.Matrix4(), N = new THREE.Matrix3(), v = V3(0, 0, 0), c = new THREE.Color();
  for (const [g, k, p, s = 1, r = [0, 0, 0]] of l) {
    const P = g.attributes.position, Q = g.attributes.normal, b = pos.length / 3; c.set(k);
    M.compose(V3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), Array.isArray(s) ? V3(...s) : V3(s, s, s)); N.getNormalMatrix(M);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(Q, i).applyMatrix3(N).normalize(); nor.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); }
    if (g.index) for (const i of g.index.array) ix.push(b + i); else for (let i = 0; i < P.count; i++) ix.push(b + i);
  }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); o.setIndex(ix);
  return o;
}

// ---------- Niebla: bancos bajos sobre el camino que se abren alrededor de cada animal ----------
const NIE_VS = `attribute vec4 aC; attribute vec2 aF; uniform float uT; varying vec2 vU; varying float vA; varying float vS;
void main() { vU = position.xy * 1.15; vA = aF.y; vS = aF.x;
  vec3 c = aC.xyz + vec3(sin(uT * 0.23 + vS * 6.3) * 0.6, sin(uT * 0.31 + vS * 11.0) * 0.12, cos(uT * 0.19 + vS * 8.7) * 0.5);
  vec4 m = viewMatrix * vec4(c, 1.0); m.xy += position.xy * vec2(1.4, 0.95) * aC.w * (0.45 + 0.55 * vA); m.z += 1.6; gl_Position = projectionMatrix * m; }`;
const NIE_FS = `uniform vec3 uHor; uniform float uNoc; varying vec2 vU; varying float vA; varying float vS;
float bola(vec2 p, vec2 c, float r) { return 1.0 - smoothstep(0.45, 1.0, length(p - c) / r); }
void main() { float z = fract(vS * 7.13) - 0.5, a = max(max(bola(vU, vec2(0.0, 0.12), 0.72), bola(vU, vec2(-0.48, -0.16 + z * 0.2), 0.52)), max(bola(vU, vec2(0.5, -0.12 - z * 0.2), 0.5), bola(vU, vec2(z * 0.6, -0.3), 0.56)));
  if (a * vA < 0.01) discard;
  vec3 k = mix(uHor, vec3(1.0), 0.55 - 0.44 * uNoc); gl_FragColor = vec4(k * (0.9 + 0.12 * smoothstep(-0.7, 0.7, vU.y)), a * vA * 0.74);
#include <colorspace_fragment>
}`;
class Niebla {
  constructor(scene, tops) {
    const R = azar(77), C = [], F = [], n = CAL.fx > 0.6 ? 2 : 1; this.p = [];
    TILES.forEach((t, i) => { if (t.tide !== undefined || t.sub !== undefined || t.y < -1) return; for (let k = 0; k < n; k++) { const a = R() * TAU, d = k ? 1.25 : 0.25; C.push(t.x + Math.cos(a) * d, tops[i] + 0.5 + R() * 0.55, t.z + Math.sin(a) * d, 1.95 + R() * 0.8); F.push(R(), 0); this.p.push({ i, x: t.x, z: t.z, k: 0 }); } });
    const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('aC', new THREE.InstancedBufferAttribute(new Float32Array(C), 4)); this.f = new THREE.InstancedBufferAttribute(new Float32Array(F), 2); this.f.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aF', this.f); g.instanceCount = this.p.length;
    this.m = new THREE.Mesh(g, sinTinta(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: LZ.uT, uHor: LZ.uHor, uNoc: LZ.uNoc }, vertexShader: NIE_VS, fragmentShader: NIE_FS })));
    this.m.frustumCulled = false; this.m.renderOrder = 5; this.scene = scene; scene.add(this.m);
  }
  // hay: si la niebla está puesta; quien: dónde está ahora mismo cada animal. Devuelve false cuando ya no queda nada
  paso(dt, hay, st, quien) {
    let on = false; const A = this.f.array;
    this.p.forEach((q, j) => { const w = !hay ? 0 : quien.some((o) => (o.x - q.x) ** 2 + (o.z - q.z) ** 2 < 9.5) ? 0 : tapada(st, q.i) ? 1 : 0.32; q.k += Math.max(-dt * 1.7, Math.min(dt * 0.75, w - q.k)); if (q.k > 0.004) on = true; A[j * 2 + 1] = q.k; });
    this.f.needsUpdate = true; return on || hay;
  }
  dispose() { this.scene.remove(this.m); this.g.dispose(); this.m.material.dispose(); }
}

// ---------- Desfile de cangrejos: una fila que cruza el camino de lado a lado, con su bandera y su tambor ----------
const FILA = 8, HUECO = 1.18, LARGO = FILA * HUECO, MEDIO = LARGO / 2;
let formas = null;
function piezas() {
  if (formas) return formas;
  const b = new THREE.SphereGeometry(1, 12, 9), c = new THREE.CylinderGeometry(1, 1, 1, 7), o = new THREE.ConeGeometry(1, 1, 7), x = new THREE.BoxGeometry(1, 1, 1), R = '#ff6242', l = [];
  l.push([b, R, [0, 0.33, 0], [0.4, 0.27, 0.31]], [b, '#ffd9b8', [0, 0.26, 0.1], [0.29, 0.17, 0.24]], [b, '#ff9a76', [-0.13, 0.52, 0.03], [0.08, 0.04, 0.06]], [b, '#ff9a76', [0.15, 0.5, -0.04], [0.06, 0.035, 0.05]]);
  for (const s of [-1, 1]) {
    l.push([c, R, [s * 0.13, 0.62, 0.15], [0.035, 0.16, 0.035]], [b, '#ffffff', [s * 0.13, 0.74, 0.17], 0.1], [b, '#1d1b3a', [s * 0.13, 0.75, 0.25], [0.05, 0.062, 0.035]]);
    l.push([c, R, [s * 0.44, 0.4, 0.2], [0.05, 0.22, 0.05], [0.5, 0, s * -0.9]], [b, '#ff7d55', [s * 0.57, 0.52, 0.3], [0.15, 0.13, 0.11]], [o, '#ff7d55', [s * 0.5, 0.68, 0.31], [0.055, 0.18, 0.05], [0, 0, s * 0.25]], [o, '#ff7d55', [s * 0.65, 0.67, 0.31], [0.055, 0.18, 0.05], [0, 0, s * -0.25]]);
    for (let k = 0; k < 3; k++) l.push([c, '#d8452b', [s * 0.44, 0.17, -0.14 + k * 0.14], [0.032, 0.36, 0.032], [0, 0, s * 0.95]]);
  }
  const palo = [[c, '#fff6df', [0.58, 1.05, 0.3], [0.035, 1.1, 0.035]], [b, '#ffd23f', [0.58, 1.63, 0.3], 0.075], [x, '#ff3d7f', [0.86, 1.4, 0.3], [0.52, 0.34, 0.03]], [x, '#ffd23f', [0.86, 1.4, 0.3], [0.52, 0.09, 0.04]]];
  const tambor = [[c, '#3f8cff', [0, 0.42, 0.46], [0.24, 0.26, 0.24], [0.25, 0, 0]], [c, '#fff6df', [0, 0.55, 0.49], [0.255, 0.05, 0.255], [0.25, 0, 0]], [c, '#ffd23f', [0, 0.3, 0.43], [0.255, 0.05, 0.255], [0.25, 0, 0]]];
  formas = { bicho: funde(l), palo: funde(palo), tambor: funde(tambor), hoyo: funde([[new THREE.CylinderGeometry(0.78, 0.98, 0.16, 14), '#e2bd7c', [0, 0.05, 0]], [new THREE.CylinderGeometry(0.58, 0.58, 0.03, 14), '#6b4a34', [0, 0.135, 0]]]) };
  for (const g of [b, c, o, x]) g.dispose();
  return formas;
}
class Desfile {
  constructor(scene, tops, lista) {
    const f = piezas(), n = lista.length, mat = () => sinTinta(new THREE.MeshToonMaterial({ gradientMap: RAMPA(), vertexColors: true }));
    this.scene = scene; this.l = lista; this.k = 0; this.fin = false; this.mat = mat();
    this.sitios = lista.map((i) => {
      const t = TILES[i], a = TILES[t.nx[0]], b = TILES.find((q) => q.nx.includes(i) && q.tide === undefined) || t, d = V3(a.x - b.x, 0, a.z - b.z).normalize();
      return { x: t.x + d.x * 1.32, z: t.z + d.z * 1.32, y: tops[i], sx: -d.z, sz: d.x, ry: Math.atan2(-d.x, -d.z), tx: t.x, tz: t.z };   // pasan por delante de la casilla, mirando a quien llega
    });
    const crea = (g, k) => { const m = new THREE.InstancedMesh(g, this.mat, Math.max(1, k)); m.frustumCulled = false; m.receiveShadow = true; scene.add(m); return m; };
    this.bi = crea(f.bicho, n * FILA); this.pa = crea(f.palo, n); this.ta = crea(f.tambor, n * 2); this.ho = crea(f.hoyo, n * 2);
    const c = new THREE.Color(); for (let i = 0; i < n * FILA; i++) this.bi.setColorAt(i, c.set(['#ffffff', '#ffe2c4', '#ffd0dc'][i % 3]));
    this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.E = new THREE.Euler(); this.P = V3(0, 0, 0); this.S = V3(1, 1, 1);
  }
  alto(q, u) { const x = q.x + q.sx * u, z = q.z + q.sz * u, c = Math.hypot(x - q.tx, z - q.tz) < 1.95 ? q.y : -9; return Math.max(ground(x, z), c, 0.05); }
  pon(m, i, x, y, z, ry, s, rz = 0, sy = s) { m.setMatrixAt(i, this.M.compose(this.P.set(x, y, z), this.Q.setFromEuler(this.E.set(0, ry, rz, 'YXZ')), this.S.set(Math.max(1e-4, s), Math.max(1e-4, sy), Math.max(1e-4, s)))); }
  paso(dt, t) {
    this.k = Math.max(0, Math.min(1, this.k + (this.fin ? -dt * 1.1 : dt * 0.9)));
    this.sitios.forEach((q, n) => {
      for (let k = 0; k < FILA; k++) {
        const u = ((t * 1.25 + k * HUECO + n * 0.7) % LARGO) - MEDIO, e = suave(0, 0.9, MEDIO - Math.abs(u)) * this.k, w = Math.sin(t * 15 + k * 1.7), y = this.alto(q, u) + Math.abs(w) * 0.09 - (1 - e) * 0.3, x = q.x + q.sx * u, z = q.z + q.sz * u, s = 1.12 * e, j = n * FILA + k;
        this.pon(this.bi, j, x, y, z, q.ry, s, w * 0.13, s * (1 + Math.abs(w) * 0.08));
        if (k === 0) this.pon(this.pa, n, x, y, z, q.ry, s, w * 0.13);
        if (k === 3 || k === 6) this.pon(this.ta, n * 2 + (k > 3 ? 1 : 0), x, y, z, q.ry, s, w * 0.13);
      }
      for (const s of [-1, 1]) { const u = s * (MEDIO - 0.15), v = vuelve(this.k * 1.2); this.pon(this.ho, n * 2 + (s > 0 ? 1 : 0), q.x + q.sx * u, this.alto(q, u) - 0.03, q.z + q.sz * u, n, v); }
    });
    for (const m of [this.bi, this.pa, this.ta, this.ho]) m.instanceMatrix.needsUpdate = true;
    return !(this.fin && this.k <= 0);
  }
  dispose() { for (const m of [this.bi, this.pa, this.ta, this.ho]) { this.scene.remove(m); m.dispose(); } this.mat.dispose(); }
}

// ---------- Tréboles de noche: un resplandor verde sobre cada uno ----------
class Brillo {
  constructor(scene, tops) {
    this.scene = scene; this.tops = tops; this.k = 0; this.key = '';
    this.uK = { value: 0 };
    const m = sinTinta(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { uT: LZ.uT, uK: this.uK },
      vertexShader: 'uniform float uT; varying vec2 vU; varying float vF; void main() { vU = position.xz; vec4 w = instanceMatrix * vec4(position, 1.0); vF = 0.78 + 0.22 * sin(uT * 2.1 + w.x * 0.9 + w.z * 1.3); gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'uniform float uK; varying vec2 vU; varying float vF; void main() { float d = length(vU), a = pow(max(0.0, 1.0 - d), 1.6) * 0.55 + smoothstep(0.16, 0.0, abs(d - 0.62)) * 0.22; gl_FragColor = vec4(vec3(0.42, 1.0, 0.36) * a * vF * uK, 0.0); }' }));
    this.g = new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2); this.m = new THREE.InstancedMesh(this.g, m, TILES.length); this.m.frustumCulled = false; this.m.renderOrder = 4; this.m.count = 0; scene.add(this.m);
  }
  // Solo los que se ven: con niebla están tapados
  pon(st) { const l = []; TILES.forEach((t, i) => { if (dibT(st, i) === 'l' && t.tide === undefined) l.push(i); }); const k = l.join(); if (k === this.key || !l.length) return; this.key = k; const M = new THREE.Matrix4(); l.forEach((i, n) => this.m.setMatrixAt(n, M.makeScale(1.95, 1, 1.95).setPosition(TILES[i].x, this.tops[i] + 0.09, TILES[i].z))); this.m.count = l.length; this.m.instanceMatrix.needsUpdate = true; }
  paso(dt, si) { this.k = Math.max(0, Math.min(1, this.k + (si ? dt * 0.6 : -dt * 0.9))); this.uK.value = this.k; this.m.visible = this.k > 0; return si || this.k > 0; }
  dispose() { this.scene.remove(this.m); this.g.dispose(); this.m.material.dispose(); this.m.dispose(); }
}

export class Vivo {
  constructor(vista) { this.v = vista; this.nie = null; this.des = []; this.bri = null; this.sis = null; this.sm = 0; this.gid = ''; }
  sync(st, same) {
    const isla = this.v.island, over = st.ph === 'over', ev = over ? null : st.ev, tops = isla.tops;
    // Terremoto recién llegado: las casillas que cambian saltan en oleada desde el volcán; si no se estaba mirando, se ven ya cambiadas
    if (st.gid !== this.gid || (st.sm || 0) !== this.sm) {
      const nuevo = same && st.gid === this.gid && st.sm && st.msg?.k === 'isle' && st.msg.e === 'sismo'; this.gid = st.gid; this.sm = st.sm || 0;
      if (nuevo) { const c = this.v.crater(), l = TILES.map((t, i) => i).filter((i) => TILES[i].tide === undefined && dibT(st, i) !== isla.icono(i)).map((i) => ({ i, d: 0.7 + Math.hypot(TILES[i].x - c.x, TILES[i].z - c.z) / 62, ya: false })); this.sis = { t: 0, l, r: 0 }; } else if (this.sis) this.acabaSismo();
    }
    const espera = this.sis ? new Set(this.sis.l.filter((q) => !q.ya).map((q) => q.i)) : null, quietas = ev && Array.isArray(ev.a) ? ev.a : [];
    for (let i = 0; i < TILES.length; i++) if (!(espera && espera.has(i)) && !quietas.includes(i)) isla.setIcon(i, dibT(st, i));   // las que arden o están bajo el agua se quedan como estaban
    // Niebla
    const hay = !!ev && ev.k === 'niebla'; isla.amb.niebla = hay; this.hayN = hay; if (hay && !this.nie) this.nie = new Niebla(this.v.scene, tops);
    // Cangrejos
    const k = ev && ev.k === 'desfile' && Array.isArray(ev.c) ? st.gid + ev.n : '', d = this.des.find((x) => !x.fin);
    if (d && d.key !== k) d.fin = true;
    if (k && !(d && d.key === k)) { const x = new Desfile(this.v.scene, tops, ev.c.filter((i) => TILES[i])); x.key = k; if (!(same && st.msg?.k === 'isle')) x.k = 1; this.des.push(x); }
    // Tréboles de noche
    this.no = !!st.no && !over && CAL.fx > 0.3; if (this.no && !this.bri) this.bri = new Brillo(this.v.scene, tops); if (this.no) this.bri.pon(st);
  }
  acabaSismo() { for (const q of this.sis.l) { this.v.island.icono(q.i, 1); q.ya = true; } this.sis = null; }
  paso(dt, t) {
    const v = this.v, st = v.st; if (!st) return;
    if (this.sis) {
      const s = this.sis; s.t += dt; if (s.t < 2.5 && (s.r -= dt) <= 0) { s.r = 0.34; v.shake(s.t < 1.9 ? 1.15 : 0.5); }
      for (const q of s.l) { const u = (s.t - q.d) / 0.62; if (u < 0) continue; if (u >= 0.4 && !q.ya) { q.ya = true; v.island.setIcon(q.i, dibT(st, q.i)); if (v.camTarget && Math.hypot(TILES[q.i].x - v.camTarget.x, TILES[q.i].z - v.camTarget.z) < 13) v.ringFx(v.tilePos(q.i), '#c9a36a', 0); } if (u < 1.6) v.island.icono(q.i, u < 0.4 ? 1 - u / 0.4 : vuelve((u - 0.4) / 0.6)); }
      if (s.t > 4) this.acabaSismo();
    }
    if (this.nie) { const q = [...v.tokens.values()].map((k) => k.obj.position); if (!this.nie.paso(dt, this.hayN, st, q)) { this.nie.dispose(); this.nie = null; } }
    this.des = this.des.filter((d) => { if (d.paso(dt, t)) return true; d.dispose(); return false; });
    if (this.bri && !this.bri.paso(dt, this.no)) { this.bri.dispose(); this.bri = null; }
  }
  /** La casilla del desfile más cercana a alguien, para la cámara. */
  cerca(p) { const d = this.des.find((x) => !x.fin); return d ? d.l.map((i) => this.v.tilePos(i)).sort((a, b) => a.distanceToSquared(p) - b.distanceToSquared(p))[0] : null; }
}

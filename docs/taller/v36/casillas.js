// Piezas de las casillas: hexágonos incrustados en el terreno, charcos de lava y el camino de tablas de la marea alta.
import * as THREE from './vendor/three.module.min.js';
import { TILES, TIDE, tideL, ground, riverD, smooth, islandD, flooded } from './board.js';

export const HEX_TOP = 0.36;   // altura de la cara de arriba sobre la casilla
const TAU = Math.PI * 2;
// Radio de un hexágono (vértices a distancia 1) en una dirección
const hexR = (a) => { const s = Math.PI / 3, k = ((a % s) + s) % s - s / 2; return Math.cos(s / 2) / Math.cos(k); };
const rng = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

// Cáscara hexagonal a partir de tramos [r0, y0, r1, y1, tono]: caras planas, con el tono en los vértices.
function hexShell(parts) {
  const P = [], N = [], C = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3(), n = new THREE.Vector3(), u = new THREE.Vector3();
  const at = (v, r, y, k) => v.set(Math.sin(k * TAU / 6) * r, y, Math.cos(k * TAU / 6) * r);
  const tri = (p, q, r, s) => { n.subVectors(q, p).cross(u.subVectors(r, p)).normalize(); for (const v of [p, q, r]) { P.push(v.x, v.y, v.z); N.push(n.x, n.y, n.z); C.push(s, s, s); } };
  for (const [r0, y0, r1, y1, s] of parts) for (let k = 0; k < 6; k++) {
    at(a, r0, y0, k); at(b, r1, y1, k); at(c, r1, y1, k + 1); at(d, r0, y0, k + 1);
    if (r1 > 0) tri(b, c, a, s);
    if (r0 > 0) tri(r1 > 0 ? c : b, d, a, s);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  return g;
}
const FRAME_SIDE = hexShell([[1.0, 0, 1.1, -0.1, 1], [1.1, -0.1, 1.14, -1.5, 1]]);
const FRAME_TOP = hexShell([[0, 0, 1.0, 0, 1]]);
const PLATE = hexShell([[0, 0.05, 0.7, 0.05, 1], [0.7, 0.05, 0.745, 0.05, 0.8], [0.745, 0.05, 0.82, 0.05, 1], [0.82, 0.05, 0.89, 0, 0.72]]);

// Marco, lados y colores de tierra de cada zona (playa, bosque, volcán, bajada, valle, fondo) y del muelle
const LOOK = [
  { top: '#f3dfab', side: '#cda668', soil: '#e2c281' }, { top: '#b98350', side: '#744627', soil: '#86603a' }, { top: '#65556c', side: '#392f40', soil: '#544650' },
  { top: '#c3c8d1', side: '#868c98', soil: '#94855c' }, { top: '#e0be8a', side: '#a67b4b', soil: '#b48a55' }, { top: '#d9f6f4', side: '#3fa9c4', soil: '#d9f6f4' },
];
const PIER = { top: '#c99258', side: '#744627' };

// addP: donde van las casillas de la playa y el muelle, que se esconden con la marea alta (playa: su grupo)
export function buildTiles({ scene, add, addP, playa, mesh, toon, G, R, grad, out, onLand }) {
  const rnd = rng(77), rr = (a, b) => a + rnd() * (b - a);
  const dirOf = (t) => { const q = TILES[t.nx[0]]; return Math.atan2(q.x - t.x, q.z - t.z); };
  const near = TILES.map(() => []);
  TILES.forEach((t, i) => { if (t.tide === undefined) for (const j of t.nx) { near[i].push(j); near[j].push(i); } });
  const faldas = [0, 1].map(() => ({ p: [], c: [], n: [], i: [] })), col = new THREE.Color();   // tierra adentro y playa
  TILES.forEach((t, i) => {
    const ry = dirOf(t) + Math.PI / 6;
    if (t.tide !== undefined) { out.tops.push(t.y + 0.22); return; }
    const L = t.pier ? PIER : LOOK[t.b], top = t.y + HEX_TOP, baja = flooded(i), pon = baja ? addP : add, ap = faldas[baja ? 1 : 0];
    out.tops.push(top);
    pon(mesh(FRAME_SIDE, toon(L.side), [t.x, top, t.z], [R, t.pier || t.sub !== undefined ? 0.26 : 1, R], [0, ry, 0]));
    pon(mesh(FRAME_TOP, toon(L.top, { outline: false }), [t.x, top + 0.004, t.z], [R, 1, R], [0, ry, 0]));
    const land = !t.pier && t.y > 0.2 && riverD(t.x, t.z) > 2.6;
    if (!land) {
      // Sobre tablas o cristal: remates en las esquinas
      if (t.sub !== undefined) for (let k = 0; k < 6; k++) { const a = ry + k * TAU / 6; add(mesh(G.ico, toon(k % 2 ? '#ffffff' : '#ffb3c7'), [t.x + Math.sin(a) * R * 1.06, top - 0.03, t.z + Math.cos(a) * R * 1.06], k % 2 ? 0.12 : 0.15)); }
      else { const drop = top - 1.4 - (ground(t.x, t.z) - 0.6); if (!t.pier && drop > 0.2) add(mesh(G.cyl6, toon(L.side), [t.x, top - 1.4 - drop / 2, t.z], [R * 0.8, drop, R * 0.8], [0, ry, 0])); }
      return;
    }
    // Falda de tierra: arranca pegada al hexágono y se funde con el suelo
    col.set(L.soil);
    const NA = 30, rings = [[1.0, 0, 0.95, 0.8], [1.18, 0.3, 0.9, 0.95], [1.5, 0.75, 0.55, 1.05], [2.15, 1, 0, 1.1]], base = ap.p.length / 3, ph = rnd() * 6;
    for (let k = 0; k < NA; k++) {
      const a = k / NA * TAU, wob = 0.16 * Math.sin(a * 3 + ph) + 0.1 * Math.sin(a * 5 - ph);
      rings.forEach(([q, mix, al, sh], j) => {
        const r = R * (j < 2 ? hexR(a - ry) * 1.08 * q : q + wob * (j - 1) * 0.6), x = t.x + Math.sin(a) * r, z = t.z + Math.cos(a) * r, gy = Math.max(ground(x, z), 0.02) + 0.035;
        ap.p.push(x, Math.max(gy, (top - 0.13) * (1 - mix) + gy * mix), z); ap.n.push(0, 1, 0);
        ap.c.push(col.r * sh, col.g * sh, col.b * sh, al);
        if (j) { const A = base + k * 4 + j - 1, B = base + ((k + 1) % NA) * 4 + j - 1; ap.i.push(A, A + 1, B, B, A + 1, B + 1); }
      });
    }
    // Detalles pegados al borde, lejos de por donde se anda: briznas, flores, conchas o piedras
    const free = (a) => near[i].every((j) => { const q = TILES[j], d = Math.atan2(q.x - t.x, q.z - t.z) - a; return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) > 0.5; });
    for (let k = 0; k < 13; k++) {
      const a = k / 13 * TAU + rr(-0.2, 0.2), r = R * rr(1.2, 1.62), x = t.x + Math.sin(a) * r, z = t.z + Math.cos(a) * r;
      if (!free(a)) continue;
      const y = ground(x, z), p = rnd();
      if (t.b === 2 || (t.b === 3 && p < 0.35)) add(mesh(G.rock, toon(t.b === 2 ? ['#4a3e50', '#5d4f63', '#3a303f'][k % 3] : '#a9afba'), [x, y + 0.05, z], [rr(0.1, 0.22), rr(0.08, 0.16), rr(0.1, 0.2)], [0, rr(0, 6), 0]));
      else if (t.b === 0) {
        if (p < 0.3) add(mesh(G.bead, toon(['#ffffff', '#ffd0dc', '#ffe7a8'][k % 3]), [x, y + 0.05, z], [0.12, 0.08, 0.12]));
        else if (p < 0.5) for (let e = 0; e < 5; e++) add(mesh(G.box, toon('#ff8a3d', { outline: false }), [x + Math.cos(e * 1.256) * 0.07, y + 0.06, z + Math.sin(e * 1.256) * 0.07], [0.15, 0.05, 0.06], [0, -e * 1.256, 0]));
        else if (1 - islandD(x, z) > 0.2) add(mesh(G.cone4, toon('#8fd468', { outline: false }), [x, y + 0.11, z], [0.05, 0.28, 0.05], [rr(-0.3, 0.3), rr(0, 6), rr(-0.3, 0.3)]));
      } else {
        const g = t.b === 1 ? ['#3f9a45', '#4fb04f'] : ['#63c452', '#7ad35f'];
        for (let e = 0; e < 3; e++) add(mesh(G.cone4, toon(g[e % 2], { outline: false }), [x + rr(-0.12, 0.12), y + 0.12, z + rr(-0.12, 0.12)], [0.05, rr(0.24, 0.42), 0.05], [rr(-0.3, 0.3), rr(0, 6), rr(-0.3, 0.3)]));
        if (t.b === 4 && p < 0.45) add(mesh(G.bead, toon(['#ff6fa3', '#ffd23f', '#ffffff', '#9b5cff'][k % 4], { outline: false }), [x, y + 0.3, z], 0.085));
        else if (t.b === 1 && p < 0.14) { add(mesh(G.cyl6, toon('#fff4e0'), [x, y + 0.08, z], [0.04, 0.18, 0.04])); add(mesh(G.half, toon('#ff4d5e'), [x, y + 0.16, z], [0.13, 0.1, 0.13])); }
      }
    }
  });
  for (const ap of faldas) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(ap.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(ap.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(ap.c, 4)); g.setIndex(ap.i);
    const m = new THREE.MeshToonMaterial({ gradientMap: grad, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    m.userData.outlineParameters = { visible: false };
    const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.renderOrder = 0.5; o.matrixAutoUpdate = false;
    (ap === faldas[1] ? playa : scene).add(o);
  }
  // Placas de color: una sola pieza repetida, con el color de cada tipo
  const pm = new THREE.MeshToonMaterial({ gradientMap: grad, vertexColors: true });
  pm.userData.outlineParameters = { visible: false };
  const im = new THREE.InstancedMesh(PLATE, pm, TILES.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();
  im.receiveShadow = true; im.frustumCulled = false;
  const ang = TILES.map((t) => dirOf(t) + Math.PI / 6);
  const place = (i, dy = 0, on = true) => { const t = TILES[i]; im.setMatrixAt(i, M.compose(P.set(t.x, out.tops[i] + 0.006 + dy, t.z), Q.setFromEuler(E.set(0, ang[i], 0)), on ? S.set(R, 1, R) : S.set(0, 0, 0))); };
  TILES.forEach((t, i) => place(i, 0, t.tide === undefined));
  scene.add(im);
  return { place, color(i, c) { im.setColorAt(i, col.set(c)); im.instanceColor.needsUpdate = true; }, flush() { im.instanceMatrix.needsUpdate = true; } };
}

// ---------- charcos de lava ----------
const LAVA_VS = '#include <fog_pars_vertex>\nvarying vec3 vW; varying float vR; void main(){ vR=uv.x; vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vW=w.xyz; vec4 mvPosition=viewMatrix*w; gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}';
const LAVA_FS = `#include <fog_pars_fragment>
uniform float time; varying vec3 vW; varying float vR;
float n2(vec2 p){ return 0.5+0.25*sin(p.x*2.1+sin(p.y*1.7+time*0.5)*1.4)+0.25*sin(p.y*2.6-time*0.4+sin(p.x*1.9-time*0.3)*1.6); }
void main(){
  vec2 p=vW.xz; float n=n2(p*1.5), m=n2(p.yx*2.7+3.1);
  float heat=0.3+(n*0.62+m*0.38)*0.72+0.05*sin(time*2.+p.x)-smoothstep(0.24,0.17,n)*smoothstep(0.2,0.5,m)*0.35+smoothstep(0.84,0.97,vR)*(0.2+0.1*sin(time*3.+p.x*2.));
  vec3 c=vec3(0.042,0.005,0.004);
  c=mix(c,vec3(0.333,0.014,0.003),smoothstep(0.17,0.21,heat)); c=mix(c,vec3(0.855,0.084,0.004),smoothstep(0.38,0.42,heat));
  c=mix(c,vec3(1.0,0.352,0.012),smoothstep(0.62,0.66,heat)); c=mix(c,vec3(1.0,0.768,0.144),smoothstep(0.84,0.88,heat));
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;
const wobR = (a) => 1 + 0.07 * Math.sin(3 * a + 0.6) + 0.05 * Math.sin(5 * a + 2);
let poolGeo = null;
function lavaGeos() {
  if (poolGeo) return poolGeo;
  const NA = 40, disc = new THREE.BufferGeometry(), dp = [0, 0, 0], du = [0, 0], di = [];
  for (let r = 1; r <= 3; r++) for (let k = 0; k < NA; k++) {
    const a = k / NA * TAU, q = r / 3 * wobR(a); dp.push(Math.sin(a) * q, 0, Math.cos(a) * q); du.push(r / 3, 0);
    const n = (k + 1) % NA, o = 1 + (r - 1) * NA;
    if (r === 1) di.push(0, 1 + k, 1 + n); else di.push(o - NA + k, o + k, o - NA + n, o - NA + n, o + k, o + n);
  }
  disc.setAttribute('position', new THREE.Float32BufferAttribute(dp, 3)); disc.setAttribute('uv', new THREE.Float32BufferAttribute(du, 2)); disc.setIndex(di);
  // Costra de roca alrededor, que baja hasta el suelo
  const rim = new THREE.BufferGeometry(), rp = [], rc = [], ri = [], prof = [[0.93, -0.03, 0.55], [1.0, 0.09, 1], [1.12, 0.05, 1.15], [1.32, -0.28, 0.8], [1.42, -0.75, 0.6]], NB = 26, rnd = rng(9);
  for (let k = 0; k < NB; k++) { const a = k / NB * TAU, j1 = rnd(), j2 = rnd(); prof.forEach(([r, y, s], j) => { const q = (r + (j > 1 ? (j1 - 0.5) * 0.14 : 0)) * wobR(a); rp.push(Math.sin(a) * q, y + (j === 1 || j === 2 ? j2 * 0.1 : 0), Math.cos(a) * q); const w = s * (0.85 + j2 * 0.3); rc.push(0.16 * w, 0.115 * w, 0.145 * w); if (j) { const A = k * 5 + j - 1, B = ((k + 1) % NB) * 5 + j - 1; ri.push(A, A + 1, B, B, A + 1, B + 1); } }); }
  rim.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); rim.setAttribute('color', new THREE.Float32BufferAttribute(rc, 3)); rim.setIndex(ri); rim.computeVertexNormals();
  return (poolGeo = { disc, rim, ball: new THREE.SphereGeometry(1, 8, 6) });
}
// Conjunto de charcos: show(i, k) hace crecer el charco i; list: [{ x, y, z }] con la altura de la casilla.
export class LavaPools {
  constructor(parent, list, time, grad, R = 1.42) {
    const g = lavaGeos(), n = Math.max(1, list.length);
    this.list = list; this.R = R; this.k = list.map(() => 0); this.time = time; this.g = new THREE.Group();
    const lm = new THREE.ShaderMaterial({ vertexShader: LAVA_VS, fragmentShader: LAVA_FS, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), time }, fog: true }), rm = new THREE.MeshToonMaterial({ gradientMap: grad, vertexColors: true, side: THREE.DoubleSide }), bm = new THREE.MeshBasicMaterial({ color: '#ffb02e' });
    for (const m of [lm, rm, bm]) m.userData.outlineParameters = { visible: false };
    this.mats = [lm, rm, bm];
    this.lava = new THREE.InstancedMesh(g.disc, lm, n); this.rim = new THREE.InstancedMesh(g.rim, rm, n); this.bub = new THREE.InstancedMesh(g.ball, bm, n * 3);
    for (const m of [this.lava, this.rim, this.bub]) { m.frustumCulled = false; this.g.add(m); }
    this.rim.receiveShadow = true;
    parent.add(this.g);
    list.forEach((_, i) => this.show(i, 0));
  }
  show(i, k) {
    this.k[i] = k;
    const p = this.list[i], M = new THREE.Matrix4(), Q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), i * 2.4), s = this.R * Math.max(0.0001, k), V = new THREE.Vector3(p.x, p.y + 0.12, p.z);
    this.lava.setMatrixAt(i, M.compose(V, Q, new THREE.Vector3(s, 1, s)));
    this.rim.setMatrixAt(i, M.compose(V, Q, new THREE.Vector3(s, Math.max(0.0001, k), s)));
    this.lava.instanceMatrix.needsUpdate = this.rim.instanceMatrix.needsUpdate = true;
  }
  update(t) {
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3();
    this.list.forEach((p, i) => { for (let b = 0; b < 3; b++) { const u = (t * 0.55 + i * 0.37 + b * 0.33) % 1, c = Math.floor(t * 0.55 + i * 0.37 + b * 0.33), a = (c * 2.4 + b * 2.1 + i) % TAU, r = this.R * (0.25 + ((c * 0.37 + b * 0.29) % 0.5)); this.bub.setMatrixAt(i * 3 + b, M.compose(V.set(p.x + Math.cos(a) * r, p.y + 0.1 + u * 0.12, p.z + Math.sin(a) * r), Q, S.setScalar(Math.max(0.0001, this.k[i] * (u < 0.8 ? u * 0.24 : (1 - u) * 0.5))))); } });
    this.bub.instanceMatrix.needsUpdate = true;
  }
  dispose() { this.g.removeFromParent(); this.lava.dispose(); this.rim.dispose(); this.bub.dispose(); for (const m of this.mats) m.dispose(); }
}

// ---------- marea alta: agua sobre la playa y el muelle, y camino de tablas ----------
const TIDE_VS = '#include <fog_pars_vertex>\nattribute float dep; uniform float time; varying vec3 vW; varying float vD; void main(){ vD=dep; vec4 w=modelMatrix*vec4(position,1.); w.y+=0.045*sin(w.x*0.7+time*1.5)+0.035*sin(w.z*0.9-time*1.1); vW=w.xyz; vec4 mvPosition=viewMatrix*w; gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}';
const TIDE_FS = `#include <fog_pars_fragment>
uniform float time, sink; varying vec3 vW; varying float vD;
void main(){
  float d=vD-sink; if(d<-0.05) discard;
  float s=clamp(d/3.0,0.,1.);
  vec3 col=s<0.35?mix(vec3(0.30,0.82,0.86),vec3(0.13,0.62,0.86),s/0.35):mix(vec3(0.13,0.62,0.86),vec3(0.05,0.40,0.74),(s-0.35)/0.65);
  float wob=0.05*sin(vW.x*0.9+vW.z*0.6+time*1.3)+0.04*sin(vW.z*1.7-vW.x*0.4-time*0.9);
  float foam=1.-smoothstep(0.10,0.17,d+wob);
  vec2 r=abs(fract(vec2(vW.x*0.36+sin(vW.z*0.62+time*0.5)*0.36+sin(vW.x*0.9)*0.12,vW.z*0.36+sin(vW.x*0.55-time*0.4)*0.36+sin(vW.z*0.8)*0.12))-0.5);
  float net=smoothstep(0.455,0.495,max(r.x,r.y))*(0.5+0.5*sin(vW.x*0.31+vW.z*0.22+time*0.6));
  float dash=(1.-smoothstep(0.0,0.03,abs(fract(vW.z*0.13+0.12*sin(vW.x*0.35+time*0.3))-0.5)))*step(0.72,fract(vW.x*0.075+sin(vW.z*0.6)*0.3+time*0.02));
  col=mix(col,vec3(1.),max(foam*0.95,max(net*0.2,dash*0.6)));
  gl_FragColor=vec4(col,mix(0.84,0.96,smoothstep(0.05,0.8,d)));
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;
export function buildTide({ scene, mesh, toon, glow, G, R, out, time, bakeOne, plates }) {
  const g = new THREE.Group(), raft = new THREE.Group(); g.visible = false; scene.add(g);
  const tl = TILES.slice(TIDE.first, TIDE.first + TIDE.n), rnd = rng(31), rr = (a, b) => a + rnd() * (b - a);
  // Lámina de agua: solo donde la marea sube de verdad
  let sheet;
  {
    const beach = TILES.filter((t) => t.b === 0), x0 = Math.min(...beach.map((t) => t.x)) - 20, x1 = Math.max(...beach.map((t) => t.x)) + 20, z0 = Math.min(...beach.map((t) => t.z)) - 18, z1 = Math.max(...beach.map((t) => t.z)) + 20, st = 1.25;
    const nx = Math.ceil((x1 - x0) / st), nz = Math.ceil((z1 - z0) / st), pos = [], dep = [], idx = [], id = new Map(), lv = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) lv.push(tideL(x0 + i * st, z0 + j * st));
    const vert = (i, j) => { const k = j * (nx + 1) + i; if (!id.has(k)) { const x = x0 + i * st, z = z0 + j * st, y = lv[k] - 0.2 * smooth(0.6, 0, lv[k]); id.set(k, pos.length / 3); pos.push(x, y, z); dep.push(y - ground(x, z)); } return id.get(k); };
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const q = j * (nx + 1) + i; if (Math.max(lv[q], lv[q + 1], lv[q + nx + 1], lv[q + nx + 2]) < 0.02) continue; const a = vert(i, j), b = vert(i, j + 1), c = vert(i + 1, j + 1), d = vert(i + 1, j); idx.push(a, b, d, b, c, d); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('dep', new THREE.Float32BufferAttribute(dep, 1)); geo.setIndex(idx);
    const m = new THREE.ShaderMaterial({ vertexShader: TIDE_VS, fragmentShader: TIDE_FS, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), time, sink: { value: 0 } }, transparent: true, fog: true });
    m.userData.outlineParameters = { visible: false };
    sheet = new THREE.Mesh(geo, m); sheet.renderOrder = 2; g.add(sheet);
  }
  // Balsas de tablas, atadas con cuerda, y tablones sueltos entre una y otra
  const woods = ['#b9803f', '#a87038', '#c99250', '#98632f'], box = (p, s, ry, c, rx = 0, rz = 0) => { const m = mesh(G.box, toon(c), p, s, [rx, ry, rz]); m.rotation.order = 'YXZ'; m.rotation.set(rx, ry, rz); raft.add(m); return m; };
  tl.forEach((t, k) => {
    const q = TILES[t.nx[0]], ry = Math.atan2(q.x - t.x, q.z - t.z), top = t.y + 0.2, fx = Math.sin(ry), fz = Math.cos(ry), at = (u, v) => [t.x + fx * u + fz * v, t.z + fz * u - fx * v], broken = t.t === 'U';
    for (let b = 0; b < 5; b++) { const u = (b - 2) * 0.56, w = rr(2.7, 3.15) * (Math.abs(b - 2) === 2 ? 0.86 : 1), [x, z] = at(u, rr(-0.12, 0.12)); box([x, top - 0.09, z], [w, 0.17, 0.51], ry + rr(-0.03, 0.03), woods[(b + k) % 4], 0, broken && b % 2 ? rr(-0.08, 0.08) : 0); }
    for (const v of [-1, 1]) { const [x, z] = at(0, v * 1.02); box([x, top - 0.25, z], [0.24, 0.2, 2.9], ry, '#7a4a24'); const [x2, z2] = at(0, v * 1.17); box([x2, top + 0.01, z2], [0.09, 0.05, 2.75], ry, '#f3e3bd'); }
    if (k % 4 === 1) { const [x, z] = at(rr(-0.4, 0.4), 1.95); raft.add(mesh(G.cyl, toon('#c96a3a'), [x, top - 0.12, z], [0.36, 0.8, 0.36], [Math.PI / 2, 0, ry + 0.4])); for (const e of [-0.24, 0.24]) raft.add(mesh(G.cyl, toon('#5b3a2a'), [x + Math.sin(ry + 0.4) * e * 0.9, top - 0.12, z + Math.cos(ry + 0.4) * e * 0.9], [0.38, 0.08, 0.38], [Math.PI / 2, 0, ry + 0.4])); }
    if (k % 5 === 3) { const [x, z] = at(0.2, -1.95); const c = mesh(new THREE.TorusGeometry(0.42, 0.15, 7, 14), toon('#ffffff'), [x, top - 0.12, z], 1, [-Math.PI / 2, 0, 0]); raft.add(c); for (let e = 0; e < 4; e++) raft.add(mesh(G.box, toon('#ff4d5e'), [x + Math.cos(e * 1.57) * 0.42, top - 0.12, z + Math.sin(e * 1.57) * 0.42], [0.2, 0.33, 0.33], [0, -e * 1.57, 0])); }
    if (k === tl.length - 1) return;
    const mx = (t.x + q.x) / 2, mz = (t.z + q.z) / 2, my = (top + out.tops[q.id] - 0.02) / 2 - 0.12;
    for (const e of [-0.2, 0.2]) box([mx + fx * e, my, mz + fz * e], [1.5, 0.14, 0.34], ry + e * 0.3, woods[(k + 2) % 4]);
    const sh = new THREE.Shape(); sh.moveTo(0, 0.24); sh.lineTo(0.27, -0.05); sh.lineTo(0.27, -0.22); sh.lineTo(0, 0.07); sh.lineTo(-0.27, -0.22); sh.lineTo(-0.27, -0.05); sh.closePath();
    raft.add(mesh(new THREE.ShapeGeometry(sh), toon('#ffffff', { outline: false }), [mx, my + 0.09, mz], 1, [-Math.PI / 2, 0, ry + Math.PI]));
  });
  for (const m of bakeOne(raft)) g.add(m);
  // Remolinos bajo las tablas rotas y aletas de tiburón dando vueltas
  const wcv = document.createElement('canvas'); wcv.width = wcv.height = 256;
  { const x = wcv.getContext('2d'); x.translate(128, 128); const gr = x.createRadialGradient(0, 0, 0, 0, 0, 126); gr.addColorStop(0, 'rgba(8,52,110,.95)'); gr.addColorStop(0.5, 'rgba(18,96,170,.75)'); gr.addColorStop(1, 'rgba(18,120,190,0)'); x.fillStyle = gr; x.beginPath(); x.arc(0, 0, 126, 0, 7); x.fill(); x.lineCap = 'round'; for (let s = 0; s < 4; s++) { x.beginPath(); for (let i = 0; i <= 40; i++) { const a = s * 1.57 + i * 0.13, r = 10 + i * 2.7; if (i) x.lineTo(Math.cos(a) * r, Math.sin(a) * r); else x.moveTo(Math.cos(a) * r, Math.sin(a) * r); } x.lineWidth = 8; x.strokeStyle = 'rgba(255,255,255,.8)'; x.stroke(); } }
  const wt = new THREE.CanvasTexture(wcv); wt.colorSpace = THREE.SRGBColorSpace;
  const wm = new THREE.MeshBasicMaterial({ map: wt, transparent: true, depthWrite: false }); wm.userData.outlineParameters = { visible: false };
  const whirl = tl.filter((t) => t.t === 'U').map((t) => { const m = new THREE.Mesh(new THREE.CircleGeometry(3.1, 28), wm); m.rotation.x = -Math.PI / 2; m.position.set(t.x, t.y + 0.05, t.z); m.renderOrder = 3; g.add(m); return m; });
  const fins = [];
  for (const [n, t] of tl.filter((q) => q.t === 'J').entries()) for (let e = 0; e < 2; e++) {
    const f = new THREE.Group(), fin = new THREE.Shape(); fin.moveTo(-0.42, 0); fin.quadraticCurveTo(-0.1, 0.35, 0.28, 0.95); fin.quadraticCurveTo(0.3, 0.4, 0.42, 0); fin.closePath();
    const fm = new THREE.Mesh(new THREE.ExtrudeGeometry(fin, { depth: 0.1, bevelEnabled: false }), toon('#5d7690')); fm.position.z = -0.05; f.add(fm);
    const w = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.5, 18), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, depthWrite: false })); w.material.userData.outlineParameters = { visible: false }; w.rotation.x = -Math.PI / 2; w.position.y = 0.04; w.scale.set(1.9, 0.8, 1); w.renderOrder = 3; f.add(w);
    g.add(f); fins.push({ f, x: t.x, y: t.y - 0.1, z: t.z, r: 2.5 + e * 0.55, v: (e ? -1 : 1) * (0.75 + n * 0.08), p: e * 2.6 + n });
  }
  const T = { k: 0, on: false, want: 0, bob: (i, t) => Math.sin(t * 1.5 + i * 0.9) * 0.05 * T.k };
  // k: 0 bajamar, 1 marea alta. El agua y las tablas suben juntas.
  T.set = (k) => {
    if (k === T.k && T.on === k > 0) return;
    T.k = k; T.on = k > 0; g.visible = T.on;
    const dy = -1.9 * (1 - k) * (1 - k);
    g.position.y = dy; sheet.material.uniforms.sink.value = -dy;
    for (const t of tl) plates.place(t.id, dy, T.on);
    plates.flush();
    T.dy = dy;
  };
  T.update = (t) => {
    if (!T.on) return;
    whirl.forEach((m, i) => { m.rotation.z = -t * 2.6 - i; });
    for (const q of fins) { const a = t * q.v + q.p; q.f.position.set(q.x + Math.cos(a) * q.r, q.y + Math.sin(t * 2 + q.p) * 0.07, q.z + Math.sin(a) * q.r); q.f.rotation.y = -a - (q.v > 0 ? Math.PI / 2 : -Math.PI / 2); }
  };
  return T;
}

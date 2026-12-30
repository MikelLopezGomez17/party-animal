// Piezas ligeras: las mismas formas con menos puntos y, para lo que queda lejos de la cámara, una versión con pocos lados que a esa distancia se ve igual.
import * as THREE from './vendor/three.module.min.js';

/** Junta los puntos repetidos de una forma (three los repite por el dibujo de cada cara, y las piezas de un solo color no llevan). liso: además une las caras en una curva suave. */
export function suelda(g, liso = false) {
  const P = g.attributes.position, N = g.attributes.normal, I = g.index, n = I ? I.count : P.count, M = new Map(), pos = [], nor = [], ix = [], tri = [], r = (v, k) => Math.round(v * k);
  for (let i = 0; i < n; i++) {
    const a = I ? I.getX(i) : i, x = P.getX(a), y = P.getY(a), z = P.getZ(a), u = N.getX(a), v = N.getY(a), w = N.getZ(a), k = `${r(x, 2e3)},${r(y, 2e3)},${r(z, 2e3)}${liso ? '' : `|${r(u, 40)},${r(v, 40)},${r(w, 40)}`}`; let j = M.get(k);
    if (j === undefined) { j = pos.length / 3; M.set(k, j); pos.push(x, y, z); nor.push(u, v, w); } else if (liso) { nor[j * 3] += u; nor[j * 3 + 1] += v; nor[j * 3 + 2] += w; }
    ix.push(j);
  }
  for (let i = 0; i < ix.length; i += 3) if (ix[i] !== ix[i + 1] && ix[i + 1] !== ix[i + 2] && ix[i] !== ix[i + 2]) tri.push(ix[i], ix[i + 1], ix[i + 2]);
  if (liso) for (let i = 0; i < nor.length; i += 3) { const l = Math.hypot(nor[i], nor[i + 1], nor[i + 2]) || 1; nor[i] /= l; nor[i + 1] /= l; nor[i + 2] /= l; }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); o.setIndex(tri); if (g.userData.keep) o.userData.keep = true; return o;
}
/** Quita la tapa de abajo, que nunca se ve. */
function sinBase(g) { const N = g.attributes.normal, I = g.index.array, t = []; for (let i = 0; i < I.length; i += 3) if (N.getY(I[i]) > -0.9 || N.getY(I[i + 1]) > -0.9) t.push(I[i], I[i + 1], I[i + 2]); g.setIndex(t); return g; }
/** La mitad de las hojas de una copa, algo más grandes. Cada hoja son cuatro puntos seguidos. */
const mitades = new WeakMap();
function mitad(g) {
  if (mitades.has(g)) return mitades.get(g); const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, n = P.count / 4, p = [], m = [], u = [], x = [], c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i < n; i += 2) { const o = p.length / 3; c.set(0, 0, 0); for (let k = 0; k < 4; k++) c.add(v.fromBufferAttribute(P, i * 4 + k)); c.multiplyScalar(0.25); for (let k = 0; k < 4; k++) { const j = i * 4 + k; v.fromBufferAttribute(P, j).sub(c).multiplyScalar(1.32).add(c); p.push(v.x, v.y, v.z); m.push(N.getX(j), N.getY(j), N.getZ(j)); u.push(U.getX(j), U.getY(j)); } x.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(m, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); o.setIndex(x); mitades.set(g, o); return o;
}
/** G: las formas de la isla; hoja: la hoja de palma sencilla. Devuelve la función que dice con qué forma se dibuja de lejos una pieza (o null si es tan pequeña que no se vería). */
export function versionLejos(G, hojaPalma) {
  const E1 = suelda(new THREE.OctahedronGeometry(1.04, 1), true), E0 = suelda(new THREE.IcosahedronGeometry(1.07, 0), true), EO = suelda(new THREE.OctahedronGeometry(1.12, 0), true), RO = suelda(new THREE.OctahedronGeometry(1.12, 0)), T5 = suelda(sinBase(new THREE.CylinderGeometry(0.88, 1.03, 1, 5))), C6 = suelda(sinBase(new THREE.CylinderGeometry(1.02, 1.02, 1, 6))), C12 = suelda(sinBase(new THREE.CylinderGeometry(1, 1, 1, 14))), K5 = suelda(new THREE.ConeGeometry(1.05, 1, 5, 1, true)), K7 = suelda(new THREE.ConeGeometry(1, 1, 7, 1, true)), H6 = suelda(new THREE.SphereGeometry(1.03, 7, 3, 0, Math.PI * 2, 0, Math.PI / 2));
  const bola = (g) => (r) => (r < 0.13 ? null : r < 0.3 ? EO : r < 0.55 ? E0 : r < 1.35 ? E1 : g), palo = (g, h) => (r, a, l) => (a < 0.045 && l < 0.6 ? null : h), cono = (r, a) => (r < 0.3 ? null : a > 0.7 ? K7 : K5), M = new Map();
  M.set(G.ico1, bola(G.ico1)); M.set(G.sph, bola(G.sph)); M.set(G.bead, bola(G.bead)); M.set(G.half, (r) => (r < 0.14 ? null : r < 2 ? H6 : G.half)); M.set(G.rock, (r) => (r < 0.13 ? null : r < 0.45 ? RO : G.rock)); M.set(G.ico, (r) => (r < 0.13 ? null : r < 0.45 ? RO : G.ico));
  for (const k of ['taper']) M.set(G[k], palo(G[k], T5)); for (const k of ['cyl', 'cyl6', 'cyl8']) M.set(G[k], palo(G[k], C6)); M.set(G.cylT, (r, a) => (a > 2.4 ? G.cylT : a > 0.7 ? C12 : C6)); for (const k of ['cone', 'cone7', 'cone4']) M.set(G[k], cono); M.set(G.box, (r) => (r < 0.12 ? null : G.box)); M.set(G.frond, () => hojaPalma);
  // m: la matriz de la pieza; hoja: es una copa de hojas recortadas. r: su medida mayor; a: lo ancha que es; l: lo larga
  return (g, m, hoja) => { if (hoja) return mitad(g); const f = M.get(g); if (!f) return g; const e = m.elements, x = Math.hypot(e[0], e[1], e[2]), y = Math.hypot(e[4], e[5], e[6]), z = Math.hypot(e[8], e[9], e[10]); return f(Math.max(x, y, z), Math.max(x, z), y); };
}
/** Los efectos que nacen a media partida (anillos, destellos, estelas…) usan todos los mismos cinco materiales sencillos: con una pieza escondida de cada uno, su programa está hecho desde la carga y ninguno da un tirón la primera vez. */
export function templa(scene) {
  const g = new THREE.Group(), geo = new THREE.PlaneGeometry(0.01, 0.01), map = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); map.needsUpdate = true;
  for (const o of [{}, { transparent: true }, { transparent: true, side: THREE.DoubleSide }, { transparent: true, map }, { transparent: true, map, side: THREE.DoubleSide }]) g.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial(o)));
  g.visible = g.matrixAutoUpdate = false; for (const m of g.children) m.matrixAutoUpdate = false; g.name = 'templa'; scene.add(g);
}

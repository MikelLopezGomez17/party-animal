// Escena 3D de CoCo Party: animales chibi, dado, cámara y fichas sobre la isla.
import { MANO, CAL, calMano, calBaja, Nitidez } from './calidad.js';
import { templa } from './ligero.js';
import * as THREE from './vendor/three.module.min.js';
import { SIM, traza } from './simbolos.js';
import { RAMPA, LZ, ponHora, neutro, tono, domo, Acabado, SombraSol, sombraDe, sol, TINTA } from './luz.js';
import { Contorno } from './contorno.js';
import { TILES, VOL, SUMMIT, ground, smooth, viewAz, flooded } from './board.js';
import { valor, escudo as conEscudo, tileT, haGanado, pareja, esTorneo } from './rules.js';
import { Vivo, SALE } from './vivo.js';
import { buildIsland, islaPasos } from './island.js';
import { TileFx, burbuja } from './efectos.js';
import { PELO, cabeza, cola, encaja, agujeros } from './animales.js';
import { viste, gorro, gafas, cuello, aura, quieta, manga, destello, ribete, tira, cremallera, TORSO, osc, DESCALZO } from './ropa.js';
import { pedestal, baila, quieto, esBaile, DURA } from './podio.js';
import { dado, tinte, vive, CARA, ruedaDado } from './dados.js';
import { partesPo, soloPodio, conPodio } from './catalogo.js';

// ---------- Catálogo de personajes ----------
export const ANIMALS = [
  { id: 'perro', nm: 'Perro' }, { id: 'gato', nm: 'Gato' }, { id: 'rana', nm: 'Rana' },
  { id: 'pato', nm: 'Pato' }, { id: 'mapache', nm: 'Mapache' }, { id: 'capibara', nm: 'Capibara' }, { id: 'cabra', nm: 'Cabra' },
];
export const COLORS = ['#ff3d7f', '#3f8cff', '#2fcf76', '#ffb020', '#9b5cff', '#18c8c8', '#ff6a3d', '#2b2d42'];
export const HATS = [
  { id: 'no', nm: 'Nada' }, { id: 'gorra', nm: 'Gorra' }, { id: 'gorro', nm: 'Gorro' },
  { id: 'atras', nm: 'Gorra al revés' }, { id: 'fiesta', nm: 'Fiesta' }, { id: 'corona', nm: 'Corona' },
];
export const EYES = [
  { id: 'no', nm: 'Nada' }, { id: 'trapero', nm: 'De trapero' }, { id: 'pixel', nm: 'Pixeladas' }, { id: 'redondas', nm: 'Redondas' },
];
export const NECKS = [{ id: 'no', nm: 'Nada' }, { id: 'cadena', nm: 'Cadena' }, { id: 'pajarita', nm: 'Pajarita' }];

// ---------- Materiales toon ----------
const gradient = RAMPA();
const INK = new THREE.Color('#1d1b3a');
const matCache = new Map();
export function toon(color, opt = {}) {
  const key = color + JSON.stringify(opt);
  if (!opt.fresh && matCache.has(key)) return matCache.get(key);
  const m = new THREE.MeshToonMaterial({ color, gradientMap: gradient, ...(opt.side ? { side: opt.side } : {}), ...(opt.vc ? { vertexColors: true } : {}) });
  if (opt.emissive) m.emissive = new THREE.Color(opt.emissive);
  m.userData.outlineParameters = { thickness: opt.thick ?? 0.0045, color: TINTA, alpha: 1, visible: opt.outline !== false };
  // Los materiales guardados se comparten entre el tablero y los minijuegos: no se liberan al cerrar uno.
  if (!opt.fresh) { m.userData.keep = true; matCache.set(key, m); }
  return m;
}
export function flat(color, opt = {}) {
  const m = new THREE.MeshBasicMaterial({ color, transparent: !!opt.transparent, opacity: opt.opacity ?? 1, depthWrite: opt.depthWrite ?? true });
  m.userData.outlineParameters = { visible: false };
  return m;
}

export const G = {
  sphere: new THREE.SphereGeometry(1, 28, 18),
  half: new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2),
  cone: new THREE.ConeGeometry(1, 1, 24),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 24),
  box: new THREE.BoxGeometry(1, 1, 1),
  torus: new THREE.TorusGeometry(1, 0.12, 10, 32),
};
for (const g of Object.values(G)) g.userData.keep = true;

export function mesh(geo, mat, p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0]) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...p);
  m.scale.set(...(typeof s === 'number' ? [s, s, s] : s));
  m.rotation.set(...r);
  m.castShadow = true;
  return m;
}

// ---------- Fusión de piezas ----------
// Un animal son decenas de piezas pequeñas (una cabra con cadena y gafas pasa de 100) y cada una se dibujaba
// por separado, dos veces por el contorno: era lo que más le costaba a la tablet. fuse() las funde en unas pocas
// mallas: todo lo que cuelga del mismo hueso y solo cambia de color pasa a ser una malla con el color en los vértices.
const sphLow = new THREE.SphereGeometry(1, 14, 10), sphMid = new THREE.SphereGeometry(1, 20, 14);
const halfLow = new THREE.SphereGeometry(1, 16, 7, 0, Math.PI * 2, 0, Math.PI / 2), torusLow = new THREE.TorusGeometry(1, 0.12, 7, 20);
const cylLow = new THREE.CylinderGeometry(1, 1, 1, 14), coneLow = new THREE.ConeGeometry(1, 1, 14);
for (const g of [sphLow, sphMid, halfLow, torusLow, cylLow, coneLow]) g.userData.keep = true;
// Las piezas pequeñas usan una versión con menos triángulos (no se nota y son la mayoría).
let lodK = 1;   // menos de 1: todo el animal con menos detalle (para verlo pequeño, como en la carrera de karts)
const sphTiny = new THREE.SphereGeometry(1, 8, 6), halfTiny = new THREE.SphereGeometry(1, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), torusTiny = new THREE.TorusGeometry(1, 0.12, 5, 12);
const cylTiny = new THREE.CylinderGeometry(1, 1, 1, 8), coneTiny = new THREE.ConeGeometry(1, 1, 8);
for (const g of [sphTiny, halfTiny, torusTiny, cylTiny, coneTiny]) g.userData.keep = true;
function lodGeo(geo, size) {
  if (lodK < 1) {
    const e = size * lodK;
    if (geo === G.sphere) return e < 0.05 ? sphTiny : e < 0.14 ? sphLow : sphMid;
    if (geo === G.half) return e < 0.08 ? halfTiny : halfLow;
    if (geo === G.torus) return e < 0.1 ? torusTiny : torusLow;
    if (geo === G.cyl) return e < 0.05 ? cylTiny : cylLow;
    if (geo === G.cone) return e < 0.05 ? coneTiny : coneLow;
    return geo;
  }
  if (geo === G.sphere) return size < 0.14 ? sphLow : size < 0.34 ? sphMid : geo;
  if (geo === G.half) return size < 0.3 ? halfLow : geo;
  if (geo === G.torus) return size < 0.4 ? torusLow : geo;
  if (geo === G.cyl) return size < 0.16 ? cylLow : geo;
  if (geo === G.cone) return size < 0.16 ? coneLow : geo;
  return geo;
}
const flatVC = new Map();
// Material común (con el color en los vértices) para todas las piezas del mismo tipo, o null si la pieza no se puede fundir.
function vcMaterial(m) {
  if (!m || Array.isArray(m) || m.map || m.alphaMap || m.vertexColors || m.wireframe) return null;
  const op = m.userData.outlineParameters || {};
  if (m.isMeshToonMaterial) {
    if (m.transparent || (m.emissive && m.emissive.getHex())) return null;
    const o = { vc: true };
    if (m.side !== THREE.FrontSide) o.side = m.side;
    if (op.visible === false) o.outline = false;
    if (op.thickness !== undefined && op.thickness !== 0.0045) o.thick = op.thickness;
    return toon('#ffffff', o);
  }
  if (m.isMeshBasicMaterial && op.visible === false) {
    const k = [m.side, m.transparent ? m.opacity : 1, m.depthWrite ? 1 : 0].join('|');
    let f = flatVC.get(k);
    if (!f) {
      f = new THREE.MeshBasicMaterial({ color: '#ffffff', vertexColors: true, side: m.side, transparent: m.transparent, opacity: m.transparent ? m.opacity : 1, depthWrite: m.depthWrite });
      f.userData = { keep: true, outlineParameters: { visible: false } };
      flatVC.set(k, f);
    }
    return f;
  }
  return null;
}
const _m4 = new THREE.Matrix4(), _inv = new THREE.Matrix4(), _n3 = new THREE.Matrix3(), _v = new THREE.Vector3();
// Funde las mallas que cuelgan de `bone` (sin entrar en los grupos de `stop`, que se mueven aparte).
export function fuse(bone, stop = []) {
  bone.updateWorldMatrix(true, true);
  _inv.copy(bone.matrixWorld).invert();
  const groups = new Map(), gone = [];
  const walk = (o) => {
    for (const c of o.children) {
      if (stop.includes(c)) continue;
      const g = c.geometry;
      if (c.isMesh && !c.isInstancedMesh && !c.isSkinnedMesh && c.visible && !c.children.length && g && g.attributes.position && g.attributes.normal
        && !Object.keys(c.userData).length && !c.name && !c.renderOrder) {
        const vm = vcMaterial(c.material), mat = vm || c.material;
        if (!Array.isArray(mat)) {
          const key = mat.uuid;
          let b = groups.get(key);
          if (!b) groups.set(key, (b = { mat, vc: !!vm, list: [], cast: false, recv: false }));
          b.list.push(c); b.cast = b.cast || c.castShadow; b.recv = b.recv || c.receiveShadow;
          gone.push(c);
          continue;
        }
      }
      walk(c);
    }
  };
  walk(bone);
  for (const b of groups.values()) {
    if (b.list.length === 1 && !b.vc && b.list[0].parent === bone) { gone.splice(gone.indexOf(b.list[0]), 1); continue; }   // ya es una sola pieza
    const parts = b.list.map((c) => {
      _m4.multiplyMatrices(_inv, c.matrixWorld);
      const e = _m4.elements;
      const size = Math.max(Math.hypot(e[0], e[1], e[2]), Math.hypot(e[4], e[5], e[6]), Math.hypot(e[8], e[9], e[10]));
      return { c, g: lodGeo(c.geometry, size), m: _m4.clone() };
    });
    let nv = 0, ni = 0;
    for (const p of parts) { nv += p.g.attributes.position.count; ni += p.g.index ? p.g.index.count : p.g.attributes.position.count; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = b.vc ? new Float32Array(nv * 3) : null;
    const idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let vo = 0, io = 0;
    for (const p of parts) {
      const P = p.g.attributes.position, N = p.g.attributes.normal, I = p.g.index, k = p.c.material.color;
      _n3.getNormalMatrix(p.m);
      const flip = p.m.determinant() < 0;
      for (let i = 0; i < P.count; i++) {
        const o = (vo + i) * 3;
        _v.fromBufferAttribute(P, i).applyMatrix4(p.m); pos[o] = _v.x; pos[o + 1] = _v.y; pos[o + 2] = _v.z;
        _v.fromBufferAttribute(N, i).applyMatrix3(_n3).normalize(); nor[o] = _v.x; nor[o + 1] = _v.y; nor[o + 2] = _v.z;
        if (col) { col[o] = k.r; col[o + 1] = k.g; col[o + 2] = k.b; }
      }
      const n = I ? I.count : P.count;
      for (let i = 0; i < n; i += 3) {
        const a = (I ? I.getX(i) : i) + vo, b2 = (I ? I.getX(i + 1) : i + 1) + vo, c2 = (I ? I.getX(i + 2) : i + 2) + vo;
        idx[io++] = a; idx[io++] = flip ? c2 : b2; idx[io++] = flip ? b2 : c2;
      }
      vo += P.count;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    if (col) geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    const mm = new THREE.Mesh(geo, b.mat);
    mm.castShadow = b.cast; mm.receiveShadow = b.recv;
    bone.add(mm);
  }
  for (const c of gone) {
    let p = c.parent;
    c.removeFromParent();
    // Los grupos que se quedan vacíos sobran
    while (p && p !== bone && !p.children.length && !p.isMesh) { const q = p.parent; p.removeFromParent(); p = q; }
  }
  return bone;
}
// Suelta de la memoria gráfica las mallas propias de un objeto que ya no se usa (las piezas compartidas se quedan).
export function freeObject(root) {
  root.traverse((o) => {
    const g = o.geometry;
    if (g && !o.isSprite && !g.userData.keep) g.dispose();
    for (const m of [].concat(o.material || [])) {
      if (!m || m.userData.keep) continue;
      for (const k of ['map', 'alphaMap', 'emissiveMap']) if (m[k] && !m[k].userData.keep) m[k].dispose();
      m.dispose();
    }
  });
}

// ---------- Animales ----------
/** Todo lo que cambia el dibujo de un animal, en una clave. */
export const aspecto = (p) => [p.an, p.co, p.cl, p.h, p.e, p.n, p.ro, p.au].map((x) => (x && x !== 'no' ? x : '')).join('|');
const FUR = PELO;
function hat(kind, a) {
  const t = gorro(kind, a); if (t) return t;
  const g = new THREE.Group();
  const y = a.top;
  if (kind === 'gorra') {
    const navy = toon('#1f2a5a');
    g.add(mesh(G.half, navy, [0, y - 0.14, -0.02], [0.47, 0.34, 0.47]));
    g.add(mesh(G.cyl, navy, [0, y - 0.13, 0.36], [0.3, 0.035, 0.26]));
    g.add(mesh(G.sphere, toon('#ffffff'), [0, y + 0.2, -0.02], 0.045));
    g.add(mesh(G.box, toon('#ffffff'), [0, y + 0.02, 0.38], [0.14, 0.12, 0.02], [-0.35, 0, 0]));
  } else if (kind === 'atras') {
    // Gorra hacia atrás, turquesa y con una huella delante: la del coco del logo
    const tq = toon('#14b8ae'), tqD = toon('#0c8a86'), hu = toon('#fff6dc', { outline: false });
    g.add(mesh(G.half, tq, [0, y - 0.15, 0.0], [0.46, 0.33, 0.46]));
    g.add(mesh(G.cyl, tq, [0, y - 0.06, -0.42], [0.29, 0.035, 0.27], [-0.45, 0, 0]));
    g.add(mesh(G.sphere, toon('#ffd23f'), [0, y + 0.18, 0], 0.045));
    g.add(mesh(new THREE.TorusGeometry(0.455, 0.028, 8, 30), tqD, [0, y - 0.135, 0], [1, 1, 1], [Math.PI / 2, 0, 0]));
    for (const [px, py, r, r2] of [[0, 0, 0.082, 0.064], [-0.098, 0.066, 0.03, 0.041], [-0.038, 0.112, 0.032, 0.044], [0.038, 0.112, 0.032, 0.044], [0.098, 0.066, 0.03, 0.041]]) {
      const u = (py + 0.075) / 0.33, k = Math.sqrt(Math.max(0, 1 - u * u)), z = 0.46 * Math.sqrt(Math.max(0, k * k - (px / 0.46) ** 2));   // pegada a la curva de la gorra
      g.add(mesh(G.sphere, hu, [px, y - 0.15 + py + 0.075, z + 0.004], [r, r2, 0.022], [-Math.asin(Math.min(0.95, u)) * 0.8, Math.atan2(px, z), 0]));
    }
  } else if (kind === 'gorro') {
    const red = toon('#e63946');
    g.add(mesh(G.half, red, [0, y - 0.16, 0], [0.5, 0.44, 0.5]));
    g.add(mesh(G.cyl, toon('#c22f3b'), [0, y - 0.14, 0], [0.52, 0.12, 0.52]));
    g.add(mesh(G.sphere, toon('#ffffff'), [0, y + 0.3, 0], 0.11));
  } else if (kind === 'fiesta') {
    const cone = mesh(G.cone, toon('#ff3dbb'), [0.05, y + 0.18, 0], [0.2, 0.5, 0.2], [0, 0, -0.2]);
    g.add(cone);
    g.add(mesh(G.sphere, toon('#ffe14d'), [0.15, y + 0.45, 0], 0.07));
  } else if (kind === 'corona') {
    const gold = toon('#ffd23f');
    g.add(mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.16, 24, 1, true), toon('#ffd23f', { side: THREE.DoubleSide }), [0, y + 0.02, 0]));
    for (let i = 0; i < 5; i++) {
      const t = (i / 5) * Math.PI * 2;
      g.add(mesh(G.cone, gold, [Math.sin(t) * 0.28, y + 0.17, Math.cos(t) * 0.28], [0.06, 0.16, 0.06]));
    }
    g.add(mesh(G.sphere, toon('#ff3d7f'), [0, y + 0.04, 0.3], 0.045));
  }
  return g;
}

function glasses(kind, a) {
  const t = gafas(kind, a); if (t) return t;
  const g = new THREE.Group();
  const { eyeY: y, eyeZ: z, eyeX: x } = a;
  if (kind === 'pixel') {
    const black = toon('#101014', { outline: false });
    const px = 0.072;
    const zz = z + 0.06;
    g.add(mesh(G.box, black, [0, y + px, zz], [px * 11, px, px * 0.6]));
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) g.add(mesh(G.box, black, [s * x + (i - 1.5) * px, y, zz], [px, px, px * 0.6]));
      for (let i = 0; i < 3; i++) g.add(mesh(G.box, black, [s * x + (i - 1) * px - s * 0.0, y - px, zz], [px, px, px * 0.6]));
      g.add(mesh(G.box, flat('#ffffff'), [s * x - 0.5 * px, y, zz + 0.01], [px * 0.9, px * 0.9, px * 0.3]));
    }
    tira(g, a, toon('#101014', { side: THREE.DoubleSide }), px * 5.4, zz, px, 1.8, px);
  } else if (kind === 'redondas') {
    const m = toon('#2b2b33', { outline: false });
    for (const s of [-1, 1]) g.add(mesh(G.torus, m, [s * x, y, z + 0.04], [0.12, 0.12, 0.2]));
    g.add(mesh(G.box, m, [0, y + 0.02, z + 0.05], [x * 2 - 0.24, 0.025, 0.025])); tira(g, a, toon('#2b2b33', { side: THREE.DoubleSide }), x + 0.115, z + 0.04, 0.03);
  }
  return g;
}

// La cabeza con su gorro y sus gafas, colgada de g
function ponCabeza(g, an, p) {
  const id = p.h && p.h !== 'no' ? p.h : '', { h, a } = cabeza(an, id);
  g.add(h);
  if (id) encaja(g, hat(id, a), id, a);
  if (p.e && p.e !== 'no') g.add(glasses(p.e, a));
  return g;
}
// Solo la cabeza con sus accesorios (para el logo y el relieve de la moneda).
export const buildHeadGear = (p) => ponCabeza(new THREE.Group(), FUR[p.an] ? p.an : 'perro', p);

// Construye un animal chibi completo con su ropa. Mide unas 2 unidades de alto.
// detail < 1: versión ligera, para cuando el animal se va a ver pequeño (los karts). El resto del juego usa la normal.
export function buildAnimal(p, detail = 1) {
  lodK = detail;
  try { const a = buildAnimalFull(p); a.traverse((o) => { if (o.isMesh) o.layers.enable(4); }); return a; } finally { lodK = 1; }   // (capa 4: dan sombra en los minijuegos, luz.js)
}
function buildAnimalFull(p) {
  const an = FUR[p.an] ? p.an : 'perro';
  const c = FUR[an];
  const root = new THREE.Group();
  const rig = new THREE.Group();
  root.add(rig);
  const fur = toon(c.fur), jacket = toon(p.cl || p.co || '#ff3d7f');   // la ropa, del color que eligió en su perfil
  // Pies
  const footM = c.pata ? toon(c.pata) : c.mano ? toon(c.mano) : fur, piel = c.mano && !c.brazo ? toon(c.mano) : fur;
  if (!DESCALZO.includes(p.ro)) for (const s of [-1, 1]) rig.add(mesh(G.sphere, footM, [s * 0.2, 0.09, 0.08], [0.16, 0.1, 0.22]));
  // Brazos: el hombro queda dentro del cuerpo. La mano va aquí; la manga la pone la ropa
  const arms = [];
  for (const s of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(s * 0.375, 0.83, 0.01);
    arm.add(mesh(G.sphere, c.mano ? toon(c.mano) : fur, [0, -0.38, 0], 0.112));
    arm.rotation.z = s * 0.5;
    rig.add(arm);
    arms.push(arm);
  }
  const tela = new THREE.Group(), cl = p.cl || p.co || '#ff3d7f';
  if (!viste(p.ro, tela, arms, cl, piel, an, p.n)) {
    // La sudadera de siempre, del color del jugador
    tela.add(mesh(G.sphere, jacket, [0, 0.58, 0], [0.48, 0.52, 0.44]));
    cremallera(tela, TORSO(), 0.16, 0.93, osc(cl, 0.3), '#ffffff');
    tela.add(mesh(G.torus, jacket, [0, 0.95, -0.12], [0.3, 0.3, 0.6], [Math.PI / 2 - 0.25, 0, 0]));
    for (const arm of arms) manga(arm, jacket);
  }
  // Cola y alas, cada una con su agujero en la ropa
  const { sale, alas } = cola(an, rig);
  if (sale.length) agujeros(rig, sale, tela, ribete(p.ro, cl), an + '|ropa|' + p.ro);
  rig.add(tela);
  if (an === 'cabraoro') destello(rig, [[-0.6, 1.9, 0.3, 0.12], [0.62, 1.2, 0.36, 0.1], [-0.52, 0.45, 0.38, 0.085]]);
  // Cabeza
  const headG = new THREE.Group();
  headG.position.set(0, 1.42, 0);
  ponCabeza(headG, an, p);
  rig.add(headG);
  if (p.n && p.n !== 'no') { const k = cuello(p.n, tela, p.ro, lodK < 1); if (k) rig.add(k); }
  // Se funde por huesos: cuerpo, cabeza y cada brazo siguen moviéndose por separado
  for (const arm of arms) fuse(arm);
  fuse(headG);
  for (const a of alas) fuse(a);
  fuse(rig, [headG, ...arms, ...alas]);
  const au = p.au && p.au !== 'no' && aura(p.au); if (au) rig.add(au);
  root.userData = { rig, head: headG, arms, alas, phase: Math.random() * 10 };
  return root;
}

// Animación de reposo y de salto común a tablero y vista previa.
// hop: 0..1 fase del salto; lift: altura del salto; mood: 1 celebra, -1 triste, 2 brazos arriba (golpea el dado).
export function animateAnimal(a, t, hop = 0, mood = 0, lift = 0.9) {
  const u = a.userData;
  const b = Math.sin(t * 3 + u.phase);
  u.rig.position.y = Math.abs(Math.sin(hop * Math.PI)) * lift;
  const sq = hop > 0 ? 1 + Math.sin(hop * Math.PI) * 0.12 : 1 + b * 0.025;
  u.rig.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
  u.head.rotation.z = Math.sin(t * 1.7 + u.phase) * 0.06 + (mood < 0 ? Math.sin(t * 9) * 0.05 : 0);
  u.head.rotation.x = mood < 0 ? 0.25 : mood === 2 ? -0.35 : 0;
  const wave = mood === 2 ? 2.4 : mood > 0 ? Math.sin(t * 12) * 0.6 + 1.6 : 0;
  u.arms[0].rotation.z = -0.5 - (mood > 0 ? wave : b * 0.08);
  u.arms[1].rotation.z = 0.5 + (mood > 0 ? wave : b * 0.08);
  for (const al of u.alas || []) al.rotation.y = al.userData.s * (0.42 + (hop > 0 || mood > 0 ? Math.sin(t * 15) * 0.42 : Math.sin(t * 2.4 + u.phase) * 0.13));   // el dragón aletea
}

// ---------- Textos, moneda y dado ----------
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const FONT = '"Lilita One", "Arial Rounded MT Bold", "Trebuchet MS", sans-serif';

function drawCoin(ctx, x, y, r) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = '#ffc21f'; ctx.fill();
  ctx.lineWidth = r * 0.22; ctx.strokeStyle = '#1d1b3a'; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, r * 0.66, 0, 7); ctx.lineWidth = r * 0.14; ctx.strokeStyle = '#e39a12'; ctx.stroke();
  ctx.beginPath(); ctx.arc(x - r * 0.25, y - r * 0.3, r * 0.16, 0, 7); ctx.fillStyle = '#fff3b0'; ctx.fill();
}

export function textSprite(txt, color = '#ffffff', size = 1, coin = false) {
  const tex = canvasTex(512, 160, (ctx, w, h) => {
    ctx.font = `110px ${FONT}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    if (txt === '↑') {   // una flecha hacia arriba y una moneda: cobran más
      ctx.beginPath(); for (const [x, y] of [[190, 22], [246, 82], [214, 82], [214, 138], [166, 138], [166, 82], [134, 82]]) ctx.lineTo(x, y);
      ctx.closePath(); ctx.lineWidth = 20; ctx.strokeStyle = '#1d1b3a'; ctx.stroke(); ctx.fillStyle = color; ctx.fill();
      return drawCoin(ctx, 322, h / 2, 50);
    }
    // Los nombres largos se encogen hasta caber (antes salían cortados por los lados)
    let tw = ctx.measureText(txt).width; const room = w - 34 - (coin ? 130 : 0);
    if (tw > room) { ctx.font = `${Math.max(40, Math.floor(110 * room / tw))}px ${FONT}`; tw = ctx.measureText(txt).width; }
    const cx = coin ? w / 2 - 62 : w / 2;
    ctx.lineWidth = 22; ctx.strokeStyle = '#1d1b3a'; ctx.strokeText(txt, cx, h / 2 + 4);
    ctx.fillStyle = color; ctx.fillText(txt, cx, h / 2 + 4);
    if (coin === 'pt') { ctx.beginPath(); for (const [x, y] of CINCO(54, 0.5)) ctx.lineTo(cx + tw / 2 + 66 + x, h / 2 + 4 + y); ctx.closePath(); ctx.lineWidth = 18; ctx.stroke(); ctx.fillStyle = '#ffd23f'; ctx.fill(); }
    else if (coin && coin[0] === 'f') traza(ctx, +coin[1], cx + tw / 2 + 66, h / 2 + 2, 50, color, 0.2);
    else if (coin) drawCoin(ctx, cx + tw / 2 + 66, h / 2, 50);
  });
  const m = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const s = new THREE.Sprite(m);
  s.scale.set(3.2 * size, 1 * size, 1);
  s.renderOrder = 10;
  return s;
}

// Insignia redonda con las casillas que quedan (se redibuja solo si cambia).
const ZIP_HANG = 2.45;
const SEPARA = 1.56;   // de dado a dado: girando no se tocan ni las esquinas
// Colores de las opciones en los cruces (mismos en el tablero y en los botones).
export const ROUTE_COL = ['#36c9ff', '#ffb020', '#ff5fa2'];
// Orden final: el ganador primero y luego por monedas.
export function finalOrder(st) { return [...st.pl].sort((a, b) => (b.id === st.win) - (a.id === st.win) || haGanado(st, b.id) - haGanado(st, a.id) || valor(st, b) - valor(st, a)); }
const PODIUM = [[0, 2.2, 0], [-2.45, 1.6, 0.25], [2.45, 1.15, 0.25], [4.85, 0.62, 0.7]];
// Por equipos, la pareja que gana arriba, en el centro, y la otra a los lados
const PODEQ = [[0, 2.2, 0], [2.3, 2.2, 0], [-2.35, 1.15, 0.25], [4.65, 1.15, 0.25]], sitios = (st) => (st?.eq ? PODEQ : PODIUM);
const emojiCache = new Map();
// Podio final: una tarima con arco de globos, focos y corona. Encima va el podio de cada uno, a la altura de su puesto (ponPodios)
function buildPodium() {
  const g = new THREE.Group(), hex = new THREE.CylinderGeometry(1, 1, 1, 6), gold = toon('#ffd23f'), u = g.userData;
  g.add(mesh(hex, toon('#ff3d7f'), [1.1, -0.12, 0.35], [6.3, 0.5, 3.1], [0, Math.PI / 6, 0]), mesh(hex, toon('#ffe9f1'), [1.1, 0.14, 0.35], [6, 0.08, 2.85], [0, Math.PI / 6, 0]), mesh(hex, gold, [1.1, 0.06, 0.35], [6.38, 0.1, 3.16], [0, Math.PI / 6, 0]));
  // Arco de globos con estrellas
  const bc = ['#ff3d7f', '#ffd23f', '#36c9ff', '#2fcf76', '#b06bff', '#ffffff'];
  for (let k = 0; k <= 26; k++) { const a = Math.PI * (k / 26), x = Math.cos(a) * 4.7, y = Math.sin(a) * 5.7; for (const e of [0, 1]) g.add(mesh(G.sphere, toon(bc[(k + e * 3) % 6]), [x + (e ? 0.22 : -0.1) * Math.cos(a * 3), y + (e ? 0.16 : -0.1), -2 + (e ? 0.36 : 0) + 0.1 * Math.sin(k * 5)], 0.4 - e * 0.1 + 0.05 * Math.sin(k * 7))); }
  const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, r = i % 2 ? 0.45 : 1; st[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } st.closePath();
  const sg = new THREE.ExtrudeGeometry(st, { depth: 0.3, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 1 }); sg.translate(0, 0, -0.15);
  u.stars = [[0, 6.05, 0.75], [-3.6, 4.5, 0.42], [3.6, 4.5, 0.42]].map(([x, y, s]) => { const q = mesh(sg, gold, [x, y, -1.5], s); g.add(q); return q; });
  // Focos que barren y bombillas en la tarima
  u.beams = [-1, 1].map((s) => { const b = new THREE.Group(), c = new THREE.CylinderGeometry(1.5, 0.12, 9, 18, 1, true); c.translate(0, 4.5, 0); const bm = new THREE.Mesh(c, flat('#fff3b0', { transparent: true, opacity: 0.42, depthWrite: false })); bm.material.alphaMap = canvasTex(4, 128, (q, w, hh) => { const gr = q.createLinearGradient(0, 0, 0, hh); gr.addColorStop(0, '#000'); gr.addColorStop(0.35, '#444'); gr.addColorStop(1, '#fff'); q.fillStyle = gr; q.fillRect(0, 0, w, hh); }); bm.material.side = THREE.DoubleSide; b.add(bm); b.position.set(s * 4.3, 0.5, -1.2); g.add(b); g.add(mesh(G.cyl, toon('#3d3a5c'), [s * 4.3, 0.36, -1.2], [0.3, 0.42, 0.3])); return b; });
  u.bulbs = Array.from({ length: 13 }, (_, k) => { const x = -3.9 + k * 0.7, q = mesh(G.sphere, flat(k % 2 ? '#fff3b0' : '#ffd23f'), [x, 0.02, 3.02 - Math.max(0, Math.abs(x - 0.3) - 2.5) * 1.0], 0.13); q.castShadow = false; g.add(q); return q; });
  // Montones de monedas y corona
  for (const [x, z, n] of [[-3.7, 1.3, 7], [-3.1, 1.95, 5], [0.05, 2.1, 6], [-3.95, 0.4, 4]]) for (let k = 0; k < n; k++) { const c = coinMesh(0.27); c.position.set(x + (k % 2) * 0.05, 0.24 + k * 0.115, z + (k % 3) * 0.03); c.rotation.set(Math.PI / 2, 0, k); g.add(c); }
  const cr = new THREE.Group(); cr.add(mesh(G.cyl, gold, [0, 0, 0], [0.42, 0.24, 0.42])); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; cr.add(mesh(G.cone, gold, [Math.sin(a) * 0.34, 0.28, Math.cos(a) * 0.34], [0.14, 0.42, 0.14]), mesh(G.sphere, toon(k % 2 ? '#ff3d7f' : '#36c9ff'), [Math.sin(a) * 0.34, 0.52, Math.cos(a) * 0.34], 0.075)); }
  g.add(cr); u.crown = cr; u.next = 1.2;
  return g;
}
// Escudo con el puesto, para la parte de delante de cada podio
const escudos = new Map();
function escudo(i) {
  if (!escudos.has(i)) { const c = ['#ffc21f', '#b9c2d6', '#dd8f4c', '#8fb3ff'][i], t = canvasTex(192, 192, (q) => { q.lineJoin = 'round'; q.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; q[k ? 'lineTo' : 'moveTo'](96 + Math.sin(a) * 82, 96 - Math.cos(a) * 82); } q.closePath(); q.fillStyle = c; q.fill(); q.lineWidth = 12; q.strokeStyle = '#1d1b3a'; q.stroke(); q.font = `112px ${FONT}`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineWidth = 16; q.strokeText(String(i + 1), 96, 104); q.fillStyle = '#ffffff'; q.fillText(String(i + 1), 96, 104); }); t.userData.keep = true; escudos.set(i, t); }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, map: escudos.get(i) }));
  m.material.userData.outlineParameters = { visible: false };
  return m;
}
function emojiTex(e) {
  if (!emojiCache.has(e)) {
    emojiCache.set(e, canvasTex(160, 160, (ctx, w, h) => {
      ctx.font = '118px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(e, w / 2, h / 2 + 8);
    }));
  }
  return emojiCache.get(e);
}
// Bocadillo con una frase corta (chat rápido del móvil)
function bubbleTex(txt) {
  const key = 'b:' + txt;
  if (!emojiCache.has(key)) {
    emojiCache.set(key, canvasTex(512, 160, (ctx, w, h) => {
      ctx.font = `64px ${FONT}`;
      const tw = Math.min(w - 40, ctx.measureText(txt).width + 60);
      const x0 = (w - tw) / 2;
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#1d1b3a'; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.roundRect(x0, 14, tw, 104, 34); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(w / 2 - 18, 114); ctx.lineTo(w / 2, 148); ctx.lineTo(w / 2 + 18, 114); ctx.fill(); ctx.stroke();
      ctx.fillRect(w / 2 - 14, 108, 28, 10);
      ctx.fillStyle = '#1d1b3a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(txt, w / 2, 68, tw - 40);
    }));
  }
  return emojiCache.get(key);
}
// Flecha hacia abajo (sprite) para marcar el primer paso de cada camino en un cruce
const arrowTexCache = new Map();
function arrowTex(col, fo = -1) {   // fo: con los símbolos puestos, la forma de ese camino
  if (!SIM.on) fo = -1; const cual = col + fo;
  if (arrowTexCache.has(cual)) return arrowTexCache.get(cual);
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 160;
  const c = cv.getContext('2d');
  c.beginPath();
  c.moveTo(40, 12); c.lineTo(88, 12); c.lineTo(88, 72); c.lineTo(116, 72); c.lineTo(64, 146); c.lineTo(12, 72); c.lineTo(40, 72); c.closePath();
  c.lineJoin = 'round'; c.lineWidth = 18; c.strokeStyle = '#1d1b3a'; c.stroke();
  c.fillStyle = col; c.fill();
  c.lineWidth = 5; c.strokeStyle = '#ffffff'; c.stroke();
  if (fo >= 0) traza(c, fo, 64, 68, 27);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  arrowTexCache.set(cual, tex);
  return tex;
}

function stepBadge() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 192;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  s.renderOrder = 11; s.visible = false;
  const o = { s, key: '', pop: 0 };
  o.set = (n, col) => {
    const key = n + col;
    if (key === o.key) return;
    o.key = key; o.pop = 0;
    const c = cv.getContext('2d'), w = 192;
    c.clearRect(0, 0, w, w);
    c.beginPath(); c.arc(w / 2, w / 2, 80, 0, 7); c.fillStyle = '#1d1b3a'; c.fill();
    c.beginPath(); c.arc(w / 2, w / 2, 68, 0, 7); c.fillStyle = col; c.fill();
    c.lineWidth = 8; c.strokeStyle = '#ffffff'; c.stroke();
    c.font = `${n > 9 ? 84 : 100}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.lineWidth = 16; c.strokeStyle = '#1d1b3a'; c.strokeText(String(n), w / 2, w / 2 + 6);
    c.fillStyle = '#ffffff'; c.fillText(String(n), w / 2, w / 2 + 6);
    tex.needsUpdate = true;
  };
  return o;
}

// Estrella: los puntos de los torneos
const CINCO = (r, k = 0.48) => Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * k : r; return [Math.cos(a) * q, Math.sin(a) * q]; });
let ESTR = null;
export function starMesh(s = 0.22) {
  if (!ESTR) { const f = new THREE.Shape(CINCO(1.25, 0.52).map(([x, y]) => new THREE.Vector2(x, -y))); ESTR = new THREE.ExtrudeGeometry(f, { depth: 0.36, bevelEnabled: false }); ESTR.translate(0, 0, -0.18); }
  const g = new THREE.Group(); g.add(mesh(ESTR, toon('#ffd23f'), [0, 0, 0], [s, s, s])); return g;
}
export function coinMesh(s = 0.22) {
  const g = new THREE.Group();
  g.add(mesh(G.cyl, toon('#ffc21f'), [0, 0, 0], [s, s * 0.22, s], [Math.PI / 2, 0, 0]));
  g.add(mesh(G.cyl, toon('#ffe58a', { outline: false }), [0, 0, 0], [s * 0.62, s * 0.24, s * 0.62], [Math.PI / 2, 0, 0]));
  return g;
}
function buildChest() {
  const g = new THREE.Group(), wood = toon('#9c5a2c'), gold = toon('#ffd23f');
  g.add(mesh(G.box, wood, [0, 0.36, 0], [1.3, 0.72, 0.9]));
  const lid = new THREE.Group();
  lid.position.set(0, 0.72, -0.45);
  lid.add(mesh(G.cyl, toon('#b46a34'), [0, 0, 0.45], [0.45, 1.3, 0.45], [0, 0, Math.PI / 2]));
  lid.rotation.x = -0.9;
  g.add(lid);
  for (const sx of [-0.5, 0.5]) g.add(mesh(G.box, gold, [sx, 0.36, 0], [0.12, 0.76, 0.94]));
  g.add(mesh(G.box, gold, [0, 0.5, 0.46], [0.22, 0.26, 0.06]));
  for (let k = 0; k < 6; k++) { const c = coinMesh(0.2); c.position.set(-0.4 + k * 0.16, 0.8 + (k % 2) * 0.1, 0.05 * (k % 3)); c.rotation.set(1.2, k, 0); g.add(c); }
  g.userData.lid = lid;
  return g;
}
function buildTrap(color) {
  const g = new THREE.Group(), iron = toon('#5a5f70');
  g.add(mesh(G.torus, iron, [0, 0.06, 0], [0.5, 0.5, 0.9], [Math.PI / 2, 0, 0]));
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; g.add(mesh(G.cone, toon('#d7dbe6'), [Math.cos(a) * 0.5, 0.2, Math.sin(a) * 0.5], [0.07, 0.3, 0.07])); }
  g.add(mesh(G.cyl, toon(color), [0, 0.07, 0], [0.22, 0.08, 0.22]));
  return g;
}

const wrapAng = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const RING_COL = { U: '#1c6fd0', S: '#ffffff', L: '#3fa9ff', G: '#ffc531', N: '#c3c8d6', P: '#ff4d5e', J: '#3d5a80', Q: '#c99a4b', E: '#8d6e63', C: '#9b5cff', R: '#ff8a1f', H: '#ff9ad0', F: '#11a28f', I: '#7af0c2', O: '#ffe14d', A: '#2fcf76', B: '#d6457a', T: '#ffd84a', W: '#22c2e0', K: '#b8652a', Y: '#8fe6ff', V: '#ff5a1f', D: '#8a7dff', X: '#ffffff', Z: '#ffffff', M: '#2f8fe0' };
const rad = THREE.MathUtils.degToRad, CENTRO = new THREE.Vector3();

// ---------- Vista del tablero ----------
/** La isla, construida a ratos para que la página siga respondiendo: paso() hace un trozo y dice si ya está; fin() acaba lo que falte. */
export function obraIsla() {
  const scene = new THREE.Scene(), g = islaPasos(scene); let r = { done: false };
  const paso = () => { if (!r.done) r = g.next(); return r.done; };
  return { paso, fin() { while (!paso()); return { scene, island: r.value }; } };
}
export class BoardView {
  constructor(canvas, opt = {}) {
    this.canvas = canvas;
    const phone = Math.min(innerWidth, innerHeight) < 600;
    const fixedQ = /[?&]q=hi/.test(location.search);
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    // Si el navegador le quita el motor gráfico al tablero (pasa cuando hay demasiados abiertos),
    // se pide de vuelta y se redibuja todo sin perder la partida.
    this.lost = 0; this.lostTry = 0; this.losses = 0;
    try { this.loseExt = this.renderer.getContext().getExtension('WEBGL_lose_context'); } catch { this.loseExt = null; }
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = performance.now(); this.lostTry = 0; this.losses++; });
    canvas.addEventListener('webglcontextrestored', () => {
      this.lost = 0;
      if (this.som) this.som.vale = false;   // la foto de las sombras se fue con el motor perdido: se repite
      // Si el dispositivo le ha quitado el motor al tablero es que va justo de memoria gráfica: vuelve en modo ligero
      // (sin sombras y con menos resolución; a la segunda, al mínimo) y lo recuerda, para que no se repita.
      if (MANO) { this.menos = this.losses > 1 ? 0.6 : 0.8; if (!calBaja()) this.setQuality(); } else this.applyLevel(Math.max(this.q.lvl, this.losses > 1 ? 4 : 2), true);
      this.vw = this.vh = 0; this.needResize = true;
    });
    // Resolución: como mucho 1,5 puntos por píxel (con 2 una tablet dibujaba casi el doble de píxeles sin que se notase)
    this.dpr = Math.min(devicePixelRatio || 1, MANO ? CAL.dpr : 1.5);
    this.renderer.setPixelRatio(this.dpr);
    this.effect = new Contorno(this.renderer, { defaultThickness: 0.004, defaultColor: [0.11, 0.1, 0.23] });
    this.scene = opt.hecha ? opt.hecha.scene : new THREE.Scene();   // (hecha: la isla que ya ha construido obraIsla)
    this.scene.fog = new THREE.Fog('#cdeeff', 170, 420);
    this.camera = new THREE.PerspectiveCamera(38, 1, 0.5, 700);
    this.camTarget = new THREE.Vector3(0, 2, 0);
    this.camDist = 150; this.camAz = 0; this.camEl = rad(42); this.pull = 0;
    this.hemi = new THREE.HemisphereLight('#ffffff', '#6aa0c0', 1.5); this.scene.add(this.hemi);
    const sun = new THREE.DirectionalLight('#fff1d6', 2.4);
    sun.position.set(-45, 80, 50);
    this.sun = sun;
    this.scene.add(sun);
    this.island = opt.hecha ? opt.hecha.island : buildIsland(this.scene);
    templa(this.scene); this.cielo = domo(); this.cielo.layers.enable(5); this.scene.add(this.cielo); this.aca = new Acabado(this.renderer);
    this.island.amb.suena = (n, k) => this.onFx?.(n, k); this.island.amb.tiembla = () => this.shake(0.22);
    this.som = null; this.luzS = new THREE.Vector3();   // la foto de las sombras de la isla: lo que se mueve (animales, dados, cofre…) lleva su mancha debajo
    this.tokens = new Map();
    this.floats = [];
    this.reacts = [];
    this.coins = [];
    this.rings = [];
    this.dice = [];
    this.roll = null;
    this.poke = 0; this.tapDie = false; this.tapRoutes = false;   // vista del tablero en el móvil: dado y flechas que se tocan
    this.traps = new Map();
    this.evKey = ''; this.evBox = null; this.rain = []; this.piles = new Map(); this.tide = 0;
    this.fx = new TileFx(this, { mesh, G, toon, flat, coinMesh });
    this.vivo = new Vivo(this);
    this.fx.sound = (n) => this.onFx?.(n);
    this.tideK = 0; this.casK = 1; this.lava = null; this.oldLava = [];
    this.st = null;
    this.lobbyClose = false;
    this.chest = buildChest();
    this.chest.visible = false;
    this.chestTag = null; this.chestKey = '';
    this.scene.add(this.chest);
    // Botín: montón de monedas junto a su casilla con el total encima.
    this.pot = new THREE.Group();
    this.pot.visible = false;
    this.potKey = '';
    this.scene.add(this.pot);
    this.marker = new THREE.Group();
    this.marker.add(mesh(G.cone, toon('#ffe14d'), [0, 0, 0], [0.28, 0.5, 0.28], [Math.PI, 0, 0]));
    this.marker.visible = false;
    this.scene.add(this.marker);
    this.stepTag = stepBadge();
    this.scene.add(this.stepTag.s);
    this.trolley = new THREE.Group();
    this.trolley.add(mesh(G.cyl, toon('#3d3a5c'), [0, 0, 0], [0.32, 0.22, 0.32], [Math.PI / 2, 0, 0]));
    this.trolley.add(mesh(G.cyl, toon('#ff3d7f'), [0, -0.45, 0], [0.07, 0.9, 0.07]));
    this.trolley.add(mesh(G.cyl, toon('#ffd23f'), [0, -0.9, 0], [0.09, 1.1, 0.09], [Math.PI / 2, 0, 0]));
    this.trolley.visible = false;
    this.scene.add(this.trolley);
    this.follow = opt.follow || 'auto';
    this.t = 0;
    this.last = performance.now();
    this.alive = true;
    this.q = { lvl: 0, fixed: fixedQ, auto: true }; this.nit = new Nitidez('t', MANO ? undefined : () => 'x' + this.q.lvl);
    // El tamaño del lienzo se cambia siempre justo antes de dibujar: si se cambiara al avisar el navegador,
    // el lienzo se quedaría en blanco hasta el fotograma siguiente (un parpadeo).
    this.needResize = true;
    // (si está a la vista solo se mira cuando cambia: preguntarlo en cada fotograma obliga al navegador a colocar la página antes de tiempo)
    const oculto = () => { this.oculto = !canvas.getClientRects().length; }; oculto(); this.fria = 3;
    this.ro = new ResizeObserver(() => { this.needResize = true; oculto(); });
    this.ro.observe(canvas); if (canvas.parentElement) this.ro.observe(canvas.parentElement);
    const loop = (now) => {
      if (!this.alive) return;
      requestAnimationFrame(loop);
      if (this.paused || document.hidden || this.oculto) { this.last = now; this.nit.para(); return; }
      if (this.lost) {
        if (now - this.lost > 250 && now - this.lostTry > 1200) { this.lostTry = now; try { this.loseExt?.restoreContext(); } catch { /* */ } }
        this.last = now; this.nit.para();
        return;
      }
      const raw = (now - this.last) / 1000;
      const dt = Math.min(0.05, raw);
      this.last = now;
      this.quality(raw);
      if (this.needResize) this.resize();
      this.update(dt);
      if (!this.nit.son) this.pinta(dt);
    };
    requestAnimationFrame(loop);
  }

  // Dibuja el tablero con los colores de la hora: luces, niebla, cielo, reflejo del lago y, al final, el acabado
  pinta(dt) {
    const A = this.island.amb, q = A.paso(this.t, dt, this.camera, this.camTarget, this.isWet, this.canvas.height), d = sol(q.p, this._sd ||= new THREE.Vector3()), f = this.scene.fog, on = this.aca.n > 0;
    ponHora(q, { t: this.t, llu: A.T.llu, moj: A.T.moj, fino: this.q.lvl < 3 ? CAL.agua : 0 }); LZ.uMk.value = 1;
    this.sun.color.copy(q.sol); this.sun.intensity = q.si; this.sun.position.copy(d).multiplyScalar(105);
    this.hemi.color.copy(q.cie); this.hemi.groundColor.copy(q.tie); this.hemi.intensity = q.hi;
    if (CAL.agua && this.q.lvl < 3) this.sombras(q.p, 1 - 0.75 * A.T.k);
    this.island.enfoca(this.camera.position, MANO ? (CAL.agua > 1 ? 42 : CAL.agua ? 30 : 15) : [50, 42, 32, 22, 14][this.q.lvl]);
    if (this.isWet) { f.color.copy(this.deepBg).multiplyScalar(1 - 0.5 * q.noche); tono(f.color); (this._bg ||= new THREE.Color()).copy(f.color); this.scene.background = this._bg; } else { tono(f.color.copy(q.nieb)); f.near = q.nc; f.far = q.nl; }
    this.cielo.visible = !this.isWet;
    if (CAL.agua > 1 && !this.isWet && this.q.lvl < 2 && this.camera.position.distanceTo(this.camTarget) < 90) this.espejo(); else for (const l of this.island.lagos) l.material.uniforms.uRK.value = 0;
    if (on) this.aca.abre(); if (this.fria && !--this.fria) this.renderer.compile(this.scene, this.camera);   // lo que aún no se ve (faroles, lluvia, rayos, dados…) se deja preparado: si no, cada cosa daría un tirón la primera vez que sale
    this.effect.render(this.scene, this.camera); if (on) this.aca.cierra(q); neutro();
  }
  // Las sombras de la isla son una foto que se hace una vez para cada tramo del día (luz.js): el resto del tiempo no cuestan nada
  sombras(p, k) {
    const s = this.som ||= new SombraSol(this.renderer, this.scene, CAL.agua > 1 ? 3072 : 2048), t = sombraDe(p, this.luzS);
    if (!s.vale || s.i !== t.i) { s.i = t.i; this.island.posa(true); s.haz(this.luzS, CENTRO, 86, 66, 100); this.island.posa(false); }
    s.usa(t.k * k);
  }
  // El lago refleja de verdad lo que tiene alrededor (solo en Alto): se dibujan en pequeño y del revés las piezas sencillas de su orilla (capa 5), como si se mirara desde debajo del agua
  espejo() {
    const cam = this.camera, I = this.island, r = this.renderer, Y = 0.5, F = (this._fr ||= new THREE.Frustum()), M = (this._mr ||= new THREE.Matrix4()); let ve = false;
    cam.updateMatrixWorld(); F.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    for (const l of I.lagos) if (F.intersectsObject(l)) ve = true; if (!ve) { for (const l of I.lagos) l.material.uniforms.uRK.value = 0; return; }
    const W = Math.max(2, Math.round(this.canvas.width / 3)), H = Math.max(2, Math.round(this.canvas.height / 3)); if (!this.rtE) { const t = (this.rtE = new THREE.WebGLRenderTarget(W, H, { samples: 0 })); t.isXRRenderTarget = true; t.texture.colorSpace = THREE.SRGBColorSpace; t.texture.internalFormat = 'RGBA8'; this.camE = new THREE.PerspectiveCamera(); this.camE.matrixAutoUpdate = false; this.camE.layers.set(5); this.sun.layers.enable(5); this.hemi.layers.enable(5); }   // (con los mismos colores que la pantalla: si no, three rehacía todos los materiales dos veces por fotograma)
    if (this.rtE.width !== W || this.rtE.height !== H) this.rtE.setSize(W, H);
    const v = this.camE, U = I.lagos[0].material.uniforms, E = (this._es ||= new THREE.Matrix4().set(1, 0, 0, 0, 0, -1, 0, 2 * Y, 0, 0, 1, 0, 0, 0, 0, 1)), X = (this._ex ||= new THREE.Matrix4().makeScale(1, -1, 1));
    v.matrixWorld.copy(E).multiply(cam.matrixWorld).multiply(X); v.matrixWorldInverse.copy(v.matrixWorld).invert(); v.projectionMatrix.copy(cam.projectionMatrix);
    // Recorta lo que queda por debajo del agua, moviendo el plano cercano hasta ella
    const pl = (this._pl ||= new THREE.Plane()).setFromNormalAndCoplanarPoint((this._n1 ||= new THREE.Vector3()).set(0, 1, 0), (this._n2 ||= new THREE.Vector3()).set(0, Y - 0.05, 0)).applyMatrix4(v.matrixWorldInverse), P = v.projectionMatrix.elements, cp = (this._cp ||= new THREE.Vector4()).set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), qx = (Math.sign(cp.x) + P[8]) / P[0], qy = (Math.sign(cp.y) + P[9]) / P[5], qw = (1 + P[10]) / P[14], k = 2 / (qx * cp.x + qy * cp.y - cp.z + qw * cp.w);
    P[2] = cp.x * k; P[6] = cp.y * k; P[10] = cp.z * k + 1; P[14] = cp.w * k; v.projectionMatrixInverse.copy(v.projectionMatrix).invert();
    I.uRM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
    const ca = r.getClearAlpha(); r.setClearAlpha(0); U.uRefl.value = null; U.uRK.value = 0; r.setRenderTarget(this.rtE); r.render(this.scene, v); r.setRenderTarget(null); r.setClearAlpha(ca);
    U.uRefl.value = this.rtE.texture; U.uRK.value = 1;
  }

  // Niveles de calidad. 0: completa · 1: algo menos de resolución y sin el acabado · 2: plantas más quietas ·
  // 3: decorado sin contornos y un píxel por punto · 4: resolución reducida.
  applyLevel(lvl, save) {
    const q = this.q;
    if (MANO) { lvl = this.menos ? 4 : CAL.sombra ? 0 : CAL.tinta ? 2 : 4; this.dpr = Math.min(devicePixelRatio || 1, CAL.dpr) * (this.menos || 1); }
    if (this.aguaQ !== CAL.agua) { if (this.aguaQ !== undefined) this.scene.traverse((o) => { for (const m of [].concat(o.material || [])) m.needsUpdate = true; }); this.aguaQ = CAL.agua; this.fria = 2; }   // al cambiar de gráficos, los materiales llevan otra luz   // bajo, medio o alto (calidad.js)
    q.lvl = lvl;
    this.nitida();
    this.island.setOutline(MANO ? CAL.tinta : lvl < 3); this.island.amb.nivel(MANO ? 0 : lvl); this.aca.nivel(CAL.agua > 1 && !this.menos && lvl < 1 ? 1 : 0);
    if (save && !MANO) { try { localStorage.setItem('pa.glvl', String(lvl)); } catch { /* */ } }
  }

  // Calidad elegida en Opciones: automática, alta (fija) o ahorro (fija). fresh: la acaba de elegir el jugador.
  setQuality(mode, fresh) {
    const q = this.q;
    if (MANO) { q.fixed = calMano(); q.auto = !q.fixed; this.nit.nueva(); this.island.setDetail(); if (this.som) { if (this.som.lado === (CAL.agua > 1 ? 3072 : CAL.agua ? 2048 : 0)) this.som.vale = false; else { this.som.suelta(); this.som = null; } } this.applyLevel(0); return; }
    if (fresh) { try { localStorage.removeItem('pa.glvl'); } catch { /* */ } }
    q.auto = mode !== 'alta' && mode !== 'baja';
    if (mode === 'alta') { q.fixed = true; this.applyLevel(0); }
    else if (mode === 'baja') { q.fixed = true; this.applyLevel(4); }
    else {
      // Automática: empieza en el nivel que este dispositivo necesitó la última vez
      q.fixed = /[?&]q=hi/.test(location.search);
      let saved = 0;
      try { saved = Math.max(0, Math.min(4, parseInt(localStorage.getItem('pa.glvl'), 10) || 0)); } catch { /* */ }
      this.applyLevel(q.fixed ? 0 : saved);
    }
  }

  nitida() { this.pr = (MANO ? this.dpr : [this.dpr, Math.min(this.dpr, 1.25), Math.min(this.dpr, 1.25), Math.min(this.dpr, 1), Math.min(this.dpr, 0.8)][this.q.lvl]) * this.nit.k; if (this.pr !== this.vpr) this.needResize = true; }
  // Si el dispositivo va justo, primero dibuja con algo menos de nitidez y, si no basta, quita cosas. Lo recuerda para la próxima vez (calidad.js).
  quality(raw) {
    const q = this.q; if (!MANO && q.fixed) return; const r = this.nit.mide(raw, MANO ? (CAL.sombra ? 48 : 30) : q.lvl < 2 ? 38 : 28); if (!r) return;
    if (r > 0) this.applyLevel(q.lvl); else if (MANO) { if (q.fixed || !calBaja()) this.applyLevel(q.lvl); } else if (q.lvl < 4) { q.lvl++; this.nit.nueva(1); this.applyLevel(q.lvl, true); }
  }

  resize() {
    this.needResize = false;
    const r = this.canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height)), pr = this.pr || this.renderer.getPixelRatio();
    if (w === this.vw && h === this.vh && pr === this.vpr) return;
    this.vw = w; this.vh = h; this.vpr = pr;
    this.renderer.setDrawingBufferSize(w, h, pr);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  // Mientras se juega un minijuego el tablero no se ve: deja de dibujarse y suelta su lienzo grande,
  // para que nunca haya dos lienzos a pantalla completa ocupando memoria gráfica a la vez.
  sleep(on) {
    if (on) {
      if (this.paused) return;
      this.paused = true; this.nit.fin();
      try { this.renderer.setSize(2, 2, false); this.aca.suelta(); this.rtE?.dispose(); this.rtE = null; } catch { /* */ }
      this.vw = this.vh = 0;
    } else {
      this.paused = false; this.nitida();
      this.needResize = true;
      this.nit.para(); this.nit.calma = Math.max(this.nit.calma, 1);
    }
  }

  // Datos para la línea de diagnóstico de Opciones
  diag() { const q = this.q; return { lvl: q.lvl, fps: Math.round(this.nit.fps || 0), k: this.nit.k, losses: this.losses, auto: q.auto, pr: this.renderer.getPixelRatio(), w: this.canvas.width, h: this.canvas.height }; }

  tilePos(i) { const s = TILES[i]; return new THREE.Vector3(s.x, this.island.tops[i], s.z); }

  // Jugadores junto a la salida. close: la cámara se acerca a verlos (sala de espera).
  setLobby(players, close = false) {
    this.st = null;
    this.lobbyClose = close;
    this.syncTokens(players);
    const s = TILES[0];
    players.forEach((p, i) => {
      const tk = this.tokens.get(p.id);
      const ang = (i - (players.length - 1) / 2) * 0.62;
      const x = s.x + Math.sin(ang) * 2.6, z = s.z + 1.2 + Math.cos(ang) * 1.5;
      tk.base.set(x, Math.max(ground(x, z), 0.3), z);
      tk.obj.position.copy(tk.base);
      tk.queue = []; tk.hop = 0; tk.sq = -1;
    });
    this.marker.visible = false;
    this.chest.visible = false;
    this.pot.visible = false; this.potKey = '';
    this.clearDice();
    this.syncTraps([]);
  }

  syncTokens(pl, eq = null) {   // eq: los dos equipos, si se juega por parejas
    const ids = new Set(pl.map((p) => p.id));
    for (const [id, tk] of this.tokens) if (!ids.has(id)) { this.scene.remove(tk.obj); freeObject(tk.obj); this.tokens.delete(id); }
    for (const p of pl) {
      const ti = eq ? eq.findIndex((t) => t.includes(p.id)) : -1, key = aspecto(p) + (ti < 0 ? '' : '|' + ti);
      let tk = this.tokens.get(p.id);
      if (tk && tk.key !== key) { this.scene.remove(tk.obj); freeObject(tk.obj); this.tokens.delete(p.id); tk = null; }
      if (!tk) {
        const obj = new THREE.Group();
        const a = buildAnimal(p);
        a.scale.setScalar(0.8);
        obj.add(a);
        const blob = new THREE.Mesh(new THREE.CircleGeometry(0.5, 20), flat('#1d1b3a', { transparent: true, opacity: 0.28, depthWrite: false }));
        blob.rotation.x = -Math.PI / 2; blob.position.y = 0.03;
        obj.add(blob);
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.63, 28), flat(p.co || '#fff'));
        ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04;
        obj.add(ring);
        // Por equipos, otro aro por fuera con el color del equipo
        if (ti >= 0) { const q = new THREE.Mesh(new THREE.RingGeometry(0.64, 0.84, 28), flat(['#3f8cff', '#ff3d7f'][ti])); q.rotation.x = -Math.PI / 2; q.position.y = 0.038; obj.add(q); }
        this.scene.add(obj);
        tk = { obj, a, key, base: new THREE.Vector3(), queue: [], hop: 0, from: new THREE.Vector3(), to: new THREE.Vector3(), mood: 0, moodT: 0, face: 0, sq: -1, jump: -1, arc: 0.35, dur: 0.32 };
        this.tokens.set(p.id, tk);
      }
    }
  }

  // ---------- Podio final ----------
  podiumFrame() { const P = this.island.podium; return { P, m: new THREE.Matrix4().makeRotationY(P.ry).setPosition(P.x, ground(P.x, P.z), P.z) }; }
  podiumSpot(st, p) {
    const r = Math.min(3, finalOrder(st).findIndex((q) => q.id === p.id));
    const { m } = this.podiumFrame(), [x, y, z] = sitios(st)[r];
    return new THREE.Vector3(x, y + 0.02, z).applyMatrix4(m);
  }
  setPodium(st) {
    if (!st) {
      if (this.podium) this.podium.visible = false;
      if (this.confetti) this.confetti.visible = false;
      return;
    }
    if (!this.podium) {
      const { m } = this.podiumFrame(), g = buildPodium();
      g.applyMatrix4(m);
      this.scene.add(g);
      this.podium = g;
      // Confeti
      const cf = new THREE.Group(), geo = new THREE.PlaneGeometry(0.16, 0.24);
      const mats = ['#ff3d7f', '#ffd23f', '#36c9ff', '#2fcf76', '#9b5cff', '#ffffff'].map((c) => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
      for (let k = 0; k < 110; k++) {
        const q = new THREE.Mesh(geo, mats[k % mats.length]);
        q.userData = { v: 1.2 + Math.random() * 1.4, w: Math.random() * 6, r: new THREE.Vector3(Math.random() * 4, Math.random() * 4, Math.random() * 4) };
        q.position.set((Math.random() - 0.5) * 10, Math.random() * 9, (Math.random() - 0.5) * 7);
        cf.add(q);
      }
      cf.applyMatrix4(m);
      this.scene.add(cf);
      this.confetti = cf;
    }
    this.podium.visible = true;
    this.confetti.visible = true;
    this.ponPodios(st);
  }
  // El podio de cada uno, donde le toca. Solo se rehace si cambia algo
  ponPodios(st) {
    const o = finalOrder(st).slice(0, 4), k = o.map((p) => [p.id, p.po, p.cl || p.co].join()).join('|'), P = this.podium;
    if (P.userData.k === k) return;
    P.userData.k = k;
    if (P.userData.de) { P.remove(P.userData.de); freeObject(P.userData.de); }
    const g = P.userData.de = new THREE.Group();
    P.userData.tics = o.map((p, i) => {
      const [x, y, z] = sitios(st)[i], q = pedestal(p.po, y - 0.12, p.cl || p.co), pu = st.eq ? i >> 1 : i, n = escudo(pu);
      q.position.set(x, 0.14, z); g.add(q);
      n.position.set(x, Math.max(0.5, y * 0.44), z + 1.3); n.scale.setScalar([1.05, 0.9, 0.76, 0.6][pu]); n.rotation.x = -0.05; g.add(n);
      return q.userData.tic;
    });
    P.add(g);
  }
  updateConfetti(dt) {
    if (!this.confetti?.visible) return;
    const u = this.podium.userData, w = this.st?.win && this.tokens.get(this.st.win), t = this.t;
    u.beams.forEach((b, i) => { b.rotation.z = (i ? -1 : 1) * (0.42 + 0.3 * Math.sin(t * 0.9 + i)); b.rotation.x = 0.12 * Math.sin(t * 0.7 + i * 2); });
    u.bulbs.forEach((b, i) => { b.scale.setScalar(0.13 * (0.8 + 0.45 * Math.max(0, Math.sin(t * 6 - i * 0.7)))); });
    u.stars.forEach((q, i) => { q.rotation.y = t * 1.4 + i; });
    for (const f of u.tics || []) f(t);
    if (w) {
      // La corona flota sobre el ganador
      const L = sitios(this.st), q = pareja(this.st, this.st.win), w2 = q && this.tokens.get(q);
      u.crown.position.set(L[0][0], L[0][1] + 2.45 + w.a.userData.rig.position.y * 0.8 + Math.sin(t * 2.6) * 0.09, 0); u.crown.rotation.y = t * 1.3;
      // Por equipos, una corona para cada persona de la pareja
      if (w2 && !u.crown2) { u.crown2 = u.crown.clone(); this.podium.add(u.crown2); }
      if (u.crown2) { u.crown2.visible = !!w2; if (w2) { u.crown2.position.set(L[1][0], L[1][1] + 2.45 + w2.a.userData.rig.position.y * 0.8 + Math.sin(t * 2.6 + 1) * 0.09, 0); u.crown2.rotation.y = 1 - t * 1.3; } }
      // Quien tiene baile propio lo hace quede como quede; si no, el que gana brinca y los demás aplauden
      for (const p of this.st.pl) {
        const tk = this.tokens.get(p.id); if (!tk || tk.hop !== 0 || tk.queue.length) continue;
        if (esBaile(p.ba)) { if (!tk.emo) tk.emo = { k: 'baile', b: p.ba, t: 0 }; } else if (tk === w || tk === w2) { if (!tk.emo) tk.emo = { k: ['baile', 'salto', 'baile', 'giro'][Math.floor(t / 2.4) % 4], t: 0 }; } else { tk.mood = 1; tk.moodT = 0.3; }
      }
      // Fuegos artificiales detrás
      if ((u.next -= dt) < 0) { u.next = 0.7 + Math.random() * 0.8; const p = new THREE.Vector3((Math.random() - 0.5) * 9, 6 + Math.random() * 2.6, -3.5 - Math.random() * 2).applyMatrix4(this.podiumFrame().m), c = ['#ff3d7f', '#ffd23f', '#36c9ff', '#2fcf76', '#b06bff'][Math.floor(Math.random() * 5)]; for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, e = (Math.random() - 0.3) * 1.6, q = mesh(G.sphere, flat(i % 3 ? c : '#ffffff'), [p.x, p.y, p.z], 0.12); q.castShadow = false; this.scene.add(q); this.rings.push({ m: q, t: 0, v: new THREE.Vector3(Math.cos(a) * 4.6 * Math.cos(e), 3 + Math.sin(e) * 4.6, Math.sin(a) * 4.6 * Math.cos(e)) }); } }
    }
    for (const q of this.confetti.children) {
      const u = q.userData;
      q.position.y -= u.v * dt;
      q.position.x += Math.sin(this.t * 2 + u.w) * dt * 0.6;
      q.rotation.x += u.r.x * dt; q.rotation.y += u.r.y * dt; q.rotation.z += u.r.z * dt;
      if (q.position.y < 0) { q.position.y = 8 + Math.random() * 3; q.position.x = (Math.random() - 0.5) * 10; q.position.z = (Math.random() - 0.5) * 7; }
    }
  }

  // ---------- Rutas de colores en los cruces ----------
  setRoutes(st) {
    const pr = st.ph === 'ask' && st.pr && st.pr.k === 'branch' ? st.pr : null;
    const key = pr ? 'r' + pr.id : '';
    if (key === this.routeKey) return;
    this.routeKey = key;
    if (this.routes) { this.scene.remove(this.routes); this.routes.traverse((o) => { if (o.material?.isMeshBasicMaterial || o.material?.isSpriteMaterial) o.material.dispose(); }); this.routes = null; }
    if (!pr) return;
    const g = new THREE.Group(), ring = new THREE.RingGeometry(0.9, 1.48, 32);
    pr.o.forEach((o, i) => {
      const col = ROUTE_COL[i % ROUTE_COL.length];
      if (o.v === 'zip') {
        const [pa, pb] = this.island.zip;
        const n = Math.min(40, Math.max(6, Math.floor(pa.distanceTo(pb) / 2.4)));
        for (let k = 1; k < n; k++) {
          const q = mesh(G.sphere, toon(col, { outline: false }), [0, 0, 0], 0.32);
          q.position.lerpVectors(pa, pb, k / n); q.position.y -= 0.35;
          q.userData.k = k; g.add(q);
        }
        const b = new THREE.Sprite(new THREE.SpriteMaterial({ map: arrowTex(col, i % ROUTE_COL.length), transparent: true, depthWrite: false }));
        b.scale.set(1.5, 1.875, 1); b.renderOrder = 4;
        b.position.set(pa.x, pa.y + 2.2, pa.z);
        b.userData = { k: -1, beacon: true, y: b.position.y, v: o.v, ok: o.ok !== false };
        g.add(b);
        return;
      }
      let id = Number(o.v);
      if (TILES[id]) {
        // Flecha de color que bota encima de la primera casilla de cada camino
        const t = TILES[id], b = new THREE.Sprite(new THREE.SpriteMaterial({ map: arrowTex(col, i % ROUTE_COL.length), transparent: true, depthWrite: false }));
        b.scale.set(1.5, 1.875, 1); b.renderOrder = 4;
        b.position.set(t.x, this.island.tops[id] + 2.4, t.z);
        b.userData = { k: -1, beacon: true, y: b.position.y, v: o.v, ok: o.ok !== false };
        g.add(b);
      }
      for (let k = 0; k < 8 && TILES[id]; k++) {
        const t = TILES[id], m = new THREE.Mesh(ring, new THREE.MeshBasicMaterial({ color: col, transparent: true, depthWrite: false }));
        m.rotation.x = -Math.PI / 2; m.position.set(t.x, this.island.tops[id] + 0.06, t.z); m.userData.k = k; m.renderOrder = 3;
        if (k === 0) { m.userData.v = o.v; m.userData.ok = o.ok !== false; }
        g.add(m);
        id = t.nx[0];
      }
    });
    this.scene.add(g);
    this.routes = g;
  }

  slot(st, p) {
    const here = st.pl.filter((q) => q.pos === p.pos);
    const v = this.tilePos(p.pos);
    // En un torneo no se anda por el tablero: en fila delante de la salida, y por equipos, cada pareja junta
    if (esTorneo(st)) {
      const l = st.eq ? st.eq.flat() : st.ord, i = l.indexOf(p.id), n = l.length, x = (i - (n - 1) / 2) * 1.34 + (st.eq ? (i < n / 2 ? -0.22 : 0.22) : 0), y = v.y;
      v.x += x; v.z += 0.35; if (Math.abs(x) > 1) v.y = Math.min(y, ground(v.x, v.z) + 0.02);
      return v;
    }
    if (here.length === 1) return v;
    const a = (here.indexOf(p) / here.length) * Math.PI * 2 + (here.length === 2 ? 0 : Math.PI / 4), r = here.length === 2 ? 0.72 : 0.82;
    v.x += Math.cos(a) * r; v.z += Math.sin(a) * r;
    return v;
  }

  // Burbuja alrededor de quien lleva el escudo puesto
  ponEscudo(tk, si) {
    if (si && !tk.esc) { tk.esc = burbuja('#3fa9ff'); tk.esc.position.y = 0.82; tk.esc.scale.setScalar(0.01); tk.escK = 0; tk.obj.add(tk.esc); }
    if (!si && tk.esc) { tk.obj.remove(tk.esc); tk.esc.material.dispose(); tk.esc = null; }
  }

  syncTraps(list) {
    const keys = new Set(list.map((t) => t.pos + '|' + t.by));
    for (const [k, m] of this.traps) if (!keys.has(k)) { this.scene.remove(m); this.traps.delete(k); }
    for (const t of list) {
      const k = t.pos + '|' + t.by;
      if (this.traps.has(k)) continue;
      const owner = this.st?.pl.find((p) => p.id === t.by);
      const m = buildTrap(owner ? owner.co : '#ff4d5e');
      const v = this.tilePos(t.pos);
      m.position.set(v.x + 0.55, v.y, v.z - 0.55); m.userData.playa = flooded(t.pos);
      this.scene.add(m);
      this.traps.set(k, m);
    }
  }

  setState(st) {
    const prev = this.st;
    this.st = st;
    this.syncTokens(st.pl, st.eq);
    // Partida nueva o revancha: todos vuelven a su sitio sin saltos
    if (prev && (prev.gid !== st.gid || (prev.ph === 'over' && st.ph !== 'over'))) for (const tk of this.tokens.values()) { tk.sq = -1; tk.ride = null; tk.mood = 0; tk.moodT = 0; }
    const over = st.ph === 'over' && st.win;
    this.setPodium(over ? st : null);
    this.setRoutes(st);
    for (const p of st.pl) {
      const tk = this.tokens.get(p.id);
      const target = over ? this.podiumSpot(st, p) : this.slot(st, p);
      this.ponEscudo(tk, !over && conEscudo(p) > 0);
      const old = prev && prev.pl.find((q) => q.id === p.id);
      const zipNew = st.ph === 'zip' && st.zip && st.zip.p === p.id && prev?.zip?.n !== st.zip.n;
      const catNew = st.ph === 'vuelo' && st.cat && st.cat.p === p.id && prev?.cat?.n !== st.cat.n;
      if (!old || tk.sq < 0) {
        tk.base.copy(target); tk.obj.position.copy(target); tk.queue = []; tk.hop = 0; tk.ride = null;
      } else if (zipNew) {
        tk.queue = []; tk.hop = 0; tk.jump = -1;
        tk.ride = { t: 0, from: tk.obj.position.clone(), to: target.clone() };
      } else if (catNew) {
        this.despega(tk, target);
      } else if (tk.ride) {
        tk.ride.to.copy(target);
      } else if (old.pos !== p.pos || tk.base.distanceToSquared(target) > 0.0004 && !tk.queue.length && tk.hop === 0) {
        const from = prev.ph === 'msg' && prev.msg && old.pos !== p.pos && prev.ord[prev.cur] === p.id ? prev.msg.sq : '';
        if (from) this.fx.release(tk);
        if (from === 'V') { tk.air = { t: 0, d: 0.3, y0: prev.msg.sh ? 0 : -1.9 }; tk.smoke = 1.1; }   // sale del charco de un salto alto
        if (from === 'Y') tk.air = { t: 0, d: 1.25, y0: 3.3 };                                      // va por los aires
        tk.queue.push({ to: target, big: !adjacent(old.pos, p.pos), ...(from === 'V' ? { arc: 2.5, dur: 0.52 } : {}) });
      }
      tk.sq = p.pos;
      if (old && old.mo !== p.mo) {
        const d = p.mo - old.mo;
        this.floatText(p.id, `${d > 0 ? '+' : '−'}${Math.abs(d)}`, d > 0 ? '#ffe14d' : '#ff8f9c');
        if (d > 0 && !(st.ph === 'msg' && st.msg && 'LGO'.includes(st.msg.sq || '-'))) this.coinBurst(p.id, Math.min(7, d));   // en las casillas de monedas ya caen del cielo
        tk.mood = d > 0 ? 1 : -1;
        tk.moodT = 1.6;
      }
    }
    this.syncEvent(st, prev && prev.gid === st.gid);
    this.island.amb.recta = !!st.rf && st.ph !== 'over';
    const sube = st.ph === 'msg' && st.msg && st.msg.k === 'precios';
    if (sube && !this.pxBox) { this.pxBox = new THREE.Group(); for (const v of this.island.shops) { const s = textSprite('↑', '#ff8fb8', 1.7); s.position.set(v.x, v.y + 1.5, v.z); this.pxBox.add(s); } this.scene.add(this.pxBox); }
    else if (!sube && this.pxBox) { this.scene.remove(this.pxBox); this.pxBox.traverse((o) => { if (o.isSprite) { o.material.map?.dispose(); o.material.dispose(); } }); this.pxBox = null; }
    if (st.ph === 'tcin' && st.tn) {
      if (!this.tcin || this.tcin.n !== st.gid + st.tn.n) {
        const tk = this.tokens.get(st.tn.p), D = Math.max(700, Number(st.tn.d) || 2400);
        this.tcin = { n: st.gid + st.tn.n, t0: performance.now(), D, dir: st.tn.n % 2 ? 1 : -1, from: { p: this.camTarget.clone(), d: this.camDist, e: this.camEl }, hop: false };
        if (tk) { tk.emo = null; tk.queue = tk.queue.slice(-1); }
      }
    } else this.tcin = null;
    const intro = st.ph === 'msg' && st.msg && st.msg.k === 'intro';
    if (intro && (!this.cine || this.cine.n !== st.gid)) this.cine = { n: st.gid, t: 0, t0: performance.now() };
    if (!intro) this.cine = null;
    // Al caer en una casilla: anillo del color de la casilla; si se pierden monedas, tiembla la cámara
    if (prev && prev.ph === 'move' && st.ph !== 'move' && prev.gid === st.gid) {
      const c = st.pl.find((q) => q.id === st.ord[st.cur]), tk = c && this.tokens.get(c.id);
      if (tk) {
        const ty = st.pot && st.pot.pos === c.pos ? 'O' : st.ev && st.ev.a && st.ev.a.includes(c.pos) ? (st.ev.k === 'volcan' ? 'V' : 'M') : tileT(st, c.pos);
        const go = st.ph === 'ask' && st.pr ? (st.pr.k === 'rival' ? 'R' : st.pr.k === 'duelo' ? 'H' : st.pr.k === 'loro' ? 'I' : st.pr.k === 'shop' && !st.pr.pass ? 'T' : '') : '';
        if (go) this.fx.play(go, tk, this.slot(st, c), { co: c.co });
        this.ringFx(this.slot(st, c), RING_COL[ty] || '#ffffff', 'VJEPQBMU'.includes(ty) ? 2 : 'GOLFRTHI'.includes(ty) ? 1 : 0);
      }
    }
    // Animación de la casilla en la que ha caído
    if (st.ph === 'msg' && st.msg && st.msg.sq && (!prev || !prev.msg || prev.msg.n !== st.msg.n) && prev && prev.gid === st.gid) {
      const c = st.pl.find((q) => q.id === st.ord[st.cur]), tk = c && this.tokens.get(c.id);
      if (tk) {
        const at = this.tilePos(st.msg.at ?? c.pos), here = this.slot(st, c), short = 'NXZSLAYDW'.includes(st.msg.sq) && !/atrás/.test(st.msg.b || '');
        const pos = c.pos === st.msg.at ? here : at;
        let pot; if (st.msg.sq === 'O') { pot = this.pot.position.clone().sub(pos); }
        // La animación va a la par del aviso (st.msg.d, lo que dura): con los avisos cortos corre más
        const D = st.msg.sq === 'F' ? 1.1 : short ? 1.4 : 2.3, va = this.tilePos(st.msg.va ?? c.pos), sp = Math.max(0.9, Math.min(1.75, (D + (st.msg.sq === 'F' ? 0.1 : 0)) / ((Number(st.msg.d) || 2400) / 1000 - (st.msg.sq === 'F' ? 0 : 0.12))));
        this.fx.play(st.msg.sq, tk, pos, { sh: st.msg.sh, msg: `${st.msg.t}`, body: st.msg.b, co: c.co, pot, D, sp, dir: Math.atan2(va.x - pos.x, va.z - pos.z) });
      }
    }
    if (st.ph !== 'msg' && st.ph !== 'ask' && this.fx.list.length) for (const f of this.fx.list) this.fx.release(f.tk);
    if (prev && prev.gid === st.gid && st.pl.some((p) => { const o = prev.pl.find((q) => q.id === p.id); return o && p.mo < o.mo - 2; })) this.shake(0.55);
    if (st.dice && (!prev || !prev.dice || prev.dice.n !== st.dice.n) && st.ph === 'dice') this.startRoll(st);
    if (prev && st.win && !prev.win) for (const id of [st.win, pareja(st, st.win)]) { const tk = id && this.tokens.get(id); if (tk) { tk.mood = 1; tk.moodT = 999; } }
    // Cofre
    if (st.chest) {
      const key = st.chest.n + '|' + st.chest.v;
      if (key !== this.chestKey) {
        const moved = !this.chestKey.startsWith(st.chest.n + '|');
        this.chestKey = key;
        const v = this.tilePos(st.chest.pos);
        this.chest.position.set(v.x - 0.2, v.y, v.z - 0.3);
        this.chest.visible = true;
        if (moved) this.chest.userData.pop = 0;
        if (this.chestTag) { this.chest.remove(this.chestTag); this.chestTag.material.map.dispose(); this.chestTag.material.dispose(); }
        this.chestTag = textSprite(`+${st.chest.v}`, '#ffe14d', 0.8, true);
        this.chestTag.material.depthTest = true;
        this.chestTag.position.set(0, 2.5, 0);
        this.chest.add(this.chestTag);
      }
    } else this.chest.visible = false;
    if (st.pot) this.syncPot(st.pot); else this.pot.visible = false;
    this.syncTraps(st.traps || []);
  }

  syncPot(pot) {
    const v = Math.max(0, Math.min(99, Number(pot.v) || 0)), key = pot.pos + '|' + v;
    if (key === this.potKey) return;
    const old = this.potKey ? Number(this.potKey.split('|')[1]) : -1;
    this.potKey = key;
    const i = Math.max(0, Math.min(TILES.length - 1, pot.pos | 0));
    const a = this.tilePos(i), b = this.tilePos(TILES[i].nx[0] ?? i), d = new THREE.Vector3().subVectors(b, a).setY(0).normalize();
    // Al lado del camino (hacia el interior de la isla)
    const side = new THREE.Vector3(-d.z, 0, d.x);
    if (side.dot(new THREE.Vector3(-a.x, 0, -a.z)) < 0) side.negate();
    this.pot.position.set(a.x + side.x * 2.3, a.y, a.z + side.z * 2.3);
    const ot = this.pot.userData.tag;
    if (ot) { ot.material.map.dispose(); ot.material.dispose(); }
    this.pot.clear();
    this.pot.add(mesh(G.cyl, toon('#c98a4a'), [0, 0.08, 0], [0.95, 0.16, 0.95]));
    const n = v ? Math.min(16, 2 + Math.ceil(v / 2.2)) : 0;
    let k = 0;
    // Pirámide de monedas que crece con el botín
    for (let layer = 0; k < n; layer++) {
      const ring = Math.max(1, 6 - layer * 2);
      for (let j = 0; j < ring && k < n; j++, k++) {
        const ang = j / ring * Math.PI * 2 + layer, r = ring > 1 ? 0.5 - layer * 0.14 : 0;
        const c = coinMesh(0.24);
        c.position.set(Math.cos(ang) * r, 0.24 + layer * 0.12 + (j % 2) * 0.03, Math.sin(ang) * r);
        c.rotation.set(Math.PI / 2 + (j % 3 - 1) * 0.15, 0, ang);
        this.pot.add(c);
      }
    }
    const tag = textSprite(String(v), v ? '#ffe14d' : '#ffffff', 0.85, true);
    tag.material.depthTest = true;
    tag.position.set(0, 1.9, 0);
    this.pot.add(tag);
    this.pot.userData.tag = tag;
    this.pot.visible = true;
    if (old >= 0 && v !== old) this.pot.userData.pop = 0;
  }

  shake(amp = 0.5) { this.shk = { t: 0.45, a: amp }; }
  // Anillo que se abre en el suelo y chispas que saltan (kind: 0 neutro, 1 bueno, 2 malo)
  ringFx(pos, col, kind = 0) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.78, 1, 40), flat(col, { transparent: true, opacity: 0.95, depthWrite: false }));
    ring.material.side = THREE.DoubleSide;
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(pos.x, pos.y + 0.12, pos.z);
    this.scene.add(ring);
    this.rings.push({ m: ring, t: 0, ring: true });
    if (!kind) return;
    for (let i = 0; i < Math.ceil(10 * CAL.fx); i++) {
      const m = mesh(G.sphere, flat(kind === 2 ? (i % 2 ? '#3b2d4a' : col) : (i % 2 ? '#ffe14d' : '#ffffff')), [pos.x, pos.y + 0.4, pos.z], 0.12);
      m.castShadow = false;
      const a = (i / 10) * Math.PI * 2, sp = 1.6 + Math.random() * 1.6;
      this.scene.add(m);
      this.rings.push({ m, t: 0, v: new THREE.Vector3(Math.cos(a) * sp, 3.2 + Math.random() * 2.6, Math.sin(a) * sp) });
    }
  }

  floatText(pid, txt, col) {
    const tk = this.tokens.get(pid);
    if (!tk) return;
    const s = textSprite(txt, col, 0.95, this.st && esTorneo(this.st) ? 'pt' : true);
    s.position.copy(tk.obj.position).add(new THREE.Vector3(0, 2.8, 0));
    this.scene.add(s);
    this.floats.push({ s, t: 0 });
  }

  // Reacción enviada desde el móvil: el emoji sube encima del animal y el animal lo acompaña.
  react(pid, emoji, txt) {
    const tk = this.tokens.get(pid);
    if (!tk) return;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: txt ? bubbleTex(txt) : emojiTex(emoji), transparent: true, depthTest: false }));
    s.userData.wide = !!txt;
    s.renderOrder = 12;
    this.scene.add(s);
    this.reacts = this.reacts.filter((r) => { if (r.tk === tk) { this.scene.remove(r.s); r.s.material.dispose(); return false; } return true; });
    this.reacts.push({ s, t: 0, tk });
    tk.mood = txt ? 1 : { '😡': -1, '😭': -1, '😮': 2 }[emoji] ?? 1;
    tk.moodT = 1.4;
  }

  // ---------- Eventos de la isla ----------
  // Lo que se ve de cada uno: casillas de lava ardiendo, playa bajo el agua, montones de monedas o carteles de rebajas. La niebla, el terremoto, los cangrejos y la noche van en vivo.js
  syncEvent(st, same) {
    this.vivo.sync(st, same);
    const ev = st.ph === 'over' ? null : st.ev || null, key = ev ? ev.k + ev.n + '|' + st.gid : '';
    if (key !== this.evKey) {
      this.evKey = key;
      if (this.lava) { this.lava.want = null; this.oldLava.push(this.lava); this.lava = null; this.rain = []; }   // se enfría y desaparece
      if (this.evBox) { this.scene.remove(this.evBox); this.evBox.traverse((o) => { if (o.userData.own) o.geometry.dispose(); if (o.isSprite) { o.material.map?.dispose(); o.material.dispose(); } }); this.evBox = null; }
      if (ev) {
        const box = this.evBox = new THREE.Group();
        this.scene.add(box);
        const fresh = same && st.ph === 'msg' && st.msg && st.msg.k === 'isle';
        if (ev.k === 'volcan') {
          // Charcos de lava: salen donde cae cada bola
          this.lava = this.island.lavaPools(ev.a);
          this.lava.want = ev.a.map(() => !fresh);
          if (fresh) ev.a.forEach((i, k) => this.rain.push({ k, t: -1.0 - k * 0.13, from: this.crater(), to: this.tilePos(i), m: null }));
          else ev.a.forEach((_, k) => this.lava.show(k, 1));
          if (fresh) this.shake(1.4);
        } else if (ev.k === 'marea') {
          if (!fresh) { this.tideK = 1; this.casK = 0; }   // sube poco a poco si acaba de empezar (ver updateEvent)
        } else if (ev.k === 'rebajas') {
          for (const v of this.island.shops) {
            const s = textSprite('−50 %', '#5dff9b', 1.7);
            s.position.set(v.x, v.y + 1.5, v.z); s.userData.y = v.y + 1.5; s.userData.tag = true;
            box.add(s);
            for (let k = 0; k < 4; k++) {
              const b = new THREE.Group(), a = k * 1.57 + 0.5, col = ['#ff3d7f', '#ffd23f', '#3f8cff', '#2fcf76'][k];
              b.add(mesh(G.sphere, toon(col), [0, 0, 0], [0.42, 0.5, 0.42]), mesh(G.cyl, flat('#ffffff'), [0, -0.95, 0], [0.025, 0.95, 0.025]));
              b.position.set(v.x + Math.cos(a) * 1.9, v.y + 0.3, v.z + Math.sin(a) * 1.4); b.userData.y = b.position.y; b.userData.k = k;
              box.add(b);
            }
          }
        }
      }
    }
    // Montoncitos de monedas de la lluvia: al llegar caen del cielo, y cada uno desaparece cuando alguien lo coge
    const cn = Array.isArray(st.cn) ? st.cn : [], have = new Set(cn.map((c) => c[0]));
    for (const [i, g] of this.piles) if (!have.has(i)) { this.scene.remove(g); this.piles.delete(i); if (same) this.ringFx(this.tilePos(i), '#ffe14d', 1); }
    cn.forEach(([i, v], k) => {
      if (this.piles.has(i)) return;
      const g = new THREE.Group(), p = this.tilePos(i);
      for (let c = 0; c < v; c++) { const m = coinMesh(0.3); m.position.set((c % 2 ? 0.16 : -0.14) * (v > 1 ? 1 : 0), 0.16 + c * 0.15, (c % 3 - 1) * 0.12); m.rotation.x = Math.PI / 2 + (c % 3 - 1) * 0.14; g.add(m); }
      g.position.copy(p);
      g.userData = { y: p.y, t: same ? -0.7 - k * 0.12 : 9 };
      if (same) g.position.y = p.y + 40;
      this.scene.add(g); this.piles.set(i, g);
    });
  }
  crater() { const v = this.tilePos(SUMMIT); return new THREE.Vector3(v.x * 0.85, v.y + 3, v.z * 0.85); }
  updateEvent(dt, t) {
    this.vivo.paso(dt, t);
    this.rain = this.rain.filter((q) => {
      q.t += dt;
      if (q.t < 0) return true;
      if (!q.m) { q.m = new THREE.Group(); q.m.add(mesh(G.sphere, flat('#ff5a1f'), [0, 0, 0], 0.75), mesh(G.sphere, flat('#ffd23f'), [0, 0.35, 0], 0.5)); this.scene.add(q.m); }
      const u = Math.min(1, q.t / 0.9);
      q.m.position.lerpVectors(q.from, q.to, u);
      q.m.position.y += 4 * u * (1 - u) * 17;
      if (u < 1) return true;
      this.scene.remove(q.m);
      if (this.lava?.want) this.lava.want[q.k] = true;
      this.ringFx(q.to, '#ff5a1f', 2); this.shake(0.6);
      return false;
    });
    for (const g of this.piles.values()) {
      const u = g.userData;
      u.t += dt;
      if (u.t < 0) continue;
      const y = u.y + (u.t < 0.55 ? 40 * (1 - (u.t / 0.55) ** 2) : Math.abs(Math.sin((u.t - 0.55) * 9)) * 0.7 * Math.exp(-(u.t - 0.55) * 4));
      g.position.y = y; g.rotation.y = t * 1.2 + u.y;
    }
    if (this.lava) { this.lava.want.forEach((w, i) => { if (w && this.lava.k[i] < 1) this.lava.show(i, Math.min(1, this.lava.k[i] + dt * 2.6)); }); this.lava.update(t); }
    this.oldLava = this.oldLava.filter((l) => { let on = false; l.k.forEach((k, i) => { if (k > 0) { on = true; l.show(i, Math.max(0, k - dt * 1.3)); } }); l.update(t); if (!on) l.dispose(); return on; });
    const b = this.evBox, ph = this.st?.ph, k = ph === 'over' ? null : this.st?.ev?.k;
    const tide = k === 'marea' && this.st.ev.f ? 1 : 0;
    // Las casillas que quedan debajo se esconden en cuanto las tapa el agua y vuelven a salir justo antes de que baje
    this.casK = Math.max(0, Math.min(1, this.casK + (tide && this.tideK > 0.66 ? -dt * 1.8 : dt * 1.5)));
    this.island.setBeach(this.casK * this.casK * (3 - 2 * this.casK));
    for (const m of this.traps.values()) if (m.userData.playa) m.visible = this.casK > 0.5;
    if (tide || this.casK > 0.97) this.tideK += Math.max(-dt * 0.5, Math.min(dt * 0.42, tide - this.tideK));
    if (Math.abs(this.tideK - tide) < 0.002) this.tideK = tide;
    this.island.setTide(this.tideK * this.tideK * (3 - 2 * this.tideK));
    this.tide = this.tideK;
    if (this.island.sea) this.island.sea.position.y = this.tide * 0.3;
    if (!b) return;
    if (k === 'rebajas') for (const o of b.children) { if (o.userData.tag) o.position.y = o.userData.y + Math.sin(t * 3) * 0.18; else { o.position.y = o.userData.y + Math.sin(t * 2 + o.userData.k) * 0.16; o.rotation.z = Math.sin(t * 1.4 + o.userData.k) * 0.12; } }
  }

  // Lo que le hace la casilla al animal (hundirse, volar, aplastarse…), el vaivén de las tablas y el vuelo del géiser
  poseStep(tk, dt) {
    const p = tk.pose, a = tk.a;
    let y = tk.sq >= 0 && TILES[tk.sq]?.tide !== undefined && this.island.tide.on && tk.hop === 0 ? this.island.tide.bob(tk.sq, this.t) : 0;
    if (tk.air) { const q = tk.air; q.t += dt; const u = q.t / q.d; if (u >= 1) tk.air = null; else y += q.y0 * (q.y0 > 0 ? 1 - u * u : 1 - u); }
    if (tk.smoke > 0) {   // echa humo al salir de la lava
      tk.smoke -= dt; tk.puff = (tk.puff || 0) + dt;
      if (tk.puff > 0.07) { tk.puff = 0; const m = mesh(G.sphere, flat('#5b5566'), [tk.obj.position.x, tk.obj.position.y + 0.9 + a.userData.rig.position.y, tk.obj.position.z], 0.14); m.castShadow = false; this.scene.add(m); this.rings.push({ m, t: 0, v: new THREE.Vector3((Math.random() - 0.5) * 0.8, 3.2, (Math.random() - 0.5) * 0.8) }); }
    }
    if (p) {
      a.position.set(p.off ? p.off.x : 0, y + p.y, p.off ? p.off.z : 0); a.rotation.x = p.rx; a.rotation.z = p.rz; if (p.ry) a.rotation.y = tk.face + p.ry;
      a.scale.set(0.8 * p.sx, 0.8 * p.sy, 0.8 * p.sx); a.visible = !p.hide; tk.posed = true;
      if (p.mood && !tk.emo) { tk.mood = p.mood; tk.moodT = 0.2; }
    } else {
      if (tk.posed) { tk.posed = false; a.rotation.x = a.rotation.z = 0; a.scale.setScalar(0.8); a.visible = true; }
      a.position.set(0, y, 0);
      if (tk.ride?.cat) {   // volteretas en el aire, alrededor de la barriga
        const g = tk.ride.giro || 0, w = tk.ride.w, C = 0.8; a.quaternion.setFromAxisAngle(w, g).multiply((this._qy ||= new THREE.Quaternion()).setFromEuler(new THREE.Euler(0, tk.face, 0)));
        a.position.set(C * w.z * Math.sin(g), C - C * Math.cos(g), -C * w.x * Math.sin(g));
      } else if (tk.cae > 0) { tk.cae = Math.max(0, tk.cae - dt); const k = Math.sin((1 - tk.cae / 0.45) * Math.PI) * 0.34; a.scale.set(0.8 * (1 + k * 0.7), 0.8 * (1 - k), 0.8 * (1 + k * 0.7)); if (!tk.cae) a.scale.setScalar(0.8); }
    }
  }

  // Animaciones que manda cada jugador desde su móvil: bailar, saludar, saltar, girar
  emote(pid, k) {
    const tk = this.tokens.get(pid);
    if (!tk || !['baile', 'saludo', 'salto', 'giro'].includes(k)) return;
    if (tk.emo && tk.emo.k === 'entrada') return;
    if (tk.emo) quieto(tk.a);
    tk.emo = { k, t: 0, b: this.st?.pl.find((p) => p.id === pid)?.ba };
  }
  emoteStep(tk, dt) {
    const e = tk.emo, u = tk.a.userData, suyo = e.k === 'baile' && esBaile(e.b), D = e.k === 'entrada' ? e.d : suyo ? DURA[e.b] : e.k === 'baile' ? 2.4 : 1.6;
    e.t += dt;
    const x = e.t;
    if (suyo) { if (x < D) baila(tk.a, e.b, x, tk.face); else { quieto(tk.a); tk.emo = null; tk.a.rotation.y = tk.face; } return; }
    if (e.k === 'entrada') {
      // Salto de presentación: se agacha, salta dando una vuelta entera y cae aplastándose un poco
      const v = Math.min(1, x / D), A = 0.2, B = 0.78, rig = u.rig;
      let sq = 1;
      if (v < A) { sq = 1 - 0.3 * Math.sin((v / A) * Math.PI / 2); rig.position.y = 0; }
      else if (v < B) {
        const w = (v - A) / (B - A);
        sq = 1 + 0.22 * Math.sin(w * Math.PI);
        rig.position.y = 4 * w * (1 - w) * 1.75;
        tk.a.rotation.y = tk.face + e.dir * Math.PI * 2 * (w * w * (3 - 2 * w));
        u.arms[0].rotation.z = -2.6; u.arms[1].rotation.z = 2.6; u.head.rotation.x = -0.3;
      } else {
        const w = (v - B) / (1 - B);
        rig.position.y = 0; sq = 1 - 0.26 * Math.sin(w * Math.PI) * (1 - w * 0.4);
        if (!e.hit) { e.hit = true; const q = tk.obj.position; this.ringFx(q, e.co, 1); }
        u.arms[0].rotation.z = -2.2 + w; u.arms[1].rotation.z = 2.2 - w;
      }
      rig.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    }
    else if (e.k === 'salto') { u.rig.position.y = Math.abs(Math.sin((x / D) * Math.PI * 3)) * 1.3; u.arms[0].rotation.z = -2.4; u.arms[1].rotation.z = 2.4; }
    else if (e.k === 'saludo') { u.arms[1].rotation.z = 2.5 + Math.sin(x * 14) * 0.45; u.head.rotation.z = Math.sin(x * 7) * 0.15; }
    else if (e.k === 'giro') { tk.a.rotation.y = tk.face + (x / D) * Math.PI * 2; u.rig.position.y = Math.sin((x / D) * Math.PI) * 0.6; }
    else {
      // Baile: balanceo de lado a lado con brazos arriba y medio giro
      tk.a.rotation.y = tk.face + Math.sin(x * 5) * 0.7;
      u.rig.position.y = Math.abs(Math.sin(x * 10)) * 0.25;
      u.rig.rotation.z = Math.sin(x * 5) * 0.18;
      u.arms[0].rotation.z = -1.6 - Math.sin(x * 10) * 0.7; u.arms[1].rotation.z = 1.6 - Math.sin(x * 10) * 0.7;
    }
    if (x >= D) { tk.emo = null; u.rig.rotation.z = 0; tk.a.rotation.y = tk.face; }
  }

  coinBurst(pid, n) {
    const tk = this.tokens.get(pid);
    if (!tk) return;
    for (let i = 0; i < n; i++) {
      const m = this.st && esTorneo(this.st) ? starMesh(0.2) : coinMesh(0.2);
      m.position.copy(tk.obj.position).add(new THREE.Vector3(0, 1.4, 0));
      const a = Math.random() * Math.PI * 2, sp = 1 + Math.random() * 1.6;
      this.scene.add(m);
      this.coins.push({ m, t: -i * 0.05, v: new THREE.Vector3(Math.cos(a) * sp, 5 + Math.random() * 2.5, Math.sin(a) * sp), y0: tk.obj.position.y });
    }
  }

  // Vista del tablero en el móvil: qué hay bajo el dedo, el dado o la flecha de un camino.
  // Se compara en píxeles con un margen generoso (un dedo no es un puntero).
  pickAt(cx, cy) {
    const r = this.canvas.getBoundingClientRect(), cam = this.camera;
    if (!r.width || !r.height) return null;
    cam.updateMatrixWorld();
    const f = (r.height / 2) / Math.tan(rad(cam.fov) / 2), v = new THREE.Vector3();
    let best = null;
    const test = (pos, size, hit) => {
      v.copy(pos).project(cam);
      if (v.z < -1 || v.z > 1) return;
      const x = r.left + (v.x * 0.5 + 0.5) * r.width, y = r.top + (-v.y * 0.5 + 0.5) * r.height;
      const lim = Math.max(42, (size * f / Math.max(1, cam.position.distanceTo(pos))) * 0.7);
      const d = Math.hypot(cx - x, cy - y);
      if (d <= lim && (!best || d / lim < best.q)) best = { q: d / lim, ...hit };
    };
    for (const d of this.dice) test(d.m.position, 1.6, { k: 'die' });
    if (this.routes) for (const o of this.routes.children) if (o.userData.v !== undefined) test(o.position, o.userData.beacon ? 2.6 : 3, { k: 'route', v: o.userData.v, ok: o.userData.ok });
    return best;
  }
  pokeDie() { this.poke = 0.6; }

  clearDice() {
    for (const d of this.dice) this.scene.remove(d.m);
    this.dice = [];
    this.roll = null;
  }

  // El personaje salta, golpea el dado desde abajo y el dado sube girando hasta caer en su número.
  startRoll(st) {
    const tk = this.tokens.get(st.dice.p);
    if (!tk) return;
    const v = st.dice.v;
    while (this.dice.length > v.length) this.scene.remove(this.dice.pop().m);
    if (!this.dice.length) this.addDie();
    this.roll = { t: 0, v, pid: st.dice.p, hit: false };
    tk.jump = 0;
  }

  addDie(off = 0) {
    const m = dado(gradient), k = this.dice.length;
    m.scale.setScalar(0);
    m.rotation.y = 0.5 + k * 2.3;   // cada dado, por una cara distinta
    this.scene.add(m);
    const d = { m, off, up: 0, giro: k % 2 ? Math.PI / 2 : 0, fase: k * 1.7, spin: new THREE.Vector3(9 + Math.random() * 6, 7 + Math.random() * 6, 5 + Math.random() * 6), target: null, grow: 0 };
    this.dice.push(d);
    return d;
  }

  // Sitio de cada dado: hasta tres, en fila; de cuatro a seis, en dos filas. Los del Dado trucado (los tr primeros) van morados y con su número a la vista; los Dados extra (los ex últimos), rosas; los demás, con el diseño de quien tira (da)
  ponDados(n, tr = 0, k = 1, ex = 0, da = '') {
    const a = n > 3 ? Math.ceil(n / 2) : n;
    this.dice.forEach((d, i) => { const f = i < a ? 0 : 1, m = f ? n - a : a, j = f ? i - a : i; d.off = (j - (m - 1) / 2) * SEPARA * k; d.up = f * SEPARA * 1.04; tinte(d.m, i < tr ? 1 : i >= n - ex ? 2 : 0, da); });
  }
  // El número v hacia arriba y un poco volcado hacia la cámara, para que se lea a la primera
  cara(v, giro = 0) { return new THREE.Quaternion().setFromEuler(CARA[v]).premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), this.camAz + giro)).premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(Math.cos(this.camAz), 0, -Math.sin(this.camAz)), 0.46)); }

  updateDice(dt, cur) {
    const st = this.st, t = this.t;
    const idle = st && st.ph === 'ask' && st.pr && ['turn', 'truc'].includes(st.pr.k);
    const rolling = st && st.ph === 'dice' && this.roll;
    if (!idle && !rolling) { if (this.dice.length) this.clearDice(); return; }
    const pid = rolling ? this.roll.pid : cur?.id, tk = this.tokens.get(pid);
    if (!tk) return;
    const po = st.pl.find((p) => p.id === pid)?.po || ''; if (tk.po !== po) { tk.po = po; tk.da = partesPo(po).da; }
    if (!rolling) {
      // Esperando: los dados que se van a tirar (dos, más los que añadan los objetos; uno en la tirada extra de los dobles)
      const n = st.pr.k === 'truc' || st.pr.x ? 1 : Math.max(1, Number(st.pr.n) || 2), tr = st.pr.k === 'truc' ? 1 : st.pr.f?.length || 0;
      while (this.dice.length > n) this.scene.remove(this.dice.pop().m);
      while (this.dice.length < n) this.addDie();
      this.ponDados(n, tr, this.tapDie ? 1.3 : 1, Number(st.pr.e) || 0, tk.da);
      this.dice.forEach((d, i) => { d.fijo = Number(st.pr.f?.[i]) || 0; });
    } else if (!this.dice.length) this.addDie();
    const base = tk.obj.position, H = 3.15;
    if (rolling) {
      const r = this.roll;
      r.t += dt;
      if (!r.hit && r.t >= 0.24) {
        r.hit = true;
        const n = r.v.length;
        while (this.dice.length < n) this.addDie();
        this.ponDados(n, st.dice?.f || 0, 1, Number(st.dice?.e) || 0, tk.da);
        this.dice.forEach((d, i) => { d.target = this.cara(r.v[i], (Math.random() - 0.5) * 0.5); });
      }
    }
    const right = new THREE.Vector3(Math.cos(this.camAz), 0, -Math.sin(this.camAz));
    for (const d of this.dice) {
      vive(d.m, t);
      d.grow = Math.min(1, d.grow + dt * 6);
      d.m.scale.setScalar(d.grow);
      let y = H + Math.sin(t * 2.4 + d.fase) * 0.08;
      if (rolling && this.roll.hit) {
        const u = (this.roll.t - 0.24) / 0.95;
        if (u < 1) {
          y = H + 4 * u * (1 - u) * 2.7;
          const k = 1 - u * 0.55;
          d.m.rotation.x += d.spin.x * dt * k; d.m.rotation.y += d.spin.y * dt * k; d.m.rotation.z += d.spin.z * dt * k;
          if (u > 0.8) d.m.quaternion.slerp(d.target, Math.min(1, dt * 14));
        } else {
          const e = this.roll.t - 0.24 - 0.95;
          y = H + Math.abs(Math.sin(e * 13)) * 0.3 * Math.exp(-e * 5);
          d.m.quaternion.slerp(d.target, Math.min(1, dt * 16));
        }
      } else if (d.fijo && !(this.poke > 0)) d.m.quaternion.slerp(this.cara(d.fijo), Math.min(1, dt * 10));
      else {
        d.m.rotation.y += dt * 1.2; d.m.rotation.x = 0.35; d.m.rotation.z = d.giro + Math.sin(t * 1.3 + d.fase) * 0.2;
        if (this.poke > 0) {   // tocado en el móvil: brinco y giro rápido mientras llega la tirada
          this.poke = Math.max(0, this.poke - dt);
          d.m.rotation.y += dt * 16;
          y += Math.sin((1 - this.poke / 0.6) * Math.PI) * 0.8;
        } else if (this.tapDie) d.m.scale.setScalar(d.grow * (1.25 + Math.sin(t * 7) * 0.1));
      }
      d.m.position.set(base.x + right.x * d.off, base.y + y + d.up, base.z + right.z * d.off);
    }
  }

  update(dt) {
    this.t += dt;
    const t = this.t;
    const st = this.st;
    const cur = st && st.ph !== 'over' && !esTorneo(st) ? st.pl.find((q) => q.id === st.ord[st.cur]) : null;
    this.fx.update(dt);
    for (const tk of this.tokens.values()) {
      if (tk.hop === 0 && tk.queue.length) {
        const q = tk.queue.shift();
        tk.from.copy(tk.obj.position); tk.to.copy(q.to); tk.hop = 0.0001; tk.big = q.big;
        const dx = tk.to.x - tk.from.x, dz = tk.to.z - tk.from.z, dist = Math.hypot(dx, dz);
        if (dist > 0.05) tk.face = Math.atan2(dx, dz);
        tk.arc = q.big ? Math.min(9, 2 + dist * 0.12) : q.arc || 0.45;
        tk.dur = (q.big ? Math.min(2.4, 0.6 + dist * 0.03) : q.dur || 0.24) / (tk.queue.length > 2 ? 1.8 : 1);
      }
      let hop = 0, lift = 0.9, mood = tk.mood;
      if (tk.ride) {
        mood = this.rideStep(tk, dt);
      } else if (tk.hop > 0) {
        tk.hop = Math.min(1, tk.hop + dt / tk.dur);
        tk.obj.position.lerpVectors(tk.from, tk.to, tk.hop);
        if (!tk.big) {
          // En cuestas sube pronto o baja tarde, para no rozar el borde de la casilla
          const dy = tk.to.y - tk.from.y, u = tk.hop;
          tk.obj.position.y = tk.from.y + dy * (dy < 0 ? u * u : 1 - (1 - u) * (1 - u));
        }
        hop = tk.hop; lift = tk.arc / 0.8;
        if (tk.hop >= 1) { tk.hop = 0; tk.base.copy(tk.to); tk.obj.position.copy(tk.to); }
      } else if (tk.jump >= 0) {
        // Salto para golpear el dado
        tk.jump += dt / 0.5;
        hop = Math.min(1, tk.jump); lift = 1.35 / 0.8; mood = 2;
        if (tk.jump >= 1) tk.jump = -1;
      }
      if (tk.hop === 0 && !tk.ride) tk.face = Math.atan2(this.camera.position.x - tk.obj.position.x, this.camera.position.z - tk.obj.position.z);
      tk.a.rotation.y += wrapAng(tk.face - tk.a.rotation.y) * Math.min(1, dt * 8);
      if (tk.moodT > 0) { tk.moodT -= dt; if (tk.moodT <= 0) tk.mood = 0; }
      if (this.tcin && cur && tk === this.tokens.get(cur.id) && !tk.emo && !this.tcin.hop && (performance.now() - this.tcin.t0) / this.tcin.D > 0.3 && !tk.ride && tk.hop === 0) {
        this.tcin.hop = true;
        tk.emo = { k: 'entrada', t: 0, d: Math.min(1.15, this.tcin.D * 0.00052), dir: this.tcin.dir, co: cur.co || '#ffffff' };
        this.onJump?.();
      }
      if (this.cine && this.cine.t > 3.6 && !tk.ride && tk.hop === 0 && !hop) mood = 1;   // saludan cuando llega la cámara
      animateAnimal(tk.a, t, hop, mood, lift);
      if (tk.emo && !tk.ride && tk.hop === 0) this.emoteStep(tk, dt);
      this.poseStep(tk, dt);
      if (tk.esc) { tk.escK = Math.min(1, tk.escK + dt * 2.2); const k = tk.escK, z = 1 + 0.35 * Math.sin(k * Math.PI) * (1 - k); tk.esc.scale.setScalar(1.08 * k * z * (1 + 0.02 * Math.sin(t * 2.4))); tk.esc.position.y = 0.82 + tk.a.position.y; tk.esc.material.uniforms.uT.value = t; }
    }
    this.updateDice(dt, cur);
    this.updateEvent(dt, t);
    this.updateConfetti(dt);
    if (this.routes) for (const m of this.routes.children) {
      if (m.userData.beacon) {
        m.position.y = m.userData.y + Math.abs(Math.sin(t * 4)) * 0.6;
        const k = this.tapRoutes ? (m.userData.ok ? 1.55 + Math.sin(t * 7) * 0.12 : 1.1) : 1;
        m.scale.set(1.5 * k, 1.875 * k, 1);
        continue;
      }
      const w = 0.5 + 0.5 * Math.sin(t * 5 - m.userData.k * 0.7);
      if (m.material.transparent) m.material.opacity = 0.6 + 0.4 * w;
      m.scale.setScalar(m.geometry.type === 'RingGeometry' ? 0.95 + 0.08 * w : 0.32 * (0.8 + 0.4 * w));
    }
    // Flecha del turno (solo cuando no hay dado encima)
    const tkc = cur && this.tokens.get(cur.id);
    // Casillas que le quedan por andar, encima del personaje
    const left = tkc && st.steps > 0 && (st.ph === 'move' || (st.ph === 'ask' && st.pr && (st.pr.k === 'branch' || (st.pr.k === 'shop' && st.pr.pass)))) ? st.steps : 0;
    if (left) {
      this.stepTag.set(left, cur.co || '#ff3d7f');
      const sp = this.stepTag.s;
      sp.visible = true;
      sp.position.set(tkc.obj.position.x, tkc.obj.position.y + 2.75 + tkc.a.userData.rig.position.y * 0.8, tkc.obj.position.z);
      const k = this.stepTag.pop = Math.min(1, (this.stepTag.pop || 0) + dt * 5);
      sp.scale.setScalar(1.25 * (1 + Math.sin(k * Math.PI) * 0.25));
    } else { this.stepTag.s.visible = false; }
    if (tkc && !this.dice.length && !left && !tkc.ride && st.ph !== 'round' && st.ph !== 'tcin') {
      this.marker.visible = true;
      this.marker.position.set(tkc.obj.position.x, tkc.obj.position.y + 2.55 + Math.sin(t * 4) * 0.12 + tkc.a.userData.rig.position.y * 0.8, tkc.obj.position.z);
      this.marker.rotation.y = t * 2;
    } else this.marker.visible = false;
    // Cofre
    if (this.chest.visible) {
      const u = this.chest.userData;
      if (u.pop !== undefined && u.pop < 1) u.pop = Math.min(1, u.pop + dt * 2.2);
      const k = u.pop === undefined ? 1 : u.pop;
      this.chest.scale.setScalar(0.85 * (k < 1 ? k * (1 + Math.sin(k * Math.PI) * 0.35) : 1));
      this.chest.rotation.y = this.camAz + Math.sin(t * 1.5) * 0.25;
      u.lid.rotation.x = -0.75 + Math.sin(t * 3) * 0.12;
    }
    if (this.pot.visible) {
      const u = this.pot.userData;
      if (u.pop !== undefined && u.pop < 1) u.pop = Math.min(1, u.pop + dt * 2.5);
      const k = u.pop === undefined ? 1 : u.pop;
      this.pot.scale.setScalar(1.3 * (1 + Math.sin(k * Math.PI) * 0.3));
      if (u.tag) u.tag.position.y = 1.9 + Math.sin(t * 2.2) * 0.12;
    }
    // Monedas que saltan al ganar
    this.coins = this.coins.filter((c) => {
      c.t += dt;
      if (c.t < 0) { c.m.visible = false; return true; }
      c.m.visible = true;
      c.v.y -= 16 * dt;
      c.m.position.addScaledVector(c.v, dt);
      c.m.rotation.y += dt * 12; c.m.rotation.x += dt * 5;
      if (c.t > 1 || c.m.position.y < c.y0 + 0.1) { this.scene.remove(c.m); return false; }
      return true;
    });
    // Textos flotantes
    this.reacts = this.reacts.filter((r) => {
      r.t += dt;
      const k = Math.min(1, r.t * 5), p = r.tk.obj.position;
      r.s.position.set(p.x, p.y + 2.7 + r.t * 0.7, p.z);
      r.s.scale.setScalar(1.7 * (k < 1 ? k * (1 + Math.sin(k * Math.PI) * 0.45) : 1));
      if (r.s.userData.wide) r.s.scale.x *= 3.2;
      r.s.material.opacity = Math.min(1, Math.max(0, (2.4 - r.t) / 0.6));
      if (r.t > 2.4) { this.scene.remove(r.s); r.s.material.dispose(); return false; }
      return true;
    });
    this.floats = this.floats.filter((f) => {
      f.t += dt;
      f.s.position.y += dt * 0.9;
      f.s.material.opacity = Math.max(0, 1 - Math.max(0, f.t - 1.1) / 0.7);
      if (f.t > 1.8) { this.scene.remove(f.s); f.s.material.map.dispose(); f.s.material.dispose(); return false; }
      return true;
    });
    this.rings = this.rings.filter((q) => {
      q.t += dt;
      const D = q.ring ? 0.75 : 0.85, k = q.t / D;
      if (q.ring) { q.m.scale.setScalar(0.7 + k * 2.3); q.m.material.opacity = 0.95 * (1 - k); }
      else { q.v.y -= 11 * dt; q.m.position.addScaledVector(q.v, dt); q.m.scale.setScalar(0.12 * Math.max(0, 1 - k)); }
      if (k < 1) return true;
      this.scene.remove(q.m); if (q.ring) q.m.geometry.dispose(); q.m.material.dispose(); return false;
    });
    this.updateCamera(dt, cur);
    this.fadeSigns(dt, cur);
    this.clearGates(dt, cur);
    // Plano cercano según la distancia: vista de lejos, las piezas casi pegadas (tapas, aros e iconos de las casillas)
    // se pisaban entre sí y parpadeaban; así la profundidad tiene precisión de sobra.
    const near = Math.max(0.5, Math.min(10, this.camera.position.distanceTo(this.camTarget) * 0.06));
    if (Math.abs(near - this.camera.near) > this.camera.near * 0.03) { this.camera.near = near; this.camera.updateProjectionMatrix(); }
    if (this.shk) {
      const s = this.shk; s.t -= dt;
      const a = s.a * Math.max(0, s.t / 0.45);
      this.camera.position.x += (Math.random() - 0.5) * a; this.camera.position.y += (Math.random() - 0.5) * a;
      if (s.t <= 0) this.shk = null;
    }
    this.wetLook(this.island.update(t, this.camAz, this.camera));
  }

  // Bajo el agua cambian el fondo y la niebla (y no se dibuja lo que queda lejos, que no se ve)
  wetLook(on) {
    if (on === this.isWet) return;
    this.isWet = on;
    const f = this.scene.fog;
    if (on) { this.deepBg ||= new THREE.Color('#1d84b5'); f.near = 10; f.far = 62; } else this.scene.background = null;   // el color, según la hora, en pinta()
    this.camera.far = on ? 78 : 700;
    this.camera.updateProjectionMatrix();
  }
  // Cuánto se mete la cámara bajo el agua según lo hondo que esté lo que mira (0 a 1)
  dive(y) { return smooth(-1.6, -5.2, y); }

  // Bajada en tirolina: sube al cable, se desliza colgado de la polea y cae en la salida.
  rideStep(tk, dt) {
    const r = tk.ride, [pa, pb] = this.island.zip, HANG = ZIP_HANG;
    if (r.cat) return this.vueloStep(tk, dt);
    const T1 = 0.55, T2 = 2.2, T3 = 0.8;
    r.t += dt;
    const dir = new THREE.Vector3().subVectors(pb, pa), u2 = dir.clone().normalize().multiplyScalar(2);
    const p = tk.obj.position, a0 = pa.clone().add(u2), b0 = pb.clone().sub(u2);
    a0.y -= HANG; b0.y -= HANG;
    let onCable = false;
    if (r.t < T1) {
      const u = r.t / T1;
      p.lerpVectors(r.from, a0, u * u * (3 - 2 * u));
      p.y += Math.sin(u * Math.PI) * 1.2;
      tk.face = Math.atan2(dir.x, dir.z);
    } else if (r.t < T1 + T2) {
      const u = (r.t - T1) / T2, e = u < 0.75 ? 0.5 * (u / 0.75) ** 2 * 1.5 : 1 - 0.5 * ((1 - u) / 0.25) ** 2 * 0.5;
      p.lerpVectors(a0, b0, Math.min(1, e));
      p.y -= Math.sin(u * Math.PI) * 0.35;
      onCable = true;
    } else if (r.t < T1 + T2 + T3) {
      const u = (r.t - T1 - T2) / T3;
      p.lerpVectors(b0, r.to, u);
      p.y += Math.sin(u * Math.PI) * 1.1;
    } else {
      tk.ride = null; tk.base.copy(r.to); p.copy(r.to);
      this.trolley.visible = false;
      return 1;
    }
    this.trolley.visible = onCable;
    if (onCable) {
      this.trolley.position.set(p.x, p.y + HANG, p.z);
      this.trolley.rotation.y = Math.atan2(dir.x, dir.z) + Math.PI / 2;
      tk.a.rotation.z = Math.sin(this.t * 7) * 0.06;
    } else tk.a.rotation.z = 0;
    return 2;
  }

  // La catapulta lo suelta: sale desde donde lo ha dejado la cuchara y sube lo bastante para no rozar el monte
  despega(tk, to) {
    const p = tk.pose, from = tk.obj.position.clone(); if (p) { from.y += p.y; if (p.off) { from.x += p.off.x; from.z += p.off.z; } }
    this.fx.release(tk); tk.queue = []; tk.hop = 0; tk.jump = -1; if (tk.emo) { quieto(tk.a); tk.emo = null; }
    const d = Math.hypot(to.x - from.x, to.z - from.z); let h = Math.min(11, 5 + d * 0.13);
    for (let k = 1; k < 12; k++) { const u = k / 12, sue = ground(from.x + (to.x - from.x) * u, from.z + (to.z - from.z) * u) + 2.4 - (from.y + (to.y - from.y) * u); if (u > 0.12 && u < 0.88) h = Math.max(h, Math.min(24, sue / (4 * u * (1 - u)))); }
    tk.ride = { cat: 1, t: 0, from, to: to.clone(), h, w: new THREE.Vector3(to.z - from.z, 0, from.x - to.x).normalize(), az: 0 };
    let x = to.z - from.z, z = from.x - to.x; const m = from.clone().lerp(to, 0.5), v = this.azFor(m); if (Math.sin(v) * x + Math.cos(v) * z < 0) { x = -x; z = -z; }
    tk.ride.az = v + wrapAng(Math.atan2(x, z) - v) * 0.6;   // la cámara lo sigue de lado
  }
  vueloStep(tk, dt) {
    const r = tk.ride, D = 1.72; r.t += dt;
    const u = Math.min(1, r.t / D), p = tk.obj.position; p.lerpVectors(r.from, r.to, u); p.y += 4 * u * (1 - u) * r.h;
    tk.face = Math.atan2(r.to.x - r.from.x, r.to.z - r.from.z); r.giro = u * Math.PI * 4;
    if (u < 1) return 2;
    tk.ride = null; tk.base.copy(r.to); p.copy(r.to); tk.a.rotation.set(0, tk.face, 0); tk.cae = 0.45;
    this.ringFx(r.to, '#e8dcc6', 1); this.shake(0.55); this.fx.sound?.('kbonk');
    return 2;
  }

  // Ángulo desde el que mirar un punto: desde el sur, salvo en el volcán, donde la cámara lo rodea por fuera.
  azFor(p) { return viewAz(p.x, p.z); }

  // Cámara libre (móvil, «Ver tablero»): arrastrar para moverse y pellizcar para acercar
  freeCam(on) {
    if (!on) { this.free = null; return; }
    this.free = { target: this.camTarget.clone(), dist: Math.max(12, Math.min(this.camDist, 90)), az: this.camAz, el: Math.max(this.camEl, rad(38)) };
  }
  panBy(dx, dy) {
    const f = this.free; if (!f) return;
    const k = f.dist * 0.0022, s = Math.sin(f.az), c = Math.cos(f.az);
    f.target.x += (-dx * c - dy * s) * k;
    f.target.z += (dx * s - dy * c) * k;
    f.target.x = Math.max(-70, Math.min(70, f.target.x)); f.target.z = Math.max(-70, Math.min(70, f.target.z));
    f.target.y = Math.max(-6, ground(f.target.x, f.target.z));
  }
  zoomBy(m) { const f = this.free; if (f) f.dist = Math.max(7, Math.min(110, f.dist * m)); }
  rotateBy(da) { const f = this.free; if (f) f.az += da; }

  // Por dónde va la cámara en la cinemática de turno: u de 0 a 1. Devuelve posición, objetivo, distancia y ángulos.
  turnCam(c, base, portrait, u) {
    const S = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
    const az1 = this.azFor(base), P = portrait ? 1.3 : 1, near = c.D < 1600 ? 9 : 7.2, inn = S(u / 0.42), out = S((u - 0.66) / 0.34);
    const close = new THREE.Vector3(base.x, base.y + 1.35, base.z), wide = new THREE.Vector3(base.x, base.y + 3.2, base.z);
    const t = new THREE.Vector3().lerpVectors(c.from.p, close, inn).lerp(wide, out);
    // Si viene de lejos, sube por el camino para no atravesar la montaña ni los árboles
    const far = Math.min(1, c.from.p.distanceTo(close) / 60), arc = Math.sin(Math.min(1, u / 0.42) * Math.PI), wet = this.dive(base.y);
    const d = c.from.d + (near * P - c.from.d) * inn + (14.5 * P - near * P) * out + arc * far * 16;
    const elOut = rad(31) + (rad(9) - rad(31)) * wet, elIn = rad(c.el ?? 15);
    const e = c.from.e + (elIn - c.from.e) * inn + (elOut - elIn) * out + arc * far * 0.35;
    const a = az1 + c.dir * (c.sweep ?? 2.5) * (1 - S(u / 0.94)), h = Math.cos(e) * d;
    const x = t.x + Math.sin(a) * h, z = t.z + Math.cos(a) * h;
    return { t, d, e, a, p: new THREE.Vector3(x, Math.max(t.y + Math.sin(e) * d, ground(x, z) + 1.1), z) };
  }
  // Antes de empezar se recorre el camino de la cámara de mentira, se elige la vuelta con menos estorbos y se apunta
  // qué árboles, tiendas o postes hay que quitar de en medio (y cuándo) para que nunca se vea la cámara atravesándolos.
  planTurn(c, base, portrait) {
    const N = 28, props = this.island.props, ray = new THREE.Ray(), hit = new THREE.Vector3(), box = new THREE.Box3(), wet = this.dive(base.y) > 0.3;
    if (this.hidden) for (const h of this.hidden) this.island.hideProp(h.p, false);
    const quickT = c.D < 1600, full = quickT ? 1.5 : 2.5;
    const trial = (dir, sweep, el) => {
      const q = { D: c.D, from: c.from, dir, sweep, el }, seen = new Map(), lift = [];
      const pts = Array.from({ length: N + 1 }, (_, i) => this.turnCam(q, base, portrait, i / N));
      const near = props.filter((p) => pts.some((o) => Math.abs((p.box.min.x + p.box.max.x) / 2 - o.p.x) < 13 && Math.abs((p.box.min.z + p.box.max.z) / 2 - o.p.z) < 13));
      pts.forEach((o, i) => {
        // El terreno tampoco puede quedar delante
        let up = 0;
        if (!wet) for (const k of [0.35, 0.55, 0.75, 0.92]) { const x = o.t.x + (o.p.x - o.t.x) * k, z = o.t.z + (o.p.z - o.t.z) * k, need = ground(x, z) + 0.7 - (o.t.y + (o.p.y - o.t.y) * k); if (need > 0) up = Math.max(up, need / k); }
        lift.push(Math.min(up, 14));
        const from = o.p.clone(); from.y += Math.min(up, 14);
        const see = o.t.clone().sub(from), len = see.length(); ray.set(from, see.normalize());
        const segD = (q) => { const dx = q.x - from.x, dy = q.y - from.y, dz = q.z - from.z, k = dx * ray.direction.x + dy * ray.direction.y + dz * ray.direction.z; return k < -0.6 || k > len - 1.2 ? 9 : Math.sqrt(Math.max(0, dx * dx + dy * dy + dz * dz - k * k)); };
        for (const p of near) {
          if (p.pts) { if (p.pts.some((q) => segD(q) < p.rad || q.distanceToSquared(from) < 1.4)) { const r = seen.get(p) || [i, i]; r[1] = i; seen.set(p, r); } continue; }
          box.copy(p.box).expandByScalar(0.55);
          if (!box.containsPoint(from) && !(ray.intersectBox(box, hit) && hit.distanceTo(from) < len - 1.3)) continue;
          const r = seen.get(p) || [i, i]; r[1] = i; seen.set(p, r);
        }
      });
      return { q, seen, lift, cost: seen.size + lift.reduce((m, x) => Math.max(m, x), 0) * 0.8 + (full - sweep) * 0.9 + (el - 15) * 0.05 };
    };
    let best = null;
    for (const [sw, el] of wet ? [[0.8, 13]] : [[full, 15], [full * 0.62, 20], [full * 0.36, 26]]) {
      for (const dir of [c.dir, -c.dir]) { const r = trial(dir, sw, el); if (!best || r.cost < best.cost - 0.01) best = r; }
      if (best.cost < 1.2) break;
    }
    Object.assign(c, { plan: true, dir: best.q.dir, sweep: best.q.sweep, el: best.q.el });
    // Subidas suaves: se ensancha y se difumina
    let l = best.lift.map((_, i, a) => Math.max(...a.slice(Math.max(0, i - 2), i + 3)));
    for (let k = 0; k < 3; k++) l = l.map((v, i, a) => (i === 0 || i === a.length - 1 ? v : (a[i - 1] + v * 2 + a[i + 1]) / 4));
    c.lift = l;
    c.hide = [...best.seen].map(([p, [a, b]]) => ({ p, a: (a - 2.5) / N, b: b >= N || (p.pts && b > N * 0.35) ? 9 : (b + 2) / N }));
    this.hidden = c.hide; this.hidFor = this.st?.ord?.[this.st.cur];
  }

  // Los dos arcos de entrada al túnel se quitan mientras tapen al animal que juega
  clearGates(dt, cur) {
    const tk = cur && this.tokens.get(cur.id);
    if (this.tcin || this.hidden || !tk) return;
    const a = this.camera.position, b = this._gv ||= new THREE.Vector3(); b.copy(tk.obj.position); b.y += 1.1;
    const d = this._gd ||= new THREE.Vector3(); d.copy(b).sub(a); const L = d.length(); d.divideScalar(L);
    for (const p of this.island.props) {
      if (!p.pts || p.rad < 0.8) continue;
      const hit = this.st?.ph !== 'over' && p.pts.some((q) => { const x = q.x - a.x, y = q.y - a.y, z = q.z - a.z, k = x * d.x + y * d.y + z * d.z; return k > 0 && k < L - 0.9 && x * x + y * y + z * z - k * k < 1.45; });
      p.hold = hit ? 0.5 : Math.max(0, (p.hold || 0) - dt);
      this.island.hideProp(p, p.hold > 0);
    }
  }

  // Los carteles se apagan si la cámara los tiene encima o tapan al animal que juega
  fadeSigns(dt, cur) {
    const tk = cur && this.tokens.get(cur.id), cam = this.camera, tanV = Math.tan(rad(cam.fov) / 2), v = this._sv ||= new THREE.Vector3(), w = this._sw ||= new THREE.Vector3();
    cam.updateMatrixWorld();
    if (tk) { w.copy(tk.obj.position); w.y += 1.3; }
    const dT = tk ? cam.position.distanceTo(w) : 0;
    if (tk) w.project(cam);
    for (const s of this.island.labels.children) {
      const d = cam.position.distanceTo(s.position), part = s.scale.x / Math.max(0.1, 2 * tanV * cam.aspect * d);   // parte del ancho de la pantalla que ocupa
      let op = this.st?.ph === 'over' ? 0 : 1 - smooth(0.24, 0.36, part);
      if (tk && d < dT + 1 && op > 0) { v.copy(s.position).project(cam); if (v.z < 1 && Math.abs(v.x - w.x) < part + 0.1 && Math.abs(v.y - w.y) < part * cam.aspect * 0.25 + 0.34) op = 0; }
      const m = s.material; m.opacity += (op - m.opacity) * Math.min(1, dt * 9);
      s.visible = m.opacity > 0.02;
    }
  }

  updateCamera(dt, cur) {
    if (this.free) {
      const f = this.free, k = Math.min(1, dt * 10);
      this.camTarget.lerp(f.target, k);
      this.camDist += (f.dist - this.camDist) * k;
      this.camEl += (f.el - this.camEl) * k;
      this.camAz += wrapAng(f.az - this.camAz) * k;
      const h = Math.cos(this.camEl) * this.camDist;
      this.camera.position.set(this.camTarget.x + Math.sin(this.camAz) * h, this.camTarget.y + Math.sin(this.camEl) * this.camDist, this.camTarget.z + Math.cos(this.camAz) * h);
      this.camera.lookAt(this.camTarget);
      return;
    }
    const asp = this.camera.aspect, st = this.st, t = this.t;
    const tanV = Math.tan(rad(this.camera.fov) / 2);
    const portrait = asp < 0.9;
    // Cinemática de inicio: la cámara sobrevuela la isla girando y baja hasta los jugadores en la salida
    if (this.cine) {
      const c = this.cine;
      c.t = (performance.now() - c.t0) / 1000;   // tiempo real: en dispositivos lentos no se queda a medias
      const u = Math.min(1, c.t / 6.4), e = u * u * (3 - 2 * u), far = Math.min(230, Math.max(52 / tanV, 84 / (tanV * asp)) * 0.82);
      const end = this.tilePos(0).add(new THREE.Vector3(0, 1.5, 0.8)), azEnd = this.azFor(end);
      this.camTarget.lerpVectors(new THREE.Vector3(2, 5, -2), end, Math.pow(e, 1.5));
      this.camDist = far + (17 * (portrait ? 1.3 : 1) - far) * Math.pow(e, 0.8);
      this.camEl = rad(54) + (rad(24) - rad(54)) * e;
      this.camAz = azEnd + (1 - e) * 2.7;
      const h = Math.cos(this.camEl) * this.camDist;
      this.camera.position.set(this.camTarget.x + Math.sin(this.camAz) * h, this.camTarget.y + Math.sin(this.camEl) * this.camDist, this.camTarget.z + Math.cos(this.camAz) * h);
      this.camera.lookAt(this.camTarget);
      this.lastCur = cur ? cur.id : this.lastCur; this.pull = 0;
      return;
    }
    // Cinemática de cada turno: la cámara llega hasta el animal, le da una vuelta de cerca mientras salta y se abre para el dado
    const tkT = this.tcin && cur && this.tokens.get(cur.id);
    if (tkT && !tkT.ride) {
      const c = this.tcin, u = Math.min(1, (performance.now() - c.t0) / c.D);
      if (!c.plan) this.planTurn(c, tkT.base, portrait);
      const q = this.turnCam(c, tkT.base, portrait, u);
      const i = u * (c.lift.length - 1), k = Math.floor(i), up = c.lift[k] + ((c.lift[k + 1] ?? c.lift[k]) - c.lift[k]) * (i - k);
      this.camTarget.copy(q.t); this.camDist = q.d; this.camEl = q.e; this.camAz = q.a;
      this.camera.position.copy(q.p); this.camera.position.y += up;
      this.camera.lookAt(this.camTarget);
      for (const h of c.hide) this.island.hideProp(h.p, u >= h.a && u <= h.b);
      this.lastCur = cur.id; this.pull = 0;
      return;
    }
    // Lo que se ha quitado de en medio vuelve cuando el animal echa a andar
    if (this.hidden && !(cur && this.hidFor === cur.id && st && (st.ph === 'ask' || st.ph === 'dice'))) { for (const h of this.hidden) this.island.hideProp(h.p, false); this.hidden = null; }
    let target = new THREE.Vector3(2, 3, -2), dist = Math.max(52 / tanV, 84 / (tanV * asp)), az = t * 0.05, el = rad(40), speed = 2.2;
    if (!st) {
      if (this.lobbyClose) { target = this.tilePos(0).add(new THREE.Vector3(0, 1, 1)); dist = 15; az = Math.sin(t * 0.25) * 0.3; el = rad(32); }
    } else if (st.ph === 'over' && st.win && this.island.podium) {
      // Apaisado: el podio a la izquierda y sitio para la clasificación a la derecha. En vertical, el podio arriba y la clasificación debajo.
      const P = this.island.podium, half = tanV * asp, c4 = st.pl.length > 3 ? 1.2 : 0;   // con cuatro, el último podio va más a la derecha
      az = P.ry + Math.sin(t * 0.25) * (portrait ? 0.3 : 0.16); el = rad(13); speed = 1.6;
      dist = portrait ? Math.max(15, (c4 ? 6.8 : 5.6) / half) / 1.3 : Math.max(15.5, (c4 ? 10.8 : 10.2) / half);
      const side = c4 + (portrait || this.solo ? 0 : dist * half * 0.47);   // solo: sin clasificación al lado (el Taller)
      target = new THREE.Vector3(P.x + Math.cos(az) * side, ground(P.x, P.z) + (portrait && !this.solo ? 2.3 - dist * 1.3 * tanV * 0.42 : 2.5), P.z - Math.sin(az) * side);
    } else if (st.ph === 'msg' && st.msg && (st.msg.k === 'isle' || st.msg.k === 'precios')) {
      // Evento de la isla o subida de precios: la cámara enseña lo que está pasando
      const e = st.msg.k === 'precios' ? 'rebajas' : st.msg.e;
      if (this.isleN !== st.msg.n) { this.isleN = st.msg.n; this.isleT = t; }
      const q = t - this.isleT;
      if (e === 'volcan') {
        // Primero el cráter y luego la zona donde caen las bolas, para ver cómo salen los charcos
        const near = st.ev?.a?.length && cur ? st.ev.a.map((i) => this.tilePos(i)).sort((a, b) => a.distanceToSquared(this.tilePos(cur.pos)) - b.distanceToSquared(this.tilePos(cur.pos)))[0] : null;
        if (q < 1.3 || !near) { target = this.crater().multiplyScalar(0.6); target.y = 6; dist = q < 1.3 ? 46 : 92; az = this.azFor(this.crater()) + q * 0.09; el = rad(q < 1.3 ? 26 : 44); speed = q < 1.3 ? 3.5 : 1.6; }
        else { target = near; dist = 40; az = this.azFor(near) - 0.25 + q * 0.07; el = rad(46); speed = 3; }
      }
      else if (e === 'marea') { target = this.tilePos(9); target.y = 0.5; dist = 44 + q * 2; az = this.azFor(target) - 0.35 + q * 0.12; el = rad(33); speed = 3; }
      else if (e === 'noche') { target = this.tilePos(8); target.y = 5 + Math.min(1, q / 3) * 1.5; dist = 40 - q * 1.2; az = this.azFor(target) + 0.5 - q * 0.1; el = rad(17); speed = 1.9; }   // el cielo, con la luna y los faroles encendidos
      else if (e === 'niebla') { target = cur ? this.tilePos(cur.pos) : this.tilePos(6); target.y += 1; dist = 33 - Math.min(9, q * 2.4); az = this.azFor(target) - 0.3 + q * 0.1; el = rad(27); speed = 2.4; }
      else if (e === 'sismo') { const v = cur && q > 1.7 ? this.tilePos(cur.pos) : this.crater().multiplyScalar(0.6); target = v; if (!(cur && q > 1.7)) target.y = 5; dist = cur && q > 1.7 ? 34 : 60; az = this.azFor(target) - 0.2 + q * 0.09; el = rad(cur && q > 1.7 ? 47 : 40); speed = 3; }
      else if (e === 'desfile') { const v = this.vivo.cerca(cur ? this.tilePos(cur.pos) : this.tilePos(6)); target = v ? v.clone() : this.tilePos(6); target.y += 0.8; dist = q < 3 ? 15 - q * 0.5 : 27; az = this.azFor(target) - 0.45 + q * 0.13; el = rad(q < 3 ? 29 : 42); speed = 3; }
      else if (e === 'kr') {
        // Primero la casilla que tiembla (si lo ha despertado alguien) y luego el mar, de donde sale
        const i = st.msg.i, w = i === undefined ? 0 : SALE.espera;
        if (q < w) { target = this.tilePos(i); target.y += 0.9; dist = 17 - q * 2.4; az = this.azFor(target) - 0.3 + q * 0.12; el = rad(33); speed = 5; }
        else { const u = q - w; target = new THREE.Vector3(SALE.x, u < 0.8 ? 2 : 3.6, SALE.z); dist = u < 0.8 ? 46 : 45 - Math.min(5, u * 1.1); az = 0.42 - u * 0.055; el = rad(u < 0.8 ? 14 : 8); speed = 4.4; }
      }
      else if (e === 'rebajas') { const v = this.island.shops[0]; target = new THREE.Vector3(v.x, v.y - (st.msg.k === 'precios' ? 3.4 : 0), v.z); dist = q < 2.6 ? 21 : 78; az = this.azFor(target) - 0.3 + q * 0.12; el = rad(q < 2.6 ? 26 : 48); speed = 3; }
      else { target = this.tilePos(6); target.y = 3; dist = 62 + q * 4; az = this.azFor(target) + q * 0.1; el = rad(38); speed = 2.6; }
      this.pull = 0;
    } else if (st.ph === 'msg' && st.msg && st.msg.k === 'recta') {
      // Recta final: el volcán echando humo y, luego, la isla entera con el cielo rojo
      if (this.isleN !== st.msg.n) { this.isleN = st.msg.n; this.isleT = t; }
      const q = t - this.isleT; target = this.crater().multiplyScalar(0.6); target.y = q < 2.2 ? 11 : 8; dist = q < 2.2 ? 50 : 84; az = this.azFor(this.crater()) - 0.3 + q * 0.11; el = rad(q < 2.2 ? 17 : 27); speed = q < 2.2 ? 3.5 : 1.8; this.pull = 0;
    } else if (esTorneo(st)) {
      // Torneo: de cerca, con los animales en fila
      target = this.tilePos(0).add(new THREE.Vector3(0, portrait ? 0.4 : -0.1, 0.4)); dist = Math.max(10.5, (0.9 + st.pl.length * 0.78) / (tanV * asp)) / (portrait ? 1.3 : 1); az = Math.sin(t * 0.22) * 0.3; el = rad(15); speed = 2.4; this.pull = 0;
    } else if (cur && this.tokens.get(cur.id)) {
      const tk = this.tokens.get(cur.id);
      if (this.lastCur !== cur.id) { this.lastCur = cur.id; this.pull = 1; }
      target = tk.obj.position.clone();
      az = this.azFor(target);
      const k = st.pr?.k;
      if (tk.ride?.cat) { az = tk.ride.az; target.y += 0.4; dist = 25; el = rad(27); speed = 7; }
      else if (tk.ride) {
        // De lado respecto al cable, mirando desde el sur
        const [pa, pb] = this.island.zip;
        let px = pb.z - pa.z, pz = pa.x - pb.x;
        if (pz < 0) { px = -px; pz = -pz; }
        az = Math.atan2(px, pz); target.y += 0.6; dist = 20; el = rad(24); speed = 7;
      } else if (st.ph === 'dice' || (st.ph === 'ask' && ['turn', 'truc', 'target', 'swap'].includes(k))) { target.y += 3.2; dist = 14.5; el = rad(31); }
      else if (st.ph === 'ask' && k === 'branch') { target.y += 0.5; dist = 27; el = rad(58); }
      else if (st.ph === 'move') { target.y += 1; dist = 18; el = rad(47); speed = 3; }
      else if (st.ph === 'round') { target.y += 1; dist = 30; el = rad(50); }
      else if (st.ph === 'msg' && st.msg?.sq) { target.copy(tk.base); target.y += st.msg.sq === 'Y' ? 2.6 : 1.1; dist = st.msg.sq === 'Y' ? 15 : 12.2; el = rad(33); speed = 3; }   // de cerca para ver lo que hace la casilla
      else { target.y += 1.2; dist = 15; el = rad(42); }
      if (this.follow === 'follow') dist *= 1.1;
      // En el túnel la cámara baja con el animal y se queda bajo el agua, casi a su altura
      const w = this.dive(tk.obj.position.y);
      if (w > 0) { el += (rad(st.ph === 'dice' || k === 'turn' ? 9 : st.ph === 'move' ? 13 : 12) - el) * w; dist += (Math.min(dist, 14.5) - dist) * w; target.y -= (st.ph === 'dice' || k === 'turn' ? 1.3 : 0.2) * w; }
      dist += this.pull * 22 * (1 - w);
      this.pull = Math.max(0, this.pull - dt * 0.9);
    }
    if (portrait) dist *= 1.3;
    // Vista general (inicio): en pantallas verticales no se aleja tanto que la niebla tape la isla
    if (!st && !this.lobbyClose) dist = Math.min(dist, 235);
    const k = Math.min(1, dt * speed);
    this.camTarget.lerp(target, k);
    this.camDist += (dist - this.camDist) * Math.min(1, dt * 2);
    this.camEl += (el - this.camEl) * Math.min(1, dt * 2);
    this.camAz += wrapAng(az - this.camAz) * Math.min(1, dt * 1.6);
    const h = Math.cos(this.camEl) * this.camDist, cx = this.camTarget.x + Math.sin(this.camAz) * h, cz = this.camTarget.z + Math.cos(this.camAz) * h;
    let cy = this.camTarget.y + Math.sin(this.camEl) * this.camDist;
    if (this.camTarget.y < -1) cy = Math.max(cy, ground(cx, cz) + 1.2);
    // No se queda a ras de la superficie: o por encima o por debajo
    if (this.camTarget.y < -1 && Math.abs(cy) < 0.7) cy = cy < 0.1 ? -0.7 : 0.7;
    this.camera.position.set(cx, cy, cz);
    this.camera.lookAt(this.camTarget);
  }

  dispose() { this.alive = false; this.ro.disconnect(); this.renderer.dispose(); }
}

function adjacent(a, b) {
  return TILES[a].nx.includes(b) || TILES[b].nx.includes(a);
}

// ---------- Vista previa del editor ----------
export class Preview {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, MANO ? Math.max(1.5, CAL.dpr) : 1.5));
    this.effect = new Contorno(this.renderer, { defaultThickness: 0.005, defaultColor: [0.11, 0.1, 0.23] });
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    this.camera.position.set(0, 1.75, 7.5);   // con sitio por arriba: ni el gorro más alto se sale al saltar
    this.camera.lookAt(0, 1.42, 0);
    this.scene.add(new THREE.HemisphereLight('#ffffff', '#9ab8d0', 1.8));
    const sun = new THREE.DirectionalLight('#fff6e0', 2);
    sun.position.set(-3, 6, 5);
    this.scene.add(sun);
    this.plato = new THREE.Group(); this.scene.add(this.plato);   // gira entero (animal y podio): así la luz siempre le da de frente
    this.base = mesh(G.cyl, toon('#ffffff'), [0, -0.1, 0], [1.1, 0.2, 1.1]);
    this.plato.add(this.base);
    this.v = null;   // girar y acercarse con el dedo (mano)
    this.podio = null; this.lejos = 0; this.sube = -0.42;   // lejos: 0 solo el animal · 1 el podio entero (o el dado, que va por encima: sube)
    this.dado = null; this.da = '';
    this.baile = ''; this.bt = 0;
    this.animal = null;
    this.key = '';
    this.t = 0;
    this.alive = true;
    this.cheer = 0;
    let last = performance.now();
    const loop = (now) => {
      if (!this.alive) return;
      requestAnimationFrame(loop);
      if (!this.canvas.getClientRects().length) { last = now; return; }
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      this.t += dt;
      const r = canvas.getBoundingClientRect();
      if (r.width && (this.w !== r.width || this.h !== r.height)) {
        this.w = r.width; this.h = r.height;
        this.renderer.setSize(r.width, r.height, false);
        const asp = r.width / r.height;
        // En lienzos altos y estrechos se abre el campo de visión para que el animal quepa a lo ancho
        this.camera.fov = asp < 0.8 ? THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(15)) * 0.8 / asp)) : 30;
        this.camera.aspect = asp; this.camera.updateProjectionMatrix();
      }
      const v = this.v, vai = Math.sin(this.t * 0.7) * (v ? v.vai : 1);
      if (this.animal) {
        this.animal.rotation.y = vai * 0.6;
        if (this.cheer > 0) this.cheer -= dt;
        animateAnimal(this.animal, this.t, this.cheer > 0 ? (this.cheer % 0.5) * 2 : 0, this.cheer > 0 ? 1 : 0, 0.5);
        if (this.baile) { this.bt += dt; baila(this.animal, this.baile, this.bt, vai * 0.25); }
      }
      this.podio?.userData.tic(this.t);
      if (this.dado) ruedaDado(this, dt);
      const lj = (this.podio && this.ver) || this.dado ? 1 : 0;
      if (lj) this.sube = this.dado ? 0.62 : -0.42;
      if (lj !== this.lejos || v) {
        this.lejos += Math.sign(lj - this.lejos) * Math.min(Math.abs(lj - this.lejos), dt * 3);
        const k = this.lejos;
        if (v) {
          const s = 1 - Math.exp(-dt * 13);
          for (const q of ['yaw', 'el', 'z', 'y']) v[q] += (v.fin[q] - v[q]) * s;
          v.vai += ((v.suelto ? 1 : 0) - v.vai) * s;
          this.plato.rotation.y = v.yaw;
          const y = 1.42 + this.sube * k + v.y, d = (7.51 + 2.15 * k) * v.z, el = 0.044 + 0.07 * k + v.el;
          this.camera.position.set(0, y + Math.sin(el) * d, Math.cos(el) * d); this.camera.lookAt(0, y, 0);
        } else { this.camera.position.set(0, 1.75 + (this.sube + 0.77) * k, 7.5 + 2.1 * k); this.camera.lookAt(0, 1.42 + this.sube * k, 0); }
      }
      this.effect.render(this.scene, this.camera);
    };
    requestAnimationFrame(loop);
  }
  /** Con un dedo se gira y se mira desde arriba o desde abajo; con dos (o con la rueda del ratón) se acerca y se aleja; con dos toques, vuelve al principio. */
  mano() {
    if (this.v) return this;
    const v = this.v = { yaw: 0, el: 0, z: 1, y: 0, vai: 1, suelto: true, fin: { yaw: 0, el: 0, z: 1, y: 0 } }, F = v.fin, c = this.canvas, P = new Map();
    c.style.touchAction = 'none'; c.style.cursor = 'grab';
    let d0 = 0, m0 = 0, mov = 0, ult = 0;
    // Acercarse hacia el punto que se toca: lo que hay debajo de los dedos se queda donde está
    const acerca = (k, cy) => {
      const r = c.getBoundingClientRect(), z = Math.max(0.3, Math.min(1.45, F.z * k)), s = r.height ? 0.5 - (cy - r.top) / r.height : 0;
      F.y = Math.max(-1.5, Math.min(1.5, F.y + s * 4.02 * (F.z - z))); F.z = z; v.suelto = false;
      if (z > 1) F.y *= 0.8;
    };
    const dos = () => { const [a, b] = [...P.values()]; return [Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), (a.y + b.y) / 2]; };
    c.addEventListener('pointerdown', (e) => {
      try { c.setPointerCapture(e.pointerId); } catch { /* */ }
      if (!P.size) mov = 0;
      P.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (P.size === 2) [d0, m0] = dos();
    });
    c.addEventListener('pointermove', (e) => {
      const p = P.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y, H = c.clientHeight || 300, W = c.clientWidth || 300; p.x = e.clientX; p.y = e.clientY; mov += Math.abs(dx) + Math.abs(dy);
      if (P.size === 1) { if (mov < 5) return; F.yaw += dx / Math.min(W, 420) * Math.PI * 1.5; F.el = Math.max(-0.3, Math.min(1.2, F.el + dy / H * 1.7)); v.suelto = false; }
      else if (P.size === 2) { const [d, m] = dos(); acerca(d0 / d, m); F.y = Math.max(-1.5, Math.min(1.5, F.y + (m - m0) / H * 4.02 * F.z)); d0 = d; m0 = m; }
    });
    const fin = (e) => {
      if (!P.delete(e.pointerId)) return;
      if (P.size === 2) [d0, m0] = dos();
      if (P.size || mov > 8 || e.type !== 'pointerup') return;
      const t = performance.now(); if (t - ult < 330) { this.recoloca(); ult = 0; } else ult = t;
    };
    c.addEventListener('pointerup', fin); c.addEventListener('pointercancel', fin);
    c.addEventListener('wheel', (e) => { e.preventDefault(); acerca(1 + Math.sign(e.deltaY) * 0.12, e.clientY); }, { passive: false });
    this.acerca = (k) => { const r = c.getBoundingClientRect(); acerca(k, r.top + r.height / 2); };
    return this;
  }
  /** Vuelve al encuadre del principio (o al de la parte que se está cambiando). */
  recoloca() { const v = this.v; if (!v) return; v.yaw = Math.atan2(Math.sin(v.yaw), Math.cos(v.yaw)); const f = this.enc || [1, 0]; Object.assign(v.fin, { yaw: 0, el: 0, z: f[0], y: f[1] }); v.suelto = true; }
  /** Encuadra una parte: [cuánto se acerca, cuánto sube]. No toca el giro que haya puesto quien juega. */
  encuadra(q) { if (!this.v) return; this.enc = q; this.v.fin.z = q[0]; this.v.fin.y = q[1]; }
  // El dado que se prueba: gira por encima del animal y cada poco salta y se queda un momento en un número
  /** baile: que lo haga sin parar ('' no baila) · podio: alejarse para verlo entero · da: el dado que se prueba ('' ninguno; 'no', el blanco) */
  modo(baile = '', podio = false, da = '') {
    const b = esBaile(baile) ? baile : '';
    if (da !== this.da) {
      this.da = da;
      if (this.dado && !da) { this.plato.remove(this.dado); this.dado = null; }
      if (da && !this.dado) { this.dado = dado(gradient); this.dado.scale.setScalar(0.01); this.dado.position.set(0, 3.32, 0); this.dd = { t: -0.001, q: new THREE.Quaternion() }; this.plato.add(this.dado); }
      if (da) { tinte(this.dado, 0, da); this.dd.t = -0.001; }
    }
    if (b !== this.baile) { this.baile = b; this.bt = 0; if (this.animal) quieto(this.animal); }
    this.ver = podio;
  }
  setProfile(p) {
    const pk = p.po === 'clasico_x_no' || conPodio(p.po) ? soloPodio(p.po) + (p.cl || p.co) : '';
    if (pk !== this.pk) {
      this.pk = pk;
      if (this.podio) { this.plato.remove(this.podio); freeObject(this.podio); this.podio = null; }
      if (pk) { this.podio = pedestal(p.po, 1, p.cl || p.co); this.podio.position.y = -1; this.plato.add(this.podio); }
      this.base.visible = !pk;
    }
    const key = aspecto(p);
    if (key === this.key) return;
    this.key = key;
    if (this.animal) { this.plato.remove(this.animal); freeObject(this.animal); }
    this.animal = buildAnimal(p);
    this.plato.add(this.animal);
    this.cheer = 0.5;
  }
  dispose() { this.alive = false; try { this.renderer.dispose(); this.renderer.forceContextLoss?.(); } catch { /* */ } }
}

// Retrato del animal (cabeza y hombros) como imagen, para la barra del móvil.
const portraitCache = new Map();
let portraitR = null, portraitTimer = 0;
// wide: encuadre más abierto, para que se vea entera cualquier prenda (editor del perfil y sala de espera); 2: de cuerpo entero y con el aura (tienda).
export function portrait(p, wide = false) {
  if (wide === 'ba') return portrait({ ...p, au: 'no' }, 'ba:' + (p.ba || ''));
  if (wide === 'da') p = { ...p, h: 'no', e: 'no', n: 'no', au: 'no' };
  const baile = String(wide).startsWith('ba:') && wide.slice(3), pod = wide === 'po', di = wide === 'da' ? partesPo(p.po).da : '';
  const conAu = wide === 2 || wide === 'au', key = aspecto({ ...p, au: conAu ? p.au : 0 }) + (wide ? '|w' + wide : '') + (pod ? `|${p.po}` : '') + (di && `|${di}`);
  if (portraitCache.has(key)) return portraitCache.get(key);
  let url = '';
  try {
    if (!portraitR) {
      const cv = document.createElement('canvas'); cv.width = cv.height = 160;
      const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true });
      r.setPixelRatio(1); r.setSize(160, 160, false);
      const scene = new THREE.Scene();
      scene.add(new THREE.HemisphereLight('#ffffff', '#9ab8d0', 1.9));
      const sun = new THREE.DirectionalLight('#fff6e0', 2); sun.position.set(-3, 6, 5); scene.add(sun);
      const cam = new THREE.PerspectiveCamera(26, 1, 0.1, 50);
      portraitR = { cv, r, scene, cam, fx: new Contorno(r, { defaultThickness: 0.008, defaultColor: [0.11, 0.1, 0.23] }) };
    }
    const P = portraitR, a = di ? dado(gradient) : buildAnimal({ ...p, au: conAu ? p.au : 0 });   // el aura solo sale en los dibujos de cuerpo entero; el dado, solo
    if (di) { tinte(a, 0, di); vive(a, 1.35); a.scale.setScalar(2.05); a.position.set(0, 1.3, 0); a.quaternion.setFromEuler(new THREE.Euler(0.62, -0.72, 0)); } else
    a.rotation.y = -0.25;
    if (baile !== false) { a.userData.phase = 0; animateAnimal(a, 0, 0, esBaile(baile) ? 0 : 1); baila(a, baile, { ola: 0.42, cangrejo: 0.5, palmera: 0.62, robot: 0.6, peonza: 0.62, voltereta: 0.6, patinaje: 0.75, conga: 1.26, flexiones: 0.7, ingravido: 2.98 }[baile] || 0, -0.25); a.position.y = { voltereta: -1, ingravido: -0.75, flexiones: 0.25 }[baile] || 0; }
    const pe = pod && pedestal(p.po, 1, p.cl || p.co);
    if (pe) { P.scene.add(pe); a.position.y = 1; }
    P.scene.add(a);
    if (di) { P.cam.position.set(0, 1.3, 7.6); P.cam.lookAt(0, 1.3, 0); } else if (pe) { P.cam.position.set(0.5, 3.1, 9.2); P.cam.lookAt(0, 1.72, 0); } else if (baile !== false) { P.cam.position.set(0.2, 1.9, 7.6); P.cam.lookAt(0, 1.3, 0); } else if (wide === 'au') { P.cam.position.set(0.3, 2.3, 9); P.cam.lookAt(0, 1.62, 0); } else if (wide === 2) { P.cam.position.set(0.3, 1.9, 6.6); P.cam.lookAt(0, 1.17, 0); } else if (wide) { P.cam.position.set(0.3, 2.2, 5.3); P.cam.lookAt(0, 1.66, 0); } else { P.cam.position.set(0.25, 2.0, 4.4); P.cam.lookAt(0, 1.45, 0); }
    quieta(() => P.fx.render(P.scene, P.cam));
    url = P.cv.toDataURL('image/png');
    P.scene.remove(a);
    if (!di) freeObject(a);   // (el molde del dado es de todos)
    if (pe) { P.scene.remove(pe); freeObject(pe); }
    // El motor de los retratos se suelta al poco de usarse: cada motor gráfico abierto de más le quita memoria al tablero
    clearTimeout(portraitTimer);
    portraitTimer = setTimeout(() => { const R = portraitR; portraitR = null; try { R.r.dispose(); R.r.forceContextLoss(); } catch { /* */ } }, 2500);
  } catch (e) { console.warn('portrait', e); }
  portraitCache.set(key, url);
  return url;
}

// ---------- Sala de espera: cuatro pedestales donde aparecen los animales de quienes se unen ----------
// onLayout recibe, por pedestal, dónde va su rótulo (px dentro del lienzo) para dibujar los nombres en HTML.
export class LobbyStage {
  constructor(canvas, onLayout) {
    this.canvas = canvas; this.onLayout = onLayout;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
    this.effect = new Contorno(this.renderer, { defaultThickness: 0.004, defaultColor: [0.11, 0.1, 0.23] });
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(28, 1, 0.1, 120);
    this.scene.add(new THREE.HemisphereLight('#ffffff', '#9ab8d0', 1.8));
    const sun = new THREE.DirectionalLight('#fff6e0', 2); sun.position.set(-4, 8, 7); this.scene.add(sun);
    this.slots = [];
    for (let i = 0; i < 4; i++) {
      const g = new THREE.Group();
      const col = mesh(G.cyl, toon('#ffffff'), [0, 0, 0], [1.02, 1, 1.02]);
      const cap = mesh(G.cyl, toon('#dfe3f5', { fresh: true }), [0, 0, 0], [1.16, 0.2, 1.16]);
      const foot = mesh(G.cyl, toon('#c9cfe8'), [0, 0.09, 0], [1.2, 0.18, 1.2]);
      const glow = mesh(G.cyl, flat('#ffffff', { transparent: true, opacity: 0, depthWrite: false }), [0, 0, 0], [1.05, 0.02, 1.05]);
      g.add(col, cap, foot, glow);
      this.scene.add(g);
      this.slots.push({ g, col, cap, foot, glow, ped: null, h: 0.7, a: null, key: '', p: null, t: 0, out: null, wave: 2 + Math.random() * 5 });
    }
    this.parts = [];
    this.beach();
    this.t = 0; this.alive = true; this.mode = '';
    let last = performance.now();
    const loop = (now) => {
      if (!this.alive) return;
      requestAnimationFrame(loop);
      if (document.hidden || !this.canvas.getClientRects().length) { last = now; return; }
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      this.fit();
      this.update(dt);
      this.effect.render(this.scene, this.camera);
    };
    requestAnimationFrame(loop);
  }

  // Playa de fondo: arena, mar con olas, palmeras, una sombrilla y nubes que pasan
  beach() {
    const b = this.bg = new THREE.Group(), add = (...m) => b.add(...m);
    const sand = mesh(new THREE.PlaneGeometry(90, 26), flat('#ffe2a0'), [0, -0.02, 3], 1, [-Math.PI / 2, 0, 0]);
    const wet = mesh(new THREE.PlaneGeometry(90, 2.4), flat('#f0c987'), [0, -0.015, -9.6], 1, [-Math.PI / 2, 0, 0]);
    const sea = mesh(new THREE.PlaneGeometry(160, 60), flat('#35bfe6'), [0, -0.03, -39], 1, [-Math.PI / 2, 0, 0]);
    this.waves = [0, 1, 2].map((i) => mesh(new THREE.PlaneGeometry(90, 0.42), flat(i ? '#8fe3f7' : '#ffffff', { transparent: true, opacity: 0.85, depthWrite: false }), [0, 0.01 + i * 0.01, -10.5 - i * 5], 1, [-Math.PI / 2, 0, 0]));
    add(sea, sand, wet, ...this.waves);
    this.palms = [];
    for (const [x, z, k, l] of [[-8.2, -5, 1.25, 0.14], [-5.6, -7.5, 0.95, -0.1], [8.4, -5.4, 1.3, -0.16], [5.9, -8, 1, 0.12]]) {
      const g = new THREE.Group(), top = new THREE.Group();
      let px = 0, py = 0;
      for (let i = 0; i < 6; i++) { g.add(mesh(G.cyl, toon(i % 2 ? '#b5793f' : '#a06a34'), [px, py + 0.42, 0], [0.26 - i * 0.018, 0.92, 0.26 - i * 0.018], [0, 0, -l * i * 0.5])); px += l * i * 0.5; py += 0.8; }
      for (let i = 0; i < 7; i++) {
        const leaf = new THREE.Group();
        leaf.add(mesh(G.sphere, toon(i % 2 ? '#2fae56' : '#3ecb68'), [0.95, 0.06, 0], [1.05, 0.07, 0.3], [0, 0, -0.38]));
        leaf.rotation.y = (i / 7) * Math.PI * 2;
        top.add(leaf);
      }
      for (let i = 0; i < 3; i++) top.add(mesh(G.sphere, toon('#7a4a25'), [Math.cos(i * 2.1) * 0.24, -0.16, Math.sin(i * 2.1) * 0.24], 0.17));
      top.position.set(px, py + 0.1, 0);
      g.add(top); g.position.set(x, 0, z); g.scale.setScalar(k);
      this.palms.push(top); add(g);
    }
    const um = new THREE.Group();
    um.add(mesh(G.cyl, toon('#ffffff'), [0, 1.1, 0], [0.05, 2.2, 0.05]));
    um.add(mesh(G.cone, toon('#ff3d7f'), [0, 2.2, 0], [1.35, 0.62, 1.35]), mesh(G.cone, toon('#ffffff'), [0, 2.36, 0], [0.8, 0.42, 0.8]));
    um.add(mesh(G.box, toon('#3f8cff'), [1.5, 0.05, 0.4], [1, 0.06, 1.9], [0, 0.3, 0]));
    um.position.set(-3.1, 0, -5.4); um.rotation.z = 0.12; add(um);
    const ball = this.ball = new THREE.Group();
    ball.add(mesh(G.sphere, toon('#ffffff'), [0, 0, 0], 0.5), mesh(G.sphere, toon('#ff6a3d'), [0.03, 0, 0], [0.49, 0.515, 0.22]));
    ball.position.set(3.2, 0.5, -5); add(ball);
    this.clouds = [];
    for (let i = 0; i < 5; i++) {
      const c = new THREE.Group(), m = flat('#ffffff');
      for (const [x, y, k] of [[0, 0, 1], [1, -0.15, 0.72], [-1, -0.12, 0.78], [0.4, 0.4, 0.7]]) c.add(mesh(G.sphere, m, [x, y, 0], [k * 1.15, k * 0.72, k * 0.5]));
      c.position.set(-26 + i * 13, 8.5 + (i % 3) * 2.6, -26 - (i % 2) * 5); c.scale.setScalar(1.5); this.clouds.push(c); add(c);
    }
    b.traverse((o) => { if (o.isMesh) o.castShadow = false; });
    this.scene.add(b);
  }
  emote(i, k) { const s = this.slots[i]; if (s && s.a && s.t > 0.5) { if (s.emo) quieto(s.a); s.emo = { k, t: 0, b: s.p?.ba }; } }
  // El podio propio, en lugar del pedestal blanco. La altura depende de cómo quepan en la pantalla
  podio(s) {
    const k = conPodio(s.p?.po) ? [soloPodio(s.p.po), s.p.cl || s.p.co, s.h].join() : '';
    if (k === (s.pk || '')) return;
    s.pk = k;
    if (s.ped) { s.g.remove(s.ped); freeObject(s.ped); s.ped = null; }
    if (k) { s.ped = pedestal(s.p.po, s.h + 0.1, s.p.cl || s.p.co); s.g.add(s.ped); }
    s.col.visible = s.cap.visible = s.foot.visible = !k;
  }

  // En fila si el hueco es apaisado; en dos alturas (dos detrás, más altos) si es estrecho.
  fit() {
    const r = this.canvas.getBoundingClientRect();
    if (!r.width || !r.height || (this.w === r.width && this.h === r.height)) return;
    this.w = r.width; this.h = r.height;
    this.renderer.setSize(r.width, r.height, false);
    const asp = r.width / r.height;
    const row = Math.min(r.width / 9.9, r.height / 5.1) * 1.4 >= Math.min(r.width / 6.2, r.height / 8.6);   // mejor en fila si cabe razonablemente
    this.mode = row ? 'row' : 'grid';
    const S = row
      ? [[-3.6, 0.7, 0], [-1.2, 0.7, 0], [1.2, 0.7, 0], [3.6, 0.7, 0]]
      : [[-1.6, 4.3, -1.5], [1.6, 4.3, -1.5], [-1.6, 0.6, 1], [1.6, 0.6, 1]];
    this.slots.forEach((s, i) => {
      const [x, h, z] = S[i];
      s.g.position.set(x, 0, z); s.h = h;
      s.col.scale.set(1.02, h, 1.02); s.col.position.y = h / 2;
      s.cap.position.y = h; s.glow.position.y = h + 0.12;
      if (s.a) s.a.position.set(x, h + 0.1, z);
      this.podio(s);
    });
    const W = row ? 9.9 : 6.2, H = row ? 5.1 : 8.6, cy = row ? 2.05 : 3.9;
    const tan = Math.tan(rad(this.camera.fov) / 2);
    const D = Math.max(H / 2 / tan, W / 2 / (tan * asp)) * 1.04 + (row ? 0.6 : 1.4);
    this.camera.aspect = asp;
    // Si sobra alto, los pedestales bajan hacia el pie de la pantalla en vez de quedarse flotando en medio
    const up = row ? Math.max(0, 2 * tan * D - H * 1.15) * 0.3 : 0;
    this.camera.position.set(0, cy + up + D * 0.09, D);
    this.camera.lookAt(0, cy + up, 0);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
    const px = (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(this.camera); return [(v.x + 1) / 2 * r.width, (1 - v.y) / 2 * r.height]; };
    const xs = this.slots.map((s) => px(s.g.position.x, s.h, s.g.position.z)[0]);
    const gap = Math.abs(xs[1] - xs[0]);
    this.onLayout?.(this.slots.map((s) => {
      const p = s.g.position, [x, top] = px(p.x, s.h + 2.72, p.z), [, mid] = px(p.x, s.h + 1.15, p.z);
      return { x, top, mid, w: gap - 10 };
    }), this.mode);
  }

  set(players) {
    this.slots.forEach((s, i) => {
      const p = players[i] || null;
      const key = p ? p.id + '|' + aspecto(p) : '', same = p && s.p && s.p.id === p.id;
      if (key === s.key) { if (p) { s.p = p; this.podio(s); } return; }
      s.key = key; s.p = p; s.emo = null;
      this.podio(s);
      if (s.out) { this.scene.remove(s.out); freeObject(s.out); s.out = null; }
      if (s.a) { if (!p) { s.out = s.a; s.outT = 0; } else { this.scene.remove(s.a); freeObject(s.a); } s.a = null; }
      s.cap.material.color.set(p ? p.co : '#dfe3f5');
      if (!p) return;
      s.a = buildAnimal(p);
      s.a.position.set(s.g.position.x, s.h + 0.1, s.g.position.z);
      this.scene.add(s.a);
      s.t = same ? 0.62 : 0;      // quien solo cambia de aspecto no vuelve a caer del cielo
      if (!same) s.burst = false;
      else { s.cheer = 0.6; }
    });
  }

  burst(s) {
    const cols = [s.p.co, '#ffd23f', '#ffffff'];
    for (let i = 0; i < Math.ceil(16 * CAL.fx); i++) {
      const m = mesh(G.sphere, flat(cols[i % 3]), [s.g.position.x, s.h + 0.3, s.g.position.z], 0.13);
      const a = (i / 16) * Math.PI * 2, sp = 2.2 + Math.random() * 2;
      this.scene.add(m);
      this.parts.push({ m, t: 0, v: new THREE.Vector3(Math.cos(a) * sp, 2.5 + Math.random() * 3.5, Math.sin(a) * sp * 0.6) });
    }
    s.flash = 1;
  }

  update(dt) {
    this.t += dt;
    const t = this.t;
    this.waves.forEach((w, i) => { w.position.z = -10.6 - i * 5 + Math.sin(t * 0.8 + i) * 0.7; w.material.opacity = 0.55 + 0.35 * Math.sin(t * 0.8 + i + 1); });
    this.palms.forEach((p, i) => { p.rotation.z = Math.sin(t * 1.1 + i) * 0.07; p.rotation.x = Math.sin(t * 0.9 + i * 2) * 0.05; });
    for (const c of this.clouds) { c.position.x += dt * 0.5; if (c.position.x > 34) c.position.x = -34; }
    this.ball.position.y = 0.5 + Math.abs(Math.sin(t * 1.7)) * 0.9; this.ball.rotation.z = -t * 1.5;
    for (const s of this.slots) {
      s.ped?.userData.tic(t);
      if (s.out) {
        s.outT += dt * 4;
        const k = Math.max(0, 1 - s.outT);
        s.out.scale.setScalar(k); s.out.rotation.y += dt * 14;
        if (k <= 0) { this.scene.remove(s.out); freeObject(s.out); s.out = null; }
      }
      s.flash = Math.max(0, (s.flash || 0) - dt * 2.2);
      s.glow.material.opacity = s.flash * 0.9;
      s.glow.scale.set(1.05 + (1 - s.flash) * 1.4, 0.02, 1.05 + (1 - s.flash) * 1.4);
      if (!s.a) continue;
      s.t += dt;
      // Entrada: cae desde arriba, rebota y saluda
      const fall = Math.min(1, s.t / 0.5), y = (1 - fall) * (1 - fall) * 9;
      const land = s.t - 0.5;
      if (fall >= 1 && !s.burst) { s.burst = true; this.burst(s); s.cheer = 1.5; }
      const bounce = land > 0 && land < 0.5 ? Math.abs(Math.sin(land * Math.PI * 4)) * (0.5 - land) * 1.1 : 0;
      s.a.position.y = s.h + 0.1 + y + bounce;
      s.cheer = Math.max(0, (s.cheer || 0) - dt);
      s.wave -= dt;
      if (s.wave < 0) { s.wave = 5 + Math.random() * 6; s.cheer = Math.max(s.cheer, 1.1); }
      s.a.rotation.y = Math.sin(t * 0.8 + s.g.position.x) * 0.35;
      animateAnimal(s.a, t, 0, s.cheer > 0 ? 1 : 0);
      if (s.emo) { const tk = { a: s.a, face: 0, emo: s.emo }; BoardView.prototype.emoteStep.call(this, tk, dt); s.emo = tk.emo; }
      const sq = land > 0 && land < 0.16 ? 1 - Math.sin(land / 0.16 * Math.PI) * 0.22 : 1;
      s.a.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    }
    this.parts = this.parts.filter((q) => {
      q.t += dt;
      q.v.y -= 9 * dt;
      q.m.position.addScaledVector(q.v, dt);
      q.m.scale.setScalar(0.13 * Math.max(0, 1 - q.t / 0.9));
      if (q.t < 0.9) return true;
      this.scene.remove(q.m); return false;
    });
  }

  dispose() { this.alive = false; try { this.renderer.dispose(); this.renderer.forceContextLoss?.(); } catch { /* */ } }
}

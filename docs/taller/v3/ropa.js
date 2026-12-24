// CoCo Party: los dibujos 3D de lo que vende la tienda (animales, ropa, cabeza, cuello, gafas y auras).
// La ropa siempre deja ver bien el color de cada jugador (cl): en los minijuegos es lo que dice quién es quién.
import * as THREE from 'three';
import { toon, flat, mesh, G } from './scene.js';

const PI = Math.PI, TINTA = '#1d1b3a';
const lisa = (c) => toon(c, { outline: false });
const mezcla = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
const osc = (c, k = 0.3) => mezcla(c, '#14122b', k), cla = (c, k = 0.35) => mezcla(c, '#ffffff', k);

// ---------- Animales ----------
export const PELO = {
  zorro: { fur: '#f0762e', lite: '#fff3e2', dark: '#3a211c', mano: '#3a211c' },
  panda: { fur: '#fbfbf8', lite: '#ffffff', dark: '#262833', mano: '#262833' },
  mono: { fur: '#8f5c3a', lite: '#f3cda2', dark: '#3b2417', mano: '#f3cda2' },
  tiburon: { fur: '#5d8db3', lite: '#f1f7fb', dark: '#22384a' },
  dragon: { fur: '#22a384', lite: '#ffdf94', dark: '#0f4a3f', horn: '#fff1c9' },
  cabraoro: { fur: '#ffcb3d', lite: '#ffe7a3', dark: '#6b420a', horn: '#fff6d6', beard: '#ffe9ad' },
};
/** Cabeza de los animales de la tienda. Devuelve dónde se enganchan gorros y gafas. */
export function cabeza(an, h, c, eye, cheeks) {
  const fur = toon(c.fur), lite = toon(c.lite), dark = toon(c.dark), S = G.sphere;
  const par = (f) => { for (const s of [-1, 1]) f(s); };
  if (an === 'zorro') {
    h.add(mesh(S, fur, [0, 0, 0], [0.62, 0.53, 0.54]));
    par((s) => {
      h.add(mesh(S, lite, [s * 0.32, -0.15, 0.24], [0.28, 0.22, 0.27], [0, s * 0.3, s * 0.35]));
      h.add(mesh(G.cone, fur, [s * 0.37, 0.53, -0.02], [0.2, 0.46, 0.12], [0, 0, -s * 0.3]));
      h.add(mesh(G.cone, dark, [s * 0.4, 0.66, -0.02], [0.115, 0.23, 0.085], [0, 0, -s * 0.3]));
      h.add(mesh(G.cone, lite, [s * 0.355, 0.48, 0.05], [0.11, 0.27, 0.06], [0, 0, -s * 0.3]));
    });
    h.add(mesh(S, fur, [0, -0.05, 0.42], [0.2, 0.16, 0.24])); h.add(mesh(S, lite, [0, -0.13, 0.47], [0.17, 0.1, 0.22]));
    h.add(mesh(S, dark, [0, -0.04, 0.68], [0.065, 0.055, 0.05]));
    eye(h, -0.2, 0.09, 0.48); eye(h, 0.2, 0.09, 0.48);
    return { top: 0.5, eyeY: 0.09, eyeZ: 0.52, eyeX: 0.2, r: 0.62 };
  }
  if (an === 'panda') {
    h.add(mesh(S, fur, [0, 0, 0], [0.67, 0.57, 0.57]));
    par((s) => {
      h.add(mesh(S, dark, [s * 0.46, 0.43, -0.03], [0.18, 0.18, 0.1]));
      h.add(mesh(S, dark, [s * 0.23, 0.05, 0.43], [0.15, 0.19, 0.12], [0, s * 0.3, s * 0.45]));
      h.add(mesh(S, flat('#ffffff'), [s * 0.21, 0.08, 0.545], [0.066, 0.075, 0.03])); h.add(mesh(S, flat('#16161e'), [s * 0.205, 0.075, 0.565], [0.042, 0.052, 0.025]));
      h.add(mesh(S, flat('#ffffff'), [s * 0.205 + 0.017, 0.1, 0.588], 0.016));
    });
    h.add(mesh(S, lite, [0, -0.16, 0.44], [0.2, 0.14, 0.16])); h.add(mesh(S, dark, [0, -0.09, 0.59], [0.065, 0.045, 0.04]));
    cheeks(h, -0.13, 0.42, 0.4);
    return { top: 0.53, eyeY: 0.07, eyeZ: 0.55, eyeX: 0.21, r: 0.67 };
  }
  if (an === 'mono') {
    h.add(mesh(S, fur, [0, 0, 0], [0.58, 0.55, 0.54]));
    par((s) => {
      h.add(mesh(S, fur, [s * 0.6, 0, -0.04], [0.2, 0.21, 0.08], [0, s * 0.35, 0])); h.add(mesh(S, lite, [s * 0.615, -0.005, 0.02], [0.13, 0.14, 0.05], [0, s * 0.35, 0]));
      h.add(mesh(S, lite, [s * 0.155, 0.09, 0.36], [0.205, 0.215, 0.18]));
      h.add(mesh(S, dark, [s * 0.045, -0.06, 0.635], [0.018, 0.026, 0.015]));
    });
    h.add(mesh(S, lite, [0, -0.16, 0.38], [0.33, 0.22, 0.25]));
    { const k = [-0.17, -0.1, 0, 0.1, 0.17].map((x) => { const y = -0.225 + 0.07 * (x / 0.17) ** 2; return new THREE.Vector3(x, y, 0.38 + 0.25 * Math.sqrt(1 - (x / 0.33) ** 2 - ((y + 0.16) / 0.22) ** 2) + 0.004); }); h.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(k), 14, 0.014, 6), lisa('#7a2f2b'))); }   // sonrisa
    h.add(mesh(G.cone, fur, [0.03, 0.62, 0.05], [0.07, 0.2, 0.07], [0.35, 0, -0.35])); h.add(mesh(G.cone, fur, [-0.06, 0.6, 0.05], [0.06, 0.17, 0.06], [0.35, 0, 0.4]));
    eye(h, -0.17, 0.1, 0.51); eye(h, 0.17, 0.1, 0.51);
    return { top: 0.53, eyeY: 0.1, eyeZ: 0.53, eyeX: 0.17, r: 0.58 };
  }
  if (an === 'tiburon') {
    h.add(mesh(S, fur, [0, 0.03, 0], [0.62, 0.53, 0.58])); h.add(mesh(S, lite, [0, -0.17, 0.1], [0.55, 0.35, 0.53]));
    h.add(mesh(S, fur, [0, 0.02, 0.38], [0.36, 0.21, 0.36], [0.12, 0, 0]));
    const boca = lisa('#7c2436'); h.add(mesh(S, boca, [0, -0.2, 0.53], [0.27, 0.085, 0.12]));
    for (let i = -3; i <= 3; i++) h.add(mesh(G.cone, lisa('#ffffff'), [i * 0.07, -0.155, 0.645 - Math.abs(i) * 0.022], [0.033, 0.075, 0.03], [PI, 0, 0]));
    par((s) => {
      for (let i = 0; i < 3; i++) h.add(mesh(G.box, dark, [s * (0.6 - i * 0.012), -0.02 - i * 0.004, 0.09 - i * 0.1], [0.03, 0.17, 0.022], [0, 0, s * 0.18]));
      h.add(mesh(S, dark, [s * 0.08, 0.1, 0.71], [0.02, 0.016, 0.012]));
    });
    h.add(mesh(G.cone, fur, [0, 0.6, -0.34], [0.075, 0.56, 0.27], [-0.6, 0, 0]));   // aleta, detrás para no tapar el gorro
    eye(h, -0.27, 0.23, 0.49); eye(h, 0.27, 0.23, 0.49);
    return { top: 0.55, eyeY: 0.23, eyeZ: 0.53, eyeX: 0.26, r: 0.62 };
  }
  if (an === 'dragon') {
    const cu = toon(c.horn), oro = toon(c.lite);
    h.add(mesh(S, fur, [0, 0, 0], [0.6, 0.54, 0.54])); h.add(mesh(S, fur, [0, -0.08, 0.42], [0.33, 0.21, 0.29])); h.add(mesh(S, oro, [0, -0.2, 0.38], [0.29, 0.15, 0.26]));
    par((s) => {
      h.add(mesh(S, dark, [s * 0.1, -0.01, 0.685], [0.032, 0.026, 0.02]));
      h.add(mesh(S, fur, [s * 0.12, 0.0, 0.62], [0.085, 0.065, 0.075]));
      for (let i = 0; i < 6; i++) { const t = i / 5; h.add(mesh(anillo(), cu, [s * (0.27 + t * 0.12), 0.43 + t * 0.34, -0.12 - t * t * 0.2], 0.1 * (1 - t * 0.72))); }
      for (let i = 0; i < 3; i++) h.add(mesh(G.cone, oro, [s * (0.58 + i * 0.01), 0.02 - i * 0.15, -0.1], [0.07, 0.26 - i * 0.05, 0.05], [0, 0, -s * (1.15 + i * 0.35)]));
      h.add(mesh(G.box, dark, [s * 0.21, 0.255, 0.47], [0.17, 0.035, 0.04], [0, 0, s * 0.3]));
      h.add(mesh(G.cone, lisa('#ffffff'), [s * 0.16, -0.2, 0.62], [0.03, 0.08, 0.03], [PI, 0, 0]));
    });
    for (let i = 0; i < 4; i++) { const a = 0.25 + i * 0.5; h.add(mesh(G.cone, oro, [0, Math.cos(a) * 0.56, -Math.sin(a) * 0.55], [0.055, 0.2 - i * 0.02, 0.1], [-a, 0, 0])); }
    eye(h, -0.21, 0.12, 0.47); eye(h, 0.21, 0.12, 0.47);
    return { top: 0.52, eyeY: 0.12, eyeZ: 0.5, eyeX: 0.21, r: 0.6 };
  }
  return null;
}
/** Cola, alas y demás. Van detrás del cuerpo. */
export function cola(an, rig, c) {
  const fur = toon(c.fur), lite = toon(c.lite), S = G.sphere;
  if (an === 'zorro') { for (const [y, z, r] of [[0.32, -0.46, 0.13], [0.4, -0.62, 0.18], [0.55, -0.74, 0.21], [0.74, -0.79, 0.19]]) rig.add(mesh(S, fur, [0, y, z], r)); rig.add(mesh(S, lite, [0, 0.93, -0.77], [0.14, 0.18, 0.14])); }
  if (an === 'panda') rig.add(mesh(S, fur, [0, 0.32, -0.45], 0.12));
  if (an === 'mono') { const k = new THREE.CatmullRomCurve3([[0, 0.3, -0.38], [0, 0.32, -0.7], [0.02, 0.7, -0.88], [0.1, 1.0, -0.75], [0.16, 0.9, -0.58], [0.12, 0.78, -0.66]].map((p) => new THREE.Vector3(...p))); rig.add(mesh(new THREE.TubeGeometry(k, 22, 0.05, 7), fur)); }
  if (an === 'tiburon') { rig.add(mesh(G.cone, fur, [0, 0.36, -0.52], [0.13, 0.36, 0.13], [-1.75, 0, 0])); rig.add(mesh(G.cone, fur, [0, 0.55, -0.78], [0.05, 0.42, 0.15], [-0.45, 0, 0])); rig.add(mesh(G.cone, fur, [0, 0.2, -0.76], [0.045, 0.28, 0.12], [-2.6, 0, 0])); }
  if (an === 'dragon') {
    for (let i = 0; i < 6; i++) rig.add(mesh(S, fur, [0, 0.28 + (i > 3 ? (i - 3) * 0.09 : 0), -0.4 - i * 0.12], 0.17 - i * 0.022));
    rig.add(mesh(G.cone, lite, [0, 0.56, -1.1], [0.1, 0.22, 0.05], [-0.7, 0, 0]));
    for (const s of [-1, 1]) {
      const a = new THREE.Group(); a.position.set(s * 0.16, 0.86, -0.38); a.rotation.set(0.1, s * 0.55, s * 0.12);
      for (const [g, l, x] of [[-0.35, 0.62, 0.12], [-0.95, 0.6, 0.18], [-1.5, 0.48, 0.18]]) a.add(mesh(G.cone, lite, [s * (Math.sin(-g) * l * 0.42), Math.cos(g) * l * 0.42 + 0.02, 0], [x * 1.15, l, 0.025], [0, 0, s * g]));
      a.add(mesh(G.cyl, fur, [s * 0.2, 0.2, 0.012], [0.032, 0.58, 0.032], [0, 0, -s * 0.72])); a.add(mesh(S, fur, [s * 0.4, 0.42, 0.012], 0.05));
      rig.add(a);
    }
  }
  if (an === 'cabraoro') { rig.add(mesh(G.cone, fur, [0, 0.55, -0.46], [0.09, 0.2, 0.07], [-0.9, 0, 0])); destello(rig, [[-0.6, 1.9, 0.3, 0.12], [0.62, 1.2, 0.36, 0.1], [-0.52, 0.45, 0.38, 0.085]]); }
}
// Brillos de cuatro puntas
let ROMBO = null;
function destello(g, l, col = '#ffffff') {
  if (!ROMBO) { const s = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = i * PI / 4, r = i % 2 ? 0.24 : 1; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } ROMBO = new THREE.ShapeGeometry(s); ROMBO.userData.keep = true; }
  for (const [x, y, z, r] of l) g.add(mesh(ROMBO, flat(col), [x, y, z], r));
}

// ---------- Ropa ----------
// El cuerpo es una bola achatada: todo lo cosido encima son gajos de esa misma bola, un poco más grandes
const CC = [0, 0.58, 0], CR = [0.48, 0.52, 0.44];
const bola = (mat, k = 1, th0 = 0, th1 = PI, medio = PI, centro = PI / 2) => mesh(new THREE.SphereGeometry(1, medio >= PI ? 28 : Math.max(6, Math.round(medio * 9)), Math.max(3, Math.round((th1 - th0) * 6)), centro - medio, medio * 2, th0, th1 - th0), mat, CC, CR.map((r) => r * k));
const _z = new THREE.Vector3(0, 0, 1), _n = new THREE.Vector3();
// Pega una pieza sobre el cuerpo: fi 0 = delante, + a su izquierda; th de arriba (0) abajo (π)
function pega(o, fi, th, k = 1.01, gira = 0) {
  const x = Math.sin(fi) * Math.sin(th), y = Math.cos(th), z = Math.cos(fi) * Math.sin(th);
  o.position.set(x * CR[0] * k, CC[1] + y * CR[1] * k, z * CR[2] * k);
  _n.set(x / CR[0], y / CR[1], z / CR[2]).normalize(); o.quaternion.setFromUnitVectors(_z, _n); if (gira) o.rotateZ(gira);
  return o;
}
const cuello0 = (mat, r = 0.3, g = 0.6, y = 0.95, z = -0.12, inc = 0.25) => mesh(G.torus, mat, [0, y, z], [r, r, g], [PI / 2 - inc, 0, 0]);
const solapas = (rig, mat, y = 0.93, x = 0.15) => { for (const s of [-1, 1]) rig.add(mesh(G.cone, mat, [s * x, y, 0.29], [0.11, 0.24, 0.05], [0.55, 0, s * 2.35])); };
const manga = (arm, mat, r = 0.11, l = 0.34) => arm.add(mesh(G.cyl, mat, [0, -l / 2, 0], [r, l, r]));
const corta = (arm, mat, piel, fr) => { arm.add(mesh(G.cyl, piel, [0, -0.2, 0], [0.085, 0.3, 0.085])); arm.add(mesh(G.cyl, mat, [0, -0.09, 0], [0.135, 0.19, 0.135])); if (fr) arm.add(mesh(G.cyl, fr, [0, -0.175, 0], [0.14, 0.035, 0.14])); };
/** Un coco con carita (o dorado entero) mirando hacia +z. */
function coco(g, x, y, z, r, oro) {
  const a = lisa(oro ? '#ffd23f' : '#8a5328'), b = lisa(oro ? '#ffefa8' : '#ffedcf'), n = flat(oro ? '#a86a08' : '#33180a');
  g.add(mesh(G.sphere, a, [x, y, z], [r, r, r * 0.45])); g.add(mesh(G.sphere, b, [x, y - r * 0.12, z + r * 0.13], [r * 0.76, r * 0.7, r * 0.4]));
  for (const [dx, dy] of [[-0.28, 0.08], [0.28, 0.08], [0, -0.28]]) g.add(mesh(G.sphere, n, [x + dx * r, y + dy * r, z + r * 0.5], [r * 0.13, r * 0.16, r * 0.07]));
}
const dosCocos = (r, oro) => { const g = new THREE.Group(), v = lisa(oro ? '#ffb020' : '#2f9e4f'); coco(g, r * 0.72, -r * 0.1, -r * 0.1, r * 0.82, oro); coco(g, -r * 0.5, 0, 0, r, oro); for (const [x, a] of [[-0.75, 0.9], [-0.4, 0.05], [0, -0.85]]) g.add(mesh(G.cone, v, [x * r, r * 1.12, 0], [r * 0.2, r * 0.75, r * 0.08], [0, 0, a])); return g; };
// Bolitas con pocos triángulos: de estas van muchas y se ven pequeñas
const bolita = (a, b) => { const g = new THREE.SphereGeometry(1, a, b); g.userData.keep = true; return g; };
let PET = null, ANI = null;
const petal = () => PET ||= bolita(8, 4), anillo = () => ANI ||= bolita(12, 6);
function flor(g, petalo, r, p = [0, 0, 0], centro = '#ffd23f') { const f = new THREE.Group(); for (let i = 0; i < 5; i++) { const a = i * 1.2566; f.add(mesh(petal(), petalo, [Math.sin(a) * r * 0.62, Math.cos(a) * r * 0.62, 0], [r * 0.46, r * 0.46, r * 0.2])); } f.add(mesh(petal(), lisa(centro), [0, 0, r * 0.12], r * 0.3)); f.position.set(...p); g.add(f); return f; }

const ROPA = {
  rayas(rig, arms, cl, piel) {
    const b = toon('#fbfaf2'), P = lisa(cl);
    rig.add(bola(b)); for (const t of [0.72, 1.16, 1.6, 2.04]) rig.add(bola(P, 1.012, t, t + 0.21));
    rig.add(cuello0(toon(cl), 0.29, 0.5));
    for (const a of arms) { corta(a, b, piel, P); a.add(mesh(G.cyl, P, [0, -0.09, 0], [0.139, 0.045, 0.139])); }
  },
  hawaiana(rig, arms, cl, piel) {
    const P = toon(cl), bl = lisa('#ffffff'), am = lisa('#fff0a8'), ho = lisa(osc(cl, 0.38));
    rig.add(bola(P)); rig.add(bola(piel, 1.012, 0, 1.0, 0.34)); solapas(rig, toon(cla(cl, 0.3)), 0.9, 0.17);
    const F = [[0.75, 1.35, 0.13], [-0.72, 1.0, 0.115], [-0.55, 1.85, 0.13], [0.5, 2.15, 0.1], [1.75, 1.05, 0.12], [1.6, 1.8, 0.13], [-1.7, 1.45, 0.14], [2.75, 1.4, 0.14], [-2.7, 0.95, 0.12], [-2.4, 1.95, 0.12], [3.1, 2.1, 0.11]];
    F.forEach(([fi, th, r], i) => { const g = new THREE.Group(); g.add(mesh(petal(), ho, [r * 0.85, -r * 0.5, -0.01], [r * 0.75, r * 0.26, 0.012], [0, 0, -0.5])); flor(g, i % 2 ? am : bl, r, [0, 0, 0], i % 2 ? '#ff6a3d' : '#ffd23f'); rig.add(pega(g, fi, th, 1.005, i)); });
    for (const t of [1.25, 1.6, 1.95]) rig.add(pega(mesh(G.sphere, bl, [0, 0, 0], [0.028, 0.028, 0.012]), 0, t, 1.02));
    arms.forEach((a, i) => { corta(a, P, piel); flor(a, bl, 0.085, [i ? 0.13 : -0.13, -0.09, 0.04]).rotation.y = i ? PI / 2 : -PI / 2; });
  },
  chandal(rig, arms, cl) {
    const P = toon(cl), bl = toon('#ffffff'), am = lisa('#ffd23f');
    rig.add(bola(P)); rig.add(bola(lisa('#ffffff'), 1.012, 0, 0.98)); rig.add(bola(am, 1.018, 0.95, 1.06));
    rig.add(cuello0(P, 0.27, 1.25, 0.99, -0.02, 0.12)); rig.add(mesh(G.box, lisa('#dfe3ef'), [0, 0.62, 0.44], [0.03, 0.6, 0.02], [-0.06, 0, 0])); rig.add(mesh(G.box, am, [0, 0.8, 0.44], [0.05, 0.09, 0.03]));
    rig.add(bola(lisa(osc(cl, 0.25)), 1.012, 2.25, 2.5));
    for (const a of arms) { manga(a, P); a.add(mesh(G.sphere, bl, [0, -0.02, 0], [0.13, 0.13, 0.13])); a.add(mesh(G.cyl, am, [0, -0.13, 0], [0.117, 0.03, 0.117])); a.add(mesh(G.cyl, lisa(osc(cl, 0.25)), [0, -0.31, 0], [0.118, 0.055, 0.118])); }
  },
  sudacoco(rig, arms, cl) {
    const P = toon(cl), O = toon(osc(cl, 0.2)), bl = lisa('#ffffff');
    rig.add(bola(P)); rig.add(mesh(G.sphere, P, [0, 0.95, -0.26], [0.34, 0.17, 0.26], [0.35, 0, 0])); rig.add(cuello0(O, 0.31, 0.9));
    const c = dosCocos(0.125); rig.add(pega(c, 0, 1.3, 1.02)); rig.add(bola(lisa(osc(cl, 0.2)), 1.018, 1.95, 2.35, 0.62));
    for (const s of [-1, 1]) { rig.add(mesh(G.cyl, bl, [s * 0.1, 0.86, 0.385], [0.013, 0.17, 0.013], [0.35, 0, s * 0.1])); rig.add(mesh(G.sphere, bl, [s * 0.108, 0.775, 0.425], 0.022)); }
    for (const a of arms) { manga(a, P); a.add(mesh(G.cyl, O, [0, -0.3, 0], [0.122, 0.07, 0.122])); }
  },
  chubasquero(rig, arms, cl) {
    const P = toon(cl), C = toon(cla(cl, 0.4)), pl = lisa('#eef1f6');
    rig.add(bola(P)); rig.add(mesh(new THREE.CylinderGeometry(0.44, 0.58, 0.42, 26, 1, true), toon(cl, { side: THREE.DoubleSide }), [0, 0.42, 0], [1, 1, 0.93]));
    rig.add(mesh(new THREE.TorusGeometry(0.58, 0.022, 6, 30), pl, [0, 0.24, 0], [1, 0.93, 1], [PI / 2, 0, 0]));
    rig.add(mesh(G.sphere, P, [0, 0.96, -0.27], [0.36, 0.2, 0.28], [0.35, 0, 0])); rig.add(cuello0(C, 0.31, 1.0, 0.96));
    for (const y of [0.78, 0.6, 0.42]) { rig.add(mesh(G.cyl, lisa('#8a5328'), [0, y, y > 0.7 ? 0.425 : 0.47], [0.028, 0.15, 0.028], [0, 0, PI / 2])); }
    for (const s of [-1, 1]) rig.add(mesh(G.box, C, [s * 0.26, 0.42, 0.435], [0.18, 0.05, 0.05], [0, s * 0.45, 0]));
    for (const a of arms) { manga(a, P, 0.125); a.add(mesh(G.cyl, pl, [0, -0.25, 0], [0.13, 0.04, 0.13])); }
  },
  vaquera(rig, arms, cl) {
    const d = toon('#4f7fc0'), D = toon('#3a629b'), hi = lisa('#ffc861'), P = lisa(cl);
    rig.add(bola(d)); rig.add(bola(P, 1.014, 0, 2.6, 0.42)); rig.add(cuello0(toon(cl), 0.26, 0.5, 0.96, -0.08)); solapas(rig, toon('#6f9bd4'), 0.9, 0.2);
    for (const s of [-1, 1]) {
      rig.add(bola(hi, 1.02, 0.5, 2.5, 0.02, PI / 2 + s * 0.44)); rig.add(pega(mesh(G.box, lisa('#3a629b'), [0, 0, 0], [0.15, 0.13, 0.02]), s * 0.85, 1.32, 1.01)); rig.add(pega(mesh(G.box, hi, [0, 0, 0], [0.15, 0.014, 0.026]), s * 0.85, 1.24, 1.012));
      for (const t of [1.2, 1.6, 2.0]) rig.add(pega(mesh(G.sphere, hi, [0, 0, 0], [0.024, 0.024, 0.014]), s * 0.53, t, 1.015));
    }
    rig.add(bola(D, 1.016, 2.2, 2.5, PI - 0.45, -PI / 2));
    const e = new THREE.Group(); e.add(mesh(G.cyl, P, [0, 0, 0], [0.19, 0.025, 0.19], [PI / 2, 0, 0])); e.add(mesh(ESTR(), lisa('#ffffff'), [0, 0, 0.018], 0.14)); rig.add(pega(e, PI, 1.35, 1.01));
    for (const a of arms) { manga(a, d, 0.118); a.add(mesh(G.cyl, D, [0, -0.29, 0], [0.13, 0.075, 0.13])); a.add(mesh(G.cyl, lisa(cl), [0, -0.335, 0], [0.12, 0.03, 0.12])); }
  },
  plumas(rig, arms, cl) {
    const P = toon(cl), C = toon(cla(cl, 0.22)), z = lisa('#e8ebf2');
    for (const [y, r, h] of [[0.86, 0.38, 0.13], [0.7, 0.49, 0.13], [0.53, 0.535, 0.135], [0.35, 0.5, 0.135], [0.2, 0.38, 0.11]]) rig.add(mesh(G.sphere, y === 0.53 || y === 0.2 ? C : P, [0, y, 0], [r, h, r * 0.93]));
    rig.add(cuello0(P, 0.29, 1.7, 1.01, -0.01, 0.1)); rig.add(mesh(G.box, z, [0, 0.56, 0.485], [0.035, 0.62, 0.03], [-0.03, 0, 0])); rig.add(mesh(G.box, lisa('#ffd23f'), [0, 0.82, 0.41], [0.05, 0.08, 0.04]));
    for (const a of arms) { for (let i = 0; i < 3; i++) a.add(mesh(G.sphere, i === 1 ? C : P, [0, -0.04 - i * 0.115, 0], [0.155 - i * 0.008, 0.085, 0.155 - i * 0.008])); a.add(mesh(G.cyl, toon(osc(cl)), [0, -0.31, 0], [0.105, 0.04, 0.105])); }
  },
  cuero(rig, arms, cl) {
    const k = toon('#2c2b36'), K = toon('#3f3e4d'), pl = lisa('#dfe4ee'), P = lisa(cl);
    rig.add(bola(k)); rig.add(bola(P, 1.014, 0, 2.55, 0.36)); rig.add(cuello0(toon(cl), 0.26, 0.5, 0.96, -0.08)); solapas(rig, K, 0.86, 0.21); solapas(rig, k, 0.95, 0.24);
    for (const s of [-1, 1]) { rig.add(bola(pl, 1.022, 0.55, 2.5, 0.022, PI / 2 + s * 0.38)); rig.add(pega(mesh(G.box, pl, [0, 0, 0], [0.15, 0.018, 0.02]), s * 0.9, 1.75, 1.012, s * 0.5)); }
    rig.add(bola(P, 1.02, 2.15, 2.4, PI - 0.4, -PI / 2)); rig.add(pega(mesh(G.box, pl, [0, 0, 0], [0.09, 0.075, 0.03]), 0.5, 2.28, 1.02));
    const e = new THREE.Group(); e.add(mesh(G.cyl, P, [0, 0, 0], [0.2, 0.025, 0.2], [PI / 2, 0, 0])); const c = dosCocos(0.085); c.position.z = 0.03; e.add(c); rig.add(pega(e, PI, 1.38, 1.01));
    for (const a of arms) { manga(a, k, 0.12); a.add(mesh(G.cyl, P, [0, -0.13, 0], [0.126, 0.055, 0.126])); a.add(mesh(G.cyl, K, [0, -0.31, 0], [0.126, 0.05, 0.126])); a.add(mesh(G.sphere, K, [0, 0, 0], [0.14, 0.1, 0.14])); }
  },
  esmoquin(rig, arms, cl) {
    const n = toon('#23222e'), bl = lisa('#ffffff'), P = lisa(cl), Pt = toon(cl);
    rig.add(bola(n)); rig.add(bola(bl, 1.012, 0, 2.0, 0.36)); rig.add(bola(P, 1.022, 1.72, 2.12));   // fajín
    for (const s of [-1, 1]) { rig.add(bola(P, 1.026, 0.35, 1.72, 0.12, PI / 2 + s * 0.42)); rig.add(mesh(G.cone, n, [s * 0.13, 0.17, -0.41], [0.13, 0.4, 0.05], [PI - 0.35, 0, s * 0.1])); }
    rig.add(cuello0(toon('#ffffff'), 0.25, 0.8, 0.98, -0.03, 0.12));
    for (const t of [1.12, 1.4, 1.66]) rig.add(pega(mesh(G.sphere, lisa('#23222e'), [0, 0, 0], [0.024, 0.024, 0.012]), 0, t, 1.022));
    rig.add(mesh(G.cone, Pt, [-0.085, 0.9, 0.37], [0.075, 0.14, 0.05], [0, 0, -PI / 2])); rig.add(mesh(G.cone, Pt, [0.085, 0.9, 0.37], [0.075, 0.14, 0.05], [0, 0, PI / 2])); rig.add(mesh(G.sphere, toon(osc(cl)), [0, 0.9, 0.385], 0.04));
    const fl = new THREE.Group(); flor(fl, bl, 0.075); rig.add(pega(fl, 0.78, 1.12, 1.03));
    for (const a of arms) { manga(a, n, 0.115); a.add(mesh(G.cyl, bl, [0, -0.315, 0], [0.112, 0.05, 0.112])); a.add(mesh(G.sphere, lisa('#ffd23f'), [0, -0.31, 0.11], 0.022)); }
  },
  astro(rig, arms, cl) {
    const b = toon('#f4f6fb'), g = toon('#b9c2d6'), P = lisa(cl), Pt = toon(cl);
    rig.add(bola(b, 1.05)); rig.add(bola(P, 1.066, 1.72, 1.98)); rig.add(mesh(new THREE.TorusGeometry(0.36, 0.075, 10, 28), g, [0, 0.98, 0], [1, 0.95, 1], [PI / 2 - 0.06, 0, 0])); rig.add(mesh(new THREE.TorusGeometry(0.36, 0.035, 8, 28), P, [0, 1.055, 0], [1, 0.95, 1], [PI / 2 - 0.06, 0, 0]));
    const t = new THREE.Group(); t.add(mesh(G.box, toon('#dfe4ef'), [0, 0, 0], [0.34, 0.22, 0.07])); t.add(mesh(G.box, flat('#17344a'), [-0.07, 0.03, 0.04], [0.14, 0.09, 0.012]));
    t.add(mesh(G.box, flat('#5ff0c0'), [-0.09, 0.035, 0.05], [0.07, 0.018, 0.01])); t.add(mesh(G.box, flat('#5ff0c0'), [-0.075, 0.008, 0.05], [0.1, 0.012, 0.01]));
    for (const [x, y, c] of [[0.06, 0.05, '#ff3d7f'], [0.12, 0.05, '#ffd23f'], [0.06, -0.01, '#3f8cff'], [0.12, -0.01, '#2fcf76']]) t.add(mesh(G.sphere, flat(c), [x, y, 0.04], [0.023, 0.023, 0.014]));
    t.add(mesh(G.box, P, [0, -0.075, 0.037], [0.28, 0.03, 0.012])); rig.add(pega(t, 0, 1.38, 1.07));
    rig.add(mesh(G.box, b, [0, 0.68, -0.52], [0.5, 0.56, 0.2])); rig.add(mesh(G.box, Pt, [0, 0.8, -0.63], [0.34, 0.1, 0.03]));
    for (const s of [-1, 1]) { rig.add(mesh(G.cyl, g, [s * 0.15, 0.36, -0.53], [0.085, 0.12, 0.085])); rig.add(mesh(G.cyl, flat('#ff9a3d'), [s * 0.15, 0.29, -0.53], [0.06, 0.03, 0.06])); rig.add(mesh(G.cyl, b, [s * 0.2, 0.1, 0.06], [0.175, 0.16, 0.21])); rig.add(mesh(G.cyl, P, [s * 0.2, 0.155, 0.06], [0.18, 0.035, 0.215])); rig.add(mesh(G.cyl, g, [s * 0.2, 0.025, 0.07], [0.185, 0.05, 0.235])); }
    for (const a of arms) { manga(a, b, 0.14, 0.32); a.add(mesh(G.sphere, b, [0, 0, 0], 0.16)); a.add(mesh(G.cyl, P, [0, -0.13, 0], [0.146, 0.05, 0.146])); a.add(mesh(G.cyl, g, [0, -0.29, 0], [0.145, 0.045, 0.145])); a.add(mesh(G.sphere, toon('#e4e8f2'), [0, -0.37, 0], 0.125)); }
  },
};
let _es = null;
function ESTR() { if (!_es) { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * PI / 5, r = i % 2 ? 0.45 : 1; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } _es = new THREE.ShapeGeometry(s); _es.userData.keep = true; } return _es; }
/** Viste el cuerpo. Devuelve false si esa ropa no existe (y entonces lleva la sudadera de siempre). */
export function viste(ro, rig, arms, cl, piel) { const f = Object.hasOwn(ROPA, ro || '') && ROPA[ro]; if (!f) return false; f(rig, arms, cl, piel); return true; }
const GORDA = { plumas: 1.1, chubasquero: 1.04, astro: 1.13 };   // con esta ropa, lo del cuello va un poco más fuera

// ---------- Cabeza ----------
const GORROS = {
  pescador(g, y) {
    const t = toon('#d9b26a', { side: THREE.DoubleSide }), T = toon('#c0954c');
    g.add(mesh(new THREE.CylinderGeometry(0.33, 0.45, 0.34, 26), toon('#d9b26a'), [0, y + 0.06, -0.02])); g.add(mesh(new THREE.CylinderGeometry(0.45, 0.7, 0.17, 30, 1, true), t, [0, y - 0.17, -0.02]));
    g.add(mesh(new THREE.CylinderGeometry(0.435, 0.46, 0.08, 26), T, [0, y - 0.075, -0.02]));
    const a = new THREE.Group(); a.position.set(0.24, y - 0.04, 0.4); a.rotation.y = 0.5; a.add(mesh(G.sphere, lisa('#ff6a3d'), [0, 0, 0], [0.075, 0.045, 0.03])); a.add(mesh(G.cone, lisa('#ff6a3d'), [0.085, 0, 0], [0.04, 0.06, 0.02], [0, 0, PI / 2])); a.add(mesh(G.sphere, flat('#ffffff'), [-0.035, 0.01, 0.028], 0.013)); g.add(a);   // un pececito
  },
  vaquero(g, y) {
    const m = toon('#9a5f34'), M = toon('#6f4021');
    g.add(mesh(new THREE.CylinderGeometry(0.31, 0.42, 0.36, 24), m, [0, y + 0.08, -0.02], [1, 1, 0.92])); g.add(mesh(G.sphere, m, [-0.11, y + 0.25, -0.02], [0.17, 0.1, 0.28])); g.add(mesh(G.sphere, m, [0.11, y + 0.25, -0.02], [0.17, 0.1, 0.28]));
    g.add(mesh(new THREE.CylinderGeometry(0.4, 0.435, 0.08, 24), M, [0, y - 0.03, -0.02], [1, 1, 0.93])); g.add(mesh(G.sphere, m, [0, y - 0.1, 0], [0.7, 0.035, 0.56]));
    for (const s of [-1, 1]) g.add(mesh(G.sphere, m, [s * 0.62, y - 0.03, 0], [0.15, 0.045, 0.4], [0, 0, s * 0.9]));
    g.add(mesh(ESTR(), lisa('#ffd23f'), [0, y - 0.02, 0.385], 0.085, [-0.2, 0, 0]));
  },
  corflor(g, y) {
    const C = ['#ff6fa5', '#ffffff', '#ffb020', '#c79bff', '#ff6a3d', '#7fd6ff'];
    g.add(mesh(new THREE.TorusGeometry(0.44, 0.04, 7, 28), toon('#3f9a45'), [0, y - 0.07, 0], [1, 1, 1], [PI / 2 + 0.12, 0, 0]));
    for (let i = 0; i < 11; i++) { const a = i / 11 * 2 * PI, f = flor(g, toon(C[i % 6]), i % 2 ? 0.12 : 0.145, [Math.sin(a) * 0.46, y - 0.05 - Math.cos(a) * 0.05, Math.cos(a) * 0.46], i % 6 === 2 ? '#fff3c4' : '#ffd23f'); f.rotation.set(-0.45, a, 0, 'YXZ'); }
    for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * 2 * PI; g.add(mesh(petal(), toon('#58b85c'), [Math.sin(a) * 0.47, y - 0.02, Math.cos(a) * 0.47], [0.05, 0.11, 0.03], [0, a, 0.7])); }
  },
  mediococo(g, y) {
    g.add(mesh(G.half, toon('#8a5328'), [0, y - 0.16, 0], [0.53, 0.44, 0.53])); g.add(mesh(new THREE.TorusGeometry(0.515, 0.045, 8, 30), toon('#fff3dc'), [0, y - 0.155, 0], [1, 1, 1], [PI / 2, 0, 0]));
    for (let i = 0; i < 12; i++) { const a = i * 2.4, u = 0.25 + (i % 5) * 0.14; g.add(mesh(G.box, lisa('#6b3d1b'), [Math.sin(a) * 0.53 * Math.sqrt(1 - u * u), y - 0.16 + u * 0.445, Math.cos(a) * 0.53 * Math.sqrt(1 - u * u)], [0.012, 0.09, 0.02], [-0.3, a, 0.35 * (i % 3 - 1)])); }
    const s = new THREE.Group(); s.position.set(0.2, y + 0.22, 0.05); s.rotation.z = -0.4; s.add(mesh(G.cyl, toon('#f3e2bf'), [0, 0.12, 0], [0.016, 0.36, 0.016]));
    for (let i = 0; i < 8; i++) s.add(mesh(new THREE.ConeGeometry(0.27, 0.13, 3, 1, true, i * PI / 4, PI / 4), toon(i % 2 ? '#ffffff' : '#ff3d7f', { side: THREE.DoubleSide }), [0, 0.3, 0])); s.add(mesh(G.sphere, toon('#ffd23f'), [0, 0.37, 0], 0.03)); g.add(s);   // sombrillita
    const p = new THREE.Group(); p.position.set(-0.22, y + 0.2, 0.08); p.rotation.z = 0.35; p.add(mesh(G.cyl, toon('#3fc3ff'), [0, 0.14, 0], [0.032, 0.34, 0.032])); p.add(mesh(G.cyl, toon('#ffffff'), [0, 0.12, 0], [0.034, 0.05, 0.034])); p.add(mesh(G.cyl, toon('#ffffff'), [0, 0.24, 0], [0.034, 0.05, 0.034])); g.add(p);
  },
  cascos(g, y, a) {
    const n = toon('#2b2d42'), c = toon('#ff3d7f'), R = a.r + 0.03;
    g.add(mesh(new THREE.TorusGeometry(1, 0.075, 8, 30, PI), n, [0, y - 0.5, -0.03], [R, 0.6, 0.9])); g.add(mesh(new THREE.TorusGeometry(1, 0.05, 8, 20, PI * 0.5), c, [0, y - 0.465, -0.03], [R * 0.98, 0.6, 1.5], [0, 0, PI * 0.25]));
    for (const s of [-1, 1]) { g.add(mesh(G.cyl, n, [s * (R + 0.03), y - 0.52, -0.03], [0.21, 0.13, 0.21], [0, 0, PI / 2])); g.add(mesh(G.cyl, c, [s * (R + 0.105), y - 0.52, -0.03], [0.15, 0.05, 0.15], [0, 0, PI / 2])); g.add(mesh(G.cyl, flat('#ffffff'), [s * (R + 0.135), y - 0.52, -0.03], [0.05, 0.012, 0.05], [0, 0, PI / 2])); }
  },
  pirata(g, y) {
    const n = toon('#2a2733'), o = toon('#ffd23f');
    g.add(mesh(G.half, n, [0, y - 0.14, -0.02], [0.44, 0.36, 0.44]));
    const s = new THREE.Shape(); s.moveTo(-0.72, 0); s.quadraticCurveTo(-0.5, 0.2, -0.3, 0.36); s.quadraticCurveTo(0, 0.56, 0.3, 0.36); s.quadraticCurveTo(0.5, 0.2, 0.72, 0); s.quadraticCurveTo(0, -0.14, -0.72, 0);
    const e = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false, curveSegments: 10 }), e2 = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false, curveSegments: 10 });
    g.add(mesh(e, n, [0, y - 0.06, 0.34], 1, [-0.22, 0, 0])); g.add(mesh(e2, o, [0, y - 0.075, 0.335], [1.06, 1.1, 1], [-0.22, 0, 0])); g.add(mesh(e, n, [0, y - 0.06, -0.42], [1, 0.85, 1], [0.25, 0, 0]));
    const c = new THREE.Group(); c.position.set(0, y + 0.13, 0.36); c.rotation.x = -0.22; for (const k of [-1, 1]) { c.add(mesh(G.cyl, lisa('#fffaf0'), [0, -0.035, 0.02], [0.022, 0.36, 0.022], [0, 0, k * 1.05])); for (const q of [-1, 1]) c.add(mesh(G.sphere, lisa('#fffaf0'), [k * q * 0.155, q * 0.09 - 0.035, 0.02], 0.036)); }
    coco(c, 0, 0, 0.05, 0.115); g.add(c);
  },
  vikingo(g, y) {
    const p = toon('#b4bfce'), o = toon('#e8b13a'), cu = toon('#fff1d6');
    g.add(mesh(G.half, p, [0, y - 0.17, 0], [0.51, 0.46, 0.51])); g.add(mesh(new THREE.CylinderGeometry(0.525, 0.535, 0.12, 28), o, [0, y - 0.13, 0])); g.add(mesh(G.torus, o, [0, y - 0.15, 0], [0.485, 0.42, 0.42], [0, PI / 2, 0])); g.add(mesh(G.sphere, o, [0, y + 0.29, 0], 0.06));
    for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI + 0.39; g.add(mesh(petal(), lisa('#fff1b8'), [Math.sin(a) * 0.535, y - 0.13, Math.cos(a) * 0.535], 0.027)); }
    for (const s of [-1, 1]) { g.add(mesh(G.cyl, o, [s * 0.5, y + 0.0, 0], [0.12, 0.07, 0.12], [0, 0, s * -1.1])); for (let i = 0; i < 7; i++) { const t = i / 6; g.add(mesh(anillo(), cu, [s * (0.55 + Math.sin(t * 1.7) * 0.2), y + 0.02 + t * 0.44, 0], 0.105 * (1 - t * 0.74))); } }
  },
  mago(g, y) {
    const m = toon('#5b3fd6'), M = toon('#ffd23f'), e = lisa('#ffe27a');
    g.add(mesh(G.sphere, m, [0, y - 0.1, 0], [0.69, 0.045, 0.66])); g.add(mesh(new THREE.CylinderGeometry(0.29, 0.44, 0.34, 24), m, [0, y + 0.07, 0])); g.add(mesh(new THREE.CylinderGeometry(0.16, 0.29, 0.32, 20), m, [0.03, y + 0.37, -0.01], 1, [0, 0, -0.16])); g.add(mesh(G.cone, m, [0.15, y + 0.61, -0.02], [0.17, 0.34, 0.17], [0, 0, -0.75])); g.add(mesh(G.sphere, M, [0.29, y + 0.72, -0.02], 0.055));
    g.add(mesh(new THREE.CylinderGeometry(0.425, 0.45, 0.09, 24), M, [0, y - 0.035, 0]));
    for (const [a, h, r, k] of [[0.35, 0.14, 0.4, 0.075], [-0.5, 0.24, 0.355, 0.06], [0.1, 0.36, 0.27, 0.055], [2.2, 0.16, 0.4, 0.075], [3.6, 0.3, 0.32, 0.065], [4.6, 0.15, 0.4, 0.065], [1.35, 0.27, 0.35, 0.05]]) g.add(mesh(ESTR(), e, [Math.sin(a) * r + (h > 0.3 ? 0.03 : 0), y + h, Math.cos(a) * r], k, [-0.3, a, 0.2]));
  },
};
/** Gorro de la tienda, o null si no es de los de aquí. */
export function gorro(id, a) { const f = Object.hasOwn(GORROS, id) && GORROS[id]; if (!f) return null; const g = new THREE.Group(); f(g, a.top, a); return g; }

// ---------- Gafas ----------
const GAFAS = {
  corazon(g, x, y, z) {
    const m = toon('#ff2f6d'), b = flat('#ffb3cc');
    for (const s of [-1, 1]) { const c = new THREE.Group(); c.position.set(s * Math.max(x, 0.17), y, z + 0.05); c.rotation.y = s * 0.12; for (const k of [-1, 1]) c.add(mesh(G.cyl, m, [k * 0.062, 0.04, 0], [0.083, 0.045, 0.083], [PI / 2, 0, 0])); c.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.045, 4), m, [0, -0.026, 0], [1.32, 1, 1.32], [PI / 2, 0, 0])); c.add(mesh(G.sphere, b, [-0.065, 0.06, 0.028], [0.026, 0.02, 0.008], [0, 0, 0.6])); g.add(c); }
    g.add(mesh(G.box, m, [0, y + 0.03, z + 0.05], [0.12, 0.03, 0.03]));
  },
  tresd(g, x, y, z) {
    const b = toon('#fdfcf6'), w = Math.max(x, 0.17);
    g.add(mesh(G.box, b, [0, y, z + 0.055], [w * 2 + 0.34, 0.25, 0.03]));
    g.add(mesh(G.box, flat('#ff3b4a'), [-w, y, z + 0.075], [0.235, 0.155, 0.012])); g.add(mesh(G.box, flat('#27b6ff'), [w, y, z + 0.075], [0.235, 0.155, 0.012]));
    for (const s of [-1, 1]) { g.add(mesh(G.box, flat('#ffffff'), [s * w - 0.05, y + 0.02, z + 0.084], [0.022, 0.09, 0.004], [0, 0, -0.4])); g.add(mesh(G.box, b, [s * (w + 0.18), y + 0.03, z - 0.12], [0.03, 0.11, 0.36], [0, -s * 0.12, 0])); }
  },
  aviador(g, x, y, z) {
    const o = toon('#ffc93c', { thick: 0.003 }), l = flat('#3a5a78'), w = Math.max(x, 0.17);
    for (const s of [-1, 1]) { g.add(mesh(G.torus, o, [s * w, y - 0.015, z + 0.055], [0.142, 0.135, 0.16], [0, 0, 0])); g.add(mesh(G.sphere, l, [s * w, y - 0.015, z + 0.05], [0.135, 0.128, 0.022])); g.add(mesh(G.box, flat('#a9cfe8'), [s * w - 0.04, y + 0.03, z + 0.073], [0.028, 0.12, 0.004], [0, 0, -0.55])); g.add(mesh(G.cyl, o, [s * (w + 0.17), y + 0.04, z - 0.1], [0.014, 0.34, 0.014], [PI / 2, 0, -s * 0.2])); }
    g.add(mesh(G.cyl, o, [0, y + 0.07, z + 0.06], [0.014, w * 1.5, 0.014], [0, 0, PI / 2])); g.add(mesh(G.cyl, o, [0, y + 0.01, z + 0.06], [0.013, 0.11, 0.013], [0, 0, PI / 2]));
  },
  esqui(g, x, y, z, a) {
    const R = Math.max(a.r * 1.0, z + 0.05), D = { side: THREE.DoubleSide }, fr = toon('#ffffff', D), ci = toon('#ff6a3d', D);
    const ban = (r, h, m, a0, l, dy = 0) => g.add(mesh(new THREE.CylinderGeometry(r, r, h, 30, 1, true, a0, l), m, [0, y + dy, 0]));
    ban(R, 0.3, fr, -0.86, 1.72); ban(R + 0.012, 0.22, flat('#ff8a2b'), -0.79, 1.58); ban(R + 0.016, 0.075, flat('#ffc24a'), -0.79, 1.58, 0.06); ban(R + 0.02, 0.2, flat('#fff1c9'), 0.3, 0.09); ban(R + 0.02, 0.2, flat('#fff1c9'), 0.46, 0.04);
    ban(a.r * 1.02, 0.12, ci, 0.8, 2 * PI - 1.6);
  },
};
export function gafas(id, a) { const f = Object.hasOwn(GAFAS, id) && GAFAS[id]; if (!f) return null; const g = new THREE.Group(); f(g, a.eyeX, a.eyeY, a.eyeZ, a); return g; }

// ---------- Cuello ----------
const CUELLOS = {
  corbata(g, y) {
    const r = toon('#e63946'), o = lisa('#ffd23f'), c = new THREE.Group(); c.position.set(0, y - 0.07, 0.4);
    c.add(mesh(new THREE.CylinderGeometry(0.075, 0.05, 0.1, 4), r, [0, 0, 0], [1, 1, 0.6], [0, PI / 4, 0])); c.add(mesh(new THREE.CylinderGeometry(0.055, 0.115, 0.36, 4), r, [0, -0.21, 0.055], [1, 1, 0.4], [-0.2, 0, 0])); c.add(mesh(new THREE.ConeGeometry(0.115, 0.1, 4), r, [0, -0.435, 0.1], [1, 1, 0.4], [PI - 0.2, 0, 0]));
    for (const [dy, w] of [[-0.14, 0.11], [-0.25, 0.14], [-0.36, 0.165]]) c.add(mesh(G.box, o, [0, dy, 0.085 - dy * 0.13], [w, 0.032, 0.02], [-0.2, 0, 0.45])); g.add(c);
    g.add(cuello0(toon('#ffffff'), 0.29, 0.5, y - 0.02, -0.03, 0.12));
  },
  bufanda(g, y) {
    const a = toon('#ff6a3d'), b = toon('#fff3dc'); g.add(mesh(new THREE.TorusGeometry(0.34, 0.105, 10, 28), a, [0, y + 0.02, 0.02], [1, 0.98, 1], [PI / 2 - 0.08, 0, 0])); g.add(mesh(new THREE.TorusGeometry(0.34, 0.06, 8, 28), b, [0, y + 0.03, 0.02], [1.13, 1.11, 0.5], [PI / 2 - 0.08, 0, 0]));
    const c = new THREE.Group(); c.position.set(0.2, y - 0.05, 0.36); c.rotation.set(-0.2, 0.25, 0.12); for (let i = 0; i < 4; i++) c.add(mesh(G.box, i % 2 ? b : a, [0, -0.06 - i * 0.1, 0.03], [0.19, 0.1, 0.07])); for (let i = -1; i <= 1; i++) c.add(mesh(G.box, a, [i * 0.06, -0.45, 0.03], [0.035, 0.09, 0.04])); g.add(c);
  },
  collar(g, y) { const C = ['#ff6fa5', '#ffd23f', '#ffffff', '#ff6a3d', '#c79bff']; for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * PI, q = Math.cos(a) + 1, f = flor(g, toon(C[i % 5]), 0.098, [Math.sin(a) * 0.4, y - q * 0.12, Math.cos(a) * 0.38 + 0.055], C[i % 5] === '#ffd23f' ? '#ff6a3d' : '#ffd23f'); f.rotation.set(-0.35, a, 0, 'YXZ'); } },
  medalla(g, y) {
    const az = toon('#2f6fe0'), bl = lisa('#ffffff'), o = toon('#ffd23f'), O = toon('#e39a12');
    for (const s of [-1, 1]) { g.add(mesh(G.box, az, [s * 0.12, y - 0.14, 0.415], [0.085, 0.36, 0.03], [-0.32, 0, -s * 0.52])); g.add(mesh(G.box, bl, [s * 0.12, y - 0.14, 0.427], [0.026, 0.36, 0.03], [-0.32, 0, -s * 0.52])); }
    const c = new THREE.Group(); c.position.set(0, y - 0.39, 0.475); c.rotation.x = -0.1; c.add(mesh(G.cyl, o, [0, 0, 0], [0.155, 0.045, 0.155], [PI / 2, 0, 0])); c.add(mesh(G.cyl, O, [0, 0, 0.015], [0.115, 0.03, 0.115], [PI / 2, 0, 0])); coco(c, 0, 0.005, 0.03, 0.085, 1); g.add(c);
  },
  pin(g, y) { const c = dosCocos(0.125, 1); c.position.set(0.2, y - 0.23, 0.42); c.rotation.set(-0.12, 0.42, 0); g.add(c); destello(g, [[0.37, y - 0.11, 0.46, 0.075], [0.08, y - 0.33, 0.52, 0.05]]); },
  diamantes(g, y) {
    const d = toon('#dff6ff', { thick: 0.003 }), D = toon('#9fdcff', { thick: 0.003 }), geo = new THREE.OctahedronGeometry(1);
    for (let i = 0; i < 22; i++) { const a = i / 22 * 2 * PI, q = Math.cos(a) + 1; g.add(mesh(geo, i % 2 ? D : d, [Math.sin(a) * 0.38, y - q * 0.13, Math.cos(a) * 0.37 + 0.06], [0.058, 0.065, 0.058], [0, a, 0])); }
    const c = new THREE.Group(); c.position.set(0, y - 0.42, 0.485); c.rotation.x = -0.1; c.add(mesh(new THREE.CylinderGeometry(0.1, 0.17, 0.07, 6), d, [0, 0.045, 0], [1, 1, 0.42])); c.add(mesh(new THREE.ConeGeometry(0.17, 0.19, 6), D, [0, -0.085, 0], [1, 1, 0.42], [PI, 0, 0])); c.add(mesh(G.box, flat('#ffffff'), [-0.045, 0.03, 0.075], [0.03, 0.04, 0.01], [0, 0, 0.3])); g.add(c);
    destello(g, [[0.17, y - 0.32, 0.54, 0.085], [-0.26, y - 0.16, 0.47, 0.055]]);
  },
};
export function cuello(id, y, ro) { const f = Object.hasOwn(CUELLOS, id) && CUELLOS[id]; if (!f) return null; const g = new THREE.Group(); f(g, y); ancho(g, ro); return g; }
export function ancho(g, ro) { const k = GORDA[ro]; if (k) { g.scale.set(k, 1, k); if (ro === 'astro') g.position.y = -0.03; } }

// ---------- Auras ----------
// Cada aura es una sola malla: las partículas las mueve la tarjeta gráfica, así que cuesta un dibujo por jugador y nada de procesador.
let fija = -1;   // para los dibujos quietos de la tienda
const T = { get value() { return fija >= 0 ? fija : (performance.now() / 1000) % 3600; } };
/** Dibuja algo con las auras paradas siempre en el mismo instante. */
export function quieta(f, t = 7.3) { fija = t; try { return f(); } finally { fija = -1; } }
const AURAS = {
  estrellas: { n: 20, v: `float a=s.y*6.283+t*(s.z>.5?.45:-.3);c=vec3(cos(a)*(.78+.3*s.z),.15+s.w*2.15+.1*sin(t*1.7+s.x*9.),sin(a)*(.78+.3*s.z));e=(.24+.17*s.x)*(.45+.55*abs(sin(t*1.6+s.x*17.)));g=t*.6+s.x*6.;z=mix(vec3(1.,.82,.22),s.w>.66?vec3(1.):vec3(1.,.62,.85),step(.55,s.z));`,
    f: `float a=atan(u.x,u.y),r=length(u),q=abs(mod(a+.6283,1.2566)-.6283);float d=r*cos(q)+r*sin(q)*1.35;d=.62-d;k=vec4(z,1.);borde(k,d,.13);` },
  amor: { n: 17, v: `float k=fract(t*.24+s.x);float a=s.y*6.283+k*1.4;float R=.72+.32*s.z;c=vec3(cos(a)*R,.05+k*2.35,sin(a)*R);e=(.27+.17*s.w)*sin(k*3.1416)+.02;g=.35*sin(t*2.+s.x*9.);z=s.z>.6?vec3(1.,.55,.72):s.z>.3?vec3(1.,.18,.42):vec3(1.,.36,.55);`,
    f: `vec2 p=u*.66+vec2(0.,.53);p.x=abs(p.x);vec2 h1=p-vec2(.25,.75),h2=p-vec2(0.,1.),h3=p-.5*max(p.x+p.y,0.);float d=p.y+p.x>1.?sqrt(dot(h1,h1))-.35355:sqrt(min(dot(h2,h2),dot(h3,h3)))*sign(p.x-p.y);k=vec4(length(u-vec2(-.4,.38))<.14?vec3(1.):z,1.);borde(k,-d,.075);` },
  fuego: { n: 40, v: `float k=fract(t*(.55+.35*s.w)+s.x);float a=s.y*6.283;float R=.74*(1.-.32*k)+.1*s.z;c=vec3(cos(a)*R+.05*sin(t*5.+s.x*20.),.1+k*(.75+.95*s.z),sin(a)*R);e=.6*(1.-k)*(.65+.5*s.w)+.03;g=.18*sin(t*4.+s.y*20.);z=vec3(k,0.,0.);`,
    f: `vec2 p=u;p.y+=.25;float w=p.y>0.?max(0.,1.-p.y/1.15):1.;float r=p.y>0.?abs(p.x)/(.62*w*(.55+.45*w)+.001):length(p)/.62;float d=1.-r;if(p.y>1.15)d=-1.;k=vec4(mix(vec3(1.,.42,.1),vec3(.95,.2,.12),z.x),1.);vec2 q=vec2(u.x,u.y+.42);if(length(q*vec2(1.,.62))<.34)k.rgb=mix(vec3(1.,.86,.3),vec3(1.,.6,.15),z.x);k.a=smoothstep(0.,.08,d)*(1.-z.x*z.x*.6);` },
  rayos: { n: 12, v: `float q=t*1.5+s.x*7.;float i=floor(q),k=fract(q);float a=6.283*fract(sin(i*12.9+s.y*78.2)*437.5);float h=fract(sin(i*39.3+s.z*11.7)*271.3);c=vec3(cos(a)*.86,.3+h*1.65,sin(a)*.86);e=k<.6?.66*(k<.08?k/.08:1.)*(.7+.5*s.w):0.;g=(h-.5)*1.3+(k>.2&&k<.3?.35:0.);z=vec3(k);`,
    f: `vec2 V[7];V[0]=vec2(.1,.93);V[1]=vec2(-.55,-.12);V[2]=vec2(-.08,-.1);V[3]=vec2(-.3,-.93);V[4]=vec2(.55,.2);V[5]=vec2(.08,.18);V[6]=vec2(.5,.93);float q=dot(u-V[0],u-V[0]),o=1.;for(int i=0;i<7;i++){vec2 A=V[i],B=V[i==0?6:i-1],E=B-A,W=u-A,C=W-E*clamp(dot(W,E)/dot(E,E),0.,1.);q=min(q,dot(C,C));bvec3 X=bvec3(u.y>=A.y,u.y<B.y,E.x*W.y>E.y*W.x);if(all(X)||all(not(X)))o=-o;}float d=-o*sqrt(q);k=vec4(d>.17?vec3(1.,1.,.8):vec3(1.,.83,.14),1.);borde(k,d,.075);` },
  billetes: { n: 27, v: `float k=fract(t*.2+s.x);float a=s.y*6.283+.9*sin(t*.7+s.z*6.);float R=.62+.45*s.z;c=vec3(cos(a)*R+.1*sin(t*2.3+s.x*8.),2.75-k*2.75,sin(a)*R);e=.5*smoothstep(0.,.06,k)*(1.-smoothstep(.94,1.,k));g=.6*sin(t*1.9+s.w*7.);f=cos(t*(1.6+s.w*1.8)+s.x*12.);z=vec3(f>0.?1.:.86);`,
    f: `vec2 p=vec2(abs(u.x),abs(u.y)*1.75);float d=min(.95-p.x,.95-p.y);k=vec4(vec3(.36,.8,.5)*z.x,1.);if(d>.16&&d<.23)k.rgb=vec3(.8,.97,.82)*z.x;vec2 o=vec2(u.x,u.y*1.12);if(length(o)<.4)k.rgb=vec3(.93,1.,.9);if(length(o-vec2(.13,-.02))<.19)k.rgb=vec3(.5,.29,.14);if(length(o+vec2(.11,0.))<.225)k.rgb=vec3(.63,.38,.19);if(length(o-vec2(-.17,.05))<.045||length(o-vec2(-.05,.05))<.045||length(o-vec2(-.11,-.07))<.045)k.rgb=vec3(.2,.1,.04);borde(k,d,.09);` },
  energia: { n: 54, v: `float h=fract(s.x+t*.16);float a=h*7.5+t*1.5+(s.y>.5?3.1416:0.);float R=.84+.12*sin(h*9.4+t*2.);c=vec3(cos(a)*R,.03+h*2.4,sin(a)*R);e=(.24+.12*s.z)*sin(h*3.1416)+.05;if(s.w>.8){a=s.y*6.283-t*.9;c=vec3(cos(a)*.98,.06,sin(a)*.98);e=.2;}g=0.;z=mix(vec3(.1,.85,.8),vec3(.72,1.,.36),h);`,
    f: `float r=length(u);float d=1.-r;k=vec4(mix(z,vec3(1.),smoothstep(.45,.75,d)),smoothstep(0.,.62,d));` },
};
const auraMat = new Map();
let auraGeo = null;
/** El aura, lista para colgar del animal, o null. */
export function aura(id) {
  const A = Object.hasOwn(AURAS, id || '') && AURAS[id]; if (!A) return null;
  let m = auraMat.get(id);
  if (!m) {
    m = new THREE.ShaderMaterial({
      uniforms: { t: T }, transparent: true, depthWrite: false,
      vertexShader: `uniform float t;attribute vec4 s;varying vec2 u;varying vec3 z;void main(){u=position.xy*2.;vec3 c;float e=0.,g=0.,f=1.;${A.v}vec4 m=modelViewMatrix*vec4(c,1.);float S=length(modelMatrix[1].xyz);vec4 o=modelViewMatrix*vec4(0.,c.y,0.,1.);e*=1.-step(o.z,m.z)*step(.8,c.y)*step(c.y,1.95)*(1.-smoothstep(.42,.7,abs(m.x-o.x)/S));vec2 p=position.xy*e*S;p.x*=f;float sn=sin(g),cs=cos(g);m.xy+=vec2(p.x*cs-p.y*sn,p.x*sn+p.y*cs);gl_Position=projectionMatrix*m;}`,
      fragmentShader: `varying vec2 u;varying vec3 z;void borde(inout vec4 k,float d,float w){float a=fwidth(d)+.001;k.rgb=mix(vec3(.114,.106,.227),k.rgb,smoothstep(w-a,w+a,d));k.a*=smoothstep(-a,a,d);}void main(){vec4 k;${A.f}if(k.a<.02)discard;gl_FragColor=k;}`,
    });
    m.userData = { keep: true, outlineParameters: { visible: false } }; auraMat.set(id, m);
  }
  if (!auraGeo) {
    const N = 54, q = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]], P = [], S = [], I = [], no = [], az = (i, k) => (0.5 + (i + 1) * [0.8566749, 0.7338919, 0.6287067, 0.5385973][k]) % 1;   // repartidas por igual
    for (let i = 0; i < N; i++) { for (const [x, y] of q) { P.push(x, y, 0); no.push(0, 0, 1); S.push(az(i, 0), az(i, 1), az(i, 2), az(i, 3)); } I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); }
    auraGeo = { P: new THREE.Float32BufferAttribute(P, 3), no: new THREE.Float32BufferAttribute(no, 3), S: new THREE.Float32BufferAttribute(S, 4), I: new THREE.Uint16BufferAttribute(I, 1), g: new Map() };
  }
  let g = auraGeo.g.get(A.n);
  if (!g) { g = new THREE.BufferGeometry(); g.setAttribute('position', auraGeo.P); g.setAttribute('normal', auraGeo.no); g.setAttribute('s', auraGeo.S); g.setIndex(auraGeo.I); g.setDrawRange(0, A.n * 6); g.userData.keep = true; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.2, 0), 1.9); g.boundingBox = new THREE.Box3(new THREE.Vector3(-0.5, 0, -0.5), new THREE.Vector3(0.5, 2, 0.5)); auraGeo.g.set(A.n, g); }
  const o = new THREE.Mesh(g, m); o.name = 'aura'; o.userData.aura = 1; o.renderOrder = 3; o.raycast = () => {};
  return o;
}
export { destello, TINTA };

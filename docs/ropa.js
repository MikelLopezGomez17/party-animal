// CoCo Party: los dibujos 3D de lo que vende la tienda (ropa, cabeza, cuello, gafas y auras). Los animales están en animales.js.
// La ropa siempre deja ver bien el color de cada jugador (cl): en los minijuegos es lo que dice quién es quién.
import * as THREE from 'three';
import { toon, flat, mesh, G } from './scene.js';
import { choca } from './animales.js';

const PI = Math.PI, TINTA = '#1d1b3a';
const lisa = (c) => toon(c, { outline: false });
const mezcla = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
const osc = (c, k = 0.3) => mezcla(c, '#14122b', k), cla = (c, k = 0.35) => mezcla(c, '#ffffff', k);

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
// La manga acaba en un hombro redondo que se funde con el cuerpo
export const manga = (arm, mat, r = 0.112, l = 0.36) => arm.add(mesh(G.sphere, mat, [0, 0, 0], [r * 1.12, r * 1.12, r * 1.12]), mesh(HOMBRO(), mat, [0, 0, 0], [r, l, r]));
let _ho = null; const HOMBRO = () => { if (!_ho) { _ho = new THREE.CylinderGeometry(1.1, 0.98, 1, 16); _ho.translate(0, -0.5, 0); _ho.userData.keep = true; } return _ho; };
const corta = (arm, mat, piel, fr) => { arm.add(mesh(G.cyl, piel, [0, -0.2, 0], [0.085, 0.32, 0.085])); arm.add(mesh(G.sphere, mat, [0, 0, 0], 0.135)); arm.add(mesh(G.cyl, mat, [0, -0.09, 0], [0.135, 0.19, 0.135])); if (fr) arm.add(mesh(G.cyl, fr, [0, -0.175, 0], [0.14, 0.035, 0.14])); };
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
  vaquera(rig, arms, cl, piel, an) {
    const d = toon('#4f7fc0'), D = toon('#3a629b'), hi = lisa('#ffc861'), P = lisa(cl);
    rig.add(bola(d)); rig.add(bola(P, 1.014, 0, 2.6, 0.42)); rig.add(cuello0(toon(cl), 0.26, 0.5, 0.96, -0.08)); solapas(rig, toon('#6f9bd4'), 0.9, 0.2);
    for (const s of [-1, 1]) {
      rig.add(bola(hi, 1.02, 0.5, 2.5, 0.02, PI / 2 + s * 0.44)); rig.add(pega(mesh(G.box, lisa('#3a629b'), [0, 0, 0], [0.15, 0.13, 0.02]), s * 0.85, 1.32, 1.01)); rig.add(pega(mesh(G.box, hi, [0, 0, 0], [0.15, 0.014, 0.026]), s * 0.85, 1.24, 1.012));
      for (const t of [1.2, 1.6, 2.0]) rig.add(pega(mesh(G.sphere, hi, [0, 0, 0], [0.024, 0.024, 0.014]), s * 0.53, t, 1.015));
    }
    rig.add(bola(D, 1.016, 2.2, 2.5, PI - 0.45, -PI / 2));
    const e = new THREE.Group(); e.add(mesh(G.cyl, P, [0, 0, 0], [0.19, 0.025, 0.19], [PI / 2, 0, 0])); e.add(mesh(ESTR(), lisa('#ffffff'), [0, 0, 0.018], 0.14)); if (an === 'dragon') e.scale.setScalar(0.8); rig.add(pega(e, PI, an === 'dragon' ? 1.58 : 1.2, 1.01));
    for (const a of arms) { manga(a, d, 0.118); a.add(mesh(G.cyl, D, [0, -0.29, 0], [0.13, 0.075, 0.13])); a.add(mesh(G.cyl, lisa(cl), [0, -0.335, 0], [0.12, 0.03, 0.12])); }
  },
  plumas(rig, arms, cl) {
    const P = toon(cl), C = toon(cla(cl, 0.22)), z = lisa('#e8ebf2');
    for (const [y, r, h] of [[0.86, 0.38, 0.13], [0.7, 0.49, 0.13], [0.53, 0.535, 0.135], [0.35, 0.5, 0.135], [0.2, 0.38, 0.11]]) rig.add(mesh(G.sphere, y === 0.53 || y === 0.2 ? C : P, [0, y, 0], [r, h, r * 0.93]));
    rig.add(cuello0(P, 0.29, 1.7, 1.01, -0.01, 0.1)); rig.add(mesh(G.box, z, [0, 0.56, 0.485], [0.035, 0.62, 0.03], [-0.03, 0, 0])); rig.add(mesh(G.box, lisa('#ffd23f'), [0, 0.82, 0.41], [0.05, 0.08, 0.04]));
    for (const a of arms) { for (let i = 0; i < 3; i++) a.add(mesh(G.sphere, i === 1 ? C : P, [0, -0.04 - i * 0.115, 0], [0.155 - i * 0.008, 0.085, 0.155 - i * 0.008])); a.add(mesh(G.cyl, toon(osc(cl)), [0, -0.31, 0], [0.105, 0.04, 0.105])); }
  },
  cuero(rig, arms, cl, piel, an) {
    const k = toon('#2c2b36'), K = toon('#3f3e4d'), pl = lisa('#dfe4ee'), P = lisa(cl);
    rig.add(bola(k)); rig.add(bola(P, 1.014, 0, 2.55, 0.36)); rig.add(cuello0(toon(cl), 0.26, 0.5, 0.96, -0.08)); solapas(rig, K, 0.86, 0.21); solapas(rig, k, 0.95, 0.24);
    for (const s of [-1, 1]) { rig.add(bola(pl, 1.022, 0.55, 2.5, 0.022, PI / 2 + s * 0.38)); rig.add(pega(mesh(G.box, pl, [0, 0, 0], [0.15, 0.018, 0.02]), s * 0.9, 1.75, 1.012, s * 0.5)); }
    rig.add(bola(P, 1.02, 2.15, 2.4, PI - 0.4, -PI / 2)); rig.add(pega(mesh(G.box, pl, [0, 0, 0], [0.09, 0.075, 0.03]), 0.5, 2.28, 1.02));
    const e = new THREE.Group(); e.add(mesh(G.cyl, P, [0, 0, 0], [0.2, 0.025, 0.2], [PI / 2, 0, 0])); const c = dosCocos(0.085); c.position.z = 0.03; e.add(c); if (an === 'dragon') e.scale.setScalar(0.8); rig.add(pega(e, PI, an === 'dragon' ? 1.58 : 1.2, 1.01));
    for (const a of arms) { manga(a, k, 0.12); a.add(mesh(G.cyl, P, [0, -0.13, 0], [0.126, 0.055, 0.126])); a.add(mesh(G.cyl, K, [0, -0.31, 0], [0.126, 0.05, 0.126])); a.add(mesh(G.sphere, K, [0, 0, 0], [0.14, 0.1, 0.14])); }
  },
  esmoquin(rig, arms, cl) {
    const n = toon('#23222e'), bl = lisa('#ffffff'), P = lisa(cl), Pt = toon(cl);
    rig.add(bola(n)); rig.add(bola(bl, 1.012, 0, 2.0, 0.36)); rig.add(bola(P, 1.022, 1.72, 2.12, 1.9));   // fajín, solo por delante: la espalda es del frac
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
    // Dos cohetes a los lados: por el medio cabe cualquier cola
    rig.add(mesh(G.box, g, [0, 0.62, -0.45], [0.42, 0.07, 0.06]));
    for (const s of [-1, 1]) { rig.add(mesh(G.cyl, b, [s * 0.29, 0.62, -0.45], [0.115, 0.36, 0.115])); rig.add(mesh(G.half, Pt, [s * 0.29, 0.8, -0.45], [0.115, 0.13, 0.115])); rig.add(mesh(G.cyl, P, [s * 0.29, 0.52, -0.45], [0.12, 0.05, 0.12])); rig.add(mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.1, 14), g, [s * 0.29, 0.39, -0.45])); rig.add(mesh(G.cyl, flat('#ff9a3d'), [s * 0.29, 0.335, -0.45], [0.075, 0.02, 0.075])); rig.add(mesh(G.cyl, b, [s * 0.2, 0.1, 0.06], [0.175, 0.16, 0.21])); rig.add(mesh(G.cyl, P, [s * 0.2, 0.155, 0.06], [0.18, 0.035, 0.215])); rig.add(mesh(G.cyl, g, [s * 0.2, 0.025, 0.07], [0.185, 0.05, 0.235])); }
    for (const a of arms) { manga(a, b, 0.14, 0.32); a.add(mesh(G.sphere, b, [0, 0, 0], 0.16)); a.add(mesh(G.cyl, P, [0, -0.13, 0], [0.146, 0.05, 0.146])); a.add(mesh(G.cyl, g, [0, -0.29, 0], [0.145, 0.045, 0.145])); a.add(mesh(G.sphere, toon('#e4e8f2'), [0, -0.37, 0], 0.125)); }
  },
};
let _es = null;
function ESTR() { if (!_es) { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * PI / 5, r = i % 2 ? 0.45 : 1; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } _es = new THREE.ShapeGeometry(s); _es.userData.keep = true; } return _es; }
/** Viste el cuerpo. Devuelve false si esa ropa no existe (y entonces lleva la sudadera de siempre). */
export function viste(ro, rig, arms, cl, piel, an) { const f = Object.hasOwn(ROPA, ro || '') && ROPA[ro]; if (!f) return false; f(rig, arms, cl, piel, an); return true; }
/** De qué color va el ribete del agujero de la cola en cada prenda. */
export const ribete = (ro, cl) => ({ rayas: '#ffffff', vaquera: '#ffc861', cuero: '#dfe4ee', esmoquin: '#ffffff', astro: '#b9c2d6', chandal: '#ffd23f' })[ro] || cla(cl, 0.45);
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
  corflor(g, y, a0) {
    const C = ['#ff6fa5', '#ffffff', '#ffb020', '#c79bff', '#ff6a3d', '#7fd6ff'];
    g.add(mesh(new THREE.TorusGeometry(0.44, 0.04, 7, 28), toon('#3f9a45'), [0, y - 0.07, 0], [1, 1, 1], [PI / 2 + 0.12, 0, 0]));
    for (let i = 0; i < 11; i++) { const a = i / 11 * 2 * PI; if (choca(a0, new THREE.Vector3(Math.sin(a) * 0.46, y - 0.05, Math.cos(a) * 0.46), 0.07)) continue; const f = flor(g, toon(C[i % 6]), i % 2 ? 0.12 : 0.145, [Math.sin(a) * 0.46, y - 0.05 - Math.cos(a) * 0.05, Math.cos(a) * 0.46], i % 6 === 2 ? '#fff3c4' : '#ffd23f'); f.rotation.set(-0.45, a, 0, 'YXZ'); }
    for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * 2 * PI; if (!choca(a0, new THREE.Vector3(Math.sin(a) * 0.47, y, Math.cos(a) * 0.47), 0.07)) g.add(mesh(petal(), toon('#58b85c'), [Math.sin(a) * 0.47, y - 0.02, Math.cos(a) * 0.47], [0.05, 0.11, 0.03], [0, a, 0.7])); }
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
  vikingo(g, y, a) {
    const p = toon('#b4bfce'), o = toon('#e8b13a'), cu = toon('#fff1d6');
    g.add(mesh(G.half, p, [0, y - 0.17, 0], [0.51, 0.46, 0.51])); g.add(mesh(new THREE.CylinderGeometry(0.525, 0.535, 0.12, 28), o, [0, y - 0.13, 0])); g.add(mesh(G.torus, o, [0, y - 0.15, 0], [0.485, 0.42, 0.42], [0, PI / 2, 0])); g.add(mesh(G.sphere, o, [0, y + 0.29, 0], 0.06));
    for (let i = 0; i < 8; i++) { const w = i / 8 * 2 * PI + 0.39; g.add(mesh(petal(), lisa('#fff1b8'), [Math.sin(w) * 0.535, y - 0.13, Math.cos(w) * 0.535], 0.027)); }
    // Quien ya tiene cuernos no necesita los del casco; a quien le chocan con las orejas, se le adelantan
    if (!a.sale.some((q) => q.pts)) for (const s of [-1, 1]) {
      const w = new THREE.Group(), pon = (m) => { m.userData.adorno = 1; w.add(m); }; if (choca(a, new THREE.Vector3(s * 0.62, y + 0.1, 0), 0.08)) w.rotation.y = -s * 0.62; g.add(w);
      pon(mesh(G.cyl, o, [s * 0.5, y + 0.0, 0], [0.12, 0.07, 0.12], [0, 0, s * -1.1])); for (let i = 0; i < 7; i++) { const t = i / 6; pon(mesh(anillo(), cu, [s * (0.55 + Math.sin(t * 1.7) * 0.2), y + 0.02 + t * 0.44, 0], 0.105 * (1 - t * 0.74))); }
    }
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
/** Patillas (o la goma de esquiar): una tira que rodea la cabeza a la altura de los ojos desde (x0, z0) hasta el ángulo fin. */
export function tira(g, a, mat, x0, z0, alto, fin = 1.8, dy = 0.02) {
  const [, cy, cz, rx, ry, rz] = a.cr, y = a.eyeY + dy, f = Math.sqrt(Math.max(0.3, 1 - ((y - cy) / ry) ** 2)), ex = rx * f + 0.022, ez = rz * f + 0.022, f0 = Math.atan2(x0 / ex, Math.max(0.05, z0 - cz) / ez) + 0.22, N = 14;
  for (const s of [-1, 1]) {
    const cu = new THREE.CatmullRomCurve3([[x0, z0], ...Array.from({ length: 8 }, (_, i) => { const q = f0 + (Math.max(f0 + 0.2, fin) - f0) * i / 7; return [ex * Math.sin(q), cz + ez * Math.cos(q)]; })].map(([x, z]) => new THREE.Vector3(s * x, y, z)));
    const P = [], I = [], nn = [], p = new THREE.Vector3(), t = new THREE.Vector3();
    for (let i = 0; i <= N; i++) { cu.getPointAt(i / N, p); cu.getTangentAt(i / N, t); const h = alto / 2; for (const k of [1, -1]) { P.push(p.x, p.y + k * h, p.z); nn.push(-t.z * -s, 0, t.x * -s); } if (i < N) { const b = i * 2; I.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); } }
    if (s > 0) for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]];
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); geo.setIndex(I); g.add(mesh(geo, mat));
  }
}
const DOS = { side: THREE.DoubleSide };
const GAFAS = {
  corazon(g, x, y, z, a) {
    const m = toon('#ff2f6d'), b = flat('#ffb3cc');
    for (const s of [-1, 1]) { const c = new THREE.Group(); c.position.set(s * Math.max(x, 0.17), y, z + 0.05); c.rotation.y = s * 0.12; for (const k of [-1, 1]) c.add(mesh(G.cyl, m, [k * 0.062, 0.04, 0], [0.083, 0.045, 0.083], [PI / 2, 0, 0])); c.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.045, 4), m, [0, -0.026, 0], [1.32, 1, 1.32], [PI / 2, 0, 0])); c.add(mesh(G.sphere, b, [-0.065, 0.06, 0.028], [0.026, 0.02, 0.008], [0, 0, 0.6])); g.add(c); }
    g.add(mesh(G.box, m, [0, y + 0.03, z + 0.05], [0.12, 0.03, 0.03])); tira(g, a, toon('#ff2f6d', DOS), Math.max(x, 0.17) + 0.12, z + 0.04, 0.045);
  },
  tresd(g, x, y, z, a) {
    const b = toon('#fdfcf6'), w = Math.max(x, 0.17);
    g.add(mesh(G.box, b, [0, y, z + 0.055], [w * 2 + 0.34, 0.25, 0.03]));
    g.add(mesh(G.box, flat('#ff3b4a'), [-w, y, z + 0.075], [0.235, 0.155, 0.012])); g.add(mesh(G.box, flat('#27b6ff'), [w, y, z + 0.075], [0.235, 0.155, 0.012]));
    for (const s of [-1, 1]) { g.add(mesh(G.box, flat('#ffffff'), [s * w - 0.05, y + 0.02, z + 0.084], [0.022, 0.09, 0.004], [0, 0, -0.4])); }
    tira(g, a, toon('#fdfcf6', DOS), w + 0.165, z + 0.05, 0.1, 1.7, 0.03);
  },
  aviador(g, x, y, z, a) {
    const o = toon('#ffc93c', { thick: 0.003 }), l = flat('#3a5a78'), w = Math.max(x, 0.17);
    for (const s of [-1, 1]) { g.add(mesh(G.torus, o, [s * w, y - 0.015, z + 0.055], [0.142, 0.135, 0.16], [0, 0, 0])); g.add(mesh(G.sphere, l, [s * w, y - 0.015, z + 0.05], [0.135, 0.128, 0.022])); g.add(mesh(G.box, flat('#a9cfe8'), [s * w - 0.04, y + 0.03, z + 0.073], [0.028, 0.12, 0.004], [0, 0, -0.55])); }
    tira(g, a, toon('#ffc93c', DOS), w + 0.14, z + 0.05, 0.03, 1.8, 0.03);
    g.add(mesh(G.cyl, o, [0, y + 0.07, z + 0.06], [0.014, w * 1.5, 0.014], [0, 0, PI / 2])); g.add(mesh(G.cyl, o, [0, y + 0.01, z + 0.06], [0.013, 0.11, 0.013], [0, 0, PI / 2]));
  },
  esqui(g, x, y, z, a) {
    const R = Math.max(a.r * 1.0, z + 0.05), D = { side: THREE.DoubleSide }, fr = toon('#ffffff', D), ci = toon('#ff6a3d', D);
    const ban = (r, h, m, a0, l, dy = 0) => g.add(mesh(new THREE.CylinderGeometry(r, r, h, 30, 1, true, a0, l), m, [0, y + dy, 0]));
    ban(R, 0.3, fr, -0.86, 1.72); ban(R + 0.012, 0.22, flat('#ff8a2b'), -0.79, 1.58); ban(R + 0.016, 0.075, flat('#ffc24a'), -0.79, 1.58, 0.06); ban(R + 0.02, 0.2, flat('#fff1c9'), 0.3, 0.09); ban(R + 0.02, 0.2, flat('#fff1c9'), 0.46, 0.04);
    tira(g, a, ci, R * Math.sin(0.84), R * Math.cos(0.84), 0.13, PI + 0.02, 0);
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
// Trozos de sombreador que comparten: cada aura escribe en «m» dónde va cada punto y pinta en «k» su color.
//   s: cuatro números al azar por pieza · q: x, y de -.5 a .5 dentro de la pieza, y z su número
//   PUNTO: papelitos que miran a la cámara (en c su sitio, e tamaño, g giro, f volteo), y se encogen al pasar por delante de la cara
//   CAPA: una lámina de pie que mira a la cámara; p es el punto en medidas del animal y h lo que se aleja (-) o se acerca (+)
const VER = `uniform float t;attribute vec4 s;varying vec2 u;varying vec3 z;varying float w;
float az(float x){return fract(sin(x)*437.585);}
vec4 punto(vec3 c,float e,float g,float f,vec2 q){vec4 m=modelViewMatrix*vec4(c,1.);float S=length(modelMatrix[1].xyz);vec4 o=modelViewMatrix*vec4(0.,c.y,0.,1.);e*=1.-step(o.z,m.z)*step(.8,c.y)*step(c.y,1.95)*(1.-smoothstep(.42,.7,abs(m.x-o.x)/S));vec2 p=q*e*S;p.x*=f;float sn=sin(g),cs=cos(g);m.xy+=vec2(p.x*cs-p.y*sn,p.x*sn+p.y*cs);return m;}
vec4 capa(vec2 p,float h){vec3 O=modelMatrix[3].xyz,U=modelMatrix[1].xyz;float S=length(U);U/=S;vec3 D=cameraPosition-O;D-=U*dot(D,U);D=normalize(D+vec3(0.,0.,1e-4));return viewMatrix*vec4(O+S*(cross(U,D)*p.x+U*p.y+D*h),1.);}`;
const PIN = `uniform float t;varying vec2 u;varying vec3 z;varying float w;
void borde(inout vec4 k,float d,float b){float a=min(fwidth(d),.08)+.001;k.rgb=mix(vec3(.114,.106,.227),k.rgb,smoothstep(b-a,b+a,d));k.a*=smoothstep(-a,a,d);}
float paso(float b,float d){float a=min(fwidth(d),.08)+.001;return smoothstep(b-a,b+a,d);}
float junta(float a,float b,float r){float h=clamp(.5+.5*(a-b)/r,0.,1.);return mix(b,a,h)+r*h*(1.-h);}
float corazon(vec2 u){vec2 p=u*.66+vec2(0.,.53);p.x=abs(p.x);vec2 a=p-vec2(.25,.75),b=p-vec2(0.,1.),c=p-.5*max(p.x+p.y,0.);return p.y+p.x>1.?.35355-length(a):-sqrt(min(dot(b,b),dot(c,c)))*sign(p.x-p.y);}`;
const PUNTO = (v) => `vec3 c;float e=0.,g=0.,f=1.;${v}m=punto(c,e,g,f,q.xy);`;
const AURAS = {
  estrellas: { n: 20, v: PUNTO('float a=s.y*6.283+t*(s.z>.5?.45:-.3);c=vec3(cos(a)*(.78+.3*s.z),.15+s.w*2.15+.1*sin(t*1.7+s.x*9.),sin(a)*(.78+.3*s.z));e=(.24+.17*s.x)*(.45+.55*abs(sin(t*1.6+s.x*17.)));g=t*.6+s.x*6.;z=mix(vec3(1.,.82,.22),s.w>.66?vec3(1.):vec3(1.,.62,.85),step(.55,s.z));'),
    f: `float a=atan(u.x,u.y),r=length(u),q=abs(mod(a+.6283,1.2566)-.6283);float d=r*cos(q)+r*sin(q)*1.35;d=.62-d;k=vec4(z,1.);borde(k,d,.13);` },
  // Un corazón grande que late detrás, con su eco, y corazones pequeños que saltan alrededor en cada latido
  amor: { n: 16, v: `float b=fract(t*.95);float L=exp(-b*7.)*sin(b*22.)*.5+exp(-b*5.)*.5;if(q.z<.5){u*=1.5;w=1.;z=vec3(L,b,0.);m=capa(vec2(q.x*3.9,1.52+q.y*3.9),-.5);}else{w=0.;${PUNTO('float k=fract(t*.475+s.x);float a=s.y*6.283+k*.9;float R=.55+.62*sqrt(k);c=vec3(cos(a)*R,.25+s.z*1.1+k*1.5,sin(a)*R);e=(.24+.2*s.w)*smoothstep(0.,.12,k)*(1.-smoothstep(.72,1.,k));g=.4*sin(t*2.4+s.x*9.);z=s.z>.6?vec3(1.,.62,.78):s.z>.3?vec3(1.,.2,.42):vec3(1.,.4,.6);')}}`,
    f: `if(w>.5){float d=corazon(u*(1.-.1*z.x));float d2=corazon(u/(1.+.42*z.y));k=vec4(1.,.23,.47,1.);k.rgb=mix(k.rgb,vec3(1.,.42,.62),paso(.13,d));k.rgb=mix(k.rgb,vec3(1.,.6,.75),paso(.27,d));vec2 r=(u-vec2(-.68,.5))*mat2(.7,-.71,.71,.7);if(length(r*vec2(1.,2.3))<.19||length(u-vec2(-.83,.22))<.055)k.rgb=vec3(1.);borde(k,d,.035);float e=smoothstep(.0,.03,d2)*(1.-smoothstep(.05,.08,d2))*(1.-z.y)*step(d,0.);if(e>k.a)k=vec4(1.,.35,.58,e*.85);}
      else{float d=corazon(u);k=vec4(length(u-vec2(-.4,.38))<.14?vec3(1.):z,1.);borde(k,d,.075);}` },
  // El animal dentro de una llama: la de atrás lo rodea entero, la de delante le lame los pies, y se sueltan llamitas por arriba
  fuego: { n: 21, v: `if(q.z<.5){w=3.;u=q.xy*2.3;m=modelViewMatrix*vec4(u.x,.03,u.y,1.);}else if(q.z<2.5){w=q.z;vec2 p=w<1.5?vec2(q.x*3.4,1.6+q.y*3.8):vec2(q.x*2.9,.42+q.y*1.5);u=p;m=capa(p,w<1.5?mix(-.14,-.6,smoothstep(-.05,.6,p.y)):.46);}else{w=0.;${PUNTO('float k=fract(t*(.55+.4*s.w)+s.x);float a=s.y*6.283;float R=.95*(1.-.45*k);c=vec3(cos(a)*R+.09*sin(t*4.+s.x*20.),1.1+k*(1.2+.7*s.z),sin(a)*R);e=(.2+.24*s.z)*smoothstep(0.,.2,k)*(1.-k*k);g=.3*sin(t*5.+s.y*20.);z=vec3(k);')}}`,
    f: `if(w>2.5){float a=atan(u.y,u.x),r=length(u),d=.92+.05*sin(a*7.+t*3.)+.04*sin(a*11.-t*5.)-r;k=vec4(.96,.2,.07,1.);k.rgb=mix(k.rgb,vec3(1.,.45,.08),paso(.1,d));k.rgb=mix(k.rgb,vec3(1.,.72,.16),paso(.24,d));k.rgb=mix(vec3(.45,.05,.08),k.rgb,paso(.03,d));k.a=paso(0.,d);}else if(w>.5){float A=w<1.5?1.:0.,d=A>.5?(.93+.05*sin(u.y*5.-t*7.+sign(u.x)))*pow(sin(3.1416*pow(clamp((u.y+.35)/2.95,0.,1.),.9)),.55)-abs(u.x)-.02-.6*max(0.,u.y-2.45):-9.;for(int i=0;i<9;i++){float n=float(i),a=(n-4.)/4.,q=az2(n+A*17.);
        float H=A>.5?mix(1.75,3.05,pow(1.-a*a,.7)):.24+.42*a*a;H*=.86+.14*sin(t*(5.5+3.*q)+n*2.4)+.07*sin(t*13.+n*5.);float v=max(u.y/H,0.);
        float x=a*(A>.5?.8:.9)*(1.+1.05*v*A-.85*v*v*A)+(A>.5?.13:.07)*v*sin(t*5.2+n*1.7-v*3.6);
        float W=(A>.5?.27:.22)*(.72+1.1*v*(1.-v))*sqrt(max(1.-v,0.))*(.85+.3*q);if(v>1.)W=-.5*(v-1.);d=junta(d,W-abs(u.x-x),A>.5?.05:.04);}
        float o=u.y+(A>.5?.1:.07)-(A>.5?.16:.2)*u.x*u.x-.03*sin(u.x*9.+t*3.);if(A>.5)d=min(d,o*.9);float B=A>.5?1.:.62;float c=d-.07*sin(u.y*5.5-t*9.+u.x*3.);
        k=vec4(.96,.2,.07,1.);k.rgb=mix(k.rgb,vec3(1.,.45,.08),paso(.085*B,c));k.rgb=mix(k.rgb,vec3(1.,.72,.16),paso(.19*B,c));k.rgb=mix(k.rgb,vec3(1.,.93,.5),paso(.3*B,c));
        float a=min(fwidth(d),.08)+.001;k.rgb=mix(vec3(.45,.05,.08),k.rgb,smoothstep(.028-a,.028+a,d));k.a=smoothstep(-a,a,d);if(A<.5)k.a*=.96*smoothstep(0.,.13,o);}
      else{float y=(u.y+.8)/1.7,d=.62*sin(3.1416*pow(clamp(y,0.,1.),.55))-abs(u.x+.2*sin(y*4.)*y)-.02-.5*max(0.,abs(y-.5)-.5);k=vec4(mix(vec3(1.,.5,.1),vec3(.97,.24,.08),z.x),1.);if(length((u-vec2(0.,-.42))*vec2(1.,.62))<.33)k.rgb=mix(vec3(1.,.9,.4),vec3(1.,.66,.18),z.x);float a=min(fwidth(d),.08)+.001;k.rgb=mix(vec3(.45,.05,.08),k.rgb,smoothstep(.1-a,.1+a,d));k.a=smoothstep(-a,a,d);}` },
  // Electricidad que corre por encima del cuerpo: hilos que se quiebran sin parar siguiendo su forma, con chispas donde saltan
  rayos: { n: 22, k: 11, v: `float Q=t*(1.7+1.1*s.w)+s.x*7.,I=floor(Q),F=fract(Q)/.82;float r1=az(I*12.9+s.y*78.2),r2=az(I*39.3+s.z*11.7),r3=az(I*7.7+s.w*51.3);float lo=clamp(F*1.75-.75,0.,1.),hi=clamp(F*1.75,0.,1.);
        vec3 P[3];for(int i=0;i<3;i++){float x=(q.x+.5)*11.+float(i)-1.,v=mix(lo,hi,clamp(x/11.,-.09,1.09));float a=6.283*fract(s.y+I*.618)+(r3>.5?1.:-1.)*(1.+1.2*r1)*v,y=mix(.12+2.*fract(s.z+I*.37),.12+2.*az(r2*91.),v*.7);float T=floor(t*17.+s.x*9.),j=az(floor(x+.5)*3.1+T*1.7+s.y*40.)-.5,l=az(floor(x+.5)*5.3+T*2.9+s.z*40.)-.5;
          l*=min(1.,(hi-lo)*2.);y+=j*min(1.,(hi-lo)*2.)*.15*(mod(floor(x+.5),2.)<.5?1.:-1.)+.05*sin(v*9.+T);float R=.3+.42*sqrt(max(0.,1.-pow((y-.72)/.78,2.)));R=max(R,.74*sqrt(max(0.,1.-pow((y-1.72)/.72,2.))));P[i]=(modelViewMatrix*vec4(cos(a)*(R+.05+l*.09),y,sin(a)*(R+.05+l*.09),1.)).xyz;}
        vec2 T=P[2].xy-P[0].xy;T/=max(length(T),1e-4);float S=length(modelMatrix[1].xyz);m=vec4(P[1],1.);m.xy+=vec2(-T.y,T.x)*q.y*S*(.1+.07*s.y)*(1.-pow(abs(q.x*2.),3.)*.8)*step(F,1.)*(.55+.45*az(floor(t*21.)+s.x*30.));z=vec3(s.z>.42?1.:0.,q.x,0.);`,
    f: `float d=1.-abs(u.y);vec3 C=mix(vec3(.62,.35,1.),vec3(.1,.62,1.),z.x);k=vec4(mix(C*.62,C,smoothstep(.12,.3,d)),smoothstep(0.,.42,d)*.95);k.rgb=mix(k.rgb,mix(C,vec3(1.),.55),smoothstep(.42,.54,d));k.rgb=mix(k.rgb,vec3(1.),smoothstep(.62,.72,d));` },
  // Un remolino de billetes que se curvan al girar alrededor, con monedas que saltan entre ellos
  billetes: { n: 30, k: 5, v: `if(s.w>.3){w=0.;float h=fract(t*.085+s.x),y=.08+h*2.45,a=s.y*6.283+t*(1.15+.35*s.z)+h*3.;float R=.86+.16*s.z+.1*sin(h*9.),l=.2+.45*sin(t*1.3+s.x*20.),W=sin(q.x*5.5-t*7.+s.x*30.)*.045;vec4 O=modelViewMatrix*vec4(0.,y,0.,1.),M=modelViewMatrix*vec4(cos(a)*R,y,sin(a)*R,1.);float S=length(modelMatrix[1].xyz);
        float e=smoothstep(0.,.07,h)*(1.-smoothstep(.93,1.,h));e*=1.-step(O.z,M.z)*smoothstep(.72,.86,y)*(1.-smoothstep(1.98,2.1,y))*(1.-smoothstep(.5,.78,abs(M.x-O.x)/S));a+=q.x*.64*e/R;R+=W+q.y*.31*e*sin(l);m=modelViewMatrix*vec4(cos(a)*R,y+q.x*.2*e+q.y*.31*e*cos(l)+W*.5,sin(a)*R,1.);z=vec3(.86+W*3.2,0.,0.);}
      else{w=1.;${PUNTO('float k=fract(t*.62+s.x);float a=s.y*6.283+t*.5;c=vec3(cos(a)*.98,.12+2.6*k*(1.-k)*(.5+s.z),sin(a)*.98);e=.29*smoothstep(0.,.08,k)*(1.-smoothstep(.92,1.,k));f=cos(t*6.+s.x*30.);z=vec3(abs(f));')}}`,
    f: `if(w>.5){float r=length(u),d=1.-r;k=vec4(r<.62?vec3(1.,.87,.32):vec3(1.,.72,.13),1.);if(r<.62&&abs(u.x+.1)<.13&&abs(u.y)<.36)k.rgb=vec3(1.,.97,.75);borde(k,d,.13);}
      else{vec2 p=vec2(abs(u.x)*2.06,abs(u.y));float d=min(2.06-p.x,1.-p.y);k=vec4(vec3(.33,.79,.47)*z.x,1.);if(d>.2&&d<.29)k.rgb=vec3(.82,.98,.84)*z.x;vec2 o=vec2(u.x*2.06,u.y);if(length(o)<.52)k.rgb=vec3(.9,1.,.86)*z.x;if(length(o-vec2(.16,-.03))<.26)k.rgb=vec3(.5,.29,.14);if(length(o+vec2(.13,0.))<.3)k.rgb=vec3(.63,.38,.19);if(length(o-vec2(-.21,.07))<.06||length(o-vec2(-.05,.07))<.06||length(o-vec2(-.13,-.09))<.06)k.rgb=vec3(.2,.1,.04);if(p.x>1.28&&p.x<1.5&&p.y<.3)k.rgb=vec3(.82,.98,.84)*z.x;borde(k,d,.12);}` },
  // Un velo de energía que sube desde los pies con puntas que se rizan hacia fuera, dos cintas que lo recorren en espiral y destellos
  energia: { n: 26, k: 14, v: `if(q.z<.5){w=1.;vec2 p=vec2(q.x*3.4,1.66+q.y*3.8);u=p;m=capa(p,mix(-.14,-.6,smoothstep(-.05,.6,p.y)));}else if(q.z<2.5){w=2.;float h=fract(t*.3+q.z*.5),v=clamp(h*1.5-.5+(q.x+.5)*.5,0.,1.),a=v*9.+t*1.2+q.z*3.1416,y=.05+v*2.35,R=.9-.16*v+.05*sin(v*20.+t*5.),b=.3*sin(3.1416*v)*(1.-pow(abs(q.x*2.),3.));vec4 O=modelViewMatrix*vec4(0.,y,0.,1.),M=modelViewMatrix*vec4(cos(a)*R,y,sin(a)*R,1.);b*=1.-smoothstep(-.1,.25,(M.z-O.z)/length(modelMatrix[1].xyz))*smoothstep(.82,1.05,y)*(1.-smoothstep(2.05,2.2,y));m=modelViewMatrix*vec4(cos(a)*R,y+q.y*b,sin(a)*R,1.);z=vec3(v,0.,0.);}
      else{w=0.;${PUNTO('float k=fract(t*(.35+.3*s.w)+s.x);float a=s.y*6.283;float R=.75+.4*s.z;c=vec3(cos(a)*R,.05+k*2.5,sin(a)*R);e=(.13+.13*s.w)*sin(k*3.1416);z=vec3(k);g=t+s.x*6.;')}}`,
    f: `vec3 A=vec3(.08,.86,.78),B=vec3(.74,1.,.3);if(w>1.5){float d=1.-abs(u.y);k=vec4(mix(mix(A,B,z.x),vec3(1.),smoothstep(.45,.8,d)),smoothstep(0.,.35,d));}
      else if(w>.5){float d=-9.;for(int i=0;i<7;i++){float n=float(i),l=mod(n,2.)<.5?1.:-1.,f=fract(t*.62+n/7.),y0=mix(-.15,2.05,f),H=.95+.35*sin(f*3.1416),v=(u.y-y0)/H;float x=l*(.98*sqrt(max(0.,1.-pow((y0-.95)/1.75,2.)))+.26*v*v*(1.-f)-.42*v*f);float W=.3*sin(3.1416*clamp(v*.78+.22,0.,1.))*smoothstep(0.,.12,f)*(1.-smoothstep(.86,1.,f))-.012;if(v<-.28||v>1.)W=-.3;d=junta(d,W-abs(u.x-x),.09);}
        float y=clamp(u.y/2.7,0.,1.),E=(1.02+.05*sin(t*6.+u.y*4.))*pow(sin(3.1416*pow(clamp((u.y+.25)/3.15,0.,1.),.62)),.72)-abs(u.x)-.03-.6*max(0.,u.y-2.75);d=junta(d,E,.16);
        vec3 C=mix(A,B,y);float a=min(fwidth(d),.08)+.001,r=.5+.5*sin(u.y*7.-t*11.+abs(u.x)*5.);k=vec4(mix(C,vec3(1.),.5*smoothstep(.3,.75,d)),mix(.72,.3,smoothstep(.1,.5,d))+.1*r);k.rgb=mix(vec3(1.),k.rgb,smoothstep(.1-a,.1+a,d));if(d<.1)k.a=.95;k.rgb=mix(mix(vec3(.02,.42,.45),vec3(.2,.5,.1),y),k.rgb,smoothstep(.035-a,.035+a,d));k.a*=smoothstep(-a,a,d);}
      else{vec2 p=abs(u);float d=.5-(sqrt(p.x)+sqrt(p.y))*.6;k=vec4(mix(B,vec3(1.),smoothstep(.0,.2,d)),smoothstep(-.02,.05,d));}` },
};
const auraMat = new Map(), auraGeo = new Map();
/** El aura, lista para colgar del animal, o null. */
export function aura(id) {
  const A = Object.hasOwn(AURAS, id || '') && AURAS[id]; if (!A) return null;
  let m = auraMat.get(id);
  if (!m) {
    m = new THREE.ShaderMaterial({
      uniforms: { t: T }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `${VER}void main(){vec3 q=position;u=q.xy*2.;z=vec3(0.);w=0.;vec4 m;${A.v}gl_Position=projectionMatrix*m;}`,
      fragmentShader: `${PIN}float az2(float x){return fract(sin(x*12.7)*437.585);}void main(){vec4 k;${A.f}if(k.a<.02)discard;gl_FragColor=k;}`,
    });
    m.userData = { keep: true, outlineParameters: { visible: false } }; auraMat.set(id, m);
  }
  // Las piezas: «n» rectángulos partidos en «k» tramos a lo largo, para que puedan doblarse
  const K = A.k || 1, cl = A.n + '-' + K; let g = auraGeo.get(cl);
  if (!g) {
    const P = [], S = [], I = [], no = [], az = (i, j) => (0.5 + (i + 1) * [0.8566749, 0.7338919, 0.6287067, 0.5385973][j]) % 1;   // repartidas por igual
    for (let i = 0; i < A.n; i++) for (let j = 0; j <= K; j++) {
      for (const y of [-0.5, 0.5]) { P.push(j / K - 0.5, y, i); no.push(0, 0, 1); S.push(az(i, 0), az(i, 1), az(i, 2), az(i, 3)); }
      if (j < K) { const b = (i * (K + 1) + j) * 2; I.push(b, b + 2, b + 3, b, b + 3, b + 1); }
    }
    g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3)); g.setAttribute('s', new THREE.Float32BufferAttribute(S, 4)); g.setIndex(I);
    g.userData.keep = true; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.5, 0), 2.4); g.boundingBox = new THREE.Box3(new THREE.Vector3(-0.5, 0, -0.5), new THREE.Vector3(0.5, 2, 0.5)); auraGeo.set(cl, g);
  }
  const o = new THREE.Mesh(g, m); o.name = 'aura'; o.userData.aura = 1; o.renderOrder = 3; o.raycast = () => {};
  return o;
}
export { destello, TINTA };

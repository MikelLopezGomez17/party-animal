// Mates Salvajes: partido callejero en tiempo real con una sola canasta para todos. La tablet lleva el partido (bksim.js)
// a paso fijo con reloj propio; la barra de tiro se juzga en el móvil de cada uno, así la red no la retrasa.
import { TINTA, LZ as HORA, relumbra } from './luz.js';
import { hojasTex, bolaHojas, flecoPino, palma } from './plantas.js';
import { aguaGL } from './agua.js';
import { CAL, cabe } from './calidad.js';
import * as THREE from './vendor/three.module.min.js';
import { buildAnimal, animateAnimal, toon, flat, textSprite } from './scene.js';
import { sfx, tone, hiss } from './sfx.js';
import { MGDBG, wait, rand, clamp, confetti, stepFx, scoreHud, podium, rankBy, teamAvg, fmtV, liveSender, vibrate, nameTag, practice, dpad, holdBtn } from './mgkit.js';
import { P, PADS, BP, BC, BN, barAt, greenHalf, judge, newGame, place, spawn, step, press, release, passBtn, hoopX, hoopD, canDunk, setBot, inFlight, LVS, LV_AWAY } from './bksim.js';
import { performance, setTimeout, clearTimeout, setInterval, clearInterval, requestAnimationFrame, cancelAnimationFrame } from './reloj.js';

const AN = 0.82;                      // tamaño de los animales
const FONT = '"Lilita One", sans-serif';
const TAP = 150;                      // ms: menos que esto es un toque sin querer, no un tiro

function css() {
  if (document.getElementById('mtcss')) return;
  const st = document.createElement('style');
  st.id = 'mtcss';
  st.textContent = (self.PAz || String)(`
#cmg .mtst{font:400 clamp(18px,7cqmin - 2px,30px) "Lilita One",sans-serif;min-height:1.25em;flex:none;text-align:center}
#cmg .mtst.hot{color:#ffd23f}
#cmg .mtst.good{color:#5df08f}
#cmg .mtst.bad{color:#ff8a6a}
#cmg .mtbar{position:relative;flex:none;box-sizing:border-box;width:100%;height:clamp(44px,14cqmin,68px);border-radius:18px;background:#2b2559;border:4px solid #151231;overflow:hidden}
#cmg .mtbar i{position:absolute;top:0;bottom:0;display:block;opacity:.28}
#cmg .mtbar.on i{opacity:1}
#cmg .mtbar .z{background:#ffb02e}
#cmg .mtbar .v{background:#35d873}
#cmg .mtbar .k{left:0;width:100%;opacity:0;will-change:transform}
#cmg .mtbar.on .k{opacity:1}
#cmg .mtbar .k::before{content:"";position:absolute;left:-7px;top:0;bottom:0;width:14px;border-radius:7px;background:#fff;box-shadow:0 0 0 3px #151231}
#cmg .mtbar span{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:400 clamp(15px,5.4cqmin - 2px,24px) "Lilita One",sans-serif;color:#fff;text-shadow:0 2px 0 #151231,0 0 6px #151231}
#cmg .mtbar.on span{display:none}
#cmg .mtbar.ok{border-color:#35d873}
#cmg .mtbar.casi{border-color:#ffb02e}
#cmg .mtbar.no{border-color:#ff5a4a}
#cmg .mtrow{flex:1;min-height:0;width:100%;display:flex;gap:3cqw;align-items:stretch}
#cmg .mtrow .dpz{flex:1.5;min-width:0}
#cmg .mtbs{flex:none;align-self:center;display:flex;align-items:center;justify-content:center;gap:clamp(8px,2.4cqw,20px)}
#cmg .mtps{align-self:flex-end;width:min(21cqw,38cqh,140px);font-size:clamp(15px,6.2cqmin - 2px,27px);background:radial-gradient(circle at 35% 30%,#c4ffd6,#2fcf76 58%,#0f7a42)}#cmg .mtps b{font-weight:400}
#cmg .mtj{align-self:center;width:min(36cqw,56cqh,210px);line-height:1;align-content:center;font-size:clamp(20px,8.4cqmin - 2px,36px);background:radial-gradient(circle at 35% 30%,#b9d6ff,#3f8cff 58%,#1d4fb0)}
#cmg .mtj b{font-weight:400}
#cmg .mtj small{display:block;font:800 clamp(11px,3.8cqmin - 2px,16px) Nunito,sans-serif;margin-top:.25em;-webkit-text-stroke:0;color:#fff;text-shadow:0 1px 3px #0009}
#cmg .mtj small:empty{display:none}
#cmg .mtj.ball{background:radial-gradient(circle at 35% 30%,#ffd9a0,#ff8a2a 58%,#b84a0c)}
#cmg .mtj.dunk{background:radial-gradient(circle at 35% 30%,#fff3b0,#ffc21a 55%,#d07a00);animation:mtp .42s ease-in-out infinite alternate}
@keyframes mtp{to{transform:scale(1.07)}}
@container cmg (max-aspect-ratio:1/1){#cmg .mtrow{flex:1}#cmg .mtbs:has(.mtps){flex-direction:column}#cmg .mtbs .rnd{flex:none}#cmg .mtps{align-self:center;width:min(25cqw,18cqh)}}
@media (prefers-reduced-motion:reduce){#cmg .mtj.dunk{animation:none}}
`);
  document.head.appendChild(st);
}

// ======================================================================
// Caja de herramientas de decorado. La usan también saco, comba, baile, flechas y ¡YA! (la importan de aquí).
// Todo se monta una vez al empezar: geometría con los cantos matados, luz ya pintada en los vértices (no le cuesta nada a la
// tablet), pinturas de lienzo y partículas y público que mueve la propia gráfica, sin trabajo en cada fotograma.
// ======================================================================
export const noInk = (m) => { m.userData.outlineParameters = { visible: false }; return m; };
export function paint(w, h, draw, rep) {
  const c = document.createElement('canvas'), k = w * h > 16e3 ? CAL.tex : 1, x = c.getContext('2d'); c.width = Math.round(w * k); c.height = Math.round(h * k);
  if (k !== 1) x.scale(k, k);
  draw(x, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = CAL.ani;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); }
  return t;
}
export const D = {
  box: new THREE.BoxGeometry(1, 1, 1), cyl: new THREE.CylinderGeometry(1, 1, 1, 14), pole: new THREE.CylinderGeometry(1, 1, 1, 7),
  cone: new THREE.ConeGeometry(1, 1, 12), ball: new THREE.SphereGeometry(1, 14, 10), dot: new THREE.SphereGeometry(1, 7, 5), ring: new THREE.TorusGeometry(1, 0.14, 7, 20), rock: new THREE.IcosahedronGeometry(1, 1),
};
for (const g of Object.values(D)) g.userData.keep = true;
// Las mismas con pocos lados, para los decorados grandes o que se pintan dos veces (pantalla partida)
export const LD = {dot: new THREE.IcosahedronGeometry(1, 0), ball: new THREE.SphereGeometry(1, 8, 6), cyl: new THREE.CylinderGeometry(1, 1, 1, 8), cone: new THREE.ConeGeometry(1, 1, 6, 1, true), pole: new THREE.CylinderGeometry(1, 1, 1, 5, 1, true) };
for (const g of Object.values(LD)) g.userData.keep = true;
export const rng = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// Caja con las aristas matadas (b): el canto coge otra luz y el bloque deja de parecer de cartón
export function cbox(w, h, d, b = 0.06) {
  b = Math.min(b, w / 2.01, h / 2.01, d / 2.01);
  const P = [], pt = (sx, sy, sz, ax) => [sx * (w / 2 - (ax === 0 ? 0 : b)), sy * (h / 2 - (ax === 1 ? 0 : b)), sz * (d / 2 - (ax === 2 ? 0 : b))];
  const tri = (p, q, r) => {
    const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [r[0] - p[0], r[1] - p[1], r[2] - p[2]];
    const o = (u[1] * v[2] - u[2] * v[1]) * (p[0] + q[0] + r[0]) + (u[2] * v[0] - u[0] * v[2]) * (p[1] + q[1] + r[1]) + (u[0] * v[1] - u[1] * v[0]) * (p[2] + q[2] + r[2]);
    if (o < 0) P.push(...p, ...r, ...q); else P.push(...p, ...q, ...r);
  };
  const quad = (a, c, e, f) => { tri(a, c, e); tri(a, e, f); };
  const S = [-1, 1];
  for (const s of S) {
    quad(pt(s, -1, -1, 0), pt(s, 1, -1, 0), pt(s, 1, 1, 0), pt(s, -1, 1, 0));
    quad(pt(-1, s, -1, 1), pt(1, s, -1, 1), pt(1, s, 1, 1), pt(-1, s, 1, 1));
    quad(pt(-1, -1, s, 2), pt(1, -1, s, 2), pt(1, 1, s, 2), pt(-1, 1, s, 2));
    for (const q of S) {
      quad(pt(s, q, -1, 0), pt(s, q, 1, 0), pt(s, q, 1, 1), pt(s, q, -1, 1));
      quad(pt(s, -1, q, 0), pt(s, 1, q, 0), pt(s, 1, q, 2), pt(s, -1, q, 2));
      quad(pt(-1, s, q, 1), pt(1, s, q, 1), pt(1, s, q, 2), pt(-1, s, q, 2));
      for (const k of S) tri(pt(s, q, k, 0), pt(s, q, k, 1), pt(s, q, k, 2));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.computeVertexNormals();
  return g;
}
export const turned = (pts, seg = 16) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
export const tube = (pts, r = 0.05, n = 20, k = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n, r, k);
// Piedra o mata irregular, con caras
export function lump(seed, det = 1, rough = 0.22) {
  const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position, R = rng(seed), seen = new Map();
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(2)},${p.getY(i).toFixed(2)},${p.getZ(i).toFixed(2)}`;
    if (!seen.has(k)) seen.set(k, 1 - rough / 2 + R() * rough);
    const f = seen.get(k); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f);
  }
  g.computeVertexNormals();
  return g;
}
// ---------- Colores y luces del juego ----------
// Los del tablero (island.js), que es el que manda: todos los minijuegos pintan sus plantas, rocas, maderas y arena con estos
export const PAL = {
  tronco: ['#b38150', '#9c6a3a'], hoja: ['#3fbf5a', '#35ad50', '#4ccc63'], hojaBaja: '#2a8f4c', coco: '#7a4a24',
  corteza: '#8a5a32', cortezaBaja: '#6b4226', copa: ['#4fc760', '#3fae55'], copaBaja: '#2c8a4a', rosa: ['#ff9fc6', '#f584b2'], rosaBaja: '#d25f92', lima: ['#9be05c', '#7ccc4e'], limaBaja: '#5aa83c', pino: ['#24804a', '#2d9454', '#36a85e', '#41b968'],
  mata: ['#4cc35b', '#3eae50'], hierba: '#5ec95a', prado: '#93dd62', prado2: '#7ccc5e', flor: ['#ff6fa3', '#ffd23f', '#ffffff', '#b07cff'],
  roca: '#9aa0aa', rocaBaja: '#6c7080', musgo: '#5fb84a', arena: '#ffe2a0', madera: ['#c98a4e', '#d99a5c', '#e3a969'], maderaBaja: '#8a5530', cana: ['#d9b45e', '#c99f4a'],
};
// Cuatro luces y ninguna más: de día, al atardecer, de noche y a cubierto
export const LUZ = {
  dia: { key: [-0.5, 0.75, 0.42], keyCol: '#fff2d2', sky: '#bcd6ff', gnd: '#9a8468', k: 0.78 },
  tarde: { key: [-0.5, 0.75, 0.42], keyCol: '#ffe0b4', sky: '#ccc0f0', gnd: '#94788a', k: 0.8 },
  noche: { key: [-0.4, 0.8, 0.45], keyCol: '#b9c8ff', sky: '#6f7fd0', gnd: '#3d3a6a', k: 0.55 },
  mar: { key: [-0.3, 0.9, 0.4], keyCol: '#d8fbff', sky: '#7cc6ea', gnd: '#2a5f9a', k: 0.75 },
};
// Hoja de palma, la misma que en el tablero: ancha, lisa y doblada por el nervio. Sale del origen hacia +x y cae
export const frond = (len = 1.9, wid = 0.42, drop = 0.7, n = 6) => palma(len, wid * 1.08, drop, CAL.agua ? (n > 4 ? 9 : 7) : 5);

// Las bolas de una copa o de una mata, por su color, salen con hojas recortadas alrededor (0: redondas, 1: de punta, 2: brotes) y los pisos de un pino, con sus agujas
const COPAS = new Map(); for (const [l, k] of [[PAL.copa, 0], [PAL.rosa, 1], [PAL.lima, 0], [PAL.mata, 2]]) for (const c of l) COPAS.set(c, k); for (const c of PAL.pino) COPAS.set(c, 3);
// Saco de piezas: se van echando con su color y sale una sola malla con la luz pintada.
// Pieza: [geometría, color, posición, escala, giro, extra]; extra = { low: color de abajo, lk: hasta dónde llega, glow: luce solo, sw: cuánto la mueve el viento, jit: variación por cara, hoja: dibujo de hojas (o -1, sin hojas) }
export function bag(L = {}) {
  const P = [], N = [], C = [], W = [], G = [], R = rng(L.seed || 7), H = { P: [], N: [], C: [], U: [], W: [], I: [] };
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), N3 = new THREE.Matrix3(), v = new THREE.Vector3(), n = new THREE.Vector3(), c = new THREE.Color(), lo = new THREE.Color(), pp = new THREE.Vector3(), ss = new THREE.Vector3(), q = new THREE.Vector3();
  const key = new THREE.Vector3(...(L.key || [-0.5, 0.72, 0.48])).normalize(), kc = new THREE.Color(L.keyCol || '#fff0d2'), sky = new THREE.Color(L.sky || '#a9a6e0'), gnd = new THREE.Color(L.gnd || '#6a4a5e'), k0 = L.k ?? 0.72;
  const lamps = (L.lamps || []).map(([x, y, z, col, r, k = 1]) => ({ p: new THREE.Vector3(x, y, z), c: new THREE.Color(col).multiplyScalar(k), r }));
  let sway = false, luz = false;
  // Las hojas de una bola (o de un piso de pino) van en su propia malla, recortadas, con la misma luz
  const hojas = (geo, s, col, o, dib) => {
    const r = Math.max(s[0], s[1], s[2]) * (geo.userData.rad || 1), g = dib === 3 ? flecoPino(r > 0.8 ? 9 : 7, 1 + (H.P.length % 5)) : bolaHojas(Math.round(clamp(r * r * 20 + 9, 12, 60)), dib, clamp(0.78 / Math.max(r, 1), 0.3, 0.72), 1 + (H.P.length % 4)), p = g.attributes.position, m = g.attributes.normal, u = g.attributes.uv, b = H.P.length / 3, k0r = dib === 3 ? 1 : geo.userData.rad || 1; let jt = 1;
    for (let i = 0; i < p.count; i++) {
      if (i % 4 === 0) jt = 0.93 + R() * 0.2; const k = clamp((p.getY(i) * (dib === 3 ? 2 : 1) + 1) / 1.5, 0, 1); c.set(col); if (o.low) { lo.set(o.low); c.lerp(lo, (1 - k) * 0.65); } c.multiplyScalar(jt * 1.16);
      v.fromBufferAttribute(p, i).multiplyScalar(k0r * 0.98).applyMatrix4(M); H.P.push(v.x, v.y, v.z); n.fromBufferAttribute(m, i).applyMatrix3(N3).normalize(); H.N.push(n.x, n.y, n.z); H.U.push(u.getX(i), u.getY(i)); H.W.push(0.16 + 0.2 * k);
      const w = n.y * 0.5 + 0.5, d = Math.min(1, Math.max(0, n.dot(key) * 1.5 + 0.12)) * k0; H.C.push(c.r * ((gnd.r + (sky.r - gnd.r) * w) * 0.72 + kc.r * d), c.g * ((gnd.g + (sky.g - gnd.g) * w) * 0.72 + kc.g * d), c.b * ((gnd.b + (sky.b - gnd.b) * w) * 0.72 + kc.b * d));
    }
    for (let i = 0; i < g.index.count; i++) H.I.push(b + g.index.getX(i));
  };
  const B = {
    add(geo, col, p = [0, 0, 0], s = [1, 1, 1], r = null, o = {}) {
      const g = geo.index ? geo.toNonIndexed() : geo, gp = g.attributes.position, gn = g.attributes.normal;
      if (typeof s === 'number') s = [s, s, s];
      M.compose(pp.set(...p), Q.setFromEuler(E.set(r ? r[0] : 0, r ? r[1] : 0, r ? r[2] : 0, 'YXZ')), ss.set(...s)); N3.getNormalMatrix(M); const dib = CAL.agua ? o.hoja ?? COPAS.get(col) ?? -1 : -1;
      if (dib >= 0 && (dib === 3 ? /Cone/.test(geo.type) : /Icosa|Sphere|Dodeca/.test(geo.type) && Math.max(s[0], s[1], s[2]) > 0.2)) hojas(geo, s, col, o, dib);
      const brilla = o.glow === true || o.glow >= 1 ? 1 : 0; if (brilla) luz = true;
      let y0 = 0, yh = 1;
      if (o.low) { g.computeBoundingBox(); y0 = g.boundingBox.min.y; yh = (g.boundingBox.max.y - y0) * (o.lk || 0.7) || 1; lo.set(o.low); }
      let jt = 1;
      for (let i = 0; i < gp.count; i++) {
        c.set(col);
        if (o.low) { const k = clamp((gp.getY(i) - y0) / yh, 0, 1); c.setRGB(lo.r + (c.r - lo.r) * k, lo.g + (c.g - lo.g) * k, lo.b + (c.b - lo.b) * k); }
        if (o.jit) { if (i % 3 === 0) jt = 1 + (R() - 0.5) * o.jit; c.multiplyScalar(jt); }
        v.fromBufferAttribute(gp, i);
        if (o.sw) { sway = true; W.push(typeof o.sw === 'function' ? o.sw(v) : o.sw); } else W.push(0); G.push(brilla);
        v.applyMatrix4(M); P.push(v.x, v.y, v.z);
        n.fromBufferAttribute(gn, i).applyMatrix3(N3).normalize(); N.push(n.x, n.y, n.z);
        if (o.glow) { C.push(c.r * (o.glow === true ? 1 : o.glow), c.g * (o.glow === true ? 1 : o.glow), c.b * (o.glow === true ? 1 : o.glow)); continue; }
        // Cielo por arriba, rebote del suelo por abajo, sol con el corte suave del dibujo animado y focos cercanos
        const u = n.y * 0.5 + 0.5, d = Math.min(1, Math.max(0, n.dot(key) * 1.5 + 0.12)) * k0;
        let r1 = (gnd.r + (sky.r - gnd.r) * u) * 0.72 + kc.r * d, g1 = (gnd.g + (sky.g - gnd.g) * u) * 0.72 + kc.g * d, b1 = (gnd.b + (sky.b - gnd.b) * u) * 0.72 + kc.b * d;
        for (const l of lamps) { q.copy(l.p).sub(v); const dd = q.length(), f = Math.max(0, 1 - dd / l.r); if (f <= 0) continue; const a = f * f * (0.25 + 0.75 * Math.max(0, q.dot(n) / (dd || 1))); r1 += l.c.r * a; g1 += l.c.g * a; b1 += l.c.b * a; }
        C.push(c.r * r1, c.g * g1, c.b * b1);
      }
      return B;
    },
    list(l) { for (const x of l) B.add(...x); return B; },
    get tris() { return P.length / 9; },
    geo() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
      if (sway) g.setAttribute('aSw', new THREE.Float32BufferAttribute(W, 1)); if (luz) g.setAttribute('aGl', new THREE.Float32BufferAttribute(G, 1));
      return g;
    },
    // Las hojas de las copas, si las hay
    copas() {
      if (!H.I.length) return null; const g = new THREE.BufferGeometry(); for (const [k, a, q] of [['position', H.P, 3], ['normal', H.N, 3], ['color', H.C, 3], ['uv', H.U, 2], ['aSw', H.W, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, q)); g.setIndex(H.I);
      const x = new THREE.Mesh(g, relumbra(noInk(new THREE.MeshBasicMaterial({ vertexColors: true, map: hojasTex(), alphaTest: 0.5, side: THREE.DoubleSide })), L, { liso: true, sesgo: 1.1, ...(CAL.viento ? { viento: HORA.uT, amp: 0.14 } : {}) })); x.matrixAutoUpdate = false; return x;
    },
    // La malla: con contorno de tinta (ink), a dos caras (two), suelo (llano) o meciéndose con el viento (sway = reloj común)
    mesh(o = {}) {
      const m = new THREE.MeshBasicMaterial({ vertexColors: true, side: o.two ? THREE.DoubleSide : THREE.FrontSide });
      if (o.ink) m.userData.outlineParameters = { thickness: o.ink === true ? 0.0035 : o.ink, color: TINTA, alpha: 1, visible: true }; else noInk(m);
      relumbra(m, L, { agl: luz, llano: o.llano, liso: o.liso, tapa: o.tapa, ...(o.sway && sway && CAL.viento ? { viento: o.sway, amp: o.amp ?? 0.16 } : {}) });
      const x = new THREE.Mesh(B.geo(), m), h = B.copas();
      x.matrixAutoUpdate = false; x.layers.enable(4); if (h) x.add(h);
      return x;
    },
  };
  return B;
}
// Palmera, la del tablero: tronco gordo a rayas y ocho hojas anchas. El tronco va al saco de piezas y las hojas al de lo que mueve el viento
export function palmTree(B, F, x, z, h, lean = 0.5, turn = 0, s = 1, y = 0, hoja = 2.15) {
  const n = 6, cx = Math.cos(turn), cz = Math.sin(turn), at = (k) => [x + cx * lean * k * k * s, y + h * k * s, z + cz * lean * k * k * s];
  for (let i = 0; i < n; i++) {
    const a = at(i / n), b = at((i + 1) / n), r = (0.255 - 0.09 * (i / n)) * s, dx = b[0] - a[0], dz = b[2] - a[2], dy = b[1] - a[1];
    B.add(new THREE.CylinderGeometry(r * 1.08, r * 0.96, Math.hypot(dx, dy, dz) * 1.05, 8, 1), PAL.tronco[(i + 1) % 2], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], 1, [Math.atan2(dz, dy), 0, -Math.atan2(dx, dy)]);
  }
  const t = at(1);
  for (let i = 0; i < 3; i++) B.add(D.ball, PAL.coco, [t[0] + Math.cos(i * 2.1 + turn) * 0.23 * s, t[1] - 0.17 * s, t[2] + Math.sin(i * 2.1 + turn) * 0.23 * s], 0.165 * s, null, { low: '#4f2f18' });
  const G1 = frond(hoja, 0.5, hoja * 0.46), G2 = frond(hoja * 0.86, 0.46, hoja * 0.22);
  for (let i = 0; i < 9; i++) {
    const up = i === 8 || i % 4 === 3, a = (i / 8) * Math.PI * 2 + turn + (i % 3) * 0.12;
    F.add(up ? G2 : G1, PAL.hoja[i % 3], [t[0], t[1] + (up ? 0.09 : 0.03) * s, t[2]], s * (0.94 + (i % 3) * 0.06), [0, a, up ? 0.3 : 0.05], { low: PAL.hojaBaja, sw: (v) => Math.max(0, v.x - 0.2) * 0.8 });
  }
  return t;
}
// Un grupo de piezas con su propio sitio, giro y tamaño: se le echan como a un saco y acaban en el saco B
export const grupo = (B, x, y, z, a = 0, k = 1) => ({ add(g, c, p = [0, 0, 0], s = 1, r = null, o) { const q = Math.cos(a), w = Math.sin(a); B.add(g, c, [x + (p[0] * q + p[2] * w) * k, y + p[1] * k, z + (p[2] * q - p[0] * w) * k], (typeof s === 'number' ? [s, s, s] : s).map((v) => v * k), [r ? r[0] : 0, (r ? r[1] : 0) + a, r ? r[2] : 0], o); return this; } });
// Terreno a lo largo de z: perf(z) da los puntos [x, y] del corte y se unen en una superficie suave que mira hacia arriba
export function franja(perf, z0, z1, n) {
  const P = [], I = [], m = perf(z0).length; for (let i = 0; i <= n; i++) { const z = z0 + ((z1 - z0) * i) / n; for (const [x, y] of perf(z)) P.push(x, y, z); }
  const up = perf(z0), inv = (up[m - 1][0] - up[0][0]) * (z1 - z0) > 0; for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + 1, c = a + m, d = c + 1; if (inv) I.push(a, c, b, b, c, d); else I.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
// Tejado a cuatro aguas con las faldas curvas
export const tejado = (r, h) => { const g = turned([[r, 0], [r * 0.985, h * 0.07], [r * 0.64, h * 0.3], [r * 0.32, h * 0.66], [0.001, h]], 4).rotateY(Math.PI / 4).toNonIndexed(); g.computeVertexNormals(); return g; };
// Resplandor redondo y suave (para sumar luz)
export const glowTex = () => paint(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.5)'); g.addColorStop(0.6, 'rgba(255,255,255,.13)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
// Cartelitos de luz mirando a la cámara, en una sola malla: [x, y, z, ancho, alto, color, fuerza]
export function glows(list, tex = glowTex(), o = {}) {
  const P = [], N = [], U = [], C = [], I = [], c = new THREE.Color();
  list.forEach(([x, y, z, w, h, col, k = 1], i) => {
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(x + a * w / 2, o.floor ? y : y + b * h / 2, o.floor ? z - b * h / 2 : z); N.push(0, 0, 1); U.push(a * 0.5 + 0.5, b * 0.5 + 0.5); c.set(col).multiplyScalar(k); C.push(c.r, c.g, c.b); }
    I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
  const m = noInk(new THREE.MeshBasicMaterial({ map: tex, vertexColors: true, transparent: true, depthWrite: false, blending: o.dark ? THREE.NormalBlending : THREE.AdditiveBlending, opacity: o.op ?? 1 }));
  const x = new THREE.Mesh(g, m); x.matrixAutoUpdate = false; x.renderOrder = o.order ?? 1;
  return x;
}
// Haces de luz: conos que se deshacen hacia el suelo. [desde, hasta, radio de arriba, radio de abajo, color, fuerza]
export function beams(list) {
  const P = [], N = [], C = [], c = new THREE.Color(), a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), u = new THREE.Vector3(), w = new THREE.Vector3(), n = 14;
  for (const [p, q, r0, r1, col, k = 1] of list) {
    a.set(...p); b.set(...q); d.copy(b).sub(a).normalize(); u.set(1, 0, 0).cross(d).normalize(); w.copy(d).cross(u);
    c.set(col).multiplyScalar(k);
    const pt = (i, e) => { const t = (i / n) * Math.PI * 2, r = e ? r1 : r0, o = e ? b : a; return [o.x + (u.x * Math.cos(t) + w.x * Math.sin(t)) * r, o.y + (u.y * Math.cos(t) + w.y * Math.sin(t)) * r, o.z + (u.z * Math.cos(t) + w.z * Math.sin(t)) * r]; };
    for (let i = 0; i < n; i++) for (const [j, e] of [[i, 0], [i + 1, 0], [i, 1], [i + 1, 0], [i + 1, 1], [i, 1]]) { P.push(...pt(j, e)); N.push(0, 0, 1); C.push(e ? 0 : c.r, e ? 0 : c.g, e ? 0 : c.b); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  const x = new THREE.Mesh(g, noInk(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })));
  x.renderOrder = 2;
  return x;
}
// Partículas de ambiente (polvo, luciérnagas, hojas, copos): flotan dentro de una caja y vuelven a entrar por el otro lado.
// leaf: rombos que giran; si no, motas redondas y suaves. glow: suman luz.
export function motes(clock, { n = 40, box, vel = [0, 0.1, 0], size = [0.03, 0.07], cols = ['#ffffff'], sway = 0.3, leaf = false, glow = true, alpha = 0.8, order = 3 }) {
  n = Math.max(1, Math.round(n * CAL.fx));
  const g = new THREE.InstancedBufferGeometry(), R = rng(n * 31 + 5), c = new THREE.Color();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); g.setIndex([0, 1, 2, 2, 1, 3]);
  const A = new Float32Array(n * 4), K = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { A.set([R(), R(), R(), size[0] + (size[1] - size[0]) * R()], i * 4); c.set(cols[i % cols.length]); K.set([c.r, c.g, c.b, R()], i * 4); }
  g.setAttribute('aA', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('aK', new THREE.InstancedBufferAttribute(K, 4)); g.instanceCount = n;
  const v3 = (a) => new THREE.Vector3(...a), lo = v3([box[0], box[2], box[4]]), sz = v3([box[1] - box[0], box[3] - box[2], box[5] - box[4]]);
  const m = noInk(new THREE.ShaderMaterial({
    uniforms: { uT: clock, uLo: { value: lo }, uSz: { value: sz }, uV: { value: v3(vel) }, uA: { value: alpha } }, transparent: true, depthWrite: false, blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: `attribute vec4 aA; attribute vec4 aK; uniform float uT; uniform vec3 uLo; uniform vec3 uSz; uniform vec3 uV; varying vec2 vQ; varying vec4 vC;
void main() {
  float sp = 0.7 + 0.6 * aK.w; vec3 k = fract(aA.xyz + uV * uT * sp / uSz); vec3 p = uLo + k * uSz;
  p.x += sin(uT * (0.7 + aK.w) + aK.w * 40.0) * ${sway.toFixed(3)}; p.z += cos(uT * (0.6 + aK.w) + aK.w * 23.0) * ${(sway * 0.6).toFixed(3)};
  vec2 q = position.xy; vQ = q;
  ${leaf ? 'float a = uT * (1.0 + aK.w * 1.6) + aK.w * 50.0; q = vec2(q.x, q.y * 0.55 * cos(a * 1.3)); q = vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a));' : ''}
  vec4 mv = viewMatrix * vec4(p, 1.0); mv.xy += q * aA.w; gl_Position = projectionMatrix * mv;
  float e = smoothstep(0.0, 0.12, k.y) * smoothstep(1.0, 0.85, k.y) * smoothstep(0.0, 0.08, k.x) * smoothstep(1.0, 0.92, k.x);
  vC = vec4(aK.rgb, e * ${leaf ? '1.0' : '(0.45 + 0.55 * sin(uT * (1.0 + 2.0 * aK.w) + aK.w * 60.0))'});
}`,
    fragmentShader: `uniform float uA; varying vec2 vQ; varying vec4 vC;
void main() { float d = ${leaf ? 'abs(vQ.x) + abs(vQ.y)' : 'length(vQ)'}; if (d > 1.0) discard; gl_FragColor = vec4(vC.rgb, max(0.0, vC.a) * uA * ${leaf ? '1.0' : '(1.0 - smoothstep(0.15, 1.0, d))'});
  #include <colorspace_fragment>
}`,
  }));
  const x = new THREE.Mesh(g, m); x.frustumCulled = false; x.renderOrder = order;
  return x;
}
// Público: animales de peluche de tres tipos de orejas que botan solos. at: [x, y, z, giro, escala, color]. hop.value = cuánto saltan (0 a 1); con light.beat, el reloj cuenta pulsos de la música
export function crowd(clock, hop, at, light = {}) {
  const PT = new THREE.SphereGeometry(1, 6, 4), out = [], C = new THREE.Color(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), eye = '#17122b';
  for (let k = 0; k < 3; k++) {
    const list = at.filter((_, i) => i % 3 === k && cabe(i, 0.25 + CAL.mod));
    if (!list.length) continue;
    const B = bag({ k: 0.55, sky: '#b9b4e6', gnd: '#7a5a78', ...light });
    B.add(new THREE.SphereGeometry(1, 8, 6), '#ffffff', [0, 0.25, 0], [0.3, 0.34, 0.26]).add(new THREE.SphereGeometry(1, 9, 7), '#ffffff', [0, 0.72, 0.02], [0.3, 0.27, 0.27]);
    for (const s of [-1, 1]) {
      if (k === 0) B.add(PT, '#ffffff', [s * 0.2, 0.95, 0], [0.12, 0.12, 0.07]); else if (k === 1) B.add(new THREE.ConeGeometry(1, 1, 5), '#ffffff', [s * 0.18, 1.0, 0], [0.12, 0.26, 0.09]); else B.add(PT, '#ffffff', [s * 0.1, 1.13, 0], [0.075, 0.27, 0.06]);
      B.add(PT, eye, [s * 0.11, 0.77, 0.25], [0.045, 0.06, 0.03]).add(PT, '#ffffff', [s * 0.3, 0.42, 0.12], [0.08, 0.13, 0.08]);
    }
    B.add(PT, '#fffaf0', [0, 0.65, 0.25], [0.12, 0.09, 0.07]);
    const m = relumbra(noInk(new THREE.MeshBasicMaterial({ vertexColors: true })), { k: 0.55, sky: '#b9b4e6', gnd: '#7a5a78', ...light }, { liso: true }), antes = m.onBeforeCompile;
    m.onBeforeCompile = (s) => {
      antes(s); s.uniforms.uTp = clock; s.uniforms.uHop = CAL.viento ? hop : { value: 0 };
      s.vertexShader = 'uniform float uTp; uniform float uHop;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  { float ph = instanceMatrix[3][0] * 2.7 + instanceMatrix[3][2] * 1.9; float j = ${light.beat ? 'abs(sin(3.14159 * uTp * (fract(ph) < 0.5 ? 1.0 : 0.5)))' : 'abs(sin(uTp * (3.2 + fract(ph) * 1.4) + ph))'}; transformed.y *= 1.0 - 0.1 * uHop * (1.0 - j); transformed.y += j * 0.42 * uHop; transformed.x += sin(uTp * 1.5 + ph) * 0.05 * transformed.y; }`);
    };
    m.customProgramCacheKey = () => (light.beat ? 'publicoRitmo' : 'publico');
    const im = new THREE.InstancedMesh(B.geo(), m, list.length);
    list.forEach(([x, y, z, r = 0, s = 1, col = '#ffffff'], i) => { im.setMatrixAt(i, M.compose(new THREE.Vector3(x, y, z), Q.setFromEuler(E.set(0, r, 0)), new THREE.Vector3(s, s, s))); im.setColorAt(i, C.set(col)); });
    im.frustumCulled = false;
    out.push(im);
  }
  return out;
}
export const FUR = ['#ff9a6b', '#8fd6ff', '#ffd976', '#bda2ff', '#8be3a8', '#ffa8c9', '#f2ede0', '#cf9566'];
// Nube de dibujos: panza en sombra y copete iluminado
export function puff(c, x, y, s, top = '#ffffff', low = '#d9d3f2', op = 1) {
  c.save(); c.globalAlpha = op;
  const b = [[0, 0, 1], [-1.15, 0.22, 0.72], [1.1, 0.2, 0.78], [-0.5, -0.42, 0.72], [0.55, -0.36, 0.66], [-1.9, 0.42, 0.42], [1.9, 0.42, 0.44]];
  c.beginPath(); c.rect(x - s * 4, y - s * 3, s * 8, s * 3.55); c.clip();
  c.fillStyle = low; for (const [a, d, r] of b) { c.beginPath(); c.arc(x + a * s, y + d * s, r * s, 0, 7); c.fill(); }
  c.fillStyle = top; for (const [a, d, r] of b) { c.beginPath(); c.arc(x + a * s - r * s * 0.08, y + d * s - r * s * 0.18, r * s * 0.86, 0, 7); c.fill(); }
  c.restore();
}
// Tablones de madera: vetas, juntas, clavos y desgaste. dir 0: tablas a lo ancho; 1: a lo alto
export function planks(c, w, h, n, cols, seed = 3, dir = 1) {
  const R = rng(seed);
  c.save(); if (!dir) { c.translate(0, h); c.rotate(-Math.PI / 2); [w, h] = [h, w]; }
  const pw = w / n;
  for (let i = 0; i < n; i++) {
    let y = -R() * h * 0.5;
    while (y < h) {
      const L = h * (0.42 + R() * 0.4), x = i * pw;
      c.fillStyle = cols[Math.floor(R() * cols.length)]; c.fillRect(x, y, pw, L);
      c.save(); c.beginPath(); c.rect(x, y, pw, L); c.clip();
      for (let k = 0; k < 7; k++) { const gx = x + R() * pw, a = (R() - 0.5) * pw * 0.4; c.strokeStyle = R() < 0.6 ? 'rgba(60,25,20,.16)' : 'rgba(255,225,170,.14)'; c.lineWidth = 1 + R() * 2.2; c.beginPath(); c.moveTo(gx, y); c.bezierCurveTo(gx + a, y + L * 0.3, gx - a, y + L * 0.7, gx + a * 0.4, y + L); c.stroke(); }
      if (R() < 0.4) { const kx = x + pw * (0.3 + R() * 0.4), ky = y + L * R(); c.strokeStyle = 'rgba(70,30,20,.4)'; c.lineWidth = 1.6; for (let k = 1; k < 4; k++) { c.beginPath(); c.ellipse(kx, ky, k * 2.4, k * 4.6, 0, 0, 7); c.stroke(); } }
      c.fillStyle = 'rgba(255,240,200,.22)'; c.fillRect(x, y, Math.max(1.5, pw * 0.05), L); c.fillRect(x, y, pw, 2);
      c.fillStyle = 'rgba(40,14,20,.5)'; c.fillRect(x + pw - Math.max(2, pw * 0.06), y, Math.max(2, pw * 0.06), L); c.fillRect(x, y + L - 3, pw, 3);
      c.fillStyle = 'rgba(45,20,25,.6)'; for (const ny of [y + 9, y + L - 11]) for (const nx of [0.22, 0.78]) { c.beginPath(); c.arc(x + pw * nx, ny, 2, 0, 7); c.fill(); }
      c.restore(); y += L;
    }
  }
  c.restore();
}
// ---------- El agua del juego ----------
// La misma en el tablero y en todos los minijuegos (agua.js). Quien la use pasa los colores de la hora: uniforms: { ...HORA, uT: clock }, y acaba con FIN_AGUA
export let AGUA = aguaGL();   // (si cambian los gráficos, la siguiente agua que se haga ya sale como toca)
addEventListener('pa-gfx', () => { AGUA = aguaGL(); });
export const FIN_AGUA = 'gl_FragColor.a = mix(1.0, 1.0 - briAgua, uMasc);\n#include <colorspace_fragment>\n';
export { HORA };
// Mar que llega hasta el horizonte, con el reflejo del sol
export function sea(clock, { x = 0, y = 0, near, far, w = 160 }) {
  const d = near - far;
  const m = noInk(new THREE.ShaderMaterial({
    uniforms: { ...HORA, uT: clock },
    vertexShader: 'varying vec2 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uT; varying vec2 vP;
${AGUA}void main() {
  float z = ${near.toFixed(2)} - vP.y, k = z / ${d.toFixed(2)};
  vec3 c = aguaCoco(vP, z, uT, 26.0, 1.0 - smoothstep(0.3, 0.8, k));
  gl_FragColor = vec4(mix(c, uHor, 0.55 * smoothstep(0.35, 1.0, k)), 1.0); ${FIN_AGUA}}`,
  }));
  const s = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m);
  s.position.set(x, y, (near + far) / 2);
  return s;
}
// Gaviotas que dan vueltas a lo lejos: [radio, altura, fondo, velocidad, tamaño]
export function gulls(list, col = '#ffffff') {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.17, 0, 0, -0.17, 1, 0.28, -0.06, 0, 0, -0.17, 0, 0, 0.17, -1, 0.28, -0.06], 3)); g.computeVertexNormals();
  if (CAL.mod < 0.5) list = list.slice(0, 1);
  const m = new THREE.InstancedMesh(g, noInk(new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide })), list.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P1 = new THREE.Vector3(), S1 = new THREE.Vector3();
  m.frustumCulled = false;
  m.step = (t) => { list.forEach(([r, y, z, v, s], i) => { const a = t * v + i * 2.4; m.setMatrixAt(i, M.compose(P1.set(Math.sin(a) * r, y + Math.sin(t * 0.8 + i) * 0.4, z), Q.setFromEuler(E.set(0.2, 0, Math.cos(a) * -0.3)), S1.set(s, s * (0.45 + Math.sin(t * 5 + i * 2)), s))); }); m.instanceMatrix.needsUpdate = true; };
  return m;
}
// Tejadillo de paja: hileras de manojos. at(x, y, z) coloca un punto en el sitio y giro de la caseta
export function thatch(F, at, w, y, z, ry = 0, rows = 4, cols = ['#d9a655', '#e8bd6c', '#c78f45']) {
  const n = Math.round(w / 0.42);
  for (let r = 0; r < rows; r++) for (let i = 0; i <= n; i++) F.add(D.cone, cols[(i + r) % cols.length], at(-w / 2 + (i * w) / n + (r % 2) * 0.18, y + r * 0.27, z - r * 0.42), [0.3, 0.85, 0.12], [-2.45, ry, 0], { sw: 0.05 });
}
// Sombrilla de gajos de dos colores
export function parasol(B, x, y, z, r, a, b, tilt = 0.14, h = 2.4) {
  B.add(D.pole, '#f6efe2', [x, y + h / 2, z], [0.05, h, 0.05], [0, 0, tilt]);
  const tx = x - Math.sin(tilt) * h / 2, ty = y + h - 0.05;
  for (let i = 0; i < 10; i++) B.add(new THREE.ConeGeometry(r, r * 0.42, 2, 1, true, (i / 10) * Math.PI * 2, Math.PI / 5), i % 2 ? a : b, [tx, ty, z], 1, [0, 0, tilt]).add(new THREE.CylinderGeometry(r, r * 0.97, 0.13, 2, 1, true, (i / 10) * Math.PI * 2, Math.PI / 5), i % 2 ? b : a, [tx + Math.sin(tilt) * r * 0.27, ty - r * 0.27, z], 1, [0, 0, tilt]);
  B.add(D.dot, '#ffd23f', [tx - Math.sin(tilt) * r * 0.22, ty + r * 0.22, z], 0.09);
}
// Pelota de playa de gajos
export function beachBall(B, x, y, z, r, cols = ['#ff4d6d', '#ffffff', '#3f9bff', '#ffffff', '#ffd23f', '#ffffff']) { cols.forEach((c, i) => B.add(new THREE.SphereGeometry(r, 4, 12, (i / cols.length) * Math.PI * 2, (Math.PI * 2) / cols.length), c, [x, y + r, z], 1, [0.5, 0.4, 0.35])); B.add(D.ball, '#ffffff', [x + r * 0.1, y + r * 1.86, z + r * 0.47], [r * 0.2, r * 0.05, r * 0.2], [0.5, 0, -0.1]); }
export const SUELO = (w, d) => new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2);
// Un dibujo de lienzo puesto en una pieza. suelo: lleva por encima el detalle del suelo; luz: luce solo (pantallas); L: con qué luz se pintó
export const skin = (map, { suelo, luz, L, ...o } = {}) => { const m = noInk(new THREE.MeshBasicMaterial({ map, ...o })); if (luz) m.userData.luz = true; else relumbra(m, L || LUZ.dia, { liso: !suelo, llano: !!suelo }); return m; };

const noOutline = (m) => { m.userData.outlineParameters = { visible: false }; return m; };
const canvasTex = (w, h, draw) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
};
// Piezas de decorado fundidas en una sola malla, con la luz del atardecer ya pintada. Pieza: [geometría, color, pos, escala, giro]
const SUN = new THREE.Vector3(-0.5, 0.72, 0.48).normalize();
function bake(parts, light = true) {
  const pos = [], col = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), N3 = new THREE.Matrix3(), v = new THREE.Vector3(), n = new THREE.Vector3(), C = new THREE.Color();
  for (const [g0, color, p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0]] of parts) {
    const g = g0.index ? g0.toNonIndexed() : g0;
    M.compose(new THREE.Vector3(...p), Q.setFromEuler(E.set(...r)), new THREE.Vector3(...s)); N3.getNormalMatrix(M);
    C.set(color);
    const gp = g.attributes.position, gn = g.attributes.normal;
    for (let i = 0; i < gp.count; i++) {
      v.fromBufferAttribute(gp, i).applyMatrix4(M); pos.push(v.x, v.y, v.z);
      n.fromBufferAttribute(gn, i).applyMatrix3(N3).normalize();
      const d = light ? Math.max(0, n.dot(SUN)) : 1, a = light ? 0.4 : 0;
      col.push(C.r * (light ? a + 0.68 * d : 1), C.g * (light ? a * 0.86 + 0.6 * d : 1), C.b * (light ? a * 1.15 + 0.46 * d : 1));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

// Une geometrías iguales (posición y dibujo) en una sola
function join(list) {
  const pos = [], uv = [];
  for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; pos.push(...g.attributes.position.array); uv.push(...g.attributes.uv.array); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

// ---------- Pinturas ----------
const X0 = -8.3, X1 = 8.3, ZA = 0, ZB = 11.6;     // suelo pintado
function courtTex(fever) {
  const k = 84;
  return canvasTex(Math.round((X1 - X0) * k), Math.round((ZB - ZA) * k), (c, w, h) => {
    const R = rng(12), X = (x) => (x - X0) * k, Z = (z) => (z - ZA) * k, px = X(-P.W), pz = Z(0.35), pw = P.W * 2 * k, ph = P.Z1 * k;
    c.fillStyle = '#262b60'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i++) { c.fillStyle = R() < 0.5 ? 'rgba(10,10,40,.25)' : 'rgba(170,170,230,.12)'; const q = 1 + R() * 3; c.fillRect(R() * w, R() * h, q, q); }
    const g0 = c.createLinearGradient(0, 0, 0, h); g0.addColorStop(0, '#3a62c8'); g0.addColorStop(1, '#3f6fd6'); c.fillStyle = g0; c.fillRect(px, pz, pw, ph);
    c.save(); c.beginPath(); c.rect(px, pz, pw, ph); c.clip();
    // Mural: rayos que salen del centro, olas y arcos de colores en las esquinas
    c.save(); c.translate(X(P.CX), Z(P.CZ)); for (let i = 0; i < 22; i += 2) { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 16 * k, (i / 22) * 6.283, ((i + 1) / 22) * 6.283); c.closePath(); c.fillStyle = 'rgba(30,50,140,.17)'; c.fill(); } c.restore();
    const blob = (x, z, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(X(x), Z(z), r * k, 0, 7); c.fill(); };
    for (const [x, a1] of [[-7.4, '#2fb7a8'], [7.4, '#e8559a']]) { blob(x, 11, 3.0, 'rgba(20,30,90,.25)'); blob(x, 11, 2.8, a1); blob(x, 11, 2.2, '#f4f1ff'); blob(x, 11, 2.06, '#3557b2'); blob(x, 11, 1.4, '#ffb547'); blob(x, 11, 0.7, '#ef7a3a'); }
    for (const [x, a1] of [[-7.4, '#8a5ae0'], [7.4, '#8a5ae0']]) { blob(x, 0.35, 2.0, a1); blob(x, 0.35, 1.5, '#3557b2'); blob(x, 0.35, 1.0, '#ffd23f'); }
    c.lineWidth = 9; c.strokeStyle = 'rgba(150,200,255,.2)'; for (let j = 0; j < 3; j++) { c.beginPath(); for (let x = -8; x <= 8; x += 0.2) { const y = 9.55 + j * 0.28 + Math.sin(x * 1.9 + j) * 0.13; x < -7.9 ? c.moveTo(X(x), Z(y)) : c.lineTo(X(x), Z(y)); } c.stroke(); }
    c.restore();
    c.fillStyle = '#ef7a3a'; c.fillRect(X(-3), Z(0.35), 6 * k, 0.55 * k); c.fillStyle = '#ffd23f'; for (let i = 0; i < 12; i += 2) c.fillRect(X(-3 + i * 0.5), Z(0.35), 0.5 * k, 0.55 * k);
    c.strokeStyle = '#f7f4ff'; c.lineWidth = 8; c.strokeRect(px, pz, pw, ph);
    // Círculo central con la huella
    blob(P.CX, P.CZ, 1.95, 'rgba(20,30,90,.28)'); blob(P.CX, P.CZ, 1.75, '#f7f4ff'); blob(P.CX, P.CZ, 1.65, '#ef7a3a'); blob(P.CX, P.CZ, 1.38, '#f58b44');
    c.fillStyle = '#ffc45a'; for (const [x, z, r] of [[0, 0.42, 0.62], [-0.82, -0.2, 0.27], [-0.32, -0.72, 0.29], [0.32, -0.72, 0.29], [0.82, -0.2, 0.27]]) { c.beginPath(); c.ellipse(X(x), Z(P.CZ + z), r * k, r * k * 0.86, 0, 0, 7); c.fill(); }
    blob(P.CX, P.CZ, 0.4, '#1d1b3a');
    for (const [x, z] of PADS) { c.save(); c.translate(X(x) + 7, Z(z) + 9); const s = c.createRadialGradient(0, 0, 40, 0, 0, 1.35 * k); s.addColorStop(0, 'rgba(15,12,50,.6)'); s.addColorStop(1, 'rgba(15,12,50,0)'); c.fillStyle = s; c.fillRect(-130, -130, 260, 260); c.restore(); c.setLineDash([22, 16]); c.lineWidth = 8; c.strokeStyle = '#ffd23f'; c.beginPath(); c.arc(X(x), Z(z), 1.28 * k, 0, 7); c.stroke(); c.setLineDash([]); }
    c.font = `62px ${FONT}`; c.textAlign = 'center'; c.fillStyle = 'rgba(20,25,80,.35)'; c.fillText('MATES SALVAJES', X(0) + 4, Z(10.72) + 5); c.fillStyle = 'rgba(247,244,255,.72)'; c.fillText('MATES SALVAJES', X(0), Z(10.72));
    // Uso: brochazos, desconchones, grietas y marcas de botes
    for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(255,255,255,${0.012 + R() * 0.025})`; c.fillRect(px, pz + R() * ph, pw, 3 + R() * 16); }
    for (let i = 0; i < 900; i++) { c.fillStyle = R() < 0.55 ? 'rgba(20,20,70,.13)' : 'rgba(255,240,220,.09)'; const q = 1 + R() * 4; c.fillRect(R() * w, R() * h, q, q); }
    for (let i = 0; i < 26; i++) { c.fillStyle = 'rgba(120,120,160,.55)'; const x = R() < 0.5 ? px + R() * 26 : px + pw - R() * 26, y = pz + R() * ph; c.beginPath(); for (let j = 0; j < 7; j++) c.lineTo(x + Math.cos(j * 0.9) * (4 + R() * 9), y + Math.sin(j * 0.9) * (3 + R() * 7)); c.fill(); }
    for (let i = 0; i < 16; i++) { c.strokeStyle = 'rgba(20,20,60,.1)'; c.lineWidth = 5; c.beginPath(); c.arc(px + R() * pw, pz + R() * ph, 12, 0, 7); c.stroke(); }
    c.strokeStyle = 'rgba(18,18,56,.38)'; for (let i = 0; i < 6; i++) { c.lineWidth = 2.5; let x = R() < 0.5 ? px : px + pw, y = pz + R() * ph; const d = x === px ? 1 : -1; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 6; j++) c.lineTo((x += d * R() * 40), (y += (R() - 0.5) * 50)); c.stroke(); }
    // Luz de la tarde, sombra larga de las palmeras y de la grada, y claros de los focos
    c.globalCompositeOperation = 'overlay';
    const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, fever ? 'rgba(255,214,90,.75)' : 'rgba(255,200,120,.62)'); gr.addColorStop(0.5, 'rgba(255,160,120,.12)'); gr.addColorStop(1, 'rgba(60,20,110,.45)'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'source-over';
    const palmS = (x, z, s, a0) => { c.save(); c.translate(X(x), Z(z)); c.rotate(a0); c.fillStyle = 'rgba(22,16,70,.15)'; c.beginPath(); for (let i = 0; i < 9; i++) { const a = i * 0.7; c.save(); c.rotate(a); c.moveTo(0, 0); for (let j = 1; j < 9; j++) { c.lineTo(j * 0.2 * s * k, -0.05 * k * s); c.lineTo((j * 0.2 + 0.03) * s * k, 0.24 * k * s * (1 - j / 11)); } c.lineTo(1.9 * s * k, 0); c.lineTo(0, 0.06 * k * s); c.restore(); } c.fill(); c.restore(); };
    palmS(-6.6, 3.4, 1.15, 0.3); palmS(-5.9, 9.4, 1.05, 1.1); palmS(7.9, 1.2, 1, 0.6);
    for (const x of [-4.4, 4.4]) { const s = c.createRadialGradient(X(x), Z(4.4), 10, X(x), Z(4.4), 3.4 * k); s.addColorStop(0, 'rgba(255,240,190,.2)'); s.addColorStop(1, 'rgba(255,240,190,0)'); c.fillStyle = s; c.fillRect(0, 0, w, h); }
  });
}
// Acera de alrededor: 40 x 30 m (de z = -7 a z = 23), con adoquines, sombras, tiza y hojas
const GW = 40, GD = 30, GZ = 8;
function streetTex() {
  return canvasTex(1024, 768, (c, w, h) => {
    const R = rng(23), k = w / GW, X = (x) => (x + GW / 2) * k, Z = (z) => (z - GZ + GD / 2) * k;
    c.fillStyle = '#a9654f'; c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 13) for (let x = -26; x < w; x += 26) { c.fillStyle = ['#d1916a', '#c98660', '#d99b72', '#c27d5b', '#cf8d70'][Math.floor(R() * 5)]; c.fillRect(x + ((y / 13) % 2) * 13 + 1, y + 1, 24, 11); c.fillStyle = 'rgba(255,230,190,.2)'; c.fillRect(x + ((y / 13) % 2) * 13 + 1, y + 1, 24, 2); }
    const sh = (x0, z0, x1, z1, o = 0.32, b = 10) => { c.save(); c.shadowColor = `rgba(50,16,70,${o})`; c.shadowBlur = b; c.shadowOffsetX = 5000; c.fillStyle = '#000'; c.fillRect(X(x0) - 5000, Z(z0), (x1 - x0) * k, (z1 - z0) * k); c.restore(); };
    sh(-20, -7, 20, -3.6, 0.55, 26); sh(-7.8, -4.4, 8.4, -0.75, 0.6); sh(-11.4, 1.8, -9.2, 9.2, 0.55); sh(9.3, 1.8, 12, 9.2, 0.6); sh(X0 - 0.2, ZA - 0.2, X1 + 0.35, ZB + 0.35, 0.5, 9);
    // Rayuela de tiza y dibujos de los peques
    c.save(); c.translate(X(-4.6), Z(15.6)); c.rotate(-0.12); c.strokeStyle = 'rgba(255,250,240,.75)'; c.lineWidth = 2.4; c.font = `16px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    [[0, 0, 1], [1, 0, 2], [2, -0.5, 3], [2, 0.5, 4], [3, 0, 5], [4, -0.5, 6], [4, 0.5, 7], [5, 0, 8]].forEach(([i, j, n]) => { c.strokeRect(i * 25 - 12, j * 25 - 12, 25, 25); c.fillStyle = ['#ffd6ec', '#d8f3ff', '#fff3c0'][n % 3]; c.fillText(n, i * 25, j * 25 + 1); }); c.restore();
    c.strokeStyle = 'rgba(190,240,255,.7)'; c.lineWidth = 2.4; c.beginPath(); c.arc(X(6), Z(17.5), 20, 0, 7); c.stroke(); for (let i = 0; i < 9; i++) { const a = i * 0.7; c.beginPath(); c.moveTo(X(6) + Math.cos(a) * 25, Z(17.5) + Math.sin(a) * 25); c.lineTo(X(6) + Math.cos(a) * 34, Z(17.5) + Math.sin(a) * 34); c.stroke(); }
    c.fillStyle = 'rgba(255,190,225,.6)'; for (const [x, z] of [[1.5, 14.4], [2.4, 15], [3.2, 14.3], [4.1, 15]]) for (const [a, b, r] of [[0, 3, 5], [-6, -2, 2.4], [-2, -5, 2.6], [2, -5, 2.6], [6, -2, 2.4]]) { c.beginPath(); c.arc(X(x) + a, Z(z) + b, r, 0, 7); c.fill(); }
    for (let i = 0; i < 260; i++) { c.fillStyle = ['rgba(232,85,154,.7)', 'rgba(255,150,190,.7)', 'rgba(110,170,80,.6)'][i % 3]; c.beginPath(); c.ellipse(R() * w, R() < 0.5 ? R() * h * 0.4 : R() * h, 2.4, 1.3, R() * 3, 0, 7); c.fill(); }
    const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, 'rgba(255,215,140,.28)'); g.addColorStop(0.6, 'rgba(255,190,140,0)'); g.addColorStop(1, 'rgba(80,20,100,.4)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  });
}
const WW = 34;   // ancho de la tapia
function wallTex() {
  return canvasTex(2048, 224, (c, w, h) => {
    const R = rng(8), k = w / WW, X = (x) => (x + WW / 2) * k;
    c.fillStyle = '#7a3f50'; c.fillRect(0, 0, w, h);
    for (let y = 0; y < 14; y++) for (let x = -1; x < 60; x++) { c.fillStyle = ['#a4596a', '#935063', '#ad6472', '#87485b', '#9c5468'][Math.floor(R() * 5)]; c.fillRect(x * 36 + (y % 2) * 18 + 1, y * 16 + 1, 33, 13); c.fillStyle = 'rgba(255,220,200,.16)'; c.fillRect(x * 36 + (y % 2) * 18 + 1, y * 16 + 1, 33, 2); }
    // Desconchones de yeso y manchas de sol
    for (const [x, y, r] of [[-15, 40, 40], [15.4, 60, 46], [-4.6, 24, 30], [4.4, 30, 26]]) { c.fillStyle = '#e8c9a8'; c.beginPath(); for (let j = 0; j < 14; j++) { const a = j * 0.45, q = r * (0.75 + R() * 0.5); c.lineTo(X(x) + Math.cos(a) * q * 1.5, y + Math.sin(a) * q * 0.8); } c.fill(); }
    const splat = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); for (let i = 0; i < 16; i++) { const a = R() * 6.28, d = r * (0.9 + R() * 0.7); c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, r * (0.05 + R() * 0.15), 0, 7); c.fill(); } for (let i = 0; i < 5; i++) { const q = x + (R() - 0.5) * r * 1.4; c.fillRect(q, y + r * 0.5, 4 + R() * 3, r * (0.5 + R() * 0.5)); } };
    splat(X(-10.4), 112, 80, '#2fb7a8'); splat(X(0), 90, 88, '#5a3fb0'); splat(X(10.4), 112, 82, '#e8559a');
    const word = (t, x, y, s, a, b, rot = 0) => {
      c.save(); c.translate(x, y); c.rotate(rot); c.font = `${s}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      c.lineWidth = s * 0.34; c.strokeStyle = '#1d1b3a'; c.strokeText(t, 6, 8); c.lineWidth = s * 0.2; c.strokeStyle = '#fff'; c.strokeText(t, 0, 0);
      const g = c.createLinearGradient(0, -s / 2, 0, s / 2); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillText(t, 0, 0); c.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc((i - 1.5) * s * 0.52, -s * 0.24, s * 0.045, 0, 7); c.fill(); } c.restore();
    };
    word('¡ZASCA!', X(-10.4), 112, 90, '#ffe36b', '#ff7a2a', -0.07); word('¡BOING!', X(10.4), 112, 90, '#c6ff7a', '#2fcf76', 0.06);
    const paw = (x, y, s, col) => { c.fillStyle = col; for (const [a, b, r] of [[0, 0.35, 0.5], [-0.62, -0.15, 0.22], [-0.22, -0.5, 0.23], [0.22, -0.5, 0.23], [0.62, -0.15, 0.22]]) { c.beginPath(); c.arc(x + a * s, y + b * s, r * s, 0, 7); c.fill(); } };
    paw(X(-6.4), 60, 44, '#ffd23f'); paw(X(6.4), 60, 44, '#ffd23f'); paw(X(-3.2), 70, 46, '#ff5a8f'); paw(X(3.2), 70, 46, '#7af0ff');
    // Carteles pegados
    for (const [x, a, b, t] of [[-14.6, '#ffd23f', '#d9304f', 'GRAN FINAL'], [14.2, '#7af0ff', '#4b2fb0', 'HOY: MATES'], [-7.9, '#fff3dc', '#e8559a', '¡SALTA!']]) { c.save(); c.translate(X(x), 126); c.rotate((R() - 0.5) * 0.12); c.fillStyle = 'rgba(30,10,40,.4)'; c.fillRect(-29, -37, 64, 84); c.fillStyle = a; c.fillRect(-32, -42, 64, 84); c.fillStyle = b; c.beginPath(); c.arc(0, -8, 20, 0, 7); c.fill(); c.strokeStyle = a; c.lineWidth = 3; c.beginPath(); c.moveTo(-20, -8); c.lineTo(20, -8); c.moveTo(0, -28); c.lineTo(0, 12); c.stroke(); c.fillStyle = b; c.font = `11px ${FONT}`; c.textAlign = 'center'; c.fillText(t, 0, 32); c.restore(); }
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,205,130,.38)'); g.addColorStop(0.45, 'rgba(255,170,130,.05)'); g.addColorStop(1, 'rgba(50,10,80,.5)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  });
}
function skyTex() {
  return canvasTex(1024, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3a2a86'); g.addColorStop(0.3, '#8d3f9c'); g.addColorStop(0.52, '#ff6f73'); g.addColorStop(0.7, '#ffb65f'); g.addColorStop(0.8, '#ffe3a0'); g.addColorStop(1, '#ffe3a0');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    const X = 600, Y = 372, s = c.createRadialGradient(X, Y, 8, X, Y, 230); s.addColorStop(0, 'rgba(255,252,220,1)'); s.addColorStop(0.2, 'rgba(255,244,180,.95)'); s.addColorStop(0.23, 'rgba(255,222,140,.55)'); s.addColorStop(1, 'rgba(255,200,110,0)');
    c.fillStyle = s; c.fillRect(0, 0, w, h);
    for (const [x, y, r, o] of [[140, 250, 30, 0.9], [330, 170, 24, 0.75], [860, 200, 34, 0.85], [560, 110, 18, 0.55], [980, 330, 22, 0.8], [40, 120, 20, 0.5]]) puff(c, x, y, r, '#ffc9b0', '#c66a9c', o);
    c.strokeStyle = 'rgba(255,214,190,.5)'; for (const [x, y, l] of [[420, 260, 150], [700, 230, 120], [80, 330, 170], [820, 300, 130]]) { c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + l, y); c.stroke(); c.lineWidth = 3; c.beginPath(); c.moveTo(x + 30, y + 12); c.lineTo(x + l * 0.8, y + 12); c.stroke(); }
  });
}
const netTex = () => {
  const t = canvasTex(256, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = '#fff'; c.lineWidth = 7; for (let i = -4; i < 14; i++) { c.beginPath(); c.moveTo(i * 32, 0); c.lineTo(i * 32 + 64, h); c.moveTo(i * 32 + 64, 0); c.lineTo(i * 32, h); c.stroke(); } });
  return t;
};
const linkTex = () => { const t = canvasTex(64, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = '#d9d2ff'; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 0); c.lineTo(w, h); c.moveTo(w, 0); c.lineTo(0, h); c.stroke(); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const ballTex = (a, b) => canvasTex(256, 128, (c, w, h) => {
  c.fillStyle = a; c.fillRect(0, 0, w, h); c.strokeStyle = b; c.lineWidth = 9;
  c.beginPath(); c.moveTo(0, 64); c.lineTo(w, 64); for (const x of [0, 64, 128, 192, 256]) { c.moveTo(x, 0); c.lineTo(x, h); } c.stroke();
});

// ---------- El barrio: una cancha entre casas, al atardecer. En «Fiebre del oro», todo adornado de dorado ----------
function barrio(S, fever) {
  const clock = { value: 0 }, hop = { value: 0.15 }, R = rng(41);
  const air = { key: [-0.55, 0.66, 0.5], keyCol: '#ffddb0', sky: '#bcaef0', gnd: '#96607a', k: 0.92, lamps: [[-8.75, 4.2, 0.3, '#ffe2a0', 4.6, 0.55], [8.75, 4.2, 0.3, '#ffe2a0', 4.6, 0.55], [0, 3.2, -4.0, '#ffb46a', 6, 0.3]] };
  const B = bag(air), Q = bag(air), F = bag({ ...air, k: 1 }), L = bag(), halo = [];
  const V1 = ['#8a6bd6', '#7d5fca', '#9a7be4'], NAVY = '#39336e', STEEL = '#8d88b8', GOLD = '#ffd23f', WOOD = ['#c98a52', '#b87a46', '#d69a62'];
  const street = new THREE.Mesh(SUELO(GW, GD), skin(streetTex())); street.position.set(0, -0.06, GZ);
  const court = new THREE.Mesh(SUELO(X1 - X0, ZB - ZA), skin(courtTex(fever))); court.position.set(0, 0, (ZA + ZB) / 2);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(WW, 3.4), skin(wallTex())); wall.position.set(0, 1.65, -4.9);
  const sky = new THREE.Group(), dome = new THREE.Mesh(new THREE.PlaneGeometry(130, 60), skin(skyTex(), { depthWrite: false })); dome.position.set(0, 18, -46); dome.renderOrder = -5;
  sky.add(dome, sea(clock, { y: -0.5, near: -10, far: -46, w: 130, sunX: 12, sunW: 5, tarde: 0.6 }));
  const land = new THREE.Mesh(SUELO(130, 60), noInk(new THREE.MeshBasicMaterial({ color: '#b9745a' }))); land.position.set(0, -0.09, 19);
  S.add(sky, land, street, court, wall);
  // Bordillo de la cancha
  for (let i = 0; i < 9; i++) for (const z of [ZA - 0.13, ZB + 0.13]) Q.add(cbox(1.84, 0.14, 0.24, 0.04), i % 2 ? '#e9dff2' : '#cdbfe0', [-7.4 + i * 1.85, 0, z]);
  for (let i = 0; i < 6; i++) for (const x of [X0 - 0.12, X1 + 0.12]) Q.add(cbox(0.24, 0.14, 1.95, 0.04), i % 2 ? '#cdbfe0' : '#e9dff2', [x, 0, 0.98 + i * 1.93]);
  // Gradas de tablones: la del fondo y las de los lados
  const stand = (at, len, rows, y0, dy, ry, half) => {
    for (let r = 0; r < rows; r++) {
      const top = y0 + r * dy, n = Math.round(len / 2.6), w = len / n;
      for (let i = 0; i < n; i++) { const x = -len / 2 + (i + 0.5) * w; for (let j = 0; j < 3; j++) Q.add(cbox(w - 0.05, 0.09, 0.28, 0.025), V1[(i + j + r) % 3], at(x, top - 0.045, r * 0.95 - 0.31 + j * 0.31), 1, [0, ry, 0]); B.add(cbox(w - 0.02, top - 0.1, 0.12, 0.03), (i + r) % 2 ? '#5d46a8' : '#6a52b8', at(x, (top - 0.1) / 2, r * 0.95 - 0.42), 1, [0, ry, 0], { low: '#3d2d7c' }); }
      for (const e of [-1, 1]) B.add(cbox(0.14, top, 0.92, 0.03), NAVY, at(e * (len / 2 - 0.05), top / 2, r * 0.95), 1, [0, ry, 0], { low: '#251f52' });
      for (const e of half) for (let j = 0; j <= 1; j++) Q.add(D.pole, STEEL, at(e * (len / 2 + 0.02), top + 0.42, r * 0.95 + (j - 0.5) * 0.85), [0.035, 0.84, 0.035]);
    }
    for (const e of half) { const a = at(e * (len / 2 + 0.02), y0 + 0.84, -0.42), b = at(e * (len / 2 + 0.02), y0 + (rows - 1) * dy + 0.84, (rows - 1) * 0.95 + 0.42); Q.add(tube([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], b], 0.045, 4, 6), '#c9c3ee'); }
  };
  stand((x, y, z) => [x, y, -1.75 - z], 15.4, 3, 0.44, 0.72, 0, [-1, 1]);
  for (const s of [-1, 1]) stand((x, y, z) => [s * (9.9 + z), y, 5.4 + x], 7, 2, 0.4, 0.64, s * Math.PI / 2, [-1, 1]);
  // Tapia: albardilla, pilares con farol y buganvilla que rebosa
  for (let i = 0; i < 17; i++) B.add(cbox(1.98, 0.2, 0.5, 0.06), i % 2 ? '#c98a78' : '#b97a6c', [-16 + i * 2, 3.42, -4.98]);
  for (const x of [-16, -8.6, -4.2, 4.2, 8.6, 16]) { B.add(cbox(0.62, 3.7, 0.5, 0.07), '#b06a62', [x, 1.8, -4.86], 1, null, { low: '#6b3550' }).add(cbox(0.8, 0.2, 0.72, 0.06), '#e0a88a', [x, 3.72, -4.86]); L.add(D.dot, '#fff0b8', [x, 4.02, -4.86], 0.2, null, { glow: true }); Q.add(D.cone, '#4a3a6e', [x, 4.27, -4.86], [0.2, 0.18, 0.2]); halo.push([x, 4.02, -4.6, 2, 2, '#ffb95a', 0.45]); }
  for (let i = 0; i < 30; i++) { const x = (R() < 0.5 ? -1 : 1) * (5 + R() * 11.6), y = 3.5 - R() * R() * 1.3; F.add(lump(i % 6, 1, 0.4), R() < 0.4 ? '#4fa05a' : R() < 0.5 ? '#e8559a' : '#ff7ab4', [x, y, -4.72], [0.35 + R() * 0.35, 0.22 + R() * 0.2, 0.2], [0, R() * 3, 0], { low: '#8a2f6a', sw: 0.08, jit: 0.1 }); }
  // Casas: ventanas con marco y contraventanas, balcones, tejado de hileras de tejas y chimenea
  const house = (x, z, w, h, col, roof, sh, far) => {
    B.add(cbox(w, h, 3, 0.05), col, [x, h / 2, z], 1, null, { low: '#8a4f7a', lk: 0.45 });
    const rows = far ? 3 : 5; for (let i = 0; i < rows; i++) { const r0 = 1 - i / rows, r1 = 1 - (i + 0.86) / rows, g = new THREE.CylinderGeometry(r1 * 0.707, r0 * 0.707, 1, 4, 1, false, Math.PI / 4); B.add(g, i % 2 ? roof : roof, [x, h + (i + 0.5) * (1.7 / rows), z], [w * 1.16, 1.7 / rows + 0.05, 3.7], null, { low: '#5a2a5a', jit: 0.05 }); }
    B.add(cbox(w + 0.36, 0.16, 3.4, 0.05), '#fff0dc', [x, h, z]);
    if (far) { for (const e of [-1, 1]) L.add(D.box, '#ffd98a', [x + e * w * 0.24, h - 0.9, z + 1.52], [0.55, 0.7, 0.04]); return; }
    Q.add(cbox(0.46, 1.1, 0.46, 0.05), '#c9705a', [x + w * 0.26, h + 1.15, z + 0.4]).add(cbox(0.6, 0.12, 0.6, 0.03), '#f0d8c0', [x + w * 0.26, h + 1.72, z + 0.4]);
    for (const e of [-1, 1]) {
      const wx = x + e * w * 0.25, wy = h - 1.1; Q.add(cbox(0.94, 1.12, 0.12, 0.03), '#fff6e6', [wx, wy, z + 1.52]); L.add(D.box, R() < 0.75 ? '#ffe39a' : '#ffc46a', [wx, wy, z + 1.585], [0.7, 0.88, 0.03]);
      Q.add(D.box, '#fff6e6', [wx, wy, z + 1.61], [0.06, 0.88, 0.03]).add(D.box, '#fff6e6', [wx, wy + 0.08, z + 1.61], [0.7, 0.05, 0.03]);
      for (const q of [-1, 1]) Q.add(cbox(0.36, 1.08, 0.08, 0.03), sh, [wx + q * 0.68, wy, z + 1.55]);
      Q.add(cbox(1.1, 0.18, 0.34, 0.04), '#b5694a', [wx, wy - 0.68, z + 1.7]); for (let i = 0; i < 4; i++) F.add(D.dot, ['#ff5a8f', '#ffd23f', '#5fb85a', '#ff8a5c'][(i + Math.round(x + 20)) % 4], [wx - 0.4 + i * 0.27, wy - 0.5, z + 1.74], [0.16, 0.14, 0.13], null, { sw: 0.06 });
    }
  };
  for (const [x, w, h, a, b] of [[-14, 4, 6.8, '#e8a07a', '#a8506a'], [-9.4, 4, 7.6, '#b48ae0', '#8a4a9a'], [-4.6, 3.6, 7.4, '#f0b48a', '#b0586a'], [0.2, 3.6, 7.2, '#d58ab8', '#8a4a9a'], [4.9, 3.6, 7.9, '#e8a07a', '#a8506a'], [9.6, 4, 7.0, '#b48ae0', '#8a4a9a'], [14.4, 4, 7.6, '#f0b48a', '#b0586a']]) house(x, -11.6, w, h, a, b, '', true);
  house(-15.6, -8, 3.8, 5.2, '#ffb0a0', '#c4573a', '#3f8f9f'); house(-11.5, -8, 4, 4.4, '#ffcf6b', '#c4573a', '#4a9a6a'); house(-7, -8, 4, 5.6, '#5cc7b6', '#a83f6a', '#fff0dc'); house(-2.4, -8, 4, 4.9, '#ff9d8a', '#7a4ab0', '#5a4ab0'); house(2.2, -8, 4, 6, '#8ec5ff', '#c4573a', '#ffd98a'); house(7, -8, 4, 4.7, '#ffd98f', '#3f7f9f', '#c9566a'); house(11.6, -8, 4, 5.5, '#f58fb4', '#5a4ab0', '#fff0dc'); house(15.8, -8, 3.8, 4.8, '#7fd6a8', '#a83f6a', '#5a4ab0');
  // Ropa tendida entre las casas
  for (const [x0, x1, y] of [[-10.6, -7.4, 5.0], [2.6, 6.2, 5.3], [8, 11, 5.0]]) { const f = (k) => y - Math.sin(k * Math.PI) * 0.22; Q.add(tube([0, 0.25, 0.5, 0.75, 1].map((k) => [x0 + (x1 - x0) * k, f(k), -6.1]), 0.02, 10, 4), '#fff0dc'); for (let i = 1; i < 6; i++) F.add(D.box, ['#fff6e6', '#ff8ab4', '#7ab8ff', '#ffd23f', '#8fe0b0'][(i * 2 + Math.round(y * 10)) % 5], [x0 + (x1 - x0) * (i / 6), f(i / 6) - 0.27, -6.1], [0.34, 0.46 + (i % 3) * 0.1, 0.03], null, { sw: (v) => Math.max(0, 0.5 - v.y) * 0.5 }); }
  // Palmeras y macetones
  for (const [x, z, h, l, t, s] of [[-10.9, -2.2, 4.9, 0.8, 0.2, 1.05], [11.1, -2.0, 5.2, 0.8, 2.9, 1.05], [-13.2, 3.2, 5.4, 0.7, 0.5, 1.1], [13.4, 3.6, 5.2, 0.7, 2.6, 1.1], [-12.3, 10.6, 4.8, 0.6, 0.1, 1], [12.4, 10.8, 5, 0.6, 3.1, 1], [-7.6, 17.4, 4.6, 0.6, 2.4, 0.9]]) { palmTree(B, F, x, z, h, l, t, s); B.add(turned([[0, 0], [0.55, 0], [0.62, 0.1], [0.7, 0.42], [0.78, 0.44], [0.78, 0.54], [0.6, 0.54], [0, 0.46]], 12), '#c9705a', [x, -0.05, z], 1, null, { low: '#7a3a5a' }); }
  // Focos: torres de celosía con cabezal de lentes
  for (const s of [-1, 1]) {
    for (const e of [-1, 1]) B.add(D.pole, '#6d66a6', [s * 8.95 + e * 0.17, 2.3, -0.75], [0.055, 4.6, 0.055]);
    for (let i = 0; i < 8; i++) Q.add(D.pole, '#8d86c8', [s * 8.95, 0.5 + i * 0.52, -0.75], [0.025, 0.62, 0.025], [0, 0, i % 2 ? 0.62 : -0.62]);
    B.add(cbox(0.8, 0.3, 0.7, 0.06), NAVY, [s * 8.95, 0.12, -0.75]).add(cbox(1.8, 0.95, 0.28, 0.07), '#3d3672', [s * 8.75, 4.75, -0.55], 1, [0.35, -s * 0.4, 0]);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const lx = s * 8.75 + (i - 1) * 0.5, ly = 4.58 + j * 0.38, lz = -0.36 + (s < 0 ? i - 1 : 1 - i) * 0.2; L.add(D.dot, '#fff8dc', [lx, ly, lz], [0.18, 0.17, 0.1]); Q.add(D.ring, '#c9c3ee', [lx, ly, lz - 0.02], [0.2, 0.2, 0.2], [0.35, -s * 0.4, 0]); }
    halo.push([s * 8.75, 4.8, 0.1, 3.6, 2.8, '#ffdf9a', 0.4]);
    // Valla: postes con bola, larguero y lonas pintadas
    for (let i = 0; i < 5; i++) Q.add(D.pole, '#6d66a6', [s * 8.75, 0.66, 0.4 + i * 2.7], [0.06, 1.34, 0.06]).add(D.dot, GOLD, [s * 8.75, 1.38, 0.4 + i * 2.7], 0.1);
    Q.add(D.pole, '#8d86c8', [s * 8.75, 1.3, 5.8], [0.045, 10.8, 0.045], [Math.PI / 2, 0, 0]).add(D.pole, '#8d86c8', [s * 8.75, 0.12, 5.8], [0.035, 10.8, 0.035], [Math.PI / 2, 0, 0]);
    [['#ff5a8f', 0], ['#2fb7a8', 1], ['#ffb02e', 3]].forEach(([c, i]) => { const z = 1.75 + i * 2.7; Q.add(cbox(0.05, 0.72, 2.3, 0.02), c, [s * 8.7, 0.62, z]); for (const [a, b, r] of [[0, -0.1, 0.17], [-0.21, 0.06, 0.075], [-0.075, 0.18, 0.08], [0.075, 0.18, 0.08], [0.21, 0.06, 0.075]]) for (const o of [-0.65, 0.65]) Q.add(D.dot, '#fff6e6', [s * 8.66, 0.62 + b, z + o + a], [0.02, r, r]); });
  }
  // Raíl de la canasta con traviesas y topes a rayas
  for (let i = 0; i < 13; i++) Q.add(cbox(0.24, 0.07, 0.62, 0.02), WOOD[i % 3], [-3.72 + i * 0.62, 0.035, 0.12]);
  for (const z of [-0.03, 0.27]) B.add(cbox(7.7, 0.08, 0.08, 0.02), '#d6d1f0', [0, 0.12, z]); for (const s of [-1, 1]) for (let j = 0; j < 4; j++) B.add(cbox(0.24, 0.1, 0.72, 0.02), j % 2 ? '#2b2559' : GOLD, [s * 3.95, 0.05 + j * 0.1, 0.12]);
  // Bases de los trampolines: aro con muelles
  for (const [x, z] of PADS) { B.add(turned([[0.7, 0], [1.03, 0], [1.05, 0.05], [0.99, 0.17], [0.92, 0.21], [0.82, 0.2], [0.8, 0.12]], 26), '#f0629f', [x, 0, z], [1, 1.02, 1], null, { low: '#8f2f7a' }); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; Q.add(D.dot, i % 2 ? GOLD : '#fff6e6', [x + Math.cos(a) * 0.94, 0.215, z + Math.sin(a) * 0.94], [0.055, 0.035, 0.055]); } }
  // Trastos de la cancha: radiocasete, cajas, neveras, bolsas, monopatín, carro de pelotas y banco
  const ball = (x, y, z, r, a = '#ff8226') => { Q.add(D.ball, a, [x, y, z], r); Q.add(D.ring, '#5a2a1a', [x, y, z], [r, r, r * 0.4], [0, 0.6, 0]).add(D.ring, '#5a2a1a', [x, y, z], [r, r, r * 0.4], [1.57, 0, 0]); };
  B.add(cbox(1.1, 0.6, 0.36, 0.08), '#ff5a8f', [-9.4, 0.34, 10.6], 1, [0, 0.6, 0]); for (const e of [-1, 1]) Q.add(D.cyl, '#2b2559', [-9.4 + Math.cos(0.6) * e * 0.32 + 0.1, 0.32, 10.6 - Math.sin(0.6) * e * 0.32 + 0.15], [0.19, 0.06, 0.19], [Math.PI / 2, 0, 0.6]); Q.add(tube([[-9.8, 0.62, 10.85], [-9.7, 0.88, 10.8], [-9.1, 0.88, 10.4], [-9, 0.62, 10.35]], 0.04, 12, 5), '#fff0dc');
  B.add(cbox(0.82, 0.7, 0.82, 0.05), WOOD[0], [9.5, 0.3, 10.4], 1, [0, 0.3, 0]).add(cbox(0.6, 0.5, 0.6, 0.05), WOOD[2], [9.55, 0.9, 10.35], 1, [0, -0.2, 0]); for (const y of [0.12, 0.3, 0.48]) Q.add(D.box, '#8f5a34', [9.5, y, 10.4], [0.86, 0.03, 0.86], [0, 0.3, 0]); ball(9.55, 1.37, 10.35, 0.23);
  B.add(cbox(1.0, 0.55, 0.6, 0.08), '#3fb0e0', [-9.3, 0.24, -0.1 + 1.2], 1, [0, 0.2, 0]).add(cbox(1.04, 0.14, 0.64, 0.05), '#fff6e6', [-9.3, 0.58, 1.1], 1, [0, 0.2, 0]);
  for (const [x, w0, c] of [[-4.6, 3.4, 0], [4.8, 3.4, 1]]) { for (let j = 0; j < 3; j++) B.add(cbox(w0, 0.09, 0.2, 0.03), WOOD[j], [x, 0.5, 12.55 + j * 0.23]); for (const e of [-1, 1]) B.add(cbox(0.14, 0.5, 0.62, 0.04), NAVY, [x + e * (w0 / 2 - 0.35), 0.2, 12.78]); Q.add(cbox(0.7, 0.05, 0.74, 0.02), c ? '#7af0ff' : '#ff8ab4', [x - 0.8, 0.57, 12.8]).add(cbox(0.7, 0.4, 0.05, 0.02), c ? '#7af0ff' : '#ff8ab4', [x - 0.8, 0.36, 13.15]); for (let i = 0; i < 2; i++) Q.add(turned([[0, 0], [0.09, 0], [0.09, 0.24], [0.04, 0.32], [0.04, 0.38], [0, 0.38]], 8), i ? '#5fd6c0' : '#ffb02e', [x + 0.5 + i * 0.28, 0.55, 12.75]); }
  B.add(cbox(0.9, 0.55, 0.5, 0.12), '#5a4ab0', [2.1, 0.2, 12.9], 1, [0, 0.3, 0]).add(cbox(1.5, 0.07, 0.42, 0.03), '#ff5a8f', [-1.3, 0.16, 13.1], 1, [0, 0.35, 0]); for (const [a, b] of [[-0.5, 0.15], [-0.5, -0.15], [0.5, 0.15], [0.5, -0.15]]) Q.add(D.ball, '#fff6e6', [-1.3 + Math.cos(0.35) * a + Math.sin(0.35) * b, 0.06, 13.1 - Math.sin(0.35) * a + Math.cos(0.35) * b], 0.07);
  for (const s of [-1, 1]) for (const e of [-1, 1]) Q.add(D.pole, STEEL, [7.8 + s * 0.95, 0.55, 13.6 + e * 0.3], [0.04, 1.1, 0.04]); for (const y of [0.25, 0.8]) { for (const e of [-1, 1]) Q.add(D.pole, STEEL, [7.8, y, 13.6 + e * 0.26], [0.03, 1.9, 0.03], [0, 0, Math.PI / 2]); for (let i = 0; i < 4; i++) ball(7.1 + i * 0.47, y + 0.23, 13.6, 0.22, ['#ff8226', '#ff5a8f', '#3fb0e0', '#ffd23f'][(i + (y > 0.5 ? 2 : 0)) % 4]); }
  // Banderines y bombillas de un lado a otro
  const fc = fever ? ['#ffd23f', '#ffb02e', '#fff0b0'] : ['#ff5a8f', '#ffd23f', '#5cd6c0', '#7ab8ff', '#ff9a4a'], line = (x) => 3.75 - Math.abs(Math.sin(((x + 12.6) / 25.2) * Math.PI * 3)) * 0.6;
  Q.add(tube(Array.from({ length: 31 }, (_, i) => { const x = -12.6 + i * 0.84; return [x, line(x), -4.5]; }), 0.025, 90, 4), '#fff0dc');
  for (let i = 0; i <= 26; i++) { const x = -12.6 + (i / 26) * 25.2; F.add(D.cone, fc[i % fc.length], [x, line(x) - 0.19, -4.48], [0.19, 0.38, 0.03], [Math.PI, 0, 0], { sw: (v) => Math.max(0, line(x) - v.y) * 0.25, glow: 0.8 }); }
  for (const s of [-1, 1]) { const f = (k) => [s * (8.95 - k * 0.15), 4.5 - Math.sin(k * Math.PI) * 0.8, -0.75 - k * 4.1]; Q.add(tube([0, 0.25, 0.5, 0.75, 1].map(f), 0.02, 16, 4), '#4a3a6e'); for (let i = 1; i < 8; i++) { const q = f(i / 8); L.add(D.dot, i % 2 ? '#fff0b0' : '#ffc46a', [q[0], q[1] - 0.09, q[2]], 0.09, null, { glow: true }); halo.push([q[0], q[1] - 0.09, q[2] + 0.1, 0.8, 0.8, '#ffc46a', 0.4]); } }
  if (fever) for (const [x, z] of [[-9.1, -1.6], [9.2, -1.6], [-9.3, 9.4], [9.4, 9.2]]) {   // cofres a rebosar de monedas
    B.add(cbox(1.0, 0.5, 0.66, 0.05), '#a8612f', [x, 0.2, z]).add(cbox(1.04, 0.09, 0.7, 0.03), GOLD, [x, 0.44, z]);
    for (let i = 0; i < 26; i++) L.add(D.cyl, i % 3 ? '#ffd23f' : '#fff0a0', [x + (R() - 0.5) * (i < 16 ? 0.8 : 2), i < 16 ? 0.5 + R() * 0.22 : 0, z + (R() - 0.5) * (i < 16 ? 0.5 : 1.2)], [0.12, 0.035, 0.12], [R() * 0.9, 0, R() * 0.9]);
    halo.push([x, 0.7, z + 0.4, 2.6, 1.9, '#ffc93a', 0.5]);
  }
  S.add(B.mesh({ ink: 0.003 }), Q.mesh(), F.mesh({ two: true, sway: clock, amp: 0.09 }), L.mesh());
  // Tela metálica de la valla
  const t = linkTex(); t.repeat.set(36, 4);
  S.add(new THREE.Mesh(join([-1, 1].map((s) => new THREE.PlaneGeometry(10.8, 1.25).rotateY(Math.PI / 2).translate(s * 8.75, 0.65, 5.8))), skin(t, { transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false })));
  S.add(beams([[[-8.7, 4.7, -0.4], [-4.4, 0.05, 4.8], 0.3, 1.9, '#ffe3a0', 0.035], [[8.7, 4.7, -0.4], [4.4, 0.05, 4.8], 0.3, 1.9, '#ffe3a0', 0.035]]), glows(halo));
  // Público
  const at = [], col = () => (fever && R() < 0.3 ? '#ffe07a' : FUR[Math.floor(R() * FUR.length)]);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 15; i++) if (!((r > 0 && Math.abs(i - 7) > 5) || R() < 0.12)) at.push([(i - 7) * 1.0 + (R() - 0.5) * 0.24, 0.44 + r * 0.72, -1.7 - r * 0.95, 0, 0.88 + R() * 0.2, col()]);
  for (const s of [-1, 1]) for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) if (R() > 0.15) at.push([s * (9.9 + r * 0.95), 0.4 + r * 0.64, 2.5 + i * 1.16 + (R() - 0.5) * 0.2, -s * Math.PI / 2, 0.88 + R() * 0.2, col()]);
  for (const im of crowd(clock, hop, at, { ...air, lamps: [] })) S.add(im);
  S.add(motes(clock, { n: 26, box: [-11, 11, 0, 7, -4, 9], vel: [0.5, -0.35, 0.1], size: [0.05, 0.09], cols: fever ? ['#ffd23f', '#fff0a0'] : ['#ff7ab4', '#ffb0d0', '#ffd23f'], sway: 0.7, leaf: true, glow: false, alpha: 0.85 }), motes(clock, { n: 30, box: [-11, 11, 0.3, 6, -4.4, 3], vel: [0.1, 0.12, 0], size: [0.03, 0.06], cols: ['#ffe9b0', '#ffc46a'], sway: 0.5, alpha: 0.7 }));
  return { clock, hop, sky };
}

export async function play(stage, info) {
  css();
  const { pl, team, teams } = info;
  const S = stage.scene;
  S.background = new THREE.Color('#d98a62');
  const lvs = [...(LVS[info.mg.lv] || LVS[1])].sort(() => Math.random() - 0.5), fever = info.mg.vr === 1;
  const isTeam = teams.some((t) => t.ids.length > 1), sameSize = teams.every((t) => t.ids.length === teams[0].ids.length);
  const g = newGame(pl.map((p, i) => ({ id: p.id, team: team.get(p.id), bot: p.bot ? (p.away || p.cid ? LV_AWAY : lvs[i % 4]) : 0 })), { fever });
  if (info.dedo) g.ded = (id, q) => (q === 0 ? info.dedo.alza(id) : q === 3 ? info.dedo.toca(id, '#mtps') : info.dedo.toca(id, '#mtbtn', q === 1 ? 2600 : 170));
  const M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), E1 = new THREE.Euler(), C1 = new THREE.Color();
  const setM = (im, i, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => { Q4.setFromEuler(E1.set(rx, ry, rz)); M4.compose(V1.set(x, y, z), Q4, V2.set(sx, sy, sz)); im.setMatrixAt(i, M4); };
  const inst = (geo, mat, n) => { const im = new THREE.InstancedMesh(geo, mat, n); im.frustumCulled = false; S.add(im); return im; };
  const VC = noOutline(new THREE.MeshBasicMaterial({ vertexColors: true }));
  const put = (m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); S.add(m); return m; };
  

  const town = barrio(S, fever), sky = town.sky;

  // ---------- Marcadores ----------
  const sbC = document.createElement('canvas'); sbC.width = 384; sbC.height = 176;
  const sbT = new THREE.CanvasTexture(sbC); sbT.colorSpace = THREE.SRGBColorSpace;
  {
    const fr = bag({ keyCol: '#ffddb0', sky: '#bcaef0', gnd: '#96607a', k: 0.92 }), e = (s) => new THREE.Euler(-0.3, -s * 0.12, 0, 'YXZ'), v = new THREE.Vector3();
    put(new THREE.Mesh(join([-1, 1].map((s) => new THREE.PlaneGeometry(2.9, 1.33).applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(e(s))).translate(s * 6.2, 2.75, -2.86))), noOutline(new THREE.MeshBasicMaterial({ map: sbT }))));
    for (const s of [-1, 1]) {
      const at = (x, y, z) => v.set(x, y, z).applyEuler(e(s)).toArray().map((q, i) => q + [s * 6.2, 2.75, -2.86][i]), r = [-0.3, -s * 0.12, 0];
      fr.add(cbox(3.24, 1.66, 0.2, 0.07), '#4a3a9a', at(0, 0, -0.13), 1, r, { low: '#2b2264' }).add(cbox(3.4, 0.13, 0.3, 0.04), '#ffd23f', at(0, 0.88, -0.1), 1, r);
      for (let i = 0; i < 9; i++) for (const y of [-0.745, 0.745]) fr.add(D.dot, i % 2 ? '#fff0b0' : '#ffb02e', at(-1.45 + i * 0.3625, y, 0), 0.05, null, { glow: true });
      for (const o of [-0.9, 0.9]) fr.add(D.pole, '#6d66a6', [s * 6.2 + o, 1.2, -3.18], [0.07, 2.5, 0.07]);
      fr.add(D.cone, '#ffd23f', at(-0.8, 1.12, 0.05), [0.17, 0.4, 0.17], [-1.3, 0, 0]).add(D.cone, '#ffd23f', at(0.8, 1.12, 0.05), [0.17, 0.4, 0.17], [-1.3, 0, 0]);
    }
    S.add(fr.mesh());
  }
  let sbKey = '';
  const drawBoard = (msg = '') => {
    const left = Math.max(0, Math.ceil(P.T - g.t)), vs = shown(), key = msg + left + vs.join();
    if (key === sbKey) return;
    sbKey = key;
    const c = sbC.getContext('2d');
    c.fillStyle = '#100d26'; c.fillRect(0, 0, 384, 176);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `${msg ? 74 : 84}px ${FONT}`; c.fillStyle = msg ? '#ffd23f' : left <= 10 ? '#ff5a4a' : '#ff9a3a';
    c.fillText(msg || (phase === 'run' || phase === 'end' ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'LISTOS'), 192, 58);
    const w = 384 / teams.length;
    teams.forEach((t, i) => { c.fillStyle = t.col; c.beginPath(); c.arc(w * (i + 0.5) - 24, 136, 13, 0, 7); c.fill(); c.font = `44px ${FONT}`; c.fillStyle = '#fff'; c.textAlign = 'left'; c.fillText(vs[i], w * (i + 0.5) - 4, 139); });
    sbT.needsUpdate = true;
  };

  // ---------- Canasta: carrito, poste, tablero, aro y red. Se mueve entera por el raíl ----------
  const hoop = new THREE.Group(), rim = new THREE.Group();
  S.add(hoop);
  {
    const H = bag({ keyCol: '#ffddb0', sky: '#bcaef0', gnd: '#96607a', k: 0.95 });
    H.add(cbox(1.6, 0.42, 0.66, 0.09), '#6a56c8', [0, 0.38, 0.12], 1, null, { low: '#3d2f86' }).add(cbox(1.2, 0.2, 0.5, 0.06), '#8a74e6', [0, 0.66, 0.06]).add(cbox(1.62, 0.09, 0.68, 0.03), '#ffd23f', [0, 0.3, 0.12]);
    for (const e of [-1, 1]) { H.add(turned([[0, -0.06], [0.2, -0.06], [0.22, 0], [0.2, 0.06], [0, 0.06]], 14), '#1d1b3a', [e * 0.52, 0.2, 0.47], 1, [Math.PI / 2, 0, 0]).add(D.dot, '#ffd23f', [e * 0.52, 0.2, 0.54], [0.07, 0.07, 0.03]); H.add(D.pole, '#f0b020', [e * 0.42, 1.0, 0.1], [0.045, 1.0, 0.045], [0, 0, e * 0.72]); }
    H.add(new THREE.CylinderGeometry(0.13, 0.16, 3.1, 12), '#ffd23f', [0, 2.0, 0.12], 1, null, { low: '#c97a1e' });
    for (let i = 0; i < 5; i++) H.add(new THREE.CylinderGeometry(0.235, 0.235, 0.27, 14), i % 2 ? '#fff6e6' : '#ff5a8f', [0, 0.95 + i * 0.27, 0.12]);
    for (const y of [3.12, 3.75]) H.add(D.pole, '#f0b020', [0, y + 0.1, 0.48], [0.05, 0.86, 0.05], [Math.PI / 2 + (y > 3.5 ? 0.35 : -0.2), 0, 0]); H.add(D.dot, '#ffd23f', [0, 3.58, 0.12], 0.19);
    hoop.add(H.mesh({ ink: 0.003 }));
  }
  const brdT = canvasTex(384, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#ffffff'); g.addColorStop(0.6, '#f1edff'); g.addColorStop(1, '#cfc6f2'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.moveTo(60, h); c.lineTo(190, 0); c.lineTo(230, 0); c.lineTo(100, h); c.fill();
    c.strokeStyle = '#e8453c'; c.lineWidth = 22; c.strokeRect(11, 11, w - 22, h - 22); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 3; c.strokeRect(6, 6, w - 12, h - 12); c.fillStyle = '#ffd23f'; for (const x of [12, w - 12]) for (const y of [12, h - 12]) { c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); }
    c.lineWidth = 13; c.strokeStyle = '#ff7a2a'; c.strokeRect(122, 108, 140, 104);
    c.fillStyle = '#ffb547'; for (const [x, y, r] of [[192, 78, 22], [164, 56, 10], [182, 42, 11], [203, 42, 11], [221, 56, 10]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  });
  const boardM = new THREE.Mesh(cbox(2.34, 1.54, 0.1, 0.03), flat('#c9302f'));
  { const f = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.5), noOutline(new THREE.MeshBasicMaterial({ map: brdT }))); f.position.z = 0.056; boardM.add(f); }
  boardM.position.set(0, 3.62, 0.88);
  hoop.add(boardM);
  rim.position.set(0, P.HY, 0.95);
  const rimM = new THREE.Mesh(new THREE.TorusGeometry(P.RR, 0.065, 7, 22).rotateX(Math.PI / 2), toon('#ff5a1f'));
  rimM.position.z = P.HZ - 0.95;
  const netG = new THREE.CylinderGeometry(P.RR * 0.97, P.RR * 0.55, 0.85, 14, 4, true).translate(0, -0.42, 0);
  const net = new THREE.Mesh(netG, noOutline(new THREE.MeshBasicMaterial({ map: netTex(), transparent: true, alphaTest: 0.35, side: THREE.DoubleSide })));
  net.position.z = rimM.position.z;
  rim.add(rimM, net);
  hoop.add(rim);
  // Línea de triple y zona: van pintadas en el suelo pero se mueven con la canasta
  const zoneA = Math.asin((P.HZ - 0.38) / P.ARC);
  const zone = put(new THREE.Mesh(new THREE.CircleGeometry(P.ARC, 44, Math.PI - zoneA, Math.PI + zoneA * 2).rotateX(-Math.PI / 2), noOutline(new THREE.MeshBasicMaterial({ color: '#ffb35c', transparent: true, opacity: 0.2, depthWrite: false }))), 0, 0.012, P.HZ);
  const arc = put(new THREE.Mesh(new THREE.RingGeometry(P.ARC - 0.07, P.ARC + 0.07, 60, 1, Math.PI - zoneA, Math.PI + zoneA * 2).rotateX(-Math.PI / 2), noOutline(new THREE.MeshBasicMaterial({ color: '#ffffff', depthWrite: false, transparent: true, opacity: 0.95 }))), 0, 0.02, P.HZ);
  const dz = put(new THREE.Mesh(new THREE.RingGeometry(P.DUNK - 0.06, P.DUNK + 0.06, 40, 1, Math.PI - 0.6, Math.PI + 1.2).rotateX(-Math.PI / 2), noOutline(new THREE.MeshBasicMaterial({ color: '#ffd23f', depthWrite: false, transparent: true, opacity: 0.9 }))), 0, 0.02, P.HZ);

  // ---------- Trampolines y trampilla del centro ----------
  const pads = PADS.map(([x, z]) => {
    const a = Math.atan2(x, z - P.HZ);   // la flecha señala a la canasta
    const top = put(new THREE.Mesh(bake([[new THREE.CylinderGeometry(1, 1, 0.06, 24), '#33306b', [0, 0, 0], [P.PADR - 0.0, 1, P.PADR - 0.0]], [new THREE.RingGeometry(0.62, 0.7, 28).rotateX(-Math.PI / 2), '#7a6be0', [0, 0.034, 0]],  [new THREE.ConeGeometry(0.34, 0.5, 3).rotateX(-Math.PI / 2).scale(1, 0.1, 1), '#ffd23f', [-Math.sin(a) * 0.1, 0.06, -Math.cos(a) * 0.1], [1, 1, 1], [0, a, 0]]], false), VC), x, 0.21, z);
    return { top, t: 0 };
  });
  const hatch = put(new THREE.Mesh(new THREE.RingGeometry(0.34, 0.5, 26).rotateX(-Math.PI / 2), noOutline(new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false }))), P.CX, 0.03, P.CZ);

  // ---------- Pelotas ----------
  const shMat = noOutline(new THREE.MeshBasicMaterial({ color: '#0a0820', transparent: true, opacity: 0.42, depthWrite: false }));
  const disc = new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2);
  const ballG = new THREE.SphereGeometry(P.BR, 14, 10);
  const TRN = 9;
  const balls = g.balls.map((b, i) => {
    const m = new THREE.Mesh(ballG, new THREE.MeshToonMaterial({ map: i ? ballTex('#ffd21f', '#8a5a00') : ballTex('#ff8226', '#3a1a10'), emissive: i ? '#7a5200' : '#3a1500' }));
    const mark = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.64, 24).rotateX(-Math.PI / 2), noOutline(new THREE.MeshBasicMaterial({ color: i ? '#ffe04a' : '#ffffff', transparent: true, depthWrite: false })));
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.4, 4).rotateX(Math.PI), flat(i ? '#ffe04a' : '#ff8a2a'));
    const tr = inst(new THREE.SphereGeometry(P.BR, 7, 5), noOutline(new THREE.MeshBasicMaterial({ color: i ? '#ffe98a' : '#ffb878', transparent: true, opacity: 0.4, depthWrite: false })), TRN);
    m.visible = mark.visible = arrow.visible = tr.visible = false;
    S.add(m, mark, arrow);
    // Barra de tiro que se ve sobre quien está cargando
    const bar = new THREE.Group(), bm = (c) => { const x = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), noOutline(new THREE.MeshBasicMaterial({ color: c, depthTest: false, transparent: true }))); x.renderOrder = 21; bar.add(x); return x; };
    const bg = bm('#151231'), za = bm('#ffb02e'), zv = bm('#35d873'), kn = bm('#ffffff');
    bg.scale.set(1.9, 0.4, 1); za.renderOrder = 22; zv.renderOrder = 23; kn.renderOrder = 24; kn.scale.set(0.09, 0.4, 1);
    bar.visible = false; S.add(bar);
    const num = [1, 2, 3].map((n) => { const s = textSprite(String(n), '#ff6a4a', 0.95); s.visible = false; S.add(s); return s; });
    return { b, m, mark, arrow, tr, hist: Array.from({ length: TRN }, () => [0, -9, 0]), hT: 0, bar, za, zv, kn, num, dr: 0, drWas: 0, i };
  });

  // ---------- Animales ----------
  const NP = pl.length, shI = inst(disc, shMat, NP + 2);   // sombras de los animales y de las dos pelotas
  const ringG = new THREE.RingGeometry(0.46, 0.62, 26).rotateX(-Math.PI / 2), arrG = new THREE.CircleGeometry(0.2, 3, Math.PI / 2).rotateX(-Math.PI / 2).rotateY(Math.PI);
  const markMat = noOutline(new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false }));
  const ringI = inst(ringG, markMat, NP), arrI = inst(arrG, markMat, NP);
  shI.renderOrder = 1; ringI.renderOrder = arrI.renderOrder = 2;
  const rig = pl.map((p, i) => {
    const a = buildAnimal(p, 0.6);   // se ven pequeños: con menos detalle (para el podio se hacen otros, enteros)
    a.scale.setScalar(AN); a.rotation.order = 'YXZ';
    const col = isTeam ? teams[team.get(p.id)].col : p.co || '#ffffff';
    const tag = nameTag(p.nm, isTeam ? col : '#ffffff', 0.46);
    ringI.setColorAt(i, C1.set(col)); arrI.setColorAt(i, C1);
    S.add(a, tag);
    return { p, q: g.pl[i], i, a, tag, jn: null, un: 0, ph: rand(0, 6), sq: 1, sit: 0 };
  });
  const byPid = new Map(rig.map((r) => [r.p.id, r]));

  // ---------- Partículas, onda del mate y letreros ----------
  const NB = 150, BT = Array.from({ length: NB }, () => ({ t: 0 }));
  const bits = inst(new THREE.OctahedronGeometry(1, 0), noOutline(new THREE.MeshBasicMaterial({ color: '#ffffff' })), NB);
  for (let i = 0; i < NB; i++) { setM(bits, i, 0, -9, 0, 0, 0, 0); bits.setColorAt(i, C1.set('#ffffff')); }
  let nx = 0;
  const burst = (x, y, z, n, cols, sp, up, size, gr = 9, life = 0.7) => {
    if (stage.q && stage.q.lvl >= 3) n = Math.ceil(n * 0.5);
    for (let i = 0; i < n; i++) { const a = rand(0, 6.28), v = sp * rand(0.4, 1); const b = BT[nx]; Object.assign(b, { x, y, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: up * rand(0.4, 1), t: life, T: life, s: size * rand(0.7, 1.2), gr }); bits.setColorAt(nx, C1.set(cols[i % cols.length])); nx = (nx + 1) % NB; }
    bits.instanceColor.needsUpdate = true;
  };
  const waves = [0, 1].map(() => { const m = put(new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 40).rotateX(-Math.PI / 2), noOutline(new THREE.MeshBasicMaterial({ color: '#fff3b0', transparent: true, depthWrite: false }))), 0, 0.06, 0); m.visible = false; return { m, t: 0, T: 1, r: 1 }; });
  const wave = (x, z, r, T, col) => { const w = waves[0].t <= 0 ? waves[0] : waves[1]; Object.assign(w, { t: T, T, r }); w.m.position.set(x, 0.06, z); w.m.material.color.set(col); w.m.visible = true; };
  const floats = new Map();
  const floatTxt = (txt, col, x, y, z, size = 1) => {
    let f = floats.get(txt + col);
    if (!f) { f = { s: textSprite(txt, col, 1), t: 0 }; f.s.renderOrder = 30; f.s.visible = false; S.add(f.s); floats.set(txt + col, f); }
    Object.assign(f, { t: 1.25, x, y, z, k: size });
  };
  for (const [t, c] of [['+2', '#ffffff'], ['+3', '#ffd23f'], ['¡MATE!', '#ffd23f'], ['¡TAPÓN!', '#7af0ff'], ['¡ROBADA!', '#ff8ab4']]) { floatTxt(t, c, 0, -9, 0); floats.get(t + c).t = 0; }

  // ---------- Estado del partido ----------
  let phase = 'intro', simOn = true, cheer = 0.25, shake = 0, rimV = 0, rimA = 0, netT = 0, hit = 0, zoom = 0, fxN = 0, fxL = [], camIn = 0, tAnim = 0;
  const sum = (tm) => tm.ids.reduce((a, id) => a + byPid.get(id).q.pts, 0);
  const vals = () => teamAvg(teams, (id) => byPid.get(id).q.pts);
  function shown() { return sameSize ? teams.map((t) => String(sum(t))) : vals().map((v) => fmtV(Math.round(v * 10) / 10)); }
  if (MGDBG.dbg) MGDBG.dbg.mates = { g, rig, balls, P, press, release, phase: () => phase, vals: shown, seat: (a, b) => info.onSeat(a, b) };   // solo para las pruebas

  const live = liveSender(info, 'mates', 90);
  let lastLive = '', lastLiveT = 0;
  // Hacia los móviles: quién tiene la pelota [distancia al aro x10, 1 puede hacer mate / 2 lo está haciendo, segundos si le quedan 3 o menos]
  const sendLive = (force = false) => {
    const h = {};
    for (const p of g.pl) if (p.b >= 0) { const r = P.HOLD - p.ht; h[p.id] = [Math.round(hoopD(g, p) * 10), p.dk ? 2 : canDunk(g, p) ? 1 : 0, r <= P.WARN ? Math.max(1, Math.ceil(r)) : 0]; }
    const o = { ph: phase, left: Math.max(0, Math.ceil(P.T - g.t)), h, stn: g.pl.filter((p) => p.stun > 0).map((p) => p.id), pt: vals().map((v) => Math.round(v * 10) / 10), fx: fxL };
    const key = JSON.stringify(o), now = performance.now();
    if (!force && !info.prac && key === lastLive && now - lastLiveT < 500) return;   // sin cambios: solo un repaso cada medio segundo
    lastLive = key; lastLiveT = now;
    live(o, force);
  };
  const tell = (id, code, v = 0) => { fxL = [...fxL.slice(-3), [++fxN, id, code, v]]; };
  const drawHud = () => {
    const v = vals(), top = Math.max(...v), left = Math.max(0, Math.ceil(P.T - g.t));
    const extra = `<div class="sc clock${phase === 'run' && left <= 10 ? ' hurry' : ''}">${phase === 'run' || phase === 'end' ? `${left} s` : 'Mates Salvajes'}</div>`;
    scoreHud(stage, info, shown(), extra, top > 0 ? v.map((x, i) => (x === top ? i : -1)) : []);
    drawBoard();
  };
  let bigT = 0;
  const sign = (txt, sub = '', ms = 1500) => { stage.big(txt, 'pop'); stage.sub(sub); clearTimeout(bigT); bigT = setTimeout(() => { if (stage.alive && phase === 'run') { stage.big(''); stage.sub(''); } }, ms); };

  // Mando del móvil: joystick (x, y), número de pulsaciones (j), número de veces que ha soltado (u), cómo ha salido el tiro (q) y pases (s)
  info.quien = (id) => byPid.get(id)?.q;
  info.input = (pid, mi) => {
    if (!mi || mi.k !== 'mt') return;
    const r = byPid.get(pid);
    if (!r || r.p.bot) return;
    r.q.ix = clamp(Number(mi.x) || 0, -1, 1); r.q.iz = clamp(Number(mi.y) || 0, -1, 1);
    const j = Number(mi.j) || 0, u = Number(mi.u) || 0, q = Number(mi.q), ps = Number(mi.s) || 0;
    if (r.jn === null) { r.jn = j; r.un = u; r.sn = ps; return; }
    const pas = ps > r.sn; r.sn = Math.max(r.sn, ps);
    const dn = j > r.jn, up = u > r.un, ok = phase === 'run' || phase === 'prac';
    r.jn = Math.max(r.jn, j); r.un = Math.max(r.un, u);
    const rel = () => release(g, r.q, q >= 0 && q <= 2 ? q : null);
    if (!ok) return;
    if (pas) passBtn(g, r.q);
    if (up && !(dn && j === u)) rel();
    if (dn) press(g, r.q);
    if (up && dn && j === u) rel();
    onEvents();
  };
  // Un móvil se cae (juega un bot) o vuelve (suelta el bot y se olvidan los contadores del mando de antes)
  info.onSeat = (pid, bot) => {
    const r = byPid.get(pid);
    if (!r) return;
    r.jn = null; r.un = r.sn = 0;
    setBot(g, pid, bot ? LV_AWAY : 0);
  };

  // ---------- Lo que pasa en la simulación → sonidos, partículas y avisos ----------
  const HOTC = ['#ffd23f', '#ff8a2a', '#ffffff'];
  function onEvents() {
    let now = false;
    for (const e of g.ev) {
      const r = e.id ? byPid.get(e.id) : null, q = r && r.q;
      if (e.k === 'lunge') { hiss(0.13, r.p.bot ? 0.03 : 0.07, 'bandpass', 700, 0, 2200, 0.8); burst(q.x, 0.08, q.z, 4, ['#e8e2ff', '#b9b0e0'], 1.8, 1, 0.09, 5, 0.35); }
      else if (e.k === 'steal') {
        const o = byPid.get(e.from);
        sfx.punch(3); sfx.kpop(); cheer = Math.max(cheer, 0.7); now = true;
        burst(q.x, q.y + 1, q.z, 10, ['#ff8ab4', '#ffffff', '#ffd23f'], 3.4, 3.4, 0.12, 9, 0.6);
        floatTxt('¡ROBADA!', '#ff8ab4', q.x, q.y + 2.5, q.z, 0.8);
        if (o) { o.sq = 0.55; tell(o.p.id, 'r'); }
        tell(e.id, 'R');
      } else if (e.k === 'grab') { tone(300, 0.07, 'sine', 0.13, 0, 120); tone(620, 0.06, 'triangle', 0.06, 0.03); now = true; }
      else if (e.k === 'catch') { tone(420, 0.07, 'triangle', 0.1, 0, 200); now = true; }
      else if (e.k === 'pass') { sfx.swish(); now = true; }
      else if (e.k === 'shot') { tone(330, 0.16, 'sine', 0.1, 0, 420); now = true; }
      else if (e.k === 'bounce') tone(120 + e.v * 6, 0.09, 'sine', clamp(e.v * 0.022, 0.02, 0.17), 0, -50);
      else if (e.k === 'rim') { tone(760, 0.18, 'triangle', 0.12, 0, -60); tone(1130, 0.12, 'sine', 0.06, 0.01); rimV += 2.4; if (e.res === 1) floatTxt('¡Casi!', '#ffb02e', hoopX(g) + 1.9, 3.1, P.HZ, 0.75); cheer = Math.max(cheer, 0.45); }
      else if (e.k === 'pad') { pads[e.i].t = 0.36; tone(210, 0.22, 'sine', 0.2, 0, 660); tone(430, 0.12, 'triangle', 0.08, 0.03, 900); burst(q.x, 0.25, q.z, 7, ['#ff9fd0', '#ffffff', '#ffd23f'], 2.4, 3.4, 0.1, 8, 0.5); }
      else if (e.k === 'land') burst(q.x, 0.06, q.z, 5, ['#e8e2ff', '#b9b0e0'], 2.2, 1.2, 0.1, 6, 0.4);
      else if (e.k === 'dunk0') { sfx.whoosh(); zoom = 1; now = true; }
      else if (e.k === 'block') {
        sfx.crash(); shake = Math.max(shake, 0.25); cheer = 1;
        floatTxt('¡TAPÓN!', '#7af0ff', q.x, q.y + 2.6, q.z, 0.95); burst(q.x, q.y + 1.6, q.z, 12, ['#7af0ff', '#ffffff'], 3.8, 3, 0.12, 9, 0.6);
        tell(e.id, 'B'); now = true;
      } else if (e.k === 'late') { sfx.trap(); floatTxt('¡Se le cae!', '#ff6a4a', q.x, q.y + 2.5, q.z, 0.8); tell(e.id, 'l'); now = true; }
      else if (e.k === 'score') onScore(e, r);
      else if (e.k === 'spawn') { sfx.pop(); tone(180, 0.2, 'sine', 0.16, 0, 420); burst(P.CX, 0.3, P.CZ, 10, e.gold ? HOTC : ['#ffffff', '#c9c3ee'], 2.6, 4, 0.12, 9, 0.6); wave(P.CX, P.CZ, 1.6, 0.4, e.gold ? '#ffd23f' : '#ffffff'); if (e.gold && !fever && phase === 'run' && g.t < P.T - P.GOLD + 1) { sign('¡Pelota dorada!', 'Vale el doble'); sfx.alert(); cheer = 1; } }
      else if (e.k === 'move') { sign('¡La canasta se mueve!'); sfx.alert(); cheer = 1; }
      else if (e.k === 'time') sfx.bell();
    }
    g.ev.length = 0;
    if (now) sendLive(true);
  }
  function onScore(e, r) {
    const hx = hoopX(g), dk = e.how === 'dunk' || e.how === 'fly', big = dk || e.how === 'three', cols = e.gold ? ['#ffd23f', '#fff3b0', '#ffb02e'] : HOTC;
    netT = 0.7; cheer = 1; vibrate(30);
    floatTxt(`+${e.pts}`, e.pts >= 3 ? '#ffd23f' : '#ffffff', hx + 1.9, 2.9, P.HZ + 0.4, 1 + e.pts * 0.1);
    if (dk) {
      rimV += e.how === 'fly' ? 13 : 9; shake = e.how === 'fly' ? 0.62 : 0.42; hit = 0.09;
      floatTxt('¡MATE!', '#ffd23f', hx - 2.5, 2.9, P.HZ + 0.4, e.how === 'fly' ? 1.35 : 1.1);
      sfx.crash(); sfx.stamp(); tone(68, 0.4, 'sine', 0.3, 0, -26);
      wave(hx, P.HZ + 0.7, 4.2, 0.5, e.gold ? '#ffd23f' : '#fff3b0');
      burst(hx, 2.7, P.HZ, 22, cols, 4.6, 4, 0.15, 10, 0.9); burst(hx, 0.1, P.HZ + 0.7, 12, ['#e8e2ff', '#b9b0e0'], 5, 1.6, 0.14, 5, 0.55);
    } else { hiss(0.28, 0.16, 'bandpass', 3000, 0, 900, 0.8); burst(hx, 2.4, P.HZ, 12, cols, 2.4, 2, 0.12, 9, 0.7); }
    if (big || e.gold) { sfx.kcheer?.(); burst(hx, 3.4, P.HZ + 0.3, e.how === 'fly' || e.pts > 3 ? 34 : 20, ['#ff3d7f', '#3f8cff', '#2fcf76', '#ffd23f', '#9b5cff', '#ffffff'], 4.4, 6, 0.13, 7, 1.5); }
    sfx.good();
    if (!g.prac && e.how === 'three') drawBoard('¡TRIPLE!');
    tell(r.p.id, 'p', e.pts);
    if (phase === 'run' || phase === 'end') { const v = shown(); drawHud(); if (dk || e.how === 'three') { sbKey = ''; drawBoard(dk ? '¡MATE!' : '¡TRIPLE!'); boardHold = 1.4; } void v; }
    sendLive(true);
  }
  let boardHold = 0;

  // ---------- Cámara ----------
  let camK = 1;
  const CP = new THREE.Vector3(0, 12.4, 19.7), CL = new THREE.Vector3(0, 1.1, 5.05), camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
  const IP = new THREE.Vector3(-6.2, 2.7, 13.6), IL = new THREE.Vector3(0.4, 2.7, 0);
  stage.onResize = (asp) => { camK = Math.max(1, 1.5 / asp); };
  stage.onResize((stage.w || innerWidth) / (stage.h || innerHeight));

  // ---------- Dibujo ----------
  let last = performance.now(), acc = 0, cx = 0;
  stage.frame = (dtS) => {
    const now = performance.now(), real = Math.min(0.2, (now - last) / 1000);
    last = now;
    if (hit > 0) { hit -= real; acc += real * 0.12; } else acc += real;   // al machacar, un instante casi parado
    let n = 0;
    while (acc >= P.H && n++ < 14) { acc -= P.H; if (simOn) { step(g); if (g.ev.length) onEvents(); } }
    if (acc > P.H) acc = 0;
    tAnim += real;
    const hx = hoopX(g);

    // Canasta, red y zona
    hoop.position.x = zone.position.x = arc.position.x = dz.position.x = hx;
    rimV += (-rimA * 260 - rimV * 7) * Math.min(real, 0.03); rimA = clamp(rimA + rimV * Math.min(real, 0.03), -0.5, 0.5);
    rim.rotation.x = Math.abs(rimA) * 0.5 + rimA * 0.4; boardM.rotation.x = rimA * 0.12;
    netT = Math.max(0, netT - real);
    const nk = netT / 0.7, ns = Math.sin(nk * 16) * nk;
    net.scale.set(1 + ns * 0.22, 1 + Math.abs(ns) * 0.45, 1 + ns * 0.22);
    net.rotation.set(0, 0, Math.sin(tAnim * 1.7) * 0.03 - (g.mv > 0 ? Math.cos(P.MW * g.mv) * 0.12 : 0));
    dz.material.opacity = g.pl.some((p) => canDunk(g, p)) ? 0.55 + 0.45 * Math.sin(tAnim * 14) : 0.55;
    for (const p of pads) { p.t = Math.max(0, p.t - real); const k = p.t / 0.36; p.top.position.y = 0.21 - Math.sin(k * 9) * k * 0.16; }
    const wb = g.balls.some((b) => b.st === 0 && b.wait > 0);
    hatch.scale.setScalar(wb ? 1 + 0.35 * Math.abs(Math.sin(tAnim * 11)) : 1); hatch.material.color.set(wb ? '#ffd23f' : '#ffffff');

    // Público
    cheer = Math.max(0.12, cheer - real * 0.45);
    town.clock.value = tAnim; town.hop.value += (0.15 + cheer * 0.85 - town.hop.value) * Math.min(1, real * 5);

    // Animales
    for (const r of rig) {
      const q = r.q, a = r.a, sp = Math.hypot(q.vx, q.vz), has = q.b >= 0;
      r.sq = Math.min(1, r.sq + real * 2.4);
      let y = q.y, tilt = 0, roll = 0, ry = q.face, hop = 0, mood = 0, sq = r.sq;
      if (phase === 'end') { const win = endTop.has(r.p.id); mood = win ? 1 : -1; hop = win ? (tAnim * 2.2 + r.ph) % 1 : 0; ry = win ? Math.sin(tAnim * 4 + r.ph) * 0.8 : 0; }
      else if (q.dk) { mood = 2; tilt = q.dk.hang >= 0 ? -0.35 + Math.sin(tAnim * 14) * 0.12 : -0.25; if (q.dk.fly && q.dk.hang < 0) ry += clamp(q.dk.t / q.dk.T, 0, 1) * Math.PI * 2; if (q.dk.hang >= 0) ry = Math.PI; }
      else if (q.stun > 0) { ry += Math.sin(tAnim * 26) * 0.35; roll = Math.sin(tAnim * 18) * 0.16; mood = -1; sq = Math.min(sq, 0.72); }
      else if (q.lg > 0) { mood = 2; tilt = 0.95; }
      else if (q.rv > 0) { tilt = 0.5 * (q.rv / 0.24); }
      else if (q.y > 0.05) { mood = 2; tilt = q.vy > 0 ? 0.18 : -0.08; }
      else if (q.ch >= 0) { mood = 2; sq = 0.92 + 0.05 * Math.sin(tAnim * 12); }
      else if (sp > 0.5) { hop = (tAnim * 3.6 + r.ph) % 1; tilt = 0.14; }
      a.position.set(q.x, y, q.z); a.rotation.set(tilt, ry, roll);
      a.scale.set(AN * (1 + (1 - sq) * 0.5), AN * sq, AN * (1 + (1 - sq) * 0.5));
      animateAnimal(a, tAnim + r.ph, hop, mood, 0.26);
      const hk = clamp(1 - q.y * 0.14, 0.5, 1), blink = q.safe > 0.4 && has ? 0.45 + 0.4 * Math.sin(tAnim * 26) : 1;
      const rk = (has ? 1.24 + 0.07 * Math.sin(tAnim * 9) : 1.08) * (0.6 + 0.4 * blink);
      setM(shI, r.i, q.x, 0.03, q.z, 0.5 * hk, 1, 0.5 * hk);
      setM(ringI, r.i, q.x, 0.036, q.z, rk, 1, rk);
      setM(arrI, r.i, q.x + Math.sin(q.face) * 0.88, 0.037, q.z + Math.cos(q.face) * 0.88, 1.1, 1, 1.1, 0, q.face);
      r.tag.position.set(q.x, q.y + (q.dk && q.dk.hang >= 0 ? 1.7 : 1.98), q.z + 0.1);
    }
    ringI.instanceMatrix.needsUpdate = arrI.instanceMatrix.needsUpdate = true;

    // Pelotas
    for (const o of balls) {
      const b = o.b, on = b.on && b.st > 0;
      o.m.visible = on; if (!on) setM(shI, NP + o.i, 0, -9, 0, 0, 0, 0); o.bar.visible = o.arrow.visible = false; for (const s of o.num) s.visible = false;
      o.mark.visible = on && (b.st === 1 || b.st === 3 || b.st === 5);
      if (!on) { o.tr.visible = false; continue; }
      let x = b.x, y = b.y, z = b.z;
      if (b.st === 2 || b.st === 6) {
        const q = g.pl[b.own], r = rig[b.own], fx = Math.sin(q.face), fz = Math.cos(q.face);
        if (q.dk) { x = q.x + fx * 0.12; z = q.z + fz * 0.3; y = q.y + 1.86; }
        else if (q.ch >= 0 || q.y > 0.05) { x = q.x + fx * 0.2; z = q.z + fz * 0.2; y = q.y + 1.82; }
        else {   // botándola al lado
          const w = 9.5, k = Math.abs(Math.cos(tAnim * w)), dn = Math.floor(tAnim * w / Math.PI + 0.5);
          x = q.x + fx * 0.4 + fz * 0.5; z = q.z + fz * 0.4 - fx * 0.5; y = P.BR + 0.62 * k;
          if (dn !== o.drWas) { o.drWas = dn; tone(118, 0.06, 'sine', 0.06, 0, -40); }
        }
        // Flecha encima de quien la lleva, barra de tiro y aviso de los últimos segundos
        const top = q.y + 2.62;
        const left = P.HOLD - q.ht;
        if (q.ch >= 0) {
          const gh = greenHalf(hoopD(g, q)), W = 1.78, p1 = (v) => (v - 0.5) * W, zz = (m, h) => { const l = Math.max(0, BC - h), rr = Math.min(1, BC + h); m.scale.set((rr - l) * W, 0.28, 1); m.position.x = p1((l + rr) / 2); };
          o.bar.visible = true; o.bar.position.set(q.x, top + 0.12, q.z + 0.2); o.bar.quaternion.copy(stage.camera.quaternion);
          zz(o.za, gh + BN); zz(o.zv, gh); o.kn.position.x = p1(barAt(q.ch));
        } else if (left <= P.WARN && phase !== 'end' && !q.dk) { const s = o.num[clamp(Math.ceil(left), 1, 3) - 1], f = 1 - (left % 1); s.visible = true; s.position.set(q.x, top + 0.25, q.z + 0.2); const k = 0.95 * (1.25 - f * 0.3); s.scale.set(3.2 * k, k, 1); }
        else { o.arrow.visible = phase !== 'end'; o.arrow.position.set(q.x, top - 0.12 + Math.abs(Math.sin(tAnim * 5)) * 0.2, q.z); o.arrow.rotation.y = tAnim * 3; }
        void r;
      }
      o.m.position.set(x, y, z);
      if (b.st === 1 || b.st === 3 || b.st === 5) { o.m.rotation.x += real * 9; o.m.rotation.z += real * 4; } else o.m.rotation.x = tAnim * 3;
      const sk = clamp(1 - y * 0.09, 0.45, 1);
      setM(shI, NP + o.i, x, 0.045, z, 0.36 * sk, 1, 0.36 * sk);
      o.mark.position.set(x, 0.05, z); o.mark.scale.setScalar(sk * (1 + 0.14 * Math.sin(tAnim * 10)));
      // Estela
      o.hT += real;
      if (o.hT > 0.022) { o.hT = 0; o.hist.pop(); o.hist.unshift([x, y, z]); }
      const fast = b.st === 3 || b.st === 5 || b.st === 6 || (b.st === 1 && Math.hypot(b.vx, b.vy, b.vz) > 5) || (b.gold && b.st !== 2);
      o.tr.visible = fast;
      if (fast) { o.hist.forEach((h, i) => { const k = 0.85 * (1 - (i + 1) / (TRN + 1)); setM(o.tr, i, h[0], h[1], h[2], k, k, k); }); o.tr.instanceMatrix.needsUpdate = true; }
      if (b.gold && Math.random() < real * 9) burst(x, y, z, 1, ['#ffe98a', '#ffffff'], 0.7, 1, 0.08, 1, 0.5);
    }

    shI.instanceMatrix.needsUpdate = true;

    // Partículas, ondas y letreros
    for (let i = 0; i < NB; i++) {
      const b = BT[i];
      if (b.t <= 0) continue;
      b.t -= real; b.vy -= b.gr * real; b.x += b.vx * real; b.y = Math.max(0.04, b.y + b.vy * real); b.z += b.vz * real;
      const s = b.t > 0 ? b.s * Math.min(1, b.t / b.T * 1.8) : 0; setM(bits, i, b.x, b.y, b.z, s, s, s, b.t * 7, b.t * 5, 0);
    }
    bits.visible = BT.some((b) => b.t > 0); bits.instanceMatrix.needsUpdate = true;
    for (const w of waves) if (w.t > 0) { w.t -= real; const k = 1 - Math.max(0, w.t) / w.T; w.m.scale.setScalar(0.4 + w.r * (1 - (1 - k) * (1 - k))); w.m.material.opacity = 0.9 * (1 - k); if (w.t <= 0) w.m.visible = false; }
    for (const f of floats.values()) {
      f.t -= real; f.s.visible = f.t > 0;
      if (f.t <= 0) continue;
      const k = 1.25 - f.t, z = f.k * (k < 0.16 ? 0.5 + k / 0.16 * 0.75 : k < 0.26 ? 1.25 - (k - 0.16) * 2.5 : 1);
      f.s.position.set(f.x, f.y + k * 0.7, f.z + 0.3); f.s.scale.set(3.2 * z, z, 1); f.s.material.opacity = Math.min(1, f.t * 3);
    }
    if (boardHold > 0) { boardHold -= real; if (boardHold <= 0) drawBoard(); }

    // Cámara: entra desde abajo y luego acompaña un poco a la pelota
    camIn = phase === 'intro' ? 0 : Math.min(1, camIn + real / 1.1);
    sky.visible = camIn < 1 || camK > 1.3;   // con la cámara de juego y la tablet tumbada no se ve
    const e = camIn * camIn * (3 - 2 * camIn), b0 = g.balls[0];
    cx += ((b0.on && b0.st ? b0.x : 0) * 0.07 - cx) * Math.min(1, real * 2);
    zoom = Math.max(0, zoom - real * 1.1); shake = Math.max(0, shake - real * 1.5);
    const zk = Math.sin(Math.min(1, zoom) * Math.PI) * 0.05;
    camPos.copy(CP); camPos.x += cx * 1.6; camPos.sub(CL).multiplyScalar(camK * (1 - zk)).add(CL); camLook.copy(CL); camLook.x += cx;
    if (e < 1) { const t = Math.min(1, tAnim / 2.6); V1.copy(IP); V1.x += t * 3.4; V1.y += t * 0.5; camPos.lerpVectors(V2.copy(V1), camPos, e); camLook.lerpVectors(IL, camLook, e); }
    if (shake > 0) { camPos.x += Math.sin(tAnim * 71) * shake * 0.22; camPos.y += Math.sin(tAnim * 83) * shake * 0.22; }
    stage.camera.position.copy(camPos); stage.camera.lookAt(camLook);
    stepFx(stage, dtS);
  };
  let endTop = new Set();

  // ---------- Partida ----------
  drawHud();
  stage.help('Quita la pelota, acércate al aro y ¡machaca!');
  stage.big('Mates Salvajes', 'pop'); stage.sub(fever ? 'Fiebre del oro: ¡dos pelotas doradas y todo vale el doble!' : 'Una canasta para todos: ¡roba, tira y machaca!');
  sendLive(true);
  const liveT = setInterval(() => sendLive(), 100);
  await wait(2700);
  stage.sub(''); stage.big('');
  if (info.mg.prac) {
    phase = 'prac'; g.prac = true;
    spawn(g, 0); if (fever) spawn(g, 1); sendLive(true);
    await practice(stage, info, () => sendLive(), 15);
    g.prac = false; g.ev.length = 0;
    place(g);
    for (const q of g.pl) q.pts = 0;
  }
  phase = 'count'; sendLive(true); drawHud();
  for (const n of ['3', '2', '1']) { if (!stage.alive) break; stage.big(n, 'pop'); sfx.tick(); await wait(750); }
  stage.big('¡YA!', 'pop go'); sfx.go(); vibrate(80);
  phase = 'run'; g.run = true; spawn(g, 0);
  drawHud(); sendLive(true);
  bigT = setTimeout(() => { if (stage.alive && phase === 'run') stage.big(''); }, 900);
  let lastSec = -1;
  while (stage.alive && !g.over) {
    await wait(80);
    const left = Math.ceil(P.T - g.t);
    if (left !== lastSec) { lastSec = left; drawHud(); if (left <= 5 && left > 0) { sfx.tick(); clearTimeout(bigT); stage.sub(''); stage.big(String(left), 'pop'); } }
  }
  // Un tiro o un mate que ya estaba en el aire al sonar la bocina todavía vale
  stage.big('¡Tiempo!', 'pop');
  for (let i = 0; i < 25 && stage.alive && inFlight(g); i++) await wait(80);
  await wait(250);
  clearInterval(liveT); clearTimeout(bigT);
  g.run = false;
  const V = vals(), top = Math.max(...V), win = teams.filter((_, i) => V[i] === top);
  endTop = new Set(top > 0 ? win.flatMap((t) => t.ids) : []);
  phase = 'end';
  for (const r of rig) (info.stats[r.p.id] ||= {}).mt = r.q.dunks;
  const w0 = win[0].nm, endTxt = win.length > 1 ? '¡Empate!' : /^equipo/i.test(w0) ? `¡Gana el ${w0[0].toLowerCase()}${w0.slice(1)}!` : /^(los|las) /i.test(w0) ? `¡Ganan ${w0[0].toLowerCase()}${w0.slice(1)}!` : `¡Gana ${w0}!`;
  stage.help('');
  stage.big(endTxt, 'pop');
  { const mx = [...rig].sort((a, b) => b.q.dunks - a.q.dunks)[0]; stage.sub(mx.q.dunks ? `Rey del mate: ${mx.p.nm}, con ${mx.q.dunks}` : ''); }
  for (const id of endTop) { const q = byPid.get(id).q; confetti(stage, new THREE.Vector3(q.x, q.y + 1.6, q.z), 26, 0.8); }
  sfx.kcheer?.(); sfx.good(); cheer = 1;
  drawHud();
  live({ ph: 'end', left: 0, h: {}, stn: [], pt: V, fx: fxL }, true);
  const ch = setInterval(() => { cheer = 1; }, 400);
  await wait(2700);
  clearInterval(ch);
  simOn = false;
  const rank = rankBy(V);
  rank.pos = [];
  rank.forEach((ti, k) => rank.pos.push(k && Math.abs(V[ti] - V[rank[k - 1]]) < 0.001 ? rank.pos[k - 1] : k + 1));
  if (MGDBG.dbg) MGDBG.dbg.mates.end = { V, rank: rank.slice(), pos: rank.pos.slice(), pts: g.pl.map((p) => [p.id, p.pts, p.dunks, p.threes, p.steals, p.blocks]) };
  for (const r of rig) r.a.visible = r.tag.visible = false;
  shI.visible = ringI.visible = arrI.visible = false;
  for (const f of floats.values()) f.s.visible = false;
  for (const o of balls) o.bar.visible = false;
  stage.frame = (dtS) => stepFx(stage, dtS);
  await podium(stage, info, rank, new Map(pl.map((p) => [p.id, buildAnimal(p)])));
  return rank;
}

// ---------- Mando del móvil: joystick y un botón que cambia (ROBA / TIRA / MATE). La barra de tiro se mueve y se juzga aquí ----------
export function ctrl(c) {
  const { el, g, mg, mine, lv, send } = c;
  css();
  const duo = (mg.tm || []).some((t) => t.length > 1 && t.includes(mine.id));   // por parejas hay un botón más: PASA
  if (c.first) {
    el.innerHTML = `<div class="mtst" id="mtst">¡Mira la pantalla!</div>
      <div class="mtbar" id="mtbar"><i class="z"></i><i class="v"></i><i class="k"></i><span id="mttx"></span></div>
      <div class="swaprow mtrow"><div id="mtjoy"></div>
      <div class="mtbs">${duo ? '<button class="rnd mtps off" id="mtps" aria-label="Pasar a tu compañero"><b>PASA</b></button>' : ''}<button class="rnd mtj" id="mtbtn" aria-label="Botón de acción"><b id="mtlb">ROBA</b><small id="mtsm"></small></button></div></div>`;
    const $ = (s) => el.querySelector(s);
    Object.assign(g, { x: 0, y: 0, j: 0, u: 0, q: -2, s: 0, sent: 0, tm: 0, sx: 0, sy: 0, t0: 0, chg: false, raf: 0, have: null, gone: 0, res: '', resT: 0, fxN: null, note: '', noteT: 0, noteC: '', d: 4, $ });
    const out = (fast) => {
      g.sent = performance.now(); g.sx = g.x; g.sy = g.y;
      send({ g: mg.n, k: 'mt', x: Math.round(g.x * 100) / 100, y: Math.round(g.y * 100) / 100, j: g.j, u: g.u, q: g.q, s: g.s }, fast);
    };
    // Los cambios bruscos de dirección, pulsar y soltar salen al momento; el resto, agrupado
    const push = (now) => {
      clearTimeout(g.tm);
      const w = 40 - (performance.now() - g.sent);
      if (now) out(true); else if (w <= 0) out(false); else g.tm = setTimeout(() => out(false), w);
    };
    dpad($('#mtjoy'), (x, y) => { const sharp = (x === 0 && y === 0) || (g.sx === 0 && g.sy === 0) || Math.hypot(x - g.sx, y - g.sy) > 0.6; g.x = x; g.y = y; push(sharp); }, 'Toca donde quieras y arrastra');
    const zones = () => { const h = greenHalf(g.d), set = (e, a) => { const l = Math.max(0, BC - a), r = Math.min(1, BC + a); e.style.left = `${l * 100}%`; e.style.width = `${(r - l) * 100}%`; }; set($('#mtbar .z'), h + BN); set($('#mtbar .v'), h); };
    g.zones = zones; zones();
    const knob = $('#mtbar .k'), bar = $('#mtbar');
    const draw = () => {
      if (!g.chg) { g.raf = 0; return; }
      g.raf = requestAnimationFrame(draw);
      knob.style.transform = `translateX(${(barAt((performance.now() - g.t0) / 1000) * 100).toFixed(2)}%)`;
    };
    g.stopBar = () => { g.chg = false; cancelAnimationFrame(g.raf); g.raf = 0; };
    const startBar = () => { if (!g.held || !g.have || g.chg) return; g.chg = true; zones(); bar.className = 'mtbar on'; draw(); g.paint?.(); };
    holdBtn($('#mtbtn'), () => {
      g.j++; g.held = true; g.t0 = performance.now(); g.q = -2;
      push(true); vibrate(12);
      if (!g.have) { hiss(0.12, 0.07, 'bandpass', 700, 0, 2200, 0.8); return; }
      if (g.have[1] === 1) setTimeout(startBar, 320); else startBar();   // si es un mate, la barra no hace falta
    }, () => {
      const ms = performance.now() - g.t0;
      g.held = false; g.u++;
      if (!g.have) g.q = -2;
      else if (ms < TAP) g.q = -1;
      else if (!g.chg) g.q = -2;
      else {
        const r = g.q = judge(barAt(ms / 1000), greenHalf(g.d));
        knob.style.transform = `translateX(${(barAt(ms / 1000) * 100).toFixed(2)}%)`;
        bar.className = `mtbar on ${['no', 'casi', 'ok'][r]}`;
        g.note = ['Fuera…', '¡Casi! A ver si entra', '¡Perfecto!'][r]; g.noteC = ['bad', 'hot', 'good'][r]; g.noteT = performance.now() + 1300;
        g.gone = performance.now() + 450; g.have = null;
        vibrate(r === 2 ? [30, 40, 70] : 25); (r === 2 ? sfx.kready : sfx.swish)?.();
        clearTimeout(g.barT); g.barT = setTimeout(() => { if (!g.chg) bar.className = 'mtbar'; }, 700);
      }
      g.stopBar();
      if (g.q < 0) bar.className = 'mtbar';
      push(true); g.paint?.();
    });
    if (duo) holdBtn($('#mtps'), () => { if (!g.have) { sfx.tick(); return; } g.s++; g.held = false; g.stopBar(); bar.className = 'mtbar'; push(true); vibrate(18); sfx.swish(); });
    c.onLeave(() => { clearTimeout(g.tm); clearTimeout(g.barT); g.stopBar(); });
    out(false);
  }
  const L = lv;
  if (!L) return;
  const $ = g.$, now = performance.now(), mates = (mg.tm || []).find((t) => t.includes(mine.id)) || [mine.id], ti = (mg.tm || []).findIndex((t) => t.includes(mine.id));
  const H = L.h && typeof L.h === 'object' ? L.h : {};
  const h = Array.isArray(H[mine.id]) ? H[mine.id] : null, had = g.have;
  g.have = now < g.gone ? null : h;
  if (h) { g.d = (Number(h[0]) || 0) / 10; if (!g.chg || !g.dT || now - g.dT > 250) { g.dT = now; g.zones(); } }
  if (g.chg && (!g.have || h[1] === 2)) { g.stopBar(); $('#mtbar').className = 'mtbar'; }   // se la han quitado, se le ha caído o está machacando
  if (g.have && !had && L.ph !== 'end') vibrate(35);
  const stunned = Array.isArray(L.stn) && L.stn.includes(mine.id);
  // Avisos personales
  const fx = Array.isArray(L.fx) ? L.fx : [];
  if (g.fxN === null) g.fxN = fx.reduce((m, f) => Math.max(m, f[0]), 0);
  for (const f of fx) {
    if (f[0] <= g.fxN) continue;
    g.fxN = f[0];
    if (f[1] !== mine.id) continue;
    const [t, k, v] = { r: ['¡Te la han robado!', 'bad', [90, 40, 90]], R: ['¡Es tuya!', 'good', [40, 30, 40]], B: ['¡Menudo tapón!', 'good', [60, 30, 60]], l: ['¡Se te ha caído!', 'bad', [120]], p: [`¡Canasta! +${f[3]}`, 'good', [50, 40, 50, 40, 120]] }[f[2]] || [''];
    if (!t) continue;
    g.note = t; g.noteC = k; g.noteT = now + 1500; vibrate(v);
    if (f[2] === 'p') sfx.good();
  }
  g.paint = () => {
    const t = performance.now(), hv = g.have, rival = Object.keys(H).some((id) => !mates.includes(id)), friend = Object.keys(H).some((id) => id !== mine.id && mates.includes(id));
    let txt = '', k = '';
    if (L.ph === 'end') txt = 'Mira el podio en la pantalla';
    else if (L.ph === 'intro' || L.ph === 'count') txt = '¡Preparados!';
    else if (g.chg) { txt = '¡Suelta en lo verde!'; k = 'hot'; }
    else if (hv && hv[2]) { txt = `¡Suéltala ya! ${hv[2]}`; k = 'bad'; }
    else if (g.noteT > t) { txt = g.note; k = g.noteC; }
    else if (stunned) { txt = '¡Aturdido!'; k = 'bad'; }
    else if (hv && hv[1] === 1) { txt = '¡Pulsa y machaca!'; k = 'hot'; }
    else if (hv) { txt = hv[0] > P.ARC * 10 ? 'Desde aquí es triple' : 'Acércate o tira'; k = 'hot'; }
    else if (friend && !rival) txt = 'La lleva tu equipo';
    else if (rival) txt = '¡Quítasela!';
    else txt = L.ph === 'prac' ? 'Ve a por la pelota' : '¡A por la pelota!';
    const st = $('#mtst'); if (st.textContent !== txt) st.textContent = txt; st.className = `mtst ${k}`;
    const btn = $('#mtbtn'), lab = g.chg ? 'SUELTA' : hv ? (hv[1] === 1 ? '¡MATE!' : 'TIRA') : 'ROBA', sm = g.chg ? '' : hv ? (hv[1] === 1 ? '' : 'mantén y suelta') : 'y salta';
    if ($('#mtlb').textContent !== lab) $('#mtlb').textContent = lab;
    if ($('#mtsm').textContent !== sm) $('#mtsm').textContent = sm;
    $('#mtps')?.classList.toggle('off', !hv);
    btn.classList.toggle('ball', !!hv); btn.classList.toggle('dunk', !!hv && hv[1] === 1 && !g.chg);
    const pt = Array.isArray(L.pt) ? L.pt : [], me = Number(pt[ti]) || 0, pos = 1 + pt.filter((v) => v > me).length;
    const s = L.ph === 'run' || L.ph === 'end' ? `${fmtV(mates.length > 1 && (mg.tm || []).every((t2) => t2.length === mates.length) ? Math.round(me * mates.length) : me)} puntos${pt.some((v) => v > 0) ? ` · ${pos}.º` : ''}` : L.ph === 'prac' ? 'Aquí sale la barra de tiro' : '';
    if ($('#mttx').textContent !== s) $('#mttx').textContent = s;
  };
  g.paint();
  if (L.ph === 'run' && g.lastPh && g.lastPh !== 'run') vibrate(80);
  g.lastPh = L.ph;
}

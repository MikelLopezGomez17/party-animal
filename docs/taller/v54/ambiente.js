// El ambiente del tablero: farolas del camino, hierba y flores que mueve el viento, luciérnagas, rayos de sol entre los árboles, la luz del
// faro, las gotas de las cascadas y, de vez en cuando, una tormenta. Se mueve todo en la tarjeta gráfica y va por niveles (calidad.js).
import * as THREE from './vendor/three.module.min.js';
import { CAL } from './calidad.js';
import { LZ, planta, RAMPA, valorRuido, suave, ahora, vuelta, sol } from './luz.js';
import { suelda } from './ligero.js';
import { mataGeo, reparte } from './plantas.js';
import { TILES, LAKES, RIVERS, VOL, viewAz, lakeE, riverD, ground, pathD, islandD, volcanoBase } from './board.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z), C = (h) => new THREE.Color(h), TAU = Math.PI * 2, mix = (a, b, k) => a + (b - a) * k;
const azar = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647, sinTinta = (m) => { m.userData.outlineParameters = { visible: false }; return m; };
// Luz que se suma a lo que hay detrás, sin tocar la máscara de brillo del acabado
const SUMA = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
const PRUEBA = /[?&]tormenta/.test(location.search);

// ---------- Farolas ----------
// Un poste curvado con un farolillo colgando, cada cuatro casillas y nunca donde estorben al dado, al agua o a otra casilla
export function ponFaroles({ grp, mesh, toon, G, limb, playHit }) {
  const L = TILES.filter((t) => t.tide === undefined && t.sub === undefined && !t.pier && t.y > 0.2), out = [], caja = new THREE.Box3();
  L.forEach((t, i) => {
    if (i % 4 !== 1) return; const u = TILES[t.nx[0]], l = Math.hypot(u.x - t.x, u.z - t.z) || 1;
    for (const [s, d] of [[1, 2.75], [-1, 2.75], [1, 3.2], [-1, 3.2]]) {
      const x = t.x - (u.z - t.z) / l * d * s, z = t.z + (u.x - t.x) / l * d * s, y = ground(x, z);
      if (y < 0.4 || riverD(x, z) < 2.4 || LAKES.some((k) => lakeE(k, x, z) < 1.3) || L.some((q) => Math.hypot(q.x - x, q.z - z) < 2) || out.some((q) => Math.hypot(q.x - x, q.z - z) < 6)) continue;
      caja.min.set(x - 0.3, y, z - 0.3); caja.max.set(x + 0.3, y + 2.9, z + 0.3); if (playHit(caja)) continue;
      const ry = Math.atan2(z - t.z, t.x - x), g = grp(x, z, ry, 1), v = volcanoBase(x, z) > 1.4, m = toon(v ? '#4a3d4c' : t.b === 0 ? '#c08a4c' : '#7a4c2a');
      g.userData.farol = out.length; g.add(limb(V3(0, -0.1, 0), V3(-0.06, 1.35, 0), 0.105, m)); g.add(limb(V3(-0.06, 1.3, 0), V3(0.05, 2.35, 0), 0.085, m)); g.add(limb(V3(0.03, 2.3, 0), V3(0.56, 2.62, 0), 0.06, m)); g.add(mesh(G.cyl6, m, [0, 0.06, 0], [0.19, 0.2, 0.19]));
      g.add(mesh(G.cyl6, toon('#2a2440'), [0.54, 2.5, 0], [0.018, 0.24, 0.018])); g.add(mesh(G.cone7, toon(v ? '#c9592b' : '#e0962f'), [0.54, 2.33, 0], [0.27, 0.2, 0.27])); g.add(mesh(G.cyl6, toon('#6a4424'), [0.54, 1.86, 0], [0.15, 0.06, 0.15]));
      out.push({ x: x + Math.cos(ry) * 0.54, y: y + 2.07, z: z - Math.sin(ry) * 0.54, g }); break;
    }
  });
  return out;
}

// ---------- Formas pequeñas ----------
// Una antorcha: palo de caña con un cuenco arriba, en una sola pieza con los colores en los vértices
function antorchaGeo() {
  const pz = [[new THREE.CylinderGeometry(0.05, 0.065, 1.3, 6).translate(0, 0.62, 0), '#7a4c2a'], [new THREE.CylinderGeometry(0.15, 0.075, 0.24, 7).translate(0, 1.3, 0), '#4a3040'], [new THREE.CylinderGeometry(0.165, 0.165, 0.06, 7).translate(0, 1.42, 0), '#e0962f'], [new THREE.CylinderGeometry(0.085, 0.085, 0.07, 6).translate(0, 0.95, 0), '#e8d3a0']], p = [], n = [], k = [], I = [];
  for (const [g, h] of pz) { const o = p.length / 3, q = C(h); p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) k.push(q.r, q.g, q.b); for (const i of g.index.array) I.push(i + o); g.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(k, 3)); g.setIndex(I); return g;
}
// Una flor: tallo, cinco pétalos y el centro. aP dice de qué parte es cada punto (0 tallo, 1 pétalo, 2 centro)
function florGeo() {
  const p = [], h = [], a = [], I = [], t = (x, k) => { const o = p.length / 3; for (const v of x) { p.push(...v); h.push(Math.max(0, v[1] / 0.42)); a.push(k); } return o; }, Y = 0.4;
  t([[-0.026, -0.05, 0.012], [0.026, -0.05, -0.012], [0, Y, 0]], 0); I.push(0, 1, 2);
  for (let i = 0; i < 5; i++) { const b = i / 5 * TAU, P = (r, d, y) => [Math.cos(b + d) * r, Y + y, Math.sin(b + d) * r], o = t([P(0.03, 0, 0.01), P(0.15, 0.42, 0.045), P(0.225, 0, 0.03), P(0.15, -0.42, 0.045)], 1); I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  const o = t([[0, Y + 0.09, 0], ...[0, 1, 2, 3, 4].map((i) => [Math.cos(i / 5 * TAU) * 0.065, Y + 0.05, Math.sin(i / 5 * TAU) * 0.065])], 2); for (let i = 0; i < 5; i++) I.push(o, o + 1 + (i + 1) % 5, o + 1 + i);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('h', new THREE.Float32BufferAttribute(h, 1)); g.setAttribute('aP', new THREE.Float32BufferAttribute(a, 1)); g.setIndex(I); return g;
}
// Verde (o flor) que se dibuja de golpe muchas veces: se inclina con el viento y toma la luz del suelo que pisa (luz.js, planta)
function verde(flor) {
  return sinTinta(planta(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), { clave: flor ? 'flor' : 'mata', mapa: true, vd: 'attribute float h;' + (flor ? ' attribute float aP;' : '') + '\n', v: (s) => {
    s = s.replace('#include <begin_vertex>', '#include <begin_vertex>\n { float w = sin(uT * 1.7 + instanceMatrix[3].x * 0.55 + instanceMatrix[3].z * 0.35) + 0.35 * sin(uT * 4.1 + instanceMatrix[3].x * 1.7); transformed.xz += vec2(0.12, 0.05) * (w * h * h * uVi); }');
    return flor ? s.replace('#include <color_vertex>', '#include <color_vertex>\n vColor = aP < 0.5 ? vec3(0.13, 0.42, 0.12) : aP < 1.5 ? vColor : vec3(1.0, 0.62, 0.08);') : s.replace('vLu = l_;', 'vLu = l_ * mix(0.80, 1.28, h);'); } }));
}

// ---------- Sombra de contacto y charcos de luz ----------
// Una imagen de toda la isla vista desde arriba. Rojo: lo que oscurece el pie de cada cosa; verde: lo que alumbra cada farola
function mapa(out, luces) {
  const W = 1024, H = 768, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'), k = W / 160; x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
  const mancha = (c, a, b, r, f) => { const u = (a + 80) / 160 * W, v = (b + 60) / 120 * H, g = x.createRadialGradient(u, v, 0, u, v, r * k); g.addColorStop(0, `rgba(${c},${f})`); g.addColorStop(0.45, `rgba(${c},${f * 0.62})`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(u - r * k, v - r * k, r * k * 2, r * k * 2); };
  const som = (b) => { const cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2, r = Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / 2; if (r > 9) return; mancha('255,0,0', cx, cz, r * 1.25 + 0.4, 0.4); if (r > 0.7) mancha('255,0,0', cx, cz, Math.min(r, 1.3) + 0.35, 0.5); };
  for (const p of new Set([...out.props, ...out.veg])) if (p.box) som(p.box);
  for (const t of TILES) if (t.tide === undefined) mancha('255,0,0', t.x, t.z, 2.35, 0.55);
  x.globalCompositeOperation = 'lighter'; for (const f of luces) { const r = f.r || 6.2; mancha('0,255,0', f.x, f.z, r, 0.42); mancha('0,255,0', f.x, f.z, r * 0.42, 0.34); }
  const t = new THREE.CanvasTexture(cv); t.flipY = false; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t;
}

// ---------- La tormenta: colores que se mezclan con los de la hora ----------
const NEN = C('#56668f');   // la niebla de noche
const RO = { sol: C('#ff8a4e'), cie: C('#d8707c'), tie: C('#7c3f44'), top: C('#ffebdd'), bot: C('#d0949c'), rim: C('#ffab68'), nieb: C('#b8332c'), cen: C('#8e0d1c'), hor: C('#ff4a1c'), deep: C('#4a1c4a'), mid: C('#8f3f58'), shal: C('#f58f74') };   // la recta final
const TO = { sol: C('#8fa2c8'), cie: C('#8fa1c9'), tie: C('#56636a'), top: C('#e8edf8'), bot: C('#a0abd2'), rim: C('#b9c8e8'), nieb: C('#8b9cb8'), cen: C('#4c5d84'), hor: C('#9aa9c2'), deep: C('#1a5284'), mid: C('#33809e'), shal: C('#8dc0c4') };

export function buildAmbiente({ scene, out, faroles }) {
  const R = azar(4711), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = V3(0, 0, 0), S = V3(1, 1, 1), c = C('#fff'), pon = (im, i, x, y, z, ry, s, sy = s, rx = 0) => im.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, 0)), S.set(s, sy, s)));
  const luces = [...faroles, ...(out.fuegos || []).map((f) => ({ ...f, r: 7.5 }))], obst = [...out.props, ...out.veg].filter((p) => p.box).map((p) => { const b = p.box; return [(b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2, Math.min(0.9, Math.max(b.max.x - b.min.x, b.max.z - b.min.z) * 0.3)]; });
  const junto = new Map(), cel = (a, b) => Math.floor(a / 3) * 1000 + Math.floor(b / 3); for (const o of [...obst, ...TILES.filter((t) => t.tide === undefined).map((t) => [t.x, t.z, 1.72])]) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const k = cel(o[0] + a * 3, o[1] + b * 3); if (!junto.has(k)) junto.set(k, []); junto.get(k).push(o); }
  const libre = (x, z, m = 0) => !(junto.get(cel(x, z)) || []).some((o) => Math.hypot(o[0] - x, o[1] - z) < o[2] + m);
  LZ.uM.value = mapa(out, luces);

  // ---- hierba: matas repartidas sin amontonarse, por zonas para no dibujar lo que no se ve
  const G1 = CAL.agua > 1 ? mataGeo() : mataGeo(4, 0.075, 0.4), G2 = florGeo(), mv = verde(false), mf = verde(true), zonas = [], ZX = 4, ZZ = 3;
  {
    const l = reparte(-73, -53, 73, 53, 9500, (x, z) => { const k = out.colorEn(x, z); if (!k || k[3] < 0.12 || !libre(x, z) || ground(x, z) < 0.35) return 0; return 0.36 + (1 - valorRuido(x, z)) * 0.95; }, R), G = Array.from({ length: ZX * ZZ }, () => []);
    for (const [x, z] of l) G[Math.min(ZZ - 1, Math.floor((z + 53) / 106 * ZZ)) * ZX + Math.min(ZX - 1, Math.floor((x + 73) / 146 * ZX))].push([x, z]);
    G.forEach((g, n) => {
      if (!g.length) return; const im = new THREE.InstancedMesh(G1, mv, g.length);
      g.forEach(([x, z], i) => { const k = out.colorEn(x, z), s = 0.75 + valorRuido(x, z) * 0.75 + R() * 0.25, v = 0.92 + R() * 0.2; pon(im, i, x, ground(x, z), z, R() * TAU, s, s * (0.8 + R() * 0.5)); im.setColorAt(i, c.setRGB(k[0] * v * 1.02, k[1] * v, k[2] * v * 0.8)); });
      im.matrixAutoUpdate = false; im.computeBoundingSphere(); im.userData.n = g.length; im.userData.c = V3((n % ZX + 0.5) / ZX * 146 - 73, 2, (Math.floor(n / ZX) + 0.5) / ZZ * 106 - 53); scene.add(im); zonas.push(im);
    });
  }
  // ---- flores (las reparten rincones.js y el reparto de plantas de island.js) y piedrecitas al borde del camino
  let flores = []; { const l = (out.flores || []).filter(([x, z]) => { const k = out.colorEn(x, z); return k && k[3] > 0.09 && libre(x, z, 0.1) && pathD(x, z)[0] > 1.9; }); const Z = Array.from({ length: 6 }, () => []); l.sort(() => R() - 0.5).forEach((q) => Z[(q[1] > 0 ? 3 : 0) + (q[0] < -24 ? 0 : q[0] < 24 ? 1 : 2)].push(q));   // por zonas, para no dibujar las que no se ven
    flores = Z.filter((z) => z.length).map((z) => { const im = new THREE.InstancedMesh(G2, mf, z.length); z.forEach(([x, z, k, e = 1], i) => { pon(im, i, x, ground(x, z), z, R() * TAU, (0.95 + R() * 0.55) * e, (0.8 + R() * 0.6) * e); im.setColorAt(i, c.set(k).multiplyScalar(0.92 + R() * 0.16)); }); im.userData.n = z.length; im.matrixAutoUpdate = false; im.computeBoundingSphere(); scene.add(im); return im; }); }
  let cantos = null; {
    const l = []; for (let i = 0; i < 6000 && l.length < 420; i++) { const x = (R() - 0.5) * 140, z = (R() - 0.5) * 100, d = pathD(x, z)[0]; if (d < 1.95 || d > 2.75 || ground(x, z) < 0.35 || riverD(x, z) < 2 || !libre(x, z, 0.1)) continue; l.push([x, z]); }
    cantos = new THREE.InstancedMesh(suelda(new THREE.OctahedronGeometry(1.15, 0)), sinTinta(new THREE.MeshToonMaterial({ gradientMap: RAMPA() })), l.length);
    l.forEach(([x, z], i) => { const s = 0.07 + R() * R() * 0.17, v = volcanoBase(x, z) > 1.4; pon(cantos, i, x, ground(x, z) + s * 0.2, z, R() * 6, s, s * 0.75, R()); cantos.setColorAt(i, c.set(v ? '#6d5c66' : ['#c9c2b2', '#b3aa9c', '#d8cdb4'][i % 3])); }); cantos.userData.n = l.length; cantos.frustumCulled = false; scene.add(cantos);
  }

  // ---- bombillas, halos y luciérnagas
  const uLu = { value: 0 }, bomb = sinTinta(new THREE.MeshBasicMaterial({ color: '#ffffff' })); bomb.onBeforeCompile = (h) => { h.uniforms.uMasc = LZ.uMasc; h.uniforms.uLu = uLu; h.fragmentShader = 'uniform float uMasc; uniform float uLu;\n' + h.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.a = mix(1.0, 1.0 - uLu, uMasc);'); };
  const bola = new THREE.InstancedMesh(new THREE.SphereGeometry(0.19, 9, 7), bomb, Math.max(1, faroles.length)); bola.frustumCulled = false; faroles.forEach((f, i) => pon(bola, i, f.x, f.y, f.z, 0, 1, 1.12)); if (out.tinte) faroles.forEach((f, i) => bola.setColorAt(i, c.setRGB(...out.tinte[i % out.tinte.length].map((v) => Math.min(1, v * 0.7 + 0.42))))); scene.add(bola);
  const verdes = []; for (let i = 0; i < 9000 && verdes.length < 260; i++) { const x = (R() - 0.5) * 136, z = (R() - 0.5) * 98, k = out.colorEn(x, z); if (k && k[3] > 0.12 && volcanoBase(x, z) < 1 && (x > 12 || R() < 0.5)) verdes.push([x, ground(x, z) + 0.5 + R() * 2.4, z]); }
  const LU = { p: [], s: [], c: [], f: [] }; luces.forEach((f, i) => { LU.p.push(f.x, f.y, f.z); LU.s.push(f.r ? 6 : 4.2); LU.c.push(...(f.c || (!f.r && out.tinte ? out.tinte[i % out.tinte.length] : [1, 0.62, 0.24]))); LU.f.push(-1); }); for (const v of verdes) { LU.p.push(...v); LU.s.push(0.75); LU.c.push(0.78, 1, 0.34); LU.f.push(0.01 + R() * 0.98); }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(LU.p, 3)); lg.setAttribute('aS', new THREE.Float32BufferAttribute(LU.s, 1)); lg.setAttribute('aC', new THREE.Float32BufferAttribute(LU.c, 3)); lg.setAttribute('aF', new THREE.Float32BufferAttribute(LU.f, 1));
  const uP = { value: 400 }, um = { uT: LZ.uT, uP, uFa: { value: 0 }, uLc: { value: 0 } }, luz = new THREE.Points(lg, sinTinta(new THREE.ShaderMaterial({ ...SUMA, uniforms: um,
    vertexShader: `attribute float aS; attribute vec3 aC; attribute float aF; uniform float uT; uniform float uP; uniform float uFa; uniform float uLc; varying vec4 vC;
void main() { vec3 p = position; float k = uFa; if (aF >= 0.0) { p += vec3(sin(uT * 0.6 + aF * 31.0), 0.5 * sin(uT * 0.9 + aF * 57.0), cos(uT * 0.5 + aF * 43.0)) * 0.9; k = uLc * pow(0.5 + 0.5 * sin(uT * (1.0 + fract(aF * 7.0)) + aF * 40.0), 3.0); }
  vec4 m = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * m; gl_PointSize = clamp(uP * aS / -m.z, 0.0, 420.0); vC = vec4(aC * (aF < 0.0 ? 1.0 : 1.6), k); }`,
    fragmentShader: `varying vec4 vC; void main() { float d = 1.0 - min(1.0, length(gl_PointCoord - 0.5) * 2.0); gl_FragColor = vec4(vC.rgb * vC.a * (d * d * 0.42 + smoothstep(0.72, 1.0, d) * 0.5), 0.0); }` }))); luz.frustumCulled = false; luz.renderOrder = 6; scene.add(luz);
  // Si la cámara pasa por donde está una farola, se esconde entera, con su bombilla y su halo
  const apaga = (i, off) => { const f = faroles[i]; pon(bola, i, f.x, f.y, f.z, 0, off ? 0 : 1, off ? 0 : 1.12); bola.instanceMatrix.needsUpdate = true; lg.attributes.aS.setX(i, off ? 0 : 4.2); lg.attributes.aS.needsUpdate = true; };

  // ---- rayos de sol entre los árboles y las dos luces que giran en el faro
  const RY = { p: [], i: [], m: [], x: [] }, uR = { value: new THREE.Vector2(0, 0) }, rayo = (x, y, z, w, l, m) => { const o = RY.m.length; for (const [a, b] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { RY.p.push(x, y, z); RY.i.push(a, b, w, l); RY.m.push(m); } RY.x.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  for (const [x, z] of out.claros || []) for (let k = 0; k < 4; k++) rayo(x + (R() - 0.5) * 5, ground(x, z) - 0.4, z + (R() - 0.5) * 4, 0.35 + R() * 0.7, 12 + R() * 5, 0);
  if (out.faro) for (const m of [1, -1]) rayo(...out.faro, 5.2, 46, m);
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(RY.p, 3)); rg.setAttribute('aI', new THREE.Float32BufferAttribute(RY.i, 4)); rg.setAttribute('aM', new THREE.Float32BufferAttribute(RY.m, 1)); rg.setIndex(RY.x);
  const rayos = new THREE.Mesh(rg, sinTinta(new THREE.ShaderMaterial({ ...SUMA, side: THREE.DoubleSide, uniforms: { uT: LZ.uT, uR, uSolD: LZ.uSolD, uSolC: LZ.uSolC },
    vertexShader: `attribute vec4 aI; attribute float aM; uniform float uT; uniform vec3 uSolD; varying vec4 vR;
void main() { float g = uT * 0.55; vec3 ax = normalize(aM == 0.0 ? uSolD : vec3(cos(g) * aM, -0.05, sin(g) * aM)); vec3 s = normalize(cross(ax, cameraPosition - position)); vec3 p = position + ax * aI.y * aI.w + s * aI.x * aI.z * (aM == 0.0 ? 1.0 : mix(0.07, 1.0, aI.y)); vR = vec4(aI.xy, abs(aM), position.x); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform vec2 uR; uniform float uT; uniform vec3 uSolC; varying vec4 vR; void main() { float b = 1.0 - abs(vR.x), k; if (vR.z < 0.5) k = b * b * (3.0 - 2.0 * b) * smoothstep(0.0, 0.3, vR.y) * smoothstep(1.0, 0.45, vR.y) * uR.x * (0.72 + 0.28 * sin(uT * 0.5 + vR.w * 7.0)); else k = b * pow(1.0 - vR.y, 1.4) * uR.y; gl_FragColor = vec4((vR.z < 0.5 ? uSolC : vec3(1.0, 0.93, 0.68)) * k, 0.0); }` }))); rayos.frustumCulled = false; rayos.renderOrder = 5; scene.add(rayos);

  // ---- gotas al pie de las cascadas
  const GO = { p: [], v: [] }; for (const all of RIVERS) { const l = all.filter((p) => islandD(p.x, p.z) < 0.935); l.forEach((p, i) => { const n = l[i + 1]; if (!p.f || !n || n.f) return; for (let k = 0; k < 70; k++) { const a = R() * TAU, r = Math.sqrt(R()) * 1.1; GO.p.push(n.x + Math.cos(a) * r, n.l, n.z + Math.sin(a) * r); GO.v.push(Math.cos(a) * (0.4 + R()), 2 + R() * 2.6, Math.sin(a) * (0.4 + R()), R()); } }); }
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(GO.p, 3)); gg.setAttribute('aV', new THREE.Float32BufferAttribute(GO.v, 4));
  const gotas = new THREE.Points(gg, sinTinta(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: LZ.uT, uP, uHor: LZ.uHor }, vertexShader: 'attribute vec4 aV; uniform float uT; uniform float uP; varying float vA; void main() { float t = fract(uT * 0.9 + aV.w) * 0.95; vec3 p = position + aV.xyz * t; p.y -= 4.4 * t * t; vA = 1.0 - t; vec4 m = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * m; gl_PointSize = uP * (0.10 + 0.16 * aV.w) / -m.z; }', fragmentShader: 'uniform vec3 uHor; varying float vA; void main() { if (length(gl_PointCoord - 0.5) > 0.5) discard; gl_FragColor = vec4(mix(vec3(1.0), uHor, 0.3), vA * 0.9);\n#include <colorspace_fragment>\n }' }))); gotas.frustumCulled = false; scene.add(gotas);

  // ---- lluvia y rayo
  const NL = 900, LL = { s: [], q: [], i: [] }; for (let i = 0; i < NL; i++) { const a = R(), b = R(), d = R(); for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { LL.s.push(a, b, d); LL.q.push(u, v); } LL.i.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); }
  const llg = new THREE.BufferGeometry(); llg.setAttribute('position', new THREE.Float32BufferAttribute(LL.s, 3)); llg.setAttribute('aQ', new THREE.Float32BufferAttribute(LL.q, 2)); llg.setIndex(LL.i);
  const uL = { uT: LZ.uT, uC: { value: V3(0, 0, 0) }, uB: { value: 60 }, uK: { value: 0 }, uHor: LZ.uHor }, lluvia = new THREE.Mesh(llg, sinTinta(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: uL,
    vertexShader: `attribute vec2 aQ; uniform float uT; uniform vec3 uC; uniform float uB; varying float vV; varying float vL; void main() { vec3 b = vec3(uB, uB * 0.7, uB), v = vec3(-0.16, -1.0, 0.05); vec3 p = (fract(position + v * uT * (0.95 + 0.3 * position.x) - uC / b) - 0.5) * b + uC; vec3 s = normalize(cross(v, cameraPosition - p)); p += s * aQ.x * uB * 0.00055 - normalize(v) * aQ.y * uB * 0.026; vV = aQ.y; vL = smoothstep(uB * 0.10, uB * 0.30, length(cameraPosition - p)); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: 'uniform float uK; uniform vec3 uHor; varying float vV; varying float vL; void main() { gl_FragColor = vec4(mix(vec3(0.85, 0.92, 1.0), uHor, 0.35), uK * 0.34 * (1.0 - vV) * vL);\n#include <colorspace_fragment>\n }' }))); lluvia.frustumCulled = false; lluvia.renderOrder = 7; lluvia.visible = false; scene.add(lluvia);
  // ---- lo que cae del cielo en algunas fiestas (fiestas.js): nieve en Navidad y confeti en Carnaval. Tarjetas alrededor de la cámara, como la lluvia
  let cae = null; const NIE = !!out.cae && out.cae.que === 'nieve', uC = { uT: LZ.uT, uC: { value: V3(0, 0, 0) }, uB: { value: 40 }, uK: { value: 0 }, uLu: { value: 1 } }; if (out.cae) {
    const co = out.cae.col, N = co ? 260 : 520, A = { s: [], q: [], c: [], i: [] }; for (let i = 0; i < N; i++) { const s = [R(), R(), R()], k = c.set(co ? co[i % co.length] : '#ffffff').clone().convertLinearToSRGB(); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { A.s.push(...s); A.q.push(u, v); A.c.push(k.r, k.g, k.b); } A.i.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(A.s, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(A.q, 2)); g.setAttribute('aC', new THREE.Float32BufferAttribute(A.c, 3)); g.setIndex(A.i);
    cae = new THREE.Mesh(g, sinTinta(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: uC,
      vertexShader: `attribute vec2 aQ; attribute vec3 aC; uniform float uT; uniform vec3 uC; uniform float uB; varying vec2 vQ; varying vec4 vC; void main() { vec3 b = vec3(uB, uB * 0.7, uB); float f = fract(position.x * 7.0 + position.z * 13.0);
  vec3 p = position + vec3(0.012, -0.045 - 0.022 * f, 0.006) * uT; p = (fract(p - uC / b) - 0.5) * b + uC; p.x += sin(uT * (0.7 + f) + position.y * 40.0) * 0.5; p.z += cos(uT * (0.5 + f * 0.8) + position.x * 40.0) * 0.4; vec3 v = normalize(cameraPosition - p), s = normalize(cross(vec3(0.0, 1.0, 0.0), v)), u = cross(v, s); float l = 1.0;
  ${co ? 'float g = uT * (1.6 + 2.2 * f) + position.x * 50.0, h = uT * 0.9 + position.z * 50.0; vec3 a = normalize(vec3(cos(h), 0.35, sin(h))), e = normalize(cross(a, vec3(0.0, 1.0, 0.0))); e = e * cos(g) + cross(a, e) * sin(g); s = a * 0.0052; u = e * 0.0032; l = 0.72 + 0.28 * abs(dot(normalize(cross(a, e)), v));' : 's *= 0.0021 + 0.0024 * f; u *= 0.0021 + 0.0024 * f;'}
  p += (s * aQ.x + u * aQ.y) * uB; float d = length(cameraPosition - p); vQ = aQ; vC = vec4(aC * l, smoothstep(uB * 0.05, uB * 0.16, d) * (1.0 - smoothstep(uB * 0.42, uB * 0.5, abs(p.y - uC.y) / 0.7))); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `uniform float uK; uniform float uLu; varying vec2 vQ; varying vec4 vC; void main() { float a = ${co ? '1.0' : '1.0 - smoothstep(0.55, 1.0, length(vQ))'}; gl_FragColor = vec4(vC.rgb * uLu, a * vC.a * uK); }` })));
    cae.frustumCulled = false; cae.renderOrder = 7; cae.userData.n = N; scene.add(cae);
  }
  const rm = sinTinta(new THREE.MeshBasicMaterial({ color: '#f2f6ff', side: THREE.DoubleSide, fog: false })); rm.onBeforeCompile = (h) => { h.uniforms.uMasc = LZ.uMasc; h.fragmentShader = 'uniform float uMasc;\n' + h.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.a = 1.0 - uMasc;'); };
  const chispa = new THREE.Mesh(new THREE.BufferGeometry(), rm); chispa.frustumCulled = false; chispa.visible = false; scene.add(chispa);
  // El dibujo del rayo cambia cada vez: se parte por la mitad y se desvía, una y otra vez, y le salen ramas
  const quiebra = (a, b, k) => { let l = [a, b], d = a.distanceTo(b) * 0.16; for (let i = 0; i < k; i++) { const n = [l[0]]; for (let j = 1; j < l.length; j++) { const m = l[j - 1].clone().lerp(l[j], 0.5); m.x += (Math.random() - 0.5) * d * 2; m.y += (Math.random() - 0.5) * d * 0.5; n.push(m, l[j]); } l = n; d *= 0.52; } return l; };
  const haz = () => {
    const x = (Math.random() - 0.5) * 120, z = -72 - Math.random() * 30, a = V3(x, 62, z), b = V3(x + (Math.random() - 0.5) * 26, -1, z), v = [], t = quiebra(a, b, 5), cinta = (l, w) => l.forEach((p, i) => { if (!i) return; const q = l[i - 1], w0 = w * (1 - (i - 1) / l.length * 0.6), w1 = w * (1 - i / l.length * 0.6); v.push(q.x - w0, q.y, q.z, q.x + w0, q.y, q.z, p.x + w1, p.y, p.z, q.x - w0, q.y, q.z, p.x + w1, p.y, p.z, p.x - w1, p.y, p.z); });
    cinta(t, 0.62); for (const i of [9, 15, 21]) cinta(quiebra(t[i], t[i].clone().add(V3((Math.random() < 0.5 ? -1 : 1) * (7 + Math.random() * 9), -10 - Math.random() * 9, 0)), 3), 0.3);
    chispa.geometry.dispose(); chispa.geometry = new THREE.BufferGeometry(); chispa.geometry.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  };
  // ---- recta final: antorchas junto al camino, chispas que salen del volcán y ceniza encendida que flota por el aire
  const AN = []; TILES.forEach((t, i) => {
    if (t.tide !== undefined || t.sub !== undefined || t.pier || t.y < 0.2) return; const u = TILES[t.nx[0]], l = Math.hypot(u.x - t.x, u.z - t.z) || 1, az = viewAz(t.x, t.z), ax = Math.sin(az), azz = Math.cos(az);   // nunca por delante de la casilla: taparía al animal
    for (const s of i % 2 ? [1, -1] : [-1, 1]) for (const d of [2.1, 2.5]) { const x = t.x - (u.z - t.z) / l * d * s, z = t.z + (u.x - t.x) / l * d * s, y = ground(x, z); if (y > 0.4 && (x - t.x) * ax + (z - t.z) * azz < 0.8 && riverD(x, z) > 2.2 && libre(x, z, 0.25) && ![...faroles, ...AN].some((q) => Math.hypot(q.x - x, q.z - z) < 3.4)) { AN.push({ x, y, z }); return; } }
  });
  const palo = new THREE.InstancedMesh(antorchaGeo(), sinTinta(new THREE.MeshToonMaterial({ gradientMap: RAMPA(), vertexColors: true })), Math.max(1, AN.length)), uFu = { uT: LZ.uT, uK: { value: 0 }, uMasc: LZ.uMasc };
  const llama = new THREE.InstancedMesh(new THREE.ConeGeometry(0.2, 0.86, 6, 4, true).translate(0, 0.43, 0), sinTinta(new THREE.ShaderMaterial({ uniforms: uFu, side: THREE.DoubleSide,
    vertexShader: `uniform float uT; uniform float uK; varying float vY; void main() { vec4 w = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); float y = position.y / 0.86, f = w.x * 3.1 + w.z * 1.7; vec3 p = position; p.xz *= (0.55 + 1.5 * y * (1.0 - y) * 1.6) * (1.0 + 0.16 * sin(uT * 17.0 + f + y * 7.0)); p.y *= uK * (1.0 + 0.2 * sin(uT * 13.0 + f)); p.x += sin(uT * 9.0 + f + y * 4.0) * 0.1 * y; p.z += cos(uT * 8.0 + f + y * 5.0) * 0.1 * y; vY = y; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(p, 1.0); }`,
    fragmentShader: 'uniform float uMasc; varying float vY; void main() { gl_FragColor = vec4(mix(mix(vec3(1.0, 0.86, 0.36), vec3(1.0, 0.5, 0.1), smoothstep(0.12, 0.5, vY)), vec3(0.95, 0.2, 0.06), smoothstep(0.5, 0.95, vY)), 1.0);\n#include <colorspace_fragment>\n gl_FragColor.a = 1.0 - uMasc; }' })), Math.max(1, AN.length));
  AN.forEach((f, i) => { pon(palo, i, f.x, f.y, f.z, i, 1); pon(llama, i, f.x, f.y + 1.32, f.z, i, 1); });
  out.antorchas = AN; for (const m of [palo, llama]) { m.frustumCulled = false; m.visible = false; m.matrixAutoUpdate = false; scene.add(m); }
  const CH = { p: [], f: [] }, cx = VOL.x, cz = VOL.z, cy = ground(cx, cz) + 1.6; for (let i = 0; i < 150; i++) { CH.p.push(R(), R(), R()); CH.f.push(i < 90 ? 1 : 0); } for (const f of AN) { CH.p.push(f.x, f.y + 1.75, f.z); CH.f.push(2); }   // f: 1, sale del volcán; 0, ceniza alrededor de la cámara; 2, el resplandor de una antorcha
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(CH.p, 3)); cg.setAttribute('aF', new THREE.Float32BufferAttribute(CH.f, 1));
  const uH = { uT: LZ.uT, uP, uK: { value: 0 }, uV: { value: V3(cx, cy, cz) }, uC: { value: V3(0, 0, 0) } }, brasas = new THREE.Points(cg, sinTinta(new THREE.ShaderMaterial({ ...SUMA, uniforms: uH,
    vertexShader: `attribute float aF; uniform float uT; uniform float uP; uniform float uK; uniform vec3 uV; uniform vec3 uC; varying vec3 vC; void main() { vec3 p; float a, s, z = position.z; if (aF > 1.5) { p = position; a = 0.3 + 0.05 * sin(uT * 11.0 + position.x * 5.0); s = 3.6; z = 0.4; } else if (aF > 0.5) { float t = fract(uT * (0.3 + 0.16 * position.z) + position.x) * 2.6, g = position.y * 6.283; p = uV + vec3(cos(g) * (1.6 + 3.2 * position.z) * t, (9.0 + 6.0 * position.x) * t - 4.6 * t * t, sin(g) * (1.6 + 3.2 * position.z) * t); a = 1.0 - smoothstep(1.7, 2.6, t); s = 0.85; } else { vec3 b = vec3(34.0, 16.0, 34.0); p = (fract(position + vec3(0.02, 0.05 + 0.03 * position.x, 0.015) * uT - uC / b) - 0.5) * b + uC; p.x += sin(uT * 1.3 + position.z * 40.0) * 0.4; a = 0.85 * (0.6 + 0.4 * sin(uT * 5.0 + position.y * 60.0)); s = 0.3; } vec4 m = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * m; gl_PointSize = clamp(uP * s / -m.z, 0.0, aF > 1.5 ? 320.0 : 60.0); vC = mix(vec3(1.0, 0.36, 0.08), vec3(1.0, 0.7, 0.25), z) * a * uK; }`,
    fragmentShader: 'varying vec3 vC; void main() { float d = 1.0 - min(1.0, length(gl_PointCoord - 0.5) * 2.0); gl_FragColor = vec4(vC * (d * d * 0.8 + smoothstep(0.55, 0.9, d) * 0.8), 0.0); }' }))); brasas.frustumCulled = false; brasas.renderOrder = 6; brasas.visible = false; scene.add(brasas);
  const suave0 = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } })(), T = { k: 0, llu: 0, moj: 0, sig: 4, fl: 0, tr: -1, ll: 0, rf: 0 }, F = {};
  for (const [k, v] of Object.entries(ahora())) F[k] = v.isColor ? v.clone() : v;

  T.ni = 0;
  const amb = { apaga, zonas, suena: null, tiembla: null, l: 0, T, recta: false, niebla: false,
    // Cuánto se dibuja según los gráficos: l es el nivel automático de teles y ordenadores
    nivel(l = amb.l) { amb.l = l; const k = CAL.mod >= 1 ? [0.85, 0.7, 0.5, 0.32, 0.2][l] : CAL.mod >= 0.7 ? 0.45 : 0.16; amb.k = k; amb.fx = Math.min(CAL.fx, [1, 1, 0.8, 0.5, 0.3][l]); for (const f of flores) f.count = Math.round(f.userData.n * Math.min(1, k + 0.3)); cantos.count = Math.round(cantos.userData.n * Math.min(1, k + 0.2)); lg.setDrawRange(0, luces.length + Math.round(verdes.length * amb.fx)); llg.setDrawRange(0, 6 * Math.round(NL * amb.fx)); gotas.visible = amb.fx > 0.4; for (const m of out.hojas) m.visible = k > 0.3; },
    // Prepara lo de este fotograma y devuelve los colores: los de la hora, con la tormenta encima si la hay
    paso(t, dt, cam, foco, bajo, alto) {
      const q = ahora(), s0 = [690, 250, 770, 380][vuelta() % 4], k = T.k = PRUEBA ? 1 : suave(s0, s0 + 9, q.p) * (1 - suave(s0 + 58, s0 + 70, q.p)); for (const i in q) if (q[i].isColor) F[i].copy(q[i]); else F[i] = q[i];
      T.llu = NIE ? 0 : k; T.moj = T.llu > 0.3 ? Math.min(1, T.moj + dt * 0.16) : Math.max(0, T.moj - dt / 45); if (PRUEBA && !NIE) T.moj = 1;   // en Navidad la tormenta es una nevada: ni gotas, ni rayos, ni charcos
      if (k > 0.01) {
        const os = 1 - 0.46 * q.noche; for (const i in TO) F[i].lerp(c.copy(TO[i]).multiplyScalar(i === 'top' || i === 'bot' ? 1 : os), k * 0.86); F.si *= 1 - 0.5 * k; F.hi *= 1 + 0.08 * k; F.nc = mix(F.nc, 62, k); F.nl = mix(F.nl, 310, k); F.est *= 1 - k; F.nube *= 1 - k; F.far = Math.max(F.far, 1.15 * k); F.vig = mix(F.vig, 0.28, k); F.sat *= 1 - 0.06 * k; F.tin *= 1 - 0.3 * k;
        if (T.llu > 0.7 && (T.sig -= dt) < 0) { T.sig = 7 + Math.random() * 7; T.fl = 1; T.tr = 0.5 + Math.random() * 0.8; if (!suave0) haz(); }
        if (!NIE && (T.ll -= dt) < 0) { T.ll = 1.3; amb.suena?.('lluvia', k); }
      }
      // Niebla: lo de lejos se pierde en un blanco azulado (los bancos que tapan las casillas van en vivo.js)
      T.ni = amb.niebla ? Math.min(1, T.ni + dt / 3.2) : Math.max(0, T.ni - dt / 2.2); const ni = T.ni * T.ni * (3 - 2 * T.ni);
      if (ni > 0) { c.set('#dbe6ee').lerp(NEN, q.noche); F.nieb.lerp(c, ni * 0.92); F.hor.lerp(c, ni * 0.85); F.cen.lerp(c, ni * 0.5); F.nc = mix(F.nc, 30, ni); F.nl = mix(F.nl, 185, ni); F.si *= 1 - 0.26 * ni; F.hi *= 1 + 0.12 * ni; F.nube *= 1 - ni; F.est *= 1 - 0.8 * ni; F.sat *= 1 - 0.1 * ni; F.far = Math.max(F.far, 0.55 * ni); }
      // Recta final: el cielo se pone rojo, se encienden las antorchas y las farolas y el volcán echa chispas
      T.rf = amb.recta ? Math.min(1, T.rf + dt / 2.6) : Math.max(0, T.rf - dt / 1.4); const rf = T.rf * T.rf * (3 - 2 * T.rf), ve = rf > 0 && !bajo;
      if (rf > 0) {
        const os = 1 - 0.42 * q.noche; for (const i in RO) F[i].lerp(c.copy(RO[i]).multiplyScalar(i === 'top' || i === 'bot' ? 1 : os), rf * (i === 'cen' || i === 'hor' || i === 'nieb' ? 0.94 : 0.84)); F.si *= 1 - 0.22 * rf; F.nc = mix(F.nc, 78, rf); F.nl = mix(F.nl, 360, rf); F.far = Math.max(F.far, 1.25 * rf); F.vig = mix(F.vig, 0.3, rf); F.nube *= 1 - rf; F.est *= 1 - 0.5 * rf; F.tin *= 1 - 0.25 * rf;
      }
      palo.visible = llama.visible = ve && AN.length > 0; uFu.uK.value = rf * (0.94 + 0.06 * Math.sin(t * 9)); brasas.visible = ve; if (ve) { uH.uK.value = rf; uH.uC.value.copy(cam.position).lerp(foco, 0.55); }
      if (T.tr > 0 && (T.tr -= dt) <= 0) { amb.suena?.('trueno'); amb.tiembla?.(); }
      if (T.fl > 0) { T.fl = Math.max(0, T.fl - dt * 2.4); const f = suave0 ? 0 : T.fl * T.fl; F.hi *= 1 + f * 0.9; F.cen.lerp(c.set('#cfdcff'), f * 0.55); F.hor.lerp(c, f * 0.55); chispa.visible = !suave0 && !bajo && T.fl > 0.32 && Math.floor(T.fl * 14) % 4 !== 1; }
      uP.value = cam.projectionMatrix.elements[5] * alto * 0.5; const d = cam.position.distanceTo(foco), no = q.noche; uLu.value = Math.min(1, F.far * 0.6); bomb.color.set(F.far > 0.02 ? '#ffefb4' : '#f4e6c6').multiplyScalar(0.9 + Math.min(0.5, F.far * 0.3)); um.uFa.value = Math.min(1, F.far * 0.42); um.uLc.value = no * (1 - k); luz.visible = !bajo && (F.far > 0.02 || no > 0.02);
      const so = sol(q.p, P).y, ba = 1 - suave(0.45, 0.93, so); uR.value.set((1 - no) * (1 - k) * (0.07 + 0.2 * ba), Math.min(1, F.far * 0.5) * 0.4); rayos.visible = !bajo && amb.fx > 0.4 && uR.value.x + uR.value.y > 0.01;
      lluvia.visible = !bajo && T.llu > 0.02; if (lluvia.visible) { uL.uK.value = k; uL.uB.value = Math.min(170, Math.max(34, d * 1.35)); uL.uC.value.copy(cam.position).lerp(foco, 0.6); }
      if (cae) { cae.visible = !bajo && T.llu < 0.6 && amb.fx > 0.2; if (cae.visible) { cae.geometry.setDrawRange(0, Math.round(cae.userData.n * (NIE ? 0.5 + 0.5 * k : 1) * Math.min(1, 0.4 + amb.fx * 0.6)) * 6); uC.uK.value = (1 - T.llu) * 0.92; uC.uB.value = Math.min(90, Math.max(24, d * 1.15)); uC.uC.value.copy(cam.position).lerp(foco, 0.55); uC.uLu.value = 1 - 0.36 * no; } }
      for (const z of zonas) { const f = 0.2 + 0.8 * suave(108, 40, cam.position.distanceTo(z.userData.c)); z.visible = !bajo; z.count = Math.round(z.userData.n * amb.k * f); } for (const f of flores) f.visible = !bajo; cantos.visible = !bajo; bola.visible = !bajo;
      return F;
    } };
  amb.nivel(); return amb;
}

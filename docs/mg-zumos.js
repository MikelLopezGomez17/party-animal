// El bar de zumos (2 contra 2): un bar de playa al atardecer con una batidora gigante por pareja y la receta en la pizarra. Hay cuatro frutas y cada persona de la pareja tiene dos
// en su móvil: hay que echarlas una a una en el orden de la receta. Si alguien se equivoca, la batidora salpica y el zumo empieza otra vez. Con cada zumo se vuelven a repartir
// las frutas y las recetas se alargan. Gana la pareja que más zumos sirva en 1 minuto. Versión sorpresa «Receta de memoria» (mg.vr = 1): la receta se ve unos segundos y desaparece.
import * as THREE from './vendor/three.module.min.js';
import { bag, turned, cbox, glows, thatch, paint, skin, planks, D } from './mg-mates.js';
import { animateAnimal } from './scene.js';
import { sfx, tone, hiss } from './sfx.js';
import { rand, clamp, lerp, vibrate, holdBtn } from './mgkit.js';
import { css, splats, giro, estado, aviso } from './mgequipo.js';
import { SOL, lisa, isla, figuras, nivel, partido, camara, letreros } from './mgisla.js';
import { decorado, cieloCoco } from './decor.js';

const TOPE = 60, LARGO = [3, 4, 4, 5, 5, 6, 6, 7], MEM = 1.9, PX = [-4.1, 4.1], YB = 1.2, BOCA = 3.95;   // segundos, frutas de cada receta, lo que se ve en la sorpresa, dónde va cada pareja, altura de la barra y de la boca de la batidora
// ---------- Las frutas ---------- (dibujo en un cuadro de 100 por 100, por capas: trazo, relleno y si lleva contorno)
const FRU = [
  { nm: 'Mango', c: '#ffc04a', j: '#ffae2b', d: [['M46 28C43 12 56 3 73 7C72 21 62 30 46 28Z', '#35b457', 1], ['M34 30C53 15 85 24 89 50C92 79 62 96 36 86C11 76 9 46 34 30Z', '#ffab1f', 1], ['M67 27C83 33 90 49 85 65C80 49 75 39 67 27Z', '#ff6a3a', 0], ['M25 50C27 42 32 38 38 36C34 42 31 46 30 53Z', '#fff3c4', 0]] },
  { nm: 'Piña', c: '#fff08a', j: '#ffe25a', d: [['M50 46L29 27L42 28L35 10L48 19L52 3L58 19L70 11L63 28L76 27Z', '#2fae5a', 1], ['M50 36C70 36 77 52 75 68C73 87 62 96 50 96C38 96 27 87 25 68C23 52 30 36 50 36Z', '#ffd03c', 1], ['M31 50L67 88M27 66L54 94M43 39L75 72M69 50L33 88M73 66L46 94M57 39L25 72', '', '#cf8416']] },
  { nm: 'Coco', c: '#d9b48f', j: '#fff6e4', d: [['M91 52a41 41 0 1 0 0 .1Z', '#7b4a2b', 1], ['M82 52a32 32 0 1 0 0 .1Z', '#fffdf5', 0], ['M69 52a19 19 0 1 0 0 .1Z', '#bfe6ff', 0], ['M22 34L16 26M34 20L30 12M74 22L79 14', '', '#5a321b']] },
  { nm: 'Sandía', c: '#ff9fb0', j: '#ff5670', d: [['M5 30A45 45 0 0 0 95 30Z', '#2f9e50', 1], ['M13 32A37 37 0 0 0 87 32Z', '#eafff0', 0], ['M18 32A32 32 0 0 0 82 32Z', '#ff4d68', 0], ['M36 38l3 7l-6 -1ZM52 46l3 7l-6 -1ZM66 38l3 7l-6 -1ZM42 53l3 6l-6 -1Z', '#1d1b3a', 0]] },
];
const svg = (i) => `<svg viewBox="0 0 100 100" aria-hidden="true">${FRU[i].d.map(([d, f, b]) => `<path d="${d}" fill="${f || 'none'}"${b ? ` stroke="${b === 1 ? '#1d1b3a' : b}" stroke-width="${b === 1 ? 6 : 4}" stroke-linejoin="round" stroke-linecap="round"` : ''}/>`).join('')}</svg>`;
const traza = (c, i, x, y, t) => { c.save(); c.translate(x - t / 2, y - t / 2); c.scale(t / 100, t / 100); c.lineJoin = c.lineCap = 'round'; for (const [d, f, b] of FRU[i].d) { const p = new Path2D(d); if (b) { c.strokeStyle = b === 1 ? '#1d1b3a' : b; c.lineWidth = b === 1 ? 6 : 4; } if (b === 1) c.stroke(p); if (f) { c.fillStyle = f; c.fill(p); } if (b && b !== 1) c.stroke(p); } c.restore(); };
const baraja = (l) => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };

export async function play(stage, info) {
  css();
  const { mg } = info, S = stage.scene, MEMO = mg.vr === 1, lv = nivel(info), world = new THREE.Group(), clock = { value: 0 }, splat = splats(stage), let3 = letreros(stage, world), warn = aviso(stage), EQ = info.teams.slice(0, 2);
  stage.hora = 'dorada'; S.background = new THREE.Color('#a8e4ff'); S.add(world); isla(world, clock, 14.6, 8.4, 4.6); cieloCoco(world, 'dia', { y: 9 });
  // ---------- El bar: tejado de paja, postes, bombillas, barra y playa detrás ----------
  { const d = decorado(SOL, 58), { B, F } = d; d.palmera(-11.6, -5.6, 5.8, 1.2, 0.5).palmera(11.8, -5.4, 5.6, 1.2, 2.6).palmera(-2.2, -7.6, 4.6, 1, 0.3).palmera(2.8, -7.8, 4.9, 1, 2.8).sombrilla(-6.6, -5.4, '#3fa9ff').sombrilla(6.9, -5.6).toalla(-7.6, -4.4, 0.4).toalla(7.8, -4.5, -0.3, '#ffd23f'); d.mata(-10.4, 2.4, 1, 0, 1).mata(10.5, 2.5, 1, 0, 2).barril(-9.2, 3.1, 1).barril(9.3, 3.2, 1).coco(-9.2, 1.35, 3.1, 0.3).coco(9.3, 1.35, 3.2, 0.3).cubo(-3.4, 4.6).pelota(-5.9, 4.9, 0.42).castillo(4.4, 4.9).conchas(0.6, 4.9, 2.6, 9).estrella(2.1, 4.4, 0.32).estrella(-1.6, 5.2, 0.28, '#ffb52e').caja(-10.2, 3.9, 0.8, 0.3).caja(10.3, 4, 0.8, -0.3);
    for (const x of [-8.5, 0, 8.5]) B.add(D.cyl, '#d9a860', [x, 3.4, -2.3], [0.17, 6.8, 0.17], null, { low: '#8f6530' }); for (const x of [-8.5, 8.5]) B.add(D.cyl, '#e2b36c', [x, 3.5, 1.5], [0.19, 7, 0.19], null, { low: '#9a6c34' });
    B.add(cbox(17.6, 0.24, 0.3, 0.08), '#b9834c', [0, 6.75, 1.5]).add(cbox(17.6, 0.24, 0.3, 0.08), '#a5733f', [0, 6.75, -2.3]); thatch(F, (a, b, c) => [a, b, c], 18.4, 6.86, 1.95, 0, 5);
    for (let i = 0; i < 17; i++) { const x = -8 + i, y = 6.35 - Math.sin((i / 16) * Math.PI * 4) ** 2 * 0.35; B.add(D.dot, ['#ffe98a', '#ff9fb4', '#8fe8ff', '#a8ffb0'][i % 4], [x, y, 1.75], 0.13, null, { glow: 1 }).add(D.pole, '#5a4038', [x, y + 0.18, 1.75], [0.02, 0.24, 0.02]); }
    // La barra, su frente de tablas y la repisa donde se sirven los zumos
    B.add(cbox(17.4, 0.2, 2.2, 0.06), '#e8b872', [0, YB - 0.1, 0.55], 1, null, { low: '#b9803e' }).add(cbox(17.2, 0.16, 1.25, 0.05), '#d99e58', [0, 0.36, 2.35], 1, null, { low: '#9a6530' }); for (let i = 0; i < 24; i++) B.add(cbox(0.68, 0.98, 0.12, 0.04), ['#ff9f6a', '#ff8a56', '#ffb27e'][i % 3], [-8.2 + i * 0.713, 0.62, 1.62], 1, null, { low: '#c25a34' }); for (let i = 0; i < 13; i++) B.add(D.cyl, '#8a5a34', [-8 + i * 1.333, 0.14, 2.3], [0.09, 0.3, 0.09]);
    // Las dos pizarras
    for (const x of PX) { B.add(cbox(6.9, 1.86, 0.16, 0.06), '#a5673a', [x, 5.24, -1.62], 1, null, { low: '#7a4522' }).add(cbox(6.55, 1.52, 0.08, 0.03), '#2f4a42', [x, 5.24, -1.52]); for (const s of [-1, 1]) B.add(D.pole, '#8a5a34', [x + s * 2.6, 6.45, -1.6], [0.05, 0.7, 0.05]); }
    d.mete(world, clock); world.add(glows([[-4.1, 6.3, 1.4, 6, 2.6, '#ffd27a', 0.22], [4.1, 6.3, 1.4, 6, 2.6, '#ffd27a', 0.22]])); }
  { const s = new THREE.Mesh(new THREE.PlaneGeometry(18.4, 5.4).rotateX(-Math.PI / 2), skin(paint(1100, 330, (c, w, h) => planks(c, w, h, 9, ['#c98f56', '#bd8249', '#d39b62'], 4, 0)), { suelo: true, L: SOL })); s.position.set(0, 0.05, 0.1); world.add(s); }
  // ---------- Frutas en 3D: las que vuelan, las de las cajas y las que caen ----------
  const copia = (m) => { const o = new THREE.Mesh(m.geometry, m.material); o.layers.enable(4); o.matrixAutoUpdate = true; return o; }, F3 = [
    (b) => b.add(D.ball, '#ffab1f', [0, 0, 0], [0.33, 0.3, 0.27], [0, 0, 0.3], { low: '#ff7a2e' }).add(D.ball, '#ff6a3a', [0.13, 0.06, 0.1], [0.19, 0.22, 0.19]).add(D.pole, '#7a4a2a', [-0.06, 0.32, 0], [0.03, 0.12, 0.03]).add(D.ball, '#35b457', [0.09, 0.36, 0], [0.15, 0.03, 0.07], [0, 0, 0.3]),
    (b) => { b.add(D.ball, '#ffd03c', [0, -0.04, 0], [0.25, 0.33, 0.25], null, { low: '#e8981c' }); for (let i = 0; i < 14; i++) { const a = i * 2.4, h = -0.24 + (i / 14) * 0.44, q = Math.sqrt(Math.max(0, 1 - (h / 0.33) ** 2)) * 0.245; b.add(D.ball, '#d98a1c', [Math.cos(a) * q, h - 0.04, Math.sin(a) * q], 0.045); } for (let i = 0; i < 7; i++) b.add(D.cone, i % 2 ? '#2fae5a' : '#49cf74', [Math.cos(i * 0.9) * 0.07, 0.39, Math.sin(i * 0.9) * 0.07], [0.055, 0.34, 0.055], [Math.sin(i * 0.9) * 0.45, 0, -Math.cos(i * 0.9) * 0.45]); },
    (b) => b.add(new THREE.SphereGeometry(0.3, 18, 9, 0, 6.2832, Math.PI / 2, Math.PI / 2), '#7b4a2b', [0, 0, 0]).add(new THREE.TorusGeometry(0.268, 0.04, 8, 22).rotateX(Math.PI / 2), '#7b4a2b', [0, 0, 0]).add(D.cyl, '#fffdf5', [0, -0.02, 0], [0.26, 0.05, 0.26]).add(D.cyl, '#bfe6ff', [0, 0.01, 0], [0.16, 0.03, 0.16]),
    (b) => { b.add(new THREE.CylinderGeometry(0.4, 0.4, 0.16, 20, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2), '#2f9e50', [0, 0.14, 0]).add(new THREE.CylinderGeometry(0.35, 0.35, 0.175, 20, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2), '#eafff0', [0, 0.141, 0]).add(new THREE.CylinderGeometry(0.31, 0.31, 0.19, 20, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2), '#ff4d68', [0, 0.142, 0]); for (const [x, y] of [[-0.14, 0.05], [0, -0.04], [0.14, 0.05]]) for (const z of [-0.1, 0.1]) b.add(D.ball, '#1d1b3a', [x, y, z], [0.025, 0.04, 0.015]); },
  ].map((f) => { const b = bag(SOL); f(b); return b.mesh({ ink: 0.0034 }); }), vue = Array.from({ length: 10 }, () => { const g = new THREE.Group(), m = F3.map((x) => { const o = copia(x); o.visible = false; g.add(o); return o; }); g.visible = false; world.add(g); return { g, m, t: 9, f: 0, a: [0, 0, 0], b: [0, 0, 0], mal: 0 }; });
  // ---------- La batidora de cada pareja ----------
  const TAPA = (() => { const b = bag(SOL); b.add(turned([[0, 0], [0.98, 0], [1, 0.14], [0.9, 0.2], [0.34, 0.22], [0.3, 0.42], [0, 0.44]], 28), '#5a5478', [0, 0, 0], 1, null, { low: '#3a3558' }); return b.mesh({ ink: 0.0034 }); })();
  const eqs = EQ.map((q, ti) => {
    const x = PX[ti], g = new THREE.Group(), v = new THREE.Group(), b = bag(SOL), osc = ti ? '#b81f58' : '#2059b8'; b.add(turned([[0, 0], [1.05, 0], [1.1, 0.12], [0.86, 0.62], [0.74, 0.72], [0, 0.72]], 28), q.col, [0, 0, 0], 1, null, { low: osc }).add(D.cyl, '#ffffff', [0, 0.32, 0.93], [0.24, 0.12, 0.24], [Math.PI / 2 - 0.42, 0, 0]).add(D.cyl, '#ffd23f', [0, 0.33, 0.99], [0.16, 0.12, 0.16], [Math.PI / 2 - 0.42, 0, 0]).add(D.dot, '#7dffb0', [-0.42, 0.34, 0.86], 0.07, null, { glow: 1 }).add(D.dot, '#ff6b8f', [0.42, 0.34, 0.86], 0.07, null, { glow: 1 }).add(D.cyl, '#c9d2ea', [0, 0.77, 0], [0.62, 0.1, 0.62]);
    b.add(new THREE.TorusGeometry(0.42, 0.09, 8, 20, Math.PI), q.col, [0.83, 1.72, 0], [0.8, 1.35, 1], [0, 0, -Math.PI / 2]); g.add(b.mesh({ ink: 0.0034 })); g.position.set(x, YB, 0.2); g.add(v); world.add(g);
    const perf = [[0.6, 0.8], [0.72, 1.1], [0.94, 2.45], [0.97, 2.6]], cris = new THREE.Mesh(turned(perf, 30), lisa('#e8f8ff', 0.24)); cris.material.side = THREE.DoubleSide; cris.renderOrder = 3; const bri = new THREE.Mesh(turned(perf, 6, 0).clone(), lisa('#ffffff', 0.5)); bri.visible = false;
    const aro = bag(SOL); aro.add(new THREE.TorusGeometry(0.97, 0.05, 8, 34).rotateX(Math.PI / 2), '#ffffff', [0, 2.6, 0]); for (const [a, h] of [[-0.72, 1.4], [-0.72, 1.95]]) aro.add(D.box, '#ffffff', [Math.sin(a) * lerp(0.72, 0.92, (h - 1.1) / 1.35), h, Math.cos(a) * lerp(0.72, 0.92, (h - 1.1) / 1.35)], [0.07, h < 1.6 ? 0.5 : 0.2, 0.02], [0, a, 0]); v.add(aro.mesh({ ink: 0.0026 }), cris);
    const ju = new THREE.Mesh(turned([[0, 0], [0.58, 0], [0.66, 0.35], [0.88, 1.5], [0, 1.5]], 28), skin(null, { L: SOL })), cu = copia(bagCuchilla()), ta = copia(TAPA); ju.position.y = 0.84; ju.material.color.set('#ffb52e'); cu.position.y = 0.86; ta.position.y = 2.62; v.add(ju, cu, ta);
    const cv = document.createElement('canvas'); cv.width = 1280; cv.height = 296; const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; const piz = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 1.5), skin(tx, { luz: 1 })); piz.position.set(x, 5.24, -1.47); world.add(piz);
    return { ti, x, g, v, ju, cu, ta, cv, tx, k: '', ni: 0, col: new THREE.Color('#ffb52e'), qu: new THREE.Color('#ffb52e'), gi: 0, ab: 1 };
  });
  function bagCuchilla() { const b = bag(SOL); for (const a of [0, 1.57]) b.add(cbox(0.8, 0.04, 0.12, 0.015), '#dfe7f7', [0, 0.05, 0], 1, [0.18, a, 0]); return b.mesh({ ink: 0.003 }); }
  // Los vasos que ya se han servido
  const NV = 16, vasoG = turned([[0, 0], [0.17, 0], [0.24, 0.5], [0, 0.5]], 18), vj = new THREE.InstancedMesh(vasoG, skin(null, { L: SOL }), NV * 2), pj = (() => { const b = bag(SOL); b.add(new THREE.TorusGeometry(0.245, 0.022, 6, 22).rotateX(Math.PI / 2), '#ffffff', [0, 0.52, 0]).add(D.pole, '#ff5f7a', [0.08, 0.6, 0], [0.028, 0.62, 0.028], [0, 0, -0.25]).add(new THREE.ConeGeometry(0.17, 0.1, 8), '#ffd23f', [-0.13, 0.72, 0], 1, [0, 0, 0.3]).add(D.pole, '#8a5a34', [-0.1, 0.58, 0], [0.012, 0.3, 0.012], [0, 0, 0.3]); const m = b.mesh({ ink: 0.003 }), o = new THREE.InstancedMesh(m.geometry, m.material, NV * 2); o.layers.enable(4); return o; })(), M4 = new THREE.Matrix4(), VP = new THREE.Vector3(), VQ = new THREE.Quaternion(), VS = new THREE.Vector3(), CC = new THREE.Color(), vas = Array.from({ length: NV * 2 }, (_, i) => ({ ti: i < NV ? 0 : 1, i: i % NV, k: 0, on: false })); vj.frustumCulled = pj.frustumCulled = false; world.add(vj, pj); for (let i = 0; i < NV * 2; i++) vj.setColorAt(i, CC.set('#ffb52e'));
  // ---------- Quien trabaja en el bar ----------
  const rig = figuras(stage, info, world, 1.12), byPid = new Map(rig.map((r) => [r.p.id, r])); { const b = bag(SOL); rig.forEach((r) => { r.pu = EQ[r.ti].ids.indexOf(r.p.id); r.x = PX[r.ti] + (r.pu ? 2.45 : -2.45); r.z = -0.75; r.sh.visible = false; r.pul = 0; b.add(cbox(1.5, 0.42, 1, 0.05), '#a5733f', [r.x, YB + 0.21, 0.72], 1, null, { low: '#7a5028' }).add(cbox(1.32, 0.1, 0.84, 0.03), '#6e4424', [r.x, YB + 0.4, 0.72]).add(cbox(1.6, 0.16, 0.08, 0.03), EQ[r.ti].col, [r.x, YB + 0.28, 1.24]); r.fru = F3.map((m) => { const o = copia(m); o.visible = false; world.add(o); return o; }); r.ap = 0; }); world.add(b.mesh({ ink: 0.0032 })); }
  camara(stage, 1.62, 3.9, 14.6, [0, 3.3, 0], 1, 2.3);
  // ---------- Estado ----------
  const E = [0, 1].map(() => ({ n: 0, v: 0, p: 0, c: [], s: 0, st: 0, ve: 0, bt: 1, js: [] }));
  const J = {
    id: 'zumos', world, rig, T: TOPE, clock, ms: 100, titulo: MEMO ? '¡Receta de memoria!' : 'El bar de zumos', sub: MEMO ? 'La receta desaparece enseguida' : 'Echad las frutas en el orden de la pizarra', ayuda: 'Cada persona tiene dos frutas · Si os equivocáis, el zumo empieza otra vez', ya: '¡A servir zumos!',
    prepara() { warn(''); for (const ti of [0, 1]) { const e = E[ti]; Object.assign(e, { n: 0, v: e.v + 1, s: 0, st: 0, js: [] }); nueva(ti); eqs[ti].ni = 0; } vas.forEach((q) => { q.on = false; q.k = 0; }); },
    marca: () => E.map((e) => String(e.n)), lider: () => (E[0].n === E[1].n ? [] : [E[0].n > E[1].n ? 0 : 1]), valor: (id) => E[info.team.get(id)].n, desempate: (id) => { const e = E[info.team.get(id)]; return e.p / Math.max(1, e.c.length); }, rec: (r) => E[r.ti].n,
    vivo: () => ({ ju: rig.map((r) => [r.p.id, r.ti, r.fr[0], r.fr[1]]), eq: E.map((e) => [e.v, e.n, e.s, e.p]) }),
    final: (rank) => (rank.pos?.[1] === 1 ? { big: '¡Empate!', sub: 'Los dos bares están llenos' } : { big: `¡Gana el ${EQ[rank[0]].nm.toLowerCase()}!`, sub: E[0].n === E[1].n ? 'Empate a zumos: tenía más fruta en la batidora' : E[rank[0]].n === 1 ? 'Ha servido 1 zumo' : `Ha servido ${E[rank[0]].n} zumos` }), sim, pinta,
  };
  info.input = (pid, mi) => { const r = byPid.get(pid); if (!r || r.p.bot || mi?.k !== 'zu' || !J.E.go) return; const j = Number(mi.j) || 0, f = Math.round(Number(mi.f)); if (Number(mi.v) !== E[r.ti].v || j === r.jn) return; r.jn = j; if (r.fr.includes(f)) echa(r, f); };
  info.onSeat = (pid) => { const r = byPid.get(pid); if (r) r.jn = null; };
  // Una receta nueva: se reparten las frutas (las dos personas tienen algo que echar) y se escribe en la pizarra
  function nueva(ti) {
    const e = E[ti], n = LARGO[Math.min(e.n, LARGO.length - 1)], [a, b] = rig.filter((r) => r.ti === ti), q = baraja([0, 1, 2, 3]); a.fr = q.slice(0, 2).sort(); b.fr = q.slice(2).sort(); e.v++; e.p = 0; do { e.c = []; while (e.c.length < n) { const f = Math.floor(Math.random() * 4), k = e.c.length; if (k > 1 && e.c[k - 1] === f && e.c[k - 2] === f) continue; if (k > 2 && [1, 2, 3].every((i) => a.fr.includes(e.c[k - i]) === a.fr.includes(f))) continue; e.c.push(f); } } while (!e.c.some((f) => a.fr.includes(f)) || !e.c.some((f) => b.fr.includes(f)));
    e.ve = MEM + n * 0.36; a.ap = b.ap = 1; e.bt = [1.5, 1.15, 0.8][lv(a.p)] * rand(0.8, 1.2);
  }
  function tira(r, f, mal) { const v = vue.find((q) => q.t > 0.5) || vue[0]; v.t = 0; v.f = f; v.mal = mal ? 1 : 0; v.a = [r.x - Math.sign(r.x - PX[r.ti]) * 0.3, 2.6, 0.1]; v.b = [PX[r.ti] + rand(-0.25, 0.25), BOCA, 0.2]; v.m.forEach((m, i) => { m.visible = i === f; }); r.pul = 0.3; }
  function echa(r, f) {
    const e = E[r.ti], q = eqs[r.ti]; if (e.s) return;
    if (f === e.c[e.p]) { tira(r, f); e.p++; q.qu.set(FRU[f].j); q.col.lerp(q.qu, e.p === 1 ? 1 : 0.42); tone(392 * 1.1225 ** e.p, 0.12, 'triangle', 0.16, 0, 440 * 1.1225 ** e.p); sfx.pop?.(); e.bt = 0; if (e.p >= e.c.length) { e.s = 2; e.st = 1.35; tone(95, 0.8, 'sawtooth', 0.075, 0.28, 170); hiss(0.75, 0.09, 'bandpass', 700, 0.28, 1500); } }
    else { tira(r, f, true); e.p = 0; e.s = 1; e.st = 1.15; e.ve = MEM + e.c.length * 0.3; r.mal = 1.1; sfx.bad(); sfx.ksplat?.(); for (let i = 0; i < 3; i++) splat(q.x + rand(-0.6, 0.6), BOCA + 0.2, 0.5, `#${q.col.getHexString()}`, 12, 1.5); let3.pon('¡Esa no!', q.x, 3.5, 1.6, '#ff4d6d', 1.2); }
    J.envia?.(true);
  }
  function sirve(ti) { const e = E[ti], q = eqs[ti]; e.js.push(`#${q.col.getHexString()}`); const v = vas.find((x) => x.ti === ti && x.i === e.n % NV); if (v) { v.on = true; v.k = 0; vj.setColorAt(v.ti * NV + v.i, CC.copy(q.col)); vj.instanceColor.needsUpdate = true; } e.n++; sfx.good(); let3.pon(e.n === 1 ? '¡1 zumo!' : `¡${e.n} zumos!`, q.x, 3.5, 1.6, '#ffd23f', 1.15); for (const r of rig) if (r.ti === ti) r.fe = 0.8; }
  // ---------- Lo que pasa ----------
  function sim(dt) {
    for (const ti of [0, 1]) {
      const e = E[ti]; if (e.s) { const a = e.st; e.st -= dt; if (e.s === 2 && a > 0.42 && e.st <= 0.42) sirve(ti); if (e.st <= 0) { if (e.s === 2) nueva(ti); e.s = 0; e.bt = Math.max(e.bt, e.s === 1 ? 0.6 : 0.4); J.envia?.(true); } continue; }
      if (e.ve > 0) e.ve -= dt; const f = e.c[e.p], r = rig.find((q) => q.ti === ti && q.fr.includes(f)); if (!r?.p.bot) { e.bt = 0; const o = rig.find((q) => q.ti === ti && q !== r); if (o?.p.bot && Math.random() < [0.05, 0.022, 0.006][lv(o.p)] * dt) { info.dedo?.toca(o.p.id, `[data-f="${o.fr[0]}"]`, 160); echa(o, o.fr[0]); } continue; }
      // Bot: mira la pizarra, tarda un poco y a veces se lía (más si la receta es larga o ya no se ve)
      const L = lv(r.p); if (e.bt <= 0) e.bt = [1.02, 0.74, 0.53][L] * rand(0.72, 1.35) * (e.p && r.fr.includes(e.c[e.p - 1]) ? 0.8 : 1); e.bt -= dt; if (e.bt <= 0) { const er = [0.055, 0.032, 0.016][L] * (MEMO ? 1.7 : 1) * (1 + e.c.length * 0.06), g = Math.random() < er ? r.fr.find((x) => x !== f) : f; info.dedo?.toca(r.p.id, `[data-f="${g}"]`, 180); echa(r, g); }
    }
  }
  // ---------- La pizarra ----------
  function pizarra(ti) {
    const e = E[ti], q = eqs[ti], tapa = MEMO && !(e.ve > 0) && J.E.go && e.s !== 2, k = `${e.v}|${e.p}|${e.s === 1 ? 1 : 0}|${tapa ? 1 : 0}`; if (k === q.k) return; q.k = k; const c = q.cv.getContext('2d'), n = e.c.length, W = 1280, H = 296, pa = Math.min(262, (W - 30) / n), t = pa * 0.86; c.fillStyle = e.s === 1 ? '#5a2a38' : '#2f4a42'; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 9; i++) c.fillRect(((i * 317) % 1100) + 20, ((i * 97) % 240) + 10, 170, 5);
    e.c.forEach((f, i) => {
      const x = W / 2 + (i - (n - 1) / 2) * pa, y = H / 2, ya = i < e.p, to = i === e.p && e.s !== 1; c.globalAlpha = 1; if (to) { c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(x, y, t * 0.62, 0, 7); c.fill(); } c.fillStyle = ya ? '#3d6156' : '#fffdf0'; c.beginPath(); c.arc(x, y, t * 0.55, 0, 7); c.fill(); c.globalAlpha = ya ? 0.4 : 1;
      if (tapa && !ya) { c.fillStyle = '#1d1b3a'; c.font = `${Math.round(t * 0.72)}px "Lilita One", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', x, y + t * 0.04); } else traza(c, f, x, y - (f === 3 ? -t * 0.09 : 0), t * 0.8); c.globalAlpha = 1;
      if (ya) { c.strokeStyle = '#5dffa0'; c.lineWidth = t * 0.11; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(x - t * 0.24, y + t * 0.02); c.lineTo(x - t * 0.05, y + t * 0.22); c.lineTo(x + t * 0.3, y - t * 0.22); c.stroke(); }
    }); q.tx.needsUpdate = true;
  }
  // ---------- Dibujo ----------
  function pinta(dt, t) {
    let3.pinta(dt); const fin = J.E.ph === 'end';
    for (const v of vue) { if (v.t > 0.9) { v.g.visible = false; continue; } v.t += dt; const k = v.t / 0.34; v.g.visible = true; if (k < 1) v.g.position.set(lerp(v.a[0], v.b[0], k), lerp(v.a[1], v.b[1], k) + Math.sin(k * Math.PI) * 1.15, lerp(v.a[2], v.b[2], k)); else if (v.mal) v.g.position.set(v.b[0] + (k - 1) * 1.6 * Math.sign(v.b[0] - v.a[0]), v.b[1] + (k - 1) * 2.4 - (k - 1) ** 2 * 3.4, 0.6 + (k - 1) * 1.4); else { v.g.position.set(v.b[0], v.b[1] - (k - 1) * 3.6, 0.2); if (k > 1.42) { v.g.visible = false; v.t = 9; } } v.g.rotation.set(v.t * 7, v.t * 5, 0); v.g.scale.setScalar(1.05); }
    eqs.forEach((q, ti) => {
      const e = E[ti], n = e.c.length, bate = e.s === 2 && e.st < 1.1 && e.st > 0.42, ob = e.s === 1 ? 0 : e.s === 2 ? (e.st > 0.42 ? 1 : 0) : e.p / n; pizarra(ti); q.ni = lerp(q.ni, ob, 1 - Math.exp(-dt * (e.s === 1 ? 14 : 7))); q.ju.visible = q.ni > 0.02; q.ju.scale.set(1, Math.max(0.02, q.ni), 1); { const m = lerp(0.62, 1, q.ni); q.ju.scale.x = q.ju.scale.z = m > 1 ? 1 : lerp(0.9, 1, q.ni); } q.ju.material.color.copy(q.col); q.gi += dt * (bate ? 34 : 0); q.cu.rotation.y = q.gi; q.g.position.x = q.x + (bate ? Math.sin(t * 70) * 0.045 : e.s === 1 ? Math.sin(t * 50) * 0.05 * clamp(e.st, 0, 1) : 0); q.g.position.y = YB + (bate ? Math.abs(Math.sin(t * 50)) * 0.05 : 0); q.ab = lerp(q.ab, bate || (e.s === 2 && e.st < 1.1) ? 0 : 1, 1 - Math.exp(-dt * 16)); q.ta.visible = q.ab < 0.97; q.ta.position.y = 2.62 + q.ab * 1.3; q.ta.scale.setScalar(Math.max(0.01, Math.min(1, (1 - q.ab) * 2.2)));
    });
    let i = 0; for (const v of vas) { const k = (v.k = clamp(v.k + (v.on ? dt * 2.6 : -9), 0, 1)), s = k * k * (3 - 2 * k), x = PX[v.ti] + ((v.i % 8) - 3.5) * 0.7, z = v.i < 8 ? 2.55 : 2.05; if (k > 0.001) { VP.set(lerp(PX[v.ti], x, s), lerp(YB + 0.9, 0.44, s) + Math.sin(s * Math.PI) * 1.1, lerp(1.3, z, s)); VS.setScalar(1.2 * clamp(k * 5, 0.01, 1)); } else { VP.set(0, -50, 0); VS.setScalar(0.001); } M4.compose(VP, VQ, VS); vj.setMatrixAt(i, M4); pj.setMatrixAt(i, M4); i++; } vj.instanceMatrix.needsUpdate = pj.instanceMatrix.needsUpdate = true;
    for (const r of rig) {
      const u = r.u, e = E[r.ti], s = Math.sign(PX[r.ti] - r.x); r.pul = Math.max(0, (r.pul || 0) - dt); r.mal = Math.max(0, (r.mal || 0) - dt); r.fe = Math.max(0, (r.fe || 0) - dt); r.ap = Math.max(0, r.ap - dt * 2.6); r.star.visible = false; const fe = r.gana || (r.fe > 0 && !fin); animateAnimal(r.a, t + r.i, 0, fe ? 2 : r.mal > 0 ? -1 : 0, 0); r.a.position.set(r.x, 0.72 + (fe ? Math.abs(Math.sin(t * 9 + r.i)) * 0.2 : 0), r.z); r.a.rotation.y = giro(r.a.rotation.y, fin || fe ? 0 : s * 0.34, dt * 8); if (!fe && r.mal <= 0) { const k = r.pul > 0 ? Math.sin((r.pul / 0.3) * Math.PI) : 0; u.arms[0].rotation.set(-0.95 - k * 1.7, 0, 0.12); u.arms[1].rotation.set(-0.95 - k * 1.7 + Math.sin(t * 5 + r.i) * 0.06, 0, -0.12); }
      r.fru.forEach((m, f) => { const h = r.fr?.indexOf(f) ?? -1; m.visible = h >= 0; if (h >= 0) { const q = 1 - r.ap, b = q < 1 ? q * (1 + Math.sin(q * Math.PI) * 0.5) : 1; m.position.set(r.x + (h ? 0.36 : -0.36), YB + 0.78 + (r.pul > 0 ? 0.05 : 0), 0.78); m.scale.setScalar(Math.max(0.01, 1.14 * b)); m.rotation.set(f === 2 ? 0.95 : f === 3 ? 0.1 : 0.15, f === 3 ? 0 : Math.sin(t * 1.4 + r.i + f) * 0.25, 0); } });
    }
  }
  return partido(stage, info, J);
}

// ---------- Mando: dos botones gigantes, uno por fruta ----------
export function ctrl(c) {
  const { el, g, mg, mine, lv, send } = c; css();
  if (!document.getElementById('zucss')) { const e = document.createElement('style'); e.id = 'zucss'; e.textContent = (self.PAz || String)('#cmg .zuw{flex:1;min-height:0;width:100%;display:flex;gap:clamp(10px,2.6cqmin,20px)}#cmg .zuw button{flex:1 1 0;min-width:0;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(2px,1cqh,8px);border:6px solid #1d1b3a;border-radius:clamp(18px,5cqmin,36px);background:var(--c);box-shadow:0 7px 0 #1d1b3a;color:#1d1b3a;touch-action:none;font:400 clamp(17px,5.4cqmin,32px)/1.1 "Lilita One",sans-serif}#cmg .zuw button svg{width:min(66%,56cqh);height:auto;pointer-events:none}#cmg .zuw button.pu{transform:translateY(6px);box-shadow:0 1px 0 #1d1b3a}#cmg .zuw.no button{opacity:.55}#cmg .zuw.mal button{animation:zum .3s 2}@keyframes zum{25%{transform:translateX(-7px)}75%{transform:translateX(7px)}}@container cmg (max-aspect-ratio:1/1){#cmg .zuw{flex-direction:column}#cmg .zuw button svg{width:min(50cqw,26cqh)}}'); document.head.append(e); }
  if (c.first) { el.innerHTML = '<div class="pqst" id="pqst">¡Mira la pantalla!</div><div class="zuw" id="zuw"></div>'; Object.assign(g, { k: '', j: 0, v: 0, m: 0 }); }
  if (!lv) return; const y = (lv.ju || []).find((x) => x[0] === mine.id); if (!y) return; const [, ti, a, b] = y, [v, n, s, p] = lv.eq?.[ti] || [0, 0, 0, 0], jug = lv.ph === 'go' || lv.ph === 'prac', w = el.querySelector('#zuw'), k = `${a}|${b}`; g.v = v;
  if (k !== g.k) { const nue = !!g.k; g.k = k; w.innerHTML = [a, b].map((f, i) => `<button type="button" data-f="${f}" data-tecla="${i ? 'ArrowRight KeyD Digit2 Numpad2' : 'ArrowLeft KeyA Digit1 Numpad1'}" style="--c:${FRU[f].c}">${svg(f)}<span>${FRU[f].nm}</span></button>`).join(''); w.querySelectorAll('button').forEach((e) => holdBtn(e, () => { g.j++; e.classList.add('pu'); vibrate(14); send({ g: mg.n, k: 'zu', f: +e.dataset.f, v: g.v, j: g.j }, true); }, () => e.classList.remove('pu'))); if (nue && jug) vibrate([20, 40, 20]); }
  if (s === 1 && g.m !== 1) { vibrate(220); w.classList.add('mal'); setTimeout(() => w.classList.remove('mal'), 620); } g.m = s; w.classList.toggle('no', jug && s !== 0);
  estado(el, lv.ph === 'end' ? 'Mira la pantalla' : !jug ? 'Estas son tus frutas' : s === 1 ? '¡Esa no! El zumo empieza otra vez' : s === 2 ? '¡Zumo listo! Mira tus frutas nuevas' : 'Mira la pizarra y echa las tuyas', s === 1 ? 'mal' : s === 2 ? 's' : '');
}

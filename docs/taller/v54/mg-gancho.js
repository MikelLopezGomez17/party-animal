// La máquina del gancho (1 contra todos): quien va solo es un gigante que juega a una máquina de peluches y los demás están dentro, disfrazados de peluche. Son cinco rondas. En cada una se
// va la luz unos diez segundos y, a oscuras (solo se ve en los móviles de dentro), cada persona copia a los peluches de verdad: coge el mismo gorro, pone la misma postura y se planta en un
// cojín libre. La pantalla avisa de que va a volver la luz y, cuando vuelve, ya no se mueve nadie: el gancho tiene un solo intento y lo que pesque, sea persona o peluche, se va por el
// agujero, así que cada ronda hay uno menos. Con todo bien copiado es cuestión de suerte; otro gorro, otra postura, no haber llegado al cojín, seguir temblando por las prisas o tocar el mando
// con la luz dada delatan. Quien lleva el gancho gana si pesca a todo el mundo. Versión sorpresa «Peluches a pilas» (mg.vr = 1): hay un peluche menos, pero los de verdad tiemblan de vez en
// cuando y alguno cambia de postura con la luz dada.
import * as THREE from './vendor/three.module.min.js';
import { bag, turned, cbox, motes, paint, skin, D } from './mg-mates.js';
import { animateAnimal } from './scene.js';
import { sfx, tone, hiss } from './sfx.js';
import { rand, clamp, lerp, vibrate } from './mgkit.js';
import { css, splats, giro, fuera, separa, estado, pips, aviso } from './mgequipo.js';
import { SOL, lisa, disco, figuras, nivel, suelta, leeMando, partido, camara, letreros } from './mgisla.js';
import { hacia, sigue } from './mgmalo.js';
import { mandoVista, vistaFija, aro, r2, lee } from './mguno.js';
import { cocolin, GOR } from './guiamg.js';
import { performance } from './reloj.js';

const HX = 6.2, Z0 = -2.9, Z1 = 3.3, HUE = [-4.75, 2.35], RH = 1.2;   // medio ancho de la máquina, fondo y frente, y el agujero de los premios con su radio
const RON = 5, OSC = [10, 10, 10, 9, 9], LUZ = 10, AVI = 3, NOR = { 1: 8, 2: 7, 3: 4 };   // rondas, lo que dura cada apagón, lo que tiene el gancho para elegir, con cuánto se avisa de que vuelve la luz (segundos) y peluches de verdad según cuánta gente haya dentro
const COJ = [[-5, -1.95], [-2.5, -1.95], [0, -1.95], [2.5, -1.95], [5, -1.95], [4.9, 1.75], [2.45, 1.75], [0, 1.75], [-2.4, 1.75]], PUE = [[-3.7, -0.1], [-1.25, -0.1], [1.25, -0.1], [3.7, -0.1]];   // los cojines y los puestos de gorros
const VG = 6.5, CAI = 0.5, RG = 1.15, VEL = 5.2, VCAR = 9.5, YR = 4.7, YB = 2.25, YV = 7.2;   // lo que corre el gancho, lo que tarda en caer, a cuánto pesca, lo que corre una persona, lo deprisa que se lo lleva y las alturas (arriba, abajo y raíles)
const POS = [[0.42, 0.42], [0.42, 2.62], [2.62, 0.42], [2.62, 2.62], [1.52, 1.52]];   // los brazos de cada postura: abajo, uno arriba, el otro, los dos y en cruz
const MAN = (solo) => (a) => (a > 1.1 ? (solo ? [0.15, 0.14, 0.19, 0.03] : [0.12, 0.15, 0.16, 0.03]) : [0.02, 0.13, 0.02, 0.38]);   // márgenes de la vista en el móvil, con la palanca y el botón encima
const suave = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, baraja = (l) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }, uno = (l) => l[Math.floor(Math.random() * l.length)];
function estilos() {
  if (document.getElementById('gncss')) return; const s = document.createElement('style'); s.id = 'gncss';
  s.textContent = (self.PAz || String)(`
.gnn{position:absolute;left:0;top:0;right:0;bottom:0;background:#0b0822;opacity:0;pointer-events:none;overflow:hidden}
.gnp{position:absolute;left:50%;top:53%;transform:translate(-50%,-50%);text-align:center;color:#fff;white-space:nowrap;font:400 1em/1.15 "Lilita One",sans-serif}
.gnp b{display:block;font-weight:400;font-size:1.5em;color:#ffd23f}.gnp svg{display:block;width:12.5em;height:12.5em;margin:.2em auto .1em}.gnp span{display:block;font-size:1.05em}
.gnp i{display:block;font-style:normal;font-size:2.7em;line-height:1.1}.gnp.ya i,.gnp.ya span{color:#ffd23f}
#cmg .pqst.gna{font-size:clamp(20px,6.4cqmin,34px);background:#ffd23f!important;color:#1d1b3a!important;text-shadow:none!important;animation:gna .25s infinite alternate}@keyframes gna{to{transform:scale(1.07)}}
#cmg .gnl{position:relative;z-index:1;display:flex;justify-content:center;gap:clamp(6px,2cqmin,12px);margin-top:4px}
#cmg .gnl i{display:grid;place-items:center;width:clamp(34px,9.5cqmin,54px);height:clamp(34px,9.5cqmin,54px);border:3px solid #1d1b3a;border-radius:50%;background:#fff;transition:background .12s,transform .12s}
#cmg .gnl i.ok{background:#2fcf76;transform:scale(1.08)}#cmg .gnl i svg{width:72%;height:72%;display:block}#cmg .gnl.no{visibility:hidden}
#cmg .gnb #pqbt{width:min(20cqw,39cqh,160px);align-self:flex-end;margin-bottom:4px}
@container cmg (max-aspect-ratio:1/1){#cmg .gnb #pqbt{width:min(34cqw,62cqh,200px);align-self:center;margin-bottom:0}}`);
  document.head.appendChild(s);
}
// Los gorros, cada uno con lo que se posa en la cabeza en el 0,0
function gorro(B, i) {
  const [t, c, l] = GOR[i], o = { low: l }, sem = (r, y = 1) => new THREE.SphereGeometry(r, 16, 8, 0, 6.2832, 0, 1.5708).scale(1, y, 1), cil = (r, h, n = 18) => new THREE.CylinderGeometry(r, r, h, n);
  if (t === 0) { B.add(new THREE.ConeGeometry(0.38, 0.86, 18), c, [0, 0.4, 0], 1, null, o).add(new THREE.TorusGeometry(0.37, 0.055, 6, 20).rotateX(Math.PI / 2), '#ffffff', [0, 0, 0]).add(D.ball, '#ffd23f', [0, 0.86, 0], 0.13); for (let k = 0; k < 7; k++) { const a = k * 0.9 + 0.3, y = 0.16 + (k % 3) * 0.17, r = 0.38 * (1 - (y + 0.03) / 0.86) + 0.01; B.add(D.dot, '#ffffff', [Math.sin(a) * r, y, Math.cos(a) * r], 0.055); } }
  else if (t === 1) B.add(sem(0.5, 0.92), c, [0, -0.08, 0], 1, null, o).add(cil(0.4, 0.07), c, [0, -0.03, 0.42], [1, 1, 0.95], [0.12, 0, 0], o).add(D.ball, '#ffffff', [0, 0.39, 0], 0.07).add(D.ball, '#ffffff', [0, 0.14, 0.44], [0.13, 0.13, 0.06]);
  else if (t === 2) B.add(sem(0.49, 1.05), c, [0, 0, 0], 1, null, o).add(turned([[0.44, -0.12], [0.55, -0.08], [0.56, 0.06], [0.45, 0.1]], 20), '#ffffff', [0, 0, 0], 1, null, { low: '#cfd4e6' }).add(D.ball, '#ffffff', [0, 0.58, 0], 0.17);
  else if (t === 3) B.add(cil(0.36, 0.66), c, [0, 0.34, 0], 1, null, o).add(cil(0.38, 0.16), '#ffd23f', [0, 0.12, 0]).add(cil(0.62, 0.07, 22), c, [0, 0, 0], 1, null, o);
  else if (t === 4) { B.add(turned([[0.36, -0.04], [0.43, -0.04], [0.45, 0.3], [0.38, 0.3]], 20), c, [0, 0, 0], 1, null, o); for (let k = 0; k < 6; k++) { const a = k * 1.0472; B.add(new THREE.ConeGeometry(0.13, 0.3, 8), c, [Math.sin(a) * 0.4, 0.4, Math.cos(a) * 0.4], 1, null, o).add(D.dot, k % 2 ? '#ff4d6d' : '#3fc8ff', [Math.sin(a) * 0.4, 0.58, Math.cos(a) * 0.4], 0.07); } }
  else if (t === 5) { B.add(cil(0.38, 0.34), c, [0, 0.12, 0], 1, null, o); for (let k = 0; k < 5; k++) { const a = k * 1.2566; B.add(D.ball, c, [Math.sin(a) * 0.27, 0.44, Math.cos(a) * 0.27], 0.26, null, o); } B.add(D.ball, c, [0, 0.56, 0], 0.28, null, o); }
  else if (t === 6) B.add(cil(0.82, 0.06, 24), c, [0, -0.02, 0], 1, null, o).add(sem(0.42, 0.86), c, [0, 0, 0], 1, null, o).add(cil(0.435, 0.12, 20), '#ff4d6d', [0, 0.07, 0]);
  else { const f = new THREE.Shape(); f.moveTo(-0.86, -0.1); f.quadraticCurveTo(-0.5, 0.18, -0.34, 0.44); f.quadraticCurveTo(0, 0.82, 0.34, 0.44); f.quadraticCurveTo(0.5, 0.18, 0.86, -0.1); f.quadraticCurveTo(0, 0.1, -0.86, -0.1); const g = new THREE.ExtrudeGeometry(f, { depth: 0.12, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.035, bevelSegments: 1, curveSegments: 8 }); B.add(g, c, [0, 0, 0.14], 1, [-0.12, 0, 0], o).add(g, c, [0, 0, -0.28], 1, [0.06, 0, 0], o).add(sem(0.44, 0.8), c, [0, -0.02, 0], 1, null, o).add(D.ball, '#ffffff', [0, 0.34, 0.32], [0.15, 0.14, 0.05]).add(D.dot, '#1d1b3a', [-0.055, 0.35, 0.365], 0.036).add(D.dot, '#1d1b3a', [0.055, 0.35, 0.365], 0.036).add(D.ball, '#ffffff', [0, 0.22, 0.34], [0.24, 0.035, 0.03]); }
}

export async function play(stage, info) {
  css(); estilos();
  const { mg } = info, S = stage.scene, PILAS = mg.vr === 1, ESP = info.espejo, DE = !!info.dedo, lv = nivel(info), world = new THREE.Group(), clock = { value: 0 }, splat = splats(stage), let3 = letreros(stage, world), SOLO = mg.tm[0][0], NC = mg.tm[1].length, NN = (NOR[NC] || 4) - (PILAS ? 1 : 0);
  stage.dentro = true; S.background = new THREE.Color('#2a1650'); S.add(world);
  // ---------- La sala de juegos, borrosa, detrás de la máquina ----------
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(44, 20), skin(paint(1100, 500, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#241046'); g.addColorStop(0.55, '#4a1f7a'); g.addColorStop(1, '#2a1458'); c.fillStyle = g; c.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { const x = (i * 173) % w, y = 60 + ((i * 97) % 360), r = 9 + ((i * 31) % 26); c.globalAlpha = 0.16 + (i % 5) * 0.05; c.fillStyle = ['#ff5fa8', '#ffd23f', '#5ad1ff', '#7dff9a', '#ff9a4a'][i % 5]; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } c.globalAlpha = 1; }))); m.position.set(0, 2.6, -13); world.add(m); }
  // ---------- La máquina: suelo acolchado, paredes de cristal, raíles, marco con bombillas y el agujero de los premios ----------
  { const W = 14, H = 8.4, m = new THREE.Mesh(new THREE.PlaneGeometry(W, H).rotateX(-Math.PI / 2), skin(paint(1400, 840, (c, w, h) => {
    c.fillStyle = '#ff8fc6'; c.fillRect(0, 0, w, h); const q = 70; for (let y = -1; y < h / q + 1; y++) for (let x = -1; x < w / q + 1; x++) { const px = x * q + (y % 2 ? q / 2 : 0), py = y * q * 0.5 * 2; const g = c.createRadialGradient(px + q / 2, py + q / 2 - 8, 4, px + q / 2, py + q / 2, q * 0.72); g.addColorStop(0, (x + y) % 2 ? '#ffb8dc' : '#ffa6d2'); g.addColorStop(1, (x + y) % 2 ? '#ff93c8' : '#ff84be'); c.fillStyle = g; c.beginPath(); c.moveTo(px + q / 2, py - q * 0.12); c.lineTo(px + q * 1.12, py + q / 2); c.lineTo(px + q / 2, py + q * 1.12); c.lineTo(px - q * 0.12, py + q / 2); c.fill(); }
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 3; c.setLineDash([9, 8]); for (let i = -12; i < 40; i++) { c.beginPath(); c.moveTo(i * q, 0); c.lineTo(i * q + h, h); c.moveTo(i * q + h, 0); c.lineTo(i * q, h); c.stroke(); } c.setLineDash([]);
    const px = ((HUE[0] + W / 2) / W) * w, pz = ((HUE[1] + 0.2 + H / 2) / H) * h; c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(px, pz, 142, 0, 7); c.fill(); c.fillStyle = '#1d1b3a'; for (let i = 0; i < 16; i++) { c.beginPath(); c.moveTo(px, pz); c.arc(px, pz, 142, (i / 16) * 6.283, ((i + 0.5) / 16) * 6.283); c.fill(); } c.fillStyle = '#140d2c'; c.beginPath(); c.arc(px, pz, 112, 0, 7); c.fill();
  }))); m.position.set(0, 0, 0.2); world.add(m); }
  const BOM = [], bom = (x, y, z) => BOM.push([x, y, z]); let marq = null;
  { const B = bag(SOL), R = '#ff4d6d', RO = '#c92d50', AM = '#ffd23f';
    // Pared del fondo: rayos, estrellas y un festón de bombillas
    const f = new THREE.Mesh(new THREE.PlaneGeometry(14, 1.9), skin(paint(1400, 190, (c, w, h) => { c.fillStyle = '#7a3cf0'; c.fillRect(0, 0, w, h); c.fillStyle = '#9260ff'; for (let i = 0; i < 24; i += 2) { const a = Math.PI + (i / 24) * Math.PI, b = Math.PI + ((i + 1) / 24) * Math.PI; c.beginPath(); c.moveTo(w / 2, h + 60); c.lineTo(w / 2 + Math.cos(a) * 1600, h + 60 + Math.sin(a) * 1600); c.lineTo(w / 2 + Math.cos(b) * 1600, h + 60 + Math.sin(b) * 1600); c.fill(); } c.fillStyle = AM; for (let i = 0; i < 11; i++) { const x = 70 + i * 126, y = i % 2 ? 62 : 116, r = i % 2 ? 20 : 27; c.beginPath(); for (let k = 0; k < 10; k++) { const a = k * 0.6283 - 1.5708, q = k % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill(); } }))); f.position.set(0, 0.95, Z0 - 0.95); world.add(f);
    B.add(cbox(14.3, 0.26, 0.4, 0.06), R, [0, 1.96, Z0 - 0.95], 1, null, { low: RO }); for (let i = 0; i < 19; i++) bom(-6.75 + i * 0.75, 1.96, Z0 - 0.72);
    // Mueble, postes y marquesina
    B.add(cbox(15.2, 2.2, 0.7, 0.12), R, [0, -1.18, 4.5], 1, null, { low: RO }).add(cbox(15.2, 0.24, 0.9, 0.06), AM, [0, 0, 4.5], 1, null, { low: '#d99a1e' }); for (const s of [-1, 1]) { B.add(cbox(0.7, 12, 0.7, 0.1), R, [s * 7.25, 5.2, 4.5], 1, null, { low: RO }).add(cbox(0.5, 9, 0.5, 0.1), RO, [s * 7.05, 3.7, Z0 - 1.05]).add(cbox(0.4, 0.3, 8.6, 0.06), R, [s * 7.05, 0.02, 0.4], 1, null, { low: RO }).add(cbox(0.36, 0.34, 8.6, 0.06), R, [s * 7.05, YV + 0.35, 0.4], 1, null, { low: RO }); for (let i = 0; i < 14; i++) bom(s * 7.25, 0.6 + i * 0.72, 4.92); }
    const Q = bag(SOL); Q.add(D.cyl, '#dfe6f5', [0, YV + 0.12, Z1 + 0.7], [0.09, 13.9, 0.09], [0, 0, Math.PI / 2], { low: '#8b93b0' }).add(cbox(15.2, 1.05, 0.7, 0.14), R, [0, 7.86, 4.5], 1, null, { low: RO }).add(cbox(15.2, 0.18, 0.86, 0.05), AM, [0, 7.28, 4.5]); marq = suelta(Q.mesh({ ink: 0.0032 })) || marq; world.add(marq); for (let i = 0; i < 20; i++) bom(-6.9 + i * 0.726, 7.68, 4.93);
    // Bolas de colores en las esquinas y contra las paredes
    for (let i = 0; i < 74; i++) { const u = (i * 0.618) % 1, l = i % 4, x = l < 2 ? (l ? 6.45 : -6.45) + (u - 0.5) * 0.3 : -6.3 + u * 12.6, z = l < 2 ? Z0 - 0.4 + ((i * 0.37) % 1) * 5.4 : Z0 - 0.55 - (i % 3) * 0.08, r = 0.17 + (i % 3) * 0.035; if (Math.hypot(x - HUE[0], z - HUE[1]) < 2) continue; B.add(D.ball, ['#ffd23f', '#3fc8ff', '#7be26a', '#ff6f61', '#b98cff', '#ffffff'][i % 6], [x, r * 0.8 + (i % 7 === 0 ? 0.24 : 0), z], r); }
    // El agujero de los premios, con su barandilla de cristal, y la trampilla de fuera
    B.add(turned([[RH - 0.02, 0], [RH + 0.1, 0], [RH + 0.1, 0.16], [RH - 0.02, 0.16]], 30), AM, [HUE[0], 0, HUE[1]], 1, null, { low: '#d99a1e' }).add(turned([[RH + 0.02, 0.7], [RH + 0.09, 0.7], [RH + 0.09, 0.79], [RH + 0.02, 0.79]], 30), '#ffffff', [HUE[0], 0, HUE[1]]).add(cbox(2.1, 1.05, 0.16, 0.08), '#2a1650', [HUE[0], -1.1, 4.88]).add(cbox(2.3, 0.16, 0.2, 0.05), AM, [HUE[0], -0.5, 4.9]);
    // Raíles
    B.add(D.cyl, '#dfe6f5', [0, YV + 0.12, Z0 - 0.5], [0.09, 13.9, 0.09], [0, 0, Math.PI / 2], { low: '#8b93b0' });
    world.add(B.mesh({ ink: 0.0032 })); }
  { const v = (g, x, y, z, ry, o) => { const m = new THREE.Mesh(g, lisa('#cfeeff', o)); m.position.set(x, y, z); m.rotation.y = ry; m.renderOrder = 3; world.add(m); return m; }; v(new THREE.PlaneGeometry(8.4, 6.4), -7, 3.2, 0.3, Math.PI / 2, 0.09); v(new THREE.PlaneGeometry(8.4, 6.4), 7, 3.2, 0.3, -Math.PI / 2, 0.09); v(new THREE.PlaneGeometry(14, 4.4), 0, 4.2, Z0 - 1, 0, 0.07); const bar = new THREE.Mesh(new THREE.CylinderGeometry(RH + 0.05, RH + 0.05, 0.6, 30, 1, true), lisa('#cfeeff', 0.3)); bar.position.set(HUE[0], 0.42, HUE[1]); bar.renderOrder = 3; world.add(bar);
    for (const [x, w] of [[-3.4, 1.1], [-1.9, 0.4], [4.2, 0.7]]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([x, 0.1, 0, x + w, 0.1, 0, x + w + 2.4, 6.5, 0, x, 0.1, 0, x + w + 2.4, 6.5, 0, x + 2.4, 6.5, 0], 3)); const m = new THREE.Mesh(g, lisa('#ffffff', 0.055)); m.position.z = 4.3; m.renderOrder = 4; world.add(m); } }
  const bombM = new THREE.InstancedMesh(D.dot, lisa('#ffffff'), BOM.length), bCol = [new THREE.Color('#fff3b0'), new THREE.Color('#ffb52a')], MA = new THREE.Matrix4(); const luces = (d) => { BOM.forEach(([x, y, z], i) => bombM.setMatrixAt(i, MA.makeScale(0.13, 0.13, 0.13).setPosition(x, y + (z === 4.93 ? d : 0), z))); bombM.instanceMatrix.needsUpdate = true; marq.position.y = d; }; luces(0); bombM.frustumCulled = false; world.add(bombM); let bomT = -1;
  world.add(motes(clock, { n: 16, box: [-6.5, 6.5, 0.5, 6, -3, 4], vel: [0.05, 0.06, 0], cols: ['#ffffff', '#ffd6f4', '#fff1c9'], alpha: 0.7 }));
  // ---------- El gancho ----------
  const viga = new THREE.Group(), carro = new THREE.Group(), gan = new THREE.Group(), cable = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 8).translate(0, -0.5, 0), lisa('#3a3f5c')), dedos = [];
  { const V = bag(SOL); V.add(cbox(0.3, 0.2, 7.2, 0.05), '#ffd23f', [0, YV + 0.12, 0.2], 1, null, { low: '#d99a1e' }); viga.add(V.mesh({ ink: 0.0032 })); const C = bag(SOL); C.add(cbox(0.95, 0.42, 0.8, 0.1), '#3f8cff', [0, YV - 0.1, 0], 1, null, { low: '#2a5fb8' }).add(D.cyl, '#dfe6f5', [0, YV - 0.36, 0], [0.16, 0.16, 0.16]); carro.add(C.mesh({ ink: 0.0032 }));
    const H = bag(SOL); H.add(turned([[0, 0.34], [0.16, 0.34], [0.2, 0.2], [0.4, 0.1], [0.44, -0.08], [0.3, -0.2], [0, -0.22]], 18), '#eef2fb', [0, 0, 0], 1, null, { low: '#8b93b0' }).add(D.ball, '#ff4d6d', [0, 0.36, 0], 0.13).add(new THREE.TorusGeometry(0.42, 0.05, 6, 20).rotateX(Math.PI / 2), '#ffd23f', [0, 0.02, 0]); gan.add(H.mesh({ ink: 0.0034 }));
    for (let i = 0; i < 3; i++) { const g = new THREE.Group(), p = new THREE.Group(), Q = bag(SOL); Q.add(cbox(0.17, 0.66, 0.13, 0.05), '#dfe6f5', [0, -0.26, 0.2], 1, [-0.75, 0, 0], { low: '#8b93b0' }).add(D.ball, '#ffd23f', [0, -0.5, 0.45], 0.12).add(cbox(0.16, 0.74, 0.12, 0.05), '#eef2fb', [0, -0.84, 0.4], 1, [0.18, 0, 0], { low: '#8b93b0' }).add(cbox(0.2, 0.12, 0.3, 0.04), '#ff4d6d', [0, -1.2, 0.27], 1, [0.2, 0, 0]); p.add(Q.mesh({ ink: 0.0034 })); p.position.set(0, -0.06, 0.24); g.rotation.y = (i * Math.PI * 2) / 3 + Math.PI; g.add(p); gan.add(g); dedos.push(p); }
    world.add(viga, carro, cable, gan); }
  const mrA = new THREE.Mesh(aro(0.8, 0.95), lisa('#ffffff', 0.9)), mrD = new THREE.Mesh(disco, lisa('#1d1b3a', 0.28)); mrA.position.y = 0.045; mrD.position.y = 0.04; world.add(mrA, mrD);
  // ---------- Los peluches: todos iguales. Cada uno es un cuerpo, dos brazos y el gorro que lleve ----------
  const moldes = new THREE.Group(), molde = (f, ink = 0.0036) => { const B = bag(SOL); f(B); const m = suelta(B.mesh({ ink })); moldes.add(m); return m; }; moldes.visible = false; world.add(moldes);   // (los moldes cuelgan de la escena para que se liberen al acabar)
  const PI = '#b0703d', PO = '#7f4c28', CR = '#f8e6c8', RS = '#ffb3cf';
  const mCu = molde((B) => {
    B.add(D.ball, PI, [0, 0.74, 0], [0.62, 0.67, 0.57], null, { low: PO }).add(D.ball, CR, [0, 0.5, 0.2], [0.43, 0.38, 0.42], null, { low: '#dcc096' });
    for (const s of [-1, 1]) B.add(D.ball, PI, [s * 0.47, 1.22, -0.02], 0.19, null, { low: PO }).add(D.ball, RS, [s * 0.48, 1.22, 0.11], [0.11, 0.11, 0.08]).add(D.ball, '#1d1b3a', [s * 0.22, 1.0, 0.475], [0.09, 0.1, 0.07]).add(D.dot, '#ffffff', [s * 0.22 + 0.03, 1.04, 0.54], 0.032).add(D.ball, '#ff9ab4', [s * 0.38, 0.84, 0.43], [0.09, 0.06, 0.05]).add(D.ball, PO, [s * 0.27, 0.13, 0.2], [0.21, 0.15, 0.28]).add(D.ball, RS, [s * 0.27, 0.15, 0.43], [0.12, 0.1, 0.06]);
    B.add(D.ball, CR, [0, 0.85, 0.5], [0.2, 0.14, 0.13]).add(D.ball, '#1d1b3a', [0, 0.91, 0.615], [0.065, 0.05, 0.04]); for (let i = 0; i < 4; i++) B.add(D.box, '#a98250', [0, 0.28 + i * 0.13, 0.52 + [0.035, 0.085, 0.085, 0.04][i]], [0.025, 0.07, 0.02]); B.add(cbox(0.05, 0.2, 0.16, 0.02), '#ffffff', [0.6, 0.52, 0.1]).add(D.box, '#ff4d6d', [0.628, 0.52, 0.1], [0.02, 0.1, 0.08]);
  }), mBr = molde((B) => B.add(D.ball, PI, [0, -0.28, 0], [0.18, 0.38, 0.18], null, { low: PO }).add(D.ball, CR, [0, -0.6, 0.01], [0.2, 0.18, 0.2])), mGo = GOR.map((_, i) => molde((B) => gorro(B, i)));
  const peluche = () => { const g = new THREE.Group(), c = mCu.clone(), b = [mBr.clone(), mBr.clone()], h = mGo[0].clone(); b.forEach((o, i) => o.position.set(i ? 0.5 : -0.5, 0.92, 0.05)); h.position.set(0, 1.36, -0.01); h.visible = false; g.add(c, ...b, h); g.rotation.order = 'YXZ'; world.add(g); return { g, b, h, hi: -1, br: [0.42, 0.42] }; };
  const rig = figuras(stage, info, world, 0.8), byPid = new Map(rig.map((r) => [r.p.id, r])), jefe = byPid.get(SOLO), cor = rig.filter((r) => r !== jefe), mu = [];
  cor.forEach((r, ti) => { Object.assign(r, { ti, mm: peluche(), co: 0 }); mu.push(r); r.sh.visible = false; }); for (let i = 0; i < NN; i++) mu.push({ co: 1, mm: peluche(), x: 0, y: 0, z: 0, vx: 0, vz: 0 });
  const som = new THREE.InstancedMesh(disco, lisa('#5a1f4a', 0.3), mu.length); som.frustumCulled = false; som.instanceMatrix.setUsage(THREE.DynamicDrawUsage); world.add(som);
  // Los cojines, el brillo de los que están libres y los puestos de gorros
  { const m = molde((B) => B.add(turned([[0, 0], [0.7, 0], [0.76, 0.02], [0.74, 0.06], [0.6, 0.11], [0, 0.11]], 28), '#8f63ff', [0, 0, 0], 1, null, { low: '#6a3fd0' }).add(turned([[0.57, 0.09], [0.65, 0.085], [0.65, 0.112], [0.57, 0.125]], 28), '#c9b3ff', [0, 0, 0])), c = new THREE.InstancedMesh(m.geometry, m.material, COJ.length); COJ.forEach(([x, z], i) => c.setMatrixAt(i, MA.makeTranslation(x, 0, z))); c.frustumCulled = false; world.add(c); }
  const lib = new THREE.InstancedMesh(aro(0.8, 1), lisa('#ffe14d', 1), COJ.length); lib.frustumCulled = false; lib.visible = false; world.add(lib);
  const pues = PUE.map(([x, z]) => { const g = new THREE.Group(), b = molde((B) => B.add(turned([[0, 0], [0.52, 0], [0.48, 0.14], [0.42, 0.2], [0, 0.2]], 22), '#ffffff', [0, 0, 0], 1, null, { low: '#b9c0dc' }).add(turned([[0.49, 0.05], [0.54, 0.05], [0.535, 0.1], [0.49, 0.1]], 22), '#ffd23f', [0, 0, 0])), h = mGo[0].clone(); g.add(b, h); g.position.set(x, 0, z); g.visible = false; world.add(g); return { g, h, k: 0 }; });
  // Quien va solo, en grande, detrás del cristal
  jefe.a.scale.setScalar(3.3); jefe.a.position.set(0, -2.5, -8.4); jefe.sh.visible = false; jefe.tag.visible = false;
  // A oscuras: negro para quien lleva el gancho (con el cartel de cómo van hoy los peluches) y penumbra para quien se esconde
  const nove = document.createElement('div'); nove.className = 've gnn'; nove.innerHTML = '<div class="gnp"><b></b><svg viewBox="-36 -62 72 66" aria-hidden="true"></svg><span></span><i></i></div>'; stage.canvas.after(nove); const cart = nove.firstChild, [cB, cS, cT, cN] = cart.children; cart.hidden = true;
  const G = { x: 0, z: 0, vx: 0, vz: 0, e: 0, t: 0, y: YR, ab: 0.5, pr: null, ob: null, va: null, mi: 0, al: 0, ale: 0 }, T = { r: 0, f: 0, t: 0, d: 10, g: 0, p: 0, ca: 0, cq: 0, ha: 9, pu: [-1, -1, -1, -1], bip: 9, lz: 9 }, avisa = aviso(stage); let finT = 0;
  // Señal de «esta es la tuya»: en el móvil de cada cual (y, más discreta, la de las demás personas). En la pantalla solo si el gancho lo lleva un bot, que no mira
  const senal = (r, yo) => { const g = new THREE.Group(); g.add(new THREE.Mesh(aro(0.68, 0.9), lisa('#ffffff', 0.95)), new THREE.Mesh(aro(0.73, 0.85), lisa(r.p.co, 1))); g.children[0].position.y = 0.125; g.children[1].position.y = 0.13; if (yo) { const B = bag(SOL); B.add(D.cone, r.p.co, [0, 0, 0], [0.32, 0.5, 0.32], [Math.PI, 0, 0]); g.add(suelta(B.mesh({ ink: 0.0036 }))); } g.visible = false; world.add(g); return g; };
  if (ESP) { if (ESP.yo !== SOLO) for (const r of cor) r.se = senal(r, r.p.id === ESP.yo); } else if (jefe.p.bot && !DE) for (const r of cor) if (!r.p.bot) r.se = senal(r, true);
  camara(stage, 1.62, 8.9, 13.7, [0, 1.95, -0.6], 1, 1.9); { const cam = stage.onResize; if (!ESP && cam) { stage.onResize = (a) => { cam(a); luces(a < 1 ? 2.9 : 0); }; stage.onResize((stage.w || 3) / (stage.h || 2)); } }
  const quedan = () => cor.filter((r) => r.alive).length, negro = () => (ESP ? ESP.yo === SOLO : DE ? T.r < 2 : !jefe.p.bot && !cor.some((r) => r.ciego));
  const J = {
    id: 'gancho', world, rig, T: 150, sinT: true, clock, ms: 80, titulo: PILAS ? '¡Peluches a pilas!' : 'La máquina del gancho', sub: 'Disfrazaos de peluche', ayuda: 'A oscuras, copiad a los peluches · Con la luz, ¡sin moverse!', ya: '¡A la máquina!',
    prepara() {
      Object.assign(G, { x: 0, z: 0, vx: 0, vz: 0, e: 0, t: 0, y: YR, ab: 0.5, pr: null, ob: null, va: null, mi: 1, al: 0, ale: 0 }); Object.assign(T, { r: 0, f: 3, t: 0, d: 10, g: -1, p: 0, ca: 0, cq: 0, ha: 9, pu: [-1, -1, -1, -1], bip: 9, lz: 9 }); finT = 0; nove.style.opacity = 0; cart.hidden = true; jefe.ix = jefe.iz = 0; jefe.want = -1;
      let k = 0; mu.forEach((q, i) => { const c = q.co ? k++ : -1, [x, z] = q.co ? COJ[c] : [(i - (NC - 1) / 2) * 2.1, 2.3]; Object.assign(q, { x, z, y: 0, vx: 0, vz: 0, ix: 0, iz: 0, ag: 0, cj: c, go: -1, po: 0, mv: 0, k: 0, paso: 0, cy: 0, cv: 0, apl: 0, hu: 0, fue: 0, tem: 0, tic: 0, sos: 0, h0: 1, gi: 1, pil: 99, x0: x, z0: z, x1: x, z1: z }); });
      cor.forEach((r) => { Object.assign(r, { alive: true, want: -1, qt: 0, b: null, ax: 0, az: 0, pes: 0 }); r.a.rotation.set(0, 0, 0); r.a.scale.setScalar(0.8); });
    },
    marca: () => [`${NC - quedan()}/${NC}`, pips(quedan(), NC)], lider: () => [], reloj: () => (T.r && T.f < 2 ? `${Math.max(0, Math.ceil(T.t))} s` : `Ronda ${Math.max(1, T.r)}/${RON}`), acaba: () => finT > 0 && J.E.t() > finT, valor: (id) => { const v = quedan(); return id === SOLO ? (v ? 0 : 1) : v ? 1 : 0; },
    vivo: () => ({ gr: [T.r, T.f, Math.round(T.t * 10), T.g, T.p, T.ha < 1.8 ? T.cq : 0, ...T.pu], gv: cor.map((r) => [r.p.id, r.alive ? 1 : 0, (r.go >= 0 && r.go === T.g ? 1 : 0) + (r.po === T.p ? 2 : 0) + (r.cj >= 0 ? 4 : 0)]), gl: [r2(G.x), r2(G.z), G.e, Math.round(G.t * 100), G.pr ? mu.indexOf(G.pr) : -1, G.ob ? mu.indexOf(G.ob) : -1], gm: mu.flatMap((q) => [r2(q.x), r2(q.z), Math.round(q.ag * 10), q.go, q.po, (q.mv ? 1 : 0) + (q.fue ? 2 : 0) + (q.hu ? 4 : 0) + (q.tic > 0 ? 8 : 0) + (q.gi < 1 ? 16 : 0), r2(q.y), Math.round(q.tem * 20)]) }),
    final: () => { const n = quedan(); return n ? { big: '¡Vaya disfraz!', sub: n === 1 ? 'Queda alguien en la máquina' : `Quedan ${n} en la máquina` } : { big: `¡${jefe.p.nm} gana!`, sub: 'Ha pescado a todo el mundo' }; }, sim, pinta, quita: () => { nove.remove(); avisa(''); },
    cierre: async () => { nove.style.opacity = 0; avisa(''); const t0 = performance.now(); while (stage.alive && performance.now() - t0 < 500) await new Promise((r) => requestAnimationFrame(r)); },
  };
  info.input = (pid, mi) => { const r = byPid.get(pid); if (!r || r.p.bot) return; if (mi?.k === 'gv') r.ciego = true; else if (mi?.k === 'gx') leeMando(r, mi); }; info.onSeat = (pid) => { const r = byPid.get(pid); if (r) { r.ix = r.iz = 0; r.jn = null; } };
  // ---------- Las rondas ----------
  function ronda() {
    T.r++; T.f = 0; T.t = T.d = DE ? (T.r < 2 ? 3.4 : 9) : OSC[Math.min(RON, T.r) - 1]; T.bip = 9; T.ha = 9; Object.assign(G, { e: 0, t: 0, pr: null, ob: null, va: null, al: 0 });
    // Los gorros que hay para elegir: al principio, todos distintos; en las dos últimas rondas, dos gorros en dos colores cada uno
    const dos = baraja([[0, 1], [2, 3], [4, 5]]), fam = T.r >= 4 ? [...dos[0], ...dos[1]] : baraja([uno([0, 1]), uno([2, 3]), uno([4, 5]), 6, 7, 8, 9, 10]).slice(0, T.r > 2 ? 4 : 3); while (fam.length < PUE.length) fam.push(-1); T.pu = baraja(fam); T.g = uno(T.pu.filter((h) => h >= 0)); T.p = uno([1, 2, 3, 4].filter((p) => p !== T.p));
    T.cq = DE ? 0 : [0, 0, 1, 2, 3][T.r - 1] || 0; T.ca = T.cq ? T.d * 0.54 : 0;   // a mitad del apagón, los peluches cambian de postura (1), de gorro (2) o de las dos cosas (3)
    const L = baraja(COJ.map((_, i) => i)); mu.forEach((q) => { Object.assign(q, { go: -1, tem: 0, tic: 0, sos: 0, mv: 0, cb: 0, cam: 0 }); if (q.fue) { q.cj = -1; return; } if (q.co) { q.cj = L.pop(); Object.assign(q, { x0: q.x, z0: q.z, x1: COJ[q.cj][0], z1: COJ[q.cj][1], h0: -rand(0, 0.55), po: 0 }); } else { q.po = 0; q.qt = 0; q.cj = -1; q.want = -1; } });
    for (const r of cor) if (r.p.bot && r.alive) plan(r); sfx.fall?.(); tone(220, 0.4, 'sawtooth', 0.08, 0, 60); J.envia?.(true);
  }
  function cambia() { T.ca = 0; T.ha = 0; if (T.cq & 1) T.p = uno([1, 2, 3, 4].filter((p) => p !== T.p)); if (T.cq & 2) T.g = uno(T.pu.filter((h) => h >= 0 && h !== T.g)); for (const q of mu) if (q.co && !q.fue) q.gi = 0; for (const r of cor) if (r.p.bot && r.alive && Math.random() > [0.16, 0.06, 0.02][lv(r.p)]) plan(r, 0.5); tone(660, 0.09, 'triangle', 0.12); tone(880, 0.12, 'triangle', 0.12, 0.1); J.envia?.(true); }
  function luz() {
    T.f = 1; T.t = T.d = DE ? 7 : LUZ; T.lz = 0; G.mi = DE ? 0.9 : rand(1.5, 3.2); jefe.want = -1; for (const r of cor) { r.ix = r.iz = r.vx = r.vz = 0; r.mv = 0; r.want = -1; r.tem = r.alive ? clamp(1.15 - r.qt / 0.9, 0, 1) : 0; }
    if (PILAS) { const l = mu.filter((q) => q.co && !q.fue); l.forEach((q) => { q.pil = rand(0.6, 7); }); const q = uno(l); if (q) q.cam = rand(0.9, 3.6); } tone(1200, 0.03, 'square', 0.12); tone(523, 0.3, 'triangle', 0.12, 0.05); tone(784, 0.34, 'triangle', 0.1, 0.05); J.envia?.(true);
  }
  const listos = () => cor.every((r) => !r.alive || (r.go === T.g && r.po === T.p && r.cj >= 0 && r.qt > 0.8));
  const libre = (i, r) => !mu.some((q) => q !== r && !q.fue && q.cj === i);
  // Lo que se ve al descubrir qué ha pescado (también en los móviles)
  function revela(q) { const y = G.y - YB + 1; if (!ESP) { avisa(q.co ? 'Era un peluche…' : `¡Era ${q.p.nm}!`); T.q = 2; } if (q.co) { if (ESP) let3.pon('Era un peluche…', G.x, 4.2, G.z, '#ffffff', 1.05); splat(G.x, y, G.z, '#ffffff', 12, 0.9); sfx.boing(); } else { q.pes = 1; G.ale = 1.9; if (ESP) let3.pon('¡Te pillé!', G.x, 4.2, G.z, '#ffd23f', 1.35); splat(G.x, y, G.z, PI, 14, 1); splat(G.x, y, G.z, '#ffffff', 8, 0.9); sfx.steal?.(); } }
  const caer = (q) => { q.cy = Math.max(0.05, G.y - YB); q.cv = 0; q.hu = 1; if (G.pr === q) G.pr = null; if (!ESP) { sfx.swish(); if (!q.co) [659, 784, 988, 1319].forEach((f, i) => tone(f, 0.11, 'triangle', 0.13, 0.12 + i * 0.07)); } };
  // ---------- Bots ----------
  // Qué va a copiar bien cada uno y qué no
  function plan(r, tras = 0) { const L = DE ? 2 : lv(r.p), mal = DE ? T.r < 2 && r === cor[NC - 1] : Math.random() < ([0.28, 0.14, 0.07][L] + (T.r - 1) * 0.01) * (tras ? 0.6 : 1), q = mal ? (DE ? 0 : Math.floor(rand(0, 3))) : -1, otros = T.pu.filter((h) => h >= 0 && h !== T.g); r.b = { L, t: tras + rand(0.3, 1) * [1.5, 1.1, 0.7][L] * (DE ? 0.3 : 1) + (q === 2 ? T.t * 0.42 : 0), g: q === 0 ? uno(otros) : T.g, p: q === 1 ? (T.p + 1 + Math.floor(rand(0, 4))) % 5 : T.p, c: -1, tp: rand(0.1, 0.9) }; }
  function copia(r, dt) {
    const b = r.b; r.ix = r.iz = 0; if (T.f || !b || (b.t -= dt) > 0) return; if (r.po !== b.p && (b.tp -= dt) <= 0) { b.tp = rand(0.24, 0.42) * [1.5, 1.15, 0.9][b.L]; r.want = performance.now(); }
    let d, fin = 0; if (r.go !== b.g) { d = PUE[T.pu.indexOf(b.g)]; if (!d) { b.g = T.g; return; } } else { if (b.c < 0 || !libre(b.c, r)) { let m = 1e9; b.c = -1; COJ.forEach(([x, z], i) => { const e = Math.hypot(x - r.x, z - r.z); if (e < m && libre(i, r) && !cor.some((o) => o !== r && o.alive && o.b?.c === i)) { m = e; b.c = i; } }); } if (b.c < 0) return; d = COJ[b.c]; fin = 1; }
    const dx = d[0] - r.x, dz = d[1] - r.z, l = Math.hypot(dx, dz); if (fin && l < 0.55) return; let ux = dx / (l || 1), uz = dz / (l || 1);
    for (const [x, z, an] of [...mu.filter((o) => o !== r && !o.fue && (o.co || o.cj >= 0)).map((o) => [o.x, o.z, 1]), [HUE[0], HUE[1], RH + 0.55], ...PUE.filter((_, i) => T.pu[i] >= 0 && T.pu[i] !== b.g).map(([x, z]) => [x, z, 0.95])]) { const ax = x - r.x, az = z - r.z, al = ax * ux + az * uz, la = ax * uz - az * ux; if (al > 0 && al < 1.8 && al < l && Math.abs(la) < an) { const s = la > 0 ? -1 : 1, w = 1.15 * (1 - al / 2.4), vx = ux; ux += uz * s * w; uz -= vx * s * w; const h = Math.hypot(ux, uz) || 1; ux /= h; uz /= h; } } r.ix = ux; r.iz = uz;
  }
  // El gancho de un bot mira un rato, se queda con quien más se le nota y baja. Si no nota nada, al azar
  const comun = (k) => { const m = new Map(); for (const q of mu) if (!q.fue) m.set(q[k], (m.get(q[k]) || 0) + 1); return [...m].sort((a, b) => b[1] - a[1])[0][0]; };
  function pesca(dt) {
    jefe.ix = jefe.iz = 0; if (T.f !== 1 || G.e) return; const L = DE ? 2 : lv(jefe.p); for (const q of mu) if (!q.fue && (q.tem > 0.15 || q.tic > 0)) q.sos = Math.min(1, q.sos + dt * [0.8, 1.4, 2.4][L]); if ((G.mi -= dt) > 0) return;
    if (!G.va) { const l = mu.filter((q) => !q.fue), g = comun('go'), p = comun('po'), ve = DE ? 1 : [0.55, 0.78, 0.94][L]; G.al = 0; G.va = DE && T.r > 1 ? l.find((q) => q.co) || l[0] : l.map((q) => { let v = rand(0, 0.2); const f = (si, k = 1) => { if (si && Math.random() < ve * k) v++; }; f(q.go !== g, q.go >= 0 && g >= 0 && GOR[q.go][0] === GOR[g][0] ? 0.8 : 1); f(q.po !== p && !(q.cb && Math.random() < ve), q.po + p === 3 ? 0.8 : 1); f(COJ.every(([x, z]) => Math.hypot(x - q.x, z - q.z) > 0.35)); f(q.sos > 0.35, PILAS ? 0.3 : 1); return { q, v }; }).sort((a, b) => b.v - a.v)[0].q; }
    const q = G.va, dx = q.x - G.x, dz = q.z - G.z, d = Math.hypot(dx, dz); if (d > 0.12) { const m = Math.min(1, d * 1.5) * [0.72, 0.85, 1][L]; jefe.ix = (dx / d) * m; jefe.iz = (dz / d) * m; } if (d < 0.35 && (G.al += dt) > [0.55, 0.4, 0.25][L]) { G.al = 0; jefe.want = performance.now(); }
  }
  // ---------- En los móviles: la misma máquina ----------
  if (ESP) {
    const Z = 0.095; J.recibe = (l) => {
      if (l.gr) { const [r, f, t, g, p, cq, ...pu] = l.gr; if (f === 1 && T.f === 0) T.lz = 0; Object.assign(T, { r, f, t: t / 10, g, p, pu }); T.ha = cq ? 0 : 9; T.cq = cq; }
      if (l.gm) mu.forEach((q, i) => { const o = i * 8, a = l.gm; if (a[o] === undefined) return; hacia(q, lee(a[o]), lee(a[o + 1]), lee(a[o + 6]), Z); q.ag = a[o + 2] / 10; if (q.go !== a[o + 3] || q.po !== a[o + 4]) q.apl = 1; q.go = a[o + 3]; q.po = a[o + 4]; const m = a[o + 5]; q.mv = m & 1; q.tic = m & 8 ? 0.2 : 0; if (m & 16 && q.gi >= 1) q.gi = 0; q.tem = a[o + 7] / 20; if (!(m & 2)) q.fue = 0; else if (!q.hu) q.fue = 1; if (m & 4 && !q.hu && !q.fue) caer(q); });
      if (l.gl) { const [x, z, e, t, i, ob] = l.gl; hacia(G, lee(x), lee(z), 0, Z); G.pr = i < 0 ? null : mu[i]; G.ob = ob < 0 ? null : mu[ob]; if (e !== G.e) { if (e === 5 && G.pr) revela(G.pr); G.e = e; G.t = t / 100; } } for (const [id, v] of l.gv || []) { const r = byPid.get(id); if (r) r.alive = !!v; }
    };
    // Mi peluche va un pelín por delante de lo que cuenta la pantalla, hacia donde apunta la palanca: así no parece que responda tarde
    J.sigue = (dt) => { const yo = byPid.get(ESP.yo), [mx, mz] = T.f === 0 && yo?.alive && ESP.mando ? ESP.mando() : [0, 0]; for (const q of mu) { if (q !== G.pr && !q.hu) sigue(q, dt); if (q.gi < 1) q.gi += dt / 0.45; } if (yo && yo !== jefe) { const k = 1 - Math.exp(-dt * 9); yo.ax += (mx * VEL * 0.12 - yo.ax) * k; yo.az += (mz * VEL * 0.12 - yo.az) * k; } sigue(G, dt); G.t += dt; if (T.f < 2) T.t = Math.max(0, T.t - dt); T.ha += dt; G.ale -= dt; alturas(dt); };
    const pre = J.prepara; J.prepara = () => { pre(); for (const q of [...mu, G]) q.e1 = null; }; vistaFija(stage, [[-HX + 0.3, 0, Z0], [HX - 0.3, 0, Z0], [-HX + 0.5, 0, Z1], [HX - 0.5, 0, Z1], [0, ESP.yo === SOLO ? 4.6 : 3, 0]], 34, MAN(ESP.yo === SOLO));
  }
  // Altura y pinza del gancho en cada momento (e: 0 libre, 1 baja, 2 agarra, 3 sube, 4 a ver qué es, 5 se lo lleva, 6 lo ha soltado)
  function alturas(dt) { G.y = G.e === 1 ? lerp(YR, YB, clamp(G.t / CAI, 0, 1) ** 1.7) : G.e === 2 ? YB : G.e === 3 ? lerp(YB, YR, suave(G.t / 0.7)) : YR; G.ab = lerp(G.ab, G.e >= 2 && G.e <= 5 ? 0.16 : 0.52, 1 - Math.exp(-dt * 22)); }
  // ---------- Lo que pasa ----------
  function sim(dt) {
    const ya = performance.now(); if (!T.r) ronda(); G.t += dt; G.ale -= dt; T.ha += dt; if (T.f < 2) T.t -= dt;
    if (T.f === 0) {
      if (T.ca > 0 && T.t <= T.ca) cambia(); if (!DE && !T.ca && T.t > AVI + 0.05 && listos()) T.t = AVI + 0.05; const n = Math.ceil(T.t); if (n <= AVI && n > 0 && n !== T.bip) { T.bip = n; tone(880, 0.09, 'square', 0.07); J.envia?.(true); }
      for (const q of mu) if (q.co && !q.fue) { if (q.h0 < 1) { q.h0 += dt / 0.8; const k = clamp(q.h0, 0, 1); q.x = lerp(q.x0, q.x1, suave(k)); q.z = lerp(q.z0, q.z1, suave(k)); q.y = Math.sin(k * Math.PI) * 1.1; if (k >= 1) { q.go = T.g; q.po = T.p; q.apl = 1; } } if (q.gi < 1) { q.gi += dt / 0.45; if (q.gi >= 0.5) { q.go = T.g; q.po = T.p; } } }
      if (T.t <= 0) luz();
    }
    if (T.f === 1 && PILAS) for (const q of mu) if (q.co && !q.fue && q !== G.pr) { if ((q.pil -= dt) <= 0) { q.pil = rand(3.5, 8); q.tic = 0.4; } if (q.cam > 0 && (q.cam -= dt) <= 0) { q.po = uno([0, 1, 2, 3, 4].filter((p) => p !== q.po)); q.apl = 1; q.cb = 1; } }
    for (const q of mu) { q.tem = Math.max(0, q.tem - dt / 2.2); q.tic = Math.max(0, q.tic - dt); }
    gancho(dt, ya); for (const r of cor) if (r.alive && G.pr !== r && !r.hu) persona(r, dt, ya); separa(cor.filter((r) => r.alive && !r.hu && G.pr !== r), 0.46);
  }
  function gancho(dt, ya) {
    if (T.f === 0) { const k = 1 - Math.exp(-dt * 4); G.x += (0 - G.x) * k; G.z += (0 - G.z) * k; G.vx = G.vz = 0; alturas(dt); return; } if (jefe.p.bot) pesca(dt);
    if (T.f === 1 && !G.e) {
      const h = Math.hypot(jefe.ix, jefe.iz), m = Math.min(1, h), k = 1 - Math.exp(-dt * 9), fin = T.t <= 0, l = mu.filter((q) => !q.fue).map((q) => ({ q, d: Math.hypot(q.x - G.x, q.z - G.z) })).sort((a, b) => a.d - b.d)[0];
      if (fin) { const d = l.d || 1; G.vx = ((l.q.x - G.x) / d) * 8; G.vz = ((l.q.z - G.z) / d) * 8; } else { G.vx += ((h > 0.05 ? (jefe.ix / h) * m * VG : 0) - G.vx) * k; G.vz += ((h > 0.05 ? (jefe.iz / h) * m * VG : 0) - G.vz) * k; } G.x = clamp(G.x + G.vx * dt, -HX, HX); G.z = clamp(G.z + G.vz * dt, Z0, Z1); G.ob = l && l.d < RG ? l.q : null;
      if (G.ob && ((jefe.want > 0 && ya - jefe.want < 220) || (fin && l.d < 0.5))) { jefe.want = -1; G.pr = G.ob; G.e = 1; G.t = 0; T.f = 2; tone(300, 0.5, 'sawtooth', 0.06, 0, 120); sfx.whoosh(); J.envia?.(true); }
    } else if (T.f === 2) {
      const q = G.pr; if (G.e === 1) { const k = 1 - Math.exp(-dt * 14); G.x += (q.x - G.x) * k; G.z += (q.z - G.z) * k; G.vx = G.vz = 0; if (G.t >= CAI) { G.e = 2; G.t = 0; q.tem = q.tic = 0; sfx.kbonk(); splat(q.x, 1.2, q.z, '#ffd6ee', 7, 0.7); J.envia?.(true); } }
      else if (G.e === 2 && G.t >= 0.2) { G.e = 3; G.t = 0; J.envia?.(true); } else if (G.e === 3 && G.t >= 0.7) { G.e = 4; G.t = 0; for (let i = 0; i < 8; i++) tone(150 + i * 9, 0.06, 'square', 0.05, i * 0.085); J.envia?.(true); }
      else if (G.e === 4 && G.t >= 0.75) { G.e = 5; G.t = 0; revela(q); J.envia?.(true); }
      else if (G.e === 5 && G.t > 0.5) { const dx = HUE[0] - G.x, dz = HUE[1] - G.z, d = Math.hypot(dx, dz), p = VCAR * Math.min(1, (G.t - 0.5) * 3) * dt; if (d <= p) { G.x = HUE[0]; G.z = HUE[1]; G.e = 6; G.t = 0; caer(q); q.cj = -1; if (!q.co) q.alive = false; J.envia?.(true); } else { G.x += (dx / d) * p; G.z += (dz / d) * p; } }
      else if (G.e === 6 && G.t > 0.9) { const n = quedan(); if (!DE && (!n || RON - T.r < n)) { T.f = 3; finT = J.E.t() + 0.3; } else ronda(); } if (G.pr) { G.pr.x = G.x; G.pr.z = G.z; }
    } alturas(dt);
  }
  function persona(r, dt, ya) {
    if (r.p.bot) copia(r, dt); const pul = r.want > 0 && ya - r.want < 220; if (pul) r.want = -1;
    if (T.f) { r.mv = 0; if (T.f === 1 && T.d - T.t > 0.7 && !r.p.bot && (pul || Math.hypot(r.ix, r.iz) > 0.35) && !(r.tic > 0)) r.tic = 0.4; return; }   // con la luz dada, tocar el mando se nota
    r.qt += dt; if (pul) { r.po = (r.po + 1) % POS.length; r.apl = 1; r.qt = 0; }
    const h = Math.hypot(r.ix, r.iz), m = Math.min(1, h), an = h > 0.08, k = 1 - Math.exp(-dt * 14); r.vx += ((an ? (r.ix / h) * m * VEL : 0) - r.vx) * k; r.vz += ((an ? (r.iz / h) * m * VEL : 0) - r.vz) * k; r.cj = -1;
    if (an) { r.qt = 0; r.ag = Math.atan2(r.vx, r.vz); } else { let b = -1, md = 0.98; COJ.forEach(([x, z], i) => { const d = Math.hypot(x - r.x, z - r.z); if (d < md && libre(i, r)) { md = d; b = i; } }); if (b >= 0) { const q = 1 - Math.exp(-dt * 11); r.x += (COJ[b][0] - r.x) * q; r.z += (COJ[b][1] - r.z) * q; r.vx *= 1 - q; r.vz *= 1 - q; r.ag = 0; if (md < 0.16) r.cj = b; else r.qt = 0; } else r.qt = 0; }   // al soltar la palanca cerca de un cojín libre, se coloca en él y mira al frente
    r.x += r.vx * dt; r.z += r.vz * dt; r.mv = Math.hypot(r.vx, r.vz) > 0.5 ? 1 : 0; for (const q of mu) if (q.co && !q.fue && q.y < 0.5) fuera(r, q.x, q.z, 1); fuera(r, HUE[0], HUE[1], RH + 0.5); r.x = clamp(r.x, -HX, HX); r.z = clamp(r.z, Z0, Z1);
    PUE.forEach(([x, z], i) => { if (T.pu[i] >= 0 && T.pu[i] !== r.go && Math.hypot(r.x - x, r.z - z) < 0.72) { r.go = T.pu[i]; r.apl = 1; r.qt = 0; J.envia?.(true); } });
  }
  // ---------- Dibujo ----------
  const CERO = new THREE.Matrix4().makeScale(0, 0, 0); let vis = '', tam = 0;
  function oscuro(dt, go) {
    const ne = negro(), osc = go && T.f === 0, n = Math.ceil(T.t), av = osc && n <= AVI && T.r > 0; T.lz += dt; const lz = T.lz, par = go && T.f === 1 && lz < 0.3 ? (lz < 0.06 ? 0.1 : lz < 0.13 ? 0.8 : lz < 0.19 ? 0.15 : lz < 0.25 ? 0.5 : 0) : 0;   // al volver la luz parpadea como un fluorescente
    nove.style.opacity = osc ? (ne ? 1 : av ? 0.34 + 0.16 * Math.abs(Math.sin(T.t * Math.PI)) : 0.5) : par * (ne ? 1 : 0.5); const pie = ESP && stage.h > stage.w, f = Math.round(clamp(Math.min(stage.w || 600, (stage.h || 400) * 1.5) * (pie ? 0.038 : ESP ? 0.027 : 0.031), 9, 60)); if (f !== tam) { tam = f; nove.style.fontSize = `${f}px`; cart.style.top = pie ? '37%' : ''; }   // (con el móvil de pie, encima de la palanca)
    const k = osc ? `${ne ? 1 : 0}|${T.r}|${T.g}|${T.p}|${n}` : ''; if (k === vis) return; const ant = vis; vis = k; cart.hidden = !(osc && ne); if (!osc) { if (ant && !ESP) { avisa('¿Quién no es un peluche?'); T.q = 2; } return; }
    if (!ant && !ESP) avisa(ne ? '' : '¡Se va la luz!'); else if (!ESP && !ne && n < T.d - 1.5) avisa(av ? '¡Que se enciende la luz!' : ''); T.q = 0; if (ne) { cB.textContent = `Ronda ${T.r} de ${RON}`; cS.innerHTML = T.g >= 0 ? cocolin(T.g, T.p) : ''; cT.textContent = av ? '¡Que se enciende la luz!' : 'Así van hoy los peluches'; cN.textContent = n; cart.classList.toggle('ya', av); }
  }
  function pinta(dt, t) {
    let3.pinta(dt); const fin = J.E.ph === 'end', go = J.E.go; oscuro(dt, go); if (!ESP && T.q && (T.q -= dt) <= 0) { T.q = 0; avisa(''); }
    { const b = Math.floor(t * 2.4); if (b !== bomT) { bomT = b; for (let i = 0; i < BOM.length; i++) bombM.setColorAt(i, bCol[(i + b) % 2]); bombM.instanceColor.needsUpdate = true; } }
    const tb = G.e === 4 ? Math.sin(t * 46) * 0.05 : 0; viga.position.x = G.x; carro.position.set(G.x, 0, G.z); gan.position.set(G.x + tb, G.y, G.z); gan.rotation.set((G.vz || 0) * 0.018, 0, Math.sin(t * 5) * 0.02 + (G.vx || 0) * -0.018); cable.position.set(G.x, YV - 0.3, G.z); cable.scale.y = Math.max(0.1, YV - 0.3 - G.y - 0.3); for (const p of dedos) p.rotation.x = -G.ab;
    { const q = G.e === 1 ? G.pr : G.ob, s = q ? 1.06 + Math.sin(t * 9) * 0.05 : 0.95; mrA.visible = mrD.visible = !!(go && T.f && T.f < 3 && G.e < 2); mrA.position.set(q ? q.x : G.x, 0.13, q ? q.z : G.z); mrD.position.set(q ? q.x : G.x, 0.125, q ? q.z : G.z); mrA.material.color.set(G.e === 1 ? '#ff2f4e' : q ? '#ffd23f' : '#ffffff'); mrA.scale.setScalar(s); mrD.scale.setScalar(s * 0.9); }
    // El gigante mira al gancho
    { const r = jefe, u = r.u, ale = r.gana || G.ale > 0; animateAnimal(r.a, t, 0, ale ? 2 : 0, 0); r.a.position.set(lerp(r.a.position.x, G.x * 0.16, 1 - Math.exp(-dt * 3)), -2.5 + Math.sin(t * 1.6) * 0.05 + (ale ? Math.abs(Math.sin(t * 6)) * 0.5 : 0), -8.4); if (!ale) { r.a.rotation.y = giro(r.a.rotation.y, G.x * 0.045, dt * 4); u.head.rotation.x = 0.12 + (G.e === 1 || G.e === 2 ? 0.14 : 0); u.head.rotation.z = -G.x * 0.018; } }
    mu.forEach((q, i) => {
      const m = q.mm, g = m.g, pr = G.pr === q, sale = !q.co && !!(!go || fin || q.pes); if (!q.co) animal(q, dt, t, sale, pr); if (q.hu) { q.cv -= 19 * dt; q.cy += q.cv * dt; if (q.cy < -2.4) { q.hu = 0; q.fue = 1; q.cy = 0; q.cv = 0; } }
      g.visible = !q.fue && !sale; if (q.se) q.se.visible = !!(go && !q.fue && !q.hu && !pr && g.visible); if (!g.visible) { som.setMatrixAt(i, sale && !q.fue && !q.hu ? MA.makeScale(0.5, 1, 0.5).setPosition(q.x, 0.03, q.z) : CERO); return; }
      if (pr) q.cy = Math.max(0, G.y - YB); else if (!q.hu) q.cy = 0; q.apl = Math.max(0, q.apl - dt * 4.5); const v = q.mv && !pr ? 1 : 0; if (v) q.paso += dt * 15; q.k = lerp(q.k, v, 1 - Math.exp(-dt * 16)); const s = Math.sin(q.paso), sq = Math.sin(q.apl * Math.PI) * 0.16, tm = q.tem * Math.sin(t * 24) * 0.1 + (q.tic > 0 ? Math.sin(t * 40) * 0.16 * Math.min(1, q.tic * 5) : 0), x = pr ? G.x + tb : q.x + (q.ax || 0), z = pr ? G.z : q.z + (q.az || 0), y = q.cy + (q.y || 0) + Math.abs(s) * 0.16 * q.k + (q.cj >= 0 || q.co ? 0.1 : 0.02);
      g.position.set(x, y, z); g.rotation.set(q.k * 0.1, giro(g.rotation.y, q.ag + (q.gi < 1 ? q.gi * 6.28 : 0), dt * 16), s * 0.13 * q.k + tm + (pr ? Math.sin(t * 4) * 0.07 : 0)); const br = 1 + q.tem * 0.05 * Math.sin(t * 12); g.scale.set(1 + sq * 0.6, (1 - sq) * br, 1 + sq * 0.6);
      if (q.go !== m.hi) { m.hi = q.go; m.h.visible = q.go >= 0; if (q.go >= 0) { m.h.geometry = mGo[q.go].geometry; m.h.material = mGo[q.go].material; } } const P = POS[q.po] || POS[0], kb = 1 - Math.exp(-dt * 20); for (let j = 0; j < 2; j++) { m.br[j] += (P[j] - m.br[j]) * kb; m.b[j].rotation.z = (j ? 1 : -1) * (m.br[j] + s * 0.3 * q.k * (j ? 1 : -1)); }
      const w = q.hu ? 0 : 0.62 * (1 - clamp((q.cy + (q.y || 0)) / 5, 0, 0.6)); som.setMatrixAt(i, MA.makeScale(w, 1, w * 0.9).setPosition(x, 0.115, z)); if (q.se?.visible) { q.se.position.set(x, 0, z); if (q.se.children[2]) q.se.children[2].position.y = y + 2.3 + Math.sin(t * 6) * 0.1; }
    }); som.instanceMatrix.needsUpdate = true;
    // Cojines libres y gorros: solo a oscuras
    { const osc = go && T.f === 0 && T.r > 0 && !negro(); lib.visible = osc; if (osc) { const s = 1 + Math.sin(t * 5) * 0.05; COJ.forEach(([x, z], i) => lib.setMatrixAt(i, mu.some((q) => !q.fue && (q.co ? Math.hypot(q.x - x, q.z - z) < 0.5 || q.cj === i : q.cj === i)) ? CERO : MA.makeScale(s, 1, s).setPosition(x, 0.13, z))); lib.instanceMatrix.needsUpdate = true; } pues.forEach((p, i) => { const h = T.pu[i], si = osc && h >= 0; p.k = lerp(p.k, si ? 1 : 0, 1 - Math.exp(-dt * 12)); p.g.visible = p.k > 0.03; if (!p.g.visible) return; if (h >= 0) { p.h.geometry = mGo[h].geometry; p.h.material = mGo[h].material; } p.g.scale.setScalar(p.k); p.h.position.y = 0.62 + Math.sin(t * 3 + i) * 0.07; p.h.rotation.y = t * 1.3 + i; p.h.scale.setScalar(1.12); }); }
  }
  // La persona de verdad, con su nombre: antes de empezar, al acabar y cuando el gancho la destapa
  function animal(r, dt, t, ve, pr) { const o = r.a; o.visible = ve && !r.fue; if (!o.visible) return; const col = pr || r.hu; animateAnimal(o, t, 0, r.gana ? 2 : 0, 0); o.position.set(pr ? G.x : r.x, col ? r.cy + 0.15 : 0, pr ? G.z : r.z); o.rotation.set(0, giro(o.rotation.y, 0, dt * 8), col ? Math.sin(t * 9) * 0.16 : 0); if (pr) r.cy = Math.max(0, G.y - YB); if (col) { r.u.arms[0].rotation.set(0, 0, -2.5 + Math.sin(t * 17) * 0.4); r.u.arms[1].rotation.set(0, 0, 2.5 - Math.sin(t * 17) * 0.4); } r.star.visible = false; }
  return partido(stage, info, J);
}

// ---------- Mando ----------
const IC = (d) => `<i><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="#1d1b3a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg></i>`;
const LISTA = `<div class="gnl no" id="gnl">${IC('<path d="M7.500 4h9v10h-9zM3 17.500h18" fill="#1d1b3a"/>')}${IC('<circle cx="12" cy="5.500" r="2.800" fill="#1d1b3a"/><path d="M12 10v6M12 12l6-5M12 12l-5.500 3.500M12 16l-3.500 5M12 16l3.500 5"/>')}${IC('<path d="M12 2.500v8M8.500 7.500L12 11l3.500-3.500"/><ellipse cx="12" cy="17.500" rx="9" ry="3.800"/>')}</div>`;
export function ctrl(c) {
  const { el, g, mg, mine, lv } = c, solo = mg.tm[0][0] === mine.id; css(); estilos();
  if (c.first) { if (solo) mandoVista(c, 'gx', 'BAJA', 'Mueve el gancho', play, '#ff4d6d'); else mandoVista(c, 'gx', 'POSTURA', 'Toca donde quieras y arrastra', play, 'radial-gradient(circle at 35% 30%,#cdb4ff,#8f5bff 58%,#5a2fb8)', LISTA); el.classList.add('gnb'); c.onLeave(() => el.classList.remove('gnb')); if (!solo && !g.v3) c.send({ g: mg.n, k: 'gv' }, true); }
  if (!lv) return; g.v3?.pon(lv); const jug = lv.ph === 'go' || lv.ph === 'prac', [r = 0, f = 0, t = 0, , , cq = 0] = lv.gr || [], n = Math.ceil(t / 10), [, , e = 0, , pr = -1, ob = -1] = lv.gl || [], b = el.querySelector('#pqbt'), osc = jug && f === 0 && r > 0;
  if (osc && n <= AVI && n !== g.n3) { g.n3 = n; if (n > 0) vibrate(35); } if (jug && f === 1 && g.f === 0) { g.n3 = 9; vibrate(90); } g.f = f;
  if (solo) { if (e !== g.e && e === 5) vibrate(pr >= 0 && pr < mg.tm[1].length ? [40, 30, 80, 30, 80] : 60); g.e = e; b.classList.toggle('vac', !(jug && f === 1 && !e && ob >= 0)); const q = (lv.gv || []).filter((x) => x[1]).length; estado(el, lv.ph === 'end' ? 'Mira la pantalla' : !jug ? '¡A pescar!' : osc ? 'Fíjate en cómo van hoy los peluches' : f === 1 ? (q === 1 ? '¡Solo falta uno!' : 'Un solo intento: ¿quién no es un peluche?') : e >= 5 && pr >= 0 ? (pr < mg.tm[1].length ? '¡Lo tienes!' : 'Era un peluche') : e > 0 && e < 5 ? 'A ver, a ver…' : 'Mira la pantalla', jug && f === 1 ? 's' : ''); return; }
  const i = (lv.gv || []).findIndex((x) => x[0] === mine.id); if (i < 0) return; const [, vivo, ok] = lv.gv[i], yo = mg.tm[1].indexOf(mine.id), l = el.querySelector('#gnl'), mio = pr === yo && f === 2, enc = f === 1 && ob === yo;
  l.classList.toggle('no', !osc || !vivo); if (osc) { [...l.children].forEach((x, j) => x.classList.toggle('ok', !!(ok & (1 << j)))); if (g.ok !== undefined && ok & ~g.ok) { vibrate(18); sfx.tap(); } } g.ok = ok; if ((enc && !g.enc) || (mio && !g.mio)) vibrate(mio ? [160, 40, 90] : 40); g.enc = enc; g.mio = mio; b.classList.toggle('vac', !osc);
  estado(el, lv.ph === 'end' || !vivo ? 'Mira la pantalla' : !jug ? '¡Preparados!' : osc ? (n <= AVI ? `¡Se enciende en ${n}!` : cq ? '¡Han cambiado! Cópialos otra vez' : ok === 7 ? '¡Perfecto! Quédate así' : 'Copia a los peluches: gorro, postura y cojín') : mio ? '¡Te ha pescado!' : enc ? '¡Lo tienes encima!' : f === 1 ? '¡Sin moverte!' : 'Mira la pantalla', osc && n <= AVI ? 'gna' : (osc && cq) || mio || enc ? 'mal' : osc && ok === 7 ? 's' : '');
}

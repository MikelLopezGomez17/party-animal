// ¡YA!: sale un tiempo objetivo con dos decimales; gana la ronda quien pulse más cerca. Al mejor de 5.
// El objetivo se queda toda la ronda en la tele del plató. La salida se da a una hora fijada de antemano: la tablet
// la manda con tiempo y cada móvil, con su reloj puesto en hora con el de la tablet, da la señal en ese mismo instante
// y cuenta desde ahí. Sin reloj común, cada móvil cuenta desde que le llega el ¡YA! (como siempre).
import * as THREE from './vendor/three.module.min.js';
import { buildAnimal, animateAnimal, toon, flat, mesh, fuse, G } from './scene.js';
import { bag, cbox, turned, glows, motes, rng, D } from './mg-mates.js';
import { sfx, haptic, tone, hiss } from './sfx.js';
import { wait, rand, clamp, lerp, ease, gauss, fmtS, scoreHud, podium, rankBy, liveSender, practice, MGDBG, clockOk, hostNow, toLocal, nowMs } from './mgkit.js';
import { performance, setTimeout, clearTimeout, sello } from './reloj.js';

const PRESS_STYLES = ['cabeza', 'culo', 'salto', 'puno'];
const FONT = '"Lilita One", "Arial Rounded MT Bold", "Trebuchet MS", sans-serif';
const HIT = 0.045;                        // del aviso de la pulsación al golpe en pantalla (s)
const REL = { puno: 0.2, cabeza: 0.34, salto: 0.5, culo: 0.55 };     // cuánto aguanta apretando tras el golpe (s)
const END = { puno: 1.05, cabeza: 1.0, salto: 0.95, culo: 1.05 };    // cuándo acaba toda la animación (s)
const RISER = 0.2, BZ = -0.08, AZ = -0.95, ASC = 1.15;               // tarima, sitio del pulsador y del animal
const CAP_Y = 0.94, CAP_TOP = 1.215;      // base y coronilla del pulsador (sin apretar), en medidas del atril
const D0 = 11.5;                          // distancia de cámara para la que está dibujado el plató (se escala con ella)
const ACC = { idle: '#3f8cff', ready: '#ffb020', go: '#2fcf76', rev: '#ff3d7f' };

// ---------- Estilos propios (tablet y móvil) ----------
function yaCss() {
  if (document.getElementById('yacss')) return;
  const st = document.createElement('style');
  st.id = 'yacss';
  st.textContent = (self.PAz || String)(`
.mgx.ya .prac{top:auto;bottom:50px}
.mgx.ya .sub{top:auto;bottom:44px}
.mgx.ya.yr .big{top:62%}
.mgx .yafl{position:absolute;inset:0;pointer-events:none;opacity:0;background:radial-gradient(circle at 50% 55%,#fffbe0,#ffd23f 55%,#ff9d2e)}
#cmg .yab{width:min(72cqw,52cqh,300px);aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ff9a9a,#e8202f 58%,#a5101c);border:6px solid #fff;box-shadow:0 12px 0 #0e0c24;flex:none;padding:0;touch-action:none;-webkit-tap-highlight-color:transparent;outline:none}
#cmg .yab.dn{transform:translateY(10px);box-shadow:0 2px 0 #0e0c24}
#cmg .yab.off{background:radial-gradient(circle at 35% 30%,#cfccdc,#8c889f 58%,#5d5a72)}
#cmg .yab.dn.off{background:radial-gradient(circle at 35% 30%,#e0b9bf,#a3626b 58%,#6d3a43)}
#cmg .yast{height:clamp(44px,16cqmin,68px);min-height:0;display:flex;align-items:center;justify-content:center;flex:none}
.mgx .yadk{position:absolute;inset:0;pointer-events:none;opacity:0;background:radial-gradient(circle at 50% 60%,rgba(9,10,34,.93),rgba(3,3,14,.985) 75%)}
.mgx .yadk.on{opacity:1;animation:yadk .42s steps(1) 1}
.mgx .yadk.in{animation:yadk .5s steps(1) 2}
@keyframes yadk{0%{opacity:.9}14%{opacity:.15}30%{opacity:1}46%{opacity:.35}58%{opacity:1}74%{opacity:.7}100%{opacity:1}}
.mgx .yaeye{position:absolute;left:0;top:0;display:flex;gap:7px;opacity:0;will-change:transform}
.mgx .yadk.on .yaeye{opacity:1}
.mgx .yaob{position:absolute;left:50%;top:34%;transform:translate(-50%,-50%);display:grid;justify-items:center;gap:.4vh;padding:1.6vh 4vw 2vh;border-radius:22px;border:3px solid #35508f;background:#0a1236;box-shadow:0 0 60px 8px rgba(80,140,255,.28),inset 0 0 40px rgba(80,140,255,.2);color:#9fd4ff;font:400 clamp(14px,3.4vh - 2px,32px)/1.1 "Lilita One",sans-serif;white-space:nowrap}
.mgx .yaob b{font-weight:400;font-size:clamp(44px,13vh - 2px,128px);line-height:1;color:#ffd23f;text-shadow:0 0 24px rgba(255,210,63,.45)}
.mgx .yaeye i{width:clamp(9px,1.15vw,17px);aspect-ratio:.82;border-radius:50%;background:#fff radial-gradient(circle at 58% 55%,#14122c 0 42%,transparent 46%);animation:yaeye 2.6s infinite}
@keyframes yaeye{0%,90%,100%{transform:scaleY(1)}94%{transform:scaleY(.08)}}
#cmg .yadk{position:absolute;inset:0;pointer-events:none;background:#04040f;opacity:0}
#cmg .yadk.on{opacity:1;animation:yadk .42s steps(1) 1}
#cmg .yadk~:not(.yafx){position:relative}
#cmg .yadk.on~.yast{color:#8f8bd0}
#cmg .yadk.on~#cmres{color:#9fd4ff}
#cmg .yadk.on~#cmres b{color:#ffd23f;font-size:1.5em}
#cmg .yadk.on~.yab:not(.off){background:radial-gradient(circle at 35% 30%,#8a2430,#4d0a12 62%,#2a0509);border-color:#6a2a38;box-shadow:0 12px 0 #000,0 0 7cqmin 1cqmin rgba(255,40,60,.35)}
#cmg .yafx{position:absolute;inset:0;pointer-events:none;opacity:0}
`);
  document.head.appendChild(st);
}
function flashEl(el, a, ms) {
  try { el.animate([{ opacity: a }, { opacity: 0 }], { duration: ms, easing: 'ease-out' }); } catch { /* sin animaciones: no pasa nada */ }
}

// ---------- Dibujo en lienzos (tele, rótulos, suelo) ----------
function cv(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return { c, x: c.getContext('2d'), t, w, h };
}
const lit = (o) => { const m = new THREE.MeshBasicMaterial(o); m.userData.outlineParameters = { visible: false }; return m; };
function txt(x, s, px, cx, cy, fill, stroke = '#1d1b3a', lw = 0.16, align = 'center') {
  x.font = `${px}px ${FONT}`; x.textAlign = align; x.textBaseline = 'middle'; x.lineJoin = 'round';
  if (stroke) { x.lineWidth = px * lw; x.strokeStyle = stroke; x.strokeText(s, cx, cy); }
  x.fillStyle = fill; x.fillText(s, cx, cy);
}
const fit = (x, s, px, maxW) => { for (;;) { x.font = `${px}px ${FONT}`; if (px <= 14 || x.measureText(s).width <= maxW) return px; px -= 2; } };
function rr(x, a, b, w, h, r) { x.beginPath(); if (x.roundRect) x.roundRect(a, b, w, h, r); else x.rect(a, b, w, h); }
function blob(x, cx, cy, rx, ry, col, a) {
  x.save(); x.translate(cx, cy); x.scale(rx, ry);
  const g = x.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.globalAlpha = a; x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fill();
  x.restore();
}
const LED = ['#ff5fa2', '#36c9ff', '#ffd23f'], LEDX = [3.6, 6.1, 8.6, 11.1];
// Suelo brillante: dibujo de anillos y gajos, y los reflejos de las luces del fondo. 40 x 40 m, el centro bajo los atriles.
function floorTex() {
  const f = cv(1024, 1024), x = f.x, C = 512, U = 25.6;
  const g = x.createRadialGradient(C, C, 20, C, C, 640);
  g.addColorStop(0, '#5a41d6'); g.addColorStop(0.3, '#3d2ca6'); g.addColorStop(1, '#1a1150');
  x.fillStyle = g; x.fillRect(0, 0, 1024, 1024);
  x.save(); x.translate(C, C);
  for (let i = 0; i < 24; i += 2) {
    x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 760, (i / 24) * Math.PI * 2, ((i + 1) / 24) * Math.PI * 2); x.closePath();
    x.fillStyle = 'rgba(255,255,255,.05)'; x.fill();
  }
  for (const [r, w, a] of [[3.4, 0.34, 0.2], [5.3, 0.14, 0.12], [8.2, 0.5, 0.14], [11.6, 0.16, 0.1], [15.5, 0.6, 0.08]]) {
    x.beginPath(); x.arc(0, 0, r * U, 0, 7); x.lineWidth = w * U; x.strokeStyle = `rgba(255,255,255,${a})`; x.stroke();
  }
  for (const [r, m, q] of [[4.35, 40, 3.2], [9.9, 72, 3.6], [13.4, 90, 4]]) for (let i = 0; i < m; i++) { const a = (i / m) * Math.PI * 2; x.fillStyle = i % 2 ? 'rgba(255,210,120,.5)' : 'rgba(150,210,255,.4)'; x.beginPath(); x.arc(Math.cos(a) * r * U, Math.sin(a) * r * U, q, 0, 7); x.fill(); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + 0.26, R0 = 6.8 * U; x.save(); x.translate(Math.cos(a) * R0, Math.sin(a) * R0); x.rotate(a); x.fillStyle = 'rgba(255,255,255,.12)'; x.beginPath(); for (let j = 0; j < 10; j++) { const q = j % 2 ? 0.36 : 0.85, b = (j / 10) * Math.PI * 2; x.lineTo(Math.cos(b) * q * U, Math.sin(b) * q * U); } x.fill(); x.restore(); }
  x.restore();
  // Reflejos: el zócalo rosa, las columnas de luz y la tele
  const band = x.createLinearGradient(0, C - 4.8 * U, 0, C - 1.2 * U);
  band.addColorStop(0, 'rgba(255,61,127,.55)'); band.addColorStop(1, 'rgba(255,61,127,0)');
  x.fillStyle = band; x.fillRect(0, C - 4.8 * U, 1024, 3.6 * U);
  LEDX.forEach((cx, i) => { for (const s of [-1, 1]) blob(x, C + s * cx * U, C - 3.1 * U, 0.55 * U, 3.4 * U, LED[i % 3], 0.5); });
  blob(x, C, C - 2.6 * U, 3.3 * U, 2.6 * U, '#7fd6ff', 0.3);
  return f.t;
}
// Pared del fondo: 44 x 20 m (de y = -0,5 a 19,5), con rayos que salen de detrás de la tele y lunares de luz.
function wallTex() {
  const f = cv(1024, 512), x = f.x, cx = 512, cy = 512 * (19.5 - 4.85) / 20;
  const g = x.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#1c1358'); g.addColorStop(0.62, '#34238c'); g.addColorStop(1, '#4b34b6');
  x.fillStyle = g; x.fillRect(0, 0, 1024, 512);
  x.save(); x.translate(cx, cy);
  for (let i = 0; i < 36; i += 2) {
    x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 900, (i / 36) * Math.PI * 2, ((i + 1) / 36) * Math.PI * 2); x.closePath();
    x.fillStyle = 'rgba(255,255,255,.055)'; x.fill();
  }
  x.restore();
  for (let yy = 0; yy < 22; yy++) for (let xx = 0; xx < 64; xx++) { const q = 3.6 * Math.max(0, 1 - Math.hypot(xx * 16 + (yy % 2) * 8 - cx, (yy * 16 - 60) * 1.2) / 620); if (q > 0.3) { x.fillStyle = 'rgba(190,150,255,.2)'; x.beginPath(); x.arc(xx * 16 + (yy % 2) * 8, yy * 16, q, 0, 7); x.fill(); } }
  blob(x, cx, cy, 250, 150, '#9b7bff', 0.55);
  let s = 7;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 70; i++) blob(x, rnd() * 1024, 250 + rnd() * 250, 5 + rnd() * 16, 5 + rnd() * 16, ['#ff8fc0', '#8fe3ff', '#fff2a8', '#ffffff'][i % 4], 0.1 + rnd() * 0.22);
  return f.t;
}
function glowTex() {
  const f = cv(64, 64);
  blob(f.x, 32, 32, 32, 32, '#ffffff', 1);
  return f.t;
}
function signTex() {
  const f = cv(512, 256), x = f.x;
  const g = x.createRadialGradient(256, 120, 20, 256, 128, 300);
  g.addColorStop(0, '#ff5c9a'); g.addColorStop(1, '#b5154f');
  x.fillStyle = g; x.fillRect(0, 0, 512, 256);
  x.save(); x.translate(256, 128);
  for (let i = 0; i < 20; i += 2) { x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 400, (i / 20) * Math.PI * 2, ((i + 1) / 20) * Math.PI * 2); x.closePath(); x.fillStyle = 'rgba(255,255,255,.09)'; x.fill(); }
  x.restore();
  txt(x, '¡YA!', 168, 262, 112, '#ff9d2e', '#1d1b3a', 0.14);
  txt(x, '¡YA!', 168, 256, 104, '#ffffff', '#1d1b3a', 0.14);
  txt(x, 'CUENTA Y PULSA', 40, 256, 216, '#ffe14d', '#1d1b3a', 0.2);
  return f.t;
}
function wordTex(w, h, word, px, bg, fg, dot) {
  const f = cv(w, h), x = f.x;
  x.fillStyle = bg; x.fillRect(0, 0, w, h);
  x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(0, 0, w, h * 0.42);
  if (dot) { x.beginPath(); x.arc(h * 0.5, h * 0.5, h * 0.2, 0, 7); x.fillStyle = '#fff'; x.fill(); }
  txt(x, word, fit(x, word, px, w - (dot ? h * 0.9 : 0) - 24), dot ? w / 2 + h * 0.32 : w / 2, h / 2 + 3, fg, null);
  return f.t;
}

export async function play(stage, info) {
  const { pl, team, teams } = info;
  yaCss();
  stage.el.classList.add('ya');
  const flashDiv = document.createElement('div');
  flashDiv.className = 'yafl';
  stage.el.appendChild(flashDiv);
  // Versión sorpresa «Apagón» (mg.vr = 1): la tele enseña el tiempo que corre, pero a mitad de la cuenta se va la luz
  // (tele, focos y móviles) y hay que acabar de contar a oscuras. dkMs: cuándo se apaga, en ms desde el ¡YA!
  const DARK = info.mg.vr === 1;
  const lvOf = (p) => (p.away || ![0, 2].includes(info.mg.lv) ? 1 : info.mg.lv);   // dificultad: 0 fácil, 1 normal, 2 difícil
  const sdOf = (p, t) => [380 + t * 0.2, 90 + t * 0.07, 65 + t * 0.05][lvOf(p)] * (DARK ? 0.85 : 1);
  let dkMs = 0, dark = false;
  const darkDiv = document.createElement('div');
  darkDiv.className = 'yadk';
  // A oscuras se queda encendido el tiempo al que hay que llegar, por si alguien no se acuerda
  const obDiv = darkDiv.appendChild(Object.assign(document.createElement('div'), { className: 'yaob' }));
  if (DARK) stage.el.insertBefore(darkDiv, stage.hud);
  const S = stage.scene;
  stage.dentro = true; S.background = new THREE.Color('#150f3d');
  const n = pl.length, gap = 3.4, span = (n - 1) * gap + 3.2, X = span / 2;
  const root = new THREE.Group(), decor = new THREE.Group(), world = new THREE.Group();
  root.add(decor, world);
  S.add(root);
  // Piezas con pocos triángulos (las de siempre tienen muchos más de los que aquí se ven)
  const CYL = new THREE.CylinderGeometry(1, 1, 1, 12), SPH = new THREE.SphereGeometry(1, 8, 6), SPHS = new THREE.SphereGeometry(1, 6, 4), CONE = new THREE.ConeGeometry(1, 1, 6);
  const UP = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), P = new THREE.Vector3(), V = new THREE.Vector3(), SC = new THREE.Vector3(), E = new THREE.Euler(), COL = new THREE.Color();
  const glow = glowTex();

  // ---------- Plató (decorado: se dibuja para una distancia de cámara y se escala con ella) ----------
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), lit({ map: floorTex() }));
  floor.rotation.x = -Math.PI / 2;
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(44, 20), lit({ map: wallTex() }));
  wall.position.set(0, 9.5, -4.8);
  decor.add(floor, wall);
  const S0 = new THREE.Group();   // todo lo que no se mueve: se funde en un par de mallas
  const ink = toon('#2b2d42'), navy = toon('#2a1c70'), metal = toon('#aab0c9'), gold = toon('#ffd23f'), pink = toon('#ff3d7f'), grey = toon('#4a4d6e');
  const add = (to, geo, mat, p, s, r) => { const m = mesh(geo, mat, p, s, r); to.add(m); return m; };
  add(S0, G.box, pink, [0, 0.3, -4.62], [44, 0.6, 0.3]);
  LEDX.forEach((cx, i) => { for (const s of [-1, 1]) {
    add(S0, G.box, navy, [s * cx, 4.6, -4.66], [0.56, 8.8, 0.22]);
    add(S0, G.box, flat(LED[i % 3]), [s * cx, 4.6, -4.54], [0.2, 8.4, 0.04]);
  } });
  // La tele, colgada del techo
  const TVY = 4.85, TVZ = -3.6;
  add(S0, G.box, ink, [0, TVY - 0.05, TVZ], [5.96, 3.5, 0.4]);
  for (const s of [-1, 1]) add(S0, G.box, metal, [s * 2.25, TVY + 4.2, TVZ - 0.05], [0.16, 5.2, 0.16]);
  for (let i = 0; i < 3; i++) add(S0, G.box, grey, [-2.5 + i * 0.32, TVY - 1.63, TVZ + 0.2], [0.22, 0.1, 0.05]);
  add(S0, SPHS, flat('#ff4b5c'), [2.62, TVY - 1.63, TVZ + 0.2], 0.07);
  const TV = cv(1024, 576);
  const tvBorder = new THREE.Mesh(G.box, lit({ color: ACC.idle }));
  tvBorder.position.set(0, TVY + 0.06, TVZ + 0.19); tvBorder.scale.set(5.58, 3.22, 0.05);
  const tvScreen = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 3.0375), lit({ map: TV.t }));
  tvScreen.position.set(0, TVY + 0.06, TVZ + 0.235);
  // Piloto «EN DIRECTO» encima de la tele
  add(S0, G.box, ink, [0, TVY + 2.05, TVZ], [1.9, 0.5, 0.22]);
  const onAir = new THREE.Mesh(new THREE.PlaneGeometry(1.74, 0.36), lit({ map: wordTex(256, 54, 'EN DIRECTO', 38, '#e8202f', '#ffffff', true), color: '#3b3566' }));
  onAir.position.set(0, TVY + 2.05, TVZ + 0.12);
  decor.add(tvBorder, tvScreen, onAir);
  // Rótulo del programa con bombillas (izquierda) y cartel de APLAUSOS (derecha)
  const sgA = new THREE.Group(), sgB = new THREE.Group();
  sgA.position.set(-5.85, 5.55, -4.3); sgA.rotation.z = 0.05;
  S0.add(sgA);
  add(sgA, G.box, gold, [0, 0, 0], [3.5, 1.86, 0.24]);
  sgB.position.copy(sgA.position); sgB.rotation.copy(sgA.rotation);
  decor.add(sgB);
  const signFace = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.56), lit({ map: signTex() }));
  signFace.position.z = 0.13;
  sgB.add(signFace);
  const bulbPos = [];
  for (let i = 0; i < 9; i++) { bulbPos.push([-1.67 + i * 0.4175, 0.85]); bulbPos.push([1.67 - i * 0.4175, -0.85]); }
  for (let i = 1; i <= 3; i++) { bulbPos.push([1.67, 0.85 - i * 0.425]); bulbPos.push([-1.67, -0.85 + i * 0.425]); }
  const ICO = new THREE.IcosahedronGeometry(1, 0);
  const bulbs = [0, 1].map((k) => {
    const list = bulbPos.filter((_, i) => i % 2 === k);
    const im = new THREE.InstancedMesh(ICO, lit({ color: k ? '#fff3b0' : '#b47a14' }), list.length);
    list.forEach(([bx, by], i) => { M.compose(P.set(bx, by, 0.14), Q.identity(), SC.setScalar(0.075)); im.setMatrixAt(i, M); });
    sgB.add(im);
    return im;
  });
  const apG = new THREE.Group();
  apG.position.set(5.85, 5.6, -4.3); apG.rotation.z = -0.03;
  S0.add(apG);
  add(apG, G.box, ink, [0, 0, 0], [3.5, 1.2, 0.26]);
  for (const s of [-1, 1]) add(apG, G.box, metal, [s * 1.4, 2.6, 0], [0.05, 4, 0.05]);
  const applauseSign = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 1.0), lit({ map: wordTex(512, 156, 'APLAUSOS', 118, '#ffd23f', '#1d1b3a', false), color: '#3b3566' }));
  applauseSign.position.set(5.85, 5.6, -4.16); applauseSign.rotation.z = -0.03;
  decor.add(applauseSign);
  // Gradas con público a los dos lados
  const seats = [];
  for (const s of [-1, 1]) {
    const sg = new THREE.Group();
    sg.position.set(s * 6.6, 0, -3.5); sg.rotation.y = -s * 0.3;
    S0.add(sg);
    [[0.9, 0.8], [1.55, 0], [2.2, -0.8]].forEach(([h, z]) => {
      add(sg, G.box, navy, [0, h / 2, z], [4.3, h, 0.8]);
      for (let j = 0; j < 5; j++) { V.set((j - 2) * 0.84, h, z + 0.02).applyAxisAngle(UP, -s * 0.3).add(sg.position); seats.push({ x: V.x, y: V.y, z: V.z, ry: -s * 0.3 }); }
    });
    add(sg, G.box, pink, [0, 0.45, 1.24], [4.4, 0.9, 0.08]);
    add(sg, G.box, gold, [0, 0.93, 1.24], [4.5, 0.09, 0.14]);
  }
  // Cercha de focos
  const TY = 7.36, TZ = -2.3, LY = 6.82;
  add(S0, G.box, ink, [0, TY + 0.15, TZ], [27, 0.1, 0.1]);
  add(S0, G.box, ink, [0, TY - 0.15, TZ], [27, 0.1, 0.1]);
  for (let i = -15; i <= 15; i++) add(S0, G.box, ink, [i * 0.9, TY, TZ], [0.07, 0.43, 0.07], [0, 0, i % 2 ? 0.78 : -0.78]);
  const LAMPS = [[-6.9, -5.4, -1.0, '#ffd0e4'], [-4.4, -2.7, 0.7, '#fff3c4'], [4.4, 2.7, 0.7, '#fff3c4'], [6.9, 5.4, -1.0, '#c8f0ff']].map(([x, ax, az, col]) => ({ x, ax, az, col, cx: ax, cz: az }));
  for (const L of LAMPS) {
    V.set(L.ax - L.x, -LY, L.az - TZ).normalize();
    const can = add(S0, CYL, grey, [L.x - V.x * 0.1, LY + 0.1 - V.y * 0.1, TZ - V.z * 0.1], [0.25, 0.62, 0.25]);
    can.quaternion.setFromUnitVectors(UP, V);
    const lens = add(S0, CYL, flat(L.col), [L.x + V.x * 0.22, LY + 0.1 + V.y * 0.22, TZ + V.z * 0.22], [0.2, 0.04, 0.2]);
    lens.quaternion.copy(can.quaternion);
    add(S0, G.box, ink, [L.x, TY - 0.33, TZ], [0.07, 0.36, 0.07]);
  }
  fuse(S0);
  decor.add(S0);
  // Más plató, fundido en dos mallas: paneles, capiteles, escalones con el trofeo, barandillas, cámaras y guardamalleta
  const clock = { value: 0 };
  {
    const air = { key: [-0.35, 0.75, 0.56], keyCol: '#ffe9f4', sky: '#a08cf0', gnd: '#5a2f8a', k: 0.75, lamps: [[0, 1.6, -3.0, '#ffd27a', 3, 0.6]] };
    const A = bag(air), B2 = bag(air), rn = rng(17), halo = [], GOLD = '#ffd23f', at = (g, x, y, z) => V.set(x, y, z).applyAxisAngle(UP, g.rotation.y).add(g.position).toArray();
    // Paneles acolchados de la pared
    for (let i = -11; i <= 11; i++) for (let j = 0; j < 6; j++) { const x = i * 1.22 + (j % 2) * 0.61, y = 1.25 + j * 1.18; if (Math.abs(x) < 2.7 && y > 2.9 && y < 7) continue; if (LEDX.some((q) => Math.abs(Math.abs(x) - q) < 0.75)) continue; B2.add(cbox(0.92, 0.92, 0.14, 0.07), ['#4a35ae', '#432f9f', '#533cba'][Math.floor(rn() * 3)], [x, y, -4.76], 1, [0, 0, Math.PI / 4], { low: '#2f2080' }); }
    LEDX.forEach((cx, i) => { for (const e of [-1, 1]) {
      A.add(cbox(0.86, 0.5, 0.46, 0.08), '#6a4ee6', [e * cx, 0.85, -4.52], 1, null, { low: '#3a2596' }).add(cbox(0.74, 0.14, 0.4, 0.04), GOLD, [e * cx, 1.17, -4.5]).add(cbox(0.86, 0.4, 0.46, 0.08), '#6a4ee6', [e * cx, 8.95, -4.52]);
      for (const y of [2.6, 4.4, 6.2]) B2.add(cbox(0.66, 0.1, 0.3, 0.03), GOLD, [e * cx, y, -4.54]);
      halo.push([e * cx, 4.6, -4.4, 2.1, 10.5, LED[i % 3], 0.32]);
    } });
    // Zócalo con bombillas
    A.add(cbox(44, 0.13, 0.4, 0.04), GOLD, [0, 0.64, -4.6]); for (let i = -36; i <= 36; i++) B2.add(D.dot, i % 2 ? '#fff3b0' : '#ffb347', [i * 0.44, 0.36, -4.44], [0.075, 0.075, 0.04], null, { glow: true });
    // Escalones bajo la tele con el trofeo en medio y regalos a los lados
    A.add(cbox(6.4, 0.34, 1.5, 0.07), '#5a41cf', [0, 0.17, -3.85], 1, null, { low: '#33218f' }).add(cbox(4.4, 0.34, 1.1, 0.07), '#6f55e8', [0, 0.5, -3.95], 1, null, { low: '#3f2ba6' });
    for (const [w, y, z] of [[6.2, 0.3, -3.08], [4.2, 0.63, -3.38]]) B2.add(D.box, '#ff8fc0', [0, y, z], [w, 0.05, 0.03], null, { glow: true });
    A.add(turned([[0, 0], [0.42, 0], [0.42, 0.1], [0.3, 0.16], [0.27, 0.62], [0.38, 0.7], [0.38, 0.78], [0, 0.78]], 16), '#f4efff', [0, 0.66, -3.95], 1, null, { low: '#8f7ad0' })
      .add(turned([[0, 0], [0.24, 0], [0.2, 0.07], [0.07, 0.13], [0.06, 0.3], [0.2, 0.4], [0.33, 0.62], [0.37, 0.92], [0.31, 0.92], [0.26, 0.66], [0, 0.5]], 18), GOLD, [0, 1.44, -3.95], 1, null, { low: '#d98a1e' });
    for (const e of [-1, 1]) A.add(new THREE.TorusGeometry(0.17, 0.04, 6, 14), GOLD, [e * 0.4, 2.12, -3.95], [1, 1.2, 1]); halo.push([0, 1.95, -3.6, 3, 2.6, '#ffd27a', 0.5]);
    for (const [x, w, h, c, r, y, z] of [[-1.6, 0.62, 0.54, '#2fb7a8', '#fff3b0', 0.67, -3.9], [-1.15, 0.4, 0.36, '#ff5a8f', '#ffffff', 0.67, -3.65], [1.45, 0.7, 0.46, '#3f8cff', '#ffd23f', 0.67, -3.9], [1.5, 0.42, 0.36, '#ffb02e', '#ff3d7f', 1.13, -3.9], [-2.7, 0.5, 0.44, '#9b5cff', '#ffd23f', 0.34, -3.6], [2.7, 0.5, 0.5, '#ff5a8f', '#ffffff', 0.34, -3.6]]) { A.add(cbox(w, h, w * 0.9, 0.04), c, [x, y + h / 2, z]); B2.add(D.box, r, [x, y + h / 2, z], [w * 0.2, h + 0.03, w * 0.93]).add(D.box, r, [x, y + h / 2, z], [w + 0.03, h * 0.2, w * 0.92]); for (const e of [-1, 1]) B2.add(D.dot, r, [x + e * 0.1, y + h + 0.07, z], [0.12, 0.08, 0.06], [0, 0, e * 0.5]); }
    // Marco de la tele: esquinas doradas y altavoces
    for (const e of [-1, 1]) { for (const q of [-1, 1]) A.add(cbox(0.42, 0.42, 0.46, 0.08), GOLD, [e * 2.88, TVY - 0.05 + q * 1.65, TVZ + 0.02]); A.add(cbox(0.44, 2.3, 0.4, 0.08), '#3d3672', [e * 3.3, TVY, TVZ - 0.05], 1, null, { low: '#1f1a48' }); for (let j = 0; j < 4; j++) B2.add(turned([[0, 0], [0.19, 0], [0.17, 0.06], [0.09, 0.06], [0, 0.025]], 14), j % 2 ? '#8d86c8' : '#6d66a6', [e * 3.3, TVY - 0.84 + j * 0.56, TVZ + 0.15], 1, [Math.PI / 2, 0, 0]); }
    // Gradas: tira de luz en cada peldaño, respaldos y barandilla
    for (const e of [-1, 1]) {
      const g = { position: new THREE.Vector3(e * 6.6, 0, -3.5), rotation: { y: -e * 0.3 } }, r = [0, -e * 0.3, 0];
      [[0.9, 0.8], [1.55, 0], [2.2, -0.8]].forEach(([h, z], j) => { B2.add(D.box, LED[j], at(g, 0, h - 0.06, z + 0.41), [4.2, 0.05, 0.03], r, { glow: true }); for (let i = 0; i < 5; i++) A.add(cbox(0.7, 0.42, 0.1, 0.05), '#5b41c4', at(g, (i - 2) * 0.84, h + 0.24, z - 0.33), 1, r, { low: '#3a2790' }); });
      for (let i = 0; i < 6; i++) B2.add(cbox(0.62, 0.62, 0.05, 0.04), i % 2 ? '#ff6fa8' : '#ff8fbe', at(g, -1.83 + i * 0.73, 0.45, 1.28), 1, r);
      for (const q of [-2.2, 2.2]) A.add(turned([[0, 0], [0.13, 0], [0.13, 0.9], [0.19, 0.96], [0.19, 1.04], [0, 1.04]], 10), '#6a4ee6', at(g, q, 0, 1.24)).add(D.ball, GOLD, at(g, q, 1.18, 1.24), 0.15);
    }
    // Guardamalleta y borlas en lo alto
    for (let i = -9; i <= 9; i++) { const x = i * 2.1; for (let j = 0; j < 4; j++) A.add(new THREE.SphereGeometry(1, 14, 5, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), ['#a3123f', '#d3245a', '#ec4478', '#b81a4a'][j], [x, 9.75, -4.35 + j * 0.03], [1.08 - j * 0.2, 1.25 - j * 0.27, 0.16], null, { low: '#7a0f34' }); A.add(D.cone, GOLD, [x + 1.05, 9.35, -4.1], [0.13, 0.5, 0.13]).add(D.ball, GOLD, [x + 1.05, 9.66, -4.1], 0.15); }
    // Cámaras de televisión en las esquinas de delante
    for (const e of [-1, 1]) { const r = [0, e * -0.5 + Math.PI, 0]; A.add(cbox(0.52, 0.42, 0.8, 0.07), '#4a4580', [e * 4.7, 0.66, 3.15], 1, r, { low: '#231f4c' }).add(turned([[0, 0], [0.17, 0], [0.2, 0.3], [0.24, 0.34], [0.18, 0.36], [0, 0.3]], 14), '#6d66a6', [e * 4.7 - e * 0.18, 0.66, 2.8], 1, [-Math.PI / 2, e * 0.5, 0]).add(cbox(0.3, 0.16, 0.34, 0.04), GOLD, [e * 4.7, 0.95, 3.15], 1, r); B2.add(D.dot, '#ff4b5c', [e * 4.7 - e * 0.2, 0.93, 3.5], 0.06, null, { glow: true }); for (const q of [-0.3, 0, 0.3]) A.add(D.pole, '#39336e', [e * 4.7 + q * 0.6, 0.2, 3.15 + Math.abs(q) * 0.4], [0.035, 0.7, 0.035], [0, 0, q]); }
    decor.add(A.mesh({ ink: 0.003 }), B2.mesh(), glows(halo));
    decor.add(motes(clock, { n: 34, box: [-9, 9, 0.4, 7.4, -4.2, 0.4], vel: [0.06, 0.1, 0], size: [0.025, 0.055], cols: ['#ffd9f0', '#bfe6ff', '#fff0b0'], sway: 0.4, alpha: 0.7 }));
  }
  // Telones a los lados
  const folds = [];
  for (const s of [-1, 1]) for (let i = 0; i < 13; i++) folds.push([s * (7.75 + i * 0.36), i]);
  const curtain = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 6, 1, true, -Math.PI / 2, Math.PI), toon('#ffffff', { outline: false }), folds.length);
  folds.forEach(([cx, i], k) => {
    M.compose(P.set(cx, 5.2, -4.56), Q.identity(), SC.set(0.2, 10.4, 0.2)); curtain.setMatrixAt(k, M);
    curtain.setColorAt(k, COL.set(i % 2 ? '#c2183f' : '#e52b62'));
  });
  decor.add(curtain);
  // Público: siluetas de animales con tres tipos de orejas, cada una de un color
  const crowdGeo = (kind) => {
    const g = new THREE.Group();
    const body = toon('#d6d6d6', { outline: false }), light = toon('#ffffff', { outline: false }), dark = toon('#2a2748', { outline: false });
    add(g, SPH, body, [0, 0.36, 0], [0.33, 0.4, 0.28]);
    add(g, SPH, body, [0, 0.92, 0], [0.3, 0.28, 0.27]);
    add(g, SPHS, light, [0, 0.85, 0.2], [0.13, 0.1, 0.1]);
    for (const s of [-1, 1]) {
      add(g, SPHS, dark, [s * 0.11, 0.98, 0.23], 0.04);
      if (kind === 0) add(g, SPHS, body, [s * 0.22, 1.16, 0], [0.1, 0.1, 0.06]);
      else if (kind === 1) add(g, CONE, body, [s * 0.18, 1.24, 0], [0.09, 0.2, 0.07]);
      else add(g, SPHS, body, [s * 0.13, 1.34, 0], [0.06, 0.24, 0.05], [0, 0, -s * 0.15]);
    }
    fuse(g);
    return g.children[0];
  };
  const FUR = ['#c98b5a', '#f2c9a0', '#9aa0b8', '#f6f3ff', '#ffb35c', '#8fdc9a', '#ffc4dd', '#8a6a4a', '#ffe08a', '#b8a4ff'];
  const crowd = [], crowdIM = [0, 1, 2].map((k) => {
    const src = crowdGeo(k), list = seats.filter((_, i) => i % 3 === k);
    const im = new THREE.InstancedMesh(src.geometry, src.material, list.length);
    im.frustumCulled = false;
    list.forEach((st, i) => {
      im.setColorAt(i, COL.set(FUR[(i * 3 + k * 5) % FUR.length]));
      crowd.push({ ...st, im, i, ph: Math.random() * 6.3, f: rand(2.6, 3.8), k: Math.random(), s: rand(0.92, 1.08) });
    });
    decor.add(im);
    return im;
  });
  // Haces de luz de los focos y su charco de luz en el suelo
  const beamGeo = new THREE.CylinderGeometry(0.1, 1, 1, 12, 1, true);
  beamGeo.translate(0, -0.5, 0);
  { const bp = beamGeo.attributes.position, bc = new Float32Array(bp.count * 3);
    for (let i = 0; i < bp.count; i++) bc.fill(0.1 + 0.9 * (1 + bp.getY(i)) ** 2, i * 3, i * 3 + 3);
    beamGeo.setAttribute('color', new THREE.BufferAttribute(bc, 3)); }
  const beams = new THREE.InstancedMesh(beamGeo, lit({ vertexColors: true, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), LAMPS.length);
  const poolGeo = new THREE.CircleGeometry(1, 20);
  poolGeo.rotateX(-Math.PI / 2);
  const pools = new THREE.InstancedMesh(poolGeo, lit({ map: glow, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }), LAMPS.length);
  LAMPS.forEach((L, i) => { beams.setColorAt(i, COL.set(L.col)); pools.setColorAt(i, COL.set(L.col)); });
  beams.frustumCulled = pools.frustumCulled = false;
  decor.add(beams, pools);

  // ---------- Tarima y atriles (a su tamaño: no se escalan) ----------
  const CYL48 = new THREE.CylinderGeometry(1, 1, 1, 48);
  const ra = X + 1.9, rb = 2.35;
  world.add(mesh(CYL48, flat('#ffd23f'), [0, 0.035, 0], [ra + 0.1, 0.07, rb + 0.1]));
  world.add(mesh(CYL48, toon('#6a4ee6'), [0, RISER / 2 + 0.02, 0], [ra, RISER - 0.04, rb]));
  world.add(mesh(CYL48, toon('#8a72ff', { outline: false }), [0, RISER, 0], [ra - 0.45, 0.012, rb - 0.45]));
  {
    const rim = bag({ keyCol: '#ffe9f4', sky: '#a08cf0', gnd: '#5a2f8a', k: 0.8 }), nb = Math.round((ra + rb) * 5) * 2;
    for (let i = 0; i < nb; i++) { const a = (i / nb) * Math.PI * 2; if (Math.sin(a) > -0.25) rim.add(D.dot, i % 2 ? '#fff3b0' : '#ff8fc0', [Math.cos(a) * (ra + 0.03), 0.13, Math.sin(a) * (rb + 0.03)], [0.07, 0.05, 0.05], null, { glow: true }); }
    for (const [q, c] of [[0.86, '#a08cff'], [0.62, '#9a84ff'], [0.4, '#a694ff']]) rim.add(new THREE.RingGeometry(q - 0.012, q, 56).rotateX(-Math.PI / 2), c, [0, RISER + 0.009, 0], [ra, 1, rb], null, { glow: true });
    world.add(rim.mesh());
  }
  const capGeo = new THREE.LatheGeometry([[0.24, 0], [0.24, 0.06], [0.335, 0.07], [0.345, 0.135], [0.3, 0.205], [0.19, 0.255], [0, 0.275]].map(([a, b]) => new THREE.Vector2(a, b)), 16);
  const ringGeo = new THREE.RingGeometry(0.34, 0.47, 20);
  ringGeo.rotateX(-Math.PI / 2);
  const glowGeo = new THREE.PlaneGeometry(2.7, 1.3);
  glowGeo.rotateX(-Math.PI / 2);
  const plateGeo = new THREE.PlaneGeometry(1.82, 0.56);
  const WHITE = new THREE.Color('#ffffff'), BLACK = new THREE.Color('#000000'), HOT = new THREE.Color('#ff8a8a');
  const rig = [];
  pl.forEach((p, i) => {
    const g = new THREE.Group();
    g.position.set((i - (n - 1) / 2) * gap, RISER, 0);
    world.add(g);
    const ti = team.get(p.id), tcol = teams[ti].col;
    const desk = new THREE.Group(), st = new THREE.Group();
    g.add(desk); desk.add(st);
    const white = toon('#f6f3ff'), col = toon(tcol);
    add(st, G.box, ink, [0, 0.06, 0.06], [2.3, 0.12, 1.36]);
    add(st, G.box, white, [0, 0.45, 0.06], [2.06, 0.68, 1.14]);
    for (const s of [-1, 1]) add(st, G.box, col, [s * 1.08, 0.45, 0.06], [0.1, 0.72, 1.2]);
    add(st, G.box, ink, [0, 0.83, 0.06], [2.34, 0.1, 1.4]);
    add(st, G.box, gold, [0, 0.83, 0.765], [2.36, 0.045, 0.03]);
    add(st, CYL, metal, [0, 0.91, BZ], [0.43, 0.08, 0.43]);
    add(st, CYL, grey, [0, 0.95, BZ], [0.35, 0.06, 0.35]);
    add(st, CYL, ink, [0.9, 0.895, 0.5], [0.13, 0.04, 0.13]);
    fuse(st);
    // Frontal iluminado del color de cada uno, con su nombre en una pantallita
    const panelMat = lit({ color: tcol });
    desk.add(mesh(G.box, panelMat, [0, 0.45, 0.635], [1.94, 0.64, 0.04]));
    const plate = cv(416, 128);
    const plateM = new THREE.Mesh(plateGeo, lit({ map: plate.t }));
    plateM.position.set(0, 0.45, 0.665);
    desk.add(plateM);
    // Pulsador de seta
    const capMat = toon('#e8202f', { fresh: true });
    const cap = new THREE.Mesh(capGeo, capMat);
    cap.position.set(0, CAP_Y, BZ);
    desk.add(cap);
    const lampMat = lit({ color: '#4a4d6e' });
    desk.add(mesh(SPHS, lampMat, [0.9, 0.92, 0.5], [0.1, 0.1, 0.1]));
    const ringMat = lit({ color: '#ffffff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(0, 0.9, BZ); ring.visible = false;
    desk.add(ring);
    const glowMat = lit({ map: glow, color: tcol, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false });
    const gl = new THREE.Mesh(glowGeo, glowMat);
    gl.position.set(0, 0.016, 1.2);
    g.add(gl);
    const a = buildAnimal(p);
    a.position.set(0, 0, AZ);
    a.scale.setScalar(ASC);
    g.add(a);
    rig.push({ p, g, a, ti, tcol: new THREE.Color(tcol), desk, cap, capMat, panelMat, lampMat, ring, ringMat, glowMat, plate, plS: { mode: 'name' },
      st: 'idle', pt: 0, style: null, on: 0, down: 0, lit: false, mood: 0, ph: Math.random() * 6, win: 0 });
  });
  const byPid = new Map(rig.map((r) => [r.p.id, r]));
  const animals = new Map(rig.map((r) => [r.p.id, r.a]));
  // Confeti que cae del techo sobre quien gana la ronda (una sola malla)
  const CN = 110;
  const conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.17, 0.11), lit({ side: THREE.DoubleSide }), CN);
  conf.frustumCulled = false; conf.visible = false;
  const cP = new Float32Array(CN * 3), cV = new Float32Array(CN * 3), cR = new Float32Array(CN * 3), cW = new Float32Array(CN * 3);
  let cT = -1;
  ['#ff3d7f', '#3f8cff', '#2fcf76', '#ffd23f', '#9b5cff', '#ffffff'].forEach((c, k) => { for (let i = k; i < CN; i += 6) conf.setColorAt(i, COL.set(c)); });
  world.add(conf);
  function burst(x) {
    cT = 0; conf.visible = true;
    for (let i = 0; i < CN; i++) {
      cP.set([x + rand(-1.8, 1.8), rand(4.4, 7.6), rand(-0.9, 1.1)], i * 3);
      cV.set([rand(-0.7, 0.7), rand(-1.2, 0.6), rand(-0.4, 0.4)], i * 3);
      cR.set([rand(0, 6), rand(0, 6), rand(0, 6)], i * 3);
      cW.set([rand(-7, 7), rand(-7, 7), rand(-7, 7)], i * 3);
    }
  }

  // ---------- Tele: el objetivo de la ronda (nunca el tiempo que va corriendo) y, al final, los resultados ----------
  const tvS = { mode: 'logo', tone: 'idle', head: '', tag: '', tg: 0, foot: '', rows: [], shown: new Set(), gold: new Set(), scale: 1 };
  let tvPulse = 0;
  function tvPaint() {
    const x = TV.x, W = 1024, H = 576, o = tvS, acc = ACC[o.tone] || ACC.idle;
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#1d2f86'); g.addColorStop(1, '#0b1136');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.fillStyle = 'rgba(255,255,255,.05)';
    for (let j = 0; j < 9; j++) for (let i = 0; i < 16; i++) { x.beginPath(); x.arc(32 + i * 64 + (j % 2) * 32, 124 + j * 56, 5, 0, 7); x.fill(); }
    if (o.mode === 'off') { x.fillStyle = '#05050f'; x.fillRect(0, 0, W, H); TV.t.needsUpdate = true; return; }
    if (o.mode === 'logo') {
      txt(x, '¡YA!', 290, W / 2 + 8, 236, '#ff9d2e', '#1d1b3a', 0.1);
      txt(x, '¡YA!', 290, W / 2, 226, '#ffd23f', '#1d1b3a', 0.1);
      txt(x, 'AL MEJOR DE 5', 80, W / 2, 430, '#ffffff', '#1d1b3a', 0.14);
      txt(x, 'Contad los segundos y pulsad lo más cerca que podáis', 36, W / 2, 518, '#cfe0ff', null);
    } else {
      x.fillStyle = acc; x.fillRect(0, 0, W, 96);
      x.fillStyle = 'rgba(255,255,255,.22)'; x.fillRect(0, 0, W, 40);
      x.fillStyle = 'rgba(29,27,58,.3)'; x.fillRect(0, 90, W, 6);
      if (o.mode === 'tgt') {
        txt(x, o.head, 64, 30, 52, '#ffffff', '#1d1b3a', 0.16, 'left');
        if (o.tag) txt(x, o.tag, fit(x, o.tag, 56, 520), W - 30, 52, '#ffffff', '#1d1b3a', 0.16, 'right');
        txt(x, o.run === undefined ? 'OBJETIVO' : `HAY QUE PARAR EN ${fmtS(o.tg)}`, o.run === undefined ? 86 : 66, W / 2, 176, '#9fd4ff', '#0b1136', 0.14);
        const s = o.run === undefined ? fmtS(o.tg) : fmtS(o.run);
        x.font = `278px ${FONT}`; const wn = x.measureText(s).width;
        x.font = `150px ${FONT}`; const ws = x.measureText(' s').width;
        const x0 = (W - wn - ws) / 2;
        txt(x, s, 278, x0, 372, o.run === undefined ? '#ffd23f' : '#7dffb0', '#1d1b3a', 0.09, 'left');
        txt(x, ' s', 150, x0 + wn, 410, '#ffd23f', '#1d1b3a', 0.12, 'left');
        if (o.foot) txt(x, o.foot, 40, W / 2, 536, '#cfe0ff', null);
      } else {
        // Resultados: el objetivo arriba y una fila por jugador, del más cercano al más lejano
        txt(x, `OBJETIVO  ${fmtS(o.tg)} s`, 64, 30, 52, '#ffffff', '#1d1b3a', 0.16, 'left');
        if (o.head) txt(x, o.head, 50, W - 30, 52, '#ffffff', '#1d1b3a', 0.16, 'right');
        const nr = o.rows.length, rh = Math.min(118, 464 / Math.max(1, nr)), y0 = 104 + (464 - rh * nr) / 2;
        o.rows.forEach((p, i) => {
          const cy = y0 + i * rh + rh / 2, v = presses[p.id], vis = o.shown.has(p.id), win = vis && o.gold.has(p.id);
          rr(x, 16, cy - rh / 2 + 5, W - 32, rh - 10, 22);
          x.fillStyle = win ? '#ffd23f' : vis ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.07)'; x.fill();
          const fg = win ? '#1d1b3a' : '#ffffff', st = win ? null : '#0b1136';
          txt(x, `${i + 1}º`, 50, 64, cy + 2, fg, st, 0.16);
          x.beginPath(); x.arc(132, cy, 22, 0, 7); x.fillStyle = p.co; x.fill(); x.lineWidth = 5; x.strokeStyle = '#1d1b3a'; x.stroke();
          txt(x, p.nm, fit(x, p.nm, 54, 300), 168, cy + 2, fg, st, 0.16, 'left');
          if (!vis) { txt(x, '¿?', 60, W - 110, cy + 2, '#9fd4ff', '#0b1136'); return; }
          if (v === undefined) { txt(x, 'No pulsó', 46, W - 36, cy + 2, fg, st, 0.16, 'right'); return; }
          // Barra: hasta dónde llegó, con la marca del objetivo
          const bx = 490, bw = 250, bh = 30;
          rr(x, bx, cy - bh / 2, bw, bh, 15); x.fillStyle = win ? 'rgba(29,27,58,.25)' : 'rgba(255,255,255,.2)'; x.fill();
          rr(x, bx, cy - bh / 2, Math.max(bh, bw * Math.min(1, v / o.scale)), bh, 15); x.fillStyle = p.co; x.fill();
          x.lineWidth = 4; x.strokeStyle = '#1d1b3a'; x.stroke();
          x.fillStyle = win ? '#1d1b3a' : '#ffffff'; x.fillRect(bx + bw * (o.tg / o.scale) - 3, cy - bh / 2 - 7, 6, bh + 14);
          txt(x, `${fmtS(v)} s`, 54, W - 36, cy - 14, fg, st, 0.16, 'right');
          txt(x, `${v >= o.tg ? '+' : '−'}${fmtS(Math.abs(v - o.tg))}`, 34, W - 36, cy + 30, win ? '#1d1b3a' : '#ffd23f', st, 0.2, 'right');
        });
      }
    }
    TV.t.needsUpdate = true;
  }
  // Apagón: se va la luz o vuelve
  let runT = -1;
  function setDark(on) {
    if (!DARK || on === dark) return;
    dark = on;
    darkDiv.classList.toggle('on', on);
    if (on) {
      obDiv.innerHTML = `HAY QUE PARAR EN<b>${fmtS(target)} s</b>`;
      delete tvS.run; tvS.mode0 = tvS.mode; tvS.mode = 'off'; tvPaint();
      tone(420, 0.5, 'sawtooth', 0.09, 0, -380); hiss(0.18, 0.2, 'highpass', 2600); tone(90, 0.35, 'square', 0.08, 0.05, -40);
      stage.big(''); stage.sub('');
    } else { tone(120, 0.12, 'square', 0.08); hiss(0.08, 0.16, 'highpass', 3000, 0.05); if (tvS.mode === 'off') { tvS.mode = tvS.mode0 || 'logo'; tvPaint(); } }
  }
  // En el Apagón, la tele enseña el tiempo hasta que se va la luz (se repinta diez veces por segundo)
  function stepDark(now) {
    if (!DARK) return;
    if (phase === 'go' && dkMs) {
      const e = now - goAt;
      if (e >= dkMs) setDark(true);
      else if (!dark && Math.floor(e / 100) !== runT) { runT = Math.floor(e / 100); tvS.run = Math.max(0, runT * 100); tvPaint(); }
    } else if (dark && phase !== 'go' && phase !== 'intro') { if (now - offAt > 450) setDark(false); }
    if (dark) for (const r of rig) {
      // Ojos en la oscuridad
      const e = r.eye ||= darkDiv.appendChild(Object.assign(document.createElement('div'), { className: 'yaeye', innerHTML: '<i></i><i></i>' }));
      r.a.userData.head.getWorldPosition(EV); EV.y += 0.1; EV.project(stage.camera);
      e.style.transform = `translate(${((EV.x * 0.5 + 0.5) * stage.w).toFixed(1)}px,${((-EV.y * 0.5 + 0.5) * stage.h + (stage.topNow || 0)).toFixed(1)}px) translate(-50%,-50%)`;
    }
  }
  const EV = new THREE.Vector3();
  let offAt = 0;
  function tvSet(patch) { Object.assign(tvS, patch); tvPaint(); tvPulse = 1; }
  // Pantallita de cada atril: el nombre y las rondas ganadas; en el resultado, su tiempo
  function platePaint(r) {
    const x = r.plate.x, W = 416, H = 128, o = r.plS, v = presses[r.p.id];
    x.clearRect(0, 0, W, H);
    rr(x, 3, 3, W - 6, H - 6, 20); x.fillStyle = o.win ? '#ffd23f' : '#1d1b3a'; x.fill();
    const fg = o.win ? '#1d1b3a' : '#ffffff';
    if (o.mode === 'name') {
      txt(x, r.p.nm, fit(x, r.p.nm, 66, W - 44), W / 2, 50, fg, null);
      for (let i = 0; i < 3; i++) {
        x.beginPath(); x.arc(W / 2 + (i - 1) * 46, 101, 13, 0, 7);
        x.fillStyle = i < pts[r.ti] ? '#2fcf76' : '#3a3862'; x.fill();
        x.lineWidth = 4; x.strokeStyle = '#ffffff'; x.stroke();
      }
    } else if (v === undefined) txt(x, 'No pulsó', 62, W / 2, 66, fg, null);
    else {
      txt(x, `${fmtS(v)} s`, 76, W / 2, 50, fg, null);
      txt(x, `${v >= target ? '+' : '−'}${fmtS(Math.abs(v - target))}`, 40, W / 2, 103, o.win ? '#1d1b3a' : '#ffd23f', null);
    }
    r.plate.t.needsUpdate = true;
  }
  const plateSet = (r, mode, win = false) => { r.plS.mode = mode; r.plS.win = win; platePaint(r); };

  // ---------- Cámara: plano general al empezar y se acerca; después se mece un poco ----------
  const camHome = new THREE.Vector3(), camLook = new THREE.Vector3();
  let K = 1;
  const introAt = performance.now();
  function placeCam(t) {
    const k = 1 - ease((performance.now() - introAt) / 2300);
    stage.camera.position.set(camHome.x + Math.sin(t * 0.23) * 0.22 * K * (1 - k), camHome.y + (k * 2.6 + Math.sin(t * 0.31) * 0.05) * K, camHome.z + k * 7.5 * K);
    stage.camera.lookAt(camLook);
  }
  stage.onResize = (asp) => {
    const d = Math.max(11, (span / 2) / Math.tan(THREE.MathUtils.degToRad(20)) / asp + 2.5);
    K = d / D0;
    decor.scale.setScalar(K);
    camHome.set(0, 4.0 * K, D0 * K); camLook.set(0, 2.84 * K, -1.5 * K);
    placeCam(stage.t);
  };
  stage.onResize((stage.w || innerWidth) / (stage.h || innerHeight));

  // ---------- Manotazo: llega al botón en un suspiro y el número viene después ----------
  // tp: segundos desde que llegó la pulsación. Deja en r.on (0 a 1) cuánto está el animal sobre el botón.
  function pose(r, tp) {
    const a = r.a, ud = a.userData, s = r.style;
    const k = clamp(tp / HIT, 0, 1), hit = k * k, h = Math.max(0, tp - HIT);
    const back = ease((h - REL[s]) / (END[s] - HIT - REL[s] - 0.3));
    const on = hit * (1 - back), imp = tp >= HIT ? Math.exp(-h * 12) : 0;
    r.on = on;
    a.position.set(0, 0, AZ); a.rotation.set(0, 0, 0); a.scale.setScalar(ASC);
    ud.arms[0].rotation.x = ud.arms[1].rotation.x = 0;
    const hop = (y1, z1) => {
      a.position.y = lerp(0, y1, on) + (k < 1 ? Math.sin(k * Math.PI) * 0.3 : Math.sin(back * Math.PI) * 0.75);
      a.position.z = lerp(AZ, z1, on);
      a.scale.y = ASC * (1 + (k < 1 ? Math.sin(k * Math.PI) * 0.22 : -imp * 0.2));
    };
    if (s === 'cabeza') {
      // Cabezazo: se tira de cabeza contra el botón y se queda un momento viendo las estrellas.
      a.rotation.x = 0.56 * on + Math.sin(h * 45) * 0.05 * imp;
      ud.head.scale.set(1 + imp * 0.1, 1 - imp * 0.14, 1 + imp * 0.1);
      ud.arms[0].rotation.x = ud.arms[1].rotation.x = 0.9 * on;
      if (h > REL.cabeza) ud.head.rotation.z += Math.sin(h * 17) * 0.24 * Math.exp(-(h - REL.cabeza) * 2.6);
    } else if (s === 'puno') {
      // Puñetazo de goma: el brazo se estira hasta el botón y vuelve como un látigo; después, puño en alto.
      a.rotation.x = 0.16 * on; a.position.x = -0.1 * on; a.rotation.z = Math.sin(h * 40) * 0.05 * imp;
      const arm = ud.arms[1], up = clamp((h - REL.puno - 0.12) / 0.5, 0, 1);
      arm.rotation.x = -2.7 * Math.sin(up * Math.PI);
      if (on > 0.001) {
        ud.rig.updateWorldMatrix(true, false);
        V.set(0, CAP_TOP - 0.02 - 0.07 * r.down, BZ).applyMatrix4(r.desk.matrixWorld);
        ud.rig.worldToLocal(V).sub(arm.position);
        const len = V.length();
        Q.setFromUnitVectors(DOWN, V.normalize());
        arm.quaternion.slerp(Q, on);
        arm.scale.set(1 + 0.35 * on, lerp(1, len / 0.36, on), 1 + 0.35 * on);
      } else arm.scale.set(1, 1, 1);
    } else if (s === 'salto') {
      // De un bote se planta encima del botón, brazos en alto.
      hop(CAP_TOP - 0.09, BZ);
      ud.arms[0].rotation.x = ud.arms[1].rotation.x = -2.6 * on;
    } else {
      // De culo: media vuelta en el aire y se sienta encima.
      hop(CAP_TOP - 0.2, BZ - 0.04);
      a.rotation.y = Math.PI * on;
      a.rotation.x = -0.2 * on;
      a.rotation.z = Math.sin(h * 22) * 0.12 * on * (h > 0 ? 1 : 0);
    }
  }
  const settle = (r) => {
    const ud = r.a.userData;
    for (const arm of ud.arms) arm.scale.set(1, 1, 1);
    ud.head.scale.set(1, 1, 1);
    r.a.scale.setScalar(ASC);
  };

  let phase = 'intro', goAt = 0, round = 0, presses = {}, target = 0;
  const pts = teams.map(() => 0), errSum = teams.map(() => 0);
  const sender = liveSender(info, 'ya', 100);
  let lastLive = { ph: 'intro' };
  const live = (o) => { lastLive = o; sender(o, true); };
  const pips = (k) => `<span class="pips">${[0, 1, 2].map((i) => `<i class="${i < k ? 'on' : ''}"></i>`).join('')}</span>`;
  const drawHud = () => { const mx = Math.max(...pts); scoreHud(stage, info, pts.map(pips), '', pts.map((v, i) => (v && v === mx ? i : -1))); };
  drawHud();
  for (const r of rig) platePaint(r);
  tvPaint();
  const dbg = MGDBG.dbg ? (MGDBG.dbg.ya = { stage, rig, phase: () => phase, go: [], lat: [], probe: (pid) => { const r = byPid.get(pid); return { cap: r.down, pose: r.on }; } }) : null;

  // Sonidos del plató
  const goSound = (d = 0) => { tone(990, 0.26, 'square', 0.12, d); tone(1485, 0.2, 'square', 0.05, d); };
  const hitSound = () => { tone(165, 0.1, 'sine', 0.24, 0, -75); hiss(0.04, 0.16, 'highpass', 2800); tone(1240, 0.07, 'square', 0.04, 0.005); };
  const applause = (dur = 1.8) => { for (let i = 0, m = Math.floor(dur / 0.05); i < m; i++) hiss(0.045, (0.03 + Math.random() * 0.04) * Math.min(1, (m - i) / 8), 'bandpass', 1300 + Math.random() * 2600, i * 0.05 + Math.random() * 0.03, 0, 1.2); };
  // Ambiente: cuánto se mueve el público, a dónde miran los focos y qué luce
  let cheer = 0, cheerTo = 0.2, cheerUntil = 0, winX = null, bulbT = 0, bulbOn = false;
  const crowdSay = (v, secs = 0) => { cheerTo = v; cheerUntil = secs ? performance.now() + secs * 1000 : 0; };

  function press(pid, ms) {
    if (phase !== 'go' || presses[pid] !== undefined) return;
    const r = byPid.get(pid);
    if (!r) return;
    presses[pid] = Math.max(0, Math.round(ms));
    // El golpe se ve y se oye ya: el botón baja y el animal llega en HIT segundos
    r.st = 'press'; r.pt = performance.now(); r.lit = true; r.seen = false;
    r.style = PRESS_STYLES[Math.floor(Math.random() * PRESS_STYLES.length)];
    r.capMat.emissive.copy(HOT);
    r.lampMat.color.set('#fff3a8');
    r.ring.visible = true;
    hitSound();
    if (cheerTo < 0.3) { cheer = Math.max(cheer, 0.28); }
  }

  info.input = (pid, mi) => {
    if (!mi || mi.k !== 'ya' || mi.r !== round || typeof mi.t !== 'number' || !isFinite(mi.t)) return;
    const p = pl.find((q) => q.id === pid);
    if (!p || p.bot) return;
    press(pid, clamp(mi.t, 0, 30000));
  };

  // Un bot ocupa el sitio de quien se ha ido con la cuenta en marcha: pulsa él por quien falta
  info.onSeat = (pid, bot) => {
    if (!bot || phase !== 'go' || presses[pid] !== undefined) return;
    const r0 = round, el = performance.now() - goAt, at = Math.max(el + 300, target + gauss() * sdOf(pl.find((q) => q.id === pid) || {}, target));
    setTimeout(() => { if (round === r0 && phase === 'go' && presses[pid] === undefined) press(pid, at); }, at - el);
  };

  // ---------- Salida a una hora fijada de antemano ----------
  // La hora (del reloj de la tablet) viaja en el aviso de «preparados»: los móviles dan su señal en ese instante.
  let goHost = 0, goDone = null, beeped = false;
  function fireGo() {
    if (phase !== 'ready' || !goHost) return;
    const late = hostNow() - goHost;      // algo negativo si lo lanza el fotograma que se va a pintar justo a la hora
    phase = 'go'; goAt = performance.now() - late;
    live({ ph: 'go', r: round, tg: target, go: goHost, ...(dkMs ? { dk: dkMs } : {}) });
    if (!beeped) goSound(0);
    flashEl(flashDiv, 0.8, 460);
    stage.big('¡YA!', 'pop go'); stage.sub('');
    tvSet({ tone: 'go', tag: DARK ? '¡SE VA LA LUZ!' : '¡YA! CONTAD' });
    crowdSay(0.02);
    const r0 = round;
    for (const p of pl) if (p.bot) {
      const at = Math.max(250, target + gauss() * (r0 ? sdOf(p, target) : 230));
      setTimeout(() => { if (round !== r0) return; press(p.id, at); info.dedo?.toca(p.id, '#cmbtn', 260); }, Math.max(0, at - late));
    }
    if (dbg) dbg.go.push({ r: round, at: performance.timeOrigin + performance.now(), go: goHost, late: Math.round(late * 10) / 10 });
    const f = goDone; goDone = null;
    if (f) f();
  }
  // Devuelve true si se ha dado la salida (false si se corta antes, como al saltar el ensayo).
  async function giveGo(lead, keep) {
    goHost = Math.round(hostNow() + lead); beeped = false;
    phase = 'ready';
    dkMs = DARK ? Math.round(clamp(target * rand(0.36, 0.56), 220, 3400)) : 0; runT = -1;
    live({ ph: 'ready', r: round, tg: target, go: goHost, ...(dkMs ? { dk: dkMs } : {}) });
    await new Promise((res) => {
      goDone = res;
      const tick = () => {
        if (phase !== 'ready') return;
        if (!keep() || !stage.alive) { goHost = 0; goDone = null; res(); return; }
        const rem = goHost - hostNow();
        // El pitido se programa con antelación para que suene clavado aunque la tablet vaya justa (en el ensayo no: se puede cortar)
        if (!beeped && round > 0 && rem < 240) { beeped = true; goSound(Math.max(0, rem) / 1000); }
        if (rem <= 0) fireGo();
        else setTimeout(tick, rem > 45 ? Math.min(rem - 30, 150) : Math.max(1, rem));
      };
      tick();
    });
    return phase === 'go';
  }

  stage.frame = (dt, t) => {
    const now = performance.now();
    if (phase === 'ready' && goHost && hostNow() >= goHost - 9) fireGo();
    placeCam(t);
    stepDark(now);
    for (const r of rig) {
      const ud = r.a.userData;
      let tp = -1;
      if (r.st === 'press') {
        tp = (now - r.pt) / 1000;
        animateAnimal(r.a, t, 0, 0);
        pose(r, tp);
        if (dbg && !r.seen && tp >= HIT) { r.seen = true; dbg.lat.push(Math.round((now - r.pt) * 10) / 10); }
        if (tp >= END[r.style]) { r.st = 'done'; settle(r); }
      } else {
        r.on = 0;
        r.a.position.set(0, 0, AZ);
        r.a.rotation.set(0, 0, 0);
        ud.arms[0].rotation.x = ud.arms[1].rotation.x = 0;
        if (r.mood) animateAnimal(r.a, t, r.mood > 0 ? (t * 1.7 + r.ph) % 1 : 0, r.mood, 0.7);
        else {
          // Nervios: tiembla, mira a los lados y se frota las manos (quien ya ha pulsado se queda tranquilo).
          const nerv = r.st === 'done' ? 0.12 : phase === 'go' ? 1 : phase === 'ready' ? 0.6 : 0.25;
          animateAnimal(r.a, t * (1 + nerv * 1.5), 0, 0);
          r.a.rotation.y = Math.sin(t * 2.1 + r.ph) * 0.25 * nerv;
          r.a.position.x = Math.sin(t * 31 + r.ph) * 0.025 * nerv;
          ud.arms[0].rotation.x = ud.arms[1].rotation.x = -0.6 * nerv + Math.sin(t * 14 + r.ph) * 0.15 * nerv;
        }
      }
      // Botón: baja con el golpe, aguanta mientras lo aprietan y salta de vuelta
      const pr = r.st === 'press' ? tp : r.st === 'done' ? 9 : -1;
      if (pr >= 0) {
        const rel = HIT + REL[r.style], u = pr - rel;
        r.down = pr < rel ? Math.min(1, pr / HIT) ** 2 : Math.exp(-u * 7) * Math.cos(u * 20);
        const fl = Math.exp(-pr * 6), u2 = pr / 0.3, imp = pr >= HIT ? Math.exp(-(pr - HIT) * 13) : 0;
        r.capMat.emissive.copy(BLACK).lerp(HOT, Math.max(0.3, fl));
        r.panelMat.color.copy(r.tcol).lerp(WHITE, fl * 0.85);
        r.ring.visible = u2 < 1;
        if (u2 < 1) { r.ring.scale.setScalar(1 + u2 * 2.2); r.ringMat.opacity = 0.9 * (1 - u2); }
        r.desk.scale.set(1 + imp * 0.03, 1 - imp * 0.07, 1 + imp * 0.03);
        r.glowMat.opacity = 0.6 + fl * 0.4;
      } else {
        r.down = 0;
        const w = r.win ? 0.5 + 0.5 * Math.sin(t * 9) : 0;
        r.panelMat.color.copy(r.tcol).lerp(WHITE, w * 0.6);
        r.glowMat.opacity = 0.4 + w * 0.5;
      }
      r.cap.position.y = CAP_Y - 0.07 * r.down;
      r.cap.scale.y = 1 - 0.2 * Math.max(0, r.down);
    }
    clock.value = t;
    // Público
    if (cheerUntil && now > cheerUntil) { cheerUntil = 0; cheerTo = 0.2; }
    cheer += (cheerTo - cheer) * Math.min(1, dt * 4);
    for (const c of crowd) {
      const b = Math.abs(Math.sin(t * c.f * (1 + cheer * 1.5) + c.ph));
      const sq = 1 + (b - 0.5) * 0.1 * (0.3 + cheer);
      P.set(c.x, c.y + b * (0.03 + cheer * (0.2 + c.k * 0.25)), c.z);
      Q.setFromEuler(E.set(0, c.ry + Math.sin(t * 1.3 + c.ph) * 0.2, Math.sin(t * 2.1 + c.ph) * 0.05 * (1 + cheer * 2.5)));
      SC.set(c.s / Math.sqrt(sq), c.s * sq, c.s / Math.sqrt(sq));
      c.im.setMatrixAt(c.i, M.compose(P, Q, SC));
    }
    for (const im of crowdIM) im.instanceMatrix.needsUpdate = true;
    // Focos: se pasean despacio; en la cuenta se quedan casi quietos y con ganador van todos a su atril
    const sway = phase === 'go' ? 0.15 : phase === 'ready' ? 0.5 : 1;
    LAMPS.forEach((L, i) => {
      let ax = L.ax + Math.sin(t * 0.43 + i * 1.7) * 1.1 * sway, az = L.az + Math.cos(t * 0.31 + i * 2.3) * 0.8 * sway;
      if (winX !== null) { ax = winX / K + Math.sin(t * 2.3 + i * 1.6) * 0.5; az = 0.3 + Math.cos(t * 2 + i * 1.6) * 0.4; }
      L.cx += (ax - L.cx) * Math.min(1, dt * 3.5); L.cz += (az - L.cz) * Math.min(1, dt * 3.5);
      V.set(L.cx - L.x, -LY, L.cz - TZ);
      const len = V.length();
      Q.setFromUnitVectors(DOWN, V.normalize());
      beams.setMatrixAt(i, M.compose(P.set(L.x, LY, TZ), Q, SC.set(1.25, len, 1.25)));
      pools.setMatrixAt(i, M.compose(P.set(L.cx, 0.02, L.cz), Q.identity(), SC.set(1.75, 1, 1.3)));
    });
    beams.instanceMatrix.needsUpdate = pools.instanceMatrix.needsUpdate = true;
    // Bombillas del rótulo, cartel de aplausos, piloto y marco de la tele
    const every = cheerTo > 0.8 ? 0.12 : 0.34;
    if (t - bulbT > every) {
      bulbT = t; bulbOn = !bulbOn;
      bulbs[0].material.color.set(bulbOn ? '#fff3b0' : '#b47a14');
      bulbs[1].material.color.set(bulbOn ? '#b47a14' : '#fff3b0');
    }
    applauseSign.material.color.set(cheerTo > 0.8 && Math.sin(t * 20) > -0.3 ? '#ffffff' : '#3b3566');
    onAir.material.color.set(phase === 'ready' || phase === 'go' ? '#ffffff' : '#3b3566');
    tvPulse = Math.max(0, tvPulse - dt * 2.6);
    tvBorder.material.color.set(ACC[tvS.tone] || ACC.idle).lerp(WHITE, tvPulse);
    // Confeti
    if (cT >= 0) {
      cT += dt;
      const fade = clamp((4.2 - cT) / 0.5, 0, 1);
      for (let i = 0; i < CN; i++) {
        const o = i * 3;
        if (cP[o + 1] > 0.24) {
          cV[o + 1] = Math.max(-2.5, cV[o + 1] - 4.5 * dt);
          cP[o] += (cV[o] + Math.sin(t * 5 + i) * 0.7) * dt; cP[o + 1] += cV[o + 1] * dt; cP[o + 2] += cV[o + 2] * dt;
          cR[o] += cW[o] * dt; cR[o + 1] += cW[o + 1] * dt; cR[o + 2] += cW[o + 2] * dt;
        }
        Q.setFromEuler(E.set(cR[o], cR[o + 1], cR[o + 2]));
        conf.setMatrixAt(i, M.compose(P.set(cP[o], cP[o + 1], cP[o + 2]), Q, SC.setScalar(fade)));
      }
      conf.instanceMatrix.needsUpdate = true;
      if (cT > 4.2) { cT = -1; conf.visible = false; }
    }
  };

  const resetRig = () => {
    for (const r of rig) {
      r.st = 'idle'; r.mood = 0; r.lit = false; r.win = 0; r.down = 0;
      settle(r);
      r.capMat.emissive.copy(BLACK);
      r.lampMat.color.set('#4a4d6e');
      r.ring.visible = false;
      r.desk.scale.set(1, 1, 1);
      plateSet(r, 'name');
    }
    winX = null;
  };
  const err = (pid) => (presses[pid] === undefined ? Infinity : Math.abs(presses[pid] - target));
  const tvRows = (gold) => {
    const rows = [...pl].sort((a, b) => err(a.id) - err(b.id));
    tvSet({ mode: 'rev', tone: 'rev', head: round ? `RONDA ${round}` : 'PRUEBA', rows, shown: new Set(), gold, scale: Math.max(target * 1.5, ...Object.values(presses).map((v) => v * 1.05)) });
    return rows;
  };

  // ---------- Rondas ----------
  stage.big(DARK ? '¡Apagón!' : '¡YA!', 'pop'); stage.sub(DARK ? 'La tele cuenta… hasta que se va la luz' : 'Al mejor de 5: quien gane 3 rondas');
  stage.help(DARK ? 'Seguid el tiempo en la tele; cuando se vaya la luz, seguid contando y pulsad a oscuras' : 'Cuando salga ¡YA! en vuestro móvil, contad y pulsad el botón rojo');
  if (DARK) { darkDiv.classList.add('in'); hiss(0.3, 0.12, 'highpass', 2600, 0.1); setTimeout(() => darkDiv.classList.remove('in'), 1100); }
  live({ ph: 'intro' });
  sfx.round(); applause(1.6); crowdSay(1, 2.2);
  await wait(2400);
  stage.big(''); stage.sub('');
  stage.el.classList.add('yr');
  const remote = pl.some((p) => !p.bot);
  // Ensayo: una ronda de prueba con un tiempo corto, que no cuenta.
  if (info.mg.prac && remote && !MGDBG.noprac) {
    let on = true;
    const pwait = async (ms) => { const t = performance.now(); while (on && stage.alive && performance.now() - t < ms) await wait(40); return on; };
    const trial = (async () => {
      round = 0; presses = {}; target = 2000;
      tvSet({ mode: 'tgt', tone: 'idle', head: 'PRUEBA', tag: 'NO CUENTA', tg: target, foot: 'Contad y pulsad el botón rojo de vuestro móvil' });
      phase = 'tgt'; live({ ph: 'tgt', r: 0, tg: target });
      if (!(await pwait(1500))) return;
      tvSet({ tone: 'ready', tag: 'PREPARADOS…' });
      if (!(await giveGo(1100, () => on))) return;
      setTimeout(() => { if (on && round === 0 && phase === 'go') stage.big(''); }, 900);
      while (on && stage.alive && performance.now() - goAt < target + 3000 && Object.keys(presses).length < pl.length) await wait(50);
      if (!on) return;
      phase = 'rev'; offAt = performance.now(); delete tvS.run;
      stage.big('');
      if (!(await pwait(700))) return;
      const rows = tvRows(new Set());
      rows.forEach((p) => { tvS.shown.add(p.id); plateSet(byPid.get(p.id), 'time'); });
      tvPaint();
      live({ ph: 'rev', r: 0, tg: target, res: presses, w: [] });
    })();
    const had = await practice(stage, info, () => sender(lastLive));
    on = false;
    await trial;
    if (had) {
      setDark(false); delete tvS.run;
      presses = {}; phase = 'intro'; goHost = 0;
      resetRig();
      stage.big(''); stage.sub('');
      tvSet({ mode: 'logo', tone: 'idle' });
    }
  }
  for (round = 1; round <= 9; round++) {
    if (!stage.alive) break;
    presses = {};
    resetRig();
    target = Math.round(rand(50, 600)) * 10;   // de 0,50 a 6,00 s
    phase = 'tgt';
    tvSet({ mode: 'tgt', tone: 'idle', head: `RONDA ${round}`, tag: '', tg: target, foot: DARK ? 'Memorizadlo: a mitad de la cuenta se va la luz' : 'Gana quien pulse más cerca de ese tiempo' });
    stage.big(`Ronda ${round}`, 'pop');
    stage.sub(`Objetivo: ${fmtS(target)} segundos`);
    live({ ph: 'tgt', r: round, tg: target });
    sfx.turn(); crowdSay(0.45, 1.2);
    await wait(1300);
    stage.big('');
    await wait(1500);
    stage.sub('Preparados…');
    tvSet({ tone: 'ready', tag: 'PREPARADOS…' });
    crowdSay(0.05);
    if (!(await giveGo(rand(1300, 2800), () => true))) break;
    const limit = target + 3500 + (remote ? 1500 : 0);
    let hid = false;
    while (stage.alive && performance.now() - goAt < limit && Object.keys(presses).length < pl.length) {
      await wait(50);
      if (!hid && performance.now() - goAt > (DARK ? Math.min(900, dkMs - 60) : 900)) { hid = true; stage.big(''); if (!DARK) stage.sub('El tiempo corre en secreto…'); }
    }
    phase = 'rev'; offAt = performance.now(); delete tvS.run;
    stage.big(''); stage.sub('');
    await wait(900);
    // Resultado: redoble y la tele va destapando del más lejano al más cercano; cada atril enseña su tiempo.
    const best = teams.map((tm) => Math.min(...tm.ids.map(err)));
    const top = Math.min(...best);
    const winners = isFinite(top) ? best.map((b, i) => (b === top ? i : -1)).filter((i) => i >= 0) : [];
    winners.forEach((i) => { pts[i]++; });
    best.forEach((b, i) => { errSum[i] += isFinite(b) ? b : 10000; });
    for (const p of pl) if (isFinite(err(p.id))) info.rec[p.id] = Math.min(info.rec[p.id] ?? 99, err(p.id) / 1000);
    const bestPid = new Set(winners.map((i) => teams[i].ids.reduce((x, y) => (err(y) < err(x) ? y : x))));
    const rows = tvRows(bestPid);
    crowdSay(0.3);
    sfx.drum(0.25 + rows.length * 0.42 + 0.2);
    for (let i = rows.length - 1; i >= 0; i--) {
      await wait(i === 0 ? 650 : 420);
      const p = rows[i];
      tvS.shown.add(p.id);
      tvSet({});
      plateSet(byPid.get(p.id), 'time', bestPid.has(p.id));
      if (i) sfx.tick();
    }
    for (const r of rig) { r.mood = winners.includes(r.ti) ? 1 : -1; r.win = bestPid.has(r.p.id) ? 1 : 0; }
    live({ ph: 'rev', r: round, tg: target, res: presses, w: [...bestPid] });
    drawHud();
    if (winners.length) {
      const wr = byPid.get([...bestPid][0]);
      winX = wr ? wr.g.position.x : 0;
      burst(winX);
      sfx.good(); applause(2.2); crowdSay(1, 3.4);
    } else { sfx.bad(); crowdSay(0.1); }
    await wait(4300);
    const mx = Math.max(...pts);
    if (mx >= 3 && pts.filter((v) => v === mx).length === 1) break;
  }
  phase = 'end'; setDark(false); darkDiv.remove();
  const rank = rankBy(pts, errSum);
  live({ ph: 'end' });
  // El podio final usa su propio escenario: fuera el plató y los ajustes de esta pantalla
  root.visible = false;
  stage.el.classList.remove('ya', 'yr');
  flashDiv.remove();
  await podium(stage, info, rank, animals);
  return rank;
}

// ---------- Mando del móvil: un botón rojo ----------
// La señal de ¡YA! (vibración, botón encendido, pitido) y el principio de la cuenta. start: hora de este móvil (nowMs).
function yaFire(g, r, start) {
  clearTimeout(g.tm); g.tm = 0; g.armR = null;
  const { btn, st, fx } = g.ui;
  g.round = r;
  g.goAt = performance.now() - (nowMs() - start);
  haptic(70);
  btn.className = 'yab';
  st.textContent = '¡YA!'; st.className = 'st yast go';
  fx.style.background = '#ffd23f'; flashEl(fx, 0.6, 380);
  sfx.go();
  // Apagón: a los dk ms se apaga también el móvil (queda el botón en penumbra)
  if (g.dk) { clearTimeout(g.dkT); g.dkT = setTimeout(() => { if (g.goAt && g.pressed !== g.round) { g.ui.dark.classList.add('on'); st.textContent = '¡Sin luz! Sigue contando…'; st.className = 'st yast'; haptic([20, 40, 20]); } }, Math.max(0, g.dk - (performance.now() - g.goAt))); }
  if (MGDBG.dbg) (MGDBG.dbg.yaGo = MGDBG.dbg.yaGo || []).push({ r, at: performance.timeOrigin + performance.now(), late: Math.round((nowMs() - start) * 10) / 10 });
}
// Deja la señal programada para la hora L (de este móvil). El último tramo se espera aparte para llegar más fino.
function yaArm(g, r, L) {
  if (g.armR === r && Math.abs(g.armL - L) < 2) return;
  clearTimeout(g.tm);
  g.armR = r; g.armL = L;
  const tick = () => {
    const rem = L - nowMs();
    if (rem > 50) g.tm = setTimeout(tick, rem - 35);
    else if (rem > 0.5) g.tm = setTimeout(tick, rem);
    else yaFire(g, r, L);
  };
  tick();
}
export function ctrl(c) {
  const { el, g, mg, mine, lv, send } = c;
  if (c.first) {
    yaCss();
    Object.assign(g, { round: null, pressed: null, goAt: 0, tm: 0, armR: null, armL: 0, shown: '' });
    el.innerHTML = '<div class="yadk" id="cmdk"></div><div class="yafx" id="cmfx"></div><div class="st yast" id="cmst">Mira la pantalla…</div><button class="yab off" id="cmbtn" aria-label="Botón rojo"></button><p id="cmres">&nbsp;</p>';
    const btn = el.querySelector('#cmbtn'), st = el.querySelector('#cmst'), fx = el.querySelector('#cmfx');
    g.ui = { btn, st, fx, res: el.querySelector('#cmres'), dark: el.querySelector('#cmdk') };
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (!g.goAt || g.pressed === g.round) return;
      // La hora del toque es la del propio toque (no la de cuando el navegador llega a atenderlo)
      const pn = performance.now(), ts = sello(e) > 0 && sello(e) <= pn + 2 && pn - sello(e) < 150 ? sello(e) : pn;
      const t = Math.max(0, Math.round(ts - g.goAt));
      g.pressed = g.round;
      haptic(45);                                             // lo primero, que el dedo lo note
      send({ g: mg.n, k: 'ya', r: g.round, t }, true);        // y la jugada sale ya, por la vía rápida
      btn.className = 'yab dn off';
      st.textContent = '¡Pulsado!'; st.className = 'st yast';
      fx.style.background = '#ffffff'; flashEl(fx, 0.5, 220);
      sfx.pop();
    });
    c.onLeave(() => { clearTimeout(g.dkT); clearTimeout(g.tm); g.tm = 0; g.armR = null; });
  }
  const { btn, st, res } = g.ui;
  if (!lv) return;
  const trial = lv.r === 0;
  g.dk = Number(lv.dk) || 0;
  if (lv.ph !== 'go') { clearTimeout(g.dkT); g.ui.dark.classList.remove('on'); }
  const tgTxt = `${trial ? 'Prueba' : 'Objetivo'}: <b>${fmtS(lv.tg)} s</b>`;
  // Una señal programada solo vale para su ronda y mientras la tablet siga en «preparados» o en «ya»
  if (g.armR !== null && (lv.r !== g.armR || (lv.ph !== 'ready' && lv.ph !== 'go'))) { clearTimeout(g.tm); g.tm = 0; g.armR = null; }
  if ((lv.ph === 'go' || lv.ph === 'ready') && typeof lv.r === 'number' && lv.r !== g.round) {
    // Con el reloj en hora con la tablet y la hora de salida en el aviso, la señal se da en ese instante exacto
    const sync = clockOk() && typeof lv.go === 'number' && isFinite(lv.go);
    const L = sync ? toLocal(lv.go) : 0, rem = sync ? L - nowMs() : 0;
    if (g.shown !== 'r' + lv.r) {
      g.shown = 'r' + lv.r; g.goAt = 0;
      btn.className = 'yab off';
      st.textContent = 'Preparados…'; st.className = 'st yast';
      res.innerHTML = tgTxt; res.dataset.r = '';
    }
    if (lv.ph === 'go') {
      // La tablet ya ha dado la salida: si aún no ha sonado aquí, suena ahora. La cuenta empieza en la hora común
      // si ya ha pasado, y si no (o sin reloj común), en este momento, que es cuando el móvil ve el ¡YA!
      yaFire(g, lv.r, sync && rem <= 0 && rem > -20000 ? L : nowMs());
    } else if (sync && rem <= 8000) {
      if (rem <= 0) yaFire(g, lv.r, rem > -20000 ? L : nowMs());
      else yaArm(g, lv.r, L);
    }
  } else if (lv.ph === 'tgt' && lv.r !== g.round && g.shown !== 't' + lv.r) {
    g.shown = 't' + lv.r; g.goAt = 0;
    btn.className = 'yab off';
    st.textContent = trial ? 'Ronda de prueba' : `Ronda ${lv.r}`; st.className = 'st yast';
    res.innerHTML = tgTxt; res.dataset.r = '';
  } else if (lv.ph === 'rev' && lv.r === g.round && res.dataset.r !== String(lv.r)) {
    res.dataset.r = String(lv.r);
    g.goAt = 0;
    btn.className = 'yab off';
    const v = lv.res && typeof lv.res[mine.id] === 'number' ? lv.res[mine.id] : null;
    const won = Array.isArray(lv.w) && lv.w.includes(mine.id);
    st.textContent = trial ? 'Era de prueba' : won ? '¡Ronda para ti!' : 'Esta ronda, no';
    st.className = 'st yast';
    res.innerHTML = v === null ? `No llegaste a pulsar. Era ${fmtS(lv.tg)} s.` : `Pulsaste a los <b>${fmtS(v)} s</b>: ${v >= lv.tg ? 'te pasaste' : 'te faltó'} ${fmtS(Math.abs(v - lv.tg))}. Era ${fmtS(lv.tg)} s.`;
    if (!trial) haptic(won ? 50 : [60, 40, 60]);
  } else if (lv.ph === 'intro' && g.round !== null && g.shown !== 'i') {
    g.shown = 'i'; g.goAt = 0;
    btn.className = 'yab off';
    st.textContent = '¡Ahora va en serio!'; st.className = 'st yast'; res.innerHTML = '&nbsp;';
  } else if (lv.ph === 'end' && g.shown !== 'e') {
    g.shown = 'e'; g.goAt = 0;
    btn.className = 'yab off';
    st.textContent = '¡Mira el podio en la pantalla!'; st.className = 'st yast';
    res.innerHTML = '&nbsp;';
  }
}

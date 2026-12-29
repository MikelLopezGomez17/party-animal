// Dale al saco: 30 segundos pegándole a un saco de boxeo. En el móvil hay dos botones, uno por guante:
// cada pulsación del botón es un puñetazo, con un dedo o con cinco (dejar el dedo apoyado no cuenta). El móvil cuenta sus propios golpes con su reloj
// y manda el total ya contado, así el retraso de la red no pierde ninguno. Gana quien más golpes da.
// Versión sorpresa «El saco contraataca» (mg.vr = 1): cuatro veces, las mismas para todos, el saco se pone rojo y suelta un puñetazo.
// Quien tiene los dos botones pulsados se cubre y el saco se queda mareado (cada golpe vale doble); quien no, noqueado y con puntos menos.
// Los momentos van en el estado en vivo (gd, en ms desde el comienzo). Cada móvil decide con su reloj si se cubrió (d: '1' sí, '0' no)
// y lleva aparte los puntos de más o de menos (x), que se suman a los golpes.
import * as THREE from './vendor/three.module.min.js';
import { bag, cbox, turned, tube, lump, frond, palmTree, glows, motes, crowd, sea, gulls, thatch, puff, planks, paint, skin, noInk, rng, D, SUELO, LUZ } from './mg-mates.js';
import { buildAnimal, animateAnimal, toon, flat, mesh, G, fuse } from './scene.js';
import { sfx } from './sfx.js';
import { esc, wait, rand, clamp, lerp, confetti, stepFx, scoreHud, podium, rankBy, fmtV, liveSender, vibrate, practice, MGDBG } from './mgkit.js';
import { performance, setTimeout, setInterval, clearInterval, requestAnimationFrame, cancelAnimationFrame } from './reloj.js';

const TIME = 30, PRAC = 10, LANE = 2.9, YAW = 1.12, REACH = 1.22, TOP = 3.05, BAG_Y = 1.02, BAG_R = 0.4;
const GLOVE_COL = ['#e8202f', '#2f7dff'];   // izquierdo rojo y derecho azul, como los botones del móvil
// El saco contraataca: entre qué segundos pega cada vez y, en ms, lo que avisa, cuándo se mira si estás cubierto, el noqueo y el mareo
const ATQ = [[4, 6], [10, 12.5], [16.5, 19], [23, 24.8]], WARN = 1150, CHK = 90, KO = 1500, DIZ = 2700, PEN = 6;
const tramo = (gd, d, c, dur, t) => gd.some((a, i) => d[i] === c && t >= a + CHK && t < a + CHK + dur);
const mareado = (gd, d, t) => tramo(gd, d, '1', DIZ, t), noqueado = (gd, d, t) => tramo(gd, d, '0', KO, t);
const PER_S = 8;    // golpes por segundo que se admiten como mucho en cada botón
const GAP = 100;   // ms mínimos entre dos golpes del mismo botón (más rápido no se puede con un solo dedo)
const OUT = 0.055, HOLD = 0.075, BACK = 0.17, HIT_AT = 0.045;
// Recorrido del guante: 0 en guardia, 1 estirado contra el saco.
const punchCurve = (t) => (t < 0 ? 0 : t < OUT ? 1 - Math.pow(1 - t / OUT, 2) : t < HOLD ? 1 : t < BACK ? 1 - (t - HOLD) / (BACK - HOLD) : 0);

function css() {
  if (document.getElementById('sccss')) return;
  const s = document.createElement('style');
  s.id = 'sccss';
  s.textContent = (self.PAz || String)(`
.mgx .sclab{position:absolute;left:0;top:0;display:grid;justify-items:center;pointer-events:none;will-change:transform;transform-origin:50% 100%}
.mgx .sclab b{font:400 clamp(28px,5.2vw - 2px,64px)/1 "Lilita One",sans-serif;color:#fff;-webkit-text-stroke:6px #1d1b3a;paint-order:stroke fill;text-shadow:0 4px 0 #1d1b3a}
.mgx .sclab span{font:400 clamp(11px,1.7vw - 2px,18px)/1.25 "Lilita One",sans-serif;color:#fff;-webkit-text-stroke:3px #1d1b3a;paint-order:stroke fill;background:var(--c);border:3px solid #1d1b3a;border-radius:10px;padding:0 9px;margin-top:3px;white-space:nowrap}
.mgx .sclab.hot b{color:#ffd23f}
.mgx .sctot{position:absolute;left:0;top:0;display:grid;justify-items:center;padding:1px 14px 5px;border:4px solid #1d1b3a;border-radius:18px;background:var(--c);box-shadow:0 5px 0 #1d1b3a;pointer-events:none;color:#fff;font:400 clamp(24px,4.4vw - 2px,56px)/1 "Lilita One",sans-serif;-webkit-text-stroke:5px #1d1b3a;paint-order:stroke fill}.mgx .sctot b{font-weight:400}.mgx .sctot small{font-size:.42em;-webkit-text-stroke-width:3px}
.mgx .sclab.win b{color:#ffd23f;font-size:clamp(38px,7vw - 2px,86px)}
.mgx .scgold{position:absolute;left:50%;bottom:15%;transform:translateX(-50%);white-space:nowrap;background:linear-gradient(#ff7a6a,#f0202f 55%,#a50d1c);color:#fff;border:4px solid #1d1b3a;border-radius:18px;box-shadow:0 5px 0 #1d1b3a,0 0 46px 12px rgba(255,40,40,.6);padding:4px 24px 8px;font:400 clamp(22px,4.4vw - 2px,54px)/1.1 "Lilita One",sans-serif;-webkit-text-stroke:4px #1d1b3a;paint-order:stroke fill;pointer-events:none;animation:scgold .3s ease-out,sctem .12s linear infinite}
@keyframes sctem{0%{rotate:-1.2deg}50%{rotate:1.2deg}100%{rotate:-1.2deg}}
@keyframes scgold{0%{scale:.3}60%{scale:1.12}100%{scale:1}}
.mgx .scgold[hidden]{display:none}
.mgx .scglow{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .25s;box-shadow:inset 0 0 14vw 3vw rgba(255,30,40,.75)}
.mgx .scglow.on{opacity:1}
.mgx .sclab.au b{color:#ffe14a;-webkit-text-stroke-color:#7a4300}
#cmg .scw.au{border-radius:26px;box-shadow:0 0 0 1.4cqmin #ffc21f,0 0 9cqmin 3cqmin rgba(255,200,30,.7);background:rgba(255,200,30,.18)}
#cmg .scw.au .scb{background:radial-gradient(circle at 50% 30%,#fff3b0,#ffc21f 55%,#d98300);border-color:#fff7cf}
#cmg .scx2{font:400 clamp(18px,7.6cqmin - 2px,36px)/1.1 "Lilita One",sans-serif;color:#fff;background:#8a4b00;border:3px solid #ffd23f;border-radius:14px;padding:1px 14px 3px;visibility:hidden;white-space:nowrap}
#cmg .scw.au .scx2,#cmg .scw.av .scx2,#cmg .scw.cu .scx2,#cmg .scw.ko .scx2{visibility:visible}
#cmg .scw.av{border-radius:26px;background:rgba(255,30,40,.45);box-shadow:0 0 0 1.6cqmin #ff2a3a;animation:scav .22s linear infinite alternate}@keyframes scav{to{background:rgba(255,30,40,.8)}}
#cmg .scw.av .scx2{background:#c4101f;border-color:#fff}#cmg .scw.av .scb{border-color:#ffe14a}
#cmg .scw.cu{border-radius:26px;background:rgba(47,207,118,.35);box-shadow:0 0 0 1.6cqmin #2fcf76}#cmg .scw.cu .scx2{background:#0f7a41;border-color:#fff}
#cmg .scw.ko .scx2{background:#3a3560;border-color:#fff}#cmg .scw.ko .scb{filter:grayscale(.85) brightness(.6)}
#cmg .scw:not(.gv) .scx2{display:none}
#cmg .scw{display:grid;grid-template:"m m" auto "l r" 1fr / 1fr 1fr;gap:2cqh 3cqw;flex:1;min-height:0;width:100%}
#cmg .scm{grid-area:m;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.4cqh;min-width:0}
#cmg .scn{font:400 clamp(52px,24cqmin - 2px,126px)/1 "Lilita One",sans-serif;color:#ffd23f;-webkit-text-stroke:4px #1d1b3a;paint-order:stroke fill}
#cmg .scu{font:800 clamp(11px,3.4cqmin - 2px,14px) Nunito,sans-serif;opacity:.85;margin-top:-.4cqh}
#cmg .scpos{font:800 clamp(11px,3.4cqmin - 2px,13px) Nunito,sans-serif;background:rgba(255,255,255,.15);border-radius:10px;padding:2px 10px;min-height:1.5em}
#cmg .scpos:empty{visibility:hidden}
#cmg .scb{min-width:0;min-height:0;border-radius:28px;border:5px solid #fff;box-shadow:0 10px 0 #0e0c24;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1cqh;touch-action:none;transition:transform .04s,box-shadow .04s,filter .2s;color:#fff;font:400 clamp(20px,8cqmin - 2px,38px) "Lilita One",sans-serif;-webkit-text-stroke:2px #1d1b3a;paint-order:stroke fill;padding:0}
#cmg .scb.l{grid-area:l;background:radial-gradient(circle at 35% 30%,#ff9a9a,#e8202f 58%,#a5101c)}
#cmg .scb.r{grid-area:r;background:radial-gradient(circle at 65% 30%,#9cc4ff,#2f7dff 58%,#1b4fb8)}
#cmg .scb.dn{transform:translateY(8px);box-shadow:0 2px 0 #0e0c24}
#cmg .scb.off{filter:grayscale(.85) brightness(.72)}
#cmg .scb svg{width:min(38%,22cqmin,110px);height:auto;pointer-events:none}
#cmg .scb.l svg{transform:scaleX(-1)}
#cmg .scb b{pointer-events:none;font-weight:400}
@container cmg (min-aspect-ratio:1/1){
  #cmg .scw{grid-template:"l m r" 1fr / 1fr minmax(0,.86fr) 1fr}
}
`);
  document.head.appendChild(s);
}
const GLOVE = '<svg viewBox="0 0 64 64" aria-hidden="true"><g transform="rotate(-24 32 34)" stroke="#1d1b3a" stroke-linejoin="round" stroke-linecap="round"><path d="M24 47h20v10a3 3 0 0 1-3 3H27a3 3 0 0 1-3-3z" fill="#ffd23f" stroke-width="4"/><path d="M24 47c-9-4-14-13-13-23C12 13 20 6 31 6c9 0 17 4 20 11 3 8 1 17-3 23-2 3-3 5-4 7z" fill="#fff" stroke-width="4"/><path d="M48 25c6 1 9 6 8 11-1 6-7 8-13 5" fill="#fff" stroke-width="4"/><path d="M19 22c6-5 16-6 24-2M24 53h20" fill="none" stroke-width="3"/></g></svg>';

function starGeo(n = 7, r0 = 0.46) {
  const sh = new THREE.Shape();
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2, r = i % 2 ? r0 : 1;
    if (i) sh.lineTo(Math.cos(a) * r, Math.sin(a) * r); else sh.moveTo(r, 0);
  }
  sh.closePath();
  return new THREE.ShapeGeometry(sh);
}
// ---------- Escenario: gimnasio al aire libre en la playa, al caer la tarde ----------
// Una tarima de boxeo levantada sobre la arena, con sus cuerdas y su faldón; la celosía de la que cuelgan los sacos; público a
// contraluz, mar, caseta con carteles y los trastos de entrenar tirados por la arena. Devuelve lo que hay que mover.
const SY = -0.55;   // la arena queda por debajo de la tarima
function gym(S, W, BZ, n, X0) {
  const clock = { value: 0 }, hop = { value: 0.25 }, H = W / 2, LX = H + 0.85;
  const sun = LUZ.tarde;
  const B = bag(sun), F = bag({ ...sun, k: 0.95 }), L = bag();   // piezas quietas, hojas y telas, y lo que luce
  // Cielo: del añil al dorado, con el sol metido entre nubes
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(190, 76), skin(paint(1024, 410, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    for (const [k, v] of [[0, '#4a55b8'], [0.34, '#7f6cc8'], [0.55, '#e58ba0'], [0.72, '#ffb37c'], [0.86, '#ffdc94'], [1, '#fff0c0']]) g.addColorStop(k, v);
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    const X = w * 0.41, Y = h * 0.745;
    let r = c.createRadialGradient(X, Y, 6, X, Y, 210); r.addColorStop(0, 'rgba(255,248,205,.95)'); r.addColorStop(0.25, 'rgba(255,226,150,.5)'); r.addColorStop(1, 'rgba(255,200,130,0)');
    c.fillStyle = r; c.fillRect(0, 0, w, h);
    c.fillStyle = '#fff6cf'; c.beginPath(); c.arc(X, Y, 23, 0, 7); c.fill();
    for (const [x, y, s, o] of [[330, 232, 15, 0.9], [520, 214, 20, 0.95], [640, 268, 12, 0.9], [250, 290, 9, 0.8], [735, 220, 17, 0.9], [175, 205, 19, 0.9], [440, 306, 9, 0.75], [860, 250, 16, 0.9], [60, 250, 16, 0.9], [590, 150, 13, 0.6], [380, 130, 15, 0.55]]) puff(c, x, y, s, '#ffe3bd', '#d98aa6', o);
    c.fillStyle = 'rgba(255,238,200,.55)'; for (const [x, y, l] of [[470, 262, 60], [350, 276, 44], [600, 296, 70], [240, 256, 40], [790, 290, 60]]) { c.beginPath(); c.ellipse(x, y, l, 2.4, 0, 0, 7); c.fill(); }
  }), { depthWrite: false }));
  sky.position.set(0, 28, -62); sky.renderOrder = -5;
  S.add(sky, sea(clock, { y: SY - 0.12, near: -13.5, far: -60, w: 200, sunX: -17.5, sunW: 4.5 }));
  // Cabos a lo lejos, barcas y boya
  for (const [x, z, a, b, h, c] of [[-46, -57, 15, 5, 5.6, '#8a6bb4'], [-60, -55, 14, 6, 8.5, '#7a5ba8'], [36, -57, 16, 5, 6.4, '#9a72b4'], [52, -55, 16, 6, 10, '#7f5ea9'], [25, -58, 9, 3, 2.8, '#b487b8']]) B.add(lump(x | 0, 1, 0.3), c, [x, SY, z], [a, h, b], null, { low: '#d79aa8', lk: 0.75 });
  for (const [x, z, s, c] of [[-27, -47, 1.5, '#fff3df'], [15, -50, 1.9, '#ff8fa8'], [6, -40, 1.1, '#fff3df']]) {
    B.add(cbox(2.4, 0.5, 0.8, 0.2), '#8a4a55', [x, SY + 0.15, z], s);
    const v = new THREE.BufferGeometry(); v.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.5, 0, 1.3, 0.5, 0, 0, 3.2, 0, -0.12, 0.6, 0, -0.12, 2.7, 0, -0.95, 0.6, 0], 3)); v.computeVertexNormals();
    B.add(v, c, [x, SY + 0.15, z], s, null, { glow: 0.95 });
  }
  // Arena: ondas del viento, pisadas y sombras largas. Dos lienzos: el de cerca, con más detalle
  const sand = (c, w, h, k, near) => {
    const R = rng(near ? 5 : 9), g = c.createLinearGradient(0, 0, 0, h);
    if (near) { g.addColorStop(0, '#e2ad7c'); g.addColorStop(0.3, '#f3c88e'); g.addColorStop(1, '#eab57f'); } else { g.addColorStop(0, '#c9906e'); g.addColorStop(0.09, '#e6b684'); g.addColorStop(0.5, '#ffdc9f'); g.addColorStop(1, '#e2ad7c'); }
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 150; i++) { const x = R() * w, y = R() * h, l = (0.8 + R() * 2.4) * k; c.strokeStyle = R() < 0.5 ? 'rgba(168,98,72,.2)' : 'rgba(255,240,198,.42)'; c.lineWidth = (0.03 + R() * 0.05) * k; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l / 2, y - (0.1 + R() * 0.18) * k, x + l, y + (R() - 0.5) * 0.1 * k); c.stroke(); }
    for (let i = 0; i < 900; i++) { c.fillStyle = R() < 0.5 ? 'rgba(140,76,62,.22)' : 'rgba(255,248,220,.42)'; const s = 1 + R() * 2; c.fillRect(R() * w, R() * h, s, s); }
    if (near) for (let i = 0; i < 26; i++) { const x = w * (0.06 + i * 0.036), y = h * (0.62 + 0.16 * Math.sin(i * 0.5)) + (i % 2 ? 0.12 : -0.12) * k; c.fillStyle = 'rgba(160,92,70,.42)'; c.beginPath(); c.ellipse(x, y, 0.13 * k, 0.085 * k, 0.2, 0, 7); c.fill(); c.fillStyle = 'rgba(255,240,200,.4)'; c.beginPath(); c.ellipse(x + 0.02 * k, y + 0.085 * k, 0.12 * k, 0.03 * k, 0.2, 0, 7); c.fill(); }
  };
  const s1 = new THREE.Mesh(SUELO(76, 17), skin(paint(1024, 256, (c, w, h) => sand(c, w, h, w / 76)))), s2 = new THREE.Mesh(SUELO(34, 11), skin(paint(1024, 330, (c, w, h) => sand(c, w, h, w / 34, 1))));
  s1.position.set(0, SY, -6.2); s2.position.set(0, SY + 0.005, 7.7);
  const s3 = new THREE.Mesh(SUELO(120, 60), noInk(new THREE.MeshBasicMaterial({ color: '#e6b280' }))); s3.position.set(0, SY - 0.02, 16.5);
  S.add(s3, s1, s2);
  // Tarima de boxeo: lona de tablones con una colchoneta por puesto, y faldón con dibujos
  const DW = W + 2.9, DZ0 = -2.45, DZ1 = 2.55, k = Math.min(78, 1024 / DW);
  const top = new THREE.Mesh(SUELO(DW, DZ1 - DZ0), skin(paint(Math.round(DW * k), Math.round((DZ1 - DZ0) * k), (c, w, h) => {
    planks(c, w, h, 11, ['#b9743f', '#c98449', '#b06c3c', '#d18f52', '#bd7a45'], 4, 0);
    const X = (x) => (x + DW / 2) * k, Z = (z) => (z - DZ0) * k;
    for (let i = 0; i < n; i++) {
      const x = X(X0(i) + 0.02), z = Z(0.2), a = 1.28 * k, b = 1.06 * k;
      c.fillStyle = 'rgba(60,20,30,.35)'; c.beginPath(); c.roundRect(x - a, z - b + 5, a * 2, b * 2, 22); c.fill();
      c.fillStyle = '#4d3b78'; c.beginPath(); c.roundRect(x - a, z - b, a * 2, b * 2, 20); c.fill();
      c.strokeStyle = '#7d66b4'; c.lineWidth = 5; c.beginPath(); c.roundRect(x - a + 8, z - b + 8, a * 2 - 16, b * 2 - 16, 14); c.stroke();
      c.save(); c.beginPath(); c.roundRect(x - a, z - b, a * 2, b * 2, 20); c.clip(); c.strokeStyle = 'rgba(255,255,255,.05)'; c.lineWidth = 3; for (let j = -8; j < 16; j++) { c.beginPath(); c.moveTo(x - a + j * 16, z - b); c.lineTo(x - a + j * 16 + 90, z + b); c.stroke(); } c.restore();
      // Sombras del animal y del saco
      for (const [sx, sz, rx, rz, o] of [[-0.62, -0.28, 0.62, 0.36, 0.5], [0.48, 0.24, 0.5, 0.3, 0.45]]) { const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(18,8,40,${o})`); g.addColorStop(0.6, `rgba(18,8,40,${o * 0.6})`); g.addColorStop(1, 'rgba(18,8,40,0)'); c.save(); c.translate(x + sx * k, Z(0) + (sz + 0.12) * k); c.scale(rx * k * 1.35, rz * k * 1.5); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore(); }
    }
    // Luz del atardecer que entra por la izquierda y borde gastado
    c.globalCompositeOperation = 'overlay'; let g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, 'rgba(255,214,140,.6)'); g.addColorStop(0.5, 'rgba(255,190,140,.12)'); g.addColorStop(1, 'rgba(80,30,110,.4)'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over';
    g = c.createLinearGradient(0, h * 0.93, 0, h); g.addColorStop(0, 'rgba(255,235,190,0)'); g.addColorStop(1, 'rgba(255,235,190,.5)'); c.fillStyle = g; c.fillRect(0, h * 0.93, w, h * 0.07);
  })));
  top.position.set(0, 0.12, (DZ0 + DZ1) / 2);
  const skirt = new THREE.Mesh(new THREE.PlaneGeometry(DW - 0.12, 0.5), skin(paint(1024, 64, (c, w, h) => {
    c.fillStyle = '#d92f6b'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#c22560'; for (let x = 0; x < w; x += 64) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 32, 0); c.lineTo(x + 16, h); c.lineTo(x - 16, h); c.fill(); }
    c.fillStyle = '#ffd23f'; c.fillRect(0, 0, w, 6); c.fillRect(0, h - 8, w, 4);
    c.font = '34px "Lilita One", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let i = 0; i < 4; i++) { c.fillStyle = '#8c1745'; c.fillText(i % 2 ? '¡DALE FUERTE!' : 'GIMNASIO LOS COCOS', w * (i + 0.5) / 4 + 2, h / 2 + 5, w / 4 - 26); c.fillStyle = '#fff3d6'; c.fillText(i % 2 ? '¡DALE FUERTE!' : 'GIMNASIO LOS COCOS', w * (i + 0.5) / 4, h / 2 + 2, w / 4 - 26); }
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(40,5,40,.45)'); g.addColorStop(0.35, 'rgba(40,5,40,0)'); g.addColorStop(1, 'rgba(60,10,40,.3)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  })));
  skirt.position.set(0, -0.24, DZ1 - 0.03);
  S.add(top, skirt);
  B.add(cbox(DW + 0.1, 0.15, 0.14, 0.04), '#e0a463', [0, 0.05, DZ1 - 0.02]).add(cbox(DW, 0.12, 0.1, 0.03), '#a5673a', [0, 0.05, DZ0]);
  for (const s of [-1, 1]) B.add(cbox(0.14, 0.15, DZ1 - DZ0, 0.04), '#c98a4d', [s * (DW / 2), 0.05, 0.05]).add(D.box, '#a02458', [s * (DW / 2 - 0.05), -0.25, 0], [0.06, 0.55, DZ1 - DZ0 - 0.1]);
  B.add(D.box, '#7a4560', [0, -0.3, DZ0 + 0.1], [DW, 0.6, 0.1]);
  // Escalerilla y cubo de agua
  for (let i = 0; i < 2; i++) B.add(cbox(1.3, 0.12, 0.42, 0.03), '#cf8f52', [-DW / 2 + 1.25, -0.17 - i * 0.2, DZ1 + 0.24 + i * 0.32]).add(cbox(0.1, 0.3, 0.4, 0.02), '#8f5732', [-DW / 2 + 0.72, -0.35, DZ1 + 0.3 + i * 0.25]).add(cbox(0.1, 0.3, 0.4, 0.02), '#8f5732', [-DW / 2 + 1.78, -0.35, DZ1 + 0.3 + i * 0.25]);
  // Postes acolchados, tensores y cuerdas que cuelgan un poco
  const RZ = DZ0 + 0.28;
  for (const s of [-1, 1]) {
    const x = s * (H + 1.12);
    B.add(turned([[0, 0], [0.15, 0], [0.15, 0.1], [0.09, 0.16], [0.09, 1.7], [0.13, 1.74], [0.13, 1.86], [0, 1.96]], 12), '#5a4a86', [x, 0.12, RZ]).add(cbox(0.36, 1.15, 0.3, 0.1), s < 0 ? '#ff3d7f' : '#3f8cff', [x - s * 0.1, 0.98, RZ + 0.08], 1, [0, s * -0.5, 0], { low: s < 0 ? '#b81f58' : '#2458b8' });
    B.add(D.ball, '#ffd23f', [x, 2.12, RZ], 0.11);
  }
  ['#fff6e6', '#ff4f86', '#fff6e6'].forEach((c, i) => {
    const y = 0.6 + i * 0.43, X = H + 1.05, sag = 0.07;
    B.add(tube([-1, -0.5, 0, 0.5, 1].map((t) => [t * X, y - sag * (1 - t * t), RZ]), 0.042, 28, 6), c, [0, 0, 0], 1, null);
    for (const s of [-1, 1]) B.add(tube([[s * X, y, RZ], [s * (X + 0.02), y - 0.02, 0.2], [s * (X + 0.04), y, 2.2]], 0.036, 8, 5), c);
  });
  for (const t of [-0.55, 0, 0.55]) B.add(D.box, '#e9dcc6', [t * W, 0.97, RZ], [0.05, 0.92, 0.03]);
  for (const s of [-1, 1]) B.add(turned([[0, 0], [0.12, 0], [0.08, 0.12], [0.08, 1.62], [0.11, 1.66], [0, 1.78]], 10), '#5a4a86', [s * (H + 1.1), 0.12, 2.24]);
  // Celosía de metal de la que cuelgan los sacos, con tornillos, bandas de aviso y banderines
  const beam = (x0, y0, z0, x1, y1, z1, r, c) => { const a = new THREE.Vector3(x0, y0, z0), b = new THREE.Vector3(x1, y1, z1), d = b.clone().sub(a), g = new THREE.CylinderGeometry(r, r, d.length(), 6); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); B.add(g, c, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]); };
  const TY = TOP + 0.03, m = Math.round((W + 2) / 0.62);
  for (const [dy, dz] of [[0, -0.16], [0, 0.16], [0.34, 0]]) beam(-LX - 0.25, TY + dy, BZ + dz, LX + 0.25, TY + dy, BZ + dz, 0.05, dy ? '#9a92cc' : '#7d76b4');
  for (let i = 0; i < m; i++) { const a = -LX + (2 * LX * i) / m, b = -LX + (2 * LX * (i + 1)) / m, c = (a + b) / 2; for (const dz of [-0.16, 0.16]) { beam(a, TY, BZ + dz, c, TY + 0.34, BZ, 0.022, '#6a629e'); beam(c, TY + 0.34, BZ, b, TY, BZ + dz, 0.022, '#6a629e'); } }
  for (const s of [-1, 1]) {
    for (const [dx, dz] of [[-0.13, -0.13], [0.13, -0.13], [0.13, 0.13], [-0.13, 0.13]]) beam(s * LX + dx, 0.1, BZ + dz, s * LX + dx, TY + 0.05, BZ + dz, 0.04, '#7d76b4');
    for (let i = 0; i < 7; i++) { const y = 0.3 + i * 0.4; beam(s * LX - 0.13, y, BZ + 0.13, s * LX + 0.13, y + 0.4, BZ + 0.13, 0.02, '#6a629e'); beam(s * LX + 0.13 * s * -1, y, BZ - 0.13, s * LX - 0.13 * s * -1, y, BZ + 0.13, 0.02, '#6a629e'); }
    B.add(cbox(0.56, 0.14, 0.56, 0.04), '#4d4680', [s * LX, 0.17, BZ]).add(cbox(0.44, 0.44, 0.46, 0.05), '#ffb02e', [s * LX, TY + 0.14, BZ]).add(D.ball, '#4d4680', [s * LX, TY + 0.14, BZ + 0.23], [0.09, 0.09, 0.05]);
    for (let i = 0; i < 4; i++) B.add(cbox(0.33, 0.13, 0.33, 0.02), i % 2 ? '#2b2550' : '#ffc93a', [s * LX, 0.36 + i * 0.13, BZ]);
  }
  // Bombillas a lo largo de la celosía
  const nb = Math.round(W * 1.1), halo = [];
  for (let i = 0; i <= nb; i++) { const x = -LX + 0.3 + (2 * LX - 0.6) * i / nb; L.add(D.dot, i % 2 ? '#fff0b0' : '#ffd27a', [x, TY + 0.45, BZ + 0.02], 0.075, null, { glow: true }); halo.push([x, TY + 0.45, BZ + 0.06, 0.62, 0.62, '#ffb347', 0.42]); }
  // Gradas de madera con público a contraluz detrás de la tarima
  const seats = [], R = rng(21);
  for (let r = 0; r < 2; r++) {
    B.add(cbox(W + 9 - r, 0.1, 0.7, 0.03), r ? '#9c5a4c' : '#a9654f', [0, SY + 0.2 + r * 0.26, -4.6 - r * 0.85]).add(D.box, '#6a3a4c', [0, SY + 0.05 + r * 0.13, -4.32 - r * 0.85], [W + 8.8 - r, 0.24 + r * 0.24, 0.06]);
    for (let x = -H - 3.9; x < H + 4; x += 0.92) if (R() < 0.8) seats.push([x + (R() - 0.5) * 0.22 + r * 0.4, SY + 0.25 + r * 0.26, -4.6 - r * 0.85, (R() - 0.5) * 0.5, 0.86 + R() * 0.2, ['#c9788c', '#a77fc0', '#d99a7e', '#8a93cc', '#c98fb4', '#b0a08c'][Math.floor(R() * 6)]]);
  }
  for (const im of crowd(clock, hop, seats, { key: [-0.5, 0.75, -0.5], keyCol: '#ffd9a0', k: 0.6, sky: '#a583c4', gnd: '#6d3f62' })) S.add(im);
  // Caseta del gimnasio a la derecha: tablas, tejadillo de paja, carteles y pera de velocidad
  const hx = H + 5.1, hz = -5.4, cab = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.9), skin(paint(512, 338, (c, w, h) => {
    planks(c, w, h, 13, ['#4fb0a8', '#46a39f', '#58bbb0', '#3f9794'], 8, 1);
    const card = (x, y, a, bw, bh, col, f) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = 'rgba(20,20,60,.35)'; c.fillRect(-bw / 2 + 5, -bh / 2 + 6, bw, bh); c.fillStyle = col; c.fillRect(-bw / 2, -bh / 2, bw, bh); f(); c.restore(); };
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const glove = (s, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(0, -s * 0.1, s * 0.5, s * 0.52, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(s * 0.42, s * 0.05, s * 0.2, s * 0.3, -0.4, 0, 7); c.fill(); c.fillRect(-s * 0.32, s * 0.36, s * 0.64, s * 0.3); c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(-s * 0.36, s * 0.42, s * 0.72, s * 0.13); };
    card(96, 130, -0.05, 128, 176, '#ffdf9a', () => { c.fillStyle = '#ff7a4a'; c.beginPath(); c.arc(0, -8, 54, 0, 7); c.fill(); glove(72, '#d8234f'); c.font = '30px "Lilita One", sans-serif'; c.fillStyle = '#3a1f5a'; c.fillText('GRAN VELADA', 0, 70, 116); });
    card(250, 112, 0.04, 112, 140, '#3a2a78', () => { c.font = '58px "Lilita One", sans-serif'; c.fillStyle = '#ffd23f'; c.fillText('K.O.', 0, -18, 100); c.font = '20px "Lilita One", sans-serif'; c.fillStyle = '#ff8fb8'; c.fillText('O TE CAES TÚ', 0, 34, 100); });
    c.fillStyle = '#2f6f78'; c.fillRect(352, 84, 128, 254); c.fillStyle = '#ffcf7a'; c.fillRect(362, 94, 108, 90); c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.moveTo(372, 180); c.lineTo(420, 94); c.lineTo(444, 94); c.lineTo(396, 180); c.fill(); c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(462, 232, 7, 0, 7); c.fill();
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(40,10,70,.55)'); g.addColorStop(0.24, 'rgba(40,10,70,.05)'); g.addColorStop(1, 'rgba(255,190,120,.12)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  })));
  cab.position.set(hx, SY + 1.5, hz); cab.rotation.y = -0.34; S.add(cab);
  const ca = Math.cos(-0.34), sa = Math.sin(-0.34), at = (x, y, z) => [hx + x * ca + z * sa, y, hz - x * sa + z * ca];
  for (const s of [-1, 1]) B.add(cbox(0.24, 3.1, 0.24, 0.05), '#e7c48f', at(s * 2.2, SY + 1.5, 0.06), 1, [0, -0.34, 0]);
  B.add(cbox(5.2, 0.2, 0.24, 0.05), '#e7c48f', at(0, SY + 3.02, 0.1), 1, [0, -0.34, 0]).add(D.box, '#3f8f8c', at(-2.24, SY + 1.5, -1.4), [0.1, 3, 2.8], [0, -0.34, 0]);
  thatch(F, at, 5.4, SY + 3.16, 0.72, -0.34);
  B.add(D.pole, '#7d76b4', at(1.5, SY + 2.6, 0.6), [0.05, 1.2, 0.05], [1.57, -0.34, 0]).add(turned([[0, 0], [0.13, 0.08], [0.17, 0.24], [0.1, 0.42], [0, 0.48]], 12), '#e2305c', at(1.5, SY + 2.0, 1.1));
  // Estante de mancuernas junto a la caseta y pila de ruedas a la izquierda
  const bell = (x, y, z, s, c, ry = 0) => { const q = Math.cos(ry), t = Math.sin(ry); B.add(D.cyl, '#cfd3e6', [x, y, z], [0.055 * s, 0.7 * s, 0.055 * s], [0, ry, Math.PI / 2]); for (const e of [-1, 1]) for (const [d, r] of [[0.24, 0.17], [0.34, 0.21]]) B.add(D.cyl, c, [x + q * e * d * s, y, z - t * e * d * s], [r * s, 0.095 * s, r * s], [0, ry, Math.PI / 2]); };
  const kettle = (x, z, s, c) => B.add(D.ball, c, [x, SY + 0.24 * s, z], [0.27 * s, 0.25 * s, 0.27 * s]).add(D.ring, c, [x, SY + 0.52 * s, z], [0.15 * s, 0.17 * s, 0.2 * s]);
  B.add(cbox(2.3, 0.09, 0.4, 0.03), '#8f5732', [H + 3.0, SY + 0.32, -3.1]).add(cbox(2.3, 0.09, 0.4, 0.03), '#a5673a', [H + 3.0, SY + 0.86, -3.3]);
  for (const s of [-1, 1]) B.add(cbox(0.1, 1.05, 0.5, 0.03), '#6e4030', [H + 3.0 + s * 1.12, SY + 0.52, -3.2]);
  [['#ff4f86', 2.4, 0.5, -3.1], ['#3f8cff', 3.05, 0.5, -3.1], ['#ffb02e', 3.65, 0.5, -3.1], ['#2fbf8a', 2.5, 1.04, -3.3], ['#a56bff', 3.3, 1.04, -3.3]].forEach(([c, x, y, z]) => bell(H + x, SY + y, z, 0.78, c, 0.15));
  for (const [x, z, y, c] of [[-H - 3.1, -3.3, 0.16, '#453a63'], [-H - 3.0, -3.25, 0.44, '#54476f'], [-H - 3.15, -3.35, 0.72, '#453a63'], [-H - 4.1, -2.9, 0.16, '#54476f']]) B.add(new THREE.TorusGeometry(0.42, 0.17, 8, 18), c, [x, SY + y, z], 1, [Math.PI / 2, 0, 0]);
  // Palmeras y matas
  palmTree(B, F, -H - 4.3, -5.4, 5.1, 1.15, 0.25, 1.15, SY); palmTree(B, F, -H - 6.6, -7.6, 6.1, 0.9, -0.3, 1.2, SY); palmTree(B, F, H + 8.2, -8.4, 6.2, 1.1, 2.7, 1.25, SY); palmTree(B, F, H + 3.3, -9.6, 5.4, 0.9, 0.6, 1.05, SY);
  const tuft = (x, z, s, c = '#7fae4f') => { for (let i = 0; i < 7; i++) { const a = i * 0.9 + x; F.add(D.cone, i % 2 ? c : '#5e9448', [x + Math.cos(a) * 0.13 * s, SY + 0.2 * s, z + Math.sin(a) * 0.1 * s], [0.035 * s, 0.62 * s * (0.7 + (i % 3) * 0.2), 0.035 * s], [Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45], { sw: (v) => Math.max(0, v.y + 0.3) * 0.7 }); } };
  for (const [x, z, s] of [[-H - 2.4, -4.0, 1.2], [-H - 5.2, -4.2, 1.4], [H + 2.0, -3.9, 1.1], [H + 4.7, -2.9, 1.2], [-H - 2.2, 1.4, 1], [H + 2.3, 0.8, 1.1], [-H - 3.6, 3.2, 1.3], [H + 3.8, 3.4, 1.3]]) tuft(x, z, s);
  // En la arena, delante: mancuerna, pesa rusa, guantes, comba y botella (todo por debajo de la tarima)
  const fz = 3.05;
  bell(-H * 0.42, SY + 0.17, fz + 0.45, 0.95, '#3f8cff', 0.45); kettle(H * 0.56, fz + 0.3, 1.05, '#2fbf8a'); kettle(H * 0.56 + 0.66, fz + 0.62, 0.8, '#ffb02e');
  for (const [x, z, a] of [[-0.42, fz + 0.62, 0.5], [0.2, fz + 0.75, -0.7]]) B.add(D.ball, '#e8203f', [x, SY + 0.2, z], [0.26, 0.2, 0.3], [0, a, 0], { low: '#96102e' }).add(D.ball, '#e8203f', [x + 0.2, SY + 0.17, z + 0.08], [0.1, 0.1, 0.18], [0, a + 0.4, 0]).add(D.cyl, '#fff3dc', [x - Math.sin(a) * 0.3, SY + 0.16, z - Math.cos(a) * 0.3], [0.17, 0.2, 0.15], [Math.PI / 2 - 0.1, a, 0]);
  B.add(tube([[-H * 0.78, SY + 0.04, fz + 0.2], [-H * 0.7, SY + 0.04, fz + 0.9], [-H * 0.88, SY + 0.04, fz + 1.3], [-H * 0.98, SY + 0.05, fz + 0.6], [-H * 0.86, SY + 0.05, fz + 0.1]], 0.03, 26, 5), '#fff3dc').add(D.cyl, '#ff4f86', [-H * 0.78, SY + 0.07, fz + 0.1], [0.055, 0.34, 0.055], [1.5, 0, 0.4]);
  B.add(D.cyl, '#6fd0f0', [H * 0.9, SY + 0.27, fz + 0.1], [0.12, 0.46, 0.12]).add(D.cyl, '#ffffff', [H * 0.9, SY + 0.54, fz + 0.1], [0.07, 0.1, 0.07]).add(cbox(0.7, 0.05, 0.42, 0.02), '#fff3dc', [H * 0.98 + 0.4, SY + 0.04, fz + 0.5], 1, [0, 0.5, 0]).add(cbox(0.08, 0.055, 0.42, 0.02), '#ff4f86', [H * 0.98 + 0.22, SY + 0.045, fz + 0.6], 1, [0, 0.5, 0]);
  for (let i = 0; i < 16; i++) B.add(lump(i + 3, 0, 0.3), ['#d99a78', '#f5dcb8', '#b98a9a'][i % 3], [(R() - 0.5) * (W + 9), SY + 0.03, 3.4 + R() * 3.2], [0.07 + R() * 0.08, 0.05 + R() * 0.05, 0.07 + R() * 0.07]);
  // Banderines por detrás, de la caseta a las palmeras
  const pc = ['#ff4f86', '#ffd23f', '#3fc6c0', '#7f9bff', '#ff9a4a'], A0 = [-H - 3.4, 4.95, -4.4], A1 = [H + 3.1, 4.75, -4.7], np = Math.round((W + 8) * 1.15), pat = (t) => [A0[0] + (A1[0] - A0[0]) * t, A0[1] + (A1[1] - A0[1]) * t - Math.sin(Math.PI * t) * 0.6 + 0.1 * Math.sin(t * 40), A0[2] + (A1[2] - A0[2]) * t];
  B.add(tube(Array.from({ length: 11 }, (_, i) => pat(i / 10)), 0.022, 40, 4), '#5a3f6a');
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-0.19, 0, 0, 0, -0.46, 0, 0.19, 0, 0], 3)); tri.computeVertexNormals();
  for (let i = 1; i < np; i++) F.add(tri, pc[i % 5], pat(i / np), 1, null, { low: '#c98a9a', lk: 0.3, sw: (v) => -v.y * 0.7 });
  // Primer término: hojas de palma que asoman por las esquinas (se colocan según lo ancha que sea la pantalla)
  const near = [-1, 1].map((s) => {
    const N0 = bag({ k: 0.35, sky: '#4a6f8a', gnd: '#23385a', keyCol: '#ffcf8a', key: [0, 0.6, -0.8] }), g = frond(2.1, 0.5, 0.9, 11);
    for (const [a, b, z] of [[-0.35, 0.1, 0], [0.1, -0.35, 0.1], [0.6, 0.35, -0.1]]) N0.add(g, '#2c8a63', [0, 0, z], 1, [a, s > 0 ? Math.PI + b : b, -0.25 * s], { low: '#1a5560', sw: (v) => Math.max(0, v.x) * 0.5 });
    const m2 = N0.mesh({ two: true, sway: clock, amp: 0.09 }); m2.matrixAutoUpdate = true; S.add(m2); return { m: m2, s };
  });
  S.add(B.mesh({ ink: 0.003 }), F.mesh({ two: true, sway: clock, amp: 0.13 }), L.mesh(), glows(halo));
  S.add(motes(clock, { n: 46, box: [-H - 3, H + 3, 0.1, 4.2, -4, 4], vel: [0.25, 0.09, 0], size: [0.018, 0.05], cols: ['#ffe2a0', '#ffd27a', '#fff3cf'], sway: 0.25, alpha: 0.7 }));
  const birds = gulls([[13, 8.2, -30, 0.1, 0.95], [17, 9.9, -34, 0.13, 0.95], [21, 11.6, -38, 0.16, 0.95]], '#fff4e2'); S.add(birds);
  return {
    near, hop,
    step(t) {
      clock.value = t;
      birds.step(t);
    },
  };
}

export async function play(stage, info) {
  css();
  const { team, teams } = info;
  const S = stage.scene;
  // Por parejas: el equipo azul a la izquierda y el rosa a la derecha, con un hueco en medio
  const teamed = teams.some((t) => t.ids.length > 1), pl = teamed ? [...info.pl].sort((a, b) => team.get(a.id) - team.get(b.id)) : info.pl;
  const n = pl.length, HU = teamed ? 1.2 : 0, W = n * LANE + HU, X0 = (i) => (i - (n - 1) / 2) * LANE + (teamed ? (team.get(pl[i].id) ? 0.5 : -0.5) * HU : 0);
  const fx = Math.sin(YAW), fz = Math.cos(YAW);
  const AZ = -0.1, BZ = AZ + REACH * fz;
  S.background = new THREE.Color('#7f6cc8');
  for (const l of S.children) if (l.isDirectionalLight) l.color.set('#ffe6bd'); else if (l.isHemisphereLight) { l.color.set('#fff2e6'); l.groundColor.set('#a98aa8'); }
  const set = gym(S, W, BZ, n, X0);

  const star = starGeo();
  const starM = [flat('#ffd23f'), flat('#ffffff')];
  const rig = pl.map((p, i) => {
    const x0 = X0(i), bagCol = (teamed ? teams[team.get(p.id)].col : p.co) || '#ff3d7f';
    const ax = x0 - 0.62, bx = ax + REACH * fx;
    const a = buildAnimal(p);
    a.scale.setScalar(0.9);
    a.position.set(ax, 0.12, AZ);
    a.rotation.y = YAW;
    S.add(a);
    // Por equipos: una colchoneta del color del equipo debajo de cada uno
    if (teamed) S.add(mesh(G.cyl, toon(teams[team.get(p.id)].col), [x0 - 0.05, 0.13, AZ + 0.22], [1.28, 0.03, 0.92]));
    // Guantes sobre las manos. Índice 0: guante izquierdo (botón izquierdo); 1: derecho.
    const u = a.userData;
    const arms = [{ arm: u.arms[1], s: 1 }, { arm: u.arms[0], s: -1 }].map((o, k) => {
      const parts = [
        mesh(G.cyl, toon('#ffffff'), [0, -0.3, 0], [0.135, 0.09, 0.135]),
        mesh(G.sphere, toon(GLOVE_COL[k]), [0, -0.46, 0.01], [0.2, 0.215, 0.2]),
        mesh(G.sphere, toon(GLOVE_COL[k]), [-o.s * 0.13, -0.42, 0.1], [0.085, 0.11, 0.085]),
      ];
      parts.forEach((m) => { m.userData.sy = m.scale.y; o.arm.add(m); });
      return { ...o, parts };
    });
    // Saco: cuelga de la viga y se balancea alrededor de ese punto
    const sw = new THREE.Group();
    sw.position.set(bx, TOP, BZ);
    sw.rotation.y = YAW;
    const tilt = new THREE.Group();
    sw.add(tilt);
    const body = new THREE.Group();
    body.position.y = -(TOP - BAG_Y);
    tilt.add(body);
    const col = toon(bagCol);
    // Cuero acolchado con el canto redondeado; bandas, costuras, correas, argolla y cadena van en una sola pieza
    body.add(new THREE.Mesh(turned([[0, -0.78], [0.2, -0.77], [0.33, -0.7], [BAG_R, -0.55], [BAG_R + 0.005, -0.2], [BAG_R - 0.012, -0.17], [BAG_R + 0.005, -0.14], [BAG_R + 0.005, 0.5], [BAG_R - 0.03, 0.62], [0.3, 0.7], [0, 0.73]], 26), col));
    const trim = new THREE.Group();
    trim.add(mesh(G.cyl, toon('#ffffff'), [0, 0.3, 0], [BAG_R + 0.014, 0.15, BAG_R + 0.014]), mesh(G.cyl, toon('#2b2550'), [0, 0.59, 0], [BAG_R - 0.005, 0.1, BAG_R - 0.005]), mesh(G.cyl, toon('#2b2550'), [0, -0.6, 0], [BAG_R - 0.01, 0.07, BAG_R - 0.01]), mesh(G.torus, toon('#cfd3e6'), [0, 0.98, 0], [0.075, 0.09, 0.09]));
    for (let j = 0; j < 4; j++) { const a = j * Math.PI / 2 + 0.5; trim.add(mesh(G.box, toon('#2b2550'), [Math.cos(a) * 0.19, 0.78, Math.sin(a) * 0.19], [0.055, 0.42, 0.03], [Math.sin(a) * -0.85, 0, Math.cos(a) * 0.85]), mesh(G.sphere, toon('#ffd23f'), [Math.cos(a) * (BAG_R + 0.005), 0.59, Math.sin(a) * (BAG_R + 0.005)], 0.035)); }
    for (let j = 0; j < 8; j++) trim.add(mesh(G.torus, toon('#b9bede'), [0, 1.09 + j * 0.115, 0], [0.045, 0.075, 0.06], [0, j % 2 ? Math.PI / 2 : 0, 0]));
    body.add(fuse(trim));
    // Abolladuras: van apareciendo en el lado donde pega el animal cuanto más golpes lleva
    const base0 = new THREE.Color(bagCol), dark = toon('#' + new THREE.Color(bagCol).multiplyScalar(0.62).getHexString(), { outline: false });
    const dents = new THREE.InstancedMesh(D.ball, dark, 14), dq = new THREE.Quaternion();
    for (let k = 0; k < 14; k++) {
      const th = ((k * 0.618) % 1) * 1.75 - 1.4, h = (((k * 0.377 + 0.2) % 1) - 0.5) * 0.9;   // del lado del golpe hacia la cámara
      dents.setMatrixAt(k, new THREE.Matrix4().compose(new THREE.Vector3(Math.sin(th) * (BAG_R - 0.005), h, -Math.cos(th) * (BAG_R - 0.005)), dq.setFromEuler(new THREE.Euler(0, Math.PI - th, 0)), new THREE.Vector3(0.11 + (k % 3) * 0.025, 0.12 + (k % 2) * 0.035, 0.03)));
    }
    dents.count = 0; dents.visible = false; dents.frustumCulled = false;
    body.add(dents);
    // Sorpresa: el saco tiene cara (enfadada o mareada) y un guante con muelle que sale disparado
    let cara = null, pun = null, estr = null;
    if (info.mg.vr === 1) {
      const th = -0.95, mk = (dz) => {
        const F = new THREE.Group(), K = toon('#1d1b3a'), Wh = toon('#ffffff');
        for (const e of [-1, 1]) {
          F.add(mesh(G.sphere, Wh, [e * 0.15, 0.02, -0.03], [0.115, 0.135, 0.06]));
          if (dz) for (const q of [-1, 1]) F.add(mesh(G.box, K, [e * 0.15, 0.02, 0.03], [0.15, 0.035, 0.03], [0, 0, q * 0.78]));
          else F.add(mesh(G.sphere, K, [e * 0.125, 0, 0.012], [0.05, 0.065, 0.03]), mesh(G.box, K, [e * 0.16, 0.15, 0.02], [0.23, 0.06, 0.06], [0, 0, e * 0.42]));
        }
        F.add(mesh(G.sphere, K, [0, -0.24, -0.02], dz ? [0.07, 0.08, 0.04] : [0.17, 0.075, 0.05]));
        if (!dz) for (const e of [-0.09, -0.03, 0.03, 0.09]) F.add(mesh(G.box, Wh, [e, -0.215, 0.02], [0.045, 0.045, 0.03]));
        const g = new THREE.Group(); g.add(fuse(F)); g.position.set(Math.sin(th) * BAG_R, 0.02, -Math.cos(th) * BAG_R); g.rotation.y = Math.PI - th; body.add(g); return g;
      };
      cara = [mk(false), mk(true)]; cara[1].visible = false;
      pun = new THREE.Group(); const m = new THREE.Group();
      for (let j = 0; j < 7; j++) m.add(mesh(G.torus, toon(j % 2 ? '#ffffff' : '#aab2d8'), [0, 0, -0.14 - j * 0.115], [0.1, 0.1, 0.14]));
      pun.add(fuse(m)); const gl = new THREE.Group(); gl.add(mesh(G.cyl, toon('#ffffff'), [0, 0, 0.1], [0.17, 0.12, 0.17], [Math.PI / 2, 0, 0]), mesh(G.sphere, toon('#ff2a3a'), [0, 0, -0.14], [0.27, 0.27, 0.29]), mesh(G.sphere, toon('#ff2a3a'), [-0.2, 0.06, -0.1], [0.1, 0.11, 0.15]));
      pun.userData = { m: pun.children[0], gl: fuse(gl) }; pun.add(pun.userData.gl); pun.position.set(0, 0.02, -0.2); pun.visible = false; body.add(pun);
      estr = new THREE.Group(); for (let j = 0; j < 4; j++) { const q = new THREE.Mesh(star, starM[0]), an = (j / 4) * Math.PI * 2; q.position.set(Math.cos(an) * 0.42, 0, Math.sin(an) * 0.42); q.scale.setScalar(0.13); estr.add(q); } estr.visible = false; S.add(estr);
    }
    S.add(sw);
    // Destello del golpe
    const flash = new THREE.Group();
    flash.add(new THREE.Mesh(star, starM[0]));
    const inner = new THREE.Mesh(star, starM[1]);
    inner.scale.setScalar(0.55); inner.position.z = 0.02;
    flash.add(inner);
    flash.visible = false;
    S.add(flash);
    // Contador y nombre encima del saco
    const lab = document.createElement('div');
    lab.className = 'sclab';
    lab.style.setProperty('--c', p.co || '#ff3d7f');
    lab.innerHTML = `<b>0</b><span>${esc(p.nm)}</span>`;
    stage.el.insertBefore(lab, stage.hud);   // por debajo de los textos grandes
    return {
      p, a, arms, tilt, body, dents, flash, bagM: col, bagC: base0, denM: dark, denC: dark.color.clone(), au: 0, x: 0, d: '', done: 0, cub: null, ko: 0, gua: 0, cara, pun, estr, lab, num: lab.firstChild, shown: -1, ax, bx, get puppet() { return !p.bot; },
      n: [0, 0], q: [], qt: 0, pt: [-1, -1], hitDone: [true, true], fin: false,
      ang: 0, vel: 0, wob: 0, wvel: 0, sq: 0, energy: 0, flashT: 0, mood: 0,
      base: rand(5.4, 8.4) * 1.15, w: rand(0.5, 1.1), ph0: rand(0, 6), next: 0, lastK: Math.random() < 0.5 ? 0 : 1,
    };
  });
  // Total de cada pareja, entre los números de los dos
  const tots = !teamed ? [] : teams.map((t) => { const e = document.createElement('div'); e.className = 'sctot'; e.style.setProperty('--c', t.col); e.innerHTML = '<small>Total</small><b>0</b>'; stage.el.insertBefore(e, stage.hud); return { e, num: e.lastChild, rs: rig.filter((r) => t.ids.includes(r.p.id)), v: -1 }; });
  const byPid = new Map(rig.map((r) => [r.p.id, r]));
  const animals = new Map(rig.map((r) => [r.p.id, r.a]));
  stage.onResize = (asp) => {
    const k = clamp((W + 1.6) / (asp * 8), 0.66, 3);
    stage.setCam(new THREE.Vector3(0, 1.5 + 1.9 * k, 10.6 * k), new THREE.Vector3(0, 1.45, 0));
    for (const { m, s } of set.near) { const d = 6.6 * k; m.position.set(s * (d * 0.364 * asp + 0.35 * k), 1.5 + 1.9 * k + d * 0.13, 10.6 * k - d); m.scale.setScalar(Math.min(0.9 * k, d * 0.124 * asp)); }
  };
  stage.onResize((stage.w || innerWidth) / (stage.h || innerHeight));

  let phase = 'intro', ep = -1, r0 = 0, du = 0, prac = false, boxing = true, lastSnd = 0, beepAt = -1, cd = 0;
  const live = liveSender(info, 'sc', 100);
  const el = () => performance.now() - r0;
  const ATA = info.mg.vr === 1;             // sorpresa: el saco contraataca
  const lvOf = (p) => (p.away || ![0, 2].includes(info.mg.lv) ? 1 : info.mg.lv);   // dificultad: 0 fácil, 1 normal, 2 difícil
  let gd = [], avisa = false;
  const auEl = document.createElement('div'), glowEl = document.createElement('div');
  auEl.className = 'scgold'; auEl.hidden = true; auEl.textContent = '¡CÚBRETE!'; glowEl.className = 'scglow';
  if (ATA) { stage.el.insertBefore(glowEl, stage.hud); stage.el.insertBefore(auEl, stage.hud); }
  const gc = new THREE.Color('#ffc21f'), rc = new THREE.Color('#ff1f2e'), tc = new THREE.Color();
  const hits = (r) => r.n[0] + r.n[1];
  const total = (r) => hits(r) + r.x;        // puntos: un golpe, uno; con el saco mareado, dos; si te pilla, PEN menos
  const sendLive = (force) => live({ ph: phase, ep, cd, el: phase === 'go' ? Math.round(el()) : 0, du, sc: Object.fromEntries(rig.map((r) => [r.p.id, total(r)])), ...(ATA ? { gd, gx: Object.fromEntries(rig.map((r) => [r.p.id, r.x])), dd: Object.fromEntries(rig.map((r) => [r.p.id, r.d])) } : {}) }, force);
  const teamVal = () => teams.map((t) => t.ids.reduce((a, id) => a + total(byPid.get(id)), 0));   // por parejas, la suma de los dos
  let hudKey = '';
  const drawHud = () => {
    const v = teamVal().map((x) => Math.round(x * 10) / 10), mx = Math.max(...v);
    const left = phase === 'go' ? Math.max(0, Math.ceil((du - el()) / 1000)) : phase === 'end' || phase === 'res' ? 0 : TIME;
    const key = `${v.join()}|${left}|${phase}|${prac}`;
    if (key === hudKey) return;
    hudKey = key;
    const clock = `<div class="sc clock${!prac && phase === 'go' && left <= 5 ? ' hurry' : ''}">${prac ? 'Ensayo' : `${left} s`}</div>`;
    scoreHud(stage, info, v.map(fmtV), clock, v.map((x, i) => (x > 0 && x === mx ? i : -1)));
  };
  // Cambia quien pega en un sitio (un bot por quien se fue, o quien ha vuelto): se sigue desde el total que hubiera (el móvil lo recoge al volver)
  info.onSeat = (pid, bot) => {
    const r = byPid.get(pid);
    if (!r) return;
    r.fin = false; r.cub = null;
    while (r.d.length < gd.length && el() > gd[r.d.length] + CHK) r.d += '-';
    if (bot) r.next = Math.max(r.next, el() / 1000 + 0.4);
    sendLive(true);
  };
  // Totales que manda cada móvil (ya contados). Solo valen los de la tanda en curso y nunca bajan.
  info.input = (pid, mi) => {
    if (!mi || mi.k !== 'sc' || mi.e !== ep || (phase !== 'go' && phase !== 'end')) return;
    const r = byPid.get(pid);
    if (!r || !r.puppet) return;
    const cap = Math.ceil((Math.min(el(), du) / 1000 + 1.5) * (1000 / GAP));   // por guante
    const pl0 = Math.floor(Number(mi.l) || 0), pr0 = Math.floor(Number(mi.r) || 0);
    const l = clamp(pl0, 0, cap), rr = clamp(pr0, 0, cap);
    if (l + rr < hits(r)) return;
    // Puntos de más o de menos por los ataques del saco: como mucho, los que caben en los que ya han pasado
    let x = 0;
    if (ATA) {
      const d = String(mi.d || '').replace(/[^01-]/g, '').slice(0, gd.filter((a) => el() + 300 > a).length); if (d.length >= r.d.length) r.d = d;
      const si = [...r.d].filter((c) => c === '1').length, no = [...r.d].filter((c) => c === '0').length;
      x = clamp(Math.floor(Number(mi.x) || 0), Math.max(-PEN * no, -(l + rr)), Math.min(Math.ceil((si * (DIZ + 300)) / GAP * 2), l + rr));
    }
    let dl = Math.max(0, l - r.n[0]), dr = Math.max(0, rr - r.n[1]);
    r.n = [l, rr]; r.x = x;
    // Animación: pega con el guante que toca; si llegan varios golpes juntos, se alternan
    while ((dl > 0 || dr > 0) && r.q.length < 5) { if (dl >= dr) { r.q.push(0); dl--; } else { r.q.push(1); dr--; } }
    if (mi.f) r.fin = true;
  };
  function impact(r, k) {
    r.vel += 1.15 * (1 - clamp(r.ang / 0.7, 0, 0.8));
    r.wvel += (k ? 1 : -1) * 0.7;
    r.sq = Math.min(0.42, r.sq + 0.16 + r.energy * 0.008);
    r.energy = Math.min(16, r.energy + 1);
    r.flash.visible = true; r.flashT = 0.075;
    r.flash.position.set(r.bx - fx * (BAG_R + 0.06) + fz * (k ? -0.12 : 0.12) + rand(-0.05, 0.05), 0.92 + rand(-0.1, 0.12), BZ - fz * (BAG_R + 0.06) + 0.3);
    r.flash.rotation.z = rand(0, 6);
    const now = performance.now();
    if (now - lastSnd > 55) { lastSnd = now; sfx.punch(k); }
  }
  const V = new THREE.Vector3();
  stage.frame = (dt, t) => {
    set.step(t);
    set.hop.value += ((phase === 'go' ? 0.4 + Math.min(0.5, rig.reduce((x, r) => x + r.energy, 0) / rig.length / 20) : phase === 'end' || phase === 'res' ? 1 : 0.18) - set.hop.value) * (1 - Math.exp(-dt * 3));
    const tt = phase === 'go' ? el() / 1000 : 0;
    if (!prac && phase === 'go') {
      const left = Math.ceil(du / 1000 - tt);
      if (left <= 5 && left >= 1 && left !== beepAt) { beepAt = left; sfx.count(); }
    }
    const ms = phase === 'go' ? el() : -1e9;
    if (ATA) {
      const on = gd.some((a) => ms >= a - WARN && ms < a + 120);
      if (on !== avisa) { avisa = on; auEl.hidden = !on; glowEl.classList.toggle('on', on); if (on) sfx.alert(); }
    }
    for (const r of rig) {
      if (ATA) {
        // El saco: coge carrerilla rojo de rabia, suelta el guante y se queda mareado (dorado) si el golpe no entra
        const ia = gd.findIndex((a) => ms >= a - WARN && ms < a + 700), at = ia < 0 ? null : ms - gd[ia], diz = mareado(gd, r.d, ms), rojo = phase === 'intro' || phase === 'ready' ? 0.55 : at !== null && at < 330 ? 1 : 0;
        r.au += ((rojo || diz ? 1 : 0) - r.au) * (1 - Math.exp(-dt * 14));
        tc.copy(diz ? gc : rc); r.bagM.color.copy(r.bagC).lerp(tc, r.au * (rojo || 1)); r.denM.color.copy(r.denC).lerp(tc, r.au * 0.7);
        const k = r.au * (0.16 + 0.12 * Math.sin(t * (diz ? 9 : 26) + r.ph0)); if (diz) r.bagM.emissive.setRGB(k, k * 0.62, 0); else r.bagM.emissive.setRGB(k, 0, 0);
        r.cara[0].visible = !diz; r.cara[1].visible = diz; r.lab.classList.toggle('au', diz);
        if (at !== null && at < 90) { r.vel += (0.42 * clamp((at + WARN) / 700, 0, 1) - r.ang) * 95 * dt; r.wob = Math.sin(t * 60) * 0.03 * clamp((at + WARN) / 600, 0, 1); }
        const pk = at === null ? 0 : at < 90 ? 0 : at < 230 ? (at - 90) / 140 : at < 330 ? 1 : 1 - clamp((at - 330) / 260, 0, 1);
        r.pun.visible = pk > 0; if (pk > 0) { const L = 0.12 + pk * 0.62; r.pun.userData.m.scale.z = L; r.pun.userData.gl.position.z = -0.16 - L * 0.8; if (at < 230) r.vel -= 9 * dt; }
        if (at !== null && r.done <= ia && at >= 220 && (r.d.length > ia || at > 640)) {
          r.done = ia + 1; const c = r.d[ia];
          r.flash.visible = true; r.flashT = 0.12; r.flash.position.set(r.ax + fx * 0.3, 0.95, AZ + fz * 0.3 + 0.35);
          if (c === '1') { r.gua = 0.4; sfx.punch(0); r.q = []; } else if (c === '0') { r.ko = KO / 1000 - 0.1; r.q = []; r.pt = [-1, -1]; sfx.ksplat(); }
        }
        // Bots: se cubren a tiempo más o menos veces según el nivel
        if (r.p.bot && phase === 'go') { const i = r.d.length, a = gd[i]; if (a !== undefined && ms >= a - 600) { r.cub ??= Math.random() < [0.5, 0.74, 0.9][lvOf(r.p)]; if (r.cub) r.next = Math.max(r.next, (a + CHK + 90) / 1000); if (ms >= a + CHK) { r.d += r.cub ? '1' : '0'; if (!r.cub) { r.x -= Math.min(PEN, total(r)); r.next = Math.max(r.next, (a + CHK + KO) / 1000); } r.cub = null; } } }
        r.ko = Math.max(0, r.ko - dt); r.gua = Math.max(0, r.gua - dt);
        r.estr.visible = r.ko > 0 || diz; if (r.estr.visible) { r.estr.rotation.y = t * 5; if (diz) r.estr.position.set(r.bx, 2.02, BZ); else r.estr.position.set(r.ax - 0.25, 1.75, AZ); for (const q of r.estr.children) q.quaternion.copy(r.estr.quaternion).invert().multiply(stage.camera.quaternion); }
      }
      // Bots: de 6 a 9,5 golpes por segundo (un 15 % más que al principio), a rachas y cansándose un poco
      if (r.p.bot && phase === 'go' && tt < du / 1000) {
        let guard = 0;
        while (tt >= r.next && guard++ < 6) {
          const k = Math.random() < 0.86 ? 1 - r.lastK : r.lastK;
          r.lastK = k; r.n[k]++;
          if (ATA && mareado(gd, r.d, r.next * 1000)) r.x++;
          if (r.q.length < 5) r.q.push(k);
          info.dedo?.toca(r.p.id, k ? '#scr' : '#scl', 70, !k);
          const rate = (MGDBG.saco || r.base * [0.62, 1, 1.22][lvOf(r.p)]) * (0.82 + 0.18 * (1 + Math.sin(tt * r.w + r.ph0))) * (1 - 0.1 * clamp(tt / TIME, 0, 1));
          r.next += rand(0.55, 1.45) / rate;
        }
      }
      // Sale el siguiente puñetazo de la cola
      if (r.q.length && t - r.qt >= (r.q.length > 2 ? 0.03 : 0.045)) {
        const k = r.q[0];
        if (!(r.pt[k] >= 0 && r.pt[k] < 0.06)) { r.q.shift(); r.pt[k] = 0; r.hitDone[k] = false; r.qt = t; }
      }
      const e = [0, 0];
      for (let k = 0; k < 2; k++) {
        if (r.pt[k] < 0) continue;
        r.pt[k] += dt;
        if (!r.hitDone[k] && r.pt[k] >= HIT_AT) { r.hitDone[k] = true; impact(r, k); }
        if (r.pt[k] > BACK) r.pt[k] = -1; else e[k] = punchCurve(r.pt[k]);
      }
      // Animal: guardia de boxeo y puñetazos
      const u = r.a.userData;
      animateAnimal(r.a, t, 0, boxing ? 0 : r.mood, 0);
      if (boxing) {
        const bob = Math.abs(Math.sin(t * (phase === 'go' ? 9 : 5) + u.phase)) * 0.035;
        r.a.position.y = 0.12 + bob;
        r.a.rotation.y = YAW + (e[1] - e[0]) * 0.2;
        const kk = Math.min(1, r.ko * 3), gu = Math.min(1, r.gua * 5);
        u.rig.rotation.x = 0.06 + Math.max(e[0], e[1]) * 0.1 - kk * 0.55 - gu * 0.12; r.a.position.x = r.ax - fx * (kk * 0.26 + gu * 0.12); r.a.rotation.z = kk * Math.sin(t * 13) * 0.09;
        r.arms.forEach((o, k) => {
          o.arm.rotation.x = lerp(-2.05, -1.62, e[k]) + Math.sin(t * 7 + k * 2 + u.phase) * 0.04;
          o.arm.rotation.z = -o.s * lerp(0.22, 0.42, e[k]);
          if (kk > 0) { o.arm.rotation.x = lerp(o.arm.rotation.x, 0.4, kk); o.arm.rotation.z = lerp(o.arm.rotation.z, o.s * 1.5, kk); } else if (gu > 0) o.arm.rotation.x = lerp(o.arm.rotation.x, -2.55, gu);
          o.arm.scale.y = lerp(0.82, 1.72, e[k]);
          for (const m of o.parts) m.scale.y = m.userData.sy / o.arm.scale.y;
        });
      } else {
        r.a.position.set(r.ax, 0.12, AZ); r.a.rotation.z = 0;
        r.a.rotation.y = lerp(r.a.rotation.y, 0.5, 1 - Math.exp(-dt * 6));
        u.rig.rotation.x = 0;
        r.arms.forEach((o) => { o.arm.rotation.x = 0; o.arm.scale.y = 1; for (const m of o.parts) m.scale.y = m.userData.sy; });
      }
      // Saco: péndulo con rozamiento, bamboleo lateral y aplastamiento
      r.vel += (-46 * r.ang - 2.6 * r.vel) * dt; r.ang = clamp(r.ang + r.vel * dt, -0.3, 0.8);
      r.wvel += (-52 * r.wob - 3.4 * r.wvel) * dt; r.wob = clamp(r.wob + r.wvel * dt, -0.3, 0.3);
      r.sq = Math.max(0, r.sq - dt * 2.6);
      r.energy *= Math.exp(-dt);
      const tot = total(r), wear = clamp(hits(r) / 220, 0, 1), sq = r.sq + wear * 0.1;
      r.tilt.rotation.set(-r.ang, 0, r.wob + Math.sin(t * 1.3 + r.ph0) * 0.012);
      r.body.scale.set(1 + sq * 0.5, 1 - sq * 0.14, 1 - sq);
      r.dents.count = Math.min(14, Math.floor(hits(r) / 9)); r.dents.visible = r.dents.count > 0;
      if (r.flashT > 0) {
        r.flashT -= dt;
        r.flash.quaternion.copy(stage.camera.quaternion);
        r.flash.rotateZ(r.ph0 + r.flashT * 30);
        r.flash.scale.setScalar(0.26 + (0.075 - r.flashT) * 3.4);
        if (r.flashT <= 0) r.flash.visible = false;
      }
      // Contador encima del saco
      if (tot !== r.shown) { r.shown = tot; r.num.textContent = String(tot); }
      r.lab.classList.toggle('hot', r.energy > 8.5);
      if (stage.w) {
        V.set(r.bx, 2.2, BZ).project(stage.camera);
        const px = (V.x * 0.5 + 0.5) * stage.w, py = (-V.y * 0.5 + 0.5) * stage.h + (stage.topNow || 0);
        r.lab.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px) translate(-50%,-100%) scale(${(1 + Math.min(0.22, r.energy * 0.018)).toFixed(3)})`;
      }
    }
    for (const T of tots) {
      const v = T.rs.reduce((a, r) => a + total(r), 0); if (v !== T.v) { T.v = v; T.num.textContent = String(v); }
      if (stage.w) { V.set((T.rs[0].bx + T.rs[T.rs.length - 1].bx) / 2, 2.62, BZ).project(stage.camera); T.e.style.transform = `translate(${((V.x * 0.5 + 0.5) * stage.w).toFixed(1)}px,${((-V.y * 0.5 + 0.5) * stage.h + (stage.topNow || 0)).toFixed(1)}px) translate(-50%,-100%)`; }
    }
    stepFx(stage, dt);
  };
  const start = (e, ms) => {
    gd = !ATA ? [] : e === 0 ? [3600, 9000] : ATQ.map(([a, b]) => Math.round(rand(a, b) * 1000));
    ep = e; du = ms; r0 = performance.now(); phase = 'go'; beepAt = -1;
    for (const r of rig) { r.n = [0, 0]; r.x = 0; r.d = ''; r.done = 0; r.cub = null; r.q = []; r.fin = false; r.next = rand(0.15, 0.45); }
  };
  if (MGDBG.dbg) MGDBG.dbg.saco = { rig, phase: () => phase, ep: () => ep, left: () => (du - el()) / 1000 };

  // ---------- Desarrollo ----------
  drawHud();
  stage.big(ATA ? '¡El saco contraataca!' : 'Dale al saco', 'pop'); stage.sub(ATA ? 'Cuando se ponga rojo, ¡deja pulsados los dos botones para cubrirte!' : `${TIME} segundos · ¡pega todo lo que puedas!`);
  stage.help(ATA ? 'Si te cubres a tiempo, el saco se marea y cada golpe vale ×2' : 'En el móvil hay dos botones: cada toque es un puñetazo con ese guante');
  sendLive(true);
  const hudT = setInterval(() => { if (stage.alive) drawHud(); }, 100);
  await wait(2600);
  if (info.mg.prac && stage.alive) {
    // Ensayo: se pega igual, pero no cuenta
    prac = true;
    stage.big(''); stage.sub('');
    start(0, (PRAC + 3) * 1000);
    sendLive(true);
    await practice(stage, info, () => sendLive(), PRAC);
    prac = false; phase = 'ready';
    for (const r of rig) { r.n = [0, 0]; r.x = 0; r.d = ''; r.q = []; }
    sendLive(true);
    await wait(500);
  }
  phase = 'ready';
  for (cd = 3; cd >= 1 && stage.alive; cd--) {
    stage.big(String(cd), 'pop'); stage.sub(cd === 3 ? '¡Guantes arriba!' : '');
    sfx.count();
    sendLive(true);
    await wait(800);
  }
  cd = 0;
  start(1, TIME * 1000);
  stage.big('¡A pegar!', 'pop go'); stage.sub('');
  sfx.bell();
  sendLive(true);
  setTimeout(() => { if (phase === 'go') stage.big(''); }, 900);
  const tl = setInterval(() => sendLive(), 200);
  while (el() < du && stage.alive) await wait(50);
  clearInterval(tl);
  phase = 'end';
  stage.big('¡Tiempo!', 'pop go');
  sfx.bell();
  sendLive(true);
  // Cada móvil cuenta con su propio reloj: se espera un momento a que llegue su total final
  const tEnd = performance.now();
  while (performance.now() - tEnd < 1600 && rig.some((r) => r.puppet && !r.fin) && stage.alive) await wait(50);
  await wait(500);
  phase = 'res';
  for (const r of rig) info.stats[r.p.id] = { pu: hits(r) };
  const val = teamVal();
  const rank = rankBy(val);
  const win = teams[rank[0]];
  boxing = false; auEl.hidden = true; glowEl.classList.remove('on');
  for (const r of rig) {
    const won = win.ids.includes(r.p.id);
    r.mood = won ? 1 : -1; r.q = []; r.pt = [-1, -1];
    r.lab.classList.toggle('win', won);
    if (won) confetti(stage, new THREE.Vector3(r.bx - 0.5, 2.4, BZ), 45, 0.9);
  }
  const best = Math.round(val[rank[0]] * 10) / 10;
  stage.big(win.ids.length === 1 ? `¡${win.nm}: ${best} ${ATA ? 'puntos' : 'golpes'}!` : `¡${win.nm}: ${best} ${ATA ? 'puntos' : 'golpes'}!`, 'pop');
  stage.sub('');
  sfx.good();
  drawHud(); sendLive(true);
  await wait(2800);
  clearInterval(hudT); auEl.remove(); glowEl.remove();
  for (const r of rig) { r.lab.remove(); r.a.position.y = 0; if (r.estr) r.estr.visible = false; } for (const T of tots) T.e.remove();
  // El podio coloca a los animales: se deja de animar aquí
  stage.frame = null;
  for (const r of rig) { r.a.userData.rig.rotation.x = 0; r.arms.forEach((o) => { o.arm.rotation.x = 0; o.arm.scale.y = 1; for (const m of o.parts) m.scale.y = m.userData.sy; }); }
  await podium(stage, info, rank, animals);
  return rank;
}

// ---------- Mando del móvil: dos botones, uno por guante ----------
export function ctrl(c) {
  const { el, g, mg, mine, lv, send } = c;
  css();
  if (c.first) {
    el.innerHTML = `<div class="scw${mg.vr === 1 ? ' gv' : ''}"><div class="scm"><div class="scx2" id="scx2">¡CÚBRETE!</div><div class="scn" id="scn">0</div><div class="scu">${mg.vr === 1 ? 'puntos' : 'golpes'}</div><div class="st" id="scst">Mira la pantalla…</div><div class="scpos" id="scpos"></div></div>
      <button class="scb l off" id="scl" aria-label="Guante izquierdo">${GLOVE}<b>IZQ</b></button>
      <button class="scb r off" id="scr" aria-label="Guante derecho">${GLOVE}<b>DER</b></button></div>`;
    Object.assign(g, { x: 0, gd: [], d: '', at: '', msg: '', hold: [0, 0], h0: 0, n: [0, 0], hitAt: [-1e9, -1e9], last: [[], []], downAt: [0, 0], ep: -1, base: 0, du: 0, on: false, fin: false, beep: -1, key: '' });
    g.push = () => send({ g: mg.n, k: 'sc', e: g.ep, l: g.n[0], r: g.n[1], ...(mg.vr === 1 ? { x: g.x, d: g.d } : {}), f: g.fin ? 1 : 0 });
    g.btns = [el.querySelector('#scl'), el.querySelector('#scr')];
    g.agarra = (k, v) => { g.hold[k] = v; if (g.hold[0] && g.hold[1]) g.h0 ||= performance.now(); else g.h0 = 0; };   // desde cuándo están los dos pulsados
    g.btns.forEach((b, k) => {
      const ids = new Set();
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        try { b.setPointerCapture(e.pointerId); } catch { /* */ }
        // Un golpe por pulsación del botón, aunque caigan varios dedos: mientras haya un dedo encima, los demás no cuentan,
        // y entre dos golpes del mismo botón tienen que pasar GAP ms (así tampoco vale tamborilear con la mano entera)
        if (performance.now() - g.downAt[k] > 1500) ids.clear();   // por si el móvil se dejó sin avisar de que un dedo se levantó
        const held = ids.size > 0;
        g.downAt[k] = performance.now();
        ids.add(e.pointerId); g.agarra(k, 1);
        b.classList.add('dn');
        if (!g.on || held || g.at === 'ko') return;
        const pn = performance.now();
        const last = g.last[k];
        if (pn - g.hitAt[k] < GAP || (last.length >= PER_S && pn - last[last.length - PER_S] < 1000)) return;
        g.hitAt[k] = pn; last.push(pn); if (last.length > PER_S) last.shift();
        const t = performance.now() - g.base;
        if (t < 0 || t > g.du) return;
        g.n[k]++;
        const au = mg.vr === 1 && mareado(g.gd, g.d, t);
        if (au) g.x++;
        el.querySelector('#scn').textContent = String(g.n[0] + g.n[1] + g.x);
        vibrate(au ? 20 : 10);
        g.push();
      });
      const up = (e) => { ids.delete(e.pointerId); if (!ids.size) { b.classList.remove('dn'); g.agarra(k, 0); } };
      b.addEventListener('pointerup', up);
      b.addEventListener('pointercancel', up);
      b.addEventListener('lostpointercapture', up);
      b.addEventListener('contextmenu', (e) => e.preventDefault());
    });
    // El saco contraataca: avisa, mira si los dos botones están pulsados y dice cómo ha ido
    g.ataque = (t) => {
      const a = g.gd[g.d.length], cu = g.h0 && performance.now() - g.h0 > 130;
      if (g.on && a !== undefined && t >= a + CHK) {
        g.d += t > a + 900 ? '-' : cu ? '1' : '0';
        if (g.d.endsWith('0')) { g.x -= Math.min(PEN, g.n[0] + g.n[1] + g.x); vibrate([140, 50, 200]); sfx.punch(1); } else { vibrate([40, 30, 40]); sfx.good(); }
        el.querySelector('#scn').textContent = String(g.n[0] + g.n[1] + g.x);
        g.push();
      }
      const b = g.gd[g.d.length], av = g.on && b !== undefined && t >= b - WARN && t < b + CHK, key = !g.on ? '' : av ? (g.h0 ? 'cu' : 'av') : mareado(g.gd, g.d, t) ? 'au' : noqueado(g.gd, g.d, t) ? 'ko' : '';
      if (key === g.at) return;
      if (av && g.at !== 'av' && g.at !== 'cu') vibrate([90, 40, 90, 40, 90]);
      g.at = key; g.msg = { av: 'Deja pulsados los dos botones', cu: '¡Aguanta sin soltar!', au: '¡Pega, pega, pega!', ko: `Pierdes ${PEN} puntos` }[key] || '';
      const w = el.querySelector('.scw'); for (const q of ['av', 'cu', 'au', 'ko']) w.classList.toggle(q, q === key);
      el.querySelector('#scx2').textContent = { av: '¡CÚBRETE!', cu: '¡Cubierto!', au: '¡Mareado! ×2', ko: '¡Noqueado!' }[key] || '';
    };
    const tick = () => {
      g.raf = requestAnimationFrame(tick);
      if (mg.vr === 1) g.ataque(performance.now() - g.base);
      if (!g.on) return;
      const t = performance.now() - g.base, left = Math.ceil((g.du - t) / 1000);
      const st = el.querySelector('#scst');
      if (t >= g.du) {
        // Se acabó el tiempo en mi reloj: mando el total definitivo
        g.on = false; g.fin = true;
        g.push();
        g.btns.forEach((b) => b.classList.add('off'));
        st.classList.remove('go');
        st.textContent = '¡Tiempo!';
        vibrate([60, 40, 160]);
        return;
      }
      if (g.ep === 1) {
        st.textContent = left <= 5 ? `¡${left}!` : '¡Dale al saco!';
        st.classList.toggle('go', left <= 5);
        if (left <= 5 && left !== g.beep) { g.beep = left; sfx.count(); vibrate(35); }
      } else if (g.ep === 0) st.textContent = 'Prueba: ¡pega!';
      if (g.msg) { st.textContent = g.msg; st.classList.remove('go'); }
    };
    g.raf = requestAnimationFrame(tick);
    c.onLeave(() => cancelAnimationFrame(g.raf));
  }
  if (!lv) return;
  const st = el.querySelector('#scst'), num = el.querySelector('#scn'), pos = el.querySelector('#scpos');
  const sc = lv.sc && typeof lv.sc === 'object' ? lv.sc : {};
  const gx = mg.vr === 1 ? Math.floor(Number(lv.gx?.[mine.id]) || 0) : 0, dSrv = mg.vr === 1 ? String(lv.dd?.[mine.id] || '') : '';   // puntos aparte de los golpes y cómo fueron los ataques
  if (lv.ph === 'go' && lv.ep !== g.ep) {
    // Empieza una tanda (0 ensayo, 1 de verdad): mi reloj arranca cuando me llega el aviso de la tablet
    const had = Math.max(0, Math.floor(Number(sc[mine.id]) || 0)), hx = gx, hn = Math.max(0, had - hx);
    Object.assign(g, { x: hx, d: dSrv, at: '', msg: '', gd: Array.isArray(lv.gd) ? lv.gd.map(Number) : [], ep: lv.ep, base: performance.now() - (Number(lv.el) || 0), du: Number(lv.du) || TIME * 1000, n: [Math.ceil(hn / 2), Math.floor(hn / 2)], on: true, fin: false, beep: -1 });
    num.textContent = String(had);
    g.btns.forEach((b) => b.classList.remove('off'));
    st.classList.remove('go');
    st.textContent = lv.ep === 0 ? 'Prueba: ¡pega!' : '¡A pegar!';
    vibrate(40);
  }
  // Lo que un bot pegó por mí mientras no estaba también cuenta: si la tablet lleva más que yo, sigo desde ahí
  const had2 = Math.floor(Number(sc[mine.id]) || 0);
  if (lv.ph === 'go' && lv.ep === g.ep && had2 - gx > g.n[0] + g.n[1]) { g.x = gx; if (dSrv.length > g.d.length) g.d = dSrv; const hn = had2 - g.x; g.n = [Math.ceil(hn / 2), Math.floor(hn / 2)]; num.textContent = String(had2); }
  if (lv.ph === 'ready') {
    if (g.on || g.key !== 'ready') { g.on = false; g.n = [0, 0]; g.x = 0; g.d = ''; num.textContent = '0'; g.btns.forEach((b) => b.classList.add('off')); st.classList.remove('go'); }
    st.textContent = Number(lv.cd) ? `¡Prepárate! ${Number(lv.cd)}` : '¡Ahora va en serio!';
  }
  // Puesto mientras se juega (solo cuando cada uno va por su cuenta)
  const solo = mg.tm.every((t) => t.length === 1);
  if (lv.ph === 'go' && lv.ep === 1 && solo) {
    const me = g.n[0] + g.n[1] + g.x;
    const ahead = Object.entries(sc).filter(([id, v]) => id !== mine.id && Number(v) > me).length;
    pos.textContent = `Vas ${ahead + 1}.º`;
  } else if (lv.ph !== 'res') pos.textContent = '';
  if (lv.ph === 'res' && g.key !== 'res') {
    g.on = false;
    const me = Math.max(g.n[0] + g.n[1] + g.x, Math.floor(Number(sc[mine.id]) || 0));
    num.textContent = String(me);
    st.classList.remove('go');
    st.textContent = '¡Mira el podio en la pantalla!';
    if (solo) {
      const ahead = Object.entries(sc).filter(([id, v]) => id !== mine.id && Number(v) > me).length;
      pos.textContent = ahead ? `Has quedado ${ahead + 1}.º` : '¡Nadie ha pegado más que tú!';
    } else {
      const ti = mg.tm.findIndex((t) => t.includes(mine.id));
      const avg = (ids) => ids.reduce((a, id) => a + (Number(sc[id]) || 0), 0) / Math.max(1, ids.length);
      pos.textContent = ti >= 0 ? `Media de tu equipo: ${fmtV(Math.round(avg(mg.tm[ti]) * 10) / 10)}` : '';
    }
  }
  g.key = lv.ph;
}

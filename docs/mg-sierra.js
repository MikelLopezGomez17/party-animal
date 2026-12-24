// Sierra de dos (dos contra dos): cada pareja corta un tronco largo con una sierra de dos mangos, por turnos. Encima de quien le
// toca sale una barra con una flecha que va y viene: en los extremos es MAL, más hacia el centro BIEN y justo en medio GENIAL.
//   · Mal: no corta nada y pasa el turno (con un pequeño mareo).   · Bien: corta un 10 %.   · Genial: corta un 20 %.
//   · Al llegar al 100 % cae un trozo: un punto.
//   · La flecha se adapta a cada persona: cada genial la acelera bastante; un bien después de geniales la afloja un pelín, varios
//     bienes seguidos la vuelven a subir poco a poco, y un mal la frena.
//   · Se juzga con la hora de cada toque en el reloj común (la apunta el móvil): el retraso de la red no cuenta.
// Gana la pareja que más trozos corte en un minuto. Versión sorpresa «Tronco legendario» (mg.vr = 1): hay trozos de madera dorada
// repartidos al azar, los mismos para las dos parejas, que valen el doble.
import * as THREE from 'three';
import { bag, cbox, turned, tube, lump, motes, beams, glows, crowd, FUR, paint, puff, skin, noInk, rng, D, SUELO } from './mg-mates.js';
import { buildAnimal, animateAnimal, toon, flat, mesh, G } from './scene.js';
import { sfx, tone, hiss } from './sfx.js';
import { wait, rand, clamp, lerp, gauss, confetti, stepFx, scoreHud, podium, nameTag, liveSender, vibrate, practice, holdBtn, nowMs, hostNow, clockOk, rankBy, MGDBG } from './mgkit.js';
import { css, splats, cuenta } from './mgequipo.js';
import { performance, setTimeout, setInterval, clearInterval, sello } from './reloj.js';

const TIME = 60, TX = 4.3, TH = 0.74, RT = 0.92, LY = 1.3, NV = 6;                     // duración, sitio de cada pareja, largo y radio de un trozo, altura del tronco, trozos a la vista
const GEN = 0.15, BIEN = 0.47, CORTE = [0, 0.1, 0.2], SW = 1150, VMAX = 2.5, MAX = 6500;   // media anchura de cada zona (0 a 1), lo que corta cada una, ms que tarda la flecha en cruzar al empezar, velocidad máxima (la inicial, que es la mínima, es 1) y tope por turno
const estilo = () => {
  if (document.getElementById('sicss')) return; const s = document.createElement('style'); s.id = 'sicss'; s.textContent = `
.mgx .srb{position:absolute;left:0;top:0;width:var(--w,200px);pointer-events:none;opacity:0;transition:opacity .12s}.mgx .srb.on{opacity:1}
.mgx .srb .z{position:relative;height:clamp(24px,4.4vmin,44px);border:4px solid #1d1b3a;border-radius:14px;overflow:hidden;box-shadow:0 5px 0 rgba(29,27,58,.55);background:linear-gradient(90deg,#ff4b5c 0 ${50 - BIEN * 50}%,#ffc52e ${50 - BIEN * 50}% ${50 - GEN * 50}%,#3ddc84 ${50 - GEN * 50}% ${50 + GEN * 50}%,#ffc52e ${50 + GEN * 50}% ${50 + BIEN * 50}%,#ff4b5c ${50 + BIEN * 50}%)}
.mgx .srb .z::before{content:"";position:absolute;inset:0 0 55%;background:rgba(255,255,255,.3)}.mgx .srb .z::after{content:"★";position:absolute;left:50%;top:50%;transform:translate(-50%,-54%);color:#fff;font:400 clamp(12px,2.2vmin,22px)/1 sans-serif;text-shadow:0 1px 2px #0a5a2c}
.mgx .srb u{position:absolute;left:0;top:-9px;bottom:-9px;width:12px;margin-left:-6px;border:4px solid #1d1b3a;border-radius:9px;background:color-mix(in srgb,#ff5a1f calc(var(--h,0)*100%),#fff);box-shadow:0 0 0 2px #fff,0 0 calc(var(--h,0)*20px) calc(var(--h,0)*5px) #ff7a1f;will-change:transform}
.mgx .srb::after{position:absolute;left:100%;top:50%;transform:translateY(-54%);padding-left:7px;font:400 clamp(16px,3vmin,32px)/1 "Lilita One",sans-serif;letter-spacing:-.12em;color:#ffb020;-webkit-text-stroke:4px #1d1b3a;paint-order:stroke fill}.mgx .srb[data-v="1"]::after{content:"»"}.mgx .srb[data-v="2"]::after{content:"»»"}.mgx .srb[data-v="3"]::after{content:"»»»";color:#ff5a1f}
.mgx .srb s{position:absolute;left:0;top:calc(100% + 3px);width:0;height:0;margin-left:-11px;border:11px solid transparent;border-top:13px solid #1d1b3a;border-bottom:0}
.mgx .srb b{position:absolute;left:50%;bottom:calc(100% + 8px);transform:translateX(-50%);white-space:nowrap;font:400 clamp(18px,3.4vmin,40px)/1 "Lilita One",sans-serif;color:#fff;-webkit-text-stroke:5px #1d1b3a;paint-order:stroke fill}
.mgx .srb.r0 b{color:#ff8fa0}.mgx .srb.r1 b{color:#ffd23f}.mgx .srb.r2 b{color:#7dffb0}.mgx .srb.pop b{animation:srp .3s cubic-bezier(.3,1.8,.5,1)}.mgx .srb.r0.pop .z{animation:srn .3s}.mgx .srb.r2 .z{box-shadow:0 0 0 4px #7dffb0,0 0 22px #7dffb0}@keyframes srp{0%{scale:.4}60%{scale:1.2}}@keyframes srn{25%{transform:translateX(-7px)}75%{transform:translateX(7px)}}
.mgx .srt{position:absolute;bottom:max(8px,1.6vh);transform:translateX(-50%);display:flex;align-items:center;gap:clamp(4px,.6vw,9px);padding:5px 12px 5px 6px;border:4px solid #1d1b3a;border-radius:20px;background:rgba(255,246,226,.94);box-shadow:0 5px 0 rgba(29,27,58,.5);pointer-events:none}
.mgx .srt i{position:relative;display:block;width:clamp(15px,2.5vmin,28px);aspect-ratio:1;border-radius:50%;border:3px solid #6d3b1f;background:radial-gradient(circle,#c98f52 0 12%,#f6d59c 13% 38%,#d9a765 39% 46%,#f6d59c 47%)}.mgx .srt i.o{border-color:#a86a00;background:radial-gradient(circle,#fff 0 12%,#ffd23f 13% 40%,#ffb000 41% 50%,#ffe98a 51%);box-shadow:0 0 9px #ffc21f}
.mgx .srt em{position:relative;width:clamp(44px,8.2vmin,86px);aspect-ratio:1;border-radius:50%;border:4px solid #1d1b3a;display:grid;place-items:center;font:400 clamp(13px,2.5vmin,27px)/1 "Lilita One",sans-serif;color:#fff;-webkit-text-stroke:4px #1d1b3a;paint-order:stroke fill;background:conic-gradient(var(--c) var(--p),#8a7a92 0)}.mgx .srt em.o{box-shadow:0 0 0 3px #ffd23f,0 0 16px #ffc21f}
.mgx .srt.pop em{animation:srp .32s cubic-bezier(.3,1.8,.5,1)}
@media (max-width:620px){.mgx .srt i:nth-of-type(n+4){display:none}}
#cmg .sibt.my{animation:sib .5s infinite alternate}@keyframes sib{to{box-shadow:0 11px 0 #0e0c24,0 0 0 7px #ffd23f,0 0 34px #ffd23f}}`; document.head.appendChild(s);
};

// ---------- Claro del bosque con serrería ----------
function forest(S) {
  const clock = { value: 0 }, sun = { key: [-0.5, 0.75, 0.45], keyCol: '#fff0c8', sky: '#bcd6ee', gnd: '#6f7a5a', k: 0.78 }, B = bag(sun), F = bag({ ...sun, k: 0.9 }), R = rng(12);
  const hop = { value: 0.25 };
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(90, 30), skin(paint(1024, 341, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#58a8f0'); g.addColorStop(0.6, '#b9e4ff'); g.addColorStop(1, '#fff0c9'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (const [x, y, s] of [[120, 74, 24], [430, 50, 18], [760, 82, 26], [940, 40, 16]]) puff(c, x, y, s, '#ffffff', '#d3e3f8', 0.95);
    const hill = (y, a, col, sd) => { const q = rng(sd); c.fillStyle = col; c.beginPath(); c.moveTo(0, h); c.lineTo(0, y); for (let x = 0; x <= w; x += 64) c.quadraticCurveTo(x + 32, y - a * (0.4 + q() * 0.8), x + 64, y); c.lineTo(w, h); c.fill(); }, tr = (y, col, sd, n) => { const q = rng(sd); c.fillStyle = col; for (let i = 0; i < n; i++) { const x = q() * w, t = 34 + q() * 34; c.beginPath(); c.moveTo(x, y - t); c.lineTo(x + t * 0.3, y + 8); c.lineTo(x - t * 0.3, y + 8); c.fill(); } };
    hill(h * 0.78, 70, '#8fc6d8', 4); hill(h * 0.86, 44, '#6fb894', 9); tr(h * 0.92, '#4f9f78', 6, 70); tr(h * 0.99, '#3a8562', 7, 90);
  }), { depthWrite: false })); sky.position.set(0, 8, -22); sky.renderOrder = -5; S.add(sky);
  const fl = new THREE.Mesh(SUELO(60, 34), skin(paint(1536, 870, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5fae52'); g.addColorStop(0.5, '#86c95c'); g.addColorStop(1, '#79bf55'); c.fillStyle = g; c.fillRect(0, 0, w, h); const q = rng(3), k = w / 60, X = (x) => w / 2 + x * k, Z = (z) => h / 2 + z * k;
    for (let i = 0; i < 1500; i++) { c.fillStyle = q() < 0.5 ? 'rgba(255,255,190,.15)' : 'rgba(40,110,50,.15)'; c.beginPath(); c.ellipse(q() * w, q() * h, 4 + q() * 15, 2 + q() * 5, 0, 0, 7); c.fill(); }
    c.strokeStyle = 'rgba(40,110,50,.32)'; c.lineWidth = 2; for (let i = 0; i < 700; i++) { const x = q() * w, y = q() * h; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 3, y - 8); c.moveTo(x + 3, y); c.lineTo(x + 6, y - 7); c.stroke(); }
    const blob = (x, z, rx, rz, a, b) => { c.fillStyle = b; c.beginPath(); c.ellipse(X(x), Z(z), rx * k + 7, rz * k + 7, 0, 0, 7); c.fill(); c.fillStyle = a; c.beginPath(); c.ellipse(X(x), Z(z), rx * k, rz * k, 0, 0, 7); c.fill(); };
    c.lineCap = 'round'; for (const [lw, col] of [[3.1, '#c7a468'], [2.7, '#e2c288']]) { c.strokeStyle = col; c.lineWidth = lw * k; c.beginPath(); c.moveTo(X(-1), Z(-5)); c.bezierCurveTo(X(-1), Z(-1), X(1.4), Z(2), X(0), Z(9)); c.quadraticCurveTo(X(-1.6), Z(13), X(0.6), Z(20)); c.stroke(); }
    blob(-TX, 0.3, 4, 3.4, '#e2c288', '#c7a468'); blob(TX, 0.3, 4, 3.4, '#e2c288', '#c7a468');
    for (let i = 0; i < 420; i++) { const s = i % 2 ? 1 : -1, a = q() * 6.3, r = Math.sqrt(q()); c.fillStyle = ['rgba(255,240,200,.6)', 'rgba(168,120,66,.4)', 'rgba(255,226,160,.7)'][i % 3]; c.beginPath(); c.ellipse(X(s * TX + Math.cos(a) * r * 3.8), Z(0.3 + Math.sin(a) * r * 3.1), 3 + q() * 4, 2 + q() * 2, q() * 3, 0, 7); c.fill(); }
    for (const [lw, col] of [[2.5, '#5b9a4c'], [2.1, '#3f9fd0'], [1.5, '#5fc0e8']]) { c.strokeStyle = col; c.lineWidth = lw * k; c.beginPath(); c.moveTo(X(5.2), Z(-8.6)); c.bezierCurveTo(X(9), Z(-6), X(9), Z(-4), X(15), Z(-3)); c.lineTo(X(30), Z(-1)); c.stroke(); } c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 4; for (let i = 0; i < 7; i++) { const x = 9.4 + i * 1.6; c.beginPath(); c.moveTo(X(x), Z(-4.4 + i * 0.2)); c.quadraticCurveTo(X(x + 0.5), Z(-4.7 + i * 0.2), X(x + 1), Z(-4.3 + i * 0.2)); c.stroke(); }
  }))); S.add(fl); const gr = new THREE.Mesh(SUELO(160, 110), flat('#7fc45a', { outline: false })); gr.position.set(0, -0.03, 38); S.add(gr);
  const pine = (x, z, s) => { B.add(new THREE.CylinderGeometry(0.16, 0.24, 1.2, 7), '#8a5a3a', [x, 0.6 * s, z], s); for (let i = 0; i < 4; i++) F.add(new THREE.ConeGeometry(1.25 - i * 0.25, 1.35, 9), ['#2f9a5c', '#37a865', '#41b56e', '#4cc279'][i], [x, (1.35 + i * 0.78) * s, z], s, [0, i, 0], { low: '#1f7a4c', lk: 0.9, sw: 0.04 + i * 0.05 }); };
  for (let i = 0; i < 17; i++) { const x = -16 + i * 2 + R() * 1.2; if (Math.abs(x) < 2.6) continue; pine(x, -7.5 - R() * 6, 1.2 + R() * 0.8); } pine(-10.6, -2, 1.3); pine(10.6, -2.2, 1.4); pine(-12, 2, 1.2); pine(12.2, 1.6, 1.25);
  // Cabaña con rueda de sierra y cartel, tocones, setas, pila de leña y valla
  B.add(cbox(4.4, 2.7, 2.8, 0.08), '#c9803f', [0, 1.35, -7], 1, null, { low: '#94542a' }); for (let i = 0; i < 5; i++) B.add(cbox(4.5, 0.07, 2.9, 0.02), '#8a4c26', [0, 0.5 + i * 0.52, -7]); B.add(cbox(5.2, 0.22, 2.4, 0.06), '#e2574c', [0, 3.35, -6.15], 1, [0.52, 0, 0]).add(cbox(5.2, 0.22, 2.4, 0.06), '#c9443c', [0, 3.35, -7.85], 1, [-0.52, 0, 0]).add(cbox(1.1, 1.8, 0.14, 0.04), '#6d3b1f', [-1.2, 0.9, -5.55]).add(cbox(1.2, 0.9, 0.14, 0.04), '#fff0c0', [1.1, 1.6, -5.55], 1, null, { glow: 0.95 }).add(cbox(1.35, 0.12, 0.2, 0.03), '#fff6e2', [1.1, 1.1, -5.5]).add(cbox(0.1, 0.9, 0.18, 0.02), '#fff6e2', [1.1, 1.6, -5.5]).add(cbox(0.5, 1.4, 0.5), '#9aa0b8', [1.5, 4.1, -7.6]);
  { const s = new THREE.Shape(), n = 18; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, b = a + Math.PI / n; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 0.95, Math.sin(a) * 0.95); if (i < n) s.lineTo(Math.cos(b) * 0.74, Math.sin(b) * 0.74); } B.add(new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: false }), '#d8deec', [0, 4.35, -5.7]).add(D.ball, '#ff8a4a', [0, 4.35, -5.62], [0.2, 0.2, 0.1]); }
  for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) for (let j = 0; j < 3 - i; j++) B.add(new THREE.CylinderGeometry(0.34, 0.34, 1.7, 12), '#b9743c', [s * (8.6 + (j - (2 - i) / 2) * 0.7), 0.34 + i * 0.6, -4.2], 1, [Math.PI / 2, 0, 0]).add(new THREE.CylinderGeometry(0.29, 0.29, 1.74, 12), '#f3cf94', [s * (8.6 + (j - (2 - i) / 2) * 0.7), 0.34 + i * 0.6, -4.2], 1, [Math.PI / 2, 0, 0]); B.add(turned([[0, 0], [0.5, 0], [0.42, 0.5], [0, 0.5]], 14), '#a5643a', [s * 8.9, 0, 2.6]).add(new THREE.CylinderGeometry(0.4, 0.4, 0.03, 14), '#f3cf94', [s * 8.9, 0.51, 2.6]); for (let i = 0; i < 3; i++) B.add(D.pole, '#fff3df', [s * (7.2 + i * 0.5), 0.12, 3.3 - i * 0.7], [0.07, 0.24, 0.07]).add(new THREE.SphereGeometry(1, 10, 6, 0, 7, 0, Math.PI / 2), i % 2 ? '#ffb020' : '#ff4b5c', [s * (7.2 + i * 0.5), 0.22, 3.3 - i * 0.7], [0.2, 0.18, 0.2]); }
  for (let i = 0; i < 90; i++) { const x = (R() - 0.5) * 26, z = -5.5 + R() * 11; if (Math.abs(Math.abs(x) - TX) < 4 && Math.abs(z) < 3.6) continue; F.add(D.dot, ['#ffffff', '#ffd23f', '#ff9fc0'][i % 3], [x, 0.16, z], 0.1); F.add(D.cone, '#5cb04a', [x + 0.2, 0.12, z], [0.05, 0.3, 0.05], null, { sw: 0.1 }); }
  // Cinta de rodillos de cada pareja: el tronco avanza por ella según se corta
  for (const s of [-1, 1]) {
    const x = s * TX; for (const q of [-1, 1]) { B.add(cbox(0.16, 0.24, 4.5, 0.04), '#9c6a44', [x + q * 0.86, 0.42, -2.55], 1, null, { low: '#6d3b1f' }).add(cbox(0.2, 0.05, 4.5, 0.02), '#d8b07a', [x + q * 0.86, 0.56, -2.55]); for (const z of [-4.5, -2.5, -0.5]) B.add(cbox(0.2, 0.44, 0.2, 0.04), '#7a4a2c', [x + q * 0.86, 0.2, z]).add(D.dot, '#c6cfe2', [x + q * 0.97, 0.42, z], 0.06); }
    for (let i = 0; i < 8; i++) B.add(D.cyl, '#b7c0d6', [x, 0.34, -4.5 + i * 0.56], [0.12, 1.6, 0.12], [0, 0, Math.PI / 2]);
    B.add(cbox(0.5, 0.34, 0.12, 0.05), '#fff0c0', [x + s * 1.2, 0.95, -4.6]).add(D.pole, '#7a4a2c', [x + s * 1.2, 0.4, -4.65], [0.05, 0.9, 0.05]);
    // Tarima de tablas con el borde del color del equipo
    for (let i = 0; i < 10; i++) B.add(cbox(0.72, 0.1, 2.5, 0.03), ['#d9a765', '#cf9a58', '#e2b375'][(i * 2 + (s > 0 ? 1 : 0)) % 3], [x - 3.3 + i * 0.733, -0.035, 0.45]); for (const z of [-0.82, 1.72]) B.add(cbox(7.6, 0.16, 0.14, 0.04), s < 0 ? '#3f8cff' : '#ff3d7f', [x, 0, z]); for (const q of [-1, 1]) B.add(cbox(0.14, 0.16, 2.66, 0.04), s < 0 ? '#3f8cff' : '#ff3d7f', [x + q * 3.76, 0, 0.45]);
    // Tablones apilados, barril, cesto, hacha clavada y farol
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) B.add(cbox(2.3, 0.13, 0.44, 0.03), ['#f0c98c', '#e4b776', '#f6d59c'][(i + j) % 3], [s * 11.4, 0.08 + i * 0.17, 0.2 + j * 0.48 + (i % 2) * 0.06], 1, [0, (i % 2) * 0.05, 0]);
    B.add(turned([[0, 0], [0.4, 0], [0.5, 0.42], [0.4, 0.84], [0.34, 0.84], [0.34, 0.78], [0, 0.78]], 14), '#b5683a', [s * 9.9, 0, -2.5], 1, null, { low: '#7a3f22' }).add(D.ring, '#8f97ad', [s * 9.9, 0.2, -2.5], [0.46, 0.46, 0.5], [Math.PI / 2, 0, 0]).add(D.ring, '#8f97ad', [s * 9.9, 0.64, -2.5], [0.46, 0.46, 0.5], [Math.PI / 2, 0, 0]);
    B.add(cbox(0.09, 1.1, 0.12, 0.03), '#e2b375', [s * 9.05, 0.98, 2.6], 1, [0, 0, s * 0.62]).add(cbox(0.5, 0.3, 0.09, 0.03), '#d4dbea', [s * 8.78, 0.6, 2.6], 1, [0, 0, s * 0.62]).add(cbox(0.14, 0.32, 0.13, 0.02), '#ff5f6e', [s * 8.86, 0.66, 2.6], 1, [0, 0, s * 0.62]);
    B.add(D.pole, '#7a4a2c', [s * 8.3, 1.7, -2.9], [0.09, 3.4, 0.09]).add(cbox(0.9, 0.1, 0.1), '#7a4a2c', [s * 8, 3.3, -2.9]).add(turned([[0, -0.3], [0.17, -0.26], [0.22, 0], [0.14, 0.26], [0, 0.3]], 8), '#ffd98a', [s * 7.65, 2.95, -2.9], 1, null, { glow: 1 }).add(D.cone, '#c9443c', [s * 7.65, 3.28, -2.9], [0.24, 0.16, 0.24]);
    for (const [x2, z2, r, sd] of [[13.4, -1.4, 0.8, 4], [12.6, 3.4, 0.6, 9], [7.4, 4.6, 0.36, 3], [10.4, 4.4, 0.5, 6]]) B.add(lump(sd, 1, 0.3), '#a9b0c4', [s * x2, r * 0.3, z2], [r, r * 0.66, r * 0.84], null, { low: '#6f7690' }); for (const [x2, z2, r] of [[12, -3.4, 0.9], [14.4, 1.2, 1], [6.6, -5.4, 0.7]]) F.add(lump(5, 1, 0.24), '#4cb26a', [s * x2, r * 0.45, z2], [r, r * 0.74, r * 0.8], null, { low: '#24794a', sw: 0.03 });
    // Valla de atrás, con el público detrás
    for (let i = 0; i < 6; i++) { const fx = 5.9 + i * 1.2; B.add(cbox(0.16, 0.84, 0.14, 0.04), '#e9c793', [s * fx, 0.4, -4.1]); if (i < 5) B.add(cbox(1.2, 0.12, 0.08, 0.02), '#f6dcae', [s * (fx + 0.6), 0.6, -4.1]).add(cbox(1.2, 0.12, 0.08, 0.02), '#f6dcae', [s * (fx + 0.6), 0.3, -4.1]); }
  }
  // Primer plano: tocones, setas y helechos junto al camino
  for (const [x, z, k] of [[-2.6, 4.9, 0.7], [3, 5.4, 0.85], [-8.8, 5.6, 0.9], [9.6, 6, 0.8]]) B.add(turned([[0, 0], [0.62, 0], [0.5, 0.16], [0.44, 0.5], [0, 0.5]], 14), '#a5643a', [x, 0, z], k, null, { low: '#6d3b1f' }).add(new THREE.CylinderGeometry(0.43, 0.43, 0.03, 14), '#f6d59c', [x, 0.51 * k, z], k).add(D.pole, '#fff3df', [x + 0.7 * k, 0.12, z + 0.2], [0.06, 0.24, 0.06]).add(new THREE.SphereGeometry(1, 10, 6, 0, 7, 0, Math.PI / 2), '#ff4b5c', [x + 0.7 * k, 0.22, z + 0.2], [0.19, 0.17, 0.19]).add(D.dot, '#ffffff', [x + 0.76 * k, 0.36, z + 0.28], 0.035);
  for (const [x, z] of [[-1.7, 3.9], [1.9, 4.3], [-5.6, 5.7], [5.4, 6.2], [-11.4, 4.6], [12, 5.2], [-3.6, 6.6], [7.6, 6.4], [-6.4, 8.6], [4.6, 9], [-2.8, 10.4], [8.8, 10], [-9.6, 11.4], [3, 12.4]]) for (let i = 0; i < 6; i++) F.add(D.cone, i % 2 ? '#3f9f52' : '#58b85e', [x + Math.cos(i) * 0.16, 0.24, z + Math.sin(i) * 0.16], [0.06, 0.62, 0.06], [Math.sin(i) * 0.7, 0, -Math.cos(i) * 0.7], { sw: 0.12 });
  for (const [x, z, k, n] of [[-5.4, 9.8, 1, 4], [6.4, 11.4, 1.15, 7], [-10.4, 8.4, 1.1, 5], [11.4, 8.6, 1, 8], [-2.4, 13.6, 1.2, 9], [2.6, 8.6, 0.55, 3]]) F.add(lump(n, 1, 0.24), '#4cb26a', [x, 0.42 * k, z], [k, 0.72 * k, 0.8 * k], null, { low: '#24794a', sw: 0.03 }).add(D.dot, '#ff9fc0', [x + 0.3 * k, 0.95 * k, z + 0.5 * k], 0.1).add(D.dot, '#ffffff', [x - 0.36 * k, 0.8 * k, z + 0.6 * k], 0.09);
  // Banderines de poste a poste y rayos de sol
  { const P = []; for (let i = 0; i <= 26; i++) { const u = i / 26, x = lerp(-8.3, 8.3, u); P.push([x, 3.36 - Math.sin(u * Math.PI) * 0.8, -2.9]); if (i % 2) F.add(D.cone, ['#ff3d7f', '#ffd23f', '#3f8cff', '#2fcf76', '#ff8a2a'][(i >> 1) % 5], [x, P[i][1] - 0.2, -2.9], [0.17, 0.38, 0.03], [Math.PI, 0, 0], { sw: 0.08 }); } B.add(tube(P, 0.025, 40, 5), '#fff6e2'); }
  S.add(beams([[[-7, 12, -9], [-3.4, 0, 0.6], 0.5, 1.9, '#fff0b0', 0.07], [[-1, 13, -10], [4.6, 0, 0.8], 0.5, 2.1, '#fff0b0', 0.06], [[-12, 11, -8], [-9, 0, -1], 0.4, 1.3, '#fff0b0', 0.06]]));
  // Público de peluche detrás de la valla
  const at = [], q0 = rng(21); for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, r = i >> 1, x = s * (5.8 + (r % 7) * 0.98 + (r > 6 ? 0.5 : 0) + q0() * 0.16), z = r > 6 ? -5.6 : -4.75; at.push([x, r > 6 ? 0.34 : 0, z, -x * 0.05, 0.92 + q0() * 0.16, FUR[i % FUR.length]]); } for (const m of crowd(clock, hop, at, { sky: '#d2e4f2', gnd: '#7a8a5a', k: 0.7 })) S.add(m);
  // Noria del molino, girando en el arroyo
  const wheel = new THREE.Group(), W = bag(sun); for (const z of [-0.34, 0.34]) W.add(new THREE.TorusGeometry(1.15, 0.09, 7, 22), '#8a5a3a', [0, 0, z]); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; W.add(cbox(0.11, 2.2, 0.08, 0.02), '#a5703f', [0, 0, i % 2 ? 0.34 : -0.34], 1, [0, 0, a]).add(cbox(0.5, 0.07, 0.8, 0.02), '#c98a4c', [Math.cos(a) * 1.18, Math.sin(a) * 1.18, 0], 1, [0, 0, a]); } W.add(D.cyl, '#6d3b1f', [0, 0, 0], [0.16, 1.1, 0.16], [Math.PI / 2, 0, 0]); wheel.add(W.mesh({ ink: 0.0025 })); wheel.position.set(3.7, 1.05, -6.1); S.add(wheel);
  // Sierra del tejado y humo de la chimenea
  const smk = [0, 1, 2, 3].map((i) => { const m = new THREE.Mesh(D.ball, noInk(new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false }))); m.userData.o = i / 4; S.add(m); return m; });
  S.add(B.mesh({ ink: 0.0028 }), F.mesh({ sway: clock, amp: 0.2, ink: 0.0022 })); S.add(motes(clock, { n: 34, box: [-10, 10, 0.4, 5, -6, 4], vel: [0.3, -0.12, 0], size: [0.04, 0.08], cols: ['#fff3b0', '#ffffff', '#c9f0a0'], leaf: true, glow: false, alpha: 0.8 })); S.add(motes(clock, { n: 30, box: [-9, 9, 0.2, 4, -3, 3], size: [0.02, 0.05], cols: ['#fff1b8'], alpha: 0.55 }));
  return { hop, step(t) { clock.value = t; wheel.rotation.z = t * 0.8; for (const m of smk) { const u = (t * 0.22 + m.userData.o) % 1; m.position.set(1.5 + u * u * 1.2, 4.9 + u * 2.4, -7.6); m.scale.setScalar(0.22 + u * 0.55); m.material.opacity = 0.5 * (1 - u); } } };
}
// Corteza de un trozo (la luz va pintada: el centro de la imagen es lo de arriba) y anillos de la cara
const texs = new Map();
const tex = (k, f) => { if (!texs.has(k)) { const t = f(); t.userData = { keep: 1 }; texs.set(k, noInk(new THREE.MeshBasicMaterial({ map: t }))); } return texs.get(k); };
const corteza = (o, v) => tex(`c${o}${v}`, () => paint(512, 96, (c, w, h) => {
  const g = c.createLinearGradient(0, 0, w, 0), C = o ? ['#8a5200', '#d98e0a', '#ffd23f', '#fff6b0'] : ['#4a2816', '#7d4626', '#b9743c', '#dd9c5c']; g.addColorStop(0, C[0]); g.addColorStop(0.22, C[1]); g.addColorStop(0.4, C[2]); g.addColorStop(0.5, C[3]); g.addColorStop(0.62, C[2]); g.addColorStop(0.8, C[1]); g.addColorStop(1, C[0]); c.fillStyle = g; c.fillRect(0, 0, w, h);
  const R = rng(11 + v * 7 + (o ? 50 : 0)); for (let i = 0; i < 74; i++) { const x = R() * w, y = R() * h, l = 14 + R() * 40; c.strokeStyle = o ? (i % 3 ? 'rgba(160,92,0,.42)' : 'rgba(255,255,220,.8)') : i % 3 ? 'rgba(58,28,12,.5)' : 'rgba(255,214,160,.4)'; c.lineWidth = 2 + R() * 3; c.beginPath(); c.moveTo(x, y - l / 2); c.quadraticCurveTo(x + R() * 10 - 5, y, x, y + l / 2); c.stroke(); }
  if (!o && v % 3 === 1) { c.fillStyle = '#5a2f18'; c.beginPath(); c.ellipse(w * 0.46, h * 0.5, 17, 13, 0, 0, 7); c.fill(); c.fillStyle = '#d9a062'; c.beginPath(); c.ellipse(w * 0.46, h * 0.5, 11, 8, 0, 0, 7); c.fill(); c.strokeStyle = '#8a5230'; c.lineWidth = 2; c.beginPath(); c.ellipse(w * 0.46, h * 0.5, 6, 4, 0, 0, 7); c.stroke(); }
  if (o) { c.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < 7; i++) { const x = w * (0.3 + R() * 0.4), y = R() * h, r = 5 + R() * 5; c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r * 0.25, y - r * 0.25); c.lineTo(x + r, y); c.lineTo(x + r * 0.25, y + r * 0.25); c.lineTo(x, y + r); c.lineTo(x - r * 0.25, y + r * 0.25); c.lineTo(x - r, y); c.lineTo(x - r * 0.25, y - r * 0.25); c.fill(); } }
  c.fillStyle = o ? '#8a5200' : '#3a1c0c'; c.fillRect(0, 0, w, 5); c.fillRect(0, h - 5, w, 5);
}));
const anillos = (o) => tex(`a${o}`, () => paint(192, 192, (c) => { c.fillStyle = o ? '#ffe27a' : '#f8dba6'; c.fillRect(0, 0, 192, 192); const g = c.createRadialGradient(80, 70, 8, 96, 96, 110); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(150,80,20,.26)'); c.fillStyle = g; c.fillRect(0, 0, 192, 192); c.strokeStyle = o ? '#e09a12' : '#c98f52'; for (let r = 7; r < 94; r += 11) { c.lineWidth = r % 3 ? 4 : 2.4; c.beginPath(); c.ellipse(96 + (r % 4), 96, r, r * 0.95, 0.3, 0, 7); c.stroke(); } c.strokeStyle = o ? 'rgba(170,100,0,.6)' : 'rgba(120,70,30,.55)'; c.lineWidth = 3; for (const a of [0.5, 2.3, 4.4]) { c.beginPath(); c.moveTo(96 + Math.cos(a) * 18, 96 + Math.sin(a) * 18); c.lineTo(96 + Math.cos(a + 0.1) * 60, 96 + Math.sin(a + 0.1) * 60); c.stroke(); } }));

export async function play(stage, info) {
  css(); estilo(); texs.clear();
  const { pl, teams, mg } = info, S = stage.scene, ORO = mg.vr === 1, lvl = [0, 2].includes(mg.lv) ? mg.lv : 1, lvOf = (p) => (!p.bot || p.away ? 1 : lvl), UN = ORO ? ['punto', 'puntos'] : ['trozo', 'trozos'], uni = (n) => `${n} ${n === 1 ? UN[0] : UN[1]}`;
  S.background = new THREE.Color('#bfe6ff'); for (const l of S.children) if (l.isDirectionalLight) l.color.set('#fff1cf'); else if (l.isHemisphereLight) { l.color.set('#f4fbff'); l.groundColor.set('#8a9a78'); }
  const world = new THREE.Group(); S.add(world); const set = forest(world), splat = splats(stage);
  // El tronco: la misma tanda de trozos para las dos parejas. En la sorpresa, madera y oro a ratos (de uno a tres seguidos)
  const order = []; let O0 = false; while (order.length < 80) { const n = O0 ? 1 + Math.floor(Math.random() * 2) : 1 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) order.push(ORO && O0 ? 1 : 0); O0 = !O0; }
  const byPid = new Map(), segG = new THREE.CylinderGeometry(RT, RT, TH, 30, 1, true).rotateX(Math.PI / 2), hullG = new THREE.CylinderGeometry(RT + 0.035, RT + 0.035, TH + 0.05, 24).rotateX(Math.PI / 2), hullM = noInk(new THREE.MeshBasicMaterial({ color: '#1d1b3a', side: THREE.BackSide })), endG = new THREE.CircleGeometry(RT, 30), haloG = glows([[0, 0, 0, 3.6, 3.6, '#ffc21f', 0.55]]).geometry, haloM = glows([[0, 0, 0, 1, 1, '#fff']]).material;
  const mkSeg = (n) => { const o = order[n % order.length], m = new THREE.Group(), f = new THREE.Mesh(endG, anillos(o)); f.position.z = TH / 2 + 0.004; m.add(new THREE.Mesh(hullG, hullM), new THREE.Mesh(segG, corteza(o, n % 4)), f); if (o) { const h = new THREE.Mesh(haloG, haloM); h.position.z = TH / 2 + 0.02; m.add(h); } m.userData.o = o; return m; };
  const starG = new THREE.Group(); for (let k = 0; k < 3; k++) starG.add(mesh(G.sphere, flat('#ffd23f'), [Math.cos(k * 2.09) * 0.46, 0, Math.sin(k * 2.09) * 0.46], 0.09));
  const ringG = new THREE.RingGeometry(0.72, 0.94, 34).rotateX(-Math.PI / 2);
  const saws = teams.map((tm, ti) => {
    const g = new THREE.Group(), cx = ti ? TX : -TX; g.position.set(cx, 0, 0); world.add(g);
    // Sierra: hoja con dientes, reflejo y dos mangos torneados
    const saw = new THREE.Group(), sh = new THREE.Shape(); sh.moveTo(-1.95, 0.24); sh.quadraticCurveTo(0, 0.42, 1.95, 0.24); sh.lineTo(1.95, -0.04); for (let i = 0; i < 26; i++) { const x = 1.95 - (i * 3.9) / 26; sh.lineTo(x - 0.075, -0.22 - 0.05 * Math.cos((x / 1.95) * 1.5)); sh.lineTo(x - 0.15, -0.04); } sh.lineTo(-1.95, 0.24);
    saw.add(new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false }), toon('#dfe5f2'))); const hs = new THREE.Shape(); hs.moveTo(-1.7, 0.16); hs.quadraticCurveTo(0, 0.31, 1.7, 0.16); hs.quadraticCurveTo(0, 0.2, -1.7, 0.16); const hl = new THREE.Mesh(new THREE.ShapeGeometry(hs), flat('#ffffff', { outline: false })); hl.position.z = 0.056; saw.add(hl);
    for (const s of [-1, 1]) saw.add(mesh(G.cyl, toon(tm.col), [s * 2.03, 0.4, 0.02], [0.1, 0.66, 0.1]), mesh(G.sphere, toon('#ffd23f'), [s * 2.03, 0.76, 0.02], 0.13), mesh(G.cyl, toon('#8f97ad'), [s * 1.95, 0.1, 0.02], [0.13, 0.12, 0.13])); g.add(saw);
    const log = new THREE.Group(); log.position.set(0, LY, 0); g.add(log);
    const cut = new THREE.Mesh(new THREE.BufferGeometry(), noInk(new THREE.MeshBasicMaterial({ color: '#2a140a', side: THREE.DoubleSide }))); cut.position.set(0, LY, 0.03); g.add(cut);
    const dust = mesh(G.sphere, toon('#f3d49a'), [0, 0.02, 0.35], [0.01, 0.01, 0.01]); g.add(dust);
    const T = { ti, tm, g, saw, log, cut, dust, cx, n: 0, done: 0, p: 0, shown: 0, segs: [], falls: [], pile: [], sx: 0, tx: 0, k: ti, t0: 0, hold: null, until: 0, ev: 0, q: -1, qk: 0, gen: 0, bien: 0, mal: 0, slide: 0, dz: 0, bot: null };
    T.row = tm.ids.map((id, k) => { const p = pl.find((q) => q.id === id), a = buildAnimal(p), s = k ? 1 : -1; a.scale.setScalar(0.94); a.position.set(s * 2.7, 0.02, 0.1); a.rotation.y = -s * 1.18; const tag = nameTag(p.nm, p.co, 0.5); tag.position.set(0, 2.35, 0); a.add(tag); const st = starG.clone(); st.position.y = 1.95; st.visible = false; a.add(st); const ring = new THREE.Mesh(ringG, noInk(new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, depthWrite: false }))); ring.position.set(s * 2.7, 0.05, 0.1); g.add(a, ring); byPid.set(id, [T, k]); return { p, a, s, st, ring, stun: 0, joy: 0, niv: 0, rg: 0, pre: -1, seq: undefined }; });
    // Barra con la flecha y tira de trozos que vienen
    T.bar = document.createElement('div'); T.bar.className = 'srb'; T.bar.innerHTML = '<b></b><div class="z"></div><u></u><s></s>'; T.txt = T.bar.querySelector('b'); T.nub = T.bar.querySelector('u'); T.arr = T.bar.querySelector('s');
    T.tira = document.createElement('div'); T.tira.className = 'srt'; T.tira.style.left = ti ? '75%' : '25%'; T.tira.style.setProperty('--c', tm.col); T.tira.innerHTML = '<em></em><i></i><i></i><i></i><i></i><i></i>'; stage.el.insertBefore(T.tira, stage.hud); stage.el.insertBefore(T.bar, stage.hud);
    return T;
  });
  const pinta = (T) => { T.tira.querySelector('em').textContent = `${Math.round(T.p * 100)}%`; T.tira.style.setProperty('--p', `${T.p * 100}%`); T.tira.querySelector('em').classList.toggle('o', !!order[T.n % order.length]); T.tira.querySelectorAll('i').forEach((e, i) => e.classList.toggle('o', !!order[(T.n + 1 + i) % order.length])); };
  // La ranura del corte: el trozo de disco que queda por encima de la hoja
  const ranura = (T) => { const y = RT - 2 * RT * Math.min(1, T.p); T.cut.geometry.dispose(); T.cut.visible = T.p > 0.01; if (!T.cut.visible) return; const a = Math.asin(clamp(y / RT, -1, 1)), s = new THREE.Shape(); s.absarc(0, 0, RT + 0.012, a, Math.PI - a, false); T.cut.geometry = new THREE.ShapeGeometry(s, 24); };
  const monta = (T) => { while (T.segs.length < NV) { const m = mkSeg(T.n + T.segs.length); T.log.add(m); T.segs.push(m); } T.segs.forEach((m, i) => m.position.set(0, 0, TH / 2 - i * TH - (i ? 0 : -0.06))); T.p = 0; T.shown = 0; ranura(T); pinta(T); };
  let VW = 0; stage.onResize = (asp) => { const k = clamp(1.78 / asp, 1, 3.3); stage.setCam(new THREE.Vector3(0, 1.5 + 4.4 * k, 13.9 * k), new THREE.Vector3(0, 1.62, -0.9)); VW = 0; }; stage.onResize((stage.w || innerWidth) / (stage.h || innerHeight));
  // ---------- Estado ----------
  let phase = 'intro', prac = false, go = false, T0 = 0, hudK = '', beep = 9, endL = 0, shake = 0; const rd = Math.round;
  const tNow = () => (go ? (nowMs() - T0) / 1000 : 0), // Velocidad de cada persona (niv: 0 es la inicial, ×1; 1 es el tope, ×VMAX): sube con cada genial y baja con los fallos
  sweep = (r) => SW / (1 + (VMAX - 1) * r.niv), sube = (r, q) => { r.niv = clamp(r.niv + (q === 2 ? 0.15 : q === 1 ? (r.pre === 2 ? -0.1 : 0.05) : -0.3), 0, 1); r.rg = q === 2 ? r.rg + 1 : 0; r.pre = q; }, live = liveSender(info, 'si', 100);
  // Dónde está la flecha (0 a 1) a una hora: va de izquierda a derecha y vuelve
  const posAt = (T, ta) => { const u = Math.max(0, (ta - T.t0) / T.sw) % 2; return u < 1 ? u : 2 - u; };
  const sendLive = (force) => live({ ph: phase, left: Math.max(0, Math.ceil(TIME - tNow())), tm: saws.map((T) => [T.done, go && T.hold === null ? T.k : -1, T.ev, T.q, T.qk, rd(T.p * 100)]) }, force);
  const drawHud = () => { const left = phase === 'go' ? Math.max(0, Math.ceil(TIME - tNow())) : phase === 'end' ? endL : TIME, key = `${left}|${saws.map((T) => T.done)}|${phase}|${prac}`; if (key === hudK) return; hudK = key; const v = saws.map((T) => T.done), mx = Math.max(...v); scoreHud(stage, info, v.map(uni), `<div class="sc clock${!prac && phase === 'go' && left <= 10 ? ' hurry' : ''}">${prac ? 'Ensayo' : `${left} s`}</div>`, mx ? v.map((x, i) => (x === mx ? i : -1)) : []); };
  if (MGDBG.dbg) MGDBG.dbg.sierra = { sum: () => saws.map((T) => `${T.done}.${rd(T.p * 10)}(g${T.gen} b${T.bien} m${T.mal})`).join('-'), saws, order, phase: () => phase, secs: tNow, posAt, golpe: (T, ta) => golpe(T, T.k, ta) };
  const turno = (T, k, t0) => { T.k = k; T.t0 = t0; T.sw = sweep(T.row[k]); T.bar.style.setProperty('--h', clamp(T.row[k].niv, 0, 1).toFixed(2)); T.bar.dataset.v = Math.min(3, Math.floor(T.row[k].niv * 3.4)); T.hold = null; T.bot = null; T.bar.className = 'srb on'; T.txt.textContent = ''; };
  // Un toque: jugador k (0 izquierda, 1 derecha) a la hora ta del reloj común
  function golpe(T, k, ta) {
    if (!go || phase === 'end' || T.hold !== null || k !== T.k || ta < T.t0 + 40) return;
    const n = nowMs(), x = posAt(T, ta), d = Math.abs(x - 0.5) * 2, q = d <= GEN + 0.012 ? 2 : d <= BIEN + 0.012 ? 1 : 0, r = T.row[k], dir = k ? 1 : -1;
    T.hold = x; T.ev++; T.q = q; T.qk = k; T.bar.className = 'srb on'; void T.bar.offsetWidth; T.bar.className = `srb on pop r${q}`; T.txt.textContent = ['¡Mal!', 'Bien · 10 %', '¡Genial! · 20 %'][q]; T[['mal', 'bien', 'gen'][q]]++; sube(r, q);
    if (!q) { r.stun = 0.75; T.until = n + 780; sfx.kbonk(); tone(170, 0.2, 'sawtooth', 0.06, 0, -60); splat(T.cx, T.saw.position.y, 0.3, '#ffd23f', 4, 0.7); sendLive(true); return; }
    T.until = n + 380; T.tx = dir * (q === 2 ? 1 : 0.74); T.p = Math.min(1, rd((T.p + CORTE[q]) * 100) / 100); r.joy = q === 2 ? 0.5 : 0; set.hop.value = Math.min(1, set.hop.value + 0.15 * q); T.tira.classList.remove('pop'); void T.tira.offsetWidth; T.tira.classList.add('pop'); pinta(T);
    hiss(0.24, 0.09 + 0.04 * q, 'bandpass', k ? 1500 : 1150, 0, k ? 900 : 1900); const o = order[T.n % order.length]; for (const s of [-1, 1]) splat(T.cx + s * 0.7, T.saw.position.y - 0.1, 0.25, o ? '#ffe06a' : '#f6d59c', 5 + q * 3, 0.8); if (q === 2) { shake = 0.22; sfx.good(); splat(T.cx + dir * 0.4, T.saw.position.y + 0.3, 0.4, '#7dffb0', 6, 0.9); } else sfx.pop();
    if (T.p >= 0.999) { T.until += 420; T.caer = 0.24; } sendLive(true);
  }
  function trozo(T) {
    const m = T.segs.shift(), o = m.userData.o; T.done += o ? 2 : 1; T.n++; const i = T.pile.length; T.falls.push({ m, t: 0, i }); T.pile.push(m); T.g.attach(m); T.slide = TH; monta(T); sfx.kpop(); shake = 0.3; set.hop.value = 1;
    const bi = T.txt; bi.textContent = o ? '¡Dorado! +2' : '¡Trozo! +1'; T.bar.className = 'srb on'; void T.bar.offsetWidth; T.bar.className = `srb on pop r${o ? 1 : 2}`; if (o) { sfx.kgold(); confetti(stage, new THREE.Vector3(T.cx, 2, 1), 22, 0.6); } splat(T.cx, 1.2, 0.8, o ? '#ffd23f' : '#e2b375', 12, 0.9); drawHud(); sendLive(true);
  }
  info.input = (pid, mi) => { const q = byPid.get(pid); if (!q || !mi || mi.k !== 'si' || q[0].row[q[1]].p.bot) return; const r = q[0].row[q[1]], s = Number(mi.s) || 0; if (r.seq !== undefined && s <= r.seq) return; r.seq = s; const n = nowMs(), t = Number(mi.t) || 0; golpe(q[0], q[1], t > 0 ? clamp(t, n - 700, n + 30) : n - 70); };
  info.onSeat = (pid) => { const q = byPid.get(pid); if (q) { q[0].row[q[1]].seq = undefined; q[0].bot = null; } };
  // Bot: apunta al centro en la primera o la segunda pasada, con el error de su nivel
  function bots(T, n) { const p = T.row[T.k].p; if (!p.bot || T.hold !== null) return; const L = lvOf(p); if (!T.bot) { let v = 0.5; while (T.sw * v < 420) v++; if (Math.random() < [0.45, 0.25, 0.12][L]) v++; T.bot = T.t0 + T.sw * v + clamp(gauss() * [205, 115, 66][L], -0.7 * T.sw, 0.7 * T.sw); } if (n >= T.bot) golpe(T, T.k, T.bot); }
  const limpia = () => saws.forEach((T) => { for (const m of [...T.segs, ...T.pile]) m.removeFromParent(); Object.assign(T, { n: 0, done: 0, p: 0, shown: 0, segs: [], falls: [], pile: [], tx: 0, sx: 0, gen: 0, bien: 0, mal: 0, slide: 0, caer: 0, hold: null, dz: 0 }); T.bar.className = 'srb'; T.row.forEach((r) => { r.stun = r.joy = r.niv = r.rg = 0; r.pre = -1; }); T.dust.scale.set(0.01, 0.01, 0.01); monta(T); });
  // ---------- Dibujo ----------
  let lastR = 0; const V = new THREE.Vector3(), cam0 = new THREE.Vector3();
  const coloca = (T) => { const w = stage.w || 1, h = stage.h || 1, r = T.row[T.k], bw = clamp(w * 0.21, 142, 330); if (VW !== bw) { VW = bw; for (const q of saws) q.bar.style.setProperty('--w', `${bw}px`); } V.set(T.cx + r.s * 2.7, 2.72, 0.1).project(stage.camera); const px = ((V.x + 1) / 2) * w, py = ((1 - V.y) / 2) * h, a = T.ti ? w / 2 : 0, x = clamp(px, a + bw / 2 + 6, a + w / 2 - bw / 2 - 6); T.bar.style.transform = `translate(${(x - bw / 2).toFixed(1)}px,${(py - clamp(h * 0.082, 42, 84)).toFixed(1)}px)`; T.arr.style.left = `${clamp(px - x + bw / 2, 14, bw - 14).toFixed(1)}px`; return bw; };
  stage.frame = (dt, t) => {
    const now = performance.now(); if (lastR) dt = clamp((now - lastR) / 1000, 0.001, 0.25); lastR = now; set.step(t); set.hop.value = Math.max(phase === 'end' ? 1 : 0.22, set.hop.value - dt * 0.5); const n = nowMs();
    shake = Math.max(0, shake - dt); world.position.set(shake ? Math.sin(t * 70) * shake * 0.12 : 0, shake ? Math.cos(t * 57) * shake * 0.1 : 0, 0);
    for (const T of saws) {
      if (go && phase !== 'end') { if (T.caer > 0) { T.caer -= dt; if (T.caer <= 0) trozo(T); } if (T.hold !== null && n >= T.until) turno(T, 1 - T.k, T.until); bots(T, n); if (T.hold === null && n - T.t0 > MAX) golpe(T, T.k, T.t0 + 60); }
      if (go) { const bw = coloca(T), x = T.hold ?? posAt(T, n); T.nub.style.transform = `translateX(${(4 + x * (bw - 8)).toFixed(1)}px)`; }
      const mal = T.row[0].stun > 0 || T.row[1].stun > 0; T.sx += (T.tx - T.sx) * Math.min(1, dt * 11); T.shown += (T.p - T.shown) * Math.min(1, dt * 12); if (Math.abs(T.shown - T.p) < 0.03 && T.rp !== T.p) { T.rp = T.p; ranura(T); } T.slide = Math.max(0, T.slide - dt * 2.4); T.log.position.z = -T.slide; T.dz = T.p > 0.7 && T.segs[0] ? (T.p - 0.7) * 0.3 : 0; if (T.segs[0]) T.segs[0].rotation.x = T.dz;
      const y = LY + RT - 2 * RT * T.shown + 0.12; T.saw.position.set(T.sx + (mal ? Math.sin(t * 60) * 0.05 : 0), lerp(T.saw.position.y, y, Math.min(1, dt * 12)), 0.01); T.saw.rotation.z = mal ? Math.sin(t * 40) * 0.05 : T.sx * 0.035; { const s = clamp((T.done * 0.12 + T.p * 0.1) * 0.9, 0.01, 1.1); T.dust.scale.set(s, s * 0.32, s * 0.7); }
      T.row.forEach((r, k) => {
        const u = r.a.userData, my = go && phase !== 'end' && T.hold === null && T.k === k; r.stun = Math.max(0, r.stun - dt); r.joy = Math.max(0, r.joy - dt); animateAnimal(r.a, t, 0, phase === 'end' && T.win ? 2 : 0, 0); r.st.visible = r.stun > 0; r.st.rotation.y = t * 8; r.ring.visible = my; r.ring.material.opacity = 0.6 + 0.35 * Math.sin(t * 9); r.ring.scale.setScalar(1 + 0.06 * Math.sin(t * 9));
        if (phase === 'end') { u.rig.rotation.x = 0; u.arms[0].rotation.x = u.arms[1].rotation.x = 0; r.a.rotation.set(0, lerp(r.a.rotation.y, 0, dt * 5), 0); return; }
        const ex = r.s * T.sx; u.rig.rotation.x = -0.02 - 0.32 * ex; r.a.position.x = r.s * 2.7 + T.sx * 0.35; r.a.rotation.z = r.stun > 0 ? Math.sin(t * 17) * 0.14 : 0; for (const i of [0, 1]) { u.arms[i].rotation.x = -1.35 + 0.35 * ex; u.arms[i].rotation.z = (i ? -1 : 1) * 0.16; } u.rig.position.y = r.joy > 0 ? Math.sin((r.joy / 0.5) * Math.PI) * 0.4 : my ? Math.abs(Math.sin(t * 6)) * 0.07 : 0;
      });
      // Trozos cortados: caen rodando y se apilan delante
      for (const l of T.falls) { l.t += dt; const u = Math.min(1, l.t / 0.8), col = l.i % 6, row = Math.floor(l.i / 6), gx = -2 + col * 0.8 + (row % 2) * 0.4, gy = 0.4 + row * 0.7, gz = 2.55; if (!l.f) l.f = l.m.position.clone(); l.m.position.set(lerp(l.f.x, gx, u), lerp(l.f.y, gy, u * u) + Math.sin(u * Math.PI) * 0.55, lerp(l.f.z, gz - row * 0.1, u)); l.m.rotation.set(0, 0, -u * 6.28 * Math.sign(gx || 1)); l.m.scale.setScalar(lerp(1, 0.44, u)); if (u >= 1) { l.end = 1; sfx.stamp(); splat(T.cx + gx, 0.1, gz, '#e2c288', 4, 0.6); } } T.falls = T.falls.filter((l) => !l.end);
    }
    stepFx(stage, dt); drawHud(); if (phase === 'go' && !prac) { const l = Math.ceil(TIME - tNow()); if (l <= 5 && l > 0 && l < beep) { beep = l; sfx.count(); } }
  };
  // ---------- Partida ----------
  const start = () => { go = true; T0 = nowMs(); saws.forEach((T, i) => turno(T, i ? 1 : 0, T0 + 500)); };
  limpia(); drawHud(); stage.big(ORO ? '¡Tronco legendario!' : 'Sierra de dos', 'pop'); stage.sub(ORO ? '¡Los trozos de madera dorada valen el doble!' : 'Por turnos: parad la flecha en el centro para cortar más'); stage.help('En verde cortas un 20 %, en amarillo un 10 % y en rojo nada · Al 100 % cae un trozo'); sendLive(true); await wait(3400);
  if (mg.prac && pl.some((p) => !p.bot) && !MGDBG.noprac) { stage.big(''); stage.sub(''); prac = true; start(); phase = 'prac'; sendLive(true); await practice(stage, info, () => sendLive()); prac = go = false; }
  limpia(); phase = 'count'; hudK = ''; stage.sub(''); sendLive(true); await cuenta(stage, '¡A serrar!'); start(); phase = 'go'; sendLive(true); setTimeout(() => { if (stage.alive && phase === 'go') stage.big(''); }, 800);
  const tl = setInterval(() => sendLive(), 100); while (stage.alive && tNow() < TIME) await wait(50); clearInterval(tl); if (!stage.alive) return null;
  // Cuentan los trozos; si hay empate, lo que lleven cortado del siguiente
  for (const T of saws) if (T.caer > 0) { T.caer = 0; trozo(T); }
  const rank = rankBy(saws.map((T) => T.done), saws.map((T) => -rd(T.p * 100))), w = saws[rank[0]], tie = saws[0].done === saws[1].done && saws[0].p === saws[1].p; go = false; phase = 'end'; w.win = true; if (tie) saws.forEach((T) => { T.win = true; }); saws.forEach((T) => { T.bar.className = 'srb'; }); endL = 0; hudK = ''; drawHud(); sendLive(true);
  stage.big(tie ? '¡Empate!' : `¡Gana el ${teams[rank[0]].nm.toLowerCase()}!`, 'pop go'); stage.sub(saws[0].done === saws[1].done && !tie ? '¡Por un pelo: llevaba más cortado del siguiente!' : `${uni(w.done)} · ${w.gen} ${w.gen === 1 ? 'corte genial' : 'cortes geniales'}`); for (const T of saws) if (T.win) confetti(stage, new THREE.Vector3(T.cx, 2.4, 0.5), 40, 0.8); sfx.good(); await wait(2800);
  stage.big(''); stage.sub(''); saws.forEach((T) => { T.bar.remove(); T.tira.remove(); }); world.visible = false; stage.onResize = null; stage.frame = (dt) => stepFx(stage, dt); await podium(stage, info, rank, new Map(pl.map((p) => [p.id, buildAnimal(p)]))); return rank;
}

// ---------- Mando: un solo botón, que brilla cuando te toca ----------
const SAW = `<svg viewBox="0 0 120 50" aria-hidden="true"><g stroke="#1d1b3a" stroke-width="4" stroke-linejoin="round"><path d="M14 14q46-9 92 0v14l-7 8-7-8-7 8-7-8-7 8-7-8-7 8-7-8-7 8-7-8-7 8-7-8-7 8z" fill="#e6ebf7"/><path d="M12 5v26M108 5v26" stroke-width="12" stroke-linecap="round"/><path d="M12 5v26M108 5v26" stroke="#ff8a4a" stroke-width="5" stroke-linecap="round"/></g></svg>`;
export function ctrl(c) {
  const { el, g, mg, mine, lv, send, s } = c, ti = mg.tm.findIndex((t) => t.includes(mine.id)), k = mg.tm[ti].indexOf(mine.id), mate = s.pl.find((q) => q.id === mg.tm[ti][1 - k])?.nm || 'tu pareja'; css(); estilo();
  if (c.first) {
    const [a, b] = ti ? ['#ff8fb4', '#e0246a'] : ['#8cc0ff', '#2468e0'];
    el.innerHTML = `<div class="pqw"><div class="pqst" id="pqst">¡Mira la tablet!</div><button class="pqbig wt sibt" id="pqbig" style="--a:${a};--b:${b}">${SAW}<span id="sitx">¡CORTA!</span><small>Estás a la ${k ? 'derecha' : 'izquierda'}</small></button></div>`;
    Object.assign(g, { seq: Date.now() % 1e9, ev: 0, last: 0, q: -1, my: false });
    holdBtn(el.querySelector('#pqbig'), (e) => { const pn = performance.now(), ago = e && sello(e) > 0 && pn - sello(e) >= 0 && pn - sello(e) < 250 ? pn - sello(e) : 0; send({ g: mg.n, k: 'si', s: ++g.seq, t: clockOk() ? Math.round(hostNow() - ago) : 0 }, true); vibrate(14); });
  }
  if (!lv) return; const m = Array.isArray(lv.tm) ? lv.tm[ti] : null, on = lv.ph === 'go' || lv.ph === 'prac', bt = el.querySelector('#pqbig'), tx = el.querySelector('#sitx'), n = nowMs();
  if (m && on) { if (m[2] > g.ev && m[4] === k) { g.q = m[3]; g.last = n; vibrate([[60, 40, 60], 25, [20, 30, 50]][m[3]] || 20); } g.ev = m[2]; }
  const my = !!(on && m && m[1] === k), hot = on && n - g.last < 1100; if (my && !g.my) vibrate(18); g.my = my; bt.classList.toggle('wt', on && !my); bt.classList.toggle('my', my); const t2 = on && !my ? 'Espera' : '¡CORTA!'; if (tx.textContent !== t2) tx.textContent = t2;
  const txt = !on ? (lv.ph === 'end' ? 'Mira el podio en la tablet' : `Vas con ${mate}. ¡Preparados!`) : hot ? ['¡Mal! No cortas nada', 'Bien: cortas un 10 %', '¡Genial! Cortas un 20 %'][g.q] : my ? 'Para la flecha en el verde' : `Le toca a ${mate}`, st = el.querySelector('#pqst'); if (st.textContent !== txt) st.textContent = txt; st.className = `pqst ${hot ? ['mal', '', 's'][g.q] : ''}`;
}

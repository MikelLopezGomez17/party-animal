// Sierra de dos (dos contra dos): cada pareja corta un queso gigante con una sierra de dos mangos, por turnos. Encima de quien le
// toca sale una barra con una flecha que va y viene: en los extremos es MAL, más hacia el centro BIEN y justo en medio GENIAL.
//   · Mal: no corta nada y pasa el turno (con un pequeño mareo).   · Bien: corta un 10 %.   · Genial: corta un 20 %.
//   · Al llegar al 100 % cae un trozo: un punto.
//   · La flecha se adapta a cada persona: cada genial la acelera bastante; un bien después de geniales la afloja un pelín, varios
//     bienes seguidos la vuelven a subir poco a poco, y un mal la frena.
//   · Se juzga con la hora de cada toque en el reloj común (la apunta el móvil): el retraso de la red no cuenta.
// Gana la pareja que más trozos corte en un minuto. Versión sorpresa «Queso legendario» (mg.vr = 1): hay trozos de queso dorado
// repartidos al azar, los mismos para las dos parejas, que valen el doble.
import * as THREE from './vendor/three.module.min.js';
import { bag, cbox, turned, tube, motes, glows, crowd, FUR, paint, puff, skin, noInk, rng, D, SUELO, LUZ } from './mg-mates.js';
import { buildAnimal, animateAnimal, toon, flat, mesh, G } from './scene.js';
import { sfx, tone, hiss } from './sfx.js';
import { wait, rand, clamp, lerp, gauss, confetti, stepFx, scoreHud, podium, nameTag, liveSender, vibrate, practice, holdBtn, nowMs, hostNow, clockOk, rankBy, MGDBG } from './mgkit.js';
import { css, splats, cuenta } from './mgequipo.js';
import { performance, setTimeout, setInterval, clearInterval, sello } from './reloj.js';

const TIME = 60, TX = 4.3, TH = 0.74, RT = 0.92, LY = 1.3, NV = 6;                     // duración, sitio de cada pareja, largo y radio de un trozo, altura del queso, trozos a la vista
const GEN = 0.15, BIEN = 0.47, CORTE = [0, 0.1, 0.2], SW = 1150, VMAX = 2.5, MAX = 6500;   // media anchura de cada zona (0 a 1), lo que corta cada una, ms que tarda la flecha en cruzar al empezar, velocidad máxima (la inicial, que es la mínima, es 1) y tope por turno
const estilo = () => {
  if (document.getElementById('sicss')) return; const s = document.createElement('style'); s.id = 'sicss'; s.textContent = (self.PAz || String)(`
.mgx .srb{position:absolute;left:0;top:0;width:var(--w,200px);pointer-events:none;opacity:0;transition:opacity .12s}.mgx .srb.on{opacity:1}
.mgx .srb .z{position:relative;height:clamp(24px,4.4vmin,44px);border:4px solid #1d1b3a;border-radius:14px;overflow:hidden;box-shadow:0 5px 0 rgba(29,27,58,.55);background:linear-gradient(90deg,#ff4b5c 0 ${50 - BIEN * 50}%,#ffc52e ${50 - BIEN * 50}% ${50 - GEN * 50}%,#3ddc84 ${50 - GEN * 50}% ${50 + GEN * 50}%,#ffc52e ${50 + GEN * 50}% ${50 + BIEN * 50}%,#ff4b5c ${50 + BIEN * 50}%)}
.mgx .srb .z::before{content:"";position:absolute;inset:0 0 55%;background:rgba(255,255,255,.3)}.mgx .srb .z::after{content:"★";position:absolute;left:50%;top:50%;transform:translate(-50%,-54%);color:#fff;font:400 clamp(11px,2.2vmin - 2px,20px)/1 sans-serif;text-shadow:0 1px 2px #0a5a2c}
.mgx .srb u{position:absolute;left:0;top:-9px;bottom:-9px;width:12px;margin-left:-6px;border:4px solid #1d1b3a;border-radius:9px;background:color-mix(in srgb,#ff5a1f calc(var(--h,0)*100%),#fff);box-shadow:0 0 0 2px #fff,0 0 calc(var(--h,0)*20px) calc(var(--h,0)*5px) #ff7a1f;will-change:transform}
.mgx .srb::after{position:absolute;left:100%;top:50%;transform:translateY(-54%);padding-left:7px;font:400 clamp(14px,3vmin - 2px,30px)/1 "Lilita One",sans-serif;letter-spacing:-.12em;color:#ffb020;-webkit-text-stroke:4px #1d1b3a;paint-order:stroke fill}.mgx .srb[data-v="1"]::after{content:"»"}.mgx .srb[data-v="2"]::after{content:"»»"}.mgx .srb[data-v="3"]::after{content:"»»»";color:#ff5a1f}
.mgx .srb s{position:absolute;left:0;top:calc(100% + 3px);width:0;height:0;margin-left:-11px;border:11px solid transparent;border-top:13px solid #1d1b3a;border-bottom:0}
.mgx .srb b{position:absolute;left:50%;bottom:calc(100% + 8px);transform:translateX(-50%);white-space:nowrap;font:400 clamp(16px,3.4vmin - 2px,38px)/1 "Lilita One",sans-serif;color:#fff;-webkit-text-stroke:5px #1d1b3a;paint-order:stroke fill}
.mgx .srb.r0 b{color:#ff8fa0}.mgx .srb.r1 b{color:#ffd23f}.mgx .srb.r2 b{color:#7dffb0}.mgx .srb.pop b{animation:srp .3s cubic-bezier(.3,1.8,.5,1)}.mgx .srb.r0.pop .z{animation:srn .3s}.mgx .srb.r2 .z{box-shadow:0 0 0 4px #7dffb0,0 0 22px #7dffb0}@keyframes srp{0%{scale:.4}60%{scale:1.2}}@keyframes srn{25%{transform:translateX(-7px)}75%{transform:translateX(7px)}}
.mgx .srt{position:absolute;bottom:max(8px,1.6vh);transform:translateX(-50%);display:flex;align-items:center;gap:clamp(4px,.6vw,9px);padding:5px 12px 5px 6px;border:4px solid #1d1b3a;border-radius:20px;background:rgba(255,246,226,.94);box-shadow:0 5px 0 rgba(29,27,58,.5);pointer-events:none}
.mgx .srt i{position:relative;display:block;width:clamp(15px,2.5vmin,28px);aspect-ratio:1;border-radius:50%;border:3px solid #c4303c;background:radial-gradient(circle at 34% 36%,#dd9a22 0 15%,transparent 16%),radial-gradient(circle at 68% 58%,#dd9a22 0 17%,transparent 18%),radial-gradient(circle at 38% 74%,#dd9a22 0 10%,transparent 11%),#ffd968}.mgx .srt i.o{border-color:#a86a00;background:radial-gradient(circle,#fff 0 12%,#ffd23f 13% 40%,#ffb000 41% 50%,#ffe98a 51%);box-shadow:0 0 9px #ffc21f}
.mgx .srt em{position:relative;width:clamp(44px,8.2vmin,86px);aspect-ratio:1;border-radius:50%;border:4px solid #1d1b3a;display:grid;place-items:center;font:400 clamp(11px,2.5vmin - 2px,25px)/1 "Lilita One",sans-serif;color:#fff;-webkit-text-stroke:4px #1d1b3a;paint-order:stroke fill;background:conic-gradient(var(--c) var(--p),#8a7a92 0)}.mgx .srt em.o{box-shadow:0 0 0 3px #ffd23f,0 0 16px #ffc21f}
.mgx .srt.pop em{animation:srp .32s cubic-bezier(.3,1.8,.5,1)}
@media (max-width:620px){.mgx .srt i:nth-of-type(n+4){display:none}}
#cmg .sibt.my{animation:sib .5s infinite alternate}@keyframes sib{to{box-shadow:0 11px 0 #0e0c24,0 0 0 7px #ffd23f,0 0 34px #ffd23f}}`); document.head.appendChild(s);
};

// ---------- Feria del queso en la plaza del pueblo ----------
function feria(S) {
  const clock = { value: 0 }, sun = LUZ.dia, B = bag(sun), F = bag({ ...sun, k: 0.92 }), R = rng(12);
  const hop = { value: 0.25 }, PI2 = Math.PI * 2;
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(90, 30), skin(paint(1024, 341, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5fb4f5'); g.addColorStop(0.6, '#c5e9ff'); g.addColorStop(1, '#fff0c9'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (const [x, y, s] of [[120, 74, 24], [430, 50, 18], [760, 82, 26], [940, 40, 16]]) puff(c, x, y, s, '#ffffff', '#d3e3f8', 0.95);
    const hill = (y, a, col, sd) => { const q = rng(sd); c.fillStyle = col; c.beginPath(); c.moveTo(0, h); c.lineTo(0, y); for (let x = 0; x <= w; x += 64) c.quadraticCurveTo(x + 32, y - a * (0.4 + q() * 0.8), x + 64, y); c.lineTo(w, h); c.fill(); };
    hill(h * 0.76, 74, '#a5d8d2', 4); hill(h * 0.86, 40, '#8fd08a', 9);
    // Prados con vaquitas y tejados a lo lejos
    const q = rng(6); for (let i = 0; i < 12; i++) { const x = q() * w, y = h * (0.8 + q() * 0.06); c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(x, y, 7, 4.5, 0, 0, 7); c.fill(); c.fillStyle = '#4a4058'; c.beginPath(); c.ellipse(x - 2, y - 1, 2.6, 2, 0, 0, 7); c.fill(); c.beginPath(); c.arc(x + 7, y - 3, 2.6, 0, 7); c.fill(); }
    for (let i = 0; i < 46; i++) { const x = i * 23 + q() * 10, t = 16 + q() * 18, y = h * 0.97; c.fillStyle = ['#ffe3bd', '#ffd0c4', '#d6e9fa', '#fff3cf'][i % 4]; c.fillRect(x, y - t, 20, t + 12); c.fillStyle = ['#d9675a', '#c8794a', '#6a8fc0'][i % 3]; c.beginPath(); c.moveTo(x - 3, y - t); c.lineTo(x + 10, y - t - 13); c.lineTo(x + 23, y - t); c.fill(); }
  }), { depthWrite: false })); sky.position.set(0, 8, -22); sky.renderOrder = -5; S.add(sky);
  // Plaza empedrada con un mosaico de colores bajo cada pareja
  const fl = new THREE.Mesh(SUELO(60, 34), skin(paint(1536, 870, (c, w, h) => {
    const k = w / 60, X = (x) => w / 2 + x * k, Z = (z) => h / 2 + z * k, q = rng(3); c.fillStyle = '#c9b190'; c.fillRect(0, 0, w, h);
    for (let y = 0, j = 0; y < h; y += 13, j++) for (let x = -(j % 2) * 11; x < w; x += 22) { const a = q(); c.fillStyle = a < 0.33 ? '#e9d6b4' : a < 0.66 ? '#dfc9a4' : '#f0e0c2'; c.beginPath(); c.roundRect(x + 1.5, y + 1.5, 18 + q() * 2, 10, 4); c.fill(); }
    for (const s of [-1, 1]) for (const [r, col] of [[4.6, '#b98f5e'], [4.45, s < 0 ? '#8fc0ff' : '#ff9dbd'], [4.05, '#fff0d2'], [3.8, '#e6cda4']]) { c.fillStyle = col; c.beginPath(); c.ellipse(X(s * TX), Z(0.2), r * k, r * 0.8 * k, 0, 0, 7); c.fill(); }
    for (const s of [-1, 1]) for (let i = 0; i < 16; i++) { const a = i / 16 * PI2; c.fillStyle = i % 2 ? '#ffd257' : '#e2584f'; c.beginPath(); c.ellipse(X(s * TX + Math.cos(a) * 4.25), Z(0.2 + Math.sin(a) * 3.4), 0.16 * k, 0.13 * k, 0, 0, 7); c.fill(); }
    for (let i = 0; i < 260; i++) { c.fillStyle = ['rgba(255,61,127,.75)', 'rgba(255,210,63,.85)', 'rgba(63,140,255,.7)', 'rgba(47,207,118,.7)'][i % 4]; c.save(); c.translate(X((q() - 0.5) * 27), Z(-6 + q() * 17)); c.rotate(q() * 3); c.fillRect(-3, -1.5, 6, 3); c.restore(); }
  }))); S.add(fl); const gr = new THREE.Mesh(SUELO(160, 110), flat('#dcc7a3', { outline: false })); gr.position.set(0, -0.03, 38); S.add(gr);
  // Casas de colores con vigas, ventanas con flores y tejados a dos aguas
  const casa = (x, z, w, h, col, tej, sd) => {
    const f = z + 1.22; B.add(cbox(w, h, 2.4, 0.06), col, [x, h / 2, z], 1, null, { low: '#c9a680', lk: 0.5 });
    for (const s of [-1, 1]) B.add(cbox(0.16, h, 0.1, 0.02), '#8a5a3a', [x + s * (w / 2 - 0.1), h / 2, f]).add(cbox(w * 0.66, 0.16, 2.9, 0.04), tej, [x + s * w * 0.27, h + 0.76, z], 1, [0, 0, -s * 0.72]);
    B.add(cbox(w, 0.15, 0.1, 0.02), '#8a5a3a', [x, h * 0.52, f]).add(cbox(w, 0.15, 0.1, 0.02), '#8a5a3a', [x, h - 0.05, f]); { const t = new THREE.Shape(); t.moveTo(-w / 2, 0); t.lineTo(w / 2, 0); t.lineTo(0, w * 0.44); B.add(new THREE.ExtrudeGeometry(t, { depth: 2.3, bevelEnabled: false }), col, [x, h - 0.02, z - 1.15]); }
    for (const s of [-1, 1]) { B.add(cbox(0.62, 0.7, 0.1, 0.03), '#fff2c0', [x + s * w * 0.24, h * 0.76, f], 1, null, { glow: 0.9 }).add(cbox(0.74, 0.1, 0.22, 0.03), '#fffaf0', [x + s * w * 0.24, h * 0.76 - 0.4, f + 0.06]); for (let i = 0; i < 3; i++) B.add(D.dot, ['#ff5f8a', '#ffd23f', '#ffffff'][(i + sd) % 3], [x + s * w * 0.24 - 0.22 + i * 0.22, h * 0.76 - 0.28, f + 0.14], 0.11); }
    B.add(cbox(0.8, h * 0.42, 0.1, 0.05), sd % 2 ? '#5f9f7a' : '#c4604e', [x + (sd % 3 - 1) * 0.5, h * 0.21, f]).add(D.dot, '#ffd23f', [x + (sd % 3 - 1) * 0.5 + 0.26, h * 0.2, f + 0.08], 0.06);
  };
  [[-14.6, 3.4, '#ffd9a8', '#d9574c'], [-11, 4.2, '#ffb9a8', '#8a5fb0'], [-7.4, 3.3, '#fff0c4', '#d97a3c'], [-3.7, 4, '#bfe0ff', '#d9574c'], [0.1, 3.5, '#ffe3b0', '#4f86c4'], [7.7, 3.6, '#ffc4b4', '#d97a3c'], [11.3, 4.3, '#d8f0c4', '#d9574c'], [14.9, 3.3, '#fff0c4', '#8a5fb0']].forEach(([x, h, c, t], i) => casa(x, -8.6 - (i % 2) * 0.5, 3.3, h, c, t, i));
  // Rótulo de la feria: una cuña de queso con su fondo
  B.add(cbox(4.1, 0.94, 0.16, 0.08), '#c4303c', [0.1, 2.62, -7.2]).add(cbox(3.86, 0.72, 0.2, 0.06), '#fff3d2', [0.1, 2.62, -7.18]);
  { const s = new THREE.Shape(); s.moveTo(-1.1, -0.34); s.lineTo(1.1, -0.34); s.lineTo(1.1, 0.16); s.lineTo(-1.1, 0.52); B.add(new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false }), '#ffcf45', [0.1, 4.0, -7.2], 1.15); for (const [x, y, r] of [[-0.7, 0.05, 0.17], [-0.1, 0.1, 0.12], [0.35, -0.1, 0.19], [0.86, 0.02, 0.1], [-0.36, -0.2, 0.1]]) B.add(D.ball, '#e09a18', [0.1 + x * 1.15, 4.0 + y * 1.15, -6.84], [r, r, 0.05]); }
  { const g = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 0.66), skin(paint(512, 92, (c, w, h) => { c.fillStyle = '#fff3d2'; c.fillRect(0, 0, w, h); c.fillStyle = '#8c1d2c'; c.font = '66px "Lilita One", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('FERIA DEL QUESO', w / 2, h / 2 + 5, w - 26); }))); g.position.set(0.1, 2.62, -7.06); S.add(g); }
  const rueda = (x, y, z, r, h, o) => { const cr = o ? '#ffcf45' : '#d8404a'; B.add(new THREE.CylinderGeometry(r, r, h, 18), cr, [x, y + h / 2, z]).add(new THREE.CylinderGeometry(r * 0.86, r * 0.86, 0.02, 18), '#ffe08a', [x, y + h + 0.005, z]); for (let i = 0; i < 4; i++) B.add(D.ball, '#dd9a22', [x + Math.cos(i * 1.7 + x) * r * 0.5, y + h + 0.012, z + Math.sin(i * 1.7 + x) * r * 0.5], [r * 0.13, 0.012, r * 0.13]); };
  for (const s of [-1, 1]) {
    const x = s * TX;
    // Mostrador de rodillos: el queso avanza por él según se corta
    for (const q of [-1, 1]) { B.add(cbox(0.16, 0.26, 4.5, 0.04), '#fffaf0', [x + q * 0.86, 0.42, -2.55], 1, null, { low: '#d8c8b0' }).add(cbox(0.2, 0.06, 4.5, 0.02), '#d8404a', [x + q * 0.86, 0.57, -2.55]); for (const z of [-4.5, -2.5, -0.5]) B.add(cbox(0.2, 0.44, 0.2, 0.04), '#b98352', [x + q * 0.86, 0.2, z]).add(D.dot, '#c6cfe2', [x + q * 0.97, 0.42, z], 0.06); }
    for (let i = 0; i < 8; i++) B.add(D.cyl, '#c3cbdd', [x, 0.34, -4.5 + i * 0.56], [0.12, 1.6, 0.12], [0, 0, Math.PI / 2]);
    // Tarima con mantel de cuadros y el borde del color del equipo
    for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) B.add(cbox(0.73, 0.1, 0.83, 0.02), (i + j) % 2 ? '#fffaf0' : s < 0 ? '#a9cfff' : '#ffb3cb', [x - 3.3 + i * 0.733, -0.035, -0.38 + j * 0.83]);
    for (const z of [-0.82, 1.72]) B.add(cbox(7.6, 0.16, 0.14, 0.04), s < 0 ? '#3f8cff' : '#ff3d7f', [x, 0, z]); for (const q of [-1, 1]) B.add(cbox(0.14, 0.16, 2.66, 0.04), s < 0 ? '#3f8cff' : '#ff3d7f', [x + q * 3.76, 0, 0.45]);
    // Puesto de quesos con toldo de rayas
    const px = s * 11.6, pz = -1.7; B.add(cbox(3, 0.95, 1.1, 0.06), '#e6b678', [px, 0.47, pz], 1, null, { low: '#a5703f' }).add(cbox(3.2, 0.1, 1.3, 0.03), '#fff3dc', [px, 0.98, pz]);
    for (const q of [-1, 1]) for (const z of [-0.6, 0.6]) B.add(D.pole, '#fffaf0', [px + q * 1.5, 1.3, pz + z], [0.06, 2.6, 0.06]);
    for (let i = 0; i < 7; i++) { B.add(cbox(0.47, 0.07, 1.75, 0.02), i % 2 ? '#fffaf0' : s < 0 ? '#3f8cff' : '#ff4d86', [px - 1.41 + i * 0.47, 2.66, pz + 0.1], 1, [0.24, 0, 0]).add(D.ball, i % 2 ? '#fffaf0' : s < 0 ? '#3f8cff' : '#ff4d86', [px - 1.41 + i * 0.47, 2.42, pz + 0.95], [0.235, 0.16, 0.05]); }
    rueda(px - 0.95, 1.03, pz + 0.05, 0.36, 0.22, 0); rueda(px - 0.95, 1.26, pz + 0.05, 0.3, 0.2, 1); rueda(px + 0.05, 1.03, pz + 0.1, 0.42, 0.26, 1); rueda(px + 1, 1.03, pz + 0.05, 0.33, 0.3, 0); rueda(px + 1, 1.34, pz, 0.26, 0.18, 0);
    // Pila de quesos enormes, lecheras, bala de paja y barril con flores
    for (let i = 0; i < 4; i++) rueda(s * 8.9 + (i % 2) * 0.08, i * 0.4, -3.3, 0.74 - i * 0.07, 0.39, i % 2); rueda(s * 10.2, 0, 1.7, 0.6, 0.34, 1); rueda(s * 10.2, 0.35, 1.7, 0.5, 0.3, 0);
    for (const [a, b, k] of [[9, 2.7, 1], [9.75, 3.2, 0.82]]) B.add(turned([[0, 0], [0.36, 0], [0.38, 0.62], [0.2, 0.86], [0.2, 1], [0.27, 1.06], [0.2, 1.12], [0, 1.12]], 14), '#dfe6f2', [s * a, 0, b], k, null, { low: '#8f9ab5' }).add(D.ring, '#9aa6c0', [s * a, 0.3 * k, b], [0.37 * k, 0.37 * k, 0.4 * k], [Math.PI / 2, 0, 0]);
    B.add(cbox(1.3, 0.72, 0.8, 0.1), '#f3cd5a', [s * 12.9, 0.36, 2.2], 1, [0, s * 0.3, 0], { low: '#c08f2a' }).add(cbox(1.32, 0.05, 0.82, 0.02), '#c4604e', [s * 12.9, 0.36, 2.2], 1, [0, s * 0.3, 0]);
    B.add(turned([[0, 0], [0.36, 0], [0.46, 0.36], [0.38, 0.7], [0, 0.7]], 14), '#c98a4c', [s * 7.7, 0, -3.2]); for (let i = 0; i < 7; i++) F.add(D.ball, ['#ff5f8a', '#ffd23f', '#ffffff', '#b98aff'][i % 4], [s * 7.7 + Math.cos(i * 0.9) * 0.24, 0.86 + (i % 3) * 0.09, -3.2 + Math.sin(i * 0.9) * 0.22], 0.13, null, { sw: 0.05 }).add(D.cone, '#58b85e', [s * 7.7 + Math.cos(i * 0.9 + 0.4) * 0.2, 0.74, -3.2 + Math.sin(i * 0.9 + 0.4) * 0.2], [0.09, 0.34, 0.09]);
    // Valla de atrás, con el público detrás
    for (let i = 0; i < 6; i++) { const fx = 5.9 + i * 1.2; B.add(cbox(0.16, 0.84, 0.14, 0.04), '#fffaf0', [s * fx, 0.4, -4.1]); if (i < 5) B.add(cbox(1.2, 0.12, 0.08, 0.02), i % 2 ? '#ffd257' : '#ff8fb4', [s * (fx + 0.6), 0.6, -4.1]).add(cbox(1.2, 0.12, 0.08, 0.02), '#fffaf0', [s * (fx + 0.6), 0.3, -4.1]); }
    // Farolas con bombillas de colores
    B.add(D.pole, '#5a4a6a', [s * 8.3, 1.7, -2.9], [0.08, 3.4, 0.08]).add(D.ball, '#ffe9a0', [s * 8.3, 3.5, -2.9], 0.2, null, { glow: 1 });
  }
  // Primer plano: macetas, cajas de fruta y globos atados
  for (const [x, z, k, n] of [[-2.6, 5, 1, 0], [3, 5.5, 1.1, 1], [-8.8, 5.6, 1.15, 2], [9.6, 6, 1.1, 3]]) { B.add(turned([[0, 0], [0.3, 0], [0.42, 0.5], [0.48, 0.5], [0.48, 0.62], [0, 0.62]], 12), '#d9743a', [x, 0, z], k, null, { low: '#a04a22' }); for (let i = 0; i < 9; i++) F.add(D.ball, [['#ff5f8a', '#ffc0d6'], ['#ffd23f', '#fff3a0'], ['#b98aff', '#e2d0ff'], ['#ff8a3d', '#ffd9a0']][n][i % 2], [x + Math.cos(i * 0.7) * 0.3 * k, (0.8 + (i % 3) * 0.12) * k, z + Math.sin(i * 0.7) * 0.28 * k], 0.15 * k, null, { sw: 0.06 }).add(D.cone, '#4aa856', [x + Math.cos(i * 0.7 + 0.4) * 0.26 * k, 0.72 * k, z + Math.sin(i * 0.7 + 0.4) * 0.26 * k], [0.09, 0.36, 0.09], null, { sw: 0.05 }); }
  for (const [x, z, a] of [[-5.6, 6.8, 0.3], [6.4, 7.2, -0.25], [-11.6, 5, 0.2], [12.2, 5.4, -0.3]]) { B.add(cbox(1.2, 0.5, 0.8, 0.04), '#d9a765', [x, 0.25, z], 1, [0, a, 0], { low: '#a5703f' }); for (let i = 0; i < 8; i++) B.add(D.ball, i % 2 ? '#ff4056' : '#8fd63a', [x - 0.42 + (i % 4) * 0.28, 0.54, z - 0.18 + (i >> 2) * 0.34], 0.17); }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const bx = s * (13.4 + (i - 1.5) * 0.46), by = 3.1 + (i % 2) * 0.55; F.add(D.ball, ['#ff3d7f', '#ffd23f', '#3f8cff', '#2fcf76'][i], [bx, by, -2.6], [0.36, 0.44, 0.36], null, { sw: 0.16 }).add(D.pole, '#ffffff', [(bx + s * 13.4) / 2, by / 2, -2.6], [0.012, by - 0.4, 0.012], [0, 0, -(bx - s * 13.4) / by]); }
  // Banderines de farola a farola
  for (const [y, z, ph] of [[3.36, -2.9, 0], [4.3, -5.8, 2]]) { const P = []; for (let i = 0; i <= 26; i++) { const u = i / 26, x = lerp(-8.3, 8.3, u); P.push([x, y - Math.sin(u * Math.PI) * 0.8, z]); if (i % 2) F.add(D.cone, ['#ff3d7f', '#ffd23f', '#3f8cff', '#2fcf76', '#ff8a2a'][((i >> 1) + ph) % 5], [x, P[i][1] - 0.2, z], [0.17, 0.38, 0.03], [Math.PI, 0, 0], { sw: 0.08 }); } B.add(tube(P, 0.025, 40, 5), '#fff6e2'); }
  // Público de peluche detrás de la valla
  const at = [], q0 = rng(21); for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, r = i >> 1, x = s * (5.8 + (r % 7) * 0.98 + (r > 6 ? 0.5 : 0) + q0() * 0.16), z = r > 6 ? -5.6 : -4.75; at.push([x, r > 6 ? 0.34 : 0, z, -x * 0.05, 0.92 + q0() * 0.16, FUR[i % FUR.length]]); } for (const m of crowd(clock, hop, at, { sky: '#d2e4f2', gnd: '#a08a6a', k: 0.72 })) S.add(m);
  // Noria de la feria, girando detrás de los tejados: las cabinas cuelgan siempre derechas
  const noria = new THREE.Group(), W = bag(sun), RN = 2.5, cab = []; for (const z of [-0.3, 0.3]) W.add(new THREE.TorusGeometry(RN, 0.08, 7, 34), '#fffaf0', [0, 0, z]); for (let i = 0; i < 8; i++) W.add(cbox(0.08, RN * 2, 0.06, 0.02), i % 2 ? '#ff8fb4' : '#ffd257', [0, 0, i % 2 ? 0.3 : -0.3], 1, [0, 0, (i / 8) * Math.PI]); W.add(D.cyl, '#5a4a6a', [0, 0, 0], [0.2, 0.9, 0.2], [Math.PI / 2, 0, 0]); noria.add(W.mesh({ ink: 0.0025 }));
  for (let i = 0; i < 8; i++) { const C = bag(sun), col = ['#ff4d86', '#ffd23f', '#3f8cff', '#2fcf76'][i % 4]; C.add(turned([[0, -0.62], [0.26, -0.62], [0.34, -0.3], [0, -0.3]], 10), col, [0, 0, 0]).add(D.cone, col, [0, 0.02, 0], [0.38, 0.24, 0.38]).add(D.pole, '#fffaf0', [0, -0.18, 0], [0.03, 0.36, 0.03]); const m = new THREE.Group(); m.add(C.mesh({ ink: 0.0025 })); noria.add(m); cab.push(m); }
  noria.position.set(4, 4, -10.4); S.add(noria); for (const s of [-1, 1]) B.add(cbox(0.18, 4.6, 0.18, 0.03), '#5a4a6a', [4 + s * 0.95, 1.9, -10.2], 1, [0, 0, s * 0.42]);
  S.add(B.mesh({ ink: 0.0028 }), F.mesh({ sway: clock, amp: 0.2, ink: 0.0022 })); S.add(motes(clock, { n: 34, box: [-10, 10, 0.4, 5, -6, 4], vel: [0.3, -0.12, 0], size: [0.04, 0.08], cols: ['#ff9dbd', '#ffe27a', '#9fd0ff'], leaf: true, glow: false, alpha: 0.85 })); S.add(motes(clock, { n: 30, box: [-9, 9, 0.2, 4, -3, 3], size: [0.02, 0.05], cols: ['#fff1b8'], alpha: 0.55 }));
  return { hop, step(t) { clock.value = t; const a = t * 0.32; noria.rotation.z = a; cab.forEach((m, i) => { const b = (i / 8) * PI2; m.position.set(Math.cos(b) * RN, Math.sin(b) * RN, 0); m.rotation.z = -a; }); } };
}
// Cera de un trozo de queso (la luz va pintada: el centro de la imagen es lo de arriba) y masa con agujeros de la cara
const texs = new Map();
const tex = (k, f) => { if (!texs.has(k)) { const t = f(); t.userData = { keep: 1 }; texs.set(k, noInk(new THREE.MeshBasicMaterial({ map: t }))); } return texs.get(k); };
const corteza = (o, v) => tex(`c${o}${v}`, () => paint(512, 96, (c, w, h) => {
  const g = c.createLinearGradient(0, 0, w, 0), C = o ? ['#8a5200', '#d98e0a', '#ffd23f', '#fff6b0'] : ['#6f0f22', '#b3263a', '#e2434f', '#ff8a86']; g.addColorStop(0, C[0]); g.addColorStop(0.22, C[1]); g.addColorStop(0.4, C[2]); g.addColorStop(0.5, C[3]); g.addColorStop(0.62, C[2]); g.addColorStop(0.8, C[1]); g.addColorStop(1, C[0]); c.fillStyle = g; c.fillRect(0, 0, w, h);
  const R = rng(11 + v * 7 + (o ? 50 : 0)); for (let i = 0; i < 26; i++) { const x = R() * w, y = R() * h; c.fillStyle = i % 2 ? 'rgba(255,255,255,.16)' : 'rgba(70,0,20,.14)'; c.beginPath(); c.ellipse(x, y, 10 + R() * 26, 3 + R() * 5, 0, 0, 7); c.fill(); }
  // Uno de cada dos lleva la etiqueta con la huella
  if (!o && v % 2 === 0) { const x = w * 0.5, y = h * 0.5; c.fillStyle = '#fff3d2'; c.beginPath(); c.ellipse(x, y, 40, 33, 0, 0, 7); c.fill(); c.strokeStyle = '#ffcf45'; c.lineWidth = 5; c.stroke(); c.fillStyle = '#b3263a'; for (const [a, b, r, s] of [[0, 8, 14, 11], [-17, -5, 5, 7], [-6, -15, 5, 7], [7, -15, 5, 7], [18, -5, 5, 7]]) { c.beginPath(); c.ellipse(x + a, y + b, r, s, 0, 0, 7); c.fill(); } }
  if (o) { c.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < 7; i++) { const x = w * (0.3 + R() * 0.4), y = R() * h, r = 5 + R() * 5; c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r * 0.25, y - r * 0.25); c.lineTo(x + r, y); c.lineTo(x + r * 0.25, y + r * 0.25); c.lineTo(x, y + r); c.lineTo(x - r * 0.25, y + r * 0.25); c.lineTo(x - r, y); c.lineTo(x - r * 0.25, y - r * 0.25); c.fill(); } }
  c.fillStyle = o ? '#8a5200' : '#ffd968'; c.fillRect(0, 0, w, 5); c.fillRect(0, h - 5, w, 5);
}));
const anillos = (o) => tex(`a${o}`, () => paint(192, 192, (c) => {
  c.fillStyle = o ? '#ffcf2e' : '#ffd968'; c.fillRect(0, 0, 192, 192); const g = c.createRadialGradient(80, 66, 8, 96, 96, 112); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(190,100,0,.25)'); c.fillStyle = g; c.fillRect(0, 0, 192, 192);
  for (const [x, y, r] of [[62, 58, 15], [118, 50, 10], [136, 92, 17], [84, 104, 11], [52, 118, 9], [112, 136, 14], [72, 146, 8], [100, 76, 6], [146, 128, 7], [40, 88, 7]]) { c.fillStyle = o ? '#c47c00' : '#d99a22'; c.beginPath(); c.ellipse(x, y, r, r * 0.92, 0.3, 0, 7); c.fill(); c.fillStyle = o ? '#ffe98a' : '#ffeaa0'; c.beginPath(); c.ellipse(x + r * 0.16, y + r * 0.26, r * 0.74, r * 0.62, 0.3, 0, 7); c.fill(); c.fillStyle = o ? '#e09a12' : '#eab240'; c.beginPath(); c.ellipse(x + r * 0.02, y + r * 0.06, r * 0.78, r * 0.62, 0.3, 0, 7); c.fill(); }
  c.strokeStyle = o ? '#fff6b0' : '#d8404a'; c.lineWidth = 13; c.beginPath(); c.arc(96, 96, 90, 0, 7); c.stroke();
}));

export async function play(stage, info) {
  css(); estilo(); texs.clear();
  const { pl, teams, mg } = info, S = stage.scene, ORO = mg.vr === 1, lvl = [0, 2].includes(mg.lv) ? mg.lv : 1, lvOf = (p) => (!p.bot || p.away ? 1 : lvl), UN = ORO ? ['punto', 'puntos'] : ['trozo', 'trozos'], uni = (n) => `${n} ${n === 1 ? UN[0] : UN[1]}`;
  S.background = new THREE.Color('#bfe6ff'); for (const l of S.children) if (l.isDirectionalLight) l.color.set('#fff1cf'); else if (l.isHemisphereLight) { l.color.set('#f4fbff'); l.groundColor.set('#8a9a78'); }
  const world = new THREE.Group(); S.add(world); const set = feria(world), splat = splats(stage);
  // El queso: la misma tanda de trozos para las dos parejas. En la sorpresa, queso normal y dorado a ratos (de uno a tres seguidos)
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
    const cut = new THREE.Mesh(new THREE.BufferGeometry(), noInk(new THREE.MeshBasicMaterial({ color: '#b06a08', side: THREE.DoubleSide }))); cut.position.set(0, LY, 0.03); g.add(cut);
    const dust = mesh(G.sphere, toon('#ffe39a'), [0, 0.02, 0.35], [0.01, 0.01, 0.01]); g.add(dust);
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
    hiss(0.24, 0.09 + 0.04 * q, 'bandpass', k ? 1500 : 1150, 0, k ? 900 : 1900); const o = order[T.n % order.length]; for (const s of [-1, 1]) splat(T.cx + s * 0.7, T.saw.position.y - 0.1, 0.25, o ? '#ffe06a' : '#ffdf7a', 5 + q * 3, 0.8); if (q === 2) { shake = 0.22; sfx.good(); splat(T.cx + dir * 0.4, T.saw.position.y + 0.3, 0.4, '#7dffb0', 6, 0.9); } else sfx.pop();
    if (T.p >= 0.999) { T.until += 420; T.caer = 0.24; } sendLive(true);
  }
  function trozo(T) {
    const m = T.segs.shift(), o = m.userData.o; T.done += o ? 2 : 1; T.n++; const i = T.pile.length; T.falls.push({ m, t: 0, i }); T.pile.push(m); T.g.attach(m); T.slide = TH; monta(T); sfx.kpop(); shake = 0.3; set.hop.value = 1;
    const bi = T.txt; bi.textContent = o ? '¡Dorado! +2' : '¡Trozo! +1'; T.bar.className = 'srb on'; void T.bar.offsetWidth; T.bar.className = `srb on pop r${o ? 1 : 2}`; if (o) { sfx.kgold(); confetti(stage, new THREE.Vector3(T.cx, 2, 1), 22, 0.6); } splat(T.cx, 1.2, 0.8, o ? '#ffd23f' : '#ffcf57', 12, 0.9); drawHud(); sendLive(true);
  }
  info.input = (pid, mi) => { const q = byPid.get(pid); if (!q || !mi || mi.k !== 'si' || q[0].row[q[1]].p.bot) return; const r = q[0].row[q[1]], s = Number(mi.s) || 0; if (r.seq !== undefined && s <= r.seq) return; r.seq = s; const n = nowMs(), t = Number(mi.t) || 0; golpe(q[0], q[1], t > 0 ? clamp(t, n - 700, n + 30) : n - 70); };
  info.onSeat = (pid) => { const q = byPid.get(pid); if (q) { q[0].row[q[1]].seq = undefined; q[0].bot = null; } };
  // Bot: apunta al centro en la primera o la segunda pasada, con el error de su nivel
  function bots(T, n) { const p = T.row[T.k].p; if (!p.bot || T.hold !== null) return; const L = lvOf(p); if (!T.bot) { let v = 0.5; while (T.sw * v < 420) v++; if (Math.random() < [0.45, 0.25, 0.12][L]) v++; T.bot = T.t0 + T.sw * v + clamp(gauss() * [205, 115, 66][L], -0.7 * T.sw, 0.7 * T.sw); } if (n >= T.bot) (info.dedo?.toca(p.id, '#pqbig'), golpe(T, T.k, T.bot)); }
  const limpia = () => saws.forEach((T) => { for (const m of [...T.segs, ...T.pile]) m.removeFromParent(); Object.assign(T, { n: 0, done: 0, p: 0, shown: 0, segs: [], falls: [], pile: [], tx: 0, sx: 0, gen: 0, bien: 0, mal: 0, slide: 0, caer: 0, hold: null, dz: 0 }); T.bar.className = 'srb'; T.row.forEach((r) => { r.stun = r.joy = r.niv = r.rg = 0; r.pre = -1; }); T.dust.scale.set(0.01, 0.01, 0.01); monta(T); });
  // ---------- Dibujo ----------
  let lastR = 0; const V = new THREE.Vector3(), cam0 = new THREE.Vector3();
  const coloca = (T) => { const w = stage.w || 1, h = stage.h || 1, r = T.row[T.k], bw = clamp(w * 0.21, 142, 330) * (self.PAz?.k || 1); if (VW !== bw) { VW = bw; for (const q of saws) q.bar.style.setProperty('--w', `${bw}px`); } V.set(T.cx + r.s * 2.7, 2.72, 0.1).project(stage.camera); const px = ((V.x + 1) / 2) * w, py = ((1 - V.y) / 2) * h, a = T.ti ? w / 2 : 0, x = clamp(px, a + bw / 2 + 6, a + w / 2 - bw / 2 - 6); T.bar.style.transform = `translate(${(x - bw / 2).toFixed(1)}px,${(py - clamp(h * 0.082, 42, 84)).toFixed(1)}px)`; T.arr.style.left = `${clamp(px - x + bw / 2, 14, bw - 14).toFixed(1)}px`; return bw; };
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
      for (const l of T.falls) { l.t += dt; const u = Math.min(1, l.t / 0.8), col = l.i % 6, row = Math.floor(l.i / 6), gx = -2 + col * 0.8 + (row % 2) * 0.4, gy = 0.4 + row * 0.7, gz = 2.55; if (!l.f) l.f = l.m.position.clone(); l.m.position.set(lerp(l.f.x, gx, u), lerp(l.f.y, gy, u * u) + Math.sin(u * Math.PI) * 0.55, lerp(l.f.z, gz - row * 0.1, u)); l.m.rotation.set(0, 0, -u * 6.28 * Math.sign(gx || 1)); l.m.scale.setScalar(lerp(1, 0.44, u)); if (u >= 1) { l.end = 1; sfx.stamp(); splat(T.cx + gx, 0.1, gz, '#ffe9a8', 4, 0.6); } } T.falls = T.falls.filter((l) => !l.end);
    }
    stepFx(stage, dt); drawHud(); if (phase === 'go' && !prac) { const l = Math.ceil(TIME - tNow()); if (l <= 5 && l > 0 && l < beep) { beep = l; sfx.count(); } }
  };
  // ---------- Partida ----------
  const start = () => { go = true; T0 = nowMs(); saws.forEach((T, i) => turno(T, i ? 1 : 0, T0 + 500)); };
  limpia(); drawHud(); stage.big(ORO ? '¡Queso legendario!' : 'Sierra de dos', 'pop'); stage.sub(ORO ? '¡Los trozos de queso dorado valen el doble!' : 'Por turnos: parad la flecha en el centro para cortar más'); stage.help('En verde cortas un 20 %, en amarillo un 10 % y en rojo nada · Al 100 % cae un trozo'); sendLive(true); await wait(3400);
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
    el.innerHTML = `<div class="pqw"><div class="pqst" id="pqst">¡Mira la pantalla!</div><button class="pqbig wt sibt" id="pqbig" style="--a:${a};--b:${b}">${SAW}<span id="sitx">¡CORTA!</span><small>Estás a la ${k ? 'derecha' : 'izquierda'}</small></button></div>`;
    Object.assign(g, { seq: Date.now() % 1e9, ev: 0, last: 0, q: -1, my: false });
    holdBtn(el.querySelector('#pqbig'), (e) => { const pn = performance.now(), ago = e && sello(e) > 0 && pn - sello(e) >= 0 && pn - sello(e) < 250 ? pn - sello(e) : 0; send({ g: mg.n, k: 'si', s: ++g.seq, t: clockOk() ? Math.round(hostNow() - ago) : 0 }, true); vibrate(14); });
  }
  if (!lv) return; const m = Array.isArray(lv.tm) ? lv.tm[ti] : null, on = lv.ph === 'go' || lv.ph === 'prac', bt = el.querySelector('#pqbig'), tx = el.querySelector('#sitx'), n = nowMs();
  if (m && on) { if (m[2] > g.ev && m[4] === k) { g.q = m[3]; g.last = n; vibrate([[60, 40, 60], 25, [20, 30, 50]][m[3]] || 20); } g.ev = m[2]; }
  const my = !!(on && m && m[1] === k), hot = on && n - g.last < 1100; if (my && !g.my) vibrate(18); g.my = my; bt.classList.toggle('wt', on && !my); bt.classList.toggle('my', my); const t2 = on && !my ? 'Espera' : '¡CORTA!'; if (tx.textContent !== t2) tx.textContent = t2;
  const txt = !on ? (lv.ph === 'end' ? 'Mira el podio en la pantalla' : `Vas con ${mate}. ¡Preparados!`) : hot ? ['¡Mal! No cortas nada', 'Bien: cortas un 10 %', '¡Genial! Cortas un 20 %'][g.q] : my ? 'Para la flecha en el verde' : `Le toca a ${mate}`, st = el.querySelector('#pqst'); if (st.textContent !== txt) st.textContent = txt; st.className = `pqst ${hot ? ['mal', '', 's'][g.q] : ''}`;
}

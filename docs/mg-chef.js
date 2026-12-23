// La cinta del chef (uno contra tres): los corredores van sobre una cinta que los arrastra hacia la olla y el que va solo,
// el chef, les tira comida desde la otra punta. En el móvil el chef tiene la cinta vista desde arriba: elige comida y toca
// dónde la tira. Cada comida gasta energía, que se recupera sola. A los 45 segundos ganan los corredores si queda alguno.
//   · Tomate: va rápido y a botes; empuja un poco.            · Sandía: rueda por su carril; empuja mucho, pero se puede saltar.
//   · Tarta: cae donde toque el chef (se ve la sombra) y deja nata, que frena.   · Rodillo: ocupa toda la cinta; solo vale saltar.
// Versión sorpresa «Cinta loca» (mg.vr = 1): cada poco la cinta pega un acelerón o cambia de sentido, con un aviso antes.
// Todo lo calcula la tablet; los móviles mandan el joystick y el salto (corredores) o dónde se tira cada cosa (chef).
import * as THREE from 'three';
import { bag, cbox, turned, tube, glows, beams, motes, planks, paint, skin, noInk, rng, D, SUELO } from './mg-mates.js';
import { buildAnimal, animateAnimal, toon, flat, mesh, G, fuse } from './scene.js';
import { sfx } from './sfx.js';
import { esc, wait, rand, clamp, lerp, confetti, stepFx, scoreHud, podium, nameTag, liveSender, vibrate, practice, dpad, holdBtn, relXY, MGDBG } from './mgkit.js';

const TIME = 45, BL = 5.6, BW = 3.5, LANES = 5, LW = (BW * 2) / LANES;   // la cinta va de z = −BL (chef) a z = BL (olla) y de x = −BW a BW
const RUN = 4.5, FWD = 3.5, GRAV = 21, JUMP = 7.6, RR = 0.42;             // velocidad de los corredores, salto y radio
// at: segundo en el que se desbloquea; e: energía que gasta
const FOOD = [
  { id: 'tomate', nm: 'Tomate', e: 13, at: 0 }, { id: 'sandia', nm: 'Sandía', e: 24, at: 6 }, { id: 'tarta', nm: 'Tarta', e: 26, at: 14 }, { id: 'rodillo', nm: 'Rodillo', e: 58, at: 24 },
];
const REGEN = 20, CD = 0.32;
const beltAt = (t) => 1.5 + 2.4 * clamp(t / TIME, 0, 1);

function css() {
  if (document.getElementById('cfcss')) return;
  const s = document.createElement('style');
  s.id = 'cfcss';
  s.textContent = `
.mgx .cfen{display:inline-block;width:clamp(70px,13vw,170px);height:16px;border:3px solid #1d1b3a;border-radius:9px;background:#3a3560;overflow:hidden;pointer-events:none}
.mgx .cfen i{display:block;height:100%;background:linear-gradient(90deg,#ff8a1f,#ffd23f)}
.mgx .cfwarn{position:absolute;left:50%;top:19%;transform:translateX(-50%);padding:4px 20px 7px;border:4px solid #1d1b3a;border-radius:16px;background:#ff3d7f;color:#fff;font:400 clamp(18px,3.2vw,40px) "Lilita One",sans-serif;-webkit-text-stroke:3px #1d1b3a;paint-order:stroke fill;white-space:nowrap;pointer-events:none;animation:cfw .28s infinite alternate}
.mgx .cfwarn[hidden]{display:none}@keyframes cfw{to{transform:translateX(-50%) scale(1.07)}}
#cmg .cfst{font:400 clamp(17px,5cqmin,26px) "Lilita One",sans-serif;text-align:center;min-height:1.3em}
#cmg .cfst.mal{color:#ff8fa8}
#cmg .cfrow{flex:1;min-height:0;width:100%;display:flex;gap:3cqw;align-items:stretch}#cmg .cfrow .dpz{flex:1.5;min-width:0}
#cmg .cfj{align-self:center;width:min(34cqw,62cqh,200px);background:radial-gradient(circle at 35% 30%,#9affc0,#2fcf76 58%,#13804a)}
#cmg .cfk{flex:1;min-height:0;width:100%;display:flex;flex-direction:column;gap:1.4cqh}
#cmg .cfb{position:relative;height:clamp(24px,4cqh,30px);border:3px solid #fff;border-radius:14px;background:#2d2752;overflow:hidden;flex:none}
#cmg .cfb i{position:absolute;inset:0 auto 0 0;width:0;background:linear-gradient(90deg,#ff8a1f,#ffd23f);transition:width .12s linear}#cmg .cfb b{position:relative;display:block;text-align:center;font:800 clamp(12px,2.6cqh,16px)/18px Nunito,sans-serif;color:#fff;text-shadow:0 1px 3px #000}
#cmg .cfb.no{animation:cfno .3s}@keyframes cfno{25%{transform:translateX(-7px)}75%{transform:translateX(7px)}}
#cmg .cfm{position:relative;flex:1;min-height:0;border:4px solid #fff;border-radius:18px;overflow:hidden;touch-action:none;background:repeating-linear-gradient(90deg,transparent 0 calc(20% - 2px),rgba(255,255,255,.28) calc(20% - 2px) 20%),linear-gradient(#6a6f93,#444969 80%,#ff7a2f 80%,#e2521a);-webkit-tap-highlight-color:transparent}
#cmg .cfm u{position:absolute;width:clamp(22px,8cqmin,38px);aspect-ratio:1;border-radius:50%;border:3px solid #1d1b3a;transform:translate(-50%,-50%);display:grid;place-items:center;font:400 clamp(12px,4cqmin,19px) "Lilita One",sans-serif;color:#fff;text-decoration:none;pointer-events:none;transition:left .1s linear,top .1s linear}
#cmg .cfm u.out{display:none}#cmg .cfm em{position:absolute;width:64px;aspect-ratio:1;border-radius:50%;border:4px solid #ffd23f;transform:translate(-50%,-50%);pointer-events:none;animation:cfp .5s ease-out forwards}@keyframes cfp{from{scale:.2}to{scale:1.3;opacity:0}}
#cmg .cfm small{position:absolute;left:0;right:0;bottom:1cqh;text-align:center;font:400 clamp(13px,3.6cqmin,19px) "Lilita One",sans-serif;pointer-events:none}
#cmg .cff{display:grid;grid-template-columns:repeat(4,1fr);gap:1.8cqw;flex:none}
#cmg .cff button{position:relative;display:grid;justify-items:center;gap:0;padding:.7cqh 2px;border:4px solid #fff;border-radius:16px;background:#4b4380;color:#fff;font:400 clamp(12px,3.4cqmin,18px) "Lilita One",sans-serif;touch-action:none}
#cmg .cff svg{width:clamp(34px,11cqmin,64px);height:auto;pointer-events:none}#cmg .cff small{font:800 clamp(10px,2.6cqmin,13px) Nunito,sans-serif;pointer-events:none}#cmg .cff b{font-weight:400;pointer-events:none}
#cmg .cff .on{background:#ffd23f;color:#1d1b3a;border-color:#1d1b3a;box-shadow:0 0 0 3px #fff}
#cmg .cff .lk{filter:grayscale(1) brightness(.6)}#cmg .cff .po svg{opacity:.45}
@container cmg (min-aspect-ratio:1/1){#cmg .cfk{display:grid;grid-template:"b b" auto "m f" 1fr / 1fr minmax(120px,30cqw)}#cmg .cfb{grid-area:b}#cmg .cfm{grid-area:m}#cmg .cff{grid-area:f;grid-template-columns:1fr 1fr;grid-auto-rows:1fr}#cmg .cff button{align-content:center}#cmg .cff svg{width:min(56%,15cqh)}}
`;
  document.head.appendChild(s);
}
const INK = 'stroke="#1d1b3a" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"';
const ICON = {
  tomate: `<svg viewBox="0 0 64 64"><circle cx="32" cy="36" r="22" fill="#ff4b3e" ${INK}/><path d="M32 18l-9-7 3 9-10 1 10 5 6-4 6 4 10-5-10-1 3-9z" fill="#2fcf76" ${INK}/><circle cx="24" cy="32" r="4" fill="#ffb3a6"/></svg>`,
  sandia: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="25" fill="#2fae5a" ${INK}/><path d="M32 7c-9 14-9 36 0 50M32 7c9 14 9 36 0 50M14 15c6 12 6 22 0 34M50 15c-6 12-6 22 0 34" fill="none" stroke="#0f6b35" stroke-width="4"/></svg>`,
  tarta: `<svg viewBox="0 0 64 64"><path d="M8 38h48l-4 14H12z" fill="#ffb877" ${INK}/><path d="M8 38c-4-8 5-12 9-9 0-9 12-10 15-4 4-6 15-4 15 4 6-3 13 2 9 9z" fill="#fff6ea" ${INK}/><circle cx="32" cy="15" r="6" fill="#ff3d5a" ${INK}/></svg>`,
  rodillo: `<svg viewBox="0 0 64 64"><g transform="rotate(-28 32 32)"><rect x="1" y="28" width="62" height="8" rx="4" fill="#ffcf8f" ${INK}/><rect x="13" y="21" width="38" height="22" rx="7" fill="#e79a4f" ${INK}/></g></svg>`,
};

// ---------- Cocina ----------
function kitchen(S) {
  const clock = { value: 0 }, soup = { value: 0 };
  const lamps = [[-3.4, 3.4, -4.2, '#ffcf7a', 6.5, 0.4], [3.4, 3.4, -4.2, '#ffcf7a', 6.5, 0.4]];
  const sun = { key: [-0.4, 0.8, 0.5], keyCol: '#ffe9c4', sky: '#c9b8e8', gnd: '#8a5a52', k: 0.72, lamps }, B = bag(sun), L = bag(), F = bag({ ...sun, k: 0.9 });
  // Pared de azulejos con cenefa y ventana al atardecer
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(44, 15), skin(paint(1408, 480, (c, w, h) => {
    const R = rng(4), t = 40;
    c.fillStyle = '#c4557a'; c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += t) for (let x = 0; x < w; x += t) {
      const band = y >= 200 && y < 240; c.fillStyle = band ? ((x / t) % 2 ? '#ffd23f' : '#ff8a4a') : R() < 0.5 ? '#ff9fb8' : R() < 0.5 ? '#ffabc1' : '#f892ae';
      c.fillRect(x + 1.5, y + 1.5, t - 3, t - 3); c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(x + 4, y + 4, t - 12, 4);
    }
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(60,20,80,.45)'); g.addColorStop(0.5, 'rgba(60,20,80,0)'); g.addColorStop(1, 'rgba(60,10,50,.4)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  })));
  wall.position.set(0, 4, -11.5); S.add(wall);
  for (const s of [-1, 1]) {
    const x = s * 7.4;
    const win = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 3.4), skin(paint(256, 208, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5f7be8'); g.addColorStop(0.6, '#ffb08a'); g.addColorStop(1, '#ffe0a0'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(w * (s < 0 ? 0.7 : 0.3), h * 0.62, 20, 0, 7); c.fill(); c.fillStyle = '#7a5aa8'; c.beginPath(); c.moveTo(0, h); c.lineTo(0, h * 0.78); c.quadraticCurveTo(w * 0.3, h * 0.5, w * 0.6, h * 0.8); c.quadraticCurveTo(w * 0.8, h * 0.66, w, h * 0.8); c.lineTo(w, h); c.fill();
    })));
    win.position.set(x, 5.1, -11.4); S.add(win);
    B.add(cbox(4.7, 0.24, 0.3), '#fff3df', [x, 6.9, -11.3]).add(cbox(5, 0.3, 0.6), '#fff3df', [x, 3.3, -11.2]).add(cbox(0.24, 3.6, 0.3), '#fff3df', [x - 2.2, 5.1, -11.3]).add(cbox(0.24, 3.6, 0.3), '#fff3df', [x + 2.2, 5.1, -11.3]).add(cbox(0.14, 3.5, 0.14), '#fff3df', [x, 5.1, -11.3]).add(cbox(4.4, 0.14, 0.14), '#fff3df', [x, 5.1, -11.3]);
    for (const [k, c] of [[-1.4, '#ff6f9f'], [0, '#ffd23f'], [1.4, '#ff6f9f']]) { B.add(turned([[0, 0], [0.26, 0], [0.36, 0.5], [0.3, 0.5], [0, 0.45]], 10), '#d9713f', [x + k, 3.45, -11.05]); for (let i = 0; i < 4; i++) F.add(D.dot, i ? '#3fb765' : c, [x + k + Math.cos(i * 2.1) * 0.2 * !!i, 4.05 + (i ? 0 : 0.25), -11 + Math.sin(i * 2.1) * 0.15], i ? 0.22 : 0.17); }
    // Encimera a los lados con cajones, fogones y ollas
    B.add(cbox(5.6, 2.3, 7.5, 0.1), '#7b4fc0', [s * 7.6, -1.35, -6.4], 1, null, { low: '#4a2d86' }).add(cbox(6, 0.3, 7.9, 0.08), '#ffeacb', [s * 7.6, -0.08, -6.4]);
    for (let i = 0; i < 3; i++) B.add(cbox(1.6, 1.4, 0.12), '#9566dd', [s * 7.6 + (i - 1) * 1.8, -1.2, -2.6]).add(D.ball, '#ffd23f', [s * 7.6 + (i - 1) * 1.8, -0.85, -2.5], 0.09);
    const pot = (px, pz, r, c, h = 0.9) => { B.add(turned([[0, 0], [r, 0], [r * 1.04, h], [r * 1.12, h], [r * 1.12, h + 0.08], [0, h + 0.08]], 18), c, [px, 0.08, pz]).add(turned([[0, h + 0.3], [0.1, h + 0.26], [r * 0.8, h + 0.16], [r, h + 0.06]], 18), '#e9edf8', [px, 0.08, pz]).add(D.ball, '#2b2550', [px, h + 0.44, pz], 0.1); for (const q of [-1, 1]) B.add(D.ring, '#2b2550', [px + q * r * 1.12, h * 0.75, pz], 0.16); };
    pot(s * 6.2, -5, 0.75, '#ff6f4a'); pot(s * 8.2, -7, 0.95, '#39b9e8', 1.3); pot(s * 6.6, -8.8, 0.6, '#ffd23f', 0.7);
    // Tabla con verduras
    B.add(cbox(2, 0.14, 1.3), '#d9964f', [s * 8.4, 0.16, -4]).add(D.cone, '#ff8a2a', [s * 8.1, 0.36, -3.9], [0.17, 1, 0.17], [0, 0.4, Math.PI / 2]).add(D.ball, '#ff4b3e', [s * 8.9, 0.5, -4.2], 0.3).add(D.ball, '#2fae5a', [s * 8.9, 0.78, -4.2], [0.14, 0.05, 0.14]);
    // Lámparas de cobre
    B.add(D.pole, '#2b2550', [s * 3.4, 6.6, -4.2], [0.035, 5, 0.035]).add(turned([[0.1, 0.6], [0.22, 0.55], [0.75, 0.05], [0.8, 0], [0.7, 0]], 18), '#ff8a4a', [s * 3.4, 3.8, -4.2]); L.add(D.ball, '#fff3c0', [s * 3.4, 3.84, -4.2], 0.24, null, { glow: 1.2 });
    // Patas y laterales de la cinta, con rodillos y luces
    B.add(cbox(0.42, 0.7, BL * 2 + 0.6, 0.1), '#ffc21f', [s * (BW + 0.24), -0.18, 0], 1, null, { low: '#e8871a' }).add(cbox(0.5, 0.12, BL * 2 + 0.7, 0.04), '#ffe58a', [s * (BW + 0.24), 0.2, 0]);
    for (let i = 0; i < 9; i++) B.add(D.cyl, i % 2 ? '#ff3d7f' : '#ffffff', [s * (BW + 0.47), -0.2, -BL + 0.6 + i * 1.3], [0.2, 0.06, 0.2], [0, 0, Math.PI / 2]);
    for (const z of [-3.6, 0, 3.6]) B.add(cbox(0.5, 3, 0.5), '#5f4aa0', [s * (BW - 0.1), -2, z]);
  }
  // Estante con cacharros, detrás del chef, y cucharones colgados
  B.add(cbox(6.4, 0.2, 0.9), '#a5642f', [0, 5.2, -11]).add(D.pole, '#e9c46a', [0, 4.3, -10.8], [0.05, 5.6, 0.05], [0, 0, Math.PI / 2]);
  for (const [x, c, h] of [[-2.7, '#ff6f9f', 0.9], [-1.9, '#ffd23f', 0.6], [-1.1, '#39b9e8', 1.1], [0.9, '#8be36a', 0.8], [1.8, '#ff8a4a', 1.05], [2.7, '#b98cff', 0.65]]) B.add(turned([[0, 0], [0.3, 0], [0.32, h * 0.8], [0.2, h], [0, h]], 12), c, [x, 5.3, -11]).add(D.cyl, '#fff3df', [x, 5.33 + h, -11], [0.23, 0.1, 0.23]);
  for (let i = 0; i < 5; i++) B.add(D.pole, '#cfd5ea', [-2.2 + i * 1.1, 3.75, -10.7], [0.045, 1.1, 0.045]).add(i % 2 ? turned([[0, -0.2], [0.24, -0.1], [0.28, 0.1]], 12) : cbox(0.4, 0.5, 0.07), i % 2 ? '#e9edf8' : '#ff8a4a', [-2.2 + i * 1.1, 3.15, -10.7]);
  // Mostrador del chef y rejilla por donde sale la cinta
  B.add(cbox(9.6, 1.5, 1.7, 0.12), '#ff5f7f', [0, 0.35, -7.35], 1, null, { low: '#b8305f' }).add(cbox(10, 0.22, 2, 0.07), '#fff3df', [0, 1.18, -7.35]);
  for (let i = 0; i < 9; i++) B.add(cbox(0.52, 1, 0.08), i % 2 ? '#ffffff' : '#ffd23f', [-4 + i, 0.25, -6.46]);
  B.add(cbox(BW * 2 + 0.5, 0.3, 0.5, 0.12), '#5f4aa0', [0, 0.05, -BL - 0.2]).add(new THREE.CylinderGeometry(0.32, 0.32, BW * 2, 18), '#8f98bd', [0, -0.34, BL], 1, [0, 0, Math.PI / 2]);
  const fl = new THREE.Mesh(SUELO(72, 36), skin(paint(256, 256, (c, w) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? '#8a5aa6' : '#75468f'; c.fillRect(i * 64, j * 64, 64, 64); c.fillStyle = 'rgba(255,255,255,.09)'; c.fillRect(i * 64 + 5, j * 64 + 5, 54, 7); } c.strokeStyle = 'rgba(40,16,70,.35)'; c.lineWidth = 3; for (let i = 0; i <= w; i += 64) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, w); c.moveTo(0, i); c.lineTo(w, i); c.stroke(); } }, [9, 4.5]))); fl.position.set(0, -3.4, -4); S.add(fl);
  // Olla gigante de delante: borde y sopa
  B.add(new THREE.TorusGeometry(1, 0.045, 10, 48).rotateX(Math.PI / 2), '#e9edf8', [0, -1.35, 10.2], [9.4, 9.4, 4.9]);
  const wash = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), noInk(new THREE.ShaderMaterial({ uniforms: { uT: clock, uH: soup }, vertexShader: 'varying vec2 vP; void main(){ vP = position.xz * vec2(9.3, 4.8); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uT; uniform float uH; varying vec2 vP;
void main(){ float a = sin(vP.x * 1.1 + sin(vP.y * 1.3 + uT * 0.7) * 1.6 + uT * 0.4) * sin(vP.y * 1.9 - uT * 0.8); vec3 c = mix(vec3(0.86, 0.2, 0.05), vec3(1.0, 0.45, 0.1), smoothstep(-0.5, 0.6, a)); c = mix(c, vec3(1.0, 0.74, 0.32), smoothstep(0.7, 0.78, a)); c += uH * 0.25; gl_FragColor = vec4(c, 1.0);
#include <colorspace_fragment>
}` })));
  wash.scale.set(9.3, 1, 4.8); wash.position.set(0, -1.55, 10.2); S.add(wash);
  const bub = new THREE.InstancedMesh(D.ball, noInk(new THREE.MeshBasicMaterial({ color: '#ffa548' })), 16), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P1 = new THREE.Vector3(), S1 = new THREE.Vector3(), R = rng(8), bb = Array.from({ length: 16 }, () => [(R() - 0.5) * 14, 7 + R() * 5, R() * 3, 0.14 + R() * 0.26]);
  bub.frustumCulled = false; S.add(bub);
  S.add(B.mesh({ ink: 0.0025 }), L.mesh(), F.mesh());
  S.add(glows([[-3.4, 3.9, -4, 3.4, 3.4, '#ffb45a', 0.7], [3.4, 3.9, -4, 3.4, 3.4, '#ffb45a', 0.7], [0, -1, 9, 22, 6, '#ff7a2a', 0.5]]), beams([[[-3.4, 3.7, -4.2], [-2.6, 0, -2.4], 0.5, 2.2, '#ffcf7a', 0.05], [[3.4, 3.7, -4.2], [2.6, 0, -2.4], 0.5, 2.2, '#ffcf7a', 0.05]]));
  S.add(motes(clock, { n: 30, box: [-8, 8, -1.4, 5, 6, 11], vel: [0, 0.9, 0], size: [0.18, 0.55], cols: ['#ffe2c0', '#fff3e2'], sway: 0.5, glow: false, alpha: 0.2 }), motes(clock, { n: 26, box: [-9, 9, 0, 6, -10, 2], size: [0.02, 0.05], cols: ['#ffe9a8', '#ffffff'], alpha: 0.6 }));
  // Cinta: lona con galones y juntas que corre con la velocidad
  const tex = paint(512, 256, (c, w, h) => {
    c.fillStyle = '#565b80'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? '#5f658c' : '#4d5276'; c.fillRect((i * w) / 5, 0, w / 5, h); }
    c.strokeStyle = 'rgba(255,210,63,.55)'; c.lineWidth = 15; c.lineJoin = 'round'; c.lineCap = 'round';
    for (let i = 0; i < 5; i++) { const x = ((i + 0.5) * w) / 5; c.beginPath(); c.moveTo(x - 26, 100); c.lineTo(x, 138); c.lineTo(x + 26, 100); c.stroke(); }
    c.fillStyle = '#2e3152'; c.fillRect(0, h - 13, w, 13); c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(0, h - 18, w, 5);
  }, [1, 4]);
  const belt = new THREE.Mesh(SUELO(BW * 2, BL * 2), skin(tex)); belt.position.y = 0.01; S.add(belt);
  const lip = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, BW * 2, 18, 1, true, 0, Math.PI).rotateZ(Math.PI / 2), toon('#4d5276')); lip.position.set(0, -0.33, BL); S.add(lip);
  return {
    clock, soup,
    step(t, dt, v) {
      clock.value = t; tex.offset.y = (tex.offset.y + (v * dt) / (BL * 2 / 4)) % 1; soup.value = Math.max(0, soup.value - dt * 1.5);
      bb.forEach(([x, z, o, r], i) => { const k = ((t * 0.55 + o) % 1.6) / 1.6, s = k < 0.8 ? k / 0.8 : 0; bub.setMatrixAt(i, M.compose(P1.set(x, -1.6, z), Q, S1.set(r * s, r * s * 0.7, r * s))); }); bub.instanceMatrix.needsUpdate = true;
    },
  };
}
// Comidas (una malla por pieza, con sus colores en los vértices)
function foodGeos() {
  const k = { sky: '#dcd0f0', gnd: '#9a6a6a', k: 0.7 }, T = bag(k), W = bag(k), C = bag(k), R = bag(k), N = bag(k), g = [];
  T.add(D.ball, '#ff4b3e', [0, 0, 0], [0.4, 0.35, 0.4]); for (let i = 0; i < 5; i++) T.add(D.cone, '#2fcf76', [Math.cos(i * 1.257) * 0.13, 0.34, Math.sin(i * 1.257) * 0.13], [0.07, 0.24, 0.05], [Math.sin(i * 1.257) * 1.3, 0, -Math.cos(i * 1.257) * 1.3]);
  for (let i = 0; i < 12; i++) W.add(new THREE.SphereGeometry(0.64, 3, 12, (i / 12) * Math.PI * 2, Math.PI / 6), i % 2 ? '#1c7f41' : '#4fce78', [0, 0, 0], 1, [0, 0, Math.PI / 2]);
  C.add(turned([[0, 0], [0.62, 0], [0.8, 0.3], [0, 0.3]], 20), '#ffb877', [0, 0, 0]).add(turned([[0.82, 0.28], [0.8, 0.42], [0.55, 0.6], [0, 0.72]], 20), '#fff8ee', [0, 0, 0]); for (let i = 0; i < 8; i++) C.add(D.ball, '#ffffff', [Math.cos(i * 0.785) * 0.66, 0.42, Math.sin(i * 0.785) * 0.66], 0.18); C.add(D.ball, '#ff3d5a', [0, 0.82, 0], 0.17);
  R.add(new THREE.CylinderGeometry(0.42, 0.42, BW * 2 - 1.1, 18), '#e79a4f', [0, 0, 0], 1, [0, 0, Math.PI / 2]); for (let i = 0; i < 6; i++) R.add(cbox(BW * 2 - 1.14, 0.05, 0.1, 0.02), '#ffc98a', [0, Math.cos(i * 1.047) * 0.42, Math.sin(i * 1.047) * 0.42], 1, [i * 1.047, 0, 0]); for (const s of [-1, 1]) R.add(turned([[0, 0], [0.12, 0], [0.17, 0.3], [0.12, 0.6], [0, 0.62]], 10), '#ff5f7f', [s * (BW - 0.56), 0, 0], 1, [0, 0, -s * Math.PI / 2]);
  for (const [x, z, r] of [[0, 0, 0.72], [0.6, 0.2, 0.42], [-0.5, 0.42, 0.4], [-0.45, -0.45, 0.42], [0.3, -0.62, 0.36]]) N.add(D.ball, '#fff8ee', [x, 0, z], [r, 0.1, r]);
  for (const b of [T, W, C, R, N]) g.push(b.geo());
  return g;
}

export async function play(stage, info) {
  css();
  const { pl, teams, mg } = info, S = stage.scene, WILD = mg.vr === 1;
  const chefId = mg.tm[0][0], lv = [0, 2].includes(mg.lv) ? mg.lv : 1, lvOf = (p) => (!p.bot || p.away ? 1 : lv);
  S.background = new THREE.Color('#5a2a6a');
  for (const l of S.children) if (l.isDirectionalLight) l.color.set('#ffe9c4'); else if (l.isHemisphereLight) { l.color.set('#fff2ec'); l.groundColor.set('#a57a98'); }
  const world = new THREE.Group(); S.add(world);
  const set = kitchen(world), GEO = foodGeos(), foodM = new THREE.MeshBasicMaterial({ vertexColors: true });
  foodM.userData.outlineParameters = { thickness: 0.0035, color: [0.11, 0.1, 0.23], alpha: 1, visible: true };
  const flatFood = noInk(new THREE.MeshBasicMaterial({ vertexColors: true })), shM = noInk(new THREE.MeshBasicMaterial({ color: '#1d1b3a', transparent: true, opacity: 0.32, depthWrite: false })), aimM = noInk(new THREE.MeshBasicMaterial({ color: '#ff3d5a', transparent: true, opacity: 0.75, depthWrite: false }));
  const discG = new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), ringG = new THREE.RingGeometry(0.82, 1, 32).rotateX(-Math.PI / 2);
  // ---------- Chef ----------
  const chefP = pl.find((p) => p.id === chefId), chef = buildAnimal({ ...chefP, h: 'no' });
  { const h = new THREE.Group(), w = toon('#ffffff'); h.add(mesh(G.cyl, w, [0, 0.12, 0], [0.32, 0.3, 0.32]), mesh(G.sphere, w, [0, 0.42, 0], [0.42, 0.26, 0.42]), mesh(G.sphere, w, [-0.24, 0.36, 0.1], 0.22), mesh(G.sphere, w, [0.24, 0.36, 0.1], 0.22), mesh(G.sphere, w, [0, 0.36, -0.22], 0.24), mesh(G.cyl, toon('#ff3d7f'), [0, 0.02, 0], [0.335, 0.09, 0.335])); h.position.set(0, 0.42, -0.02); h.rotation.x = -0.1; fuse(h); chef.userData.head.add(h); }
  chef.position.set(0, 0.55, -8.35); chef.scale.setScalar(1.25); world.add(chef);
  const chTag = nameTag(chefP.nm, '#ffd23f', 0.62); chTag.position.set(0, 2.75, 0); chef.add(chTag);
  const C = { x: 0, tx: 0, en: 45, cd: 0, sel: 0, seq: null, thr: -1, next: 1.2, save: 40, caught: 0, bot: () => chefP.bot };
  // ---------- Corredores ----------
  const rig = mg.tm[1].map((id, i, l) => {
    const p = pl.find((q) => q.id === id), a = buildAnimal(p), tag = nameTag(p.nm, p.co, 0.5), sh = new THREE.Mesh(discG, shM);
    a.scale.setScalar(0.86); tag.position.y = 2.35; a.add(tag); world.add(a, sh);
    const star = new THREE.Group(); for (let k = 0; k < 3; k++) star.add(mesh(G.sphere, flat('#ffd23f'), [Math.cos(k * 2.09) * 0.42, 0, Math.sin(k * 2.09) * 0.42], 0.085)); star.position.y = 2.0; star.visible = false; a.add(star);
    return { p, i, a, sh, star, x0: (i - (l.length - 1) / 2) * 2, x: 0, y: 0, z: 0, vy: 0, vx: 0, kb: 0, kx: 0, ix: 0, iz: 0, jn: null, want: -1, stun: 0, slow: 0, inv: 0, alive: true, face: Math.PI, run: Math.random() * 6, outT: 0, fall: null, zp: rand(-1.6, 1.2), seen: new Map(), nt: 0, tx: 0, wander: 0 };
  });
  const byPid = new Map(rig.map((r) => [r.p.id, r])), animals = new Map([[chefId, chef], ...rig.map((r) => [r.p.id, r.a])]);
  const place = (r) => { Object.assign(r, { x: r.x0, y: 0, z: 0.4, vy: 0, vx: 0, kb: 0, kx: 0, stun: 0, slow: 0, inv: 1, alive: true, fall: null }); r.a.rotation.set(0, Math.PI, 0); r.a.position.set(r.x, 0, r.z); r.sh.visible = true; };
  rig.forEach(place);
  stage.onResize = (asp) => { const k = clamp(0.74 / asp, 1, 1.7); stage.setCam(new THREE.Vector3(0, 0.2 + 9.4 * k, 16.4 * k), new THREE.Vector3(0, 0.2, 0)); };
  stage.onResize((stage.w || innerWidth) / (stage.h || innerHeight));
  const warn = document.createElement('div'); warn.className = 'cfwarn'; warn.hidden = true; stage.el.insertBefore(warn, stage.hud);
  // ---------- Estado ----------
  let phase = 'intro', prac = false, T0 = 0, go = false, foods = [], beltV = 1.35, mul = 1, ev = { at: 7, t: 0, k: 1 }, hudK = '', beep = 9, endL = 0;
  const tNow = () => (go ? (performance.now() - T0) / 1000 : 0), aliveN = () => rig.filter((r) => r.alive).length, unl = () => (prac ? 4 : FOOD.filter((f) => tNow() >= f.at).length);
  const live = liveSender(info, 'cf', 100);
  const sendLive = (force) => live({ ph: phase, left: Math.max(0, Math.ceil(TIME - tNow())), en: Math.round(C.en), un: unl(), ru: rig.map((r) => [r.p.id, Math.round((r.x / BW) * 100), Math.round((r.z / BL) * 100), r.alive ? 1 : 0]), stn: rig.filter((r) => r.stun > 0).map((r) => r.p.id), slw: rig.filter((r) => r.slow > 0).map((r) => r.p.id) }, force);
  const drawHud = () => {
    const left = phase === 'go' ? Math.max(0, Math.ceil(TIME - tNow())) : phase === 'end' ? endL : TIME, n = aliveN(), key = `${left}|${n}|${phase}|${prac}`;
    if (key === hudK) return; hudK = key;
    const team = `<span class="pips">${rig.map((r) => `<i class="${r.alive ? 'on' : ''}"></i>`).join('')}</span>`;
    scoreHud(stage, info, [`<span class="cfen"><i></i></span>`, team], `<div class="sc clock${!prac && phase === 'go' && left <= 10 ? ' hurry' : ''}">${prac ? 'Ensayo' : `${left} s`}</div>`);
  };
  if (MGDBG.dbg) MGDBG.dbg.chef = { rig, C, foods: () => foods, phase: () => phase, now: tNow, toss };
  info.input = (pid, mi) => {
    if (!mi) return;
    if (pid === chefId) {
      if (mi.k !== 'cc' || C.bot()) return;
      const s = Number(mi.s) || 0; if (C.seq !== null && s <= C.seq) return; C.seq = s;
      toss(Math.floor(clamp(Number(mi.f) || 0, 0, 3)), clamp(Number(mi.x) || 0, -1, 1) * BW, clamp(Number(mi.z) || 0, -1, 1) * BL);
      return;
    }
    const r = byPid.get(pid);
    if (!r || r.p.bot || mi.k !== 'cr') return;
    r.ix = clamp(Number(mi.x) || 0, -1, 1); r.iz = clamp(Number(mi.y) || 0, -1, 1);
    const j = Number(mi.j) || 0; if (r.jn === null) r.jn = j; else if (j !== r.jn) { r.jn = j; r.want = performance.now(); }
  };
  info.onSeat = (pid) => { const r = byPid.get(pid); if (r) { r.ix = r.iz = 0; r.jn = null; } else C.seq = null; };
  // Tirar una comida: k, sitio x y, para la tarta, profundidad z
  function toss(k, x, z) {
    if (!go || C.cd > 0 || k >= unl() || C.en < FOOD[k].e) return false;
    C.en -= FOOD[k].e; C.cd = CD; C.thr = 0;
    const lane = clamp(Math.floor((x + BW) / LW), 0, LANES - 1), lx = -BW + (lane + 0.5) * LW, f = { k, t: 0, x: lx, z: -6.3, y: 1.5, hit: new Set(), rot: 0 };
    C.tx = k === 3 ? 0 : lx;
    f.m = new THREE.Mesh(GEO[k], foodM); world.add(f.m);
    if (k === 0) { f.vz = 7.4; f.vy = 1.5; } else if (k === 1) { f.vz = 4.6; f.vy = 0; f.r = 0.64; } else if (k === 3) { f.vz = 4.1; f.vy = 0; f.r = 0.44; f.x = 0; } else {
      f.x = clamp(x, -BW + 0.6, BW - 0.6); f.x0 = C.x; f.z1 = clamp(z, -BL + 1.4, BL - 0.6); f.T = 1.15; C.tx = f.x;
      f.aim = new THREE.Mesh(ringG, aimM); f.aim.position.set(f.x, 0.035, f.z1); f.aim.scale.setScalar(1.15); world.add(f.aim);
    }
    f.m.position.set(f.x, f.y, f.z);
    foods.push(f); (k === 3 ? sfx.rumble : sfx.kthrow)();
    return true;
  }
  const drop = (f) => { world.remove(f.m); if (f.aim) world.remove(f.aim); f.gone = true; };
  // Trocitos que salen volando
  const bits = new Map(); const bitM = (c) => { if (!bits.has(c)) bits.set(c, flat(c, { outline: false })); return bits.get(c); };
  const splat = (x, y, z, c, n = 9) => { for (let i = 0; i < n; i++) { const m = mesh(D.dot, bitM(c), [x, y, z], rand(0.06, 0.15)), a = Math.random() * 6.3, s = rand(1.4, 4.2); stage.fx.push({ m, v: new THREE.Vector3(Math.cos(a) * s, rand(2, 5.5), Math.sin(a) * s), r: new THREE.Vector3(), t: 1.5 }); S.add(m); } };
  function bump(r, kb, stun, c, kx = 0) {
    if (r.inv > 0 || !r.alive) return;
    r.kb = kb; r.kx = kx; r.stun = stun; r.inv = stun + 0.45; if (r.y <= 0) r.vy = 3.2;
    splat(r.x, 0.9, r.z, c); sfx.ksplat(); C.caught++;
  }
  function out(r) {
    r.alive = false; r.outT = tNow(); r.fall = { t: 0, vy: 2.4, done: false }; r.sh.visible = false; r.stun = 0;
    sfx.fall();
    if (prac) return;
    const n = aliveN(); if (n) { stage.big(`¡${r.p.nm}, a la olla!`, 'pop'); setTimeout(() => { if (stage.alive && phase === 'go') stage.big(''); }, 1100); }
    drawHud(); sendLive(true);
  }
  // ---------- Bots ----------
  // Corredor: mira lo que viene por su carril y decide si se aparta o salta. De vez en cuando se despista, según el nivel.
  function botRun(r, t) {
    const L = lvOf(r.p); let ix = 0, danger = 0, zp = r.zp;
    if (t > r.wander) { r.wander = t + rand(1.5, 3.5); r.zp = rand(-2.4, 1); r.tx = clamp(r.x + rand(-1.6, 1.6), -BW + 0.7, BW - 0.7); }
    let tx = r.tx;
    for (const f of foods) {
      if (!r.seen.has(f)) r.seen.set(f, { ok: Math.random() > [0.34, 0.2, 0.1][L], lag: rand(0.1, 0.35) + [0.14, 0.06, 0][L] });
      const s = r.seen.get(f); if (!s.ok || f.t < s.lag || f.hit.has(r)) continue;
      if (f.k === 2 && !f.land) { const dx = r.x - f.x, dz = r.z - f.z1; if (Math.hypot(dx, dz) < 1.8) { tx = f.x + (dx >= 0 ? 1 : -1) * (Math.abs(f.x + (dx >= 0 ? 2 : -2)) > BW ? -2 : 2); danger = 2; } continue; }
      if (f.land) { if (Math.hypot(r.x - f.x, r.z - f.z) < 1.6 && f.z < r.z + 0.4) { tx = f.x + (r.x >= f.x ? 1.8 : -1.8); danger = 1; } continue; }
      const v = f.vz + (f.k ? beltV * mul : 0) - (r.iz * FWD + beltV * mul), dz = r.z - f.z, tt = dz / Math.max(1, v), wide = f.k === 3 ? 99 : f.k === 1 ? 1.12 : 0.85;
      if (dz < -0.2 || tt > 1.3 || Math.abs(r.x - f.x) > wide) continue;
      if (f.k !== 3 && (tt > 0.34 || f.k === 0)) { let side = r.x >= f.x ? 1 : -1; if (Math.abs(f.x + side * (wide + 0.3)) > BW - 0.35) side = -side; tx = f.x + side * (wide + 0.35); danger = 2; }
      if (f.k && tt < 0.3 && r.y <= 0) { r.want = performance.now(); danger = 2; }
    }
    ix = clamp((tx - r.x) * (danger ? 3.4 : 1.1), -1, 1) * (danger ? 1 : 0.6);
    r.ix = ix; r.iz = clamp((zp - r.z) * 1.1 - (beltV * mul) / FWD, -1, 1);
  }
  // Chef: junta energía, elige a quién y qué. A nivel fácil apunta peor y espera más
  function botChef(t, dt) {
    C.next -= dt; const al = rig.filter((r) => r.alive); if (C.next > 0 || !al.length || C.en < C.save) return;
    const L = lvOf(chefP), n = unl(), opt = FOOD.map((f, i) => i).filter((i) => i < n && C.en >= FOOD[i].e), w = [1, 1.25, 1.1, 1.3], tot = opt.reduce((a, i) => a + w[i], 0); let q = Math.random() * tot, k = opt[0];
    for (const i of opt) { q -= w[i]; if (q <= 0) { k = i; break; } }
    const r = Math.random() < 0.75 ? al.reduce((a, b) => (b.z > a.z ? b : a)) : al[Math.floor(Math.random() * al.length)], e = [1.5, 0.8, 0.45][L];
    toss(k, r.x + r.vx * [0, 0.25, 0.4][L] + rand(-e, e), r.z + (k === 2 ? rand(-e, e) * 0.7 + 0.3 : 0));
    C.next = rand(0.35, 1.1) * [1.5, 1.05, 0.8][L]; C.save = Math.random() < 0.35 ? rand(50, 88) : rand(14, 40);
  }
  // ---------- Física ----------
  function sim(dt) {
    const t = tNow(), v = beltV * mul;
    if (go) C.en = Math.min(100, C.en + REGEN * (prac ? 1.6 : rig.length < 3 ? 0.85 : 1) * dt);
    C.cd = Math.max(0, C.cd - dt);
    if (go && C.bot()) botChef(t, dt);
    for (const f of foods) {
      f.t += dt;
      if (f.k === 0) { f.vy -= GRAV * dt; f.y += f.vy * dt; f.z += f.vz * dt; if (f.y < 0.4) { f.y = 0.4; f.vy = 5.2; } f.m.rotation.x += dt * 9; }
      else if (f.k === 2) {
        if (!f.land) {
          const k = Math.min(1, f.t / f.T); f.z = lerp(-6.6, f.z1, k); f.y = lerp(1.7, 0.1, k) + Math.sin(k * Math.PI) * 3.6; f.m.position.x = lerp(f.x0, f.x, k); f.m.rotation.set(-k * 6.28, 0, 0); f.aim.scale.setScalar(1.15 + 0.12 * Math.sin(f.t * 22));
          if (k >= 1) { f.land = 1; f.t = 0; f.m.geometry = GEO[4]; f.m.material = flatFood; f.m.rotation.set(0, rand(0, 6), 0); f.y = 0.04; world.remove(f.aim); f.aim = null; splat(f.x, 0.4, f.z, '#fff8ee', 14); sfx.ksplat(); for (const r of rig) if (r.alive && Math.hypot(r.x - f.x, r.z - f.z) < 1.3 && r.y < 1) { bump(r, 5, 0.6, '#fff8ee'); r.slow = 1.8; } }
        } else { f.z += v * dt; for (const r of rig) if (r.alive && r.y <= 0.05 && Math.hypot(r.x - f.x, r.z - f.z) < 1.0) r.slow = Math.max(r.slow, 0.35); if (f.t > 5) f.m.scale.setScalar(Math.max(0.01, 1 - (f.t - 5) * 2)); if (f.t > 5.5) drop(f); }
      } else { const e = Math.min(1, f.t / 0.3); f.y = lerp(1.5, f.r, e * e); f.z += (f.vz + v) * dt; f.m.rotation.x += ((f.vz + v) / f.r) * dt; }
      if (f.k !== 2) for (const r of rig) {
        if (!r.alive || f.hit.has(r)) continue;
        const dx = Math.abs(r.x - f.x), dz = Math.abs(r.z - f.z), rr = f.k === 3 ? BW : f.k === 1 ? 0.92 : 0.7;
        if (dx < rr && dz < (f.k === 0 ? 0.55 : f.r + 0.28) && (f.k === 0 ? Math.abs(r.y + 0.8 - f.y) < 1.15 : r.y < f.r * 1.05)) {
          f.hit.add(r);
          if (r.inv > 0) continue;
          bump(r, [6.4, 11.5, 0, 11.5][f.k], [0.38, 0.85, 0, 0.8][f.k], ['#ff4b3e', '#ff5f6a', '', '#ffc98a'][f.k], f.k === 1 ? (r.x >= f.x ? 1.6 : -1.6) : 0);
          if (f.k === 0) { drop(f); break; }
        }
      }
      if (f.z > BL + 0.2 && !f.gone && f.k !== 2) { f.off = (f.off || 0) + dt; f.y = f.r ? f.r - f.off * f.off * 9 : f.y - f.off * 6 * dt * 60 * 0.02; if (f.y < -1.4) { splat(f.x, -1.4, f.z, '#ff8a3a', 6); set.soup.value = 0.5; drop(f); } }
      if (f.land && f.z > BL) drop(f);
      if (!f.gone) { if (f.k === 2 && !f.land) { f.m.position.y = f.y; f.m.position.z = f.z; } else f.m.position.set(f.x, f.y, f.z); }
    }
    foods = foods.filter((f) => !f.gone);
    for (const r of rig) {
      if (!r.alive) { if (r.fall && !r.fall.done) { r.fall.t += dt; r.fall.vy -= 14 * dt; r.y += r.fall.vy * dt; r.z += 2.6 * dt; if (r.y < -1.6) { r.y = -1.6; r.fall.done = true; r.fall.t = 0; splat(r.x, -1.4, r.z, '#ff8a3a', 16); set.soup.value = 1; sfx.splash(); } } else if (prac && r.fall && (r.fall.t += dt) > 0.8) place(r); continue; }
      r.stun = Math.max(0, r.stun - dt); r.slow = Math.max(0, r.slow - dt); r.inv = Math.max(0, r.inv - dt);
      if (go && r.p.bot) botRun(r, t);
      const can = go && r.stun <= 0, sl = r.slow > 0 ? 0.5 : 1, air = r.y > 0;
      if (can && !air && performance.now() - r.want < 160) { r.want = -1; r.vy = JUMP; r.y = 0.01; sfx.hop(); }
      if (air || r.vy > 0) { r.vy -= GRAV * dt; r.y = Math.max(0, r.y + r.vy * dt); if (r.y === 0) r.vy = 0; }
      const wx = can ? r.ix * RUN * sl : 0; r.vx += (wx - r.vx) * Math.min(1, dt * 14);
      const wz = can ? r.iz * FWD * sl : 0;
      r.kb *= Math.exp(-dt * 4.6); r.kx *= Math.exp(-dt * 5);
      r.x = clamp(r.x + (r.vx + r.kx) * dt, -BW + 0.4, BW - 0.4); r.z = Math.max(-BL + 1.15, r.z + (wz + (go ? v : 0) * (air ? 0.75 : 1) + r.kb) * dt);
      if (r.z > BL + 0.12 && r.y < 0.3) { out(r); continue; }
    }
    // Se empujan sin atravesarse
    for (let i = 0; i < rig.length; i++) for (let j = i + 1; j < rig.length; j++) { const a = rig[i], b = rig[j]; if (!a.alive || !b.alive) continue; const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 0.01, o = RR * 2 - d; if (o > 0 && Math.abs(a.y - b.y) < 0.9) { a.x -= (dx / d) * o * 0.5; b.x += (dx / d) * o * 0.5; a.z -= (dz / d) * o * 0.5; b.z += (dz / d) * o * 0.5; } }
  }
  // Cinta loca: aviso de 1 s y luego 2,2 s de acelerón o marcha atrás
  function wild(dt) {
    const t = tNow(); if (!WILD || !go || prac) { mul += (1 - mul) * Math.min(1, dt * 6); return; }
    if (!ev.on && t > ev.at) { ev.on = true; ev.t = 0; ev.k = Math.random() < 0.6 ? 1 + 1.6 / beltV : -1.2; warn.textContent = ev.k > 0 ? '¡ACELERÓN!' : '¡MARCHA ATRÁS!'; warn.hidden = false; sfx.alert(); }
    if (ev.on) { ev.t += dt; if (ev.t > 1) mul += (ev.k - mul) * Math.min(1, dt * 7); if (ev.t > 3.2) { ev.on = false; warn.hidden = true; ev.at = t + rand(3.6, 5.5); } } else mul += (1 - mul) * Math.min(1, dt * 6);
  }
  let lastR = 0;
  stage.frame = (dt, t) => {
    // Con el tiempo real: si la tablet va a tirones, el juego no se queda a cámara lenta
    const now = performance.now(); if (lastR) dt = clamp((now - lastR) / 1000, 0.001, 0.25); lastR = now;
    beltV = go && !prac ? beltAt(tNow()) : 1.35; wild(dt);
    for (let left = dt; left > 0; left -= 0.017) sim(Math.min(0.017, left));
    set.step(t, dt, go ? beltV * mul : phase === 'intro' ? 0.7 : 0);
    // Chef: va hacia el carril, lanza con el brazo y se ríe cuando da
    C.x += (C.tx - C.x) * Math.min(1, dt * 11); chef.position.x = C.x;
    const cu = chef.userData; animateAnimal(chef, t, 0, phase === 'end' && !aliveN() ? 2 : 0, 0);
    if (C.thr >= 0) { C.thr += dt; const k = C.thr / 0.34; if (k >= 1) C.thr = -1; else { const w = k < 0.3 ? k / 0.3 : 1 - (k - 0.3) / 0.7; cu.arms[1].rotation.x = -2.9 * w; cu.arms[0].rotation.x = -1.4 * w; cu.rig.rotation.x = 0.28 * w; } } else { cu.arms[0].rotation.x = cu.arms[1].rotation.x = 0; cu.rig.rotation.x = 0; }
    for (const r of rig) {
      const u = r.a.userData; r.a.position.set(r.x, r.y, r.z); r.sh.position.set(r.x, 0.03, r.z); r.sh.scale.setScalar(clamp(0.46 - r.y * 0.1, 0.22, 0.46)); r.star.visible = r.alive && r.stun > 0; r.star.rotation.y = t * 7;
      animateAnimal(r.a, t, 0, phase === 'end' && r.alive ? 2 : 0, 0);
      r.a.visible = !(r.alive && r.inv > 0 && r.stun <= 0 && go && Math.floor(t * 14) % 2);
      if (!r.alive) { if (r.fall?.done) { r.a.position.y = -2.2 + Math.sin(t * 2.4 + r.i) * 0.1; r.a.rotation.set(0, lerp(r.a.rotation.y, 0, dt * 4), Math.sin(t * 1.8 + r.i) * 0.1); u.arms[0].rotation.z = -2.3 - Math.sin(t * 7) * 0.4; u.arms[1].rotation.z = 2.3 + Math.sin(t * 7 + 1) * 0.4; } else { r.a.rotation.x += dt * 6; u.arms[0].rotation.z = -2.6; u.arms[1].rotation.z = 2.6; } continue; }
      if (phase === 'end') { r.a.rotation.y = lerp(r.a.rotation.y, 0, dt * 5); continue; }
      // Corre al ritmo de la cinta; aturdido, se tambalea
      const sp = go ? Math.max(2.2, Math.abs(r.iz) * FWD + 1.5) : 0; r.run += dt * sp * 2.9; const c = Math.sin(r.run), air = r.y > 0.02;
      const f0 = Math.PI - r.ix * 0.55 * (r.stun > 0 ? 0 : 1); r.a.rotation.y += (f0 - r.a.rotation.y) * Math.min(1, dt * 12); r.a.rotation.z = r.stun > 0 ? Math.sin(t * 16) * 0.16 : c * 0.07; r.a.rotation.x = r.stun > 0 ? 0.35 : go ? -0.13 : 0;
      if (go && !air && r.stun <= 0) { u.rig.position.y = Math.abs(c) * 0.13; u.arms[0].rotation.x = c * 1.1; u.arms[1].rotation.x = -c * 1.1; } else { u.arms[0].rotation.x = u.arms[1].rotation.x = air ? -2.2 : 0; if (r.stun > 0) { u.arms[0].rotation.z = -1.5; u.arms[1].rotation.z = 1.5; } }
    }
    stepFx(stage, dt); drawHud(); { const e = stage.hud.querySelector('.cfen i'); if (e) e.style.width = `${C.en}%`; }
    if (phase === 'go' && !prac) { const l = Math.ceil(TIME - tNow()); if (l <= 5 && l > 0 && l < beep) { beep = l; sfx.count(); } }
  };
  // ---------- Partida ----------
  const runners = teams[1].ids.length === 1 ? pl.find((p) => p.id === teams[1].ids[0]).nm : 'los corredores';
  drawHud(); stage.big(WILD ? '¡Cinta loca!' : 'La cinta del chef', 'pop'); stage.sub(`${chefP.nm} es el chef: ¡que no os tire a la olla!`);
  stage.help('Corredores: joystick para moverse y SALTA · Chef: elige comida y toca en la cinta dónde la tiras');
  sendLive(true); await wait(3000);
  if (mg.prac && pl.some((p) => !p.bot) && !MGDBG.noprac) {
    stage.big(''); stage.sub(''); prac = true; go = true; T0 = performance.now(); phase = 'prac'; C.en = 60; sendLive(true);
    await practice(stage, info, () => sendLive());
    prac = false; go = false; foods.forEach(drop); foods = [];
  }
  rig.forEach(place); C.en = 45; C.tx = 0; C.next = 1.2; C.caught = 0; phase = 'count'; hudK = ''; stage.sub(''); sendLive(true);
  for (let i = 3; i > 0 && stage.alive; i--) { stage.big(String(i), 'pop'); sfx.count(); await wait(700); }
  stage.big('¡A correr!', 'pop go'); stage.help(''); sfx.go(); go = true; T0 = performance.now(); phase = 'go'; sendLive(true);
  setTimeout(() => { if (stage.alive && phase === 'go') stage.big(''); }, 800);
  const tl = setInterval(() => sendLive(), 100);
  while (stage.alive && tNow() < TIME && aliveN()) await wait(50);
  clearInterval(tl);
  if (!stage.alive) return null;
  const n = aliveN(), rank = n ? [1, 0] : [0, 1];
  endL = Math.max(0, Math.ceil(TIME - tNow())); go = false; phase = 'end'; warn.hidden = true; foods.forEach(drop); foods = []; hudK = ''; drawHud(); sendLive(true);
  if (n) { stage.big('¡Se acabó el tiempo!', 'pop go'); stage.sub(n === 1 ? `${rig.find((r) => r.alive).p.nm} ha aguantado: ganan ${runners}` : `Aguantan ${n}: ganan ${runners}`); for (const r of rig) if (r.alive) confetti(stage, new THREE.Vector3(r.x, 1.6, r.z), 26, 0.7); sfx.good(); } else { stage.big('¡Todos a la olla!', 'pop go'); stage.sub(`${chefP.nm} gana la partida`); confetti(stage, new THREE.Vector3(C.x, 3.4, -7.6), 46, 0.9); sfx.good(); }
  await wait(2800);
  stage.big(''); stage.sub(''); warn.remove(); world.visible = false; stage.onResize = null; stage.frame = (dt) => stepFx(stage, dt);
  await podium(stage, info, rank, animals);
  return rank;
}

// ---------- Mandos ----------
export function ctrl(c) {
  const { el, g, mg, mine, lv, send, s } = c, boss = mg.tm[0][0] === mine.id;
  css();
  if (c.first) {
    g.boss = boss;
    if (boss) {
      el.innerHTML = `<div class="cfk"><div class="cfb" id="cfb"><i></i><b>Energía</b></div><div class="cfm" id="cfm">${mg.tm[1].map((id) => { const p = s.pl.find((q) => q.id === id) || {}; return `<u data-r="${esc(id)}" style="background:${esc(p.co)};left:50%;top:50%">${esc((p.nm || '?')[0].toUpperCase())}</u>`; }).join('')}<small>La olla</small></div>
        <div class="cff">${FOOD.map((f, i) => `<button data-f="${i}">${ICON[f.id]}<b>${f.nm}</b><small></small></button>`).join('')}</div></div>`;
      Object.assign(g, { f: 0, seq: Date.now() % 1e9, un: 0, en: 45, at: performance.now(), sig: '' });
      const map = el.querySelector('#cfm');
      g.paint = () => {
        const sig = `${g.f}|${g.un}|${FOOD.map((f) => (g.en >= f.e ? 1 : 0)).join('')}|${g.prac}|${g.left}`; if (sig === g.sig) return; g.sig = sig;
        el.querySelectorAll('[data-f]').forEach((b, i) => { const lk = i >= g.un; b.classList.toggle('on', i === g.f); b.classList.toggle('lk', lk); b.classList.toggle('po', !lk && g.en < FOOD[i].e); b.querySelector('small').textContent = lk ? `en ${Math.max(1, FOOD[i].at - (45 - g.left))} s` : `gasta ${FOOD[i].e}`; });
      };
      el.querySelector('.cff').addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-f]'); if (!b) return; e.preventDefault(); const i = +b.dataset.f; if (i >= g.un) { vibrate(40); return; } g.f = i; g.sig = ''; vibrate(10); sfx.tap(); g.paint(); });
      map.addEventListener('pointerdown', (e) => {
        e.preventDefault(); const [u, v] = relXY(map, e), f = FOOD[g.f];
        if (g.en < f.e || g.f >= g.un) { const b = el.querySelector('#cfb'); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); vibrate([30, 30, 30]); return; }
        g.en -= f.e; g.hold = performance.now() + 350; g.paint();
        const m = document.createElement('em'); m.style.left = `${u * 100}%`; m.style.top = `${v * 100}%`; map.appendChild(m); setTimeout(() => m.remove(), 520);
        send({ g: mg.n, k: 'cc', s: ++g.seq, f: g.f, x: Math.round((u * 2 - 1) * 100) / 100, z: Math.round((clamp(v / 0.8, 0, 1) * 2 - 1) * 100) / 100 }, true); vibrate(18); sfx.kthrow();
      });
      map.addEventListener('contextmenu', (e) => e.preventDefault());
    } else {
      el.innerHTML = `<div class="cfst" id="cfst">¡Mira la tablet!</div><div class="swaprow cfrow"><div id="cfjoy"></div><button class="rnd cfj" id="cfjump" aria-label="Saltar">SALTA</button></div>`;
      Object.assign(g, { x: 0, y: 0, j: 1, sent: 0, tm: 0, sx: 0, sy: 0 });
      const out = (fast) => { g.sent = performance.now(); g.sx = g.x; g.sy = g.y; send({ g: mg.n, k: 'cr', x: Math.round(g.x * 100) / 100, y: Math.round(g.y * 100) / 100, j: g.j }, fast); };
      const push = (now) => { clearTimeout(g.tm); const w = 33 - (performance.now() - g.sent); if (now) out(true); else if (w <= 0) out(false); else g.tm = setTimeout(() => out(false), w); };
      dpad(el.querySelector('#cfjoy'), (x, y) => { const sharp = (x === 0 && y === 0) || (g.sx === 0 && g.sy === 0) || Math.hypot(x - g.sx, y - g.sy) > 0.7; g.x = x; g.y = y; push(sharp); }, 'Hacia arriba para correr');
      holdBtn(el.querySelector('#cfjump'), () => { g.j++; push(true); vibrate(12); sfx.hop(); });
      c.onLeave(() => clearTimeout(g.tm)); out(false);
    }
  }
  if (!lv) return;
  if (g.boss) {
    g.un = Number(lv.un) || 0; g.left = Number(lv.left) || 0; g.prac = lv.ph === 'prac' ? 1 : 0;
    if (!g.hold || performance.now() > g.hold || Number(lv.en) < g.en) g.en = Number(lv.en) || 0;
    const b = el.querySelector('#cfb'); b.firstChild.style.width = `${g.en}%`;
    b.lastChild.textContent = lv.ph === 'end' ? 'Mira el podio en la tablet' : lv.ph === 'go' || lv.ph === 'prac' ? 'Elige comida y toca dónde la tiras' : '¡Preparado, chef!';
    if (Array.isArray(lv.ru)) for (const [id, x, z, al] of lv.ru) { const u = [...el.querySelectorAll('[data-r]')].find((q) => q.dataset.r === id); if (u) { u.style.left = `${50 + (Number(x) || 0) / 2}%`; u.style.top = `${(50 + (Number(z) || 0) / 2) * 0.8}%`; u.classList.toggle('out', !al); } }
    g.paint(); return;
  }
  const st = el.querySelector('#cfst'), me = Array.isArray(lv.ru) ? lv.ru.find((q) => q[0] === mine.id) : null, has = (k) => Array.isArray(lv[k]) && lv[k].includes(mine.id), dead = me && !me[3];
  const txt = lv.ph === 'end' ? 'Mira el podio en la tablet' : dead ? '¡A la olla! Anima a los demás' : has('stn') ? '¡Te ha dado!' : has('slw') ? '¡Nata! Vas más lento' : me && me[2] > 62 && lv.ph === 'go' ? '¡Corre hacia arriba!' : lv.ph === 'go' ? `¡Aguanta! ${Number(lv.left) || 0} s` : lv.ph === 'prac' ? 'Prueba a correr y a saltar' : '¡Preparados!';
  if (st.textContent !== txt) st.textContent = txt;
  st.classList.toggle('mal', !!(dead || has('stn') || (me && me[2] > 62)));
  el.querySelector('#cfjump').classList.toggle('off', !!dead && lv.ph !== 'end');
  if (has('stn') && !g.ws) vibrate([90, 40, 90]); if (dead && !g.wd) vibrate([120, 60, 120, 60, 200]);
  g.ws = has('stn'); g.wd = dead;
}
